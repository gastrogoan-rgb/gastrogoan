// NORMA Nº 1, regla 1 (A3b, T-009): la app se abre DOS VECES con el service worker controlando la página y la cabecera (CSP) REAL.
// Motivo: el 25/11 la CSP dejó sin SDK de Firebase a todo cliente que ya tenía el service worker; en incógnito (1.ª carga) iba todo bien.
// Se sirve deploy/app/public con su _headers en 127.0.0.2 (en localhost el service worker se desactiva a propósito).
// El SDK se pide a gstatic de verdad: si la red del entorno no llega, la prueba lo DECLARA y no inventa resultado.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import { servir, vigilarCsp, leerViolaciones } from './_servidor-csp.mjs';

const s = await servir('app');
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0, sinRed = false;
const caso = async (n, f) => { try{ const d = await f(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + String(e.message || e).split('\n')[0]); } };
const w = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage();
await page.setViewport({width: 1200, height: 900});
await vigilarCsp(page);
const externas = []; // peticiones que la página hace a otro dominio y si las respondió el service worker
page.on('response', r => { const u = r.url(); if(!u.startsWith(s.url)) externas.push({u, sw: r.fromServiceWorker(), ok: r.ok()}); });
await page.evaluateOnNewDocument(() => {
  try{
    if(!localStorage.getItem('__sembrado')){
      localStorage.setItem('__sembrado', '1');
    }
  }catch(e){}
});

async function sembrar(){
  await page.evaluate(async () => {
    await dbReadyPromise;
    Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
    DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
    const code = 'TEST0001';
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()})); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    await saveDB();
  });
}
const estado = () => page.evaluate(async () => {
  const reg = await navigator.serviceWorker.getRegistration();
  return {sdk: typeof firebase !== 'undefined' && !!firebase.initializeApp, controlada: !!navigator.serviceWorker.controller, activo: !!(reg && reg.active)};
});

// Carga 1: sin service worker todavía.
await page.goto(s.url + '/', {waitUntil: 'domcontentloaded'}); await w(5000);
await sembrar();
await page.goto(s.url + '/', {waitUntil: 'domcontentloaded'}); await w(6000);
const e1 = await estado();
await caso('El service worker se instala y queda activo', async () => { assert.equal(e1.activo, true); });
if(!e1.sdk){
  // ¿Llega el entorno a gstatic? Si no, no se puede juzgar el SDK.
  const r = await page.evaluate(() => fetch('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js', {mode: 'no-cors'}).then(() => true, () => false));
  if(!r){ sinRed = true; console.log('⚠️  El entorno no llega a gstatic.com: el SDK no se puede juzgar aquí (se declara, no se inventa).'); }
}

// Carga 2 y 3: ya con el service worker controlando la página (lo que vive un cliente de verdad).
for(const n of [2, 3]){
  externas.length = 0; page.violaciones.length = 0;
  await page.goto(s.url + '/', {waitUntil: 'domcontentloaded'}); await w(7000);
  const e = await estado();
  await caso(`Carga ${n}: el service worker CONTROLA la página`, async () => { assert.equal(e.controlada, true); });
  if(!sinRed) await caso(`Carga ${n}: el SDK de Firebase sigue cargando (con el SW y la CSP reales)`, async () => { assert.equal(e.sdk, true, 'firebase no está definido'); });
  await caso(`Carga ${n}: cero violaciones de la CSP`, async () => { const todas = await leerViolaciones(page);
    // GG-087 (hallazgo declarado, a decidir con el dueño): el respaldo de «long polling» del SDK carga un <script> desde *.firebaseio.com y la CSP (script-src) no lo admite. El canal principal (websocket) sí va.
    const lp = todas.filter(x => /(firebaseio\.com|firebasedatabase\.app)\/\.lp/.test(x)); const v = todas.filter(x => !lp.includes(x));
    if(lp.length) console.log('   ⚠️  GG-087: la CSP bloquea el respaldo long-polling de Firebase (' + lp.length + ' avisos); solo afecta a redes que corten el websocket');
    assert.equal(v.length, 0, v.join(' | ').slice(0, 300)); });
  await caso(`Carga ${n}: el service worker NO respondió nada que no sea de su dominio`, async () => {
    const mal = externas.filter(x => x.sw); assert.equal(mal.length, 0, mal.map(x => x.u).join(' | ').slice(0, 300));
  });
  if(!sinRed) await caso(`Carga ${n}: el SDK vino de gstatic (red), no de una copia del service worker`, async () => {
    const g = externas.filter(x => /gstatic\.com\/firebasejs/.test(x.u)); assert.ok(g.length > 0, 'no se pidió el SDK'); assert.ok(g.every(x => x.ok && !x.sw), JSON.stringify(g));
  });
}
await browser.close(); await s.close();
console.log(fallos ? `\n❌ ${fallos} fallos` : '\n✅ la app abre dos veces con el service worker y la cabecera real' + (sinRed ? ' (SDK no juzgado: sin red a gstatic)' : ''));
process.exit(fallos ? 1 : 0);
