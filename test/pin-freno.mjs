// FRENO A LOS INTENTOS DE PIN (25/12, encargo del dueño: «el PIN del empleado, haz lo que dices»).
// Tras 5 fallos seguidos, espera de 30 s que se dobla (tope 5 min), con cuenta atrás a la vista. Por persona y por aparato; aguanta recargar y los cambios de hora;
// vale para TODOS los campos donde se teclea un PIN y nunca para el servicio (otro entra, la sesión abierta cobra).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const URL_APP = 'http://localhost:8950/dist/index.html', CODE = 'FRENO234', USER = 'casafreno';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const page = await browser.newPage(); await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent|workers.dev/.test(r.url()) ? r.abort() : r.continue());
// Dos relojes que la prueba mueve por separado: la hora del aparato (Date.now) y el tiempo que pasa de verdad (performance.now).
await page.evaluateOnNewDocument(() => {
  const h = Date.now.bind(Date), m = performance.now.bind(performance);
  if(location.protocol === 'about:') return;
  window.__hora = Number(sessionStorage.getItem('t_hora') || 0); window.__pasa = 0;
  Date.now = () => h() + window.__hora + window.__pasa; performance.now = () => m() + window.__pasa;
});
const cargar = async () => {
  await page.goto('about:blank'); await page.goto(URL_APP, {waitUntil:'domcontentloaded'}); await w(2600);
  await page.evaluate((CODE, USER) => {
    window.initCloud = () => {}; window.initPublicRequestsListener = () => {}; window.checkLicenseRevocation = () => {}; window.marcarPinYaCambiadoSiLaCuentaLoDice = async () => {};
    window.ownerLoginSigueVigente = async () => true; window.ownerExigirPinLargo = async () => true; window.empleadosFrescosDeLaNube = async () => null;
    window.enterAsOwner = () => { window.__entro = 'dueño'; }; window.resumeEmployeeSession = () => { window.__entro = getAccessSession().employeeId; return true; };
    window.slotDeNegocio = (s, c) => c === CODE ? {id: ACTIVE_SLOT, code: CODE, name: 'Casa Freno'} : null; window.readSlotDB = async () => DB;
    window.__toasts = []; const o = window.showToast; window.showToast = m => { window.__toasts.push(m); o(m); };
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: CODE, tenantId: ggBizTenantId(CODE)}));
    DB.business.pin = hashPin('9090', CODE);
    DB.employees = [{id: 1, name: 'Ana', area: 'cocina', active: true, pinChanged: true, pin: hashPin('1111', CODE)}, {id: 2, name: 'Luis', area: 'sala', active: true, pinChanged: true, pin: hashPin('2222', CODE)}];
    DB.fichajes = [{id: 77, employeeId: 1, fecha: todayStr(), entrada: new Date().toISOString()}];
    if(!localStorage.getItem('gastrogoan_owner_login')) setOwnerLogin(USER, 'k'.repeat(24), 'clave12');
  }, CODE, USER);
};
const limpio = () => page.evaluate(() => { localStorage.removeItem('gastrogoan_pin_freno'); clearAccessSession(); closeModal(); Object.keys(pinFrenoAnclas).forEach(k => delete pinFrenoAnclas[k]); });
const pasa = ms => page.evaluate(ms => { window.__pasa += ms; }, ms);
const entrada = (nombre, pin) => page.evaluate(async (n, p, c) => {
  window.__entro = null; if(accessScreenMode !== 'employee' || !document.getElementById('acc-emp-pin')) setAccessScreenMode('employee');
  const pon = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); };
  pon('acc-emp-code', c); pon('acc-emp-name', n); if(p !== null){ pon('acc-emp-pin', p); await confirmEmployeeAccess(); }
  const nota = document.getElementById('acc-emp-pin-freno'), b = document.getElementById('acc-emp-btn');
  return {entro: window.__entro, nota: nota ? nota.innerText.replace(/\s+/g, ' ').trim() : '', apagado: b.disabled, error: document.getElementById('acc-emp-error').textContent};
}, nombre, pin, CODE);
const seg = nota => { const m = /(\d+):(\d\d)/.exec(nota || ''); return m ? m[1] * 60 + +m[2] : 0; };
await page.goto(URL_APP, {waitUntil:'domcontentloaded'}); await w(800);
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0, 10)); });
await cargar();

await caso('Los 4 primeros fallos no esperan; el 3.º y el 4.º avisan de cuántos quedan, y el error dice qué hacer si se ha olvidado', async () => {
  let r = await entrada('Ana', '0001'); assert.equal(r.nota, ''); assert.match(r.error, /Restablecer PIN a 1234/);
  r = await entrada('Ana', '0002'); assert.equal(r.nota, '');
  r = await entrada('Ana', '0003'); assert.match(r.nota, /quedan 2 intentos/);
  r = await entrada('ANA ', '0004'); assert.match(r.nota, /queda 1 intento/, 'la misma persona escrita de otra forma cuenta igual'); assert.equal(r.apagado, false);
});
await caso('El 5.º fallo seguido: 30 s con cuenta atrás a la vista y el botón apagado; ni el PIN bueno entra mientras tanto', async () => {
  let r = await entrada('Ana', '0005'); assert.ok(seg(r.nota) > 27 && seg(r.nota) <= 30, r.nota); assert.equal(r.apagado, true);
  const n1 = seg(r.nota); await w(2300);
  r = await entrada('Ana', '1111'); assert.equal(r.entro, null); assert.ok(seg(r.nota) < n1, 'la cuenta atrás no baja: ' + r.nota);
});
await caso('Otra persona entra en el mismo aparato sin esperar', async () => {
  const antes = await entrada('Luis', null); assert.equal(antes.apagado, false); assert.equal(antes.nota, '');
  const r = await entrada('Luis', '2222'); assert.equal(r.entro, 2);
  await page.evaluate(() => { clearAccessSession(); setAccessScreenMode('employee'); });
});
await caso('Recargar no lo quita: al volver a poner el nombre sale la cuenta atrás donde iba', async () => {
  await cargar(); const r = await entrada('Ana', null);
  assert.ok(seg(r.nota) > 5 && seg(r.nota) <= 27, r.nota); assert.equal(r.apagado, true);
});
await caso('Al acabar la espera el botón vuelve solo, y el PIN bueno entra y pone el contador a cero', async () => {
  await pasa(31000); await w(1300);
  assert.equal(await page.evaluate(() => document.getElementById('acc-emp-btn').disabled), false, 'el botón sigue apagado');
  const r = await entrada('Ana', '1111'); assert.equal(r.entro, 1);
  assert.deepEqual(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('gastrogoan_pin_freno')))), []);
});
await caso('Si siguen fallando la espera se dobla, con tope de 5 minutos', async () => {
  await limpio(); await page.evaluate(() => setAccessScreenMode('employee'));
  const v = []; for(let i = 0; i < 11; i++){ const r = await entrada('Ana', '0' + (100 + i)); if(i >= 4){ v.push(seg(r.nota)); await pasa(301000); } }
  assert.deepEqual(v.map(x => Math.round(x / 10) * 10), [30, 60, 120, 240, 300, 300, 300], v.join(','));
});
await caso('Atrasar la hora del aparato no alarga la espera, ni con la app abierta ni recargando', async () => {
  await limpio(); await page.evaluate(() => setAccessScreenMode('employee'));
  for(let i = 0; i < 5; i++) await entrada('Ana', '0' + (100 + i));
  await page.evaluate(() => { window.__hora -= 86400000; });
  let r = await entrada('Ana', null); assert.ok(seg(r.nota) <= 30, 'más de lo que quedaba: ' + r.nota);
  await pasa(12000); r = await entrada('Ana', null); assert.ok(seg(r.nota) <= 18 && seg(r.nota) > 0, 'con el reloj atrasado no baja: ' + r.nota);
  await page.evaluate(() => sessionStorage.setItem('t_hora', String(-3 * 86400000)));
  await cargar(); r = await entrada('Ana', null); assert.ok(seg(r.nota) <= 18, 'tras recargar: ' + r.nota);
  await pasa(19000); r = await entrada('Ana', '1111'); assert.equal(r.entro, 1);
  await page.evaluate(() => { sessionStorage.removeItem('t_hora'); window.__hora = 0; });
});
await caso('Doble Enter con un PIN malo cuenta UN fallo, y un campo vacío ninguno', async () => {
  await limpio(); await page.evaluate(() => setAccessScreenMode('employee')); await entrada('Ana', null);
  const n = await page.evaluate(async () => { const e = document.getElementById('acc-emp-pin'); e.value = '0001'; await Promise.all([confirmEmployeeAccess(), confirmEmployeeAccess()]); e.value = ''; await confirmEmployeeAccess(); return Object.values(JSON.parse(localStorage.getItem('gastrogoan_pin_freno'))).map(x => x.n); });
  assert.deepEqual(n, [1]);
});
await caso('Propietario: 5 fallos → espera (contando lo que dice la nube); «sin internet» no cuenta como fallo; y no frena a los empleados', async () => {
  await limpio();
  const probar = (pin, nube) => page.evaluate(async (u, p, nube) => {
    window.__entro = null; window.verifyOwnerAccountOnPlatform = async () => nube; if(accessScreenMode !== 'owner') setAccessScreenMode('owner');
    document.getElementById('acc-owner-user').value = u; document.getElementById('acc-owner-pin').value = p; await confirmOwnerAccess();
    return {entro: window.__entro, nota: (document.getElementById('acc-owner-pin-freno') || {}).innerText || '', error: document.getElementById('acc-owner-error').textContent, apagado: document.getElementById('acc-owner-btn').disabled};
  }, USER, pin, nube);
  for(let i = 0; i < 8; i++) await probar('mal' + i, null);
  let r = await probar('mal9', null); assert.equal(r.nota, '', 'sin internet frenó: ' + r.nota); assert.equal(r.apagado, false);
  for(let i = 0; i < 5; i++) r = await probar('mal' + i, false);
  assert.ok(seg(r.nota) > 25, r.nota); assert.equal(r.apagado, true);
  r = await probar('clave12', false); assert.equal(r.entro, null, 'entró durante la espera');
  const alPintar = await page.evaluate(() => { setAccessScreenMode('choice'); setAccessScreenMode('owner'); return {nota: document.getElementById('acc-owner-pin-freno').innerText, apagado: document.getElementById('acc-owner-btn').disabled}; });
  assert.ok(seg(alPintar.nota) > 0 && alPintar.apagado, 'al volver a la pantalla no se ve la espera: ' + JSON.stringify(alPintar));
  assert.equal((await entrada('Luis', '2222')).entro, 2, 'el freno del dueño frena a un empleado');
  await page.evaluate(() => clearAccessSession()); await pasa(31000);
  r = await probar('clave12', false); assert.equal(r.entro, 'dueño');
});

// ── Todos los demás campos, uno a uno, por su ventana de verdad.
const campo = (abrir, confirmar, input, sesion) => page.evaluate(async (abrir, confirmar, input, sesion) => {
  const run = s => (0, eval)(s), out = {};
  localStorage.removeItem('gastrogoan_pin_freno'); Object.keys(pinFrenoAnclas).forEach(k => delete pinFrenoAnclas[k]); closeModal(); clearAccessSession(); areaUnlocked = {cocina: false, sala: false};
  document.body.classList.toggle('owner-session', sesion === 'owner');
  if(sesion) localStorage.setItem(ACCESS_SESSION_LS, JSON.stringify({type: sesion === 'owner' ? 'owner' : 'employee', employeeId: sesion === 'owner' ? undefined : sesion, area: 'cocina', ts: Date.now()}));
  window.__hecho = false; run(abrir); await new Promise(r => setTimeout(r, 120));
  const pon = v => { const e = document.getElementById(input); if(!e) throw new Error('no se abre ' + input); e.value = v; };
  for(let i = 0; i < 5; i++){ pon(input === 'owner-cur-pass' || input === 'vinc-pin' ? 'malo' + i : '000' + i); await run(confirmar); }
  const nota = () => (document.getElementById(input + '-freno') || {innerText: ''}).innerText.replace(/\s+/g, ' ').trim();
  out.nota = nota();
  // Cerrar y volver a abrir la ventana no lo salta.
  closeModal(); run(abrir); await new Promise(r => setTimeout(r, 120)); out.reabrir = nota(); out.apagado = [...document.querySelectorAll('.modal-footer .btn')].some(b => b.disabled);
  return out;
}, abrir, confirmar, input, sesion);
const campos = [
  ['Fichar en Personal', "requestEmployeePersonalPin(1)", "confirmEmployeePersonalPin()", 'personal-pin-input', null],
  ['Distribución del trabajo', "openDistEmployee(1)", "confirmDistEmployeePin()", 'dist-pin-input', null],
  ['Acciones delicadas, empleado', "requestBusinessPinAction('x','y',()=>{window.__hecho=true})", "confirmBusinessPinAction()", 'biz-pin-action-input', 1],
  ['Acciones delicadas, sin sesión', "requestBusinessPinAction('x','y',()=>{window.__hecho=true})", "confirmBusinessPinAction()", 'biz-pin-action-input', null],
  ['Corregir un fichaje', "requestFichajeEditPin(77)", "confirmFichajeEditPin()", 'fichaje-edit-pin-input', 'owner'],
  ['Puerta de un área', "requestFichaGate('comandascocina')", "confirmAreaGatePin()", 'area-gate-pin-input', null],
  ['Cambiar mi contraseña', "promptChangeOwnerPassword()", "confirmChangeOwnerPassword()", 'owner-cur-pass', 'owner'],
  ['Vincular el email', "window.ownerEmailComprobar=async()=>'sin';ggVincularEmail()", "(document.getElementById('vinc-email').value='a@b.es',ggVincularEmailEnviar())", 'vinc-pin', 'owner'],
];
for(const [n, a, c, i, s] of campos) await caso('Mismo freno en «' + n + '», también al cerrar y volver a abrir la ventana', async () => {
  const r = await campo(a, c, i, s); assert.ok(seg(r.nota) > 25 && seg(r.nota) <= 30, 'nota: ' + r.nota); assert.ok(seg(r.reabrir) > 20, 'al reabrir: ' + r.reabrir); assert.equal(r.apagado, true, 'el botón sigue vivo');
});
await caso('Los fallos cuentan por persona en todas partes: los de Ana al fichar también frenan su entrada', async () => {
  await campo(...campos[0].slice(1)); const r = await page.evaluate(() => { closeModal(); setAccessScreenMode('employee'); }).then(() => entrada('Ana', '1111')); assert.equal(r.entro, null); assert.ok(seg(r.nota) > 0);
});
await caso('Acertar el PIN propio de vez en cuando no deja probar sin límite el del negocio (y el propio sigue valiendo)', async () => {
  const r = await page.evaluate(async () => {
    localStorage.removeItem('gastrogoan_pin_freno'); closeModal(); localStorage.setItem(ACCESS_SESSION_LS, JSON.stringify({type: 'employee', employeeId: 1, area: 'cocina', ts: Date.now()}));
    let hechas = 0; const probar = async p => { requestBusinessPinAction('x', 'y', () => { hechas++; }); document.getElementById('biz-pin-action-input').value = p; await confirmBusinessPinAction(); };
    for(let v = 0; v < 2; v++){ for(let i = 0; i < 3; i++) await probar('00' + v + i); await probar('1111'); }
    const h1 = hechas; await probar('9090'); const h2 = hechas; await probar('1111'); return {h1, h2, h3: hechas, nota: (document.getElementById('biz-pin-action-input-freno') || {}).innerText || ''};
  });
  assert.equal(r.h1, 2, 'su propio PIN'); assert.equal(r.h2, 2, 'el PIN del negocio entró estando en espera'); assert.equal(r.h3, 3, 'su PIN dejó de valer');
});
await caso('El servicio no para: con Ana en espera, su sesión abierta sigue y cobra una mesa', async () => {
  const r = await page.evaluate(async () => {
    localStorage.removeItem('gastrogoan_pin_freno'); closeModal(); localStorage.setItem(ACCESS_SESSION_LS, JSON.stringify({type: 'employee', employeeId: 1, area: 'sala', ts: Date.now()}));
    for(let i = 0; i < 6; i++) pinFrenoFallo(pinFrenoIdEmpleado('Ana'));
    DB.tpvOrders = [{id: 777009, tableId: 1, tipo: 'mesa', status: 'abierta', pax: 1, items: [{id: 1, name: 'Café', qty: 1, price: 2, estado: 'servido', tanda: 1}], tandas: [{n: 1}]}];
    document.body.insertAdjacentHTML('beforeend', '<div id="cobro-falso"><select id="payment-method"><option value="Tarjeta" selected>Tarjeta</option></select><input id="payment-cash" value="2"></div>');
    const n = DB.sales.length; try{ finalizeCharge(777009); }catch(e){ return {error: e.message}; } document.getElementById('cobro-falso').remove();
    await new Promise(r => setTimeout(r, 300)); return {ventas: DB.sales.length - n, sesion: getAccessSession() && getAccessSession().employeeId, espera: pinFrenoEspera(pinFrenoIdEmpleado('Ana'))};
  });
  assert.equal(r.ventas, 1, JSON.stringify(r)); assert.equal(r.sesion, 1); assert.ok(r.espera > 0);
});
await caso('Cuando el propietario restablece el PIN de Ana, en ese aparato no tiene que esperar', async () => {
  const r = await page.evaluate(async () => {
    localStorage.setItem(ACCESS_SESSION_LS, JSON.stringify({type: 'owner', ts: Date.now()})); document.body.classList.add('owner-session'); window.confirmModal = async () => true;
    const antes = pinFrenoEspera(pinFrenoIdEmpleado('Ana')); await resetEmployeePin(1); return {antes, despues: pinFrenoEspera(pinFrenoIdEmpleado('Ana'))};
  });
  assert.ok(r.antes > 0); assert.equal(r.despues, 0);
  await page.evaluate(() => { closeModal(); clearAccessSession(); document.body.classList.remove('owner-session'); setAccessScreenMode('employee'); }); assert.equal((await entrada('Ana', '1234')).entro, 1, 'no entra con 1234');
});
await caso('Datos del freno estropeados a mano: ni rompen la entrada ni dejan a nadie fuera para siempre', async () => {
  const r = await page.evaluate(() => { const id = pinFrenoIdEmpleado('Luis'), v = [];
    for(const x of ['basura', '[]', 'null', JSON.stringify({[id]: 7}), JSON.stringify({[id]: {n: 9, resta: 9e15, visto: 9e15}}), JSON.stringify({[id]: {n: 'x', resta: 'y'}})]){ localStorage.setItem('gastrogoan_pin_freno', x); v.push(pinFrenoEspera(id)); pinFrenoFallo(id); } localStorage.removeItem('gastrogoan_pin_freno'); return v; });
  assert.ok(r.every(x => x >= 0 && x <= 300000), JSON.stringify(r));
});
await caso('La nota cabe en 320 px, en los tres idiomas, sin partir la cuenta atrás', async () => {
  await page.setViewport({width: 320, height: 640, isMobile: true, hasTouch: true}); const v = [];
  for(const l of ['es', 'ca', 'en']){ const r = await page.evaluate(async l => {
    localStorage.setItem(LANG_LS, l); clearAccessSession(); closeModal(); for(let i = 0; i < 6; i++) pinFrenoFallo(pinFrenoIdEmpleado('Ana')); requestEmployeePersonalPin(1); await new Promise(r => setTimeout(r, 150));
    const n = document.getElementById('personal-pin-input-freno'), b = n.querySelector('b'), q = n.getBoundingClientRect(); const o = {t: n.innerText.replace(/\s+/g, ' '), fuera: q.right > innerWidth || n.scrollWidth > n.clientWidth + 1, partida: b.getClientRects().length > 1}; localStorage.removeItem('gastrogoan_pin_freno'); closeModal(); return o; }, l);
    assert.ok(!r.fuera && !r.partida, l + ': ' + JSON.stringify(r)); v.push(r.t); }
  assert.equal(new Set(v.map(x => x.replace(/\d/g, ''))).size, 3, 'sin traducir: ' + v.join(' / ')); await page.evaluate(() => localStorage.setItem(LANG_LS, 'es'));
});
await caso('Ningún campo de PIN nuevo se queda fuera: todos los que piden un PIN existente pasan por pinProbar()', () => {
  const js = fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => fs.readFileSync('js/' + f, 'utf8')).join('\n');
  const ids = [...new Set([...js.matchAll(/<input type="password"[^>]*?id="([^"$]+)"/g)].map(m => m[1]))];
  const crear = ['mn-pin-new', 'mn-pin-new2', 'new-pin-1', 'new-pin-2', 'owner-new-pass-1', 'owner-new-pass-2', 'idr-clave', 'iag-clave'];   // crean un PIN o no son un PIN
  const conFreno = [...js.matchAll(/campo: '([^']+)'/g)].map(m => m[1]).concat([...js.matchAll(/pinCampoCuentaAbierta\('([^']+)'/g)].map(m => m[1]));
  const sin = ids.filter(i => !crear.includes(i) && !conFreno.includes(i)); assert.deepEqual(sin, [], 'sin freno: ' + sin.join(', ')); assert.ok(ids.length >= 9, 'encontrados: ' + ids.length);
});
await caso('Sin errores de página', () => assert.deepEqual(errs, []));
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ freno a los intentos de PIN');
await browser.close(); process.exitCode = fallos ? 1 : 0;
