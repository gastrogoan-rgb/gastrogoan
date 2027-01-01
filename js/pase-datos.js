/* ============================================================
   EL PASE — lo que la app le cuenta a su interfaz (31/12)

   El Pase tiene su propia interfaz (https://el-pase.pages.dev), aparte de la app. El dueño pidió que se rellene SOLA con lo que la app
   ya sabe: nadie escribe dos veces una venta. La app deja un RESUMEN pequeño en la nube del propio negocio y la interfaz lo lee.

   · Dónde: `tenants/{id}/pase/app`, HERMANO de `db`: los aparatos con la versión anterior ni lo ven, no se descarga al abrir la app y no
     hacen falta reglas nuevas. En `pase/tu` escribe la interfaz; aquí no se toca.
   · Qué: cifras por día, por mes, por plato y por turno, y lo que viene en la agenda. NINGÚN dato de clientes (ni nombres ni teléfonos).
     Del equipo solo sale el nombre de quien está de vacaciones (nunca una baja: es un dato de salud).
   · Con las MISMAS funciones que la app (ventaSinIva, geTotalPersonalNetoForMonth, plan360KpisMes…): si aquí se calculara aparte, las dos
     pantallas acabarían dando cifras distintas y el cliente dejaría de fiarse de las dos.
   · ⚠️ Un campo que falta es «no se sabe», NUNCA un cero: sin fichajes no hay «0 horas», sin recetas no hay «0 % de food cost».
   · Solo en negocios con El Pase (`paseActivo`), y solo se sube lo que ha cambiado. A GastroGoan no le cuesta nada: es la nube de cada uno.
   · ⚠️ El día que se active la puerta de acceso por aparato (`accesos/{id}/activo` en las reglas, hoy dormida), la interfaz necesitará su propia llave: entra
     como un aparato más. Sin dársela, se quedaría sin leer nada.
   Pruebas: test/pase-datos.mjs (cuentas hechas a mano) y test/emulador/pase-nube.mjs (contra un Firebase de verdad).
   ============================================================ */
const PASE_URL = 'https://el-pase.pages.dev/';
const PASE_DIAS_ATRAS = 100;        // historia que se manda como mucho (de sobra para el Día 1, su semana anterior y los 30 días)
const PASE_DIAS_DELANTE = 75;       // lo que se adelanta de la agenda
const PASE_FOTO_DIAS = 6;           // tareas y lista de espera se borran o cambian con el tiempo: solo se calculan los últimos días y lo ya subido se respeta
const PASE_CADA_MS = 3 * 60000;     // hoy y ayer
const PASE_CADA_TODO_MS = 30 * 60000;

function paseActivo(){
  const b = (typeof DB !== 'undefined' && DB && DB.business) || {};
  return !!(b.plan360 || b.plan360Mant || b.plan360StartDate);
}
function paseR(x, d){ const p = Math.pow(10, d == null ? 2 : d); return Math.round((x + Number.EPSILON) * p) / p; }
// La franja del día de un momento: mañana 6-12, comida 12-17, noche 17-6. Lo de la madrugada es de la noche ANTERIOR (un restaurante cierra a la 1).
function paseTurnoDe(fecha){
  const h = fecha.getHours() + fecha.getMinutes() / 60;
  if(h < 6) return {k: 'n', dia: addDaysStr(dateStr(fecha), -1)};
  return {k: h < 12 ? 'm' : h < 17 ? 'c' : 'n', dia: dateStr(fecha)};
}
const PASE_ORIGEN = {google: 'maps', maps: 'maps', instagram: 'instagram', facebook: 'redes', tiktok: 'redes', friend: 'boca', other: 'otro'};
// De un enlace con origen (`?origen=`, el que el negocio pone donde quiere) a las mismas claves; lo que no se reconoce es «otro».
function paseOrigenDe(txt){
  const s = String(txt || '').toLowerCase();
  if(!s || s === 'returning') return '';
  if(PASE_ORIGEN[s]) return PASE_ORIGEN[s];
  return /insta|^ig$/.test(s) ? 'instagram' : /maps|google/.test(s) ? 'maps' : /tiktok|face|^fb$/.test(s) ? 'redes' : 'otro';
}

/* Las cifras de cada día entre dos fechas. Una sola pasada por las ventas. */
function paseDias(desde, hasta){
  const hoy = todayStr(), D = {}, dia = f => D[f] || (D[f] = {});
  const dentro = f => !!f && f >= desde && f <= hasta;
  const suma = (o, k, v) => { o[k] = (o[k] || 0) + v; };
  for(let f = desde; f <= hasta; f = addDaysStr(f, 1)) dia(f);

  // Ventas, y de paso la primera visita de cada cliente (para saber quién es nuevo). Nada de esto sale con nombre.
  const claveCli = s => s.clientId != null ? 'i' + s.clientId : s.clienteNombre ? 'n' + String(s.clienteNombre).trim().toLowerCase() : '';
  const primera = {}, ventas = [];
  activeSales().forEach(s => {
    if(!s || !s.date) return;
    const c = claveCli(s);
    if(c && (!primera[c] || s.date < primera[c])) primera[c] = s.date;
    if(s.date >= addDaysStr(desde, -1) && s.date <= addDaysStr(hasta, 1)) ventas.push(s);
  });
  const vistos = {};
  ventas.forEach(s => {
    const neto = ventaSinIva(s), manual = esVentaPlataformaManual(s), quita = 1 - (parseFloat(s.descuentoPct) || 0) / 100;
    let k = 0, kv = 0;
    if(!manual) (s.items || []).forEach(l => {
      if(!l || l.isShipping) return;
      const cu = (l.costeUnitario != null || l.recipeId) ? costoUnitarioDeLinea(l) : 0;
      if(!(cu > 0)) return;
      const iva = l.ivaPct != null ? parseFloat(l.ivaPct) : parseFloat(ivaPorDefectoDe(l)), u = parseFloat(l.qty) || 0;
      k += cu * u; kv += (parseFloat(l.price) || 0) * u * quita / (1 + (isFinite(iva) ? iva : 0) / 100);
    });
    const pax = parseInt(s.pax) || 0, fuera = s.tipo === 'delivery' || s.tipo === 'takeaway';
    if(dentro(s.date)){
      const o = dia(s.date);
      suma(o, 'v', neto); suma(o, 'b', ventaFacturada(s)); suma(o, 't', ventaNTickets(s));
      if(pax && !fuera){ suma(o, 'g', pax); suma(o, 'bg', ventaFacturada(s)); }
      if(fuera) suma(o, 'f', neto);
      if(kv > 0){ suma(o, 'k', k); suma(o, 'kv', kv); }
      const com = parseFloat(s.comisionPlataforma) || 0;
      if(com && !(s.plataforma && s.plataforma.facturaReal)) suma(o, 'co', com / (1 + (s.plataforma && s.plataforma.ivaPct != null ? parseFloat(s.plataforma.ivaPct) : 0) / 100));
      const c = claveCli(s);
      if(c && !vistos[s.date + c]){ vistos[s.date + c] = 1; suma(o, primera[c] === s.date ? 'nu' : 're', 1); }
      const og = paseOrigenDe(s.origenCaptacion);
      if(og){ o.o = o.o || {}; suma(o.o, og, 1); }
    }
    // Por turno: la apuntada a mano al cerrar la caja no tiene hora (la del cierre no dice nada).
    if(!manual && s.createdAt){
      const f = new Date(s.createdAt); if(isNaN(f)) return;
      const t = paseTurnoDe(f); if(!dentro(t.dia)) return;
      const w = dia(t.dia).w || (dia(t.dia).w = {}), x = w[t.k] || (w[t.k] = {});
      suma(x, 'v', neto); if(pax && !fuera) suma(x, 'g', pax); if(kv > 0){ suma(x, 'k', k); suma(x, 'kv', kv); }
    }
  });

  gastosVariablesActivos().forEach(v => { if(dentro(v.fecha)) suma(dia(v.fecha), 'x', parseFloat(v.importe) || 0); });

  // Equipo y gastos fijos: los del MES repartidos por días, igual que el Panel de Control.
  const meses = {}, mesDe = f => { const c = f.slice(0, 7); if(!meses[c]){ const y = +c.slice(0, 4), m = +c.slice(5) - 1; meses[c] = {n: daysInMonth(y, m), p: geTotalPersonalNetoForMonth(y, m), fi: geTotalGFNetoForMonth(y, m) + geAmortizacionMes(y, m) + geInteresesMes(y, m), h: 0}; } return meses[c]; };
  Object.keys(D).forEach(f => { const M = mesDe(f); if(M.p > 0) dia(f).p = M.p / M.n; if(M.fi > 0) dia(f).fi = M.fi / M.n; });

  // Horas de verdad (fichajes cerrados). El coste del equipo por turno = lo que cuesta el mes ÷ sus horas × las horas de ese turno.
  const trozos = [];
  const fichajes = (DB.fichajes || []).filter(f => f && f.entrada && f.salida && f.fecha >= desde.slice(0, 7) + '-01' && f.fecha <= addDaysStr(hasta, 1));
  fichajes.forEach(f => {
    const h = fichajeHoras(f); if(!(h > 0) || h > FICH_ABIERTO_MAX_H) return;
    mesDe(f.fecha).h += h;
    if(dentro(f.fecha)) suma(dia(f.fecha), 'h', h);
    const fin = new Date(f.salida);
    for(let a = new Date(f.entrada); a < fin; ){ const b = new Date(Math.min(fin, a.getTime() + 15 * 60000)), t = paseTurnoDe(a); trozos.push([t.dia, t.k, (b - a) / 3600000, f.fecha.slice(0, 7)]); a = b; }
  });
  trozos.forEach(([f, k, h, mes]) => {
    if(!dentro(f)) return;
    const M = mesDe(mes + '-01'), van = mes === hoy.slice(0, 7) ? +hoy.slice(8) : M.n;   // el mes en curso, solo lo que llevamos
    if(!(M.h > 0) || !(M.p > 0)) return;
    const w = dia(f).w || (dia(f).w = {});
    suma(w[k] || (w[k] = {}), 'p', M.p * van / M.n / M.h * h);
  });
  if(typeof fichCalcular === 'function' && fichajes.length){
    const con = new Set(fichajes.map(f => f.fecha)), hechos = {};
    Object.keys(D).forEach(f => {
      const c = f.slice(0, 7); if(hechos[c]) return; hechos[c] = 1;
      const R = fichCalcular(+c.slice(0, 4), +c.slice(5) - 1, true), I = (R && (R.incidencias || [])) || [];
      I.forEach(i => { if(i.tipo === 'tarde' && dentro(i.fecha)) suma(dia(i.fecha), 'ta', 1); });
    });
    con.forEach(f => { if(dentro(f) && dia(f).ta == null) dia(f).ta = 0; });
  }

  // Reservas: las que vinieron y las que dejaron la mesa vacía. Hoy, solo quien ya ha llegado.
  (DB.reservations || []).forEach(r => {
    if(!r) return;
    if(dentro(r.date)){
      const vino = r.status === 'completada' || (r.status === 'confirmada' && (r.date < hoy || r.llegada));
      if(vino){ suma(dia(r.date), 'rv', 1); suma(dia(r.date), 'rp', parseInt(r.people) || 0); if(dia(r.date).ns == null) dia(r.date).ns = 0; }
      else if(r.status === 'no_show'){ suma(dia(r.date), 'ns', 1); if(dia(r.date).rv == null) dia(r.date).rv = 0; }
    }
    if(r.origen === 'publico' && r.referral){
      const f = r.createdAt ? diaLocalDe(r.createdAt) : r.date, k = paseOrigenDe(r.referral);
      if(k && dentro(f)){ const o = dia(f); o.o = o.o || {}; suma(o.o, k, 1); }
    }
  });

  const par = (f, k, v) => { if(!dentro(f) || !isFinite(v)) return; const o = dia(f); o[k] = o[k] || [0, 0]; o[k][0] += v; o[k][1]++; };
  (DB.npsScores || []).forEach(n => { if(n && n.score != null && n.createdAt) par(diaLocalDe(n.createdAt), 'en', Number(n.score)); });
  (DB.moodCheckins || []).forEach(c => { if(c && c.value) par(c.ts ? diaLocalDe(c.ts) : c.weekKey, 'an', Number(c.value)); });

  // Mermas: solo si el negocio las apunta (alguna en los 90 días anteriores). Sin eso, un cero sería «no lo apunto», no «no tiro nada».
  const mermas = (DB.mermas || []).filter(x => x && x.fecha && x.motivo !== 'consumoPropio' && x.motivo !== 'comidaPersonal').sort((a, b) => a.fecha < b.fecha ? -1 : 1);
  let mi = 0, ultima = '';
  Object.keys(D).sort().forEach(f => {
    let e = 0;
    while(mi < mermas.length && mermas[mi].fecha <= f){ ultima = mermas[mi].fecha; if(ultima === f) e += parseFloat(mermas[mi].coste) || 0; mi++; }
    if(ultima && ultima >= addDaysStr(f, -90)) dia(f).me = e;
  });

  (DB.voidLog || []).forEach(v => { if(v && dentro(v.fecha) && v.estado !== 'pagada') suma(dia(v.fecha), 'av', parseFloat(v.cantidad) || 1); });
  Object.keys(D).forEach(f => { const o = D[f]; if(o.t > 0 && o.av == null) o.av = 0; });

  // Fotos de los últimos días (ver PASE_FOTO_DIAS).
  const foto = addDaysStr(hoy, -PASE_FOTO_DIAS);
  (DB.waitlist || []).forEach(w => { if(!w || w.status !== 'cancelada' || !w.createdAt) return; const f = diaLocalDe(w.createdAt); if(f >= foto && dentro(f)) suma(dia(f), 'sm', parseInt(w.people) || 1); });
  Object.keys(D).forEach(f => {
    if(f < foto || f > hoy) return;
    let total = 0, hechas = 0;
    const x = new Date(f + 'T12:00:00');
    (DB.employees || []).filter(e => e && e.active !== false).forEach(e => { try{ distTareasDelDia(e, f, (x.getDay() + 6) % 7, x).forEach(q => { total++; if(q.done) hechas++; }); }catch(err){} });
    if(total){ dia(f).tt = total; dia(f).th = hechas; }
  });
  if(dentro(hoy)){ const fs = paseFotoCarta(); if(fs) dia(hoy).fs = fs; paseFotoHoy(dia(hoy)); }
  const sb = DB.ge && DB.ge.saldoBanco;                                       // lo que el dueño escribió en Beneficio y caja, en el día en que lo miró
  if(sb && dentro(sb.fecha) && isFinite(parseFloat(sb.importe))) dia(sb.fecha).sb = parseFloat(sb.importe);

  Object.keys(D).forEach(f => {
    const o = D[f];
    const T = getTurnosForDate(f); if(Array.isArray(T) && !T.length) o.ce = 1;
    // Lo que queda, con el producto según receta: las compras de un día suelto suben y bajan a saltos y no dicen nada de ese día. El resultado oficial es el del mes.
    if(o.v > 0 ? o.kv / o.v >= 0.6 : (o.p || o.fi)) o.q = (o.v || 0) - (o.v > 0 ? o.v * o.k / o.kv : 0) - (o.me || 0) - (o.p || 0) - (o.fi || 0) - (o.co || 0);
    Object.keys(o).forEach(k => { if(typeof o[k] === 'number') o[k] = paseR(o[k]); });
    ['en', 'an'].forEach(k => { if(o[k]) o[k] = [paseR(o[k][0]), o[k][1]]; });
    if(o.w) Object.values(o.w).forEach(x => Object.keys(x).forEach(k => { x[k] = paseR(x[k]); }));
  });
  return D;
}

// De los platos que se venden en la carta de cocina, cuántos tienen receta con su coste. [con, total]
function paseFotoCarta(){
  const todos = {};
  (DB.cartas || []).filter(c => c && (c.area || 'cocina') !== 'sala').forEach(c => (c.secciones || []).forEach(s => ((s && s.platos) || []).forEach(p => {
    if(!p) return;
    const r = p.recipeId ? getRecipe(p.recipeId) : null, k = p.recipeId ? 'r' + p.recipeId : 'n' + (p.name || p.id);
    todos[k] = todos[k] || !!(r && recipeCost(r) > 0);
  })));
  const L = Object.values(todos);
  return L.length ? [L.filter(Boolean).length, L.length] : null;
}

/* Hoy: a cuántos clientes se les puede escribir (la misma regla que Novedades: con permiso, y con un email bueno o un móvil) y lo que
   queda por pagar a proveedores (sin anuladas; un recibo domiciliado de una fecha pasada ya lo cobró el banco). Solo cuentas. */
function paseFotoHoy(o){
  const L = (DB.clients || []).filter(Boolean);
  if(L.length) o.cp = L.filter(c => c.marketingConsent !== false && (nvEmailValido(c.email) || whatsappDeTelefono(c.phone))).length;
  const V = gastosVariablesActivos().filter(v => v && v.fechaPago), hoy = todayStr();
  if(V.length) o.pe = V.filter(v => !v.pagada && (v.formaPago !== 'domiciliado' || v.fechaPago >= hoy)).reduce((a, v) => a + (parseFloat(v.importe) || 0) * (1 + (parseFloat(v.iva) || 0) / 100), 0);
}

/* Un mes: las cifras de su Cuenta de Resultados, y sus gastos fijos uno a uno (sin nóminas). */
function paseMes(y, m){
  const k = plan360KpisMes(y, m), items = geFijosLogValueForMonth(y, m, 'items') || gfItemsActuales();
  const am = geAmortizacionMes(y, m) + geInteresesMes(y, m), su = geRetribTitularForMonth(y, m);
  const gf = geMesConActividad(y, m) ? items.filter(g => g && g.c !== 'PERSONAL' && g.importe > 0).map(g => ({n: String(g.nombre || '').slice(0, 60), i: paseR(g.importe / (g.periodicidadMeses || 1))})).sort((a, b) => b.i - a.i).slice(0, 40) : [];
  const o = {v: k.netas, food: k.foodCostPct, x: k.compras, p: k.personal, fi: paseR(k.fijos + am), co: k.comisiones, res: k.resultado, peq: k.puntoEquilibrio};
  if(su > 0) o.su = paseR(su);
  if(gf.length) o.gf = gf;
  return o;
}

/* Los platos de los últimos 30 días completos. */
function pasePlatos(){
  const hoy = todayStr(), a = addDaysStr(hoy, -30), M = {};
  activeSales().forEach(s => {
    if(!s || s.date < a || s.date >= hoy || esVentaPlataformaManual(s)) return;
    const quita = 1 - (parseFloat(s.descuentoPct) || 0) / 100;
    (s.items || []).forEach(l => {
      if(!l || !l.name || l.isShipping) return;
      const r = l.recipeId ? getRecipe(l.recipeId) : null, c = l.recipeId ? 'r' + l.recipeId : 'n' + l.name, u = parseFloat(l.qty) || 0;
      const p = M[c] || (M[c] = {n: String((r && r.name) || l.name).slice(0, 60), c: String((r && r.category) || '').slice(0, 40), u: 0, v: 0, k: 0, sin: 0});
      const iva = l.ivaPct != null ? parseFloat(l.ivaPct) : parseFloat(ivaPorDefectoDe(l)), cu = (l.costeUnitario != null || r) ? costoUnitarioDeLinea(l) : 0;
      p.u += u; p.v += (parseFloat(l.price) || 0) * u * quita / (1 + (isFinite(iva) ? iva : 0) / 100);
      if(cu > 0) p.k += cu * u; else p.sin += u;
    });
  });
  return Object.values(M).filter(p => p.u > 0).sort((x, y) => y.v - x.v).slice(0, 120).map(p => {
    const o = {n: p.n, u: paseR(p.u), v: paseR(p.v)};
    if(p.c) o.c = p.c;
    if(p.k > 0 && !p.sin) o.k = paseR(p.k);
    return o;
  });
}

/* El camino del cliente: vino una vez, volvió, es habitual (la misma regla que «Recurrentes» en Clientes). Solo cuentas, ningún nombre. */
function paseClientes(){
  const st = computeClientStatsIndexed(), o = {una: 0, vuelven: 0, hab: 0, n: 0};
  (DB.clients || []).forEach(c => { const s = st(c); if(!s || !s.visitas) return; o.n++; if(clEsRecurrente(c, s)) o.hab++; else if(s.visitas > 1) o.vuelven++; else o.una++; });
  return o.n ? o : null;
}

/* Lo que ya sabe la app de los próximos días: reservas, proveedores, pagos, vacaciones, cierres. */
function paseAgenda(){
  const hoy = todayStr(), a = addDaysStr(hoy, -7), z = addDaysStr(hoy, PASE_DIAS_DELANTE), A = {};
  const dentro = f => !!f && f >= a && f <= z, dia = f => A[f] || (A[f] = {}), mete = (f, k, v) => { if(dentro(f)) (dia(f)[k] = dia(f)[k] || []).push(v); };
  const corto = s => String(s || '').trim().slice(0, 60), dd = n => String(n).padStart(2, '0');
  (DB.reservations || []).forEach(r => {
    if(!r || !dentro(r.date) || !['pendiente', 'confirmada', 'completada'].includes(r.status)) return;
    const n = parseInt(r.people) || 0, x = dia(r.date).rv || (dia(r.date).rv = [0, 0]);
    x[0]++; x[1] += n;
    if(n >= 8) mete(r.date, 'gr', [String(r.time || '').slice(0, 5), n]);
  });
  // Proveedores: su día de reparto, y los pedidos enviados que aún no han llegado (en su siguiente reparto; sin días puestos, hoy).
  const dias = {};
  (DB.providers || []).filter(p => p && p.name && p.active !== false).forEach(p => { const L = getProviderDiasEntrega(p).map(d => WEEK_DAYS.indexOf(d)).filter(i => i >= 0); if(L.length) dias[p.name] = L; });
  const semana = f => (new Date(f + 'T12:00:00').getDay() + 6) % 7, espera = {};
  (DB.purchaseOrders || []).filter(o => o && o.estado === 'ENVIADO' && o.supplier).forEach(o => {
    let f = addDaysStr(o.enviadoEn || o.date || hoy, 1); if(f < hoy) f = hoy;
    const L = dias[o.supplier];
    if(L) for(let i = 0; i < 7 && !L.includes(semana(f)); i++) f = addDaysStr(f, 1);
    if(!espera[f + o.supplier]){ espera[f + o.supplier] = 1; mete(f, 'pr', [corto(o.supplier), 'p']); }
  });
  for(let f = a; f <= z; f = addDaysStr(f, 1)) Object.keys(dias).forEach(n => { if(dias[n].includes(semana(f)) && !espera[f + n]) mete(f, 'pr', [corto(n), 'd']); });
  // Pagos: los gastos con día puesto, los recibos domiciliados y lo de Hacienda (que es una estimación, y lo dice).
  const d0 = new Date(a + 'T12:00:00');
  for(let i = 0; i < 4; i++){
    const y = new Date(d0.getFullYear(), d0.getMonth() + i, 1).getFullYear(), m = new Date(d0.getFullYear(), d0.getMonth() + i, 1).getMonth();
    ((DB.ge && DB.ge.fijos) || []).forEach(g => {
      const per = parseInt(g && g.periodicidadMeses) || 1, dp = parseInt(g && g.diaPago);
      if(!g || !(parseFloat(g.importe) > 0) || (per <= 1 && !(dp > 0)) || g.categoria === 'PERSONAL' || !gfPagaEnMes(g, y, m)) return;
      mete(`${y}-${dd(m + 1)}-${dd(Math.min(dp > 0 ? dp : 1, daysInMonth(y, m)))}`, 'pg', [corto(g.nombre), paseR((parseFloat(g.importe) || 0) * (1 + (parseFloat(g.iva) || 0) / 100))]);
    });
  }
  gastosVariablesActivos().forEach(v => { if(v.formaPago === 'domiciliado' && !v.pagada && v.fechaPago) mete(v.fechaPago, 'pg', [corto(v.proveedor), paseR((parseFloat(v.importe) || 0) * (1 + (parseFloat(v.iva) || 0) / 100))]); });
  try{ GE.obligacionesPendientes().forEach(f => { if(f && f.fecha && f.importe > 0) mete(dateStr(f.fecha), 'pg', [corto((f.modelo ? 'Modelo ' + f.modelo + ': ' : '') + (f.concepto || '')), paseR(f.importe), 'e']); }); }catch(e){}
  (DB.vacationRequests || []).filter(r => r && r.status === 'approved').forEach(r => {
    const e = (DB.employees || []).find(x => x.id === r.employeeId); if(!e || e.active === false) return;
    for(let f = r.fromDate < a ? a : r.fromDate; f <= r.toDate && f <= z; f = addDaysStr(f, 1)) mete(f, 'va', corto(e.name));
  });
  (DB.turnos || []).forEach(x => {
    if(!x || !dentro(x.fecha) || ['D', 'V', 'B'].includes(x.tipo)) return;
    const e = (DB.employees || []).find(q => q.id === x.employeeId); if(!e) return;
    const o = dia(x.fecha); o.tr = o.tr || [0, 0]; o.tr[(e.area || 'cocina') === 'sala' ? 1 : 0]++;
  });
  for(let f = a; f <= z; f = addDaysStr(f, 1)){
    const c = cierreExcepcionalDe(f), h = !c && horarioEspecialDe(f), T = getTurnosForDate(f);
    if(c) dia(f).ce = corto(c.motivo) || 'Cerrado'; else if(Array.isArray(T) && !T.length) dia(f).ce = 'Cerrado';
    if(h) dia(f).es = corto(h.motivo) || 'Horario especial';
    (DB.promos || []).forEach(p => { try{ if(p && p.titulo && promoOccursOn(p, f)) mete(f, 'pm', corto(p.titulo)); }catch(e){} });
  }
  return A;
}

/* La ficha: lo que necesita la interfaz para hacer cuentas (plazas, horario, comisiones) y de cuándo es todo. */
function paseFicha(){
  const b = DB.business || {}, hoy = todayStr(), a = addDaysStr(hoy, -90), o = {v: 1, n: String(b.name || '').slice(0, 80), fcObj: geFoodCostObjPct(), dur: parseInt(b.reservaDuracionMin) || 90};
  if(b.plan360StartDate) o.ini = b.plan360StartDate;
  const mesas = (DB.tables || []).filter(Boolean), plazas = mesas.reduce((s, m) => s + (parseInt(m.plazas) || 0), 0);
  if(mesas.length) o.mesas = mesas.length;
  if(plazas) o.plazas = plazas;
  let v = 0, co = 0;
  activeSales().forEach(s => { if(!s || s.date < a || s.date > hoy) return; v += ventaSinIva(s); const c = parseFloat(s.comisionPlataforma) || 0; if(c && !(s.plataforma && s.plataforma.facturaReal)) co += c / (1 + (s.plataforma && s.plataforma.ivaPct != null ? parseFloat(s.plataforma.ivaPct) : 0) / 100); });
  if(v > 0) o.co = paseR(co / v * 100);
  const abre = {};
  (Array.isArray(b.horario) && b.horario.length === 7 ? b.horario : []).forEach((h, i) => {
    let d = null; try{ d = migrateHorarioDia(h); }catch(e){}
    if(!d) return;
    const T = d.abierto === false ? [] : d.modo === 'seguido' ? [[d.seguido && d.seguido.ini, d.seguido && d.seguido.fin]] : (d.turnos || []).map(t => [t && t.ini, t && t.fin]);
    const L = T.filter(t => t[0] && t[1] && t[0] !== t[1]);
    if(L.length) abre['d' + (i + 1) % 7] = L; else if(d.abierto === false) abre['d' + (i + 1) % 7] = 'cerrado';   // «d1»: con claves 0-6 Firebase lo convierte en lista
  });
  if(Object.keys(abre).length) o.abre = abre;
  return o;
}

/* ---------- Subirlo ---------- */
let paseBase = null, paseBaseDe = '', paseUltimo = 0, paseUltimoTodo = 0, paseEnMarcha = false, paseTimer = null;
const paseSinVacios = x => { if(x === null || x === undefined || x === '' || (typeof x === 'number' && !isFinite(x))) return null; if(typeof x !== 'object') return x; if(Array.isArray(x)) return x.length ? x.map(q => paseSinVacios(q)) : null; const o = {}; Object.keys(x).sort().forEach(k => { const v = paseSinVacios(x[k]); if(v !== null) o[k] = v; }); return Object.keys(o).length ? o : null; };
const paseTxt = x => JSON.stringify(paseSinVacios(x));

// Lo que hay que mandar comparado con lo que la nube ya tiene. Pura: la usa la prueba.
function paseCambios(base, nuevo){
  const u = {}, foto = addDaysStr(todayStr(), -PASE_FOTO_DIAS), b = base || {};
  Object.keys(nuevo.d || {}).forEach(f => {
    const viejo = (b.d || {})[f] || {}, n = {...nuevo.d[f]};
    if(f < foto) ['th', 'tt', 'sm'].forEach(k => { if(viejo[k] != null) n[k] = viejo[k]; });   // ya no se puede volver a contar: se queda lo que se contó aquel día
    if(f !== todayStr()) ['fs', 'cp', 'pe'].forEach(k => { if(viejo[k] != null) n[k] = viejo[k]; });
    if(f !== todayStr() && viejo.sb != null && n.sb == null) n.sb = viejo.sb;                       // la app solo guarda el último saldo: el de aquel día se queda
    if(paseTxt(n) !== paseTxt(viejo)) u['d/' + f] = paseSinVacios(n);
  });
  Object.keys(nuevo.m || {}).forEach(c => { if(paseTxt(nuevo.m[c]) !== paseTxt((b.m || {})[c])) u['m/' + c] = paseSinVacios(nuevo.m[c]); });
  ['p', 'c', 'a'].forEach(k => { if(k in nuevo && paseTxt(nuevo[k]) !== paseTxt(b[k])) u[k] = paseSinVacios(nuevo[k]); });
  if(nuevo.i){ const sin = x => { const o = {...(x || {})}; delete o.ts; return o; }; if(paseTxt(sin(nuevo.i)) !== paseTxt(sin(b.i))) u.i = paseSinVacios(nuevo.i); }
  return u;
}
/* El cálculo, en PASOS sueltos: con 20.000 ventas, hacerlo de un tirón paraba la pantalla más de un segundo (varios en una tablet) en mitad de un servicio.
   Cada paso va con las ventas en caché (sin ella, los impuestos solos tardaban 1,3 s) y entre uno y otro la app respira (paseSubir). */
function pasePasos(todo, n){
  const hoy = todayStr(), P = [], paso = f => P.push(() => conVentasEnCache(f));
  if(!todo){ paso(() => { n.d = paseDias(addDaysStr(hoy, -1), hoy); }); return P; }
  paso(() => {
    const ini = (DB.business || {}).plan360StartDate, tope = addDaysStr(hoy, -PASE_DIAS_ATRAS), act = (geInicioActividad() || hoy).slice(0, 10);
    let desde = ini && ini <= hoy ? addDaysStr(ini, -35) : addDaysStr(hoy, -70);
    if(desde < tope) desde = tope; if(desde < act) desde = act; if(desde > hoy) desde = hoy;
    n.d = paseDias(desde, hoy);
  });
  paso(() => { n.p = pasePlatos(); });
  paso(() => { n.c = paseClientes(); });
  paso(() => { n.a = paseAgenda(); });
  paso(() => { n.i = paseFicha(); });
  const x = new Date(hoy + 'T12:00:00');
  for(let i = 0; i <= 12; i++) paso(() => {
    const f = new Date(x.getFullYear(), x.getMonth() - i, 1), c = dateStr(f).slice(0, 7);
    if(i > 1 && ((paseBase && paseBase.m) || {})[c]) return;              // el mes en curso y el anterior aún pueden cambiar; los de antes, solo si faltan
    if(geMesConActividad(f.getFullYear(), f.getMonth())) n.m[c] = paseMes(f.getFullYear(), f.getMonth());
  });
  return P;
}
function paseCalcular(todo){ const n = {m: {}}; pasePasos(todo, n).forEach(f => f()); return n; }
/* ⚠️ Un aparato que aún no ha bajado las ventas subiría un día vacío encima del bueno: hasta que la primera fusión con la nube no ha terminado, no se escribe nada. */
function pasePuede(){
  return paseActivo() && typeof cloudRef !== 'undefined' && !!cloudRef && !!cloudRef.parent && socketConnected && !!lastSyncedSnapshot && !dbLoadFailedFlag
    && (typeof vnActivo !== 'function' || !vnActivo() || vnListo);
}
async function paseSubir(forzar){
  if(paseEnMarcha || !pasePuede()) return false;
  const ahora = Date.now(), todo = forzar || ahora - paseUltimoTodo > PASE_CADA_TODO_MS;
  if(!todo && ahora - paseUltimo < PASE_CADA_MS) return false;
  paseEnMarcha = true;
  try{
    const ref = cloudRef.parent.child('pase/app'), de = ref.toString();
    if(!paseBase || paseBaseDe !== de){
      const s = await withTimeout(ref.once('value'), 15000);
      if(!s || !pasePuede() || cloudRef.parent.child('pase/app').toString() !== de) return false;   // sin respuesta, o ha cambiado de negocio mientras tanto
      paseBase = s.val() || {}; paseBaseDe = de;
    }
    const n = {m: {}};
    for(const f of pasePasos(todo, n)){ f(); await new Promise(r => setTimeout(r, 30)); }
    if(!pasePuede() || cloudRef.parent.child('pase/app').toString() !== de) return false;
    const u = paseCambios(paseBase, n);
    const ts = new Date().toISOString();
    if(u.i) u.i.ts = ts; else u['i/ts'] = ts;                                // «de cuándo es» se renueva aunque no haya cambiado nada
    await ref.update(u);
    Object.keys(u).forEach(r => { const p = r.split('/'); if(p.length === 1) paseBase[r] = u[r]; else { paseBase[p[0]] = paseBase[p[0]] || {}; paseBase[p[0]][p[1]] = u[r]; } });
    paseUltimo = Date.now(); if(todo) paseUltimoTodo = paseUltimo;
    return Object.keys(u).length;
  }catch(e){
    // Sin permiso o sin red: la app sigue igual. La próxima vuelta lo intenta otra vez.
    paseBase = null; paseUltimo = Date.now();
    console.warn('El Pase: no se ha podido dejar el resumen', e && (e.code || e.message));
    return false;
  }finally{ paseEnMarcha = false; }
}
function paseIniciar(){
  if(paseTimer) return;
  paseTimer = setInterval(() => { if(!document.hidden) paseSubir(); }, 30000);
  setTimeout(() => paseSubir(), 20000);
}
paseIniciar();

/* ---------- Entrar en El Pase desde la app ---------- */
// La llave va detrás de la almohadilla: esa parte de una dirección no viaja a ningún servidor, y la interfaz la quita al momento.
// Es la misma que este aparato ya guarda (la nube del propio negocio); no da acceso a nada que el dueño no tenga aquí.
function paseEnlace(){
  const fb = (DB.business || {}).ownFirebase || {}, t = getTenantId();
  if(!t || !fb.apiKey || !fb.databaseURL) return '';
  const s = new TextEncoder().encode(JSON.stringify({t, k: fb.apiKey, d: String(fb.databaseURL).replace(/\/+$/, ''), n: String(DB.business.name || '').slice(0, 80)}));
  return PASE_URL + '#abre=' + btoa(String.fromCharCode(...s)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function abrirElPase(){
  if(!isOwnerSession()){ denyGestionAccess(); return; }
  const u = paseEnlace();
  if(!u){ showToast(gl({es:'Primero hay que conectar la nube del negocio, en Mi Negocio.', ca:'Primer cal connectar el núvol del negoci, a El Meu Negoci.', en:'First connect the business cloud, in My Business.'})); return; }
  paseSubir(true);                                      // que lo encuentre al día
  window.open(u, '_blank', 'noopener');
}
function paseAccesoHtml(){
  if(!paseActivo() || !isOwnerSession()) return '';
  return `<div class="card pase-acceso"><div><h3>El Pase</h3><p>${escapeHtml(gl({es:'Tu agenda, tu plan y tus números. Se rellena solo con lo que ya haces en la app.', ca:'La teva agenda, el teu pla i els teus números. S\'omple sol amb el que ja fas a l\'app.', en:'Your calendar, your plan and your numbers. It fills itself in with what you already do in the app.'}))}</p></div><button type="button" class="btn btn-primary" onclick="abrirElPase()">${escapeHtml(gl({es:'Abrir El Pase', ca:'Obrir El Pase', en:'Open El Pase'}))}</button></div>`;
}
function paseAccesoPintar(){ const c = document.getElementById('pase-acceso'); if(c) c.innerHTML = paseAccesoHtml(); }
