// ALÉRGENOS: UNA SOLA VERDAD EN TODAS LAS PANTALLAS (25/12, segunda vuelta de la auditoría). Un plato con otro nombre en la carta salía «Sin alérgenos declarados»,
// lo marcado a mano en una elaboración no llegaba al plato que la usa y un menú sin desglosar no avisaba en cocina.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T17:58:00').getTime() - R.now(); window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'ALERGE01', tenantId: ggBizTenantId('ALERGE01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
});
await p.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500));
await p.evaluate(async () => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  window.saveDB = () => {}; window.puedeCancelar = () => true; window.requestBusinessPinAction = (a, b, f) => f();
  const pl = (id, nombre, precio, x) => Object.assign({id, nombre, precio, recipeId: null, disponible: true}, x);
  window.__pon = () => {
    __hora('2026-12-16T17:58:00');
    DB.cartas = [
      {id: 1, nombre: 'Carta', area: 'cocina', secciones: [{id: 11, nombre: 'Entrantes', platos: [pl(100, 'Pan', 2)]}, {id: 12, nombre: 'Segundos', platos: [pl(102, 'Merluza', 14, {stock: 8}), pl(103, 'Hamburguesa', 10, {stock: 8, modificadores: [{id: 1, nombre: 'Queso', precio: 1}]})]}]},
      {id: 2, nombre: 'Bebidas', area: 'sala', secciones: [{id: 21, nombre: 'Barra', platos: [pl(201, 'Caña', 3), pl(202, 'Albariño', 18, {stock: 6})]}]}];
    DB.activeCartaIds = [1, 2]; DB.tables = [{id: 1, name: '1', zona: 'sala', seats: 4}]; DB.promos = []; DB.voidLog = []; DB.unmatchedOnlinePayments = [];
    DB.menus = [{id: 7, nombre: 'Menú del día', precio: 15, stock: 20, disponible: true, grupos: [{id: 1, nombre: 'Bebida', bebida: true, opciones: [{id: 1, nombre: 'Agua'}]}, {id: 2, nombre: 'Primero', opciones: [{id: 2, nombre: 'Ensalada'}]}, {id: 3, nombre: 'Segundo', opciones: [{id: 3, nombre: 'Lubina', stock: 5}]}]}];
  };
  window.__orden = x => { const o = Object.assign({id: 1, tableId: 1, tipo: 'mesa', status: 'abierta', items: [], tandas: [], pax: 2, createdAt: new Date().toISOString(), date: todayStr()}, x); DB.tpvOrders = [o]; return o; };
  window.__menu = () => { openMenuConfigModal(1, 7); confirmAddMenuToOrder(1, 7); };
  window.__fila = o => o.items.map(l => `${l.qty}×${l.name}@${l.price}`).join(' | ');
  window.__plato = id => findCartaPlatoById(id);
});
let fallos = 0; const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f);
await ev(() => { const a = ALLERGENS; window.__A = {glu: a[0], pes: a[3], otro: a[5]};
  DB.ingredients = [{id: 1, name: 'Merluza', price: 9, unit: 'kg', allergens: [__A.pes], area: 'cocina'}, {id: 2, name: 'Masa comprada', price: 2, unit: 'kg', allergens: [], area: 'cocina'}];
  DB.recipes = [{id: 10, name: 'Rebozado', isBase: true, baseYield: 1, baseUnit: 'kg', ingredients: [{type: 'ingredient', ingredientId: 2, qty: 1, merma: 0}], area: 'cocina', allergens: []},
    {id: 11, name: 'Merluza a la romana', price: 12, ingredients: [{type: 'ingredient', ingredientId: 1, qty: 0.2, merma: 0}, {type: 'base', baseRecipeId: 10, qty: 0.1, merma: 0}], area: 'cocina', allergens: []}];
  DB.fichas = [{id: 30, recipeId: 10, name: 'Rebozado', allergens: [__A.glu], area: 'cocina'}, {id: 31, recipeId: 11, name: 'Merluza a la romana', allergens: [], area: 'cocina'}];
  DB.cartas = [{id: 1, nombre: 'Carta', area: 'cocina', secciones: [{id: 2, nombre: 'Pescados', platos: [{id: 100, recipeId: 11, nombre: 'Merluza de la casa', precio: 12, disponible: true}]}]},
    {id: 5, nombre: 'Bebidas', area: 'sala', secciones: [{id: 6, nombre: 'Copas', platos: [{id: 200, recipeId: null, nombre: 'Cerveza', precio: 3, disponible: true, allergensManual: [__A.glu]}]}]}];
  DB.menus = [{id: 7, nombre: 'Menú', area: 'cocina', precio: 15, grupos: [{id: 8, nombre: 'Segundo', opciones: [{id: 300, recipeId: 11, nombre: 'Merluza del menú'}]}, {id: 9, nombre: 'Bebida', opciones: [{id: 301, recipeId: null, platoId: 200, nombre: 'Cerveza'}]}]}]; });
await caso('Lo marcado a mano en una elaboración llega al plato que la usa, en todas las pantallas', async () => {
  const r = await ev(() => { const o = x => [...x].sort(), pub = getPublicAllergensForSync(), info = document.createElement('div'); info.innerHTML = renderDishInfoModalHtml(11, 'x', '');
    return {quiere: o([__A.pes, __A.glu]), plato: o(allergensForRecipe(getRecipe(11))), lista: o(recipeAllergens(getRecipe(11))), linea: o(lineAllergens({recipeId: 11})), web: o(pub[100] || []), menu: o(pub[300] || []), beb: pub[301] || [], glu: [__A.glu], tpv: info.textContent.includes(allergenLabel(__A.glu))}; });
  for(const k of ['plato', 'lista', 'linea', 'web', 'menu']) assert.deepEqual(r[k], r.quiere, k);
  assert.deepEqual(r.beb, r.glu, 'la bebida elegida dentro de un menú'); assert.ok(r.tpv);
});
await caso('La lista de alérgenos por secciones enseña los del plato aunque en la carta se llame de otra forma, y buscándolo se encuentra', async () => {
  const r = await ev(() => { navigate('limpieza'); const s = lpAlergSecciones(), m = s.find(x => x.nombre === 'Pescados').platos[0]; return {m: [m.name, m.allergens.length], sueltos: (s.find(x => x.key === 'otros') || {platos: []}).platos.map(x => x.name), plano: getAllDishAllergens().filter(d => /Merluza/.test(d.name)).map(d => [d.name, d.allergens.length])}; });
  assert.deepEqual(r.m, ['Merluza de la casa', 2]); assert.deepEqual(r.sueltos.filter(x => /romana/.test(x)), [], 'el mismo plato no sale dos veces');
  assert.ok(r.plano.some(x => x[0] === 'Merluza de la casa' && x[1] === 2)); assert.ok(r.plano.some(x => x[0] === 'Merluza del menú' && x[1] === 2));
});
await caso('Un menú sin desglosar avisa en la comanda de los alérgenos de los platos elegidos', async () => {
  const r = await ev(() => comandaAllergensText({items: []}, [{menuId: 7, name: 'Menú', qty: 1, menuSelections: [{recipeId: 11, nombre: 'Merluza'}, {platoId: 200, nombre: 'Cerveza'}]}])); const q = await ev(() => [allergenLabel(__A.pes), allergenLabel(__A.glu)]);
  assert.ok(r && q.every(x => r.includes(x)), String(r));
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de alérgenos en todas las pantallas pasaron');
process.exit(fallos ? 1 : 0);
