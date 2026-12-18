// T9 (17/12): RUTAS SUGERIDAS de reparto (juntar domicilios por zona, hora prometida y tope de paradas) y asignar la ruta entera. (Semilla de tpv-comanda.mjs.) Antes: TPV rehecho (1/11): franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda siempre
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



const sembrar = page => page.evaluate(() => {
  const hoy = todayStr();
  window.esPedidoProgramadoLejano = () => false;   // las horas fijas (21:00…) no pueden depender de qué hora sea cuando corre la prueba
  const L = p => ({lineId: genId(), platoId: 101, recipeId: null, name: 'Hamburguesa', price: p, qty: 1, tanda: 'Principales', estado: null, marchada: 0, bebida: false, notas: ''});
  const D = (id, nombre, cp, hora, extra) => DB.tpvOrders.push({id, tableId: null, tipo: 'delivery', status: 'abierta', clienteNombre: nombre, clienteDireccion: 'Calle ' + nombre + ' 1', clienteCodigoPostal: cp, date: hoy, time: hora, items: [L(10)], tandas: ['Principales'], createdAt: new Date().toISOString(), ...extra});
  D(971, 'Ana', '08001', '21:00'); D(972, 'Beto', '08002', '21:10'); D(973, 'Cris', '08001', '21:20'); D(974, 'Dani', '08001', '22:00');
  D(975, 'Eva', '08915', '21:05'); D(976, 'Fran', '08001', '21:00', {entregaEstado: 'encamino'}); D(977, 'Gil', '08001', '21:05', {clienteDireccion: ''});
  DB.employees = [{id: 1, name: 'Ana R', area: 'sala', active: true}];
  DB.business.pedidos = {}; saveDB();
});
const rutas = page => page.evaluate(() => entRutasSugeridas().map(r => ({n: r.n, nombres: r.orders.map(o => o.clienteNombre), zona: r.zona, desde: r.desde, hasta: r.hasta, cobrar: r.cobrar})));

await caso('Junta por zona y hora: Ana (08001 21:00), Beto (08002 vecino, 21:10) y Cris (08001, 21:20) en una ruta; Dani (22:00, fuera de ventana), Eva (otra zona), el que ya salió y el que no tiene dirección, no', async () => {
  const {page, errs} = await abrir(1280, 800); await sembrar(page);
  const r = await rutas(page);
  assert.equal(r.length, 1, JSON.stringify(r));
  assert.deepEqual(r[0].nombres, ['Ana', 'Beto', 'Cris']); assert.equal(r[0].zona, '08001 · 08002'); assert.deepEqual([r[0].desde, r[0].hasta, r[0].cobrar], ['21:00', '21:20', 30]);
  assert.deepEqual(errs, [], errs.join(' | '));
});
await caso('Respeta el tope de paradas: con máximo 2, Ana y Beto van juntos y Cris se queda sola (no sale como ruta)', async () => {
  const {page} = await abrir(1280, 800); await sembrar(page);
  const r = await page.evaluate(() => { DB.business.pedidos.maxParadasPorRuta = 2; return entRutasSugeridas().map(x => x.orders.map(o => o.clienteNombre)); });
  assert.deepEqual(r, [['Ana', 'Beto']]);
});
await caso('El panel de Repartos enseña «Rutas sugeridas» con las paradas, la hora, a cobrar y «Abrir en Maps»', async () => {
  const {page} = await abrir(1280, 800); await sembrar(page);
  const r = await page.evaluate(async () => { openRepartosControlModal(); await new Promise(r => setTimeout(r, 300)); const c = document.querySelector('.ent-ruta'); return {hay: !!c, txt: c ? c.innerText.replace(/\s+/g, ' ') : '', maps: c ? c.querySelector('a[href*="maps"]').href : ''}; });
  assert.ok(r.hay); assert.match(r.txt, /Ruta 1 · 3 paradas/); assert.match(r.txt, /21:00.*21:20/); assert.match(r.txt, /Ana.*Beto.*Cris/); assert.match(r.txt, /a cobrar 30,00/);
  assert.match(r.maps, /maps\/dir/); assert.match(decodeURIComponent(r.maps), /Calle Ana 1 08001/);
});
await caso('«Asignar ruta» pone al repartidor en TODAS las paradas de una vez; sin elegir a nadie avisa; no toca lo que no es de la ruta', async () => {
  const {page} = await abrir(1280, 800); await sembrar(page);
  const r = await page.evaluate(async () => {
    openRepartosControlModal(); await new Promise(r => setTimeout(r, 300));
    entAsignarRuta(1); const aviso = document.querySelector('.toast')?.innerText || ''; const antes = DB.tpvOrders.filter(o => o.repartidorId).length;
    document.getElementById('ent-ruta-rep-1').value = 'emp:1'; entAsignarRuta(1); await new Promise(r => setTimeout(r, 300));
    return {aviso, antes, asignados: DB.tpvOrders.filter(o => o.repartidorId === 1).map(o => o.clienteNombre).sort(), dani: DB.tpvOrders.find(o => o.id === 974).repartidorId || null};
  });
  assert.match(r.aviso, /Elige a quién/); assert.equal(r.antes, 0); assert.deepEqual(r.asignados, ['Ana', 'Beto', 'Cris']); assert.equal(r.dani, null);
});
await caso('Un pedido ya asignado a OTRO repartidor no se junta en una ruta con los de un compañero', async () => {
  const {page} = await abrir(1280, 800); await sembrar(page);
  const r = await page.evaluate(() => { DB.tpvOrders.find(o => o.id === 971).repartidorId = 1; DB.tpvOrders.find(o => o.id === 972).repartidorId = 2; return entRutasSugeridas().map(x => x.orders.map(o => o.clienteNombre)); });
  assert.deepEqual(r, [['Ana', 'Cris']], JSON.stringify(r));
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
