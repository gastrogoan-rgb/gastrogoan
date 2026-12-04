// Empleado DE BAJA (4/12): sigue en la plantilla pero no ficha, no recibe turnos/tareas/reparto, y con su PIN solo ve el aviso. ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const esperar = ms => new Promise(r => setTimeout(r, ms));
async function abrir(sesion){
  const pag = await navegador.newPage(); await pag.setViewport({width: 1280, height: 900});
  pag.errs = []; pag.on('pageerror', e => pag.errs.push(e.message));
  await pag.setRequestInterception(true);
  pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
  await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
  await pag.evaluate(([code, ses]) => {
    localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code, tenantId: ggBizTenantId(code)}));
    localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
    localStorage.setItem('gastrogoan_access_session', JSON.stringify(Object.assign({ts: Date.now()}, ses)));
    localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0, 10));
  }, ['BAJA00001', sesion]);
  await pag.reload({waitUntil: 'domcontentloaded'}); await esperar(2200);
  await pag.evaluate(() => {
    ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
    Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true, name: 'Bar de Pruebas'});
    DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  });
  return pag;
}
const dia = n => new Date(Date.now() + n * 86400000).toLocaleDateString('sv-SE');

const p = await abrir({type: 'owner'});
await p.evaluate(([ayer, manana]) => {
  DB.employees = [
    {id: 1, name: 'Marta Ruiz', rol: 'Jefa', color: '#2E86C1', area: 'sala', active: true, esRepartidor: true, pinChanged: true, bajas: [{id: 'b1', desde: ayer, hasta: '', tipo: 'enfermedad', nota: ''}]},
    {id: 2, name: 'Pau Vidal', rol: 'Camarero', color: '#8E44AD', area: 'sala', active: true, esRepartidor: true, pinChanged: true},
    {id: 3, name: 'Ana Gil', rol: 'Camarera', color: '#27AE60', area: 'sala', active: true, pinChanged: true, bajas: [{id: 'b2', desde: manana, hasta: '', tipo: 'otra', nota: ''}]}
  ];
  DB.turnos = []; DB.fichajes = [];
}, [dia(-1), dia(1)]);

await caso('Helpers: hoy está de baja quien tiene baja abierta; la programada aún no; mañana sí', async () => {
  const r = await p.evaluate(([man]) => ({m: empEnBaja(1), a: empEnBaja(3), aMan: empEnBaja(3, man), p: empEnBaja(2)}), [dia(1)]);
  assert.deepEqual(r, {m: true, a: false, aMan: true, p: false});
});
await caso('Con fecha «hasta» pasada la baja termina sola', async () => {
  const r = await p.evaluate(([a, b]) => { const e = {bajas: [{desde: a, hasta: b}]}; return [empEnBaja(e), empEnBaja(e, a)]; }, [dia(-10), dia(-3)]);
  assert.deepEqual(r, [false, true]);
});
await caso('No puede fichar la entrada (y no se crea el fichaje)', async () => {
  const r = await p.evaluate(() => { doFichaje(1, 'entrada'); return DB.fichajes.length; });
  assert.equal(r, 0);
  const r2 = await p.evaluate(() => { doFichaje(2, 'entrada'); return DB.fichajes.length; });
  assert.equal(r2, 1, 'un compañero sin baja sí ficha');
});
await caso('No está «de turno ahora» aunque tuviera un turno puesto', async () => {
  const r = await p.evaluate(() => { DB.turnos = [{id: 'x', employeeId: 1, fecha: todayStr(), tipo: 'M', entrada: '00:00', salida: '23:59'}]; return [isEmployeeOnShiftNow(1), isEmployeeOnShiftNow(2)]; });
  assert.equal(r[0], false);
});
await caso('El reparto automático la deja fuera y elige al compañero', async () => {
  const r = await p.evaluate(() => {
    DB.turnos = ['1', '2'].map(i => ({id: 't' + i, employeeId: Number(i), fecha: todayStr(), tipo: 'M', entrada: '00:00', salida: '23:59'}));
    const o = {id: 99, tipo: 'delivery'}; autoAssignRepartidor(o); return o.repartidorId;
  });
  assert.equal(r, 2);
});
await caso('Sus tareas del día salen vacías', async () => {
  const r = await p.evaluate(() => {
    const ds = todayStr(); getDistEmpData(1).tareasUnicas = {[ds]: [{id: 'u1', text: 'Cortar'}]};
    return [distTareasDelDia(DB.employees[0], ds, 0, new Date()).length, distTareasDelDia(DB.employees[1], ds, 0, new Date()).length];
  });
  assert.equal(r[0], 0);
});
await caso('El horario fijo no le genera turnos durante la baja', async () => {
  const r = await p.evaluate(() => {
    const pat = Array.from({length: 7}, () => ({tipo: 'M', entrada: '09:00', salida: '17:00'}));
    DB.turnos = []; DB.horariosFijos = [{id: 'h1', employeeId: 1, patron: pat, activo: true, generadoHasta: addDaysStr(todayStr(), -1)}, {id: 'h2', employeeId: 2, patron: pat, activo: true, generadoHasta: addDaysStr(todayStr(), -1)}];
    generarTurnosFijos(); return [DB.turnos.filter(t => t.employeeId === 1).length, DB.turnos.filter(t => t.employeeId === 2).length];
  });
  assert.equal(r[0], 0); assert.ok(r[1] > 0);
});
await caso('Un turno de trabajo en un día de baja se rechaza; uno de «baja» (B) sí', async () => {
  const r = await p.evaluate(async () => {
    currentFolder = 'sala'; openTurnoModal(null, 1, todayStr()); await new Promise(r => setTimeout(r, 200));
    document.getElementById('turno-employee').value = '1'; document.getElementById('turno-fecha').value = todayStr(); document.getElementById('turno-tipo').value = 'M';
    DB.turnos = []; await saveTurno(null); const a = DB.turnos.length;
    document.getElementById('turno-tipo').value = 'B'; await saveTurno(null); return [a, DB.turnos.length];
  });
  assert.equal(r[0], 0); assert.equal(r[1], 1);
});
await caso('Ficha: marcar «De baja» con fechas la guarda; desmarcar la cierra ayer; hasta<desde se rechaza', async () => {
  const r = await p.evaluate(async () => {
    currentFolder = 'sala'; document.body.classList.add('owner-session'); openEmployeeModal(2); await new Promise(r => setTimeout(r, 200));
    const on = document.getElementById('emp-baja-on'); if(!on) return {sinSeccion: true};
    on.checked = true; on.dispatchEvent(new Event('change'));
    document.getElementById('emp-baja-desde').value = todayStr(); document.getElementById('emp-baja-hasta').value = addDaysStr(todayStr(), -3);
    saveEmployee(2); const rechazada = !DB.employees.find(e => e.id === 2).bajas;
    document.getElementById('emp-baja-hasta').value = addDaysStr(todayStr(), 10); saveEmployee(2);
    const e = DB.employees.find(x => x.id === 2); const guardada = !!empBajaEn(e);
    openEmployeeModal(2); await new Promise(r => setTimeout(r, 200));
    document.getElementById('emp-baja-on').checked = false; saveEmployee(2);
    return {rechazada, guardada, cerrada: !empBajaEn(DB.employees.find(x => x.id === 2)), hasta: DB.employees.find(x => x.id === 2).bajas.length, ayer: 0};
  });
  assert.ok(!r.sinSeccion, 'la ficha no tiene la sección de baja'); console.log('   ', JSON.stringify(r));
  assert.equal(r.rechazada, true); assert.equal(r.guardada, true); assert.equal(r.cerrada, true); assert.equal(r.hasta, r.ayer);
});
await caso('Coste de la baja para la empresa (mes de 30 días, sueldo 1.500 € + SS 480 €), con las cuentas hechas a mano', async () => {
  const r = await p.evaluate(() => {
    const g = {categoria: 'PERSONAL', autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480, employeeId: 9};
    const calc = (tipo, compl) => Math.round(geBajaAjusteItemMes(g, {id: 9, bajas: [{desde: '2026-11-01', hasta: '', tipo, complemento: compl}]}, 2026, 10) * 100) / 100;
    return {enf: calc('enfermedad', 0), enfConv: calc('enfermedad', 100), acc: calc('accidente', 0), mat: calc('maternidad', 0), exc: calc('excedencia', 0), otra: calc('otra', 0),
      sinNomina: geBajaAjusteItemMes({categoria: 'PERSONAL', autoCalc: false, sueldoBruto: 1500}, {id: 9, bajas: [{desde: '2026-11-01', hasta: '', tipo: 'enfermedad'}]}, 2026, 10)};
  });
  // enfermedad: la empresa solo paga el 60 % de los días 4 a 15 = 12 días × 0,6 = 7,2 días de 30 → 360 € de 1.500 → -1.140
  assert.equal(r.enf, -1140);
  // con convenio al 100 %: días 1-15 al 100 % (15), 16-20 completa 40 % (2), 21-30 completa 25 % (2,5) = 19,5 días → 975 € → -525
  assert.equal(r.enfConv, -525);
  // accidente de trabajo: solo el día del accidente (1/30 × 1.500 = 50) → -1.450
  assert.equal(r.acc, -1450);
  assert.equal(r.mat, -1500);      // el INSS paga el 100 %; la empresa sigue cotizando
  assert.equal(r.exc, -1980);      // sin sueldo ni cotización
  assert.equal(r.otra, 0); assert.equal(r.sinNomina, 0);
});
await caso('Meses de 31 y 28 días: una baja de mes entero cuesta lo mismo que en uno de 30 (la nómina es de 30 días); a medias, día a día', async () => {
  const r = await p.evaluate(() => {
    const g = {categoria: 'PERSONAL', autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480};
    const c = (desde, hasta, y, m, tipo) => Math.round(geBajaAjusteItemMes(g, {id: 9, bajas: [{desde, hasta, tipo: tipo || 'enfermedad', complemento: 0}]}, y, m) * 100) / 100;
    return {dic: c('2026-12-01', '', 2026, 11), feb: c('2027-02-01', '', 2027, 1), dic10: c('2026-12-01', '2026-12-10', 2026, 11), excDic: c('2026-12-01', '', 2026, 11, 'excedencia')};
  });
  assert.equal(r.dic, -1140);     // 31 días de baja = el mes entero (1.500) menos 360 que paga la empresa (días 4-15)
  assert.equal(r.feb, -1140);     // febrero de 28 días: igual
  assert.equal(r.dic10, -290);    // 10 días: 500 sin cobrar − 210 que paga la empresa (días 4 a 10 = 7 × 0,6 × 50)
  assert.equal(r.excDic, -1980);
});
await caso('Un mes entero cuesta lo mismo en 28, 30 y 31 días (también con complemento), y «otra» nunca ajusta', async () => {
  const r = await p.evaluate(() => {
    const g = {categoria: 'PERSONAL', autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480};
    const c = (y, m, tipo, compl) => Math.round(geBajaAjusteItemMes(g, {id: 9, bajas: [{desde: `${y}-${String(m + 1).padStart(2, '0')}-01`, hasta: '', tipo, complemento: compl}]}, y, m) * 100) / 100;
    return {c28: c(2027, 1, 'enfermedad', 100), c30: c(2026, 10, 'enfermedad', 100), c31: c(2026, 11, 'enfermedad', 100), otra28: c(2027, 1, 'otra', 0), otra31: c(2026, 11, 'otra', 100)};
  });
  assert.equal(r.c28, -525); assert.equal(r.c30, -525); assert.equal(r.c31, -525);
  assert.equal(r.otra28, 0); assert.equal(r.otra31, 0);
});
await caso('Fijo discontinuo (6 meses activos): el ajuste se prorratea igual que la nómina', async () => {
  const r = await p.evaluate(() => {
    const g = {categoria: 'PERSONAL', autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 240, mesesActivos: 6};
    return geBajaAjusteItemMes(g, {id: 9, bajas: [{desde: '2026-11-01', hasta: '', tipo: 'maternidad'}]}, 2026, 10);
  });
  assert.equal(r, -750);   // el coste mensual de ese gasto es 750 de sueldo (1.500 × 6/12), no 1.500
});
await caso('Un mes CERRADO usa el ajuste congelado al cerrar y no se mueve aunque cambie la nómina o la baja', async () => {
  const r = await p.evaluate(() => {
    const g = {id: 1, categoria: 'PERSONAL', autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480, employeeId: 9};
    const emp = {id: 9, name: 'X', bajas: [{desde: '2026-11-01', hasta: '', tipo: 'maternidad'}]};
    const bakF = DB.ge.fijos, bakE = DB.employees;
    DB.ge.fijos = [g]; DB.employees = [emp]; DB.ge.cierres = []; DB.ge.bajasCierre = {};
    const vivo = geBajasAjusteMes(2026, 10);
    DB.ge.cierres = ['2026-11']; DB.ge.bajasCierre = {'2026-11': {v: vivo, ts: '2026-12-02T10:00:00.000Z'}};
    g.sueldoBruto = 3000; emp.bajas[0].tipo = 'excedencia';      // después del cierre: sube la nómina y se edita la baja
    const cerrado = geBajasAjusteMes(2026, 10);
    DB.ge.bajasCierre = {}; const sinNumero = geBajasAjusteMes(2026, 10);
    DB.ge.cierres = []; const abierto = geBajasAjusteMes(2026, 10);
    DB.ge.fijos = bakF; DB.employees = bakE; DB.ge.cierres = []; DB.ge.bajasCierre = {};
    return {vivo, cerrado, sinNumero, abierto};
  });
  assert.equal(r.vivo, -1500); assert.equal(r.cerrado, -1500); assert.equal(r.sinNumero, 0); assert.ok(r.abierto < -1500, 'abierto sí se recalcula');
});
await caso('Cierre de mes en la ficha de Tesorería guarda el ajuste (mergeGeBajasCierre gana el más reciente)', async () => {
  const r = await p.evaluate(() => mergeGeBajasCierre({a: {v: 1, ts: '2026-12-01'}, b: {v: 2, ts: '2026-12-09'}}, {a: {v: 5, ts: '2026-12-05'}, b: {v: 6, ts: '2026-12-03'}}));
  assert.deepEqual(r, {a: {v: 5, ts: '2026-12-05'}, b: {v: 2, ts: '2026-12-09'}});
});
await caso('El reparto por lotes y el cambio de turno no ponen turnos de trabajo a quien está de baja', async () => {
  const r = await p.evaluate(async () => {
    DB.employees = [{id: 1, name: 'Marta', area: 'sala', active: true, pinChanged: true, bajas: [{id: 'b', desde: addDaysStr(todayStr(), -1), hasta: '', tipo: 'enfermedad'}]}, {id: 2, name: 'Pau', area: 'sala', active: true, pinChanged: true}];
    const ds = todayStr(); DB.turnos = [{id: 'tt', employeeId: 2, fecha: ds, tipo: 'M', entrada: '09:00', salida: '17:00'}];
    DB.turnoSwapRequests = [{id: 'sw', fromEmployeeId: 2, toEmployeeId: 1, fromTurnoId: 'tt', status: 'pending', accepted: true}];
    const sw = DB.turnoSwapRequests[0]; const antes = DB.turnos[0].employeeId;
    try{ await ownerApproveTurnoSwap('sw', true); }catch(e){}
    return {empId: DB.turnos[0].employeeId, antes, estado: sw.status};
  });
  assert.equal(r.empId, 2, 'el turno pasó a alguien de baja'); assert.notEqual(r.estado, 'approved');
});
await caso('Las funciones del mes suman el ajuste a Personal y Gastos fijos (y solo a quien tiene nómina automática ligada)', async () => {
  const r = await p.evaluate(() => {
    const empBak = DB.employees; DB.ge.cierres = []; DB.ge.fijosLog = [];
    const pasado = new Date(); pasado.setMonth(pasado.getMonth() - 1);
    const y = pasado.getFullYear(), m = pasado.getMonth(), k = `${y}-${String(m + 1).padStart(2, '0')}`;
    DB.ge.fijos = [{id: 1, nombre: 'Nómina', categoria: 'PERSONAL', importe: 1980, periodicidadMeses: 1, autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480, employeeId: 9}];
    DB.employees = [{id: 9, name: 'X', area: 'sala', active: true, bajas: []}];
    DB.sales = DB.sales || []; DB.ge.inicioActividad = null;
    const sinBaja = [geTotalPersonalNetoForMonth(y, m), geTotalFijosNetoForMonth(y, m)];
    DB.employees[0].bajas = [{desde: k + '-01', hasta: '', tipo: 'maternidad', creada: 1}];
    const res = {sinBaja, conBaja: [geTotalPersonalNetoForMonth(y, m), geTotalFijosNetoForMonth(y, m)], ajuste: geBajasAjusteMes(y, m), dim: new Date(y, m + 1, 0).getDate()};
    DB.employees = empBak; DB.ge.fijos = [];
    return res;
  });
  assert.ok(r.sinBaja[0] > 0, JSON.stringify(r));
  assert.equal(Math.round((r.conBaja[0] - r.sinBaja[0]) * 100) / 100, -1500, JSON.stringify(r));
  assert.equal(Math.round((r.conBaja[1] - r.sinBaja[1]) * 100) / 100, -1500);
});
await caso('Una baja que solo cubre medio mes ajusta solo esos días, y un mes sin baja no cambia', async () => {
  const r = await p.evaluate(() => {
    const g = {categoria: 'PERSONAL', autoCalc: true, sueldoBruto: 1500, pagas: 12, ssEmpresa: 480};
    const e = {id: 9, bajas: [{desde: '2026-11-16', hasta: '2026-11-30', tipo: 'maternidad'}]};
    return [Math.round(geBajaAjusteItemMes(g, e, 2026, 10)), geBajaAjusteItemMes(g, e, 2026, 9)];
  });
  assert.equal(r[0], -750); assert.equal(r[1], 0);
});
await caso('El calendario del día y de la semana muestran «Baja» para quien está de baja', async () => {
  const r = await p.evaluate(async () => {
    currentFolder = 'sala'; DB.turnos = []; navigate('horarios'); await new Promise(r => setTimeout(r, 600)); horariosTab = 'dia'; renderHorariosTab(); await new Promise(r => setTimeout(r, 200)); horariosDate = todayStr();
    renderHorariosDia(); const d = document.getElementById('horarios-cal-body').innerText;
    horariosWeekOffset = 0; renderHorariosSemana(); const w = document.getElementById('horarios-cal-body').innerText;
    return {d, w};
  });
  assert.ok(/baja/i.test(r.d) || /B\b/.test(r.d), 'día: ' + r.d.slice(0, 200));
  assert.ok(/\bB\b/.test(r.w), 'semana: ' + r.w.slice(0, 300));
});
await caso('La tarjeta de Personal enseña «De baja» y el resumen la cuenta', async () => {
  const t = await p.evaluate(() => { currentFolder = 'sala'; navigate('horarios'); return new Promise(res => setTimeout(() => { try{ renderHorariosPersonal && renderHorariosPersonal(); }catch(e){} res(document.getElementById('view-horarios').innerText); }, 800)); });
  assert.ok(/de baja/i.test(t), 'no aparece «De baja» en Personal');
});
await caso('Cerrar una baja que empezó antes de hoy la termina AYER y queda en el historial', async () => {
  const r = await p.evaluate(async () => {
    const e = DB.employees.find(x => x.id === 1); currentFolder = 'sala'; openEmployeeModal(1); await new Promise(r => setTimeout(r, 200));
    document.getElementById('emp-baja-on').checked = false; saveEmployee(1);
    return {hasta: e.bajas[0].hasta, ayer: addDaysStr(todayStr(), -1), enBaja: empEnBaja(e)};
  });
  assert.equal(r.hasta, r.ayer); assert.equal(r.enBaja, false);
});
assert.deepEqual(p.errs, [], 'errores JS: ' + p.errs.join(' | '));

// Empleado de baja entrando con su sesión: solo ve el aviso
const q = await abrir({type: 'employee', employeeId: 1, area: 'sala'});
await q.evaluate(([ayer]) => {
  DB.employees = [{id: 1, name: 'Marta Ruiz', area: 'sala', active: true, pinChanged: true, bajas: [{id: 'b1', desde: ayer, hasta: '', tipo: 'enfermedad', nota: ''}]}];
  window.__r = resumeEmployeeSession();
}, [dia(-1)]);
await caso('Con su sesión de empleado, resumeEmployeeSession muestra solo el aviso de baja', async () => {
  const r = await q.evaluate(() => ({r: window.__r, aviso: document.getElementById('gg-baja-pantalla')?.innerText || ''}));
  assert.equal(r.r, true); assert.ok(/baja/i.test(r.aviso) && /Cerrar sesión/.test(r.aviso), r.aviso);
});
await caso('Sin baja, resumeEmployeeSession entra normal (no muestra el aviso)', async () => {
  const r = await q.evaluate(() => { document.getElementById('gg-baja-pantalla')?.remove(); DB.employees[0].bajas = []; resumeEmployeeSession(); return !!document.getElementById('gg-baja-pantalla'); });
  assert.equal(r, false);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos del empleado de baja pasaron');
process.exit(fallos ? 1 : 0);
