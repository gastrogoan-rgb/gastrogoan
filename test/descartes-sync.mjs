// T6 (10/12, GG-080 y GG-081): un cambio que se DESCARTA en un conflicto de sincronización ya no se pierde en silencio.
// Un aparato, la nube SIMULADA (applyRemoteBlock con lo que «traería» la nube) y las funciones reales de fusión. Misma técnica que test/sync-tanda3.mjs.
// NO cambia quién gana (eso lo siguen cubriendo audit-active, historiales-fusion…): solo comprueba que lo descartado queda anotado y se ve.
// Puerto: PUERTO=8991 (por defecto 8950, el de la batería; para correrla a mano con otro servidor, pasar PUERTO). NEUTRALIZAR=1 apaga el arreglo y la prueba tiene que FALLAR (control negativo).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || '8950';
const NEUTRALIZAR = process.env.NEUTRALIZAR === '1';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
pag.on('pageerror', e => console.log('   pageerror:', String(e.message).slice(0, 160)));
await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
await new Promise(r => setTimeout(r, 800));
if(NEUTRALIZAR) await pag.evaluate(() => { window.descartesDeListas = () => {}; window.descartesDeBorrados = () => {}; window.descartesDeNegocio = () => {}; window.descartesDeRegistro = () => {}; });

// Deja el aparato limpio: sin registro de descartes y con la foto de «lo último sincronizado» que se le pase.
const preparar = (bloques) => pag.evaluate((b) => {
  try{ localStorage.removeItem(lsClaveDeNegocio(DESCARTES_LS)); localStorage.removeItem(AVISOS_VISTOS_LS); }catch(e){}
  descartesHuerfanos.clear();
  descartesToastSesion = false; descartesToastUltimo = 0;
  DB.borrados = undefined; delete DB.borrados;
  lastSyncedSnapshot = {};
  Object.keys(b).forEach(k => { lastSyncedSnapshot[k] = canonicalStringify(b[k]); DB[k] = JSON.parse(JSON.stringify(b[k])); });
}, bloques);
const estado = () => pag.evaluate(() => ({reg: descartesLeer(), avisos: avisoDescartes().map(a => ({id: a.id, count: a.count, warn: a.warn, label: a.label, onclick: a.onclick}))}));
const ing = (o) => Object.assign({id: 'i1', name: 'Harina', price: 1, unit: 'kg'}, o || {});

await caso('un cambio local sin subir pisado por la nube (MISMO campo) se anota con valor perdido y valor ganador, y la nube sigue ganando', async () => {
  await preparar({ingredients: [ing()]});
  const d = await pag.evaluate((l, r) => { DB.ingredients[0].price = l; applyRemoteBlock('ingredients', [r]); return {precio: DB.ingredients[0].price}; }, 2, ing({price: 3}));
  assert.equal(d.precio, 3, 'la nube debe seguir ganando (no se toca la fusión)');
  const e = await estado();
  assert.equal(e.reg.items.length, 1, JSON.stringify(e.reg));
  assert.equal(e.reg.items[0].bloque, 'ingredients'); assert.equal(e.reg.items[0].nombre, 'Harina'); assert.equal(e.reg.items[0].motivo, 'edicion');
  assert.deepEqual(e.reg.items[0].campos.map(c => [c.c, c.perdido, c.ganador]), [['price', '2', '3']]);
  assert.equal(e.avisos.length, 1); assert.equal(e.avisos[0].id, 'descartes:ingredients'); assert.equal(e.avisos[0].count, 1);
  assert.ok(/Harina/.test(e.avisos[0].label) && /otro aparato/.test(e.avisos[0].label), e.avisos[0].label);
});
await caso('GG-080 / S3: precio cambiado aquí y unidad allí (campos DISTINTOS) → gana el registro de la nube y lo perdido (el precio) queda anotado', async () => {
  await preparar({ingredients: [ing()]});
  const d = await pag.evaluate((l, r) => { DB.ingredients[0].price = l; applyRemoteBlock('ingredients', [r]); return DB.ingredients[0]; }, 5, ing({unit: 'g'}));
  assert.equal(d.unit, 'g'); assert.equal(d.price, 1, 'sigue ganando el registro de la nube entero');
  const e = await estado();
  assert.deepEqual(e.reg.items[0].campos.map(c => [c.c, c.perdido, c.ganador]), [['price', '5', '1']]);
});
await caso('la MISMA edición en los dos aparatos no se avisa (no se pierde nada)', async () => {
  await preparar({ingredients: [ing()]});
  await pag.evaluate((r) => { DB.ingredients[0].price = 4; applyRemoteBlock('ingredients', [r]); }, ing({price: 4}));
  const e = await estado();
  assert.equal(e.reg.items.length, 0, JSON.stringify(e.reg)); assert.equal(e.avisos.length, 0);
});
await caso('diferencias que son solo RUIDO (marca de tiempo, stock/contadores) no se avisan', async () => {
  await preparar({ingredients: [ing({updatedAt: '2026-12-01T10:00:00Z'})]});
  await pag.evaluate((r) => { DB.ingredients[0].updatedAt = '2026-12-09T10:00:00Z'; DB.ingredients[0].stock = 9; applyRemoteBlock('ingredients', [r]); }, ing({name: 'Harina de fuerza', updatedAt: '2026-12-08T10:00:00Z', stock: 3}));
  const e = await estado();
  assert.equal(e.reg.items.length, 0, JSON.stringify(e.reg.items));
});
await caso('sin edición local (lo de aquí = lo último sincronizado) y la nube cambia: nada que avisar', async () => {
  await preparar({ingredients: [ing()]});
  await pag.evaluate((r) => { applyRemoteBlock('ingredients', [r]); }, ing({price: 9}));
  assert.equal((await estado()).reg.items.length, 0);
});
await caso('si la nube NO tocó el registro, lo local se conserva y tampoco se avisa', async () => {
  await preparar({ingredients: [ing()]});
  const p = await pag.evaluate((r) => { DB.ingredients[0].price = 7; applyRemoteBlock('ingredients', [r]); return DB.ingredients[0].price; }, ing());
  assert.equal(p, 7); assert.equal((await estado()).reg.items.length, 0);
});
await caso('GG-081 · otro aparato borró (llega su lápida) un registro que aquí estaba editado sin subir → aviso «ganó el borrado»', async () => {
  await preparar({ingredients: [ing(), ing({id: 'i2', name: 'Sal'})]});
  const r = await pag.evaluate(() => {
    DB.ingredients[0].price = 6;
    applyRemoteBlock('ingredients', [{id: 'i2', name: 'Sal', price: 1, unit: 'kg'}]);   // la nube ya no tiene i1; aquí se conserva (sin lápida todavía)
    const antes = DB.ingredients.map(x => x.id);
    applyRemoteBlock('borrados', {'ingredients:i1': Date.now()});                      // llega la lápida
    return {antes, despues: DB.ingredients.map(x => x.id)};
  });
  assert.deepEqual(r.antes, ['i1', 'i2']); assert.deepEqual(r.despues, ['i2'], 'el borrado debe seguir ganando');
  const e = await estado();
  assert.equal(e.reg.items.length, 1, JSON.stringify(e.reg)); assert.equal(e.reg.items[0].motivo, 'borrado-otro');
  assert.deepEqual(e.reg.items[0].campos.map(c => [c.c, c.perdido, c.ganador]), [['price', '6', '(borrado)']]);
  assert.equal(e.avisos.length, 1);
});
await caso('GG-081 · la lápida ya estaba aquí y llega la lista de la nube sin ese registro: mismo aviso', async () => {
  await preparar({ingredients: [ing(), ing({id: 'i2', name: 'Sal'})]});
  await pag.evaluate(() => {
    DB.ingredients[0].name = 'Harina 0000';
    DB.borrados = {'ingredients:i1': Date.now()};
    applyRemoteBlock('ingredients', [{id: 'i2', name: 'Sal', price: 1, unit: 'kg'}]);
  });
  const e = await estado();
  assert.equal(e.reg.items.length, 1, JSON.stringify(e.reg)); assert.equal(e.reg.items[0].motivo, 'borrado-otro');
});
await caso('GG-081 · al revés: lo borré aquí y otro aparato lo había editado → se anota que mi borrado descartó su edición', async () => {
  await preparar({ingredients: [ing(), ing({id: 'i2', name: 'Sal'})]});
  const r = await pag.evaluate(() => {
    DB.ingredients = DB.ingredients.filter(x => x.id !== 'i1'); DB.borrados = {'ingredients:i1': Date.now()};
    applyRemoteBlock('ingredients', [{id: 'i1', name: 'Harina', price: 8, unit: 'kg'}, {id: 'i2', name: 'Sal', price: 1, unit: 'kg'}]);
    return DB.ingredients.map(x => x.id);
  });
  assert.deepEqual(r, ['i2'], 'el borrado debe seguir ganando');
  const e = await estado();
  assert.equal(e.reg.items.length, 1, JSON.stringify(e.reg)); assert.equal(e.reg.items[0].motivo, 'borrado-propio');
  assert.ok(/otro aparato/.test(e.avisos[0].label) && /borraste/.test(e.avisos[0].label), e.avisos[0].label);
});
await caso('un borrado ordinario (nadie editó nada) no avisa', async () => {
  await preparar({ingredients: [ing(), ing({id: 'i2', name: 'Sal'})]});
  await pag.evaluate(() => { applyRemoteBlock('ingredients', [{id: 'i2', name: 'Sal', price: 1, unit: 'kg'}]); applyRemoteBlock('borrados', {'ingredients:i1': Date.now()}); });
  const e = await estado();
  assert.equal(e.reg.items.length, 0, JSON.stringify(e.reg));
});
await caso('DINERO · una venta cambiada aquí (anulada) y allí (otro importe) → aviso destacado (warn) y marcado como dinero', async () => {
  const venta = (o) => Object.assign({id: 's1', total: 10, status: 'cobrada', metodoPago: 'Efectivo', createdAt: '2026-12-01T10:00:00.000Z'}, o || {});
  await preparar({sales: [venta()]});
  await pag.evaluate((r) => { DB.sales[0].status = 'anulada'; applyRemoteBlock('sales', [r]); }, venta({propina: 2}));
  const e = await estado();
  assert.equal(e.reg.items.length, 1, JSON.stringify(e.reg)); assert.equal(e.reg.items[0].dinero, true);
  assert.deepEqual(e.reg.items[0].campos.map(c => [c.c, c.perdido, c.ganador]), [['status', 'anulada', 'cobrada']]);
  assert.equal(e.avisos[0].warn, true, 'el de dinero debe ir destacado'); assert.ok(/dinero/i.test(e.avisos[0].label), e.avisos[0].label);
});
await caso('DINERO · ventas una a una (ventas-nube): descartesDeRegistro anota qué campo de la venta se descartó, con y sin foto previa', async () => {
  await preparar({});
  const r = await pag.evaluate(() => {
    const base = {id: 's2', total: 10, status: 'cobrada', createdAt: '2026-12-01T10:00:00.000Z'};
    descartesDeRegistro('sales', 's2', Object.assign({}, base, {status: 'anulada'}), Object.assign({}, base, {factura: 'F1'}), JSON.stringify(base));
    descartesDeRegistro('sales', 's3', Object.assign({}, base, {id: 's3', total: 11}), Object.assign({}, base, {id: 's3', total: 12}), undefined);
    return descartesLeer().items.map(e => [e.ref, e.campos.map(c => [c.c, c.perdido, c.ganador])]);
  });
  assert.deepEqual(r, [['s3', [['total', '11', '12']]], ['s2', [['status', 'anulada', 'cobrada']]]]);
});
await caso('DINERO · gastos fijos (ge.fijos): se anota con su bloque y como dinero', async () => {
  await preparar({ge: Object.assign({}, await pag.evaluate(() => JSON.parse(JSON.stringify(DB.ge || {}))), {fijos: [{id: 'f1', nombre: 'Alquiler', importe: 1000}], variables: [], capex: []})});
  await pag.evaluate(() => {
    DB.ge.fijos[0].importe = 1100;
    const remoto = JSON.parse(JSON.stringify(DB.ge)); remoto.fijos[0].importe = 1200;
    applyRemoteBlock('ge', remoto);
  });
  const e = await estado();
  const it = e.reg.items.find(x => x.bloque === 'ge.fijos');
  assert.ok(it, JSON.stringify(e.reg.items)); assert.equal(it.dinero, true); assert.equal(it.nombre, 'Alquiler');
});
await caso('Mi Negocio (fusión a tres bandas): el mismo dato tocado en los dos aparatos se anota; lo que tocó solo uno, no', async () => {
  const biz = await pag.evaluate(() => JSON.parse(JSON.stringify(DB.business)));
  await preparar({business: Object.assign({}, biz, {phone: '111', direccionX: 'Calle 1'})});
  const r = await pag.evaluate((b) => {
    DB.business.phone = '222'; DB.business.direccionX = 'Calle 2';
    const remoto = JSON.parse(JSON.stringify(b)); remoto.phone = '333'; remoto.direccionX = 'Calle 1'; remoto.phone2 = 'x';
    applyRemoteBlock('business', remoto);
    return {phone: DB.business.phone, dir: DB.business.direccionX};
  }, Object.assign({}, biz, {phone: '111', direccionX: 'Calle 1'}));
  assert.equal(r.phone, '333', 'gana la nube como siempre'); assert.equal(r.dir, 'Calle 2', 'lo que solo tocó este aparato se conserva');
  const e = await estado();
  assert.equal(e.reg.items.length, 1, JSON.stringify(e.reg.items));
  assert.deepEqual(e.reg.items[0].campos.map(c => [c.c, c.perdido, c.ganador]), [['phone', '222', '333']]);
});
await caso('toast: una vez por sesión; el de dinero sale aunque ya hubo uno, pero como mucho uno por minuto', async () => {
  await preparar({});
  const r = await pag.evaluate(() => {
    let n = 0; const orig = window.showToast; window.showToast = () => { n++; };
    const lote = (b, ref) => [{bloque: b, ref, nombre: 'x', motivo: 'edicion', campos: [{c: 'a', perdido: '1', ganador: '2'}]}];
    descartesRegistrarLote(lote('ingredients', 'a1')); const t1 = n;
    descartesRegistrarLote(lote('recipes', 'a2')); const t2 = n;
    descartesRegistrarLote(lote('sales', 'a3')); const t3 = n;
    descartesRegistrarLote(lote('sales', 'a4')); const t4 = n;
    window.showToast = orig;
    return [t1, t2, t3, t4];
  });
  assert.deepEqual(r, [1, 1, 2, 2]);
});
await caso('tope: nunca más de 50 entradas, sin duplicar el mismo aviso, y el contador por bloque sigue contando', async () => {
  await preparar({});
  const r = await pag.evaluate(() => {
    const orig = window.showToast; window.showToast = () => {};
    for(let lote = 0; lote < 4; lote++){
      const l = []; for(let i = 0; i < 20; i++) l.push({bloque: 'ingredients', ref: 'r' + lote + '_' + i, nombre: 'x', motivo: 'edicion', campos: [{c: 'a', perdido: '1', ganador: '2'}]});
      descartesRegistrarLote(l);
    }
    descartesRegistrarLote([{bloque: 'ingredients', ref: 'r3_19', nombre: 'x', motivo: 'edicion', campos: [{c: 'a', perdido: '1', ganador: '2'}]}]);   // repetido
    window.showToast = orig;
    const e = descartesLeer();
    return {n: e.items.length, total: e.porBloque.ingredients};
  });
  assert.equal(r.n, 50); assert.equal(r.total, 80, 'el contador del bloque cuenta los 80 (y no el repetido)');
});
await caso('SIN BUCLE: anotar un descarte no toca DB, no programa subida ni guarda la base entera', async () => {
  await preparar({ingredients: [ing()]});
  const r = await pag.evaluate((rem) => {
    let subidas = 0; const o1 = window.scheduleCloudSync, o2 = window.flushCloudSync;
    window.scheduleCloudSync = () => { subidas++; }; window.flushCloudSync = () => { subidas++; };
    const antes = canonicalStringify(DB);
    DB.ingredients[0].price = 2;
    const conCambio = canonicalStringify(DB);
    const tocaba = Object.keys(DB).includes('descartes');
    const orig = window.showToast; window.showToast = () => {};
    descartesRegistrarLote([{bloque: 'ingredients', ref: 'zz', nombre: 'x', motivo: 'edicion', campos: [{c: 'a', perdido: '1', ganador: '2'}]}]);
    window.showToast = orig;
    const igual = canonicalStringify(DB) === conCambio;
    window.scheduleCloudSync = o1; window.flushCloudSync = o2;
    return {subidas, igual, tocaba, claves: Object.keys(DB).filter(k => /descarte/i.test(k))};
  });
  assert.equal(r.subidas, 0); assert.equal(r.igual, true, 'anotar un descarte cambió DB: subiría a la nube'); assert.deepEqual(r.claves, []);
});
await caso('«Visto» apaga el aviso del bloque; otro descarte nuevo en ese bloque lo vuelve a encender', async () => {
  await preparar({ingredients: [ing()]});
  await pag.evaluate((r) => { DB.ingredients[0].price = 2; applyRemoteBlock('ingredients', [r]); }, ing({price: 3}));
  let e = await estado(); assert.equal(e.avisos.length, 1);
  await pag.evaluate((n) => { avisosMarcarVisto('descartes:ingredients', n); }, e.avisos[0].count);
  e = await estado(); assert.equal(e.avisos.length, 0, 'Visto no lo apagó');
  await pag.evaluate((r) => { DB.ingredients[0].name = 'Otra'; applyRemoteBlock('ingredients', [r]); }, ing({price: 4, name: 'Harina'}));
  e = await estado(); assert.equal(e.avisos.length, 1, 'un descarte nuevo debe volver a avisar'); assert.equal(e.avisos[0].count, 2);
});
await caso('el aviso sale en la campana (avisosLista) y el detalle abre una ventana legible con el valor perdido y el ganador', async () => {
  await preparar({ingredients: [ing()]});
  const r = await pag.evaluate(async (rem) => {
    DB.ingredients[0].price = 2; applyRemoteBlock('ingredients', [rem]);
    const enCampana = avisosLista().some(f => f.id === 'descartes:ingredients');
    descartesVerDetalle('ingredients');
    await new Promise(x => setTimeout(x, 150));
    const modal = (document.querySelector('.modal') || {}).innerText || '';
    closeModal();
    return {enCampana, modal};
  }, ing({price: 3}));
  assert.equal(r.enCampana, true, 'la campana no lo lista');
  assert.ok(/Harina/.test(r.modal) && /price/.test(r.modal) && /\b2\b/.test(r.modal) && /\b3\b/.test(r.modal), r.modal);
});
await caso('textos en los tres idiomas (es/ca/en): ninguna clave sin traducir ni igual a la clave', async () => {
  const r = await pag.evaluate(() => {
    const falta = [];
    const claves = Object.keys(I18N.es).filter(k => k.startsWith('descartes.'));
    ['es', 'ca', 'en'].forEach(l => claves.forEach(k => { const v = I18N[l] && I18N[l][k]; if(!v || v === k) falta.push(l + ':' + k); }));
    return {n: claves.length, falta};
  });
  assert.ok(r.n >= 30, 'faltan claves: ' + r.n); assert.deepEqual(r.falta, []);
});
await pag.close();
await navegador.close();
console.log(fallos ? `\n${fallos} FALLO(S)` : '\nT6: cambios descartados en un conflicto de sincronización: todo en orden');
process.exit(fallos ? 1 : 0);
