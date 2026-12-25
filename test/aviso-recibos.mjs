// GG-126 · AVISO DE RECIBOS: un gasto fijo con «Día de pago» y «Avisar N días antes», o una compra con vencimiento, avisa en la campana
// cuando faltan N días (o el día del cargo, si está domiciliado). Reloj CONGELADO en miércoles 14/10/2026 12:00 (y movido a mano en cada caso):
// sin fecha fija esta prueba dependería del día en que se corra. Cuentas hechas a mano; falla sin el arreglo (avisosRecibos no existe).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const RELOJ = `(() => { const R = Date; let fijo = new R('2026-10-14T12:00:00').getTime(); function F(...a){ if(!(new.target)) return new R(fijo).toString(); if(a.length === 0) return new R(fijo); return new R(...a); } F.prototype = R.prototype; F.now = () => fijo; F.UTC = R.UTC; F.parse = R.parse; window.Date = F; window.__ahora = s => { fijo = new R(s).getTime(); }; })();`;

const page = await browser.newPage(); await page.setViewport({width: 1280, height: 900});
page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
await page.evaluateOnNewDocument(RELOJ);
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'RECIBO01', tenantId: ggBizTenantId('RECIBO01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_backup_reminder_day', '2026-10-14');
});
await page.reload({waitUntil:'domcontentloaded'}); await w(2000);
await page.evaluate(async () => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.sales = [{id:'s1', date:'2026-09-01', createdAt:'2026-09-01T14:00:00', total:110, subtotal:110, tipo:'mesa', items:[{name:'Menú', price:110, qty:1, ivaPct:10}], pagos:[{metodoPago:'Efectivo', amount:110}]}];
  DB.ge = DB.ge || {}; DB.ge.fijos = []; DB.ge.variables = []; DB.ge.fijosLog = []; DB.ge.capex = [];
  DB.vacationRequests = []; DB.turnoSwapRequests = []; DB.reservations = []; DB.tpvOrders = []; DB.purchaseOrders = [];
  saveDB();
});
const fijo = (id, nombre, extra) => ({id, nombre, importe: 1000, iva: 21, categoria: 'FIJOS', periodicidadMeses: 1, ...extra});
const sembrar = (fijos, variables, ventas) => page.evaluate((f, v, s) => {
  DB.ge.fijos = f; DB.ge.variables = v; if(s) DB.sales = s; geInicioCache = null;
}, fijos, variables, ventas || null);
const ahora = s => page.evaluate(s => { window.__ahora(s); geInicioCache = null; }, s);
const recibos = () => page.evaluate(() => avisosRecibos().map(a => ({id: a.id, label: a.label.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(), warn: a.warn, ocultable: a.ocultable, soloDueno: a.soloDueno, campana: a.campana})));

await caso('Un gasto con día de pago y «avisar 3 días antes» avisa a 2 días del pago, con el importe CON IVA (1.000 + 21 % = 1.210 €)', async () => {
  await sembrar([
    fijo(1, 'ALQUILER', {diaPago: 16, avisoDias: 3}),
    fijo(2, 'LUZ', {diaPago: 20, avisoDias: 3}),                      // faltan 6 días: aún no
    fijo(3, 'GESTORIA', {diaPago: 16}),                              // gasto de antes de este cambio: sin campo = no avisa
    fijo(4, 'SEGURO ANTIGUO', {diaPago: 16, avisoDias: null}),       // vaciado a propósito = sin aviso
    fijo(5, 'SIN DIA', {avisoDias: 3}),                              // sin día de pago no hay de qué avisar
  ], []);
  const r = await recibos();
  assert.equal(r.length, 1, JSON.stringify(r));
  assert.equal(r[0].id, 'recibo:1:2026-10-16');
  assert.match(r[0].label, /ALQUILER/); assert.match(r[0].label, /1\.210,00/); assert.match(r[0].label, /vence en 2 días/);
  assert.equal(r[0].campana && r[0].soloDueno && r[0].ocultable, true, 'debe salir en la campana, solo propietario y con «Visto»');
});
await caso('El día del pago dice «vence hoy» (en rojo) y al pasar el día el aviso caduca solo', async () => {
  await ahora('2026-10-16T09:00:00');
  let r = await recibos(); assert.equal(r.length, 1); assert.match(r[0].label, /vence hoy/); assert.equal(r[0].warn, true);
  await ahora('2026-10-17T09:00:00');
  r = await recibos(); assert.ok(!r.some(x => x.id.startsWith('recibo:1:')), 'al día siguiente el alquiler ya no debe avisar: ' + JSON.stringify(r));   // (la luz del 20 sí entra: faltan 3)
});
await caso('Faltan exactamente N días: avisa; N+1: no', async () => {
  await ahora('2026-10-13T09:00:00'); assert.equal((await recibos()).length, 1);   // 3 días
  await ahora('2026-10-12T09:00:00'); assert.equal((await recibos()).length, 0);   // 4 días
});
await caso('Respeta la periodicidad: un seguro trimestral con factura en noviembre avisa a 3 días el 30/10 y el de diciembre no', async () => {
  await sembrar([
    fijo(10, 'SEGURO NOV', {periodicidadMeses: 3, mesPago: 11, diaPago: 2, avisoDias: 3}),   // nov, feb, may, ago
    fijo(11, 'SEGURO DIC', {periodicidadMeses: 3, mesPago: 12, diaPago: 2, avisoDias: 3}),   // dic, mar…
    fijo(12, 'ALQUILER', {diaPago: 16, avisoDias: 3}),
  ], []);
  await ahora('2026-10-30T09:00:00');
  const r = await recibos();
  assert.deepEqual(r.map(x => x.id), ['recibo:10:2026-11-02'], JSON.stringify(r));     // el alquiler del 16/11 está a 17 días
  assert.match(r[0].label, /vence en 3 días/);
  await ahora('2026-10-14T12:00:00');
  assert.equal((await recibos()).length, 1, 'el 14/10 solo el alquiler del 16: los seguros trimestrales de nov/dic no tocan este mes');
  assert.equal((await recibos())[0].id, 'recibo:12:2026-10-16');
});
await caso('Un día 31 en un mes de 30 días vence el 30', async () => {
  await sembrar([fijo(20, 'CUOTA', {diaPago: 31, avisoDias: 3})], []);
  await ahora('2026-11-28T09:00:00');
  const r = await recibos(); assert.equal(r.length, 1, JSON.stringify(r)); assert.equal(r[0].id, 'recibo:20:2026-11-30'); assert.match(r[0].label, /vence en 2 días/);
});
await caso('No avisa de un negocio que aún no tiene ningún dato (el primer dato es de DESPUÉS del mes en curso)', async () => {
  await ahora('2026-10-14T12:00:00');
  await sembrar([fijo(30, 'ALQUILER', {diaPago: 16, avisoDias: 3})], [], [{id:'s9', date:'2026-12-01', createdAt:'2026-12-01T14:00:00', total:11, subtotal:11, tipo:'mesa', items:[{name:'x', price:11, qty:1, ivaPct:10}], pagos:[{metodoPago:'Efectivo', amount:11}]}]);
  assert.equal((await recibos()).length, 0);
  await sembrar([fijo(30, 'ALQUILER', {diaPago: 16, avisoDias: 3})], [], [{id:'s1', date:'2026-09-01', createdAt:'2026-09-01T14:00:00', total:110, subtotal:110, tipo:'mesa', items:[{name:'Menú', price:110, qty:1, ivaPct:10}], pagos:[{metodoPago:'Efectivo', amount:110}]}]);
  assert.equal((await recibos()).length, 1, 'con datos de septiembre sí avisa');
});
const compra = (id, extra) => ({id, categoria: 'OTROS', proveedor: 'DISTRIBUIDORA PEPE', importe: 200, iva: 21, fecha: '2026-10-01', mes: 9, año: 2026, ...extra});
await caso('Compra con vencimiento y aviso: avisa a su tiempo (200 + 21 % = 242 €); pagada, sin aviso o ya vencida, no', async () => {
  await sembrar([], [
    compra(100, {fechaPago: '2026-10-16', avisoDias: 3, pagada: false}),
    compra(101, {fechaPago: '2026-10-16', avisoDias: 3, pagada: true}),
    compra(102, {fechaPago: '2026-10-16'}),                                 // vencimiento de un pedido recibido (sin aviso pedido): no avisa de antemano
    compra(103, {fechaPago: '2026-10-10', avisoDias: 3, pagada: false}),    // vencida: la cuenta «facturas vencidas», aquí no se duplica
    compra(104, {fechaPago: '2026-10-25', avisoDias: 3, pagada: false}),    // aún lejos
    compra(105, {fechaPago: '2026-10-16', avisoDias: 3, pagada: false, anulado: true}),
  ]);
  const r = await recibos();
  assert.deepEqual(r.map(x => x.id), ['venc:100:2026-10-16'], JSON.stringify(r));
  assert.match(r[0].label, /DISTRIBUIDORA PEPE/); assert.match(r[0].label, /242,00/); assert.match(r[0].label, /vence en 2 días/);
});
await caso('Un recibo domiciliado avisa SOLO el día del cargo, sin pedir pagar (aunque no lleve «avisar N días»)', async () => {
  await sembrar([], [
    compra(110, {fechaPago: '2026-10-14', formaPago: 'domiciliado', pagada: false}),
    compra(111, {fechaPago: '2026-10-15', formaPago: 'domiciliado', pagada: false}),     // mañana: aún no
    compra(112, {fechaPago: '2026-10-13', formaPago: 'domiciliado', pagada: false}),     // ayer: ya se cobró
  ]);
  const r = await recibos();
  assert.deepEqual(r.map(x => x.id), ['cargo:110:2026-10-14'], JSON.stringify(r));
  assert.match(r[0].label, /Hoy se cobra/); assert.match(r[0].label, /242,00/); assert.match(r[0].label, /no hay que pagarlo/);
  assert.equal(r[0].warn, false);
  // y el de «pagar» de facturas vencidas NO lo cuenta (gvPagoPendiente excluye los domiciliados)
  assert.equal(await page.evaluate(() => gastosVariablesActivos().filter(v => gvPagoPendiente(v)).length), 0);
});
await caso('Datos antiguos (sin ningún campo nuevo) no cambian nada: cero avisos de recibos', async () => {
  await sembrar([fijo(40, 'ALQUILER', {diaPago: 16}), fijo(41, 'LUZ', {})], [compra(120, {}), compra(121, {fechaPago: '2026-10-16', pagada: false})]);
  assert.equal((await recibos()).length, 0);
});
await caso('Sale en la campana del propietario con «Visto»; «Visto» apaga ESTE recibo y no el del mes siguiente', async () => {
  await sembrar([fijo(50, 'ALQUILER', {diaPago: 16, avisoDias: 3})], []);
  await page.evaluate(() => { isPastTodayClosingTime = () => false; avisosPintar(); }); await w(400);
  const filas = () => page.evaluate(() => [...document.querySelectorAll('#avisos-cuerpo .av-fila')].map(f => f.innerText.replace(/\s+/g, ' ').trim()));
  await page.evaluate(() => toggleAvisosPanel()); await w(300);
  let f = await filas(); assert.ok(f.some(x => /ALQUILER/.test(x) && /vence en 2 días/.test(x) && /Visto/.test(x)), JSON.stringify(f));
  await page.evaluate(() => avisosMarcarVisto('recibo:50:2026-10-16', 1)); await w(300);
  f = await filas(); assert.ok(!f.some(x => /ALQUILER/.test(x)), 'tras «Visto» no debe seguir: ' + JSON.stringify(f));
  await ahora('2026-11-14T12:00:00'); await page.evaluate(() => avisosPintar()); await w(300);
  f = await filas(); assert.ok(f.some(x => /ALQUILER/.test(x) && /vence en 2 días/.test(x)), 'el de noviembre debe volver a salir: ' + JSON.stringify(f));
  await page.evaluate(() => toggleAvisosPanel());
  await ahora('2026-10-14T12:00:00');
});
await caso('También sale en «Hoy — Atención» del Panel (misma lista) y el texto con nombres raros va escapado', async () => {
  await sembrar([fijo(60, '<b>X</b> & CIA', {diaPago: 16, avisoDias: 3})], []);
  const html = await page.evaluate(() => { navigate('dashboard'); return document.getElementById('dashboard-attention').innerHTML; });
  await w(600);
  const h2 = await page.evaluate(() => document.getElementById('dashboard-attention').innerHTML);
  assert.ok(/vence en 2 días/.test(h2), 'no sale en el Panel');
  assert.ok(!/<b>X<\/b>/.test(h2) && /&lt;b&gt;X&lt;\/b&gt;/.test(h2), 'el nombre debe ir escapado');
});

/* ── Formularios ── */
await caso('Gasto fijo NUEVO: «Avisar N días antes» nace con 3; se guarda; vaciarlo guarda sin aviso; uno antiguo se abre vacío', async () => {
  await sembrar([], []);
  const v1 = await page.evaluate(() => { GE.tab('fijos'); GE.newGF('FIJOS'); return document.getElementById('gf-f-aviso').value; });
  assert.equal(v1, '3');
  await page.evaluate(() => {
    document.getElementById('gf-f-nombre').value = 'Alquiler local'; document.getElementById('gf-f-importe').value = '800';
    document.getElementById('gf-f-dia').value = '5'; document.getElementById('gf-f-iva').value = '21';
    GE.saveGF();
  }); await w(300);
  let g = await page.evaluate(() => DB.ge.fijos[0]);
  assert.equal(g.avisoDias, 3); assert.equal(g.diaPago, 5);
  await page.evaluate(() => { GE.editGF(DB.ge.fijos[0].id); document.getElementById('gf-f-aviso').value = ''; GE.saveGF(); }); await w(300);
  g = await page.evaluate(() => DB.ge.fijos[0]); assert.equal(g.avisoDias, null);
  const vacio = await page.evaluate(() => { delete DB.ge.fijos[0].avisoDias; GE.editGF(DB.ge.fijos[0].id); return document.getElementById('gf-f-aviso').value; });
  assert.equal(vacio, '', 'abrir un gasto antiguo no debe encender el aviso');
  await page.evaluate(() => closeModal());
});
await caso('Compra nueva con vencimiento: guarda fechaPago, aviso y pagada:false; domiciliada guarda la marca; sin vencimiento no guarda nada de esto', async () => {
  await sembrar([], []);
  const llenar = (venc, aviso, dom) => page.evaluate((venc, aviso, dom) => {
    GE.tab('variables'); GE.newGV();
    document.getElementById('gv-f-prov').value = 'Makro'; document.getElementById('gv-f-imp').value = '100'; document.getElementById('gv-f-iva').value = '21';
    document.getElementById('gv-f-fecha').value = '2026-10-10';
    if(venc) document.getElementById('gv-f-venc').value = venc;
    document.getElementById('gv-f-aviso').value = aviso; document.getElementById('gv-f-domic').checked = dom;
    GE.saveGV();
  }, venc, aviso, dom);
  assert.equal(await page.evaluate(() => { GE.newGV(); const v = document.getElementById('gv-f-aviso').value; closeModal(); return v; }), '3');
  await llenar('2026-10-20', '5', false); await w(300);
  await llenar('2026-10-21', '3', true); await w(300);
  await llenar('', '3', true); await w(300);
  const vs = await page.evaluate(() => DB.ge.variables.map(v => ({fechaPago: v.fechaPago, avisoDias: v.avisoDias, pagada: v.pagada, formaPago: v.formaPago})));
  assert.equal(vs.length, 3);
  const j = x => JSON.stringify(x);
  assert.equal(j(vs[0]), j({fechaPago: '2026-10-20', avisoDias: 5, pagada: false}));
  assert.equal(j(vs[1]), j({fechaPago: '2026-10-21', avisoDias: 3, pagada: false, formaPago: 'domiciliado'}));
  assert.equal(j(vs[2]), j({}), 'sin vencimiento no se guarda nada de esto');
});
await caso('«Marcar pagada» en el ⋯ de una compra con vencimiento apaga su aviso', async () => {
  await sembrar([], [compra(200, {fechaPago: '2026-10-16', avisoDias: 3, pagada: false})]);
  assert.equal((await recibos()).length, 1);
  await page.evaluate(() => { GE.tab('variables'); GE.marcarPagadaGV(200); }); await w(300);
  assert.equal(await page.evaluate(() => DB.ge.variables[0].pagada), true);
  assert.equal((await recibos()).length, 0);
});
await caso('Sin errores de página', async () => { assert.deepEqual(page.errs, []); });

await browser.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien: aviso de recibos');
process.exit(fallos ? 1 : 0);
