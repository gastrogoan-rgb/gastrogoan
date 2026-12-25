// RECUPERAR EL ACCESO SIN CÓDIGO MAESTRO, CONTRA FIREBASE DE VERDAD (25/12, el dueño: «GGGG quítalo; recuperar solo por email y empleados restableciendo el PIN»).
// Sustituye a gggg-reset.mjs. Comprueba que:
//  A) GGGG es un PIN incorrecto más, también en un aparato que conoce la cuenta, y no toca nada en la nube.
//  B) Cambiar el PIN desde la app NO deja huérfano el email: recuperar por email sigue funcionando después (con la regla propuesta) o se dice con todas
//     las letras qué hacer (con las reglas de hoy), y la app sabe que hay que volver a confirmar el email.
//  C) El rescate de quien NO tiene email: «Nuevo PIN» del generador, incluso si el cliente ya había cambiado el suyo, entra en un aparato nuevo CON sus negocios.
//  D) Al entrar con ese PIN nuevo en un aparato que conocía el anterior, el PIN viejo deja de valer.
//  E) El generador no manda un enlace con una clave que ya no existe.
// Se ejecuta desde run.sh: SOLO=recuperacion-acceso.mjs bash test/emulador/run.sh   (y con REGLAS_PLATAFORMA=$PWD/reglas/propuesta-plataforma-email.json)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const NS_PLAT = 'demo-plataforma', AUTH = 'http://127.0.0.1:9099', PROYECTO = 'demo-gastrogoan';
const BASE = 'http://app.test:8951';
// Se mira el contenido, no el nombre del archivo (25/12): el conjunto (`propuesta-plataforma-completa.json`) también lleva la regla del email y se tomaba por «las de hoy».
const CON_REGLA = !!process.env.REGLAS_PLATAFORMA && /ownerByUid/.test(readFileSync(process.env.REGLAS_PLATAFORMA, 'utf8')) && /movedFrom/.test(JSON.stringify(JSON.parse(readFileSync(process.env.REGLAS_PLATAFORMA, 'utf8')).rules.gastrogoan.ownerByUid));
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox', '--host-resolver-rules=MAP app.test 127.0.0.1'], headless:true});
let fallos = 0;
async function caso(n, fn){ try{ const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
async function hasta(fn, ms = 15000){ const t0 = Date.now(); let v; while(Date.now() - t0 < ms){ v = await fn(); if(v) return v; await w(250); } return v; }
async function rest(ruta, metodo = 'GET', cuerpo){
  const r = await fetch(`http://127.0.0.1:9000/${ruta}.json?ns=${NS_PLAT}`, {method: metodo, headers: {Authorization: 'Bearer owner', 'Content-Type': 'application/json'}, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo)});
  return r.json();
}
const errs = [];
// `lento`: un móvil que tarda en arrancar. La pantalla de entrada se pinta DESPUÉS de lo normal (1,8 s → 5,5 s) y al pintarse cierra lo que haya abierto:
// así se perdía, sin decir nada, la ventana del PIN nuevo de quien volvía del correo (25/12, salía 1 de cada 3 veces con la máquina cargada).
async function aparato(nombre, ruta = '/index.html', {lento = false} = {}){
  const ctx = await (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const page = await ctx.newPage(); await page.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true});
  await page.setCacheEnabled(false);
  page.on('pageerror', e => errs.push(nombre + ': ' + e.message));
  const bitacora = []; page.on('console', m => { if(m.type() === 'error' || m.type() === 'warning') bitacora.push(m.text().slice(0, 200)); }); page.on('framenavigated', f => { if(f === page.mainFrame()) bitacora.push('NAVEGA ' + f.url().slice(0, 160)); });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const m = req.url().match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/);
    if(m) return req.continue({url: 'http://localhost:8951/__sdk/' + m[1]});
    let host = ''; try{ host = new URL(req.url()).hostname; }catch(e){}
    if(host !== '127.0.0.1' && host !== 'localhost' && /googleapis|raw.githubusercontent|qrserver/.test(req.url())) return req.abort();
    req.continue();
  });
  if(lento) await page.evaluateOnNewDocument(() => { const o = window.setTimeout; window.setTimeout = (f, ms, ...a) => o(f, ms === 1800 ? 5500 : ms, ...a); });
  await page.evaluateOnNewDocument(() => { try{ localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10)); }catch(e){} });
  await page.goto(BASE + ruta, {waitUntil: 'domcontentloaded'});
  await page.evaluate(() => (typeof dbReadyPromise !== 'undefined') ? dbReadyPromise : null).catch(() => {});
  await w(2600);   // la pantalla de acceso se pinta sola a los 1,8 s: antes de eso pisaría lo que hace la prueba
  return {page, ctx, bitacora};
}
// Entrada de propietario por la pantalla de verdad. Las ventanas de la app se responden desde `respuestas` (lo que teclearía la persona).
async function entrar(d, user, pin){
  await d.page.evaluate(() => { ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove()); exitToAccessScreen(); setAccessScreenMode('owner'); });
  await w(300);
  await d.page.evaluate(([u, p]) => { document.getElementById('acc-owner-user').value = u; document.getElementById('acc-owner-pin').value = p; return confirmOwnerAccess(); }, [user, pin]);
  await w(1200);
  return d.page.evaluate(() => ({sesion: getAccessSession(), login: getOwnerLogin(), error: (document.getElementById('acc-owner-error') || {}).textContent || ''}));
}
async function oobDe(email){
  const r = await (await fetch(`${AUTH}/emulator/v1/projects/${PROYECTO}/oobCodes`)).json();
  return (r.oobCodes || []).filter(c => c.email === email && c.requestType === 'EMAIL_SIGNIN').map(c => c.oobCode);
}
async function abrirEnlace(d, email, extra = ''){
  const oob = (await oobDe(email)).pop(); assert.ok(oob, 'no llegó ningún enlace a ' + email);
  const k = await d.page.evaluate(() => PLATFORM_FIREBASE_CONFIG.apiKey);
  await d.page.goto(`${BASE}/index.html?acceso=email${extra}&mode=signIn&oobCode=${oob}&apiKey=${k}&lang=es`, {waitUntil: 'domcontentloaded'});
  await w(4500);
}
const texto = d => d.page.evaluate(() => [...document.querySelectorAll('#toast, .toast, #modal-root, .modal, #modal-overlay')].map(x => x.innerText || '').join(' | '));

const S = await aparato('semilla');
const key = (u, p) => S.page.evaluate(([u, p]) => ggOwnerAuthKey(u, p), [u, p]);
const tid = c => S.page.evaluate(c => ggBizTenantId(c), c);
async function cuenta(user, pin, businesses){ await rest(`gastrogoan/ownerNames/${user}`, 'PUT', {ts: 1}); const k = await key(user, pin); await rest(`gastrogoan/ownerAuth/${k}`, 'PUT', {user, createdAt: 1, ...(businesses ? {businesses} : {})}); return k; }

// ───────── A) GGGG ya no es nada ─────────
{
  const K = await cuenta('casagggg', 'clave1234');
  const A = await aparato('A');
  let r = await entrar(A, 'casagggg', 'clave1234');
  await caso('El aparato conoce la cuenta (entró con su PIN)', () => { assert.equal(r.login && r.login.authKey, K); });
  await A.page.evaluate(() => { window.__preguntas = 0; const o = window.promptText; window.promptText = async () => { window.__preguntas++; return 'nueva5678'; }; });
  r = await entrar(A, 'casagggg', 'GGGG');
  await caso('GGGG en el PIN del propietario es un PIN incorrecto más: ni pide PIN nuevo ni entra', async () => {
    assert.equal(await A.page.evaluate(() => window.__preguntas), 0, 'la app pidió un PIN nuevo');
    assert.ok(!r.sesion, 'entró');
    assert.ok(r.error.length > 5, 'no dice nada');
    assert.ok(await rest(`gastrogoan/ownerAuth/${K}`), 'la cuenta se movió o se borró');
  });
  await A.ctx.close();
}

// ───────── B) Email vinculado + cambio de PIN desde la app + recuperar ─────────
{
  const EMAIL = 'mudada@test.com', U = 'casamudada';
  const code = 'MUDADA22', t = await tid(code);
  const K1 = await cuenta(U, 'primera11', {[t]: {code, name: 'Casa Mudada'}});
  const A = await aparato('B1');
  await entrar(A, U, 'primera11');
  await A.page.evaluate((em, k) => ggEnviarEnlaceEmail(em, {accion: 'vincular', authKey: k}), EMAIL, K1);
  // El enlace se abre en OTRO aparato (el móvil del correo): es lo normal, y es lo que dejaba el aparato del restaurante sin permiso para mover el puntero.
  const M = await aparato('movil');
  await abrirEnlace(M, EMAIL, '&vincular=' + K1 + '&email=' + encodeURIComponent(EMAIL));
  const uid = await rest(`gastrogoan/ownerLinked/${K1}`);
  await caso('El email queda vinculado a la cuenta', () => assert.ok(typeof uid === 'string' && uid.length > 10, JSON.stringify(uid)));
  const cambio = await A.page.evaluate(() => changeOwnerAccessPin('segunda22'));
  await w(2500);
  const K2 = await key(U, 'segunda22');
  await caso('El PIN se cambia desde la app (la cuenta se muda)', async () => { assert.equal(cambio.ok, true, JSON.stringify(cambio)); assert.ok(await rest(`gastrogoan/ownerAuth/${K2}`)); assert.equal(await rest(`gastrogoan/ownerAuth/${K1}`), null); });
  const punt = await rest(`gastrogoan/ownerByUid/${uid}`);
  const estado = await A.page.evaluate(() => typeof ownerEmailEstado === 'function' ? ownerEmailEstado() : null);
  if(CON_REGLA){
    await caso('Con la regla propuesta, el email pasa solo a la cuenta mudada', () => { assert.equal(punt, K2, 'ownerByUid = ' + punt); assert.equal(estado, 'vinculado', 'estado = ' + estado); });
  }else{
    await caso('Con las reglas de hoy, la app SABE que hay que volver a confirmar el email (y lo avisa)', () => assert.equal(estado, 'reconfirmar', 'estado = ' + estado));
  }
  const R = await aparato('B2', '/index.html', {lento: true});
  await R.page.evaluate((em, u) => ggEnviarEnlaceEmail(em, {accion: 'recuperar', user: u}), EMAIL, U);
  await w(1500);
  // Como si el correo se abriera en otro navegador: la app no sabe a qué email se mandó y lo pregunta.
  await R.page.evaluate(() => localStorage.removeItem('gastrogoan_email_pendiente'));
  await abrirEnlace(R, EMAIL);
  await w(4000);   // la persona lee antes de teclear: la ventana tiene que seguir ahí
  await caso('Un móvil lento no pierde la ventana del enlace, y tardar en contestar (la conexión se suelta a los 30 s) no la deja en blanco', async () => {
    assert.ok(await R.page.$('#generic-text-prompt'), 'no pregunta el email. Consola: ' + R.bitacora.slice(-12).join(' ‖ '));
    await R.page.evaluate(em => { soltarPlataforma(); document.getElementById('generic-text-prompt').value = em; confirmTextPrompt(); }, EMAIL);
    await w(2500);
    assert.ok((await texto(R)).trim().length > 40, 'pantalla en blanco después de decir el email');
  });
  if(CON_REGLA){
    await caso('…y recuperar por email desde un aparato nuevo funciona después de cambiar el PIN', async () => {
      await R.page.waitForSelector('#generic-text-prompt', {timeout: 15000}).catch(async () => assert.fail('no pide el PIN nuevo. En pantalla: ' + (await texto(R)).slice(0, 300) + ' · consola: ' + R.bitacora.slice(-12).join(' ‖ ')));
      await R.page.evaluate(() => { document.getElementById('generic-text-prompt').value = 'tercera33'; confirmTextPrompt(); });
      const K3 = await key(U, 'tercera33');
      const n = await hasta(() => rest(`gastrogoan/ownerAuth/${K3}`));
      assert.ok(n && n.user === U, 'no se mudó'); assert.ok(n.businesses && n.businesses[t], 'perdió los negocios');
      assert.equal(await hasta(async () => (await rest(`gastrogoan/ownerByUid/${uid}`)) === K3), true, 'el puntero no siguió a la cuenta');
    });
  }else{
    await caso('…y si se intenta recuperar con el puntero viejo, se dice por qué y qué hacer (no «pide un enlace nuevo», que daría lo mismo)', async () => {
      let tx = ''; await hasta(async () => /PIN nuevo/i.test(tx = await texto(R)));
      assert.ok(/GastroGoan/.test(tx) && /PIN nuevo/i.test(tx), 'texto: ' + tx.replace(/\s+/g, ' ').slice(0, 400));
    });
  }
  for(const d of [A, M, R]) await d.ctx.close();
}

// ───────── C, D, E) Dueño SIN email que ya había cambiado su PIN: rescate desde el generador ─────────
{
  const U = 'sinemail', code = 'SINMAIL2', t = await tid(code), t2 = await tid('SINMAIL3');
  const K1 = await cuenta(U, 'compra123', {[t]: {code, name: 'Bar Sin Email'}});
  const A = await aparato('C1');
  await entrar(A, U, 'compra123');
  await A.page.evaluate(() => changeOwnerAccessPin('mipropio9')); await w(2000);
  const K2 = await key(U, 'mipropio9');
  await rest('gastrogoan/adminSalesLog', 'PUT', {
    c1: {id: 'c1', date: '2026-10-01', name: 'Bar Sin Email', kind: 'cuenta', value: U, owner: U, authKey: K1, pinPista: '···23', email: 'sinemail@test.com', phone: ''},
    n1: {id: 'n1', date: '2026-10-01', name: 'Bar Sin Email', kind: 'negocio', value: code, owner: U},
    n2: {id: 'n2', date: '2026-10-02', name: 'Local anulado', kind: 'negocio', value: 'SINMAIL3', owner: U, anulada: '2026-11-01'},
  });
  // Sesión de administrador en el emulador.
  await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email: 'gastrogoan@gmail.com', password: 'secreta123', returnSecureToken: true})});
  const G = await aparato('generador', '/generador-licencias.html');
  await G.page.evaluate(async () => { window.alert = m => { (window.__alertas = window.__alertas || []).push(String(m)); }; window.confirm = () => true; document.getElementById('login-email').value = 'gastrogoan@gmail.com'; document.getElementById('login-pass').value = 'secreta123'; await doLogin(); });
  await w(2500);
  await caso('El generador entra con su sesión y ve la cuenta', async () => { const n = await G.page.evaluate(() => sales.length); assert.ok(n >= 3, 'ventas: ' + n); });
  await G.page.evaluate(u => altaReenviarEnlace(u), U); await w(2000);
  await caso('«Reenviar enlace» con una clave que ya no existe NO manda un enlace muerto: lo dice y propone «Nuevo PIN»', async () => {
    const a = await G.page.evaluate(() => (window.__alertas || []).join(' | '));
    assert.equal((await oobDe('sinemail@test.com')).length, 0, 'mandó un enlace que no sirve');
    assert.ok(/Nuevo PIN/i.test(a), 'aviso: ' + a);
  });
  await G.page.evaluate(u => hacerResetPin(u), U); await w(4000);
  const PIN3 = await G.page.evaluate(u => pinsRecientes[u], U), K3 = await key(U, PIN3);
  await caso('«Nuevo PIN» crea la cuenta CON los negocios del cliente (y sin los anulados)', async () => {
    const n = await rest(`gastrogoan/ownerAuth/${K3}`);
    assert.ok(n && n.user === U, 'no se creó'); assert.ok(n.businesses && n.businesses[t] && n.businesses[t].code === code, 'sin negocios: ' + JSON.stringify(n));
    assert.ok(!n.businesses[t2], 'coló el local anulado');
  });
  const N = await aparato('C2');
  let r = await entrar(N, U, PIN3);
  await caso('El dueño sin email entra en un aparato NUEVO con el PIN que le da GastroGoan y ve su negocio', async () => {
    assert.equal(r.login && r.login.authKey, K3, JSON.stringify(r));
    // Lo primero que ve es «Elige tu propio PIN» (el que le han dado es de GastroGoan). «Ahora no» y al selector.
    await N.page.evaluate(() => [...document.querySelectorAll('#modal-box .btn')].find(b => b.textContent.trim() === t('common.later'))?.click());
    const s = await hasta(() => N.page.evaluate(c => getBusinessSlots().some(x => x.code === c), code));
    assert.equal(s, true, 'no aparece el negocio');
  });
  await caso('Hasta que no entra en su aparato de siempre, el PIN olvidado sigue existiendo (límite conocido)', async () => { assert.ok(await rest(`gastrogoan/ownerAuth/${K2}`)); });
  r = await entrar(A, U, PIN3);
  await caso('Al entrar con el PIN nuevo en el aparato de siempre, el PIN anterior deja de valer en todas partes', async () => {
    assert.equal(r.login && r.login.authKey, K3, JSON.stringify(r));
    assert.equal(await hasta(async () => (await rest(`gastrogoan/ownerAuth/${K2}`)) === null), true, 'el PIN viejo sigue valiendo');
    assert.ok((await rest(`gastrogoan/ownerAuth/${K3}`)).businesses[t], 'perdió el negocio');
  });
  for(const d of [A, N, G]) await d.ctx.close();
}

await caso('Sin errores de JavaScript', () => assert.deepEqual(errs, []));
await browser.close();
console.log(fallos ? `❌ ${fallos} fallaron` : '✅ sin GGGG, ningún dueño se queda sin salida: email, y PIN nuevo de GastroGoan con sus negocios');
process.exit(fallos ? 1 : 0);
