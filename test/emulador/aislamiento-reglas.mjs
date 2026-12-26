/* F04 (2/12): qué puede leer y escribir una sesión ANÓNIMA con las reglas REALES, en el emulador oficial.
 * Fuera de run.sh y de todo.sh (prueba de auditoría). Solo emulador local; no toca la app ni producción.
 * ✅ = el hecho queda demostrado (un ataque funciona, o un control se comporta como debe). ❌ = la hipótesis NO se cumple.
 * Se ejecuta con: bash test/emulador/run-aislamiento.sh */
import assert from 'node:assert/strict';

const DB_PORT = process.env.SUP_DB || '9310', AUTH_PORT = process.env.SUP_AUTH || '9319';
const NEG = 'demo-gastrogoan', PLAT = 'demo-plataforma';
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }

async function anonimo(){
  const r = await fetch(`http://127.0.0.1:${AUTH_PORT}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({returnSecureToken: true})});
  const j = await r.json(); if(!j.idToken) throw new Error('sin sesión anónima: ' + JSON.stringify(j));
  return {tok: j.idToken, uid: j.localId};
}
const url = (ns, ruta, tok) => `http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}${tok ? '&auth=' + encodeURIComponent(tok) : ''}`;
const put = (ns, ruta, s, v) => fetch(url(ns, ruta, s.tok), {method: 'PUT', body: JSON.stringify(v)}).then(r => r.status);
const post = (ns, ruta, s, v) => fetch(url(ns, ruta, s.tok), {method: 'POST', body: JSON.stringify(v)}).then(r => r.status);
const get = async (ns, ruta, s) => { const r = await fetch(url(ns, ruta, s && s.tok)); return {st: r.status, v: await r.json().catch(() => null)}; };
const adm = (ns, ruta, v) => fetch(`http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}`, {method: v === null ? 'DELETE' : 'PUT', headers: {Authorization: 'Bearer owner'}, body: JSON.stringify(v)});

const A = await anonimo(), B = await anonimo(), C = await anonimo();
const sufijo = Date.now().toString(36).slice(-5);

console.log('══ NUBE DE CADA NEGOCIO: aislamiento entre negocios (GG-004) ══\n');
const T1 = 'NEGOCIOUNOT1' + sufijo, T2 = 'NEGOCIODOST2' + sufijo;
await adm(NEG, 'gastrogoan', null);
await adm(NEG, `gastrogoan/tenants/${T1}/db/employees`, [{id: 1, name: 'Ana', pin: 'H3:hash-secreto'}]);
await adm(NEG, `gastrogoan/tenants/${T2}/db/employees`, [{id: 9, name: 'Luis', pin: 'H3:otro-hash'}]);

await caso('Una sesión anónima cualquiera LEE los datos del negocio T1 sabiendo solo su tenantId', async () => {
  const r = await get(NEG, `gastrogoan/tenants/${T1}/db`, A); assert.equal(r.st, 200); assert.ok(r.v && r.v.employees, 'no devolvió datos');
});
await caso('La MISMA sesión lee también el negocio T2: no hay aislamiento entre negocios dentro de un proyecto Firebase', async () => {
  const r = await get(NEG, `gastrogoan/tenants/${T2}/db`, A); assert.equal(r.st, 200); assert.ok(r.v && r.v.employees);
});
await caso('Otra sesión anónima distinta ESCRIBE en los datos de T1 (borra los empleados)', async () => {
  assert.equal(await put(NEG, `gastrogoan/tenants/${T1}/db/employees`, B, []), 200);
  const r = await leerAdm(NEG, `gastrogoan/tenants/${T1}/db/employees`); assert.ok(r === null || (Array.isArray(r) && !r.length), 'los empleados siguen ahí');
});
async function leerAdm(ns, ruta){ return fetch(`http://127.0.0.1:${DB_PORT}/${ruta}.json?ns=${ns}`, {headers: {Authorization: 'Bearer owner'}}).then(r => r.json()); }
await caso('CONTROL: no se puede LISTAR todos los negocios (leer gastrogoan/tenants) → hay que conocer el tenantId', async () => {
  const r = await get(NEG, 'gastrogoan/tenants', A); assert.ok(r.st === 401 || r.st === 403, 'status ' + r.st);
});
await caso('CONTROL: un tenantId de menos de 4 caracteres se rechaza', async () => {
  const s = await put(NEG, 'gastrogoan/tenants/abc/db/x', A, 1); assert.ok(s === 401 || s === 403, 'status ' + s);
});

console.log('\n══ NUBE DE CADA NEGOCIO: buzón público y ficha (GG-062, GG-029, GG-050) ══\n');
const PID = 'pub' + sufijo;
await caso('(GG-062) Una sesión anónima escribe una reserva con people = HTML y fecha de 10 KB: las reglas NO validan ningún campo', async () => {
  const s = await put(NEG, `gastrogoan/public/${PID}/requests/r1`, A, {type: 'reserva', createdAt: Date.now(), people: '<img src=x onerror=alert(1)>', date: 'x'.repeat(10000), clientName: {a: 1}});
  assert.equal(s, 200);
  const v = await leerAdm(NEG, `gastrogoan/public/${PID}/requests/r1`); assert.equal(v.people, '<img src=x onerror=alert(1)>');
});
await caso('(GG-050) El aviso de saturación (public/{id}/saturationEvents) se RECHAZA: no hay regla para ese nodo', async () => {
  const s = await post(NEG, `gastrogoan/public/${PID}/saturationEvents`, A, {ts: Date.now()}); assert.ok(s === 401 || s === 403, 'status ' + s);
});
await caso('CONTROL: orderStatus se puede LISTAR desde el nodo padre (se ven todos los tokens de seguimiento)', async () => {
  await adm(NEG, `gastrogoan/public/${PID}/orderStatus/token-largo-12345678`, {status: 'listo', updatedAt: 1});
  const r = await get(NEG, `gastrogoan/public/${PID}/orderStatus`, B); assert.equal(r.st, 200); assert.ok(r.v && Object.keys(r.v).length);
});

console.log('\n══ PLATAFORMA: nodos compartidos (primera escritura gana) ══\n');
await adm(PLAT, 'gastrogoan', null);
const PIDP = 'pubplat' + sufijo;
await caso('(P1-3) publicLookup: un desconocido registra el publicId de OTRO negocio apuntando a su nube, antes de que el dueño publique', async () => {
  assert.equal(await put(PLAT, `gastrogoan/publicLookup/${PIDP}`, A, {apiKey: 'AIza-del-atacante', databaseURL: 'https://atacante-default-rtdb.firebaseio.com'}), 200);
  const r = await get(PLAT, `gastrogoan/publicLookup/${PIDP}`, null); assert.equal(r.v.databaseURL, 'https://atacante-default-rtdb.firebaseio.com'); // lectura sin sesión
});
await caso('(P1-3) …y el dueño legítimo (otra sesión) ya NO puede corregirlo con su propia nube', async () => {
  const s = await put(PLAT, `gastrogoan/publicLookup/${PIDP}`, B, {apiKey: 'AIza-del-dueno', databaseURL: 'https://dueno-default-rtdb.firebaseio.com'});
  assert.ok(s === 401 || s === 403, 'el dueño SÍ pudo sobrescribir (status ' + s + '): la hipótesis no se cumple');
});
await caso('(P1-4) tenantLookup: la primera sesión fija la nube de un tenantId; otra sesión no puede cambiar su databaseURL', async () => {
  const TL = 'TENLOOKUP' + sufijo + 'ABCD';
  assert.equal(await put(PLAT, `gastrogoan/tenantLookup/${TL}`, A, {apiKey: 'k1', databaseURL: 'https://primera-default-rtdb.firebaseio.com'}), 200);
  const s = await put(PLAT, `gastrogoan/tenantLookup/${TL}`, B, {apiKey: 'k2', databaseURL: 'https://segunda-default-rtdb.firebaseio.com'});
  assert.ok(s === 401 || s === 403, 'status ' + s);
});
await caso('coaching360/{tenantId} lo escribe cualquier sesión anónima', async () => {
  assert.equal(await put(PLAT, `gastrogoan/coaching360/COACH${sufijo}1234`, C, {name: 'falso'}), 200);
});
await caso('ownerLinked: el primero que escribe gana; quien llega después (el dueño real) se rechaza', async () => {
  const K = 'authkeydeprueba' + sufijo + 'xx';
  assert.equal(await put(PLAT, `gastrogoan/ownerLinked/${K}`, A, 'uid-del-atacante-0123456789'), 200);
  const s = await put(PLAT, `gastrogoan/ownerLinked/${K}`, B, 'uid-del-dueno-real-0123456789'); assert.ok(s === 401 || s === 403, 'status ' + s);
});
await caso('CONTROL: una sesión anónima NO puede listar los negocios (gastrogoan/public): solo el administrador, para «Medir» de Plataforma', async () => {
  const r = await get(PLAT, 'gastrogoan/public', A); assert.ok(r.st === 401 || r.st === 403, 'status ' + r.st);   // sin ?shallow: `get` añade «.json» detrás y la dirección salía rota (400), que ni abría ni cerraba nada
});
await caso('CONTROL: no se puede escribir en las listas de licencias (issuedCodes) sin ser el administrador', async () => {
  const s = await put(PLAT, 'gastrogoan/issuedCodes/ABCD2345', A, {x: 1}); assert.ok(s === 401 || s === 403, 'status ' + s);
});

console.log(fallos ? `\n❌ ${fallos} comprobaciones no se cumplen (revisar: pueden ser hipótesis falsas)` : '\n✅ todas las comprobaciones de aislamiento y de nodos compartidos quedan demostradas contra las reglas REALES');
process.exit(fallos ? 1 : 0);
