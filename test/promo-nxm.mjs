// 18/12: PROMO «LLEVA N, PAGA M» (2×1, 3×2) en el TPV. (Semilla de tpv-doble-toque.mjs.) Antes: DOBLE TOQUE sobre un plato con ×2 o más lo reduce en uno. (Semilla copiada de tpv-comanda.mjs.) Antes: TPV rehecho (1/11): franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda siempre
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
await caso('2×1 en el TPV: con 1 unidad se paga entera; con 2, una; con 3, dos; con 4, dos (cuentas a mano con croquetas a 9,50 €)', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    DB.promos = [((() => ({id: 7001, fecha: todayStr(), titulo: '2×1 croquetas', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón ibérico', menuItemPlatoId: 100, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}))())]; saveDB();
    const o = DB.tpvOrders.find(x => x.id === 903); const out = [];
    for(let k = 1; k <= 4; k++){ confirmAddOrderItem(903, 10, 100); out.push(orderTotal(o)); }
    return {out, lineas: o.items.map(l => [l.qty, l.price, !!l.nxm])};
  });
  assert.deepEqual(r.out, [9.5, 9.5, 19, 19], JSON.stringify(r));
  assert.deepEqual(r.lineas, [[4, 9.5, true]], JSON.stringify(r));
  assert.deepEqual(errs, []); await page.close();
});

await caso('Al cobrar las unidades regaladas pasan a una línea de precio 0 y el total no cambia; al volver a la comanda se deshace', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    DB.promos = [((() => ({id: 7001, fecha: todayStr(), titulo: '2×1 croquetas', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón ibérico', menuItemPlatoId: 100, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}))())]; saveDB();
    const o = DB.tpvOrders.find(x => x.id === 903);
    for(let k = 0; k < 3; k++) confirmAddOrderItem(903, 10, 100);
    const antes = orderTotal(o);
    openPaymentModal(903); await new Promise(r => setTimeout(r, 300));
    const pagar = o.items.map(l => [l.qty, l.price, !!l.nxmGratis]);
    const sumaLineas = o.items.reduce((s, l) => s + l.price * l.qty, 0), totalPago = orderTotal(o);
    closeModal(); renderTableOrderModal(903); await new Promise(r => setTimeout(r, 300));
    const vuelta = o.items.map(l => [l.qty, l.price, !!l.nxmGratis]);
    // idempotente: materializar dos veces no regala de más
    tpvNxMMaterializar(o); tpvNxMMaterializar(o);
    const dos = o.items.map(l => [l.qty, l.price, !!l.nxmGratis]);
    return {antes, pagar, sumaLineas, totalPago, vuelta, dos};
  });
  assert.equal(r.antes, 19); assert.equal(r.sumaLineas, 19); assert.equal(r.totalPago, 19);
  assert.deepEqual(r.pagar, [[2, 9.5, false], [1, 0, true]], JSON.stringify(r));
  assert.deepEqual(r.vuelta, [[3, 9.5, false]], JSON.stringify(r));
  assert.deepEqual(r.dos, [[2, 9.5, false], [1, 0, true]], JSON.stringify(r));
  assert.deepEqual(errs, []); await page.close();
});

await caso('COBRO real con 2×1: 3 croquetas a 9,50 € en efectivo → la venta es de 19,00 €, con una línea de precio 0', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    DB.promos = [{id: 7001, fecha: todayStr(), titulo: '2×1 croquetas', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón ibérico', menuItemPlatoId: 100, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}]; saveDB();
    for(let k = 0; k < 3; k++) confirmAddOrderItem(903, 10, 100);
    const o = DB.tpvOrders.find(x => x.id === 903);
    o.items.forEach(l => { l.estado = 'entregado'; l.marchada = l.qty; });
    closeModal(); openPaymentModal(903); await esp(250);
    const set = (k, v) => { const e = document.getElementById(k); if(e){ e.value = v; e.dispatchEvent(new Event('input', {bubbles:true})); e.dispatchEvent(new Event('change', {bubbles:true})); } };
    set('payment-method', 'Efectivo'); set('payment-cash', '30');
    finalizeCharge(903); await esp(400);
    const sale = DB.sales.find(x => x.id === 903);
    return sale ? {total: sale.total, lineas: (sale.items || []).map(l => [l.qty, l.price]), suma: (sale.items || []).reduce((s, l) => s + l.price * l.qty, 0)} : null;
  });
  assert.ok(r, 'no se creó la venta');
  assert.equal(r.total, 19); assert.equal(r.suma, 19);
  assert.deepEqual(r.lineas, [[2, 9.5], [1, 0]], JSON.stringify(r));
  assert.deepEqual(errs, []); await page.close();
});

await caso('Una cuenta SIN promoción 2×1 no cambia: mismo total y mismas líneas (la mesa 1 trae 2 croquetas a 9,50 €)', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(() => {
    DB.promos = [];
    const o = DB.tpvOrders.find(x => x.id === 900);
    const antes = o.items.map(l => [l.qty, l.price]), total = orderTotal(o);
    tpvNxMMaterializar(o); tpvNxMDesmaterializar(o);
    return {total, antes, despues: o.items.map(l => [l.qty, l.price]), ahorro: tpvNxMAhorro(o)};
  });
  assert.equal(r.total, 19); assert.equal(r.ahorro, 0); assert.deepEqual(r.antes, r.despues);
  await page.close();
});

await caso('3×2 con dos precios (la unidad más barata es la regalada) y la web pública SÍ recibe la promo con sus datos (nxmN/nxmM)', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(() => {
    const o = {id: 9999, items: [
      {lineId: 'a', platoId: 5, name: 'X', price: 10, qty: 1, nxm: {id: 1, n: 3, m: 2}},
      {lineId: 'b', platoId: 5, name: 'X', price: 12, qty: 2, nxm: {id: 1, n: 3, m: 2}}]};
    const ahorro = tpvNxMAhorro(o);
    DB.promos = [((() => ({id: 7001, fecha: todayStr(), titulo: '2×1 croquetas', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón ibérico', menuItemPlatoId: 100, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}))()), Object.assign(((() => ({id: 7001, fecha: todayStr(), titulo: '2×1 croquetas', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón ibérico', menuItemPlatoId: 100, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}))()), {id: 7002, descTipo: 'pct', discountPct: 10, nxmN: null, nxmM: null})];
    return {ahorro, publicas: getActivePromosForSync().map(p => p.descTipo)};
  });
  assert.equal(r.ahorro, 10); assert.deepEqual(r.publicas, ['nxm', 'pct'], JSON.stringify(r));
  await page.close();
});

await caso('La ventana de promociones ofrece «Lleva N, paga M» con sus dos campos y avisa si N no supera a M', async () => {
  const {page, errs} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    editUnlocked = true; currentFolder = 'sala'; navigate('promocion'); await new Promise(r => setTimeout(r, 400));
    openPromoModal(null, todayStr()); await new Promise(r => setTimeout(r, 400));
    const sel = document.getElementById('promo-desc-tipo'); sel.value = 'nxm'; promoTipoCambia();
    const campos = !document.getElementById('promo-f-nxm').hidden && !!document.getElementById('promo-nxm-n') && !!document.getElementById('promo-nxm-m');
    document.getElementById('promo-nxm-n').value = '2'; document.getElementById('promo-nxm-m').value = '2';
    const malo = promoTieneDescuento(Object.assign({}, promoLeerDescuento(), {menuItemName: 'x'}));
    document.getElementById('promo-nxm-m').value = '1';
    const bueno = promoTieneDescuento(Object.assign({}, promoLeerDescuento(), {menuItemName: 'x'}));
    return {campos, malo, bueno, etiqueta: promoEtiquetaDescuento({descTipo: 'nxm', nxmN: 3, nxmM: 2})};
  });
  assert.ok(r.campos && !r.malo && r.bueno && r.etiqueta === '3×2', JSON.stringify(r));
  assert.deepEqual(errs, []); await page.close();
});

console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
