// Señal sin pagar (26/12): a los 30 minutos la mesa se suelta sola, y si el pago llega tarde se recupera la reserva o se avisa para devolverlo. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await nav.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await pag.evaluate(async () => {
  await dbReadyPromise;
  window.showToast = () => {}; window.getPublicId = () => 'neg_prueba'; window.programarComprobacionPagos = () => {}; window.refreshAfterRemoteChange = () => {};
  window.avisos = []; window.notifyDesktop = (a, b) => avisos.push(a + ' | ' + b);
  window.publicado = []; window.syncReservationStatusForPublic = r => publicado.push(r.status + ':' + !!r.senalCaducada);
  // El banco de mentira: `pagos[ref]` es lo que confirmó Stripe; `caido` simula que no contesta.
  window.pagos = {}; window.caido = false; window.preguntas = [];
  window.fetch = async u => { const ref = decodeURIComponent(String(u).split('/').pop().replace('.json', '')); preguntas.push(ref); if(caido) throw new Error('sin red'); return {ok: true, json: async () => pagos[ref] || null}; };
  window.montar = (min, extra, mesas) => {
    avisos.length = 0; publicado.length = 0; preguntas.length = 0; caido = false; pagos = {}; pagosPreguntadoEn.clear();
    DB.business = Object.assign({}, DB.business, {horarios: null, aforo: 0, requireDeposit: true, depositAmount: 20, depositType: 'fixed', depositMinPeople: 0});
    window.getTurnosForDate = () => null; window.getTurnoIndexForTime = () => null;
    DB.tables = mesas || [{id: 1, name: 'M1', plazas: 2}]; DB.tpvOrders = []; DB.paymentAmountMismatches = []; DB.unmatchedOnlinePayments = [];
    DB.reservations = [Object.assign({id: 501, clientName: 'Ana', date: addDaysStr(todayStr(), 3), time: '21:00', people: 2, tableId: 1, status: 'pendiente', origen: 'publico', depositRequired: true, depositAmount: '20.00', depositConfirmed: false,
      publicToken: 'tok-ana-123456', createdAt: new Date(Date.now() - min * 60000).toISOString()}, extra || {})];
    DB.pagosTarjetaEsperados = [{id: 'tok-ana-123456', ref: 'tok-ana-123456', importe: 20, desde: new Date(Date.now() - min * 60000).toISOString()}];
  };
  window.ana = () => { const r = DB.reservations.find(x => x.id === 501); return {estado: r.status, caducada: !!r.senalCaducada, pagada: !!r.depositConfirmed, devolver: !!r.depositNeedsRefund, pendiente: r.depositSalePending, mesa: r.tableId, libres: getAvailableTablesForReservation(r.date, r.time, null, 2).map(x => x.id), avisos: avisos.slice(), publicado: publicado.slice()}; };
});
const correr = f => pag.evaluate(f);
await caso('A los 29 minutos sigue guardada; a los 31 se libera la mesa, se publica y se avisa al local', async () => {
  let r = await correr(async () => { montar(29); await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'pendiente'); assert.deepEqual(r.libres, []);
  r = await correr(async () => { montar(31); await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'cancelada'); assert.equal(r.caducada, true); assert.deepEqual(r.libres, [1]); assert.deepEqual(r.publicado, ['cancelada:true']); assert.ok(r.avisos.some(a => /Mesa liberada/.test(a)));
});
await caso('Sin respuesta del banco no se suelta NADA, aunque hayan pasado horas', async () => {
  const r = await correr(async () => { montar(300); caido = true; await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'pendiente'); assert.equal(r.avisos.length, 0);
});
await caso('Si pagó, se confirma aunque la app se abra tarde (nunca se suelta una pagada)', async () => {
  const r = await correr(async () => { montar(240); pagos['tok-ana-123456'] = {amount: 20}; await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'confirmada'); assert.equal(r.pagada, true); assert.equal(Number(r.pendiente), 20);
});
await caso('No se toca la que ya gestionó una persona: confirmada a mano, señal recibida o pagada de menos', async () => {
  for(const extra of [{status: 'confirmada'}, {depositConfirmed: true}, {depositPagoInsuficiente: true}, {origen: 'interno'}]){
    const r = await pag.evaluate(async e => { montar(90, e); await comprobarPagosTarjeta(); return ana(); }, extra);
    assert.notEqual(r.estado, 'cancelada', JSON.stringify(extra));
  }
});
await caso('Paga tarde y su mesa sigue libre: recupera la reserva, con la señal por descontar', async () => {
  const r = await correr(async () => { montar(31); await comprobarPagosTarjeta(); pagos['tok-ana-123456'] = {amount: 20}; pagosPreguntadoEn.clear(); await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'confirmada'); assert.equal(r.caducada, false); assert.equal(r.mesa, 1); assert.equal(Number(r.pendiente), 20); assert.equal(r.devolver, false);
});
await caso('Paga tarde, su mesa está dada pero hay otra igual: se le da la otra', async () => {
  const r = await correr(async () => { montar(31, {}, [{id: 1, name: 'M1', plazas: 2}, {id: 2, name: 'M2', plazas: 2}]); await comprobarPagosTarjeta();
    DB.reservations.push({id: 502, clientName: 'Bea', date: DB.reservations[0].date, time: '21:00', people: 2, tableId: 1, status: 'confirmada'});
    pagos['tok-ana-123456'] = {amount: 20}; pagosPreguntadoEn.clear(); await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'confirmada'); assert.equal(r.mesa, 2);
});
await caso('Paga tarde y ya no hay mesa: sigue cancelada, marcada para devolver, sin contar como venta, y se avisa', async () => {
  const r = await correr(async () => { montar(31); await comprobarPagosTarjeta();
    DB.reservations.push({id: 502, clientName: 'Bea', date: DB.reservations[0].date, time: '21:00', people: 2, tableId: 1, status: 'confirmada'});
    pagos['tok-ana-123456'] = {amount: 20}; pagosPreguntadoEn.clear(); await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'cancelada'); assert.equal(r.devolver, true); assert.equal(Number(r.pendiente), 0); assert.ok(r.avisos.some(a => /devolver una señal/.test(a)), JSON.stringify(r.avisos));
});
await caso('Paga tarde y el aforo del turno ya está lleno: no se mete de más', async () => {
  const r = await correr(async () => { montar(31); await comprobarPagosTarjeta(); DB.business.aforo = 2; window.getTurnoIndexForTime = () => 0; const o = window.getReservedPeopleForTurno; window.getReservedPeopleForTurno = () => 2;
    pagos['tok-ana-123456'] = {amount: 20}; pagosPreguntadoEn.clear(); await comprobarPagosTarjeta(); window.getReservedPeopleForTurno = o; return ana(); });
  assert.equal(r.estado, 'cancelada'); assert.equal(r.devolver, true);
});
await caso('Cancelada por una persona y luego pagada: se devuelve, no resucita', async () => {
  const r = await correr(async () => { montar(10); await setReservationStatus(501, 'cancelada'); pagos['tok-ana-123456'] = {amount: 20}; await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'cancelada'); assert.equal(r.devolver, true);
});
await caso('Local sin mesas configuradas: pagar la señal confirma la reserva (se quedaba «pendiente» para siempre)', async () => {
  const r = await correr(async () => { montar(2, {tableId: null}, []); pagos['tok-ana-123456'] = {amount: 20}; await comprobarPagosTarjeta(); return ana(); });
  assert.equal(r.estado, 'confirmada');
});
await caso('Veinte pagos abandonados no tapan a uno nuevo: se pregunta por el nuevo en la primera vuelta y por todos en dos', async () => {
  const r = await correr(async () => { montar(1); const viejo = new Date(Date.now() - 5 * 3600000).toISOString();
    DB.pagosTarjetaEsperados = [...Array.from({length: 20}, (_, i) => ({id: 'viejo' + i, ref: 'viejo' + i, desde: viejo})), ...DB.pagosTarjetaEsperados];
    await comprobarPagosTarjeta(); await comprobarPagosTarjeta(); const dos = new Set(preguntas).size; preguntas.length = 0; await comprobarPagosTarjeta(); return {dos, tercera: preguntas.slice()}; });
  assert.equal(r.dos, 21); assert.deepEqual(r.tercera, ['tok-ana-123456'], 'los viejos ya no gastan en cada vuelta');
});
await caso('La fila de la reserva dice que se liberó por la señal y deja avisar al cliente', async () => {
  const h = await correr(async () => { montar(31, {clientPhone: '611223344'}); await comprobarPagosTarjeta(); return rvFilaHtml(DB.reservations[0]); });
  assert.match(h, /Señal sin pagar: mesa liberada/); assert.match(h, /openReservationNotifyChangeModal\(501, 'cancelada'\)/);
});
const web = readFileSync('reservagastrogoan.html', 'utf8');
await caso('Web: el pago de la señal caduca en el banco y el cliente lee por qué se quedó sin mesa (es/ca/en)', () => {
  assert.match(web, /refField === 'resToken'\) \? \{expiraMin: 30\}/);
  for(const k of ['resManage.senal.title', 'resManage.senal.msg', 'resManage.senal.devolver', 'pago.ko.senal']) assert.equal(web.split(`'${k}':`).length - 1, 3, k);
});
await nav.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ Señal sin pagar: la mesa se libera sola y el pago tardío tiene salida');
process.exit(fallos ? 1 : 0);
