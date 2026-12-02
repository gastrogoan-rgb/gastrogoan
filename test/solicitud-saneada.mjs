// Regresión del XSS GG-062 (auditoría 2/12): lo que entra por el buzón público se valida y lo que se pinta se escapa.
// ✅ = la defensa funciona. Usa dist/index.html (bash build.sh antes) servido en local; sin Firebase ni producción.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setViewport({width: 1280, height: 900});
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));

let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const ev = (f, ...a) => pag.evaluate(f, ...a);
const HTML = '<img src=x onerror="window.__xss=(window.__xss||0)+1">';

await caso('La función de saneado existe en la app publicada', async () => assert.equal(await ev(() => typeof sanearSolicitudPublica), 'function'));
await caso('Reserva con people = HTML: se RECHAZA', async () => assert.equal(await ev(h => sanearSolicitudPublica({type: 'reserva', people: h, date: '2026-12-02', time: '21:00'}), HTML), false));
await caso('Reserva con people = 0, 100, -3, 2.5 o {}: se rechaza', async () => {
  for(const p of [0, 100, -3, 2.5, {}, null, '12abc']) assert.equal(await ev(v => sanearSolicitudPublica({type: 'reserva', people: v, date: '2026-12-02', time: '21:00'}), p), false, 'aceptó ' + JSON.stringify(p));
});
await caso('Reserva con fecha de 10 KB, hora con HTML o fecha con comillas: se rechaza', async () => {
  for(const [d, h] of [['x'.repeat(10000), '21:00'], ['2026-12-02', '<b>'], ["2026-12-02');alert(1);('", '21:00']])
    assert.equal(await ev((d, h) => sanearSolicitudPublica({type: 'reserva', people: 2, date: d, time: h}), d, h), false);
});
await caso('Reserva correcta: se acepta, people queda como NÚMERO y los textos se recortan', async () => {
  const r = await ev(() => { const q = {type: 'reserva', people: '4', date: '2026-12-02', time: '21:30', clientName: 'N'.repeat(500), notes: {a: 1}, clientPhone: '600123123'}; return [sanearSolicitudPublica(q), q]; });
  assert.equal(r[0], true); assert.equal(r[1].people, 4); assert.equal(r[1].clientName.length, 120); assert.equal(r[1].notes, ''); assert.equal(r[1].clientPhone, '600123123');
});
await caso('Modificar reserva: solo valida lo que cambia (people HTML se rechaza; sin people se acepta)', async () => {
  assert.equal(await ev(h => sanearSolicitudPublica({type: 'reserva_modificar', people: h}), HTML), false);
  assert.equal(await ev(() => sanearSolicitudPublica({type: 'reserva_modificar', time: '20:00'}), null), true);
});
await caso('Pedido: no se rechaza (se perdería un pedido real) pero se recorta y se fuerza a texto', async () => {
  const r = await ev(() => { const q = {type: 'pedido', clienteNombre: {x: 1}, clienteDireccion: 'D'.repeat(900), notas: 'n'.repeat(900), date: 'raro', time: '21:00'}; return [sanearSolicitudPublica(q), q]; });
  assert.equal(r[0], true); assert.equal(r[1].clienteNombre, ''); assert.equal(r[1].clienteDireccion.length, 250); assert.equal(r[1].notas.length, 500); assert.equal(r[1].date, ''); assert.equal(r[1].time, '21:00');
});

await caso('Aunque una reserva con HTML YA estuviera guardada (de antes del arreglo), al abrir Reservas el script NO se ejecuta', async () => {
  const s = await ev(async h => {
    await dbReadyPromise;
    Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
    DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'TEST0001', tenantId: ggBizTenantId('TEST0001')}));
    localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()})); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate', 'app-splash', 'tour-overlay', 'access-select-screen', 'business-select-screen'].forEach(id => document.getElementById(id)?.remove());
    window.__xss = 0;
    DB.reservations.push({id: genId(), clientId: null, clientName: 'Atacante', clientPhone: '600000000', clientEmail: '', date: todayStr(), time: '21:00', people: h, status: 'pendiente', notes: '', createdAt: new Date().toISOString()});
    currentFolder = 'sala'; navigate('reservas');
    await new Promise(r => setTimeout(r, 1500));
    const v = document.getElementById('view-reservas');
    return {xss: window.__xss, img: !!(v && v.querySelector('img[src="x"]'))};
  }, HTML);
  assert.equal(s.xss, 0, 'el script se ejecutó ' + s.xss + ' veces'); assert.equal(s.img, false, 'se inyectó una <img> en el DOM');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de saneado de solicitudes públicas pasaron');
process.exit(fallos ? 1 : 0);
