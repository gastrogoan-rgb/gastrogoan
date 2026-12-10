// A5 (GG-020, GG-023): archivar solo borra ejercicios CERRADOS; una corrección de jornada anota quién la hizo. ✅ = la defensa funciona.
process.env.TZ = 'Europe/Madrid'; process.env.GG_FECHA = '2026-12-03T10:00:00'; // diciembre: el tope es el 1/1 del año ANTERIOR (tanda 4: el año N-1 hace falta para el 202 y el tipo del IS)
await import('./_reloj.mjs');
const {default: puppeteer} = await import('puppeteer-core');
const assert = (await import('node:assert/strict')).default;
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
await caso('El tope de archivado en diciembre de 2026 es el 1/1/2025 y la fecha por defecto no lo pasa', async () => {
  const r = await pag.evaluate(() => [dataMaintenanceMax(), dataMaintenanceCutoff() <= dataMaintenanceMax()]);
  assert.deepEqual(r, ['2025-01-01', true]);
});
await caso('Antes de agosto el tope es el 1/1 de hace DOS años (el IS del año pasado aún no se ha liquidado y necesita la facturación del anterior)', async () => {
  const r = await pag.evaluate(() => { const R = Date; let f = new R(2026, 4, 10); const Fake = class extends R { constructor(...a){ if(a.length) super(...a); else super(f.getTime()); } static now(){ return f.getTime(); } }; window.Date = Fake; try{ return dataMaintenanceMax(); } finally { window.Date = R; } });
  assert.equal(r, '2024-01-01');
});
await caso('Archivar con una fecha dentro del ejercicio en curso se rechaza y NO borra nada', async () => {
  const r = await pag.evaluate(async () => {
    DB.sales = [{id: 'v1', date: '2026-03-10', total: 10, items: []}, {id: 'v0', date: '2024-03-10', total: 10, items: []}];
    const avisos = []; const orig = window.showToast; window.showToast = m => avisos.push(m);
    const inp = document.createElement('input'); inp.id = 'mn-archive-before'; inp.value = '2026-06-01'; document.body.appendChild(inp);
    try{ await archiveOldData(); } finally { window.showToast = orig; inp.remove(); }
    return {ventas: DB.sales.map(s => s.id), avisos};
  });
  assert.deepEqual(r.ventas, ['v1', 'v0']); assert.ok(r.avisos.some(a => /2025-01-01/.test(a)), JSON.stringify(r.avisos));
});
await caso('GG-023: la corrección de una jornada anota al empleado de la sesión (no «owner»)', async () => {
  const r = await pag.evaluate(() => {
    const mk = id => { const a = document.createElement('input'); a.id = 'edit-fichaje-entrada'; a.value = '09:00'; const b = document.createElement('input'); b.id = 'edit-fichaje-salida'; b.value = '17:00'; document.body.append(a, b); return () => { a.remove(); b.remove(); }; };
    DB.fichajes = [{id: 'f1', fecha: '2026-12-02', employeeId: 'e1', entrada: '2026-12-02T08:00:00.000Z', salida: '2026-12-02T16:00:00.000Z'}, {id: 'f2', fecha: '2026-12-02', employeeId: 'e1', entrada: '2026-12-02T08:00:00.000Z', salida: '2026-12-02T16:00:00.000Z'}];
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'employee', employeeId: 'emp-77', ts: Date.now()}));
    let q = mk(); saveEditedFichaje('f1'); q();
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    q = mk(); saveEditedFichaje('f2'); q();
    return [DB.fichajes[0].editadoPor, DB.fichajes[1].editadoPor];
  });
  assert.deepEqual(r, ['emp-77', 'owner']);
});
await caso('GG-017: un empleado no abre el asistente de nube ni guarda otra nube; el propietario sí', async () => {
  const r = await pag.evaluate(async () => {
    const avisos = []; const orig = window.showToast; window.showToast = m => avisos.push(m);
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'employee', employeeId: 'emp-77', ts: Date.now()}));
    const antes = JSON.stringify(DB.business.ownFirebase || null);
    let abrio = 0; const om = window.openModal; window.openModal = (...a) => { abrio++; };
    openCloudWizard(); const abierta = abrio > 0;
    await saveOwnFirebaseConfig(); const igual = JSON.stringify(DB.business.ownFirebase || null) === antes;
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
    openCloudWizard(); const abiertaPropietario = abrio > 0;
    window.openModal = om; window.showToast = orig;
    return {abierta, igual, abiertaPropietario, avisos: avisos.filter(a => /propietari|propietar|owner/i.test(a)).length};
  });
  assert.equal(r.abierta, false); assert.equal(r.igual, true); assert.equal(r.abiertaPropietario, true); assert.ok(r.avisos >= 2, JSON.stringify(r));
});
await caso('GG-018: una sucursal NO hereda publicId, enlace corto, claves de solicitudes, QR de mesa ni Stripe del padre, pero sí carta y proveedores', async () => {
  const r = await pag.evaluate(async () => {
    Object.assign(DB.business, {publicId: 'PADRE123', publicSlug: 'casapaco', reqPub: {k: 1}, reqPubV: 2, reqPriv: {k: 2}, qrMesa: {activo: true, cobroLocal: true}, stripeCuentaVista: {accountId: 'acct_x'}, name: 'Padre'});
    DB.providers = [{id: 'p1', name: 'Proveedor'}];
    const orig = {pl: window.promptBusinessLicense, pt: window.promptText, sw: window.switchToBusiness, lk: window.linkBusinessToOwnerAccount};
    window.promptBusinessLicense = async () => ({code: 'SUCU0001', tenantId: 'tenant-sucu'}); window.promptText = async () => 'Sucursal Norte'; window.switchToBusiness = () => {}; window.linkBusinessToOwnerAccount = () => {};
    try{ await addSucursal(ACTIVE_SLOT); } finally { Object.assign(window, {promptBusinessLicense: orig.pl, promptText: orig.pt, switchToBusiness: orig.sw, linkBusinessToOwnerAccount: orig.lk}); }
    const slots = getBusinessSlots(); const nuevo = slots[slots.length - 1];
    const dato = await new Promise((res, rej) => { const q = indexedDB.open(slotIdbName(nuevo.id), 1); q.onsuccess = () => { const g = q.result.transaction('kv').objectStore('kv').get(DB_KEY); g.onsuccess = () => res(g.result); g.onerror = () => rej(g.error); }; q.onerror = () => rej(q.error); });
    const b = dato.business;
    return {nombre: b.name, claves: ['publicId', 'publicSlug', 'reqPub', 'reqPubV', 'reqPriv', 'qrMesa', 'stripeCuentaVista'].filter(k => k in b), proveedores: dato.providers.length};
  });
  assert.equal(r.nombre, 'Sucursal Norte'); assert.deepEqual(r.claves, []); assert.equal(r.proveedores, 1);
});
await caso('GG-021: los registros APPCC se conservan 12 meses exactos (ni 9 ni 13) y uno sin fecha nunca se borra', async () => {
  const r = await pag.evaluate(() => {
    const d = (m, dd) => { const x = new Date(); x.setMonth(x.getMonth() - m); x.setDate(x.getDate() + dd); return dateStr(x); };
    DB.limpieza.temperaturas = [{id: 't-10m', fecha: d(10, 0)}, {id: 't-11m', fecha: d(11, 0)}, {id: 't-12m-dentro', fecha: d(12, 2)}, {id: 't-12m-fuera', fecha: d(12, -2)}, {id: 't-sin', fecha: ''}];
    DB.limpieza.plagas = [{id: 'p-1', fecha: d(1, 0)}, {id: 'p-14m', fecha: d(14, 0)}];
    DB.limpieza.aperturaLog = []; DB.limpieza.cierreLog = [];
    const orig = window.showToast; window.showToast = () => {}; pruneLimpiezaLogs(); window.showToast = orig;
    return [DB.limpieza.temperaturas.map(x => x.id), DB.limpieza.plagas.map(x => x.id)];
  });
  assert.deepEqual(r[0], ['t-10m', 't-11m', 't-12m-dentro', 't-sin']); assert.deepEqual(r[1], ['p-1']);
});
await caso('El mensaje de archivado existe en es, ca y en', async () => {
  const r = await pag.evaluate(() => ['es', 'ca', 'en'].map(l => { setLang(l); return t('msg.archiveTooRecent'); }));
  r.forEach(x => assert.ok(x && !/^msg\./.test(x), x));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de datos que no se pierden pasaron');
process.exit(fallos ? 1 : 0);
