/* ============================================================
   GESTIÓN ECONÓMICA — Gastos, P&L, punto de equilibrio,
   CAPEX, resultado y tesorería (7 pestañas)
   ============================================================ */
const GE = (function(){
  function getMeses(){ return t('months.short'); }
  const TABS = ['ventas','fijos','variables','cdr','tesoreria','bc','pe','capex','modulos'];
  const GF_PERSONAL = ['RETRIBUCIÓN EMPRESARIO','CUOTA AUTÓNOMOS (RETA)','SS AUTÓNOMOS','SUELDO BRUTO PERSONAL','SS EMPRESA'];
  const GF_FIJOS = ['ALQUILER','SEGURO DEL LOCAL','TASAS MUNICIPALES','ELECTRICIDAD','GAS','AGUA','INTERNET/TELEFONÍA','GESTORÍA','SOFTWARE/TPV','COMISIONES BANCARIAS','PRÉSTAMOS','MANTENIMIENTO','PUBLICIDAD','OTROS GASTOS FIJOS'];
  const VARIABLE_CATEGORIES = ['MATERIA PRIMA','BEBIDAS','CAFÉ/INFUSIONES','PACKAGING','CONSUMIBLES','LIMPIEZA','COMISIONES VENTA','MANO DE OBRA EXTRA','OTROS'];
  // Sugerencias de conceptos de gasto (autocompletado de texto libre) y
  // categorías de gasto variable (select cerrado): son contenido que ofrece
  // la app, así que se traducen. El select de categoría guarda siempre la
  // clave en español (value=) y solo muestra la etiqueta traducida.
  function gfConceptLabel(name){ const dict = t('hr.gfConceptLabels'); return (dict && dict[name]) || name; }
  function variableCategoryLabel(name){ const dict = t('hr.variableCategoryLabels'); return (dict && dict[name]) || name; }
  function getIvaOptions(){ return [{v:21,l:t('vat.general')},{v:10,l:t('vat.reduced')},{v:4,l:t('vat.superReduced')},{v:0,l:t('vat.exempt')}]; }
  // Sin valor por defecto: obliga a elegir un tipo a propósito (igual que en
  // Mega Lista/Escandallo/Carta), en vez de dar por hecho un 21%/10% que
  // podría no ser el real de ese gasto concreto.
  function ivaSelect(id, val){
    const hasVal = val != null && val !== '';
    return `<select id="${id}" style="${hasVal?'':'border-color:var(--red);color:var(--red)'}">
      <option value="" ${hasVal?'':'selected'} disabled>${t('label.chooseIva')}</option>
      ${getIvaOptions().map(o=>`<option value="${o.v}" ${hasVal && parseFloat(val)===o.v?'selected':''}>${o.l}</option>`).join('')}
    </select>`;
  }
  let activeMonth = new Date().getMonth(), editingGF = null, editingCX = null, editingGV = null;
  let cdrYear = new Date().getFullYear();
  let teYear = new Date().getFullYear();
  // Año que se está consultando en la pestaña Variables — antes esta
  // pestaña no tenía selector de año (a diferencia de CDR/Tesorería, que sí
  // navegan por año) y usaba siempre currentYear fijo, así que si el dueño
  // estaba mirando el CDR de un año anterior no podía ver el detalle de
  // compras de ese mismo mes/año en Variables.
  let gvYear = new Date().getFullYear();
  let distPctLoaded = false;
  // Por defecto coincide con la misma ventana móvil que usa "Análisis de
  // ventas" en el Panel de Control (últimos 30 días) — antes arrancaba en
  // "Este mes" (del día 1 al de hoy), así que dos paneles mirando la MISMA
  // base de ventas mostraban totales distintos con solo abrir la pantalla,
  // sin que nadie hubiera tocado ningún filtro.
  let platosPeriod = '30dias', platosFrom = '', platosTo = '';
  let gvSearch = '';
  // Función, no una constante congelada al cargar la página: si se quedara
  // fija en el año de carga, un negocio que mantiene la app abierta sin
  // recargar al cruzar la medianoche del 31 de diciembre (nada raro en
  // hostelería, precisamente esa noche) archivaría gastos/ventas del año
  // nuevo bajo el año anterior en todas las funciones que la usan como
  // valor por defecto.
  function currentYear(){ return new Date().getFullYear(); }

  function ge(){ return DB.ge; }
  function fijos(){ return ge().fijos; }
  function variables(){ return ge().variables; }
  /* Mismo principio que las ventas: un gasto registrado NO se edita ni se
     borra — se anula, y la anulación queda a la vista con su motivo. Sin
     esto, cualquiera podía retocar una compra ya contabilizada y descuadrar
     un mes, quizá ya declarado, sin dejar rastro de quién ni por qué.
     Lo que se conserva sigue en ge().variables; lo que cuenta para los
     cálculos es esto. */
  function variablesActivos(){ return variables().filter(v => !v.anulado); }
  function capex(){ return ge().capex; }
  function config(){ return ge().config; }
  // El "% Gastos Variables" que se reparte en Tesorería (config().distPct.mp)
  // y el "objetivo de food cost" (config().foodCostObj) eran dos números
  // separados para la MISMA idea: todo lo que entra en fabricar el plato o
  // la bebida (materia prima, bebidas, packaging, limpieza, comisiones, mano
  // de obra extra) es food cost, según el propio dueño — la cifra real que
  // se compara contra el objetivo (totalVariablesNetoMes) ya sumaba todo eso
  // en los dos sitios, pero el objetivo con el que se comparaba no era el
  // mismo en cada pantalla. Ahora hay un único objetivo: si ya se configuró
  // un reparto en Tesorería, manda ese "mp"; si no, el de food cost (o 35%
  // por defecto), y editarlo desde cualquiera de los dos sitios actualiza
  // ambos a la vez.
  // El reparto de Tesorería va SIEMPRE en enteros y suma 100 exacto: «30,7 %» o «4,3 %»
  // no le dicen nada a un hostelero y un 99,9 % total parecía un fallo. Método del mayor
  // resto: cada parte se redondea hacia abajo y los puntos que sobran van a quien más
  // decimales perdió, así la suma nunca se desvía.
  const DIST_CLAVES = ['per','gf','mp','og','ben'];
  const DIST_DEF = {per:30, gf:20, mp:35, og:5, ben:10};
  function distEnteros(vals, total){
    const claves = Object.keys(vals);
    const suma = claves.reduce((x,k)=>x+Math.max(0, parseFloat(vals[k])||0), 0);
    const out = {}; let usado = 0; const resto = [];
    claves.forEach((k,i) => {
      const exacto = suma > 0 ? Math.max(0, parseFloat(vals[k])||0) * total / suma : total / claves.length;
      out[k] = Math.floor(exacto + 1e-9); usado += out[k]; resto.push({k, f: exacto - out[k], i});
    });
    resto.sort((x,y) => (y.f - x.f) || (x.i - y.i));
    for(let n = 0; n < total - usado; n++) out[resto[n % resto.length].k]++;
    return out;
  }
  // El reparto guardado, ya normalizado (una configuración antigua con decimales se lee redonda).
  function distPctActual(){
    const dp = config().distPct || DIST_DEF;
    const base = {}; DIST_CLAVES.forEach(k => base[k] = Math.max(0, parseFloat(dp[k]) || 0));
    const ya = DIST_CLAVES.every(k => Number.isInteger(base[k])) && DIST_CLAVES.reduce((x,k)=>x+base[k],0) === 100;
    return ya ? base : distEnteros(base, 100);
  }
  // Fija UNA parte y reparte el resto (también en enteros) entre las demás.
  function distFijar(clave, valor, actual){
    const v = Math.max(0, Math.min(100, Math.round(parseFloat(valor) || 0)));
    const otros = {}; DIST_CLAVES.filter(k => k !== clave).forEach(k => otros[k] = (actual || distPctActual())[k]);
    const rep = distEnteros(otros, 100 - v);
    const out = {}; DIST_CLAVES.forEach(k => out[k] = k === clave ? v : rep[k]);
    return out;
  }
  function foodCostObjPct(){
    const dp = config().distPct;
    if(dp && dp.mp != null) return Math.round(parseFloat(dp.mp) || 0);
    return config().foodCostObj != null ? Math.round(config().foodCostObj) : 35;
  }
  // Fija el objetivo desde CUALQUIER pantalla (Gastos Variables, Punto de
  // Equilibrio) manteniendo sincronizado el reparto de Tesorería: reajusta
  // los otros cuatro para que la suma siga siendo 100, todo en enteros.
  function setFoodCostObjPct(n){
    const dp = distFijar('mp', n);
    config().foodCostObj = dp.mp;
    config().distPct = dp;
  }
  function cierres(){ if(!ge().cierres) ge().cierres = []; return ge().cierres; }
  function mesKey(year, month){ return `${year}-${String(month+1).padStart(2,'0')}`; }
  function isMonthClosed(year, month){ return cierres().includes(mesKey(year, month)); }
  function isDateClosed(fechaStr){
    if(!fechaStr) return false;
    const [y,m] = fechaStr.split('-').map(Number);
    return isMonthClosed(y, m-1);
  }
  async function toggleCierreTe(){
    const key = mesKey(teYear, activeMonth);
    const idx = cierres().indexOf(key);
    if(idx>=0){
      if(!(await confirmModal(t('hr.te.confirmReopenMonth')))) return;
      cierres().splice(idx,1);
    } else {
      if(!(await confirmModal(t('hr.te.confirmCloseMonth')))) return;
      // El ajuste por bajas de ese mes se calcula ANTES de marcarlo cerrado y se congela (ver geBajasAjusteMes).
      const ajusteBajas = geBajasAjusteMesVivo(teYear, activeMonth), ajusteIrpf = geBajasIrpfAjusteMesVivo(teYear, activeMonth);
      cierres().push(key);
      // GG-024: se anota CUÁNDO se cerró, para avisar si después entra una venta de ese mes.
      ge().cierresTs = ge().cierresTs || {}; ge().cierresTs[key] = new Date().toISOString();
      ge().bajasCierre = ge().bajasCierre || {}; ge().bajasCierre[key] = {v: Math.round(ajusteBajas * 100) / 100, i: Math.round(ajusteIrpf * 100) / 100, ts: ge().cierresTs[key]};
    }
    saveDB();
    renderTesoreria();
  }

  // Solo proveedores del área actual (Cocina/Sala) — antes mezclaba los de
  // ambas, así que Sala podía ver sugerencias de proveedores de Cocina y
  // viceversa en el desplegable de gasto.
  function proveedores(){
    const area = currentArea();
    return [...new Set([
      ...DB.ingredients.filter(i => (i.area||'cocina') === area).map(i=>i.supplier),
      ...(DB.providers||[]).filter(p => (p.area||'cocina') === area).map(p=>p.nombre),
    ].filter(Boolean))];
  }

  // Última barrera antes de pintar Gestión Económica, por si se llega
  // aquí saltándose navigate()/renderView() (p.ej. GE.init() a mano desde
  // la consola de un dispositivo de empleado).
  //
  // Fallo real encontrado (10/09): cuando llega una sincronización de la
  // nube mientras se está en Gestión Económica, el código que refresca la
  // pantalla activa (ver core.js) vuelve a llamar a renderView('economia')
  // → GE.init() — y esto forzaba SIEMPRE tab('ventas'), sea cual sea la
  // pestaña en la que se estuviera (Tesorería, Punto de Equilibrio...). Se
  // vivía como "estoy tecleando y de repente salto a Ventas", justo cuando
  // llegaba un guardado en la nube (que puede coincidir con estar
  // escribiendo, porque guardar dispara la subida). El resto de módulos
  // con sub-pestañas (p.ej. Limpieza) sí recuerdan cuál estaba activa al
  // volver a renderizarse — GE ahora hace lo mismo: si ya hay una pestaña
  // pintada, se vuelve a pintar ESA, no la de por defecto.
  // Solo tiene sentido para un autónomo que tributa por módulos — una
  // sociedad paga Impuesto de Sociedades (nunca módulos, que es solo IRPF
  // de persona física), y un autónomo en directa no tiene nada que calcular
  // aquí. Se decide en Mi Negocio, no aquí: esta pestaña solo lee el dato.
  function modulosAplica(){
    const b = DB.business || {};
    return b.formaJuridica === 'autonomo' && b.regimenFiscal === 'modulos';
  }
  function init(){
    if(isGestionLocked('economia')){ denyGestionAccess(); return; }
    if(nominasAlDia()) saveDB();
    fotoExistenciasAuto();
    plan360ActualizarKpis();
    renderChecklist();
    const tabBtn = document.getElementById('ge-tab-modulos');
    if(tabBtn) tabBtn.style.display = modulosAplica() ? '' : 'none';
    const activo = document.querySelector('#view-economia .ge-tab-panel.active');
    const nombreActivo = activo ? activo.id.replace('ge-','') : null;
    const destino = (nombreActivo==='modulos' && !modulosAplica()) ? 'ventas' : nombreActivo;
    tab(TABS.includes(destino) ? destino : 'ventas');
    // Entrar en Gestión Económica desde otra pantalla empieza arriba (tab() ya no sube si la pestaña es la misma).
    if(typeof scrollContentToTop==='function') scrollContentToTop();
  }
  function tab(name){ return conVentasEnCache(() => pintarTab(name)); }   // las ventas se recorren una vez por pantalla, no una por cifra
  function pintarTab(name){
    // Solo se sube al principio al CAMBIAR de pestaña. Muchas acciones (guardar un gasto, marcar algo, cambiar un periodo) repintan la
    // pestaña con tab(<la misma>) y antes devolvían al hostelero arriba del todo, perdiendo el sitio donde estaba trabajando.
    const previa = document.querySelector('#view-economia .ge-tab-panel.active');
    const cambiaDePestana = !previa || previa.id !== 'ge-' + name;
    document.querySelectorAll('#ge-tabs-row .ge-tab').forEach((b,i)=>b.classList.toggle('active', TABS[i]===name));
    document.querySelectorAll('#view-economia .ge-tab-panel').forEach(el=>el.classList.remove('active'));
    document.getElementById('ge-'+name).classList.add('active');
    renderChecklist();
    scrollActiveTabIntoView(document.getElementById('ge-tabs-row'));
    if(name==='ventas') renderVentas();
    if(name==='fijos') renderFijos();
    if(name==='variables') renderVariables();
    if(name==='cdr') renderCDR();
    if(name==='pe') renderPE();
    if(name==='capex') renderCapex();
    if(name==='tesoreria') renderTesoreria();
    if(name==='bc') renderBC();
    if(name==='modulos') renderModulos();
    if(cambiaDePestana && typeof scrollContentToTop==='function') scrollContentToTop();
    requestAnimationFrame(function(){ if(typeof runPolishAnimations==='function') runPolishAnimations(); });
  }

  /* -- Helpers --
     g.importe es la BASE mensual equivalente sin IVA (gfMonthlyImporte ya
     reparte por periodicidad) — el IVA se AÑADE encima para el total con
     IVA, nunca se extrae de un total que ya lo llevara incluido. Mismo
     criterio que Ingredientes/Escandallo/Carta/CAPEX: siempre "base + IVA",
     nunca "importe con IVA incluido, adivina cuánto es cada cosa". */
  function gfMonthlyGross(g){ const m=gfMonthlyImporte(g); const p=g.iva!=null?parseFloat(g.iva):0; return m*(1+p/100); }
  function totalFijosNeto(){ return fijos().reduce((s,g)=>s+gfMonthlyImporte(g),0); }
  function totalFijos(){ return fijos().reduce((s,g)=>s+gfMonthlyGross(g),0); }
  function totalPersonalNeto(){ return fijos().filter(g=>g.categoria==='PERSONAL').reduce((s,g)=>s+gfMonthlyImporte(g),0); }
  function totalPersonal(){ return fijos().filter(g=>g.categoria==='PERSONAL').reduce((s,g)=>s+gfMonthlyGross(g),0); }
  function totalGFNeto(){ return fijos().filter(g=>g.categoria==='FIJOS').reduce((s,g)=>s+gfMonthlyImporte(g),0); }
  function totalGF(){ return fijos().filter(g=>g.categoria==='FIJOS').reduce((s,g)=>s+gfMonthlyGross(g),0); }
  function variablesMes(mes, año=currentYear()){ return variablesActivos().filter(v=>parseInt(v.mes)===mes && parseInt(v.año)===año); }
  function facturacionMes(mes, año=currentYear()){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    return ventasActivasDelMes(mesStr).reduce((s,v)=>s+parseFloat(v.total||0),0);
  }
  // % de IVA de reserva por defecto (Ajustes > Facturación, 10% si no se ha
  // tocado) — solo se usa como último recurso para líneas de venta que no
  // llevan su propio tipo estampado (ventas de antes de este cambio, o de un
  // plato al que nunca se le eligió IVA en Carta/Escandallo).
  // Porcentajes con la coma del idioma ("977,8 %", no "977.8%").
  function pct1(v){ return (Math.round((parseFloat(v)||0)*10)/10).toLocaleString(localeActual(), {minimumFractionDigits:0, maximumFractionDigits:1}); }
  // Con una línea, el de BEBIDAS si el negocio lo puso y la línea es una bebida (ivaPorDefectoDe, js/tpv.js); sin línea, el general.
  function ivaVentasPct(line){
    return parseFloat(ivaPorDefectoDe(line));
  }
  // Agrupa la facturación del mes por tipo de IVA REAL de cada línea vendida
  // (line.ivaPct, estampado al cobrar en finalizeCharge/finalizeSplitOrder),
  // aplicando el % de descuento de la venta proporcionalmente a cada línea.
  // Las líneas sin tipo asignado (ventas antiguas o platos sin IVA elegido)
  // caen en el tipo general por defecto para no perder ese importe del
  // cálculo, pero se contabilizan aparte como "sinAsignar" para poder
  // avisar de que conviene revisarlas.
  function ventasIvaGroups(mes, año=currentYear()){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    const groups = {};
    let sinAsignar = 0;
    const fallbackRate = ivaVentasPct();
    const delMes = ventasActivasDelMes(mesStr), guardado = ventasActivasCache && ventasActivasCache.iva[mesStr];
    if(guardado) return guardado;   // mismo repintado, mismo mes: ya está sumado (nadie modifica el resultado)
    delMes.forEach(sale => {
      const descPct = parseFloat(sale.descuentoPct)||0;
      (sale.items||[]).forEach(line => {
        const grossLine = (parseFloat(line.price)||0) * (parseFloat(line.qty)||0) * (1 - descPct/100);
        if(grossLine > 0 && line.ivaPct == null) sinAsignar += grossLine;
      });
      // El IVA se cuenta POR TICKET y tipo, redondeado (ivaDeTicketPorTipo, js/tpv.js): lo mismo que suman el libro y el paquete del gestor.
      const porTipo = ivaDeTicketPorTipo(sale);
      Object.keys(porTipo).forEach(r => {
        if(porTipo[r].gross <= 0) return;
        if(!groups[r]) groups[r] = {base:0, iva:0};
        groups[r].base += porTipo[r].base; groups[r].iva += porTipo[r].iva;
      });
    });
    geAjustarSenalesIva(groups, mesStr);
    geAjustarAnulaciones(groups, mesStr, fallbackRate);
    const res = {groups, sinAsignar};
    if(ventasActivasCache) ventasActivasCache.iva[mesStr] = res;
    return res;
  }
  // Facturación sin IVA: el IVA cobrado no es ingreso del negocio, hay que reservarlo para Hacienda.
  function facturacionNetaMes(mes, año=currentYear()){
    return Object.values(ventasIvaGroups(mes,año).groups).reduce((s,g)=>s+g.base, 0);
  }
  function ivaVentasMes(mes, año=currentYear()){
    return Object.values(ventasIvaGroups(mes,año).groups).reduce((s,g)=>s+g.iva, 0);
  }
  // Antes había un "% IVA soportado en compras" fijo, configurable a mano,
  // que se aplicaba a cualquier compra sin IVA propio asignado — pero no
  // todas las compras llevan el mismo IVA (10% en materia prima, 21% en
  // packaging...), así que un único % adivinaba mal. Se quita: cada línea
  // usa SIEMPRE su propio IVA real (elegido al darla de alta, obligatorio
  // desde hace tiempo — ver saveGV); si una línea antigua no lo tiene, se
  // trata como 0% en vez de adivinar, para no inventar un dato que no
  // existe (mejor "no lo sé" que un número falso).
  function ivaDeGastoVariable(v){ return parseFloat(v.iva)||0; }
  // v.importe es la base sin IVA (como Ingredientes/Escandallo/Carta/Fijos):
  // el IVA se añade encima, nunca se extrae de un total que ya lo llevara.
  function totalVariablesNetoMes(mes, año=currentYear()){
    return variablesMes(mes,año).reduce((s,v) => s + (parseFloat(v.importe)||0), 0);
  }
  function totalVariablesMes(mes, año=currentYear()){
    return variablesMes(mes,año).reduce((s,v) => {
      const pct = ivaDeGastoVariable(v);
      return s + (parseFloat(v.importe)||0) * (1 + pct/100);
    }, 0);
  }
  function ivaSoportadoComprasMes(mes, año=currentYear()){
    // Solo el IVA DEDUCIBLE: una compra marcada como parcial o no deducible deja fuera su parte (ver deducPct, js/finance.js).
    return variablesMes(mes,año).reduce((s,v) => s + (parseFloat(v.importe)||0) * ivaDeGastoVariable(v) / 100 * deducPct(v) / 100, 0);
  }
  // Usa el histórico (DB.ge.fijosLog) en vez de recalcular siempre con la
  // configuración ACTUAL de gastos fijos, para que un mes/trimestre pasado
  // no cambie de golpe si después se edita un gasto fijo — clave de cara a
  // la liquidación real de IVA con Hacienda.
  function ivaSoportadoFijosMes(mes, año=currentYear()){
    return geIvaSoportadoFijosForMonth(año, mes);
  }
  // IVA soportado en inversiones CAPEX compradas ese mes (deducible en el periodo de la compra).
  function ivaSoportadoCapexMes(mes, año=currentYear()){
    return capex().filter(c=>c.fecha).reduce((s,c)=>{
      const [fy,fm] = c.fecha.split('-').map(Number);
      if(fy===año && (fm-1)===mes) return s + parseFloat(c.importe||0)*(parseFloat(c.iva||0)/100)*capexIvaDeduciblePct(c);
      return s;
    }, 0);
  }
  // sale.comisionPlataforma se guarda ya con el IVA de la plataforma sumado
  // (ver applyDeliveryCommission, js/tpv.js) — hay que descontarlo aquí para
  // no mezclar un importe bruto con el resto de gastos de esta hoja, que
  // están todos en base (ver comentario en gfMonthlyGross más arriba). Antes
  // comisionesMes devolvía el bruto directamente, y resultadoAntesImpMes lo
  // restaba junto a cifras netas; además ese IVA soportado en comisiones
  // nunca se descontaba de ivaLiquidarMes, así que el IVA pagado a la
  // plataforma de delivery no se recuperaba nunca en la liquidación.
  function comisionPlataformaNeta(sale){
    // Si el negocio mete la factura REAL de la plataforma en Gastos
    // Variables, la estimación de cada venta ya no cuenta: si no, se
    // restaría dos veces.
    if(sale.plataforma && sale.plataforma.facturaReal) return 0;
    const bruto = parseFloat(sale.comisionPlataforma||0);
    if(!bruto) return 0;
    const ivaPct = (sale.plataforma && sale.plataforma.ivaPct!=null) ? parseFloat(sale.plataforma.ivaPct) : 0;
    return bruto / (1 + ivaPct/100);
  }
  function ivaSoportadoComisionesMes(mes, año=currentYear()){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    return ventasActivasDelMes(mesStr).filter(v=>!(v.plataforma && v.plataforma.facturaReal)).reduce((s,v)=>s+(parseFloat(v.comisionPlataforma||0) - comisionPlataformaNeta(v)),0);
  }
  // IVA neto a liquidar con Hacienda (modelo 303): repercutido en ventas menos soportado en compras e inversiones.
  // Si es negativo, Hacienda te lo debe a ti (a tu favor).
  function ivaLiquidarMes(mes, año=currentYear()){
    // En módulos el IVA no sale de lo vendido y comprado: es la cuota del
    // régimen simplificado (cuota de los módulos − IVA soportado), que se
    // paga por trimestres. Se reparte por meses para la Cuenta de Resultados.
    if(modulosAplica()){ const r = calcularModulos(año); if(r) return geMesConActividad(año, mes) ? r.ivaQ[Math.floor(mes/3)]/3 : 0; }
    // Otros ingresos (máquinas, alquiler de espacio…) y el autoconsumo del
    // titular también llevan IVA repercutido.
    return ivaVentasMes(mes,año) + geOtrosIngresosIvaMes(año,mes) - ivaSoportadoComprasMes(mes,año) - ivaSoportadoCapexMes(mes,año) - ivaSoportadoFijosMes(mes,año) - ivaSoportadoComisionesMes(mes,año);
  }


  // Comisiones de apps de delivery (Glovo, Uber Eats...) calculadas automáticamente
  // sobre las ventas del mes que llegaron por esas plataformas — en BASE,
  // como el resto de gastos de esta hoja.
  function comisionesMes(mes, año=currentYear()){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    return ventasActivasDelMes(mesStr).reduce((s,v)=>s+comisionPlataformaNeta(v),0);
  }
  // Cuota mensual de inversiones CAPEX financiadas a plazos, mientras dure el pago.
  function capexCuotaMes(mes, año=currentYear()){
    return capex().filter(c=>c.financiado && c.cuotaMensual && c.fecha).reduce((s,c)=>{
      const [fy,fm] = c.fecha.split('-').map(Number);
      const elapsed = (año*12+mes) - (fy*12+(fm-1));
      const cuotas = parseInt(c.cuotas)||0;
      return s + (elapsed>=0 && elapsed<cuotas ? parseFloat(c.cuotaMensual||0) : 0);
    }, 0);
  }
  // Resultado antes de impuestos: facturación neta de IVA menos todos los gastos (compras sin IVA, ya que ese IVA es deducible).
  // Con el motor fiscal (js/finance.js): el sueldo del titular de un
  // autónomo/CB no resta, y las inversiones restan su amortización y sus
  // intereses — no la cuota del préstamo.
  function resultadoAntesImpMes(mes, año=currentYear()){
    return facturacionNetaMes(mes,año) + geOtrosIngresosNetoMes(año,mes) - totalVariablesNetoMes(mes,año) - geVariacionExistenciasMes(año,mes) - geFijosDeduciblesForMonth(año,mes) - comisionesMes(mes,año) - geAmortizacionMes(año,mes) - geInteresesMes(año,mes);
  }
  // Impuesto sobre el beneficio, calculado sobre el AÑO (auditoría
  // contable, 5/10). Antes se aplicaba un % a cada mes con beneficio y los
  // meses en pérdidas no restaban nada: un año con +5.000 en julio y
  // −3.000 en enero pagaba como si hubiera ganado 5.000. Ahora:
  //  · tipo efectivo del año = impuesto del año entero / base del año (en el
  //    año en curso, proyectando lo que lleva a doce meses);
  //  · impuesto acumulado hasta un mes = tipo × beneficio acumulado, menos
  //    las pérdidas de años anteriores que aún se pueden compensar;
  //  · el de cada mes = acumulado hasta ese mes − acumulado hasta el anterior.
  //    Puede salir negativo: es el impuesto provisionado de más que se
  //    devuelve porque luego vino un mes malo, como en el cierre del gestor.
  // Módulos va aparte: el IRPF sale de los módulos, no del beneficio real.
  // La cuenta del año se recalcula una vez por pintado: la caché vive solo
  // hasta que termina el código que se está ejecutando (setTimeout 0), así
  // un dato recién guardado nunca ve una cifra vieja.
  let impMemo = null;
  function memo(key, fn){
    if(!impMemo){ impMemo = new Map(); setTimeout(() => { impMemo = null; }, 0); }
    if(!impMemo.has(key)) impMemo.set(key, fn());
    return impMemo.get(key);
  }
  function baseMesesAño(año){
    // BASE FISCAL: el resultado contable + la parte no deducible de los gastos (ver geAjusteFiscalMes).
    return memo('b'+año, () => getMeses().map((_,m)=>resultadoAntesImpMes(m,año) + geAjusteFiscalMes(año,m)));
  }
  function baseAnualEstimada(año){
    const hoy = new Date();
    const meses = baseMesesAño(año);
    if(año < hoy.getFullYear()) return meses.reduce((s,v)=>s+v,0);
    if(año > hoy.getFullYear()) return 0;
    const n = hoy.getMonth()+1;
    return meses.slice(0,n).reduce((s,v)=>s+v,0) * 12 / n;
  }
  // Pérdidas de años anteriores aún compensables al empezar `año`. Sociedad:
  // sin límite de años (art. 26 LIS). Persona física: 4 años (art. 48 LIRPF).
  // Solo cuenta los años con datos en la app.
  function primerAñoConDatos(){
    return memo('p', () => {
      let min = currentYear();
      activeSales().forEach(v => { const y = parseInt((v.date||'').slice(0,4)); if(y && y < min) min = y; });
      return Math.max(min, currentYear()-10);
    });
  }
  function perdidasCompensables(año){
    return memo('c'+año, () => {
      const limite = fiscalPerfil().personaFisica ? 4 : Infinity;
      let cola = [];
      for(let y = primerAñoConDatos(); y < año; y++){
        cola = cola.filter(x => y - x.y <= limite);
        // A4-H1: un año con ventas archivadas conserva sus gastos pero no sus ingresos: parecería
        // una pérdida enorme y ficticia. Ese año no cuenta (ni para sumar ni para compensar).
        const arch = (DB.business||{}).archivadoHasta;
        if(arch && arch > y + '-01-01') continue;
        let base = baseMesesAño(y).reduce((s,v)=>s+v,0);
        if(base < 0){ cola.push({y, v:-base}); continue; }
        for(const x of cola){ const usa = Math.min(x.v, base); x.v -= usa; base -= usa; }
        cola = cola.filter(x => x.v > 0.005);
      }
      return cola.filter(x => año - x.y <= limite).reduce((s,x)=>s+x.v, 0);
    });
  }
  function irpfModulosAnual(año=currentYear()){
    const r = calcularModulos(año);
    return r ? irpfActividad(r.rendimientoAnual, {sinDificilJustificacion:true, año}) : 0;
  }
  // Tipo efectivo del año (0..1): lo que se enseña en la etiqueta.
  function tipoImpuestoAño(año=currentYear()){
    return memo('t'+año, () => {
      if(modulosAplica()){
        const r = calcularModulos(año);
        return r && r.rendimientoAnual > 0 ? irpfModulosAnual(año) / r.rendimientoAnual : 0;
      }
      const base = Math.max(0, baseAnualEstimada(año) - perdidasCompensables(año));
      const opts = optsImpuesto(año);
      return base > 0 ? impuestoAnual(base, opts) / base : (fiscalPerfil().personaFisica ? 0 : impuestoAnual(1, opts));
    });
  }
  function impuestoAcumulado(mes, año){
    if(mes < 0) return 0;
    if(modulosAplica()) return irpfModulosAnual(año) * (mes+1) / 12;
    const acum = baseMesesAño(año).slice(0, mes+1).reduce((s,v)=>s+v,0);
    return Math.max(0, acum - perdidasCompensables(año)) * tipoImpuestoAño(año);
  }
  function impuestoMes(mes, año=currentYear()){
    if(!geMesConActividad(año, mes)) return 0;
    return impuestoAcumulado(mes, año) - impuestoAcumulado(mes-1, año);
  }
  function pctImpuestoEfectivoMes(){ return tipoImpuestoAño(currentYear()); }
  // Tipo de sociedad cuando el dueño no ha puesto ninguno: el que le
  // corresponde por ley según su tamaño y antigüedad, no un 25% plano que
  // casi ninguna SL pequeña paga. Cooperativa protegida: 20% (Ley 20/1990).
  // Lo que el impuesto de sociedades necesita saber del año que se mira.
  function optsImpuesto(año){
    const b = DB.business || {};
    let incn = parseFloat(b.incnAnterior);
    if(!(incn >= 0)){
      incn = 0; for(let m=0;m<12;m++) incn += facturacionNetaMes(m, año-1);
      if(!(incn > 0)) incn = null;
    }
    const alta = parseInt(b.anyo) || null;
    return {pctDefecto: pctDefectoSociedad(), año, incnAnterior: incn, nuevaCreacion: !!(alta && (año - alta) <= 1)};
  }
  function pctDefectoSociedad(){
    if(fiscalPerfil().forma === 'cooperativa') return 20;   // solo es la sugerencia del campo; el cálculo real va por impuestoCooperativa
    return memo('sug', () => sugerenciaImpuestoSociedad().pct);
  }
  // Pago a cuenta del trimestre del mes visto, según la forma:
  //  · autónomo en directa / CB: modelo 130 = 20% del rendimiento (desde
  //    2027, 19 % con ventas < 250.000 €: pf130Tipo, js/tablas-oficiales.js)
  //    acumulado del año − lo ya pagado en los trimestres anteriores
  //    (art. 110 RIRPF). En una CB lo presenta cada comunero por su parte,
  //    pero la suma es la misma.
  //  · módulos: modelo 131, cada trimestre lo mismo (calcularModulos).
  //  · sociedad: modelo 202 en abril, octubre y diciembre = 18% de la cuota
  //    del último Impuesto de Sociedades (art. 40.2 LIS). Si salió a cero,
  //    no hay pago.
  function pagoACuentaTrimestre(mes, año){
    const p = fiscalPerfil();
    const q = Math.floor(mes/3);
    if(modulosAplica()){
      const r = calcularModulos(año);
      return r ? {modelo:'131', importe:r.pago131Q[q]} : null;
    }
    if(p.personaFisica){
      const meses = baseMesesAño(año);
      // Minoración por rendimientos bajos del año anterior (art. 110.3.c
      // RIRPF, texto consolidado del BOE verificado el 18/11/2026): 100 € por
      // pago hasta 9.000 €, 75 hasta 10.000, 50 hasta 11.000 y 25 hasta 12.000.
      // Se resta en CADA trimestre; lo no aprovechado pasa a los siguientes del
      // año, y lo ya pagado se resta sin minoración (art. 110.1.a): por eso
      // 20 % del acumulado − dedTrim×(q+1) − lo realmente pagado equivale a la
      // letra de la norma (probado a mano en test/fiscal-pendientes.mjs).
      const rnAnt = baseMesesAño(año-1).reduce((s,v)=>s+v,0);
      // Pérdidas del año anterior (rnAnt < 0) = «igual o inferior a 9.000 €» → 100 € (BOE, RIRPF art. 110.3.c). Exactamente 0 = sin dato: no se supone nada.
      const dedTrim = rnAnt === 0 ? 0 : rnAnt <= 9000 ? 100 : rnAnt <= 10000 ? 75 : rnAnt <= 11000 ? 50 : rnAnt <= 12000 ? 25 : 0;
      const pct = pf130Tipo(año).pct;
      let pagado = 0;
      for(let k=0;k<q;k++){
        const acum = meses.slice(0, k*3+3).reduce((s,v)=>s+v,0);
        pagado += Math.max(0, (acum - pfDificilJustificacion(acum, año, k))*pct - dedTrim*(k+1) - pagado);
      }
      const acum = meses.slice(0, mes+1).reduce((s,v)=>s+v,0);
      // Casilla 02 del 130: en simplificada incluye la difícil justificación del acumulado (ver pfDificilJustificacion; en 2026, el 10 % solo en el 4.º trimestre).
      return {modelo:'130', pct, importe: Math.max(0, (acum - pfDificilJustificacion(acum, año, q))*pct - dedTrim*(q+1) - pagado)};
    }
    // El 202 de abril se calcula sobre el último impuesto YA presentado (el de
    // N-2, porque el de N-1 no se presenta hasta julio); octubre y diciembre,
    // sobre el de N-1 (art. 40.2 LIS).
    const añoBase = q === 1 ? año-2 : año-1;
    const baseAnt = Math.max(0, baseMesesAño(añoBase).reduce((s,v)=>s+v,0) - perdidasCompensables(añoBase));
    const cuota = impuestoAnual(baseAnt, optsImpuesto(añoBase));
    // Abril (T2) un pago; octubre y diciembre (T4) dos. T1 y T3, ninguno.
    const pagos = {1:1, 3:2}[q] || 0;
    return (cuota > 0 && pagos) ? {modelo:'202', importe: cuota*0.18*pagos} : null;
  }
  function resultadoMes(mes, año=currentYear()){
    return resultadoAntesImpMes(mes,año) - impuestoMes(mes,año);
  }
  // Impuesto de Sociedades real, no el 25% plano: desde la Ley 7/2024
  // (calendario 2025-2029), casi ninguna SL/SA/SC pequeña paga el 25%.
  // ⚠️ Es una SUGERENCIA, nunca se aplica sola: el dueño pulsa el botón
  // para traerla al campo editable de siempre. "Nueva creación" se
  // aproxima por el año de alta del NEGOCIO en la app — si la sociedad es
  // más vieja que el negocio (p. ej. abre un segundo local), hay que
  // corregirlo a mano, y el texto lo dice. Revisar el calendario cada año:
  // el tipo de "reducida dimensión" baja cada ejercicio hasta 2029.
  function sugerenciaImpuestoSociedad(){
    const anioActual = new Date().getFullYear();
    const anioAlta = parseInt((DB.business||{}).anyo) || null;
    if(anioAlta && (anioActual - anioAlta) <= 1){
      return {pct: 15, motivo: t('hr.res.motivoNuevaCreacion')};
    }
    let facturacionAnterior = 0;
    for(let m=0;m<12;m++) facturacionAnterior += facturacionNetaMes(m, anioActual-1);
    if(facturacionAnterior > 0 && facturacionAnterior < 1000000){
      let anual = 0;
      for(let m=0;m<12;m++) anual += resultadoAntesImpMes(m, anioActual);
      const Ti = tiposIsAño(anioActual);
      if(anual <= 0) return {pct: Ti.micro[0], motivo: t('hr.res.motivoMicro')};
      const tramo1 = Math.min(anual, 50000) * Ti.micro[0]/100;
      const tramo2 = Math.max(0, anual-50000) * Ti.micro[1]/100;
      return {pct: Math.round((tramo1+tramo2)/anual*100*100)/100, motivo: t('hr.res.motivoMicro')};
    }
    if(facturacionAnterior >= 1000000 && facturacionAnterior <= 10000000){
      return {pct: tiposIsAño(anioActual).erd, motivo: t('hr.res.motivoReducida')};
    }
    return {pct: 25, motivo: t('hr.res.motivoGeneral')};
  }

  /* ============================================================
     MÓDULOS (estimación objetiva de IRPF + régimen simplificado de IVA)
     ============================================================
     Solo para quien tributa por módulos — se activa a mano en
     config().regimenFiscal === 'modulos'. Las cifras de cada año (Orden de
     módulos) están en js/tablas-oficiales.js, contrastadas con el BOE.
     No sustituye a la gestoría — es una PREVISIÓN para planificar caja,
     no la declaración oficial (amortización real, prorrateo por horas de
     personal a tiempo parcial, etc. los ajusta siempre la gestoría). */
  // Índice por inicio de actividad: 0,80 el primer año y 0,90 el segundo, contados desde el año que se calcula (antes, desde el de la tabla: en 2027 quien abrió en
  // 2026 seguía con el de primer año). La pantalla guarda el año como texto: por eso parseInt.
  function indiceInicio(anio, año=currentYear()){ const n = año - parseInt(anio); return n === 0 ? 0.80 : n === 1 ? 0.90 : 1; }
  // El aviso de «esto aún es del año pasado», con el dato exacto (js/tablas-oficiales.js). Vacío si todo lo que usa esa pantalla es del año en curso.
  function avisoTablasHtml(cual){
    const txt = avisoTablasTxt(cual, currentYear());
    return txt ? `<p class="txt-xs gg-aviso-tablas" style="color:var(--amber-dark);margin:6px 0 10px"><i class="ti ti-alert-triangle"></i> ${escapeHtml(txt)}</p>` : '';
  }
  function modulosConfig(){
    const c = config();
    if(!c.modulos) c.modulos = {};
    return c.modulos;
  }
  // Personal asalariado: se cuenta solo, de los empleados activos del
  // negocio, para no pedir dos veces el mismo dato — si alguno es a tiempo
  // parcial, el propio dueño puede corregir el número a mano
  // (modulosConfig().personalOverride).
  function modulosPersonalAsalariado(){
    const mc = modulosConfig();
    if(mc.personalOverride != null && mc.personalOverride !== '') return Math.max(0, parseFloat(mc.personalOverride) || 0);
    return (DB.employees||[]).filter(e => e.active !== false).length;
  }
  // Fase 1 → Fase 4 del anexo de la Orden: ver IRPF_MODULOS_REGLAS arriba.
  function calcularModulos(año=currentYear()){
    const mc = modulosConfig();
    const ep = tablaOficial('modulos', año).v[mc.epigrafe];
    if(!ep) return null;
    const asalariados = modulosPersonalAsalariado();
    // Temporada (Orden, instrucciones del Anexo II): potencia, mesas y barra se
    // computan por días de apertura / 365 y el titular por horas / 1.800 (por
    // defecto 8 h al día). Sin esto un negocio de 4 meses tributaba como uno anual.
    const diasT = (mc.temporadaDias > 0 && mc.temporadaDias <= 180) ? parseFloat(mc.temporadaDias) : 0;
    const fT = diasT ? diasT/365 : 1;
    const horasTitular = parseFloat(mc.horasTitular) > 0 ? parseFloat(mc.horasTitular) : 8;
    const noAsalariado = mc.titularTrabaja ? (diasT ? Math.min(1, horasTitular * diasT / 1800) : 1) : 0;
    const kw = (parseFloat(mc.kw) || 0) * fT;
    const mesas = (parseFloat(mc.mesas) || 0) * fT;
    const barra = (parseFloat(mc.barra) || 0) * fT;
    const maqA = Math.max(0, parseFloat(mc.maqA) || 0), maqB = Math.max(0, parseFloat(mc.maqB) || 0);

    // Fase 1: rendimiento neto previo.
    let previoIrpf = asalariados*ep.irpf.asalariado + noAsalariado*ep.irpf.noAsalariado + kw*ep.irpf.kw + mesas*ep.irpf.mesa;
    if(ep.irpf.barra) previoIrpf += barra*ep.irpf.barra;
    previoIrpf += maqA*(ep.irpf.maqA||0) + maqB*(ep.irpf.maqB||0);

    // Fase 2: minoración por incentivos al empleo (tabla de tramos sobre
    // las unidades de personal asalariado) y por amortización (importe
    // real, lo mete el propio negocio — la app no inventa un coeficiente).
    // Orden HAC/1425/2025, Anexo II, fase 2.ª a), comprobado con el texto
    // del BOE: los coeficientes van POR TRAMOS de unidades, como una escala
    // (hasta 1: 0,10; de 1,01 a 3: 0,15; de 3,01 a 5: 0,20; de 5,01 a 8:
    // 0,25; más de 8: 0,30). Si la plantilla creció respecto al año
    // anterior, la diferencia lleva 0,40 y no entra en la escala. La suma
    // de coeficientes se multiplica UNA vez por el rendimiento por unidad
    // del módulo «personal asalariado». (Se aplicaba un solo coeficiente al
    // total, y después n × coeficiente: las dos versiones daban mal.)
    const TRAMOS_EMPLEO = [[1,0.10],[3,0.15],[5,0.20],[8,0.25],[Infinity,0.30]];
    const anterior = mc.asalariadosAnterior != null && mc.asalariadosAnterior !== '' ? Math.max(0, parseFloat(mc.asalariadosAnterior)||0) : null;
    const incremento = anterior != null ? Math.max(0, asalariados - anterior) : 0;
    const enEscala = asalariados - incremento;
    let coefEmpleo = incremento * 0.40, desde = 0;
    for(const [hasta, c] of TRAMOS_EMPLEO){
      if(enEscala <= desde) break;
      coefEmpleo += (Math.min(enEscala, hasta) - desde) * c;
      desde = hasta;
    }
    const minoracionEmpleo = coefEmpleo * ep.irpf.asalariado;
    const amortizacion = Math.max(0, parseFloat(mc.amortizacionAnual) || 0);
    let minorado = Math.max(0, previoIrpf - minoracionEmpleo - amortizacion);

    // Fase 3: índices correctores (temporada O inicio de actividad, nunca
    // los dos — son incompatibles entre sí, lo dice la propia Orden; y el
    // de exceso solo si el rendimiento minorado supera el umbral de este
    // epígrafe).
    let indiceAplicado = null;
    // Índice de pequeña dimensión (0,70-0,90 según habitantes y plantilla): lo
    // escribe el dueño con su gestor; se aplica antes del de temporada o inicio.
    const idxPequena = parseFloat(mc.indicePequena);
    const pequena = idxPequena > 0 && idxPequena < 1;
    if(pequena) minorado *= idxPequena;
    const idxTemporada = diasT ? (diasT<=60 ? 1.50 : diasT<=120 ? 1.35 : 1.25) : 1;
    if(diasT){
      const idx = idxTemporada;
      minorado *= idx; indiceAplicado = {tipo:'temporada', valor:idx};
    } else if(indiceInicio(mc.anioInicio, año) < 1){
      const idx = indiceInicio(mc.anioInicio, año);
      minorado *= idx; indiceAplicado = {tipo:'inicio', valor:idx};
    }
    if(!pequena && minorado > ep.excesoIrpf){
      const exceso = (minorado - ep.excesoIrpf) * 0.30;
      minorado += exceso;
    }

    // Fase 4: reducción general (5 %; en 2026, 10 %, que en los pagos fraccionados cuenta desde el del 4.º trimestre: js/tablas-oficiales.js).
    const redGeneral = tablaOficial('modulosReduccion', año).v;
    const rendimientoAnual = minorado * (1 - redGeneral.anual), rendimientoPagos = minorado * (1 - redGeneral.pagos);

    // Pago fraccionado trimestral (Modelo 131): 4% / 3% (≤1 asalariado) / 2% (ninguno).
    const pctPago = asalariados===0 ? 0.02 : asalariados<=1 ? 0.03 : 0.04;
    const pagoTrimestralIrpf = rendimientoAnual * pctPago;
    // Días de apertura de cada trimestre (temporada desde el 1 del mes de inicio).
    let diasQ = [91, 91, 92, 92];
    if(diasT){
      const ini = Math.min(11, Math.max(0, (parseInt(mc.temporadaMesInicio) || 6) - 1));
      const dm = m => new Date(año, m+1, 0).getDate();
      diasQ = [0,0,0,0]; let rest = diasT;
      for(let k=0; k<12 && rest>0; k++){ const m=(ini+k)%12, d=Math.min(rest, dm(m)); diasQ[Math.floor(m/3)] += d; rest -= d; }
    }
    // 131: igual cada trimestre todo el año; en temporada, solo por los días abiertos.
    const pago131Q = [0,1,2,3].map(q => (q === 3 ? rendimientoAnual : rendimientoPagos) * pctPago * (diasT ? diasQ[q] / diasT : 1));

    // IVA simplificado: su propia tabla (cuota devengada, no rendimiento),
    // con el 1% de "difícil justificación" y el IVA soportado REAL de las
    // compras del negocio (ya registrado en Gastos Variables/Fijos/CAPEX),
    // con el suelo de la "cuota mínima" que fija cada epígrafe.
    let cuotaDevengada = asalariados*ep.iva.empleado + noAsalariado*ep.iva.empleado + kw*ep.iva.kw + mesas*ep.iva.mesa;
    if(ep.iva.barra) cuotaDevengada += barra*ep.iva.barra;
    cuotaDevengada += maqA*(ep.iva.maqA||0) + maqB*(ep.iva.maqB||0);
    const dificilJustif = cuotaDevengada * 0.01;
    // IVA soportado corriente (compras y gastos) del año que se mira; el de
    // las INVERSIONES se deduce aparte, DESPUÉS de la cuota mínima (art. 123
    // RIVA): si no, una compra grande quedaba tapada por la cuota mínima y
    // nunca salía la devolución. El resultado puede ser negativo (a favor).
    let ivaSoportadoAnual = 0, ivaActivosFijos = 0;
    for(let m=0;m<12;m++){
      ivaSoportadoAnual += ivaSoportadoComprasMes(m, año) + ivaSoportadoFijosMes(m, año);
      ivaActivosFijos += ivaSoportadoCapexMes(m, año);
    }
    // En temporada la cuota derivada y la mínima se multiplican por el índice (1,50/1,35/1,25).
    const cuotaMinima = cuotaDevengada * (ep.cuotaMinimaIvaPct/100) * idxTemporada;
    const ivaAnual = Math.max(cuotaMinima, (cuotaDevengada - dificilJustif - ivaSoportadoAnual) * idxTemporada) - ivaActivosFijos;
    // 303 por trimestre: 1T-3T ingreso a cuenta = % del epígrafe × cuota devengada (en
    // temporada, por los días abiertos del trimestre × índice); el 4T liquida el resto.
    const pctCta = (ep.ingresoPct || 2) / 100;
    const ivaQ = [0,1,2].map(q => diasT ? cuotaDevengada / diasT * diasQ[q] * pctCta * idxTemporada : cuotaDevengada * pctCta);
    ivaQ.push(ivaAnual - ivaQ.reduce((s,v)=>s+v, 0));

    return {
      epigrafe: mc.epigrafe, nombreEpigrafe: ep.nombre, asalariados, noAsalariado, kw, mesas, barra,
      previoIrpf, minoracionEmpleo, amortizacion, indiceAplicado, rendimientoAnual,
      pctPago, pagoTrimestralIrpf, pago131Q, ivaQ, maqA, maqB,
      cuotaDevengada, dificilJustif, ivaSoportadoAnual, ivaActivosFijos, cuotaMinima, ivaAnual, ivaTrimestral: ivaAnual/4,
    };
  }
  function ivaLiquidarQTD(mes, año=currentYear()){
    const qStart = Math.floor(mes/3)*3;
    let s = 0;
    for(let m=qStart; m<=mes; m++) s += ivaLiquidarMes(m,año);
    return s;
  }
  // Próximo vencimiento de gastos fijos periódicos (periodicidadMeses>1). El modelo de
  // datos no guarda fecha de alta del gasto, así que usamos el id (basado en Date.now())
  // como ancla aproximada al mes de creación/primer pago — no es perfecto pero es útil
  // en la gran mayoría de casos reales.
  function gfDueInMonth(g, year, month){
    const per = parseInt(g.periodicidadMeses)||1;
    if(per<=1) return null;
    if(!gfPagaEnMes(g, year, month)) return null;
    const day = g.diaPago || 1;
    return `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
  }
  function gfNextDueDate(g, fromYear, fromMonth){
    const per = parseInt(g.periodicidadMeses)||1;
    if(per<=1) return null;
    for(let i=0;i<per;i++){
      const total = fromYear*12 + fromMonth + i;
      const y = Math.floor(total/12), m = ((total%12)+12)%12;
      const date = gfDueInMonth(g,y,m);
      if(date) return {year:y, month:m, date};
    }
    return null;
  }

  /* -- GASTOS FIJOS -- */
  function renderFijos(){
    renderChecklist();
    const personal = fijos().filter(g=>g.categoria==='PERSONAL');
    const generales = fijos().filter(g=>g.categoria==='FIJOS');
    const tpN = totalPersonalNeto(), tgN = totalGFNeto(), totN = tpN+tgN;
    const ivFijos = totalFijos() - totalFijosNeto();
    // El IRPF retenido a los empleados ya va DENTRO del bruto (y por tanto
    // dentro de tpN/totN) — no se suma aparte a ningún total, es solo una
    // cifra informativa para saber cuánto hay que ingresar en el Modelo 111.
    const irpfMes = personal.filter(g=>g.autoCalc).reduce((s,g)=>s+(parseFloat(g.irpfMensual)||0),0);
    document.getElementById('gf-kpis').innerHTML = `
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.personalNoVat')}</div><div class="val">${fmtMoney(tpN)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.fixedNoVat')}</div><div class="val">${fmtMoney(tgN)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.vatSupportedFixed')}</div><div class="val" style="color:var(--muted)">${fmtMoney(ivFijos)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.realMonthlyCost')}</div><div class="val" style="color:var(--ink)">${fmtMoney(totN)}</div></div>
      ${irpfMes>0.001 ? `<div class="ge-kpi" title="${escapeHtml(t('hr.gf.irpfWithheldHint'))}"><div class="lbl">${t('hr.gf.irpfWithheld')}</div><div class="val" style="color:var(--amber-dark)">${fmtMoney(irpfMes)}</div></div>` : ''}`;
    document.getElementById('gf-cost-hint').textContent = t('hr.lbl.realMonthlyCostHint');
    renderGFList('gf-personal', personal);
    // Se descarta por employeeId cuando la línea de gasto ya está enlazada a
    // una ficha (el caso normal desde que existe este enlace); las líneas
    // antiguas sin employeeId siguen comparándose por nombre, para no volver
    // a sugerir a alguien que ya tiene su coste dado de alta desde antes de
    // este cambio.
    const gfEmployeeIds = new Set(personal.filter(g => g.employeeId != null).map(g => g.employeeId));
    const gfNames = new Set(personal.filter(g => g.employeeId == null).map(g => g.nombre.trim().toLowerCase()));
    const empSuggestions = DB.employees.filter(e => !gfEmployeeIds.has(e.id) && !gfNames.has(e.name.trim().toLowerCase()));
    document.getElementById('gf-sugeridos').innerHTML = nominasAlDiaHtml() + (empSuggestions.length ? `
        <div class="gf-sug">
          <span class="gf-sug-t"><i class="ti ti-users"></i> ${t('hr.gf.employeesNoCost')}</span>
          <span class="gf-sug-b">${empSuggestions.map(e => `<button type="button" class="btn btn-sm" onclick="GE.newGFFromEmployee(${e.id})"><i class="ti ti-plus"></i> ${escapeHtml(e.name)}</button>`).join('')}</span>
        </div>` : '');
    renderGFList('gf-fijos', generales);
    document.getElementById('gf-total-val').innerHTML = `${fmtMoney(totN)} <small>+ ${t('common.vat')} ${fmtMoney(ivFijos)} = ${fmtMoney(totalFijos())}</small>`;
    gfRenderResumen(personal.concat(generales), totN);

    const facNeta12 = getMeses().map((_,i)=>facturacionNetaMes(i)).reduce((s,v)=>s+v,0)/12;
    const visEl = document.getElementById('gf-dist-visual');
    const visContent = document.getElementById('gf-visual-content');
    if(facNeta12 > 0){
      visEl.style.display = 'block';
      const items = [
        {lbl:t('hr.lbl.personalNoVat'), v:tpN, pct:tpN/facNeta12*100, color:'var(--olive)'},
        {lbl:t('hr.lbl.fixedNoVat'), v:tgN, pct:tgN/facNeta12*100, color:'#4E6A86'},
      ];
      visContent.innerHTML = items.map(it=>`
        <div class="gf-dist">
          <div class="gf-dist-h">
            <span>${it.lbl}</span>
            <span class="gf-dist-v">${fmtMoney(it.v)} · <b${it.pct>35?' class="is-alto"':''}>${it.pct>999?'&gt;999':pct1(it.pct)}% ${t('hr.lbl.ofSales')}</b></span>
          </div>
          <div class="gf-dist-bar"><i style="width:${Math.min(it.pct/50*100,100)}%;background:${it.color}"></i></div>
        </div>`).join('');
    }else{
      visEl.style.display = 'none';
    }
  }
  // Dos tarjetas arriba: a dónde va cada euro de gasto fijo (barra apilada) y
  // los pagos que NO son mensuales y están al caer — el susto del seguro
  // anual o de la tasa trimestral es lo que más descuadra la caja.
  const GF_COLORES = ['var(--olive)', '#1C1A17', '#C79A2E', '#4E6A86', '#8C5A44', '#7A8F6A', '#B7A98C'];
  function gfRenderResumen(todos, totN){
    const box = document.getElementById('gf-resumen');
    if(!box) return;
    const filas = todos.map(g => ({g, v: gfMonthlyImporte(g)})).filter(x => x.v > 0.004).sort((a,b) => b.v - a.v);
    const suma = filas.reduce((a,x)=>a+x.v,0);
    let comp = '';
    if(filas.length && suma > 0){
      const top = filas.slice(0, 6);
      const resto = filas.slice(6).reduce((a,x)=>a+x.v,0);
      const partes = top.map((x,i)=>({n:gfConceptLabel(x.g.nombre), v:x.v, c:GF_COLORES[i]}));
      if(resto > 0.004) partes.push({n:gl({es:'Otros', ca:'Altres', en:'Other'}), v:resto, c:'#B9B3A6'});
      comp = `<div class="gf-card">
        <h4>${gl({es:'A dónde va cada euro', ca:'On va cada euro', en:'Where each euro goes'})}</h4>
        <div class="ve-barra" role="img" aria-label="${escapeHtml(gl({es:'Reparto del gasto fijo mensual', ca:'Repartiment de la despesa fixa mensual', en:'Monthly fixed cost split'}))}">${partes.map(x=>`<span style="width:${(x.v/suma*100).toFixed(2)}%;background:${x.c}"></span>`).join('')}</div>
        <ul class="gf-leyenda">${partes.map(x=>`<li><i style="background:${x.c}"></i><span>${escapeHtml(x.n)}</span><b>${fmtMoney(x.v)}</b><small>${(x.v/suma*100).toFixed(0)} %</small></li>`).join('')}</ul>
      </div>`;
    }
    const hoy = new Date();
    const prox = todos.filter(g => !g.autoCalc && (parseInt(g.periodicidadMeses)||1) > 1)
      .map(g => ({g, n: gfNextDueDate(g, hoy.getFullYear(), hoy.getMonth())})).filter(x => x.n)
      .sort((a,b) => a.n.date < b.n.date ? -1 : 1).slice(0, 6);
    const pagos = prox.length ? `<div class="gf-card">
        <h4>${gl({es:'Próximos pagos que no son mensuales', ca:'Propers pagaments que no són mensuals', en:'Upcoming non-monthly payments'})}</h4>
        <ul class="gf-prox">${prox.map(x => {
          const d = new Date(x.n.date + 'T12:00:00');
          const dias = Math.round((d - hoy) / 864e5);
          const cuando = dias <= 0 ? gl({es:'hoy', ca:'avui', en:'today'}) : gl({es:'en ' + dias + ' d', ca:'en ' + dias + ' d', en:'in ' + dias + ' d'});
          return `<li><span class="gf-prox-f">${d.toLocaleDateString(localeActual(), {day:'numeric', month:'short'})}</span><span class="gf-prox-n">${escapeHtml(gfConceptLabel(x.g.nombre))}<small>${cuando}</small></span><b>${fmtMoney(parseFloat(x.g.importe)||0)}</b></li>`;
        }).join('')}</ul>
      </div>` : '';
    box.innerHTML = (comp || pagos) ? `<div class="gf-duo${comp && pagos ? '' : ' es-uno'}">${comp}${pagos}</div>` : '';
  }
  const GF_PERIODOS = [
    {v:1, lbl:t('hr.periodo.monthly')}, {v:2, lbl:t('hr.periodo.bimonthly')}, {v:3, lbl:t('hr.periodo.quarterly')},
    {v:4, lbl:t('hr.periodo.fourMonthly')}, {v:6, lbl:t('hr.periodo.semiannual')}, {v:12, lbl:t('hr.periodo.annual')}
  ];
  function renderGFList(elId, items){
    document.getElementById(elId).innerHTML = items.length ? items.map(g=>{
      const periodoMeses = parseInt(g.periodicidadMeses)||1;
      const mensual = gfMonthlyImporte(g);
      const gIva = g.iva!=null ? parseFloat(g.iva) : 0;
      const chips = [];
      if(periodoMeses>1){
        const pl = GF_PERIODOS.find(p => p.v === periodoMeses);
        chips.push(`<span class="gf-chip">${escapeHtml(pl ? pl.lbl : t('hr.gf.everyMonths').replace('${n}', periodoMeses))}</span>`);
      }
      if(g.autoCalc) chips.push(`<span class="gf-chip is-auto">${gl({es:'Nómina automática', ca:'Nòmina automàtica', en:'Automatic payroll'})}</span>`);
      if(g.categoria==='PERSONAL' && gfEsRetribucionTitular(g)) chips.push(`<span class="gf-chip">${gl({es:'Titular', ca:'Titular', en:'Owner'})}</span>`);
      if(gIva > 0) chips.push(`<span class="gf-chip">${t('common.vat')} ${gIva}%</span>`);
      if(g.retencion) chips.push(`<span class="gf-chip">${gl({es:'Retención', ca:'Retenció', en:'Withholding'})}</span>`);
      if(g.categoria!=='PERSONAL' && deducChip(g)) chips.push(deducChip(g));
      if(g.categoria!=='PERSONAL' && gfEsPrestamo(g.nombre)) chips.push(`<span class="gf-chip is-aviso">${gl({es:'Préstamo: mejor en Inversiones', ca:'Préstec: millor a Inversions', en:'Loan: better in Investments'})}</span>`);
      if(g.categoria!=='PERSONAL' && g.iva==null) chips.push(`<span class="gf-chip is-aviso">${gl({es:'Falta el IVA', ca:'Falta l\'IVA', en:'VAT missing'})}</span>`);
      if(periodoMeses>1 && !g.autoCalc && !g.mesPago) chips.push(`<span class="gf-chip is-aviso">${gl({es:'Sin mes de factura', ca:'Sense mes de factura', en:'No invoice month'})}</span>`);
      const detalles = [];
      if(g.proveedor) detalles.push(`<i class="ti ti-building-store"></i> ${escapeHtml(g.proveedor)}${g.nifProveedor?' · '+escapeHtml(g.nifProveedor):''}`);
      if(g.diaPago) detalles.push(t('hr.gf.payDay').replace('${d}', g.diaPago));
      // "mensual" YA es la base sin IVA (gfMonthlyImporte): el IVA se AÑADE
      // encima, nunca se extrae de "mensual" como si ya lo llevara dentro.
      if(gIva > 0) detalles.push(`${t('hr.lbl.base')} ${fmtMoney(mensual)} + ${t('common.vat')} ${gIva}% (${fmtMoney(mensual*gIva/100)})`);
      if(periodoMeses>1){
        detalles.push(`${t('hr.gf.everyMonths').replace('${n}', periodoMeses)} · ${fmtMoney(parseFloat(g.importe||0))}${t('hr.gf.perPayment')}`);
        const today = new Date();
        const next = gfNextDueDate(g, today.getFullYear(), today.getMonth());
        if(next) detalles.push(`<span class="gf-prox-tag">${t('hr.gf.nextDue').replace('${date}', new Date(next.date + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'short', year:'numeric'}))}</span>`);
      }
      if(g.autoCalc) detalles.push(t('hr.gf.autoCalcSummary').replace('${neto}', fmtMoney(parseFloat(g.sueldoNeto||0))).replace('${bruto}', fmtMoney(g.sueldoBruto||0)).replace('${ss}', fmtMoney(g.ssEmpresa||0)).replace('${irpf}', fmtMoney(g.irpfMensual||0)));
      if(g.facturaId) detalles.push(`<i class="ti ti-paperclip"></i> ${t('factura.attachLabel')}`);
      const clave = 'gf-' + g.id;
      const abierta = ggPlegableAbierta(clave);
      const hayExtra = detalles.length || g.notas;
      return `
      <div class="gf-fila plegable${abierta ? ' is-abierta' : ''}" data-pl="${clave}" onclick="ggTogglePlegable(event, this)">
        <div class="gf-nom"><b>${escapeHtml(gfConceptLabel(g.nombre))}</b>${chips.length ? `<span class="gf-chips">${chips.join('')}</span>` : ''}</div>
        <div class="gf-imp">${fmtMoney(mensual)}${periodoMeses>1?'<small>/'+gl({es:'mes', ca:'mes', en:'mo'})+'</small>':''}</div>
        ${ggMenuAcciones([
          {icono:'ti-edit', texto:t('common.edit'), fn:`GE.editGF(${g.id})`},
          {icono:'ti-copy', texto:gl({es:'Duplicar', ca:'Duplicar', en:'Duplicate'}), fn:`GE.dupGF(${g.id})`},
          {icono:'ti-trash', texto:t('common.delete'), fn:`GE.deleteGF(${g.id})`, peligro:true}
        ])}
        ${hayExtra ? `<button type="button" class="pl-chev" aria-expanded="${abierta}" aria-label="${escapeHtml(gl({es:'Ver el resto', ca:'Veure la resta', en:'Show more'}))}" onclick="event.stopPropagation();ggTogglePlegable(event, this.closest('.plegable'))"><i class="ti ti-chevron-down"></i></button>` : ''}
        ${hayExtra ? `<div class="gf-det pl-extra">${detalles.join(' · ')}${g.notas?`${detalles.length?' · ':''}<i class="ti ti-note"></i> ${escapeHtml(g.notas)}`:''}</div>` : ''}
      </div>`;
    }).join('')
    : `<div class="empty gf-vacio"><i class="ti ti-receipt-2"></i><span>${t('hr.gf.emptyList')}</span></div>`;
  }
  // GG-126: «Avisar N días antes». Un gasto NUEVO nace con 3; uno que ya existía sin el campo se abre vacío (guardarlo no
  // enciende un aviso que nadie pidió); vacío = sin aviso. null (no '') es lo que se guarda al vaciarlo.
  function gfAvisoDiasInicial(g){
    if(g && g.avisoDias != null && g.avisoDias !== '') return g.avisoDias;
    if(g && 'avisoDias' in g) return '';
    return editingGF ? '' : RECIBOS_AVISO_DIAS_DEFECTO;
  }
  function avisoDiasLeer(id){
    const el = document.getElementById(id); if(!el || el.value === '') return null;
    const n = parseInt(el.value, 10);
    return isNaN(n) ? null : Math.max(0, Math.min(30, n));
  }
  function dupGF(id){
    const g = fijos().find(x=>x.id===id); if(!g) return;
    editingGF = null;
    const c = JSON.parse(JSON.stringify(g));
    delete c.id; delete c.facturaId; delete c.employeeId;
    c.nombre = (c.nombre || '') + ' ' + gl({es:'(copia)', ca:'(còpia)', en:'(copy)'});
    openGFModal(c.categoria==='PERSONAL' ? t('hr.gf.titlePersonal') : t('hr.gf.titleFixed'), c);
  }
  function newGF(cat){
    editingGF = null;
    openGFModal(cat==='PERSONAL'?t('hr.gf.titlePersonal'):t('hr.gf.titleFixed'), {nombre:'',importe:'',diaPago:'',categoria:cat, periodicidadMeses:1});
  }
  function newGFFromEmployee(employeeId){
    const emp = DB.employees.find(e => e.id === employeeId);
    if(!emp) return;
    editingGF = null;
    // Enlazada a la ficha del empleado (employeeId), no solo al nombre en
    // texto libre: así no se puede duplicar por una errata ni desincroniza
    // si el empleado se renombra más adelante.
    openGFModal(t('hr.gf.titlePersonal'), {nombre:emp.name,importe:'',diaPago:'',categoria:'PERSONAL', periodicidadMeses:1, employeeId});
  }
  function editGF(id){
    const g = fijos().find(x=>x.id===id); if(!g) return;
    editingGF = id;
    openGFModal(t('hr.gf.titleEdit'), g);
  }
  // Factura adjunta pendiente de guardar con este gasto fijo — el archivo
  // se sube y se comprime ANTES de pulsar Guardar (async), así que no
  // puede vivir directamente en el objeto del gasto hasta que exista.
  let gfPendingFacturaId = null;
  async function gfAttachFactura(input){
    const file = input.files[0];
    if(!file) return;
    const id = await guardarFacturaAdjunta(file);
    if(!id) { input.value = ''; return; }
    if(gfPendingFacturaId) borrarFacturaAdjunta(gfPendingFacturaId);
    gfPendingFacturaId = id;
    const box = document.getElementById('gf-factura-box');
    if(box) box.innerHTML = facturaAdjuntaPreviewHtml(id, 'GE.gfRemoveFactura()');
  }
  function gfRemoveFactura(){
    if(gfPendingFacturaId) borrarFacturaAdjunta(gfPendingFacturaId);
    gfPendingFacturaId = null;
    const box = document.getElementById('gf-factura-box');
    if(box) box.innerHTML = `<input type="file" id="gf-factura-input" accept="image/*,application/pdf" onchange="GE.gfAttachFactura(this)">`;
  }
  // Selector de deducibilidad, compartido por Gastos fijos y variables (prefijo 'gf' / 'gv').
  function deducSelectHtml(pre, x){
    x = x || {};
    const p = deducPct(x);
    const modo = x.deducRevisar ? 'rev' : p >= 100 ? 'total' : p <= 0 ? 'no' : 'parcial';
    // Opciones como botones (no un <select>): el selector nativo de Android se salía de la estética de la app (vídeo 15/11).
    // El valor vive en un <input hidden> con el mismo id de antes, así que deducLeer() no cambia.
    const op = (v, tx) => `<button type="button" class="ded-op${modo === v ? ' is-on' : ''}" data-v="${v}" aria-pressed="${modo === v}" onclick="deducElegir('${pre}', '${v}', this)">${tx}</button>`;
    return `<div class="field"><label>${gl({es:'¿Es deducible?', ca:'És deduïble?', en:'Is it deductible?'})}</label>
      <input type="hidden" id="${pre}-f-deduc" value="${modo}">
      <div class="ded-ops" role="group">
        ${op('total', gl({es:'Sí, del todo', ca:'Sí, del tot', en:'Yes, fully'}))}
        ${op('parcial', gl({es:'Solo en parte', ca:'Només en part', en:'Only partly'}))}
        ${op('no', gl({es:'No deducible', ca:'No deduïble', en:'Not deductible'}))}
        ${op('rev', gl({es:'No lo sé', ca:'No ho sé', en:'Not sure'}))}
      </div>
      <div class="txt-xs ded-ej">${gl({es:'No deducible: atenciones a clientes, multas, gastos personales. «No lo sé» = pendiente de revisar con tu gestor.', ca:'No deduïble: atencions a clients, multes, despeses personals. «No ho sé» = pendent de revisar amb el teu gestor.', en:'Not deductible: client entertainment, fines, personal costs. «Not sure» = to check with your accountant.'})}</div>
      <div id="${pre}-f-deduc-box" style="display:${modo === 'parcial' ? 'block' : 'none'};margin-top:8px"><label>${gl({es:'% deducible', ca:'% deduïble', en:'% deductible'})}</label><input type="number" id="${pre}-f-deduc-pct" min="1" max="99" step="1" value="${modo === 'parcial' ? Math.round(p) : ''}" placeholder="50"></div>
      <details class="ded-mas"><summary>${gl({es:'¿Qué significa?', ca:'Què significa?', en:'What does it mean?'})}</summary><div class="txt-xs">${gl({es:'Afecta al impuesto sobre el beneficio y al IVA que te puedes deducir. La app no decide qué es deducible: pregúntaselo a tu gestoría (el % de un gasto mixto, p. ej. un vehículo o los suministros de un local que también es vivienda, depende de tu caso). Mientras dudes, márcalo «pendiente»: cuenta como deducible y la previsión de impuestos te lo avisa.', ca:'Afecta l\'impost sobre el benefici i l\'IVA que et pots deduir. L\'app no decideix què és deduïble: pregunta-ho a la teva gestoria (el % d\'una despesa mixta, p. ex. un vehicle o els subministraments d\'un local que també és habitatge, depèn del teu cas). Mentre dubtis, marca-ho «pendent»: compta com a deduïble i la previsió d\'impostos t\'ho avisa.', en:'It affects profit tax and the VAT you can deduct. The app does not decide what is deductible: ask your accountant (the % for a mixed expense, e.g. a vehicle or utilities of a premises that is also a home, depends on your case). While unsure, mark it «pending»: it counts as deductible and the tax forecast warns you.'})}</div></details></div>`;
  }
  // Se publica directamente en window: declararla aquí Y asignarla dos líneas después la contaba la auditoría estática como duplicada.
  window.deducElegir = function(pre, v, btn){
    document.getElementById(pre + '-f-deduc').value = v;
    btn.parentElement.querySelectorAll('.ded-op').forEach(b => { const on = b === btn; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
    document.getElementById(pre + '-f-deduc-box').style.display = v === 'parcial' ? 'block' : 'none';
  };
  function deducLeer(pre){
    const el = document.getElementById(pre + '-f-deduc'); if(!el) return {};
    if(el.value === 'no') return {deducPct:0, deducRevisar:false};
    if(el.value === 'parcial'){ const p = parseFloat(document.getElementById(pre + '-f-deduc-pct').value); return {deducPct: (p > 0 && p < 100) ? p : 50, deducRevisar:false}; }
    if(el.value === 'rev') return {deducPct:100, deducRevisar:true};
    return {deducPct:100, deducRevisar:false};
  }
  function deducChip(x){
    if(x.deducRevisar) return `<span class="gf-chip is-amber">${gl({es:'Deducible: revisar', ca:'Deduïble: revisar', en:'Deductible: review'})}</span>`;
    const p = deducPct(x);
    if(p >= 100) return '';
    return `<span class="gf-chip is-aviso">${p <= 0 ? gl({es:'No deducible', ca:'No deduïble', en:'Not deductible'}) : gl({es:p + ' % deducible', ca:p + ' % deduïble', en:p + ' % deductible'})}</span>`;
  }
  // Un préstamo metido como gasto fijo se cuenta ENTERO como gasto (devolución incluida) y el resultado sale más bajo que el real.
  function gfEsPrestamo(nombre){ return /pr[eé]stamo|hipoteca|leasing|renting?|financiaci[oó]n|cuota del banco/i.test(nombre || ''); }
  function gfAvisoPrestamo(valor){
    const el = document.getElementById('gf-prestamo-aviso'); if(el) el.style.display = gfEsPrestamo(valor) ? 'block' : 'none';
  }
  function openGFModal(title, g){
    gfPendingFacturaId = g.facturaId || null;
    const sugerencias = (g.categoria==='PERSONAL'?GF_PERSONAL:GF_FIJOS).map(s=>`<option value="${escapeHtml(gfConceptLabel(s))}">`).join('');
    const autoCalc = !!g.autoCalc;
    // Antes había un único "% Retenciones (IRPF + SS trabajador)" mezclado —
    // servía para calcular el bruto, pero no dejaba ver cuánto de eso era
    // IRPF (lo que hay que declarar en el Modelo 111) frente a Seguridad
    // Social del trabajador. Una ficha antigua que solo tenga el combinado
    // (g.retPct) se reparte con un valor típico de IRPF (15%) y el resto a
    // SS trabajador, para no cambiarle el bruto ya calculado a nadie.
    const irpfPctVal = g.irpfPct != null ? g.irpfPct : (g.retPct != null ? Math.min(15, g.retPct) : 15);
    const ssTrabPctVal = g.ssTrabPct != null ? g.ssTrabPct : (g.retPct != null ? Math.max(0, g.retPct - 15) : ssTiposContrato('indefinido').trabajador);
    openModal(`
      <div class="modal-header"><h3>${title}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <div class="gf-mh">${gl({es:'Qué gasto es', ca:'Quina despesa és', en:'What it is'})}</div>
      <div class="field">
        <label>${t('hr.lbl.concept')}</label>
        <input type="text" id="gf-f-nombre" list="gf-sugerencias" value="${escapeHtml(g.nombre)}" oninput="GE.gfAvisoPrestamo(this.value)">
        <datalist id="gf-sugerencias">${sugerencias}</datalist>
      </div>
      <div id="gf-prestamo-aviso" class="te-avisos" style="display:${g.categoria !== 'PERSONAL' && gfEsPrestamo(g.nombre) ? 'block' : 'none'}"><p><i class="ti ti-alert-triangle"></i> ${gl({es:'Esto parece un préstamo. No lo metas como gasto fijo: la parte que devuelve el préstamo NO es gasto y tu resultado saldría más bajo que el real. Regístralo como inversión «financiada» en la pestaña Inversiones: allí se separa solo en intereses (gasto) y devolución (caja).', ca:'Això sembla un préstec. No ho posis com a despesa fixa: la part que retorna el préstec NO és despesa i el teu resultat sortiria més baix que el real. Registra\'l com a inversió «finançada» a la pestanya Inversions: allà se separa sol en interessos (despesa) i devolució (caixa).', en:'This looks like a loan. Do not enter it as a fixed cost: the part that repays the loan is NOT an expense and your result would look lower than it is. Record it as a «financed» investment in the Investments tab: it splits itself into interest (expense) and repayment (cash).'})}</p></div>
      ${g.categoria==='PERSONAL' ? `
      <div class="gf-mh">${gl({es:'Nómina', ca:'Nòmina', en:'Payroll'})}</div>
      <label style="display:flex;align-items:flex-start;gap:8px;font-weight:400;margin-bottom:4px;cursor:pointer">
        <input type="checkbox" id="gf-f-titular" ${gfEsRetribucionTitular(g)?'checked':''} style="width:auto;margin-top:3px">
        <span>${t('hr.gf.esTitular')}</span>
      </label>
      <div class="txt-xs" style="color:var(--muted);margin:0 0 12px 26px">${fiscalPerfil().personaFisica ? t('hr.gf.esTitularHintPF') : t('hr.gf.esTitularHintSoc')}</div>
      <label style="display:flex;align-items:center;gap:8px;font-weight:400;margin-bottom:10px;cursor:pointer">
        <input type="checkbox" id="gf-f-autocalc" ${autoCalc?'checked':''} onchange="GE.toggleGFAutoCalc()" style="width:auto">
        ${t('hr.gf.autoCalcCheckbox')}
      </label>
      <div id="gf-autocalc-fields" style="display:${autoCalc?'block':'none'}">
        <div class="field-row">
          <div class="field"><label>${t('hr.gf.brutoAnual')}</label><input type="number" id="gf-f-brutoanual" min="0" step="1" value="${g.brutoAnual||''}" oninput="GE.recalcGFAuto()"></div>
          <div class="field"><label>${t('hr.gf.hijosTrab')}</label><input type="number" id="gf-f-hijos" min="0" step="1" value="${g.hijosTrab||''}" oninput="GE.recalcGFAuto()"></div>
        </div>
        <div class="txt-xs" style="color:var(--muted);margin:-4px 0 10px">${t('hr.gf.brutoAnualHint')}</div>
        <div class="field-row">
          <div class="field"><label>${t('hr.gf.netMonthlySalary')}</label><input type="number" id="gf-f-neto" min="0" step="0.01" value="${g.sueldoNeto||''}" oninput="GE.recalcGFAuto()"></div>
          <div class="field"><label>${t('hr.gf.irpfPct')}</label><input type="number" id="gf-f-irpfpct" min="0" max="99" step="0.1" value="${irpfPctVal}" oninput="GE.recalcGFAuto()"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${t('hr.gf.contrato')}</label><select id="gf-f-contrato" onchange="GE.gfContratoCambia()">
            <option value="indefinido" ${(g.contrato||'indefinido')==='indefinido'?'selected':''}>${t('hr.gf.contratoIndef')}</option>
            <option value="temporal" ${g.contrato==='temporal'?'selected':''}>${t('hr.gf.contratoTemp')}</option>
            <option value="discontinuo" ${g.contrato==='discontinuo'?'selected':''}>${t('hr.gf.contratoDisc')}</option>
            ${fiscalPerfil().forma === 'sociedad' ? `<option value="administrador" ${g.contrato==='administrador'?'selected':''}>${t('hr.gf.contratoAdmin')}</option>` : ''}
          </select></div>
          <div class="field"><label>${t('hr.gf.mesesActivos')}</label><input type="number" id="gf-f-mesesact" min="1" max="12" step="1" value="${g.mesesActivos||''}" oninput="GE.recalcGFAuto()"></div>
          <div class="field"><label>${t('hr.gf.grupo')}</label><select id="gf-f-grupo" onchange="GE.recalcGFAuto()">
            ${[1,2,3,4,5,6,7,8,9,10,11].map(n=>`<option value="${n}" ${parseInt(g.grupo||7)===n?'selected':''}>${n}</option>`).join('')}
          </select></div>
          <div class="field"><label>${t('hr.gf.pagas')}</label><select id="gf-f-pagas" onchange="GE.recalcGFAuto()">
            <option value="12" ${(g.pagas||12)==12?'selected':''}>${t('hr.gf.pagas12')}</option>
            <option value="14" ${g.pagas==14?'selected':''}>${t('hr.gf.pagas14')}</option>
          </select></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${t('hr.gf.jornada')}</label><input type="number" id="gf-f-jornada" min="1" max="100" step="1" value="${g.jornada||100}" oninput="GE.recalcGFAuto()"></div>
          <div class="field"><label>${t('hr.gf.cortos')}</label><input type="number" id="gf-f-cortos" min="0" step="1" value="${g.contratosCortos||''}" oninput="GE.recalcGFAuto()"></div>
        </div>
        <div class="field-row">
          <div class="field"><label>${t('hr.gf.ssTrabPct')}</label><input type="number" id="gf-f-sstrabpct" min="0" max="99" step="0.1" value="${ssTrabPctVal}" oninput="GE.recalcGFAuto()"></div>
          <div class="field"><label>${t('hr.gf.companySsPct')}</label><input type="number" id="gf-f-sspct" min="0" max="100" step="0.1" value="${g.ssPct!=null?g.ssPct:ssTiposContrato(g.contrato).empresa}" oninput="GE.recalcGFAuto()"></div>
        </div>
        <div class="ge-kpi-grid" style="margin-bottom:10px">
          <div class="ge-kpi"><div class="lbl">${t('hr.gf.grossSalary')}</div><div class="val" id="gf-auto-bruto">0,00 €</div></div>
          <div class="ge-kpi"><div class="lbl">${t('hr.gf.companySs')}</div><div class="val" id="gf-auto-ss">0,00 €</div></div>
          <div class="ge-kpi"><div class="lbl">${t('hr.gf.irpfWithheld')}</div><div class="val" id="gf-auto-irpf" style="color:var(--amber-dark)">0,00 €</div></div>
          <div class="ge-kpi"><div class="lbl">${t('hr.gf.totalCompanyCost')}</div><div class="val" id="gf-auto-total" style="color:var(--ink)">0,00 €</div></div>
        </div>
        <p id="gf-auto-smi" class="txt-xs" style="display:none;color:var(--red);margin:-4px 0 10px"><i class="ti ti-alert-triangle"></i> ${t('hr.gf.bajoSmi').replace('${smi}', fmtMoney(tablaOficial('smiMes').v * 14))}</p>
        ${avisoTablasHtml('nomina')}
      </div>
      ${autoCalc && !(fiscalPerfil().personaFisica && gfEsRetribucionTitular(g)) ? gfExtrasFormHtml(g) : ''}
      ` : ''}
      <div class="gf-mh">${gl({es:'Importe y pago', ca:'Import i pagament', en:'Amount and payment'})}</div>
      <div class="field-row">
        <div class="field"><label>${g.categoria==='PERSONAL'?t('hr.lbl.amountEur'):t('hr.lbl.amountNoVat')} ${autoCalc?'<span class="ge-auto">AUTO</span>':''}</label><input type="number" id="gf-f-importe" min="0" step="0.01" value="${g.importe}" ${autoCalc?'readonly':''}></div>
        <div class="field"><label>${t('hr.gf.payDayLabel')}</label><input type="number" id="gf-f-dia" min="1" max="31" placeholder="25" value="${g.diaPago||''}"></div>
      </div>
      <div class="field"><label>${gl({es:'Avisar N días antes del pago', ca:'Avisar N dies abans del pagament', en:'Remind me N days before payment'})}</label><input type="number" id="gf-f-aviso" min="0" max="30" step="1" inputmode="numeric" placeholder="3" value="${gfAvisoDiasInicial(g)}"><div class="txt-xs" style="color:var(--muted);margin-top:4px">${gl({es:'Necesita el día de pago. Sale en la campana. Vacío = sin aviso.', ca:'Necessita el dia de pagament. Surt a la campana. Buit = sense avís.', en:'Needs the payment day. Shows in the bell. Empty = no reminder.'})}</div></div>
      <div class="field">
        <label>${t('hr.gf.payPeriodicity')}</label>
        <select id="gf-f-periodo" ${autoCalc?'disabled':''}>
          ${GF_PERIODOS.map(p=>`<option value="${p.v}" ${(autoCalc?1:(parseInt(g.periodicidadMeses)||1))===p.v?'selected':''}>${p.lbl}</option>`).join('')}
        </select>
        ${autoCalc?`<small style="color:var(--muted)">${t('hr.gf.autoCalcMonthlyHint')}</small>`:''}
      </div>
      ${!autoCalc ? `<div class="field"><label>${t('hr.gf.mesPago')}</label><select id="gf-f-mespago">
        <option value="">—</option>
        ${getMeses().map((m,i)=>`<option value="${i+1}" ${parseInt(g.mesPago)===i+1?'selected':''}>${m}</option>`).join('')}
      </select><div class="txt-xs" style="color:var(--muted);margin-top:4px">${t('hr.gf.mesPagoHint')}</div></div>` : ''}
      ${g.categoria!=='PERSONAL' ? `<div class="gf-mh">${gl({es:'Proveedor e impuestos', ca:'Proveïdor i impostos', en:'Supplier and taxes'})}</div><div class="field-row">
        <div class="field"><label>${t('common.supplier')}</label><input type="text" id="gf-f-prov" value="${escapeHtml(g.proveedor||'')}"></div>
        <div class="field"><label>${t('hr.gv.nifProveedor')}</label><input type="text" id="gf-f-nif" value="${escapeHtml(g.nifProveedor||'')}" placeholder="B12345678"></div>
      </div>` : ''}
      ${g.categoria!=='PERSONAL' ? `<div class="field"><label>${t('hr.lbl.vatType')}</label>${ivaSelect('gf-f-iva', g.iva)}</div>
      <div class="field"><label>${t('hr.gf.retencion')}</label><select id="gf-f-ret">
        <option value="">${t('hr.gf.retNone')}</option>
        <option value="115_19" ${g.retencion==='115_19'?'selected':''}>${t('hr.gf.ret115')}</option>
        <option value="111_15" ${g.retencion==='111_15'?'selected':''}>${t('hr.gf.ret111_15')}</option>
        <option value="111_7" ${g.retencion==='111_7'?'selected':''}>${t('hr.gf.ret111_7')}</option>
      </select><div class="txt-xs" style="color:var(--muted);margin-top:4px">${t('hr.gf.retHint')}</div></div>
      ${deducSelectHtml('gf', g)}` : ''}
      <div class="gf-mh">${gl({es:'Notas y factura', ca:'Notes i factura', en:'Notes and invoice'})}</div>
      <div class="field">
        <label>${t('hr.lbl.commentOptional')}</label>
        <textarea id="gf-f-notas" rows="2" placeholder="${t('hr.gf.internalNotesPh')}">${escapeHtml(g.notas||'')}</textarea>
      </div>
      <div class="field">
        <label>${t('factura.attachLabel')}</label>
        <div id="gf-factura-box">${g.facturaId && facturaAdjunta(g.facturaId)
          ? facturaAdjuntaPreviewHtml(g.facturaId, 'GE.gfRemoveFactura()')
          : `<input type="file" id="gf-factura-input" accept="image/*,application/pdf" onchange="GE.gfAttachFactura(this)">`}</div>
      </div>
      <input type="hidden" id="gf-f-cat" value="${g.categoria}">
      <input type="hidden" id="gf-f-empid" value="${g.employeeId!=null?g.employeeId:''}">
      <div class="modal-footer">
        <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
        <button class="btn btn-primary" onclick="GE.saveGF()">${t('common.save')}</button>
      </div>
    `);
    if(autoCalc) recalcGFAuto();
  }
  function toggleGFAutoCalc(){
    const on = document.getElementById('gf-f-autocalc').checked;
    document.getElementById('gf-autocalc-fields').style.display = on ? 'block' : 'none';
    const importeInput = document.getElementById('gf-f-importe');
    importeInput.readOnly = on;
    // El sueldo neto que se pide arriba es SIEMPRE mensual ("Sueldo neto
    // MENSUAL") — si además se pudiera fijar una periodicidad de pago
    // distinta (p.ej. trimestral), gfMonthlyImporte() volvería a dividir
    // ese total ya mensual entre 3, descuadrando el coste real. Con
    // auto-cálculo activo, la periodicidad queda fija en Mensual.
    const periodoSel = document.getElementById('gf-f-periodo');
    if(periodoSel){ periodoSel.disabled = on; if(on) periodoSel.value = '1'; }
    if(on) recalcGFAuto();
  }
  // Sueldo bruto = neto / (1 - (IRPF% + SS trabajador%)); SS empresa = bruto
  // * ss%; coste total EMPRESA = bruto + SS empresa (el IRPF y la SS del
  // trabajador ya van descontados DENTRO del bruto, no son coste aparte:
  // es dinero del propio sueldo del empleado que la empresa retiene y
  // paga por él, no un gasto extra del negocio).
  // Los tipos, las bases y el salario mínimo de cada año están en js/tablas-oficiales.js.
  // Socio-administrador de una SL con control efectivo: no cotiza como asalariado
  // (va en el RETA, cuota de autónomos aparte como gasto fijo) y su retención es
  // del 35 % (19 % si la sociedad facturó menos de 100.000 € el año anterior).
  function ssTiposContrato(contrato, año){
    if(contrato === 'administrador') return {empresa:0, trabajador:0};
    const T = tablaOficial('ssTipos', año).v;
    return contrato === 'temporal' ? T.temporal : T.indefinido;
  }
  function gfContratoCambia(){
    const c = ssTiposContrato(document.getElementById('gf-f-contrato').value);
    document.getElementById('gf-f-sspct').value = c.empresa;
    document.getElementById('gf-f-sstrabpct').value = c.trabajador;
    if(document.getElementById('gf-f-contrato').value === 'administrador'){
      let fact = 0; for(let m=0;m<12;m++) fact += facturacionNetaMes(m, currentYear()-1);
      document.getElementById('gf-f-irpfpct').value = (fact > 0 && fact < 100000) ? 19 : 35;
    }
    recalcGFAuto();
  }
  // Con 14 pagas, el neto que se escribe es el de CADA paga, y las dos
  // extra se devengan poco a poco todo el año: el coste de cada mes es el
  // bruto × 14/12 (más la SS, que también se cotiza prorrateada). Sin esto,
  // el coste anual de una plantilla de 14 pagas salía un 16% corto, y en
  // junio y diciembre la caja se quedaba sin prever.
  // La SS no se paga sobre el sueldo tal cual, sino sobre una BASE con suelo
  // (según el grupo de cotización, proporcional a la jornada si es parcial) y
  // techo. Por encima del techo, la cotización de solidaridad (art. 19 bis
  // LGSS), por tramos. Y cada contrato temporal de menos de 30 días lleva un
  // recargo al terminar (art. 151 LGSS). Las cifras de cada año:
  // js/tablas-oficiales.js.
  // Seguridad Social de la EMPRESA sobre un bruto mensual: la base con suelo
  // y techo, más la solidaridad por encima del techo. Lo usan la nómina base
  // (calcNomina) y las horas extra (nominaExtrasMes), para que una y otra
  // cotizen igual y el tope no se aplique dos veces.
  function ssEmpresaDeBrutoMes(brutoMes, ssPct, opts={}){
    const jornada = Math.min(100, Math.max(1, parseFloat(opts.jornada) || 100)) / 100;
    const mins = tablaOficial('baseMin', opts.año).v, tope = tablaOficial('baseMax', opts.año).v;
    const baseMin = (mins[parseInt(opts.grupo)] || mins.resto) * jornada;
    const base = Math.min(tope, Math.max(baseMin, brutoMes));
    let solidaridad = 0, desde = 0;
    const exceso = Math.max(0, brutoMes - tope);
    for(const [hastaPct, pct] of tablaOficial('solidaridad', opts.año).v){
      const hasta = hastaPct * tope;
      if(exceso <= desde) break;
      solidaridad += (Math.min(exceso, hasta) - desde) * pct / 100;
      desde = hasta;
    }
    return {base, solidaridad, ssEmpresa: base * ssPct/100 + solidaridad};
  }
  function calcNomina(neto, irpfPct, ssTrabPct, ssPct, pagas, opts={}){
    const retPct = irpfPct + ssTrabPct;
    const bruto = retPct < 100 ? neto / (1 - retPct/100) : 0;
    const brutoMes = bruto * (pagas||12) / 12;
    const ss = ssEmpresaDeBrutoMes(brutoMes, ssPct, opts);
    const cortos = (parseFloat(opts.contratosCortos) || 0) * tablaOficial('contratoCorto', opts.año).v;
    const ssEmpresa = ss.ssEmpresa + cortos;
    return {bruto, brutoMes, base: ss.base, ssEmpresa, irpfMensual: brutoMes * irpfPct/100, total: brutoMes + ssEmpresa};
  }
  // Horas extra y pluses de UN mes (ex = {horas, precioHora, plusCot, plusNoCot}),
  // sobre el bruto mensual de la nómina de convenio (g.brutoMes, g.ssPct,
  // g.ssTrabPct, g.irpfPct, g.grupo, g.jornada).
  // · Cotizan a la SS las horas extra y los pluses que se marquen como «cotizan»:
  //   suman a la base de cotización, con el mismo tope que el sueldo.
  //   Lo que pasa del tope solo paga la solidaridad.
  // · El IRPF se aplica al tipo de la nómina: es una APROXIMACIÓN (la retención
  //   real de un mes con extras depende del algoritmo AEAT completo).
  // · Qué pluses cotizan y cuáles no (transporte, dietas exentas…) y si las horas
  //   de fuerza mayor cotizan aparte, lo confirma el GESTOR: la app pide marcarlo
  //   y, si hay duda, cuenta el plus como cotizable (que es lo prudente para la caja).
  function nominaExtrasMes(ex, g){
    const cent = v => Math.round(v * 100) / 100;
    const horas = Math.max(0, parseFloat(ex.horas) || 0), precio = Math.max(0, parseFloat(ex.precioHora) || 0);
    const plusCot = Math.max(0, parseFloat(ex.plusCot) || 0), plusNoCot = Math.max(0, parseFloat(ex.plusNoCot) || 0);
    const horasImp = cent(horas * precio);
    const cot = cent(horasImp + plusCot);          // lo que cotiza
    const total = cent(cot + plusNoCot);           // todo lo que cobra el empleado por extras
    const B0 = Math.max(0, parseFloat(g.brutoMes) || 0);
    const ssDelta = ssEmpresaDeBrutoMes(B0 + cot, g.ssPct, g).ssEmpresa - ssEmpresaDeBrutoMes(B0, g.ssPct, g).ssEmpresa;   // g.año: el del mes de los extras
    const ssTrabDelta = cot * (parseFloat(g.ssTrabPct) || 0) / 100;
    const irpfDelta = total * (parseFloat(g.irpfPct) || 0) / 100;
    return {
      total, cot,
      ssEmpresaDelta: cent(ssDelta),
      costeEmpresa: cent(total + ssDelta),           // lo que le cuestan al negocio los extras
      irpfDelta: cent(irpfDelta),
      ssTrabDelta: cent(ssTrabDelta),
      netoDelta: cent(total - ssTrabDelta - irpfDelta),
    };
  }
  // Retención de IRPF de un trabajador por el algoritmo oficial de la AEAT (límites y
  // rebaja de cada año: js/tablas-oficiales.js), sin discapacidad, pensiones ni movilidad.
  // Trabajador soltero o sin cónyuge a cargo (situación 3) por defecto. Devuelve el tipo en %.
  const RET_ESCALA = [[12450,19],[20200,24],[35200,30],[60000,37],[300000,45],[Infinity,47]];
  function retencionIrpfTrabajador(retrib, cotizTrab, o={}){
    if(!(retrib > 0)) return 0;
    const hijos = Math.max(0, parseInt(o.hijos) || 0);
    const R = tablaOficial('retencion', o.año).v, limite = (o.limites || R.limites)[Math.min(2, hijos)];
    if(retrib <= limite) return 0;
    const rnt = retrib - cotizTrab;
    let red = 0;
    if(rnt <= 14852) red = 7302;
    else if(rnt <= 17673.52) red = 7302 - 1.75 * (rnt - 14852);
    else if(rnt <= 19747.50) red = 2364.34 - 1.14 * (rnt - 17673.52);
    const base = Math.max(0, rnt - 2000 - Math.max(0, red));
    const escala = b => { let c = 0, d = 0; for(const [h, p] of RET_ESCALA){ if(b <= d) break; c += (Math.min(b, h) - d) * p/100; d = h; } return c; };
    const minimo = 5550 + [2400, 2700, 4000].slice(0, hijos).reduce((s,v)=>s+v, 0) + Math.max(0, hijos - 3) * 4500;
    let cuota = Math.max(0, escala(base) - escala(minimo));
    // Rebaja de los sueldos bajos (desde 2027). Va ANTES del tope del 43 %: con ese orden 20.000 € brutos sin hijos dan el 7,03 %, que es lo que sale en los
    // ejemplos publicados; al revés darían 5,69 %.
    const mi = R.minoracion;
    if(mi) cuota = Math.max(0, cuota - Math.max(0, mi.importe - mi.baja * Math.max(0, retrib - mi.hasta)));
    if(retrib <= 35200) cuota = Math.min(cuota, 0.43 * (retrib - limite));
    let tipo = Math.floor(cuota / retrib * 10000) / 100;
    if(o.temporal) tipo = Math.max(2, tipo);   // contrato < 1 año: mínimo 2 % (art. 86.2 RIRPF)
    return tipo;
  }
  /* NÓMINAS AL DÍA AL CAMBIAR DE AÑO. Una nómina automática se guarda YA calculada (importe, SS, IRPF), así que en enero seguía costando lo que decían las tablas
     del año anterior hasta que alguien la abría y la guardaba. Ahora pasa sola a las del año nuevo, sin tocar los meses de antes:
       · Lo que escribió el dueño se respeta: un porcentaje puesto a mano se queda; solo se mueve el que era exactamente el de la tabla de su año.
       · Con el bruto anual escrito, la retención y el neto se recalculan (igual que en la ficha). Sin él, el neto y la retención se quedan como están.
       · En el histórico (DB.ge.fijosLog) se apunta el cambio con fecha del día 1 del primer mes ABIERTO del año: diciembre sigue leyendo su foto, y un mes ya cerrado
         no se mueve. Las fotos que ya hubiera de este año se corrigen en su sitio.
     Es determinista y va marcado (`g.tablas`): dos aparatos que lo hagan a la vez escriben lo mismo, y no se repite. */
  function nominaEnTablas(g, de, a){
    const td = ssTiposContrato(g.contrato, de), ta = ssTiposContrato(g.contrato, a), igual = (x, y) => Math.abs((parseFloat(x) || 0) - y) < 0.0005;
    const ssPct = igual(g.ssPct, td.empresa) ? ta.empresa : (parseFloat(g.ssPct) || 0), ssTrabPct = igual(g.ssTrabPct, td.trabajador) ? ta.trabajador : (parseFloat(g.ssTrabPct) || 0);
    let irpfPct = parseFloat(g.irpfPct) || 0, sueldoNeto = parseFloat(g.sueldoNeto) || 0;
    const pagas = parseInt(g.pagas) || 12, B = parseFloat(g.brutoAnual) || 0;
    if(B > 0){
      const ssTrab = B * ssTrabPct / 100;
      if(g.contrato !== 'administrador') irpfPct = retencionIrpfTrabajador(B, ssTrab, {hijos: g.hijosTrab, temporal: g.contrato === 'temporal', año: a});
      sueldoNeto = +((B - ssTrab - B * irpfPct / 100) / pagas).toFixed(2);
    }
    const nom = calcNomina(sueldoNeto, irpfPct, ssTrabPct, ssPct, pagas, {grupo: g.grupo, jornada: g.jornada, contratosCortos: g.contratosCortos, año: a});
    const fd = g.mesesActivos >= 1 && g.mesesActivos < 12 ? g.mesesActivos / 12 : 1;
    return {ssPct, ssTrabPct, irpfPct, sueldoNeto, sueldoBruto: nom.bruto, ssEmpresa: nom.ssEmpresa * fd, irpfMensual: nom.irpfMensual * fd, importe: +(nom.total * fd).toFixed(2)};
  }
  function nominasAlDia(){
    const hoy = new Date(), a = hoy.getFullYear(), T = TABLAS_OFICIALES[a];
    if(!T) return null;   // sin tablas de este año no hay nada que mover (y la ficha ya dice cuáles usa)
    // `rev`: si a mitad de año se cargan más datos del mismo año (la Orden de cotización, retroactiva a enero), se vuelven a calcular.
    const suAño = g => parseInt(g.tablas) || 2026;   // sin marca = guardada antes del 25/12/2026
    const viejas = fijos().filter(g => g.categoria === 'PERSONAL' && g.autoCalc && (suAño(g) < a || (suAño(g) === a && a > 2026 && (g.tablasRev || 0) < (T.rev || 0))));
    if(!viejas.length) return null;
    const ym = m => `${a}-${String(m + 1).padStart(2, '0')}`;
    let mes = 0; while(mes <= hoy.getMonth() && (ge().cierres || []).includes(ym(mes))) mes++;
    if(mes > hoy.getMonth()) return null;   // todo lo que va de año está cerrado: se hará cuando empiece el mes siguiente
    const desde = ym(mes) + '-01', finAntes = `${a - 1}-12-31`, log = ge().fijosLog = ge().fijosLog || [];
    const copia = (e, fecha) => Object.assign(JSON.parse(JSON.stringify(e)), {fecha}), porFecha = () => log.sort((x, y) => x.fecha.localeCompare(y.fecha));
    // Sin ninguna foto anterior, el año pasado se quedaría leyendo la nueva: se apunta antes cómo estaba (solo si el negocio ya usaba la app entonces).
    const inicio = geInicioActividad();
    if(!log.some(e => e.fecha < desde) && inicio && inicio <= finAntes){ if(log.length) log.push(copia(porFecha()[0], finAntes)); else snapshotGeFijosNeto(finAntes); }
    porFecha();
    const cambios = viejas.map(g => ({g, importe: parseFloat(g.importe) || 0, irpf: parseFloat(g.irpfMensual) || 0, n: nominaEnTablas(g, suAño(g), a)}));
    const pf = fiscalPerfil().personaFisica;
    const corrige = e => (e.items || []).forEach(it => {
      const c = cambios.find(x => x.g.id === it.id); if(!c || Math.abs((parseFloat(it.importe) || 0) - c.importe) > 0.005) return;   // una foto con otro sueldo no es esta nómina
      const d = c.n.importe - c.importe, tit = gfEsRetribucionTitular(c.g);
      it.importe = c.n.importe; if(it.sueldoBruto != null){ it.sueldoBruto = c.n.sueldoBruto; it.ssEmpresa = c.n.ssEmpresa; it.irpfMensual = c.n.irpfMensual; }
      e.totalNeto += d; e.totalGross += d; e.personalNeto += d; if(tit && e.retribTitular != null) e.retribTitular += d;
      if(!(pf && tit) && e.irpfMensual != null) e.irpfMensual += c.n.irpfMensual - c.irpf;
    });
    const vigente = log.filter(e => e.fecha < desde).pop(), hayDesde = log.some(e => e.fecha === desde), hayMas = log.some(e => e.fecha >= desde);
    if(vigente && !hayDesde && vigente.items) log.push(copia(vigente, desde));
    log.filter(e => e.fecha >= desde).forEach(corrige);
    cambios.forEach(({g, n}) => {
      const de = suAño(g);
      if(de < a) g.porAnio = {...(g.porAnio || {}), [de]: {ssPct: g.ssPct, ssTrabPct: g.ssTrabPct, irpfPct: g.irpfPct, sueldoBruto: g.sueldoBruto, pagas: g.pagas, grupo: g.grupo, jornada: g.jornada}};
      Object.assign(g, n, {tablas: a, tablasRev: T.rev || 0});
    });
    if(vigente && !vigente.items && !hayMas) snapshotGeFijosNeto(desde);   // foto antigua sin detalle: se toma la de ahora
    porFecha();
    const dif = cambios.reduce((s, c) => s + c.n.importe - c.importe, 0);
    ge().nominasAlDia = {año: a, n: cambios.length, dif: +dif.toFixed(2)};   // lo cuenta Gastos fijos hasta que el dueño dice «Entendido»
    return ge().nominasAlDia;
  }
  function nominasAlDiaHtml(){
    const x = ge().nominasAlDia; if(!x || x.visto) return '';
    const d = Math.abs(x.dif) < 0.005 ? gl({es:'el coste no cambia', ca:'el cost no canvia', en:'the cost does not change'}) : gl({es:'coste al mes: ', ca:'cost al mes: ', en:'monthly cost: '}) + (x.dif > 0 ? '+' : '−') + fmtMoney(Math.abs(x.dif));
    return `<div class="gf-aldia" role="status"><i class="ti ti-refresh"></i><span>${escapeHtml(gl({
      es:`Nóminas automáticas calculadas ya con las tablas oficiales de ${x.año} (${d}). Los meses de antes no se tocan. Repasa el neto y la retención con tu gestoría.`,
      ca:`Nòmines automàtiques calculades ja amb les taules oficials de ${x.año} (${d}). Els mesos d'abans no es toquen. Repassa el net i la retenció amb la teva gestoria.`,
      en:`Automatic payrolls now use the official ${x.año} tables (${d}). Earlier months stay as they were. Go over net pay and withholding with your accountant.`}))}</span>
      <button class="btn btn-sm" onclick="GE.nominasAlDiaVisto()">${gl({es:'Entendido', ca:'Entesos', en:'Got it'})}</button></div>`;
  }
  function nominasAlDiaVisto(){ if(ge().nominasAlDia) ge().nominasAlDia.visto = true; saveDB(); renderFijos(); }
  // Fijo discontinuo: solo cuesta los meses de actividad (cotiza y cobra en esos meses).
  // El gasto se reparte en 12 para que el coste del AÑO sea el real.
  function factorDiscontinuo(){
    const c = (document.getElementById('gf-f-contrato')||{}).value;
    const n = parseInt((document.getElementById('gf-f-mesesact')||{}).value);
    return (c === 'discontinuo' && n >= 1 && n < 12) ? n/12 : 1;
  }
  function nominaOpts(){
    const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
    return {grupo: v('gf-f-grupo'), jornada: v('gf-f-jornada'), contratosCortos: v('gf-f-cortos')};
  }
  // Con el bruto anual de tablas escrito, el neto y la retención SE CALCULAN (la
  // nómina real parte del salario de convenio, no del neto): se rellenan los dos
  // campos de siempre para que todo lo demás (coste, SS, 111) siga igual.
  function nominaDesdeBruto(){
    const B = parseFloat((document.getElementById('gf-f-brutoanual')||{}).value) || 0;
    if(!(B > 0)) return;
    const ssTrabPct = parseFloat(document.getElementById('gf-f-sstrabpct').value) || 0;
    const pagas = parseInt((document.getElementById('gf-f-pagas')||{}).value) || 12;
    const contrato = (document.getElementById('gf-f-contrato')||{}).value;
    const ssTrab = B * ssTrabPct / 100;
    // El administrador no va por la tabla de los trabajadores: su retención es fija (35 % o 19 %) y está escrita en su campo.
    const tipo = contrato === 'administrador' ? (parseFloat(document.getElementById('gf-f-irpfpct').value) || 0) : retencionIrpfTrabajador(B, ssTrab, {hijos: (document.getElementById('gf-f-hijos')||{}).value, temporal: contrato === 'temporal'});
    document.getElementById('gf-f-irpfpct').value = tipo;
    document.getElementById('gf-f-neto').value = ((B - ssTrab - B * tipo / 100) / pagas).toFixed(2);
  }
  function recalcGFAuto(){
    nominaDesdeBruto();
    const neto = parseFloat(document.getElementById('gf-f-neto').value) || 0;
    const irpfPct = parseFloat(document.getElementById('gf-f-irpfpct').value) || 0;
    const ssTrabPct = parseFloat(document.getElementById('gf-f-sstrabpct').value) || 0;
    const ssPct = parseFloat(document.getElementById('gf-f-sspct').value) || 0;
    const pagasEl = document.getElementById('gf-f-pagas');
    const {bruto, ssEmpresa, irpfMensual, total} = calcNomina(neto, irpfPct, ssTrabPct, ssPct, pagasEl ? parseInt(pagasEl.value) : 12, nominaOpts());
    const fd = factorDiscontinuo();
    document.getElementById('gf-auto-bruto').textContent = fmtMoney(bruto);
    document.getElementById('gf-auto-ss').textContent = fmtMoney(ssEmpresa * fd);
    document.getElementById('gf-auto-irpf').textContent = fmtMoney(irpfMensual * fd);
    document.getElementById('gf-auto-total').textContent = fmtMoney(total * fd);
    document.getElementById('gf-f-importe').value = (total * fd).toFixed(2);
    // Aviso, no bloqueo: a tiempo parcial es legal cobrar menos.
    const smiEl = document.getElementById('gf-auto-smi');
    if(smiEl){
      const anual = bruto * (pagasEl ? parseInt(pagasEl.value) : 12);
      const jor = Math.min(100, Math.max(1, parseFloat(nominaOpts().jornada) || 100)) / 100;
      smiEl.style.display = (anual > 0 && anual < tablaOficial('smiMes').v * 14 * jor) ? '' : 'none';
    }
  }
  // Horas extra y pluses por MES (g.extrasMes['AAAA-MM'] = {horas, precioHora, plusCot, plusNoCot}).
  // Solo con nómina automática: sin el bruto de convenio no hay tope de cotización que aplicar.
  const GF_EX_AVISO = gl({es:'Cuentan como coste del mes y como IRPF del Modelo 111. Solo los pluses que cotizan suben la base de cotización (con el tope). Qué plus cotiza y las horas de fuerza mayor: pendiente de revisar con el gestor.', ca:'Compten com a cost del mes i com a IRPF del Model 111. Només els pluses que cotitzen pugen la base de cotització (amb el topall). Quin plus cotitza i les hores de força major: pendent de revisar amb la gestoria.', en:'They count as the month\'s cost and as withholding for Form 111. Only bonuses subject to social security raise the contribution base (up to the cap). Which bonus is subject and overtime due to force majeure: pending review with your accountant.'});
  function gfExtrasFormHtml(g){
    const ym = todayStr().slice(0,7);
    const v = (g.extrasMes||{})[ym] || {};
    const num = x => (x==null || x==='') ? '' : x;
    const campo = (id, lbl, val, step) => `<div class="field"><label for="${id}">${escapeHtml(lbl)}</label><input type="number" id="${id}" min="0" step="${step}" inputmode="decimal" value="${num(val)}" oninput="GE.gfExtrasRecalc()"></div>`;
    return `<div class="gf-mh">${gl({es:'Horas extra y pluses', ca:'Hores extra i pluses', en:'Overtime and bonuses'})}</div>
      <div class="field-row">
        <div class="field"><label for="gf-ex-mes">${gl({es:'Mes', ca:'Mes', en:'Month'})}</label><input type="month" id="gf-ex-mes" value="${ym}" onchange="GE.gfExtrasCargarMes()"></div>
        ${campo('gf-ex-horas', gl({es:'Horas extra', ca:'Hores extra', en:'Overtime hours'}), v.horas, '0.5')}
      </div>
      <div class="field-row">
        ${campo('gf-ex-precio', gl({es:'Precio de la hora extra (€)', ca:'Preu de l\'hora extra (€)', en:'Overtime hourly rate (€)'}), v.precioHora, '0.01')}
        ${campo('gf-ex-plus-cot', gl({es:'Pluses que cotizan (€)', ca:'Pluses que cotitzen (€)', en:'Bonuses subject to social security (€)'}), v.plusCot, '0.01')}
      </div>
      <div class="field-row">
        ${campo('gf-ex-plus-nocot', gl({es:'Pluses que NO cotizan (€)', ca:'Pluses que NO cotitzen (€)', en:'Bonuses NOT subject to social security (€)'}), v.plusNoCot, '0.01')}
        <div class="field"><label>${gl({es:'Coste del mes para la empresa', ca:'Cost del mes per a l\'empresa', en:'Month cost for the business'})}</label><div class="val" id="gf-ex-coste" style="font-weight:600">0,00 €</div></div>
      </div>
      <div class="txt-xs" style="color:var(--muted);margin:-4px 0 10px">${escapeHtml(GF_EX_AVISO)}</div>`;
  }
  // Lee el bloque de horas extra del formulario (mes + importes).
  function gfExtrasLeerForm(){
    const val = id => { const el = document.getElementById(id); return el ? el.value : ''; };
    return {ym: val('gf-ex-mes'), ex: {horas: val('gf-ex-horas'), precioHora: val('gf-ex-precio'), plusCot: val('gf-ex-plus-cot'), plusNoCot: val('gf-ex-plus-nocot')}};
  }
  function gfExtrasVacio(ex){ return ['horas','precioHora','plusCot','plusNoCot'].every(k => !(parseFloat(ex[k]) > 0)); }
  // Coste en vivo del mes: con la nómina que hay escrita en el formulario (no la guardada).
  function gfExtrasRecalc(){
    const el = document.getElementById('gf-ex-coste'); if(!el) return;
    const num = id => parseFloat((document.getElementById(id)||{}).value) || 0;
    const pagas = parseInt((document.getElementById('gf-f-pagas')||{}).value) || 12;
    const nom = calcNomina(num('gf-f-neto'), num('gf-f-irpfpct'), num('gf-f-sstrabpct'), num('gf-f-sspct'), pagas, nominaOpts());
    const {ex} = gfExtrasLeerForm();
    const r = nominaExtrasMes(ex, {brutoMes: nom.brutoMes, ssPct: num('gf-f-sspct'), ssTrabPct: num('gf-f-sstrabpct'), irpfPct: num('gf-f-irpfpct'), grupo: nominaOpts().grupo, jornada: nominaOpts().jornada, año: parseInt(gfExtrasLeerForm().ym) || currentYear()});
    el.textContent = fmtMoney(r.costeEmpresa);
  }
  // Al cambiar de mes en la ficha, se cargan los importes de ESE mes (si los hay).
  function gfExtrasCargarMes(){
    const {ym} = gfExtrasLeerForm();
    const g = editingGF ? fijos().find(x=>x.id===editingGF) : null;
    const v = (g && g.extrasMes && g.extrasMes[ym]) || {};
    const set = (id, x) => { const el = document.getElementById(id); if(el) el.value = (x==null) ? '' : x; };
    set('gf-ex-horas', v.horas); set('gf-ex-precio', v.precioHora); set('gf-ex-plus-cot', v.plusCot); set('gf-ex-plus-nocot', v.plusNoCot);
    gfExtrasRecalc();
  }
  function saveGF(){
    const nombre = document.getElementById('gf-f-nombre').value.trim();
    const importe = parseFloat(document.getElementById('gf-f-importe').value);
    if(!nombre){ showToast(t('msg.conceptRequired')); return; }
    if(isNaN(importe) || importe<0){ showToast(t('msg.enterAmount')); return; }
    const catVal = document.getElementById('gf-f-cat').value;
    const ivaEl = document.getElementById('gf-f-iva');
    if(catVal!=='PERSONAL' && ivaEl && ivaEl.value===''){ showToast(t('msg.chooseIvaForExpense')); return; }
    // Un gasto que no es mensual sin su mes de factura deja el IVA en un mes
    // inventado y nadie se entera: aquí se pide, diciendo para qué.
    const perSel = document.getElementById('gf-f-periodo'), mesSel = document.getElementById('gf-f-mespago');
    const autoOn = !!(document.getElementById('gf-f-autocalc')||{}).checked;
    if(!autoOn && perSel && !perSel.disabled && (parseInt(perSel.value)||1) > 1 && mesSel && !mesSel.value){ showToast(t('ck.faltaMes')); mesSel.focus(); return; }
    const autocalcEl = document.getElementById('gf-f-autocalc');
    const isAutoCalc = !!(autocalcEl && autocalcEl.checked);
    const data = {
      nombre:nombre.toUpperCase(), importe, diaPago:parseInt(document.getElementById('gf-f-dia').value)||null,
      avisoDias: avisoDiasLeer('gf-f-aviso'),
      categoria: catVal,
      // El sueldo neto del auto-cálculo es siempre MENSUAL — con otra
      // periodicidad, gfMonthlyImporte() lo dividiría otra vez entre los
      // meses del periodo, descuadrando el coste real.
      periodicidadMeses: isAutoCalc ? 1 : (parseInt(document.getElementById('gf-f-periodo').value)||1),
      notas: document.getElementById('gf-f-notas').value.trim(),
      iva: ivaEl ? parseFloat(ivaEl.value) : 0,
      facturaId: gfPendingFacturaId || null,
      // Mes de la factura de un gasto que no es mensual: su IVA se deduce ESE
      // mes entero (art. 99 LIVA), aunque el gasto se reparta en la Cuenta
      // de Resultados. Y proveedor + NIF, para el libro de gastos y el 347.
      mesPago: document.getElementById('gf-f-mespago') ? (parseInt(document.getElementById('gf-f-mespago').value) || null) : null,
      proveedor: document.getElementById('gf-f-prov') ? document.getElementById('gf-f-prov').value.trim().toUpperCase() : '',
      nifProveedor: document.getElementById('gf-f-nif') ? document.getElementById('gf-f-nif').value.trim().toUpperCase() : '',
      esTitular: (catVal==='PERSONAL' && document.getElementById('gf-f-titular')) ? document.getElementById('gf-f-titular').checked : null,
      retencion: (catVal!=='PERSONAL' && document.getElementById('gf-f-ret')) ? (document.getElementById('gf-f-ret').value || null) : null,
      ...(catVal!=='PERSONAL' ? deducLeer('gf') : {}),
    };
    const empIdVal = document.getElementById('gf-f-empid').value;
    if(empIdVal !== '') data.employeeId = parseInt(empIdVal);
    if(isAutoCalc){
      const neto = parseFloat(document.getElementById('gf-f-neto').value) || 0;
      const irpfPct = parseFloat(document.getElementById('gf-f-irpfpct').value) || 0;
      const ssTrabPct = parseFloat(document.getElementById('gf-f-sstrabpct').value) || 0;
      const ssPct = parseFloat(document.getElementById('gf-f-sspct').value) || 0;
      const pagas = parseInt(document.getElementById('gf-f-pagas').value) || 12;
      const nom = calcNomina(neto, irpfPct, ssTrabPct, ssPct, pagas, nominaOpts());
      Object.assign(data, nominaOpts());
      const bruto = nom.bruto;
      data.autoCalc = true;
      data.tablas = currentYear(); data.tablasRev = (TABLAS_OFICIALES[currentYear()] || {}).rev || 0;   // con qué tablas se ha calculado (nominasAlDia)
      data.pagas = pagas;
      data.contrato = document.getElementById('gf-f-contrato').value;
      data.sueldoNeto = neto;
      data.brutoAnual = parseFloat((document.getElementById('gf-f-brutoanual')||{}).value) || null;
      data.hijosTrab = parseInt((document.getElementById('gf-f-hijos')||{}).value) || null;
      data.irpfPct = irpfPct;
      data.ssTrabPct = ssTrabPct;
      data.ssPct = ssPct;
      data.sueldoBruto = bruto;
      const fd = factorDiscontinuo();
      data.mesesActivos = fd < 1 ? parseInt(document.getElementById('gf-f-mesesact').value) : null;
      data.ssEmpresa = nom.ssEmpresa * fd;
      data.irpfMensual = nom.irpfMensual * fd;
    }else{
      data.autoCalc = false;
      delete data.sueldoNeto; delete data.irpfPct; delete data.ssTrabPct; delete data.retPct; delete data.ssPct; delete data.sueldoBruto; delete data.ssEmpresa; delete data.irpfMensual;
    }
    // Horas extra y pluses: cada mes se guarda aparte y no se pisa al editar otro. Si el gasto deja de ser de
    // nómina automática (o es el titular), los meses ya anotados se conservan, por si vuelve a serlo.
    const prevEx = editingGF ? ((fijos().find(x=>x.id===editingGF)||{}).extrasMes || {}) : {};
    if(isAutoCalc && catVal==='PERSONAL' && !(fiscalPerfil().personaFisica && data.esTitular)){
      const {ym, ex} = gfExtrasLeerForm();
      const mapa = {...prevEx};
      // A4-N2: las horas extra de un mes CERRADO no se tocan (cambiarían el coste y el 111 de un mes ya presentado).
      const antes = prevEx[ym] || null, igual = (!antes && gfExtrasVacio(ex)) || (antes && ['horas','precioHora','plusCot','plusNoCot'].every(k => (parseFloat(antes[k])||0) === (parseFloat(ex[k])||0)));
      if(ym && !igual && isDateClosed(ym + '-01')){
        showToast(gl({es:'Ese mes está cerrado: sus horas extra y pluses no se pueden cambiar. Reabre el mes en Tesorería si hace falta.', ca:'Aquest mes està tancat: les seves hores extra i plusos no es poden canviar. Reobre el mes a Tesoreria si cal.', en:'That month is closed: its overtime and bonuses cannot be changed. Reopen the month in Treasury if needed.'}), 6000);
        return;
      }
      if(gfExtrasVacio(ex)) delete mapa[ym]; else mapa[ym] = {horas: parseFloat(ex.horas)||0, precioHora: parseFloat(ex.precioHora)||0, plusCot: parseFloat(ex.plusCot)||0, plusNoCot: parseFloat(ex.plusNoCot)||0};
      if(Object.keys(mapa).length) data.extrasMes = mapa;
    }else if(Object.keys(prevEx).length){
      data.extrasMes = prevEx;
    }
    if(editingGF){
      const existing = fijos().find(x=>x.id===editingGF);
      if(existing.porAnio) data.porAnio = existing.porAnio;   // cómo era la nómina en los años anteriores (horas extra de esos meses)
      Object.keys(existing).forEach(k=>delete existing[k]);
      Object.assign(existing, {id:editingGF}, data);
    }else{
      fijos().push({id:genId(), ...data});
    }
    snapshotGeFijosNeto();
    saveDB();
    closeModal();
    renderFijos();
    // Sin NIF el gasto se guarda igual, pero no podrá salir en el 347: se
    // dice en el mismo aviso (dos avisos seguidos se pisan).
    showToast(catVal !== 'PERSONAL' && !data.nifProveedor ? t('ck.sinNif') : t('msg.expenseSaved'));
  }
  async function deleteGF(id){
    if(!(await confirmModal(t('msg.confirmDeleteGeneric')))) return;
    const g = fijos().find(x=>x.id===id);
    if(g && g.facturaId) borrarFacturaAdjunta(g.facturaId);
    ge().fijos = fijos().filter(g=>g.id!==id);
    snapshotGeFijosNeto();
    saveDB();
    renderFijos();
  }

  /* -- VENTAS (histórico por día y por mes) --
     Antes Gestión Económica solo tenía histórico de GASTOS (fijos, variables,
     CAPEX) — para ver cuánto se vendió un día concreto, o comparar meses,
     había que ir a TPV → Historial de cierres de caja y sumar a mano. Con el
     dueño probando un pedido online programado para dentro de una semana,
     quedó claro además que sin una vista por FECHA no hay forma de ver de un
     vistazo "¿tengo algo entrando ese día?" — el pedido en sí (DB.tpvOrders)
     no es una venta todavía (no se cobra hasta que se sirve/entrega), así
     que no aparece aquí hasta que se cobre; esta pestaña muestra ventas ya
     cerradas, no pedidos pendientes. */
  let ventasYear = new Date().getFullYear();
  let ventasMonth = new Date().getMonth();
  let ventasTipoFiltro = ''; // '' = todos, o 'mesa'|'takeaway'|'delivery'
  function setVentasYear(delta){ ventasYear += delta; renderVentas(); }
  function setVentasMonth(i){ ventasMonth = i; renderVentas(); }
  function setVentasTipoFiltro(tipo){ ventasTipoFiltro = tipo; renderVentas(); }
  function ventasSalesForMonth(mes, año){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    return activeSales().filter(v => (v.date||'').startsWith(mesStr) && (!ventasTipoFiltro || (v.tipo||'mesa')===ventasTipoFiltro));
  }
  function ventasSalesForDay(dateStr){
    return activeSales().filter(v => v.date===dateStr && (!ventasTipoFiltro || (v.tipo||'mesa')===ventasTipoFiltro));
  }
  // La propina ya viaja SUMADA dentro de sale.total (ver finalizeCharge/
  // finalizeSplitOrder) porque de cara al ticket y al cobro es dinero que
  // entra igual en caja — pero para "Ventas" no es facturación del negocio,
  // es del personal. Se resta aquí para que el total de esta pestaña sea la
  // venta real del negocio, y se muestra aparte solo como referencia.
  function ventaSinPropina(sale){ return (parseFloat(sale.total)||0) - (parseFloat(sale.propina)||0); }
  // Qué tipos de servicio tiene activado el negocio (Mi Negocio → Tipos de
  // servicio) — no tiene sentido mostrar un filtro o un desglose de
  // "Delivery" a un negocio que nunca ha tenido esa opción activada.
  function tiposServicioActivos(){
    const ts = (DB.business && DB.business.tiposServicio) || {mesa:true, takeaway:true, delivery:true};
    return ['mesa','takeaway','delivery'].filter(k => ts[k] !== false);
  }
  // Desglose REAL por tipo de servicio del mes entero — independiente del
  // filtro de la tabla de abajo (ventasTipoFiltro), que solo afecta a qué
  // días se listan. Antes lo único que había para distinguir mesa/take
  // away/delivery era ese filtro (uno a la vez, sin verlos juntos).
  function ventasPorTipoMes(mes, año){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    const totales = {mesa:0, takeaway:0, delivery:0};
    activeSales().filter(v => (v.date||'').startsWith(mesStr)).forEach(v => {
      const tipo = v.tipo || 'mesa';
      if(tipo in totales) totales[tipo] += ventaSinPropina(v);
    });
    return totales;
  }
  // Señales de reserva cobradas ese mes — aparte de la facturación oficial
  // a propósito (ver pago_confirmado, js/core.js): todavía no se sabe qué
  // va a pedirse en la mesa ni con qué IVA, así que no se mete como venta
  // fiscal hasta que se cobre la cuenta real (donde se descuenta, ver
  // confirmOpenTableOrder/orderAmountPaidOnline, js/tpv.js). Aun así el
  // dinero SÍ entró ese mes, y sin esto no había forma de verlo en ningún
  // sitio hasta que llegara el día de la reserva.
  function ventasDepositosForMonth(mes, año){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    // Una reserva cancelada tras cobrar la señal (ver setReservationStatus)
    // ya no es un ingreso que se vaya a quedar el negocio — se excluye de
    // esta nota informativa para no seguir contándola como venta del mes
    // indefinidamente mientras esté pendiente de devolver.
    return (DB.reservations||[]).filter(r => r.depositConfirmed && !r.depositNeedsRefund && (r.depositPagoFecha||'').startsWith(mesStr)).reduce((s,r)=>s+parseFloat(r.depositPagoImporte||0),0);
  }
  /* Ventas (2/11, rehecha): el canal elegido manda. En «Todos» se ve todo (desglose por canal, señales, otros ingresos);
     en Mesa, Take away o Delivery SOLO lo de ese canal — antes, dentro de «Mesa» seguían saliendo el desglose con los tres
     canales y los otros ingresos, y parecía que el filtro no filtraba. Ya no hay «Vales regalo» aquí: se emiten y se cobran
     desde Clientes y TPV, y su asiento contable sigue creándose solo (DB.ge.vales). */
  function setVentasPeriodo(anio, mes){ ventasYear = anio; ventasMonth = mes == null ? ventasMonth : mes; renderVentas(); }

  /* ── GG-127 OBJETIVOS POR PERIODO (tarjeta al principio de Ventas). Las cuentas están en js/finance.js (objProgreso…): aquí solo se
     elige el periodo (mes, trimestre o año), se fijan los cuatro objetivos y se pintan las filas. ── */
  const objEst = {gran: 'm', year: new Date().getFullYear(), mes: new Date().getMonth(), q: Math.floor(new Date().getMonth() / 3)};
  function objClaveActual(){ return objClave(objEst.gran, objEst.year, objEst.gran === 't' ? objEst.q : objEst.mes); }
  function objSetGran(g){ objEst.gran = g; renderObjetivos(); }
  function objPeriodoCb(anio, mes){ objEst.year = anio; if(mes != null) objEst.mes = mes; renderObjetivos(); }
  function objTrimestrePaso(d){
    let q = objEst.q + d, y = objEst.year;
    if(q < 0){ q = 3; y--; } else if(q > 3){ q = 0; y++; }
    objEst.q = q; objEst.year = y; renderObjetivos();
  }
  function renderObjetivos(){
    const box = document.getElementById('ge-objetivos'); if(!box) return;
    const clave = objClaveActual(), pr = objProgreso(clave);
    const grans = [['m', gl({es:'Mes', ca:'Mes', en:'Month'})], ['t', gl({es:'Trimestre', ca:'Trimestre', en:'Quarter'})], ['a', gl({es:'Año', ca:'Any', en:'Year'})]];
    const granHtml = `<div class="ob-gran" role="group" aria-label="${escapeHtml(gl({es:'Tipo de periodo', ca:'Tipus de període', en:'Period type'}))}">${grans.map(([k, l]) => `<button type="button" class="btn btn-sm btn-fino${objEst.gran === k ? ' is-on' : ''}" aria-pressed="${objEst.gran === k}" onclick="GE.objSetGran('${k}')">${escapeHtml(l)}</button>`).join('')}</div>`;
    const datos = {};
    Object.keys(ge().objetivos || {}).forEach(k => { const p = objPeriodo(k); if(p && p.gran === 'm' && Object.keys(objGuardados(k)).length) datos[k] = Object.keys(objGuardados(k)).length; });
    let sel;
    if(objEst.gran === 't') sel = `<div class="pe-sel ob-trim">
      <button type="button" class="btn btn-fino pe-flecha" aria-label="${escapeHtml(gl({es:'Trimestre anterior', ca:'Trimestre anterior', en:'Previous quarter'}))}" onclick="GE.objTrimestrePaso(-1)"><i class="ti ti-chevron-left"></i></button>
      <span class="ob-etq">${escapeHtml(objEtiquetaPeriodo(clave))}</span>
      <button type="button" class="btn btn-fino pe-flecha" aria-label="${escapeHtml(gl({es:'Trimestre siguiente', ca:'Trimestre següent', en:'Next quarter'}))}" onclick="GE.objTrimestrePaso(1)"><i class="ti ti-chevron-right"></i></button></div>`;
    else sel = ggPeriodoHtml({anio: objEst.year, mes: objEst.gran === 'a' ? null : objEst.mes, cb: 'geObjPeriodo', datos, anual: objEst.gran === 'a'});
    let cuerpo;
    if(pr && pr.filas.length){
      cuerpo = `<div class="ob-dias txt-xs">${escapeHtml(gl({es:`Día ${pr.dias.transcurridos} de ${pr.dias.total} del periodo`, ca:`Dia ${pr.dias.transcurridos} de ${pr.dias.total} del període`, en:`Day ${pr.dias.transcurridos} of ${pr.dias.total} of the period`}))}</div>
        <div class="ob-lista">${pr.filas.map(r => objFilaHtml(r, ggMenuAcciones([
          {icono:'ti-edit', texto:t('common.edit'), fn:`GE.objEditar('${r.k}')`},
          {icono:'ti-trash', texto:gl({es:'Quitar objetivo', ca:'Treure objectiu', en:'Remove target'}), fn:`GE.objQuitar('${r.k}')`, peligro:true}
        ]))).join('')}</div>
        <p class="txt-xs ob-nota">${escapeHtml(gl({es:'Ventas y resultado, como la Cuenta de Resultados (sin IVA y antes de impuestos). El ritmo previsto sigue el avance del periodo; el food cost se compara con el máximo que pongas.', ca:'Vendes i resultat, com el Compte de Resultats (sense IVA i abans d\'impostos). El ritme previst segueix l\'avanç del període; el food cost es compara amb el màxim que posis.', en:'Sales and result as in the P&L (excl. VAT, before tax). The projection follows how far into the period you are; food cost is compared with the cap you set.'}))}</p>`;
    } else {
      cuerpo = `<div class="empty gf-vacio"><i class="ti ti-target"></i><span>${escapeHtml(gl({es:`Sin objetivos para ${objEtiquetaPeriodo(clave)}. Fíjalos y verás aquí cómo vas.`, ca:`Sense objectius per a ${objEtiquetaPeriodo(clave)}. Fixa'ls i veuràs aquí com vas.`, en:`No targets for ${objEtiquetaPeriodo(clave)}. Set them and see how you are doing here.`}))}</span></div>`;
    }
    box.innerHTML = `<div class="ge-section ob-card gg-plegable" data-acc-abierto="1">
      <div class="ge-sec-head"><h4><i class="ti ti-target"></i> ${escapeHtml(gl({es:'Objetivos', ca:'Objectius', en:'Targets'}))}</h4>
        <button type="button" class="btn btn-sm" onclick="GE.objEditar()"><i class="ti ti-edit"></i> ${escapeHtml(gl({es:'Fijar objetivos', ca:'Fixar objectius', en:'Set targets'}))}</button></div>
      <div class="ob-cuerpo"><div class="ob-barra-sup">${granHtml}${sel}</div>
      ${cuerpo}</div>
    </div>`;
  }
  function objEditar(foco){
    const clave = objClaveActual(), o = objGuardados(clave);
    const campo = (k, lbl, suf, ph) => `<div class="field"><label for="ob-f-${k}">${escapeHtml(lbl)} <small>${escapeHtml(suf)}</small></label><input type="number" id="ob-f-${k}" step="any" inputmode="decimal" ${k === 'foodCost' ? 'min="0" max="100"' : k === 'resultado' ? '' : 'min="0"'} placeholder="${escapeHtml(ph || '')}" value="${o[k] != null ? o[k] : ''}"></div>`;
    const R = OBJ_ROTULOS();
    openModal(`
      <div class="modal-header"><h3>${escapeHtml(gl({es:'Objetivos de ', ca:'Objectius de ', en:'Targets for '}))}${escapeHtml(objEtiquetaPeriodo(clave))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <p class="txt-xs" style="color:var(--muted);margin:0 0 10px">${escapeHtml(gl({es:'Deja vacío lo que no quieras fijar.', ca:'Deixa buit el que no vulguis fixar.', en:'Leave empty what you do not want to set.'}))}</p>
      ${campo('ventas', R.ventas, '€', '')}
      ${campo('resultado', R.resultado, '€', '')}
      ${campo('foodCost', R.foodCost, '%', String(geFoodCostObjPct()))}
      <div class="txt-xs" style="color:var(--muted);margin:-4px 0 10px">${escapeHtml(gl({es:`El objetivo de Tesorería es ${geFoodCostObjPct()} %.`, ca:`L'objectiu de Tresoreria és ${geFoodCostObjPct()} %.`, en:`The Treasury target is ${geFoodCostObjPct()} %.`}))}</div>
      ${campo('tickets', R.tickets, '', '')}
      <div class="modal-footer"><button class="btn" onclick="closeModal()">${t('common.cancel')}</button><button class="btn btn-primary" onclick="GE.objGuardar()">${t('common.save')}</button></div>`);
    if(foco){ const el = document.getElementById('ob-f-' + foco); if(el) el.focus(); }
  }
  function objGuardar(){
    const vals = {};
    OBJ_METRICAS.forEach(k => { vals[k] = (document.getElementById('ob-f-' + k) || {}).value; });
    if(vals.foodCost !== '' && !(parseFloat(vals.foodCost) > 0 && parseFloat(vals.foodCost) <= 100)){ showToast(t('msg.enterAmount')); return; }
    if(['ventas', 'tickets'].some(k => vals[k] !== '' && !(parseFloat(vals[k]) >= 0))){ showToast(t('msg.enterAmount')); return; }
    if(vals.resultado !== '' && !isFinite(parseFloat(vals.resultado))){ showToast(t('msg.enterAmount')); return; }
    objFijar(objClaveActual(), vals);
    saveDB(); closeModal(); renderObjetivos();
    showToast(gl({es:'Objetivos guardados', ca:'Objectius desats', en:'Targets saved'}));
  }
  function objQuitar(k){ objFijar(objClaveActual(), {[k]: ''}); saveDB(); renderObjetivos(); }
  function renderVentas(){
    renderObjetivos();
    const tiposActivos = tiposServicioActivos();
    // Con un solo tipo activo no hay nada entre lo que elegir; y un filtro guardado de un tipo ya desactivado se descarta.
    if(tiposActivos.length < 2 || (ventasTipoFiltro && !tiposActivos.includes(ventasTipoFiltro))) ventasTipoFiltro = '';
    const mesStr = `${ventasYear}-${String(ventasMonth+1).padStart(2,'0')}`;
    // Selector de periodo común: cuántas ventas hay en cada mes (del canal elegido) y flechas de mes a mes.
    const datos = {};
    activeSales().forEach(v => { const tipo = v.tipo || 'mesa'; if(ventasTipoFiltro && tipo !== ventasTipoFiltro) return; const k = (v.date||'').slice(0,7); if(k) datos[k] = (datos[k]||0) + 1; });
    document.getElementById('ventas-periodo').innerHTML = ggPeriodoHtml({anio: ventasYear, mes: ventasMonth, cb: 'gePeriodoVentas', datos, anual: false});
    // Canales, con su cuenta del mes.
    const delMes = activeSales().filter(v => (v.date||'').startsWith(mesStr));
    const cuenta = tipo => delMes.filter(v => !tipo || (v.tipo||'mesa') === tipo).length;
    const chips = tiposActivos.length < 2 ? '' : [{v:'', lbl:t('common.all')}, ...tiposActivos.map(v => ({v, lbl:t('ge.ventas.tipo.'+v)}))].map(x => `
      <button type="button" class="btn btn-sm btn-fino${ventasTipoFiltro===x.v?' is-on':''}" aria-pressed="${ventasTipoFiltro===x.v}" onclick="GE.setVentasTipoFiltro('${x.v}')">${escapeHtml(x.lbl)} <b>${cuenta(x.v)}</b></button>`).join('');
    document.getElementById('ventas-tipo-filter').innerHTML = chips;

    // ── cifras del canal y mes elegidos + serie diaria ──
    const nDias = daysInMonth(ventasYear, ventasMonth);
    let totalMes = 0, ticketsMes = 0, propinaMes = 0, diaRows = '';
    const serie = [];
    for(let d=1; d<=nDias; d++){
      const dateStr = `${ventasYear}-${String(ventasMonth+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const salesDia = ventasSalesForDay(dateStr);
      const totalDia = salesDia.reduce((s,v)=>s+ventaSinPropina(v),0);
      const propinaDia = salesDia.reduce((s,v)=>s+(parseFloat(v.propina)||0),0);
      serie.push({label: String(d), nombre: d + ' ' + getMeses()[ventasMonth], value: totalDia});
      if(!salesDia.length) continue;
      const ticketsDia = salesDia.length;
      totalMes += totalDia; ticketsMes += ticketsDia; propinaMes += propinaDia;
      diaRows += `<tr><td>${d} ${getMeses()[ventasMonth]}</td><td>${ticketsDia}</td><td>${fmtMoney(totalDia/ticketsDia)}</td><td style="font-weight:700">${fmtMoney(totalDia)}${propinaDia>0.001?`<div class="txt-xs" style="font-weight:400;color:var(--muted)">↳ ${t('ge.ventas.tips')}: ${fmtMoney(propinaDia)}</div>`:''}</td></tr>`;
    }
    const etCanal = ventasTipoFiltro ? t('ge.ventas.tipo.'+ventasTipoFiltro) : t('common.all');
    document.getElementById('ventas-kpis').innerHTML = `
      <div class="ge-kpi-grid ve-kpis">
        <div class="ge-kpi"><div class="lbl">${escapeHtml(t('common.total'))} · ${escapeHtml(etCanal)}</div><div class="val">${fmtMoney(totalMes)}</div></div>
        <div class="ge-kpi"><div class="lbl">${t('ge.ventas.tickets')}</div><div class="val">${ticketsMes}</div></div>
        <div class="ge-kpi"><div class="lbl">${t('ge.ventas.avgTicket')}</div><div class="val">${fmtMoney(ticketsMes ? totalMes/ticketsMes : 0)}</div></div>
      </div>`;

    // ── desglose por canal, señales y otros ingresos: solo en «Todos» ──
    const soloTodos = !ventasTipoFiltro;
    const tipoBox = document.getElementById('ventas-por-tipo');
    if(soloTodos && tiposActivos.length >= 2 && totalMes > 0){
      const porTipo = ventasPorTipoMes(ventasMonth, ventasYear);
      const tot = tiposActivos.reduce((acc,k)=>acc+(porTipo[k]||0), 0) || 1;
      const color = {mesa:'var(--olive)', takeaway:'#C79A2E', delivery:'#4E6A86'};
      tipoBox.innerHTML = `
        <div class="ve-canales">
          <div class="ve-barra" role="img" aria-label="${escapeHtml(t('ge.ventas.byType'))}">${tiposActivos.map(k => `<span style="width:${((porTipo[k]||0)/tot*100).toFixed(2)}%;background:${color[k]}"></span>`).join('')}</div>
          <div class="ve-leyenda">${tiposActivos.map(k => `<button type="button" class="ve-leg" onclick="GE.setVentasTipoFiltro('${k}')"><i style="background:${color[k]}"></i><span>${escapeHtml(t('ge.ventas.tipo.'+k))}</span><b>${fmtMoney(porTipo[k]||0)}</b><small>${((porTipo[k]||0)/tot*100).toFixed(0)} %</small></button>`).join('')}</div>
          <div class="ve-total"><span>${escapeHtml(t('ge.ventas.total'))}</span><span><b>${fmtMoney(tiposActivos.reduce((a,k)=>a+(porTipo[k]||0),0))}</b> <small>100 %</small></span></div>
        </div>`;
    } else tipoBox.innerHTML = '';
    const depositosMes = ventasDepositosForMonth(ventasMonth, ventasYear);
    document.getElementById('ventas-depositos-note').innerHTML = (soloTodos && depositosMes > 0.001) ? `
      <p class="txt-xs" style="color:var(--muted);margin:8px 0 0"><i class="ti ti-cash-banknote"></i> ${t('ge.ventas.depositsNote').replace('${amount}', fmtMoney(depositosMes))}</p>` : '';
    const otros = document.getElementById('ventas-otros-ingresos');
    if(soloTodos) renderOtrosIngresos(); else if(otros) otros.innerHTML = '';

    // ── curva de ventas día a día ──
    const curva = document.getElementById('ventas-curva');
    if(curva){
      const hayVentas = serie.some(p => p.value > 0);
      const iPico = serie.reduce((m, p, i) => p.value > serie[m].value ? i : m, 0);
      curva.innerHTML = hayVentas ? `
        <div class="ge-section ve-curva">
          <div class="ge-sec-head"><h4>${escapeHtml(gl({es:'Día a día', ca:'Dia a dia', en:'Day by day'}))}</h4><span class="dt-pico"><i class="ti ti-flame"></i> ${escapeHtml(gl({es:'Mejor día', ca:'Millor dia', en:'Best day'}))}: <b>${serie[iPico].nombre}</b> · ${escapeHtml(fmtMoney(serie[iPico].value))}</span></div>
          ${dashSerieHtml(serie, {id:'ve-curva', cadaEtiqueta: 5, estatico: true})}
        </div>` : '';
    }

    // ── tabla por día ──
    document.getElementById('ventas-dia-title').textContent = `${t('ge.ventas.byDay')} — ${etCanal} — ${getMeses()[ventasMonth]} ${ventasYear}`;
    document.getElementById('ventas-dia-table').innerHTML = diaRows ? `
      <thead><tr><th>${t('hr.lbl.day')}</th><th>${t('ge.ventas.tickets')}</th><th>${t('ge.ventas.avgTicket')}</th><th>${t('common.total')}</th></tr></thead>
      <tbody>${diaRows}</tbody>
      <tfoot><tr style="font-weight:700;background:var(--teal-l,#e6f4f1)"><td>${t('ge.ventas.monthTotal')}</td><td>${ticketsMes}</td><td>${fmtMoney(ticketsMes?totalMes/ticketsMes:0)}</td><td>${fmtMoney(totalMes)}${propinaMes>0.001?`<div class="txt-xs" style="font-weight:400;color:var(--muted)">↳ ${t('ge.ventas.tips')}: ${fmtMoney(propinaMes)}</div>`:''}</td></tr></tfoot>
      ` : `<tbody><tr><td colspan="4"><div class="empty">${t('ge.ventas.emptyMonth')}</div></td></tr></tbody>`;
    const notaPropinas = document.getElementById('ventas-propinas-note');
    if(notaPropinas){
      notaPropinas.innerHTML = propinaMes > 0.001
        ? `<p style="font-size:12px;color:var(--muted);margin:8px 0 0"><i class="ti ti-hand-heart"></i> ${t('ge.ventas.tips')} ${getMeses()[ventasMonth]}: <strong>${fmtMoney(propinaMes)}</strong> — ${t('ge.ventas.tipsHint')}</p>`
        : '';
    }
  }

  /* -- GASTOS VARIABLES -- */
  function setGVYear(delta){ gvYear += delta; renderVariables(); }
  function renderVariables(){
    // Selector de periodo común (flechas de mes en mes y año/mes con cuántos gastos hay en cada uno).
    const datosGv = {};
    gastosVariablesActivos().forEach(v => { const k = String(v.fecha || v.date || '').slice(0, 7); if(k) datosGv[k] = (datosGv[k] || 0) + 1; });
    document.getElementById('gv-periodo').innerHTML = ggPeriodoHtml({anio: gvYear, mes: activeMonth, cb: 'gePeriodoVariables', datos: datosGv, anual: false});
    const mes = activeMonth, tvMes = totalVariablesMes(mes,gvYear), tvNeto = totalVariablesNetoMes(mes,gvYear), ivaSop = tvMes - tvNeto;
    const facNeta = facturacionNetaMes(mes,gvYear), fac = facturacionMes(mes,gvYear);
    const fcPct = facNeta>0 ? (tvNeto/facNeta*100) : 0;
    document.getElementById('gv-sec-title').textContent = `${t('hr.lbl.purchases')} — ${getMeses()[mes]} ${gvYear}`;
    const fcObj = foodCostObjPct();
    const fcColor = fcPct>fcObj ? 'var(--red)' : fcPct>0 ? 'var(--green)' : 'var(--muted)';
    document.getElementById('gv-kpis').innerHTML = `
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.realCostNoVat')}</div><div class="val">${fmtMoney(tvNeto)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.vatSupported')}</div><div class="val" style="color:var(--muted)">${fmtMoney(ivaSop)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.netRevenue')} <span class="ge-auto">TPV</span></div><div class="val">${fmtMoney(facNeta)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.realFoodCost')}</div><div class="val" style="color:${fcColor}">${facNeta>0?pct1(fcPct)+'%':'—'}</div><div class="sub gv-fc-sub">${t('hr.lbl.target')}: ${pct1(fcObj)}% <button type="button" class="btn btn-sm" onclick="GE.editFoodCostObj()"><i class="ti ti-edit"></i> ${gl({es:'Cambiar', ca:'Canviar', en:'Change'})}</button></div></div>`;
    const exBox = document.getElementById('gv-existencias');
    if(exBox){
      const e = (ge().existencias||{})[existenciasClave(gvYear, mes)];
      exBox.innerHTML = `<div class="gv-nota">
        <i class="ti ti-building-warehouse"></i>
        <span class="gv-nota-t"><b>${t('hr.ex.title').replace('${mes}', getMeses()[mes])}</b> <span class="gv-nota-v">${e ? fmtMoney(e.v) : '—'}</span> <small>${e ? (e.manual ? t('hr.ex.manual') : t('hr.ex.auto')) : t('hr.ex.none')}</small></span>
        <button type="button" class="btn btn-sm" onclick="GE.editarExistencias(${gvYear},${mes})"><i class="ti ti-edit"></i> ${t('hr.ex.contar')}</button>
        ${(() => {
          // Qué le hace esto al resultado de ESTE mes, dicho con claridad (o por qué no hace nada).
          const fin = existenciasMes(gvYear, mes), pd = new Date(gvYear, mes - 1, 1), ini = existenciasMes(pd.getFullYear(), pd.getMonth());
          if((ge().config || {}).usarExistencias === false || fin == null) return '';
          if(ini == null) return `<p class="gv-nota-x">${escapeHtml(gl({es:'Falta el valor del mes anterior (' + getMeses()[pd.getMonth()] + '): este mes no se aplica ninguna variación. Se completa solo cuando haya dos meses seguidos.', ca:'Falta el valor del mes anterior (' + getMeses()[pd.getMonth()] + '): aquest mes no s\'aplica cap variació. Es completa sol quan hi hagi dos mesos seguits.', en:'The previous month\'s value is missing (' + getMeses()[pd.getMonth()] + '): no change in stock is applied this month. It fills in by itself once there are two months in a row.'}))}</p>`;
          const v = geVariacionExistenciasMes(gvYear, mes);
          const txt = Math.abs(v) < 0.005 ? gl({es:'El almacén no ha cambiado: no se ajusta el gasto.', ca:'El magatzem no ha canviat: no s\'ajusta la despesa.', en:'Stock has not changed: spending is not adjusted.'})
            : v > 0 ? gl({es:`El almacén ha bajado ${fmtMoney(v)}: se consumió más de lo comprado, así que el gasto de producto sube ${fmtMoney(v)} en el resultado.`, ca:`El magatzem ha baixat ${fmtMoney(v)}: es va consumir més del que es va comprar, així que la despesa de producte puja ${fmtMoney(v)} al resultat.`, en:`Stock went down by ${fmtMoney(v)}: more was used than bought, so product cost goes up by ${fmtMoney(v)} in the result.`})
            : gl({es:`El almacén ha subido ${fmtMoney(-v)}: parte de lo comprado sigue guardado y aún no es gasto, así que el gasto de producto baja ${fmtMoney(-v)} en el resultado (y con él el impuesto de este mes).`, ca:`El magatzem ha pujat ${fmtMoney(-v)}: part del que es va comprar continua guardat i encara no és despesa, així que la despesa de producte baixa ${fmtMoney(-v)} al resultat (i amb ella l'impost d'aquest mes).`, en:`Stock went up by ${fmtMoney(-v)}: part of what was bought is still in storage and not yet an expense, so product cost goes down by ${fmtMoney(-v)} in the result (and so does this month's tax).`});
          return `<p class="gv-nota-x">${escapeHtml(txt)}</p>`;
        })()}
      </div>`;
    }
    const allItems = variablesMes(mes,gvYear);
    gvRenderResumen(allItems);
    const searchLower = gvSearch.trim().toLowerCase();
    const items = searchLower ? allItems.filter(v=>(v.proveedor||'').toLowerCase().includes(searchLower) || variableCategoryLabel(v.categoria).toLowerCase().includes(searchLower)) : allItems;
    const list = document.getElementById('gv-list');
    const empty = document.getElementById('gv-empty');
    if(!items.length){ list.innerHTML=''; empty.style.display='flex'; empty.innerHTML = `<i class="ti ti-receipt-2"></i><span>${searchLower ? t('hr.gv.noSearchResults') : t('empty.noPurchasesMonth')}</span>`; }
    else{
      empty.style.display='none';
      const bycat = {};
      items.forEach(v=>{ (bycat[v.categoria] = bycat[v.categoria]||[]).push(v); });
      // Los anulados del mes se cuelan en su categoría para verse tachados:
      // items viene ya filtrado de anulados (son los que suman).
      // También se buscan: con «makro» escrito no tiene sentido ver un anulado de otro proveedor.
      variables().filter(v => v.anulado && parseInt(v.mes)===mes && parseInt(v.año)===gvYear && (!searchLower || (v.proveedor||'').toLowerCase().includes(searchLower) || variableCategoryLabel(v.categoria).toLowerCase().includes(searchLower)))
        .forEach(v=>{ (bycat[v.categoria] = bycat[v.categoria]||[]).push(v); });
      const conIva = v => { const b = parseFloat(v.importe||0); return b + b*ivaDeGastoVariable(v)/100; };
      list.innerHTML = Object.entries(bycat).sort((a,b)=>b[1].filter(v=>!v.anulado).reduce((x,v)=>x+conIva(v),0)-a[1].filter(v=>!v.anulado).reduce((x,v)=>x+conIva(v),0)).map(([cat,its])=>{
        const autoItems = its.filter(v=>v.auto && !v.anulado);
        const manualItems = its.filter(v=>!v.auto || v.anulado);
        const subtotal = its.filter(v=>!v.anulado).reduce((x,v)=>x+conIva(v),0);
        const byProv = {};
        autoItems.forEach(v=>{ (byProv[v.proveedor||'—'] = byProv[v.proveedor||'—']||[]).push(v); });
        const autoHtml = Object.entries(byProv).map(([prov,vs])=>{
          const totalBase = vs.reduce((s,v)=>s+parseFloat(v.importe||0),0);
          const totalIva = vs.reduce((s,v)=>s+parseFloat(v.importe||0)*ivaDeGastoVariable(v)/100,0);
          const ids = vs.map(v=>v.id).join(',');
          const chipDom = gvPagoChip(vs.find(v => v.formaPago === 'domiciliado'));
          return gvFila({
            clave: 'p-' + cat + '-' + prov, nombre: prov, total: totalBase + totalIva,
            chips: [`<span class="gf-chip is-auto"><i class="ti ti-truck-delivery"></i> ${t('hr.lbl.receivedOrders')}</span>`, ...(chipDom ? [chipDom] : []),
                    `<span class="gf-chip" data-tip="${escapeHtml(t('hr.gv.receivedLocked'))}" tabindex="0"><i class="ti ti-lock"></i> ${gl({es:'Bloqueado', ca:'Bloquejat', en:'Locked'})}</span>`],
            detalle: `${t('hr.lbl.base')} ${fmtMoney(totalBase)} + ${t('common.vat')} ${fmtMoney(totalIva)}`,
            acciones: [{icono:'ti-ban', texto:t('hr.gv.voidTitle'), fn:`GE.anularGVGroup('${ids}')`, peligro:true}]
          });
        }).join('');
        const manualHtml = manualItems.map(v=>{
          const base = parseFloat(v.importe||0);
          const pct = ivaDeGastoVariable(v);
          const ivaAmt = base * pct/100;
          const total = base + ivaAmt;
          // Un gasto anulado no desaparece: se queda tachado y con su
          // motivo, para que en los libros se vea que hubo una corrección
          // y por qué. Lo que no hace es contar en ningún total.
          if(v.anulado){
            return gvFila({clave: 'a-' + v.id, nombre: v.proveedor||'—', total, anulado: true,
              chips: [`<span class="gf-chip is-aviso"><i class="ti ti-ban"></i> ${t('hr.gv.voidedBadge')}</span>`],
              detalle: escapeHtml(v.anuladoMotivo||''), acciones: []});
          }
          const f = v.facturaId ? facturaAdjunta(v.facturaId) : null;
          const chips = [];
          if(v.fecha) chips.push(`<span class="gf-chip">${escapeHtml(new Date(v.fecha + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'short'}))}</span>`);
          if(pct > 0) chips.push(`<span class="gf-chip">${t('common.vat')} ${pct}%</span>`);
          if(deducChip(v)) chips.push(deducChip(v));
          if(f) chips.push(`<span class="gf-chip"><i class="ti ti-paperclip"></i> ${gl({es:'Factura', ca:'Factura', en:'Invoice'})}</span>`);
          if(gvPagoChip(v)) chips.push(gvPagoChip(v));
          if(gvVencChip(v)) chips.push(gvVencChip(v));
          const det = [`${t('hr.lbl.base')} ${fmtMoney(base)} + ${t('common.vat')} ${pct}% (${fmtMoney(ivaAmt)})`];
          if(v.numFactura) det.push(`${t('hr.gv.numFactura')}: ${escapeHtml(v.numFactura)}`);
          if(v.nifProveedor) det.push(escapeHtml(v.nifProveedor));
          if(v.concepto) det.push(escapeHtml(v.concepto));
          return gvFila({clave: 'm-' + v.id, nombre: v.proveedor||'—', total, chips, detalle: det.join(' · '),
            acciones: [f ? {icono:'ti-paperclip', texto:t('factura.viewTitle'), fn:`GE.verFacturaGV(${v.id})`} : null,
                       gvPagoPendiente(v) ? {icono:'ti-circle-check', texto:t('invoices.markPaid'), fn:`GE.marcarPagadaGV(${v.id})`} : null,
                       {icono:'ti-ban', texto:t('hr.gv.voidTitle'), fn:`GE.anularGV(${v.id})`, peligro:true}].filter(Boolean)});
        }).join('');
        return `<div class="gv-cat"><span>${escapeHtml(variableCategoryLabel(cat))} <small>${its.filter(v=>!v.anulado).length}</small></span><b>${fmtMoney(subtotal)}</b></div>${autoHtml}${manualHtml}`;
      }).join('');
    }
    document.getElementById('gv-total-lbl').textContent = `${t('hr.lbl.totalVariables')} ${getMeses()[mes].toUpperCase()}`;
    document.getElementById('gv-total-val').innerHTML = `${fmtMoney(tvNeto)} <small>+ ${t('common.vat')} ${fmtMoney(ivaSop)} = ${fmtMoney(tvMes)}</small>`;
    renderGastoHormiga();
    renderSueltaList();
  }
  // Una compra = una fila, igual que en Gastos Fijos: nombre y total a la vista, el resto
  // (base + IVA, nº de factura, NIF) cuelga de un toque en móvil y la anulación va en el ⋯.
  // GG-122: «Domiciliado · cargo 12 ene»: el recibo se cobra solo, no hay que acordarse de pagarlo.
  function gvPagoChip(v){
    if(!v || v.formaPago !== 'domiciliado' || !v.fechaPago) return '';
    const f = new Date(v.fechaPago + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'short'});
    return `<span class="gf-chip is-auto"><i class="ti ti-building-bank"></i> ${gl({es:'Domiciliado · cargo ', ca:'Domiciliat · càrrec ', en:'Direct debit · charged '})}${escapeHtml(f)}</span>`;
  }
  // GG-126: «Vence 12 ene» / «Pagada» en una compra con vencimiento puesto a mano (el domiciliado ya tiene su chip).
  function gvVencChip(v){
    if(!v || !v.fechaPago || v.formaPago === 'domiciliado') return '';
    const f = new Date(v.fechaPago + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'short'});
    if(v.pagada) return `<span class="gf-chip is-auto"><i class="ti ti-circle-check"></i> ${gl({es:'Pagada', ca:'Pagada', en:'Paid'})}</span>`;
    return `<span class="gf-chip${v.fechaPago < todayStr() ? ' is-aviso' : ''}"><i class="ti ti-calendar-due"></i> ${gl({es:'Vence ', ca:'Venç ', en:'Due '})}${escapeHtml(f)}</span>`;
  }
  function marcarPagadaGV(id){
    const v = variables().find(x => x.id === id); if(!v) return;
    v.pagada = true; saveDB(); renderVariables();
    if(typeof renderDashboard === 'function') renderDashboard();
  }
  function gvFila(o){
    const clave = 'gv-' + String(o.clave).replace(/[^\w-]/g, '_');
    const abierta = ggPlegableAbierta(clave);
    const hay = !!o.detalle;
    return `<div class="gf-fila gv-fila plegable${abierta ? ' is-abierta' : ''}${o.anulado ? ' is-anulado' : ''}" data-pl="${clave}" onclick="ggTogglePlegable(event, this)">
      <div class="gf-nom"><b${o.anulado ? ' style="text-decoration:line-through"' : ''}>${escapeHtml(o.nombre)}</b>${o.chips && o.chips.length ? `<span class="gf-chips">${o.chips.join('')}</span>` : ''}</div>
      <div class="gf-imp"${o.anulado ? ' style="text-decoration:line-through;color:var(--muted)"' : ''}>${fmtMoney(o.total)}</div>
      ${o.acciones && o.acciones.length ? ggMenuAcciones(o.acciones) : '<span class="gv-sin-menu"></span>'}
      ${hay ? `<button type="button" class="pl-chev" aria-expanded="${abierta}" aria-label="${escapeHtml(gl({es:'Ver el resto', ca:'Veure la resta', en:'Show more'}))}" onclick="event.stopPropagation();ggTogglePlegable(event, this.closest('.plegable'))"><i class="ti ti-chevron-down"></i></button>` : ''}
      ${hay ? `<div class="gf-det pl-extra">${o.detalle}</div>` : ''}
    </div>`;
  }
  // Arriba del mes: por categoría (barra apilada) y por proveedor (los que más pesan).
  function gvRenderResumen(items){
    const box = document.getElementById('gv-resumen');
    if(!box) return;
    if(!items.length){ box.innerHTML = ''; return; }
    const cat = {}, prov = {};
    items.forEach(v => {
      const b = parseFloat(v.importe||0);
      cat[v.categoria] = (cat[v.categoria]||0) + b;
      const k = v.proveedor || '—'; (prov[k] = prov[k] || {v:0, n:0}); prov[k].v += b; prov[k].n++;
    });
    const total = Object.values(cat).reduce((a,b)=>a+b,0);
    if(total <= 0){ box.innerHTML = ''; return; }
    const cats = Object.entries(cat).sort((a,b)=>b[1]-a[1]);
    const partes = cats.slice(0,6).map(([c,v],i)=>({n:variableCategoryLabel(c), v, c:GF_COLORES[i]}));
    const resto = cats.slice(6).reduce((a,[,v])=>a+v,0);
    if(resto > 0.004) partes.push({n:gl({es:'Otros', ca:'Altres', en:'Other'}), v:resto, c:'#B9B3A6'});
    const top = Object.entries(prov).sort((a,b)=>b[1].v-a[1].v).slice(0,5);
    const max = top[0][1].v || 1;
    box.innerHTML = `<div class="gf-duo">
      <div class="gf-card">
        <h4>${t('ge.gvCategoryChart')}</h4>
        <div class="ve-barra" role="img" aria-label="${escapeHtml(t('ge.gvCategoryChart'))}">${partes.map(x=>`<span style="width:${(x.v/total*100).toFixed(2)}%;background:${x.c}"></span>`).join('')}</div>
        <ul class="gf-leyenda">${partes.map(x=>`<li><i style="background:${x.c}"></i><span>${escapeHtml(x.n)}</span><b>${fmtMoney(x.v)}</b><small>${(x.v/total*100).toFixed(0)} %</small></li>`).join('')}</ul>
      </div>
      <div class="gf-card">
        <h4>${gl({es:'Dónde más compras', ca:'On més compres', en:'Where you buy most'})}</h4>
        <ul class="gv-rank">${top.map(([n,x])=>`<li><i style="width:${(x.v/max*100).toFixed(1)}%"></i><span class="gv-rank-n">${escapeHtml(n)}<small>${x.n} ${x.n===1 ? gl({es:'compra', ca:'compra', en:'purchase'}) : gl({es:'compras', ca:'compres', en:'purchases'})}</small></span><b>${fmtMoney(x.v)}</b></li>`).join('')}</ul>
      </div>
    </div>`;
  }
  function verFacturaGV(id){
    const v = variables().find(x=>x.id===id); const f = v && v.facturaId ? facturaAdjunta(v.facturaId) : null;
    if(f) window.open(f.dataUrl, '_blank');
  }
  // El objetivo de food cost también se edita desde Punto de Equilibrio, y
  // el mismo número alimenta el "% Gastos Variables" de Tesorería — antes se
  // podía cambiar en un sitio y quedaba desactualizado en los demás; ahora
  // los tres leen y escriben el mismo valor (ver foodCostObjPct/
  // setFoodCostObjPct arriba).
  async function editFoodCostObj(){
    const actual = foodCostObjPct();
    const val = await promptText(t('hr.gv.editFoodCostObjPrompt'), String(actual));
    if(val === null) return;
    const n = parseFloat(val);
    if(isNaN(n) || n<=0 || n>100){ showToast(t('msg.enterAmount')); return; }
    setFoodCostObjPct(n);
    saveDB();
    renderVariables();
    showToast(t('msg.expenseSaved'));
  }

  // "Gasto hormiga": proveedores con muchos cargos pequeños y recurrentes a
  // lo largo del año (comisiones, suministros puntuales...) que por
  // separado parecen insignificantes pero suman más de lo que parece.
  // Mira el año entero, no solo el mes activo, para detectar el patrón.
  function renderGastoHormiga(){
    const box = document.getElementById('gv-hormiga');
    if(!box) return;
    const all = variables().filter(v => parseInt(v.año) === gvYear);
    const byProv = {};
    all.forEach(v => {
      const key = v.proveedor || t('common.unknown');
      (byProv[key] = byProv[key]||[]).push(parseFloat(v.importe||0));
    });
    const candidates = Object.entries(byProv)
      .map(([prov, amounts]) => ({prov, n: amounts.length, total: amounts.reduce((a,b)=>a+b,0), avg: amounts.reduce((a,b)=>a+b,0)/amounts.length}))
      .filter(c => c.n >= 6 && c.avg < 60)
      .sort((a,b) => b.total - a.total)
      .slice(0, 5);
    if(!candidates.length){ box.innerHTML = ''; return; }
    box.innerHTML = `
      <div class="gv-hormiga">
        <h4><i class="ti ti-bug"></i> ${t('hr.hormiga.title')}</h4>
        <p>${t('hr.hormiga.desc').replace('${year}', currentYear())}</p>
        <ul>${candidates.map(c => `<li><span>${escapeHtml(c.prov)} <small>(${c.n}${t('hr.hormiga.timesSuffix')}, ${fmtMoney(c.avg)}${t('hr.hormiga.avgSuffix')})</small></span><b>${fmtMoney(c.total)}</b></li>`).join('')}</ul>
      </div>`;
  }
  function setMonth(m){ activeMonth = m; renderVariables(); }
  function setGVSearch(v){ gvSearch = v; renderVariables(); }
  // Facturas sueltas: una foto hecha ANTES de saber a qué compra pertenece
  // (llega un albarán, hay que fotografiarlo ya o se pierde, pero dar de
  // alta el gasto exacto puede esperar a un rato con más calma). Solo se
  // guarda la lista de IDs aquí — cada foto vive en su propio bloque
  // (ver guardarFacturaAdjunta), así que esta lista nunca pesa nada.
  function sueltaAttach(){ document.getElementById('gv-suelta-input').click(); }
  async function sueltaUpload(input){
    const file = input.files[0];
    input.value = '';
    if(!file) return;
    const id = await guardarFacturaAdjunta(file);
    if(!id) return;
    if(!Array.isArray(DB.facturasSueltas)) DB.facturasSueltas = [];
    DB.facturasSueltas.push(id);
    saveDB();
    renderSueltaList();
    showToast(t('factura.suelta.uploadedOk'));
  }
  async function sueltaDelete(id){
    if(!(await confirmModal(t('msg.confirmDeleteGeneric')))) return;
    DB.facturasSueltas = (DB.facturasSueltas||[]).filter(x=>x!==id);
    borrarFacturaAdjunta(id);
    saveDB();
    renderSueltaList();
  }
  // Pasa la foto suelta a la compra que se está dando de alta y la saca de
  // la lista de pendientes — no se vuelve a subir, se reutiliza el mismo
  // bloque ya guardado.
  function sueltaUsar(id){
    DB.facturasSueltas = (DB.facturasSueltas||[]).filter(x=>x!==id);
    saveDB();
    // ⚠️ newGV() resetea gvPendingFacturaId a null al abrir el formulario en
    // blanco — hay que ponerlo DESPUÉS de llamarla, nunca antes, o se pierde
    // la foto que se acababa de "usar" (encontrado al probarlo a mano).
    newGV();
    gvPendingFacturaId = id;
    const box = document.getElementById('gv-factura-box');
    if(box) box.innerHTML = facturaAdjuntaPreviewHtml(id, 'GE.gvRemoveFactura()');
  }
  function renderSueltaList(){
    const box = document.getElementById('gv-suelta-list');
    if(!box) return;
    const ids = (DB.facturasSueltas||[]).filter(id => facturaAdjunta(id));
    box.innerHTML = ids.length ? `<div class="gv-sueltas">${ids.map(id => {
      const f = facturaAdjunta(id);
      const esImagen = f.dataUrl.startsWith('data:image');
      return `<div class="gv-suelta">
        ${esImagen ? `<img src="${f.dataUrl}" alt="${escapeHtml(f.name || '')}" onclick="window.open('${f.dataUrl}','_blank')">`
          : `<a href="${f.dataUrl}" download="${escapeHtml(f.name)}" class="gv-suelta-doc" aria-label="${escapeHtml(f.name || '')}"><i class="ti ti-file-text"></i></a>`}
        <div class="gv-suelta-b">
          <button type="button" class="btn btn-sm" onclick="GE.sueltaUsar('${id}')">${t('factura.suelta.usar')}</button>
          ${ggMenuAcciones([{icono:'ti-trash', texto:t('common.delete'), fn:`GE.sueltaDelete('${id}')`, peligro:true}])}
        </div>
      </div>`;
    }).join('')}</div>` : `<p class="gv-suelta-vacia">${t('factura.suelta.empty')}</p>`;
  }
  // Factura adjunta pendiente para la compra que se está dando de alta. Un
  // gasto variable ya registrado no se modifica nunca (ver editGV), así que
  // esto solo tiene sentido al CREAR — una vez guardado, el adjunto queda
  // fijo con esa compra para siempre, igual que el importe o la fecha.
  let gvPendingFacturaId = null;
  async function gvAttachFactura(input){
    const file = input.files[0];
    if(!file) return;
    const id = await guardarFacturaAdjunta(file);
    if(!id) { input.value = ''; return; }
    if(gvPendingFacturaId) borrarFacturaAdjunta(gvPendingFacturaId);
    gvPendingFacturaId = id;
    const box = document.getElementById('gv-factura-box');
    if(box) box.innerHTML = facturaAdjuntaPreviewHtml(id, 'GE.gvRemoveFactura()');
  }
  function gvRemoveFactura(){
    if(gvPendingFacturaId) borrarFacturaAdjunta(gvPendingFacturaId);
    gvPendingFacturaId = null;
    const box = document.getElementById('gv-factura-box');
    if(box) box.innerHTML = `<input type="file" id="gv-factura-input" accept="image/*,application/pdf" onchange="GE.gvAttachFactura(this)">`;
  }
  function newGV(){
    editingGV = null;
    gvPendingFacturaId = null;
    openGVModal({categoria:VARIABLE_CATEGORIES[0], proveedor:'', importe:'', iva:null, fecha:`${gvYear}-${String(activeMonth+1).padStart(2,'0')}-01`});
  }
  function editGV(id){
    const v = variables().find(x=>x.id===id); if(!v) return;
    // Un gasto ya registrado no se modifica NUNCA, venga de un pedido o
    // esté metido a mano: se anula y se vuelve a meter bien. Así queda
    // constancia de que hubo una corrección y de por qué.
    showToast(t('hr.gv.recordLocked'), 6000);
  }
  function openGVModal(v){
    const provs = proveedores();
    openModal(`
      <div class="modal-header"><h3>${editingGV?t('hr.gv.editPurchase'):t('hr.gv.addPurchase')}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <div class="field">
        <label>${t('common.category')}</label>
        <select id="gv-f-cat">${VARIABLE_CATEGORIES.map(c=>`<option value="${c}" ${v.categoria===c?'selected':''}>${escapeHtml(variableCategoryLabel(c))}</option>`).join('')}</select>
      </div>
      <div class="field" style="position:relative">
        <label>${t('common.supplier')}</label>
        <input type="text" id="gv-f-prov" value="${escapeHtml(v.proveedor||'')}" autocomplete="off" oninput="runTypeahead('gv-f-prov')" onfocus="runTypeahead('gv-f-prov')" onblur="setTimeout(()=>{hideTypeahead('gv-f-prov');GE.gvRellenarNif();},150)">
        <div id="gv-f-prov-results" class="typeahead-results" style="display:none"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>${t('hr.gv.numFactura')}</label><input type="text" id="gv-f-numfra" value="${escapeHtml(v.numFactura||'')}"></div>
        <div class="field"><label>${t('hr.gv.nifProveedor')}</label><input type="text" id="gv-f-nif" value="${escapeHtml(v.nifProveedor || nifDeProveedor(v.proveedor) || '')}" placeholder="B12345678"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>${t('hr.lbl.amountNoVat')}</label><input type="number" id="gv-f-imp" min="0" step="0.01" value="${v.importe||''}"></div>
        <div class="field"><label>${t('hr.lbl.vatType')}</label>${ivaSelect('gv-f-iva', v.iva)}</div>
      </div>
      <div class="field">
        <label>${t('common.date')}</label><input type="date" id="gv-f-fecha" value="${v.fecha||''}">
      </div>
      <div class="field-row">
        <div class="field"><label>${gl({es:'Vencimiento (opcional)', ca:'Venciment (opcional)', en:'Due date (optional)'})}</label><input type="date" id="gv-f-venc" value="${escapeHtml(v.fechaPago||'')}"></div>
        <div class="field"><label>${gl({es:'Avisar N días antes', ca:'Avisar N dies abans', en:'Remind me N days before'})}</label><input type="number" id="gv-f-aviso" min="0" max="30" step="1" inputmode="numeric" placeholder="3" value="${(v.avisoDias != null && v.avisoDias !== '') ? v.avisoDias : (('avisoDias' in v) || editingGV ? '' : RECIBOS_AVISO_DIAS_DEFECTO)}"></div>
      </div>
      <label class="gf-check" style="display:flex;align-items:center;gap:8px;min-height:44px;margin-bottom:8px"><input type="checkbox" id="gv-f-domic" ${v.formaPago==='domiciliado'?'checked':''}> <span>${gl({es:'Recibo domiciliado (se cobra solo: avisa el día del cargo, sin pedir pagar)', ca:'Rebut domiciliat (es cobra sol: avisa el dia del càrrec, sense demanar pagar)', en:'Direct debit (charged automatically: reminds on the charge day, no need to pay)'})}</span></label>
      ${deducSelectHtml('gv', v)}
      ${!editingGV ? `<div class="field">
        <label>${t('factura.attachLabel')}</label>
        <div id="gv-factura-box"><input type="file" id="gv-factura-input" accept="image/*,application/pdf" onchange="GE.gvAttachFactura(this)"></div>
      </div>` : ''}
      <div class="modal-footer">
        <button class="btn" onclick="closeModal()">${t("common.cancel")}</button>
        <button class="btn btn-primary" onclick="GE.saveGV()">${t("common.save")}</button>
      </div>
    `);
    attachTypeahead('gv-f-prov', 'gv-f-prov-results',
      q => provs.filter(p => p.toLowerCase().includes(q)),
      p => escapeHtml(p),
      p => { document.getElementById('gv-f-prov').value = p; });
  }
  async function editarExistencias(año, mes){
    const k = existenciasClave(año, mes);
    const e = (ge().existencias||{})[k];
    const val = await promptText(t('hr.ex.prompt').replace('${mes}', getMeses()[mes]+' '+año), e ? String(e.v) : '');
    if(val == null) return;
    ge().existencias = ge().existencias || {};
    const txt = String(val).trim();
    if(txt === ''){ delete ge().existencias[k]; }
    else {
      const v = parseImporte(txt);
      if(isNaN(v) || v < 0){ showToast(t('msg.enterAmount')); return; }
      ge().existencias[k] = {v, manual:true, ts:new Date().toISOString()};
    }
    saveDB(); renderVariables();
  }
  function renderOtrosIngresos(){
    const box = document.getElementById('ventas-otros-ingresos');
    if(!box) return;
    const mesStr = `${ventasYear}-${String(ventasMonth+1).padStart(2,'0')}`;
    const lista = (ge().otrosIngresos||[]).filter(o => (o.fecha||'').startsWith(mesStr)).sort((a,b)=>a.fecha.localeCompare(b.fecha));
    const auto = geOtrosIngresosMes(ventasYear, ventasMonth).autoconsumo;
    box.innerHTML = `<div class="vis-section" style="margin-top:14px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <h4 style="margin:0;flex:1">${t('hr.oi.title')}</h4>
        <button class="btn btn-sm" onclick="GE.nuevoOtroIngreso()"><i class="ti ti-plus"></i> ${t('hr.oi.add')}</button>
      </div>
      <p class="txt-xs" style="color:var(--muted);margin:0 0 8px">${t('hr.oi.desc')}</p>
      ${lista.length || auto > 0.005 ? `<div class="table-wrap"><table><tbody>
        ${lista.map(o => `<tr><td>${escapeHtml(o.fecha)}</td><td>${escapeHtml(t('hr.oi.tipo.'+o.tipo))}${o.concepto?' · '+escapeHtml(o.concepto):''}</td><td>${fmtMoney(parseFloat(o.base)||0)}</td><td>${parseFloat(o.iva)||0}%</td><td><button class="btn btn-sm btn-icon btn-danger" onclick="GE.borrarOtroIngreso(${o.id})" title="${t('common.delete')}"><i class="ti ti-trash"></i></button></td></tr>`).join('')}
        ${auto > 0.005 ? `<tr><td>—</td><td>${t('hr.oi.autoconsumo')}</td><td>${fmtMoney(auto)}</td><td>${AUTOCONSUMO_IVA}%</td><td></td></tr>` : ''}
      </tbody></table></div>` : `<p class="txt-xs" style="color:var(--muted);margin:0">${t('hr.oi.empty')}</p>`}
    </div>`;
  }
  // DIVIDENDOS (solo sociedades): no son gasto — se reparten del beneficio
  // después del impuesto —, pero la sociedad retiene un 19% al socio y lo
  // ingresa en el modelo 123 el trimestre siguiente (art. 101.4 LIRPF).
  const RET_DIVIDENDOS = 19;
  function retDividendosMes(mes, año){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    return (ge().dividendos||[]).filter(d => (d.fecha||'').startsWith(mesStr)).reduce((s,d)=>s+(parseFloat(d.importe)||0)*RET_DIVIDENDOS/100, 0);
  }
  function renderDividendos(){
    const box = document.getElementById('cdr-dividendos');
    if(!box) return;
    const p = fiscalPerfil();
    if(p.personaFisica || p.modulos){ box.innerHTML = ''; return; }
    const lista = (ge().dividendos||[]).filter(d => (d.fecha||'').startsWith(cdrYear+'-'));
    box.innerHTML = `<div class="vis-section" style="margin-bottom:14px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <h4 style="margin:0;flex:1">${t('hr.div.title')} ${cdrYear}</h4>
        <button class="btn btn-sm" onclick="GE.nuevoDividendo()"><i class="ti ti-plus"></i> ${t('hr.div.add')}</button>
      </div>
      <p class="txt-xs" style="color:var(--muted);margin:0 0 8px">${t('hr.div.desc')}</p>
      ${lista.map(d => `<div style="display:flex;gap:10px;font-size:13px;padding:4px 0;flex-wrap:wrap"><span>${escapeHtml(d.fecha)}</span><span style="flex:1">${fmtMoney(parseFloat(d.importe)||0)}</span><span class="txt-xs" style="color:var(--muted)">${t('hr.div.ret').replace('${ret}', fmtMoney((parseFloat(d.importe)||0)*RET_DIVIDENDOS/100))}</span></div>`).join('')}
    </div>`;
  }
  async function nuevoDividendo(){
    const val = await promptText(t('hr.div.prompt'), '');
    if(val == null) return;
    const importe = parseImporte(val);
    if(!(importe > 0)){ showToast(t('msg.enterAmount')); return; }
    ge().dividendos = ge().dividendos || [];
    ge().dividendos.push({id: genId(), fecha: todayStr(), importe});
    saveDB(); renderCDR();
  }
  /* "Para que tus números salgan bien" (5/10): lo que mueve las cifras
     estaba repartido en tres pantallas y nada le decía al hostelero qué le
     faltaba. Sin forma jurídica la app calculaba como una sociedad SIN
     AVISAR (un autónomo veía un impuesto que no es el suyo y su sueldo como
     gasto): eso es un aviso rojo que no se puede cerrar. Lo demás, una
     lista con lo que falta, que se puede ocultar un mes. */
  function checklistItems(){
    const b = DB.business || {};
    const pf = fiscalPerfil().personaFisica;
    const platosSinIva = (DB.menuItems||[]).filter(p => p && p.ivaPct == null && p.activo !== false).length;
    const periodicosSinMes = fijos().filter(g => (parseInt(g.periodicidadMeses)||1) > 1 && !g.autoCalc && !g.mesPago).length;
    const gfFijos = fijos().filter(g => g.categoria !== 'PERSONAL').length;
    return [
      {ok: !!b.cif, txt: t('ck.nif'), ir: "currentFolder='gestion'; navigate('minegocio')"},
      {ok: gfFijos > 0, txt: t('ck.fijos'), ir: "GE.tab('fijos')"},
      ...(pf ? [{ok: fijos().some(gfEsRetribucionTitular) || config().sinSueldoTitular, txt: t('ck.titular'), ir: "GE.tab('fijos');GE.nuevoSueldoTitular()", alt: {txt: t('ck.sinSueldo'), ir: "GE.sinSueldoTitular()"}}] : []),
      {ok: periodicosSinMes === 0, txt: t('ck.mesPago').replace('${n}', periodicosSinMes), ir: "GE.irPrimeroSinMesPago()"},
      {ok: platosSinIva === 0, txt: t('ck.ivaPlatos').replace('${n}', platosSinIva), ir: "currentFolder='cocina'; navigate('carta')"},
    ];
  }
  function renderChecklist(){
    const box = document.getElementById('ge-checklist');
    if(!box) return;
    const b = DB.business || {};
    const faltaForma = !b.formaJuridica || (b.formaJuridica === 'autonomo' && !b.regimenFiscal);
    const aviso = faltaForma ? `<div class="card" style="border-color:var(--red);background:var(--red-l);margin-bottom:12px;padding:12px 14px">
      <div style="display:flex;gap:10px;align-items:flex-start;flex-wrap:wrap">
        <i class="ti ti-alert-triangle" style="color:var(--red);font-size:20px;flex:none"></i>
        <div style="flex:1;min-width:200px"><strong>${t('ck.formaTitulo')}</strong><div class="txt-xs" style="color:var(--body);margin-top:2px">${t('ck.formaDesc')}</div></div>
        <button class="btn btn-sm btn-primary" onclick="currentFolder='gestion'; navigate('minegocio'); setTimeout(()=>{const e=document.getElementById('mn-forma-juridica'); if(e){mnAbrirDe(e); e.scrollIntoView({block:'center'}); e.focus();}},300)">${t('ck.elegir')}</button>
      </div></div>` : '';
    const items = checklistItems();
    const pendientes = items.filter(i => !i.ok);
    const oculta = (config().checklistOcultaHasta || '') > todayStr();
    // En móvil la lista empieza plegada (el contador sigue a la vista): desplegada, empujaba las pestañas y el contenido fuera de la
    // primera pantalla. Si el usuario la abre o la cierra, el repintado respeta lo que eligió.
    const previa = box.querySelector('.ck-det');
    const abierta = previa ? previa.open : !(window.matchMedia && window.matchMedia('(max-width:900px)').matches);
    const lista = (pendientes.length && !oculta) ? `<details class="card ck-det" ${abierta ? 'open' : ''} style="margin-bottom:12px;padding:12px 14px">
      <summary class="ck-sum">
        <strong style="flex:1">${t('ck.titulo')}</strong>
        <span class="txt-xs" style="color:var(--muted)">${t('ck.progreso').replace('${n}', items.length - pendientes.length).replace('${t}', items.length)}</span>
      </summary>
      <div style="display:flex;justify-content:flex-end;margin:6px 0 4px"><button class="btn btn-sm" onclick="GE.ocultarChecklist()">${t('ck.ocultar')}</button></div>
      ${items.map(i => `<div style="display:flex;align-items:center;gap:8px;padding:4px 0;min-height:36px">
        <i class="ti ${i.ok?'ti-circle-check':'ti-circle'}" style="color:${i.ok?'var(--green)':'var(--muted)'};font-size:18px;flex:none"></i>
        <span style="flex:1;${i.ok?'color:var(--muted)':''}">${i.txt}</span>
        ${i.ok ? '' : `${i.alt ? `<button class="btn btn-sm" style="min-height:44px" onclick="${i.alt.ir}">${i.alt.txt}</button>` : ''}<button class="btn btn-sm" style="min-width:44px;min-height:44px" onclick="${i.ir}">${t('ck.ir')}</button>`}
      </div>`).join('')}
    </details>` : '';
    box.innerHTML = aviso + lista;
  }
  // «Gastos que no son mensuales sin su mes de factura: 1» → el botón Ir abre ya el primero (antes solo cambiaba de pestaña y
  // no llevaba a ningún sitio: había que buscar a ojo cuál era).
  function irPrimeroSinMesPago(){
    tab('fijos');
    const g = fijos().find(x => (parseInt(x.periodicidadMeses)||1) > 1 && !x.autoCalc && !x.mesPago);
    if(g) setTimeout(() => editGF(g.id), 120);
  }
  function ocultarChecklist(){
    const d = new Date(); d.setDate(d.getDate() + 30);
    config().checklistOcultaHasta = dateStr(d);
    saveDB(); renderChecklist();
  }
  // "Mi sueldo (titular)": antes era una casilla escondida dentro del modal
  // de Personal; si el autónomo metía su sueldo como una nómina más sin
  // marcarla, contaba como gasto y su IRPF salía bajo.
  function nuevoSueldoTitular(){
    editingGF = null;
    openGFModal(t('ck.sueldoTitulo'), {nombre:'RETRIBUCIÓN EMPRESARIO', importe:'', diaPago:'', categoria:'PERSONAL', periodicidadMeses:1, esTitular:true});
  }
  function sinSueldoTitular(){
    config().sinSueldoTitular = true;
    saveDB(); closeModal(); renderChecklist();
  }
  function renderVales(){
    const box = document.getElementById('ventas-vales');
    if(!box) return;
    const lista = (ge().vales||[]).slice().sort((a,b)=>(b.fecha||'').localeCompare(a.fecha||''));
    const pend = lista.filter(geValeVivo);
    box.innerHTML = `<div class="vis-section" style="margin-top:14px">
      <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">
        <h4 style="margin:0;flex:1">${t('hr.vale.title')}</h4>
        <button class="btn btn-sm" onclick="GE.nuevoVale()"><i class="ti ti-gift"></i> ${t('hr.vale.add')}</button>
      </div>
      <p class="txt-xs" style="color:var(--muted);margin:0 0 8px">${t('hr.vale.desc').replace('${n}', pend.length).replace('${total}', fmtMoney(geValesPendientes()))}</p>
      ${pend.length ? `<div class="table-wrap"><table><tbody>${pend.map(v => `<tr>
        <td>${escapeHtml(v.fecha)}</td><td>${escapeHtml(v.codigo||'')}</td><td>${escapeHtml(t('hr.vale.tipo.'+v.tipo))}${v.tipo==='univalente'?' · '+(parseFloat(v.iva)||0)+'%':''}</td>
        <td>${fmtMoney(parseFloat(v.importe)||0)}</td>
        <td>${v.valeId ? `<button class="btn btn-sm" onclick="navigate('clientes');clIr('vales','${escapeHtml(String(v.codigo||'').replace(/'/g,''))}')"><i class="ti ti-gift-card"></i> ${escapeHtml(gl({es:'En Clientes', ca:'A Clients', en:'In Customers'}))}</button>` : `<button class="btn btn-sm" onclick="GE.canjearVale(${v.id})">${t('hr.vale.canjear')}</button>`}</td></tr>`).join('')}</tbody></table></div>` : ''}
    </div>`;
  }
  function nuevoVale(){
    openModal(`
      <div class="modal-header"><h3>${t('hr.vale.add')}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <div class="field"><label>${t('hr.oi.tipoLbl')}</label><select id="vl-tipo" onchange="document.getElementById('vl-iva-row').style.display=this.value==='univalente'?'':'none'">
        <option value="polivalente">${t('hr.vale.tipo.polivalente')}</option>
        <option value="univalente">${t('hr.vale.tipo.univalente')}</option>
      </select><div class="txt-xs" style="color:var(--muted);margin-top:4px">${t('hr.vale.tipoHint')}</div></div>
      <div class="field-row">
        <div class="field"><label>${t('hr.vale.codigo')}</label><input type="text" id="vl-codigo"></div>
        <div class="field"><label>${t('common.date')}</label><input type="date" id="vl-fecha" value="${todayStr()}"></div>
      </div>
      <div class="field-row">
        <div class="field"><label>${t('hr.vale.importe')}</label><input type="number" id="vl-importe" min="0" step="0.01"></div>
        <div class="field" id="vl-iva-row" style="display:none"><label>${t('hr.libro.tipoIva')}</label><input type="number" id="vl-iva" min="0" max="21" step="1" value="10"></div>
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
        <button class="btn btn-primary" onclick="GE.guardarVale()">${t('common.save')}</button>
      </div>`);
  }
  function guardarVale(){
    const importe = parseFloat(document.getElementById('vl-importe').value);
    const fecha = document.getElementById('vl-fecha').value;
    if(!(importe > 0)){ showToast(t('msg.enterAmount')); return; }
    if(!fecha){ showToast(t('msg.chooseDateForExpense')); return; }
    if(isDateClosed(fecha)){ showToast(t('hr.te.monthClosedError')); return; }
    const tipo = document.getElementById('vl-tipo').value;
    ge().vales = ge().vales || [];
    ge().vales.push({id: genId(), fecha, tipo, codigo: document.getElementById('vl-codigo').value.trim(), importe,
      iva: tipo === 'univalente' ? (parseFloat(document.getElementById('vl-iva').value)||0) : 0, canjeFecha: null});
    saveDB(); closeModal(); renderVentas();
  }
  async function canjearVale(id){
    const v = (ge().vales||[]).find(x=>x.id===id);
    if(!v || v.canjeFecha) return;
    if(isDateClosed(todayStr())){ showToast(t('hr.te.monthClosedError')); return; }
    if(!(await confirmModal(t('hr.vale.confirmCanje')))) return;
    v.canjeFecha = todayStr();
    saveDB(); renderVentas();
  }
  function nuevoOtroIngreso(){
    openModal(`
      <div class="modal-header"><h3>${t('hr.oi.add')}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <div class="field"><label>${t('hr.oi.tipoLbl')}</label><select id="oi-tipo" onchange="const v={subvencion:0,maquinas:21,alquiler:21}[this.value];if(v!=null)document.getElementById('oi-iva').value=v;document.getElementById('oi-hint').textContent=t('hr.oi.hint.'+this.value)">
        ${Object.keys(OTROS_INGRESOS_TIPOS).map(k=>`<option value="${k}">${t('hr.oi.tipo.'+k)}</option>`).join('')}
      </select><div id="oi-hint" class="txt-xs" style="color:var(--muted);margin-top:4px">${t('hr.oi.hint.subvencion')}</div></div>
      <div class="field"><label>${t('hr.libro.concepto')}</label><input type="text" id="oi-concepto"></div>
      <div class="field-row">
        <div class="field"><label>${t('common.date')}</label><input type="date" id="oi-fecha" value="${todayStr()}"></div>
        <div class="field"><label>${t('hr.lbl.amountNoVat')}</label><input type="number" id="oi-base" min="0" step="0.01"></div>
        <div class="field"><label>${t('hr.libro.tipoIva')}</label><input type="number" id="oi-iva" min="0" max="21" step="1" value="0"></div>
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
        <button class="btn btn-primary" onclick="GE.guardarOtroIngreso()">${t('common.save')}</button>
      </div>`);
  }
  function guardarOtroIngreso(){
    const base = parseFloat(document.getElementById('oi-base').value);
    const fecha = document.getElementById('oi-fecha').value;
    if(!(base > 0)){ showToast(t('msg.enterAmount')); return; }
    if(!fecha){ showToast(t('msg.chooseDateForExpense')); return; }
    if(isDateClosed(fecha)){ showToast(t('hr.te.monthClosedError')); return; }
    ge().otrosIngresos = ge().otrosIngresos || [];
    ge().otrosIngresos.push({id: genId(), fecha, tipo: document.getElementById('oi-tipo').value,
      concepto: document.getElementById('oi-concepto').value.trim(), base, iva: parseFloat(document.getElementById('oi-iva').value)||0});
    saveDB(); closeModal(); renderVentas();
  }
  async function borrarOtroIngreso(id){
    const o = (ge().otrosIngresos||[]).find(x=>x.id===id);
    if(!o) return;
    if(isDateClosed(o.fecha)){ showToast(t('hr.te.monthClosedError')); return; }
    if(!(await confirmModal(t('hr.oi.confirmDelete')))) return;
    ge().otrosIngresos = ge().otrosIngresos.filter(x=>x.id!==id);
    saveDB(); renderVentas();
  }
  function nifDeProveedor(nombre){
    const m = config().nifProveedores || {};
    return nombre ? (m[String(nombre).toUpperCase()] || '') : '';
  }
  function gvRellenarNif(){
    const nifEl = document.getElementById('gv-f-nif'), provEl = document.getElementById('gv-f-prov');
    if(nifEl && provEl && !nifEl.value) nifEl.value = nifDeProveedor(provEl.value.trim());
  }
  function saveGV(){
    const imp = parseFloat(document.getElementById('gv-f-imp').value);
    if(isNaN(imp) || imp<=0){ showToast(t('msg.enterAmount')); return; }
    const ivaRaw = document.getElementById('gv-f-iva').value;
    if(ivaRaw === ''){ showToast(t('msg.chooseIvaForExpense')); return; }
    const fecha = document.getElementById('gv-f-fecha').value;
    if(!fecha){ showToast(t('msg.chooseDateForExpense')); return; }
    // mes/año se derivan SIEMPRE de la fecha, tanto al crear como al editar.
    // Antes solo se fijaban una vez al crear el gasto (mes: activeMonth, año:
    // currentYear) y nunca se resincronizaban al editar la fecha — así que
    // corregir la fecha de una compra para moverla a otro mes (caso muy
    // habitual: registrar hoy una factura que llegó tarde y es del mes
    // anterior) no la movía de verdad en ningún cálculo (CDR, Resultado,
    // Tesorería, food cost real), que filtran todos por mes/año, no por
    // fecha. El bloqueo de mes cerrado (isDateClosed) sí mira la fecha, así
    // que antes podía usar un criterio distinto al que de verdad determinaba
    // en qué mes contaba el gasto.
    const [fy, fm] = fecha.split('-').map(Number);
    const data = {
      categoria: document.getElementById('gv-f-cat').value,
      proveedor: document.getElementById('gv-f-prov').value.trim().toUpperCase() || 'SIN PROVEEDOR',
      importe: imp,
      iva: parseFloat(ivaRaw),
      fecha, mes: fm - 1, año: fy,
      // Nº de factura y NIF del proveedor: los pide el libro registro de
      // gastos (art. 68 RIRPF / art. 64 RIVA) y el modelo 347. El NIF se
      // recuerda por proveedor para no tener que escribirlo cada vez.
      numFactura: (document.getElementById('gv-f-numfra').value||'').trim(),
      nifProveedor: (document.getElementById('gv-f-nif').value||'').trim().toUpperCase(),
      ...deducLeer('gv'),
    };
    // GG-126: vencimiento opcional, con su aviso y la marca de recibo domiciliado. Sin vencimiento no se guarda nada de esto.
    const venc = (document.getElementById('gv-f-venc') || {}).value || '';
    const domic = !!(document.getElementById('gv-f-domic') || {}).checked;
    if(editingGV){
      const existing = variables().find(x=>x.id===editingGV);
      if(existing){
        if(isDateClosed(existing.fecha) || isDateClosed(data.fecha)){ showToast(t('hr.te.monthClosedError')); return; }
        Object.assign(existing, data);
        if(venc){ existing.fechaPago = venc; existing.avisoDias = avisoDiasLeer('gv-f-aviso'); if(domic) existing.formaPago = 'domiciliado'; else delete existing.formaPago; if(existing.pagada === undefined) existing.pagada = false; }
        else{ delete existing.fechaPago; delete existing.avisoDias; delete existing.formaPago; delete existing.pagada; }
      }
    }else{
      if(isDateClosed(data.fecha)){ showToast(t('hr.te.monthClosedError')); return; }
      data.facturaId = gvPendingFacturaId || null;
      if(venc){ data.fechaPago = venc; data.avisoDias = avisoDiasLeer('gv-f-aviso'); data.pagada = false; if(domic) data.formaPago = 'domiciliado'; }
      variables().push({id: genId(), ...data});
    }
    if(data.nifProveedor && data.proveedor !== 'SIN PROVEEDOR'){
      const cfg = config();
      cfg.nifProveedores = cfg.nifProveedores || {};
      cfg.nifProveedores[data.proveedor] = data.nifProveedor;
    }
    saveDB();
    closeModal();
    renderVariables();
    showToast(t('msg.purchaseSaved'));
  }
  /* Anular un pedido recibido entero: son varias líneas de la misma entrega
     agrupadas por proveedor, así que se anulan juntas o no tiene sentido. */
  async function anularGVGroup(idsStr){
    const ids = idsStr.split(',').map(x=>parseInt(x));
    const afectados = variables().filter(v => ids.includes(v.id) && !v.anulado);
    if(!afectados.length) return;
    if(afectados.some(v => isDateClosed(v.fecha))){ showToast(t('hr.te.monthClosedError')); return; }
    const motivo = await promptText(t('hr.gv.voidReasonPrompt'), '');
    if(motivo === null) return;
    if(!motivo.trim()){ showToast(t('hr.gv.voidReasonRequired')); return; }
    requestBusinessPinAction(t('hr.gv.voidTitle'), t('hr.gv.voidConfirm'), (pin) => {
      if(!accionSensibleAutorizada(pin)) return;
      const ahora = new Date().toISOString();
      let total = 0;
      variables().forEach(v => {
        if(!ids.includes(v.id) || v.anulado) return;
        v.anulado = true; v.anuladoAt = ahora; v.anuladoMotivo = motivo.trim();
        total += parseFloat(v.importe)||0;
      });
      saveDB();
      if(typeof logAudit === 'function') logAudit('gasto_anulado', `${afectados[0].proveedor||''} ${fmtMoney(total)} — ${motivo.trim()}`);
      renderVariables();
      showToast(t('hr.gv.voided'));
    });
  }

  /* Anular, no borrar. El gasto se queda en los libros marcado como
     anulado, con la fecha y el motivo, y deja de contar en los cálculos —
     igual que una venta anulada (reallyCancelSale, js/tpv.js). Pide el PIN
     del negocio porque es la única forma de tocar una cifra ya
     contabilizada, y se comprueba también aquí y no solo en el modal: si
     no, bastaba la consola del navegador para saltárselo. */
  async function anularGV(id){
    const v = variables().find(x=>x.id===id);
    if(!v || v.anulado) return;
    if(isDateClosed(v.fecha)){ showToast(t('hr.te.monthClosedError')); return; }
    const motivo = await promptText(t('hr.gv.voidReasonPrompt'), '');
    if(motivo === null) return;
    if(!motivo.trim()){ showToast(t('hr.gv.voidReasonRequired')); return; }
    requestBusinessPinAction(t('hr.gv.voidTitle'), t('hr.gv.voidConfirm'), (pin) => {
      if(!accionSensibleAutorizada(pin)) return;
      const gasto = variables().find(x=>x.id===id);
      if(!gasto || gasto.anulado) return;
      gasto.anulado = true;
      gasto.anuladoAt = new Date().toISOString();
      gasto.anuladoMotivo = motivo.trim();
      saveDB();
      if(typeof logAudit === 'function') logAudit('gasto_anulado', `${gasto.proveedor||''} ${fmtMoney(parseFloat(gasto.importe)||0)} — ${motivo.trim()}`);
      renderVariables();
      showToast(t('hr.gv.voided'));
    });
  }

  /* -- CUENTA DE RESULTADOS -- */
  // Antes eran dos pestañas separadas (Cuenta de Resultados y Resultado)
  // con las mismas cifras pero a distinta resolución temporal (mes a mes
  // vs. trimestre a trimestre) — y encima con filas que no coincidían entre
  // una y otra (Margen Bruto/EBITDA solo en una, IVA a liquidar solo en la
  // otra). Fusionadas en una sola tabla con un interruptor de resolución,
  // todas las filas de las dos juntas.
  let cdrGranularidad = 'trimestre';
  /* Qué periodo se está mirando DENTRO del año: el mes (0-11) en vista
     mensual, el trimestre (0-3) en trimestral. Arranca en el de hoy.

     Antes no existía: la tabla enseñaba el año entero y la cabecera de
     comparación daba SIEMPRE el mes en curso del año en curso. Al retroceder
     de año con las flechas, la tabla cambiaba a 2025 y la cabecera seguía
     con los números de septiembre de 2026 — la misma pantalla, dos años
     distintos a la vez (lo vio el dueño el 13/09). */
  // Arranca en el periodo de HOY, contado en la resolución con la que se
  // abre la pestaña: con cdrGranularidad = 'trimestre', septiembre no es el
  // periodo 8 (no existe el trimestre 9), es el T3.
  let cdrPeriodo = cdrGranularidad === 'trimestre'
    ? Math.floor(new Date().getMonth()/3)
    : new Date().getMonth();
  function setCDRGranularidad(g){
    if(g === cdrGranularidad) return;
    /* Al cambiar de resolución, el periodo elegido se traduce: septiembre
       pasa a ser T3. Al revés, un trimestre son tres meses y hay que elegir
       uno: si es el trimestre de HOY (y el año de hoy), el mes en curso —
       que es lo que espera cualquiera al pulsar "Mensual" nada más entrar.
       Para cualquier otro trimestre, su primer mes. */
    if(g === 'trimestre'){
      cdrPeriodo = Math.floor(cdrPeriodo/3);
    }else{
      const hoy = new Date();
      const esTrimestreDeHoy = cdrYear === hoy.getFullYear() && cdrPeriodo === Math.floor(hoy.getMonth()/3);
      cdrPeriodo = esTrimestreDeHoy ? hoy.getMonth() : cdrPeriodo*3;
    }
    cdrGranularidad = g;
    renderCDR();
  }
  function setCDRPeriodo(i){ cdrPeriodo = i; renderCDR(); }
  function setCDRYear(delta){ cdrYear += delta; renderCDR(); }
  // Los meses que componen el periodo elegido. Es lo que hace que la
  // cabecera funcione igual en mensual y en trimestral.
  function cdrMesesDelPeriodo(){
    if(cdrGranularidad === 'trimestre'){
      const base = cdrPeriodo*3;
      return [base, base+1, base+2];
    }
    return [cdrPeriodo];
  }
  function cdrEtiquetaPeriodo(){
    return cdrGranularidad === 'trimestre' ? 'T'+(cdrPeriodo+1) : getMeses()[cdrPeriodo];
  }
  // El periodo ANTERIOR al elegido, saltando de año si hace falta.
  function cdrPeriodoAnterior(){
    const max = cdrGranularidad === 'trimestre' ? 4 : 12;
    return cdrPeriodo === 0 ? {periodo: max-1, anyo: cdrYear-1} : {periodo: cdrPeriodo-1, anyo: cdrYear};
  }
  function syncYearLabels(){
    const el = document.getElementById('cdr-year'); if(el) el.textContent = cdrYear;
  }
  /* ---- Gráfica del resultado (curva con el resultado de cada mes al pasar el ratón) ---- */
  let cdrGrafTab = 'neto';
  function setCdrGrafTab(k){ cdrGrafTab = k; renderCdrGrafica(); }
  function renderCdrGrafica(){
    const box = document.getElementById('cdr-chart'); if(!box) return;
    const hoy = new Date();
    const tabs = [['neto', gl({es:'Resultado neto', ca:'Resultat net', en:'Net result'})], ['rai', gl({es:'Antes de impuestos', ca:'Abans d\'impostos', en:'Before tax'})], ['ventas', gl({es:'Ventas netas', ca:'Vendes netes', en:'Net sales'})]];
    document.getElementById('cdr-graf-tabs').innerHTML = tabs.map(([k, et]) => `<button type="button" class="btn btn-sm btn-fino${cdrGrafTab===k ? ' is-on' : ''}" aria-pressed="${cdrGrafTab===k}" onclick="GE.setCdrGrafTab('${k}')">${et}</button>`).join('');
    const f = {neto: i => resultadoMes(i, cdrYear), rai: i => resultadoAntesImpMes(i, cdrYear), ventas: i => facturacionNetaMes(i, cdrYear)}[cdrGrafTab];
    // Solo los meses que ya han llegado: un diciembre futuro dibujado como «0 €» hundía la curva al final.
    const ultimo = cdrYear === hoy.getFullYear() ? hoy.getMonth() : (cdrYear > hoy.getFullYear() ? -1 : 11);
    const meses = getMeses().slice(0, ultimo + 1);
    const serie = meses.map((m, i) => ({label: m.slice(0, 3), nombre: (n => n.charAt(0).toUpperCase() + n.slice(1))(new Date(cdrYear, i, 1).toLocaleDateString(localeActual(), {month:'long'})) + ' ' + cdrYear, value: Math.round(f(i) * 100) / 100,
      parcial: cdrYear === hoy.getFullYear() && i === hoy.getMonth()}));
    const hayDatos = serie.some(p => Math.abs(p.value) > 0.004);
    const tit = document.getElementById('cdr-graf-titular');
    if(!hayDatos){ box.innerHTML = `<div class="empty gf-vacio"><i class="ti ti-chart-line"></i><span>${gl({es:'Todavía no hay ventas ni gastos en ' + cdrYear + '.', ca:'Encara no hi ha vendes ni despeses el ' + cdrYear + '.', en:'No sales or expenses in ' + cdrYear + ' yet.'})}</span></div>`; tit.innerHTML = ''; return; }
    dashSerieRegistrar('cdr-serie', serie);
    const total = serie.reduce((s, p) => s + p.value, 0);
    tit.innerHTML = `<b>${escapeHtml(fmtMoney(total))}</b> <span>${escapeHtml(gl(ggTactil() ? {es:'en ' + cdrYear + ' · toca un mes', ca:'el ' + cdrYear + ' · toca un mes', en:'in ' + cdrYear + ' · tap a month'} : {es:'en ' + cdrYear + ' · pasa el ratón por un mes', ca:'el ' + cdrYear + ' · passa el ratolí per un mes', en:'in ' + cdrYear + ' · hover a month'}))}</span>`;
    box.innerHTML = dashSerieHtml(serie, {id:'cdr-serie', cadaEtiqueta:1, tooltip:true});
  }
  /* ---- Explicaciones (detrás de botones, no a la vista) ---- */
  function cdrModal(titulo, cuerpo){
    openModal(`<div class="modal-header"><h3><i class="ti ti-help-circle"></i> ${titulo}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <div class="cdr-expl">${cuerpo}</div>
      <div class="modal-footer"><button class="btn btn-primary" onclick="closeModal()">${gl({es:'Entendido', ca:'Entès', en:'Got it'})}</button></div>`);
  }
  function cdrAyuda(k){
    const L = o => gl(o);
    const hoy = new Date();
    let titulo, cuerpo;
    if(k === 'intereses'){
      // El ejemplo sale de TUS inversiones financiadas, no de números inventados.
      const fin = capex().filter(c => c.financiado && capexRestantes(c) > 0)[0];
      let ej;
      if(fin){
        const d = capexCuotaDesglose(fin, hoy.getFullYear(), hoy.getMonth());
        ej = L({es:`<b>Tu caso:</b> «${escapeHtml(fin.descripcion)}». Pagas ${fmtMoney(fin.cuotaMensual)} al mes: este mes <b>${fmtMoney(d.interes)}</b> son intereses (gasto) y <b>${fmtMoney(d.principal)}</b> son devolución del préstamo (no es gasto).`, ca:`<b>El teu cas:</b> «${escapeHtml(fin.descripcion)}». Pagues ${fmtMoney(fin.cuotaMensual)} al mes: aquest mes <b>${fmtMoney(d.interes)}</b> són interessos (despesa) i <b>${fmtMoney(d.principal)}</b> són devolució del préstec (no és despesa).`, en:`<b>Your case:</b> «${escapeHtml(fin.descripcion)}». You pay ${fmtMoney(fin.cuotaMensual)} a month: this month <b>${fmtMoney(d.interes)}</b> is interest (an expense) and <b>${fmtMoney(d.principal)}</b> repays the loan (not an expense).`});
      } else ej = L({es:'Ahora mismo no tienes ninguna inversión financiada con cuotas pendientes, por eso esta fila sale a cero.', ca:'Ara mateix no tens cap inversió finançada amb quotes pendents, per això aquesta fila surt a zero.', en:'You have no financed investment with payments left, so this row is zero.'});
      titulo = L({es:'Intereses de préstamos', ca:'Interessos de préstecs', en:'Loan interest'});
      cuerpo = L({es:`<p><b>Qué son.</b> Cuando compras algo grande a plazos o con un préstamo (una cocina, una reforma), cada cuota que pagas al banco lleva dos cosas mezcladas: <b>devolver el dinero prestado</b> y <b>el precio de que te lo hayan prestado</b> (los intereses). Solo los intereses son un gasto del negocio.</p>
        <p><b>Por qué la devolución no es gasto.</b> El gasto de lo que compraste ya entra en tu cuenta poco a poco como <i>amortización</i>. Si además contaras la cuota entera, lo gastarías dos veces. La devolución sí sale de tu cuenta del banco: la verás en <b>Tesorería</b>, no aquí.</p>
        <p><b>De dónde sale el número.</b> De la pestaña <b>Inversiones</b>: las que marcas como «financiadas». Con el importe financiado, la cuota mensual y el número de cuotas, la app deduce el tipo de interés (cuota constante, el sistema habitual de los bancos) y calcula, mes a mes, qué parte de cada cuota es interés. Al principio pesa más; al final, casi nada.</p>
        <p>${ej}</p>
        <p class="cdr-nota"><i class="ti ti-alert-triangle"></i> Solo cuentan los préstamos dados de alta como inversión financiada. Si metes la cuota de un préstamo como gasto fijo, se contaría entera como gasto (devolución incluida) y el resultado saldría más bajo de lo real.</p>`,
        ca:`<p><b>Què són.</b> Quan compres alguna cosa gran a terminis o amb un préstec (una cuina, una reforma), cada quota que pagues al banc porta dues coses barrejades: <b>tornar els diners prestats</b> i <b>el preu que te'ls hagin prestat</b> (els interessos). Només els interessos són una despesa del negoci.</p>
        <p><b>Per què la devolució no és despesa.</b> La despesa del que vas comprar ja entra al teu compte a poc a poc com a <i>amortització</i>. Si a més comptessis la quota sencera, ho gastaries dues vegades. La devolució sí surt del teu compte del banc: la veuràs a <b>Tresoreria</b>, no aquí.</p>
        <p><b>D'on surt el número.</b> De la pestanya <b>Inversions</b>: les que marques com a «finançades». Amb l'import finançat, la quota mensual i el nombre de quotes, l'app dedueix el tipus d'interès (quota constant, el sistema habitual dels bancs) i calcula, mes a mes, quina part de cada quota és interès. Al principi pesa més; al final, quasi res.</p>
        <p>${ej}</p>
        <p class="cdr-nota"><i class="ti ti-alert-triangle"></i> Només compten els préstecs donats d'alta com a inversió finançada. Si poses la quota d'un préstec com a despesa fixa, es comptaria sencera com a despesa (devolució inclosa) i el resultat sortiria més baix del real.</p>`,
        en:`<p><b>What it is.</b> When you buy something big on credit or with a loan (a kitchen, a refit), every payment to the bank mixes two things: <b>paying back the money lent</b> and <b>the price of having borrowed it</b> (interest). Only interest is a business expense.</p>
        <p><b>Why the repayment is not an expense.</b> The cost of what you bought already enters your account gradually as <i>depreciation</i>. Counting the whole payment too would expense it twice. The repayment does leave your bank account: you will see it in <b>Cash</b>, not here.</p>
        <p><b>Where the number comes from.</b> From the <b>Investments</b> tab: the ones you mark as «financed». With the amount financed, the monthly payment and the number of payments, the app infers the interest rate (constant payment, the usual bank method) and works out, month by month, how much of each payment is interest. It weighs more at the start and almost nothing at the end.</p>
        <p>${ej}</p>
        <p class="cdr-nota"><i class="ti ti-alert-triangle"></i> Only loans entered as a financed investment count. If you enter a loan payment as a fixed expense, it would be counted in full as an expense (repayment included) and the result would look lower than it is.</p>`});
    } else if(k === 'ebitda'){
      titulo = L({es:'Beneficio antes de amortizar (EBITDA)', ca:'Benefici abans d\'amortitzar (EBITDA)', en:'Earnings before depreciation (EBITDA)'});
      cuerpo = L({es:'<p>Es lo que gana el negocio <b>solo por funcionar</b>: ventas netas menos compras, personal, gastos de explotación y comisiones. Todavía no resta ni la amortización de lo que has comprado para durar, ni los intereses, ni los impuestos.</p><p>Sirve para comparar tu negocio con otros sin que le afecten cómo lo has financiado o cuándo compraste la maquinaria.</p>', ca:'<p>És el que guanya el negoci <b>només per funcionar</b>: vendes netes menys compres, personal, despeses d\'explotació i comissions. Encara no resta ni l\'amortització del que has comprat per durar, ni els interessos, ni els impostos.</p><p>Serveix per comparar el teu negoci amb altres sense que li afecti com l\'has finançat o quan vas comprar la maquinària.</p>', en:'<p>What the business earns <b>just by operating</b>: net sales minus purchases, staff, operating expenses and commissions. It does not yet deduct depreciation, interest or taxes.</p><p>It lets you compare your business with others regardless of how it was financed or when the equipment was bought.</p>'});
    } else if(k === 'rai'){
      titulo = L({es:'Resultado antes de impuestos', ca:'Resultat abans d\'impostos', en:'Result before tax'});
      cuerpo = L({es:'<p>Es el resultado de la actividad <b>después de todos los gastos</b> (también amortización e intereses) y <b>antes</b> del impuesto sobre el beneficio. Es la base sobre la que se calcula el impuesto de abajo.</p><p>Fórmula: ventas netas + otros ingresos − compras (± variación de existencias) − personal − otros gastos − comisiones − amortización − intereses. El IVA no entra: no es ni ingreso ni gasto, es dinero que se cobra y se paga por cuenta de Hacienda.</p>', ca:'<p>És el resultat de l\'activitat <b>després de totes les despeses</b> (també amortització i interessos) i <b>abans</b> de l\'impost sobre el benefici. És la base sobre la qual es calcula l\'impost de sota.</p><p>Fórmula: vendes netes + altres ingressos − compres (± variació d\'existències) − personal − altres despeses − comissions − amortització − interessos. L\'IVA no hi entra: ni és ingrés ni despesa, són diners que es cobren i es paguen per compte d\'Hisenda.</p>', en:'<p>The result of the activity <b>after all expenses</b> (including depreciation and interest) and <b>before</b> profit tax. It is the base the tax below is computed on.</p><p>Formula: net sales + other income − purchases (± stock change) − staff − other expenses − commissions − depreciation − interest. VAT is not included: it is neither income nor expense, it is money collected and paid on behalf of the tax office.</p>'});
    } else if(k === 'ajustes'){
      titulo = L({es:'Resultado contable y base fiscal', ca:'Resultat comptable i base fiscal', en:'Accounting result and tax base'});
      cuerpo = L({es:'<p>El <b>resultado contable</b> cuenta todos tus gastos. Pero Hacienda no admite como gasto deducible algunos (atenciones a clientes, multas, gastos personales…) y otros solo en parte. Esa parte NO deducible se suma al resultado y da la <b>base fiscal</b>: la cifra sobre la que se calcula el impuesto.</p><p>La marcas tú en cada gasto («¿Es deducible?»), con tu gestoría: la app no decide qué es deducible. Si hay gastos «pendientes de revisar», cuentan como deducibles por ahora y la previsión de impuestos te lo avisa.</p>', ca:'<p>El <b>resultat comptable</b> compta totes les teves despeses. Però Hisenda no admet com a deduïbles algunes (atencions a clients, multes, despeses personals…) i d\'altres només en part. Aquesta part NO deduïble se suma al resultat i dóna la <b>base fiscal</b>: la xifra sobre la qual es calcula l\'impost.</p><p>La marques tu a cada despesa («És deduïble?»), amb la teva gestoria: l\'app no decideix què és deduïble. Si hi ha despeses «pendents de revisar», compten com a deduïbles per ara i la previsió d\'impostos t\'ho avisa.</p>', en:'<p>The <b>accounting result</b> counts all your expenses. But the tax office does not accept some as deductible (client entertainment, fines, personal costs…) and others only partly. That NON-deductible part is added back to the result to give the <b>tax base</b>: the figure tax is computed on.</p><p>You mark it on each expense («Is it deductible?»), with your accountant: the app does not decide what is deductible. Expenses «pending review» count as deductible for now and the tax forecast warns you.</p>'});
    } else if(k === 'neto' || k === 'impuesto'){
      return cdrComoSeCalcula();
    } else if(k === 'iva'){
      titulo = L({es:'IVA a liquidar (modelo 303)', ca:'IVA a liquidar (model 303)', en:'VAT to settle (form 303)'});
      cuerpo = L({es:'<p>No es un gasto tuyo: es la diferencia entre el IVA que <b>cobras</b> a tus clientes y el IVA que <b>pagas</b> a tus proveedores (compras, gastos fijos, inversiones). Si cobras más de lo que pagas, ingresas la diferencia a Hacienda; si pagas más, sale «a tu favor» y se compensa en los siguientes trimestres.</p><p>Se presenta cada trimestre (hasta el día 20 del mes siguiente; el cuarto trimestre, hasta el 30 de enero). Por eso aparece aquí mes a mes pero se paga sumado por trimestre. Si estás en módulos, se calcula con la cuota del régimen simplificado, no con lo vendido.</p>', ca:'<p>No és una despesa teva: és la diferència entre l\'IVA que <b>cobres</b> als teus clients i l\'IVA que <b>pagues</b> als teus proveïdors (compres, despeses fixes, inversions). Si cobres més del que pagues, ingresses la diferència a Hisenda; si pagues més, surt «a favor teu» i es compensa en els trimestres següents.</p><p>Es presenta cada trimestre (fins al dia 20 del mes següent; el quart trimestre, fins al 30 de gener). Per això apareix aquí mes a mes però es paga sumat per trimestre. Si estàs en mòduls, es calcula amb la quota del règim simplificat, no amb el que s\'ha venut.</p>', en:'<p>It is not your expense: it is the difference between the VAT you <b>charge</b> customers and the VAT you <b>pay</b> suppliers (purchases, fixed costs, investments). If you charge more than you pay you hand the difference to the tax office; if you pay more it is «in your favour» and is offset in later quarters.</p><p>It is filed quarterly (by the 20th of the following month; Q4 by 30 January). That is why it shows here month by month but is paid added up by quarter. Under the modules regime it uses the simplified regime fee, not what was sold.</p>'});
    } else {
      titulo = L({es:'Retenciones a ingresar (modelos 111 y 115)', ca:'Retencions a ingressar (models 111 i 115)', en:'Withholdings to pay in (forms 111 and 115)'});
      cuerpo = L({es:'<p>Tampoco son gasto del negocio. Cuando pagas una nómina, retienes una parte del sueldo del empleado como IRPF: ese dinero <b>no es tuyo ni del empleado, es de Hacienda</b>, y tú solo lo ingresas por él (modelo <b>111</b>). Lo mismo con profesionales que te facturan con retención y, con el alquiler del local, el modelo <b>115</b> (normalmente el 19 % de la renta).</p><p>No «a favor»: siempre es dinero ya retenido pendiente de ingresar. Se declara cada trimestre.</p>', ca:'<p>Tampoc són despesa del negoci. Quan pagues una nòmina, retens una part del sou de l\'empleat com a IRPF: aquests diners <b>no són teus ni de l\'empleat, són d\'Hisenda</b>, i tu només els ingresses per ell (model <b>111</b>). El mateix amb professionals que et facturen amb retenció i, amb el lloguer del local, el model <b>115</b> (normalment el 19 % de la renda).</p><p>No «a favor»: sempre són diners ja retinguts pendents d\'ingressar. Es declara cada trimestre.</p>', en:'<p>Not a business expense either. When you pay a salary you withhold part of it as income tax: that money <b>is neither yours nor the employee\'s, it belongs to the tax office</b>, and you only pay it in on their behalf (form <b>111</b>). The same applies to professionals who invoice with withholding and, for the premises rent, form <b>115</b> (usually 19 % of the rent).</p><p>Never «in your favour»: it is always money already withheld, pending to be paid in. Filed quarterly.</p>'});
    }
    cdrModal(titulo, cuerpo);
  }
  // El botón «¿Cómo se calcula?»: cadena completa + cómo tributa ESTE negocio + qué es cada dinero que no es suyo.
  function cdrComoSeCalcula(){
    const L = o => gl(o);
    const p = fiscalPerfil(), b = DB.business || {};
    const Tis = tiposIsAño(currentYear()).micro, yIs = currentYear(), Dif = irpfDificil(yIs), difP = Math.round(Dif.pct*100), difT = fmtDecimales(Dif.tope, 0, 0);
    const forma = modulosAplica() ? 'modulos' : (b.formaJuridica || '');
    const tribut = {
      modulos: L({es:'<b>Autónomo en módulos (estimación objetiva).</b> Tu IRPF no sale de lo que ganas de verdad, sino de los módulos de tu actividad (personal, superficie, consumo de energía…). Por eso aquí el impuesto es una cifra repartida por meses, y el IVA sale de la cuota del régimen simplificado, no de lo vendido. El cálculo está en la pestaña Módulos.', ca:'<b>Autònom en mòduls (estimació objectiva).</b> El teu IRPF no surt del que guanyes de debò, sinó dels mòduls de la teva activitat (personal, superfície, consum d\'energia…). Per això aquí l\'impost és una xifra repartida per mesos, i l\'IVA surt de la quota del règim simplificat, no del que s\'ha venut.', en:'<b>Self-employed under modules (objective estimation).</b> Your income tax does not come from what you really earn but from your activity modules (staff, floor area, energy use…). So the tax here is a figure spread over months, and VAT comes from the simplified-regime fee, not from sales.'}),
      autonomo: L({es:`<b>Autónomo en estimación directa.</b> Tributas por el IRPF con la escala por tramos (del 19 % al 47 %) sobre el beneficio del año, con el mínimo personal y el ${difP} % de gastos de difícil justificación (máx. ${difT} €) ya descontados, y las reducciones que te correspondan. Lo que te pagas a ti no es gasto: sale debajo del resultado. Si tienes otros ingresos (una nómina, alquileres), tu tipo real será algo mayor.`, ca:`<b>Autònom en estimació directa.</b> Tributes per l'IRPF amb l'escala per trams (del 19 % al 47 %) sobre el benefici de l'any, amb el mínim personal i el ${difP} % de despeses de difícil justificació (màx. ${difT} €) ja descomptats, i les reduccions que et corresponguin. El que et pagues a tu no és despesa: surt sota del resultat. Si tens altres ingressos (una nòmina, lloguers), el teu tipus real serà una mica més alt.`, en:`<b>Self-employed, direct estimation.</b> You pay income tax on the stepped scale (19 % to 47 %) on the year's profit, with the personal allowance and the ${difP} % hard-to-document expenses (max ${difT} €) already deducted, plus any reductions you qualify for. What you pay yourself is not an expense: it comes below the result. With other income (a salary, rents) your real rate will be somewhat higher.`}),
      cb: L({es:'<b>Comunidad de bienes.</b> La comunidad no paga impuesto sobre el beneficio: se reparte entre los comuneros según su porcentaje y cada uno tributa por su parte en su IRPF, con su propia escala. Hay que anotar los comuneros en Mi Negocio.', ca:'<b>Comunitat de béns.</b> La comunitat no paga impost sobre el benefici: es reparteix entre els comuners segons el seu percentatge i cadascú tributa per la seva part en el seu IRPF, amb la seva pròpia escala. Cal anotar els comuners a Mi Negocio.', en:'<b>Community of property (CB).</b> The community itself pays no profit tax: profit is split among the members by percentage and each is taxed on their share in their own income tax, with their own scale. Members must be entered in My Business.'}),
      sociedad: L({es:`<b>Sociedad (SL, SA…).</b> Pagas el Impuesto sobre Sociedades sobre el beneficio del año: un tipo reducido si eres nueva o de poca facturación (15 %, o ${Tis[0]}–${Tis[1]} % en ${yIs} si facturas menos de 1 millón) y el general (25 %) en otro caso. El sueldo del administrador sí es gasto. Las pérdidas de años anteriores se compensan sin límite de tiempo.`, ca:`<b>Societat (SL, SA…).</b> Pagues l'Impost sobre Societats sobre el benefici de l'any: un tipus reduït si ets nova o de poca facturació (15 %, o ${Tis[0]}–${Tis[1]} % el ${yIs} si factures menys d'1 milió) i el general (25 %) en cas contrari. El sou de l'administrador sí és despesa. Les pèrdues d'anys anteriors es compensen sense límit de temps.`, en:`<b>Company (SL, SA…).</b> You pay Corporate Income Tax on the year's profit: a reduced rate if you are new or small (15 %, or ${Tis[0]}–${Tis[1]} % in ${yIs} under 1 million turnover) and the general 25 % otherwise. The director's salary is an expense. Past losses can be offset with no time limit.`}),
      cooperativa: L({es:'<b>Cooperativa.</b> Tributa por el Impuesto sobre Sociedades con su régimen propio (Ley 20/1990): el excedente se reduce con las dotaciones obligatorias a los fondos y se aplica un tipo reducido; si es especialmente protegida, además una bonificación del 50 %. La app solo trata el resultado cooperativo: lo extracooperativo lo ajusta tu gestoría.', ca:'<b>Cooperativa.</b> Tributa per l\'Impost sobre Societats amb el seu règim propi (Llei 20/1990): l\'excedent es redueix amb les dotacions obligatòries als fons i s\'aplica un tipus reduït; si és especialment protegida, a més una bonificació del 50 %. L\'app només tracta el resultat cooperatiu: l\'extracooperatiu l\'ajusta el teu gestor.', en:'<b>Cooperative.</b> Taxed under Corporate Income Tax with its own regime (Law 20/1990): the surplus is reduced by the compulsory fund allocations and a reduced rate applies; if specially protected, a further 50 % allowance. The app only handles the cooperative result: the non-cooperative part is adjusted by your accountant.'}),
      '': L({es:'<b>Todavía no se ha indicado la forma jurídica del negocio.</b> Sin ella no se puede calcular el impuesto con exactitud: la fija quien te da de alta.', ca:'<b>Encara no s\'ha indicat la forma jurídica del negoci.</b> Sense ella no es pot calcular l\'impost amb exactitud: la fixa qui et dona d\'alta.', en:'<b>The legal form of the business has not been set yet.</b> Without it the tax cannot be computed exactly: whoever signs you up sets it.'})
    }[forma] || '';
    const cuerpo = L({es:`<h4>1 · De lo que cobras a lo que te llevas</h4>
      <p>Cada línea resta lo anterior: <b>ventas con IVA</b> → quitas el IVA (no es tuyo) → <b>facturación neta</b> → quitas lo que has comprado para vender (± lo que ha subido o bajado el almacén) → <b>margen bruto</b> → quitas personal, gastos de explotación y comisiones → <b>EBITDA</b> → quitas la amortización de lo que compraste para durar → <b>resultado de explotación</b> → quitas los intereses de préstamos → <b>resultado antes de impuestos</b> → quitas el impuesto → <b>resultado neto</b>: lo que de verdad te queda.</p>
      <h4>2 · Cómo tributa tu negocio</h4><p>${tribut}</p>
      <h4>3 · Una provisión, no una declaración</h4>
      <p>El impuesto que ves es una <b>provisión</b>: una estimación para que sepas cuánto apartar y no te lo gastes. No es la cuota de tu declaración: esa la calcula tu gestor con todos tus datos (otros ingresos, deducciones, tu situación familiar…).</p>
      <h4>4 · Dinero que no es del negocio</h4>
      <p>Debajo del resultado verás el <b>IVA a liquidar</b> (modelo 303) y las <b>retenciones</b> (111, 115): no son gasto, son dinero cobrado o retenido por cuenta de Hacienda que hay que declarar cada trimestre. Pulsa el <i class="ti ti-help-circle"></i> de cada fila para ver su explicación.</p>
      <h4>5 · De dónde salen los números</h4>
      <p>Las ventas vienen del TPV; las compras, de Gastos variables; el personal y los gastos de explotación, de Gastos fijos; la amortización y los intereses, de Inversiones. Si algo no cuadra, corrige el dato en su pantalla y esta cuenta se recalcula sola.</p>`,
      ca:`<h4>1 · Del que cobres al que et quedes</h4>
      <p>Cada línia resta l'anterior: <b>vendes amb IVA</b> → treus l'IVA (no és teu) → <b>facturació neta</b> → treus el que has comprat per vendre (± el que ha pujat o baixat el magatzem) → <b>marge brut</b> → treus personal, despeses d'explotació i comissions → <b>EBITDA</b> → treus l'amortització del que vas comprar per durar → <b>resultat d'explotació</b> → treus els interessos de préstecs → <b>resultat abans d'impostos</b> → treus l'impost → <b>resultat net</b>: el que de debò et queda.</p>
      <h4>2 · Com tributa el teu negoci</h4><p>${tribut}</p>
      <h4>3 · Una provisió, no una declaració</h4>
      <p>L'impost que veus és una <b>provisió</b>: una estimació perquè sàpigues quant apartar i no te'l gastis. No és la quota de la teva declaració: aquesta la calcula el teu gestor amb totes les teves dades (altres ingressos, deduccions, la teva situació familiar…).</p>
      <h4>4 · Diners que no són del negoci</h4>
      <p>Sota el resultat veuràs l'<b>IVA a liquidar</b> (model 303) i les <b>retencions</b> (111, 115): no són despesa, són diners cobrats o retinguts per compte d'Hisenda que cal declarar cada trimestre. Prem el <i class="ti ti-help-circle"></i> de cada fila per veure'n l'explicació.</p>
      <h4>5 · D'on surten els números</h4>
      <p>Les vendes vénen del TPV; les compres, de Despeses variables; el personal i les despeses d'explotació, de Despeses fixes; l'amortització i els interessos, d'Inversions. Si alguna cosa no quadra, corregeix la dada a la seva pantalla i aquest compte es recalcula sol.</p>`,
      en:`<h4>1 · From what you charge to what you keep</h4>
      <p>Each line subtracts the previous: <b>sales incl. VAT</b> → remove VAT (not yours) → <b>net revenue</b> → remove what you bought to sell (± stock change) → <b>gross margin</b> → remove staff, operating expenses and commissions → <b>EBITDA</b> → remove depreciation of what you bought to last → <b>operating result</b> → remove loan interest → <b>result before tax</b> → remove tax → <b>net result</b>: what you really keep.</p>
      <h4>2 · How your business is taxed</h4><p>${tribut}</p>
      <h4>3 · A provision, not a tax return</h4>
      <p>The tax you see is a <b>provision</b>: an estimate so you know how much to set aside. It is not your return's bill: your accountant works that out with all your data (other income, deductions, family situation…).</p>
      <h4>4 · Money that is not the business's</h4>
      <p>Below the result you will see <b>VAT to settle</b> (form 303) and <b>withholdings</b> (111, 115): not expenses, but money collected or withheld on behalf of the tax office, to be filed every quarter. Press the <i class="ti ti-help-circle"></i> on each row for its explanation.</p>
      <h4>5 · Where the numbers come from</h4>
      <p>Sales come from the POS; purchases from Variable costs; staff and operating expenses from Fixed costs; depreciation and interest from Investments. If something looks off, fix the data on its screen and this account recalculates itself.</p>`});
    cdrModal(L({es:'¿Cómo se calcula tu resultado?', ca:'Com es calcula el teu resultat?', en:'How is your result calculated?'}), cuerpo);
  }

  /* «Lo que te queda de verdad» (12/11, pedido del dueño). El resultado de arriba es el contable —el que ve el gestor— y NO se toca. Pero una
     inversión financiada altera lo que de verdad te queda aunque no sea gasto: la cuota que devuelve el préstamo saca dinero y no pasa por la
     cuenta, y el desgaste (amortización) pasa por la cuenta sin sacar dinero. Esta línea, APARTE y con su explicación, lo junta. Usa las mismas
     funciones que «Beneficio y caja» (bcMesDatos), así que nunca se contradicen. Es una versión sencilla: el cálculo completo, con IVA, impuestos
     y almacén, está allí. Las inversiones financiadas entran por sus cuotas; las pagadas al contado, enteras en el mes en que se compran. */
  function renderCdrReal(){
    const el = document.getElementById('cdr-real'); if(!el) return;
    const meses = cdrMesesDelPeriodo(), L = o => gl(o);
    const datos = meses.map(m => bcMesDatos(m, cdrYear));
    if(!datos.some(d => d.hayDatos)){ el.innerHTML = ''; return; }
    const P = bcAgregar(datos);
    let contado = 0;
    datos.forEach(d => {
      const mesStr = `${d.y}-${String(d.m+1).padStart(2,'0')}`;
      capex().filter(c => (c.fecha||'').startsWith(mesStr) && !c.financiado && c.estadoPago === 'PAGADO').forEach(c => { contado += parseFloat(c.importe)||0; });
    });
    // Cada línea se redondea a céntimos y el total es la suma de lo que SE VE: si no, sumar a mano las cifras de la pantalla daba un céntimo de diferencia.
    const r2 = v => Math.round(v * 100) / 100;
    P.neto = r2(P.neto); P.amort = r2(P.amort); P.principal = r2(P.principal); contado = r2(contado);
    const real = r2(P.neto + P.amort - P.principal - contado);
    const fm = v => (v < 0 ? '−' : '') + fmtMoney(Math.abs(v)), sg = v => (v >= 0 ? '+' : '−') + fmtMoney(Math.abs(v));
    const fila = (txt, ayuda, v, tipo) => `<div class="bc-lin${tipo === 'base' ? ' is-base' : ''}${tipo === 'total' ? ' is-total' : ''}"><span>${txt}${ayuda ? `<small>${ayuda}</small>` : ''}</span><b class="bc-num${tipo === 'total' ? (real >= -0.005 ? ' is-ok' : ' is-ko') : ''}">${tipo ? fm(v) : sg(v)}</b></div>`;
    const lineas = [
      fila(L({es:'Resultado del periodo', ca:'Resultat del període', en:'Result for the period'}), L({es:'El de la tabla de arriba, el que ve tu gestor.', ca:'El de la taula de dalt, el que veu el teu gestor.', en:'The one in the table above, the one your accountant sees.'}), P.neto, 'base'),
      Math.abs(P.amort) < 0.005 ? '' : fila(L({es:'Desgaste de lo que compraste', ca:'Desgast del que vas comprar', en:'Wear on what you bought'}), L({es:'Cuenta como gasto arriba, pero no te saca dinero este periodo: se suma.', ca:'Compta com a despesa a dalt, però no et treu diners aquest període: se suma.', en:'Counts as an expense above, but no cash leaves this period: added back.'}), P.amort),
      Math.abs(P.principal) < 0.005 ? '' : fila(L({es:'Cuotas del préstamo que devuelven lo prestado', ca:'Quotes del préstec que tornen el prestat', en:'Loan instalments that repay the loan'}), L({es:'No es gasto arriba, pero sí te saca dinero: se resta. (Los intereses ya están como gasto.)', ca:'No és despesa a dalt, però sí que et treu diners: es resta. (Els interessos ja són despesa.)', en:'Not an expense above, but cash does leave: subtracted. (Interest is already an expense.)'}), -P.principal),
      Math.abs(contado) < 0.005 ? '' : fila(L({es:'Inversiones pagadas al contado', ca:'Inversions pagades al comptat', en:'Investments paid in cash'}), L({es:'Salen enteras ahora, aunque arriba se vayan cargando poco a poco.', ca:'Surten senceres ara, encara que a dalt es vagin carregant a poc a poc.', en:'Paid in full now, even though they are charged little by little above.'}), -contado),
      fila(L({es:'Lo que te queda de verdad', ca:'El que et queda de debò', en:'What you really keep'}), '', real, 'total')
    ].filter(Boolean).join('');
    el.innerHTML = `<div class="ge-section cdr-real">
      <div class="ge-sec-head"><h4><i class="ti ti-wallet"></i> ${L({es:'Lo que te queda de verdad', ca:'El que et queda de debò', en:'What you really keep'})} · ${escapeHtml(cdrEtiquetaPeriodo())} ${cdrYear}</h4></div>
      <p class="te-nota">${L({es:'Tu resultado de arriba no cambia. Aquí se cuenta también lo que sale del banco.', ca:'El teu resultat de dalt no canvia. Aquí es compta també el que surt del banc.', en:'Your result above does not change. Here we also count what leaves your bank.'})}</p>
      ${lineas}
      <button type="button" class="btn btn-sm btn-fino cdr-real-bt" aria-expanded="false" onclick="const d = this.nextElementSibling; d.hidden = !d.hidden; this.setAttribute('aria-expanded', String(!d.hidden))"><i class="ti ti-help-circle"></i> ${L({es:'¿Cómo se calcula?', ca:'Com es calcula?', en:'How is it calculated?'})}</button>
        <div class="cdr-real-expl" hidden>
          <p>${L({es:'El resultado de arriba es el contable, el que ve tu gestor. Pero lo que compras o financias altera lo que de verdad te queda: la cuota que devuelve el préstamo te saca dinero y no es gasto, y el desgaste es gasto pero no te saca dinero. Aquí se suma una cosa y se quita la otra.', ca:'El resultat de dalt és el comptable, el que veu el teu gestor. Però el que compres o finances altera el que de debò et queda: la quota que torna el préstec et treu diners i no és despesa, i el desgast és despesa però no et treu diners. Aquí se suma una cosa i es treu l\'altra.', en:'The result above is the accounting one, the one your accountant sees. But what you buy or finance changes what you really keep: the instalment that repays the loan takes cash out and is not an expense, and wear is an expense but takes no cash. Here one is added and the other removed.'})}</p>
          <p>${L({es:'Es un cálculo sencillo: no incluye IVA, impuestos pendientes, almacén, retirada del titular ni dividendos. El dinero exacto con todo eso está en ', ca:'És un càlcul senzill: no inclou IVA, impostos pendents, magatzem, retirada del titular ni dividends. Els diners exactes amb tot això són a ', en:'It is a simple calculation: it excludes VAT, pending taxes, stock, owner withdrawals and dividends. The exact cash with all that is in '})}<a href="#" onclick="GE.tab('bc');return false">${L({es:'Beneficio y caja', ca:'Benefici i caixa', en:'Profit and cash'})}</a>.</p>
        </div>
    </div>`;
  }
  function renderCDR(){
    syncYearLabels();
    ['cdr-gran-mes','cdr-gran-trimestre'].forEach(id=>{
      const el = document.getElementById(id);
      if(el){ el.classList.toggle('btn-primary', id==='cdr-gran-'+cdrGranularidad); el.classList.toggle('is-on', id==='cdr-gran-'+cdrGranularidad); }
    });
    // La tira de periodos, con la misma pinta que la de Ventas o Tesorería:
    // doce meses o cuatro trimestres, según la resolución elegida.
    const tira = document.getElementById('cdr-periodos');
    if(tira){
      const etiquetas = cdrGranularidad === 'trimestre'
        ? [0,1,2,3].map(i => 'T'+(i+1))
        : getMeses();
      if(cdrPeriodo >= etiquetas.length) cdrPeriodo = etiquetas.length-1;
      tira.innerHTML = etiquetas.map((lbl,i)=>`
        <div class="month-pill${i===cdrPeriodo?' active':''}" onclick="GE.setCDRPeriodo(${i})">${lbl}</div>`).join('');
    }
    const pctImpEl = document.getElementById('res-pct-impuesto');
    if(pctImpEl) pctImpEl.value = config().pctImpuestoBeneficio!=null ? config().pctImpuestoBeneficio : pctDefectoSociedad();
    // En una Comunidad de Bienes el campo no sirve de nada: el tipo lo da
    // la lista de comuneros (Mi Negocio), no un único porcentaje aquí.
    const pctImpRow = document.getElementById('res-pct-impuesto-row');
    // Autónomo y CB no eligen un %: su IRPF sale de la escala por tramos.
    if(pctImpRow) pctImpRow.style.display = fiscalPerfil().personaFisica ? 'none' : '';
    // La etiqueta y el aviso cambian según lo que se eligió en Mi Negocio
    // (forma jurídica + régimen fiscal) — mismo dato, pero lo que significa
    // este % no es lo mismo para una sociedad, un autónomo en directa o un
    // autónomo en módulos (ver modulosAplica()).
    const bNeg = DB.business || {};
    const labelEl = document.getElementById('res-pct-impuesto-label');
    const notaEl = document.getElementById('res-pct-impuesto-nota');
    if(labelEl) labelEl.textContent = bNeg.formaJuridica==='sociedad' ? t('label.profitTaxSociedad') : t('label.profitTax');
    if(notaEl){
      // Lo explicativo (cómo tributa cada forma, qué es una provisión, qué es el IVA a liquidar…) vive ahora detrás del botón
      // «¿Cómo se calcula?» (cdrComoSeCalcula). Aquí solo queda lo que pide una ACCIÓN.
      notaEl.innerHTML = '';
      if(!modulosAplica() && bNeg.formaJuridica==='sociedad'){
        const sug = sugerenciaImpuestoSociedad();
        notaEl.innerHTML = `<p class="cdr-sug"><i class="ti ti-bulb"></i> ${t('hr.res.sugerenciaSociedad').replace('${pct}', sug.pct).replace('${motivo}', sug.motivo)} <button class="btn btn-sm" onclick="document.getElementById('res-pct-impuesto').value=${sug.pct};GE.setPctImpuesto()">${t('hr.res.usarSugerencia')}</button></p>`;
      } else if(!modulosAplica() && bNeg.formaJuridica==='cb'){
        const comuneros = Array.isArray(bNeg.comuneros) ? bNeg.comuneros : [];
        const sumaPct = comuneros.reduce((s,c)=>s+(parseFloat(c.pct)||0), 0);
        if(!(sumaPct > 0)) notaEl.innerHTML = `<p class="cdr-sug is-ko"><i class="ti ti-alert-triangle"></i> ${t('hr.res.cbSinComuneros')}</p>`;
      } else if(!bNeg.formaJuridica){
        notaEl.innerHTML = `<p class="cdr-sug is-ko"><i class="ti ti-alert-triangle"></i> ${gl({es:'Falta la forma jurídica de tu negocio: sin ella el impuesto no es fiable. Pídesela a quien te dio de alta.', ca:'Falta la forma jurídica del teu negoci: sense ella l\'impost no és fiable. Demana-la a qui et va donar d\'alta.', en:'Your business legal form is missing: without it the tax figure is not reliable. Ask whoever signed you up.'})}</p>`;
      }
    }
    const ivaPct = ivaVentasPct();
    // El aviso solo tiene sentido si TODO el año consultado es anterior al
    // primer punto del histórico de gastos fijos (no hay ningún dato real
    // de esas fechas). Si hay histórico, cada mes ya usa su propio valor
    // real de entonces (geTotalFijosNetoForMonth), no el de hoy.
    // Una sola vez encima de la tabla: pegada a cada fila convertía la
    // primera columna en un párrafo de seis líneas en el móvil.
    if(notaEl && geFijosHistoryPredatesYear(cdrYear)) notaEl.innerHTML += `<p class="txt-xs" style="color:var(--muted);margin:-4px 0 10px"><i class="ti ti-info-circle"></i> ${t('hr.res.currentFijosNote')}</p>`;
    // Una sola tabla, con TODAS las filas de las dos vistas que había antes
    // (algunas solo estaban en una: Margen Bruto/EBITDA solo en "Resultado",
    // IVA a liquidar solo en "Cuenta de Resultados") — nunca más un desglose
    // distinto según en qué pestaña se mirase. Todo en valores CON SIGNO
    // (gasto = negativo) para que sumar trimestre/año sea una simple resta.
    // Estructura de la cuenta de pérdidas y ganancias del Plan General
    // Contable (la que entrega el gestor): cifra de negocios →
    // aprovisionamientos → personal → otros gastos de explotación →
    // amortización → resultado de explotación → financieros → resultado
    // antes de impuestos → impuesto → resultado del ejercicio. Todo en
    // valores CON SIGNO (gasto = negativo) para que sumar trimestre/año sea
    // una simple suma.
    const perfil = fiscalPerfil();
    const M = f => getMeses().map((_,i)=>f(i));
    const fac = M(i=>facturacionNetaMes(i,cdrYear));
    const compras = M(i=>totalVariablesNetoMes(i,cdrYear));
    const varExist = M(i=>geVariacionExistenciasMes(cdrYear,i));
    const aprov = M(i=>compras[i]+varExist[i]);
    const pers = M(i=>gePersonalDeducibleForMonth(cdrYear,i));
    const otros = M(i=>geTotalGFNetoForMonth(cdrYear,i));
    const comis = M(i=>comisionesMes(i,cdrYear));
    const amort = M(i=>geAmortizacionMes(cdrYear,i));
    const inter = M(i=>geInteresesMes(cdrYear,i));
    const otrosIng = M(i=>geOtrosIngresosNetoMes(cdrYear,i));
    const ajusteF = M(i=>geAjusteFiscalMes(cdrYear,i));
    const ebitda = M(i=>fac[i]+otrosIng[i]-aprov[i]-pers[i]-otros[i]-comis[i]);
    const explot = M(i=>ebitda[i]-amort[i]);
    const retirada = perfil.personaFisica ? M(i=>geRetribTitularForMonth(cdrYear,i)) : null;
    const impLbl = modulosAplica() ? t('hr.cdr.taxModulos')
      : perfil.personaFisica ? t('hr.cdr.taxIrpf')
      : t('hr.cdr.taxIs');
    const rows = [
      // Ingresos = facturación neta + IVA repercutido (no facturacionMes, que
      // suma v.total e incluye la propina): así la fila de abajo, "IVA
      // repercutido", resta exactamente lo que hace falta para llegar a
      // "Facturación neta" — si no, con propina en el mes la resta no cuadraba.
      {lbl:t('hr.cdr.revenue'), vals:M(i=>fac[i]+ivaVentasMes(i,cdrYear)), auto:true, bold:true, yoyFn:i=>facturacionNetaMes(i,cdrYear-1)+ivaVentasMes(i,cdrYear-1)},
      {lbl:t('hr.cdr.vatOnSales').replace('${pct}', ivaPct), vals:M(i=>-ivaVentasMes(i,cdrYear)), auto:true},
      {lbl:t('hr.cdr.netRevenue'), vals:fac, auto:true, highlight:true, bold:true},
      ...(otrosIng.some(v=>Math.abs(v)>0.005) ? [{lbl:t('hr.cdr.otherIncome'), vals:otrosIng, auto:true}] : []),
      {lbl:t('hr.lbl.variableExpensesNoVat'), vals:compras.map(v=>-v), auto:true},
      ...(varExist.some(v=>Math.abs(v)>0.005) ? [{lbl:t('hr.cdr.stockChange'), vals:varExist.map(v=>-v), auto:true}] : []),
      {lbl:t('hr.res.grossMargin'), vals:M(i=>fac[i]+otrosIng[i]-aprov[i]), highlight:true, bold:true},
      {lbl:t('hr.cdr.personal'), vals:pers.map(v=>-v), auto:true},
      {lbl:t('hr.cdr.otherOperating'), vals:otros.map(v=>-v), auto:true},
      {lbl:t('hr.lbl.deliveryCommissions'), vals:comis.map(v=>-v), auto:true},
      {lbl:t('hr.res.operatingEbitda'), vals:ebitda, highlight:true, bold:true, help:'ebitda'},
      {lbl:t('hr.cdr.depreciation'), vals:amort.map(v=>-v), auto:true},
      {lbl:t('hr.cdr.operatingResult'), vals:explot, highlight:true, bold:true},
      {lbl:t('hr.cdr.financialExpenses'), vals:inter.map(v=>-v), auto:true, help:'intereses'},
      {lbl:t('hr.cdr.resultBeforeTax'), vals:M(i=>resultadoAntesImpMes(i,cdrYear)), highlight:true, isResult:true, help:'rai'},
      ...(ajusteF.some(v=>Math.abs(v)>0.005) ? [
        {lbl:gl({es:'Ajustes fiscales: gastos no deducibles', ca:'Ajustos fiscals: despeses no deduïbles', en:'Tax adjustments: non-deductible expenses'}), vals:ajusteF, auto:true, help:'ajustes'},
        {lbl:gl({es:'Base fiscal (sobre la que se calcula el impuesto)', ca:'Base fiscal (sobre la qual es calcula l\'impost)', en:'Tax base (what tax is computed on)'}), vals:M(i=>resultadoAntesImpMes(i,cdrYear)+ajusteF[i]), highlight:true, bold:true},
      ] : []),
      {lbl:`${impLbl} (${pct1((tipoImpuestoAño(cdrYear)*100))}%)`, vals:M(i=>-impuestoMes(i,cdrYear)), auto:true, help:'impuesto'},
      {lbl:t('hr.cdr.netResult'), vals:M(i=>resultadoMes(i,cdrYear)), auto:true, highlight:true, isResult:true, neto:true, help:'neto', yoyFn:i=>resultadoMes(i,cdrYear-1)},
      // Autónomo/CB: lo que el titular se lleva no es gasto (ya ha tributado
      // por todo el beneficio de arriba). Se enseña DEBAJO del resultado,
      // para que vea lo que queda en el negocio después de pagarse.
      ...(retirada && retirada.some(v=>v>0.005) ? [
        {lbl:t('hr.cdr.ownerDrawings'), vals:retirada.map(v=>-v), auto:true},
        {lbl:t('hr.cdr.leftInBusiness'), vals:M(i=>resultadoMes(i,cdrYear)-retirada[i]), auto:true, bold:true},
      ] : []),
      {lbl:t('hr.cdr.vatToSettle'), vals:M(i=>ivaLiquidarMes(i,cdrYear)), auto:true, ivaRow:true, help:'iva'},
      // El IRPF retenido a los empleados, a diferencia del IVA, no tiene
      // "a favor": siempre es dinero ya retenido pendiente de ingresar, así
      // que no lleva el mismo pos/neg que la fila de IVA.
      {lbl:t('hr.cdr.irpfToDeposit'), vals:M(i=>geModelo111ForMonth(cdrYear,i)), auto:true, irpfRow:true, help:'irpf'},
      {lbl:t('hr.cdr.ret115ToDeposit'), vals:M(i=>geRetencionForMonth(cdrYear,i,'115')), auto:true, irpfRow:true},
    ];
    const quarters = ['T1','T2','T3','T4'];
    const isMes = cdrGranularidad === 'mes';
    let html = `<thead><tr><th>${t('hr.lbl.concept')}</th>${isMes?getMeses().map(m=>`<th>${m}</th>`).join(''):''}${quarters.map(q=>`<th style="background:var(--ink);color:#fff">${q}</th>`).join('')}<th style="background:var(--ink);color:#fff">${t('hr.lbl.yearAbbrev')}</th></tr></thead><tbody>`;
    rows.forEach(r=>{
      const total = r.vals.reduce((s,v)=>s+v,0);
      const q = [0,1,2,3].map(qi=>r.vals.slice(qi*3,qi*3+3).reduce((s,v)=>s+v,0));
      const cls = r.highlight ? (r.isResult?'total':'highlight') + (r.neto ? ' neto' : '') : '';
      let yoyHtml = '';
      if(r.yoyFn){
        const prevTotal = getMeses().reduce((s,_,i)=>s+r.yoyFn(i),0);
        if(prevTotal !== 0){
          const pct = (total-prevTotal)/Math.abs(prevTotal)*100;
          const color = pct>=0?'var(--green)':'var(--red)';
          yoyHtml = `<br><span class="txt-xs" style="color:${color}">${pct>=0?'▲':'▼'} ${pct1(Math.abs(pct))}% ${t('hr.cdr.yoyLabel')}</span>`;
        }
      }
      // Al pasar el cursor por una columna de trimestre o del año, se ve el
      // desglose de lo que la compone (los 3 meses del trimestre, o los 4
      // trimestres del año) — en modo Trimestral no hay otra forma de ver
      // los meses sueltos sin cambiar a Mensual.
      const qTitle = qi => [0,1,2].map(mi => `${getMeses()[qi*3+mi]}: ${fmtMoney(r.vals[qi*3+mi])}`).join(' · ');
      const yearTitle = quarters.map((ql,qi) => `${ql}: ${fmtMoney(q[qi])}`).join(' · ');
      html += `<tr class="${cls}"><td>${r.lbl}${r.auto?'<span class="ge-auto">AUTO</span>':''}${r.help ? `<button type="button" class="cdr-ayuda" onclick="GE.cdrAyuda('${r.help}')" aria-label="${escapeHtml(gl({es:'Qué es esto', ca:'Què és això', en:'What is this'}))}"><i class="ti ti-help-circle"></i></button>` : ''}</td>`;
      if(r.ivaRow){
        if(isMes) r.vals.forEach(v=>{
          const c = v>0?'neg':(v<0?'pos':'');
          const suf = v>0?' '+t('hr.lbl.toPay'):(v<0?' '+t('hr.lbl.inYourFavor'):'');
          html += `<td class="${c}">${v!==0?fmtMoney(Math.abs(v))+suf:'—'}</td>`;
        });
        q.forEach((v,qi)=>{ const c = v>0?'neg':(v<0?'pos':''); const suf = v>0?' '+t('hr.lbl.toPay'):(v<0?' '+t('hr.lbl.inYourFavor'):''); html += `<td class="col-q ${c}" title="${escapeHtml(qTitle(qi))}">${v!==0?fmtMoney(Math.abs(v))+suf:'—'}</td>`; });
        const c = total>0?'neg':(total<0?'pos':''); const suf = total>0?' '+t('hr.lbl.toPay'):(total<0?' '+t('hr.lbl.inYourFavor'):'');
        html += `<td class="col-y ${c}" title="${escapeHtml(yearTitle)}">${total!==0?fmtMoney(Math.abs(total))+suf:'—'}</td></tr>`;
      } else if(r.irpfRow){
        if(isMes) r.vals.forEach(v=>{ html += `<td class="${v>0?'neg':''}">${v!==0?fmtMoney(v):'—'}</td>`; });
        q.forEach((v,qi)=>{ html += `<td class="col-q ${v>0?'neg':''}" title="${escapeHtml(qTitle(qi))}">${v!==0?fmtMoney(v):'—'}</td>`; });
        html += `<td class="col-y ${total>0?'neg':''}" title="${escapeHtml(yearTitle)}">${total!==0?fmtMoney(total):'—'}</td></tr>`;
      } else {
        // Todas las filas llevan su signo (los gastos en negativo), y los
        // SUBTOTALES (margen, EBITDA, explotación, resultados) además su color.
        // Antes solo las filas de resultado llevaban el signo: un EBITDA de
        // −11.750 € se pintaba "11.750,00 €" en negro y se leía como beneficio.
        const colorea = r.isResult || r.highlight;
        const celda = v => v!==0 ? (v<0?'-':'')+fmtMoney(Math.abs(v)) : '—';
        const clase = v => colorea ? (v>=0?'pos':'neg') : '';
        if(isMes) r.vals.forEach(v=>{ html += `<td class="${clase(v)}">${celda(v)}</td>`; });
        q.forEach((v,qi)=>{ html += `<td class="col-q ${clase(v)}" title="${escapeHtml(qTitle(qi))}">${celda(v)}</td>`; });
        html += `<td class="col-y ${clase(total)}" title="${escapeHtml(yearTitle)}">${celda(total)}${yoyHtml}</td></tr>`;
      }
    });
    html += '</tbody>';
    document.getElementById('cdr-table').innerHTML = html;
    renderCdrGrafica();
    renderCdrReal();
    const comoT = document.getElementById('cdr-como-t'); if(comoT){ comoT.textContent = gl({es:'¿Cómo se calcula?', ca:'Com es calcula?', en:'How is it calculated?'}); const comoB = document.getElementById('cdr-como'); if(comoB) comoB.setAttribute('aria-label', comoT.textContent); }
    const prev = document.getElementById('cdr-prev'), next = document.getElementById('cdr-next');
    if(prev) prev.setAttribute('aria-label', gl({es:'Año anterior', ca:'Any anterior', en:'Previous year'}));
    if(next) next.setAttribute('aria-label', gl({es:'Año siguiente', ca:'Any següent', en:'Next year'}));
    renderDividendos();
    renderMonthComparison();
  }

  /* -- PUNTO DE EQUILIBRIO -- */
  function peScenarios(){ if(!config().scenarios) config().scenarios = []; return config().scenarios; }
  // Costes fijos del mes: personal + gastos fijos + las cuotas de préstamos e inversiones financiadas
  // (que son caja y hay que cubrir cada mes aunque no sean «gasto» en la Cuenta de Resultados).
  function peFijosDesglose(){
    const hoy = new Date();
    const personal = totalPersonalNeto(), gastos = totalGFNeto(), cuotas = capexCuotaMes(hoy.getMonth(), hoy.getFullYear());
    return {personal, gastos, cuotas, total: personal + gastos + cuotas};
  }
  function peLeer(){
    const n = id => parseFloat(document.getElementById(id).value) || 0;
    return {fij:n('pe-fijos'), tick:n('pe-ticket'), cub:n('pe-cubiertos'), dias:n('pe-dias'), fc:n('pe-fc'), otros:n('pe-otros')};
  }
  // Todas las cuentas del punto de equilibrio en una sola función pura: la usan el resultado, el gráfico,
  // las palancas («¿y si subo el ticket?») y la lista de escenarios, así nunca se contradicen.
  function peCalcular(p){
    const cvCub = p.tick * (p.fc + p.otros) / 100;
    const contrib = p.tick - cvCub;
    if(!(p.tick > 0) || !(p.dias > 0) || contrib <= 0) return {ok:false, contrib, cvCub};
    const cubNec = Math.ceil(p.fij / contrib - 1e-9);
    const benPct = distPctActual().ben / 100;
    const denom = contrib - benPct * p.tick;
    return {ok:true, cvCub, contrib, cubNec, cubDia: Math.ceil(cubNec / p.dias), ventasMin: cubNec * p.tick,
      resultado: p.cub * contrib - p.fij,
      margenSeg: p.cub > 0 ? (p.cub - cubNec) / p.cub * 100 : null,
      cubBen: denom > 0 ? Math.ceil(p.fij / denom - 1e-9) : null, benPct};
  }
  function renderPE(){
    const fd = peFijosDesglose();
    document.getElementById('pe-fijos').value = fd.total.toFixed(2);
    document.getElementById('pe-fijos-desglose').innerHTML = `${t('hr.lbl.personalNoVat')} <b>${fmtMoney(fd.personal)}</b> + ${t('hr.lbl.fixedNoVat')} <b>${fmtMoney(fd.gastos)}</b>${fd.cuotas > 0.004 ? ` + ${gl({es:'Cuotas de préstamos e inversiones', ca:'Quotes de préstecs i inversions', en:'Loan and investment payments'})} <b>${fmtMoney(fd.cuotas)}</b>` : ''}`;
    const tx = (id, o) => { const e = document.getElementById(id); if(e) e.textContent = gl(o); };
    tx('pe-otros-lbl', {es:'Otros costes variables (%)', ca:'Altres costos variables (%)', en:'Other variable costs (%)'});
    tx('pe-otros-hint', {es:'Comisión del datáfono, plataformas, envases…', ca:'Comissió del datàfon, plataformes, envasos…', en:'Card fees, delivery platforms, packaging…'});
    tx('pe-ticket-hint', {es:'sin IVA', ca:'sense IVA', en:'excl. VAT'});
    tx('pe-l7', {es:'Margen de seguridad', ca:'Marge de seguretat', en:'Safety margin'});
    tx('pe-l8', {es:'Resultado estimado del mes', ca:'Resultat estimat del mes', en:'Estimated result this month'});
    tx('pe-l9', {es:`Cubiertos para tu beneficio objetivo (${distPctActual().ben} %)`, ca:`Coberts per al teu benefici objectiu (${distPctActual().ben} %)`, en:`Covers for your profit target (${distPctActual().ben} %)`});
    tx('pe-t-graf', {es:'Ingresos y costes según los cubiertos', ca:'Ingressos i costos segons els coberts', en:'Revenue and costs by covers'});
    tx('pe-t-pal', {es:'¿Y si…?', ca:'I si…?', en:'What if…?'});
    tx('pe-n-pal', {es:'Lo que cambia moviendo UNA sola cosa, con tus números de hoy. Es donde más merece la pena empujar.', ca:'El que canvia movent UNA sola cosa, amb els teus números d\'avui. És on més val la pena empentar.', en:'What changes by moving ONE thing, with today\'s numbers. That is where pushing pays most.'});
    tx('pe-t-esc', {es:'Tus escenarios', ca:'Els teus escenaris', en:'Your scenarios'});
    document.getElementById('pe-ticket').value = config().ticketMedio || '';
    document.getElementById('pe-cubiertos').value = config().cubiertosActuales || '';
    document.getElementById('pe-dias').value = config().diasApertura || '';
    document.getElementById('pe-fc').value = foodCostObjPct();
    document.getElementById('pe-otros').value = config().peOtrosPct || '';
    // Food cost REAL del mes en curso, para compararlo con el objetivo sin ir a otra pantalla.
    const hoy = new Date(), fn = facturacionNetaMes(hoy.getMonth(), hoy.getFullYear());
    // Food cost = lo que gastas en PRODUCTO (materia prima, bebidas, café); no cuenta comisiones, envíos, limpieza ni packaging (decisión del dueño, 18/12): «Usarlo» fija el objetivo y
    // las comisiones ya van en «otros costes variables», así no se cuentan dos veces.
    const enProducto = v => ['MATERIA PRIMA', 'BEBIDAS', 'CAFÉ/INFUSIONES'].includes(v.categoria);
    const real = fn > 0 ? variablesMes(hoy.getMonth(), hoy.getFullYear()).filter(enProducto).reduce((s, v) => s + (parseFloat(v.importe) || 0), 0) / fn * 100 : null;
    document.getElementById('pe-fc-real').innerHTML = real == null ? '' : `${gl({es:'Tu food cost real este mes (compras ÷ ventas): ', ca:'El teu food cost real aquest mes (compres ÷ vendes): ', en:'Your actual food cost this month (purchases ÷ sales): '})}<b>${pct1(real)} %</b> <button type="button" class="btn btn-sm" onclick="GE.peUsarFoodCostReal(${Math.round(real)})">${gl({es:'Usarlo', ca:'Fer-lo servir', en:'Use it'})}</button>`;
    calcPE();
  }
  function peFoodCostCambia(){
    // El food cost es EL MISMO número que el reparto de Tesorería: se sincroniza al terminar de editar (no a cada tecla,
    // que reajustaba el resto del reparto con cada cifra a medio escribir).
    const v = parseFloat(document.getElementById('pe-fc').value);
    if(!isNaN(v)) setFoodCostObjPct(v);
    document.getElementById('pe-fc').value = foodCostObjPct();
    saveDB(); calcPE();
  }
  function peUsarFoodCostReal(v){ document.getElementById('pe-fc').value = v; peFoodCostCambia(); }
  function resetPEOutputs(msg){
    ['pe-r1','pe-r2','pe-r4','pe-r5','pe-r6','pe-r7','pe-r8','pe-r9'].forEach(id=>{ const el=document.getElementById(id); if(el) el.textContent='—'; });
    const r3 = document.getElementById('pe-r3'); if(r3) r3.textContent = msg || '—';
    const estadoEl = document.getElementById('pe-estado');
    if(estadoEl){ estadoEl.innerHTML = ''; estadoEl.className = 'pe-estado'; }
    ['pe-gauge','pe-chart','pe-levers'].forEach(id => { const el = document.getElementById(id); if(el) el.innerHTML = ''; });
    const aviso = document.getElementById('pe-vacio');
    if(aviso) aviso.innerHTML = msg ? '' : `<p class="te-nota"><i class="ti ti-info-circle"></i> ${gl({es:'Pon tu ticket medio y los días que abres, o pulsa «Usar datos del último mes»: con eso se calcula todo.', ca:'Posa el teu tiquet mitjà i els dies que obres, o prem «Fer servir dades de l\'últim mes»: amb això es calcula tot.', en:'Enter your average ticket and the days you open, or press «Use last month\'s data»: everything is calculated from that.'})}</p>`;
    renderPEEscenarios();
  }
  function calcPE(){
    const p = peLeer();
    if(!p.fc) p.fc = 35;
    Object.assign(config(), {ticketMedio:p.tick, cubiertosActuales:p.cub, diasApertura:p.dias, peOtrosPct:p.otros});
    saveDB();
    const aviso = document.getElementById('pe-vacio'); if(aviso) aviso.innerHTML = '';
    if(!p.tick || !p.dias){ resetPEOutputs(); return; }
    const r = peCalcular(p);
    if(!r.ok){ resetPEOutputs(t('hr.pe.notCalculable')); return; }
    const set = (id, txt) => { document.getElementById(id).textContent = txt; };
    set('pe-r1', fmtMoney(r.cvCub) + t('hr.pe.perCover'));
    set('pe-r2', fmtMoney(r.contrib) + t('hr.pe.perCover'));
    set('pe-r3', t('hr.pe.coversPerMonth').replace('${n}', r.cubNec));
    set('pe-r4', t('hr.pe.coversPerDay').replace('${n}', r.cubDia));
    set('pe-r5', fmtMoney(r.ventasMin));
    const diff = p.cub - r.cubNec;
    set('pe-r6', (diff>=0?'+':'') + diff + t('hr.pe.coversSuffix'));
    // Margen de seguridad: cuánto pueden bajar las ventas antes de entrar en pérdidas.
    set('pe-r7', r.margenSeg == null ? '—' : pct1(r.margenSeg) + ' %');
    set('pe-r8', (r.resultado >= 0 ? '+' : '−') + fmtMoney(Math.abs(r.resultado)));
    set('pe-r9', r.cubBen == null ? gl({es:'No alcanzable con este ticket', ca:'No assolible amb aquest tiquet', en:'Not reachable at this ticket'}) : t('hr.pe.coversPerMonth').replace('${n}', r.cubBen));
    document.getElementById('pe-r8').className = 'pe-val te-valor ' + (r.resultado >= 0 ? 'is-ok' : 'is-ko');
    document.getElementById('pe-r7').className = 'pe-val te-valor ' + (r.margenSeg != null && r.margenSeg >= 0 ? 'is-ok' : 'is-ko');
    const estadoEl = document.getElementById('pe-estado');
    const arriba = diff >= 0;
    estadoEl.className = 'pe-estado ' + (arriba ? 'is-ok' : 'is-ko');
    estadoEl.innerHTML = `<i class="ti ${arriba ? 'ti-check' : 'ti-x'}"></i> ${(arriba ? t('hr.pe.aboveBreakevenLong') : t('hr.pe.belowBreakevenLong')).replace(/^[^\p{L}]+/u, '')}`;
    peGauge(p.cub, r.cubNec);
    peChart(p, r);
    peLevers(p, r);
    renderPEEscenarios();
  }
  // Cobertura: la barra llega al 100 % justo en el punto de equilibrio.
  function peGauge(cub, cubNec){
    const el = document.getElementById('pe-gauge'); if(!el) return;
    const cob = cubNec > 0 ? cub / cubNec * 100 : (cub > 0 ? 100 : 0);
    const ok = cub >= cubNec;
    el.innerHTML = `
      <div class="pe-cob"><span>${gl({es:'Cobertura del equilibrio', ca:'Cobertura de l\'equilibri', en:'Break-even coverage'})}</span><b class="${ok ? 'is-ok' : 'is-ko'}">${Math.round(cob)} %</b></div>
      <div class="pe-cob-bar"><i class="${ok ? 'is-ok' : 'is-ko'}" style="width:${(cob / Math.max(cob, 100) * 100).toFixed(1)}%"></i><em style="left:${(100 / Math.max(cob, 100) * 100).toFixed(1)}%" aria-hidden="true"></em></div>
      <p class="pe-cob-t">${t('hr.pe.currentCovers').replace('${n}', cub)} · ${t('hr.pe.breakevenGauge').replace('${n}', cubNec)}</p>`;
  }
  // Gráfico clásico del equilibrio: ingresos frente a costes según los cubiertos; donde se cruzan, el punto.
  // El dibujo se estira (SVG); los textos van en HTML encima para que no se deformen.
  function peChart(p, r){
    const el = document.getElementById('pe-chart'); if(!el) return;
    const xmax = Math.max(r.cubNec * 1.6, p.cub * 1.15, (r.cubBen || 0) * 1.1, 10);
    const ymax = p.tick * xmax;
    const X = v => v / xmax * 100, Y = v => 100 - Math.min(v, ymax) / ymax * 100;
    const ing = v => v * p.tick, cos = v => p.fij + v * r.cvCub;
    const perdida = `0,${Y(0)} 0,${Y(p.fij)} ${X(r.cubNec)},${Y(ing(r.cubNec))}`;
    const ganancia = `${X(r.cubNec)},${Y(ing(r.cubNec))} 100,${Y(ing(xmax))} 100,${Y(cos(xmax))}`;
    const xe = X(r.cubNec), ye = Y(ing(r.cubNec)), xh = p.cub > 0 ? X(p.cub) : null;
    el.innerHTML = `<div class="pe-graf" role="img" aria-label="${escapeHtml(gl({es:'Ingresos y costes según los cubiertos', ca:'Ingressos i costos segons els coberts', en:'Revenue and costs by covers'}))}">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polygon points="${perdida}" class="pe-perd"/><polygon points="${ganancia}" class="pe-gan"/>
        <line x1="0" y1="${Y(p.fij)}" x2="100" y2="${Y(p.fij)}" class="pe-fijos-l" vector-effect="non-scaling-stroke"/>
        <line x1="0" y1="${Y(0)}" x2="100" y2="${Y(ing(xmax))}" class="pe-ing-l" vector-effect="non-scaling-stroke"/>
        <line x1="0" y1="${Y(p.fij)}" x2="100" y2="${Y(cos(xmax))}" class="pe-cos-l" vector-effect="non-scaling-stroke"/>
        ${xh != null ? `<line x1="${xh}" y1="0" x2="${xh}" y2="100" class="pe-hoy-l" vector-effect="non-scaling-stroke"/>` : ''}
      </svg>
      <span class="pe-pto" style="left:${xe}%;top:${ye}%"></span>
      <span class="pe-etq pe-e-eq" style="left:clamp(8%,${xe}%,86%);top:calc(${ye}% - 34px)">${gl({es:'Equilibrio', ca:'Equilibri', en:'Break-even'})} · ${r.cubNec}</span>
      ${xh != null ? `<span class="pe-etq pe-e-hoy" style="left:clamp(6%,${xh}%,92%)">${gl({es:'Hoy', ca:'Avui', en:'Now'})} · ${p.cub}</span>` : ''}
      <span class="pe-etq pe-e-fij" style="top:calc(${Y(p.fij)}% - 22px)">${t('label.fixedCosts')} · ${fmtMoney(p.fij)}</span>
      <span class="pe-etq pe-e-y0">0 €</span><span class="pe-etq pe-e-ymax">${Math.round(ymax).toLocaleString(localeActual())} €</span>
      <span class="pe-etq pe-e-x0">0</span><span class="pe-etq pe-e-xmax">${Math.ceil(xmax)} ${gl({es:'cubiertos', ca:'coberts', en:'covers'})}</span>
    </div>
    <ul class="te-leyenda pe-leyenda"><li><i style="background:var(--olive)"></i>${gl({es:'Ingresos', ca:'Ingressos', en:'Revenue'})}</li><li><i style="background:var(--ink)"></i>${gl({es:'Costes (fijos + variables)', ca:'Costos (fixos + variables)', en:'Costs (fixed + variable)'})}</li><li><i style="background:#E9C9C0"></i>${gl({es:'Pérdidas', ca:'Pèrdues', en:'Losses'})}</li><li><i style="background:#CFE0CC"></i>${gl({es:'Beneficio', ca:'Benefici', en:'Profit'})}</li></ul>`;
  }
  // «¿Y si…?»: lo que cambia si se mueve UNA palanca. Es la parte accionable: dónde merece la pena empujar.
  function peLevers(p, r){
    const el = document.getElementById('pe-levers'); if(!el) return;
    const palancas = [
      {ic:'ti-receipt', txt:gl({es:'Subir el ticket 1 €', ca:'Pujar el tiquet 1 €', en:'Raise the ticket by 1 €'}), p2:{...p, tick:p.tick + 1}},
      ...(p.fc >= 2 ? [{ic:'ti-chef-hat', txt:gl({es:'Bajar el food cost 2 puntos', ca:'Baixar el food cost 2 punts', en:'Cut food cost by 2 points'}), p2:{...p, fc:p.fc - 2}}] : []),
      {ic:'ti-building-store', txt:gl({es:'Recortar gastos fijos un 10 %', ca:'Retallar despeses fixes un 10 %', en:'Cut fixed costs by 10 %'}), p2:{...p, fij:p.fij * 0.9}},
      {ic:'ti-users', txt:gl({es:'Un 10 % más de cubiertos', ca:'Un 10 % més de coberts', en:'10 % more covers'}), p2:{...p, cub:p.cub * 1.1}}
    ];
    el.innerHTML = palancas.map(x => {
      const r2 = peCalcular(x.p2); if(!r2.ok) return '';
      const dCub = r2.cubNec - r.cubNec, dRes = r2.resultado - r.resultado;
      const mejora = dRes > 0.005 || dCub < 0;
      return `<div class="pe-pal"><i class="ti ${x.ic}" aria-hidden="true"></i><b>${x.txt}</b>
        <span>${dCub === 0 ? gl({es:'Mismo equilibrio', ca:'Mateix equilibri', en:'Same break-even'}) : `${dCub > 0 ? '+' : '−'}${Math.abs(dCub)} ${gl({es:'cubiertos para cubrir gastos', ca:'coberts per cobrir despeses', en:'covers to break even'})}`}</span>
        <em class="${mejora ? 'is-ok' : ''}">${dRes >= 0 ? '+' : '−'}${fmtMoney(Math.abs(dRes))} ${gl({es:'al mes', ca:'al mes', en:'a month'})}</em></div>`;
    }).join('');
  }
  // Los escenarios guardados, comparados entre sí con los costes fijos de hoy.
  function renderPEEscenarios(){
    const box = document.getElementById('pe-escenarios'); if(!box) return;
    const lista = peScenarios();
    const fij = parseFloat(document.getElementById('pe-fijos').value) || 0;
    box.innerHTML = lista.length ? lista.map(sc => {
      const r = peCalcular({fij, tick:sc.ticketMedio, cub:sc.cubiertosActuales, dias:sc.diasApertura, fc:sc.foodCostObj, otros:sc.otrosPct || 0});
      return `<div class="pe-esc">
        <div class="pe-esc-n"><b>${escapeHtml(sc.name)}</b><small>${t('label.avgTicketPerCover')}: ${fmtMoney(sc.ticketMedio)} · ${sc.diasApertura} ${gl({es:'días', ca:'dies', en:'days'})} · ${t('label.targetFoodCost').replace(/\s*\(.*$/, '')} ${sc.foodCostObj} %</small></div>
        <div class="pe-esc-v">${r.ok ? `<b>${r.cubNec}</b><small>${gl({es:'cubiertos/mes', ca:'coberts/mes', en:'covers/mo'})}</small>` : '—'}</div>
        <div class="pe-esc-v">${r.ok ? `<b>${fmtMoney(r.ventasMin)}</b><small>${gl({es:'ventas mínimas', ca:'vendes mínimes', en:'minimum sales'})}</small>` : ''}</div>
        <button type="button" class="btn btn-sm" onclick="GE.peLoadScenario('${escapeJsAttr(sc.name)}')">${gl({es:'Cargar', ca:'Carregar', en:'Load'})}</button>
        ${ggMenuAcciones([{icono:'ti-trash', texto:t('hr.pe.deleteScenarioBtn'), fn:`GE.peDeleteScenario(${JSON.stringify(sc.name)})`, peligro:true}])}
      </div>`;
    }).join('') : `<p class="te-nota">${gl({es:'Guarda un escenario («¿y si abro 6 días?», «¿y si subo precios?») y aquí los verás comparados.', ca:'Desa un escenari («i si obro 6 dies?», «i si pujo preus?») i aquí els veuràs comparats.', en:'Save a scenario («what if I open 6 days?», «what if I raise prices?») and you will see them compared here.'})}</p>`;
  }
  // Autorrelleno de ticket medio, cubiertos/mes y días abiertos a partir de las ventas reales de los
  // últimos 30 días (mismo criterio que el Panel principal). Un solo click, no forzado:
  // el usuario puede seguir ajustando los valores a mano después.
  function peUseRealData(){
    const today = new Date();
    const start = dateStr(new Date(today.getTime() - 29*86400000));
    const end = todayStr();
    const sales = activeSales().filter(s=>s.date>=start && s.date<=end);
    if(!sales.length){ showToast(t('hr.pe.noRecentSalesData')); return; }
    // El ticket medio del Punto de Equilibrio se compara contra un food cost
    // objetivo definido SIN IVA (mismo criterio que en el resto de la app:
    // renderVariables usa tvNeto/facNeta). Si aquí se metiera el ticket CON
    // IVA (sale.total), el margen de contribución salía inflado y el punto
    // de equilibrio necesario, infravalorado — un negocio por debajo del
    // equilibrio real podía ver el semáforo en verde.
    const fallbackRate = ivaVentasPct();
    const totalNeto = sales.reduce((s,x)=>{
      const descPct = parseFloat(x.descuentoPct)||0;
      const netoVenta = (x.items||[]).reduce((sl,line)=>{
        const grossLine = (parseFloat(line.price)||0) * (parseFloat(line.qty)||0) * (1 - descPct/100);
        const rate = line.ivaPct != null ? parseFloat(line.ivaPct) : ivaVentasPct(line);
        return sl + grossLine/(1+rate/100);
      }, 0);
      return s + netoVenta;
    }, 0);
    // «Cubierto» = una persona sentada a la mesa: se cuentan los comensales de cada venta (pax) y, si no
    // se anotaron (barra, para llevar), una venta es un cubierto. Con 30 días: cubiertos y días abiertos
    // son los de ese periodo, no los de un mes tipo.
    const cubiertos = sales.reduce((s,x) => s + ((parseInt(x.pax) > 0) ? parseInt(x.pax) : 1), 0);
    const avgTicket = totalNeto/cubiertos;
    document.getElementById('pe-ticket').value = avgTicket.toFixed(2);
    document.getElementById('pe-cubiertos').value = cubiertos;
    document.getElementById('pe-dias').value = new Set(sales.map(x => x.date)).size;
    calcPE();
    showToast(t('hr.pe.realDataApplied'));
  }
  async function peSaveScenario(){
    const name = (await promptText(t('hr.pe.scenarioNamePrompt'), '')||'').trim();
    if(!name) return;
    const data = {
      name,
      ticketMedio: parseFloat(document.getElementById('pe-ticket').value)||0,
      cubiertosActuales: parseFloat(document.getElementById('pe-cubiertos').value)||0,
      diasApertura: parseFloat(document.getElementById('pe-dias').value)||0,
      foodCostObj: parseFloat(document.getElementById('pe-fc').value)||35,
      otrosPct: parseFloat(document.getElementById('pe-otros').value)||0
    };
    const scenarios = peScenarios();
    const existing = scenarios.find(s=>s.name===name);
    if(existing) Object.assign(existing, data); else scenarios.push(data);
    saveDB();
    renderPEEscenarios();
    showToast(t('msg.scenarioSaved'));
  }
  function peLoadScenario(name){
    if(!name) return;
    const sc = peScenarios().find(s=>s.name===name);
    if(!sc) return;
    document.getElementById('pe-ticket').value = sc.ticketMedio;
    document.getElementById('pe-cubiertos').value = sc.cubiertosActuales;
    document.getElementById('pe-dias').value = sc.diasApertura;
    document.getElementById('pe-fc').value = sc.foodCostObj;
    document.getElementById('pe-otros').value = sc.otrosPct || '';
    peFoodCostCambia();
  }
  async function peDeleteScenario(name){
    if(!name) return;
    if(!(await confirmModal(t('msg.confirmDeleteGeneric')))) return;
    ge().config.scenarios = peScenarios().filter(s=>s.name!==name);
    saveDB();
    renderPEEscenarios();
  }

  /* ============================================================
     BENEFICIO Y CAJA (encargo maestro, fase 8)
     ============================================================
     «¿Cuánto gano de verdad y cuánto dinero tengo disponible?» son dos preguntas distintas. Aquí se construye el PUENTE
     entre ellas con las cifras ya auditadas de la Cuenta de Resultados (no se recalcula nada aparte): del resultado neto
     al dinero que, según tus registros, ha entrado y salido. Es una ESTIMACIÓN: la app no ve tu banco (solo el saldo que
     tú le escribas) ni sabe qué facturas están aún sin pagar; el extracto manda, y la Conciliación bancaria lo compara.
     Lo que NO incluye (y lo dice en pantalla): vales regalo y señales de reservas, nóminas o facturas de proveedor aún sin
     pagar, y los pagos de la Seguridad Social del trabajador. */
  let bcYear = new Date().getFullYear(), bcMes = null, bcTab = 'beneficio';
  function bcMesDatos(m, y){
    const neto = resultadoMes(m, y), imp = impuestoMes(m, y), rai = resultadoAntesImpMes(m, y);
    const amort = geAmortizacionMes(y, m), varExist = geVariacionExistenciasMes(y, m);
    const iva = ivaLiquidarMes(m, y);
    const ret = geModelo111ForMonth(y, m) + geRetencionForMonth(y, m, '115') + retDividendosMes(m, y);
    const principal = geDevolucionPrestamosMes(y, m);
    const mesStr = `${y}-${String(m+1).padStart(2,'0')}`;
    let invPagada = 0, invPendiente = 0, prestamos = 0;
    capex().filter(c => (c.fecha||'').startsWith(mesStr)).forEach(c => {
      const base = parseFloat(c.importe)||0;
      // Una inversión FINANCIADA se paga al proveedor con el dinero del préstamo en el momento de comprarla (su «estado de pago» habla
      // de si el préstamo está liquidado); una al contado sin pagar aún no ha sacado dinero de caja.
      if(c.financiado || c.estadoPago === 'PAGADO') invPagada += base; else invPendiente += base;
      if(c.financiado) prestamos += capexImporteFinanciado(c);
    });
    // Lo que el usuario ha marcado como PAGADO a Hacienda ese mes (fecha de pago), con el importe real si lo puso.
    let pagosHacienda = 0;
    Object.entries(fiscalObligaciones()).forEach(([k, o]) => { if(o.pagado && o.pagado.startsWith(mesStr)) pagosHacienda += (o.real != null ? o.real : (o.estimado||0)); });
    const caja = neto + imp + amort + varExist + iva + ret - principal - invPagada + prestamos - pagosHacienda;
    return {m, y, neto, imp, rai, amort, varExist, iva, ret, principal, invPagada, invPendiente, prestamos, pagosHacienda, caja, hayDatos: geMesConActividad(y, m)};
  }
  function bcAgregar(meses){
    const z = {neto:0, imp:0, rai:0, amort:0, varExist:0, iva:0, ret:0, principal:0, invPagada:0, invPendiente:0, prestamos:0, pagosHacienda:0, caja:0};
    meses.forEach(d => Object.keys(z).forEach(k => z[k] += d[k]));
    return z;
  }
  // Modelos pendientes de pagar que importan HOY: los del trimestre en curso y, mientras su plazo siga por delante, los del
  // anterior (en enero el 4T vence el 20/30 y es lo primero que sale de la cuenta; mirar solo el trimestre en curso lo olvidaba).
  function obligacionesPendientes(hoy){
    hoy = hoy || new Date();
    const q = Math.floor(hoy.getMonth() / 3), y = hoy.getFullYear();
    const venceDe = f => { const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(f.vence || ''); return m ? new Date(+m[3], +m[2]-1, +m[1], 23, 59) : null; };
    const actual = fiscalPrevision(y, q).filas.filter(f => f.estado !== 'pagado' && f.importe > 0);
    const py = q === 0 ? y - 1 : y, pq = q === 0 ? 3 : q - 1;
    const previo = fiscalPrevision(py, pq).filas.filter(f => { const d = venceDe(f); return f.estado !== 'pagado' && f.importe > 0 && d && d >= hoy; });
    // A4-H2: el 202 se paga cada vez en una fecha concreta (20/04, 20/10, 20/12), no «el trimestre»: se saca de la lista general y se coloca pago a pago
    // (los que aún no han pasado). Octubre y diciembre son dos pagos iguales (el importe de la fila los suma).
    const lista = previo.concat(actual).filter(f => f.modelo !== '202').map(f => ({...f, fecha: venceDe(f)}));
    [[y, 1], [y, 3], [y + 1, 1]].forEach(([yy, qq]) => {
      const f2 = fiscalPrevision(yy, qq).filas.find(f => f.modelo === '202');
      if(!f2 || f2.estado === 'pagado' || !(f2.importe > 0)) return;
      fiscal202Pagos(qq, yy).forEach(pg => {
        const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(pg.dia), d = new Date(+m[3], +m[2]-1, +m[1], 23, 59);
        const mi = /(\d{2})\/(\d{2})\/(\d{4})/.exec(pg.ini), ini = new Date(+mi[3], +mi[2]-1, +mi[1]);
        if(d >= hoy && ini <= new Date(hoy.getTime() + 90 * 864e5)) lista.push({...f2, importe: f2.importe / pg.partes, vence: pg.dia, fecha: d, dias: fiscalDiasHasta(pg.dia)});
      });
    });
    const anual = liquidacionAnualPendiente(hoy);
    if(anual) lista.push(anual);
    return lista;
  }
  // La LIQUIDACIÓN ANUAL del ejercicio anterior: Impuesto de Sociedades (modelo 200, hasta el 25/07) o Renta (modelo 100, hasta el 30/06).
  // Es el pago grande del año y el único que la previsión no veía: se estima como el impuesto del ejercicio cerrado menos lo ya pagado
  // a cuenta (202 / 130 / 131) y solo cuenta mientras su plazo siga por delante. Es una ESTIMACIÓN: no descuenta retenciones soportadas
  // ni deducciones que solo conoce el gestor; si sale a devolver, no resta nada. El motor fiscal da el impuesto; aquí solo se coloca en el tiempo.
  function liquidacionAnualPendiente(hoy){
    try{
      const p = fiscalPerfil(); if(!p.forma && !p.modulos) return null;
      const y = hoy.getFullYear(), ej = y - 1, sociedad = p.forma === 'sociedad' || p.forma === 'cooperativa';
      const modelo = sociedad ? '200' : '100';
      const fecha = sociedad ? new Date(y, 6, 25, 23, 59) : new Date(y, 5, 30, 23, 59);
      if(fecha < hoy) return null;
      const marca = fiscalObligaciones()[fiscalClave(ej, 3, modelo)]; if(marca && marca.pagado) return null;
      const T = fiscalTrazaAnual(ej); if(!T || !T.mesesConDatos) return null;
      let aCuenta = 0;
      for(let q = 0; q < 4; q++) fiscalPrevision(ej, q).filas.forEach(f => { if(f.modelo === '202' || f.modelo === '130' || f.modelo === '131') aCuenta += f.importe || 0; });
      const neto = T.impuestoAnual - aCuenta;
      if(!(neto > 0.5)) return null;
      const dd = n => String(n).padStart(2, '0');
      return {key: fiscalClave(ej, 3, modelo), modelo, concepto: gl(sociedad ? {es:'Impuesto de Sociedades del año anterior (liquidación)', ca:'Impost de Societats de l\'any anterior (liquidació)', en:'Last year\'s corporate tax (settlement)'} : {es:'Renta del año anterior (liquidación)', ca:'Renda de l\'any anterior (liquidació)', en:'Last year\'s income tax (settlement)'}),
        periodo: 'Anual ' + ej, importe: Math.round(neto * 100) / 100, estado: 'estimado', vence: dd(fecha.getDate()) + '/' + dd(fecha.getMonth() + 1) + '/' + fecha.getFullYear(), fecha, anual: true, impuestoAnual: T.impuestoAnual, aCuenta};
    }catch(e){ return null; }
  }
  // Previsión de caja a 30/60/90 días. Dos cosas por separado: lo CONFIRMADO (modelos y pagos periódicos con fecha) y lo ESTIMADO
  // (ritmo medio de caja de los últimos 3 meses con actividad). ⚠️ Los gastos fijos NO mensuales se reparten mes a mes en el
  // resultado (y por tanto en el ritmo) y además se restan enteros el día que vencen: sin devolver su parte al ritmo se descontaban
  // dos veces (un seguro anual de 1.200 € restaba 100 € de más cada mes de la previsión).
  function bcPrevisionCaja(saldoImp, hoy){
    hoy = hoy || new Date();
    const hist = []; for(let i = 1; i <= 3; i++){ const d = new Date(hoy.getFullYear(), hoy.getMonth() - i, 1); if(geMesConActividad(d.getFullYear(), d.getMonth())) hist.push(bcMesDatos(d.getMonth(), d.getFullYear())); }
    if(!hist.length) return null;
    const periodicos = fijos().filter(g => (parseInt(g.periodicidadMeses)||1) > 1);
    const devolver = periodicos.reduce((a, g) => a + gfMonthlyImporte(g), 0);
    const ritmoBruto = hist.reduce((a, d) => a + d.caja, 0) / hist.length;
    const ritmo = ritmoBruto + devolver;
    const pend = obligacionesPendientes(hoy);
    // GG-122: recibos domiciliados de proveedores aún por cargar, por su FECHA DE CARGO. Solo informativo: los gastos de proveedor ya van
    // dentro del ritmo medio de caja (estimado), así que sumarlos a «Confirmado» los descontaría dos veces y rompería las cuentas.
    const hoyStr = dateStr(hoy);
    const recibos = variables().filter(v => v && !v.anulado && v.formaPago === 'domiciliado' && !v.pagada && v.fechaPago && v.fechaPago >= hoyStr)
      .map(v => ({fecha: v.fechaPago, importe: (parseFloat(v.importe)||0) * (1 + ivaDeGastoVariable(v)/100), proveedor: v.proveedor || ''}));
    const filas = [30, 60, 90].map(n => {
      const lim = new Date(hoy.getTime() + n * 864e5);
      let conf = 0;
      pend.forEach(f => { if(f.fecha && f.fecha <= lim) conf += f.importe; });
      periodicos.forEach(g => { const nx = gfNextDueDate(g, hoy.getFullYear(), hoy.getMonth()); if(!nx) return; const d = new Date(nx.date + 'T12:00:00'); if(d <= lim && d >= hoy) conf += (parseFloat(g.importe)||0) * (1 + (parseFloat(g.iva)||0)/100); });
      const estim = ritmo * n / 30;
      const limStr = dateStr(lim);
      const rc = recibos.filter(r => r.fecha <= limStr);
      return {n, conf, estim, variacion: estim - conf, total: saldoImp == null ? null : saldoImp - conf + estim, recibos: rc.reduce((a, r) => a + r.importe, 0), recibosN: rc.length};
    });
    return {filas, ritmo, ritmoBruto, devolver, meses: hist.length, recibos};
  }
  function bcPeriodo(a, m){ bcYear = a; bcMes = m; renderBC(); }
  function setBcTab(k){ bcTab = k; renderBC(); }
  function bcGuardarSaldo(){
    const raw = document.getElementById('bc-saldo-in').value;
    if(raw === ''){ delete ge().saldoBanco; }
    else ge().saldoBanco = {importe: parseFloat(raw) || 0, fecha: todayStr()};
    saveDB(); renderBC();
  }
  function renderBC(){
    const L = o => gl(o), hoy = new Date();
    const ultimo = bcYear === hoy.getFullYear() ? hoy.getMonth() : (bcYear > hoy.getFullYear() ? -1 : 11);
    const datosMeses = {}; for(let m = 0; m <= 11; m++) if(geMesConActividad(bcYear, m)) datosMeses[`${bcYear}-${String(m+1).padStart(2,'0')}`] = 1;
    document.getElementById('bc-periodo').innerHTML = ggPeriodoHtml({anio: bcYear, mes: bcMes, cb: 'geBcCb', datos: datosMeses, anual: true});
    const todos = []; for(let m = 0; m <= ultimo; m++) todos.push(bcMesDatos(m, bcYear));
    const sel = bcMes == null ? todos : todos.filter(d => d.m === bcMes);
    const P = bcAgregar(sel), fm = v => (v < 0 ? '−' : '') + fmtMoney(Math.abs(v)), sg = v => (v >= 0 ? '+' : '−') + fmtMoney(Math.abs(v));
    const periodoTxt = bcMes == null ? String(bcYear) : `${getMeses()[bcMes]} ${bcYear}`;
    const bien = v => v >= -0.005;
    // 1) Las tres cifras que importan
    const est = (v, sinDatos) => sinDatos ? '' : (bien(v) ? 'is-ok' : 'is-ko');
    const sinDatos = !sel.length || sel.every(d => !d.hayDatos);
    document.getElementById('bc-kpis').innerHTML = `
      <div class="ge-kpi"><div class="lbl">${L({es:'Lo que has ganado', ca:'El que has guanyat', en:'What you earned'})}</div><div class="te-valor ${est(P.neto, sinDatos)}">${sinDatos ? '—' : `<span class="bc-num">${fm(P.neto)}</span>`} ${sinDatos ? '' : `<i class="ti ${bien(P.neto) ? 'ti-check' : 'ti-x'}"></i>`}</div><div class="sub">${L({es:'Resultado neto (después de impuestos)', ca:'Resultat net (després d\'impostos)', en:'Net result (after tax)'})} · ${periodoTxt}</div></div>
      <div class="ge-kpi"><div class="lbl">${L({es:'Lo que ha entrado en caja (estim.)', ca:'El que ha entrat a caixa (estim.)', en:'Cash in the till (est.)'})}</div><div class="te-valor ${est(P.caja, sinDatos)}">${sinDatos ? '—' : `<span class="bc-num">${fm(P.caja)}</span>`} ${sinDatos ? '' : `<i class="ti ${bien(P.caja) ? 'ti-check' : 'ti-x'}"></i>`}</div><div class="sub">${L({es:'Dinero que se ha movido de verdad', ca:'Diners que s\'han mogut de debò', en:'Money that really moved'})}</div></div>
      <div class="ge-kpi"><div class="lbl">${L({es:'Diferencia', ca:'Diferència', en:'Difference'})}</div><div class="te-valor">${sinDatos ? '—' : `<span class="bc-num">${sg(P.caja - P.neto)}</span>`}</div><div class="sub">${L({es:'Por qué no coinciden: abajo', ca:'Per què no coincideixen: a sota', en:'Why they differ: below'})}</div></div>`;
    // 2) El puente: del beneficio a la caja
    const linea = (txt, v, ayuda, tipo) => v === 0 && tipo !== 'base' ? '' : `<div class="bc-lin${tipo === 'base' ? ' is-base' : ''}${tipo === 'total' ? ' is-total' : ''}"><span>${txt}${ayuda ? `<small>${ayuda}</small>` : ''}</span><b class="${tipo === 'total' ? (bien(v) ? 'is-ok' : 'is-ko') : ''}">${tipo === 'base' || tipo === 'total' ? fm(v) : sg(v)}</b></div>`;
    document.getElementById('bc-puente').innerHTML = `<div class="ge-sec-head"><h4><i class="ti ti-arrows-exchange"></i> ${L({es:'Del beneficio al dinero', ca:'Del benefici als diners', en:'From profit to cash'})}</h4></div>
      ${sinDatos ? `<div class="empty gf-vacio"><i class="ti ti-chart-line"></i><span>${L({es:'Todavía no hay datos en este periodo.', ca:'Encara no hi ha dades en aquest període.', en:'No data in this period yet.'})}</span></div>` : `
      ${linea(L({es:'Lo que has ganado (resultado neto)', ca:'El que has guanyat (resultat net)', en:'What you earned (net result)'}), P.neto, '', 'base')}
      ${linea(L({es:'Impuesto sobre beneficios provisionado', ca:'Impost sobre beneficis provisionat', en:'Profit tax provisioned'}), P.imp, L({es:'Se ha restado como gasto, pero aún no ha salido del banco: sale con los pagos a cuenta y la declaración.', ca:'S\'ha restat com a despesa, però encara no ha sortit del banc: surt amb els pagaments a compte i la declaració.', en:'Deducted as an expense but not yet paid out: it leaves with instalments and the annual return.'}))}
      ${linea(L({es:'Amortización', ca:'Amortització', en:'Depreciation'}), P.amort, L({es:'Es gasto contable de lo que compraste para durar, pero no sale dinero este mes.', ca:'És despesa comptable del que vas comprar per durar, però no surt diners aquest mes.', en:'An accounting cost of what you bought to last; no money leaves this month.'}))}
      ${linea(L({es:'Variación del almacén', ca:'Variació del magatzem', en:'Stock change'}), P.varExist, L({es:'Si el almacén ha crecido, has pagado más de lo que has gastado.', ca:'Si el magatzem ha crescut, has pagat més del que has gastat.', en:'If stock grew, you paid more than you consumed.'}))}
      ${linea(L({es:'IVA cobrado menos IVA pagado', ca:'IVA cobrat menys IVA pagat', en:'VAT collected minus VAT paid'}), P.iva, L({es:'Lo has cobrado a tus clientes, pero es de Hacienda: no es ganancia (se paga con el 303).', ca:'L\'has cobrat als teus clients, però és d\'Hisenda: no és guany (es paga amb el 303).', en:'Collected from customers but owed to the tax office: not profit (paid with form 303).'}))}
      ${linea(L({es:'Retenciones practicadas', ca:'Retencions practicades', en:'Withholdings made'}), P.ret, L({es:'IRPF que has retenido a empleados y alquiler: está en tu caja pero hay que ingresarlo (111, 115).', ca:'IRPF que has retingut a empleats i lloguer: és a la teva caixa però cal ingressar-lo (111, 115).', en:'Income tax withheld from staff and rent: it sits in your cash but must be paid in (111, 115).'}))}
      ${linea(L({es:'Devolución de préstamos', ca:'Devolució de préstecs', en:'Loan repayments'}), -P.principal, L({es:'La parte de cada cuota que devuelve el préstamo: sale dinero, pero no es gasto.', ca:'La part de cada quota que retorna el préstec: surt diners, però no és despesa.', en:'The part of each payment that repays the loan: money leaves but it is not an expense.'}))}
      ${linea(L({es:'Inversiones pagadas', ca:'Inversions pagades', en:'Investments paid'}), -P.invPagada, L({es:'Lo que has pagado por cosas duraderas: sale entero ahora, pero se carga a gasto poco a poco.', ca:'El que has pagat per coses duradores: surt sencer ara, però es carrega a despesa a poc a poc.', en:'What you paid for durable items: leaves in full now but is expensed gradually.'}))}
      ${linea(L({es:'Préstamos recibidos', ca:'Préstecs rebuts', en:'Loans received'}), P.prestamos, L({es:'Entra dinero del banco, pero NO es un ingreso: hay que devolverlo.', ca:'Entra diners del banc, però NO és un ingrés: cal tornar-lo.', en:'Money from the bank comes in, but it is NOT income: it must be repaid.'}))}
      ${linea(L({es:'Pagos a Hacienda que has registrado', ca:'Pagaments a Hisenda que has registrat', en:'Tax payments you recorded'}), -P.pagosHacienda, L({es:'Los modelos que has marcado como pagados en Tesorería.', ca:'Els models que has marcat com a pagats a Tresoreria.', en:'Forms you marked as paid in Cash.'}))}
      ${linea(L({es:'Dinero que ha entrado en caja (estimación)', ca:'Diners que han entrat a caixa (estimació)', en:'Cash in (estimate)'}), P.caja, '', 'total')}
      ${P.invPendiente > 0.005 ? `<p class="te-nota"><i class="ti ti-clock"></i> ${L({es:`Tienes ${fmtMoney(P.invPendiente)} de inversiones de este periodo sin pagar todavía: saldrán de caja cuando las pagues.`, ca:`Tens ${fmtMoney(P.invPendiente)} d'inversions d'aquest període sense pagar encara: sortiran de caixa quan les paguis.`, en:`${fmtMoney(P.invPendiente)} of this period's investments are still unpaid: they will leave cash when paid.`})}</p>` : ''}
      <p class="te-nota">${L({es:'Estimación a partir de tus registros. No incluye vales regalo ni señales de reservas, ni nóminas o facturas de proveedor aún sin pagar. El extracto del banco manda: compáralo con la Conciliación bancaria.', ca:'Estimació a partir dels teus registres. No inclou vals regal ni senyals de reserves, ni nòmines o factures de proveïdor encara sense pagar. L\'extracte del banc mana: compara\'l amb la Conciliació bancària.', en:'Estimate from your records. Excludes gift vouchers and booking deposits, and unpaid payroll or supplier invoices. The bank statement rules: compare it with Bank reconciliation.'})}</p>`}`;
    // 3) Dinero disponible de verdad
    const saldo = ge().saldoBanco || null;
    const hoyQ = Math.floor(hoy.getMonth() / 3);
    const debeHacienda = obligacionesPendientes(hoy).filter(f => (!f.anual && f.modelo !== '202') || f.fecha <= new Date(hoy.getTime() + 30 * 864e5)).reduce((a, f) => a + f.importe, 0);
    const lumps = fijos().filter(g => (parseInt(g.periodicidadMeses)||1) > 1).map(g => ({g, d: gfNextDueDate(g, hoy.getFullYear(), hoy.getMonth())})).filter(x => x.d && ((new Date(x.d.date + 'T12:00:00') - hoy) / 864e5) <= 30 && ((new Date(x.d.date + 'T12:00:00') - hoy) / 864e5) >= -1);
    const lumpsTot = lumps.reduce((a, x) => a + (parseFloat(x.g.importe)||0) * (1 + (parseFloat(x.g.iva)||0)/100), 0);
    const cuotasMes = capexCuotaMes(hoy.getMonth(), hoy.getFullYear());
    const disponible = saldo ? saldo.importe - debeHacienda - lumpsTot : null;
    const colchon = (geTotalPersonalNetoForMonth(hoy.getFullYear(), hoy.getMonth()) + geTotalGFNetoForMonth(hoy.getFullYear(), hoy.getMonth())) * 2;
    document.getElementById('bc-disponible').innerHTML = `<div class="ge-sec-head"><h4><i class="ti ti-wallet"></i> ${L({es:'Dinero disponible de verdad', ca:'Diners disponibles de debò', en:'Money really available'})}</h4></div>
      <div class="bc-saldo"><label for="bc-saldo-in">${L({es:'Saldo de tu banco hoy (lo escribes tú, mirando tu banco)', ca:'Saldo del teu banc avui (l\'escrius tu, mirant el teu banc)', en:'Your bank balance today (you type it, from your bank)'})}</label>
        <div class="bc-saldo-f"><input type="number" id="bc-saldo-in" step="0.01" value="${saldo ? saldo.importe : ''}" placeholder="0,00"><button type="button" class="btn btn-sm btn-primary" onclick="GE.bcGuardarSaldo()">${L({es:'Guardar', ca:'Desar', en:'Save'})}</button></div>
        ${saldo ? `<small>${L({es:'Anotado el ', ca:'Anotat el ', en:'Recorded on '})}${new Date(saldo.fecha + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'long'})}</small>` : ''}</div>
      ${saldo ? `
      ${linea(L({es:'Saldo del banco', ca:'Saldo del banc', en:'Bank balance'}), saldo.importe, '', 'base')}
      ${linea(L({es:'Menos: lo que es de Hacienda este trimestre', ca:'Menys: el que és d\'Hisenda aquest trimestre', en:'Less: what belongs to the tax office this quarter'}), -debeHacienda, L({es:'IVA, retenciones y pagos a cuenta aún sin pagar (estimados: ver Tesorería).', ca:'IVA, retencions i pagaments a compte encara sense pagar (estimats: vegeu Tresoreria).', en:'VAT, withholdings and instalments not yet paid (estimated: see Cash).'}))}
      ${linea(L({es:'Menos: pagos periódicos de los próximos 30 días', ca:'Menys: pagaments periòdics dels propers 30 dies', en:'Less: recurring payments in the next 30 days'}), -lumpsTot, lumps.map(x => escapeHtml(gfConceptLabel(x.g.nombre))).join(', '))}
      ${linea(L({es:'Dinero disponible de verdad', ca:'Diners disponibles de debò', en:'Money really available'}), disponible, '', 'total')}
      <p class="te-nota">${bien(disponible) ? '<i class="ti ti-check" style="color:var(--green)"></i> ' + L({es:'Después de apartar lo de Hacienda y lo que vence, te queda dinero.', ca:'Després d\'apartar el d\'Hisenda i el que venç, et queda diners.', en:'After setting aside tax money and what is due, you still have cash.'}) : '<i class="ti ti-x" style="color:var(--red)"></i> ' + L({es:'Ojo: el saldo del banco NO te alcanza para lo que debes. Parte de ese dinero no es tuyo.', ca:'Compte: el saldo del banc NO t\'arriba per al que deus. Part d\'aquests diners no és teu.', en:'Careful: your bank balance does NOT cover what you owe. Part of that money is not yours.'})}
        ${colchon > 0 ? ` ${L({es:`Colchón recomendado: ${fmtMoney(colchon)} (2 meses de personal y fijos).`, ca:`Coixí recomanat: ${fmtMoney(colchon)} (2 mesos de personal i fixos).`, en:`Recommended cushion: ${fmtMoney(colchon)} (2 months of staff and fixed costs).`})} ${disponible >= colchon ? '<i class="ti ti-check" style="color:var(--green)"></i>' : '<i class="ti ti-x" style="color:var(--red)"></i>'}` : ''}</p>` : `<p class="te-nota">${L({es:'Escribe tu saldo y verás cuánto dinero tienes de verdad, una vez apartado lo que no es tuyo.', ca:'Escriu el teu saldo i veuràs quants diners tens de debò, un cop apartat el que no és teu.', en:'Enter your balance to see how much money you really have once what is not yours is set aside.'})}</p>`}`;
    // 4) Por qué no coinciden: solo lo que de verdad pesa en ESTE periodo
    const razones = [];
    const umbral = Math.max(100, Math.abs(P.neto) * 0.05);
    if(!sinDatos){
      if(P.neto > 0.005 && P.caja < P.neto - umbral) razones.push(L({es:`Has ganado ${fmtMoney(P.neto)} pero en caja solo se han movido ${fm(P.caja)}: no todo lo que ganas se queda en tu cuenta.`, ca:`Has guanyat ${fmtMoney(P.neto)} però a caixa només s'han mogut ${fm(P.caja)}: no tot el que guanyes es queda al teu compte.`, en:`You earned ${fmtMoney(P.neto)} but only ${fm(P.caja)} moved in cash: not everything you earn stays in your account.`}));
      if(P.neto < -0.005 && P.caja > P.neto + umbral) razones.push(L({es:`Tienes pérdidas (${fm(P.neto)}) pero la caja se ha movido menos (${fm(P.caja)}): hay gastos contables que no han sacado dinero o dinero que no es tuyo.`, ca:`Tens pèrdues (${fm(P.neto)}) però la caixa s'ha mogut menys (${fm(P.caja)}): hi ha despeses comptables que no han tret diners o diners que no són teus.`, en:`You have a loss (${fm(P.neto)}) but cash moved less (${fm(P.caja)}): some accounting costs took no money, or some money is not yours.`}));
      if(P.neto > 0.005 && P.caja < 0) razones.push(L({es:'Tienes beneficio pero la caja sale en negativo: es el caso típico de un negocio que gana dinero y aun así se queda sin liquidez. Mira inversiones y préstamos.', ca:'Tens benefici però la caixa surt negativa: és el cas típic d\'un negoci que guanya diners i tot i així es queda sense liquiditat. Mira inversions i préstecs.', en:'You have a profit but cash is negative: the classic case of a business that earns money yet runs out of liquidity. Check investments and loans.'}));
      if(P.neto < -0.005 && P.caja > 0) razones.push(L({es:'Pierdes dinero según tus cuentas, pero la caja sube: ojo, puede ser dinero ajeno (IVA, retenciones, préstamos) que tendrás que devolver.', ca:'Perds diners segons els teus comptes, però la caixa puja: compte, pot ser diners aliens (IVA, retencions, préstecs) que hauràs de tornar.', en:'You lose money on paper but cash rises: careful, it may be other people\'s money (VAT, withholdings, loans) you will have to return.'}));
      if(Math.abs(P.invPagada) > umbral) razones.push(L({es:`Has pagado ${fmtMoney(P.invPagada)} en inversiones: sale de caja entero, pero solo ${fmtMoney(P.amort)} se cuenta como gasto (amortización).`, ca:`Has pagat ${fmtMoney(P.invPagada)} en inversions: surt de caixa sencer, però només ${fmtMoney(P.amort)} es compta com a despesa (amortització).`, en:`You paid ${fmtMoney(P.invPagada)} on investments: it leaves cash in full, but only ${fmtMoney(P.amort)} counts as an expense (depreciation).`}));
      if(P.iva + P.ret > umbral) razones.push(L({es:`${fmtMoney(P.iva + P.ret)} de lo que tienes en caja es de Hacienda (IVA y retenciones): hay que pagarlo, no es ganancia.`, ca:`${fmtMoney(P.iva + P.ret)} del que tens a caixa és d'Hisenda (IVA i retencions): cal pagar-ho, no és guany.`, en:`${fmtMoney(P.iva + P.ret)} of your cash belongs to the tax office (VAT and withholdings): it must be paid, it is not profit.`}));
      if(P.prestamos > umbral) razones.push(L({es:`Has recibido ${fmtMoney(P.prestamos)} de préstamos: aumentan la caja pero NO son un ingreso.`, ca:`Has rebut ${fmtMoney(P.prestamos)} de préstecs: augmenten la caixa però NO són un ingrés.`, en:`You received ${fmtMoney(P.prestamos)} in loans: they raise cash but are NOT income.`}));
      if(P.principal > umbral) razones.push(L({es:`Has devuelto ${fmtMoney(P.principal)} de préstamos: te quita caja sin ser un gasto.`, ca:`Has retornat ${fmtMoney(P.principal)} de préstecs: et treu caixa sense ser una despesa.`, en:`You repaid ${fmtMoney(P.principal)} of loans: it takes cash without being an expense.`}));
      if(P.imp > umbral) razones.push(L({es:`Has provisionado ${fmtMoney(P.imp)} de impuesto sobre beneficios que aún no has pagado: el dinero sigue en tu cuenta pero ya está comprometido.`, ca:`Has provisionat ${fmtMoney(P.imp)} d'impost sobre beneficis que encara no has pagat: els diners continuen al teu compte però ja estan compromesos.`, en:`You provisioned ${fmtMoney(P.imp)} of profit tax you have not paid yet: the money is still in your account but already committed.`}));
    }
    document.getElementById('bc-porque').innerHTML = razones.length ? `<div class="ge-section gg-plegable"><div class="ge-sec-head"><h4><i class="ti ti-bulb"></i> ${L({es:'Por qué no coinciden', ca:'Per què no coincideixen', en:'Why they differ'})}</h4></div><ul class="bc-razones">${razones.map(r => `<li>${r}</li>`).join('')}</ul></div>` : '';
    // 5) Evolución del año: beneficio y caja, mes a mes
    const serie = k => todos.map(d => ({label: getMeses()[d.m].slice(0,3), nombre: (n => n.charAt(0).toUpperCase() + n.slice(1))(new Date(bcYear, d.m, 1).toLocaleDateString(localeActual(), {month:'long'})) + ' ' + bcYear, value: Math.round((k === 'caja' ? d.caja : d.neto) * 100) / 100, parcial: bcYear === hoy.getFullYear() && d.m === hoy.getMonth()}));
    const tabs = [['beneficio', L({es:'Beneficio', ca:'Benefici', en:'Profit'})], ['caja', L({es:'Caja (estim.)', ca:'Caixa (estim.)', en:'Cash (est.)'})]];
    const haySerie = todos.some(d => d.hayDatos && (Math.abs(d.neto) > 0.004 || Math.abs(d.caja) > 0.004));
    if(haySerie){
      const sr = serie(bcTab === 'caja' ? 'caja' : 'beneficio'); dashSerieRegistrar('bc-serie', sr);
      const tot = sr.reduce((a, p) => a + p.value, 0);
      document.getElementById('bc-evolucion').innerHTML = `<div class="ge-sec-head"><h4><i class="ti ti-chart-line"></i> ${L({es:'Mes a mes: beneficio frente a caja', ca:'Mes a mes: benefici davant de caixa', en:'Month by month: profit vs cash'})}</h4><div class="dt-tabs">${tabs.map(([k, et]) => `<button type="button" class="btn btn-sm btn-fino${bcTab === k ? ' is-on' : ''}" aria-pressed="${bcTab === k}" onclick="GE.setBcTab('${k}')">${et}</button>`).join('')}</div></div>
        <div class="dt-cab"><div class="dt-titular" data-dt-titular="bc-serie"><b>${escapeHtml(fm(tot))}</b> <span>${L(ggTactil() ? {es:'en ' + bcYear + ' · toca un mes', ca:'el ' + bcYear + ' · toca un mes', en:'in ' + bcYear + ' · tap a month'} : {es:'en ' + bcYear + ' · pasa el ratón por un mes', ca:'el ' + bcYear + ' · passa el ratolí per un mes', en:'in ' + bcYear + ' · hover a month'})}</span></div></div>
        ${dashSerieHtml(sr, {id:'bc-serie', cadaEtiqueta:1, tooltip:true})}
        <div class="bc-tabla"><div class="bc-tr bc-th"><span>${L({es:'Mes', ca:'Mes', en:'Month'})}</span><span>${L({es:'Beneficio', ca:'Benefici', en:'Profit'})}</span><span>${L({es:'Caja (estim.)', ca:'Caixa (estim.)', en:'Cash (est.)'})}</span><span>${L({es:'Diferencia', ca:'Diferència', en:'Difference'})}</span></div>
        ${todos.filter(d => d.hayDatos).map(d => `<div class="bc-tr"><span>${getMeses()[d.m]}</span><span class="${d.neto >= 0 ? 'is-ok' : 'is-ko'}" data-l="${L({es:'Beneficio', ca:'Benefici', en:'Profit'})}">${fm(d.neto)}</span><span class="${d.caja >= 0 ? 'is-ok' : 'is-ko'}" data-l="${L({es:'Caja (estim.)', ca:'Caixa (estim.)', en:'Cash (est.)'})}">${fm(d.caja)}</span><span data-l="${L({es:'Diferencia', ca:'Diferència', en:'Difference'})}">${sg(d.caja - d.neto)}</span></div>`).join('')}</div>`;
    } else document.getElementById('bc-evolucion').innerHTML = '';
    // 6) Liquidez a 30 / 60 / 90 días: lo CONFIRMADO (obligaciones y pagos programados) aparte de lo ESTIMADO (ritmo medio)
    const pc = saldo ? bcPrevisionCaja(saldo.importe) : null;
    const ritmo = pc ? pc.ritmo : null;
    if(saldo && pc){
      const filas = pc.filas;
      const riesgo = filas.find(f => f.total < 0);
      document.getElementById('bc-liquidez').innerHTML = `<div class="ge-sec-head"><h4><i class="ti ti-crystal-ball"></i> ${L({es:'Previsión de liquidez', ca:'Previsió de liquiditat', en:'Liquidity forecast'})}</h4></div>
        <p class="te-nota">${L({es:'Parte de tu saldo, resta lo CONFIRMADO (modelos del trimestre y pagos periódicos con fecha) y suma lo ESTIMADO (el ritmo medio de caja de tus últimos meses). Son cosas distintas: lo confirmado es seguro; lo estimado no.', ca:'Part del teu saldo, resta el CONFIRMAT (models del trimestre i pagaments periòdics amb data) i suma l\'ESTIMAT (el ritme mitjà de caixa dels teus últims mesos). Són coses diferents: el confirmat és segur; l\'estimat no.', en:'Starts from your balance, subtracts what is CONFIRMED (this quarter\'s forms and dated recurring payments) and adds what is ESTIMATED (your recent average cash pace). They are different: confirmed is certain; estimated is not.'})}</p>
        <div class="bc-tabla"><div class="bc-tr bc-th bc-liq"><span>${L({es:'Dentro de', ca:'D\'aquí a', en:'In'})}</span><span>${L({es:'Confirmado (−)', ca:'Confirmat (−)', en:'Confirmed (−)'})}</span><span>${L({es:'Estimado (±)', ca:'Estimat (±)', en:'Estimated (±)'})}</span><span>${L({es:'Saldo previsto', ca:'Saldo previst', en:'Projected balance'})}</span></div>
        ${filas.map(f => `<div class="bc-tr bc-liq"><span>${f.n} ${L({es:'días', ca:'dies', en:'days'})}</span><span data-l="${L({es:'Confirmado (−)', ca:'Confirmat (−)', en:'Confirmed (−)'})}">${fm(-f.conf)}</span><span data-l="${L({es:'Estimado (±)', ca:'Estimat (±)', en:'Estimated (±)'})}">${sg(f.estim)}</span><span class="${f.total >= 0 ? 'is-ok' : 'is-ko'}" data-l="${L({es:'Saldo previsto', ca:'Saldo previst', en:'Projected balance'})}"><b>${fm(f.total)}</b> <i class="ti ${f.total >= 0 ? 'ti-check' : 'ti-x'}"></i></span></div>`).join('')}</div>
        ${riesgo ? `<p class="te-avisos" style="margin:12px 18px"><i class="ti ti-alert-triangle"></i> ${L({es:`Riesgo de falta de liquidez: a ${riesgo.n} días el saldo previsto sale negativo. Habla con tu gestoría o recorta pagos antes.`, ca:`Risc de manca de liquiditat: a ${riesgo.n} dies el saldo previst surt negatiu. Parla amb la teva gestoria o retalla pagaments abans.`, en:`Liquidity risk: at ${riesgo.n} days the projected balance is negative. Talk to your accountant or cut payments earlier.`})}</p>` : ''}`;
    } else document.getElementById('bc-liquidez').innerHTML = `<div class="ge-sec-head"><h4><i class="ti ti-crystal-ball"></i> ${L({es:'Previsión de liquidez', ca:'Previsió de liquiditat', en:'Liquidity forecast'})}</h4></div><p class="te-nota">${saldo ? L({es:'Necesito al menos un mes anterior con datos para estimar el ritmo de caja.', ca:'Necessito almenys un mes anterior amb dades per estimar el ritme de caixa.', en:'I need at least one earlier month with data to estimate the cash pace.'}) : L({es:'Anota tu saldo del banco (arriba) y verás cuánto te durará el dinero. No se inventan fechas ni importes: solo se usan los que ya conoce la app.', ca:'Anota el teu saldo del banc (a dalt) i veuràs quant et durarà el diner. No s\'inventen dates ni imports: només s\'usen els que ja coneix l\'app.', en:'Enter your bank balance (above) to see how long the money lasts. No dates or amounts are invented: only those the app already knows.'})}</p>`;
  }

  /* -- CAPEX -- */
  // Cuotas restantes de una inversión financiada correctamente configurada (cuotas>=1
  // y cuotaMensual>0). Devuelve null si no está configurada (para no confundir "sin
  // configurar" con "ya pagado").
  function capexRestantes(c){
    const cuotas = parseInt(c.cuotas)||0;
    if(cuotas<1 || !(parseFloat(c.cuotaMensual)>0)) return null;
    if(!c.fecha) return cuotas;
    const [fy,fm] = c.fecha.split('-').map(Number);
    const now = new Date();
    const elapsed = (now.getFullYear()*12+now.getMonth()) - (fy*12+(fm-1));
    const pagadas = Math.min(Math.max(elapsed,0), cuotas);
    return Math.max(cuotas-pagadas, 0);
  }
  // Una inversión financiada reparte su coste en cuotas mes a mes: si se edita/borra,
  // afecta a TODOS los meses de su ventana de financiación, no solo al mes de alta.
  // Por eso al comprobar el cierre no basta con mirar c.fecha: si cualquiera de esos
  // meses ya está cerrado, también hay que bloquear el cambio.
  function capexTouchesClosedMonth(c){
    if(!c.fecha) return false;
    if(isDateClosed(c.fecha)) return true;
    if(!c.financiado) return false;
    const cuotas = parseInt(c.cuotas)||0;
    if(cuotas<1) return false;
    const [fy,fm] = c.fecha.split('-').map(Number);
    for(let i=0;i<cuotas;i++){
      const total = fy*12+(fm-1)+i;
      if(isMonthClosed(Math.floor(total/12), total%12)) return true;
    }
    return false;
  }
  function capexDeudaPendiente(){
    let totalDeuda = 0, totalCuotas = 0;
    capex().forEach(c=>{
      if(!c.financiado) return;
      const restantes = capexRestantes(c);
      if(restantes==null) return;
      totalDeuda += restantes * parseFloat(c.cuotaMensual||0);
      totalCuotas += restantes;
    });
    return {totalDeuda, totalCuotas};
  }
  function modulosEpigrafeOptionsHtml(sel){
    const nombres = t('hr.modulos.epigrafes') || {};
    return `<option value="" ${sel?'':'selected'} disabled>${t('hr.modulos.chooseEpigrafe')}</option>` +
      Object.keys(tablaOficial('modulos').v).map(k => `<option value="${k}" ${sel===k?'selected':''}>${k} — ${nombres[k]||k}</option>`).join('');
  }
  function saveModulosField(field, val, isCheckbox){
    const mc = modulosConfig();
    mc[field] = isCheckbox ? !!val : val;
    saveDB(); renderModulos();
  }
  function renderModulos(){
    const box = document.getElementById('ge-modulos-body');
    if(!box) return;
    if(!modulosAplica()){
      box.innerHTML = `<div class="mod-nota"><i class="ti ti-info-circle"></i> ${t('hr.modulos.noAplica')}</div>`;
      return;
    }
    const mc = modulosConfig();
    const r = calcularModulos();
    const L = o => gl(o);
    const num = (id, campo, extra, val) => `<input type="number" id="${id}" ${extra} value="${val != null && val !== '' ? val : ''}" onchange="GE.saveModulosField('${campo}', this.value)">`;
    const epi = tablaOficial('modulos').v[mc.epigrafe];
    const formulario = mc.epigrafe ? `
        <div class="gf-mh">${L({es:'Tu local', ca:'El teu local', en:'Your premises'})}</div>
        <div class="field-row">
          <div class="field"><label for="mod-mesas">${t('hr.modulos.mesas')}</label>${num('mod-mesas', 'mesas', 'min="0" step="1"', mc.mesas)}</div>
          <div class="field"><label for="mod-kw">${t('hr.modulos.kw')}</label>${num('mod-kw', 'kw', 'min="0" step="0.1"', mc.kw)}</div>
          ${epi && epi.irpf.barra ? `<div class="field"><label for="mod-barra">${t('hr.modulos.barra')}</label>${num('mod-barra', 'barra', 'min="0" step="0.1"', mc.barra)}</div>` : ''}
        </div>
        <div class="field-row">
          <div class="field"><label for="mod-maqa">${t('hr.modulos.maqA')}</label>${num('mod-maqa', 'maqA', 'min="0" step="1"', mc.maqA)}</div>
          <div class="field"><label for="mod-maqb">${t('hr.modulos.maqB')}</label>${num('mod-maqb', 'maqB', 'min="0" step="1"', mc.maqB)}</div>
        </div>
        <div class="gf-mh">${L({es:'Personal', ca:'Personal', en:'Staff'})}</div>
        <label class="mod-check" for="mod-titular">
          <input type="checkbox" id="mod-titular" ${mc.titularTrabaja?'checked':''} onchange="GE.saveModulosField('titularTrabaja', this.checked, true)">
          <span>${t('hr.modulos.titularTrabaja')}</span>
        </label>
        <div class="field-row">
          <div class="field">
            <label for="mod-personal">${t('hr.modulos.personalAsalariado')}</label>
            <input type="number" id="mod-personal" min="0" step="1" placeholder="${(DB.employees||[]).filter(e=>e.active!==false).length}" value="${mc.personalOverride!=null?mc.personalOverride:''}" onchange="GE.saveModulosField('personalOverride', this.value)">
            <small class="mod-hint">${t('hr.modulos.personalHint')}</small>
          </div>
          <div class="field">
            <label for="mod-personal-ant">${t('hr.modulos.asalariadosAnterior')}</label>
            ${num('mod-personal-ant', 'asalariadosAnterior', 'min="0" step="0.5"', mc.asalariadosAnterior)}
            <small class="mod-hint">${t('hr.modulos.asalariadosAnteriorHint')}</small>
          </div>
        </div>
        <div class="gf-mh">${L({es:'Temporada, horario e inversiones', ca:'Temporada, horari i inversions', en:'Season, hours and investments'})}</div>
        <div class="field-row">
          <div class="field"><label for="mod-tmes">${t('hr.modulos.temporadaMes')}</label>${num('mod-tmes', 'temporadaMesInicio', 'min="1" max="12" step="1"', mc.temporadaMesInicio)}</div>
          <div class="field"><label for="mod-temporada">${t('hr.modulos.temporadaDias')}</label>${num('mod-temporada', 'temporadaDias', 'min="0" max="180" step="1"', mc.temporadaDias)}</div>
          <div class="field"><label for="mod-horas">${t('hr.modulos.horasTitular')}</label>${num('mod-horas', 'horasTitular', 'min="1" max="16" step="0.5"', mc.horasTitular)}</div>
        </div>
        <div class="field-row">
          <div class="field"><label for="mod-inicio">${t('hr.modulos.anioInicio')}</label>${num('mod-inicio', 'anioInicio', 'min="2000" max="2100" step="1"', mc.anioInicio)}</div>
          <div class="field"><label for="mod-pequena">${t('hr.modulos.indicePequena')}</label>${num('mod-pequena', 'indicePequena', 'min="0.5" max="1" step="0.01"', mc.indicePequena)}</div>
          <div class="field"><label for="mod-amort">${t('hr.modulos.amortizacion')}</label>${num('mod-amort', 'amortizacionAnual', 'min="0" step="0.01"', mc.amortizacionAnual)}</div>
        </div>` : '';
    let resultados = `<div class="mod-nota">${t('hr.modulos.chooseEpigrafeHint')}</div>`;
    if(r){
      let directaAnual = 0;
      for(let m = 0; m < 12; m++) directaAnual += resultadoAntesImpMes(m);
      // En directa tributaría por la escala del IRPF sobre el beneficio real, no por un % plano.
      const impuestoDirecta = irpfActividad(directaAnual);
      const totalModulos = r.rendimientoAnual * r.pctPago * 4 + r.ivaAnual;
      const modulosGana = totalModulos <= impuestoDirecta;
      const kpi = (lbl, v, extra) => `<div class="ge-kpi"><div class="lbl">${lbl}</div><div class="val te-valor">${extra || ''}${fmtMoney(v)}</div></div>`;
      resultados = `
      <div class="ge-section">
        <div class="ge-sec-head"><h4><i class="ti ti-receipt-tax"></i> ${t('hr.modulos.irpfTitle')}</h4></div>
        <div class="mod-cuerpo">
          <div class="ge-kpi-grid">${kpi(t('hr.modulos.rendimientoAnual'), r.rendimientoAnual)}${kpi(t('hr.modulos.pagoTrimestral'), r.pagoTrimestralIrpf)}</div>
          <p class="mod-nota">${t('hr.modulos.pagoPct').replace('${pct}', Math.round(r.pctPago*100))}${r.indiceAplicado ? ' · ' + t('hr.modulos.indice.'+r.indiceAplicado.tipo).replace('${valor}', r.indiceAplicado.valor) : ''}</p>
        </div>
      </div>
      <div class="ge-section">
        <div class="ge-sec-head"><h4><i class="ti ti-receipt"></i> ${t('hr.modulos.ivaTitle')}</h4></div>
        <div class="mod-cuerpo">
          <div class="ge-kpi-grid">${kpi(t('hr.modulos.ivaAnual'), r.ivaAnual)}${kpi(t('hr.modulos.ivaTrimestral'), r.ivaTrimestral)}</div>
          <p class="mod-nota">${t('hr.modulos.ivaExplain').replace('${soportado}', fmtMoney(r.ivaSoportadoAnual)).replace('${minima}', fmtMoney(r.cuotaMinima))}</p>
        </div>
      </div>
      <div class="ge-section">
        <div class="ge-sec-head"><h4><i class="ti ti-scale"></i> ${t('hr.modulos.compareTitle')}</h4></div>
        <div class="mod-cuerpo">
          <div class="ge-kpi-grid">
            ${kpi(t('hr.modulos.cmpModulos'), totalModulos, modulosGana ? '<i class="ti ti-check" style="color:var(--green)"></i> ' : '')}
            ${kpi(t('hr.modulos.cmpDirecta'), impuestoDirecta, modulosGana ? '' : '<i class="ti ti-check" style="color:var(--green)"></i> ')}
          </div>
          <p class="mod-nota">${modulosGana
            ? L({es:'Con tus datos de este año, módulos te cuesta menos o igual.', ca:'Amb les teves dades d\'aquest any, mòduls et costa menys o igual.', en:'With this year\'s figures, modules costs you the same or less.'})
            : L({es:'Con tus datos de este año, la estimación directa te cuesta menos.', ca:'Amb les teves dades d\'aquest any, l\'estimació directa et costa menys.', en:'With this year\'s figures, direct estimation costs you less.'})} ${t('hr.modulos.cmpExplain')}</p>
        </div>
      </div>`;
    }
    box.innerHTML = `
      ${avisoTablasHtml('modulos')}
      <p class="mod-nota"><i class="ti ti-info-circle"></i> ${t('hr.modulos.disclaimer').replace('${anio}', tablaOficial('modulos').de)}</p>
      <div class="ge-section">
        <div class="ge-sec-head"><h4><i class="ti ti-adjustments"></i> ${t('hr.modulos.configTitle')}</h4></div>
        <div class="mod-cuerpo">
          <div class="field">
            <label for="mod-epigrafe">${t('hr.modulos.epigrafe')}</label>
            <select id="mod-epigrafe" onchange="GE.saveModulosField('epigrafe', this.value)">${modulosEpigrafeOptionsHtml(mc.epigrafe)}</select>
          </div>
          ${formulario}
        </div>
      </div>
      ${resultados}`;
  }

  // Lo que lleva amortizado una inversión hasta este mes (la suma de las cuotas mensuales de amortización).
  function capexAmortizado(c){
    const hoy = new Date();
    const k = capexMesesDesdeCompra(c, hoy.getFullYear(), hoy.getMonth());
    if(k == null || k < 0) return 0;
    const [fy, fm] = c.fecha.split('-').map(Number);
    let sum = 0;
    for(let i = 0; i <= k; i++){ const tot = fy*12 + (fm-1) + i; sum += capexAmortizacionMes(c, Math.floor(tot/12), tot % 12); }
    return sum;
  }
  // Mes en que se paga la última cuota de una inversión financiada («dic 2027»).
  function capexUltimaCuota(c){
    const n = parseInt(c.cuotas) || 0; if(!c.fecha || n < 1) return null;
    const [fy, fm] = c.fecha.split('-').map(Number); const tot = fy*12 + (fm-1) + (n-1);
    return new Date(Math.floor(tot/12), tot % 12, 1);
  }
  let cxFiltro = 'todas';
  function setCxFiltro(f){ cxFiltro = f; renderCapex(); }
  function renderCapex(){
    const lista = document.getElementById('capex-list');
    const empty = document.getElementById('capex-empty');
    const overdueAlert = document.getElementById('capex-overdue-alert');
    const todas = capex().slice().sort((a,b) => String(b.fecha||'').localeCompare(String(a.fecha||'')));
    const mesTxt = d => d ? d.toLocaleDateString(localeActual(), {month:'short', year:'numeric'}) : '—';
    const hoy = new Date();
    if(overdueAlert){
      const overdue = capex().filter(c=>c.financiado && capexRestantes(c)===0 && c.estadoPago!=='PAGADO');
      overdueAlert.style.display = overdue.length ? 'block' : 'none';
      overdueAlert.innerHTML = overdue.length ? `<div class="te-avisos"><p><i class="ti ti-alert-triangle"></i> <b>${t('hr.capex.overdueTitle')}</b> ${overdue.map(c=>escapeHtml(c.descripcion)).join(', ')} — ${t('hr.capex.overdueDesc')}</p></div>` : '';
    }
    // Resumen de TODA la cartera (no del filtro): lo invertido, lo que vale hoy, lo que se debe y lo que cuesta cada mes.
    const {totalDeuda, totalCuotas} = capexDeudaPendiente();
    let totBase = 0, totIva = 0, vnc = 0, amortMes = 0, cuotaMes = 0, fin = null;
    todas.forEach(c => {
      const imp = parseFloat(c.importe||0), iv = imp*parseFloat(c.iva||0)/100; totBase += imp; totIva += iv;
      const base = capexBaseAmortizable(c);
      vnc += (c.turismoMixto && fiscalPerfil().personaFisica) ? base : Math.max(0, base - capexAmortizado(c));
      amortMes += capexAmortizacionMes(c, hoy.getFullYear(), hoy.getMonth());
      if(c.financiado && (capexRestantes(c) || 0) > 0){ cuotaMes += parseFloat(c.cuotaMensual||0); const u = capexUltimaCuota(c); if(u && (!fin || u > fin)) fin = u; }
    });
    document.getElementById('capex-kpis').innerHTML = `
      <div class="ge-kpi"><div class="lbl">${gl({es:'Total invertido', ca:'Total invertit', en:'Total invested'})}</div><div class="val">${fmtMoney(totBase)}</div><div class="sub">${t('hr.lbl.vatSupported')} ${fmtMoney(totIva)}</div></div>
      <div class="ge-kpi"><div class="lbl">${gl({es:'Valor hoy', ca:'Valor avui', en:'Value today'})}</div><div class="val">${fmtMoney(vnc)}</div><div class="sub">${gl({es:'Lo invertido menos lo ya amortizado', ca:'Invertit menys l\'ja amortitzat', en:'Invested minus depreciation'})}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.capex.debtPending')}</div><div class="val" style="color:${totalDeuda > 0 ? 'var(--red)' : 'var(--ink)'}">${fmtMoney(totalDeuda)}</div><div class="sub">${t('hr.capex.debtPendingSub').replace('${n}', totalCuotas)}</div></div>
      <div class="ge-kpi"><div class="lbl">${gl({es:'Cuotas de cada mes', ca:'Quotes de cada mes', en:'Monthly payments'})}</div><div class="val">${fmtMoney(cuotaMes)}</div><div class="sub">${fin ? gl({es:'Hasta ' + mesTxt(fin), ca:'Fins a ' + mesTxt(fin), en:'Until ' + mesTxt(fin)}) : gl({es:'Sin cuotas pendientes', ca:'Sense quotes pendents', en:'No payments left'})}</div></div>
      <div class="ge-kpi"><div class="lbl">${gl({es:'Amortización del mes', ca:'Amortització del mes', en:'Depreciation this month'})}</div><div class="val">${fmtMoney(amortMes)}</div><div class="sub">${gl({es:'Gasto contable, no sale de caja', ca:'Despesa comptable, no surt de caixa', en:'Accounting cost, not cash'})}</div></div>`;
    // Filtros con su cuenta.
    const cuenta = {todas: todas.length, financiadas: todas.filter(c=>c.financiado).length, pendientes: todas.filter(c=>c.estadoPago!=='PAGADO').length, pagadas: todas.filter(c=>c.estadoPago==='PAGADO').length};
    const etq = {todas: gl({es:'Todas', ca:'Totes', en:'All'}), financiadas: gl({es:'Financiadas', ca:'Finançades', en:'Financed'}), pendientes: gl({es:'Por pagar', ca:'Per pagar', en:'To pay'}), pagadas: gl({es:'Pagadas', ca:'Pagades', en:'Paid'})};
    document.getElementById('capex-filtros').innerHTML = Object.keys(etq).map(k => `<button type="button" class="btn btn-sm${cxFiltro===k ? ' is-on' : ''}" aria-pressed="${cxFiltro===k}" onclick="GE.setCxFiltro('${k}')">${etq[k]} <b>${cuenta[k]}</b></button>`).join('');
    const items = todas.filter(c => cxFiltro==='financiadas' ? c.financiado : cxFiltro==='pendientes' ? c.estadoPago!=='PAGADO' : cxFiltro==='pagadas' ? c.estadoPago==='PAGADO' : true);
    document.getElementById('capex-total-bar').style.display = todas.length ? '' : 'none';
    if(!todas.length){
      lista.innerHTML = '';
      empty.style.display = 'flex';
      empty.innerHTML = `<i class="ti ti-building-factory"></i><span>${t('empty.noInvestments')}</span><small>${gl({es:'Obras, cocina, mobiliario, TPV, vehículo… Lo que compras para durar y se amortiza con los años.', ca:'Obres, cuina, mobiliari, TPV, vehicle… El que compres per durar i s\'amortitza amb els anys.', en:'Works, kitchen, furniture, POS, vehicle… What you buy to last and depreciate over the years.'})}</small><button class="btn btn-primary" onclick="GE.newCapex()"><i class="ti ti-plus"></i> ${t('hr.capex.newInvestment')}</button>`;
      return;
    }
    empty.style.display = 'none';
    let base=0, ivaT=0;
    lista.innerHTML = items.length ? items.map(c=>{
      const imp=parseFloat(c.importe||0), ivaPct=parseFloat(c.iva||0);
      const ivaAmt=imp*ivaPct/100, tot=imp+ivaAmt;
      base+=imp; ivaT+=ivaAmt;
      const restantes = c.financiado ? capexRestantes(c) : null;
      const chips = [`<span class="gf-chip">${escapeHtml(t('hr.capex.tipo.'+(c.tipoAmort||'mobiliario')))}</span>`];
      chips.push(`<span class="gf-chip ${c.estadoPago==='PAGADO' ? 'is-ok' : c.estadoPago==='PARCIAL' ? 'is-amber' : 'is-aviso'}">${estadoPagoLabel(c.estadoPago)}</span>`);
      if(c.financiado) chips.push(restantes==null ? `<span class="gf-chip is-aviso">${t('hr.capex.notConfigured')}</span>` : `<span class="gf-chip is-auto"><i class="ti ti-building-bank"></i> ${restantes>0 ? t('hr.capex.installmentsRemaining').replace('${n}', restantes) : t('hr.capex.paidOff')}</span>`);
      if(c.financiado && restantes===0 && c.estadoPago!=='PAGADO') chips.push(`<span class="gf-chip is-aviso">${gl({es:'Cuotas acabadas: marca «Pagado»', ca:'Quotes acabades: marca «Pagat»', en:'Payments finished: mark «Paid»'})}</span>`);
      const baseAm = capexBaseAmortizable(c), amort = capexAmortizado(c);
      const noAmortiza = c.turismoMixto && fiscalPerfil().personaFisica;
      const aGasto = capexEsEscasoValor(c);
      const vn = noAmortiza ? baseAm : Math.max(0, baseAm - amort);
      const det = [];
      const par = (l, v) => det.push(`<div><small>${l}</small><b>${v}</b></div>`);
      par(t('common.date'), escapeHtml(c.fecha ? new Date(c.fecha + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'short', year:'numeric'}) : '—'));
      par(t('hr.lbl.amountNoVat'), fmtMoney(imp));
      par(`${t('label.vat')} ${ivaPct}%`, fmtMoney(ivaAmt));
      par(gl({es:'Amortización', ca:'Amortització', en:'Depreciation'}), noAmortiza ? gl({es:'No amortizable (uso mixto)', ca:'No amortitzable (ús mixt)', en:'Not depreciable (mixed use)'}) : aGasto ? gl({es:'Todo a gasto (≤ 300 €)', ca:'Tot a despesa (≤ 300 €)', en:'Fully expensed (≤ 300 €)'}) : `${pct1(capexCoefAmort(c))} %/${gl({es:'año', ca:'any', en:'yr'})} · ${fmtMoney(capexAmortizacionMes(c, hoy.getFullYear(), hoy.getMonth()))}/${gl({es:'mes', ca:'mes', en:'mo'})}`);
      par(gl({es:'Valor hoy', ca:'Valor avui', en:'Value today'}), fmtMoney(vn));
      if(c.financiado && restantes != null){
        const n = parseInt(c.cuotas)||0, q = parseFloat(c.cuotaMensual)||0;
        par(gl({es:'Financiación', ca:'Finançament', en:'Financing'}), `${fmtMoney(q)}${t('hr.capex.perMonth')} × ${n}`);
        par(gl({es:'Última cuota', ca:'Última quota', en:'Last payment'}), mesTxt(capexUltimaCuota(c)));
        par(t('hr.capex.debtPending'), fmtMoney(restantes*q));
        const interes = q*n - capexImporteFinanciado(c);
        if(interes > 0.005) par(gl({es:'Intereses totales', ca:'Interessos totals', en:'Total interest'}), fmtMoney(interes));
      }
      const prog = (c.financiado && restantes != null && (parseInt(c.cuotas)||0) > 0) ? (() => { const n = parseInt(c.cuotas), pag = n - restantes; return `<div class="cx-prog" role="img" aria-label="${pag}/${n}"><i style="width:${(pag/n*100).toFixed(1)}%"></i><small>${pag} / ${n} ${gl({es:'cuotas pagadas', ca:'quotes pagades', en:'payments made'})}</small></div>`; })() : '';
      const clave = 'cx-' + c.id; const abierta = ggPlegableAbierta(clave);
      return `<div class="gf-fila cx-fila plegable${abierta ? ' is-abierta' : ''}" data-pl="${clave}" onclick="ggTogglePlegable(event, this)">
        <div class="gf-nom"><b>${escapeHtml(c.descripcion)}</b><span class="gf-chips">${chips.join('')}</span></div>
        <div class="gf-imp">${fmtMoney(tot)}</div>
        ${ggMenuAcciones([
          {icono:'ti-edit', texto:t('common.edit'), fn:`GE.editCapex(${c.id})`},
          {icono:'ti-copy', texto:gl({es:'Duplicar', ca:'Duplicar', en:'Duplicate'}), fn:`GE.dupCapex(${c.id})`},
          {icono:'ti-trash', texto:t('common.delete'), fn:`GE.deleteCapex(${c.id})`, peligro:true}
        ])}
        <button type="button" class="pl-chev" aria-expanded="${abierta}" aria-label="${escapeHtml(gl({es:'Ver el resto', ca:'Veure la resta', en:'Show more'}))}" onclick="event.stopPropagation();ggTogglePlegable(event, this.closest('.plegable'))"><i class="ti ti-chevron-down"></i></button>
        ${prog}
        <div class="gf-det pl-extra cx-det">${det.join('')}</div>
      </div>`;
    }).join('') : `<div class="empty gf-vacio"><i class="ti ti-filter-off"></i><span>${gl({es:'Ninguna inversión con este filtro.', ca:'Cap inversió amb aquest filtre.', en:'No investments match this filter.'})}</span></div>`;
    document.getElementById('capex-base').textContent = fmtMoney(base);
    document.getElementById('capex-iva').textContent = fmtMoney(ivaT);
    document.getElementById('capex-total').textContent = fmtMoney(base+ivaT);
  }
  function dupCapex(id){
    const c = capex().find(x=>x.id===id); if(!c) return;
    editingCX = null;
    const k = JSON.parse(JSON.stringify(c)); delete k.id;
    k.descripcion = (k.descripcion || '') + ' ' + gl({es:'(COPIA)', ca:'(CÒPIA)', en:'(COPY)'});
    k.fecha = todayStr(); k.estadoPago = 'PENDIENTE';
    openCapexModal(t('hr.capex.newInvestment'), k);
  }
  const ESTADO_PAGO_KEYS = {PAGADO:'hr.capex.paid', PENDIENTE:'hr.capex.pending', PARCIAL:'hr.capex.partial'};
  // Una inversión guardada antes de que existiera el estado de pago no tiene
  // el campo. Sin esta guarda, t(undefined) pinta literalmente "undefined"
  // dentro de una etiqueta roja, como si fuera un estado.
  function estadoPagoLabel(code){ return code ? t(ESTADO_PAGO_KEYS[code]||code) : '—'; }
  function newCapex(){
    editingCX = null;
    openCapexModal(t('hr.capex.newInvestment'), {descripcion:'', importe:'', iva:null, fecha:todayStr(), estadoPago:'PENDIENTE', financiado:false, cuotaMensual:'', cuotas:''});
  }
  function editCapex(id){
    const c = capex().find(x=>x.id===id); if(!c) return;
    editingCX = id;
    openCapexModal(t('hr.capex.editInvestment'), c);
  }
  function toggleCapexFinanciado(){
    const checked = document.getElementById('cx-f-financiado').checked;
    document.getElementById('cx-f-cuotas-row').style.display = checked ? 'flex' : 'none';
  }
  function openCapexModal(title, c){
    openModal(`
      <div class="modal-header"><h3>${title}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <div class="gf-mh">${gl({es:'Qué has comprado', ca:'Què has comprat', en:'What you bought'})}</div>
      <div class="field"><label>${t('hr.lbl.description')}</label><input type="text" id="cx-f-desc" value="${escapeHtml(c.descripcion)}"></div>
      <div class="gf-mh">${gl({es:'Importe y pago', ca:'Import i pagament', en:'Amount and payment'})}</div>
      <div class="field-row">
        <div class="field"><label>${t('hr.lbl.amountNoVat')}</label><input type="number" id="cx-f-imp" min="0" step="0.01" value="${c.importe}"></div>
        <div class="field"><label>${t('hr.lbl.vatType')}</label>${ivaSelect('cx-f-iva', c.iva)}</div>
      </div>
      <div class="field-row">
        <div class="field"><label>${t('common.date')}</label><input type="date" id="cx-f-fecha" value="${c.fecha||''}"></div>
        <div class="field"><label>${t('hr.lbl.status')}</label>
          <select id="cx-f-estado">
            ${['PAGADO','PENDIENTE','PARCIAL'].map(s=>`<option value="${s}" ${c.estadoPago===s?'selected':''}>${estadoPagoLabel(s)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="gf-mh">${gl({es:'Cómo se amortiza', ca:'Com s\'amortitza', en:'How it depreciates'})}</div>
      <div class="field"><label>${t('hr.capex.tipoAmort')}</label><select id="cx-f-tipo">
        ${Object.keys(AMORT_TIPOS).map(k=>`<option value="${k}" ${(c.tipoAmort||'mobiliario')===k?'selected':''}>${t('hr.capex.tipo.'+k)} · ${fiscalPerfil().personaFisica?AMORT_TIPOS[k].ed:AMORT_TIPOS[k].is}%</option>`).join('')}
      </select><div class="txt-xs" style="color:var(--muted);margin-top:4px">${t('hr.capex.tipoAmortHint')}</div></div>
      ${fiscalPerfil().personaFisica ? `<label style="display:flex;align-items:flex-start;gap:8px;min-height:44px;font-size:13px;cursor:pointer;margin-bottom:8px"><input type="checkbox" id="cx-f-turismo" ${c.turismoMixto?'checked':''} style="width:auto;margin-top:3px"><span>${t('hr.capex.turismoMixto')}</span></label>` : ''}
      <div class="field"><label>${t('hr.capex.añosContrato')}</label><input type="number" id="cx-f-anos" min="0" step="0.5" value="${c.añosContrato||''}"><div class="txt-xs" style="color:var(--muted);margin-top:4px">${t('hr.capex.añosContratoHint')}</div></div>
      <div class="gf-mh">${gl({es:'Financiación', ca:'Finançament', en:'Financing'})}</div>
      <label class="cx-check"><input type="checkbox" id="cx-f-financiado" style="width:auto" ${c.financiado?'checked':''} onchange="GE.toggleCapexFinanciado()"> <span>${t('hr.capex.financedCheckbox')}</span></label>
      <div class="field-row" id="cx-f-cuotas-row" style="display:${c.financiado?'flex':'none'}">
        <div class="field"><label>${t('hr.capex.monthlyInstallment')}</label><input type="number" id="cx-f-cuota" min="0" step="0.01" value="${c.cuotaMensual||''}"></div>
        <div class="field"><label>${t('hr.capex.numInstallments')}</label><input type="number" id="cx-f-numcuotas" min="1" step="1" value="${c.cuotas||''}"></div>
        <div class="field"><label>${t('hr.capex.importeFinanciado')}</label><input type="number" id="cx-f-financiadoimp" min="0" step="0.01" value="${c.importeFinanciado||''}" placeholder="${t('hr.capex.importeFinanciadoPh')}"></div>
      </div>
      <div class="modal-footer">
        <button class="btn" onclick="closeModal()">${t("common.cancel")}</button>
        <button class="btn btn-primary" onclick="GE.saveCapex()">${t("common.save")}</button>
      </div>
    `);
  }
  function saveCapex(){
    const desc = document.getElementById('cx-f-desc').value.trim();
    const imp = parseFloat(document.getElementById('cx-f-imp').value);
    if(!desc){ showToast(t('msg.descRequired')); return; }
    if(isNaN(imp) || imp<=0){ showToast(t('msg.enterAmount')); return; }
    const ivaRaw = document.getElementById('cx-f-iva').value;
    if(ivaRaw === ''){ showToast(t('msg.chooseIvaForExpense')); return; }
    // Sin fecha, la inversión sigue viéndose en la propia lista de CAPEX
    // (engañoso: parece que todo está bien) pero desaparece EN SILENCIO del
    // IVA a liquidar, del Resultado/CDR, de Tesorería y del CSV mensual —
    // todas esas funciones filtran por c.fecha y la descartan sin avisar.
    // El campo de fecha (input type=date) se puede vaciar con la "x" del
    // propio input, así que hacía falta exigirlo igual que el resto.
    if(!document.getElementById('cx-f-fecha').value){ showToast(t('msg.chooseDateForExpense')); return; }
    const financiado = document.getElementById('cx-f-financiado').checked;
    const cuotaMensual = financiado ? (parseFloat(document.getElementById('cx-f-cuota').value)||0) : 0;
    const cuotas = financiado ? (parseInt(document.getElementById('cx-f-numcuotas').value)||0) : 0;
    if(financiado && (cuotas<1 || cuotaMensual<=0)){ showToast(t('msg.capexFinancingRequired')); return; }
    const data = {
      descripcion: desc.toUpperCase(), importe: imp,
      iva: parseFloat(ivaRaw),
      fecha: document.getElementById('cx-f-fecha').value,
      estadoPago: document.getElementById('cx-f-estado').value,
      financiado,
      cuotaMensual,
      cuotas,
      tipoAmort: document.getElementById('cx-f-tipo').value,
      turismoMixto: !!(document.getElementById('cx-f-turismo')||{}).checked,
      añosContrato: parseFloat(document.getElementById('cx-f-anos').value) || null,
      importeFinanciado: financiado ? (parseFloat(document.getElementById('cx-f-financiadoimp').value)||null) : null,
    };
    if(editingCX){
      const existing = capex().find(x=>x.id===editingCX);
      if(capexTouchesClosedMonth(existing) || capexTouchesClosedMonth(data)){ showToast(t('hr.te.monthClosedError')); return; }
      Object.assign(existing, data);
    }else{
      if(capexTouchesClosedMonth(data)){ showToast(t('hr.te.monthClosedError')); return; }
      capex().push({id:genId(), ...data});
    }
    saveDB();
    closeModal();
    renderCapex();
    showToast(t('msg.investmentSaved'));
  }
  async function deleteCapex(id){
    const c = capex().find(x=>x.id===id);
    if(c && capexTouchesClosedMonth(c)){ showToast(t('hr.te.monthClosedError')); return; }
    if(!(await confirmModal(t('msg.confirmDeleteInvestment')))) return;
    ge().capex = capex().filter(c=>c.id!==id);
    saveDB();
    renderCapex();
  }

  /* Compara el periodo ELEGIDO (mes o trimestre, del año que se esté mirando)
     con el anterior y con el mismo periodo del año pasado — de un vistazo,
     sin tener que leer la tabla entera y hacer la resta mentalmente.

     ⚠️ Todo esto usa cdrPeriodo y cdrYear, nunca la fecha de hoy: antes daba
     siempre el mes en curso, así que al retroceder de año la tabla enseñaba
     2025 y la cabecera seguía con los números de este septiembre. */
  function renderMonthComparison(){
    const box = document.getElementById('cdr-comparison');
    if(!box) return;
    // Facturación CON IVA (lo que de verdad ha entrado en caja) — la neta ya
    // sale en la tabla de abajo. Un dueño reconoce antes el total cobrado.
    const facturacion = (meses, anyo) => meses.reduce((sum,m) => sum + facturacionNetaMes(m, anyo) + ivaVentasMes(m, anyo), 0);
    /* Resultado NETO, el de después de impuestos: es lo que el hostelero se
       lleva de verdad. Antes esta tarjeta daba el resultado ANTES de
       impuestos, así que el número grande de la cabecera era más alto que
       el "Resultado Neto" de la tabla de justo debajo — la misma pantalla
       enseñaba dos resultados distintos del mismo mes. */
    const resultado = (meses, anyo) => meses.reduce((sum,m) => sum + resultadoMes(m, anyo), 0);

    const meses = cdrMesesDelPeriodo();
    const ant = cdrPeriodoAnterior();
    const mesesAnt = (() => {
      if(cdrGranularidad === 'trimestre'){ const b = ant.periodo*3; return [b, b+1, b+2]; }
      return [ant.periodo];
    })();

    const revCur = facturacion(meses, cdrYear);
    const revPrev = facturacion(mesesAnt, ant.anyo);
    const revYoy = facturacion(meses, cdrYear-1);
    const resCur = resultado(meses, cdrYear);
    const resPrev = resultado(mesesAnt, ant.anyo);
    const resYoy = resultado(meses, cdrYear-1);

    function pctDelta(cur, ref){
      if(!ref) return null;
      return ((cur-ref)/Math.abs(ref))*100;
    }
    function badge(delta){
      if(delta===null) return `<span class="badge badge-gray">—</span>`;
      const cls = delta>=0 ? 'badge-green' : 'badge-red';
      const sign = delta>=0 ? '+' : '';
      return `<span class="badge ${cls}">${sign}${pct1(delta)}%</span>`;
    }
    // La etiqueta lleva el año: al mirar 2025 tiene que quedar claro que los
    // números son de 2025, no de este mes.
    const periodo = `${cdrEtiquetaPeriodo()} ${cdrYear}`;
    const vsAnterior = cdrGranularidad === 'trimestre' ? t('hr.compare.vsPrevQuarter') : t('hr.compare.vsPrevMonth');
    box.innerHTML = `
      <div class="grid grid-2" style="margin-bottom:14px">
        <div class="ge-kpi"><div class="lbl">${t('hr.compare.revenueLabel').replace('${month}', periodo)}</div><div class="val">${fmtMoney(revCur)}</div><div class="sub cdr-vs-box"><span class="cdr-vs"><span>${vsAnterior}</span> ${badge(pctDelta(revCur, revPrev))}</span><span class="cdr-vs"><span>${t('hr.compare.vsLastYear')}</span> ${badge(pctDelta(revCur, revYoy))}</span></div></div>
        <div class="ge-kpi"><div class="lbl">${t('hr.compare.resultLabel').replace('${month}', periodo)}</div><div class="val">${fmtMoney(resCur)}</div><div class="sub cdr-vs-box"><span class="cdr-vs"><span>${vsAnterior}</span> ${badge(pctDelta(resCur, resPrev))}</span><span class="cdr-vs"><span>${t('hr.compare.vsLastYear')}</span> ${badge(pctDelta(resCur, resYoy))}</span></div></div>
      </div>`;
  }

  /* -- TESORERÍA -- */
  // Estado de cada cifra: verde con tick si cumple, rojo con cruz si no. Sin datos, neutro.
  function teEstado(bueno, sinDatos){
    if(sinDatos) return {cls:'', icono:'', txt:'—'};
    return bueno ? {cls:'is-ok', icono:'<i class="ti ti-check" aria-hidden="true"></i>', txt:gl({es:'Dentro del objetivo', ca:'Dins de l\'objectiu', en:'On target'})}
                 : {cls:'is-ko', icono:'<i class="ti ti-x" aria-hidden="true"></i>', txt:gl({es:'Fuera del objetivo', ca:'Fora de l\'objectiu', en:'Off target'})};
  }
  function teDiasHasta(fechaDMY){
    const m = /(\d{2})\/(\d{2})\/(\d{4})/.exec(fechaDMY || ''); if(!m) return null;
    const d = new Date(+m[3], +m[2]-1, +m[1], 23, 59), hoy = new Date();
    return Math.ceil((d - hoy) / 864e5);
  }
  // Última conciliación bancaria y si hace falta otra: se ve junto al botón.
  function teConcEstado(){
    const el = document.getElementById('te-conc-estado'); if(!el) return;
    const lista = (DB.bankReconciliations || []).slice().sort((a,b) => String(b.fechaHasta).localeCompare(String(a.fechaHasta)));
    const ult = lista[0];
    const fmtD = f => new Date(f + 'T12:00:00').toLocaleDateString(localeActual(), {day:'numeric', month:'short'});
    if(!ult){ el.innerHTML = `<span class="gf-chip is-aviso"><i class="ti ti-alert-circle"></i> ${gl({es:'Sin conciliar todavía', ca:'Sense conciliar encara', en:'Not reconciled yet'})}</span>`; return; }
    const dias = Math.floor((Date.now() - new Date(ult.fechaHasta + 'T12:00:00')) / 864e5);
    const ok = Math.abs(ult.difference || 0) <= 1;
    const viejo = dias > 35;
    el.innerHTML = `<span class="gf-chip ${ok && !viejo ? 'is-ok' : 'is-aviso'}"><i class="ti ${ok ? 'ti-check' : 'ti-x'}"></i> ${gl({es:'Conciliado hasta el ', ca:'Conciliat fins al ', en:'Reconciled up to '})}${escapeHtml(fmtD(ult.fechaHasta))}${viejo ? ' · ' + gl({es:'hace ' + dias + ' días', ca:'fa ' + dias + ' dies', en: dias + ' days ago'}) : ''}</span>`;
  }
  function renderTesoreria(){
    document.getElementById('te-periodo').innerHTML = ggPeriodoHtml({anio: teYear, mes: activeMonth, cb: 'gePeriodoTes', datos: {}, anual: false})
      + (isMonthClosed(teYear, activeMonth) ? `<span class="badge"><i class="ti ti-lock"></i> ${escapeHtml(gl({es:'Mes cerrado', ca:'Mes tancat', en:'Month closed'}))}</span>` : '');
    const closeBtn = document.getElementById('te-close-month-btn');
    if(closeBtn){
      const closed = isMonthClosed(teYear, activeMonth);
      closeBtn.innerHTML = closed
        ? `<i class="ti ti-lock-open"></i> ${t('hr.te.reopenMonth')}`
        : `<i class="ti ti-lock"></i> ${t('hr.te.closeMonth')}`;
      closeBtn.className = closed ? 'btn btn-sm' : 'btn btn-sm btn-primary';
    }
    teConcEstado();
    const dp = distPctActual();
    const pct = {}; DIST_CLAVES.forEach(k => pct[k] = dp[k] / 100);

    const facBruta = facturacionMes(activeMonth, teYear);
    const facNeta = facturacionNetaMes(activeMonth, teYear);
    // NO "facBruta - facNeta": facBruta suma sale.total (incluye propina y
    // gastos de envío, que no son IVA), mientras que facNeta se calcula
    // línea a línea sin ninguno de los dos — restarlos habría metido la
    // propina de cada mesa dentro del "IVA a reservar", inflándolo. Mismo
    // criterio ya usado en CDR/Resultado (ivaVentasMes, línea a línea).
    const ivaVentas = ivaVentasMes(activeMonth, teYear);

    const realPer = geTotalPersonalNetoForMonth(teYear, activeMonth);
    const realGF = geTotalGFNetoForMonth(teYear, activeMonth);
    const realMP = totalVariablesNetoMes(activeMonth, teYear);
    const realComisiones = comisionesMes(activeMonth, teYear);
    // Tesorería es CAJA: aquí sí sale la cuota entera del préstamo y lo
    // que se pagó al contado por una inversión ese mes (en la Cuenta de
    // Resultados, en cambio, va la amortización y los intereses).
    const mesStrTe = `${teYear}-${String(activeMonth+1).padStart(2,'0')}`;
    const capexContado = capex().filter(c => !c.financiado && (c.fecha||'').startsWith(mesStrTe)).reduce((s,c)=>s+(parseFloat(c.importe)||0),0);
    const realOG = capexCuotaMes(activeMonth, teYear) + capexContado + realComisiones;
    const impMes = impuestoMes(activeMonth, teYear);
    const realBenPreTax = facNeta - realPer - realGF - realMP - realOG;
    // «Lo que queda en caja» (antes «Beneficio/Ahorro»): es una cifra de CAJA, no el Resultado neto de la Cuenta de Resultados. Resta el sueldo del titular y la cuota entera
    // del préstamo (que la contabilidad sustituye por amortización + intereses), y por eso no tiene por qué coincidir con ella (decisión del dueño, 18/12). Descuenta el impuesto.
    const realBen = realBenPreTax - impMes;

    // IVA: Modelo 303 se liquida trimestralmente, no cada mes — se muestra el acumulado
    // del trimestre en curso hasta el mes visto, no solo la porción de este mes.
    // Con la compensación de trimestres negativos del año (art. 99.Cinco LIVA), igual que el modelo 303 de la previsión: antes esta reserva sumaba solo el trimestre en curso
    // y salía de más cuando un trimestre anterior estaba a favor.
    const ivaLiquidarAcum = iva303AcumuladoHasta(activeMonth, teYear);
    const ivaReserva = ivaLiquidarAcum >= 0 ? ivaLiquidarAcum : 0;
    const qIdx = Math.floor(activeMonth/3);
    const qMesesLbls = getMeses().slice(qIdx*3, qIdx*3+3);
    const qLabel = `T${qIdx+1} (${qMesesLbls[0]}-${qMesesLbls[2]})`;
    // Igual que el IVA, el IRPF retenido a los empleados (modelo 111), el de alquileres (115)
    // y el de dividendos (123) se declaran por trimestre: se acumulan los meses del trimestre
    // hasta el visto, con el histórico de gastos fijos (no la nómina de HOY para un mes pasado).
    let irpfReserva = 0, ret115Reserva = 0, ret123Reserva = 0;
    for(let m=qIdx*3; m<=activeMonth; m++){ irpfReserva += geModelo111ForMonth(teYear, m); ret115Reserva += geRetencionForMonth(teYear, m, '115'); ret123Reserva += retDividendosMes(m, teYear); }
    const pagoCuenta = pagoACuentaTrimestre(activeMonth, teYear);
    // Lo que el negocio lleva generado de impuesto sobre beneficios en el año (informativo: los pagos a cuenta de arriba son parte de esto).
    let provImpuesto = 0; for(let m=0; m<=activeMonth; m++) provImpuesto += impuestoMes(m, teYear);
    provImpuesto = Math.max(0, provImpuesto);
    const paraHacienda = ivaReserva + irpfReserva + ret115Reserva + ret123Reserva + ((pagoCuenta && pagoCuenta.importe > 0.001) ? pagoCuenta.importe : 0);

    // Coste primo = personal + variables: LA cifra que decide si un restaurante gana dinero.
    const primoReal = facNeta > 0 ? (realPer + realMP) / facNeta * 100 : null;
    const primoObj = dp.per + dp.mp;
    const estPrimo = teEstado(primoReal != null && primoReal <= primoObj + 0.05, primoReal == null);

    document.getElementById('te-kpis').innerHTML = `
      <div class="ge-kpi"><div class="lbl">${t('hr.te.grossRevenue')}</div><div class="val">${fmtMoney(facBruta)}</div><div class="sub">${t('hr.te.salesWithVat')}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.te.vatPassedOn')}</div><div class="val" style="color:var(--amber-dark)">${fmtMoney(ivaVentas)}</div><div class="sub">${t('hr.te.vatIncludedInSales')}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.lbl.netRevenue')}</div><div class="val">${fmtMoney(facNeta)}</div><div class="sub">${t('hr.te.baseToDistribute')}</div></div>
      <div class="ge-kpi"><div class="lbl">${gl({es:'Coste primo', ca:'Cost primer', en:'Prime cost'})}</div><div class="te-valor te-val ${estPrimo.cls}">${primoReal == null ? '—' : pct1(primoReal) + ' %'} ${estPrimo.icono}</div><div class="sub">${gl({es:'Personal + variables · objetivo ≤ ', ca:'Personal + variables · objectiu ≤ ', en:'Staff + variable · target ≤ '})}${primoObj} %</div></div>
      <div class="ge-kpi"><div class="lbl">${gl({es:'Para Hacienda', ca:'Per a Hisenda', en:'For the tax office'})}</div><div class="val" style="color:var(--purple)">${fmtMoney(paraHacienda)}</div><div class="sub">${gl({es:'IVA y retenciones · ', ca:'IVA i retencions · ', en:'VAT and withholdings · '})}${qLabel}</div></div>`;

    // Avisos sobre el propio reparto: lo que un gestor miraría antes de fiarse de él.
    const avisos = [];
    if(primoObj > 65) avisos.push(gl({es:`Personal + variables (el coste primo) suman un ${primoObj} % de tus objetivos. En hostelería lo sano es 65 % o menos: con más, casi no queda margen para el local y el beneficio.`, ca:`Personal + variables (el cost primer) sumen un ${primoObj} % dels teus objectius. En restauració el sa és 65 % o menys: amb més, gairebé no queda marge per al local i el benefici.`, en:`Staff + variable costs (prime cost) add up to ${primoObj} % of your targets. In hospitality 65 % or less is healthy: more leaves almost no room for rent and profit.`}));
    if(dp.ben < 5) avisos.push(gl({es:`Tu objetivo de beneficio es del ${dp.ben} %. Por debajo del 5 % cualquier mes flojo se convierte en pérdida.`, ca:`El teu objectiu de benefici és del ${dp.ben} %. Per sota del 5 % qualsevol mes fluix es converteix en pèrdua.`, en:`Your profit target is ${dp.ben} %. Below 5 % any weak month turns into a loss.`}));
    document.getElementById('te-avisos').innerHTML = avisos.length ? `<div class="te-avisos">${avisos.map(x => `<p><i class="ti ti-info-circle"></i> ${x}</p>`).join('')}</div>` : '';

    const filas = [
      {k:'per', lbl:t('hr.lbl.personalNoVat'), id:'te-pct-per', obj:facNeta*pct.per, real:realPer},
      {k:'gf', lbl:t('hr.lbl.fixedNoVat'), id:'te-pct-gf', obj:facNeta*pct.gf, real:realGF},
      {k:'mp', lbl:t('hr.lbl.variableExpenses'), id:'te-pct-mp', obj:facNeta*pct.mp, real:realMP},
      {k:'og', lbl:t('hr.te.otherExpenses'), id:'te-pct-og', obj:facNeta*pct.og, real:realOG},
      {k:'ben', lbl:t('hr.te.profitSavings'), id:'te-pct-ben', obj:facNeta*pct.ben, real:realBen, isBen:true}
    ];
    const hayDatos = facNeta > 0.005;
    const colorDe = {per:GF_COLORES[0], gf:GF_COLORES[3], mp:GF_COLORES[2], og:GF_COLORES[4], ben:GF_COLORES[1]};
    const hdr = `<div class="te-head" aria-hidden="true"><span class="te-c-con">${t('hr.lbl.concept')}</span><span class="te-c-pct">%</span><span class="te-c-obj">${t('hr.lbl.target')}</span><span class="te-c-real">${t('label.real')}</span><span class="te-c-dif">${t('label.diff')}</span></div>`;
    const html = filas.map(r => {
      const diff = r.real - r.obj;
      /* El semáforo va por el SENTIDO de cada fila: en una fila de GASTO, pasarse del objetivo es
         malo (si el food cost objetivo es el 30% y el real sale al 40%, eso es cruz roja por mucho
         que "supere" la cifra) y quedarse por debajo es bueno. En Beneficio es justo al revés.
         Sin franja ámbar: o está dentro del objetivo o no, que es lo que el hostelero necesita
         ver de un vistazo. Sin ventas ni gastos en el mes no hay nada que juzgar. */
      const bueno = r.isBen ? diff >= -0.005 : diff <= 0.005;
      const est = teEstado(bueno, !hayDatos && !r.real);
      const realPct = hayDatos ? pct1(r.real / facNeta * 100) + ' %' : '';
      const difTxt = (!hayDatos && !r.real) ? '—' : `${diff > 0.004 ? '+' : diff < -0.004 ? '−' : ''}${fmtMoney(Math.abs(diff))}`;
      const barPct = r.obj > 0 ? Math.min(Math.max(r.real, 0) / r.obj * 100, 100) : 0;
      return `<div class="te-row te-dist" data-k="${r.k}">
        <i class="te-prog" style="--w:${barPct.toFixed(1)}%"></i>
        <span class="te-c-con"><i class="te-dot" style="background:${colorDe[r.k]}"></i><b>${r.lbl}</b></span>
        <span class="te-c-pct"><input type="number" inputmode="numeric" id="${r.id}" value="${dp[r.k]}" min="0" max="100" step="1" onchange="GE.adjustDistPct('${r.id}')" aria-label="${escapeHtml(r.lbl + ' %')}"><em>%</em></span>
        <span class="te-c-obj" data-l="${escapeHtml(t('hr.lbl.target'))}">${fmtMoney(r.obj)}</span>
        <span class="te-c-dif ${est.cls}" data-l="${escapeHtml(t('label.diff'))}">${difTxt}</span>
        <span class="te-c-real ${est.cls}" data-l="${escapeHtml(t('label.real'))}"><b>${(!hayDatos && !r.real) ? '—' : fmtMoney(r.real)}</b>${realPct ? `<small>${realPct}</small>` : ''}${est.icono}</span>
      </div>`;
    }).join('');

    // Las reservas: dinero que está en la caja pero NO es del negocio (o todavía no).
    const reservas = [
      {lbl:`${t('hr.te.vatReserve')} · ${qLabel}`, real:ivaReserva, icon:'ti-pig-money', hint: ivaLiquidarAcum < -0.005 ? gl({es:'IVA a tu favor este trimestre: se compensa en los siguientes', ca:'IVA a favor teu aquest trimestre: es compensa en els següents', en:'VAT in your favour this quarter: offset against the next ones'}) : t('hr.te.setAsideQuarterly')},
      /* La reserva de IRPF solo aparecía si había importe, así que un negocio con nóminas pero sin
         el cálculo automático activado no la veía por ningún lado y no tenía forma de saber que
         existe. Ahora se muestra siempre que haya gasto de personal, y cuando está a cero dice
         dónde se activa en vez de desaparecer en silencio. */
      ...(realPer > 0 ? [{lbl:`${t('hr.gf.irpfWithheld')} · ${qLabel}`, real:irpfReserva, icon:'ti-receipt-tax', hint: irpfReserva>0.001 ? t('hr.te.setAsideQuarterly') : t('hr.te.irpfNotConfigured')}] : []),
      ...(ret115Reserva > 0.001 ? [{lbl:`${t('hr.te.ret115Reserve')} · ${qLabel}`, real:ret115Reserva, icon:'ti-receipt-tax', hint:t('hr.te.setAsideQuarterly')}] : []),
      ...(ret123Reserva > 0.001 ? [{lbl:`${t('hr.libro.res123')} · ${qLabel}`, real:ret123Reserva, icon:'ti-receipt-tax', hint:t('hr.te.setAsideQuarterly')}] : []),
      ...(pagoCuenta && pagoCuenta.importe > 0.001 ? [{lbl:`${t('hr.te.pagoCuenta.'+pagoCuenta.modelo)} · ${qLabel}`, real:pagoCuenta.importe, icon:'ti-building-bank', hint: pagoCuenta.modelo === '130' && pf130Tipo(teYear).porque === 'sin' ? pf130Porque(teYear) : t('hr.te.pagoCuentaHint.'+pagoCuenta.modelo).replace('${pct}', Math.round((pagoCuenta.pct||0.2)*100))}] : []),
      ...(provImpuesto > 0.005 ? [{lbl:gl({es:'Impuesto sobre beneficios · acumulado del año', ca:'Impost sobre beneficis · acumulat de l\'any', en:'Profit tax · year to date'}), real:provImpuesto, icon:'ti-scale', hint:gl({es:'Lo que llevas generado. Los pagos a cuenta de arriba son parte de esto; el resto va con la declaración (Renta o Sociedades).', ca:'El que portes generat. Els pagaments a compte de dalt en són part; la resta va amb la declaració.', en:'What you have accrued. The prepayments above are part of this; the rest is paid with the annual return.'}), aparte:true}] : [])
    ];
    const resHtml = reservas.map(r => `<div class="te-row te-res${r.aparte ? ' is-aparte' : ''}">
        <span class="te-c-con"><i class="ti ${r.icon}" aria-hidden="true"></i><b>${r.lbl}</b></span>
        <span class="te-res-hint">${r.hint}</span>
        <span class="te-res-imp">${fmtMoney(r.real)}</span>
      </div>`).join('');
    // Colchón: lo mínimo que debería quedar en cuenta tras apartar lo de Hacienda (2 meses de personal + fijos).
    const colchon = (realPer + realGF) * 2;
    document.getElementById('te-rows').innerHTML = hdr + html
      + `<div class="te-grupo"><span><i class="ti ti-shield-check"></i> ${gl({es:'Dinero que no es tuyo', ca:'Diners que no són teus', en:'Money that is not yours'})}</span><b>${fmtMoney(paraHacienda)}</b></div>`
      + resHtml
      + (colchon > 0.5 ? `<div class="te-colchon"><i class="ti ti-lifebuoy"></i> ${gl({es:'Colchón recomendado en cuenta, después de apartar lo de Hacienda: ', ca:'Coixí recomanat al compte, després d\'apartar el de Hisenda: ', en:'Recommended cushion in the account after setting tax money aside: '})}<b>${fmtMoney(colchon)}</b> <small>${gl({es:'(2 meses de personal y fijos)', ca:'(2 mesos de personal i fixos)', en:'(2 months of staff and fixed costs)'})}</small></div>` : '');

    // Dos barras de 100 €: cómo debería repartirse lo que vendes y cómo se ha repartido.
    const barra = (partes, total) => `<div class="ve-barra">${partes.filter(x => x.v > 0.0001).map(x => `<span style="width:${(x.v/total*100).toFixed(2)}%;background:${x.c}" data-tip="${escapeHtml(x.n)}"></span>`).join('')}</div>`;
    const objPartes = filas.map(r => ({n:r.lbl, v:dp[r.k], c:colorDe[r.k]}));
    const realPartes = hayDatos ? [
      {n:filas[0].lbl, v:realPer, c:colorDe.per}, {n:filas[1].lbl, v:realGF, c:colorDe.gf}, {n:filas[2].lbl, v:realMP, c:colorDe.mp}, {n:filas[3].lbl, v:realOG, c:colorDe.og},
      {n:t('hr.te.profitSavings'), v:Math.max(0, realBen), c:colorDe.ben}, {n:gl({es:'Impuesto', ca:'Impost', en:'Tax'}), v:Math.max(0, impMes), c:'#B9B3A6'}
    ] : [];
    const totReal = realPartes.reduce((x,p)=>x+Math.max(0,p.v),0);
    document.getElementById('te-barras').innerHTML = `
      <div class="te-barra-b"><small>${gl({es:'Objetivo · por cada 100 € que vendes', ca:'Objectiu · per cada 100 € que vens', en:'Target · per 100 € you sell'})}</small>${barra(objPartes, 100)}</div>
      <div class="te-barra-b"><small>${gl({es:'Real · así se ha repartido este mes', ca:'Real · així s\'ha repartit aquest mes', en:'Actual · how this month split'})}</small>${hayDatos && totReal > 0 ? barra(realPartes, Math.max(totReal, facNeta)) : `<div class="ve-barra"></div>`}</div>
      <ul class="te-leyenda">${filas.map(r => `<li><i style="background:${colorDe[r.k]}"></i>${r.lbl}</li>`).join('')}</ul>`;
    document.getElementById('te-suma').innerHTML = `<i class="ti ti-check"></i> ${gl({es:'Los objetivos suman 100 %. Cambia uno y los demás se ajustan solos, siempre en números redondos.', ca:'Els objectius sumen 100 %. Canvia\'n un i els altres s\'ajusten sols, sempre en nombres rodons.', en:'Targets add up to 100 %. Change one and the others adjust themselves, always in whole numbers.'})}`;

    renderTesoreriaUpcoming();
    renderTreasuryForecast();
    renderCalendarioFiscal();
  }

  // Previsión de tesorería a 30/60/90 días: parte del resultado medio de
  // los últimos 3 meses naturales anteriores (no el actual, que va a medias)
  // y lo proyecta hacia delante día a día. Usa el resultado NETO, después de
  // impuestos (resultadoMes) — no el de antes de impuestos: ese dinero de
  // Hacienda no es tesorería disponible de verdad, y antes se sobreestimaba
  // la previsión usándolo. Es una estimación basada en tu propio histórico
  // reciente, no una promesa — por eso se marca como tal.
  // Calendario de pagos a Hacienda del trimestre que se mira (5/10):
  // Tesorería decía cuánto apartar, pero no el día límite de cada modelo.
  // Trimestrales: del 1 al 20 del mes siguiente; el 4T, hasta el 30 de
  // enero, junto con los resúmenes anuales. El 202 va en abril, octubre y
  // diciembre; el Impuesto de Sociedades (200), en julio.
  // Un trimestre con IVA negativo no se devuelve en el momento: se compensa
  // con los siguientes del mismo año (art. 99.Cinco LIVA) y solo en el 4T se
  // pide la devolución. Antes cada trimestre se pagaba por separado y la
  // Tesorería mandaba pagar en el T2 lo que ya estaba compensado.
  // IVA acumulado a liquidar hasta `mes` (trimestre en curso incluido, parcial) tras compensar los trimestres anteriores del año; negativo = a tu favor.
  function iva303AcumuladoHasta(mes, y){
    const q = Math.floor(mes / 3);
    let acarreo = 0;
    for(let k = 0; k < q; k++){ acarreo += [0,1,2].reduce((s,i) => s + ivaLiquidarMes(k*3+i, y), 0); acarreo -= Math.max(0, acarreo); }
    return acarreo + ivaLiquidarQTD(mes, y);
  }
  function iva303TrimestreAPagar(q, y){
    let acarreo = 0, pago = 0;
    for(let k=0; k<=q; k++){
      acarreo += [0,1,2].reduce((s,i) => s + ivaLiquidarMes(k*3+i, y), 0);
      pago = Math.max(0, acarreo);
      if(k < 3 || acarreo > 0) acarreo -= pago;   // lo ya pagado no se arrastra; el negativo sí
      else pago = acarreo;                          // 4T con saldo a favor: devolución
    }
    return pago;
  }
  function renderCalendarioFiscal(){
    const box = document.getElementById('te-calendario');
    if(!box) return;
    const q = Math.floor(activeMonth/3), y = teYear;
    const mesesQ = [q*3, q*3+1, q*3+2];
    const sumQ = f => mesesQ.reduce((s,m) => s + f(m), 0);
    const vence = q < 3 ? `20/${String((q+1)*3+1).padStart(2,'0')}/${y}` : `30/01/${y+1}`;
    // El 303 del 4T vence el 30/01, pero 111, 115 y 123 vencen el 20/01 (presentarlos después lleva recargo).
    const venceRet = q < 3 ? vence : `20/01/${y+1}`;
    const p = fiscalPerfil();
    const filas = [];
    const iva = iva303TrimestreAPagar(q, y);
    filas.push({mod:'303', txt:t('cal.303'), imp: iva, vence});
    const r111 = sumQ(m => geModelo111ForMonth(y, m)); if(r111 > 0.005) filas.push({mod:'111', txt:t('cal.111'), imp:r111, vence:venceRet});
    const r115 = sumQ(m => geRetencionForMonth(y, m, '115')); if(r115 > 0.005) filas.push({mod:'115', txt:t('cal.115'), imp:r115, vence:venceRet});
    const r123 = sumQ(m => retDividendosMes(m, y)); if(r123 > 0.005) filas.push({mod:'123', txt:t('cal.123'), imp:r123, vence:venceRet});
    const pc = pagoACuentaTrimestre(q*3+2, y);
    if(pc && pc.importe > 0.005){
      const v202 = q === 1 ? `20/04/${y}` : q === 3 ? `20/10/${y} · 20/12/${y}` : '';
      filas.push({mod:pc.modelo, txt:t('cal.'+pc.modelo), imp:pc.importe, vence: pc.modelo === '202' ? v202 : vence});
    }
    if(q === 3){
      filas.push({mod:'390 · 190' + (r115 > 0 ? ' · 180' : '') + (p.forma === 'cb' ? ' · 184' : ''), txt:t('cal.anuales'), imp:null, vence:`30/01/${y+1}`});
      filas.push({mod:'347', txt:t('cal.347'), imp:null, vence:`28/02/${y+1}`});
      if(!p.personaFisica && !p.modulos) filas.push({mod:'200', txt:t('cal.200'), imp:null, vence:`25/07/${y+1}`});
      if(p.personaFisica || p.modulos) filas.push({mod:'100', txt:t('cal.renta'), imp:null, vence:`30/06/${y+1}`});
    }
    // La tarjeta la pinta el motor fiscal (js/motor-fiscal.js): importes estimados con su estado, fiabilidad, fecha de
    // actualización y avisos. Aquí solo quedan las declaraciones ANUALES, que no llevan importe.
    box.innerHTML = fiscalPrevisionHtml(y, q, filas.filter(f => f.imp == null));
  }
  // Previsión de tesorería: la MISMA cuenta que «Previsión de liquidez» de Beneficio y caja (bcPrevisionCaja). Antes era el resultado
  // contable medio × días: no veía el IVA ni las retenciones que se cobran y hay que ingresar, ni los modelos del trimestre, ni los
  // gastos de pago anual, ni la devolución de préstamos, y por eso podía dar un número muy distinto del dinero que de verdad iba a haber.
  function renderTreasuryForecast(){
    const box = document.getElementById('te-forecast');
    if(!box) return;
    const L = o => gl(o), saldo = ge().saldoBanco || null;
    const pc = bcPrevisionCaja(saldo ? saldo.importe : null);
    if(!pc){ box.innerHTML = ''; return; }
    const sg = v => (v >= 0 ? '+' : '−') + fmtMoney(Math.abs(v));
    const kp = f => `<div class="ge-kpi"><div class="lbl">${t('hr.forecast.days').replace('${n}', f.n)}</div><div class="val te-val ${(f.total != null ? f.total : f.variacion) >= 0 ? 'is-ok' : 'is-ko'}">${f.total != null ? (f.total < 0 ? '−' : '') + fmtMoney(Math.abs(f.total)) : sg(f.variacion)}</div>
      <div class="sub">${L({es:'Entra (estim.)', ca:'Entra (estim.)', en:'In (est.)'})} ${sg(f.estim)} · ${L({es:'Sale (confirmado)', ca:'Surt (confirmat)', en:'Out (confirmed)'})} ${f.conf > 0.005 ? '−' + fmtMoney(f.conf) : fmtMoney(0)}</div></div>`;
    box.innerHTML = `
      <div class="ge-section te-prev gg-plegable">
        <div class="ge-sec-head"><h4><i class="ti ti-crystal-ball"></i> ${t('hr.forecast.title')}</h4></div>
        <p class="te-nota">${saldo ? L({es:'Parte del saldo que anotaste en Beneficio y caja.', ca:'Parteix del saldo que vas anotar a Benefici i caixa.', en:'Starts from the balance you entered in Profit and cash.'}) : L({es:'Sin saldo anotado se ve cuánto SUBE o BAJA el dinero (anota tu saldo en Beneficio y caja para ver el saldo previsto).', ca:'Sense saldo anotat es veu quant PUJA o BAIXA el diner (anota el teu saldo a Benefici i caixa per veure el saldo previst).', en:'With no balance entered you see how much the money RISES or FALLS (enter your balance in Profit and cash to see the projected balance).'})}
          ${t('hr.forecast.desc')}</p>
        <div class="ge-kpi-grid te-prev-k">${pc.filas.map(kp).join('')}</div>
        ${pc.recibos && pc.recibos.length ? `<p class="te-nota te-recibos"><i class="ti ti-building-bank"></i> ${L({es:`Recibos domiciliados de proveedores por pasar: ${pc.filas.map(f => `${f.n} días ${fmtMoney(f.recibos)}`).join(' · ')}. Se cuentan en su fecha de cargo y ya están dentro de la estimación de arriba, no se suman otra vez.`, ca:`Rebuts domiciliats de proveïdors per passar: ${pc.filas.map(f => `${f.n} dies ${fmtMoney(f.recibos)}`).join(' · ')}. Es compten a la data del càrrec i ja són dins l'estimació de dalt, no se sumen una altra vegada.`, en:`Supplier direct debits still to be charged: ${pc.filas.map(f => `${f.n} days ${fmtMoney(f.recibos)}`).join(' · ')}. Counted on their charge date and already inside the estimate above, not added twice.`})}</p>` : ''}
        <p class="te-nota">${L({es:'Incluye la liquidación anual (Sociedades hasta el 25/07, Renta hasta el 30/06) cuando cae dentro de esos días: es una estimación y tu gestor fija la cifra exacta.', ca:'Inclou la liquidació anual (Societats fins al 25/07, Renda fins al 30/06) quan cau dins d\'aquests dies: és una estimació i el teu gestor fixa la xifra exacta.', en:'Includes the annual settlement (Corporate tax by 25/07, Income tax by 30/06) when it falls inside those days: an estimate; your adviser sets the exact figure.'})}</p>
      </div>`;
  }
  // Gastos Fijos periódicos (periodicidadMeses>1) cuyo pago cae en el mes visto: son un
  // desembolso de caja real que no se ve en el "Resultado" mensual (ya suavizado).
  function renderTesoreriaUpcoming(){
    const el = document.getElementById('te-upcoming');
    if(!el) return;
    const dueItems = fijos()
      .filter(g=>(parseInt(g.periodicidadMeses)||1)>1)
      .map(g=>({g, date:gfDueInMonth(g, teYear, activeMonth)}))
      .filter(x=>x.date);
    if(!dueItems.length){ el.innerHTML=''; el.style.display='none'; return; }
    el.style.display='block';
    el.innerHTML = `
      <div class="ge-sec-head"><h4><i class="ti ti-calendar-dollar"></i> ${t('hr.te.upcomingLumpTitle')}</h4></div>
      <p class="te-nota">${t('hr.te.upcomingLumpNote')}</p>
      ${dueItems.map(x=>{
        const base = parseFloat(x.g.importe||0);
        const pct = x.g.iva!=null ? parseFloat(x.g.iva) : 0;
        return `
        <div class="te-cal-f te-lump">
          <span class="te-cal-t"><b>${escapeHtml(gfConceptLabel(x.g.nombre))}</b></span>
          <b class="te-cal-i">${fmtMoney(base*(1+pct/100))}</b>
        </div>`;
      }).join('')}
    `;
  }
  function setMonthTe(m){ activeMonth=m; renderTesoreria(); }
  function setGVPeriodo(a, m){ gvYear = a; if(m != null) activeMonth = m; renderVariables(); }
  function setTePeriodo(a, m){ teYear = a; if(m != null) activeMonth = m; renderTesoreria(); }
  function setTeYear(delta){ teYear += delta; renderTesoreria(); }
  // Bug real encontrado (10/09, reportado desde móvil): esto colgaba de
  // oninput (cada pulsación) y RE-ESCRIBÍA el valor del propio campo que se
  // estaba tecleando, a mitad de escribir — en un teclado numérico de
  // móvil, que el campo se autocorrija mientras compones el número le
  // hace perder el cursor y el foco de forma errática (se veía como un
  // salto brusco a otra pestaña). Ahora cuelga de onchange (se dispara solo
  // al terminar de editar el campo — perder el foco o "Hecho" en el
  // teclado), y ya NUNCA reescribe el valor del campo que se acaba de
  // tocar, solo reparte lo que sobra entre los otros cuatro.
  function adjustDistPct(changedId){
    const clave = {'te-pct-per':'per','te-pct-gf':'gf','te-pct-mp':'mp','te-pct-og':'og','te-pct-ben':'ben'}[changedId];
    const el = document.getElementById(changedId);
    if(!clave || !el) return;
    const crudo = parseFloat(el.value);
    if(isNaN(crudo)){ renderTesoreria(); return; }
    const dp = distFijar(clave, crudo);
    config().distPct = dp;
    config().foodCostObj = dp.mp;
    saveDB();
    renderTesoreria();
  }
  function setPctImpuesto(){
    config().pctImpuestoBeneficio = parseFloat(document.getElementById('res-pct-impuesto').value) || 0;
    saveDB();
    renderCDR();
  }

  function barChartHTML(data){
    const vals = data.map(d=>d.v);
    const max = Math.max(...vals.map(Math.abs), 1);
    // Con pérdidas, barras hacia abajo de una línea de cero: antes todas
    // subían y solo el color distinguía un mes bueno de uno malo.
    const hayNeg = vals.some(v => v < 0);
    if(!hayNeg) return data.map(d=>{
      const pct = Math.abs(d.v)/max*100;
      return `<div class="bar-col" title="${escapeHtml(d.lbl)}: ${fmtMoney(d.v)}">
        <div class="bar-fill" style="height:${pct*0.7}px;background:var(--olive)"></div>
        <div class="bar-lbl">${d.lbl}</div>
      </div>`;
    }).join('');
    return data.map(d=>{
      const h = Math.abs(d.v)/max*48;
      return `<div class="bar-col" title="${escapeHtml(d.lbl)}: ${fmtMoney(d.v)}" style="justify-content:flex-start">
        <div style="height:50px;display:flex;align-items:flex-end;width:100%;justify-content:center">${d.v>0?`<div class="bar-fill" style="height:${h}px;background:var(--ink)"></div>`:''}</div>
        <div style="height:1px;width:100%;background:var(--border)"></div>
        <div style="height:50px;display:flex;align-items:flex-start;width:100%;justify-content:center">${d.v<0?`<div class="bar-fill" style="height:${h}px;background:var(--red);border-radius:0 0 3px 3px"></div>`:''}</div>
        <div class="bar-lbl">${d.lbl}</div>
      </div>`;
    }).join('');
  }

  /* -- ANÁLISIS DE PLATOS -- */
  function getPlatosRange(){
    const today = todayStr();
    if(platosPeriod === 'custom' && platosFrom && platosTo){
      return platosFrom <= platosTo ? {start: platosFrom, end: platosTo} : {start: platosTo, end: platosFrom};
    }
    const d = new Date();
    if(platosPeriod === 'hoy') return {start: today, end: today};
    if(platosPeriod === 'semana') return {start: dateStr(new Date(d.getTime() - 6*86400000)), end: today};
    // Misma ventana que renderDashboard (js/finance.js): 29 días atrás + hoy
    // = 30 días exactos, para que "Análisis de ventas" y "Análisis de
    // Platos" miren de verdad el mismo tramo de ventas por defecto.
    if(platosPeriod === '30dias') return {start: dateStr(new Date(d.getTime() - 29*86400000)), end: today};
    if(platosPeriod === 'año') return {start: `${d.getFullYear()}-01-01`, end: today};
    if(platosPeriod === 'todo') return {start: '0000-01-01', end: '9999-12-31'};
    return {start: `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`, end: today}; // mes
  }

  function platosStats(){
    const {start, end} = getPlatosRange();
    // Un asiento de plataforma (ventas de Glovo apuntadas en el cierre) no es un plato: sin esto salía «Ventas Glovo» como plato sin escandallo.
    const sales = activeSales().filter(s => s.date >= start && s.date <= end && !esVentaPlataformaManual(s));
    const map = {};
    // El coste se suma línea a línea con costoUnitarioDeLinea (el coste
    // estampado en el momento de esa venta concreta, o recalculado en vivo
    // solo si es una venta antigua sin ese dato) en vez de coger el coste
    // ACTUAL de la receta y multiplicarlo por el total de unidades del
    // periodo — así el margen de un mes pasado no cambia solo porque hoy
    // haya subido el precio de un ingrediente.
    const fallbackIvaPct = ivaVentasPct();
    sales.forEach(sale => {
      const descPct = parseFloat(sale.descuentoPct)||0;
      (sale.items||[]).forEach(line => {
        const key = line.recipeId ? ('r'+line.recipeId) : ('m'+(line.name||''));
        if(!map[key]){
          const recipe = line.recipeId ? getRecipe(line.recipeId) : null;
          map[key] = {
            name: line.name || t('hr.platos.noName'),
            recipeId: line.recipeId || null,
            category: recipe ? (recipe.category||t('hr.platos.noCategory')) : t('hr.platos.noCosting'),
            hasCost: !!recipe,
            units: 0, revenue: 0, revenueNeto: 0, costTotal: 0
          };
        }
        // El descuento de la venta (sale.descuentoPct) se aplica proporcional
        // a cada línea, igual que en ventasIvaGroups — si no, un plato
        // vendido siempre con descuento aparecía facturando más de lo que
        // de verdad entró en caja.
        const rate = line.ivaPct != null ? parseFloat(line.ivaPct) : ivaVentasPct(line);
        const lineRevenue = (line.price||0) * (line.qty||0) * (1 - descPct/100);
        map[key].units += (line.qty||0);
        map[key].revenue += lineRevenue;
        // El margen se calcula sobre la venta SIN IVA (mismo criterio que
        // recipeFoodCostPct y el "Top margen bruto" del Dashboard): el coste
        // de la receta es siempre neto, así que restarlo del precio CON IVA
        // infla el margen — más cuanto más alto sea el IVA del plato.
        map[key].revenueNeto += lineRevenue / (1 + rate/100);
        if(map[key].hasCost) map[key].costTotal += costoUnitarioDeLinea(line) * (line.qty||0);
      });
    });
    const items = Object.values(map).map(it => {
      const cost = it.hasCost ? it.costTotal : null;
      const margin = cost!=null ? it.revenueNeto - cost : null;
      const marginPct = (cost!=null && it.revenueNeto>0) ? (margin/it.revenueNeto*100) : null;
      const unitCost = (cost!=null && it.units>0) ? cost/it.units : null;
      return {...it, cost, margin, marginPct, unitCost};
    });
    return {start, end, items};
  }

  function renderPlatosPeriodSel(){
    const periods = [{k:'hoy',l:t('common.today')},{k:'semana',l:t('hr.platos.last7Days')},{k:'30dias',l:t('hr.platos.last30Days')},{k:'mes',l:t('hr.platos.thisMonth')},{k:'año',l:t('hr.platos.thisYear')},{k:'todo',l:t('hr.platos.allTime')}];
    document.getElementById('platos-period-sel').innerHTML = periods.map(p=>`
      <div class="month-pill${platosPeriod===p.k?' active':''}" onclick="GE.setPlatosPeriod('${p.k}')">${p.l}</div>
    `).join('') + `
      <input type="date" id="platos-from-input" value="${platosFrom}" style="border:1px solid var(--border);border-radius:999px;padding:5px 10px;font-size:12px" onchange="GE.setPlatosCustom()">
      <span style="font-size:12px;color:var(--muted);align-self:center">${t('hr.lbl.toDate')}</span>
      <input type="date" id="platos-to-input" value="${platosTo}" style="border:1px solid var(--border);border-radius:999px;padding:5px 10px;font-size:12px" onchange="GE.setPlatosCustom()">
    `;
  }
  function setPlatosPeriod(p){ platosPeriod = p; renderPlatos(); }
  function setPlatosCustom(){
    platosFrom = document.getElementById('platos-from-input').value;
    platosTo = document.getElementById('platos-to-input').value;
    if(platosFrom && platosTo){ platosPeriod = 'custom'; renderPlatos(); }
  }

  function renderPlatosRankingTable(elId, list, totalIngresos){
    const tbl = document.getElementById(elId);
    if(!list.length){ tbl.innerHTML = `<tr><td colspan="5"><div class="empty" style="padding:14px">${t('hr.platos.noSalesPeriod')}</div></td></tr>`; return; }
    tbl.innerHTML = `
      <thead><tr><th>${t('hr.platos.dish')}</th><th style="text-align:left">${t('common.category')}</th><th>${t('hr.lbl.unitsAbbrev')}</th><th>${t('hr.lbl.revenue')}</th><th>${t('hr.platos.pctOfTotal')}</th></tr></thead>
      <tbody>${list.map(i=>`
        <tr>
          <td data-label="${t('hr.platos.dish')}">${escapeHtml(i.name)}</td>
          <td style="text-align:left;font-family:inherit;font-weight:400;background:none;border-left:none" data-label="${t('common.category')}">${escapeHtml(i.category)}</td>
          <td data-label="${t('hr.lbl.unitsAbbrev')}">${fmtNum(i.units,0)}</td>
          <td data-label="${t('hr.lbl.revenue')}">${fmtMoney(i.revenue)}</td>
          <td data-label="${t('hr.platos.pctOfTotal')}">${totalIngresos>0?pct1(i.revenue/totalIngresos*100)+'%':'—'}</td>
        </tr>`).join('')}</tbody>
    `;
  }

  // Matriz de "menu engineering": cruza margen % con unidades vendidas para
  // clasificar cada plato con receta en uno de 4 cuadrantes accionables.
  function median(nums){
    if(!nums.length) return 0;
    const s = [...nums].sort((a,b)=>a-b);
    const mid = Math.floor(s.length/2);
    return s.length%2 ? s[mid] : (s[mid-1]+s[mid])/2;
  }
  function renderPlatosMatrix(conReceta){
    const kpisEl = document.getElementById('platos-matrix-kpis');
    const tbl = document.getElementById('platos-matrix');
    if(!kpisEl || !tbl) return;
    if(conReceta.length < 4){
      kpisEl.innerHTML = '';
      tbl.innerHTML = `<tr><td><div class="empty" style="padding:14px">${t('dash.menuEngineeringNeedMore')}</div></td></tr>`;
      return;
    }
    const medUnits = median(conReceta.map(i=>i.units));
    const medMargin = median(conReceta.map(i=>i.marginPct));
    const classified = conReceta.map(i => {
      const highUnits = i.units >= medUnits, highMargin = i.marginPct >= medMargin;
      let cls, label, hint;
      if(highUnits && highMargin){ cls='star'; label=t('dash.menuEngStar'); hint=t('dash.menuEngStarHint'); }
      else if(highUnits && !highMargin){ cls='review'; label=t('dash.menuEngReview'); hint=t('dash.menuEngReviewHint'); }
      else if(!highUnits && highMargin){ cls='promote'; label=t('dash.menuEngPromote'); hint=t('dash.menuEngPromoteHint'); }
      else { cls='drop'; label=t('dash.menuEngDrop'); hint=t('dash.menuEngDropHint'); }
      return {...i, cls, label, hint};
    }).sort((a,b) => b.revenue - a.revenue);
    const counts = {star:0, review:0, promote:0, drop:0};
    classified.forEach(i => counts[i.cls]++);
    const badgeColor = {star:'var(--green)', review:'var(--ink)', promote:'var(--blue)', drop:'var(--red)'};
    kpisEl.innerHTML = `
      <div class="ge-kpi"><div class="lbl"><i class="ti ti-star"></i> ${t('dash.menuEngStar')}</div><div class="val" style="color:${badgeColor.star}">${counts.star}</div></div>
      <div class="ge-kpi"><div class="lbl"><i class="ti ti-search"></i> ${t('dash.menuEngReview')}</div><div class="val" style="color:${badgeColor.review}">${counts.review}</div></div>
      <div class="ge-kpi"><div class="lbl"><i class="ti ti-speakerphone"></i> ${t('dash.menuEngPromote')}</div><div class="val" style="color:${badgeColor.promote}">${counts.promote}</div></div>
      <div class="ge-kpi"><div class="lbl"><i class="ti ti-scissors"></i> ${t('dash.menuEngDrop')}</div><div class="val" style="color:${badgeColor.drop}">${counts.drop}</div></div>
    `;
    tbl.innerHTML = `
      <thead><tr><th>${t('hr.platos.dish')}</th><th>${t('hr.lbl.unitsAbbrev')}</th><th>${t('hr.platos.pctMargin')}</th><th>${t('dash.menuEngClassification')}</th></tr></thead>
      <tbody>${classified.map(i => `
        <tr>
          <td>${escapeHtml(i.name)}</td>
          <td>${fmtNum(i.units,0)}</td>
          <td>${i.marginPct!=null?pct1(i.marginPct)+'%':'—'}</td>
          <td><span class="badge" style="background:${badgeColor[i.cls]}22;color:${badgeColor[i.cls]}" title="${escapeHtml(i.hint)}">${i.label}</span></td>
        </tr>`).join('')}</tbody>
    `;
  }

  function renderPlatosRentabilidadTable(elId, list){
    const tbl = document.getElementById(elId);
    if(!list.length){ tbl.innerHTML = `<tr><td colspan="6"><div class="empty" style="padding:14px">${t('hr.platos.linkRecipesHint')}</div></td></tr>`; return; }
    tbl.innerHTML = `
      <thead><tr><th>${t('hr.platos.dish')}</th><th>${t('hr.lbl.unitsAbbrev')}</th><th>${t('hr.lbl.revenue')}</th><th>${t('hr.lbl.cost')}</th><th>${t('hr.lbl.margin')}</th><th>${t('hr.platos.pctMargin')}</th></tr></thead>
      <tbody>${list.map(i=>`
        <tr>
          <td data-label="${t('hr.platos.dish')}">${escapeHtml(i.name)}</td>
          <td data-label="${t('hr.lbl.unitsAbbrev')}">${fmtNum(i.units,0)}</td>
          <td data-label="${t('hr.lbl.revenue')}">${fmtMoney(i.revenue)}</td>
          <td data-label="${t('hr.lbl.cost')}">${fmtMoney(i.cost)}</td>
          <td class="${i.margin>=0?'pos':'neg'}" data-label="${t('hr.lbl.margin')}">${fmtMoney(i.margin)}</td>
          <td class="${i.marginPct>=0?(i.marginPct<25?'':'pos'):'neg'}" data-label="${t('hr.platos.pctMargin')}">${i.marginPct!=null?pct1(i.marginPct)+'%':'—'}</td>
        </tr>`).join('')}</tbody>
    `;
  }

  function renderPlatos(){
    renderPlatosPeriodSel();
    const {items} = platosStats();
    const totalUnidades = items.reduce((s,i)=>s+i.units,0);
    const totalIngresos = items.reduce((s,i)=>s+i.revenue,0);
    const conReceta = items.filter(i=>i.margin!=null);
    const totalMargen = conReceta.reduce((s,i)=>s+i.margin,0);
    const ingresosConReceta = conReceta.reduce((s,i)=>s+i.revenue,0);
    const margenPct = ingresosConReceta>0 ? (totalMargen/ingresosConReceta*100) : 0;
    const ticketMedio = totalUnidades>0 ? totalIngresos/totalUnidades : 0;

    document.getElementById('platos-kpis').innerHTML = `
      <div class="ge-kpi"><div class="lbl">${t('hr.platos.dishesSold')}</div><div class="val">${fmtNum(totalUnidades,0)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.platos.totalRevenue')}</div><div class="val">${fmtMoney(totalIngresos)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.platos.totalMargin')}</div><div class="val" style="color:${totalMargen>=0?'var(--green)':'var(--red)'}">${conReceta.length?fmtMoney(totalMargen):'—'}</div><div class="sub">${conReceta.length?t('hr.platos.dishesWithCosting'):t('hr.platos.createCostingHint')}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.platos.avgMarginPct')}</div><div class="val">${conReceta.length?pct1(margenPct)+'%':'—'}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.platos.avgTicketPerLine')}</div><div class="val">${fmtMoney(ticketMedio)}</div></div>
      <div class="ge-kpi"><div class="lbl">${t('hr.platos.referencesSold')}</div><div class="val">${items.length}</div></div>
    `;

    const top5 = [...items].sort((a,b)=>b.revenue-a.revenue).slice(0,5);
    document.getElementById('platos-chart').innerHTML = top5.length
      ? barChartHTML(top5.map(i=>({lbl: truncateSafeText(i.name,10), v:i.revenue})))
      : `<div class="empty">${t('hr.platos.noSalesPeriod')}</div>`;

    renderPlatosRankingTable('platos-mas-vendidos', [...items].sort((a,b)=>b.units-a.units).slice(0,10), totalIngresos);
    renderPlatosRankingTable('platos-menos-vendidos', [...items].sort((a,b)=>a.units-b.units).slice(0,10), totalIngresos);
    renderPlatosMatrix(conReceta);
    renderPlatosRentabilidadTable('platos-mas-rentables', conReceta.slice().sort((a,b)=>b.margin-a.margin).slice(0,10));
    renderPlatosRentabilidadTable('platos-menos-rentables', conReceta.slice().sort((a,b)=>a.margin-b.margin).slice(0,10));

    const soldRecipeIds = new Set(items.filter(i=>i.recipeId).map(i=>i.recipeId));
    const sinVentas = DB.recipes.filter(r => !r.isBase && !soldRecipeIds.has(r.id));
    document.getElementById('platos-sin-ventas').innerHTML = sinVentas.length
      ? `<div style="padding:12px 16px;display:flex;flex-wrap:wrap;gap:8px">${sinVentas.map(r=>`<span class="badge badge-gray">${escapeHtml(r.name)}</span>`).join('')}</div>`
      : `<div class="empty" style="padding:12px 16px">${t('hr.platos.allSoldThisPeriod')}</div>`;
  }

  /* -- EXPORTAR CONTABILIDAD PARA EL GESTOR -- */
  /* ============================================================
     PARA EL GESTOR: libros registro, resumen del año y registro de jornada
     ============================================================
     GastroGoan no presenta nada ante Hacienda: eso lo hace el gestor. Lo
     que sí hace es entregarle los datos ya ordenados como él los pide, para
     que no tenga que teclear tickets ni facturas. Todo sale de las mismas
     funciones que la Cuenta de Resultados, así que las cifras cuadran.
     - Libro de ingresos: asiento RESUMEN por día y tipo de IVA, que es como
       se anotan los tickets (facturas simplificadas, art. 63.4 RIVA).
     - Libro de gastos: compras con su nº de factura y NIF, gastos fijos de
       cada mes, comisiones de plataformas y amortizaciones.
     - Libro de bienes de inversión: cada inversión con su amortización.
     - Resumen del año: lo trimestral (303, 111, 115, pagos a cuenta) y lo
       anual (390, 190, 180, 347), para que el gestor lo coteje.
     - Registro de jornada del mes, incluidos los empleados que ya no están
       (se guarda 4 años, art. 34.9 ET). */
  function n2(v){ return Math.round((v||0)*100)/100; }
  function ventasPorDiaYTipo(año){
    const out = {};   // 'AAAA-MM-DD' -> {rate -> {base, iva, n, nums:[]}}
    const addBI = (dia, rate, base, iva, venta) => {
      if(!out[dia]) out[dia] = {};
      if(!out[dia][rate]) out[dia][rate] = {base:0, iva:0, n:0, nums:[]};
      const g = out[dia][rate];
      g.base += base; g.iva += iva;
      if(venta){ g.n++; const num = venta.ticketNum || venta.facturaNum; if(num) g.nums.push(num); }
    };
    const add = (dia, rate, gross, venta) => { const net = gross/(1+rate/100); addBI(dia, rate, net, gross - net, venta); };
    const fallback = ivaVentasPct();
    activeSales().filter(v => (v.date||'').startsWith(año+'-')).forEach(v => {
      // IVA por ticket y tipo, redondeado (GG-025): el libro suma los mismos números que el 303.
      const porTipo = ivaDeTicketPorTipo(v);
      Object.keys(porTipo).forEach(r => { if(porTipo[r].gross > 0) addBI(v.date, parseFloat(r), porTipo[r].base, porTipo[r].iva, v); });
      // La señal ya tributó cuando se cobró: se descuenta el día de la cena.
      if(v.senal > 0 && v.senalPagoFecha && diaLocalDe(v.senalPagoFecha) >= SENAL_IVA_DESDE) add(v.date, 10, -parseFloat(v.senal), null);
    });
    (DB.reservations||[]).forEach(r => {
      const f = r.depositPagoFecha ? diaLocalDe(r.depositPagoFecha) : '';
      if(r.depositConfirmed && !r.depositNeedsRefund && f >= SENAL_IVA_DESDE && f.startsWith(año+'-')) add(f, 10, parseFloat(r.depositPagoImporte)||0, null);
    });
    // Una venta anulada con su rectificativa: el ticket se queda en el libro
    // el día que se emitió, y la rectificativa lo resta el día que se anuló.
    // Así el libro tiene TODOS los números de la serie, sin huecos.
    (DB.sales||[]).filter(v => v.status === 'anulada' && v.rectificativa).forEach(v => {
      const porTipoAn = ivaDeTicketPorTipo(v);
      Object.keys(porTipoAn).forEach(r => {
        const x = porTipoAn[r]; if(x.gross <= 0) return;
        if((v.date||'').startsWith(año+'-')) addBI(v.date, parseFloat(r), x.base, x.iva, null);
        if((v.rectificativa.fecha||'').startsWith(año+'-')) addBI(v.rectificativa.fecha, parseFloat(r), -x.base, -x.iva, null);
      });
      if((v.date||'').startsWith(año+'-') && v.ticketNum){ const d = out[v.date]; const k = d && Object.keys(d)[0]; if(k) d[k].nums.push(v.ticketNum); }
      if((v.rectificativa.fecha||'').startsWith(año+'-')){ const d = out[v.rectificativa.fecha]; const k = d && Object.keys(d)[0]; if(k) d[k].nums.push(v.rectificativa.num); }
    });
    return out;
  }
  function libroIngresos(año){
    const rows = [[t('hr.libro.ingresos')+' '+año, (DB.business||{}).name||'', (DB.business||{}).cif||''], [],
      [t('common.date'), t('hr.libro.numTickets'), t('hr.libro.facturasDesdeHasta'), t('hr.libro.base'), t('hr.libro.tipoIva'), t('hr.libro.cuota'), t('hr.libro.total')]];
    const dias = ventasPorDiaYTipo(año);
    let tb=0, ti=0;
    Object.keys(dias).sort().forEach(d => Object.keys(dias[d]).sort((a,b)=>b-a).forEach(rate => {
      const g = dias[d][rate];
      // Un rango por serie (tickets, facturas completas, rectificativas).
      const porSerie = {};
      g.nums.forEach(x => { const k = String(x).split('-')[0]; (porSerie[k] = porSerie[k] || []).push(x); });
      const rangos = Object.keys(porSerie).sort().map(k => { const l = porSerie[k].sort(); return l[0] + (l.length > 1 ? ' – ' + l[l.length-1] : ''); }).join('; ');
      rows.push([d, g.n, rangos, n2(g.base), rate+'%', n2(g.iva), n2(g.base+g.iva)]);
      tb += g.base; ti += g.iva;
    }));
    // Ingresos que no pasan por el TPV, cada uno con su IVA.
    (DB.ge.otrosIngresos||[]).filter(o => (o.fecha||'').startsWith(año+'-')).sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(o => {
      const b = parseFloat(o.base)||0, pct = parseFloat(o.iva)||0;
      rows.push([o.fecha, '', `${t('hr.oi.tipo.'+o.tipo)}${o.concepto?' · '+o.concepto:''}`, n2(b), pct+'%', n2(b*pct/100), n2(b*(1+pct/100))]);
      tb += b; ti += b*pct/100;
    });
    for(let m=0;m<12;m++){
      const o = geOtrosIngresosMes(año, m);
      if(o.autoconsumo > 0.005){
        const fin = `${año}-${String(m+1).padStart(2,'0')}-${String(new Date(año, m+1, 0).getDate()).padStart(2,'0')}`;
        rows.push([fin, '', t('hr.oi.autoconsumo'), n2(o.autoconsumo), AUTOCONSUMO_IVA+'%', n2(o.autoconsumoIva), n2(o.autoconsumo+o.autoconsumoIva)]);
        tb += o.autoconsumo; ti += o.autoconsumoIva;
      }
    }
    rows.push([], [t('hr.libro.totalAño'), '', '', n2(tb), '', n2(ti), n2(tb+ti)]);
    return rows;
  }
  function libroGastos(año){
    const pf = fiscalPerfil().personaFisica;
    const rows = [[t('hr.libro.gastos')+' '+año, (DB.business||{}).name||'', (DB.business||{}).cif||''], [],
      [t('common.date'), t('hr.libro.numFactura'), t('common.supplier'), t('hr.libro.nif'), t('hr.libro.concepto'), t('hr.libro.base'), t('hr.libro.tipoIva'), t('hr.libro.cuota'), t('hr.libro.retencion'), t('hr.libro.total')]];
    const lineas = [];
    for(let m=0;m<12;m++){
      variablesMes(m, año).forEach(v => {
        const base = parseFloat(v.importe)||0, pct = parseFloat(v.iva)||0;
        lineas.push([v.fecha||'', v.numFactura||'', v.proveedor||'', v.nifProveedor || nifDeProveedor(v.proveedor), variableCategoryLabel(v.categoria), n2(base), pct+'%', n2(base*pct/100), 0, n2(base*(1+pct/100))]);
      });
      // Gastos fijos con la foto de ESE mes (histórico), y cada uno el mes
      // de su factura: uno mensual, cada mes; un seguro anual, una sola
      // línea por el importe entero el mes en que se paga — que es lo que
      // el gestor casa con la factura real.
      const ultimo = `${año}-${String(m+1).padStart(2,'0')}-${String(new Date(año, m+1, 0).getDate()).padStart(2,'0')}`;
      (geFijosItemsForMonth(año, m) || gfItemsActuales()).forEach(g => {
        if(pf && g.titular) return;
        if(!gfPagaEnMes(g, año, m)) return;
        const base = parseFloat(g.importe)||0, pct = g.c==='PERSONAL' ? 0 : (parseFloat(g.iva)||0);
        if(!(base > 0)) return;
        const r = GF_RETENCIONES[g.retencion];
        const ret = (r && g.c !== 'PERSONAL') ? base * r.pct/100 : 0;
        const fecha = g.periodicidadMeses > 1 ? `${año}-${String(m+1).padStart(2,'0')}-01` : ultimo;
        lineas.push([fecha, '', g.proveedor||'', g.nifProveedor||'', gfConceptLabel(g.nombre)+(g.c==='PERSONAL'?' ('+t('hr.libro.nomina')+')':''), n2(base), pct+'%', n2(base*pct/100), n2(ret), n2(base*(1+pct/100)-ret)]);
      });
      const com = comisionesMes(m, año);
      if(com > 0.005) lineas.push([ultimo, '', t('hr.libro.plataformas'), '', t('hr.lbl.deliveryCommissions'), n2(com), '', n2(ivaSoportadoComisionesMes(m, año)), 0, n2(com + ivaSoportadoComisionesMes(m, año))]);
      const am = geAmortizacionMes(año, m);
      if(am > 0.005) lineas.push([ultimo, '', '', '', t('hr.cdr.depreciation'), n2(am), '', 0, 0, n2(am)]);
      const it = geInteresesMes(año, m);
      if(it > 0.005) lineas.push([ultimo, '', '', '', t('hr.cdr.financialExpenses'), n2(it), '', 0, 0, n2(it)]);
    }
    lineas.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
    const tot = lineas.reduce((s,l)=>({b:s.b+l[5], c:s.c+l[7], r:s.r+l[8], t:s.t+l[9]}), {b:0,c:0,r:0,t:0});
    rows.push(...lineas, [], [t('hr.libro.totalAño'), '', '', '', '', n2(tot.b), '', n2(tot.c), n2(tot.r), n2(tot.t)]);
    return rows;
  }
  function libroBienesInversion(año){
    const rows = [[t('hr.libro.bienes')+' '+año, (DB.business||{}).name||'', (DB.business||{}).cif||''], [],
      [t('common.date'), t('hr.lbl.description'), t('hr.capex.tipoAmort'), t('hr.libro.valor'), t('hr.libro.coef'), t('hr.libro.amortAño'), t('hr.libro.amortAcum'), t('hr.libro.pendiente')]];
    capex().filter(c => c.fecha && c.fecha.slice(0,4) <= String(año)).sort((a,b)=>a.fecha.localeCompare(b.fecha)).forEach(c => {
      let delAño = 0, acum = 0;
      const [fy] = c.fecha.split('-').map(Number);
      for(let y=fy; y<=año; y++) for(let m=0;m<12;m++){ const a = capexAmortizacionMes(c, y, m); acum += a; if(y===año) delAño += a; }
      const valor = capexBaseAmortizable(c);
      rows.push([c.fecha, c.descripcion||'', t('hr.capex.tipo.'+(c.tipoAmort||'mobiliario')), n2(valor), capexEsEscasoValor(c) ? '100%' : capexCoefAmort(c)+'%', n2(delAño), n2(acum), n2(valor-acum)]);
    });
    return rows;
  }
  function resumenAño(año){
    const rows = [[t('hr.libro.resumen')+' '+año, (DB.business||{}).name||'', (DB.business||{}).cif||''], [], ['', 'T1', 'T2', 'T3', 'T4', t('hr.lbl.yearAbbrev')]];
    const porQ = f => { const q=[0,0,0,0]; for(let m=0;m<12;m++) q[Math.floor(m/3)] += f(m); return [...q.map(n2), n2(q.reduce((a,b)=>a+b,0))]; };
    rows.push([t('hr.libro.ivaRepercutido'), ...porQ(m=>ivaVentasMes(m,año)+geOtrosIngresosIvaMes(año,m))]);
    rows.push([t('hr.libro.ivaSoportado'), ...porQ(m=>ivaSoportadoComprasMes(m,año)+ivaSoportadoFijosMes(m,año)+ivaSoportadoCapexMes(m,año)+ivaSoportadoComisionesMes(m,año))]);
    rows.push([t('hr.libro.res303'), ...porQ(m=>ivaLiquidarMes(m,año))]);
    // Inversión del sujeto pasivo (Uber Eats y demás plataformas que
    // facturan desde fuera): el IVA se autoliquida y se deduce a la vez —
    // no cambia lo que se paga, pero tiene que figurar en el 303.
    const isp = porQ(m => { const mesStr = `${año}-${String(m+1).padStart(2,'0')}`; return ventasActivasDelMes(mesStr).filter(v=>v.plataforma && v.plataforma.isp && !v.plataforma.facturaReal).reduce((s,v)=>s+(parseFloat(v.comisionPlataforma)||0)*0.21,0); });
    if(isp[4] > 0.005) rows.push([t('hr.libro.isp'), ...isp]);
    const comidas = porQ(m => { const mesStr = `${año}-${String(m+1).padStart(2,'0')}`; return (DB.mermas||[]).filter(x=>x.motivo==='comidaPersonal' && (x.fecha||'').startsWith(mesStr)).reduce((s,x)=>s+(parseFloat(x.coste)||0),0); });
    if(comidas[4] > 0.005) rows.push([t('hr.libro.comidasPersonal'), ...comidas]);
    const ve = porQ(m=>geVariacionExistenciasMes(año,m));
    if(Math.abs(ve[4]) > 0.005) rows.push([t('hr.cdr.stockChange'), ...ve]);
    rows.push([t('hr.libro.res111'), ...porQ(m=>geModelo111ForMonth(año,m))]);
    rows.push([t('hr.libro.res115'), ...porQ(m=>geRetencionForMonth(año,m,'115'))]);
    const r123 = porQ(m=>retDividendosMes(m,año));
    if(r123[4] > 0.005) rows.push([t('hr.libro.res123'), ...r123]);
    const pc = [0,1,2,3].map(q => pagoACuentaTrimestre(q*3+2, año));
    const modelo = (pc.find(x=>x)||{}).modelo;
    if(modelo){
      // 202: tres pagos — abril (T2), octubre y diciembre (los dos en T4).
      const imp = pc.map(x => x ? x.importe : 0);
      rows.push([t('hr.te.pagoCuenta.'+modelo), ...imp.map(n2), n2(imp.reduce((a,b)=>a+b,0))]);
    }
    rows.push([t('hr.cdr.resultBeforeTax'), ...porQ(m=>resultadoAntesImpMes(m,año))]);
    // Comunidad de bienes: la renta se atribuye a cada comunero según su %
    // (arts. 87-89 LIRPF) y la comunidad lo informa en el modelo 184.
    if(fiscalPerfil().forma === 'cb'){
      const com = Array.isArray((DB.business||{}).comuneros) ? DB.business.comuneros : [];
      const suma = com.reduce((s,c)=>s+(parseFloat(c.pct)||0), 0);
      if(suma > 0){
        rows.push([], [t('hr.libro.res184')]);
        com.forEach(c => rows.push([`${c.nombre || '—'} (${parseFloat(c.pct)||0}%)`, ...porQ(m=>resultadoAntesImpMes(m,año)*(parseFloat(c.pct)||0)/suma)]));
      }
    }
    // 347: operaciones con un mismo proveedor de más de 3.005,06 € en el año,
    // IVA incluido, con su reparto por trimestres. Quedan fuera las que ya
    // llevan retención (el alquiler va en el 180).
    rows.push([], [t('hr.libro.res347')], [t('common.supplier'), t('hr.libro.nif'), 'T1', 'T2', 'T3', 'T4', t('hr.lbl.yearAbbrev')]);
    // Por NIF cuando lo hay (dos nombres del mismo proveedor son UNO), si no
    // por nombre. Compras + gastos fijos (luz, gas, teléfono, renting…
    // superan el umbral con facilidad), en el trimestre de cada factura.
    const prov = {};
    const sumar = (nombre, nif, q, importe) => {
      const k = nif || nombre;
      if(!k || nombre === 'SIN PROVEEDOR') return;
      if(!prov[k]) prov[k] = {nombre, nif, q:[0,0,0,0]};
      prov[k].q[q] += importe;
    };
    for(let m=0;m<12;m++){
      variablesMes(m, año).forEach(v => sumar(v.proveedor || '', v.nifProveedor || nifDeProveedor(v.proveedor), Math.floor(m/3), (parseFloat(v.importe)||0)*(1+(parseFloat(v.iva)||0)/100)));
      (geFijosItemsForMonth(año, m) || gfItemsActuales()).forEach(g => {
        if(g.c === 'PERSONAL' || g.retencion || !gfPagaEnMes(g, año, m)) return;
        sumar(g.proveedor || g.nombre, g.nifProveedor, Math.floor(m/3), (parseFloat(g.importe)||0)*(1+(parseFloat(g.iva)||0)/100));
      });
    }
    // Comisiones de delivery (Glovo, Uber Eats…): la plataforma nos factura su comisión, así que es una operación
    // CON ELLA y cuenta para el 347 como cualquier proveedor, con el IVA incluido. Solo la ESTIMACIÓN venta a venta:
    // si la factura real de la plataforma va en Gastos Variables, ya entró arriba y no se cuenta dos veces.
    // Con ISP (inversión del sujeto pasivo) la plataforma no repercute IVA: cuenta la base. Sin NIF de la
    // plataforma no se puede identificar: se avisa en la hoja de avisos (platformSinNifAviso).
    activeSales().filter(v => (v.date||'').startsWith(String(año)+'-') && v.plataforma && !v.plataforma.facturaReal && parseFloat(v.comisionPlataforma) > 0).forEach(v => {
      const q = Math.floor((parseInt(v.date.slice(5,7))-1)/3);
      const dp = (DB.business.deliveryPlatforms||[]).find(x => String(x.id) === String(v.plataforma.id));
      const imp = v.plataforma.isp ? comisionPlataformaNeta(v) : parseFloat(v.comisionPlataforma);
      sumar(v.plataforma.nombre || '—', (dp && dp.nif) || (DB.business.nifPlataformas || {})[v.plataforma.id] || '', q, imp);   // de una plataforma ya borrada queda su NIF
    });
    const lista = Object.values(prov).map(p => [p.nombre, p.nif, ...p.q.map(n2), n2(p.q.reduce((a,b)=>a+b,0))]).filter(r => r[6] > 3005.06).sort((a,b)=>b[6]-a[6]);
    if(lista.length) rows.push(...lista); else rows.push([t('hr.libro.sin347')]);
    // Clientes con factura completa por más de 3.005,06 € en el año: también
    // van en el 347 (ventas). Los tickets sin identificar al cliente, no.
    const cli = {};
    (DB.sales||[]).filter(v => v.facturaCompleta && v.status !== 'anulada' && (v.facturaCompleta.fecha||'').startsWith(año+'-')).forEach(v => {
      const f = v.facturaCompleta, k = f.nif || f.nombre;
      if(!cli[k]) cli[k] = {nombre:f.nombre, nif:f.nif, q:[0,0,0,0]};
      cli[k].q[Math.floor((parseInt(f.fecha.slice(5,7))-1)/3)] += parseFloat(v.total)||0;
    });
    const listaCli = Object.values(cli).map(p => [p.nombre, p.nif, ...p.q.map(n2), n2(p.q.reduce((a,b)=>a+b,0))]).filter(r => r[6] > 3005.06);
    if(listaCli.length) rows.push([], [t('hr.libro.res347Clientes')], ...listaCli);
    return rows;
  }
  function registroJornada(mes, año){
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;
    const rows = [[t('hr.libro.jornada')+' · '+getMeses()[mes]+' '+año, (DB.business||{}).name||'', (DB.business||{}).cif||''], [],
      [t('common.date'), t('hr.libro.empleado'), t('hr.libro.dni'), t('hr.libro.entrada'), t('hr.libro.salida'), t('hr.libro.horas'), t('hr.libro.editado')]];
    const hora = iso => iso ? new Date(iso).toLocaleTimeString(localeActual(), {hour:'2-digit', minute:'2-digit'}) : '';
    (DB.fichajes||[]).filter(f => (f.fecha||'').startsWith(mesStr)).sort((a,b)=>(a.fecha+a.entrada).localeCompare(b.fecha+b.entrada)).forEach(f => {
      const e = (DB.employees||[]).find(x => x.id === f.employeeId);
      rows.push([f.fecha, e ? e.name : (f.empleadoNombre||''), e ? (e.dni||e.nif||'') : (f.empleadoDni||''), hora(f.entrada), hora(f.salida), n2(fichajeHoras(f)), f.editado ? t('hr.libro.editadoDe').replace('${orig}', [hora(f.original&&f.original.entrada), hora(f.original&&f.original.salida)].join('–')) : '']);
    });
    return rows;
  }
  function descargarLibroGestor(tipo){
    const mes = parseInt(document.getElementById('exp-mes').value);
    const año = parseInt(document.getElementById('exp-anyo').value) || currentYear();
    const nombre = ((DB.business||{}).name||'negocio').replace(/[^\wÀ-ÿ-]+/g,'-');
    const tabla = {ingresos: () => libroIngresos(año), gastos: () => libroGastos(año), bienes: () => libroBienesInversion(año), resumen: () => resumenAño(año), jornada: () => registroJornada(mes, año)}[tipo];
    if(!tabla) return;
    const sufijo = tipo === 'jornada' ? `${año}-${String(mes+1).padStart(2,'0')}` : String(año);
    downloadCSV(tabla(), `${t('hr.libro.file.'+tipo)}-${nombre}-${sufijo}.csv`);
    showToast(t('msg.reportDownloaded'));
  }
  /* ============================================================
     PAQUETE PARA EL GESTOR (5/10)
     ============================================================
     Lo que un gestor necesita para trabajar sin teclear nada:
     - el PERIODO que él pide (mes, trimestre, año o unas fechas);
     - un Excel con una hoja por libro (cifras como números) y los mismos
       libros en CSV, para importarlos en su programa;
     - los libros con las columnas de los LIBROS REGISTRO de la AEAT
       (tipo de factura, serie, número, NIF, base, tipo, cuota…);
     - las FOTOS de las facturas de ese periodo, cada una con un nombre que
       dice qué es y enlazada desde su línea del libro;
     - un LÉEME que explica qué es cada cosa y qué criterio se ha seguido.
     Todo sale de las mismas funciones que la Cuenta de Resultados. */
  function periodoExport(){
    const tipo = document.getElementById('pg-tipo').value;
    const año = parseInt(document.getElementById('pg-anyo').value) || currentYear();
    const dd = (y,m,d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
    const finMes = (y,m) => dd(y, m, new Date(y, m+1, 0).getDate());
    if(tipo === 'mes'){ const m = parseInt(document.getElementById('pg-mes').value); return {desde: dd(año,m,1), hasta: finMes(año,m), etiqueta: `${año}-${String(m+1).padStart(2,'0')}`, nombre: `${getMeses()[m]} ${año}`}; }
    if(tipo === 'trimestre'){ const q = parseInt(document.getElementById('pg-trim').value); return {desde: dd(año,q*3,1), hasta: finMes(año,q*3+2), etiqueta: `${año}-${q+1}T`, nombre: `${q+1}T ${año}`}; }
    if(tipo === 'año') return {desde: dd(año,0,1), hasta: finMes(año,11), etiqueta: String(año), nombre: String(año)};
    const desde = document.getElementById('pg-desde').value, hasta = document.getElementById('pg-hasta').value;
    if(!desde || !hasta || desde > hasta) return null;
    return {desde, hasta, etiqueta: `${desde}_${hasta}`, nombre: `${desde} – ${hasta}`};
  }
  function mesesDelPeriodo(p){
    const out = [];
    let y = parseInt(p.desde.slice(0,4)), m = parseInt(p.desde.slice(5,7))-1;
    const yF = parseInt(p.hasta.slice(0,4)), mF = parseInt(p.hasta.slice(5,7))-1;
    while(y < yF || (y === yF && m <= mF)){ out.push({y, m}); m++; if(m > 11){ m = 0; y++; } }
    return out;
  }
  const enP = (p, f) => !!f && f >= p.desde && f <= p.hasta;
  const trimestreDe = f => `${Math.floor((parseInt(String(f).slice(5,7))-1)/3)+1}T`;
  const limpiarNombre = s => String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40);
  // Base e IVA de UNA venta por tipo, con su descuento.
  function ivaPorTipoVenta(v){
    const out = {}, porTipo = ivaDeTicketPorTipo(v);   // por ticket y tipo, redondeado (GG-025)
    Object.keys(porTipo).forEach(r => { out[r] = {base: porTipo[r].base, iva: porTipo[r].iva}; });
    return out;
  }
  const CAB_EMITIDAS = () => [t('pg.c.ejercicio'), t('pg.c.periodo'), t('pg.c.fecha'), t('pg.c.tipoFra'), t('pg.c.serie'), t('pg.c.numDesde'), t('pg.c.numHasta'), t('pg.c.concepto'), t('pg.c.nifDest'), t('pg.c.nombreDest'), t('hr.libro.base'), t('hr.libro.tipoIva'), t('hr.libro.cuota'), t('hr.libro.total'), t('pg.c.nTickets')];
  // Facturas EMITIDAS. Los tickets van en asiento resumen por día, serie y
  // tipo (F2, art. 63.4 RIVA); las facturas completas, una a una con el
  // cliente (F1); las rectificativas, una a una en su fecha (R5).
  function hojaEmitidas(p){
    const filas = [];
    const resumen = {};   // fecha|serie|tipo
    const resumenPlat = {};   // fecha|plataforma|tipo
    const push = (fecha, tipoFra, serie, desde, hasta, concepto, nif, nombre, base, rate, iva, n) =>
      filas.push([parseInt(fecha.slice(0,4)), trimestreDe(fecha), fecha, tipoFra, serie, desde, hasta, concepto, nif, nombre, n2(base), rate+'%', n2(iva), n2(base+iva), n]);
    (DB.sales||[]).forEach(v => {
      if(!v.date) return;
      const anuladaVieja = v.status === 'anulada' && !v.rectificativa;
      if(anuladaVieja) return;
      if(enP(p, v.date)){
        const grupos = ivaPorTipoVenta(v);
        // La señal ya tributó al cobrarla: se descuenta del día de la cena.
        if(v.senal > 0 && v.senalPagoFecha && diaLocalDe(v.senalPagoFecha) >= SENAL_IVA_DESDE){
          const g = grupos[10] = grupos[10] || {base:0, iva:0};
          g.base -= v.senal/1.1; g.iva -= v.senal - v.senal/1.1;
        }
        if(v.facturaCompleta){
          const f = v.facturaCompleta;
          const [serie, num] = String(f.num).split('-');
          Object.entries(grupos).forEach(([r,g]) => push(v.date, 'F1', serie, num, '', t('pg.concepto.completa').replace('${t}', v.ticketNum||''), f.nif, f.nombre, g.base, r, g.iva, 1));
        } else if(esVentaPlataformaManual(v)){
          // Ventas de una plataforma apuntadas en el cierre: NO son tickets del local (sin número ni serie T): un asiento
          // resumen por día, plataforma y tipo de IVA, aparte del resumen de tickets, para que el gestor las identifique.
          const nom = (v.plataforma && v.plataforma.nombre) || '—';
          Object.entries(grupos).forEach(([r,g]) => {
            const k = `${v.date}|${nom}|${r}`;
            const e = resumenPlat[k] = resumenPlat[k] || {fecha:v.date, nom, r, base:0, iva:0, n:0};
            e.base += g.base; e.iva += g.iva; e.n += ventaNTickets(v);
          });
        } else {
          const [serie, num] = String(v.ticketNum || v.facturaNum || '-').split('-');
          Object.entries(grupos).forEach(([r,g]) => {
            const k = `${v.date}|${serie}|${r}`;
            const e = resumen[k] = resumen[k] || {fecha:v.date, serie, r, base:0, iva:0, nums:[], n:0};
            e.base += g.base; e.iva += g.iva; e.n++; if(num) e.nums.push(num);
          });
        }
      }
      if(v.rectificativa && enP(p, v.rectificativa.fecha)){
        const [serie, num] = String(v.rectificativa.num).split('-');
        Object.entries(ivaPorTipoVenta(v)).forEach(([r,g]) => push(v.rectificativa.fecha, 'R5', serie, num, '', t('pg.concepto.rect').replace('${n}', v.rectificativa.rectifica), (v.facturaCompleta||{}).nif||'', (v.facturaCompleta||{}).nombre||'', -g.base, r, -g.iva, 1));
      }
    });
    Object.values(resumen).forEach(e => {
      const nums = e.nums.sort();
      push(e.fecha, 'F2', e.serie, nums[0]||'', nums.length > 1 ? nums[nums.length-1] : '', t('pg.concepto.resumen'), '', '', e.base, e.r, e.iva, e.n);
    });
    Object.values(resumenPlat).forEach(e => push(e.fecha, '—', '', '', '', gl({es:'Ventas por plataforma (asiento resumen del día): ', ca:'Vendes per plataforma (assentament resum del dia): ', en:'Platform sales (daily summary entry): '}) + e.nom, '', '', e.base, e.r, e.iva, e.n));
    // Señales cobradas (anticipos), otros ingresos y autoconsumo.
    (DB.reservations||[]).forEach(r => {
      const f = r.depositPagoFecha ? diaLocalDe(r.depositPagoFecha) : '';
      if(r.depositConfirmed && !r.depositNeedsRefund && f >= SENAL_IVA_DESDE && enP(p, f)){
        const tot = parseFloat(r.depositPagoImporte)||0;
        push(f, 'F2', '', '', '', t('pg.concepto.senal'), '', r.name||r.clienteNombre||'', tot/1.1, 10, tot - tot/1.1, 1);
      }
    });
    (ge().otrosIngresos||[]).filter(o => enP(p, o.fecha)).forEach(o => {
      const b = parseFloat(o.base)||0, pct = parseFloat(o.iva)||0;
      push(o.fecha, o.tipo === 'subvencion' ? '—' : 'F1', '', '', '', `${t('hr.oi.tipo.'+o.tipo)}${o.concepto?' · '+o.concepto:''}`, '', '', b, pct, b*pct/100, 1);
    });
    (ge().vales||[]).filter(v => v.tipo === 'univalente').forEach(v => {
      const tot = parseFloat(v.importe)||0, pct = parseFloat(v.iva)||0, b = tot/(1+pct/100);
      if(enP(p, v.fecha)) push(v.fecha, 'F2', '', v.codigo||'', '', t('pg.concepto.vale'), '', '', b, pct, tot-b, 1);
      if(enP(p, v.canjeFecha)) push(v.canjeFecha, '—', '', v.codigo||'', '', t('pg.concepto.valeCanje'), '', '', -b, pct, -(tot-b), 1);
    });
    mesesDelPeriodo(p).forEach(({y,m}) => {
      const o = geOtrosIngresosMes(y, m);
      const fin = `${y}-${String(m+1).padStart(2,'0')}-${String(new Date(y, m+1, 0).getDate()).padStart(2,'0')}`;
      if(o.autoconsumo > 0.005 && enP(p, fin)) push(fin, '—', '', '', '', t('hr.oi.autoconsumo'), '', '', o.autoconsumo, AUTOCONSUMO_IVA, o.autoconsumoIva, 1);
    });
    filas.sort((a,b) => String(a[2]).localeCompare(String(b[2])) || String(a[4]).localeCompare(String(b[4])));
    const tot = filas.reduce((s,f)=>({b:s.b+f[10], i:s.i+f[12]}), {b:0,i:0});
    return {nombre: t('pg.h.emitidas'), cabecera: 2, filas: [[t('pg.h.emitidas')+' · '+p.nombre], [], CAB_EMITIDAS(), ...filas, [], [t('hr.libro.totalAño'), '', '', '', '', '', '', '', '', '', tot.b, '', tot.i, tot.b+tot.i]]};
  }
  // Facturas RECIBIDAS: compras, gastos fijos (en el mes de su factura),
  // comisiones de plataformas e inversiones. Cada línea dice si hay foto y
  // cómo se llama el archivo dentro del paquete.
  function hojaRecibidas(p, fotos){
    const filas = [];
    const pf = fiscalPerfil().personaFisica;
    const foto = (facturaId, fecha, nombre, num, carpeta) => {
      if(!facturaId || !facturaAdjunta(facturaId)) return '';
      if(fotos.has(facturaId)) return fotos.get(facturaId).ruta;
      const f = facturaAdjunta(facturaId);
      const ext = f.dataUrl.startsWith('data:image') ? 'jpg' : (((f.name||'').match(/\.([a-z0-9]+)$/i)||[])[1] || 'pdf');
      const ruta = `facturas/${carpeta}/${fecha}_${limpiarNombre(nombre)||'factura'}${num?'_'+limpiarNombre(num):''}_${fotos.size+1}.${ext}`;
      fotos.set(facturaId, {ruta, dataUrl: f.dataUrl});
      return ruta;
    };
    const push = (fecha, num, nif, nombre, concepto, base, pct, cuota, deducible, ret, inversion, isp, archivo) =>
      filas.push([parseInt(fecha.slice(0,4)), trimestreDe(fecha), fecha, num, nif, nombre, concepto, n2(base), pct+'%', n2(cuota), n2(deducible), n2(ret), n2(base+cuota-ret), inversion ? 'S' : 'N', isp ? 'S' : 'N', archivo]);
    variablesActivos().filter(v => enP(p, v.fecha)).forEach(v => {
      const base = parseFloat(v.importe)||0, pct = parseFloat(v.iva)||0;
      push(v.fecha, v.numFactura||'', v.nifProveedor || nifDeProveedor(v.proveedor), v.proveedor||'', variableCategoryLabel(v.categoria), base, pct, base*pct/100, base*pct/100*deducPct(v)/100, 0, false, false, foto(v.facturaId, v.fecha, v.proveedor, v.numFactura, 'recibidas'));
    });
    mesesDelPeriodo(p).forEach(({y,m}) => {
      // Un mes futuro (o anterior a la actividad del negocio) no tiene facturas: antes el libro listaba el alquiler y la luz de diciembre
      // con fecha de diciembre en pleno noviembre, y el IVA soportado del libro no cuadraba con el de la hoja de impuestos.
      if(!geMesConActividad(y, m)) return;
      const fin = `${y}-${String(m+1).padStart(2,'0')}-${String(new Date(y, m+1, 0).getDate()).padStart(2,'0')}`;
      (geFijosItemsForMonth(y, m) || gfItemsActuales()).forEach(g => {
        if(g.c === 'PERSONAL' || !gfPagaEnMes(g, y, m)) return;
        const base = parseFloat(g.importe)||0, pct = parseFloat(g.iva)||0;
        if(!(base > 0)) return;
        const r = GF_RETENCIONES[g.retencion];
        const actual = fijos().find(x => x.id === g.id);
        const fecha = g.periodicidadMeses > 1 ? `${y}-${String(m+1).padStart(2,'0')}-01` : fin;
        push(fecha, '', g.nifProveedor||'', g.proveedor||'', gfConceptLabel(g.nombre), base, pct, base*pct/100, base*pct/100*deducPct(g)/100, r ? base*r.pct/100 : 0, false, false, actual ? foto(actual.facturaId, fecha, g.proveedor||g.nombre, '', 'recibidas') : '');
      });
      // Comisiones de plataformas (estimadas venta a venta).
      const mesStr = `${y}-${String(m+1).padStart(2,'0')}`;
      const porPlat = {};
      activeSales().filter(v => (v.date||'').startsWith(mesStr) && v.plataforma && !v.plataforma.facturaReal && v.comisionPlataforma).forEach(v => {
        const k = v.plataforma.nombre || '—';
        const e = porPlat[k] = porPlat[k] || {base:0, pct: parseFloat(v.plataforma.ivaPct)||0, isp: !!v.plataforma.isp};
        e.base += comisionPlataformaNeta(v);
      });
      Object.entries(porPlat).forEach(([nombre, e]) => {
        if(!enP(p, fin)) return;
        const cuota = e.isp ? e.base*0.21 : e.base*e.pct/100;
        push(fin, '', '', nombre, t('pg.concepto.comision'), e.base, e.isp ? 21 : e.pct, cuota, cuota, 0, false, e.isp, '');
      });
    });
    capex().filter(c => enP(p, c.fecha)).forEach(c => {
      const base = parseFloat(c.importe)||0, pct = parseFloat(c.iva)||0, cuota = base*pct/100;
      push(c.fecha, c.numFactura||'', c.nifProveedor||'', c.proveedor||'', c.descripcion||'', base, pct, cuota, cuota*capexIvaDeduciblePct(c), 0, true, false, foto(c.facturaId, c.fecha, c.descripcion, '', 'inversiones'));
    });
    filas.sort((a,b) => String(a[2]).localeCompare(String(b[2])));
    const tot = filas.reduce((s,f)=>({b:s.b+f[7], c:s.c+f[9], d:s.d+f[10], r:s.r+f[11]}), {b:0,c:0,d:0,r:0});
    const cab = [t('pg.c.ejercicio'), t('pg.c.periodo'), t('pg.c.fecha'), t('hr.libro.numFactura'), t('pg.c.nifEmisor'), t('pg.c.nombreEmisor'), t('hr.libro.concepto'), t('hr.libro.base'), t('hr.libro.tipoIva'), t('hr.libro.cuota'), t('pg.c.deducible'), t('hr.libro.retencion'), t('hr.libro.total'), t('pg.c.inversion'), t('pg.c.isp'), t('pg.c.archivo')];
    return {nombre: t('pg.h.recibidas'), cabecera: 2, filas: [[t('pg.h.recibidas')+' · '+p.nombre], [], cab, ...filas, [], [t('hr.libro.totalAño'), '', '', '', '', '', '', tot.b, '', tot.c, tot.d, tot.r]]};
  }
  // Nóminas y Seguridad Social del periodo, por concepto y mes.
  function hojaPersonal(p){
    const pf = fiscalPerfil().personaFisica;
    const filas = [];
    mesesDelPeriodo(p).forEach(({y,m}) => {
      if(!geMesConActividad(y, m)) return;   // ni nóminas de meses que aún no han llegado
      (geFijosItemsForMonth(y, m) || gfItemsActuales()).filter(g => g.c === 'PERSONAL').forEach(g => {
        const act = fijos().find(x => x.id === g.id) || {};
        const coste = gfMonthlyImporte(g);
        // A4-B2: bruto, SS e IRPF salen de la MISMA foto que el coste (antes, del gasto de hoy: dos momentos en una fila).
        let nom;
        if(g.sueldoBruto != null) nom = {bruto: g.sueldoBruto * (g.pagas||12)/12 * ((g.mesesActivos >= 1 && g.mesesActivos < 12) ? g.mesesActivos/12 : 1), ss: g.ssEmpresa, irpf: g.irpfMensual};
        else {
          const b0 = act.sueldoBruto ? act.sueldoBruto * (act.pagas||12)/12 : 0, tot0 = b0 + (act.ssEmpresa||0), k = tot0 > 0 ? coste / tot0 : 1;
          nom = {bruto: b0 * k, ss: (act.ssEmpresa||0) * k, irpf: (act.irpfMensual||0) * k};
        }
        filas.push([`${y}-${String(m+1).padStart(2,'0')}`, gfConceptLabel(g.nombre), g.titular ? (pf ? t('pg.titularNoGasto') : t('pg.titularNomina')) : '', nom.bruto || '', nom.ss || '', nom.irpf || '', coste]);
      });
      const exExtras = geExtrasPersonalMes(y, m);
      if(exExtras) filas.push([`${y}-${String(m+1).padStart(2,'0')}`, gl({es:'Horas extra y pluses', ca:'Hores extra i pluses', en:'Overtime and bonuses'}), '', '', '', geExtrasIrpfMes(y, m), exExtras]);
      const ajBajas = geBajasAjusteMes(y, m), ajBajasIrpf = geBajasIrpfAjusteMes(y, m);
      if(ajBajas || ajBajasIrpf) filas.push([`${y}-${String(m+1).padStart(2,'0')}`, gl({es:'Ajuste por bajas (excedencia, nacimiento, IT)', ca:'Ajust per baixes (excedència, naixement, IT)', en:'Leave adjustment (unpaid leave, birth, sick leave)'}), '', '', '', ajBajasIrpf || '', ajBajas || '']);
      filas.push([`${y}-${String(m+1).padStart(2,'0')}`, t('hr.cdr.irpfToDeposit'), '', '', '', geModelo111ForMonth(y, m), '']);
    });
    return {nombre: t('pg.h.personal'), cabecera: 2, filas: [[t('pg.h.personal')+' · '+p.nombre], [], [t('common.month'), t('hr.libro.concepto'), '', t('pg.c.brutoMes'), t('hr.gf.companySs'), t('hr.gf.irpfWithheld'), t('hr.gf.totalCompanyCost')], ...filas]};
  }
  // Cuenta de resultados del periodo (misma estructura que en pantalla).
  function hojaResultados(p){
    const ms = mesesDelPeriodo(p);
    const S = f => ms.reduce((s,{y,m}) => s + f(m, y), 0);
    const fac = S((m,y)=>facturacionNetaMes(m,y)), oi = S((m,y)=>geOtrosIngresosNetoMes(y,m));
    const compras = S((m,y)=>totalVariablesNetoMes(m,y)), ve = S((m,y)=>geVariacionExistenciasMes(y,m));
    const pers = S((m,y)=>gePersonalDeducibleForMonth(y,m)), otros = S((m,y)=>geTotalGFNetoForMonth(y,m)), com = S((m,y)=>comisionesMes(m,y));
    const amort = S((m,y)=>geAmortizacionMes(y,m)), inter = S((m,y)=>geInteresesMes(y,m));
    const ebitda = fac + oi - compras - ve - pers - otros - com, bai = ebitda - amort - inter, imp = S((m,y)=>impuestoMes(m,y));
    const L = (k, v) => [t(k), v];
    return {nombre: t('pg.h.resultados'), cabecera: 2, filas: [[t('pg.h.resultados')+' · '+p.nombre], [], [t('hr.lbl.concept'), '€'],
      L('hr.cdr.netRevenue', fac), L('hr.cdr.otherIncome', oi), L('hr.lbl.variableExpensesNoVat', -compras), L('hr.cdr.stockChange', -ve),
      L('hr.cdr.personal', -pers), L('hr.cdr.otherOperating', -otros), L('hr.lbl.deliveryCommissions', -com), L('hr.res.operatingEbitda', ebitda),
      L('hr.cdr.depreciation', -amort), L('hr.cdr.operatingResult', ebitda - amort), L('hr.cdr.financialExpenses', -inter),
      L('hr.cdr.resultBeforeTax', bai), [t('hr.cdr.profitTax')+' ('+t('pg.provision')+')', -imp], L('hr.cdr.netResult', bai - imp)]};
  }
  // Impuestos del periodo por trimestre: lo que el gestor coteja con sus
  // modelos. Si el periodo es el año entero, también el resumen anual (347…).
  function hojaImpuestos(p){
    const ms = mesesDelPeriodo(p);
    const qs = [...new Set(ms.map(({y,m}) => `${y}-${Math.floor(m/3)+1}T`))];
    const porQ = f => qs.map(q => ms.filter(({y,m}) => `${y}-${Math.floor(m/3)+1}T` === q).reduce((s,{y,m}) => s + f(m,y), 0));
    const fila = (lbl, f) => { const v = porQ(f); return [lbl, ...v, v.reduce((a,b)=>a+b,0)]; };
    const filas = [
      fila(t('hr.libro.ivaRepercutido'), (m,y)=>ivaVentasMes(m,y)+geOtrosIngresosIvaMes(y,m)),
      fila(t('hr.libro.ivaSoportado'), (m,y)=>ivaSoportadoComprasMes(m,y)+ivaSoportadoFijosMes(m,y)+ivaSoportadoCapexMes(m,y)+ivaSoportadoComisionesMes(m,y)),
      fila(t('hr.libro.res303'), (m,y)=>ivaLiquidarMes(m,y)),
      fila(t('hr.libro.res111'), (m,y)=>geModelo111ForMonth(y,m)),
      fila(t('hr.libro.res115'), (m,y)=>geRetencionForMonth(y,m,'115')),
      fila(t('hr.libro.res123'), (m,y)=>retDividendosMes(m,y)),
    ];
    const pcs = qs.map(q => { const [y, n] = [parseInt(q), parseInt(q.slice(5))]; return pagoACuentaTrimestre((n-1)*3+2, y); });
    const modelo = (pcs.find(x=>x)||{}).modelo;
    if(modelo){ const v = pcs.map(x => x ? x.importe : 0); filas.push([t('hr.te.pagoCuenta.'+modelo), ...v, v.reduce((a,b)=>a+b,0)]); }
    return {nombre: t('pg.h.impuestos'), cabecera: 2, filas: [[t('pg.h.impuestos')+' · '+p.nombre], [], ['', ...qs, t('hr.lbl.yearAbbrev')], ...filas.filter(f => Math.abs(f[f.length-1]) > 0.005 || f === filas[2])]};
  }
  function hojaJornada(p){
    const hora = iso => iso ? new Date(iso).toLocaleTimeString(localeActual(), {hour:'2-digit', minute:'2-digit'}) : '';
    const filas = (DB.fichajes||[]).filter(f => enP(p, f.fecha)).sort((a,b)=>(a.fecha+a.entrada).localeCompare(b.fecha+b.entrada)).map(f => {
      const e = (DB.employees||[]).find(x => x.id === f.employeeId);
      return [f.fecha, e ? e.name : (f.empleadoNombre||''), e ? (e.dni||e.nif||'') : (f.empleadoDni||''), hora(f.entrada), hora(f.salida), Math.round(fichajeHoras(f)*100)/100, f.editado ? t('hr.libro.editadoDe').replace('${orig}', [hora(f.original&&f.original.entrada), hora(f.original&&f.original.salida)].join('–')) : ''];
    });
    return {nombre: t('hr.libro.jornada'), cabecera: 2, filas: [[t('hr.libro.jornada')+' · '+p.nombre], [], [t('common.date'), t('hr.libro.empleado'), t('hr.libro.dni'), t('hr.libro.entrada'), t('hr.libro.salida'), t('hr.libro.horas'), t('hr.libro.editado')], ...filas]};
  }
  // IVA POR TIPO y trimestre (lo que pide el modelo 303: base y cuota de cada tipo, repercutido y soportado deducible). Sale de las MISMAS
  // filas que los dos libros de facturas, así que lo que el gestor suma aquí coincide con lo que ve en ellos.
  function hojaIvaPorTipo(hE, hR){
    const num = v => parseFloat(String(v).replace('%','').replace(',','.')) || 0;
    const datos = h => { const i = h.filas.findIndex(f => f && f[0] === t('pg.c.ejercicio')); const fin = h.filas.findIndex((f, k) => k > i && (!f || f.length === 0)); return h.filas.slice(i + 1, fin < 0 ? undefined : fin); };
    const rep = {}, sop = {}, add = (o, q, tipo, base, cuota) => { const k = q + '|' + tipo; (o[k] = o[k] || {q, tipo, base: 0, cuota: 0}); o[k].base += base; o[k].cuota += cuota; };
    datos(hE).forEach(f => add(rep, f[1], num(f[11]), num(f[10]), num(f[12])));
    datos(hR).forEach(f => { if(f[14] === 'S') return; add(sop, f[1], num(f[8]), num(f[7]), num(f[10])); });   // ISP (UE): ni se repercute ni se deduce aquí, va por su casilla
    const periodos = [...new Set([...Object.values(rep), ...Object.values(sop)].map(x => x.q))].sort();
    const orden = (a, b) => b.tipo - a.tipo;
    const filas = [];
    const L = {rep: gl({es:'IVA repercutido (ventas y otros ingresos)', ca:'IVA repercutit (vendes i altres ingressos)', en:'Output VAT (sales and other income)'}), sop: gl({es:'IVA soportado deducible (compras, fijos, inversiones)', ca:'IVA suportat deduïble (compres, fixos, inversions)', en:'Deductible input VAT (purchases, fixed costs, investments)'}), res: gl({es:'Resultado: repercutido − soportado deducible', ca:'Resultat: repercutit − suportat deduïble', en:'Result: output − deductible input'})};
    let totRep = 0, totSop = 0;
    periodos.forEach(q => {
      const r = Object.values(rep).filter(x => x.q === q).sort(orden), so = Object.values(sop).filter(x => x.q === q).sort(orden);
      r.forEach(x => filas.push([q, L.rep, x.tipo + '%', x.base, x.cuota])); so.forEach(x => filas.push([q, L.sop, x.tipo + '%', x.base, x.cuota]));
      const cr = r.reduce((a, x) => a + x.cuota, 0), cs = so.reduce((a, x) => a + x.cuota, 0); totRep += cr; totSop += cs;
      filas.push([q, L.res, '', '', cr - cs]);
    });
    filas.push([], [gl({es:'AÑO / PERIODO', ca:'ANY / PERÍODE', en:'YEAR / PERIOD'}), L.res, '', '', totRep - totSop]);
    return {nombre: gl({es:'IVA por tipo (303)', ca:'IVA per tipus (303)', en:'VAT by rate (303)'}), cabecera: 2, filas: [[gl({es:'IVA por tipo y trimestre', ca:'IVA per tipus i trimestre', en:'VAT by rate and quarter'})], [], [t('pg.c.periodo'), t('hr.libro.concepto'), t('hr.libro.tipoIva'), t('hr.libro.base'), t('hr.libro.cuota')], ...filas]};
  }
  // AVISOS antes de enviar: lo que un gestor tendría que reclamar al cliente (NIF, números de factura, fotos, meses sin cerrar…).
  function hojaAvisos(p, hE, hR){
    const b = DB.business || {};
    const datos = h => { const i = h.filas.findIndex(f => f && f[0] === t('pg.c.ejercicio')); const fin = h.filas.findIndex((f, k) => k > i && (!f || f.length === 0)); return h.filas.slice(i + 1, fin < 0 ? undefined : fin); };
    const rec = datos(hR).filter(f => f[6] !== t('pg.concepto.comision')), emi = datos(hE);
    const av = [];
    const poner = (n, txtEs, txtCa, txtEn, queHacer) => { if(n > 0) av.push([gl({es:txtEs, ca:txtCa, en:txtEn}), n, gl(queHacer)]); };
    poner(b.cif ? 0 : 1, 'El negocio no tiene NIF', 'El negoci no té NIF', 'The business has no tax ID', {es:'Mi Negocio → Contacto → CIF/NIF', ca:'El Meu Negoci → Contacte → CIF/NIF', en:'My Business → Contact → Tax ID'});
    poner(!b.formaJuridica ? 1 : 0, 'Falta la forma jurídica', 'Falta la forma jurídica', 'Legal form missing', {es:'La fija quien da el alta en GastroGoan', ca:'La fixa qui dona l\'alta a GastroGoan', en:'Set by whoever signs you up in GastroGoan'});
    poner(rec.filter(f => !f[4]).length, 'Facturas recibidas sin NIF del proveedor', 'Factures rebudes sense NIF del proveïdor', 'Received invoices without supplier tax ID', {es:'Ábrelas en Gastos y apunta el NIF (se recuerda por proveedor)', ca:'Obre-les a Despeses i apunta el NIF (es recorda per proveïdor)', en:'Open them in Expenses and enter the tax ID (remembered per supplier)'});
    poner(rec.filter(f => !f[3]).length, 'Facturas recibidas sin número de factura', 'Factures rebudes sense número de factura', 'Received invoices without invoice number', {es:'Apunta el número que figura en la factura del proveedor', ca:'Apunta el número que figura a la factura del proveïdor', en:'Enter the number printed on the supplier invoice'});
    poner(rec.filter(f => !f[15]).length, 'Facturas recibidas sin foto o PDF', 'Factures rebudes sense foto o PDF', 'Received invoices without photo or PDF', {es:'Adjunta la factura (Gastos o dentro del pedido)', ca:'Adjunta la factura (Despeses o dins de la comanda)', en:'Attach the invoice (Expenses or inside the order)'});
    poner(emi.filter(f => f[3] === 'F1' && !f[8]).length, 'Facturas completas sin NIF del cliente', 'Factures completes sense NIF del client', 'Full invoices without customer tax ID', {es:'Una factura completa exige el NIF del cliente', ca:'Una factura completa exigeix el NIF del client', en:'A full invoice requires the customer tax ID'});
    const sinCerrar = mesesDelPeriodo(p).filter(({y, m}) => new Date(y, m + 1, 0) < new Date() && !isMonthClosed(y, m)).length;
    poner(sinCerrar, 'Meses ya terminados sin cerrar', 'Mesos ja acabats sense tancar', 'Finished months not closed', {es:'Tesorería → Cerrar mes, para que nada se modifique tras presentar', ca:'Tresoreria → Tancar mes, perquè res es modifiqui després de presentar', en:'Treasury → Close month, so nothing changes after filing'});
    const platSinNif = [...new Set(activeSales().filter(v => enP(p, v.date) && v.plataforma && !v.plataforma.facturaReal && parseFloat(v.comisionPlataforma) > 0).map(v => {
      const dp = (b.deliveryPlatforms||[]).find(x => String(x.id) === String(v.plataforma.id));
      return (dp && dp.nif) ? null : (v.plataforma.nombre || '—');
    }).filter(Boolean))];
    poner(platSinNif.length, 'Plataformas de delivery sin NIF (su comisión no sale en el 347)', 'Plataformes de delivery sense NIF (la seva comissió no surt al 347)', 'Delivery platforms without tax ID (their commission is missing from form 347)', {es:'Mi Negocio → Plataformas → NIF o CIF de cada una', ca:'El Meu Negoci → Plataformes → NIF o CIF de cadascuna', en:'My Business → Platforms → tax ID of each one'});
    // Módulos: la app NO comprueba el límite de exclusión (la cifra no está verificada en el BOE) y las subvenciones
    // no entran en el rendimiento de módulos (calcularModulos no las lee). Se avisa; no se corrige ni se inventa un límite.
    if(modulosAplica()){
      poner(1, 'Módulos: la app no comprueba el límite de exclusión del año', 'Mòduls: l\'app no comprova el límit d\'exclusió de l\'any', 'Modules: the app does not check the exclusion limit for the year', {es:'Compara tu facturación del año con el límite vigente con tu gestor', ca:'Compara la teva facturació de l\'any amb el límit vigent amb la teva gestoria', en:'Check the year\'s turnover against the limit in force with your accountant'});
      poner((DB.ge.otrosIngresos||[]).filter(o => o.tipo === 'subvencion' && enP(p, o.fecha)).length, 'Subvenciones en módulos: no entran en el rendimiento de módulos', 'Subvencions en mòduls: no entren al rendiment de mòduls', 'Grants under modules: not part of the modules income', {es:'Confirma con tu gestor cómo tratarlas', ca:'Confirma amb la teva gestoria com tractar-les', en:'Confirm with your accountant how to treat them'});
    }
    let sinIva = 0; activeSales().filter(v => enP(p, v.date)).forEach(v => (v.items || []).forEach(l => { if(l.ivaPct == null) sinIva++; }));
    poner(sinIva, 'Líneas de venta sin IVA propio (se aplicó el IVA por defecto)', 'Línies de venda sense IVA propi (s\'ha aplicat l\'IVA per defecte)', 'Sales lines without their own VAT (default VAT applied)', {es:'Elige el IVA de esos platos en Oferta', ca:'Tria l\'IVA d\'aquests plats a Oferta', en:'Set the VAT of those dishes in Menu Offering'});
    const cab = [gl({es:'Aviso', ca:'Avís', en:'Warning'}), gl({es:'Cuántos', ca:'Quants', en:'How many'}), gl({es:'Qué hacer', ca:'Què fer', en:'What to do'})];
    return {nombre: gl({es:'Avisos', ca:'Avisos', en:'Warnings'}), cabecera: 2, filas: [[gl({es:'Avisos antes de presentar', ca:'Avisos abans de presentar', en:'Warnings before filing'})], [], cab, ...(av.length ? av : [[gl({es:'Sin avisos: los libros están completos.', ca:'Sense avisos: els llibres són complets.', en:'No warnings: the books are complete.'}), 0, '']])]};
  }
  // Prefijos del NIF-IVA de los países de la UE (España fuera: es el propio país). Grecia usa «EL».
  const UE_NIF_PREFIJOS = ['AT','BE','BG','CY','CZ','DE','DK','EE','EL','FI','FR','HR','HU','IE','IT','LT','LU','LV','MT','NL','PL','PT','RO','SE','SI','SK'];
  // Devuelve el prefijo UE del NIF-IVA, o null. Sin NIF no se sabe de dónde es: NO se supone nada.
  function nifPrefijoUE(nif){
    const s = String(nif||'').replace(/[\s.\-]/g,'').toUpperCase();
    const pre = s.slice(0,2);
    return (UE_NIF_PREFIJOS.includes(pre) && /^[A-Z]{2}[0-9A-Z]{2,}$/.test(s)) ? pre : null;
  }
  // 349 (operaciones intracomunitarias): compras a proveedores con NIF-IVA de otro país de la UE, base SIN IVA por
  // trimestre, sacadas de la hoja de facturas recibidas (las mismas filas que ven los libros). Incluye bienes y
  // servicios (ISP): la app no distingue unos de otros, y el umbral y las casillas los confirma el gestor.
  function hoja349(hR){
    const datos = h => { const i = h.filas.findIndex(f => f && f[0] === t('pg.c.ejercicio')); const fin = h.filas.findIndex((f, k) => k > i && (!f || f.length === 0)); return h.filas.slice(i + 1, fin < 0 ? undefined : fin); };
    const rows = datos(hR).filter(f => f[6] !== t('pg.concepto.comision'));
    const por = {}, qs = new Set();
    let sinNif = 0;
    rows.forEach(f => {
      if(!f[4]) { sinNif++; return; }        // sin NIF-IVA no sabemos si es de la UE: se avisa, no se supone
      if(!nifPrefijoUE(f[4])) return;        // español u otro país: no es 349
      const nif = String(f[4]).replace(/[\s.\-]/g,'').toUpperCase();
      (por[nif] = por[nif] || {nombre: f[5] || '', nif, q: {}});
      por[nif].q[f[1]] = (por[nif].q[f[1]] || 0) + (parseFloat(f[7]) || 0);
      qs.add(f[1]);
    });
    const trim = [...qs].sort();
    const filas = Object.values(por).sort((a,b) => a.nombre.localeCompare(b.nombre)).map(x => {
      const v = trim.map(q => n2(x.q[q] || 0));
      return [x.nombre, x.nif, ...v, n2(v.reduce((a,b)=>a+b,0))];
    });
    const titulo = gl({es:'Operaciones intracomunitarias (349)', ca:'Operacions intracomunitàries (349)', en:'Intra-EU operations (349)'});
    const cab = [gl({es:'Proveedor', ca:'Proveïdor', en:'Supplier'}), gl({es:'NIF-IVA', ca:'NIF-IVA', en:'VAT ID'}), ...trim, t('hr.lbl.yearAbbrev')];
    const cuerpo = filas.length ? filas : [[gl({es:'Sin compras a proveedores de otros países de la UE en el periodo.', ca:'Cap compra a proveïdors d\'altres països de la UE en el període.', en:'No purchases from suppliers in other EU countries in the period.'})]];
    const avisos = sinNif ? [[], [gl({es:'Facturas sin NIF-IVA (no se sabe si son de la UE, no entran aquí)', ca:'Factures sense NIF-IVA (no se sap si són de la UE, no entren aquí)', en:'Invoices without VAT ID (unknown whether EU, not included here)'}), sinNif]] : [];
    return {nombre: titulo, cabecera: 2, filas: [[titulo], [gl({es:'Base sin IVA. Pendiente de revisar con el gestor: umbral y casillas del 349.', ca:'Base sense IVA. Pendent de revisar amb la gestoria: llindar i caselles del 349.', en:'Base excluding VAT. Pending review with your accountant: threshold and boxes of form 349.'})], [], cab, ...cuerpo, ...avisos]};
  }
  function csvDeFilas(filas){
    const cel = v => {
      if(typeof v === 'number') return (Math.round(v*100)/100).toFixed(2).replace('.', ',');
      const s = String(v ?? '');
      return /[;"\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
    };
    return '﻿' + filas.map(r => (r||[]).map(cel).join(';')).join('\r\n');
  }
  async function construirPaqueteGestor(){
    const p = periodoExport();
    if(!p){ showToast(t('pg.periodoMal')); return null; }
    const incl = id => { const el = document.getElementById(id); return !el || el.checked; };
    const b = DB.business || {};
    const fotos = new Map();
    const hojas = [];
    // Las dos hojas de facturas se construyen SIEMPRE (el IVA por tipo y los avisos salen de ellas), pero solo se incluyen las marcadas.
    const hEmit = hojaEmitidas(p), hRec = hojaRecibidas(p, incl('pg-i-fotos') ? fotos : new Map());
    if(incl('pg-i-emitidas')) hojas.push(hEmit);
    if(incl('pg-i-recibidas')) hojas.push(hRec);
    if(incl('pg-i-resultados')) hojas.push(hojaResultados(p));
    if(incl('pg-i-impuestos')){
      hojas.push(hojaImpuestos(p));
      hojas.push(hojaIvaPorTipo(hEmit, hRec));
      hojas.push(hoja349(hRec));
      const y0 = parseInt(p.desde.slice(0,4));
      if(p.desde === `${y0}-01-01` && p.hasta === `${y0}-12-31`) hojas.push({nombre: t('hr.libro.resumen'), cabecera: 2, filas: resumenAño(y0)});
    }
    if(incl('pg-i-bienes')) hojas.push({nombre: t('hr.libro.bienes'), cabecera: 2, filas: libroBienesInversion(parseInt(p.hasta.slice(0,4)))});
    if(incl('pg-i-personal')) hojas.push(hojaPersonal(p));
    if(incl('pg-i-jornada')) hojas.push(hojaJornada(p));
    if(!hojas.length){ showToast(t('pg.nada')); return null; }
    hojas.push(hojaAvisos(p, hEmit, hRec));
    // Facturas sueltas sin asignar todavía: van aparte, para que no se pierdan.
    if(incl('pg-i-fotos')) (DB.facturasSueltas||[]).forEach((id, i) => {
      const f = facturaAdjunta(id);
      if(!f || fotos.has(id)) return;
      const ext = f.dataUrl.startsWith('data:image') ? 'jpg' : (((f.name||'').match(/\.([a-z0-9]+)$/i)||[])[1] || 'pdf');
      fotos.set(id, {ruta: `facturas/sin_asignar/${limpiarNombre(f.name)||'factura'}_${i+1}.${ext}`, dataUrl: f.dataUrl});
    });
    const neg = limpiarNombre(b.name) || 'negocio';
    const archivos = [];
    const xlsx = new Uint8Array(await construirXlsx(hojas).arrayBuffer());
    archivos.push({name: `contabilidad_${neg}_${p.etiqueta}.xlsx`, bytes: xlsx});
    hojas.forEach((h,i) => archivos.push({name: `csv/${String(i+1).padStart(2,'0')}_${limpiarNombre(h.nombre)}.csv`, bytes: new TextEncoder().encode(csvDeFilas(h.filas))}));
    fotos.forEach(f => archivos.push({name: f.ruta, bytes: dataUrlToBytes(f.dataUrl)}));
    const forma = {autonomo: t('mn.fiscal.autonomo'), cb: t('mn.fiscal.cb'), sociedad: t('mn.fiscal.sociedad'), cooperativa: t('mn.fiscal.cooperativa')}[b.formaJuridica] || '—';
    const leeme = t('pg.leeme')
      .replace('${negocio}', b.name||'').replace('${nif}', b.cif||'—').replace('${periodo}', p.nombre)
      .replace('${desde}', p.desde).replace('${hasta}', p.hasta)
      .replace('${forma}', forma + (b.regimenFiscal ? ' · ' + b.regimenFiscal : ''))
      .replace('${fotos}', String(fotos.size)).replace('${fecha}', new Date().toLocaleString(localeActual()));
    archivos.push({name: 'LEEME.txt', bytes: new TextEncoder().encode('﻿' + leeme)});
    return {blob: construirZip(archivos), nombre: `gestor_${neg}_${p.etiqueta}.zip`, p, fotos: fotos.size};
  }
  async function descargarPaqueteGestor(){
    const r = await construirPaqueteGestor();
    if(!r) return;
    await guardarArchivo(r.blob, r.nombre);
    showToast(t('pg.ok').replace('${n}', r.fotos));
  }
  // Compartir: en el móvil abre WhatsApp, Gmail… con el ZIP ADJUNTO. Donde
  // el navegador no sabe compartir archivos, se descarga y se abre el correo
  // al gestor ya escrito, recordando adjuntarlo.
  async function compartirPaqueteGestor(){
    const r = await construirPaqueteGestor();
    if(!r) return;
    const b = DB.business || {};
    const email = (document.getElementById('pg-email').value||'').trim();
    if(email){ b.gestorEmail = email; saveDB(); }
    const asunto = t('pg.asunto').replace('${negocio}', b.name||'').replace('${periodo}', r.p.nombre);
    try{
      const file = new File([r.blob], r.nombre, {type:'application/zip'});
      if(navigator.canShare && navigator.canShare({files:[file]})){
        await navigator.share({files:[file], title: asunto, text: t('pg.cuerpo').replace('${periodo}', r.p.nombre)});
        return;
      }
    }catch(e){ if(e && e.name === 'AbortError') return; }
    await guardarArchivo(r.blob, r.nombre);
    if(email) window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(t('pg.cuerpoMail').replace('${periodo}', r.p.nombre).replace('${archivo}', r.nombre))}`;
    showToast(t('pg.descargadoAdjunta'));
  }
  function pgTipoCambia(){
    const tipo = document.getElementById('pg-tipo').value;
    document.getElementById('pg-mes-f').style.display = tipo === 'mes' ? '' : 'none';
    document.getElementById('pg-trim-f').style.display = tipo === 'trimestre' ? '' : 'none';
    document.getElementById('pg-anyo-f').style.display = tipo === 'rango' ? 'none' : '';
    document.getElementById('pg-rango').style.display = tipo === 'rango' ? '' : 'none';
  }
  function openExportModal(){
    const now = new Date();
    const chk = (id, lbl) => `<label style="display:flex;align-items:center;gap:8px;font-weight:400;cursor:pointer;min-height:32px"><input type="checkbox" id="${id}" checked style="width:18px;height:18px;flex:none"> <span>${lbl}</span></label>`;
    openModal(`
      <div class="modal-header"><h3><i class="ti ti-briefcase"></i> ${t('pg.title')}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
      <p style="font-size:13px;color:var(--muted);margin-top:0">${t('pg.desc')}</p>
      <div class="field-row">
        <div class="field"><label>${t('pg.periodo')}</label><select id="pg-tipo" onchange="GE.pgTipoCambia()">
          <option value="mes">${t('pg.t.mes')}</option><option value="trimestre" selected>${t('pg.t.trimestre')}</option>
          <option value="año">${t('pg.t.año')}</option><option value="rango">${t('pg.t.rango')}</option>
        </select></div>
        <div class="field" id="pg-anyo-f"><label>${t('common.year')}</label><input type="number" id="pg-anyo" value="${now.getFullYear()}" min="2000" max="2100"></div>
        <div class="field" id="pg-mes-f" style="display:none"><label>${t('common.month')}</label><select id="pg-mes">${getMeses().map((m,i)=>`<option value="${i}" ${i===now.getMonth()?'selected':''}>${m}</option>`).join('')}</select></div>
        <div class="field" id="pg-trim-f"><label>${t('pg.t.trimestre')}</label><select id="pg-trim">${[0,1,2,3].map(q=>`<option value="${q}" ${q===Math.floor(now.getMonth()/3)?'selected':''}>${q+1}T</option>`).join('')}</select></div>
      </div>
      <div class="field-row" id="pg-rango" style="display:none">
        <div class="field"><label>${t('pg.desde')}</label><input type="date" id="pg-desde"></div>
        <div class="field"><label>${t('pg.hasta')}</label><input type="date" id="pg-hasta"></div>
      </div>
      <div class="field"><label>${t('pg.incluye')}</label>
        ${chk('pg-i-emitidas', t('pg.h.emitidas'))}${chk('pg-i-recibidas', t('pg.h.recibidas'))}${chk('pg-i-fotos', t('pg.i.fotos'))}
        ${chk('pg-i-impuestos', t('pg.h.impuestos'))}${chk('pg-i-resultados', t('pg.h.resultados'))}${chk('pg-i-bienes', t('hr.libro.bienes'))}
        ${chk('pg-i-personal', t('pg.h.personal'))}${chk('pg-i-jornada', t('hr.libro.jornada'))}
      </div>
      <p class="txt-xs" style="color:var(--muted);margin:0 0 10px"><i class="ti ti-file-zip"></i> ${t('pg.formato')}</p>
      <div class="field">
        <label>${t('hr.export.accountantEmail')}</label>
        <input type="email" id="pg-email" value="${escapeHtml((DB.business||{}).gestorEmail||'')}" placeholder="gestoria@ejemplo.com">
      </div>
      <div class="modal-footer pg-footer">
        <button class="btn" onclick="closeModal()">${t("common.cancel")}</button>
        <button class="btn" onclick="GE.descargarPaqueteGestor()"><i class="ti ti-download"></i> ${t('pg.descargar')}</button>
        <button class="btn btn-primary" onclick="GE.compartirPaqueteGestor()"><i class="ti ti-send"></i> ${t('pg.enviar')}</button>
      </div>
    `);
  }
  // Todas las facturas adjuntas del mes elegido, en un único ZIP: las
  // compras de ESE mes (Gastos Variables) y las facturas de Gastos Fijos
  // que tengan una adjuntada (no llevan fecha propia — son recurrentes,
  // el recibo del alquiler no cambia cada mes — así que se incluyen todas
  // las que haya, no solo las de ese mes).
  function downloadMonthInvoices(){
    const mes = parseInt(document.getElementById('exp-mes').value);
    const año = parseInt(document.getElementById('exp-anyo').value) || currentYear();
    const archivos = [];
    const usados = new Set();
    let n = 0;
    const añadir = (prefijo, id, etiqueta) => {
      if(!id || usados.has(id)) return;
      const f = facturaAdjunta(id);
      if(!f) return;
      usados.add(id);
      n++;
      const esImagen = f.dataUrl.startsWith('data:image');
      const ext = esImagen ? 'jpg' : ((f.name||'').match(/\.([a-z0-9]+)$/i)?.[1] || 'pdf');
      const limpio = String(etiqueta||f.name||'factura').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,50) || 'factura';
      archivos.push({name: `${String(n).padStart(2,'0')}_${prefijo}_${limpio}.${ext}`, bytes: dataUrlToBytes(f.dataUrl)});
    };
    variablesMes(mes, año).filter(v => !v.anulado).forEach(v => añadir('compra', v.facturaId, `${v.fecha||''}_${v.proveedor||''}`));
    fijos().forEach(g => añadir('fijo', g.facturaId, g.nombre));
    if(!archivos.length){ showToast(t('factura.zip.empty')); return; }
    const blob = construirZip(archivos);
    const nombreNegocio = ((DB.business||{}).name||'negocio').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-zA-Z0-9]+/g,'_');
    guardarArchivo(blob, `facturas_${nombreNegocio}_${año}-${String(mes+1).padStart(2,'0')}.zip`);
    showToast(t('factura.zip.ok').replace('${n}', archivos.length));
  }

  // Desglose de base/IVA de UNA venta usando el tipo real de cada línea
  // (estampado al cobrar), en vez de un único % adivinado para todo el
  // ticket — si la venta mezcla platos con distinto IVA (ej. comida al 10%
  // y un refresco para llevar al 21%; en sala la copa va al 10%), pctLabel devuelve 'mixto' en vez de un porcentaje
  // que no sería correcto para toda la venta.
  function saleIvaBreakdown(sale){
    const descPct = parseFloat(sale.descuentoPct)||0;
    const fallbackRate = ivaVentasPct();
    const rates = {};
    (sale.items||[]).forEach(line => {
      const grossLine = (parseFloat(line.price)||0) * (parseFloat(line.qty)||0) * (1 - descPct/100);
      if(grossLine <= 0) return;
      const rate = line.ivaPct != null ? line.ivaPct : ivaVentasPct(line);
      rates[rate] = (rates[rate]||0) + grossLine;
    });
    let base = 0, iva = 0;
    Object.entries(rates).forEach(([rate, gross]) => {
      const r = parseFloat(rate);
      const net = gross / (1 + r/100);
      base += net; iva += gross - net;
    });
    const distinctRates = Object.keys(rates).map(Number);
    const pctLabel = distinctRates.length <= 1 ? (distinctRates[0] != null ? distinctRates[0] : fallbackRate) : 'mixto';
    return {base, iva, pctLabel};
  }
  function buildMonthReport(mes, año){
    const b = DB.business || {};
    const mesStr = `${año}-${String(mes+1).padStart(2,'0')}`;

    const ventas = activeSales().filter(v => (v.date||'').startsWith(mesStr)).sort((a,b)=>(a.date||'').localeCompare(b.date||''));

    const rows = [];
    rows.push([t('hr.csv.reportTitle')]);
    rows.push([t('hr.csv.business'), b.name || '']);
    if(b.cif) rows.push([t('hr.csv.taxId'), b.cif]);
    rows.push([t('hr.csv.period'), `${getMeses()[mes]} ${año}`]);
    const isoStart = `${mesStr}-01`;
    const isoEnd = `${mesStr}-${String(new Date(año, mes+1, 0).getDate()).padStart(2,'0')}`;
    rows.push([t('hr.csv.periodStart'), isoStart]);
    rows.push([t('hr.csv.periodEnd'), isoEnd]);
    rows.push([t('hr.csv.generatedOn'), new Date().toLocaleString(localeActual())]);
    rows.push([]);

    rows.push([t('hr.csv.salesLedger')]);
    rows.push([t('common.date'), t('hr.csv.invoiceNo'), t('hr.lbl.type'), t('hr.csv.client'), t('hr.csv.paymentMethod'), t('hr.csv.taxBase'), t('hr.csv.vatPct'), t('hr.csv.vatAmount'), t('hr.csv.totalEur')]);
    let sumBase=0, sumIva=0, sumTotal=0, sumPropina=0;
    ventas.forEach(v => {
      const total = parseFloat(v.total||0);
      const {base, iva, pctLabel} = saleIvaBreakdown(v);
      sumBase += base; sumIva += iva; sumTotal += total; sumPropina += parseFloat(v.propina||0);
      rows.push([v.date||'', v.facturaNum||'', v.tipo||'', v.clienteNombre||'', v.metodoPago||'', base, pctLabel==='mixto'?t('label.mixedRatesShort'):pctLabel, iva, total]);
    });
    if(!ventas.length) rows.push([t('hr.csv.noSalesThisMonth')]);
    rows.push(['','','','',t('common.total'), sumBase, '', sumIva, sumTotal]);
    rows.push([]);

    // El desglose línea a línea es siempre la configuración ACTUAL de gastos
    // fijos (no se guarda un histórico por concepto individual, solo el
    // total agregado) — si el mes del informe no es el actual, se avisa y
    // el resumen final usa el total histórico real en vez de este desglose,
    // para que la cifra que de verdad importa (el resultado/IVA a liquidar)
    // no dependa de la configuración de hoy.
    const isHistoricalMonth = !(año===currentYear() && mes===new Date().getMonth());
    rows.push([t('hr.csv.monthlyFixedExpenses') + (isHistoricalMonth ? ` (${t('hr.csv.currentConfigNote')})` : '')]);
    rows.push([t('hr.lbl.concept'), t('common.category'), t('hr.gf.payDayLabel'), t('hr.gf.payPeriodicity'), t('hr.csv.baseEur'), t('hr.csv.vatPct'), t('hr.csv.vatEur'), t('hr.csv.totalEur')]);
    let sumFijos = 0, sumFijosBase = 0, sumFijosIva = 0;
    fijos().forEach(g => {
      const base = gfMonthlyImporte(g);
      const pct = g.iva!=null ? parseFloat(g.iva) : 0;
      const ivaAmt = base * pct/100;
      const total = base + ivaAmt;
      sumFijos += total; sumFijosBase += base; sumFijosIva += ivaAmt;
      const periodo = (parseInt(g.periodicidadMeses)||1)===1 ? t('hr.periodo.monthly') : t('hr.gf.everyMonths').replace('${n}', g.periodicidadMeses);
      rows.push([g.nombre||'', g.categoria||'', g.diaPago||'', periodo, base, pct, ivaAmt, total]);
    });
    if(!fijos().length) rows.push([t('hr.csv.noFixedExpenses')]);
    rows.push(['','','',t('common.total'), sumFijosBase, '', sumFijosIva, sumFijos]);
    rows.push([]);
    // Totales históricos reales de gastos fijos para ESE mes concreto (los
    // que sí se usan en el resumen final), pueden diferir del desglose de
    // arriba si la configuración ha cambiado desde entonces.
    const sumFijosBaseHist = geTotalFijosNetoForMonth(año, mes);
    const sumFijosIvaHist = geIvaSoportadoFijosForMonth(año, mes);

    rows.push([t('hr.csv.variableExpensesMonth')]);
    rows.push([t('common.date'), t('common.category'), t('common.supplier'), t('hr.csv.baseEur'), t('hr.csv.vatPct'), t('hr.csv.vatEur'), t('hr.csv.totalEur')]);
    let sumVar = 0, sumVarBase = 0, sumVarIva = 0;
    const variablesDelMes = variablesMes(mes, año).slice().sort((a,b)=>(a.fecha||'').localeCompare(b.fecha||''));
    variablesDelMes.forEach(v => {
      const base = parseFloat(v.importe||0);
      const pct = ivaDeGastoVariable(v);
      const ivaAmt = base * pct/100;
      const total = base + ivaAmt;
      sumVar += total; sumVarBase += base; sumVarIva += ivaAmt;
      rows.push([v.fecha||'', v.categoria||'', v.proveedor||'', base, pct, ivaAmt, total]);
    });
    if(!variablesDelMes.length) rows.push([t('hr.csv.noVariableExpenses')]);
    rows.push(['','',t('common.total'), sumVarBase, '', sumVarIva, sumVar]);
    rows.push([]);

    const capexMes = capex().filter(c => (c.fecha||'').startsWith(mesStr));
    rows.push([t('hr.csv.capexMonth')]);
    rows.push([t('hr.lbl.description'), t('common.date'), t('hr.csv.baseEur'), t('hr.csv.vatPct'), t('hr.csv.vatAmount'), t('hr.csv.totalEur'), t('hr.lbl.status')]);
    let sumCapexBase=0, sumCapexIva=0, sumCapexTotal=0;
    capexMes.forEach(c => {
      const imp = parseFloat(c.importe||0);
      const ivaPct = parseFloat(c.iva||0);
      const ivaAmt = imp * ivaPct/100;
      const total = imp + ivaAmt;
      sumCapexBase += imp; sumCapexIva += ivaAmt; sumCapexTotal += total;
      rows.push([c.descripcion||'', c.fecha||'', imp, ivaPct, ivaAmt, total, c.estadoPago?estadoPagoLabel(c.estadoPago):'']);
    });
    if(!capexMes.length) rows.push([t('hr.csv.noInvestments')]);
    rows.push(['','',t('common.total'), sumCapexBase, '', sumCapexIva, sumCapexTotal, '']);
    rows.push([t('hr.csv.capexResultNote')]);
    rows.push([]);

    // Desglose por tipo de IVA real (21/10/4/0%) de los gastos del mes, necesario para
    // el Modelo 303/347 en vez de un único importe de IVA soportado sin detalle.
    rows.push([t('hr.csv.vatBreakdownTitle') + (isHistoricalMonth ? ` (${t('hr.csv.fijosHistRateNote')})` : '')]);
    rows.push([t('hr.csv.vatRatePct'), t('hr.csv.baseEur'), t('hr.csv.vatEur'), t('hr.csv.totalEur')]);
    const ivaGroups = {};
    function addToVatGroup(pct, base, ivaAmt){
      pct = parseFloat(pct)||0;
      if(!ivaGroups[pct]) ivaGroups[pct] = {base:0, iva:0};
      ivaGroups[pct].base += base; ivaGroups[pct].iva += ivaAmt;
    }
    variablesDelMes.forEach(v => {
      const base = parseFloat(v.importe||0);
      const pct = ivaDeGastoVariable(v);
      addToVatGroup(pct, base, base*pct/100);
    });
    // Los gastos fijos no guardan un histórico por concepto (solo el total
    // agregado, en fijosLog), así que para un mes PASADO no se puede repartir
    // su IVA por tipo real con la configuración de hoy — antes esta tabla
    // usaba fijos() (la lista ACTUAL) también para meses históricos, y el
    // 21%/10%/etc. que salía aquí no era el que tocaba, aunque el total del
    // resumen (sumFijosIvaHist) sí fuera el correcto: dos cifras del mismo
    // informe que no cuadraban entre sí. Para un mes histórico se usa en su
    // lugar el tipo medio real de ESE mes (histórico base/IVA), sin
    // pretender un desglose por tipo que ya no se puede reconstruir.
    if(isHistoricalMonth){
      if(sumFijosBaseHist > 0){
        const pctMedio = Math.round((sumFijosIvaHist/sumFijosBaseHist)*10000)/100;
        addToVatGroup(pctMedio, sumFijosBaseHist, sumFijosIvaHist);
      }
    } else {
      fijos().forEach(g => {
        const base = gfMonthlyImporte(g);
        const pct = g.iva!=null ? parseFloat(g.iva) : 0;
        addToVatGroup(pct, base, base*pct/100);
      });
    }
    capexMes.forEach(c => {
      const imp = parseFloat(c.importe||0);
      const pct = parseFloat(c.iva||0);
      addToVatGroup(pct, imp, imp*pct/100);
    });
    // El IVA que cobra la plataforma de delivery sobre su propia comisión
    // también es soportado y deducible (ver comisionPlataformaNeta e
    // ivaSoportadoComisionesMes más arriba) — faltaba aquí, y sin él "IVA a
    // liquidar" salía más alto de lo que de verdad toca declarar en el 303.
    ventas.forEach(v => {
      const bruto = parseFloat(v.comisionPlataforma||0);
      if(!bruto) return;
      const pct = (v.plataforma && v.plataforma.ivaPct!=null) ? parseFloat(v.plataforma.ivaPct) : 0;
      const neto = bruto / (1 + pct/100);
      addToVatGroup(pct, neto, bruto-neto);
    });
    Object.keys(ivaGroups).map(Number).sort((a,b)=>b-a).forEach(pct => {
      const g = ivaGroups[pct];
      rows.push([`${pct}%`, g.base, g.iva, g.base+g.iva]);
    });
    rows.push([]);

    // Igual que arriba pero al revés: el IVA REPERCUTIDO (el que se cobra
    // al cliente en cada venta), por tipo real de cada plato/menú vendido —
    // no el mismo desglose que el de compras de arriba, que es el soportado.
    const {groups: ventasGroups, sinAsignar} = ventasIvaGroups(mes, año);
    rows.push([t('hr.csv.vatBreakdownTitleVentas')]);
    rows.push([t('hr.csv.vatRatePct'), t('hr.csv.baseEur'), t('hr.csv.vatEur'), t('hr.csv.totalEur')]);
    Object.keys(ventasGroups).map(Number).sort((a,b)=>b-a).forEach(pct => {
      const g = ventasGroups[pct];
      rows.push([`${pct}%`, g.base, g.iva, g.base+g.iva]);
    });
    if(sinAsignar > 0) rows.push([t('hr.csv.vatVentasSinAsignarNote'), sinAsignar]);
    rows.push([]);

    const comisiones = comisionesMes(mes, año);
    // Ojo: del resultado solo se descuenta la CUOTA mensual de las inversiones
    // financiadas (capexCuotaMes) — igual que en Cuenta de Resultados y
    // Tesorería —, nunca el importe total de la compra (sumCapexBase, que es
    // lo que sale en la tabla de detalle de arriba). Una compra al contado no
    // se resta del resultado del mes: es un activo que se capitaliza, no un
    // gasto de explotación. Antes el resumen mostraba sumCapexBase junto al
    // resultado, y las dos cifras no cuadraban entre sí para el gestor.
    const capexCuota = capexCuotaMes(mes, año);
    const resultado = sumBase - sumVarBase - sumFijosBaseHist - comisiones - capexCuota;
    // Incluye el IVA soportado en la comisión de las plataformas de delivery,
    // como en ivaLiquidarMes — si no, "IVA a liquidar" no cuadraría con lo
    // que muestra Cuenta de Resultados para el mismo mes.
    const comisionesIva = ivaSoportadoComisionesMes(mes, año);
    const totalIvaSoportado = sumVarIva + sumFijosIvaHist + sumCapexIva + comisionesIva;
    rows.push([t('hr.csv.monthSummary')]);
    rows.push([t('hr.lbl.concept'), t('hr.lbl.amountEur')]);
    // "Total con IVA" tiene que cuadrar exactamente con base+IVA de las dos
    // filas de abajo — antes se usaba sumTotal (que incluye propinas, sin
    // IVA por no ser un ingreso del negocio) y esa fila no coincidía con el
    // resto del propio informe: es la cifra que ve el gestor, y si no cuadra
    // con base+IVA parece un error (o peor, se declara de más si el gestor
    // la usa tal cual para el 303/347). La propina se informa aparte.
    rows.push([t('hr.csv.totalRevenueWithVat'), roundMoney(sumBase + sumIva)]);
    rows.push([t('hr.csv.salesTaxBase'), sumBase]);
    rows.push([t('hr.csv.vatOnSalesLabel'), sumIva]);
    rows.push([t('hr.csv.tipsCollected'), roundMoney(sumPropina)]);
    rows.push([t('hr.lbl.deliveryCommissions'), comisiones]);
    rows.push([t('hr.csv.variableExpensesBase'), sumVarBase]);
    rows.push([t('hr.csv.fixedExpensesBase'), sumFijosBaseHist]);
    rows.push([t('hr.csv.capexQuota'), capexCuota]);
    if(Math.abs(sumCapexBase - capexCuota) > 0.01) rows.push([t('hr.csv.capexBaseInfo'), sumCapexBase]);
    rows.push([t('hr.csv.totalVatSupported'), totalIvaSoportado]);
    rows.push([t('hr.csv.vatToSettleShort'), sumIva - totalIvaSoportado]);
    rows.push([t('hr.csv.monthResult'), resultado]);

    // Nota informativa: el "Resultado del mes" se calcula a partir de las
    // ventas registradas, no del efectivo físico contado en los arqueos de
    // caja — son fuentes con propósitos distintos (ingresos reconocidos vs.
    // dinero realmente en el cajón) y no se mezclan aquí. Pero si ha habido
    // diferencias de caja ese mes (sobras/faltas al arquear), se muestran
    // aparte para que quien lleve la contabilidad las tenga a la vista sin
    // tener que ir a buscarlas a Operaciones > Arqueo de Caja.
    const cierresDelMes = (DB.cashClosures||[]).filter(c => (c.fecha||'').startsWith(mesStr) && c.diferencia != null);
    if(cierresDelMes.length){
      const sumDiferencias = cierresDelMes.reduce((s,c)=>s+parseFloat(c.diferencia||0), 0);
      rows.push([]);
      rows.push([t('hr.csv.cashClosuresNote')]);
      rows.push([t('hr.csv.cashClosuresCount').replace('${n}', cierresDelMes.length), sumDiferencias]);
    }

    const nombreNegocio = (b.name||'gastrogoan').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
    const vatByRate = Object.keys(ivaGroups).map(Number).sort((a,b)=>b-a).map(pct => ({pct, base: ivaGroups[pct].base, iva: ivaGroups[pct].iva}));
    const vatByRateVentas = Object.keys(ventasGroups).map(Number).sort((a,b)=>b-a).map(pct => ({pct, base: ventasGroups[pct].base, iva: ventasGroups[pct].iva}));
    return {rows, mesStr, nombreNegocio, sumTotal, sumBase, sumIva, sumFijos: sumFijosBase, sumVar: sumVarBase, comisiones, resultado, vatByRate, vatByRateVentas};
  }

  function exportMonth(){
    const mes = parseInt(document.getElementById('exp-mes').value);
    const año = parseInt(document.getElementById('exp-anyo').value) || currentYear();
    const report = buildMonthReport(mes, año);
    downloadCSV(report.rows, `contabilidad-${report.nombreNegocio}-${report.mesStr}.csv`);
    closeModal();
    showToast(t('msg.reportDownloaded'));
  }

  function emailMonth(){
    const mes = parseInt(document.getElementById('exp-mes').value);
    const año = parseInt(document.getElementById('exp-anyo').value) || currentYear();
    const email = document.getElementById('exp-email').value.trim();
    if(!email){ showToast(t('msg.enterAccountantEmail')); return; }

    const b = DB.business || {};
    b.gestorEmail = email;
    saveDB();

    const report = buildMonthReport(mes, año);
    const fmt = n => (Math.round(n*100)/100).toFixed(2).replace('.', ',') + ' €';
    const subject = t('hr.email.subject').replace('${month}', getMeses()[mes]).replace('${year}', año).replace('${business}', b.name||'GastroGoan');
    const csvName = `contabilidad-${report.nombreNegocio}-${report.mesStr}.csv`;
    // El desglose de IVA por tipo (21/10/4/0%) es el dato que más falta suele
    // hacerle al gestor para el Modelo 303/347, así que va también en el
    // cuerpo del email en texto plano: si el CSV se queda sin adjuntar (se le
    // olvida, o su cliente de correo se comporta raro con el mailto), el dato
    // fiscal más importante llega igualmente.
    const vatLines = (report.vatByRate||[]).length
      ? [t('hr.email.vatBreakdownTitle'), ...report.vatByRate.map(v => `- IVA ${v.pct}%: ${t('hr.csv.baseEur')} ${fmt(v.base)} · ${t('hr.csv.vatEur')} ${fmt(v.iva)}`), ``]
      : [];

    const body = [
      t('hr.email.greeting'),
      ``,
      t('hr.email.intro').replace('${month}', getMeses()[mes]).replace('${year}', año).replace('${business}', b.name||t('hr.email.theBusiness')),
      ``,
      t('hr.email.summaryTitle'),
      `- ${t('hr.csv.totalRevenueWithVat')}: ${fmt(report.sumBase + report.sumIva)}`,
      `- ${t('hr.csv.salesTaxBase')}: ${fmt(report.sumBase)}`,
      `- ${t('hr.te.vatPassedOn')}: ${fmt(report.sumIva)}`,
      `- ${t('hr.lbl.fixedExpenses')}: ${fmt(report.sumFijos)}`,
      `- ${t('hr.lbl.variableExpenses')}: ${fmt(report.sumVar)}`,
      `- ${t('hr.csv.monthResult')}: ${fmt(report.resultado)}`,
      ``,
      ...vatLines,
      t('hr.email.attachReminder').replace('${filename}', csvName),
      ``,
      t('hr.email.signoff')
    ].join('\n');

    downloadCSV(report.rows, `contabilidad-${report.nombreNegocio}-${report.mesStr}.csv`);
    closeModal();
    // El toast debe verse ANTES de que se abra el cliente de email (el mailto puede
    // llevarse el foco de la pestaña), así el usuario no se pierde el aviso de que
    // tiene que adjuntar el CSV a mano.
    showToast(t('msg.csvDownloadedAttachManually'), 6000);
    setTimeout(()=>{
      window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }, 500);
  }

  // Alternativa al email: copiar el mismo resumen (con desglose de IVA) al
  // portapapeles, para negocios cuyo gestor prefiere WhatsApp, un Drive
  // compartido u otro canal distinto del correo.
  function copyMonthSummary(){
    const mes = parseInt(document.getElementById('exp-mes').value);
    const año = parseInt(document.getElementById('exp-anyo').value) || currentYear();
    const report = buildMonthReport(mes, año);
    const b = DB.business || {};
    const fmt = n => (Math.round(n*100)/100).toFixed(2).replace('.', ',') + ' €';
    const vatLines = (report.vatByRate||[]).length
      ? [t('hr.email.vatBreakdownTitle'), ...report.vatByRate.map(v => `- IVA ${v.pct}%: ${t('hr.csv.baseEur')} ${fmt(v.base)} · ${t('hr.csv.vatEur')} ${fmt(v.iva)}`)]
      : [];
    const text = [
      t('hr.email.intro').replace('${month}', getMeses()[mes]).replace('${year}', año).replace('${business}', b.name||t('hr.email.theBusiness')),
      ``,
      t('hr.email.summaryTitle'),
      `- ${t('hr.csv.totalRevenueWithVat')}: ${fmt(report.sumBase + report.sumIva)}`,
      `- ${t('hr.csv.salesTaxBase')}: ${fmt(report.sumBase)}`,
      `- ${t('hr.te.vatPassedOn')}: ${fmt(report.sumIva)}`,
      `- ${t('hr.lbl.fixedExpenses')}: ${fmt(report.sumFijos)}`,
      `- ${t('hr.lbl.variableExpenses')}: ${fmt(report.sumVar)}`,
      `- ${t('hr.csv.monthResult')}: ${fmt(report.resultado)}`,
      ``,
      ...vatLines,
    ].join('\n');
    navigator.clipboard.writeText(text).then(
      () => showToast(t('msg.summaryCopied')),
      () => showToast(t('msg.copyFailed'))
    );
  }

  // isDateClosed, nifDeProveedor y renderVariables los usa también la
  // lectura de facturas con foto (js/operations.js), que guarda la compra
  // con las mismas reglas que el formulario a mano.
  const api = {indiceInicio, nominasAlDia, nominasAlDiaVisto, retencionTrabajador: retencionIrpfTrabajador, avisoTablas: avisoTablasHtml, iva303AcumuladoHasta, bcPrevisionCaja, obligacionesPendientes, isDateClosed, nifDeProveedor, renderVariables, init, tab, renderVentas, setGVPeriodo, setTePeriodo, setVentasYear, setVentasMonth, setVentasPeriodo, setVentasTipoFiltro, irPrimeroSinMesPago, newGF, newGFFromEmployee, editGF, dupGF, gfAvisoPrestamo, saveGF, deleteGF, toggleGFAutoCalc, recalcGFAuto, gfContratoCambia, gvRellenarNif, descargarLibroGestor, ocultarChecklist, gfExtrasCargarMes, gfExtrasRecalc, nominaExtrasMes, ssEmpresaDeBrutoMes, nifPrefijoUE, hoja349, nuevoSueldoTitular, sinSueldoTitular, descargarPaqueteGestor, compartirPaqueteGestor, pgTipoCambia, construirPaqueteGestor, hojaEmitidas, hojaRecibidas, hojaResultados, hojaImpuestos, hojaIvaPorTipo, hojaAvisos, hojaPersonal, hojaJornada, editarExistencias, nuevoDividendo, nuevoVale, guardarVale, canjearVale, nuevoOtroIngreso, guardarOtroIngreso, borrarOtroIngreso, setMonth, setGVSearch, setGVYear, newGV, editGV, saveGV, marcarPagadaGV, renderObjetivos, objSetGran, objPeriodoCb, objTrimestrePaso, objEditar, objGuardar, objQuitar, anularGV, anularGVGroup, editFoodCostObj, calcPE, peUseRealData, peFoodCostCambia, peUsarFoodCostReal, peSaveScenario, peLoadScenario, peDeleteScenario, newCapex, editCapex, dupCapex, setCxFiltro, saveCapex, deleteCapex, toggleCapexFinanciado, setMonthTe, setTeYear, setTePeriodo, toggleCierreTe, adjustDistPct, setPctImpuesto, renderTesoreria, setCDRYear, setCDRGranularidad, setCdrGrafTab, cdrAyuda, cdrComoSeCalcula, setCDRPeriodo, renderPlatos, setPlatosPeriod, setPlatosCustom, openExportModal, exportMonth, emailMonth, copyMonthSummary, renderModulos, saveModulosField, calcModulos: calcularModulos, modulosEpigrafes: () => tablaOficial('modulos').v, pctEfectivo: pctImpuestoEfectivoMes, sugerenciaSociedad: sugerenciaImpuestoSociedad, gfAttachFactura, gfRemoveFactura, gvAttachFactura, gvRemoveFactura, sueltaAttach, verFacturaGV, sueltaUpload, sueltaDelete, sueltaUsar, downloadMonthInvoices, ivaVentasMes, ivaLiquidarMes, comisionesMes, libroIngresos, libroGastos, libroBienesInversion, resumenAño, registroJornada, impuestoMes, resultadoAntesImpMes, resultadoMes, pagoACuentaTrimestre, calcNomina, retencionIrpfTrabajador, renderBC, setBcTab, bcGuardarSaldo, bcMesDatos, bcAgregar, bcPeriodo, facturacionNetaMes, ivaVentasMes, ivaLiquidarQTD, iva303TrimestreAPagar, perdidasCompensables, baseAnualEstimada, optsImpuesto, tipoImpuestoAño, totalVariablesNetoMes, retDividendosMes, comisionesMes, capexCuotaMes, variablesMes};
  // GE se expone como objeto global (window.GE) para que los onclick="GE.x()"
  // del HTML funcionen — pero eso también significa que cualquiera con la
  // consola del navegador puede llamar GE.saveGF()/GE.deleteCapex()/etc.
  // directamente, saltándose por completo la comprobación de init(). Solo
  // init() (y renderView() antes de pintar #view-economia) comprobaban
  // isGestionLocked() — el resto de métodos confiaban en que nadie llegara
  // a ellos sin pasar por ahí. Se envuelve cada método público con el mismo
  // guard, para que Gestión Económica sea de verdad exclusiva del
  // propietario y no solo en la interfaz visible.
  const guarded = {};
  Object.keys(api).forEach(name => {
    guarded[name] = function(...args){
      if(isGestionLocked('economia')){ denyGestionAccess(); return; }
      return api[name].apply(null, args);
    };
  });
  return guarded;
})();

/* ============================================================
   HORARIOS — Turnos del personal
   ============================================================ */
const WEEK_DAYS = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const WEEK_DAY_KEYS = ['lun','mar','mie','jue','vie','sab','dom'];
const SHIFT_TYPE_KEYS = {M:'shift.morning', T:'shift.afternoon', P:'shift.split', D:'shift.rest', V:'shift.vacation', B:'shift.leave', C:'shift.other'};
const SHIFT_TYPES = {
  get M(){ return {label:t('shift.morning'), bg:'#ECEFF1', tx:'#2E363C'}; },
  get T(){ return {label:t('shift.afternoon'), bg:'#F5F0E3', tx:'#6B5A2E'}; },
  get P(){ return {label:t('shift.split'), bg:'#EDF1EC', tx:'#3D5243'}; },
  get D(){ return {label:t('shift.rest'), bg:'#EFEDE8', tx:'#716C65'}; },
  get V(){ return {label:t('shift.vacation'), bg:'#F1ECEF', tx:'#6E5A6B'}; },
  get B(){ return {label:t('shift.leave'), bg:'#F5EBE7', tx:'#8A4A3B'}; },
  get C(){ return {label:t('shift.other'), bg:'#E7E2D9', tx:'#3D3A34'}; }
};

let horariosTab = 'personal';
let horariosWeekOffset = 0;
let horariosDate = todayStr();
let horariosMonthOffset = 0;

function getWeekDates(offset){
  const now = new Date();
  const day = now.getDay() || 7;
  const monday = new Date(now);
  monday.setDate(now.getDate() - (day-1) + offset*7);
  return Array.from({length:7}, (_,i) => { const d = new Date(monday); d.setDate(monday.getDate()+i); return d; });
}
function dateStr(d){
  const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,'0'), day = String(d.getDate()).padStart(2,'0');
  return `${y}-${m}-${day}`;
}
// Nunca con toISOString (desfase de un día en cualquier huso por delante de
// UTC, como España) — se construye la fecha con sus componentes locales y
// se avanza con setDate, que respeta el calendario local de verdad.
function addDaysStr(fechaStr, dias){
  const [y,m,d] = fechaStr.split('-').map(Number);
  const dt = new Date(y, m-1, d);
  dt.setDate(dt.getDate() + dias);
  return dateStr(dt);
}
function hoursBetween(t1, t2){
  if(!t1 || !t2) return 0;
  const [h1,m1] = t1.split(':').map(Number), [h2,m2] = t2.split(':').map(Number);
  let diff = (h2*60+m2) - (h1*60+m1);
  if(diff < 0) diff += 24*60;
  return diff/60;
}
function turnoHours(t){
  if(['D','V','B'].includes(t.tipo)) return 0;
  let h = hoursBetween(t.entrada, t.salida);
  if(t.tipo==='P' && t.entrada2 && t.salida2) h += hoursBetween(t.entrada2, t.salida2);
  return h;
}
function turnoHorarioLabel(t){
  if(['D','V','B'].includes(t.tipo)) return '—';
  let s = `${t.entrada}-${t.salida}`;
  if(t.tipo==='P' && t.entrada2 && t.salida2) s += ` / ${t.entrada2}-${t.salida2}`;
  return s;
}

// ¿Está este empleado dentro de su turno AHORA MISMO, según el horario que
// se le ha planificado hoy? Se usa para el reparto automático (asignar el
// pedido a un repartidor que de verdad esté trabajando ahora, no a
// cualquiera dado de alta como repartidor aunque libre o de vacaciones).
// Contempla turnos partidos (dos franjas) y turnos que cruzan medianoche.
function isEmployeeOnShiftNow(employeeId){
  if(empEnBaja(employeeId)) return false;   // de baja: no está de turno aunque quedara alguno puesto
  const now = new Date();
  const nowMin = now.getHours()*60 + now.getMinutes();
  // A las 00:30 quien trabaja es el turno de noche de AYER, no el de esta noche: se miraba solo el de hoy y el último pedido no encontraba repartidor (25/12).
  const enTurno = (fecha, desfase) => {
    const turno = (DB.turnos||[]).find(x => x.employeeId === employeeId && x.fecha === fecha);
    if(!turno || ['D','V','B'].includes(turno.tipo)) return false;
    const ahora = nowMin + desfase;
    const inRange = (entrada, salida) => {
      if(!entrada || !salida) return false;
      const [eh,em] = entrada.split(':').map(Number);
      const [sh,sm] = salida.split(':').map(Number);
      const e = eh*60+em; let s = sh*60+sm;
      if(s <= e) s += 1440;
      return ahora >= e && ahora <= s;
    };
    return inRange(turno.entrada, turno.salida) || (turno.tipo === 'P' && inRange(turno.entrada2, turno.salida2));
  };
  return enTurno(todayStr(), 0) || enTurno(diaAnteriorStr(todayStr()), 1440);
}

/* ============================================================
   HORARIO FIJO — patrón semanal que se repite indefinidamente
   El hostelero define UNA vez qué hace cada empleado cada día de la semana
   (lun..dom) y la app va generando sola, por delante, los turnos reales en
   DB.turnos — que es lo único que leen las vistas Día/Semana/Mes, el
   reparto automático (isEmployeeOnShiftNow) y la hoja imprimible: no hace
   falta tocar ninguna de ellas, el patrón solo "rellena" turnos normales.

   Un turno generado así lleva origen:'fijo'. En cuanto el hostelero lo
   edita a mano (saveTurno) o lo borra, deja de llevar esa marca — el día
   queda "suelto" del patrón para siempre y ni una regeneración futura ni un
   cambio del patrón general vuelven a tocarlo. Es la pieza clave para que
   "puedo tocar un día concreto sin romper el patrón" sea cierto de verdad. */
const HORIZONTE_HORARIO_FIJO_DIAS = 28; // 4 semanas por delante, siempre

function horarioFijoDe(employeeId){
  return (DB.horariosFijos||[]).find(h => h.employeeId===employeeId && h.activo!==false) || null;
}

function vacacionesAprobadas(employeeId, fecha){ return (DB.vacationRequests||[]).some(r => r.employeeId===employeeId && r.status==='approved' && r.fromDate<=fecha && r.toDate>=fecha); }
/* Dos aparatos que abren Horarios sin haberse sincronizado generan cada uno SU turno del mismo día (ids distintos) y la fusión conserva los dos: la persona
   salía dos veces y con el doble de horas (25/12). Queda uno por persona y día, y siempre el mismo en todos los aparatos: el puesto a mano manda sobre el
   automático y, a igualdad, el de id más bajo. Solo se quita uno AUTOMÁTICO: dos puestos a mano no se tocan, los decide el dueño. */
function quitarTurnosRepetidos(){
  const porDia = new Map(), fuera = new Set();
  (DB.turnos||[]).forEach(x => {
    if(!x) return;
    const k = x.employeeId + '|' + x.fecha, y = porDia.get(k);
    if(!y){ porDia.set(k, x); return; }
    if(x.origen !== 'fijo' && y.origen !== 'fijo') return;
    const xGana = x.origen !== 'fijo' ? true : y.origen !== 'fijo' ? false : x.id < y.id;
    fuera.add(xGana ? y : x); if(xGana) porDia.set(k, x);
  });
  if(fuera.size) DB.turnos = DB.turnos.filter(x => !fuera.has(x));
  return fuera.size > 0;
}

// Genera (si hace falta) los turnos que faltan por delante para TODOS los
// empleados con horario fijo activo. Se llama cada vez que se abre
// Horarios — barato si no hay nada que generar (generadoHasta ya cubre la
// ventana) y así el patrón "para siempre" se mantiene solo, sin depender de
// que nadie recuerde tocar nada cada 4 semanas.
function generarTurnosFijos(){
  if(!DB.horariosFijos || !DB.horariosFijos.length) return;
  const quitados = quitarTurnosRepetidos();
  const hoy = todayStr();
  const limite = addDaysStr(hoy, HORIZONTE_HORARIO_FIJO_DIAS);
  let cambiado = quitados;
  DB.horariosFijos.forEach(hf => {
    if(hf.activo===false) return;
    if(!DB.employees.some(e => e.id===hf.employeeId)) return; // empleado borrado, por si acaso
    let cursor = hf.generadoHasta && hf.generadoHasta >= hoy ? addDaysStr(hf.generadoHasta, 1) : hoy;
    while(cursor <= limite){
      const diaSemana = (new Date(cursor+'T00:00:00').getDay() + 6) % 7; // 0=lunes .. 6=domingo
      const patronDia = hf.patron[diaSemana];
      // Ya hay un turno ese día para este empleado (a mano, o de otro
      // origen): nunca se pisa — ver comentario del bloque de arriba.
      const yaExiste = (DB.turnos||[]).some(x => x.employeeId===hf.employeeId && x.fecha===cursor);
      const deBaja = empEnBaja(hf.employeeId, cursor);   // de baja ese día: el patrón no genera turno
      if(!yaExiste && !deBaja && vacacionesAprobadas(hf.employeeId, cursor)){   // de vacaciones: el patrón no le pone turno de trabajo encima (25/12)
        DB.turnos.push({id: genId(), employeeId: hf.employeeId, fecha: cursor, tipo: 'V', entrada: '', salida: ''});
        cambiado = true;
      } else if(patronDia && patronDia.tipo && !yaExiste && !deBaja){
        DB.turnos.push({
          id: genId(), employeeId: hf.employeeId, fecha: cursor,
          tipo: patronDia.tipo,
          entrada: patronDia.entrada||'', salida: patronDia.salida||'',
          entrada2: patronDia.entrada2||'', salida2: patronDia.salida2||'',
          notas: '', origen: 'fijo'
        });
        cambiado = true;
      }
      cursor = addDaysStr(cursor, 1);
    }
    if(hf.generadoHasta !== limite){ hf.generadoHasta = limite; cambiado = true; }
  });
  if(cambiado) saveDB();
}

function renderHorarios(){
  generarTurnosFijos();
  const box = document.getElementById('horarios-content');
  box.innerHTML = `
    <div class="toolbar es-tabs hr-tabs">
      <div class="left">
        <button type="button" class="btn btn-sm btn-fino ${horariosTab==='personal'?'is-on active':''}" onclick="setHorariosTab('personal')"><i class="ti ti-users"></i> ${t('label.staff')}</button>
        <button type="button" class="btn btn-sm btn-fino ${horariosTab==='calendario'?'is-on active':''}" onclick="setHorariosTab('calendario')"><i class="ti ti-calendar"></i> ${t('label.calendar')}</button>
        <button type="button" class="btn btn-sm btn-fino owner-strict ${horariosTab==='fichajes'?'is-on active':''}" onclick="setHorariosTab('fichajes')"><i class="ti ti-clock-check"></i> ${gl({es:'Fichajes', ca:'Fitxatges', en:'Clock-ins'})}${(() => { const n = (typeof fichContarAbiertas === 'function') ? fichContarAbiertas(new Date().getFullYear(), new Date().getMonth()) : 0; return n ? ` <span class="fj-tabn">${n}</span>` : ''; })()}</button>
      </div>
    </div>
    <div id="horarios-tab-content"></div>
  `;
  renderHorariosTab();
}
function setHorariosTab(tab){ horariosTab = tab; renderHorarios(); }
function renderHorariosTab(){
  if(horariosTab === 'personal') renderHorariosPersonal();
  else if(horariosTab === 'fichajes') renderHorariosFichajes();
  else renderHorariosCalendario();
}

// El calendario de Horarios es un único subtab (Día/Semana/Mes), con el
// mismo interruptor tri-estado que ya usa el calendario de reservas de la
// web pública — mismo patrón visual, no se inventa uno nuevo.
let horariosCalView = 'dia';
function setHorariosCalView(v){ horariosCalView = v; renderHorariosCalendario(); }
function renderHorariosCalendario(){
  const box = document.getElementById('horarios-tab-content');
  if(!box) return;
  const modo = (k, txt, ico) => `<button type="button" class="btn btn-sm btn-fino${horariosCalView===k ? ' is-on active' : ''}" aria-pressed="${horariosCalView===k}" onclick="setHorariosCalView('${k}')"><i class="ti ${ico}"></i> ${txt}</button>`;
  box.innerHTML = `
    <div class="cal-modos" role="group" aria-label="${escapeHtml(t('label.calendar'))}">
      ${modo('dia', t('common.day'), 'ti-calendar-event')}${modo('semana', t('common.week'), 'ti-calendar-week')}${modo('mes', t('common.month'), 'ti-calendar-month')}
    </div>
    <div id="horarios-cal-body"></div>
  `;
  if(horariosCalView==='dia') renderHorariosDia();
  else if(horariosCalView==='mes') renderHorariosMes();
  else renderHorariosSemana();
}

/* ============== Calendario de Horarios (31/10): Día, Semana y Mes ==============
   El calendario es VISTA: un turno nuevo se asigna desde la ficha del empleado (horario fijo o por periodo), nunca desde una
   casilla vacía; solo se toca uno que ya existe. Los tres modos salen de los mismos datos y de las mismas funciones de cuenta
   (turnoHours, turnoHorarioLabel), así que las horas del día, de la semana y del mes no pueden contarse distinto. */
const CAL_TRABAJA = ['M','T','P','C'];
// «08:00» → «8», «08:30» → «8:30»: en una casilla de semana no cabe más.
function calHoraCorta(hhmm){
  if(!hhmm) return '';
  const [h, m] = hhmm.split(':');
  return String(parseInt(h, 10)) + (m && m !== '00' ? ':' + m : '');
}
function calTurnoCorto(tr){
  if(!tr || !CAL_TRABAJA.includes(tr.tipo)) return '';
  let s = `${calHoraCorta(tr.entrada)}–${calHoraCorta(tr.salida)}`;
  if(tr.tipo === 'P' && tr.entrada2 && tr.salida2) s += ` · ${calHoraCorta(tr.entrada2)}–${calHoraCorta(tr.salida2)}`;
  return s;
}
function calEmpHtml(emp){
  return `<span class="cal-emp"><span class="pr-av pr-av-s" style="--c:${escapeHtml(emp.color||'#DF7039')}" aria-hidden="true">${escapeHtml(prIniciales(emp.name))}</span><span class="cal-emp-txt"><b>${escapeHtml(emp.name)}</b>${emp.rol ? `<span>${escapeHtml(emp.rol)}</span>` : ''}</span></span>`;
}
function calLeyendaHtml(){
  return `<div class="cal-leyenda" aria-label="${escapeHtml(t('th.shift'))}">${Object.entries(SHIFT_TYPES).map(([k,v]) => `<span class="cal-ley" style="background:${v.bg};color:${v.tx}"><b>${k}</b> ${escapeHtml(v.label)}</span>`).join('')}</div>`;
}
const calMinutos = hhmm => { const [h, m] = (hhmm||'0:0').split(':').map(Number); return (h||0)*60 + (m||0); };
// Los tramos de trabajo de un turno, en minutos desde las 00:00 (uno si es seguido, dos si es partido; si cruza la medianoche, acaba pasadas las 24 h).
function calTramos(tr){
  if(!tr || !CAL_TRABAJA.includes(tr.tipo) || !tr.entrada || !tr.salida) return [];
  const tramo = (e, sa) => { const a = calMinutos(e); let b = calMinutos(sa); if(b <= a) b += 24*60; return [a, b]; };
  const out = [tramo(tr.entrada, tr.salida)];
  if(tr.tipo === 'P' && tr.entrada2 && tr.salida2) out.push(tramo(tr.entrada2, tr.salida2));
  return out;
}

function goToHorariosDia(date){
  horariosDate = date;
  horariosTab = 'calendario';
  horariosCalView = 'dia';
  renderHorarios();
}
// Pulsar la fecha abre el calendario del navegador (el campo de fecha va invisible por debajo).
function calAbrirSelectorFecha(etiqueta){
  const i = etiqueta.querySelector('input');
  if(i && i.showPicker){ try{ i.showPicker(); }catch(e){} }
}
function calDiaMas(delta){
  horariosDate = addDaysStr(horariosDate || todayStr(), delta);
  renderHorariosDia();
}
function calDiaFecha(v){
  if(!v) return;
  horariosDate = v;
  renderHorariosDia();
}
// Turno «de baja» que NO se guarda: lo pone la ficha del empleado (e.bajas). Así el calendario enseña «Baja» sin llenar la base de turnos.
function turnoBajaVirtual(emp, ds){
  const b = empBajaEn(emp, ds);
  return b ? {id: null, employeeId: emp.id, fecha: ds, tipo: 'B', entrada: '', salida: '', entrada2: '', salida2: '', notas: bajaTipoLabel(b.tipo), virtual: true} : null;
}
function renderHorariosDia(){
  const box = document.getElementById('horarios-cal-body');
  if(!box) return;
  const emps = areaEmployees();
  if(!emps.length){
    box.innerHTML = `<div class="empty es-vacio"><i class="ti ti-users"></i>${t("empty.employees")}</div>`;
    return;
  }
  const date = horariosDate || todayStr();
  const fecha = new Date(date + 'T12:00:00');
  const turnos = (DB.turnos||[]).filter(x => x.fecha === date);
  const filas = emps.map(emp => ({emp, turno: turnos.find(x => x.employeeId === emp.id) || turnoBajaVirtual(emp, date)}));
  const trabajan = filas.filter(f => f.turno && CAL_TRABAJA.includes(f.turno.tipo));
  const horas = filas.reduce((s, f) => s + (f.turno ? turnoHours(f.turno) : 0), 0);
  const descansan = filas.filter(f => f.turno && f.turno.tipo === 'D').length;
  const ausentes = filas.filter(f => f.turno && ['V','B'].includes(f.turno.tipo)).length;
  const sinTurno = filas.filter(f => !f.turno).length;

  // Eje de horas: de la primera entrada a la última salida, redondeado, con un mínimo para que la línea no quede enana.
  let ini = 24*60, fin = 0;
  trabajan.forEach(f => calTramos(f.turno).forEach(([a, b]) => { ini = Math.min(ini, a); fin = Math.max(fin, b); }));
  if(!trabajan.length || fin <= ini){ ini = 8*60; fin = 24*60; }
  let h0 = Math.floor(ini / 60), h1 = Math.ceil(fin / 60);
  if(h1 - h0 < 8){ h1 = Math.min(30, h0 + 8); }
  const span = (h1 - h0) * 60;
  const pos = m => ((m - h0*60) / span * 100).toFixed(2);
  const ticks = [];
  for(let h = h0; h <= h1; h += (h1 - h0 > 12 ? 2 : 1)) ticks.push(h);
  const ejeHtml = `<div class="cal-eje" aria-hidden="true">${ticks.map(h => `<span style="left:${pos(h*60)}%">${String(h % 24).padStart(2,'0')}</span>`).join('')}</div>`;
  // Cuántos hay trabajando en cada hora: lo que se mira para saber si el turno de comidas va corto de gente.
  const cobertura = [];
  for(let h = h0; h < h1; h++){
    let n = 0;
    trabajan.forEach(f => { if(calTramos(f.turno).some(([a, b]) => a < (h+1)*60 && b > h*60)) n++; });
    cobertura.push(n);
  }
  const maxCob = Math.max(1, ...cobertura);
  const cobHtml = trabajan.length ? `
    <div class="cal-cob">
      <span class="cal-cob-et">${gl({es:'Personal por hora', ca:'Personal per hora', en:'Staff per hour'})}</span>
      <div class="cal-cob-barras" role="img" aria-label="${escapeHtml(gl({es:'Personal por hora', ca:'Personal per hora', en:'Staff per hour'}) + ': ' + cobertura.map((n, i) => `${String((h0+i) % 24).padStart(2,'0')}h: ${n}`).join(', '))}">
        ${cobertura.map((n, i) => `<span class="cal-cob-b${n === maxCob && n > 0 ? ' is-max' : ''}${n === 0 ? ' is-cero' : ''}" style="height:${Math.max(6, n / maxCob * 100)}%" title="${String((h0+i) % 24).padStart(2,'0')}:00 · ${n}"><i>${n}</i></span>`).join('')}
      </div>
    </div>` : '';

  const rows = filas.map(({emp, turno}) => {
    if(!turno){
      return `<div class="cal-fila is-vacia"><div class="cal-fila-nom">${calEmpHtml(emp)}</div><div class="cal-fila-bar"><span class="cal-nada">${t('label.noShiftAssigned')}</span></div></div>`;
    }
    const tipo = SHIFT_TYPES[turno.tipo] || SHIFT_TYPES.C;
    const hh = turnoHours(turno);
    const tramos = calTramos(turno);
    const barra = tramos.length
      ? `<div class="cal-pista">${ticks.map(h => `<i style="left:${pos(h*60)}%"></i>`).join('')}${tramos.map(([a, b]) => `<span class="cal-seg" style="left:${pos(a)}%;width:${((b - a) / span * 100).toFixed(2)}%;background:${tipo.bg};color:${tipo.tx};border-color:${tipo.tx}" title="${escapeHtml(calHoraCorta(String(Math.floor(a/60)%24).padStart(2,'0') + ':' + String(a%60).padStart(2,'0')))}">${(b - a) >= 150 ? `<b>${String(Math.floor(a/60)%24).padStart(2,'0')}:${String(a%60).padStart(2,'0')}–${String(Math.floor(b/60)%24).padStart(2,'0')}:${String(b%60).padStart(2,'0')}</b>` : ''}</span>`).join('')}</div>`
      : `<span class="cal-chip-tipo" style="background:${tipo.bg};color:${tipo.tx}"><b>${turno.tipo}</b> ${escapeHtml(tipo.label)}</span>`;
    const menu = turno.virtual ? '' : ggMenuAcciones([
      {icono:'ti-pencil', texto:t('common.edit'), fn:`openTurnoModal(${turno.id})`, owner:true},
      {icono:'ti-trash', texto:t('common.delete'), fn:`deleteTurno(${turno.id})`, peligro:true, owner:true}
    ], {clase:'btn btn-fino mn-btn', tip:true});
    return `
      <div class="cal-fila">
        <div class="cal-fila-nom">${calEmpHtml(emp)}</div>
        <div class="cal-fila-bar">${barra}
          <div class="cal-fila-meta">${tramos.length ? `<span class="cal-chip-tipo" style="background:${tipo.bg};color:${tipo.tx}"><b>${turno.tipo}</b> ${escapeHtml(tipo.label)}</span><span class="cal-horario">${escapeHtml(turnoHorarioLabel(turno))}</span><span class="cal-horas">${hh.toFixed(1)}h</span>` : ''}${turno.notas ? `<span class="cal-nota"><i class="ti ti-note"></i> ${escapeHtml(turno.notas)}</span>` : ''}</div>
        </div>
        <div class="cal-fila-acc">${menu}</div>
      </div>`;
  }).join('');

  box.innerHTML = `
    <div class="cal-nav">
      <button type="button" class="btn btn-fino pr-ico" data-tip="${escapeHtml(gl({es:'Día anterior', ca:'Dia anterior', en:'Previous day'}))}" aria-label="${escapeHtml(gl({es:'Día anterior', ca:'Dia anterior', en:'Previous day'}))}" onclick="calDiaMas(-1)"><i class="ti ti-chevron-left"></i></button>
      <label class="cal-fecha" onclick="calAbrirSelectorFecha(this)"><span>${escapeHtml(fecha.toLocaleDateString(localeActual(), {weekday:'long', day:'numeric', month:'long', year:'numeric'}))}</span><input type="date" id="horarios-filter-date" value="${date}" onchange="calDiaFecha(this.value)" aria-label="${escapeHtml(t('common.date'))}"></label>
      <button type="button" class="btn btn-fino pr-ico" data-tip="${escapeHtml(gl({es:'Día siguiente', ca:'Dia següent', en:'Next day'}))}" aria-label="${escapeHtml(gl({es:'Día siguiente', ca:'Dia següent', en:'Next day'}))}" onclick="calDiaMas(1)"><i class="ti ti-chevron-right"></i></button>
      ${date !== todayStr() ? `<button type="button" class="btn btn-sm btn-fino" onclick="calDiaFecha(todayStr())">${t('common.today')}</button>` : ''}
    </div>
    ${calLeyendaHtml()}
    <div class="st-resumen cal-resumen">
      <div class="st-cel"><span class="st-cel-et">${gl({es:'Trabajan', ca:'Treballen', en:'Working'})}</span><span class="st-cel-v">${trabajan.length}</span><span class="st-cel-s">${gl({es:'de', ca:'de', en:'of'})} ${emps.length}</span></div>
      <div class="st-cel"><span class="st-cel-et">${gl({es:'Horas', ca:'Hores', en:'Hours'})}</span><span class="st-cel-v">${horas.toFixed(1)}h</span></div>
      <div class="st-cel"><span class="st-cel-et">${gl({es:'Descansan', ca:'Descansen', en:'Off'})}</span><span class="st-cel-v">${descansan + ausentes}</span></div>
      <div class="st-cel${sinTurno ? ' is-bajo' : ''}"><span class="st-cel-et">${gl({es:'Sin turno', ca:'Sense torn', en:'No shift'})}</span><span class="st-cel-v">${sinTurno}</span></div>
    </div>
    ${trabajan.length ? `<div class="cal-linea"><div class="cal-linea-cab"><span></span><div class="cal-linea-eje">${ejeHtml}</div></div>${cobHtml ? `<div class="cal-linea-cob"><span></span>${cobHtml}</div>` : ''}</div>` : ''}
    <div class="cal-filas">${rows}</div>
  `;
}

let calMesDatos = {};
function horariosMesCb(anio, mes){
  const hoy = new Date();
  horariosMonthOffset = (anio - hoy.getFullYear()) * 12 + (mes - hoy.getMonth());
  renderHorariosMes();
}
function renderHorariosMes(){
  const box = document.getElementById('horarios-cal-body');
  if(!box) return;
  const today = new Date();
  const base = new Date(today.getFullYear(), today.getMonth() + horariosMonthOffset, 1);
  const year = base.getFullYear(), month = base.getMonth();
  const startOffset = (new Date(year, month, 1).getDay() + 6) % 7; // lunes = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const empIds = new Set(areaEmployees().map(e => e.id));
  const counts = {}, porMes = {};
  let turnosMes = 0, horasMes = 0;
  (DB.turnos||[]).forEach(x => {
    if(!empIds.has(x.employeeId)) return;
    const k = (x.fecha||'').slice(0, 7);
    porMes[k] = (porMes[k]||0) + 1;
    if(k === `${year}-${String(month+1).padStart(2,'0')}`){
      turnosMes++; horasMes += turnoHours(x);
      if(CAL_TRABAJA.includes(x.tipo)) counts[x.fecha] = (counts[x.fecha]||0) + 1;
    }
  });
  const hoyDs = todayStr();
  let sinNadie = 0;
  let cells = '';
  for(let i = 0; i < startOffset; i++) cells += `<div class="cal-mes-vacia"></div>`;
  for(let day = 1; day <= daysInMonth; day++){
    const ds = dateStr(new Date(year, month, day));
    const count = counts[ds] || 0;
    const dow = (startOffset + day - 1) % 7;
    if(ds >= hoyDs && !count) sinNadie++;
    cells += `
      <button type="button" class="cal-mes-dia${ds === hoyDs ? ' is-hoy' : ''}${dow >= 5 ? ' es-finde' : ''}${count ? ' tiene' : ''}" onclick="goToHorariosDia('${ds}')" aria-label="${escapeHtml(`${day} ${monthFull(month)}: ${count === 1 ? t('hr2.oneShift') : t('hr2.nShifts').replace('${n}', count)}`)}">
        <span class="cal-mes-n">${day}</span>
        ${count ? `<span class="cal-mes-c"><i class="ti ti-users"></i> ${count}</span>` : ''}
      </button>`;
  }
  box.innerHTML = `
    <div class="cal-nav">${ggPeriodoHtml({anio: year, mes: month, cb: 'horariosMesCb', datos: porMes, anual: false})}${horariosMonthOffset !== 0 ? `<button type="button" class="btn btn-sm btn-fino" onclick="horariosMonthOffset=0;renderHorariosMes()">${t('common.today')}</button>` : ''}</div>
    <div class="st-resumen cal-resumen">
      <div class="st-cel"><span class="st-cel-et">${gl({es:'Turnos del mes', ca:'Torns del mes', en:'Shifts this month'})}</span><span class="st-cel-v">${turnosMes}</span></div>
      <div class="st-cel"><span class="st-cel-et">${gl({es:'Horas planificadas', ca:'Hores planificades', en:'Planned hours'})}</span><span class="st-cel-v">${horasMes.toFixed(0)}h</span></div>
      <div class="st-cel${sinNadie ? ' is-bajo' : ''}"><span class="st-cel-et">${gl({es:'Días sin nadie', ca:'Dies sense ningú', en:'Days with nobody'})}</span><span class="st-cel-v">${sinNadie}</span><span class="st-cel-s">${gl({es:'de hoy en adelante', ca:'d\'avui endavant', en:'from today on'})}</span></div>
    </div>
    <div class="cal-mes">
      ${t('days.short').map((d, i) => `<div class="cal-mes-cab${i >= 5 ? ' es-finde' : ''}">${d}</div>`).join('')}
      ${cells}
    </div>
  `;
}

function calSemanaMas(delta){
  horariosWeekOffset = delta === 0 ? 0 : horariosWeekOffset + delta;
  renderHorariosSemana();
}
function renderHorariosSemana(){
  const box = document.getElementById('horarios-cal-body');
  if(!box) return;
  const emps = areaEmployees();
  if(!emps.length){
    box.innerHTML = `<div class="empty es-vacio"><i class="ti ti-users"></i>${t("empty.employees")}</div>`;
    return;
  }
  const dates = getWeekDates(horariosWeekOffset);
  const dateStrs = dates.map(dateStr);
  const hoyDs = todayStr();
  const label = `${dates[0].toLocaleDateString(localeActual(),{day:'numeric',month:'short'})} – ${dates[6].toLocaleDateString(localeActual(),{day:'numeric',month:'short',year:'numeric'})}`;
  const turnoDe = (empId, ds) => (DB.turnos||[]).find(x => x.employeeId === empId && x.fecha === ds) || turnoBajaVirtual(emps.find(e => e.id === empId), ds);
  const porDia = dateStrs.map(() => 0);
  let totalGeneral = 0;
  const chip = (turno, ds) => {
    const tipo = SHIFT_TYPES[turno.tipo] || SHIFT_TYPES.C;
    const corto = calTurnoCorto(turno);
    const editable = editUnlocked && !turno.virtual;
    return `<${editable ? 'button type="button"' : 'span'} class="cal-turno${editable ? ' es-editable' : ''}" style="background:${tipo.bg};color:${tipo.tx}" ${editable ? `onclick="openTurnoModal(${turno.id})" aria-label="${escapeHtml(tipo.label + ' ' + corto)}"` : ''} title="${escapeHtml(tipo.label + (turnoHorarioLabel(turno) !== '—' ? ' · ' + turnoHorarioLabel(turno) : '') + (turno.notas ? ' — ' + turno.notas : ''))}"><b>${turno.tipo}</b>${corto ? `<span>${escapeHtml(corto)}</span>` : ''}</${editable ? 'button' : 'span'}>`;
  };
  const filas = emps.map(emp => {
    let totalH = 0;
    const celdas = dateStrs.map((ds, i) => {
      const turno = turnoDe(emp.id, ds);
      if(turno){ totalH += turnoHours(turno); if(CAL_TRABAJA.includes(turno.tipo)) porDia[i]++; }
      return {ds, turno};
    });
    totalGeneral += totalH;
    return {emp, celdas, totalH};
  });
  const tabla = `
    <div class="cal-sem-tabla table-wrap">
      <table class="cal-sem">
        <thead><tr><th>${t('th.employee')}</th>${dates.map((d, i) => `<th class="${dateStrs[i] === hoyDs ? 'is-hoy' : ''}${i >= 5 ? ' es-finde' : ''}"><button type="button" class="cal-sem-dia" onclick="goToHorariosDia('${dateStrs[i]}')" aria-label="${escapeHtml(weekDayFull(i) + ' ' + d.getDate())}">${weekDayShort(i)}<span>${d.getDate()}/${d.getMonth()+1}</span></button></th>`).join('')}<th class="cal-sem-tot">${t('label.totalHoursAbbrev')}</th></tr></thead>
        <tbody>
          ${filas.map(f => `<tr><td>${calEmpHtml(f.emp)}</td>${f.celdas.map(c => `<td class="${c.ds === hoyDs ? 'is-hoy' : ''}">${c.turno ? chip(c.turno, c.ds) : '<span class="cal-nada">—</span>'}</td>`).join('')}<td class="cal-sem-tot"><b>${f.totalH > 0 ? f.totalH.toFixed(1) + 'h' : '—'}</b></td></tr>`).join('')}
        </tbody>
        <tfoot><tr><td>${gl({es:'Trabajan', ca:'Treballen', en:'Working'})}</td>${porDia.map((n, i) => `<td class="${dateStrs[i] === hoyDs ? 'is-hoy' : ''}"><b>${n}</b></td>`).join('')}<td class="cal-sem-tot"><b>${totalGeneral.toFixed(1)}h</b></td></tr></tfoot>
      </table>
    </div>`;
  const tarjetas = `
    <div class="cal-sem-tarjetas">
      ${filas.map(f => `
        <section class="cal-sem-card">
          <div class="cal-sem-card-cab">${calEmpHtml(f.emp)}<b class="cal-sem-card-h">${f.totalH > 0 ? f.totalH.toFixed(1) + 'h' : '—'}</b></div>
          ${f.celdas.map((c, i) => `<div class="cal-sem-linea${c.ds === hoyDs ? ' is-hoy' : ''}"><span class="cal-sem-linea-d">${weekDayShort(i)} ${dates[i].getDate()}</span>${c.turno ? chip(c.turno, c.ds) : '<span class="cal-nada">—</span>'}</div>`).join('')}
        </section>`).join('')}
    </div>`;
  box.innerHTML = `
    <div class="cal-nav">
      <button type="button" class="btn btn-fino pr-ico" data-tip="${escapeHtml(t('title.prevWeek'))}" aria-label="${escapeHtml(t('title.prevWeek'))}" onclick="calSemanaMas(-1)"><i class="ti ti-chevron-left"></i></button>
      <strong class="cal-nav-txt">${escapeHtml(label)}</strong>
      <button type="button" class="btn btn-fino pr-ico" data-tip="${escapeHtml(t('title.nextWeek'))}" aria-label="${escapeHtml(t('title.nextWeek'))}" onclick="calSemanaMas(1)"><i class="ti ti-chevron-right"></i></button>
      ${horariosWeekOffset !== 0 ? `<button type="button" class="btn btn-sm btn-fino" onclick="calSemanaMas(0)">${t('common.today')}</button>` : ''}
      <span class="cal-nav-der"><button type="button" class="btn btn-fino" onclick="printWeeklySchedule()"><i class="ti ti-printer"></i> ${t('btn.printSchedule')}</button></span>
    </div>
    ${calLeyendaHtml()}
    ${tabla}${tarjetas}
  `;
}

// Hoja imprimible del horario semanal visible, para pegar en cocina/barra.
function printWeeklySchedule(){
  const emps = areaEmployees();
  const dates = getWeekDates(horariosWeekOffset);
  const dateStrs = dates.map(dateStr);
  const label = `${dates[0].toLocaleDateString(localeActual(),{day:'numeric',month:'short'})} – ${dates[6].toLocaleDateString(localeActual(),{day:'numeric',month:'short',year:'numeric'})}`;
  const headerCells = dates.map((d,i) => `<th>${weekDayShort(i)} ${d.getDate()}/${d.getMonth()+1}</th>`).join('');
  const rows = emps.map(emp => {
    const cells = dateStrs.map(ds => {
      const turno = (DB.turnos||[]).find(x => x.employeeId===emp.id && x.fecha===ds) || turnoBajaVirtual(emp, ds);
      if(!turno) return '<td>—</td>';
      const tipo = SHIFT_TYPES[turno.tipo] || SHIFT_TYPES.C;
      // Dos líneas: la hora en mono (lo que se mira de lejos en la pared) y el tipo de turno debajo.
      return `<td><span class="pr-num" style="display:block;text-align:left">${turno.tipo!=='D' ? escapeHtml(turnoHorarioLabel(turno)) : escapeHtml(tipo.label)}</span>${turno.tipo!=='D' ? `<span style="display:block;font-size:10.5px;color:#716C65">${escapeHtml(tipo.label)}</span>` : ''}</td>`;
    }).join('');
    return `<tr><td><strong>${escapeHtml(emp.name)}</strong>${emp.rol?` <span style="color:#716C65;font-size:11.5px;display:block">${escapeHtml(emp.rol)}</span>`:''}</td>${cells}</tr>`;
  }).join('');
  const body = `
    ${printReportHeaderHtml(t('btn.printSchedule'), label)}
    <table><thead><tr><th>${t('th.employee')}</th>${headerCells}</tr></thead>
    <tbody>${rows || `<tr><td colspan="8" class="pr-empty">${t('empty.employees')}</td></tr>`}</tbody></table>
  `;
  printReportWindow(t('btn.printSchedule'), body, {winSize:'width=900,height=1000', landscape:true});
}

function openTurnoModal(id, employeeId, fecha){
  if(!isOwnerSession() && !editUnlocked) return;
  let turno = id ? (DB.turnos||[]).find(x => x.id===id) : null;
  // Un empleado desactivado (baja temporal) no debería poder recibir turnos
  // NUEVOS — solo se conserva en la lista si el turno que se está editando
  // ya era suyo, para no romper la edición de algo ya asignado.
  const emps = areaEmployees().filter(e => e.active!==false || (turno && turno.employeeId===e.id));
  if(!emps.length){ showToast(t('msg.addEmployeesFirst')); return; }
  const state = turno ? {...turno} : {id:null, employeeId: employeeId||emps[0].id, fecha: fecha||dateStr(new Date()), tipo:'M', entrada:'09:00', salida:'17:00', notas:''};
  const empOptions = emps.map(e => `<option value="${e.id}"${e.id===state.employeeId?' selected':''}>${escapeHtml(e.name)}</option>`).join('');
  const tipoOptions = Object.entries(SHIFT_TYPES).map(([k,v]) => `<option value="${k}"${k===state.tipo?' selected':''}>${k} - ${v.label}</option>`).join('');
  const noHorario = ['D','V','B'].includes(state.tipo);
  const isPartido = state.tipo === 'P';
  // Este turno concreto sigue el patrón de un horario fijo activo: al
  // guardarlo hay que preguntar si el cambio es solo para hoy o para
  // siempre (todos los ${diaSemana} desde esta fecha) — ver saveTurno.
  const puedeElegirAlcance = turno && turno.origen === 'fijo' && !!horarioFijoDe(turno.employeeId);

  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><i class="ti ti-calendar-time"></i> ${state.id ? t('common.edit') : t('common.new')} ${t('hr2.shift')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    ${puedeElegirAlcance ? `<div class="pr-aviso cal-aviso"><i class="ti ti-repeat"></i><div class="pr-aviso-txt">${t('hr2.followsFixedSchedule')}</div></div>` : ''}
    <div class="field-row">
      <div class="field">
        <label>${t('hr2.employee')}</label>
        <select id="turno-employee">${empOptions}</select>
      </div>
      <div class="field">
        <label>${t('common.date')}</label>
        <input type="date" id="turno-fecha" value="${state.fecha}">
      </div>
    </div>
    <div class="field">
      <label>${t('hr2.shiftType')}</label>
      <select id="turno-tipo" onchange="turnoTipoChanged()">${tipoOptions}</select>
    </div>
    <div id="turno-horarios" style="display:${noHorario?'none':'block'}">
      <div class="field-row">
        <div class="field">
          <label>${isPartido?t('hr2.entryMorning'):t('hr2.clockIn')}</label>
          <input type="time" id="turno-entrada" value="${state.entrada}">
        </div>
        <div class="field">
          <label>${isPartido?t('hr2.exitMorning'):t('hr2.clockOut')}</label>
          <input type="time" id="turno-salida" value="${state.salida}">
        </div>
      </div>
      <div id="turno-partido" style="display:${isPartido?'block':'none'}">
        <div class="field-row">
          <div class="field">
            <label>${t('hr2.entryAfternoon')}</label>
            <input type="time" id="turno-entrada2" value="${state.entrada2||'16:00'}">
          </div>
          <div class="field">
            <label>${t('hr2.exitAfternoon')}</label>
            <input type="time" id="turno-salida2" value="${state.salida2||'23:00'}">
          </div>
        </div>
      </div>
    </div>
    <div id="turno-descanso-msg" class="cal-descanso" style="display:${noHorario?'block':'none'}">
      ${t('hr2.noScheduleThisDay')}
    </div>
    <div class="field">
      <label>${t('common.notes')}</label>
      <input type="text" id="turno-notas" value="${escapeHtml(state.notas||'')}" placeholder="${t('hr2.shiftNotesPh')}">
    </div>
    <div class="modal-footer">
      ${state.id ? `<button type="button" class="owner-only btn btn-fino is-off" style="margin-right:auto" onclick="deleteTurno(${state.id})"><i class="ti ti-trash"></i> ${t("common.delete")}</button>` : ''}
      <button type="button" class="btn btn-fino" onclick="closeModal()">${t("common.cancel")}</button>
      ${puedeElegirAlcance ? `
        <button type="button" class="btn btn-fino" onclick="saveTurno(${state.id}, 'dia')">${t('btn.onlyThisDay')}</button>
        <button type="button" class="btn btn-fino is-on" onclick="saveTurno(${state.id}, 'siempre')">${t('btn.forever')}</button>
      ` : `<button type="button" class="btn btn-fino is-on" onclick="saveTurno(${state.id||'null'})"><i class="ti ti-check"></i> ${t("common.save")}</button>`}
    </div>
  `);
}

function turnoTipoChanged(){
  const tipo = document.getElementById('turno-tipo').value;
  const noHorario = ['D','V','B'].includes(tipo);
  const isPartido = tipo === 'P';
  document.getElementById('turno-horarios').style.display = noHorario ? 'none' : 'block';
  document.getElementById('turno-partido').style.display = isPartido ? 'block' : 'none';
  document.getElementById('turno-descanso-msg').style.display = noHorario ? 'block' : 'none';
}

// "Para siempre": el hostelero cambió el horario de UN día concreto que
// seguía el patrón fijo y eligió que valga para todos los ${diaSemana}
// futuros, no solo hoy. Actualiza el propio patrón (el hueco de ESE día de
// la semana) y, con él, todos los turnos futuros —incluida esta fecha— que
// SIGAN siendo automáticos para ese mismo día de la semana. Un día que el
// hostelero ya hubiera tocado a mano en otro momento (aunque fuera el mismo
// día de la semana) no lleva origen:'fijo' y por tanto no se toca aquí:
// sigue siendo suyo, como siempre.
function aplicarCambioPermanentePatron(employeeId, desdeFecha, data){
  const hf = horarioFijoDe(employeeId);
  if(!hf) return;
  const diaSemana = (new Date(desdeFecha+'T00:00:00').getDay() + 6) % 7;
  hf.patron[diaSemana] = {tipo:data.tipo, entrada:data.entrada, salida:data.salida, entrada2:data.entrada2, salida2:data.salida2};
  (DB.turnos||[]).forEach(x => {
    if(x.employeeId!==employeeId || x.origen!=='fijo' || x.fecha < desdeFecha) return;
    if(((new Date(x.fecha+'T00:00:00').getDay() + 6) % 7) !== diaSemana) return;
    Object.assign(x, {tipo:data.tipo, entrada:data.entrada, salida:data.salida, entrada2:data.entrada2, salida2:data.salida2});
  });
}

async function saveTurno(id, alcance){
  if(!isOwnerSession() && !editUnlocked) return;
  const tipo = document.getElementById('turno-tipo').value;
  const noHorario = ['D','V','B'].includes(tipo);
  const isPartido = tipo === 'P';
  const data = {
    employeeId: parseInt(document.getElementById('turno-employee').value),
    fecha: document.getElementById('turno-fecha').value,
    tipo,
    entrada: noHorario ? '' : document.getElementById('turno-entrada').value,
    salida: noHorario ? '' : document.getElementById('turno-salida').value,
    entrada2: isPartido && document.getElementById('turno-entrada2') ? document.getElementById('turno-entrada2').value : '',
    salida2: isPartido && document.getElementById('turno-salida2') ? document.getElementById('turno-salida2').value : '',
    notas: document.getElementById('turno-notas').value.trim()
  };
  if(!DB.turnos) DB.turnos = [];
  let turno = id ? DB.turnos.find(x => x.id===id) : null;
  if(id && !turno){ showToast(t('msg.shiftNotFound')); return; }
  // Un empleado solo puede tener un turno por día: si ya hay OTRO turno (con
  // distinto id) para ese empleado+fecha, se sustituye en vez de crear o
  // dejar un duplicado que descuadraría las horas totales. Esto se comprueba
  // tanto al crear un turno nuevo como al EDITAR uno existente — antes solo
  // se comprobaba al crear, así que editar un turno para que coincidiera con
  // el empleado+fecha de otro ya existente dejaba los dos duplicados.
  const collision = DB.turnos.find(x => x.employeeId===data.employeeId && x.fecha===data.fecha && x.id !== id);
  const emp = DB.employees.find(x=>x.id===data.employeeId);
  // De baja ese día: no se le pone turno de trabajo (sí uno de «baja», descanso o vacaciones).
  if(emp && !['D','V','B'].includes(data.tipo) && empBajaEn(emp, data.fecha)){
    showToast(gl({es:`${emp.name} está de baja ese día (${bajaRangoTexto(empBajaEn(emp, data.fecha))}): no se le puede asignar un turno de trabajo.`, ca:`${emp.name} està de baixa aquest dia (${bajaRangoTexto(empBajaEn(emp, data.fecha))}): no se li pot assignar un torn de feina.`, en:`${emp.name} is on leave that day (${bajaRangoTexto(empBajaEn(emp, data.fecha))}): a work shift cannot be assigned.`}), 6000);
    return;
  }
  if(collision){
    // Antes esto se fusionaba en silencio: si ya había OTRO turno asignado
    // ese día para este empleado, se pisaba sin ningún aviso específico
    // (solo un texto genérico fijo en el modal, fácil de no leer). Ahora se
    // avisa con los datos concretos del turno que se va a sustituir.
    if(!(await confirmModal(t('msg.confirmOverwriteShift').replace('${name}', emp?emp.name:'?').replace('${date}', data.fecha).replace('${tipo}', collision.tipo)))) return;
    if(turno) DB.turnos = DB.turnos.filter(x => x.id !== turno.id);
    turno = collision;
  }
  // wasNew se calcula DESPUÉS de resolver la colisión: si un turno nuevo
  // (sin id) colisiona con uno existente, el resultado es una fusión sobre
  // el turno colisionante (no se crea fila nueva), así que el registro de
  // auditoría debe decir "editado", no "creado".
  const wasNew = !turno;
  if(turno){
    if(alcance === 'siempre' && turno.origen === 'fijo'){
      // Para siempre: actualiza el patrón y todos los ${diaSemana} futuros
      // que sigan siendo automáticos. Este turno se queda origen:'fijo'
      // (lo actualiza el propio bucle de arriba, por ser >= desdeFecha).
      aplicarCambioPermanentePatron(data.employeeId, data.fecha, data);
    } else {
      // Solo este día (o no había patrón que elegir): se suelta del
      // horario fijo para siempre — ni una regeneración futura ni un
      // cambio del patrón general de este empleado vuelven a tocarlo.
      delete turno.origen;
      Object.assign(turno, data);
    }
  } else {
    turno = {id: genId(), ...data};
    DB.turnos.push(turno);
  }
  logPersonalEvent(wasNew?'shiftCreated':'shiftEdited', {name: emp?emp.name:'?', fecha: data.fecha, tipo: data.tipo});
  saveDB();
  closeModal();
  renderHorariosTab();
  showToast(t('msg.shiftSaved'));
}

async function deleteTurno(id){
  if(!isOwnerSession() && !editUnlocked) return;
  if(!(await confirmModal(t('msg.confirmDeleteShift')))) return;
  const turno = (DB.turnos||[]).find(t => t.id===id);
  if(turno){
    const emp = DB.employees.find(x=>x.id===turno.employeeId);
    logPersonalEvent('shiftDeleted', {name: emp?emp.name:'?', fecha: turno.fecha, tipo: turno.tipo});
  }
  DB.turnos = (DB.turnos||[]).filter(t => t.id!==id);
  saveDB();
  closeModal();
  renderHorariosTab();
}

// Empleados del área actual (cocina o sala). El personal se gestiona por separado
// según desde qué carpeta (Cocina/Sala) se entre a Horarios.
function areaEmployees(){
  return DB.employees.filter(e => (e.area||'cocina') === currentArea());
}

// Registro de cambios sensibles de Personal (turnos, reseteos de PIN), para
// poder consultar quién cambió qué y cuándo — mismo espíritu que el
// historial de ajustes de Stock.
function logPersonalEvent(type, params){
  if(!DB.personalLog) DB.personalLog = [];
  DB.personalLog.push({
    id: genId(), fecha: todayStr(), hora: new Date().toTimeString().slice(0,5),
    createdAt: new Date().toISOString(), type, params: params||{}, area: currentArea()
  });
  if(DB.personalLog.length > 500) DB.personalLog = DB.personalLog.slice(-500);
  // Sigue viviendo en su propio Historial de Personal — esto es solo para
  // que también salga en el registro general. "Resetear PIN" es la única
  // de estas cuatro que de verdad duele si la hace quien no debe.
  const p = params || {};
  const typeLabel = {shiftCreated:t('audit.personal.shiftCreated'), shiftEdited:t('audit.personal.shiftEdited'), shiftDeleted:t('audit.personal.shiftDeleted'), pinReset:t('audit.personal.pinReset'), clockedByOther:t('audit.personal.clockedByOther'), fixedScheduleSet:t('audit.personal.fixedScheduleSet'), fixedScheduleRemoved:t('audit.personal.fixedScheduleRemoved')}[type] || type;
  logAudit('personal', `${typeLabel}: ${p.name||'?'}`, type==='pinReset' ? 'critical' : 'normal');
}

// Formatea una entrada del historial en el idioma activo. `desc` (texto ya
// formateado) se sigue leyendo para entradas antiguas guardadas antes de
// este cambio, así el historial previo no se rompe ni desaparece.
function formatPersonalLogEntry(e){
  if(e.desc && !e.type) return e.desc;
  const p = e.params || {};
  const shiftDetail = `${p.name} — ${p.fecha} (${p.tipo})`;
  switch(e.type){
    case 'shiftCreated': return t('personalLog.shiftCreated').replace('${detail}', shiftDetail);
    case 'shiftEdited': return t('personalLog.shiftEdited').replace('${detail}', shiftDetail);
    case 'shiftDeleted': return t('personalLog.shiftDeleted').replace('${detail}', shiftDetail);
    case 'pinReset': return t('personalLog.pinReset').replace('${name}', p.name);
    case 'clockedByOther': return t('personalLog.clockedByOther').replace('${name}', p.name).replace('${action}', p.action==='entrada'?t('hr2.clockIn'):t('hr2.clockOut')).replace('${via}', p.via==='owner_session'?t('common.owner'):t('label.businessPin'));
    case 'fixedScheduleSet': return t('personalLog.fixedScheduleSet').replace('${name}', p.name);
    case 'fixedScheduleRemoved': return t('personalLog.fixedScheduleRemoved').replace('${name}', p.name);
    default: return '';
  }
}

function openPersonalLogModal(){
  const log = [...(DB.personalLog||[])].filter(e => (e.area||'cocina')===currentArea()).sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || ''))).reverse().slice(0, 100);
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-history"></i> ${t('title.personalLog')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>${t('common.date')}</th><th>${t('th.time')}</th><th>${t('th.detail')}</th></tr></thead>
        <tbody>${log.length ? log.map(e => `<tr><td>${escapeHtml(e.fecha)}</td><td>${escapeHtml(e.hora)}</td><td>${escapeHtml(formatPersonalLogEntry(e))}</td></tr>`).join('') : `<tr><td colspan="3"><div class="empty" style="padding:14px">${t('empty.noPersonalLog')}</div></td></tr>`}</tbody>
      </table>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.close')}</button>
    </div>
  `);
}

let personalSearch = '';
function setPersonalSearch(val){
  personalSearch = val.toLowerCase();
  renderHorariosPersonal();
  // El repintado cambia el campo de sitio y se perdía el cursor tras cada letra.
  const campo = document.querySelector('#horarios-tab-content .pr-barra .search-input');
  if(campo){ campo.focus(); const n = campo.value.length; try{ campo.setSelectionRange(n, n); }catch(e){} }
}

// Iniciales para el avatar: primera letra del nombre y de su último apellido. El color del empleado va en el aro, no de fondo, para
// que la letra se lea siempre (con 30 colores a elegir, ni el blanco ni el negro sirven sobre todos).
function prIniciales(name){
  const p = String(name||'').trim().split(/\s+/).filter(Boolean);
  return ((p[0]||'?')[0] + (p.length > 1 ? p[p.length-1][0] : '')).toUpperCase();
}

// Ranking amistoso de ventas del mes (por camarero, a partir de camareroId
// en cada venta) + termómetro de clima del equipo (media de las respuestas
// de esta semana) — ambos solo para el propietario, con tono positivo, sin
// mostrar a nadie "el peor", solo reconocer a los que más venden.
// Las peticiones pendientes, los turnos larguísimos y el clima del equipo, ya calculados: el resumen de arriba y el bloque de «Requiere tu
// atención» salen de los mismos datos, así el número de la cifra y las filas de debajo no pueden contarse distinto.
function teamPulseData(){
  const area = currentArea();
  const swaps = (DB.turnoSwapRequests||[]).filter(r => r.status==='pending_owner').filter(r => {
    const from = DB.employees.find(e=>e.id===r.fromEmployeeId);
    return from && (from.area||'cocina')===area;
  });
  const vacations = (DB.vacationRequests||[]).filter(r => r.status==='pending').filter(r => {
    const emp = DB.employees.find(e=>e.id===r.employeeId);
    return emp && (emp.area||'cocina')===area;
  });
  const longShifts = getLongShiftWarnings().filter(x => (x.employee.area||'cocina')===area);
  // Solo los check-ins de esta área: cocina y sala son equipos distintos,
  // y mezclar su ánimo en una sola media no dice nada útil de ninguno de
  // los dos — antes se veía la del negocio entero en las dos pestañas.
  const wk = currentWeekKey();
  const mood = (DB.moodCheckins||[]).filter(c => c.weekKey===wk).filter(c => {
    const emp = DB.employees.find(e => e.id===c.employeeId);
    return (emp && (emp.area||'cocina')) === area;
  });
  const avg = mood.length ? mood.reduce((s,c)=>s+c.value,0) / mood.length : null;
  return {swaps, vacations, longShifts, mood, avg};
}
const PR_CARAS = ['ti-mood-cry','ti-mood-sad','ti-mood-empty','ti-mood-smile','ti-mood-happy'];

// Cuatro cifras arriba (mismo componente que el resumen de Stock): plantilla, quién está trabajando ahora, qué espera respuesta y cómo va el ánimo.
function prResumenHtml(allEmps, pulse){
  const activos = allEmps.filter(e => e.active !== false);
  const ahora = activos.filter(e => getOpenFichaje(e.id)).length;
  const pend = pulse.swaps.length + pulse.vacations.length;
  const inactivos = allEmps.length - activos.length;
  const deBaja = activos.filter(e => empEnBaja(e)).length;
  return `
    <div class="st-resumen pr-resumen">
      <div class="st-cel"><span class="st-cel-et">${gl({es:'En plantilla', ca:'A la plantilla', en:'On the team'})}</span><span class="st-cel-v">${activos.length}</span>${(deBaja || inactivos) ? `<span class="st-cel-s">${[deBaja ? deBaja + ' ' + gl({es:'de baja', ca:'de baixa', en:'on leave'}) : '', inactivos ? inactivos + ' ' + gl({es:'inactivos', ca:'inactius', en:'inactive'}) : ''].filter(Boolean).join(' · ')}</span>` : ''}</div>
      <div class="st-cel"><span class="st-cel-et">${gl({es:'Trabajando ahora', ca:'Treballant ara', en:'Working now'})}</span><span class="st-cel-v">${ahora}</span><span class="st-cel-s">${gl({es:'con fichaje abierto', ca:'amb fitxatge obert', en:'clocked in'})}</span></div>
      <button type="button" class="st-cel st-cel-btn owner-strict${pend ? ' is-bajo' : ''}" ${pend ? `onclick="document.getElementById('pr-atencion')?.scrollIntoView({behavior:'smooth',block:'start'})"` : 'disabled'}>
        <span class="st-cel-et">${gl({es:'Esperan respuesta', ca:'Esperen resposta', en:'Waiting for you'})}</span><span class="st-cel-v">${pend}</span><span class="st-cel-s">${gl({es:'cambios de turno y vacaciones', ca:'canvis de torn i vacances', en:'shift swaps and time off'})}</span></button>
      <div class="st-cel owner-strict"><span class="st-cel-et">${t('hr.moodPulse.title')}</span>
        <span class="st-cel-v">${pulse.avg == null ? '—' : `<i class="ti ${PR_CARAS[Math.min(4, Math.max(0, Math.round(pulse.avg)-1))]}"></i> ${pulse.avg.toFixed(1)}`}</span>
        <span class="st-cel-s">${pulse.avg == null ? gl({es:'sin respuestas esta semana', ca:'sense respostes aquesta setmana', en:'no answers this week'}) : pulse.mood.length + ' ' + (pulse.mood.length === 1 ? gl({es:'respuesta', ca:'resposta', en:'answer'}) : gl({es:'respuestas', ca:'respostes', en:'answers'}))}</span></div>
    </div>`;
}

// Lo que necesita una decisión del propietario, en filas con sus botones. Si no hay nada, no sale nada: un bloque vacío enseña a no mirarlo.
function prAtencionHtml(pulse){
  const filas = [];
  pulse.swaps.forEach(r => {
    const from = DB.employees.find(e=>e.id===r.fromEmployeeId);
    const to = DB.employees.find(e=>e.id===r.toEmployeeId);
    const turno = (DB.turnos||[]).find(x=>x.id===r.fromTurnoId);
    filas.push(`<div class="pr-aviso"><i class="ti ti-replace"></i>
      <div class="pr-aviso-txt">${t('swap.ownerPendingLine').replace('${from}', escapeHtml(from?from.name:'?')).replace('${to}', escapeHtml(to?to.name:'?')).replace('${date}', escapeHtml(turno?fechaLegibleCorta(turno.fecha):'?'))}</div>
      <div class="pr-aviso-bt"><button type="button" class="btn btn-sm btn-fino is-on" onclick="ownerApproveTurnoSwap(${r.id}, true)">${t('common.accept')}</button><button type="button" class="btn btn-sm btn-fino" onclick="ownerApproveTurnoSwap(${r.id}, false)">${t('common.reject')}</button></div></div>`);
  });
  pulse.vacations.forEach(r => {
    const emp = DB.employees.find(e=>e.id===r.employeeId);
    const summary = vacationAllowanceSummary(r.employeeId);
    filas.push(`<div class="pr-aviso"><i class="ti ti-beach"></i>
      <div class="pr-aviso-txt">${t('vacation.ownerPendingLine').replace('${name}', escapeHtml(emp?emp.name:'?')).replace('${from}', escapeHtml(r.fromDate)).replace('${to}', escapeHtml(r.toDate))}
        ${summary ? `<span class="pr-aviso-sub">${t('vacation.ownerPendingRemaining').replace('${remaining}', summary.remaining).replace('${total}', summary.total)}</span>` : ''}
        ${r.notes ? `<span class="pr-aviso-sub">${escapeHtml(r.notes)}</span>` : ''}</div>
      <div class="pr-aviso-bt"><button type="button" class="btn btn-sm btn-fino is-on" onclick="ownerRespondVacationRequest(${r.id}, true)">${t('common.accept')}</button><button type="button" class="btn btn-sm btn-fino" onclick="ownerRespondVacationRequest(${r.id}, false)">${t('common.reject')}</button></div></div>`);
  });
  pulse.longShifts.forEach(x => {
    filas.push(`<div class="pr-aviso is-rojo"><i class="ti ti-alert-triangle"></i>
      <div class="pr-aviso-txt"><strong>${escapeHtml(x.employee.name)}</strong> — ${x.horas.toFixed(1)}h ${t('hr.descanso.seguidas')}<span class="pr-aviso-sub">${t('hr.descanso.longShiftTitle')}</span></div></div>`);
  });
  if(!filas.length) return '';
  return `<div class="pr-atencion owner-strict" id="pr-atencion"><div class="es-tit">${gl({es:'Requiere tu atención', ca:'Requereix la teva atenció', en:'Needs your attention'})}</div>${filas.join('')}</div>`;
}

// Antigüedad en texto legible (días/meses/años) — sustituye a las antiguas
// estrellas, que se confundían con una valoración de desempeño.
function formatTenureText(fechaAlta){
  if(!fechaAlta) return null;
  const days = Math.floor((Date.now() - new Date(fechaAlta+'T00:00:00')) / 86400000);
  if(days < 0) return null;
  if(days < 30) return t('hr.tenure.days').replace('${n}', days);
  const months = Math.floor(days / 30.44);
  if(months < 12) return t('hr.tenure.months').replace('${n}', months);
  const years = Math.floor(days / 365.25);
  return t('hr.tenure.years').replace('${n}', years);
}

function renderHorariosPersonal(){
  const box = document.getElementById('horarios-tab-content');
  if(!box) return;
  const allEmps = areaEmployees();
  // Un empleado que entró con su propio usuario (Acceso Empleados) solo ve
  // su propia tarjeta aquí, no la de sus compañeros — antes veía a todo el
  // equipo del área igual que el dueño, y solo el PIN por tarjeta impedía
  // tocar la de otro, pero ni siquiera debería poder verla. El dueño (y
  // cualquier dispositivo sin una sesión de empleado concreta) sigue viendo
  // a todo el equipo, que es quien necesita gestionarlo.
  const myEmployeeId = loggedInEmployeeId();
  const visibleEmps = myEmployeeId != null ? allEmps.filter(e => e.id === myEmployeeId) : allEmps;
  const emps = personalSearch ? visibleEmps.filter(e => e.name.toLowerCase().includes(personalSearch) || (e.rol||'').toLowerCase().includes(personalSearch)) : visibleEmps;
  // El dueño ya se identificó a nivel de sesión al entrar: no tiene sentido
  // volver a pedirle el PIN del empleado (o del negocio) solo para abrir su
  // ficha de fichaje/horas, y la tarjeta debe dejar claro que está viendo la
  // ficha de gestión, no un kiosko de fichar como el que ve el propio
  // empleado.
  const isOwnerSession = (getAccessSession()||{}).type === 'owner';
  const isSala = currentArea()==='sala';

  // En Sala, las ventas quedan atribuidas a un camarero concreto: usamos eso
  // para un podio de ventas del mes (fomenta competitividad sana entre el
  // equipo), con ticket medio incluido.
  let monthSales = null;
  if(isSala){
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-01`;
    const salesThisMonth = activeSales().filter(s => s.date >= monthStart && s.camareroId);
    const byWaiter = {};
    salesThisMonth.forEach(s => {
      const id = String(s.camareroId);
      if(!byWaiter[id]) byWaiter[id] = {total:0, count:0};
      byWaiter[id].total += parseFloat(s.total)||0;
      byWaiter[id].count += 1;
    });
    monthSales = byWaiter;
  }

  // Condecoración 🥇🥈🥉 para los 3 que más facturan este mes (solo entre
  // activos) — se recalcula sola día a día según van entrando ventas, y al
  // empezar el mes siguiente vuelve a partir de cero.
  let medalByEmpId = null;
  if(isSala){
    const medals = ['<i class="ti ti-medal-2" style="color:#8A7440"></i>','<i class="ti ti-medal-2" style="color:#716C65"></i>','<i class="ti ti-medal-2" style="color:#8A4A3B"></i>'];
    // Sobre allEmps (todo el equipo), no sobre emps (lo que se ve en
    // pantalla) — si no, la vista de un solo empleado (la suya propia) le
    // pondría siempre 🥇 sea cual sea su facturación real.
    const ranked = allEmps.filter(e => e.active !== false)
      .map(e => ({id: e.id, total: (monthSales[String(e.id)]||{total:0}).total}))
      .filter(r => r.total > 0)
      .sort((a,b) => b.total - a.total)
      .slice(0, 3);
    medalByEmpId = {};
    ranked.forEach((r,i) => { medalByEmpId[String(r.id)] = medals[i]; });
  }

  const cardHtml = e => {
    const open = getOpenFichaje(e.id);
    const isInactive = e.active === false;
    const bajaHoy = !isInactive ? empBajaEn(e) : null;
    const tenureText = formatTenureText(e.fechaAlta);
    const w = monthSales ? (monthSales[String(e.id)] || {total:0, count:0}) : null;
    const medal = medalByEmpId ? medalByEmpId[String(e.id)] : null;
    const unreadMsgs = isOwnerSession ? directChatUnreadCount(e.id, true) : 0;
    /* Los iconos sueltos no se explican solos: cada uno lleva su rótulo, que sale al pasar el ratón o al enfocarlo con el teclado
       (data-tip, CSS al final) y es también su nombre accesible. Editar y eliminar van dentro del ⋯, como en el resto de pantallas. */
    const ico = (icono, texto, extra) => `class="btn btn-fino pr-ico${extra||''}" data-tip="${escapeHtml(texto)}" aria-label="${escapeHtml(texto)}"`;
    const wa = isOwnerSession && e.phone ? gl({es:'Enviar WhatsApp', ca:'Enviar WhatsApp', en:'Send WhatsApp'}) : '';
    return `
    <article class="pr-card${isInactive || bajaHoy ? ' is-baja' : ''}${open ? ' is-turno' : ''}" tabindex="0" role="button" aria-label="${escapeHtml(e.name)}" onclick="openEmployeePersonalCard(${e.id})" onkeydown="if((event.key==='Enter'||event.key===' ') && event.target===this){event.preventDefault();openEmployeePersonalCard(${e.id})}">
      <div class="pr-cab">
        <span class="pr-av" style="--c:${escapeHtml(e.color||'#DF7039')}" aria-hidden="true">${escapeHtml(prIniciales(e.name))}</span>
        <div class="pr-id">
          <b class="pr-nom">${escapeHtml(e.name)}${medal ? ` <span class="pr-medalla" title="${t('hr.podium.title')}">${medal}</span>` : ''}</b>
          <span class="pr-sub">${escapeHtml(e.rol||t('label.noRole'))}${tenureText ? ` · ${tenureText}` : ''}</span>
        </div>
        <div class="pr-estados">
        ${isInactive ? `<span class="pr-chip">${t('label.inactive')}</span>` : bajaHoy ? `<span class="pr-chip" style="background:#F5EBE7;color:#8A4A3B"><i class="ti ti-heart-handshake"></i> ${gl({es:'De baja', ca:'De baixa', en:'On leave'})}${bajaHoy.hasta ? ' · ' + gl({es:'hasta', ca:'fins', en:'until'}) + ' ' + escapeHtml(bajaFechaCorta(bajaHoy.hasta)) : ''}</span>` : open ? `<span class="pr-chip ok"><i class="ti ti-clock-play"></i> ${t('hr2.checkedInSince').replace('${time}', fmtHora(open.entrada))}</span>` : `<span class="pr-chip off">${t('hr2.offDuty')}</span>`}
        ${unreadMsgs ? `<span class="pr-chip msg"><i class="ti ti-message"></i> ${unreadMsgs}</span>` : ''}
        </div>
      </div>
      ${w ? `
      <div class="pr-ventas">
        <span>${t('hr.podium.sales')} <b>${fmtMoney(w.total)}</b></span>
        <span>${t('label.avgTicket')} <b>${fmtMoney(w.count?w.total/w.count:0)}</b></span>
      </div>` : ''}
      <div class="pr-pie">
        <span class="pr-ver"><i class="ti ${isOwnerSession?'ti-id-badge-2':'ti-click'}"></i> ${isOwnerSession ? gl({es:'Ver ficha', ca:'Veure fitxa', en:'Open profile'}) : gl({es:'Fichar', ca:'Fitxar', en:'Clock in'})}</span>
        <div class="pr-acc actions-cell" onclick="event.stopPropagation()" onkeydown="event.stopPropagation()">
          <button type="button" ${ico('ti-message', gl({es:'Enviar mensaje', ca:'Enviar missatge', en:'Send message'}))} onclick="openEmployeeDirectChat(${e.id}, ${isOwnerSession})"><i class="ti ti-message"></i></button>
          <button type="button" ${ico('ti-clipboard-list', t('title.workDistribution'))} onclick="navigate('distribucion');openDistEmployee(${e.id})"><i class="ti ti-clipboard-list"></i></button>
          ${wa ? `<a ${ico('ti-brand-whatsapp', wa)} href="https://wa.me/${escapeJsAttr(e.phone.replace(/[^\d+]/g,''))}" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i></a>` : ''}
          ${isOwnerSession && e.email ? `<a ${ico('ti-mail', t('title.sendEmail'))} href="mailto:${escapeJsAttr(e.email)}"><i class="ti ti-mail"></i></a>` : ''}
          <button type="button" ${ico('ti-calendar', t('title.employeeSchedule'), ' owner-strict')} onclick="openEmployeeScheduleChooser(${e.id})"><i class="ti ti-calendar"></i></button>
          ${ggMenuAcciones([
            {icono:'ti-id-badge-2', texto:t('title.editEmployee'), fn:`openEmployeeModal(${e.id})`, estricto:true},
            {icono:'ti-trash', texto:t('common.delete'), fn:`deleteEmployee(${e.id})`, peligro:true, estricto:true}
          ], {clase:'btn btn-fino mn-btn pr-ico', tip:true, etiqueta:gl({es:'Editar ficha o eliminar', ca:'Editar la fitxa o eliminar', en:'Edit profile or delete'})})}
        </div>
      </div>
    </article>`;
  };

  const listHtml = `<div class="pr-grid">${emps.map(cardHtml).join('')}</div>`;
  const pulse = isOwnerSession && myEmployeeId == null ? teamPulseData() : null;

  box.innerHTML = `
    ${pulse ? prResumenHtml(allEmps, pulse) + prAtencionHtml(pulse) : ''}
    ${myEmployeeId == null ? `
    <div class="toolbar pr-barra">
      <div class="left">
        <input type="text" class="search-input st-buscar" value="${escapeHtml(personalSearch)}" placeholder="${t('ph.searchEmployee')}" oninput="setPersonalSearch(this.value)">
      </div>
      <div class="pr-barra-bt">
        <button type="button" class="owner-strict btn btn-fino" onclick="openInformesEquipo()"><i class="ti ti-report"></i> ${gl({es:'Informes', ca:'Informes', en:'Reports'})}</button>
        <button type="button" class="owner-strict btn btn-fino" onclick="openPersonalLogModal()"><i class="ti ti-history"></i> ${t('title.personalLog')}</button>
        <button type="button" class="owner-strict btn btn-fino is-on" onclick="openEmployeeModal()"><i class="ti ti-plus"></i> ${t('btn.addEmployee')}</button>
      </div>
    </div>
    ` : ''}
    ${emps.length ? listHtml : `<div class="empty es-vacio"><i class="ti ${allEmps.length?'ti-search-off':'ti-users'}"></i>${allEmps.length?t('common.noResults'):t("empty.employees")}</div>`}
  `;
}

// El horario fijo es un patrón que se repite CADA SEMANA para siempre —
// Vacaciones y Baja no tienen sentido ahí (nadie está de vacaciones todos
// los lunes, para siempre): esos dos se siguen poniendo como excepción de
// un día concreto, no como parte del patrón general.
const HORARIO_FIJO_TIPOS = ['M','T','P','C','D'];
function horarioFijoDiaRowHtml(i, dia){
  const tipoOptions = HORARIO_FIJO_TIPOS.map(k => `<option value="${k}"${k===dia.tipo?' selected':''}>${k} - ${SHIFT_TYPES[k].label}</option>`).join('');
  const noHorario = dia.tipo === 'D';
  const isPartido = dia.tipo === 'P';
  return `
    <div class="cal-fijo-dia">
      <div class="cal-fijo-nom">${WEEK_DAYS[i]}</div>
      <div class="field cal-fijo-tipo">
        <label for="hf-tipo-${i}">${t('hr2.shiftType')}</label>
        <select id="hf-tipo-${i}" onchange="horarioFijoTipoChanged(${i})">${tipoOptions}</select>
      </div>
      <div class="cal-fijo-horas" id="hf-horas-${i}" style="display:${noHorario?'none':'flex'}">
        <div class="field"><label for="hf-entrada-${i}">${t('hr2.clockIn')}</label><input type="time" id="hf-entrada-${i}" value="${dia.entrada||'09:00'}"></div>
        <div class="field"><label for="hf-salida-${i}">${t('hr2.clockOut')}</label><input type="time" id="hf-salida-${i}" value="${dia.salida||'17:00'}"></div>
        <div class="cal-fijo-partido" id="hf-partido-${i}" style="display:${isPartido?'flex':'none'}">
          <div class="field"><label for="hf-entrada2-${i}">${t('hr2.entryAfternoon')}</label><input type="time" id="hf-entrada2-${i}" value="${dia.entrada2||'16:00'}"></div>
          <div class="field"><label for="hf-salida2-${i}">${t('hr2.exitAfternoon')}</label><input type="time" id="hf-salida2-${i}" value="${dia.salida2||'23:00'}"></div>
        </div>
      </div>
    </div>`;
}
function horarioFijoTipoChanged(i){
  const tipo = document.getElementById(`hf-tipo-${i}`).value;
  const noHorario = tipo === 'D';
  const isPartido = tipo === 'P';
  document.getElementById(`hf-horas-${i}`).style.display = noHorario ? 'none' : 'flex';
  document.getElementById(`hf-partido-${i}`).style.display = isPartido ? 'flex' : 'none';
}

// El patrón por defecto de un empleado nuevo se deja TODO en descanso: no
// se inventa un horario -de lunes a viernes, por ejemplo- que quizás no
// tenga nada que ver con lo que de verdad trabaja.
// Punto de entrada único, desde la propia tarjeta del empleado, a las tres
// formas de tener turnos: horario fijo para siempre, asignado por un
// periodo concreto, o sin nada asignado (se pone a mano en el Calendario
// cuando haga falta — no hace falta elegir nada para eso, solo cerrar).
function openEmployeeScheduleChooser(employeeId){
  const emp = DB.employees.find(e => e.id===employeeId);
  if(!emp) return;
  const hf = horarioFijoDe(employeeId);
  const opcion = (icono, titulo, desc, fn) => `
    <button type="button" class="pr-eleccion" onclick="${fn}">
      <span class="pr-eleccion-ico"><i class="ti ${icono}"></i></span>
      <span class="pr-eleccion-txt"><b>${titulo}</b><small>${desc}</small></span>
      <i class="ti ti-chevron-right pr-eleccion-flecha"></i>
    </button>`;
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><i class="ti ti-calendar"></i> ${escapeHtml(emp.name)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p class="ml-intro">${hf ? t('msg.employeeHasFixedSchedule') : t('msg.employeeNoFixedSchedule')}</p>
    <div class="pr-elecciones">
      ${opcion('ti-repeat', t('title.fixedSchedule'), t('hr2.chooserFixedDesc'), `closeModal();openHorarioFijoModal(${employeeId})`)}
      ${opcion('ti-calendar-plus', t('title.assignShiftsByPeriod'), t('hr2.chooserPeriodDesc'), `closeModal();openBulkTurnoModal(${employeeId})`)}
      ${opcion('ti-calendar-event', t('hr2.chooserNoneTitle'), t('hr2.chooserNoneDesc'), `closeModal();setHorariosTab('calendario')`)}
    </div>
  `);
}

function horarioFijoPatronVacio(){
  return Array.from({length:7}, () => ({tipo:'D', entrada:'', salida:'', entrada2:'', salida2:''}));
}
function openHorarioFijoModal(employeeId){
  // Solo empleados de ESTA área: cocina y sala son equipos separados, y un
  // desplegable que mezcla los dos deja asignar sin querer un horario fijo
  // de sala a alguien de cocina (o al revés) con un solo clic.
  const emps = areaEmployees();
  if(!emps.length){ showToast(t('msg.addEmployeesFirst')); return; }
  const empId = employeeId || emps[0].id;
  const empOptions = emps.map(e => `<option value="${e.id}"${e.id===empId?' selected':''}>${escapeHtml(e.name)}</option>`).join('');
  const hf = horarioFijoDe(empId);
  const patron = hf ? hf.patron : horarioFijoPatronVacio();

  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><i class="ti ti-repeat"></i> ${t('title.fixedSchedule')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p class="ml-intro">${t('hr2.fixedScheduleExplain')}</p>
    <div class="field">
      <label>${t('th.employee')}</label>
      <select id="hf-employee" onchange="openHorarioFijoModal(parseInt(this.value))">${empOptions}</select>
    </div>
    <div id="hf-dias" class="cal-fijo">
      ${patron.map((dia,i) => horarioFijoDiaRowHtml(i, dia)).join('')}
    </div>
    <div class="modal-footer">
      ${hf ? `<button type="button" class="btn btn-fino is-off" style="margin-right:auto" onclick="quitarHorarioFijo(${empId})"><i class="ti ti-trash"></i> ${t('btn.removeFixedSchedule')}</button>` : ''}
      <button type="button" class="btn btn-fino" onclick="closeModal()">${t("common.cancel")}</button>
      <button type="button" class="btn btn-fino is-on" onclick="saveHorarioFijo(${empId})"><i class="ti ti-check"></i> ${t("common.save")}</button>
    </div>
  `);
}

async function saveHorarioFijo(employeeId){
  if(!isOwnerSession() && !editUnlocked) return;
  const patron = Array.from({length:7}, (_,i) => {
    const tipo = document.getElementById(`hf-tipo-${i}`).value;
    const noHorario = ['D','V','B'].includes(tipo);
    const isPartido = tipo === 'P';
    return {
      tipo,
      entrada: noHorario ? '' : document.getElementById(`hf-entrada-${i}`).value,
      salida: noHorario ? '' : document.getElementById(`hf-salida-${i}`).value,
      entrada2: isPartido ? document.getElementById(`hf-entrada2-${i}`).value : '',
      salida2: isPartido ? document.getElementById(`hf-salida2-${i}`).value : '',
    };
  });
  if(!DB.horariosFijos) DB.horariosFijos = [];
  let hf = DB.horariosFijos.find(h => h.employeeId===employeeId);
  // El patrón cambia "desde hoy hacia delante, para siempre" — nunca toca
  // el pasado. Se borran únicamente los turnos FUTUROS que todavía llevaban
  // la marca del horario fijo (origen:'fijo'): un día que el hostelero ya
  // había tocado a mano se queda exactamente como estaba, ver saveTurno.
  const hoy = todayStr();
  DB.turnos = (DB.turnos||[]).filter(x => !(x.employeeId===employeeId && x.fecha>=hoy && x.origen==='fijo'));
  if(hf){
    hf.patron = patron;
    hf.activo = true;
    hf.generadoHasta = addDaysStr(hoy, -1); // fuerza a regenerar desde hoy con el patrón nuevo
  } else {
    hf = {id: genId(), employeeId, patron, activo: true, generadoHasta: addDaysStr(hoy, -1)};
    DB.horariosFijos.push(hf);
  }
  generarTurnosFijos();
  const emp = DB.employees.find(e=>e.id===employeeId);
  logPersonalEvent('fixedScheduleSet', {name: emp?emp.name:'?'});
  closeModal();
  renderHorariosTab();
  showToast(t('msg.fixedScheduleSaved'));
}

async function quitarHorarioFijo(employeeId){
  if(!isOwnerSession() && !editUnlocked) return;
  if(!(await confirmModal(t('msg.confirmRemoveFixedSchedule')))) return;
  DB.horariosFijos = (DB.horariosFijos||[]).filter(h => h.employeeId!==employeeId);
  // Los turnos futuros ya generados se quedan tal cual (no se borran solos):
  // quitar el horario fijo detiene la generación de MÁS turnos por delante,
  // no borra lo que ya estaba puesto.
  const emp = DB.employees.find(e=>e.id===employeeId);
  logPersonalEvent('fixedScheduleRemoved', {name: emp?emp.name:'?'});
  saveDB();
  closeModal();
  renderHorariosTab();
  showToast(t('msg.fixedScheduleRemoved'));
}

function openBulkTurnoModal(employeeId){
  // Igual que en openHorarioFijoModal: solo empleados de esta área.
  const emps = areaEmployees();
  if(!emps.length){ showToast(t('msg.addEmployeesFirst')); return; }
  const empOptions = emps.map(e => `<option value="${e.id}"${e.id===(employeeId||emps[0].id)?' selected':''}>${escapeHtml(e.name)}</option>`).join('');
  const today = new Date();
  const end = new Date(today); end.setDate(today.getDate()+6);

  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><i class="ti ti-calendar-plus"></i> ${t('title.assignShiftsByPeriod')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="field">
      <label>${t('th.employee')}</label>
      <select id="bulk-employee" onchange="renderBulkCalendar()">${empOptions}</select>
    </div>
    <div class="field-row">
      <div class="field">
        <label>${t('label.from')}</label>
        <input type="date" id="bulk-desde" value="${dateStr(today)}" onchange="renderBulkCalendar()">
      </div>
      <div class="field">
        <label>${t('label.to')}</label>
        <input type="date" id="bulk-hasta" value="${dateStr(end)}" onchange="renderBulkCalendar()">
      </div>
    </div>
    <div class="field">
      <label>${t('label.scheduleForEachDay')}</label>
      <div id="bulk-calendar"></div>
    </div>
    <div class="field">
      <label>${t('label.notesAppliedToAllDays')}</label>
      <input type="text" id="bulk-notas" placeholder="${t('ph.notesForAllShifts')}">
    </div>
    <p class="pr-ayuda">${t('msg.existingShiftReplaced')}</p>
    <div class="modal-footer">
      <button type="button" class="btn btn-fino" onclick="closeModal()">${t("common.cancel")}</button>
      <button type="button" class="btn btn-fino is-on" onclick="applyBulkTurno()"><i class="ti ti-check"></i> ${t('common.apply')}</button>
    </div>
  `);
  renderBulkCalendar();
}

function bulkTipoOptions(selected){
  return ['M','T','P','C'].map(k => `<option value="${k}"${k===selected?' selected':''}>${k} - ${SHIFT_TYPES[k].label}</option>`).join('');
}

function renderBulkCalendar(){
  const box = document.getElementById('bulk-calendar');
  if(!box) return;
  const desde = document.getElementById('bulk-desde').value;
  const hasta = document.getElementById('bulk-hasta').value;
  const employeeId = parseInt(document.getElementById('bulk-employee').value);
  if(!desde || !hasta || desde > hasta){
    box.innerHTML = `<p style="font-size:12px;color:var(--muted)">${t('label.validPeriod')}</p>`;
    return;
  }

  let html = '';
  const cursor = new Date(desde + 'T00:00:00');
  const end = new Date(hasta + 'T00:00:00');
  let guard = 0;
  while(cursor <= end && guard < 62){
    const ds = dateStr(cursor);
    const dow = (cursor.getDay()+6)%7;
    const existing = (DB.turnos||[]).find(x => x.employeeId===employeeId && x.fecha===ds);
    const isFestivo = !!existing && existing.tipo === 'D';
    const isPartido = !!existing && existing.tipo === 'P';
    const tipo = (existing && !isFestivo && !isPartido) ? existing.tipo : 'M';
    const entrada = existing?.entrada || '09:00';
    const salida = existing?.salida || '17:00';
    const entrada2 = existing?.entrada2 || '17:00';
    const salida2 = existing?.salida2 || '21:00';

    html += `
      <div class="bulk-day-card cal-bulk-dia" data-date="${ds}">
        <div class="cal-bulk-cab">
          <strong>${weekDayFull(dow)} ${cursor.getDate()}/${cursor.getMonth()+1}</strong>
          <label class="cal-bulk-chk"><input type="checkbox" class="bulk-day-festivo" ${isFestivo?'checked':''} onchange="toggleBulkDayFields(this)"> ${t('label.holiday')}</label>
        </div>
        <div class="bulk-day-fields" style="${isFestivo?'display:none':''}">
          <label class="cal-bulk-chk"><input type="checkbox" class="bulk-day-partido" ${isPartido?'checked':''} onchange="toggleBulkDayFields(this)"> ${t('label.splitShift2Legs')}</label>
          <div class="field-row bulk-day-seguido" style="${isPartido?'display:none':''}">
            <select class="bulk-day-tipo">${bulkTipoOptions(tipo)}</select>
            <input type="time" class="bulk-day-entrada" value="${entrada}">
            <input type="time" class="bulk-day-salida" value="${salida}">
          </div>
          <div class="field-row bulk-day-partido-fields" style="${isPartido?'':'display:none'}">
            <input type="time" class="bulk-day-entrada1" value="${entrada}">
            <input type="time" class="bulk-day-salida1" value="${salida}">
            <input type="time" class="bulk-day-entrada2" value="${entrada2}">
            <input type="time" class="bulk-day-salida2" value="${salida2}">
          </div>
        </div>
      </div>
    `;
    cursor.setDate(cursor.getDate()+1);
    guard++;
  }
  box.innerHTML = html;
}

function toggleBulkDayFields(el){
  const card = el.closest('.bulk-day-card');
  const festivo = card.querySelector('.bulk-day-festivo').checked;
  const partido = card.querySelector('.bulk-day-partido').checked;
  card.querySelector('.bulk-day-fields').style.display = festivo ? 'none' : '';
  card.querySelector('.bulk-day-seguido').style.display = partido ? 'none' : '';
  card.querySelector('.bulk-day-partido-fields').style.display = partido ? '' : 'none';
}

function applyBulkTurno(){
  const employeeId = parseInt(document.getElementById('bulk-employee').value);
  const notas = document.getElementById('bulk-notas').value.trim();
  const cards = document.querySelectorAll('.bulk-day-card');
  if(!cards.length){ showToast(t('msg.checkDates')); return; }

  if(!DB.turnos) DB.turnos = [];
  let count = 0, saltadosBaja = 0;
  cards.forEach(card => {
    const ds = card.dataset.date;
    const festivo = card.querySelector('.bulk-day-festivo').checked;
    const partido = card.querySelector('.bulk-day-partido').checked;
    let data;
    if(festivo){
      data = {tipo:'D', entrada:'', salida:'', entrada2:'', salida2:'', notas};
    } else if(partido){
      data = {
        tipo:'P',
        entrada: card.querySelector('.bulk-day-entrada1').value,
        salida: card.querySelector('.bulk-day-salida1').value,
        entrada2: card.querySelector('.bulk-day-entrada2').value,
        salida2: card.querySelector('.bulk-day-salida2').value,
        notas
      };
    } else {
      data = {
        tipo: card.querySelector('.bulk-day-tipo').value,
        entrada: card.querySelector('.bulk-day-entrada').value,
        salida: card.querySelector('.bulk-day-salida').value,
        entrada2: '', salida2: '',
        notas
      };
    }
    if(!['D','V','B'].includes(data.tipo) && empEnBaja(employeeId, ds)){ saltadosBaja++; return; }   // de baja ese día: no se le pone turno de trabajo
    const existing = DB.turnos.find(x => x.employeeId===employeeId && x.fecha===ds);
    if(existing){ delete existing.origen; Object.assign(existing, data); } // suelta el día del horario fijo, ver saveTurno
    else DB.turnos.push({id: genId(), employeeId, fecha: ds, ...data});
    count++;
  });
  saveDB();
  closeModal();
  renderHorariosTab();
  showToast(count===1 ? t('hr2.oneShiftAssigned') : t('hr2.nShiftsAssigned').replace('${n}', count));
  if(saltadosBaja) setTimeout(() => showToast(gl({es:`${saltadosBaja} día(s) no se asignaron: la persona está de baja esos días.`, ca:`${saltadosBaja} dia(es) no s'han assignat: la persona està de baixa aquests dies.`, en:`${saltadosBaja} day(s) were not assigned: the person is on leave those days.`}), 6000), 500);
}

// Paleta amplia a propósito (para poder distinguir a golpe de vista a
// muchos empleados a la vez, sin tener que abrir el selector de color
// nativo cada vez) — cubre toda la rueda de color con tonos bien
// diferenciados entre sí, no solo unos pocos básicos.
const EMPLOYEE_COLOR_CHOICES = [
  '#E74C3C','#C0392B','#DF7039','#E67E22','#F39C12','#F1C40F','#D4AC0D',
  '#2ECC71','#27AE60','#1ABC9C','#16A085','#00B8A9','#3498DB','#2980B9',
  '#5DADE2','#2E86C1','#5B6DCD','#6C5CE7','#8E44AD','#9B59B6','#AF7AC5',
  '#E056A0','#EC7063','#C2185B','#795548','#6D4C41','#546E7A','#34495E',
  '#95A5A6','#7F8C8D',
];
function prElegirColor(btn){
  const c = btn.dataset.c;
  const inp = document.getElementById('emp-color');
  if(inp) inp.value = c;
  document.querySelectorAll('#modal-box .pr-sw').forEach(b => b.classList.toggle('is-sel', b === btn));
}
function prColorTecleado(inp){
  document.querySelectorAll('#modal-box .pr-sw').forEach(b => b.classList.toggle('is-sel', b.dataset.c.toLowerCase() === inp.value.toLowerCase()));
}

/* ---------- De baja (ficha del empleado) ---------- */
function bajaTipoCambia(){
  const t = document.getElementById('emp-baja-tipo').value;
  const ex = document.getElementById('emp-baja-explica'); if(ex) ex.textContent = bajaExplicacionTipo(t);
  const cf = document.getElementById('emp-baja-compl-f'); if(cf) cf.style.display = ['enfermedad', 'accidente'].includes(t) ? '' : 'none';
}
function bajaFichaHtml(e){
  const v = empBajaVigente(e);
  const hoy = todayStr();
  const f = v || {desde: hoy, hasta: '', tipo: 'enfermedad', nota: ''};
  const ant = empBajasLista(e).filter(b => b !== v).sort((a, b) => a.desde < b.desde ? 1 : -1);
  const tipos = BAJA_TIPOS.map(k => `<option value="${k}"${f.tipo === k ? ' selected' : ''}>${escapeHtml(bajaTipoLabel(k))}</option>`).join('');
  return `
      <label class="pr-opcion owner-strict">
        <input type="checkbox" id="emp-baja-on" ${v ? 'checked' : ''} onchange="document.getElementById('emp-baja-campos').style.display=this.checked?'':'none'">
        <span><b>${gl({es:'De baja', ca:'De baixa', en:'On leave'})}</b><small>${gl({es:'Sigue en la plantilla, pero durante estas fechas no ficha, no recibe turnos, tareas ni reparto, y si entra con su PIN solo ve el aviso de que está de baja.', ca:'Continua a la plantilla, però durant aquestes dates no fitxa, no rep torns, tasques ni repartiment, i si entra amb el PIN només veu l\'avís que està de baixa.', en:'Stays on the team, but during these dates they cannot clock in or get shifts, tasks or deliveries, and if they sign in with their PIN they only see a leave notice.'})}</small></span>
      </label>
      <div id="emp-baja-campos" style="${v ? '' : 'display:none'};margin:4px 0 12px 30px">
        <div class="grid-2" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px">
          <div class="field"><label for="emp-baja-desde">${gl({es:'Desde', ca:'Des de', en:'From'})}</label><input type="date" id="emp-baja-desde" value="${escapeHtml(f.desde)}"></div>
          <div class="field"><label for="emp-baja-hasta">${gl({es:'Hasta (si se sabe)', ca:'Fins (si se sap)', en:'Until (if known)'})}</label><input type="date" id="emp-baja-hasta" value="${escapeHtml(f.hasta || '')}"></div>
        </div>
        <div class="field"><label for="emp-baja-tipo">${gl({es:'Tipo', ca:'Tipus', en:'Type'})}</label><select id="emp-baja-tipo" onchange="bajaTipoCambia()">${tipos}</select></div>
        <p class="pr-ayuda" id="emp-baja-explica">${escapeHtml(bajaExplicacionTipo(f.tipo))}</p>
        <div class="field" id="emp-baja-compl-f" style="${['enfermedad','accidente'].includes(f.tipo) ? '' : 'display:none'}"><label for="emp-baja-compl">${gl({es:'Tu convenio completa hasta (% del sueldo, opcional)', ca:'El teu conveni completa fins a (% del sou, opcional)', en:'Your collective agreement tops up to (% of salary, optional)'})}</label><input type="number" id="emp-baja-compl" min="0" max="100" step="1" inputmode="decimal" placeholder="0" value="${f.complemento ? escapeHtml(String(f.complemento)) : ''}"></div>
        <div class="field"><label for="emp-baja-nota">${gl({es:'Nota interna (opcional)', ca:'Nota interna (opcional)', en:'Internal note (optional)'})}</label><input type="text" id="emp-baja-nota" maxlength="120" value="${escapeHtml(f.nota || '')}"></div>
        <p class="pr-ayuda">${gl({es:'⚠️ No apuntes diagnósticos ni datos médicos: son datos de salud y no deben guardarse aquí. Los meses ya cerrados no cambian por una baja apuntada después del cierre. Sin fecha «hasta», la baja sigue abierta hasta que desmarques esta casilla. La app estima lo que paga la empresa (en la Cuenta de Resultados, con nómina automática), y ajusta también el Modelo 111 (excedencia y nacimiento: sin retención; baja por enfermedad: solo sobre lo que paga la empresa). No afina la cuota de IT ni las recaídas, y la nómina real de la baja la cierra tu gestoría.', ca:'⚠️ No apuntis diagnòstics ni dades mèdiques: són dades de salut i no s\'han de guardar aquí. Sense data «fins», la baixa continua oberta fins que desmarquis aquesta casella. L\'app estima el que paga l\'empresa (al Compte de Resultats, amb nòmina automàtica), i ajusta també el Model 111 (excedència i naixement: sense retenció; baixa per malaltia: només sobre el que paga l\'empresa). No afina la quota d\'IT ni les recaigudes, i la nòmina real de la baixa la tanca la teva gestoria.', en:'⚠️ Do not write diagnoses or medical details: they are health data and must not be stored here. With no «until» date the leave stays open until you untick this box. The app estimates what the employer pays (in the Profit and Loss, with automatic payroll), and also adjusts Form 111 (unpaid leave and birth: no withholding; sick leave: only on what the employer pays). It does not refine the sick-leave contribution or relapses, and your accountant settles the real payroll for the leave.'})}</p>
      </div>
      ${ant.length ? `<p class="pr-ayuda" style="margin:0 0 10px 30px"><b>${gl({es:'Bajas anteriores', ca:'Baixes anteriors', en:'Previous leaves'})}:</b> ${ant.map(b => escapeHtml(bajaTipoLabel(b.tipo)) + ' ' + escapeHtml(bajaRangoTexto(b))).join(' · ')}</p>` : ''}`;
}
// Aplica lo escrito en la ficha a e.bajas. Devuelve un texto de error (y no cambia nada) si algo no cuadra.
function bajaRegenerarHorarioFijo(emp){
  // Cerrar, acortar o cancelar una baja deja días sin turno si el horario fijo ya se había generado por delante: se regenera desde hoy
  // (generarTurnosFijos nunca pisa un turno que ya exista).
  const hf = (DB.horariosFijos || []).find(h => h.employeeId === emp.id && h.activo !== false);
  if(hf) hf.generadoHasta = addDaysStr(todayStr(), -1);
}
function bajaAplicarDeFicha(emp){
  const on = document.getElementById('emp-baja-on');
  if(!on) return null;   // empleado nuevo o inactivo: sin sección
  const r = bajaAplicarDeFichaInterno(emp, on);
  if(r === null) { bajaRegenerarHorarioFijo(emp); if(typeof generarTurnosFijos === 'function') setTimeout(generarTurnosFijos, 0); }
  return r;
}
function bajaAplicarDeFichaInterno(emp, on){
  const v = empBajaVigente(emp);
  const hoy = todayStr();
  if(!on.checked){
    if(!v) return null;
    // Desmarcar = cerrar la baja. Si empezó antes de hoy, termina AYER (hoy vuelve a trabajar); si empezaba hoy o más adelante, se cancela.
    if(v.desde < hoy) v.hasta = addDaysStr(hoy, -1);
    else emp.bajas = empBajasLista(emp).filter(b => b !== v);   // empezaba hoy o más adelante: se cancela, no queda registro
    return null;
  }
  const desde = document.getElementById('emp-baja-desde').value;
  const hasta = document.getElementById('emp-baja-hasta').value;
  const tipo = document.getElementById('emp-baja-tipo').value;
  const nota = document.getElementById('emp-baja-nota').value.trim();
  const complemento = ['enfermedad', 'accidente'].includes(tipo) ? Math.min(100, Math.max(0, parseFloat(document.getElementById('emp-baja-compl').value) || 0)) : 0;
  if(!desde) return gl({es:'Pon la fecha desde la que está de baja.', ca:'Posa la data des de la qual està de baixa.', en:'Enter the date the leave starts.'});
  if(hasta && hasta < desde) return gl({es:'La fecha «hasta» no puede ser anterior a «desde».', ca:'La data «fins» no pot ser anterior a «des de».', en:'The «until» date cannot be before «from».'});
  const otras = empBajasLista(emp).filter(b => b !== v);
  const pisa = otras.find(b => b.desde <= (hasta || '9999-12-31') && (!b.hasta || b.hasta >= desde));
  if(pisa) return gl({es:'Esas fechas se solapan con otra baja ya registrada.', ca:'Aquestes dates se solapen amb una altra baixa ja registrada.', en:'These dates overlap another leave already recorded.'});
  if(v){ Object.assign(v, {desde, hasta, tipo, nota, complemento}); }
  else { emp.bajas = empBajasLista(emp).concat([{id: genId(), desde, hasta, tipo, nota, complemento, creada: Date.now()}]); }
  // Los turnos que el horario fijo ya había generado dentro de la baja sobran; los puestos a mano se avisan, no se tocan.
  const dentro = t => t.employeeId === emp.id && t.fecha >= desde && (!hasta || t.fecha <= hasta) && !['D','V','B'].includes(t.tipo);
  const auto = (DB.turnos || []).filter(t => dentro(t) && t.origen === 'fijo');
  if(auto.length){ const ids = new Set(auto.map(t => t.id)); DB.turnos = DB.turnos.filter(t => !ids.has(t.id)); }
  const manual = (DB.turnos || []).filter(t => dentro(t)).length;
  if(manual) setTimeout(() => showToast(gl({es:`Ojo: ${emp.name} tiene ${manual} turno(s) puestos a mano dentro de la baja. Revísalos en Horarios.`, ca:`Atenció: ${emp.name} té ${manual} torn(s) posats a mà dins de la baixa. Revisa'ls a Horaris.`, en:`Note: ${emp.name} has ${manual} manually set shift(s) during the leave. Review them in Schedules.`}), 7000), 400);
  return null;
}
function openEmployeeModal(id){
  const e = id ? DB.employees.find(x => x.id===id) : {name:'', rol:'', color:'#8A7440', area: currentArea()};
  const areaNombre = (e.area||currentArea())==='sala' ? t('folder.sala.title') : t('folder.cocina.title');
  const colorActual = (e.color||'#DF7039');
  const opcion = (idCampo, marcado, titulo, ayuda, extra) => `
    <label class="pr-opcion owner-strict">
      <input type="checkbox" id="${idCampo}" ${marcado ? 'checked' : ''}>
      <span><b>${titulo}</b>${ayuda ? `<small>${ayuda}</small>` : ''}</span>
    </label>`;
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3>${id ? `<span class="pr-av pr-av-s" style="--c:${escapeHtml(colorActual)}">${escapeHtml(prIniciales(e.name))}</span> ` : ''}${id ? t('title.editEmployee') : t('title.newEmployee')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>

    <div class="pr-sec">
      <div class="es-tit">${gl({es:'Quién es', ca:'Qui és', en:'Who they are'})}</div>
      <div class="field">
        <label for="emp-name">${t('common.name')}</label>
        <input type="text" id="emp-name" value="${escapeHtml(e.name)}" placeholder="${t('ph.employeeName')}">
      </div>
      <div class="field-row">
        <div class="field">
          <label for="emp-rol">${t('label.role')}</label>
          <input type="text" id="emp-rol" value="${escapeHtml(e.rol||'')}" placeholder="${t('ph.roleExample')}">
        </div>
        <div class="field owner-strict">
          <label for="emp-dni">${gl({es:'DNI / NIE', ca:'DNI / NIE', en:'ID number'})}</label>
          <input type="text" id="emp-dni" maxlength="20" autocomplete="off" value="${escapeHtml(e.dni||e.nif||'')}" placeholder="${gl({es:'Sale en sus informes', ca:'Surt als seus informes', en:'Shown on their reports'})}">
        </div>
      </div>
      <div class="field">
        <label>${t('label.identifyingColor')}</label>
        <div class="pr-colores" role="group" aria-label="${escapeHtml(t('label.identifyingColor'))}">
          ${EMPLOYEE_COLOR_CHOICES.map(c => `<button type="button" class="pr-sw${c.toLowerCase()===colorActual.toLowerCase() ? ' is-sel' : ''}" data-c="${c}" style="--c:${c}" aria-label="${c}" onclick="prElegirColor(this)"></button>`).join('')}
        </div>
        <div class="pr-otro-color"><input type="color" id="emp-color" value="${escapeHtml(colorActual)}" aria-label="${escapeHtml(gl({es:'Otro color', ca:'Un altre color', en:'Another colour'}))}" oninput="prColorTecleado(this)"> <span>${gl({es:'Otro color', ca:'Un altre color', en:'Another colour'})}</span></div>
      </div>
    </div>

    <div class="pr-sec">
      <div class="es-tit">${gl({es:'Cómo localizarle', ca:'Com localitzar-lo', en:'How to reach them'})}</div>
      <div class="field-row">
        <div class="field">
          <label for="emp-phone">${t('common.phone')}</label>
          <input type="tel" id="emp-phone" value="${escapeHtml(e.phone||'')}" placeholder="${t('ph.egPhone')}">
        </div>
        <div class="field">
          <label for="emp-email">${t('common.email')}</label>
          <input type="email" id="emp-email" value="${escapeHtml(e.email||'')}" placeholder="ejemplo@correo.com">
        </div>
      </div>
      <p class="pr-ayuda">${t('msg.forCommentsOrDocs')}</p>
    </div>

    <div class="pr-sec owner-strict">
      <div class="es-tit">${gl({es:'Vacaciones', ca:'Vacances', en:'Time off'})}</div>
      <div class="field">
        <label for="emp-vacation-days">${t('label.vacationDaysPerYear')}</label>
        <input type="number" id="emp-vacation-days" min="0" step="1" placeholder="${t('ph.notSet')}" value="${e.vacationDaysPerYear!=null?e.vacationDaysPerYear:''}">
        <p class="pr-ayuda">${t('msg.vacationDaysPerYearHelp')}</p>
      </div>
    </div>

    <div class="pr-sec owner-strict">
      <div class="es-tit">${gl({es:'Acceso y permisos', ca:'Accés i permisos', en:'Access and permissions'})}</div>
      ${id ? opcion('emp-active', e.active!==false, t('label.employeeActive').replace('${area}', areaNombre), t('msg.employeeActiveDesc')) : ''}
      ${id && e.active !== false ? bajaFichaHtml(e) : ''}
      ${opcion('emp-can-edit', e.canUnlockEdit, t('label.canUnlockEditMode').replace('${area}', areaNombre), t('msg.canUnlockEditModeDesc'))}
      ${(e.area||currentArea())==='sala' ? opcion('emp-es-repartidor', e.esRepartidor, t('label.isDeliveryRider'), t('msg.isDeliveryRiderDesc')) : ''}
      ${id ? `
      <div class="pr-pin">
        <div><b>${t('label.clockInPin')}</b><small>${e.pinChanged ? t('msg.employeeSetOwnPin') : t('msg.defaultPinExplainer')}</small></div>
        <button type="button" class="btn btn-sm btn-fino" onclick="resetEmployeePin(${id})"><i class="ti ti-key"></i> ${t('btn.resetPinTo1234')}</button>
      </div>` : ''}
    </div>

    <div class="modal-footer">
      ${id ? `<button type="button" class="owner-strict btn btn-fino is-off" style="margin-right:auto" onclick="deleteEmployee(${id})"><i class="ti ti-trash"></i> ${t("common.delete")}</button>` : ''}
      <button type="button" class="btn btn-fino" onclick="closeModal()">${t("common.cancel")}</button>
      <button type="button" class="btn btn-fino is-on" onclick="saveEmployee(${id||'null'})"><i class="ti ti-check"></i> ${t("common.save")}</button>
    </div>
  `);
}

async function resetEmployeePin(id){
  // El botón ya está oculto a quien no sea propietario (.owner-strict), pero
  // eso solo esconde el botón — esta comprobación es la que de verdad impide
  // que se llame desde la consola sin ser el propietario.
  if(!isOwnerSession()) return;
  const e = DB.employees.find(x=>x.id===id);
  if(!e) return;
  // Ya sabemos que es el propietario, así que no hace falta pedir otro PIN
  // — pero sí una confirmación explícita, porque deja el PIN de esa persona
  // en el valor por defecto (1234) hasta que vuelva a cambiarlo.
  if(!(await confirmModal(t('msg.confirmResetEmployeePin').replace('${name}', e.name)))) return;
  e.pin = hashPin('1234', codigoNegocioParaPin());
  pinH3Borrar(e, 'pin');   // el H3 del PIN anterior ya no corresponde (el de fábrica se queda solo en H2)
  e.pinChanged = false;
  pinFrenoOlvidar(pinFrenoIdEmpleado(e.name));   // con el PIN de fábrica recién puesto no tiene que esperar por los fallos de antes (en este aparato)
  logPersonalEvent('pinReset', {name: e.name});
  saveDB();
  showToast(t('msg.pinResetDone'));
  openEmployeeModal(id);
}

function saveEmployee(id){
  // El botón "Añadir/Editar empleado" ya está oculto a quien no sea
  // propietario (.owner-strict), pero eso solo esconde el botón — esta
  // comprobación es la que de verdad impide dar de alta un empleado o
  // tocar canUnlockEdit (acceso a costes/márgenes) llamando a la función
  // directamente sin ser el propietario.
  //
  // ⚠️ Y tiene que DECIRLO. Hacía `return` a secas: el jefe de cocina, que
  // sí tiene permiso de edición de su área, llegaba al formulario, rellenaba,
  // pulsaba Guardar y no pasaba nada — ni se cerraba la ventana ni le decían
  // por qué. Lo contó el dueño como "entro como cocinero con edición y no me
  // deja editar los empleados": no era que no le dejara, era que no se lo
  // explicaba. Un permiso que se niega en silencio se lee como una app rota.
  if(!isOwnerSession()){ showToast(t('msg.staffOwnerOnly'), 5000); return; }
  const name = document.getElementById('emp-name').value.trim();
  if(!name){ showToast(t('msg.nameRequired')); return; }
  const rol = document.getElementById('emp-rol').value.trim();
  const dniEl = document.getElementById('emp-dni'), dni = dniEl ? dniEl.value.trim().toUpperCase() : '';
  const color = document.getElementById('emp-color').value;
  const phone = document.getElementById('emp-phone').value.trim();
  const email = document.getElementById('emp-email').value.trim();
  const canUnlockEdit = document.getElementById('emp-can-edit').checked;
  const empActiveEl = document.getElementById('emp-active');
  const esRepartidorEl = document.getElementById('emp-es-repartidor');
  const esRepartidor = esRepartidorEl ? esRepartidorEl.checked : false;
  const vacDaysEl = document.getElementById('emp-vacation-days');
  const vacationDaysPerYear = vacDaysEl && vacDaysEl.value!=='' ? Math.max(0, parseInt(vacDaysEl.value,10)||0) : null;
  if(id){
    const emp = DB.employees.find(e => e.id===id);
    if(!emp) return;
    // El área no se pregunta: se conserva la del empleado (o la actual si no tenía).
    const eraRepartidor = emp.esRepartidor;
    // La baja se valida ANTES de tocar nada: si hay un error en las fechas, no se guarda ni lo demás a medias.
    { const sigueActivo = empActiveEl ? empActiveEl.checked : emp.active !== false; const errBaja = sigueActivo ? bajaAplicarDeFicha(emp) : null; if(errBaja){ showToast(errBaja, 5000); return; } }
    Object.assign(emp, {name, rol, dni, color, phone, email, canUnlockEdit, esRepartidor, vacationDaysPerYear, area: emp.area||currentArea()});
    if(empActiveEl) emp.active = empActiveEl.checked;
    // Si deja de repartir con pedidos ya asignados, esos pedidos se quedaban
    // "en camino" apuntando a alguien que ya no reparte — autoAssignRepartidor
    // solo se dispara al crear el pedido, nunca al cambiar la plantilla.
    // Lo mismo si se le desactiva o entra de baja hoy (25/12): sus pedidos seguían a su nombre y nadie más los veía como libres.
    if(eraRepartidor && (!esRepartidor || emp.active === false || empEnBaja(emp))) liberarPedidosDeRepartidor(id);
  } else {
    // Nuevo empleado: se asigna automáticamente al área desde la que se crea, siempre activo.
    DB.employees.push({id: genId(), name, rol, dni, color, phone, email, canUnlockEdit, esRepartidor, vacationDaysPerYear, area: currentArea(), pin:hashPin('1234', codigoNegocioParaPin()), pinChanged:false, active:true, fechaAlta: todayStr()});
    logAudit('create', t('audit.createdEmployee').replace('${name}', name));
  }
  saveDB();
  closeModal();
  const active = document.querySelector('.view.active');
  if(active && active.id === 'view-horarios') renderHorarios();
  else if(active && active.id === 'view-distribucion') renderDistribucion();
  showToast(t('msg.employeeSaved'));
}

// Eliminar a un empleado revoca su acceso de inmediato: al desaparecer de
// DB.employees, ya no puede fichar (desaparece del selector de la pantalla
// de "fichar para entrar") ni desbloquear nada con su PIN. Es irreversible
// (se pierden sus turnos) y deja huecos en pedidos/tareas asignadas, así que
// se protege con el PIN del negocio.
// ⚠️ Sus FICHAJES NO se borran: el registro de jornada se guarda 4 años y
// tiene que poder enseñarse a la Inspección de Trabajo (art. 34.9 ET), y es
// justo de quien ya no está de quien más se piden. Se les apunta el nombre
// para que sigan siendo legibles sin la ficha.
function deleteEmployee(id){
  const e = DB.employees.find(x=>x.id===id);
  if(!e) return;
  requestBusinessPinAction(t('title.deleteEmployee'), t('msg.confirmDeleteEmployee'), (pin) => reallyDeleteEmployee(id, pin));
}
function reallyDeleteEmployee(id, pin){
  // Comprobación real del PIN dentro de la función (no solo en el modal
  // que la llama), para que no se pueda borrar un empleado llamando esta
  // función directamente desde la consola sin conocer el PIN del negocio.
  if(!accionSensibleAutorizada(pin)) return;
  const e0 = DB.employees.find(e => e.id === id);
  if(e0){ moveToTrash('employee', e0); logAudit('delete', t('audit.deletedEmployee').replace('${name}', e0.name), 'critical'); }
  DB.employees = DB.employees.filter(e => e.id!==id);
  DB.turnos = (DB.turnos||[]).filter(t => t.employeeId!==id);
  (DB.fichajes||[]).forEach(f => { if(f.employeeId===id && e0){ f.empleadoNombre = e0.name; f.empleadoDni = e0.dni || e0.nif || ''; } });
  DB.horariosFijos = (DB.horariosFijos||[]).filter(h => h.employeeId!==id);
  liberarPedidosDeRepartidor(id);
  delete DB.shifts[id];
  delete DB.workDistribution[id];
  // Limpia referencias sueltas en otros módulos para que no quede un id
  // fantasma apuntando a un empleado que ya no existe.
  (DB.tpvOrders||[]).forEach(o => { if(o.camareroId===id) o.camareroId = null; });
  // Igual en las ventas YA CERRADAS: si no, una venta histórica se queda con
  // el id de un empleado que ya no existe — sin efecto visible hoy, pero un
  // informe futuro que recorra DB.sales directamente encontraría un dato
  // huérfano en vez de "sin asignar".
  (DB.sales||[]).forEach(s => { if(s.camareroId===id){ s.camareroId = null; if(e0) s.camareroNombre = e0.name; } });   // quién lo vendió se conserva por nombre
  (DB.limpieza && DB.limpieza.tareas||[]).forEach(t => { if(t.responsableId===id) t.responsableId = null; });
  if(DB.limpieza){
    Object.keys(DB.limpieza).forEach(key => {
      if(Array.isArray(DB.limpieza[key])){
        DB.limpieza[key].forEach(entry => { if(entry && entry.responsableId===id) entry.responsableId = null; });
      }
    });
  }
  (DB.promos||[]).forEach(p => { if(p.responsableId===id) p.responsableId = null; });
  // Peticiones de cambio de turno / vacaciones pendientes de este empleado
  // (como origen o como destino de un swap): si no se limpian, quedan
  // "Pendientes" para siempre con nombre "?" y, si alguien las aprobara,
  // reasignarían un turno real a un employeeId que ya no existe.
  DB.turnoSwapRequests = (DB.turnoSwapRequests||[]).filter(r => r.employeeId!==id && r.toEmployeeId!==id);
  DB.vacationRequests = (DB.vacationRequests||[]).filter(r => r.employeeId!==id);
  DB.pedidoSolicitudes = (DB.pedidoSolicitudes||[]).filter(r => r.employeeId!==id);
  DB.fichajeSolicitudes = (DB.fichajeSolicitudes||[]).filter(r => r.employeeId!==id);   // sus fichajes NO se borran (registro de jornada, 4 años); las peticiones pendientes sí
  saveDB();
  closeModal();
  const active = document.querySelector('.view.active');
  if(active && active.id === 'view-horarios') renderHorarios();
  else if(active && active.id === 'view-distribucion') renderDistribucion();
  showToast(t('msg.employeeDeleted'));
}

/* ============================================================
   FICHAR — Control de horario de entrada/salida del personal
   ============================================================ */
function fmtHora(iso){
  if(!iso) return '—';
  const d = new Date(iso);
  return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
}
function fmtDuracion(hours){
  const min = Math.round(hours * 60), h = Math.floor(min / 60), m = min % 60;   // se redondea antes de partir: 7,999 h salía «7h 60m»
  return `${h}h ${String(m).padStart(2,'0')}m`;
}
function getOpenFichaje(employeeId){
  // Uno que se quedó sin salida (más de 16 h) ya no es «estar trabajando» (25/12): bloqueaba la entrada del día siguiente y, al pulsar «Salida» para poder
  // fichar, se cerraba con la hora de hoy (25 h de golpe en la nómina). Queda como «sin salida» para que el propietario lo corrija.
  return (DB.fichajes||[]).find(f => f.employeeId===employeeId && !f.salida && !fichajeOlvidado(f));
}
function fichajeOlvidado(f){ return !f.salida && !!f.entrada && (Date.now() - new Date(f.entrada).getTime()) > FICH_ABIERTO_MAX_H * 3600000; }
// Un fichaje sin salida de más de 16 h NO cuenta horas «hasta ahora»: era un olvido de fichar la salida y sumaba días enteros a la nómina.
const FICH_ABIERTO_MAX_H = 16;
function fichajeHoras(f){
  if(!f.entrada) return 0;
  if(!f.salida && (Date.now() - new Date(f.entrada).getTime()) > FICH_ABIERTO_MAX_H * 3600000) return 0;
  // Si el fichaje sigue abierto (sin salida), cuenta hasta ahora mismo, para
  // que las horas de esta semana/mes no ignoren un turno que está en curso.
  const salida = f.salida ? new Date(f.salida) : new Date();
  // Un reloj mal puesto o un fichaje manual manipulado puede dejar la salida
  // antes que la entrada: sin este suelo, esas horas negativas se sumaban
  // sin más al total semanal/mensual, pudiendo dar un total absurdamente
  // bajo (o negativo) sin ningún aviso.
  return Math.max(0, (salida - new Date(f.entrada)) / 3600000);
}
function employeeHoursInRange(employeeId, dates){
  return (DB.fichajes||[]).filter(f => f.employeeId===employeeId && dates.includes(f.fecha)).reduce((s,f) => s + fichajeHoras(f), 0);
}

// Descanso mínimo legal entre jornadas (12h) y máximo de horas seguidas sin
// descanso (9h) — igual que cualquier control de este tipo, es solo un
// aviso para que el propio negocio se proteja de una inspección de
// trabajo, no bloquea nada.
const DESCANSO_MIN_ENTRE_JORNADAS_H = 12;
const JORNADA_MAX_SEGUIDA_H = 9;
function checkDescansoWarning(employeeId){
  const fichajes = (DB.fichajes||[]).filter(f => f.employeeId===employeeId && f.salida).sort((a,b) => new Date(b.salida) - new Date(a.salida));
  if(!fichajes.length) return null;
  // Las 12 h son entre JORNADAS: volver por la noche en un turno partido no es una jornada nueva (avisaba todos los días a medio equipo, 25/12).
  if(fichajes[0].fecha === todayStr()) return null;
  const lastSalida = new Date(fichajes[0].salida);
  const gapH = (Date.now() - lastSalida) / 3600000;
  if(gapH < DESCANSO_MIN_ENTRE_JORNADAS_H) return t('hr.descanso.tooShort').replace('${h}', gapH.toFixed(1)).replace('${min}', DESCANSO_MIN_ENTRE_JORNADAS_H);
  return null;
}
// Empleados con un fichaje ABIERTO ahora mismo que ya supera la jornada
// máxima seguida recomendada — para el aviso en Personal, sin esperar a
// que se cierre el turno para darse cuenta.
function getLongShiftWarnings(){
  return (DB.fichajes||[])
    .filter(f => !f.salida)
    .map(f => ({f, horas: fichajeHoras(f)}))
    .filter(x => x.horas >= JORNADA_MAX_SEGUIDA_H)
    .map(x => ({employee: DB.employees.find(e=>e.id===x.f.employeeId), horas: x.horas}))
    .filter(x => x.employee);
}
// El dueño ya se identificó al iniciar sesión: entra directo a la ficha,
// sin pedirle un PIN otra vez (ni el suyo propio ni el del empleado). Para
// cualquier otra sesión (empleado mirando la pestaña Personal) se mantiene
// el PIN por empleado, igual que para fichar — así cada uno solo ve sus
// propios datos salvo que conozca el PIN de otra persona o el del negocio.
// Con qué se autorizó el fichaje que se está a punto de hacer — para poder
// distinguir después "fichó la propia persona" de "alguien fichó por
// ella usando el PIN del negocio (o entrando como dueño)". Antes no quedaba
// ningún rastro de esto: cualquiera con el PIN de negocio podía fichar
// entrada/salida de otro empleado sin que constara quién lo hizo de verdad.
let personalFicharAuthMethod = 'self';
function openEmployeePersonalCard(employeeId){
  const session = getAccessSession();
  if((session||{}).type === 'owner'){
    personalFicharAuthMethod = 'owner_session';
    openEmployeeFicharModal(employeeId);
    return;
  }
  // Igual que en Distribución del Trabajo: un empleado abriendo SU PROPIA
  // ficha ya se identificó al entrar por Acceso Empleados, así que volver
  // a pedirle el PIN aquí era un paso de más. La de un compañero sí lo
  // sigue pidiendo.
  if((session||{}).type === 'employee' && session.employeeId === employeeId){
    // 'self', no un valor nuevo: es exactamente el mismo caso que teclear
    // su propio PIN (wasOwnPin=true en confirmEmployeePersonalPin) — ya
    // demostró ser él al entrar por Acceso Empleados. Con cualquier otro
    // valor, el aviso de "fichado por otra persona" (más abajo, donde se
    // compara contra 'self') saltaría sin sentido en su propio fichaje.
    personalFicharAuthMethod = 'self';
    // La encuesta semanal de clima solo se dispara hoy justo tras
    // confirmar el PIN (ver confirmEmployeePersonalPin) — sin repetir ese
    // paso aquí, un empleado que entra directo a su ficha dejaría de verla
    // nunca, precisamente el caso para el que existe.
    if(!hasAnsweredMoodThisWeek(employeeId)){ promptMoodCheckin(employeeId); return; }
    openEmployeeFicharModal(employeeId);
    return;
  }
  requestEmployeePersonalPin(employeeId);
}
let personalPendingPinEmployeeId = null;
const PIN_CAMPO_PERSONAL = {campo: 'personal-pin-input', boton: 'personal-pin-btn', negocio: true, persona: () => { const e = DB.employees.find(x => x.id === personalPendingPinEmployeeId); return e ? pinFrenoIdEmpleado(e.name) : ''; }};
function requestEmployeePersonalPin(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  personalPendingPinEmployeeId = employeeId;
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-lock"></i> ${escapeHtml(e.name)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('msg.employeePersonalPinDesc')}</p>
    <div class="field">
      <label>${t('label.accessPin')}</label>
      <input type="password" id="personal-pin-input" maxlength="4" inputmode="numeric" placeholder="••••" style="letter-spacing:8px;font-size:22px;text-align:center" oninput="this.value=this.value.replace(/[^0-9]/g,'')" onkeydown="if(event.key==='Enter')confirmEmployeePersonalPin()">
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
      <button class="btn btn-primary" id="personal-pin-btn" onclick="confirmEmployeePersonalPin()">${t('common.unlock')}</button>
    </div>
  `);
  pinFrenoVigilar(PIN_CAMPO_PERSONAL);
  setTimeout(()=>document.getElementById('personal-pin-input')?.focus(), 50);
}
// Un PIN "coincide" si es el del propio empleado, o si es el PIN del negocio
// (el dueño siempre puede entrar aunque no sepa el PIN de cada empleado).
// Un empleado dado de baja (active===false) no puede ficharse NUNCA, ni
// siquiera con el PIN del negocio como atajo — dar de baja debe bloquear el
// acceso de verdad, no solo dejar de mostrarlo en los selectores.
function pinMatchesEmployeeOrBusiness(val, employee){
  if(employee.active === false) return false;
  const storedPin = employee.pin || '1234';
  // Con la sal del negocio, igual que el acceso de empleados: antes esta
  // comprobación iba sin sal y las dos rutas se contradecían.
  if(pinDeEmpleadoCoincide(val, storedPin, codigoNegocioParaPin())) return true;
  return pinDeNegocioCoincide(val);
}
// El PIN del propio empleado (nunca el del negocio: ese lo mira pinProbar aparte, con su propio freno). PREFIERE el H3 (PBKDF2) y refuerza con él los PIN
// que aún solo tienen H2. La síncrona se mantiene para quien no puede esperar.
async function pinPropioCoincideAsync(val, employee){
  if(!employee || employee.active === false) return false;
  const cod = codigoNegocioParaPin();
  return pinCoincideAsync(val, employee, 'pin', cod, p => pinDeEmpleadoCoincide(p, employee.pin || '1234', cod), () => saveDB());
}
async function confirmEmployeePersonalPin(){
  const e = DB.employees.find(x=>x.id===personalPendingPinEmployeeId);
  if(!e) return;
  const r = await pinProbar({...PIN_CAMPO_PERSONAL, negocio: e.active !== false, comprobar: val => pinPropioCoincideAsync(val, e)});
  if(!r.ok){ if(!r.frenado && !r.ocupado) showToast(t('msg.pinIncorrectEmp'), 5000); return; }
  const wasOwnPin = r.propio;
  personalFicharAuthMethod = wasOwnPin ? 'self' : 'business_pin';
  if(!hasAnsweredMoodThisWeek(e.id)){ promptMoodCheckin(e.id); return; }
  openEmployeeFicharModal(e.id);
}

// Clave de la semana en curso (lunes de esa semana), para no preguntar el
// check-in de clima más de una vez por semana a la misma persona.
function currentWeekKey(){ return dateStr(getWeekDates(0)[0]); }
function hasAnsweredMoodThisWeek(employeeId){
  const wk = currentWeekKey();
  return (DB.moodCheckins||[]).some(c => c.employeeId===employeeId && c.weekKey===wk);
}
// Encuesta de clima semanal: un solo toque (1-5), totalmente opcional, para
// que el dueño pueda ver de un vistazo cómo está el equipo sin tener que
// preguntar uno a uno. No bloquea fichar ni ninguna otra acción.
function promptMoodCheckin(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const faces = ['<i class="ti ti-mood-cry"></i>','<i class="ti ti-mood-sad"></i>','<i class="ti ti-mood-empty"></i>','<i class="ti ti-mood-smile"></i>','<i class="ti ti-mood-happy"></i>'];
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-mood-smile"></i> ${t('mood.title')}</h3>
      <button class="modal-close" onclick="skipMoodCheckin(${employeeId})">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('mood.desc')}</p>
    <div style="display:flex;justify-content:space-between;gap:6px;margin:14px 0">
      ${faces.map((f,i) => `<button class="btn" style="flex:1;font-size:26px;padding:12px 0" onclick="submitMoodCheckin(${employeeId},${i+1})">${f}</button>`).join('')}
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="skipMoodCheckin(${employeeId})">${t('common.later')}</button>
    </div>
  `);
}
function submitMoodCheckin(employeeId, value){
  DB.moodCheckins.push({id: genId(), employeeId, weekKey: currentWeekKey(), value, ts: new Date().toISOString()});
  saveDB();
  closeModal();
  showToast(t('mood.thanks'));
  openEmployeeFicharModal(employeeId);
}
function skipMoodCheckin(employeeId){
  closeModal();
  openEmployeeFicharModal(employeeId);
}
function openEmployeeFicharModal(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  ipPinOk = e.id;   // aquí solo se llega ya identificado: puede sacar su informe (js/informes-personal.js)
  const open = getOpenFichaje(e.id);
  const weekDates = getWeekDates(0).map(d=>dateStr(d));
  const now = new Date();
  const monthDates = Array.from({length: new Date(now.getFullYear(), now.getMonth()+1, 0).getDate()}, (_,i) => dateStr(new Date(now.getFullYear(), now.getMonth(), i+1)));
  const horasSemana = employeeHoursInRange(e.id, weekDates);
  const horasMes = employeeHoursInRange(e.id, monthDates);
  // Ventas atendidas: solo tiene sentido para camareros/as de Sala, ya que
  // camareroId solo se asigna al abrir mesas/pedidos desde el TPV de Sala.
  const isSala = (e.area||'cocina') === 'sala';
  const ventasSemana = isSala ? camareroSalesInRange(e.id, weekDates) : null;
  const ventasMes = isSala ? camareroSalesInRange(e.id, monthDates) : null;
  // El dueño ve la ficha de gestión (horas, fichajes y chat, todo en solo
  // lectura salvo el mensaje), no el kiosko de autoservicio con el que el
  // propio empleado ficha y pide turnos/vacaciones — fichar por otra
  // persona sin su PIN no debería ser posible desde aquí. (Con el PIN del
  // negocio en vez del suyo propio SÍ se sigue pudiendo: es un atajo
  // distinto y deliberado para "se me olvidó mi PIN", no este caso.)
  const asOwner = personalFicharAuthMethod === 'owner_session';
  const celda = (et, v, sub) => `<div class="st-cel"><span class="st-cel-et">${et}</span><span class="st-cel-v">${v}</span>${sub ? `<span class="st-cel-s">${sub}</span>` : ''}</div>`;
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><span class="pr-av pr-av-s" style="--c:${escapeHtml(e.color||'#DF7039')}">${escapeHtml(prIniciales(e.name))}</span> ${escapeHtml(e.name)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="pr-ficha">
      <div class="pr-ficha-est">
        ${open ? `<span class="pr-chip ok"><i class="ti ti-clock-play"></i> ${t('hr2.checkedInSince').replace('${time}', fmtHora(open.entrada))}</span>` : `<span class="pr-chip off">${t('hr2.offDuty')}</span>`}
        <span class="pr-sub">${escapeHtml(e.rol||t('label.noRole'))}</span>
      </div>
      ${asOwner ? '' : `
      <div class="pr-fichar">
        <button type="button" class="btn btn-fino is-on" ${open?'disabled':''} onclick="quickFichaje(${e.id}, 'entrada')"><i class="ti ti-login"></i> ${t('hr2.clockIn')}</button>
        <button type="button" class="btn btn-fino is-off" ${!open?'disabled':''} onclick="quickFichaje(${e.id}, 'salida')"><i class="ti ti-logout"></i> ${t('hr2.clockOut')}</button>
      </div>${fichOlvidoHtml(e.id)}`}
      <div class="st-resumen st-resumen-modal">
        ${celda(t('hr2.hoursThisWeek'), fmtDuracion(horasSemana))}
        ${celda(t('hr2.hoursThisMonth'), fmtDuracion(horasMes))}
        ${isSala ? celda(t('hr2.salesServedWeek'), ventasSemana.count, fmtMoney(ventasSemana.total)) : ''}
        ${isSala ? celda(t('hr2.salesServedMonth'), ventasMes.count, fmtMoney(ventasMes.total)) : ''}
      </div>
      <div class="pr-ficha-bt">
        <button type="button" class="btn btn-sm btn-fino" onclick="openFichajeHistoryModal(${e.id})"><i class="ti ti-history"></i> ${t('hr2.viewLastClockIns')}</button>
        <button type="button" class="btn btn-sm btn-fino" onclick="openInformeEmpleado(${e.id})"><i class="ti ti-printer"></i> ${gl({es:'Informe de horas', ca:'Informe d\'hores', en:'Hours report'})}</button>
        ${asOwner ? '' : `
        <button type="button" class="btn btn-sm btn-fino" onclick="openTurnoSwapRequestModal(${e.id})"><i class="ti ti-replace"></i> ${t('swap.requestBtn')}</button>
        <button type="button" class="btn btn-sm btn-fino" onclick="openVacationRequestModal(${e.id})"><i class="ti ti-beach"></i> ${t('vacation.requestBtn')}</button>
        <button type="button" class="btn btn-sm btn-fino" onclick="fichSolicitar(${e.id})"><i class="ti ti-clock-edit"></i> ${gl({es:'Me olvidé de fichar', ca:'M\'he oblidat de fitxar', en:'I forgot to clock'})}</button>
        `}
      </div>
      ${asOwner ? '' : renderIncomingSwapRequestsHtml(e.id)}
      ${asOwner ? '' : renderMyVacationRequestsHtml(e.id)}
      ${asOwner ? '' : `
      <div class="field" style="margin-top:14px">
        <label for="handoff-note-input">${t('handoff.label')}</label>
        <textarea id="handoff-note-input" rows="2" placeholder="${t('handoff.placeholder')}" onchange="saveShiftHandoffNote('${(e.area||'cocina')}', this.value)">${escapeHtml(getShiftHandoffNote(e.area||'cocina'))}</textarea>
      </div>
      `}
    </div>
  `);
}

// Peticiones de cambio de turno dirigidas a este empleado, esperando su
// respuesta (aceptar/rechazar) — se ven nada más entrar en su propia ficha
// de fichar, sin tener que ir a buscarlas a otro sitio.
function renderIncomingSwapRequestsHtml(employeeId){
  const pending = (DB.turnoSwapRequests||[]).filter(r => r.toEmployeeId===employeeId && r.status==='pending_peer');
  if(!pending.length) return '';
  return `
    <div class="pr-atencion"><div class="es-tit">${t('swap.incomingTitle')}</div>
      ${pending.map(r => {
        const from = DB.employees.find(x=>x.id===r.fromEmployeeId);
        const turno = (DB.turnos||[]).find(x=>x.id===r.fromTurnoId);
        return `<div class="pr-aviso"><i class="ti ti-replace"></i>
          <div class="pr-aviso-txt">${t('swap.incomingLine').replace('${name}', escapeHtml(from?from.name:'?')).replace('${date}', escapeHtml(turno?fechaLegibleCorta(turno.fecha):'?'))}</div>
          <div class="pr-aviso-bt"><button type="button" class="btn btn-sm btn-fino is-on" onclick="respondTurnoSwapRequest(${r.id}, true)">${t('common.accept')}</button><button type="button" class="btn btn-sm btn-fino" onclick="respondTurnoSwapRequest(${r.id}, false)">${t('common.reject')}</button></div>
        </div>`;
      }).join('')}
    </div>`;
}

// Antelación mínima para pedir un cambio de turno: por debajo de esto ya
// no da tiempo real a que el compañero lo acepte Y el propietario lo
// confirme antes de que llegue el turno, así que ni se ofrece como opción
// (mejor evitarlo aquí que dejar una petición que nadie llega a resolver
// a tiempo). Se mide desde la medianoche del día del turno, el caso más
// exigente (un turno de mañana temprano), no desde la hora exacta de
// entrada — los turnos no siempre la tienen guardada.
const SWAP_MIN_NOTICE_HOURS = 24;
function turnoMeetsSwapNotice(fecha){
  return new Date(fecha+'T00:00:00') - new Date() >= SWAP_MIN_NOTICE_HOURS * 3600000;
}
function openTurnoSwapRequestModal(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const today = todayStr();
  const myTurnos = (DB.turnos||[]).filter(t2 => t2.employeeId===employeeId && t2.fecha >= today && turnoMeetsSwapNotice(t2.fecha)).sort((a,b)=>a.fecha.localeCompare(b.fecha));
  const colleagues = DB.employees.filter(x => x.id!==employeeId && (x.area||'cocina')===(e.area||'cocina') && x.active!==false && !empEnBaja(x));
  if(!myTurnos.length){ showToast(t('swap.noUpcomingTurnos').replace('${h}', SWAP_MIN_NOTICE_HOURS)); return; }
  if(!colleagues.length){ showToast(t('swap.noColleagues')); return; }
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-replace"></i> ${t('swap.requestBtn')}</h3>
      <button class="modal-close" onclick="openEmployeeFicharModal(${employeeId})">&times;</button>
    </div>
    <div class="field">
      <label>${t('swap.pickTurnoLabel')}</label>
      <select id="swap-turno-sel">${myTurnos.map(t2 => `<option value="${t2.id}">${escapeHtml(t2.fecha)} — ${escapeHtml((SHIFT_TYPES[t2.tipo]||SHIFT_TYPES.C).label)}</option>`).join('')}</select>
    </div>
    <div class="field">
      <label>${t('swap.pickColleagueLabel')}</label>
      <select id="swap-colleague-sel">${colleagues.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="openEmployeeFicharModal(${employeeId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="submitTurnoSwapRequest(${employeeId})">${t('swap.sendRequest')}</button>
    </div>
  `);
}
function submitTurnoSwapRequest(employeeId){
  const fromTurnoId = parseInt(document.getElementById('swap-turno-sel').value);
  const toEmployeeId = parseInt(document.getElementById('swap-colleague-sel').value);
  const turno = (DB.turnos||[]).find(t2=>t2.id===fromTurnoId);
  if(!turno || !turnoMeetsSwapNotice(turno.fecha)){ showToast(t('swap.noUpcomingTurnos').replace('${h}', SWAP_MIN_NOTICE_HOURS)); openEmployeeFicharModal(employeeId); return; }
  DB.turnoSwapRequests.push({id: genId(), fromEmployeeId: employeeId, fromTurnoId, toEmployeeId, status:'pending_peer', createdAt: new Date().toISOString()});
  saveDB();
  showToast(t('swap.requestSent'));
  openEmployeeFicharModal(employeeId);
}
// El compañero acepta o rechaza; si acepta, pasa a esperar la aprobación
// final del propietario (no se cambia nada de verdad hasta que él lo
// confirme, por si hay que ajustar cobertura de personal).
function respondTurnoSwapRequest(requestId, accept){
  const r = (DB.turnoSwapRequests||[]).find(x=>x.id===requestId);
  if(!r) return;
  r.status = accept ? 'pending_owner' : 'rejected';
  if(!accept) r.decidedAt = new Date().toISOString();
  saveDB();
  showToast(accept ? t('swap.acceptedWaitingOwner') : t('swap.rejected'));
  openEmployeeFicharModal(r.toEmployeeId);
}
// Aprobación final del propietario: reasigna de verdad el turno al
// compañero que aceptó cubrirlo.
function ownerApproveTurnoSwap(requestId, approve){
  if(!isOwnerSession()) return;
  const r = (DB.turnoSwapRequests||[]).find(x=>x.id===requestId);
  if(!r) return;
  if(approve){
    const turno = (DB.turnos||[]).find(t2=>t2.id===r.fromTurnoId);
    // Reasignar el turno directamente (sin pasar por saveTurno) podía dejar
    // dos turnos del mismo empleado el mismo día si quien acepta cubrir ya
    // tenía uno propio esa fecha — las horas de esa semana descuadraban en
    // silencio (la vista solo mostraba/contaba uno de los dos). Se bloquea
    // igual que saveTurno bloquearía esa misma colisión.
    // El turno puede haberse borrado o cambiado de persona desde que se pidió: antes decía «aprobado» sin cambiar nada (o se lo quitaba a un tercero).
    if(!turno || turno.employeeId !== r.fromEmployeeId){
      r.status = 'rejected'; r.decidedAt = new Date().toISOString(); saveDB();
      showToast(gl({es:'Ese turno ya no existe o ya no es suyo: la petición se cierra sin cambiar nada.', ca:'Aquest torn ja no existeix o ja no és seu: la petició es tanca sense canviar res.', en:'That shift no longer exists or is no longer theirs: the request is closed with no changes.'}), 5000);
      renderHorariosTab();
      return;
    }
    if(turno){
      const otros = (DB.turnos||[]).filter(t2 => t2.id !== turno.id && t2.employeeId === r.toEmployeeId && t2.fecha === turno.fecha);
      const yaTieneOtro = otros.some(t2 => t2.tipo !== 'D');   // quien libra ese día es justo quien puede cubrirlo: su «descanso» no es otro turno
      if(yaTieneOtro){
        showToast(t('swap.targetAlreadyHasShift'));
        return;
      }
      if(!['D','V','B'].includes(turno.tipo) && empEnBaja(r.toEmployeeId, turno.fecha)){
        showToast(gl({es:'Esa persona está de baja ese día: no se le puede pasar el turno.', ca:'Aquesta persona està de baixa aquest dia: no se li pot passar el torn.', en:'That person is on leave that day: the shift cannot be passed to them.'}), 6000);
        return;
      }
      // El descanso de quien cubre pasa a quien cede el turno. Los dos días quedan sueltos del horario fijo: si no, al tocar el patrón de uno de los dos
      // el cambio aprobado desaparecía.
      otros.forEach(t2 => { t2.employeeId = r.fromEmployeeId; delete t2.origen; });
      if(!otros.length && horarioFijoDe(r.fromEmployeeId)) DB.turnos.push({id: genId(), employeeId: r.fromEmployeeId, fecha: turno.fecha, tipo: 'D', entrada: '', salida: ''});
      turno.employeeId = r.toEmployeeId; delete turno.origen;
    }
    r.status = 'approved';
  }else{
    r.status = 'rejected';
  }
  r.decidedAt = new Date().toISOString();   // para avisar al empleado de la respuesta (campana)
  saveDB();
  showToast(approve ? t('swap.approvedOk') : t('swap.rejected'));
  renderHorariosTab();
}

// Solicitud de vacaciones: el empleado pide un rango de fechas, el
// propietario la aprueba o la rechaza. Al aprobarla se crean turnos tipo
// "V" (vacaciones, ya existente en SHIFT_TYPES) para cada día del rango,
// igual que ownerApproveTurnoSwap reasigna un turno ya existente — aquí en
// vez de reasignar, se crean turnos nuevos que "ocupan" ese hueco en el
// cuadrante para que quede reflejado sin tener que rellenarlo a mano día
// a día.
// Cuenta días NATURALES entre dos fechas (ambas incluidas), igual que se
// generan los turnos "V" al aprobar — no días laborables, para que cuadre
// con lo que de verdad ocupa el cuadrante.
function vacationDaysBetween(fromDate, toDate){
  return Math.round((new Date(toDate+'T00:00:00') - new Date(fromDate+'T00:00:00')) / 86400000) + 1;
}
// Días ya comprometidos este año: aprobados (ya gastados de verdad) +
// pendientes (todavía puede rechazarse, pero mientras está pendiente ya
// "reserva" el hueco para que no le aprueben dos rangos que se pasan del
// total sin darse cuenta). Recorta cada solicitud al año en curso.
// Cada día de vacaciones de verdad entre dos fechas, sin repetir: las solicitudes aprobadas y los días «V» que el dueño pone a mano en el calendario. Hasta el
// 1/01/2027 las puestas a mano no contaban en ningún sitio: «le quedan 30 días» a quien ya había gastado quince.
function vacacionesDias(employeeId, desde, hasta){
  const d = new Set();
  (DB.vacationRequests||[]).forEach(r => { if(r.employeeId===employeeId && r.status==='approved') for(let f = r.fromDate > desde ? r.fromDate : desde; f <= r.toDate && f <= hasta; f = addDaysStr(f, 1)) d.add(f); });
  (DB.turnos||[]).forEach(x => { if(x.employeeId===employeeId && x.tipo==='V' && x.fecha >= desde && x.fecha <= hasta) d.add(x.fecha); });
  return [...d].sort();
}
function vacationDaysCommitted(employeeId, year, statuses){
  const yFrom = year+'-01-01', yTo = year+'-12-31';
  const aprobadas = statuses.includes('approved') ? vacacionesDias(employeeId, yFrom, yTo).length : 0;
  return aprobadas + (DB.vacationRequests||[]).filter(r => r.employeeId===employeeId && r.status!=='approved' && statuses.includes(r.status)).reduce((sum, r) => {
    const from = r.fromDate < yFrom ? yFrom : r.fromDate;
    const to = r.toDate > yTo ? yTo : r.toDate;
    if(to < from) return sum;
    return sum + vacationDaysBetween(from, to);
  }, 0);
}
function vacationAllowanceSummary(employeeId){
  const emp = DB.employees.find(e => e.id===employeeId);
  if(!emp || emp.vacationDaysPerYear==null) return null;
  const year = todayStr().slice(0,4);
  const used = vacationDaysCommitted(employeeId, year, ['approved']);
  const pending = vacationDaysCommitted(employeeId, year, ['pending']);
  const total = emp.vacationDaysPerYear;
  return {total, used, pending, remaining: Math.max(0, total - used - pending)};
}
function renderMyVacationRequestsHtml(employeeId){
  const mine = (DB.vacationRequests||[]).filter(r => r.employeeId===employeeId).sort((a,b) => (b.createdAt||'').localeCompare(a.createdAt||''));
  const summary = vacationAllowanceSummary(employeeId);
  const summaryHtml = summary ? `<div class="pr-aviso-sub">${t('vacation.remainingLine').replace('${remaining}', summary.remaining).replace('${total}', summary.total).replace('${used}', summary.used)}</div>` : '';
  if(!mine.length && !summaryHtml) return '';
  const statusLabel = s => s==='pending' ? t('vacation.statusPending') : s==='approved' ? t('vacation.statusApproved') : t('vacation.statusRejected');
  return `
    <div class="pr-atencion"><div class="es-tit">${t('vacation.myRequestsTitle')}</div>
      ${summaryHtml}
      ${mine.slice(0,5).map(r => `<div class="pr-aviso"><i class="ti ti-beach"></i>
        <div class="pr-aviso-txt">${escapeHtml(r.fromDate)} → ${escapeHtml(r.toDate)} — <strong>${statusLabel(r.status)}</strong></div>
        ${r.status==='pending' ? `<div class="pr-aviso-bt"><button type="button" class="btn btn-sm btn-fino pr-ico" data-tip="${escapeHtml(t('vacation.cancelRequest'))}" aria-label="${escapeHtml(t('vacation.cancelRequest'))}" onclick="cancelVacationRequest(${r.id}, ${employeeId})"><i class="ti ti-x"></i></button></div>` : ''}
      </div>`).join('')}
    </div>`;
}
function openVacationRequestModal(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const summary = vacationAllowanceSummary(employeeId);
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-beach"></i> ${t('vacation.requestBtn')}</h3>
      <button class="modal-close" onclick="openEmployeeFicharModal(${employeeId})">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted);margin:-4px 0 12px">${summary ? t('vacation.remainingLine').replace('${remaining}', summary.remaining).replace('${total}', summary.total).replace('${used}', summary.used) : t('vacation.noAllowanceSet')}</p>
    <div class="field-row">
      <div class="field"><label>${t('vacation.fromLabel')}</label><input type="date" id="vac-from" min="${todayStr()}" value="${todayStr()}"></div>
      <div class="field"><label>${t('vacation.toLabel')}</label><input type="date" id="vac-to" min="${todayStr()}" value="${todayStr()}"></div>
    </div>
    <div class="field"><label>${t('vacation.notesLabel')}</label><textarea id="vac-notes" rows="2"></textarea></div>
    <div class="modal-footer">
      <button class="btn" onclick="openEmployeeFicharModal(${employeeId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="submitVacationRequest(${employeeId})">${t('swap.sendRequest')}</button>
    </div>
  `);
}
function submitVacationRequest(employeeId){
  const fromDate = document.getElementById('vac-from').value;
  const toDate = document.getElementById('vac-to').value;
  const notes = document.getElementById('vac-notes').value.trim();
  if(!fromDate || !toDate || toDate < fromDate){ showToast(t('vacation.badRange')); return; }
  const summary = vacationAllowanceSummary(employeeId);
  if(summary){
    // Cada año tiene sus días: en diciembre, pedir enero se comparaba con lo que quedaba de ESTE año y decía que no le quedaban (25/12).
    for(let y = parseInt(fromDate.slice(0,4)); y <= parseInt(toDate.slice(0,4)); y++){
      const desde = fromDate < y+'-01-01' ? y+'-01-01' : fromDate, hasta = toDate > y+'-12-31' ? y+'-12-31' : toDate;
      const requested = vacationDaysBetween(desde, hasta), remaining = Math.max(0, summary.total - vacationDaysCommitted(employeeId, String(y), ['approved','pending']));
      if(requested > remaining){
        showToast(t('vacation.notEnoughDays').replace('${requested}', requested).replace('${remaining}', remaining) + (String(y) === todayStr().slice(0,4) ? '' : ' (' + y + ')'), 5000);
        return;
      }
    }
  }
  if((DB.vacationRequests||[]).some(r => r.employeeId===employeeId && ['pending','approved'].includes(r.status) && r.fromDate<=toDate && r.toDate>=fromDate)){
    showToast(gl({es:'Ya tienes una petición que cubre alguno de esos días.', ca:'Ja tens una petició que cobreix algun d\'aquests dies.', en:'You already have a request covering some of those days.'}), 5000); return;
  }
  if(!DB.vacationRequests) DB.vacationRequests = [];
  DB.vacationRequests.push({id: genId(), employeeId, fromDate, toDate, notes, status:'pending', createdAt: new Date().toISOString()});
  saveDB();
  showToast(t('swap.requestSent'));
  openEmployeeFicharModal(employeeId);
}
// Retirar una solicitud propia todavía pendiente — antes se quedaba fija
// en la lista sin ninguna forma de sacarla si el empleado cambiaba de idea
// o se equivocó de fechas. Solo tiene sentido en pendiente: una ya
// aprobada tiene turnos "V" reales generados (eso lo deshace el propietario).
function cancelVacationRequest(requestId, employeeId){
  const r = (DB.vacationRequests||[]).find(x=>x.id===requestId);
  if(!r || r.status!=='pending') return;
  DB.vacationRequests = DB.vacationRequests.filter(x=>x.id!==requestId);
  saveDB();
  showToast(t('vacation.cancelledOk'));
  openEmployeeFicharModal(employeeId);
}
function ownerRespondVacationRequest(requestId, approve){
  if(!isOwnerSession()) return;
  const r = (DB.vacationRequests||[]).find(x=>x.id===requestId);
  if(!r || r.status !== 'pending') return;   // ya respondida (dos toques, o desde otro aparato)
  if(approve){
    r.status = 'approved';
    // De día en día sobre el TEXTO de la fecha: con horas, el cambio de hora de octubre dejaba el último día sin vacaciones (y salía «sin fichar»).
    for(let fecha = r.fromDate; fecha <= r.toDate; fecha = addDaysStr(fecha, 1)){
      // Si ya tenía un turno de trabajo normal asignado ese día, se
      // convertía en un fantasma: la vacación quedaba "aprobada" pero el
      // cuadrante seguía esperando que fichara ese turno. Aquí se convierte
      // el turno existente a vacaciones en vez de dejarlo tal cual.
      const existente = (DB.turnos||[]).find(t2 => t2.employeeId===r.employeeId && t2.fecha===fecha);
      if(existente){ existente.tipo = 'V'; delete existente.origen; }   // suelto del horario fijo: cambiar el patrón después borraba las vacaciones aprobadas
      else DB.turnos.push({id: genId(), employeeId: r.employeeId, fecha, tipo:'V', entrada:'', salida:''});
    }
  }else{
    r.status = 'rejected';
  }
  r.decidedAt = new Date().toISOString();   // para avisar al empleado de la respuesta (campana)
  logAudit(approve?'vacation_approved':'vacation_rejected', t(approve?'audit.vacationApproved':'audit.vacationRejected').replace('${name}', (DB.employees.find(e=>e.id===r.employeeId)||{}).name||'?'));
  saveDB();
  showToast(approve ? t('vacation.approvedOk') : t('swap.rejected'));
  renderHorariosTab();
}

// "Traspaso de turno": una nota de texto libre por área y día, visible para
// quien fiche entrada después — para dejar dicho "cosas a tener en cuenta"
// sin depender de que alguien se acuerde de decirlo de palabra.
function shiftHandoffKey(area, fecha){ return area + '_' + (fecha||todayStr()); }
function getShiftHandoffNote(area, fecha){ return (DB.shiftHandoffNotes||{})[shiftHandoffKey(area,fecha)] || ''; }
/* ESTADO de la nota (17/12): hasta hoy solo se escribía; el siguiente turno la leía (o no) y nadie sabía si se había enterado. Ahora la
   nota puede quedar «leída por …» y «hecha por …». Se guarda en OTRA clave del mismo mapa (`area_fecha#estado`, un texto JSON) y no
   dentro de la nota: así un aparato con la versión anterior sigue viendo la nota como texto y no la rompe. Si la nota CAMBIA, el
   estado se borra (lo que se leyó ya no es lo que dice). */
function shiftHandoffEstadoKey(area, fecha){ return shiftHandoffKey(area, fecha) + '#estado'; }
function shiftHandoffEstado(area, fecha){
  try{ const v = JSON.parse((DB.shiftHandoffNotes || {})[shiftHandoffEstadoKey(area, fecha)] || 'null'); return v && typeof v === 'object' ? {leidas: v.leidas || {}, hecha: v.hecha || null} : {leidas: {}, hecha: null}; }
  catch(e){ return {leidas: {}, hecha: null}; }
}
function saveShiftHandoffNote(area, text){
  if(!DB.shiftHandoffNotes) DB.shiftHandoffNotes = {};
  const key = shiftHandoffKey(area), nuevo = text.trim();
  if(nuevo !== (DB.shiftHandoffNotes[key] || '')) delete DB.shiftHandoffNotes[shiftHandoffEstadoKey(area)];   // otra nota, otro estado
  if(nuevo) DB.shiftHandoffNotes[key] = nuevo;
  else { delete DB.shiftHandoffNotes[key]; delete DB.shiftHandoffNotes[shiftHandoffEstadoKey(area)]; }
  saveDB();
}
/* La nota que dejó el turno ANTERIOR (25/12). Se guardan por día y solo se leía la de HOY: lo que escribía el turno de noche al cerrar —el caso más normal— no lo
   veía nunca nadie a la mañana siguiente. Se enseña la última de los 3 días de antes (por si en medio se cerró) hasta que alguien la marque como hecha. */
function shiftHandoffAnterior(area){
  for(let i = 1; i <= 3; i++){
    const fecha = addDaysStr(todayStr(), -i), texto = getShiftHandoffNote(area, fecha);
    if(texto) return shiftHandoffEstado(area, fecha).hecha ? null : {fecha, texto};
  }
  return null;
}
function shiftHandoffAnteriorHtml(area){
  const n = shiftHandoffAnterior(area); if(!n) return '';
  return `<div class="dp-nota-ant"><div class="es-tit">${escapeHtml(t('briefing.handoffLabel'))} · ${escapeHtml(fichFechaLegible(n.fecha))}</div><p>${escapeHtml(n.texto)}</p>${shiftHandoffEstadoHtml(area, n.fecha)}</div>`;
}
// que: 'leida' (la marca quien la lee) · 'hecha' (lo que pedía la nota ya está hecho) · 'pendiente' (deshace «hecha»).
function shiftHandoffMarcar(area, que, fecha){
  if(!getShiftHandoffNote(area, fecha)) return;
  const e = shiftHandoffEstado(area, fecha), quien = (typeof currentActorName === 'function' ? currentActorName() : '') || '—', ahora = new Date().toISOString();
  if(que === 'leida'){ if(e.leidas[quien]) return; e.leidas[quien] = ahora; }
  else if(que === 'hecha') e.hecha = {por: quien, ts: ahora};
  else if(que === 'pendiente') e.hecha = null;
  if(!e.hecha) delete e.hecha;
  DB.shiftHandoffNotes[shiftHandoffEstadoKey(area, fecha)] = JSON.stringify(e);
  saveDB();
  const box = document.getElementById('dp-nota-estado' + (fecha || '')); if(box) box.outerHTML = shiftHandoffEstadoHtml(area, fecha);
}
function shiftHandoffEstadoHtml(area, fecha){
  if(!getShiftHandoffNote(area, fecha)) return '<div id="dp-nota-estado"></div>';
  const deDia = fecha ? `,'${fecha}'` : '';
  const e = shiftHandoffEstado(area, fecha), hh = iso => new Date(iso).toTimeString().slice(0, 5);
  const yo = (typeof currentActorName === 'function' ? currentActorName() : '') || '—';
  const leidas = Object.keys(e.leidas).map(n => `${escapeHtml(n)} ${hh(e.leidas[n])}`).join(' · ');
  const a = escapeJsAttr(area);
  return `<div id="dp-nota-estado${fecha || ''}" class="dp-nota-estado">
    <span class="dp-nota-et ${leidas ? 'is-leida' : ''}"><i class="ti ti-${leidas ? 'eye-check' : 'eye-off'}"></i> ${leidas ? escapeHtml(gl({es:'Leída por', ca:'Llegida per', en:'Read by'})) + ' ' + leidas : escapeHtml(gl({es:'Sin leer', ca:'Sense llegir', en:'Unread'}))}</span>
    <span class="dp-nota-et ${e.hecha ? 'is-hecha' : ''}"><i class="ti ti-${e.hecha ? 'circle-check' : 'circle-dashed'}"></i> ${e.hecha ? escapeHtml(gl({es:'Hecha por', ca:'Feta per', en:'Done by'})) + ' ' + escapeHtml(e.hecha.por) + ' ' + hh(e.hecha.ts) : escapeHtml(gl({es:'Pendiente', ca:'Pendent', en:'Pending'}))}</span>
    <span class="dp-nota-bt">
      ${e.leidas[yo] ? '' : `<button type="button" class="btn btn-sm btn-fino" onclick="shiftHandoffMarcar('${a}','leida'${deDia})"><i class="ti ti-eye-check"></i> ${escapeHtml(gl({es:'Marcar como leída', ca:'Marcar com a llegida', en:'Mark as read'}))}</button>`}
      ${e.hecha ? `<button type="button" class="btn btn-sm btn-fino" onclick="shiftHandoffMarcar('${a}','pendiente'${deDia})">${escapeHtml(gl({es:'Deshacer «hecha»', ca:'Desfer «feta»', en:'Undo "done"'}))}</button>`
                : `<button type="button" class="btn btn-sm btn-fino is-on" onclick="shiftHandoffMarcar('${a}','hecha'${deDia})"><i class="ti ti-check"></i> ${escapeHtml(gl({es:'Marcar como hecha', ca:'Marcar com a feta', en:'Mark as done'}))}</button>`}
    </span>
  </div>`;
}

// Resumen del turno al fichar entrada: qué turno le toca hoy, cuántas
// reservas hay (solo tiene sentido en Sala), tareas de limpieza asignadas
// hoy, y la nota de traspaso que haya dejado el turno anterior — para que
// fichar deje de ser un simple trámite y sea el briefing del día.
function showShiftBriefing(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const today = todayStr();
  const area = e.area || 'cocina';
  const turno = turnoForDate(employeeId, today);
  const turnoLine = turno
    ? `${(SHIFT_TYPES[turno.tipo]||SHIFT_TYPES.C).label}${turno.entrada ? ` (${turno.entrada}${turno.salida?'–'+turno.salida:''})` : ''}`
    : t('briefing.noTurnoToday');
  const tareasHoy = ((DB.limpieza||{}).tareas||[]).filter(lt => lt.responsableId===employeeId && limpiezaTocaEseDia(lt, new Date()) && (lt.zona||'cocina')===area);
  const reservasHoy = area==='sala' ? DB.reservations.filter(r => r.date===today && (r.status==='confirmada'||r.status==='pendiente')).length : null;
  const yoMismo = (typeof currentActorName === 'function' ? currentActorName() : '') || '—';
  const anterior = shiftHandoffAnterior(area), sinLeer = anterior && !shiftHandoffEstado(area, anterior.fecha).leidas[yoMismo] ? anterior : null;
  const handoffNote = getShiftHandoffNote(area, today);
  const descansoWarning = checkDescansoWarning(employeeId);
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-clipboard-text"></i> ${t('briefing.title').replace('${name}', escapeHtml(e.name))}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div style="font-size:13.5px;line-height:1.9">
      <div><i class="ti ti-calendar" style="width:18px"></i> ${t('briefing.turnoLabel')}: <strong>${escapeHtml(turnoLine)}</strong></div>
      ${reservasHoy!=null ? `<div><i class="ti ti-calendar-event" style="width:18px"></i> ${t('briefing.reservationsLabel').replace('${n}', reservasHoy)}</div>` : ''}
      ${tareasHoy.length ? `<div><i class="ti ti-spray" style="width:18px"></i> ${t('briefing.cleaningTasksLabel').replace('${n}', tareasHoy.length)}: ${tareasHoy.map(x=>escapeHtml(x.producto||x.area||'')).join(', ')}</div>` : ''}
    </div>
    ${descansoWarning ? `<div class="card owner-only" style="margin-top:10px;border:1px solid var(--red);background:var(--red-l)"><i class="ti ti-alert-triangle" style="color:var(--red)"></i> ${escapeHtml(descansoWarning)}</div>` : ''}
    ${sinLeer ? `<div class="card" style="margin-top:10px;background:var(--brand-cream)"><strong><i class="ti ti-arrow-forward-up"></i> ${t('briefing.handoffLabel')} (${escapeHtml(fichFechaLegible(sinLeer.fecha))}):</strong><br>${escapeHtml(sinLeer.texto)}</div>` : ''}
    ${handoffNote ? `<div class="card" style="margin-top:10px;background:var(--brand-cream)"><strong><i class="ti ti-arrow-forward-up"></i> ${t('briefing.handoffLabel')}:</strong><br>${escapeHtml(handoffNote)}</div>` : ''}
    <div class="modal-footer">
      <button class="btn btn-primary" onclick="${sinLeer ? `shiftHandoffMarcar('${escapeJsAttr(area)}','leida','${sinLeer.fecha}');` : ''}${handoffNote ? `shiftHandoffMarcar('${escapeJsAttr(area)}','leida');` : ''}closeModal()">${t('common.understood')}</button>
    </div>
  `);
}

// Turno planificado de un empleado para una fecha concreta (para comparar
// horas planificadas vs. fichadas de verdad).
function turnoForDate(employeeId, fecha){
  return (DB.turnos||[]).find(t => t.employeeId===employeeId && t.fecha===fecha);
}
// Umbral (en horas) a partir del cual se avisa de que lo fichado no
// coincide con el turno planificado para ese día.
const FICHAJE_TURNO_MISMATCH_THRESHOLD = 0.25;

function openFichajeHistoryModal(employeeId){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const fichajes = (DB.fichajes||[]).filter(f => f.employeeId===employeeId)
    .sort((a,b) => (b.entrada||'').localeCompare(a.entrada||'')).slice(0, 20);

  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-history"></i> ${t('hr2.lastClockIns')} — ${escapeHtml(e.name)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    ${fichajes.length ? `
      <div class="table-wrap">
        <table>
          <thead><tr><th>${t('common.date')}</th><th>${t('hr2.clockIn')}</th><th>${t('hr2.clockOut')}</th><th>${t('common.hours')}</th><th>${t('hr2.plannedHours')}</th><th></th></tr></thead>
          <tbody>
            ${fichajes.map(f => {
              const turno = turnoForDate(employeeId, f.fecha);
              const planned = turno ? turnoHours(turno) : null;
              const actual = f.salida ? fichajeHoras(f) : null;
              // Lo previsto es del DÍA: con turno partido se compara la suma de los dos fichajes, no cada mitad con el total.
              const delDia = (DB.fichajes||[]).filter(x => x.employeeId===employeeId && x.fecha===f.fecha), sumaDia = delDia.every(x => x.salida) ? delDia.reduce((a,x) => a + fichajeHoras(x), 0) : null;
              const mismatch = planned!=null && sumaDia!=null && Math.abs(sumaDia-planned) > FICHAJE_TURNO_MISMATCH_THRESHOLD;
              return `
              <tr>
                <td>${escapeHtml(fichFechaLegible(f.fecha))}</td>
                <td>${fmtHora(f.entrada)}</td>
                <td>${f.salida ? fmtHora(f.salida) : fichajeOlvidado(f) ? `<span class="badge badge-red">${escapeHtml(gl({es:'Sin salida', ca:'Sense sortida', en:'No clock-out'}))}</span>` : `<span class="badge badge-green">${t('hr2.inProgress')}</span>`}</td>
                <td style="${mismatch?'color:var(--red);font-weight:700':''}">${actual!=null ? fmtDuracion(actual) : '—'}${mismatch?` <i class="ti ti-alert-triangle" title="${t('hr2.shiftMismatch')}"></i>`:''}</td>
                <td style="color:var(--muted)">${planned!=null ? fmtDuracion(planned) : '—'}</td>
                <td class="actions-cell"><button class="btn btn-sm btn-icon" title="${t('hr2.fixClockInTitle')}" onclick="requestFichajeEditPin(${f.id})"><i class="ti ti-lock-edit"></i></button></td>
              </tr>
            `;}).join('')}
          </tbody>
        </table>
      </div>
    ` : `<div class="empty"><i class="ti ti-clock-play"></i>${t('hr2.noClockInsYet')}</div>`}
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.close')}</button>
      <button type="button" class="btn btn-primary" onclick="openInformeEmpleado(${e.id})"><i class="ti ti-printer"></i> ${gl({es:'Imprimir o descargar', ca:'Imprimir o descarregar', en:'Print or download'})}</button>
    </div>
  `, {xl:true});
}

// Corregir un fichaje cambia las horas realmente trabajadas de un empleado,
// así que se pide siempre el PIN del negocio en el momento (no basta con que
// el modo edición esté ya desbloqueado): evita que un empleado se "añada"
// horas de más aunque tenga el dispositivo en la mano.
let fichajePendingEditId = null;
const PIN_CAMPO_FICHAJE = {campo: 'fichaje-edit-pin-input', boton: 'fichaje-edit-pin-btn', negocio: true};
function requestFichajeEditPin(fichajeId){
  fichajePendingEditId = fichajeId;
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-lock"></i> ${t('title.bossAccess')}</h3>
      <button class="modal-close" onclick="openFichajeHistoryModal(${(DB.fichajes||[]).find(x=>x.id===fichajeId)?.employeeId})">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('msg.fichajeEditPinDesc')}</p>
    <div class="field">
      <label>${t('label.accessPin')}</label>
      <input type="password" id="fichaje-edit-pin-input" maxlength="4" inputmode="numeric" placeholder="••••" style="letter-spacing:8px;font-size:22px;text-align:center" oninput="this.value=this.value.replace(/[^0-9]/g,'')" onkeydown="if(event.key==='Enter')confirmFichajeEditPin()">
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="openFichajeHistoryModal(${(DB.fichajes||[]).find(x=>x.id===fichajeId)?.employeeId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" id="fichaje-edit-pin-btn" onclick="confirmFichajeEditPin()">${t('common.unlock')}</button>
    </div>
  `);
  pinFrenoVigilar(PIN_CAMPO_FICHAJE);
  setTimeout(()=>document.getElementById('fichaje-edit-pin-input')?.focus(), 50);
}
async function confirmFichajeEditPin(){
  const f = (DB.fichajes||[]).find(x=>x.id===fichajePendingEditId);
  if(!f) return;
  const r = await pinProbar(PIN_CAMPO_FICHAJE);
  if(!r.ok){ if(!r.frenado && !r.ocupado) showToast(t('msg.pinIncorrect')); return; }
  openEditFichajeModal(fichajePendingEditId);
}
function openEditFichajeModal(fichajeId){
  const f = (DB.fichajes||[]).find(x=>x.id===fichajeId);
  if(!f) return;
  const entradaTime = f.entrada ? new Date(f.entrada).toTimeString().slice(0,5) : '';
  const salidaTime = f.salida ? new Date(f.salida).toTimeString().slice(0,5) : '';
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-edit"></i> ${t('hr2.fixClockIn')} — ${escapeHtml(f.fecha)}</h3>
      <button class="modal-close" onclick="openFichajeHistoryModal(${f.employeeId})">&times;</button>
    </div>
    <div class="field-row">
      <div class="field"><label>${t('hr2.clockInTime')}</label><input type="time" id="edit-fichaje-entrada" value="${entradaTime}"></div>
      <div class="field"><label>${t('hr2.clockOutTime')}</label><input type="time" id="edit-fichaje-salida" value="${salidaTime}"></div>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="openFichajeHistoryModal(${f.employeeId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="saveEditedFichaje(${fichajeId})">${t('common.save')}</button>
    </div>
  `);
}
function saveEditedFichaje(fichajeId){
  const f = (DB.fichajes||[]).find(x=>x.id===fichajeId);
  if(!f) return;
  const entradaVal = document.getElementById('edit-fichaje-entrada').value;
  const salidaVal = document.getElementById('edit-fichaje-salida').value;
  if(!entradaVal || !salidaVal){ showToast(t('msg.indicateBothTimes')); return; }
  if(typeof geIsDateClosed === 'function' && geIsDateClosed(f.fecha)){ showToast(t('hr.te.monthClosedError')); return; }   // misma regla que en la pestaña Fichajes
  const entradaDate = new Date(`${f.fecha}T${entradaVal}:00`);
  let salidaDate = new Date(`${f.fecha}T${salidaVal}:00`);
  // Turno de noche (entrada 23:00, salida 06:00): si la hora de salida es
  // menor o igual que la de entrada, se asume que fue al día siguiente, igual
  // que ya hace hoursBetween() al fichar en tiempo real — si no, un fichaje
  // real de este tipo nunca se podría corregir desde aquí (siempre "la
  // salida debe ser posterior a la entrada").
  if(salidaDate <= entradaDate) salidaDate = new Date(salidaDate.getTime() + 24*60*60*1000);
  // Un registro de jornada corregido a mano tiene que poder distinguirse
  // del fichado: se guarda la hora ORIGINAL la primera vez y se marca
  // quién y cuándo lo tocó. Sin eso, el registro no vale ante la Inspección
  // (debe ser fiable y no manipulable sin rastro).
  if(!f.original) f.original = {entrada: f.entrada || null, salida: f.salida || null};
  f.editado = new Date().toISOString();
  // GG-023: la global `loggedEmployeeId` no existe; quien es el empleado de la sesión lo dice loggedInEmployeeId().
  f.editadoPor = (typeof loggedInEmployeeId === 'function' && loggedInEmployeeId() != null) ? loggedInEmployeeId() : 'owner';
  (f.historial = f.historial || []).push({ts: f.editado, por: f.editadoPor, antes: {entrada: f.entrada || null, salida: f.salida || null}, despues: {entrada: entradaDate.toISOString(), salida: salidaDate.toISOString()}, motivo: 'otro', nota: gl({es:'Corregido desde su ficha', ca:'Corregit des de la seva fitxa', en:'Corrected from their file'})});
  f.entrada = entradaDate.toISOString();
  f.salida = salidaDate.toISOString();
  saveDB();
  showToast(t('msg.fichajeUpdated'));
  openFichajeHistoryModal(f.employeeId);
  renderHorariosTab();
}

// Fichar entrada/salida directamente desde el modal del empleado: el PIN ya
// se pidió y comprobó una vez al entrar a este modal (confirmEmployeePersonalPin),
// así que no hace falta volver a pedirlo para cada botón — antes se pedía dos
// veces seguidas para lo mismo. La única excepción es si el empleado todavía
// no ha cambiado el PIN de fábrica (1234): ahí sí se le pide, una vez, que
// elija el suyo propio antes de completar el fichaje.
function bajaAvisoFichaje(employeeId){
  const e = DB.employees.find(x => x.id === employeeId); const b = e && empBajaEn(e);
  if(!b) return false;
  showToast(gl({es:`${e.name} está de baja ${bajaRangoTexto(b)}: no puede fichar. Si es un error, cierra la baja en su ficha.`, ca:`${e.name} està de baixa ${bajaRangoTexto(b)}: no pot fitxar. Si és un error, tanca la baixa a la seva fitxa.`, en:`${e.name} is on leave ${bajaRangoTexto(b)}: they cannot clock in. If this is a mistake, close the leave in their profile.`}), 6000);
  return true;
}
function quickFichaje(employeeId, action){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  if(action === 'entrada' && bajaAvisoFichaje(employeeId)) return;
  if(!e.pinChanged){
    openNewPinModal(employeeId, action);
    return;
  }
  doFichaje(employeeId, action);
}

function openNewPinModal(employeeId, action){
  const e = DB.employees.find(x=>x.id===employeeId);
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-key"></i> ${t('title.createYourPin')}</h3>
      <button class="modal-close" onclick="renderHorariosTab();closeModal()">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('msg.firstClockIn').replace('${name}', escapeHtml(e.name))}</p>
    <div class="field">
      <label>${t('label.newPin4Digits')}</label>
      <input type="password" id="new-pin-1" inputmode="numeric" maxlength="4" placeholder="••••" style="font-size:24px;letter-spacing:6px;text-align:center">
    </div>
    <div class="field">
      <label>${t('label.repeatPin')}</label>
      <input type="password" id="new-pin-2" inputmode="numeric" maxlength="4" placeholder="••••" style="font-size:24px;letter-spacing:6px;text-align:center">
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderHorariosTab();closeModal()">${t("common.cancel")}</button>
      <button class="btn btn-primary" onclick="confirmNewPin(${employeeId}, '${action}')">${t('btn.saveAndClockIn')}</button>
    </div>
  `);
}

function confirmNewPin(employeeId, action){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  const p1 = document.getElementById('new-pin-1').value.trim();
  const p2 = document.getElementById('new-pin-2').value.trim();
  if(!/^\d{4}$/.test(p1)){ showToast(t('msg.pinMustBe4')); return; }
  if(p1 !== p2){ showToast(t('msg.pinsDontMatch')); return; }
  if(p1 === '1234'){ showToast(t('msg.pinNotDefault')); return; }
  e.pin = hashPin(p1, codigoNegocioParaPin());
  e.pinChanged = true;
  saveDB();
  pinH3Anotar(e, 'pin', p1, codigoNegocioParaPin(), () => saveDB());   // escribe también el H3 (el H2 se queda para versiones viejas)
  doFichaje(employeeId, action);
}

// Igual que openNewPinModal/confirmNewPin (Fichar), pero para el momento de
// entrar por "Acceso Empleados": mientras el empleado siga con el PIN de
// fábrica (1234), se le anima a elegir el suyo — sin bloquear la entrada,
// "Ahora no" lo deja pasar igual y no se le pregunta otra vez hasta que lo
// cambie de verdad.
function promptEmployeeFirstPinChange(employeeId){
  const e = (DB.employees||[]).find(x => x.id === employeeId);
  if(!e || e.pinChanged) return;
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-key"></i> ${t('title.createYourPin')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('msg.firstLoginPinExplainer').replace('${name}', escapeHtml(e.name))}</p>
    <div class="field">
      <label>${t('label.newPin4Digits')}</label>
      <input type="password" id="new-pin-1" inputmode="numeric" maxlength="4" placeholder="••••" style="font-size:24px;letter-spacing:6px;text-align:center">
    </div>
    <div class="field">
      <label>${t('label.repeatPin')}</label>
      <input type="password" id="new-pin-2" inputmode="numeric" maxlength="4" placeholder="••••" style="font-size:24px;letter-spacing:6px;text-align:center" onkeydown="if(event.key==='Enter')confirmFirstPinChange(${JSON.stringify(employeeId)})">
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal();maybeShowEmployeeOnboarding(${JSON.stringify(employeeId)})">${t('common.later')}</button>
      <button class="btn btn-primary" onclick="confirmFirstPinChange(${JSON.stringify(employeeId)})">${t('common.save')}</button>
    </div>
  `);
}
function confirmFirstPinChange(employeeId){
  const e = (DB.employees||[]).find(x => x.id === employeeId);
  if(!e) return;
  const p1 = document.getElementById('new-pin-1').value.trim();
  const p2 = document.getElementById('new-pin-2').value.trim();
  if(!/^\d{4}$/.test(p1)){ showToast(t('msg.pinMustBe4')); return; }
  if(p1 !== p2){ showToast(t('msg.pinsDontMatch')); return; }
  if(p1 === '1234'){ showToast(t('msg.pinNotDefault')); return; }
  e.pin = hashPin(p1, codigoNegocioParaPin());
  e.pinChanged = true;
  saveDB();
  pinH3Anotar(e, 'pin', p1, codigoNegocioParaPin(), () => saveDB());
  closeModal();
  showToast(t('msg.pinUpdated'));
  maybeShowEmployeeOnboarding(employeeId);
}

// Mini-tour para un empleado nuevo: 3-4 tarjetas rápidas explicando lo básico
// de su área (fichar, comandas/mesas según toque), se muestra solo una vez
// (se marca con `onboardingSeen`) y nunca bloquea el acceso — "Entendido" es
// la única salida, no hay "más tarde" para no dejarlo a medias sin marcarlo.
function maybeShowEmployeeOnboarding(employeeId){
  const e = (DB.employees||[]).find(x => x.id === employeeId);
  if(!e || e.onboardingSeen) return;
  const area = e.area || 'cocina';
  const tips = area === 'sala'
    ? [t('onboarding.tip.clockInOut'), t('onboarding.tip.salaMesas'), t('onboarding.tip.salaComandas'), t('onboarding.tip.chat')]
    : [t('onboarding.tip.clockInOut'), t('onboarding.tip.cocinaComandas'), t('onboarding.tip.cocinaVoice'), t('onboarding.tip.chat')];
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-confetti"></i> ${t('onboarding.title').replace('${name}', escapeHtml(e.name))}</h3>
    </div>
    <div style="display:flex;flex-direction:column;gap:10px">
      ${tips.map(tip => `<div style="display:flex;gap:8px;align-items:flex-start"><i class="ti ti-circle-check" style="color:var(--ink);margin-top:2px"></i><span style="font-size:13.5px">${tip}</span></div>`).join('')}
    </div>
    <div class="modal-footer">
      <button class="btn btn-primary" style="flex:1" onclick="dismissEmployeeOnboarding(${JSON.stringify(employeeId)})">${t('onboarding.gotIt')}</button>
    </div>
  `);
}
function dismissEmployeeOnboarding(employeeId){
  const e = (DB.employees||[]).find(x => x.id === employeeId);
  if(e) e.onboardingSeen = true;
  saveDB();
  closeModal();
}

function doFichaje(employeeId, action){
  if(action === 'entrada' && bajaAvisoFichaje(employeeId)){ closeModal(); return; }
  const now = new Date().toISOString();
  let descansoWarning = null;
  if(action === 'entrada'){
    if(getOpenFichaje(employeeId)){ showToast(t('msg.alreadyClockedIn')); closeModal(); renderHorariosTab(); return; }
    // Se calcula ANTES de registrar la nueva entrada (si no, se compararía
    // contra sí misma). Solo avisa, no bloquea el fichaje.
    descansoWarning = checkDescansoWarning(employeeId);
    DB.fichajes.push({id: genId(), employeeId, fecha: todayStr(), entrada: now, salida: null, entradaAuthMethod: personalFicharAuthMethod});
  }else{
    const open = getOpenFichaje(employeeId);
    if(!open){ showToast(t('msg.noClockedIn')); closeModal(); renderHorariosTab(); return; }
    open.salida = now;
    open.salidaAuthMethod = personalFicharAuthMethod;
  }
  // Deja rastro en el historial cuando el fichaje NO lo hizo la propia
  // persona (se usó el PIN de negocio, o se hizo desde sesión de dueño) —
  // antes cualquiera con el PIN de negocio podía fichar entrada/salida de
  // otro empleado sin que quedara constancia de quién lo hizo de verdad.
  if(personalFicharAuthMethod !== 'self'){
    const emp = DB.employees.find(x=>x.id===employeeId);
    logPersonalEvent('clockedByOther', {name: emp?emp.name:'?', action, via: personalFicharAuthMethod});
  }
  saveDB();
  closeModal();
  renderHorariosTab();
  showToast(action === 'entrada' ? (descansoWarning || t('msg.clockInRegistered')) : t('msg.clockOutRegistered'));
  if(action === 'entrada') showShiftBriefing(employeeId);
}
function gePeriodoVentas(anio, mes){ GE.setVentasPeriodo(anio, mes); }
function geObjPeriodo(anio, mes){ GE.objPeriodoCb(anio, mes); }
function gePeriodoVariables(anio, mes){ GE.setGVPeriodo(anio, mes); }
function gePeriodoTes(anio, mes){ GE.setTePeriodo(anio, mes); }

function geBcCb(a, m){ GE.bcPeriodo(a, m); }
