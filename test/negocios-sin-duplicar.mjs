// 4/12 («aparece un negocio de más, al azar»): la lista de la cuenta no crea un hueco nuevo si el negocio ya está en el aparato (aunque el hueco no tenga el código apuntado o
// difiera en mayúsculas/espacios), dos lecturas a la vez no lo crean dos veces, y cada creación queda anotada en el diagnóstico. ✅ = la defensa funciona.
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
const sync = (lista, slots, licencias) => pag.evaluate(async ([lista, slots, licencias]) => {
  window.getOwnerAuthKey = () => 'AK-TEST'; window.currentOwnerId = () => 'dueno1';
  window.getPlatformFirebaseApp = async () => ({database: () => ({ref: () => ({once: () => new Promise(r => setTimeout(() => r({val: () => lista}), 30))})})});
  window.vaciarOwnerListOutbox = async () => {};
  localStorage.removeItem(OWNER_LIST_OUTBOX_LS); localStorage.removeItem(SLOT_LOG_LS);
  Object.keys(localStorage).filter(k => k.startsWith('gastrogoan_license_v1_')).forEach(k => localStorage.removeItem(k));
  Object.entries(licencias || {}).forEach(([k, v]) => localStorage.setItem(k, JSON.stringify(v)));
  saveBusinessSlots(slots);
  await Promise.all([syncOwnerBusinessList(), syncOwnerBusinessList(), syncOwnerBusinessList()]);   // tres lecturas a la vez
  return {slots: getBusinessSlots().map(s => ({id: s.id, name: s.name, code: s.code || null})), diag: ggDiagnosticoTexto()};
}, [lista, slots, licencias]);
const lista = {t1: {code: 'CODE0001', name: 'Casa Paco'}};
await caso('Un negocio nuevo en la cuenta crea UN hueco aunque se lea tres veces a la vez, y queda anotado', async () => {
  const r = await sync(lista, [{id: 'default', name: 'Mi negocio'}]);
  assert.equal(r.slots.filter(s => s.code === 'CODE0001').length, 1);
  assert.ok(/lista de la cuenta/.test(r.diag), r.diag);
});
await caso('Un hueco SIN código apuntado pero con su licencia guardada se reconoce y se cura (no se crea otro)', async () => {
  const r = await sync(lista, [{id: 'default', name: 'Mi negocio'}], {'gastrogoan_license_v1': {code: 'CODE0001', tenantId: 't1'}});
  assert.equal(r.slots.length, 1, JSON.stringify(r.slots)); assert.equal(r.slots[0].code, 'CODE0001');
});
await caso('Código con otras mayúsculas o espacios se reconoce como el mismo negocio', async () => {
  const r = await sync(lista, [{id: 'default', name: 'Mi negocio'}, {id: 'bx1', name: 'Casa Paco', code: ' code0001 ', ownerId: 'dueno1'}]);
  assert.equal(r.slots.length, 2, JSON.stringify(r.slots));
});
await caso('Reconocer por el identificador de la nube (tenantId) aunque el código del hueco sea otro texto', async () => {
  const r = await sync(lista, [{id: 'default', name: 'Mi negocio'}, {id: 'bx2', name: 'X', ownerId: 'dueno1'}], {'gastrogoan_license_v1_bx2': {code: 'OTRO', tenantId: 't1'}});
  assert.equal(r.slots.length, 2, JSON.stringify(r.slots));
});
await caso('Dos negocios distintos de verdad siguen creando dos huecos', async () => {
  const r = await sync({t1: {code: 'CODE0001', name: 'A'}, t2: {code: 'CODE0002', name: 'B'}}, [{id: 'default', name: 'Mi negocio'}]);
  assert.equal(r.slots.filter(s => s.code).length, 2);
});
await caso('El diagnóstico lista los huecos del aparato', async () => {
  const d = await pag.evaluate(() => ggDiagnosticoTexto());
  assert.ok(/huecos de negocio en el aparato/.test(d) && /creaciones de huecos/.test(d), d);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de negocios sin duplicar pasaron');
process.exit(fallos ? 1 : 0);
