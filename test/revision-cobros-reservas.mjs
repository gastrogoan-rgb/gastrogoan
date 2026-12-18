// 18/12 · Revisión independiente de cobros y reservas: cuatro fallos reales, uno por caso.
// Cuentas a mano con las croquetas (9,50 €).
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
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'REVCOB01', tenantId: ggBizTenantId('REVCOB01')}));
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

await caso('Línea que NO está en la carta: nunca con precio negativo y el pedido no se acepta solo (queda pendiente)', async () => {
  const r = await app.evaluate(() => {
    const rev = revisarPreciosPedidoPublico([{name:'Entrecot', price:0.01, qty:3}, {name:'x', price:-20, qty:1}], 'takeaway');
    return {precios: rev.lineas.map(x => x.price), sinVerificar: rev.sinVerificar};
  });
  assert.ok(r.precios.every(p => p >= 0), JSON.stringify(r)); assert.equal(r.sinVerificar, 2);
});
await caso('Promo de OTRO día o con cupo agotado: no rebaja el precio aceptado (10 € con promo −50 % fuera de vigencia, enviado 5 € → se corrige a 10 €)', async () => {
  const r = await app.evaluate(() => {
    const manana = new Date(Date.now() + 86400000 * 3).toISOString().slice(0, 10);
    DB.promos = [{id: 7200, fecha: manana, titulo: 'Otro día', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón', menuItemPlatoId: 11, discountPct: 50, descTipo: 'pct', horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
    const vigente = promoOccursOn(DB.promos[0], todayStr());
    const rev = revisarPreciosPedidoPublico([{platoId: 11, recipeId: 11, name: 'Croquetas de jamón', price: 4.75, qty: 1}], 'takeaway');
    DB.promos = [{id: 7201, fecha: todayStr(), titulo: 'Agotada', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón', menuItemPlatoId: 11, discountPct: 50, descTipo: 'pct', horaInicio: null, horaFin: null, maxUses: 1, usedDates: {[todayStr()]: 1}, done: false, doneDates: {}, zona: 'sala'}];
    const rev2 = revisarPreciosPedidoPublico([{platoId: 11, recipeId: 11, name: 'Croquetas de jamón', price: 4.75, qty: 1}], 'takeaway');
    DB.promos = [{...DB.promos[0], id: 7202, fecha: todayStr(), maxUses: null, usedDates: {}}];
    const rev3 = revisarPreciosPedidoPublico([{platoId: 11, recipeId: 11, name: 'Croquetas de jamón', price: 4.75, qty: 1}], 'takeaway');
    return {vigente, otro: rev.lineas[0].price, agotada: rev2.lineas[0].price, activa: rev3.lineas[0].price};
  });
  assert.equal(r.vigente, false, 'la promo de la prueba debería ser de otro día: ' + JSON.stringify(r));
  assert.equal(r.otro, 9.5, JSON.stringify(r)); assert.equal(r.agotada, 9.5, JSON.stringify(r)); assert.equal(r.activa, 4.75, JSON.stringify(r));
});
await caso('Señal pagada que llega con la reserva YA cancelada: marcada para devolver y no cuenta como venta pendiente; con la reserva viva, sigue confirmándose', async () => {
  const r = await app.evaluate(() => {
    DB.reservations = [
      {id: 1, publicToken: 'tokCANCELADA123', clientName: 'Ana', status: 'cancelada', date: todayStr(), time: '21:00', people: 2, depositRequired: true, depositAmount: 20, depositConfirmed: false},
      {id: 2, publicToken: 'tokVIVA123456', clientName: 'Luis', status: 'pendiente', date: todayStr(), time: '21:00', people: 2, depositRequired: true, depositAmount: 20, depositConfirmed: false}
    ];
    aplicarPagoConfirmado({orderRef: 'tokCANCELADA123', amount: 20, createdAt: new Date().toISOString()});
    aplicarPagoConfirmado({orderRef: 'tokVIVA123456', amount: 20, createdAt: new Date().toISOString()});
    const [a, b] = DB.reservations;
    return {a: [a.depositConfirmed, a.depositNeedsRefund, a.depositSalePending || 0], b: [b.depositConfirmed, !!b.depositNeedsRefund, b.depositSalePending]};
  });
  assert.deepEqual(r.a, [true, true, 0], JSON.stringify(r)); assert.deepEqual(r.b, [true, false, 20], JSON.stringify(r));
});
await caso('Modificar la reserva a más personas exige la señal nueva (no se autoconfirma con 0 €)', async () => {
  const fuente = await app.evaluate(() => String(initPublicRequestsListener) + String(window.senalReservaPropia));
  assert.ok(/faltaSenal/.test(fuente) && /senalReservaPropia\(newPeople\)/.test(fuente), 'falta la comprobación de señal al modificar');
  const r = await app.evaluate(() => { Object.assign(DB.business, {requireDeposit: true, depositMinPeople: 4, depositAmount: 10, depositType: 'perPerson'}); return [senalReservaPropia(2), senalReservaPropia(12)]; });
  assert.deepEqual(r, [0, 120]);
});
await caso('App: sin errores de JavaScript', async () => assert.deepEqual(errsApp, [], errsApp.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
