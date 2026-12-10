/* GG-042b / tarea B (10/12): qué dejan hacer las reglas de la PLATAFORMA con `public/`, en el emulador oficial (REST, sin navegador).
 *   MODO=actuales → las reglas del repositorio: el administrador puede listar Y borrar `public` (lo necesita «Limpiar espejos de prueba»; sin
 *                    `.write` en `public` el borrado daba «permiso denegado»), un anónimo NO puede borrar, y el flujo real (publicar el espejo,
 *                    solicitudes, aforo) sigue entero. También deja constancia del hueco: un anónimo SIGUE pudiendo crear `info` de un id nuevo.
 *   MODO=candada  → las mismas + «solo se crea public/$id/info si ya existe publicLookup/$id»: cierra el hueco, pero CORTA a un negocio que aún
 *                    publica su espejo en la plataforma (reglas antiguas) porque nunca ha tenido guía. Por eso NO está en el repositorio (ver reglas/NOTAS.md).
 * Se ejecuta con: bash test/emulador/run-limpieza-plataforma.sh (puertos propios 9590/9591). ✅ = el hecho queda demostrado. */
import assert from 'node:assert/strict';
const MODO = process.env.MODO || 'actuales';
const DBP = process.env.LP_DB || '9590', AUTHP = process.env.LP_AUTH || '9591', NS = 'demo-plataforma';
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ [' + MODO + '] ' + n); } catch(e){ fallos++; console.log('❌ [' + MODO + '] ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
async function sesion(cuerpo){
  const r = await fetch(`http://127.0.0.1:${AUTHP}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({returnSecureToken: true, ...cuerpo})});
  const j = await r.json(); if(!j.idToken) throw new Error('sin sesión: ' + JSON.stringify(j)); return {tok: j.idToken, uid: j.localId};
}
const url = (ruta, s, extra = '') => `http://127.0.0.1:${DBP}/${ruta}.json?ns=${NS}${s ? '&auth=' + encodeURIComponent(s.tok) : ''}${extra}`;
const env = (m, ruta, s, v) => fetch(url(ruta, s), {method: m, body: v === undefined ? undefined : JSON.stringify(v)});
const raiz = async ruta => (await fetch(`http://127.0.0.1:${DBP}/${ruta}.json?ns=${NS}`, {headers: {Authorization: 'Bearer owner'}})).json();
const sembrar = (ruta, v) => fetch(`http://127.0.0.1:${DBP}/${ruta}.json?ns=${NS}`, {method: v === null ? 'DELETE' : 'PUT', headers: {Authorization: 'Bearer owner'}, body: JSON.stringify(v)});
const denegado = st => st === 401 || st === 403;

const A = await sesion({}), B = await sesion({});
const ADMIN = await sesion({email: 'gastrogoan@gmail.com', password: 'clave-de-prueba-123'});
const sf = Date.now().toString(36).slice(-5);
const NUEVO = 'prueba' + sf + 'nuevo0000000', EXIST = 'prueba' + sf + 'existe00000', CONGUIA = 'prueba' + sf + 'conguia0000';
const info = nombre => ({business: {name: nombre}, cocinaCargaActiva: true});
await sembrar('gastrogoan', null);
await sembrar('gastrogoan/public/' + EXIST + '/info', info('Negocio que ya publica'));

if(MODO === 'actuales'){
  await caso('HUECO conocido: un anónimo CREA el espejo (`info`) de un id que nadie ha dado de alta', async () => {
    const st = (await env('PUT', 'gastrogoan/public/' + NUEVO + '/info', A, info('Restaurante de Prueba'))).status; assert.equal(st, 200);
  });
  await caso('El administrador LISTA public (consulta superficial) y un anónimo no', async () => {
    const ad = await env('GET', 'gastrogoan/public', ADMIN, undefined); assert.equal(ad.status, 200);
    const r = await fetch(url('gastrogoan/public', ADMIN, '&shallow=true')); assert.equal(r.status, 200); assert.ok(Object.keys(await r.json()).includes(NUEVO));
    assert.ok(denegado((await fetch(url('gastrogoan/public', A, '&shallow=true'))).status));
  });
  await caso('Un anónimo NO puede borrar espejos (ni uno ni por lote multi-ruta): siguen ahí', async () => {
    assert.ok(denegado((await env('DELETE', 'gastrogoan/public/' + NUEVO, A)).status));
    assert.ok(denegado((await env('PATCH', 'gastrogoan/public', A, {[NUEVO]: null, [EXIST]: null})).status));
    assert.ok(await raiz('gastrogoan/public/' + NUEVO + '/info') && await raiz('gastrogoan/public/' + EXIST + '/info'));
  });
  await caso('Un anónimo tampoco puede escribir el nodo `public` entero ni reemplazar un negocio con PUT a su raíz', async () => {
    assert.ok(denegado((await env('PUT', 'gastrogoan/public/' + EXIST, A, {x: 1})).status));
    assert.ok(denegado((await env('PUT', 'gastrogoan/public', A, {})).status));
    assert.ok(await raiz('gastrogoan/public/' + EXIST + '/info'));
  });
  await caso('El administrador BORRA por lote (PATCH multi-ruta de nulls) justo lo que se le pide y deja el resto', async () => {
    for(let i = 0; i < 5; i++) await sembrar('gastrogoan/public/lote' + sf + i, {info: info('Restaurante de Prueba')});
    const cuerpo = {}; for(let i = 0; i < 5; i++) cuerpo['lote' + sf + i] = null;
    assert.equal((await env('PATCH', 'gastrogoan/public', ADMIN, cuerpo)).status, 200);
    const resto = Object.keys((await raiz('gastrogoan/public')) || {});
    assert.ok(!resto.some(k => k.startsWith('lote' + sf)), 'quedaron del lote'); assert.ok(resto.includes(EXIST) && resto.includes(NUEVO));
  });
  await caso('El administrador borra un negocio suelto', async () => {
    assert.equal((await env('DELETE', 'gastrogoan/public/' + NUEVO, ADMIN)).status, 200); assert.equal(await raiz('gastrogoan/public/' + NUEVO), null);
  });
  await caso('El flujo REAL sigue entero: un negocio publica y reescribe su espejo, entra una solicitud, suma aforo y se publica su guía', async () => {
    assert.equal((await env('PUT', 'gastrogoan/public/' + EXIST + '/info', B, info('Negocio que ya publica'))).status, 200);
    assert.equal((await env('PUT', 'gastrogoan/public/' + EXIST + '/requests/r1', B, {type: 'reserva', createdAt: Date.now()})).status, 200);
    assert.equal((await env('PUT', 'gastrogoan/public/' + EXIST + '/aforoHold/2026-12-10/0', B, 4)).status, 200);
    assert.equal((await env('PUT', 'gastrogoan/publicLookup/' + EXIST, B, {apiKey: 'k', databaseURL: 'https://x-default-rtdb.firebaseio.com'})).status, 200);
  });
}else{
  await sembrar('gastrogoan/public/' + EXIST + '/info', info('Negocio que ya publica'));
  await caso('CIERRA el hueco: un anónimo ya NO crea el espejo de un id sin guía', async () => {
    assert.ok(denegado((await env('PUT', 'gastrogoan/public/' + NUEVO + '/info', A, info('Restaurante de Prueba'))).status));
    assert.ok(denegado((await env('PUT', 'gastrogoan/public/' + NUEVO + '/info/business/name', A, 'Restaurante de Prueba')).status));
    assert.equal(await raiz('gastrogoan/public/' + NUEVO), null);
  });
  await caso('Sigue funcionando para quien ya tiene guía (se publica la guía y luego el espejo) y para el que ya tenía espejo', async () => {
    assert.equal((await env('PUT', 'gastrogoan/publicLookup/' + CONGUIA, B, {apiKey: 'k', databaseURL: 'https://x-default-rtdb.firebaseio.com'})).status, 200);
    assert.equal((await env('PUT', 'gastrogoan/public/' + CONGUIA + '/info', B, info('Con guía'))).status, 200);
    assert.equal((await env('PUT', 'gastrogoan/public/' + EXIST + '/info', B, info('Negocio que ya publica'))).status, 200);
  });
  await caso('Y el administrador puede crear sin guía', async () => {
    assert.equal((await env('PUT', 'gastrogoan/public/' + NUEVO + '/info', ADMIN, info('Alta del admin'))).status, 200);
  });
  await caso('⚠️ COSTE: un negocio con reglas antiguas que aún publica SU PRIMER espejo en la plataforma (nunca ha tenido guía) se queda sin web de reservas', async () => {
    const SIN = 'prueba' + sf + 'antiguas000';
    assert.ok(denegado((await env('PUT', 'gastrogoan/public/' + SIN + '/info', A, info('Bar de verdad'))).status), 'si esto pasa, la regla ya no corta (¿cambió el flujo?)');
  });
  await caso('⚠️ HUECO que NO cierra: el resto de nodos de `public/$id` (aforoHold, cifrado…) siguen pudiendo crear un id nuevo', async () => {
    const OTRO = 'prueba' + sf + 'otronodo000';
    assert.equal((await env('PUT', 'gastrogoan/public/' + OTRO + '/aforoHold/2026-12-10/0', A, 1)).status, 200);
  });
}
console.log(fallos ? `\n❌ ${fallos} fallos` : `\n✅ los casos de reglas de la limpieza de la plataforma (${MODO}) pasaron`);
process.exit(fallos ? 1 : 0);
