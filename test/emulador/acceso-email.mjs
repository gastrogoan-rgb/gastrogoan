// ACCESO DE PROPIETARIO POR EMAIL CONTRA FIREBASE DE VERDAD (30/11, docs/PLAN-ACCESO-EMAIL.md).
// 1) Una cuenta ANTIGUA (sin email) se liga a un email con el enlace (una sola vez).
// 2) Desde un aparato NUEVO, «¿Olvidaste tu PIN?» → enlace → PIN nuevo: la cuenta se muda y el PIN antiguo deja de servir.
// Se ejecuta desde run.sh: SOLO=acceso-email.mjs bash test/emulador/run.sh
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const NS_PLAT = 'demo-plataforma';
const AUTH = 'http://127.0.0.1:9099';
const PROYECTO = 'demo-gastrogoan'; // en el emulador la autenticación cuelga de este proyecto
const USER = 'casapaco', PIN_VIEJO = 'clave1234', PIN_NUEVO = 'nueva5678', EMAIL = 'duenio@test.com';
const BASE = 'http://app.test:8951';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox', '--host-resolver-rules=MAP app.test 127.0.0.1'], headless:true});
let fallos = 0;
async function caso(n, fn){ try{ const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
async function rest(ruta, metodo = 'GET', cuerpo){
  const r = await fetch(`http://127.0.0.1:9000/${ruta}.json?ns=${NS_PLAT}`, {method: metodo, headers: {Authorization: 'Bearer owner', 'Content-Type': 'application/json'}, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)});
  return r.json();
}
async function aparato(nombre){
  const ctx = await (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const page = await ctx.newPage(); await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true});
  await page.setCacheEnabled(false);
  const errs = []; page.on('pageerror', e => errs.push(nombre + ': ' + e.message));
  await page.setRequestInterception(true);
  page.on('request', req => {
    const m = req.url().match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/);
    if(m) return req.continue({url: 'http://localhost:8951/__sdk/' + m[1]});
    let host = ''; try{ host = new URL(req.url()).hostname; }catch(e){}
    if(host !== '127.0.0.1' && host !== 'localhost' && /googleapis|raw.githubusercontent|qrserver/.test(req.url())) return req.abort();
    req.continue();
  });
  await page.evaluateOnNewDocument(() => { try{ localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10)); }catch(e){} });
  await page.goto(BASE + '/index.html', {waitUntil: 'domcontentloaded'});
  await w(1500);
  return {page, errs, ctx};
}
// Último enlace de acceso enviado a ese email (el emulador lo guarda y no manda correo real).
async function ultimoOob(email){
  const r = await (await fetch(`${AUTH}/emulator/v1/projects/${PROYECTO}/oobCodes`)).json();
  const mios = (r.oobCodes || []).filter(c => c.email === email && c.requestType === 'EMAIL_SIGNIN');
  assert.ok(mios.length, 'no llegó ningún enlace a ' + email);
  return mios[mios.length - 1].oobCode;
}
const apiKey = async d => d.page.evaluate(() => PLATFORM_FIREBASE_CONFIG.apiKey);
async function abrirEnlace(d, oob){
  const k = await apiKey(d);
  await d.page.goto(`${BASE}/index.html?acceso=email&mode=signIn&oobCode=${oob}&apiKey=${k}&lang=es`, {waitUntil: 'domcontentloaded'});
  await w(4000);
}

// ---- Siembra: cuenta ANTIGUA, sin email ----
const tmp = await aparato('semilla');
const KEY_VIEJA = await tmp.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [USER, PIN_VIEJO]);
const KEY_NUEVA = await tmp.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [USER, PIN_NUEVO]);
await tmp.ctx.close();
await rest(`gastrogoan/ownerAuth/${KEY_NUEVA}`, 'DELETE');
await rest(`gastrogoan/ownerAuth/${KEY_VIEJA}`, 'DELETE');
await rest(`gastrogoan/ownerLinked/${KEY_VIEJA}`, 'DELETE');
await rest(`gastrogoan/ownerNames/${USER}`, 'PUT', {ts: 1});
await rest(`gastrogoan/ownerAuth/${KEY_VIEJA}`, 'PUT', {user: USER, createdAt: 1});

// ---- 1) Vincular el email a la cuenta antigua ----
const A = await aparato('A');
await A.page.evaluate(([u, k]) => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  setOwnerLogin(u, k, 'clave1234');
}, [USER, KEY_VIEJA]);
const envio = await A.page.evaluate(em => ggEnviarEnlaceEmail(em, {accion: 'vincular', authKey: 'x'}), EMAIL);
await A.page.evaluate((em, k) => { window.promptText = async () => em; return ggOfrecerVincularEmail(k); }, EMAIL, KEY_VIEJA);
await w(4000);
await caso('Se envía el enlace de vinculación al email', async () => {
  const oob = await ultimoOob(EMAIL);
  assert.ok(oob);
});
const oob1 = await ultimoOob(EMAIL);
await abrirEnlace(A, oob1);
await caso('Tras abrir el enlace, la cuenta antigua queda ligada al email', async () => {
  const link = await rest(`gastrogoan/ownerLinked/${KEY_VIEJA}`);
  assert.ok(typeof link === 'string' && link.length >= 16, 'no quedó ligada: ' + JSON.stringify(link));
});

// ---- 2) Recuperar el PIN desde un aparato NUEVO ----
const B = await aparato('B');
await B.page.evaluate(em => ggEnviarEnlaceEmail(em, {accion: 'recuperar', user: 'casapaco'}), EMAIL);
await w(3000);
const oob2 = await ultimoOob(EMAIL);
await abrirEnlace(B, oob2);
// La app pide el PIN nuevo en su ventana: se escribe ahí, como lo haría la persona.
await B.page.waitForSelector('#generic-text-prompt', {timeout: 20000});
await B.page.evaluate(() => { document.getElementById('generic-text-prompt').value = 'nueva5678'; confirmTextPrompt(); });
await w(5000);
await caso('Con el enlace, la cuenta se muda a la ruta del PIN nuevo', async () => {
  const n = await rest(`gastrogoan/ownerAuth/${KEY_NUEVA}`);
  assert.ok(n && n.user === USER, 'no se mudó: ' + JSON.stringify(n));
});
await caso('La ruta antigua se borra (el PIN viejo deja de servir)', async () => {
  const v = await rest(`gastrogoan/ownerAuth/${KEY_VIEJA}`);
  assert.equal(v, null, 'la ruta antigua sigue: ' + JSON.stringify(v));
});

// ---- 3) Un aparato nuevo entra con el PIN NUEVO y no con el antiguo ----
const C = await aparato('C');
const ok = await C.page.evaluate(async (k) => await verifyOwnerAccountOnPlatform(k), KEY_NUEVA);
await caso('Con el PIN nuevo se verifica la cuenta', async () => { assert.equal(ok, true); });
const viejo = await C.page.evaluate(async (k) => await verifyOwnerAccountOnPlatform(k), KEY_VIEJA);
await caso('Con el PIN antiguo ya no', async () => { assert.equal(viejo, false); });

// ---- 4) Enlace DEL PANEL: la clave va en la URL y el aparato no tiene nada pendiente ----
// Así llega el enlace que manda el alta del generador: el cliente no pidió nada en ese aparato, y la app no debe
// preguntarle el email (viene en la URL). Se envía con la misma forma que el generador, sin tocar localStorage.
const USER2 = 'pacopaco', PIN2 = 'vincula1234', EMAIL2 = 'nuevo@test.com';
const t2 = await aparato('t2');
const KEY2 = await t2.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [USER2, PIN2]);
await t2.ctx.close();
await rest(`gastrogoan/ownerLinked/${KEY2}`, 'DELETE');
await rest(`gastrogoan/ownerAuth/${KEY2}`, 'PUT', {user: USER2, createdAt: 1});

const D = await aparato('D');
await D.page.evaluate(() => { try{ localStorage.removeItem('gastrogoan_email_pendiente'); }catch(e){} });
await D.page.evaluate(async (em, k, base) => {
  const app = await ggPlataforma();
  const url = base + '/index.html?acceso=email&vincular=' + encodeURIComponent(k) + '&email=' + encodeURIComponent(em);
  await app.auth().sendSignInLinkToEmail(em, {url, handleCodeInApp: true});
}, EMAIL2, KEY2, BASE);
const oob4 = await ultimoOob(EMAIL2);
const k4 = await apiKey(D);
await D.page.goto(`${BASE}/index.html?acceso=email&vincular=${KEY2}&email=${encodeURIComponent(EMAIL2)}&mode=signIn&oobCode=${oob4}&apiKey=${k4}&lang=es`, {waitUntil: 'domcontentloaded'});
await w(4000);
await caso('Enlace del panel: liga la cuenta sin preguntar el email (viene en la URL)', async () => {
  const pregunta = await D.page.evaluate(() => !!document.getElementById('generic-text-prompt') && !document.getElementById('generic-text-prompt').closest('.hidden'));
  assert.equal(pregunta, false, 'la app preguntó el email pese a venir en la URL');
  const link = await rest(`gastrogoan/ownerLinked/${KEY2}`);
  assert.ok(typeof link === 'string' && link.length >= 16, 'no quedó ligada: ' + JSON.stringify(link));
  const porUid = await rest(`gastrogoan/ownerByUid/${link}`);
  assert.equal(porUid, KEY2, 'ownerByUid no apunta a la cuenta: ' + JSON.stringify(porUid));
});

// Un enlace con una clave que NO existe (la cuenta cambió de PIN) no liga nada: quedaría huérfana.
const KEY_FANTASMA = await (async () => { const t = await aparato('t3'); const k = await t.page.evaluate(() => ggOwnerAuthKey('fantasma', 'nadie9999')); await t.ctx.close(); return k; })();
await rest(`gastrogoan/ownerLinked/${KEY_FANTASMA}`, 'DELETE');
await rest(`gastrogoan/ownerAuth/${KEY_FANTASMA}`, 'DELETE');
const E = await aparato('E');
await E.page.evaluate(async (em, k, base) => {
  const app = await ggPlataforma();
  await app.auth().sendSignInLinkToEmail(em, {url: base + '/index.html?acceso=email&vincular=' + encodeURIComponent(k) + '&email=' + encodeURIComponent(em), handleCodeInApp: true});
}, 'fantasma@test.com', KEY_FANTASMA, BASE);
const oob5 = await ultimoOob('fantasma@test.com');
const k5 = await apiKey(E);
await E.page.goto(`${BASE}/index.html?acceso=email&vincular=${KEY_FANTASMA}&email=fantasma%40test.com&mode=signIn&oobCode=${oob5}&apiKey=${k5}&lang=es`, {waitUntil: 'domcontentloaded'});
await w(4000);
await caso('Enlace con una clave inexistente no liga nada', async () => {
  const link = await rest(`gastrogoan/ownerLinked/${KEY_FANTASMA}`);
  assert.equal(link, null, 'se ligó una cuenta que no existe: ' + JSON.stringify(link));
});

for(const d of [A, B, C, D, E]) assert.deepEqual(d.errs, [], 'errores de JavaScript: ' + d.errs.slice(0,3).join(' | '));
await browser.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ el acceso por email recupera el PIN y la cuenta antigua queda ligada');
process.exit(fallos ? 1 : 0);
