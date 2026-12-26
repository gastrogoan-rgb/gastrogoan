// Repuesto automático de la web de reservas (worker/repuesto-reservas-worker.js): cuándo cambia, cuándo NO y qué contesta a UptimeRobot.
import assert from 'node:assert/strict';
let n = 0, fallos = 0;
const PAG = 'GastroGoan ' + 'x'.repeat(12000);
const real = globalThis.fetch;
async function mundo({proxied = false, servidor = 'bien', repuesto = 'bien', hace = 60, registros, env = {}, api = 200}){
  const W = (await import('../worker/repuesto-reservas-worker.js?' + (++n))).default;
  const cambios = [], pedidas = []; let k = 0;
  const reg = {id: 'r1', name: 'reservas.gastrogoan.com', type: 'A', content: '5.222.10.11', proxied, modified_on: new Date(Date.now() - hace * 60000).toISOString()};
  globalThis.fetch = async (u, o = {}) => {
    u = String(u); pedidas.push(u);
    if(u.startsWith('https://api.cloudflare.com')){
      if(api !== 200) return new Response('{"success":false}', {status: api});
      if(o.method === 'PATCH'){ cambios.push(JSON.parse(o.body)); return Response.json({success: true, result: {}}); }
      assert.equal(o.method, 'GET', 'nunca se borra ni se crea nada'); return Response.json({success: true, result: registros || [reg]});
    }
    const que = u.startsWith('https://gastrogoan-reservas.pages.dev') ? repuesto : (Array.isArray(servidor) ? servidor[k++] : servidor);
    if(que === 'caido') throw new Error('sin conexión');
    if(que === 'error') return new Response('fallo', {status: 503});
    if(que === 'vacia') return new Response('ok', {status: 200});
    if(que === 'negocio') return new Response(PAG, {status: 404, headers: {'content-type': 'text/html; charset=utf-8'}});
    if(que === 'falta') return new Response('', {status: 404, headers: {'content-type': 'image/png'}});
    if(que === 'redir') return new Response(null, {status: 308, headers: {location: 'https://gastrogoan-reservas.pages.dev/otra'}});
    return new Response(PAG, {status: 200});
  };
  const E = {CF_API_TOKEN: 't', ZONE_ID: 'z', ...env};
  return {W, E, cambios, pedidas, pasar: () => { let p; W.scheduled({}, {...E, ESPERA_MS: 0}, {waitUntil: q => { p = q; }}); return p; }};
}
const caso = async (t, f) => { try{ await f(); console.log('✅ ' + t); }catch(e){ fallos++; console.log('❌ ' + t + '\n   ' + e.message); } };
const cambia = (t, m, esperado) => caso(t, async () => { const x = await mundo(m); await x.pasar(); assert.deepEqual(x.cambios, esperado); });

await cambia('servidor sano: no toca nada', {}, []);
for(const s of ['caido', 'error', 'vacia']) await cambia(`servidor «${s}» 3 veces: entra el repuesto`, {servidor: s}, [{proxied: true, ttl: 1}]);
await cambia('un fallo suelto no mueve nada', {servidor: ['bien', 'caido', 'bien']}, []);
await cambia('falla dos y vuelve: no mueve nada', {servidor: ['caido', 'caido', 'bien']}, []);
await cambia('caen los dos: no toca nada', {servidor: 'caido', repuesto: 'caido'}, []);
await cambia('el servidor vuelve: se le devuelve', {proxied: true, hace: 11}, [{proxied: false, ttl: 60}]);
await cambia('vuelve a los 5 minutos: espera, para no ir y venir', {proxied: true, hace: 5}, []);
await cambia('con el repuesto y el servidor a medias: sigue el repuesto', {proxied: true, servidor: ['bien', 'caido', 'bien']}, []);
await cambia('en pausa solo mira', {servidor: 'caido', env: {PAUSA: 'si'}}, []);
await caso('con el repuesto, al servidor se le mira por su dirección directa', async () => { const x = await mundo({proxied: true}); await x.pasar(); assert.ok(x.pedidas.includes('https://5-222-10-11.sslip.io/')); assert.ok(!x.pedidas.includes('https://reservas.gastrogoan.com/')); });
await caso('dos registros o un CNAME: se niega a tocar', async () => { for(const r of [[], [1, 2].map(i => ({id: i, name: 'reservas.gastrogoan.com', type: 'A', content: '1.1.1.1'})), [{id: 1, name: 'reservas.gastrogoan.com', type: 'CNAME'}]]){ const x = await mundo({servidor: 'caido', registros: r}); await assert.rejects(x.pasar()); assert.deepEqual(x.cambios, []); } });
const est = async m => { const x = await mundo(m); const r = await x.W.fetch(new Request('https://repuesto.x.workers.dev/'), x.E); return {s: r.status, j: await r.json(), x}; };
await caso('aviso: 200 si todo va bien', async () => assert.equal((await est({})).s, 200));
await caso('aviso: 503 con el servidor caído, con el repuesto puesto, sin repuesto, en pausa, sin clave o clave caducada', async () => {
  for(const m of [{servidor: 'caido'}, {proxied: true}, {repuesto: 'caido'}, {env: {PAUSA: 'si'}}, {env: {CF_API_TOKEN: ''}}, {api: 403}]) assert.equal((await est(m)).s, 503, JSON.stringify(m)); });
await caso('la dirección pública no gasta la API en cada visita', async () => { const {x} = await est({}); const a = x.pedidas.length; await x.W.fetch(new Request('https://repuesto.x.workers.dev/'), x.E); assert.equal(x.pedidas.length, a); });
await caso('una visita al dominio recibe la web, con su enlace entero', async () => { const x = await mundo({}); const r = await x.W.fetch(new Request('https://reservas.gastrogoan.com/bar?n=a&k=b'), x.E); assert.equal(r.status, 200); assert.equal(r.headers.get('x-servido-por'), 'repuesto'); assert.ok(x.pedidas.includes('https://gastrogoan-reservas.pages.dev/bar?n=a&k=b')); assert.ok((await r.text()).includes('GastroGoan')); });
await caso('el enlace de un negocio (/casapaco) contesta 200, como el servidor; un fichero que falta sigue en 404', async () => { for(const [q, c] of [['negocio', 200], ['falta', 404]]){ const x = await mundo({repuesto: q}); assert.equal((await x.W.fetch(new Request('https://reservas.gastrogoan.com/casapaco'), x.E)).status, c); } });
await caso('una redirección no saca al cliente a pages.dev', async () => { const x = await mundo({repuesto: 'redir'}); const r = await x.W.fetch(new Request('https://reservas.gastrogoan.com/x'), x.E); assert.equal(r.headers.get('location'), '/otra'); });
await caso('el módulo solo exporta `default` (Cloudflare rechaza otra cosa)', async () => assert.deepEqual(Object.keys(await import('../worker/repuesto-reservas-worker.js')), ['default']));
globalThis.fetch = real;
console.log(fallos ? `❌ ${fallos} fallos` : '✅ repuesto de reservas: todos los casos pasaron');
process.exit(fallos ? 1 : 0);
