// C1 sin correo, parte de la APP (identidad del propietario por negocio). ✅ = la defensa funciona sin romper nada.
// Cubre: reclamar con capacidad derivada de usuario+PIN, que no viaje ni se guarde, compatibilidad con reglas antiguas (aviso discreto, sin bloquear),
// segundo aparato del mismo dueño, empleado, sesión anónima renovada y que las copias de reglas traigan el candado.
// El comportamiento de las reglas contra Firebase de verdad está en test/emulador/identidad-negocio.mjs.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const PUERTO = process.env.PUERTO || '8950';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
// «Nube» falsa del negocio que imita las reglas: con reglas nuevas, ownerKeys solo si aún no hay propietarios o ya lo eres, y owners/{uid} solo con una clave existente;
// con reglas antiguas deniega todo.
const montar = (modo, uid = 'uid-A', pid = 'PUBID001', authKey = 'authkey-secreto') => pag.evaluate(([modo, uid, pid, authKey]) => {
  const nube = window.__nube = window.__nube || {keys: {}, owners: {}};
  window.__w = []; window.__modo = modo;
  const ref = ruta => ({child: c => ref(ruta + '/' + c), set: v => {
    window.__w.push([ruta, JSON.stringify(v)]);
    if(window.__modo === 'antiguas') return Promise.reject(new Error('PERMISSION_DENIED'));
    const m = ruta.match(/\/ownerKeys\/(.+)$/), o = ruta.match(/\/owners\/(.+)$/);
    const hayOwners = Object.keys(nube.owners).length > 0;
    if(m){ if(hayOwners && !nube.owners[window.__uid]) return Promise.reject(new Error('PERMISSION_DENIED')); nube.keys[m[1]] = true; }
    if(o){ if(!nube.keys[v.k]) return Promise.reject(new Error('PERMISSION_DENIED')); nube.owners[o[1]] = v.k; }
    return Promise.resolve();
  }});
  window.__uid = uid;
  window.getPublicMirrorApp = () => Promise.resolve({auth: () => ({currentUser: {uid: window.__uid}}), database: () => ({ref})});
  window.getPublicId = () => pid; window.getTenantId = () => 'tenant-x'; window.isOwnerSession = () => true;
  localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: 'casapaco', authKey, pinHash: 'x'}));
}, [modo, uid, pid, authKey]);
const reiniciarAparato = () => pag.evaluate(() => { Object.keys(localStorage).filter(k => k.startsWith('gastrogoan_propiedad_')).forEach(k => localStorage.removeItem(k)); });
const reclamar = () => pag.evaluate(async () => { reclamacionUltimoIntento = 0; await ggReclamarPropiedad(); return window.__w.slice(); });
const avisos = () => pag.evaluate(() => (typeof avisoPropiedadReglas === 'function' ? avisoPropiedadReglas() : null));

await caso('Las copias de reglas traen owners, ownerKeys y cifrado (también el texto que pega el asistente: FIREBASE_RULES_JSON)', async () => {
  for(const f of ['reglas/reglas-de-cada-negocio.json', 'reglas/reglas-de-la-plataforma.json']){
    const t = fs.readFileSync(f, 'utf8');
    for(const n of ['"ownerKeys"', '"owners"', '"cifrado"']) assert.ok(t.includes(n), f + ' no trae ' + n);
  }
  const core = fs.readFileSync('js/core.js', 'utf8');
  const i = core.indexOf('FIREBASE_RULES_JSON');
  for(const n of ['"ownerKeys"', '"owners"', '"cifrado"']) assert.ok(core.indexOf(n, i) > 0, 'FIREBASE_RULES_JSON no trae ' + n);
});
await caso('Reclama: ownerKeys/{S}=true y luego owners/{uid}={k:S}; S (>=32 caracteres) NO se guarda en DB ni en localStorage', async () => {
  await reiniciarAparato(); await montar('nuevas');
  const w = await reclamar(); const S = await pag.evaluate(() => ggCapacidadDueno());
  assert.ok(S.length >= 32);
  assert.deepEqual(w.map(x => x[0].split('/').slice(-2).join('/')), ['ownerKeys/' + S, 'owners/uid-A']);
  const r = await pag.evaluate(async () => { const S = await ggCapacidadDueno(); return [JSON.stringify(DB).includes(S), JSON.stringify(Object.assign({}, localStorage)).includes(S)]; });
  assert.deepEqual(r, [false, false]);
  assert.equal(await pag.evaluate(() => ggPropiedadEstado()), 'reclamado'); assert.deepEqual(await avisos(), []);
});
await caso('(d) Un SEGUNDO aparato del mismo dueño (mismo usuario+PIN, otra sesión anónima) también queda como propietario con el candado ya puesto', async () => {
  await reiniciarAparato(); await montar('nuevas', 'uid-B'); const w = await reclamar();
  const nube = await pag.evaluate(() => window.__nube);
  assert.ok(nube.owners['uid-A'] && nube.owners['uid-B'], JSON.stringify(nube.owners));
  assert.equal(await pag.evaluate(() => ggPropiedadEstado()), 'reclamado');
  assert.equal(w.length, 2);
});
await caso('Otra cuenta (otro authKey) NO puede darse de alta en un negocio que ya tiene propietarios; no bloquea, solo avisa discreto', async () => {
  await reiniciarAparato(); await montar('nuevas', 'uid-X', 'PUBID001', 'authkey-ajeno'); await reclamar();
  const nube = await pag.evaluate(() => window.__nube);
  assert.equal(nube.owners['uid-X'], undefined);
  assert.equal(await pag.evaluate(() => ggPropiedadEstado()), 'reglas-antiguas');
});
await caso('Sesión anónima RENOVADA (mismo aparato, otro uid): se vuelve a dar de alta en vez de darlo por reclamado para siempre', async () => {
  await reiniciarAparato(); await pag.evaluate(() => { window.__nube = {keys: {}, owners: {}}; });
  await montar('nuevas', 'uid-1'); assert.equal((await reclamar()).length, 2);
  assert.equal((await reclamar()).length, 2, 'repitió sin cambio de sesión');
  await pag.evaluate(() => { window.__uid = 'uid-2'; });
  const w = await reclamar();
  assert.equal(w.length, 4, 'no se dio de alta con el uid nuevo');
  assert.ok((await pag.evaluate(() => window.__nube)).owners['uid-2']);
});
await caso('(c) Reglas ANTIGUAS: no lanza, no bloquea, deja un aviso discreto (ocultable, solo propietario) en la campana y no reintenta antes de 6 h', async () => {
  await reiniciarAparato(); await montar('antiguas', 'uid-A', 'PUBVIEJO1');
  const w = await reclamar(); assert.equal(w.length, 2);
  assert.equal((await reclamar()).length, 2, 'reintentó antes de tiempo');
  assert.equal(await pag.evaluate(() => ggPropiedadEstado()), 'reglas-antiguas');
  const a = await avisos(); assert.equal(a.length, 1); assert.equal(a[0].id, 'propiedadReglas'); assert.equal(a[0].ocultable, true); assert.equal(a[0].soloDueno, true);
  assert.match(a[0].label, /ownerKeys no admitido: reglas antiguas/);
  assert.equal(await pag.evaluate(() => avisosDeLaApp().some(x => x.id === 'propiedadReglas')), true, 'no sale en la campana');
});
await caso('El aviso se apaga con «Visto» y NO aparece a un empleado', async () => {
  await pag.evaluate(() => { avisosMarcarVisto('propiedadReglas', 1); });
  assert.deepEqual(await avisos(), []);
  await pag.evaluate(() => { localStorage.removeItem(AVISOS_VISTOS_LS); window.isOwnerSession = () => false; });
  assert.deepEqual(await avisos(), []);
  await pag.evaluate(() => { window.isOwnerSession = () => true; });
  assert.equal((await avisos()).length, 1);
});
await caso('Un empleado (o un aparato sin authKey) no reclama ni deja aviso', async () => {
  await reiniciarAparato(); await montar('antiguas', 'uid-E', 'PUBEMP01'); await pag.evaluate(() => { window.isOwnerSession = () => false; });
  assert.equal((await reclamar()).length, 0); assert.deepEqual(await avisos(), []);
  await montar('nuevas', 'uid-E', 'PUBEMP01'); await pag.evaluate(() => { localStorage.setItem('gastrogoan_owner_login', '1'); });
  assert.equal((await reclamar()).length, 0);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de identidad del negocio pasaron');
process.exit(fallos ? 1 : 0);
