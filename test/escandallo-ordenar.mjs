// T6 (17/12): ordenar el Escandallo por precio, food cost, margen y coste, y margen en cada tarjeta. Cuentas a mano (ingrediente a 10 €/kg):
//   A: 0,3 kg = coste 3  · base 10 → FC 30 %  · margen 7   · precio 11
//   B: 0,8 kg = coste 8  · base 20 → FC 40 %  · margen 12  · precio 22
//   C: 0,1 kg = coste 1  · base 5  → FC 20 %  · margen 4   · precio 5,5
//   D: 0,2 kg = coste 2  · SIN precio → va siempre al final cuando se ordena por precio, food cost o margen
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
}, 'ESCORD001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  editUnlocked = true;
  DB.ingredients = [{id:1, name:'Merluza', unit:'kg', price:10, packQty:1, packPrice:10, iva:10, supplier:'', category:'Pescados', allergens:[], area:'cocina'}];
  const R = (id, name, qty, price, base) => ({id, name, price, priceBase:base, ivaPct:10, category:'Pescados', consumiblesPct:0, area:'cocina', isBase:false, ingredients:[{type:'ingredient', ingredientId:1, qty, merma:0}]});
  DB.recipes = [R(1,'Alfa',0.3,11,10), R(2,'Beta',0.8,22,20), R(3,'Gamma',0.1,5.5,5), R(4,'Delta',0.2,0,0)];
  DB.recipeCategories = [{name:'Pescados', area:'cocina'}];
  saveDB(); currentFolder = 'cocina'; escandalloTab = 'platos'; escandalloFolder = null; escandalloHoja = null; escandalloOrden = 'creacion'; navigate('escandallo');
});
await esperar(600);
const nombres = () => page.evaluate(() => [...document.querySelectorAll('#escandallo-list .es-plato-nom')].map(n => n.textContent.trim()));
const ordenar = async v => { await page.evaluate(v => { const s = document.getElementById('escandallo-orden'); s.value = v; s.dispatchEvent(new Event('change', {bubbles:true})); }, v); await esperar(200); return nombres(); };

await caso('En la vista de carpetas no hay selector de orden (no habría nada que ordenar); dentro de una carpeta sí', async () => {
  assert.equal(await page.evaluate(() => document.getElementById('escandallo-orden').hidden), true);
  await page.evaluate(() => openEscandalloFolder('Pescados')); await esperar(300);
  assert.equal(await page.evaluate(() => document.getElementById('escandallo-orden').hidden), false);
  assert.deepEqual(await nombres(), ['Alfa', 'Beta', 'Gamma', 'Delta'], 'por defecto, como están guardados (el orden de siempre)');
  assert.deepEqual(await ordenar('nombre'), ['Alfa', 'Beta', 'Delta', 'Gamma'], 'y A-Z si se pide');
});
await caso('Precio: menor a mayor y mayor a menor; el plato sin precio siempre al final', async () => {
  assert.deepEqual(await ordenar('precio-asc'), ['Gamma', 'Alfa', 'Beta', 'Delta']);
  assert.deepEqual(await ordenar('precio-desc'), ['Beta', 'Alfa', 'Gamma', 'Delta']);
});
await caso('Food cost: mejor primero (20 %, 30 %, 40 %) y peor primero; sin precio, al final en los dos', async () => {
  assert.deepEqual(await ordenar('fc-asc'), ['Gamma', 'Alfa', 'Beta', 'Delta']);
  assert.deepEqual(await ordenar('fc-desc'), ['Beta', 'Alfa', 'Gamma', 'Delta']);
});
await caso('Margen: 12, 7, 4 € de mayor a menor y al revés; sin precio, al final', async () => {
  assert.deepEqual(await ordenar('margen-desc'), ['Beta', 'Alfa', 'Gamma', 'Delta']);
  assert.deepEqual(await ordenar('margen-asc'), ['Gamma', 'Alfa', 'Beta', 'Delta']);
});
await caso('Coste: 8, 3, 2, 1 € de mayor a menor (aquí el sin precio SÍ cuenta: tiene coste) y al revés', async () => {
  assert.deepEqual(await ordenar('coste-desc'), ['Beta', 'Alfa', 'Delta', 'Gamma']);
  assert.deepEqual(await ordenar('coste-asc'), ['Gamma', 'Delta', 'Alfa', 'Beta']);
});
await caso('Cada tarjeta enseña su margen (Alfa: 7,00 €) y la de un plato sin precio no inventa uno', async () => {
  await ordenar('creacion');
  const r = await page.evaluate(() => [...document.querySelectorAll('#escandallo-list .es-plato')].map(c => ({n: c.querySelector('.es-plato-nom').textContent.trim(), m: [...c.querySelectorAll('.es-cifra')].find(x => /margen|margin/i.test(x.innerText))?.innerText.replace(/\s+/g, ' ') || null})));
  const alfa = r.find(x => x.n === 'Alfa'), delta = r.find(x => x.n === 'Delta');
  assert.match(alfa.m, /7,00/); assert.equal(delta.m, null);
});
await caso('Con el buscador el orden también manda (dentro de cada grupo) y el selector se ve', async () => {
  await page.evaluate(() => { escandalloFolder = null; const b = document.getElementById('escandallo-search'); b.value = 'a'; b.dispatchEvent(new Event('input', {bubbles:true})); }); await esperar(300);
  assert.equal(await page.evaluate(() => document.getElementById('escandallo-orden').hidden), false);
  assert.deepEqual(await ordenar('precio-desc'), ['Beta', 'Alfa', 'Gamma', 'Delta']);
});
await caso('En «Elaboraciones» solo ofrece nombre y coste (no tienen precio de venta)', async () => {
  const ops = await page.evaluate(() => { escandalloTab = 'elaboraciones'; document.getElementById('escandallo-search').value = ''; DB.recipes.push({id:9, name:'Caldo', isBase:true, baseYield:1, baseUnit:'L', area:'cocina', category:'Pescados', consumiblesPct:0, ingredients:[{type:'ingredient', ingredientId:1, qty:0.5, merma:0}]}); escandalloFolder = 'Pescados'; renderEscandallo(); return [...document.querySelectorAll('#escandallo-orden option')].map(o => o.value); });
  assert.deepEqual(ops, ['creacion', 'nombre', 'coste-desc', 'coste-asc']);
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
