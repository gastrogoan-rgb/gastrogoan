// GG-042b (10/12): «Limpiar espejos de prueba» del panel de admin, con la plataforma SIMULADA (sin red ni Firebase).
// Lo que se vigila: que solo sea borrable lo que está fuera de toda duda (nombre de prueba o vacío, sin solicitudes, sin guía, sin nombre corto,
// sin actividad y con un id que no se deduce de ninguna licencia), que nunca se borre sin copia + doble confirmación + número exacto, que se borre
// por lotes y que se vuelva a comprobar cada nodo antes de su lote. ✅ = la barandilla está.
import fs from 'fs';
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer-core';
const s = fs.readFileSync(new URL('../generador-licencias.html', import.meta.url), 'utf8');
let fallos = 0;
function caso(n, fn){ try{ fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
async function casoP(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }

const ini = s.indexOf('/* ===== Limpiar espejos de PRUEBA'), fin = s.indexOf('async function onLoggedIn');
const region = ini >= 0 && fin > ini ? s.slice(ini, fin) : '';
caso('Existen los botones y las funciones de la limpieza', () => { for(const x of ['platPruebaClasificar()', 'platPruebaCopia()', 'platPruebaBorrar()', 'platPruebaVeredicto', 'plat-prueba-borrar-btn']) assert.ok(s.includes(x), 'falta ' + x); });
caso('Clasificar solo lee (sin borrados, escrituras ni .remove) y lo hace con tope de tiempo por petición', () => {
  const c = region.slice(region.indexOf('async function platPruebaClasificar'), region.indexOf('function platPruebaParar'));
  assert.ok(c.length > 100 && !/\.remove\(|\.set\(|\.update\(|platEscribirRest|PATCH|DELETE/.test(c), 'clasificar escribe');
  assert.ok(/platConTope/.test(region) && /PLAT_TOPE_PETICION_MS/.test(region), 'sin tope de tiempo por petición');
});
caso('El único sitio que escribe en la nube es platPruebaBorrar, por PATCH a gastrogoan/public con un id validado, y exige copia, confirmación y número', () => {
  assert.equal((region.match(/platEscribirRest\(/g) || []).length, 2, 'una definición y UNA llamada'); // la definición cuenta como una
  assert.ok(!/\.remove\(/.test(region));
  const b = region.slice(region.indexOf('async function platPruebaBorrar'));
  assert.ok(/copiaHecha/.test(b) && /confirm\(/.test(b) && /String\(n\)/.test(b) && /PLAT_ID_RE\.test\(b\.id\)/.test(b) && /'PATCH'/.test(b) && /'gastrogoan\/public'/.test(b));
  assert.ok(/platPruebaVeredicto\(await platPruebaLeerUno/.test(b), 'no se vuelve a comprobar antes de borrar');
});

const PUERTO = process.env.PUERTO || 8950;
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: 'new', args: ['--no-sandbox']});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(r.url()) ? r.continue() : r.abort());
page.on('pageerror', () => {});
await page.goto(`http://localhost:${PUERTO}/generador-licencias.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 700));

// Monta la plataforma falsa y deja listas las utilidades de la prueba dentro de la página.
await page.evaluate(() => {
  window.__ids = id => id;
  window.montar = (cfg) => {
    const f = window.fake = JSON.parse(JSON.stringify(cfg.fake));
    window.parches = []; window.lecturas = 0;
    window.confirmRes = cfg.confirmRes; window.promptRes = cfg.promptRes;
    window.confirm = () => window.confirmRes; window.prompt = () => window.promptRes; window.alert = () => {};
    const ir = (ruta) => { let n = f; for(const k of String(ruta).split('/').filter(Boolean)){ if(n == null || typeof n !== 'object') return null; n = n[k]; } return n === undefined ? null : n; };
    platRest = async (ruta, shallow) => {
      window.lecturas++;
      if(cfg.fallan && cfg.fallan.some(x => String(ruta).startsWith(x))) throw new Error('HTTP 401 en ' + ruta);
      const v = ir(ruta);
      if(shallow && v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { o[k] = true; }); return o; }
      return v;
    };
    platEscribirRest = async (ruta, metodo, cuerpo) => {
      window.parches.push({ruta, metodo, n: Object.keys(cuerpo).length});
      if(cfg.rechazaEscritura) throw new Error('HTTP 401 (permiso denegado)');
      assert_(ruta === 'gastrogoan/public' && metodo === 'PATCH');
      Object.keys(cuerpo).forEach(k => { if(cuerpo[k] === null) delete f.gastrogoan.public[k]; });
    };
    window.blobs = [];
    URL.createObjectURL = b => { window.blobs.push(b); return 'blob:x'; };
    HTMLAnchorElement.prototype.click = function(){};
    return true;
  };
  window.assert_ = c => { if(!c) throw new Error('escritura fuera de lo previsto'); };
});

const ID = (c, n = 22) => (c.repeat(n)).slice(0, n);
const mirror = (name, extra = {}) => Object.assign({info: name === null ? {cocinaCargaActiva: true} : {business: {name}, cocinaCargaActiva: true}}, extra);
const COD1 = 'ABCD2345', COD2 = 'WXYZ6789', TEN3 = 'TENA-TENB-TENC-TEND-TENE';
const derivados = await page.evaluate((c1, c2, t3) => ({d1: platPublicIdDeTenant(ggBizTenantId(c1)), d2: platPublicIdDeTenant(ggBizTenantId(c2)), d3: platPublicIdDeTenant(t3)}), COD1, COD2, TEN3);
const pub = {
  [ID('a')]: mirror('Restaurante de Prueba'),                          // borrable
  [ID('b')]: mirror(null),                                              // borrable (sin nombre)
  casapepe: mirror('Casa Pepe'),                                        // negocio real
  [ID('c')]: mirror('Restaurante de Prueba', {requests: {r1: {type: 'reserva', createdAt: 1}}}),
  [ID('d')]: mirror('Restaurante de Prueba'),                           // tiene guía
  [derivados.d1]: mirror('Restaurante de Prueba'),                      // deriva de issuedCodes
  [derivados.d2]: mirror('Restaurante de Prueba'),                      // deriva de adminSalesLog
  [derivados.d3]: mirror('Restaurante de Prueba'),                      // deriva de tenantLookup
  [ID('e')]: mirror('Restaurante de Prueba'),                           // nombre corto (texto)
  [ID('f')]: mirror('Restaurante de Prueba'),                           // nombre corto (objeto)
  [ID('g')]: mirror('Restaurante de Prueba', {owners: {u1: {k: 'x'.repeat(40)}}}),
  [ID('h')]: mirror('Restaurante de Prueba', {aforoHold: {'2026-12-10': {0: 3}}}),
  [ID('i')]: mirror('restaurante de prueba'),                           // no es EXACTO
  [ID('j')]: mirror('Restaurante de Prueba 2'),
  [ID('k')]: {cifrado: {reqPub: {kty: 'RSA'}}},                         // sin info
  ab: mirror('Restaurante de Prueba'),                                  // id demasiado corto
};
for(let i = 0; i < 1200; i++) pub['relleno' + String(i).padStart(5, '0') + 'zzzzzzzzzzzz'.slice(0, 5)] = mirror('Restaurante de Prueba');   // +1200 borrables
const FAKE = {gastrogoan: {
  public: pub,
  publicLookup: {[ID('d')]: {apiKey: 'k', databaseURL: 'https://x-default-rtdb.firebaseio.com'}},
  publicSlugs: {casapepe: 'casapepe', mislug: ID('e'), otroslug: {publicId: ID('f')}},
  issuedCodes: {[COD1]: {at: 1}},
  adminSalesLog: {v1: {id: 'v1', kind: 'negocio', value: COD2, name: 'Bar X'}, v2: {id: 'v2', kind: 'cuenta', value: 'casapaco'}},
  tenantLookup: {[TEN3]: {apiKey: 'k', databaseURL: 'https://x.firebaseio.com'}},
}};
const REALES = Object.keys(pub).filter(k => !/^relleno/.test(k) && k !== ID('a') && k !== ID('b'));
const BORRABLES = [ID('a'), ID('b')].concat(Object.keys(pub).filter(k => /^relleno/.test(k)));

const clasificar = (cfg) => page.evaluate(async (c) => {
  montar(c);
  await platPruebaClasificar();
  const p = platPrueba;
  return {total: p.total, hecho: p.hecho, borrables: p.borrables.map(b => b.id), muestra: p.muestra.length, noTocar: p.noTocar, estado: document.getElementById('plat-estado').textContent};
}, cfg);
const base = {fake: FAKE, confirmRes: true, promptRes: ''};

await casoP('Clasifica: solo son borrables los de prueba o sin nombre, sin nada más; todo lo demás NO se toca con su motivo', async () => {
  const r = await clasificar(base);
  assert.equal(r.hecho, true);
  assert.equal(r.total, Object.keys(pub).length);
  assert.deepEqual(r.borrables.slice().sort(), BORRABLES.slice().sort(), 'borrables distintos de los esperados');
  assert.equal(r.muestra, 20, 'la muestra debe ser de 20');
  const m = r.noTocar;
  assert.equal(m['tiene solicitudes'], 1); assert.equal(m['tiene guía en publicLookup'], 1);
  assert.equal(m['su id deriva de una licencia emitida'], 3, 'licencia por issuedCodes, adminSalesLog y tenantLookup');
  assert.equal(m['tiene nombre corto (publicSlugs)'], 3, 'casapepe, texto y objeto');
  assert.equal(m['negocio con nombre propio'], 2, 'los dos nombres no exactos');
  assert.equal(m['tiene datos de actividad (aforoHold)'], 1); assert.equal(m['tiene datos de actividad (owners)'], 1);
  assert.equal(m['sin espejo (no se puede identificar)'], 1); assert.equal(m['id no válido'], 1);
  const n = Object.values(m).reduce((a, b) => a + b, 0); assert.equal(n, REALES.length);
  assert.match(r.estado, new RegExp(r.total + '/' + r.total + ' nodos mirados'), 'sin progreso N/total');
});
await casoP('Si no se puede leer la lista de licencias (o guías, o nombres cortos) NO hay nada borrable', async () => {
  for(const fallan of [['gastrogoan/issuedCodes'], ['gastrogoan/tenantLookup'], ['gastrogoan/adminSalesLog'], ['gastrogoan/publicSlugs'], ['gastrogoan/publicLookup']]){
    const r = await clasificar({...base, fallan});
    assert.deepEqual(r.borrables, [], 'con ' + fallan[0] + ' ilegible se marcó algo borrable');
  }
});
await casoP('Una lectura que falla o se corta en un nodo concreto lo deja sin tocar', async () => {
  const r = await clasificar({...base, fallan: ['gastrogoan/public/' + ID('a')]});
  assert.ok(!r.borrables.includes(ID('a')) && r.borrables.includes(ID('b')));
});

const borrar = (cfg, antes) => page.evaluate(async (c, antesFn) => {
  montar(c);
  await platPruebaClasificar();
  platPrueba.copiaHecha = c.copia;
  if(antesFn) eval('(' + antesFn + ')')();
  await platPruebaBorrar();
  return {parches: window.parches, quedan: Object.keys(window.fake.gastrogoan.public), estado: document.getElementById('plat-estado').textContent};
}, cfg, antes ? antes.toString() : null);

await casoP('Sin descargar la lista, con «no» en la primera pregunta o con otro número, no se borra NADA', async () => {
  const n = String(BORRABLES.length);
  for(const c of [{...base, copia: false, promptRes: n}, {...base, copia: true, confirmRes: false, promptRes: n}, {...base, copia: true, promptRes: 'BORRAR'}, {...base, copia: true, promptRes: String(BORRABLES.length - 1)}, {...base, copia: true, promptRes: null}]){
    const r = await borrar(c); assert.deepEqual(r.parches, [], JSON.stringify(c.promptRes) + ' borró'); assert.equal(r.quedan.length, Object.keys(pub).length);
  }
});
await casoP('Con la lista, la confirmación y el número exacto borra por lotes de ≤500 y SOLO los borrables: los reales quedan intactos', async () => {
  const r = await borrar({...base, copia: true, promptRes: String(BORRABLES.length)});
  assert.ok(r.parches.length >= 3 && r.parches.every(p => p.n <= 500 && p.metodo === 'PATCH' && p.ruta === 'gastrogoan/public'), JSON.stringify(r.parches));
  assert.equal(r.parches.reduce((a, p) => a + p.n, 0), BORRABLES.length);
  assert.deepEqual(r.quedan.slice().sort(), REALES.slice().sort(), 'quedaron distintos de los no borrables');
  assert.match(r.estado, new RegExp('Borrados ' + BORRABLES.length + ' de ' + BORRABLES.length));
});
await casoP('Un nodo que recibe una solicitud ENTRE la clasificación y el borrado se salta (se vuelve a comprobar por lote)', async () => {
  const r = await borrar({...base, copia: true, promptRes: String(BORRABLES.length)}, () => { window.fake.gastrogoan.public[Object.keys(window.fake.gastrogoan.public).find(k => /^a+$/.test(k))].requests = {r: {type: 'reserva', createdAt: 1}}; });
  assert.ok(r.quedan.includes(ID('a')), 'se borró un nodo con actividad nueva');
  assert.equal(r.parches.reduce((a, p) => a + p.n, 0), BORRABLES.length - 1);
});
await casoP('Si la nube rechaza el borrado (reglas antiguas) no se da por borrado nada y avisa del permiso', async () => {
  const r = await borrar({...base, copia: true, rechazaEscritura: true, promptRes: String(BORRABLES.length)});
  assert.equal(r.quedan.length, Object.keys(pub).length); assert.match(r.estado, /Borrados 0 de|permiso denegado/);
});
await casoP('La lista descargada lleva los ids y los nombres de lo que se borrará', async () => {
  const t = await page.evaluate(async (c) => { montar(c); await platPruebaClasificar(); platPruebaCopia(); return window.blobs.length ? await window.blobs[0].text() : null; }, base);
  assert.ok(t, 'no se generó descarga'); const j = JSON.parse(t);
  assert.equal(j.borrables.length, BORRABLES.length); assert.ok(j.borrables.some(b => b.id === ID('a') && b.nombre === 'Restaurante de Prueba'));
  assert.ok(!j.borrables.some(b => REALES.includes(b.id)));
});
await casoP('Nombres de prueba de la exportación del 19/12 («Bar», «Casa Manolo…») son borrables; una demo tuya («Bar de Pruebas», «Burger House…») o con solicitudes, no', async () => {
  const v = await page.evaluate(() => { const base = {id: 'a'.repeat(22), derivados: {}, slugs: {}, guias: {}, hijos: ['info']};
    const n = nombre => platPruebaVeredicto({...base, nombre}).borrable;
    return {bar: n('Bar'), manolo: n('Restaurante Casa Manolo y Hermanos — Cocina de Mercado desde 1974'), demo: n('Bar de Pruebas'), burger: n('Burger House Vilafranca'), conSolicitudes: platPruebaVeredicto({...base, nombre: 'Bar', hijos: ['info', 'requests']}).borrable}; });
  assert.deepEqual(v, {bar: true, manolo: true, demo: false, burger: false, conSolicitudes: false}, JSON.stringify(v));
});
await browser.close();
if(!fallos) console.log('\n✅ la limpieza de espejos de prueba solo borra lo que está fuera de toda duda');
process.exit(fallos ? 1 : 0);
