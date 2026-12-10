#!/usr/bin/env node
// PRUEBA DE CARGA contra el EMULADOR de Firebase (GG-121). Lanzar con `bash tools/carga/run.sh` (levanta el emulador en puertos propios).
//
// Simula N negocios × M aparatos reales (un cliente del SDK de Firebase por aparato, con su sesión anónima y las REGLAS REALES) más los
// clientes de la web pública, con el tráfico de una hora punta, y mide: latencia de propagación entre aparatos (cobro, comanda, reserva
// de la web → app → confirmación), tiempo y bytes de la hidratación al abrir la app, errores y conexiones simultáneas por negocio.
// Además carga la PLATAFORMA compartida (guía pública, códigos, cuentas) por REST con N negocios sembrados.
//
// ⚠️ Qué NO mide (el informe lo repite): el emulador es UN proceso Java para todos los negocios; no impone el límite de 100 conexiones, ni las
// cuotas de Spark, ni la latencia de red de Google. Sirve para ver errores, forma de crecimiento y bytes — no para prometer milisegundos.
//
// Opciones (todas con valor por defecto pequeño que corre en 1-3 minutos):
//   --negocios 4        negocios (cada uno es su propio «proyecto» = espacio de nombres del emulador)
//   --aparatos 15       aparatos de la app por negocio (= usuarios activos a la vez; 1 conexión cada uno)
//   --web 3             clientes de la web pública conectados a la vez por negocio (cada uno ocupa UNA conexión del negocio)
//   --segundos 30       duración de la hora punta simulada
//   --ventas-previas 300  ventas ya guardadas por negocio (el historial que hay que bajar al abrir)
//   --tickets-hora 120  cobros por hora y negocio en hora punta
//   --reservas-hora 12  reservas por hora y negocio desde la web
//   --comandas 4        cambios de estado de comanda por cobro (tomar nota, marchar, listo, recogido)
//   --plataforma-negocios 3000   negocios sembrados en la plataforma compartida
//   --plataforma-rps 100 / --plataforma-segundos 10   carga REST sobre la guía pública
//   --json fichero      escribe el resultado completo
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

for (const k of Object.keys(process.env)) if (/proxy/i.test(k)) delete process.env[k];   // el SDK y fetch hablan con loopback
const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, '../..');
const DB = process.env.CARGA_DB || '9560', AUTH = process.env.CARGA_AUTH || '9561';
const SDK_DIR = process.env.SDK_DIR || '/tmp/gg_emulador/sdk/node_modules';
const req = createRequire(path.join(SDK_DIR, 'x.js'));
const { initializeApp, deleteApp } = req('firebase/app');
const { getDatabase, connectDatabaseEmulator, ref, onValue, onChildAdded, onChildChanged, update, set, get, goOffline } = req('firebase/database');
const { getAuth, connectAuthEmulator, signInAnonymously } = req('firebase/auth');

/* ── argumentos ── */
const A = { negocios: 4, aparatos: 15, web: 3, segundos: 30, 'ventas-previas': 300, 'tickets-hora': 120, 'reservas-hora': 12, comandas: 4,
  'plataforma-negocios': 3000, 'plataforma-rps': 100, 'plataforma-segundos': 10, json: '', semilla: 1 };
for (let i = 2; i < process.argv.length; i += 2) {
  const k = process.argv[i].replace(/^--/, ''); if (!(k in A)) { console.error('opción desconocida: --' + k); process.exit(2); }
  A[k] = typeof A[k] === 'number' ? Number(process.argv[i + 1]) : process.argv[i + 1];
}
let sem = A.semilla; const rnd = () => { sem = (sem * 1664525 + 1013904223) % 4294967296; return sem / 4294967296; };   // reproducible
const espera = ms => new Promise(r => setTimeout(r, ms));
const expo = media => -Math.log(1 - rnd()) * media;           // llegadas de Poisson
const bytes = o => Buffer.byteLength(JSON.stringify(o));
const OWNER = { Authorization: 'Bearer owner' };               // el emulador deja todo con este «token de administrador»

/* ── métricas ── */
const M = { lat: { venta: [], comanda: [], reservaIda: [], reservaVuelta: [] }, escritura: [], hidrata: [], hidrataBytes: [], hidrataVentas: [], errores: [],
  bytesSubidos: 0, bytesBajados: 0, tickets: 0, reservas: 0, conex: {}, plataforma: {} };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return Math.round(s[Math.min(s.length - 1, Math.floor(p / 100 * s.length))] * 10) / 10; };
const resumen = a => ({ n: a.length, p50: pct(a, 50), p95: pct(a, 95), p99: pct(a, 99), max: a.length ? Math.round(Math.max(...a)) : null });
const error = (donde, e) => M.errores.push(donde + ': ' + String((e && e.message) || e).slice(0, 120));

/* ── datos de un negocio con tamaños parecidos a los de uno real (medidos de la semilla de las pruebas) ── */
const relleno = n => 'x'.repeat(Math.max(0, n));
const sembrar = (n, f) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['id' + i, f(i)]));
const ventaTipo = (id, ts) => ({ id, ts, tipo: 'mesa', total: 31.5, metodoPago: 'Tarjeta', pax: 3, mesa: 'M5', fecha: '2026-12-10', hora: '21:14', camarero: 'e3',
  items: Array.from({ length: 4 }, (_, k) => ({ nombre: 'Plato ' + k, qty: 1 + (k % 2), precio: 8.5, iva: 10, nota: relleno(10) })), serie: 'T26K4P', num: 123, cierreId: null, nota: relleno(60) });
const bloquesDb = pid => ({
  business: { nombre: 'Negocio ' + pid, nif: 'B12345678', direccion: relleno(80), horario: relleno(500), ajustes: relleno(4500), tables: sembrar(25, i => ({ n: i, plazas: 4, zona: 'sala' })), publicId: pid },
  employees: sembrar(15, i => ({ id: 'e' + i, nombre: 'Empleado ' + i, pin: 'H2:' + relleno(24), area: 'sala', color: '#4A5D4E', tel: '600000000', notas: relleno(200) })),
  recipes: sembrar(120, i => ({ id: 'r' + i, nombre: 'Receta ' + i, ingredientes: Array.from({ length: 8 }, (_, k) => ({ n: 'ing' + k, q: 1.5, u: 'kg' })), pasos: relleno(600), alergenos: ['gluten'] })),
  ingredients: sembrar(275, i => ({ id: 'i' + i, nombre: 'Ingrediente ' + i, precio: 3.2, iva: 10, proveedor: 'p1', categoria: 'c1', stock: 4, min: 2 })),
  clients: sembrar(400, i => ({ id: 'c' + i, nombre: 'Cliente ' + i, tel: '600000000', visitas: 7, gasto: 340, notas: relleno(60) })),
  cartas: sembrar(3, i => ({ id: 'ca' + i, nombre: 'Carta ' + i, secciones: Array.from({ length: 8 }, (_, k) => ({ nombre: 'S' + k, platos: Array.from({ length: 10 }, (_, j) => ({ id: 'r' + (k * 10 + j), precio: 9.5 })) })) })),
  reservations: sembrar(100, i => ({ id: 'rv' + i, nombre: 'Cliente ' + i, pax: 4, fecha: '2026-12-1' + (i % 9), hora: '21:00', estado: 'confirmada', mesa: 'M' + (i % 25) })),
  orders: {}, tables: sembrar(25, i => ({ estado: 'libre' })),
});
const infoPublica = pid => ({ business: { nombre: 'Negocio ' + pid, horario: relleno(500), reservaConfirmManualDesde: 8 }, cartas: relleno(9000), mesas: relleno(1500) });

/* ── acceso al emulador ── */
const nsDe = i => `neg${i}-default-rtdb`;
const urlRest = (ns, ruta) => `http://127.0.0.1:${DB}/${ruta}.json?ns=${ns}`;
async function rest(metodo, ns, ruta, cuerpo) {
  const r = await fetch(urlRest(ns, ruta), { method: metodo, headers: { ...OWNER, 'content-type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  if (!r.ok) throw new Error(metodo + ' ' + ruta + ' → ' + r.status + ' ' + (await r.text()).slice(0, 100));
  return r;
}
async function cargarReglas(ns, fichero) {
  const r = await fetch(`http://127.0.0.1:${DB}/.settings/rules.json?ns=${ns}`, { method: 'PUT', headers: OWNER, body: fs.readFileSync(path.join(RAIZ, 'reglas', fichero), 'utf8') });
  if (!r.ok) throw new Error('reglas ' + ns + ' → ' + r.status);
}

/* ── un aparato (app de gestión) o un cliente de la web: SDK real, sesión anónima, conexión propia ── */
let nApp = 0;
async function conectar(i) {
  const app = initializeApp({ apiKey: 'fake', projectId: 'demo-carga', databaseURL: `https://${nsDe(i)}.firebaseio.com` }, 'c' + (nApp++));
  const auth = getAuth(app); connectAuthEmulator(auth, `http://127.0.0.1:${AUTH}`, { disableWarnings: true });
  const cred = await signInAnonymously(auth);
  const db = getDatabase(app); connectDatabaseEmulator(db, '127.0.0.1', Number(DB));
  return { app, db, uid: cred.user.uid };
}
const hechos = [];            // para cerrar todo al final

async function lanzarNegocio(i) {
  const ns = nsDe(i), tid = `TEN${String(i).padStart(4, '0')}ABCD`, pid = `pub${String(i).padStart(4, '0')}`;
  const b = { i, ns, tid, pid, ventas: new Map(), aparatos: [], web: [], inicio: 0 };
  M.conex[ns] = { aparatos: 0, web: 0 };
  await cargarReglas(ns, 'reglas-de-cada-negocio.json');
  await rest('PUT', ns, `gastrogoan/tenants/${tid}/db`, bloquesDb(pid));
  const previas = {};
  for (let k = 0; k < A['ventas-previas']; k++) previas['v' + k] = ventaTipo('v' + k, Date.now() - (A['ventas-previas'] - k) * 600000);
  for (let k = 0, lote = {}; k < A['ventas-previas']; k++) {   // en lotes de ~1.500 ventas, como la app (VN_LOTE)
    lote['v' + k] = previas['v' + k];
    if (Object.keys(lote).length === 1500 || k === A['ventas-previas'] - 1) { await rest('PATCH', ns, `gastrogoan/tenants/${tid}/ventas`, lote); lote = {}; }
  }
  await rest('PUT', ns, `gastrogoan/public/${pid}/info`, infoPublica(pid));
  // Comprobación de que las reglas REALES están activas: una escritura SIN sesión debe rechazarse.
  const sin = await fetch(urlRest(ns, `gastrogoan/tenants/${tid}/db/x`), { method: 'PUT', body: '1' });
  if (sin.status !== 401 && sin.status !== 403) throw new Error(`las reglas no están cargadas en ${ns} (escritura sin sesión → ${sin.status})`);
  return b;
}

async function aparato(b, k) {
  const { db, app } = await conectar(b.i); hechos.push(app);
  M.conex[b.ns].aparatos++;
  const raiz = `gastrogoan/tenants/${b.tid}`;
  // 1) Hidratación al abrir la app: bajar el negocio entero y sus ventas (lo que hace un aparato nuevo o que lleva tiempo cerrado).
  const t0 = performance.now();
  try {
    const dbSnap = await get(ref(db, raiz + '/db'));
    const t1 = performance.now();
    const ventasSnap = await get(ref(db, raiz + '/ventas'));
    const tb = bytes(dbSnap.val()), vb = bytes(ventasSnap.val());
    M.hidrata.push(t1 - t0); M.hidrataVentas.push(performance.now() - t1); M.hidrataBytes.push(tb + vb); M.bytesBajados += tb + vb;
  } catch (e) { error('hidratación', e); }
  // 2) Oyentes en vivo (los de la app: comandas, mesas, ventas nuevas).
  const arranque = Date.now();
  const alRecibir = (tipo, snap, tsDe) => {
    const v = snap.val(); if (!v || typeof v !== 'object') return;
    const ts = tsDe(v); if (!ts || ts <= arranque) return;       // lo que ya había lo contó la hidratación: no se cuenta dos veces
    M.bytesBajados += bytes(v);
    if (v.de !== k) M.lat[tipo].push(Date.now() - ts);
  };
  onChildAdded(ref(db, raiz + '/ventas'), s => alRecibir('venta', s, v => v.tw), e => error('oyente ventas', e));
  // Los oyentes cuentan solo lo NUEVO (un hijo), no el nodo entero repetido: por el cable el SDK recibe diferencias, no el bloque otra vez.
  onChildAdded(ref(db, raiz + '/db/orders'), s => alRecibir('comanda', s, v => v.tw), e => error('oyente comandas', e));
  onChildChanged(ref(db, raiz + '/db/tables'), s => { M.bytesBajados += bytes(s.val()); }, e => error('oyente mesas', e));
  // La tablet principal (aparato 0) atiende las solicitudes de la web: las lee y confirma.
  if (k === 0) onChildAdded(ref(db, `gastrogoan/public/${b.pid}/requests`), async s => {
    const v = s.val(); if (!v || v.createdAt < arranque || v._atendida) return;
    M.lat.reservaIda.push(Date.now() - v.createdAt);
    try { await set(ref(db, `gastrogoan/public/${b.pid}/reservationStatus/${s.key}`), { status: 'confirmada', updatedAt: Date.now() }); } catch (e) { error('confirmar reserva', e); }
  }, e => error('oyente solicitudes', e));
  // 3) Cobros en hora punta: los hacen los aparatos de sala (todos menos el 0); un cobro = venta + estado de mesa + comandas, tras los 0,8 s de CLOUD_SYNC_DELAY.
  b.aparatos.push({ k, db });
  return { k, db, raiz };
}

async function bucleCobros(b, aparatos, hasta) {
  const mediaMs = 3600000 / A['tickets-hora'];
  const camareros = aparatos.filter(a => a.k !== 0); if (!camareros.length) return;
  let n = 0;
  while (Date.now() < hasta) {
    await espera(Math.min(expo(mediaMs), Math.max(0, hasta - Date.now())));
    if (Date.now() >= hasta) break;
    const a = camareros[Math.floor(rnd() * camareros.length)], id = `t${b.i}_${n++}`;
    (async () => {
      await espera(800);                                       // CLOUD_SYNC_DELAY: la app agrupa y sube a los 0,8 s
      const tw = Date.now(), venta = { ...ventaTipo(id, tw), tw, de: a.k };
      const mult = { [`${a.raiz}/ventas/${id}`]: venta, [`${a.raiz}/db/tables/mesa${n % 25}`]: { estado: 'cobrada', total: 31.5, tw, de: a.k } };
      const t0 = performance.now();
      try { await update(ref(a.db), mult); M.escritura.push(performance.now() - t0); M.bytesSubidos += bytes(mult); M.tickets++; } catch (e) { error('cobro', e); }
      for (let c = 0; c < A.comandas; c++) {
        await espera(300 + rnd() * 600);
        const cm = { estado: ['pendiente', 'marchada', 'lista', 'recogida'][c % 4], tw: Date.now(), de: a.k, mesa: 'M' + (n % 25), lineas: relleno(220) };
        const t1 = performance.now();
        try { await set(ref(a.db, `${a.raiz}/db/orders/${id}_${c}`), cm); M.escritura.push(performance.now() - t1); M.bytesSubidos += bytes(cm); } catch (e) { error('comanda', e); }
      }
    })();
  }
}

async function clienteWeb(b, j, hasta) {
  const { db, app, uid } = await conectar(b.i); hechos.push(app);
  M.conex[b.ns].web++;
  onValue(ref(db, `gastrogoan/public/${b.pid}/info`), s => { M.bytesBajados += bytes(s.val()); }, e => error('oyente info web', e));   // la web mantiene este oyente mientras está abierta
  const sus = new Set();
  const status = ref(db, `gastrogoan/public/${b.pid}/reservationStatus`);
  onChildAdded(status, s => { const v = s.val(); if (v && sus.has(s.key)) { sus.delete(s.key); M.lat.reservaVuelta.push(Date.now() - v.updatedAt + 0); } }, e => error('oyente estado reserva', e));
  const mediaMs = 3600000 / (A['reservas-hora'] / Math.max(1, A.web));
  (async () => {
    let n = 0;
    while (Date.now() < hasta) {
      await espera(Math.min(expo(mediaMs), Math.max(0, hasta - Date.now()))); if (Date.now() >= hasta) break;
      const id = `rqtoken${b.i}_${j}_${n++}_abcdef`,   // el token de seguimiento mide 12+ caracteres (regla de reservationStatus)
         c = { type: 'reserva', createdAt: Date.now(), uid, people: 4, fecha: '2026-12-12', hora: '21:00', nombre: relleno(40), tel: relleno(30), notas: relleno(60) };
      sus.add(id);
      try { await set(ref(db, `gastrogoan/public/${b.pid}/requests/${id}`), c); M.bytesSubidos += bytes(c); M.reservas++; } catch (e) { error('reserva web', e); }
    }
  })();
}

/* ── plataforma compartida: guía pública y códigos, por REST (una petición no abre socket) ── */
async function plataforma() {
  const N = A['plataforma-negocios'], ns = 'plataforma-default-rtdb';
  await cargarReglas(ns, 'reglas-de-la-plataforma.json');
  const lookup = {}, slugs = {}, tenant = {}, codigos = {}, claims = {}, nombres = {}, cuentas = {}, pagos = {};
  const cfg = { apiKey: 'AIza' + relleno(35), databaseURL: 'https://neg-default-rtdb.europe-west1.firebasedatabase.app' };
  for (let i = 0; i < N; i++) {
    const pid = `pub${String(i).padStart(5, '0')}`, code = `C${String(i).padStart(7, '0')}`;
    lookup[pid] = { ...cfg, ts: 1765000000000 }; slugs['negocio' + i] = pid;
    tenant['TEN' + i] = { ...cfg, ts: 1765000000000 };
    codigos[code] = { ts: 1765000000000, nombre: 'Negocio ' + i, cuenta: 'dueno' + (i % 2000), fiscal: { forma: 'sl', territorio: 'madrid' }, enlace: pid };
    claims[code] = { dueno: 'dueno' + (i % 2000), ts: 1765000000000 };
    if (i < 2000) { nombres['dueno' + i] = { ts: 1765000000000 }; cuentas['k' + i + relleno(40)] = { user: 'dueno' + i, businesses: Object.fromEntries(Array.from({ length: 1 + (i % 3) }, (_, j) => ['T' + i + j, { code: 'C' + j, nombre: 'Negocio', ts: 1765000000000 }])) }; }
    if (i < 200) pagos[pid] = { ['pago' + i + '_00001']: { estado: 'pagado', importe: 2500, ts: 1765000000000 } };
  }
  const t0 = performance.now();
  await rest('PATCH', ns, 'gastrogoan', { publicLookup: lookup, publicSlugs: slugs, tenantLookup: tenant, issuedCodes: codigos, codeClaims: claims, ownerNames: nombres, ownerAuth: cuentas, pagos });
  const tam = bytes({ lookup, slugs, tenant, codigos, claims, nombres, cuentas, pagos });
  M.plataforma.sembrado = { negocios: N, bytes: tam, kbPorNegocio: Math.round(tam / N / 10) / 100, ms: Math.round(performance.now() - t0) };
  // Carga: lecturas REST de la guía pública (cada visita a la web de reservas hace una) a `rps` peticiones/s con 20 en vuelo como mucho.
  const rps = A['plataforma-rps'], dur = A['plataforma-segundos'] * 1000, lat = []; let errs = 0, bajados = 0, enVuelo = 0, enviadas = 0;
  const fin = Date.now() + dur;
  while (Date.now() < fin) {
    const t = Date.now();
    for (let q = 0; q < rps / 10; q++) {
      if (enVuelo >= 200) { errs++; continue; }
      enVuelo++; enviadas++;
      const pid = `pub${String(Math.floor(rnd() * N)).padStart(5, '0')}`, ruta = rnd() < 0.8 ? `gastrogoan/publicLookup/${pid}` : `gastrogoan/pagos/${pid}/pago${Math.floor(rnd() * 200)}_00001`;
      const s0 = performance.now();
      fetch(urlRest(ns, ruta)).then(async r => { const tx = await r.text(); bajados += tx.length; if (r.status !== 200 && r.status !== 401) errs++; lat.push(performance.now() - s0); }).catch(() => { errs++; }).finally(() => enVuelo--);
    }
    await espera(Math.max(0, 100 - (Date.now() - t)));
  }
  while (enVuelo > 0) await espera(50);
  M.plataforma.lecturas = { rpsPedidos: rps, enviadas, errores: errs, bytesBajados: bajados, bytesPorPeticion: Math.round(bajados / Math.max(1, lat.length)), latenciaMs: resumen(lat) };
}

/* ── ejecución ── */
const t0 = Date.now();
console.log(`Carga: ${A.negocios} negocios × ${A.aparatos} aparatos + ${A.web} clientes web, ${A.segundos} s de hora punta (${A['tickets-hora']} cobros/h, ${A['reservas-hora']} reservas/h por negocio), ${A['ventas-previas']} ventas previas`);
const negocios = [];
try {
  for (let i = 0; i < A.negocios; i++) negocios.push(await lanzarNegocio(i));
  console.log(`  sembrados ${negocios.length} negocios en ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  const tConn = Date.now();
  const todos = await Promise.all(negocios.map(async b => {
    const aps = []; for (let k = 0; k < A.aparatos; k++) aps.push(await aparato(b, k));
    return aps;
  }));
  console.log(`  ${negocios.length * A.aparatos} aparatos conectados e hidratados en ${((Date.now() - tConn) / 1000).toFixed(1)} s`);
  const hasta = Date.now() + A.segundos * 1000;
  await Promise.all(negocios.flatMap((b, n) => {
    const web = Array.from({ length: A.web }, (_, j) => clienteWeb(b, j, hasta));
    return [...web, bucleCobros(b, todos[n], hasta)];
  }));
  await espera(4000);                                         // deja llegar lo último
  if (A['plataforma-negocios'] > 0) { console.log('  plataforma compartida…'); await plataforma(); }
} catch (e) { error('ejecución', e); console.error(e); }

for (const a of hechos) { try { goOffline(getDatabase(a)); await deleteApp(a); } catch (e) {} }
const tickets = M.tickets, seg = A.segundos;
const conexMax = Math.max(0, ...Object.values(M.conex).map(c => c.aparatos + c.web));
const R = {
  parametros: A, duracionTotalSeg: Math.round((Date.now() - t0) / 1000),
  conexiones: { porNegocio: conexMax, limiteSpark: 100, margen: 100 - conexMax, total: Object.values(M.conex).reduce((s, c) => s + c.aparatos + c.web, 0) },
  latenciaMs: { cobroHastaOtroAparato: resumen(M.lat.venta), comandaHastaOtroAparato: resumen(M.lat.comanda), reservaWebHastaApp: resumen(M.lat.reservaIda), confirmacionAppHastaWeb: resumen(M.lat.reservaVuelta), escrituraAck: resumen(M.escritura) },
  hidratacion: { tiempoDbMs: resumen(M.hidrata), tiempoVentasMs: resumen(M.hidrataVentas), kbPorAparato: Math.round(M.hidrataBytes.reduce((a, b) => a + b, 0) / Math.max(1, M.hidrataBytes.length) / 10.24) / 100 },
  volumen: { cobros: tickets, reservas: M.reservas, kbSubidos: Math.round(M.bytesSubidos / 1024), kbBajadosPorTodos: Math.round(M.bytesBajados / 1024),
    bytesSubidosPorCobro: tickets ? Math.round(M.bytesSubidos / (tickets + M.reservas)) : null },
  errores: { total: M.errores.length, muestra: [...new Set(M.errores)].slice(0, 8) },
  plataforma: M.plataforma,
  memoriaMB: Math.round(process.memoryUsage().rss / 1048576),
};
console.log('\n' + JSON.stringify(R, null, 2));
if (A.json) fs.writeFileSync(A.json, JSON.stringify(R, null, 2));
process.exit(M.errores.length ? 1 : 0);
