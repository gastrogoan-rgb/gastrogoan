// REPARTO Y PEDIDOS POR TELÉFONO (25/12, segunda vuelta de la auditoría): pasada la medianoche el monedero del repartidor salía a cero; quien liquidaba a mediodía
// no podía liquidar la noche; recargar la app en cualquier aparato borraba las comandas cobradas del día (y con ellas el efectivo de cada repartidor); el pedido por
// teléfono proponía una hora pasada y nunca aplicaba la tarifa de la zona ni el envío gratis; reanudar a mano no aguantaba 20 segundos con la autopausa; y un pedido
// cancelado no avisaba a la cocina que trabaja con comandas en papel.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T17:58:00').getTime() - R.now(); window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'ENTNOC01', tenantId: ggBizTenantId('ENTNOC01')}));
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
let fallos = 0; const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f);
await ev(() => {
  window.__I = (f, h) => new Date(`${f}T${h}:00`).toISOString();
  window.__F = (id, emp, f, e, s, fs) => ({id, employeeId: emp, fecha: f, entrada: __I(f, e), salida: s ? __I(fs || f, s) : null});
  window.__P = (id, emp, fecha) => ({id, employeeId: emp, fecha, tipo: 'P', entrada: '12:00', salida: '16:00', entrada2: '20:00', salida2: '00:00'});
  window.isOwnerSession = () => true;   // el reloj falso caduca la sesión guardada: aquí se prueba al propietario
  window.__personal = hora => { __hora(hora); currentFolder = 'cocina'; editUnlocked = true; closeModal();
    DB.employees = [{id: 1, name: 'Ana Pérez', area: 'cocina', active: true, pin: 'x', pinChanged: true}, {id: 2, name: 'Bea Ruiz', area: 'sala', active: true, pin: 'x', pinChanged: true, esRepartidor: true}, {id: 3, name: 'Luis Gil', area: 'cocina', active: false, pin: 'x'}];
    DB.turnos = []; DB.fichajes = []; DB.fichajeSolicitudes = []; DB.vacationRequests = []; DB.cashClosures = []; DB.sales = []; DB.tpvOrders = []; };
  window.__inc = todos => fichCalcular(2026, 11, todos).incidencias.map(i => `${i.nombre.split(' ')[0]} ${i.fecha.slice(8)} ${i.tipo}`);
});

await ev(() => {
  DB.employees = [{id: 1, name: 'Rider', area: 'sala', active: true, esRepartidor: true}];
  window.__rep = (id, iso, precio, extra) => Object.assign({id, tipo: 'delivery', tableId: null, status: 'abierta', clienteNombre: 'C' + id, repartidorId: 1, entregaEstado: 'entregado', entregadoAt: new Date(iso).toISOString(), createdAt: new Date(iso).toISOString(), items: [{lineId: id, name: 'Pizza', price: precio, qty: 1}], tandas: []}, extra || {});
  window.__limpia = iso => { __hora(iso); DB.tpvOrders = []; DB.business.pedidos = {}; DB.business.repartoMonederos = {}; _lastPurgeDate = ''; };
  window.__liquida = n => { entAbrirMonedero(); const t = document.body.innerText; document.getElementById('ent-mon-contado-emp:1').value = n; entMonederoLiquidar('emp:1'); const m = Object.values(DB.business.repartoMonederos)[0]['emp:1']; closeModal(); return [m.contado, m.esperado, m.diferencia, (m.previas || []).length, /Ya liquidado hoy/.test(t)]; };
});

await caso('Pasada la medianoche, el monedero sigue siendo el de la noche (y el cierre de caja avisa)', async () => {
  const r = await ev(() => { __limpia('2026-07-11T00:40:00'); DB.tpvOrders = [__rep(1, '2026-07-10T21:30:00', 20), __rep(2, '2026-07-11T00:20:00', 15), __rep(3, '2026-07-10T01:00:00', 99)]; const ab = entMonederosAbiertos().map(x => x.efectivo), hist = getDeliveredTodayRepartosOrders().map(o => o.id), liq = __liquida(35); return {ab, hist, liq, dia: Object.keys(DB.business.repartoMonederos), tras: entMonederosAbiertos().length}; });
  assert.deepEqual(r, {ab: [35], hist: [1, 2], liq: [35, 35, 0, 0, false], dia: ['2026-07-10'], tras: 0});
});
await caso('Liquida a mediodía y vuelve a repartir por la noche: se cuenta solo lo nuevo y queda lo anterior', async () => {
  const r = await ev(() => { __limpia('2026-07-10T16:00:00'); DB.tpvOrders = [__rep(1, '2026-07-10T14:00:00', 20)]; const a = __liquida(18); __hora('2026-07-10T23:00:00'); DB.tpvOrders.push(__rep(2, '2026-07-10T22:00:00', 30)); const ab = entMonederosAbiertos().length; entMonederoFondo('emp:1', 10); const b = __liquida(40); return {a, ab, b, fin: entMonederosAbiertos().length}; });
  assert.deepEqual(r, {a: [18, 20, -2, 0, false], ab: 1, b: [40, 40, 0, 1, true], fin: 0});
});
await caso('Recargar la app no borra lo cobrado HOY (solo lo de jornadas anteriores)', async () => {
  const r = await ev(() => { __limpia('2026-07-10T22:00:00'); const C = (id, iso) => __rep(id, iso, 10, {status: 'pagada', closedAt: new Date(iso).toISOString()}); DB.tpvOrders = [C(1, '2026-07-09T23:00:00'), C(2, '2026-07-10T01:30:00'), C(3, '2026-07-10T14:00:00'), C(4, '2026-07-10T21:00:00'), __rep(5, '2026-07-08T21:00:00', 10)]; purgePaidOrders(); return {ids: DB.tpvOrders.map(o => o.id), ef: entRepartosEntregadosDe(entJornada())['emp:1'].efectivo}; });
  assert.deepEqual(r, {ids: [3, 4, 5], ef: 20});
});
await caso('Pedido por teléfono: propone una hora de verdad por venir y no deja una pasada', async () => {
  const r = await ev(() => { const pide = iso => { __limpia(iso); entNuevoPedidoTelefono(); const x = [document.getElementById('tel-fecha').value, document.getElementById('tel-hora').value].join(' '); return x; }; const a = [pide('2026-07-10T20:27:00'), pide('2026-07-10T23:45:00'), pide('2026-07-10T20:00:00')]; document.getElementById('tel-nombre').value = 'Ana'; document.getElementById('tel-hora').value = '13:00'; entCrearPedidoTelefono(); const n = DB.tpvOrders.length; closeModal(); return {a, n}; });
  assert.deepEqual(r, {a: ['2026-07-10 21:00', '2026-07-11 00:15', '2026-07-10 20:30'], n: 0});
});
await caso('Pedido por teléfono a domicilio: la tarifa de su zona y el envío gratis desde X € (como en la web)', async () => {
  const r = await ev(() => { __limpia('2026-07-10T20:00:00'); DB.business.pedidos = {deliveryFee: 3, freeDeliveryFrom: 40, zonas: [{nombre: 'Lejos', cps: ['08002'], fee: 6, minimo: 25, gratis: ''}]}; const crea = cp => { entNuevoPedidoTelefono(); document.getElementById('tel-tipo').value = 'delivery'; entTelTipo(); document.getElementById('tel-nombre').value = 'Ana'; document.getElementById('tel-dir').value = 'Calle 1'; document.getElementById('tel-cp').value = cp; entTelCp(); const av = document.getElementById('tel-cp-av').textContent; entCrearPedidoTelefono(); return [DB.tpvOrders[DB.tpvOrders.length - 1], av]; };
    const [a] = crea('08001'), [b, av] = crea('08002'), f = [a.costeEnvio, b.costeEnvio]; a.items.push({lineId: 1, name: 'x', price: 45, qty: 1}); renderTableOrderModal(a.id); f.push(a.costeEnvio); a.items[0].price = 20; renderTableOrderModal(a.id); f.push(a.costeEnvio); closeModal(); return {f, av: /6,00/.test(av) && /25,00/.test(av)}; });
  assert.deepEqual(r, {f: [3, 6, 0, 3], av: true});
});
await caso('Con autopausa, «Reanudar ya» aguanta aunque sigan los mismos pedidos en curso', async () => {
  const r = await ev(() => { __limpia('2026-07-10T21:00:00'); DB.business.pedidos = {autopausaN: 2}; DB.tpvOrders = [1, 2].map(i => ({id: i, tipo: 'takeaway', status: 'abierta', items: [{name: 'x', price: 1, qty: 1}]})); entAutopausaTick(); const a = !!entCanalPausado('takeaway'); entSatReanudar(); entAutopausaTick(); const b = !!entCanalPausado('takeaway'); __hora('2026-07-10T21:40:00'); entAutopausaTick(); return [a, b, !!entCanalPausado('takeaway')]; });
  assert.deepEqual(r, [true, false, true]);
});
await caso('Pedido cancelado con comandas en papel: a cocina le llega un vale «ANULADO»; ya listo, no se cancela solo', async () => {
  const r = await ev(() => { __limpia('2026-07-10T21:00:00'); DB.business.comandas = {modo: 'impresion', printers: [{id: 'c', nombre: 'Cocina', contenido: 'comida', activo: true, anchoTicket: 80}]}; const sal = []; const orig = window.printComandaTicket; window.printComandaTicket = (n, tit, its) => sal.push(tit.split(' · ')[0] + ': ' + its.map(i => i.qty + '×' + i.name).join(',')); const o = (id, x) => Object.assign({id, tipo: 'takeaway', status: 'abierta', clientRef: 'tk' + id, clienteNombre: 'Ana', items: [{lineId: 1, name: 'Pizza', price: 10, qty: 2, marchada: 2, estado: 'cocina'}, {lineId: 2, name: 'Agua', price: 2, qty: 1, marchada: 1, bebida: true}], tandas: []}, x || {});
    DB.tpvOrders = [o(1), o(2, {listoAt: new Date().toISOString()})]; entAvisoDelCliente({token: 'tk1', accion: 'cancelar'}); entAvisoDelCliente({token: 'tk2', accion: 'cancelar'}); window.printComandaTicket = orig; return {sal, quedan: DB.tpvOrders.map(x => [x.id, !!x.cancelacionPedida])}; });
  assert.deepEqual(r, {sal: ['⛔ PEDIDO ANULADO: 2×Pizza'], quedan: [[2, true]]});
});
await caso('Desactivar a un repartidor (o darle la baja hoy) suelta sus pedidos y los coge el compañero de turno', async () => {
  const r = await ev(() => { __limpia('2026-07-10T21:00:00'); const g = [DB.employees, window.isEmployeeOnShiftNow]; DB.employees = [{id: 1, name: 'Leo', area: 'sala', active: true, esRepartidor: true}, {id: 2, name: 'Iris', area: 'sala', active: true, esRepartidor: true}]; window.isEmployeeOnShiftNow = () => true;
    DB.tpvOrders = [{id: 1, tipo: 'delivery', status: 'abierta', repartidorId: 1, items: [{name: 'Pizza', price: 10, qty: 1}]}]; openEmployeeModal(1); document.getElementById('emp-active').checked = false; saveEmployee(1); const quien = DB.tpvOrders[0].repartidorId; [DB.employees, window.isEmployeeOnShiftNow] = g; closeModal(); return quien; });
  assert.equal(r, 2);
});
await caso('Sin errores de JavaScript', async () => { assert.deepEqual(errs, []); });
await nav.close();
if(fallos){ console.log(`\n${fallos} caso(s) en rojo`); process.exit(1); }
console.log('\nReparto y pedidos por teléfono, en verde');
