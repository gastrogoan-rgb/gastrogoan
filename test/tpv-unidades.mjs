// AÑADIR Y QUITAR UNIDADES EN LA COMANDA (25/12, segunda vuelta de la auditoría). Todos los casos se reprodujeron antes de arreglarse:
// platos de menú que salían gratis con el «+», unidades sumadas a lo que el cliente ya había pagado, hora feliz y cupo de promos mal cobrados, cocina haciendo
// de más y contadores de raciones que no bajaban o se inflaban.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T17:58:00').getTime() - R.now(); window.__hora = x => { window.__off = new R(x).getTime() - R.now(); };
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'UNIDAD01', tenantId: ggBizTenantId('UNIDAD01')}));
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
let fallos = 0; const caso = async (n, f) => { try{ await p.evaluate(() => __pon()); await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = f => p.evaluate(f);

await caso('«+» sobre un plato de un menú no regala el plato ni cobra otro menú: abre el menú entero para elegir', async () => {
  const r = await ev(() => { const o = __orden(); __menu(); const antes = __fila(o); changeOrderItemQty(1, 2, 1); changeOrderItemQty(1, 0, 1); return {antes, luego: __fila(o), total: orderTotal(o), elige: !!document.querySelector('.tp-mp-g')}; });
  assert.equal(r.luego, r.antes); assert.equal(r.total, 15); assert.ok(r.elige, 'no se abrió el menú');
});
await caso('«+» sobre algo que el cliente YA pagó desde el móvil se cobra aparte (salía gratis)', async () => {
  const r = await ev(() => { const o = __orden(); o.items.push({lineId: 1, platoId: 201, recipeId: null, name: 'Caña', price: 3, qty: 1, tanda: '', notas: '', bebida: true, estado: 'cocina', marchada: 1, pagadoOnline: true, pagoRef: 'x'}); changeOrderItemQty(1, 0, 1); return {f: __fila(o), debe: roundMoney(orderTotal(o) - orderAmountPaidOnline(o)), pagadas: o.items.filter(l => l.pagadoOnline).length}; });
  assert.deepEqual(r, {f: '1×Caña@3 | 1×Caña@3', debe: 3, pagadas: 1});
});
await caso('Quitar algo pagado desde el móvil pasa siempre por «anular» y deja el dinero a devolver, aunque no se haya marchado', async () => {
  const r = await ev(() => { const o = __orden(); o.items.push({lineId: 1, platoId: 102, recipeId: null, name: 'Merluza', price: 14, qty: 2, tanda: '', notas: '', pagadoOnline: true, pagoRef: 'x'}); changeOrderItemQty(1, 0, -1); const pide = !!document.getElementById('void-reason-select'); confirmVoidLine(); return {pide, f: __fila(o), devolver: DB.unmatchedOnlinePayments.map(x => x.amount)}; });
  assert.deepEqual(r, {pide: true, f: '1×Merluza@14', devolver: [14]});
});
await caso('Hora feliz: la caña de las 18:03 no hereda el precio de la de las 17:58, ni al revés', async () => {
  const r = await ev(() => { const hf = {id: 1, menuItemName: 'Caña', menuItemPlatoId: 201, discountPct: 50, fecha: todayStr(), recurrence: 'none', horaInicio: '17:00', horaFin: '18:00'};
    DB.promos = [hf]; let o = __orden(); addOrderItem(1, 21, 201); __hora('2026-12-16T18:03:00'); addOrderItem(1, 21, 201); changeOrderItemQty(1, 0, 1); const acaba = __fila(o);
    hf.horaInicio = '18:00'; hf.horaFin = '19:00'; __hora('2026-12-16T17:58:00'); o = __orden(); addOrderItem(1, 21, 201); __hora('2026-12-16T18:02:00'); addOrderItem(1, 21, 201); return {acaba, empieza: __fila(o)}; });
  assert.equal(r.acaba, '1×Caña@1.5 | 2×Caña@3'); assert.equal(r.empieza, '1×Caña@3 | 1×Caña@1.5');
});
await caso('Cupo de la promo: con «máximo 2 al día» la tercera va a precio normal, desde la carta y desde el «+»', async () => {
  const r = await ev(() => { const pr = {id: 1, menuItemName: 'Caña', menuItemPlatoId: 201, discountPct: 50, maxUses: 2, fecha: todayStr(), recurrence: 'none'}; DB.promos = [pr];
    let o = __orden(); for(let i = 0; i < 5; i++) addOrderItem(1, 21, 201); const carta = [__fila(o), promoUsesToday(pr)];
    pr.usedDates = {}; o = __orden(); addOrderItem(1, 21, 201); for(let i = 0; i < 4; i++) changeOrderItemQty(1, 0, 1); const mas = [__fila(o), promoUsesToday(pr)]; return {carta, mas}; });
  assert.deepEqual(r.carta, ['2×Caña@1.5 | 3×Caña@3', 2]); assert.deepEqual(r.mas, ['2×Caña@1.5 | 3×Caña@3', 2]);
});
await caso('Cupo de la promo: lo que se quita de la comanda deja de gastar cupo', async () => {
  const r = await ev(() => { const pr = {id: 1, menuItemName: 'Merluza', menuItemPlatoId: 102, discountPct: 50, maxUses: 2, fecha: todayStr(), recurrence: 'none'}; DB.promos = [pr];
    __orden({tandas: ['Entrantes']}); addOrderItem(1, 12, 102); removeOrderItem(1, 0); const borrada = promoUsesToday(pr); addOrderItem(1, 12, 102); marcharComanda(1); removeOrderItem(1, 0); confirmVoidLine(); return [borrada, promoUsesToday(pr)]; });
  assert.deepEqual(r, [0, 0]);
});
await caso('Cocina: «+» sobre un plato ya servido o en marcha no le vuelve a pedir lo que ya hizo', async () => {
  const r = await ev(() => { const o = __orden({tandas: ['Entrantes']}); addOrderItem(1, 12, 102); marcharComanda(1); o.items[0].estado = 'entregado'; changeOrderItemQty(1, 0, 1); const sinMarchar = lineasPendientesCocina([o]).length; marcharComanda(1); return {sinMarchar, cocina: lineasPendientesCocina([o]).map(x => x.line.qty), f: __fila(o)}; });
  assert.deepEqual(r, {sinMarchar: 0, cocina: [1], f: '1×Merluza@14 | 1×Merluza@14'});
});
await caso('Antes de marchar, el «+» solo corrige la cantidad (misma línea), aunque hayan pasado más de 8 minutos', async () => {
  const r = await ev(() => { const o = __orden({tandas: ['Entrantes']}); addOrderItem(1, 11, 100); addOrderItem(1, 12, 102); __hora('2026-12-16T18:20:00'); changeOrderItemQty(1, 1, 1); return __fila(o); });
  assert.equal(r, '1×Pan@2 | 2×Merluza@14');
});
await caso('Menú con la bebida como primer apartado: gasta UNA ración, y anularlo plato a plato devuelve UNA', async () => {
  const r = await ev(() => { const o = __orden(); __menu(); const alPedir = DB.menus[0].stock; marcharComanda(1); const marchado = [DB.menus[0].stock, DB.menus[0].grupos[2].opciones[0].stock]; const pasos = []; while(o.items.length){ removeOrderItem(1, 0); if(o.items.length && document.getElementById('void-reason-select')) confirmVoidLine(); pasos.push(DB.menus[0].stock); if(pasos.length > 5) break; } return {alPedir, marchado, pasos, opcion: DB.menus[0].grupos[2].opciones[0].stock}; });
  assert.deepEqual(r, {alPedir: 19, marchado: [19, 4], pasos: [19, 19, 20], opcion: 5});
});
await caso('Bebidas con raciones contadas: el contador baja al apuntarlas y vuelve al anularlas', async () => {
  const r = await ev(() => { const o = __orden(); addOrderItem(1, 21, 202); addOrderItem(1, 21, 202); const v = __plato(202).stock; removeOrderItem(1, 0); confirmVoidLine(); return [v, __plato(202).stock]; });
  assert.deepEqual(r, [4, 6]);
});
await caso('Cancelar un encargo para mañana, o que el cliente anule uno sin aceptar, no inventa raciones', async () => {
  const r = await ev(async () => { const web = x => Object.assign({tableId: null, tipo: 'takeaway', origenOnline: true, status: 'pendiente-online', time: '14:00', clientRef: 'tok', items: [{lineId: 1, platoId: 102, name: 'Merluza', price: 14, qty: 4}]}, x);
    __orden(web({date: '2026-12-17'})); await acceptOnlineOrder(1, true); const aceptado = __plato(102).stock; cancelAcceptedOnlineOrder(1); const cancelado = __plato(102).stock;
    __orden(web({date: '2026-12-16', time: '18:10'})); entAvisoDelCliente({token: 'tok', accion: 'cancelar'}); const cliente = __plato(102).stock;
    __orden(web({date: '2026-12-16', time: '18:10'})); await acceptOnlineOrder(1, true); const hoy = __plato(102).stock; cancelAcceptedOnlineOrder(1); return {aceptado, cancelado, cliente, hoy, hoyCancelado: __plato(102).stock}; });
  assert.deepEqual(r, {aceptado: 8, cancelado: 8, cliente: 8, hoy: 4, hoyCancelado: 8});
});
await caso('Pedido web con extras o con un menú: gasta su ración y no sale marcado como agotado ni con precio cambiado', async () => {
  const r = await ev(async () => { const o = __orden({tableId: null, tipo: 'delivery', origenOnline: true, status: 'pendiente-online', date: '2026-12-16', time: '18:10', clientRef: 'tok', items: [{lineId: 1, platoId: 103, name: 'Hamburguesa (Queso)', price: 11, qty: 2, modificadores: [{nombre: 'Queso', precio: 1}]}, {lineId: 2, menuId: 7, name: 'Menú del día', price: 15, qty: 1, menuSelections: []}]});
    await acceptOnlineOrder(1, true); return {racion: __plato(103).stock, avisos: o.items.map(l => [!!l.unavailableNow, !!l.priceMismatch])}; });
  assert.deepEqual(r, {racion: 6, avisos: [[false, false], [false, false]]});
});
await caso('Pedido en grupo: el plato que añade el camarero no se le carga a un comensal; el «+» sobre su línea, sí', async () => {
  const r = await ev(() => { const o = __orden({tandas: ['Entrantes'], grupo: true}); o.items.push({lineId: 1, platoId: 102, recipeId: null, name: 'Merluza', price: 14, qty: 1, tanda: 'Segundos', notas: '', comensal: 'm0'}); addOrderItem(1, 12, 102); const a = grupoCuenta(o); changeOrderItemQty(1, 0, 1); const b = grupoCuenta(o); return [a.slots.m0.suyo, a.resto, b.slots.m0.suyo, b.resto]; });
  assert.deepEqual(r, [14, 14, 28, 14]);
});
await caso('Tomar nota: buscar «caña» con la carta de comida abierta la encuentra; sin cartas activas se dice por qué', async () => {
  const r = await ev(() => { const o = __orden({}); tpvSelectedCartaId = 1; tpvPlatoBusca = 'cana'; const h = document.createElement('div'); h.innerHTML = tpvCartaZonaHtml(o, DB.cartas[0]); const halla = [...h.querySelectorAll('.tp-plato-nom')].map(x => x.textContent); tpvPlatoBusca = ''; addOrderItem(1, 21, 201); const linea = o.items.map(l => l.name);
    const g = [DB.activeCartaIds, DB.activeMenuIds]; DB.activeCartaIds = []; DB.activeMenuIds = []; tpvOrderMobilePane = 'carta'; renderTableOrderModal(1); const vacio = /no hay ninguna carta activa/.test(document.getElementById('modal-box').textContent); [DB.activeCartaIds, DB.activeMenuIds] = g; closeModal(); return {halla, linea, vacio}; });
  assert.deepEqual(r, {halla: ['Caña'], linea: ['Caña'], vacio: true});
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de unidades de la comanda pasaron');
process.exit(fallos ? 1 : 0);
