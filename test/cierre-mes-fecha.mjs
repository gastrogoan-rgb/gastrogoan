// A4 (GG-024): el cierre de mes guarda CUÁNDO se cerró; si después entra una venta de ese mes, la app lo avisa. Compatible hacia atrás. ✅ = la defensa funciona.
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
await caso('Cerrar un mes anota su hora en cierresTs y deja `cierres` como la lista de nombres de siempre; reabrir lo quita de la lista', async () => {
  const o = await ev(async () => {
    DB.ge.cierres = []; DB.ge.cierresTs = {}; window.confirmModal = async () => true; window.isGestionLocked = () => false;
    GE.setTePeriodo(2026, 9);
    await GE.toggleCierreTe(); const cerrado = {c: DB.ge.cierres.slice(), ts: Object.assign({}, DB.ge.cierresTs)};
    await GE.toggleCierreTe(); return {cerrado, reabierto: DB.ge.cierres.slice()};
  });
  assert.deepEqual(o.cerrado.c, ['2026-10']); assert.ok(!isNaN(Date.parse(o.cerrado.ts['2026-10'])), JSON.stringify(o)); assert.deepEqual(o.reabierto, []);
});
await caso('Fusión de dos aparatos: gana la hora de cierre MÁS reciente y no se pierde ningún mes', async () => {
  const r = await ev(() => mergeGeCierresTs({'2026-09': '2026-10-02T10:00:00Z', '2026-10': '2026-11-03T09:00:00Z'}, {'2026-09': '2026-10-05T10:00:00Z', '2026-08': '2026-09-01T08:00:00Z'}));
  assert.deepEqual(r, {'2026-09': '2026-10-05T10:00:00Z', '2026-10': '2026-11-03T09:00:00Z', '2026-08': '2026-09-01T08:00:00Z'});
});
await caso('Fusión con una nube sin cierresTs (versión antigua o Firebase quitó el objeto vacío): se conserva lo local', async () => {
  const r = await ev(() => [mergeGeCierresTs({'2026-09': 'x'}, undefined), mergeGeCierresTs(undefined, {'2026-09': 'y'}), mergeGeCierresTs(undefined, undefined)]);
  assert.deepEqual(r, [{'2026-09': 'x'}, {'2026-09': 'y'}, {}]);
});
await caso('Una venta de un mes cerrado creada DESPUÉS del cierre sale en el aviso; una anterior, una anulada o de un mes abierto, no', async () => {
  const r = await ev(() => {
    DB.ge.cierres = ['2026-09']; DB.ge.cierresTs = {'2026-09': '2026-10-03T10:00:00.000Z'};
    DB.sales = [
      {id: 'a', date: '2026-09-20', createdAt: '2026-09-20T20:00:00.000Z', total: 10},            // antes del cierre
      {id: 'b', date: '2026-09-30', createdAt: '2026-10-04T08:00:00.000Z', total: 10},            // después: AVISA
      {id: 'c', date: '2026-09-30', createdAt: '2026-10-04T09:00:00.000Z', total: 10, status: 'anulada'},
      {id: 'd', date: '2026-10-02', createdAt: '2026-10-04T09:00:00.000Z', total: 10}];            // mes abierto
    const v = ventasTrasCierre(); const av = avisoVentasTrasCierre();
    return {v, avisos: av.length, cuenta: av[0] && av[0].count, soloDueno: av[0] && av[0].soloDueno};
  });
  assert.deepEqual(r.v, [{mes: '2026-09', n: 1}]); assert.equal(r.avisos, 1); assert.equal(r.cuenta, 1); assert.equal(r.soloDueno, true);
});
await caso('Un cierre ANTIGUO (sin hora guardada) no inventa avisos', async () => {
  const r = await ev(() => { DB.ge.cierres = ['2025-01']; DB.ge.cierresTs = {}; DB.sales = [{id: 'x', date: '2025-01-10', createdAt: '2026-01-01T00:00:00Z', total: 5}]; return ventasTrasCierre().length; });
  assert.equal(r, 0);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del cierre de mes con fecha pasaron');
process.exit(fallos ? 1 : 0);
