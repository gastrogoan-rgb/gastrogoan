// 17/12 · Queja de un cliente: «suena un pling todo el rato». La alarma persistente (js/entregas.js) sonaba cada 8 s mientras
// hubiera algo pendiente, sin límite. Ahora se gasta con la edad de lo pendiente y las reservas de otro día no suenan.
//   0-2 min: cada 8 s · 2-15 min: cada minuto · después: en silencio (la franja roja y el título siguen).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'ALARMA0001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }

await caso('Función de decisión: 8 s al principio, 1 min a partir de 2 min, silencio a partir de 15 min; lo más NUEVO manda', async () => {
  const r = await page.evaluate(() => ({
    a: entAlarmaIntervalo(1000), b: entAlarmaIntervalo(119999), c: entAlarmaIntervalo(120000), d: entAlarmaIntervalo(899999), e: entAlarmaIntervalo(900000) === Infinity,
    nuevo: entAlarmaDecidir([20 * 60000, 5000], 100000, 91000),            // hay uno viejo (20 min) y uno nuevo (5 s): suena cada 8 s
    viejo: entAlarmaDecidir([20 * 60000], 100000, null),                   // solo uno de 20 min: callado
    pronto: entAlarmaDecidir([3 * 60000], 100000, 70000),                  // de 3 min, último hace 30 s: aún no
    toca: entAlarmaDecidir([3 * 60000], 100000, 40000),                    // de 3 min, último hace 60 s: toca
    nada: entAlarmaDecidir([], 100000, null)}));
  assert.deepEqual(r, {a:8000, b:8000, c:60000, d:60000, e:true, nuevo:true, viejo:false, pronto:false, toca:true, nada:false}, JSON.stringify(r));
});

// Simula 30 minutos de ticks cada 8 s con UN pedido pendiente que nadie atiende, contando los pitidos.
const simular = (preparar) => page.evaluate((preparar) => {
  const t0 = 1800000000000; let ahora = t0, pitidos = 0;
  entAhora = () => ahora; entPitido = () => { pitidos++; return true; };
  Object.keys(entVistoPrimero).forEach(k => delete entVistoPrimero[k]); entUltimoSonido = null;
  DB.tpvOrders = []; DB.reservations = [];
  const hoy = todayStr();
  eval(preparar);
  const marcas = [];
  for(let s = 0; s <= 30 * 60; s += 8){ ahora = t0 + s * 1000; const antes = pitidos; entAlarmaTick(); if(pitidos > antes) marcas.push(s); }
  return {pitidos, ultimo: marcas[marcas.length - 1], n: entPendientesAtencion()};
}, preparar);

await caso('Un pedido de la web que nadie atiende en 30 min: ~28 pitidos (antes 225) y calla pasados 15 min, pero sigue pendiente (franja roja)', async () => {
  const r = await simular("DB.tpvOrders.push({id:1, status:'pendiente-online', createdAt:new Date(ahora - 1000).toISOString(), tipo:'takeaway', items:[], total:10}); window.getPendingOnlineOrders = () => DB.tpvOrders.filter(o => o.status === 'pendiente-online');");
  assert.ok(r.pitidos >= 20 && r.pitidos <= 32, 'pitidos: ' + JSON.stringify(r));
  assert.ok(r.ultimo <= 15 * 60, 'tiene que callar a los 15 min: ' + JSON.stringify(r));
  assert.equal(r.n, 1, 'sigue pendiente: la franja y el título no se apagan');
});
await caso('Una reserva de grupo pendiente para el MES QUE VIENE no suena nunca (sigue contando en el título)', async () => {
  const r = await simular("DB.reservations.push({id:5, origen:'publico', status:'pendiente', date:'2099-01-01', createdAt:new Date(ahora - 1000).toISOString()}); window.getPendingOnlineOrders = () => [];");
  assert.equal(r.pitidos, 0, JSON.stringify(r)); assert.equal(r.n, 1);
});
await caso('Una reserva pendiente de HOY sí suena (y también se gasta)', async () => {
  const r = await simular("DB.reservations.push({id:6, origen:'publico', status:'pendiente', date:hoy, createdAt:new Date(ahora - 1000).toISOString()}); window.getPendingOnlineOrders = () => [];");
  assert.ok(r.pitidos >= 20 && r.pitidos <= 32 && r.ultimo <= 15 * 60, JSON.stringify(r));
});
await caso('Un pedido que ya llevaba una hora pendiente al abrir la app NO suena (nadie va a escuchar 225 pitidos)', async () => {
  const r = await simular("DB.tpvOrders.push({id:2, status:'pendiente-online', createdAt:new Date(ahora - 3600000).toISOString(), items:[], total:10}); window.getPendingOnlineOrders = () => DB.tpvOrders;");
  assert.equal(r.pitidos, 0, JSON.stringify(r));
});
await caso('Con la alarma apagada (campana) no suena nada y con ella encendida un pedido NUEVO vuelve a sonar', async () => {
  const r = await page.evaluate(() => {
    const t0 = 1800000000000; let ahora = t0, pitidos = 0; entAhora = () => ahora; entPitido = () => { pitidos++; return true; };
    Object.keys(entVistoPrimero).forEach(k => delete entVistoPrimero[k]); entUltimoSonido = null;
    window.getPendingOnlineOrders = () => DB.tpvOrders; DB.reservations = [];
    DB.tpvOrders = [{id:3, status:'pendiente-online', createdAt:new Date(ahora - 20 * 60000).toISOString()}];
    entAlarmaTick(); const viejo = pitidos;                                   // el viejo (20 min): callado
    ahora += 60000; DB.tpvOrders.push({id:4, status:'pendiente-online', createdAt:new Date(ahora).toISOString()}); entAlarmaTick(); const conNuevo = pitidos;
    localStorage.setItem(ENT_ALARMA_OFF_LS, '1'); ahora += 20000; entAlarmaTick(); const apagada = pitidos; localStorage.removeItem(ENT_ALARMA_OFF_LS);
    return {viejo, conNuevo, apagada};
  });
  assert.deepEqual(r, {viejo:0, conNuevo:1, apagada:1}, JSON.stringify(r));
});
await caso('El cliente no sabía QUÉ era la «sirena»: con algo pendiente sale un cartel con texto en cualquier pantalla; «Silenciar» lo quita y calla ese pendiente, uno nuevo lo vuelve a sacar', async () => {
  const r = await page.evaluate(() => {
    const t0 = 1800000000000; let ahora = t0, pitidos = 0; entAhora = () => ahora; entPitido = () => { pitidos++; return true; };
    Object.keys(entVistoPrimero).forEach(k => delete entVistoPrimero[k]); entSilenciados.clear(); entUltimoSonido = null;
    window.getPendingOnlineOrders = () => DB.tpvOrders; DB.reservations = [];
    DB.tpvOrders = [{id:7, status:'pendiente-online', createdAt:new Date(ahora - 1000).toISOString()}];
    entAlarmaTick();
    const el = document.getElementById('gg-alarma-pend');
    const con = el ? {txt: el.innerText.replace(/\s+/g, ' '), visible: el.getBoundingClientRect().height > 20} : null;
    entSilenciar(); const tras = !document.getElementById('gg-alarma-pend');
    ahora += 8000; entAlarmaTick(); const sinSonar = pitidos === 1;   // solo el de antes de silenciar
    DB.tpvOrders.push({id:8, status:'pendiente-online', createdAt:new Date(ahora).toISOString()}); ahora += 8000; entAlarmaTick();
    return {con, tras, sinSonar, vuelve: !!document.getElementById('gg-alarma-pend'), pitidos};
  });
  assert.ok(r.con && r.con.visible && /1 pedido de la web por aceptar/.test(r.con.txt) && /Silenciar/.test(r.con.txt), JSON.stringify(r));
  assert.ok(r.tras && r.sinSonar && r.vuelve && r.pitidos === 2, JSON.stringify(r));
});
if(process.env.SHOTS){ await page.setViewport({width:360, height:700}); await page.evaluate(() => { DB.tpvOrders = [{id:9, status:'pendiente-online', createdAt:new Date().toISOString()}]; DB.reservations = [{id:9, origen:'publico', status:'pendiente', date:todayStr(), createdAt:new Date().toISOString()}]; entSilenciados.clear(); entAlarmaTick(); }); await new Promise(r => setTimeout(r, 300)); await page.screenshot({path: process.env.SHOTS + '/alarma-360.png'}); }
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
