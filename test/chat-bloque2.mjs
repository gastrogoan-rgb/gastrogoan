// CHAT INTERNO (17/12, plan de trabajo tanda 2): dos fallos de leer el código.
//  · «Leído hasta» se guardaba por canal pero NO por negocio: con dos negocios en el mismo aparato, leer el chat de uno daba por leído el del otro.
//  · Con la ventana de mensajes DIRECTOS abierta, lo que llegaba de otro aparato no se pintaba hasta cerrarla y abrirla, y luego contaba como «sin leer».
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
async function aparato(slot){
  const page = await browser.newPage(); await page.setViewport({width:390, height:800});
  page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await page.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'}); await w(600);
  await page.evaluate(slot => { localStorage.clear(); if(slot) localStorage.setItem('gastrogoan_active_slot', slot); }, slot);
  await page.goto('about:blank'); await page.goto('http://localhost:8950/dist/index.html#home', {waitUntil:'domcontentloaded'});
  await page.waitForFunction(() => typeof DB !== 'undefined' && DB && DB.business, {timeout: 20000});
  return page;
}

const A = await aparato(null);   // negocio por defecto
await caso('El negocio por defecto conserva la clave de siempre (no se pierde lo ya leído)', async () => {
  assert.equal(await A.evaluate(() => chatLeidoClave('general')), 'chatLastRead_general');
});
const B = await aparato('bB');   // otro negocio del mismo aparato
await caso('Otro negocio del mismo aparato tiene SU «leído hasta»: leer uno no marca leído el otro', async () => {
  const r = await B.evaluate(() => {
    const k = chatLeidoClave('general');
    DB.employees = [{id: 1, name: 'Ana', area: 'sala', active: true}];
    DB.chatMessages = [{id: 1, channel: 'general', authorId: 7, authorName: 'Ana', text: 'hola', ts: new Date(Date.now() - 5000).toISOString()}];
    // El otro negocio (por defecto) leyó todo hace un momento.
    localStorage.setItem('chatLastRead_general', new Date(Date.now() + 60000).toISOString());
    const sinLeerAqui = (DB.chatMessages || []).filter(m => { const lr = localStorage.getItem(chatLeidoClave('general')); return !lr || m.ts > lr; }).length;
    return {k, sinLeerAqui};
  });
  assert.equal(r.k, 'chatLastRead_general_bB');
  assert.equal(r.sinLeerAqui, 1, 'lo leído en el otro negocio no puede dar por leído este mensaje');
});

const C = await aparato(null);
await caso('Mensaje directo con la ventana abierta: lo que llega de otro aparato se pinta solo y cuenta como leído', async () => {
  const r = await C.evaluate(() => {
    DB.employees = [{id: 5, name: 'Marta', area: 'sala', active: true}];
    DB.chatMessages = [];
    openEmployeeDirectChat(5, true);                       // el dueño abre el chat con Marta
    // Llega de la nube (otro aparato) la respuesta de Marta.
    DB.chatMessages.push({id: 99, channel: directChatChannel(5), authorId: '5', authorName: 'Marta', text: 'Llego tarde, 10 min', ts: new Date().toISOString()});
    chatAlLlegarDeLaNube();
    return {pintado: document.getElementById('dm-chat-messages').textContent, sinLeer: directChatUnreadCount(5, true)};
  });
  assert.match(r.pintado, /Llego tarde, 10 min/, 'no se pintó el mensaje nuevo');
  assert.equal(r.sinLeer, 0, 'se está mirando: no puede quedar sin leer');
});
await caso('Con la ventana CERRADA el mensaje directo sí cuenta como sin leer', async () => {
  const r = await C.evaluate(() => {
    closeModal(); dmChatEmployeeId = null;
    DB.chatMessages.push({id: 100, channel: directChatChannel(5), authorId: '5', authorName: 'Marta', text: 'Otra cosa', ts: new Date(Date.now() + 2000).toISOString()});
    chatAlLlegarDeLaNube();
    return directChatUnreadCount(5, true);
  });
  assert.equal(r, 1);
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...A.errs, ...B.errs, ...C.errs], []));
await browser.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
