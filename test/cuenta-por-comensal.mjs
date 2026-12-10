// A4 (GG-066): al dividir la cuenta POR CONSUMO con descuento, la suma de las partes es SIEMPRE el total de la venta (al céntimo). ✅ = la defensa funciona.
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
// Reparte `items` ([{price, qty}]) entre n comensales con asignación dada y devuelve [partes en céntimos, total esperado en céntimos].
const repartir = (items, n, asignacion, descuentoPct, costeEnvio, propina) => pag.evaluate((items, n, asig, d, envio, prop) => {
  const order = {id: 'o-test', items: items.map((i, k) => ({name: 'plato' + k, price: i.price, qty: i.qty})), descuentoPct: d, costeEnvio: envio, propina: prop, tipo: 'mesa'};
  DB.tpvOrders = [order];
  const html = [`<input id="split-items-n" value="${n}">`].concat(items.flatMap((it, k) => Array.from({length: it.qty}, (_, u) => `<select id="split-item-assign-${k}-${u}"><option value="${asig[k][u]}" selected>${asig[k][u]}</option></select>`))).join('');
  const viejo = document.getElementById('tmp-split'); if(viejo) viejo.remove();
  const d0 = document.createElement('div'); d0.id = 'tmp-split'; d0.innerHTML = html; document.body.appendChild(d0);
  window.renderPaymentModal = () => {};
  generateItemsSplit('o-test');
  const base = orderTotal(order);
  const total = roundMoney(base - roundMoney(base * d / 100)) + prop;
  return [order.splitPayments.map(p => Math.round(p.amount * 100)), Math.round(total * 100)];
}, items, n, asignacion, descuentoPct, costeEnvio, propina);
await caso('3 × 1,05 € con 10 % entre 3 comensales: las partes suman el total (2,83 €), no 2,85 €', async () => {
  const [p, t] = await repartir([{price: 1.05, qty: 3}], 3, [[1, 2, 3]], 10, 0, 0);
  assert.equal(t, 283); assert.equal(p.reduce((a, b) => a + b, 0), 283, JSON.stringify(p)); assert.ok(p.every(x => x >= 94 && x <= 95), JSON.stringify(p));
});
await caso('Sin descuento nada cambia: 2 × 7,50 € entre 2 = 7,50 + 7,50', async () => {
  const [p, t] = await repartir([{price: 7.5, qty: 2}], 2, [[1, 2]], 0, 0, 0); assert.deepEqual(p, [750, 750]); assert.equal(t, 1500);
});
await caso('Con envío y propina que no se reparten exactos: la suma sigue siendo el total', async () => {
  const [p, t] = await repartir([{price: 3.33, qty: 2}, {price: 4.1, qty: 1}], 3, [[1, 2], [3]], 15, 2.5, 1);
  assert.equal(p.reduce((a, b) => a + b, 0), t, JSON.stringify(p) + ' vs ' + t); assert.ok(p.every(x => x >= 0));
});
await caso('Barrido: 200 combinaciones de precios, descuento y comensales cuadran al céntimo', async () => {
  const malos = await pag.evaluate(() => {
    const malos = []; let sem = 7; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for(let k = 0; k < 200; k++){
      const n = 2 + Math.floor(rnd() * 5), nl = 1 + Math.floor(rnd() * 4), d = [0, 5, 10, 12.5, 15, 20, 33][Math.floor(rnd() * 7)];
      const items = Array.from({length: nl}, () => ({name: 'x', price: Math.round((0.5 + rnd() * 30) * 100) / 100, qty: 1 + Math.floor(rnd() * 4)}));
      const envio = rnd() < 0.3 ? Math.round(rnd() * 500) / 100 : 0, prop = rnd() < 0.3 ? Math.round(rnd() * 300) / 100 : 0;
      const order = {id: 'b', items, descuentoPct: d, costeEnvio: envio, propina: prop};
      DB.tpvOrders = [order];
      const asig = items.map(it => Array.from({length: it.qty}, () => 1 + Math.floor(rnd() * n)));
      const d0 = document.getElementById('tmp-split'); if(d0) d0.remove();
      const h = document.createElement('div'); h.id = 'tmp-split'; h.innerHTML = `<input id="split-items-n" value="${n}">` + items.flatMap((it, i) => asig[i].map((v, u) => `<select id="split-item-assign-${i}-${u}"><option value="${v}" selected>${v}</option></select>`)).join(''); document.body.appendChild(h);
      generateItemsSplit('b');
      const base = orderTotal(order), total = Math.round((roundMoney(base - roundMoney(base * d / 100)) + prop) * 100);
      const suma = order.splitPayments.reduce((a, p) => a + Math.round(p.amount * 100), 0);
      if(suma !== total) malos.push({d, n, total, suma});
    }
    return malos;
  });
  assert.equal(malos.length, 0, JSON.stringify(malos.slice(0, 3)));
});
await caso('A partes iguales con descuento: 55,90 € al 15 % entre 5 = 47,51 € en total (no 47,52 €)', async () => {
  const r = await pag.evaluate(() => {
    window.renderPaymentModal = () => {};
    const o = {id: 'eq1', items: [{name: 'x', price: 55.9, qty: 1}], descuentoPct: 15, costeEnvio: 0, propina: 0, tipo: 'mesa'};
    DB.tpvOrders = [o];
    const el = document.getElementById('split-equal-n') || Object.assign(document.createElement('input'), {id: 'split-equal-n'}); el.value = '5'; document.body.appendChild(el);
    generateEqualSplit('eq1');
    return Math.round(o.splitPayments.reduce((a, p) => a + p.amount, 0) * 100);
  });
  assert.equal(r, 4751);
});
await caso('Barrido: 400 cuentas a partes iguales con descuento, envío y propina: las partes suman lo que cobra finalizeSplitOrder y la venta cierra con pagos = total', async () => {
  const malos = await pag.evaluate(() => {
    window.renderPaymentModal = () => {}; window.renderTPV = () => {}; window.openTicketDeliveryModal = () => {}; window.openCashDrawerOnSale = () => {}; window.showToast = () => {};
    const malos = []; let sem = 5; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    const el = document.getElementById('split-equal-n') || Object.assign(document.createElement('input'), {id: 'split-equal-n'}); document.body.appendChild(el);
    for(let k = 0; k < 400; k++){
      const n = 2 + Math.floor(rnd() * 6), nl = 1 + Math.floor(rnd() * 4), d = [0, 5, 10, 12.5, 15, 20, 33][Math.floor(rnd() * 7)];
      const items = Array.from({length: nl}, (_, i) => ({lineId: 'l' + i, name: 'x' + i, price: Math.round((0.5 + rnd() * 30) * 100) / 100, qty: 1 + Math.floor(rnd() * 4)}));
      const envio = rnd() < 0.3 ? Math.round(rnd() * 500) / 100 : 0, prop = rnd() < 0.3 ? Math.round(rnd() * 300) / 100 : 0;
      const o = {id: 'eqb' + k, items, descuentoPct: d, costeEnvio: envio, propina: prop, tipo: 'mesa', status: 'abierta'};
      DB.tpvOrders = [o]; DB.sales = [];
      el.value = String(n); generateEqualSplit(o.id);
      const partes = Math.round(o.splitPayments.reduce((a, p) => a + p.amount, 0) * 100);
      const base = orderTotal(o), esperado = Math.round((roundMoney(base - roundMoney(base * d / 100)) + prop) * 100);
      o.splitPayments.forEach(p => { p.paid = true; p.metodoPago = 'Efectivo'; });
      finalizeSplitOrder(o.id);
      const v = DB.sales[0];
      const pagos = v ? Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) : null;
      if(partes !== esperado || !v || Math.round(v.total * 100) !== partes || pagos !== partes) malos.push({n, d, partes, esperado, total: v && v.total, pagos});
    }
    return malos;
  });
  assert.equal(malos.length, 0, malos.length + ' cuentas no cuadran, p. ej. ' + JSON.stringify(malos.slice(0, 2)));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de cuenta por comensal pasaron');
process.exit(fallos ? 1 : 0);
