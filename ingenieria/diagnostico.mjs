// Motor de autodiagnóstico del GastroGoan Engineering Control Center.
//
// Solo LEE el repositorio y ejecuta comprobaciones en local: no toca producción,
// no escribe en ninguna nube y no modifica código de la app. Cada ejecución
// deja un registro en ingenieria/datos/diagnosticos/<fecha>.json y apunta en la
// actividad lo que hizo. Lo que no se ha podido ejecutar se registra como
// «no ejecutable», nunca como correcto.
//
// Uso:
//   node ingenieria/diagnostico.mjs            → rápido (~1-2 min): inventario, sintaxis,
//                                                  duplicados, JSON, secretos, dependencias, pruebas clave
//   node ingenieria/diagnostico.mjs --completo → además la batería entera (test/todo.sh, 260+ pruebas)
//                                                  y el historial de git en busca de secretos
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {execFileSync, spawnSync} from 'node:child_process';
import {registrarEvento, DATOS, ahora} from './lib.mjs';

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(RAIZ);
const COMPLETO = process.argv.includes('--completo');
const inicio = Date.now();
const resultado = {
  id: 'D-' + ahora().replace(/[-:T]/g, '').slice(0, 14),
  modo: COMPLETO ? 'completo' : 'rapido',
  inicio: ahora(), fin: null, entorno: `${os.platform()} · node ${process.version}`,
  git: {}, comprobaciones: [], errores: [], pruebas: [], inventario: null,
};

function sh(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {encoding: 'utf8', maxBuffer: 256 * 1024 * 1024, timeout: opts.timeout || 600000, ...opts});
  return {code: r.status, out: r.stdout || '', err: r.stderr || '', ms: 0};
}
function comprobacion(id, nombre, categoria, fn) {
  const t0 = Date.now();
  let r;
  try { r = fn(); } catch (e) { r = {estado: 'no_ejecutable', detalle: 'La comprobación no pudo ejecutarse: ' + e.message}; }
  r.id = id; r.nombre = nombre; r.categoria = categoria; r.duracionMs = Date.now() - t0;
  resultado.comprobaciones.push(r);
  const icono = {correcta: '✅', fallida: '❌', aviso: '🟡', no_ejecutable: '⚪'}[r.estado] || '?';
  console.log(`${icono} ${nombre} — ${r.resumen || r.detalle || ''}`);
  return r;
}
function error(e) { resultado.errores.push({fecha: ahora(), entorno: 'local', ...e}); }

// ---------------------------------------------------------------- git
comprobacion('git', 'Estado de git', 'repositorio', () => {
  const rama = sh('git', ['branch', '--show-current']).out.trim();
  const head = sh('git', ['rev-parse', '--short', 'HEAD']).out.trim();
  const sucio = sh('git', ['status', '--porcelain']).out.trim().split('\n').filter(Boolean);
  resultado.git = {rama, head, cambiosSinGuardar: sucio.length};
  return {estado: 'correcta', resumen: `rama ${rama} · ${head} · ${sucio.length} ficheros sin guardar`};
});

// ---------------------------------------------------------------- inventario
const ORDEN_BUILD = (() => {
  const b = fs.readFileSync('build.sh', 'utf8');
  const m = b.match(/for f in ((?:js\/[\w.-]+\.js\s*)+); do/);
  return m ? m[1].trim().split(/\s+/) : [];
})();
const ficherosGit = sh('git', ['ls-files']).out.split('\n').filter(Boolean);

comprobacion('inventario', 'Inventario del repositorio', 'inventario', () => {
  const porTipo = {};
  for (const f of ficherosGit) { const ext = path.extname(f).slice(1) || '(sin ext)'; porTipo[ext] = (porTipo[ext] || 0) + 1; }
  const js = fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => {
    const txt = fs.readFileSync('js/' + f, 'utf8');
    const funciones = [...txt.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm)].length;
    return {fichero: 'js/' + f, lineas: txt.split('\n').length, kb: Math.round(txt.length / 1024), funciones, enBuild: ORDEN_BUILD.includes('js/' + f)};
  }).sort((a, b) => b.lineas - a.lineas);
  const pruebas = fs.readdirSync('test').filter(f => /\.(mjs|js|sh)$/.test(f)).length;
  const pruebasEmulador = fs.existsSync('test/emulador') ? fs.readdirSync('test/emulador').filter(f => f.endsWith('.mjs')).length : 0;
  const entregables = ['index.html', 'reservagastrogoan.html', 'generador-licencias.html', 'sw.js', 'sw-reservas.js',
    'worker/pagos-worker.js', 'worker/pedidos-externos-worker.js', 'admin-panel/index.html', 'admin-panel/plan360.html']
    .filter(f => fs.existsSync(f)).map(f => ({fichero: f, kb: Math.round(fs.statSync(f).size / 1024)}));
  const fueraDeBuild = js.filter(j => !j.enBuild).map(j => j.fichero);
  resultado.inventario = {ficherosVersionados: ficherosGit.length, porTipo, js, ordenBuild: ORDEN_BUILD, pruebas, pruebasEmulador, entregables, fueraDeBuild,
    lineasJs: js.reduce((s, j) => s + j.lineas, 0), funcionesJs: js.reduce((s, j) => s + j.funciones, 0)};
  fs.writeFileSync(path.join(DATOS, 'inventario.json'), JSON.stringify(resultado.inventario, null, 1));
  return {estado: fueraDeBuild.length ? 'aviso' : 'correcta',
    resumen: `${ficherosGit.length} ficheros · ${js.length} JS (${resultado.inventario.lineasJs} líneas, ${resultado.inventario.funcionesJs} funciones) · ${pruebas} pruebas + ${pruebasEmulador} de emulador`
      + (fueraDeBuild.length ? ` · fuera del build: ${fueraDeBuild.join(', ')}` : '')};
});

// ---------------------------------------------------------------- sintaxis
comprobacion('sintaxis', 'Sintaxis de todo el JavaScript', 'compilacion', () => {
  const objetivos = [...fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f),
    'sw.js', 'sw-reservas.js', 'worker/pagos-worker.js', 'worker/pedidos-externos-worker.js'].filter(f => fs.existsSync(f));
  // Scripts en línea de los HTML que se publican tal cual (no pasan por build.sh)
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gg-diag-'));
  for (const html of ['reservagastrogoan.html', 'generador-licencias.html', 'admin-panel/index.html', 'admin-panel/plan360.html']) {
    if (!fs.existsSync(html)) continue;
    const txt = fs.readFileSync(html, 'utf8');
    let n = 0;
    for (const m of txt.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1] || '';
      if (/\bsrc=/.test(attrs) || /type=["']?(application\/(ld\+)?json|text\/template)/i.test(attrs)) continue;
      const esModulo = /type=["']?module/i.test(attrs);
      const f = path.join(tmp, html.replace(/\W/g, '_') + '_' + (n++) + (esModulo ? '.mjs' : '.js'));
      fs.writeFileSync(f, m[2]);
      objetivos.push(f);
    }
  }
  const fallos = [];
  for (const f of objetivos) {
    const r = sh(process.execPath, ['--check', f]);
    if (r.code !== 0) {
      const linea = (r.err.match(/:(\d+)\n/) || [])[1];
      fallos.push(f);
      error({tipo: 'sintaxis', origen: 'node --check', archivo: f.startsWith(tmp) ? '(script en línea) ' + path.basename(f) : f, linea: linea ? +linea : null,
        mensaje: r.err.split('\n').find(l => /Error/.test(l)) || 'error de sintaxis', gravedad: 'P0', reproduccion: `node --check ${f}`});
    }
  }
  fs.rmSync(tmp, {recursive: true, force: true});
  return {estado: fallos.length ? 'fallida' : 'correcta', resumen: `${objetivos.length} ficheros y scripts en línea · ${fallos.length} con error`};
});

// ---------------------------------------------------------------- duplicados en el script concatenado
comprobacion('duplicados', 'Declaraciones repetidas en el script concatenado', 'codigo', () => {
  // build.sh junta todos los js/ en UN solo <script>: una función declarada dos
  // veces no da error, la segunda sustituye a la primera en silencio. Un
  // const/let/class repetido sí rompe el arranque entero.
  const decl = new Map();
  for (const f of ORDEN_BUILD) {
    const lineas = fs.readFileSync(f, 'utf8').split('\n');
    lineas.forEach((l, i) => {
      const m = l.match(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/) || l.match(/^(const|let|class)\s+([A-Za-z_$][\w$]*)/);
      if (!m) return;
      const tipo = m[2] ? m[1] : 'function';
      const nombre = m[2] || m[1];
      if (!decl.has(nombre)) decl.set(nombre, []);
      decl.get(nombre).push({fichero: f, linea: i + 1, tipo});
    });
  }
  const repetidas = [...decl].filter(([, v]) => v.length > 1).map(([nombre, v]) => ({nombre, sitios: v}));
  const graves = repetidas.filter(r => r.sitios.some(s => s.tipo !== 'function'));
  for (const r of repetidas) {
    error({tipo: 'declaracion-repetida', origen: 'análisis estático', archivo: r.sitios.map(s => s.fichero + ':' + s.linea).join(', '),
      linea: r.sitios.at(-1).linea, mensaje: `«${r.nombre}» se declara ${r.sitios.length} veces; gana la última (${r.sitios.at(-1).fichero})`,
      gravedad: graves.includes(r) ? 'P0' : 'P2', reproduccion: `grep -n "function ${r.nombre}\\b" js/*.js`});
  }
  resultado.duplicados = repetidas;
  return {estado: graves.length ? 'fallida' : repetidas.length ? 'aviso' : 'correcta',
    resumen: `${decl.size} declaraciones de nivel superior · ${repetidas.length} repetidas (${graves.length} const/let/class)`};
});

// ---------------------------------------------------------------- JSON y reglas
comprobacion('json', 'Ficheros JSON y reglas de Firebase', 'configuracion', () => {
  const objetivos = ficherosGit.filter(f => f.endsWith('.json') && !f.includes('node_modules') && fs.existsSync(f) && fs.statSync(f).size < 5e6);
  const malos = [];
  for (const f of objetivos) {
    try { JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) {
      malos.push(f); error({tipo: 'json', origen: 'JSON.parse', archivo: f, mensaje: e.message, gravedad: f.startsWith('reglas') ? 'P1' : 'P3'});
    }
  }
  return {estado: malos.length ? 'fallida' : 'correcta', resumen: `${objetivos.length} JSON · ${malos.length} inválidos`};
});

// ---------------------------------------------------------------- secretos
const PATRONES = [
  {tipo: 'Clave privada (PEM)', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/, gravedad: 'P0'},
  {tipo: 'Clave secreta de Stripe', re: /\b[sr]k_live_[0-9A-Za-z]{16,}/, gravedad: 'P0'},
  {tipo: 'Clave de pruebas de Stripe', re: /\b[sr]k_test_[0-9A-Za-z]{16,}/, gravedad: 'P1'},
  {tipo: 'Secreto de webhook de Stripe', re: /\bwhsec_[0-9A-Za-z]{16,}/, gravedad: 'P0'},
  {tipo: 'Token de GitHub', re: /\bgh[pousr]_[0-9A-Za-z]{30,}/, gravedad: 'P0'},
  {tipo: 'Token de Slack', re: /\bxox[abprs]-[0-9A-Za-z-]{10,}/, gravedad: 'P0'},
  {tipo: 'Secreto OAuth de Google', re: /\bGOCSPX-[0-9A-Za-z_-]{20,}/, gravedad: 'P0'},
  {tipo: 'Cuenta de servicio de Google', re: /"private_key_id"\s*:\s*"[0-9a-f]{20,}"/, gravedad: 'P0'},
  {tipo: 'Token de Cloudflare (40 car. tras «Bearer»)', re: /Bearer\s+[0-9A-Za-z_-]{40}\b/, gravedad: 'P1'},
  {tipo: 'Clave de API de Google/Firebase (pública de cliente)', re: /\bAIza[0-9A-Za-z_-]{35}\b/, gravedad: 'info'},
];
function escanear(texto, fichero, hallazgos) {
  const lineas = texto.split('\n');
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    if (l.length > 20000) continue; // líneas minificadas enormes (fuentes en base64)
    for (const p of PATRONES) {
      const m = l.match(p.re);
      if (m) hallazgos.push({tipo: p.tipo, gravedad: p.gravedad, fichero, linea: i + 1,
        muestra: m[0].slice(0, 6) + '…' + '(' + m[0].length + ' car.)'}); // nunca el valor
    }
  }
}
comprobacion('secretos', 'Secretos en los ficheros versionados', 'seguridad', () => {
  const hallazgos = [];
  for (const f of ficherosGit) {
    if (!fs.existsSync(f) || /\.(png|jpe?g|gif|webp|ico|pdf|woff2?|ttf|otf|mp4|mp3|zip|xlsx)$/i.test(f)) continue;
    if (fs.statSync(f).size > 8e6) continue;
    escanear(fs.readFileSync(f, 'utf8'), f, hallazgos);
  }
  // La misma clave pública repetida en 40 copias no son 40 hallazgos
  const publicas = hallazgos.filter(h => h.gravedad === 'info');
  const reales = hallazgos.filter(h => h.gravedad !== 'info');
  for (const h of reales) error({tipo: 'secreto', origen: 'escáner de secretos', archivo: h.fichero, linea: h.linea, mensaje: h.tipo + ' ' + h.muestra, gravedad: h.gravedad});
  resultado.secretos = {reales, publicasFicheros: [...new Set(publicas.map(h => h.fichero))].length};
  return {estado: reales.length ? 'fallida' : 'correcta',
    resumen: `${reales.length} posibles secretos · claves públicas de Firebase en ${resultado.secretos.publicasFicheros} ficheros (son públicas por diseño; su protección son las reglas)`};
});

if (COMPLETO) comprobacion('secretos-historial', 'Secretos en el historial de git', 'seguridad', () => {
  const re = '-----BEGIN [A-Z ]*PRIVATE KEY-----|[sr]k_live_[0-9A-Za-z]{16}|whsec_[0-9A-Za-z]{16}|gh[pousr]_[0-9A-Za-z]{30}|GOCSPX-|"private_key_id"';
    // El propio escáner contiene estos patrones: se excluye para no contarse a sí mismo (falso positivo del 2/12).
  const r = sh('git', ['log', '--all', '-G', re, '--format=%h %ad %s', '--date=short', '--name-only', '--', '.', ':(exclude)ingenieria/diagnostico.mjs'], {timeout: 1800000});
  if (r.code !== 0) return {estado: 'no_ejecutable', detalle: r.err.slice(0, 300)};
  const commits = r.out.split('\n\n').map(b => b.trim()).filter(Boolean);
  resultado.secretosHistorial = commits.map(b => { const [c, ...f] = b.split('\n'); return {commit: c, ficheros: f}; });
  for (const c of resultado.secretosHistorial) error({tipo: 'secreto-historial', origen: 'git log -G', archivo: c.ficheros.join(', '), mensaje: 'Un commit añade o quita algo con forma de secreto: ' + c.commit, gravedad: 'P1'});
  return {estado: commits.length ? 'aviso' : 'correcta', resumen: `${commits.length} commits con texto que parece un secreto (hay que revisar a mano si es real o un patrón de prueba)`};
});

// ---------------------------------------------------------------- dependencias
comprobacion('dependencias', 'Dependencias vulnerables (npm audit)', 'dependencias', () => {
  const r = sh('npm', ['audit', '--json'], {timeout: 120000});
  let j; try { j = JSON.parse(r.out); } catch { return {estado: 'no_ejecutable', detalle: 'npm audit no respondió (¿sin red?): ' + (r.err || '').slice(0, 200)}; }
  const v = j.metadata?.vulnerabilities || {};
  resultado.npmAudit = v;
  const graves = (v.critical || 0) + (v.high || 0);
  return {estado: graves ? 'aviso' : 'correcta',
    resumen: `críticas ${v.critical || 0} · altas ${v.high || 0} · medias ${v.moderate || 0} · bajas ${v.low || 0} (son herramientas de prueba: no viajan en la app que se entrega)`};
});

// ---------------------------------------------------------------- pruebas
function correrPrueba(nombre, fichero, patronExito, timeout = 300000) {
  const t0 = Date.now();
  const r = sh(process.execPath, [fichero], {timeout});
  const salida = (r.out + r.err);
  const ok = r.code === 0 && (!patronExito || new RegExp(patronExito).test(salida));
  const p = {nombre, categoria: 'unitaria/integración', modulo: fichero, fecha: ahora(), entorno: 'local (node)', resultado: ok ? 'correcta' : (r.code === null ? 'bloqueada' : 'fallida'),
    duracionMs: Date.now() - t0, evidencia: `node ${fichero} → código ${r.code}`, errores: ok ? '' : salida.split('\n').filter(Boolean).slice(-6).join('\n')};
  resultado.pruebas.push(p);
  if (!ok) error({tipo: 'prueba', origen: fichero, archivo: fichero, mensaje: `Falla: ${nombre}`, gravedad: 'P1', reproduccion: `node ${fichero}`});
  return p;
}
comprobacion('pruebas-clave', 'Pruebas clave sin navegador', 'pruebas', () => {
  const lista = [
    ['Cálculos de dinero, IVA, stock y recetas', 'test/smoke.test.mjs', '✅ Todo OK'],
    ['Las tres copias de las reglas son idénticas y válidas', 'test/reglas.mjs', null],
  ].filter(([, f]) => fs.existsSync(f));
  const ps = lista.map(a => correrPrueba(...a));
  const mal = ps.filter(p => p.resultado !== 'correcta').length;
  return {estado: mal ? 'fallida' : 'correcta', resumen: `${ps.length} ejecutadas · ${mal} fallidas`};
});

if (COMPLETO) comprobacion('bateria', 'Batería completa (test/todo.sh)', 'pruebas', () => {
  const t0 = Date.now();
  const r = sh('bash', ['test/todo.sh'], {timeout: 7200000});
  const lineas = (r.out + r.err).split('\n');
  let n = 0;
  for (const l of lineas) {
    const m = l.match(/^(✅|❌|🟡)\s+(.*?)(?:\s+—\s+(.*))?$/);
    if (!m) continue;
    // La cola de un fallo (tail del log) repite líneas «❌ N caso(s) fallaron»: no son pruebas.
    if (m[1] === '❌' && !/ — ver /.test(l)) continue;
    n++;
    const estado = m[1] === '✅' ? 'correcta' : m[1] === '❌' ? 'fallida' : 'aceptada';
    resultado.pruebas.push({nombre: m[2], categoria: 'batería', modulo: '', fecha: ahora(), entorno: 'local (Chromium headless + servidor local)',
      resultado: estado, duracionMs: null, evidencia: 'test/todo.sh', errores: estado === 'fallida' ? (m[3] || '') : (estado === 'aceptada' ? m[3] || '' : '')});
    if (estado === 'fallida') error({tipo: 'prueba', origen: 'test/todo.sh', archivo: (m[3] || '').replace(/^ver\s+/, ''), mensaje: 'Falla: ' + m[2], gravedad: 'P1'});
  }
  const fallidas = resultado.pruebas.filter(p => p.categoria === 'batería' && p.resultado === 'fallida').length;
  return {estado: n === 0 ? 'no_ejecutable' : fallidas ? 'fallida' : 'correcta',
    resumen: `${n} pruebas · ${fallidas} fallidas · ${Math.round((Date.now() - t0) / 60000)} min`};
});

// ---------------------------------------------------------------- cierre
resultado.fin = ahora();
resultado.duracionMs = Date.now() - inicio;
const cuenta = e => resultado.comprobaciones.filter(c => c.estado === e).length;
resultado.resumen = {correctas: cuenta('correcta'), fallidas: cuenta('fallida'), avisos: cuenta('aviso'), noEjecutables: cuenta('no_ejecutable'), errores: resultado.errores.length};
const dir = path.join(DATOS, 'diagnosticos');
fs.mkdirSync(dir, {recursive: true});
fs.writeFileSync(path.join(dir, resultado.id + '.json'), JSON.stringify(resultado, null, 1));
fs.writeFileSync(path.join(dir, 'ultimo.json'), JSON.stringify(resultado, null, 1));
registrarEvento({fase: 'Autodiagnóstico', modulo: 'Control Center', accion: `Diagnóstico ${resultado.modo}`,
  resultado: `${resultado.resumen.correctas} correctas, ${resultado.resumen.fallidas} fallidas, ${resultado.resumen.avisos} avisos, ${resultado.resumen.noEjecutables} no ejecutables`,
  evidencia: `ingenieria/datos/diagnosticos/${resultado.id}.json`, estado: resultado.resumen.fallidas ? 'con fallos' : 'hecho'});
console.log(`\nRegistro: ingenieria/datos/diagnosticos/${resultado.id}.json (${Math.round(resultado.duracionMs / 1000)} s)`);
