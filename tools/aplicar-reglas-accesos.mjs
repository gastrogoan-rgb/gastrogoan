// La PUERTA del negocio (26/12), DORMIDA: nodo `accesos/{tenantId}` y la condición en `tenants/{tenantId}`. Mientras nadie ponga `accesos/{id}/activo = true` (la app de hoy
// no lo hace) todo funciona EXACTAMENTE igual que antes. Va ya en las reglas que cada cliente pega en su alta para que, cuando la app la use, nadie tenga que volver a pegar nada.
//   claves/{k} = 'propietario' | 'empleado'   (k = huella larga que solo conoce quien entra con su PIN; nadie puede leerlas)
//   aparatos/{uid} = {k}                       (un aparato se da de alta presentando una clave que existe)
//   activo = true                              (solo un propietario dado de alta: a partir de ahí, sin clave viva no se lee ni se escribe el negocio)
// Borrar una clave echa AL MOMENTO a todos los aparatos que entraron con ella (un empleado que se va). Vuelta atrás desde la consola de Firebase: borrar `accesos/{tenantId}`.
// Idempotente. NO publica nada en Firebase. Prueba: bash test/emulador/run-puerta-negocio.sh.
import fs from 'node:fs';
const A = "'gastrogoan/accesos/'+$tenantId", R = s => `root.child(${A}+'${s}')`;
const largo = '$tenantId.length >= 4 && $tenantId.length <= 60';
const miClave = `root.child(${A}+'/claves/'+root.child(${A}+'/aparatos/'+auth.uid+'/k').val())`;
const dado = `root.child(${A}+'/aparatos/'+auth.uid).exists()`;
const soyPropietario = `${dado} && ${miClave}.val() === 'propietario'`;
const puerta = `(${R('/activo')}.val() !== true || (${dado} && ${miClave}.exists()))`;
export function aplicar(o){
  const g = o.rules.gastrogoan, t = g.tenants.$tenantId;
  t['.read'] = t['.write'] = `auth != null && ${largo} && ${puerta}`;
  g.accesos = {$tenantId: {
    claves: {$k: {
      '.write': `auth != null && ${largo} && $k.length >= 32 && $k.length <= 128 && ((!${R('/claves')}.exists() && newData.val() === 'propietario') || (${soyPropietario}))`,
      '.validate': "newData.val() === 'propietario' || newData.val() === 'empleado'"}},
    aparatos: {$uid: {
      '.write': `auth != null && ${largo} && ((auth.uid === $uid && newData.child('k').isString() && newData.child('k').val().length >= 32 && root.child(${A}+'/claves/'+newData.child('k').val()).exists()) || (!newData.exists() && ${soyPropietario}))`,
      '.validate': "newData.hasChild('k')", $otro: {'.validate': "$otro === 'k'"}}},
    activo: {'.read': 'auth != null', '.write': `auth != null && ${largo} && ${soyPropietario}`, '.validate': 'newData.isBoolean()'},
  }};
  return o;
}
if(process.argv[1] && process.argv[1].endsWith('aplicar-reglas-accesos.mjs')){
  const f = 'reglas/reglas-de-cada-negocio.json';
  fs.writeFileSync(f, JSON.stringify(aplicar(JSON.parse(fs.readFileSync(f, 'utf8'))), null, 2) + '\n');
  const core = fs.readFileSync('js/core.js', 'utf8'), marca = 'const FIREBASE_RULES_JSON = `', d = core.indexOf(marca), h = core.indexOf('`;', d);
  fs.writeFileSync('js/core.js', core.slice(0, d + marca.length) + JSON.stringify(aplicar(JSON.parse(core.slice(d + marca.length, h))), null, 2) + core.slice(h));
  console.log('reglas → ' + f + ' y js/core.js (FIREBASE_RULES_JSON)');
}
