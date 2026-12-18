// 18/12 · Revisión independiente de SALA (Clientes, Reservas, Promoción): un caso por hallazgo.
// 
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const PROMO = {menuItemPlatoId: 11, discountPct: 0, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null};

// ── La app ──
const app = await browser.newPage(); await app.setViewport({width: 1280, height: 800});
const errsApp = []; app.on('pageerror', e => errsApp.push(e.message));
await app.setRequestInterception(true);
app.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await app.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await app.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'REVSALA01', tenantId: ggBizTenantId('REVSALA01')}));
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

await caso('Fusionar clientes: una BAJA de marketing no se pierde y los no-show se suman', async () => {
  const r = await app.evaluate(() => {
    DB.clients = [{id: 1, name: 'Ana Pérez', marketingConsent: true, noShows: 1, email: ''}, {id: 2, name: 'Ana M. Pérez', marketingConsent: false, noShows: 2, email: 'ana@x.es'}];
    DB.sales = []; DB.reservations = []; DB.tpvOrders = []; DB.giftVouchers = [];
    mergeClients(2, 1);
    const c = DB.clients[0];
    return {n: DB.clients.length, consent: c.marketingConsent, noShows: c.noShows, email: c.email};
  });
  assert.deepEqual(r, {n: 1, consent: false, noShows: 3, email: 'ana@x.es'}, JSON.stringify(r));
});
await caso('Vale: «Deshacer el último canje» NO devuelve el saldo de un canje que pagó una venta del TPV; uno manual sí', async () => {
  const r = await app.evaluate(() => {
    window.renderClientes = () => {}; window.showToast = m => { window.__ult = m; };
    DB.giftVouchers = [{id: 70, codigo: 'AAAA1111', importe: 50, canjes: [{fecha: todayStr(), importe: 50, venta: 'v1'}], redeemed: true}, {id: 71, codigo: 'BBBB2222', importe: 20, canjes: [{fecha: todayStr(), importe: 20}], redeemed: true}];
    valeDeshacerCanje(70); valeDeshacerCanje(71);
    return {tpv: [DB.giftVouchers[0].canjes[0].devuelto || false, DB.giftVouchers[0].redeemed], manual: [DB.giftVouchers[1].canjes[0].devuelto || false, DB.giftVouchers[1].redeemed]};
  });
  assert.deepEqual(r, {tpv: [false, true], manual: [true, false]}, JSON.stringify(r));
});
await caso('Promoción en RANGO con días concretos: el día de inicio solo vale si es uno de esos días', async () => {
  const r = await app.evaluate(() => {
    const hoy = todayStr(), dow = new Date(hoy + 'T00:00:00').getDay();
    const p = o => ({fecha: hoy, hasta: hoy, recurrence: 'range', ...o});
    return {noMarcado: promoOccursOn(p({dias: [(dow + 1) % 7]}), hoy), marcado: promoOccursOn(p({dias: [dow]}), hoy), todos: promoOccursOn(p({dias: []}), hoy), puntual: promoOccursOn({fecha: hoy, recurrence: null}, hoy)};
  });
  assert.deepEqual(r, {noMarcado: false, marcado: true, todos: true, puntual: true}, JSON.stringify(r));
});
await caso('Olvido RGPD: borra también el nombre y teléfono en Reservas, pedidos abiertos y papelera; las ventas cobradas se conservan', async () => {
  const r = await app.evaluate(() => {
    window.requestBusinessPinAction = (a, b, fn) => fn(); window.renderClientes = () => {}; window.closeModal = () => {}; window.showToast = () => {};
    DB.clients = [{id: 5, name: 'Pepe Ruiz', phone: '600111222', email: 'p@x.es', marketingConsent: true}];
    DB.reservations = [{id: 1, clientId: 5, clientName: 'Pepe Ruiz', clientPhone: '600111222', clientEmail: 'p@x.es', notes: 'alérgico'}, {id: 2, clientId: 9, clientName: 'Otra Persona', clientPhone: '611'}];
    DB.tpvOrders = [{id: 3, clientId: 5, clienteNombre: 'Pepe Ruiz', clienteTelefono: '600111222', clienteDireccion: 'Calle 1'}];
    DB.sales = [{id: 's1', clientId: 5, total: 20}];
    DB.trash = [{id: 't1', type: 'client', item: {id: 5, name: 'Pepe Ruiz', phone: '600111222', email: 'p@x.es'}}];
    eraseClientDataRGPD(5);
    const rs = DB.reservations;
    return {res: [rs[0].clientName === 'Pepe Ruiz', rs[0].clientPhone, rs[0].notes], otra: rs[1].clientName, pedido: [DB.tpvOrders[0].clienteTelefono, DB.tpvOrders[0].clienteDireccion], papelera: [DB.trash[0].item.phone, DB.trash[0].item.email], venta: DB.sales[0].total};
  });
  assert.deepEqual(r, {res: [false, '', ''], otra: 'Otra Persona', pedido: ['', ''], papelera: ['', ''], venta: 20}, JSON.stringify(r));
});
await caso('Lista de espera: confirmar una reserva cuya mesa ya ocupó otra reserva NO la confirma (pide otra mesa)', async () => {
  const r = await app.evaluate(async () => {
    window.openReservationModal = () => { window.__abrio = true; }; window.showToast = () => {};
    const hoy = todayStr();
    DB.tables = [{id: 4, nombre: 'Mesa 4', plazas: 4, zona: 'Sala'}];
    DB.reservations = [
      {id: 10, clientName: 'Luis Gómez', date: hoy, time: '20:00', people: 2, tableId: 4, status: 'confirmada'},
      {id: 11, clientName: 'Ana Pérez', date: hoy, time: '20:00', people: 2, tableId: 4, status: 'lista_espera'}
    ];
    await setReservationStatus(11, 'confirmada');
    return {estado: DB.reservations[1].status, abrio: !!window.__abrio};
  });
  assert.deepEqual(r, {estado: 'lista_espera', abrio: true}, JSON.stringify(r));
});
await caso('Promo con cupo diario: cada unidad sumada gasta cupo; con el cupo agotado la unidad nueva va aparte y a precio normal', async () => {
  const r = await app.evaluate(() => {
    DB.cartas.length = 0; DB.cartas.push({id: 1, nombre: 'Carta', secciones: [{id: 10, nombre: 'Principales', icono: 'ic:none', platos: [{id: 100, nombre: 'Hamburguesa', precio: 10, disponible: true, alergenos: '', modificadores: []}]}]});
    DB.activeCartaIds = [1];
    DB.promos = [{id: 7400, fecha: todayStr(), titulo: '−50 %', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Hamburguesa', menuItemPlatoId: 100, discountPct: 50, descTipo: 'pct', horaInicio: null, horaFin: null, maxUses: 3, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
    DB.tpvOrders = [{id: 950, tableId: 1, tipo: 'mesa', status: 'abierta', pax: 2, items: [], tandas: [], createdAt: new Date().toISOString()}];
    for(let k = 0; k < 5; k++) confirmAddOrderItem(950, 10, 100);
    const o = DB.tpvOrders[0];
    return {lineas: o.items.map(l => [l.qty, l.price]), usos: DB.promos[0].usedDates[todayStr()], total: orderTotal(o)};
  });
  assert.deepEqual(r.lineas, [[3, 5], [1, 10], [1, 10]], JSON.stringify(r));   // las unidades fuera de cupo van en líneas aparte, a 10 € assert.equal(r.usos, 3); assert.equal(r.total, 35);
});
await caso('App: sin errores de JavaScript', async () => assert.deepEqual(errsApp, [], errsApp.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
