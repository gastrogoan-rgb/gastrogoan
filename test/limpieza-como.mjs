// T7 (17/12): una tarea de limpieza dice CÓMO se limpia: producto (obligatorio), con qué, dónde y la forma (obligatoria).
// Las tareas que ya existían sin esos datos se pueden seguir editando sin tener que rellenarlos todos de golpe.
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
}, 'LIMCOMO01');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  editUnlocked = true; currentFolder = 'cocina';
  DB.limpieza = {tareas:[{id:1, area:'Cámara frigorífica', producto:'', tipo:'mensual', diaMes:1, zona:'cocina'}], checksMes:{}, temperaturas:[], protocolos:[], mantenimiento:[]};
  saveDB(); navigate('limpieza');
});
await esperar(600);
const rellenar = async (campos, id = null) => page.evaluate(async (campos, id) => {
  openLimpiezaTareaMesModal(id); await new Promise(r => setTimeout(r, 250));
  Object.entries(campos).forEach(([k, v]) => { const e = document.getElementById('new-limpieza-' + k); if(e) e.value = v; });
  const n = DB.limpieza.tareas.length; confirmLimpiezaTareaMes(id); await new Promise(r => setTimeout(r, 150));
  return {n: DB.limpieza.tareas.length - n, toast: document.querySelector('.toast')?.innerText || '', modal: !!document.querySelector('#new-limpieza-como')};
}, campos, id);

await caso('El formulario pide producto, con qué, dónde y cómo se limpia', async () => {
  const r = await page.evaluate(async () => { openLimpiezaTareaMesModal(null); await new Promise(r => setTimeout(r, 250)); return ['producto', 'conque', 'donde', 'como'].map(k => !!document.getElementById('new-limpieza-' + k)); });
  assert.deepEqual(r, [true, true, true, true]); await page.evaluate(() => closeModal());
});
await caso('Sin producto o sin la forma de limpiar NO se guarda y dice qué falta', async () => {
  let r = await rellenar({area:'Campana', como:'Desengrasar'});
  assert.equal(r.n, 0); assert.match(r.toast, /producto/i); assert.ok(r.modal, 'el formulario sigue abierto');
  r = await rellenar({area:'Campana', producto:'Desengrasante'});
  assert.equal(r.n, 0); assert.match(r.toast, /cómo se limpia/i);
});
await caso('Con todo, se guarda con sus cuatro datos y la fila los enseña (producto, con qué, dónde y «Cómo se limpia»)', async () => {
  const r = await rellenar({area:'Campana extractora', producto:'Desengrasante', conque:'Cepillo y vaporeta', donde:'Sobre los fuegos', como:'1) apagar · 2) filtros fuera · 3) desengrasar 10 min'});
  assert.equal(r.n, 1);
  const t = await page.evaluate(() => DB.limpieza.tareas.find(x => x.area === 'Campana extractora'));
  assert.deepEqual([t.producto, t.conQue, t.donde, t.como], ['Desengrasante', 'Cepillo y vaporeta', 'Sobre los fuegos', '1) apagar · 2) filtros fuera · 3) desengrasar 10 min']);
  const html = await page.evaluate(() => { const d = document.createElement('div'); d.innerHTML = limpiezaTareaRowHtml(DB.limpieza.tareas.find(x => x.area === 'Campana extractora'), {}, todayStr().slice(0, 7), false); return d.innerText.replace(/\s+/g, ' '); });
  assert.match(html, /Desengrasante/); assert.match(html, /Cepillo y vaporeta/); assert.match(html, /Sobre los fuegos/); assert.match(html, /Cómo se limpia/);
});
await caso('Una tarea antigua (sin producto ni forma) se puede seguir editando sin rellenarlos; una nueva no', async () => {
  const r = await rellenar({area:'Cámara frigorífica (revisada)'}, 1);
  assert.equal(await page.evaluate(() => DB.limpieza.tareas.find(x => x.id === 1).area), 'Cámara frigorífica (revisada)');
  assert.equal(r.modal, false, 'se cerró: guardó');
});
await caso('Escapa el HTML de lo escrito', async () => {
  await rellenar({area:'Suelo', producto:'Lejía', como:'<img src=x onerror=window.__x=1>'});
  const h = await page.evaluate(() => { const t = DB.limpieza.tareas.find(x => x.area === 'Suelo'); const d = document.createElement('div'); d.innerHTML = limpiezaTareaRowHtml(t, {}, todayStr().slice(0, 7), false); return {img: !!d.querySelector('img'), txt: d.innerText.includes('<img')}; });
  assert.deepEqual(h, {img: false, txt: true});
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
