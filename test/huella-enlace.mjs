// GG-076 (C1/B): huella en los enlaces y QR. La web solo envía datos personales si la clave de cifrado y la nube que lee dan la huella que lleva el enlace
// (calculada por el dueño). Sin reglas nuevas, y los enlaces antiguos (sin `k`) siguen funcionando. Ver js/core.js (ggHuellaDe) y reservagastrogoan.html.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
let ok = 0, mal = 0;
const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); ok++; }catch(e){ console.log('❌ ' + n + '\n     ⤷ ' + e.message); mal++; } };
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox'], headless:true});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto('http://localhost:8950/index.html', {waitUntil:'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'HUELLA001', tenantId: ggBizTenantId('HUELLA001')}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
});
await page.reload({waitUntil:'domcontentloaded'});
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2000));
const web = fs.readFileSync('reservagastrogoan.html', 'utf8');
const trozo = web.slice(web.indexOf('const CAMPOS_PRIVADOS_SOLICITUD'), web.indexOf('function pushSolicitud'));
const PLAT = 'https://plataforma-gastrogoan-default-rtdb.europe-west1.firebasedatabase.app';
const r = await page.evaluate(async (trozo, PLAT) => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id=>document.getElementById(id)?.remove());
  delete DB.business.reqPub; delete DB.business.reqPriv; delete localStorage['gastrogoan_huella_' + getPublicId()];
  await asegurarClaveSolicitudes();
  DB.business.publicSlug = 'casa-huella';
  const out = {};
  // sin comprobar la nube todavía: no se inventa ninguna huella
  espejoEnNubePropia = null; await ggActualizarHuellaEnlace();
  out.sinComprobar = ggHuellaEnlace(); out.linkSin = getPublicClientLink();
  // negocio todavía en la plataforma compartida
  espejoEnNubePropia = false; await ggActualizarHuellaEnlace();
  const kPlat = ggHuellaEnlace(); out.kPlat = kPlat; out.link = getPublicClientLink(); out.pretty = getPublicClientLinkPretty(); out.prettyStripe = getPublicClientLinkPretty(true);
  out.qrMesa = (typeof enlaceQrMesa === 'function') ? enlaceQrMesa({id: 'm1', name: 'Mesa 1'}) : '';
  // negocio ya en su nube: otra huella
  DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  espejoEnNubePropia = true; await ggActualizarHuellaEnlace(); out.kPropia = ggHuellaEnlace();
  espejoEnNubePropia = false; await ggActualizarHuellaEnlace();
  // La «web»: el mismo código que reservagastrogoan.html, con su `location` y su nube simuladas
  const mkWeb = (search, nube, business, cifrado) => {
    const w = new Function('DB', 'location', 'crypto', trozo + '; return {cifrarSolicitud, setNube(u){ nubeUsadaUrl = u; }, setCifrado(c){ cifradoPublico = c; }};')({business}, {search}, crypto);
    w.setNube(nube); if(cifrado !== undefined) w.setCifrado(cifrado); return w;
  };
  const pub = DB.business.reqPub, atacante = JSON.parse(JSON.stringify(pub)); atacante.n = atacante.n.slice(0, -6) + 'AAAAAA';
  const req = {type:'reserva', clientName:'Marta Ruiz', clientPhone:'600111222', createdAt:'x'};
  const intenta = async w => { try{ const x = await w.cifrarSolicitud(JSON.parse(JSON.stringify(req))); return {ok: true, x}; }catch(e){ return {ok: false, huella: !!e.huella}; } };
  const q = '?n=casa-huella&k=' + kPlat;
  out.bien = await intenta(mkWeb(q, PLAT, {reqPub: pub}));
  out.bienCifrado = await intenta(mkWeb(q, PLAT, {}, {reqPub: pub}));
  out.claveCambiada = await intenta(mkWeb(q, PLAT, {reqPub: atacante}));
  out.cifradoCambiado = await intenta(mkWeb(q, PLAT, {reqPub: pub}, {reqPub: atacante}));
  out.claveBorrada = await intenta(mkWeb(q, PLAT, {}));
  out.nubeAjena = await intenta(mkWeb(q, 'https://atacante-default-rtdb.firebaseio.com', {reqPub: pub}));
  out.nubeConBarra = await intenta(mkWeb(q, PLAT.toUpperCase() + '/', {reqPub: pub}));
  out.antiguoClaveAtacante = await intenta(mkWeb('?n=casa-huella', PLAT, {reqPub: atacante}));
  out.antiguoSinClave = await intenta(mkWeb('?n=casa-huella', PLAT, {}));
  out.kMalFormada = await intenta(mkWeb('?n=casa-huella&k=zz', PLAT, {reqPub: atacante}));
  out.kOtraPropia = await intenta(mkWeb('?neg=abc&k=' + out.kPropia, PLAT, {reqPub: pub}));
  // la clave se renueva: la huella guardada ya no vale y no se ofrece una vieja
  const guardada = DB.business.reqPub; DB.business.reqPub = atacante; out.tras = ggHuellaEnlace(); DB.business.reqPub = guardada;
  // reclamación adelantada: la nube tiene OTRA clave en `cifrado` y este aparato no puede corregirla
  const appFalsa = {database: () => ({ref: () => ({once: async () => ({val: () => ({reqPub: atacante, reqPubV: 2})}), set: async () => { throw new Error('PERMISSION_DENIED'); }})})};
  espejoCifradoEnAparte = undefined; cifradoUltimoRepaso = 0;
  await ggAsegurarCifradoAparte(appFalsa, 'pidx');
  out.ajeno = typeof avisoCifradoAjeno === 'function' ? avisoCifradoAjeno().length : -1;
  // con reglas antiguas (no existe `cifrado`) y con la clave propia en la nube: sin aviso
  const appVieja = {database: () => ({ref: () => ({once: async () => ({val: () => null}), set: async () => { throw new Error('PERMISSION_DENIED'); }})})};
  espejoCifradoEnAparte = undefined; cifradoUltimoRepaso = 0; await ggAsegurarCifradoAparte(appVieja, 'pidx');
  out.ajenoReglasViejas = avisoCifradoAjeno().length;
  const appBuena = {database: () => ({ref: () => ({once: async () => ({val: () => ({reqPub: guardada, reqPubV: 2})}), set: async () => {}})})};
  espejoCifradoEnAparte = undefined; cifradoUltimoRepaso = 0; await ggAsegurarCifradoAparte(appBuena, 'pidx');
  out.ajenoBuena = avisoCifradoAjeno().length;
  return out;
}, trozo, PLAT);
await caso('La app calcula una huella de 20 hex y NO inventa ninguna mientras no sabe en qué nube está el negocio', async () => {
  assert.equal(r.sinComprobar, ''); assert.ok(!/[?&]k=/.test(r.linkSin), r.linkSin); assert.match(r.kPlat, /^[0-9a-f]{20}$/);
});
await caso('Los enlaces y QR llevan la huella: largo (&k=), corto (?k=) y QR de mesa; el que se da a Stripe, sin ella', async () => {
  assert.ok(r.link.endsWith('&k=' + r.kPlat), r.link); assert.ok(r.pretty.endsWith('/casa-huella?k=' + r.kPlat), r.pretty);
  assert.ok(!/k=/.test(r.prettyStripe), r.prettyStripe); assert.ok(r.qrMesa === '' || (r.qrMesa.includes('&k=' + r.kPlat) && r.qrMesa.includes('&mesa=')), r.qrMesa);
});
await caso('La huella depende de la nube: en la nube propia sale otra', async () => { assert.match(r.kPropia, /^[0-9a-f]{20}$/); assert.notEqual(r.kPropia, r.kPlat); });
await caso('Enlace con huella + clave y nube correctas → la web cifra y envía (también si la clave viene del nodo `cifrado`; la URL se compara sin mayúsculas ni barra final)', async () => {
  for(const k of ['bien', 'bienCifrado', 'nubeConBarra']){ assert.equal(r[k].ok, true, k); assert.ok(r[k].x.enc && !r[k].x.clientPhone, k + ': no cifró'); }
});
await caso('Enlace con huella + clave reescrita (en info o en cifrado) → NO envía nada', async () => {
  for(const k of ['claveCambiada', 'cifradoCambiado']){ assert.equal(r[k].ok, false, k); assert.equal(r[k].huella, true, k); }
});
await caso('Enlace con huella + clave BORRADA (la forma de forzar el envío en claro) → NO envía', async () => { assert.equal(r.claveBorrada.ok, false); assert.equal(r.claveBorrada.huella, true); });
await caso('Enlace con huella + la guía apunta a una nube ajena (publicLookup reescrito) → NO envía', async () => { assert.equal(r.nubeAjena.ok, false); assert.equal(r.nubeAjena.huella, true); });
await caso('Huella de otra nube o de otro negocio → NO envía', async () => { assert.equal(r.kOtraPropia.ok, false); assert.equal(r.kOtraPropia.huella, true); });
await caso('Enlaces ANTIGUOS (sin `k`) o con `k` mal formada: todo como siempre, no se deja fuera a nadie', async () => {
  assert.equal(r.antiguoClaveAtacante.ok, true); assert.equal(r.antiguoSinClave.ok, true); assert.equal(r.antiguoSinClave.x.clientPhone, '600111222'); assert.equal(r.kMalFormada.ok, true);
});
await caso('Si la clave del negocio se renueva, la huella guardada se descarta (no se ofrece una vieja)', async () => { assert.equal(r.tras, ''); });
await caso('Reclamación adelantada: otra clave en `cifrado` que este aparato no puede corregir → aviso rojo; reglas antiguas o clave propia → sin aviso', async () => {
  assert.equal(r.ajeno, 1); assert.equal(r.ajenoReglasViejas, 0); assert.equal(r.ajenoBuena, 0);
});
await caso('El mensaje de la web está en es, ca y en', async () => {
  const n = (web.match(/'error\.huella':/g) || []).length; assert.equal(n, 3);
});
await browser.close();
console.log(mal ? '\n❌ ' + mal + ' caso(s) fallaron' : '\n✅ Huella del enlace: ' + ok + ' casos en orden');
process.exit(mal ? 1 : 0);
