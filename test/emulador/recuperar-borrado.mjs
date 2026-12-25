// RECUPERAR LO BORRADO (25/12, auditoría): la papelera y la copia de seguridad tienen que servir con el negocio en la nube, que son todos.
//
// Uso:  bash test/emulador/run-recuperar-borrado.sh      (emulador propio, los puertos de run-sync-escenarios.sh)
//
// Lo que pasaba antes, con dos tablets:  · recuperar un cliente de la papelera duraba segundos: el otro aparato conservaba su lápida y lo volvía a borrar, y la entrada de la
// papelera ya se había gastado (perdido para siempre).  · «Restaurar copia» no recuperaba NADA: la nube, con los datos rotos, ganaba al reconectar, y sin avisar.
// Ver lapidaVigente (js/core.js) y copiaFundir (js/app.js).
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
const CODE = 'RECUPERA' + Date.now().toString(36).toUpperCase().slice(-5);
const [A, B] = await Promise.all([tableta(60), tableta(90)]);
await arrancar(A, CODE, true); await arrancar(B, CODE, false);
const los2 = async f => JSON.stringify(await A.evaluate(f)) + ' / ' + JSON.stringify(await B.evaluate(f));


const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
async function enLosDos(nombre, foto, esperado, seg = 20){   // espera a que cuadre en los dos y sigue cuadrando 3 s después (lo que se deshacía, se deshacía a los pocos segundos)
  const t0 = Date.now(), leer = async () => [await A.evaluate(foto).catch(() => null), await B.evaluate(foto).catch(() => null)];
  let r; do{ await w(400); r = await leer(); }while(!(igual(r[0], esperado) && igual(r[1], esperado)) && Date.now() - t0 < seg * 1000);
  await w(3000); r = await leer();
  ok(nombre, igual(r[0], esperado) && igual(r[1], esperado), igual(r[0], esperado) && igual(r[1], esperado) ? '' : 'A ' + JSON.stringify(r[0]) + ' · B ' + JSON.stringify(r[1]) + ' · esperado ' + JSON.stringify(esperado));
}
const nombres = () => DB.clients.map(c => c.name).sort().join();

// 1. PAPELERA: lo recuperado se queda, en los dos aparatos.
await A.evaluate(() => { const c = DB.clients.find(x => x.id === 1); moveToTrash('client', c); DB.clients = DB.clients.filter(x => x !== c); saveDB(); });
await enLosDos('1. Borrar un cliente se ve en los dos', nombres, 'Cliente 2,Cliente 3,Cliente 4,Cliente 5');
await A.evaluate(() => restoreTrashItem(DB.trash.find(x => x.type === 'client').id));
await enLosDos('1b. Recuperarlo de la papelera vale en los dos y no vuelve a desaparecer', nombres, 'Cliente 1,Cliente 2,Cliente 3,Cliente 4,Cliente 5');
await B.evaluate(() => { DB.clients.find(c => c.id === 5).notes = 'tocado'; saveDB(); }); await w(2000);
await B.reload({waitUntil: 'domcontentloaded'}); await w(5000);
await enLosDos('1c. Tampoco cuando el otro aparato toca clientes y recarga', nombres, 'Cliente 1,Cliente 2,Cliente 3,Cliente 4,Cliente 5');
await B.evaluate(() => { DB.clients = DB.clients.filter(x => x.id !== 1); saveDB(); });
await enLosDos('1d. Y si se vuelve a borrar, se borra de verdad', nombres, 'Cliente 2,Cliente 3,Cliente 4,Cliente 5');
await A.evaluate(() => { DB.clients.push({id: 1, name: 'Cliente 1', notes: '', points: 3}); DB.recipeCategories = [{name: 'Arroces'}]; saveDB(); });
await enLosDos('1e. Una carpeta', () => (DB.recipeCategories || []).map(x => x.name || x).join(), 'Arroces');
await A.evaluate(() => { DB.recipeCategories = []; DB.recipeCategories.push({name: 'Otra'}); saveDB(); }); await w(3000);
await A.evaluate(() => { DB.recipeCategories.push({name: 'Arroces'}); saveDB(); });
await enLosDos('1f. Volver a crear una carpeta que se borró, también', () => (DB.recipeCategories || []).map(x => x.name || x).sort().join(), 'Arroces,Otra');
await A.evaluate(() => { DB.ge.variables = [{id: 'x1', concepto: 'Gas', importe: 9}, {id: 'x2', concepto: 'Agua', importe: 8}]; saveDB(); }); await w(3000);
await B.cortar(); await B.evaluate(() => { DB.ge.variables.push({id: 'x3', concepto: 'Red', importe: 7}); saveDB(); }); await A.evaluate(() => { DB.ge.variables = DB.ge.variables.filter(g => g.id !== 'x1'); saveDB(); }); await w(1500); await B.unir();
await enLosDos('1g. Un gasto borrado no vuelve cuando conecta una tablet que aún lo tenía', () => DB.ge.variables.map(g => g.concepto).sort().join(), 'Agua,Red');

// 2. COPIA DE SEGURIDAD
const venta = (id, total) => ({id, date: todayStr(), createdAt: new Date().toISOString(), total, items: [], metodoPago: 'efectivo'});
await A.evaluate(`(() => { const venta = ${venta}; DB.business.name = 'Bar A'; DB.business.description = 'buena'; DB.business.pin = '9999'; DB.business.pinSet = true; DB.sales.push(venta('v1', 10));
  DB.ge.variables = [{id: 'g1', concepto: 'Luz', importe: 50}]; DB.business.pedidos = {codigos: [{codigo: 'HOLA', pct: 10, usados: 1, usosMax: 5}]}; DB.giftVouchers = [{id: 'vale1', codigo: 'A', importe: 50, saldo: 50}]; DB.clients.find(c => c.id === 4).points = 2; saveDB(); })()`); await w(4000);
const copia = await A.evaluate(() => JSON.stringify(DB)); await w(1200);
// El desastre, desde B: se borran clientes y proveedores, se rompe un precio y un ajuste. Y mientras, el negocio sigue: una venta, una reserva, un cliente nuevo, un vale gastado, un PIN nuevo.
await B.evaluate(`(() => { const venta = ${venta}; DB.clients = DB.clients.filter(c => c.id > 3); DB.providers = DB.providers.filter(c => c.id > 2); DB.cartas[0].secciones[0].platos[0].precio = 1; DB.business.description = 'rota';
  DB.ge.variables = []; DB.employees = DB.employees.filter(e => e.id !== 2);
  DB.sales.push(venta('v2', 20)); DB.reservations.push({id: 77, clientName: 'Nueva', date: todayStr(), time: '22:00', people: 4, status: 'confirmada'}); DB.reservations.find(r => r.id === 1).status = 'cancelada';
  DB.clients.push({id: 99, name: 'Nuevo', points: 0}); DB.clients.find(c => c.id === 4).points = 7; DB.giftVouchers[0].saldo = 0; DB.business.pin = '4321'; DB.business.pedidos = {codigos: [{codigo: 'HOLA', pct: 10, usados: 4, usosMax: 5}, {codigo: 'PERDON', eur: 5, compensacion: true, usados: 0, usosMax: 1}]}; DB.tpvOrders.find(o => o.id === 3).status = 'pagada'; saveDB(); })()`); await w(5000);
const res = await A.evaluate(c => { openConfirmRestoreBackupModal(JSON.parse(c)); const l = [...document.querySelectorAll('#restore-resumen strong')].map(x => +x.textContent); document.getElementById('restore-confirm-name').value = 'Bar A'; confirmRestoreBackup(); return l; }, copia);
ok('2. Antes de restaurar dice qué vuelve, qué cambia y qué se conserva', res[0] === 7 && res[1] >= 1 && res[2] === 2, res.join());
await w(4000);
await enLosDos('2b. Vuelve lo borrado y lo roto, en los DOS aparatos', () => ({cli: DB.clients.map(c => c.name).sort().join(), prov: DB.providers.map(p => p.name).sort().join(), precio: DB.cartas[0].secciones[0].platos[0].precio, desc: DB.business.description, gasto: (DB.ge.variables || []).map(g => g.concepto).join(), emp: DB.employees.length}),
  {cli: 'Cliente 1,Cliente 2,Cliente 3,Cliente 4,Cliente 5,Nuevo', prov: 'Prov 1,Prov 2,Prov 3', precio: 12, desc: 'buena', gasto: 'Luz', emp: 4}, 40);
await enLosDos('2c. Y no se pierde ni se deshace lo de después: ventas, reservas, puntos, vale gastado, PIN y mesa cobrada', () => ({ventas: DB.sales.map(v => v.id).sort().join(), res: DB.reservations.find(r => r.id === 1).status + '/' + !!DB.reservations.find(r => r.id === 77), pts: DB.clients.find(c => c.id === 4).points, vale: DB.giftVouchers[0].saldo, pin: DB.business.pin, mesa: DB.tpvOrders.find(o => o.id === 3).status, cod: DB.business.pedidos.codigos.map(c => c.codigo + (c.usados || 0)).join()}),
  {ventas: 'v1,v2', res: 'cancelada/true', pts: 7, vale: 0, pin: '4321', mesa: 'pagada', cod: 'HOLA4,PERDON0'});
await A.reload({waitUntil: 'domcontentloaded'}); await B.reload({waitUntil: 'domcontentloaded'}); await w(5000);
await enLosDos('2d. Sigue igual tras recargar los dos', () => DB.clients.length + '/' + DB.providers.length + '/' + DB.cartas[0].secciones[0].platos[0].precio + '/' + DB.sales.length, '6/3/12/2');
const otra = await A.evaluate(c => { const x = JSON.parse(c); x.license = {code: 'OTRO', tenantId: 'otro-local'}; DB.license = DB.license || {code: 'A', tenantId: 'a'}; window._pendingRestoreBackup = null; openConfirmRestoreBackupModal(x); return {pend: !!window._pendingRestoreBackup, caja: !!document.getElementById('restore-confirm-name')}; }, copia);
ok('3. La copia de OTRO negocio no se mezcla con este', !otra.pend && !otra.caja, JSON.stringify(otra));
const errs = [...new Set([...A.errs, ...B.errs])]; ok('4. Sin errores de JavaScript', !errs.length, errs.join(' | '));
await A.fin(); await B.fin(); console.log(`${pasaron}/${total}`); process.exit(pasaron === total ? 0 : 1);
