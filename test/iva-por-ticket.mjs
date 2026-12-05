// GG-025 (DT-020): el IVA se cuenta POR TICKET y tipo, redondeado, y el 303 (Gestión), el Panel y el libro de ingresos suman los MISMOS números. Cuentas hechas a mano.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 3500));
await pag.evaluate(async () => { await dbReadyPromise; window.isGestionLocked = () => false; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const sembrar = () => pag.evaluate(() => {
  const hoy = todayStr();
  // tres tickets de 2,83 € al 10 %: sin redondear por ticket sumarían base 7,7182 → 7,72 y cuota 0,7718 → 0,77; por ticket: base 2,57 ×3 = 7,71 y cuota 0,26 ×3 = 0,78
  DB.sales = [1, 2, 3].map(i => ({id: 'v' + i, date: hoy, total: 2.83, subtotal: 2.83, metodoPago: 'Efectivo', pagos: [{metodoPago: 'Efectivo', amount: 2.83}], items: [{name: 'Café', price: 2.83, qty: 1, ivaPct: 10}], ticketNum: 'T26X-00000' + i}));
  // un ticket mixto: 3,30 al 10 % (base 3,00 + 0,30) y 1,21 al 21 % (base 1,00 + 0,21)
  DB.sales.push({id: 'v4', date: hoy, total: 4.51, subtotal: 4.51, metodoPago: 'Efectivo', pagos: [{metodoPago: 'Efectivo', amount: 4.51}], items: [{name: 'Menú', price: 3.3, qty: 1, ivaPct: 10}, {name: 'Refresco', price: 1.21, qty: 1, ivaPct: 21}], ticketNum: 'T26X-000004'});
  DB.ge.otrosIngresos = []; DB.reservations = [];
  const d = new Date(); return {mes: d.getMonth(), año: d.getFullYear()};
});
await caso('El IVA del mes se cuenta por ticket redondeado: 7,71 + 3,00 + 1,00 de base y 0,78 + 0,30 + 0,21 de cuota', async () => {
  const {mes, año} = await sembrar();
  const r = await pag.evaluate(([mes, año]) => ({base: Math.round(GE.facturacionNetaMes(mes, año) * 100) / 100, iva: Math.round(GE.ivaVentasMes(mes, año) * 100) / 100, g: Object.fromEntries(Object.entries(geVentasIvaGroupsMes(año, mes)).map(([k, v]) => [k, [Math.round(v.base * 100) / 100, Math.round(v.iva * 100) / 100]]))}), [mes, año]);
  assert.equal(r.base, 7.71 + 3.00 + 1.00); assert.equal(r.iva, 0.78 + 0.30 + 0.21);
  assert.deepEqual(r.g, {10: [10.71, 1.08], 21: [1.00, 0.21]});
});
await caso('El libro de ingresos suma exactamente lo mismo que el 303 (sin separarse ni un céntimo)', async () => {
  const {mes, año} = await sembrar();
  const r = await pag.evaluate(([mes, año]) => {
    const filas = GE.libroIngresos(año); const lista = Array.isArray(filas) ? filas : (filas.rows || filas.filas || []);
    const hoy = todayStr(); let base = 0, cuota = 0;
    lista.filter(f => f && f[0] === hoy).forEach(f => { base += Number(f[3]) || 0; cuota += Number(f[5]) || 0; });
    return {base: Math.round(base * 100) / 100, cuota: Math.round(cuota * 100) / 100, n: lista.length, mes303: [Math.round(GE.facturacionNetaMes(mes, año) * 100) / 100, Math.round(GE.ivaVentasMes(mes, año) * 100) / 100]};
  }, [mes, año]);
  assert.equal(r.base, r.mes303[0]); assert.equal(r.cuota, r.mes303[1]);
});
await caso('Base + cuota es siempre el total del ticket (2,57 + 0,26 = 2,83)', async () => {
  const r = await pag.evaluate(() => { const g = ivaDeTicketPorTipo({items: [{price: 2.83, qty: 1, ivaPct: 10}]})[10]; return [g.base, g.iva, Math.round((g.base + g.iva) * 100) / 100]; });
  assert.deepEqual(r, [2.57, 0.26, 2.83]);
});
await caso('Una venta anulada con rectificativa resta en su mes lo MISMO que sumó (por ticket, con signo)', async () => {
  const r = await pag.evaluate(() => {
    const v = {items: [{price: 2.83, qty: 1, ivaPct: 10}]};
    const mas = ivaDeTicketPorTipo(v, 1)[10], menos = ivaDeTicketPorTipo(v, -1)[10];
    return [mas.base + menos.base, mas.iva + menos.iva];
  });
  assert.deepEqual(r, [0, 0]);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del IVA por ticket pasaron');
process.exit(fallos ? 1 : 0);
