// T9 (17/12): el historial de anulaciones se puede mirar POR DÍA (una tira con los días del mes que tienen anulaciones y su cuenta).
// Datos: del mes en curso, 4 anulaciones: día 01 ×1, día 02 ×2 (una de 3 unidades), día 05 ×1; más una de otro mes, que no cuenta.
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
}, 'ANULDIA01');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  const h = new Date(), ym = h.getFullYear() + '-' + String(h.getMonth() + 1).padStart(2, '0');
  const ant = new Date(h.getFullYear(), h.getMonth() - 1, 15); const ymAnt = ant.getFullYear() + '-' + String(ant.getMonth() + 1).padStart(2, '0');
  const V = (id, fecha, plato, cantidad) => ({id, fecha, hora:'21:0' + id, createdAt: fecha + 'T21:0' + id + ':00', plato, cantidad, estado:'', motivo:'Error', mesa:'Mesa ' + id, responsableNombre:'Ana'});
  DB.voidLog = [V(1, ym + '-01', 'Croquetas', 1), V(2, ym + '-02', 'Bravas', 1), V(3, ym + '-02', 'Caña', 3), V(4, ym + '-05', 'Tarta', 1), V(5, ymAnt + '-15', 'Mes pasado', 1)];
  saveDB(); currentFolder = 'sala'; navigate('tpv'); tpvHistReset(); tpvVoidDia = '';
});
await esperar(600);
const filas = () => page.evaluate(() => [...document.querySelectorAll('#modal-box table tbody tr')].map(r => r.querySelectorAll('td')[3]?.textContent.trim()));
const chips = () => page.evaluate(() => [...document.querySelectorAll('.tp-void-dias .btn')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));

await caso('La tira muestra «Todo el mes (4)» y los tres días con anulaciones y su cuenta (el mes pasado no entra)', async () => {
  await page.evaluate(() => openVoidLogModal()); await esperar(300);
  const c = await chips();
  assert.equal(c.length, 4, JSON.stringify(c)); assert.match(c[0], /Todo el mes\s*4/); assert.match(c[1], /5.*1|1.*5/); 
  assert.ok(c.some(x => /2$/.test(x)), 'el día con dos anulaciones sale con 2: ' + JSON.stringify(c));
  assert.equal((await filas()).length, 4);
});
await caso('Tocar un día deja solo sus anulaciones y dice cuántas y cuántas unidades (día 02: 2 anulaciones, 4 unidades)', async () => {
  await page.evaluate(() => { const ym = new Date().toISOString().slice(0, 7); tpvVoidSetDia(document.querySelector('.tp-void-dias [data-dia$="-02"]').dataset.dia); }); await esperar(300);
  assert.deepEqual((await filas()).sort(), ['Bravas', 'Caña']);
  const r = await page.evaluate(() => ({res: document.querySelector('.tp-void-res')?.innerText || '', on: document.querySelector('.tp-void-dias .is-on')?.dataset.dia || ''}));
  assert.match(r.res, /2 anulaciones.*4 unidades/); assert.match(r.on, /-02$/);
});
await caso('«Todo el mes» vuelve a mostrar las cuatro; cambiar de mes limpia el día elegido', async () => {
  await page.evaluate(() => tpvVoidSetDia('')); await esperar(250);
  assert.equal((await filas()).length, 4);
  await page.evaluate(() => { tpvVoidSetDia(document.querySelector('.tp-void-dias [data-dia$="-01"]').dataset.dia); }); await esperar(200);
  await page.evaluate(() => { const h = new Date(); tpvHistCbVoids(h.getFullYear(), h.getMonth() - 1 < 0 ? 11 : h.getMonth() - 1); }); await esperar(300);
  const r = await page.evaluate(() => ({dia: tpvVoidDia, filas: [...document.querySelectorAll('#modal-box table tbody tr')].length}));
  assert.equal(r.dia, ''); assert.equal(r.filas, 1, 'solo la del mes pasado');
});
await caso('Sin anulaciones en el mes no hay tira de días y la tabla dice que no hay', async () => {
  await page.evaluate(() => { DB.voidLog = []; tpvHistReset(); tpvVoidDia = ''; openVoidLogModal(true); }); await esperar(250);
  assert.equal((await chips()).length, 0);
  assert.match(await page.evaluate(() => document.querySelector('#modal-box .empty')?.innerText || ''), /anulaci|void|cancel/i);
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
