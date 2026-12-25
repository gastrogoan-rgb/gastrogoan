// SUBIR COMPROBANDO (25/12, auditoría): ningún aparato pisa lo que otro cambió mientras él estaba sin red, ni lo que otro guarda en el mismo instante.
//
// Uso:  bash test/emulador/run-subida-comprobada.sh        (emulador propio, los puertos de run-sync-escenarios.sh)
//       SC_SOLO=1,3 …  solo esos casos (55 = 5b y 5c) ·  SC_SEG=60 …  más segundos de caña ·  SC_SEMILLA=7 …  otra secuencia al azar
//
// Lo que pasaba antes (js/core.js, flushCloudSync): cada bloque se subía ENTERO con update(). La tablet que volvía de un corte mandaba el suyo, viejo,
// ANTES de escuchar a los demás. Con 4 tablets, 26 s de cambios y cortes: de 76 unidades de stock gastadas se descontaban 33, y se deshacían reservas
// confirmadas, notas de clientes y turnos. Los casos 1, 2, 3, 4, 5b, 5c y 6 fallaban con el código anterior.
//
// Cada aparato es un navegador aparte con SU cable (un proxy TCP): se le corta la red de verdad, no con el modo «sin conexión» del navegador.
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
const CODE = 'SUBCOMP' + Date.now().toString(36).toUpperCase().slice(-5);
const [A, B] = await Promise.all([tableta(60), tableta(90)]);
await arrancar(A, CODE, true); await arrancar(B, CODE, false);
const los2 = async f => JSON.stringify(await A.evaluate(f)) + ' / ' + JSON.stringify(await B.evaluate(f));
const caso = n => !SOLO.length || SOLO.includes(String(n));

if(caso(1)){   // B sin red toca unas filas; A, con red, OTRAS de los mismos bloques
  await B.cortar();
  await B.evaluate(() => { DB.clients[0].notes = 'B'; DB.providers[0].name = 'B'; DB.stock[1].qty -= 1; DB.stock[3].qty -= 4; DB.tpvOrders[0].pax = 9; DB.reservations[0].people = 7; DB.employees[0].phone = 'B'; DB.shifts[1] = {x: 'B'}; saveDB(); });
  await w(1200);
  await A.evaluate(() => { DB.clients[1].notes = 'A'; DB.providers[1].name = 'A'; DB.stock[2].qty -= 2; DB.stock[3].qty -= 6; DB.tpvOrders[1].pax = 8; DB.tpvOrders[2].status = 'pagada'; DB.reservations[1].status = 'cancelada'; DB.employees[1].phone = 'A'; DB.shifts[2] = {x: 'A'}; saveDB(); });
  await w(1500); await B.unir();
  const foto = () => [DB.clients[0].notes, DB.clients[1].notes, DB.providers[0].name, DB.providers[1].name, DB.tpvOrders[0].pax, DB.tpvOrders[1].pax, DB.tpvOrders[2].status, DB.reservations[0].people, DB.reservations[1].status, DB.employees[0].phone, DB.employees[1].phone, (DB.shifts[1] || {}).x, (DB.shifts[2] || {}).x].join();
  const bien = 'B,A,B,A,9,8,pagada,7,cancelada,B,A,B,A';
  // Se espera a que cuadre (25 s como mucho) y se dice cuánto tarda: con la máquina cargada, un plazo fijo confundía «aún no» con «se ha perdido».
  const t0 = Date.now(); let r = ''; do{ await w(400); r = await los2(foto); }while(r !== `"${bien}" / "${bien}"` && Date.now() - t0 < 25000);
  const seg = ((Date.now() - t0) / 1000).toFixed(1); await w(1000);
  ok(`1. Volver de un corte no deshace lo que los demás hicieron en OTRAS filas (cuadra en ${seg} s)`, r === `"${bien}" / "${bien}"`, r);
  const st = await los2(() => [DB.stock[1].qty, DB.stock[2].qty, DB.stock[3].qty].join());
  ok('1b. El stock suma lo gastado en los dos, también del MISMO ingrediente', st === '"999,998,990" / "999,998,990"', st);
}
if(caso(2)){   // a la vez, los dos con red
  await Promise.all([A.evaluate(() => { DB.tpvOrders[0].pax = 11; DB.clients[2].notes = 'A'; saveDB(); }), B.evaluate(() => { DB.tpvOrders[1].pax = 12; DB.clients[3].notes = 'B'; saveDB(); })]);
  await w(4000);
  const r = await los2(() => [DB.tpvOrders[0].pax, DB.tpvOrders[1].pax, DB.clients[2].notes, DB.clients[3].notes].join());
  ok('2. Guardar a la vez en filas distintas: quedan los dos cambios', r === '"11,12,A,B" / "11,12,A,B"', r);
}
if(caso(3)){   // la MISMA venta en los dos a la vez: 5 raciones, no 2 ni 3
  const antes = await A.evaluate(() => [DB.stock[5].qty, DB.cartas[0].secciones[0].platos[0].stock, DB.elaboraciones[0].qty]);
  const vende = n => { DB.stock[5].qty -= n; DB.cartas[0].secciones[0].platos[0].stock -= n; DB.elaboraciones[0].qty -= n; saveDB(); };
  await Promise.all([A.evaluate(vende, 2), B.evaluate(vende, 3)]); await w(3500);
  await Promise.all([A.evaluate(vende, 1), B.evaluate(vende, 1)]); await w(3500);   // cantidades IGUALES: la nube queda idéntica a lo que cada uno mandó, y aun así son dos ventas
  const esp = JSON.stringify(antes.map(x => x - 7).join()), r = await los2(() => [DB.stock[5].qty, DB.cartas[0].secciones[0].platos[0].stock, DB.elaboraciones[0].qty].join());
  ok('3. Dos tablets venden lo mismo a la vez: se descuentan las dos ventas (stock, raciones y elaboraciones)', r === esp + ' / ' + esp, r + ' · esperado ' + esp);
}
if(caso(4)){   // un solo aparato: su propio eco no cuenta dos veces, tampoco si en el mismo guardado hay campos vacíos
  await A.evaluate(() => { DB.elaboraciones[1].qty = 10; DB.elaboraciones[1].notas = []; DB.clients[4].points = 3; DB.clients[4].etiquetas = []; DB.cartas[1].secciones[0].platos[0].stock = 20; DB.cartas[1].notas = []; saveDB(); });
  await w(3000);
  const r = await los2(() => [DB.elaboraciones[1].qty, DB.clients[4].points, DB.cartas[1].secciones[0].platos[0].stock].join());
  ok('4. Lo que se escribe a mano se queda como se escribió (antes: 10 → acababa sumado dos veces)', r === '"10,3,20" / "10,3,20"', r);
  await A.evaluate(() => { DB.clients[4].points = 4; DB.stock[6].qty = 500; DB.elaboraciones[1].qty = 9; saveDB(); });
  await w(1100); await A.reload({waitUntil: 'domcontentloaded'}); await w(4500);
  const r2 = await los2(() => [DB.clients[4].points, DB.stock[6].qty, DB.elaboraciones[1].qty].join());
  ok('4b. Vender y recargar enseguida: no se descuenta dos veces', r2 === '"4,500,9" / "4,500,9"', r2);
}
if(caso(5)){   // el corte llega a mitad de la subida: no se sabe si llegó
  const antes = await A.evaluate(() => DB.stock[6].qty); let n = 0;
  for(let i = 0; i < 5; i++){
    await A.evaluate(() => { DB.stock[6].qty -= 1; saveDB(); flushCloudSync(); }); n++;
    await w(40 + i * 35); A.hilo.cortar(); await w(500); await A.unir(); await w(1200);
  }
  await w(3000);
  const r = await los2(() => DB.stock[6].qty);
  ok('5. Cortes a mitad de subida (5): cada venta se descuenta una vez, ni cero ni dos', r === `${antes - n} / ${antes - n}`, r + ' · esperado ' + (antes - n));
}
if(caso(55)){   // el «recibido» se pierde y, antes de volver, OTRA tablet vende encima: lo nuestro ni se pierde ni se descuenta dos veces
  const foto = () => [DB.stock[5].qty, DB.elaboraciones[1].qty];
  const pon = () => { DB.stock[5].qty = 100; DB.elaboraciones[1].qty = 100; saveDB(); };
  const vende = n => { DB.stock[5].qty -= n; DB.elaboraciones[1].qty -= n; saveDB(); };
  for(const [n, corte, que] of [['5b', 'sordo', 'llegó a la nube pero no se enteró'], ['5c', 'mudo', 'no llegó']]){
    await A.evaluate(pon); await w(2500); await B.evaluate(vende, 1); await w(1500);
    A.hilo[corte](); await A.evaluate(vende, 1); await w(1200); await A.cortar(); await B.evaluate(vende, 1); await w(1500); await A.unir(); await w(4500);
    const r = [JSON.stringify(await A.evaluate(foto)), JSON.stringify(await B.evaluate(foto))];
    ok(`${n}. La venta de la tablet que se cortó (${que}), con otra encima antes de que vuelva: se descuenta una vez`, r.every(x => x === '[97,97]'), r.join(' / ') + ' · esperado [97,97]');
  }
}
const errs2 = [...A.errs, ...B.errs]; await A.fin(); await B.fin();

if(caso(6)){   // CAÑA: 4 tablets, cambios al azar y cortes; se lleva la cuenta aparte y tiene que cuadrar todo
  let sem = +(process.env.SC_SEMILLA || 1); const azar = () => { sem = (sem * 1103515245 + 12345) % 2147483648; return sem / 2147483648; };
  const N = 4, T = await Promise.all(Array.from({length: N}, (_, i) => tableta(40 + i * 30))), C2 = CODE + 'X';
  await arrancar(T[0], C2, true); await Promise.all(T.slice(1).map(t => arrancar(t, C2, false)));
  const libro = {st: [0, 0, 0, 0, 0, 0], el: 0, ped: new Map([[1, 1], [2, 1], [3, 1]]), res: new Map(), notas: new Map(), turnos: new Map()}; let n = 0;
  const op = async (t, i) => {
    const que = Math.floor(azar() * 8), k = ++n;
    if(que === 0){ const g = Math.floor(azar() * 6), q = 1 + Math.floor(azar() * 3); libro.st[g] += q; await t.evaluate((g, q) => { DB.stock[g + 1].qty -= q; saveDB(); }, g, q); }
    else if(que === 1){ libro.el++; await t.evaluate(() => { DB.elaboraciones[0].qty--; DB.cartas[0].secciones[0].platos[0].stock--; saveDB(); }); }
    else if(que === 2){ const id = 'P' + k; libro.ped.set(id, 1); await t.evaluate(id => { DB.tpvOrders.push({id, tableId: 1, tipo: 'mesa', status: 'abierta', createdAt: new Date().toISOString(), pax: 2, tandas: [], items: [{lineId: id + '-1', name: 'x', qty: 1, price: 5, ivaPct: 10}]}); saveDB(); }, id); }
    else if(que === 3){ const ids = [...libro.ped.keys()], id = ids[Math.floor(azar() * ids.length)]; if(await t.evaluate((id, l) => { const o = DB.tpvOrders.find(x => x.id === id); if(!o) return false; o.items.push({lineId: l, name: 'y', qty: 1, price: 3, ivaPct: 10}); saveDB(); return true; }, id, id + '-' + k)) libro.ped.set(id, libro.ped.get(id) + 1); }
    else if(que === 4){ const id = 'R' + k; libro.res.set(id, 'pendiente'); await t.evaluate(id => { DB.reservations.push({id, clientName: id, date: todayStr(), time: '21:00', people: 2, status: 'pendiente'}); saveDB(); }, id); }
    else if(que === 5){ const m = [...libro.res].find(([r, e]) => e === 'pendiente' && (+r.slice(1)) % N === i); if(m && await t.evaluate(id => { const r = DB.reservations.find(x => x.id === id); if(!r) return false; r.status = 'confirmada'; saveDB(); return true; }, m[0])) libro.res.set(m[0], 'confirmada'); }
    else if(que === 6){ libro.notas.set(i, 'n' + k); await t.evaluate((i, k) => { DB.clients[i].notes = 'n' + k; saveDB(); }, i, k); }
    else { libro.turnos.set(i, k); await t.evaluate((i, k) => { DB.shifts[i + 1] = {k}; saveDB(); }, i, k); }
  };
  const fin = Date.now() + SEG * 1000;
  await Promise.all(T.map(async (t, i) => { while(Date.now() < fin){ await op(t, i); await w(80 + azar() * 500); } }).concat([(async () => {
    while(Date.now() < fin - 5000){ await w(1500); const t = T[1 + Math.floor(azar() * (N - 1))]; t.hilo.cortar(); await w(1500 + azar() * 3500); t.hilo.unir(); } T.forEach(t => t.hilo.unir()); })()]));
  const FOTO = () => JSON.stringify([[1, 2, 3, 4, 5, 6].map(i => 1000 - DB.stock[i].qty), 1000 - DB.elaboraciones[0].qty, 1000 - DB.cartas[0].secciones[0].platos[0].stock, DB.tpvOrders.map(o => [o.id, o.items.length]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    DB.reservations.map(r => [r.id, r.status]).sort((a, b) => String(a[0]).localeCompare(String(b[0]))), DB.clients.map(c => c.notes || ''), [1, 2, 3, 4].map(i => DB.shifts[i] ? DB.shifts[i].k : null)]);
  let f = []; for(let i = 0; i < 40; i++){ await w(500); f = await Promise.all(T.map(t => t.evaluate(FOTO))); if(i > 4 && f.every(x => x === f[0])) break; }
  ok(`6. CAÑA (${n} cambios en ${SEG} s, 4 tablets con cortes): todas acaban iguales`, f.every(x => x === f[0]), '');
  const [st, el, ra, ped, res, notas, turnos] = JSON.parse(f[0]), mp = new Map(ped), mr = new Map(res);
  ok('6b. El stock gastado cuadra', st.join() === libro.st.join() && el === libro.el && ra === libro.el, `${st} · elab ${el} · raciones ${ra} (esperado ${libro.st} · ${libro.el})`);
  const mal = [...libro.ped].filter(([id, k]) => mp.get(id) !== k).length + [...libro.res].filter(([id, e]) => mr.get(id) !== e).length + [...libro.notas].filter(([i, v]) => notas[i] !== v).length + [...libro.turnos].filter(([i, v]) => turnos[i] !== v).length;
  ok('6c. Ninguna comanda, línea, reserva, nota ni turno perdido o deshecho', mal === 0 && ped.length === new Set(ped.map(x => x[0])).size, mal + ' perdidos de ' + (libro.ped.size + libro.res.size + libro.notas.size + libro.turnos.size));
  ok('6d. El indicador acaba en verde en todas', (await Promise.all(T.map(t => t.evaluate(() => lastSyncBadgeState)))).every(x => x === 'online'), '');
  errs2.push(...T.flatMap(t => t.errs)); await Promise.all(T.map(t => t.fin()));
}
if(caso(8)){   // La app abierta en DOS PESTAÑAS del mismo aparato (comparten disco e identificador), y otra tablet mirando
  const [P, Z] = await Promise.all([tableta(50), tableta(80)]), C3 = CODE + 'P';
  await arrancar(P, C3, true); await arrancar(Z, C3, false); let Q = await P.pestana();
  const vende = n => { DB.stock[5].qty -= n; DB.elaboraciones[0].qty -= n; DB.cartas[0].secciones[0].platos[0].stock -= n; saveDB(); };
  const foto = () => [DB.stock[5].qty, DB.elaboraciones[0].qty, DB.cartas[0].secciones[0].platos[0].stock].join();
  const todas = async (f, ps) => { let r = []; for(let i = 0; i < 40; i++){ await w(400); r = await Promise.all(ps.map(x => x.evaluate(f))); if(i > 5 && r.every(x => x === r[0])) break; } return r; };
  let n = 0; for(let i = 0; i < 6; i++){ await Promise.all([P.evaluate(vende, 1), Q.evaluate(vende, 1)]); n += 2; await w(300 + i * 200); }
  let r = await todas(foto, [P, Q, Z]), esp = [1000 - n, 1000 - n, 1000 - n].join();
  ok('8. Dos pestañas del mismo aparato venden a la vez: se descuenta todo una vez', r.every(x => x === esp), r.join(' / ') + ' · esperado ' + esp);
  for(let i = 0; i < 4; i++){ await Promise.all([P.evaluate(vende, 1), Q.evaluate(vende, 1)]); n += 2; await w(30 + i * 40); P.hilo.cortar(); await w(500); await P.unir(); await w(2500); }
  r = await todas(foto, [P, Q, Z]); esp = [1000 - n, 1000 - n, 1000 - n].join();
  ok('8b. Lo mismo con cortes a mitad de subida', r.every(x => x === esp), r.join(' / ') + ' · esperado ' + esp);
  await Q.evaluate(() => { DB.clients[0].notes = 'pestaña 2'; saveDB(); }); await P.evaluate(() => { DB.clients[1].notes = 'pestaña 1'; saveDB(); });
  await w(1500);   // lo que tarda en subir (0,8 s): recargar las DOS antes de eso deja en el disco solo lo de la última, y es el riesgo de tener dos pestañas
  await Promise.all([P, Q].map(x => x.reload({waitUntil: 'domcontentloaded'}))); await w(3000);
  r = await todas(() => DB.clients[0].notes + ',' + DB.clients[1].notes, [P, Q, Z]);
  ok('8c. Cada pestaña edita algo y al segundo y medio se recargan las dos: quedan los dos cambios', r.every(x => x === 'pestaña 2,pestaña 1'), r.join(' / '));
  await P.cortar(); await w(800);
  await Q.evaluate(() => { DB.clients[2].notes = 'sin red, pestaña 2'; DB.stock[4].qty -= 2; return saveDB(); }); await w(400);
  await P.evaluate(() => { DB.clients[3].notes = 'sin red, pestaña 1'; DB.stock[4].qty -= 3; return saveDB(); }); await w(400);
  // Sin red las dos pestañas no se ven y comparten el disco: la app avisa en la franja y, si se intenta cerrar una con cambios sin subir, el navegador pregunta.
  const franja = await P.evaluate(async () => { await contarPestanas(); nubeProblemaInicio = Date.now() - 25000; actualizarAvisoNube(); return (document.getElementById('gg-aviso-nube') || {}).innerText || ''; });
  let pregunto = ''; Q.on('dialog', d => { pregunto = d.type(); d.dismiss().catch(() => {}); });
  await Q.bringToFront(); await Q.mouse.click(5, 5); await Q.close({runBeforeUnload: true}); await w(1200);
  ok('8d. Sin red y con dos pestañas: lo avisa y, al cerrar una con cambios sin subir, pregunta', /2 pestañas/.test(franja) && pregunto === 'beforeunload', `«${franja.slice(0, 60)}…» · ${pregunto || 'no preguntó'}`);
  await P.unir(); r = await todas(() => [DB.clients[2].notes, DB.clients[3].notes, DB.stock[4].qty].join(), [P, Q, Z]);
  ok('8e. Al volver la red, lo que hizo cada pestaña sin conexión llega a todas y se descuenta una vez', r.every(x => x === 'sin red, pestaña 2,sin red, pestaña 1,995'), r.join(' / '));
  errs2.push(...P.errs, ...Z.errs, ...Q.errs); await P.fin(); await Z.fin();
}
if(caso(9)){   // Vuelve internet: cuánto tarda la app en enterarse. Firebase por su cuenta espacia los intentos hasta 5 minutos (y con la pestaña detrás de otra, desde el primero).
  const CORTE = +(process.env.SC_CORTE || 40), TOPE = 90;
  const [D, V] = await Promise.all([tableta(50), tableta(50)]), C4 = CODE + 'V'; await arrancar(D, C4, true); await arrancar(V, C4, false);
  const tapa = await D.browser().newPage(); await tapa.goto('about:blank'); await tapa.bringToFront(); await w(500);
  const oculta = await D.evaluate(() => document.hidden);
  [D, V].forEach(t => t.hilo.cortar()); await w(CORTE * 1000); [D, V].forEach(t => t.hilo.unir());
  const t0 = Date.now(), tarda = async t => { while(Date.now() - t0 < TOPE * 1000){ if(await t.evaluate(() => socketConnected)) return Math.round((Date.now() - t0) / 1000); await w(250); } return Infinity; };
  const [d, v] = await Promise.all([tarda(D), tarda(V)]);
  ok(`9. Vuelve internet tras ${CORTE} s: la app conecta enseguida, en pantalla (≤ 15 s) y detrás de otra pestaña (≤ 15 s)`, oculta && d <= 15 && v <= 15, `en pantalla ${v} s · detrás ${d} s${oculta ? '' : ' · (la pestaña no llegó a ocultarse: la prueba no vale)'}`);
  await D.fin(); await V.fin();
}
ok('7. Sin errores de JavaScript', errs2.length === 0, errs2.slice(0, 3).join(' · '));
console.log(`\n${pasaron}/${total} casos pasaron`);
process.exit(pasaron === total ? 0 : 1);
