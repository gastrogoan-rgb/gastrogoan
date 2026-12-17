// PRUEBA REAL DE LA NUBE (17/12, dueño: «que se vea que la nube funciona de verdad» y «lo de reservas y pedidos online solo en la configuración»).
// El botón «Probar la nube» solo miraba el color del indicador. Ahora ESCRIBE un valor, lo LEE de vuelta y lo borra; si la nube contesta pero no guarda, lo dice.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const page = await browser.newPage(); await page.setViewport({width:390, height:800});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await page.goto('http://localhost:8950/dist/index.html#home', {waitUntil:'domcontentloaded'});
await page.waitForFunction(() => typeof DB !== 'undefined' && DB && DB.business, {timeout: 20000});
// Una nube simulada con tres comportamientos: guarda y devuelve · rechaza escribir · acepta pero no devuelve.
const montar = modo => page.evaluate(modo => {
  const datos = {}, borrados = [];
  const nodo = ruta => ({
    child: c => nodo(ruta + '/' + c), parent: null,
    set: v => modo === 'rechaza' ? Promise.reject(new Error('PERMISSION_DENIED')) : (modo !== 'tragaSilencioso' && (datos[ruta] = v), Promise.resolve()),
    once: () => Promise.resolve({val: () => datos[ruta] === undefined ? null : datos[ruta]}),
    remove: () => (borrados.push(ruta), delete datos[ruta], Promise.resolve())
  });
  const raiz = nodo('tenants/T'); raiz.parent = raiz;
  cloudRef = {parent: raiz};
  window.__datos = datos; window.__borrados = borrados;
}, modo);
await caso('La nube guarda y devuelve: «ok», y el nodo de prueba se borra al terminar', async () => {
  await montar('ok');
  const r = await page.evaluate(async () => ({v: await pruebaNubeIdaYVuelta(), quedan: Object.keys(__datos).length, borrados: __borrados.length}));
  assert.equal(r.v, 'ok'); assert.equal(r.quedan, 0, 'no debe quedar basura en la nube'); assert.equal(r.borrados, 1);
});
await caso('La nube rechaza escribir (reglas): «leeNoEscribe»', async () => {
  await montar('rechaza');
  assert.equal(await page.evaluate(() => pruebaNubeIdaYVuelta()), 'leeNoEscribe');
});
await caso('La nube acepta pero lo escrito no vuelve: «noVuelve»', async () => {
  await montar('tragaSilencioso');
  assert.equal(await page.evaluate(() => pruebaNubeIdaYVuelta()), 'noVuelve');
});
await caso('Sin nube conectada: «sinNube», sin romper nada', async () => {
  await page.evaluate(() => { cloudRef = null; });
  assert.equal(await page.evaluate(() => pruebaNubeIdaYVuelta()), 'sinNube');
});
await caso('El modal de la nube ya NO lleva el bloque de «Reservas y pedidos online» (eso vive en Mi Negocio)', async () => {
  const src = await page.evaluate(() => openCloudWizard.toString());
  assert.ok(!/mn\.online\.title|cloud-public-link|copyPublicLinkFrom/.test(src), 'sigue el bloque de reservas y pedidos online');
  assert.ok(/probarNubeDesdeElModal/.test(src), 'debe seguir el botón de probar la nube');
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(errs, []));
await browser.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
