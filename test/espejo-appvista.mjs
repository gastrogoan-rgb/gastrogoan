// Auditoría C (tanda 5): publicar el espejo público con `info.set()` BORRABA `info/appVistaTs` (el latido «hay alguien mirando la app»).
// La web trata «sin sello» como «app a la vista» y daba los pedidos por vistos con la tablet cerrada. El sello ha de viajar en la MISMA escritura.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO = Number(process.env.PUERTO || 8986);
const web = spawn('python3', ['-m', 'http.server', String(PUERTO)], {cwd: RAIZ, stdio: 'ignore'});
await new Promise(r => setTimeout(r, 1200));
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 2500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const montar = () => pag.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'APPV0001', tenantId: ggBizTenantId('APPV0001')}));
  DB.business.publicId = 'pubappv01'; DB.business.name = 'Casa Latido';
  window.__sets = [];
  const crear = ruta => new Proxy(function(){}, {
    get: (_, p) => {
      if(p === 'then') return undefined;
      if(p === 'set') return v => { window.__sets.push({ruta, v: JSON.parse(JSON.stringify(v))}); return Promise.resolve(); };
      if(p === 'once') return () => Promise.resolve({val: () => null, exists: () => false, forEach: () => {}});
      if(p === 'child') return c => crear(ruta + '/' + c);
      return () => crear(ruta);
    }
  });
  const app = {database: () => ({ref: r => crear(r)}), auth: () => ({currentUser: {uid: 'u1'}})};
  window.getPublicMirrorApp = () => Promise.resolve(app);
  window.firebase = window.firebase || {};
  espejoUltimoEnvio = {huella: '', ts: 0};
});
const infoSets = () => pag.evaluate(() => window.__sets.filter(s => /\/info$/.test(s.ruta)));
await caso('Tras un latido, republicar el espejo NO borra appVistaTs: va en la misma escritura de info', async () => {
  await montar();
  await pag.evaluate(() => { if(typeof publicRequestsListenerAttached !== 'undefined') publicRequestsListenerAttached = true; /* tanda 3 (N3): el latido solo late con el oyente de solicitudes enganchado */ entLatido(); });
  await new Promise(r => setTimeout(r, 200));
  const sello = await pag.evaluate(() => window.__sets.filter(s => /\/info\/appVistaTs$/.test(s.ruta)).map(s => s.v).pop());
  assert.ok(sello > 0, 'el latido no escribió su sello');
  await pag.evaluate(() => { syncPublicMirror(); });
  await new Promise(r => setTimeout(r, 400));
  const s = await infoSets();
  assert.ok(s.length >= 1, 'no se publicó info');
  assert.equal(s[s.length - 1].v.appVistaTs, sello, 'info.set perdió el sello de «hay alguien mirando»');
});
await caso('El sello NO entra en la huella: sin cambios en la carta no se vuelve a publicar solo porque late', async () => {
  const antes = (await infoSets()).length;
  await pag.evaluate(() => { if(typeof publicRequestsListenerAttached !== 'undefined') publicRequestsListenerAttached = true; entLatido(); syncPublicMirror(); });
  await new Promise(r => setTimeout(r, 400));
  assert.equal((await infoSets()).length, antes);
});
await caso('Si la app aún no ha latido, el primer set escribe un sello de ahora (nunca lo deja vacío)', async () => {
  await montar();
  const ini = Date.now();
  await pag.evaluate(() => { if(typeof espejoAppVistaTs !== 'undefined') espejoAppVistaTs = 0; syncPublicMirror(); });
  await new Promise(r => setTimeout(r, 400));
  const s = await infoSets();
  assert.ok(s.length && s[s.length - 1].v.appVistaTs >= ini - 1000, 'falta el sello en la primera publicación');
});
await navegador.close(); web.kill();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ el espejo conserva el latido de la app');
process.exit(fallos ? 1 : 0);
