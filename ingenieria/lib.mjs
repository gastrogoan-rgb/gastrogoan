// Utilidades comunes del Control Center: dónde viven los datos y cómo se escriben.
// Los datos son ficheros JSON versionados en git: sobreviven a cualquier sesión,
// se pueden revisar con un diff y no dependen de ningún servicio externo.
import fs from 'node:fs';
import path from 'node:path';

export const BASE = path.resolve(path.dirname(new URL(import.meta.url).pathname));
export const DATOS = path.join(BASE, 'datos');
export const ESTADO = path.join(DATOS, 'estado.json');
export const ACTIVIDAD = path.join(DATOS, 'actividad.jsonl');

// Estados admitidos (sección 28.5 del encargo). Cualquier otro se rechaza.
export const ESTADOS = ['NO INICIADO', 'EN ANÁLISIS', 'AUDITADO', 'CON INCIDENCIAS', 'EN REPARACIÓN', 'REPARADO',
  'EN VALIDACIÓN', 'VALIDADO', 'BLOQUEADO POR DEPENDENCIA EXTERNA'];
export const GRAVEDADES = ['P0', 'P1', 'P2', 'P3'];
export const TIPOS_MENSAJE = ['informacion', 'decision', 'autorizacion', 'bloqueo', 'resultado', 'resumen'];

// Hora de Madrid en ISO legible (la del sello GG_BUILD de la app)
export function ahora() {
  const d = new Date();
  const p = new Intl.DateTimeFormat('sv-SE', {timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'}).format(d);
  return p.replace(' ', 'T');
}

export function cargarEstado() {
  return JSON.parse(fs.readFileSync(ESTADO, 'utf8'));
}
export function guardarEstado(e) {
  e.meta.actualizado = ahora();
  fs.writeFileSync(ESTADO, JSON.stringify(e, null, 1) + '\n');
}

export function registrarEvento({fase = '', modulo = '', accion, resultado = '', evidencia = '', estado = 'hecho'}) {
  fs.mkdirSync(DATOS, {recursive: true});
  const ev = {fecha: ahora(), fase, modulo, accion, resultado, evidencia, estado};
  fs.appendFileSync(ACTIVIDAD, JSON.stringify(ev) + '\n');
  return ev;
}

export function leerActividad() {
  if (!fs.existsSync(ACTIVIDAD)) return [];
  return fs.readFileSync(ACTIVIDAD, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
}

export function siguienteId(lista, prefijo) {
  const n = lista.map(x => +(String(x.id).match(/(\d+)$/) || [0, 0])[1]).reduce((a, b) => Math.max(a, b), 0);
  return prefijo + String(n + 1).padStart(3, '0');
}
