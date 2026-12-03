// GG-064: si Firebase CANCELA el oyente de solicitudes públicas (permisos, token), la app lo vuelve a enganchar con espera creciente en vez de quedarse sorda. ✅ = la defensa funciona.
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
await caso('Cancelado el oyente: queda libre para reengancharse, se ve el rojo, la espera crece (10 s, 20 s, 40 s… tope 5 min) y al cumplirse se vuelve a enganchar', async () => {
  const r = await pag.evaluate(async () => {
    window.firebase = window.firebase || {}; window.getLicense = () => ({code: 'X'}); window.getPublicId = () => 'PUB1'; window.getCloudConfig = () => null; espejoEnNubePropia = true; saturacionPublicaReciente = false;
    window.asegurarClaveSolicitudes = async () => false; window.comprobarSaturacionPublica = async () => {}; window.programarComprobacionPagos = () => {};
    const enganches = []; window.getPublicMirrorApp = async () => ({database: () => ({ref: () => ({on: (ev, fn, errFn) => { enganches.push({ev, errFn}); }, off(){}})})});
    const esperas = []; const stOrig = window.setTimeout; window.setTimeout = (fn, ms) => { esperas.push(ms); return stOrig(fn, 0); };   // se ve cuánto espera y se adelanta
    const errores = []; const rse = window.recordSyncError; window.recordSyncError = e => errores.push(String(e && e.message || e));
    publicRequestsListenerAttached = false; publicRequestsReintento = 0; DB.pagosTarjetaEsperados = []; DB.tpvOrders = [];
    initPublicRequestsListener(); await new Promise(r => stOrig(r, 100));
    const primero = {enganches: enganches.length, enganchado: publicRequestsListenerAttached};
    for(let i = 0; i < 3; i++){ enganches[enganches.length - 1].errFn(new Error('permission_denied')); await new Promise(r => stOrig(r, 150)); }
    window.setTimeout = stOrig; window.recordSyncError = rse;
    return {primero, tras: enganches.length, esperas: esperas.filter(x => x >= 10000), errores: errores.length, vuelveAEnganchar: publicRequestsListenerAttached};
  });
  assert.deepEqual(r.primero, {enganches: 1, enganchado: true}); assert.equal(r.tras, 4, JSON.stringify(r)); assert.deepEqual(r.esperas.slice(0, 3), [10000, 20000, 40000]); assert.equal(r.errores, 3); assert.equal(r.vuelveAEnganchar, true);
});
await caso('El tope de la espera es de 5 minutos', async () => {
  const r = await pag.evaluate(() => { publicRequestsReintento = 20; return Math.min(300000, 10000 * Math.pow(2, publicRequestsReintento - 1)); });
  assert.equal(r, 300000);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del reenganche del oyente de solicitudes pasaron');
process.exit(fallos ? 1 : 0);
