// GG-127 · OBJETIVOS POR PERIODO: ventas, resultado, food cost y tickets por mes, trimestre o año, con «llevo X de Y», ritmo previsto y semáforo,
// en Gestión Económica › Ventas y en el Panel de Control. Reloj CONGELADO en jueves 15/10/2026 12:00 (día 15 de 31; día 15 de 92 del 4.º trimestre;
// día 288 de 365). Cuentas hechas a mano con un negocio mínimo (todo al 10 % de IVA, sin existencias ni comisiones):
//   septiembre: 2 ventas de 1.100 (netas 1.000 + 1.000) · compras 600 · fijos 1.500          → resultado −100
//   octubre (hasta el 15): 3 ventas de 2.200 + 1.100 + 3.300 (netas 2.000 + 1.000 + 3.000 = 6.000) · compras 1.800 · fijos 1.500 → resultado 2.700
//   ritmo de octubre: ventas 6.000 × 31/15 = 12.400 · food cost 1.800/6.000 = 30 % → variable 30 % → resultado = 12.400 × 0,70 − 1.500 = 7.180
// Falla sin el arreglo (objProgreso no existe).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const RELOJ = `(() => { const R = Date; let fijo = new R('2026-10-15T12:00:00').getTime(); function F(...a){ if(!(new.target)) return new R(fijo).toString(); if(a.length === 0) return new R(fijo); return new R(...a); } F.prototype = R.prototype; F.now = () => fijo; F.UTC = R.UTC; F.parse = R.parse; window.Date = F; window.__ahora = s => { fijo = new R(s).getTime(); }; })();`;

const page = await browser.newPage(); await page.setViewport({width: 1280, height: 900});
page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
await page.evaluateOnNewDocument(RELOJ);
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'OBJETIV1', tenantId: ggBizTenantId('OBJETIV1')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_backup_reminder_day', '2026-10-15');
});
await page.reload({waitUntil:'domcontentloaded'}); await w(2000);
await page.evaluate(async () => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  const venta = (id, date, bruto) => ({id, date, createdAt: date + 'T14:00:00', total: bruto, subtotal: bruto, tipo:'mesa', items:[{name:'Menú', price: bruto, qty:1, ivaPct:10}], pagos:[{metodoPago:'Efectivo', amount: bruto}]});
  DB.sales = [venta('a1', '2026-09-03', 1100), venta('a2', '2026-09-20', 1100), venta('o1', '2026-10-02', 2200), venta('o2', '2026-10-08', 1100), venta('o3', '2026-10-14', 3300)];
  DB.ge = DB.ge || {};
  DB.ge.fijos = [{id: 1, nombre: 'ALQUILER', importe: 1500, iva: 0, categoria: 'FIJOS', periodicidadMeses: 1}];
  DB.ge.variables = [
    {id: 11, categoria: 'OTROS', proveedor: 'P', importe: 600, iva: 10, fecha: '2026-09-05', mes: 8, año: 2026},
    {id: 12, categoria: 'OTROS', proveedor: 'P', importe: 1800, iva: 10, fecha: '2026-10-05', mes: 9, año: 2026},
  ];
  DB.ge.fijosLog = []; DB.ge.capex = []; DB.ge.existencias = {}; DB.ge.objetivos = {};
  DB.vacationRequests = []; DB.turnoSwapRequests = []; DB.reservations = []; DB.tpvOrders = []; DB.purchaseOrders = [];
  saveDB();
});
const ahora = s => page.evaluate(s => { window.__ahora(s); geInicioCache = null; }, s);
const prog = (clave) => page.evaluate(c => { const p = objProgreso(c); return {dias: p.dias, filas: Object.fromEntries(p.filas.map(r => [r.k, r]))}; }, clave);
const cerca = (a, b, d = 0.01) => Math.abs(a - b) <= d;

await caso('Las cifras llevadas salen de las funciones de siempre: octubre = ventas 6.000, 3 tickets, food cost 30 %, resultado 2.700; septiembre = 2.000 y −100', async () => {
  const [oct, sep] = await page.evaluate(() => [objCifras('2026-10'), objCifras('2026-09')]);
  assert.ok(cerca(oct.ventas, 6000), 'ventas oct ' + oct.ventas); assert.equal(oct.tickets, 3);
  assert.ok(cerca(oct.foodCost, 30, 0.001), 'food cost ' + oct.foodCost); assert.ok(cerca(oct.resultado, 2700), 'resultado oct ' + oct.resultado);
  assert.ok(cerca(sep.ventas, 2000) && cerca(sep.resultado, -100), JSON.stringify(sep));
  assert.equal(await page.evaluate(() => geResultadoAntesImpMes(2026, 9)), oct.resultado, 'debe ser LA MISMA función que la Cuenta de Resultados');
});
await caso('Se guardan por clave de periodo, un objetivo vacío se borra, un 0 se conserva y un periodo sin ninguno no deja rastro', async () => {
  const r = await page.evaluate(() => {
    objFijar('2026-10', {ventas: '12000', resultado: '7500', foodCost: '28', tickets: '8'});
    objFijar('2026-09', {resultado: '0'});
    objFijar('2026-11', {ventas: ''});
    const a = JSON.parse(JSON.stringify(DB.ge.objetivos));
    objFijar('2026-09', {resultado: ''});
    objFijar('basura', {ventas: '1'});
    return {a, b: Object.keys(DB.ge.objetivos)};
  });
  assert.deepEqual(r.a['2026-10'], {ventas: 12000, resultado: 7500, foodCost: 28, tickets: 8});
  assert.deepEqual(r.a['2026-09'], {resultado: 0}); assert.ok(!('2026-11' in r.a));
  assert.deepEqual(r.b, ['2026-10'], 'quitado el último objetivo de septiembre debe desaparecer la clave');
});
await caso('Octubre a mitad de mes: ventas en camino (ritmo 12.400 de 12.000), tickets por debajo (6,2 de 8), food cost justo (30 % con tope 28), resultado justo (7.180 de 7.500)', async () => {
  const p = await prog('2026-10');
  assert.equal(p.dias.transcurridos, 15); assert.equal(p.dias.total, 31);
  const v = p.filas.ventas, t = p.filas.tickets, f = p.filas.foodCost, r = p.filas.resultado;
  assert.ok(cerca(v.valor, 6000) && cerca(v.proyeccion, 12400) && cerca(v.pct, 50), JSON.stringify(v)); assert.equal(v.estado, 'ok');
  assert.ok(cerca(t.proyeccion, 6.2, 0.001) && t.estado === 'rojo', JSON.stringify(t));
  assert.ok(cerca(f.valor, 30, 0.001) && f.estado === 'amb', JSON.stringify(f));
  assert.ok(cerca(r.valor, 2700) && cerca(r.proyeccion, 7180) && r.estado === 'amb', JSON.stringify(r));   // 7.180/7.500 = 95,7 %: entre el 90 y el 100
});
await caso('El resultado NO se proyecta en línea recta: los 1.500 de fijos del mes entran enteros (lineal daría 2.700 × 31/15 = 5.580, no 7.180)', async () => {
  const r = (await prog('2026-10')).filas.resultado;
  assert.ok(!cerca(r.proyeccion, 5580), 'proyección lineal: ' + r.proyeccion); assert.ok(cerca(r.proyeccion, 7180));
});
await caso('Trimestre (4.º) y año: ritmo por días del periodo; el resultado suma lo pasado y proyecta lo que falta', async () => {
  await page.evaluate(() => { objFijar('2026-T4', {ventas: '30000', resultado: '20000'}); objFijar('2026', {ventas: '100000', resultado: '20000'}); });
  const q = await prog('2026-T4'), a = await prog('2026');
  assert.equal(q.dias.total, 92); assert.equal(q.dias.transcurridos, 15);
  assert.ok(cerca(q.filas.ventas.valor, 6000) && cerca(q.filas.ventas.proyeccion, 6000 * 92 / 15, 0.01) && q.filas.ventas.estado === 'ok', JSON.stringify(q.filas.ventas));
  assert.ok(cerca(q.filas.resultado.proyeccion, 3 * 7180) && q.filas.resultado.estado === 'ok', JSON.stringify(q.filas.resultado));
  assert.equal(a.dias.total, 365); assert.equal(a.dias.transcurridos, 288);
  assert.ok(cerca(a.filas.ventas.valor, 8000) && cerca(a.filas.ventas.proyeccion, 8000 * 365 / 288, 0.01) && a.filas.ventas.estado === 'rojo', JSON.stringify(a.filas.ventas));
  assert.ok(cerca(a.filas.resultado.proyeccion, -100 + 3 * 7180) && a.filas.resultado.estado === 'ok', JSON.stringify(a.filas.resultado));
});
await caso('Periodo ya cerrado: se juzga lo REALIDAD sin proyectar (septiembre: ventas 2.000 de 2.000 = en camino; resultado −100 con objetivo 0 = por debajo). Futuro: sin datos', async () => {
  await page.evaluate(() => { objFijar('2026-09', {ventas: '2000', resultado: '0'}); objFijar('2026-12', {ventas: '5000', foodCost: '30'}); });
  const s = await prog('2026-09'), d = await prog('2026-12');
  assert.equal(s.filas.ventas.estado, 'ok'); assert.ok(cerca(s.filas.ventas.pct, 100));
  assert.equal(s.filas.resultado.estado, 'rojo'); assert.equal(s.filas.resultado.pct, null);
  assert.equal(d.dias.transcurridos, 0); assert.equal(d.filas.ventas.estado, 'sd'); assert.equal(d.filas.foodCost.estado, 'sd'); assert.equal(d.filas.ventas.proyeccion, null);
});
await caso('Con menos de 3 días de periodo no se juzga («pocos días»): el 2/10 un mal arranque no es una tendencia', async () => {
  await ahora('2026-10-02T12:00:00');
  const p = await prog('2026-10');
  ['ventas', 'tickets', 'foodCost', 'resultado'].forEach(k => assert.equal(p.filas[k].estado, 'pocos', k + ': ' + p.filas[k].estado));
  await ahora('2026-10-15T12:00:00');
});
await caso('Food cost: bajo el tope = verde; hasta 2 puntos por encima = ámbar; más = rojo', async () => {
  const est = await page.evaluate(() => [26, 28.0, 30, 31.5, 33].map(tope => { objFijar('2026-10', {foodCost: String(tope)}); return objProgreso('2026-10').filas.find(f => f.k === 'foodCost').estado; }));
  // el food cost real es 30 %: tope 26 → +4 rojo; 28 → +2 ámbar; 30 → ok; 31,5 → ok; 33 → ok
  assert.deepEqual(est, ['rojo', 'amb', 'ok', 'ok', 'ok']);
  await page.evaluate(() => objFijar('2026-10', {foodCost: '28'}));
});

/* ── Pantalla: Gestión Económica › Ventas ── */
await caso('Gestión Económica › Ventas enseña la tarjeta «Objetivos» del mes con sus cuatro filas, su % y su estado en texto', async () => {
  await page.evaluate(() => { currentFolder = 'gestion'; ownerUnlocked = true; navigate('economia'); GE.tab('ventas'); }); await w(900);
  const filas = await page.evaluate(() => [...document.querySelectorAll('#ge-objetivos .ob-fila')].map(f => ({k: f.dataset.k, txt: f.innerText.replace(/\s+/g, ' ').trim(), cls: f.className})));
  assert.deepEqual(filas.map(f => f.k), ['ventas', 'resultado', 'foodCost', 'tickets']);
  const v = filas[0]; assert.match(v.txt, /6\.000,00 € de 12\.000,00 €/); assert.match(v.txt, /50 %/); assert.match(v.txt, /En camino/i); assert.match(v.txt, /Ritmo previsto: 12\.400,00 €/);
  assert.match(filas[2].txt, /Llevas 30 % · tope 28 %/); assert.match(filas[2].txt, /Justo/i);
  assert.match(filas[3].txt, /3 de 8/); assert.match(filas[3].txt, /Por debajo/i);
  assert.ok(/ob-ok/.test(v.cls) && /ob-rojo/.test(filas[3].cls));
  assert.match(await page.evaluate(() => document.querySelector('#ge-objetivos').innerText), /Día 15 de 31/);
});
await caso('«Fijar objetivos» abre la ventana con lo guardado; guardar cambia las filas; el food cost sugiere el objetivo de Tesorería', async () => {
  await page.evaluate(() => GE.objEditar()); await w(300);
  const ini = await page.evaluate(() => ({v: document.getElementById('ob-f-ventas').value, fc: document.getElementById('ob-f-foodCost').value, ph: document.getElementById('ob-f-foodCost').placeholder, t: document.getElementById('ob-f-tickets').value}));
  assert.equal(ini.v, '12000'); assert.equal(ini.fc, '28'); assert.equal(ini.ph, String(await page.evaluate(() => geFoodCostObjPct()))); assert.equal(ini.t, '8');
  await page.evaluate(() => { document.getElementById('ob-f-ventas').value = '10000'; document.getElementById('ob-f-tickets').value = ''; GE.objGuardar(); }); await w(500);
  const o = await page.evaluate(() => DB.ge.objetivos['2026-10']);
  assert.deepEqual(o, {ventas: 10000, resultado: 7500, foodCost: 28});
  const ks = await page.evaluate(() => [...document.querySelectorAll('#ge-objetivos .ob-fila')].map(f => f.dataset.k));
  assert.deepEqual(ks, ['ventas', 'resultado', 'foodCost']);
  // un food cost fuera de rango no se guarda
  await page.evaluate(() => { GE.objEditar(); document.getElementById('ob-f-foodCost').value = '150'; GE.objGuardar(); });
  assert.equal(await page.evaluate(() => DB.ge.objetivos['2026-10'].foodCost), 28); await page.evaluate(() => closeModal());
});
await caso('«Quitar objetivo» (⋯) borra solo ese; con el último la tarjeta dice que no hay y la clave desaparece', async () => {
  await page.evaluate(() => { GE.objQuitar('resultado'); GE.objQuitar('foodCost'); }); await w(300);
  assert.deepEqual(await page.evaluate(() => Object.keys(DB.ge.objetivos['2026-10'])), ['ventas']);
  await page.evaluate(() => GE.objQuitar('ventas')); await w(300);
  assert.ok(!(await page.evaluate(() => '2026-10' in DB.ge.objetivos)));
  assert.match(await page.evaluate(() => document.querySelector('#ge-objetivos').innerText), /Sin objetivos para/);
});
await caso('Trimestre y año: los botones cambian de periodo, con flechas; el trimestre muestra «4.º trimestre 2026»', async () => {
  await page.evaluate(() => { objFijar('2026-10', {ventas: '12000', resultado: '7500', foodCost: '28', tickets: '8'}); saveDB(); GE.objSetGran('t'); }); await w(300);
  let t = await page.evaluate(() => document.querySelector('#ge-objetivos').innerText.replace(/\s+/g, ' '));
  assert.match(t, /4\.º trimestre 2026/i); assert.match(t, /Día 15 de 92/); assert.match(t, /30\.000,00 €/);
  await page.evaluate(() => GE.objTrimestrePaso(-1)); await w(200);
  assert.match(await page.evaluate(() => document.querySelector('#ge-objetivos').innerText), /3\.º trimestre 2026/i);
  await page.evaluate(() => { GE.objTrimestrePaso(1); GE.objSetGran('a'); }); await w(300);
  t = await page.evaluate(() => document.querySelector('#ge-objetivos').innerText); assert.match(t, /Día 288 de 365/);
  await page.evaluate(() => GE.objSetGran('m'));
});

/* ── Panel de Control ── */
await caso('Panel de Control: resumen con el mes, el trimestre y el año en curso, con sus semáforos; sin objetivos, el propietario ve el acceso para fijarlos', async () => {
  await page.evaluate(() => navigate('dashboard')); await w(900);
  const g = await page.evaluate(() => [...document.querySelectorAll('#dp-objetivos .ob-grupo')].map(x => ({t: x.querySelector('.ob-grupo-t').innerText.replace(/\s+/g, ' '), n: x.querySelectorAll('.ob-fila').length})));
  assert.equal(g.length, 3, JSON.stringify(g)); assert.match(g[0].t, /octubre 2026/i); assert.match(g[1].t, /4\.º trimestre 2026/); assert.match(g[2].t, /^2026/);
  assert.deepEqual(g.map(x => x.n), [4, 2, 2]);
  const est = await page.evaluate(() => [...document.querySelectorAll('#dp-objetivos .ob-grupo:first-child .ob-fila .gf-chip')].map(c => c.innerText.trim()));
  assert.deepEqual(est.map(x => x.toLowerCase()), ['en camino', 'justo', 'justo', 'por debajo']);
  await page.evaluate(() => { DB.ge.objetivos = {}; renderDashboard(); }); await w(500);
  const vacio = await page.evaluate(() => document.getElementById('dp-objetivos').innerText);
  assert.match(vacio, /Fijar objetivos/);
  await page.evaluate(() => document.querySelector('#dp-objetivos button').click()); await w(700);
  assert.equal(await page.evaluate(() => !!document.querySelector('#view-economia.active') && !!document.querySelector('#ge-ventas.active')), true, 'el botón debe llevar a Gestión › Ventas');
  await page.evaluate(() => { objFijar('2026-10', {ventas: '12000', resultado: '7500', foodCost: '28', tickets: '8'}); saveDB(); });
});

/* ── Móvil: cinco anchos, sin desborde y con objetivos táctiles ── */
for(const ancho of [320, 360, 390, 412, 430]){
  await caso(`Móvil ${ancho}: la tarjeta de objetivos no se sale de la pantalla, no parte palabras y sus botones miden ≥ 36 px (el mínimo de móvil de la app)`, async () => {
    await page.setViewport({width: ancho, height: 800});
    await page.evaluate(() => { navigate('economia'); GE.tab('ventas'); GE.objSetGran('m'); }); await w(700);
    const r = await page.evaluate(() => {
      const c = document.querySelector('#ge-objetivos .ob-card'); const cr = c.getBoundingClientRect();
      const malos = [];
      c.querySelectorAll('button, .ob-etq').forEach(b => { const q = b.getBoundingClientRect(); if(q.width && q.height && (q.height < 36 || q.width < 36)) malos.push((b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 20) + ' ' + Math.round(q.width) + 'x' + Math.round(q.height)); });
      let partidas = 0;
      // un Range por cada nodo de texto (getClientRects da un rectángulo por línea): más líneas que palabras = una palabra partida
      c.querySelectorAll('.ob-rot, .ob-lleva, .ob-pct, .ob-ritmo, .gf-chip, .ob-etq, .btn').forEach(el => el.childNodes.forEach(n => { if(n.nodeType !== 3 || !n.textContent.trim()) return; const rg = document.createRange(); rg.selectNodeContents(n); const lineas = new Set([...rg.getClientRects()].map(q => Math.round(q.top))).size; if(lineas > n.textContent.trim().split(/\s+/).length) partidas++; }));
      const fuente = Math.min(...[...c.querySelectorAll('*')].filter(e => e.childNodes.length && [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())).map(e => parseFloat(getComputedStyle(e).fontSize)));
      return {alto: Math.round(cr.height), nb: c.querySelectorAll('button').length, desborde: document.documentElement.scrollWidth - innerWidth, izq: Math.round(cr.left), der: Math.round(cr.right), ancho: innerWidth, malos, partidas, fuente};
    });
    assert.ok(r.alto > 250 && r.nb >= 8, 'la tarjeta debe verse ABIERTA en móvil (si no, no se mide nada): ' + JSON.stringify({alto: r.alto, nb: r.nb}));
    assert.ok(r.desborde <= 0, 'scroll horizontal: ' + r.desborde); assert.ok(r.izq >= 0 && r.der <= r.ancho + 0.5, JSON.stringify(r));
    assert.deepEqual(r.malos, [], 'objetivos táctiles: ' + r.malos.join(', ')); assert.equal(r.partidas, 0, 'palabras partidas'); assert.ok(r.fuente >= 11, 'letra ' + r.fuente);
    await page.evaluate(() => GE.objSetGran('t')); await w(250);
    const d2 = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); assert.ok(d2 <= 0, 'trimestre: scroll horizontal ' + d2);
    await page.evaluate(() => { GE.objEditar(); }); await w(300);
    const m = await page.evaluate(() => { const b = document.querySelector('#modal-box') || document.querySelector('.modal'); const q = b.getBoundingClientRect(); return {l: q.left, r: q.right, w: innerWidth, campos: [...b.querySelectorAll('input')].map(i => parseFloat(getComputedStyle(i).fontSize))}; });
    assert.ok(m.l >= -0.5 && m.r <= m.w + 0.5, 'ventana cortada ' + JSON.stringify(m)); assert.ok(m.campos.every(f => f >= 16), 'campos < 16 px: ' + m.campos);
    await page.evaluate(() => { closeModal(); GE.objSetGran('m'); });
  });
}
await page.setViewport({width: 1280, height: 900});
await caso('Sin errores de página', async () => { assert.deepEqual(page.errs, []); });

await browser.close();
console.log(fallos ? `\n${fallos} fallo(s)` : '\nTodo bien: objetivos por periodo');
process.exit(fallos ? 1 : 0);
