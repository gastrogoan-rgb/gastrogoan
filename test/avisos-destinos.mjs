// 18/12 · El dueño vio avisos cuyo botón «Ver» (o el de acción) no lleva a ningún sitio. Esta prueba recoge TODAS las acciones que declaran los
// avisos (campana y «Hoy — Atención») leyendo el código fuente, las ejecuta una a una desde Inicio y exige un efecto visible:
// otra pantalla, una ventana abierta, un aviso (toast) o un cambio en la pestaña. Si una acción no hace nada, falla con su texto.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'AVDES001', tenantId: ggBizTenantId('AVDES001')}));
  localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
});
await page.reload({waitUntil:'domcontentloaded'}); await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }

// Acciones declaradas en el código (sin variables: las que llevan ${…} se prueban aparte con datos).
const acciones = new Set();
for(const f of ['js/panel.js', 'js/finance.js']){
  const s = fs.readFileSync(f, 'utf8');
  for(const m of s.matchAll(/\b(?:onclick|ir):\s*(?:`([^`]*)`|'([^']*)'|"([^"]*)")/g)){
    const a = (m[1] || m[2] || m[3] || '').trim();
    if(a && !a.includes('${') && !/^(true|false)$/.test(a) && /[(]/.test(a)) acciones.add(a);
  }
}
console.log('Acciones recogidas:', acciones.size);
await caso('Ningún aviso declara como acción «cerrarAvisos()» (un «Ver» que solo cierra la campana parece roto): o abre algo o no lleva botón', async () => {
  const solo = [...acciones].filter(a => /^cerrarAvisos\(\)$/.test(a));
  const fuente = fs.readFileSync('js/core.js', 'utf8');
  const enCore = [...fuente.matchAll(/onclick:\s*`cerrarAvisos\(\)`/g)].length;
  assert.deepEqual(solo, [], 'acciones: ' + solo.join(','));
  assert.ok(enCore <= 2, 'quedan ' + enCore + ' avisos informativos con cerrarAvisos(); el renderizado les quita el botón, pero la regla es no añadir más');
});

await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  editUnlocked = true; ownerUnlocked = true; saveDB();
});
const firma = () => page.evaluate(() => ({
  vista: (document.querySelector('.view.active') || {}).id || '',
  modal: (document.getElementById('modal-overlay') || {className: ''}).className.includes('active') ? (document.getElementById('modal-box').innerText || '').slice(0, 60) : '',
  toast: [...document.querySelectorAll('.toast.show')].map(t => t.innerText).join('|'),
  html: (document.querySelector('.view.active') || {innerHTML: ''}).innerHTML.length,
  sub: [typeof horariosTab !== 'undefined' ? horariosTab : '', typeof limpiezaTab !== 'undefined' ? limpiezaTab : '', typeof promoTab !== 'undefined' ? promoTab : '', typeof pedidosTab !== 'undefined' ? pedidosTab : '', typeof geTab !== 'undefined' ? geTab : ''].join('|'),
}));
const sinEfecto = [];
let ultimoErr = 0;
for(const a of acciones){
  const r = await page.evaluate(async cod => {
    try{ closeModal(); }catch(e){}
    document.querySelectorAll('.toast').forEach(t => t.classList.remove('show'));
    currentFolder = 'home'; try{ navigate('home'); }catch(e){}
    await new Promise(r => setTimeout(r, 250));
    return null;
  }, a);
  const antes = await firma();
  const nErr = errs.length;
  const err = await page.evaluate(async cod => { try{ ggEjecutarAccion(cod); await new Promise(r => setTimeout(r, 600)); return ''; }catch(e){ return e.message; } }, a);
  const despues = await firma();
  const cambio = JSON.stringify(antes) !== JSON.stringify(despues);
  if(errs.length > nErr) sinEfecto.push(a + '  ⟶ ERROR de JavaScript: ' + errs[errs.length - 1]);
  else if(err || !cambio) sinEfecto.push(a + (err ? '  ⟶ ERROR: ' + err : '  ⟶ no hace nada visible'));
}
await caso('Toda acción de un aviso (Ver / botón de acción) hace algo visible desde Inicio: cambia de pantalla, abre una ventana o avisa', async () => {
  assert.deepEqual(sinEfecto, [], '\n' + sinEfecto.join('\n'));
});

// ── Avisos REALES con el negocio de prueba lleno + peticiones pendientes: se pulsa cada botón de cada fila de la campana.
await page.goto('about:blank');
const page2 = await browser.newPage(); await page2.setViewport({width:1280, height:800});
const errs2 = []; page2.on('pageerror', e => errs2.push(e.message));
await page2.setRequestInterception(true);
page2.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await page2.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'}); await new Promise(r => setTimeout(r, 1800));
const d = await page2.evaluate(async () => (await fetch('/dist/ggburger.json')).json());
await page2.evaluate(async d => {
  localStorage.clear();
  localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
  if(d.license) localStorage.setItem('gastrogoan_license_v1', JSON.stringify(d.license));
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts: Date.now()}));
  await idbSet('gastrogoan_data_v1', d);
}, d);
await page2.goto('about:blank'); await page2.goto(`http://localhost:${PORT}/dist/index.html#home`, {waitUntil:'domcontentloaded'}); await new Promise(r => setTimeout(r, 4500));
const sembrar2 = () => page2.evaluate(() => {
  const hoy = todayStr(), emp = DB.employees[0];
  DB.vacationRequests = [{id: 9101, employeeId: emp.id, fromDate: hoy, toDate: hoy, status: 'pending'}];
  DB.fichajeSolicitudes = [{id: 9102, employeeId: emp.id, fecha: hoy, entrada: '09:00', salida: '17:00', nota: 'olvido', status: 'pending'}];
  DB.reservations = [{id: 'rr1', date: hoy, time: '21:00', people: 3, status: 'pendiente', name: 'Pepe'}];
  DB.tpvOrders.push({id: 'on1', status: 'pendiente-online', tipo: 'delivery', items: [], origenOnline: true, date: hoy});
  window.isPastTodayClosingTime = () => true;
});
await sembrar2();
const filasReales = await page2.evaluate(() => avisosLista().map(f => ({id: f.id, ir: f.ir || '', acc: (f.acciones || []).map(a => a[1])})));
console.log('Avisos reales en la campana:', filasReales.length);
const firma2 = () => page2.evaluate(() => ({
  vista: (document.querySelector('.view.active') || {}).id || '',
  modal: (document.getElementById('modal-overlay') || {className: ''}).className.includes('active') ? (document.getElementById('modal-box').innerText || '').slice(0, 60) : '',
  toast: [...document.querySelectorAll('.toast.show')].map(t => t.innerText).join('|'),
  filas: avisosLista().map(f => f.id).join(','),
  sub: [typeof horariosTab !== 'undefined' ? horariosTab : '', typeof limpiezaTab !== 'undefined' ? limpiezaTab : '', typeof promoTab !== 'undefined' ? promoTab : '', typeof pedidosTab !== 'undefined' ? pedidosTab : ''].join('|'),
}));
const muertos = [];
for(const f of filasReales){
  const botones = [...f.acc.map(c => ['acción', c]), ...(f.ir ? [['Ver', f.ir]] : [])];
  for(const [tipo, cod] of botones){
    await sembrar2();
    await page2.evaluate(async () => { try{ closeModal(); }catch(e){} document.querySelectorAll('.toast').forEach(t => t.classList.remove('show')); currentFolder = 'home'; navigate('home'); await new Promise(r => setTimeout(r, 250)); });
    // Las acciones que CAMBIAN datos (Aceptar/Rechazar) se prueban con una copia fresca de la lista de pendientes.
    const antes = await firma2(); const n0 = errs2.length;
    await page2.evaluate(async c => { try{ avisosIr ? (c.startsWith('fichResolver') || /respond|approve|Respond|Approve/.test(c) ? ggEjecutarAccion(c) : avisosIr(c)) : ggEjecutarAccion(c); }catch(e){} await new Promise(r => setTimeout(r, 600)); }, cod);
    const despues = await firma2();
    if(errs2.length > n0) muertos.push(`${f.id} · ${tipo} ${cod} ⟶ ERROR: ${errs2[errs2.length - 1]}`);
    else if(JSON.stringify(antes) === JSON.stringify(despues)) muertos.push(`${f.id} · ${tipo} ${cod} ⟶ no hace nada visible`);
  }
}
await caso('Cada botón de cada aviso REAL de la campana (Ver, Aceptar, Rechazar…) hace algo visible', async () => {
  assert.ok(filasReales.length >= 6, 'pocos avisos para probar: ' + filasReales.length);
  assert.deepEqual(muertos, [], '\n' + muertos.join('\n'));
});
await caso('Pulsar «Ver» cuando YA estás en esa pantalla no se queda mudo: avisa de dónde mirar', async () => {
  const r = await page2.evaluate(async () => {
    closeModal(); currentFolder = 'sala'; navigate('reservas'); await new Promise(r => setTimeout(r, 400));
    document.querySelectorAll('.toast').forEach(t => t.classList.remove('show'));
    avisoActuar("navigate('reservas')"); await new Promise(r => setTimeout(r, 900));
    return [...document.querySelectorAll('.toast.show')].map(t => t.innerText).join('|');
  });
  assert.match(r, /Ya estás en esa pantalla/, r);
});
await caso('Y los chips de «Hoy — Atención» del Panel pasan por la misma red', async () => {
  const r = await page2.evaluate(async () => { currentFolder = 'gestion'; ownerUnlocked = true; navigate('dashboard'); await new Promise(r => setTimeout(r, 1500)); return [...document.querySelectorAll('.att-chip')].map(b => b.getAttribute('onclick')); });
  assert.ok(r.length > 0 && r.every(o => /^avisoActuar\(/.test(o)), JSON.stringify(r).slice(0, 300));
});
await caso('«Tu nube aún no protege la ficha pública…»: su «Ver» abre el asistente de Actualizar mis reglas (antes solo cerraba la campana)', async () => {
  const r = await page2.evaluate(async () => {
    window.ggPropiedadEstado = () => 'reglas-antiguas';
    const fila = avisosLista().find(f => f.id === 'propiedadReglas');
    if(!fila) return {fila: false};
    closeModal(); avisosIr(fila.ir); await new Promise(r => setTimeout(r, 500));
    return {fila: true, ir: fila.ir, asistente: !!document.getElementById('reglas-wiz')};
  });
  assert.ok(r.fila && r.asistente, JSON.stringify(r));
});
await caso('Sin errores de JavaScript en los avisos reales', async () => assert.deepEqual(errs2, [], errs2.join(' | ')));
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
