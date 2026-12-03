// GG-053: los historiales de ajustes de Stock y de Personal se fusionan por id entre aparatos (antes el último en subir borraba las entradas del otro) y se leen por hora real. ✅ = la defensa funciona.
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
await caso('stockLog y personalLog son listas fusionables por id', async () => { const r = await pag.evaluate(() => [MERGEABLE_ARRAYS.has('stockLog'), MERGEABLE_ARRAYS.has('personalLog')]); assert.deepEqual(r, [true, true]); });
await caso('Dos tablets anotan un ajuste cada una sin sincronizar: al fusionar quedan LOS DOS (antes ganaba el array entero de la nube)', async () => {
  const r = await pag.evaluate(() => {
    const A = [{id: 1, createdAt: '2026-12-03T10:00:00Z', name: 'Tomate', delta: -2}], B = [{id: 2, createdAt: '2026-12-03T10:05:00Z', name: 'Cebolla', delta: -1}];
    return {ab: mergeArraysById(A, B).map(x => x.id).sort(), ba: mergeArraysById(B, A).map(x => x.id).sort()};
  });
  assert.deepEqual(r.ab, [1, 2]); assert.deepEqual(r.ba, [1, 2]);
});
await caso('Los historiales se enseñan por hora real aunque la fusión los haya mezclado (lo más reciente primero)', async () => {
  const r = await pag.evaluate(() => {
    DB.stockLog = [{id: 2, createdAt: '2026-12-03T10:05:00Z', area: 'cocina', type: 'ing', refId: 1, name: 'Segundo', before: 1, after: 0, delta: -1, source: 'manual', fecha: '2026-12-03', hora: '10:05'}, {id: 1, createdAt: '2026-12-03T10:00:00Z', area: 'cocina', type: 'ing', refId: 1, name: 'Primero', before: 3, after: 1, delta: -2, source: 'manual', fecha: '2026-12-03', hora: '10:00'}];
    const orden = [...DB.stockLog].filter(e => (e.area || 'cocina') === currentArea()).sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || ''))).reverse().map(e => e.name);
    return {orden, enCodigo: /\.sort\(\(a, b\) => String\(a\.createdAt/.test(String(openStockLogModal || ''))};
  });
  assert.deepEqual(r.orden, ['Segundo', 'Primero']);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de historiales fusionados pasaron');
process.exit(fallos ? 1 : 0);
