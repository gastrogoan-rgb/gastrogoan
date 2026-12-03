// A4 (GG-022): las ventas de AYER sin arqueo entran en el cierre de hoy (local que cierra pasada la medianoche, o cierre olvidado). ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const r = await pag.evaluate(() => {
  const hoy = todayStr(), ayer = diaAnteriorStr(hoy), anteayer = diaAnteriorStr(ayer);
  const mk = (id, date, extra) => Object.assign({id, date, createdAt: new Date(date + 'T22:30:00').toISOString(), total: 10, subtotal: 10, items: [], metodoPago: 'Efectivo', status: 'cobrada'}, extra || {});
  DB.sales = [mk('hoy1', hoy), mk('ayer-sin', ayer), mk('ayer-cerrada', ayer, {cierreId: 'c1'}), mk('ayer-anulada', ayer, {status: 'anulada'}), mk('anteayer', anteayer), mk('ayer-plat', ayer, {origen: 'plataforma-manual', tipo: 'delivery'})];
  DB.cashClosures = [];
  return {ids: getSalesForClosure().map(s => s.id).sort(), desde: getCashClosurePeriod().desde.toISOString(), ayerInicio: new Date(ayer + 'T22:30:00').toISOString(), totales: computeClosureTotals(getSalesForClosure()).total};
});
await caso('Entran las de hoy y las de AYER sin cierre; no las cerradas, anuladas, de plataforma ni de anteayer', async () => assert.deepEqual(r.ids, ['ayer-sin', 'hoy1']));
await caso('El periodo del arqueo arranca en la primera venta sin cerrar de ayer (lo que se enseña dice la verdad)', async () => assert.equal(r.desde, r.ayerInicio));
await caso('El total del arqueo suma las dos (20 €)', async () => assert.equal(r.totales, 20));
await caso('Sin ventas de ayer sin cerrar, el periodo sigue empezando hoy a las 00:00', async () => {
  const d = await pag.evaluate(() => { DB.sales = DB.sales.filter(s => s.id === 'hoy1'); const p = getCashClosurePeriod().desde; return [p.getHours(), p.getMinutes(), p.toDateString() === new Date().toDateString()]; });
  assert.deepEqual(d, [0, 0, true]);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del cierre con ventas del día anterior pasaron');
process.exit(fallos ? 1 : 0);
