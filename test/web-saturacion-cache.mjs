// 18/12 · Las dos demos del dueño se quedaban en «¡Estamos teniendo mucho movimiento!» y solo se arreglaba borrando los datos del navegador:
// la guía de la plataforma guardada 10 min en el aparato apuntaba a una nube que ya no respondía. Ahora, al agotarse la espera, la web borra esa
// copia y reintenta UNA vez; si sigue sin respuesta enseña el aviso (con el detalle técnico plegado) y NO entra en bucle.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis/.test(r.url()) ? r.abort() : r.continue());
const url = `http://localhost:${PORT}/dist/reservagastrogoan.html?neg=demo1234`;
await page.goto(url, {waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await caso('Sin respuesta de la nube: borra la copia de la plataforma y reintenta UNA vez; la segunda vez no recarga (sin bucle) y el aviso lleva detalle técnico', async () => {
  const r = await page.evaluate(() => {
    window.__ggSinRecarga = true;   // la prueba no recarga de verdad: mira qué decidiría
    localStorage.setItem('gg_cache_plat:gastrogoan/publicSlugs/x', JSON.stringify({t: Date.now(), v: {a: 1}})); sessionStorage.removeItem('gg_reintento_cache');
    const primera = reintentarSinCachePlataforma();
    const cacheTras = Object.keys(localStorage).filter(k => k.startsWith('gg_cache_plat:'));
    localStorage.setItem('gg_cache_plat:gastrogoan/publicSlugs/y', JSON.stringify({t: Date.now(), v: {a: 1}}));
    const segunda = reintentarSinCachePlataforma();   // ya se reintentó en esta pestaña: no vuelve a recargar
    sessionStorage.removeItem('gg_reintento_cache'); localStorage.clear();
    const sinCache = reintentarSinCachePlataforma();  // nada que borrar: tampoco recarga
    apuntarDetalle('prueba'); showSaturacion();
    return {primera, cacheTras, segunda, sinCache, detalle: !!document.querySelector('#app details'), txt: document.getElementById('app').innerText};
  });
  assert.equal(r.primera, true); assert.deepEqual(r.cacheTras, []); assert.equal(r.segunda, false); assert.equal(r.sinCache, false);
  assert.ok(r.detalle && /movimiento|traffic|moviment/i.test(r.txt), JSON.stringify(r).slice(0, 200));
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
