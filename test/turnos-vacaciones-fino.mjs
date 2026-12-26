// TURNOS, VACACIONES Y NOTA DE TRASPASO (25/12, segunda vuelta de la auditoría): cambiar el horario fijo borraba las vacaciones aprobadas; el último día de unas
// vacaciones que cruzan el cambio de hora de octubre se quedaba sin marcar; en diciembre no se podía pedir enero; no se podía pasar el turno a quien LIBRA ese día;
// un cambio aprobado sobre un turno borrado decía «confirmado»; dos aparatos generaban el mismo turno dos veces; y la nota del turno de noche no la leía nadie.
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
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'TURVAC01', tenantId: ggBizTenantId('TURVAC01')}));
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

await ev(() => {
  window.__fijo = (emp, dias) => ({id: 900 + emp, employeeId: emp, activo: true, generadoHasta: '2026-12-15', patron: Array.from({length: 7}, (_, i) => dias.includes(i) ? {tipo: 'M', entrada: '09:00', salida: '17:00', entrada2: '', salida2: ''} : {tipo: 'D', entrada: '', salida: '', entrada2: '', salida2: ''})});
  window.__de = (emp, f) => DB.turnos.filter(x => x.employeeId === emp && x.fecha === f).map(x => x.tipo).join();
  window.__reset = () => { __personal('2026-12-16T10:00:00'); DB.horariosFijos = []; DB.turnoSwapRequests = []; DB.personalLog = []; DB.shiftHandoffNotes = {}; DB.employees[1].area = 'cocina'; };
});

await caso('Vacaciones aprobadas: cambiar después el horario fijo no las borra, ni las pisa al generar', async () => {
  const r = await ev(() => { __reset(); DB.horariosFijos = [__fijo(1, [0, 1, 2, 3, 4])]; generarTurnosFijos(); const antes = __de(1, '2026-12-22'); DB.vacationRequests = [{id: 1, employeeId: 1, fromDate: '2026-12-21', toDate: '2026-12-23', status: 'pending'}]; ownerRespondVacationRequest(1, true); const ok = __de(1, '2026-12-22');
    aplicarCambioPermanentePatron(1, '2026-12-16', {tipo: 'T', entrada: '16:00', salida: '23:00', entrada2: '', salida2: ''}); aplicarCambioPermanentePatron(1, '2026-12-22', {tipo: 'T', entrada: '16:00', salida: '23:00', entrada2: '', salida2: ''});
    DB.turnos = DB.turnos.filter(x => !(x.employeeId === 1 && x.fecha >= '2026-12-16' && x.origen === 'fijo')); DB.horariosFijos[0].generadoHasta = '2026-12-15'; generarTurnosFijos();
    DB.turnos = []; DB.horariosFijos[0].generadoHasta = '2026-12-15'; generarTurnosFijos(); return {antes, ok, patron: __de(1, '2026-12-22'), trab: __de(1, '2026-12-24')}; });
  assert.deepEqual(r, {antes: 'M', ok: 'V', patron: 'V', trab: 'M'});
});
await caso('Cambiar el patrón tras aprobar no toca el día de vacaciones (sin regenerar)', async () => {
  const r = await ev(() => { __reset(); DB.horariosFijos = [__fijo(1, [0, 1, 2, 3, 4])]; generarTurnosFijos(); DB.vacationRequests = [{id: 1, employeeId: 1, fromDate: '2026-12-22', toDate: '2026-12-22', status: 'pending'}]; ownerRespondVacationRequest(1, true); aplicarCambioPermanentePatron(1, '2026-12-22', {tipo: 'T', entrada: '16:00', salida: '23:00'}); return [__de(1, '2026-12-22'), __de(1, '2026-12-29')]; });
  assert.deepEqual(r, ['V', 'T']);
});
await caso('Vacaciones que cruzan el cambio de hora de octubre: el último día también queda marcado', async () => {
  const r = await ev(() => { __reset(); DB.vacationRequests = [{id: 1, employeeId: 1, fromDate: '2026-10-20', toDate: '2026-10-28', status: 'pending'}]; ownerRespondVacationRequest(1, true); return DB.turnos.map(x => x.fecha.slice(8)).join(' '); });
  assert.equal(r, '20 21 22 23 24 25 26 27 28');
});
await caso('En diciembre se pueden pedir los días de enero (cada año tiene los suyos) y no se piden dos veces los mismos', async () => {
  const r = await ev(() => { __reset(); DB.employees[0].vacationDaysPerYear = 30; DB.vacationRequests = [{id: 1, employeeId: 1, fromDate: '2026-08-01', toDate: '2026-08-30', status: 'approved'}]; const pedir = (a, b) => { openVacationRequestModal(1); document.getElementById('vac-from').value = a; document.getElementById('vac-to').value = b; submitVacationRequest(1); return DB.vacationRequests.length; };
    return {dic: pedir('2026-12-20', '2026-12-22'), ene: pedir('2027-01-04', '2027-01-10'), rep: pedir('2027-01-08', '2027-01-12'), muchos: pedir('2027-02-01', '2027-02-28')}; });
  assert.deepEqual(r, {dic: 1, ene: 2, rep: 2, muchos: 2});
});
await caso('Cambio de turno: lo puede cubrir quien LIBRA ese día, y el descanso pasa al otro', async () => {
  const r = await ev(() => { __reset(); DB.horariosFijos = [__fijo(1, [0, 1, 2, 3, 4]), __fijo(2, [5, 6])]; generarTurnosFijos(); const tu = DB.turnos.find(x => x.employeeId === 1 && x.fecha === '2026-12-22'); DB.turnoSwapRequests = [{id: 1, fromEmployeeId: 1, fromTurnoId: tu.id, toEmployeeId: 2, status: 'pending_owner'}]; ownerApproveTurnoSwap(1, true);
    const ok = [DB.turnoSwapRequests[0].status, __de(1, '2026-12-22'), __de(2, '2026-12-22')]; aplicarCambioPermanentePatron(2, '2026-12-22', {tipo: 'D'}); return {ok, tras: __de(2, '2026-12-22')}; });
  assert.deepEqual(r, {ok: ['approved', 'D', 'M'], tras: 'M'});
});
await caso('Cambio de turno: si quien cubre ya trabaja, no; si el turno ya no existe o es de otro, se cierra sin tocar nada', async () => {
  const r = await ev(() => { __reset(); DB.turnos = [{id: 1, employeeId: 1, fecha: '2026-12-22', tipo: 'M', entrada: '09:00', salida: '17:00'}, {id: 2, employeeId: 2, fecha: '2026-12-22', tipo: 'T', entrada: '17:00', salida: '23:00'}, {id: 3, employeeId: 3, fecha: '2026-12-23', tipo: 'M', entrada: '09:00', salida: '17:00'}];
    DB.turnoSwapRequests = [{id: 1, fromEmployeeId: 1, fromTurnoId: 1, toEmployeeId: 2, status: 'pending_owner'}, {id: 2, fromEmployeeId: 1, fromTurnoId: 77, toEmployeeId: 2, status: 'pending_owner'}, {id: 3, fromEmployeeId: 1, fromTurnoId: 3, toEmployeeId: 2, status: 'pending_owner'}];
    [1, 2, 3].forEach(i => ownerApproveTurnoSwap(i, true)); return {est: DB.turnoSwapRequests.map(x => x.status), tercero: __de(3, '2026-12-23')}; });
  assert.deepEqual(r, {est: ['pending_owner', 'rejected', 'rejected'], tercero: 'M'});
});
await caso('Dos aparatos generan el mismo turno: queda uno (el puesto a mano manda); dos puestos a mano no se tocan', async () => {
  const r = await ev(() => { __reset(); const T = (id, fecha, tipo, origen) => Object.assign({id, employeeId: 1, fecha, tipo, entrada: '09:00', salida: '17:00'}, origen ? {origen} : {}); DB.horariosFijos = [Object.assign(__fijo(1, []), {generadoHasta: '2099-01-01'})];
    DB.turnos = [T(20, '2026-12-22', 'M', 'fijo'), T(10, '2026-12-22', 'M', 'fijo'), T(5, '2026-12-23', 'M', 'fijo'), T(9, '2026-12-23', 'T'), T(1, '2026-12-24', 'M'), T(2, '2026-12-24', 'T')]; quitarTurnosRepetidos(); return DB.turnos.map(x => x.id).sort((a, b) => a - b); });
  assert.deepEqual(r, [1, 2, 9, 10]);
});
await caso('La nota que deja el turno de noche la lee quien entra por la mañana, hasta que alguien la marca como hecha', async () => {
  const r = await ev(() => { __reset(); __hora('2026-12-15T23:50:00'); saveShiftHandoffNote('cocina', 'Falta descongelar el pulpo'); __hora('2026-12-16T09:00:00'); showShiftBriefing(1); const txt = document.body.innerText, ve = /descongelar el pulpo/.test(txt); [...document.querySelectorAll('.modal-footer .btn-primary')].pop().click();
    const leida = Object.keys(shiftHandoffEstado('cocina', '2026-12-15').leidas).length; const panel = shiftHandoffAnteriorHtml('cocina'); showShiftBriefing(1); const otra = /descongelar/.test(document.querySelector('.modal-footer').parentElement.innerText); closeModal();
    shiftHandoffMarcar('cocina', 'hecha', '2026-12-15'); return {ve, leida, panel: /pulpo/.test(panel), otra, hecha: shiftHandoffAnteriorHtml('cocina')}; });
  assert.deepEqual(r, {ve: true, leida: 1, panel: true, otra: false, hecha: ''});
});
await caso('Sin errores de JavaScript', async () => { assert.deepEqual(errs, []); });
await nav.close();
if(fallos){ console.log(`\n${fallos} caso(s) en rojo`); process.exit(1); }
console.log('\nTurnos, vacaciones y nota de traspaso, en verde');
