// T7 (17/12): «Anotar merma» con BUSCADOR de producto y con la UNIDAD que se usa de verdad (g, cl, ml…), convertida a la del producto.
// Cuentas a mano: Salsa 8 €/kg: 150 g = 0,15 kg → 1,20 € · Licor 20 €/L: 2 cl = 0,02 L → 0,40 € · Huevos (ud): sin selector de unidad.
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
}, 'MERMA0001');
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
  const I = (id, name, unit, price) => ({id, name, unit, price, packQty:1, packPrice:price, iva:10, supplier:'', category:'Varios', allergens:[], area:'cocina'});
  DB.ingredients = [I(1,'Salsa de tomate','kg',8), I(2,'Licor de hierbas','L',20), I(3,'Huevos','ud',0.3), ...['Harina','Azúcar','Sal','Aceite','Arroz','Pasta','Leche','Mantequilla'].map((n, i) => I(10 + i, n, 'kg', 1))];
  DB.stock = {1:{qty:2}, 2:{qty:1}, 3:{qty:30}};
  DB.mermas = []; saveDB(); currentFolder = 'cocina'; navigate('stock');
});
await esperar(600);
const abrirYAnotar = async (texto, cantidad, unidad, motivo = 'caducado') => page.evaluate(async (texto, cantidad, unidad, motivo) => {
  openMermaModal(); await new Promise(r => setTimeout(r, 250));
  const buscar = document.querySelector('.gg-sel-buscar input'); const hayBuscador = !!buscar;
  if(buscar){ buscar.value = texto; buscar.dispatchEvent(new Event('input', {bubbles:true})); }
  await new Promise(r => setTimeout(r, 150));
  const us = document.getElementById('merma-unit');
  const unidades = us && !us.hidden ? [...us.options].map(o => o.value) : [];
  if(unidad && us && !us.hidden) us.value = unidad;
  const q = document.getElementById('merma-qty'); q.value = cantidad; q.dispatchEvent(new Event('input', {bubbles:true}));
  const r = document.querySelector('input[name="merma-motivo"][value="' + motivo + '"]') || document.querySelector('input[name="merma-motivo"]'); r.checked = true; r.dispatchEvent(new Event('change', {bubbles:true}));
  const antes = DB.mermas.length; guardarMerma(); await new Promise(r => setTimeout(r, 150));
  return {hayBuscador, unidades, nueva: DB.mermas.length === antes + 1 ? DB.mermas[DB.mermas.length - 1] : null};
}, texto, cantidad, unidad, motivo);

await caso('Con muchos productos sale un buscador; al escribir elige el producto, y un peso se anota en gramos', async () => {
  const r = await abrirYAnotar('salsa', '150', 'g');
  assert.ok(r.hayBuscador, 'hay caja de búsqueda'); assert.deepEqual(r.unidades, ['kg', 'g']);
  assert.ok(r.nueva, 'se guardó');
  assert.deepEqual([r.nueva.name, r.nueva.unit, r.nueva.qty, r.nueva.coste, r.nueva.unidadEntrada, r.nueva.qtyEntrada], ['Salsa de tomate', 'kg', 0.15, 1.2, 'g', 150], JSON.stringify(r.nueva));
  assert.equal(await page.evaluate(() => getStockEntry(1).qty), 1.85, 'el stock baja 0,15 kg');
});
await caso('Un volumen se anota en cl: 2 cl = 0,02 L → 0,40 € y el stock baja 0,02 L', async () => {
  const r = await abrirYAnotar('licor', '2', 'cl');
  assert.deepEqual(r.unidades, ['L', 'cl', 'ml']);
  assert.deepEqual([r.nueva.qty, r.nueva.coste, r.nueva.unidadEntrada], [0.02, 0.4, 'cl'], JSON.stringify(r.nueva));
  assert.equal(await page.evaluate(() => getStockEntry(2).qty), 0.98);
});
await caso('Sin tocar la unidad se anota en la del producto (kg), como siempre, y no deja rastro de «unidad de entrada»', async () => {
  const r = await abrirYAnotar('salsa', '0.5', '');
  assert.deepEqual([r.nueva.qty, r.nueva.coste, r.nueva.unidadEntrada], [0.5, 4, undefined], JSON.stringify(r.nueva));
});
await caso('Un producto por unidades (huevos) no ofrece selector de unidad', async () => {
  const r = await abrirYAnotar('huevos', '3', '');
  assert.deepEqual(r.unidades, []); assert.deepEqual([r.nueva.qty, r.nueva.unit], [3, 'ud']);
});
await caso('Sin producto o sin cantidad avisa y no guarda (nada se rechaza en silencio)', async () => {
  const r = await page.evaluate(async () => { openMermaModal(); await new Promise(r => setTimeout(r, 200)); const n = DB.mermas.length; guardarMerma(); const t1 = document.querySelector('.toast')?.innerText || ''; return {igual: DB.mermas.length === n, t1}; });
  assert.ok(r.igual && r.t1.length > 5, JSON.stringify(r));
  await page.evaluate(() => closeModal());
});
// 25/12: una merma mal apuntada no se podía corregir nunca (ni en el informe ni en el stock).
await caso('Anular una merma mal apuntada: sale del informe y vuelve al stock lo que se descontó DE VERDAD, no lo escrito', async () => {
  await page.evaluate(() => { window.confirmModal = async () => true; DB.mermas = []; DB.ge.cierres = []; getStockEntry(1).qty = 2; });
  const r1 = await abrirYAnotar('salsa', '15', 'kg');   // quería poner 1,5: solo había 2 kg, se descontaron 2
  assert.equal(await page.evaluate(() => getStockEntry(1).qty), 0);
  const r = await page.evaluate(async id => {
    openMermasInformeModal(); const b = [...document.querySelectorAll('#modal-box button')].find(x => /anularMerma/.test(x.getAttribute('onclick') || '')); if(!b) return 'sin botón';
    b.click(); await new Promise(x => setTimeout(x, 200)); return {n: DB.mermas.length, stock: getStockEntry(1).qty, ultimo: DB.stockLog[DB.stockLog.length - 1].source};
  }, r1.nueva.id);
  assert.deepEqual(r, {n: 0, stock: 2, ultimo: 'merma-anulada'});
});
await caso('Anular con el producto pasado de kg a g devuelve gramos; y en un mes cerrado no se anula', async () => {
  const r = await page.evaluate(async () => {
    DB.ingredients.find(i => i.id === 1).unit = 'g'; getStockEntry(1).qty = 1000;
    DB.mermas = [{id: 77, fecha: todayStr(), tipo: 'ing', refId: 1, name: 'Salsa de tomate', unit: 'kg', qty: 0.5, descontado: 0.5, motivo: 'error', coste: 4, area: 'cocina'}];
    DB.ge.cierres = [todayStr().slice(0, 7)]; await anularMerma(77); const cerrado = DB.mermas.length;
    DB.ge.cierres = []; await anularMerma(77); const out = {cerrado, n: DB.mermas.length, stock: getStockEntry(1).qty};
    DB.ingredients.find(i => i.id === 1).unit = 'kg'; closeModal(); return out;
  });
  assert.deepEqual(r, {cerrado: 1, n: 0, stock: 1500});
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
