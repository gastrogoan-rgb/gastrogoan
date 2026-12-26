// COMANDAS COCINA SIN HUECOS (17/12, tanda 3): con tickets de alturas muy distintas, las columnas tienen que acabar casi a la misma altura (cada ticket va a la columna
// más baja). Con columnas CSS un ticket alto que no cabe saltaba a la siguiente columna y dejaba un hueco debajo del anterior.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8978;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], {cwd: raiz, stdio: 'ignore'});
await new Promise(r => setTimeout(r, 900));
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const ALTOS = [120, 420, 90, 330, 150, 380, 100, 240, 280, 110];
async function montar(ancho){
  const page = await browser.newPage(); await page.setViewport({width: ancho, height: 900});
  page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await page.goto(`http://localhost:${PORT}/index.html#home`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => typeof kdsAcomodar === 'function' && typeof DB !== 'undefined' && DB && DB.business, {timeout: 20000});
  await page.evaluate(altos => {
    // 26/12: en una máquina lenta, el arranque de la app navegaba a Inicio (o la cocina se repintaba sola) entre montar los tickets y medirlos: la pantalla
    // quedaba oculta, todo medía 0 y salía «los primeros no están en columnas distintas». Aquí solo se prueba la colocación, así que nada la cambia por detrás.
    window.navigate = () => {}; window.renderComandasCocina = () => {};
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    let vista = document.getElementById('view-comandascocina'); vista.classList.add('active');
    const c = document.getElementById('comandascocina-content');
    c.innerHTML = '<div class="grid grid-kds">' + altos.map((h, i) => `<div class="kt" data-n="${i}" style="height:${h}px;background:#fff;border:2px solid #000;box-sizing:border-box">T${i}</div>`).join('') + '</div>';
    kdsAcomodar();
  }, ALTOS);
  return page;
}
const medir = page => page.evaluate(() => {
  const cols = [...document.querySelectorAll('.grid-kds > .kds-col')];
  const bajos = cols.map(c => { const u = c.lastElementChild; return u ? u.getBoundingClientRect().bottom : 0; });
  const tickets = [...document.querySelectorAll('.kt')].map(e => ({n: Number(e.dataset.n), top: Math.round(e.getBoundingClientRect().top - document.querySelector('.grid-kds').getBoundingClientRect().top), left: Math.round(e.getBoundingClientRect().left)}));
  return {cols: cols.length, bajos, tickets};
});

const A = await montar(1280);
await caso('En PC: varias columnas y TODOS los tickets colocados', async () => {
  const r = await medir(A);
  assert.ok(r.cols >= 3, 'columnas: ' + r.cols); assert.equal(r.tickets.length, ALTOS.length);
});
await caso('Las columnas acaban casi a la misma altura (la diferencia no pasa del ticket más alto; con columnas CSS pasaba)', async () => {
  const r = await medir(A);
  const dif = Math.max(...r.bajos) - Math.min(...r.bajos);
  assert.ok(dif <= Math.max(...ALTOS), `diferencia ${Math.round(dif)} px entre la columna más larga y la más corta`);
});
await caso('El orden de llegada se respeta: los primeros tickets quedan arriba, uno por columna', async () => {
  const r = await medir(A);
  const primeros = r.tickets.filter(t => t.n < r.cols);
  assert.equal(new Set(primeros.map(t => t.left)).size, r.cols, 'los primeros no están en columnas distintas');
  primeros.forEach(t => assert.ok(t.top < 5, 'el ticket ' + t.n + ' no está arriba: ' + t.top));
});
await caso('Repintar (misma colocación) no duplica ni pierde tickets', async () => {
  const n = await A.evaluate(() => { kdsAcomodar(); kdsAcomodar(); return document.querySelectorAll('.kt').length; });
  assert.equal(n, ALTOS.length);
});
await caso('Al estrechar la ventana se recolocan en menos columnas sin perder ninguno', async () => {
  await A.setViewport({width: 760, height: 900}); await new Promise(r => setTimeout(r, 500));
  const r = await medir(A);
  assert.equal(r.tickets.length, ALTOS.length); assert.ok(r.cols <= 2 && r.cols >= 1, 'columnas: ' + r.cols);
});
const M = await montar(420);
await caso('En móvil (una columna) no se crean columnas: los tickets siguen uno debajo de otro', async () => {
  const r = await medir(M);
  assert.equal(r.cols, 0); assert.equal(r.tickets.length, ALTOS.length);
  assert.equal(new Set(r.tickets.map(t => t.left)).size, 1);
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...A.errs, ...M.errs], []));
await browser.close(); srv.kill();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
