// Dinero (GG-034): un vale regalo canjeado en un aparato no recupera saldo al sincronizar con otro (los canjes se UNEN). ✅ = la defensa funciona.
// Tanda 2 (P2): el canje no pasa del saldo vivo (tampoco en una cuenta dividida que reservó el vale) y la DEVOLUCIÓN de un canje (venta anulada, «deshacer»)
// queda marcada en el propio canje (`devuelto`), de modo que la fusión con otro aparato no la deshace.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${parseInt(process.env.GG_PUERTO) || 8950}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const ev = (f, ...a) => pag.evaluate(f, ...a);
await caso('«giftVouchers» es un array fusionable y con lápidas (antes el de la nube ganaba entero)', async () => {
  const r = await ev(() => [MERGEABLE_ARRAYS.has('giftVouchers'), ARRAYS_CON_LAPIDA.has('giftVouchers')]); assert.deepEqual(r, [true, true]);
});
await caso('Dos tablets canjean 30 € y 20 € del MISMO vale de 100 € sin sincronizar: al fusionar el saldo es 50 € (no 70 ni 80)', async () => {
  const r = await ev(() => {
    const base = {id: 7, code: 'V-1', importe: 100, anulado: false, canjes: []};
    const A = [Object.assign({}, base, {canjes: [{fecha: '2026-12-03', importe: 30, venta: 'a1', nota: ''}]})];
    const B = [Object.assign({}, base, {canjes: [{fecha: '2026-12-03', importe: 20, venta: 'b1', nota: ''}]})];
    const m = mergeValesRegalo(A, B), m2 = mergeValesRegalo(B, A);
    return {s1: valeSaldo(m[0]), s2: valeSaldo(m2[0]), n: m[0].canjes.length};
  });
  assert.equal(r.s1, 50); assert.equal(r.s2, 50, 'depende del orden'); assert.equal(r.n, 2);
});
await caso('El mismo canje llegando por los dos lados no se cuenta dos veces', async () => {
  const r = await ev(() => { const k = {fecha: '2026-12-03', importe: 30, venta: 'a1', nota: ''}; const v = () => [{id: 1, importe: 100, canjes: [Object.assign({}, k)]}]; return valeSaldo(mergeValesRegalo(v(), v())[0]); });
  assert.equal(r, 70);
});
await caso('Un vale anulado o canjeado entero en un aparato NO resucita con el otro; vales distintos creados a la vez se conservan los dos', async () => {
  const r = await ev(() => {
    const m = mergeValesRegalo([{id: 1, importe: 50, anulado: true}, {id: 2, importe: 10}], [{id: 1, importe: 50}, {id: 3, importe: 25}]);
    const m2 = mergeValesRegalo([{id: 1, importe: 50, canjes: []}], [{id: 1, importe: 50, redeemed: true}]);
    return {anulado: m.find(x => x.id === 1).anulado, ids: m.map(x => x.id).sort(), redeemed: m2[0].redeemed, saldo: valeSaldo(m2[0])};
  });
  assert.equal(r.anulado, true); assert.deepEqual(r.ids, [1, 2, 3]); assert.equal(r.redeemed, true); assert.equal(r.saldo, 0);
});
await caso('Vales sin canjes ni conflicto se comportan como siempre (un solo aparato, o nube vacía)', async () => {
  const r = await ev(() => [mergeValesRegalo([], [{id: 1}]).length, mergeValesRegalo([{id: 1}], []).length, mergeValesRegalo([{id: 1, importe: 5}], [{id: 1, importe: 5}]).length]);
  assert.deepEqual(r, [1, 1, 1]);
});

await caso('canjearValeEnCobro rechaza lo que pase del saldo vivo (50 € + 30 € sobre un vale de 50 €) y no toca el vale', async () => {
  const r = await ev(() => {
    DB.giftVouchers = [{id: 91, code: 'TOPE-1', tipo: 'importe', importe: 50, createdAt: new Date().toISOString(), fiscal: 'polivalente'}];
    const a = canjearValeEnCobro(91, 50, {id: 'v1'});
    const b = canjearValeEnCobro(91, 30, {id: 'v2'});
    const v = DB.giftVouchers[0];
    return {a, b, canjes: v.canjes.length, usado: v.canjes.reduce((s, k) => s + k.importe, 0), saldo: valeSaldo(v)};
  });
  assert.equal(r.a, true); assert.equal(r.b, false); assert.equal(r.canjes, 1); assert.equal(r.usado, 50); assert.equal(r.saldo, 0);
});
await caso('Cuenta dividida: el vale reservado en una parte se revalida al cerrar; si otra cuenta lo gastó, NO se cierra ni se canjea de más', async () => {
  const r = await ev(() => {
    window.renderPaymentModal = () => {}; window.renderTPV = () => {}; window.openTicketDeliveryModal = () => {}; window.openCashDrawerOnSale = () => {};
    window.__avisos = []; window.showToast = m => window.__avisos.push(String(m));
    const ensure = (id) => { let el = document.getElementById(id); if(!el){ el = document.createElement('input'); el.id = id; document.body.appendChild(el); } return el; };
    DB.sales = []; DB.tpvOrders = [];
    DB.giftVouchers = [{id: 92, code: 'ABCD1234', tipo: 'importe', importe: 50, createdAt: new Date().toISOString(), fiscal: 'polivalente'}];
    const m1 = {id: 880012, tipo: 'mesa', status: 'abierta', items: [{lineId: 'b', name: 'Cena', price: 30, qty: 2}], descuentoPct: 0, propina: 0};
    DB.tpvOrders.push(m1); ensure('split-equal-n').value = '2'; generateEqualSplit(m1.id);
    ensure('split-part-vale').value = 'ABCD1234'; aplicarValeEnParte(m1.id, 1);               // reserva 30 € en la parte 1
    const reservado = m1.splitPayments[0].valeImporte;
    // Mesa 2 paga 50 € enteros con el mismo código mientras la mesa 1 sigue abierta
    const m2 = {id: 880013, tipo: 'mesa', status: 'abierta', items: [{lineId: 'c', name: 'Comida', price: 50, qty: 1}], descuentoPct: 0, propina: 0};
    DB.tpvOrders.push(m2); ensure('payment-vale-code').value = 'ABCD1234'; aplicarValeEnCobro(m2.id);
    const sel = document.createElement('select'); sel.id = 'payment-method'; sel.innerHTML = '<option value="Efectivo" selected>Efectivo</option>'; document.body.appendChild(sel); ensure('payment-cash').value = '0';
    finalizeCharge(m2.id);
    // Mesa 1 intenta cerrar
    m1.splitPayments.forEach(p => { p.paid = true; p.metodoPago = p.valeImporte >= p.amount ? 'Vale' : 'Efectivo'; });
    finalizeSplitOrder(m1.id);
    const v = DB.giftVouchers[0];
    return {reservado, usado: v.canjes.reduce((s, k) => s + k.importe, 0), ventaMesa1: DB.sales.some(x => x.id === m1.id), estado: m1.status, valeEnParte: m1.splitPayments.some(p => p.valeId), pendientes: m1.splitPayments.filter(p => !p.paid).length, avisos: window.__avisos.slice(-1)};
  });
  assert.equal(r.reservado, 30); assert.equal(r.usado, 50, 'el vale se gastó por encima de su saldo'); assert.equal(r.ventaMesa1, false); assert.equal(r.estado, 'abierta');
  assert.equal(r.valeEnParte, false, 'el vale sigue puesto en una parte'); assert.equal(r.pendientes, 1);
  assert.ok(/vale|val|voucher/i.test(r.avisos[0] || ''), JSON.stringify(r.avisos));
});
await caso('Cuenta dividida con el vale intacto sigue cerrando y canjea justo lo reservado', async () => {
  const r = await ev(() => {
    DB.sales = []; DB.tpvOrders = [];
    DB.giftVouchers = [{id: 93, code: 'OKOK0001', tipo: 'importe', importe: 50, createdAt: new Date().toISOString(), fiscal: 'polivalente'}];
    const ensure = (id) => { let el = document.getElementById(id); if(!el){ el = document.createElement('input'); el.id = id; document.body.appendChild(el); } return el; };
    const o = {id: 880014, tipo: 'mesa', status: 'abierta', items: [{lineId: 'b', name: 'Cena', price: 30, qty: 2}], descuentoPct: 0, propina: 0};
    DB.tpvOrders.push(o); ensure('split-equal-n').value = '2'; generateEqualSplit(o.id);
    ensure('split-part-vale').value = 'OKOK0001'; aplicarValeEnParte(o.id, 1);
    o.splitPayments.forEach(p => { p.paid = true; p.metodoPago = p.valeImporte >= p.amount ? 'Vale' : 'Efectivo'; });
    finalizeSplitOrder(o.id);
    const v = DB.giftVouchers[0];
    return {venta: DB.sales.length, usado: v.canjes.reduce((s, k) => s + k.importe, 0), saldo: valeSaldo(v)};
  });
  assert.equal(r.venta, 1); assert.equal(r.usado, 30); assert.equal(r.saldo, 20);
});
await caso('Anular la venta pagada con vale devuelve el saldo Y la fusión con la otra tablet (que aún tiene el canje) no lo vuelve a gastar', async () => {
  const r = await ev(() => {
    const base = {id: 94, code: 'ZZZZ9999', tipo: 'importe', importe: 40, createdAt: new Date().toISOString(), canjes: [{fecha: todayStr(), importe: 40, nota: 'Cobro en el TPV', venta: 555}], redeemed: true};
    const enB = JSON.parse(JSON.stringify(base)); DB.giftVouchers = [JSON.parse(JSON.stringify(base))];
    devolverValeDeVenta({id: 555, valeId: 94});
    const saldoA = valeSaldo(DB.giftVouchers[0]), marcado = !!(DB.giftVouchers[0].canjes[0] && DB.giftVouchers[0].canjes[0].devuelto);
    const enB2 = mergeValesRegalo([enB], JSON.parse(JSON.stringify(DB.giftVouchers)))[0];
    const enA2 = mergeValesRegalo(JSON.parse(JSON.stringify(DB.giftVouchers)), [enB2])[0];
    const enB3 = mergeValesRegalo(JSON.parse(JSON.stringify(DB.giftVouchers)), [enB])[0];   // el otro orden (llega el remoto viejo)
    return {saldoA, marcado, saldoB: valeSaldo(enB2), redeemedB: enB2.redeemed, saldoA2: valeSaldo(enA2), saldoB3: valeSaldo(enB3), estado: valeEstado(enB2)};
  });
  assert.equal(r.saldoA, 40); assert.equal(r.marcado, true, 'el canje devuelto debe quedar marcado, no borrado'); assert.equal(r.saldoB, 40); assert.equal(r.redeemedB, false); assert.equal(r.saldoA2, 40); assert.equal(r.saldoB3, 40); assert.equal(r.estado, 'pendiente');
});
await caso('«Deshacer último canje» también sobrevive a la fusión, y un canje nuevo posterior sí cuenta', async () => {
  const r = await ev(() => {
    const k1 = {fecha: todayStr(), importe: 30, nota: ''}, k2 = {fecha: todayStr(), importe: 20, nota: ''};   // canjes manuales: uno que pagó una venta del TPV no se deshace aquí (se anula la venta)
    const base = {id: 95, code: 'UNDO0001', tipo: 'importe', importe: 100, createdAt: new Date().toISOString(), canjes: [k1, k2]};
    const enB = JSON.parse(JSON.stringify(base)); DB.giftVouchers = [JSON.parse(JSON.stringify(base))];
    window.renderClientes = () => {};
    valeDeshacerCanje(95);
    const a = DB.giftVouchers[0], saldoA = valeSaldo(a);
    const m = mergeValesRegalo([enB], [JSON.parse(JSON.stringify(a))])[0];
    const tras = canjearValeEnCobro(95, 70, {id: 'c'});                                   // el saldo devuelto (70) se puede volver a gastar entero
    return {saldoA, saldoM: valeSaldo(m), n: m.canjes.length, tras, saldoFinal: valeSaldo(DB.giftVouchers[0]), estadoFinal: valeEstado(DB.giftVouchers[0])};
  });
  assert.equal(r.saldoA, 70); assert.equal(r.saldoM, 70); assert.equal(r.n, 2); assert.equal(r.tras, true); assert.equal(r.saldoFinal, 0); assert.equal(r.estadoFinal, 'canjeado');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de vales con dos aparatos pasaron');
process.exit(fallos ? 1 : 0);
