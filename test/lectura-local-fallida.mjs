// GG-055: si al arrancar NO se pudo leer lo guardado en el aparato, la app trabaja en vacío y NO escribe ese vacío encima de los datos reales (ni al guardar ni en el reintento). ✅ = la defensa funciona.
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
await caso('Con la lectura del arranque FALLIDA, saveDB() no escribe en IndexedDB (devuelve false), ni siquiera en el reintento', async () => {
  const r = await pag.evaluate(async () => {
    const escrituras = []; const idbOrig = window.idbSet; window.idbSet = async (k, v) => { escrituras.push(k); };
    const toasts = []; const to = window.showToast; window.showToast = m => toasts.push(m);
    dbLoadFailedFlag = true;
    const res = await saveDB();
    await new Promise(r => setTimeout(r, 3300));        // pasa el reintento de 3 s
    dbLoadFailedFlag = false; window.idbSet = idbOrig; window.showToast = to;
    return {res, escrituras: escrituras.length, avisado: toasts.length};
  });
  assert.equal(r.res, false); assert.equal(r.escrituras, 0, 'escribió el negocio vacío encima'); assert.ok(r.avisado >= 1);
});
await caso('Con la lectura bien (caso normal) guarda como siempre', async () => {
  const r = await pag.evaluate(async () => { const escrituras = []; const idbOrig = window.idbSet; window.idbSet = async (k, v) => { escrituras.push(k); }; dbLoadFailedFlag = false; const res = await saveDB(); window.idbSet = idbOrig; return {res, escrituras: escrituras.length}; });
  assert.equal(r.res, true); assert.equal(r.escrituras, 1);
});
await caso('Un fallo normal de escritura (sin fallo de lectura) sigue reintentándose una vez, como antes', async () => {
  const r = await pag.evaluate(async () => {
    let n = 0; const idbOrig = window.idbSet; window.idbSet = async () => { n++; if(n === 1) throw new Error('bloqueada un instante'); };
    const to = window.showToast; window.showToast = () => {}; dbLoadFailedFlag = false;
    const res = await saveDB(); await new Promise(r => setTimeout(r, 3400)); window.idbSet = idbOrig; window.showToast = to; return {res, n};
  });
  assert.equal(r.res, false); assert.equal(r.n, 2);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de lectura local fallida pasaron');
process.exit(fallos ? 1 : 0);
