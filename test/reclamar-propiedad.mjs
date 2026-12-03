// C1 sin correo (app): el propietario reclama su negocio con una capacidad derivada de usuario+PIN, sin correo, tolerante a reglas antiguas. ✅ = la defensa funciona.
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
// App de Firebase FALSA: registra las escrituras y puede simular «permiso denegado» (reglas antiguas)
const montar = (denegar) => pag.evaluate(denegar => {
  window.__w = []; window.__den = denegar;
  const ref = ruta => ({child: c => ref(ruta + '/' + c), set: v => { window.__w.push([ruta, JSON.stringify(v)]); return window.__den ? Promise.reject(new Error('PERMISSION_DENIED')) : Promise.resolve(); }});
  window.getPublicMirrorApp = () => Promise.resolve({auth: () => ({currentUser: {uid: 'uid-A'}}), database: () => ({ref})});
  window.getPublicId = () => 'PUBTEST1'; window.getTenantId = () => 'tenant-x'; window.isOwnerSession = () => true;
  Object.keys(localStorage).filter(k => k.startsWith('gastrogoan_propiedad_')).forEach(k => localStorage.removeItem(k));
  localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: 'casapaco', authKey: 'authkey-secreto', pinHash: 'x'}));
}, denegar);
const reclamar = () => pag.evaluate(async () => { reclamacionUltimoIntento = 0; await ggReclamarPropiedad(); return window.__w.slice(); });
await caso('La capacidad es SHA-256 hex (64 caracteres), estable por negocio y cuenta, y distinta si cambia el negocio o el authKey', async () => {
  await montar(false);
  const r = await pag.evaluate(async () => { const a = await ggCapacidadDueno(); const b = await ggCapacidadDueno(); window.getTenantId = () => 'otro'; const c = await ggCapacidadDueno(); window.getTenantId = () => 'tenant-x'; localStorage.setItem('gastrogoan_owner_login', JSON.stringify({authKey: 'otra'})); const d = await ggCapacidadDueno(); return [a, b, c, d]; });
  assert.match(r[0], /^[0-9a-f]{64}$/); assert.equal(r[0], r[1]); assert.notEqual(r[0], r[2]); assert.notEqual(r[0], r[3]);
});
await caso('Con sesión de propietario reclama: escribe ownerKeys/{S}=true y owners/{uid}={k:S}, en ese orden', async () => {
  await montar(false); const w = await reclamar(); const S = await pag.evaluate(() => ggCapacidadDueno());
  assert.deepEqual(w, [['gastrogoan/public/PUBTEST1/ownerKeys/' + S, 'true'], ['gastrogoan/public/PUBTEST1/owners/uid-A', JSON.stringify({k: S})]]);
});
await caso('La capacidad NO se guarda en la base (DB) ni en localStorage entera: solo un prefijo de 12 caracteres como marca', async () => {
  const r = await pag.evaluate(async () => { const S = await ggCapacidadDueno(); return {enDB: JSON.stringify(DB).includes(S), enLS: JSON.stringify(Object.assign({}, localStorage)).includes(S), marca: localStorage.getItem('gastrogoan_propiedad_PUBTEST1')}; });
  assert.equal(r.enDB, false); assert.equal(r.enLS, false); assert.match(r.marca, /"ok":true/);
});
await caso('Ya reclamado: no vuelve a escribir en cada subida', async () => { const w = await reclamar(); assert.equal(w.length, 2); });
await caso('Con reglas ANTIGUAS (permiso denegado) no lanza, no escribe más de lo necesario y no reintenta hasta pasadas 6 h', async () => {
  await montar(true); const w = await reclamar(); assert.equal(w.length, 2);
  const w2 = await reclamar(); assert.equal(w2.length, 2, 'reintentó antes de tiempo');
  const marca = await pag.evaluate(() => JSON.parse(localStorage.getItem('gastrogoan_propiedad_PUBTEST1')));
  assert.equal(marca.ok, false);
  await pag.evaluate(() => { const m = JSON.parse(localStorage.getItem('gastrogoan_propiedad_PUBTEST1')); m.t = Date.now() - 7 * 3600 * 1000; localStorage.setItem('gastrogoan_propiedad_PUBTEST1', JSON.stringify(m)); });
  const w3 = await reclamar(); assert.equal(w3.length, 4, 'no reintentó pasadas 6 h');
});
await caso('Un empleado, o un aparato sin authKey (no entró con usuario+PIN aquí), NO reclama nada', async () => {
  await montar(false); await pag.evaluate(() => { window.isOwnerSession = () => false; }); assert.equal((await reclamar()).length, 0);
  await montar(false); await pag.evaluate(() => { localStorage.setItem('gastrogoan_owner_login', '1'); }); assert.equal((await reclamar()).length, 0);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de reclamar la propiedad pasaron');
process.exit(fallos ? 1 : 0);
