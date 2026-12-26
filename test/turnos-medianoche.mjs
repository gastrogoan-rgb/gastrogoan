// TURNOS QUE PASAN DE MEDIANOCHE Y ANTELACIÓN (25/12, segunda vuelta de la auditoría). Un local que cierra a las 00:00 o más tarde salía «Hoy cerrado» en su
// web en plena cena, sin huecos para reservar ni pedir; a las 23:50 se ofrecía «Cuanto antes 13:00» de un día que se acababa; con 3 h de antelación, a las
// 21:30 se podía reservar para el mediodía de hoy, y «reservar con 2 días» no se cumplía. Web pública de verdad + la app.
import {semilla} from './_semilla-publica.mjs';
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
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'MEDNOC01', tenantId: ggBizTenantId('MEDNOC01')}));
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
const w = await nav.newPage(); w.on('pageerror', e => errs.push('web: ' + e.message)); await w.setRequestInterception(true);
w.on('request', r => /firebase|gstatic|googleapis|qrserver|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await w.evaluateOnNewDocument(() => { const R = Date; window.__off = 0; window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F; });
await w.goto(`http://127.0.0.1:${PUERTO}/reservagastrogoan.html`, {waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 500));
await w.evaluate(datos => {
  window.__pon = (hora, fin, extra, lunesCerrado) => { __hora(hora); const d = {abierto: true, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: [{ini: '13:00', fin: '16:00'}, {ini: '20:00', fin}]};
    DB = Object.assign({}, datos); DB.business = Object.assign({}, datos.business, {horario: [lunesCerrado ? {abierto: false, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: []} : d, d, d, d, d, d, d]}, extra || {}); };
  window.__pedir = fecha => { document.querySelectorAll('.__f').forEach(x => x.remove()); const f = document.createElement('div'); f.className = '__f'; f.innerHTML = '<input id="o-date" value="' + (fecha || todayStr()) + '"><input id="o-time"><div id="o-slots"></div>'; document.body.prepend(f);
    updateOrderSlots(); const b = [...f.querySelectorAll('#o-slots button:not([onclick^="pedidoDia"])')].map(x => x.textContent.trim().slice(-5)); return {fecha: f.querySelector('#o-date').value, hora: f.querySelector('#o-time').value, n: b.length, ultima: b[b.length - 1] || ''}; };
}, semilla());
let fallos = 0; const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f), web = f => w.evaluate(f);

await caso('Web: cierre a las 00:00 → la cena existe, «Abierto» a las 21:00 y el último hueco es 23:30', async () => {
  const r = await web(() => { __pon('2026-12-18T21:00:00', '00:00'); return {ap: estadoAperturaHoy(), ult: slotsDelDia('2026-12-19').slice(-1)[0], txt: formatTurnos(getTurnosForDate('2026-12-19')), ped: __pedir(), dia: computeDayStatus('2026-12-19', 2)}; });
  assert.equal(r.ap.abierto, true); assert.ok(/00:00/.test(r.ap.txt)); assert.equal(r.ult, '23:30'); assert.ok(/20:00–00:00/.test(r.txt)); assert.equal(r.dia, 'libre'); assert.equal(r.ped.ultima, '23:30');
});
await caso('Web: cierre a la 01:30 → a las 00:20 sigue abierto y se puede pedir hasta la 01:00', async () => {
  const r = await web(() => { __pon('2026-12-19T00:20:00', '01:30'); return {ap: estadoAperturaHoy(), ped: __pedir()}; });
  assert.ok(r.ap.abierto && /01:30/.test(r.ap.txt), JSON.stringify(r.ap)); assert.equal(r.ped.fecha, '2026-12-19'); assert.ok(r.ped.hora >= '00:35' && r.ped.hora <= '01:00', JSON.stringify(r.ped));
});
await caso('Web: a las 23:50 con cierre a la 01:30, «cuanto antes» pasa sola al día siguiente', async () => {
  const r = await web(() => { __pon('2026-12-18T23:50:00', '01:30'); return __pedir(); }); assert.equal(r.fecha, '2026-12-19'); assert.ok(r.hora > '00:00' && r.hora <= '01:00', JSON.stringify(r));
});
await caso('Web: elegir mañana en pleno día no ofrece las 00:15 (sería esta noche disfrazada)', async () => {
  const r = await web(() => { __pon('2026-12-18T12:00:00', '01:30'); return __pedir('2026-12-19'); }); assert.equal(r.hora, '13:00');
});
await caso('Web: la noche del domingo sigue abierta aunque el lunes esté cerrado; a las 02:00 ya no', async () => {
  const r = await web(() => { __pon('2026-12-21T00:20:00', '01:30', {}, true); const a = estadoAperturaHoy(), b = __pedir(); __hora('2026-12-21T02:00:00'); return {a: a.abierto, h: b.hora, c: estadoAperturaHoy().abierto, d: __pedir().n}; });
  assert.ok(r.a && r.h && !r.c && r.d === 0, JSON.stringify(r));
});
await caso('Web: a las 23:50 con cierre a las 23:30 no se ofrece ninguna hora de hoy', async () => {
  const r = await web(() => { __pon('2026-12-18T23:50:00', '23:30'); return {p: __pedir(), d: computeDayStatus(todayStr(), 2)}; }); assert.equal(r.p.n, 0); assert.equal(r.d, 'acabado');
});
await caso('Web: la antelación es un momento, no una hora: 3 h a las 21:30 y «con 2 días»', async () => {
  const r = await web(() => { __pon('2026-12-18T21:30:00', '23:30', {leadTimeMinReservas: 180}); const a = computeDayStatus(todayStr(), 2), a2 = computeDayStatus('2026-12-19', 2);
    __pon('2026-12-18T14:00:00', '23:30', {leadTimeMinReservas: 2880}); return [a, a2, computeDayStatus('2026-12-18', 2), computeDayStatus('2026-12-19', 2), computeDayStatus('2026-12-20', 2), reservaMinTime('2026-12-20'), errorAntelacion('2026-12-19', 2880)]; });
  assert.deepEqual(r.slice(0, 6), ['antelacion', 'libre', 'antelacion', 'antelacion', 'libre', '14:00']); assert.ok(/2 días/.test(r[6]), r[6]);
});
await caso('Web: los pedidos cortan con SU margen, no con el de las reservas de mesa', async () => {
  const r = await web(() => { __pon('2026-12-18T12:00:00', '23:30', {reservaMargenCierreMin: 90}); const a = [slotsDelDia('2026-12-19').slice(-1)[0], huecosDePedido('2026-12-19', '02:00').slice(-1)[0]]; DB.business.pedidos = Object.assign({}, DB.business.pedidos, {cierrePedidosAntesMin: 15}); return [...a, huecosDePedido('2026-12-19', '02:00').slice(-1)[0]]; });
  assert.deepEqual(r, ['22:00', '23:00', '23:15']);
});
await caso('Web: un negocio sin horario lo dice y da el teléfono, en vez de «no quedan horas hoy» todos los días', async () => {
  const r = await web(() => { __pon('2026-12-18T12:00:00', '23:30'); DB.business.horario = undefined; __pedir(); return document.getElementById('o-slots').innerHTML; }); assert.ok(/aún no ha puesto sus horas/.test(r) && /tel:/.test(r), r.slice(0, 200));
});
await caso('Web: la promo de 22:00 a 02:00 es de la noche en que empieza, y la publicada ayer no sigue hoy', async () => {
  const r = await web(() => { __pon('2026-12-19T00:30:00', '02:00'); const p = {menuItemPlatoId: 11, horaInicio: '22:00', horaFin: '02:00', vale: ['2026-12-18']}, q = {menuItemPlatoId: 12, vale: ['2026-12-18']}; const v = () => [promoWebVale(p), promoWebVale(q)];
    const a = v(); __hora('2026-12-18T00:30:00'); const b = v(); __hora('2026-12-18T23:00:00'); return [a, b, v(), promoWebVale({horaInicio: '22:00', horaFin: '02:00'})]; });
  assert.deepEqual(r, [[true, false], [false, true], [true, true], true]);
});
await caso('App: la misma promo nocturna en la caja y en lo que se publica', async () => {
  const r = await ev(() => { DB.promos = [{id: 9, fecha: '2026-12-18', horaInicio: '22:00', horaFin: '02:00', discountPct: 20, menuItemName: 'Copa', menuItemPlatoId: 201}]; const v = h => { __hora(h); return [!!getActivePromoForDish('Copa', 201), getActivePromosForSync().length]; };
    return [v('2026-12-18T00:30:00'), v('2026-12-18T21:00:00'), v('2026-12-18T23:30:00'), v('2026-12-19T00:30:00'), v('2026-12-19T03:00:00')]; });
  assert.deepEqual(r, [[false, 1], [false, 1], [true, 1], [true, 1], [false, 0]]);
});
await caso('App: con turno 20:00–01:30 hay horas para reservar, el horario se puede guardar sin aviso y al revés sí avisa', async () => {
  const r = await ev(() => { const d = f => ({abierto: true, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: [{ini: '13:00', fin: '16:00'}, {ini: '20:00', fin: f}]}); DB.business.horario = Array(7).fill(d('01:30')); const s = getReservationTimeSlots('2026-12-18');
    return {n: s.filter(x => x >= '20:00').length, ult: s.slice(-1)[0], av: validateHorario(Array(7).fill(d('01:30'))).length + validateHorario(Array(7).fill(d('00:00'))).length, mal: validateHorario(Array(7).fill(d('19:00'))).length}; });
  assert.deepEqual(r, {n: 16, ult: '23:45', av: 0, mal: 7});
});
await caso('App: el aviso de cierre de caja pendiente y el de «última hora» entienden la madrugada', async () => {
  const r = await ev(() => { const d = {abierto: true, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: [{ini: '13:00', fin: '16:00'}, {ini: '20:00', fin: '01:30'}]}; DB.business.horario = Array(7).fill(d);
    return [['2026-12-18T17:00:00'], ['2026-12-18T23:50:00'], ['2026-12-19T01:10:00'], ['2026-12-19T09:00:00'], ['2026-12-19T14:00:00']].map(([h]) => { __hora(h); return [isPastTodayClosingTime(), !!renderLastCallBanner()]; }); });
  assert.deepEqual(r, [[false, false], [false, false], [false, true], [true, false], [false, false]]);
});
await caso('App: la carta de la noche del sábado sigue en el TPV pasada la medianoche (domingo desmarcado) y no sale el viernes de madrugada', async () => {
  const r = await ev(() => { const dia = (activo, desde, hasta) => ({activo, franjas: [{desde, hasta}]}), sab = (d, h) => ({horario: Array.from({length: 7}, (_, i) => dia(i === 5, d, h))}), noche = sab('20:00', '02:00'), todo = sab('', ''), en = (c, x) => cartaIsActiveNow(c, new Date(x));
    const guard = DB.business.horario; DB.business.horario = Array.from({length: 7}, (_, i) => ({abierto: i !== 6, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: [{ini: '20:00', fin: '01:30'}]}));
    const out = {noche: ['2026-12-19T21:00', '2026-12-20T00:30', '2026-12-20T02:30', '2026-12-19T01:00', '2026-12-20T21:00'].map(x => en(noche, x)), todo: ['2026-12-19T13:00', '2026-12-20T00:30', '2026-12-20T01:45', '2026-12-19T00:30', '2026-12-20T13:00'].map(x => en(todo, x))}; DB.business.horario = guard; return out; });
  assert.deepEqual(r, {noche: [true, true, false, false, false], todo: [true, true, false, true, false]});
});
await caso('App: el pedido de las 00:15 sale en el TPV a las 23:45 (como en cocina), urgente y detrás del de las 23:55; a las 22:00 está en «para más tarde»', async () => {
  const r = await ev(() => { const o = (id, date, time) => ({id, tipo: 'takeaway', status: 'abierta', date, time, items: [{name: 'Pan', qty: 1, price: 2}], createdAt: new Date().toISOString(), clienteNombre: 'C' + id});
    __hora('2026-12-18T22:00:00'); DB.tpvOrders = [o(1, '2026-12-19', '00:15'), o(2, '2026-12-18', '23:55'), o(3, '2026-12-19', '13:30')]; const luego = getTodayScheduledLaterOrders().map(x => x.id), antes = DB.tpvOrders.filter(isTogoOrderVisibleNow).map(x => x.id);
    __hora('2026-12-18T23:45:00'); togoTabManual = true; togoTab = 'activos'; const h = document.createElement('div'); h.innerHTML = renderTpvToGo({mesa: true, takeaway: true, delivery: true}); const fichas = [...h.querySelectorAll('.tp-ped')].map(x => x.querySelector('.tp-ped-nom').textContent + (x.classList.contains('es-urgente') ? '!' : '')); DB.tpvOrders = []; return {luego, antes, fichas}; });
  assert.deepEqual(r, {luego: [2, 1], antes: [], fichas: ['C2!', 'C1!']});
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de turnos de medianoche pasaron');
process.exit(fallos ? 1 : 0);
