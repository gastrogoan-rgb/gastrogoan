// BORRAR Y APUNTAR CON DOS APARATOS (25/12, auditoría) en lo que cuelga de Limpieza, I+D y Gestión Económica.
//
// Uso:  bash test/emulador/run-borrar-en-dos.sh      (emulador propio, los puertos de run-sync-escenarios.sh)
import puppeteer from 'puppeteer-core';
import net from 'node:net';
const PDB = +(process.env.SE_DB || 9400), PWEB = process.env.SE_WEB || 8971, SDKD = process.env.SE_SDK || '__sdk_se';
const SOLO = (process.env.SC_SOLO || '').split(',').filter(Boolean), SEG = +(process.env.SC_SEG || 26);
const w = ms => new Promise(r => setTimeout(r, ms));
let pasaron = 0, total = 0;
const ok = (nombre, cond, det) => { total++; if(cond) pasaron++; console.log(`${cond ? '✅' : '❌'} ${nombre}${det ? ' → ' + det : ''}`); };
let puerto = +(process.env.SC_PUERTO || 9510);   // primer cable: para correr casos sueltos a la vez

function cable(ms){
  const p = puerto++; let cortado = false, sordo = false, mudo = false; const vivos = new Set();
  const srv = net.createServer(c => {
    if(cortado){ c.destroy(); return; }
    const s = net.connect(PDB, '127.0.0.1'); vivos.add(c); vivos.add(s);
    const tubo = (a, b) => { let cola = Promise.resolve();
      a.on('data', d => { if(a === s ? sordo : mudo) return; const t = Date.now() + ms; cola = cola.then(() => new Promise(r => setTimeout(() => { if(!b.destroyed) b.write(d); r(); }, Math.max(0, t - Date.now())))); });
      a.on('close', () => { vivos.delete(a); setTimeout(() => b.destroy(), ms + 20); }); a.on('error', () => b.destroy()); };
    tubo(c, s); tubo(s, c);
  });
  srv.listen(p, '127.0.0.1');
  return {p, cortar(){ cortado = true; vivos.forEach(x => x.destroy()); vivos.clear(); }, unir(){ cortado = sordo = mudo = false; },
    sordo(){ sordo = true; }, mudo(){ mudo = true; }, cerrar(){ this.cortar(); srv.close(); }};
}
async function tableta(ms = 60){
  const hilo = cable(ms);
  const b = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: true, protocolTimeout: 120000,
    args: ['--no-sandbox', '--no-proxy-server', `--host-resolver-rules=MAP 127.0.0.1:${PDB} 127.0.0.1:${hilo.p}`]});
  const abrir = async () => {
    const page = await b.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(String(e.message || e).slice(0, 200)));
    await page.setRequestInterception(true);
    page.on('request', r => { const u = r.url(), m = u.match(/gstatic\.com\/firebasejs\/[\d.]+\/(firebase-[a-z-]+\.js)/);
      if(m) return r.continue({url: `http://localhost:${PWEB}/${SDKD}/` + m[1]});
      if(/^(http:\/\/(127\.0\.0\.1|localhost)|data:|blob:|ws:)/.test(u)) return r.continue(); r.abort(); });
    return page;
  };
  const page = await abrir();
  const conectada = v => page.evaluate(() => typeof socketConnected !== 'undefined' && socketConnected).then(x => x === v).catch(() => false);
  const hasta = async (f, n) => { for(let i = 0; i < n; i++){ if(await f()) return true; await w(200); } return false; };
  page.cortar = async () => { hilo.cortar(); await hasta(() => conectada(false), 40); };
  page.unir = async () => { hilo.unir(); await hasta(() => conectada(true), 150); };
  page.hilo = hilo; page.pestana = async () => { const q = await abrir(); await conectar(q); return q; }; page.fin = async () => { await b.close(); hilo.cerrar(); };
  return page;
}
async function arrancar(p, code, sembrar){
  await p.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'});
  await p.evaluate(async ({code, url, sembrar}) => {
    await dbReadyPromise;
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: 'jefe', authKey: 'k', pinHash: 'h'}));
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_backup_reminder_day', todayStr());
    if(sembrar){
      const fila = n => Array.from({length: n}, (_, i) => i + 1);
      DB.tables = fila(8).map(i => ({id: i, name: 'Mesa ' + i, zona: 'Salón', plazas: 4}));
      DB.ingredients = fila(6).map(i => ({id: i, name: 'Ing ' + i, unit: 'kg', price: 1}));
      DB.stock = {}; fila(6).forEach(i => { DB.stock[i] = {qty: 1000, min: 1}; });          // ids correlativos: Firebase los devuelve como LISTA
      DB.cartas = [{id: 'c1', name: 'Carta', secciones: [{id: 's1', platos: [{id: 'p1', nombre: 'Arroz', precio: 12, stock: 1000, disponible: true, extras: []}, {id: 'p2', nombre: 'Sopa', precio: 8, extras: []}]}]},
        {id: 'c2', name: 'Vinos', secciones: [{id: 's2', platos: [{id: 'p3', nombre: 'Tinto', precio: 20, stock: 1000}]}]}];
      DB.elaboraciones = [{id: 'e1', name: 'Caldo', qty: 1000, notas: []}, {id: 'e2', name: 'Fondo', qty: 1000}];
      DB.clients = fila(5).map(i => ({id: i, name: 'Cliente ' + i, notes: '', points: 0, etiquetas: []}));
      DB.employees = fila(4).map(i => ({id: i, name: 'Persona ' + i, area: 'sala', active: true}));
      DB.providers = fila(3).map(i => ({id: i, name: 'Prov ' + i}));
      DB.reservations = fila(3).map(i => ({id: i, clientName: 'R' + i, date: todayStr(), time: '21:00', people: 2, status: 'confirmada'}));
      DB.tpvOrders = fila(3).map(i => ({id: i, tableId: i, tipo: 'mesa', status: 'abierta', pax: 2, createdAt: new Date().toISOString(), tandas: [], items: [{lineId: 'L' + i, name: 'x', qty: 1, price: 5, ivaPct: 10}]}));
    }
    Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true, backupAvisoDia: todayStr()});
    DB.business.ownFirebase = {apiKey: 'fake', databaseURL: url}; await saveDB(); await new Promise(r => setTimeout(r, 300));
  }, {code, url: `http://127.0.0.1:${PDB}/?ns=demo-gastrogoan`, sembrar});
  await conectar(p, true);
}
async function conectar(p, recargando){
  for(let i = 0; i < 4; i++){
    if(recargando) await p.reload({waitUntil: 'domcontentloaded'}); else { recargando = true; await p.goto(`http://localhost:${PWEB}/index.html`, {waitUntil: 'domcontentloaded'}); }
    for(let j = 0; j < 40; j++){ if(await p.evaluate(() => typeof cloudRef !== 'undefined' && !!cloudRef && !!lastSyncedSnapshot && socketConnected).catch(() => false)){ await w(1500); return; } await w(250); }
  }
  console.log('⚠️  un aparato no llegó a conectar');
}
const CODE = 'BORRADOS' + Date.now().toString(36).toUpperCase().slice(-5);
const [A, B] = await Promise.all([tableta(60), tableta(90)]);
await arrancar(A, CODE, true); await arrancar(B, CODE, false);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function enLosDos(nombre, foto, esperado, seg = 20){   // espera a que cuadre en los dos y sigue cuadrando 3 s después (lo que se deshacía, se deshacía a los pocos segundos)
  const t0 = Date.now(), leer = async () => [await A.evaluate(foto).catch(() => null), await B.evaluate(foto).catch(() => null)];
  let r; do{ await w(400); r = await leer(); }while(!(igual(r[0], esperado) && igual(r[1], esperado)) && Date.now() - t0 < seg * 1000);
  await w(3000); r = await leer();
  ok(nombre, igual(r[0], esperado) && igual(r[1], esperado), igual(r[0], esperado) && igual(r[1], esperado) ? '' : 'A ' + JSON.stringify(r[0]) + ' · B ' + JSON.stringify(r[1]) + ' · esperado ' + JSON.stringify(esperado));
}

// Lo que cuelga de Limpieza, I+D y Gestión Económica: listas con id (se borran de verdad) y mapas (casillas marcadas, impuestos presentados…).
await A.evaluate(() => {
  const dos = p => [{id: p + '1', name: p + '1', nombre: p + '1'}, {id: p + '2', name: p + '2', nombre: p + '2'}];
  DB.limpieza.tareas = dos('t'); DB.limpieza.mantenimiento = dos('m'); DB.limpieza.plagas = dos('g'); DB.idr = DB.idr || {}; DB.idr.creaciones = dos('c'); DB.idr.carpetas = dos('f'); DB.mermas = dos('w');
  DB.ge.otrosIngresos = dos('o'); DB.ge.vales = dos('v'); DB.limpieza.checks = {}; DB.limpieza.checksMes = {'2026-12': {t1: true}}; saveDB(); });
const FOTO = () => ({t: DB.limpieza.tareas, m: DB.limpieza.mantenimiento, g: DB.limpieza.plagas, c: DB.idr.creaciones, f: DB.idr.carpetas, w: DB.mermas, o: DB.ge.otrosIngresos, v: DB.ge.vales});
const IDS = `(() => { const f = (${FOTO})(); return Object.keys(f).map(k => (f[k] || []).map(x => x.id).sort().join('')).join(' '); })()`;
await enLosDos('Preparación: los dos aparatos tienen lo mismo', IDS, 't1t2 m1m2 g1g2 c1c2 f1f2 w1w2 o1o2 v1v2');

await A.evaluate(() => { const q = l => l.filter(x => !/1$/.test(x.id)); DB.limpieza.tareas = q(DB.limpieza.tareas); DB.limpieza.mantenimiento = q(DB.limpieza.mantenimiento); DB.limpieza.plagas = q(DB.limpieza.plagas); DB.idr.creaciones = q(DB.idr.creaciones); DB.idr.carpetas = q(DB.idr.carpetas); DB.mermas = q(DB.mermas); DB.ge.otrosIngresos = q(DB.ge.otrosIngresos); DB.ge.vales = q(DB.ge.vales); saveDB(); });
await enLosDos('1. Lo que se borra en una tablet desaparece en la otra y no vuelve (limpieza, mantenimiento, plagas, I+D, mermas, otros ingresos, vales)', IDS, 't2 m2 g2 c2 f2 w2 o2 v2');

await B.cortar();
await B.evaluate(() => { DB.limpieza.tareas.push({id: 't3', name: 't3'}); DB.idr.creaciones.push({id: 'c3', nombre: 'c3'}); DB.mermas.push({id: 'w3', name: 'w3'}); DB.ge.otrosIngresos.push({id: 'o3', nombre: 'o3'}); DB.ge.vales.push({id: 'v3'});
  DB.limpieza.checks['2026-12-20'] = {b: true}; DB.limpieza.checksMes['2026-12'].t2 = true; DB.ge.obligaciones = Object.assign({}, DB.ge.obligaciones, {'303-T4': 'presentado'}); DB.ge.objetivos = Object.assign({}, DB.ge.objetivos, {'2026-12': {ventas: 1}}); saveDB(); });
await A.evaluate(() => { DB.limpieza.tareas = DB.limpieza.tareas.filter(x => x.id !== 't2'); DB.idr.carpetas = []; DB.mermas.push({id: 'w4', name: 'w4'}); DB.ge.otrosIngresos.push({id: 'o4', nombre: 'o4'}); DB.ge.vales = DB.ge.vales.filter(x => x.id !== 'v2');
  DB.limpieza.checks['2026-12-20'] = {a: true}; DB.limpieza.checksMes['2026-12'].t9 = true; DB.ge.obligaciones = Object.assign({}, DB.ge.obligaciones, {'111-T4': 'presentado'}); DB.ge.existencias = Object.assign({}, DB.ge.existencias, {'2026-11': 500}); saveDB(); });
await w(2000); await B.unir();
await enLosDos('2. Sin wifi en una: al volver se junta lo de las dos y lo borrado sigue borrado', IDS, 't3 m2 g2 c2c3  w2w3w4 o2o3o4 v3');
await enLosDos('2b. Y no se pierde ninguna casilla, impuesto presentado, objetivo ni valor de almacén apuntado a la vez', () => ({ch: Object.keys(DB.limpieza.checks['2026-12-20'] || {}).sort().join(''), mes: Object.keys(DB.limpieza.checksMes['2026-12'] || {}).sort().join(''), ob: Object.keys(DB.ge.obligaciones || {}).sort().join(), obj: ((DB.ge.objetivos || {})['2026-12'] || {}).ventas, ex: (DB.ge.existencias || {})['2026-11']}),
  {ch: 'ab', mes: 't1t2t9', ob: '111-T4,303-T4', obj: 1, ex: 500});
await B.reload({waitUntil: 'domcontentloaded'}); await w(5000);
await enLosDos('3. Sigue igual tras recargar', IDS, 't3 m2 g2 c2c3  w2w3w4 o2o3o4 v3');
await A.evaluate(() => { DB.limpieza.checksMes['2026-12'].t1 = false; delete DB.limpieza.checksMes['2026-12'].t9; saveDB(); });
await enLosDos('4. Desmarcar una casilla se queda desmarcada', () => ({t1: !!DB.limpieza.checksMes['2026-12'].t1, t9: !!DB.limpieza.checksMes['2026-12'].t9, t2: !!DB.limpieza.checksMes['2026-12'].t2}), {t1: false, t9: false, t2: true});
await A.evaluate(() => { DB.chatPinned = {general: 'x1', cocina: 'x2'}; DB.workDistribution = {'1': {platos: ['Arroz']}, '2': {platos: ['Sopa']}}; DB.ge.fijos = [{id: 'z1', nombre: 'Alquiler', importe: 900}]; saveDB(); });
await enLosDos('5. Preparación: mensaje fijado, reparto del trabajo y un gasto fijo en los dos', () => [Object.keys(DB.chatPinned || {}).sort().join(), Object.keys(DB.workDistribution || {}).join(), (DB.ge.fijos || []).map(x => x.importe).join()], ['cocina,general', '1,2', '900']);
await B.cortar();
await B.evaluate(() => { delete DB.chatPinned.cocina; delete DB.workDistribution['2']; DB.ge.fijos[0].importe = 950; saveDB(); });
await A.evaluate(() => { DB.chatPinned.general = 'x9'; DB.workDistribution['1'].platos.push('Pan'); DB.ge.otrosIngresos.push({id: 'o9', nombre: 'o9'}); saveDB(); });
await w(2000); await B.unir();
await enLosDos('5b. Sin wifi se quitó un mensaje fijado y un reparto y se cambió un importe: se queda así, y lo de la otra tablet también', () => [DB.chatPinned, Object.keys(DB.workDistribution || {}).join(), DB.workDistribution['1'].platos.length, (DB.ge.fijos || []).map(x => x.importe).join(), DB.ge.otrosIngresos.some(x => x.id === 'o9')], [{general: 'x9'}, '1', 2, '950', true]);
const errs = [...new Set([...A.errs, ...B.errs])]; ok('6. Sin errores de JavaScript', !errs.length, errs.join(' | '));
await A.fin(); await B.fin(); console.log(`${pasaron}/${total}`); process.exit(pasaron === total ? 0 : 1);
