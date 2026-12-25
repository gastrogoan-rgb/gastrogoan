// BLOQUE 1 DEL PLAN DE TRABAJO (16/12): fallos de acceso y cuentas encontrados leyendo el código en el barrido del 12/12.
//  · Cambiar el PIN cuando la cuenta YA se mudó en otro aparato creaba una cuenta VACÍA (sin su lista de negocios).
//  · Un reintento tras un corte justo después de crear la ruta nueva decía «ese PIN ya está en uso» con el PIN propio.
//  · La recuperación por email pisaba la entrada guardada con un PIN vacío ANTES de saber si el cambio salía bien.
//  · La cola de la lista de negocios escribía en la ruta VIEJA de la cuenta y la resucitaba: el PIN antiguo volvía a valer.
//  · Un doble Enter en la entrada del dueño lanzaba dos entradas a la vez.
//  · El selector enseñaba negocios de OTRA cuenta del aparato al desplegar un grupo o al buscar.
//  · Quitar el negocio abierto podía dejar abierto el negocio de otra cuenta.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const w = ms => new Promise(r => setTimeout(r, ms));
const USER = 'casapaco', VIEJO = 'ABC234', NUEVO = 'XYZ789';
const paginas = [];

async function aparato(arbol){
  const ctx = await (browser.createBrowserContext ? browser.createBrowserContext() : browser.createIncognitoBrowserContext());
  const page = await ctx.newPage(); await page.setViewport({width:390, height:800});
  page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  await page.setRequestInterception(true);
  page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver|raw.githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await page.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'}); await w(900);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10)); });
  await page.goto('about:blank'); await page.goto('http://localhost:8950/dist/index.html#home', {waitUntil:'domcontentloaded'}); await w(900);
  await montarNube(page, arbol);
  paginas.push(page);
  return page;
}
async function montarNube(page, arbol){
  await page.evaluate(arbol => {
    window.__nube = {arbol, caida: false, escrituras: 0};
    const get = ruta => ruta.split('/').filter(Boolean).reduce((o, k) => (o == null ? null : (o[k] === undefined ? null : o[k])), window.__nube.arbol);
    const set = (ruta, v) => { const ks = ruta.split('/').filter(Boolean); let o = window.__nube.arbol; ks.slice(0, -1).forEach(k => { if(o[k] == null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; }); if(v === null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = v; };
    const app = {database: () => ({ref: ruta => ({
      once: () => Promise.resolve({val: () => { const v = get(ruta); return v == null ? null : JSON.parse(JSON.stringify(v)); }, exists: () => get(ruta) != null}),
      set: v => (window.__nube.escrituras++, set(ruta, JSON.parse(JSON.stringify(v))), Promise.resolve()),
      remove: () => (set(ruta, null), Promise.resolve())
    })})};
    window.getPlatformFirebaseApp = async () => window.__nube.caida ? null : app;
    window.initCloud = () => {}; window.initPublicRequestsListener = () => {}; window.checkLicenseRevocation = () => {};
    window.marcarPinYaCambiadoSiLaCuentaLoDice = async () => {};
    window.__entradas = 0; window.enterAsOwner = () => { window.__entradas++; };
    document.body.insertAdjacentHTML('beforeend', '<div id="t-form"><input id="acc-owner-user"><input id="acc-owner-pin"><div id="acc-owner-error" style="display:none"></div><button id="acc-owner-btn"></button></div>');
  }, arbol);
}
const claves = page => page.evaluate((u, v, n) => ({viejo: ggOwnerAuthKey(u, v), nuevo: ggOwnerAuthKey(u, n)}), USER, VIEJO, NUEVO);
const guardarLogin = (page, pin, clave) => page.evaluate((u, pin, clave) => { setOwnerLogin(u, clave, pin); localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); }, USER, pin, clave);
const cuentas = page => page.evaluate(() => Object.keys((__nube.arbol.gastrogoan || {}).ownerAuth || {}));

const A = await aparato({});
const K = await claves(A);
const negocios = {T1: {code: 'NEGOCIO1', name: 'Casa Paco'}};

await caso('PIN · la cuenta ya se mudó en otro aparato: NO se crea una cuenta vacía, se dice que cambió', async () => {
  // La nube solo tiene la ruta NUEVA (otro aparato ya cambió el PIN); este sigue con la vieja.
  await A.evaluate((k, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {[k]: {user: u, createdAt: 1, businesses: neg}}}}; }, K.nuevo, USER, negocios);
  await guardarLogin(A, VIEJO, K.viejo);
  const otro = await A.evaluate(u => ggOwnerAuthKey(u, 'OTRO999'), USER);
  const r = await A.evaluate(async () => await changeOwnerAccessPin('OTRO999'));
  assert.equal(r.ok, false, JSON.stringify(r));
  assert.equal(r.reason, 'moved');
  assert.ok(!(await cuentas(A)).includes(otro), 'no debe crearse una cuenta nueva vacía');
  assert.deepEqual(await cuentas(A), [K.nuevo]);
});

await caso('PIN · reintento tras un corte (la ruta nueva ya la creó ESTE cambio): termina bien, no dice «en uso»', async () => {
  await A.evaluate((kv, kn, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {
    [kv]: {user: u, createdAt: 1, businesses: neg},
    [kn]: {user: u, createdAt: 1, businesses: neg, movedFrom: kv, pinCambiado: true}}}}; }, K.viejo, K.nuevo, USER, negocios);
  await guardarLogin(A, VIEJO, K.viejo);
  const r = await A.evaluate(async n => await changeOwnerAccessPin(n), NUEVO);
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.deepEqual(await cuentas(A), [K.nuevo], 'la vieja se borra y queda la nueva');
  assert.equal((await A.evaluate(() => getOwnerLogin())).authKey, K.nuevo);
});

await caso('PIN · la ruta nueva ocupada por OTRA cosa sigue diciendo «en uso»', async () => {
  await A.evaluate((kv, kn, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {
    [kv]: {user: u, createdAt: 1, businesses: neg},
    [kn]: {user: u, createdAt: 1}}}}; }, K.viejo, K.nuevo, USER, negocios);
  await guardarLogin(A, VIEJO, K.viejo);
  const r = await A.evaluate(async n => await changeOwnerAccessPin(n), NUEVO);
  assert.equal(r.reason, 'taken', JSON.stringify(r));
});

await caso('Recuperar por email · si el cambio falla, la entrada guardada en el aparato NO se toca', async () => {
  await A.evaluate((kv, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {[kv]: {user: u, createdAt: 1, businesses: neg}}}}; __nube.caida = true; }, K.viejo, USER, negocios);
  await guardarLogin(A, VIEJO, K.viejo);
  // Sin los campos H3: se calculan en segundo plano y pueden llegar a media prueba (no son un cambio de PIN).
  const leer = () => A.evaluate(() => { const o = JSON.parse(localStorage.getItem('gastrogoan_owner_login')); delete o.pinHash3; delete o.pinHash3De; return JSON.stringify(o); });
  const antes = await leer();
  const r = await A.evaluate(async (u, kv) => await changeOwnerAccessPin('NUEVO777', {user: u, authKey: kv}), USER, K.viejo);
  assert.equal(r.ok, false);
  const despues = await leer(); assert.equal(despues, antes, 'la entrada guardada debe seguir igual: ' + antes + ' → ' + despues);
  await A.evaluate(() => { __nube.caida = false; });
  // Y con la nube viva, sí se muda y queda la entrada nueva.
  const r2 = await A.evaluate(async (u, kv) => await changeOwnerAccessPin('NUEVO777', {user: u, authKey: kv}), USER, K.viejo);
  assert.equal(r2.ok, true, JSON.stringify(r2));
  assert.equal((await A.evaluate(() => getOwnerLogin())).authKey, await A.evaluate(u => ggOwnerAuthKey(u, 'NUEVO777'), USER));
});

await caso('Cola de la lista · lo pendiente para la ruta vieja pasa a la NUEVA al cambiar el PIN (no resucita la vieja)', async () => {
  await A.evaluate((kv, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {[kv]: {user: u, createdAt: 1, businesses: neg}}}}; __nube.caida = true; }, K.viejo, USER, negocios);
  await guardarLogin(A, VIEJO, K.viejo);
  // Un cambio de nombre hecho sin conexión: queda en la cola con la ruta vieja.
  await A.evaluate(kv => { ownerListOutboxEscribir([{op: 'rename', authKey: kv, tenantId: 'T1', code: 'NEGOCIO1', name: 'Casa Paco Nuevo', ts: 1}]); }, K.viejo);
  await A.evaluate(() => { __nube.caida = false; });
  // Cambiar el PIN SIN dejar que la cola se vacíe antes (es lo que pasa con mala conexión).
  await A.evaluate(() => { window.__vaciar = window.vaciarOwnerListOutbox; });
  const r = await A.evaluate(async n => await changeOwnerAccessPin(n), NUEVO);
  assert.equal(r.ok, true, JSON.stringify(r));
  await A.evaluate(async () => { await vaciarOwnerListOutbox(); });
  assert.deepEqual(await cuentas(A), [K.nuevo], 'la ruta vieja NO debe volver a existir');
  const nombre = await A.evaluate(kn => __nube.arbol.gastrogoan.ownerAuth[kn].businesses.T1.name, K.nuevo);
  assert.equal(nombre, 'Casa Paco Nuevo', 'el cambio pendiente llega a la cuenta vigente');
});

await caso('Cola de la lista · una operación antigua para una ruta que ya no existe (otro usuario o sin usuario) se descarta sin crearla', async () => {
  await A.evaluate((kn, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {[kn]: {user: u, createdAt: 1, businesses: neg}}}}; }, K.nuevo, USER, negocios);
  await guardarLogin(A, NUEVO, K.nuevo);
  await A.evaluate(kv => { ownerListOutboxEscribir([{op: 'unlink', authKey: kv, tenantId: 'T1', code: 'NEGOCIO1', name: 'Casa Paco', ts: 2}]); }, K.viejo);
  await A.evaluate(async () => { await vaciarOwnerListOutbox(); });
  assert.deepEqual(await cuentas(A), [K.nuevo], 'no debe crearse la ruta vieja');
  assert.deepEqual(await A.evaluate(() => ownerListOutboxLeer()), [], 'y la operación sale de la cola');
  assert.ok(!(await A.evaluate(kn => __nube.arbol.gastrogoan.ownerAuth[kn].businesses.T1.deleted, K.nuevo)), 'sin usuario apuntado no se aplica a la cuenta vigente');
});

await caso('Entrada · un doble Enter entra UNA sola vez', async () => {
  await A.evaluate((kn, u, neg) => { __nube.arbol = {gastrogoan: {ownerAuth: {[kn]: {user: u, createdAt: 1, businesses: neg}}}}; }, K.nuevo, USER, negocios);
  await guardarLogin(A, NUEVO, K.nuevo);
  const n = await A.evaluate(async (u, p) => {
    window.__entradas = 0;
    document.getElementById('acc-owner-user').value = u; document.getElementById('acc-owner-pin').value = p;
    await Promise.all([confirmOwnerAccess(), confirmOwnerAccess()]);
    return window.__entradas;
  }, USER, NUEVO);
  assert.equal(n, 1);
});

// ── Selector: dos cuentas en el mismo aparato.
const S = await aparato({});
await S.evaluate(u => {
  const yo = ggOwnerId(u), otro = ggOwnerId('otrodueno');
  localStorage.setItem(SLOTS_LS, JSON.stringify([
    {id: 'default', name: 'Bar Ajeno', code: 'AJENO001', ownerId: otro},
    {id: 'bajeno2', name: 'Sucursal Ajena', code: 'AJENO002', ownerId: otro, parentId: 'default'},
    {id: 'bmio1', name: 'Casa Paco', code: 'MIO00001', ownerId: yo},
    {id: 'bmio2', name: 'Casa Paco Playa', code: 'MIO00002', ownerId: yo, parentId: 'bmio1'}]));
  setOwnerLogin(u, ggOwnerAuthKey(u, 'XYZ789'), 'XYZ789');
  document.body.insertAdjacentHTML('beforeend', '<div id="bs-list"></div>');
}, USER);
await caso('Selector · buscar no enseña negocios de OTRA cuenta del aparato', async () => {
  const h = await S.evaluate(() => { filterBusinessSlots(''); const a = document.getElementById('bs-list').innerHTML; filterBusinessSlots('a'); return a + document.getElementById('bs-list').innerHTML; });
  assert.ok(!/Ajen/.test(h), 'aparece un negocio ajeno');
  assert.ok(/Casa Paco/.test(h));
});
await caso('Selector · desplegar un grupo no enseña negocios de OTRA cuenta', async () => {
  const h = await S.evaluate(() => { _bsOpenGroups.clear(); toggleBsGroup('bmio1'); toggleBsGroup('default'); return document.getElementById('bs-list').innerHTML; });
  assert.ok(!/Ajen/.test(h), 'aparece un negocio ajeno');
  assert.ok(/Casa Paco Playa/.test(h), 'la sucursal propia sí sale');
});
await caso('Selector · quitar el negocio ABIERTO deja abierto uno de ESTA cuenta, nunca el de otra', async () => {
  await S.evaluate(u => {
    const yo = ggOwnerId(u), otro = ggOwnerId('otrodueno');
    localStorage.setItem(SLOTS_LS, JSON.stringify([
      {id: 'default', name: 'Bar Ajeno', code: 'AJENO001', ownerId: otro},
      {id: 'bmio1', name: 'Casa Paco', code: 'MIO00001', ownerId: yo}]));
    localStorage.setItem(ACTIVE_SLOT_LS, 'bmio1');
  }, USER);
  await S.goto('about:blank'); await S.goto('http://localhost:8950/dist/index.html#home', {waitUntil:'domcontentloaded'}); await w(900);
  await montarNube(S, {});
  await S.evaluate(() => { try{ reallyRemoveBusinessSlot(ACTIVE_SLOT, true); }catch(e){} });
  await w(1500);
  const r = await S.evaluate(u => ({activo: localStorage.getItem(ACTIVE_SLOT_LS), slots: JSON.parse(localStorage.getItem(SLOTS_LS)), yo: ggOwnerId(u)}), USER);
  assert.notEqual(r.activo, 'default', 'no debe abrirse el negocio de otra cuenta');
  const abierto = r.slots.find(s => s.id === r.activo);
  assert.ok(abierto && abierto.ownerId === r.yo && !abierto.code, 'debe abrirse un hueco vacío propio: ' + JSON.stringify(r));
});

// ── Abrir sucursal.
const P = await aparato({});
await P.evaluate(u => {
  const yo = ggOwnerId(u);
  setOwnerLogin(u, ggOwnerAuthKey(u, 'XYZ789'), 'XYZ789');
  __nube.arbol = {gastrogoan: {ownerAuth: {[ggOwnerAuthKey(u, 'XYZ789')]: {user: u, createdAt: 1, businesses: {}}}}};
  localStorage.setItem(SLOTS_LS, JSON.stringify([{id: 'default', name: 'Casa Paco', code: 'PADRE001', ownerId: yo}]));
  Object.assign(DB.business, {name: 'Casa Paco', plan360Inicio: '2026-11-01', plan360Dias: {d1: {}}, plan360Servicio: {fase: 'mant'}, fiscalFijado: true, formaJuridica: 'sl'});
  DB.cartas = [{id: 1, nombre: 'Carta', secciones: []}];
  window.promptBusinessLicense = async () => ({code: 'HIJO0001', tenantId: ggBizTenantId('HIJO0001')});
  window.promptText = async () => 'Casa Paco Playa';
  window.switchToBusiness = id => { window.__abierto = id; };
}, USER);
await caso('Sucursal · NO copia el Plan 360 del padre ni su forma jurídica fijada (sí la carta)', async () => {
  const r = await P.evaluate(async () => {
    await addSucursal('default');
    const d = await readSlotDB(window.__abierto);
    return {claves: Object.keys(d.business), cartas: (d.cartas || []).length, nombre: d.business.name};
  });
  assert.ok(!r.claves.some(k => /^plan360/.test(k)), 'se copió algo del Plan 360: ' + r.claves.filter(k => /^plan360/.test(k)));
  assert.ok(!r.claves.includes('fiscalFijado'), 'se copió fiscalFijado');
  assert.equal(r.cartas, 1); assert.equal(r.nombre, 'Casa Paco Playa');
});
await caso('Sucursal · la lista de la cuenta guarda de quién es sucursal (parentCode)', async () => {
  await P.evaluate(async () => { await vaciarOwnerListOutbox(); });
  const r = await P.evaluate(u => {
    const k = ggOwnerAuthKey(u, 'XYZ789');
    const cola = ownerListOutboxLeer(); const nube = (((__nube.arbol.gastrogoan || {}).ownerAuth || {})[k] || {}).businesses || {};
    return {cola, nube};
  }, USER);
  const op = r.cola.find(x => x.code === 'HIJO0001') || Object.values(r.nube).find(x => x.code === 'HIJO0001');
  assert.ok(op, 'no hay rastro de la sucursal: ' + JSON.stringify(r));
  assert.equal(op.parentCode, 'PADRE001');
});
await caso('Sucursal · OTRO aparato la recibe como sucursal del padre, no como negocio independiente', async () => {
  const Q = await aparato({});
  const r = await Q.evaluate(async u => {
    const k = ggOwnerAuthKey(u, 'XYZ789');
    __nube.arbol = {gastrogoan: {ownerAuth: {[k]: {user: u, createdAt: 1, businesses: {
      // El hijo llega ANTES que el padre en el recorrido: tiene que engancharse igual.
      [ggBizTenantId('HIJO0001')]: {code: 'HIJO0001', name: 'Casa Paco Playa', parentCode: 'PADRE001'},
      [ggBizTenantId('PADRE001')]: {code: 'PADRE001', name: 'Casa Paco'}}}}}};
    setOwnerLogin(u, k, 'XYZ789');
    await syncOwnerBusinessList();
    const sl = getBusinessSlots(); const padre = sl.find(x => x.code === 'PADRE001'), hijo = sl.find(x => x.code === 'HIJO0001');
    return {padre: padre && padre.id, hijoPadre: hijo && hijo.parentId};
  }, USER);
  assert.ok(r.padre, 'no llegó el padre');
  assert.equal(r.hijoPadre, r.padre, 'la sucursal no quedó enganchada a su padre: ' + JSON.stringify(r));
});
await caso('Sucursal · si el padre no tiene datos en este aparato, avisa ANTES de gastar el código', async () => {
  const r = await P.evaluate(async () => {
    localStorage.setItem(SLOTS_LS, JSON.stringify(getBusinessSlots().concat([{id: 'bvacio', name: 'Bar Sin Abrir', code: 'VACIO001', ownerId: currentOwnerId()}])));
    let pidioCodigo = false, avisos = 0;
    window.promptBusinessLicense = async () => { pidioCodigo = true; return null; };
    window.confirmModal = async () => { avisos++; return false; };
    await addSucursal('bvacio');
    return {pidioCodigo, avisos};
  });
  assert.equal(r.avisos, 1, 'debe avisar'); assert.equal(r.pidioCodigo, false, 'y no pedir el código si se cancela');
});

await caso('Nombre · el del negocio abierto manda: si la copia del selector se quedó atrás, se corrige al abrir el selector (y en la cuenta)', async () => {
  const N = await aparato({});
  const r = await N.evaluate(async u => {
    const k = ggOwnerAuthKey(u, 'XYZ789'), tId = ggBizTenantId('MIO00009');
    __nube.arbol = {gastrogoan: {ownerAuth: {[k]: {user: u, createdAt: 1, businesses: {[tId]: {code: 'MIO00009', name: 'Nuevo negocio'}}}}}};
    setOwnerLogin(u, k, 'XYZ789');
    localStorage.setItem(SLOTS_LS, JSON.stringify([{id: 'default', name: 'Nuevo negocio', code: 'MIO00009', ownerId: ggOwnerId(u)}]));
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'MIO00009', tenantId: tId}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    DB.business.name = 'La Taberna de Ana';
    window.refrescarListaDeNegociosSiToca = () => {};
    showBusinessSelectScreen();
    await vaciarOwnerListOutbox();
    return {slot: getBusinessSlots()[0].name, nube: __nube.arbol.gastrogoan.ownerAuth[k].businesses[tId].name,
            pantalla: (document.getElementById('business-select-screen') || {}).innerHTML || ''};
  }, USER);
  assert.equal(r.slot, 'La Taberna de Ana');
  assert.equal(r.nube, 'La Taberna de Ana', 'la lista de la cuenta en la nube también');
  assert.ok(r.pantalla.includes('La Taberna de Ana'), 'el selector enseña el nombre de Mi Negocio');
});

await caso('Ningún error de JavaScript', async () => { const e = paginas.flatMap(p => p.errs); assert.deepEqual(e, []); });
await browser.close();
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); process.exit(fallos ? 1 : 0);
