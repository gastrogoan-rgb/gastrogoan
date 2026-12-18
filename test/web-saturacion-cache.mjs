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
let cargas = 0; page.on('load', () => cargas++);
const url = `http://localhost:${PORT}/dist/reservagastrogoan.html?neg=demo1234`;
await page.goto(url, {waitUntil:'domcontentloaded'});
await page.evaluate(() => { localStorage.setItem('gg_cache_plat:gastrogoan/publicLookup/demo1234', JSON.stringify({t: Date.now(), v: {x: 1}})); sessionStorage.removeItem('gg_reintento_cache'); });
await new Promise(r => setTimeout(r, 22000));
await caso('Sin respuesta de la nube: borra la copia de la plataforma, reintenta una vez y al final enseña el aviso con detalle técnico', async () => {
  const r = await page.evaluate(() => ({
    cache: Object.keys(localStorage).filter(k => k.startsWith('gg_cache_plat:')),
    flag: sessionStorage.getItem('gg_reintento_cache'),
    txt: document.getElementById('app').innerText,
    detalle: !!document.querySelector('#app details'),
  }));
  assert.ok(cargas >= 2, 'no recargó: ' + cargas);
  assert.ok(!r.cache.some(k => /demo1234/.test(k)), 'la copia vieja sigue: ' + r.cache);
  assert.equal(r.flag, '1');
  assert.match(r.txt, /movimiento|traffic|moviment/i, r.txt.slice(0, 120));
  assert.ok(r.detalle, 'falta el detalle técnico');
  assert.ok(cargas <= 3, 'bucle de recargas: ' + cargas);
});
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
