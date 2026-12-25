/* Editar y recargar (o cerrar) AL INSTANTE no pierde el cambio en el aparato, y si el disco se llena se avisa y se sigue guardando (25/12).
   Antes: Chromium abortaba la escritura de IndexedDB si la página se iba antes de confirmarse (0 de 5 recargas conservaban el cambio) y, si la escritura
   se abortaba por falta de sitio, la promesa no terminaba nunca: `idbLocal.enCurso` se quedaba en true y ese aparato no volvía a guardar nada, sin avisar.
   No usa red: es el camino local puro. GG_PUERTO cambia el puerto. */
import puppeteer from 'puppeteer-core';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = Number(process.env.GG_PUERTO || 8983);
const web = spawn('python3', ['-m', 'http.server', String(PUERTO)], {cwd: RAIZ, stdio: 'ignore'});
await new Promise(r => setTimeout(r, 1200));
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const errores = []; let fallos = 0;
const caso = async (n, fn) => { try{ const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e.message || e)); } };
const page = await browser.newPage(); page.on('pageerror', e => errores.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|workers\.dev|github|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
const lista = () => page.waitForFunction(() => typeof DB !== 'undefined' && DB && Array.isArray(DB.ingredients) && typeof saveDB === 'function', {timeout: 40000});
await lista(); await page.evaluate(() => dbReadyPromise).catch(() => {});
// Un negocio con peso (unos 4 MB): con una base vacía la escritura es tan rápida que el fallo casi no se veía.
await page.evaluate(async () => {
  DB.ingredients = [{id: 'i1', name: 'Tomate', stock: 1}];
  DB.notasPrueba = Array.from({length: 20000}, (_, i) => ({id: i, txt: 'relleno '.repeat(24)}));
  await saveDB();
});
const recargarTras = async (nombre, ms) => {
  await page.evaluate(async (v, ms) => { DB.ingredients[0].name = v; saveDB(); if(ms) await new Promise(r => setTimeout(r, ms)); location.reload(); }, nombre, ms).catch(() => {});
  await new Promise(r => setTimeout(r, 300)); await lista(); await page.evaluate(() => dbReadyPromise).catch(() => {});
  await page.waitForFunction(() => DB.ingredients.length > 0, {timeout: 20000});
  return page.evaluate(() => DB.ingredients[0].name);
};
for(const ms of [0, 20, 60]) await caso(`Editar y recargar a los ${ms} ms conserva el cambio en el aparato (6 de 6)`, async () => {
  let bien = 0; for(let i = 0; i < 6; i++){ const v = `edit-${ms}-${i}`; if(await recargarTras(v, ms) === v) bien++; }
  if(bien !== 6) throw new Error(`solo ${bien} de 6`);
});
await caso('Dos cambios seguidos y recarga: queda el ÚLTIMO, aunque el primero estuviera escribiéndose', async () => {
  const q = await page.evaluate(() => { DB.ingredients[0].name = 'primero'; saveDB(); volcarLocalDB(); DB.ingredients[0].name = 'segundo'; saveDB(); location.reload(); }).catch(() => {});
  await new Promise(r => setTimeout(r, 300)); await lista(); await page.waitForFunction(() => DB.ingredients.length > 0, {timeout: 20000});
  const v = await page.evaluate(() => DB.ingredients[0].name); if(v !== 'segundo') throw new Error('quedó «' + v + '»');
});
await caso('Con el almacenamiento LLENO de verdad, saveDB() dice que no pudo (no se queda colgada) y al soltar peso vuelve a guardar', async () => {
  // El límite se pone ANTES de que la página use el disco: Chromium recuerda medio minuto el sitio que creía tener.
  const ctx = await browser.createBrowserContext(), p2 = await ctx.newPage(), cdp = await p2.createCDPSession(), origin = `http://localhost:${PUERTO}`;
  await cdp.send('Storage.overrideQuotaForOrigin', {origin, quotaSize: 3e6});
  await p2.setRequestInterception(true); p2.on('request', r => /firebase|firebaseio|gstatic|googleapis|workers\.dev|github|qrserver/.test(r.url()) ? r.abort() : r.continue());
  await p2.goto(`${origin}/dist/index.html`, {waitUntil: 'domcontentloaded'});
  await p2.waitForFunction(() => typeof DB !== 'undefined' && DB && Array.isArray(DB.ingredients) && typeof saveDB === 'function', {timeout: 40000}); await p2.evaluate(() => dbReadyPromise).catch(() => {});
  const r = await p2.evaluate(async () => {
    const guarda = async n => { DB.ingredients = [{id: 'i1', name: n}]; return Promise.race([saveDB(), new Promise(r => setTimeout(() => r('colgado'), 6000))]); };
    const antes = await guarda('normal');
    DB.pesoPrueba = Array.from({length: 40000}, (_, i) => i + ' relleno '.repeat(30)); const lleno = await guarda('sin sitio'); const enCurso = idbLocal.enCurso;
    delete DB.pesoPrueba; const luego = await guarda('con sitio');
    return {antes, lleno, enCurso, luego, disco: ((await idbGet(DB_KEY)) || {ingredients: [{}]}).ingredients[0].name};
  });
  await ctx.close();
  if(r.antes !== true || r.lleno !== false || r.luego !== true || r.disco !== 'con sitio') throw new Error(JSON.stringify(r));
});
await caso('Sin errores de JavaScript', () => { if(errores.length) throw new Error(errores.slice(0, 3).join(' | ')); });
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ lo que se edita se queda en el aparato, aunque se recargue al instante');
await browser.close(); web.kill(); process.exit(fallos ? 1 : 0);
