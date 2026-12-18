// 3/12 (negocio nuevo del dueño): (1) «Puesta a punto» NO da el horario por hecho nada más abrir la app; (2) la forma jurídica fijada en el generador llega SOLA al negocio, sin pulsar «Comprobar cambios». ✅ = la defensa funciona.
import puppeteer from 'puppeteer-core';
import assert from 'node:assert/strict';
const navegador = await puppeteer.launch({executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--no-sandbox'], headless: true});
const pag = await navegador.newPage();
await pag.setRequestInterception(true);
pag.on('request', r => /firebase|gstatic|googleapis|qrserver|nominatim|githubusercontent/.test(r.url()) ? r.abort() : r.continue());
await pag.goto('http://127.0.0.1:8950/dist/index.html', {waitUntil: 'domcontentloaded'});
await new Promise(r => setTimeout(r, 1500));
await pag.evaluate(async () => { await dbReadyPromise; });
let fallos = 0;
async function caso(n, fn){ try{ await fn(); console.log('✅ ' + n); } catch(e){ fallos++; console.log('❌ ' + n + '\n   ⤷ ' + (e && e.message || e)); } }
const ev = (f, ...a) => pag.evaluate(f, ...a);
await caso('Un negocio recién creado (horario de fábrica) NO tiene el horario hecho; ni normalizado ni con campos extra', async () => {
  const r = await ev(() => { const h = defaultHorario(); const norm = h.map(d => Object.assign({}, d, {extra: 1})); return [ppHorarioRevisado({horario: h}), ppHorarioRevisado({horario: norm}), ppHorarioRevisado({}), ppHorarioRevisado({horario: DB.business.horario}), puestaAPuntoTareas().esencial.find(x => x.id === 'horario').hecho]; });
  assert.deepEqual(r, [false, false, false, false, false]);
});
await caso('Escribir una hora, o cerrar un día, lo da por revisado', async () => {
  const r = await ev(() => { const a = defaultHorario(); a[0].turnos[0] = {ini: '13:00', fin: '16:00'}; const b = defaultHorario(); b[6].abierto = false; const c = defaultHorario(); c[2].seguido = {ini: '09:00', fin: '17:00'}; return [ppHorarioRevisado({horario: a}), ppHorarioRevisado({horario: b}), ppHorarioRevisado({horario: c})]; });
  assert.deepEqual(r, [true, true, true]);
});
const montar = (extra) => ev((extra) => { window.__avisos = []; window.showToast = m => window.__avisos.push(m); window.renderMiNegocio = () => {}; fiscalAutoUltimo = 0; DB.license = Object.assign({code: 'ABCD1234', tenantId: 't'}, extra || {}); delete DB.business.fiscalFijado; delete DB.business.formaJuridica; window.__lecturas = 0; window.verifyCodeIssuedOnPlatform = async () => { window.__lecturas++; return {formaJuridica: 'autonomo', regimenFiscal: 'directa', modalidadDirecta: 'simplificada', territorio: 'cataluna'}; }; }, extra);
await caso('Licencia sin datos fiscales: al abrir el negocio se piden solos a la plataforma, quedan fijados y NO sale ningún aviso', async () => {
  await montar(); const r = await ev(async () => { await ggFiscalAutoRefresco(); return {lic: DB.license.fiscal, forma: DB.business.formaJuridica, fijado: DB.business.fiscalFijado, avisos: window.__avisos.length, lecturas: window.__lecturas}; });
  assert.equal(r.lic.formaJuridica, 'autonomo'); assert.equal(r.forma, 'autonomo'); assert.equal(r.fijado, true); assert.equal(r.avisos, 0); assert.equal(r.lecturas, 1);
});
await caso('No repite la lectura en la misma hora; con los datos ya fijados la repite como mucho cada 6 h (por si GastroGoan los corrige) y los actualiza', async () => {
  await montar(); const una = await ev(async () => { await ggFiscalAutoRefresco(); await ggFiscalAutoRefresco(); return window.__lecturas; });
  assert.equal(una, 1, 'leyó más de una vez en la misma hora');
  const dos = await ev(async () => { fiscalAutoUltimo = 0; window.__lecturas = 0; DB.license = {code: 'ABCD1234', fiscal: {formaJuridica: 'sociedad'}}; await ggFiscalAutoRefresco(); return window.__lecturas; });
  assert.equal(dos, 1, 'fijado: una lectura cuando toca (cada 6 h), para recoger una corrección');
  const tres = await ev(async () => { window.__lecturas = 0; await ggFiscalAutoRefresco(); return {lecturas: window.__lecturas, forma: DB.license.fiscal.formaJuridica}; });
  assert.deepEqual(tres, {lecturas: 0, forma: 'autonomo'}, 'ya fijado y leído hace poco: no vuelve a leer; y la corrección de la plataforma ya entró');
});
await caso('Si la plataforma aún no tiene la forma jurídica, no inventa nada y no molesta; «Comprobar cambios» a mano sigue avisando', async () => {
  const r = await ev(async () => { fiscalAutoUltimo = 0; DB.license = {code: 'ABCD1234'}; delete DB.business.fiscalFijado; window.__avisos = []; window.verifyCodeIssuedOnPlatform = async () => ({at: 1}); await ggFiscalAutoRefresco(); const silencio = window.__avisos.length; await refrescarFiscalDeLicencia(); return {silencio, manual: window.__avisos.length, fiscal: DB.license.fiscal || null}; });
  assert.equal(r.silencio, 0); assert.equal(r.manual, 1); assert.equal(r.fiscal, null);
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de puesta a punto y forma jurídica automática pasaron');
process.exit(fallos ? 1 : 0);
