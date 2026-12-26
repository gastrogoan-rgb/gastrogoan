// 25/12. RESTAURAR UNA COPIA, la parte que se decide sin nube: qué vuelve, qué se queda y qué no se toca (copiaFundir, js/app.js). Con dos aparatos y Firebase de verdad:
// test/emulador/recuperar-borrado.mjs (antes no se recuperaba nada: la nube, con los datos rotos, ganaba al reconectar).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const nav = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox'], headless:true});
let fallos = 0; async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esp = ms => new Promise(r => setTimeout(r, ms));
const p = await nav.newPage(); await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: 390, height: 844});
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.setRequestInterception(true); p.on('request', r => /localhost|127\.0\.0\.1|^data:|^blob:/.test(r.url()) ? r.continue() : r.abort());
await p.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'}); await esp(1500);
await p.evaluate(async () => { await dbReadyPromise; ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  window.__A = () => Object.assign(defaultData(), {license: {code: 'A', tenantId: 'local-a'}, clients: [{id: 1, name: 'Ana', points: 8, marketingConsent: false}, {id: 2, name: 'Borrado', erasedAt: '2026-12-01T10:00:00.000Z', phone: ''}, {id: 9, name: 'Nuevo'}],
    recipes: [{id: 1, name: 'Arroz', price: 1}], employees: [{id: 1, name: 'Leo', pin: '7777', active: false}], tables: [{id: 1, name: 'M1', qrToken: 'token-de-ahora-123456'}], sales: [{id: 'v2', date: '2026-12-20', total: 5, clientId: null}, {id: 'v1', date: '2026-12-10', total: 9, clientId: null, status: 'anulada'}],
    borrados: {'giftVouchers:7': 5}, stock: {1: {qty: 0, min: 1}, 2: {qty: 4, min: 1}}, business: Object.assign(defaultData().business, {name: 'Bar', pin: '4321', pinSet: true, archivadoHasta: '2025-01-01', repartoMonederos: {x: 1}, ownFirebase: {databaseURL: 'mia'}, facturaCounter: 40})});
  window.__C = () => Object.assign(defaultData(), {license: {code: 'A', tenantId: 'local-a'}, clients: [{id: 1, name: 'Ana Ruiz', points: 2, marketingConsent: true}, {id: 2, name: 'Pepe', phone: '600111222'}, {id: 3, name: 'Cris'}],
    recipes: [{id: 1, name: 'Arroz', price: 12}, {id: 2, name: 'Sopa', price: 8}], employees: [{id: 1, name: 'Leo M.', pin: '1111', active: true}], tables: [{id: 1, name: 'M1', qrToken: 'token-viejo'}], sales: [{id: 'v1', date: '2026-12-10', total: 9, clientId: 3}, {id: 'vv', date: '2024-05-01', total: 3}],
    giftVouchers: [{id: 7, saldo: 50}], tpvOrders: [{id: 5, status: 'abierta'}], reservations: [{id: 1, clientId: 2, clientName: 'Pepe', date: '2026-12-11'}, {id: 2, clientId: 3, clientName: 'Cris', date: '2026-12-11'}], stock: {1: {qty: 30, min: 2}},
    business: Object.assign(defaultData().business, {name: 'Bar', description: 'buena', pin: '0000', pinSet: true, ownFirebase: {databaseURL: 'vieja'}, repartoMonederos: {}, facturaCounter: 12})}); });
const funde = () => p.evaluate(() => { const a = __A(), c = __C(), antes = JSON.stringify(a), r = copiaFundir(a, c); return Object.assign(r, {intacto: JSON.stringify(a) === antes}); });
await caso('Las fichas vuelven a la copia, lo borrado reaparece y lo creado después se queda', async () => {
  const r = await funde(); assert.equal(r.intacto, true);
  assert.deepEqual(r.db.recipes.map(x => x.name + x.price), ['Arroz12', 'Sopa8']); assert.deepEqual(r.db.clients.map(c => c.id).sort(), [1, 2, 3, 9]); assert.equal(r.db.clients.find(c => c.id === 1).name, 'Ana Ruiz');
  assert.deepEqual(r.db.stock, {1: {qty: 30, min: 2}, 2: {qty: 4, min: 1}}); assert.equal(r.db.business.description, 'buena');
});
await caso('Lo de ahora manda en el dinero y los movimientos: ventas posteriores, anulaciones, vales anulados y mesas', async () => {
  const {db, resumen} = await funde();
  assert.deepEqual(db.sales.map(s => s.id).sort(), ['v1', 'v2'], 'no debe volver una venta archivada ni perderse la nueva'); assert.equal(db.sales.find(s => s.id === 'v1').status, 'anulada');
  assert.deepEqual(db.giftVouchers || [], []); assert.deepEqual(db.tpvOrders, []); assert.equal(db.business.facturaCounter, 40); assert.deepEqual(db.business.repartoMonederos, {x: 1}); assert.equal(resumen.siguen, 1);
});
await caso('No se tocan accesos ni la nube: PIN del dueño y del empleado, empleado de baja, QR de mesa, Firebase', async () => {
  const {db} = await funde(); assert.equal(db.business.pin, '4321'); assert.equal(db.business.ownFirebase.databaseURL, 'mia');
  const e = db.employees[0]; assert.deepEqual([e.name, e.pin, e.active], ['Leo M.', '7777', false]); assert.equal(db.tables[0].qrToken, 'token-de-ahora-123456');
});
await caso('Protección de datos: quien pidió borrarse no vuelve (ni su reserva) y quien se dio de baja de la publicidad sigue de baja', async () => {
  const {db} = await funde(); assert.equal(db.clients.find(c => c.id === 2).name, 'Borrado'); assert.ok(!db.reservations.some(r => r.clientId === 2)); assert.equal(db.clients.find(c => c.id === 1).marketingConsent, false); assert.equal(db.clients.find(c => c.id === 1).points, 8);
});
await caso('El cliente que vuelve recupera sus ventas (al borrarlo se quedaron sin dueño)', async () => { const {db} = await funde(); assert.equal(db.sales.find(s => s.id === 'v1').clientId, 3); });
await caso('En un negocio recién dado de alta entra la copia entera, sin los ingredientes de muestra ni la licencia de la copia', async () => {
  const r = await p.evaluate(() => { const a = Object.assign(defaultData(), {license: {tenantId: 'nuevo'}, ingredients: [{id: 500, name: 'Muestra'}], business: Object.assign(defaultData().business, {ownFirebase: {databaseURL: 'nueva'}})}); const c = __C(); c.license.tenantId = 'viejo'; c.ingredients = [{id: 1, name: 'Sal'}]; const {db} = copiaFundir(a, c);
    return {ing: db.ingredients.map(i => i.name).join(), lic: db.license.tenantId, fb: db.business.ownFirebase.databaseURL, pin: db.business.pin, ventas: db.sales.length, mesas: db.tpvOrders.length}; });
  assert.deepEqual(r, {ing: 'Sal', lic: 'nuevo', fb: 'nueva', pin: '0000', ventas: 2, mesas: 1});
});
await caso('La ventana dice qué va a pasar antes de confirmar, cabe en el móvil, y la copia de otro negocio se rechaza', async () => {
  const r = await p.evaluate(() => { const a = __A(); Object.keys(a).forEach(k => { DB[k] = a[k]; }); openConfirmRestoreBackupModal(__C()); const m = document.getElementById('modal-box'); const n = [...m.querySelectorAll('#restore-resumen strong')].map(x => +x.textContent), ancho = m.scrollWidth <= m.clientWidth + 1; closeModal();
    const c = __C(); c.license.tenantId = 'otro'; window._pendingRestoreBackup = null; openConfirmRestoreBackupModal(c); return {n, ancho, otro: !!window._pendingRestoreBackup}; });
  // vuelven: receta 2, cliente 3 y la reserva 2 · cambian: receta 1, cliente 1 y empleado 1 · se conserva: la venta v2
  assert.deepEqual(r, {n: [3, 3, 1], ancho: true, otro: false});
});
await caso('Lo recuperado viaja como «ha vuelto» y un segundo borrado vuelve a mandar', async () => {
  const r = await p.evaluate(() => { const m = {'clients:1': 1000}; DB.borrados = m; const base = Date.now(); m['clients:1'] = base; const a = hayLapida('clients', 1); lapidaAnotarVuelta(m, 'clients:1'); const b = hayLapida('clients', 1); DB.borrados = mergeLapidas(DB.borrados, {'clients:1': base}); const c = hayLapida('clients', 1); lapidaAnotarBorrado(DB.borrados, 'clients:1'); const d = hayLapida('clients', 1);
    DB.borrados = {'ge_variables:7': base}; const e = hayLapida('ge.variables', 7); return [a, b, c, d, e]; });
  assert.deepEqual(r, [true, false, false, true, true]);
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...new Set(errs)], []));
await nav.close(); console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ restaurar copia'); process.exit(fallos ? 1 : 0);
