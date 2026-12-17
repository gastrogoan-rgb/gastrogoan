// T7 (17/12): el resumen de «Realizar pedido» agrupa los productos por categoría con su subtotal, y los que no traen categoría
// (dados de alta a mano: «Huevos camperos», «Pollo de corral») se catalogan solos por su nombre. Cuentas a mano:
//   Huevos camperos 2 × 3 = 6 · Pollo de corral 3 × 5 = 15 · Tomate (Verduras) 4 × 2 = 8 · Detergente (sin categoría ni pista) 1 × 4 = 4
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 1800));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const resumen = lineas => page.evaluate(lineas => {
  DB.ingredientCategories = ['Verduras', 'Carnes', 'Huevos'];
  DB.ingredients = [
    {id:1, name:'Huevos camperos', unit:'ud', price:3, iva:4, area:'cocina'}, {id:2, name:'Pollo de corral', unit:'kg', price:5, iva:10, area:'cocina'},
    {id:3, name:'Tomate', unit:'kg', price:2, iva:4, category:'Verduras', area:'cocina'}, {id:4, name:'Detergente', unit:'ud', price:4, iva:21, area:'cocina'}];
  orderModalSupplier = ''; orderModalLines = lineas;
  const d = document.createElement('div'); d.innerHTML = orderSummaryHtml();
  return {cats: [...d.querySelectorAll('.pc-res-cat')].map(c => c.innerText.replace(/\s+/g, ' ').trim()), orden: [...d.querySelectorAll('.pc-res-cat, .pc-res-linea .pc-res-n')].map(x => x.classList.contains('pc-res-cat') ? '#' + x.dataset.cat : x.textContent.trim()),
          sub: d.querySelector('.pd-totales div b')?.textContent || '', lineas: d.querySelectorAll('.pc-res-linea').length};
}, lineas);
await caso('Se agrupan por categoría con su subtotal, en el orden del negocio y «Sin categoría» al final; los productos sin categoría se catalogan por su nombre', async () => {
  const r = await resumen([{ingredientId:1, cantidad:2}, {ingredientId:2, cantidad:3}, {ingredientId:3, cantidad:4}, {ingredientId:4, cantidad:1}]);
  assert.deepEqual(r.orden, ['#Verduras', 'Tomate', '#Carnes', 'Pollo de corral', '#Huevos', 'Huevos camperos', '#', 'Detergente'], JSON.stringify(r.orden));
  assert.match(r.cats[0], /Verduras.*8,00/); assert.match(r.cats[1], /Carnes.*15,00/); assert.match(r.cats[2], /Huevos.*6,00/); assert.match(r.cats[3], /Sin categoría.*4,00/);
  assert.equal(r.lineas, 4);
  assert.match(r.sub, /33,00/, 'el subtotal general es la suma de las categorías: 8 + 15 + 6 + 4');
});
await caso('Con todo sin categoría reconocible no se pintan cabeceras (nada que agrupar)', async () => {
  const r = await resumen([{ingredientId:4, cantidad:2}]);
  assert.deepEqual(r.cats, []); assert.equal(r.lineas, 1);
});
await caso('No escribe nada en los productos: la categoría deducida es solo para agrupar', async () => {
  const r = await page.evaluate(() => DB.ingredients.filter(i => i.category).map(i => i.name));
  assert.deepEqual(r, ['Tomate']);
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
