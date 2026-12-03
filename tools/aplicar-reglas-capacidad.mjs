// Inserta en las TRES copias de las reglas (más las incrustadas en js/core.js) los nodos de la capacidad del propietario (C1 sin correo, 3/12):
//   owners/$uid, ownerKeys/$k y cifrado (la clave pública de cifrado de solicitudes, que sale de `info` para que SOLO el propietario pueda escribirla).
// Idempotente. NO publica nada en Firebase: las reglas las pega el dueño. Diseño: ingenieria/docs/DISENO_REGLAS_Y_IDENTIDAD.md. Prueba: test/emulador/run-capacidad-dueno.sh.
import fs from 'node:fs';
const P = "'gastrogoan/public/'+$publicId";
const largo = '$publicId.length >= 4 && $publicId.length <= 30';
export const NODOS = {
  ownerKeys: {'$k': {'.write': `auth != null && ${largo} && $k.length >= 32 && $k.length <= 128 && (!root.child(${P}+'/owners').exists() || root.child(${P}+'/owners/'+auth.uid).exists())`, '.validate': 'newData.val() === true'}},
  owners: {'$uid': {'.write': `auth != null && ${largo} && auth.uid === $uid && root.child(${P}+'/ownerKeys/'+newData.child('k').val()).exists()`, '.validate': "newData.hasChild('k') && newData.child('k').isString() && newData.child('k').val().length >= 32"}},
  cifrado: {'.read': 'auth != null', '.write': `auth != null && ${largo} && (!root.child(${P}+'/owners').exists() || root.child(${P}+'/owners/'+auth.uid).exists())`, '.validate': "newData.hasChild('reqPub')"}
};
export function aplicar(obj){ const pub = obj.rules.gastrogoan.public.$publicId; Object.assign(pub, NODOS); return obj; }
const JSONS = ['reglas/reglas-de-cada-negocio.json', 'reglas/reglas-de-la-plataforma.json', 'database.rules.propuesta.json'];
if(process.argv[1] && process.argv[1].endsWith('aplicar-reglas-capacidad.mjs')){
  for(const f of JSONS){ const o = JSON.parse(fs.readFileSync(f, 'utf8')); fs.writeFileSync(f, JSON.stringify(aplicar(o), null, 2) + '\n'); console.log('reglas →', f); }
  const core = fs.readFileSync('js/core.js', 'utf8'); const marca = 'const FIREBASE_RULES_JSON = `'; const d = core.indexOf(marca), h = core.indexOf('`;', d);
  const nuevo = JSON.stringify(aplicar(JSON.parse(core.slice(d + marca.length, h))), null, 2);
  fs.writeFileSync('js/core.js', core.slice(0, d + marca.length) + nuevo + core.slice(h)); console.log('reglas → js/core.js (FIREBASE_RULES_JSON)');
}
