// IDIOMA POR APARATO (17/12, dueño: «yo lo quiero en catalán y mi compañero en castellano»).
// El idioma vive SOLO en localStorage de cada aparato. Había un respaldo que leía DB.business.lang (un campo que viaja a la nube): un aparato sin
// elección propia heredaba el idioma de otro. Aquí: dos aparatos en contextos separados, y la nube les trae el negocio con `lang` puesto.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
async function aparato(){
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage(); await page.setViewport({width:390, height:800});
  page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await page.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'}); await w(900);
  await page.evaluate(() => { localStorage.clear(); });
  await page.goto('about:blank'); await page.goto('http://localhost:8950/dist/index.html#home', {waitUntil:'domcontentloaded'}); await page.waitForFunction(() => typeof DB !== 'undefined' && DB && DB.business, {timeout: 20000});
  return page;
}
const A = await aparato();   // el dueño: elige catalán
const B = await aparato();   // el compañero: no elige nada
await caso('El dueño elige catalán: queda en SU aparato y NO se escribe en el negocio (que viaja a la nube)', async () => {
  const r = {};
  await A.evaluate(() => {
    setLang('ca');   // guarda y recarga
    return true;
  });
  await w(2500);
  const r2 = await A.evaluate(() => ({ls: localStorage.getItem('gastrogoan_lang'), lang: getLang(), enNegocio: DB.business.lang}));
  Object.assign(r, r2);
  assert.equal(r.ls, 'ca'); assert.equal(r.lang, 'ca');
  assert.equal(r.enNegocio, undefined, 'setLang no puede escribir el idioma en el negocio');
});
await caso('Al compañero le llega de la nube el negocio con lang:"ca" (de un aparato antiguo): NO lo hereda', async () => {
  const r = await B.evaluate(() => {
    DB.business.lang = 'ca';
    return {lang: getLang(), ls: localStorage.getItem('gastrogoan_lang'), titulo: t('common.save')};
  });
  assert.equal(r.ls, null, 'no debe fijarse solo ninguna elección');
  assert.equal(r.lang, 'es', 'sin elección propia arranca en castellano, no en el idioma de otro');
  assert.equal(r.titulo, 'Guardar');
});
await caso('El compañero elige inglés: el del dueño sigue en catalán (cada uno el suyo)', async () => {
  await B.evaluate(() => { setLang('en'); }); await w(2500);
  assert.equal(await B.evaluate(() => getLang()), 'en');
  assert.equal(await A.evaluate(() => getLang()), 'ca');
  assert.equal(await B.evaluate(() => t('common.save')), 'Save');
  assert.equal(await A.evaluate(() => t('common.save')), 'Desar');
});
await caso('Lo que se escribe en prosa (gl) y las fechas siguen el idioma de CADA aparato', async () => {
  const a = await A.evaluate(() => ({g: gl({es:'hola', ca:'hola-ca', en:'hello'}), loc: localeActual()}));
  const b = await B.evaluate(() => ({g: gl({es:'hola', ca:'hola-ca', en:'hello'}), loc: localeActual()}));
  assert.deepEqual(a, {g: 'hola-ca', loc: 'ca-ES'}); assert.deepEqual(b, {g: 'hello', loc: 'en-GB'});
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...A.errs, ...B.errs], []));
await browser.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
