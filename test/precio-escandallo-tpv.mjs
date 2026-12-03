// A4/dinero (GG-031): cambiar el PVP en el Escandallo llega al precio que cobra el TPV aunque nadie abra la Oferta. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const montar = () => pag.evaluate(() => {
  DB.recipes = [{id: 'r1', name: 'Hamburguesa', price: 11, priceBase: 10, ivaPct: 10, ingredients: [], area: 'cocina'}, {id: 'r2', name: 'Base', price: 0, priceBase: 0, ivaPct: 10, isBase: true, ingredients: [], area: 'cocina'}];
  DB.cartas = [{id: 1, nombre: 'Carta', secciones: [{id: 1, nombre: 'Principales', platos: [{id: 1, nombre: 'Hamburguesa', recipeId: 'r1', precio: 11, precioBase: 10, ivaPct: 10}, {id: 2, nombre: 'Manual', precio: 5, precioBase: 4.55, ivaPct: 10}]}]}];
});
await caso('Cambiar el PVP de la receta y refrescar actualiza la copia de la carta (precio, base e IVA); un plato manual no se toca', async () => {
  await montar();
  const r = await pag.evaluate(() => { const rec = getRecipe('r1'); rec.price = 13.2; rec.priceBase = 12; rec.ivaPct = 10; const n = sincronizarPreciosDeCartas(); const p = DB.cartas[0].secciones[0].platos; return {n, h: [p[0].precio, p[0].precioBase], manual: p[1].precio}; });
  assert.equal(r.n, 1); assert.deepEqual(r.h, [13.2, 12]); assert.equal(r.manual, 5);
});
await caso('Sin cambios no hace nada (0) y devuelve 0 para que no se guarde en vano', async () => { assert.equal(await pag.evaluate(() => sincronizarPreciosDeCartas()), 0); });
await caso('Al guardar el plato en el Escandallo, el TPV (que lee la copia) ya cobra el precio nuevo SIN abrir la Oferta', async () => {
  await montar();
  const r = await pag.evaluate(async () => {
    window.confirmModal = async () => true; window.isOwnerSession = () => true;
    const campos = {'recipe-name': 'Hamburguesa', 'recipe-price-base': '12', 'recipe-iva': '10', 'recipe-consumibles': '0'};
    const puestos = [];
    for(const [id, v] of Object.entries(campos)){ if(!document.getElementById(id)){ const e = document.createElement('input'); e.id = id; document.body.appendChild(e); puestos.push(e); } document.getElementById(id).value = v; }
    window.recipeModalLines = [];
    const ok = await saveRecipe('r1'); puestos.forEach(e => e.remove());
    return {ok, precio: DB.cartas[0].secciones[0].platos[0].precio};
  });
  assert.equal(r.precio, 13.2, JSON.stringify(r));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de precio Escandallo → TPV pasaron');
process.exit(fallos ? 1 : 0);
