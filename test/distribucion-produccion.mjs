// 18/12 · PRODUCCIÓN en Distribución del trabajo: asignar «producir X (cantidad)» a un empleado un día o cada semana, con su receta a un toque,
// la cuenta hechas/total y la hoja de producción del día. (Semilla de mi-puesto.mjs.)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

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
  await page.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'});
  await page.evaluate(code => {
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login','1');
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
    localStorage.setItem('gastrogoan_owner_pass_prompted','1');
    localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
  }, 'PRODDIST01');
  await page.reload({waitUntil:'domcontentloaded'});
  await esperar(2200);
  await page.evaluate(()=>{
    ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id=>document.getElementById(id)?.remove());
    Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
    DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
    const hoy = todayStr();
    const ayer = dateStr(new Date(Date.now() - 86400000));
    DB.employees = [
      {id:1, name:'Ana Pérez', rol:'Cocinera', color:'#2E86C1', area:'cocina', active:true, fechaAlta:'2025-01-10', pin:hashPin('1111', 'PRODDIST01'), pinChanged:true},
      {id:2, name:'Luis Gómez', rol:'Ayudante', color:'#E74C3C', area:'cocina', active:true, fechaAlta:'2025-03-01', pin:hashPin('2222', 'PRODDIST01'), pinChanged:true}
    ];
    DB.ingredients = []; DB.stock = {};
    DB.recipes = [{id:900, name:'Croquetas de jamón', area:'cocina', ingredients:[], steps:[]}];
    DB.fichas = [{id:910, recipeId:900, area:'cocina', pasos:[]}];
    DB.cartas = [{id:1, nombre:'Carta', secciones:[{id:1, nombre:'Entrantes', platos:[{id:1, nombre:'Croquetas de jamón', precio:9.5, disponible:true}]}]}]; DB.menus = [{id:1, nombre:'Menú del día', precio:14, grupos:[]}];
    DB.recipes.push({id:901, name:'Bechamel base', area:'cocina', isBase:true, ingredients:[], steps:[]});
    DB.workDistribution = {
      1: {platos:['Croquetas de jamón'], produccion:{}, doneDates:{}, tareasUnicas:{}},
      2: {platos:[], produccion:{}, doneDates:{}, tareasUnicas:{}}
    };
    const idxHoy = (new Date().getDay() + 6) % 7;
    DB.workDistribution[1].produccion[idxHoy] = [{id:'t1', text:'Preparar la bechamel', bySelf:false}, {id:'t2', text:'Rebozar y freír', bySelf:false}];
    DB.workDistribution[1].tareasUnicas[hoy] = [{id:'t3', text:'Pedir harina', bySelf:false}];
    DB.workDistribution[2].tareasUnicas[hoy] = [{id:'t9', text:'TAREA DE LUIS', bySelf:false}];
    DB.turnos = [{id:1, employeeId:1, fecha:hoy, tipo:'M', entrada:'08:00', salida:'16:00'}, {id:2, employeeId:1, fecha:dateStr(new Date(Date.now() + 86400000)), tipo:'T', entrada:'16:00', salida:'23:00'}];
    DB.fichajes = []; DB.promos = []; DB.limpieza = {tareas:[], checksMes:{}}; DB.turnoSwapRequests = []; DB.vacationRequests = [];
    applyOwnerSessionEditRights(); document.body.classList.add('owner-session'); areaUnlocked.cocina = areaUnlocked.sala = areaUnlocked.gestion = true;
    saveDB(); currentFolder = 'cocina'; distCurrentEmployeeId = null; navigate('distribucion');
  });
  await esperar(500);
  return page;
}

await caso('El propietario asigna una producción a Ana (30 raciones de croquetas): sale en su día como tarea, con la cantidad y el botón «Receta»; cuenta en hechas/total', async () => {
  const page = await abrir(1280);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    openDistEmployee(1); await esp(500);
    const idx = (new Date().getDay() + 6) % 7; distWeekOffset = 0;
    openDistProduccion(idx); await esp(300);
    document.getElementById('dprod-tipo').value = 'elab'; distProdTipoCambia();
    const opsElab = [...document.getElementById('dprod-item').options].map(o => o.value).filter(Boolean);
    document.getElementById('dprod-tipo').value = 'plato'; distProdTipoCambia();
    const opsPlato = [...document.getElementById('dprod-item').options].map(o => o.value).filter(Boolean);
    document.getElementById('dprod-item').value = 'Croquetas de jamón'; document.getElementById('dprod-cant').value = '30'; document.getElementById('dprod-unidad').value = 'raciones';
    saveDistProduccion(idx); await esp(400);
    const hoy = todayStr(), t = DB.workDistribution[1].tareasUnicas[hoy].find(x => x.prod);
    const filas = [...document.querySelectorAll('.dp-tarea')].map(f => f.innerText.replace(/\s+/g, ' '));
    const fila = filas.find(f => /Producir/.test(f));
    const botonReceta = !!document.querySelector('.dp-tarea .btn[onclick*="distProdVerReceta"]');
    const emp = DB.employees[0], res = distResumenSemana(emp, 0), dia = res.dias.find(x => x.ds === hoy);
    return {t: t && t.prod, fila, botonReceta, total: dia.total, opsElab, opsPlato};
  });
  assert.deepEqual(r.t, {tipo: 'plato', nombre: 'Croquetas de jamón', cant: 30, unidad: 'raciones'}, JSON.stringify(r));
  assert.ok(/30/.test(r.fila) && /raciones/.test(r.fila) && r.botonReceta, JSON.stringify(r));
  assert.equal(r.total, 4, 'las 3 que había + la producción: ' + r.total);
  assert.deepEqual(r.opsPlato, ['Croquetas de jamón']); assert.deepEqual(r.opsElab, ['Bechamel base']);
  assert.deepEqual(page.erroresJs, []); await page.close();
});

await caso('Repetida cada semana: sale el mismo día de la semana siguiente; el mismo encargo dos veces no se duplica; con cantidad 0 o sin plato avisa', async () => {
  const page = await abrir(1280);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms));
    openDistEmployee(1); await esp(400);
    const idx = (new Date().getDay() + 6) % 7;
    const poner = (nombre, cant, rep) => { openDistProduccion(idx); document.getElementById('dprod-tipo').value = 'plato'; distProdTipoCambia(); const sel = document.getElementById('dprod-item'); sel.innerHTML = '<option value="Croquetas de jamón">x</option>'; sel.value = nombre; document.getElementById('dprod-cant').value = cant; document.querySelector('input[name="dprod-rep"][value="' + rep + '"]').checked = true; saveDistProduccion(idx); };
    poner('Croquetas de jamón', '20', 'semanal'); const n1 = DB.workDistribution[1].produccion[idx].filter(x => x.prod).length;
    poner('Croquetas de jamón', '20', 'semanal'); const n2 = DB.workDistribution[1].produccion[idx].filter(x => x.prod).length;
    closeModal(); poner('Croquetas de jamón', '0', 'dia'); const sin = DB.workDistribution[1].tareasUnicas[todayStr()].filter(x => x.prod).length;
    const proxima = new Date(Date.now() + 7 * 86400000), res = distTareasDelDia(DB.employees[0], dateStr(proxima), idx, proxima).filter(x => x.prodInfo).length;
    return {n1, n2, sin, res};
  });
  assert.deepEqual([r.n1, r.n2, r.sin, r.res], [1, 1, 0, 1], JSON.stringify(r));
  assert.deepEqual(page.erroresJs, []); await page.close();
});

await caso('Hoja de producción: totales del día y por persona; el empleado no la imprime; «Receta» abre la ficha', async () => {
  const page = await abrir(1280);
  const r = await page.evaluate(async () => {
    const esp = ms => new Promise(r => setTimeout(r, ms)), hoy = todayStr();
    DB.workDistribution[1].tareasUnicas[hoy].push({id: 'p1', text: 'Producir: Croquetas de jamón × 30 raciones', bySelf: false, prod: {tipo: 'plato', nombre: 'Croquetas de jamón', cant: 30, unidad: 'raciones'}});
    DB.workDistribution[2].tareasUnicas[hoy].push({id: 'p2', text: 'Producir: Croquetas de jamón × 12 raciones', bySelf: false, prod: {tipo: 'plato', nombre: 'Croquetas de jamón', cant: 12, unidad: 'raciones'}});
    const filas = distProdDelDia(hoy);
    let html = ''; const real = window.printReportWindow; window.printReportWindow = (t, h) => { html = h; };
    printHojaProduccion(hoy); window.printReportWindow = real;
    distProdVerReceta('plato', 'Croquetas de jamón'); await esp(300);
    return {n: filas.length, tot: /42 raciones/.test(html), porPersona: /Ana/.test(html) && /Luis/.test(html), receta: /Croquetas de jamón/.test(document.getElementById('modal-box').innerText)};
  });
  assert.equal(r.n, 2); assert.ok(r.tot && r.porPersona && r.receta, JSON.stringify(r));
  assert.deepEqual(page.erroresJs, []); await page.close();
});

await caso('Producción de una elaboración base hecha → suma al stock SOLO si la unidad coincide; desmarcar lo resta; con otra unidad no toca nada', async () => {
  const page = await abrir(1280);
  const r = await page.evaluate(async () => {
    const hoy = todayStr(), d = DB.workDistribution[1];   // ids NUMÉRICOS, como los de genId(): al tocar la casilla llegan como texto (con ids de texto la prueba tapaba el fallo, 25/12)
    DB.elaboraciones = [{id: 'e1', name: 'Bechamel base', category: 'Salsas', unit: 'kg', qty: 2, min: 1, area: 'cocina'}];
    d.tareasUnicas[hoy].push({id: 1700000001, text: 'Producir: Bechamel base × 5 kg', bySelf: false, prod: {tipo: 'elab', nombre: 'Bechamel base', cant: 5, unidad: 'kg'}});
    d.tareasUnicas[hoy].push({id: 1700000002, text: 'Producir: Bechamel base × 3 bandejas', bySelf: false, prod: {tipo: 'elab', nombre: 'Bechamel base', cant: 3, unidad: 'bandejas'}});
    d.tareasUnicas[hoy].push({id: 1700000003, text: 'Producir: Croquetas × 10 raciones', bySelf: false, prod: {tipo: 'plato', nombre: 'Croquetas de jamón', cant: 10, unidad: 'raciones'}});
    distCurrentEmployeeId = 1;
    const out = [];
    await toggleDistTareaDone(hoy, '1700000001', true); out.push(DB.elaboraciones[0].qty);
    await toggleDistTareaDone(hoy, '1700000001', true); out.push(DB.elaboraciones[0].qty);   // doble toque: no suma dos veces
    await toggleDistTareaDone(hoy, '1700000002', true); out.push(DB.elaboraciones[0].qty);   // otra unidad: nada
    await toggleDistTareaDone(hoy, '1700000003', true); out.push(DB.elaboraciones[0].qty);   // un plato: nada
    window.confirmModal = async () => true;
    await toggleDistTareaDone(hoy, '1700000001', false); out.push(DB.elaboraciones[0].qty);
    return out;
  });
  assert.deepEqual(r, [7, 7, 7, 7, 2], JSON.stringify(r));
  assert.deepEqual(await page.evaluate(() => DB.stockLog.filter(x => x.source === 'produccion').map(x => x.delta)), [5, -5], 'lo producido no sale en el historial de Stock');
  assert.deepEqual(page.erroresJs, []); await page.close();
});

console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
