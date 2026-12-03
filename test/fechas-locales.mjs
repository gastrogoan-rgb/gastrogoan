// A4 (GG-026): con el reloj a las 00:30 de Madrid (todavía es «ayer» en UTC) las fechas «de hoy» que usan la conciliación, el motor fiscal y el
// contador de I+D son las LOCALES. ✅ = la defensa funciona. Solo prueba si el entorno respeta TZ (se declara si no).
process.env.TZ = 'Europe/Madrid'; process.env.GG_FECHA = '2026-11-15T00:30:00';
await import('./_reloj.mjs');
const {default: puppeteer} = await import('puppeteer-core');
const assert = (await import('node:assert/strict')).default;
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const base = await pag.evaluate(() => ({local: todayStr(), utc: new Date().toISOString().slice(0, 10), tz: Intl.DateTimeFormat().resolvedOptions().timeZone}));
if(base.local === base.utc){ console.log('⚠️  El entorno no respeta TZ=Europe/Madrid (local = UTC = ' + base.local + '): la prueba no puede distinguir. NO se da por pasada.'); await navegador.close(); process.exit(2); }
await caso('Premisa: a las 00:30 de Madrid el día local (15) va por delante del UTC (14)', async () => assert.deepEqual([base.local, base.utc], ['2026-11-15', '2026-11-14']));
await caso('I+D: el contador de llamadas del día usa el día local', async () => {
  const r = await pag.evaluate(() => { idrApuntarLlamada(); const g = JSON.parse(localStorage.getItem(idrGastoLS())); return g.dia; });
  assert.equal(r, '2026-11-15');
});
await caso('Motor fiscal: ningún «hoy» sale de toISOString().slice(0,10) (es UTC) — comprobación sobre el fichero', async () => {
  const fs = await import('node:fs'); const src = fs.readFileSync(new URL('../js/motor-fiscal.js', import.meta.url), 'utf8');
  assert.ok(!/new Date\(\)\.toISOString\(\)\.slice\(0, ?10\)/.test(src), 'el motor aún usa el día UTC');
});
await caso('Conciliación: la ventana propone terminar AYER local (14) y empezar el día 1 del mes local (noviembre)', async () => {
  const r = await pag.evaluate(() => { DB.bankReconciliations = []; openBankReconciliationModal(); return [document.getElementById('rec-bank-desde').value, document.getElementById('rec-bank-hasta').value]; });
  assert.deepEqual(r, ['2026-11-01', '2026-11-14']);
});
await caso('Conciliación con una anterior hasta el 10: propone desde el 11 (día siguiente local)', async () => {
  const r = await pag.evaluate(() => { closeModal(); DB.bankReconciliations = [{id: 'x', fechaDesde: '2026-11-01', fechaHasta: '2026-11-10'}]; openBankReconciliationModal(); return document.getElementById('rec-bank-desde').value; });
  assert.equal(r, '2026-11-11');
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de fechas locales pasaron');
process.exit(fallos ? 1 : 0);
