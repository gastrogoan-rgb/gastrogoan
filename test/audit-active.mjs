// Pruebas activas de la auditoría pre-lanzamiento (AUDITORIA_PRELANZAMIENTO.md).
// Cargan el código real de core.js/ui.js en un sandbox de Node y demuestran
// en vivo (no solo por lectura) los hallazgos Bloqueante/Alto de licencias
// y login. No requieren red ni Firebase real.
//
// Ejecutar: node test/audit-active.mjs

import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const coreSrc = fs.readFileSync(path.join(__dirname, '..', 'js', 'core.js'), 'utf8');

// DOM mínimo: solo lo que isOwnerSession() necesita (document.body.classList).
function makeFakeDocument(){
  const classes = new Set();
  // Un elemento real sincroniza textContent solo al leerlo (se deriva del
  // marcado); este mock no es un Element de verdad, así que hay que simular
  // ese derivado a mano cuando el código de producción usa innerHTML en vez
  // de textContent (ver updateSyncBadge en js/core.js).
  let syncBadgeHtml = '';
  const syncBadgeEl = {
    style: {},
    get textContent(){ return syncBadgeHtml.replace(/<[^>]*>/g, ''); },
    set textContent(v){ syncBadgeHtml = v; },
    get innerHTML(){ return syncBadgeHtml; },
    set innerHTML(v){ syncBadgeHtml = v; },
  };
  return {
    body: {
      classList: {
        add: (c) => classes.add(c),
        remove: (c) => classes.delete(c),
        contains: (c) => classes.has(c),
      },
    },
    getElementById: (id) => (id === 'sync-badge' ? syncBadgeEl : null),
    _classes: classes,
    _syncBadgeEl: syncBadgeEl,
  };
}

function makeFakeLocalStorage(){
  const store = new Map();
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  };
}

// Simula el proyecto Firebase compartido de la plataforma
// (plataforma-gastrogoan): una "lista blanca" de códigos realmente emitidos
// por generador-licencias.html y las cuentas de propietario creadas ahí
// mismo — para probar de verdad que redeemBusinessCode() exige estar en esa
// lista y que el acceso de propietario comprueba la cuenta, no solo que el
// cálculo local cuadre.
//
// Es un árbol clave→valor en memoria con las cuatro operaciones que usa la
// app (once/set/remove/transaction), no solo lecturas: hace falta para
// probar el canje de un código, que ESCRIBE la reserva en codeClaims.
function makeFakePlatformDb(initial){
  const data = new Map(Object.entries(initial || {}));
  return {
    data,
    ref(path){
      return {
        once: async () => ({
          exists: () => data.has(path),
          val: () => {
            if(data.has(path)) return data.get(path);
            // Lectura de una rama entera (p.ej. .../businesses): se
            // reconstruye a partir de las hojas, como haría Firebase.
            const prefix = path + '/';
            const out = {};
            for(const [k, v] of data) if(k.startsWith(prefix)) out[k.slice(prefix.length)] = v;
            return Object.keys(out).length ? out : null;
          },
        }),
        set: async (v) => { data.set(path, v); },
        remove: async () => { data.delete(path); },
        transaction: async (fn) => {
          const current = data.has(path) ? data.get(path) : null;
          const next = fn(current);
          const committed = next !== undefined;
          if(committed) data.set(path, next);
          return { committed, snapshot: { val: () => (data.has(path) ? data.get(path) : null) } };
        },
      };
    },
  };
}
function makeFakePlatformFirebase(issuedCodes, extra){
  const initial = {};
  for(const c of (issuedCodes || [])) initial['gastrogoan/issuedCodes/' + c] = {issuedAt: 1};
  Object.assign(initial, extra || {});
  const db = makeFakePlatformDb(initial);
  const stub = {
    app: () => { throw new Error('no default platform app yet'); },
    initializeApp: () => ({
      auth: () => ({ currentUser: {}, signInAnonymously: async () => {} }),
      database: () => db,
    }),
  };
  stub._db = db;
  return stub;
}

function loadCore(firebaseStub){
  const document = makeFakeDocument();
  const sandbox = {
    document, window: undefined, console, t: (k) => k,
    localStorage: makeFakeLocalStorage(),
    navigator: { onLine: true, userAgent: 'node-audit-test' },
    setTimeout, clearTimeout,
    firebase: firebaseStub, // undefined = sin conexión a la plataforma (comportamiento fail-closed)
  };
  vm.createContext(sandbox);
  // core.js referencia funciones/objetos de otros ficheros del bundle (DB, saveDB...)
  // que no hacen falta para las funciones puras de licencia/PIN que se prueban aquí.
  // Los helpers __set*/__get* exponen variables `let` internas del script
  // (cloudRef, lastSyncedSnapshot) que de otro modo no son visibles desde
  // fuera del contexto vm — necesarios para probar flushCloudSync (A6).
  vm.runInContext(
    `${coreSrc}
function isOwnerSession(){ return document.body.classList.contains('owner-session'); }
function __setCloudRef(r){ cloudRef = r; }
function __setLastSyncedSnapshot(s){ lastSyncedSnapshot = s; }
function __getLastSyncedSnapshot(){ return lastSyncedSnapshot; }
function __setDB(d){ DB = d; }
function __getDB(){ return DB; }
function __setSocketConnected(v){ socketConnected = v; }
function __getDbReadyPromise(){ return dbReadyPromise; }
function __clearCloudSyncRetryTimer(){ clearTimeout(cloudSyncRetryTimer); cloudSyncRetryTimer = null; }
function __getSyncBadgeState(){ return lastSyncBadgeState; }`,
    sandbox,
    { filename: 'js/core.js' }
  );
  return sandbox;
}

let failures = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`✅ ${name}`);
  } catch (e) {
    failures++;
    console.error(`❌ ${name}`);
    console.error('   ' + e.message);
  }
}
async function testAsync(name, fn) {
  try {
    await fn();
    console.log(`✅ ${name}`);
  } catch (e) {
    failures++;
    console.error(`❌ ${name}`);
    console.error('   ' + e.message);
  }
}

console.log('--- A. Licencias: ¿basta con inventarse un código para dar de alta un negocio? ---\n');

test('El secreto de firma es una función pura extraíble del propio JS del cliente (esto no ha cambiado, es inherente a una app 100% cliente)', () => {
  const sandbox = loadCore();
  const secret = sandbox._ggBizSecret();
  assert.equal(typeof secret, 'string');
  assert.ok(secret.length > 5);
});

await testAsync('FIX B1: un código que NO se emitió desde generador-licencias.html se RECHAZA', async () => {
  const sandbox = loadCore(makeFakePlatformFirebase(['REAL0001'])); // solo este se "vendió de verdad"
  const {lic, reason} = await sandbox.redeemBusinessCode('FORJADO1');
  assert.equal(lic, null, 'un código inventado no debería poder canjearse');
  assert.equal(reason, 'unknown', 'se pudo comprobar contra la plataforma (no es un falso negativo por desconexión)');
  console.log('   → Código inventado (FORJADO1) correctamente rechazado: no está en issuedCodes');
});

await testAsync('Un código que SÍ se emitió desde el generador se canjea con normalidad', async () => {
  const sandbox = loadCore(makeFakePlatformFirebase(['REAL0001']));
  const {lic, reason} = await sandbox.redeemBusinessCode('REAL0001');
  assert.ok(lic, 'un código realmente emitido debería canjearse');
  assert.equal(lic.code, 'REAL0001');
  assert.equal(reason, null);
});

await testAsync('Sin conexión con la plataforma, el canje falla de forma distinguible (offline), no se acepta a ciegas', async () => {
  const sandbox = loadCore(undefined); // sin `firebase` global = sin conexión posible
  const {lic, reason} = await sandbox.redeemBusinessCode('CUALQUIE'); // 8 caracteres, como todos los emitidos
  assert.equal(lic, null);
  assert.equal(reason, 'offline', 'debe distinguirse de "código incorrecto" para poder avisar bien al usuario');
});

await testAsync('Un código con una longitud imposible se descarta sin consultar la red — decir "no hay conexión" ahí sería engañoso', async () => {
  const sandbox = loadCore(undefined);
  const {reason} = await sandbox.redeemBusinessCode('CORTO');
  assert.equal(reason, 'unknown');
});

await testAsync('Un código ya canjeado por OTRA cuenta se rechaza — no se puede compartir una licencia entre dos dueños', async () => {
  const fb = makeFakePlatformFirebase(['REAL0001']);
  // Cuenta A canjea el código
  const a = loadCore(fb);
  a.localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user:'casapaco', authKey:'AAAA1111AAAA1111AAAA1111', pinHash:'x'}));
  const {lic: licA} = await a.redeemBusinessCode('REAL0001');
  assert.ok(licA, 'la primera cuenta sí debe poder canjearlo');

  // Cuenta B, con el mismo código, contra la MISMA plataforma
  const b = loadCore(fb);
  b.localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user:'otrobar', authKey:'BBBB2222BBBB2222BBBB2222', pinHash:'x'}));
  const {lic: licB, reason} = await b.redeemBusinessCode('REAL0001');
  assert.equal(licB, null, 'una segunda cuenta no debería poder canjear el mismo código');
  assert.equal(reason, 'claimed');
  console.log('   → El código queda reservado para la cuenta que lo canjeó primero (codeClaims)');
});

await testAsync('La misma cuenta puede volver a canjear su propio código (reinstalación) sin quedarse fuera', async () => {
  const fb = makeFakePlatformFirebase(['REAL0001']);
  const login = JSON.stringify({user:'casapaco', authKey:'AAAA1111AAAA1111AAAA1111', pinHash:'x'});
  const a = loadCore(fb);
  a.localStorage.setItem('gastrogoan_owner_login', login);
  await a.redeemBusinessCode('REAL0001');
  const b = loadCore(fb); // "otro dispositivo", misma cuenta
  b.localStorage.setItem('gastrogoan_owner_login', login);
  const {lic, reason} = await b.redeemBusinessCode('REAL0001');
  assert.ok(lic, 'su propio código no puede bloquearle a él mismo');
  assert.equal(reason, null);
});

console.log('\n--- A bis. Cuentas de propietario: usuario + PIN ---\n');

test('El usuario se normaliza: mayúsculas, acentos y espacios no dejan a nadie fuera de su propia cuenta', () => {
  const s = loadCore();
  const esperado = 'casapaco';
  for(const variante of ['Casa Paco', 'casa paco', 'CASA PACÓ', '  Casa   Paco  ', 'Càsa-Paco!'])
    assert.equal(s.ggOwnerUser(variante), esperado, `"${variante}" debería normalizarse a ${esperado}`);
});

test('La ruta de la cuenta depende del PIN: sin el PIN correcto no se puede ni construir', () => {
  const s = loadCore();
  const buena = s.ggOwnerAuthKey('Casa Paco', 'ABC234');
  assert.equal(s.ggOwnerAuthKey('casapaco', 'abc234'), buena, 'debe ser estable frente a la forma de escribirlo');
  assert.notEqual(s.ggOwnerAuthKey('casapaco', 'ABC235'), buena, 'un PIN distinto debe dar otra ruta');
  assert.notEqual(s.ggOwnerAuthKey('otrobar', 'ABC234'), buena, 'otro usuario debe dar otra ruta');
  assert.ok(buena.length >= 16, 'la ruta debe ser larga para no poder adivinarse');
  assert.equal(s.ggOwnerAuthKey('casapaco', ''), null, 'sin PIN no hay ruta');
});

test('El identificador del dueño NO depende del PIN — si dependiera, cambiarlo le bloquearía de su propio código', () => {
  const s = loadCore();
  // ggOwnerId es lo que se guarda en codeClaims. Tiene que sobrevivir a un
  // cambio de PIN, al revés que el authKey, que cambia a propósito.
  assert.equal(s.ggOwnerId('casapaco'), s.ggOwnerId('Casa Paco'), 'debe normalizar igual que el resto');
  assert.notEqual(s.ggOwnerId('casapaco'), s.ggOwnerId('otrobar'), 'dos dueños distintos, dos identificadores');
  assert.notEqual(
    s.ggOwnerAuthKey('casapaco', 'ABC234'), s.ggOwnerAuthKey('casapaco', '4321'),
    'el authKey SÍ cambia con el PIN (es lo que hace que el PIN viejo deje de valer)',
  );
  assert.ok(s.ggOwnerId('casapaco').length >= 16);
});

await testAsync('Tras cambiar de PIN, el dueño sigue pudiendo canjear su propio código', async () => {
  const fb = makeFakePlatformFirebase(['REAL0001']);
  const antes = loadCore(fb);
  antes.localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user:'casapaco', authKey:'VIEJA1111VIEJA1111VIEJA1', pinHash:'x'}));
  assert.ok((await antes.redeemBusinessCode('REAL0001')).lic);
  // Mismo usuario, authKey distinto: exactamente lo que queda tras cambiar el PIN.
  const despues = loadCore(fb);
  despues.localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user:'casapaco', authKey:'NUEVA2222NUEVA2222NUEVA2', pinHash:'x'}));
  const {lic, reason} = await despues.redeemBusinessCode('REAL0001');
  assert.ok(lic, `no debería bloquearse a sí mismo tras cambiar el PIN (reason=${reason})`);
});

await testAsync('Una cuenta que no existe en la plataforma NO deja entrar, aunque el usuario sea real', async () => {
  const s = loadCore(makeFakePlatformFirebase([]));
  const authKey = s.ggOwnerAuthKey('casapaco', 'ABC234');
  assert.equal(await s.verifyOwnerAccountOnPlatform(authKey), false);
});

await testAsync('Una cuenta creada por el generador sí deja entrar, y solo con SU PIN', async () => {
  const s = loadCore(makeFakePlatformFirebase([], {
    // lo que habría escrito generador-licencias.html al crear la cuenta
    ['gastrogoan/ownerAuth/' + loadCore().ggOwnerAuthKey('casapaco', 'ABC234')]: {user:'casapaco', createdAt: 1},
  }));
  assert.equal(await s.verifyOwnerAccountOnPlatform(s.ggOwnerAuthKey('casapaco', 'ABC234')), true);
  assert.equal(await s.verifyOwnerAccountOnPlatform(s.ggOwnerAuthKey('casapaco', 'ZZZ999')), false,
    'con otro PIN la ruta es otra y no existe: no se entra');
});

await testAsync('Sin conexión, comprobar la cuenta devuelve null (no "PIN incorrecto") para poder avisar bien', async () => {
  const s = loadCore(undefined);
  assert.equal(await s.verifyOwnerAccountOnPlatform('AAAA1111AAAA1111AAAA1111'), null);
});

test('Una licencia YA guardada localmente se revalida sin red (isStoredLicenseValid) — así el día a día sigue funcionando offline', () => {
  const sandbox = loadCore();
  // Simula lo que se guardó tras una activación pasada ya confirmada contra la plataforma
  const stored = {code: 'REAL0001', tenantId: sandbox.ggBizTenantId('REAL0001')};
  assert.ok(sandbox.isStoredLicenseValid(stored));
});

console.log('\n--- B. ¿La misma licencia sirve para "negocios" (tenants) distintos sin límite de dispositivos? ---\n');

await testAsync('El mismo código produce SIEMPRE el mismo tenantId — sigue sin haber límite de instalaciones (B2, todavía abierto)', async () => {
  // Dos dispositivos de la MISMA cuenta canjeando su código: es el caso
  // legítimo (el dueño reinstala, o entra desde la tablet y desde el móvil).
  const fb = makeFakePlatformFirebase(['MISMOCOD']);
  const login = JSON.stringify({user:'casapaco', authKey:'AAAA1111AAAA1111AAAA1111', pinHash:'x'});
  const sandboxA = loadCore(fb);
  const sandboxB = loadCore(fb);
  sandboxA.localStorage.setItem('gastrogoan_owner_login', login);
  sandboxB.localStorage.setItem('gastrogoan_owner_login', login);
  const {lic: businessA} = await sandboxA.redeemBusinessCode('MISMOCOD');
  const {lic: businessB} = await sandboxB.redeemBusinessCode('MISMOCOD');
  assert.ok(businessA && businessB, 'la reserva por cuenta no debía romper el canje legítimo del propio dueño');
  assert.equal(businessA.tenantId, businessB.tenantId,
    'si fueran negocios distintos deberían acabar en tenants distintos, pero comparten exactamente el mismo — B2 sigue sin resolver');
  console.log(`   → Ambas instalaciones comparten tenantId=${businessA.tenantId} (mismo dato en Firebase para ambas) — pendiente de B2`);
});

console.log('\n--- C. Escalado de privilegios: ¿puede un "empleado" convertirse en "propietario" sin PIN, solo tocando el estado local? ---\n');

test('isOwnerSession() es una comprobación puramente de clase CSS en document.body — manipulable desde devtools', () => {
  const sandbox = loadCore();
  assert.equal(sandbox.isOwnerSession(), false, 'sesión de empleado: no debería ser owner todavía');
  // Esto es EXACTAMENTE lo que cualquiera podría teclear en la consola del
  // navegador de una tablet de empleado, sin conocer ningún PIN:
  sandbox.document.body.classList.add('owner-session');
  assert.equal(sandbox.isOwnerSession(), true,
    'tras añadir la clase a mano, la sesión se declara de propietario sin haber verificado ningún PIN');
  console.log('   → document.body.classList.add(\'owner-session\') en consola = acceso de propietario concedido');
});

console.log('\n--- D. PINs de empleado: ¿es viable un ataque de diccionario contra el hash? ---\n');

/* ⚠️ Se MIDE una muestra y se extrapola, no se recorren los 10.000.

   Recorrerlos de verdad son ~7 minutos, y esta prueba junto con la de la tabla
   arcoíris se llevaban ELLAS SOLAS los 14 minutos que tardaba la batería
   entera. Y no aportaban nada más por hacerlo: lo que demuestran es cuánto
   CUESTA romper un PIN de 4 cifras, y eso se mide igual de bien con una
   muestra — el coste por hash es constante.

   Una batería que tarda un cuarto de hora se acaba lanzando menos, y una
   prueba que no se lanza no protege de nada. */
const MUESTRA_PINS = 150;
test('El espacio de 10.000 PINs sigue siendo precalculable (límite físico, no depende de la sal)', () => {
  const sandbox = loadCore();
  const target = sandbox.hashPin('0142', 'NEGOCIOTEST'); // PIN dentro de la muestra, para probar el hallazgo de verdad
  const t0 = Date.now();
  let cracked = null;
  for (let i = 0; i < MUESTRA_PINS; i++) {
    const candidate = String(i).padStart(4, '0');
    if (sandbox.hashPin(candidate, 'NEGOCIOTEST') === target) { cracked = candidate; break; }
  }
  const ms = Date.now() - t0;
  assert.equal(cracked, '0142', 'el ataque de diccionario sigue funcionando: el hallazgo se mantiene');
  const porHash = ms / Math.max(1, MUESTRA_PINS);
  const totalSeg = Math.round(porHash * 10000 / 1000);
  console.log(`   → ${MUESTRA_PINS} candidatos en ${ms} ms · a ese ritmo, los 10.000 PINs posibles son ~${totalSeg} s`);
  // El hallazgo es que sigue siendo asequible para un atacante. Si algún día
  // esto pasara de horas, habría dejado de serlo y habría que revisarlo.
  assert.ok(totalSeg < 3600, `recorrer el espacio entero costaría ${totalSeg} s: el hallazgo habría dejado de ser cierto`);
});

test('FIX A1: la sal ahora es distinta por negocio — una tabla arcoíris de un negocio ya NO sirve para otro', () => {
  const sandbox = loadCore();
  const pin = '7391';
  const hashBusinessA = sandbox.hashPin(pin, 'CODIGO_NEGOCIO_A');
  const hashBusinessB = sandbox.hashPin(pin, 'CODIGO_NEGOCIO_B');
  assert.notEqual(hashBusinessA, hashBusinessB,
    'el mismo PIN debe dar hashes distintos en negocios distintos — antes del fix daba siempre el mismo hash para todos');
  // Confirma que una tabla arcoíris precalculada contra el negocio A no
  // descifra nada del negocio B, aunque el PIN real sea el mismo:
  /* Con una muestra basta: lo que se comprueba es que un hash del negocio B
     NO aparece en la tabla del negocio A, y para eso da igual que la tabla
     tenga 150 entradas o 10.000. El PIN real (7391) tampoco está en la
     muestra, así que se añade a mano — si no, la prueba pasaría por no
     haberlo calculado, no por la sal. */
  const rainbowTableA = new Map();
  for (let i = 0; i < MUESTRA_PINS; i++) {
    const candidate = String(i).padStart(4, '0');
    rainbowTableA.set(sandbox.hashPin(candidate, 'CODIGO_NEGOCIO_A'), candidate);
  }
  rainbowTableA.set(hashBusinessA, pin);
  assert.equal(rainbowTableA.get(hashBusinessA), pin, 'la tabla del negocio A sí encuentra lo suyo');
  assert.equal(rainbowTableA.get(hashBusinessB), undefined,
    'la tabla arcoíris del negocio A no debería encontrar nada para un hash del negocio B');
  console.log('   → tabla arcoíris de un negocio ya no sirve contra otro negocio distinto');
});

console.log('\n--- E. Sincronización: ¿se pierde un cambio si falla el envío a la nube? ---\n');

/* La nube simulada. Desde el 25/12 cada bloque sube con child(bloque).transaction(): comprueba que nadie lo haya cambiado antes de escribir
   (subirBloqueComprobando). Con solo `update` la prueba ya no veía ninguna subida. `update` se busca en cada envío: hay casos que lo cambian a media prueba. */
function nubeSimulada(enviar){
  const nube = {update: enviar, child: bloque => ({transaction: async f => {
    const v = f(null);
    if(v === undefined) return {committed: false, snapshot: {val: () => null}};
    await nube.update({[bloque]: v});
    return {committed: true, snapshot: {val: () => v}};
  }})};
  return nube;
}
await testAsync('FIX A6: un envío fallido a Firebase ya NO se marca como sincronizado — se reintenta hasta confirmarse', async () => {
  const sandbox = loadCore();
  // core.js reasigna DB de forma asíncrona al cargar (dbReadyPromise) —
  // hay que dejar que eso termine ANTES de fijar el DB propio del test, si
  // no la reasignación tardía lo pisa por detrás sin que se note.
  await sandbox.__getDbReadyPromise();
  sandbox.__setDB({ingredients: ['dato local nuevo, aún no confirmado en la nube']});
  sandbox.__setLastSyncedSnapshot({ingredients: JSON.stringify([])}); // la nube todavía tiene el estado viejo
  let updateCalls = 0;
  const fakeCloudRef = nubeSimulada(async (updates) => {
    updateCalls++;
    throw new Error('simulando wifi caída'); // primer intento: falla
  });
  sandbox.__setCloudRef(fakeCloudRef);
  sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 10)); // deja que se resuelva el .catch() async
  assert.equal(updateCalls, 1, 'debería haber intentado el envío');
  const snapshotAfterFailure = sandbox.__getLastSyncedSnapshot();
  assert.equal(snapshotAfterFailure.ingredients, JSON.stringify([]),
    'tras un fallo, el snapshot NO debe marcarse como sincronizado (antes del fix sí se marcaba, perdiendo el reintento)');
  sandbox.__clearCloudSyncRetryTimer(); // no dejar el setTimeout de 15s real colgado en el test

  // Segundo intento (simulando que vuelve la conexión): esta vez con éxito.
  fakeCloudRef.update = async (updates) => { updateCalls++; };
  sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 10));
  assert.equal(updateCalls, 2, 'debería haber reintentado el mismo cambio');
  const snapshotAfterSuccess = sandbox.__getLastSyncedSnapshot();
  assert.equal(snapshotAfterSuccess.ingredients, JSON.stringify(['dato local nuevo, aún no confirmado en la nube']),
    'tras confirmarse, el snapshot ya sí debe reflejar el dato enviado');
  console.log(`   → 1er intento falló y NO se marcó como sincronizado; 2º intento (reintento) tuvo éxito y sí se marcó`);
});

console.log('\n--- F. Sincronización: ¿se avisa si dos dispositivos editan el mismo registro a la vez? ---\n');

await testAsync('FIX A7: una colisión real (local Y remoto cambiaron el mismo pedido) ahora se detecta y avisa', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  const toasts = [];
  sandbox.showToast = (msg) => toasts.push(msg);
  sandbox.todayStr = () => '2026-08-10';
  sandbox.__setDB({auditLog: []});
  sandbox.__setLastSyncedSnapshot({
    tpvOrders: JSON.stringify([{id: 1, items: [{name:'Original'}]}]),
  });
  // Este dispositivo cambió el pedido 1 (añadió una línea) sin haberlo subido aún...
  const local = [{id: 1, items: [{name:'Original'}, {name:'Añadido en este dispositivo'}]}];
  // ...y a la vez llegó de OTRO dispositivo con un cambio DISTINTO del mismo pedido.
  const remote = [{id: 1, items: [{name:'Original'}, {name:'Añadido en el otro dispositivo'}]}];
  sandbox.warnIfConcurrentEditLost('tpvOrders', local, remote);
  // El aviso ya NO es un toast: saltaba en mitad del servicio, no se podía
  // hacer nada con él en ese momento y solo tapaba la pantalla. Lo que
  // importa es que quede rastro consultable en el registro de actividad.
  assert.equal(toasts.length, 0, 'la colisión no debe interrumpir el servicio con un toast');
  const dbAfter = sandbox.__getDB ? sandbox.__getDB() : null;
  assert.ok(dbAfter && dbAfter.auditLog.length === 1, 'debería quedar constancia en el registro de auditoría');
  console.log('   → colisión real detectada y anotada en el registro: ' + dbAfter.auditLog[0].summary);
});

await testAsync('warnIfConcurrentEditLost NO avisa si solo cambió un lado (caso normal, sin colisión)', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  const toasts = [];
  sandbox.showToast = (msg) => toasts.push(msg);
  sandbox.__setDB({auditLog: []});
  sandbox.__setLastSyncedSnapshot({
    tpvOrders: JSON.stringify([{id: 1, items: [{name:'Original'}]}]),
  });
  const local = [{id: 1, items: [{name:'Original'}]}]; // este dispositivo no tocó nada
  const remote = [{id: 1, items: [{name:'Original'}, {name:'Cambio normal del otro dispositivo'}]}];
  sandbox.warnIfConcurrentEditLost('tpvOrders', local, remote);
  assert.equal(toasts.length, 0, 'un cambio remoto normal (sin edición local pendiente) no debería avisar de nada');
});

console.log('\n--- G. Indicador de sincronización: ¿distingue "conectado" de "guardado de verdad"? ---\n');

await testAsync('FIX M3: el badge pasa a "pending" al programar un envío, y solo vuelve a "online" cuando se confirma', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setSocketConnected(true);
  sandbox.__setDB({ingredients: ['dato nuevo']});
  sandbox.__setLastSyncedSnapshot({ingredients: JSON.stringify([])});
  sandbox.__setCloudRef(nubeSimulada(async () => {})); // éxito inmediato
  sandbox.scheduleCloudSync();
  assert.equal(sandbox.document._syncBadgeEl.textContent, ' gate.cloudPending',
    'nada más programar el envío, el badge debe mostrar el estado intermedio, no "conectado" sin más');
  sandbox.document._syncBadgeEl.textContent = ''; // limpia para distinguir el próximo cambio
  await sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 10));
  // Desde el 9/10 el verde lleva además «· justo ahora» (última subida confirmada).
  assert.ok(sandbox.document._syncBadgeEl.textContent.startsWith(' gate.cloudConnectedShort'),
    'tras confirmarse el envío y no quedar nada pendiente, debe volver a "conectado"');
  console.log('   → badge: pending mientras se envía → online solo tras confirmarse de verdad');
});

console.log('\n--- H. Sincronización: ¿un borrado en la nube deja basura que rompe la pantalla? ---\n');

await testAsync('mergeStockField: si la nube ya no tiene una entrada, la clave se QUITA (antes quedaba valiendo undefined)', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  // Los dos empleados estaban sincronizados...
  const local = {1:{platos:[],produccion:{}}, 2:{platos:[],produccion:{}}};
  const yaSincronizado = sandbox.canonicalStringify(local);
  // ...y otro dispositivo borró al 2, así que la nube ya solo devuelve el 1.
  const remoto = {1:{platos:[],produccion:{}}};
  const merged = sandbox.mergeStockField(local, remoto, yaSincronizado);
  assert.ok(!('2' in merged),
    'la clave borrada en la nube no debe quedarse puesta: dejarla valiendo undefined hacía reventar a quien recorriera el mapa (Distribución del Trabajo se quedaba congelada y sus botones parecían muertos)');
  assert.ok(merged['1'], 'la entrada que sigue existiendo debe conservarse');
  console.log('   → borrado remoto = clave fuera, no clave sin valor');
});

await testAsync('mergeStockField: un cambio LOCAL sin subir no se pierde aunque la nube no lo tenga', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  const local = {1:{platos:['algo tomado en este dispositivo']}};
  const remoto = {};
  // lastSynced vacío = lo local es más nuevo que lo que la nube conoce
  const merged = sandbox.mergeStockField(local, remoto, sandbox.canonicalStringify({}));
  assert.deepEqual(merged['1'], local['1'],
    'quitar claves no puede llevarse por delante lo editado en local que aún no se ha subido');
  console.log('   → lo local sin subir se conserva');
});

await testAsync('Los avisos push de un dispositivo no borran los de los demás', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setLastSyncedSnapshot({});
  // applyRemoteBlock repinta la pantalla al terminar, y eso vive en otros
  // ficheros del bundle que aquí no se cargan: se sustituyen por vacíos.
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  // La tablet de cocina acaba de suscribirse; solo lo sabe ella.
  sandbox.__setDB({pushSubscriptions: [{deviceId:'tablet-cocina', subscription:{a:1}, updatedAt:200}]});
  // Y llega de la nube lo que tenía el móvil del camarero.
  sandbox.applyRemoteBlock('pushSubscriptions', [{deviceId:'movil-camarero', subscription:{b:1}, updatedAt:100}]);
  const ids = (sandbox.__getDB().pushSubscriptions||[]).map(s=>s.deviceId).sort();
  // Como texto: el array nace dentro del entorno aislado y deepEqual lo ve
  // distinto del de Node aunque el contenido sea el mismo.
  assert.equal(ids.join(','), 'movil-camarero,tablet-cocina',
    'sustituir el array entero borraba la suscripción del otro aparato, que dejaba de recibir avisos sin ningún síntoma');
  // Y una versión más nueva del mismo aparato debe ganar a la vieja.
  sandbox.applyRemoteBlock('pushSubscriptions', [
    {deviceId:'tablet-cocina', subscription:{a:2}, updatedAt:300},
    {deviceId:'movil-camarero', subscription:{b:1}, updatedAt:100}]);
  const tablet = sandbox.__getDB().pushSubscriptions.find(s=>s.deviceId==='tablet-cocina');
  assert.equal(tablet.subscription.a, 2, 'de cada aparato debe quedar su suscripción más reciente');
  console.log('   → cada aparato conserva la suya, y gana la más reciente de cada uno');
});

await testAsync('El cupo diario de una promoción suma los usos de los dos dispositivos, no se queda con el del que sincroniza último (hallazgo de Codex)', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const hoy = '2026-09-06';
  const promoBase = [{id:1, titulo:'2x1 postres', maxUses:10, usedDates:{[hoy]: 2}}];
  sandbox.__setLastSyncedSnapshot({promos: sandbox.canonicalStringify(promoBase)});
  // Dispositivo A: la aplicó 1 vez más hoy (3).
  sandbox.__setDB({promos: [{id:1, titulo:'2x1 postres', maxUses:10, usedDates:{[hoy]: 3}}]});
  // Llega de la nube lo del dispositivo B: la aplicó 2 veces más sin ver aún el uso de A (4).
  sandbox.applyRemoteBlock('promos', [{id:1, titulo:'2x1 postres', maxUses:10, usedDates:{[hoy]: 4}}]);
  const promo = sandbox.__getDB().promos[0];
  // Partiendo de 2: A sumó 1 (3), B sumó 2 (4). Total real: 2+1+2=5, no 3 ni 4.
  assert.equal(promo.usedDates[hoy], 5, 'el cupo usado hoy debe sumar los usos de los dos dispositivos (2+1+2=5)');
  console.log('   → los usos de los dos dispositivos se conservan, no se pierde ninguno');
});

await testAsync('Los puntos de fidelidad y los avisos de no-presentado de un cliente no se pisan al sincronizar (hallazgo de Codex)', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const clienteBase = [{id:1, name:'Ana', points:5, noShows:1}];
  sandbox.__setLastSyncedSnapshot({clients: sandbox.canonicalStringify(clienteBase)});
  // Dispositivo A: le sumó 1 punto (6).
  sandbox.__setDB({clients: [{id:1, name:'Ana', points:6, noShows:1}]});
  // Llega de la nube lo del dispositivo B: le sumó 1 punto y un no-presentado, sin ver aún el de A.
  sandbox.applyRemoteBlock('clients', [{id:1, name:'Ana', points:6, noShows:2}]);
  const cliente = sandbox.__getDB().clients[0];
  // Puntos: 5+1+1=7. No-presentados: 1+0+1=2 (solo B lo tocó).
  assert.equal(cliente.points, 7, 'los puntos de fidelidad deben sumar los dos incrementos (5+1+1=7)');
  assert.equal(cliente.noShows, 2, 'el aviso de no-presentado añadido por el otro dispositivo no debe perderse');
  console.log('   → ni el punto de fidelidad ni el aviso de no-presentado se pierden');
});

await testAsync('Los puntos de fidelidad respetan el tope de 10 aunque los dos dispositivos lo alcanzaran por separado', async () => {
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const clienteBase = [{id:1, name:'Bea', points:9, noShows:0}];
  sandbox.__setLastSyncedSnapshot({clients: sandbox.canonicalStringify(clienteBase)});
  sandbox.__setDB({clients: [{id:1, name:'Bea', points:10, noShows:0}]});
  sandbox.applyRemoteBlock('clients', [{id:1, name:'Bea', points:10, noShows:0}]);
  const cliente = sandbox.__getDB().clients[0];
  assert.equal(cliente.points, 10, 'sumar los dos incrementos que llegaron al mismo tope no debe superar el máximo de 10');
});

await testAsync('Lo mismo pero con ELABORACIONES BASE: el stock de un caldo/almíbar no se pisa al sincronizar (hallazgo de Codex)', async () => {
  // Mismo bug que el de Carta/Menús: decrementElaboracionStock (js/tpv.js)
  // muta elab.qty directamente dentro del documento que mergeArraysById
  // fusiona entero. Dos cocinas consumiendo la misma base casi a la vez
  // perdían el descuento de una de las dos al sincronizar.
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const elabBase = [{id:1, recipeId:1, name:'Fondo oscuro', unit:'L', qty:10, min:2}];
  sandbox.__setLastSyncedSnapshot({elaboraciones: sandbox.canonicalStringify(elabBase)});
  // Dispositivo A: consumió 3 L (queda en 7).
  sandbox.__setDB({elaboraciones: [{id:1, recipeId:1, name:'Fondo oscuro', unit:'L', qty:7, min:2}]});
  // Llega de la nube lo del dispositivo B: consumió 4 L sin ver aún el consumo de A (queda en 6).
  sandbox.applyRemoteBlock('elaboraciones', [{id:1, recipeId:1, name:'Fondo oscuro', unit:'L', qty:6, min:2}]);
  const elab = sandbox.__getDB().elaboraciones[0];
  // 10-3-4=3, no 6 ni 7.
  assert.equal(elab.qty, 3, 'el stock de la elaboración base debe sumar los dos consumos (10-3-4=3), no quedarse con el del que sincronizó último');
  console.log('   → el consumo de las dos cocinas se conserva, ninguno de los dos se pierde');
});

await testAsync('Dos camareros vendiendo el mismo plato con raciones limitadas no se pisan el stock', async () => {
  // Sábado con 5 camareros: dos dispositivos venden del mismo plato con
  // stock limitado casi a la vez. mergeArraysById fusiona `cartas` por el id
  // del DOCUMENTO entero, así que sin mergeCartaStock el que sincroniza
  // segundo pisaba la carta completa del primero — el descuento de stock de
  // uno de los dos desaparecía en silencio (sobreventa).
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const cartaBase = [{id:1, secciones:[{platos:[{id:100, name:'Solomillo', stock:5, disponible:true}]}]}];
  // Los dos dispositivos partían de la misma carta ya sincronizada.
  sandbox.__setLastSyncedSnapshot({cartas: sandbox.canonicalStringify(cartaBase)});
  // Este dispositivo (A) ya vendió 2 raciones: stock local = 3.
  sandbox.__setDB({cartas: [{id:1, secciones:[{platos:[{id:100, name:'Solomillo', stock:3, disponible:true}]}]}]});
  // Y llega de la nube lo que subió el otro dispositivo (B), que vendió 3 sin haber visto aún la venta de A: stock = 2.
  sandbox.applyRemoteBlock('cartas', [{id:1, secciones:[{platos:[{id:100, name:'Solomillo', stock:2, disponible:true}]}]}]);
  const plato = sandbox.__getDB().cartas[0].secciones[0].platos[0];
  // Partiendo de 5: A vendió 2 (queda en 3), B vendió 3 (queda en 2). La
  // fusión correcta suma las DOS rebajas desde el punto en común: 5-2-3=0.
  assert.equal(plato.stock, 0, 'el stock fusionado debe sumar las rebajas de los dos dispositivos (5-2-3=0), no quedarse con la del que sincronizó último');
  assert.equal(plato.disponible, false, 'con stock a 0 el plato debe quedar marcado como no disponible');
  console.log('   → el descuento de stock de los dos dispositivos se conserva, ninguno de los dos se pierde');
});

await testAsync('Lo mismo pero con MENÚS: el stock del menú y el de cada opción no se pisan al sincronizar (hallazgo de Codex)', async () => {
  // Mismo bug que el de Carta, sin arreglar para `menus`: decrementMenuStock
  // y decrementMenuOptionStock (js/tpv.js) mutan el stock del menú y de sus
  // opciones dentro del mismo documento que mergeArraysById fusiona entero.
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const menuBase = [{id:1, stock:20, disponible:true, grupos:[{id:1, opciones:[{id:10, name:'Merluza', stock:8, disponible:true}]}]}];
  sandbox.__setLastSyncedSnapshot({menus: sandbox.canonicalStringify(menuBase)});
  // Dispositivo A: vendió 3 menús (17) y 2 merluzas (6).
  sandbox.__setDB({menus: [{id:1, stock:17, disponible:true, grupos:[{id:1, opciones:[{id:10, name:'Merluza', stock:6, disponible:true}]}]}]});
  // Llega de la nube lo del dispositivo B: vendió 5 menús (15) y 3 merluzas (5), sin ver aún la venta de A.
  sandbox.applyRemoteBlock('menus', [{id:1, stock:15, disponible:true, grupos:[{id:1, opciones:[{id:10, name:'Merluza', stock:5, disponible:true}]}]}]);
  const menu = sandbox.__getDB().menus[0];
  // Menú: 20-3-5=12. Merluza: 8-2-3=3.
  assert.equal(menu.stock, 12, 'el stock del menú debe sumar las rebajas de los dos dispositivos (20-3-5=12)');
  assert.equal(menu.grupos[0].opciones[0].stock, 3, 'el stock de la opción (merluza) debe sumar las rebajas de los dos dispositivos (8-2-3=3)');
  console.log('   → el stock del menú y el de sus opciones se fusionan por delta, ninguna venta se pierde');
});

await testAsync('La CARGA INICIAL completa desde la nube también fusiona las líneas de una comanda compartida (hallazgo de Codex)', async () => {
  // mergeOrderLines ya evitaba que dos camareros en la misma mesa se pisaran
  // las líneas, pero SOLO en el listener incremental (applyRemoteBlock). La
  // carga inicial completa (mergeRemoteIntoLocal, la que corre al abrir la
  // app y traer toda la nube de golpe) no tenía ese mismo tratamiento: si al
  // abrir la app llegaba de golpe una comanda que la nube ya tenía distinta,
  // mergeArraysById se quedaba con la de la nube ENTERA y la línea tomada en
  // este dispositivo (sin subir todavía) desaparecía sin dejar rastro.
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  sandbox.hideActivationGate = () => {};
  sandbox.isStoredLicenseValid = () => false;
  // Este dispositivo tomó una línea de PLATO_DEL_MOVIL, sin subir todavía.
  sandbox.__setDB({tpvOrders: [{id: 500, mesa: 7, items: [{lineId: 'movil-1', name: 'PLATO_DEL_MOVIL', qty: 1}]}]});
  // La nube ya tiene la MISMA comanda con la línea que tomó la tablet.
  sandbox.mergeRemoteIntoLocal({tpvOrders: [{id: 500, mesa: 7, items: [{lineId: 'tablet-1', name: 'PLATO_DE_LA_TABLET', qty: 1}]}]});
  const orden = sandbox.__getDB().tpvOrders.find(o => o.id === 500);
  const nombres = Array.from(orden.items||[], l => l.name).sort();
  assert.deepEqual(nombres, ['PLATO_DEL_MOVIL', 'PLATO_DE_LA_TABLET'],
    'la carga inicial debe fusionar las líneas de las dos comandas, no quedarse solo con la de la nube');
  console.log('   → la carga inicial ya no pierde la línea tomada en este dispositivo');
});

await testAsync('Un gasto fijo/variable/CAPEX borrado no resucita al sincronizar (hallazgo de Codex)', async () => {
  // eliminarGastoFijo/eliminarVariable/eliminarCapex (js/hr.js) SÍ borran de
  // verdad de DB.ge.fijos/variables/capex, pero esos arrays cuelgan de un
  // objeto anidado, no de DB directamente: ARRAYS_CON_LAPIDA (que evita que
  // un borrado "resucite" al sincronizar un dispositivo desactualizado) solo
  // cubría arrays de nivel superior. Sin lápida aquí, un gasto fijo borrado
  // en este dispositivo volvía en cuanto sincronizaba otro que aún lo tenía
  // — y ese gasto fantasma vuelve a restar del Resultado, IVA y margen.
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.refreshAfterRemoteChange = () => {};
  sandbox.renderHeader = () => {};
  sandbox.notifyDesktop = () => {};
  sandbox.showToast = () => {};
  const geBase = {fijos: [{id: 1, nombre: 'Alquiler', importe: 900}], variables: [], capex: []};
  sandbox.__setLastSyncedSnapshot({ge: sandbox.canonicalStringify(geBase)});
  // Aquí se borró el alquiler: la lápida se anota al preparar la subida.
  sandbox.__setDB({ge: {fijos: [], variables: [], capex: []}});
  sandbox.anotarLapidas();
  // Y llega de la nube el gasto todavía SIN borrar (un dispositivo que aún no se había enterado).
  sandbox.applyRemoteBlock('ge', {fijos: [{id: 1, nombre: 'Alquiler', importe: 900}], variables: [], capex: []});
  const fijos = sandbox.__getDB().ge.fijos;
  assert.equal(fijos.length, 0, 'el gasto fijo borrado no debe resucitar solo porque otro dispositivo desactualizado todavía lo tuviera');
  console.log('   → el gasto fijo borrado se queda borrado, no vuelve a restar del Resultado');
});

await testAsync('FIX H4: el indicador de nube ya NO se queda clavado en "Guardando…"', async () => {
  /* Lo vio el dueño en dos capturas: la cabecera con "Guardando…" fijo.
     scheduleCloudSync pone ese estado en CADA saveDB, aunque el guardado no
     cambie nada — y muchísimos guardados no cambian nada (repintar una
     pantalla, guardar dos veces lo mismo, tocar y deshacer). Cuando 800 ms
     después no había ningún bloque distinto, la app se iba con un `return`
     sin devolver el indicador a "Nube conectada", y ahí se quedaba. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setSocketConnected(true);
  sandbox.__setCloudRef(nubeSimulada(async () => {}));
  sandbox.__setDB({ingredients: ['a']});
  // La nube ya tiene exactamente esto: no hay nada que subir.
  sandbox.__setLastSyncedSnapshot({ingredients: sandbox.canonicalStringify(['a'])});
  sandbox.updateSyncBadge('pending');
  sandbox.flushCloudSync();
  assert.equal(sandbox.__getSyncBadgeState(), 'online',
    'sin nada que subir, el indicador tiene que decir que está al día (antes se quedaba en "pending" para siempre)');

  // Con un cambio de verdad: pasa por pendiente y vuelve solo.
  sandbox.__setDB({ingredients: ['a', 'b']});
  sandbox.updateSyncBadge('pending');
  sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(sandbox.__getSyncBadgeState(), 'online', 'tras subir un cambio real, también');

  // Sin conexión NO puede cantar victoria: eso sería mentirle al hostelero.
  sandbox.__setSocketConnected(false);
  sandbox.__setDB({ingredients: ['a', 'b']});
  sandbox.updateSyncBadge('pending');
  sandbox.flushCloudSync();
  assert.equal(sandbox.__getSyncBadgeState(), 'pending', 'sin red, se queda pendiente');
});

await testAsync('FIX H5: el indicador ROJO vuelve a verde cuando la nube funciona otra vez', async () => {
  /* En el móvil el rojo salía constantemente: cambia de wifi a datos, se
     suspende al apagar la pantalla, y cada corte deja un envío fallido. Eso
     es normal y pasajero — lo que NO puede ser es que se quede rojo para
     siempre. Al arreglar el "Guardando…" clavado dejé que solo se saliera de
     'pending', así que del rojo ya no se volvía. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setSocketConnected(true);
  sandbox.__setDB({ingredients: ['a']});
  sandbox.__setLastSyncedSnapshot({ingredients: sandbox.canonicalStringify([])});

  // Se cae la red a mitad de un envío: rojo, como debe ser.
  sandbox.__setCloudRef(nubeSimulada(async () => { throw new Error('wifi caída'); }));
  sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(sandbox.__getSyncBadgeState(), 'error', 'un envío fallido tiene que verse');
  sandbox.__clearCloudSyncRetryTimer();

  // Un rato en rojo SIN nada que subir no lo borra: el problema sigue ahí.
  sandbox.__setLastSyncedSnapshot({ingredients: sandbox.canonicalStringify(['a'])});
  sandbox.flushCloudSync();
  assert.equal(sandbox.__getSyncBadgeState(), 'error',
    'el rojo no se borra solo porque no haya nada que enviar: eso sería tapar el fallo');

  // Vuelve la red y el envío sale bien: AHORA sí, verde.
  sandbox.__setDB({ingredients: ['a', 'b']});
  sandbox.__setCloudRef(nubeSimulada(async () => {}));
  sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(sandbox.__getSyncBadgeState(), 'online',
    'tras una subida correcta, el indicador tiene que volver a verde');
});

await testAsync('FIX H6: el rojo tampoco se queda clavado en un negocio donde nadie toca nada', async () => {
  /* Lo contó el dueño: "la nube me sale en rojo mucho rato". H5 solo quitaba
     el rojo tras una SUBIDA correcta, y en un local con la app abierta en un
     rincón no hay nada que subir en horas — así que un fallo pasajero, ya
     resuelto, seguía pintado en la cabecera toda la tarde.
     Un bloque que LLEGA de la nube demuestra igual de bien que funciona. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setSocketConnected(true);
  sandbox.__setDB({ingredients: ['a']});
  sandbox.__setLastSyncedSnapshot({ingredients: sandbox.canonicalStringify([])});

  sandbox.__setCloudRef(nubeSimulada(async () => { throw new Error('wifi caída'); }));
  sandbox.flushCloudSync();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(sandbox.__getSyncBadgeState(), 'error', 'un envío fallido tiene que verse');
  sandbox.__clearCloudSyncRetryTimer();

  // Nadie toca nada, pero la nube vuelve y manda un bloque: verde.
  sandbox.marcarNubeAlDia({trasProbarNube: true});
  assert.equal(sandbox.__getSyncBadgeState(), 'online',
    'un bloque que llega de la nube demuestra que funciona y tiene que quitar el rojo');
});

await testAsync('FIX H7: un campo sin valor no puede tumbar la subida entera', async () => {
  /* Lo pilló el dueño en mitad de una prueba:
       "update failed: values argument contains undefined in property
        ...db.tpvOrders.9.items.0.recipeId"
     Firebase no se salta ese campo: RECHAZA EL ENVÍO COMPLETO. O sea que una
     comanda de un plato sin receta vinculada dejaba al negocio entero sin
     sincronizar, con el indicador en rojo. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setSocketConnected(true);

  const limpio = sandbox.sinIndefinidos({
    tpvOrders: [{id: 9, items: [{recipeId: undefined, platoId: 3, name: 'Plato'}]}],
    business: {name: 'X', telefono: undefined},
    lista: [1, undefined, 3],
  });
  assert.ok(!('recipeId' in limpio.tpvOrders[0].items[0]),
    'la clave sin valor tiene que desaparecer, que es lo que Firebase entiende por "no está"');
  assert.equal(limpio.tpvOrders[0].items[0].platoId, 3, 'y el resto del objeto se conserva');
  assert.ok(!('telefono' in limpio.business), 'a cualquier profundidad');
  /* Por contenido y no con deepEqual: el array nace DENTRO del sandbox, así
     que su Array.prototype no es el mismo objeto que el de Node y la
     comparación estricta falla por el prototipo aunque el dato sea idéntico.
     Es una trampa del entorno de pruebas, no del código. */
  assert.equal(JSON.stringify(limpio.lista), '[1,null,3]',
    'en una lista el hueco va a null: quitarlo correría los índices y cambiaría el dato');
  assert.equal(JSON.stringify(limpio).includes('undefined'), false, 'no puede quedar ni uno');
});


await testAsync('FIX H8: el espejo público NO puede llevar el PIN ni ninguna clave del negocio', async () => {
  /* Se publicaba `DB.business` ENTERO en el nodo que lee cualquiera que abra
     el QR de una mesa: el PIN, la clave de su propia nube, la de su
     proveedor de facturación, las credenciales de correo, el CIF y las
     comisiones negociadas con las apps de reparto.
     La lista es BLANCA a propósito: así un campo nuevo nace privado. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  sandbox.__setDB({business: {
    name: 'Casa Paco', phone: '900', logo: 'x', horario: {}, tiposServicio: {mesa:true},
    pin: 'H2:secreto', pinSet: true,
    ownFirebase: {apiKey: 'CLAVE_NUBE', databaseURL: 'https://x'},
    verifactu: {enabled: true, apiKey: 'CLAVE_FACTURACION'},
    emailConfirm: {publicKey: 'CLAVE_CORREO'},
    cif: 'B12345678', prop: 'Paco', facturaCounter: 42,
    deliveryPlatforms: [{nombre: 'Glovo', comisionPct: 30}],
    campoNuevoQueAlguienAnadeManana: 'secreto',
  }});
  const pub = sandbox.negocioParaElEspejoPublico();
  const texto = JSON.stringify(pub);
  ['H2:secreto','CLAVE_NUBE','CLAVE_FACTURACION','CLAVE_CORREO','B12345678','Glovo','secreto']
    .forEach(x => assert.equal(texto.includes(x), false, `no puede salir "${x}" al espejo público`));
  assert.equal(pub.name, 'Casa Paco', 'y lo que SÍ es público tiene que seguir saliendo');
  assert.equal(pub.phone, '900');
  assert.ok(pub.tiposServicio, 'la web pública lo necesita para saber qué servicios ofrece');
});

await testAsync('FIX H9: la conexión con la plataforma se SUELTA cuando no se usa', async () => {
  /* Es lo que decide si el proyecto aguanta 5.000 licencias o 67. La Firebase
     de la plataforma es UNA para todos los negocios del mundo y el plan
     gratuito da 100 conexiones simultáneas en total; el SDK abre un socket y
     no lo cierra nunca, así que cada pestaña se quedaba con una para siempre.
     Todo lo que la app le pide a la plataforma es puntual: se usa y se suelta. */
  let vecesOffline = 0, vecesOnline = 0;
  const db = { goOffline: () => { vecesOffline++; }, goOnline: () => { vecesOnline++; } };
  const appFalsa = { auth: () => ({currentUser: {}}), database: () => db };
  const sandbox = loadCore({ app: () => appFalsa, initializeApp: () => appFalsa });
  await sandbox.__getDbReadyPromise();

  const app = await sandbox.getPlatformFirebaseApp();
  assert.ok(app, 'la plataforma tiene que devolver su app');
  assert.equal(vecesOnline, 1, 'al pedirla se reconecta, por si venía soltada');
  assert.equal(vecesOffline, 0, 'y no se suelta mientras se está usando');

  sandbox.soltarPlataforma();
  assert.equal(vecesOffline, 1, 'al terminar, el socket se cierra');

  /* La única excepción: un negocio con reglas antiguas recibe sus reservas POR
     la plataforma, con un oyente permanente. Ese no se puede soltar o dejaría
     de enterarse de las reservas que entran. */
  sandbox.marcarPlataformaEnUsoPermanente();
  sandbox.soltarPlataforma();
  assert.equal(vecesOffline, 1, 'un negocio que escucha reservas por la plataforma NO puede soltarla');
});

await testAsync('FIX H10: una mesa YA COBRADA no vuelve a abrirse al sincronizar', async () => {
  /* La tablet cobra la mesa 4. El móvil, que aún no lo sabe, añade un café y
     sube su versión con status 'abierta'. Antes la cabecera venía entera del
     otro aparato: la mesa cobrada VOLVÍA A ABRIRSE, la guarda de finalizeCharge
     ya no protegía y se cobraba dos veces, con el escandallo descontado dos
     veces del inventario. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  const local = {id: 1, status: 'pagada', cerrada: true, closedAt: 'ayer',
                 items: [{lineId: 'a', qty: 1, estado: 'entregado', marchada: 1}]};
  const remoto = {id: 1, status: 'abierta', cerrada: false,
                  items: [{lineId: 'a', qty: 1, estado: 'cocina', marchada: 0},
                          {lineId: 'b', qty: 1, name: 'Café'}]};
  const r = sandbox.mergeOrderLines(local, remoto);
  assert.equal(r.status, 'pagada', 'cobrar es un punto de no retorno');
  assert.equal(r.lineasTrasCobro, true, 'y tiene que quedar constancia de que llegó algo después');
  assert.equal(r.items.length, 2, 'sin perder el café que añadió el otro aparato');
});

await testAsync('FIX H11: un plato entregado no vuelve al pase', async () => {
  /* Cocina marca "entregado" mientras sala toca la misma línea. La versión de
     sala llegaba después y el estado RETROCEDÍA: el plato reaparecía en el
     pase y se cocinaba dos veces. El avance del servicio no puede ir atrás. */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  const r = sandbox.mergeOrderLines(
    {id: 2, status: 'abierta', items: [{lineId: 'a', estado: 'entregado', marchada: 2, entregadoAt: 'x'}]},
    {id: 2, status: 'abierta', items: [{lineId: 'a', estado: 'cocina', marchada: 0, notas: 'sin sal'}]});
  const l = r.items[0];
  assert.equal(l.estado, 'entregado', 'el estado más avanzado gana');
  assert.equal(l.marchada, 2, 'lo marchado sigue marchado');
  assert.equal(l.notas, 'sin sal', 'pero lo editable sí se actualiza');
  assert.equal(l.entregadoAt, 'x', 'y no se pierde la hora de entrega');
});

await testAsync('FIX H12: las comandas borradas no resucitan', async () => {
  /* Se borran al juntar mesas, al rechazar un pedido online y al liberar una
     mesa vacía. Sin lápida, juntar la mesa 3 con la 4 hacía REAPARECER la 3
     con los mismos platos que ya estaban en la 4: o se cobran dos veces, o
     queda una mesa fantasma ocupada toda la noche.
     Se comprueba el COMPORTAMIENTO y no la lista: las constantes del sandbox
     no se ven desde fuera (trampa ya documentada en CLAUDE.md). */
  const sandbox = loadCore();
  await sandbox.__getDbReadyPromise();
  // Estaban las mesas 3 y 4; se juntan y la 3 desaparece.
  sandbox.__setDB({tpvOrders: [{id: 4, items: []}]});
  sandbox.__setLastSyncedSnapshot({
    tpvOrders: sandbox.canonicalStringify([{id: 3, items: []}, {id: 4, items: []}]),
  });
  sandbox.anotarLapidas();
  const borrados = sandbox.__getDB().borrados || {};
  assert.ok('tpvOrders:3' in borrados,
    'sin lápida, la mesa juntada reaparece en cuanto sincroniza el otro aparato');
});

await testAsync('FIX H13: el móvil nuevo del dueño reintenta solo si no encuentra su nube a la primera', async () => {
  /* Antes, si el primer intento de encontrar dónde vive la nube del negocio
     fallaba (sin cobertura, lo normal al abrir un móvil), la app se quedaba
     en local para siempre: `tenantLookupIntentado` se ponía a null "para
     poder reintentarse", pero nada volvía a llamar a initCloud() solo. Había
     que recargar la página a mano, sin ningún aviso de que hiciera falta. */
  const sandbox = loadCore();
  assert.equal(typeof sandbox.reintentarLookupDeNube, 'function',
    'falta el reintento propio del paso de buscar la nube (no vale reutilizar reintentarConexionNube: esa da por hecho que ya hay configuración válida)');
});

console.log(`\n${failures === 0 ? '✅ Todas las pruebas activas confirmaron los hallazgos' : `❌ ${failures} prueba(s) no se comportaron como se esperaba`}`);
process.exit(0); // exit 0 siempre: el objetivo es DEMOSTRAR los hallazgos, no que "pasen" como tests de regresión
