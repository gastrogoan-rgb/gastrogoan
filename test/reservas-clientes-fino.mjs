// RESERVAS, CLIENTES Y PAPELERA: lo que cuesta dinero o pierde datos (25/12, segunda vuelta de la auditoría). Reproducido antes de arreglarse:
// la señal cobrada a mano no se descontaba de la cuenta, los tickets anulados contaban como visitas del cliente, «+34» creaba clientes repetidos,
// «Modificar mi reserva» confirmaba un día cerrado, restaurar de la papelera perdía carta y recetas, y el borrado RGPD volvía a escribir el nombre.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); await p.emulateTimezone('Europe/Madrid'); await p.emulateTimezone('Europe/Madrid'); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T17:58:00').getTime() - R.now(); window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'RESCLI01', tenantId: ggBizTenantId('RESCLI01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
});
await p.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500));
await p.evaluate(async () => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  window.saveDB = () => {}; window.puedeCancelar = () => true; window.requestBusinessPinAction = (a, b, f) => f();
  const pl = (id, nombre, precio, x) => Object.assign({id, nombre, precio, recipeId: null, disponible: true}, x);
  window.__pon = () => {
    __hora('2026-12-16T17:58:00');
    DB.cartas = [
      {id: 1, nombre: 'Carta', area: 'cocina', secciones: [{id: 11, nombre: 'Entrantes', platos: [pl(100, 'Pan', 2)]}, {id: 12, nombre: 'Segundos', platos: [pl(102, 'Merluza', 14, {stock: 8}), pl(103, 'Hamburguesa', 10, {stock: 8, modificadores: [{id: 1, nombre: 'Queso', precio: 1}]})]}]},
      {id: 2, nombre: 'Bebidas', area: 'sala', secciones: [{id: 21, nombre: 'Barra', platos: [pl(201, 'Caña', 3), pl(202, 'Albariño', 18, {stock: 6})]}]}];
    DB.activeCartaIds = [1, 2]; DB.tables = [{id: 1, name: '1', zona: 'sala', seats: 4}]; DB.promos = []; DB.voidLog = []; DB.unmatchedOnlinePayments = [];
    DB.menus = [{id: 7, nombre: 'Menú del día', precio: 15, stock: 20, disponible: true, grupos: [{id: 1, nombre: 'Bebida', bebida: true, opciones: [{id: 1, nombre: 'Agua'}]}, {id: 2, nombre: 'Primero', opciones: [{id: 2, nombre: 'Ensalada'}]}, {id: 3, nombre: 'Segundo', opciones: [{id: 3, nombre: 'Lubina', stock: 5}]}]}];
  };
  window.__orden = x => { const o = Object.assign({id: 1, tableId: 1, tipo: 'mesa', status: 'abierta', items: [], tandas: [], pax: 2, createdAt: new Date().toISOString(), date: todayStr()}, x); DB.tpvOrders = [o]; return o; };
  window.__menu = () => { openMenuConfigModal(1, 7); confirmAddMenuToOrder(1, 7); };
  window.__fila = o => o.items.map(l => `${l.qty}×${l.name}@${l.price}`).join(' | ');
  window.__plato = id => findCartaPlatoById(id);
});
let fallos = 0; const caso = async (n, f) => { try{ await p.evaluate(() => { __hora('2026-12-16T13:00:00'); DB.sales = []; DB.reservations = []; DB.tpvOrders = []; DB.clients = []; DB.trash = []; DB.auditLog = []; DB.waitlist = []; DB.tables = [{id: 1, name: '1', plazas: 4}]; DB.business.horario = null; DB.business.requireDeposit = false; }); await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f);
await ev(() => { window.confirmModal = async () => true; window.isOwnerSession = () => true; window.accionSensibleAutorizada = () => true; });

await caso('La señal cobrada a mano (Bizum) se descuenta de la cuenta, cuenta en el mes y confirma la reserva', async () => {
  const r = await ev(async () => {
    DB.reservations = [{id: 7, clientName: 'Ana Ruiz', date: '2026-12-16', time: '13:00', people: 4, tableId: 1, status: 'pendiente', depositRequired: true, depositAmount: '20.00', depositConfirmed: false}];
    confirmReservationDeposit(7); const v = DB.reservations[0], antes = [v.status, v.depositPagoImporte, (v.depositPagoFecha || '').slice(0, 10), v.depositSalePending];
    openNewOrderPaxModal(1); document.querySelector('input[name="new-order-tipo-cliente"][value="reserva"]').checked = true; document.getElementById('new-order-reserva-sel').value = '7';
    await confirmOpenTableOrder(1); const o = DB.tpvOrders[0]; o.items = [{id: 1, name: 'Menú', price: 100, qty: 1, estado: 'entregado'}];
    return {antes, senal: o.depositAmount, pagado: orderAmountPaidOnline(o), queda: DB.reservations[0].depositSalePending};
  });
  assert.deepEqual(r, {antes: ['confirmada', 20, '2026-12-16', 20], senal: 20, pagado: 20, queda: 0});
});
await caso('Una señal marcada con la versión anterior se completa sola; una de una mesa ya sentada no se toca', async () => {
  const r = await ev(() => {
    DB.reservations = [{id: 1, date: '2026-12-20', time: '21:00', people: 2, status: 'confirmada', depositRequired: true, depositAmount: '10.00', depositConfirmed: true, depositConfirmedAt: '2026-12-10T10:00:00Z'},
      {id: 2, date: '2026-12-16', time: '12:00', people: 2, status: 'completada', llegada: true, depositRequired: true, depositAmount: '10.00', depositConfirmed: true}];
    const n = repararSenalesAMano(); return {n, otra: repararSenalesAMano(), a: DB.reservations[0].depositSalePending, b: DB.reservations[1].depositSalePending === undefined};
  });
  assert.deepEqual(r, {n: 1, otra: 0, a: 10, b: true});
});
await caso('Cancelar una reserva con la señal a mano avisa del importe de verdad', async () => {
  const r = await ev(async () => { let av = ''; const o = window.showToast; window.showToast = m => { av = av || m; };
    DB.reservations = [{id: 7, clientName: 'Ana', date: '2026-12-18', time: '13:00', people: 4, tableId: 1, status: 'confirmada', depositRequired: true, depositAmount: '20.00', depositConfirmed: false}];
    confirmReservationDeposit(7); av = ''; await setReservationStatus(7, 'cancelada'); window.showToast = o; return {av, dev: DB.reservations[0].depositNeedsRefund}; });
  assert.ok(/20,00/.test(r.av) && r.dev, JSON.stringify(r));
});
await caso('Un ticket anulado no es una visita ni gasto del cliente, ni descuento de promoción', async () => {
  const r = await ev(() => { DB.clients = [{id: 1, name: 'Ana Ruiz', phone: '611222333'}];
    DB.sales = [{id: 1, date: '2026-12-10', total: 50, clientId: 1, items: [{name: 'Caña', qty: 1, price: 3}]}, {id: 2, date: '2026-12-16', total: 200, clientId: 1, status: 'anulada', items: [{name: 'Cava', qty: 9, price: 8, originalPrice: 10, promoId: 3}]}];
    const a = clientSalesStats(DB.clients[0]), b = computeClientStatsIndexed()(DB.clients[0]); return [a.visitas, a.total, a.lastDate, b.visitas, b.total, clientFavoriteItem(DB.clients[0]), promoDiscountTotalForDate('2026-12-16').total]; });
  assert.deepEqual(r, [1, 50, '2026-12-10', 1, 50, 'Caña', 0]);
});
await caso('«+34 611 222 333», «0034611222333» y «611222333» son la misma persona; un teléfono francés no', async () => {
  assert.deepEqual(await ev(() => { DB.clients = [{id: 1, name: 'Ana Ruiz', phone: '+34 611 222 333'}, {id: 2, name: 'Sin', phone: ''}]; return ['611222333', '0034 611-222-333', '34611222333', '+33611222333', '', null].map(x => (findClientByPhone(x) || {}).id || 0); }), [1, 1, 1, 0, 0, 0]);
});
await caso('Una reserva de la web en día cerrado o fuera de horario no se confirma sola', async () => {
  const r = await ev(() => { const ab = {abierto: true, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: [{ini: '13:00', fin: '16:00'}, {ini: '20:00', fin: '00:30'}]}, ce = {abierto: false, modo: 'turnos', seguido: {ini: '', fin: ''}, turnos: []};
    DB.business.horario = [ce, ab, ab, ab, ab, ab, ab]; return [['2026-12-21', '13:00'], ['2026-12-22', '13:00'], ['2026-12-22', '05:00'], ['2026-12-22', '23:45'], ['2026-12-22', '18:00']].map(x => horaDentroDeHorario(...x)); });
  assert.deepEqual(r, [false, true, false, true, false]);
});
await caso('Restaurar un ingrediente lo devuelve a sus recetas y con su stock; sin duplicar si ya se repuso a mano', async () => {
  const r = await ev(() => { DB.ingredients = [{id: 1, name: 'Tomate', price: 2, unit: 'kg'}, {id: 2, name: 'Sal', price: 1, unit: 'kg'}]; DB.stock = {1: {qty: 5, min: 1}, 2: {qty: 9}};
    DB.recipes = [{id: 10, name: 'Pisto', ingredients: [{ingredientId: 1, qty: 0.3}, {ingredientId: 2, qty: 0.01}]}, {id: 11, name: 'Salsa', ingredients: [{ingredientId: 1, qty: 1}]}];
    reallyDeleteIngredient(1); const sin = DB.recipes.map(x => x.ingredients.length); DB.recipes[1].ingredients.push({ingredientId: 1, qty: 2}); restoreTrashItem(DB.trash[0].id);
    return {sin, con: DB.recipes.map(x => x.ingredients.map(l => l.ingredientId + ':' + l.qty)), stock: DB.stock[1].qty, limpio: DB.ingredients.find(x => x.id === 1)._uso === undefined}; });
  assert.deepEqual(r, {sin: [1, 0], con: [['1:0.3', '2:0.01'], ['1:2']], stock: 5, limpio: true});
});
await caso('Restaurar un plato lo devuelve a la carta en su sitio, con su elaboración y en las recetas que lo llevaban', async () => {
  const r = await ev(() => { DB.recipes = [{id: 10, name: 'Sofrito', ingredients: []}, {id: 11, name: 'Arroz', ingredients: [{type: 'base', baseRecipeId: 10, qty: 0.2}]}]; DB.fichas = [{id: 1, recipeId: 10, pasos: 'x'}];
    DB.elaboraciones = [{id: 5, recipeId: 10, name: 'Sofrito', qty: 3}]; DB.cartas = [{id: 1, nombre: 'C', secciones: [{id: 1, nombre: 'S', platos: [{id: 1, nombre: 'A', precio: 1}, {id: 2, nombre: 'Sofrito', precio: 7, recipeId: 10}, {id: 3, nombre: 'B', precio: 1}]}]}];
    confirmDeleteRecipe(10); const sin = [DB.cartas[0].secciones[0].platos.length, DB.elaboraciones.length, DB.recipes[0].ingredients.length]; restoreTrashItem(DB.trash[0].id);
    return {sin, carta: DB.cartas[0].secciones[0].platos.map(x => x.id), el: DB.elaboraciones.map(e => e.qty), base: DB.recipes.find(x => x.id === 11).ingredients.length, ficha: DB.fichas.length}; });
  assert.deepEqual(r, {sin: [2, 0, 0], carta: [1, 2, 3], el: [3], base: 1, ficha: 1});
});
await caso('Borrado RGPD: el nombre y el teléfono no quedan en ningún rincón (reservas sin enlazar, papelera, espera, registro)', async () => {
  const r = await ev(() => { window.getAccessSession = () => ({type: 'employee', employeeId: 1}); DB.employees = [{id: 1, name: 'Encargada'}];
    DB.clients = [{id: 1, name: 'Ana Ruiz', phone: '611222333', email: 'ana@x.es'}, {id: 2, name: 'Luis Gil', phone: '622333444'}];
    DB.reservations = [{id: 1, clientId: null, clientName: 'Ana Ruiz', clientPhone: '+34611222333'}, {id: 2, clientId: 2, clientName: 'Luis Gil', clientPhone: '622333444'}]; DB.waitlist = [{id: 1, name: 'Ana', phone: '611 222 333'}];
    DB.trash = [{id: 1, type: 'reservation', deletedAt: new Date().toISOString(), item: {id: 9, clientId: 1, clientName: 'Ana Ruiz', clientPhone: '611222333'}}]; DB.auditLog = [{id: 1, summary: 'Borró la reserva de Ana Ruiz'}];
    eraseClientDataRGPD(1); const s = JSON.stringify([DB.clients, DB.reservations, DB.waitlist, DB.trash, DB.auditLog]);
    return [/Ana|611 ?222 ?333|ana@x/.test(s), /Luis Gil/.test(s) && /622333444/.test(s), DB.auditLog.length]; });
  assert.deepEqual(r, [false, true, 2]);
});
await caso('Un cliente nuevo no acepta promociones «de serie»; uno que ya las aceptaba sigue igual', async () => {
  const r = await ev(async () => { DB.clients = [{id: 1, name: 'Ana Ruiz', phone: '611222333'}]; openClientModal(); const nuevo = document.getElementById('client-marketing-consent').checked;
    document.getElementById('client-name').value = 'Nora Vila'; document.getElementById('client-phone').value = '600111222'; await saveClient(null); openClientModal(1); const vieja = document.getElementById('client-marketing-consent').checked; closeModal();
    return [nuevo, DB.clients.find(c => c.name === 'Nora Vila').marketingConsent, vieja]; });
  assert.deepEqual(r, [false, false, true]);
});
await caso('Dos clientes con el mismo nombre no se mezclan las reservas en el historial', async () => {
  const r = await ev(() => { DB.clients = [{id: 1, name: 'María García', phone: '611222333'}, {id: 2, name: 'María García', phone: '622333444'}]; DB.sales = [];
    DB.reservations = [{id: 1, clientId: 1, clientName: 'María García', date: '2026-12-10', time: '14:00', people: 2, status: 'confirmada'}, {id: 2, clientId: 2, clientName: 'María García', date: '2026-12-11', time: '14:00', people: 5, status: 'no_show'}, {id: 3, clientId: null, clientName: 'maría garcía', date: '2026-12-12', time: '14:00', people: 3, status: 'confirmada'}];
    return [1, 2].map(id => clienteLineaTiempo(DB.clients.find(c => c.id === id)).map(e => e.r.id)); });
  assert.deepEqual(r, [[3, 1], [3, 2]]);
});
await caso('Un escenario del punto de equilibrio con apóstrofo («L\'estiu») se carga y se borra', async () => {
  const r = await ev(async () => { window.getAccessSession = () => ({type: 'owner'}); DB.ge.config = Object.assign({}, DB.ge.config, {scenarios: [{name: "L'estiu", ticketMedio: 31, cubiertosActuales: 40, diasApertura: 25, foodCostObj: 30, otrosPct: 0}]});
    navigate('economia'); GE.tab('pe'); await new Promise(x => setTimeout(x, 300)); const sel = [...document.querySelectorAll('button')].find(b => /peLoadScenario/.test(b.getAttribute('onclick') || '')); if(!sel) return 'sin botón';
    sel.click(); const tic = document.getElementById('pe-ticket').value; window.confirmModal = async () => true;
    const m = [...document.querySelectorAll('[data-acc]')].find(b => /peDeleteScenario/.test(b.dataset.acc)); m.click(); document.querySelector('.mn-menu .mn-item').click(); await new Promise(x => setTimeout(x, 100)); return [tic, DB.ge.config.scenarios.length]; });
  assert.deepEqual(r, ['31', 0]);
});
await caso('Las marcas de hora se enseñan en hora de aquí: un pago, un vale y una nota de cliente de las 00:30 no salen «ayer»', async () => {
  const r = await ev(() => { DB.unmatchedOnlinePayments = [{id: 1, amount: 20, orderRef: 'R1', createdAt: '2026-05-31T22:30:00.000Z'}]; openUnmatchedPaymentsModal();
    const pago = document.querySelector('#modal-box tbody td').innerText; closeModal();
    DB.npsScores = [{score: 9, createdAt: '2026-05-31T22:30:00.000Z'}]; const k = plan360KpisMes(2026, 5), k5 = plan360KpisMes(2026, 4);
    return {pago, vale: valeDiaLocal('2026-05-31T22:30:00.000Z'), junio: k.nps, mayo: k5.nps}; });
  assert.equal(r.pago, '2026-06-01 00:30'); assert.equal(r.vale, '2026-06-01'); assert.equal(r.junio, 9); assert.ok(r.mayo == null);
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de reservas, clientes y papelera pasaron');
process.exit(fallos ? 1 : 0);
