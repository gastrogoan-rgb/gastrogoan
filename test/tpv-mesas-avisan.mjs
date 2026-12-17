// T9 (17/12): la MESA AVISA SOLA en el plano (comida lista en el pase, plato agotado) y se apaga al entrar. (Semilla de tpv-comanda.mjs.) Antes: TPV rehecho (1/11): franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda siempre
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



const tile = id => `document.querySelector('.tp-mesa[data-mesa="${id}"]')`;
const estadoMesa = (page, id) => page.evaluate(id => { const t = document.querySelector('.tp-mesa[data-mesa="' + id + '"]'); return t ? {pend: t.classList.contains('tp-pend'), chips: [...t.querySelectorAll('.tp-av')].map(a => a.className.replace('tp-av ', '').trim())} : null; }, id);

await caso('Comida lista en el pase: la mesa 3 destaca con su icono; la 4 (sin nada) no; al ENTRAR en la mesa se apaga y no vuelve sola', async () => {
  const {page, errs} = await abrir(1280, 800);
  const a = await estadoMesa(page, 3), sin = await estadoMesa(page, 4);
  assert.ok(a.pend && a.chips.includes('is-pase pend'), JSON.stringify(a)); assert.deepEqual(sin, {pend: false, chips: []});
  await page.evaluate(async () => { openTableOrder(3); await new Promise(r => setTimeout(r, 300)); closeModal(); renderTPV(); await new Promise(r => setTimeout(r, 200)); });
  const b = await estadoMesa(page, 3);
  assert.equal(b.pend, false, JSON.stringify(b)); assert.deepEqual(b.chips, ['is-pase'], 'el icono sigue (hay comida lista) pero ya no avisa');
  await page.evaluate(async () => { renderTPV(); await new Promise(r => setTimeout(r, 150)); });
  assert.equal((await estadoMesa(page, 3)).pend, false, 'no se vuelve a encender sola');
  assert.deepEqual(errs, [], errs.join(' | '));
});
await caso('Otro plato listo después de entrar vuelve a encenderla; cuando cocina lo marca «recogido» desaparece el aviso', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    openTableOrder(3); await esp(300); closeModal();
    const o = DB.tpvOrders.find(x => x.id === 902);
    o.items.push({lineId: genId(), platoId: 777, name: 'Tarta', price: 5, qty: 1, tanda: 'Postres', estado: 'entregado', entregadoAt: new Date().toISOString(), marchada: 1, bebida: false, notas: ''});
    renderTPV(); await esp(200);
    const nuevo = document.querySelector('.tp-mesa[data-mesa="3"]').classList.contains('tp-pend');
    o.items.forEach(l => { l.recogidoAt = new Date().toISOString(); });
    renderTPV(); await esp(200);
    const t = document.querySelector('.tp-mesa[data-mesa="3"]');
    return {nuevo, tras: t.classList.contains('tp-pend'), chips: [...t.querySelectorAll('.tp-av')].length};
  });
  assert.deepEqual(r, {nuevo: true, tras: false, chips: 0}, JSON.stringify(r));
});
await caso('Un plato de la mesa que se agota enciende la mesa con el icono de agotado y el nombre en su título; entrar la apaga', async () => {
  const {page} = await abrir(1280, 800);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    const antes = document.querySelector('.tp-mesa[data-mesa="1"]').classList.contains('tp-pend');
    findCartaPlatoById(100).disponible = false; renderTPV(); await esp(200);
    const t = document.querySelector('.tp-mesa[data-mesa="1"]');
    const on = {pend: t.classList.contains('tp-pend'), titulo: t.querySelector('.tp-av.is-agotado')?.title || ''};
    openTableOrder(1); await esp(300); closeModal(); renderTPV(); await esp(200);
    const off = document.querySelector('.tp-mesa[data-mesa="1"]').classList.contains('tp-pend');
    return {antes, on, off};
  });
  assert.equal(r.antes, false); assert.ok(r.on.pend && /Croquetas/.test(r.on.titulo), JSON.stringify(r)); assert.equal(r.off, false);
});
await caso('Sin movimiento (reducir animaciones) el aviso sigue viéndose: borde y barra de color fijos, solo se quita el parpadeo', async () => {
  const {page} = await abrir(1280, 800);
  await page.emulateMediaFeatures([{name: 'prefers-reduced-motion', value: 'reduce'}]);
  const r = await page.evaluate(() => { const t = document.querySelector('.tp-mesa[data-mesa="3"]'); const cs = getComputedStyle(t); return {anim: cs.animationName, borde: cs.borderTopColor, sombra: cs.boxShadow}; });
  assert.equal(r.anim, 'none'); assert.notEqual(r.sombra, 'none'); assert.match(r.borde, /180, 67, 47/);
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
