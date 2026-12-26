// JUNTAR MESAS Y DIVIDIR LA CUENTA CON DINERO YA PUESTO (25/12, segunda vuelta de la auditoría): la señal de la reserva y lo pagado por el QR se perdían al
// juntar mesas (se cobraba dos veces), y al dividir por platos quien ya había pagado lo suyo volvía a pagar parte de lo de los demás.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T17:58:00').getTime() - R.now(); window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'CUENTA01', tenantId: ggBizTenantId('CUENTA01')}));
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
let fallos = 0; const caso = async (n, f) => { try{ await p.evaluate(() => { __pon(); DB.tables = [{id: 1, name: '1', zona: 'sala', seats: 4}, {id: 2, name: '2', zona: 'sala', seats: 4}]; DB.sales = []; window.confirmModal = async () => true; }); await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f);

await caso('Juntar mesas conserva la señal de la reserva y lo pagado por el QR de la mesa que desaparece', async () => {
  const r = await ev(async () => {
    const plato = (id, precio) => ({lineId: id, platoId: null, recipeId: null, name: 'P' + id, price: precio, qty: 1, tanda: '', notas: '', estado: 'entregado', marchada: 1});
    const a = {id: 1, tableId: 1, tipo: 'mesa', status: 'abierta', items: [plato(1, 40)], tandas: [], pax: 2, depositAmount: 20, reservationId: 9, createdAt: new Date().toISOString(), pagosMesaQr: [{ref: 'a', importe: 5}], pagosMesaQrPendientes: [{ref: 'b', importe: 3}]};
    const b = {id: 2, tableId: 2, tipo: 'mesa', status: 'abierta', items: [plato(2, 60)], tandas: [], pax: 2, depositAmount: 10, createdAt: new Date().toISOString(), pagosMesaQr: [{ref: 'c', importe: 7}]};
    DB.tpvOrders = [a, b]; DB.reservations = [{id: 9}]; const antes = [a, b].reduce((s, o) => s + orderTotal(o) - orderAmountPaidOnline(o), 0);
    openTableTransferModal(1); document.getElementById('merge-table-sel').value = '2'; await confirmMergeTable(1);
    const o = DB.tpvOrders[0]; return {mesas: DB.tpvOrders.length, antes, despues: roundMoney(orderTotal(o) - orderAmountPaidOnline(o)), senal: o.depositAmount, pendientes: o.pagosMesaQrPendientes.length};
  });
  assert.deepEqual(r, {mesas: 1, antes: 58, despues: 58, senal: 30, pendientes: 1});
});
await caso('Dividir por platos: quien ya pagó lo suyo desde el móvil no paga lo de los demás, y la suma cuadra', async () => {
  const r = await ev(() => {
    const o = __orden({items: [{lineId: 1, platoId: 103, name: 'Hamburguesa', price: 12, qty: 1, pagadoOnline: true, pagoRef: 'x', marchada: 1, estado: 'entregado'}, {lineId: 2, platoId: 102, name: 'Merluza', price: 20, qty: 1, marchada: 1, estado: 'entregado'}, {lineId: 3, platoId: 100, name: 'Pan', price: 3, qty: 2, marchada: 2, estado: 'entregado'}]});
    openPaymentModal(1); setPaymentTab(1, 'items'); document.getElementById('split-item-assign-1-0').value = '2'; document.getElementById('split-item-assign-2-1').value = '2'; generateItemsSplit(1);
    const sin = o.splitPayments.map(x => x.amount); cancelSplit(1); o.depositAmount = 6; setPaymentTab(1, 'items'); document.getElementById('split-item-assign-1-0').value = '2'; document.getElementById('split-item-assign-2-1').value = '2'; generateItemsSplit(1);
    return {sin, conSenal: o.splitPayments.map(x => x.amount), suma: roundMoney(o.splitPayments.reduce((s, x) => s + x.amount, 0) + orderAmountPaidOnline(o)), total: orderTotal(o)};
  });
  assert.deepEqual(r.sin, [3, 23]); assert.equal(r.suma, r.total); assert.ok(r.conSenal[0] < 3 && r.conSenal[1] < 23, JSON.stringify(r.conSenal));
});
await caso('Dividir por platos al azar (300 cuentas con pagos por móvil, señal, propina y descuento): la suma siempre cuadra y nadie sale negativo', async () => {
  const malas = await ev(() => {
    let sem = 7; const az = n => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem % n; }; const malas = [];
    for(let k = 0; k < 300; k++){
      const n = 2 + az(3), items = Array.from({length: 1 + az(5)}, (_, i) => ({lineId: i + 1, platoId: null, name: 'P' + i, price: (50 + az(3000)) / 100, qty: 1 + az(3), marchada: 1, estado: 'entregado', pagadoOnline: az(4) === 0}));
      const o = __orden({items, splitItemsN: n, depositAmount: az(3) === 0 ? az(20) : 0, propina: az(3) === 0 ? az(500) / 100 : 0, descuentoPct: az(4) === 0 ? 10 : 0});
      openPaymentModal(1); setPaymentTab(1, 'items'); document.querySelectorAll('[id^=split-item-assign]').forEach(s => { s.value = String(1 + az(n)); }); generateItemsSplit(1);
      const base = orderTotal(o), total = roundMoney(base - roundMoney(base * o.descuentoPct / 100) + o.propina), cobra = roundMoney(o.splitPayments.reduce((s, x) => s + x.amount, 0)), debe = Math.max(0, roundMoney(total - orderAmountPaidOnline(o)));
      if(Math.abs(cobra - debe) > 0.011 || o.splitPayments.some(x => x.amount < 0)) malas.push({k, cobra, debe, partes: o.splitPayments.map(x => x.amount)});
    }
    return malas.slice(0, 5);
  });
  assert.deepEqual(malas, []);
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de juntar y dividir pasaron');
process.exit(fallos ? 1 : 0);
