// Copia de seguridad de la plataforma (plataforma-gastrogoan) con restauración PROBADA.
//
// Por qué existe (incidencia GG-007): la plataforma guarda licencias, cuentas de los
// dueños, reclamaciones de códigos y el registro del panel de admin. Si se pierde,
// ningún cliente puede entrar ni canjear, y no había ninguna copia automática.
//
// Coste: cero. Corre en GitHub Actions (.github/workflows/copia-plataforma.yml) con una
// cuenta de servicio de SOLO LECTURA de la base de datos. El repositorio es público, así
// que la copia se guarda CIFRADA (AES-256-GCM, clave derivada con scrypt de COPIA_CLAVE):
// sin esa clave, el fichero no sirve para nada.
//
// Órdenes:
//   descargar <dir>              baja la base entera (necesita PLATAFORMA_COPIA_SA = JSON de la cuenta de servicio)
//   resumen <json>               cifras sin datos personales (cuántos códigos, cuentas, etc.) y huella sha256
//   cifrar <json> <salida.enc>   necesita COPIA_CLAVE
//   descifrar <enc> <salida.json>
//   restaurar-prueba <json>      escribe la copia en el EMULADOR (FIREBASE_DATABASE_EMULATOR_HOST) y comprueba
//                                que lo que vuelve es idéntico. Se niega a escribir en otra cosa que no sea el emulador.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const DB_URL = 'https://plataforma-gastrogoan-default-rtdb.europe-west1.firebasedatabase.app';
const NS = 'plataforma-gastrogoan-default-rtdb';
const [orden, ...a] = process.argv.slice(2);
const fallar = m => { console.error('✗ ' + m); process.exit(1); };

// JSON canónico (claves ordenadas): dos copias con el mismo contenido dan la misma huella
function canonico(v) {
  if (Array.isArray(v)) return '[' + v.map(canonico).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonico(v[k])).join(',') + '}';
  return JSON.stringify(v);
}
const huella = v => crypto.createHash('sha256').update(canonico(v)).digest('hex');

async function tokenDeServicio() {
  const raw = process.env.PLATAFORMA_COPIA_SA;
  if (!raw) fallar('Falta PLATAFORMA_COPIA_SA (JSON de la cuenta de servicio de solo lectura).');
  const sa = JSON.parse(raw);
  const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');
  const ahora = Math.floor(Date.now() / 1000);
  const cuerpo = b64({alg: 'RS256', typ: 'JWT'}) + '.' + b64({iss: sa.client_email, aud: 'https://oauth2.googleapis.com/token', iat: ahora, exp: ahora + 3000,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email'});
  const firma = crypto.createSign('RSA-SHA256').update(cuerpo).sign(sa.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {method: 'POST', headers: {'content-type': 'application/x-www-form-urlencoded'},
    body: new URLSearchParams({grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: cuerpo + '.' + firma})});
  const j = await r.json();
  if (!j.access_token) fallar('Google no dio token: ' + (j.error_description || j.error || r.status));
  return j.access_token;
}

function resumen(datos) {
  const g = datos?.gastrogoan || {};
  const n = o => (o && typeof o === 'object') ? Object.keys(o).length : 0;
  return {
    huella: huella(datos), bytes: Buffer.byteLength(JSON.stringify(datos)),
    nodos: {issuedCodes: n(g.issuedCodes), codeClaims: n(g.codeClaims), ownerNames: n(g.ownerNames), ownerAuth: n(g.ownerAuth),
      tenantLookup: n(g.tenantLookup), publicLookup: n(g.publicLookup), adminSalesLog: n(g.adminSalesLog), tenants: n(g.tenants), public: n(g.public)},
  };
}

function cifrar(texto, clave) {
  const sal = crypto.randomBytes(16), iv = crypto.randomBytes(12);
  const k = crypto.scryptSync(clave, sal, 32, {N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024});
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  // GGC2: se comprime ANTES de cifrar (lo cifrado ya no se puede comprimir). El JSON baja de ~75 MB a pocos MB.
  const cuerpo = Buffer.concat([c.update(zlib.gzipSync(Buffer.from(texto, 'utf8'), {level: 9})), c.final()]);
  return Buffer.concat([Buffer.from('GGC2'), sal, iv, c.getAuthTag(), cuerpo]);
}
function descifrar(buf, clave) {
  const version = buf.subarray(0, 4).toString();
  if (version !== 'GGC1' && version !== 'GGC2') fallar('No es una copia de GastroGoan (cabecera GGC1/GGC2)');
  const sal = buf.subarray(4, 20), iv = buf.subarray(20, 32), tag = buf.subarray(32, 48);
  const k = crypto.scryptSync(clave, sal, 32, {N: 1 << 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024});
  const d = crypto.createDecipheriv('aes-256-gcm', k, iv); d.setAuthTag(tag);
  try { const plano = Buffer.concat([d.update(buf.subarray(48)), d.final()]); return (version === 'GGC2' ? zlib.gunzipSync(plano) : plano).toString('utf8'); }
  catch { fallar('No se puede descifrar: la clave no es la de esta copia o el fichero está dañado.'); }
}
const clave = () => { const c = process.env.COPIA_CLAVE; if (!c || c.length < 16) fallar('COPIA_CLAVE falta o tiene menos de 16 caracteres.'); return c; };

switch (orden) {
  case 'descargar': {
    const dir = a[0] || '.'; fs.mkdirSync(dir, {recursive: true});
    const tok = await tokenDeServicio();
    const r = await fetch(`${DB_URL}/.json`, {headers: {authorization: 'Bearer ' + tok}});
    if (!r.ok) fallar(`La base contestó ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const datos = await r.json();
    if (!datos || !datos.gastrogoan) fallar('La copia vino vacía o sin el nodo gastrogoan: NO se da por buena.');
    fs.writeFileSync(path.join(dir, 'plataforma.json'), JSON.stringify(datos));
    const res = {fecha: new Date().toISOString(), ...resumen(datos)};
    fs.writeFileSync(path.join(dir, 'resumen.json'), JSON.stringify(res, null, 1));
    console.log('✓ descargada', JSON.stringify(res.nodos), res.bytes, 'bytes');
    break;
  }
  case 'resumen': console.log(JSON.stringify(resumen(JSON.parse(fs.readFileSync(a[0], 'utf8'))), null, 1)); break;
  case 'cifrar': fs.writeFileSync(a[1], cifrar(fs.readFileSync(a[0], 'utf8'), clave())); console.log('✓ cifrada', a[1]); break;
  case 'descifrar': fs.writeFileSync(a[1], descifrar(fs.readFileSync(a[0]), clave())); console.log('✓ descifrada', a[1]); break;
  case 'restaurar-prueba': {
    const host = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
    // Salvaguarda: esta orden ESCRIBE la base entera. Solo contra un emulador local.
    if (!host || !/^(127\.0\.0\.1|localhost|0\.0\.0\.0):\d+$/.test(host)) fallar('Solo se restaura contra el emulador local (FIREBASE_DATABASE_EMULATOR_HOST=127.0.0.1:puerto).');
    const datos = JSON.parse(fs.readFileSync(a[0], 'utf8'));
    const base = `http://${host}/.json?ns=${NS}`;
    const cab = {authorization: 'Bearer owner', 'content-type': 'application/json'};
    let r = await fetch(base, {method: 'PUT', headers: cab, body: JSON.stringify(datos)});
    if (!r.ok) fallar('El emulador rechazó la restauración: ' + r.status + ' ' + (await r.text()).slice(0, 200));
    r = await fetch(base, {headers: cab});
    const vuelta = await r.json();
    const h1 = huella(datos), h2 = huella(vuelta);
    // Firebase no guarda vacíos ({}, [], null): se comparan quitándolos de los dos lados.
    const sinVacios = v => { if (v && typeof v === 'object') { const o = Array.isArray(v) ? [] : {}; for (const [k, x] of Object.entries(v)) { const y = sinVacios(x); if (y !== undefined && !(y && typeof y === 'object' && !Object.keys(y).length)) o[k] = y; } return Object.keys(o).length ? o : undefined; } return v === null ? undefined : v; };
    const iguales = huella(sinVacios(datos)) === huella(sinVacios(vuelta));
    const res = {restaurada: iguales, huellaCopia: h1, huellaRestaurada: h2, nodos: resumen(vuelta).nodos};
    console.log(JSON.stringify(res, null, 1));
    if (!iguales) fallar('Lo restaurado NO coincide con la copia.');
    console.log('✓ restauración comprobada: idéntica');
    break;
  }
  default: console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter(l => l.startsWith('//')).map(l => l.slice(3)).join('\n'));
}
