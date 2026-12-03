// Tanda A2 (auditoría 2/12): un fallo al guardar o al fusionar NO se esconde. ✅ = la defensa funciona.
//  · GG-057: saveDB() devuelve true si guardó y false si IndexedDB falló (antes SIEMPRE «bien»).
//  · GG-058: una excepción al fusionar un bloque que llega de la nube se ve en rojo y NO marca la nube «al día».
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
await pag.evaluate(async () => { await dbReadyPromise; });

let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const ev = (f, ...a) => pag.evaluate(f, ...a);

await caso('saveDB() devuelve true cuando el guardado local sale bien', async () => {
  assert.equal(await ev(() => saveDB()), true);
});
await caso('saveDB() devuelve FALSE cuando IndexedDB falla (antes resolvía «bien»)', async () => {
  const r = await ev(async () => {
    const original = guardarLocalDB; const avisos = []; const showOrig = window.showToast;
    window.showToast = m => avisos.push(m);
    guardarLocalDB = () => Promise.reject(new Error('QuotaExceededError simulado'));
    let resultado; try{ resultado = await saveDB(); } finally { guardarLocalDB = original; window.showToast = showOrig; }
    return {resultado, avisos: avisos.length};
  });
  assert.equal(r.resultado, false, 'devolvió ' + r.resultado); assert.ok(r.avisos >= 1, 'no avisó al usuario');
});
await caso('Quien NO mira el resultado de saveDB() no se rompe (compatibilidad con los ~400 usos)', async () => {
  const ok = await ev(async () => { const original = guardarLocalDB; guardarLocalDB = () => Promise.reject(new Error('x')); try{ saveDB(); await new Promise(r => setTimeout(r, 100)); return true; } finally { guardarLocalDB = original; } });
  assert.equal(ok, true);
});
await caso('aplicarBloqueRemotoSeguro: si fusionar un bloque lanza, devuelve false y pinta el ROJO', async () => {
  const r = await ev(() => {
    const original = applyRemoteBlock; let marcada = false; const marcarOrig = window.marcarNubeAlDia;
    applyRemoteBlock = () => { throw new Error('fallo de fusión simulado'); };
    window.marcarNubeAlDia = () => { marcada = true; };
    lastSyncErrorCode = null;
    let res; try{ res = aplicarBloqueRemotoSeguro('ingredients', []); } finally { applyRemoteBlock = original; window.marcarNubeAlDia = marcarOrig; }
    return {res, codigo: lastSyncErrorCode, marcada};
  });
  assert.equal(r.res, false); assert.match(String(r.codigo), /fusión simulado/); assert.equal(r.marcada, false);
});
await caso('aplicarBloqueRemotoSeguro: un bloque bueno devuelve true y no toca el error', async () => {
  const r = await ev(() => { const original = applyRemoteBlock; applyRemoteBlock = () => {}; lastSyncErrorCode = 'previo'; let res; try{ res = aplicarBloqueRemotoSeguro('ingredients', []); } finally { applyRemoteBlock = original; } return {res, codigo: lastSyncErrorCode}; });
  assert.equal(r.res, true); assert.equal(r.codigo, 'previo');
});
await caso('GG-060: una promesa rechazada sin gestionar queda en los errores recientes del informe de fallo', async () => {
  // Con evaluate() el navegador da la promesa por gestionada (el depurador la recoge): se lanza desde un <script> de verdad.
  await ev(() => { window.ggErroresRecientes.length = 0; });
  await pag.addScriptTag({content: "Promise.reject(new Error('guardado imposible de prueba'))"}); await new Promise(r => setTimeout(r, 300));
  const r = await ev(() => window.ggErroresRecientes.slice());
  assert.ok(r.some(x => /promesa: guardado imposible de prueba/.test(x)), JSON.stringify(r));
});
await caso('Los dos textos nuevos existen en es, ca y en', async () => {
  const r = await ev(() => ['es', 'ca', 'en'].map(l => { setLang(l); return [t('msg.solicitudNoGuardada'), t('msg.solicitudFallida')]; }));
  r.forEach(par => par.forEach(txt => { assert.ok(txt && !/^msg\./.test(txt), 'sin traducir: ' + txt); }));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de guardado fiable pasaron');
process.exit(fallos ? 1 : 0);
