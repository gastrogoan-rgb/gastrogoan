// GG-063: cada reconexión de la nube enganchaba otros 3 oyentes de bloques sin soltar los anteriores. Ahora solo queda UN juego activo. ✅ = la defensa funciona.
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
const montar = () => pag.evaluate(() => {
  window.__refs = [];
  window.__nuevaRef = () => { const r = {activos: [], on(ev, fn){ this.activos.push([ev, fn]); }, off(ev, fn){ this.activos = this.activos.filter(a => !(a[0] === ev && a[1] === fn)); }, parent: null}; window.__refs.push(r); return r; };
  window.__activos = () => window.__refs.reduce((n, r) => n + r.activos.length, 0);
});
await caso('Cuatro reconexiones seguidas (una referencia nueva cada vez) dejan EXACTAMENTE 3 oyentes activos, no 12', async () => {
  await montar();
  const r = await pag.evaluate(() => { for(let i = 0; i < 4; i++){ cloudRef = window.__nuevaRef(); attachCloudChildListeners(); } return {activos: window.__activos(), porRef: window.__refs.map(x => x.activos.length)}; });
  assert.equal(r.activos, 3, JSON.stringify(r)); assert.deepEqual(r.porRef, [0, 0, 0, 3]);
});
await caso('Cada juego lleva los tres eventos: bloque nuevo, bloque cambiado y bloque quitado', async () => {
  const evs = await pag.evaluate(() => window.__refs[window.__refs.length - 1].activos.map(a => a[0]).sort());
  assert.deepEqual(evs, ['child_added', 'child_changed', 'child_removed']);
});
await caso('Soltar sin nada enganchado no falla; y llamar dos veces seguidas con la misma referencia tampoco duplica', async () => {
  const r = await pag.evaluate(() => { soltarOyentesDeBloques(); const vacio = soltarOyentesDeBloques(); const ref = window.__nuevaRef(); cloudRef = ref; attachCloudChildListeners(); attachCloudChildListeners(); return {vacio, activos: ref.activos.length}; });
  assert.equal(r.vacio, 0); assert.equal(r.activos, 3);
});
await caso('Un bloque que llega por el oyente activo sigue aplicándose una sola vez', async () => {
  const r = await pag.evaluate(() => { let n = 0; const orig = window.applyRemoteBlock; window.applyRemoteBlock = (k, v) => { n++; }; const ref = window.__refs[window.__refs.length - 1]; const onAdded = ref.activos.find(a => a[0] === 'child_added')[1]; onAdded({key: 'providers', val: () => []}); window.applyRemoteBlock = orig; return n; });
  assert.equal(r, 1);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de oyentes sin duplicar pasaron');
process.exit(fallos ? 1 : 0);
