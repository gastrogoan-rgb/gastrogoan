// 25/12, auditoría de Mi Negocio: mesas repetidas (el plato iba a la mesa equivocada), zonas duplicadas, borrar mesas con reserva, logo de 2 MB, CSV con fórmulas y repartidor con dinero encima.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const nav = await puppeteer.launch({executablePath:'/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args:['--no-sandbox'], headless:true});
let fallos = 0; async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + e.message); } }
const esp = ms => new Promise(r => setTimeout(r, ms));
const p = await nav.newPage(); await p.emulateTimezone('Europe/Madrid'); await p.setViewport({width: 1280, height: 900});
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.setRequestInterception(true); p.on('request', r => /localhost|127\.0\.0\.1|^data:|^blob:/.test(r.url()) ? r.continue() : r.abort());
await p.goto('http://localhost:8950/dist/index.html', {waitUntil:'domcontentloaded'});
await p.evaluate(() => { localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code:'MINEG007', tenantId: ggBizTenantId('MINEG007')})); localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type:'owner', ts:Date.now()}));
  localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_backup_reminder_day', new Date().toISOString().slice(0,10)); });
await p.reload({waitUntil:'domcontentloaded'}); await esp(1800);
await p.evaluate(async () => { await dbReadyPromise; ['netlify-gate','license-gate','extconn-gate','firebase-gate','revoked-gate','app-splash'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone:true, extConnPromptSeen:true, tourSeen:true, categoryIconHintSeen:true}); currentFolder = 'gestion'; ownerUnlocked = true;
  window.__conf = []; window.__si = true; confirmModal = async m => { window.__conf.push(m); return window.__si; }; window.__av = []; alertModal = m => { window.__av.push(m); }; window.__to = []; const st = showToast; showToast = m => { window.__to.push(m); st(m); };
  navigate('minegocio'); window.crea = async (n, c) => { document.getElementById('mn-zona-nombre').value = n; document.getElementById('mn-zona-cantidad').value = c; await addZonaConMesas(); }; });
await caso('Dos zonas nuevas no repiten el número de mesa; añadir una suelta rellena el hueco', async () => {
  const r = await p.evaluate(async () => { DB.tables.length = 0; DB.business.zonaOrder = []; renderMiNegocio(); await crea('Sala', 3); await crea('Terraza', 2);
    const a = DB.tables.map(t => t.zona + ':' + t.name).join(); const b2 = DB.tables.find(t => t.name === 'Mesa 2'); await deleteTableFromConfig(b2.id); addTableToZona('Terraza'); addTableToZona('Terraza'); return [a, DB.tables.map(t => t.name).join()]; });
  assert.equal(r[0], 'Sala:Mesa 1,Sala:Mesa 2,Sala:Mesa 3,Terraza:Mesa 4,Terraza:Mesa 5'); assert.equal(r[1], 'Mesa 1,Mesa 3,Mesa 4,Mesa 5,Mesa 2,Mesa 6');
});
await caso('Si un negocio YA tiene dos «Mesa 1», el ticket de cocina y las listas dicen la zona; las demás quedan igual', async () => {
  const r = await p.evaluate(() => { DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Sala', plazas: 4}, {id: 2, name: 'Mesa 1', zona: 'Terraza', plazas: 4}, {id: 3, name: 'Mesa 2', zona: 'Sala', plazas: 4}];
    return [comandaOrderTitle({tableId: 2, items: []}), comandaOrderTitle({tableId: 3, items: []})]; });
  assert.equal(r[0], 'Mesa 1 · Terraza'); assert.equal(r[1], 'Mesa 2');
});
await caso('Renombrar una zona con el nombre de otra pregunta y las junta, sin pintar la zona dos veces; si dice que no, no cambia nada', async () => {
  const r = await p.evaluate(async () => { DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Sala', plazas: 4}, {id: 2, name: 'Mesa 5', zona: 'Terraza', plazas: 4}]; DB.business.zonaOrder = ['Sala', 'Terraza']; renderMiNegocio(); __conf.length = 0;
    __si = false; await renameZona('Terraza', 'sala'); const no = DB.tables.map(t => t.zona).join(); __si = true; await renameZona('Terraza', 'sala'); const cajas = document.querySelectorAll('#mn-mesas-list .mn-mesa').length;
    DB.business.zonaOrder = ['Sala', 'Sala']; return {no, si: DB.tables.map(t => t.zona).join(), conf: __conf.length, cajas, orden: getZonaOrder().join()}; });
  assert.deepEqual(r, {no: 'Sala,Terraza', si: 'Sala,Sala', conf: 2, cajas: 2, orden: 'Sala'});
});
await caso('Borrar una mesa o una zona con reservas por venir lo dice antes; una reserva pasada o cancelada no cuenta', async () => {
  const r = await p.evaluate(async () => { const man = addDaysStr(todayStr(), 1), ayer = addDaysStr(todayStr(), -1); DB.tables = [{id: 1, name: 'Mesa 1', zona: 'Sala', plazas: 4}, {id: 2, name: 'Mesa 2', zona: 'Sala', plazas: 4}, {id: 3, name: 'Mesa 3', zona: 'Bar', plazas: 4}];
    DB.reservations = [{id: 1, tableId: 1, date: man, time: '21:00', clientName: 'Eva', status: 'confirmada', people: 2}, {id: 2, tableId: 3, date: ayer, time: '21:00', clientName: 'X', status: 'confirmada', people: 2}, {id: 3, tableId: 3, date: man, time: '21:00', clientName: 'Y', status: 'no_show', people: 2}, {id: 4, tableId: 1, mesasExtra: [2], date: man, time: '14:00', clientName: 'Leo', status: 'confirmada', people: 7}];
    __conf.length = 0; __si = false; await deleteTableFromConfig(1); await deleteTableFromConfig(2); await deleteTableFromConfig(3); await deleteZonaCompleta('Sala'); __si = true; return __conf.map(x => (x.match(/reserva/g) || []).length + (/Leo/.test(x) ? 'Leo' : '')); });
  assert.deepEqual(r.map(x => /^0/.test(x) ? 'no' : x.replace(/\d/g, '')), ['Leo', 'Leo', 'no', 'Leo']);
});
await caso('El logo se guarda reducido (con su transparencia) y lo pequeño no se toca', async () => {
  const r = await p.evaluate(async () => { const mk = (alfa) => { const c = document.createElement('canvas'); c.width = 1600; c.height = 1200; const x = c.getContext('2d'); if(!alfa){ x.fillStyle = '#fff'; x.fillRect(0, 0, 1600, 1200); } const d = x.getImageData(0, 0, 1600, 1200); for(let i = 0; i < d.data.length; i += 4){ const y = (i / 4 / 1600) | 0; if(alfa && y < 300) continue; d.data[i] = (i * 7) % 255; d.data[i + 1] = (i * 13 >> 3) % 255; d.data[i + 2] = y % 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return c.toDataURL('image/png'); };
    const mide = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return {w: i.width, h: i.height, a: x.getImageData(2, 2, 1, 1).data[3], kb: Math.round(u.length / 1024)}; };
    const op = mk(false), tr = mk(true), chico = 'data:image/png;base64,iVBORw0KGgo='; return {op: await mide(await logoReducido(op)), tr: await mide(await logoReducido(tr)), antes: Math.round(op.length / 1024), chico: (await logoReducido(chico)) === chico}; });
  assert.ok(r.antes > 1000, 'la imagen de prueba no pesa: ' + r.antes); assert.ok(r.op.w === 512 && r.op.h === 384 && r.op.kb < 400, JSON.stringify(r.op)); assert.ok(r.tr.w <= 512 && r.tr.a === 0, 'pierde la transparencia: ' + JSON.stringify(r.tr)); assert.ok(r.chico);
});
await caso('Las descargas para Excel no ejecutan lo que escribe un cliente; teléfonos, negativos y fechas salen igual', async () => {
  const r = await p.evaluate(async () => { let blob; guardarArchivo = b => { blob = b; }; downloadCSV([['=HYPERLINK("http://malo";"ver")', '@SUM(A1)', '+34 600 11 22 33', '-12,50', -3.5, '-', '+cmd|x', 'Ana; Bar', '25/12/2026']], 'x.csv'); return (await blob.text()).replace(/^\uFEFF/, ''); });
  assert.equal(r, `"'=HYPERLINK(""http://malo"";""ver"")";'@SUM(A1);+34 600 11 22 33;-12,50;-3,50;-;'+cmd|x;"Ana; Bar";25/12/2026`);
});
await caso('No se borra a un repartidor con dinero sin liquidar ni con pedidos en la calle; luego sí, y no sale «courier:7» en su monedero', async () => {
  const r = await p.evaluate(async () => { DB.business.ownCouriers = [{id: 7, nombre: 'Toni', telefono: '+34600111222'}]; DB.business.repartoMonederos = {}; const base = {tipo: 'delivery', repartidorCourierId: 7, items: [{id: 1, name: 'Pizza', price: 12, qty: 1}], status: 'abierta'};
    DB.tpvOrders = [Object.assign({id: 50, entregaEstado: 'entregado', entregadoAt: new Date().toISOString()}, base)]; await deleteOwnCourier(7); const a = [DB.business.ownCouriers.length, /12/.test(__av[0] || '')];
    DB.tpvOrders = [Object.assign({id: 51, entregaEstado: 'encamino'}, base)]; await deleteOwnCourier(7); const b = [DB.business.ownCouriers.length, __av.length]; DB.tpvOrders = []; await deleteOwnCourier(7); return {a, b, c: DB.business.ownCouriers.length, n: entRiderNombre('courier:7')}; });
  assert.deepEqual(r, {a: [1, true], b: [1, 2], c: 0, n: 'Repartidor eliminado'});
});
await caso('El NIF de una plataforma borrada se conserva para el 347', async () => { const r = await p.evaluate(async () => { DB.business.deliveryPlatforms = [{id: 9, nombre: 'Glovo', nif: 'B66362906', comisionPct: 30, ivaPct: 21}]; await deleteDeliveryPlatform(9); return [DB.business.deliveryPlatforms.length, DB.business.nifPlataformas[9]]; }); assert.deepEqual(r, [0, 'B66362906']); });
await caso('En catalán las mesas nuevas nacen como «Taula»', async () => { const r = await p.evaluate(async () => { setLang('ca'); DB.tables.length = 0; DB.business.zonaOrder = []; navigate('minegocio'); renderMiNegocio(); await crea('Sala', 1); const n = DB.tables[0].name; setLang('es'); return n; }); assert.equal(r, 'Taula 1'); });
await caso('Sin errores de JavaScript', async () => assert.deepEqual([...new Set(errs)], []));
await nav.close(); console.log(fallos ? `\n❌ ${fallos} fallo(s)` : '\n✅ mi negocio: mesas, logo y descargas'); process.exit(fallos ? 1 : 0);
