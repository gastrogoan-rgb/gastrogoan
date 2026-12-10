// TANDA 3 de reparación (sincronización), casos que no necesitan emulador: cada uno nació de una traza de la auditoría del 7-8/12 (N1, N2, N3, N5, N8, GG-058).
// Un solo aparato, la nube SIMULADA (una `firebase` de mentira que solo registra lo que se le pide) y las funciones reales de fusión. ✅ = la defensa funciona.
// Los casos con DOS aparatos de verdad contra el emulador están en test/emulador/sync-escenarios.mjs (T3-*).
// Puerto: PUERTO=8981 (por defecto 8950, el de la batería).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PUERTO = process.env.PUERTO || '8950';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
async function pagina(){
  const pag = await navegador.newPage();
  await pag.setRequestInterception(true);
  pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  pag.on('pageerror', e => console.log('   pageerror:', String(e.message).slice(0, 140)));
  await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
  await new Promise(r => setTimeout(r, 1500));
  await pag.evaluate(async () => { await dbReadyPromise; });
  await new Promise(r => setTimeout(r, 800));
  return pag;
}

/* ───────────── N5: una línea de comanda ANULADA no reaparece ───────────── */
const pN5 = await pagina();
const comanda = () => ({id: 40, tableId: 4, status: 'abierta', tandas: [], items: [
  {lineId: 111, name: 'Croquetas', qty: 1, price: 8, estado: 'cocina', marchada: 1},
  {lineId: 222, name: 'Chuletón', qty: 2, price: 30, estado: 'cocina', marchada: 2}]});
await caso('N5 · sala anula una línea y sube; cocina sube después su copia vieja con otro cambio: la línea NO vuelve', async () => {
  const r = await pN5.evaluate((c) => {
    const m4 = c; const anulada = JSON.parse(JSON.stringify(m4)); anulada.items.splice(1, 1);
    lastSyncedSnapshot = {tpvOrders: canonicalStringify([m4])};   // lo último subido TENÍA la línea
    DB.tpvOrders = [anulada];                                       // sala la anula (splice, como tpv.js)
    anotarLapidas();                                                // es lo que hace flushCloudSync antes de subir
    const tomb = JSON.stringify(DB.tpvOrders[0].lineasQuitadas || null);
    lastSyncedSnapshot.tpvOrders = canonicalStringify(DB.tpvOrders); // la subida se confirmó
    const deCocina = JSON.parse(JSON.stringify(m4)); deCocina.items[0].estado = 'listo';   // cocina sube su bloque con la línea vieja y otro cambio
    applyRemoteBlock('tpvOrders', [deCocina]);
    return {tomb, lineas: DB.tpvOrders[0].items.map(l => l.lineId), estado: DB.tpvOrders[0].items[0].estado};
  }, comanda());
  assert.ok(/222/.test(r.tomb), 'no anotó lápida de línea: ' + r.tomb);
  assert.deepEqual(r.lineas, [111], 'la línea anulada VOLVIÓ: ' + JSON.stringify(r));
  assert.equal(r.estado, 'listo', 'lo que sí cambió cocina (estado) debe entrar');
});
await caso('N5 · al revés: cocina (que aún tenía la línea) recibe la comanda de sala con la lápida y la quita; la lápida viaja de vuelta', async () => {
  const r = await pN5.evaluate((c) => {
    const conLinea = JSON.parse(JSON.stringify(c));
    const deSala = JSON.parse(JSON.stringify(c)); deSala.items.splice(1, 1); deSala.lineasQuitadas = {222: Date.now()};
    DB.tpvOrders = [conLinea]; lastSyncedSnapshot = {tpvOrders: canonicalStringify([conLinea])};
    applyRemoteBlock('tpvOrders', [deSala]);
    return {lineas: DB.tpvOrders[0].items.map(l => l.lineId), tomb: Object.keys(DB.tpvOrders[0].lineasQuitadas || {})};
  }, comanda());
  assert.deepEqual(r.lineas, [111]); assert.deepEqual(r.tomb, ['222']);
});
await caso('N5 · una comanda cuyas líneas se quitaron TODAS tampoco las recupera de la nube', async () => {
  const r = await pN5.evaluate((c) => {
    const vacia = JSON.parse(JSON.stringify(c)); vacia.items = [];
    lastSyncedSnapshot = {tpvOrders: canonicalStringify([c])}; DB.tpvOrders = [vacia]; anotarLapidas();
    lastSyncedSnapshot.tpvOrders = canonicalStringify(DB.tpvOrders);
    applyRemoteBlock('tpvOrders', [JSON.parse(JSON.stringify(c))]);
    return DB.tpvOrders[0].items.length;
  }, comanda());
  assert.equal(r, 0);
});
await caso('N5 · si la línea vuelve a estar en su comanda (se movió y regresó), pierde la lápida; y sin quitar nada no se inventa ninguna', async () => {
  const r = await pN5.evaluate((c) => {
    const o = JSON.parse(JSON.stringify(c)); o.lineasQuitadas = {222: 1};
    DB.tpvOrders = [o]; lastSyncedSnapshot = {tpvOrders: canonicalStringify([o])};
    anotarLapidas();
    const limpia = DB.tpvOrders[0].lineasQuitadas === undefined;
    const p = JSON.parse(JSON.stringify(c)); DB.tpvOrders = [p]; lastSyncedSnapshot = {tpvOrders: canonicalStringify([c])};
    const cambio = anotarLapidas();
    return {limpia, cambio, sin: DB.tpvOrders[0].lineasQuitadas === undefined};
  }, comanda());
  assert.equal(r.limpia, true); assert.equal(r.cambio, false); assert.equal(r.sin, true);
});
await pN5.close();

/* ───────────── N3: el SDK carga tarde ───────────── */
const pN3 = await pagina();
await caso('N3 · el SDK llega tarde (programarReintentoSdk): además de initCloud se engancha el oyente de solicitudes de la web', async () => {
  const r = await pN3.evaluate(async () => {
    const llamadas = [];
    window.recargarSdkFirebase = () => { window.firebase = {}; return Promise.resolve(true); };
    window.initCloud = () => llamadas.push('initCloud');
    window.getLicense = () => ({code: 'X'}); window.getPublicId = () => 'PUB1'; window.getCloudConfig = () => null; espejoEnNubePropia = true;
    window.asegurarClaveSolicitudes = async () => false; window.comprobarSaturacionPublica = async () => {}; window.programarComprobacionPagos = () => {};
    window.getPublicMirrorApp = async () => ({database: () => ({ref: () => ({on: () => { llamadas.push('oyente'); }, off(){}})})});
    publicRequestsListenerAttached = false; sdkReintentoTimer = null; sdkReintentos = 0; DB.pagosTarjetaEsperados = []; DB.tpvOrders = [];
    const stOrig = window.setTimeout; window.setTimeout = (fn, ms) => stOrig(fn, ms >= 20000 ? 0 : ms);   // se adelanta la espera de 20 s
    delete window.firebase;
    programarReintentoSdk();
    await new Promise(r => stOrig(r, 600)); window.setTimeout = stOrig;
    return {llamadas, enganchado: publicRequestsListenerAttached};
  });
  assert.ok(r.llamadas.includes('initCloud')); assert.equal(r.enganchado, true, 'el oyente no se enganchó: ' + JSON.stringify(r));
});
await caso('N3 · mientras el oyente NO está enganchado el latido no dice «estoy abierta»; enganchado, sí', async () => {
  const r = await pN3.evaluate(async () => {
    const escrituras = [];
    window.firebase = window.firebase || {};
    window.getPublicMirrorApp = async () => ({database: () => ({ref: ruta => ({set: v => { escrituras.push(ruta); return Promise.resolve(); }})})});
    window.getPublicId = () => 'PUB1';
    Object.defineProperty(document, 'visibilityState', {value: 'visible', configurable: true});
    publicRequestsListenerAttached = false; entLatido(); await new Promise(r => setTimeout(r, 100));
    const sordo = escrituras.length;
    publicRequestsListenerAttached = true; entLatido(); await new Promise(r => setTimeout(r, 100));
    return {sordo, atento: escrituras.length};
  });
  assert.equal(r.sordo, 0, 'escribió el latido estando sordo'); assert.equal(r.atento, 1);
});
await pN3.close();

/* ───────────── N1 / N8 / GG-058: el arranque con la nube simulada ───────────── */
const SIM_NUBE = () => {
  const registro = {on: [], update: [], set: []};
  let valRaiz = null;
  const crear = ruta => ({
    on: (ev, fn) => { registro.on.push({ruta, ev}); }, off(){},
    once: () => Promise.resolve({val: () => (ruta.endsWith('/db') ? valRaiz : null)}),
    update: v => { registro.update.push({ruta, v}); return Promise.resolve(); }, set: v => { registro.set.push({ruta, v}); return Promise.resolve(); },
    transaction: () => Promise.resolve({committed: true}),
    child: p => crear(ruta + '/' + p), get parent(){ return crear(ruta.replace(/\/[^/]*$/, '')); }, toString: () => 'sim://' + ruta,
  });
  window.__registro = registro;
  window.__ponerNube = v => { valRaiz = v; };
  window.firebase = {database: () => ({ref: ruta => crear(ruta)}), auth: () => ({})};
};
async function arrancarSimulado(pag, {lecturaFallida}){
  return pag.evaluate(async ({lecturaFallida}) => {
    const tid = 'SIMTENANT';
    const X = {id: 'X1', name: 'Ajo'}, Y = {id: 'Y1', name: 'Sal'};
    const o3 = {id: 3, tableId: 3, status: 'abierta', items: [{lineId: 'a', name: 'Paella', qty: 1, price: 12}], tandas: []};
    const o4 = {id: 4, tableId: 4, status: 'abierta', items: [{lineId: 'b', name: 'Vino', qty: 1, price: 3}], tandas: []};
    DB.ingredients = [X, Y]; DB.tpvOrders = [o3, o4]; delete DB.borrados;
    DB.business.name = 'Bar de la nube';
    // la foto que quedó en disco de la última sesión (lo que la nube tenía)
    await idbSet('syncbase:ingredients', {t: tid, j: canonicalStringify([X, Y])});
    await idbSet('syncbase:tpvOrders', {t: tid, j: canonicalStringify([o3, o4])});
    await idbSet('syncbase:business', {t: tid, j: canonicalStringify(DB.business)});
    const nube = JSON.parse(JSON.stringify(DB)); nube.ingredients = [X, Y]; nube.tpvOrders = [o3, o4];
    // lo hecho SIN conexión en este aparato: borrar un ingrediente y juntar la mesa 3 con la 4
    DB.ingredients = [Y]; DB.tpvOrders = [o4];
    if(lecturaFallida){ DB.business = {name: ''}; dbLoadFailedFlag = true; }
    lastSyncedSnapshot = null; cloudRef = null;
    window.__ponerNube(nube);
    startCloudSync(tid);
    await new Promise(r => setTimeout(r, 900));
    const out = {ing: DB.ingredients.map(i => i.id), mesas: DB.tpvOrders.map(o => o.id), borrados: Object.keys(DB.borrados || {}), nombre: DB.business.name,
      subidoBusiness: window.__registro.update.some(u => u.v && (u.v.business || Object.keys(u.v).some(k => k.startsWith('business')))),
      oyentes: window.__registro.on.filter(o => o.ev === 'child_added').length};
    dbLoadFailedFlag = false;
    return out;
  }, {lecturaFallida});
}
{
  const pag = await pagina();
  await pag.evaluate(SIM_NUBE);
  await caso('N1 · lo borrado SIN nube (ingrediente, mesa juntada) NO resucita cuando la nube contesta al arrancar, y la lápida queda en el aparato', async () => {
    const r = await arrancarSimulado(pag, {lecturaFallida: false});
    assert.deepEqual(r.ing, ['Y1'], 'el ingrediente borrado volvió: ' + JSON.stringify(r));
    assert.deepEqual(r.mesas, [4], 'la mesa juntada volvió: ' + JSON.stringify(r));
    assert.ok(r.borrados.includes('ingredients:X1') && r.borrados.includes('tpvOrders:3'), 'sin lápidas: ' + JSON.stringify(r.borrados));
    assert.ok(r.oyentes >= 1, 'no se enganchó ningún oyente de bloques');
  });
  await caso('N1 · la lápida se guarda también en el DISCO del aparato (si moría la pestaña antes de subirla se perdía)', async () => {
    const r = await pag.evaluate(async () => { await new Promise(r => setTimeout(r, 600)); const d = await idbGet(DB_KEY); return Object.keys((d && d.borrados) || {}); });
    assert.ok(r.includes('ingredients:X1'), JSON.stringify(r));
  });
  await pag.close();
}
{
  const pag = await pagina();
  await pag.evaluate(SIM_NUBE);
  await caso('N8 · con la lectura local FALLIDA, el negocio vacío provisional no se toma por «cambios locales» ni se sube encima de Mi Negocio de la nube', async () => {
    const r = await arrancarSimulado(pag, {lecturaFallida: true});
    assert.equal(r.nombre, 'Bar de la nube', 'Mi Negocio quedó vacío: ' + JSON.stringify(r));
    assert.equal(r.subidoBusiness, false, 'subió el negocio vacío a la nube');
  });
  await pag.close();
}
{
  const pag = await pagina();
  await pag.evaluate(SIM_NUBE);
  await caso('GG-058 · si la fusión COMPLETA del arranque lanza una excepción, el aparato igualmente engancha los oyentes de bloques (no se queda sordo con el indicador en verde)', async () => {
    await pag.evaluate(() => { window.mergeRemoteIntoLocal = () => { throw new Error('fusión rota a propósito'); }; });
    const r = await arrancarSimulado(pag, {lecturaFallida: false});
    assert.ok(r.oyentes >= 1, 'sin oyentes de bloques tras la excepción: ' + JSON.stringify(r));
  });
  await pag.close();
}

/* ───────────── N2: la base de ventas en disco ───────────── */
const pN2 = await pagina();
const venta = () => ({id: 'V9', date: '2026-12-07', createdAt: '2026-12-07T20:00:00.000Z', total: 20, metodoPago: 'Efectivo', items: [{name: 'Menú', qty: 1, price: 20}]});
await caso('N2 · tras recargar, una venta con cierreId puesto sin subir se CONSERVA si la nube sigue como la dejamos (antes ganaba la nube y el cierre se deshacía en silencio)', async () => {
  const r = await pN2.evaluate(async (v) => {
    DB.business.ventasPorMes = true;
    // sesión anterior: la nube tenía V9 tal cual; la huella quedó en disco
    vnNube.clear(); if(typeof vnBaseDisco !== 'undefined'){ vnBaseDisco.clear(); vnNota('V9', vnCanon(v)); await vnBaseGuardar(); }
    // sesión nueva (recarga): vnNube vacío, la huella se lee del disco; la venta local lleva el cierreId puesto sin conexión
    vnNube.clear(); if(typeof vnBaseDisco !== 'undefined'){ vnBaseDisco.clear(); await vnCargarBaseDisco(getTenantId()); }
    DB.sales = [Object.assign({}, v, {cierreId: 777})];
    vnEntrantes.set('V9', JSON.parse(JSON.stringify(v))); await vnProcesar();
    const aviso = (DB.auditLog || []).some(a => a.action === 'sync_conflict' && /sales/.test(a.summary || ''));
    const subir = vnListo ? null : 'n/a';
    return {cierre: DB.sales.find(s => s.id === 'V9').cierreId, aviso, enNube: vnNube.get('V9') === vnCanon(v), difiere: vnNube.get('V9') !== vnCanon(DB.sales[0])};
  }, venta());
  assert.equal(r.cierre, 777, 'el cierreId se perdió: ' + JSON.stringify(r)); assert.equal(r.difiere, true, 'la venta local debe quedar pendiente de subir');
});
await caso('N2 · si la nube SÍ cambió mientras tanto (otro aparato) y aquí también, gana la nube y se avisa (conflicto), como siempre', async () => {
  const r = await pN2.evaluate(async (v) => {
    vnNube.clear(); if(typeof vnBaseDisco !== 'undefined'){ vnBaseDisco.clear(); vnNota('V9', vnCanon(v)); } vnNube.clear();
    DB.auditLog = []; DB.sales = [Object.assign({}, v, {cierreId: 777})];
    const cambiada = Object.assign({}, v, {status: 'anulada'});
    vnEntrantes.set('V9', JSON.parse(JSON.stringify(cambiada))); await vnProcesar();
    const s = DB.sales.find(x => x.id === 'V9');
    return {anulada: s.status === 'anulada', cierre: s.cierreId, aviso: DB.auditLog.some(a => a.action === 'sync_conflict')};
  }, venta());
  assert.equal(r.anulada, true); assert.equal(r.cierre, undefined); assert.equal(r.aviso, true);
});
await caso('N2 · una venta que NO cambió aquí y sí en la nube entra normal (sin aviso)', async () => {
  const r = await pN2.evaluate(async (v) => {
    vnNube.clear(); if(typeof vnBaseDisco !== 'undefined'){ vnBaseDisco.clear(); vnNota('V9', vnCanon(v)); } vnNube.clear();
    DB.auditLog = []; DB.sales = [JSON.parse(JSON.stringify(v))];
    vnEntrantes.set('V9', JSON.parse(JSON.stringify(Object.assign({}, v, {cierreId: 5})))); await vnProcesar();
    return {cierre: DB.sales.find(x => x.id === 'V9').cierreId, aviso: DB.auditLog.some(a => a.action === 'sync_conflict')};
  }, venta());
  assert.equal(r.cierre, 5); assert.equal(r.aviso, false);
});
await pN2.close();

/* ───────────── N6: cartas activas con la hora del NEGOCIO, no la del aparato ───────────── */
{
  const pag = await pagina();
  await pag.emulateTimezone('Asia/Dubai');   // el móvil del dueño de viaje, a +2/+3 h de Madrid
  await caso('N6 · un aparato en otra zona horaria calcula las cartas activas con la hora del negocio (si no, se pelea con la tablet del local cada minuto)', async () => {
    const r = await pag.evaluate(() => {
      const hm = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
      const madrid = new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Madrid', hourCycle: 'h23', hour: '2-digit', minute: '2-digit'}).format(new Date());   // «HH:MM» en Madrid
      const [h, m] = madrid.split(':').map(Number);
      const mas = (min) => { const t = (h * 60 + m + min + 1440) % 1440; return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };
      // franja que cubre «ahora» SOLO en Madrid (±20 min): en Dubái es otra hora de pared
      const dia = {activo: true, franjas: [{desde: mas(-20), hasta: mas(20)}]};
      DB.cartas = [{id: 'cM', name: 'Carta de Madrid', horario: [0, 1, 2, 3, 4, 5, 6].map(() => JSON.parse(JSON.stringify(dia))), secciones: []}];
      DB.menus = [];
      delete DB.business.zonaHoraria;
      const sinZona = computeAutoActiveCartaIds();
      DB.business.zonaHoraria = 'Europe/Madrid';
      const conZona = computeAutoActiveCartaIds();
      return {sinZona, conZona, aparato: hm(new Date())};
    });
    assert.deepEqual(r.sinZona, [], 'sin zona se usa la hora del aparato (lo de siempre): ' + JSON.stringify(r));
    assert.deepEqual(r.conZona, ['cM'], 'con la zona del negocio la carta debe estar activa: ' + JSON.stringify(r));
  });
  await caso('N6 · el aparato que COBRA apunta la zona del negocio (numerarTicket), y no la pisa después', async () => {
    const r = await pag.evaluate(() => {
      delete DB.business.zonaHoraria; const v = {date: todayStr()}; numerarTicket(v);
      const z = DB.business.zonaHoraria; DB.business.zonaHoraria = 'Europe/Madrid'; numerarTicket({date: todayStr()});
      return {z, despues: DB.business.zonaHoraria};
    });
    assert.equal(r.z, 'Asia/Dubai'); assert.equal(r.despues, 'Europe/Madrid');
  });
  await pag.close();
}

/* ───────────── N7: cerrar caja con la nube enchufada y la red caída ───────────── */
{
  const pag = await pagina();
  await caso('N7 · el candado del cierre de caja no cuelga el cierre si la transacción nunca contesta (red caída): a los 4 s sigue sin candado', async () => {
    const r = await pag.evaluate(async () => {
      window.firebase = {database: () => ({ref: () => ({transaction: () => new Promise(() => {})})})};
      cloudRef = {}; window.getTenantId = () => 'T1';
      const t0 = Date.now(); const res = await Promise.race([acquireCashClosureLock(), new Promise(r => setTimeout(() => r({ok: 'COLGADO'}), 9000))]);
      return {res: {ok: res.ok}, ms: Date.now() - t0};
    });
    assert.equal(r.res.ok, true); assert.ok(r.ms >= 3500 && r.ms < 6000, 'tardó ' + r.ms + ' ms');
  });
  await pag.close();
}

/* ───────────── N4: quitar un negocio desde otro aparato no borra lo que aquí está sin subir ───────────── */
{
  const pag = await pagina();
  const montar = (conMarca) => pag.evaluate(async (conMarca) => {
    const AUTH = 'k'.repeat(24);
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: 'jefe', authKey: AUTH, pinHash: 'h'}));
    const yo = ggOwnerId('jefe');
    localStorage.setItem(SLOTS_LS, JSON.stringify([{id: 'default', name: 'Casa Paco', code: 'NEGOCIOA', ownerId: yo}, {id: 'bB', name: 'Bar Nuevo', code: 'NEGOCIOB', ownerId: yo}]));
    localStorage.setItem(slotLicenseKey('bB'), JSON.stringify({code: 'NEGOCIOB', tenantId: ggBizTenantId('NEGOCIOB')}));
    if(conMarca) localStorage.setItem('gastrogoan_pend_bB', '1'); else localStorage.removeItem('gastrogoan_pend_bB');
    const negocios = {[ggBizTenantId('NEGOCIOA')]: {code: 'NEGOCIOA', name: 'Casa Paco'}, [ggBizTenantId('NEGOCIOB')]: {code: 'NEGOCIOB', name: 'Bar Nuevo', deleted: true}};
    window.getPlatformFirebaseApp = async () => ({database: () => ({ref: () => ({once: () => Promise.resolve({val: () => JSON.parse(JSON.stringify(negocios))})})})});
    window.vaciarOwnerListOutbox = async () => {};
    const cambio = await syncOwnerBusinessListInterno();
    return {cambio, slots: getBusinessSlots().map(x => x.code), licencia: localStorage.getItem(slotLicenseKey('bB')) !== null};
  }, conMarca);
  await caso('N4 · el negocio quitado desde otro aparato SE CONSERVA si aquí tiene cambios sin subir a la nube (antes se borraba su base local)', async () => {
    const r = await montar(true);
    assert.ok(r.slots.includes('NEGOCIOB'), 'se borró el negocio con cambios sin subir: ' + JSON.stringify(r)); assert.equal(r.licencia, true);
  });
  await caso('N4 · y si aquí no hay nada pendiente se quita como siempre (la propagación del borrado es decisión del dueño)', async () => {
    const r = await montar(false);
    assert.deepEqual(r.slots, ['NEGOCIOA']); assert.equal(r.licencia, false);
  });
  await caso('N4 · el aparato apunta SOLO cuándo tiene cambios sin subir: lo pone el primer cambio y lo quita una subida confirmada sin nada más por detrás', async () => {
    const r = await pag.evaluate(() => {
      const clave = 'gastrogoan_pend_' + ACTIVE_SLOT; localStorage.removeItem(clave); slotPendienteMarcado = null;
      lastSyncedSnapshot = {}; Object.keys(DB).forEach(k => { lastSyncedSnapshot[k] = canonicalStringify(DB[k]); });
      cloudRef = {update: () => Promise.resolve()};
      scheduleCloudSync(); const puesto = localStorage.getItem(clave);
      flushCloudSync(); const tras = localStorage.getItem(clave);
      return {puesto, tras};
    });
    assert.equal(r.puesto, '1'); assert.equal(r.tras, null);
  });
  await caso('N4 · el texto de confirmación dice la verdad en los tres idiomas: se quita de la CUENTA (todos los dispositivos), no «de este dispositivo»', async () => {
    const r = await pag.evaluate(() => { const o = {}; ['es', 'ca', 'en'].forEach(l => { o[l] = I18N[l]['gate.confirmRemoveBusiness']; }); return o; });
    assert.ok(/TU CUENTA/.test(r.es) && /todos tus dispositivos/.test(r.es), r.es); assert.ok(/TEU COMPTE/.test(r.ca) && /tots els teus dispositius/.test(r.ca), r.ca); assert.ok(/YOUR ACCOUNT/.test(r.en) && /all your devices/.test(r.en), r.en);
    assert.ok(!/de este dispositivo y borrar|d'aquest dispositiu i esborrar|from this device and delete/.test(r.es + r.ca + r.en));
  });
  await pag.close();
}

/* ───────────── GG-053: listas simples (premios de fidelidad, cartas activas) ───────────── */
{
  const pag = await pagina();
  await caso('GG-053 · premios añadidos a la vez en dos aparatos se conservan los dos; una baja de la nube entra; lo quitado aquí no vuelve', async () => {
    const r = await pag.evaluate(() => {
      const base = ['Postre gratis', 'Entrante gratis'];
      lastSyncedSnapshot = {loyaltyRewards: canonicalStringify(base)};
      DB.loyaltyRewards = base.concat(['Premio de A']);
      applyRemoteBlock('loyaltyRewards', base.concat(['Premio de B']));
      const dos = DB.loyaltyRewards.slice();
      // baja en la nube de un premio que aquí no se tocó
      lastSyncedSnapshot = {loyaltyRewards: canonicalStringify(base)}; DB.loyaltyRewards = base.slice();
      applyRemoteBlock('loyaltyRewards', ['Postre gratis']);
      const baja = DB.loyaltyRewards.slice();
      // quitado aquí, la nube aún lo tiene
      lastSyncedSnapshot = {loyaltyRewards: canonicalStringify(base)}; DB.loyaltyRewards = ['Postre gratis'];
      applyRemoteBlock('loyaltyRewards', base.concat(['Café']));
      return {dos, baja, quitadoAqui: DB.loyaltyRewards.slice()};
    });
    assert.deepEqual(r.dos.slice().sort(), ['Entrante gratis', 'Postre gratis', 'Premio de A', 'Premio de B'], JSON.stringify(r));
    assert.deepEqual(r.baja, ['Postre gratis']); assert.deepEqual(r.quitadoAqui, ['Postre gratis', 'Café']);
  });
  await pag.close();
}

await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de la tanda 3 de sincronización pasaron');
process.exit(fallos ? 1 : 0);
