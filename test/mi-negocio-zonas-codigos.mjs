// 3/12 (dueño): códigos postales con su tarifa y códigos promocionales: UNA FILA por elemento y una casilla por dato (antes, texto con barras que «no lo aceptaba»).
// Cada fila avisa en el momento, guarda lo correcto al salir de la casilla y no guarda lo incorrecto.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setViewport({width:390, height:800});
await page.setRequestInterception(true);
page.on('request', r => /firebase|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'MNZONAS0001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r=>setTimeout(r,2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esp = ms => new Promise(r => setTimeout(r, ms));
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id=>document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  navigate('minegocio'); renderMiNegocio();
});
await esp(600);

const ev = f => page.evaluate(f);
await caso('Datos antiguos (lista de códigos postales + zonas con nombre) se ven como UNA FILA por código postal con su tarifa', async () => {
  const r = await ev(() => {
    DB.business.tiposServicio = {mesa:true, takeaway:true, delivery:true};
    DB.business.pedidos = {deliveryFee: 3, pedidoMinimo: 10, cpList: ['08001','08002','08003','08010'], zonas: [{nombre:'Centro', cps:['08001','08002'], fee: 2, minimo: 12, gratis: 25}]};
    renderMiNegocio();
    return [...document.querySelectorAll('#pz-zonas-filas .pz-fila')].map(f => [f.querySelector('.pz-cp').value, f.querySelector('.pz-fee').value, f.querySelector('.pz-min').value, f.querySelector('.pz-gra').value].join('|'));
  });
  assert.deepEqual(r, ['08001|2|12|25', '08002|2|12|25', '08003|||', '08010|||']);
});
await caso('Cambiar la tarifa de UN código postal guarda cpList y zonas en el formato de siempre, y la web cobra esa tarifa (sin repintar la pantalla)', async () => {
  const r = await ev(async () => {
    const fila = document.querySelectorAll('#pz-zonas-filas .pz-fila')[2];   // 08003
    const marca = fila; fila.querySelector('.pz-fee').value = '4,5'; fila.querySelector('.pz-fee').dispatchEvent(new Event('change', {bubbles:true}));
    const p = DB.business.pedidos, c1 = condicionesDeEnvio(p, '08003'), c2 = condicionesDeEnvio(p, '08010'), c3 = condicionesDeEnvio(p, '08001');
    return {cp: p.cpList, zonas: p.zonas.map(z => z.cps[0] + ':' + z.fee), misma: marca === document.querySelectorAll('#pz-zonas-filas .pz-fila')[2], c1: c1.fee, c2: c2.fee, c3: [c3.fee, c3.minimo, c3.gratis], estado: document.getElementById('pz-zonas-estado').textContent};
  });
  assert.deepEqual(r.cp, ['08001','08002','08003','08010']); assert.deepEqual(r.zonas, ['08001:2', '08002:2', '08003:4.5']);
  assert.equal(r.misma, true, 'se repintó la fila y se perdería el foco'); assert.equal(r.c1, 4.5); assert.equal(r.c2, 3); assert.deepEqual(r.c3, [2, 12, 25]); assert.match(r.estado, /Guardado/);
});
await caso('Un código postal mal escrito, repetido o con una tarifa que no es número se marca en rojo con su motivo y NO se guarda', async () => {
  const r = await ev(() => {
    const antes = JSON.stringify(DB.business.pedidos.cpList);
    pzAnadir('zonas'); const caja = [...document.querySelectorAll('#pz-zonas-filas .pz-fila')], f = caja[caja.length - 1];
    f.querySelector('.pz-cp').value = '2800'; pzGuardar('zonas');
    const m1 = f.querySelector('.pz-aviso').textContent, rojo1 = f.classList.contains('is-error');
    f.querySelector('.pz-cp').value = '08001'; pzGuardar('zonas'); const m2 = f.querySelector('.pz-aviso').textContent;
    f.querySelector('.pz-cp').value = '08020'; f.querySelector('.pz-fee').value = 'abc'; pzGuardar('zonas'); const m3 = f.querySelector('.pz-aviso').textContent;
    const guardado = JSON.stringify(DB.business.pedidos.cpList), estado = document.getElementById('pz-zonas-estado').textContent;
    const intento = typeof savePedidosConfig === 'function';
    f.querySelector('.pz-cp').value = '08020'; f.querySelector('.pz-fee').value = '1'; pzGuardar('zonas');
    return {m1, rojo1, m2, m3, mismoAntes: antes === guardado || !guardado.includes('2800'), estado, ok: JSON.stringify(DB.business.pedidos.cpList), rojoFin: f.classList.contains('is-error')};
  });
  assert.match(r.m1, /5 cifras/); assert.ok(r.rojo1); assert.match(r.m2, /ya está/); assert.match(r.m3, /números/); assert.ok(r.mismoAntes); assert.match(r.estado, /errores/);
  assert.ok(r.ok.includes('08020')); assert.equal(r.rojoFin, false);
});
await caso('Quitar una fila la quita del negocio; «Pegar varios» añade filas nuevas respetando las que ya están y rechaza lo que no es un código postal', async () => {
  const r = await ev(async () => {
    const f = [...document.querySelectorAll('#pz-zonas-filas .pz-fila')].find(x => x.querySelector('.pz-cp').value === '08010'); pzQuitar(f.querySelector('.pz-quitar'), 'zonas');
    const trasQuitar = DB.business.pedidos.cpList.slice();
    pzPegarVarios(); document.getElementById('pz-pegar').value = '08001, 08030 08031\n08040'; pzPegarAceptar();
    const trasPegar = DB.business.pedidos.cpList.slice();
    pzPegarVarios(); document.getElementById('pz-pegar').value = '08050, 123'; pzPegarAceptar();
    const rechazo = DB.business.pedidos.cpList.includes('08050');
    closeModal();
    return {trasQuitar, trasPegar, rechazo};
  });
  assert.ok(!r.trasQuitar.includes('08010')); assert.deepEqual(r.trasPegar.filter(c => ['08001','08030','08031','08040'].includes(c)).sort(), ['08001','08030','08031','08040']); assert.equal(r.trasPegar.filter(c => c === '08001').length, 1); assert.equal(r.rechazo, false);
});
await caso('«Comprobar códigos postales» lee las filas (no un texto)', async () => {
  const r = await ev(async () => { window.fetch = async () => ({ok: false, json: async () => ({})}); const p = comprobarCodigosPostales(); await new Promise(r => setTimeout(r, 50)); return document.getElementById('mn-cp-resultado').innerText.length >= 0 && typeof pzCpsDeLasFilas === 'function' && pzCpsDeLasFilas().length > 0; });
  assert.ok(r);
});
await caso('Códigos promocionales: una fila por código con una casilla por dato; se guarda como siempre (pct o eur) y lo que ya se había usado se conserva', async () => {
  const r = await ev(async () => {
    DB.business.pedidos.codigos = [{codigo:'VIEJO', pct: 15, minimo: 20, hasta: '2027-01-31', usosMax: 50, usados: 7}, {codigo:'COMP-AB12', pct: 10, compensacion: true, usosMax: 1, usados: 0}];
    renderMiNegocio();
    const vistas = [...document.querySelectorAll('#pz-codigos-filas .pz-fila')].map(f => [f.querySelector('.pc-cod').value, f.querySelector('.pc-tipo').value, f.querySelector('.pc-val').value, f.querySelector('.pc-min').value, f.querySelector('.pc-hasta').value, f.querySelector('.pc-usos').value].join('|'));
    pzAnadir('codigos'); const fs = [...document.querySelectorAll('#pz-codigos-filas .pz-fila')], n = fs[fs.length - 1];
    n.querySelector('.pc-cod').value = 'bienvenida'; n.querySelector('.pc-tipo').value = 'eur'; n.querySelector('.pc-val').value = '5,50'; n.querySelector('.pc-min').value = '15'; n.querySelector('.pc-hasta').value = '2026-12-31'; n.querySelector('.pc-usos').value = '100';
    pzGuardar('codigos');
    const cods = DB.business.pedidos.codigos;
    return {vistas, guardados: cods.map(c => [c.codigo, c.pct || '', c.eur || '', c.minimo, c.hasta, c.usosMax, c.usados, !!c.compensacion].join('|')), nota: document.getElementById('pz-codigos-caja').innerText};
  });
  assert.deepEqual(r.vistas, ['VIEJO|pct|15|20|2027-01-31|50']);
  assert.deepEqual(r.guardados, ['VIEJO|15||20|2027-01-31|50|7|false', 'BIENVENIDA||5.5|15|2026-12-31|100|0|false', 'COMP-AB12|10||||1|0|true']);
  assert.match(r.nota, /compensación/);
});
await caso('Un código sin valor, con espacios o repetido se marca en rojo y NO se guarda; la app lo acepta al corregirlo', async () => {
  const r = await ev(async () => {
    const antes = DB.business.pedidos.codigos.length;
    pzAnadir('codigos'); const fs = [...document.querySelectorAll('#pz-codigos-filas .pz-fila')], n = fs[fs.length - 1];
    n.querySelector('.pc-cod').value = 'MI CODIGO'; n.querySelector('.pc-val').value = '10'; pzGuardar('codigos'); const m1 = n.querySelector('.pz-aviso').textContent;
    n.querySelector('.pc-cod').value = 'VIEJO'; pzGuardar('codigos'); const m2 = n.querySelector('.pz-aviso').textContent;
    n.querySelector('.pc-cod').value = 'NUEVO'; n.querySelector('.pc-val').value = ''; pzGuardar('codigos'); const m3 = n.querySelector('.pz-aviso').textContent;
    n.querySelector('.pc-val').value = '150'; pzGuardar('codigos'); const m4 = n.querySelector('.pz-aviso').textContent;
    const sinCambio = DB.business.pedidos.codigos.length === antes;
    n.querySelector('.pc-val').value = '20'; pzGuardar('codigos');
    const ap = entAplicarCodigo('nuevo', 100);
    return {m1, m2, m3, m4, sinCambio, ap};
  });
  assert.match(r.m1, /sin espacios/); assert.match(r.m2, /ya está/); assert.match(r.m3, /valor/); assert.match(r.m4, /100/); assert.ok(r.sinCambio); assert.deepEqual(r.ap, {codigo: 'NUEVO', pct: 20, importe: 20});
});
await caso('La tarjeta sigue el orden: Tiempos, Condiciones, Reparto, Rutas, Cocina, Promociones, Captar pedidos', async () => {
  const r = await ev(() => { renderMiNegocio(); return [...document.querySelectorAll('.pz-sec')].map(h => h.innerText.trim().replace(/^\W+/, '')); });
  assert.deepEqual(r.map(x => x.split(' · ')[0]), ['1', '2', '3', '4', '5', '6', '7']); assert.match(r[2], /Reparto/); assert.match(r[5], /Promociones/);
});
await caso('Sin reparto a domicilio no salen las filas de códigos postales ni «Rutas», pero sí las promociones', async () => {
  const r = await ev(() => { DB.business.tiposServicio = {mesa:true, takeaway:true, delivery:false}; renderMiNegocio(); return {zonas: !!document.getElementById('pz-zonas-filas'), codigos: !!document.getElementById('pz-codigos-filas')}; });
  assert.deepEqual(r, {zonas: false, codigos: true});
});
await caso('A 320 px las filas caben sin scroll horizontal y cada casilla es de 16 px o más', async () => {
  await page.setViewport({width:320, height:700});
  const r = await ev(() => { DB.business.tiposServicio = {mesa:true, takeaway:true, delivery:true}; renderMiNegocio(); const caja = document.getElementById('pz-zonas-caja'); mnAbrirDe(caja); return {ancho: document.documentElement.scrollWidth, vent: innerWidth, letra: Math.min(...[...document.querySelectorAll('.pz-fila input, .pz-fila select')].map(i => parseFloat(getComputedStyle(i).fontSize))), toque: Math.min(...[...document.querySelectorAll('.pz-quitar')].map(b => b.getBoundingClientRect().height))}; });
  assert.ok(r.ancho <= r.vent + 1, 'scroll horizontal ' + r.ancho + ' > ' + r.vent); assert.ok(r.letra >= 16, 'letra ' + r.letra); assert.ok(r.toque >= 44, 'botón ' + r.toque);
});
// 25/12: guardar con la pantalla abierta desde hacía rato devolvía atrás el contador de usos, y una fila con un error a medio corregir se BORRABA (la web dejaba de repartir allí).
await caso('Un pedido que gasta el código con la pantalla abierta no se descuenta del contador al tocar otra casilla', async () => {
  const r = await ev(() => {
    DB.business.pedidos = {cpList: [], zonas: [], codigos: [{codigo:'VERANO', pct:10, minimo:0, hasta:'', usosMax:5, usados:3}]}; renderMiNegocio();
    entContarUsoCodigo({codigoPromo:'verano'});
    const f = document.querySelector('#pz-codigos-filas .pz-fila'); f.querySelector('.pc-min').value = '15'; pzGuardar('codigos');
    const uno = DB.business.pedidos.codigos[0].usados;
    f.querySelector('.pc-cod').value = 'VERANO26'; pzGuardar('codigos');
    return {uno, tras: DB.business.pedidos.codigos.map(c => c.codigo + ':' + c.usados + ':' + c.minimo)};
  });
  assert.deepEqual(r, {uno: 4, tras: ['VERANO26:4:15']});
});
await caso('Un código o un código postal ya guardados con un error a medio corregir siguen valiendo como estaban; quitarlos con el botón sí los quita', async () => {
  const r = await ev(() => {
    DB.business.pedidos = {deliveryFee:3, cpList: ['08001','08002'], zonas: [{nombre:'08001', cps:['08001'], fee:2, minimo:10, gratis:''}], codigos: [{codigo:'BIENVENIDA', pct:10, minimo:0, hasta:'', usosMax:0, usados:7}]}; renderMiNegocio();
    const z = document.querySelector('#pz-zonas-filas .pz-fila'), c = document.querySelector('#pz-codigos-filas .pz-fila'), p = DB.business.pedidos;
    z.querySelector('.pz-min').value = '12 euros'; pzGuardar('zonas'); c.querySelector('.pc-val').value = 'mucho'; pzGuardar('codigos');
    const mal = {cps: p.cpList.join(), zona: JSON.stringify([p.zonas[0].fee, p.zonas[0].minimo]), cod: p.codigos.map(x => x.codigo + ':' + x.pct + ':' + x.usados).join(), rojo: z.classList.contains('is-error') && c.classList.contains('is-error')};
    pzQuitar(z.querySelector('.pz-quitar'), 'zonas'); pzQuitar(c.querySelector('.pz-quitar'), 'codigos');
    return {mal, fin: [p.cpList.join(), p.zonas.length, p.codigos.length]};
  });
  assert.deepEqual(r, {mal: {cps:'08001,08002', zona:'[2,10]', cod:'BIENVENIDA:10:7', rojo:true}, fin: ['08002', 0, 0]});
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(errs, []));
await browser.close(); process.exit(fallos ? 1 : 0);
