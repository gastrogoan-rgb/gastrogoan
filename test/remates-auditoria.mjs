// REMATES DE LA AUDITORÍA DEL 25/12: cada caso es un fallo que se vio en pantalla. Reloj fijado en un miércoles a las 13:00 para que «la semana a medias»
// salga igual se pase la prueba el día que se pase.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
import {semilla} from './_semilla-publica.mjs';
const PUERTO = process.env.GG_PUERTO || 8950;
const espera = ms => new Promise(r => setTimeout(r, ms));
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900});
await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__off = new R('2026-12-16T13:00:00').getTime() - R.now();
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await p.evaluate(() => {
  localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'REMATE01', tenantId: ggBizTenantId('REMATE01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1');
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_backup_reminder_day', '2026-12-16');
});
await p.reload({waitUntil: 'domcontentloaded'}); await espera(1500);
await p.evaluate(async () => {
  await dbReadyPromise;
  ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true});
  window.saveDB = () => {};
  // Semana pasada: 100 € cada día. Ésta: lunes y martes 100 €, y hoy (miércoles, aún a mediodía) 40 €.
  const v = (id, date, hora, total, items) => ({id, date, createdAt: new Date(date + 'T' + hora).toISOString(), total, items: items || [{name: 'Menú', price: total, qty: 1, ivaPct: 10}], method: 'Tarjeta', ivaPct: 10});
  DB.sales = ['2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14', '2026-12-15'].flatMap((d, i) => [v(1000 + i * 2, d, '12:30:00', 40), v(1001 + i * 2, d, '21:30:00', 60)]);
  DB.sales.push(v(2000, '2026-12-16', '12:45:00', 40));
  DB.cashClosures = []; DB.tpvOrders = []; DB.reservations = [];
});
let fallos = 0; const caso = async (n, f) => { try{ await f(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const porciento = s => (s.match(/[+−-]?\d+(?:,\d+)?(?= %)/) || [''])[0];

await p.evaluate(() => { currentFolder = 'gestion'; navigate('dashboard'); }); await espera(900);
await caso('Panel: la semana en curso se compara con los MISMOS días de la anterior (igual que ella = 0 %, antes −65 %)', async () => {
  const s = await p.evaluate(() => { dpModo('ventas', 'semana'); return document.querySelector('#dp-ventas .dt-delta').innerText.replace(/\s+/g, ' ').trim(); });
  assert.equal(porciento(s), '0', s); assert.match(s, /mismos días/i);
});
await caso('Panel: las ventas de hoy se comparan con ayer A ESTA HORA (40 € contra 40 €, no contra los 100 € del día entero)', async () => {
  const s = await p.evaluate(() => [...document.querySelectorAll('#view-dashboard .badge')].map(b => b.innerText.replace(/\s+/g, ' ').trim()).filter(t => /ayer a esta hora/i.test(t)));
  assert.equal(s.length, 1, JSON.stringify(s)); assert.match(s[0], /\+?0 % /, s[0]);
});
await caso('Panel: el food cost pesa por euros, no por unidades (100 cafés al 5 % y 50 entrecots al 40 % no son un 17 %)', async () => {
  const fc = await p.evaluate(() => {
    const vr = DB.recipes, vs = DB.sales, rc = window.recipeCost, rf = window.recipeFoodCostPct;
    DB.recipes = [{id: 1}, {id: 2}]; window.recipeCost = r => r.id === 1 ? 0.075 : 8; window.recipeFoodCostPct = r => r.id === 1 ? 5 : 40;
    DB.sales = [{id: 1, date: '2026-12-10', total: 1150, items: [{recipeId: 1, qty: 100, price: 1.5, ivaPct: 0}, {recipeId: 2, qty: 50, price: 20, ivaPct: 0}]}];
    const r = dpFoodCostMes(2026, 11); DB.recipes = vr; DB.sales = vs; window.recipeCost = rc; window.recipeFoodCostPct = rf; return r;
  });
  assert.ok(Math.abs(fc - (7.5 + 400) / 1150 * 100) < 0.01, 'salió ' + fc);
});
await caso('Panel: cada etiqueta del gráfico cae debajo de su punto (iban hasta 70 px corridas)', async () => {
  const d = await p.evaluate(() => {
    const out = []; document.querySelectorAll('#view-dashboard .dt-wrap').forEach(w => {
      const ej = [...w.querySelectorAll('.dt-ejes span')], pt = [...w.querySelectorAll('.dt-punto')]; if(!ej.length || ej.length !== pt.length) return;
      const c = e => { const q = e.getBoundingClientRect(); return q.left + q.width / 2; };
      ej.forEach((e, i) => { if(!e.classList.contains('oculto') && e.textContent.trim() && i > 0 && i < ej.length - 1) out.push(Math.abs(c(e) - c(pt[i]))); });
    }); return out;
  });
  assert.ok(d.length > 5, 'no se midió nada: ' + d.length); assert.ok(Math.max(...d) <= 4, 'la peor, a ' + Math.max(...d).toFixed(1) + ' px');
});
await caso('Números: miles con punto desde 1.000, nunca «-0,00» y días en palabras', async () => {
  const r = await p.evaluate(() => [fmtMoney(1234.5), fmtMoney(-0.001), fmtNum(-0.0001), fmtMoney(-3.5), haceDias(0), haceDias(1), haceDias(5)].map(s => s.replace(/\u00A0/g, ' ')));
  assert.deepEqual(r.slice(0, 6), ['1.234,50 €', '0,00 €', '0', '-3,50 €', 'hoy', 'ayer']); assert.match(r[6], /5/);
});
await caso('Al cliente se le escribe la fecha como se dice («sábado, 26 de diciembre»), no «2026-12-26»', async () => assert.equal(await p.evaluate(() => fechaParaCliente('2026-12-26')), 'sábado, 26 de diciembre'));
await caso('Recordatorios: solo a reservas CONFIRMADAS (a una pendiente era confirmársela sin querer)', async () => {
  const n = await p.evaluate(() => {
    const r = (id, status) => ({id, status, date: '2026-12-17', time: '21:00', people: 2, clientName: 'Cliente ' + id, clientPhone: '60011122' + id});
    DB.reservations = [r(1, 'confirmada'), r(2, 'pendiente')]; currentFolder = 'sala'; navigate('reservas');
    renderReservasRemindersDue(); const x = document.getElementById('reservas-reminders-due').innerText; return [/Cliente 1/.test(x), /Cliente 2/.test(x)];
  });
  assert.deepEqual(n, [true, false]);
});
await caso('Mi Negocio: ningún campo se queda con el borde de fábrica del navegador (horas y enlaces)', async () => {
  await p.evaluate(() => { currentFolder = 'gestion'; navigate('minegocio'); }); await espera(700);
  const r = await p.evaluate(() => [...document.querySelectorAll('.view.active input,.view.active select,.view.active textarea')].filter(e => e.offsetParent && !/checkbox|radio|range|color/.test(e.type) && /inset|outset/.test(getComputedStyle(e).borderTopStyle)).map(e => e.type + '#' + e.id));
  assert.deepEqual(r, []);
});
await caso('Comanda: lo ya marchado se lee (contraste ≥ 4,5:1 contando la transparencia)', async () => {
  await p.evaluate(() => {
    DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Salón', plazas: 4}];
    DB.tpvOrders = [{id: 77, tableId: 1, tipo: 'mesa', status: 'abierta', pax: 2, tandas: [], createdAt: new Date().toISOString(), items: [{lineId: 'a', name: 'Croquetas', price: 9, qty: 1, ivaPct: 10, estado: 'pendiente', enviadoAt: Date.now(), marchada: 1}]}];
    navigate('tpv'); openTableOrder(1, 77);
    const b = [...document.querySelectorAll('.modal-overlay .tp-or-pestana')][1]; if(b) b.click();
  });
  await espera(600);   // la ventana entra con un fundido: medido antes, el fondo aún es transparente
  const c = await p.evaluate(() => {
    const e = document.querySelector('.tp-linea.marchada .tp-linea-nom'); if(!e) return null;
    const n = s => s.match(/[\d.]+/g).map(Number), L = c => { const f = c.slice(0, 3).map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
    let op = 1, fondo = null; for(let x = e; x; x = x.parentElement){ const s = getComputedStyle(x); op *= +s.opacity; const b = n(s.backgroundColor); if(!fondo && (b.length < 4 || b[3] > .99)) fondo = b; }
    const t = n(getComputedStyle(e).color).slice(0, 3).map((v, i) => v * op + fondo[i] * (1 - op)), a = L(t), z = L(fondo); return (Math.max(a, z) + .05) / (Math.min(a, z) + .05);
  });
  assert.ok(c, 'no salió la línea marchada'); assert.ok(c >= 4.5, 'contraste ' + c.toFixed(2)); await p.evaluate(() => closeModal());
});
await caso('Dos cambios a la vez en filas distintas: los contadores suman lo gastado en cada aparato', async () => {
  const r = await p.evaluate(() => {
    window.scheduleCloudSync = () => {}; const cp = x => JSON.parse(JSON.stringify(x));
    const paso = (key, base, local, remoto) => { lastSyncedSnapshot = {[key]: canonicalStringify(base)}; DB[key] = cp(local); applyRemoteBlock(key, cp(remoto)); return cp(DB[key]); };
    const carta = (a, b) => [{id: 1, name: 'C', secciones: [{id: 1, platos: [{id: 11, stock: a}]}]}, {id: 2, name: 'D', secciones: [{id: 1, platos: [{id: 21, stock: b}]}]}];
    return {
      elab: paso('elaboraciones', [{id: 1, qty: 10}, {id: 2, qty: 5}], [{id: 1, qty: 9}, {id: 2, qty: 5}], [{id: 1, qty: 10}, {id: 2, qty: 4}]).map(x => x.qty),
      misma: paso('elaboraciones', [{id: 1, qty: 10}], [{id: 1, qty: 9}], [{id: 1, qty: 7}]).map(x => x.qty),
      cartas: paso('cartas', carta(10, 5), carta(9, 5), carta(10, 4)).map(c => c.secciones[0].platos[0].stock),
      menus: paso('menus', [{id: 1, stock: 10}, {id: 2, stock: 5}], [{id: 1, stock: 9}, {id: 2, stock: 5}], [{id: 1, stock: 10}, {id: 2, stock: 4}]).map(c => c.stock)
    };
  });
  assert.deepEqual(r, {elab: [9, 4], misma: [6], cartas: [9, 4], menus: [9, 4]});
});
await caso('Demo: comandas de cocina con su hora real, ventas con número (Reimprimir, Factura y Anular) e ingredientes con IVA', async () => {
  const r = await p.evaluate(async () => {
    const d = await (await fetch('/dist/ggburger.json')).json();
    const li = (d.tpvOrders || []).filter(o => o.status === 'abierta').flatMap(o => o.items || []).filter(l => l.estado && !l.bebida);
    return {lineas: li.length, sinHora: li.filter(l => !l.enviadoAt).length, idsTexto: (d.sales || []).filter(s => typeof s.id !== 'number').length, sinIva: (d.ingredients || []).filter(i => i.ivaPct == null && i.iva == null).length, ventas: (d.sales || []).length, repes: (d.sales || []).length - new Set((d.sales || []).map(s => s.id)).size};
  });
  assert.ok(r.lineas > 0 && r.ventas > 100, JSON.stringify(r)); assert.deepEqual([r.sinHora, r.idsTexto, r.sinIva, r.repes], [0, 0, 0, 0], JSON.stringify(r));
});
await caso('Las etiquetas para lector de pantalla y los globos de ayuda también cambian de idioma', async () => {
  await p.evaluate(() => localStorage.setItem(LANG_LS, 'en')); await p.reload({waitUntil: 'domcontentloaded'}); await espera(1500);
  const r = await p.evaluate(() => { const l = document.querySelector('.oc-fcobj'); return [l.title, l.querySelector('input').getAttribute('aria-label'), document.getElementById('escandallo-orden').getAttribute('aria-label'), document.getElementById('avisos-fab').getAttribute('aria-label').replace(/ \(\d+\)$/, '')]; });
  assert.deepEqual(r, ['Target food cost (empty = your business default)', 'Target food cost', 'Sort', 'Notifications']);
});
// ── La página pública, como la ve un cliente que pide a domicilio desde el móvil
const c = await (await nav.createBrowserContext()).newPage(); await c.setExtraHTTPHeaders({'accept-language': 'es'}); await c.evaluateOnNewDocument(() => Object.defineProperty(navigator, 'language', {get: () => 'es-ES'}));   // aparte: la app de arriba acaba en inglés
await c.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true}); await c.setRequestInterception(true);
c.on('request', r => /^(http:\/\/(127\.0\.0\.1|localhost)|data:|blob:)/.test(r.url()) ? r.continue() : r.abort());
await c.goto(`http://127.0.0.1:${PUERTO}/reservagastrogoan.html?neg=pubveraz01`, {waitUntil: 'domcontentloaded'}); await espera(1000);
await c.evaluate(s => { DB = s; businessInfoLoadedOnce = true; renderApp(); }, semilla()); await espera(500);
const toca = async re => { await c.evaluate(re => { const L = [...document.querySelectorAll('button,label')].filter(e => e.offsetParent && !e.disabled && new RegExp(re, 'i').test((e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' '))).sort((a, b) => a.innerText.length - b.innerText.length); if(!L[0]) throw new Error('no está «' + re + '» · ' + document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)); L[0].click(); }, re); await espera(500); };
const caja = (sel, dentro) => c.evaluate((sel, dentro) => [...document.querySelectorAll(sel)].filter(e => e.offsetParent).filter(e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().right > e.closest(dentro).getBoundingClientRect().right - 4; }).map(e => e.textContent), sel, dentro);
await caso('Web pública: ningún nombre de apartado se sale de su caja a 390 y a 320 px («Hamburguesas»)', async () => {
  await toca('delivery'); await toca('^ ?carta ?\\d'); const a = await caja('.cs-tile .name', '.cs-tile'); assert.ok(await c.evaluate(() => document.querySelectorAll('.cs-tile .name').length) > 2);
  await c.setViewport({width: 320, height: 700, isMobile: true, hasTouch: true}); await espera(300); const b = await caja('.cs-tile .name', '.cs-tile'); await c.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true}); await espera(300);
  assert.deepEqual([a, b], [[], []]);
});
await caso('Web pública: las bebidas se cuentan como bebidas, no como «platos»', async () => assert.match(await c.evaluate(() => document.querySelector('.cs-tile').innerText), /bebidas?/i));
await caso('Web pública: dentro de un apartado la cabecera no tapa los avisos del pedido, y es «desde 13,50 €»', async () => {
  await toca('^ ?hamburguesas');
  const r = await c.evaluate(() => { const cab = document.querySelector('.fd-head').getBoundingClientRect().top, ant = document.getElementById('menu-folders').previousElementSibling; return {tapa: ant ? ant.getBoundingClientRect().bottom - cab : 0, precio: (document.querySelector('.dc-m') || {parentElement: {innerText: ''}}).parentElement.innerText.replace(/\s+/g, ' ').trim()}; });
  assert.ok(r.tapa <= 0, 'tapa ' + r.tapa + ' px'); assert.match(r.precio, /^desde \d/);
});
await caso('Web pública: «Entrega sin contacto» al lado de su casilla, no debajo', async () => {
  await toca('hamburguesa paco.*€'); await toca('añadir al pedido'); await toca('^continuar');
  const r = await c.evaluate(() => { const i = document.getElementById('o-sincontacto').getBoundingClientRect(), t = document.querySelector('.ent-sc span').getBoundingClientRect(); return {dy: Math.abs(i.top + i.height / 2 - t.top - t.height / 2), dx: t.left - i.right}; });
  assert.ok(r.dy < 6 && r.dx > 0 && r.dx < 20, JSON.stringify(r));
});
/* La semana empieza en lunes, y lo que quedaba sin hacer el domingo desaparecía del aviso justo al día siguiente. */
await caso('Mi puesto: el lunes avisa de lo que quedó sin hacer el domingo, «Verla» lleva a ese día y al marcarla se va', async () => {
  const r = await p.evaluate(async () => {
    const esp = ms => new Promise(s => setTimeout(s, ms)), aviso = () => { const a = document.querySelector('#view-distribucion .dp-aviso'); return a ? a.innerText.replace(/\s+/g, ' ').trim() : ''; };
    DB.employees = [{id: 1, name: 'Ana Pérez', area: 'cocina', active: true, rol: 'Cocina'}]; DB.workDistribution = {}; const d = getDistEmpData(1);
    d.tareasUnicas = {'2026-12-13': [{id: 't0', text: 'Limpiar la plancha', bySelf: false}]};
    const mie = window.__off; window.__off -= 2 * 86400000;   // de miércoles 16 a lunes 14
    currentFolder = 'cocina'; navigate('distribucion'); await esp(250); const casilla = document.querySelector('.dp-resumen .st-cel.is-bajo')?.innerText.replace(/\s+/g, ' ') || '';
    openDistEmployee(1); await esp(150); const lunes = aviso();
    document.querySelector('#view-distribucion .dp-aviso-ver').click(); await esp(150); const v = document.getElementById('view-distribucion'), dia = v.innerText.includes('Limpiar la plancha');
    await toggleDistTareaDone('2026-12-13', 't0', true); distHoy(); await esp(150); const hecha = aviso();
    window.__off = mie; d.tareasUnicas = {'2026-12-13': [{id: 't1', text: 'Otra', bySelf: false}]}; distHoy(); await esp(150);
    return {hoy: todayStr(), casilla, lunes, dia, hecha, miercoles: aviso()};
  });
  assert.equal(r.hoy, '2026-12-16'); assert.match(r.lunes, /^1 (tarea atrasada|overdue task)/); assert.match(r.casilla, /1 (de ayer, domingo|from yesterday, sunday)/i); assert.ok(r.dia, 'no abre el domingo'); assert.equal(r.hecha, ''); assert.equal(r.miercoles, '');
});
/* El selector con varios negocios y sucursales, en móvil: cada fila entera en su caja, con su flecha y su papelera a la derecha del nombre. */
const sel = await nav.newPage(); sel.on('pageerror', e => errs.push('selector: ' + String(e.message || e).slice(0, 200)));
await sel.setRequestInterception(true); sel.on('request', r => /firebase|gstatic|googleapis|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await sel.setViewport({width: 390, height: 844, isMobile: true, hasTouch: true});
await sel.goto(`http://127.0.0.1:${PUERTO}/dist/index.html`, {waitUntil: 'domcontentloaded'});
await sel.evaluate(async () => {
  await dbReadyPromise; const u = ggOwnerUser('jefe'), ownerId = ggOwnerId('jefe');
  localStorage.setItem('gastrogoan_owner_login', JSON.stringify({user: u, authKey: 'ak', pinHash: hashPin('1234', u)}));
  localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  saveBusinessSlots([['a', 'Le Petit Comité Catering y Eventos'], ['b', 'Hamburguesería GG Burger'], ['b1', 'GG Burger Badalona', 'b'], ['b2', 'GG Burger Sant Cugat del Vallès', 'b'], ['c', 'El Racó'], ['d', 'Bar Lolo']]
    .map(([id, name, parentId], i) => ({id, name, code: 'ABCDEFGH'[i].repeat(8), ownerId, ...(parentId ? {parentId} : {})})));
  _bsOpenGroups.add('b'); showBusinessSelectScreen();
});
for(const ancho of [390, 320]) await caso(`Selector de negocio a ${ancho} px: ninguna fila aplastada; la flecha y la papelera, al lado del nombre (debajo solo si es muy largo)`, async () => {
  await sel.setViewport({width: ancho, height: 800, isMobile: true, hasTouch: true}); await espera(700);
  const r = await sel.evaluate(() => [...document.querySelectorAll('#business-select-screen .bs-item,#business-select-screen .bs-sub-item,#business-select-screen .bs-group-header')].map(f => {
    const c = f.getBoundingClientRect(), n = f.querySelector('.gg-fila-nombre').getBoundingClientRect(), x = f.querySelector('.gg-fila-extra').getBoundingClientRect(), mal = [];
    [...f.querySelectorAll('span,i,button')].filter(e => e.offsetParent).forEach(e => { const g = document.createRange(); g.selectNodeContents(e); const q = [e.getBoundingClientRect(), g.getBoundingClientRect()]; if(q.filter(k => k.width).some(k => k.right > c.right + 1 || k.bottom > c.bottom + 1 || k.top < c.top - 1)) mal.push(e.className); });
    if(!f.matches('.bs-largo')){ if(x.top >= n.bottom - 2) mal.push('en segunda línea'); if(x.left < n.right - 1) mal.push('encima del nombre'); }
    const s = f.querySelector('.gg-fila-nombre'); if(s.scrollWidth > s.clientWidth + 1 && s.clientWidth) mal.push('nombre cortado');
    return mal.length ? f.innerText.replace(/\s+/g, ' ').trim() + ': ' + mal.join(', ') : '';
  }));
  assert.equal(r.length, 7); assert.deepEqual(r.filter(Boolean), []);
});
await caso('Sin errores de JavaScript', () => assert.deepEqual(errs, []));
console.log(fallos ? `\n❌ ${fallos} caso(s) fallaron` : '\n✅ todos los casos pasaron'); if(fallos) process.exitCode = 1;
await nav.close();
