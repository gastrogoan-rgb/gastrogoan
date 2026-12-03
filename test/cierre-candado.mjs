// GG-059: el candado del cierre de caja se suelta cuando la nube confirma una subida POSTERIOR al cierre (no antes) y siempre si algo falla a mitad. ✅ = la defensa funciona.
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
const espera = ms => new Promise(r => setTimeout(r, ms));
await caso('Tras cerrar caja el candado NO se suelta hasta que la nube confirma una subida posterior; entonces se suelta', async () => {
  const r = await pag.evaluate(async () => {
    let quitado = 0; const lock = {ok: true, lockRef: {remove: () => { quitado++; return Promise.resolve(); }}};
    window.flushCloudSync = () => {};
    lastSyncOkAt = Date.now() - 60000;        // una subida antigua NO cuenta
    soltarCandadoTrasSubir(lock);
    await new Promise(r => setTimeout(r, 1000)); const antes = quitado;
    lastSyncOkAt = Date.now();                 // la nube confirma una subida posterior al cierre
    await new Promise(r => setTimeout(r, 800)); const despues = quitado;
    await new Promise(r => setTimeout(r, 800)); return {antes, despues, final: quitado};
  });
  assert.equal(r.antes, 0, 'soltó antes de que la nube confirmara'); assert.equal(r.despues, 1); assert.equal(r.final, 1, 'lo soltó más de una vez');
});
await caso('Sin conexión (la nube nunca confirma) el candado se suelta igualmente a los 15 s: no deja el cierre inutilizable', async () => {
  const r = await pag.evaluate(async () => {
    let quitado = 0; const lock = {ok: true, lockRef: {remove: () => { quitado++; return Promise.resolve(); }}};
    const sa = window.setInterval, ahora = Date.now, base = Date.now(); let delta = 0; Date.now = () => base + delta;
    window.flushCloudSync = () => {}; lastSyncOkAt = 0;
    soltarCandadoTrasSubir(lock); delta = 16000; await new Promise(r => setTimeout(r, 700)); Date.now = ahora;
    return quitado;
  });
  assert.equal(r, 1);
});
await caso('Sin candado (no había nube) no hace nada ni falla', async () => { const r = await pag.evaluate(() => { try{ soltarCandadoTrasSubir({ok: true}); soltarCandadoTrasSubir(null); return true; }catch(e){ return false; } }); assert.ok(r); });
await caso('Si algo falla a mitad del cierre, el candado se suelta y el error se propaga', async () => {
  const r = await pag.evaluate(async () => {
    let quitado = 0; const lock = {ok: true, lockRef: {remove: () => { quitado++; return Promise.resolve(); }}};
    window.acquireCashClosureLock = async () => lock; window.performCashClosureConCandado = () => { throw new Error('fallo a mitad'); };
    let error = null; try{ await performCashClosure(); }catch(e){ error = e.message; }
    return {quitado, error};
  });
  assert.equal(r.quitado, 1); assert.equal(r.error, 'fallo a mitad');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del candado del cierre de caja pasaron');
process.exit(fallos ? 1 : 0);
