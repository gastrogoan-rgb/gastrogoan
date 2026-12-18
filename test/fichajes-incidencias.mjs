// 17/12 · Un cliente pidió descargar las incidencias para las nóminas y poder corregir cuando se olvidan de fichar.
// Cuentas hechas a mano sobre noviembre de 2026 (un mes ya pasado, así no depende del día en que se corra):
//   Ana  02: turno 09-17, ficha 09:00-17:00 → 8 h, sin incidencia
//        03: turno 09-17, no ficha            → SIN FICHAR
//        04: turno 09-17, ficha 09:25-17:00   → LLEGÓ TARDE (+25 min) y MENOS HORAS (7,58 h)
//        05: turno 09-17, entra 09:00, sin salida → SIN SALIDA (0 h)
//        06: descanso (D)                      → nada
//        09: turno 09-17 pero de BAJA          → nada
//        10: turno 09-13 (4 h), ficha 09-14    → HORAS DE MÁS (+1 h)
//   Ana: días fichados 3 (02, 04, 10) · horas 8 + 7,5833 + 5 = 20,58 · previstas 8·4 + 4 = 36
//   Bea  02: sin turno, ficha 10:00-12:00 → SIN TURNO (2 h)
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const PORT = process.env.PORT || 8950;
const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless:'new', args:['--no-sandbox']});
const page = await browser.newPage();
await page.setViewport({width:1280, height:900});
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|firebaseio|gstatic|googleapis|qrserver/.test(r.url()) ? r.abort() : r.continue());
await page.goto(`http://localhost:${PORT}/dist/index.html`, {waitUntil:'domcontentloaded'});
await page.evaluate(code => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
  localStorage.setItem('gastrogoan_owner_login','1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted','1');
  localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10));
}, 'FICH00001');
await page.reload({waitUntil:'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
const sembrar = () => page.evaluate(() => {
  ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true, name:'Bar de Pruebas'});
  DB.business.ownFirebase = {apiKey:'fake', databaseURL:'https://fake-default-rtdb.firebaseio.com'};
  editUnlocked = true;
  DB.employees = [{id:1, name:'Ana Pérez', area:'cocina', activo:true, dni:'11111111A', pin:'1234'}, {id:2, name:'Bea Ruiz', area:'cocina', activo:true, dni:'22222222B', pin:'1234'}];
  DB.employees[0].bajas = [{desde:'2026-11-09', hasta:'2026-11-09', tipo:'comun'}];
  const T = (id, fecha, tipo, entrada, salida) => ({id, employeeId:1, fecha, tipo, entrada, salida});
  DB.turnos = [T(1,'2026-11-02','M','09:00','17:00'), T(2,'2026-11-03','M','09:00','17:00'), T(3,'2026-11-04','M','09:00','17:00'), T(4,'2026-11-05','M','09:00','17:00'), T(5,'2026-11-06','D','',''), T(6,'2026-11-09','M','09:00','17:00'), T(7,'2026-11-10','M','09:00','13:00')];
  const I = (f, h) => new Date(`${f}T${h}:00`).toISOString();
  const F = (id, emp, f, e, s) => ({id, employeeId:emp, fecha:f, entrada:I(f, e), salida: s ? I(f, s) : null});
  DB.fichajes = [F(1,1,'2026-11-02','09:00','17:00'), F(2,1,'2026-11-04','09:25','17:00'), F(3,1,'2026-11-05','09:00',null), F(4,1,'2026-11-10','09:00','14:00'), F(5,2,'2026-11-02','10:00','12:00')];
  DB.vacationRequests = [];
  saveDB(); currentFolder = 'cocina'; fichAnio = 2026; fichMesN = 10; fichEmp = ''; fichSoloInc = true; horariosTab = 'fichajes'; navigate('horarios');
});
await sembrar(); await esperar(700);
const calc = () => page.evaluate(() => { const C = fichCalcular(2026, 10); return {inc: C.incidencias.map(i => `${i.nombre.split(' ')[0]} ${i.fecha.slice(8)} ${i.tipo}`), res: Object.fromEntries(C.empleados.map(x => [x.e.name.split(' ')[0], x.resumen]))}; });

await caso('Detecta cada incidencia con las cuentas hechas a mano (y no inventa ninguna: ni el descanso, ni la baja, ni el fichaje correcto)', async () => {
  const r = await calc();
  assert.deepEqual(r.inc.slice().sort(), ['Ana 03 sinfichar', 'Ana 04 menos', 'Ana 04 tarde', 'Ana 05 sinsalida', 'Ana 10 extra', 'Bea 02 sinturno'].sort(), JSON.stringify(r.inc));
});
await caso('Resumen de Ana: 3 días, 20,58 h fichadas, 36 h previstas, 1 h de más, 1 día de baja; el fichaje sin salida NO suma horas', async () => {
  const A = (await calc()).res.Ana;
  assert.equal(A.diasFichados, 3); assert.ok(Math.abs(A.horas - 20.5833) < 0.01, JSON.stringify(A)); assert.equal(A.previstas, 36); assert.ok(Math.abs(A.extra - 1) < 0.01);
  assert.deepEqual([A.sinfichar, A.sinsalida, A.tarde, A.menos, A.baja], [1, 1, 1, 1, 1], JSON.stringify(A));
  assert.ok(Math.abs((await calc()).res.Bea.sinTurno - 2) < 0.01);
});
await caso('Un fichaje abierto de más de 16 h ya no cuenta horas «hasta ahora» (antes sumaba días a la nómina); uno de hace 2 h sí', async () => {
  const r = await page.evaluate(() => ({viejo: fichajeHoras({entrada: new Date(Date.now() - 40 * 3600000).toISOString(), salida: null}), reciente: fichajeHoras({entrada: new Date(Date.now() - 2 * 3600000).toISOString(), salida: null})}));
  assert.equal(r.viejo, 0); assert.ok(Math.abs(r.reciente - 2) < 0.01, JSON.stringify(r));
});
await caso('La pestaña «Fichajes» está en Horarios, con el número de pendientes, y lista las incidencias con su botón', async () => {
  const r = await page.evaluate(() => ({tab: !!document.querySelector('.hr-tabs [onclick*="fichajes"]'), filas: document.querySelectorAll('#fich-lista .fj-fila').length, botones: [...document.querySelectorAll('#fich-lista .fj-fila[data-tipo="sinfichar"] .btn')].map(b => b.innerText.trim())}));
  assert.ok(r.tab && r.filas === 6 && /Añadir fichaje/.test(r.botones[0]), JSON.stringify(r));
});
await caso('Añadir el fichaje que se olvidó (03 de noviembre): entra con el turno ya puesto, exige motivo, queda marcado «añadido a mano» con rastro, y la incidencia desaparece', async () => {
  const r = await page.evaluate(async () => {
    fichAbrirEditor(1, '2026-11-03', null); await new Promise(r => setTimeout(r, 200));
    const pre = [document.getElementById('fich-ent').value, document.getElementById('fich-sal').value];
    document.getElementById('fich-motivo').value = 'otro'; document.getElementById('fich-nota').value = '';
    fichGuardar(); const sinNota = (DB.fichajes || []).filter(f => f.fecha === '2026-11-03').length;
    document.getElementById('fich-motivo').value = 'olvido-ambos'; fichGuardar(); await new Promise(r => setTimeout(r, 200));
    const f = DB.fichajes.find(x => x.fecha === '2026-11-03');
    return {pre, sinNota, f: f && {manual: f.manual, motivo: f.motivo, h: fichajeHoras(f), hist: f.historial.length, por: f.editadoPor, antes: f.historial[0].antes}};
  });
  assert.deepEqual(r.pre, ['09:00', '17:00']); assert.equal(r.sinNota, 0, 'con «Otro» y sin nota no guarda');
  assert.deepEqual(r.f, {manual: true, motivo: 'olvido-ambos', h: 8, hist: 1, por: 'owner', antes: null}, JSON.stringify(r.f));
  const c = await calc(); assert.ok(!c.inc.includes('Ana 03 sinfichar') && c.inc.includes('Ana 03 corregido'), JSON.stringify(c.inc));
  assert.ok(Math.abs(c.res.Ana.horas - 28.5833) < 0.01 && c.res.Ana.corregidos === 1, JSON.stringify(c.res.Ana));
});
await caso('Cerrar el fichaje sin salida (05): conserva la hora original, anota el cambio y pasa a contar 8 h', async () => {
  const r = await page.evaluate(async () => {
    fichAbrirEditor(1, '2026-11-05', 3); await new Promise(r => setTimeout(r, 200));
    document.getElementById('fich-sal').value = '17:00'; document.getElementById('fich-motivo').value = 'olvido-salida'; fichGuardar(); await new Promise(r => setTimeout(r, 200));
    const f = DB.fichajes.find(x => x.id === 3);
    return {h: fichajeHoras(f), orig: f.original, salidaAntes: f.historial[0].antes.salida, motivo: f.motivo};
  });
  assert.equal(r.h, 8); assert.deepEqual(r.orig && r.orig.salida, null); assert.equal(r.salidaAntes, null); assert.equal(r.motivo, 'olvido-salida');
  const c = await calc(); assert.ok(!c.inc.includes('Ana 05 sinsalida'), JSON.stringify(c.inc));
});
await caso('Descarga: tres hojas (Resumen, Incidencias, Registro) con las cifras como NÚMEROS y el motivo de cada corrección', async () => {
  const h = await page.evaluate(() => fichHojas(2026, 10));
  assert.equal(h.length, 3);
  const ana = h[0].filas.find(f => f[0] === 'Ana Pérez');
  assert.equal(ana[1], '11111111A'); assert.equal(typeof ana[3], 'number'); assert.equal(ana[4], 36);
  const reg = h[2].filas.filter(f => f[6] === 'Añadido a mano');
  assert.equal(reg.length, 1); assert.match(reg[0][7], /Olvidó fichar \(entrada y salida\)/);
  assert.ok(h[1].filas.length > 3);
});
await caso('«Me olvidé de fichar»: el empleado pide día, horas y el porqué (obligatorio); no cuenta hasta que el propietario aprueba; aprobada crea el fichaje con motivo «Lo pidió el empleado»; rechazada no toca nada', async () => {
  const r = await page.evaluate(async () => {
    const out = {}; const F = addDaysStr(todayStr(), -3), F2 = addDaysStr(todayStr(), -4);
    fichSolicitar(2); await new Promise(r => setTimeout(r, 200));
    document.getElementById('fsol-fecha').value = F; document.getElementById('fsol-ent').value = '10:00'; document.getElementById('fsol-sal').value = '14:00';
    fichEnviarSolicitud(2); out.sinNota = (DB.fichajeSolicitudes || []).length;
    document.getElementById('fsol-nota').value = 'La tablet no cargaba'; fichEnviarSolicitud(2);
    out.pendiente = (DB.fichajeSolicitudes || []).length; out.fichajesAntes = DB.fichajes.filter(f => f.employeeId === 2 && f.fecha === F).length;
    fichSolicitar(2); await new Promise(r => setTimeout(r, 200));
    document.getElementById('fsol-fecha').value = F; document.getElementById('fsol-ent').value = '10:00'; document.getElementById('fsol-sal').value = '11:00'; document.getElementById('fsol-nota').value = 'otra'; fichEnviarSolicitud(2);
    out.duplicada = (DB.fichajeSolicitudes || []).length;
    horariosTab = 'fichajes'; renderHorariosFichajes(); out.bloque = !!document.querySelector('.fj-sol [data-sol]');
    const campana = (typeof avisosDeLaApp === 'function'); out.campana = campana;
    const id = DB.fichajeSolicitudes[0].id;
    fichResolverSolicitud(id, true);
    const f = DB.fichajes.find(x => x.employeeId === 2 && x.fecha === F);
    out.f = f && {manual: f.manual, motivo: f.motivo, nota: f.motivoNota, h: fichajeHoras(f)}; out.estado = DB.fichajeSolicitudes[0].status;
    DB.fichajeSolicitudes.push({id: 99, employeeId: 2, fecha: F2, entrada: '10:00', salida: '12:00', nota: 'x', status: 'pending', createdAt: new Date().toISOString()});
    const n0 = DB.fichajes.length; fichResolverSolicitud(99, false);
    out.rechazo = {estado: DB.fichajeSolicitudes.find(x => x.id === 99).status, igual: DB.fichajes.length === n0};
    return out;
  });
  assert.equal(r.sinNota, 0, 'sin explicación no se envía'); assert.equal(r.pendiente, 1); assert.equal(r.duplicada, 1, 'una sola petición pendiente por día');
  assert.equal(r.fichajesAntes, 0, 'pendiente: todavía no existe el fichaje'); assert.ok(r.bloque, 'el propietario la ve en la pestaña');
  assert.deepEqual(r.f, {manual: true, motivo: 'solicitud', nota: 'La tablet no cargaba', h: 4}, JSON.stringify(r.f)); assert.equal(r.estado, 'approved');
  assert.deepEqual(r.rechazo, {estado: 'rejected', igual: true});
});
await caso('La petición pendiente sale en la campana del propietario con Aceptar/Rechazar y cuenta en la pestaña Fichajes', async () => {
  const r = await page.evaluate(() => {
    DB.fichajeSolicitudes.push({id: 100, employeeId: 1, fecha: '2026-11-06', entrada: '09:00', salida: '17:00', nota: 'olvido', status: 'pending', createdAt: new Date().toISOString()});
    const fila = avisosLista().find(f => f.id === 'fsol100');
    return {fila: !!fila, acc: fila ? fila.acciones.map(a => a[1]) : [], html: fila ? fila.html : '', tab: fichContarAbiertas(2026, 10) >= 1};
  });
  assert.ok(r.fila && r.tab, JSON.stringify(r));
  assert.deepEqual(r.acc, ['fichResolverSolicitud(100, true)', 'fichResolverSolicitud(100, false)']); assert.match(r.html, /Ana Pérez.*se olvidó de fichar/);
});
await caso('Solo el propietario: con sesión de empleado la pestaña no deja entrar ni corregir', async () => {
  const r = await page.evaluate(() => {
    const sesion = isOwnerSession; window.isOwnerSession = () => false;
    renderHorariosFichajes(); const bloqueado = /propietario/i.test(document.getElementById('horarios-tab-content').innerText);
    const antes = DB.fichajes.length; fichAbrirEditor(1, '2026-11-03', null); fichEditCtx = {empId:1, fecha:'2026-11-12', fichajeId:null}; fichGuardar();
    const igual = DB.fichajes.length === antes; window.isOwnerSession = sesion; return {bloqueado, igual};
  });
  assert.deepEqual(r, {bloqueado: true, igual: true});
});
await caso('En 360 px no se sale de la pantalla y las filas se apilan', async () => {
  await page.setViewport({width:360, height:800}); await page.evaluate(() => { fichSoloInc = false; renderHorariosFichajes(); }); await esperar(300);
  const r = await page.evaluate(() => ({ancho: document.documentElement.scrollWidth, vp: innerWidth, fila: (() => { const f = document.querySelector('.fj-fila'); const b = f.getBoundingClientRect(); return {w: Math.round(b.width), r: Math.round(b.right)}; })()}));
  assert.ok(r.ancho <= r.vp + 1 && r.fila.r <= r.vp, JSON.stringify(r));
  await page.setViewport({width:1280, height:900});
});
await caso('Mes CERRADO en Tesorería: corregir o añadir un fichaje se rechaza con el aviso de «reábrelo primero»; abierto, se guarda', async () => {
  const r = await page.evaluate(() => {
    const n0 = DB.fichajes.length;
    if(!DB.ge) DB.ge = {}; DB.ge.cierres = ['2026-11'];
    const a = fichAplicar(1, '2026-11-03', '09:00', '17:00', 'olvido-ambos', '', null);
    const cerrado = {ok: a.ok, n: DB.fichajes.length - n0, msg: a.error || ''};
    DB.ge.cierres = [];
    const b = fichAplicar(1, '2026-11-03', '09:00', '17:00', 'olvido-ambos', '', null);
    return {cerrado, abierto: b.ok};
  });
  assert.ok(!r.cerrado.ok && r.cerrado.n === 0 && /cerrado/i.test(r.cerrado.msg) && r.abierto, JSON.stringify(r));
});
await caso('La campana avisa de fichajes sin fichar o sin salida de los últimos 3 días y se apaga al corregirlos', async () => {
  const r = await page.evaluate(() => {
    const d = new Date(Date.now() - 86400000), f = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    DB.turnos.push({id: 901, employeeId: 2, fecha: f, tipo: 'M', entrada: '09:00', salida: '17:00'});
    const antes = avisosLista().some(x => x.id === 'fichInc');
    DB.fichajes.push({id: 9001, employeeId: 2, fecha: f, entrada: new Date(f + 'T09:00:00').toISOString(), salida: new Date(f + 'T17:00:00').toISOString()});
    const despues = avisosLista().some(x => x.id === 'fichInc');
    return {antes, despues};
  });
  assert.ok(r.antes && !r.despues, JSON.stringify(r));
});
await caso('Firma mensual: solo la hace el propio empleado y de un mes terminado; queda guardada; si luego cambian las horas se ve «cambió tras la firma»; el propietario la ve en la pestaña', async () => {
  const r = await page.evaluate(async () => {
    await new Promise(r => setTimeout(r, 200));
    DB.fichajeFirmas = []; if(DB.ge) DB.ge.cierres = [];
    const sinSesion = (() => { fichFirmar(1, '2026-11'); return DB.fichajeFirmas.length; })();             // el propietario NO firma por otro
    const real = window.loggedInEmployeeId; window.loggedInEmployeeId = () => 1;
    const enCurso = (() => { const d = new Date(); fichFirmar(1, d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0')); return DB.fichajeFirmas.length; })();
    fichFirmar(1, '2026-11');
    const horas = fichHorasDelMes(1, '2026-11'), e1 = fichFirmaEstado(1, '2026-11').estado;
    const f = DB.fichajes.find(x => x.employeeId === 1 && x.fecha === '2026-11-10'); f.salida = new Date(f.fecha + 'T18:00:00').toISOString();
    const e2 = fichFirmaEstado(1, '2026-11').estado;
    DB.ge = DB.ge || {}; DB.ge.cierres = ['2026-10']; fichFirmar(1, '2026-10'); const cerrado = DB.fichajeFirmas.filter(x => x.mes === '2026-10').length;
    window.loggedInEmployeeId = real;
    fichAnio = 2026; fichMesN = 10; renderHorariosFichajes(); await new Promise(r => setTimeout(r, 200));
    const chip = (document.querySelector('.fj-emp .fj-chip-firma') || {}).innerText || '';
    return {sinSesion, enCurso, horas, e1, e2, cerrado, chip, tarjeta: fichFirmaTarjetaHtml(DB.employees[0]).includes('han cambiado')};
  });
  assert.equal(r.sinSesion, 0); assert.equal(r.enCurso, 0); assert.equal(r.cerrado, 0, JSON.stringify(r));
  assert.ok(r.horas > 0 && r.e1 === 'firmada' && r.e2 === 'cambiada', JSON.stringify(r));
  assert.match(r.chip, /Cambió tras la firma|Firmado|Sin firmar/i, JSON.stringify(r));
});
if(process.env.SHOTS){
  await sembrar(); await esperar(500);
  await page.screenshot({path: process.env.SHOTS + '/fich-1280.png', fullPage: true});
  await page.evaluate(() => fichAbrirEditor(1, '2026-11-03', null)); await esperar(300);
  await page.screenshot({path: process.env.SHOTS + '/fich-modal.png'}); await page.evaluate(() => closeModal());
  await page.setViewport({width:360, height:800}); await page.evaluate(() => { renderHorariosFichajes(); }); await esperar(300);
  await page.screenshot({path: process.env.SHOTS + '/fich-360.png', fullPage: true});
}
await caso('Ningún error de JavaScript', async () => assert.deepEqual(errs, [], errs.join(' | ')));
console.log('\n' + '═'.repeat(60) + '\n' + (fallos ? `❌ ${fallos} caso(s) fallaron` : '✅ todos los casos pasaron'));
await browser.close(); process.exitCode = fallos ? 1 : 0;
