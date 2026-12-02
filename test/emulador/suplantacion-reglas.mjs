/* Prueba de seguridad AD HOC (2/12), fuera de run.sh y de todo.sh a propósito (lo pidió así el encargo).
 * Demuestra con el EMULADOR OFICIAL de Firebase, cargando las reglas REALES de
 * reglas/reglas-de-la-plataforma.json y reglas/reglas-de-cada-negocio.json, dos hallazgos que hasta
 * ahora solo eran lectura de código:
 *
 *   HALLAZGO A (GG-015): en la plataforma, cualquier sesión anónima puede crear un nodo en
 *   gastrogoan/ownerAuth/$authKey con cualquier ruta (no tiene que ser la derivada de usuario+PIN)
 *   mientras el campo `user` sea un nombre que exista en gastrogoan/ownerNames, y puede colgar de ahí
 *   gastrogoan/ownerAuth/$authKey/businesses/$tenantId con cualquier código. Lo que el Worker de pagos
 *   (esDuenoDelNegocio, worker/pagos-worker.js) y la app (redeemBusinessCode, js/core.js) usan como
 *   "prueba de que quien llama es el dueño" —que la ruta exista y que codeClaims/{code} contenga
 *   ggOwnerId(user)— depende SOLO del usuario, nunca del PIN. Si el atacante conoce (o adivina) el
 *   nombre de usuario Y el código de 8 caracteres del negocio (que ya es, por diseño documentado, una
 *   credencial permanente no revocable — ver ANALISIS_GENERAL.md bloque 8), pasa esa prueba sin saber
 *   el PIN.
 *
 *   HALLAZGO B (GG-029): en la nube de CADA negocio, gastrogoan/public/$publicId/info solo exige
 *   `auth != null`: cualquier sesión anónima, sin relación con quien sembró el dato, puede reescribirlo
 *   (incluso borrarlo con un PUT null) y leerlo de vuelta.
 *
 * Nada de producción: solo el emulador local, con sus propios puertos (distintos de los que usan
 * run.sh y run-ventas.sh) para poder correr a la vez que ellos. No se modifica js/, reglas/ ni nada de
 * la app: las funciones de hash de abajo son una COPIA de las de js/core.js (igual que ya hace
 * worker/pagos-worker.js), solo para poder calcular y comprobar valores desde Node.
 *
 * Se ejecuta con: bash test/emulador/run-suplantacion.sh
 */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const DB_PORT = process.env.SUP_DB || '9300';
const AUTH_PORT = process.env.SUP_AUTH || '9399';
const NS_NEG = 'demo-gastrogoan', NS_PLAT = 'demo-plataforma';

let fallos = 0;
async function caso(n, fn){
  try{ await fn(); console.log('✅ ' + n); }
  catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); }
}

/* ============================================================
   Copia EXACTA de js/core.js (ggLicHash, ggOwnerUser, ggOwnerDerive,
   ggOwnerId, ggOwnerAuthKey, ggBizTenantId) y de los mismos secretos que
   ya viajan, en claro, dentro de worker/pagos-worker.js (que los compara
   con la app en test/pagos-worker.mjs). No es un secreto nuevo: es la
   misma ofuscación de siempre, usada aquí solo para poder calcular y
   verificar valores desde Node sin tocar ningún fichero de la app.
   ============================================================ */
function ggLicHash(str){
  let h = 0x811c9dc5 >>> 0;
  for(let i = 0; i < str.length; i++){ h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
const GG_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const _ggBizSecret = () => [117,117,197,112,119,136,197,64,62,64,68,197,127,65].map(x => String.fromCharCode(x - 14)).join('');
const _ggOwnerSecret = () => [117,117,197,125,133,124,115,128,197,64,62,64,68,197,121,69].map(x => String.fromCharCode(x - 14)).join('');
function ggOwnerUser(raw){ return String(raw || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, ''); }
function ggOwnerDerive(input, groups){
  const out = []; let h = ggLicHash(input);
  for(let g = 0; g < groups; g++){
    h = ggLicHash(input + h + g);
    let grp = '', x = h;
    for(let c = 0; c < 4; c++){ grp += GG_ALPHABET[x % 32]; x = Math.floor(x / 32); }
    out.push(grp);
  }
  return out.join('');
}
function ggOwnerAuthKey(user, pin){
  const u = ggOwnerUser(user), p = String(pin || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if(!u || !p) return null;
  return ggOwnerDerive(u + '·' + p + _ggOwnerSecret() + '·auth', 6);
}
function ggOwnerId(user){ const u = ggOwnerUser(user); return u ? ggOwnerDerive(u + _ggOwnerSecret() + '·owner', 5) : null; }
function ggBizTenantId(code){
  const secret = _ggBizSecret() + '·tenant';
  const out = []; let h = ggLicHash(code + secret);
  for(let g = 0; g < 5; g++){
    h = ggLicHash(code + secret + h + g);
    let grp = '', x = h;
    for(let c = 0; c < 4; c++){ grp += GG_ALPHABET[x % 32]; x = Math.floor(x / 32); }
    out.push(grp);
  }
  return out.join('');
}

/* ============================================================
   REST contra el emulador, igual que test/emulador/holds-atacados.mjs:
   sesiones anónimas de verdad (signUp del emulador de Auth) y escrituras
   de administración con "Authorization: Bearer owner" (solo lo acepta el
   EMULADOR; no es una clave real de ningún proyecto).
   ============================================================ */
async function anonimo(){
  const r = await fetch(`http://127.0.0.1:${AUTH_PORT}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({returnSecureToken: true})});
  const j = await r.json();
  if(!j.idToken) throw new Error('no se pudo crear sesión anónima: ' + JSON.stringify(j));
  return j.idToken;
}
const url = (ns, ruta, tok) => `http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}&auth=${encodeURIComponent(tok)}`;
const put = (ns, ruta, tok, valor) => fetch(url(ns, ruta, tok), {method: 'PUT', body: JSON.stringify(valor)}).then(r => r.status);
const leer = (ns, ruta, tok) => fetch(tok ? url(ns, ruta, tok) : `http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}`).then(r => r.json());
const admin = (ns, ruta, valor) => fetch(`http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}`, {method: valor === null ? 'DELETE' : 'PUT', headers: {Authorization: 'Bearer owner'}, body: valor === null ? undefined : JSON.stringify(valor)});
const leerAdmin = (ns, ruta) => fetch(`http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}`, {headers: {Authorization: 'Bearer owner'}}).then(r => r.json());

console.log('══ HALLAZGO A (GG-015): suplantar una cuenta de propietario sin el PIN ══\n');

// ── Preparación: una cuenta de propietario LEGÍTIMA, igual que haría generador-licencias.html ──
const USUARIO = 'testigo' + Date.now().toString(36).slice(-6); // nombre "vendido" de verdad, pero el PIN real es secreto
const PIN_REAL = 'Z9K3QX7P';                                    // solo lo conoce el dueño legítimo
const CODE_REAL = 'VICTCOD' + (Math.floor(Math.random() * 10)); // 8 caracteres, como un código de negocio real
const TENANT_REAL = ggBizTenantId(CODE_REAL);
const AUTHKEY_REAL = ggOwnerAuthKey(USUARIO, PIN_REAL);
const OWNERID_REAL = ggOwnerId(USUARIO);

await admin(NS_PLAT, 'gastrogoan', null); // limpio

await caso('Siembra de administrador: ownerNames/{usuario} existe (lo reservó el generador de licencias)', async () => {
  await admin(NS_PLAT, `gastrogoan/ownerNames/${USUARIO}`, {createdAt: Date.now()});
  const v = await leerAdmin(NS_PLAT, `gastrogoan/ownerNames/${USUARIO}`);
  assert.ok(v && v.createdAt, 'no quedó sembrado');
});

const tokDueno = await anonimo();
await caso('Flujo LEGÍTIMO: el propietario real crea su ownerAuth con el authKey derivado de usuario+PIN', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${AUTHKEY_REAL}`, tokDueno, {user: USUARIO, createdAt: Date.now()}), 200);
});
await caso('Flujo LEGÍTIMO: cuelga su negocio real de esa ruta', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${AUTHKEY_REAL}/businesses/${TENANT_REAL}`, tokDueno, {code: CODE_REAL}), 200);
});
await caso('Siembra de administrador: codeClaims/{code} queda reservado al ggOwnerId del dueño real (como redeemBusinessCode)', async () => {
  await admin(NS_PLAT, `gastrogoan/codeClaims/${CODE_REAL}`, OWNERID_REAL);
  assert.equal(await leerAdmin(NS_PLAT, `gastrogoan/codeClaims/${CODE_REAL}`), OWNERID_REAL);
});

// ── El atacante: OTRA sesión anónima, sin ninguna relación con la del dueño. Conoce (o adivina) el
//    nombre de usuario y el código del negocio (8 caracteres, ya documentado como credencial
//    permanente no revocable) — pero NO el PIN real, así que NO puede calcular AUTHKEY_REAL. ──
const tokAtacante = await anonimo();
const AUTHKEY_FALSO = crypto.randomBytes(16).toString('hex'); // 32 caracteres, NO es la derivación de ningún PIN
assert.notEqual(AUTHKEY_FALSO, AUTHKEY_REAL, 'el authKey inventado no debe coincidir por casualidad con el real');

await caso('(A1) El atacante crea ownerAuth/{authKey inventado, ≥16 car.} = {user: el nombre existente} y SE ACEPTA', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${AUTHKEY_FALSO}`, tokAtacante, {user: USUARIO, createdAt: Date.now()}), 200);
});
await caso('Control honesto: con un usuario que NO existe en ownerNames, la misma escritura SE RECHAZA', async () => {
  const otraClave = crypto.randomBytes(16).toString('hex');
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${otraClave}`, tokAtacante, {user: 'usuario-que-no-existe-' + Date.now(), createdAt: Date.now()}), 401);
});
await caso('Control honesto: el atacante NO puede sobrescribir el ownerAuth YA EXISTENTE del dueño real', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${AUTHKEY_REAL}`, tokAtacante, {user: 'otro-nombre', createdAt: Date.now()}), 401);
});

await caso('(A2) El atacante cuelga businesses/{tenantId}={code} bajo SU ruta inventada y SE ACEPTA', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${AUTHKEY_FALSO}/businesses/${TENANT_REAL}`, tokAtacante, {code: CODE_REAL}), 200);
});

await caso('(A3) La "prueba de dueño" del Worker/app (esDuenoDelNegocio) se cumple para el atacante sin que sepa el PIN', async () => {
  // Réplica EXACTA de esDuenoDelNegocio (worker/pagos-worker.js), leyendo con privilegios de
  // administrador (como hace el Worker con su clave de servicio), pero sobre la ruta FORJADA del
  // atacante en vez de la real del dueño.
  const cuenta = await leerAdmin(NS_PLAT, `gastrogoan/ownerAuth/${AUTHKEY_FALSO}`);
  assert.ok(cuenta, 'no existe la cuenta forjada');
  const negocio = cuenta.businesses && cuenta.businesses[TENANT_REAL];
  assert.ok(negocio && typeof negocio.code === 'string', 'no colgó el negocio');
  assert.equal(ggBizTenantId(negocio.code), TENANT_REAL, 'el código no resuelve al tenantId');
  const reservado = await leerAdmin(NS_PLAT, `gastrogoan/codeClaims/${negocio.code}`);
  const pasaLaPrueba = !reservado || reservado === ggOwnerId(cuenta.user);
  assert.equal(pasaLaPrueba, true, 'esDuenoDelNegocio habría rechazado al atacante');
  console.log('   ⤷ cuenta.user="' + cuenta.user + '" (adivinado, no el authKey real) → ggOwnerId coincide con lo reservado por el dueño real');
});

await caso('Control honesto: SIN conocer el código real de 8 caracteres, el atacante no puede fabricar la prueba', async () => {
  const codigoInventado = 'NOLOSE01';
  assert.notEqual(ggBizTenantId(codigoInventado), TENANT_REAL, 'por casualidad el código inventado resolvería al tenant real (repetir la prueba)');
});

console.log('\n══ HALLAZGO B (GG-029): reescribir el espejo público de CUALQUIER negocio ══\n');

const PUBLIC_ID = 'pubsup' + Date.now().toString(36).slice(-6);
await admin(NS_NEG, `gastrogoan/public/${PUBLIC_ID}`, null);

const tokNegocio = await anonimo();  // simula a la propia app del negocio sembrando su espejo
const tokIntruso = await anonimo();  // sesión anónima SIN relación con el negocio

await caso('Siembra: la app del negocio publica gastrogoan/public/{publicId}/info', async () => {
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/info`, tokNegocio, {business: {name: 'Mi Restaurante de Verdad', aforo: 40}, reqPub: {algo: 1}}), 200);
});
await caso('(B1) Una sesión anónima SIN relación con el negocio REESCRIBE info (cambia el nombre publicado)', async () => {
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/info`, tokIntruso, {business: {name: 'SUPLANTADO POR EL ATACANTE', aforo: 999}, reqPub: {algo: 'manipulado'}}), 200);
});
await caso('(B2) El cambio del intruso SE LEE de vuelta, también por la sesión original del negocio', async () => {
  const v = await leer(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/info`, tokNegocio);
  assert.equal(v.business.name, 'SUPLANTADO POR EL ATACANTE');
});
await caso('(B3, extra) El intruso puede incluso BORRAR toda la info con un PUT null', async () => {
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/info`, tokIntruso, null), 200);
  assert.equal(await leer(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/info`, tokNegocio), null);
});
await caso('(B4) El intruso SÍ puede escribir una solicitud nueva con un `type` permitido', async () => {
  const id = '_sup_' + Date.now();
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/requests/${id}`, tokIntruso, {type: 'reserva', createdAt: Date.now(), _sup: true}), 200);
});
await caso('Control honesto: lo que NO puede — sobrescribir una solicitud YA EXISTENTE (sin reclamar)', async () => {
  const id = '_sup2_' + Date.now();
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/requests/${id}`, tokIntruso, {type: 'reserva', createdAt: Date.now()}), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/requests/${id}`, tokIntruso, {type: 'pedido', createdAt: Date.now()}), 401, 'sobrescribir una solicitud existente debería rechazarse (!data.exists())');
});
await caso('Control honesto: lo que NO puede — borrar una solicitud existente sin `_claimedAt`', async () => {
  const id = '_sup3_' + Date.now();
  await put(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/requests/${id}`, tokIntruso, {type: 'reserva', createdAt: Date.now()});
  const borrado = await fetch(url(NS_NEG, `gastrogoan/public/${PUBLIC_ID}/requests/${id}`, tokIntruso), {method: 'DELETE'});
  assert.equal(borrado.status, 401, 'borrar sin _claimedAt debería rechazarse');
});

await admin(NS_PLAT, 'gastrogoan', null);
await admin(NS_NEG, `gastrogoan/public/${PUBLIC_ID}`, null);

console.log(fallos ? `\n❌ ${fallos} comprobaciones salieron distinto de lo esperado (ver arriba)` : '\n✅ los dos hallazgos quedan demostrados contra las reglas REALES, en el emulador');
process.exit(fallos ? 1 : 0);
