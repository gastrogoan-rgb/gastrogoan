// Tanda 2 (dinero): lo que no cabía en las pruebas de cada tema.
//  · N9: lo pagado online (QR de mesa, señal) que SUPERA la cuenta no se mete entero en `pagos` de la venta: el sobrante va a «Pagos sin pedido» para devolverlo.
//  · N10: la cola de VeriFactu escribe el resultado en la venta VIVA (la fusión con otro aparato pudo sustituir el objeto durante el envío) y no pisa un «enviada».
// Cuentas hechas a mano. Puerto: GG_PUERTO (por defecto 8950).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = parseInt(process.env.GG_PUERTO) || 8950;
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent|workers\.dev|stripe/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await pag.evaluate(() => {
  window.renderPaymentModal = () => {}; window.renderTPV = () => {}; window.openTicketDeliveryModal = () => {}; window.openCashDrawerOnSale = () => {};
  window.__avisos = []; window.showToast = m => window.__avisos.push(String(m));
});

await caso('N9: mesa de 50 €, 30 € pagados por QR, se anula un plato de 30 € → total 20 €: la venta lleva 20 € de pagos y los 10 € sobrantes quedan en «Pagos sin pedido»', async () => {
  const r = await pag.evaluate(() => {
    DB.sales = []; DB.tpvOrders = []; DB.unmatchedOnlinePayments = [];
    const o = {id: 990001, tipo: 'mesa', tableId: null, status: 'abierta', items: [{lineId: 'a', name: 'Cena', price: 20, qty: 1}], descuentoPct: 0, propina: 0, pagosMesaQr: [{importe: 30, ref: 'r1'}]};
    DB.tpvOrders.push(o);
    const v = finalizeCharge(o.id);
    return {total: v && v.total, pagos: v && v.pagos.map(p => [p.metodoPago, p.amount]), suma: v && Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) / 100, sin: DB.unmatchedOnlinePayments.map(u => [u.amount, u.motivo])};
  });
  assert.equal(r.total, 20); assert.equal(r.suma, 20, JSON.stringify(r.pagos)); assert.deepEqual(r.sin, [[10, 'sobrante-al-cobrar']]);
});
await caso('N9: pagado online EXACTO no genera ningún sobrante (la mesa de siempre sigue igual)', async () => {
  const r = await pag.evaluate(() => {
    DB.sales = []; DB.tpvOrders = []; DB.unmatchedOnlinePayments = [];
    const o = {id: 990002, tipo: 'mesa', tableId: null, status: 'abierta', items: [{lineId: 'a', name: 'Cena', price: 20, qty: 1}], descuentoPct: 0, propina: 0, pagosMesaQr: [{importe: 20, ref: 'r1'}]};
    DB.tpvOrders.push(o);
    const v = finalizeCharge(o.id);
    return {suma: Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) / 100, total: v.total, sin: DB.unmatchedOnlinePayments.length};
  });
  assert.equal(r.suma, 20); assert.equal(r.total, 20); assert.equal(r.sin, 0);
});
await caso('N9: la señal de reserva mayor que lo consumido (señal 30 €, cuenta 20 €) se recorta y el resto va a devolver', async () => {
  const r = await pag.evaluate(() => {
    DB.sales = []; DB.tpvOrders = []; DB.unmatchedOnlinePayments = [];
    const o = {id: 990003, tipo: 'mesa', tableId: null, status: 'abierta', items: [{lineId: 'a', name: 'Cena', price: 20, qty: 1}], descuentoPct: 0, propina: 0, depositAmount: 30};
    DB.tpvOrders.push(o);
    const v = finalizeCharge(o.id);
    return {suma: Math.round(v.pagos.reduce((a, p) => a + p.amount, 0) * 100) / 100, sin: DB.unmatchedOnlinePayments.map(u => u.amount)};
  });
  assert.equal(r.suma, 20); assert.deepEqual(r.sin, [10]);
});
await caso('N10: si la fusión sustituye el objeto de la venta durante el envío a VeriFactu, el resultado queda en la venta viva y no se reenvía', async () => {
  const r = await pag.evaluate(async () => {
    DB.sales = [{id: 'vf1', date: todayStr(), total: 5, items: [], pagos: [], verifactu: {status: 'pending'}}];
    window.verifactuConfig = () => ({enabled: true, provider: 'x', apiKey: 'k'});
    let envios = 0;
    window.submitSaleToVerifactuProvider = async (sale) => { envios++; DB.sales = [Object.assign({}, DB.sales[0], {verifactu: {status: 'pending'}})]; await new Promise(r => setTimeout(r, 10)); return {invoiceId: 'F-1'}; };
    window.saveDB = () => {}; window.verifactuProcessing = false;
    await processVerifactuQueue();
    return {estado: DB.sales[0].verifactu.status, id: DB.sales[0].verifactu.invoiceId, envios};
  });
  assert.equal(r.estado, 'sent'); assert.equal(r.id, 'F-1');
});
await caso('N10: un «enviada» que dejó otro aparato mientras tanto no se pisa con el resultado de este', async () => {
  const r = await pag.evaluate(async () => {
    DB.sales = [{id: 'vf2', date: todayStr(), total: 5, items: [], pagos: [], verifactu: {status: 'pending'}}];
    window.verifactuConfig = () => ({enabled: true, provider: 'x', apiKey: 'k'});
    window.submitSaleToVerifactuProvider = async () => { DB.sales = [Object.assign({}, DB.sales[0], {verifactu: {status: 'sent', invoiceId: 'DEL-OTRO'}})]; throw new Error('timeout'); };
    window.saveDB = () => {}; window.verifactuProcessing = false;
    await processVerifactuQueue();
    return DB.sales[0].verifactu;
  });
  assert.equal(r.status, 'sent'); assert.equal(r.invoiceId, 'DEL-OTRO');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de dinero de la tanda 2 pasaron');
process.exit(fallos ? 1 : 0);
