// LAS CIFRAS DE VENTAS DICEN LO MISMO EN TODAS PARTES (25/12, segunda vuelta). «Ventas hoy» del TPV sumaba los tickets anulados y la propina; el análisis del
// Panel, la clientela y las ventas por camarero sumaban la propina; el margen de un ticket comparaba el total CON IVA con el coste SIN IVA; un asiento de
// plataforma de 5 pedidos contaba como un ticket de 100 €; y lo cobrado a las 00:30 salía como «comida».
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
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'VENCOH01', tenantId: ggBizTenantId('VENCOH01')}));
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
  __hora('2026-07-10T21:00:00');
  DB.recipes = [{id: 7, name: 'Paella', isBase: false, price: 22, priceBase: 20, ivaPct: 10, ingredients: []}]; DB.employees = [{id: 5, name: 'Leo', area: 'sala', active: true}]; DB.clients = [{id: 3, name: 'Ana Ruiz'}]; DB.tables = [{id: 1, name: 'Mesa 1'}]; DB.business.deliveryPlatforms = [{id: 'g', nombre: 'Glovo', activa: true}];
  const v = (id, x) => Object.assign({id, date: '2026-07-10', createdAt: new Date('2026-07-10T20:30:00').toISOString(), tipo: 'mesa', tableId: 1, camareroId: 5, clientId: 3, metodoPago: 'Efectivo', total: 22, items: [{name: 'Paella', recipeId: 7, costeUnitario: 6, price: 22, qty: 1, ivaPct: 10}]}, x);
  DB.sales = [v(1, {total: 25, propina: 3}), v(2, {status: 'anulada', total: 80, items: [{name: 'Cava', price: 80, qty: 1, ivaPct: 21}]}), v(3, {total: 11, descuentoPct: 50}), v(4, {total: 100, tipo: 'delivery', clientId: null, camareroId: null, origen: ORIGEN_PLATAFORMA_MANUAL, pedidosN: 5, plataforma: {nombre: 'Glovo'}, items: [{name: 'Glovo', price: 100, qty: 1, ivaPct: 10}]}), v(5, {createdAt: new Date('2026-07-10T00:30:00').toISOString(), clientId: null, camareroId: null})];
  window.__txt = html => { const d = document.createElement('div'); d.innerHTML = html; return d; };
});
await caso('TPV · «Ventas hoy», tickets y ticket medio: sin anulados, sin propina, y 5 pedidos de Glovo son 5 tickets', async () => {
  const r = await ev(() => { const d = __txt(renderTpvKpis()); return {v: [...d.querySelectorAll('.tp-cifra-v')].slice(0, 3).map(x => x.textContent), igual: d.querySelector('.tp-cifra-v').textContent === fmtMoney(salesTotalForDate('2026-07-10'))}; });
  assert.deepEqual(r.v.map(x => x.replace(/\s/g, ' ')), ['155,00 €', '8', '19,38 €']); assert.ok(r.igual);
});
await caso('TPV · lista de hoy: el margen va sin IVA ni propina, con descuento, y un ticket anulado se ve como tal', async () => {
  const r = await ev(() => { openTodaySalesModal(); const f = [...document.querySelectorAll('#modal-box tbody tr')].map(tr => [...tr.children].slice(1, 4).map(td => td.textContent.trim().replace(/\s+/g, ' '))); closeModal(); return f; });
  assert.deepEqual(r.map(x => x[2]), ['14,00 €', '—', '4,00 €', '—', '14,00 €']); assert.ok(/anulada/.test(r[3][0]));
});
await caso('Camarero, cliente y Panel: los tres suman lo mismo que la caja, sin propina ni anulados; las 00:30 son cena', async () => {
  const r = await ev(() => { DP.analisis = DP.clientela = null; dpInicializar(); const D = dpClientelaDatos(2026, 6), st = computeClientStatsFromSales(clientSales(DB.clients[0])); document.body.insertAdjacentHTML('beforeend', '<div id="dp-analisis" class="__a"></div>'); dpAnalisisPintar(); const an = [...document.querySelectorAll('.__a .dp-k-v')].slice(0, 3).map(x => x.textContent.replace(/\s/g, ' ')); document.querySelector('.__a').remove();
    return {camarero: camareroSalesInRange(5, ['2026-07-10']), cliente: st.total, mes: salesTotalForMonth(2026, 6), clientela: D.total, medio: D.ticketGlobal, delivery: D.canal.delivery, franja: [D.franja.comida.n, D.franja.cena.n], an}; });
  assert.deepEqual(r, {camarero: {count: 2, total: 33}, cliente: 33, mes: 155, clientela: 155, medio: 155 / 8, delivery: {n: 5, t: 100}, franja: [0, 8], an: ['155,00 €', '8', '19,38 €']});
});
await caso('Sin errores de JavaScript', async () => { assert.deepEqual(errs, []); });
await nav.close();
if(fallos){ console.log(`\n${fallos} caso(s) en rojo`); process.exit(1); }
console.log('\nVentas coherentes: todos los casos pasaron');
