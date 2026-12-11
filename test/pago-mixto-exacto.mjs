// GG-067: un pago mixto (efectivo + tarjeta) suma EXACTAMENTE lo que se debe, y el IVA que va a VeriFactu suma el total. ✅ = la defensa funciona.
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
const mixto = (c, k, d) => pag.evaluate((c, k, d) => { const r = repartoMixtoExacto(c, k, d); return [Math.round(r.cash * 100), Math.round(r.card * 100)]; }, c, k, d);
await caso('10,00 € en efectivo + 4,99 € con tarjeta de una cuenta de 15,00 €: las patas suman 15,00 (la tarjeta absorbe el céntimo)', async () => {
  assert.deepEqual(await mixto(10, 4.99, 15), [1000, 500]);
});
await caso('Un céntimo de más también se recorta (10,00 + 5,01 de 15,00)', async () => {
  assert.deepEqual(await mixto(10, 5.01, 15), [1000, 500]);
});
await caso('Sin tarjeta, el efectivo absorbe la diferencia; lo exacto no se toca', async () => {
  assert.deepEqual(await mixto(14.99, 0, 15), [1500, 0]);
  assert.deepEqual(await mixto(7.5, 7.5, 15), [750, 750]);
});
await caso('Cuenta de 2,83 € (3 × 1,05 con 10 %): base + cuota que ve VeriFactu = 2,83 y las patas mixtas también', async () => {
  const r = await pag.evaluate(() => {
    const g = saleIvaGroupsForFiscal({descuentoPct: 10, items: [{name: 'a', price: 1.05, qty: 3, ivaPct: 10}]});
    const m = repartoMixtoExacto(1, 1.82, 2.83);
    return {iva: Math.round(g.reduce((a, x) => a + x.base + x.cuota, 0) * 100), pagos: Math.round((m.cash + m.card) * 100)};
  });
  assert.deepEqual(r, {iva: 283, pagos: 283});
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de pago mixto exacto pasaron');
process.exit(fallos ? 1 : 0);
