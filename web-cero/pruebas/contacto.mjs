// la esquina de contacto: portada quieta y con el ratón o el dedo encima. uso: esq.mjs carpeta idioma WxH…
import {createRequire} from 'node:module';
import fs from 'node:fs';
const P = createRequire('/home/user/gastrogoan/')('puppeteer-core');
const [,, S, L, ...T] = process.argv;
fs.mkdirSync(S, {recursive: true});
const b = await (P.default || P).launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const z = t => new Promise(r => setTimeout(r, t));
for (const t of T) {
  const [W, H] = t.split('x').map(Number), m = Math.min(W, H) < 700;
  const p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.setViewport({width: W, height: H, isMobile: m, hasTouch: m});
  await p.goto('http://localhost:8950/web-cero/' + (L === 'es' ? '' : L + '/'), {waitUntil: 'load'});
  await p.waitForFunction("document.getElementById('logo').style.pointerEvents==='auto'", {timeout: 40000});
  await z(900);
  await p.screenshot({path: `${S}/${L}-${t}-a.png`});
  const q = await p.evaluate(() => { const e = document.querySelector('#wa .tl') || document.querySelector('#wa a[href*="wa.me"]'), r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.height]; });
  if (m) await p.touchscreen.tap(q[0], q[1]); else await p.mouse.move(q[0], q[1], {steps: 6});
  await z(600);
  await p.screenshot({path: `${S}/${L}-${t}-b.png`});
  const r = await p.evaluate(() => [...document.querySelectorAll('#wa a')].map(a => { const r = a.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return a.href.slice(0, 40) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + (a.contains(e) ? ' se pulsa' : ' NO se pulsa') + (r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight ? ' FUERA' : ''); }));
  console.log(L, t, 'botón', Math.round(q[2]) + 'x' + Math.round(q[3]), r);
  /* bajar del botón a las opciones sin que se cierre; y fuera, se cierra */
  if (!m) { const g = await p.evaluate(() => { const r = [...document.querySelectorAll('#wa a[href*="wa.me"]')][0].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.mouse.move(g[0], g[1], {steps: 14}); await z(500); console.log('  al ir a la opción sigue abierta', await p.evaluate(() => document.querySelector('#wa .tl')?.getAttribute('aria-expanded'))); await p.mouse.move(W / 2, H / 2, {steps: 5}); await z(700); } else { await p.touchscreen.tap(W * .3, H * .12); await z(600); }
  console.log('  fuera se cierra', await p.evaluate(() => document.querySelector('#wa .tl')?.getAttribute('aria-expanded')), 'portada', await p.evaluate(() => location.hash));
  await p.close();
}
await b.close();
