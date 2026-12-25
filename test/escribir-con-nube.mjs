// 25/12. UN CAMBIO DE OTRO APARATO NO BORRA LO QUE SE ESTÁ ESCRIBIENDO. Cada bloque que llega de la nube repinta la pantalla entera: 48 de 98 campos perdían lo tecleado
// (el precio de un plato, la temperatura de una cámara, el nombre del negocio, el cuestionario del Plan 360…) y 74 el foco, así que en el móvil se cerraba el teclado.
// Recorre TODAS las pantallas y pestañas con campos: teclea de verdad, hace llegar un cambio remoto y mira que lo escrito y el foco sigan ahí. Una pantalla nueva entra sola.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const nav = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox'], headless:true, protocolTimeout: 60000});
let fallos = 0; async function caso(n, fn){ try{ const d = await fn(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esp = ms => new Promise(r => setTimeout(r, ms));
const p = await nav.newPage(); await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: 1280, height: 900});
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.dismiss().catch(() => {}));
await p.setRequestInterception(true); p.on('request', r => /localhost|127\.0\.0\.1|^data:|^blob:/.test(r.url()) ? r.continue() : r.abort());
await p.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'});
await p.evaluate(() => { localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'ESCRIBE01', tenantId: ggBizTenantId('ESCRIBE01')})); localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()})); localStorage.setItem('gastrogoan_owner_pass_prompted','1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10)); });
await p.reload({waitUntil:'domcontentloaded'}); await esp(1800);
await p.evaluate(async () => {
  await dbReadyPromise; const x = await (await fetch('/dist/ggburger.json')).json(), d = x.data || x.db || x.DB || x; Object.keys(d).forEach(k => { DB[k] = d[k]; });
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, plan360:true, plan360WelcomeShown:true, plan360StartDate: addDaysStr(todayStr(), -8)});
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  ensurePlan360Program(); DB.business.plan360Contract = Object.assign({}, DB.business.plan360Contract, {precio:'950', formaPago:'Transferencia'}); DB.business.plan360Coach = {nombre:'Coach', dni:'00000000T', domicilio:'C', iban:'ES00', email:'c@example.test', telefono:'600000000'};
  areaUnlocked.cocina = areaUnlocked.sala = areaUnlocked.gestion = true; editUnlocked = true; document.body.classList.add('edit-unlocked', 'owner-session');
  if(!lastSyncedSnapshot) lastSyncedSnapshot = {};
  window.__guardados = 0; window.saveDB = () => { window.__guardados++; };
  window.__limpio = () => { try{ closeModal(); }catch(e){} document.getElementById('gg-salida-sobre')?.remove(); GG_G_CAMPOS.clear(); if(typeof GG_ESC_TOCADOS !== 'undefined') GG_ESC_TOCADOS.clear(); document.querySelectorAll('[data-gg-a-medias]').forEach(e => e.removeAttribute('data-gg-a-medias'));
    Object.values(ggEditores).forEach(e => { try{ if(e.sucio()) e.descartar(); }catch(_){ } }); };
  window.__campos = () => [...document.querySelector('.view.active').querySelectorAll('input,textarea')].filter(e => { const q = e.getBoundingClientRect(); return q.width > 4 && q.height > 4 && !e.disabled && !e.readOnly && !['checkbox','radio','file','range','color','button','submit','date','time','month','hidden'].includes(e.type); });
  window.__clave = e => e.id || (e.placeholder + '|' + (e.getAttribute('oninput') || '') + '|' + (e.getAttribute('onchange') || ''));
});
const ir = (f, v, x = '') => `currentFolder='${f}';navigate('${v}');${x}`;
const PANTALLAS = [];
for(const [f, vs] of [['cocina', 'megalista proveedores escandallo fichas carta stock pedidos limpieza idr comandascocina'], ['sala', 'carta tpv clientes reservas promocion limpieza'], ['gestion', 'dashboard economia horarios distribucion minegocio manual']]) vs.split(' ').forEach(v => PANTALLAS.push([f + ' · ' + v, ir(f, v), true]));
PANTALLAS.push(['hoja de un plato', ir('cocina', 'escandallo', 'openRecipeModal(DB.recipes.find(r => !r.isBase).id)')], ['ficha técnica', ir('cocina', 'fichas', 'openFichaModal(null, DB.recipes.find(r => !r.isBase).id)')],
  ['editor de carta', ir('cocina', 'carta', 'openCarta(DB.cartas[0].id)')], ['editor de menú', ir('cocina', 'carta', "setOfertaTab('menu');newMenu()")], ['novedades', ir('sala', 'promocion', "nvVista='nueva';setPromoTab('novedades')")],
  ['Plan 360 · cuestionario', ir('gestion', 'plan360', 'renderPlan360Questionnaire()')], ['Plan 360 · contrato', ir('gestion', 'plan360', 'renderPlan360Contract()')], ['Plan 360 · objetivos', ir('gestion', 'plan360', 'renderPlan360Objectives(2)')], ['Plan 360 · un día', ir('gestion', 'plan360', 'renderPlan360DayDetail(9)')]);

let probados = 0; const mal = [], vistos = new Set();
async function mirar(nombre, abrir){
  const err = await p.evaluate(a => { __limpio(); try{ eval(a); }catch(e){ return e.message; } return ''; }, abrir);
  assert.equal(err, '', nombre + ': ' + err); await esp(200);
  const claves = await p.evaluate(() => document.querySelector('#modal-overlay.active') ? [] : [...new Set(__campos().map(__clave))]);
  for(const c of claves.slice(0, 8)){
    const tipo = nombre.split(' ')[0] + c.replace(/\d+/g, '#'); if(vistos.has(tipo)) continue; vistos.add(tipo);
    const ok = await p.evaluate(({a, c}) => { __limpio(); eval(a); return new Promise(r => setTimeout(() => { const e = __campos().find(x => __clave(x) === c); if(!e) return r(false); e.scrollIntoView({block:'center'}); e.focus(); r(true); }, 160)); }, {a: abrir, c});
    if(!ok) continue; await p.keyboard.type('7'); await esp(30);
    const antes = await p.evaluate(() => document.activeElement.value);
    await p.evaluate(() => repintarTrasCambioRemoto()); await esp(40);
    const d = await p.evaluate(c => { const e = __campos().find(x => __clave(x) === c); return {v: e ? e.value : '(el campo ya no está)', f: !!e && document.activeElement === e}; }, c);
    probados++;
    if(d.v !== antes) mal.push(`${nombre} · ${c.slice(0, 50)}: «${String(antes).slice(0, 20)}» → «${String(d.v).slice(0, 25)}»`); else if(!d.f) mal.push(`${nombre} · ${c.slice(0, 50)}: pierde el foco`);
  }
}
await caso('En ninguna pantalla se pierde lo que se escribe ni el foco al llegar un cambio de otro aparato', async () => {
  for(const [n, a, conPestanas] of PANTALLAS){
    await mirar(n, a); if(!conPestanas) continue;
    const pest = await p.evaluate(a => { __limpio(); eval(a); return new Promise(ok => setTimeout(() => ok([...new Set([...document.querySelectorAll('.view.active [onclick]')].map(b => b.getAttribute('onclick')).filter(o => /^(set\w*Tab|GE\.tab)\(/.test(o)))]), 200)); }, a);
    for(const t of pest) await mirar(n + ' ' + t, a + t);
  }
  assert.ok(probados >= 60, 'solo se han probado ' + probados + ' campos: el recorrido no está entrando en las pantallas');
  assert.deepEqual(mal, [], '\n     ' + mal.join('\n     ')); return probados + ' campos';
});
const abre = a => p.evaluate(a => { __limpio(); eval(a); return new Promise(r => setTimeout(r, 200)); }, a);
await caso('Mi Negocio: lo escrito se guarda al salir del campo aunque la pantalla se haya repintado, y sin pisar lo que cambió el otro aparato', async () => {
  await abre(ir('gestion', 'minegocio')); await p.evaluate(() => { const e = document.getElementById('business-name'); for(let d = e.closest('details'); d; d = d.parentElement.closest('details')) d.open = true; e.focus(); e.select(); });
  await p.keyboard.type('Bar Nuevo');
  await p.evaluate(() => { const b = JSON.parse(JSON.stringify(DB.business)); b.phone = '611222333'; lastSyncedSnapshot.business = JSON.stringify(DB.business); applyRemoteBlock('business', b); }); await esp(400);
  await p.keyboard.press('Tab'); await esp(100);
  const r = await p.evaluate(() => ({n: DB.business.name, t: DB.business.phone}));
  assert.deepEqual(r, {n: 'Bar Nuevo', t: '611222333'});
});
await caso('Un botón que se está pulsando cuando llega el cambio hace su trabajo (antes el toque se perdía)', async () => {
  await abre(ir('cocina', 'limpieza', "setLimpiezaTab('temperaturas')"));
  const q = await p.evaluate(() => { const b = [...document.querySelectorAll('.view.active [onclick]')].find(x => /^setLimpiezaTab\('plagas'\)/.test(x.getAttribute('onclick'))); b.scrollIntoView({block:'center'}); const r = b.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y + r.height / 2}; });
  await p.mouse.move(q.x, q.y); await p.mouse.down(); await p.evaluate(() => repintarTrasCambioRemoto()); await p.mouse.up(); await esp(300);
  assert.equal(await p.evaluate(() => limpiezaTab), 'plagas');
  const pintado = await p.evaluate(() => { let n = 0; const o = window.renderView; window.renderView = function(){ n++; return o.apply(this, arguments); }; repintarTrasCambioRemoto(); window.renderView = o; return n; });
  assert.equal(pintado, 1, 'tras soltar el botón la pantalla ya no se pone al día');
});
await caso('Una fila nueva a medio rellenar (código promocional) no desaparece; cuando se completa, la pantalla vuelve a ponerse al día', async () => {
  await p.evaluate(() => { DB.business.tiposServicio = {mesa:true, takeaway:true, delivery:true}; DB.business.pedidos = Object.assign({}, DB.business.pedidos, {codigos: []}); });
  await abre(ir('gestion', 'minegocio'));
  const r = await p.evaluate(async () => { pzAnadir('codigos'); const f = document.querySelector('#pz-codigos-filas .pz-fila'); f.querySelector('.pc-cod').value = 'BIENVENIDA'; pzGuardar('codigos'); repintarTrasCambioRemoto();
    const medio = [...document.querySelectorAll('#pz-codigos-filas .pc-cod')].map(x => x.value).join(); f.querySelector('.pc-val').value = '10'; pzGuardar('codigos'); document.activeElement.blur(); repintarTrasCambioRemoto();
    return {medio, sigue: f.isConnected, fin: [...document.querySelectorAll('#pz-codigos-filas .pc-cod')].map(x => x.value).join()}; });
  assert.deepEqual(r, {medio: 'BIENVENIDA', sigue: false, fin: 'BIENVENIDA'});
});
await caso('Plan 360: quien está leyendo el contrato o un día sigue ahí, no vuelve a la portada del plan; y volver a entrar en el plan abre la portada', async () => {
  await abre(ir('gestion', 'plan360', 'renderPlan360DayDetail(9)'));
  const r = await p.evaluate(() => { const t = () => document.getElementById('plan360-content').innerText.slice(0, 60); const a = t(); repintarTrasCambioRemoto(); const b = t(); renderPlan360Contract(); const c = t(); repintarTrasCambioRemoto(); const d = t(); navigate('home'); navigate('plan360'); const e = t(); renderPlan360Grid(); return {dia: a === b, contrato: c === d && c !== a, portada: e === t()}; });
  assert.deepEqual(r, {dia: true, contrato: true, portada: true});
});
await caso('Plan 360: si el coach mete un objetivo delante mientras se escribe en otro, lo escrito sigue en el suyo', async () => {
  await p.evaluate(() => { DB.business.plan360Program.find(x => x.day === 2).objectives = [{id: 1, titulo: 'Bajar mermas', prioridad: 'esencial', mediciones: []}, {id: 2, titulo: 'Subir ticket', prioridad: 'esencial', mediciones: []}]; });
  await abre(ir('gestion', 'plan360', 'renderPlan360Objectives(2)')); await p.evaluate(() => { const e = document.getElementById('p360-obj-titulo-1'); e.focus(); e.setSelectionRange(e.value.length, e.value.length); });
  await p.keyboard.type(' medio');
  const r = await p.evaluate(() => { const d = DB.business.plan360Program.find(x => x.day === 2); d.objectives.unshift({id: 3, titulo: 'Food cost', prioridad: 'prioritario', mediciones: []}); repintarTrasCambioRemoto(); return {t: [0, 1, 2].map(i => document.getElementById('p360-obj-titulo-' + i).value), foco: document.activeElement.id}; });
  assert.deepEqual(r, {t: ['Food cost', 'Bajar mermas', 'Subir ticket medio'], foco: 'p360-obj-titulo-2'});
});
await caso('Dentro de la comanda de una mesa, buscar un plato no se corta cuando cocina marca algo', async () => {
  await abre(ir('sala', 'tpv'));
  const ok = await p.evaluate(() => { const o = {id: genId(), tableId: (DB.tables[0] || {}).id, tableName: 'M1', tipo: 'mesa', status: 'abierta', items: [], createdAt: new Date().toISOString()}; DB.tpvOrders.push(o); renderTableOrderModal(o.id); return new Promise(r => setTimeout(() => { const e = [...document.querySelectorAll('#modal-box input')].find(x => x.id && x.offsetParent && !['checkbox', 'radio', 'date', 'time'].includes(x.type)); if(!e) return r(null); e.focus(); r(e.id); }, 250)); });
  if(!ok) return 'la comanda vacía no tiene ningún campo de texto con id';
  await p.keyboard.type('pa'); await p.evaluate(() => repintarTrasCambioRemoto()); await esp(60); await p.keyboard.type('n');
  assert.equal(await p.evaluate(id => document.getElementById(id).value, ok), 'pan'); return ok;
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...new Set(errs)], []));
await nav.close(); console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ escribir con la nube en marcha'); process.exit(fallos ? 1 : 0);
