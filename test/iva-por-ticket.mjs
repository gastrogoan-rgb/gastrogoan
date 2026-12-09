// GG-025 (DT-020): el IVA se cuenta POR TICKET y tipo, redondeado, y el 303 (Gestión), el Panel y el libro de ingresos suman los MISMOS números. Cuentas hechas a mano.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${parseInt(process.env.GG_PUERTO) || 8950}/dist/index.html`, {waitUntil: 'domcontentloaded'});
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
await caso('Con descuento, base + cuota es EXACTAMENTE lo cobrado por la comida: 55,90 € al 15 % = 47,51 € (no 47,52 €)', async () => {
  const r = await pag.evaluate(() => {
    const v = {items: [{price: 55.9, qty: 1, ivaPct: 10}], descuentoPct: 15};
    const g = ivaDeTicketPorTipo(v)[10]; const grupos = saleIvaGroupsForFiscal(v);
    return {gross: g.gross, suma: Math.round((g.base + g.iva) * 100) / 100, g2: Math.round((grupos[0].base + grupos[0].cuota) * 100) / 100};
  });
  assert.equal(r.gross, 47.51); assert.equal(r.suma, 47.51); assert.equal(r.g2, 47.51, 'el ticket impreso / VeriFactu debe declarar lo mismo');
});
await caso('Barrido de 600 tickets con descuento (1-3 líneas, 1-2 tipos de IVA): la suma de base + cuota de todos los tipos es siempre subtotal − descuento redondeado, al céntimo', async () => {
  const malos = await pag.evaluate(() => {
    const malos = []; let sem = 11; const rnd = () => (sem = (sem * 16807) % 2147483647) / 2147483647;
    for(let k = 0; k < 600; k++){
      const nl = 1 + Math.floor(rnd() * 3), d = [5, 10, 12.5, 15, 20, 33, 7][Math.floor(rnd() * 7)];
      const items = Array.from({length: nl}, () => ({price: Math.round((0.5 + rnd() * 40) * 100) / 100, qty: 1 + Math.floor(rnd() * 4), ivaPct: rnd() < 0.5 ? 10 : 21}));
      const subtotal = roundMoney(items.reduce((a, i) => a + i.price * i.qty, 0)), descuentoImporte = roundMoney(subtotal * d / 100);
      const esperado = Math.round((subtotal - descuentoImporte) * 100);
      const porTipo = ivaDeTicketPorTipo({items, descuentoPct: d, subtotal, descuentoImporte});
      const suma = Object.values(porTipo).reduce((a, g) => a + Math.round((g.base + g.iva) * 100), 0);
      const sumaGross = Object.values(porTipo).reduce((a, g) => a + Math.round(g.gross * 100), 0);
      // rectificativa: resta exactamente lo mismo
      const neg = ivaDeTicketPorTipo({items, descuentoPct: d, subtotal, descuentoImporte}, -1);
      const cero = Object.keys(porTipo).every(r => Math.round((porTipo[r].base + neg[r].base) * 100) === 0 && Math.round((porTipo[r].iva + neg[r].iva) * 100) === 0);
      if(suma !== esperado || sumaGross !== esperado || !cero) malos.push({d, subtotal, esperado, suma, sumaGross, cero});
    }
    return malos;
  });
  assert.equal(malos.length, 0, malos.length + ' tickets no cuadran, p. ej. ' + JSON.stringify(malos.slice(0, 2)));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del IVA por ticket pasaron');
process.exit(fallos ? 1 : 0);
