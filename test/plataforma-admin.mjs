// GG-042 (DT-022): la herramienta de mantenimiento del panel de admin. Estática: sus barandillas tienen que estar siempre. ✅ = presentes.
import fs from 'fs';
import assert from 'node:assert/strict';
const s = fs.readFileSync(new URL('../generador-licencias.html', import.meta.url), 'utf8');
let fallos = 0;
function caso(n, fn){ try{ fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
caso('Hay pestaña «Plataforma» y las tres acciones', () => { for(const x of ['tab-plataforma', 'view-plataforma', 'platMedir()', 'platCopia()', 'platBorrar()']) assert.ok(s.includes(x), 'falta ' + x); });
caso('Medir solo lee (consultas superficiales) y no escribe', () => { const i = s.indexOf('async function platMedir'), j = s.indexOf('async function platCopia'); const b = s.slice(i, j); assert.ok(/shallow/.test(s.slice(s.indexOf('async function platRest'), i)) && !/\.remove\(|\.set\(|\.update\(/.test(b)); });
caso('Borrar exige copia previa y escribir el NÚMERO de nodos, solo toca los migrados verificados y los vuelve a comprobar antes de cada borrado', () => {
  const b = s.slice(s.indexOf('async function platBorrar'), s.indexOf('function doLogout'));
  assert.ok(/copiaHecha/.test(b) && /String\(mig\.length\)/.test(b) && !/'BORRAR'/.test(b) && /filter\(f => f\.migrado/.test(b) && /PLAT_ID_RE\.test\(f\.id\)/.test(b));
  assert.ok(/await platVerificar\(f\.id/.test(b) && /if\(!v\.migrado\)/.test(b), 'no se vuelve a verificar justo antes de borrar');
});
caso('La herramienta nunca escribe fuera de public/{id} con un id validado, ni en la nube del negocio', () => {
  const b = s.slice(s.indexOf('async function platLeerNubePropia'), s.indexOf('async function platMedir'));
  assert.ok(!/\.remove\(|\.set\(|\.update\(|\.push\(/.test(b), 'la verificación de la nube propia escribe');
  assert.equal((s.slice(s.indexOf('/* ===== Mantenimiento de la plataforma'), s.indexOf('function doLogout')).match(/\.remove\(\)/g) || []).length, 1, 'debe haber UN solo borrado, en platBorrar');
});

// ---- Comportamiento real (auditoría 8/12, N5): el criterio de «migrado» y el flujo de borrado, con la página de verdad y SIN red ni Firebase ----
import puppeteer from 'puppeteer-core';
const PUERTO = process.env.PUERTO || 8950;
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: 'new', args: ['--no-sandbox']});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(r.url()) ? r.continue() : r.abort());
page.on('pageerror', () => {});
await page.goto(`http://localhost:${PUERTO}/generador-licencias.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 700));
async function casoP(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const PLAT = 'https://plataforma-gastrogoan-default-rtdb.europe-west1.firebasedatabase.app';
const base = {id: 'abc123', platURL: PLAT, guia: {apiKey: 'AIzaX', databaseURL: 'https://casa-pepe-default-rtdb.europe-west1.firebasedatabase.app'}, propio: {existe: true, nombre: 'Casa Pepe'}, compartido: {nombre: 'Casa Pepe'}, ultimaSolicitudTs: 0, ahora: Date.now()};
const veredicto = (mut) => page.evaluate((b, m) => { const x = JSON.parse(JSON.stringify(b)); eval('(' + m + ')')(x); return platVeredicto(x); }, base, mut.toString());
await casoP('Con las tres pruebas (guía a una Firebase real, espejo propio con el mismo nombre, 14 días sin solicitudes) SÍ es migrado', async () => {
  assert.equal((await veredicto(x => {})).migrado, true);
  assert.equal((await veredicto(x => { x.ultimaSolicitudTs = x.ahora - 20 * 86400000; })).migrado, true);
});
await casoP('Solo la guía NO basta (la puede escribir cualquiera): nube propia sin responder, sin espejo, con otro nombre o sin nombre', async () => {
  for(const [mut, texto] of [[x => { x.propio = null; }, 'sin comprobar'], [x => { x.propio = {existe: false}; }, 'sin comprobar'], [x => { x.propio.nombre = 'Otro Local'; }, 'no coincide'], [x => { x.propio.nombre = ''; }, 'sin nombre']]){
    const v = await veredicto(mut); assert.equal(v.migrado, false, texto); assert.match(v.estado, new RegExp(texto));
  }
});
await casoP('Guía hacia algo que no es Firebase, hacia la propia plataforma, sin apiKey o sin guía: nunca migrado', async () => {
  for(const mut of [x => { x.guia.databaseURL = 'https://evil.com'; }, x => { x.guia.databaseURL = 'https://a.firebaseio.com.evil.com'; }, x => { x.guia.databaseURL = 'http://a.firebaseio.com'; }, x => { x.guia.databaseURL = x.platURL; }, x => { x.guia.apiKey = ''; }, x => { x.guia = null; }, x => { x.id = ''; }, x => { x.id = '../x'; }])
    assert.equal((await veredicto(mut)).migrado, false);
});
await casoP('Un negocio que sigue recibiendo solicitudes en la compartida (últimos 14 días) NO se toca', async () => {
  const v = await veredicto(x => { x.ultimaSolicitudTs = x.ahora - 2 * 86400000; });
  assert.equal(v.migrado, false); assert.match(v.estado, /recibe solicitudes/);
});
// El flujo de borrado con todo simulado: se anotan los remove().
const flujo = (cfg) => page.evaluate(async (c) => {
  const quitados = [];
  window.alert = () => {}; window.prompt = () => c.respuesta;
  getApp = () => ({database: () => ({ref: ruta => ({remove: async () => { quitados.push(ruta); }})})});
  platRest = async () => ({apiKey: 'AIzaX', databaseURL: 'https://x-default-rtdb.firebaseio.com'});
  platVerificar = async (id) => c.reverifica[id] || {migrado: true, estado: 'ok'};
  document.getElementById('plat-estado') || document.body.insertAdjacentHTML('beforeend', '<p id="plat-estado"></p>');
  platDatos = c.lista; platDatos.copiaHecha = c.copia;
  await platBorrar();
  return quitados;
}, cfg);
const L = [{id: 'migrado1', migrado: true}, {id: 'migrado2', migrado: true}, {id: 'compartido1', migrado: false}, {id: '..', migrado: true}, {id: '', migrado: true}];
await casoP('Borrar sin copia, o escribiendo otro número, no borra nada', async () => {
  assert.deepEqual(await flujo({lista: L, copia: false, respuesta: '2', reverifica: {}}), []);
  assert.deepEqual(await flujo({lista: L, copia: true, respuesta: 'BORRAR', reverifica: {}}), []);
  assert.deepEqual(await flujo({lista: L, copia: true, respuesta: '3', reverifica: {}}), []);
});
await casoP('Con el número correcto solo borra los migrados con id válido: jamás un no migrado ni una ruta vacía o con puntos', async () => {
  assert.deepEqual(await flujo({lista: L, copia: true, respuesta: '2', reverifica: {}}), ['gastrogoan/public/migrado1', 'gastrogoan/public/migrado2']);
});
await casoP('Si al repetir la comprobación un negocio ya no se verifica, se salta', async () => {
  assert.deepEqual(await flujo({lista: L, copia: true, respuesta: '2', reverifica: {migrado2: {migrado: false, estado: 'no coincide'}}}), ['gastrogoan/public/migrado1']);
});
await browser.close();
if(!fallos) console.log('\n✅ las barandillas del mantenimiento de la plataforma están');
process.exit(fallos ? 1 : 0);
