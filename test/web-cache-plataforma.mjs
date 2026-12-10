// Auditoría C (tanda 5): la web de reservas preguntaba a la plataforma (publicSlugs/publicLookup) y al Worker (/stripe/estado) en CADA visita.
// Ahora recuerda 10 min lo bueno en el navegador del cliente. Regla: un fallo o un «no existe» NUNCA se cachea. Se cuentan las peticiones reales
// (red simulada, ningún Firebase real). ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = Number(process.env.PUERTO || 8988);
const web = spawn('python3', ['-m', 'http.server', String(PUERTO)], {cwd: RAIZ, stdio: 'ignore'});
await new Promise(r => setTimeout(r, 1200));
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
const peticiones = [];   // {tipo:'plat'|'worker', ruta}
let modo = {plat: 'ok', worker: {activo: true}};   // lo que contesta la «plataforma» y el «Worker»
await pag.setRequestInterception(true);
pag.on('request', r => {
  const u = r.url();
  if(/platform|plataforma-gastrogoan-default-rtdb/.test(u) && /\.json/.test(u)){
    peticiones.push({tipo: 'plat', ruta: u.replace(/^.*firebasedatabase\.app\//, '').replace(/\.json.*$/, '')});
    const cors = {'access-control-allow-origin': '*'};
    if(modo.plat === '500') return r.respond({status: 500, headers: cors, body: 'x'});
    if(modo.plat === 'null') return r.respond({status: 200, headers: cors, contentType: 'application/json', body: 'null'});
    return r.respond({status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(/publicSlugs/.test(u) ? 'pubcache01' : {apiKey: 'k', databaseURL: 'https://neg-default-rtdb.firebaseio.com'})});
  }
  if(/workers\.dev/.test(u)){
    peticiones.push({tipo: 'worker', ruta: u});
    const cors = {'access-control-allow-origin': '*'};
    if(modo.worker === '500') return r.respond({status: 500, headers: cors, body: 'x'});
    return r.respond({status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(modo.worker)});
  }
  /firebase|gstatic|googleapis|qrserver/.test(u) ? r.abort() : r.continue();
});
const URL = `http://127.0.0.1:${PUERTO}/reservagastrogoan.html?neg=pubcache01`;
const cuenta = tipo => peticiones.filter(p => p.tipo === tipo).length;
const w = ms => new Promise(r => setTimeout(r, ms));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const limpiar = async () => { await pag.evaluate(() => { try{ localStorage.clear(); sessionStorage.clear(); }catch(e){} }); peticiones.length = 0; };
await pag.goto(URL, {waitUntil: 'domcontentloaded'}); await w(800);

await caso('Segunda visita: la guía de la plataforma sale de la caché (0 peticiones nuevas)', async () => {
  modo = {plat: 'ok', worker: {activo: true}}; await limpiar();
  await pag.goto(URL, {waitUntil: 'domcontentloaded'}); await w(900);
  const primera = cuenta('plat'); assert.ok(primera >= 1, 'la primera visita debe preguntar a la plataforma');
  peticiones.length = 0;
  await pag.goto('about:blank'); await pag.goto(URL, {waitUntil: 'domcontentloaded'}); await w(900);
  assert.equal(cuenta('plat'), 0, 'la segunda visita volvió a preguntar: ' + JSON.stringify(peticiones));
});
await caso('Un FALLO de la plataforma (HTTP 500) no se cachea: se vuelve a preguntar', async () => {
  modo = {plat: '500', worker: {activo: true}}; await limpiar();
  const r1 = await pag.evaluate(async () => { const v = await consultarPlataformaConCache('gastrogoan/publicLookup/pubfallo01'); return v; });
  const n1 = cuenta('plat'); await pag.evaluate(async () => { await consultarPlataformaConCache('gastrogoan/publicLookup/pubfallo01'); });
  assert.equal(r1, null); assert.ok(cuenta('plat') >= n1 + 1, 'el fallo se quedó en caché');
  modo.plat = 'ok'; peticiones.length = 0;
  const v = await pag.evaluate(async () => consultarPlataformaConCache('gastrogoan/publicLookup/pubfallo01'));
  assert.ok(v && v.databaseURL, 'recuperado el servicio debe devolver la guía'); assert.equal(cuenta('plat'), 1);
  peticiones.length = 0; await pag.evaluate(async () => { await consultarPlataformaConCache('gastrogoan/publicLookup/pubfallo01'); });
  assert.equal(cuenta('plat'), 0, 'lo bueno sí se recuerda');
});
await caso('Un «no existe» (null) tampoco se cachea: un negocio recién dado de alta aparece enseguida', async () => {
  modo = {plat: 'null', worker: {activo: true}}; await limpiar();
  await pag.evaluate(async () => { await consultarPlataformaConCache('gastrogoan/publicSlugs/nuevoneg'); });
  const n1 = cuenta('plat'); await pag.evaluate(async () => { await consultarPlataformaConCache('gastrogoan/publicSlugs/nuevoneg'); });
  assert.ok(cuenta('plat') >= n1 + 1, 'el null se quedó en caché');
  modo.plat = 'ok'; peticiones.length = 0;
  const v = await pag.evaluate(async () => consultarPlataformaConCache('gastrogoan/publicSlugs/nuevoneg'));
  assert.equal(v, 'pubcache01');
});
await caso('La caché caduca a los 10 minutos', async () => {
  modo = {plat: 'ok', worker: {activo: true}}; await limpiar();
  await pag.evaluate(async () => { await consultarPlataformaConCache('gastrogoan/publicLookup/pubttl01'); });
  await pag.evaluate(() => { const k = 'gg_cache_plat:gastrogoan/publicLookup/pubttl01', o = JSON.parse(localStorage.getItem(k)); o.t -= 11 * 60000; localStorage.setItem(k, JSON.stringify(o)); });
  peticiones.length = 0; await pag.evaluate(async () => { await consultarPlataformaConCache('gastrogoan/publicLookup/pubttl01'); });
  assert.equal(cuenta('plat'), 1);
});
await caso('Sin localStorage ni sessionStorage (navegador que lanza) la página sigue funcionando, solo sin caché', async () => {
  modo = {plat: 'ok', worker: {activo: true}}; await limpiar();
  const v = await pag.evaluate(async () => {
    const g = Object.getOwnPropertyDescriptor(window, 'localStorage'), s = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    Object.defineProperty(window, 'localStorage', {configurable: true, get(){ throw new Error('bloqueado'); }});
    Object.defineProperty(window, 'sessionStorage', {configurable: true, get(){ throw new Error('bloqueado'); }});
    try{ return await consultarPlataformaConCache('gastrogoan/publicLookup/pubsin01'); } finally { Object.defineProperty(window, 'localStorage', g); Object.defineProperty(window, 'sessionStorage', s); }
  });
  assert.ok(v && v.apiKey);
});
await caso('Worker: «activo: true» se recuerda 10 min (1 petición en dos visitas)', async () => {
  modo = {plat: 'ok', worker: {activo: true}}; await limpiar();
  await pag.evaluate(() => { publicId = 'pubstripe01'; pagoOnlineActivo = false; comprobarPagoOnline(); }); await w(400);
  assert.equal(cuenta('worker'), 1);
  assert.equal(await pag.evaluate(() => pagoOnlineActivo), true);
  await pag.evaluate(() => { pagoOnlineActivo = false; comprobarPagoOnline(); }); await w(400);
  assert.equal(cuenta('worker'), 1, 'la segunda llamada volvió al Worker');
  assert.equal(await pag.evaluate(() => pagoOnlineActivo), true, 'desde la caché debe seguir activo');
});
await caso('Worker: «activo: false» y un fallo (500) NO se cachean', async () => {
  modo = {plat: 'ok', worker: {activo: false}}; await limpiar();
  await pag.evaluate(() => { publicId = 'pubstripe02'; comprobarPagoOnline(); }); await w(300);
  await pag.evaluate(() => { comprobarPagoOnline(); }); await w(300);
  assert.equal(cuenta('worker'), 2, 'el «no» se quedó en caché');
  modo.worker = '500'; peticiones.length = 0;
  await pag.evaluate(() => { comprobarPagoOnline(); }); await w(300);
  await pag.evaluate(() => { comprobarPagoOnline(); }); await w(300);
  assert.equal(cuenta('worker'), 2, 'el fallo se quedó en caché'); assert.equal(await pag.evaluate(() => pagoOnlineActivo), false);
  modo.worker = {activo: true}; peticiones.length = 0;
  await pag.evaluate(() => { comprobarPagoOnline(); }); await w(300);
  assert.equal(await pag.evaluate(() => pagoOnlineActivo), true);
});
await navegador.close(); web.kill();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ la web de reservas cachea lo bueno y nunca un fallo');
process.exit(fallos ? 1 : 0);
