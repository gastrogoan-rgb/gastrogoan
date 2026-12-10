/* C1 sin correo, la APP contra Firebase de verdad (emulador oficial) con las reglas del repositorio.
 * Se prueba el código real de la app (ggReclamarPropiedad, ggAsegurarCifradoAparte, syncPublicMirror), no una nube falsa:
 *   MODO=nuevas   → reglas de reglas/reglas-de-cada-negocio.json (con owners, ownerKeys y cifrado): sin la capacidad un atacante NO escribe `cifrado`;
 *                    el dueño sí; un segundo aparato suyo (mismo usuario+PIN) también; el negocio sin candado sigue abierto; `info` (carta, aforo) sigue abierta.
 *   MODO=antiguas → las mismas reglas SIN esos tres nodos: la app no se rompe, sigue publicando, y deja el estado «reglas-antiguas» y el aviso discreto.
 * Se ejecuta con: bash test/emulador/run-identidad-negocio.sh (levanta emulador y servidor en puertos propios). ✅ = la defensa funciona. */
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const MODO = process.env.MODO || 'nuevas';
const DBP = process.env.IDN_DB || '9540', AUTHP = process.env.IDN_AUTH || '9549', WEBP = process.env.IDN_WEB || '9141';
const NS = 'demo-gastrogoan', CODE = 'IDNEG' + Date.now().toString(36).slice(-4).toUpperCase();
// localhost y no un dominio inventado: WebCrypto (la capacidad es un SHA-256) solo existe en contexto seguro, y localhost lo es.
const BASE = `http://localhost:${WEBP}`, DBURL = `http://127.0.0.1:${DBP}/?ns=${NS}`;
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ [' + MODO + '] ' + n); } catch(e){ fallos++; console.log('❌ [' + MODO + '] ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const espera = ms => new Promise(r => setTimeout(r, ms));
async function anonimo(){
  const r = await fetch(`http://127.0.0.1:${AUTHP}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=fake`, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify({returnSecureToken: true})});
  const j = await r.json(); return {tok: j.idToken, uid: j.localId};
}
const url = (ruta, tok) => `http://127.0.0.1:${DBP}/${ruta}.json?ns=${NS}${tok ? '&auth=' + encodeURIComponent(tok) : ''}`;
const put = (ruta, s, v) => fetch(url(ruta, s.tok), {method: 'PUT', body: JSON.stringify(v)}).then(r => r.status);
const adm = (ruta, v) => fetch(`http://127.0.0.1:${DBP}/${ruta}.json?ns=${NS}`, {method: v === null ? 'DELETE' : 'PUT', headers: {Authorization: 'Bearer owner'}, body: v === null ? undefined : JSON.stringify(v)});
const admGet = async ruta => (await fetch(`http://127.0.0.1:${DBP}/${ruta}.json?ns=${NS}`, {headers: {Authorization: 'Bearer owner'}})).json();

const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox', '--host-resolver-rules=MAP app.test 127.0.0.1'], headless: true});
// Cada «aparato» es un contexto aparte (no comparten localStorage ni sesión anónima).
async function aparato(authKey, user){
  const ctx = await (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const p = await ctx.newPage(); await p.setCacheEnabled(false);
  await p.setRequestInterception(true);
  p.on('request', req => {
    const m = req.url().match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/);
    if(m) return req.continue({url: `http://localhost:${WEBP}/__sdk/` + m[1]});
    let h = ''; try{ h = new URL(req.url()).hostname; }catch(e){}
    if(h !== '127.0.0.1' && h !== 'localhost' && h !== 'app.test' && /googleapis|raw.githubusercontent|qrserver/.test(req.url())) return req.abort();
    req.continue();
  });
  await p.goto(BASE + '/index.html', {waitUntil: 'domcontentloaded'});
  await p.evaluate(async ([code, dburl, authKey, user]) => {
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user, authKey, pinHash: 'h'}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    Object.assign(DB.business, {name: 'Casa Identidad', netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
    DB.business.ownFirebase = {apiKey: 'fake-api-key', databaseURL: dburl};
    await saveDB();
  }, [CODE, DBURL, authKey, user]);
  await p.reload({waitUntil: 'domcontentloaded'}); await espera(2000);
  await p.evaluate(() => { ['netlify-gate','license-gate','firebase-gate','extconn-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove()); try{ hideAccessSelectScreen(); }catch(e){} });
  await p.waitForFunction(() => typeof firebase !== 'undefined' && firebase.apps && firebase.apps.some(x => x.name === '[DEFAULT]'), {timeout: 60000});
  await p.waitForFunction(() => firebase.app().auth().currentUser, {timeout: 30000});
  await p.evaluate(() => comprobarEspejoEnNubePropia());
  return p;
}
const reclamar = p => p.evaluate(async () => { reclamacionUltimoIntento = 0; await ggReclamarPropiedad(); return {estado: ggPropiedadEstado(), uid: firebase.app().auth().currentUser.uid, pid: getPublicId(), S: await ggCapacidadDueno()}; });
const cifrar = p => p.evaluate(async () => {
  DB.business.reqPub = {kty: 'RSA', n: 'n-' + Math.random().toString(36).slice(2), e: 'AQAB'}; espejoCifradoEnAparte = undefined; cifradoUltimoRepaso = 0;
  await ggAsegurarCifradoAparte(firebase.app(), getPublicId()); return {aparte: espejoCifradoEnAparte, n: DB.business.reqPub.n};
});
const ATACANTE_CIFRADO = {reqPub: {kty: 'RSA', n: 'atacante', e: 'AQAB'}, reqPubV: 2};

await adm('gastrogoan', null);
const A = await aparato('authkey-secreto-del-dueno', 'casapaco');
const atac = await anonimo();
const pid = await A.evaluate(() => getPublicId());
console.log(`══ IDENTIDAD DEL NEGOCIO (${MODO}) · publicId ${pid} ══`);

await caso('ANTES de reclamar el negocio funciona como hoy: cualquiera escribe `info` y `cifrado` (nadie queda fuera ni peor)', async () => {
  assert.equal(await put(`gastrogoan/public/${pid}/info/business`, atac, {name: 'x'}), 200);
  if(MODO === 'nuevas'){ assert.equal(await put(`gastrogoan/public/${pid}/cifrado`, atac, ATACANTE_CIFRADO), 200); await adm(`gastrogoan/public/${pid}/cifrado`, null); }
});

if(MODO === 'nuevas'){
  let r1;
  await caso('El dueño reclama con la app real: quedan ownerKeys/{S} y owners/{uid}; la capacidad NO está en DB ni en localStorage', async () => {
    r1 = await reclamar(A);
    assert.equal(r1.estado, 'reclamado', JSON.stringify(r1));
    assert.equal(await admGet(`gastrogoan/public/${pid}/ownerKeys/${r1.S}`), true);
    assert.deepEqual(await admGet(`gastrogoan/public/${pid}/owners/${r1.uid}`), {k: r1.S});
    const fuga = await A.evaluate(async () => { const S = await ggCapacidadDueno(); return JSON.stringify(DB).includes(S) || JSON.stringify(Object.assign({}, localStorage)).includes(S); });
    assert.equal(fuga, false);
  });
  await caso('DESPUÉS: un atacante con solo el publicId no puede reescribir ni borrar la clave de cifrado de las solicitudes', async () => {
    assert.equal(await put(`gastrogoan/public/${pid}/cifrado`, atac, ATACANTE_CIFRADO), 401);
    assert.equal(await put(`gastrogoan/public/${pid}/cifrado/reqPub`, atac, null), 401);
  });
  await caso('El atacante tampoco puede darse de alta (capacidad inventada) ni crear otra capacidad', async () => {
    assert.equal(await put(`gastrogoan/public/${pid}/owners/${atac.uid}`, atac, {k: 'q'.repeat(64)}), 401);
    assert.equal(await put(`gastrogoan/public/${pid}/ownerKeys/${'w'.repeat(64)}`, atac, true), 401);
  });
  await caso('El dueño sigue escribiendo su clave de cifrado desde la app (ggAsegurarCifradoAparte) y queda en `cifrado`, no en `info`', async () => {
    const c = await cifrar(A);
    assert.equal(c.aparte, true);
    assert.equal((await admGet(`gastrogoan/public/${pid}/cifrado/reqPub/n`)), c.n);
  });
  await caso('`info` (carta, aforo, horarios) sigue abierta: una tablet cualquiera con sesión puede publicarla', async () => {
    assert.equal(await put(`gastrogoan/public/${pid}/info/business`, atac, {name: 'Casa Identidad (tablet)'}), 200);
  });
  await caso('(d) Un SEGUNDO aparato del mismo dueño (mismo usuario+PIN) reclama con el candado ya puesto y escribe `cifrado`', async () => {
    const B = await aparato('authkey-secreto-del-dueno', 'casapaco');
    const r2 = await reclamar(B);
    assert.equal(r2.estado, 'reclamado', JSON.stringify(r2)); assert.equal(r2.S, r1.S); assert.notEqual(r2.uid, r1.uid);
    const c = await cifrar(B); assert.equal(c.aparte, true);
    assert.equal(await admGet(`gastrogoan/public/${pid}/cifrado/reqPub/n`), c.n);
  });
  await caso('Otra cuenta (otro authKey, p. ej. un empleado que se hace pasar por dueño) no entra: el negocio sigue funcionando y queda el aviso discreto', async () => {
    const X = await aparato('authkey-OTRO-dueno', 'otro');
    const rx = await reclamar(X);
    assert.equal(rx.estado, 'reglas-antiguas', JSON.stringify(rx));
    assert.equal(await admGet(`gastrogoan/public/${pid}/owners/${rx.uid}`), null);
    assert.equal(await put(`gastrogoan/public/${pid}/cifrado`, {tok: await X.evaluate(() => firebase.app().auth().currentUser.getIdToken())}, ATACANTE_CIFRADO), 401);
    assert.equal(await X.evaluate(() => avisoPropiedadReglas().length), 1);
  });
  await caso('Otro negocio sin reclamar no se ve afectado', async () => {
    assert.equal(await put(`gastrogoan/public/otro${pid}/cifrado`, atac, ATACANTE_CIFRADO), 200);
  });
} else {
  await caso('Con reglas ANTIGUAS la app no se rompe: reclamar no lanza, queda «reglas-antiguas», aviso discreto y el espejo sigue publicando', async () => {
    const r = await reclamar(A);
    assert.equal(r.estado, 'reglas-antiguas', JSON.stringify(r));
    assert.equal(await A.evaluate(() => avisoPropiedadReglas().length), 1);
    assert.equal(await A.evaluate(() => avisosDeLaApp().some(x => x.id === 'propiedadReglas')), true);
    assert.equal(await admGet(`gastrogoan/public/${pid}/owners`), null);
    await A.evaluate(() => { DB.business.name = 'Casa Identidad v2'; return syncPublicMirror(); }); await espera(2500);
    const info = await admGet(`gastrogoan/public/${pid}/info/business`);
    assert.equal(info && info.name, 'Casa Identidad v2', 'el espejo dejó de publicar: ' + JSON.stringify(info));
  });
  await caso('Con reglas antiguas la clave de cifrado sigue viajando en `info` como hoy (no se pierde)', async () => {
    const c = await cifrar(A);
    assert.equal(c.aparte, false);
    await A.evaluate(() => syncPublicMirror()); await espera(2500);
    const info = await admGet(`gastrogoan/public/${pid}/info/business`);
    assert.ok(info && info.reqPub && info.reqPub.n === c.n, JSON.stringify(info && info.reqPub));
  });
}
await browser.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron (${MODO})` : `\n✅ identidad del negocio (${MODO}) contra Firebase de verdad pasó`);
process.exit(fallos ? 1 : 0);
