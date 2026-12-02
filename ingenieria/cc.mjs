// Herramienta de línea de órdenes del Control Center. Es la ÚNICA puerta para
// escribir en ingenieria/datos/estado.json: valida estados, gravedades y
// evidencias, y deja cada cambio en la actividad. Así nada aparece «hecho» sin
// que se haya dicho con qué se comprobó.
//
//   node ingenieria/cc.mjs estado                         resumen para empezar una sesión
//   node ingenieria/cc.mjs evento "accion" [--fase F] [--modulo M] [--resultado R] [--evidencia E] [--estado S]
//   node ingenieria/cc.mjs add <coleccion> '<json>'      tareas · incidencias · reparaciones · decisiones · mensajes · modulos
//   node ingenieria/cc.mjs set <coleccion> <id> campo=valor [campo=valor…]
//   node ingenieria/cc.mjs respuesta <id-mensaje> "texto"  apuntar una respuesta del dueño
//   node ingenieria/cc.mjs snapshot                       genera ingenieria/app/datos.json (lo que ve el panel)
//   node ingenieria/cc.mjs informe                        exporta el estado completo en Markdown
import fs from 'node:fs';
import path from 'node:path';
import {BASE, DATOS, ESTADOS, GRAVEDADES, TIPOS_MENSAJE, ahora, cargarEstado, guardarEstado, registrarEvento, leerActividad, siguienteId} from './lib.mjs';

const [orden, ...args] = process.argv.slice(2);
const PREFIJOS = {tareas: 'T-', incidencias: 'GG-', reparaciones: 'R-', decisiones: 'DT-', mensajes: 'M-', modulos: 'MOD-'};

function opciones(lista) {
  const o = {_: []};
  for (let i = 0; i < lista.length; i++) {
    if (lista[i].startsWith('--')) o[lista[i].slice(2)] = lista[++i];
    else o._.push(lista[i]);
  }
  return o;
}
function fallar(msg) { console.error('✗ ' + msg); process.exit(1); }

function validar(col, x) {
  if (x.estado && ['tareas', 'incidencias', 'reparaciones', 'modulos'].includes(col) && !ESTADOS.includes(x.estado))
    fallar(`Estado no admitido: «${x.estado}». Válidos: ${ESTADOS.join(' · ')}`);
  if (x.gravedad && !GRAVEDADES.includes(x.gravedad)) fallar(`Gravedad no admitida: ${x.gravedad} (P0-P3)`);
  if (col === 'mensajes' && x.tipo && !TIPOS_MENSAJE.includes(x.tipo)) fallar(`Tipo de mensaje no admitido: ${x.tipo}`);
  // Sin evidencia no hay VALIDADO (sección 28.5)
  if (x.estado === 'VALIDADO' && !String(x.evidencia || '').trim()) fallar('No se puede marcar VALIDADO sin evidencia (campo evidencia).');
}

const e = cargarEstado();

switch (orden) {
  case 'estado': {
    const t = e.tareas, inc = e.incidencias;
    const cuenta = (l, f) => l.filter(f).length;
    console.log(`GastroGoan · fase actual: ${e.meta.faseActual} · actualizado ${e.meta.actualizado}`);
    console.log(`Tareas: ${t.length} · validadas ${cuenta(t, x => x.estado === 'VALIDADO')} · bloqueadas ${cuenta(t, x => x.estado.startsWith('BLOQUEADO'))} · sin empezar ${cuenta(t, x => x.estado === 'NO INICIADO')}`);
    const abiertas = inc.filter(x => !['VALIDADO'].includes(x.estado));
    console.log(`Incidencias abiertas: ${abiertas.length} (P0 ${cuenta(abiertas, x => x.gravedad === 'P0')} · P1 ${cuenta(abiertas, x => x.gravedad === 'P1')})`);
    const pend = e.mensajes.filter(m => ['decision', 'autorizacion', 'bloqueo'].includes(m.tipo) && m.estado === 'abierto');
    console.log(`Mensajes esperando al dueño: ${pend.length}`);
    pend.forEach(m => console.log(`  · ${m.id} [${m.tipo}] ${m.titulo}`));
    console.log(`Siguiente: ${e.meta.siguiente || '(sin definir)'}`);
    console.log(`\nRecuerda: leer las respuestas del panel (ArtifactData list «respuestas») y apuntarlas con «respuesta».`);
    break;
  }
  case 'evento': {
    const o = opciones(args);
    if (!o._[0]) fallar('Falta la acción');
    const ev = registrarEvento({accion: o._[0], fase: o.fase || e.meta.faseActual, modulo: o.modulo || '', resultado: o.resultado || '', evidencia: o.evidencia || '', estado: o.estado || 'hecho'});
    console.log('✓ evento', ev.fecha, ev.accion);
    break;
  }
  case 'add': {
    const [col, json] = args;
    if (!PREFIJOS[col]) fallar('Colección desconocida: ' + col);
    let x; try { x = JSON.parse(json); } catch (err) { fallar('JSON inválido: ' + err.message); }
    x.id = x.id || siguienteId(e[col], PREFIJOS[col]);
    if (e[col].some(y => y.id === x.id)) fallar('Ya existe ' + x.id);
    x.fecha = x.fecha || ahora();
    if (col === 'mensajes') x.estado = x.estado || 'abierto';
    if (['tareas', 'incidencias', 'reparaciones', 'modulos'].includes(col)) x.estado = x.estado || 'NO INICIADO';
    validar(col, x);
    e[col].push(x);
    guardarEstado(e);
    registrarEvento({fase: x.fase || e.meta.faseActual, modulo: x.modulo || '', accion: `Alta en ${col}: ${x.id}`, resultado: x.titulo || x.decision || x.nombre || '', evidencia: x.evidencia || '', estado: x.estado || ''});
    console.log('✓', x.id);
    break;
  }
  case 'set': {
    const [col, id, ...pares] = args;
    const x = (e[col] || []).find(y => y.id === id);
    if (!x) fallar(`No existe ${col}/${id}`);
    const antes = x.estado;
    const nuevo = {...x};
    for (const p of pares) {
      const i = p.indexOf('=');
      if (i < 1) fallar('Formato campo=valor: ' + p);
      const k = p.slice(0, i), v = p.slice(i + 1);
      nuevo[k] = /^\[.*\]$|^\{.*\}$/.test(v) ? JSON.parse(v) : v;
    }
    validar(col, nuevo);
    Object.assign(x, nuevo, {actualizado: ahora()});
    guardarEstado(e);
    registrarEvento({fase: x.fase || e.meta.faseActual, modulo: x.modulo || '', accion: `${col}/${id}: ${pares.map(p => p.split('=')[0]).join(', ')}`,
      resultado: antes !== x.estado ? `${antes} → ${x.estado}` : (x.titulo || ''), evidencia: x.evidencia || '', estado: x.estado || ''});
    console.log('✓', id, antes !== x.estado ? `${antes} → ${x.estado}` : 'actualizado');
    break;
  }
  case 'respuesta': {
    const [id, ...texto] = args;
    const m = e.mensajes.find(y => y.id === id);
    if (!m) fallar('No existe el mensaje ' + id);
    m.respuestas = m.respuestas || [];
    m.respuestas.push({fecha: ahora(), texto: texto.join(' ')});
    m.estado = 'respondido';
    guardarEstado(e);
    registrarEvento({accion: `Respuesta del dueño a ${id}`, resultado: m.titulo, estado: 'respondido'});
    console.log('✓ respuesta apuntada en', id);
    break;
  }
  case 'snapshot': {
    const leer = f => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
    const diag = leer(path.join(DATOS, 'diagnosticos', 'ultimo.json'));
    const dirD = path.join(DATOS, 'diagnosticos');
    const historial = fs.existsSync(dirD) ? fs.readdirSync(dirD).filter(f => /^D-\d+\.json$/.test(f)).sort().reverse().slice(0, 30)
      .map(f => { const d = leer(path.join(dirD, f)); return {id: d.id, modo: d.modo, inicio: d.inicio, resumen: d.resumen, git: d.git}; }) : [];
    const docs = fs.readdirSync(path.join(BASE, 'docs')).filter(f => f.endsWith('.md')).map(f => {
      const txt = fs.readFileSync(path.join(BASE, 'docs', f), 'utf8');
      return {fichero: 'ingenieria/docs/' + f, estado: (txt.match(/^Estado:\s*\*?\*?([^*\n]+)/m) || [])[1]?.trim() || '', lineas: txt.split('\n').length, contenido: txt};
    });
    const salida = {generado: ahora(), estado: e, actividad: leerActividad().slice(-600), diagnostico: diag, historialDiagnosticos: historial,
      inventario: leer(path.join(DATOS, 'inventario.json')), documentos: docs};
    const destino = path.join(BASE, 'app', 'datos.json');
    // Guardián: el panel se publica fuera del repositorio; nada con forma de secreto puede viajar en él.
    const txt = JSON.stringify(salida);
    if (/-----BEGIN [A-Z ]*PRIVATE KEY|[sr]k_live_[0-9A-Za-z]{16}|whsec_[0-9A-Za-z]{16}|gh[pousr]_[0-9A-Za-z]{30}/.test(txt)) fallar('El snapshot contiene algo con forma de secreto. No se genera.');
    fs.writeFileSync(destino, txt);
    // Y dentro de la propia página: el visor de claude.ai no siempre deja pedir ficheros sueltos.
    const pagina = path.join(BASE, 'app', 'index.html');
    const html = fs.readFileSync(pagina, 'utf8');
    const re = /(<script type="application\/json" id="gg-datos">)[\s\S]*?(<\/script>)/;
    if (!re.test(html)) fallar('index.html no tiene el hueco <script id="gg-datos">');
    fs.writeFileSync(pagina, html.replace(re, (_, a, b) => a + txt.replace(/</g, '\\u003c') + b));
    console.log(`✓ ${path.relative(process.cwd(), destino)} (${Math.round(txt.length / 1024)} KB)`);
    break;
  }
  case 'informe': {
    const L = [];
    const t = e.tareas, inc = e.incidencias;
    L.push(`# Informe de estado de GastroGoan`, '', `Generado: ${ahora()} · Fase actual: ${e.meta.faseActual}`, '', `> ${e.meta.veredicto || ''}`, '');
    L.push('## Fases', '', '| Fase | Estado |', '|---|---|', ...e.fases.map(f => `| ${f.id} ${f.nombre} | ${f.estado} |`), '');
    L.push('## Incidencias', '', '| Id | Grav. | Estado | Título |', '|---|---|---|---|',
      ...inc.map(x => `| ${x.id} | ${x.gravedad} | ${x.estado} | ${x.titulo.replace(/\|/g, '/')} |`), '');
    L.push('## Tareas', '', '| Id | Fase | Estado | Quién | Título |', '|---|---|---|---|---|',
      ...t.map(x => `| ${x.id} | ${x.fase} | ${x.estado} | ${x.quien || ''} | ${x.titulo.replace(/\|/g, '/')} |`), '');
    L.push('## Decisiones técnicas', '', ...e.decisiones.map(d => `- **${d.id}** (${d.fecha.slice(0, 10)}) ${d.decision} — ${d.motivo}`), '');
    L.push('## Mensajes a dirección', '', ...e.mensajes.map(m => `- **${m.id}** [${m.tipo} · ${m.estado}] ${m.titulo}`), '');
    const dir = path.join(BASE, 'informes'); fs.mkdirSync(dir, {recursive: true});
    const f = path.join(dir, `estado-${ahora().slice(0, 10)}.md`);
    fs.writeFileSync(f, L.join('\n'));
    console.log('✓', path.relative(process.cwd(), f));
    break;
  }
  default:
    console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
}
