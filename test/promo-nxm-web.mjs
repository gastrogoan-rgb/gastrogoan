// 18/12 · «Lleva N, paga M» también en la WEB PÚBLICA. La web enseña y suma; la APP decide al recibir: mismo total, línea gratis de precio 0.
// Cuentas a mano con las croquetas de la semilla (9,50 €): 3 → 19,00 · 4 → 19,00 · 1 → 9,50 · 2 → 9,50.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {semilla} from './_semilla-publica.mjs';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const PROMO = {menuItemPlatoId: 11, discountPct: 0, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null};

// ── La web ──
const web = await browser.newPage(); await web.setViewport({width: 390, height: 800});
const errs = []; web.on('pageerror', e => errs.push(e.message));
await web.setRequestInterception(true);
web.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await web.goto(`http://localhost:${PORT}/dist/reservagastrogoan.html`, {waitUntil:'domcontentloaded'}); await w(600);
const arrancar = () => web.evaluate((s) => {
  s.promos = [{menuItemPlatoId: 11, discountPct: 0, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null}];
  window.DB = DB = s; window.db = db = {ref: () => ({on(){}, off(){}, once: () => Promise.resolve({val: () => null}), set: () => Promise.resolve(), transaction: () => Promise.resolve({committed:true, snapshot:{val: () => null}})})};
  businessInfoLoadedOnce = true; currentTab = 'takeaway'; cart.length = 0; renderApp();
}, semilla());
await arrancar(); await w(500);
await caso('Web: con 1, 2, 3 y 4 croquetas el subtotal es 9,50 · 9,50 · 19,00 · 19,00 y el resumen enseña la línea de unidades gratis', async () => {
  const r = await web.evaluate(() => {
    const out = [];
    for(let k = 1; k <= 4; k++){ changeCartQty(11, 1, 1, 'Croquetas de jamón', 9.5); out.push(cartSubtotal()); }
    renderCartSummary();
    return {out, linea: (document.getElementById('cart-summary') || document.body).innerText.includes('Promoción aplicada'), badge: promoBadgeTxt({descTipo: 'nxm', nxmN: 3, nxmM: 2})};
  });
  assert.deepEqual(r.out, [9.5, 9.5, 19, 19], JSON.stringify(r));
  assert.ok(r.linea, 'falta la línea de promoción en el resumen'); assert.equal(r.badge, '3×2');
});
await caso('Web: COMBO hamburguesa (13,50) + agua (2,00) por 12,00 → subtotal 12,00; solo la hamburguesa 13,50; el aviso del combo sale en la carta y la línea en el resumen', async () => {
  const r = await web.evaluate(() => {
    DB.promos = [{menuItemPlatoId: null, discountPct: 0, descTipo: 'combo', comboPlatos: [{id: '21', nombre: 'Hamburguesa Paco'}, {id: '41', nombre: 'Agua'}], comboPrecio: 12, horaInicio: null, horaFin: null, id: 7300, titulo: 'Combo'}];
    cart.length = 0; changeCartQty(21, 3, 1, 'Hamburguesa Paco', 13.5); const solo = cartSubtotal();
    changeCartQty(41, 4, 1, 'Agua', 2); const par = cartSubtotal();
    renderCartSummary();
    return {solo, par, linea: (document.getElementById('cart-summary') || document.body).innerText.includes('Promoción aplicada'), banner: combosBannerHtml().includes('Hamburguesa Paco + Agua'), fueraDeHora: (() => { DB.promos[0].horaInicio = '00:00'; DB.promos[0].horaFin = '00:01'; return combosActivosWeb().length; })()};
  });
  assert.equal(r.solo, 13.5); assert.equal(r.par, 12); assert.ok(r.linea && r.banner, JSON.stringify(r));
  assert.ok(r.fueraDeHora === 0 || new Date().getHours() * 60 + new Date().getMinutes() < 1, 'la franja horaria no se respeta');
});
await caso('Web: sin promoción el subtotal es el de siempre (4 croquetas = 38,00)', async () => {
  const r = await web.evaluate(() => { DB.promos = []; cart.length = 0; for(let k = 0; k < 4; k++) changeCartQty(11, 1, 1, 'Croquetas de jamón', 9.5); return cartSubtotal(); });
  assert.equal(r, 38);
});
await caso('Web: sin errores de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));

// ── La app (lo que decide al recibir el pedido) ──
const app = await browser.newPage(); await app.setViewport({width: 1280, height: 800});
const errsApp = []; app.on('pageerror', e => errsApp.push(e.message));
await app.setRequestInterception(true);
app.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await app.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await app.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'NXMWEB01', tenantId: ggBizTenantId('NXMWEB01')}));
  localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
});
await app.reload({waitUntil:'domcontentloaded'}); await w(2000);
await app.evaluate((promo) => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.cartas.length = 0; DB.cartas.push({id:1, nombre:'Carta', secciones:[{id:1, nombre:'Entrantes', platos:[{id:11, nombre:'Croquetas de jamón', precio:9.5, disponible:true, alergenos:'', modificadores:[]}]}]});
  DB.activeCartaIds = [1];
  DB.promos = [{id: 7100, fecha: todayStr(), titulo: '2×1', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón', menuItemPlatoId: 11, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
}, PROMO);
await caso('App: un pedido de la web con 3 croquetas queda con 2 pagadas + 1 gratis (precio 0) y total 19,00; con 1 o 2 unidades, 9,50', async () => {
  const r = await app.evaluate(() => {
    const prueba = q => { const rev = revisarPreciosPedidoPublico([{platoId: 11, recipeId: 11, name: 'Croquetas de jamón', price: 9.5, qty: q}], 'takeaway'); return {lineas: rev.lineas.map(x => [x.qty, x.price]), total: rev.lineas.reduce((s, x) => s + x.price * x.qty, 0), correcciones: rev.correcciones.length}; };
    return {tres: prueba(3), uno: prueba(1), dos: prueba(2), cuatro: prueba(4), publicas: getActivePromosForSync().map(p => p.descTipo + ':' + p.nxmN + 'x' + p.nxmM)};
  });
  assert.deepEqual(r.tres.lineas, [[2, 9.5], [1, 0]], JSON.stringify(r)); assert.equal(r.tres.total, 19);
  assert.deepEqual(r.uno.lineas, [[1, 9.5]]); assert.equal(r.dos.total, 9.5); assert.equal(r.cuatro.total, 19);
  assert.equal(r.tres.correcciones, 0, 'un precio normal no es una corrección');
  assert.deepEqual(r.publicas, ['nxm:2x1'], JSON.stringify(r.publicas));
});
await caso('App: sin la promoción un pedido de 3 se queda en 28,50 (nada cambia)', async () => {
  const r = await app.evaluate(() => { DB.promos = []; const rev = revisarPreciosPedidoPublico([{platoId: 11, recipeId: 11, name: 'Croquetas de jamón', price: 9.5, qty: 3}], 'takeaway'); return {lineas: rev.lineas.map(x => [x.qty, x.price]), total: rev.lineas.reduce((s, x) => s + x.price * x.qty, 0)}; });
  assert.deepEqual(r.lineas, [[3, 9.5]]); assert.equal(r.total, 28.5);
});
await caso('App: sin errores de JavaScript', async () => assert.deepEqual(errsApp, [], errsApp.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
