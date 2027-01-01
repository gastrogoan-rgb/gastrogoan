/* ═══ INFORMES DE PERSONAL (1/01/2027) ═══
   Lo pidió un hostelero: «en la ficha, en últimos fichajes, que se pueda imprimir todo con totales, retrasos, horas de más y de menos; por el periodo que elija; y un
   informe de bajas, vacaciones, horas nocturnas y pluses de domingos y festivos». Hasta hoy solo había un Excel del equipo entero y de un mes.
     · Informe de UN empleado (su ficha → «Informe»): papel o Excel, por mes, trimestre, año o fechas.
     · Informes del EQUIPO (Horarios → Fichajes → «Informes»): horas y pluses, vacaciones, bajas, puntualidad, y una hoja por empleado para firmar.
     · Pluses: lo que paga el negocio por nocturna, domingo, festivo y hora extra lo escribe ÉL (lo fija su convenio). La app nunca propone una cifra.
   Reglas:
     · Las horas salen de fichCalcular (js/fichajes.js), la misma cuenta que la pestaña Fichajes: el papel no puede decir otra cosa que la pantalla.
     · El papel sale SOLO con horas. Los euros, si el dueño los marca, y como estimación: la nómina la hace la gestoría.
     · En el papel del empleado una baja dice «Baja», sin el tipo: es un dato de salud (RGPD art. 9). El tipo solo sale en el informe de bajas, que es del dueño.
     · Un festivo que cae en domingo cuenta como festivo y no también como domingo: si no, esa hora se pagaría dos veces. */

/* ───────── Nocturnas, domingos y festivos ───────── */
// DB.business.pluses = {noche, domingo, festivo, extra: {v: número, m: 'eur'|'pct'}, nocheIni, nocheFin, criterio: 'real'|'inicio', horasAnio}
const IP_NOCHE = {ini: '22:00', fin: '06:00'};   // art. 36.1 del Estatuto: de diez de la noche a seis de la mañana
function ipMin(hhmm){ const [h, m] = String(hhmm || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); }
function ipPlusesCfg(){
  const p = (DB.business && DB.business.pluses) || {}, uno = k => { const x = p[k] || {}, v = parseFloat(x.v); return isFinite(v) && v >= 0 && x.v !== '' ? {v, m: x.m === 'pct' ? 'pct' : 'eur'} : null; };
  const hora = (v, d) => /^\d{2}:\d{2}$/.test(v || '') ? v : d, hA = parseFloat(p.horasAnio);
  return {noche: uno('noche'), domingo: uno('domingo'), festivo: uno('festivo'), extra: uno('extra'), nocheIni: hora(p.nocheIni, IP_NOCHE.ini), nocheFin: hora(p.nocheFin, IP_NOCHE.fin),
    criterio: p.criterio === 'inicio' ? 'inicio' : 'real', horasAnio: hA > 0 ? hA : 0};
}
// Lo que necesita fichHorasEspeciales, leído una vez para todo el periodo.
function fichEspecialesCfg(dias){
  if(!dias || !dias.length) return null;
  const c = ipPlusesCfg(), a0 = +dias[0].slice(0, 4), a1 = +dias[dias.length - 1].slice(0, 4), anios = [];
  for(let a = a0; a <= a1 + 1; a++) anios.push(a);   // + 1: la noche del 31 de diciembre entra en Año Nuevo
  return {ini: ipMin(c.nocheIni), fin: ipMin(c.nocheFin), criterio: c.criterio, fest: festivosMapa(anios)};
}
/* Horas de UN fichaje cerrado que caen de noche, en domingo y en festivo. La noche va siempre por el reloj. El domingo y el festivo, según `criterio`: 'real' = la hora de
   verdad (quien entra el sábado y sale el domingo a las 2:00 hace dos horas de domingo) o 'inicio' = el día en que empezó el turno. */
function fichHorasEspeciales(f, c){
  const R = {noche: 0, domingo: 0, festivo: 0};
  if(!f.entrada || !f.salida) return R;
  const a = new Date(f.entrada).getTime(), b = new Date(f.salida).getTime();
  if(!(b > a)) return R;
  const H = 3600000, E = new Date(a), solape = (x, y) => Math.max(0, Math.min(b, y) - Math.max(a, x)) / H;
  const en = (d, min) => new Date(E.getFullYear(), E.getMonth(), E.getDate() + d, 0, min).getTime();   // por fecha y no sumando 24 h: en el cambio de hora un día tiene 23 o 25
  const n = Math.ceil((b - a) / (24 * H)) + 1;
  for(let d = -1; d <= n; d++) if(c.ini !== c.fin) R.noche += solape(en(d, c.ini), en(c.fin < c.ini ? d + 1 : d, c.fin));
  const sumar = (ds, h) => { if(h <= 0) return; if(c.fest[ds]) R.festivo += h; else if(new Date(ds + 'T12:00:00').getDay() === 0) R.domingo += h; };
  if(c.criterio === 'inicio') sumar(f.fecha, (b - a) / H);
  else for(let d = 0; d <= n; d++) sumar(dateStr(new Date(E.getFullYear(), E.getMonth(), E.getDate() + d, 12)), solape(en(d, 0), en(d + 1, 0)));
  return R;
}

/* ───────── El periodo que se elige ───────── */
let ipPer = null;      // {tipo:'mes'|'tri'|'anio'|'fechas', anio, mes, tri, desde, hasta}
let ipPinOk = null;    // de quién es la ficha que se abrió con su PIN (o el del negocio): puede sacar SU informe
function ipClave(f){ return f.slice(0, 7); }
function ipFinMes(anio, mes){ return `${anio}-${String(mes + 1).padStart(2, '0')}-${String(new Date(anio, mes + 1, 0).getDate()).padStart(2, '0')}`; }
// Por defecto, el último mes con fichajes: el día 1 el mes en curso está vacío y lo que se busca es el anterior.
function ipPeriodoInicial(empId){
  const ult = (DB.fichajes || []).reduce((m, f) => (empId == null || f.employeeId === empId) && (f.fecha || '') > m ? f.fecha : m, '') || todayStr();
  const a = +ult.slice(0, 4), m = +ult.slice(5, 7) - 1;
  ipPer = {tipo: 'mes', anio: a, mes: m, tri: Math.floor(m / 3), desde: ipClave(ult) + '-01', hasta: ult};
}
function ipAnios(){
  const hoy = new Date().getFullYear(), min = (DB.fichajes || []).reduce((m, f) => f.fecha && f.fecha < m ? f.fecha : m, String(hoy)), out = [];
  for(let a = hoy; a >= Math.max(+min.slice(0, 4) || hoy, hoy - 10); a--) out.push(a);
  if(ipPer && !out.includes(ipPer.anio)) out.push(ipPer.anio);
  return out.sort((x, y) => y - x);
}
function ipRango(p){
  if(!p && !ipPer) ipPeriodoInicial();
  p = p || ipPer;   // abrir una ventana suelta, sin haber elegido periodo, no puede reventar
  const loc = localeActual();
  if(p.tipo === 'mes') return {desde: `${p.anio}-${String(p.mes + 1).padStart(2, '0')}-01`, hasta: ipFinMes(p.anio, p.mes), txt: new Date(p.anio, p.mes, 1).toLocaleDateString(loc, {month: 'long', year: 'numeric'}), arch: `${p.anio}-${String(p.mes + 1).padStart(2, '0')}`};
  if(p.tipo === 'tri') return {desde: `${p.anio}-${String(p.tri * 3 + 1).padStart(2, '0')}-01`, hasta: ipFinMes(p.anio, p.tri * 3 + 2), txt: gl({es:`${p.tri + 1}.º trimestre de ${p.anio}`, ca:`${['1r','2n','3r','4t'][p.tri]} trimestre de ${p.anio}`, en:`Q${p.tri + 1} ${p.anio}`}), arch: `${p.anio}-T${p.tri + 1}`};
  if(p.tipo === 'anio') return {desde: `${p.anio}-01-01`, hasta: `${p.anio}-12-31`, txt: gl({es:'año ', ca:'any ', en:'year '}) + p.anio, arch: String(p.anio)};
  const d = p.desde <= p.hasta ? p.desde : p.hasta, h = p.desde <= p.hasta ? p.hasta : p.desde;
  return {desde: d, hasta: h, txt: gl({es:`del ${fechaLegibleCorta(d)} al ${fechaLegibleCorta(h)}`, ca:`del ${fechaLegibleCorta(d)} al ${fechaLegibleCorta(h)}`, en:`${fechaLegibleCorta(d)} to ${fechaLegibleCorta(h)}`}), arch: d + '_' + h};
}
// Los días del periodo que ya han llegado.
function ipDias(r){ const out = [], fin = r.hasta < todayStr() ? r.hasta : todayStr(); for(let f = r.desde; f <= fin; f = addDaysStr(f, 1)) out.push(f); return out; }
function ipPeriodoHtml(){
  const p = ipPer, chip = (k, txt) => `<button type="button" class="btn btn-sm btn-fino${p.tipo === k ? ' is-on' : ''}" aria-pressed="${p.tipo === k}" onclick="ipPerTipo('${k}')">${escapeHtml(txt)}</button>`;
  const sel = (id, lbl, ops, v, cb) => `<label class="ip-sel"><span>${escapeHtml(lbl)}</span><select id="${id}" onchange="${cb}">${ops.map(([k, x]) => `<option value="${k}"${String(k) === String(v) ? ' selected' : ''}>${escapeHtml(x)}</option>`).join('')}</select></label>`;
  const anio = () => sel('ip-anio', gl({es:'Año', ca:'Any', en:'Year'}), ipAnios().map(a => [a, a]), p.anio, "ipPerSet('anio',+this.value)");
  const fecha = (id, lbl, k) => `<label class="ip-sel"><span>${escapeHtml(lbl)}</span><input type="date" id="${id}" value="${escapeHtml(p[k])}" onchange="ipPerSet('${k}',this.value)"></label>`;
  return `<div class="ip-per" data-gg-libre>
    <div class="ip-chips" role="group" aria-label="${escapeHtml(gl({es:'Periodo', ca:'Període', en:'Period'}))}">${chip('mes', gl({es:'Mes', ca:'Mes', en:'Month'}))}${chip('tri', gl({es:'Trimestre', ca:'Trimestre', en:'Quarter'}))}${chip('anio', gl({es:'Año', ca:'Any', en:'Year'}))}${chip('fechas', gl({es:'Fechas', ca:'Dates', en:'Dates'}))}</div>
    <div class="ip-sels">${p.tipo === 'mes' ? sel('ip-mes', gl({es:'Mes', ca:'Mes', en:'Month'}), t('months.full').map((m, i) => [i, m]), p.mes, "ipPerSet('mes',+this.value)") + anio()
      : p.tipo === 'tri' ? sel('ip-tri', gl({es:'Trimestre', ca:'Trimestre', en:'Quarter'}), [0, 1, 2, 3].map(i => [i, t('months.full')[i * 3] + ' – ' + t('months.full')[i * 3 + 2]]), p.tri, "ipPerSet('tri',+this.value)") + anio()
      : p.tipo === 'anio' ? anio()
      : fecha('ip-desde', gl({es:'Desde', ca:'Des de', en:'From'}), 'desde') + fecha('ip-hasta', gl({es:'Hasta', ca:'Fins a', en:'To'}), 'hasta')}</div>
  </div>`;
}
function ipPerTipo(k){ if(k === 'fechas'){ const r = ipRango(), hoy = todayStr(); ipPer.desde = r.desde; ipPer.hasta = r.hasta > hoy && r.desde <= hoy ? hoy : r.hasta; } ipPer.tipo = k; ipRepintar(); }
function ipPerSet(k, v){ if(v === '' || v == null) return; ipPer[k] = v; ipRepintar(); }
function ipRepintar(){ const c = document.querySelector('#modal-box .modal-body'), y = c ? c.scrollTop : 0; if(ipVista && ipVista.que === 'emp') ipPintarEmpleado(); else if(ipVista) ipPintarEquipo(); const d = document.querySelector('#modal-box .modal-body'); if(d) d.scrollTop = y; }

/* ───────── Qué se sabe de cada uno en ese periodo ───────── */
function ipVisible(e){ return isOwnerSession() || (typeof loggedInEmployeeId === 'function' && loggedInEmployeeId() === e.id) || ipPinOk === e.id; }
function ipDatos(e, r){ return fichCalcular(0, 0, true, {dias: ipDias(r), emps: [e]}).empleados[0]; }
// Plantilla del periodo: los de ahora, los que ya no están pero ficharon entonces y los borrados (sus fichajes se guardan 4 años con su nombre).
function ipPlantilla(r, area){
  const con = new Map(); (DB.fichajes || []).forEach(f => { if(f.fecha >= r.desde && f.fecha <= r.hasta && !con.has(f.employeeId)) con.set(f.employeeId, f); });
  const todos = (DB.employees || []).filter(e => e && (e.active !== false || con.has(e.id))), ids = new Set((DB.employees || []).map(e => e.id)), borrados = [];
  if(!area) con.forEach((f, id) => { if(!ids.has(id)) borrados.push({id, name: f.empleadoNombre || gl({es:'Empleado eliminado', ca:'Empleat eliminat', en:'Deleted employee'}), dni: f.empleadoDni || '', active: false, borrado: true}); });
  return todos.filter(e => !area || (e.area || 'cocina') === area).concat(borrados).sort((a, b) => a.name.localeCompare(b.name, localeActual()));
}
// Días seguidos → rangos: ['01','02','03','08'] = del 1 al 3 y el 8.
function ipRangos(dias){ const out = []; dias.slice().sort().forEach(d => { const u = out[out.length - 1]; if(u && addDaysStr(u.hasta, 1) === d){ u.hasta = d; u.n++; } else out.push({desde: d, hasta: d, n: 1}); }); return out; }
function ipRangoTxt(x){ return x.desde === x.hasta ? fechaLegibleCorta(x.desde) : fechaLegibleCorta(x.desde) + ' – ' + fechaLegibleCorta(x.hasta); }
/* Las bajas que tocan el periodo: las de la ficha (con su tipo) y los días «B» puestos a mano en el calendario. Una baja abierta cuenta hasta hoy. */
function ipBajas(e, r){
  const hoy = todayStr(), out = [];
  empBajasLista(e).forEach(b => {
    const fin = b.hasta || (hoy < b.desde ? b.desde : hoy);
    const d = b.desde > r.desde ? b.desde : r.desde, h = fin < r.hasta ? fin : r.hasta;
    if(d <= h && !(b.desde > hoy && !b.hasta)) out.push({desde: b.desde, hasta: b.hasta || '', tipo: bajaTipoLabel(b.tipo), dias: vacationDaysBetween(d, h)});
  });
  const aMano = (DB.turnos || []).filter(x => x.employeeId === e.id && x.tipo === 'B' && x.fecha >= r.desde && x.fecha <= r.hasta && !empBajaEn(e, x.fecha)).map(x => x.fecha);
  ipRangos([...new Set(aMano)]).forEach(x => out.push({desde: x.desde, hasta: x.hasta, tipo: gl({es:'Puesta a mano en el calendario', ca:'Posada a mà al calendari', en:'Set by hand in the calendar'}), dias: x.n}));
  return out.sort((a, b) => a.desde.localeCompare(b.desde));
}

/* ───────── Pluses en euros (estimación) ───────── */
// El gasto de nómina automática de esa persona (no el del titular autónomo, que no tiene nómina).
function ipNominaDe(e){ const pf = fiscalPerfil().personaFisica; return ((DB.ge && DB.ge.fijos) || []).find(g => g.categoria === 'PERSONAL' && g.autoCalc && g.employeeId === e.id && !(pf && gfEsRetribucionTitular(g))) || null; }
// Lo que vale su hora normal: bruto del año ÷ horas al año de su convenio (a su jornada). Solo hace falta si un plus va en %.
function ipPrecioHora(e, anio, cfg){
  const g = ipNominaDe(e); if(!g || !(cfg.horasAnio > 0)) return 0;
  const n = gfNominaDelAnio(g, anio), jor = Math.min(100, Math.max(1, parseFloat(n.jornada) || 100)) / 100;
  return (parseFloat(n.sueldoBruto) || 0) * (parseInt(n.pagas) || 12) / (cfg.horasAnio * jor);
}
const IP_PLUSES = ['extra', 'noche', 'domingo', 'festivo'];
function ipPlusNombre(k){ return gl({extra: {es:'Horas de más', ca:'Hores de més', en:'Extra hours'}, noche: {es:'Nocturnas', ca:'Nocturnes', en:'Night'}, domingo: {es:'En domingo', ca:'En diumenge', en:'Sunday'}, festivo: {es:'En festivo', ca:'En festiu', en:'Public holiday'}}[k]); }
/* Cada concepto con sus horas, su precio y su importe, redondeados como se ven: horas × precio = importe en el papel. `falta`: por qué no hay importe. */
function ipPluses(R, e, anio, cfg){
  cfg = cfg || ipPlusesCfg();
  const ph = ipPrecioHora(e, anio, cfg), c2 = v => Math.round(v * 100) / 100;
  const lineas = IP_PLUSES.map(k => {
    const h = c2(R[k]), c = cfg[k];
    if(!c) return {k, h, precio: null, importe: null, falta: h > 0 ? 'precio' : ''};
    if(c.m === 'pct' && !(ph > 0)) return {k, h, precio: null, importe: null, falta: h > 0 ? 'hora' : ''};
    const precio = c2(c.m === 'eur' ? c.v : ph * (k === 'extra' ? 1 + c.v / 100 : c.v / 100));
    return {k, h, precio, importe: c2(h * precio), falta: ''};
  });
  return {lineas, total: c2(lineas.reduce((s, x) => s + (x.importe || 0), 0)), falta: lineas.map(x => x.falta).filter(Boolean)};
}
function ipFaltaTxt(f){
  return [f.includes('precio') ? gl({es:'Hay horas sin precio puesto.', ca:'Hi ha hores sense preu posat.', en:'Some hours have no price set.'}) : '',
    f.includes('hora') ? gl({es:'Para pagar en % hace falta su nómina automática en Gastos Fijos y las horas al año del convenio.', ca:'Per pagar en % cal la seva nòmina automàtica a Despeses Fixes i les hores a l\'any del conveni.', en:'Paying by % needs their automatic payroll in Fixed Costs and the agreement\'s yearly hours.'}) : ''].filter(Boolean).join(' ');
}

/* ───────── Ventana: informe de un empleado ───────── */
let ipVista = null;    // {que:'emp', id, op:{dias, corr, firma, eur}} | {que:'eq', tipo, area, op}
function openInformeEmpleado(id){
  const e = (DB.employees || []).find(x => x.id === id);
  if(!e) return;
  if(!ipVisible(e)){ showToast(gl({es:'Cada uno puede sacar solo su informe.', ca:'Cadascú només pot treure el seu informe.', en:'You can only get your own report.'})); return; }
  ipPeriodoInicial(id);
  ipVista = {que: 'emp', id, op: {dias: true, corr: true, firma: true, eur: false}};
  ipPintarEmpleado();
}
function ipOp(k, v){ if(ipVista){ ipVista.op[k] = !!v; if(k === 'eur') ipRepintar(); } }
function ipOpcionHtml(k, titulo, ayuda){ return `<label class="pr-opcion"><input type="checkbox" id="ip-op-${k}"${ipVista.op[k] ? ' checked' : ''} onchange="ipOp('${k}',this.checked)"><span><b>${escapeHtml(titulo)}</b>${ayuda ? `<small>${escapeHtml(ayuda)}</small>` : ''}</span></label>`; }
function ipCel(et, v, s, mal){ return `<div class="st-cel${mal ? ' is-bajo' : ''}"><span class="st-cel-et">${escapeHtml(et)}</span><span class="st-cel-v">${v}</span>${s ? `<span class="ip-cel-s">${escapeHtml(s)}</span>` : ''}</div>`; }
function ipSigno(h){ const r = Math.round(h * 60) / 60; return (r > 0 ? '+' : r < 0 ? '−' : '') + fmtDuracion(Math.abs(r)); }
function ipMinTxt(m){ return m < 60 ? m + ' min' : fmtDuracion(m / 60); }
// Las cifras del resumen: las mismas en la ventana, en el papel y en el Excel. → [[rótulo, texto, debajo, ¿mal?, valor para Excel]]
function ipCifras(x, r){
  const R = x.resumen, dif = R.horas - R.previstas, n = (a, es, ca, en) => a + ' ' + gl({es, ca, en});
  const vac = ipVacacionesDe(x.e, +r.hasta.slice(0, 4));
  return [
    [gl({es:'Horas trabajadas', ca:'Hores treballades', en:'Hours worked'}), fmtDuracion(R.horas), gl({es:'en ', ca:'en ', en:'over '}) + n(R.diasFichados, R.diasFichados === 1 ? 'día' : 'días', R.diasFichados === 1 ? 'dia' : 'dies', R.diasFichados === 1 ? 'day' : 'days'), 0, fichNum(R.horas)],
    [gl({es:'Horas previstas', ca:'Hores previstes', en:'Planned hours'}), fmtDuracion(R.previstas), gl({es:'según sus turnos', ca:'segons els seus torns', en:'from their shifts'}), 0, fichNum(R.previstas)],
    [gl({es:'Diferencia', ca:'Diferència', en:'Difference'}), ipSigno(dif), R.sinfichar && dif < 0 ? gl({es:'contando lo que no fichó', ca:'comptant el que no va fitxar', en:'including what was not clocked'}) : '', dif < -FICH_UMBRAL_H, fichNum(dif)],
    [gl({es:'Horas de más', ca:'Hores de més', en:'Extra hours'}), fmtDuracion(R.extra), R.sinTurno > 0 ? gl({es:'y ', ca:'i ', en:'plus '}) + fmtDuracion(R.sinTurno) + gl({es:' sin turno puesto', ca:' sense torn posat', en:' with no shift set'}) : '', 0, fichNum(R.extra)],
    [gl({es:'Horas de menos', ca:'Hores de menys', en:'Hours short'}), fmtDuracion(R.horasMenos), R.menos ? n(R.menos, R.menos === 1 ? 'día' : 'días', R.menos === 1 ? 'dia' : 'dies', R.menos === 1 ? 'day' : 'days') : '', 0, fichNum(R.horasMenos)],
    [gl({es:'Retrasos', ca:'Retards', en:'Late arrivals'}), String(R.tarde), R.tarde ? ipMinTxt(R.minTarde) + gl({es:' en total, el peor ', ca:' en total, el pitjor ', en:' in all, worst '}) + ipMinTxt(R.peorTarde) : '', R.tarde > 0, R.tarde],
    [gl({es:'Sin fichar', ca:'Sense fitxar', en:'Not clocked'}), String(R.sinfichar), R.sinsalida ? gl({es:'y ', ca:'i ', en:'plus '}) + R.sinsalida + gl({es:' sin salida', ca:' sense sortida', en:' with no clock-out'}) : '', R.sinfichar + R.sinsalida > 0, R.sinfichar],
    [gl({es:'Horas nocturnas', ca:'Hores nocturnes', en:'Night hours'}), fmtDuracion(R.noche), gl({es:'de ', ca:'de ', en:''}) + ipPlusesCfg().nocheIni + gl({es:' a ', ca:' a ', en:' to '}) + ipPlusesCfg().nocheFin, 0, fichNum(R.noche)],
    [gl({es:'En domingo', ca:'En diumenge', en:'On Sundays'}), fmtDuracion(R.domingo), '', 0, fichNum(R.domingo)],
    [gl({es:'En festivo', ca:'En festiu', en:'On public holidays'}), fmtDuracion(R.festivo), '', 0, fichNum(R.festivo)],
    [gl({es:'Vacaciones', ca:'Vacances', en:'Holidays'}), n(R.vacaciones, R.vacaciones === 1 ? 'día' : 'días', R.vacaciones === 1 ? 'dia' : 'dies', R.vacaciones === 1 ? 'day' : 'days'), vac.total != null ? gl({es:'le quedan ', ca:'li queden ', en:''}) + vac.quedan + gl({es:' de ', ca:' de ', en:' left of '}) + vac.total + gl({es:' en ', ca:' el ', en:' in '}) + r.hasta.slice(0, 4) : '', 0, R.vacaciones],
    [gl({es:'Baja', ca:'Baixa', en:'Sick leave'}), n(R.baja, R.baja === 1 ? 'día' : 'días', R.baja === 1 ? 'dia' : 'dies', R.baja === 1 ? 'day' : 'days'), '', 0, R.baja]
  ];
}
// Vacaciones de un año: las aprobadas y las puestas a mano. → {total|null, hechas, puestas, pedidas, quedan}
function ipVacacionesDe(e, anio){
  const hoy = todayStr(), d = vacacionesDias(e.id, anio + '-01-01', anio + '-12-31'), hechas = d.filter(f => f <= hoy).length, pedidas = vacationDaysCommitted(e.id, String(anio), ['pending']);
  const total = e.vacationDaysPerYear != null ? e.vacationDaysPerYear : null;
  return {total, hechas, puestas: d.length - hechas, pedidas, quedan: total == null ? null : Math.max(0, total - d.length - pedidas)};
}
function ipPintarEmpleado(){
  if(!ipVista) return;
  const e = (DB.employees || []).find(x => x.id === ipVista.id); if(!e) return;
  const r = ipRango(), x = ipDatos(e, r), dueno = isOwnerSession(), O = ipVista.op;
  const pl = dueno && O.eur ? ipPluses(x.resumen, e, +r.desde.slice(0, 4)) : null;
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><span class="pr-av pr-av-s" style="--c:${escapeHtml(e.color || '#DF7039')}">${escapeHtml(prIniciales(e.name))}</span> ${escapeHtml(gl({es:'Informe de ', ca:'Informe de ', en:'Report for '}) + e.name)}</h3>
      <button class="modal-close" onclick="closeModal()" aria-label="${escapeHtml(t('common.close'))}">&times;</button>
    </div>
    ${ipPeriodoHtml()}
    <div class="st-resumen st-resumen-modal ip-cifras" id="ip-cifras">${ipCifras(x, r).map(c => ipCel(c[0], c[1], c[2], c[3])).join('')}</div>
    ${x.dias.length ? '' : `<p class="ip-nota"><i class="ti ti-info-circle"></i> ${escapeHtml(gl({es:'En este periodo no hay turnos ni fichajes.', ca:'En aquest període no hi ha torns ni fitxatges.', en:'There are no shifts or clock-ins in this period.'}))}</p>`}
    ${x.resumen.sinfichar + x.resumen.sinsalida && dueno ? `<p class="ip-nota"><i class="ti ti-alert-triangle"></i> ${escapeHtml(gl({es:'Los días sin fichar y los fichajes sin salida no suman horas. Corrígelos en Fichajes antes de darlo por bueno.', ca:'Els dies sense fitxar i els fitxatges sense sortida no sumen hores. Corregeix-los a Fitxatges abans de donar-ho per bo.', en:'Days not clocked and punches with no clock-out add no hours. Fix them in Clock-ins before you rely on this.'}))}</p>` : ''}
    <div class="pr-sec" data-gg-libre>
      <div class="es-tit">${escapeHtml(gl({es:'Qué sale en el informe', ca:'Què surt a l\'informe', en:'What goes in the report'}))}</div>
      <div class="ip-ops">
        ${ipOpcionHtml('dias', gl({es:'Todos los fichajes, día a día', ca:'Tots els fitxatges, dia a dia', en:'Every clock-in, day by day'}))}
        ${ipOpcionHtml('corr', gl({es:'Fichajes corregidos y su motivo', ca:'Fitxatges corregits i el motiu', en:'Corrected clock-ins and why'}))}
        ${ipOpcionHtml('firma', gl({es:'Sitio para firmar', ca:'Espai per signar', en:'Space to sign'}))}
        ${dueno ? ipOpcionHtml('eur', gl({es:'Pluses en euros', ca:'Plusos en euros', en:'Bonuses in euros'}), gl({es:'Es una estimación. Piénsalo antes de entregarlo.', ca:'És una estimació. Pensa-hi abans de lliurar-ho.', en:'It is an estimate. Think before handing it over.'})) : ''}
      </div>
      ${pl ? ipPlusesHtml(pl) : ''}
    </div>
    <div class="modal-footer">
      <button type="button" class="btn btn-fino" onclick="ipExcelEmpleado()"><i class="ti ti-download"></i> Excel</button>
      <button type="button" class="btn btn-fino is-on" onclick="ipImprimirEmpleado()"><i class="ti ti-printer"></i> ${escapeHtml(gl({es:'Imprimir o PDF', ca:'Imprimir o PDF', en:'Print or PDF'}))}</button>
    </div>`, {xl: true});
}
function ipPlusesHtml(pl){
  return `<div class="ip-pluses">${pl.lineas.map(l => `<div><span>${escapeHtml(ipPlusNombre(l.k))}</span><span>${fmtDuracion(l.h)}${l.precio != null ? ' × ' + fmtMoney(l.precio) : ''}</span><b>${l.importe != null ? fmtMoney(l.importe) : '—'}</b></div>`).join('')}<div class="ip-tot"><span>${escapeHtml(gl({es:'Total estimado', ca:'Total estimat', en:'Estimated total'}))}</span><span></span><b>${fmtMoney(pl.total)}</b></div></div>
    ${pl.falta.length ? `<p class="ip-nota">${escapeHtml(ipFaltaTxt(pl.falta))} <button type="button" class="btn btn-sm btn-fino" onclick="openPlusesConfig()">${escapeHtml(gl({es:'Poner precios', ca:'Posar preus', en:'Set prices'}))}</button></p>` : ''}`;
}

/* ───────── El papel ───────── */
const IP_CSS = `<style>
  .ip-id{display:grid;grid-template-columns:repeat(4,auto);justify-content:space-between;gap:8px 18px;margin:10px 0 12px}
  .ip-id div{min-width:0}.ip-id span,.ip-g span{display:block;font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.06em;text-transform:uppercase;color:#716C65}
  .ip-id b{font-size:13px;font-weight:600}
  .ip-g{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #D5CFC4;border-left:1px solid #D5CFC4;margin:0 0 14px;break-inside:avoid}
  .ip-g div{padding:7px 10px 8px;border-right:1px solid #D5CFC4;border-bottom:1px solid #D5CFC4;min-width:0}
  .ip-g b{display:block;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums;margin-top:1px}.ip-g i{display:block;font-style:normal;font-size:10.5px;color:#716C65;line-height:1.3}
  .ip-g .mal b{color:#8A3B2E}
  table.ip-t th,table.ip-t td{padding:3px 5px;font-size:11.5px;line-height:1.35}table.ip-t th{font-size:9px;letter-spacing:.04em}table.ip-t th.pr-num{text-align:right}
  table.ip-t .fin td{background:#F4F1EA}table.ip-t tr.sub td{font-weight:700;border-top:1px solid #1C1A17;border-bottom:1px solid #1C1A17}
  table.ip-t .mal{color:#8A3B2E}table.ip-t td.ip-obs,table.ip-t.ip-dd th:last-child{font-size:11px;padding-left:14px}table.ip-t.ip-dd th:last-child{font-size:9px}
  .ip-firma{display:grid;grid-template-columns:1fr 1fr;gap:40px;margin-top:14px;break-inside:avoid}.ip-firma div{border-top:1px solid #1C1A17;padding-top:6px;font-size:11.5px;margin-top:48px}
  .ip-pie{font-size:10.5px;color:#716C65;margin-top:12px;line-height:1.45}
  .ip-hoja + .ip-hoja{break-before:page;margin-top:40px}
  @media print{.ip-hoja + .ip-hoja{margin-top:0}}
</style>`;
function ipHoras(h){ return h > 0 ? fmtDuracion(h) : '—'; }
// Lo que pasó ese día, en palabras.
function ipObs(D, fest){
  const o = [];
  if(D.tipos.includes('sinfichar')) o.push(`<span class="mal">${gl({es:'Sin fichar', ca:'Sense fitxar', en:'Not clocked'})}</span>`);
  if(D.tipos.includes('sinsalida')) o.push(`<span class="mal">${gl({es:'Sin salida', ca:'Sense sortida', en:'No clock-out'})}</span>`);
  if(D.tarde) o.push(gl({es:'Tarde ', ca:'Tard ', en:'Late '}) + ipMinTxt(D.tarde));
  if(D.tipos.includes('sinturno')) o.push(gl({es:'Sin turno puesto', ca:'Sense torn posat', en:'No shift set'}));
  if(D.ausencia && D.fichajes.length) o.push(ipAusenciaTxt(D.ausencia));
  if(D.tipos.includes('corregido')) o.push(gl({es:'Corregido', ca:'Corregit', en:'Corrected'}));
  if(fest[D.fecha]) o.push(gl({es:'Festivo: ', ca:'Festiu: ', en:'Holiday: '}) + escapeHtml(fest[D.fecha]));
  return o.join(' · ');
}
function ipAusenciaTxt(a){ return a === 'baja' ? gl({es:'Baja', ca:'Baixa', en:'Sick leave'}) : gl({es:'Vacaciones', ca:'Vacances', en:'Holidays'}); }
// Vacaciones y bajas seguidas, sin fichar, en una sola fila: quince filas iguales no dicen más que una.
function ipFilasDias(dias){
  const out = [];
  dias.forEach(D => {
    const u = out[out.length - 1];
    if(D.ausencia && !D.fichajes.length){ if(u && u.aus === D.ausencia && addDaysStr(u.hasta, 1) === D.fecha){ u.hasta = D.fecha; u.n++; } else out.push({aus: D.ausencia, desde: D.fecha, hasta: D.fecha, n: 1}); }
    else out.push({D});
  });
  return out;
}
function ipFichTxt(D, k){ return D.fichajes.map(f => f[k] ? fichHoraTxt(f[k]) : (k === 'salida' ? (fichajeOlvidado(f) || D.fecha < todayStr() ? '—' : gl({es:'en curso', ca:'en curs', en:'in progress'})) : '—')).join('<br>') || '—'; }
const IP_SUMAS = ['diasFichados', 'horas', 'previstas', 'extra', 'horasMenos', 'tarde', 'minTarde', 'noche', 'domingo', 'festivo', 'vacaciones', 'baja'];
// El resumen de cada mes dentro del periodo, sumado de los mismos días que se imprimen.
function ipPorMes(dias){
  const m = new Map();
  dias.forEach(D => {
    const k = ipClave(D.fecha); if(!m.has(k)) m.set(k, Object.fromEntries(IP_SUMAS.map(s => [s, 0])));
    const R = m.get(k); R.diasFichados += D.horas > 0 ? 1 : 0; R.horas += D.horas; R.previstas += D.previstas; R.noche += D.noche; R.domingo += D.domingo; R.festivo += D.festivo; R.minTarde += D.tarde;
    R.tarde += D.tipos.filter(x => x === 'tarde').length; if(D.tipos.includes('extra')) R.extra += D.dif; if(D.tipos.includes('menos')) R.horasMenos += -D.dif;
    if(D.ausencia === 'vacaciones') R.vacaciones++; if(D.ausencia === 'baja') R.baja++;
  });
  return [...m.entries()];
}
function ipMesNombre(k){ return fichMesNombre(k); }
function ipNotaReglas(){
  const c = ipPlusesCfg(), r = ipRango(ipPer), sin = [];
  // Un año sin festivos cargados daría «0 h en festivo», que se lee como un dato y no lo es.
  for(let a = +r.desde.slice(0, 4); a <= +r.hasta.slice(0, 4); a++) if(!FESTIVOS_OFICIALES[a]) sin.push(a);
  return gl({es:`Horas según los fichajes de la app. Un retraso cuenta a partir de ${FICH_TARDE_MIN} minutos; las horas de más y de menos, a partir de ${FICH_UMBRAL_H * 60} minutos en el día. `, ca:`Hores segons els fitxatges de l'app. Un retard compta a partir de ${FICH_TARDE_MIN} minuts; les hores de més i de menys, a partir de ${FICH_UMBRAL_H * 60} minuts al dia. `, en:`Hours from the app's clock-ins. Lateness counts past ${FICH_TARDE_MIN} minutes; hours over and short, past ${FICH_UMBRAL_H * 60} minutes in the day. `})
    + (c.criterio === 'real' ? gl({es:'Domingos y festivos, por la hora real trabajada. ', ca:'Diumenges i festius, per l\'hora real treballada. ', en:'Sundays and holidays by the actual hour worked. '}) : gl({es:'Domingos y festivos, por el día en que empezó el turno. ', ca:'Diumenges i festius, pel dia en què va començar el torn. ', en:'Sundays and holidays by the day the shift started. '}))
    + gl({es:'Un festivo en domingo cuenta como festivo.', ca:'Un festiu en diumenge compta com a festiu.', en:'A holiday on a Sunday counts as a holiday.'})
    + (sin.length ? gl({es:` La app no trae los festivos oficiales de ${sin.join(', ')}: solo cuentan los que hayas añadido tú.`, ca:` L'app no porta els festius oficials de ${sin.join(', ')}: només compten els que hagis afegit tu.`, en:` The app does not include the official holidays of ${sin.join(', ')}: only those you added count.`}) : '');
}
function ipHojaEmpleado(e, x, r, o){
  const b = DB.business || {}, R = x.resumen, fest = festivosMapa([+r.desde.slice(0, 4), +r.hasta.slice(0, 4)]), meses = ipPorMes(x.dias), hayNoche = R.noche > 0;
  const id = [[gl({es:'Empresa', ca:'Empresa', en:'Company'}), b.name], [gl({es:'CIF / NIF', ca:'CIF / NIF', en:'Tax ID'}), b.cif], [gl({es:'DNI / NIE', ca:'DNI / NIE', en:'ID number'}), e.dni || e.nif], [gl({es:'Puesto', ca:'Lloc', en:'Position'}), e.rol]].filter(y => y[1]);
  const nc = 7 + (hayNoche ? 1 : 0), th = (txt, num) => `<th${num ? ' class="pr-num"' : ''}>${txt}</th>`;
  const fila = y => {
    if(y.aus) return `<tr class="fin"><td colspan="${nc}">${escapeHtml(y.desde === y.hasta ? fechaImpresaLegible(y.desde) : fechaLegibleCorta(y.desde) + ' – ' + fechaLegibleCorta(y.hasta))} · <b>${ipAusenciaTxt(y.aus)}</b>${y.n > 1 ? ` (${y.n} ${gl({es:'días', ca:'dies', en:'days'})})` : ''}</td></tr>`;
    const D = y.D, dom = new Date(D.fecha + 'T12:00:00').getDay() === 0 || fest[D.fecha];
    return `<tr${dom ? ' class="fin"' : ''}><td style="white-space:nowrap">${escapeHtml(fichFechaLegible(D.fecha))}</td><td>${D.turno ? escapeHtml(turnoHorarioLabel(D.turno)).replace(' / ', '<br>') : '—'}</td><td>${ipFichTxt(D, 'entrada')}</td><td>${ipFichTxt(D, 'salida')}</td><td class="pr-num">${ipHoras(D.horas)}</td>${hayNoche ? `<td class="pr-num">${ipHoras(D.noche)}</td>` : ''}<td class="pr-num${D.dif < -FICH_UMBRAL_H ? ' mal' : ''}">${D.dif != null && Math.abs(D.dif) > 1 / 120 ? ipSigno(D.dif) : '—'}</td><td class="ip-obs">${ipObs(D, fest)}</td></tr>`;
  };
  const tablaDias = () => {
    const cab = `<thead><tr>${th(gl({es:'Día', ca:'Dia', en:'Day'}))}${th(gl({es:'Turno', ca:'Torn', en:'Shift'}))}${th(gl({es:'Entrada', ca:'Entrada', en:'In'}))}${th(gl({es:'Salida', ca:'Sortida', en:'Out'}))}${th(gl({es:'Horas', ca:'Hores', en:'Hours'}), 1)}${hayNoche ? th(gl({es:'Noche', ca:'Nit', en:'Night'}), 1) : ''}${th(gl({es:'Dif.', ca:'Dif.', en:'Diff.'}), 1)}${th(gl({es:'Qué pasó', ca:'Què va passar', en:'Notes'}))}</tr></thead>`;
    return meses.map(([k, M]) => `${meses.length > 1 ? `<h3>${escapeHtml(ipMesNombre(k))}</h3>` : ''}<table class="ip-t ip-dd">${cab}<tbody>${ipFilasDias(x.dias.filter(D => ipClave(D.fecha) === k)).map(fila).join('')}
      <tr class="sub"><td colspan="4">${gl({es:'Total', ca:'Total', en:'Total'})} · ${M.diasFichados} ${M.diasFichados === 1 ? gl({es:'día trabajado', ca:'dia treballat', en:'day worked'}) : gl({es:'días trabajados', ca:'dies treballats', en:'days worked'})}</td><td class="pr-num">${fmtDuracion(M.horas)}</td>${hayNoche ? `<td class="pr-num">${ipHoras(M.noche)}</td>` : ''}<td class="pr-num">${ipSigno(M.horas - M.previstas)}</td><td></td></tr></tbody></table>`).join('');
  };
  const porMes = () => `<h2>${gl({es:'Mes a mes', ca:'Mes a mes', en:'Month by month'})}</h2><table class="ip-t"><thead><tr>${th(gl({es:'Mes', ca:'Mes', en:'Month'}))}${[gl({es:'Días', ca:'Dies', en:'Days'}), gl({es:'Horas', ca:'Hores', en:'Hours'}), gl({es:'Previstas', ca:'Previstes', en:'Planned'}), gl({es:'De más', ca:'De més', en:'Over'}), gl({es:'De menos', ca:'De menys', en:'Short'}), gl({es:'Retrasos', ca:'Retards', en:'Late'}), gl({es:'Noche', ca:'Nit', en:'Night'}), gl({es:'Dom.', ca:'Diu.', en:'Sun.'}), gl({es:'Fest.', ca:'Fest.', en:'Hol.'}), gl({es:'Vac.', ca:'Vac.', en:'Leave'}), gl({es:'Baja', ca:'Baixa', en:'Sick'})].map(y => th(y, 1)).join('')}</tr></thead><tbody>${meses.map(([k, M]) => `<tr><td>${escapeHtml(ipMesNombre(k))}</td>${[M.diasFichados || '—', ipHoras(M.horas), ipHoras(M.previstas), ipHoras(M.extra), ipHoras(M.horasMenos), M.tarde || '—', ipHoras(M.noche), ipHoras(M.domingo), ipHoras(M.festivo), M.vacaciones || '—', M.baja || '—'].map(v => `<td class="pr-num">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const corr = x.dias.flatMap(D => D.fichajes).filter(f => f.manual || f.editado);
  const tablaCorr = () => `<h2>${gl({es:'Fichajes corregidos', ca:'Fitxatges corregits', en:'Corrected clock-ins'})}</h2><table class="ip-t"><thead><tr>${th(gl({es:'Día', ca:'Dia', en:'Day'}))}${th(gl({es:'Antes', ca:'Abans', en:'Before'}))}${th(gl({es:'Ahora', ca:'Ara', en:'Now'}))}${th(gl({es:'Motivo', ca:'Motiu', en:'Reason'}))}</tr></thead><tbody>${corr.map(f => `<tr><td>${escapeHtml(fichFechaLegible(f.fecha))}</td><td>${f.original ? (fichHoraTxt(f.original.entrada) || '—') + ' – ' + (fichHoraTxt(f.original.salida) || '—') : gl({es:'No había fichaje', ca:'No hi havia fitxatge', en:'No clock-in'})}</td><td>${fichHoraTxt(f.entrada) || '—'} – ${fichHoraTxt(f.salida) || '—'}</td><td>${escapeHtml([fichMotivoTxt(f.motivo), f.motivoNota].filter(Boolean).join(' · ')) || '—'}</td></tr>`).join('')}</tbody></table>`;
  const pl = o.eur ? ipPluses(R, e, +r.desde.slice(0, 4)) : null;
  const tablaEur = () => `<h2>${gl({es:'Pluses (estimación)', ca:'Plusos (estimació)', en:'Bonuses (estimate)'})}</h2><table class="ip-t"><thead><tr>${th(gl({es:'Concepto', ca:'Concepte', en:'Item'}))}${th(gl({es:'Horas', ca:'Hores', en:'Hours'}), 1)}${th(gl({es:'Precio por hora', ca:'Preu per hora', en:'Hourly price'}), 1)}${th(gl({es:'Importe', ca:'Import', en:'Amount'}), 1)}</tr></thead><tbody>${pl.lineas.map(l => `<tr><td>${escapeHtml(ipPlusNombre(l.k))}</td><td class="pr-num">${fmtNum(l.h)}</td><td class="pr-num">${l.precio != null ? fmtMoney(l.precio) : '—'}</td><td class="pr-num">${l.importe != null ? fmtMoney(l.importe) : '—'}</td></tr>`).join('')}<tr class="sub"><td colspan="3">${gl({es:'Total bruto estimado', ca:'Total brut estimat', en:'Estimated gross total'})}</td><td class="pr-num">${fmtMoney(pl.total)}</td></tr></tbody></table><p class="ip-pie">${gl({es:'Estimación con los precios que ha puesto la empresa. Lo que se cobra es lo que diga la nómina.', ca:'Estimació amb els preus que ha posat l\'empresa. El que es cobra és el que digui la nòmina.', en:'Estimate with the prices set by the company. What is paid is what the payslip says.'})} ${escapeHtml(ipFaltaTxt(pl.falta))}</p>`;
  const unMes = r.desde.slice(0, 7) === r.hasta.slice(0, 7) && r.desde.endsWith('-01') && r.hasta === ipFinMes(+r.hasta.slice(0, 4), +r.hasta.slice(5, 7) - 1);
  const conf = unMes ? fichFirmaEstado(e.id, ipClave(r.desde)) : null;
  return `<section class="ip-hoja">${printReportHeaderHtml(gl({es:'Informe de horas', ca:'Informe d\'hores', en:'Hours report'}), escapeHtml(e.name + ' · ' + r.txt))}
    <div class="ip-id">${id.map(y => `<div><span>${y[0]}</span><b>${escapeHtml(y[1])}</b></div>`).join('')}</div>
    <div class="ip-g">${ipCifras(x, r).map(c => `<div${c[3] ? ' class="mal"' : ''}><span>${escapeHtml(c[0])}</span><b>${c[1]}</b>${c[2] ? `<i>${escapeHtml(c[2])}</i>` : ''}</div>`).join('')}</div>
    ${meses.length > 1 ? porMes() : ''}
    ${pl ? tablaEur() : ''}
    ${o.dias ? (x.dias.length ? `<h2>${gl({es:'Día a día', ca:'Dia a dia', en:'Day by day'})}</h2>${tablaDias()}` : `<p class="pr-empty">${gl({es:'No hay turnos ni fichajes en este periodo.', ca:'No hi ha torns ni fitxatges en aquest període.', en:'No shifts or clock-ins in this period.'})}</p>`) : ''}
    ${o.corr && corr.length ? tablaCorr() : ''}
    <p class="ip-pie">${ipNotaReglas()}${conf && conf.estado === 'firmada' ? ' ' + gl({es:'El empleado confirmó estas horas en la app el ', ca:'L\'empleat va confirmar aquestes hores a l\'app el ', en:'The employee confirmed these hours in the app on '}) + escapeHtml(fechaLegibleCorta(diaLocalDe(conf.firma.ts))) + '.' : ''}</p>
    ${o.firma ? `<div class="ip-firma"><div>${gl({es:'La empresa', ca:'L\'empresa', en:'The company'})}</div><div>${gl({es:'El empleado, recibido', ca:'L\'empleat, rebut', en:'The employee, received'})}: ${escapeHtml(e.name)}</div></div>` : ''}
  </section>`;
}
function ipImprimirEmpleado(){
  const e = (DB.employees || []).find(x => x.id === ipVista.id); if(!e || !ipVisible(e)) return;
  const r = ipRango(); printReportWindow(gl({es:'Informe de horas', ca:'Informe d\'hores', en:'Hours report'}) + ' · ' + e.name + ' · ' + r.txt, IP_CSS + ipHojaEmpleado(e, ipDatos(e, r), r, {...ipVista.op, eur: ipVista.op.eur && isOwnerSession()}));
}

/* ───────── Excel ───────── */
function ipArchivo(pre, quien, r){ const l = s => String(s || '').replace(/[^\wÀ-ÿ-]+/g, '-').replace(/^-+|-+$/g, ''); return [pre, l(quien), r.arch].filter(Boolean).join('-') + '.xlsx'; }
function ipTituloHoja(txt, r){ const b = DB.business || {}; return [txt + ' · ' + r.txt, b.name || '', b.cif || '']; }
function ipHojaDias(xs, r, conNombre){
  const fest = festivosMapa([+r.desde.slice(0, 4), +r.hasta.slice(0, 4)]), filas = [ipTituloHoja(gl({es:'Día a día', ca:'Dia a dia', en:'Day by day'}), r), [],
    [...(conNombre ? [gl({es:'Empleado', ca:'Empleat', en:'Employee'}), 'DNI/NIE'] : []), gl({es:'Fecha', ca:'Data', en:'Date'}), gl({es:'Turno', ca:'Torn', en:'Shift'}), gl({es:'Entrada', ca:'Entrada', en:'In'}), gl({es:'Salida', ca:'Sortida', en:'Out'}), gl({es:'Horas', ca:'Hores', en:'Hours'}), gl({es:'Previstas', ca:'Previstes', en:'Planned'}), gl({es:'Diferencia', ca:'Diferència', en:'Difference'}), gl({es:'Minutos tarde', ca:'Minuts tard', en:'Minutes late'}), gl({es:'Nocturnas', ca:'Nocturnes', en:'Night'}), gl({es:'Domingo', ca:'Diumenge', en:'Sunday'}), gl({es:'Festivo', ca:'Festiu', en:'Holiday'}), gl({es:'Qué pasó', ca:'Què va passar', en:'Notes'})]];
  const plano = s => s.replace(/<br>/g, ' / ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#0?39;/g, '\'').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  xs.forEach(x => x.dias.forEach(D => filas.push([...(conNombre ? [x.e.name, x.e.dni || x.e.nif || ''] : []), D.fecha, D.turno ? turnoHorarioLabel(D.turno) : '', D.fichajes.length ? plano(ipFichTxt(D, 'entrada')) : '', D.fichajes.length ? plano(ipFichTxt(D, 'salida')) : '', fichNum(D.horas), fichNum(D.previstas), D.dif != null ? fichNum(D.dif) : '', D.tarde || '', fichNum(D.noche), fichNum(D.domingo), fichNum(D.festivo), D.ausencia && !D.fichajes.length ? ipAusenciaTxt(D.ausencia) : plano(ipObs(D, fest))])));
  return {nombre: gl({es:'Día a día', ca:'Dia a dia', en:'Day by day'}), cabecera: 2, filas};
}
function ipHojasEmpleado(e, x, r, o){
  const res = [ipTituloHoja(gl({es:'Informe de horas', ca:'Informe d\'hores', en:'Hours report'}), r), [gl({es:'Empleado', ca:'Empleat', en:'Employee'}), e.name, e.dni || e.nif || '', e.rol || ''], [gl({es:'Dato', ca:'Dada', en:'Item'}), gl({es:'Cantidad', ca:'Quantitat', en:'Value'}), gl({es:'Detalle', ca:'Detall', en:'Detail'})], ...ipCifras(x, r).map(c => [c[0], c[4], c[2]])];
  res.push([gl({es:'Minutos de retraso', ca:'Minuts de retard', en:'Minutes late'}), x.resumen.minTarde, '']);
  if(o.eur){ const pl = ipPluses(x.resumen, e, +r.desde.slice(0, 4)); res.push([], [gl({es:'Pluses (estimación)', ca:'Plusos (estimació)', en:'Bonuses (estimate)'}), gl({es:'Horas', ca:'Hores', en:'Hours'}), gl({es:'€ por hora', ca:'€ per hora', en:'€ per hour'}), gl({es:'Importe', ca:'Import', en:'Amount'})], ...pl.lineas.map(l => [ipPlusNombre(l.k), l.h, l.precio, l.importe]), [gl({es:'Total estimado', ca:'Total estimat', en:'Estimated total'}), '', '', pl.total]); }
  const meses = ipPorMes(x.dias), hojas = [{nombre: gl({es:'Resumen', ca:'Resum', en:'Summary'}), cabecera: 2, filas: res}];
  if(meses.length > 1) hojas.push({nombre: gl({es:'Mes a mes', ca:'Mes a mes', en:'By month'}), cabecera: 0, filas: [[gl({es:'Mes', ca:'Mes', en:'Month'}), gl({es:'Días trabajados', ca:'Dies treballats', en:'Days worked'}), gl({es:'Horas', ca:'Hores', en:'Hours'}), gl({es:'Previstas', ca:'Previstes', en:'Planned'}), gl({es:'De más', ca:'De més', en:'Over'}), gl({es:'De menos', ca:'De menys', en:'Short'}), gl({es:'Retrasos', ca:'Retards', en:'Late'}), gl({es:'Minutos tarde', ca:'Minuts tard', en:'Minutes late'}), gl({es:'Nocturnas', ca:'Nocturnes', en:'Night'}), gl({es:'Domingo', ca:'Diumenge', en:'Sunday'}), gl({es:'Festivo', ca:'Festiu', en:'Holiday'}), gl({es:'Vacaciones', ca:'Vacances', en:'Holidays'}), gl({es:'Baja', ca:'Baixa', en:'Sick'})], ...meses.map(([k, M]) => [k, ...IP_SUMAS.map(s => fichNum(M[s]))])]});
  if(o.dias) hojas.push(ipHojaDias([x], r, false));
  const corr = x.dias.flatMap(D => D.fichajes).filter(f => f.manual || f.editado);
  if(o.corr && corr.length) hojas.push({nombre: gl({es:'Corregidos', ca:'Corregits', en:'Corrected'}), cabecera: 0, filas: [[gl({es:'Fecha', ca:'Data', en:'Date'}), gl({es:'Antes', ca:'Abans', en:'Before'}), gl({es:'Ahora', ca:'Ara', en:'Now'}), gl({es:'Motivo', ca:'Motiu', en:'Reason'})], ...corr.map(f => [f.fecha, f.original ? (fichHoraTxt(f.original.entrada) || '—') + ' – ' + (fichHoraTxt(f.original.salida) || '—') : '', fichHoraTxt(f.entrada) + ' – ' + fichHoraTxt(f.salida), [fichMotivoTxt(f.motivo), f.motivoNota].filter(Boolean).join(' · ')])]});
  return hojas;
}
function ipExcelEmpleado(){
  const e = (DB.employees || []).find(x => x.id === ipVista.id); if(!e || !ipVisible(e)) return;
  const r = ipRango(); guardarArchivo(construirXlsx(ipHojasEmpleado(e, ipDatos(e, r), r, {...ipVista.op, eur: ipVista.op.eur && isOwnerSession()})), ipArchivo('horas', e.name, r));
  showToast(t('msg.reportDownloaded'));
}

/* ───────── Informes del equipo (solo el propietario) ───────── */
const IP_TIPOS = {
  horas: {i: 'ti-clock-hour-4', n: () => gl({es:'Horas y pluses', ca:'Hores i plusos', en:'Hours and bonuses'}), d: () => gl({es:'Una fila por persona: lo que pide la gestoría.', ca:'Una fila per persona: el que demana la gestoria.', en:'One row per person: what your accountant asks for.'})},
  vacaciones: {i: 'ti-beach', n: () => gl({es:'Vacaciones', ca:'Vacances', en:'Holidays'}), d: () => gl({es:'Las que tocan, las hechas, las pedidas y las que quedan.', ca:'Les que toquen, les fetes, les demanades i les que queden.', en:'Due, taken, requested and left.'})},
  bajas: {i: 'ti-heart-handshake', n: () => gl({es:'Bajas y ausencias', ca:'Baixes i absències', en:'Sick leave and absences'}), d: () => gl({es:'Fechas, días y tipo. Y los días sin fichar.', ca:'Dates, dies i tipus. I els dies sense fitxar.', en:'Dates, days and type. Plus days not clocked.'})},
  puntualidad: {i: 'ti-alarm', n: () => gl({es:'Puntualidad', ca:'Puntualitat', en:'Punctuality'}), d: () => gl({es:'Retrasos, olvidos de fichar y horas de menos.', ca:'Retards, oblits de fitxar i hores de menys.', en:'Lateness, missed clock-ins and hours short.'})},
  fichas: {i: 'ti-files', n: () => gl({es:'Una hoja por empleado', ca:'Un full per empleat', en:'One sheet per employee'}), d: () => gl({es:'El informe de cada uno, seguido, para imprimir y firmar.', ca:'L\'informe de cadascú, seguit, per imprimir i signar.', en:'Everyone\'s report in a row, to print and sign.'})}
};
function openInformesEquipo(tipo){
  if(!isOwnerSession()){ showToast(t('msg.staffOwnerOnly'), 5000); return; }
  ipPeriodoInicial(null);
  ipVista = {que: 'eq', tipo: IP_TIPOS[tipo] ? tipo : 'horas', area: '', op: {dias: true, corr: true, firma: true, eur: false}};
  ipPintarEquipo();
}
function ipTipo(k){ ipVista.tipo = k; ipRepintar(); }
function ipArea(v){ ipVista.area = v; ipRepintar(); }
/* Una tabla para la ventana, el papel y el Excel. Cada celda: texto, número, {h: horas}, {e: euros}. → {cab:[texto], filas, total, notas, extra:{titulo, cab, filas}} */
function ipTabla(tipo, r, area, o){
  const E = ipPlantilla(r, area), X = fichCalcular(0, 0, true, {dias: ipDias(r), emps: E}).empleados, h = v => ({h: v}), suma = f => X.reduce((s, x) => s + f(x.resumen), 0);
  const nom = gl({es:'Empleado', ca:'Empleat', en:'Employee'}), T = {cab: [], filas: [], total: null, notas: [], X};
  if(tipo === 'horas'){
    T.cab = [nom, gl({es:'Días', ca:'Dies', en:'Days'}), gl({es:'Horas', ca:'Hores', en:'Hours'}), gl({es:'Previstas', ca:'Previstes', en:'Planned'}), gl({es:'De más', ca:'De més', en:'Over'}), gl({es:'De menos', ca:'De menys', en:'Short'}), gl({es:'Sin turno', ca:'Sense torn', en:'No shift'}), gl({es:'Nocturnas', ca:'Nocturnes', en:'Night'}), gl({es:'Domingo', ca:'Diumenge', en:'Sunday'}), gl({es:'Festivo', ca:'Festiu', en:'Holiday'}), gl({es:'Vacac. (días)', ca:'Vacan. (dies)', en:'Leave (days)'}), gl({es:'Baja (días)', ca:'Baixa (dies)', en:'Sick (days)'})];
    const P = X.map(x => o.eur ? ipPluses(x.resumen, x.e, +r.desde.slice(0, 4)) : null);
    T.filas = X.map((x, i) => { const R = x.resumen; return [x.e.name, R.diasFichados, h(R.horas), h(R.previstas), h(R.extra), h(R.horasMenos), h(R.sinTurno), h(R.noche), h(R.domingo), h(R.festivo), R.vacaciones, R.baja, ...(o.eur ? [{e: P[i].total}] : [])]; });
    T.total = ['Total', suma(R => R.diasFichados), ...['horas', 'previstas', 'extra', 'horasMenos', 'sinTurno', 'noche', 'domingo', 'festivo'].map(k => h(suma(R => R[k]))), suma(R => R.vacaciones), suma(R => R.baja), ...(o.eur ? [{e: P.reduce((s, p) => s + p.total, 0)}] : [])];
    if(o.eur){ T.cab.push(gl({es:'Pluses (est.)', ca:'Plusos (est.)', en:'Bonuses (est.)'})); const f = P.flatMap(p => p.falta); T.notas.push(gl({es:'Los euros son una estimación con los precios que has puesto: la nómina la hace tu gestoría.', ca:'Els euros són una estimació amb els preus que has posat: la nòmina la fa la teva gestoria.', en:'Euros are an estimate with the prices you set: your accountant does the payroll.'}) + (f.length ? ' ' + ipFaltaTxt(f) : '')); }
    T.notas.push(ipNotaReglas());
  } else if(tipo === 'vacaciones'){
    const anio = +r.hasta.slice(0, 4), vivos = X.filter(x => !x.e.borrado), V = vivos.map(x => ipVacacionesDe(x.e, anio));
    T.cab = [nom, gl({es:'Le tocan', ca:'Li toquen', en:'Due'}), gl({es:'Hechas', ca:'Fetes', en:'Taken'}), gl({es:'Ya puestas', ca:'Ja posades', en:'Booked'}), gl({es:'Pedidas', ca:'Demanades', en:'Requested'}), gl({es:'Le quedan', ca:'Li queden', en:'Left'}), gl({es:'En este periodo', ca:'En aquest període', en:'In this period'})];
    T.filas = vivos.map((x, i) => [x.e.name, V[i].total == null ? '—' : V[i].total, V[i].hechas, V[i].puestas, V[i].pedidas, V[i].quedan == null ? '—' : V[i].quedan, ipRangos(vacacionesDias(x.e.id, r.desde, r.hasta)).map(ipRangoTxt).join(', ') || '—']);
    T.notas.push(gl({es:`Días naturales de ${anio}. Cuentan las aprobadas y las que pones a mano en el calendario.`, ca:`Dies naturals de ${anio}. Compten les aprovades i les que poses a mà al calendari.`, en:`Calendar days of ${anio}. Approved ones and those you set by hand in the calendar both count.`}) + (V.some(v => v.total == null) ? ' ' + gl({es:'«—»: falta poner en su ficha los días que le tocan al año.', ca:'«—»: falta posar a la seva fitxa els dies que li toquen a l\'any.', en:'"—": their yearly days are missing from their record.'}) : ''));
  } else if(tipo === 'bajas'){
    T.cab = [nom, gl({es:'Desde', ca:'Des de', en:'From'}), gl({es:'Hasta', ca:'Fins a', en:'To'}), gl({es:'Días en el periodo', ca:'Dies en el període', en:'Days in the period'}), gl({es:'Tipo', ca:'Tipus', en:'Type'})];
    X.forEach(x => ipBajas(x.e, r).forEach(b => T.filas.push([x.e.name, {f: b.desde}, b.hasta ? {f: b.hasta} : gl({es:'Sigue de baja', ca:'Continua de baixa', en:'Still on leave'}), b.dias, b.tipo])));
    const faltas = X.flatMap(x => x.dias.filter(D => D.tipos.includes('sinfichar')).map(D => [x.e.name, {f: D.fecha}, D.turno ? turnoHorarioLabel(D.turno) : '—', D.fichajes.length ? gl({es:'Faltó un tramo', ca:'Va faltar un tram', en:'One part missing'}) : gl({es:'Sin fichar en todo el día', ca:'Sense fitxar en tot el dia', en:'Not clocked all day'})]));
    T.extra = {titulo: gl({es:'Días con turno y sin fichar', ca:'Dies amb torn i sense fitxar', en:'Days with a shift and no clock-in'}), cab: [nom, gl({es:'Día', ca:'Dia', en:'Day'}), gl({es:'Turno', ca:'Torn', en:'Shift'}), gl({es:'Qué pasó', ca:'Què va passar', en:'Notes'})], filas: faltas};
    T.notas.push(gl({es:'Lleva datos de salud: guárdalo donde no lo vea el resto del equipo. Una baja sin fecha de vuelta cuenta hasta hoy.', ca:'Porta dades de salut: guarda-ho on no ho vegi la resta de l\'equip. Una baixa sense data de tornada compta fins avui.', en:'It holds health data: keep it away from the rest of the team. Open-ended leave counts up to today.'}));
  } else if(tipo === 'puntualidad'){
    T.cab = [nom, gl({es:'Entradas con turno', ca:'Entrades amb torn', en:'Clock-ins with a shift'}), gl({es:'A su hora', ca:'A l\'hora', en:'On time'}), gl({es:'Retrasos', ca:'Retards', en:'Late'}), gl({es:'Tiempo total', ca:'Temps total', en:'Total time'}), gl({es:'El peor', ca:'El pitjor', en:'Worst'}), gl({es:'Sin fichar', ca:'Sense fitxar', en:'Not clocked'}), gl({es:'Sin salida', ca:'Sense sortida', en:'No clock-out'}), gl({es:'Horas de menos', ca:'Hores de menys', en:'Hours short'})];
    T.filas = X.slice().sort((a, b) => b.resumen.minTarde - a.resumen.minTarde || a.e.name.localeCompare(b.e.name)).map(x => { const R = x.resumen; return [x.e.name, R.entradas, R.entradas ? Math.round(100 * (R.entradas - R.tarde) / R.entradas) + ' %' : '—', R.tarde, R.tarde ? ipMinTxt(R.minTarde) : '—', R.tarde ? ipMinTxt(R.peorTarde) : '—', R.sinfichar, R.sinsalida, h(R.horasMenos)]; });
    T.extra = {titulo: gl({es:'Cada retraso', ca:'Cada retard', en:'Every late arrival'}), cab: [nom, gl({es:'Día', ca:'Dia', en:'Day'}), gl({es:'Turno', ca:'Torn', en:'Shift'}), gl({es:'Entró', ca:'Va entrar', en:'Clocked in'}), gl({es:'Retraso', ca:'Retard', en:'Late by'})], filas: X.flatMap(x => x.dias.filter(D => D.tarde).map(D => [x.e.name, {f: D.fecha}, D.turno ? turnoHorarioLabel(D.turno) : '—', D.fichajes.map(f => fichHoraTxt(f.entrada)).join(' / '), ipMinTxt(D.tarde)]))};
    T.notas.push(gl({es:'Un fichaje que corregiste a mano nunca cuenta como retraso. ', ca:'Un fitxatge que vas corregir a mà mai compta com a retard. ', en:'A clock-in you fixed by hand never counts as late. '}) + ipNotaReglas());
  }
  return T;
}
function ipCelda(v){ return v && typeof v === 'object' ? ('h' in v ? ipHoras(v.h) : 'e' in v ? fmtMoney(v.e) : escapeHtml(fechaLegibleCorta(v.f))) : escapeHtml(v === 0 ? '—' : v); }
function ipEsNum(v){ return typeof v === 'number' || (v && typeof v === 'object' && !('f' in v)) || /^(—|\d+ %|\d+ min|\d+h \d\dm)$/.test(String(v)); }
function ipTablaHtml(cab, filas, total, clase){
  const num = cab.map((_, i) => i > 0 && filas.length > 0 && filas.every(f => ipEsNum(f[i])));
  const fila = (f, cl) => `<tr${cl ? ` class="${cl}"` : ''}>${f.map((v, i) => `<td${num[i] ? ' class="pr-num"' : ''} data-label="${escapeHtml(cab[i])}">${ipCelda(v)}</td>`).join('')}</tr>`;
  return `<table class="${clase}"><thead><tr>${cab.map((c, i) => `<th${num[i] ? ' class="pr-num"' : ''}>${escapeHtml(c)}</th>`).join('')}</tr></thead><tbody>${filas.map(f => fila(f)).join('')}${total ? fila(total, 'sub') : ''}</tbody></table>`;
}
function ipVacioTxt(tipo){ return tipo === 'bajas' ? gl({es:'Nadie ha estado de baja en este periodo.', ca:'Ningú no ha estat de baixa en aquest període.', en:'Nobody has been on sick leave in this period.'}) : gl({es:'No hay nadie en este periodo.', ca:'No hi ha ningú en aquest període.', en:'There is nobody in this period.'}); }
function ipPintarEquipo(){
  if(!ipVista || !isOwnerSession()) return;
  const V = ipVista, r = ipRango(), K = IP_TIPOS[V.tipo], T = V.tipo === 'fichas' ? null : ipTabla(V.tipo, r, V.area, V.op);
  const cerrable = V.tipo === 'horas' && ipPer.tipo === 'mes';
  const area = `<label class="ip-sel"><span>${escapeHtml(gl({es:'Quién', ca:'Qui', en:'Who'}))}</span><select id="ip-area" onchange="ipArea(this.value)">${[['', gl({es:'Todo el equipo', ca:'Tot l\'equip', en:'Whole team'})], ['cocina', t('folder.cocina.title')], ['sala', t('folder.sala.title')]].map(([k, x]) => `<option value="${k}"${k === V.area ? ' selected' : ''}>${escapeHtml(x)}</option>`).join('')}</select></label>`;
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header">
      <h3><i class="ti ti-report"></i> ${escapeHtml(gl({es:'Informes de personal', ca:'Informes de personal', en:'Staff reports'}))}</h3>
      <button class="modal-close" onclick="closeModal()" aria-label="${escapeHtml(t('common.close'))}">&times;</button>
    </div>
    <div class="ip-tipos" role="group" aria-label="${escapeHtml(gl({es:'Qué informe', ca:'Quin informe', en:'Which report'}))}">${Object.keys(IP_TIPOS).map(k => `<button type="button" class="ip-tipo${k === V.tipo ? ' is-sel' : ''}" aria-pressed="${k === V.tipo}" onclick="ipTipo('${k}')"><i class="ti ${IP_TIPOS[k].i}"></i><span>${escapeHtml(IP_TIPOS[k].n())}</span></button>`).join('')}</div>
    <p class="ip-desc">${escapeHtml(K.d())}</p>
    <div class="ip-filtros" data-gg-libre>${ipPeriodoHtml()}${area}</div>
    ${V.tipo === 'horas' ? `<div class="ip-ops ip-ops-linea" data-gg-libre>${ipOpcionHtml('eur', gl({es:'Con los pluses en euros', ca:'Amb els plusos en euros', en:'With bonuses in euros'}))}<button type="button" class="btn btn-sm btn-fino" onclick="openPlusesConfig()"><i class="ti ti-adjustments"></i> ${escapeHtml(gl({es:'Pluses y festivos', ca:'Plusos i festius', en:'Bonuses and holidays'}))}</button></div>` : ''}
    ${V.tipo === 'fichas' ? `<div class="ip-ops" data-gg-libre>${ipOpcionHtml('dias', gl({es:'Todos los fichajes, día a día', ca:'Tots els fitxatges, dia a dia', en:'Every clock-in, day by day'}))}${ipOpcionHtml('corr', gl({es:'Fichajes corregidos y su motivo', ca:'Fitxatges corregits i el motiu', en:'Corrected clock-ins and why'}))}${ipOpcionHtml('firma', gl({es:'Sitio para firmar', ca:'Espai per signar', en:'Space to sign'}))}</div><p class="ip-nota"><i class="ti ti-info-circle"></i> ${escapeHtml((n => n === 1 ? gl({es:'Saldrá el informe de 1 persona.', ca:'Sortirà l\'informe d\'1 persona.', en:'1 person\'s report will be printed.'}) : gl({es:`Saldrán los informes de ${n} personas, cada uno en su hoja.`, ca:`Sortiran els informes de ${n} persones, cadascun al seu full.`, en:`${n} people's reports, each on its own sheet.`}))(ipPlantilla(r, V.area).length))}</p>` : ''}
    ${T ? `<div id="ip-tabla" class="ip-tabla">${T.filas.length ? ipTablaHtml(T.cab, T.filas, T.total, 'ip-tb') : `<div class="empty"><i class="ti ti-circle-check"></i>${escapeHtml(ipVacioTxt(V.tipo))}</div>`}</div>
      ${T.extra && T.extra.filas.length ? `<div class="es-tit es-tit-2">${escapeHtml(T.extra.titulo)} · ${T.extra.filas.length}</div><div class="ip-tabla">${ipTablaHtml(T.extra.cab, T.extra.filas.slice(0, 40), null, 'ip-tb')}</div>${T.extra.filas.length > 40 ? `<p class="ip-nota">${escapeHtml(gl({es:`Y ${T.extra.filas.length - 40} más: salen todos en el papel y en el Excel.`, ca:`I ${T.extra.filas.length - 40} més: surten tots al paper i a l'Excel.`, en:`And ${T.extra.filas.length - 40} more: all of them are in the printout and the Excel.`}))}</p>` : ''}` : ''}
      ${T.notas.map(n => `<p class="ip-nota">${escapeHtml(n)}</p>`).join('')}` : ''}
    <div class="modal-footer">
      ${cerrable ? `<button type="button" class="btn btn-fino ip-izq" onclick="openPlusesNomina()"><i class="ti ti-cash"></i> ${escapeHtml(gl({es:'Pasar a la nómina', ca:'Passar a la nòmina', en:'Send to payroll'}))}</button>` : ''}
      <button type="button" class="btn btn-fino" onclick="ipExcelEquipo()"><i class="ti ti-download"></i> Excel</button>
      <button type="button" class="btn btn-fino is-on" onclick="ipImprimirEquipo()"><i class="ti ti-printer"></i> ${escapeHtml(gl({es:'Imprimir o PDF', ca:'Imprimir o PDF', en:'Print or PDF'}))}</button>
    </div>`, {xl: true});
}
function ipImprimirEquipo(){
  if(!isOwnerSession()) return;
  const V = ipVista, r = ipRango();
  if(V.tipo === 'fichas'){
    const X = fichCalcular(0, 0, true, {dias: ipDias(r), emps: ipPlantilla(r, V.area)}).empleados;
    if(!X.length){ showToast(ipVacioTxt('')); return; }
    printReportWindow(gl({es:'Informes de horas', ca:'Informes d\'hores', en:'Hours reports'}) + ' · ' + r.txt, IP_CSS + X.map(x => ipHojaEmpleado(x.e, x, r, {...V.op, eur: false})).join(''));
    return;
  }
  const T = ipTabla(V.tipo, r, V.area, V.op), n = IP_TIPOS[V.tipo].n(), quien = V.area ? t('folder.' + V.area + '.title') : gl({es:'Todo el equipo', ca:'Tot l\'equip', en:'Whole team'});
  printReportWindow(n + ' · ' + r.txt, `${IP_CSS}${printReportHeaderHtml(n, escapeHtml(r.txt + ' · ' + quien))}${T.filas.length ? ipTablaHtml(T.cab, T.filas, T.total, 'ip-t') : `<p class="pr-empty">${escapeHtml(ipVacioTxt(V.tipo))}</p>`}${T.extra && T.extra.filas.length ? `<h2>${escapeHtml(T.extra.titulo)}</h2>${ipTablaHtml(T.extra.cab, T.extra.filas, null, 'ip-t')}` : ''}${T.notas.map(x => `<p class="ip-pie">${escapeHtml(x)}</p>`).join('')}`, {landscape: V.tipo === 'horas' || V.tipo === 'puntualidad', winSize: 'width=1040,height=820'});
}
function ipExcelEquipo(){
  if(!isOwnerSession()) return;
  const V = ipVista, r = ipRango(), plano = v => v && typeof v === 'object' ? ('h' in v ? fichNum(v.h) : 'e' in v ? v.e : v.f) : (v === '—' ? '' : v), n = IP_TIPOS[V.tipo].n();
  let hojas;
  if(V.tipo === 'fichas'){ const X = fichCalcular(0, 0, true, {dias: ipDias(r), emps: ipPlantilla(r, V.area)}).empleados, T = ipTabla('horas', r, V.area, {}); hojas = [{nombre: gl({es:'Resumen', ca:'Resum', en:'Summary'}), cabecera: 2, filas: [ipTituloHoja(n, r), [], T.cab, ...T.filas.map(f => f.map(plano))]}, ipHojaDias(X, r, true)]; }
  else { const T = ipTabla(V.tipo, r, V.area, V.op); hojas = [{nombre: n, cabecera: 2, filas: [ipTituloHoja(n, r), [], T.cab, ...T.filas.map(f => f.map(plano)), ...(T.total ? [[], T.total.map(plano)] : [])]}]; if(T.extra) hojas.push({nombre: T.extra.titulo, cabecera: 0, filas: [T.extra.cab, ...T.extra.filas.map(f => f.map(plano))]}); }
  guardarArchivo(construirXlsx(hojas), ipArchivo({horas:'horas-y-pluses', vacaciones:'vacaciones', bajas:'bajas', puntualidad:'puntualidad', fichas:'horas-por-empleado'}[V.tipo], (DB.business || {}).name, r));
  showToast(t('msg.reportDownloaded'));
}

/* ───────── Pluses y festivos: lo que pone el dueño ───────── */
let ipFestAnio = 0, ipVolverA = null;
function openPlusesConfig(){
  if(!isOwnerSession()){ showToast(t('msg.staffOwnerOnly'), 5000); return; }
  ipVolverA = document.getElementById('ip-cifras') || document.getElementById('ip-tabla') ? ipVista : null;
  const c = ipPlusesCfg(), P = (DB.business && DB.business.pluses) || {}; ipFestAnio = ipPer && ipVolverA ? +ipRango().hasta.slice(0, 4) : new Date().getFullYear();
  const fila = (k, ayuda) => `<div class="ip-plus"><div><b>${escapeHtml(k === 'extra' ? gl({es:'Hora extra', ca:'Hora extra', en:'Overtime hour'}) : ipPlusNombre(k))}</b><small>${escapeHtml(ayuda)}</small></div>
    <input type="number" id="ip-p-${k}" min="0" step="0.01" inputmode="decimal" value="${c[k] ? c[k].v : ''}" placeholder="${escapeHtml(gl({es:'sin poner', ca:'sense posar', en:'not set'}))}" aria-label="${escapeHtml(ipPlusNombre(k))}">
    <select id="ip-m-${k}" aria-label="${escapeHtml(gl({es:'Cómo se paga', ca:'Com es paga', en:'How it is paid'}))}"><option value="eur"${!c[k] || c[k].m === 'eur' ? ' selected' : ''}>${escapeHtml(gl({es:'€ por hora', ca:'€ per hora', en:'€ per hour'}))}</option><option value="pct"${c[k] && c[k].m === 'pct' ? ' selected' : ''}>${escapeHtml(k === 'extra' ? gl({es:'% más que la hora', ca:'% més que l\'hora', en:'% on top of the hour'}) : gl({es:'% de la hora', ca:'% de l\'hora', en:'% of the hour'}))}</option></select></div>`;
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header"><h3><i class="ti ti-adjustments"></i> ${escapeHtml(gl({es:'Pluses y festivos', ca:'Plusos i festius', en:'Bonuses and holidays'}))}</h3><button class="modal-close" onclick="closeModal()" aria-label="${escapeHtml(t('common.close'))}">&times;</button></div>
    <div class="pr-sec">
      <div class="es-tit">${escapeHtml(gl({es:'Lo que pagas', ca:'El que pagues', en:'What you pay'}))}</div>
      <p class="pr-ayuda">${escapeHtml(gl({es:'Lo fija tu convenio: pregúntaselo a tu gestoría. Si dejas algo vacío, esas horas se cuentan pero no se les pone precio.', ca:'Ho fixa el teu conveni: pregunta-ho a la teva gestoria. Si deixes res buit, aquestes hores es compten però no se\'ls posa preu.', en:'Your collective agreement sets it: ask your accountant. Anything left empty is counted but not priced.'}))}</p>
      ${fila('noche', gl({es:'Se suma a la hora normal', ca:'Se suma a l\'hora normal', en:'Added to the normal hour'}))}${fila('domingo', gl({es:'Se suma a la hora normal', ca:'Se suma a l\'hora normal', en:'Added to the normal hour'}))}${fila('festivo', gl({es:'Se suma a la hora normal', ca:'Se suma a l\'hora normal', en:'Added to the normal hour'}))}${fila('extra', gl({es:'El precio de la hora entera', ca:'El preu de l\'hora sencera', en:'The price of the whole hour'}))}
      <div class="field ip-hora-anio"><label for="ip-horas-anio">${escapeHtml(gl({es:'Horas al año de tu convenio (jornada completa)', ca:'Hores a l\'any del teu conveni (jornada completa)', en:'Yearly hours in your agreement (full time)'}))}</label><input type="number" id="ip-horas-anio" min="0" step="1" inputmode="decimal" value="${c.horasAnio || ''}"><p class="pr-ayuda">${escapeHtml(gl({es:'Solo hace falta si pagas algo en %: sirve para saber cuánto vale la hora de cada uno, con el sueldo de su nómina automática.', ca:'Només cal si pagues res en %: serveix per saber quant val l\'hora de cadascú, amb el sou de la seva nòmina automàtica.', en:'Only needed if you pay anything by %: it works out what each person\'s hour is worth, from their automatic payroll.'}))}</p></div>
    </div>
    <div class="pr-sec">
      <div class="es-tit">${escapeHtml(gl({es:'Cómo se cuentan', ca:'Com es compten', en:'How they are counted'}))}</div>
      <div class="field-row"><div class="field"><label for="ip-noche-ini">${escapeHtml(gl({es:'La noche empieza', ca:'La nit comença', en:'Night starts'}))}</label><input type="time" id="ip-noche-ini" value="${c.nocheIni}"></div><div class="field"><label for="ip-noche-fin">${escapeHtml(gl({es:'La noche acaba', ca:'La nit acaba', en:'Night ends'}))}</label><input type="time" id="ip-noche-fin" value="${c.nocheFin}"></div></div>
      <div class="field"><label for="ip-criterio">${escapeHtml(gl({es:'Domingos y festivos', ca:'Diumenges i festius', en:'Sundays and holidays'}))}</label><select id="ip-criterio"><option value="real"${c.criterio === 'real' ? ' selected' : ''}>${escapeHtml(gl({es:'Por la hora real (el sábado hasta las 2:00 son 2 h de domingo)', ca:'Per l\'hora real (el dissabte fins a les 2:00 són 2 h de diumenge)', en:'By the actual hour (Saturday until 2:00 is 2 h of Sunday)'}))}</option><option value="inicio"${c.criterio === 'inicio' ? ' selected' : ''}>${escapeHtml(gl({es:'Por el día en que empieza el turno', ca:'Pel dia en què comença el torn', en:'By the day the shift starts'}))}</option></select></div>
    </div>
    <div class="pr-sec">
      <div class="es-tit">${escapeHtml(gl({es:'Festivos', ca:'Festius', en:'Public holidays'}))}</div>
      <div id="ip-festivos" data-gg-libre></div>
    </div>
    <div class="modal-footer"><button type="button" class="btn btn-fino" onclick="ipCerrarConfig()">${escapeHtml(t('common.cancel'))}</button><button type="button" class="btn btn-fino is-on" onclick="savePlusesConfig()"><i class="ti ti-check"></i> ${escapeHtml(t('common.save'))}</button></div>`);
  ipPintarFestivos();
}
function ipCerrarConfig(){ const v = ipVolverA; ipVolverA = null; if(v){ ipVista = v; if(v.que === 'emp') ipPintarEmpleado(); else ipPintarEquipo(); } else closeModal(); }
function savePlusesConfig(){
  if(!isOwnerSession()) return;
  const v = id => (document.getElementById(id) || {}).value, out = {};
  const ini = v('ip-noche-ini') || IP_NOCHE.ini, fin = v('ip-noche-fin') || IP_NOCHE.fin;
  if(ini === fin){ showToast(gl({es:'La noche no puede empezar y acabar a la misma hora.', ca:'La nit no pot començar i acabar a la mateixa hora.', en:'Night cannot start and end at the same time.'})); return; }
  let pct = false;
  IP_PLUSES.forEach(k => { const n = parseFloat(v('ip-p-' + k)); if(n >= 0){ out[k] = {v: n, m: v('ip-m-' + k) === 'pct' ? 'pct' : 'eur'}; if(out[k].m === 'pct') pct = true; } });
  const hA = parseFloat(v('ip-horas-anio'));
  if(pct && !(hA > 0)){ showToast(gl({es:'Para pagar en % pon las horas al año de tu convenio.', ca:'Per pagar en % posa les hores a l\'any del teu conveni.', en:'To pay by %, enter your agreement\'s yearly hours.'}), 5000); const el = document.getElementById('ip-horas-anio'); if(el) el.focus(); return; }
  DB.business.pluses = {...out, nocheIni: ini, nocheFin: fin, criterio: v('ip-criterio') === 'inicio' ? 'inicio' : 'real', ...(hA > 0 ? {horasAnio: hA} : {})};
  saveDB();
  showToast(gl({es:'Guardado', ca:'Desat', en:'Saved'}));
  ipCerrarConfig();
}
function ipPintarFestivos(){
  const box = document.getElementById('ip-festivos'); if(!box) return;
  const L = festivosDelAnio(ipFestAnio), O = FESTIVOS_OFICIALES[ipFestAnio], sinCom = territorioFiscal() === 'general', hoyA = new Date().getFullYear();
  box.innerHTML = `
    <div class="ip-fest-cab"><label class="ip-sel"><span>${escapeHtml(gl({es:'Año', ca:'Any', en:'Year'}))}</span><select id="ip-fest-anio" onchange="ipFestAnio=+this.value;ipPintarFestivos()">${[...new Set([ipFestAnio, hoyA + 1, hoyA, hoyA - 1, hoyA - 2])].sort((a, b) => b - a).map(a => `<option${a === ipFestAnio ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
      <p class="pr-ayuda">${escapeHtml(!O ? gl({es:`La app no trae los festivos de ${ipFestAnio}. Añádelos a mano.`, ca:`L'app no porta els festius de ${ipFestAnio}. Afegeix-los a mà.`, en:`The app does not include the ${ipFestAnio} holidays. Add them by hand.`})
        : sinCom ? gl({es:'Solo salen los de toda España, porque falta tu comunidad. La fija GastroGoan: pídela. Mientras, añade los tuyos a mano.', ca:'Només surten els de tot Espanya, perquè falta la teva comunitat. La fixa GastroGoan: demana-la. Mentrestant, afegeix els teus a mà.', en:'Only Spain-wide ones are listed because your region is missing. GastroGoan sets it: ask for it. Meanwhile, add yours by hand.'})
        : gl({es:`Los de ${FISCAL_TERRITORIOS[territorioFiscal()]()}, según el BOE (${O.fuente}). Faltan las dos fiestas de tu municipio: añádelas.`, ca:`Els de ${FISCAL_TERRITORIOS[territorioFiscal()]()}, segons el BOE (${O.fuente}). Falten les dues festes del teu municipi: afegeix-les.`, en:`Those of ${FISCAL_TERRITORIOS[territorioFiscal()]()}, from the official gazette (${O.fuente}). Your town's two local holidays are missing: add them.`}))}</p></div>
    <div class="ip-fest-lista">${L.map(f => `<div class="ip-fest${f.on ? '' : ' is-no'}"><label><input type="checkbox"${f.on ? ' checked' : ''} ${f.oficial ? `onchange="ipFestivoPoner('${f.fecha}',this.checked,${f.op ? 'true' : 'false'})"` : `onchange="ipFestivoQuitar('${f.fecha}')"`}><span class="ip-fest-f">${escapeHtml(new Date(f.fecha + 'T12:00:00').toLocaleDateString(localeActual(), {weekday: 'short', day: 'numeric', month: 'short'}))}</span><span class="ip-fest-n">${escapeHtml(f.nombre)}${f.op ? ` <small>${escapeHtml(f.op)}</small>` : f.oficial ? '' : ` <small>${escapeHtml(gl({es:'añadido por ti', ca:'afegit per tu', en:'added by you'}))}</small>`}</span></label></div>`).join('')}</div>
    <div class="ip-fest-mas"><input type="date" id="ip-fest-fecha" aria-label="${escapeHtml(gl({es:'Fecha del festivo', ca:'Data del festiu', en:'Holiday date'}))}" min="${ipFestAnio}-01-01" max="${ipFestAnio}-12-31"><input type="text" id="ip-fest-nombre" maxlength="60" placeholder="${escapeHtml(gl({es:'Nombre de la fiesta local', ca:'Nom de la festa local', en:'Local holiday name'}))}" aria-label="${escapeHtml(gl({es:'Nombre', ca:'Nom', en:'Name'}))}"><button type="button" class="btn btn-fino" onclick="ipFestivoAnadir()"><i class="ti ti-plus"></i> ${escapeHtml(gl({es:'Añadir festivo', ca:'Afegir festiu', en:'Add holiday'}))}</button></div>`;
}
// Los festivos se guardan al tocarlos (no esperan al botón Guardar): marcar uno es una decisión suelta.
function ipFestivos(){ if(!DB.business.festivos) DB.business.festivos = {}; return DB.business.festivos; }
function ipFestivoPoner(fecha, on, opcional){ if(!isOwnerSession()) return; const F = ipFestivos(); if(on === !opcional) delete F[fecha]; else F[fecha] = !!on; saveDB(); ipPintarFestivos(); }
function ipFestivoQuitar(fecha){ if(!isOwnerSession()) return; delete ipFestivos()[fecha]; saveDB(); ipPintarFestivos(); }
function ipFestivoAnadir(){
  if(!isOwnerSession()) return;
  const f = (document.getElementById('ip-fest-fecha') || {}).value, n = ((document.getElementById('ip-fest-nombre') || {}).value || '').trim();
  if(!f){ showToast(gl({es:'Pon la fecha del festivo.', ca:'Posa la data del festiu.', en:'Enter the holiday date.'})); return; }
  if(festivosDelAnio(+f.slice(0, 4)).some(x => x.fecha === f && x.on)){ showToast(gl({es:'Ese día ya es festivo.', ca:'Aquest dia ja és festiu.', en:'That day is already a holiday.'})); return; }
  ipFestivos()[f] = n || gl({es:'Fiesta local', ca:'Festa local', en:'Local holiday'}); saveDB(); ipFestAnio = +f.slice(0, 4); ipPintarFestivos();
}

/* ───────── Pasar horas extra y pluses a la nómina del mes ───────── */
/* La nómina de Gestión Económica ya sabía llevar extras (g.extrasMes['AAAA-MM'], con su cotización y su 111): hasta hoy había que teclearlos. Aquí se ve lo que sale de los
   fichajes, se puede retocar y se guarda. Lo que queda escrito en las casillas es lo que queda en la nómina: no suma a escondidas a lo que hubiera. */
function openPlusesNomina(){
  if(!isOwnerSession() || !ipVista) return;
  const r = ipRango(), ym = ipClave(r.desde), anio = +ym.slice(0, 4);
  if(geIsDateClosed(ym + '-01')){ showToast(gl({es:'Ese mes está cerrado en Tesorería: su nómina no se puede tocar.', ca:'Aquest mes està tancat a Tresoreria: la seva nòmina no es pot tocar.', en:'That month is closed in Treasury: its payroll cannot be changed.'}), 6000); return; }
  ipVolverA = ipVista;
  const cfg = ipPlusesCfg(), X = fichCalcular(0, 0, true, {dias: ipDias(r), emps: ipPlantilla(r, ipVista.area)}).empleados.filter(x => !x.e.borrado), con = X.filter(x => ipNominaDe(x.e)), sin = X.filter(x => !ipNominaDe(x.e));
  const campo = (id, k, lbl, v, step) => `<label class="ip-sel"><span>${escapeHtml(lbl)}</span><input type="number" id="ip-n-${k}-${id}" min="0" step="${step}" inputmode="decimal" value="${v > 0 ? v : ''}" placeholder="0"></label>`;
  const falta = con.flatMap(x => ipPluses(x.resumen, x.e, anio, cfg).falta);
  openModal(`
    <div class="idr-modal"></div>
    <div class="modal-header"><h3><i class="ti ti-cash"></i> ${escapeHtml(gl({es:'Pasar a la nómina de ', ca:'Passar a la nòmina de ', en:'Send to payroll: '}) + r.txt)}</h3><button class="modal-close" onclick="closeModal()" aria-label="${escapeHtml(t('common.close'))}">&times;</button></div>
    <p class="ip-desc">${escapeHtml(gl({es:'Lo que dejes escrito aquí es lo que queda en la nómina de ese mes. Cuenta en tu Cuenta de Resultados y en el Modelo 111.', ca:'El que deixis escrit aquí és el que queda a la nòmina d\'aquest mes. Compta al teu Compte de Resultats i al Model 111.', en:'What you leave here is what stays in that month\'s payroll. It counts in your Profit and Loss and in Form 111.'}))}</p>
    ${r.hasta >= todayStr() ? `<p class="ip-nota"><i class="ti ti-alert-triangle"></i> ${escapeHtml(gl({es:'El mes no ha acabado: vuelve a pasarlo cuando termine.', ca:'El mes no ha acabat: torna-ho a passar quan s\'acabi.', en:'The month is not over: send it again when it ends.'}))}</p>` : ''}
    ${falta.length ? `<p class="ip-nota"><i class="ti ti-alert-triangle"></i> ${escapeHtml(ipFaltaTxt(falta))}</p>` : ''}
    <div id="ip-nominas" data-gg-form data-ym="${ym}">${con.map(x => {
      const P = ipPluses(x.resumen, x.e, anio, cfg), ex = P.lineas[0], pl = P.lineas.slice(1), plus = Math.round(pl.reduce((s, l) => s + (l.importe || 0), 0) * 100) / 100, ya = ((ipNominaDe(x.e).extrasMes || {})[ym]) || null;
      return `<div class="ip-nom" data-emp="${x.e.id}"><label class="ip-nom-q"><input type="checkbox" id="ip-n-si-${x.e.id}" checked><b>${escapeHtml(x.e.name)}</b></label>
        <div class="ip-nom-c">${campo(x.e.id, 'h', gl({es:'Horas extra', ca:'Hores extra', en:'Overtime hours'}), ex.h, '0.01')}${campo(x.e.id, 'p', gl({es:'€ por hora', ca:'€ per hora', en:'€ per hour'}), ex.precio || (ya ? parseFloat(ya.precioHora) || 0 : 0), '0.01')}${campo(x.e.id, 'x', gl({es:'Pluses en €', ca:'Plusos en €', en:'Bonuses in €'}), plus, '0.01')}</div>
        <p class="pr-ayuda">${pl.filter(l => l.importe).map(l => escapeHtml(`${ipPlusNombre(l.k)}: ${fmtDuracion(l.h)} × ${fmtMoney(l.precio)} = ${fmtMoney(l.importe)}`)).join('<br>') || escapeHtml(gl({es:'Sin pluses este mes.', ca:'Sense plusos aquest mes.', en:'No bonuses this month.'}))}${ya ? '<br>' + escapeHtml(gl({es:'Ahora en la nómina: ', ca:'Ara a la nòmina: ', en:'Now in payroll: '}) + `${fmtNum(parseFloat(ya.horas) || 0)} h × ${fmtMoney(parseFloat(ya.precioHora) || 0)} + ${fmtMoney(parseFloat(ya.plusCot) || 0)}` + gl({es:'. Se sustituye.', ca:'. Se substitueix.', en:'. It will be replaced.'})) : ''}</p></div>`; }).join('') || `<div class="empty"><i class="ti ti-cash-off"></i>${escapeHtml(gl({es:'Nadie tiene la nómina automática puesta en Gastos Fijos.', ca:'Ningú no té la nòmina automàtica posada a Despeses Fixes.', en:'Nobody has automatic payroll set in Fixed Costs.'}))}</div>`}</div>
    ${sin.length && con.length ? `<p class="ip-nota"><i class="ti ti-info-circle"></i> ${escapeHtml(gl({es:'Sin nómina automática en Gastos Fijos: ', ca:'Sense nòmina automàtica a Despeses Fixes: ', en:'No automatic payroll in Fixed Costs: '}) + sin.map(x => x.e.name).join(', ') + '.')}</p>` : ''}
    <p class="ip-nota">${escapeHtml(gl({es:'Los pluses se apuntan como que cotizan, que es lo habitual. Si alguno no cotiza, tu gestoría te lo dirá y lo cambias en su gasto fijo.', ca:'Els plusos s\'apunten com que cotitzen, que és l\'habitual. Si algun no cotitza, la teva gestoria t\'ho dirà i ho canvies a la seva despesa fixa.', en:'Bonuses are entered as subject to social security, the usual case. If one is not, your accountant will tell you and you can change it in their fixed cost.'}))}</p>
    <div class="modal-footer"><button type="button" class="btn btn-fino" onclick="ipCerrarConfig()">${escapeHtml(t('common.cancel'))}</button>${con.length ? `<button type="button" class="btn btn-fino is-on" onclick="savePlusesNomina()"><i class="ti ti-check"></i> ${escapeHtml(gl({es:'Pasar a la nómina', ca:'Passar a la nòmina', en:'Send to payroll'}))}</button>` : ''}</div>`);
}
function savePlusesNomina(){
  if(!isOwnerSession()) return;
  const box = document.getElementById('ip-nominas'), ym = box && box.dataset.ym; if(!ym || geIsDateClosed(ym + '-01')) return;
  const num = id => Math.max(0, parseFloat((document.getElementById(id) || {}).value) || 0), cambios = [], sinPrecio = [];
  box.querySelectorAll('.ip-nom').forEach(f => {
    const id = +f.dataset.emp, e = DB.employees.find(x => x.id === id), g = e && ipNominaDe(e);
    if(!g || !document.getElementById('ip-n-si-' + id).checked) return;
    const h = num('ip-n-h-' + id), p = num('ip-n-p-' + id), x = num('ip-n-x-' + id), ya = (g.extrasMes || {})[ym] || {};
    if(h > 0 && !(p > 0)) sinPrecio.push(e.name);
    cambios.push([g, {horas: h, precioHora: p, plusCot: x, plusNoCot: parseFloat(ya.plusNoCot) || 0}]);
  });
  if(sinPrecio.length){ showToast(gl({es:'Falta el precio de la hora extra de ', ca:'Falta el preu de l\'hora extra de ', en:'Missing overtime price for '}) + sinPrecio.join(', ') + '.', 5000); return; }
  if(!cambios.length){ showToast(gl({es:'No has marcado a nadie.', ca:'No has marcat ningú.', en:'Nobody is ticked.'})); return; }
  cambios.forEach(([g, v]) => { const m = {...(g.extrasMes || {})}; if(v.horas > 0 || v.plusCot > 0 || v.plusNoCot > 0) m[ym] = v; else delete m[ym]; g.extrasMes = m; });
  saveDB();
  showToast(gl({es:`Nómina actualizada: ${cambios.length} ${cambios.length === 1 ? 'persona' : 'personas'}`, ca:`Nòmina actualitzada: ${cambios.length} ${cambios.length === 1 ? 'persona' : 'persones'}`, en:`Payroll updated: ${cambios.length} ${cambios.length === 1 ? 'person' : 'people'}`}));
  ipCerrarConfig();
}
