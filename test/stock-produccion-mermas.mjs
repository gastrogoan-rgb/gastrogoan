// STOCK (26/12): producir una elaboración gasta sus ingredientes y se puede deshacer exacto; se puede anotar (y anular) la merma de un plato ya hecho.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message).slice(0, 200)));
await p.setRequestInterception(true); p.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await p.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await p.evaluate(async () => {
  await dbReadyPromise; localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  window.saveDB = () => {}; window.showToast = m => { window.dicho = m; }; window.currentArea = () => 'cocina'; window.isOwnerSession = () => true; window.confirmModal = async m => { window.preguntado = m; return true; }; window.geIsDateClosed = () => false;
  window.montar = x => {
    DB.ingredients = [{id: 1, name: 'Huesos', unit: 'kg', price: 2, activo: true, area: 'cocina'}, {id: 2, name: 'Cebolla', unit: 'g', price: 0.001, activo: true, area: 'cocina'}, {id: 3, name: 'Arroz', unit: 'kg', price: 3, activo: true, area: 'cocina'}];
    DB.stock = {1: {qty: 10, min: 0}, 2: {qty: 5000, min: 0}, 3: {qty: 8, min: 0}};
    // El caldo rinde 4 L con 2 kg de huesos (20 % de merma → 2,5 kg brutos) y 800 g de cebolla.
    DB.recipes = [{id: 50, name: 'Caldo', isBase: true, baseYield: 4, baseUnit: 'L', area: 'cocina', ingredients: [{ingredientId: 1, qty: 2, merma: 20}, {ingredientId: 2, qty: 800, merma: 0}]},
      {id: 60, name: 'Arroz del día', area: 'cocina', ingredients: [{ingredientId: 3, qty: 0.1, merma: 0}, {type: 'base', baseRecipeId: 50, qty: 0.3, merma: 0}]}];
    DB.elaboraciones = [Object.assign({id: 70, name: 'Caldo', unit: 'L', qty: 1, min: 0, recipeId: 50, area: 'cocina'}, (x || {}).elab)]; DB.mermas = []; DB.stockLog = [];
    const hoy = todayStr(), idx = (new Date(hoy + 'T12:00:00').getDay() + 6) % 7;
    window.dist = {tareasUnicas: {[hoy]: [{id: 900, text: 'x', prod: Object.assign({tipo: 'elab', nombre: 'Caldo', cant: 8, unidad: 'L'}, (x || {}).prod)}]}, produccion: []};
  };
  window.foto = () => ({huesos: DB.stock[1].qty, cebolla: DB.stock[2].qty, arroz: DB.stock[3].qty, caldo: DB.elaboraciones[0].qty});
  window.marca = v => distProdStockAjustar(dist, todayStr(), '900', v);
});
await caso('Producir 8 L de caldo (rinde 4): sube el caldo y baja el doble de su escandallo, con su merma; en el historial', async () => {
  const r = await p.evaluate(() => { montar(); marca(true); return {f: foto(), log: DB.stockLog.map(l => l.name + ':' + l.source), dicho}; });
  assert.deepEqual(r.f, {huesos: 5, cebolla: 3400, arroz: 8, caldo: 9}); assert.deepEqual(r.log, ['Caldo:produccion', 'Huesos:produccion', 'Cebolla:produccion'].sort((a, b) => r.log.indexOf(a) - r.log.indexOf(b))); assert.match(r.dicho, /ingredientes descontados/);
});
await caso('Marcar dos veces no gasta el doble; desmarcar devuelve todo exacto', async () => {
  const r = await p.evaluate(() => { montar(); marca(true); marca(true); const a = foto(); marca(false); const b = foto(); marca(false); return {a, b, c: foto()}; });
  assert.equal(r.a.huesos, 5); assert.deepEqual(r.b, {huesos: 10, cebolla: 5000, arroz: 8, caldo: 1}); assert.deepEqual(r.c, r.b);
});
await caso('Si solo quedaban 3 kg de huesos, gasta 3 y al deshacer devuelve 3 (no 5)', async () => {
  const r = await p.evaluate(() => { montar(); DB.stock[1].qty = 3; marca(true); const a = foto().huesos; marca(false); return [a, foto().huesos]; });
  assert.deepEqual(r, [0, 3]);
});
await caso('Producido en otra unidad de la misma familia: 4.000 ml de caldo son 4 L; en «raciones» no se toca nada', async () => {
  const r = await p.evaluate(() => { montar({elab: {unit: 'ml', qty: 0}, prod: {cant: 4, unidad: 'L'}}); marca(true); const a = foto(); montar({prod: {unidad: 'raciones'}}); marca(true); return {a, b: foto()}; });
  assert.equal(r.a.caldo, 4000); assert.equal(r.a.huesos, 7.5); assert.deepEqual(r.b, {huesos: 10, cebolla: 5000, arroz: 8, caldo: 1});
});
await caso('Una producción marcada con la versión anterior (sin la lista de gastos) se puede desmarcar', async () => {
  const r = await p.evaluate(() => { montar(); dist.prodStock = {[todayStr() + '|900']: {elabId: 70, cant: 1}}; marca(false); return foto(); });
  assert.deepEqual(r, {huesos: 10, cebolla: 5000, arroz: 8, caldo: 0});
});
await caso('Merma de 3 platos ya hechos: coste de su escandallo, salen arroz y caldo, y anularla lo devuelve', async () => {
  const r = await p.evaluate(async () => {
    montar(); DB.elaboraciones[0].qty = 5; window.openMermasInformeModal = () => {}; window.renderStock = () => {};
    openMermaModal('plato:60'); document.getElementById('merma-qty').value = '3'; mermaActualizar(); const nota = document.getElementById('merma-coste').textContent, unidad = document.getElementById('merma-qty-l').textContent;
    document.querySelector('input[name="merma-motivo"][value="error"]').checked = true; guardarMerma();
    const m = DB.mermas[0], a = foto(), coste = recipeCost(getRecipe(60)); await anularMerma(m.id); return {nota, unidad, m, a, coste, b: foto(), quedan: DB.mermas.length, preguntado};
  });
  assert.match(r.nota, /ingredientes de su escandallo/); assert.match(r.unidad, /raciones/); assert.equal(r.m.name, 'Arroz del día'); assert.equal(r.m.coste, Math.round(r.coste * 3 * 100) / 100); assert.ok(r.m.coste > 0);
  assert.equal(r.a.arroz, 7.7); assert.equal(r.a.caldo, 4.1); assert.equal(r.b.arroz, 8); assert.equal(r.b.caldo, 5); assert.equal(r.quedan, 0); assert.match(r.preguntado, /ingredientes vuelven al stock/);
});
await caso('La merma de un producto y de una elaboración sigue igual que siempre', async () => {
  const r = await p.evaluate(async () => { const hacer = (k, q) => { openMermaModal(k); document.getElementById('merma-qty').value = q; document.querySelector('input[name="merma-motivo"][value="caducado"]').checked = true; guardarMerma(); };
    montar(); hacer('ing:1', '1.5'); hacer('elab:70', '0.5'); const a = foto(); for(const m of DB.mermas.slice()) await anularMerma(m.id); return {a, b: foto()}; });
  assert.equal(r.a.huesos, 8.5); assert.equal(r.a.caldo, 0.5); assert.deepEqual(r.b, {huesos: 10, cebolla: 5000, arroz: 8, caldo: 1});
});
await caso('El informe de mermas enseña el plato con sus raciones', async () => {
  const t = await p.evaluate(() => { montar(); DB.mermas = [{id: 1, fecha: todayStr(), createdAt: new Date().toISOString(), area: 'cocina', tipo: 'plato', refId: 60, name: 'Arroz del día', unit: 'raciones', qty: 3, motivo: 'error', coste: 2}]; return null; });
  await p.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1200));
  const h = await p.evaluate(async () => { await dbReadyPromise; window.currentArea = () => 'cocina'; DB.mermas = [{id: 1, fecha: todayStr(), createdAt: new Date().toISOString(), area: 'cocina', tipo: 'plato', refId: 60, name: 'Arroz del día', unit: 'raciones', qty: 3, motivo: 'error', coste: 2}]; openMermasInformeModal(); return document.querySelector('.modal').innerText; });
  assert.match(h, /Arroz del día/); assert.match(h, /3 raciones/);
});
await caso('Ningún error de JavaScript', () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ producir gasta lo que gasta y tirar un plato también');
process.exit(fallos ? 1 : 0);
