import fs from 'fs';
// Plan 360°: los fallos que encontró la auditoría del 28/09, fijados para
// que no vuelvan. Todos salen de la misma raíz: el Plan 360 lo escriben DOS
// (el coach desde su panel y el negocio desde su app) contra una nube que
// NO guarda listas ni objetos vacíos.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const browser = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox'], headless:true});
const res = [];
async function caso(nombre, fn){
  try{ const d = await fn(); console.log(`✅ ${nombre}${d ? '  → ' + d : ''}`); res.push(true); }
  catch(e){ console.log(`❌ ${nombre}\n     ⤷ ${e.message}`); res.push(false); }
}
const page = await browser.newPage();
const errs = []; page.on('pageerror', e => errs.push(e.message));
await page.setRequestInterception(true);
page.on('request', r => /firebase|gstatic|github|googleapis/.test(r.url()) ? r.abort() : r.continue());
await page.setViewport({width: 1000, height: 900});
await page.goto('http://localhost:8950/index.html', {waitUntil: 'domcontentloaded'});
await page.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'PLAN3601', tenantId: ggBizTenantId('PLAN3601')}));
  localStorage.setItem('gastrogoan_owner_login', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
});
await page.reload({waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 2200));
await page.evaluate(() => {
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true, name: 'Casa Prueba'});
  DB.business.ownFirebase = {apiKey: 'fake', databaseURL: 'https://fake-default-rtdb.firebaseio.com'};
  DB.business.plan360 = true; ensurePlan360Program();
  DB.business.plan360WelcomeShown = true;
  DB.business.plan360StartDate = addDaysStr(todayStr(), -8); // hoy es el día 9
  if(!lastSyncedSnapshot) lastSyncedSnapshot = {}; // como tras conectar con la nube
  navigate('plan360');
});

await caso('Un día sin tareas que vuelve de la nube sin `tasks` no tumba el Plan 360', async () => {
  const r = await page.evaluate(() => {
    const remoto = JSON.parse(JSON.stringify(DB.business));
    remoto.plan360Program.forEach(d => { if(d.phase === 'trabajo') delete d.tasks; }); // lo que hace Firebase con []
    applyRemoteBlock('business', remoto);
    renderPlan360Grid(); renderPlan360DayDetail(9); renderPlan360SummaryPage();
    return DB.business.plan360Program.filter(d => d.phase === 'trabajo').every(d => Array.isArray(d.tasks));
  });
  assert.ok(r, 'los días de trabajo deberían recuperar su lista de tareas');
  return 'calendario, día y resumen se pintan';
});

await caso('Lo que el negocio marcó y aún no había subido NO se pierde al llegar un cambio del coach', async () => {
  const r = await page.evaluate(() => {
    const d9 = DB.business.plan360Program.find(x => x.day === 9);
    d9.tasks = [{id: 901, title: 'Pesar raciones', status: 'pendiente', note: ''}];
    // Lo último sincronizado con la nube = este estado.
    lastSyncedSnapshot.business = canonicalStringify(DB.business);
    // El negocio marca la tarea como hecha (todavía sin subir)...
    d9.tasks[0].status = 'hecha';
    // ...y llega el bloque del coach, que ha añadido una tarea al día 10.
    const remoto = JSON.parse(lastSyncedSnapshot.business);
    remoto.plan360Program.find(x => x.day === 10).tasks = [{id: 1001, title: 'Tarea nueva del coach', status: 'pendiente'}];
    applyRemoteBlock('business', remoto);
    const p = DB.business.plan360Program;
    return {estado: p.find(x => x.day === 9).tasks[0].status, nueva: (p.find(x => x.day === 10).tasks[0] || {}).title};
  });
  assert.equal(r.estado, 'hecha', 'el «hecha» del negocio se ha perdido');
  assert.equal(r.nueva, 'Tarea nueva del coach', 'la tarea del coach no ha llegado');
  return 'se conservan las dos cosas';
});

await caso('El estado de una tarea va por su id, no por su posición', async () => {
  const r = await page.evaluate(() => {
    const d10 = DB.business.plan360Program.find(x => x.day === 10);
    d10.tasks = [{id: 11, title: 'A', status: 'pendiente'}, {id: 22, title: 'B', status: 'pendiente'}];
    // La pantalla se pintó con B en la posición 1; el coach quita A entretanto.
    d10.tasks = d10.tasks.filter(tk => tk.id !== 11);
    plan360SetTaskEstado(10, 1, 'hecha', 22);
    return d10.tasks.map(tk => tk.title + ':' + tk.status).join(',');
  });
  assert.equal(r, 'B:hecha');
  return r;
});

await caso('La oferta de mantenimiento NO aparece a mitad de programa', async () => {
  const r = await page.evaluate(() => {
    const d2 = DB.business.plan360Program.find(x => x.day === 2);
    d2.objectives = [{id: 1, titulo: 'Bajar el food cost', prioridad: 'prioritario', mediciones: []}];
    DB.business.plan360Cierre = DB.business.plan360Cierre || {kpis: {}, mantenimiento: {}};
    renderPlan360Grid();
    const aDia9 = document.getElementById('plan360-content').textContent.includes(t('plan360.maintenancePlan'));
    DB.business.plan360StartDate = addDaysStr(todayStr(), -31); // programa terminado (también si aquel día fue viernes)
    renderPlan360Grid();
    // 17/11: al acabar sale primero el informe de cierre (paso 1); la oferta de mantenimiento, tras abrirlo.
    const informeDia28 = /Tu informe de cierre/.test(document.getElementById('plan360-content').textContent);
    DB.business.plan360Cierre.informeVistoEn = Date.now();
    renderPlan360Grid();
    const aDia28 = informeDia28 && document.getElementById('plan360-content').textContent.includes(t('plan360.maintenancePlan'));
    delete DB.business.plan360Cierre.informeVistoEn;
    DB.business.plan360StartDate = addDaysStr(todayStr(), -8);
    return {aDia9, aDia28};
  });
  assert.equal(r.aDia9, false, 'con objetivos puestos ya se ofrecía el mantenimiento el día 9');
  assert.equal(r.aDia28, true, 'al acabar el programa sí tiene que aparecer');
  return 'día 9 no · al acabar sí';
});

await caso('30 días; uno antiguo se queda en 28; y con el Día 1 en viernes, el Día 2 es el lunes', async () => {
  const r = await page.evaluate(() => {
    const antes = {prog: DB.business.plan360Program, ini: DB.business.plan360StartDate, hoy: window.todayStr}, o = {};
    const pon = (h, ini) => { window.todayStr = () => h; DB.business.plan360StartDate = ini; };
    o.nuevo = plan360TotalDias(antes.prog); o.viejo = plan360TotalDias(antes.prog.filter(d => d.day <= 28));
    pon('2027-01-15', '2027-01-15'); o.fechas = [1, 2, 3, 30].map(plan360DateForDay);
    o.dias = ['2027-01-15', '2027-01-16', '2027-01-17', '2027-01-18', '2027-02-15'].map(h => { pon(h, '2027-01-15'); return plan360DiaDeHoy(); });
    pon('2027-01-16', '2027-01-15'); renderPlan360Grid(); o.sabado = document.getElementById('plan360-content').innerText;
    pon('2027-01-18', '2027-01-15'); renderPlan360Grid(); o.lunes = document.getElementById('plan360-content').innerText;
    DB.business.plan360Program = antes.prog.filter(d => d.day <= 28); o.viejas = [2, 28].map(plan360DateForDay);
    Object.assign(DB.business, {plan360Program: antes.prog, plan360StartDate: antes.ini}); window.todayStr = antes.hoy; renderPlan360Grid();
    return o;
  });
  assert.deepEqual([r.nuevo, r.viejo], [30, 28]);
  assert.deepEqual(r.fechas, ['2027-01-15', '2027-01-18', '2027-01-19', '2027-02-15']);
  assert.deepEqual(r.dias, [1, 1, 1, 2, 30]);
  assert.match(r.sabado, /El Día 2 es el lunes/); assert.match(r.sabado, /Hoy\s+sáb · 16 ene/); assert.doesNotMatch(r.lunes, /El Día 2 es el lunes/); assert.match(r.lunes, /\/30/);
  assert.deepEqual(r.viejas, ['2027-01-16', '2027-02-11']);
  return 'app: 30 / 28 / viernes → lunes';
});

await caso('El Libro de marca se lee de su propio nodo y solo si es un PDF', async () => {
  const r = await page.evaluate(() => {
    const doc = DB.business.plan360Docs.find(d => d.id === 'identidad');
    doc.sentAt = Date.now(); doc.pdfName = 'libro.pdf'; delete doc.pdfData;
    DB.plan360LibroPdf = {data: 'data:application/pdf;base64,JVBERi0=', nombre: 'libro.pdf'};
    const ok = plan360LibroPdfData(doc);
    DB.plan360LibroPdf = {data: 'javascript:alert(1)'};
    const malo = plan360LibroPdfData(doc);
    return {ok: !!ok, malo};
  });
  assert.ok(r.ok, 'no encuentra el PDF en su nodo');
  assert.equal(r.malo, '', 'aceptó algo que no es un PDF');
  return 'lee el nodo y rechaza lo que no es PDF';
});

await caso('Al cambiar la plantilla del cuestionario inicial, las respuestas se conservan', async () => {
  const r = await page.evaluate(() => {
    const sec = DB.business.plan360Intake.sections[0];
    sec.questions[0].a = 'Respuesta del negocio';
    sec.title = 'Título antiguo que ya no existe'; // fuerza la regeneración
    ensurePlan360Program();
    return DB.business.plan360Intake.sections[0].questions[0].a;
  });
  assert.equal(r, 'Respuesta del negocio');
  return 'respuesta intacta';
});

await caso('Panel del coach: reconoce su propio guardado aunque Firebase quite lo vacío', async () => {
  const coach = await browser.newPage();
  await coach.setRequestInterception(true);
  coach.on('request', r => /firebase|gstatic|googleapis/.test(r.url()) ? r.abort() : r.continue());
  await coach.goto('http://localhost:8950/admin-panel/plan360.html', {waitUntil: 'domcontentloaded'});
  const r = await coach.evaluate(() => {
    const enviado = sinIndefinidos({name: 'X', plan360Program: [{day: 3, phase: 'trabajo', priority: null, reunion: null, tasks: []}], plan360Docs: [{id: 'a', campos: {}}], ventas: 5});
    // Lo que devuelve Firebase: sin null, sin [] ni {}; y el negocio ha cambiado algo FUERA del Plan 360.
    const devuelto = {name: 'X', plan360Program: [{day: 3, phase: 'trabajo'}], plan360Docs: [{id: 'a'}], ventas: 9};
    return {eco: plan360Huella(enviado) === plan360Huella(devuelto), cambioReal: plan360Huella(enviado) !== plan360Huella({...devuelto, plan360StartDate: '2026-10-01'})};
  });
  await coach.close();
  assert.ok(r.eco, 'confunde su propio guardado con un cambio de fuera (y saca al coach al calendario)');
  assert.ok(r.cambioReal, 'no detecta un cambio real del Plan 360');
  return 'eco reconocido · cambio real detectado';
});

await caso('Mantenimiento: el negocio ve su mes, marca SUS tareas y no las entregas del coach', async () => {
  const r = await page.evaluate(() => {
    const clave = plan360MantClave(new Date());
    // Como vuelve de Firebase: la semana 2 sin items (vacía = borrada).
    DB.business.plan360Mant = {meses: {[clave]: {semanas: {
      s1: {canal: 'whatsapp', items: {ga: {tipo: 'entrega', titulo: 'Reporte de la semana', hecho: true, orden: 0}, gb: {tipo: 'tarea', titulo: 'Publicar <b>2</b> reels', orden: 1}}},
      s2: {canal: 'video'},
    }}}};
    renderPlan360Grid();
    const tarjeta = !!document.querySelector('.p360-card[onclick="renderPlan360Mant()"]');
    renderPlan360Mant(clave);
    const html = document.getElementById('plan360-content').innerHTML;
    plan360MantMarcar('s1', 'gb', true);
    plan360MantMarcar('s1', 'ga', false);   // una entrega NO la desmarca el negocio
    const it = DB.business.plan360Mant.meses[clave].semanas.s1.items;
    return {tarjeta, escapado: html.includes('&lt;b&gt;2&lt;/b&gt;'), whatsapp: html.includes('ti-brand-whatsapp'),
      tarea: it.gb.hecho === true && !!it.gb.hechoEn, entrega: it.ga.hecho === true};
  });
  assert.ok(r.tarjeta, 'no aparece la tarjeta de Mantenimiento en el Plan 360');
  assert.ok(r.escapado, 'el título del gadget entra en el HTML sin escapar');
  assert.ok(r.whatsapp, 'no dice por dónde se trabaja esa semana');
  assert.ok(r.tarea, 'la tarea del negocio no queda marcada');
  assert.ok(r.entrega, 'el negocio ha podido desmarcar una entrega del coach');
  return 'tarjeta · escapado · tarea marcada · entrega intocable';
});

await caso('Mantenimiento: respuesta al coach, día concreto, marcador y aviso en el Panel de Control', async () => {
  const r = await page.evaluate(() => {
    // Un mes con una tarea de ESTA semana (sea el lunes que sea) y otra ya pasada.
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7));
    const clave = plan360MantClave(lunes);
    const lista = plan360MantLunes(clave);
    const sk = 's' + (lista.findIndex(d => d.getTime() === lunes.getTime()) + 1);
    const dia = (hoy.getDay() + 6) % 7;   // hoy: cae dentro de esta semana siempre
    DB.business.plan360Mant = {meses: {[clave]: {semanas: {[sk]: {canal: 'video', items: {
      t1: {tipo: 'tarea', titulo: 'Cata con sala', dia, orden: 0},
      e1: {tipo: 'entrega', titulo: 'Reporte de la semana', icono: 'ti-file-analytics', hecho: true, orden: 1},
      e2: {tipo: 'entrega', titulo: 'Videollamada de seguimiento', icono: 'ti-video', hecho: true, orden: 2},
      e3: {tipo: 'entrega', titulo: 'Mal icono', icono: 'ti-x" onmouseover="alert(1)', orden: 3},
    }}}}}};
    DB.preciosHistorial = [{fecha: clave + '-02', antes: 1, despues: 1.2}, {fecha: clave + '-03', antes: 2, despues: 1.5}];
    const pendientes = plan360MantPendientesSemana().length;
    const fechaT1 = plan360MantFechaItem(clave, sk, {dia}).getTime() === hoy.getTime();
    renderDashboard();
    const chip = [...document.querySelectorAll('#dashboard-attention [onclick]')].find(el => /plan360IrAMantenimiento\(\)/.test(el.getAttribute('onclick') || ''));
    const chipN = chip ? chip.querySelector('strong').textContent : null;
    plan360MantMes = clave;
    renderPlan360Mant(clave);
    const html = document.getElementById('plan360-content').innerHTML;
    document.getElementById('p360-mant-resp-' + sk + '-t1').value = 'Hecho, <i>genial</i>';
    plan360MantResponder(sk, 't1');
    const it = DB.business.plan360Mant.meses[clave].semanas[sk].items.t1;
    const html2 = document.getElementById('plan360-content').innerHTML;
    const m = plan360MantMarcador();
    return {pendientes, fechaT1, chipN, iconoLimpio: !html.includes('onmouseover'),
      respuesta: it.respuesta === 'Hecho, <i>genial</i>' && !!it.respuestaEn, respEscapada: html2.includes('Hecho, &lt;i&gt;genial&lt;/i&gt;'),
      marcador: html.includes(t('plan360.mant.scoreTitle')), m};
  });
  assert.equal(r.pendientes, 1, 'la tarea de esta semana no cuenta como pendiente');
  assert.ok(r.fechaT1, 'el día elegido por el coach no cae donde debe');
  assert.equal(r.chipN, '1', 'el Panel de Control no avisa de las tareas del coach');
  assert.ok(r.iconoLimpio, 'un icono venido de la nube se cuela en el HTML');
  assert.ok(r.respuesta, 'la respuesta del negocio no se guarda');
  assert.ok(r.respEscapada, 'la respuesta del negocio entra sin escapar');
  assert.ok(r.marcador, 'no se ve «Lo que llevamos juntos»');
  assert.deepEqual([r.m.reportes, r.m.llamadas, r.m.subidas], [1, 1, 1], 'el marcador cuenta mal: ' + JSON.stringify(r.m));
  return 'aviso en el panel · día · respuesta escapada · marcador ' + JSON.stringify(r.m);
});

await caso('Mantenimiento (panel): el mes tipo son 4 lunes, con claves que Firebase no convierte en lista', async () => {
  const coach = await browser.newPage();
  await coach.setRequestInterception(true);
  coach.on('request', r => /firebase|gstatic|googleapis/.test(r.url()) ? r.abort() : r.continue());
  await coach.goto('http://localhost:8950/admin-panel/plan360.html', {waitUntil: 'domcontentloaded'});
  const r = await coach.evaluate(() => {
    remoteBiz = {name: 'X'};
    saveRemoteBiz = () => {};
    let grid = document.getElementById('client-grid');
    if(!grid){ grid = document.createElement('div'); grid.id = 'client-grid'; document.body.appendChild(grid); }
    renderMantPage('2026-11');           // noviembre de 2026: 5 lunes
    mantAplicarPlantilla();
    const mes = remoteBiz.plan360Mant.meses['2026-11'];
    const claves = Object.keys(mes.semanas).sort();
    const canales = ['s1', 's2', 's3', 's4'].map(k => mes.semanas[k].canal).join(',');
    const tareasS1 = Object.values(mes.semanas.s1.items).filter(i => i.tipo === 'tarea').length;
    const iconos = MANT_GADGETS.map(g => g.icono);
    const sugOct = mantSugerencias('2026-10').map(g => g.titulo);
    // Mover: la misma tarea (id, marca y respuesta) en otra semana.
    const idS1 = Object.keys(mes.semanas.s1.items)[0];
    mes.semanas.s1.items[idS1].respuesta = 'ok';
    mes.semanas.s1.items[idS1].respuestaEn = Date.now();
    mantMover('s1', idS1, 's3');
    const movida = !mes.semanas.s1.items[idS1] && mes.semanas.s3.items[idS1] && mes.semanas.s3.items[idS1].respuesta === 'ok';
    mantCambiarDia('s3', idS1, '3');
    const jueves = mantFechaItem('2026-11', 's3', mes.semanas.s3.items[idS1]) === '2026-11-19';
    // «Mi semana»: el lunes 16/11/2026 es el 3º lunes.
    const res = mantResumenNegocio(remoteBiz.plan360Mant, '2026-11-18', 0);
    const resVisto = mantResumenNegocio(remoteBiz.plan360Mant, '2026-11-18', Date.now() + 1000);
    return {movida, jueves, semana: {canal: res.canal, tuyas: res.tuyas.length > 0, atrasadas: res.atrasadas.length > 0, resp: res.respuestas.length, respVisto: resVisto.respuestas.length},
      claves, canales, tareasS1, lunes: mantLunesDelMes('2026-11').length, iconos, total: MANT_GADGETS.length,
      navidad: sugOct.includes('Encargar el producto de Navidad'), sinIconoEnPlantilla: Object.values(mes.semanas.s1.items).some(i => !i.icono)};
  });
  await coach.close();
  assert.ok(r.movida, 'mover una tarea de semana pierde su id o la respuesta del negocio');
  assert.ok(r.jueves, 'el día elegido no cae en el jueves de esa semana');
  assert.equal(r.semana.canal, 'whatsapp', 'Mi semana no sabe por dónde se trabaja esta semana');
  assert.ok(r.semana.tuyas, 'Mi semana no ve tus entregas de la semana');
  assert.ok(r.semana.atrasadas, 'Mi semana no ve lo atrasado');
  assert.deepEqual([r.semana.resp, r.semana.respVisto], [1, 0], 'Mi semana no distingue una respuesta nueva de una ya vista');
  assert.equal(r.lunes, 5);
  assert.deepEqual(r.claves, ['s1', 's2', 's3', 's4'], 'el 5º lunes debería nacer libre');
  assert.equal(r.canales, 'whatsapp,video,whatsapp,video');
  assert.ok(r.tareasS1 >= 1, 'el mes tipo no deja ninguna tarea al negocio');
  const subset = fs.readFileSync(new URL('../build/tabler-icons.subset.css', import.meta.url), 'utf8');
  const faltan = r.iconos.filter(ic => !subset.includes('.' + ic + ':before'));
  assert.deepEqual(faltan, [], 'iconos del catálogo que la app no tendría (saldrían como un cuadradito vacío)');
  assert.ok(r.total >= 100, 'el catálogo de actividades se ha quedado corto: ' + r.total);
  assert.ok(r.navidad, 'en octubre no sugiere encargar el producto de Navidad');
  assert.ok(!r.sinIconoEnPlantilla, 'el mes tipo mete actividades sin icono');
  return `4 lunes · WhatsApp/vídeo alternos · ${r.total} actividades con icono · sugerencias por fecha`;
});

await caso('Una tarea de relleno «(Contenido pendiente de definir)» no se enseña, no cuenta y la lista de atrasadas tiene tope', async () => {
  const r = await page.evaluate(() => {
    DB.business.plan360StartDate = addDaysStr(todayStr(), -27); // hoy = día 28
    DB.business.plan360Program.filter(d => d.phase === 'trabajo').forEach(d => {
      d.tasks = [{id: d.day * 10, title: '(Contenido pendiente de definir)', status: 'pendiente', note: ''}];
    });
    DB.business.plan360Program.find(d => d.day === 10).tasks.push({id: 5, title: 'Pesar raciones', status: 'pendiente', note: ''});
    DB.business.plan360Program.find(d => d.day === 11).tasks.push({id: 6, title: 'Revisar escandallo', status: 'pendiente', note: ''});
    plan360AtrasadasTodas = false;
    renderPlan360Grid();
    const grid = document.getElementById('plan360-content').innerText;
    renderPlan360DayDetail(19); const dia19 = document.getElementById('plan360-content').innerText;
    renderPlan360SummaryPage(); const resumen = document.getElementById('plan360-content').innerText;
    return {grid, dia19, resumen, atr: plan360TareasAtrasadas(28).length};
  });
  for(const k of ['grid', 'dia19', 'resumen']) assert.ok(!/pendiente de definir/i.test(r[k]), 'sale el relleno en ' + k);
  assert.equal(r.atr, 2, 'solo las 2 tareas reales cuentan como atrasadas');
  const tope = await page.evaluate(() => {
    DB.business.plan360Program.filter(d => d.phase === 'trabajo').forEach((d, i) => { d.tasks = [{id: 100 + i, title: 'Tarea ' + d.day, status: 'pendiente', note: ''}]; });
    plan360AtrasadasTodas = false; renderPlan360Grid();
    const vis = document.querySelectorAll('.p360-atr-fila').length;
    const boton = !!document.querySelector('.p360-atr-mas');
    plan360VerTodasAtrasadas();
    return {vis, boton, todas: document.querySelectorAll('.p360-atr-fila').length};
  });
  assert.equal(tope.vis, 5); assert.ok(tope.boton); assert.ok(tope.todas > tope.vis);
});

await caso('Ningún error de JavaScript', async () => {
  const reales = errs.filter(e => !/Failed to fetch|NetworkError|network-request-failed/i.test(e));
  assert.deepEqual(reales.slice(0, 5), []);
  return 'consola limpia';
});

console.log('\n' + '═'.repeat(64));
const fallos = res.filter(x => !x).length;
console.log(fallos ? `❌ ${fallos} de ${res.length} fallaron` : `✅ los ${res.length} casos pasaron`);
await browser.close();
process.exit(fallos ? 1 : 0);
