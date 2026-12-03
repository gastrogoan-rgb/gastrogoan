/* C1 sin correo (3/12): ¿se puede proteger lo sensible de un negocio con una «capacidad» que solo conoce el propietario (derivada de usuario + PIN),
 * sin correo y sin tocar a los demás? Se prueba con las reglas del repositorio (reglas/reglas-de-cada-negocio.json, que incluyen owners, ownerKeys y cifrado; las aplica tools/aplicar-reglas-capacidad.mjs) en el emulador.
 * ✅ = se comporta como debe. NO está en run.sh ni en todo.sh (es una prueba de diseño; las reglas NO están publicadas).
 * Se ejecuta con: bash test/emulador/run-capacidad-dueno.sh */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const DB_PORT = process.env.SUP_DB || '9320', AUTH_PORT = process.env.SUP_AUTH || '9329', NEG = 'demo-gastrogoan';
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
async function anonimo(){
  const r = await fetch(`http://127.0.0.1:${AUTH_PORT}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({returnSecureToken: true})});
  const j = await r.json(); if(!j.idToken) throw new Error('sin sesión anónima'); return {tok: j.idToken, uid: j.localId};
}
const url = (ruta, tok) => `http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${NEG}${tok ? '&auth=' + encodeURIComponent(tok) : ''}`;
const put = (ruta, s, v) => fetch(url(ruta, s.tok), {method: 'PUT', body: JSON.stringify(v)}).then(r => r.status);
const get = async (ruta, s) => { const r = await fetch(url(ruta, s && s.tok)); return {st: r.status, v: await r.json().catch(() => null)}; };
const adm = (ruta, v) => fetch(`http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${NEG}`, {method: v === null ? 'DELETE' : 'PUT', headers: {Authorization: 'Bearer owner'}, body: JSON.stringify(v)});
// S como lo derivaría la app: SHA-256 de (tenantId + authKey) en hexadecimal (64 caracteres); el authKey sale de usuario + PIN y no viaja
const capacidad = (tenant, authKey) => crypto.createHash('sha256').update('owner-cap:' + tenant + ':' + authKey).digest('hex');

const A = await anonimo(), A2 = await anonimo(), B = await anonimo(), C = await anonimo();
const suf = Date.now().toString(36).slice(-5);
const ID = 'pub' + suf, ID2 = 'otro' + suf;
const S = capacidad('tenant-' + suf, 'authkey-secreto-del-dueno');
await adm('gastrogoan', null);
console.log('══ CAPACIDAD DEL PROPIETARIO (reglas candidatas, sin correo) ══\n');

await caso('ANTES de que nadie reclame, cualquiera sigue escribiendo la ficha pública y la clave de cifrado (migración: ningún negocio queda fuera ni peor)', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/info/business`, B, {name: 'Casa Paco'}), 200);
  assert.equal(await put(`gastrogoan/public/${ID}/cifrado`, B, {reqPub: {kty: 'RSA', n: 'antes', e: 'AQAB'}, reqPubV: 2}), 200);
});
await caso('El propietario (aparato A) reclama: crea su capacidad y se da de alta', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/ownerKeys/${S}`, A, true), 200);
  assert.equal(await put(`gastrogoan/public/${ID}/owners/${A.uid}`, A, {k: S}), 200);
});
await caso('DESPUÉS: un atacante con solo el publicId NO puede cambiar la clave de cifrado de las solicitudes ni borrarla (GG-076)', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/cifrado`, B, {reqPub: {kty: 'RSA', n: 'atacante', e: 'AQAB'}, reqPubV: 2}), 401);
  assert.equal(await put(`gastrogoan/public/${ID}/cifrado/reqPub`, B, null), 401);
});
await caso('La ficha operativa (carta, aforo, horarios) sigue abierta a cualquier aparato con sesión: una tablet de empleado puede publicarla', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/info/business`, B, {name: 'Casa Paco (tablet de empleado)'}), 200);
});
await caso('El atacante no puede darse de alta con una capacidad inventada ni adivinada', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/owners/${B.uid}`, B, {k: 'x'.repeat(64)}), 401);
});
await caso('El atacante no puede crear otra capacidad (ya hay propietario) ni suplantar el uid de otro', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/ownerKeys/${'y'.repeat(64)}`, B, true), 401);
  assert.equal(await put(`gastrogoan/public/${ID}/owners/${A.uid}`, B, {k: S}), 401);
});
await caso('Nadie puede LEER las capacidades ni los propietarios (si no, se copiaría S)', async () => {
  assert.equal((await get(`gastrogoan/public/${ID}/ownerKeys`, B)).st, 401); assert.equal((await get(`gastrogoan/public/${ID}/owners`, B)).st, 401); assert.equal((await get(`gastrogoan/public/${ID}/ownerKeys/${S}`, C)).st, 401);
});
await caso('El propietario sigue escribiendo la clave de cifrado desde su aparato', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/cifrado`, A, {reqPub: {kty: 'RSA', n: 'dueno', e: 'AQAB'}, reqPubV: 2}), 200);
});
await caso('Un SEGUNDO aparato del propietario (que entra con usuario + PIN y deriva la misma S) se da de alta y escribe', async () => {
  assert.equal(await put(`gastrogoan/public/${ID}/owners/${A2.uid}`, A2, {k: S}), 200);
  assert.equal(await put(`gastrogoan/public/${ID}/cifrado`, A2, {reqPub: {kty: 'RSA', n: 'dueno2', e: 'AQAB'}, reqPubV: 2}), 200);
});
await caso('Todo el mundo sigue LEYENDO la ficha pública (la web de reservas) y la web sigue escribiendo su buzón y sus candados', async () => {
  assert.equal((await get(`gastrogoan/public/${ID}/info/business`, C)).st, 200);
  assert.equal(await put(`gastrogoan/public/${ID}/requests/r1`, C, {type: 'reserva', createdAt: 1}), 200);
  assert.equal(await put(`gastrogoan/public/${ID}/aforoHold/2026-12-03/0`, C, 3), 200);
});
await caso('Otro negocio SIN reclamar (ID2) no se ve afectado: su clave de cifrado sigue como hoy', async () => {
  assert.equal(await put(`gastrogoan/public/${ID2}/cifrado`, B, {reqPub: {kty: 'RSA', n: 'otro', e: 'AQAB'}, reqPubV: 2}), 200);
});
await caso('Dos negocios son independientes: la capacidad de uno no abre el otro', async () => {
  assert.equal(await put(`gastrogoan/public/${ID2}/ownerKeys/${S}`, A, true), 200);   // A reclama el ID2 con SU capacidad
  assert.equal(await put(`gastrogoan/public/${ID2}/owners/${A.uid}`, A, {k: S}), 200);
  assert.equal(await put(`gastrogoan/public/${ID2}/cifrado`, B, {reqPub: {kty: 'RSA', n: 'x', e: 'AQAB'}, reqPubV: 2}), 401);
  assert.equal(await put(`gastrogoan/public/${ID}/owners/${A.uid}`, A, {k: S}), 200);   // y A sigue siendo propietario del primero
});
await caso('Sembrar una clave basura ANTES de que el dueño reclame no lo deja fuera (el atacante no puede bloquear la protección)', async () => {
  const ID3 = 'tres' + suf, S3 = capacidad('t3', 'k3');
  assert.equal(await put(`gastrogoan/public/${ID3}/ownerKeys/${'z'.repeat(64)}`, B, true), 200);
  assert.equal(await put(`gastrogoan/public/${ID3}/ownerKeys/${S3}`, A, true), 200);
  assert.equal(await put(`gastrogoan/public/${ID3}/owners/${A.uid}`, A, {k: S3}), 200);
  assert.equal(await put(`gastrogoan/public/${ID3}/cifrado`, B, {reqPub: {kty: 'RSA', n: 'x', e: 'AQAB'}, reqPubV: 2}), 401);
});
await caso('Límite honesto: la primera reclamación la gana quien llegue antes (quien conozca el publicId antes que el dueño)', async () => {
  const ID4 = 'cuatro' + suf, SB = capacidad('t4', 'del-atacante');
  assert.equal(await put(`gastrogoan/public/${ID4}/ownerKeys/${SB}`, B, true), 200);
  assert.equal(await put(`gastrogoan/public/${ID4}/owners/${B.uid}`, B, {k: SB}), 200);
  assert.equal(await put(`gastrogoan/public/${ID4}/cifrado`, A, {reqPub: {kty: 'RSA', n: 'dueno-real', e: 'AQAB'}, reqPubV: 2}), 401);   // queda demostrado: es el riesgo residual que se documenta
});
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ la capacidad del propietario protege lo sensible sin correo, con las reglas candidatas');
process.exit(fallos ? 1 : 0);
