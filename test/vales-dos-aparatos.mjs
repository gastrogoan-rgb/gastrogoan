// Dinero (GG-034): un vale regalo canjeado en un aparato no recupera saldo al sincronizar con otro (los canjes se UNEN). ✅ = la defensa funciona.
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
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de vales con dos aparatos pasaron');
process.exit(fallos ? 1 : 0);
