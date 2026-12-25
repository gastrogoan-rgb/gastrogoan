// 25/12: entradas y salidas de efectivo del cajón. Pagar el pan de la caja salía como «falta dinero» en el arqueo, avisaba al dueño y quedaba así para siempre.
// Cuentas hechas a mano. Puerto: GG_PUERTO (por defecto 8950).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = parseInt(process.env.GG_PUERTO) || 8950;
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: 390, height: 800});
await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent|workers\.dev|stripe/.test(r.url()) ? r.abort() : r.continue());
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await p.evaluate(async () => { await dbReadyPromise; });
await p.waitForFunction(() => (document.getElementById('access-gate')?.innerHTML || '').length > 50, {timeout: 15000}).catch(() => {});   // la entrada se pinta al final del arranque y cierra las ventanas abiertas
await new Promise(r => setTimeout(r, 300));
let ok = 0, ko = 0;
async function caso(n, fn){ try{ await fn(); ok++; console.log('✅ ' + n); } catch(e){ ko++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const preparar = () => p.evaluate(() => {
  ['access-gate', 'license-gate', 'business-select-screen'].forEach(i => document.getElementById(i)?.classList.add('hide'));
  window.renderTPV = () => {}; window.__impreso = ''; window.printReportWindow = (tit, body) => { window.__impreso = body; };
  window.__push = []; window.sendPushToAll = (a, b) => window.__push.push(b); window.__av = []; window.showToast = m => window.__av.push(String(m));
  closeModal(); DB.cashMoves = []; DB.cashClosures = []; DB.discountLog = []; DB.voidLog = [];
  const h = new Date(); h.setMinutes(h.getMinutes() - 1);
  DB.sales = [{id: genId(), date: todayStr(), createdAt: h.toISOString(), total: 200, metodoPago: 'Efectivo', items: []}, {id: genId(), date: todayStr(), createdAt: h.toISOString(), total: 90, metodoPago: 'Tarjeta', items: []}];
});
const apuntar = async (tipo, importe, motivo) => {
  await p.evaluate(t => cajaMovAbrir(t), tipo);
  await p.type('#cj-importe', importe); await p.type('#cj-motivo', motivo);
  await p.evaluate(() => cajaMovGuardar());
};
const contar = n => p.evaluate(v => { document.getElementById('closure-contado').value = String(v); updateClosureDiffPreview(); return document.getElementById('closure-diff-preview').textContent; }, n);

await caso('200 € de ventas en efectivo, 100 de fondo, 23,40 de pan pagados del cajón y 50 de cambio: se esperan 326,60 € y cuadra', async () => {
  await preparar(); await p.evaluate(() => { openCashClosureModal(); document.getElementById('closure-fondo').value = '100'; });
  await apuntar('salida', '23,40', 'Pan'); await apuntar('entrada', '50', 'Cambio del banco');
  const txt = await contar(326.60);
  assert.match(txt, /326,60/); assert.match(txt, /0,00/);
  await p.evaluate(() => performCashClosure());
  const r = await p.evaluate(() => { const c = DB.cashClosures[0]; return {esp: c.efectivoEsperado, dif: c.diferencia, av: c.warnings.length, push: window.__push.length, mov: c.movimientos.map(m => [m.tipo, m.importe, m.motivo]), marca: DB.cashMoves.every(m => m.cierreId === c.id), papel: window.__impreso}; });
  assert.equal(r.esp, 326.6); assert.equal(r.dif, 0); assert.equal(r.av, 0, 'no puede avisar de descuadre'); assert.equal(r.push, 0);
  assert.deepEqual(r.mov, [['salida', 23.4, 'Pan'], ['entrada', 50, 'Cambio del banco']]); assert.ok(r.marca);
  assert.ok(/Pan/.test(r.papel) && /Cambio del banco/.test(r.papel), 'el papel del cierre explica el cajón');
});
await caso('El siguiente cierre del día no vuelve a contar lo ya cerrado, y propone el mismo fondo', async () => {
  const r = await p.evaluate(() => { openCashClosureModal(); return {n: movimientosCajaPendientes().length, fondo: document.getElementById('closure-fondo').value, txt: document.getElementById('closure-diff-preview').textContent}; });
  assert.equal(r.n, 0); assert.equal(r.fondo, '100'); assert.match(r.txt, /100,00/);
});
await caso('Lo apuntado a mediodía se guarda aunque no se cierre la caja, y sigue ahí al volver a abrir', async () => {
  await preparar(); await p.evaluate(() => openCashClosureModal()); await apuntar('salida', '12', 'Hielo');
  const r = await p.evaluate(() => { closeModal(); openCashClosureModal(); return {n: DB.cashMoves.length, filas: document.querySelectorAll('.cj-lista li').length, form: !!document.getElementById('cj-importe')}; });
  assert.deepEqual(r, {n: 1, filas: 1, form: false});
});
await caso('Con el fondo y las monedas ya contadas, apuntar una salida no borra lo escrito', async () => {
  await preparar(); await p.evaluate(() => { openCashClosureModal(); document.getElementById('closure-fondo').value = '80'; document.getElementById('closure-notas').value = 'nota'; });
  await contar(265); await apuntar('salida', '15', 'Pan');
  const r = await p.evaluate(() => [document.getElementById('closure-fondo').value, document.getElementById('closure-contado').value, document.getElementById('closure-notas').value, document.getElementById('closure-diff-preview').textContent]);
  assert.equal(r[0], '80'); assert.equal(r[1], '265'); assert.equal(r[2], 'nota'); assert.match(r[3], /265,00/);
});
await caso('Un apunte equivocado se quita, deja lápida (no vuelve de otra tablet) y el efectivo esperado vuelve a su sitio', async () => {
  await preparar(); await p.evaluate(() => openCashClosureModal()); await apuntar('salida', '99', 'Error');
  const r = await p.evaluate(() => { const id = DB.cashMoves[0].id; document.querySelector('.cj-lista button').click(); return {n: DB.cashMoves.length, txt: document.getElementById('closure-diff-preview').textContent, lap: ARRAYS_CON_LAPIDA.has('cashMoves') && MERGEABLE_ARRAYS.has('cashMoves'), id: typeof id}; });
  assert.equal(r.n, 0); assert.match(r.txt, /200,00/); assert.ok(r.lap);
});
await caso('Sin importe, con 0, con letras o sin motivo no se apunta nada y se dice por qué', async () => {
  await preparar(); await p.evaluate(() => openCashClosureModal());
  for(const [i, m] of [['', 'Pan'], ['0', 'Pan'], ['abc', 'Pan'], ['-5', 'Pan'], ['5', '']]){
    const r = await p.evaluate((i, m) => { cajaMovForm = ''; cajaMovAbrir('salida'); document.getElementById('cj-importe').value = i; document.getElementById('cj-motivo').value = m; window.__av = []; cajaMovGuardar(); return {n: DB.cashMoves.length, av: window.__av.length}; }, i, m);
    assert.deepEqual(r, {n: 0, av: 1}, JSON.stringify([i, m]));
  }
});
await caso('Cerrando a las 00:40, la salida apuntada a las 22:00 de la noche anterior entra en ese cierre', async () => {
  const r = await p.evaluate(() => {
    const ayer = diaAnteriorStr(todayStr()); DB.cashClosures = []; DB.cashMoves = [{id: genId(), tipo: 'salida', importe: 30, motivo: 'Hielo', fecha: ayer, createdAt: new Date(ayer + 'T22:00:00').toISOString()}];
    DB.sales = [{id: genId(), date: ayer, createdAt: new Date(ayer + 'T21:00:00').toISOString(), total: 100, metodoPago: 'Efectivo', items: []}];
    closeModal(); openCashClosureModal(); return document.getElementById('closure-diff-preview').textContent;
  });
  assert.match(r, /70,00/);
});
await caso('En móvil no hay nada cortado, los botones llegan a 36 px y el importe no hace zoom en iPhone (16 px)', async () => {
  const r = await p.evaluate(() => { cajaMovForm = ''; cajaMovAbrir('salida'); const b = document.getElementById('closure-movs'); return {ancho: b.scrollWidth <= b.clientWidth + 1, altos: [...b.querySelectorAll('button')].map(x => x.offsetHeight), letra: parseFloat(getComputedStyle(document.getElementById('cj-importe')).fontSize)}; });
  assert.ok(r.ancho); assert.ok(r.altos.every(h => h >= 36), JSON.stringify(r.altos)); assert.ok(r.letra >= 16, 'letra ' + r.letra);
});
await nav.close();
console.log(ko ? `\n${ko} fallo(s)` : `\n✅ Entradas y salidas de caja, en verde (${ok})`);
process.exit(ko ? 1 : 0);
