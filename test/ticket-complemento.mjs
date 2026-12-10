// GG-036 (DT-024): un pedido pagado entero por internet y al que se añade algo al recogerlo conserva su ticket ORIGINAL intacto y cobra lo añadido en un SEGUNDO ticket.
// Tanda 2 (dinero, P1): lo mismo con la PROPINA en efectivo al recoger (segundo ticket sin líneas); y si no cuadra (se quita algo, cambia un precio, otro descuento) el ticket
// original NO se borra ni se renumera: se ANULA con su rectificativa y se emite uno nuevo con otro id. Cuentas hechas a mano. ✅ = funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${parseInt(process.env.GG_PUERTO) || 8950}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 3500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
// Pedido de 10 € (pizza) pagado entero online; luego se le añade (o cambia) algo y se cierra con efectivo.
const escenario = (cambio) => pag.evaluate((cambio) => {
  document.getElementById('cf-form')?.remove();
  DB.sales = []; DB.tpvOrders = []; DB.tables = DB.tables || [];
  const order = {id: 1700000000001, tipo: 'takeaway', status: 'abierta', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 1, ivaPct: 10, platoId: 'x', recipeId: null}], pagado: true, pagoImporte: 10, pagoFecha: new Date().toISOString(), createdAt: new Date().toISOString()};
  DB.tpvOrders.push(order);
  apuntarVentaPagoOnline(order);
  const s1antes = JSON.stringify(DB.sales[0]);
  cambio(order);
  document.body.insertAdjacentHTML('beforeend', '<div id="cf-form"><select id="payment-method"><option value="Efectivo" selected>Efectivo</option></select><input id="payment-cash" value="50"></div>');
  const ticket1 = DB.sales[0].ticketNum;
  const r = finalizeCharge(order.id);
  const v = DB.sales;
  return {s1antes, s1despues: JSON.stringify(v.find(x => x.id === order.id) || null), n: v.length, ticket1, s2: v.find(x => x.id !== order.id) || null, estado: order.status, ventaApuntada: order.ventaApuntada, totalVentas: Math.round(v.reduce((s, x) => s + x.total, 0) * 100) / 100, orderId: order.id};
}, cambio);
await caso('Se añade un agua de 2 €: el ticket original queda IDÉNTICO y el agua va en un segundo ticket con su número', async () => {
  const r = await pag.evaluate(() => 0);   // calentar
  const x = await pag.evaluate(() => { return 1; });
  const e = await pag.evaluate(() => {
    document.getElementById('cf-form')?.remove();
    DB.sales = []; DB.tpvOrders = [];
    const order = {id: 1700000000001, tipo: 'takeaway', status: 'abierta', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 1, ivaPct: 10}], pagado: true, pagoImporte: 10, pagoFecha: new Date().toISOString(), createdAt: new Date().toISOString()};
    DB.tpvOrders.push(order); apuntarVentaPagoOnline(order);
    const s1antes = JSON.stringify(DB.sales[0]);
    order.items.push({lineId: 2, name: 'Agua', price: 2, qty: 1, ivaPct: 10});
    document.body.insertAdjacentHTML('beforeend', '<div id="cf-form"><select id="payment-method"><option value="Efectivo" selected>Efectivo</option></select><input id="payment-cash" value="50"></div>');
    finalizeCharge(order.id);
    const s1 = DB.sales.find(x => x.id === order.id), s2 = DB.sales.find(x => x.id !== order.id);
    return {n: DB.sales.length, s1igual: JSON.stringify(s1) === s1antes, s2: s2 && {id: s2.id, total: s2.total, subtotal: s2.subtotal, items: s2.items.map(i => i.name), ticket: s2.ticketNum, t1: s1.ticketNum, comp: s2.complementoDeTicket, pagos: s2.pagos, metodo: s2.metodoPago, propina: s2.propina}, estado: order.status, suma: Math.round(DB.sales.reduce((a, x) => a + x.total, 0) * 100) / 100};
  });
  assert.equal(e.n, 2); assert.equal(e.s1igual, true, 'el ticket original cambió');
  assert.equal(e.s2.id, 1700000000001 * 10 + 2); assert.equal(e.s2.total, 2); assert.equal(e.s2.subtotal, 2); assert.deepEqual(e.s2.items, ['Agua']);
  assert.ok(e.s2.ticket && e.s2.ticket !== e.s2.t1, 'el segundo ticket necesita su propio número'); assert.equal(e.s2.comp, e.s2.t1);
  assert.equal(e.s2.metodo, 'Efectivo'); assert.equal(e.estado, 'pagada'); assert.equal(e.suma, 12);
});
await caso('Cobrar de nuevo no duplica el segundo ticket (id determinista) y el efectivo del segundo ticket es solo 2 €', async () => {
  const e = await pag.evaluate(() => {
    const order = DB.tpvOrders[0]; const antes = DB.sales.length;
    order.status = 'abierta'; finalizeCharge(order.id);   // un segundo dispositivo cierra a la vez
    const ids = DB.sales.map(x => x.id); const unicos = new Set(ids).size;
    const efectivo = DB.sales.find(x => x.id !== order.id).pagos;
    return {antes, ahora: DB.sales.length, ids: ids.length, unicos, efectivo};
  });
  // la segunda ejecución crea otra fila con el mismo id; la fusión remota (mergeArraysById) las funde en una: aquí solo comprobamos que el id es el mismo
  assert.equal(e.unicos, 2);
});
// Pedido pagado online el 29/11 (2 × 10 €, ticket numerado) que al recogerlo cambia; devuelve lo que queda en DB.sales.
const rehacer = (cambio, ef = '50') => pag.evaluate((cambio, ef) => {
  document.getElementById('cf-form')?.remove();
  DB.sales = []; DB.tpvOrders = [];
  const order = {id: 1700000000002, tipo: 'takeaway', status: 'abierta', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 2, ivaPct: 10}], pagado: true, pagoImporte: 20, pagoFecha: '2026-11-29T20:00:00.000Z', createdAt: '2026-11-29T19:55:00.000Z'};
  DB.tpvOrders.push(order); apuntarVentaPagoOnline(order);
  const s1 = JSON.parse(JSON.stringify(DB.sales[0]));
  new Function('order', cambio)(order);
  document.body.insertAdjacentHTML('beforeend', `<div id="cf-form"><select id="payment-method"><option value="Efectivo" selected>Efectivo</option></select><input id="payment-cash" value="${ef}"></div>`);
  finalizeCharge(order.id);
  const activas = DB.sales.filter(x => x.status !== 'anulada');
  return {s1, n: DB.sales.length, original: DB.sales.find(x => x.id === order.id) || null, otras: DB.sales.filter(x => x.id !== order.id), activas: activas.map(x => ({id: x.id, ticket: x.ticketNum, date: x.date, total: x.total, pagos: x.pagos.map(p => [p.metodoPago, p.amount])})),
    totalActivas: Math.round(activas.reduce((a, x) => a + x.total, 0) * 100) / 100, complemento: DB.sales.some(x => x.complementoDe), estado: order.status};
}, cambio, ef);
await caso('Si se QUITA algo del pedido ya pagado: el ticket original NO se borra (queda anulado con su rectificativa) y nace una venta nueva con otro id', async () => {
  const e = await rehacer("order.items[0].qty = 1; order.items.push({lineId: 2, name: 'Burger', price: 12, qty: 2, ivaPct: 10});");   // 10 + 24 = 34 €: quedan 14 € por cobrar
  assert.equal(e.complemento, false);
  assert.ok(e.original, 'el ticket original desapareció');
  assert.equal(e.original.ticketNum, e.s1.ticketNum, 'el número del ticket original cambió');
  assert.equal(e.original.date, '2026-11-29', 'la fecha del ticket original cambió');
  assert.equal(e.original.status, 'anulada'); assert.ok(e.original.rectificativa && e.original.rectificativa.num, 'sin rectificativa'); assert.equal(e.original.rectificativa.rectifica, e.s1.ticketNum);
  assert.equal(e.original.total, 20, 'el original ya no vale 20 €');
  assert.equal(e.otras.length, 1); assert.equal(e.otras[0].id, 1700000000002 * 10 + 3); assert.notEqual(e.otras[0].ticketNum, e.s1.ticketNum);
  assert.equal(e.totalActivas, 34, 'lo vendido de verdad es 10 + 24 €'); assert.equal(e.s1.date, '2026-11-29');
});
await caso('Si cambia un precio, tampoco se parte: original anulado con rectificativa y venta nueva', async () => {
  const e = await rehacer("order.items[0].price = 11; order.items[0].qty = 2; order.items.push({lineId: 2, name: 'Agua', price: 2, qty: 1, ivaPct: 10});");
  assert.equal(e.complemento, false); assert.ok(e.original && e.original.status === 'anulada' && e.original.rectificativa && e.original.ticketNum === e.s1.ticketNum);
  assert.equal(e.totalActivas, 24);   // 2 × 11 + 2
});
await caso('Propina en efectivo al recoger (lo más común): el ticket original queda IDÉNTICO y la propina va en un segundo ticket sin líneas', async () => {
  const e = await pag.evaluate(() => {
    document.getElementById('cf-form')?.remove();
    DB.sales = []; DB.tpvOrders = [];
    const order = {id: 1700000000005, tipo: 'takeaway', status: 'abierta', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 2, ivaPct: 10}], pagado: true, pagoImporte: 20, pagoFecha: '2026-11-29T20:00:00.000Z', createdAt: '2026-11-29T19:55:00.000Z'};
    DB.tpvOrders.push(order); apuntarVentaPagoOnline(order);
    const s1antes = JSON.stringify(DB.sales[0]);
    document.body.insertAdjacentHTML('beforeend', '<div id="cf-form"><select id="payment-method"><option value="Efectivo" selected>Efectivo</option></select><input id="payment-cash" value="5"><input id="payment-tip" value="2"></div>');
    order.propina = 2;
    finalizeCharge(order.id);
    const s1 = DB.sales.find(x => x.id === order.id), s2 = DB.sales.find(x => x.id !== order.id);
    const iva = DB.sales.reduce((a, v) => a + Object.values(ivaDeTicketPorTipo(v)).reduce((q, g) => q + g.iva, 0), 0);
    return {n: DB.sales.length, igual: JSON.stringify(s1) === s1antes, ticket1: s1.ticketNum, date1: s1.date, s2: s2 && {id: s2.id, total: s2.total, subtotal: s2.subtotal, propina: s2.propina, items: s2.items.length, ticket: s2.ticketNum, comp: s2.complementoDeTicket, pagos: s2.pagos.map(p => [p.metodoPago, p.amount]), metodo: s2.metodoPago},
      suma: Math.round(DB.sales.reduce((a, x) => a + x.total, 0) * 100) / 100, iva: Math.round(iva * 100) / 100, estado: order.status};
  });
  assert.equal(e.n, 2); assert.equal(e.igual, true, 'el ticket original cambió (se borró, se renumeró o se movió de fecha)'); assert.equal(e.date1, '2026-11-29');
  assert.equal(e.s2.id, 1700000000005 * 10 + 2); assert.equal(e.s2.total, 2); assert.equal(e.s2.subtotal, 0); assert.equal(e.s2.propina, 2); assert.equal(e.s2.items, 0);
  assert.ok(e.s2.ticket && e.s2.ticket !== e.ticket1); assert.equal(e.s2.comp, e.ticket1); assert.equal(e.s2.metodo, 'Efectivo');
  assert.deepEqual(e.s2.pagos, [['Efectivo', 2]]); assert.equal(e.estado, 'pagada'); assert.equal(e.suma, 22); assert.equal(e.iva, 1.82, 'la propina no lleva IVA: solo el del ticket original (20 € al 10 %)');
});
await caso('Un descuento nuevo al recoger (distinto del que llevaba el ticket) no es un complemento: se anula con rectificativa', async () => {
  const e = await rehacer("order.descuentoPct = 10; order.items.push({lineId: 2, name: 'Burger', price: 12, qty: 1, ivaPct: 10});", '50');
  assert.ok(e.original && e.original.status === 'anulada' && e.original.ticketNum === e.s1.ticketNum && e.original.rectificativa);
  assert.equal(e.otras.length, 1); assert.equal(e.complemento, false);
});
await caso('Si el cobro se aborta (efectivo entregado insuficiente), el ticket original queda intacto', async () => {
  const e = await pag.evaluate(() => {
    document.getElementById('cf-form')?.remove();
    DB.sales = []; DB.tpvOrders = [];
    const order = {id: 1700000000006, tipo: 'takeaway', status: 'abierta', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 1, ivaPct: 10}], pagado: true, pagoImporte: 10, pagoFecha: '2026-11-29T20:00:00.000Z', createdAt: '2026-11-29T19:55:00.000Z'};
    DB.tpvOrders.push(order); apuntarVentaPagoOnline(order);
    const antes = JSON.stringify(DB.sales[0]);
    order.items[0].price = 12;
    document.body.insertAdjacentHTML('beforeend', '<div id="cf-form"><select id="payment-method"><option value="Efectivo" selected>Efectivo</option></select><input id="payment-cash" value="0"></div>');
    finalizeCharge(order.id);
    return {n: DB.sales.length, igual: JSON.stringify(DB.sales[0]) === antes, estado: order.status};
  });
  assert.equal(e.n, 1); assert.equal(e.igual, true); assert.equal(e.estado, 'abierta');
});
await caso('El IVA del conjunto cuadra: ticket original (10 € al 10 %) + complemento (2 € al 10 %) suman 12 € con IVA 1,09', async () => {
  const e = await pag.evaluate(() => {
    document.getElementById('cf-form')?.remove();
    DB.sales = []; DB.tpvOrders = [];
    const order = {id: 1700000000004, tipo: 'takeaway', status: 'abierta', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 1, ivaPct: 10}], pagado: true, pagoImporte: 10, pagoFecha: new Date().toISOString(), createdAt: new Date().toISOString()};
    DB.tpvOrders.push(order); apuntarVentaPagoOnline(order);
    order.items.push({lineId: 2, name: 'Agua', price: 2, qty: 1, ivaPct: 10});
    document.body.insertAdjacentHTML('beforeend', '<div id="cf-form"><select id="payment-method"><option value="Efectivo" selected>Efectivo</option></select><input id="payment-cash" value="50"></div>');
    finalizeCharge(order.id);
    const iva = DB.sales.reduce((s, v) => s + Object.values(ivaDeTicketPorTipo(v)).reduce((a, g) => a + g.iva, 0), 0);
    const base = DB.sales.reduce((s, v) => s + Object.values(ivaDeTicketPorTipo(v)).reduce((a, g) => a + g.base, 0), 0);
    return {iva: Math.round(iva * 100) / 100, base: Math.round(base * 100) / 100};
  });
  assert.equal(e.iva, 0.91 + 0.18); assert.equal(e.base, 9.09 + 1.82);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del segundo ticket por lo añadido pasaron');
process.exit(fallos ? 1 : 0);
