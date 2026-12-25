// TABLAS OFICIALES POR AÑO (25/12, encargo del dueño: «que esté al día»). Las cifras esperadas están hechas A MANO en esta prueba, con la norma al lado, no copiadas de la app.
//  · cada mes usa las tablas de SU año y los de 2026 no cambian de cifra al llegar enero;
//  · la pantalla nombra exactamente qué dato sigue siendo del año anterior, y nada más;
//  · las nóminas guardadas pasan solas a las tablas del año nuevo, sin tocar los meses de antes ni lo que el dueño puso a mano.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const nav = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const p = await nav.newPage(); const errs = []; p.on('pageerror', e => errs.push(String(e.message || e).slice(0, 200)));
await p.setViewport({width: 1280, height: 900}); await p.setRequestInterception(true);
p.on('request', r => /firebase|gstatic|googleapis|qrserver|githubusercontent|workers\.dev/.test(r.url()) ? r.abort() : r.continue());
await p.evaluateOnNewDocument(() => {
  const R = Date; window.__ir = iso => { window.__off = new R(iso).getTime() - R.now(); }; window.__ir('2026-12-20T12:00:00');
  function F(...a){ if(!new.target) return new R(R.now() + window.__off).toString(); return a.length ? new R(...a) : new R(R.now() + window.__off); }
  F.prototype = R.prototype; F.now = () => R.now() + window.__off; F.UTC = R.UTC; F.parse = R.parse; window.Date = F;
});
await p.goto('http://localhost:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await p.evaluate(() => { localStorage.clear(); localStorage.setItem('gastrogoan_license_v1', JSON.stringify({code: 'TABLAS01', tenantId: ggBizTenantId('TABLAS01')}));
  localStorage.setItem('gastrogoan_owner_login', '1'); localStorage.setItem('gastrogoan_owner_pass_prompted', '1'); localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'owner', ts: Date.now()}));
  localStorage.setItem('gastrogoan_backup_reminder_day', '2026-12-20'); });
await p.reload({waitUntil: 'domcontentloaded'}); await new Promise(r => setTimeout(r, 1800));
await p.evaluate(async () => { await dbReadyPromise; ['netlify-gate', 'license-gate', 'extconn-gate', 'firebase-gate', 'revoked-gate'].forEach(id => document.getElementById(id)?.remove());
  Object.assign(DB.business, {netlifySetupDone: true, extConnPromptSeen: true, tourSeen: true, categoryIconHintSeen: true}); window.saveDB = () => {}; window.confirmModal = async () => true; });
let fallos = 0; const caso = async (n, f) => { try{ const d = await f(); console.log('✅ ' + n + (d ? '  → ' + d : '')); }catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } };
const ev = (f, ...a) => p.evaluate(f, ...a), r2 = x => Math.round(x * 100) / 100, casi = (a, b, m, tol = 0.011) => assert.ok(Math.abs(a - b) <= tol, `${m || ''} esperado ${b}, sale ${a}`);

// ── Datos sueltos
await caso('2026 y 2027 dan cada uno lo suyo; lo que no está publicado para 2027 sigue siendo de 2026 y se sabe cuál es', async () => {
  const r = await ev(() => ({smi: [2026, 2027].map(y => tablaOficial('smiMes', y)), tipos: [2026, 2027].map(y => tablaOficial('ssTipos', y).v), max: tablaOficial('baseMax', 2027), min: tablaOficial('baseMin', 2027).de, corto: tablaOficial('contratoCorto', 2027).de,
    f26: tablasPendientes('nomina', 2026), f27: tablasPendientes('nomina', 2027), m27: tablasPendientes('modulos', 2027), f28: tablasPendientes('nomina', 2028).length, a25: tablaOficial('smiMes', 2025).de}));
  assert.deepEqual(r.smi, [{v: 1221, de: 2026}, {v: 1286, de: 2027}]); assert.equal(1286 * 14, 18004);
  // MEI 2026: 0,75 + 0,15. MEI 2027: 0,83 + 0,17. El resto, igual.
  casi(r.tipos[0].indefinido.empresa - 0.75 + 0.83, r.tipos[1].indefinido.empresa); casi(r.tipos[0].temporal.trabajador - 0.15 + 0.17, r.tipos[1].temporal.trabajador, '', 0.0001);
  assert.deepEqual([r.max, r.min, r.corto], [{v: 5101.20, de: 2026}, 2026, 2026]);
  assert.deepEqual(r.f26, []); assert.deepEqual(r.f27, ['baseMax', 'baseMin', 'contratoCorto']); assert.deepEqual(r.m27, []); assert.equal(r.f28, 7); assert.equal(r.a25, 2026);
});
await caso('El aviso nombra lo que falta y nada más, en los tres idiomas; en 2026 y en módulos no sale', async () => {
  const r = await ev(() => { const v = {}; ['es', 'ca', 'en'].forEach(l => { localStorage.setItem(LANG_LS, l); v[l] = avisoTablasTxt('nomina', 2027); }); localStorage.setItem(LANG_LS, 'es'); return {v, a26: avisoTablasTxt('nomina', 2026), m27: avisoTablasTxt('modulos', 2027), n28: avisoTablasTxt('modulos', 2028)}; });
  assert.equal(r.a26, ''); assert.equal(r.m27, '');
  assert.match(r.v.es, /para 2027: la base máxima de cotización, las bases mínimas de cada grupo y el recargo de los contratos de menos de 30 días \(de 2026\)\. El resto ya es de 2027/); assert.doesNotMatch(r.v.es, /salario mínimo/);
  assert.match(r.v.ca, /la base màxima/); assert.match(r.v.en, /maximum contribution base/); assert.match(r.n28, /para 2028: las cuantías de los módulos y la reducción general de módulos \(de 2027\)/);
});
await caso('Módulos 2027 = las mismas cuantías que 2026 (Orden HAC/1161/2026)', async () => assert.equal(await ev(() => JSON.stringify(tablaOficial('modulos', 2026).v) === JSON.stringify(tablaOficial('modulos', 2027).v) && Object.keys(tablaOficial('modulos', 2027).v).length), 6));

// ── Retención de las nóminas
await caso('Retención de un trabajador sin hijos: 20.000 € → 8,86 % en 2026 y 7,03 % en 2027; con el salario mínimo de 2027, 0 %', async () => {
  const mano = (B, ss, y) => { const rnt = B - B * ss / 100, red = rnt <= 14852 ? 7302 : rnt <= 17673.52 ? 7302 - 1.75 * (rnt - 14852) : rnt <= 19747.5 ? 2364.34 - 1.14 * (rnt - 17673.52) : 0, base = Math.max(0, rnt - 2000 - red);
    const esc = b => b <= 12450 ? b * 0.19 : b <= 20200 ? 2365.5 + (b - 12450) * 0.24 : b <= 35200 ? 4225.5 + (b - 20200) * 0.30 : 8725.5 + (b - 35200) * 0.37;
    let c = esc(base) - 5550 * 0.19; if(y === 2027) c = Math.max(0, c - Math.max(0, 1033.58 - 0.2 * Math.max(0, B - 18004))); if(B <= 35200) c = Math.min(c, 0.43 * (B - 15876)); return Math.floor(c / B * 10000) / 100; };
  const sal = [18004, 19000, 20000, 22000, 23171, 23500, 28000, 42000];
  const r = await ev(sal => sal.map(B => [GE.retencionTrabajador(B, B * 0.065, {año: 2026}), GE.retencionTrabajador(B, B * 0.0652, {año: 2027})]), sal);
  sal.forEach((B, i) => { casi(r[i][0], mano(B, 6.5, 2026), B + ' en 2026', 0.0101); casi(r[i][1], mano(B, 6.52, 2027), B + ' en 2027', 0.0101); });
  assert.deepEqual(r[2], [8.86, 7.03]); assert.equal(r[0][1], 0); assert.ok(r[0][0] > 0);
  return sal.map((B, i) => `${B}: ${r[i].join('→')}`).join(' · ');
});
await caso('El límite de 2027 para 2 o más hijos (no leído en la fuente) no decide ninguna retención: moverlo ±1.000 € no cambia nada', async () => assert.deepEqual(await ev(() => {
  const dif = []; for(let B = 15000; B <= 36000; B += 50) for(const hijos of [2, 3]) for(const lim of [15867, 17867]){ const a = GE.retencionTrabajador(B, B * 0.0652, {año: 2027, hijos}), b = GE.retencionTrabajador(B, B * 0.0652, {año: 2027, hijos, limites: [15876, 16342, lim]}); if(a !== b) dif.push([B, hijos, lim, a, b]); } return dif.slice(0, 5); }), []));

// ── Difícil justificación, 130 y módulos
await caso('Difícil justificación: 7 % en 2023, 5 % en 2024-25, 10 % (tope 3.000) en 2026 y 5 % en 2027; en el 130 de 2026, el 10 % solo en el 4.º trimestre', async () => {
  const r = await ev(() => { DB.business.formaJuridica = 'autonomo'; DB.business.regimenFiscal = 'directa'; DB.business.modalidadDirecta = 'simplificada';
    return {an: [2023, 2024, 2025, 2026, 2027].map(y => pfDificilJustificacion(20000, y)), tope: [2025, 2026, 2027].map(y => pfDificilJustificacion(90000, y)), q: [0, 1, 2, 3].map(q => pfDificilJustificacion(20000, 2026, q)), paso: irpfActividadDetalle(40000, {año: 2026}).pasos[1], r27: irpfActividadDetalle(40000, {año: 2027}).reglas.includes('IRPF-DIFICIL-5')}; });
  assert.deepEqual(r.an.map(r2), [1400, 1000, 1000, 2000, 1000]); assert.deepEqual(r.tope, [2000, 3000, 2000]); assert.deepEqual(r.q, [1000, 1000, 1000, 2000]);
  assert.equal(r.paso.v, -3000); assert.equal(r.paso.regla, 'IRPF-DIFICIL-10'); assert.match(r.paso.et, /10 %, máx\. 3\.000 €/); assert.ok(r.r27);
});
const ventas = (año, base) => ev((año, base) => { DB.sales = DB.sales.filter(s => !s.date.startsWith(String(año))); for(let m = 1; m <= 12; m++) DB.sales.push({id: año * 100 + m, date: `${año}-${String(m).padStart(2, '0')}-10`, createdAt: `${año}-${String(m).padStart(2, '0')}-10T13:00:00.000Z`, total: base * 1.1, items: [{name: 'Menú', qty: 1, price: base * 1.1, ivaPct: 10}], tipo: 'mesa', metodoPago: 'Tarjeta', status: 'cobrada'}); }, año, base);
await caso('Modelo 130 de 2026 entero, a mano: 5.000 € al mes de beneficio → 2.850 / 2.850 / 2.900 con el 5 % y 2.800 en el 4.º, que recoge el 10 %', async () => {
  await ventas(2026, 5000);
  const r = await ev(() => { window.__ir('2027-01-10T12:00:00'); DB.ge.fijos = []; DB.ge.fijosLog = []; DB.business.anyo = '2019'; return [2, 5, 8, 11].map(m => GE.pagoACuentaTrimestre(m, 2026).importe); });
  // T1: (15.000 − 750) × 20 % = 2.850. T2: (30.000 − 1.500) × 20 % − 2.850 = 2.850. T3: (45.000 − 2.000 [tope]) × 20 % − 5.700 = 2.900. T4: (60.000 − 3.000 [tope 2026]) × 20 % − 8.600 = 2.800.
  [2850, 2850, 2900, 2800].forEach((v, i) => casi(r[i], v, 'T' + (i + 1)));
});
await caso('Modelo 130 de 2027: 19 % con menos de 250.000 € en 2025, 20 % con 250.000 o más, 19 % si aún no había negocio y 20 % (diciéndolo) si no se sabe', async () => {
  await ventas(2027, 5000);
  const r = await ev(() => { window.__ir('2027-04-05T12:00:00'); const b = DB.business, v = {}; const q1 = () => ({imp: Math.round(GE.pagoACuentaTrimestre(2, 2027).importe * 100) / 100, txt: pf130Porque(2027)});
    b.anyo = '2019'; delete b.ventasPorAnio; v.sin = q1(); b.ventasPorAnio = {2025: 180000}; v.menos = q1(); b.ventasPorAnio = {2025: 250000}; v.justo = q1(); b.ventasPorAnio = {2025: 60000}; v.poco = q1(); delete b.ventasPorAnio; b.anyo = '2026'; v.nuevo = q1(); b.anyo = '2019'; v.t26 = pf130Tipo(2026).pct; return v; });
  // (15.000 − 750) = 14.250: al 20 % 2.850; al 19 % 2.707,50. (La minoración por rendimientos bajos no aplica: en 2026 ganó 60.000 €.)
  assert.equal(r.sin.imp, 2850); assert.match(r.sin.txt, /no sé cuánto facturaste en 2025/); assert.equal(r.menos.imp, 2707.5); assert.match(r.menos.txt, /Al 19 %: en 2025 facturaste 180\.000/); assert.equal(r.justo.imp, 2850); assert.match(r.justo.txt, /llega a 250\.000/);
  assert.match(r.poco.txt, /ya no tienes que presentarlo/); assert.doesNotMatch(r.menos.txt, /presentarlo/); assert.equal(r.nuevo.imp, 2707.5); assert.equal(r.t26, 0.20);
});
await caso('…y si la app tiene las ventas de 2025, las usa (un año a medias se eleva a 12 meses)', async () => assert.deepEqual(await ev(async () => { const s = DB.sales, v = [];
  const pon = (n, base) => { DB.sales = s.concat(Array.from({length: n}, (_, i) => ({id: 1 + i, date: `2025-${String(12 - i).padStart(2, '0')}-10`, total: base * 1.1, items: [{name: 'x', qty: 1, price: base * 1.1, ivaPct: 10}], tipo: 'mesa', status: 'cobrada'}))); v.push(pf130Tipo(2027).pct); };
  pon(12, 20000); pon(6, 20000); pon(6, 21000); DB.sales = s; return v; }), [0.19, 0.19, 0.20]));   // 240.000 · 120.000 en 6 meses = 240.000 · 126.000 en 6 meses = 252.000
await caso('En Mi Negocio de 2027 se puede escribir la cifra de 2025, se guarda y vuelve a salir; en 2026 no aparece', async () => {
  const r = await ev(async () => { const v = {}; DB.business.formaJuridica = 'autonomo'; DB.business.regimenFiscal = 'directa'; delete DB.business.ventasPorAnio;
    window.__ir('2026-12-20T12:00:00'); currentFolder = 'gestion'; navigate('minegocio'); renderMiNegocio(); v.en26 = !!document.getElementById('mn-ventas-ref'); window.__ir('2027-02-01T12:00:00'); renderMiNegocio();
    const c = document.getElementById('mn-ventas-ref'); v.etiqueta = document.querySelector('label[for="mn-ventas-ref"]').textContent; c.value = '199000'; saveBusiness(true); v.guardado = {...DB.business.ventasPorAnio}; renderMiNegocio(); v.vuelve = document.getElementById('mn-ventas-ref').value; document.getElementById('mn-ventas-ref').value = ''; saveBusiness(true); v.borrado = {...DB.business.ventasPorAnio}; return v; });
  assert.deepEqual(r, {en26: false, etiqueta: 'Ventas netas de 2025 (€, sin IVA)', guardado: {2025: 199000}, vuelve: '199000', borrado: {}});
});
await caso('Módulos: 10 % de reducción en 2026 (131: solo en el 4.º trimestre), 5 % en 2027; y el 2026 mirado desde 2027 da lo mismo, también el índice de inicio', async () => {
  const mira = iso => ev(iso => { window.__ir(iso); DB.business.regimenFiscal = 'modulos'; GE.config; DB.ge.config = DB.ge.config || {}; DB.ge.config.modulos = {epigrafe: '673.2', titularTrabaja: true, mesas: 10, kw: 10, barra: 5, personalOverride: 2, anioInicio: '2026'};
    const c = GE.calcModulos(2026), d = GE.calcModulos(2027); return {a: c.rendimientoAnual, q: c.pago131Q, i: c.indiceAplicado.valor, a27: d.rendimientoAnual, q27: d.pago131Q, i27: d.indiceAplicado.valor, p: [2, 11].map(m => GE.pagoACuentaTrimestre(m, 2026).importe), imp: GE.impuestoMes(5, 2026)}; }, iso);
  const x = await mira('2026-12-20T12:00:00'), y = await mira('2027-01-05T12:00:00');
  // 2 asalariados × 1.643,93 + 1 titular × 11.413,08 + 10 kW × 94,48 + 10 mesas × 119,67 + 5 m × 163,76 = 17.661,24; empleo: (0,10 + 0,15) × 1.643,93 = 410,98 → 17.250,26; × 0,80 = 13.800,21
  const min = (2 * 1643.93 + 11413.08 + 944.8 + 1196.7 + 818.8 - 0.25 * 1643.93);
  casi(x.a, min * 0.8 * 0.9, 'anual 2026'); [0, 1, 2].forEach(i => casi(x.q[i], min * 0.8 * 0.95 * 0.04, 'T' + (i + 1))); casi(x.q[3], min * 0.8 * 0.9 * 0.04, 'T4'); casi(x.a27, min * 0.9 * 0.95, 'anual 2027'); casi(x.q27[3], min * 0.9 * 0.95 * 0.04, 'T4 de 2027');
  assert.deepEqual([x.i, x.i27], [0.8, 0.9]); assert.deepEqual(y, x, 'al llegar enero cambian las cifras de 2026');
});

// ── Nóminas guardadas
const nomina = async (extra = {}) => ev(async extra => { window.__ir('2026-06-10T12:00:00'); DB.business.regimenFiscal = 'directa'; DB.business.formaJuridica = 'sociedad'; DB.employees = [{id: 5, name: 'Ana', active: true}]; DB.ge.fijos = []; DB.ge.fijosLog = []; DB.ge.cierres = []; delete DB.ge.nominasAlDia;
  currentFolder = 'gestion'; navigate('economia'); GE.tab('fijos'); GE.newGFFromEmployee(5); const c = document.getElementById('gf-f-autocalc'); if(!c.checked){ c.checked = true; GE.toggleGFAutoCalc(); }
  const pon = (id, v) => { document.getElementById(id).value = v; }; pon('gf-f-contrato', extra.contrato || 'indefinido'); GE.gfContratoCambia(); pon('gf-f-pagas', '14'); pon('gf-f-brutoanual', extra.bruto || ''); if(extra.neto) pon('gf-f-neto', extra.neto); if(extra.irpf) pon('gf-f-irpfpct', extra.irpf); if(extra.sspct) pon('gf-f-sspct', extra.sspct);
  GE.recalcGFAuto(); GE.saveGF(); if(extra.horas) DB.ge.fijos[0].extrasMes = {'2026-11': {horas: extra.horas, precioHora: 12}, '2027-01': {horas: extra.horas, precioHora: 12}}; return JSON.parse(JSON.stringify(DB.ge.fijos[0])); }, extra);
const mes = (y, m) => ev((y, m) => ({personal: geTotalPersonalNetoForMonth(y, m), irpf: geIrpfMensualForMonth(y, m), extra: geExtrasPersonalMes(y, m)}), y, m);
await caso('Nómina de 20.000 € brutos: al llegar enero pasa sola a 2027 (SS 32,23, retención 7,03) y los meses de 2026 no se mueven ni un céntimo', async () => {
  const g = await nomina({bruto: '20000', horas: 10}); assert.equal(g.tablas, 2026); assert.equal(g.ssPct, 32.15); assert.equal(g.irpfPct, 8.86);
  await ev(() => window.__ir('2026-12-31T23:00:00')); const dic = await mes(2026, 11), nov = await mes(2026, 10), jun = await mes(2026, 5);
  await ev(() => { window.__ir('2027-01-02T10:00:00'); GE.init(); });
  assert.deepEqual([await mes(2026, 11), await mes(2026, 10), await mes(2026, 5)], [dic, nov, jun]);
  const n = await ev(() => DB.ge.fijos[0]), ene = await mes(2027, 0); assert.equal(n.tablas, 2027); assert.equal(n.ssPct, 32.23); assert.equal(n.ssTrabPct, 6.52); assert.equal(n.irpfPct, 7.03);
  // Coste de enero sin extras: 20.000/12 × (1 + 32,23 %) = 2.203,83. Neto por paga: 20.000 × (1 − 0,0652 − 0,0703) / 14 = 1.235,00. IRPF del 111 de enero: una paga, 20.000/14 × 7,03 % = 100,43.
  casi(ene.personal - ene.extra, 20000 / 12 * 1.3223, 'enero'); casi(n.sueldoNeto, 1235, 'neto'); casi(dic.personal, 20000 / 12 * 1.3215, 'diciembre'); casi(ene.irpf - 120 * 0.0703, 20000 / 14 * 0.0703, '111 de enero', 0.03);
  casi(nov.extra, 120 * 1.3215, 'extras de noviembre'); casi(ene.extra, 120 * 1.3223, 'extras de enero');
  const v = await ev(() => { GE.tab('fijos'); const t = document.querySelector('.gf-aldia'); const txt = t.innerText.replace(/\s+/g, ' '); t.querySelector('button').click(); return {txt, queda: !!document.querySelector('.gf-aldia')}; });
  assert.match(v.txt, /tablas oficiales de 2027 \(coste al mes: \+1,3[34]/); assert.equal(v.queda, false); return v.txt;
});
await caso('Repetirlo no cambia nada más (dos aparatos, o entrar otra vez) y la ficha enseña qué falta de 2027', async () => {
  const r = await ev(() => { const a = JSON.stringify([DB.ge.fijos, DB.ge.fijosLog]); GE.init(); const dos = GE.nominasAlDia(); const b = JSON.stringify([DB.ge.fijos, DB.ge.fijosLog]); GE.editGF(DB.ge.fijos[0].id); const t = document.querySelector('.gg-aviso-tablas').innerText; closeModal(); return {igual: a === b, dos, t}; });
  assert.equal(r.igual, true); assert.equal(r.dos, null); assert.match(r.t, /base máxima de cotización/);
});
await caso('Un porcentaje puesto a mano y un neto escrito a mano se respetan', async () => {
  await nomina({neto: '1300', irpf: '12', sspct: '30'}); const r = await ev(() => { window.__ir('2027-03-02T10:00:00'); GE.init(); return DB.ge.fijos[0]; });
  assert.deepEqual([r.ssPct, r.irpfPct, r.sueldoNeto, r.ssTrabPct, r.tablas], [30, 12, 1300, 6.52, 2027]); casi(r.sueldoBruto, 1300 / (1 - 0.1852), 'bruto');
});
await caso('Si enero ya está cerrado no se toca: el cambio entra en febrero', async () => {
  await nomina({bruto: '30000'}); await ev(() => window.__ir('2027-02-20T10:00:00')); const ene = await mes(2027, 0);
  await ev(() => { DB.ge.cierres = ['2027-01']; GE.init(); }); assert.deepEqual(await mes(2027, 0), ene); casi((await mes(2027, 1)).personal, 30000 / 12 * 1.3223, 'febrero'); casi(ene.personal, 30000 / 12 * 1.3215, 'enero');
});
await caso('Al cargar más datos de 2027 (sube `rev`) se recalcula lo ya guardado: con otra base máxima cambia un sueldo alto', async () => {
  const r = await ev(() => { DB.ge.cierres = []; DB.ge.fijos = []; return null; }); await nomina({bruto: '84000'});
  const v = await ev(() => { window.__ir('2027-01-05T10:00:00'); GE.init(); const a = DB.ge.fijos[0].ssEmpresa; const T = TABLAS_OFICIALES[2027]; T.baseMax = 6000; T.rev++; GE.init(); const b = DB.ge.fijos[0].ssEmpresa, n = DB.ge.fijosLog.filter(e => e.fecha === '2027-01-01').length; delete T.baseMax; T.rev--; return {a, b, n, p: Object.keys(DB.ge.fijos[0].porAnio)}; });
  // 7.000 €/mes. Tope de 2026: 5.101,20 × 32,23 % + solidaridad de 1.898,80 (510,12 al 1,15 % y 1.388,68 al 1,25 %). Con tope 6.000: 6.000 × 32,23 % + 600 × 1,15 % + 400 × 1,25 %.
  casi(v.a, 5101.2 * 0.3223 + 510.12 * 0.0115 + 1388.68 * 0.0125, 'con la de 2026'); casi(v.b, 6000 * 0.3223 + 6.9 + 5, 'con la nueva'); assert.equal(v.n, 1); assert.deepEqual(v.p, ['2026']);
});
await caso('El administrador con el bruto escrito conserva su retención fija (35 % o 19 %), no la de un trabajador', async () => { const g = await nomina({contrato: 'administrador', bruto: '40000', irpf: '35'}); assert.equal(g.irpfPct, 35); assert.equal(g.ssPct, 0); });
await caso('Un aparato en 2028 con esta versión no inventa tablas: nombra todo lo que es de otro año', async () => { const r = await ev(() => { window.__ir('2028-01-05T10:00:00'); return {n: GE.nominasAlDia(), t: avisoTablasTxt('nomina')}; }); assert.equal(r.n, null); assert.match(r.t, /el salario mínimo.*\(de 2027\)/); assert.match(r.t, /base máxima.*\(de 2026\)/); });
await caso('Sin errores de JavaScript', () => assert.deepEqual(errs, []));
await nav.close(); console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ las tablas oficiales van cada una con su año'); process.exit(fallos ? 1 : 0);
