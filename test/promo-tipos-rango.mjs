// T8 (17/12): promociones con RANGO de fechas (de un día a otro, con o sin días de la semana) y con más TIPOS de descuento
// (−N €, precio especial «a N €», gratis), aplicados igual en la caja, en el precio que se acepta del público y en la web de pedidos.
// Cuentas a mano: caña 3,50 €: −1 € → 2,50 · «a 1,50» → 1,50 · «a 4» (más caro) → 3,50 · −10 % de 12,50 → 11,25 · gratis → 0.
// Agosto 2026: el 15 es sábado; el 17, lunes; el 19, miércoles.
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
}, 'PROMOT001');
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
  const dia = () => ({activo:true, franjas:[{desde:'00:00', hasta:'23:59'}]});
  DB.cartas = [{id:1, nombre:'BEBIDAS', area:'sala', activa:true, horario:Array.from({length:7}, dia), secciones:[{id:11, nombre:'Cañas', platos:[{id:111, nombre:'Caña', recipeId:null, precio:3.5, precioBase:3.18, ivaPct:10, disponible:true, modificadores:[]}]}]}];
  DB.activeCartaIds = [1]; DB.promos = []; saveDB(); currentFolder = 'sala'; navigate('promocion');
});
await esperar(600);

await caso('Precio con promo: −10 % de 12,50 = 11,25 · −2 € = 10,50 · «a 9» = 9 · «a 15» (más caro) = 12,50 · −20 € = 0 · gratis = 0', async () => {
  const r = await page.evaluate(() => [promoPrecioAplicado({discountPct:10}, 12.5), promoPrecioAplicado({descTipo:'fijo', descImporte:2}, 12.5), promoPrecioAplicado({descTipo:'precio', precioEspecial:9}, 12.5), promoPrecioAplicado({descTipo:'precio', precioEspecial:15}, 12.5), promoPrecioAplicado({descTipo:'fijo', descImporte:20}, 12.5), promoPrecioAplicado({discountPct:100}, 12.5)]);
  assert.deepEqual(r, [11.25, 10.5, 9, 12.5, 0, 0]);
});
await caso('Etiquetas: −10 % · −2,00 € · a 9,00 € · gratis', async () => {
  const r = await page.evaluate(() => [promoEtiquetaDescuento({discountPct:10}), promoEtiquetaDescuento({descTipo:'fijo', descImporte:2}), promoEtiquetaDescuento({descTipo:'precio', precioEspecial:9}), promoEtiquetaDescuento({discountPct:100})].map(x => x.replace(/\s/g, ' ')));
  assert.match(r[0], /−10%/); assert.match(r[1], /−2,00/); assert.match(r[2], /a 9,00/); assert.equal(r[3], 'gratis');
});
await caso('Rango del 15 al 19 de agosto: todos los días; con «lunes y miércoles»: solo el 17 y el 19 (el día de inicio, sábado 15, también obedece los días); nunca fuera del rango', async () => {
  const r = await page.evaluate(() => { const a = {fecha:'2026-08-15', recurrence:'range', hasta:'2026-08-19', dias:[]}, b = {...a, dias:[1, 3]};
    const f = (p, ds) => ds.map(d => promoOccursOn(p, '2026-08-' + d));
    return {a: f(a, ['14', '15', '16', '17', '18', '19', '20']), b: f(b, ['15', '16', '17', '18', '19', '20']), dias: fechasDeRango(a).length}; });
  assert.deepEqual(r.a, [false, true, true, true, true, true, false]); assert.deepEqual(r.b, [false, false, true, false, true, false]); assert.equal(r.dias, 5);
});
await caso('Desde el formulario: un rango sin último día NO se guarda; un descuento fijo sin importe NO se guarda; completos sí, con su rango y su tipo', async () => {
  const llenar = async campos => page.evaluate(async campos => {
    if(campos['promo-hasta'] === 'FIN') campos['promo-hasta'] = addDaysStr(todayStr(), 14);
    openPromoModal(null, addDaysStr(todayStr(), 10)); await new Promise(r => setTimeout(r, 300));
    const set = (id, v) => { const e = document.getElementById(id); if(e){ if(e.type === 'checkbox') e.checked = v; else e.value = v; e.dispatchEvent(new Event('change', {bubbles:true})); } };
    set('promo-titulo', 'Agosto de cañas'); set('promo-has-discount', true); togglePromoDiscountFields();
    document.getElementById('promo-dish').value = 'Caña';
    Object.entries(campos).forEach(([k, v]) => set(k, v));
    const n = DB.promos.length; await savePromo(null); await new Promise(r => setTimeout(r, 200));
    return {nuevas: DB.promos.length - n, toast: document.querySelector('.toast')?.innerText || ''};
  }, campos);
  let r = await llenar({'promo-rango': true, 'promo-desc-tipo': 'fijo', 'promo-desc-importe': '1'});
  assert.equal(r.nuevas, 0); assert.match(r.toast, /último día/i); await page.evaluate(() => closeModal());
  r = await llenar({'promo-rango': true, 'promo-hasta': 'FIN', 'promo-desc-tipo': 'fijo', 'promo-desc-importe': ''});
  assert.equal(r.nuevas, 0); assert.match(r.toast, /cuánto se descuenta/i); await page.evaluate(() => closeModal());
  r = await llenar({'promo-rango': true, 'promo-hasta': 'FIN', 'promo-desc-tipo': 'fijo', 'promo-desc-importe': '1'});
  assert.equal(r.nuevas, 1, 'toast: ' + r.toast);
  const p = await page.evaluate(() => DB.promos.at(-1));
  assert.deepEqual([p.recurrence, p.hasta === await page.evaluate(() => addDaysStr(todayStr(), 14)), p.descTipo, p.descImporte, p.discountPct, p.menuItemName, p.menuItemPlatoId], ['range', true, 'fijo', 1, null, 'Caña', 111], JSON.stringify(p));
});
await caso('Caja: una promo −1 € activa hoy deja la caña de 3,50 en 2,50 y guarda el precio original; «a 1,50» → 1,50; «a 4» (más caro) no sube el precio', async () => {
  const r = await page.evaluate(() => {
    const hoy = todayStr(); const out = {};
    const probar = (p) => { DB.promos = [{id:1, titulo:'t', fecha:hoy, recurrence:null, menuItemName:'Caña', menuItemPlatoId:111, maxUses:null, usedDates:{}, ...p}]; const l = {name:'Caña', platoId:111, price:3.5, qty:1}; applyActivePromoToLine(l, 'Caña'); return {precio: l.price, orig: l.originalPrice, txt: l.promoTxt || '', pct: l.promoPct}; };
    out.fijo = probar({descTipo:'fijo', descImporte:1}); out.precio = probar({descTipo:'precio', precioEspecial:1.5}); out.caro = probar({descTipo:'precio', precioEspecial:4}); out.pct = probar({discountPct:10});
    return out;
  });
  assert.deepEqual([r.fijo.precio, r.fijo.orig], [2.5, 3.5]); assert.match(r.fijo.txt, /−1,00/); assert.ok(Math.abs(r.fijo.pct - 28.6) < 0.1, JSON.stringify(r.fijo));
  assert.equal(r.precio.precio, 1.5); assert.equal(r.caro.precio, 3.5);
  assert.deepEqual([r.pct.precio, r.pct.pct, r.pct.txt], [3.15, 10, ''], 'el −10 % de siempre sigue igual: ' + JSON.stringify(r.pct));
});
await caso('Lo que se publica y lo que se acepta del público usa el mismo cálculo (el pedido con precio rebajado de más se corrige)', async () => {
  const r = await page.evaluate(() => {
    const hoy = todayStr();
    DB.promos = [{id:1, titulo:'t', fecha:hoy, recurrence:null, menuItemName:'Caña', menuItemPlatoId:111, descTipo:'fijo', descImporte:1, maxUses:null, usedDates:{}}];
    const sync = getActivePromosForSync();
    return {sync: sync.map(x => [x.descTipo, x.descImporte, x.discountPct]), publico: promoPublicaPrecio(111, 3.5), sinPromo: promoPublicaPrecio(999, 3.5)};
  });
  assert.deepEqual(r.sync, [['fijo', 1, 0]]); assert.equal(r.publico, 2.5); assert.equal(r.sinPromo, 3.5);
});
await caso('La web de pedidos calcula y rotula igual (−1 € → 2,50 y «−1,00 €»; «a 1,50»; gratis) en los tres idiomas', async () => {
  const web = await browser.newPage();
  await web.setRequestInterception(true);
  web.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
  await web.goto(`http://localhost:${PORT}/dist/reservagastrogoan.html`, {waitUntil:'domcontentloaded'});
  await esperar(1200);
  const r = await web.evaluate(() => ({p: [promoDiscountedPrice(3.5, {discountPct:10}), promoDiscountedPrice(3.5, {descTipo:'fijo', descImporte:1}), promoDiscountedPrice(3.5, {descTipo:'precio', precioEspecial:1.5}), promoDiscountedPrice(3.5, {descTipo:'precio', precioEspecial:4}), promoDiscountedPrice(3.5, {discountPct:100})],
    b: ['es', 'ca', 'en'].map(l => { setLang(l); return [promoBadgeTxt({discountPct:10}), promoBadgeTxt({descTipo:'fijo', descImporte:1}), promoBadgeTxt({descTipo:'precio', precioEspecial:1.5}), promoBadgeTxt({discountPct:100})].map(x => x.replace(/\s/g, ' ')); })}));
  assert.deepEqual(r.p, [3.15, 2.5, 1.5, 3.5, 0]);
  assert.deepEqual(r.b[0].slice(0, 1), ['-10%']); assert.match(r.b[0][1], /−1,00/); assert.match(r.b[0][2], /^a 1,50/); assert.equal(r.b[0][3], 'GRATIS');
  assert.match(r.b[2][2], /^at 1[.,]50/); assert.equal(r.b[2][3], 'FREE');
  await web.close();
});
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
