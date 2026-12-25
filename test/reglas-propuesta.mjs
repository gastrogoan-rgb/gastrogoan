// Las reglas PROPUESTAS (reglas/propuesta-plataforma-b1.json) no se aplican en ningún sitio: esta prueba exige que (1) sean las vigentes de la plataforma con SOLO los dos cambios
// de B1, (2) estén al día con su generador (tools/generar-propuesta-b1.mjs), (3) las tres copias vigentes sigan sin ellas (se pegan a mano, tras publicar la app) y (4) la
// app ya escriba `movedFrom`, que es lo que la regla exige: publicar la app primero es lo que permite pegar la regla sin romper el cambio de PIN de nadie.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
let ok = 0, mal = 0;
const caso = (n, f) => { try{ f(); console.log('✅ ' + n); ok++; }catch(e){ console.log('❌ ' + n + '\n     ⤷ ' + e.message); mal++; } };
const leer = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const vig = leer('reglas/reglas-de-la-plataforma.json'), prop = leer('reglas/propuesta-plataforma-b1.json');
const sinB1 = o => { const c = JSON.parse(JSON.stringify(o)); const a = c.rules.gastrogoan.ownerAuth.$authKey; delete a['.write']; delete a.businesses.$tenantId['.write']; return c; };
caso('La propuesta difiere de las vigentes SOLO en los dos `.write` de ownerAuth (B1)', () => { assert.deepEqual(sinB1(prop), sinB1(vig)); });
caso('La regla nueva exige `movedFrom` (texto) cuyo nodo exista y sea del MISMO usuario; mantiene admin y borrar', () => {
  const w = prop.rules.gastrogoan.ownerAuth.$authKey['.write'];
  for(const t of ["auth.token.email === 'gastrogoan@gmail.com'", '!newData.exists()', "newData.child('movedFrom').isString()", "child(newData.child('movedFrom').val()).child('user').val() === newData.child('user').val()", "ownerNames"]) assert.ok(w.includes(t), 'falta: ' + t);
  assert.ok(prop.rules.gastrogoan.ownerAuth.$authKey.businesses.$tenantId['.write'].includes("ownerAuth/'+$authKey+'/user').exists()"));
});
caso('Está generada con tools/generar-propuesta-b1.mjs (no editada a mano)', () => {
  const antes = fs.readFileSync('reglas/propuesta-plataforma-b1.json', 'utf8');
  execFileSync('node', ['tools/generar-propuesta-b1.mjs'], {stdio: 'pipe'});
  assert.equal(fs.readFileSync('reglas/propuesta-plataforma-b1.json', 'utf8'), antes);
});
caso('Ninguna copia VIGENTE de las reglas lleva ya `movedFrom` (no se aplican hasta que el dueño las pegue)', () => {
  for(const f of ['reglas/reglas-de-la-plataforma.json', 'reglas/reglas-de-cada-negocio.json', 'database.rules.propuesta.json', 'js/core.js']) assert.ok(!/movedFrom['"]?\)\.isString/.test(fs.readFileSync(f, 'utf8')), f);
});
caso('La app escribe `movedFrom` al cambiar el PIN (changeOwnerAccessPin)', () => {
  const s = fs.readFileSync('js/core.js', 'utf8'), i = s.indexOf('async function changeOwnerAccessPin');
  assert.ok(i > 0 && s.slice(i, i + 4000).includes('payload.movedFrom = login.authKey'));
});
caso('El archivo único (completa) junta las tres propuestas, ni una regla más, y está al día con su generador', () => {
  const f = 'reglas/propuesta-plataforma-completa.json', antes = fs.readFileSync(f, 'utf8');
  execFileSync('node', ['tools/generar-propuesta-completa.mjs'], {stdio: 'pipe'});
  assert.equal(fs.readFileSync(f, 'utf8'), antes);
  const c = leer(f).rules.gastrogoan, de = n => leer(`reglas/propuesta-plataforma-${n}.json`).rules.gastrogoan;
  assert.equal(c.ownerAuth.$authKey['.write'], de('b1').ownerAuth.$authKey['.write']);
  assert.equal(c.ownerByUid.$uid['.write'], de('email').ownerByUid.$uid['.write']);
  assert.equal(c.public.$publicId.info['.write'], de('candada').public.$publicId.info['.write']);
});
console.log(mal ? '\n❌ ' + mal + ' caso(s) fallaron' : '\n✅ Reglas propuestas: ' + ok + ' casos en orden');
process.exit(mal ? 1 : 0);
