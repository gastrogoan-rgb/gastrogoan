// JUNTAR MESAS SOLAS (19/12, decisión del dueño): si en el local no existe NINGUNA mesa del tamaño que pide el grupo, la web ofrece juntar dos mesas libres de la
// MISMA zona cuya suma encaje (mismo margen que una mesa sola). La segunda viaja en `mesasExtra` y ocupa su hueco. Nunca se junta si hay una mesa sola del tamaño.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || '8950';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const bloquear = page => page.setRequestInterception(true).then(() => page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue()));
const MESAS = [{id:1, name:'1', plazas:2, zona:'Sala'}, {id:2, name:'2', plazas:2, zona:'Sala'}, {id:3, name:'3', plazas:2, zona:'Terraza'}, {id:4, name:'4', plazas:9, zona:'Sala'}];

// ── Web pública ──
const web = await browser.newPage(); await bloquear(web);
await web.goto(`http://localhost:${PUERTO}/reservagastrogoan.html`, {waitUntil:'domcontentloaded'}); await w(800);
const ev = (personas, ocupadas, mesas) => web.evaluate((personas, ocupadas, mesas) => {
  window.DB = DB = {business:{}, tables:mesas, mesasOcupadas:{'2026-12-01': ocupadas}};
  return {el: getEligibleTables('2026-12-01', personas, ['21:00']).map(t => ({id:t.id, extra:t.extra||null, plazas:t.plazas, name:t.name})), hay: hayMesaDeEseTamano(personas), motivo: motivoSinReservaOnline(personas)};
}, personas, ocupadas, mesas);

await caso('Web: 4 personas, solo hay mesas de 2 y una de 9 → se ofrecen 2 mesas de 2 juntas (misma zona)', async () => {
  const r = await ev(4, {}, MESAS);
  assert.equal(r.el.length, 1); assert.equal(r.el[0].plazas, 4); assert.deepEqual(r.el[0].extra, [2]); assert.equal(r.el[0].id, 1);
  assert.equal(r.motivo, null);
});
await caso('Web: la pareja de mesas es de la MISMA zona (la 3 de Terraza no se junta con la 1 de Sala)', async () => {
  const r = await ev(4, {1: {'21:00': true}}, MESAS);
  assert.deepEqual(r.el, []); // la 2 (Sala) y la 3 (Terraza) no se juntan
});
await caso('Web: si una de las dos está ocupada a esa hora, no se ofrece la pareja', async () => {
  const r = await ev(4, {2: {'21:00': true}}, MESAS);
  assert.deepEqual(r.el, []);
});
await caso('Web: con una mesa sola del tamaño (aunque esté ocupada) NO se junta nada', async () => {
  const mesas = MESAS.concat([{id:5, name:'5', plazas:4, zona:'Sala'}]);
  const r = await ev(4, {5: {'21:00': true}}, mesas);
  assert.deepEqual(r.el, []);
});
await caso('Web: sin zona no se junta (no se sabe si están cerca)', async () => {
  const r = await ev(4, {}, [{id:1, plazas:2}, {id:2, plazas:2}]);
  assert.deepEqual(r.el, []); assert.equal(r.motivo, 'sinMesa');
});
await caso('Web: nunca más de dos mesas (6 personas con mesas de 2 → no hay oferta salvo la de 6)', async () => {
  const r = await ev(6, {}, [{id:1, plazas:2, zona:'S'}, {id:2, plazas:2, zona:'S'}, {id:3, plazas:2, zona:'S'}]);
  assert.deepEqual(r.el, []); assert.equal(r.motivo, 'sinMesa');
});
await caso('Web: 5 personas con mesas de 2 y 3 de la misma zona → pareja 2+3', async () => {
  const r = await ev(5, {}, [{id:1, plazas:2, zona:'S'}, {id:2, plazas:3, zona:'S'}]);
  assert.equal(r.el[0].plazas, 5); assert.deepEqual(r.el[0].extra, [2]);
});
await web.close();

// ── App ──
const app = await browser.newPage(); await bloquear(app);
await app.goto(`http://localhost:${PUERTO}/dist/index.html`, {waitUntil:'domcontentloaded'}); await w(1500);
await caso('App: mesasJuntablesLibres y hayMesaSolaDeEseTamano aplican la misma regla que la web', async () => {
  const r = await app.evaluate(MESAS => {
    DB.tables = MESAS;
    const par = mesasJuntablesLibres(MESAS, 4);
    return {par: par && par.map(t => t.id), sola4: hayMesaSolaDeEseTamano(4), sola2: hayMesaSolaDeEseTamano(2), sinZona: mesasJuntablesLibres([{id:1,plazas:2},{id:2,plazas:2}], 4)};
  }, MESAS);
  assert.deepEqual(r.par, [1, 2]); assert.equal(r.sola4, false); assert.equal(r.sola2, true); assert.equal(r.sinZona, null);
});
await caso('App: ocupación — una reserva con mesas juntadas ocupa AMBAS mesas (sync a la web y reparto del personal)', async () => {
  const r = await app.evaluate(MESAS => {
    DB.tables = MESAS; DB.business.reservaDuracionMin = 90;
    const d = new Date(Date.now() + 2 * 86400000); const f = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    DB.reservations = [{id:900, date:f, time:'21:00', people:4, tableId:1, mesasExtra:[2], status:'confirmada', clientName:'X'}];
    const oc = getMesasOcupadasForSync()[f];
    const libres = getAvailableTablesForReservation(f, '21:00', null, 4).map(t => t.id);
    return {oc1: !!oc[1]['21:00'], oc2: !!oc[2]['21:00'], libres, ids: reservaMesaIds(DB.reservations[0]), nom: reservaMesaNombre(DB.reservations[0])};
  }, MESAS);
  assert.ok(r.oc1 && r.oc2); assert.ok(!r.libres.includes(1) && !r.libres.includes(2) && r.libres.includes(4)); assert.deepEqual(r.ids, [1, 2]); assert.equal(r.nom, '1 + 2');
});
await caso('App: borrar una de las mesas juntadas deja la reserva sin juntar', async () => {
  const r = await app.evaluate(() => { DB.reservations = [{id:901, tableId:1, mesasExtra:[2], status:'confirmada'}]; clearDanglingTableRefs([2]); return DB.reservations[0]; });
  assert.equal(r.mesasExtra, undefined); assert.equal(r.tableId, 1);
});
await app.close();
await browser.close();
console.log(fallos ? `\n❌ ${fallos} fallos` : '\n✅ todos los casos pasaron');
process.exit(fallos ? 1 : 0);
