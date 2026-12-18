// 18/12: COMBOS («hamburguesa + caña por 12 €») en el TPV, la web y la app. (Semilla de promo-nxm.mjs.) Antes: PROMO «LLEVA N, PAGA M» (2×1, 3×2) en el TPV. (Semilla de tpv-doble-toque.mjs.) Antes: DOBLE TOQUE sobre un plato con ×2 o más lo reduce en uno. (Semilla copiada de tpv-comanda.mjs.) Antes: TPV rehecho (1/11): franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda siempre
// a la vista, notas rápidas, para llevar con el mismo lenguaje y AIRE por los cuatro lados en las ventanas.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;

const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(nombre, fn){
  try{ await fn(); console.log('✅ ' + nombre); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ⤷ ' + e.message); }
}
async function abrir(w, h){
  const page = await browser.newPage();
  await page.setViewport({width:w, height:h, isMobile:w < 500, hasTouch:w < 1000});
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  page.on('dialog', d => d.dismiss().catch(() => {}));
  page.setDefaultTimeout(20000);
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
  await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
  await page.evaluate(() => {
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'TPVTEST01', tenantId: ggBizTenantId('TPVTEST01')}));
    localStorage.setItem('gastrogoan_owner_login', '1');
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
    localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await new Promise(r => setTimeout(r, 2000));
  await page.evaluate(() => {
    ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
    Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
    DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
    DB.tables.length = 0; DB.tpvOrders.length = 0; DB.cartas.length = 0; DB.sales.length = 0;
    const zonas = ['Salón','Salón','Salón','Salón','Salón','Salón','Terraza','Terraza','Terraza','Terraza','Barra','Barra'];
    zonas.forEach((zona, i) => DB.tables.push({id:i+1, name:`Mesa ${i+1}`, zona, plazas:4}));
    let pid = 100, sid = 10;
    const pl = (n, p) => ({id:pid++, nombre:n, precio:p, disponible:true, alergenos:''});
    DB.cartas.push({id:1, nombre:'Carta del día', secciones:[
      {id:sid++, nombre:'Entrantes', icono:'ic:none', platos:[pl('Croquetas de jamón ibérico', 9.5), pl('Patatas bravas', 6.5)]},
      {id:sid++, nombre:'Principales', icono:'ic:none', platos:[pl('Solomillo al Pedro Ximénez', 22), pl('Hamburguesa de ternera', 14)]},
    ]}, {id:2, nombre:'Bebidas', tipo:'bebida', secciones:[{id:sid++, nombre:'Cervezas y vinos', icono:'ic:none', platos:[pl('Caña de cerveza', 2.5)]}]});
    DB.activeCartaIds = [1, 2];
    const now = Date.now();
    const L = (n, p, q, tanda, estado, marchada, bebida) => ({lineId:genId(), platoId:pid++, recipeId:null, name:n, price:p, qty:q, tanda, estado, marchada, bebida:!!bebida, notas:''});
    const ord = (id, t, mins, items, pax) => DB.tpvOrders.push({id, tableId:t, tipo:'mesa', status:'abierta', pax, items, tandas:[...new Set(items.map(i => i.tanda))], createdAt:new Date(now - mins*60000).toISOString()});
    ord(900, 1, 12, [Object.assign(L('Croquetas de jamón ibérico', 9.5, 2, 'Entrantes', null, 0), {platoId:100})], 2);
    ord(901, 2, 34, [L('Solomillo al Pedro Ximénez', 22, 2, 'Principales', 'cocina', 2)], 3);
    ord(902, 3, 71, [L('Hamburguesa de ternera', 14, 2, 'Principales', 'entregado', 2)], 2);
    ord(903, 4, 5, [], 4);
    ord(905, 11, 95, [L('Caña de cerveza', 2.5, 4, 'Bebidas', 'entregado', 4, true)], 2);
    DB.tpvOrders.push({id:950, tableId:null, tipo:'takeaway', status:'abierta', clienteNombre:'Marta Ruiz', items:[L('Hamburguesa de ternera', 14, 1, 'Principales', null, 0)], tandas:['Principales'], createdAt:new Date(now - 4*60000).toISOString(), date:todayStr(), pagado:true});
    DB.tpvOrders.push({id:953, tableId:null, tipo:'takeaway', status:'pendiente-online', clienteNombre:'Lucía Gómez', items:[L('Patatas bravas', 6.5, 2, 'Entrantes', null, 0)], tandas:['Entrantes'], createdAt:new Date(now - 1*60000).toISOString(), date:todayStr(), origenOnline:true, clientRef:'ABCD1234EFGH'});
    saveDB();
    currentFolder = 'sala'; navigate('tpv');
  });
  await new Promise(r => setTimeout(r, 700));
  return {page, errs};
}
await caso('Cálculo puro (cuentas a mano): burger 14 + caña 2,50 = 16,50 → combo 12 → ahorro 4,50 y el reparto suma EXACTAMENTE 12; dos conjuntos = 24; si no abarata no se aplica', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(() => {
    const c = {id: 7200, fecha: todayStr(), titulo: 'Combo burger', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Combo: Hamburguesa de ternera + Caña de cerveza', menuItemPlatoId: null, discountPct: null, descTipo: 'combo', comboPlatos: [{id: '103', nombre: 'Hamburguesa de ternera'}, {id: '104', nombre: 'Caña de cerveza'}], comboPrecio: 12, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'};
    const uno = comboCalcular([{ref: 'a', id: '103', price: 14, qty: 1}, {ref: 'b', id: '104', price: 2.5, qty: 1}], [c]);
    const dos = comboCalcular([{ref: 'a', id: '103', price: 14, qty: 2}, {ref: 'b', id: '104', price: 2.5, qty: 2}], [c]);
    const medio = comboCalcular([{ref: 'a', id: '103', price: 14, qty: 3}, {ref: 'b', id: '104', price: 2.5, qty: 1}], [c]);
    const caro = comboCalcular([{ref: 'a', id: '103', price: 14, qty: 1}, {ref: 'b', id: '104', price: 2.5, qty: 1}], [Object.assign({}, c, {comboPrecio: 16.5})]);
    return {uno: [uno.ahorro, uno.sets[0].partes.map(p => p.nuevo), +uno.sets[0].partes.reduce((a, p) => a + p.nuevo, 0).toFixed(2)], dos: [dos.ahorro, dos.sets.length], medio: [medio.ahorro, medio.sets.length], caro: caro.sets.length};
  });
  assert.deepEqual(r.uno[0], 4.5); assert.equal(r.uno[2], 12); assert.deepEqual(r.dos, [9, 2]); assert.deepEqual(r.medio, [4.5, 1]); assert.equal(r.caro, 0, JSON.stringify(r));
  await page.close();
});

await caso('TPV: hamburguesa + caña = 12,00 (no 16,50); solo la hamburguesa, 14,00; al cobrar las dos unidades pasan a líneas con el precio repartido y el total no cambia; al volver se deshace', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    DB.promos = [{id: 7200, fecha: todayStr(), titulo: 'Combo burger', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Combo: Hamburguesa de ternera + Caña de cerveza', menuItemPlatoId: null, discountPct: null, descTipo: 'combo', comboPlatos: [{id: '103', nombre: 'Hamburguesa de ternera'}, {id: '104', nombre: 'Caña de cerveza'}], comboPrecio: 12, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}]; saveDB();
    const o = DB.tpvOrders.find(x => x.id === 903);
    confirmAddOrderItem(903, 11, 103); const solo = orderTotal(o);
    confirmAddOrderItem(903, 12, 104); const par = orderTotal(o);
    openPaymentModal(903); await new Promise(r => setTimeout(r, 300));
    const lineas = o.items.map(l => [l.qty, l.price, !!l.comboId]), suma = +o.items.reduce((s, l) => s + l.price * l.qty, 0).toFixed(2), totalPago = orderTotal(o);
    closeModal(); renderTableOrderModal(903); await new Promise(r => setTimeout(r, 300));
    return {solo, par, lineas, suma, totalPago, vuelta: o.items.map(l => [l.qty, l.price, !!l.comboId])};
  });
  assert.equal(r.solo, 14); assert.equal(r.par, 12); assert.equal(r.suma, 12); assert.equal(r.totalPago, 12);
  assert.ok(r.lineas.length === 2 && r.lineas.every(l => l[2] && l[0] === 1), JSON.stringify(r));
  assert.deepEqual(r.vuelta, [[1, 14, false], [1, 2.5, false]], JSON.stringify(r));
  assert.deepEqual(errs, []); await page.close();
});

await caso('COBRO real con combo: la venta es de 12,00 y sus líneas suman 12,00', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    DB.promos = [{id: 7200, fecha: todayStr(), titulo: 'Combo burger', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Combo: Hamburguesa de ternera + Caña de cerveza', menuItemPlatoId: null, discountPct: null, descTipo: 'combo', comboPlatos: [{id: '103', nombre: 'Hamburguesa de ternera'}, {id: '104', nombre: 'Caña de cerveza'}], comboPrecio: 12, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}]; saveDB();
    confirmAddOrderItem(903, 11, 103); confirmAddOrderItem(903, 12, 104);
    const o = DB.tpvOrders.find(x => x.id === 903); o.items.forEach(l => { l.estado = 'entregado'; l.marchada = l.qty; });
    closeModal(); openPaymentModal(903); await esp(250);
    const set = (k, v) => { const e = document.getElementById(k); if(e){ e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); } };
    set('payment-method', 'Efectivo'); set('payment-cash', '20');
    finalizeCharge(903); await esp(400);
    const sale = DB.sales.find(x => x.id === 903);
    return sale ? {total: sale.total, suma: +(sale.items || []).reduce((s, l) => s + l.price * l.qty, 0).toFixed(2), n: (sale.items || []).length} : null;
  });
  assert.ok(r, 'no se creó la venta'); assert.equal(r.total, 12); assert.equal(r.suma, 12); assert.equal(r.n, 2);
  assert.deepEqual(errs, []); await page.close();
});

await caso('Revisión independiente: lo YA pagado online no se toca con combos (el cliente pagó 13 €), ni los pedidos que llegan resueltos de la web', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(() => {
    DB.promos = [{id: 7200, fecha: todayStr(), titulo: 'Combo burger', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Combo: Hamburguesa de ternera + Caña de cerveza', menuItemPlatoId: null, discountPct: null, descTipo: 'combo', comboPlatos: [{id: '103', nombre: 'Hamburguesa de ternera'}, {id: '104', nombre: 'Caña de cerveza'}], comboPrecio: 12, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
    const L = (id, n, p, extra) => Object.assign({lineId: genId(), platoId: id, recipeId: null, name: n, price: p, qty: 1, tanda: 'Principales', estado: null, marchada: 0, bebida: false, notas: '', vale: 1}, extra || {});
    const normal = {id: 8801, tableId: 4, tipo: 'mesa', status: 'abierta', items: [L(103, 'Hamburguesa de ternera', 14), L(104, 'Caña de cerveza', 2.5)], tandas: ['Principales'], createdAt: new Date().toISOString()};
    const pagado = {id: 8802, tableId: 5, tipo: 'mesa', status: 'abierta', items: [L(103, 'Hamburguesa de ternera', 14, {pagadoOnline: true}), L(104, 'Caña de cerveza', 2.5, {pagadoOnline: true})], tandas: ['Principales'], createdAt: new Date().toISOString()};
    const web = {id: 8803, tableId: null, tipo: 'takeaway', origenOnline: true, status: 'pendiente-online', items: [L(103, 'Hamburguesa de ternera', 14), L(104, 'Caña de cerveza', 2.5)], tandas: [], createdAt: new Date().toISOString()};
    return {normal: orderTotal(normal), pagado: orderTotal(pagado), web: orderTotal(web)};
  });
  assert.equal(r.normal, 12); assert.equal(r.pagado, 16.5, JSON.stringify(r)); assert.equal(r.web, 16.5, JSON.stringify(r));
  await page.close();
});

await caso('Revisión independiente: al abrir el cobro y volver, dos líneas con NOTAS distintas no se funden (con 2×1 de la hamburguesa a 14 €: «sin cebolla» y «poco hecha»)', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    DB.promos = [{id: 7300, fecha: todayStr(), titulo: '2×1', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Hamburguesa de ternera', menuItemPlatoId: 103, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
    const o = DB.tpvOrders.find(x => x.id === 903);
    const mk = nota => ({lineId: genId(), platoId: 103, recipeId: null, name: 'Hamburguesa de ternera', price: 14, qty: 1, tanda: 'Principales', notas: nota, vale: 1, nxm: {id: 7300, n: 2, m: 1}, originalPrice: 14});
    o.items = [mk('sin cebolla'), mk('poco hecha')];
    const antes = orderTotal(o), foto = () => o.items.map(l => [l.qty, l.price, l.notas, !!l.nxmGratis]);
    openPaymentModal(903); await new Promise(r => setTimeout(r, 250));
    const cobro = foto(), totalCobro = orderTotal(o);
    closeModal(); renderTableOrderModal(903); await new Promise(r => setTimeout(r, 250));
    return {antes, cobro, totalCobro, vuelta: foto()};
  });
  assert.equal(r.antes, 14); assert.equal(r.totalCobro, 14, JSON.stringify(r));
  assert.deepEqual(r.vuelta, [[1, 14, 'sin cebolla', false], [1, 14, 'poco hecha', false]], JSON.stringify(r));
  assert.deepEqual(errs, []); await page.close();
});

await caso('Revisión independiente: un plato con varias promociones, la primera fuera de franja → web y app eligen la MISMA (la que vale ahora)', async () => {
  const web = await page0web();
  assert.ok(web.ok, JSON.stringify(web));
});

await caso('Sin combo, o con la promoción fuera de día, nada cambia (burger + caña = 16,50)', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(() => {
    DB.promos = [];
    const o = DB.tpvOrders.find(x => x.id === 903);
    confirmAddOrderItem(903, 11, 103); confirmAddOrderItem(903, 12, 104);
    const sin = orderTotal(o);
    DB.promos = [Object.assign({id: 7200, fecha: todayStr(), titulo: 'Combo burger', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Combo: Hamburguesa de ternera + Caña de cerveza', menuItemPlatoId: null, discountPct: null, descTipo: 'combo', comboPlatos: [{id: '103', nombre: 'Hamburguesa de ternera'}, {id: '104', nombre: 'Caña de cerveza'}], comboPrecio: 12, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}, {fecha: '2020-01-01'})];
    return {sin, fueraDeDia: orderTotal(o), publicas: getActivePromosForSync().length};
  });
  assert.equal(r.sin, 16.5); assert.equal(r.fueraDeDia, 16.5); assert.equal(r.publicas, 0);
  await page.close();
});

await caso('La web recibe el combo; la app, al llegar un pedido de la web, lo parte en líneas de 1 unidad con el precio repartido (total 12,00)', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(() => {
    DB.promos = [{id: 7200, fecha: todayStr(), titulo: 'Combo burger', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Combo: Hamburguesa de ternera + Caña de cerveza', menuItemPlatoId: null, discountPct: null, descTipo: 'combo', comboPlatos: [{id: '103', nombre: 'Hamburguesa de ternera'}, {id: '104', nombre: 'Caña de cerveza'}], comboPrecio: 12, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
    const rev = revisarPreciosPedidoPublico([{platoId: 103, recipeId: 103, name: 'Hamburguesa de ternera', price: 14, qty: 1}, {platoId: 104, recipeId: 104, name: 'Caña de cerveza', price: 2.5, qty: 1}], 'takeaway');
    return {lineas: rev.lineas.map(x => [x.qty, x.price]), total: +rev.lineas.reduce((s, x) => s + x.price * x.qty, 0).toFixed(2), publica: getActivePromosForSync().map(p => [p.descTipo, p.comboPrecio, (p.comboPlatos || []).length])};
  });
  assert.equal(r.total, 12, JSON.stringify(r)); assert.equal(r.lineas.length, 2); assert.deepEqual(r.publica, [['combo', 12, 2]]);
  await page.close();
});

await caso('La ventana de promociones ofrece «Combo», con lista de platos con buscador, precio y vista previa; avisa si faltan platos', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    editUnlocked = true; currentFolder = 'sala'; navigate('promocion'); await new Promise(r => setTimeout(r, 400));
    openPromoModal(null, todayStr()); await new Promise(r => setTimeout(r, 400));
    document.getElementById('promo-has-discount').checked = true; togglePromoDiscountFields();
    document.getElementById('promo-desc-tipo').value = 'combo'; promoTipoCambia();
    const visible = !document.getElementById('promo-f-combo').hidden && document.getElementById('promo-dish').closest('.field').hidden;
    const chks = document.querySelectorAll('.promo-combo-chk').length;
    document.getElementById('promo-combo-buscar').value = 'caña'; promoComboFiltrar();
    const filtrado = [...document.querySelectorAll('.promo-combo-f')].filter(l => l.style.display !== 'none').length;
    document.getElementById('promo-combo-buscar').value = ''; promoComboFiltrar();
    const marcar = id => { const c = [...document.querySelectorAll('.promo-combo-chk')].find(x => x.value === String(id)); c.checked = true; };
    marcar(103); const uno = promoTieneDescuento(Object.assign(promoLeerDescuento(), {}));
    marcar(104); document.getElementById('promo-combo-precio').value = '12'; promoPrecioPrev();
    const dos = promoTieneDescuento(promoLeerDescuento()), prev = document.getElementById('promo-precio-prev').innerText;
    return {visible, chks, filtrado, uno, dos, prev, etiqueta: promoEtiquetaDescuento({descTipo: 'combo', comboPrecio: 12})};
  });
  assert.ok(r.visible && r.chks >= 5 && r.filtrado === 1, JSON.stringify(r)); assert.equal(r.uno, false); assert.equal(r.dos, true);
  assert.match(r.prev, /16,50/); assert.match(r.etiqueta, /Combo/);
  assert.deepEqual(errs, []); await page.close();
});

async function page0web(){
  const {semilla} = await import('./_semilla-publica.mjs');
  const w = await browser.newPage(); await w.setViewport({width: 390, height: 800});
  await w.setRequestInterception(true);
  w.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
  await w.goto(`http://localhost:${PORT}/dist/reservagastrogoan.html`, {waitUntil:'domcontentloaded'}); await new Promise(r => setTimeout(r, 500));
  const r = await w.evaluate(sd => {
    const ahora = new Date(), m = ahora.getHours() * 60 + ahora.getMinutes(), hh = x => String(Math.floor(((x % 1440) + 1440) % 1440 / 60)).padStart(2, '0') + ':' + String(((x % 1440) + 1440) % 1440 % 60).padStart(2, '0');
    sd.promos = [
      {menuItemPlatoId: 11, discountPct: 20, descTipo: 'pct', horaInicio: hh(m + 120), horaFin: hh(m + 180)},      // la primera: fuera de franja
      {menuItemPlatoId: 11, discountPct: 0, descTipo: 'nxm', nxmN: 2, nxmM: 1, horaInicio: null, horaFin: null}];   // la segunda: vale ahora
    window.DB = DB = sd; businessInfoLoadedOnce = true; currentTab = 'takeaway'; cart.length = 0;
    changeCartQty(11, 1, 1, 'Croquetas de jamón', 9.5); changeCartQty(11, 1, 1, 'Croquetas de jamón', 9.5);
    const pr = getActivePromoForPlatoPublic(11);
    return {ok: !!pr && pr.descTipo === 'nxm' && cartSubtotal() === 9.5, tipo: pr && pr.descTipo, subtotal: cartSubtotal()};
  }, semilla());
  await w.close(); return r;
}

console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
