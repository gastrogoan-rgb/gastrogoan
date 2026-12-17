// T9 (17/12): la pantalla de LISTOS (?listos=1) rediseñada para verla desde lejos: pantalla completa en tinta, números enormes,
// «Listos» más grande que «En preparación», nombre del negocio y hora, vacíos con texto, destello solo en lo que ENTRA y solo con movimiento.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function abrir(w, h){
  const page = await browser.newPage(); await page.setViewport({width:w, height:h});
  page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
  await page.goto(`http://localhost:${PORT}/reservagastrogoan.html?neg=pubentreg1`, {waitUntil:'domcontentloaded'});
  await esperar(1200);
  await page.evaluate(() => { DB = {business:{name:'Bar de Pruebas'}, cartas:[], menus:[]}; businessInfoLoadedOnce = true; listosVistos = null; });
  return page;
}
const datos = (page, spec) => page.evaluate(spec => {
  const ahora = Date.now(), iso = ms => new Date(ahora + ms).toISOString(); const d = {};
  spec.forEach(([tok, status, listoHaceMin]) => { d[tok] = {status, tipo:'takeaway', updatedAt: iso(-60000), ...(listoHaceMin != null ? {listoAt: iso(-listoHaceMin * 60000)} : {})}; });
  listosDatos = d; pintarListos();
}, spec);

await caso('Pantalla completa en tinta con el nombre del negocio, la hora y dos columnas: preparación (más estrecha) y listos (más ancha) con sus cuentas', async () => {
  const page = await abrir(1920, 1080);
  await datos(page, [['tok-aaaaaaaaaaaa1', 'preparando'], ['tok-bbbbbbbbbbbb2', 'aceptado'], ['tok-cccccccccccc3', 'listo', 2]]);
  const r = await page.evaluate(() => { const b = document.querySelector('.tv-board'); const cs = getComputedStyle(b); const s = [...b.querySelectorAll('section')].map(x => Math.round(x.getBoundingClientRect().width));
    return {pos: cs.position, bg: cs.backgroundColor, cab: document.querySelector('.tv-cab').innerText.replace(/\s+/g, ' '), cuentas: [...b.querySelectorAll('h2 em')].map(e => e.textContent), anchos: s, fuente: parseFloat(getComputedStyle(b.querySelector('.tv-listos li')).fontSize), fuentePrep: parseFloat(getComputedStyle(b.querySelector('section:not(.tv-listos) li')).fontSize), pantalla: [b.getBoundingClientRect().width, b.getBoundingClientRect().height]}; });
  assert.equal(r.pos, 'fixed'); assert.match(r.bg, /28, 26, 23/); assert.match(r.cab, /Bar de Pruebas.*Pedidos para recoger · \d\d:\d\d/);
  assert.deepEqual(r.cuentas, ['2', '1']); assert.ok(r.anchos[1] > r.anchos[0], JSON.stringify(r.anchos)); assert.ok(r.fuente > r.fuentePrep, 'listos más grande'); assert.ok(r.fuente >= 150, 'números enormes en 1080p: ' + r.fuente);
  assert.deepEqual(r.pantalla, [1920, 1080]);
  if(process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + '/listos-1920.png'});
  assert.deepEqual(page.errs, [], page.errs.join(' | '));
});
await caso('Vacíos con texto (nada en preparación / aún no hay listos), no un guion', async () => {
  const page = await abrir(1280, 720); await datos(page, []);
  const t = await page.evaluate(() => document.querySelector('.tv-board').innerText.replace(/\s+/g, ' '));
  assert.match(t, /Nada en preparación/); assert.match(t, /Aún no hay pedidos listos/);
});
await caso('Solo lo que ENTRA después destella (no lo que ya estaba al abrir), y el que lleva 10+ min sin recoger sale en rojo con «lleva N min»', async () => {
  const page = await abrir(1280, 720);
  await datos(page, [['tok-aaaaaaaaaaaa1', 'listo', 12]]);
  assert.equal(await page.evaluate(() => document.querySelectorAll('.tv-nuevo').length), 0, 'al abrir no destella nada');
  await datos(page, [['tok-aaaaaaaaaaaa1', 'listo', 12], ['tok-bbbbbbbbbbbb2', 'listo', 0]]);
  const r = await page.evaluate(() => ({nuevo: [...document.querySelectorAll('.tv-nuevo')].map(l => l.textContent.trim()), tarde: [...document.querySelectorAll('.tv-tarde')].map(l => l.innerText.replace(/\s+/g, ' '))}));
  assert.equal(r.nuevo.length, 1); assert.match(r.tarde[0], /lleva 12 min/);
});
await caso('Sin movimiento (reducir animaciones) no hay animación de destello', async () => {
  const page = await abrir(1280, 720); await page.emulateMediaFeatures([{name:'prefers-reduced-motion', value:'reduce'}]);
  await datos(page, []); await datos(page, [['tok-bbbbbbbbbbbb2', 'listo', 0]]);
  assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.tv-nuevo')).animationName), 'none');
});
await caso('Solo números (nunca nombres ni teléfonos) y en móvil (390 px) no se sale: una columna con «Listos» arriba', async () => {
  const page = await abrir(390, 800);
  await page.evaluate(() => { const ahora = Date.now(); listosDatos = {'tok-aaaaaaaaaaaa1': {status:'listo', tipo:'takeaway', nombre:'Marta Ruiz', telefono:'600111222', updatedAt: new Date(ahora - 60000).toISOString(), listoAt: new Date(ahora - 60000).toISOString()}, 'tok-bbbbbbbbbbbb2': {status:'preparando', tipo:'takeaway', updatedAt: new Date(ahora - 60000).toISOString()}}; pintarListos(); });
  const r = await page.evaluate(() => ({txt: document.querySelector('.tv-board').innerText, ancho: document.documentElement.scrollWidth, listosArriba: document.querySelector('.tv-listos').getBoundingClientRect().top < document.querySelector('.tv-board section:not(.tv-listos)').getBoundingClientRect().top, cabArriba: document.querySelector('.tv-cab').getBoundingClientRect().top < document.querySelector('.tv-listos').getBoundingClientRect().top, scrollW: document.querySelector('.tv-board').scrollWidth}));
  assert.ok(!/Marta|600111222/.test(r.txt)); assert.ok(r.ancho <= 391 && r.scrollW <= 391, JSON.stringify(r)); assert.ok(r.listosArriba && r.cabArriba, JSON.stringify(r));
  if(process.env.SHOTS) await page.screenshot({path: process.env.SHOTS + '/listos-390.png'});
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
