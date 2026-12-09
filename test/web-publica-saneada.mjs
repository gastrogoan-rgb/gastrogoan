// Regresión de los XSS de la WEB PÚBLICA (auditoría 2/12, F06): la ficha del negocio (`info`) la puede reescribir CUALQUIER
// visitante (GG-029, demostrado), así que todo lo que sale de ella es entrada hostil. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {semilla} from './_semilla-publica.mjs';

const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: 'new', args: ['--no-sandbox']});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${process.env.PUERTO || 8950}/reservagastrogoan.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 600));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const HTML = '<img src=x onerror="window.__xss=(window.__xss||0)+1">';

const arrancar = (mut) => page.evaluate((s, mutTxt) => {
  window.__xss = 0;
  localStorage.setItem('gastrogoan_lang', 'es');
  eval('(' + mutTxt + ')')(s);
  window.DB = DB = s; window.db = db = {ref: () => ({on(){}, off(){}, once: () => Promise.resolve({val: () => null}), set: () => Promise.resolve(), transaction: () => Promise.resolve({committed: true}), push: () => Promise.resolve()})};
  businessInfoLoadedOnce = true; setLang('es'); renderHeader(); currentTab = null; renderApp();
}, semilla(), mut.toString());

await caso('Horario con HTML en la hora de cierre: ese turno se IGNORA (solo valen HH:MM)', async () => {
  await arrancar(s => { s.business.horario = s.business.horario.map(() => ({abierto: true, modo: 'turnos', turnos: [{ini: '0', fin: '<img src=x onerror="window.__xss=(window.__xss||0)+1">'}, {ini: '13:00', fin: '16:00'}]})); });
  const r = await page.evaluate(() => { const d = todayStr(); return {turnos: getTurnosForDate(d), hint: horarioHintHtml(d)}; });
  assert.equal(r.turnos.length, 1, 'turnos: ' + JSON.stringify(r.turnos)); assert.equal(r.turnos[0].abre, '13:00');
  assert.ok(!/<img/i.test(r.hint), 'el aviso de horario lleva HTML: ' + r.hint);
});
await caso('Al abrir Reservar con ese horario hostil NO se ejecuta nada ni se inyecta ninguna <img>', async () => {
  await page.evaluate(() => { currentTab = 'reserva'; renderApp(); }); await w(500);
  const r = await page.evaluate(() => ({xss: window.__xss, img: !!document.querySelector('img[src="x"]')}));
  assert.equal(r.xss, 0); assert.equal(r.img, false);
});
await caso('Horario con tipos raros (número, objeto, null) no rompe la página', async () => {
  await arrancar(s => { s.business.horario = s.business.horario.map(() => ({abierto: true, modo: 'turnos', turnos: [{ini: 5, fin: {a: 1}}, null, {ini: null, fin: '10:00'}]})); });
  await page.evaluate(() => { currentTab = 'reserva'; renderApp(); }); await w(400);
  const t = await page.evaluate(() => getTurnosForDate(todayStr())); assert.ok(t === null || t.length === 0, 'devolvió turnos: ' + JSON.stringify(t));
});
await caso('Mesa con plazas = HTML e id con comillas: el selector de mesas sale ESCAPADO y el onclick queda como una sola cadena', async () => {
  await arrancar(s => { s.tables = [{id: 'x"),window.__xss=9;//', name: 'Mesa', plazas: '<img src=x onerror="window.__xss=(window.__xss||0)+1">', seats: 8, zone: 'Sala'}]; });
  const r = await page.evaluate(() => {
    calDate = todayStr(); calSelectedTime = '13:00'; calSelectedTable = null;
    // getEligibleTables filtra por aforo y reservas: se fuerza la lista para probar SOLO el pintado
    const original = getEligibleTables; getEligibleTables = () => DB.tables;
    const html = selectorMesasHtml(2); getEligibleTables = original;
    const caja = document.createElement('div'); document.body.appendChild(caja); caja.innerHTML = html;
    const boton = caja.querySelector('button.mesa-opt');
    return {xss: window.__xss, img: !!caja.querySelector('img[src="x"]'), onclick: boton ? boton.getAttribute('onclick') : null};
  });
  assert.equal(r.xss, 0, 'se ejecutó código'); assert.equal(r.img, false, 'se inyectó <img>');
  assert.match(r.onclick || '', /^calPickTable\("(?:[^"\\]|\\.)*"\)$/, 'el onclick no es una sola cadena: ' + r.onclick);
});

// GG-075 (2.ª parte, auditoría 8/12 N2): los ID de platos, menús, grupos, opciones, extras y carpetas llegaban sin escapar a onclick y atributos.
// Se prueba por el camino REAL: el callback del espejo (`infoListenerCallback`) que carga DB y pinta.
const ID_MALO = '1"><img src=x onerror="window.__xss=(window.__xss||0)+1"><b x="';
const ID_MALO_JS = "1);window.__xss=(window.__xss||0)+1;//";
const cargarEspejo = (mut) => page.evaluate(async (s, mutTxt) => {
  window.__xss = 0;
  localStorage.setItem('gastrogoan_lang', 'es');
  eval('(' + mutTxt + ')')(s);
  window.db = db = {ref: path => ({on(ev, cb){ if(/\/info$/.test(path)) cb({val: () => s}); }, off(){}, once: () => Promise.resolve({val: () => null}), set: () => Promise.resolve(), transaction: () => Promise.resolve({committed: true}), push: () => Promise.resolve()})};
  window.DB = DB = {business: s.business, cartas: [], menus: [], activeCartaIds: [], activeMenuIds: [], tables: [], promos: [], allergens: {}, reservasResumen: {}, mesasOcupadas: {}, pedidosResumen: {}};
  businessInfoLoadedOnce = false; lastRenderSignature = '';
  loadBusinessInfo();
  setLang('es'); currentTab = 'takeaway'; renderApp();
  await new Promise(r => setTimeout(r, 400));
}, semilla(), mut.toString());

await caso('Ids de plato, carpeta y menú hostiles: al cargar el espejo se descartan y abrir carpetas/menús no ejecuta nada', async () => {
  await cargarEspejo(s => {
    s.cartas[0].secciones[0].platos[0].id = '11"><img src=x onerror="window.__xss=(window.__xss||0)+1"><b x="';
    s.cartas[0].secciones[1].id = "2');window.__xss=(window.__xss||0)+1;//";
    s.menus[0].id = '1)"><img src=x onerror="window.__xss=(window.__xss||0)+100"><b x="(';
    s.menus[0].grupos[0].opciones[0].id = '101"><img src=x onerror="window.__xss=(window.__xss||0)+1000"><b x="';
    s.menus[0].grupos[0].id = ')"><img src=x onerror="window.__xss=(window.__xss||0)+5000">';
    s.cartas[0].secciones[1].platos[0].modificadores[0].id = '1"><img src=x onerror="window.__xss=(window.__xss||0)+9000">';
  });
  const r = await page.evaluate(async () => {
    const ids = [];
    const mira = x => { if(x && typeof x === 'object'){ if('id' in x) ids.push(x.id); Object.values(x).forEach(mira); } };
    mira(DB.cartas); mira(DB.menus);
    menuSetModo('menus'); await new Promise(r => setTimeout(r, 150));
    const html0 = document.body.innerHTML;
    menuSetModo('carta'); await new Promise(r => setTimeout(r, 150));
    for(const k of menuSeccionesVisibles(DB.cartas).map(x => x.key)){ openMenuFolder(k); await new Promise(r => setTimeout(r, 120)); }
    if(DB.menus[0]) openMenuModal(DB.menus[0].id);
    await new Promise(r => setTimeout(r, 200));
    return {xss: window.__xss, img: !!document.querySelector('img[src="x"]'), malos: ids.filter(i => typeof i === 'string' && !/^[A-Za-z0-9_-]{1,64}$/.test(i)), nPlatos: (DB.cartas[0].secciones[0].platos || []).length, nMenus: DB.menus.length};
  });
  assert.equal(r.xss, 0, 'se ejecutó código: ' + r.xss); assert.equal(r.img, false, 'se inyectó <img>');
  assert.deepEqual(r.malos, [], 'quedan ids peligrosos en DB');
});
await caso('Con ids numéricos y de texto normales la carta sigue funcionando (tocar un plato lo añade)', async () => {
  await cargarEspejo(s => { s.cartas[0].secciones[0].platos[1].id = 'ensaladilla_1'; });
  const r = await page.evaluate(async () => {
    menuSetModo('carta'); await new Promise(r => setTimeout(r, 100));
    openMenuFolder('1:1'); await new Promise(r => setTimeout(r, 200));
    const botones = [...document.querySelectorAll('.dc-main')].map(b => b.getAttribute('onclick'));
    document.querySelector('.dc-main').click(); await new Promise(r => setTimeout(r, 100));
    return {botones, carrito: cart.length};
  });
  assert.ok(r.botones.some(o => /dishTap\(11, '1'\)/.test(o)), 'plato numérico: ' + r.botones);
  assert.ok(r.botones.some(o => /dishTap\('ensaladilla_1', '1'\)/.test(o)), 'plato con id de texto: ' + r.botones);
  assert.equal(r.carrito, 1, 'tocar el plato no lo añadió');
});
await caso('Promoción con descuento = HTML: el distintivo sale como número', async () => {
  await cargarEspejo(s => { s.promos = [{id: 9, nombre: 'x', discountPct: '<img src=x onerror="window.__xss=(window.__xss||0)+1">', platoId: 11, activa: true}]; });
  const r = await page.evaluate(() => ({xss: window.__xss, img: !!document.querySelector('img[src="x"]')}));
  assert.equal(r.xss, 0); assert.equal(r.img, false);
});
await browser.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de saneado de la web pública pasaron');
process.exit(fallos ? 1 : 0);
