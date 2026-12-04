// 3/12 (el dueño puso el nombre del negocio en la tablet y el móvil seguía con «Nuevo negocio»): el NOMBRE de la lista de la cuenta se aplica a un negocio que el aparato ya conocía. ✅ = la defensa funciona.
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
// Plataforma FALSA: la lista de la cuenta que «ve» este aparato; el aparato tiene su ficha local del negocio con otro nombre
const probar = (nubeNombre, nombreLocal, pendiente, extraNube) => pag.evaluate(async ([nubeNombre, nombreLocal, pendiente, extraNube]) => {
  window.getOwnerAuthKey = () => 'AK-TEST'; window.currentOwnerId = () => 'dueno1';
  const lista = {t1: Object.assign({code: 'CODE0001', name: nubeNombre}, extraNube || {})};
  window.getPlatformFirebaseApp = async () => ({database: () => ({ref: () => ({once: () => Promise.resolve({val: () => lista})})})});
  window.vaciarOwnerListOutbox = async () => {};
  localStorage.removeItem(OWNER_LIST_OUTBOX_LS);
  if(pendiente) localStorage.setItem(OWNER_LIST_OUTBOX_LS, JSON.stringify([{op: pendiente, authKey: 'AK-TEST', tenantId: 't1', code: 'CODE0001', name: 'Nombre pendiente', ts: 1}]));
  saveBusinessSlots([{id: 'default', name: 'Otro'}, {id: 'bx1', name: nombreLocal, code: 'CODE0001', ownerId: 'dueno1'}]);
  const cambio = await syncOwnerBusinessList();
  return {cambio, nombre: (getBusinessSlots().find(s => s.code === 'CODE0001') || {}).name, n: getBusinessSlots().length};
}, [nubeNombre, nombreLocal, pendiente, extraNube]);
await caso('El móvil con «Nuevo negocio» recibe el nombre que se puso en otro aparato (el caso del dueño)', async () => {
  const r = await probar('Casa Paco', 'Nuevo negocio', null); assert.equal(r.nombre, 'Casa Paco'); assert.equal(r.cambio, true); assert.equal(r.n, 2);
});
await caso('Si el nombre es el mismo no cambia nada', async () => { const r = await probar('Casa Paco', 'Casa Paco', null); assert.equal(r.cambio, false); assert.equal(r.nombre, 'Casa Paco'); });
await caso('Si la nube no trae nombre, no se borra el de este aparato', async () => { const r = await probar('', 'Mi bar', null); assert.equal(r.nombre, 'Mi bar'); const r2 = await probar('   ', 'Mi bar', null); assert.equal(r2.nombre, 'Mi bar'); });
await caso('Un cambio de nombre hecho AQUÍ y aún sin subir manda sobre la nube (no se pisa)', async () => { const r = await probar('Nombre viejo de la nube', 'Nombre nuevo de aquí', 'rename'); assert.equal(r.nombre, 'Nombre nuevo de aquí'); });
await caso('Un alta de este aparato pendiente tampoco se pisa', async () => { const r = await probar('Otro nombre', 'Recién canjeado', 'link'); assert.equal(r.nombre, 'Recién canjeado'); });
await caso('Un negocio borrado (lápida) sigue sin renombrarse ni resucitar', async () => { const r = await probar('Casa Paco', 'Nuevo negocio', null, {deleted: true}); assert.notEqual(r.nombre, 'Casa Paco'); assert.equal(r.nombre, undefined, 'la lápida debe quitarlo, no renombrarlo'); });
// 4/12 AUTOCURACIÓN: el negocio ABIERTO tiene nombre real pero la cuenta sigue con «Nuevo negocio» (la subida se perdió): al leer la lista se corrige sola.
const curar = (nombreCuenta, nombreReal, pendiente) => pag.evaluate(async ([nombreCuenta, nombreReal, pendiente]) => {
  window.getOwnerAuthKey = () => 'AK-TEST'; window.currentOwnerId = () => 'dueno1'; window.getTenantId = () => 't1';
  DB.business.name = nombreReal;
  const lista = {t1: {code: 'CODE0001', name: nombreCuenta}};
  window.getPlatformFirebaseApp = async () => ({database: () => ({ref: () => ({once: () => Promise.resolve({val: () => lista})})})});
  window.vaciarOwnerListOutbox = async () => {};
  localStorage.removeItem(OWNER_LIST_OUTBOX_LS);
  if(pendiente) localStorage.setItem(OWNER_LIST_OUTBOX_LS, JSON.stringify([{op: pendiente, authKey: 'AK-TEST', tenantId: 't1', code: 'CODE0001', name: 'X', ts: 1}]));
  saveBusinessSlots([{id: 'default', name: 'Otro'}, {id: 'bx1', name: nombreReal, code: 'CODE0001', ownerId: 'dueno1'}]);
  await syncOwnerBusinessList();
  return ownerListOutboxLeer().filter(x => x.op === 'rename').map(x => x.name);
}, [nombreCuenta, nombreReal, pendiente]);
await caso('La cuenta con «Nuevo negocio» se corrige sola con el nombre real del negocio abierto', async () => { assert.deepEqual(await curar('Nuevo negocio', 'Casa Paco', null), ['Casa Paco']); });
await caso('Si la cuenta ya tiene el nombre real no se sube nada', async () => { assert.deepEqual(await curar('Casa Paco', 'Casa Paco', null), []); });
await caso('Con una operación pendiente de este aparato no se encima otra', async () => { assert.deepEqual(await curar('Nuevo negocio', 'Casa Paco', 'link'), []); });
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del nombre del negocio entre aparatos pasaron');
process.exit(fallos ? 1 : 0);
