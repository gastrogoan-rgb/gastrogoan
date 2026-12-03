// A4 (GG-065): los importes tecleados con punto de miles se leen bien. Cuentas hechas a mano. ✅ = la defensa funciona.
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
const leer = (v, o) => pag.evaluate((v, o) => { const n = parseImporte(v, o); return Number.isNaN(n) ? 'NaN' : n; }, v, o);
const tabla = [['1.250,50', 1250.5], ['1250,50', 1250.5], ['1,250.50', 1250.5], ['1250.50', 1250.5], ['12,5', 12.5], ['12.5', 12.5], ['0,75', 0.75], ['0.75', 0.75],
  ['1.250', 1250], ['12.500', 12500], ['1.250.000', 1250000], ['1.250.000,99', 1250000.99], ['1,250,000', 1250000], ['0.125', 0.125], ['1.25', 1.25], ['  3 400,10 € ', 3400.1], ['-45,5', -45.5], ['0', 0], ['100', 100]];
for(const [e, v] of tabla) await caso(`«${e}» → ${v}`, async () => assert.equal(await leer(e), v));
for(const e of ['', 'abc', '1,2,3x', '1.2.3,4,5', '-', '12e3']) await caso(`«${e}» no es un número (NaN, no 0)`, async () => assert.equal(await leer(e), 'NaN'));
await caso('Un precio con 3 decimales («1.250») se respeta como decimal con milesSiUnPunto:false', async () => assert.equal(await leer('1.250', {milesSiUnPunto: false}), 1.25));
await caso('Con milesSiUnPunto:false «1.250,5» y «1.250.000» siguen siendo miles', async () => { assert.equal(await leer('1.250,5', {milesSiUnPunto: false}), 1250.5); assert.equal(await leer('1.250.000', {milesSiUnPunto: false}), 1250000); });
await caso('leerImporteCierre: «1.250,50» = 1250,5; vacío = null; texto = null', async () => {
  const r = await pag.evaluate(() => [leerImporteCierre('1.250,50'), leerImporteCierre(''), leerImporteCierre('hola'), leerImporteCierre('85,5')]);
  assert.deepEqual(r, [1250.5, null, null, 85.5]);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de lectura de importes pasaron');
process.exit(fallos ? 1 : 0);
