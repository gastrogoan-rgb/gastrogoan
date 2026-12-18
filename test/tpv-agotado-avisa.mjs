// T9 (17/12): marcar AGOTADO avisa a todos: chat general (urgente), franja «Agotado ahora» en TPV y cocina, y vale impreso si el negocio imprime. (Semilla de tpv-comanda.mjs.) Antes: TPV rehecho (1/11): franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda siempre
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



const caso1 = async (nombre, fn) => caso(nombre, async () => { const {page, errs} = await abrir(1280, 800); await fn(page); assert.deepEqual(errs, [], errs.join(' | ')); });

await caso1('Agotar un plato: avisa en el chat general (urgente, en los tres idiomas) y devolverlo avisa sin urgencia', async page => {
  const r = await page.evaluate(() => {
    const n0 = DB.chatMessages.length;
    quickToggleDishAvailability(1, 10, 100);
    const m1 = DB.chatMessages.at(-1);
    const out = {nuevos: DB.chatMessages.length - n0, canal: m1.channel, urgente: !!m1.urgent, sys: m1.sys, disp: DB.cartas[0].secciones[0].platos[0].disponible};
    out.txt = ['es', 'ca', 'en'].map(l => { localStorage.setItem('gastrogoan_lang', l); return chatTextoDe(m1); });
    localStorage.setItem('gastrogoan_lang', 'es');
    quickToggleDishAvailability(1, 10, 100);
    const m2 = DB.chatMessages.at(-1);
    out.vuelve = {urgente: !!m2.urgent, agotado: m2.sys.agotado, txt: chatTextoDe(m2)};
    return out;
  });
  assert.deepEqual([r.nuevos, r.canal, r.urgente, r.sys.agotado, r.disp], [1, 'general', true, true, false], JSON.stringify(r));
  assert.match(r.txt[0], /Agotado: Croquetas de jamón ibérico/); assert.match(r.txt[1], /Esgotat/); assert.match(r.txt[2], /Sold out/);
  assert.deepEqual([r.vuelve.urgente, r.vuelve.agotado], [false, false]); assert.match(r.vuelve.txt, /Vuelve a haber/);
});
await caso1('La franja «Agotado ahora» sale en el TPV y en la pantalla de cocina con el nombre, y desaparece al devolverlo', async page => {
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    const franja = () => document.querySelector('.view.active .gg-agotados')?.innerText.replace(/\s+/g, ' ') || '';
    const antes = franja();
    quickToggleDishAvailability(1, 10, 100); await esp(250);   // sin repintar a mano: se refresca solo
    const tpv = franja(); closeModal();
    currentFolder = 'cocina'; navigate('comandascocina'); await esp(500);
    const cocina = franja();
    quickToggleDishAvailability(1, 10, 100); await esp(300);   // devolverlo: la franja se va sin repintar a mano
    const ag = agotadosAhora().length; const disp = DB.cartas[0].secciones[0].platos[0].disponible;
    return {antes, tpv, cocina, despues: franja(), ag, disp};
  });
  assert.equal(r.antes, ''); assert.match(r.tpv, /agotado ahora.*Croquetas/i); assert.match(r.cocina, /agotado ahora.*Croquetas/i); assert.equal(r.despues, '', JSON.stringify(r));
});
await caso1('Un plato de menú y un menú entero también avisan y salen en la franja', async page => {
  const r = await page.evaluate(() => {
    DB.menus = [{id:7, nombre:'Menú del día', area:'cocina', precio:15, disponible:true, grupos:[{id:71, nombre:'Primeros', opciones:[{id:711, nombre:'Sopa', disponible:true}]}]}]; DB.activeMenuIds = [7];
    const n0 = DB.chatMessages.length;
    quickToggleMenuOptionAvailability(7, 71, 711); quickToggleMenuAvailability(7);
    return {nuevos: DB.chatMessages.length - n0, textos: DB.chatMessages.slice(-2).map(m => m.sys.nombre), franja: agotadosAhora()};
  });
  assert.equal(r.nuevos, 2); assert.deepEqual(r.textos, ['Sopa (Menú del día)', 'Menú del día']); assert.deepEqual(r.franja.sort(), ['Menú del día', 'Sopa (Menú del día)']);
});
await caso1('Si el negocio imprime, sale un vale AGOTADO en cada impresora activa; en pantalla no imprime nada', async page => {
  const r = await page.evaluate(() => {
    const llamadas = [];
    window.ensureComandaPrinters = () => [{id:1, nombre:'Cocina', activo:true, contenido:'comida', anchoTicket:80}, {id:2, nombre:'Barra', activo:true, contenido:'bebida', anchoTicket:80}, {id:3, nombre:'Vieja', activo:false, contenido:'todo', anchoTicket:80}];
    window.printComandaTicket = (...a) => { llamadas.push(a); };
    DB.business.comandas = {modo:'pantalla'}; quickToggleDishAvailability(1, 10, 100); const enPantalla = llamadas.length;
    DB.business.comandas = {modo:'impresion'}; quickToggleDishAvailability(1, 10, 100); // vuelve a haber
    quickToggleDishAvailability(1, 10, 100);                                           // agotado otra vez
    return {enPantalla, total: llamadas.length, imp: llamadas.slice(-2).map(c => [c[0], c[1], c[2][0].name])};
  });
  assert.equal(r.enPantalla, 0); assert.equal(r.total, 4, 'dos cambios × dos impresoras activas: ' + JSON.stringify(r));
  assert.deepEqual(r.imp.map(x => x[0]).sort(), ['Barra', 'Cocina']); assert.ok(r.imp.every(x => /AGOTADO/.test(x[1]) && /Croquetas/.test(x[2])), JSON.stringify(r.imp));
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
