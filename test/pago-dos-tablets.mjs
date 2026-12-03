// Dinero (GG-037): dos tablets que reciben a la vez la MISMA confirmación de pago con tarjeta no duplican la comisión al sincronizar. ✅ = la defensa funciona.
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
await caso('El id de la comisión sale de la referencia del pago: igual en dos aparatos, distinto entre pagos y entero seguro', async () => {
  const r = await pag.evaluate(() => [idDeRefDePago('ref-abc'), idDeRefDePago('ref-abc'), idDeRefDePago('ref-abd'), Number.isSafeInteger(idDeRefDePago('x'))]);
  assert.equal(r[0], r[1]); assert.notEqual(r[0], r[2]); assert.equal(r[3], true);
});
await caso('Dos aparatos anotan la misma comisión por separado; al fusionar sus gastos queda UNA sola', async () => {
  const r = await pag.evaluate(() => {
    const anotar = () => { DB.ge.variables = []; apuntarComisionPagoOnline({orderRef: 'pago-123', comision: 0.5}, 20); return JSON.parse(JSON.stringify(DB.ge.variables)); };
    const deA = anotar(), deB = anotar();   // cada tablet, sin haber sincronizado, la apunta
    const fusion = mergeArraysById(deA, deB);
    return {nA: deA.length, nB: deB.length, idsIguales: deA[0].id === deB[0].id, fusion: fusion.length};
  });
  assert.equal(r.nA, 1); assert.equal(r.nB, 1); assert.equal(r.idsIguales, true); assert.equal(r.fusion, 1, JSON.stringify(r));
});
await caso('En un aparato, la misma confirmación aplicada dos veces sigue sin duplicar (como antes)', async () => {
  const n = await pag.evaluate(() => { DB.ge.variables = []; apuntarComisionPagoOnline({orderRef: 'p9', comision: 0.3}, 10); apuntarComisionPagoOnline({orderRef: 'p9', comision: 0.3}, 10); return DB.ge.variables.length; });
  assert.equal(n, 1);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de pago con dos tablets pasaron');
process.exit(fallos ? 1 : 0);
