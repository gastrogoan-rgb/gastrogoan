// 18/12 · Auditoría contable independiente de Gestión Económica: un caso por hallazgo claro (los de criterio quedan para decidir con el dueño).
// 
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const PROMO = {menuItemPlatoId: 11, discountPct: 0, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null};

// ── La app ──
const app = await browser.newPage(); await app.setViewport({width: 1280, height: 800});
const errsApp = []; app.on('pageerror', e => errsApp.push(e.message));
await app.setRequestInterception(true);
app.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await app.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await app.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'REVGEST01', tenantId: ggBizTenantId('REVGEST01')}));
  localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
});
await app.reload({waitUntil:'domcontentloaded'}); await w(2000);
await app.evaluate((promo) => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.cartas.length = 0; DB.cartas.push({id:1, nombre:'Carta', secciones:[{id:1, nombre:'Entrantes', platos:[{id:11, nombre:'Croquetas de jamón', precio:9.5, disponible:true, alergenos:'', modificadores:[]}]}]});
  DB.activeCartaIds = [1];
  DB.promos = [{id: 7100, fecha: todayStr(), titulo: '2×1', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón', menuItemPlatoId: 11, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
}, PROMO);

await caso('Tesorería: la reserva de IVA compensa un trimestre anterior a favor (cuentas a mano: T1 −200 €, T2 +600 € → 400 €, igual que el 303)', async () => {
  const r = await app.evaluate(() => {
    const y = new Date().getFullYear();
    DB.business.formaJuridica = 'sociedad'; DB.business.regimenFiscal = 'general';
    DB.ge.variables = [{id: 9001, concepto: 'Maquinaria', proveedor: 'P', categoria: 'MATERIA PRIMA', importe: 2000, iva: 10, fecha: y + '-01-10', mes: 0, 'año': y}];
    DB.ge.fijos = []; DB.ge.inversiones = []; DB.ge.vales = [];
    DB.sales = [{id: 's1', date: y + '-04-10', createdAt: y + '-04-10T14:00:00', total: 6600, tipo: 'mesa', metodoPago: 'Tarjeta', items: [{name: 'Plato', qty: 1, price: 6600, ivaPct: 10, recipeId: null}]}];
    return {acumulado: GE.iva303AcumuladoHasta(3, y), t2a303: GE.iva303TrimestreAPagar(1, y), t1: GE.iva303AcumuladoHasta(0, y)};
  });
  assert.ok(Math.abs(r.acumulado - 400) < 0.5 && Math.abs(r.t2a303 - 400) < 0.5, JSON.stringify(r));
  assert.ok(r.t1 < 0, 'enero solo: a favor');
});
await caso('Vale univalente: la fecha del asiento es la LOCAL (a las 00:30 del 1 de enero en Madrid no cae en el 31 de diciembre)', async () => {
  await app.emulateTimezone('Europe/Madrid');
  const r = await app.evaluate(() => [valeDiaLocal('2026-12-31T23:30:00.000Z'), valeDiaLocal('2026-06-15'), valeDiaLocal('')]);
  assert.deepEqual(r, ['2027-01-01', '2026-06-15', '']);
});
await caso('Gasto de comisión/envío: mes y año salen de la fecha LOCAL aunque el huso vaya por detrás de UTC (día 1 de mes)', async () => {
  const fs = await import('node:fs');
  for(const f of ['operations.js', 'core.js']){
    const js = fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
    assert.ok(!/const d = new Date\(fecha\);/.test(js), f + ' aún usa new Date(fecha) a secas');
  }
});
await caso('App: sin errores de JavaScript', async () => assert.deepEqual(errsApp, [], errsApp.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
