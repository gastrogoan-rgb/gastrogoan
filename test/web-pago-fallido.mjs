// Web pública: el pago con tarjeta falla o se cancela (25/12, auditoría).
//  · Si no se puede abrir el pago (o el envío falla), se suelta la mesa, las plazas y la franja que el propio cliente acababa de apartar: antes, al reintentar, su
//    mesa le salía ocupada y la web le decía «no hay disponibilidad».
//  · Volver de Stripe sin pagar deja reintentar el MISMO pago (misma referencia), sin hacer otra solicitud.
// Uso: node test/web-pago-fallido.mjs   (servidor en localhost:8950)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const URLB = 'http://localhost:8950/reservagastrogoan.html';
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let ok = 0, fallos = 0;
async function caso(n, fn){ try{ const d = await fn(); ok++; console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + String(e.message).slice(0, 500)); } }
const page = await browser.newPage(); await page.setViewport({width: 390, height: 844}); await page.emulateTimezone('Europe/Madrid');
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|gstatic|googleapis|qrserver|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await page.goto(URLB, {waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 800));
const montar = () => page.evaluate(() => {
  const d = new Date(Date.now() + 3 * 86400000), dia = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  window.NUBE = {}; window.ENVIADO = []; window.WORKER = []; window.MODO = {pago: 'mal', envio: 'bien'};
  const pon = (p, v) => { if(v === null || v === undefined) delete NUBE[p]; else NUBE[p] = v; };
  db = {ref: p => ({on(){}, off(){}, once: async () => ({val: () => NUBE[p] ?? null}), push: async v => { if(MODO.envio === 'mal') throw new Error('sin permiso'); ENVIADO.push(v); },
    transaction: async f => { const r = f(NUBE[p] ?? null); if(r === undefined) return {committed: false}; pon(p, r); return {committed: true}; }})};
  publicId = 'pubprueba1'; cifrarSolicitud = async r => r; wzFiltroBot = () => null; submittingRequest = false; apartadoAhora = [];
  const real = window.fetch; window.fetch = async (u, o) => { if(/\/stripe\/pagar/.test(String(u))){ const c = JSON.parse(o.body); WORKER.push(c); if(MODO.pago === 'red') throw new Error('sin red'); return {json: async () => MODO.pago === 'mal' ? {error: 'Pago no configurado'} : {url: '#pagando'}}; } return real(u, o); };
  DB = {business: {name: 'Casa Prueba', phone: '600', email: 'a@b.es', aforo: 10, horario: {}, requireDeposit: true, depositAmount: 20, tiposServicio: {mesa: true, takeaway: true}, pedidos: {maxPorFranja: 1, aceptaEfectivo: true, tiempoBasePrep: 10}},
    tables: [{id: 1, name: '1', plazas: 2}], mesasOcupadas: {}, reservasResumen: {}, pedidosResumen: {}, cartas: [], activeCartaIds: [], menus: [], activeMenuIds: [], promos: [], allergens: {}};
  getTurnosForDate = () => [{abre: '20:00', cierra: '23:00'}]; pagoOnlineActivo = true; depositAppliesForPeople = () => true; reservaDepositAmount = () => 20;
  currentTab = 'reserva'; renderApp(); calDate = dia; window.DIA = dia; renderReservaCalendar();
  const poner = (id, v) => { const e = document.getElementById(id); if(e) e.value = v; };
  window.RELLENAR = () => { poner('r-people', 2); calPickSlot(dia, '21:00'); poner('r-name', 'Laura'); poner('r-phone', '600111222'); poner('r-email', 'laura@correo.es'); poner('r-date', dia); poner('r-time', '21:00'); document.getElementById('r-privacy-consent').checked = true; };
  RELLENAR();
});
const enviar = async () => { await page.evaluate(() => { RELLENAR(); submitReserva(); }); await new Promise(r => setTimeout(r, 300)); };
const aviso = () => page.evaluate(() => [...document.querySelectorAll('[role=alert],.inline-error,#inline-error')].map(e => e.textContent).join(' '));

for(const modo of ['mal', 'red']) await caso(`Señal: el pago no se abre (${modo === 'mal' ? 'el servidor da error' : 'sin conexión'}) → la mesa y las plazas quedan libres y al reintentar se puede reservar`, async () => {
  await montar(); await page.evaluate(m => { MODO.pago = m; }, modo); await enviar();
  let r = await page.evaluate(() => ({w: WORKER.length, n: ENVIADO.length, nube: JSON.stringify(NUBE), boton: document.getElementById('r-submit').disabled}));
  assert.equal(r.w, 1, 'no llegó a pedir el pago: ' + await aviso()); assert.equal(r.n, 0);
  assert.ok(!/true/.test(r.nube) && !/[1-9]/.test(r.nube.replace(/"[^"]*":/g, '')), 'sigue apartado: ' + r.nube); assert.equal(r.boton, false);
  await page.evaluate(() => { MODO.pago = 'bien'; }); await enviar();
  r = await page.evaluate(() => ({n: ENVIADO.length, nube: JSON.stringify(NUBE), hash: location.hash, intento: JSON.parse(sessionStorage.getItem('gastrogoan_pago_intento') || 'null')}));
  assert.equal(r.n, 1, 'al reintentar no dejó reservar: ' + await aviso()); assert.ok(/true/.test(r.nube), 'ahora sí debe estar apartada'); assert.equal(r.hash, '#pagando'); assert.ok(r.intento.cuerpo.orderRef);
});
await caso('Señal: si lo que falla es el envío, también se suelta', async () => {
  await montar(); await page.evaluate(() => { MODO.pago = 'bien'; MODO.envio = 'mal'; }); await enviar();
  const r = await page.evaluate(() => ({nube: JSON.stringify(NUBE), hash: location.hash}));
  assert.ok(!/true/.test(r.nube), r.nube);
});
await caso('Volver de Stripe sin pagar: botón «Volver a intentar el pago» con la MISMA referencia; sin intento guardado o de otro negocio, no sale', async () => {
  const cuerpo = {publicId: 'pubprueba1', orderRef: 'REF123', amount: 20, description: 'Señal', urlOk: 'x', urlKo: 'y'};
  await page.evaluate(c => sessionStorage.setItem('gastrogoan_pago_intento', JSON.stringify({cuerpo: c, ts: Date.now()})), cuerpo);
  await page.goto(URLB + '?neg=pubprueba1&pago=ko', {waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 500));
  const r = await page.evaluate(async () => {
    const pedidos = []; let bien = false; window.fetch = async (u, o) => { pedidos.push(JSON.parse(o.body)); return {json: async () => bien ? {url: '#otra'} : {error: 'x'}}; };
    const b = document.getElementById('pago-otra-vez'), txt = document.getElementById('app').innerText; if(!b) return {falta: txt};
    b.click(); await new Promise(r => setTimeout(r, 60)); const err = document.getElementById('pago-otra-vez-err'), aviso = !err.hidden && err.textContent, activo = !b.disabled;
    bien = true; b.click(); await new Promise(r => setTimeout(r, 60)); return {refs: pedidos.map(p => p.orderRef), aviso, activo, hash: location.hash, txt, alto: b.getBoundingClientRect().height};
  });
  assert.ok(!r.falta, r.falta); assert.deepEqual(r.refs, ['REF123', 'REF123']); assert.ok(r.aviso && r.activo); assert.equal(r.hash, '#otra'); assert.ok(/guardado/.test(r.txt), r.txt); assert.ok(r.alto >= 36, 'botón de ' + r.alto);
  for(const cambio of [c => ({cuerpo: {...c, publicId: 'otro'}, ts: Date.now()}), c => ({cuerpo: {...c, expiraMin: 30}, ts: Date.now() - 26 * 60000})]){
    await page.evaluate(v => sessionStorage.setItem('gastrogoan_pago_intento', JSON.stringify(v)), cambio(cuerpo));
    await page.goto(URLB + '?neg=pubprueba1&pago=ko&x=' + Math.random(), {waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 400));
    assert.equal(await page.evaluate(() => !!document.getElementById('pago-otra-vez')), false);
  }
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(errs, []));
await browser.close(); console.log(`\n${ok} ok, ${fallos} fallos`); process.exit(fallos ? 1 : 0);
