// PERSONAL Y LIMPIEZA EN LA VIDA REAL (25/12, segunda vuelta de la auditoría): turno partido (el segundo fichaje salía «llegó tarde +480 min», pedir la noche
// olvidada machacaba el mediodía, el arreglo pagaba el descanso), la salida que se olvida (bloqueaba la entrada del día siguiente y se cerraba con 25 h), propinas de un
// cierre pasada la medianoche (0 €), repartidor de noche, avisos de Sala que no llegaban, tareas del día 31 que desaparecían y el protocolo de cierre hecho a las 00:40.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T17:58:00').getTime() - R.now(); window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'FICHLM01', tenantId: ggBizTenantId('FICHLM01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
});
await p.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500));
await p.evaluate(async () => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  window.saveDB = () => {}; window.puedeCancelar = () => true; window.requestBusinessPinAction = (a, b, f) => f();
  const pl = (id, nombre, precio, x) => Object.assign({id, nombre, precio, recipeId: null, disponible: true}, x);
  window.__pon = () => {
    __hora('2026-12-16T17:58:00');
    DB.cartas = [
      {id: 1, nombre: 'Carta', area: 'cocina', secciones: [{id: 11, nombre: 'Entrantes', platos: [pl(100, 'Pan', 2)]}, {id: 12, nombre: 'Segundos', platos: [pl(102, 'Merluza', 14, {stock: 8}), pl(103, 'Hamburguesa', 10, {stock: 8, modificadores: [{id: 1, nombre: 'Queso', precio: 1}]})]}]},
      {id: 2, nombre: 'Bebidas', area: 'sala', secciones: [{id: 21, nombre: 'Barra', platos: [pl(201, 'Caña', 3), pl(202, 'Albariño', 18, {stock: 6})]}]}];
    DB.activeCartaIds = [1, 2]; DB.tables = [{id: 1, name: '1', zona: 'sala', seats: 4}]; DB.promos = []; DB.voidLog = []; DB.unmatchedOnlinePayments = [];
    DB.menus = [{id: 7, nombre: 'Menú del día', precio: 15, stock: 20, disponible: true, grupos: [{id: 1, nombre: 'Bebida', bebida: true, opciones: [{id: 1, nombre: 'Agua'}]}, {id: 2, nombre: 'Primero', opciones: [{id: 2, nombre: 'Ensalada'}]}, {id: 3, nombre: 'Segundo', opciones: [{id: 3, nombre: 'Lubina', stock: 5}]}]}];
  };
  window.__orden = x => { const o = Object.assign({id: 1, tableId: 1, tipo: 'mesa', status: 'abierta', items: [], tandas: [], pax: 2, createdAt: new Date().toISOString(), date: todayStr()}, x); DB.tpvOrders = [o]; return o; };
  window.__menu = () => { openMenuConfigModal(1, 7); confirmAddMenuToOrder(1, 7); };
  window.__fila = o => o.items.map(l => `${l.qty}×${l.name}@${l.price}`).join(' | ');
  window.__plato = id => findCartaPlatoById(id);
});
let fallos = 0; const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f);
await ev(() => {
  window.__I = (f, h) => new Date(`${f}T${h}:00`).toISOString();
  window.__F = (id, emp, f, e, s, fs) => ({id, employeeId: emp, fecha: f, entrada: __I(f, e), salida: s ? __I(fs || f, s) : null});
  window.__P = (id, emp, fecha) => ({id, employeeId: emp, fecha, tipo: 'P', entrada: '12:00', salida: '16:00', entrada2: '20:00', salida2: '00:00'});
  window.isOwnerSession = () => true;   // el reloj falso caduca la sesión guardada: aquí se prueba al propietario
  window.__personal = hora => { __hora(hora); currentFolder = 'cocina'; editUnlocked = true; closeModal();
    DB.employees = [{id: 1, name: 'Ana Pérez', area: 'cocina', active: true, pin: 'x', pinChanged: true}, {id: 2, name: 'Bea Ruiz', area: 'sala', active: true, pin: 'x', pinChanged: true, esRepartidor: true}, {id: 3, name: 'Luis Gil', area: 'cocina', active: false, pin: 'x'}];
    DB.turnos = []; DB.fichajes = []; DB.fichajeSolicitudes = []; DB.vacationRequests = []; DB.cashClosures = []; DB.sales = []; DB.tpvOrders = []; };
  window.__inc = todos => fichCalcular(2026, 11, todos).incidencias.map(i => `${i.nombre.split(' ')[0]} ${i.fecha.slice(8)} ${i.tipo}`);
});

await caso('Turno partido bien fichado (12-16 y 20-00): ninguna incidencia', async () => {
  const r = await ev(() => { __personal('2026-12-16T10:00:00'); DB.turnos = [__P(1, 1, '2026-12-15')]; DB.fichajes = [__F(1, 1, '2026-12-15', '12:02', '16:00'), __F(2, 1, '2026-12-15', '20:03', '00:00', '2026-12-16')]; return __inc(); });
  assert.deepEqual(r, []);
});
await caso('Turno partido: quien llega tarde a la noche sí sale, con SU retraso (30 min)', async () => {
  const r = await ev(() => { DB.fichajes[1] = __F(2, 1, '2026-12-15', '20:30', '00:00', '2026-12-16'); return fichCalcular(2026, 11).incidencias.filter(i => i.tipo === 'tarde').map(i => i.detalle); });
  assert.equal(r.length, 1); assert.ok(/\+30 min/.test(r[0]), r[0]);
});
await caso('Turno partido sin fichar la noche: dice qué tramo falta y propone 20:00-00:00', async () => {
  const r = await ev(() => { DB.fichajes = [__F(1, 1, '2026-12-15', '12:00', '16:00')]; const C = fichCalcular(2026, 11).incidencias.filter(i => i.abierta); fichAbrirEditor(1, '2026-12-15', C[0].fichajeId);
    return {n: C.length, tipo: C[0].tipo, det: C[0].detalle, ent: document.getElementById('fich-ent').value, sal: document.getElementById('fich-sal').value, dos: !!document.getElementById('fich-ent2')}; });
  assert.deepEqual([r.n, r.tipo, r.ent, r.sal, r.dos], [1, 'sinfichar', '20:00', '00:00', false]); assert.ok(/20:00-00:00/.test(r.det));
});
await caso('Turno partido sin fichar nada: el editor trae los dos tramos y guarda 8 h (no 12)', async () => {
  const r = await ev(() => { closeModal(); DB.fichajes = []; fichAbrirEditor(1, '2026-12-15', null); const v = id => (document.getElementById(id) || {}).value; const campos = ['fich-ent', 'fich-sal', 'fich-ent2', 'fich-sal2'].map(v); fichGuardar();
    return {campos, n: DB.fichajes.length, h: DB.fichajes.reduce((a, f) => a + fichajeHoras(f), 0), inc: __inc().filter(x => !/corregido/.test(x))}; });
  assert.deepEqual(r.campos, ['12:00', '16:00', '20:00', '00:00']); assert.equal(r.n, 2); assert.equal(r.h, 8); assert.deepEqual(r.inc, []);
});
await caso('Pedir la noche olvidada NO machaca el fichaje del mediodía', async () => {
  const r = await ev(() => { closeModal(); DB.fichajes = [__F(1, 1, '2026-12-15', '12:00', '16:00')]; DB.fichajeSolicitudes = [{id: 9, employeeId: 1, fecha: '2026-12-15', entrada: '20:00', salida: '00:00', nota: 'me olvidé', status: 'pending'}]; fichResolverSolicitud(9, true);
    return {n: DB.fichajes.length, h: DB.fichajes.reduce((a, f) => a + fichajeHoras(f), 0), est: DB.fichajeSolicitudes[0].status}; });
  assert.deepEqual(r, {n: 2, h: 8, est: 'approved'});
});
await caso('Pedir la hora de salida olvidada corrige ESE fichaje, y dos fichajes que se pisan no se guardan', async () => {
  const r = await ev(() => { DB.fichajes = [__F(1, 1, '2026-12-15', '12:00', '16:00'), __F(2, 1, '2026-12-15', '20:05', null)]; DB.fichajeSolicitudes = [{id: 9, employeeId: 1, fecha: '2026-12-15', entrada: '20:05', salida: '23:35', nota: 'x', status: 'pending'}]; __hora('2026-12-16T18:00:00'); fichResolverSolicitud(9, true);
    const h = DB.fichajes.reduce((a, f) => a + fichajeHoras(f), 0), n = DB.fichajes.length; const pisa = fichAplicar(1, '2026-12-15', '15:00', '17:00', 'solicitud', 'x', null); return {n, h, pisa: pisa.ok, err: pisa.error}; });
  assert.equal(r.n, 2); assert.equal(r.h, 7.5); assert.equal(r.pisa, false); assert.ok(/12:00/.test(r.err));
});
await caso('Olvidó la salida anoche: hoy puede fichar la entrada, no suma 25 h, y se lo recuerda con su botón', async () => {
  const r = await ev(() => { __personal('2026-12-16T19:00:00'); DB.fichajes = [__F(1, 1, '2026-12-15', '18:00', null)]; const abierto = !!getOpenFichaje(1); const aviso = fichOlvidoHtml(1); doFichaje(1, 'entrada'); __hora('2026-12-16T23:00:00'); doFichaje(1, 'salida');
    fichSolicitar(1, '2026-12-15', '18:00'); return {abierto, aviso: /no fichaste la salida/.test(aviso), n: DB.fichajes.length, viejo: DB.fichajes[0].salida, h: Math.round(DB.fichajes.reduce((a, f) => a + fichajeHoras(f), 0) * 10) / 10, dia: document.getElementById('fsol-fecha').value, ent: document.getElementById('fsol-ent').value}; });
  assert.deepEqual(r, {abierto: false, aviso: true, n: 2, viejo: null, h: 4, dia: '2026-12-15', ent: '18:00'});
});
await caso('Aviso de 12 h de descanso: no salta al volver por la noche; sí si ayer salió a las 00:30 y hoy entra a las 9', async () => {
  const r = await ev(() => { __personal('2026-12-16T20:00:00'); DB.fichajes = [__F(1, 1, '2026-12-16', '12:00', '16:00')]; const partido = checkDescansoWarning(1); __hora('2026-12-16T09:00:00'); DB.fichajes = [__F(1, 1, '2026-12-15', '18:00', '00:30', '2026-12-16')]; return {partido, real: !!checkDescansoWarning(1)}; });
  assert.deepEqual(r, {partido: null, real: true});
});
await caso('Propinas de un cierre a las 00:30: cuentan las de anoche y se reparten entre quien trabajó anoche', async () => {
  const r = await ev(() => { __personal('2026-12-17T00:30:00'); DB.sales = [{id: 1, date: '2026-12-16', createdAt: __I('2026-12-16', '22:00'), total: 100, propina: 12, cierreId: 5}]; DB.fichajes = [__F(1, 1, '2026-12-16', '18:00', '00:15', '2026-12-17'), __F(2, 2, '2026-12-16', '18:00', null), __F(3, 3, '2026-12-10', '18:00', null)];
    DB.cashClosures = [{id: 5, fecha: '2026-12-17', desde: __I('2026-12-16', '16:30'), hasta: __I('2026-12-17', '00:30')}]; openTipsSplitModal(5); return document.querySelector('#modal-box, .modal, #modal-content').innerText.replace(/\s+/g, ' '); });
  assert.ok(/12,00/.test(r) && /Ana Pérez 6,00/.test(r) && /Bea Ruiz 6,00/.test(r) && !/Luis/.test(r), r);
});
await caso('Repartidor de noche: a las 00:30 está de turno el de ayer 18-02, no el que entra esta noche', async () => {
  const r = await ev(() => { __personal('2026-12-17T00:30:00'); DB.turnos = [{id: 1, employeeId: 1, fecha: '2026-12-16', tipo: 'T', entrada: '18:00', salida: '02:00'}, {id: 2, employeeId: 2, fecha: '2026-12-17', tipo: 'T', entrada: '18:00', salida: '02:00'}]; const noche = [1, 2].map(isEmployeeOnShiftNow); __hora('2026-12-17T19:00:00'); return {noche, tarde: [1, 2].map(isEmployeeOnShiftNow)}; });
  assert.deepEqual(r, {noche: [true, false], tarde: [false, true]});
});
await caso('Quien ya no trabaja aquí no sale «sin fichar», y si fichó este mes sus horas sí van a la nómina', async () => {
  const r = await ev(() => { __personal('2026-12-16T10:00:00'); DB.turnos = [1, 2, 3].map(n => ({id: n, employeeId: 3, fecha: '2026-12-1' + n, tipo: 'M', entrada: '09:00', salida: '17:00'})); const sin = __inc(); DB.fichajes = [__F(1, 3, '2026-12-11', '09:00', '17:00')]; const x = fichCalcular(2026, 11); return {sin, con: __inc(), h: (x.empleados.find(y => y.e.id === 3) || {resumen: {}}).resumen.horas}; });
  assert.deepEqual(r, {sin: [], con: [], h: 8});
});
await caso('Los olvidos de Sala también avisan al propietario, y el fichero de la nómina lleva a todo el equipo', async () => {
  const r = await ev(() => { __personal('2026-12-16T10:00:00'); DB.turnos = [{id: 1, employeeId: 2, fecha: '2026-12-15', tipo: 'M', entrada: '09:00', salida: '17:00'}]; const a = avisosLista().find(x => /^fichInc/.test(x.id)); return {a: a && a.ir, n: a && a.count, res: fichHojas(2026, 11)[0].filas.some(f => f[0] === 'Bea Ruiz')}; });
  assert.ok(r.a && /sala/.test(r.a), JSON.stringify(r)); assert.equal(r.n, 1); assert.equal(r.res, true);
});
await caso('Limpieza: la tarea del día 31 toca el último día en los meses cortos, en Limpieza y en Distribución', async () => {
  const r = await ev(() => { __personal('2026-12-16T10:00:00'); ensureLimpiezaData(); DB.limpieza.tareas = [{id: 1, area: 'Campana', tipo: 'mensual', diaMes: 31, responsableId: 1, zona: 'cocina'}, {id: 2, area: 'Suelo', tipo: 'mensual', diaMes: 5, zona: 'cocina'}];
    const n = f => limpiezaTareasParaDia(new Date(f + 'T12:00:00')).map(x => x.area).join(), d = f => distTareasDelDia(DB.employees[0], f, (new Date(f + 'T12:00:00').getDay() + 6) % 7, new Date(f + 'T12:00:00')).filter(x => x.k === 'limp').length;
    return {nov30: n('2026-11-30'), nov29: n('2026-11-29'), feb28: n('2027-02-28'), dic30: n('2026-12-30'), dic31: n('2026-12-31'), cinco: n('2026-12-05'), dNov: d('2026-11-30'), dDic: d('2026-12-31')}; });
  assert.deepEqual(r, {nov30: 'Campana', nov29: '', feb28: 'Campana', dic30: '', dic31: 'Campana', cinco: 'Suelo', dNov: 1, dDic: 1});
});
await caso('Protocolo de cierre hecho a las 00:40: es el de anoche, y el de esta noche se puede registrar', async () => {
  const r = await ev(() => { __personal('2026-12-17T00:40:00'); DB.limpieza.cierreLog = []; DB.limpieza.aperturaLog = []; navigate('limpieza'); setLimpiezaTab('protocolo'); const hacer = tp => { limpiezaProtocoloPasos(tp).forEach((_, i) => lpCheckResp(tp, i, true)); registerProtocoloCompliance(tp); };
    hacer('cierre'); const hecho = !!limpiezaEstadoHoy().cierre; __hora('2026-12-17T10:00:00'); const manana = !!limpiezaEstadoHoy().cierre; hacer('apertura'); __hora('2026-12-17T23:50:00'); hacer('cierre'); return {hecho, manana, cierres: DB.limpieza.cierreLog.map(x => x.fecha), aper: DB.limpieza.aperturaLog.map(x => x.fecha)}; });
  assert.deepEqual(r, {hecho: true, manana: false, cierres: ['2026-12-16', '2026-12-17'], aper: ['2026-12-17']});
});
await caso('Temperaturas: en blanco no se guarda; con grados se guarda con la hora y lo de otro día va en su sitio', async () => {
  const r = await ev(async () => { __personal('2026-12-17T10:15:00'); DB.limpieza.temperaturas = []; setLimpiezaTab('temperaturas'); await addLimpiezaLogEntry('temperaturas'); const vacio = DB.limpieza.temperaturas.length; const pon = (e, g, f) => { document.getElementById('lp-temperaturas-equipo').value = e; document.getElementById('lp-temperaturas-temp').value = g; if(f) document.getElementById('lp-temperaturas-fecha').value = f; };
    pon('Cámara 1', '3'); await addLimpiezaLogEntry('temperaturas'); pon('Cámara 1', '4', '2026-12-10'); await addLimpiezaLogEntry('temperaturas'); return {vacio, n: DB.limpieza.temperaturas.length, hora: DB.limpieza.temperaturas[0].hora, primera: document.querySelector('.lp-tabla tbody tr').innerText.replace(/\s+/g, ' ')}; });
  assert.equal(r.vacio, 0); assert.equal(r.n, 2); assert.equal(r.hora, '10:15'); assert.ok(/17/.test(r.primera) && !/10 dic/.test(r.primera), r.primera);
});
await caso('Sin errores de JavaScript', async () => { assert.deepEqual(errs, []); });
await nav.close();
if(fallos){ console.log(`\n${fallos} caso(s) en rojo`); process.exit(1); }
console.log('\nPersonal y limpieza, en verde');
