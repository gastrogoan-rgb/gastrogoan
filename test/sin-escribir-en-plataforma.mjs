// Un navegador automatizado (pruebas, CI) NO debe abrir la plataforma de producción: el 10/12 había 43.605 espejos de «Restaurante de Prueba»
// en gastrogoan/public. Un usuario real (navigator.webdriver false) sí la abre como siempre. NEUTRALIZAR=1 quita la guarda: la prueba debe FALLAR.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || '8950';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
async function abrir(webdriver){
  const pag = await navegador.newPage();
  await pag.setRequestInterception(true);
  pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await pag.evaluateOnNewDocument(w => { Object.defineProperty(navigator, 'webdriver', {get: () => w}); }, webdriver);
  await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
  await new Promise(r => setTimeout(r, 1500));
  await pag.evaluate(async () => { await dbReadyPromise; });
  return pag;
}
const probar = (pag, neutralizar) => pag.evaluate(async (neutralizar) => {
  const llamadas = [];
  window.firebase = {app(){ throw new Error('sin app'); }, initializeApp(cfg, nombre){ llamadas.push(cfg.databaseURL); return {auth: () => ({currentUser: {}, signInAnonymously: () => Promise.resolve()}), database: () => ({goOnline(){}, goOffline(){}})}; }};
  try{ platformAuthPromise = null; }catch(e){}
  const app = await getPlatformFirebaseApp();
  return {llamadas, nulo: app === null};
}, neutralizar);
await caso('Navegador automatizado: la app NO abre la plataforma de producción', async () => {
  const pag = await abrir(true);
  if(process.env.NEUTRALIZAR) await pag.evaluate(() => { Object.defineProperty(navigator, 'webdriver', {get: () => false}); });
  const r = await probar(pag);
  assert.equal(r.llamadas.length, 0, 'abrió la plataforma de producción: ' + r.llamadas.join(','));
  assert.equal(r.nulo, true);
});
await caso('CONTROL: un usuario real (webdriver false) abre la plataforma como siempre', async () => {
  const pag = await abrir(false);
  const r = await probar(pag);
  assert.equal(r.llamadas.length, 1, 'un usuario real no pudo abrir la plataforma');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} fallos` : '\nSin escribir en la plataforma: las pruebas automáticas no tocan producción');
process.exit(fallos ? 1 : 0);
