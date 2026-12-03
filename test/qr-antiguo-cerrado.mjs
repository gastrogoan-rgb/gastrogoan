// GG-032 (decisión del dueño 3/12): el QR antiguo ?mesa=<id> está CERRADO: un pedido de mesa sin token no entra en ninguna comanda, y la web ya no abre el autopedido. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await caso('En la web, un QR con id de mesa numérico (?mesa=3) deja la mesa en null; uno con token (16+ con letras) la conserva', async () => {
  const src = fs.readFileSync(new URL('../reservagastrogoan.html', import.meta.url), 'utf8');
  assert.match(src, /if\(!qrMesaToken\) tableIdFromUrl = null;/);
  const r = ['3', '12', 'AbCdEf0123456789', 'abcdefghijklmnop', '1234567890123456'].map(v => { const tok = (v && /^(?=.*[A-Za-z])[A-Za-z0-9]{16,64}$/.test(v)) ? v : null; return tok ? v : null; });
  assert.deepEqual(r, [null, null, 'AbCdEf0123456789', 'abcdefghijklmnop', null]);
});
await caso('En la app, un pedido de mesa por el camino antiguo (type pedido, tipo mesa, tableId) ya no crea comanda ni toca la de la mesa', async () => {
  const src = await pag.evaluate(() => (typeof initPublicRequestsListener === 'function' ? initPublicRequestsListener.toString() : '') + '');
  const fuente = fs.readFileSync(new URL('../js/core.js', import.meta.url), 'utf8');
  const i = fuente.indexOf("req.type === 'pedido' && req.tipo === 'mesa'"); const j = fuente.indexOf("req.type === 'pedido' && req.plataforma", i);
  const bloque = fuente.slice(i, j);
  assert.ok(i > 0 && j > i); assert.ok(!/tpvOrders\.push|items\.forEach\(it => order\.items\.push/.test(bloque), 'el camino antiguo aún crea o modifica comandas'); assert.ok(bloque.length < 900, 'el bloque antiguo sigue ahí');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del QR antiguo cerrado pasaron');
process.exit(fallos ? 1 : 0);
