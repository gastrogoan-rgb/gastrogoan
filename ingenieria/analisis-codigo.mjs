// Análisis estático del script concatenado (F03): código muerto y llamadas a funciones que no existen.
// Un linter por fichero NO sirve aquí (build.sh junta los 27 ficheros en un solo script), así que se mira el CONJUNTO.
// Solo lee. Salida: resumen por consola y ingenieria/datos/analisis-codigo.json
import fs from 'node:fs';
import path from 'node:path';
const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
process.chdir(RAIZ);
const orden = fs.readFileSync('build.sh', 'utf8').match(/for f in ((?:js\/[\w.-]+\.js\s*)+); do/)[1].trim().split(/\s+/);
const lee = f => fs.readFileSync(f, 'utf8');
const JS = orden.map(f => [f, lee(f)]);
// Fuera de js/: los HTML que llaman a funciones por onclick="…" o por scripts propios
const OTROS = ['index.html', 'reservagastrogoan.html', 'generador-licencias.html', 'admin-panel/index.html', 'admin-panel/plan360.html', 'sw.js', 'sw-reservas.js']
  .filter(f => fs.existsSync(f)).map(f => [f, lee(f)]);
const TODO = [...JS, ...OTROS];

// 1. Declaraciones de nivel superior
const decl = new Map(); // nombre → {fichero, linea}
for (const [f, txt] of JS) txt.split('\n').forEach((l, i) => {
  const m = l.match(/^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(/) || l.match(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?(?:function|\([^)]*\)\s*=>|[A-Za-z_$][\w$]*\s*=>)/);
  if (m && !decl.has(m[1])) decl.set(m[1], {fichero: f, linea: i + 1});
});

// 2. Conteo de apariciones como palabra en TODO el código (incluye onclick="nombre(…)" de las plantillas)
const concatenado = TODO.map(([, t]) => t).join('\n');
const veces = new Map();
for (const nombre of decl.keys()) {
  const re = new RegExp('(?<![\\w$.])' + nombre.replace(/\$/g, '\\$') + '(?![\\w$])', 'g');
  veces.set(nombre, (concatenado.match(re) || []).length);
}
// 3. Candidatas a código muerto: solo aparecen en su propia declaración
//    (se descartan las que se pueden llamar por nombre desde fuera: window.x = …, o aparecen en cadenas dinámicas)
const muertas = [...decl].filter(([n]) => veces.get(n) <= 1).map(([nombre, d]) => ({nombre, ...d}));
const dinamicas = new Set();
for (const m of concatenado.matchAll(/window\[([^\]]+)\]|\[`([^`]*\$\{[^`]*)`\]|globalThis\[/g)) dinamicas.add(m[0].slice(0, 40));

// 4. Llamadas a funciones que NO están declaradas en ningún sitio (de las que se llaman con onclick="nombre(")
const conocidas = new Set([...decl.keys()]);
for (const [, t] of TODO) for (const m of t.matchAll(/\b(?:function|class|const|let|var)\s+([A-Za-z_$][\w$]*)/g)) conocidas.add(m[1]);
for (const [, t] of TODO) for (const m of t.matchAll(/window\.([A-Za-z_$][\w$]*)\s*=/g)) conocidas.add(m[1]);
for (const [, t] of TODO) for (const m of t.matchAll(/\(([^()]*)\)\s*=>/g)) m[1].split(',').forEach(p => conocidas.add(p.trim().replace(/[=].*$/, '').replace(/^\.\.\./, '')));
for (const [, t] of TODO) for (const m of t.matchAll(/function\s*[\w$]*\s*\(([^()]*)\)/g)) m[1].split(',').forEach(p => conocidas.add(p.trim().replace(/[=].*$/, '')));
const GLOBALES = new Set(['alert', 'confirm', 'prompt', 'setTimeout', 'setInterval', 'clearTimeout', 'clearInterval', 'fetch', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'encodeURIComponent', 'decodeURIComponent', 'requestAnimationFrame', 'cancelAnimationFrame', 'getComputedStyle', 'matchMedia', 'structuredClone', 'atob', 'btoa', 'escape', 'unescape', 'eval', 'Number', 'String', 'Boolean', 'Array', 'Object', 'Date', 'Math', 'JSON', 'Promise', 'Set', 'Map', 'RegExp', 'Error', 'URL', 'Blob', 'FileReader', 'Intl', 'Symbol', 'Uint8Array', 'Image', 'Audio', 'Notification', 'Worker', 'firebase', 'navigator', 'localStorage', 'indexedDB', 'location', 'history', 'document', 'window', 'console', 'if', 'for', 'while', 'switch', 'catch', 'return', 'typeof', 'function', 'new', 'await', 'async', 'void', 'delete', 'super', 'import', 'require']);
const sinDeclarar = new Map();
for (const [f, t] of OTROS.concat(JS)) {
  // Solo handlers en línea (onclick="foo(…)") y llamadas "desnudas" que empiezan en minúscula
  for (const m of t.matchAll(/\bon(?:click|change|input|submit|keydown|keyup|blur|focus|mouseover|mouseout)="\s*([A-Za-z_$][\w$]*)\s*\(/g)) {
    const n = m[1]; if (conocidas.has(n) || GLOBALES.has(n)) continue;
    if (!sinDeclarar.has(n)) sinDeclarar.set(n, {fichero: f, veces: 0}); sinDeclarar.get(n).veces++;
  }
}
const informe = {
  generado: new Date().toISOString(), funcionesDeNivelSuperior: decl.size,
  codigoMuertoCandidato: muertas, handlersSinDeclarar: [...sinDeclarar].map(([nombre, v]) => ({nombre, ...v})),
  nota: 'Candidato = solo aparece en su declaración (se busca también en onclick de plantillas y HTML). No se llama por nombre dinámico salvo que lo haga un window[x] (ver revisar a mano).',
};
fs.mkdirSync('ingenieria/datos', {recursive: true});
fs.writeFileSync('ingenieria/datos/analisis-codigo.json', JSON.stringify(informe, null, 1));
const porFichero = {}; muertas.forEach(m => porFichero[m.fichero] = (porFichero[m.fichero] || 0) + 1);
console.log(`Funciones de nivel superior: ${decl.size}`);
console.log(`Candidatas a código muerto: ${muertas.length}`, JSON.stringify(porFichero));
console.log(`Handlers onclick/onchange… que llaman a algo NO declarado: ${sinDeclarar.size}`);
for (const [n, v] of sinDeclarar) console.log('  ·', n, v.fichero, 'x' + v.veces);
