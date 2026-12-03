// GG-003: en un aparato nuevo el selector enseñaba «Mi negocio» (hueco vacío) Y el negocio de verdad. Ahora solo el de verdad cuando ya hay uno con licencia. ✅ = la defensa funciona.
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
const html = slots => pag.evaluate(slots => { window.currentOwnerId = () => 'dueno1'; saveBusinessSlots(slots); return renderBusinessSelectScreenHtml(); }, slots);
await caso('Aparato nuevo: el hueco vacío «Mi negocio» NO sale junto al negocio de la cuenta', async () => {
  const h = await html([{id: 'default', name: 'Mi negocio', ownerId: 'dueno1'}, {id: 'b1', name: 'Casa Paco', code: 'CODE0001', ownerId: 'dueno1'}]);
  assert.ok(h.includes('Casa Paco')); assert.ok(!h.includes('Mi negocio'), 'sigue saliendo el negocio fantasma');
});
await caso('Con varios negocios con licencia salen todos, y el fantasma ninguno de los casos', async () => {
  const h = await html([{id: 'default', name: 'Mi negocio', ownerId: 'dueno1'}, {id: 'b1', name: 'Casa Paco', code: 'C1', ownerId: 'dueno1'}, {id: 'b2', name: 'Bar Sur', code: 'C2', ownerId: 'dueno1'}]);
  assert.ok(h.includes('Casa Paco') && h.includes('Bar Sur')); assert.ok(!h.includes('Mi negocio'));
});
await caso('Cuenta sin ningún negocio con licencia: pantalla de «canjear tu primer negocio», sin listas', async () => {
  const h = await html([{id: 'default', name: 'Mi negocio', ownerId: 'dueno1'}]);
  assert.ok(h.includes('redeemFirstBusiness'));
});
await caso('El negocio de OTRA cuenta del mismo aparato no se cuela', async () => {
  const h = await html([{id: 'b1', name: 'Casa Paco', code: 'C1', ownerId: 'dueno1'}, {id: 'b9', name: 'Ajeno', code: 'C9', ownerId: 'otro'}]);
  assert.ok(h.includes('Casa Paco') && !h.includes('Ajeno'));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del selector sin fantasma pasaron');
process.exit(fallos ? 1 : 0);
