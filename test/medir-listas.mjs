// GG-068 (DT-019): medir y avisar cuando una lista pasa de un umbral, SIN borrar nada. ✅ = funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 3500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await caso('Mide las listas, avisa solo de las que pasan el umbral y no borra ni recorta nada', async () => {
  const r = await pag.evaluate(() => {
    GG_UMBRAL_LISTA.sales = 3; GG_UMBRAL_LISTA.default = 1000;
    DB.sales = [{id: 1}, {id: 2}, {id: 3}, {id: 4}, {id: 5}]; DB.clients = [{id: 1}];
    const m = ggMedirListas(), g = ggListasGrandes();
    return {primera: m.find(x => x.lista === 'sales'), ordenado: m.every((x, i) => i === 0 || m[i - 1].n >= x.n), grandes: g.map(x => x.lista), ventas: DB.sales.length, diag: ggDiagnosticoTexto().split('\n').find(l => /listas más grandes/.test(l))};
  });
  assert.equal(r.ordenado, true); assert.equal(r.primera.lista, 'sales'); assert.equal(r.primera.n, 5); assert.deepEqual(r.grandes, ['sales']); assert.equal(r.ventas, 5);
  assert.ok(/sales 5/.test(r.diag.replace(/ingredients \d+, /, '')) || /sales 5/.test(r.diag) || /pasan el umbral: sales/.test(r.diag), r.diag);
});
await caso('Sale en la campana (solo propietario) y «Visto» lo apaga; si no hay listas grandes no sale', async () => {
  const r = await pag.evaluate(() => {
    document.body.classList.add('owner-session');
    const hay = () => avisosDeLaApp().filter(i => String(i.id).startsWith('listasGrandes')).length;
    const con = hay();
    const a = avisosDeLaApp().find(i => String(i.id).startsWith('listasGrandes'));
    const vistos = avisosVistosLeer(); vistos[a.id] = a.count; localStorage.setItem(AVISOS_VISTOS_LS, JSON.stringify(vistos));
    const tras = hay();
    GG_UMBRAL_LISTA.sales = 150000; localStorage.removeItem(AVISOS_VISTOS_LS);
    return {con, tras, sin: hay()};
  });
  assert.equal(r.con, 1); assert.equal(r.tras, 0); assert.equal(r.sin, 0);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de medir listas pasaron');
process.exit(fallos ? 1 : 0);
