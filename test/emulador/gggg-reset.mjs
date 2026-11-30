// CÓDIGO MAESTRO GGGG DEL PROPIETARIO CONTRA FIREBASE DE VERDAD (30/11, el dueño: «pongo GGGG y no se cambia nada»).
// Un aparato que YA conoce la cuenta escribe GGGG en el PIN, pone un PIN nuevo y debe: (1) mudar la cuenta a la ruta del PIN nuevo en la nube,
// (2) borrar la ruta antigua, (3) dejar el aparato con el login nuevo, y (4) un aparato NUEVO debe entrar con el PIN nuevo y NO con el antiguo.
// Se ejecuta desde run.sh: SOLO=gggg-reset.mjs bash test/emulador/run.sh
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const NS_PLAT = 'demo-plataforma';
const USER = 'casapaco', PIN_VIEJO = 'clave1234', PIN_NUEVO = 'nueva5678';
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
  await page.evaluate(() => (typeof dbReadyPromise !== 'undefined') ? dbReadyPromise : null).catch(() => {});
  await w(1500);
  return {page, errs, ctx};
}

// Siembra: la cuenta con el PIN viejo, como la deja el generador de licencias.
const tmp = await aparato('semilla');
const KEY_VIEJA = await tmp.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [USER, PIN_VIEJO]);
const KEY_NUEVA = await tmp.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [USER, PIN_NUEVO]);
await tmp.ctx.close();
// Estado limpio: el emulador conserva lo de la pasada anterior, y una ruta del PIN nuevo ya ocupada daría «en uso» en vez de cambiar.
await rest(`gastrogoan/ownerAuth/${KEY_NUEVA}`, 'DELETE');
await rest(`gastrogoan/ownerAuth/${KEY_VIEJA}`, 'DELETE');
await rest(`gastrogoan/ownerNames/${USER}`, 'PUT', {ts: 1});
await rest(`gastrogoan/ownerAuth/${KEY_VIEJA}`, 'PUT', {user: USER, createdAt: 1});

// Aparato A: ya conoce la cuenta (entró antes con el PIN viejo).
const A = await aparato('A');
await A.page.evaluate(([u, k, p]) => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  setOwnerLogin(u, k, p);
  const d = document.createElement('div'); d.id = 'prueba-acceso';
  d.innerHTML = '<input id="acc-owner-user" value="' + u + '"><input id="acc-owner-pin"><div id="acc-owner-error" style="display:none"></div><button id="acc-owner-btn"></button>';
  document.body.appendChild(d);
}, [USER, KEY_VIEJA, PIN_VIEJO]);

await caso('El aparato que conoce la cuenta tiene login local antes de empezar', async () => {
  const l = await A.page.evaluate(() => getOwnerLogin());
  assert.equal(l && l.authKey, KEY_VIEJA, 'no hay login local: ' + JSON.stringify(l));
});

await A.page.evaluate(() => { window.promptText = async () => 'nueva5678'; document.getElementById('acc-owner-pin').value = 'GGGG'; });
await A.page.evaluate(() => confirmOwnerAccess());
await w(8000);

await caso('Tras GGGG la cuenta NUEVA existe en la nube', async () => {
  const n = await rest(`gastrogoan/ownerAuth/${KEY_NUEVA}`);
  assert.ok(n && n.user === USER, 'no se mudó la cuenta a la ruta del PIN nuevo: ' + JSON.stringify(n));
});
await caso('Tras GGGG la ruta ANTIGUA se borra (el PIN viejo deja de valer)', async () => {
  const v = await rest(`gastrogoan/ownerAuth/${KEY_VIEJA}`);
  assert.equal(v, null, 'la ruta antigua sigue en la nube: ' + JSON.stringify(v));
});
await caso('El aparato A se queda con el login del PIN nuevo', async () => {
  const l = await A.page.evaluate(() => getOwnerLogin());
  assert.equal(l && l.authKey, KEY_NUEVA, 'el login local sigue con el PIN viejo: ' + JSON.stringify(l));
});

// Un PIN que ya está en uso (otra cuenta o un cambio anterior) se dice tal cual, sin confundirlo con «sin conexión».
const KEY_OCUPADA = await A.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [USER, 'ocupada99']);
await rest(`gastrogoan/ownerAuth/${KEY_OCUPADA}`, 'PUT', {user: 'otra', createdAt: 1});
await A.page.evaluate(() => { window.promptText = async () => 'ocupada99'; document.getElementById('acc-owner-pin').value = 'GGGG'; });
await A.page.evaluate(() => confirmOwnerAccess());
await w(4000);
await caso('Un PIN ya en uso se dice en la caja de acceso (no como «sin conexión»)', async () => {
  const txt = await A.page.evaluate(() => document.getElementById('acc-owner-error')?.textContent || '');
  assert.ok(/en uso/i.test(txt) && !/conexión/i.test(txt), 'mensaje: «' + txt + '»');
});
await rest(`gastrogoan/ownerAuth/${KEY_OCUPADA}`, 'DELETE');

// Aparato B: nuevo, sin nada guardado. Debe entrar con el PIN NUEVO y NO con el viejo.
const B = await aparato('B');
await B.page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  const d = document.createElement('div'); d.id = 'prueba-acceso';
  d.innerHTML = '<input id="acc-owner-user" value="casapaco"><input id="acc-owner-pin"><div id="acc-owner-error" style="display:none"></div><button id="acc-owner-btn"></button>';
  document.body.appendChild(d);
});
await caso('Un aparato NUEVO no entra con el PIN ANTIGUO', async () => {
  await B.page.evaluate(() => { document.getElementById('acc-owner-pin').value = 'clave1234'; });
  await B.page.evaluate(() => confirmOwnerAccess());
  await w(6000);
  const l = await B.page.evaluate(() => getOwnerLogin());
  assert.ok(!l || l.authKey !== KEY_VIEJA, 'entró con el PIN viejo');
});
await caso('Un aparato NUEVO entra con el PIN NUEVO', async () => {
  await B.page.evaluate(() => { document.getElementById('acc-owner-pin').value = 'nueva5678'; });
  await B.page.evaluate(() => confirmOwnerAccess());
  await w(6000);
  const l = await B.page.evaluate(() => getOwnerLogin());
  assert.equal(l && l.authKey, KEY_NUEVA, 'no entró con el PIN nuevo: ' + JSON.stringify(l));
});

for(const d of [A, B]) assert.deepEqual(d.errs, [], 'errores de JavaScript: ' + d.errs.slice(0,3).join(' | '));
await A.ctx.close(); await B.ctx.close();
await browser.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ el código GGGG cambia el PIN en la nube y ningún aparato sigue con el antiguo');
process.exit(fallos ? 1 : 0);
