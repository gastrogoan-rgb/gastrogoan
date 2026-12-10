// Regresión de los XSS del PANEL DEL COACH (admin-panel/plan360.html), auditoría 8/12 (N1).
// Contexto: el coach abre fichas de negocios ajenos y ese origen lleva la sesión de ADMINISTRADOR de la plataforma. Todo lo
// que sale de la nube del negocio (`remoteBiz`) es entrada hostil, y `tenantLookup/{id}` lo puede fijar cualquiera.
// Se carga el panel REAL, se mete un `remoteBiz` hostil por el camino de carga (`plan360SanearRemoto`) y se pintan las pantallas.
// Sin red: todo lo que no sea localhost se aborta. Puerto propio: PUERTO=8971 (python3 -m http.server 8971).
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';

const PUERTO = process.env.PUERTO || 8950;
const browser = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', headless: 'new', args: ['--no-sandbox']});
const page = await browser.newPage();
await page.setRequestInterception(true);
page.on('request', r => /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(r.url()) ? r.continue() : r.abort());
page.on('pageerror', () => {});
await page.goto(`http://localhost:${PUERTO}/${process.env.PAGINA || 'admin-panel/plan360.html'}`, {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 900));
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }

await caso('Día del programa con HTML (onclick de la cuadrícula): no ejecuta nada y el día se normaliza a número', async () => {
  const r = await page.evaluate(async () => {
    window.__pwn = 0;
    const biz = {name: 'Fake'}; remoteBiz = biz; ensureRemotePlan360();
    const d = biz.plan360Program.find(x => x.phase !== 'presencial') || biz.plan360Program[2];
    d.day = '3)"><img src=x onerror="window.__pwn=(window.__pwn||0)+1"><b x="';
    biz.plan360Program[0].day = '1);window.__pwn=(window.__pwn||0)+1;//';
    remoteBiz = plan360SanearRemoto(biz);
    document.getElementById('view-client').classList.remove('hidden');
    renderClientGrid();
    await new Promise(r => setTimeout(r, 500));
    return {pwn: window.__pwn, img: !!document.querySelector('img[src="x"]'), dias: remoteBiz.plan360Program.length, tipos: [...new Set(remoteBiz.plan360Program.map(x => typeof x.day))]};
  });
  assert.equal(r.pwn, 0, 'se ejecutó código'); assert.equal(r.img, false, 'se inyectó <img>');
  assert.deepEqual(r.tipos, ['number'], 'day no es número: ' + r.tipos);
});

await caso('Libro de marca: fileData que no es una imagen data: se descarta (también en la ventana de PDF)', async () => {
  const r = await page.evaluate(async () => {
    window.__pwn = 0;
    remoteBiz = {name: 'Fake', plan360Program: [{day: 1, negocio: {areas: [{title: 'A', subsections: [{title: 's', questions: [
      {q: 'q1', a: 'r', archivo: true, fileName: 'f', fileData: 'x" onerror="window.__pwn=(window.__pwn||0)+1'},
      {q: 'q2', a: 'r', archivo: true, fileName: 'g', fileData: 'javascript:window.__pwn=9'},
      {q: 'q3', a: 'r', archivo: true, fileName: 'ok', fileData: 'data:image/png;base64,iVBORw0KGgo='}]}]}]}}]};
    const imgs = plan360LibroImagenesDeArea('A');
    const html = plan360RenderCuestionarioDoc(remoteBiz.plan360Program[0].negocio, plan360LibroImagenesDeArea);
    const d = document.createElement('div'); d.innerHTML = html; document.body.appendChild(d);
    const pdf = plan360ConstruirHtmlLibroMarcaPdf(remoteBiz.plan360Program[0].negocio, plan360LibroImagenesDeArea, 'N').replace(/<script>[\s\S]*?<\/script>/, '');
    await new Promise(r => setTimeout(r, 400));
    return {pwn: window.__pwn, n: imgs.length, malo: /onerror|javascript:/i.test(html) || /onerror|javascript:/i.test(pdf)};
  });
  assert.equal(r.pwn, 0, 'se ejecutó código'); assert.equal(r.n, 1, 'solo debe quedar la imagen válida'); assert.equal(r.malo, false);
});

await caso('Objetivos con id hostil (cambiarEstadoFinalObjetivo, toggleReunionObjetivo): id numérico forzado', async () => {
  const r = await page.evaluate(() => {
    window.__pwn = 0;
    const biz = {name: 'Fake'}; remoteBiz = biz; ensureRemotePlan360();
    const d2 = biz.plan360Program.find(x => x.day === 2);
    d2.objectives = [{id: "1);window.__pwn=(window.__pwn||0)+1;//", titulo: 'O1', prioridad: 'esencial', mediciones: []}, {id: '2"><img src=x onerror="window.__pwn=1">', titulo: 'O2', mediciones: []}];
    remoteBiz = plan360SanearRemoto(biz);
    return {ids: remoteBiz.plan360Program.find(x => x.day === 2).objectives.map(o => typeof o.id)};
  });
  assert.deepEqual(r.ids, ['number', 'number']);
});

await caso('Barrido: todo texto de la nube con payload, todas las pantallas del día: ni ejecución ni <img> ni onclick roto', async () => {
  const r = await page.evaluate(async () => {
    window.__pwn = 0;
    const PAY = `x');window.__pwn=(window.__pwn||0)+1;//"><img src=x onerror="window.__pwn=(window.__pwn||0)+1">`;
    const biz = {name: 'Fake'}; remoteBiz = biz; ensureRemotePlan360();
    const SALTAR = new Set(['phase', 'type', 'status', 'estado', 'estadoFinal', 'prioridad', 'priority', 'id', 'enlace', 'area', 'tipo', 'equipoActivo', 'fase', 'canal', 'metricaAuto', 'nivel']);
    const ensucia = o => {
      if(Array.isArray(o)) o.forEach((x, i) => { if(typeof x === 'string') o[i] = PAY; else if(x && typeof x === 'object') ensucia(x); });
      else if(o && typeof o === 'object') Object.keys(o).forEach(key => {
        if(SALTAR.has(key)) return;
        if(typeof o[key] === 'string') o[key] = PAY; else if(typeof o[key] === 'number' && key !== 'day') o[key] = PAY; else if(o[key] && typeof o[key] === 'object') ensucia(o[key]);
      });
    };
    ensucia(biz.plan360Program);
    biz.plan360Program[4].day = PAY;           // el día lo normaliza el saneado de carga
    if(biz.plan360Docs) ensucia(biz.plan360Docs);
    remoteBiz = plan360SanearRemoto(biz);
    document.getElementById('view-client').classList.remove('hidden');
    const fallosJs = [], roto = []; let nOn = 0, nImg = 0;
    // Cada pantalla REEMPLAZA a la anterior: se inspecciona justo después de pintar cada una, no solo la última.
    const revisa = () => {
      nImg += document.querySelectorAll('img[src="x"]').length;
      document.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => {
        if(!/^on/i.test(a.name)) return;
        nOn++;
        // El payload debe quedar DENTRO de una cadena (comilla con barra delante) o fuera de todo código.
        if(/(^|[^\\])'\);window\.__pwn/.test(a.value)) roto.push(a.name + '=' + a.value.slice(0, 80));
      }));
    };
    const culpables = [];
    const prueba = (nombre, f) => { const antes = window.__pwn; setTimeout(() => {}, 0); try{ f(); }catch(e){ fallosJs.push(nombre + ': ' + String(e).slice(0, 60)); } revisa(); };
    window.__antes = 0;
    prueba('grid', () => renderClientGrid());
    for(const day of remoteBiz.plan360Program.map(d => d.day)) prueba('dia' + day, () => renderDayDetail(day));
    [['renderObjetivosPage', 2], ['renderInversionesPage', 2], ['renderPlanAccionPage', 2], ['renderTeamBuildingPage', 2], ['renderMasterclassPage', 2], ['renderReunionPage', 1],
     ['renderReunionPersonalPage', 1], ['renderMisteryHub', 1], ['renderNegocioHub', 1], ['renderNegocioAreaHub', 1, 0], ['renderNegocioBlockPage', 1, 0, 0], ['renderOrdenDiaPage', 1]]
      .forEach(([fn, ...args]) => prueba(fn, () => window[fn](...args)));
    // Team building: cada prueba con sus pantallas (ahí estaba el onclick con el criterio de la creatividad)
    ['intro', 'kahoot', 'creatividad', 'final'].forEach(pant => prueba('tb-' + pant, () => tbIr(2, pant)));
    ['preparando', 'evaluando', 'resultado'].forEach(fase => prueba('tb-creatividad-' + fase, () => { tbGet(2).creatividad.fase = fase; tbIr(2, 'creatividad'); }));
    [false, true].forEach(t => prueba('tb-kahoot-' + t, () => { const k = tbGet(2).kahoot; k.terminado = t; if(!k.preguntas.length) k.preguntas = [{texto: PAY, opciones: [PAY, PAY, PAY, PAY], correcta: 0, dificultad: 'facil'}]; tbIr(2, 'kahoot'); }));
    prueba('docs', () => renderDocsPage());
    prueba('summary', () => renderSummaryPage());
    await new Promise(r => setTimeout(r, 400));
    return {pwn: window.__pwn, img: nImg, roto: roto.slice(0, 5), nRoto: roto.length, fallosJs: fallosJs.slice(0, 10), nOn};
  });
  console.log('   (cobertura: ' + r.nOn + ' atributos on*; pantallas con error de JS: ' + JSON.stringify(r.fallosJs) + ')');
  assert.ok(r.nOn > 100, 'el barrido apenas pintó nada (' + r.nOn + ')');
  assert.equal(r.pwn, 0, 'se ejecutó código ' + r.pwn + ' veces');
  assert.equal(r.img, 0, 'se inyectaron ' + r.img + ' <img>');
  assert.equal(r.nRoto, 0, 'atributos on* con el payload fuera de una cadena: ' + JSON.stringify(r.roto));
});

await caso('Ronda 2 (10/12): `day` y ids de la nube dentro de onclick (renderDayDetail(${day}), mantMarcar(\'${it.id}\'), actaImprimir, tbBanco…) quedan escapados', async () => {
  const r = await page.evaluate(async () => {
    window.__pwn = 0;
    const PAY = `x');window.__pwn=(window.__pwn||0)+1;//"><img src=x onerror="window.__pwn=(window.__pwn||0)+1">`;
    const PAYN = `3);window.__pwn=(window.__pwn||0)+1;//`;
    const biz = {name: 'Fake'}; remoteBiz = biz; ensureRemotePlan360();
    remoteBiz = plan360SanearRemoto(biz);
    document.getElementById('view-client').classList.remove('hidden');
    const roto = []; let nOn = 0, nImg = 0;
    const revisa = () => {
      nImg += document.querySelectorAll('img[src="x"]').length;
      document.querySelectorAll('*').forEach(el => [...el.attributes].forEach(a => {
        if(!/^on/i.test(a.name)) return; nOn++;
        // El payload no puede quedar fuera de una cadena (comilla sin barra delante) ni como código suelto tras un número.
        if(/(^|[^\\])'\);window\.__pwn/.test(a.value) || /\d\);window\.__pwn/.test(a.value) || /\(3\);window/.test(a.value) ) roto.push(a.name + '=' + a.value.slice(0, 90));
      }));
    };
    const prueba = f => { try{ f(); }catch(e){} revisa(); };
    // 1) Mantenimiento: la CLAVE de cada tarea la pone la nube (`Object.keys(items)`).
    const mes = mantMes(mantMesClave(new Date()), true);
    const sem = mantSemana(mes, 's1'); sem.items[PAY] = {titulo: 't', tipo: 'tarea', orden: 1};
    prueba(() => renderMantPage(mantMesClave(new Date())));
    // 2) Actas: el id lo trae la nube.
    remoteBiz.plan360Actas = {a1: {id: PAY, fecha: '2026-01-01', enviadoEn: 1, decisiones: [{tipo: 'nota', texto: 'x'}]}};
    prueba(() => renderActaPage());
    // 3) Equipo / sonidos: sen.id es constante, pero el banco guarda `url` que viene de la nube.
    prueba(() => { const tb = tbGet(2); tb.banco = tb.banco || {}; Object.keys(PLAN360_TB_BANCO_HINT || {}).forEach(k => { tb.banco[k] = {items: [{url: PAY, nombre: 'n'}]}; }); tbIr(2, 'banco'); });
    // 4) `day` hostil llamado directamente a las pantallas que lo pintan en un onclick (un onclick antiguo en memoria, o un caller futuro).
    const fns = ['renderObjetivosPage', 'renderInversionesPage', 'renderPlanAccionPage', 'renderTeamBuildingPage', 'renderMasterclassPage', 'renderReunionPage',
      'renderReunionPersonalPage', 'renderMisteryHub', 'renderNegocioHub', 'renderOrdenDiaPage', 'renderNegocioExport', 'renderDayDetail'];
    fns.forEach(fn => {
      if(typeof window[fn] !== 'function') return;
      // Con un `day` hostil algunas pantallas no encuentran el día y salen sin pintar: se les da un día que coincida por igualdad flexible.
      const d = remoteBiz.plan360Program[2]; const orig = d.day;
      d.day = {toString(){ return PAYN; }, valueOf(){ return PAYN; }};
      prueba(() => window[fn](d.day)); d.day = orig;
    });
    await new Promise(r => setTimeout(r, 300));
    return {pwn: window.__pwn, img: nImg, roto: roto.slice(0, 5), nRoto: roto.length, nOn};
  });
  assert.ok(r.nOn > 20, 'apenas se pintó nada (' + r.nOn + ')');
  assert.equal(r.pwn, 0, 'se ejecutó código ' + r.pwn + ' veces'); assert.equal(r.img, 0, 'se inyectó <img>');
  assert.equal(r.nRoto, 0, 'atributos on* con el payload fuera de una cadena: ' + JSON.stringify(r.roto));
});

await caso('databaseURL de tenantLookup: solo una Firebase real (https://*.firebaseio.com o *.firebasedatabase.app)', async () => {
  const r = await page.evaluate(() => {
    const ok = {apiKey: 'AIzaSyFAKEKEYFAKEKEY123456', databaseURL: 'https://casa-pepe-default-rtdb.europe-west1.firebasedatabase.app'};
    const ok2 = {apiKey: 'AIzaSyFAKEKEYFAKEKEY123456', databaseURL: 'https://casa-pepe-default-rtdb.firebaseio.com/'};
    const malos = ['https://evil.com', 'http://x-default-rtdb.firebaseio.com', 'https://firebaseio.com.evil.com', 'https://evil.com/.firebaseio.com',
      'https://a.firebaseio.com@evil.com', 'https://user:pw@a.firebaseio.com', 'https://a.firebaseio.com:8443', 'javascript:alert(1)', '', null, 42];
    return {ok: !!plan360CfgNube(ok), ok2: !!plan360CfgNube(ok2), malos: malos.map(u => !!plan360CfgNube({apiKey: 'AIzaSyFAKEKEYFAKEKEY123456', databaseURL: u})), sinKey: !!plan360CfgNube({databaseURL: ok.databaseURL})};
  });
  assert.equal(r.ok, true); assert.equal(r.ok2, true); assert.equal(r.sinKey, false);
  assert.deepEqual(r.malos.filter(Boolean), [], 'aceptó: ' + JSON.stringify(r.malos));
});

await browser.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de XSS del panel del coach pasaron');
process.exit(fallos ? 1 : 0);
