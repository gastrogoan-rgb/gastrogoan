// COMPRAS QUE NO SE REESCRIBEN (25/12, segunda vuelta de la auditoría): los totales de un pedido recibido no cambian con el precio de hoy, corregir una cantidad
// no mueve el gasto de mes ni lo da por impagado, los abonos de una factura cuentan y la misma factura no entra dos veces sin avisar.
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
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'COMPRA01', tenantId: ggBizTenantId('COMPRA01')}));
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
await ev(() => { window.isOwnerSession = () => true; window.__avisos = []; window.__di = true; window.confirmModal = async m => { __avisos.push(m); return __di; };
  window.__cerrado = ''; window.geIsDateClosed = f => !!__cerrado && f.startsWith(__cerrado);
  window.__base = () => { editUnlocked = true; __avisos.length = 0; __di = true; __cerrado = ''; DB.ge = DB.ge || {}; DB.ge.config = DB.ge.config || {}; DB.ge.variables = []; DB.stock = []; DB.stockLog = []; DB.preciosHistorial = [];
    DB.ingredients = [{id: 1, name: 'Tomate', price: 2, unit: 'kg', iva: 4, supplier: 'PROV', area: 'cocina'}, {id: 2, name: 'Cerveza barril', price: 60, unit: 'ud', iva: 21, supplier: 'PROV', area: 'cocina', category: 'Bebidas'}];
    DB.providers = [{id: 1, nombre: 'PROV', envioTipo: 'fijo', envioCoste: 10}]; __hora('2026-11-20T10:00:00');
    DB.purchaseOrders = [{id: 5, supplier: 'PROV', date: '2026-11-20', estado: 'ENVIADO', items: [{ingredientId: 1, cantidad: 100, cantidadRecibida: null, recibidoQty: 100, recibidoCheck: true}], area: 'cocina'}]; pedidoDetailId = 5; };
  window.__v = () => DB.ge.variables.map(v => [v.categoria, v.importe, v.fecha, v.mes, v.pagada].join('|'));
  window.__fac = (lineas, mas) => { const f = lfNormalizar({proveedor: 'PROV', nif: 'B1', numFactura: 'F-10', fecha: '2026-11-22', lineas, ...(mas || {})}); lfCasarLineas(f); lfEstado = f; lfAbrirVentana(); lfPintarRevision(); return f; }; });

await caso('El total de un pedido recibido no cambia cuando sube el precio del producto ni el envío del proveedor, y cuadra con el gasto', async () => {
  const r = await ev(async () => { __base(); await changePedidoEstado('RECIBIDO'); const o = DB.purchaseOrders[0], antes = pedidoTotalConIva(o); DB.ingredients[0].price = 3; DB.providers[0].envioCoste = 25;
    const d = document.createElement('div'); d.innerHTML = renderPedidoIvaBreakdownHtml(o, true); const n = x => Math.round(x * 100) / 100;
    return {antes: n(antes), despues: n(pedidoTotalConIva(o)), ficha: d.querySelector('.pd-total b').textContent, gasto: n(DB.ge.variables.reduce((s, v) => s + v.importe * (1 + v.iva / 100), 0))}; });
  assert.equal(r.antes, 220.1); assert.equal(r.despues, 220.1); assert.equal(r.gasto, 220.1); assert.match(r.ficha, /^220,10/);
});
await caso('Corregir una cantidad recibida conserva el mes, la fecha y el pago del gasto; con el mes cerrado no toca nada', async () => {
  const r = await ev(async () => { __base(); await changePedidoEstado('RECIBIDO'); DB.ge.variables.forEach(v => { v.pagada = true; }); const fp = DB.ge.variables[0].fechaPago; __hora('2026-12-16T13:00:00');
    setRecepcionQty(0, '90'); const uno = __v(), mismoPago = DB.ge.variables[0].fechaPago === fp, st = getStockEntry(1).qty; __cerrado = '2026-11'; setRecepcionQty(0, '10'); return {uno, mismoPago, st, dos: __v(), st2: getStockEntry(1).qty}; });
  assert.deepEqual(r.uno, ['MATERIA PRIMA|180|2026-11-20|10|true', 'OTROS|10|2026-11-20|10|true']); assert.ok(r.mismoPago); assert.equal(r.st, 90); assert.deepEqual(r.dos, r.uno); assert.equal(r.st2, 90);
});
await caso('Los abonos (envases, género devuelto) restan: el gasto es lo que se paga, no la suma de lo positivo', async () => {
  const r = await ev(async () => { __base(); DB.purchaseOrders = []; const f = __fac([{descripcion: 'TOMATE', cantidad: 10, unidad: 'kg', precioUnitario: 2, ivaPct: 4, total: 20}, {descripcion: 'TOMATE devuelto', cantidad: -2, unidad: 'kg', precioUnitario: 2, ivaPct: 4, total: -4},
      {descripcion: 'Abono envases', cantidad: -1, unidad: 'ud', precioUnitario: 30, ivaPct: 21, total: -30}], {base: -14}); f.lineas[2].ingredientId = null; f.stock = true; await lfGuardar(); return {v: DB.ge.variables.map(v => [v.iva, v.importe]), st: getStockEntry(1).qty, avisos: __avisos.length}; });
  assert.deepEqual(r, {v: [[4, 16], [21, -30]], st: 8, avisos: 0});
});
await caso('La misma factura dos veces, o la de un pedido que ya generó su gasto, avisa antes de contar doble; si dice que no, no se guarda', async () => {
  const L = [{descripcion: 'TOMATE', cantidad: 100, unidad: 'kg', precioUnitario: 2, ivaPct: 4, total: 200}];
  const r = await p.evaluate(async L => { __base(); await changePedidoEstado('RECIBIDO'); __avisos.length = 0; __di = false; __fac(L); await lfGuardar(); const porPedido = {n: DB.ge.variables.length, aviso: __avisos[0] || '', sigue: !!document.getElementById('lf-guardar')};
    __di = true; await lfGuardar(); const n1 = DB.ge.variables.length; __avisos.length = 0; __di = false; __fac(L, {numFactura: 'f 10'}); await lfGuardar(); const rep = {n: DB.ge.variables.length - n1, aviso: __avisos[0] || ''};
    __avisos.length = 0; __di = true; __fac([{descripcion: 'TOMATE', cantidad: 5, unidad: 'kg', precioUnitario: 2, ivaPct: 4, total: 10}], {numFactura: 'F-11'}); await lfGuardar(); return {porPedido, rep, otra: __avisos.length}; }, L);
  assert.equal(r.porPedido.n, 2); assert.match(r.porPedido.aviso, /contará doble/); assert.ok(r.porPedido.sigue); assert.equal(r.rep.n, 0); assert.match(r.rep.aviso, /ya está apuntada/); assert.equal(r.otra, 0);
});
await caso('Apuntar una factura atrasada no devuelve el producto al precio viejo; en orden, cada una lo actualiza', async () => {
  const r = await ev(async () => { __base(); DB.purchaseOrders = []; __hora('2026-12-16T13:00:00'); const L = (p) => [{descripcion: 'TOMATE', cantidad: 10, unidad: 'kg', precioUnitario: p, ivaPct: 4, total: p * 10}]; const out = [];
    __fac(L(2.5), {numFactura: 'A1', fecha: '2026-12-01'}); await lfGuardar(); out.push(DB.ingredients[0].price); __fac(L(2.8), {numFactura: 'A2', fecha: '2026-12-10'}); await lfGuardar(); out.push(DB.ingredients[0].price);
    __fac(L(2.1), {numFactura: 'A0', fecha: '2026-11-05'}); out.push(!!document.querySelector('.lf-posterior')); await lfGuardar(); out.push(DB.ingredients[0].price); return out; });
  assert.deepEqual(r, [2.5, 2.8, true, 2.8]);
});
await caso('Sin errores de página', async () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ todos los casos de compras pasaron');
process.exit(fallos ? 1 : 0);
