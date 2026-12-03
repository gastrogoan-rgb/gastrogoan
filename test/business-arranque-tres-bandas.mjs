// GG-082: al ARRANCAR, un ajuste de Mi Negocio hecho sin conexión NO se pierde aunque otro aparato haya cambiado OTRAS claves del negocio (fusión a tres bandas con la foto del último sincronizado). ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const arrancar = (base, local, remoto) => pag.evaluate(async ([base, local, remoto]) => {
  window.refreshAfterRemoteChange = () => {}; window.scheduleCloudSync = () => {};
  DB.business = Object.assign({}, DB.business, local);
  lastSyncedSnapshot = base ? {business: canonicalStringify(Object.assign({}, DB.business, base))} : {};
  mergeRemoteIntoLocal({business: Object.assign({}, DB.business, remoto)});
  return {name: DB.business.name, phone: DB.business.phone, address: DB.business.address};
}, [base, local, remoto]);
await caso('A cambió el teléfono sin red; B cambió nombre y dirección: al arrancar A conserva SU teléfono Y recibe lo de B', async () => {
  const r = await arrancar({name: 'Bar', phone: '', address: 'Calle A'}, {name: 'Bar', phone: '600111222', address: 'Calle A'}, {name: 'Bar B', phone: '', address: 'Calle B'});
  assert.deepEqual(r, {name: 'Bar B', phone: '600111222', address: 'Calle B'});
});
await caso('Si los dos tocaron la MISMA clave, gana la nube (como siempre)', async () => {
  const r = await arrancar({name: 'Bar', phone: '', address: 'X'}, {name: 'Bar de A', phone: '', address: 'X'}, {name: 'Bar de B', phone: '', address: 'X'});
  assert.equal(r.name, 'Bar de B');
});
await caso('Sin foto del último sincronizado (aparato nuevo) manda la nube entera, sin inventar nada local', async () => {
  const r = await arrancar(null, {name: 'Local', phone: '999', address: 'L'}, {name: 'Nube', phone: '111', address: 'N'});
  assert.deepEqual(r, {name: 'Nube', phone: '111', address: 'N'});
});
await caso('Sin cambios locales, lo que cambió otro aparato entra igual', async () => {
  const r = await arrancar({name: 'Bar', phone: '1', address: 'A'}, {name: 'Bar', phone: '1', address: 'A'}, {name: 'Bar', phone: '2', address: 'A2'});
  assert.deepEqual(r, {name: 'Bar', phone: '2', address: 'A2'});
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de Mi Negocio al arrancar a tres bandas pasaron');
process.exit(fallos ? 1 : 0);
