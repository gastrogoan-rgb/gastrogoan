// TANDA 26/12: alérgenos en los extras (app, cocina, inspección, web), salida a «ver mañana» en los pedidos de noche y casilla opcional de novedades.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {semilla} from './_semilla-publica.mjs';
const FOTOS = process.env.GG_FOTOS || '';
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0; const errs = [];
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const w = ms => new Promise(r => setTimeout(r, ms));
async function abrir(url){
  const p = await nav.newPage(); p.on('pageerror', e => errs.push(String(e.message).slice(0, 200))); await p.setRequestInterception(true);
  p.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
  await p.goto(url, {waitUntil: 'domcontentloaded'}); await w(1200); return p;
}
// ── APP ──
const a = await abrir('http://127.0.0.1:8950/dist/index.html'); await a.setViewport({width: 390, height: 844});
await a.evaluate(async () => {
  await dbReadyPromise; ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate', 'app-splash'].forEach(id => document.getElementById(id)?.remove());
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()})); window.saveDB = () => {}; window.showToast = () => {};
  DB.cartas = [{id: 1, nombre: 'Carta', area: 'cocina', secciones: [{id: 11, nombre: 'Principales', platos: [{id: 100, nombre: 'Hamburguesa', precio: 10, disponible: true, recipeId: null, allergensManual: ['Gluten'], modificadores: [{id: 5, nombre: 'Salsa vieja', precio: 0.5}]}]}]}];
  DB.activeCartaIds = [1]; DB.menus = []; DB.tables = [{id: 1, name: '1', plazas: 4}]; DB.tpvOrders = [{id: 1, tableId: 1, tipo: 'mesa', status: 'abierta', items: [], tandas: [], pax: 2, createdAt: new Date().toISOString()}]; DB.clients = []; DB.fichas = []; DB.recipes = []; cartaEdit = DB.cartas[0];
});
const anadir = (nombre, algs) => a.evaluate((nombre, algs) => {
  openPlatoModsModal(11, 100); document.getElementById('new-mod-nombre').value = nombre;
  algs.forEach(x => document.querySelector(`.mod-alg[data-a="${x}"]`).click()); addPlatoMod(11, 100);
}, nombre, algs);
await caso('Editor: un extra guarda sus alérgenos; «No lleva ninguno» es distinto de «sin indicar»; no se pueden marcar las dos cosas', async () => {
  await anadir('Extra de queso', ['Lácteos']); await anadir('Bacon', ['Huevos', '']);
  const m = await a.evaluate(() => DB.cartas[0].secciones[0].platos[0].modificadores);
  assert.deepEqual(m[1].allergens, ['Lácteos']); assert.deepEqual(m[2].allergens, []); assert.equal(m[2].alergRev, true); assert.equal(m[0].alergRev, undefined);
  const txt = await a.evaluate(() => document.querySelector('.modal').innerText);
  assert.match(txt, /Lácteos/); assert.match(txt, /Sin alérgenos/); assert.match(txt, /Alérgenos sin indicar/);
  if(FOTOS) await a.screenshot({path: FOTOS + '/extras_app.png'});
});
await caso('Editor: al editar un extra se ven marcados los suyos y se pueden cambiar', async () => {
  const r = await a.evaluate(() => { const id = DB.cartas[0].secciones[0].platos[0].modificadores[1].id; startEditPlatoMod(11, 100, id);
    const antes = [...document.querySelectorAll('.mod-alg.on')].map(x => x.dataset.a); document.querySelector('.mod-alg[data-a="Mostaza"]').click(); saveEditPlatoMod(11, 100); return {antes, tras: DB.cartas[0].secciones[0].platos[0].modificadores[1].allergens}; });
  assert.deepEqual(r.antes, ['Lácteos']); assert.deepEqual(r.tras.sort(), ['Lácteos', 'Mostaza']);
});
await caso('Editor a 390 px: ninguna pastilla se sale y todas se pueden tocar', async () => {
  const r = await a.evaluate(() => { openPlatoModsModal(11, 100); const m = document.querySelector('.modal').getBoundingClientRect(); return [...document.querySelectorAll('.mod-alg')].filter(x => { const b = x.getBoundingClientRect(); return b.right > m.right + 1 || b.left < m.left - 1 || b.height < 36; }).length; });
  assert.equal(r, 0);
});
await caso('Comanda: con el extra de queso, cocina lee «Lácteos»; sin él, solo lo del plato', async () => {
  const r = await a.evaluate(() => {
    openAddItemModal(1, 11, 100); const ids = DB.cartas[0].secciones[0].platos[0].modificadores.map(m => m.id);
    document.querySelector(`.add-item-mod[value="${ids[1]}"]`).click(); confirmAddOrderItem(1, 11, 100);
    openAddItemModal(1, 11, 100); confirmAddOrderItem(1, 11, 100);
    const o = DB.tpvOrders[0]; return {con: comandaAllergensText(o, [o.items[0]]), sin: comandaAllergensText(o, [o.items[1]]), guardado: o.items[0].modificadores};
  });
  assert.match(r.con, /Lácteos/); assert.match(r.con, /Gluten/); assert.equal(r.sin, 'Gluten'); assert.deepEqual(r.guardado[0].allergens.sort(), ['Lácteos', 'Mostaza']);
});
await caso('Pedido de la web: los alérgenos del extra salen de NUESTRA carta, no de lo que mande el navegador', async () => {
  const r = await a.evaluate(() => { const m = DB.cartas[0].secciones[0].platos[0].modificadores[1]; return revisarPreciosPedidoPublico([{platoId: 100, name: 'Hamburguesa', qty: 1, price: 10, modificadores: [{id: m.id, nombre: m.nombre, precio: 0, allergens: ['<b>x</b>']}]}], 'takeaway').lineas[0].mods; });
  assert.deepEqual(r[0].allergens.slice().sort(), ['Lácteos', 'Mostaza']);
});
await caso('Menú: el extra de una opción también avisa', async () => {
  assert.deepEqual(await a.evaluate(() => lineAllergens({menuSelections: [{platoId: 100, modificadores: [{nombre: 'Queso', allergens: ['Lácteos']}]}]}).sort()), ['Gluten', 'Lácteos']);
});
await caso('Lista de la inspección: sale «Hamburguesa + Extra de queso», en su sección y no en «Otras elaboraciones»', async () => {
  const r = await a.evaluate(() => { window.currentArea = () => 'cocina'; const s = lpAlergSecciones(); return {sec: s[0].platos.map(p => p.name), otras: s.filter(x => x.key === 'otros').length, plano: getAllDishAllergens().map(d => d.name)}; });
  assert.ok(r.sec.includes('Hamburguesa + Extra de queso'), JSON.stringify(r)); assert.equal(r.otras, 0); assert.ok(r.plano.includes('Hamburguesa + Extra de queso'));
});
await caso('Novedades: solo con la casilla se da permiso; crea la ficha o actualiza la que hay, con fecha y origen', async () => {
  const r = await a.evaluate(() => {
    const f = (req, c) => aplicarPermisoDeNovedades(req, c || null, 'Ana Ruiz', '611 22 33 44', 'ana@ejemplo.com');
    DB.clients = []; const nada = f({}); const falso = f({novedades: 'true'}); const n0 = DB.clients.length;
    const nueva = f({novedades: true}); const n1 = DB.clients.length;
    const vieja = {id: 9, name: 'Luis', phone: '600', marketingConsent: false}; DB.clients.push(vieja); f({}, vieja); const sinTocar = vieja.marketingConsent; f({novedades: true}, vieja);
    const otra = aplicarPermisoDeNovedades({novedades: true}, null, 'ana ruiz', '699887766', '');
    return {nada, falso, n0, n1, nueva, sinTocar, tras: vieja.marketingConsent, origen: vieja.consentimiento.origen, otra: otra.name, sinTel: aplicarPermisoDeNovedades({novedades: true}, null, 'X', '', '')};
  });
  assert.equal(r.nada, null); assert.equal(r.falso, null); assert.equal(r.n0, 0); assert.equal(r.n1, 1); assert.equal(r.nueva.marketingConsent, true); assert.equal(r.sinTocar, false); assert.equal(r.tras, true); assert.equal(r.origen, 'web'); assert.equal(r.otra, 'ana ruiz · 7766'); assert.equal(r.sinTel, null);
});
await caso('Correo de Ayuda: marcado para que Cloudflare no lo reescriba', () => { assert.match(fs.readFileSync('dist/index.html', 'utf8'), /<!--email_off--><code id="help-contact-email-text">[^<]+<\/code><!--\/email_off-->/); });
// ── WEB PÚBLICA ──
const p = await abrir('http://localhost:8950/reservagastrogoan.html'); await p.setViewport({width: 390, height: 844});
const arrancar = (lang = 'es', cambio) => p.evaluate((s, lang, cambio) => {
  if(cambio === 'extras'){ const pl = s.cartas[0].secciones[0].platos[0]; pl.modificadores = [{id: 1, nombre: 'Queso', precio: 1, allergens: ['Lácteos'], alergRev: true}, {id: 2, nombre: 'Salsa especial', precio: 0}, {id: 3, nombre: 'Cebolla', precio: 0, alergRev: true}]; window.__plato = pl.id; }
  localStorage.setItem('gastrogoan_lang', lang);
  window.DB = DB = s; window.db = db = {ref: () => ({on(){}, off(){}, once: () => Promise.resolve({val: () => null}), set: () => Promise.resolve(), transaction: () => Promise.resolve({committed: true, snapshot: {val: () => 0}})})};
  businessInfoLoadedOnce = true; setLang(lang); renderHeader(); currentTab = null; renderApp();
}, semilla({}), lang, cambio);
await caso('Web: cada extra dice sus alérgenos, el que coincide con lo que el cliente evita se resalta, y lo que no se sabe se avisa', async () => {
  await arrancar('es', 'extras'); await p.evaluate(() => { currentTab = 'takeaway'; renderApp(); entEvitar.add('Lácteos'); openModifierModal(__plato); }); await w(300);
  const r = await p.evaluate(() => ({t: document.querySelector('.sh-b').innerText, ev: document.querySelectorAll('.o-alg.es-evitado').length}));
  assert.match(r.t, /Alérgenos: Lácteos/); assert.equal(r.ev, 1); assert.match(r.t, /pregunta al restaurante por los extras/);
  if(FOTOS) await p.screenshot({path: FOTOS + '/extras_web.png'});
  await p.evaluate(() => { entEvitar.clear(); DB.cartas[0].secciones[0].platos[0].modificadores[1].alergRev = true; closeInfoModal(); openModifierModal(__plato); }); await w(200);
  assert.ok(!/pregunta al restaurante por los extras/.test(await p.evaluate(() => document.querySelector('.sh-b').innerText)), 'con todo mirado no hace falta el aviso');
});
await caso('Web, pedido de noche: dice que no quedan horas y «Ver mañana» lo resuelve de un toque', async () => {
  await arrancar(); await p.evaluate(() => { currentTab = 'takeaway'; renderApp(); }); await w(250);
  const r = await p.evaluate(async () => {
    const real = huecosDePedido; const hoy = todayStr(); window.huecosDePedido = (d, h) => d === hoy ? [] : real(d, h);   // hoy ya está todo pasado
    window.colaDeAnoche = () => null; menuOpenSection = null; const pl = DB.cartas[0].secciones[0].platos[0]; const f = findPlatoById(pl.id); cart = [{key: 'x', recipeId: pl.id, sectionId: f.sectionId, name: pl.nombre, price: 60, qty: 1, modificadores: []}];
    wzIr(2); document.getElementById('o-date').value = hoy; updateOrderSlots(); document.getElementById('o-name').value = 'Ana Ruiz'; document.getElementById('o-phone').value = '611223344';
    const av = []; const o = window.showInlineError; window.showInlineError = m => av.push(m); wzValidarDatosPedido(DB.business.pedidos || {}); document.getElementById('o-name').value = ''; wzValidarDatosPedido(DB.business.pedidos || {}); window.showInlineError = o; document.getElementById('o-name').value = 'Ana Ruiz';
    const b = document.querySelector('.slots-vacio .btn'); return {av, boton: b && b.textContent, dia: hoy, manana: addDaysStr(hoy, 1)};
  });
  assert.match(r.av[0], /No quedan horas/); assert.match(r.av[1], /campos obligatorios/); assert.ok(/Ver /.test(r.boton || ''), JSON.stringify(r));
  if(FOTOS){ await p.evaluate(() => document.querySelector('.slots-vacio').scrollIntoView({block: 'center'})); await w(300); await p.screenshot({path: FOTOS + '/noche_web.png'}); }
  const t = await p.evaluate(() => { document.querySelector('.slots-vacio .btn').click(); return {fecha: document.getElementById('o-date').value, hora: document.getElementById('o-time').value, vacio: !!document.querySelector('.slots-vacio'), nombre: document.getElementById('o-name').value}; });
  assert.ok(t.fecha > r.dia); assert.match(t.hora, /^\d\d:\d\d$/); assert.equal(t.vacio, false); assert.equal(t.nombre, 'Ana Ruiz', 'no se pierde lo escrito');
});
await caso('Web: la casilla de novedades sale SIN marcar en reservas y en pedidos, aparte de la obligatoria, en los tres idiomas', async () => {
  for(const l of ['es', 'ca', 'en']) for(const [tab, id] of [['reserva', 'r-novedades'], ['takeaway', 'o-novedades'], ['delivery', 'o-novedades']]){
    await arrancar(l); await p.evaluate(tab => { currentTab = tab; renderApp(); }, tab); await w(120);
    const r = await p.evaluate(id => { const e = document.getElementById(id); return e ? {m: e.checked, t: e.closest('label').innerText} : null; }, id);
    assert.ok(r, tab + ' ' + l); assert.equal(r.m, false); assert.ok(r.t.length > 30 && !/%s|novedades\./.test(r.t), r.t);
  }
});
await caso('Ningún error de JavaScript', () => assert.deepEqual(errs, []));
await nav.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ extras con alérgenos, noche sin callejón y novedades con permiso');
process.exit(fallos ? 1 : 0);
