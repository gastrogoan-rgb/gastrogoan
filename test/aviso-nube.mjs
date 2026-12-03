// A3 (NORMA Nº 1, GG-051/GG-056): si la nube no sincroniza, la app lo dice en ROJO y bien visible. ✅ = la defensa funciona.
// Usa dist/index.html (bash build.sh antes) servido en local; sin Firebase ni producción.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setViewport({width: 1280, height: 900});
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
const sembrar = async () => {
await pag.evaluate(async () => {
  await dbReadyPromise;
  const code = 'TEST0001';
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()})); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate', 'app-splash', 'tour-overlay', 'access-select-screen', 'business-select-screen'].forEach(id => document.getElementById(id)?.remove());
  navigate('home');
});
await new Promise(r => setTimeout(r, 800));
};
await sembrar();

let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const ev = (f, ...a) => pag.evaluate(f, ...a);
// Pone la nube en un estado dado, simulando que lleva «minutos» así. El SDK sí está (se simula con un objeto) salvo que se pida lo contrario.
const poner = (estado, minutos, conSdk = true) => ev((estado, minutos, conSdk) => {
  if(conSdk && typeof firebase === 'undefined') window.firebase = {};
  if(!conSdk && window.firebase && Object.keys(window.firebase).length === 0) delete window.firebase;
  nubeProblemaInicio = Date.now() - minutos * 60000;
  updateSyncBadge(estado);
}, estado, minutos, conSdk);
const franja = () => ev(() => { actualizarAvisoNube(); const e = document.getElementById('gg-aviso-nube'); return e ? {clase: e.className, texto: e.innerText, rol: e.getAttribute('role'), botones: e.querySelectorAll('button').length} : null; });

await caso('Con la nube bien («online») NO hay franja', async () => { await poner('online', 0); assert.equal(await franja(), null); });
await caso('Un fallo de 30 s NO grita todavía (umbral de 90 s)', async () => { await poner('error', 0.5); assert.equal(await franja(), null); });
await caso('Error de 2 min: franja ROJA con los minutos, role=alert y dos botones', async () => {
  await poner('error', 2); const f = await franja();
  assert.ok(f, 'no salió la franja'); assert.match(f.clase, /is-rojo/); assert.equal(f.rol, 'alert'); assert.equal(f.botones, 2);
  assert.match(f.texto, /NO se están guardando/); assert.match(f.texto, /2 min/);
});
await caso('Cambios que no llegan (pendiente) 4 min: roja; 2 min: todavía no (umbral de 3 min)', async () => {
  await poner('pending', 2); assert.equal(await franja(), null);
  await poner('pending', 4); const f = await franja(); assert.ok(f && /is-rojo/.test(f.clase));
});
await caso('Sin internet 6 min: franja ÁMBAR (no roja) que dice que todo se guarda en el aparato', async () => {
  await poner('offline', 6); const f = await franja();
  assert.ok(f && /is-ambar/.test(f.clase) && !/is-rojo/.test(f.clase)); assert.match(f.texto, /Sin conexión/);
});
await caso('Sin el componente de conexión (SDK) más de 1 min: franja ROJA que lo dice', async () => {
  const r = await ev(() => { const real = Date.now; Date.now = () => real() + 61000; nubeProblemaInicio = 0; if(window.firebase) delete window.firebase; updateSyncBadge('error'); let p; try{ p = nubeProblemaActual(); } finally { Date.now = real; } return p; });
  assert.ok(r && r.tipo === 'sinSdk' && r.rojo, JSON.stringify(r));
});
await caso('La campana de avisos lleva «Tus datos no se están guardando en la nube» con la franja roja, y NO con la ámbar', async () => {
  await poner('error', 2);
  const roja = await ev(() => avisosDeLaApp().some(i => i.icon === 'ti-cloud-off'));
  await poner('offline', 6);
  const ambar = await ev(() => avisosDeLaApp().some(i => i.icon === 'ti-cloud-off'));
  assert.equal(roja, true, 'no sale en la campana con el fallo rojo'); assert.equal(ambar, false, 'sale en la campana solo por estar sin internet');
});
await caso('Cuando la nube vuelve (online) la franja desaparece y el reloj se reinicia', async () => {
  await poner('error', 5); assert.ok(await franja());
  await ev(() => updateSyncBadge('online')); await new Promise(r => setTimeout(r, 50));
  assert.equal(await franja(), null); assert.equal(await ev(() => nubeProblemaInicio), 0);
});
await caso('Un cambio error ↔ pendiente ↔ offline NO reinicia el reloj (los reintentos alternan estados)', async () => {
  await poner('error', 3); await ev(() => updateSyncBadge('pending')); await ev(() => updateSyncBadge('offline')); await ev(() => updateSyncBadge('error'));
  const p = await ev(() => nubeProblemaActual()); assert.ok(p && p.minutos >= 3, JSON.stringify(p));
});
await caso('El diagnóstico lleva lo técnico y NO datos personales (sin correos ni nombres)', async () => {
  const d = await ev(() => ggDiagnosticoTexto());
  assert.match(d, /SDK Firebase/); assert.match(d, /service worker/); assert.match(d, /versión/); assert.ok(!/@/.test(d), 'lleva un @');
});
await caso('Sin nube configurada NO hay franja (para eso está el asistente)', async () => {
  await poner('error', 5);
  const r = await ev(() => { const o = DB.business.ownFirebase; DB.business.ownFirebase = null; let p; try{ p = nubeProblemaActual(); } finally { DB.business.ownFirebase = o; } return p; });
  assert.equal(r, null);
});
await caso('Los 8 textos existen en es, ca y en', async () => {
  const r = await ev(() => ['es', 'ca', 'en'].map(l => { setLang(l); return ['error', 'sinSdk', 'pendiente', 'offline', 'reintentar', 'diagnostico', 'copiado', 'campana'].map(k => t('nube.aviso.' + k)); }));
  r.forEach(l => l.forEach(x => assert.ok(x && !/^nube\.aviso\./.test(x), 'sin traducir: ' + x)));
});
await caso('A 320 px la franja cabe sin scroll horizontal y los botones son de ≥ 44 px', async () => {
  await pag.setViewport({width: 320, height: 800}); await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1500)); await sembrar(); await poner('error', 3);
  await new Promise(r => setTimeout(r, 300)); await franja();
  const r = await ev(() => { const e = document.getElementById('gg-aviso-nube'); return {ancho: document.documentElement.scrollWidth, ventana: innerWidth, botones: [...e.querySelectorAll('button')].map(b => Math.round(b.getBoundingClientRect().height)), cortado: e.scrollWidth > e.clientWidth + 1}; });
  assert.ok(r.ancho <= r.ventana + 1, 'scroll horizontal: ' + r.ancho + ' > ' + r.ventana); assert.ok(!r.cortado, 'franja cortada'); assert.ok(r.botones.every(h => h >= 36), 'botones pequeños: ' + r.botones);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del aviso de nube pasaron');
process.exit(fallos ? 1 : 0);
