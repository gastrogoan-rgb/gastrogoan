// T9 (17/12): lista de espera con TEMPORIZADOR por cliente, puesto en la cola, color que avisa, tiempo prometido y aviso por WhatsApp.
// Datos (minutos esperando): C 35 · E 25 (promete 20) · B 20 · D 16 (promete 20) · A 10 · F 5 (promete 20)
//   sin promesa: <15 gris, 15-29 ámbar, ≥30 rojo · con promesa: <75 % gris, ≥75 % ámbar, ≥ promesa rojo
//   → C rojo · E rojo («se pasó 5 min») · B ámbar · D ámbar (16 ≥ 15) · A gris · F gris («quedan 15 min») · media (35+25+20+16+10+5)/6 = 18,5 → 19
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'WAITLIST01');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  const hace = m => new Date(Date.now() - m * 60000 - 5000).toISOString();
  const W = (id, name, min, extra) => ({id, name, people: 2, phone: '', notes: '', status: 'esperando', createdAt: hace(min), ...extra});
  DB.waitlist = [W(1, 'A', 10, {phone:'612345678'}), W(2, 'B', 20, {phone:'931234567'}), W(3, 'C', 35), W(4, 'D', 16, {promesa: 20}), W(5, 'E', 25, {promesa: 20}), W(6, 'F', 5, {promesa: 20, people: 4})];
  saveDB(); currentFolder = 'sala'; navigate('tpv');
});
await esperar(600);
const abrir = async () => { await page.evaluate(() => openWaitlistModal()); await esperar(300); };
const filas = () => page.evaluate(() => [...document.querySelectorAll('#wl-lista .wl-fila')].map(f => ({n: f.querySelector('.wl-n').textContent, nombre: f.querySelector('strong').textContent, clase: (f.querySelector('.wl-t').className.match(/wl-t-(\w+)/) || [])[1], txt: f.querySelector('.wl-t').innerText.replace(/\s+/g, ' ')})));

await caso('Cada cliente va en su puesto de la cola (el que lleva más, primero) con su cronómetro y su color', async () => {
  await abrir();
  const f = await filas();
  assert.deepEqual(f.map(x => [x.n, x.nombre, x.clase]), [['1','C','rojo'], ['2','E','rojo'], ['3','B','ambar'], ['4','D','ambar'], ['5','A','ok'], ['6','F','ok']], JSON.stringify(f));
  assert.match(f[0].txt, /35 min/); assert.match(f[1].txt, /prometido 20.*se pasó 5 min/); assert.match(f[5].txt, /prometido 20.*quedan 15 min/);
});
await caso('El resumen dice cuántos grupos, cuántas personas y la espera media (6 grupos · 14 personas · 19 min)', async () => {
  const r = await page.evaluate(() => document.getElementById('wl-resumen').innerText.replace(/\s+/g, ' '));
  assert.match(r, /6 grupos.*14 personas.*espera media 19 min/, r);
});
await caso('El cronómetro se actualiza solo: pasan 10 minutos y A (10) pasa de gris a ámbar (20 ≥ 15) sin cerrar la ventana', async () => {
  const r = await page.evaluate(() => { const w = DB.waitlist.find(x => x.id === 1); w.createdAt = new Date(Date.now() - 20 * 60000 - 5000).toISOString(); waitlistTick(); const el = document.querySelector('[data-wl="1"]'); return [el.className.includes('wl-t-ambar'), el.innerText.replace(/\s+/g, ' ')]; });
  assert.ok(r[0], r[1]); assert.match(r[1], /20 min/);
});
await caso('Avisar por WhatsApp solo aparece con móvil (A sí, B con fijo no) y el mensaje lleva el nombre, las personas y el negocio', async () => {
  const r = await page.evaluate(() => ({a: document.querySelector('[data-wlfila="1"] a[href*="wa.me"]')?.href || '', b: !!document.querySelector('[data-wlfila="2"] a[href*="wa.me"]')}));
  assert.match(r.a, /wa\.me\/34612345678\?text=/); assert.equal(r.b, false);
  const txt = decodeURIComponent(r.a.split('text=')[1]); assert.match(txt, /A.*mesa para 2.*Bar de Pruebas/);
});
await caso('Apuntar a alguien con tiempo prometido lo guarda; sin él no deja rastro del campo', async () => {
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    document.getElementById('wl-name').value = 'Nuevo'; document.getElementById('wl-promesa').value = '25'; await addWaitlistEntry(); await esp(250);
    const a = DB.waitlist.find(x => x.name === 'Nuevo');
    document.getElementById('wl-name').value = 'Sin promesa'; await addWaitlistEntry(); await esp(250);
    const b = DB.waitlist.find(x => x.name === 'Sin promesa');
    return {a: a.promesa, b: 'promesa' in b};
  });
  assert.deepEqual(r, {a: 25, b: false});
});
await caso('Al cerrar la ventana el reloj se apaga solo (no queda un temporizador trabajando para nadie)', async () => {
  const r = await page.evaluate(() => { closeModal(); waitlistTick(); return _wlReloj; });
  assert.equal(r, null);
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
