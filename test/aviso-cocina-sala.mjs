// AVISOS COCINA ↔ SALA (17/12, plan de trabajo tanda 3; el dueño: «avisar a sala no llega ningún aviso ni mensaje»).
// Causa: un aviso URGENTE que llegaba de otro aparato solo producía una notificación del NAVEGADOR (sin permiso en una tablet, inexistente en iPhone):
// no salía nada en pantalla. Ahora sale una franja con sonido que se queda hasta «Entendido». Y existe «Avisar a cocina» desde Sala, y todo aviso sale
// también por la impresora del equipo al que va (norma PANTALLA = TICKET).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8977;
const srv = spawn('python3', ['-m', 'http.server', String(PORT)], {cwd: raiz, stdio: 'ignore'});
await new Promise(r => setTimeout(r, 900));
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
async function aparato(carpeta){
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage(); await page.setViewport({width:1024, height:700});
  page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await page.goto(`http://localhost:${PORT}/index.html#home`, {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => typeof DB !== 'undefined' && DB && DB.business && typeof enviarAviso === 'function', {timeout: 20000});
  await page.evaluate(c => { currentFolder = c; window.__vale = []; window.printComandaTicket = (...a) => window.__vale.push(a); window.playNewRequestAlert = () => { window.__sono = (window.__sono || 0) + 1; }; }, carpeta);
  return page;
}
const cocina = await aparato('cocina');   // la tablet de la cocina
const sala = await aparato('sala');       // el TPV de sala

await caso('Cocina avisa a sala: queda como mensaje URGENTE en el canal de sala, con su frase hecha', async () => {
  const m = await cocina.evaluate(() => { enviarAviso('sala', 0); return DB.chatMessages[DB.chatMessages.length - 1]; });
  assert.equal(m.channel, 'sala'); assert.equal(m.urgent, true); assert.deepEqual(m.sys, {k: 'avisoSala', i: 0});
});
await caso('El aparato de SALA, al recibirlo, muestra una franja EN PANTALLA con el texto, suena, y se queda hasta «Entendido»', async () => {
  const r = await sala.evaluate(() => {
    avisoUrgenteEnPantalla({id: 'm1', channel: 'sala', authorId: 'owner', authorName: 'Cocina', text: '🍳 Pase lleno: venid a recoger ya', sys: {k: 'avisoSala', i: 0}, urgent: true, ts: new Date().toISOString()});
    const f = document.querySelector('#gg-avisos-urgentes .gg-aviso-urgente');
    const vis = f && f.getBoundingClientRect().height > 30 && getComputedStyle(f).display !== 'none';
    return {hay: !!f, vis, txt: f && f.textContent, sono: window.__sono || 0};
  });
  assert.ok(r.hay && r.vis, 'no hay franja visible'); assert.match(r.txt, /Pase lleno/); assert.equal(r.sono, 1, 'debe sonar');
  await new Promise(r => setTimeout(r, 1500));
  assert.ok(await sala.evaluate(() => !!document.querySelector('#gg-avisos-urgentes .gg-aviso-urgente')), 'el aviso no puede desaparecer solo');
  await sala.click('#gg-avisos-urgentes .gg-au-ok');
  assert.ok(await sala.evaluate(() => !document.getElementById('gg-avisos-urgentes')), '«Entendido» debe quitarlo');
});
await caso('El botón «Entendido» es táctil (≥ 44 px)', async () => {
  const h = await sala.evaluate(() => { avisoUrgenteEnPantalla({id: 'm2', channel: 'sala', authorId: 'x', authorName: 'Cocina', text: 'hola', urgent: true}); const b = document.querySelector('.gg-au-ok').getBoundingClientRect(); return Math.min(b.width, b.height); });
  assert.ok(h >= 43.5, 'mide ' + h);
});
await caso('No avisa de lo que no es de su área (sala no ve avisos del canal de cocina) y el mismo aviso no se repite', async () => {
  const r = await sala.evaluate(() => {
    document.getElementById('gg-avisos-urgentes')?.remove();
    avisoUrgenteEnPantalla({id: 'm3', channel: 'cocina', authorId: 'x', authorName: 'Otro', text: 'cosa de cocina', urgent: true});
    const ajeno = document.querySelectorAll('.gg-aviso-urgente').length;
    avisoUrgenteEnPantalla({id: 'm4', channel: 'sala', authorId: 'x', authorName: 'Cocina', text: 'uno', urgent: true});
    avisoUrgenteEnPantalla({id: 'm4', channel: 'sala', authorId: 'x', authorName: 'Cocina', text: 'uno', urgent: true});
    return {ajeno, propio: document.querySelectorAll('.gg-aviso-urgente').length};
  });
  assert.equal(r.ajeno, 0); assert.equal(r.propio, 1);
});
await caso('Máximo 3 avisos a la vez (se queda el más reciente)', async () => {
  const n = await sala.evaluate(() => { document.getElementById('gg-avisos-urgentes')?.remove(); for(let i = 0; i < 6; i++) avisoUrgenteEnPantalla({id: 'x' + i, channel: 'sala', authorId: 'x', authorName: 'C', text: 'aviso ' + i, urgent: true}); return [...document.querySelectorAll('.gg-au-txt span')].map(e => e.textContent); });
  assert.deepEqual(n, ['aviso 3', 'aviso 4', 'aviso 5']);
});
await caso('Sala avisa a cocina: mensaje urgente en el canal de cocina, y el aparato de COCINA lo ve en pantalla', async () => {
  const m = await sala.evaluate(() => { enviarAviso('cocina', 1); return DB.chatMessages[DB.chatMessages.length - 1]; });
  assert.equal(m.channel, 'cocina'); assert.equal(m.urgent, true); assert.deepEqual(m.sys, {k: 'avisoCocina', i: 1});
  const t = await cocina.evaluate(m => { avisoUrgenteEnPantalla(m); return document.querySelector('#gg-avisos-urgentes .gg-au-txt span').textContent; }, m);
  assert.match(t, /alergia/i);
});
await caso('El botón «Avisar a cocina» está en la barra del TPV de sala', async () => {
  const h = await sala.evaluate(() => tpvBarraHtml());
  assert.match(h, /openAvisoCocinaModal\(\)/);
});
await caso('El aviso rápido se traduce al idioma de quien lo LEE (no al de quien lo envió)', async () => {
  const r = await sala.evaluate(() => { const m = {channel: 'cocina', sys: {k: 'avisoCocina', i: 0}, text: '🔔 x', urgent: true}; const es = chatTextoDe(m); localStorage.setItem('gastrogoan_lang', 'en'); const en = chatTextoDe(m); localStorage.removeItem('gastrogoan_lang'); return {es, en}; });
  assert.match(r.es, /prisa/); assert.match(r.en, /hurry/);
});
await caso('TICKET: con «Imprimir» activado, el aviso a cocina sale por la impresora de comida/todo y NO por la de bebida; sin cantidad delante', async () => {
  const r = await sala.evaluate(() => {
    DB.business.comandas = {modo: 'impresion', printers: [
      {id: 'p1', nombre: 'COCINA', activo: true, contenido: 'comida', anchoTicket: 80}, {id: 'p2', nombre: 'BARRA', activo: true, contenido: 'bebida', anchoTicket: 80},
      {id: 'p3', nombre: 'TODO', activo: true, contenido: 'todo', anchoTicket: 58}, {id: 'p4', nombre: 'APAGADA', activo: false, contenido: 'comida', anchoTicket: 80}]};
    window.ensureComandaPrinters = () => DB.business.comandas.printers; window.__vale = [];
    enviarAviso('cocina', 0);
    return window.__vale.map(a => ({destino: a[0], titulo: a[1], lineas: a[2]}));
  });
  assert.deepEqual(r.map(x => x.destino).sort(), ['COCINA', 'TODO']);
  r.forEach(x => { assert.match(x.titulo, /AVISO A COCINA|ALERT TO KITCHEN|AVÍS A CUINA/); assert.equal(x.lineas[0].qty, ''); assert.match(x.lineas[0].name, /prisa/); });
});
await caso('TICKET: el aviso a sala sale por barra/todo, no por la de comida', async () => {
  const r = await cocina.evaluate(() => {
    DB.business.comandas = {modo: 'impresion', printers: [{id: 'p1', nombre: 'COCINA', activo: true, contenido: 'comida', anchoTicket: 80}, {id: 'p2', nombre: 'BARRA', activo: true, contenido: 'bebida', anchoTicket: 80}]};
    window.ensureComandaPrinters = () => DB.business.comandas.printers; window.__vale = [];
    enviarAviso('sala', 0); return window.__vale.map(a => a[0]);
  });
  assert.deepEqual(r, ['BARRA']);
});
await caso('TICKET: con «Mostrar en pantalla» no se imprime nada', async () => {
  const n = await cocina.evaluate(() => { DB.business.comandas = {modo: 'pantalla', printers: DB.business.comandas.printers}; window.__vale = []; enviarAviso('sala', 1); return window.__vale.length; });
  assert.equal(n, 0);
});
await caso('El texto del vale: sin «×» delante cuando no hay cantidad (térmica y navegador)', async () => {
  const r = await sala.evaluate(() => ({t: buildComandaText('COCINA', 'AVISO', [{qty: '', name: 'Mesa con prisa'}], null, 80), n: buildComandaText('COCINA', 'MESA 4', [{qty: 2, name: 'Paella'}], null, 80)}));
  assert.ok(r.t.includes('\nMesa con prisa') && !/x Mesa|xMesa/.test(r.t)); assert.ok(r.n.includes('2x Paella'));
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...cocina.errs, ...sala.errs], []));
await browser.close(); srv.kill();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
