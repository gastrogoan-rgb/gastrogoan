// UNIDADES DE COCINA (25/12, segunda vuelta de la auditoría): cambiar un producto de kg a g no puede dejar el escandallo y el stock con los números viejos, y los
// precios por gramo no se pueden redondear como si fueran por kilo.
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
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'COCINA01', tenantId: ggBizTenantId('COCINA01')}));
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
await ev(() => { window.isOwnerSession = () => true; window.__avisos = []; window.__di = true; window.confirmModal = async m => { __avisos.push(m); return __di; };
  window.__base = () => { editUnlocked = true; __avisos.length = 0; __di = true; DB.ge = DB.ge || {}; DB.ge.variables = [{id: 9, categoria: 'MATERIA PRIMA', importe: 6, fecha: '2026-12-01', mes: 11, año: 2026, compras: [{ingredientId: 1, qty: 3}]}]; DB.providers = [{id: 1, nombre: 'PROV', area: 'cocina'}]; DB.stock = {1: {qty: 5, min: 2}}; DB.stockLog = []; DB.trash = [];
    DB.preciosHistorial = [{id: 1, fecha: '2026-12-01', createdAt: '2026-12-01T10:00:00Z', ingredientId: 1, nombre: 'Tomate', unidad: 'kg', antes: 1.8, despues: 2, pct: 11.1, origen: 'albaran', area: 'cocina'}];
    DB.ingredients = [{id: 1, name: 'Tomate', price: 2, packQty: 1, packPrice: 2, unit: 'kg', iva: 4, supplier: 'PROV', category: '', area: 'cocina', allergens: []}];
    DB.recipes = [{id: 10, name: 'Sofrito', isBase: true, baseYield: 2, baseUnit: 'L', ingredients: [{type: 'ingredient', ingredientId: 1, qty: 3, merma: 0}], consumiblesPct: 0, area: 'cocina', price: 0},
      {id: 11, name: 'Pisto', price: 11, priceBase: 10, ivaPct: 10, ingredients: [{type: 'ingredient', ingredientId: 1, qty: 0.2, merma: 0}, {type: 'base', baseRecipeId: 10, qty: 0.1, merma: 0}], consumiblesPct: 0, area: 'cocina'}];
    DB.elaboraciones = [{id: 20, recipeId: 10, name: 'Sofrito', unit: 'L', qty: 4, min: 1, area: 'cocina'}]; DB.fichas = []; DB.cartas = [];
    DB.purchaseOrders = [{id: 5, supplier: 'PROV', date: '2026-12-01', estado: 'RECIBIDO', gvCreated: true, items: [{ingredientId: 1, cantidad: 3, cantidadRecibida: 3, recibidoQty: 3, precioCompra: 2}], area: 'cocina'}]; };
  window.__r = x => Math.round(x * 1e6) / 1e6; });
await caso('Pasar un producto de kg a g convierte escandallo, stock, mínimo, compras e historial: el coste del plato no se mueve', async () => {
  const r = await ev(async () => { __base(); const c = __r(recipeCost(getRecipe(11))), t0 = __r(pedidoTotalConIva(DB.purchaseOrders[0])), h0 = subidasDePrecio(90)[0];
    openIngredientModal(1); const s = document.getElementById('ing-unit'); s.value = 'g'; s.dispatchEvent(new Event('change')); const envase = document.getElementById('ing-pack-qty').value; await saveIngredient(1); const h1 = subidasDePrecio(90)[0];
    return {c, c2: __r(recipeCost(getRecipe(11))), envase, linea: getRecipe(11).ingredients[0].qty, base: getRecipe(10).ingredients[0].qty, st: DB.stock[1], t0, t1: __r(pedidoTotalConIva(DB.purchaseOrders[0])), nHist: DB.preciosHistorial.length, pct: [h0.pct, h1.pct], imp: [__r(h0.impactoMes), __r(h1.impactoMes)], avisos: __avisos.length}; });
  assert.equal(r.c, 0.7); assert.equal(r.c2, 0.7); assert.equal(r.envase, '1000'); assert.equal(r.linea, 200); assert.equal(r.base, 3000); assert.deepEqual(r.st, {qty: 5000, min: 2000}); assert.equal(r.t1, r.t0);
  assert.equal(r.nHist, 1, 'cambiar de unidad no es un cambio de precio'); assert.equal(r.pct[0], r.pct[1]); assert.equal(r.imp[0], r.imp[1]); assert.equal(r.avisos, 0);
});
await caso('De kg a ud no se puede convertir: avisa con los platos afectados y, si dice que no, no cambia nada', async () => {
  const r = await ev(async () => { __base(); __di = false; openIngredientModal(1); const s = document.getElementById('ing-unit'); s.value = 'ud'; s.dispatchEvent(new Event('change')); await saveIngredient(1); return {u: DB.ingredients[0].unit, aviso: __avisos[0] || ''}; });
  assert.equal(r.u, 'kg'); assert.match(r.aviso, /Pisto/); assert.match(r.aviso, /Sofrito/);
});
await caso('Pasar una elaboración de L a ml convierte su stock y los platos que la llevan', async () => {
  const r = await ev(async () => { __base(); const c = __r(recipeCost(getRecipe(11))); navigate('escandallo'); openRecipeModal(10); document.getElementById('recipe-base-unit').value = 'ml'; document.getElementById('recipe-base-yield').value = '2000'; const ok = await saveRecipe();
    return {ok, c, c2: __r(recipeCost(getRecipe(11))), q: getRecipe(11).ingredients[1].qty, e: [DB.elaboraciones[0].qty, DB.elaboraciones[0].min, DB.elaboraciones[0].unit]}; });
  assert.ok(r.ok); assert.equal(r.c2, r.c); assert.equal(r.q, 100); assert.deepEqual(r.e, [4000, 1000, 'ml']);
});
await caso('Un producto comprado en gramos conserva su precio exacto, y una subida del 8 % sí se detecta', async () => {
  const r = await ev(() => { __base(); const g = DB.ingredients[0]; Object.assign(g, {unit: 'g', price: 0.00125, packQty: 1000, packPrice: 1.25}); aplicarPrecioAlbaran(g, 0.00135, 'PROV'); const h = DB.preciosHistorial[1]; return {p: g.price, h: h && [h.antes, h.despues, h.pct], envase: g.packPrice, txt: pcPrecio(g.price), ruido: precioUdDistinto(2, 2.00005)}; });
  assert.deepEqual(r, {p: 0.00135, h: [0.00125, 0.00135, 8], envase: 1.35, txt: '0,00135 €', ruido: false});
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de unidades de cocina pasaron');
process.exit(fallos ? 1 : 0);
