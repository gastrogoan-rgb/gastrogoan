// 18/12 · Repaso de «copias viejas» entre aparatos (revisión independiente): un caso por hallazgo.
// 
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const PROMO = {menuItemPlatoId: 11, discountPct: 0, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null};

// ── La app ──
const app = await browser.newPage(); await app.setViewport({width: 1280, height: 800});
const errsApp = []; app.on('pageerror', e => errsApp.push(e.message));
await app.setRequestInterception(true);
app.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await app.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await app.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'COPVIEJ01', tenantId: ggBizTenantId('COPVIEJ01')}));
  localStorage.setItem('gastrogoan_owner_login','1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
});
await app.reload({waitUntil:'domcontentloaded'}); await w(2000);
await app.evaluate((promo) => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  DB.cartas.length = 0; DB.cartas.push({id:1, nombre:'Carta', secciones:[{id:1, nombre:'Entrantes', platos:[{id:11, nombre:'Croquetas de jamón', precio:9.5, disponible:true, alergenos:'', modificadores:[]}]}]});
  DB.activeCartaIds = [1];
  DB.promos = [{id: 7100, fecha: todayStr(), titulo: '2×1', descripcion: '', responsableId: null, recurrence: null, hasta: null, menuItemName: 'Croquetas de jamón', menuItemPlatoId: 11, discountPct: null, descTipo: 'nxm', nxmN: 2, nxmM: 1, descImporte: null, precioEspecial: null, horaInicio: null, horaFin: null, maxUses: null, usedDates: {}, done: false, doneDates: {}, zona: 'sala'}];
}, PROMO);

await caso('Forma jurídica YA fijada: si GastroGoan la corrige en el generador, el aparato la recoge solo (antes se quedaba con la vieja)', async () => {
  const r = await app.evaluate(async () => {
    DB.license = {...(DB.license || {}), code: 'COPVIEJ01', fiscal: {formaJuridica: 'autonomo'}};
    window.verifyCodeIssuedOnPlatform = async () => ({formaJuridica: 'sociedad', regimenFiscal: 'general'});
    fiscalAutoUltimo = 0;
    await ggFiscalAutoRefresco();
    return DB.license.fiscal.formaJuridica;
  });
  assert.equal(r, 'sociedad');
});
await caso('Clave de cifrado de solicitudes: con la nube conectada NO se crea hasta que llega el negocio de la nube; después sí', async () => {
  const r = await app.evaluate(async () => {
    delete DB.business.reqPub; delete DB.business.reqPriv;
    cloudRef = {}; negocioDeNubeRecibido = false;
    let terminada = false;
    const p = asegurarClaveSolicitudes().then(v => { terminada = true; return v; });
    await new Promise(r => setTimeout(r, 700));
    const antes = {terminada, clave: !!DB.business.reqPriv};
    negocioDeNubeRecibido = true;
    const creada = await p;
    cloudRef = null;
    return {antes, creada, clave: !!DB.business.reqPriv};
  });
  assert.deepEqual(r.antes, {terminada: false, clave: false}, JSON.stringify(r)); assert.equal(r.creada, true); assert.equal(r.clave, true);
});
await caso('Vigencia de la sesión y de la licencia se vuelve a mirar al volver a la pestaña; el reseteo GGGG de otro negocio pide abrirlo antes', async () => {
  const f = await app.evaluate(() => String(confirmEmployeeAccess));
  assert.ok(/localSlot\.id !== ACTIVE_SLOT && navigator\.onLine/.test(f), 'falta el aviso del reseteo en negocio no abierto');
  const fs = await import('node:fs');
  const js = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.ok(/vigenciaUltima/.test(js) && /comprobarVigenciaDelAcceso\(\); comprobarNubeDistinta\(\); if\(getLicense\(\)\) checkLicenseRevocation/.test(js), 'falta la comprobación periódica');
});
await caso('Nube distinta a la publicada del negocio: aviso rojo en la campana solo si NO coinciden (con la guía publicada ausente no afirma nada)', async () => {
  const r = await app.evaluate(async () => {
    DB.license = {...(DB.license || {}), code: 'COPVIEJ01', tenantId: ggBizTenantId('COPVIEJ01')}; localStorage.setItem(LICENSE_LS, JSON.stringify(DB.license));
    DB.business.ownFirebase = {apiKey: 'miClave', databaseURL: 'https://mia-default-rtdb.firebaseio.com'};
    window.firebase = window.firebase || {}; Object.defineProperty(navigator, 'onLine', {get: () => true, configurable: true});
    const orig = window.lookupTenantFirebaseConfig;
    window.lookupTenantFirebaseConfig = async () => ({apiKey: 'pubClave', databaseURL: 'https://publicada-default-rtdb.firebaseio.com/'});
    await comprobarNubeDistinta();
    const distinta = avisoNubeDistinta().length;
    window.lookupTenantFirebaseConfig = async () => ({apiKey: 'miClave', databaseURL: 'https://MIA-default-rtdb.firebaseio.com/'});
    await comprobarNubeDistinta();
    const igual = avisoNubeDistinta().length;
    window.lookupTenantFirebaseConfig = async () => null;
    await comprobarNubeDistinta();   // sin guía publicada: no afirma nada y no cambia el estado anterior
    window.lookupTenantFirebaseConfig = orig;
    return {distinta, igual, dbg: [typeof firebase, getCloudConfig() && 1, getTenantId(), sesionEsDeEmpleado(), isOwnerSession()].join('|')};
  });
  assert.deepEqual({distinta: r.distinta, igual: r.igual}, {distinta: 1, igual: 0}, JSON.stringify(r));
});
await caso('Mi Negocio se repinta muchas veces: el estado del pago con tarjeta se pregunta al Worker una vez cada 2 min (también un error 403); los botones preguntan de verdad', async () => {
  const r = await app.evaluate(async () => {
    DB.license = {...(DB.license || {}), code: 'COPVIEJ01', tenantId: ggBizTenantId('COPVIEJ01')}; localStorage.setItem(LICENSE_LS, JSON.stringify(DB.license));
    document.body.insertAdjacentHTML('beforeend', '<div id="pago-online-status"></div><div id="pago-online-acciones"></div>');
    let n = 0; window.pagoOnlineLlamar = async () => { n++; return {res: {ok: false}, data: {error: 'No se ha podido comprobar que eres el propietario', code: 'no_dueno'}}; };
    _pagoEstadoCache = null;
    await loadPagoOnlineStatus({auto: true}); await loadPagoOnlineStatus({auto: true}); await loadPagoOnlineStatus({auto: true});
    const tras3 = n;
    await loadPagoOnlineStatus();   // botón «Reintentar»: pregunta de verdad
    const trasBoton = n;
    _pagoEstadoCache.ts -= 130000; await loadPagoOnlineStatus({auto: true});   // pasados 2 min vuelve a preguntar
    return {tras3, trasBoton, trasCaducar: n, pinta: document.getElementById('pago-online-status').innerText.length > 0};
  });
  assert.deepEqual(r, {tras3: 1, trasBoton: 2, trasCaducar: 3, pinta: true}, JSON.stringify(r));
});
await caso('App: sin errores de JavaScript', async () => assert.deepEqual(errsApp, [], errsApp.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
