// T5·a (17/12): food cost objetivo por carta y por menú. Cuentas hechas a mano:
//   Merluza 14 €/kg · plato A: 0,3 kg = 4,20 € sobre 10 € sin IVA = 42 %  ·  plato B: 0,1 kg = 1,40 € sobre 10 € = 14 %
//   Menú base 20 €: apartado 1 = A (4,20) y B (1,40) → media 2,80 · apartado 2 = ensalada (1,00) → media 1,00
//   media = 3,80/20 = 19 % · peor combinación = (4,20+1,00)/20 = 26 %
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
const erroresJs = []; page.on('pageerror', e => erroresJs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'FCOBJ0001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.ge = DB.ge || {}; DB.ge.config = DB.ge.config || {}; DB.ge.config.foodCostObj = 30;
  editUnlocked = true;
  DB.ingredients = [
    {id:1, name:'Merluza', unit:'kg', price:14, packQty:1, packPrice:14, iva:10, supplier:'P', category:'Pescados', allergens:[], area:'cocina'},
    {id:2, name:'Lechuga', unit:'kg', price:2, packQty:1, packPrice:2, iva:10, supplier:'P', category:'Verduras', allergens:[], area:'cocina'}];
  const L = (id, qty) => ({type:'ingredient', ingredientId:id, qty, merma:0});
  DB.recipes = [
    {id:11, name:'Merluza plancha', price:11, priceBase:10, ivaPct:10, consumiblesPct:0, area:'cocina', isBase:false, ingredients:[L(1,0.3)]},
    {id:12, name:'Merluza pequeña', price:11, priceBase:10, ivaPct:10, consumiblesPct:0, area:'cocina', isBase:false, ingredients:[L(1,0.1)]},
    {id:13, name:'Ensalada', price:11, priceBase:10, ivaPct:10, consumiblesPct:0, area:'cocina', isBase:false, ingredients:[L(2,0.5)]}];
  const dia = () => ({activo:true, franjas:[{desde:'12:00', hasta:'23:00'}]});
  DB.cartas = [{id:1, nombre:'CARTA', area:'cocina', activa:true, horario:Array.from({length:7}, dia),
    secciones:[{id:11, nombre:'Pescados', platos:[
      {id:111, nombre:'Merluza plancha', recipeId:11, precio:11, precioBase:10, ivaPct:10, disponible:true, modificadores:[]},
      {id:112, nombre:'Merluza pequeña', recipeId:12, precio:11, precioBase:10, ivaPct:10, disponible:true, modificadores:[]}]}]}];
  DB.menus = [{id:5, nombre:'Menú', area:'cocina', precio:22, precioBase:20, ivaPct:10, stock:20, horario:Array.from({length:7}, dia),
    grupos:[{id:51, nombre:'Primeros', opciones:[{id:511, recipeId:11, nombre:'Merluza plancha', disponible:true, modificadores:[]}, {id:512, recipeId:12, nombre:'Merluza pequeña', disponible:true, modificadores:[]}]},
            {id:52, nombre:'Segundos', opciones:[{id:521, recipeId:13, nombre:'Ensalada', disponible:true, modificadores:[]}]}]}];
  saveDB(); currentFolder = 'cocina'; ofertaTab = 'carta'; cartaEdit = null; menuEdit = null; navigate('carta');
});
await esperar(700);
const badges = sel => page.evaluate(sel => [...document.querySelectorAll(sel + ' .oc-fc')].map(b => ({t: b.innerText.trim(), v: b.classList.contains('badge-green') ? 'verde' : b.classList.contains('badge-red') ? 'rojo' : '?'})), sel);

await caso('Carta sin objetivo propio usa el del negocio (30 %): 42 % rojo, 14 % verde', async () => {
  await page.evaluate(() => { openCarta(1); renderCarta(); }); await esperar(400);
  const b = await badges('#carta-secciones');
  assert.deepEqual(b, [{t:'42% FC', v:'rojo'}, {t:'14% FC', v:'verde'}], JSON.stringify(b));
  const ph = await page.evaluate(() => document.getElementById('carta-f-fc').placeholder);
  assert.equal(ph, '30', 'el campo enseña el objetivo del negocio como pista');
});
await caso('Escribir un objetivo propio (45 %) cambia el color del plato en vivo (42 % pasa a verde)', async () => {
  await page.evaluate(() => { const e = document.getElementById('carta-f-fc'); e.value = '45'; e.dispatchEvent(new Event('input', {bubbles:true})); }); await esperar(300);
  const b = await badges('#carta-secciones');
  assert.deepEqual(b.map(x => x.v), ['verde', 'verde'], JSON.stringify(b));
});
await caso('Un 42 % con objetivo 42 es verde (se compara lo que se ve) y con 41, rojo', async () => {
  const f = async v => { await page.evaluate(v => { const e = document.getElementById('carta-f-fc'); e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); }, v); await esperar(200); return (await badges('#carta-secciones'))[0].v; };
  assert.equal(await f('42'), 'verde'); assert.equal(await f('41'), 'rojo');
});
await caso('Guardar la carta conserva el objetivo; vaciarlo vuelve al del negocio', async () => {
  await page.evaluate(() => { const e = document.getElementById('carta-f-fc'); e.value = '38'; e.dispatchEvent(new Event('input', {bubbles:true})); saveCarta(); }); await esperar(300);
  assert.equal(await page.evaluate(() => DB.cartas[0].fcObjetivo), 38);
  await page.evaluate(() => { openCarta(1); renderCarta(); }); await esperar(300);
  assert.equal(await page.evaluate(() => document.getElementById('carta-f-fc').value), '38');
  await page.evaluate(() => { const e = document.getElementById('carta-f-fc'); e.value = ''; e.dispatchEvent(new Event('input', {bubbles:true})); saveCarta(); }); await esperar(300);
  assert.equal(await page.evaluate(() => DB.cartas[0].fcObjetivo), undefined);
});
await caso('Cambiar el objetivo cuenta como «cambio sin guardar»', async () => {
  await page.evaluate(() => { openCarta(1); renderCarta(); }); await esperar(300);
  const antes = await page.evaluate(() => cartaSnapshot());
  await page.evaluate(() => { const e = document.getElementById('carta-f-fc'); e.value = '33'; e.dispatchEvent(new Event('input', {bubbles:true})); });
  assert.notEqual(antes, await page.evaluate(() => cartaSnapshot()));
  await page.evaluate(() => backToCartaList && (cartaEdit = null)); 
});
await caso('Menú: resumen con media 19 % y peor combinación 26 % (objetivo 30 → verdes); con 20 → media verde, peor rojo', async () => {
  await page.evaluate(() => { ofertaTab = 'menus'; renderCarta(); openMenu(5); }); await esperar(500);
  let b = await badges('#menu-fc-resumen');
  assert.deepEqual(b, [{t:'19% FC', v:'verde'}, {t:'26% FC', v:'verde'}], JSON.stringify(b));
  await page.evaluate(() => { const e = document.getElementById('menu-f-fc'); e.value = '20'; e.dispatchEvent(new Event('input', {bubbles:true})); }); await esperar(300);
  b = await badges('#menu-fc-resumen');
  assert.deepEqual(b.map(x => x.v), ['verde', 'rojo'], JSON.stringify(b));
});
await caso('Menú: cada opción lleva su food cost si el cliente la elige (A: (4,20+1,00)/20 = 26 %; B: (1,40+1,00)/20 = 12 %)', async () => {
  const b = await badges('#menu-grupos');
  assert.deepEqual(b.map(x => x.t), ['26% FC', '12% FC', '19% FC'], JSON.stringify(b));   // la ensalada: (1,00 + media 2,80)/20 = 19 %
  assert.equal(b[0].v, 'rojo'); assert.equal(b[1].v, 'verde');
});
await caso('Menú: el objetivo se guarda con el menú', async () => {
  await page.evaluate(() => saveMenu()); await esperar(300);
  assert.equal(await page.evaluate(() => DB.menus[0].fcObjetivo), 20);
});
await caso('Sala: el rótulo es «CB» (coste de bebida) y no «FC»', async () => {
  const r = await page.evaluate(() => { const a = currentArea; window.currentArea = () => 'sala'; const x = ocFcRotulo(); window.currentArea = a; return x; });
  assert.equal(r, 'CB');
});
await caso('Añadir una opción a un menú: con muchos platos sale un BUSCADOR que filtra el desplegable (con tildes), elige el único resultado y avisa si no hay ninguno', async () => {
  await page.evaluate(() => {
    const L = {type:'ingredient', ingredientId:1, qty:0.1, merma:0};
    ['Croquetas', 'Tortilla', 'Jamón ibérico', 'Ensaladilla', 'Pulpo gallega', 'Calamares', 'Chuletón', 'Solomillo', 'Arroz negro', 'Fideuá', 'Flan', 'Tarta de queso'].forEach((n, i) =>
      DB.recipes.push({id:100 + i, name:n, price:11, priceBase:10, ivaPct:10, consumiblesPct:0, area:'cocina', isBase:false, category:i < 6 ? 'Entrantes' : 'Platos', ingredients:[L]}));
    openMenu(5); addMenuOpcion(51);
  }); await esperar(400);
  const f = txt => page.evaluate(txt => { const i = document.querySelector('.gg-sel-buscar input'); i.value = txt; i.dispatchEvent(new Event('input', {bubbles:true}));
    const s = document.getElementById('new-menu-opcion-recipe'); return {n: [...s.options].filter(o => o.value).length, sel: s.selectedOptions[0] ? s.selectedOptions[0].textContent : '', valor: s.value}; }, txt);
  assert.ok(await page.evaluate(() => !!document.querySelector('.gg-sel-buscar input')), 'tiene que haber caja de búsqueda');
  assert.ok((await f('')).n >= 12, 'sin escribir, están todos');
  let r = await f('jamon'); assert.deepEqual([r.n, r.sel], [1, 'Jamón ibérico'], JSON.stringify(r));   // sin tilde encuentra «Jamón»
  r = await f('ar'); assert.ok(r.n >= 2 && r.n < 12, JSON.stringify(r));
  r = await f('zzz'); assert.deepEqual([r.n, r.valor], [0, ''], JSON.stringify(r));
  r = await f('entrantes'); assert.equal(r.n, 6, 'también busca por el nombre de la carpeta: ' + JSON.stringify(r));
  await f('pulpo');
  await page.evaluate(() => confirmAddMenuOpcion(51)); await esperar(200);
  assert.equal(await page.evaluate(() => menuEdit.grupos[0].opciones.at(-1).nombre), 'Pulpo gallega');
  if(process.env.SHOTS){ await page.setViewport({width:360, height:800}); await page.evaluate(() => { addMenuOpcion(51); const i = document.querySelector('.gg-sel-buscar input'); i.value = 'ar'; i.dispatchEvent(new Event('input', {bubbles:true})); }); await esperar(300); await page.screenshot({path: process.env.SHOTS + '/modal-360.png'}); await page.setViewport({width:1280, height:900}); await page.evaluate(() => closeModal()); }
});
if(process.env.SHOTS){
  for(const w of [1280, 360]){
    await page.setViewport({width:w, height:900}); await esperar(300);
    await page.evaluate(() => { menuEdit || openMenu(5); }); await esperar(400);
    await page.screenshot({path: `${process.env.SHOTS}/menu-${w}.png`});
    await page.evaluate(() => { backToMenuList(); ofertaTab = 'carta'; openCarta(1); renderCarta(); }); await esperar(400);
    await page.screenshot({path: `${process.env.SHOTS}/carta-${w}.png`});
    await page.evaluate(() => { cartaEdit = null; ofertaTab = 'menus'; renderCarta(); openMenu(5); }); await esperar(300);
  }
}
await caso('Ningún error de JavaScript', async () => assert.deepEqual(erroresJs, [], erroresJs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
