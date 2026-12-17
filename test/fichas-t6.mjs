// T6 (17/12): temperatura exacta a mano, conservación y detalles, y la elaboración base dentro de un plato (ver su ficha y copiar sus pasos).
// (La semilla es la de fichas.mjs.) Antes: una sola pantalla donde la ficha se crea, se lee y se edita —un documento para cocinar—, con el
// paso a paso numerado y señalizado (tiempo, temperatura y «ojo»), la producción que escala los ingredientes, tarjetas en
// la lista y un impreso a dos columnas.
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
  }, 'FICHAS001');
  await page.reload({waitUntil:'domcontentloaded'});
  await esperar(2200);
  await page.evaluate(()=>{
    ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id=>document.getElementById(id)?.remove());
    Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
    DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
    const ing = (id, name, unit, price, allergens) => ({id, name, category:'Pescados', unit, supplier:'', price, packQty:1, packPrice:price, iva:10, allergens: allergens || [], area:'cocina'});
    DB.ingredients = [ing(1,'Merluza','kg',14,['Pescado']), ing(2,'Patata','kg',1), ing(3,'Aceite','L',6)];
    DB.stock = {}; DB.cartas = [];
    DB.recipeCategories = [{name:'Pescados', area:'cocina'}, {name:'Entrantes', area:'cocina'}];
    const L = (id, qty) => ({type:'ingredient', ingredientId:id, qty, merma:0});
    DB.recipes = [
      {id:11, name:'Merluza con patata', price:19.8, priceBase:18, ivaPct:10, category:'Pescados', consumiblesPct:5, comensales:4, area:'cocina', isBase:false, ingredients:[L(1,0.8), L(3,0.1), {type:'base', baseRecipeId:12, qty:1, merma:0}]},
      {id:12, name:'Patata panadera', price:0, isBase:true, baseYield:2, baseUnit:'kg', category:'Entrantes', area:'cocina', ingredients:[L(2,2)]},
      {id:13, name:'Ensalada', price:8.8, priceBase:8, ivaPct:10, category:'Entrantes', comensales:1, area:'cocina', isBase:false, ingredients:[L(2,0.1)]},
    ];
    DB.fichas = [
      {id:1, name:'Merluza con patata', recipeId:11, comensales:4, baseComensales:4, produccion:8, tiempo:45, temp:'CALIENTE', ingredients:[],
       pasos:['Limpiar la merluza y cortar en lomos.', 'Cocer la patata en agua con sal.', 'Freír los lomos y montar.'],
       pasosDet:[{min:15}, {min:8, temp:'100 °C', aviso:'Que no se deshagan'}, {}], allergens:['Gluten'], presentation:'Lomos sobre la patata.', photo:'', area:'cocina'},
      {id:2, name:'Receta suelta de la abuela', recipeId:'', comensales:2, baseComensales:2, produccion:2, tiempo:'', temp:'AMBIENTE', ingredients:['200 g harina','2 huevos'], pasos:['Mezclar todo.'], allergens:[], presentation:'', photo:'', area:'cocina'},
      {id:3, name:'Patata panadera', recipeId:12, comensales:2, baseComensales:2, produccion:2, tiempo:30, temp:'CALIENTE', ingredients:[], pasos:['Pelar y laminar la patata.', 'Hornear 25 min a 180 °C.'], pasosDet:[{}, {min:25, aviso:'Que no se queme'}], allergens:[], presentation:'', photo:'', area:'cocina'}
    ];
    saveDB(); currentFolder = 'cocina'; fichaHoja = false; fichasFolder = null; fichasTab = 'platos'; navigate('fichas');
  });
  await esperar(500);
  return page;
}


for(const ancho of [1280, 360]){
  const page = await abrir(ancho);
  const q = (fn, ...a) => page.evaluate(fn, ...a);
  const abrirFicha = async id => { const e = await q(id => { try{ editUnlocked = true; openFichaModal(id); return null; }catch(e){ return e.stack.split('\n').slice(0,6).join(' | '); } }, id); if(e) throw new Error(e); await esperar(350); };

  await caso(`Temperatura exacta: se escribe a mano junto a la de servicio, se guarda y vuelve al abrir (${ancho}px)`, async () => {
    await abrirFicha(1);
    assert.ok(await q(() => !!document.getElementById('ficha-temp-exacta')), 'el campo existe');
    await q(() => { const e = document.getElementById('ficha-temp-exacta'); e.value = '65 °C'; e.dispatchEvent(new Event('input', {bubbles:true})); });
    assert.ok(await q(() => fiSucia()), 'cuenta como cambio sin guardar');
    await q(() => saveFicha()); await esperar(400);
    assert.equal(await q(() => DB.fichas.find(f => f.id === 1).tempExacta), '65 °C');
    await abrirFicha(1);
    assert.equal(await q(() => document.getElementById('ficha-temp-exacta').value), '65 °C');
  });

  await caso(`Conservación y detalles: campos propios, se guardan, y sin permiso de editar se leen como texto (${ancho}px)`, async () => {
    await abrirFicha(1);
    await q(() => { const c = document.getElementById('ficha-conservacion'), d = document.getElementById('ficha-detalles'); c.value = '0-4 °C, 3 días'; d.value = 'Pedir la merluza el lunes'; c.dispatchEvent(new Event('input', {bubbles:true})); });
    await q(() => saveFicha()); await esperar(400);
    const g = await q(() => { const f = DB.fichas.find(x => x.id === 1); return [f.conservacion, f.detalles]; });
    assert.deepEqual(g, ['0-4 °C, 3 días', 'Pedir la merluza el lunes']);
    await q(() => { editUnlocked = false; openFichaModal(1); }); await esperar(350);
    const t = await q(() => ({cons: document.querySelector('.fi-cons .fi-leer')?.innerText, det: document.querySelector('.fi-dets .fi-leer')?.innerText, campos: document.querySelectorAll('#ficha-conservacion, #ficha-detalles').length}));
    assert.deepEqual(t, {cons: '0-4 °C, 3 días', det: 'Pedir la merluza el lunes', campos: 0}, JSON.stringify(t));
  });

  await caso(`Elaboración base dentro de un plato: su línea lleva «ver ficha» y «copiar cómo se prepara» (${ancho}px)`, async () => {
    await abrirFicha(1);
    const r = await q(() => { const li = [...document.querySelectorAll('.fi-ings li')].find(l => /Patata panadera/.test(l.innerText)); return {hay: !!li, botones: li ? li.querySelectorAll('.fi-base-bt').length : 0, otras: [...document.querySelectorAll('.fi-ings li')].filter(l => !/Patata panadera/.test(l.innerText)).every(l => !l.querySelector('.fi-base-bt'))}; });
    assert.deepEqual(r, {hay: true, botones: 2, otras: true}, JSON.stringify(r));
  });

  await caso(`Copiar cómo se prepara: trae los pasos de la base (con su tiempo y «ojo») detrás de los del plato, marca cambios y se guarda (${ancho}px)`, async () => {
    await abrirFicha(1);
    const antes = await q(() => fichaModalState.pasos.length);
    await q(() => document.querySelector('.fi-base-bt[onclick*="fiCopiarPasosDeBase"]').click()); await esperar(350);
    const r = await q(() => ({pasos: fichaModalState.pasos.slice(-2), det: fichaModalState.pasosDet.slice(-2), n: fichaModalState.pasos.length, sucia: fiSucia(), toast: document.querySelector('.toast')?.innerText || ''}));
    assert.equal(r.n, antes + 2);
    assert.deepEqual(r.pasos, ['Patata panadera: Pelar y laminar la patata.', 'Patata panadera: Hornear 25 min a 180 °C.']);
    assert.deepEqual(r.det, [{}, {min:25, aviso:'Que no se queme'}]); assert.ok(r.sucia); assert.match(r.toast, /2 pasos copiados/);
    await q(() => saveFicha()); await esperar(400);
    assert.equal(await q(() => DB.fichas.find(f => f.id === 1).pasos.length), antes + 2);
    assert.equal(await q(() => DB.fichas.find(f => f.id === 3).pasos.length), 2, 'la ficha de la base NO cambia: se copia, no se enlaza');
  });

  await caso(`«Ver ficha» abre la ficha de la elaboración; sin ficha o sin pasos no salen los botones, y sin permiso de editar no se puede copiar (${ancho}px)`, async () => {
    await abrirFicha(1);
    await q(() => document.querySelector('.fi-base-bt[onclick*="fiAbrirFichaDeBase"]').click()); await esperar(400);
    assert.equal(await q(() => document.getElementById('ficha-name').value), 'Patata panadera');
    const sin = await q(() => { DB.fichas = DB.fichas.filter(f => f.id !== 3); return fiBaseAccionesHtml(12, false); });
    assert.equal(sin, '', 'sin ficha de la base no hay botones');
    const solo = await q(() => { DB.fichas.push({id:3, name:'Patata panadera', recipeId:12, pasos:['x'], pasosDet:[], ingredients:[], area:'cocina'}); return [fiBaseAccionesHtml(12, true).includes('fiCopiarPasosDeBase'), fiBaseAccionesHtml(12, true).includes('fiAbrirFichaDeBase')]; });
    assert.deepEqual(solo, [false, true]);
  });

  await caso(`Sin errores de JavaScript (${ancho}px)`, async () => assert.deepEqual(page.erroresJs, [], page.erroresJs.join(' | ')));
  await page.close();
}
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
