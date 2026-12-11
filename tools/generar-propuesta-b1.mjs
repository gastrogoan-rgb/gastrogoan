/* Genera reglas/propuesta-plataforma-b1.json a partir de reglas/reglas-de-la-plataforma.json (las VIGENTES, que no se tocan).
   Cambios, y solo estos (los vigila test/reglas-propuesta.mjs):
     1. ownerAuth/$authKey .write: un nodo NUEVO creado por quien no es el administrador solo vale si declara de qué nodo viene
        (`movedFrom`, texto) y ese nodo existe y es del MISMO usuario. Para forjarlo hay que conocer el authKey vigente (derivado del PIN).
     2. ownerAuth/$authKey/businesses/$tenantId .write: solo si la cuenta ya existe con su `user` (antes se podía colgar un negocio de una
        ruta inventada que ni siquiera tenía cuenta).
   NO se aplica en producción: la pega el dueño tras publicar la app que escribe `movedFrom` (reglas/NOTAS.md, sección B1). */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = JSON.parse(fs.readFileSync(path.join(raiz, 'reglas/reglas-de-la-plataforma.json'), 'utf8'));
const oa = base.rules.gastrogoan.ownerAuth.$authKey;
const VIEJA = "(!data.exists() && newData.hasChild('user') && root.child('gastrogoan/ownerNames').child(newData.child('user').val()).exists())";
if(!oa['.write'].includes(VIEJA)) throw new Error('la regla vigente de ownerAuth ya no es la esperada: revisar este generador');
oa['.write'] = oa['.write'].replace(VIEJA,
  "(!data.exists() && newData.hasChild('user') && root.child('gastrogoan/ownerNames').child(newData.child('user').val()).exists()" +
  " && newData.child('movedFrom').isString() && newData.child('movedFrom').val().length >= 16 && newData.child('movedFrom').val().length <= 64" +
  " && root.child('gastrogoan/ownerAuth').child(newData.child('movedFrom').val()).child('user').val() === newData.child('user').val())");
const neg = oa.businesses.$tenantId;
neg['.write'] = neg['.write'].replace("auth != null && $authKey.length >= 16", "auth != null && $authKey.length >= 16 && root.child('gastrogoan/ownerAuth/'+$authKey+'/user').exists()");
fs.writeFileSync(path.join(raiz, 'reglas/propuesta-plataforma-b1.json'), JSON.stringify(base, null, 2) + '\n');
console.log('reglas/propuesta-plataforma-b1.json generado');
