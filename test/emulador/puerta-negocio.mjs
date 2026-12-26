/* La PUERTA del negocio (26/12; GG-004/GG-054), con las reglas reales de cada negocio en el emulador oficial.
 * Hoy va DORMIDA: lo primero que se comprueba es que, sin activarla, nada cambia. Después, que activada echa a quien no tiene clave viva.
 * bash test/emulador/run-puerta-negocio.sh */
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
const DB = process.env.SUP_DB || '9340', AU = process.env.SUP_AUTH || '9349', NS = 'demo-gastrogoan';
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
async function anonimo(){ const j = await (await fetch(`http://127.0.0.1:${AU}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {method: 'POST', headers: {'content-type': 'application/json'}, body: '{"returnSecureToken":true}'})).json(); return {tok: j.idToken, uid: j.localId}; }
const u = (r, s) => `http://127.0.0.1:${DB}/${r}.json?ns=${NS}` + (s ? '&auth=' + encodeURIComponent(s.tok) : '');
const put = async (r, s, v) => (await fetch(u(r, s), {method: v === null ? 'DELETE' : 'PUT', body: v === null ? undefined : JSON.stringify(v)})).status;
const parche = async (r, s, v) => (await fetch(u(r, s), {method: 'PATCH', body: JSON.stringify(v)})).status;
const get = async (r, s) => { const x = await fetch(u(r, s)); return {st: x.status, v: await x.json().catch(() => null)}; };
const adm = (r, v) => fetch(u(r), {method: v === null ? 'DELETE' : 'PUT', headers: {Authorization: 'Bearer owner'}, body: v === null ? undefined : JSON.stringify(v)});
const clave = s => crypto.createHash('sha256').update(s).digest('hex');
const suf = Date.now().toString(36).slice(-5), T = 'NEGOCIO-' + suf, T2 = 'VECINO-' + suf, t = 'gastrogoan/tenants/' + T, a = 'gastrogoan/accesos/' + T;
const [due, due2, ana, luis, intruso] = [await anonimo(), await anonimo(), await anonimo(), await anonimo(), await anonimo()];
const KD = clave('dueño'), KA = clave('ana'), KL = clave('luis');
await adm('gastrogoan', null);
console.log('══ DORMIDA (lo que hay hoy) ══');
await caso('Sin tocar nada, los aparatos leen, escriben, parchean y borran igual que siempre', async () => {
  assert.equal(await put(t + '/db/business', ana, {name: 'Casa'}), 200); assert.equal(await parche(t + '/db', luis, {stock: {1: {qty: 2}}}), 200);
  assert.equal(await put(t + '/ventas/1', ana, {total: 10}), 200); assert.equal((await get(t + '/db', luis)).v.business.name, 'Casa'); assert.equal(await put(t + '/ventas/1', luis, null), 200);
});
await caso('Sin sesión sigue sin entrar nadie', async () => { assert.equal((await get(t)).st, 401); assert.equal(await put(t + '/x', null, 1), 401); });
await caso('Con claves preparadas pero SIN activar, sigue entrando todo el mundo (se puede preparar sin prisas)', async () => {
  assert.equal(await put(`${a}/claves/${KD}`, due, 'propietario'), 200); assert.equal(await put(`${a}/aparatos/${due.uid}`, due, {k: KD}), 200);
  assert.equal(await put(`${a}/claves/${KA}`, due, 'empleado'), 200); assert.equal(await put(`${a}/claves/${KL}`, due, 'empleado'), 200);
  assert.equal(await put(t + '/db/a', intruso, 1), 200);
});
await caso('La primera clave solo puede ser de propietario; con propietario, nadie más crea claves', async () => {
  assert.equal(await put(`gastrogoan/accesos/${T2}/claves/${KA}`, intruso, 'empleado'), 401); assert.equal(await put(`${a}/claves/${clave('falsa')}`, intruso, 'propietario'), 401);
});
await caso('Un empleado dado de alta no puede activar la puerta, crear claves, borrar la de otro ni ascenderse', async () => {
  assert.equal(await put(`${a}/aparatos/${ana.uid}`, ana, {k: KA}), 200); assert.equal(await put(a + '/activo', ana, true), 401); assert.equal(await put(`${a}/claves/${clave('z')}`, ana, 'empleado'), 401);
  assert.equal(await put(`${a}/claves/${KL}`, ana, null), 401); assert.equal(await put(`${a}/claves/${KA}`, ana, 'propietario'), 401); assert.equal(await put(`${a}/aparatos/${due.uid}`, ana, null), 401);
});
await caso('Nadie puede leer las claves ni la lista de aparatos', async () => { for(const r of ['', '/claves', '/aparatos', '/claves/' + KD]) for(const s of [intruso, ana, due]) assert.equal((await get(a + r, s)).st, 401, r); });
console.log('══ ACTIVADA ══');
await caso('La activa el propietario', async () => assert.equal(await put(a + '/activo', due, true), 200));
await caso('Quien solo tiene el código de licencia ya no lee ni escribe nada del negocio', async () => {
  assert.equal((await get(t + '/db', intruso)).st, 401); assert.equal((await get(t + '/db/employees', intruso)).st, 401); assert.equal(await put(t + '/db/a', intruso, 2), 401); assert.equal(await put(t, intruso, null), 401);
  assert.equal(await put(`${a}/aparatos/${intruso.uid}`, intruso, {k: clave('adivinada')}), 401); assert.equal(await put(a + '/activo', intruso, false), 401); assert.equal(await put(a, intruso, null), 401);
});
await caso('El propietario y la empleada siguen trabajando; un aparato nuevo entra presentando su clave', async () => {
  assert.equal(await put(t + '/db/a', due, 3), 200); assert.equal(await put(t + '/ventas/2', ana, {total: 5}), 200); assert.equal((await get(t + '/db', ana)).st, 200);
  assert.equal((await get(t + '/db', luis)).st, 401); assert.equal(await put(`${a}/aparatos/${luis.uid}`, luis, {k: KL}), 200); assert.equal((await get(t + '/db', luis)).st, 200);
  assert.equal(await put(`${a}/aparatos/${due2.uid}`, due2, {k: KD}), 200); assert.equal((await get(t + '/db', due2)).st, 200);
});
await caso('Luis deja el trabajo: se borra su clave y se queda fuera al momento, sin tocar a los demás; no puede volver', async () => {
  assert.equal(await put(`${a}/claves/${KL}`, due, null), 200); assert.equal((await get(t + '/db', luis)).st, 401); assert.equal(await put(t + '/db/a', luis, 9), 401); assert.equal(await put(`${a}/aparatos/${luis.uid}`, luis, {k: KL}), 401);
  assert.equal((await get(t + '/db', ana)).st, 200);
});
await caso('Otro negocio de la misma nube no se entera: sigue abierto como hoy', async () => assert.equal(await put(`gastrogoan/tenants/${T2}/db/a`, intruso, 1), 200));
await caso('La web pública no depende de la puerta: el cliente reserva igual', async () => {
  assert.equal(await put(`gastrogoan/public/pub${suf}/requests/r1`, intruso, {type: 'reserva', createdAt: 1}), 200); assert.equal((await get(`gastrogoan/public/pub${suf}/info`, intruso)).st, 200);
});
await caso('Vuelta atrás: el propietario la desactiva (o se borra el nodo en la consola) y todo queda como antes', async () => {
  assert.equal(await put(a + '/activo', due, false), 200); assert.equal((await get(t + '/db', intruso)).st, 200); await put(a + '/activo', due, true); await adm(a, null); assert.equal((await get(t + '/db', luis)).st, 200);
});
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ la puerta del negocio funciona, y dormida no cambia nada');
process.exit(fallos ? 1 : 0);
