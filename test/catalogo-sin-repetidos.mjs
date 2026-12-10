// GG-123: el catálogo de materia prima sembrado no se repite.
// Causa real: no había nombres repetidos DENTRO del catálogo, sino que cada aparato que abría el negocio por
// primera vez sembraba sus 269 artículos con ids al azar y la fusión por id (mergeArraysById, que se queda con todo)
// los sumaba a los de la nube: el catálogo entero repetido una vez por aparato. Ahora los ids son deterministas.
// Además, Mega Lista avisa de «Posibles duplicados» y los fusiona con confirmación sin perder precios, stock ni recetas.
// Puerto: PUERTO (por defecto 8950). Sirve el repo con `python3 -m http.server`.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const PUERTO = process.env.PUERTO || '8950';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox'], protocolTimeout:30000});
let fallos = 0;
async function caso(nombre, fn){
  try{ await fn(); console.log('✅ ' + nombre); }
  catch(e){ fallos++; console.log('❌ ' + nombre + '\n   ⤷ ' + e.message); }
}
const esperar = ms => new Promise(r => setTimeout(r, ms));

const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PUERTO}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'CATREP001');
await page.reload({waitUntil:'domcontentloaded'});
await esperar(2200);
await page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
});
const q = (fn, ...a) => page.evaluate(fn, ...a);

for(const lang of ['es', 'ca', 'en']){
  await caso(`La siembra no trae nombres repetidos en ${lang} (cocina y sala, mismo nombre sin acentos ni mayúsculas)`, async () => {
    const r = await q(l => {
      localStorage.setItem(LANG_LS, l);
      const out = {};
      ['cocina', 'sala'].forEach(area => {
        const s = buildBaseIngredientsSeed(area, 1);
        const cuenta = {};
        s.ingredients.forEach(i => { const k = ingNombreClave(i.name, true) + '|' + i.unit; cuenta[k] = (cuenta[k] || 0) + 1; });
        out[area] = {n: s.ingredients.length, repetidos: Object.entries(cuenta).filter(([, n]) => n > 1).map(([k]) => k),
          posibles: megalistaDuplicados(s.ingredients).length};
      });
      return out;
    }, lang);
    for(const area of ['cocina', 'sala']){
      assert.ok(r[area].n > 50, `${area}: la siembra tiene artículos`);
      assert.deepEqual(r[area].repetidos, [], `${area}: repetidos ${r[area].repetidos}`);
      assert.equal(r[area].posibles, 0, `${area}: la detección no marca nada en una siembra limpia`);
    }
  });
}
await q(() => localStorage.setItem(LANG_LS, 'es'));

await caso('Dos aparatos que siembran por separado y sincronizan NO duplican el catálogo (los ids de la siembra son los mismos)', async () => {
  const r = await q(() => {
    // Aparato A y aparato B abren el negocio por primera vez en momentos distintos.
    const a = [...buildBaseIngredientsSeed('cocina', 111).ingredients, ...buildBaseIngredientsSeed('sala', 222).ingredients];
    const b = [...buildBaseIngredientsSeed('cocina', 999999).ingredients, ...buildBaseIngredientsSeed('sala', 888888).ingredients];
    const fusion = mergeArraysById(a, b);
    return {a: a.length, fusion: fusion.length, ids: new Set(fusion.map(i => i.id)).size};
  });
  assert.equal(r.fusion, r.a, `la fusión de dos siembras debe quedarse en ${r.a} y salió ${r.fusion}`);
  assert.equal(r.ids, r.a);
});

await caso('Sembrar dos veces da exactamente los mismos ids y no chocan cocina con sala', async () => {
  const r = await q(() => {
    const ids = x => x.ingredients.map(i => i.id).join(',');
    const c1 = buildBaseIngredientsSeed('cocina', 5), c2 = buildBaseIngredientsSeed('cocina', 77);
    const s1 = buildBaseIngredientsSeed('sala', 5);
    const todos = [...c1.ingredients, ...s1.ingredients].map(i => i.id);
    return {iguales: ids(c1) === ids(c2), unicos: new Set(todos).size === todos.length,
      pequeno: todos.every(id => id < 1e15), stock: Object.keys(c1.stock).length === c1.ingredients.length};
  });
  assert.ok(r.iguales, 'mismos ids en dos siembras'); assert.ok(r.unicos, 'sin choques entre áreas');
  assert.ok(r.pequeno, 'por debajo de los ids de genId()'); assert.ok(r.stock, 'stock por cada artículo');
});

await caso('Un negocio con repetidos ve «Posibles duplicados» en Mega Lista (solo los de nombre y unidad iguales)', async () => {
  await q(() => {
    DB.providers = [{id:1, nombre:'Verduras Ca la Rosa', area:'cocina'}];
    DB.ingredients = [
      {id:101, name:'Ajo', category:'Verduras', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'cocina'},
      {id:102, name:'ajo ', category:'Verduras', unit:'kg', supplier:'Verduras Ca la Rosa', price:0.9, packQty:1, packPrice:0.9, iva:4, allergens:[], area:'cocina'},
      {id:103, name:'Ajo', category:'Verduras', unit:'ud', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'cocina'},   // otra unidad: NO es repetido
      {id:104, name:'Atún en aceite (lata)', category:'Conservas', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:['Pescado'], area:'cocina'},
      {id:105, name:'Atún en aceite', category:'Conservas', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'cocina'},
      {id:106, name:'Tomate', category:'Verduras', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'cocina'},
      {id:107, name:'Ajo', category:'Verduras', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'sala'},         // otra área: NO
    ];
    DB.stock = {101:{qty:2, min:1}, 102:{qty:3, min:5}, 104:{qty:1, min:0}, 105:{qty:4, min:2}};
    DB.recipes = [{id:900, name:'Sofrito', area:'cocina', ingredients:[{type:'ingredient', ingredientId:101, qty:50, merma:0}, {type:'ingredient', ingredientId:106, qty:10, merma:0}]}];
    DB.purchaseOrders = [{id:800, supplier:'Verduras Ca la Rosa', estado:'BORRADOR', date:'2026-01-01', items:[{ingredientId:101, cantidad:3, cantidadRecibida:null}]}];
    DB.preciosHistorial = [{ingredientId:101, fecha:'2026-01-01', antes:1, despues:1.2, pct:20, unidad:'kg'}];
    DB.mermas = [{id:700, tipo:'ing', refId:101, qty:1, name:'Ajo', area:'cocina'}];
    DB.stockLog = [{id:701, type:'ing', refId:101, name:'Ajo', before:0, after:2, area:'cocina'}];
    saveDB(); currentFolder = 'cocina'; navigate('megalista');
  });
  await esperar(500);
  const r = await q(() => ({
    aviso: !!document.querySelector('.ml-duplicados'),
    grupos: megalistaDuplicados(DB.ingredients.filter(i => (i.area||'cocina') === 'cocina')).map(g => g.map(i => i.id)),
  }));
  assert.ok(r.aviso, 'aparece el aviso de posibles duplicados');
  assert.equal(r.grupos.length, 2, 'dos grupos: Ajo (kg) y Atún en aceite');
  const ajo = r.grupos.find(g => g.includes(101));
  assert.deepEqual([...ajo].sort(), [101, 102], 'Ajo kg de cocina: 101 y 102; ni la otra unidad ni la otra área');
  assert.equal(ajo[0], 101, 'se conserva el que se USA en recetas y pedidos');
});

await caso('Fusionar conserva datos: precio y proveedor del repetido, stock sumado y recetas, pedidos, historial y mermas reenlazados', async () => {
  const r = await q(() => {
    const grupos = megalistaDuplicados(DB.ingredients.filter(i => (i.area||'cocina') === 'cocina'));
    const ajo = grupos.find(g => g.some(i => i.id === 101));
    const n = megalistaFusionarGrupo(ajo[0].id, ajo.slice(1).map(i => i.id));
    const k = getIngredient(101);
    return {
      n, existe102: !!getIngredient(102), k: {price: k.price, packPrice: k.packPrice, supplier: k.supplier, iva: k.iva},
      stock: DB.stock[101], stock102: DB.stock[102],
      rec: DB.recipes[0].ingredients.map(l => l.ingredientId), ped: DB.purchaseOrders[0].items[0].ingredientId,
      hist: DB.preciosHistorial[0].ingredientId, merma: DB.mermas[0].refId, log: DB.stockLog[0].refId,
      papelera: (DB.trash || []).filter(x => x.type === 'ingredient').map(x => x.item.id),
      sala: !!getIngredient(107), otraUnidad: !!getIngredient(103),
    };
  });
  assert.equal(r.n, 1);
  assert.equal(r.existe102, false, 'el repetido desaparece de la lista');
  assert.deepEqual(r.k, {price:0.9, packPrice:0.9, supplier:'Verduras Ca la Rosa', iva:4}, 'hereda precio, proveedor e IVA que le faltaban');
  assert.deepEqual(r.stock, {qty:5, min:5}, 'existencias sumadas y mínimo mayor');
  assert.equal(r.stock102, undefined);
  assert.deepEqual(r.rec, [101, 106]); assert.equal(r.ped, 101); assert.equal(r.hist, 101); assert.equal(r.merma, 101); assert.equal(r.log, 101);
  assert.deepEqual(r.papelera, [102], 'el repetido va a la papelera, recuperable');
  assert.ok(r.sala && r.otraUnidad, 'lo que no era repetido no se toca');
});

await caso('Fusionar apuntando una receta al repetido: la receta pasa al conservado', async () => {
  const r = await q(() => {
    DB.recipes.push({id:901, name:'Ali-oli', area:'cocina', ingredients:[{type:'ingredient', ingredientId:105, qty:5, merma:0}]});
    megalistaFusionarGrupo(104, [105]);
    return {rec: DB.recipes[1].ingredients[0].ingredientId, stock: DB.stock[104], existe: !!getIngredient(105), alerg: getIngredient(104).allergens};
  });
  assert.equal(r.rec, 104); assert.deepEqual(r.stock, {qty:5, min:2}); assert.equal(r.existe, false); assert.deepEqual(r.alerg, ['Pescado']);
});

await caso('Tras fusionar ya no queda el aviso y el empleado sin permiso de edición no lo ve', async () => {
  await q(() => { renderMegalista(); });
  const sin = await q(() => !document.querySelector('.ml-duplicados'));
  assert.ok(sin, 'sin duplicados no hay aviso');
  const r = await q(() => {
    DB.ingredients.push({id:201, name:'Sal', category:'Despensa', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'cocina'},
                        {id:202, name:'Sal', category:'Despensa', unit:'kg', supplier:'', price:0, packQty:1, packPrice:0, allergens:[], area:'cocina'});
    renderMegalista();
    const propietario = !!document.querySelector('.ml-duplicados');
    const orig = megalistaPuedeEditar; window.megalistaPuedeEditar = () => false;
    renderMegalista();
    const empleado = !!document.querySelector('.ml-duplicados');
    window.megalistaPuedeEditar = orig;
    return {propietario, empleado};
  });
  assert.ok(r.propietario, 'el propietario ve el aviso'); assert.equal(r.empleado, false, 'sin permiso de edición no se enseña');
});

await browser.close();
console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ los casos del catálogo sin repetidos pasaron');
process.exit(fallos ? 1 : 0);
