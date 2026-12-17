// T7 (17/12): la nota para el siguiente turno se puede marcar como LEÍDA y HECHA, y Mi puesto enseña las horas del MES. (Semilla de mi-puesto.mjs.)
// Antes: Mi puesto (31/10): Distribución del Trabajo como el mundo de cada empleado — su día, su semana, lo que lleva a cargo, su manual —
// y, sobre todo, que un empleado SOLO ve su propio panel y no puede llegar ni escribir en el de un compañero.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;

const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox'], protocolTimeout:30000});
let fallos = 0;
async function caso(nombre, fn){
  try{ await fn(); console.log('✅ ' + nombre); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ⤷ ' + e.message); }
}
const esperar = ms => new Promise(r => setTimeout(r, ms));

async function abrir(ancho){
  const page = await browser.newPage();
  await page.setViewport({width:ancho, height: ancho < 600 ? 800 : 900});
  page.erroresJs = [];
  page.on('pageerror', e => page.erroresJs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
  await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
  await page.evaluate(code => {
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login','1');
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
    localStorage.setItem('gastrogoan_owner_pass_prompted','1');
    localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
  }, 'MIPUESTO01');
  await page.reload({waitUntil:'domcontentloaded'});
  await esperar(2200);
  await page.evaluate(()=>{
    ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id=>document.getElementById(id)?.remove());
    Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
    DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
    const hoy = todayStr();
    const ayer = dateStr(new Date(Date.now() - 86400000));
    DB.employees = [
      {id:1, name:'Ana Pérez', rol:'Cocinera', color:'#2E86C1', area:'cocina', active:true, fechaAlta:'2025-01-10', pin:hashPin('1111', 'MIPUESTO01'), pinChanged:true},
      {id:2, name:'Luis Gómez', rol:'Ayudante', color:'#E74C3C', area:'cocina', active:true, fechaAlta:'2025-03-01', pin:hashPin('2222', 'MIPUESTO01'), pinChanged:true}
    ];
    DB.ingredients = []; DB.stock = {};
    DB.recipes = [{id:900, name:'Croquetas de jamón', area:'cocina', ingredients:[], steps:[]}];
    DB.fichas = [{id:910, recipeId:900, area:'cocina', pasos:[]}];
    DB.workDistribution = {
      1: {platos:['Croquetas de jamón'], produccion:{}, doneDates:{}, tareasUnicas:{}},
      2: {platos:[], produccion:{}, doneDates:{}, tareasUnicas:{}}
    };
    const idxHoy = (new Date().getDay() + 6) % 7;
    DB.workDistribution[1].produccion[idxHoy] = [{id:'t1', text:'Preparar la bechamel', bySelf:false}, {id:'t2', text:'Rebozar y freír', bySelf:false}];
    DB.workDistribution[1].tareasUnicas[hoy] = [{id:'t3', text:'Pedir harina', bySelf:false}];
    DB.workDistribution[2].tareasUnicas[hoy] = [{id:'t9', text:'TAREA DE LUIS', bySelf:false}];
    DB.turnos = [{id:1, employeeId:1, fecha:hoy, tipo:'M', entrada:'08:00', salida:'16:00'}, {id:2, employeeId:1, fecha:dateStr(new Date(Date.now() + 86400000)), tipo:'T', entrada:'16:00', salida:'23:00'}];
    DB.fichajes = [{id:1, employeeId:1, fecha:hoy, entrada:new Date(hoy + 'T08:00:00').toISOString(), salida:new Date(hoy + 'T12:00:00').toISOString()}]; DB.promos = []; DB.limpieza = {tareas:[], checksMes:{}}; DB.turnoSwapRequests = []; DB.vacationRequests = [];
    applyOwnerSessionEditRights(); document.body.classList.add('owner-session'); areaUnlocked.cocina = areaUnlocked.sala = areaUnlocked.gestion = true;
    saveDB(); currentFolder = 'cocina'; distCurrentEmployeeId = null; navigate('distribucion');
  });
  await esperar(500);
  return page;
}

const page = await abrir(1280);
const q = (fn, ...a) => page.evaluate(fn, ...a);
const estado = () => q(() => document.getElementById('dp-nota-estado')?.innerText.replace(/\s+/g, ' ').trim() || '');
await q(() => { window.currentActorName = () => 'Luis'; saveShiftHandoffNote('cocina', 'Cerrar la cámara a las 23:00'); openDistEmployee(1); });
await esperar(400);

await caso('Una nota recién escrita sale «Sin leer» y «Pendiente», y el mapa sigue siendo de textos (los aparatos con la versión anterior no se rompen)', async () => {
  const t = await estado();
  assert.match(t, /Sin leer/); assert.match(t, /Pendiente/); assert.match(t, /Marcar como leída/); assert.match(t, /Marcar como hecha/);
  assert.ok(await q(() => Object.values(DB.shiftHandoffNotes).every(v => typeof v === 'string')), 'todo texto');
});
await caso('«Marcar como leída» anota quién y a qué hora, una sola vez, y el botón desaparece', async () => {
  await q(() => shiftHandoffMarcar('cocina', 'leida')); await q(() => shiftHandoffMarcar('cocina', 'leida'));
  const t = await estado(); assert.match(t, /Leída por Luis \d\d:\d\d/); assert.ok(!/Marcar como leída/.test(t), t);
  assert.equal(await q(() => Object.keys(shiftHandoffEstado('cocina').leidas).length), 1);
});
await caso('«Marcar como hecha» → «Hecha por Luis»; «Deshacer» la devuelve a pendiente', async () => {
  await q(() => shiftHandoffMarcar('cocina', 'hecha'));
  assert.match(await estado(), /Hecha por Luis \d\d:\d\d/);
  await q(() => shiftHandoffMarcar('cocina', 'pendiente'));
  assert.match(await estado(), /Pendiente/);
});
await caso('Volver a guardar la MISMA nota conserva el estado; cambiarla lo borra (lo leído ya no es lo que dice)', async () => {
  await q(() => { shiftHandoffMarcar('cocina', 'hecha'); saveShiftHandoffNote('cocina', 'Cerrar la cámara a las 23:00'); });
  assert.ok(await q(() => !!shiftHandoffEstado('cocina').hecha), 'misma nota: sigue hecha');
  await q(() => saveShiftHandoffNote('cocina', 'Cerrar la cámara a las 22:30'));
  assert.deepEqual(await q(() => { const e = shiftHandoffEstado('cocina'); return [Object.keys(e.leidas).length, !!e.hecha]; }), [0, false]);
  await q(() => saveShiftHandoffNote('cocina', ''));
  assert.ok(await q(() => !Object.keys(DB.shiftHandoffNotes).some(k => k.includes('#estado'))), 'sin nota no queda estado huérfano');
});
await caso('Al fichar entrada, el briefing con nota la marca como leída por quien entra', async () => {
  await q(() => { window.currentActorName = () => 'Ana Pérez'; saveShiftHandoffNote('cocina', 'Pedir hielo'); showShiftBriefing(1); });
  await esperar(250);
  await q(() => document.querySelector('.modal-footer .btn-primary').click()); await esperar(200);
  assert.ok(await q(() => 'Ana Pérez' in shiftHandoffEstado('cocina').leidas), 'leída por Ana');
});
await caso('Mi puesto enseña las horas de la semana Y del mes (fichaje de hoy 08:00-12:00 = 4 h)', async () => {
  await q(() => { openDistEmployee(1); }); await esperar(400);
  const t = await q(() => [...document.querySelectorAll('.dp-cifras > div')].map(d => d.innerText.replace(/\s+/g, ' ').trim()));
  assert.ok(t.some(x => /mes|month/i.test(x) && /4h 00m/.test(x)), JSON.stringify(t));
  assert.ok(t.some(x => /semana|week/i.test(x) && /4h 00m/.test(x)), JSON.stringify(t));
});
await caso('genId nunca repite un id dentro del aparato (5.000 seguidos, mismo milisegundo incluido)', async () => {
  const r = await q(() => { const s = new Set(); for(let i = 0; i < 5000; i++) s.add(genId()); return s.size; });
  assert.equal(r, 5000);
});
await caso('Manual del puesto: la plantilla completa trae los cuatro apartados con su explicación, en cocina y en sala, sin repetir frases', async () => {
  const r = await q(() => ['cocina', 'sala'].map(a => { const L = dpManualPlantilla(a); const t = [...new Set(L.map(x => x.tipo))].sort(); return {a, n: L.length, tipos: t, conTexto: L.filter(x => x.texto).length, dup: L.length - new Set(L.map(x => x.titulo)).size, ids: new Set(L.map(x => x.id)).size === L.length}; }));
  for(const x of r){ assert.ok(x.n >= 16 && x.conTexto >= 10 && x.dup === 0 && x.ids, JSON.stringify(x)); assert.deepEqual(x.tipos, ['norma', 'nota', 'obligacion', 'responsabilidad'], JSON.stringify(x)); }
});
await caso('Sin errores de JavaScript', async () => assert.deepEqual(page.erroresJs, [], page.erroresJs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
