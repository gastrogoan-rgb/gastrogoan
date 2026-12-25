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
// ── 25/12: el local que cierra de madrugada y el que descansa un día. Reloj fijado: la página cree que es la hora que se le dice.
const enHora = (iso, fn, arg) => pag.evaluate(async (iso, src, arg) => {
  const R = window.__RD = window.__RD || Date, off = new R(iso).getTime() - R.now();
  function F(...a){ if(!new.target) return new R(R.now() + off).toString(); return a.length ? new R(...a) : new R(R.now() + off); }
  F.prototype = R.prototype; F.now = () => R.now() + off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
  try{ return await (0, eval)('(' + src + ')')(arg); } finally{ window.Date = R; }
}, iso, fn.toString(), arg);
await caso('Cierre a las 00:30: entran los descuentos y las anulaciones de la noche (de antes de las 12), no los de una noche ya cerrada', async () => {
  const d = await enHora('2026-12-20T00:30:00', () => {
    const mk = (id, iso, extra) => Object.assign({id, date: iso.slice(0, 10), createdAt: new Date(iso).toISOString(), total: 10, items: [], metodoPago: 'Efectivo', status: 'cobrada'}, extra || {});
    DB.cashClosures = [{id: 'c0', fecha: '2026-12-19', desde: new Date('2026-12-18T13:00').toISOString(), hasta: new Date('2026-12-19T00:40').toISOString()}];
    DB.sales = [mk('v1', '2026-12-19T22:00:00'), mk('v2', '2026-12-20T00:10:00')];
    const reg = (id, iso) => ({id, fecha: iso.slice(0, 10), createdAt: new Date(iso).toISOString(), importe: 5});
    DB.discountLog = [reg('d-noche-antes', '2026-12-18T23:00:00'), reg('d1', '2026-12-19T21:30:00'), reg('d2', '2026-12-20T00:05:00')];
    DB.voidLog = [reg('a-noche-antes', '2026-12-19T00:20:00'), reg('a1', '2026-12-19T22:40:00')];
    return {ventas: getSalesForClosure().map(s => s.id), dto: getDiscountsForClosure().map(x => x.id), anul: getVoidsForClosure().map(x => x.id)};
  });
  assert.deepEqual(d, {ventas: ['v1', 'v2'], dto: ['d1', 'd2'], anul: ['a1']});
});
await caso('Segundo cierre del mismo día: solo lo de después del primero', async () => {
  const d = await enHora('2026-12-20T23:30:00', () => {
    DB.cashClosures = [{id: 'c1', fecha: '2026-12-20', desde: new Date('2026-12-20T00:00').toISOString(), hasta: new Date('2026-12-20T17:00').toISOString()}];
    DB.sales = []; const reg = (id, iso) => ({id, fecha: iso.slice(0, 10), createdAt: new Date(iso).toISOString(), importe: 5});
    DB.discountLog = [reg('comida', '2026-12-20T15:00:00'), reg('cena', '2026-12-20T22:00:00')];
    return getDiscountsForClosure().map(x => x.id);
  });
  assert.deepEqual(d, ['cena']);
});
await caso('Domingo sin cerrar + lunes de descanso: el martes las ventas del domingo SÍ entran; las de hace más de una semana, no', async () => {
  const d = await enHora('2026-12-22T13:00:00', () => {
    const mk = (id, f, extra) => Object.assign({id, date: f, createdAt: new Date(f + 'T22:00:00').toISOString(), total: 10, items: [], metodoPago: 'Efectivo', status: 'cobrada'}, extra || {});
    DB.cashClosures = [];
    DB.sales = [mk('domingo', '2026-12-20'), mk('sabado', '2026-12-19', {cierreId: 'x'}), mk('hoy', '2026-12-22'), mk('antigua', '2026-12-10')];
    const a = getSalesForClosure().map(s => s.id); DB.sales = [mk('antigua', '2026-12-10'), mk('hoy', '2026-12-22')];
    return [a, getSalesForClosure().map(s => s.id)];
  });
  assert.deepEqual(d, [['domingo', 'hoy'], ['hoy']]);
});
await caso('Plataformas apuntadas a las 00:30: van al día que acaba de terminar, y las de la noche siguiente no las pisan', async () => {
  const plat = {id: 101, nombre: 'Glovo', comisionPct: 30, ivaPct: 21, activa: true};
  await enHora('2026-12-20T00:30:00', plat => { DB.sales = []; DB.business.deliveryPlatforms = [plat]; registerPlatformSettlementSale(plat, 200, new Date().toISOString(), 8); }, plat);
  const d = await enHora('2026-12-20T23:50:00', plat => { const r = registerPlatformSettlementSale(plat, 150, new Date().toISOString(), 6); return {nueva: r.nueva, dias: DB.sales.map(s => [s.date, s.total])}; }, plat);
  assert.deepEqual(d, {nueva: true, dias: [['2026-12-19', 200], ['2026-12-20', 150]]});
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del cierre con ventas del día anterior pasaron');
process.exit(fallos ? 1 : 0);
