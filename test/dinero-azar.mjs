// COBROS AL AZAR (25/12, auditoría): cientos de cuentas hechas por la app como las haría un camarero —platos de varios precios e IVA, 2×1, combo, descuento,
// propina, una parte ya pagada por el móvil, vale regalo, efectivo, tarjeta, mixto, a partes iguales y plato a plato— y se comprueba SIEMPRE lo mismo:
//   · total de la venta = lo consumido − descuento + propina, y lo que suman los pagos es ese total, al céntimo;
//   · las líneas de la venta suman lo consumido, y base + IVA de cada tipo es lo cobrado por la comida;
//   · ningún número de ticket repetido ni saltado, el vale baja lo que se usó, el stock baja lo que se vendió;
//   · el cierre de caja suma lo mismo que las ventas y Ventas / Cuenta de Resultados también.
// GG_CASOS=400 (por defecto 120) · GG_SEMILLA=7 repite otra secuencia. Puerto: GG_PUERTO (8950).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.GG_PUERTO || 8950, CASOS = +(process.env.GG_CASOS || 120), SEMILLA = +(process.env.GG_SEMILLA || 1);
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true, protocolTimeout: 240000});
const page = await nav.newPage(); const errs = [];
page.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await page.setRequestInterception(true);
page.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'AZAR01', tenantId: ggBizTenantId('AZAR01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0, 10));
});
await page.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500));
const R = await page.evaluate(async ({CASOS, SEMILLA}) => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  window.saveDB = () => {}; window.openCashDrawerOnSale = () => {}; window.renderTPV = () => {}; window.confirmModal = async () => true;
  const avisos = []; window.showToast = m => avisos.push(String(m));
  let sem = SEMILLA; const azar = () => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; };
  const ent = (a, b) => a + Math.floor(azar() * (b - a + 1)), r2 = x => roundMoney(x), cent = x => Math.round(x * 100);
  // Un plato por ingrediente (1 kg por ración) para poder contar el stock.
  DB.ingredients = []; DB.stock = {}; DB.recipes = []; DB.sales = []; DB.tpvOrders = []; DB.cashClosures = []; DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Salón', plazas: 4}];
  const IVAS = [10, 10, 10, 21, 4, 10, 21, 10], PRECIOS = [9.5, 6.45, 22, 14.95, 2.35, 13.33, 3.1, 17.99], platos = [];
  PRECIOS.forEach((p, i) => {
    DB.ingredients.push({id: 500 + i, name: 'Ing ' + i, unit: 'kg', price: 1, activo: true}); DB.stock[500 + i] = {qty: 100000, min: 0};
    DB.recipes.push({id: 300 + i, name: 'Plato ' + i, comensales: 1, ingredients: [{ingredientId: 500 + i, qty: 1, unit: 'kg', merma: 0}], price: p, area: 'cocina'});
    platos.push({id: 100 + i, recipeId: 300 + i, nombre: 'Plato ' + i, precio: p, ivaPct: IVAS[i], disponible: true, alergenos: ''});
  });
  DB.cartas = [{id: 1, nombre: 'Carta', dias: [0, 1, 2, 3, 4, 5, 6], secciones: [{id: 10, nombre: 'Todo', icono: 'ic:none', platos}]}]; DB.activeCartaIds = [1];
  const promo = x => Object.assign({fecha: todayStr(), descripcion: '', responsableId: null, recurrence: null, hasta: null, discountPct: null, descImporte: null, precioEspecial: null, audiencia: 'todos', activa: true, usedDates: []}, x);
  const dosXuno = promo({id: 7001, titulo: '2x1', menuItemName: 'Plato 0', menuItemPlatoId: 100, descTipo: 'nxm', nxmN: 2, nxmM: 1});
  const combo = promo({id: 7200, titulo: 'Combo', menuItemName: 'Combo', menuItemPlatoId: null, descTipo: 'combo', comboPrecio: 15, comboPlatos: [{id: '103', nombre: 'Plato 3'}, {id: '104', nombre: 'Plato 4'}]});
  DB.giftVouchers = [{id: 42, code: 'AAAA-BBBB', tipo: 'importe', importe: 100000, createdAt: new Date().toISOString()}];
  const malos = [], cuenta = {}, vendido = {}; let sumaVentas = 0, valeGastado = 0, hechos = 0; const lineasEsperadas = {};
  const set = (id, v) => { const e = document.getElementById(id); if(e){ e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); e.dispatchEvent(new Event('change', {bubbles: true})); } return !!e; };
  for(let k = 0; k < CASOS; k++){
    const id = 90000 + k, o = {id, tableId: 1, tipo: 'mesa', status: 'abierta', pax: ent(1, 6), items: [], tandas: [], createdAt: new Date().toISOString()};
    DB.tpvOrders = [o]; const conPromo = ent(0, 3); DB.promos = conPromo === 1 ? [dosXuno] : conPromo === 2 ? [combo] : conPromo === 3 ? [dosXuno, combo] : [];
    const nl = ent(1, 9); for(let j = 0; j < nl; j++) confirmAddOrderItem(id, 10, 100 + (azar() < .5 ? [0, 3, 4][ent(0, 2)] : ent(0, 7)));
    closeModal(); o.items.forEach(l => { l.estado = 'entregado'; l.marchada = l.qty; });
    const consumido = r2(orderTotal(o));
    if(azar() < .45) o.descuentoPct = [5, 10, 12.5, 15, 33, 50, 100][ent(0, 6)];
    if(azar() < .4) o.propina = [1, 0.5, 2.37, 5][ent(0, 3)];
    const aPagar = r2(consumido - r2(consumido * (o.descuentoPct || 0) / 100) + (o.propina || 0));
    if(azar() < .2 && aPagar > 1) o.pagosMesaQr = [{importe: r2(aPagar * (azar() < .3 ? 1 : azar())), ref: 'q' + k}];
    const uds = {}; o.items.forEach(l => { uds[l.platoId] = (uds[l.platoId] || 0) + l.qty; });
    const modo = ['Efectivo', 'Tarjeta', 'Mixto', 'iguales', 'platos', 'Vale'][ent(0, 5)], caso = `#${k} ${modo} dto ${o.descuentoPct || 0} prop ${o.propina || 0} qr ${o.pagosMesaQr ? o.pagosMesaQr[0].importe : 0} promo ${conPromo} platos ${JSON.stringify(uds)}`;
    openPaymentModal(id); const n0 = DB.sales.length, a0 = avisos.length;
    if(modo === 'iguales' || modo === 'platos'){
      setPaymentTab(id, modo === 'iguales' ? 'equal' : 'items'); const n = ent(2, 5);
      if(modo === 'iguales'){ set('split-equal-n', n); generateEqualSplit(id); }
      else { set('split-items-n', n); updateItemsSplitDiners(id); document.querySelectorAll('[id^="split-item-assign-"]').forEach(s => { s.value = String(ent(1, n)); }); generateItemsSplit(id); }
      for(const p of (o.splitPayments || []).slice()){
        if(p.paid) continue; openSplitPartPayment(id, p.id);
        if(azar() < .2){ set('split-part-vale', 'AAAA-BBBB'); aplicarValeEnParte(id, p.id); }
        set('split-part-method', azar() < .5 ? 'Efectivo' : 'Tarjeta'); confirmSplitPartPayment(id, p.id);
      }
      finalizeSplitOrder(id);
    } else {
      if(modo === 'Vale'){ set('payment-vale-code', 'AAAA-BBBB'); aplicarValeEnCobro(id); }
      set('payment-method', modo === 'Vale' ? 'Efectivo' : modo);
      if(modo === 'Mixto'){ const falta = computeFinalTotal(o).amountDue, c = r2(falta * azar()); set('payment-mixed-cash', c.toFixed(2)); if(Math.abs((parseFloat((document.getElementById('payment-mixed-card') || {}).value) || 0) - r2(falta - c)) > 0.001) set('payment-mixed-card', r2(falta - c).toFixed(2)); }
      finalizeCharge(id);
    }
    const v = DB.sales[DB.sales.length - 1], mal = t => malos.push(caso + ' ⇒ ' + t);
    if(DB.sales.length !== n0 + 1 || o.status !== 'pagada'){ mal('no se cerró: ' + avisos.slice(a0).join(' | ').slice(0, 160)); continue; }
    hechos++; cuenta[modo] = (cuenta[modo] || 0) + 1;
    if(cent(v.total) !== cent(aPagar)) mal(`total ${v.total}, esperado ${aPagar}`);
    const sp = (v.pagos || []).reduce((s, p) => s + p.amount, 0); if(v.pagos && v.pagos.length && cent(sp) !== cent(v.total)) mal(`pagos ${r2(sp)} de ${v.total}`);
    if((v.pagos || []).some(p => p.amount < 0)) mal('un pago negativo ' + JSON.stringify(v.pagos.map(p => p.amount)));
    const sl = v.items.reduce((s, l) => s + l.price * l.qty, 0); if(cent(sl) !== cent(consumido)) mal(`líneas ${r2(sl)} de ${consumido}`);
    const iva = ivaDeTicketPorTipo(v), bruto = Object.values(iva).reduce((s, x) => s + x.gross, 0); if(cent(bruto) !== cent(v.total - v.propina)) mal(`IVA sobre ${r2(bruto)}, comida ${r2(v.total - v.propina)}`);
    if(Object.values(iva).some(x => cent(x.base + x.iva) !== cent(x.gross))) mal('base + IVA ≠ bruto');
    const us = {}; v.items.forEach(l => { us[l.platoId] = (us[l.platoId] || 0) + l.qty; }); if(JSON.stringify(Object.entries(us).sort()) !== JSON.stringify(Object.entries(uds).sort())) mal('unidades ' + JSON.stringify(us));
    Object.entries(uds).forEach(([p, q]) => { vendido[p] = (vendido[p] || 0) + q; });
    sumaVentas += cent(v.total); valeGastado += cent(v.valeImporte || 0); closeModal();
  }
  const nums = DB.sales.map(s => s.ticketNum), correl = nums.map(n => +n.split('-')[1]);
  const cierre = computeClosureTotals(getSalesForClosure());
  const stockMal = Object.entries(vendido).filter(([p, q]) => r2(100000 - DB.stock[+p + 400].qty) !== q).map(([p, q]) => [p, q, r2(100000 - DB.stock[+p + 400].qty)]);
  const [y, m] = todayStr().split('-').map(Number), netoHoja = r2(geFacturacionNetaMes(y, m - 1)), netoMio = r2(DB.sales.reduce((s, v) => s + Object.values(ivaDeTicketPorTipo(v)).reduce((a, x) => a + x.base, 0), 0));
  return {malos, hechos, cuenta, repes: nums.length - new Set(nums).size, saltos: correl.filter((n, i) => i && n !== correl[i - 1] + 1).length, sumaVentas, cierre: cent(cierre.total), metodos: cent(Object.values(cierre.totales).reduce((a, b) => a + b, 0)), propinas: cent(DB.sales.reduce((s, v) => s + v.propina, 0)), valeGastado, valeBajo: cent(100000 - valeSaldo(DB.giftVouchers[0])), stockMal, netoHoja, netoMio};
}, {CASOS, SEMILLA});
let fallos = 0; const caso = (n, f) => { try{ f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
caso(`${CASOS} cuentas al azar (${JSON.stringify(R.cuenta)}): total, pagos, líneas, IVA y unidades cuadran al céntimo`, () => assert.equal(R.malos.length, 0, R.malos.length + ' mal:\n     ' + R.malos.slice(0, 8).join('\n     ')));
caso('Ningún número de ticket repetido ni saltado', () => assert.deepEqual([R.repes, R.saltos], [0, 0]));
caso('El cierre de caja suma lo mismo que las ventas, y sus formas de pago también', () => assert.deepEqual([R.cierre, R.metodos], [R.sumaVentas, R.sumaVentas]));
caso('El vale regalo baja justo lo que se ha usado', () => assert.equal(R.valeBajo, R.valeGastado));
caso('El stock baja justo lo vendido (también lo regalado en el 2×1)', () => assert.deepEqual(R.stockMal, []));
caso('La facturación neta del mes es la suma de las bases de los tickets', () => assert.equal(R.netoHoja, R.netoMio));
caso('Sin errores de JavaScript', () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los cobros al azar cuadran');
process.exit(fallos ? 1 : 0);
