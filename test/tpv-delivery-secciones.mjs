// T9 (17/12): pedido a domicilio — sin camarero, y en este orden: Pedido → Empaquetado → Reparto (pestañas propias), con «Pedido» sin estirarse, y la etiqueta de bolsa por la TIQUETERA. (Semilla de tpv-comanda.mjs.) Antes: TPV rehecho (1/11): franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda siempre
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



const sembrarDomicilio = page => page.evaluate(() => {
  const L = (n, p, q) => ({lineId: genId(), platoId: 101, recipeId: null, name: n, price: p, qty: q, tanda: 'Principales', estado: null, marchada: 0, bebida: false, notas: ''});
  DB.tpvOrders.push({id: 960, tableId: null, tipo: 'delivery', status: 'abierta', clienteNombre: 'Pedro Gil', direccion: 'Calle Mayor 1', items: [L('Hamburguesa de ternera', 14, 2), L('Patatas bravas', 6.5, 1)], tandas: ['Principales'], createdAt: new Date().toISOString(), time: '21:00'});
  DB.tpvOrders.push({id: 961, tableId: null, tipo: 'delivery', plataformaId: 'glovo', status: 'abierta', clienteNombre: 'Glovo 7', items: [L('Patatas bravas', 6.5, 1)], tandas: ['Principales'], createdAt: new Date().toISOString()});
  DB.employees = [{id: 1, name: 'Ana', area: 'sala', active: true}];
  saveDB(); renderTPV();
});
const pestanas = page => page.evaluate(() => [...document.querySelectorAll('.tp-or-pest .tp-or-pestana')].map(b => b.innerText.replace(/\s+/g, ' ').trim()));

await caso('Un domicilio NO ofrece asignar camarero (en una mesa sin camarero sí)', async () => {
  const {page, errs} = await abrir(1280, 800); await sembrarDomicilio(page);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    openTableOrder(null, 960); await esp(350);
    const dom = !!document.querySelector('.tp-or-acciones-cab [onclick*="openSetCamareroModal"]'); closeModal();
    openTableOrder(4); await esp(350);   // mesa 4 vacía, sin camarero
    const mesa = !!document.querySelector('.tp-or-acciones-cab [onclick*="openSetCamareroModal"]'); closeModal();
    return {dom, mesa};
  });
  assert.equal(r.dom, false); assert.equal(r.mesa, true, 'en una mesa sin camarero el botón sigue');
  assert.deepEqual(errs, [], errs.join(' | '));
});
await caso('Las pestañas del domicilio van en orden Pedido → Empaquetado → Reparto, «Pedido» no se estira y cada una abre su sección', async () => {
  const {page} = await abrir(1280, 800); await sembrarDomicilio(page);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    openTableOrder(null, 960); await esp(350);
    const tabs = [...document.querySelectorAll('.tp-or-pest .tp-or-pestana')].map(b => b.innerText.replace(/\s+/g, ' ').trim());
    const pedido = [...document.querySelectorAll('.tp-or-pest .tp-or-pestana')].find(b => /pedido/i.test(b.innerText)); const anchoPedido = Math.round(pedido.getBoundingClientRect().width);
    const ver = async p => { setTpvOrderMobilePane(p, 960); await esp(250); return {activa: document.querySelector('.tpv-pane-active')?.className.replace(/\s+/g, ' ') || '', empaq: !!document.querySelector('.tpv-pane-active .ent-empaq'), reparto: !!document.querySelector('.tpv-pane-active [id*="reparto"], .tpv-pane-active .reparto-card, .tpv-pane-active .tp-reparto') || /repartidor|reparto/i.test(document.querySelector('.tpv-pane-active')?.innerText || '')}; };
    const e = await ver('empaque'), rp = await ver('reparto');
    return {tabs, anchoPedido, e, rp};
  });
  assert.equal(r.tabs.length, 4, JSON.stringify(r.tabs)); assert.match(r.tabs[1], /pedido/i); assert.match(r.tabs[2], /empaquetado\s*0\/\d/i, JSON.stringify(r.tabs)); assert.match(r.tabs[3], /reparto/i);
  assert.ok(r.anchoPedido < 260, 'Pedido no se estira: ' + r.anchoPedido);
  assert.ok(r.e.empaq && /empaquecol/.test(r.e.activa), JSON.stringify(r.e)); assert.ok(/repartocol/.test(r.rp.activa) && !/empaquecol/.test(r.rp.activa) && !r.rp.empaq, JSON.stringify(r.rp));
});
await caso('Un pedido de plataforma (Glovo) no es reparto propio: tiene Empaquetado pero no Reparto', async () => {
  const {page} = await abrir(1280, 800); await sembrarDomicilio(page);
  const t = await page.evaluate(async () => { openTableOrder(null, 961); await new Promise(r => setTimeout(r, 350)); return [...document.querySelectorAll('.tp-or-pest .tp-or-pestana')].map(b => b.innerText.replace(/\s+/g, ' ').trim()); });
  assert.ok(!t.some(x => /^reparto/i.test(x)), JSON.stringify(t));
});
await caso('Etiquetas de bolsa: con el negocio en «imprimir» salen por la TIQUETERA (una por bolsa, con nombre, canal y Nº); en pantalla, por el navegador', async () => {
  const {page} = await abrir(1280, 800); await sembrarDomicilio(page);
  const r = await page.evaluate(async () => {
    const tiq = [], nav = [];
    window.ensureComandaPrinters = () => [{id:1, nombre:'Tiquetera cocina', activo:true, contenido:'comida', anchoTicket:80}, {id:2, nombre:'Barra', activo:true, contenido:'bebida', anchoTicket:80}];
    window.printComandaTicket = (...a) => { tiq.push(a); };
    window.printViaBrowser = (...a) => { nav.push(a); };
    const o = DB.tpvOrders.find(x => x.id === 960); o.empaq = {c: {}, bolsas: 2};
    DB.business.comandas = {modo: 'impresion'}; entImprimirEtiquetas(960);
    const a = {tiq: tiq.length, nav: nav.length, titulos: tiq.map(c => c[1]), lineas: tiq[0][2].map(l => l.name), impresora: tiq.map(c => c[0])};
    DB.business.comandas = {modo: 'pantalla'}; entImprimirEtiquetas(960);
    return {a, navDespues: nav.length};
  });
  assert.equal(r.a.tiq, 2); assert.equal(r.a.nav, 0); assert.deepEqual(r.a.impresora, ['Tiquetera cocina', 'Tiquetera cocina']);
  assert.match(r.a.titulos[0], /BOLSA 1 \/ 2/); assert.match(r.a.titulos[1], /BOLSA 2 \/ 2/);
  assert.equal(r.a.lineas[0], 'Pedro Gil'); assert.ok(r.a.lineas.some(x => /Domicilio · 21:00/.test(x)) && r.a.lineas.some(x => /^Nº /.test(x)), JSON.stringify(r.a.lineas));
  assert.equal(r.navDespues, 1, 'en pantalla sigue saliendo por el navegador');
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
