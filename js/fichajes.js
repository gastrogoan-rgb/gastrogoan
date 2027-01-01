/* ═══ CONTROL DE FICHAJES E INCIDENCIAS (17/12) ═══
   Lo pidió un cliente: «necesito descargar las incidencias para las nóminas y poder modificar cuando los empleados se
   olvidan de fichar». Hasta hoy solo se podía corregir un fichaje que YA existía (y con las dos horas puestas): el día
   que alguien se olvidaba de fichar no había nada que corregir, y un fichaje sin salida contaba horas hasta «ahora»
   durante días. Lo que hacen los programas de fichaje (Factorial, Sesame, Kenjo…) y aquí se copia:
     · el sistema DETECTA las incidencias del mes en vez de pedirle al dueño que las busque en 20 filas por empleado;
     · se AÑADE o se corrige un fichaje con MOTIVO obligatorio y rastro (quién, cuándo, antes y después): sin rastro el
       registro no vale ante la Inspección (art. 34.9 ET);
     · un resumen por empleado y un fichero (Excel / CSV) listo para la gestoría: horas, extras, faltas, tardanzas.
   Solo el propietario ve y usa esta pestaña: corregir las horas de un compañero cambia su nómina.
   Tipos de incidencia (la gravedad decide el color y el orden):
     alta   · sinfichar  — había turno, no está de baja ni de vacaciones y no hay ningún fichaje
            · sinsalida  — entró y nunca salió (un fichaje abierto de más de 16 h ya no cuenta horas: ver fichajeHoras)
     media  · tarde      — entró más de 10 min después del turno
            · menos      — trabajó más de 15 min menos de lo previsto
     info   · extra      — trabajó más de 15 min más de lo previsto
            · sinturno   — fichó un día sin turno planificado
            · corregido  — el dueño lo añadió o lo tocó a mano */
const FICH_UMBRAL_H = 0.25;          // diferencia con el turno a partir de la cual se avisa (15 min)
const FICH_TARDE_MIN = 10;           // minutos de retraso en la entrada a partir de los que cuenta como «tarde»
const FICH_MOTIVOS = [
  {k:'olvido-entrada', l:{es:'Olvidó fichar la entrada', ca:'Va oblidar fitxar l\'entrada', en:'Forgot to clock in'}},
  {k:'olvido-salida', l:{es:'Olvidó fichar la salida', ca:'Va oblidar fitxar la sortida', en:'Forgot to clock out'}},
  {k:'olvido-ambos', l:{es:'Olvidó fichar (entrada y salida)', ca:'Va oblidar fitxar (entrada i sortida)', en:'Forgot to clock (in and out)'}},
  {k:'fallo', l:{es:'Fallo del aparato o de la conexión', ca:'Error de l\'aparell o de la connexió', en:'Device or connection failure'}},
  {k:'cambio', l:{es:'Cambio de turno acordado', ca:'Canvi de torn acordat', en:'Agreed shift change'}},
  {k:'solicitud', l:{es:'Lo pidió el empleado', ca:'Ho va demanar l\'empleat', en:'Requested by the employee'}},
  {k:'otro', l:{es:'Otro (explícalo)', ca:'Altre (explica\'l)', en:'Other (explain)'}}
];
let fichAnio = new Date().getFullYear(), fichMesN = new Date().getMonth(), fichEmp = '', fichSoloInc = true;

function fichNum(n){ return Math.round(n * 100) / 100; }
function fichHoraTxt(iso){ return iso ? new Date(iso).toTimeString().slice(0, 5) : ''; }
function fichMesClave(anio, mes){ return `${anio}-${String(mes + 1).padStart(2, '0')}`; }
function fichFechaLegible(f){
  try{ return new Date(f + 'T12:00:00').toLocaleDateString(typeof localeActual === 'function' ? localeActual() : undefined, {weekday:'short', day:'numeric', month:'short'}); }catch(e){ return f; }
}
function fichMotivoTxt(k){ const m = FICH_MOTIVOS.find(x => x.k === k); return m ? gl(m.l) : (k || ''); }
// Los días del mes que ya han llegado (el futuro no tiene incidencias). `hoy` = hoy, que cuenta para «sin salida» pero no para «sin fichar».
function fichDiasDelMes(anio, mes){
  const hoy = todayStr(), out = [], n = new Date(anio, mes + 1, 0).getDate();
  for(let d = 1; d <= n; d++){
    const f = `${anio}-${String(mes + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if(f <= hoy) out.push(f);
  }
  return out;
}
// Baja o vacaciones aprobadas que cubren ese día: no se espera que fiche.
// También las que el dueño pone A MANO en el calendario (turno V o B): hasta el 1/01/2027 esas no contaban en ningún resumen.
function fichAusencia(e, fecha, turno){
  if(typeof empBajaEn === 'function' && empBajaEn(e, fecha)) return 'baja';
  const tr = turno !== undefined ? turno : (DB.turnos || []).find(x => x.employeeId === e.id && x.fecha === fecha);
  if(tr && tr.tipo === 'B') return 'baja';
  if(tr && tr.tipo === 'V') return 'vacaciones';
  if((DB.vacationRequests || []).some(r => r.employeeId === e.id && r.status === 'approved' && r.fromDate <= fecha && r.toDate >= fecha)) return 'vacaciones';
  return null;
}
function fichPrevisto(e, fecha, tr){
  const turno = tr !== undefined ? tr : (DB.turnos || []).find(x => x.employeeId === e.id && x.fecha === fecha);
  const trabaja = !!turno && !['D', 'V', 'B'].includes(turno.tipo);
  return {turno: trabaja ? turno : null, horas: trabaja ? turnoHours(turno) : 0};
}
/* Turno partido (25/12): dos tramos, dos fichajes. Antes todo se comparaba con la entrada de la mañana y con el día entero: el segundo fichaje salía siempre
   «Llegó tarde (+480 min)», si faltaba la noche solo decía «menos horas» y el arreglo que proponía iba de las 12:00 a las 24:00 seguidas (el descanso, pagado). */
function fichTramos(turno){
  if(!turno || !turno.entrada || !turno.salida) return [];
  const out = [{entrada: turno.entrada, salida: turno.salida}];
  if(turno.tipo === 'P' && turno.entrada2 && turno.salida2) out.push({entrada: turno.entrada2, salida: turno.salida2});
  return out;
}
function fichIntervalo(fecha, ent, sal){
  const a = new Date(`${fecha}T${ent}:00`); let b = new Date(`${fecha}T${sal}:00`);
  if(b <= a) b = new Date(b.getTime() + 24 * 3600000);
  return [a.getTime(), b.getTime()];
}
// Fin de un fichaje para comparar: si no hay salida, hasta ahora (con el tope de 16 h de un olvido).
function fichFin(f){ return f.salida ? new Date(f.salida).getTime() : Math.min(Date.now(), new Date(f.entrada).getTime() + FICH_ABIERTO_MAX_H * 3600000); }
function fichSolape(f, iv){ return f.entrada ? Math.min(fichFin(f), iv[1]) - Math.max(new Date(f.entrada).getTime(), iv[0]) : 0; }
function fichTramosSinCubrir(turno, fecha, delDia){
  return fichTramos(turno).filter(tr => { const iv = fichIntervalo(fecha, tr.entrada, tr.salida); return !delDia.some(f => fichSolape(f, iv) > 0); });
}
const FICH_TIPOS = {
  sinfichar: {g:3, c:'rojo', l:{es:'Sin fichar', ca:'Sense fitxar', en:'No clock-in'}},
  sinsalida: {g:3, c:'rojo', l:{es:'Sin salida', ca:'Sense sortida', en:'No clock-out'}},
  tarde: {g:2, c:'ambar', l:{es:'Llegó tarde', ca:'Va arribar tard', en:'Late'}},
  menos: {g:2, c:'ambar', l:{es:'Menos horas', ca:'Menys hores', en:'Fewer hours'}},
  extra: {g:1, c:'gris', l:{es:'Horas de más', ca:'Hores de més', en:'Extra hours'}},
  sinturno: {g:1, c:'gris', l:{es:'Sin turno', ca:'Sense torn', en:'No shift'}},
  corregido: {g:0, c:'gris', l:{es:'Corregido', ca:'Corregit', en:'Corrected'}}
};

/* Todo lo del mes, calculado de una vez y sin tocar nada:
   → {empleados:[{e, resumen:{…}}], incidencias:[{empId, nombre, fecha, tipo, detalle, fichajeId, previsto, abierta}]} */
/* `o` (1/01/2027, informes de personal): {dias: [...] otro periodo en vez del mes · emps: solo esos empleados}. El detalle de cada día va en `x.dias`: el informe
   impreso sale de AQUÍ y no de otra cuenta, así que nunca puede decir otra cosa que esta pantalla. */
function fichCalcular(anio, mes, todoElEquipo, o){
  o = o || {};
  const dias = o.dias || fichDiasDelMes(anio, mes), hoy = todayStr(), pref = fichMesClave(anio, mes);
  const enPeriodo = f => o.dias ? (f.fecha || '') >= (dias[0] || '9') && f.fecha <= dias[dias.length - 1] : (f.fecha || '').startsWith(pref);
  const porEmp = new Map(), turnoDe = new Map();
  (DB.fichajes || []).forEach(f => { if(f && enPeriodo(f)){ if(!porEmp.has(f.employeeId)) porEmp.set(f.employeeId, []); porEmp.get(f.employeeId).push(f); } });
  (DB.turnos || []).forEach(x => { if(x && x.fecha >= (dias[0] || '9') && x.fecha <= dias[dias.length - 1]){ const k = x.employeeId + '|' + x.fecha; if(!turnoDe.has(k)) turnoDe.set(k, x); } });
  const esp = typeof fichEspecialesCfg === 'function' ? fichEspecialesCfg(dias) : null;
  // `todoElEquipo`: las dos áreas (el fichero de la nómina y los avisos). El campo es `active`: se miraba `activo`, que no existe, y quien ya no trabaja
  // aquí seguía saliendo cada mes como «sin fichar». Si fichó ese mes SÍ sale (se le deben esas horas), sin faltas a partir de su último día.
  const ultimoFich = id => (porEmp.get(id) || []).reduce((m, f) => f.fecha > m ? f.fecha : m, '');
  const emps = o.emps || (todoElEquipo || typeof areaEmployees !== 'function' ? (DB.employees || []) : areaEmployees()).filter(e => e && (e.active !== false || ultimoFich(e.id)));
  const incidencias = [], empleados = [];
  emps.forEach(e => {
    const R = {diasFichados: 0, horas: 0, previstas: 0, extra: 0, sinTurno: 0, baja: 0, vacaciones: 0, sinfichar: 0, sinsalida: 0, tarde: 0, menos: 0, corregidos: 0, minTarde: 0, peorTarde: 0, entradas: 0, horasMenos: 0, noche: 0, domingo: 0, festivo: 0}, detalle = [];
    const fs = porEmp.get(e.id) || [];
    const hasta = e.active === false ? ultimoFich(e.id) : '9999';
    dias.forEach(fecha => {
      if(fecha > hasta) return;
      const tr = turnoDe.get(e.id + '|' + fecha) || null, ausencia = fichAusencia(e, fecha, tr), prev = fichPrevisto(e, fecha, tr);
      const delDia = fs.filter(f => f.fecha === fecha).sort((a, b) => String(a.entrada || '').localeCompare(String(b.entrada || '')));
      const D = {fecha, ausencia, turno: prev.turno, previstas: ausencia ? 0 : prev.horas, fichajes: delDia, horas: 0, dif: null, tarde: 0, noche: 0, domingo: 0, festivo: 0, tipos: []};
      if(delDia.length || ausencia || prev.turno) detalle.push(D);
      if(ausencia === 'baja') R.baja++; else if(ausencia === 'vacaciones') R.vacaciones++;
      const inc = (tipo, detalle, f) => {
        incidencias.push({empId: e.id, nombre: e.name, fecha, tipo, detalle, fichajeId: f ? f.id : null, previsto: prev.turno ? turnoHorarioLabel(prev.turno) : '', abierta: FICH_TIPOS[tipo].g >= 2});
        D.tipos.push(tipo);
        if(['sinfichar', 'sinsalida', 'tarde', 'menos'].includes(tipo)) R[tipo]++;   // «extra» es una suma de HORAS, no un contador
      };
      if(prev.horas > 0 && !ausencia) R.previstas += prev.horas;
      if(!delDia.length){
        if(prev.horas > 0 && !ausencia && fecha < hoy) inc('sinfichar', gl({es:'Turno ' + turnoHorarioLabel(prev.turno) + ' y ningún fichaje', ca:'Torn ' + turnoHorarioLabel(prev.turno) + ' i cap fitxatge', en:'Shift ' + turnoHorarioLabel(prev.turno) + ' and no clock-in'}), null);
        return;
      }
      let horasDia = 0;
      delDia.forEach(f => {
        const cerrado = !!f.salida, viejo = !cerrado && (fecha < hoy || fichajeHoras(f) === 0 && (Date.now() - new Date(f.entrada)) > FICH_ABIERTO_MAX_H * 3600000);
        if(!cerrado && viejo){ inc('sinsalida', gl({es:'Entró a las ' + fichHoraTxt(f.entrada) + ' y no hay salida', ca:'Va entrar a les ' + fichHoraTxt(f.entrada) + ' i no hi ha sortida', en:'Clocked in at ' + fichHoraTxt(f.entrada) + ', no clock-out'}), f); return; }
        if(!cerrado) return;   // hoy y en curso: aún no es incidencia
        const h = fichajeHoras(f); horasDia += h;
        if(esp){ const x = fichHorasEspeciales(f, esp); ['noche', 'domingo', 'festivo'].forEach(k => { D[k] += x[k]; R[k] += x[k]; }); }
        if(f.manual || f.editado){ R.corregidos++; D.tipos.push('corregido'); incidencias.push({empId: e.id, nombre: e.name, fecha, tipo: 'corregido', detalle: (f.manual ? gl({es:'Añadido a mano', ca:'Afegit a mà', en:'Added by hand'}) : gl({es:'Corregido', ca:'Corregit', en:'Corrected'})) + (f.motivo ? ' · ' + fichMotivoTxt(f.motivo) : '') + (f.motivoNota ? ' · ' + f.motivoNota : ''), fichajeId: f.id, previsto: prev.turno ? turnoHorarioLabel(prev.turno) : '', abierta: false}); }
        if(prev.turno && f.entrada && prev.turno.entrada){
          const en = new Date(f.entrada), enMin = en.getHours() * 60 + en.getMinutes();
          const minDe = h => { const [ph, pm] = h.split(':').map(Number); return ph * 60 + pm; };
          // El tramo al que corresponde esta entrada: el de hora de inicio más cercana.
          const tramo = fichTramos(prev.turno).sort((a, b) => Math.abs(enMin - minDe(a.entrada)) - Math.abs(enMin - minDe(b.entrada)))[0] || prev.turno;
          const retraso = enMin - minDe(tramo.entrada);
          R.entradas++;
          if(retraso > FICH_TARDE_MIN && retraso < 12 * 60 && !f.manual && !f.editado){ D.tarde += retraso; R.minTarde += retraso; R.peorTarde = Math.max(R.peorTarde, retraso); inc('tarde', gl({es:`Entró a las ${fichHoraTxt(f.entrada)} (+${retraso} min)`, ca:`Va entrar a les ${fichHoraTxt(f.entrada)} (+${retraso} min)`, en:`Clocked in at ${fichHoraTxt(f.entrada)} (+${retraso} min)`}), f); }
        }
      });
      if(horasDia > 0) R.diasFichados++;
      R.horas += horasDia; D.horas = horasDia;
      if(!prev.turno){ if(horasDia > 0){ R.sinTurno += horasDia; inc('sinturno', gl({es:`Trabajó ${fmtDuracion(horasDia)} sin turno planificado`, ca:`Va treballar ${fmtDuracion(horasDia)} sense torn planificat`, en:`Worked ${fmtDuracion(horasDia)} with no planned shift`}), delDia[0]); } }
      else if(fecha < hoy && !ausencia && fichTramosSinCubrir(prev.turno, fecha, delDia).length){
        fichTramosSinCubrir(prev.turno, fecha, delDia).forEach(tr => inc('sinfichar', gl({es:`Turno partido: falta el tramo ${tr.entrada}-${tr.salida}`, ca:`Torn partit: falta el tram ${tr.entrada}-${tr.salida}`, en:`Split shift: ${tr.entrada}-${tr.salida} is missing`})));
      }
      else if(horasDia > 0 && !delDia.some(f => !f.salida)){
        const dif = horasDia - prev.horas; D.dif = dif;
        if(dif > FICH_UMBRAL_H){ R.extra += dif; inc('extra', gl({es:`+${fmtDuracion(dif)} sobre el turno (${fmtDuracion(prev.horas)})`, ca:`+${fmtDuracion(dif)} sobre el torn (${fmtDuracion(prev.horas)})`, en:`+${fmtDuracion(dif)} over the shift (${fmtDuracion(prev.horas)})`}), delDia[0]); }
        else if(dif < -FICH_UMBRAL_H){ R.horasMenos += -dif; inc('menos', gl({es:`−${fmtDuracion(-dif)} sobre el turno (${fmtDuracion(prev.horas)})`, ca:`−${fmtDuracion(-dif)} sobre el torn (${fmtDuracion(prev.horas)})`, en:`−${fmtDuracion(-dif)} under the shift (${fmtDuracion(prev.horas)})`}), delDia[0]); }
      }
    });
    empleados.push({e, resumen: R, dias: detalle});
  });
  const orden = (a, b) => (FICH_TIPOS[b.tipo].g - FICH_TIPOS[a.tipo].g) || a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre);
  incidencias.sort(orden);
  return {empleados, incidencias};
}
function fichContarAbiertas(anio, mes){
  try{ return fichCalcular(anio, mes).incidencias.filter(i => i.abierta).length + fichSolicitudesPendientes().length; }catch(e){ return 0; }
}

/* ───────── La pestaña ───────── */
function fichPeriodo(anio, mes){ fichAnio = anio; fichMesN = mes == null ? fichMesN : mes; renderHorariosFichajes(); }
function fichSetEmp(v){ fichEmp = v; renderHorariosFichajes(); }
function fichSetSolo(v){ fichSoloInc = !!v; renderHorariosFichajes(); }
function renderHorariosFichajes(){
  const box = document.getElementById('horarios-tab-content');
  if(!box) return;
  if(!isOwnerSession()){
    box.innerHTML = `<div class="empty"><i class="ti ti-lock"></i>${escapeHtml(gl({es:'Los fichajes y sus incidencias los gestiona el propietario.', ca:'Els fitxatges i les seves incidències els gestiona el propietari.', en:'Clock-ins and their incidents are managed by the owner.'}))}</div>`;
    return;
  }
  const C = fichCalcular(fichAnio, fichMesN);
  const lista = C.incidencias.filter(i => (!fichEmp || String(i.empId) === String(fichEmp)) && (!fichSoloInc || i.tipo !== 'corregido' || false) && (!fichSoloInc || FICH_TIPOS[i.tipo].g >= 1 || i.tipo === 'corregido'));
  const abiertas = C.incidencias.filter(i => i.abierta).length;
  const datos = {};
  for(let m = 0; m < 12; m++){ const n = (DB.fichajes || []).filter(f => (f.fecha || '').startsWith(fichMesClave(fichAnio, m))).length; if(n) datos[fichMesClave(fichAnio, m)] = n; }
  const chip = (k, txt) => `<button type="button" class="btn btn-sm btn-fino${(k === 'inc') === fichSoloInc ? ' is-on' : ''}" aria-pressed="${(k === 'inc') === fichSoloInc}" onclick="fichSetSolo(${k === 'inc'})">${escapeHtml(txt)}</button>`;
  const sel = `<select id="fich-emp" aria-label="${escapeHtml(gl({es:'Empleado', ca:'Empleat', en:'Employee'}))}" onchange="fichSetEmp(this.value)"><option value="">${escapeHtml(gl({es:'Todo el equipo', ca:'Tot l\'equip', en:'Whole team'}))}</option>${C.empleados.map(x => `<option value="${x.e.id}"${String(x.e.id) === String(fichEmp) ? ' selected' : ''}>${escapeHtml(x.e.name)}</option>`).join('')}</select>`;
  const tot = C.empleados.reduce((a, x) => ({h: a.h + x.resumen.horas, p: a.p + x.resumen.previstas}), {h: 0, p: 0});
  box.innerHTML = `
    <div class="fj-barra">
      ${ggPeriodoHtml({anio: fichAnio, mes: fichMesN, cb: 'fichPeriodo', datos, anual: false})}
      ${sel}
      <span class="fj-chips">${chip('inc', gl({es:'Incidencias', ca:'Incidències', en:'Incidents'}))}${chip('todo', gl({es:'Todo', ca:'Tot', en:'All'}))}</span>
      <button type="button" class="btn btn-fino is-on fj-desc" onclick="fichDescargar('xlsx')"><i class="ti ti-download"></i> ${escapeHtml(gl({es:'Descargar para la nómina', ca:'Descarregar per a la nòmina', en:'Download for payroll'}))}</button>
      <button type="button" class="btn btn-fino" onclick="fichDescargar('csv')" aria-label="CSV">CSV</button>
      <button type="button" class="btn btn-fino" onclick="openInformesEquipo()"><i class="ti ti-report"></i> ${escapeHtml(gl({es:'Informes', ca:'Informes', en:'Reports'}))}</button>
      <button type="button" class="btn btn-fino" onclick="openPlusesConfig()"><i class="ti ti-adjustments"></i> ${escapeHtml(gl({es:'Pluses y festivos', ca:'Plusos i festius', en:'Bonuses and holidays'}))}</button>
    </div>
    <div class="st-resumen fj-cifras">
      <div class="st-cel"><span class="st-cel-et">${escapeHtml(gl({es:'Horas fichadas', ca:'Hores fitxades', en:'Hours clocked'}))}</span><b>${fmtDuracion(tot.h)}</b></div>
      <div class="st-cel"><span class="st-cel-et">${escapeHtml(gl({es:'Horas previstas', ca:'Hores previstes', en:'Planned hours'}))}</span><b>${fmtDuracion(tot.p)}</b></div>
      <div class="st-cel${abiertas ? ' is-bajo' : ''}"><span class="st-cel-et">${escapeHtml(gl({es:'Por resolver', ca:'Per resoldre', en:'To resolve'}))}</span><b>${abiertas}</b></div>
    </div>
    ${fichSolicitudesHtml()}
    ${abiertas ? `<p class="fj-nota"><i class="ti ti-info-circle"></i> ${escapeHtml(gl({es:'«Sin fichar» y «Sin salida» no cuentan horas hasta que las corrijas: la nómina saldría corta.', ca:'«Sense fitxar» i «Sense sortida» no compten hores fins que les corregeixis: la nòmina sortiria curta.', en:'"No clock-in" and "No clock-out" count no hours until you fix them: payroll would come out short.'}))}</p>` : ''}
    <section class="es-card fj-card">
      <h3 class="es-tit">${escapeHtml(gl({es:'Incidencias del mes', ca:'Incidències del mes', en:'Incidents this month'}))} <span class="fj-n">${lista.length}</span></h3>
      <div class="fj-lista" id="fich-lista">${lista.length ? lista.map(fichFilaHtml).join('') : `<div class="empty"><i class="ti ti-circle-check"></i>${escapeHtml(gl({es:'Sin incidencias este mes. Todo cuadra con los turnos.', ca:'Sense incidències aquest mes. Tot quadra amb els torns.', en:'No incidents this month. Everything matches the shifts.'}))}</div>`}</div>
    </section>
    <section class="es-card fj-card">
      <h3 class="es-tit">${escapeHtml(gl({es:'Resumen por empleado', ca:'Resum per empleat', en:'Summary by employee'}))}</h3>
      <div class="fj-resumen">${C.empleados.filter(x => !fichEmp || String(x.e.id) === String(fichEmp)).map(fichResumenHtml).join('') || `<div class="empty">${escapeHtml(gl({es:'No hay empleados en esta área.', ca:'No hi ha empleats en aquesta àrea.', en:'No employees in this area.'}))}</div>`}</div>
    </section>`;
}
function fichFilaHtml(i){
  const tp = FICH_TIPOS[i.tipo];
  const quien = i.fichajeId ? `fichAbrirEditor(${i.empId},'${i.fecha}',${i.fichajeId})` : `fichAbrirEditor(${i.empId},'${i.fecha}',null)`;
  const btn = i.tipo === 'sinfichar'
    ? `<button type="button" class="btn btn-sm btn-fino is-on" onclick="${quien}"><i class="ti ti-plus"></i> ${escapeHtml(gl({es:'Añadir fichaje', ca:'Afegir fitxatge', en:'Add clock-in'}))}</button>`
    : `<button type="button" class="btn btn-sm btn-fino${i.abierta ? ' is-on' : ''}" onclick="${quien}"><i class="ti ti-pencil"></i> ${escapeHtml(gl({es:'Corregir', ca:'Corregir', en:'Fix'}))}</button>`;
  return `<div class="gg-fila fj-fila fj-${tp.c}" data-tipo="${i.tipo}">
    <div class="gg-fila-nombre fj-quien"><b>${escapeHtml(i.nombre)}</b><span class="fj-fecha">${escapeHtml(fichFechaLegible(i.fecha))}</span></div>
    <span class="fj-chip fj-chip-${tp.c}">${escapeHtml(gl(tp.l))}</span>
    <div class="gg-fila-extra fj-detalle">${escapeHtml(i.detalle)}</div>
    ${btn}
  </div>`;
}

/* ───────── FIRMA MENSUAL (18/12) ─────────
   Cuando acaba el mes el empleado CONFIRMA sus horas («Confirmar mis horas de noviembre»): queda guardado qué horas confirmó y cuándo
   (`DB.fichajeFirmas`). Si después alguien corrige un fichaje y las horas cambian, el propietario lo ve como «cambió tras la firma».
   Así la nómina se apoya en un acuerdo, no en el recuerdo de cada uno. Solo firma el propio empleado, y solo meses ya terminados. */
function fichMesClaveDe(anio, mes0){ return anio + '-' + String(mes0 + 1).padStart(2, '0'); }
function fichHorasDelMes(empId, mesClave){
  return fichNum((DB.fichajes || []).filter(f => f && f.employeeId === empId && (f.fecha || '').startsWith(mesClave)).reduce((s, f) => s + fichajeHoras(f), 0));
}
function fichFirmaDe(empId, mesClave){
  return (DB.fichajeFirmas || []).filter(f => f && f.employeeId === empId && f.mes === mesClave).sort((a, b) => String(b.ts).localeCompare(String(a.ts)))[0] || null;
}
function fichFirmaEstado(empId, mesClave){
  const f = fichFirmaDe(empId, mesClave);
  if(!f) return {estado: 'pendiente', firma: null};
  return {estado: Math.abs(f.horas - fichHorasDelMes(empId, mesClave)) > 0.01 ? 'cambiada' : 'firmada', firma: f};
}
function fichMesAnteriorClave(){ const d = new Date(); return fichMesClaveDe(d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(), (d.getMonth() + 11) % 12); }
function fichMesNombre(mesClave){ const [a, m] = mesClave.split('-').map(Number); return new Date(a, m - 1, 1).toLocaleDateString(localeActual(), {month: 'long', year: 'numeric'}); }
function fichFirmar(empId, mesClave){
  if(typeof loggedInEmployeeId !== 'function' || loggedInEmployeeId() !== empId){ showToast(gl({es:'Solo el propio empleado confirma sus horas.', ca:'Només el mateix empleat confirma les seves hores.', en:'Only the employee confirms their own hours.'})); return; }
  if(mesClave >= fichMesClaveDe(new Date().getFullYear(), new Date().getMonth())){ showToast(gl({es:'El mes aún no ha terminado.', ca:'El mes encara no ha acabat.', en:'The month has not ended yet.'})); return; }
  if(typeof geIsDateClosed === 'function' && geIsDateClosed(mesClave + '-01')){ showToast(t('hr.te.monthClosedError')); return; }
  if(!DB.fichajeFirmas) DB.fichajeFirmas = [];
  const e = (DB.employees || []).find(x => x.id === empId);
  DB.fichajeFirmas.push({id: genId(), employeeId: empId, empleadoNombre: e ? e.name : '', mes: mesClave, horas: fichHorasDelMes(empId, mesClave), ts: new Date().toISOString()});
  saveDB();
  showToast(gl({es:'Horas confirmadas. ¡Gracias!', ca:'Hores confirmades. Gràcies!', en:'Hours confirmed. Thank you!'}));
  if(typeof renderDistDetail === 'function' && document.getElementById('distribucion-content')) renderDistDetail();
}
// Lo que ve el empleado en «Mi puesto»: el mes anterior, con su botón si falta confirmarlo.
function fichFirmaTarjetaHtml(emp){
  const mes = fichMesAnteriorClave(), r = fichFirmaEstado(emp.id, mes), h = fichHorasDelMes(emp.id, mes);
  if(h <= 0 && !r.firma) return '';
  const nombre = fichMesNombre(mes);
  if(r.estado === 'firmada') return `<p class="pr-ayuda"><i class="ti ti-circle-check" aria-hidden="true"></i> ${escapeHtml(gl({es:'Confirmaste tus horas de ' + nombre + ': ' + fmtDuracion(r.firma.horas), ca:'Vas confirmar les teves hores de ' + nombre + ': ' + fmtDuracion(r.firma.horas), en:'You confirmed your hours for ' + nombre + ': ' + fmtDuracion(r.firma.horas)}))}</p>`;
  return `<div class="fj-firma"><span>${escapeHtml(gl({es:(r.estado === 'cambiada' ? 'Tus horas de ' + nombre + ' han cambiado desde que las confirmaste: ' : 'Tus horas de ' + nombre + ': ') + fmtDuracion(h), ca:(r.estado === 'cambiada' ? 'Les teves hores de ' + nombre + ' han canviat des que les vas confirmar: ' : 'Les teves hores de ' + nombre + ': ') + fmtDuracion(h), en:(r.estado === 'cambiada' ? 'Your hours for ' + nombre + ' changed since you confirmed them: ' : 'Your hours for ' + nombre + ': ') + fmtDuracion(h)}))}</span>
    <button type="button" class="btn btn-fino is-on btn-toque" onclick="fichFirmar(${emp.id}, '${mes}')"><i class="ti ti-signature"></i> ${escapeHtml(gl({es:'Confirmar mis horas', ca:'Confirmar les meves hores', en:'Confirm my hours'}))}</button></div>`;
}
// Lo que ve el propietario en la pestaña Fichajes, por empleado y para el mes que mira.
function fichFirmaChipHtml(empId, mesClave){
  const finMes = mesClave < fichMesClaveDe(new Date().getFullYear(), new Date().getMonth());
  if(!finMes) return '';
  const r = fichFirmaEstado(empId, mesClave);
  const txt = r.estado === 'firmada' ? gl({es:'Firmado ' + new Date(r.firma.ts).toLocaleDateString(localeActual(), {day:'numeric', month:'short'}), ca:'Signat ' + new Date(r.firma.ts).toLocaleDateString(localeActual(), {day:'numeric', month:'short'}), en:'Signed ' + new Date(r.firma.ts).toLocaleDateString(localeActual(), {day:'numeric', month:'short'})})
    : r.estado === 'cambiada' ? gl({es:'Cambió tras la firma', ca:'Va canviar després de la signatura', en:'Changed after signing'}) : gl({es:'Sin firmar', ca:'Sense signar', en:'Not signed'});
  return `<span class="fj-chip-firma ${r.estado}">${r.estado === 'firmada' ? '<i class="ti ti-circle-check"></i> ' : r.estado === 'cambiada' ? '<i class="ti ti-alert-triangle"></i> ' : ''}${escapeHtml(txt)}</span>`;
}

function fichResumenHtml(x){
  const R = x.resumen, dif = R.horas - R.previstas;
  const l = (es, ca, en, v) => `<div><span>${escapeHtml(gl({es, ca, en}))}</span><b>${v}</b></div>`;
  return `<div class="fj-emp" data-emp="${x.e.id}">
    <h4>${escapeHtml(x.e.name)} ${fichFirmaChipHtml(x.e.id, fichMesClave(fichAnio, fichMesN))}</h4>
    <div class="fj-emp-g">
      ${l('Días fichados', 'Dies fitxats', 'Days clocked', R.diasFichados)}
      ${l('Horas fichadas', 'Hores fitxades', 'Hours clocked', fmtDuracion(R.horas))}
      ${l('Horas previstas', 'Hores previstes', 'Planned hours', fmtDuracion(R.previstas))}
      ${l('Diferencia', 'Diferència', 'Difference', `<span class="${dif < -FICH_UMBRAL_H ? 'fj-neg' : ''}">${dif >= 0 ? '+' : '−'}${fmtDuracion(Math.abs(dif))}</span>`)}
      ${l('Horas de más', 'Hores de més', 'Extra hours', fmtDuracion(R.extra))}
      ${l('Sin fichar / sin salida', 'Sense fitxar / sense sortida', 'No in / no out', `${R.sinfichar} / ${R.sinsalida}`)}
      ${l('Llegadas tarde', 'Arribades tard', 'Late arrivals', R.tarde)}
      ${l('Baja / vacaciones (días)', 'Baixa / vacances (dies)', 'Sick / holiday (days)', `${R.baja} / ${R.vacaciones}`)}
    </div>
  </div>`;
}

/* ───────── Añadir o corregir (con motivo y rastro) ───────── */
let fichEditCtx = null;
function fichAbrirEditor(empId, fecha, fichajeId){
  if(!isOwnerSession()){ showToast(gl({es:'Solo el propietario puede corregir fichajes.', ca:'Només el propietari pot corregir fitxatges.', en:'Only the owner can fix clock-ins.'})); return; }
  const e = DB.employees.find(x => x.id === empId); if(!e) return;
  const f = fichajeId != null ? (DB.fichajes || []).find(x => x.id === fichajeId) : null;
  const prev = fichPrevisto(e, fecha);
  fichEditCtx = {empId, fecha, fichajeId};
  // Al añadir se proponen los tramos del turno que faltan: con turno partido, dos (el descanso de en medio no se trabaja ni se paga).
  const faltan = f ? [] : fichTramosSinCubrir(prev.turno, fecha, (DB.fichajes || []).filter(x => x.employeeId === empId && x.fecha === fecha));
  const prop = faltan[0] || null, prop2 = faltan[1] || null;
  const ent = f ? fichHoraTxt(f.entrada) : (prop ? prop.entrada : '');
  const sal = f ? fichHoraTxt(f.salida) : (prop ? prop.salida : '');
  const motivoIni = f ? (!f.salida ? 'olvido-salida' : 'otro') : 'olvido-ambos';
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-${f ? 'edit' : 'clock-plus'}"></i> ${escapeHtml(gl(f ? {es:'Corregir fichaje', ca:'Corregir fitxatge', en:'Fix clock-in'} : {es:'Añadir fichaje', ca:'Afegir fitxatge', en:'Add clock-in'}))}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p class="fj-sub"><b>${escapeHtml(e.name)}</b> · ${escapeHtml(fichFechaLegible(fecha))}${prev.turno ? ` · ${escapeHtml(gl({es:'turno', ca:'torn', en:'shift'}))} ${escapeHtml(turnoHorarioLabel(prev.turno))}` : ` · ${escapeHtml(gl({es:'sin turno planificado', ca:'sense torn planificat', en:'no planned shift'}))}`}</p>
    <div class="field-row">
      <div class="field"><label for="fich-ent">${escapeHtml(gl({es:'Entrada', ca:'Entrada', en:'Clock-in'}))}</label><input type="time" id="fich-ent" value="${ent}"></div>
      <div class="field"><label for="fich-sal">${escapeHtml(gl({es:'Salida', ca:'Sortida', en:'Clock-out'}))}</label><input type="time" id="fich-sal" value="${sal}"></div>
    </div>
    ${prop2 ? `<div class="field-row">
      <div class="field"><label for="fich-ent2">${escapeHtml(gl({es:'Entrada (segundo tramo)', ca:'Entrada (segon tram)', en:'Clock-in (second part)'}))}</label><input type="time" id="fich-ent2" value="${prop2.entrada}"></div>
      <div class="field"><label for="fich-sal2">${escapeHtml(gl({es:'Salida (segundo tramo)', ca:'Sortida (segon tram)', en:'Clock-out (second part)'}))}</label><input type="time" id="fich-sal2" value="${prop2.salida}"></div>
    </div>` : ''}
    <div class="field">
      <label for="fich-motivo">${escapeHtml(gl({es:'Motivo (queda registrado)', ca:'Motiu (queda registrat)', en:'Reason (recorded)'}))}</label>
      <select id="fich-motivo">${FICH_MOTIVOS.map(m => `<option value="${m.k}"${m.k === motivoIni ? ' selected' : ''}>${escapeHtml(gl(m.l))}</option>`).join('')}</select>
    </div>
    <div class="field"><label for="fich-nota">${escapeHtml(gl({es:'Nota (obligatoria si eliges «Otro»)', ca:'Nota (obligatòria si tries «Altre»)', en:'Note (required for «Other»)'}))}</label><input type="text" id="fich-nota" maxlength="140" autocomplete="off"></div>
    ${f && f.original ? `<p class="fj-sub">${escapeHtml(gl({es:'Fichado originalmente:', ca:'Fitxat originalment:', en:'Originally clocked:'}))} ${fichHoraTxt(f.original.entrada) || '—'} – ${fichHoraTxt(f.original.salida) || '—'}</p>` : ''}
    <p class="fj-sub fj-aviso"><i class="ti ti-shield-check"></i> ${escapeHtml(gl({es:'Se guarda quién lo cambió, cuándo, la hora de antes y la de después.', ca:'Es guarda qui ho ha canviat, quan, l\'hora d\'abans i la de després.', en:'We keep who changed it, when, and the time before and after.'}))}</p>
    <div class="modal-footer">
      <button class="btn btn-fino" onclick="closeModal()">${escapeHtml(t('common.cancel'))}</button>
      <button class="btn btn-fino is-on" onclick="fichGuardar()"><i class="ti ti-device-floppy"></i> ${escapeHtml(t('common.save'))}</button>
    </div>`);
}
// Núcleo común (el dueño corrige / aprueba la petición de un empleado): crea el fichaje o corrige el que ya hay ese día, con rastro.
// Devuelve {ok, motivoError} y NO guarda ni repinta: lo hace quien llama.
function fichAplicar(empId, fecha, ev, sv, motivo, nota, fichajeId){
  if(!ev || !sv) return {ok:false, error: t('msg.indicateBothTimes')};
  // Un mes cerrado y enviado al gestor ya se usó para las nóminas: no se toca sin reabrirlo antes en Tesorería.
  if(typeof geIsDateClosed === 'function' && geIsDateClosed(fecha)) return {ok:false, error: t('hr.te.monthClosedError')};
  if(motivo === 'otro' && !nota) return {ok:false, error: gl({es:'Escribe una nota: con «Otro» el motivo es obligatorio.', ca:'Escriu una nota: amb «Altre» el motiu és obligatori.', en:'Write a note: «Other» needs an explanation.'})};
  const entrada = new Date(`${fecha}T${ev}:00`);
  let salida = new Date(`${fecha}T${sv}:00`);
  if(salida <= entrada) salida = new Date(salida.getTime() + 24 * 3600000);   // turno de noche: sale al día siguiente (igual que al fichar)
  if((salida - entrada) / 3600000 > 20) return {ok:false, error: gl({es:'Más de 20 horas seguidas: revisa las horas.', ca:'Més de 20 hores seguides: revisa les hores.', en:'More than 20 hours: check the times.'})};
  // Dos fichajes que se pisan pagarían dos veces las mismas horas.
  const pisa = (DB.fichajes || []).find(x => x.employeeId === empId && x.id !== fichajeId && x.entrada && fichSolape(x, [entrada.getTime(), salida.getTime()]) > 60000);
  if(pisa) return {ok:false, error: gl({es:'Se pisa con otro fichaje: ', ca:'Es trepitja amb un altre fitxatge: ', en:'It overlaps another clock-in: '}) + fichHoraTxt(pisa.entrada) + '–' + (fichHoraTxt(pisa.salida) || '…') + '. ' + gl({es:'Corrige ese primero.', ca:'Corregeix aquest primer.', en:'Fix that one first.'})};
  const por = (typeof loggedInEmployeeId === 'function' && loggedInEmployeeId() != null) ? loggedInEmployeeId() : 'owner';
  const ahora = new Date().toISOString();
  let f = fichajeId != null ? (DB.fichajes || []).find(x => x.id === fichajeId) : null;
  if(f){
    if(!f.original) f.original = {entrada: f.entrada || null, salida: f.salida || null};
    (f.historial = f.historial || []).push({ts: ahora, por, antes: {entrada: f.entrada || null, salida: f.salida || null}, despues: {entrada: entrada.toISOString(), salida: salida.toISOString()}, motivo, nota});
    f.entrada = entrada.toISOString(); f.salida = salida.toISOString();
  } else {
    if(!DB.fichajes) DB.fichajes = [];
    const e = DB.employees.find(x => x.id === empId);
    f = {id: genId(), employeeId: empId, fecha, entrada: entrada.toISOString(), salida: salida.toISOString(), manual: true, original: null,
         empleadoNombre: e ? e.name : '', historial: [{ts: ahora, por, antes: null, despues: {entrada: entrada.toISOString(), salida: salida.toISOString()}, motivo, nota}]};
    DB.fichajes.push(f);
  }
  f.editado = ahora; f.editadoPor = por; f.motivo = motivo; f.motivoNota = nota || '';
  return {ok:true, f};
}
function fichGuardar(){
  const c = fichEditCtx; if(!c || !isOwnerSession()) return;
  const v = id => { const el = document.getElementById(id); return el ? el.value : ''; };
  const motivo = v('fich-motivo'), nota = v('fich-nota').trim(), e2 = v('fich-ent2'), s2 = v('fich-sal2');
  if(!!e2 !== !!s2){ showToast(t('msg.indicateBothTimes')); return; }
  const r = fichAplicar(c.empId, c.fecha, v('fich-ent'), v('fich-sal'), motivo, nota, c.fichajeId);
  if(!r.ok){ showToast(r.error); return; }
  if(e2 && s2){
    const r2 = fichAplicar(c.empId, c.fecha, e2, s2, motivo, nota, null);
    if(!r2.ok){ if(c.fichajeId == null) DB.fichajes = DB.fichajes.filter(x => x !== r.f); showToast(r2.error); return; }   // o los dos tramos o ninguno
  }
  saveDB();
  closeModal();
  showToast(gl({es:'Fichaje guardado y registrado', ca:'Fitxatge desat i registrat', en:'Clock-in saved and recorded'}));
  fichEditCtx = null;
  renderHorarios();
}

/* ───────── «Olvidé fichar»: la petición del empleado (lo que hacen Factorial, Sesame…) ─────────
   El empleado no toca su registro: pide el cambio con la fecha, las horas y el porqué, y el propietario lo aprueba o lo rechaza.
   Aprobada, se convierte en un fichaje (o corrige el de ese día) con motivo «Lo pidió el empleado» y rastro; rechazada, queda anotada. */
function fichSolicitudesPendientes(){ return (DB.fichajeSolicitudes || []).filter(r => r.status === 'pending'); }
// El olvido que el empleado tiene sin contar: un fichaje de los últimos 7 días que se quedó sin salida y para el que aún no ha pedido nada.
function fichOlvidoDe(empId){
  const lim = addDaysStr(todayStr(), -7);
  return (DB.fichajes || []).filter(f => f.employeeId === empId && f.fecha >= lim && fichajeOlvidado(f) && !(DB.fichajeSolicitudes || []).some(r => r.employeeId === empId && r.fecha === f.fecha && r.status === 'pending'))
    .sort((a, b) => b.fecha.localeCompare(a.fecha))[0] || null;
}
function fichOlvidoHtml(empId){
  const f = fichOlvidoDe(empId); if(!f) return '';
  const dia = fichFechaLegible(f.fecha), h = fichHoraTxt(f.entrada);
  return `<div class="pr-aviso fj-olvido"><i class="ti ti-clock-exclamation"></i><div class="pr-aviso-txt">${escapeHtml(gl({es:`El ${dia} entraste a las ${h} y no fichaste la salida: esas horas no cuentan hasta que lo digas.`, ca:`El ${dia} vas entrar a les ${h} i no vas fitxar la sortida: aquestes hores no compten fins que ho diguis.`, en:`On ${dia} you clocked in at ${h} and never clocked out: those hours do not count until you report it.`}))}</div>
    <div class="pr-aviso-bt"><button type="button" class="btn btn-sm btn-fino is-on" onclick="fichSolicitar(${empId},'${f.fecha}','${h}')">${escapeHtml(gl({es:'Decir a qué hora salí', ca:'Dir a quina hora vaig sortir', en:'Say when I left'}))}</button></div></div>`;
}
function fichSolicitar(empId, fechaIni, entIni){
  const e = DB.employees.find(x => x.id === empId); if(!e) return;
  const hoy = todayStr(), min = addDaysStr(hoy, -31);
  const mias = (DB.fichajeSolicitudes || []).filter(r => r.employeeId === empId).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 4);
  const est = r => r.status === 'pending' ? gl({es:'pendiente', ca:'pendent', en:'pending'}) : r.status === 'approved' ? gl({es:'aprobada', ca:'aprovada', en:'approved'}) : gl({es:'rechazada', ca:'rebutjada', en:'rejected'});
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-clock-edit"></i> ${escapeHtml(gl({es:'Me olvidé de fichar', ca:'M\'he oblidat de fitxar', en:'I forgot to clock'}))}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p class="fj-sub">${escapeHtml(gl({es:'Indica cuándo trabajaste de verdad. El propietario lo revisa antes de que cuente.', ca:'Indica quan has treballat de veritat. El propietari ho revisa abans que compti.', en:'Say when you really worked. The owner reviews it before it counts.'}))}</p>
    <div class="field"><label for="fsol-fecha">${escapeHtml(gl({es:'Día', ca:'Dia', en:'Day'}))}</label><input type="date" id="fsol-fecha" value="${escapeHtml(fechaIni || hoy)}" min="${min}" max="${hoy}"></div>
    <div class="field-row">
      <div class="field"><label for="fsol-ent">${escapeHtml(gl({es:'Entrada', ca:'Entrada', en:'Clock-in'}))}</label><input type="time" id="fsol-ent" value="${escapeHtml(entIni || '')}"></div>
      <div class="field"><label for="fsol-sal">${escapeHtml(gl({es:'Salida', ca:'Sortida', en:'Clock-out'}))}</label><input type="time" id="fsol-sal"></div>
    </div>
    <div class="field"><label for="fsol-nota">${escapeHtml(gl({es:'¿Qué pasó?', ca:'Què ha passat?', en:'What happened?'}))}</label><input type="text" id="fsol-nota" maxlength="140" autocomplete="off" placeholder="${escapeHtml(gl({es:'Ej.: la tablet no cargaba', ca:'Ex.: la tauleta no carregava', en:'E.g. the tablet would not load'}))}"></div>
    ${mias.length ? `<p class="fj-sub">${mias.map(r => `${escapeHtml(r.fecha)} ${escapeHtml(r.entrada)}–${escapeHtml(r.salida)}: <b>${escapeHtml(est(r))}</b>`).join(' · ')}</p>` : ''}
    <div class="modal-footer">
      <button class="btn btn-fino" onclick="closeModal()">${escapeHtml(t('common.cancel'))}</button>
      <button class="btn btn-fino is-on" onclick="fichEnviarSolicitud(${empId})"><i class="ti ti-send"></i> ${escapeHtml(gl({es:'Enviar', ca:'Enviar', en:'Send'}))}</button>
    </div>`);
}
function fichEnviarSolicitud(empId){
  const fecha = document.getElementById('fsol-fecha').value, ent = document.getElementById('fsol-ent').value, sal = document.getElementById('fsol-sal').value, nota = document.getElementById('fsol-nota').value.trim();
  const hoy = todayStr();
  if(!fecha || fecha > hoy || fecha < addDaysStr(hoy, -31)){ showToast(gl({es:'Elige un día de los últimos 31 (no futuro).', ca:'Tria un dia dels últims 31 (no futur).', en:'Pick a day in the last 31 (not future).'})); return; }
  if(!ent || !sal){ showToast(t('msg.indicateBothTimes')); return; }
  if(!nota){ showToast(gl({es:'Cuenta brevemente qué pasó.', ca:'Explica breument què ha passat.', en:'Briefly say what happened.'})); return; }
  if((DB.fichajeSolicitudes || []).some(r => r.employeeId === empId && r.fecha === fecha && r.status === 'pending')){ showToast(gl({es:'Ya tienes una petición pendiente para ese día.', ca:'Ja tens una petició pendent per a aquest dia.', en:'You already have a pending request for that day.'})); return; }
  if(!DB.fichajeSolicitudes) DB.fichajeSolicitudes = [];
  DB.fichajeSolicitudes.push({id: genId(), employeeId: empId, fecha, entrada: ent, salida: sal, nota, status: 'pending', createdAt: new Date().toISOString()});
  saveDB();
  closeModal();
  showToast(gl({es:'Petición enviada: la revisará el propietario', ca:'Petició enviada: la revisarà el propietari', en:'Request sent: the owner will review it'}));
  if(typeof avisosProgramar === 'function') try{ avisosProgramar(); }catch(e){}
}
function fichResolverSolicitud(id, ok){
  if(!isOwnerSession()) return;
  const r = (DB.fichajeSolicitudes || []).find(x => x.id === id); if(!r || r.status !== 'pending') return;
  if(ok){
    /* Qué fichaje corrige: el que coincide con las horas que pide, o el que se quedó sin salida. Antes era «el primero de ese día»: con turno partido, pedir la
       noche olvidada MACHACABA el fichaje del mediodía y se perdían esas horas (25/12). Si no coincide con ninguno, es un fichaje más. */
    const iv = fichIntervalo(r.fecha, r.entrada, r.salida), delDia = (DB.fichajes || []).filter(f => f.employeeId === r.employeeId && f.fecha === r.fecha);
    const abierto = delDia.find(f => !f.salida && f.entrada && new Date(f.entrada).getTime() < iv[1]);
    const previo = abierto || delDia.filter(f => fichSolape(f, iv) > 0).sort((a, b) => fichSolape(b, iv) - fichSolape(a, iv))[0] || null;
    const res = fichAplicar(r.employeeId, r.fecha, r.entrada, r.salida, 'solicitud', r.nota, previo ? previo.id : null);
    if(!res.ok){ showToast(res.error); return; }
  }
  r.status = ok ? 'approved' : 'rejected'; r.decidedAt = new Date().toISOString(); r.decidedBy = 'owner';
  saveDB();
  showToast(ok ? gl({es:'Aprobada: el fichaje queda registrado', ca:'Aprovada: el fitxatge queda registrat', en:'Approved: the clock-in is recorded'}) : gl({es:'Rechazada', ca:'Rebutjada', en:'Rejected'}));
  if(document.getElementById('fich-lista')) renderHorariosFichajes(); else if(typeof renderHorarios === 'function' && document.getElementById('horarios-content')) renderHorarios();
  if(typeof avisosProgramar === 'function') try{ avisosProgramar(); }catch(e){}
}
function fichSolicitudesHtml(){
  const L = fichSolicitudesPendientes();
  if(!L.length) return '';
  return `<section class="es-card fj-card fj-sol"><h3 class="es-tit">${escapeHtml(gl({es:'Peticiones de los empleados', ca:'Peticions dels empleats', en:'Employee requests'}))} <span class="fj-n">${L.length}</span></h3>
    ${L.map(r => { const e = DB.employees.find(x => x.id === r.employeeId); return `<div class="gg-fila fj-fila fj-sol-f" data-sol="${r.id}">
      <div class="gg-fila-nombre fj-quien"><b>${escapeHtml(e ? e.name : '?')}</b><span class="fj-fecha">${escapeHtml(fichFechaLegible(r.fecha))}</span></div>
      <span class="fj-chip fj-chip-ambar">${escapeHtml(r.entrada)}–${escapeHtml(r.salida)}</span>
      <div class="gg-fila-extra fj-detalle">${escapeHtml(r.nota)}</div>
      <span class="fj-acc"><button type="button" class="btn btn-sm btn-fino is-on" onclick="fichResolverSolicitud(${r.id}, true)"><i class="ti ti-check"></i> ${escapeHtml(t('common.accept'))}</button><button type="button" class="btn btn-sm btn-fino" onclick="fichResolverSolicitud(${r.id}, false)">${escapeHtml(t('common.reject'))}</button></span>
    </div>`; }).join('')}</section>`;
}

/* ───────── Descarga para la nómina ───────── */
function fichHojas(anio, mes){
  const C = fichCalcular(anio, mes, true), pref = fichMesClave(anio, mes), b = DB.business || {};   // la nómina es de TODOS: antes el resumen salía solo con el área abierta
  const T = FICH_TIPOS, hora = iso => fichHoraTxt(iso);
  const titulo = (txt) => [txt + ' · ' + t('months.full')[mes] + ' ' + anio, b.name || '', b.cif || ''];
  const resumen = {nombre: gl({es:'Resumen', ca:'Resum', en:'Summary'}), cabecera: 2, filas: [titulo(gl({es:'Incidencias de fichajes', ca:'Incidències de fitxatges', en:'Clock-in incidents'})), [],
    [gl({es:'Empleado', ca:'Empleat', en:'Employee'}), gl({es:'DNI/NIE', ca:'DNI/NIE', en:'ID'}), gl({es:'Días fichados', ca:'Dies fitxats', en:'Days clocked'}), gl({es:'Horas fichadas', ca:'Hores fitxades', en:'Hours clocked'}), gl({es:'Horas previstas', ca:'Hores previstes', en:'Planned hours'}), gl({es:'Diferencia', ca:'Diferència', en:'Difference'}), gl({es:'Horas de más', ca:'Hores de més', en:'Extra hours'}), gl({es:'Horas sin turno', ca:'Hores sense torn', en:'Hours without shift'}), gl({es:'Días sin fichar', ca:'Dies sense fitxar', en:'Days not clocked'}), gl({es:'Fichajes sin salida', ca:'Fitxatges sense sortida', en:'No clock-out'}), gl({es:'Llegadas tarde', ca:'Arribades tard', en:'Late arrivals'}), gl({es:'Fichajes corregidos', ca:'Fitxatges corregits', en:'Corrected'}), gl({es:'Días de baja', ca:'Dies de baixa', en:'Sick days'}), gl({es:'Días de vacaciones', ca:'Dies de vacances', en:'Holiday days'}), gl({es:'Minutos de retraso', ca:'Minuts de retard', en:'Minutes late'}), gl({es:'Horas de menos', ca:'Hores de menys', en:'Hours short'}), gl({es:'Horas nocturnas', ca:'Hores nocturnes', en:'Night hours'}), gl({es:'Horas en domingo', ca:'Hores en diumenge', en:'Sunday hours'}), gl({es:'Horas en festivo', ca:'Hores en festiu', en:'Public holiday hours'})]]};
  C.empleados.forEach(x => { const R = x.resumen; resumen.filas.push([x.e.name, x.e.dni || x.e.nif || '', R.diasFichados, fichNum(R.horas), fichNum(R.previstas), fichNum(R.horas - R.previstas), fichNum(R.extra), fichNum(R.sinTurno), R.sinfichar, R.sinsalida, R.tarde, R.corregidos, R.baja, R.vacaciones, R.minTarde, fichNum(R.horasMenos), fichNum(R.noche), fichNum(R.domingo), fichNum(R.festivo)]); });
  const inc = {nombre: gl({es:'Incidencias', ca:'Incidències', en:'Incidents'}), cabecera: 2, filas: [titulo(gl({es:'Incidencias', ca:'Incidències', en:'Incidents'})), [],
    [gl({es:'Fecha', ca:'Data', en:'Date'}), gl({es:'Empleado', ca:'Empleat', en:'Employee'}), gl({es:'Tipo', ca:'Tipus', en:'Type'}), gl({es:'Detalle', ca:'Detall', en:'Detail'}), gl({es:'Turno', ca:'Torn', en:'Shift'}), gl({es:'Estado', ca:'Estat', en:'Status'})]]};
  C.incidencias.slice().sort((a, b) => a.fecha.localeCompare(b.fecha) || a.nombre.localeCompare(b.nombre)).forEach(i => inc.filas.push([i.fecha, i.nombre, gl(T[i.tipo].l), i.detalle, i.previsto, i.abierta ? gl({es:'Pendiente de resolver', ca:'Pendent de resoldre', en:'Pending'}) : (i.tipo === 'corregido' ? gl({es:'Resuelta a mano', ca:'Resolta a mà', en:'Resolved by hand'}) : gl({es:'Informativa', ca:'Informativa', en:'Info'}))]));
  const reg = {nombre: gl({es:'Registro de jornada', ca:'Registre de jornada', en:'Time record'}), cabecera: 2, filas: [titulo(gl({es:'Registro de jornada', ca:'Registre de jornada', en:'Time record'})), [],
    [gl({es:'Fecha', ca:'Data', en:'Date'}), gl({es:'Empleado', ca:'Empleat', en:'Employee'}), gl({es:'DNI/NIE', ca:'DNI/NIE', en:'ID'}), gl({es:'Entrada', ca:'Entrada', en:'Clock-in'}), gl({es:'Salida', ca:'Sortida', en:'Clock-out'}), gl({es:'Horas', ca:'Hores', en:'Hours'}), gl({es:'Origen', ca:'Origen', en:'Source'}), gl({es:'Motivo', ca:'Motiu', en:'Reason'}), gl({es:'Hora original', ca:'Hora original', en:'Original time'})]]};
  (DB.fichajes || []).filter(f => (f.fecha || '').startsWith(pref)).sort((a, b) => (a.fecha + (a.entrada || '')).localeCompare(b.fecha + (b.entrada || ''))).forEach(f => {
    const e = (DB.employees || []).find(x => x.id === f.employeeId);
    const origen = f.manual ? gl({es:'Añadido a mano', ca:'Afegit a mà', en:'Added by hand'}) : f.editado ? gl({es:'Corregido', ca:'Corregit', en:'Corrected'}) : gl({es:'Fichado', ca:'Fitxat', en:'Clocked'});
    reg.filas.push([f.fecha, e ? e.name : (f.empleadoNombre || ''), e ? (e.dni || e.nif || '') : '', hora(f.entrada), hora(f.salida), fichNum(f.salida ? fichajeHoras(f) : 0), origen, f.motivo ? fichMotivoTxt(f.motivo) + (f.motivoNota ? ' · ' + f.motivoNota : '') : '', f.original ? (hora(f.original.entrada) || '—') + ' – ' + (hora(f.original.salida) || '—') : '']);
  });
  return [resumen, inc, reg];
}
async function fichDescargar(formato){
  if(!isOwnerSession()) return;
  const hojas = fichHojas(fichAnio, fichMesN), neg = ((DB.business || {}).name || 'negocio').replace(/[^\wÀ-ÿ-]+/g, '-'), suf = fichMesClave(fichAnio, fichMesN);
  if(formato === 'csv'){
    const filas = [];
    hojas.forEach(h => { filas.push(...h.filas, []); });
    downloadCSV(filas, `fichajes-${neg}-${suf}.csv`);
  } else {
    guardarArchivo(construirXlsx(hojas), `fichajes-${neg}-${suf}.xlsx`);
  }
  showToast(t('msg.reportDownloaded'));
}
