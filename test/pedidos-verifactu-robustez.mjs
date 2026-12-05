// GG-039 (deshacer una recepción no borra gastos de un mes cerrado) y GG-061 (la cola de VeriFactu no se queda parada por una excepción).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'fs';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await caso('Deshacer una recepción cuyos gastos están en un mes CERRADO no borra nada', async () => {
  const r = await pag.evaluate(() => {
    DB.ge.cierres = ['2026-10']; DB.ge.variables = [{id: 1, pedidoId: 77, mes: 9, año: 2026, importe: 100}];
    DB.purchaseOrders = [{id: 77, estado: 'RECIBIDO', items: [], gvCreated: true}];
    window.accionSensibleAutorizada = () => true;
    reallyRevertPedidoRecepcion(77, '1234');
    return {gastos: DB.ge.variables.length, estado: DB.purchaseOrders[0].estado};
  });
  assert.equal(r.gastos, 1); assert.equal(r.estado, 'RECIBIDO');
});
await caso('Con el mes ABIERTO sí se deshace y quita sus gastos', async () => {
  const r = await pag.evaluate(() => {
    DB.ge.cierres = []; DB.ge.variables = [{id: 1, pedidoId: 77, mes: 9, año: 2026, importe: 100}];
    DB.purchaseOrders = [{id: 77, estado: 'RECIBIDO', items: [], gvCreated: true}];
    reallyRevertPedidoRecepcion(77, '1234');
    return {gastos: DB.ge.variables.length, estado: DB.purchaseOrders[0].estado};
  });
  assert.equal(r.gastos, 0); assert.equal(r.estado, 'ENVIADO');
});
await navegador.close();
await caso('processVerifactuQueue libera el cerrojo con try/finally', async () => {
  const s = fs.readFileSync(new URL('../js/tpv.js', import.meta.url), 'utf8');
  const i = s.indexOf('async function processVerifactuQueue');
  assert.ok(/verifactuProcessing = true;\s*\/\/[^\n]*\n\s*try\{[\s\S]{0,900}finally \{\s*verifactuProcessing = false;/.test(s.slice(i, i + 3000)));
});
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de robustez de pedidos y VeriFactu pasaron');
process.exit(fallos ? 1 : 0);
