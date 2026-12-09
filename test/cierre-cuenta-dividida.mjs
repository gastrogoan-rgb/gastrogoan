// GG-035 + tanda 2 (dinero, P1): cuenta dividida.
//  · el cierre de caja avisa de cuentas divididas con partes ya cobradas y sin cerrar (comprobación sobre el código);
//  · con una parte ya cobrada NO se puede añadir, quitar ni cambiar la cantidad de platos (ni anular una línea, ni tocar el descuento);
//  · `finalizeSplitOrder` no cierra si lo cobrado + lo pagado online no es el total de la venta (±0,05).
// Cuentas hechas a mano. Puerto: GG_PUERTO (por defecto 8950).
import fs from 'fs';
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const s = fs.readFileSync(new URL('../js/operations.js', import.meta.url), 'utf8');
let fallos = 0;
const chk = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if(!c) fallos++; };
chk(/function cuentasDivididasSinCerrar\(/.test(s), 'existe la detección de cuentas divididas abiertas');
chk(/openCashClosureModal[\s\S]{0,1500}avisoCuentasDivididasSinCerrarHtml\(\)/.test(s), 'la ventana de cierre pinta el aviso');
chk(/o\.status !== 'pagada'[\s\S]{0,120}p\.paid/.test(s), 'solo cuenta cuentas no cerradas con alguna parte pagada');

const PUERTO = parseInt(process.env.GG_PUERTO) || 8950;
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent|workers\.dev|stripe/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
// Prepara la página: sin ventanas, avisos capturados y un campo de «número de partes» a mano.
await pag.evaluate(() => {
  window.renderPaymentModal = () => {}; window.renderTPV = () => {}; window.openTicketDeliveryModal = () => {}; window.openCashDrawerOnSale = () => {};
  window.renderTableOrderModal = () => {};
  window.__avisos = []; window.showToast = m => { window.__avisos.push(String(m)); };
  window.__ensure = (id, tag = 'input') => { let el = document.getElementById(id); if(!el){ el = document.createElement(tag); el.id = id; document.body.appendChild(el); } return el; };
  DB.sales = []; DB.tpvOrders = []; DB.giftVouchers = [];
  DB.cartas = [{id: 1, nombre: 'Carta', secciones: [{id: 10, nombre: 'Bebidas', platos: [{id: 100, nombre: 'Café', precio: 2}]}]}]; DB.activeCartaIds = [1];
});
// 3 menús de 20 € a partes iguales con 2 partes ya cobradas.
const preparar = () => pag.evaluate(() => {
  window.__avisos.length = 0; DB.sales = []; DB.tpvOrders = [];
  const order = {id: 880001, tableId: null, tipo: 'mesa', status: 'abierta', items: [{lineId: 'a', name: 'Menú', price: 20, qty: 3}, {lineId: 'b', name: 'Postre', price: 5, qty: 1, marchada: 1, estado: 'cocina'}], descuentoPct: 0, propina: 0};
  DB.tpvOrders.push(order);
  __ensure('split-equal-n').value = '3';
  generateEqualSplit(order.id);
  order.splitPayments[0].paid = true; order.splitPayments[0].metodoPago = 'Efectivo';
  order.splitPayments[1].paid = true; order.splitPayments[1].metodoPago = 'Efectivo';
});
const estado = () => pag.evaluate(() => { const o = DB.tpvOrders[0]; return {items: o.items.map(l => l.qty), partes: (o.splitPayments || []).length, avisos: window.__avisos.slice(), n: DB.sales.length}; });

await caso('Con 2 de 3 partes cobradas, subir la cantidad de una línea queda BLOQUEADO y avisa de qué hacer', async () => {
  await preparar();
  await pag.evaluate(() => changeOrderItemQty(880001, 0, +1));
  const e = await estado();
  assert.equal(e.items[0], 3, 'la cantidad cambió'); assert.equal(e.partes, 3, 'el reparto se perdió');
  assert.ok(e.avisos.length === 1 && /partes cobradas|parts cobrades|charged parts/i.test(e.avisos[0]), JSON.stringify(e.avisos));
  assert.ok(/abre otra comanda|obre una altra comanda|open a new order/i.test(e.avisos[0]), 'el aviso no dice qué se puede hacer');
});
await caso('Bajar la cantidad de una línea sin marchar, y quitarla, también quedan bloqueados', async () => {
  await preparar();
  await pag.evaluate(() => { changeOrderItemQty(880001, 0, -1); removeOrderItem(880001, 0); });
  const e = await estado(); assert.equal(e.items.length, 2); assert.equal(e.items[0], 3); assert.equal(e.avisos.length, 2);
});
await caso('Anular una línea ya marchada (con PIN y motivo) o bajar su cantidad: bloqueado antes de abrir la ventana de anulación', async () => {
  await preparar();
  await pag.evaluate(() => { changeOrderItemQty(880001, 1, -1); removeOrderItem(880001, 1); });
  const e = await estado(); assert.equal(e.items[1], 1); assert.equal(e.avisos.length, 2);
  // y aunque se llame directo a la confirmación (consola / ventana ya abierta)
  const e2 = await pag.evaluate(() => {
    document.body.insertAdjacentHTML('beforeend', '<select id="void-reason-select"><option value="otro" selected>otro</option></select><textarea id="void-reason-other">x</textarea>');
    voidPending = {orderId: 880001, idx: 1, type: 'remove', delta: null};
    confirmVoidLine();
    return {items: DB.tpvOrders[0].items.length, voidLog: (DB.voidLog || []).length};
  });
  assert.equal(e2.items, 2); assert.equal(e2.voidLog, 0, 'se anotó una anulación que no debía existir');
});
await caso('Añadir un plato de la carta (con y sin ventana de extras) queda bloqueado', async () => {
  await preparar();
  await pag.evaluate(() => { addOrderItem(880001, 10, 100); confirmAddOrderItem(880001, 10, 100); });
  const e = await estado(); assert.equal(e.items.length, 2, 'se añadió una línea'); assert.equal(e.avisos.length, 2);
});
await caso('Aplicar un descuento con partes cobradas también se bloquea (cambiaría el total que las partes ya no recogen)', async () => {
  await preparar();
  const r = await pag.evaluate(() => {
    __ensure('payment-discount').value = '10';
    requestApplyDiscount(880001);
    return {desc: DB.tpvOrders[0].descuentoPct || 0, avisos: window.__avisos.length};
  });
  assert.equal(r.desc, 0); assert.equal(r.avisos, 1);
});
await caso('Sin ninguna parte cobrada, tocar una línea sí se puede y descarta el reparto viejo (se volvería a generar)', async () => {
  await preparar();
  const e = await pag.evaluate(() => {
    const o = DB.tpvOrders[0]; o.splitPayments.forEach(p => { p.paid = false; p.metodoPago = null; });
    changeOrderItemQty(880001, 0, +1);
    return {qty: o.items[0].qty, split: !!o.splitPayments, modo: o.splitMode || null, avisos: window.__avisos.length};
  });
  assert.equal(e.qty, 4); assert.equal(e.split, false); assert.equal(e.modo, null); assert.equal(e.avisos, 0);
});
await caso('Red de seguridad: si aun así el total ya no cuadra con lo cobrado, `finalizeSplitOrder` NO cierra ni crea venta', async () => {
  await preparar();
  const r = await pag.evaluate(() => {
    const o = DB.tpvOrders[0];
    o.splitPayments[2].paid = true; o.splitPayments[2].metodoPago = 'Efectivo';
    o.items[0].qty = 4;                       // alguien se saltó la UI (consola, sincronización de otro aparato…)
    finalizeSplitOrder(880001);
    return {ventas: DB.sales.length, estado: o.status, avisos: window.__avisos.slice(), partes: (o.splitPayments || []).length};
  });
  assert.equal(r.ventas, 0); assert.equal(r.estado, 'abierta'); assert.equal(r.partes, 3, 'se perdió el reparto');
  assert.ok(r.avisos.some(a => /no coincide|no coincideix|does not match/i.test(a)), JSON.stringify(r.avisos));
});
await caso('Lo contrario (se quitó un plato y se cobraría de más) tampoco cierra', async () => {
  await preparar();
  const r = await pag.evaluate(() => {
    const o = DB.tpvOrders[0];
    o.splitPayments[2].paid = true; o.splitPayments[2].metodoPago = 'Efectivo';
    o.items[0].qty = 2; finalizeSplitOrder(880001);
    return {ventas: DB.sales.length};
  });
  assert.equal(r.ventas, 0);
});
await caso('El camino normal sigue cerrando: 3 partes cobradas = venta de 65 €, pagos 65 €', async () => {
  await preparar();
  const r = await pag.evaluate(() => {
    const o = DB.tpvOrders[0]; o.splitPayments[2].paid = true; o.splitPayments[2].metodoPago = 'Tarjeta';
    finalizeSplitOrder(880001);
    const v = DB.sales[0];
    return {total: v && v.total, pagos: v && Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) / 100, estado: o.status};
  });
  assert.equal(r.total, 65); assert.equal(r.pagos, 65); assert.equal(r.estado, 'pagada');
});
await caso('Con lo ya pagado online (señal de 10 €) la cuenta dividida cierra y cuadra: partes 50 € + online 10 € = 60 €', async () => {
  const r = await pag.evaluate(() => {
    DB.sales = []; DB.tpvOrders = [];
    const o = {id: 880002, tipo: 'mesa', status: 'abierta', items: [{lineId: 'a', name: 'Cena', price: 30, qty: 2}], descuentoPct: 0, propina: 0, depositAmount: 10, reservationId: null};
    DB.tpvOrders.push(o); __ensure('split-equal-n').value = '2'; generateEqualSplit(o.id);
    o.splitPayments.forEach(p => { p.paid = true; p.metodoPago = 'Efectivo'; });
    finalizeSplitOrder(o.id);
    const v = DB.sales[0];
    return {total: v && v.total, pagos: v && Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) / 100, estado: o.status};
  });
  assert.equal(r.total, 60); assert.equal(r.pagos, 60); assert.equal(r.estado, 'pagada');
});
await caso('Por comensal con descuento y propina también cierra (las partes suman el total)', async () => {
  const r = await pag.evaluate(() => {
    DB.sales = []; DB.tpvOrders = [];
    const o = {id: 880003, tipo: 'mesa', status: 'abierta', items: [{lineId: 'a', name: 'Tapa', price: 3.33, qty: 2}, {lineId: 'b', name: 'Vino', price: 4.1, qty: 1}], descuentoPct: 15, propina: 1};
    DB.tpvOrders.push(o);
    document.getElementById('tmp-split')?.remove();
    const d = document.createElement('div'); d.id = 'tmp-split';
    d.innerHTML = '<input id="split-items-n" value="3">' + [[1, 2], [3]].flatMap((a, k) => a.map((v, u) => `<select id="split-item-assign-${k}-${u}"><option value="${v}" selected>${v}</option></select>`)).join('');
    document.body.appendChild(d);
    generateItemsSplit(o.id);
    o.splitPayments.forEach(p => { p.paid = true; p.metodoPago = 'Efectivo'; });
    finalizeSplitOrder(o.id);
    const v = DB.sales[0];
    return {hay: !!v, total: v && v.total, pagos: v && Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) / 100};
  });
  assert.ok(r.hay, 'no cerró'); assert.equal(r.total, r.pagos);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} comprobaciones fallaron` : '\nel aviso de cuentas divididas abiertas está, y también el bloqueo de líneas y la comprobación al cerrar');
process.exit(fallos ? 1 : 0);
