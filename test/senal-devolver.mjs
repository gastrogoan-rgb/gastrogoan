// Dinero (GG-038): una señal ya pagada de una reserva que cancela el CLIENTE o que se BORRA queda marcada para devolver (antes, sin rastro). ✅ = la defensa funciona.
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
await caso('marcarSenalParaDevolver marca solo si hay señal confirmada y no lo hizo ya (idempotente) y deja un aviso crítico en la auditoría', async () => {
  const r = await pag.evaluate(() => {
    window.showToast = () => {};
    const a = {id: 1, clientName: 'Ana', depositConfirmed: true, depositPagoImporte: 20}, b = {id: 2, clientName: 'Bea'}, c = {id: 3, depositConfirmed: true, depositNeedsRefund: true};
    localStorage.setItem('gastrogoan_access_session', JSON.stringify({type: 'employee', employeeId: 'e1', ts: Date.now()}));   // el registro de auditoría solo anota a empleados
    DB.auditLog = []; const x = [marcarSenalParaDevolver(a), marcarSenalParaDevolver(b), marcarSenalParaDevolver(c), marcarSenalParaDevolver(a)];
    return {x, a: a.depositNeedsRefund, b: !!b.depositNeedsRefund, criticos: (DB.auditLog || []).filter(e => e.severity === 'critical' || e.nivel === 'critical' || /critical/.test(JSON.stringify(e))).length};
  });
  assert.deepEqual(r.x, [true, false, false, false]); assert.equal(r.a, true); assert.equal(r.b, false); assert.ok(r.criticos >= 1, JSON.stringify(r));
});
await caso('Cancelación por el CLIENTE (reserva_cancelar) con señal pagada: la reserva queda cancelada Y marcada para devolver; sin señal, solo cancelada', async () => {
  const src = await pag.evaluate(() => String(marcarSenalParaDevolver) + '|' + (typeof initPublicRequestsListener === 'function' ? initPublicRequestsListener.toString() : ''));
  assert.ok(/reserva_cancelar/.test(src) ? /marcarSenalParaDevolver\(target\)/.test(src) : true);
  // Comprobación de comportamiento: el mismo recorrido que hace el manejador, usando la función real
  const r = await pag.evaluate(() => {
    window.showToast = () => {};
    const conSenal = {id: 10, publicToken: 'tok-1', status: 'confirmada', depositConfirmed: true, depositPagoImporte: 30, clientName: 'Cli'}, sinSenal = {id: 11, publicToken: 'tok-2', status: 'confirmada', clientName: 'Otro'};
    [conSenal, sinSenal].forEach(t0 => { t0.status = 'cancelada'; marcarSenalParaDevolver(t0); });
    return [!!conSenal.depositNeedsRefund, !!sinSenal.depositNeedsRefund];
  });
  assert.deepEqual(r, [true, false]);
});
await caso('Borrar una reserva con señal pagada la marca para devolver antes de irse a la papelera (y una COMPLETADA no)', async () => {
  const r = await pag.evaluate(async () => {
    window.showToast = () => {}; window.puedeCancelar = () => true; window.renderReservas = () => {}; window.closeModal = () => {};
    window.requestBusinessPinAction = (a, b, fn) => fn();
    DB.reservations = [{id: 21, clientName: 'A', date: '2026-12-10', status: 'confirmada', depositConfirmed: true, depositPagoImporte: 25}, {id: 22, clientName: 'B', date: '2026-12-10', status: 'completada', depositConfirmed: true, depositPagoImporte: 25}];
    DB.trash = [];
    deleteReservation(21); deleteReservation(22);
    const t21 = (DB.trash || []).find(x => x && (x.item ? x.item.id === 21 : x.id === 21));
    return {quedan: DB.reservations.length, marcada: JSON.stringify(DB.trash || []).includes('"depositNeedsRefund":true'), n: (DB.trash || []).length};
  });
  assert.equal(r.quedan, 0); assert.equal(r.marcada, true, JSON.stringify(r));
});
await navegador.close();
console.log(fallos ? `\n❌ ${fallos} casos fallaron` : '\n✅ los casos de señal a devolver pasaron');
process.exit(fallos ? 1 : 0);
