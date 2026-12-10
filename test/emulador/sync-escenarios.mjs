// SINCRONIZACIÓN Y OFFLINE (fase F05 de la auditoría): siete escenarios con DOS aparatos reales contra el emulador oficial de Firebase,
// con las reglas REALES. No arregla nada: mide lo que la app hace de verdad y lo deja escrito.
//
// Cómo se corta la red: cada aparato es un NAVEGADOR propio lanzado con su propio proxy HTTP (`crearProxy`, `--proxy-bypass-list=<-loopback>` para que
// también el tráfico a 127.0.0.1 pase por él). Cortar = matar las conexiones hacia el puerto de la base de datos y rechazar las nuevas; el resto
// (la página servida en local, la autenticación) sigue pasando. Así se puede cortar un aparato sin tocar al otro y, sobre todo, RECARGAR la página
// con la nube inalcanzable (con `page.setOfflineMode` no se podría ni recargar). ⚠️ Un proxy TCP delante del puerto de la base NO sirve: el emulador
// responde al handshake con su propio host (`h`:"127.0.0.1:9400") y el SDK reconecta DIRECTAMENTE ahí, saltándose el proxy (lo comprobé).
//
// Cómo se lee cada línea:   ✅/❌  Sx [RIESGO|CONTROL · incidencia]  esperaba: … → pasó: …
//   · RIESGO  = la hipótesis de la auditoría es que ESTO falla. ✅ = el fallo existe (la incidencia queda CONFIRMADA); ❌ = no se reprodujo (DESCARTADA).
//   · CONTROL = se espera que la protección funcione. ✅ = funciona; ❌ = la protección FALLA (hallazgo).
// El proceso sale con 0 aunque haya ❌ (son hallazgos, no fallos del banco); sale con 1 solo si el banco mismo revienta.
import puppeteer from 'puppeteer-core';
import net from 'node:net';
import http from 'node:http';

const PDB = +(process.env.SE_DB || 9400), PWEB = process.env.SE_WEB || 8971, SDKD = process.env.SE_SDK || '__sdk_se', PROXY0 = +(process.env.SE_PROXY0 || 9410);
const H = {Authorization:'Bearer owner'};
const w = ms => new Promise(r => setTimeout(r, ms));
const gf = (u, o) => fetch(u, Object.assign({headers:H}, o || {}));
for(const ns of ['demo-gastrogoan', 'demo-plataforma']) await gf(`http://127.0.0.1:${PDB}/.json?ns=${ns}`, {method:'DELETE'});

/* ─── registro de resultados ─── */
const res = [];
let escActual = '';
const chk = (id, tipo, ref, esperaba, cond, paso) => {
  const veredicto = tipo === 'RIESGO' ? (cond ? 'CONFIRMA ' + ref : 'DESCARTA ' + ref) : (cond ? 'control OK' : 'el CONTROL FALLA');
  res.push({esc: escActual, id, tipo, ref, ok: !!cond, veredicto});
  console.log(`${cond ? '✅' : '❌'} ${id} [${tipo}${ref ? ' · ' + ref : ''}] esperaba: ${esperaba} → pasó: ${paso}   ⇒ ${veredicto}`);
};
const info = (...a) => console.log('   ℹ️ ', ...a);
const canon = o => JSON.stringify(o, (k, v) => (v && typeof v === 'object' && !Array.isArray(v)) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v);
const esperar = async (fn, ms = 15000, paso = 400) => { const t0 = Date.now(); while(Date.now() - t0 < ms){ try{ if(await fn()) return true; }catch(e){} await w(paso); } return false; };

/* ─── proxy HTTP por aparato: aquí se corta y se restablece el acceso a la base de datos ─── */
function crearProxy(puerto){
  const cuenta = {pasadas: 0, bloqueadas: 0}; let cortado = false; const dbSocks = new Set(); const estado = {lat: 0};   // lat = retraso (ms) de lo que SALE del aparato hacia la base: sirve para tener una escritura «en vuelo»
  const esLocal = h => h === '127.0.0.1' || h === 'localhost';
  const bloquea = (host, port) => !esLocal(host) || (cortado && +port === PDB);   // lo que no es local falla al instante (la prueba no sale a internet)
  const srv = http.createServer((req, res) => {
    let u; try{ u = new URL(req.url); }catch(e){ res.writeHead(400); return res.end(); }
    const port = +u.port || 80;
    if(bloquea(u.hostname, port)){ cuenta.bloqueadas++; req.socket.destroy(); return; }
    cuenta.pasadas++;
    const p = http.request({host: u.hostname, port, path: u.pathname + u.search, method: req.method, headers: req.headers}, r => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    if(port === PDB){ dbSocks.add(req.socket); p.on('socket', s => dbSocks.add(s)); }
    p.on('error', () => res.destroy()); req.pipe(p);
  });
  srv.on('connect', (req, cs, head) => {   // WebSocket y HTTPS pasan por aquí
    const [h, pStr] = req.url.split(':'); const port = +pStr;
    if(bloquea(h, port)){ cuenta.bloqueadas++; cs.destroy(); return; }
    cuenta.pasadas++;
    const s = net.connect(port, h, () => {
      cs.write('HTTP/1.1 200 Connection Established\r\n\r\n'); if(head && head.length) s.write(head); s.pipe(cs);
      cs.on('data', c => { if(port === PDB && estado.lat > 0) setTimeout(() => { if(!s.destroyed) s.write(c); }, estado.lat); else s.write(c); });
    });
    if(port === PDB){ dbSocks.add(cs); dbSocks.add(s); }
    const fin = () => { cs.destroy(); s.destroy(); dbSocks.delete(cs); dbSocks.delete(s); };
    cs.on('error', fin); s.on('error', fin); cs.on('close', fin); s.on('close', fin);
  });
  srv.listen(puerto, '127.0.0.1');
  return {port: puerto, cuenta, estado, cortar(){ cortado = true; dbSocks.forEach(s => s.destroy()); dbSocks.clear(); }, abrir(){ cortado = false; }, cerrar(){ cortado = true; dbSocks.forEach(s => s.destroy()); srv.close(); }};
}

/* ─── aparatos ─── */
const dispositivos = []; let nProxy = 0;
async function abrirPagina(d){
  const page = await d.ctx.newPage(); await page.setCacheEnabled(false);
  d.errs = d.errs || []; page.on('pageerror', e => d.errs.push(e.message));
  page.on('dialog', x => x.accept().catch(() => {}));   // beforeunload de «hay cambios sin guardar»: no debe colgar la prueba
  await page.setRequestInterception(true);
  page.on('request', req => { const m = req.url().match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/);
    if(m) return req.continue({url: `http://localhost:${PWEB}/${SDKD}/` + m[1]}); req.continue(); });
  await page.evaluateOnNewDocument(pdb => {
    const iv = setInterval(() => { try{ if(typeof PLATFORM_FIREBASE_CONFIG !== 'undefined'){ PLATFORM_FIREBASE_CONFIG.databaseURL = `http://127.0.0.1:${pdb}/?ns=demo-plataforma`; clearInterval(iv); } }catch(e){} }, 5);
    setTimeout(() => clearInterval(iv), 4000);
    window.__vnSinAuto = true;   // 3/12 (DT-015): la migración automática a «ventas una a una» se prueba en ventas-nube.mjs; aquí cada escenario elige su layout con la bandera
    const hoy = new Date().toISOString().slice(0, 10);
    window.__mk = {
      venta: id => ({id, date: hoy, createdAt: new Date().toISOString(), total: 20, subtotal: 18.2, propina: 0, tipo: 'mesa', metodoPago: 'Efectivo', pagos: [{label: 'Efectivo', amount: 20, metodoPago: 'Efectivo'}], items: [{name: 'Menú', qty: 1, price: 20, ivaPct: 10}]}),
      pedido: id => ({id, tipo: 'takeaway', status: 'abierta', origen: 'web', clienteNombre: 'Cliente ' + id, items: [{lineId: 'l' + id, name: 'Paella', qty: 1, price: 12}], tandas: [], createdAt: new Date().toISOString()}),
      reserva: id => ({id, name: 'Reserva ' + id, date: hoy, time: '21:00', pax: 2, status: 'confirmed', createdAt: new Date().toISOString()}),
      ing: (id, name) => ({id, name, unit: 'kg', price: 1.2, category: 'Verduras'}),
    };
  }, PDB);
  d.page = page; return page;
}
async function dispositivo(nombre){
  const proxy = crearProxy(PROXY0 + nProxy++);
  const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: true,
    args: ['--no-sandbox', `--proxy-server=http://127.0.0.1:${proxy.port}`, '--proxy-bypass-list=<-loopback>']});   // un navegador por aparato: IndexedDB y localStorage SEPARADOS, y red cortable por separado
  const ctx = await browser.createBrowserContext();
  const d = {nombre, browser, ctx, proxy, errs: [], dburl: `http://127.0.0.1:${PDB}/?ns=demo-gastrogoan`};
  await abrirPagina(d); dispositivos.push(d); return d;
}
const conectado = d => d.page.evaluate(() => typeof cloudRef !== 'undefined' && !!cloudRef && !!lastSyncedSnapshot && socketConnected === true).catch(() => false);
const sinSocket = d => d.page.evaluate(() => typeof socketConnected !== 'undefined' && socketConnected === false).catch(() => false);
async function prepararPagina(d, espera = 3000){
  await d.page.evaluate(() => (typeof dbReadyPromise !== 'undefined') ? dbReadyPromise : null).catch(() => {});
  await w(espera);
  await d.page.evaluate(() => {
    ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
    window.confirmModal = async () => true; window.isOwnerSession = () => true;
    if(!window.__toasts){ window.__toasts = []; const o = window.showToast; if(typeof o === 'function') window.showToast = function(m){ try{ window.__toasts.push(String(m)); }catch(e){} return o.apply(this, arguments); }; }
  }).catch(() => {});
}
async function arrancar(d, code, bandera){
  await d.page.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'});
  await d.page.evaluate(async ({code, dburl, bandera}) => {
    if(typeof dbReadyPromise !== 'undefined') await dbReadyPromise;   // si no, loadDB() reemplaza lo sembrado
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: 'jefe', authKey: 'k', pinHash: 'h'}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
    DB.business.ownFirebase = {apiKey: 'fake', databaseURL: dburl};
    if(bandera !== undefined) DB.business.ventasPorMes = bandera;
    await saveDB();
  }, {code, dburl: d.dburl, bandera});
  for(let i = 0; i < 6; i++){   // el primer arranque tras levantar el emulador a veces no conecta: se reintenta
    await d.page.reload({waitUntil: 'domcontentloaded'});
    await prepararPagina(d, 3000);
    if(await esperar(() => conectado(d), 10000, 500)) break;
  }
  d.code = code; d.tid = await d.page.evaluate(() => getTenantId());
  return await conectado(d);
}
/* Recarga el aparato (con la red como esté en ese momento) y espera a que la app cargue. */
async function recargar(d){ await d.page.reload({waitUntil: 'domcontentloaded'}); await prepararPagina(d, 2500); }
/* Cierra la pestaña y abre otra en el MISMO contexto (misma IndexedDB/localStorage), como quien cierra y reabre la app. */
async function reabrir(d, duro = false){
  // duro=false: como cerrar la pestaña (corre beforeunload/pagehide). duro=true: el sistema operativo mata la pestaña (móvil sin memoria, batería): NO corre ningún manejador.
  await d.page.close({runBeforeUnload: !duro}).catch(() => {});
  await w(1500);      // lo que beforeunload dejó en camino tiene tiempo de llegar (cortar justo al cerrar lo descartaba: era un fallo del banco, no de la app)
  d.proxy.cortar();   // la página nueva arranca SIN red: así se lee lo que guardó el disco antes de que la nube pueda opinar (quien llama reabre la red)
  await abrirPagina(d);
  await d.page.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'});
  await prepararPagina(d, 3000);
}

/* ─── lectura de la nube por REST (administrador del emulador) ─── */
const nube = async (tid, ruta) => (await gf(`http://127.0.0.1:${PDB}/gastrogoan/tenants/${tid}/${ruta}.json?ns=demo-gastrogoan`)).json();
const lista = v => Array.isArray(v) ? v.filter(Boolean) : Object.values(v || {}).filter(Boolean);
const nombreNube = async (tid, id) => (lista(await nube(tid, 'db/ingredients')).find(i => i.id === id) || {}).name;
const idsNubeVentas = async (tid, vn) => vn ? Object.keys((await nube(tid, 'ventas')) || {}).sort() : lista(await nube(tid, 'db/sales')).map(s => String(s.id)).sort();

/* Foto comparable de lo que importa en un aparato. */
const FOTO = () => ({
  sales: (DB.sales || []).map(s => String(s.id)).sort(),
  orders: (DB.tpvOrders || []).map(o => String(o.id)).sort(),
  res: (DB.reservations || []).map(r => String(r.id)).sort(),
  ings: Object.fromEntries((DB.ingredients || []).filter(i => /^(i[1-9]|nA|nB)$/.test(i.id)).map(i => [i.id, [i.name, i.price, i.unit]])),   // solo los de la prueba: la app siembra además ~270 del catálogo
  biz: {name: DB.business.name, phone: DB.business.phone, address: DB.business.address},
  stock: Object.fromEntries(Object.entries(DB.stock || {}).map(([k, v]) => [k, v && v.qty])),
  plato: (((DB.cartas || [])[0] || {}).secciones || []).flatMap(s => s.platos || []).map(p => [p.id, p.stock, p.disponible]),
  gv: (DB.giftVouchers || []).map(v => v.id).sort(),
  lr: DB.loyaltyRewards || [],
});
const foto = d => d.page.evaluate(FOTO);
const mismoEstado = async (...ds) => { const f = await Promise.all(ds.map(foto)); return f.every(x => canon(x) === canon(f[0])); };
// T6 (10/12): desde que la app ANOTA lo descartado (registro local `descartes`, campana y toast «Se descartó un cambio tuyo…»), eso también cuenta como aviso.
const conflictos = d => d.page.evaluate(() => ({auditoria: (DB.auditLog || []).filter(a => a.action === 'sync_conflict').length + (typeof descartesLeer === 'function' ? descartesLeer().items.length : 0), toasts: (window.__toasts || []).filter(m => /conflic|sobrescri|overwr|pisad|descart|discard/i.test(m)).length}));

/* Pareja de aparatos con un negocio base ya convergido. */
async function pareja(code, opts = {}){
  // El primer arranque de un negocio nuevo contra el emulador falla de vez en cuando (el propio banco lo reintenta en `arrancar`, y aun así alguna vez no
  // conecta). Se monta la pareja de nuevo, con otro código (otra nube vacía), hasta 3 veces: lo que NO se admite es dar un fallo del banco por resultado.
  let ultimo;
  for(let intento = 0; intento < 3; intento++){
    try{ return await parejaUnIntento(intento ? code.slice(0, 7) + 'abc'[intento] : code, opts); }
    catch(e){ ultimo = e; console.log(`   ⚠️  el banco reintenta el montaje (${e.message.slice(0, 120)})`);
      for(const d of dispositivos.splice(0)){ try{ d.proxy.cerrar(); await d.browser.close(); }catch(_){} } }
  }
  throw ultimo;
}
async function parejaUnIntento(code, {vn = false} = {}){
  const A = await dispositivo('A'), B = await dispositivo('B');
  const okA = await arrancar(A, code, vn ? true : false);
  if(!okA) throw new Error('A no conectó con la nube del emulador (' + code + ')');
  await A.page.evaluate(() => {
    DB.ingredients = ['Tomate', 'Cebolla', 'Pimiento', 'Ajo', 'Perejil', 'Zanahoria', 'Puerro', 'Apio', 'Nabo'].map((n, i) => __mk.ing('i' + (i + 1), n));
    DB.cartas = [{id: 'c1', name: 'Carta', secciones: [{id: 's1', name: 'Principales', platos: [{id: 'p1', name: 'Paella', price: 12, stock: 10, disponible: true}]}]}];
    DB.stock = {i1: {qty: 10, min: 2}, i2: {qty: 8, min: 1}, i3: {qty: 5, min: 1}};
    DB.giftVouchers = [{id: 'g0', code: 'AAAA', importe: 10, fecha: new Date().toISOString()}];
    DB.loyaltyRewards = ['Postre gratis'];
    saveDB();
  });
  const okB = await arrancar(B, code, undefined);
  if(!okB) throw new Error('B no conectó con la nube del emulador (' + code + ')');
  const llego = await esperar(async () => { const f = await foto(B); return Object.keys(f.ings).length === 9 && f.plato.length === 1 && f.gv.length === 1; }, 20000);
  if(!llego){
    const dg = d => d.page.evaluate(() => ({cloud: typeof cloudRef !== 'undefined' && !!cloudRef, snap: !!lastSyncedSnapshot, sock: socketConnected, badge: lastSyncBadgeState, err: String(lastSyncErrorCode || '').slice(0, 120), ings: (DB.ingredients || []).length})).catch(e => String(e));
    throw new Error('el negocio base no llegó a B (' + code + ') · A=' + JSON.stringify(await dg(A)) + ' B=' + JSON.stringify(await dg(B)) + ' · nube ings=' + lista(await nube(A.tid, 'db/ingredients')).length + ' erroresB=' + JSON.stringify(B.errs.slice(0, 3)));
  }
  await esperar(() => mismoEstado(A, B), 8000);
  // espera a que no quede nada por subir en A (foto de lo enviado al día)
  await w(1500);
  return {A, B};
}
const cortar = async d => { d.proxy.cortar(); const ok = await esperar(() => sinSocket(d), 15000, 300); if(!ok) info(d.nombre + ': el socket no cayó tras cortar'); return ok; };
const abrirRed = async d => { d.proxy.abrir(); };
const editarIng = (d, id, campos) => d.page.evaluate(({id, campos}) => { const i = DB.ingredients.find(x => x.id === id); Object.assign(i, campos); saveDB(); }, {id, campos});
const nombreLocal = (d, id) => d.page.evaluate(id => { const i = (DB.ingredients || []).find(x => x.id === id); return i ? i.name : '(no existe)'; }, id);

/* ═══════════════════════════════════════════════════════════════
   S1 (GG-049) editar un registro EXISTENTE, cortar la subida, recargar
   ═══════════════════════════════════════════════════════════════ */
async function S1(){
  escActual = 'S1';
  console.log('\n══ S1 · editar un registro existente + corte + recarga (GG-049) ══');
  const {A, B} = await pareja('SYNCE001');
  const tid = A.tid;

  // S1a: red cortada, edición, 1,5 s (la subida se intenta y no sale), recarga CON la red aún cortada, luego vuelve la red.
  await cortar(A);
  const cf00 = await conflictos(A);   // avisos que ya había ANTES de la edición (el aviso solo cuenta si es nuevo)
  await editarIng(A, 'i1', {name: 'Tomate-editado-offline'});
  await w(1500);
  const cloud0 = await nombreNube(tid, 'i1'), b0 = await nombreLocal(B, 'i1');
  await recargar(A);
  const trasRecarga = await nombreLocal(A, 'i1');
  abrirRed(A);
  const reconecto = await esperar(() => conectado(A), 30000, 500);
  await w(5000);
  const aF = await nombreLocal(A, 'i1'), bF = await nombreLocal(B, 'i1'), cF = await nombreNube(tid, 'i1'), cf = await conflictos(A);
  info(`S1a: nube antes de recargar="${cloud0}", B="${b0}", A tras recargar (sin red)="${trasRecarga}", reconectó=${reconecto}; final A="${aF}" B="${bF}" nube="${cF}"; avisos A=${JSON.stringify(cf)}`);
  chk('S1a-1', 'CONTROL', '', 'la edición hecha sin red SE GUARDA en el aparato y sobrevive a la recarga', trasRecarga === 'Tomate-editado-offline', `tras recargar sin red A tiene "${trasRecarga}"`);
  chk('S1a-2', 'RIESGO', 'GG-049', 'al volver la red, la nube PISA la edición local (nadie ha subido nada, pero se pierde)', reconecto && aF === 'Tomate' && cF === 'Tomate', `A="${aF}", B="${bF}", nube="${cF}" (editado era "Tomate-editado-offline")`);
  chk('S1a-3', 'RIESGO', 'GG-049', 'la pérdida es SILENCIOSA (ni aviso de conflicto nuevo ni toast)', aF === 'Tomate' && cf.auditoria === cf00.auditoria && cf.toasts === cf00.toasts, `avisos antes=${JSON.stringify(cf00)} después=${JSON.stringify(cf)}`);

  // S1b: red cortada, edición y recarga inmediata (<0,8 s: ni siquiera dio tiempo a intentar la subida).
  // (A ya reconectó: se corta de nuevo ANTES de editar para que el único destino posible sea el disco local)
  await esperar(() => conectado(A), 15000);
  await cortar(A);
  await A.page.evaluate(() => { DB.ingredients.find(x => x.id === 'i2').name = 'Cebolla-recarga-<0.8s'; saveDB(); });
  await A.page.reload({waitUntil: 'domcontentloaded'});   // sin esperar nada
  await prepararPagina(A, 2500);
  const b1Local = await nombreLocal(A, 'i2');
  abrirRed(A);
  await esperar(() => conectado(A), 30000, 500); await w(5000);
  const a1 = await nombreLocal(A, 'i2'), c1 = await nombreNube(tid, 'i2');
  info(`S1b: A tras recargar (<0,8 s, sin red)="${b1Local}"; final A="${a1}" nube="${c1}"`);
  chk('S1b-1', 'CONTROL', '', 'recargar a los pocos ms NO pierde la edición en el disco local (pagehide vuelca IndexedDB)', b1Local === 'Cebolla-recarga-<0.8s', `en el disco quedó "${b1Local}"`);
  chk('S1b-2', 'RIESGO', 'GG-049', 'con la red de vuelta, la nube pisa la edición hecha en la ventana de 0,8 s', a1 === 'Cebolla' && c1 === 'Cebolla', `final A="${a1}", nube="${c1}"`);

  // S1c: SIN cortar la red: edición y la página se sustituye a los pocos ms (antes de los 0,8 s de CLOUD_SYNC_DELAY).
  await esperar(() => conectado(A), 15000);
  await A.page.evaluate(() => { DB.ingredients.find(x => x.id === 'i3').name = 'Pimiento-recarga-online'; saveDB(); });
  // ⚠️ Con page.reload() la primera versión no distinguía nada: se probó también con about:blank. En los dos casos js/app.js engancha `beforeunload` y
  // `visibilitychange→hidden` a flushCloudSync(): si hay un cambio agrupado, lo envía AL MOMENTO. Es la protección que se quiere medir.
  await A.page.goto('about:blank'); await w(1200);
  const cEnVuelo = await nombreNube(tid, 'i3');
  await A.page.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'});
  await prepararPagina(A, 2500);
  await esperar(() => conectado(A), 30000, 500); await w(4000);
  const a2 = await nombreLocal(A, 'i3'), b2 = await nombreLocal(B, 'i3'), c2 = await nombreNube(tid, 'i3');
  info(`S1c (red ok): la nube ya tenía "${cEnVuelo}" justo tras salir de la página; final A="${a2}" B="${b2}" nube="${c2}"`);
  chk('S1c', 'CONTROL', 'GG-049', 'con la red buena, salir/recargar antes de los 0,8 s NO pierde la edición (beforeunload/hidden fuerzan la subida)', a2 === 'Pimiento-recarga-online' && b2 === 'Pimiento-recarga-online' && c2 === 'Pimiento-recarga-online', `final A="${a2}", B="${b2}", nube="${c2}"; subida ya hecha al salir: ${cEnVuelo === 'Pimiento-recarga-online'}`);

  // S1d: el stock de un plato de carta (venta sin sincronizar) y recarga.
  await esperar(() => conectado(A), 15000);
  await cortar(A);
  await A.page.evaluate(() => { DB.cartas[0].secciones[0].platos[0].stock = 7; saveDB(); });
  await w(1200);
  await recargar(A); abrirRed(A);
  await esperar(() => conectado(A), 30000, 500); await w(5000);
  const stA = (await foto(A)).plato, stB = (await foto(B)).plato, stN = await nube(tid, 'db/cartas');
  const stNube = lista(stN)[0] ? lista(lista(stN)[0].secciones)[0].platos : null;
  info(`S1d: plato p1 stock 10→7 sin red + recarga: A=${canon(stA)} B=${canon(stB)} nube=${canon(stNube && lista(stNube).map(p => [p.id, p.stock]))}`);
  chk('S1d', 'RIESGO', 'GG-049', 'la rebaja de raciones hecha sin red se pierde al recargar (vuelve a 10: sobreventa)', stA[0] && stA[0][1] === 10, `A=${canon(stA)}, B=${canon(stB)}`);

  // S1e (hallazgo NUEVO): un AJUSTE del negocio (DB.business) editado sin red y recarga. `business` se fusiona a tres bandas contra la foto de lo enviado en
  // applyRemoteBlock, pero en el arranque (mergeRemoteIntoLocal) la foto es null y el bloque entero lo manda la nube.
  await esperar(() => conectado(A), 20000);
  await cortar(A);
  await A.page.evaluate(() => { DB.business.phone = '600-OFFLINE'; saveDB(); });
  await w(1200);
  await recargar(A); abrirRed(A);
  await esperar(() => conectado(A), 30000, 500); await w(5000);
  const phA = await A.page.evaluate(() => DB.business.phone || ''), phN = await nube(tid, 'db/business/phone');
  info(`S1e: business.phone editado sin red + recarga: A="${phA}" nube=${canon(phN)}`);
  chk('S1e', 'RIESGO', 'NUEVO', 'un ajuste de Mi Negocio hecho sin red se pierde igual que un ingrediente al recargar', phA !== '600-OFFLINE' && phN !== '600-OFFLINE', `A="${phA}", nube=${canon(phN)}`);
}

/* ═══════════════════════════════════════════════════════════════
   S2 el encargo: A crea, B edita el negocio, A cae, ambos operan, A vuelve
   ═══════════════════════════════════════════════════════════════ */
async function S2(vn, recargaA, code){
  const tag = `S2${vn ? '-vn' : '-legacy'}${recargaA ? '+recarga' : ''}`;
  escActual = tag;
  console.log(`\n══ ${tag} · A crea → B cambia negocio → A offline opera → B opera → A vuelve ${recargaA ? '(A se reinicia estando offline)' : ''} ══`);
  const {A, B} = await pareja(code, {vn});
  const tid = A.tid;
  // 1. A (online) crea una venta y un pedido online
  await A.page.evaluate(() => { DB.sales.push(__mk.venta('V1')); DB.tpvOrders.push(__mk.pedido(7001)); saveDB(); });
  await esperar(async () => { const f = await foto(B); return f.sales.includes('V1') && f.orders.includes('7001'); }, 15000);
  // 2. B cambia información del negocio
  await B.page.evaluate(() => { DB.business.name = 'Bar B'; saveDB(); });
  await esperar(async () => (await foto(A)).biz.name === 'Bar B', 15000);
  // 3. A pierde la conexión y opera
  await cortar(A);
  await A.page.evaluate(() => {
    DB.sales.push(__mk.venta('V2')); DB.tpvOrders.push(__mk.pedido(7002)); DB.reservations.push(__mk.reserva('R1'));
    DB.ingredients.find(x => x.id === 'i1').name = 'Tomate-A-offline'; DB.business.phone = '111-A'; saveDB();
  });
  await w(1500);
  if(recargaA) await recargar(A);
  // 4. B sigue online
  await B.page.evaluate(() => { DB.sales.push(__mk.venta('V3')); DB.business.address = 'Calle B'; DB.ingredients.find(x => x.id === 'i2').name = 'Cebolla-B'; saveDB(); });
  await esperar(async () => (await idsNubeVentas(tid, vn)).includes('V3'), 15000);
  // 5. A recupera la conexión
  abrirRed(A);
  const reco = await esperar(() => conectado(A), 30000, 500);
  const conv = await esperar(() => mismoEstado(A, B), 30000, 600);
  await w(3000);
  const fa = await foto(A), fb = await foto(B), vs = await idsNubeVentas(tid, vn), nI1 = await nombreNube(tid, 'i1'), nI2 = await nombreNube(tid, 'i2');
  const nBiz = await nube(tid, 'db/business');
  info(`${tag}: reconectó=${reco}, convergen A==B=${conv}`);
  info(`A: ventas=${fa.sales} pedidos=${fa.orders} res=${fa.res} i1=${fa.ings.i1} i2=${fa.ings.i2} biz=${canon(fa.biz)}`);
  info(`B: ventas=${fb.sales} pedidos=${fb.orders} res=${fb.res} i1=${fb.ings.i1} i2=${fb.ings.i2} biz=${canon(fb.biz)}`);
  info(`nube: ventas=${vs} i1=${nI1} i2=${nI2} biz=${canon({name: nBiz && nBiz.name, phone: nBiz && nBiz.phone, address: nBiz && nBiz.address})}`);
  const esp = {sales: ['V1', 'V2', 'V3'], orders: ['7001', '7002'], res: ['R1']};
  const sinPerdidas = f => canon(f.sales) === canon(esp.sales) && canon(f.orders) === canon(esp.orders) && canon(f.res) === canon(esp.res);
  chk(tag + '-1', 'CONTROL', '', 'A y B convergen a un estado idéntico', conv, conv ? 'idénticos' : 'DIFIEREN: ' + canon(fa).slice(0, 160) + ' vs ' + canon(fb).slice(0, 160));
  chk(tag + '-2', 'CONTROL', '', 'no se pierde ninguna venta, pedido ni reserva (V1-V3, 7001-7002, R1) en A, B ni nube', sinPerdidas(fa) && sinPerdidas(fb) && canon(vs) === canon(esp.sales), `A=${canon([fa.sales, fa.orders, fa.res])} B=${canon([fb.sales, fb.orders, fb.res])} nubeVentas=${canon(vs)}`);
  const dup = (f) => f.sales.length !== new Set(f.sales).size || f.orders.length !== new Set(f.orders).size;
  chk(tag + '-3', 'CONTROL', '', 'sin duplicados (ids repetidos) en ventas ni pedidos', !dup(fa) && !dup(fb), `A ventas=${fa.sales.length}, B ventas=${fb.sales.length}`);
  chk(tag + '-4', 'CONTROL', recargaA ? 'NUEVO' : '', 'el negocio conserva los tres cambios de campos distintos (name de B, phone de A offline, address de B)', [fa, fb].every(f => f.biz.name === 'Bar B' && f.biz.phone === '111-A' && f.biz.address === 'Calle B') && nBiz && nBiz.phone === '111-A', `A=${canon(fa.biz)} B=${canon(fb.biz)}`);
  const ing = [fa, fb].every(f => f.ings.i1[0] === 'Tomate-A-offline' && f.ings.i2[0] === 'Cebolla-B') && nI1 === 'Tomate-A-offline' && nI2 === 'Cebolla-B';
  chk(tag + '-5', 'RIESGO', 'GG-049', 'las dos ediciones de ingredientes DISTINTOS (A i1, B i2) se pisan: una de las dos se pierde', !ing, ing ? 'se conservaron las dos' : `A i1=${fa.ings.i1[0]} i2=${fa.ings.i2[0]}; B i1=${fb.ings.i1[0]} i2=${fb.ings.i2[0]}; nube i1=${nI1} i2=${nI2}`);
}

/* ═══════════════════════════════════════════════════════════════
   S3 mismo registro editado a la vez
   ═══════════════════════════════════════════════════════════════ */
async function S3(){
  escActual = 'S3';
  console.log('\n══ S3 · dos aparatos editan el MISMO registro a la vez ══');
  const {A, B} = await pareja('SYNCE003');
  const tid = A.tid;
  async function ronda(id, edA, edB, etiqueta){
    await Promise.all([cortar(A), cortar(B)]);
    const cA0 = await conflictos(A), cB0 = await conflictos(B);   // avisos que ya había antes (la preparación del negocio deja 1): solo cuenta lo NUEVO
    await editarIng(A, id, edA); await w(300); await editarIng(B, id, edB);
    await w(1500);
    abrirRed(A); await esperar(() => conectado(A), 25000, 400); await w(2500);   // A llega primero…
    abrirRed(B); await esperar(() => conectado(B), 25000, 400);                   // …y B el último
    await esperar(() => mismoEstado(A, B), 20000, 600); await w(3000);
    const fa = (await foto(A)).ings[id], fb = (await foto(B)).ings[id];
    const n = lista(await nube(tid, 'db/ingredients')).find(i => i.id === id);
    info(`${etiqueta}: A=${canon(fa)} B=${canon(fb)} nube=${canon([n.name, n.price, n.unit])} · avisos A=${canon(await conflictos(A))} B=${canon(await conflictos(B))}`);
    const ca = await conflictos(A), cb = await conflictos(B);
    return {fa, fb, n, ca: {auditoria: ca.auditoria - cA0.auditoria, toasts: ca.toasts - cA0.toasts}, cb: {auditoria: cb.auditoria - cB0.auditoria, toasts: cb.toasts - cB0.toasts}};
  }
  // campos distintos: A cambia el precio, B cambia la unidad
  const r1 = await ronda('i3', {price: 2.5}, {unit: 'ud'}, 'campos distintos (A precio=2.5, B unidad=ud)');
  const ambos = r1.fa[1] === 2.5 && r1.fa[2] === 'ud' && r1.fb[1] === 2.5 && r1.fb[2] === 'ud' && r1.n.price === 2.5 && r1.n.unit === 'ud';
  chk('S3a', 'RIESGO', 'GG-049', 'campos DISTINTOS del mismo registro: uno de los dos cambios se pierde (gana el registro entero de uno)', !ambos, ambos ? 'se conservaron los dos campos' : `quedó A=${canon(r1.fa)} B=${canon(r1.fb)} nube=${canon([r1.n.name, r1.n.price, r1.n.unit])}`);
  chk('S3b', 'RIESGO', 'GG-049', 'y no se avisa a nadie (sin toast ni entrada sync_conflict NUEVA)', !ambos && r1.ca.toasts + r1.cb.toasts + r1.ca.auditoria + r1.cb.auditoria === 0, `avisos NUEVOS: A=${canon(r1.ca)} B=${canon(r1.cb)}`);
  chk('S3c', 'CONTROL', '', 'aun con la pérdida, los dos aparatos y la nube terminan IGUALES', canon(r1.fa) === canon(r1.fb) && r1.fa[1] === r1.n.price, `A=${canon(r1.fa)} B=${canon(r1.fb)}`);
  // mismo campo: los dos renombran
  const r2 = await ronda('i4', {name: 'Ajo-de-A'}, {name: 'Ajo-de-B'}, 'mismo campo (A nombre=Ajo-de-A, B nombre=Ajo-de-B; B reconecta el último)');
  const ganador = r2.n.name;
  chk('S3d', 'CONTROL', '', 'mismo campo: los aparatos terminan con el MISMO nombre (cualquiera de los dos)', r2.fa[0] === r2.fb[0] && r2.fa[0] === ganador && /Ajo-de-/.test(ganador), `A="${r2.fa[0]}" B="${r2.fb[0]}" nube="${ganador}" (gana ${ganador === 'Ajo-de-B' ? 'el último en reconectar, B' : 'A, el primero en reconectar'})`);
  chk('S3e', 'RIESGO', 'GG-049', 'mismo campo: el perdedor no recibe ningún aviso de que su cambio se descartó', r2.ca.toasts + r2.cb.toasts === 0 && r2.ca.auditoria + r2.cb.auditoria === 0, `avisos NUEVOS: A=${canon(r2.ca)} B=${canon(r2.cb)}`);
}

/* ═══════════════════════════════════════════════════════════════
   S4 creaciones simultáneas y borrados concurrentes
   ═══════════════════════════════════════════════════════════════ */
async function S4(){
  escActual = 'S4';
  console.log('\n══ S4 · creaciones simultáneas y borrado vs edición ══');
  const {A, B} = await pareja('SYNCE004');
  const tid = A.tid;
  await Promise.all([cortar(A), cortar(B)]);
  await A.page.evaluate(() => { DB.ingredients.push(__mk.ing('nA', 'Nuevo-de-A')); DB.reservations.push(__mk.reserva('rA')); saveDB(); });
  await B.page.evaluate(() => { DB.ingredients.push(__mk.ing('nB', 'Nuevo-de-B')); DB.reservations.push(__mk.reserva('rB')); saveDB(); });
  // borrado concurrente: A borra i5 (sin red); B edita i5 (sin red)
  await A.page.evaluate(() => { DB.ingredients = DB.ingredients.filter(x => x.id !== 'i5'); saveDB(); });
  await B.page.evaluate(() => { DB.ingredients.find(x => x.id === 'i5').name = 'Perejil-editado-por-B'; saveDB(); });
  // borrado simple: A borra i6; nadie más lo toca
  await A.page.evaluate(() => { DB.ingredients = DB.ingredients.filter(x => x.id !== 'i6'); saveDB(); });
  await w(1500);
  abrirRed(A); await esperar(() => conectado(A), 25000, 400); await w(2500);
  abrirRed(B); await esperar(() => conectado(B), 25000, 400);
  const conv = await esperar(() => mismoEstado(A, B), 25000, 600); await w(4000);
  const fa = await foto(A), fb = await foto(B), nI = lista(await nube(tid, 'db/ingredients')).map(i => i.id).sort(), nR = lista(await nube(tid, 'db/reservations')).map(r => String(r.id)).sort();
  info(`A ing=${Object.keys(fa.ings).sort()} res=${fa.res}`); info(`B ing=${Object.keys(fb.ings).sort()} res=${fb.res}`); info(`nube ing=${nI} res=${nR}`);
  chk('S4a', 'CONTROL', '', 'dos ingredientes nuevos creados a la vez (nA y nB) existen al final en A, B y nube', [fa, fb].every(f => f.ings.nA && f.ings.nB) && nI.includes('nA') && nI.includes('nB'), `A=${!!fa.ings.nA}/${!!fa.ings.nB} B=${!!fb.ings.nA}/${!!fb.ings.nB} nube=${nI.includes('nA')}/${nI.includes('nB')}`);
  chk('S4b', 'CONTROL', '', 'dos reservas nuevas a la vez (rA y rB) existen al final en A, B y nube', [fa, fb].every(f => f.res.includes('rA') && f.res.includes('rB')) && nR.includes('rA') && nR.includes('rB'), `A=${fa.res} B=${fb.res} nube=${nR}`);
  chk('S4c', 'CONTROL', '', 'A y B convergen', conv, conv ? 'idénticos' : 'difieren');
  chk('S4d', 'CONTROL', '', 'un ingrediente borrado en A que nadie toca (i6) NO resucita', !fa.ings.i6 && !fb.ings.i6 && !nI.includes('i6'), `A=${!!fa.ings.i6} B=${!!fb.ings.i6} nube=${nI.includes('i6')}`);
  const resucita = !!fa.ings.i5 || !!fb.ings.i5 || nI.includes('i5');
  chk('S4e', 'RIESGO', '', 'A borra i5 mientras B lo edita: el borrado PIERDE y el registro resucita (o queda desigual)', resucita, `i5 en A=${!!fa.ings.i5}${fa.ings.i5 ? '("' + fa.ings.i5[0] + '")' : ''} B=${!!fb.ings.i5}${fb.ings.i5 ? '("' + fb.ings.i5[0] + '")' : ''} nube=${nI.includes('i5')}`);
}

/* ═══════════════════════════════════════════════════════════════
   S5 stock: un aparato apagado con stock viejo vuelve a abrir
   ═══════════════════════════════════════════════════════════════ */
async function S5(){
  escActual = 'S5';
  console.log('\n══ S5 · A apagado con stock viejo; B vende; A abre (GG-052) ══');
  const {A, B} = await pareja('SYNCE005');
  const tid = A.tid;
  await A.page.goto('about:blank'); await A.page.close();   // A «se apaga» (su IndexedDB queda con el stock viejo)
  // B vende: baja el stock de dos ingredientes, rebaja un plato y borra un ingrediente con su stock
  await B.page.evaluate(() => {
    DB.stock.i1.qty = 6; DB.stock.i2.qty = 5;
    DB.cartas[0].secciones[0].platos[0].stock = 7;
    DB.ingredients = DB.ingredients.filter(x => x.id !== 'i3'); delete DB.stock.i3;
    saveDB();
  });
  await esperar(async () => { const s = await nube(tid, 'db/stock'); return s && s.i1 && s.i1.qty === 6 && !s.i3; }, 15000);
  const stNubeAntes = await nube(tid, 'db/stock');
  info('nube antes de que A abra: stock=' + canon(stNubeAntes));
  await abrirPagina(A);
  await A.page.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'});
  await prepararPagina(A, 3000);
  const aLocal0 = await A.page.evaluate(() => ({stock: Object.fromEntries(Object.entries(DB.stock || {}).map(([k, v]) => [k, v.qty])), i3: !!(DB.ingredients || []).find(x => x.id === 'i3')}));
  await esperar(() => conectado(A), 30000, 500);
  await esperar(() => mismoEstado(A, B), 20000, 600); await w(4000);
  const fa = await foto(A), fb = await foto(B), sN = await nube(tid, 'db/stock'), nI = lista(await nube(tid, 'db/ingredients')).map(i => i.id);
  info(`A antes de bajar la nube: stock=${canon(aLocal0.stock)} tiene i3=${aLocal0.i3}`);
  info(`final A stock=${canon(fa.stock)} plato=${canon(fa.plato)} | B stock=${canon(fb.stock)} plato=${canon(fb.plato)} | nube stock=${canon(sN && Object.fromEntries(Object.entries(sN).map(([k, v]) => [k, v.qty])))}`);
  const pierdeVenta = fa.stock.i1 === 10 && fb.stock.i1 === 10;
  chk('S5a', 'RIESGO', 'GG-052', 'A abre con stock viejo (i1=10, i2=8): el stock viejo de A PISA el que bajó B (i1=6, i2=5) en A, B y nube', pierdeVenta && fa.stock.i2 === 8, `i1: A=${fa.stock.i1} B=${fb.stock.i1} nube=${sN && sN.i1 && sN.i1.qty} (correcto: 6); i2: A=${fa.stock.i2} B=${fb.stock.i2} (correcto: 5)`);
  chk('S5b', 'CONTROL', '', 'las raciones del plato de carta (mergeCartaStock, por diferencias) sí se respetan: 7 en los dos', canon(fa.plato) === canon([['p1', 7, true]]) && canon(fb.plato) === canon([['p1', 7, true]]), `A=${canon(fa.plato)} B=${canon(fb.plato)}`);
  chk('S5c', 'RIESGO', 'GG-052', 'el stock de un ingrediente borrado por B (i3) resucita como entrada huérfana por el mapa plano de A', !!fa.stock.i3 || !!(sN && sN.i3), `i3 ingrediente borrado=${!nI.includes('i3')}; stock.i3 en A=${fa.stock.i3} B=${fb.stock.i3} nube=${!!(sN && sN.i3)}`);
  chk('S5d', 'CONTROL', '', 'A y B convergen', canon(fa) === canon(fb), canon(fa) === canon(fb) ? 'idénticos' : 'difieren');
}

/* ═══════════════════════════════════════════════════════════════
   S6 bloques sin rama de fusión (giftVouchers, loyaltyRewards)
   ═══════════════════════════════════════════════════════════════ */
async function S6(){
  escActual = 'S6';
  console.log('\n══ S6 · giftVouchers y loyaltyRewards modificados a la vez (GG-053) ══');
  const {A, B} = await pareja('SYNCE006');
  const tid = A.tid;
  await Promise.all([cortar(A), cortar(B)]);
  await A.page.evaluate(() => { DB.giftVouchers.push({id: 'gA', code: 'VALE-A', importe: 25, fecha: new Date().toISOString()}); DB.loyaltyRewards.push('Premio de A'); saveDB(); });
  await B.page.evaluate(() => { DB.giftVouchers.push({id: 'gB', code: 'VALE-B', importe: 40, fecha: new Date().toISOString()}); DB.loyaltyRewards.push('Premio de B'); saveDB(); });
  await w(1500);
  abrirRed(A); await esperar(() => conectado(A), 25000, 400); await w(2500);
  abrirRed(B); await esperar(() => conectado(B), 25000, 400);
  await esperar(() => mismoEstado(A, B), 20000, 600); await w(4000);
  const fa = await foto(A), fb = await foto(B), nG = lista(await nube(tid, 'db/giftVouchers')).map(v => v.id).sort(), nL = lista(await nube(tid, 'db/loyaltyRewards'));
  info(`vales: A=${fa.gv} B=${fb.gv} nube=${nG}`); info(`premios: A=${canon(fa.lr)} B=${canon(fb.lr)} nube=${canon(nL)}`);
  const ambosVales = [fa.gv, fb.gv, nG].every(g => g.includes('gA') && g.includes('gB'));
  chk('S6a', 'RIESGO', 'GG-053', 'vales regalo creados a la vez en dos aparatos: uno de los dos se pierde (el bloque no se fusiona)', !ambosVales, ambosVales ? 'se conservaron los dos' : `A=${fa.gv} B=${fb.gv} nube=${nG}`);
  const ambosPremios = [fa.lr, fb.lr, nL].every(l => l.includes('Premio de A') && l.includes('Premio de B'));
  chk('S6b', 'RIESGO', 'GG-053', 'premios de fidelidad añadidos a la vez: uno de los dos se pierde', !ambosPremios, ambosPremios ? 'se conservaron los dos' : `A=${canon(fa.lr)} B=${canon(fb.lr)} nube=${canon(nL)}`);
  chk('S6c', 'CONTROL', '', 'A y B terminan iguales (aunque pierdan uno)', canon(fa.gv) === canon(fb.gv) && canon(fa.lr) === canon(fb.lr), 'gv ' + (canon(fa.gv) === canon(fb.gv)) + ', lr ' + (canon(fa.lr) === canon(fb.lr)));
  // vale canjeado en B (online) mientras A (offline) lo edita otra vez: no se pregunta, pero se anota qué pasa con un canje
  chk('S6d', 'CONTROL', '', 'el vale previo (g0), no tocado, sigue en los tres sitios', [fa.gv, fb.gv, nG].every(g => g.includes('g0')), `A=${fa.gv.includes('g0')} B=${fb.gv.includes('g0')} nube=${nG.includes('g0')}`);
}

/* ═══════════════════════════════════════════════════════════════
   S7 cerrar la pestaña a mitad de una subida
   ═══════════════════════════════════════════════════════════════ */
async function S7(){
  escActual = 'S7';
  console.log('\n══ S7 · cierre de la pestaña a mitad de una subida ══');
  const {A, B} = await pareja('SYNCE007');
  const tid = A.tid;
  const caso = async (id, etiqueta, accion, duro = false) => {
    await esperar(() => conectado(A), 15000);
    await accion(id);
    await reabrir(A, duro);
    const local0 = await nombreLocal(A, id);
    A.proxy.estado.lat = 0; A.proxy.abrir();
    await esperar(() => conectado(A), 30000, 500); await w(5000);
    const a = await nombreLocal(A, id), b = await nombreLocal(B, id), n = await nombreNube(tid, id);
    info(`${etiqueta}: A al reabrir (antes de bajar la nube)="${local0}"; final A="${a}" B="${b}" nube="${n}"`);
    return {local0, a, b, n};
  };
  const edita = (id, nombre) => A.page.evaluate(({id, nombre}) => { DB.ingredients.find(x => x.id === id).name = nombre; saveDB(); }, {id, nombre});
  // (a) cierre normal inmediato tras guardar (se corre beforeunload) — CON la red cortada justo antes, para que solo cuente el disco
  const ra = await caso('i7', 'S7a cierre normal inmediato (sin red)', async id => { A.proxy.cortar(); await edita(id, 'Puerro-S7a'); });   // red cortada ANTES: beforeunload no tiene a dónde subir
  chk('S7a-1', 'CONTROL', '', 'cerrar la pestaña al instante conserva la edición en el disco local', ra.local0 === 'Puerro-S7a', `al reabrir, A tenía "${ra.local0}"`);
  chk('S7a-2', 'RIESGO', 'GG-049', 'sin red, la edición se guardó en el disco pero al volver la red la nube la pisa', ra.a === 'Puerro' && ra.n === 'Puerro', `final A="${ra.a}" nube="${ra.n}"`);
  // (b2) cierre normal con la red buena a los 300 ms: la protección de beforeunload
  // (Matar la pestaña SIN beforeunload no se puede fijar a un instante exacto: page.close() tarda más de 0,8 s en desmontar el renderizador y la subida sale antes. Lo que ocurre si la subida NO sale es el caso (c).)
  const rb2 = await caso('i5', 'S7b2 cierre normal a los 300 ms (red buena)', async id => { await edita(id, 'Perejil-S7b2'); await w(300); }, false);
  chk('S7b2', 'CONTROL', 'GG-049', 'cierre NORMAL a los 300 ms con red buena: beforeunload sube la edición y no se pierde', rb2.a === 'Perejil-S7b2' && rb2.n === 'Perejil-S7b2', `final A="${rb2.a}" B="${rb2.b}" nube="${rb2.n}"`);
  // (c) la subida SALIÓ (a los 0,8 s) pero está en vuelo (el proxy la retiene 4 s, como una red lenta de móvil); se corta la red y se cierra la pestaña
  const rc = await caso('i9', 'S7c subida en vuelo (red lenta) + corte + cierre', async id => { A.proxy.estado.lat = 4000; await edita(id, 'Nabo-S7c'); await w(1400); A.proxy.cortar(); await w(200); });
  chk('S7c', 'RIESGO', 'GG-049', 'escritura ya enviada pero sin confirmar, red cortada y pestaña cerrada: la edición se pierde (el aparato la daba por subida, y al reabrir manda la nube)', rc.a === 'Nabo' && rc.n === 'Nabo', `local al reabrir="${rc.local0}", final A="${rc.a}" nube="${rc.n}"`);
  // (d) control: esperar 3 s (subida confirmada) y cerrar: NO debe perderse
  await esperar(() => conectado(A), 15000);
  await edita('i1', 'Tomate-S7d'); await esperar(async () => (await nombreNube(tid, 'i1')) === 'Tomate-S7d', 10000, 300);
  await reabrir(A); await esperar(() => conectado(A), 30000, 500); await w(4000);
  const a4 = await nombreLocal(A, 'i1'), b4 = await nombreLocal(B, 'i1'), n4 = await nombreNube(tid, 'i1');
  chk('S7d', 'CONTROL', '', 'con la subida ya confirmada, cerrar y reabrir NO pierde la edición', a4 === 'Tomate-S7d' && b4 === 'Tomate-S7d' && n4 === 'Tomate-S7d', `A="${a4}" B="${b4}" nube="${n4}"`);
}

/* ═══════════════════════════════════════════════════════════════
   S8 cierre de mes en dos aparatos sin conexión (GG-024: cierres + hora de cierre)
   ═══════════════════════════════════════════════════════════════ */
async function S8(){
  escActual = 'S8';
  console.log('\n══ S8 · cada aparato cierra un mes distinto sin conexión ══');
  const {A, B} = await pareja('SYNCE008');
  const tid = A.tid;
  await Promise.all([cortar(A), cortar(B)]);
  const cerrar = (d, mes, iso) => d.page.evaluate((mes, iso) => { DB.ge.cierres = DB.ge.cierres || []; DB.ge.cierresTs = DB.ge.cierresTs || {}; if(!DB.ge.cierres.includes(mes)) DB.ge.cierres.push(mes); DB.ge.cierresTs[mes] = iso; return saveDB(); }, mes, iso);
  await cerrar(A, '2026-08', '2026-09-02T10:00:00.000Z'); await cerrar(B, '2026-09', '2026-10-02T10:00:00.000Z');
  await w(1500);
  abrirRed(A); await esperar(() => conectado(A), 25000, 400); await w(2500);
  abrirRed(B); await esperar(() => conectado(B), 25000, 400); await w(5000);
  const leer = d => d.page.evaluate(() => ({c: (DB.ge.cierres || []).slice().sort(), ts: Object.assign({}, DB.ge.cierresTs || {})}));
  const a = await leer(A), b = await leer(B), n = await nube(tid, 'db/ge');
  const nc = Object.values((n && n.cierres) || {}).sort(), nts = (n && n.cierresTs) || {};
  info(`A=${canon(a)} B=${canon(b)} nube=${canon({c: nc, ts: nts})}`);
  chk('S8a', 'CONTROL', 'GG-024', 'los dos meses cerrados (uno en cada aparato) acaban en AMBOS aparatos y en la nube', canon(a.c) === canon(['2026-08', '2026-09']) && canon(b.c) === canon(a.c) && canon(nc) === canon(a.c), `A=${canon(a.c)} B=${canon(b.c)} nube=${canon(nc)}`);
  chk('S8b', 'CONTROL', 'GG-024', 'y la hora de cierre de cada mes viaja con él (no se pierde ninguna)', !!a.ts['2026-08'] && !!a.ts['2026-09'] && canon(a.ts) === canon(b.ts) && !!nts['2026-08'] && !!nts['2026-09'], `A=${canon(a.ts)} B=${canon(b.ts)} nube=${canon(nts)}`);
}

/* ═══════════════════════════════════════════════════════════════
   S9 el mismo vale regalo canjeado en dos aparatos sin conexión (GG-034)
   ═══════════════════════════════════════════════════════════════ */
async function S9(){
  escActual = 'S9';
  console.log('\n══ S9 · dos aparatos canjean el MISMO vale regalo a la vez ══');
  const {A, B} = await pareja('SYNCE009');
  const tid = A.tid;
  // el vale existe ya en los dos (lo emitió uno y bajó al otro)
  const vale = {id: 4242, code: 'VALE-S9', importe: 100, anulado: false, createdAt: new Date().toISOString(), canjes: []};
  await A.page.evaluate(v => { DB.giftVouchers = (DB.giftVouchers || []).concat([v]); return saveDB(); }, vale);
  const llego = await esperar(() => B.page.evaluate(() => (DB.giftVouchers || []).some(x => x.id === 4242)), 25000, 500);
  info('el vale llegó a B: ' + llego + ' · nube: ' + canon(await nube(tid, 'db/giftVouchers')));
  await Promise.all([cortar(A), cortar(B)]);
  const canjear = (d, importe, venta) => d.page.evaluate((importe, venta) => { const v = DB.giftVouchers.find(x => x.id === 4242); v.canjes = (v.canjes || []).concat([{fecha: todayStr(), importe, venta, nota: ''}]); return saveDB(); }, importe, venta);
  await canjear(A, 30, 'ventaA'); await canjear(B, 20, 'ventaB');
  await w(1500);
  abrirRed(A); await esperar(() => conectado(A), 25000, 400); await w(2500);
  abrirRed(B); await esperar(() => conectado(B), 25000, 400); await w(5000);
  const leer = d => d.page.evaluate(() => { const v = (DB.giftVouchers || []).find(x => x.id === 4242); return {n: v && v.canjes ? v.canjes.length : 0, saldo: v ? valeSaldo(v) : null}; });
  const a = await leer(A), b = await leer(B), nv = (await nube(tid, 'db/giftVouchers'));
  const vn = lista(nv).find(x => x.id === 4242) || {}; const nn = lista(vn.canjes).length;
  info(`A=${canon(a)} B=${canon(b)} nube canjes=${nn}`);
  chk('S9a', 'CONTROL', 'GG-034', 'los dos canjes (30 € y 20 €) se conservan en AMBOS aparatos y en la nube: saldo 50 €', a.n === 2 && b.n === 2 && nn === 2 && a.saldo === 50 && b.saldo === 50, `A=${canon(a)} B=${canon(b)} nube=${nn} canjes`);
}

/* ═══════════════════════════════════════════════════════════════
   T3 · TANDA 3 DE REPARACIÓN (sincronización): tres escenarios con dos aparatos REALES. Son CONTROLES que deben salir ✅ y, a diferencia del resto del
   banco, si fallan el proceso sale con código 1 (la reparación ya está hecha: un ❌ aquí es una regresión). `SE_SOLO=T3` los corre solos.
   ═══════════════════════════════════════════════════════════════ */
const t3Fallos = [];
const chkT3 = (id, esperaba, cond, paso) => { chk(id, 'CONTROL', 'T3', esperaba, cond, paso); if(!cond) t3Fallos.push(id); };

/* N1: lo BORRADO en un aparato que arrancó SIN nube no resucita al volver la red (las lápidas se anotaban solo al subir, y sin foto de lo sincronizado no se subía nada). */
async function T3N1(){
  escActual = 'T3-N1';
  console.log('\n══ T3-N1 · A arranca SIN nube, borra un ingrediente y una reserva, vuelve la red ══');
  const {A, B} = await pareja('SYNCT301');
  const tid = A.tid;
  await A.page.evaluate(() => { DB.reservations.push(__mk.reserva('rBorrar')); saveDB(); });
  await esperar(async () => (await foto(B)).res.includes('rBorrar'), 15000);
  await w(1500);
  await reabrir(A);   // la pestaña nueva arranca con la red cortada: ni foto de lo sincronizado ni nube
  const sinNube = await A.page.evaluate(() => ({snap: !!lastSyncedSnapshot, ing: !!(DB.ingredients || []).find(x => x.id === 'i7'), res: (DB.reservations || []).some(r => r.id === 'rBorrar')}));
  await A.page.evaluate(() => { DB.ingredients = DB.ingredients.filter(x => x.id !== 'i7'); DB.reservations = DB.reservations.filter(r => r.id !== 'rBorrar'); saveDB(); });
  await w(1500);
  abrirRed(A); await esperar(() => conectado(A), 30000, 500);
  await esperar(() => mismoEstado(A, B), 25000, 600); await w(4000);
  const fa = await foto(A), fb = await foto(B), nI = lista(await nube(tid, 'db/ingredients')).map(i => i.id), nR = lista(await nube(tid, 'db/reservations')).map(r => String(r.id));
  info(`A arrancó sin foto de lo sincronizado=${!sinNube.snap} (tenía i7=${sinNube.ing}, rBorrar=${sinNube.res}); final A ing i7=${!!fa.ings.i7} res=${fa.res.includes('rBorrar')} · B i7=${!!fb.ings.i7} res=${fb.res.includes('rBorrar')} · nube i7=${nI.includes('i7')} res=${nR.includes('rBorrar')}`);
  chkT3('T3-N1a', 'el ingrediente borrado sin nube NO resucita ni en A, ni en B, ni en la nube', !fa.ings.i7 && !fb.ings.i7 && !nI.includes('i7'), `A=${!!fa.ings.i7} B=${!!fb.ings.i7} nube=${nI.includes('i7')}`);
  chkT3('T3-N1b', 'la reserva borrada sin nube tampoco', !fa.res.includes('rBorrar') && !fb.res.includes('rBorrar') && !nR.includes('rBorrar'), `A=${fa.res.includes('rBorrar')} B=${fb.res.includes('rBorrar')} nube=${nR.includes('rBorrar')}`);
  chkT3('T3-N1c', 'A y B terminan idénticos', await mismoEstado(A, B), 'ver arriba');
}

/* N2: con las ventas una a una, una venta MODIFICADA sin subir (cierreId de un cierre de caja hecho sin red) sobrevive a reabrir la app y llega a la nube y al otro aparato. */
async function T3N2(){
  escActual = 'T3-N2';
  console.log('\n══ T3-N2 · ventas una a una: cierre de caja SIN red, la pestaña se reabre, vuelve la red ══');
  const {A, B} = await pareja('SYNCT302', {vn: true});
  const tid = A.tid;
  await A.page.evaluate(() => { DB.sales.push(__mk.venta('V1')); DB.sales.push(__mk.venta('V2')); saveDB(); });
  await esperar(async () => { const f = await foto(B); return f.sales.includes('V1') && f.sales.includes('V2'); }, 20000);
  await w(5000);   // la huella de lo que la nube tiene se guarda en disco a los 3 s
  await cortar(A);
  await A.page.evaluate(() => { DB.sales.forEach(s => { s.cierreId = 555; }); saveDB(); });   // lo que hace performCashClosure
  await w(1500);
  await reabrir(A);
  const trasReabrir = await A.page.evaluate(() => (DB.sales || []).map(s => [s.id, s.cierreId]));
  abrirRed(A); await esperar(() => conectado(A), 30000, 500);
  const llego = await esperar(async () => { const v = await nube(tid, 'ventas/V1'); return v && v.cierreId === 555; }, 25000, 600); await w(3000);
  const leer = d => d.page.evaluate(() => (DB.sales || []).map(s => [String(s.id), s.cierreId]).sort());
  const la = await leer(A), lb = await leer(B), nv = await nube(tid, 'ventas');
  info(`A tras reabrir sin red=${canon(trasReabrir)}; final A=${canon(la)} B=${canon(lb)} nube=${canon(Object.values(nv || {}).map(s => [s.id, s.cierreId]))}`);
  chkT3('T3-N2a', 'A conserva el cierreId de las dos ventas tras volver la red', canon(la) === canon([['V1', 555], ['V2', 555]]), canon(la));
  chkT3('T3-N2b', 'el cierreId llega a la nube (ventas/V1 y V2)', llego && nv && nv.V2 && nv.V2.cierreId === 555, canon(Object.values(nv || {}).map(s => [s.id, s.cierreId])));
  chkT3('T3-N2c', 'y al otro aparato B (no habrá un segundo cierre con esas ventas)', canon(lb) === canon([['V1', 555], ['V2', 555]]), canon(lb));
}

/* N5: una línea de comanda ANULADA en un aparato no reaparece cuando el otro (que tenía la copia vieja y cambió otra cosa) sube el bloque entero. */
async function T3N5(){
  escActual = 'T3-N5';
  console.log('\n══ T3-N5 · sala anula una línea; cocina, que aún la tenía, sube su copia con otro cambio ══');
  const {A, B} = await pareja('SYNCT305');
  const tid = A.tid;
  await A.page.evaluate(() => { DB.tpvOrders.push({id: 7001, tableId: 4, tipo: 'mesa', status: 'abierta', tandas: [], createdAt: new Date().toISOString(), items: [
    {lineId: 111, name: 'Croquetas', qty: 1, price: 8, estado: 'cocina', marchada: 1}, {lineId: 222, name: 'Chuletón', qty: 2, price: 30, estado: 'cocina', marchada: 2}]}); saveDB(); });
  await esperar(async () => (await foto(B)).orders.includes('7001'), 15000);
  await cortar(B);                                   // cocina (B) se queda con la comanda de dos líneas…
  await A.page.evaluate(() => { const o = DB.tpvOrders.find(x => x.id === 7001); o.items = o.items.filter(l => l.lineId !== 222); saveDB(); });   // …y sala anula el chuletón
  await esperar(async () => { const o = lista(await nube(tid, 'db/tpvOrders')).find(x => x.id === 7001); return o && lista(o.items).length === 1; }, 15000);
  await B.page.evaluate(() => { const o = DB.tpvOrders.find(x => x.id === 7001); o.items.find(l => l.lineId === 111).estado = 'listo'; saveDB(); });   // cocina marca otro plato
  await w(1500);
  abrirRed(B); await esperar(() => conectado(B), 30000, 500);
  await w(8000);
  const lineas = d => d.page.evaluate(() => { const o = (DB.tpvOrders || []).find(x => x.id === 7001); return o ? o.items.map(l => [l.lineId, l.estado]) : null; });
  const la = await lineas(A), lb = await lineas(B), on = lista(await nube(tid, 'db/tpvOrders')).find(x => x.id === 7001);
  const ln = on ? lista(on.items).map(l => [l.lineId, l.estado]) : null;
  info(`A=${canon(la)} B=${canon(lb)} nube=${canon(ln)}`);
  chkT3('T3-N5a', 'la línea anulada (222) NO reaparece en A, B ni en la nube', [la, lb, ln].every(x => x && x.length === 1 && x[0][0] === 111), `A=${canon(la)} B=${canon(lb)} nube=${canon(ln)}`);
  chkT3('T3-N5b', 'y lo que sí cambió cocina (la línea 111 en «listo») llega a todos', [la, lb, ln].every(x => x && x[0][1] === 'listo'), `A=${canon(la)} B=${canon(lb)} nube=${canon(ln)}`);
}

/* ═══════════════════════════════════════════════════════════════
   T6 · CAMBIOS DESCARTADOS (GG-080 / GG-081): la fusión sigue igual (gana la nube / gana el borrado), pero el aparato que PIERDE lo anota y lo avisa.
   Controles que deben salir ✅ (si fallan, el proceso sale con 1). `SE_SOLO=T6` los corre solos.
   ═══════════════════════════════════════════════════════════════ */
const t6Estado = d => d.page.evaluate(() => ({reg: descartesLeer().items.map(e => [e.bloque, e.ref, e.motivo, e.campos.map(c => c.c)]), avisos: avisoDescartes().map(a => a.id), pendiente: canonicalStringify(DB.ingredients) !== lastSyncedSnapshot.ingredients}));
async function T6S3(){
  escActual = 'T6-S3';
  console.log('\n══ T6-S3 · B tiene una edición SIN subir (la ventana de 0,8 s) cuando llega la de A sobre el MISMO ingrediente ══');
  // Con la red cortada no se puede montar: el SDK de Firebase deja en cola la escritura entera de cada aparato y gana la última en llegar al servidor, sin que
  // ninguna fusión de la app llegue a verlo. El conflicto que la app SÍ ve es este: edición local aún sin subir + cambio ajeno que llega.
  const {A, B} = await pareja('SYNCT601');
  const tid = A.tid;
  await B.page.evaluate(() => { DB.ingredients.find(x => x.id === 'i3').unit = 'ud'; });   // sin saveDB: aún no ha subido nada
  await editarIng(A, 'i3', {price: 7.5});
  await esperar(async () => (await B.page.evaluate(() => DB.ingredients.find(x => x.id === 'i3').price)) === 7.5, 20000, 300);
  await esperar(() => mismoEstado(A, B), 20000, 600); await w(4000);
  const ea = await t6Estado(A), eb = await t6Estado(B);
  const n = lista(await nube(tid, 'db/ingredients')).find(i => i.id === 'i3');
  const fa = (await foto(A)).ings.i3, fb = (await foto(B)).ings.i3;
  info(`A=${canon(ea)} B=${canon(eb)} · A=${canon(fa)} B=${canon(fb)} nube=${canon([n.price, n.unit])}`);
  chkT6('T6-S3a', 'la fusión no cambió: gana el registro de la nube (precio de A) y los dos aparatos y la nube quedan IGUALES', canon(fa) === canon(fb) && fb[1] === 7.5 && n.price === 7.5, `A=${canon(fa)} B=${canon(fb)} nube=${canon([n.price, n.unit])}`);
  chkT6('T6-S3b', 'B (que perdió su cambio de unidad) lo tiene anotado y en la campana', eb.reg.some(e => e[0] === 'ingredients' && e[1] === 'i3' && e[2] === 'edicion' && e[3].includes('unit')) && eb.avisos.includes('descartes:ingredients'), canon(eb));
  chkT6('T6-S3c', 'sin bucle: ni A ni B se quedan con algo pendiente de subir pasados unos segundos', !ea.pendiente && !eb.pendiente, `A pendiente=${ea.pendiente} B pendiente=${eb.pendiente}`);
  chkT6('T6-S3d', 'A, que no perdió nada, no recibe ningún aviso', ea.reg.length === 0 && ea.avisos.length === 0, canon(ea));
}
async function T6S4(){
  escActual = 'T6-S4';
  console.log('\n══ T6-S4 · A borra un ingrediente que B (sin red) está editando; B recupera la red y avisa de que ganó el borrado ══');
  const {A, B} = await pareja('SYNCT602');
  await cortar(B);
  await A.page.evaluate(() => { DB.ingredients = DB.ingredients.filter(x => x.id !== 'i5'); saveDB(); });
  await w(2500);
  await editarIng(B, 'i5', {price: 9.99});
  await w(1500);
  abrirRed(B); await esperar(() => conectado(B), 25000, 400);
  await esperar(() => mismoEstado(A, B), 20000, 600); await w(4000);
  const ea = await t6Estado(A), eb = await t6Estado(B);
  const fa = await foto(A), fb = await foto(B);
  info(`A=${canon(ea)} B=${canon(eb)} · i5 en A=${!!fa.ings.i5} en B=${!!fb.ings.i5}`);
  chkT6('T6-S4a', 'el borrado sigue ganando (i5 no está ni en A ni en B)', !fa.ings.i5 && !fb.ings.i5, `A=${!!fa.ings.i5} B=${!!fb.ings.i5}`);
  chkT6('T6-S4b', 'B anota que su edición (precio) se descartó por un borrado y lo muestra en la campana', eb.reg.some(e => e[0] === 'ingredients' && e[1] === 'i5' && e[2] === 'borrado-otro') && eb.avisos.includes('descartes:ingredients'), canon(eb));
  chkT6('T6-S4c', 'A, que borró, no recibe aviso de lo suyo', ea.reg.length === 0, canon(ea));
}
const t6Fallos = [];
const chkT6 = (id, esperaba, cond, paso) => { chk(id, 'CONTROL', 'T6', esperaba, cond, paso); if(!cond) t6Fallos.push(id); };

/* ─── ejecución ─── */
const SOLO = (process.env.SE_SOLO || '').split(',').filter(Boolean);
const corre = async (nombre, fn) => {
  if(SOLO.length && !SOLO.some(s => nombre.startsWith(s))) return;
  try{ await fn(); }
  catch(e){ fallosBanco.push(nombre + ': ' + (e && e.message)); console.log(`💥 ${nombre}: el banco no pudo montar el escenario → ${e && e.message}`); }
  // cada escenario cierra sus aparatos para que no haya páginas vivas escribiendo en la nube de otro
  for(const d of dispositivos.splice(0)){ try{ d.proxy.cerrar(); await d.browser.close(); }catch(e){} }
};
const fallosBanco = [];
await corre('S1', S1);
await corre('S2-legacy', () => S2(false, false, 'SYNCE021'));
await corre('S2-legacy-recarga', () => S2(false, true, 'SYNCE022'));
await corre('S2-vn', () => S2(true, false, 'SYNCE023'));
await corre('S3', S3);
await corre('S4', S4);
await corre('S5', S5);
await corre('S6', S6);
await corre('S7', S7);
await corre('S8', S8);
await corre('S9', S9);
await corre('T3-N1', T3N1);
await corre('T3-N2', T3N2);
await corre('T3-N5', T3N5);
await corre('T6-S3', T6S3);
await corre('T6-S4', T6S4);
console.log('\n' + '═'.repeat(100));
console.log('RESUMEN (✅ = lo observado coincide con lo esperado; RIESGO ✅ = incidencia CONFIRMADA, RIESGO ❌ = DESCARTADA; CONTROL ❌ = la protección falla)');
for(const r of res) console.log(`${r.ok ? '✅' : '❌'} ${r.id.padEnd(14)} ${r.tipo.padEnd(8)} ${(r.ref || '').padEnd(7)} ${r.veredicto}`);
const confirmadas = res.filter(r => r.tipo === 'RIESGO' && r.ok).length, descartadas = res.filter(r => r.tipo === 'RIESGO' && !r.ok).length;
const controlesOk = res.filter(r => r.tipo === 'CONTROL' && r.ok).length, controlesMal = res.filter(r => r.tipo === 'CONTROL' && !r.ok).length;
console.log(`\nRiesgos confirmados: ${confirmadas} · descartados: ${descartadas} · controles que funcionan: ${controlesOk} · controles que FALLAN: ${controlesMal}`);
if(fallosBanco.length){ console.log('\nEscenarios que el banco no pudo montar:'); fallosBanco.forEach(f => console.log('  - ' + f)); }
if(t3Fallos.length){ console.log('\n❌ Controles de la tanda 3 que FALLAN: ' + t3Fallos.join(', ')); }
if(t6Fallos.length){ console.log('\n❌ Controles de la T6 (cambios descartados) que FALLAN: ' + t6Fallos.join(', ')); }
process.exit(fallosBanco.length || t3Fallos.length || t6Fallos.length ? 1 : 0);
