/* C1/B del Control Center (T-023, T-024; GG-015, GG-076, GG-029, GG-004) — prueba del emulador (REST) con las reglas REALES.
 *
 * Es la versión «exigente» de suplantacion-reglas.mjs: allí ✅ significa «el ataque funciona» (demostración); aquí ✅ significa
 * «lo que DEBE pasar pasa» y ❌ «hay un agujero». Con las reglas de HOY falla a propósito (GG-015); con las propuestas pasa:
 *     bash test/emulador/run-identidad-c1.sh                    (reglas vigentes: sale con código 1)
 *     MODO=propuesta bash test/emulador/run-identidad-c1.sh      (reglas/propuesta-plataforma-b1.json: sale con 0)
 *
 * Sección A (cuenta de propietario, plataforma) cuenta para el resultado. Sección B (ficha pública / clave de cifrado, GG-076) son
 * HECHOS DOCUMENTADOS: unas reglas sin servidor no pueden cerrarlos del todo (no calculan hashes ni saben quién es «el dueño» de un
 * negocio que aún no reclamó), y por eso los cubre la app (huella en el enlace, test/huella-enlace.mjs). Se comprueban para que, si un
 * día cambian, el documento no mienta; no suman fallos.
 * Nada de producción: solo emulador local. Las funciones de hash son COPIA de js/core.js. */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const MODO = process.env.MODO === 'propuesta' ? 'propuesta' : 'vigente';
const DB_PORT = process.env.SUP_DB || '9330';
const AUTH_PORT = process.env.SUP_AUTH || '9339';
const NS_NEG = 'demo-gastrogoan', NS_PLAT = 'demo-plataforma';

let fallos = 0, desajustes = 0;
async function caso(n, fn){
  try{ await fn(); console.log('✅ ' + n); }
  catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); }
}
async function hecho(n, fn){   // sección B: documenta un límite; solo «falla» si el hecho documentado dejó de ser cierto
  try{ await fn(); console.log('ℹ️  ' + n); }
  catch(e){ desajustes++; console.log('⚠️  (el hecho documentado ya no es cierto) ' + n + '\n   ⤷ ' + (e && e.message || e)); }
}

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


async function uidDe(tok){ const p = JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()); return p.user_id || p.sub; }

const nuevaClave = () => crypto.randomBytes(12).toString('hex');   // 24 caracteres, como un authKey
const delRaw = (ns, ruta, tok) => fetch(url(ns, ruta, tok), {method: 'DELETE'}).then(r => r.status);
console.log(`Reglas de la plataforma cargadas: ${MODO === 'propuesta' ? 'PROPUESTA B1 (reglas/propuesta-plataforma-b1.json)' : 'VIGENTES (reglas/reglas-de-la-plataforma.json)'}\n`);

console.log('══ A · GG-015: cuenta de propietario (plataforma) ══\n');
await admin(NS_PLAT, 'gastrogoan', null);
const U1 = 'dueno' + Date.now().toString(36).slice(-5), U2 = 'otro' + Date.now().toString(36).slice(-5);
const PIN1 = 'Z9K3QX7P', PIN2 = 'M4R8TT2L';
const K1 = ggOwnerAuthKey(U1, PIN1), K2 = ggOwnerAuthKey(U2, PIN2);
const CODE = 'VICTCOD3', TENANT = ggBizTenantId(CODE);
await admin(NS_PLAT, `gastrogoan/ownerNames/${U1}`, {createdAt: 1});
await admin(NS_PLAT, `gastrogoan/ownerNames/${U2}`, {createdAt: 1});
// El administrador (generador de licencias) crea las dos cuentas legítimas y reserva el código del dueño 1.
await admin(NS_PLAT, `gastrogoan/ownerAuth/${K1}`, {user: U1, createdAt: Date.now()});
await admin(NS_PLAT, `gastrogoan/ownerAuth/${K2}`, {user: U2, createdAt: Date.now()});
await admin(NS_PLAT, `gastrogoan/codeClaims/${CODE}`, ggOwnerId(U1));
const tokDueno = await anonimo(), tokAtac = await anonimo();

await caso('L0 · el dueño legítimo cuelga su negocio de su cuenta (flujo de siempre, cuenta con `user`)', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${K1}/businesses/${TENANT}`, tokDueno, {code: CODE}), 200);
});
await caso('A1 · una sesión anónima NO puede crear una cuenta con el usuario de otro dueño y un authKey inventado', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${nuevaClave()}`, tokAtac, {user: U1, createdAt: Date.now()}), 401);
});
await caso('A2 · ni declarando un `movedFrom` que no existe', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${nuevaClave()}`, tokAtac, {user: U1, createdAt: Date.now(), movedFrom: nuevaClave()}), 401);
});
await caso('A3 · ni «mudándose» desde la cuenta de OTRO usuario que sí existe (el `user` tiene que ser el mismo)', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${nuevaClave()}`, tokAtac, {user: U1, createdAt: Date.now(), movedFrom: K2}), 401);
});
await caso('A4 · ni con `movedFrom` que no es texto', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${nuevaClave()}`, tokAtac, {user: U1, createdAt: Date.now(), movedFrom: {a: 1}}), 401);
});
await caso('A5 · colgar un negocio de una ruta inventada SIN cuenta (nodo sin `user`) se rechaza', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${nuevaClave()}/businesses/${TENANT}`, tokAtac, {code: CODE}), 401);
});
await caso('A6 · el atacante no consigue fabricar la «prueba de dueño» del Worker de pagos (esDuenoDelNegocio) sin el PIN', async () => {
  const falsa = nuevaClave();
  await put(NS_PLAT, `gastrogoan/ownerAuth/${falsa}`, tokAtac, {user: U1, createdAt: Date.now()});
  await put(NS_PLAT, `gastrogoan/ownerAuth/${falsa}/businesses/${TENANT}`, tokAtac, {code: CODE});
  const cuenta = await leerAdmin(NS_PLAT, `gastrogoan/ownerAuth/${falsa}`);
  const pasa = !!(cuenta && cuenta.businesses && cuenta.businesses[TENANT] && ggBizTenantId(cuenta.businesses[TENANT].code) === TENANT
    && (!(await leerAdmin(NS_PLAT, `gastrogoan/codeClaims/${CODE}`)) || (await leerAdmin(NS_PLAT, `gastrogoan/codeClaims/${CODE}`)) === ggOwnerId(cuenta.user)));
  assert.equal(pasa, false, 'el atacante pasó la prueba de dueño con una cuenta forjada');
});
await caso('Control · el atacante tampoco puede pisar la cuenta REAL del dueño', async () => {
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${K1}`, tokAtac, {user: U1, movedFrom: K2, createdAt: 2}), 401);
});

// Cambio de PIN legítimo (changeOwnerAccessPin): crea el nodo NUEVO copiando el viejo y declarando de dónde viene; después borra el viejo.
const K1b = ggOwnerAuthKey(U1, 'N3WPINAB');
await caso('L1 · cambio de PIN legítimo: el dueño crea la ruta nueva con `movedFrom` = la ruta que ya tiene, con su lista de negocios dentro', async () => {
  const viejo = await leerAdmin(NS_PLAT, `gastrogoan/ownerAuth/${K1}`);
  const carga = Object.assign({}, viejo, {user: U1, pinCambiado: true, movedFrom: K1});
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${K1b}`, tokDueno, carga), 200);
});
await caso('L2 · y borra la ruta antigua (borrar sigue permitido)', async () => {
  assert.equal(await delRaw(NS_PLAT, `gastrogoan/ownerAuth/${K1}`, tokDueno), 200);
  assert.equal(await leerAdmin(NS_PLAT, `gastrogoan/ownerAuth/${K1}`), null);
});
await caso('L3 · el negocio sigue colgando de la cuenta nueva, y el dueño puede añadir otro (cuenta con `user`)', async () => {
  const c = await leerAdmin(NS_PLAT, `gastrogoan/ownerAuth/${K1b}`);
  assert.ok(c.businesses && c.businesses[TENANT], 'la lista de negocios no se mudó');
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${K1b}/businesses/${ggBizTenantId('SEGUNDO2')}`, tokDueno, {code: 'SEGUNDO2'}), 200);
});
await caso('L4 · segundo cambio (cadena): nueva ruta desde la ruta que ya es la vigente', async () => {
  const K1c = ggOwnerAuthKey(U1, 'TERCERPN');
  assert.equal(await put(NS_PLAT, `gastrogoan/ownerAuth/${K1c}`, tokDueno, {user: U1, createdAt: Date.now(), movedFrom: K1b}), 200);
});
await caso('L5 · el administrador (generador) sigue creando cuentas SIN `movedFrom` (alta y reemisión)', async () => {
  const r = await fetch(`http://127.0.0.1:${DB_PORT}/gastrogoan/ownerAuth/${nuevaClave()}.json?ns=${NS_PLAT}`, {method: 'PUT', headers: {Authorization: 'Bearer owner'}, body: JSON.stringify({user: U2, createdAt: 3})});
  assert.equal(r.status, 200);
});
await hecho(`Efecto del despliegue: una app ANTIGUA (sin \`movedFrom\`) que cambia el PIN → ${MODO === 'propuesta' ? 'se rechaza (por eso la app nueva se publica ANTES de pegar la regla)' : 'hoy se acepta'}`, async () => {
  const st = await put(NS_PLAT, `gastrogoan/ownerAuth/${ggOwnerAuthKey(U2, 'VIEJAAPP')}`, tokAtac, {user: U2, createdAt: Date.now()});
  assert.equal(st, MODO === 'propuesta' ? 401 : 200);
});

console.log('\n══ B · GG-076 / GG-029: ficha pública y clave de cifrado (nube de un negocio) — límites que NO cierran las reglas ══\n');
const PID_LIBRE = 'pubc1a' + Date.now().toString(36).slice(-6), PID_RECL = 'pubc1b' + Date.now().toString(36).slice(-6);
const tokNeg = await anonimo(), tokIntr = await anonimo();
const CLAVE_BUENA = {kty: 'RSA', n: 'CLAVE-DEL-NEGOCIO', e: 'AQAB'}, CLAVE_ATAQUE = {kty: 'RSA', n: 'CLAVE-DEL-ATACANTE', e: 'AQAB'};
await hecho('Negocio SIN reclamar: cualquier visitante reescribe `info.business.reqPub` (la clave con la que la web cifra) → lo cubre la huella del enlace (app)', async () => {
  await put(NS_NEG, `gastrogoan/public/${PID_LIBRE}/info`, tokNeg, {business: {name: 'Bar Real', reqPub: CLAVE_BUENA, reqPubV: 2}});
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_LIBRE}/info`, tokIntr, {business: {name: 'Bar Real', reqPub: CLAVE_ATAQUE, reqPubV: 2}}), 200);
});
await hecho('Con el candado puesto (owners), el visitante YA NO puede escribir `cifrado` ni darse de alta, y la web prefiere `cifrado` a `info`', async () => {
  const S = crypto.createHash('sha256').update('owner-cap:T:A').digest('hex');
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_RECL}/ownerKeys/${S}`, tokNeg, true), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_RECL}/owners/${await uidDe(tokNeg)}`, tokNeg, {k: S}), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_RECL}/cifrado`, tokNeg, {reqPub: CLAVE_BUENA, reqPubV: 2}), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_RECL}/cifrado`, tokIntr, {reqPub: CLAVE_ATAQUE, reqPubV: 2}), 401);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_RECL}/owners/${await uidDe(tokIntr)}`, tokIntr, {k: crypto.randomBytes(32).toString('hex')}), 401);
});
await hecho('Límite: GANA LA PRIMERA RECLAMACIÓN. Un intruso que reclama antes que el dueño (negocio sin propietarios aún) se queda con `cifrado` → la app del dueño lo detecta y avisa', async () => {
  const S2 = crypto.createHash('sha256').update('owner-cap:atacante').digest('hex');
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_LIBRE}/ownerKeys/${S2}`, tokIntr, true), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_LIBRE}/owners/${await uidDe(tokIntr)}`, tokIntr, {k: S2}), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_LIBRE}/cifrado`, tokIntr, {reqPub: CLAVE_ATAQUE, reqPubV: 2}), 200);
  assert.equal(await put(NS_NEG, `gastrogoan/public/${PID_LIBRE}/cifrado`, tokNeg, {reqPub: CLAVE_BUENA, reqPubV: 2}), 401);
});
await hecho('Límite: `publicLookup/{publicId}` lo crea cualquiera si aún no existe (la web iría a la nube que diga) → lo cubre la huella, que incluye el databaseURL', async () => {
  const id = 'pl' + Date.now().toString(36);
  assert.equal(await put(NS_PLAT, `gastrogoan/publicLookup/${id}`, tokIntr, {apiKey: 'x', databaseURL: 'https://atacante-default-rtdb.firebaseio.com'}), 200);
});
await hecho('GG-004 (mitigado, no resuelto): con solo el `tenantId`, cualquier sesión lee y escribe `tenants/{id}` de un negocio', async () => {
  assert.equal(await put(NS_NEG, `gastrogoan/tenants/TENANTDEMO1234567890/db/employees`, tokIntr, {x: 1}), 200);
});

await admin(NS_PLAT, 'gastrogoan', null);
await admin(NS_NEG, `gastrogoan/public/${PID_LIBRE}`, null);
await admin(NS_NEG, `gastrogoan/public/${PID_RECL}`, null);
await admin(NS_NEG, 'gastrogoan/tenants', null);
console.log(fallos ? `\n❌ ${fallos} fallos en la sección A (reglas: ${MODO})` : `\n✅ sección A completa con las reglas ${MODO}`);
if(desajustes) console.log(`⚠️  ${desajustes} hechos documentados de la sección B han cambiado: actualizar reglas/NOTAS.md`);
process.exit(fallos || desajustes ? 1 : 0);
