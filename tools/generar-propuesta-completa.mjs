// Genera reglas/propuesta-plataforma-completa.json = las reglas VIGENTES de la plataforma + las TRES propuestas (B1, candada y email) en un solo archivo, para pegar
// una vez y no tres. Cada propuesta sigue teniendo su generador y su fichero; aquí solo se juntan: si dos tocaran la misma regla, se para y lo dice.
// ⚠️ PROPUESTA: la pega el dueño a mano unos 7 días después de publicar la app (los aparatos con la versión vieja no escriben `movedFrom`). Ver reglas/NOTAS.md.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'reglas');
const leer = f => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
const plano = (o, p = [], out = new Map()) => { for(const [k, v] of Object.entries(o)) (v && typeof v === 'object') ? plano(v, [...p, k], out) : out.set(JSON.stringify([...p, k]), v); return out; };
const base = leer('reglas-de-la-plataforma.json'), pb = plano(base), puesto = new Map();
for(const nombre of ['b1', 'candada', 'email']){
  const pp = plano(leer(`propuesta-plataforma-${nombre}.json`));
  for(const k of new Set([...pb.keys(), ...pp.keys()])){
    if(pb.get(k) === pp.get(k)) continue;
    if(!pp.has(k)) throw new Error(`${nombre} quita ${k}: no se junta solo`);
    if(puesto.has(k)) throw new Error(`${nombre} y ${puesto.get(k)} tocan la misma regla: ${k}`);
    puesto.set(k, nombre);
    const ruta = JSON.parse(k), fin = ruta.pop(); let n = base; for(const r of ruta) n = n[r] = n[r] || {};
    n[fin] = pp.get(k);
  }
}
fs.writeFileSync(path.join(dir, 'propuesta-plataforma-completa.json'), JSON.stringify(base, null, 2) + '\n');
console.log(`reglas/propuesta-plataforma-completa.json: ${puesto.size} reglas cambiadas (${[...puesto.values()].join(', ')})`);
