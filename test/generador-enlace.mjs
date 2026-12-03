// Admin (3/12): emitir una licencia con «enlace de reservas» NO lee la lista entera issuedCodes (las reglas solo dejan leer cada código suelto: permission_denied). ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await b.newPage();
await p.setRequestInterception(true); p.on('request', r => /gstatic|googleapis/.test(r.url()) ? r.abort() : r.continue());
await p.goto('http://127.0.0.1:8950/generador-licencias.html'); await new Promise(r => setTimeout(r, 1500));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const probar = slug => p.evaluate(async slug => {
  const leidos = [];
  // Firebase FALSO con las reglas reales: leer publicSlugs/{x} vale (null), leer la lista issuedCodes se RECHAZA como en producción
  window.getApp = () => ({database: () => ({ref: ruta => ({once: () => { leidos.push(ruta); return ruta === 'gastrogoan/issuedCodes' ? Promise.reject(new Error('permission_denied at /gastrogoan/issuedCodes: Client doesn\'t have permission to access the desired data.')) : Promise.resolve({exists: () => false, val: () => null}); }})})});
  sales.length = 0; sales.push({id: 'x', kind: 'negocio', value: 'ABCD1234', slug: 'casa-ocupada', owner: 'u'});
  let libre, error = null; try{ libre = await enlaceDeReservasLibre(slug); }catch(e){ error = e.message; }
  return {libre, error, leidos};
}, slug);
await caso('Un enlace libre se acepta SIN leer la lista issuedCodes (antes: permission_denied)', async () => {
  const r = await probar('casa-nueva'); assert.equal(r.error, null, r.error); assert.equal(r.libre, true); assert.ok(!r.leidos.includes('gastrogoan/issuedCodes'), 'leyó la lista entera: ' + r.leidos);
});
await caso('Un enlace ya fijado a otra licencia (en el registro del panel) se rechaza', async () => { const r = await probar('casa-ocupada'); assert.equal(r.libre, false); assert.equal(r.error, null); });
await caso('Un enlace que ya tiene un negocio (publicSlugs) se rechaza', async () => {
  const r = await p.evaluate(async () => { window.getApp = () => ({database: () => ({ref: ruta => ({once: () => Promise.resolve({exists: () => ruta === 'gastrogoan/publicSlugs/cogido'})})})}); sales.length = 0; return enlaceDeReservasLibre('cogido'); });
  assert.equal(r, false);
});
await caso('El generador no vuelve a leer la lista entera issuedCodes en ningún sitio', async () => {
  const src = fs.readFileSync(new URL('../generador-licencias.html', import.meta.url), 'utf8');
  assert.ok(!/ref\('gastrogoan\/issuedCodes'\)\.once/.test(src), 'sigue habiendo una lectura de la lista entera');
});
await b.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del enlace de reservas del generador pasaron');
process.exit(fallos ? 1 : 0);
