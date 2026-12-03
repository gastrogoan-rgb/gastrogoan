// Dinero (GG-033): anular una línea YA PAGADA online deja constancia del dinero a devolver (antes desaparecía sin rastro). ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const montar = (items) => pag.evaluate((items) => {
  window.showToast = () => {}; window.renderTableOrderModal = () => {}; window.printAnulacionIfEnabled = () => {};
  DB.tables = [{id: 1, name: 'Mesa 1'}]; DB.voidLog = []; DB.unmatchedOnlinePayments = [];
  DB.tpvOrders = [{id: 'o1', tableId: 1, status: 'abierta', items: items.map((i, k) => Object.assign({name: 'Plato' + k, estado: ''}, i))}];
  const mk = (id, v) => { let e = document.getElementById(id); if(!e){ e = document.createElement('input'); e.id = id; document.body.appendChild(e); } e.value = v; };
  mk('void-reason-select', 'cliente_cambio'); mk('void-reason-other', ''); mk('void-responsable-sel', '');
}, items);
const anular = (idx, type, delta) => pag.evaluate((idx, type, delta) => { voidPending = {orderId: 'o1', idx, type, delta}; confirmVoidLine(); return {pend: JSON.parse(JSON.stringify(DB.unmatchedOnlinePayments)), log: JSON.parse(JSON.stringify(DB.voidLog)), items: DB.tpvOrders[0].items.length}; }, idx, type, delta);
await caso('Quitar una línea pagada online (2 × 9,50 €): quedan 19 € en «Pagos sin pedido» con plato, mesa y referencia, y el registro de anulaciones lo marca', async () => {
  await montar([{price: 9.5, qty: 2, pagadoOnline: true, pagoRef: 'ref-1'}]); const r = await anular(0, 'remove', null);
  assert.equal(r.pend.length, 1); assert.equal(r.pend[0].amount, 19); assert.equal(r.pend[0].orderRef, 'ref-1'); assert.equal(r.pend[0].plato, 'Plato0'); assert.equal(r.pend[0].mesa, 'Mesa 1');
  assert.equal(r.log[0].pagadoOnline, true); assert.equal(r.log[0].importePagado, 19); assert.equal(r.items, 0);
});
await caso('Bajar solo 1 de 3 unidades de una línea pagada online: solo se anota el importe de esa unidad', async () => {
  await montar([{price: 4, qty: 3, pagadoOnline: true, pagoRef: 'ref-2'}]); const r = await anular(0, 'qty', -1);
  assert.equal(r.pend.length, 1); assert.equal(r.pend[0].amount, 4); assert.equal(r.items, 1);
});
await caso('Una línea NO pagada online no genera nada (como siempre)', async () => {
  await montar([{price: 5, qty: 1}]); const r = await anular(0, 'remove', null); assert.equal(r.pend.length, 0); assert.ok(!r.log[0].pagadoOnline);
});
await caso('La ventana de «Pagos sin pedido» enseña la línea anulada con su plato', async () => {
  await montar([{price: 7, qty: 1, pagadoOnline: true, pagoRef: 'ref-3'}]); await anular(0, 'remove', null);
  const html = await pag.evaluate(() => { openUnmatchedPaymentsModal(); return document.querySelector('.modal') ? document.querySelector('.modal').innerText : ''; });
  assert.match(html, /Plato0/); assert.match(html, /7/);
});
await caso('«Pagos sin pedido» se fusiona por id y con lápidas (dos aparatos que anotan cada uno el suyo no se pisan; el resuelto no resucita)', async () => {
  const r = await pag.evaluate(() => [MERGEABLE_ARRAYS.has('unmatchedOnlinePayments'), ARRAYS_CON_LAPIDA.has('unmatchedOnlinePayments'), mergeArraysById([{id: 1, amount: 5}], [{id: 2, amount: 7}]).length]);
  assert.deepEqual(r, [true, true, 2]);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de anular una línea pagada pasaron');
process.exit(fallos ? 1 : 0);
