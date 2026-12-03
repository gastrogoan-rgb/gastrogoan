// C1 (3/12): la clave pública de cifrado de las solicitudes vive en su propio nodo (`cifrado`), que solo escribe el propietario con las reglas nuevas; `info` ya no la lleva
// cuando eso está comprobado, y SIGUE llevándola con reglas antiguas o en un aparato que no puede comprobarlo. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const clave = {kty: 'RSA', n: 'NNNN', e: 'AQAB'};
// app falsa: `cifrado` con el contenido dado y escritura permitida o denegada; devuelve qué quedó en info
const probar = (actual, dueno, permitir) => pag.evaluate(async ([clave, actual, dueno, permitir]) => {
  DB.business.reqPub = clave; DB.business.reqPriv = {k: 1}; espejoCifradoEnAparte = undefined; cifradoUltimoRepaso = 0;
  const escrituras = [];
  const ref = () => ({once: () => Promise.resolve({val: () => actual}), set: v => { escrituras.push(v); return permitir ? Promise.resolve() : Promise.reject(new Error('PERMISSION_DENIED')); }});
  const app = {database: () => ({ref})};
  window.isOwnerSession = () => dueno; window.syncPublicMirror = () => {};
  await ggAsegurarCifradoAparte(app, 'PUBX1');
  const info = negocioParaElEspejoPublico();
  return {aparte: espejoCifradoEnAparte, enInfo: !!info.reqPub, escrituras: escrituras.length};
}, [clave, actual, dueno, permitir]);
await caso('El propietario con reglas nuevas: escribe `cifrado` y `info` deja de llevar la clave', async () => {
  const r = await probar(null, true, true); assert.deepEqual(r, {aparte: true, enInfo: false, escrituras: 1});
});
await caso('Un aparato de empleado (no puede escribir) ve que `cifrado` ya tiene la MISMA clave: no escribe y `info` no la lleva', async () => {
  const r = await probar({reqPub: clave, reqPubV: 2}, false, false); assert.deepEqual(r, {aparte: true, enInfo: false, escrituras: 0});
});
await caso('Reglas ANTIGUAS (escritura denegada al propietario): la clave sigue en `info`, como siempre, y el cifrado de las solicitudes no se rompe', async () => {
  const r = await probar(null, true, false); assert.deepEqual(r, {aparte: false, enInfo: true, escrituras: 1});
});
await caso('Aparato de empleado y `cifrado` aún vacío (el propietario no lo ha publicado): la clave sigue en `info`; no intenta escribir', async () => {
  const r = await probar(null, false, true); assert.deepEqual(r, {aparte: false, enInfo: true, escrituras: 0});
});
await caso('Una clave DISTINTA en `cifrado` (cambió o la pisó un atacante) no se da por buena: el propietario la reescribe', async () => {
  const r = await probar({reqPub: {kty: 'RSA', n: 'OTRA', e: 'AQAB'}}, true, true); assert.deepEqual(r, {aparte: true, enInfo: false, escrituras: 1});
});
await caso('Sin clave de cifrado en el negocio no hay nada que publicar ni en info ni aparte', async () => {
  const r = await pag.evaluate(async () => { delete DB.business.reqPub; espejoCifradoEnAparte = undefined; cifradoUltimoRepaso = 0; await ggAsegurarCifradoAparte({database: () => ({ref: () => ({})})}, 'P'); return {aparte: espejoCifradoEnAparte, enInfo: !!negocioParaElEspejoPublico().reqPub}; });
  assert.deepEqual(r, {aparte: false, enInfo: false});
});
await caso('La web escucha `cifrado` y prefiere esa clave a la de `info` al cifrar', async () => {
  const web = fs.readFileSync(new URL('../reservagastrogoan.html', import.meta.url), 'utf8');
  assert.match(web, /gastrogoan\/public\/' \+ publicId \+ '\/cifrado'/); assert.match(web, /const base = \(cifradoPublico && cifradoPublico\.reqPub\) \? cifradoPublico : \(DB\.business \|\| \{\}\);/);
});
await caso('Las reglas del repositorio llevan `cifrado`, `owners` y `ownerKeys` en las tres copias y en el asistente (las pega el dueño; NO están publicadas)', async () => {
  for(const f of ['reglas/reglas-de-cada-negocio.json', 'reglas/reglas-de-la-plataforma.json', 'database.rules.propuesta.json']){
    const p = JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8')).rules.gastrogoan.public.$publicId; assert.ok(p.cifrado && p.owners && p.ownerKeys, f);
  }
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de la clave de cifrado aparte pasaron');
process.exit(fallos ? 1 : 0);
