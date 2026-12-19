// 19/12 · La web pública suelta su conexión con la nube del negocio cuando no se usa (Firebase gratis: 100 conexiones a la vez por base de datos) y la recupera al tocar; y el alta pregunta el plan de Firebase.
// (La pantalla de «listos» del local nunca se suelta.)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {semilla} from './_semilla-publica.mjs';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));

// ── La web ──
const web = await browser.newPage(); await web.setViewport({width: 390, height: 800});
const errs = []; web.on('pageerror', e => errs.push(e.message));
await web.setRequestInterception(true);
web.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await web.goto(`http://localhost:${PORT}/dist/reservagastrogoan.html`, {waitUntil:'domcontentloaded'}); await w(600);
await caso('Web: pestaña oculta → suelta la conexión; al tocar → la recupera una sola vez; con la pantalla del local (?listos) nunca se suelta', async () => {
  const r = await web.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    let off = 0, on = 0; db = {goOffline(){ off++; }, goOnline(){ on++; }};
    ocioProgramar(120); await esp(300); const trasOcio = {off, on};
    document.dispatchEvent(new Event('pointerdown', {bubbles: true})); document.dispatchEvent(new Event('pointerdown', {bubbles: true}));
    const trasTocar = {off, on};
    window.__sinOcio = true; ocioProgramar(100); await esp(250); const conPantallaLocal = off;
    window.__sinOcio = false;
    return {trasOcio, trasTocar, conPantallaLocal};
  });
  assert.deepEqual(r.trasOcio, {off: 1, on: 0}, JSON.stringify(r)); assert.deepEqual(r.trasTocar, {off: 1, on: 1}, JSON.stringify(r)); assert.equal(r.conPantallaLocal, 1, JSON.stringify(r));
});
await caso('Web: sin errores de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));

// ── La app: la pregunta del plan en el alta ──
const app = await browser.newPage(); await app.setViewport({width: 1280, height: 800});
const errsApp = []; app.on('pageerror', e => errsApp.push(e.message));
await app.setRequestInterception(true);
app.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await app.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await app.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'PLANFB01', tenantId: ggBizTenantId('PLANFB01')}));
  localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
});
await app.reload({waitUntil:'domcontentloaded'}); await w(2000);
await caso('Alta: hay un paso para elegir plan de Firebase (gratis o pago por uso) en los tres idiomas, con el aviso de presupuesto; elegir lo anota', async () => {
  const r = await app.evaluate(() => {
    const paso = FIREBASE_GATE_STEPS.find(s => /plan/i.test(s.title.es));
    const textos = ['es', 'ca', 'en'].map(l => paso && paso.body[l]);
    firebasePlanElegir('pago'); const a = DB.business.firebasePlanElegido; firebasePlanElegir('gratis'); const b = DB.business.firebasePlanElegido; firebasePlanElegir('otro'); const c = DB.business.firebasePlanElegido;
    return {hay: !!paso, completos: textos.every(t => t && /100/.test(t) && /200\.000|200,000/.test(t) && /(presupuesto|pressupost|budget)/i.test(t)), a, b, c};
  });
  assert.deepEqual(r, {hay: true, completos: true, a: 'pago', b: 'gratis', c: 'gratis'}, JSON.stringify(r));
});
await caso('App: sin errores de JavaScript', async () => assert.deepEqual(errsApp, [], errsApp.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
