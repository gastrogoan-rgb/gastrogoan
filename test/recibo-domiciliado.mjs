// GG-122: «recibo domiciliado de proveedores». Una compra a un proveedor se paga por transferencia (hay que acordarse: aviso de
// «factura pendiente») o con recibo domiciliado (el proveedor lo cobra solo: NUNCA aviso de pago pendiente y la previsión de
// tesorería lo ve en la fecha del cargo). Lo anterior (sin forma de pago) sigue igual: recordatorio a 30 días.
// Puerto: PUERTO (por defecto 8950).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const PUERTO = process.env.PUERTO || '8950';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox'], protocolTimeout:30000});
let fallos = 0;
async function caso(nombre, fn){
  try{ await fn(); console.log('✅ ' + nombre); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ⤷ ' + e.message); }
}
const esperar = ms => new Promise(r => setTimeout(r, ms));

const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
const erroresJs = [];
page.on('pageerror', e => erroresJs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'RECDOM001');
await page.reload({waitUntil:'domcontentloaded'});
await esperar(2200);
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.providers = [
    {id:1, nombre:'Transferencias SL', area:'cocina', pago:'Transferencia'},
    {id:2, nombre:'Antiguo SA', area:'cocina'},   // ficha de antes: sin forma de pago ni días de cargo
    {id:3, nombre:'Recibos SA', area:'cocina', pago:'Recibo domiciliado', diasCargo:45},
    {id:4, nombre:'Recibos Sin Dias SA', area:'cocina', pago:'Recibo domiciliado'},
  ];
  DB.ingredients = [{id:10, name:'Harina', category:'Despensa', unit:'kg', supplier:'', price:2, packQty:1, packPrice:2, iva:10, allergens:[], area:'cocina'}];
  DB.stock = {}; DB.recipes = []; DB.purchaseOrders = []; DB.preciosHistorial = [];
  DB.ge.variables = []; DB.ge.fijos = DB.ge.fijos || [];
  window.__pedido = (id, supplier, extra) => ({id, supplier, area:'cocina', estado:'RECIBIDO', date:todayStr(), items:[{ingredientId:10, cantidad:5, cantidadRecibida:5, recibidoCheck:true, precioCompra:2}], ...(extra||{})});
  window.__mas = n => dateStr(new Date(new Date(todayStr()).getTime() + n * 86400000));
});
const q = (fn, ...a) => page.evaluate(fn, ...a);

await caso('Datos de antes (sin forma de pago): la compra deja el recordatorio a 30 días de siempre y SÍ sale como pendiente', async () => {
  const r = await q(() => {
    const o = window.__pedido(501, 'Antiguo SA'); DB.purchaseOrders.push(o);
    registerPedidoComoGastoVariable(o);
    const v = DB.ge.variables.filter(x => x.pedidoId === 501);
    return {n: v.length, fechaPago: v[0].fechaPago, forma: v[0].formaPago, pagada: v[0].pagada, esperada: window.__mas(30),
      pendiente: gvPagoPendiente({...v[0], fechaPago: window.__mas(-1)}), formaCompra: formaPagoCompra(o)};
  });
  assert.equal(r.n, 1); assert.equal(r.fechaPago, r.esperada); assert.equal(r.forma, undefined); assert.equal(r.pagada, false);
  assert.equal(r.pendiente, true); assert.equal(r.formaCompra, 'transferencia');
});

await caso('Proveedor por transferencia: igual, 30 días y con aviso', async () => {
  const r = await q(() => {
    const o = window.__pedido(502, 'Transferencias SL'); DB.purchaseOrders.push(o); registerPedidoComoGastoVariable(o);
    const v = DB.ge.variables.find(x => x.pedidoId === 502);
    return {fechaPago: v.fechaPago, forma: v.formaPago, esperada: window.__mas(30), pend: gvPagoPendiente({...v, fechaPago: window.__mas(-3)})};
  });
  assert.equal(r.fechaPago, r.esperada); assert.equal(r.forma, undefined); assert.equal(r.pend, true);
});

await caso('Proveedor con recibo domiciliado: el gasto lo marca, la fecha es la del cargo (días del proveedor) y NO hay aviso de pago pendiente', async () => {
  const r = await q(() => {
    const o = window.__pedido(503, 'Recibos SA'); DB.purchaseOrders.push(o); registerPedidoComoGastoVariable(o);
    const o2 = window.__pedido(504, 'Recibos Sin Dias SA'); DB.purchaseOrders.push(o2); registerPedidoComoGastoVariable(o2);
    const v = DB.ge.variables.find(x => x.pedidoId === 503), v2 = DB.ge.variables.find(x => x.pedidoId === 504);
    // Aunque el cargo ya hubiera pasado hace semanas, un recibo domiciliado nunca es «pendiente de pagar».
    return {forma: v.formaPago, fechaPago: v.fechaPago, esperada: window.__mas(45), pagada: v.pagada,
      pendFuturo: gvPagoPendiente(v), pendVencido: gvPagoPendiente({...v, fechaPago: window.__mas(-20)}),
      forma2: v2.formaPago, fecha2: v2.fechaPago, esperada2: window.__mas(30)};
  });
  assert.equal(r.forma, 'domiciliado'); assert.equal(r.fechaPago, r.esperada); assert.equal(r.pagada, false);
  assert.equal(r.pendFuturo, false); assert.equal(r.pendVencido, false);
  assert.equal(r.forma2, 'domiciliado'); assert.equal(r.fecha2, r.esperada2, 'sin días configurados, 30');
});

await caso('«Facturas pendientes» y el aviso del Panel NO listan los recibos domiciliados vencidos, y sí las transferencias', async () => {
  const r = await q(() => {
    DB.ge.variables.forEach(v => { if(v.pedidoId) v.fechaPago = window.__mas(-2); });   // todo vencido hace dos días
    openPendingInvoicesModal();
    const html = document.querySelector('.modal-overlay, #modal-root, body').innerText;
    const filas = [...document.querySelectorAll('.modal tbody tr')].map(tr => tr.innerText);
    closeModal();
    return {filas, fuente: avisosDeLaApp.toString().includes('gvPagoPendiente')};
  });
  const txt = r.filas.join('|');
  assert.ok(txt.includes('Antiguo SA') && txt.includes('Transferencias SL'), 'las transferencias y lo antiguo siguen avisando: ' + txt);
  assert.ok(!txt.includes('Recibos SA') && !txt.includes('Recibos Sin Dias SA'), 'los domiciliados no avisan: ' + txt);
  assert.ok(r.fuente, 'el aviso del Panel usa la misma regla');
});

await caso('Un pedido manda sobre el proveedor: domiciliado con fecha de cargo propia, y transferencia aunque el proveedor domicilie', async () => {
  const r = await q(() => {
    const cargo = window.__mas(12);
    const a = window.__pedido(505, 'Transferencias SL', {formaPago:'domiciliado', fechaCargo: cargo}); DB.purchaseOrders.push(a); registerPedidoComoGastoVariable(a);
    const b = window.__pedido(506, 'Recibos SA', {formaPago:'transferencia'}); DB.purchaseOrders.push(b); registerPedidoComoGastoVariable(b);
    const va = DB.ge.variables.find(x => x.pedidoId === 505), vb = DB.ge.variables.find(x => x.pedidoId === 506);
    return {a: [va.formaPago, va.fechaPago, cargo], b: [vb.formaPago, vb.fechaPago, window.__mas(30)]};
  });
  assert.deepEqual(r.a.slice(0, 1), ['domiciliado']); assert.equal(r.a[1], r.a[2]);
  assert.ok(!r.b[0], 'transferencia: sin marca de domiciliado'); assert.equal(r.b[1], r.b[2]);
});

await caso('Cambiar la forma de pago en el pedido ya recibido pone al día sus gastos sin pagar y respeta los pagados', async () => {
  const r = await q(() => {
    const o = window.__pedido(507, 'Transferencias SL'); DB.purchaseOrders.push(o); registerPedidoComoGastoVariable(o);
    const v = DB.ge.variables.find(x => x.pedidoId === 507);
    const o2 = window.__pedido(508, 'Transferencias SL'); DB.purchaseOrders.push(o2); registerPedidoComoGastoVariable(o2);
    const v2 = DB.ge.variables.find(x => x.pedidoId === 508); v2.pagada = true;
    pedidoDetailId = 507; navigate('pedidos'); pedidoDetailId = 507; renderPedidoDetail();
    const cargo = window.__mas(9);
    setPedidoPago('formaPago', 'domiciliado'); setPedidoPago('fechaCargo', cargo);
    const tras = {forma: v.formaPago, fecha: v.fechaPago, cargo, orden: [o.formaPago, o.fechaCargo]};
    pedidoDetailId = 508; setPedidoPago('formaPago', 'domiciliado');
    const pagado = {forma: v2.formaPago, fecha: v2.fechaPago, pagada: v2.pagada};
    pedidoDetailId = 507; setPedidoPago('formaPago', '');   // vuelve a «como el proveedor» (transferencia)
    return {tras, pagado, vuelta: {forma: v.formaPago, fecha: v.fechaPago, esperada: window.__mas(30), cargoOrden: o.fechaCargo}};
  });
  assert.equal(r.tras.forma, 'domiciliado'); assert.equal(r.tras.fecha, r.tras.cargo); assert.deepEqual(r.tras.orden, ['domiciliado', r.tras.cargo]);
  assert.equal(r.pagado.forma, undefined, 'lo ya pagado no se toca'); assert.equal(r.pagado.pagada, true);
  assert.equal(r.vuelta.forma, undefined); assert.equal(r.vuelta.fecha, r.vuelta.esperada); assert.equal(r.vuelta.cargoOrden, undefined);
});

await caso('La hoja del pedido enseña «Pago de esta compra» y solo pide la fecha del cargo si es domiciliado', async () => {
  await q(() => {
    const o = window.__pedido(509, 'Recibos SA'); DB.purchaseOrders.push(o); registerPedidoComoGastoVariable(o);
    navigate('pedidos'); pedidoDetailId = 509; renderPedidoDetail();
  });
  await esperar(200);
  const r = await q(() => ({
    tarjeta: !!document.getElementById('pd-pago'),
    fecha: !!document.getElementById('pd-fecha-cargo'),
    valor: document.getElementById('pd-fecha-cargo') && document.getElementById('pd-fecha-cargo').value,
    sel: document.getElementById('pd-forma-pago').value,
    texto: document.getElementById('pd-pago').innerText,
  }));
  assert.ok(r.tarjeta); assert.ok(r.fecha, 'proveedor domiciliado → pide la fecha'); assert.equal(r.sel, '', 'por defecto, como el proveedor');
  assert.match(r.valor, /^\d{4}-\d\d-\d\d$/); assert.ok(/Recibo domiciliado/.test(r.texto));
  await q(() => { document.getElementById('pd-forma-pago').value = 'transferencia'; document.getElementById('pd-forma-pago').dispatchEvent(new Event('change')); });
  const r2 = await q(() => ({fecha: !!document.getElementById('pd-fecha-cargo'), forma: getPurchaseOrder(509).formaPago}));
  assert.equal(r2.fecha, false, 'por transferencia no hay fecha de cargo'); assert.equal(r2.forma, 'transferencia');
});

await caso('La ficha del proveedor pide «días hasta el cargo» solo con recibo domiciliado y lo guarda', async () => {
  await q(() => { navigate('proveedores'); openProviderModal(3); });
  await esperar(200);
  const r = await q(() => ({vis: getComputedStyle(document.getElementById('prov-dias-cargo-field')).display, valor: document.getElementById('prov-dias-cargo').value}));
  assert.equal(r.vis, 'block'); assert.equal(r.valor, '45');
  await q(() => { const s = document.getElementById('prov-pago'); s.value = 'Transferencia'; s.dispatchEvent(new Event('change')); });
  assert.equal(await q(() => getComputedStyle(document.getElementById('prov-dias-cargo-field')).display), 'none');
  await q(() => { const s = document.getElementById('prov-pago'); s.value = 'Recibo domiciliado'; s.dispatchEvent(new Event('change')); document.getElementById('prov-dias-cargo').value = '60'; });
  await q(async () => { await saveProvider(3); });
  assert.equal(await q(() => DB.providers.find(p => p.id === 3).diasCargo), 60);
  await q(() => { DB.providers.find(p => p.id === 3).diasCargo = 45; });
});

await caso('Gastos Variables muestra «Domiciliado · cargo …» en la fila de esa compra', async () => {
  await q(() => { const d = new Date(); currentFolder = 'gestion'; ownerUnlocked = true; navigate('economia'); GE.tab('variables'); });
  await esperar(500);
  const html = await q(() => document.getElementById('gv-list').innerHTML);
  assert.ok(/Domiciliado · cargo/.test(html), 'chip de recibo domiciliado');
  assert.ok(/Antiguo SA/.test(html));
});

await caso('Previsión de tesorería: los recibos se ven en su fecha de cargo y NO cambian ni lo confirmado ni lo estimado', async () => {
  const r = await q(() => {
    const hoy = new Date();
    // El negocio empezó hace 4 meses: así hay meses completos con actividad para el ritmo de caja.
    const ant = new Date(hoy.getFullYear(), hoy.getMonth() - 4, 10);
    DB.ge.variables.push({id:9000, mes:ant.getMonth(), año:ant.getFullYear(), categoria:'OTROS', proveedor:'Antes SL', importe:10, iva:0, fecha:dateStr(ant), pagada:true});
    const base = GE.bcPrevisionCaja(1000, hoy);
    if(!base) return {sinPrevision: true};
    const antes = JSON.stringify(base.filas.map(f => [f.n, f.conf, f.estim, f.total]));
    const tiene = base.recibos.length;
    // Un recibo más dentro de 20 días y otro dentro de 70 (30: solo el primero; 90: los dos)
    DB.ge.variables.push({id:9001, mes:hoy.getMonth(), año:hoy.getFullYear(), categoria:'OTROS', proveedor:'Recibos SA', importe:100, iva:21, fecha:todayStr(), fechaPago:window.__mas(20), formaPago:'domiciliado', pagada:false, auto:true});
    DB.ge.variables.push({id:9002, mes:hoy.getMonth(), año:hoy.getFullYear(), categoria:'OTROS', proveedor:'Recibos SA', importe:50, iva:0, fecha:todayStr(), fechaPago:window.__mas(70), formaPago:'domiciliado', pagada:false, auto:true});
    DB.ge.variables.push({id:9003, mes:hoy.getMonth(), año:hoy.getFullYear(), categoria:'OTROS', proveedor:'Transfer SL', importe:999, iva:0, fecha:todayStr(), fechaPago:window.__mas(10), pagada:false, auto:true});   // transferencia: no es recibo
    const p = GE.bcPrevisionCaja(1000, hoy);
    // el gasto sumado cambia el ritmo solo si es de un mes pasado; estos son del mes en curso, que no entra en la media
    return {antes, despues: JSON.stringify(p.filas.map(f => [f.n, f.conf, f.estim, f.total])), tiene,
      r30: p.filas[0].recibos, r60: p.filas[1].recibos, r90: p.filas[2].recibos, n30: p.filas[0].recibosN, n90: p.filas[2].recibosN};
  });
  assert.ok(!r.sinPrevision, 'la previsión existe');
  assert.equal(r.antes, r.despues, 'conf/estim/total intactos: los recibos solo se informan');
  assert.ok(r.r30 >= 121 - 1e-6 && r.r30 < 121 + 400, '30 días incluye el recibo de 100 + 21 % (y los anteriores)');
  assert.ok(r.r90 - r.r30 >= 50 - 1e-6, 'a 90 días entra además el de dentro de 70');
  assert.ok(r.n90 >= r.n30 + 1);
});

await caso('La tarjeta «Previsión de tesorería» menciona los recibos domiciliados por pasar', async () => {
  await q(() => { DB.ge.saldoBanco = {importe: 2000, fecha: todayStr()}; currentFolder = 'gestion'; ownerUnlocked = true; navigate('economia'); GE.tab('tesoreria'); });
  await esperar(900);
  const txt = await q(() => (document.getElementById('te-forecast') || {}).innerText || '');
  assert.match(txt, /Recibos domiciliados de proveedores/);
});

assert.deepEqual(erroresJs, [], 'sin errores de JS: ' + erroresJs.join(' | '));
await browser.close();
console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ los casos del recibo domiciliado de proveedores pasaron');
process.exit(fallos ? 1 : 0);
