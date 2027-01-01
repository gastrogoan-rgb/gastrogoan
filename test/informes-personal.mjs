// 1/01/2027 · Informes de personal (js/informes-personal.js). Un hostelero pidió imprimir los fichajes de un empleado con totales, retrasos y horas de más y de menos, por el
// periodo que elija, y un informe de bajas, vacaciones, nocturnas y pluses de domingos y festivos.
// Cuentas hechas a mano (negocio en Madrid, noviembre de 2026, ya pasado):
//   Ana · sáb 14: turno 18-02, ficha 18:00-02:00 → 8 h · noche 22→02 = 4 · de domingo 15 (00→02) = 2
//       · dom 15: turno 12-20, ficha 12:30-21:30 → 9 h · +1 h · 30 min tarde · domingo 9
//       · lun 2 (festivo en Madrid): turno 10-18, ficha 10-17 → 7 h · −1 h · festivo 7
//     = 3 días · 24 h · previstas 24 · de más 1 · de menos 1 · 1 retraso de 30 min · noche 4 · domingo 11 · festivo 7. Por inicio de turno: domingo 9.
//   Bea · jue 24 dic: 20:00-03:00 → noche 5 · festivo (Navidad) 3
//   Hora normal de Ana: 1.500 € × 14 pagas ÷ 1.750 h = 12 €. Extra +25 % = 15 € · domingo 50 % = 6 € · noche 2 € · festivo 3 €
//     → 1×15 = 15 · 4×2 = 8 · 11×6 = 66 · 7×3 = 21 · total 110 €
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.emulateTimezone('Europe/Madrid');
await page.setViewport({width:1280, height:900});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'INFPER001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const casi = (a, b, q) => assert.ok(Math.abs(a - b) < 0.005, `${q}: ${a} y a mano ${b}`);
const ev = (f, ...a) => page.evaluate(f, ...a);
await ev(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas', cif:'B00000000', territorio:'madrid', formaJuridica:'sl'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  editUnlocked = true;
  const iso = (f, h, mas) => { const d = new Date(`${f}T${h}:00`); if(mas) d.setDate(d.getDate() + 1); return d.toISOString(); };
  window.__F = (id, emp, f, e, s, mas) => ({id, employeeId:emp, fecha:f, entrada:iso(f, e), salida: s ? iso(f, s, mas) : null});
  window.__T = (id, emp, fecha, tipo, entrada, salida) => ({id, employeeId:emp, fecha, tipo, entrada:entrada||'', salida:salida||''});
  window.__sembrar = () => {
    DB.employees = [{id:1, name:'Ana Pérez', rol:'Cocinera', area:'cocina', dni:'00000000T', pin:'1234', vacationDaysPerYear:30, active:true}, {id:2, name:'Bea Ruiz', rol:'Camarera', area:'sala', pin:'1234', active:true}];
    DB.turnos = [__T(1,1,'2026-11-14','T','18:00','02:00'), __T(2,1,'2026-11-15','M','12:00','20:00'), __T(3,1,'2026-11-02','M','10:00','18:00'), __T(4,2,'2026-12-24','T','20:00','03:00')];
    DB.fichajes = [__F(1,1,'2026-11-14','18:00','02:00',1), __F(2,1,'2026-11-15','12:30','21:30'), __F(3,1,'2026-11-02','10:00','17:00'), __F(4,2,'2026-12-24','20:00','03:00',1)];
    DB.vacationRequests = []; DB.fichajeFirmas = []; DB.business.pluses = undefined; DB.business.festivos = {}; DB.ge.fijos = []; DB.ge.cierres = [];
    window.__mes = (id, a, m) => { ipPer = {tipo:'mes', anio:a, mes:m, tri:0, desde:'', hasta:''}; return ipDatos(DB.employees.find(e => e.id === id), ipRango()).resumen; };
  };
  __sembrar(); saveDB(); currentFolder = 'cocina'; horariosTab = 'fichajes'; fichAnio = 2026; fichMesN = 10; navigate('horarios');
});
await esperar(500);

await caso('Festivos del BOE: cada comunidad suma 12 en 2026 y en 2027 (Canarias 11, más la de cada isla), sin fechas repetidas ni de otro año', async () => {
  const r = await ev(() => { const out = []; for(const a of [2026, 2027]) for(const t of Object.keys(FISCAL_TERRITORIOS)){ if(t === 'general') continue; const L = FESTIVOS_OFICIALES[a].dias.filter(d => d.en === '*' || d.en.includes(t)), fijos = L.filter(d => !d.op); out.push([a, t, new Set(fijos.map(d => d.fecha)).size, fijos.length, L.every(d => d.fecha.startsWith(a + '-'))]); } return out; });
  r.forEach(([a, t, n, total, ok]) => { assert.ok(ok); assert.equal(n, total, `${t} ${a} repetidos`); assert.equal(n, t === 'canarias' ? 11 : t === 'ceuta_melilla' ? (a === 2026 ? 10 : 11) : 12, `${t} ${a}: ${n}`); });
  const nac = await ev(() => [2026, 2027].map(a => FESTIVOS_OFICIALES[a].dias.filter(d => d.en === '*').length)); assert.deepEqual(nac, [8, 9]);
});
await caso('Ana, noviembre: 24 h, 24 previstas, 1 de más, 1 de menos, 30 min tarde, 4 de noche, 11 de domingo y 7 de festivo', async () => {
  const R = await ev(() => __mes(1, 2026, 10));
  assert.equal(R.diasFichados, 3); casi(R.horas, 24, 'horas'); casi(R.previstas, 24, 'previstas'); casi(R.extra, 1, 'de más'); casi(R.horasMenos, 1, 'de menos');
  assert.deepEqual([R.tarde, R.minTarde, R.peorTarde, R.menos], [1, 30, 30, 1]); casi(R.noche, 4, 'noche'); casi(R.domingo, 11, 'domingo'); casi(R.festivo, 7, 'festivo');
});
await caso('Contando por el día en que empieza el turno, el sábado hasta las 2:00 no da horas de domingo (9 en vez de 11); la noche no cambia', async () => {
  const R = await ev(() => { DB.business.pluses = {criterio:'inicio'}; const x = __mes(1, 2026, 10); DB.business.pluses = undefined; return x; });
  casi(R.domingo, 9, 'domingo'); casi(R.festivo, 7, 'festivo'); casi(R.noche, 4, 'noche');
});
await caso('Nochebuena de 20:00 a 3:00: 5 h de noche y 3 de Navidad. La noche del cambio de hora (24/10) tiene 9 h de noche, no 8', async () => {
  const R = await ev(() => __mes(2, 2026, 11)); casi(R.noche, 5, 'noche'); casi(R.festivo, 3, 'festivo'); casi(R.domingo, 0, 'domingo');
  const c = await ev(() => fichHorasEspeciales(__F(9, 1, '2026-10-24', '22:00', '06:00', 1), fichEspecialesCfg(['2026-10-24']))); casi(c.noche, 9, 'noche del cambio'); casi(c.domingo, 7, 'domingo del cambio');
});
await caso('Una fiesta local en domingo cuenta como festivo y NO además como domingo; un festivo oficial desmarcado deja de contar', async () => {
  const r = await ev(() => { DB.business.festivos = {'2026-11-15':'Fiesta local', '2026-11-02':false}; const x = __mes(1, 2026, 10); DB.business.festivos = {}; return x; });
  casi(r.festivo, 11, 'festivo'); casi(r.domingo, 0, 'domingo');
});
await caso('Sin comunidad puesta solo valen los de toda España: el 2 de noviembre de Madrid no', async () => {
  const r = await ev(() => { DB.business.territorio = ''; const x = __mes(1, 2026, 10); DB.business.territorio = 'madrid'; return x.festivo; }); casi(r, 0, 'festivo');
});
await caso('Por año y por fechas: 2026 entero de Ana es lo mismo que noviembre; del 14 al 15, 17 h. Y el mes a mes suma lo mismo que el total', async () => {
  const r = await ev(() => { const e = DB.employees[0], d = p => { ipPer = p; return ipDatos(e, ipRango()); }; const a = d({tipo:'anio', anio:2026}), f = d({tipo:'fechas', desde:'2026-11-15', hasta:'2026-11-14'}), t = d({tipo:'tri', anio:2026, tri:3}); const m = ipPorMes(a.dias); return {a: a.resumen, f: f.resumen.horas, t: t.resumen.horas, m}; });
  casi(r.a.horas, 24, 'año'); casi(r.f, 17, 'fechas (aunque se pongan al revés)'); casi(r.t, 24, 'trimestre');
  assert.deepEqual(r.m.map(x => x[0]), ['2026-11']); ['horas','previstas','extra','horasMenos','tarde','minTarde','noche','domingo','festivo'].forEach(k => casi(r.m[0][1][k], r.a[k], 'mes a mes ' + k));
});
await caso('Las vacaciones y bajas puestas a mano en el calendario ya cuentan, sin contar dos veces las aprobadas', async () => {
  const r = await ev(() => { DB.turnos.push(__T(20,1,'2026-11-20','V'), __T(21,1,'2026-11-21','V'), __T(22,1,'2026-11-22','V'), __T(23,1,'2026-11-25','B')); DB.vacationRequests = [{id:1, employeeId:1, fromDate:'2026-11-21', toDate:'2026-11-23', status:'approved'}, {id:2, employeeId:1, fromDate:'2026-12-28', toDate:'2026-12-29', status:'pending'}];
    const e = DB.employees[0], R = __mes(1, 2026, 10), v = ipVacacionesDe(e, 2026), b = ipBajas(e, {desde:'2026-11-01', hasta:'2026-11-30'}), rg = ipRangos(vacacionesDias(1, '2026-11-01', '2026-11-30')); return {vac: R.vacaciones, baja: R.baja, v, b, rg}; });
  assert.equal(r.vac, 4); assert.equal(r.baja, 1); assert.deepEqual([r.v.total, r.v.hechas + r.v.puestas, r.v.pedidas, r.v.quedan], [30, 4, 2, 24]); assert.equal(r.b.length, 1); assert.equal(r.b[0].dias, 1); assert.deepEqual(r.rg.map(x => x.n), [4]);
  await ev(() => __sembrar());
});
await caso('Bajas: recortadas al periodo; una abierta cuenta hasta hoy; el tipo solo sale en el informe del dueño, nunca en el papel del empleado', async () => {
  const r = await ev(() => { DB.employees[0].bajas = [{id:1, desde:'2026-10-25', hasta:'2026-11-05', tipo:'enfermedad'}, {id:2, desde:'2026-12-20', hasta:'', tipo:'accidente'}]; const e = DB.employees[0];
    const n = ipBajas(e, {desde:'2026-11-01', hasta:'2026-11-30'}), d = ipBajas(e, {desde:'2026-12-01', hasta:'2026-12-31'}); ipPer = {tipo:'mes', anio:2026, mes:10}; const R = ipRango(), papel = ipHojaEmpleado(e, ipDatos(e, R), R, {dias:true, corr:true, firma:true}); delete DB.employees[0].bajas; return {n, d, papel, hoy: todayStr()}; });
  assert.deepEqual(r.n.map(x => x.dias), [5]); assert.deepEqual(r.d.map(x => [x.dias, x.hasta]), [[r.hoy > '2026-12-31' ? 12 : +r.hoy.slice(8) - 19, '']]); assert.match(r.n[0].tipo, /enfermedad/);
  assert.ok(/<b>Baja<\/b>/.test(r.papel), 'falta la baja en el papel'); assert.ok(!/enfermedad|accidente|médica/i.test(r.papel), 'el papel del empleado dice el tipo de baja');
});
await caso('Pluses: horas × precio cuadra línea a línea y suma 110 €; sin precio puesto no se inventa nada y se dice', async () => {
  const r = await ev(() => { const e = DB.employees[0], R = __mes(1, 2026, 10), sin = ipPluses(R, e, 2026);
    DB.ge.fijos = [{id:11, categoria:'PERSONAL', autoCalc:true, employeeId:1, nombre:'ANA', importe:1200, sueldoBruto:1500, pagas:14, jornada:100, ssPct:32.15, ssTrabPct:6.5, irpfPct:5}];
    DB.business.pluses = {extra:{v:25,m:'pct'}, domingo:{v:50,m:'pct'}, noche:{v:2,m:'eur'}, festivo:{v:3,m:'eur'}}; const sinHoras = ipPluses(R, e, 2026); DB.business.pluses.horasAnio = 1750; const con = ipPluses(R, e, 2026);
    DB.ge.fijos[0].jornada = 50; DB.ge.fijos[0].sueldoBruto = 750; const media = ipPrecioHora(e, 2026, ipPlusesCfg()); DB.ge.fijos[0].jornada = 100; DB.ge.fijos[0].sueldoBruto = 1500; return {sin, sinHoras, con, media}; });
  assert.equal(r.sin.total, 0); assert.ok(r.sin.falta.includes('precio')); assert.ok(r.sinHoras.falta.includes('hora'));
  assert.deepEqual(Object.fromEntries(r.con.lineas.map(l => [l.k, [l.h, l.precio, l.importe]])), {extra:[1,15,15], noche:[4,2,8], domingo:[11,6,66], festivo:[7,3,21]}); assert.equal(r.con.total, 110); casi(r.media, 12, 'hora a media jornada');
});
await caso('Pasar a la nómina: quedan 1 h a 15 € y 95 € de pluses en ESE mes, se respetan los que no cotizan, y el coste del mes sube; un mes cerrado no se toca', async () => {
  const r = await ev(async () => { const g = DB.ge.fijos[0]; g.extrasMes = {'2026-11':{horas:9, precioHora:1, plusCot:9, plusNoCot:40}, '2026-10':{horas:2, precioHora:10, plusCot:0, plusNoCot:0}}; DB.ge.fijos = [g];
    openInformesEquipo('horas'); ipPer = {tipo:'mes', anio:2026, mes:10}; ipRepintar(); openPlusesNomina(); const avisa = /Ahora en la nómina/.test(document.getElementById('ip-nominas').innerText), nadieMas = document.querySelectorAll('.ip-nom').length; savePlusesNomina();
    const x = JSON.parse(JSON.stringify(DB.ge.fijos[0].extrasMes)), coste = geExtrasItemMes(DB.ge.fijos[0], 2026, 10).total, volvio = !!document.getElementById('ip-tabla');
    const antes = JSON.stringify(DB.ge.fijos[0].extrasMes); DB.ge.cierres = ['2026-11']; const cerrado = geIsDateClosed('2026-11-01'); openPlusesNomina(); const abrio = !!document.getElementById('ip-nominas'); DB.ge.cierres = []; closeModal(); return {x, coste, volvio, avisa, nadieMas, cerrado, abrio, igual: antes === JSON.stringify(DB.ge.fijos[0].extrasMes)}; });
  assert.deepEqual(r.x['2026-11'], {horas:1, precioHora:15, plusCot:95, plusNoCot:40}); assert.equal(r.x['2026-10'].horas, 2); assert.equal(r.coste, 150); assert.ok(r.volvio && r.avisa); assert.equal(r.nadieMas, 1);
  assert.ok(r.cerrado, 'la prueba no llegó a cerrar el mes'); assert.ok(!r.abrio && r.igual, 'dejó tocar un mes cerrado');
});
await caso('Desde la ficha: «Informe de horas» y, en «Últimos fichajes», «Imprimir o descargar»; se elige periodo y las cifras cambian sin perder lo marcado', async () => {
  const r = await ev(async () => { openEmployeePersonalCard(1); const b1 = [...document.querySelectorAll('#modal-box button')].some(b => /Informe de horas/.test(b.innerText)); openFichajeHistoryModal(1); const b = [...document.querySelectorAll('#modal-box button')].find(b => /Imprimir o descargar/.test(b.innerText)); b.click();
    const ini = [ipPer.tipo, ipPer.anio, ipPer.mes], c1 = document.getElementById('ip-cifras').innerText; document.getElementById('ip-op-firma').click(); [...document.querySelectorAll('.ip-chips .btn')][2].click(); const c2 = document.getElementById('ip-cifras').innerText, firma = document.getElementById('ip-op-firma').checked; return {b1, ini, c1, c2, firma, anio: !!document.getElementById('ip-anio'), mes: !!document.getElementById('ip-mes')}; });
  assert.ok(r.b1); assert.deepEqual(r.ini, ['mes', 2026, 10], 'no abre en el último mes con fichajes'); assert.match(r.c1, /24h 00m/); assert.match(r.c2, /24h 00m/); assert.equal(r.firma, false); assert.ok(r.anio && !r.mes);
});
await caso('El papel: cabecera con empresa, CIF y DNI; los tres días, el retraso, el festivo con su nombre y las firmas; sin euros si no se marcan', async () => {
  const r = await ev(() => { const e = DB.employees[0]; ipPer = {tipo:'mes', anio:2026, mes:10}; const R = ipRango(), x = ipDatos(e, R), t = o => { const d = document.createElement('div'); d.innerHTML = ipHojaEmpleado(e, x, R, o); return d.innerText.replace(/\s+/g, ' '); }; return {a: t({dias:true, corr:true, firma:true}), b: t({dias:false, corr:false, firma:false, eur:true})}; });
  for(const q of ['Bar de Pruebas', 'B00000000', '00000000T', 'noviembre de 2026', '18:00-02:00', 'Tarde 30 min', 'Festivo: Lunes siguiente a Todos los Santos', '24h 00m', 'La empresa', 'El empleado, recibido: Ana Pérez']) assert.ok(r.a.includes(q), 'falta «' + q + '»: ' + r.a.slice(0, 900));
  assert.ok(!r.a.includes('€'), 'salen euros sin pedirlos'); assert.ok(!r.b.includes('18:00-02:00') && !r.b.includes('La empresa')); assert.match(r.b, /110,00/); assert.match(r.b, /Estimación/);
});
await caso('Informes del equipo: los cinco se pintan, el de horas suma bien y el papel de «una hoja por empleado» lleva una por persona', async () => {
  const r = await ev(async () => { const out = {}; const orig = window.printReportWindow; let papel = ''; window.printReportWindow = (t, b) => { papel = b; }; openInformesEquipo('horas'); ipPer = {tipo:'anio', anio:2026}; for(const k of Object.keys(IP_TIPOS)){ ipTipo(k); out[k] = document.getElementById('modal-box').innerText.length; papel = ''; ipImprimirEquipo(); out[k + 'P'] = papel.length; if(k === 'fichas') out.hojas = (papel.match(/class="ip-hoja"/g) || []).length; } ipTipo('horas'); out.total = [...document.querySelectorAll('.ip-tb tr.sub td')].map(x => x.innerText.trim()); ipTipo('puntualidad'); out.punt = [...document.querySelectorAll('.ip-tb tbody tr')][0].innerText.replace(/\s+/g, ' '); window.printReportWindow = orig; return out; });
  for(const k of ['horas','vacaciones','bajas','puntualidad','fichas']) assert.ok(r[k] > 100 && r[k + 'P'] > 100, k); assert.equal(r.hojas, 2); assert.equal(r.total[2], '31h 00m'); assert.equal(r.total[7], '9h 00m'); assert.equal(r.total[9], '10h 00m'); assert.match(r.punt, /Ana Pérez 3 67 % 1 30 min 30 min/);
});
await caso('Excel: se genera para el empleado y para los cinco informes, con las horas como números; el fichaje de quien se borró sigue saliendo con su nombre', async () => {
  const r = await ev(() => { const g = []; const orig = window.guardarArchivo; window.guardarArchivo = (b, n) => g.push([n, b.size]); DB.fichajes.push({...__F(30, 99, '2026-11-10', '09:00', '13:00'), empleadoNombre:'Leo Antiguo', empleadoDni:'11111111H'}); openInformeEmpleado(1); ipExcelEmpleado(); openInformesEquipo('horas'); ipPer = {tipo:'mes', anio:2026, mes:10}; for(const k of Object.keys(IP_TIPOS)){ ipTipo(k); ipExcelEquipo(); } const T = ipTabla('horas', ipRango(), '', {}); window.guardarArchivo = orig; const H = ipHojasEmpleado(DB.employees[0], ipDatos(DB.employees[0], ipRango()), ipRango(), {dias:true}); DB.fichajes.pop(); return {g, leo: T.filas.find(f => /Leo/.test(f[0])), horas: H[1].filas[3][4]}; });
  assert.equal(r.g.length, 6); assert.ok(r.g.every(x => x[1] > 1500 && /\.xlsx$/.test(x[0])), JSON.stringify(r.g)); assert.ok(r.leo && r.leo[2].h === 4, 'no sale el borrado'); assert.equal(typeof r.horas, 'number');
});
await caso('Pluses y festivos: se guarda lo escrito; en % sin horas de convenio no deja; la fiesta local se añade y se quita', async () => {
  const r = await ev(() => { __sembrar(); openPlusesConfig(); document.getElementById('ip-p-noche').value = '25'; document.getElementById('ip-m-noche').value = 'pct'; savePlusesConfig(); const antes = DB.business.pluses; document.getElementById('ip-horas-anio').value = '1780';
    document.getElementById('ip-fest-fecha').value = ipFestAnio + '-08-19'; document.getElementById('ip-fest-nombre').value = 'Feria <b>x</b>'; ipFestivoAnadir(); const f1 = festivosDelAnio(ipFestAnio).some(x => x.fecha === ipFestAnio + '-08-19' && !x.oficial), inj = !!document.querySelector('.ip-fest-n b'), sigue = document.getElementById('ip-p-noche').value; ipFestivoQuitar(ipFestAnio + '-08-19'); const f2 = festivosDelAnio(ipFestAnio).some(x => x.fecha === ipFestAnio + '-08-19'); ipFestivoPoner(ipFestAnio + '-01-06', false, false); const off = festivosMapa([ipFestAnio])[ipFestAnio + '-01-06']; savePlusesConfig(); return {antes: !!antes, p: DB.business.pluses, f1, f2, inj, sigue, off: !!off, cerrada: !document.getElementById('ip-p-noche')}; });
  assert.ok(!r.antes); assert.deepEqual(r.p.noche, {v:25, m:'pct'}); assert.equal(r.p.horasAnio, 1780); assert.ok(!('domingo' in r.p)); assert.ok(r.f1 && !r.f2 && !r.inj && !r.off && r.cerrada); assert.equal(r.sigue, '25');
});
await caso('Un empleado saca SU informe (sin euros) y no el de un compañero, ni los del equipo, ni los pluses', async () => {
  const r = await ev(() => { __sembrar(); const s = localStorage.getItem('gastrogoan_access_session'); setAccessSession({type:'employee', employeeId:1, area:'cocina'}); document.body.classList.remove('owner-session'); closeModal(); ipPinOk = null; openInformeEmpleado(2); const ajeno = !!document.getElementById('ip-cifras'); openInformesEquipo('bajas'); const equipo = !!document.querySelector('.ip-tipos'); openPlusesConfig(); const cfg = !!document.getElementById('ip-p-noche'); openInformeEmpleado(1); const mio = !!document.getElementById('ip-cifras'), eur = !!document.getElementById('ip-op-eur'); closeModal(); localStorage.setItem('gastrogoan_access_session', s); document.body.classList.add('owner-session'); return {ajeno, equipo, cfg, mio, eur}; });
  assert.deepEqual(r, {ajeno:false, equipo:false, cfg:false, mio:true, eur:false});
});
await caso('DNI en la ficha: se escribe y se guarda', async () => {
  const r = await ev(() => { __sembrar(); openEmployeeModal(2); document.getElementById('emp-dni').value = ' 22222222j '; saveEmployee(2); return DB.employees[1].dni; }); assert.equal(r, '22222222J');
});
await caso('7,999 h se lee «8h 00m» y no «7h 60m»', async () => { assert.equal(await ev(() => fmtDuracion(7.9999)), '8h 00m'); });
await caso('Un año de 25 personas (9.000 fichajes) se calcula en menos de 1,5 s', async () => {
  const ms = await ev(() => { DB.employees = Array.from({length:25}, (_, i) => ({id:100+i, name:'Persona ' + i, area:'cocina', active:true})); DB.turnos = []; DB.fichajes = []; let n = 1; for(let f = '2026-01-01'; f <= '2026-12-31'; f = addDaysStr(f, 1)) DB.employees.forEach(e => { DB.turnos.push(__T(n, e.id, f, 'M', '16:00', '00:30')); DB.fichajes.push(__F(n++, e.id, f, '16:05', '00:30', 1)); }); ipPer = {tipo:'anio', anio:2026}; const t = performance.now(); ipTabla('horas', ipRango(), '', {}); const d = performance.now() - t; __sembrar(); return d; });
  assert.ok(ms < 1500, Math.round(ms) + ' ms');
});
for(const w of [320, 360, 390, 768, 1280]) await caso(`A ${w} px ninguna de las ventanas se sale ni deja letra pequeña`, async () => {
  await page.setViewport({width:w, height:w < 700 ? 780 : 900}); await esperar(120);
  const r = await ev(async () => { const mal = [], mira = q => { const b = document.getElementById('modal-box'), c = b.querySelector('.modal-body'); if(c.scrollWidth > c.clientWidth + 1) mal.push(q + ' se sale ' + (c.scrollWidth - c.clientWidth)); b.querySelectorAll('input:not([type=checkbox]),select').forEach(i => { if(innerWidth < 700 && parseFloat(getComputedStyle(i).fontSize) < 16) mal.push(q + ' campo pequeño ' + i.id); }); b.querySelectorAll('.modal-body *').forEach(n => { if(n.children.length === 0 && n.textContent.trim() && n.offsetParent && parseFloat(getComputedStyle(n).fontSize) < 11) mal.push(q + ' letra ' + n.textContent.trim().slice(0, 20)); }); };
    openInformeEmpleado(1); mira('empleado'); ipPerTipo('fechas'); mira('fechas'); openInformesEquipo('horas'); ipPer = {tipo:'mes', anio:2026, mes:10}; for(const k of Object.keys(IP_TIPOS)){ ipTipo(k); mira(k); } openPlusesConfig(); mira('pluses'); DB.ge.fijos = [{id:11, categoria:'PERSONAL', autoCalc:true, employeeId:1, nombre:'ANA', importe:1200, sueldoBruto:1500, pagas:14}]; openInformesEquipo('horas'); ipPer = {tipo:'mes', anio:2026, mes:10}; openPlusesNomina(); mira('nómina'); closeModal(); return mal; });
  assert.deepEqual(r, []);
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(errs, []));
await browser.close();
console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ Sin errores');
process.exit(fallos ? 1 : 0);
