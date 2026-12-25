/* ============================================================
   PARA LLEVAR Y DELIVERY «SUBLIMES» (13/11) — plan en reports/Delivery y take away sublimes.md
   Regla de la casa: NADA de esto cuesta dinero por licencia. No hay servidor, ni SMS, ni API de WhatsApp: son marcas de tiempo,
   estados y avisos sobre datos que ya viven en la nube de cada negocio, más el navegador del cliente.
   ⚠️ Los textos nuevos van con gl({es,ca,en}) (prosa corta de interfaz): hay que escribirlos SIEMPRE en los tres idiomas.
   ============================================================ */

/* ───────── 1. ALARMA PERSISTENTE, SONIDO ACTIVADO Y PANTALLA ENCENDIDA (#1) ─────────
   Un único pitido corto se pierde con la cocina a mil. Mientras haya algo por atender (pedidos de la web pendientes, reservas por
   confirmar) suena cada 8 s al principio y se va espaciando hasta callar (ver «Cuándo SUENA»), parpadea la franja y el título de la pestaña cuenta cuántos hay. Los navegadores no dejan sonar sin un
   toque previo: cualquier toque en la pantalla desbloquea el sonido y, si aún no ha habido ninguno, un botón lo dice claro. */
const ENT_ALARMA_OFF_LS = 'gastrogoan_alarma_off';
let entAudio = null, entWake = null, entTituloBase = null, entUltimoN = -1;

function entAudioCtx(){
  try{
    if(!entAudio){ const C = window.AudioContext || window.webkitAudioContext; if(!C) return null; entAudio = new C(); }
    return entAudio;
  }catch(e){ return null; }
}
function entSonidoActivo(){ return !!(entAudio && entAudio.state === 'running'); }
function entAlarmaApagada(){ try{ return localStorage.getItem(ENT_ALARMA_OFF_LS) === '1'; }catch(e){ return false; } }
function entPitido(veces){
  const c = entAudioCtx();
  if(!c || c.state !== 'running') return false;
  try{
    const n = Math.max(1, veces || 1);
    for(let i = 0; i < n; i++){
      const t0 = c.currentTime + i * 0.32;
      const osc = c.createOscillator(), g = c.createGain();
      osc.type = 'sine'; osc.frequency.value = i % 2 ? 1175 : 880;
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.35, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.26);
      osc.connect(g); g.connect(c.destination); osc.start(t0); osc.stop(t0 + 0.28);
    }
    return true;
  }catch(e){ return false; }
}
async function entPedirWake(){
  try{
    if(!('wakeLock' in navigator) || entWake) return;
    entWake = await navigator.wakeLock.request('screen');
    entWake.addEventListener('release', () => { entWake = null; });
  }catch(e){ entWake = null; }
}
function entActivarSonido(){
  const c = entAudioCtx();
  const listo = () => { entPitido(2); entPedirWake(); try{ if(typeof renderTPV === 'function' && document.getElementById('view-tpv') && document.getElementById('view-tpv').classList.contains('active')) renderTPV(); }catch(e){} showToast(gl({es:'Sonido de avisos activado', ca:'So d\'avisos activat', en:'Alert sound on'})); };
  if(c && c.state === 'suspended') c.resume().then(listo).catch(() => {}); else listo();
}
function entToggleAlarma(){
  try{ if(entAlarmaApagada()) localStorage.removeItem(ENT_ALARMA_OFF_LS); else localStorage.setItem(ENT_ALARMA_OFF_LS, '1'); }catch(e){}
  entAlarmaTick(); if(typeof renderTPV === 'function') renderTPV();
}
// Qué espera a que alguien decida: pedidos de la web por aceptar y reservas por confirmar (con su fecha).
function entPendientesDetalle(){
  const out = [];
  try{
    if(typeof DB === 'undefined' || !DB || !DB.tpvOrders) return out;
    const hoy = todayStr();
    getPendingOnlineOrders().forEach(o => out.push({clave: 'o' + o.id, tipo: 'pedido', hoy: true, creado: o.createdAt}));
    (DB.reservations || []).filter(r => r && r.origen === 'publico' && r.status === 'pendiente' && (r.date || hoy) >= hoy)
      .forEach(r => out.push({clave: 'r' + r.id, tipo: 'reserva', hoy: (r.date || hoy) === hoy, creado: r.createdAt}));
  }catch(e){}
  return out;
}
function entPendientesAtencion(){ return entPendientesDetalle().length; }
/* ─ Cuándo SUENA (17/12, queja de un cliente: «suena un pling todo el rato») ─
   La alarma sonaba cada 8 s MIENTRAS hubiera algo pendiente, sin límite: una reserva de grupo por confirmar para el mes que
   viene, o un pedido que nadie atendía, convertía la sala en un hilo musical hasta el día siguiente. Ahora el sonido
   se gasta con la edad de lo pendiente (la franja roja y el título siguen hasta que alguien decide):
     · menos de 2 min desde que llegó → cada 8 s  (la cocina a mil: que no se pierda)
     · de 2 a 15 min                  → cada minuto (recordatorio)
     · pasados 15 min                 → en silencio (ya lo ha visto todo el mundo; sigue la franja)
   Las reservas solo suenan si son de HOY: una de otro día no es urgente de atender (su aviso de llegada ya sonó una vez). */
const ENT_ALARMA_FASES = [{hasta: 2 * 60000, cada: 8000}, {hasta: 15 * 60000, cada: 60000}];
const entVistoPrimero = {};
let entUltimoSonido = null;
function entAhora(){ return Date.now(); }
function entAlarmaIntervalo(edadMs){
  for(const f of ENT_ALARMA_FASES) if(edadMs < f.hasta) return f.cada;
  return Infinity;
}
// ¿Toca sonar ahora? Decide solo con la edad del pendiente MÁS NUEVO: si llega algo nuevo, vuelve a sonar con ganas.
function entAlarmaDecidir(edadesMs, ahora, ultimoSonido){
  if(!edadesMs.length) return false;
  const cada = entAlarmaIntervalo(Math.min(...edadesMs));
  if(cada === Infinity) return false;
  return ultimoSonido == null || ahora - ultimoSonido >= cada - 500;
}
const entSilenciados = new Set();   // lo que el usuario ha dado por visto con «Silenciar»: no suena ni sale el aviso hasta que llegue algo nuevo
function entEdadesUrgentes(ahora){
  const det = entPendientesDetalle(), vistos = new Set(), edades = [];
  det.forEach(d => {
    vistos.add(d.clave);
    if(entVistoPrimero[d.clave] == null) entVistoPrimero[d.clave] = ahora;
    if(!d.hoy || entSilenciados.has(d.clave)) return;   // una reserva de otro día no es urgente de atender
    const c = d.creado ? Date.parse(d.creado) : NaN;
    edades.push(Math.max(0, ahora - (isNaN(c) ? entVistoPrimero[d.clave] : c)));
  });
  Object.keys(entVistoPrimero).forEach(k => { if(!vistos.has(k)) delete entVistoPrimero[k]; });   // lo ya atendido se olvida
  [...entSilenciados].forEach(k => { if(!vistos.has(k)) entSilenciados.delete(k); });
  return edades;
}
/* Aviso con TEXTO (17/12): el cliente oía «una sirena» sin saber qué era ni dónde mirar, porque la franja roja solo existía dentro de
   «Para llevar» del TPV. Ahora, estés donde estés, mientras algo espere y no lo hayas silenciado sale un cartel que dice QUÉ es. */
function entAvisoPendientes(){
  let el = document.getElementById('gg-alarma-pend');
  const det = entAlarmaApagada() ? [] : entPendientesDetalle().filter(d => !entSilenciados.has(d.clave));
  if(!det.length){ if(el) el.remove(); return; }
  const np = det.filter(d => d.tipo === 'pedido').length, nr = det.length - np;
  const partes = [];
  if(np) partes.push(gl({es: np === 1 ? '1 pedido de la web por aceptar' : `${np} pedidos de la web por aceptar`, ca: np === 1 ? '1 comanda de la web per acceptar' : `${np} comandes de la web per acceptar`, en: np === 1 ? '1 web order to accept' : `${np} web orders to accept`}));
  if(nr) partes.push(gl({es: nr === 1 ? '1 reserva por confirmar' : `${nr} reservas por confirmar`, ca: nr === 1 ? '1 reserva per confirmar' : `${nr} reserves per confirmar`, en: nr === 1 ? '1 booking to confirm' : `${nr} bookings to confirm`}));
  if(!el){ el = document.createElement('div'); el.id = 'gg-alarma-pend'; el.setAttribute('role', 'alert'); document.body.appendChild(el); }
  const destino = np ? 'tpv' : 'reservas';
  const html = `<i class="ti ti-bell-ringing" aria-hidden="true"></i><span class="gg-ap-txt"><b>${escapeHtml(gl({es:'Es esta alarma:', ca:'És aquesta alarma:', en:'This is the alarm:'}))}</b> ${escapeHtml(partes.join(' · '))}</span>`
    + `<button type="button" class="btn btn-sm btn-fino btn-toque" onclick="navigate('${destino}')">${escapeHtml(gl({es:'Ver', ca:'Veure', en:'View'}))}</button>`
    + `<button type="button" class="btn btn-sm btn-fino btn-toque" onclick="entSilenciar()">${escapeHtml(gl({es:'Silenciar', ca:'Silenciar', en:'Mute'}))}</button>`;
  if(el.dataset.h !== html){ el.innerHTML = html; el.dataset.h = html; }
}
function entSilenciar(){
  entPendientesDetalle().forEach(d => entSilenciados.add(d.clave));
  entAvisoPendientes();
}
function entAlarmaTick(){
  try{
    const n = entAlarmaApagada() ? 0 : entPendientesAtencion();
    if(entTituloBase === null) entTituloBase = document.title.replace(/^\(\d+\) ¡Atiende! — /, '');
    if(n !== entUltimoN){
      entUltimoN = n;
      document.body.classList.toggle('ent-alarma', n > 0);
      document.title = n > 0 ? '(' + n + ') ' + gl({es:'¡Atiende!', ca:'Atén!', en:'Attend!'}) + ' — ' + entTituloBase : entTituloBase;
    }
    entAvisoPendientes();
    if(n > 0){
      const ahora = entAhora();
      if(entAlarmaDecidir(entEdadesUrgentes(ahora), ahora, entUltimoSonido)){
        entUltimoSonido = ahora;
        entPitido(2);
        try{ if(navigator.vibrate) navigator.vibrate([180, 90, 180]); }catch(e){}
      }
    }
  }catch(e){}
}
// Primer toque en cualquier sitio: desbloquea el sonido (política de los navegadores) y pide mantener la pantalla encendida en TPV y Cocina.
function entPrimerToque(){
  const c = entAudioCtx();
  if(c && c.state === 'suspended') c.resume().catch(() => {});
  try{
    const a = document.querySelector('.view.active'); const v = a ? a.id.replace(/^view-/, '') : '';
    if(v === 'tpv' || v === 'comandascocina') entPedirWake();
  }catch(e){}
}
document.addEventListener('pointerdown', entPrimerToque, {passive: true});
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible'){ entPedirWake(); entAlarmaTick(); } });
setInterval(entAlarmaTick, 8000);

/* ───────── 2. MODO OCUPADO Y PAUSA POR CANAL, CON CADUCIDAD (#7) ─────────
   Una válvula, no un interruptor: «+10/+15/+20 min» a la hora que se promete, o pausar solo llevar / solo domicilio, durante 15, 30
   o 60 minutos. Caduca solo (la web compara con su reloj; no hay servidor que tenga que acordarse de reanudar). */
function entPedidosCfg(){ if(!DB.business.pedidos) DB.business.pedidos = {}; return DB.business.pedidos; }
function entFuturo(iso){ if(!iso) return null; const d = new Date(iso); return (!isNaN(d) && d.getTime() > Date.now()) ? d : null; }
function entCanalPausado(tipo){
  const p = (DB.business && DB.business.pedidos) || {};
  return entFuturo(tipo === 'delivery' ? p.pausaDeliveryHasta : p.pausaTakeawayHasta);
}
let entTimerCaduca = null;
function entProgramarCaducidad(){
  clearTimeout(entTimerCaduca);
  if(typeof DB === 'undefined' || !DB || !DB.business) return;
  const p = (DB.business && DB.business.pedidos) || {};
  const fut = [p.ocupadoHasta, p.pausaTakeawayHasta, p.pausaDeliveryHasta].map(entFuturo).filter(Boolean).map(d => d.getTime());
  if(!fut.length) return;
  entTimerCaduca = setTimeout(() => { try{ if(typeof renderTPV === 'function' && document.querySelector('#view-tpv.active')) renderTPV(); }catch(e){} entProgramarCaducidad(); }, Math.max(1000, Math.min(...fut) - Date.now() + 500));
}
const entHoraCorta = d => d.toLocaleTimeString(localeActual(), {hour:'2-digit', minute:'2-digit'});

/* ───────── COCINA SATURADA (17/11, rehecho a petición del dueño) ─────────
   Un solo botón. Al pulsarlo se elige el canal —Para llevar, Domicilio o los dos— y CUÁNTOS MINUTOS la cocina no acepta pedidos nuevos (con − y +). Pasado ese
   tiempo se reanuda sola. A quien entra en la web de pedidos le sale «La cocina está que arde. Podrás hacer tu pedido en aproximadamente X minutos».
   Por debajo usa lo de siempre (pausaTakeawayHasta / pausaDeliveryHasta, con caducidad por reloj): no hay servidor que tenga que acordarse de reanudar. */
let entSatCanal = 'both', entSatMin = 15;
const ENT_SAT_MIN = 5, ENT_SAT_MAX = 180, ENT_SAT_PASO = 5;
function entSatHasta(){ return new Date(Date.now() + entSatMin * 60000); }
function entSatEstado(){
  const pT = entCanalPausado('takeaway'), pD = entCanalPausado('delivery');
  if(!pT && !pD) return null;
  const canal = pT && pD ? 'both' : (pT ? 'takeaway' : 'delivery');
  const hasta = new Date(Math.max(pT ? pT.getTime() : 0, pD ? pD.getTime() : 0));
  return {canal, hasta, mins: Math.max(1, Math.ceil((hasta.getTime() - Date.now()) / 60000))};
}
function entSatCanalTxt(c){
  return c === 'both' ? gl({es:'Para llevar y domicilio', ca:'Per emportar i domicili', en:'Pickup and delivery'})
    : c === 'takeaway' ? gl({es:'Para llevar', ca:'Per emportar', en:'Pickup'}) : gl({es:'Domicilio', ca:'Domicili', en:'Delivery'});
}
function entAbrirSaturada(){
  const act = entSatEstado();
  if(act){ entSatCanal = act.canal; entSatMin = Math.min(ENT_SAT_MAX, Math.max(ENT_SAT_MIN, Math.round(act.mins / ENT_SAT_PASO) * ENT_SAT_PASO)); }
  const op = (c, tx, ic) => `<button type="button" class="ent-sat-op${entSatCanal === c ? ' is-on' : ''}" data-c="${c}" aria-pressed="${entSatCanal === c}" onclick="entSatSetCanal('${c}')"><i class="ti ${ic}"></i><span>${escapeHtml(tx)}</span></button>`;
  openModal(`
    <div class="modal-header"><h3><i class="ti ti-flame"></i> ${escapeHtml(gl({es:'Cocina saturada', ca:'Cuina saturada', en:'Kitchen busy'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <p class="txt-xs" style="color:var(--muted);margin:0 0 12px">${escapeHtml(gl({es:'Durante este tiempo no se aceptan pedidos nuevos en lo que elijas. Al cliente de la web le sale: «La cocina está que arde. Podrás hacer tu pedido en aproximadamente X minutos».', ca:'Durant aquest temps no s\'accepten comandes noves en el que triïs. Al client del web li surt: «La cuina està que crema. Podràs fer la teva comanda d\'aquí a uns X minuts».', en:'During this time no new orders are accepted for what you choose. Web customers see: “The kitchen is on fire! You will be able to place your order in about X minutes”.'}))}</p>
    <div class="field"><label>${escapeHtml(gl({es:'¿Qué se pausa?', ca:'Què es pausa?', en:'What is paused?'}))}</label>
      <div class="ent-sat-ops" role="group">${op('takeaway', gl({es:'Para llevar', ca:'Per emportar', en:'Pickup'}), 'ti-shopping-bag')}${op('delivery', gl({es:'Domicilio', ca:'Domicili', en:'Delivery'}), 'ti-moped')}${op('both', gl({es:'Los dos', ca:'Els dos', en:'Both'}), 'ti-layout-grid')}</div></div>
    <div class="field"><label>${escapeHtml(gl({es:'Minutos sin aceptar pedidos', ca:'Minuts sense acceptar comandes', en:'Minutes without taking orders'}))}</label>
      <div class="ent-sat-paso">
        <button type="button" class="btn ent-sat-pm" onclick="entSatCambiar(-${ENT_SAT_PASO})" aria-label="${escapeHtml(gl({es:'Menos minutos', ca:'Menys minuts', en:'Fewer minutes'}))}">−</button>
        <span class="ent-sat-num"><b id="ent-sat-min">${entSatMin}</b> min</span>
        <button type="button" class="btn ent-sat-pm" onclick="entSatCambiar(${ENT_SAT_PASO})" aria-label="${escapeHtml(gl({es:'Más minutos', ca:'Més minuts', en:'More minutes'}))}">+</button>
      </div>
      <p class="txt-xs" style="margin:8px 0 0;color:var(--muted)">${escapeHtml(gl({es:'Se reanuda sola a las', ca:'Es reprèn sola a les', en:'Resumes by itself at'}))} <b id="ent-sat-hasta">${escapeHtml(entHoraCorta(entSatHasta()))}</b></p>
    </div>
    <div class="modal-footer" style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end">
      ${act ? `<button type="button" class="btn is-off" onclick="entSatReanudar()"><i class="ti ti-player-play"></i> ${escapeHtml(gl({es:'Reanudar ya', ca:'Reprendre ara', en:'Resume now'}))}</button>` : `<button type="button" class="btn" onclick="closeModal()">${escapeHtml(t('common.cancel'))}</button>`}
      <button type="button" class="btn btn-primary" onclick="entSatActivar()"><i class="ti ti-flame"></i> ${escapeHtml(act ? gl({es:'Actualizar', ca:'Actualitzar', en:'Update'}) : gl({es:'Activar', ca:'Activar', en:'Turn on'}))}</button>
    </div>`);
}
function entSatSetCanal(c){
  entSatCanal = c === 'takeaway' || c === 'delivery' ? c : 'both';
  document.querySelectorAll('.ent-sat-op').forEach(b => { const on = b.dataset.c === entSatCanal; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on); });
}
function entSatCambiar(d){
  entSatMin = Math.min(ENT_SAT_MAX, Math.max(ENT_SAT_MIN, entSatMin + d));
  const a = document.getElementById('ent-sat-min'), h = document.getElementById('ent-sat-hasta');
  if(a) a.textContent = entSatMin; if(h) h.textContent = entHoraCorta(entSatHasta());
}
function entSatActivar(){
  const p = entPedidosCfg(), hasta = entSatHasta().toISOString();
  // Lo elegido se pausa; lo NO elegido se reanuda: el modal refleja el estado entero, no suma pausas por encima de las que ya hubiera.
  p.pausaTakeawayHasta = (entSatCanal === 'takeaway' || entSatCanal === 'both') ? hasta : '';
  p.pausaDeliveryHasta = (entSatCanal === 'delivery' || entSatCanal === 'both') ? hasta : '';
  saveDB(); entProgramarCaducidad(); closeModal(); renderTPV();
  logAudit('edit', gl({es:'Cocina saturada: ' + entSatCanalTxt(entSatCanal) + ' durante ' + entSatMin + ' min', ca:'Cuina saturada: ' + entSatCanalTxt(entSatCanal) + ' durant ' + entSatMin + ' min', en:'Kitchen busy: ' + entSatCanalTxt(entSatCanal) + ' for ' + entSatMin + ' min'}));
  showToast(gl({es:'Cocina saturada: sin pedidos nuevos ' + entSatMin + ' min (' + entSatCanalTxt(entSatCanal) + ')', ca:'Cuina saturada: sense comandes noves ' + entSatMin + ' min (' + entSatCanalTxt(entSatCanal) + ')', en:'Kitchen busy: no new orders for ' + entSatMin + ' min (' + entSatCanalTxt(entSatCanal) + ')'}));
}
function entSatReanudar(){
  const p = entPedidosCfg(); p.pausaTakeawayHasta = ''; p.pausaDeliveryHasta = '';
  // Quien reanuda a mano manda: sin esto la autopausa veía los mismos N pedidos en curso y volvía a pausar a los 20 segundos (25/12).
  if(parseInt(p.autopausaN) > 0) p.autopausaNoAntes = new Date(Date.now() + 30 * 60000).toISOString();
  saveDB(); closeModal(); renderTPV();
  showToast(gl({es:'Pedidos reanudados', ca:'Comandes represes', en:'Orders resumed'}));
}

// Los botones de pedidos del TPV, sueltos y en orden de uso (17/11): lo que se usa en pleno servicio arriba (cocina saturada, alarma) y lo que se abre de vez en cuando
// después. Captación y Tiempos ya no están aquí: viven en Mi Negocio › Pedidos online, que es donde se configuran.
function entBarraHtml(){
  const sat = entSatEstado();
  const alarmaOff = entAlarmaApagada();
  const btn = (ic, tx, fn, extra) => `<button type="button" class="btn btn-fino ent-bt${extra ? ' ' + extra : ''}" onclick="${fn}"><i class="ti ${ic}"></i> <span>${escapeHtml(tx)}</span></button>`;
  return `
  <div class="ent-barra" id="ent-barra">
    <div class="ent-sonido" id="ent-aviso-reloj" hidden></div>
    ${!entSonidoActivo() ? `<div class="ent-sonido"><i class="ti ti-volume-off"></i><span>${escapeHtml(gl({es:'El sonido de avisos está desactivado en este aparato: toca para activarlo y mantener la pantalla encendida.', ca:'El so d\'avisos està desactivat en aquest aparell: toca per activar-lo i mantenir la pantalla encesa.', en:'Alert sound is off on this device: tap to turn it on and keep the screen awake.'}))}</span><button type="button" class="btn btn-fino is-lim" id="ent-activar-sonido" onclick="entActivarSonido()">${escapeHtml(gl({es:'Activar sonido', ca:'Activar so', en:'Turn sound on'}))}</button></div>` : ''}
    <div class="ent-botones">
      ${btn('ti-flame', gl({es:'Cocina saturada', ca:'Cuina saturada', en:'Kitchen busy'}), 'entAbrirSaturada()', 'ent-sat' + (sat ? ' is-lim' : ''))}
      <button type="button" class="btn btn-fino ent-bt" id="ent-alarma-toggle" aria-pressed="${!alarmaOff}" onclick="entToggleAlarma()"><i class="ti ${alarmaOff ? 'ti-bell-off' : 'ti-bell-ringing'}"></i> <span>${escapeHtml(alarmaOff ? gl({es:'Alarma apagada (este aparato)', ca:'Alarma apagada (aquest aparell)', en:'Alarm off (this device)'}) : gl({es:'Alarma activa (este aparato)', ca:'Alarma activa (aquest aparell)', en:'Alarm on (this device)'}))}</span></button>
      ${btn('ti-phone-plus', gl({es:'Pedido por teléfono', ca:'Comanda per telèfon', en:'Phone order'}), 'entNuevoPedidoTelefono()')}
      ${btn('ti-moped', gl({es:'Mi reparto', ca:'El meu repartiment', en:'My deliveries'}), 'entAbrirRepartidor()')}
      ${btn('ti-device-tv', gl({es:'Pantalla de listos', ca:'Pantalla de llestos', en:'Ready screen'}), 'entAbrirTablero()')}
    </div>
    ${sat ? `<div class="ent-fila ent-sat-estado"><span class="ent-estado is-lim"><i class="ti ti-flame"></i> ${escapeHtml(gl({es:'Cocina saturada · ' + entSatCanalTxt(sat.canal) + ' · sin pedidos nuevos hasta las ' + entHoraCorta(sat.hasta) + ' (' + sat.mins + ' min)', ca:'Cuina saturada · ' + entSatCanalTxt(sat.canal) + ' · sense comandes noves fins a les ' + entHoraCorta(sat.hasta) + ' (' + sat.mins + ' min)', en:'Kitchen busy · ' + entSatCanalTxt(sat.canal) + ' · no new orders until ' + entHoraCorta(sat.hasta) + ' (' + sat.mins + ' min)'}))}</span>
      <button type="button" class="btn btn-sm btn-fino" onclick="entAbrirSaturada()">${escapeHtml(gl({es:'Cambiar', ca:'Canviar', en:'Change'}))}</button>
      <button type="button" class="btn btn-sm btn-fino is-off" onclick="entSatReanudar()">${escapeHtml(gl({es:'Reanudar ya', ca:'Reprendre ara', en:'Resume now'}))}</button></div>` : ''}
  </div>`;
}

/* ───────── 3. «EN CAMINO»: el repartidor pulsa «Salgo» (#2) ─────────
   El estado lo dispara un hecho real. Antes el cliente pasaba de «listo» a «entregado» sin enterarse de que salió. */
function markRepartoSalida(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || order.entregaEstado === 'entregado' || order.entregaEstado === 'encamino') return;
  const sigue = () => {
    order.entregaEstado = 'encamino';
    order.entregaSalidaAt = new Date().toISOString();
    logAudit('edit', gl({es:'Reparto: salió el pedido de ' + (order.clienteNombre || '?'), ca:'Repartiment: ha sortit la comanda de ' + (order.clienteNombre || '?'), en:'Delivery: order left for ' + (order.clienteNombre || '?')}));
    entGuardarTiempos(order);
    saveDB();
    if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
    refreshRepartoUI(orderId);
    showToast(gl({es:'En camino. El cliente ya lo ve en su seguimiento.', ca:'En camí. El client ja ho veu al seu seguiment.', en:'On its way. The customer sees it now.'}));
  };
  if(!entEmpaquetadoCompleto(order)){
    confirmModal(gl({es:'La lista de empaquetado no está completa. ¿Salir igualmente?', ca:'La llista d\'empaquetat no està completa. Sortir igualment?', en:'The packing list is not complete. Leave anyway?'}), {confirmLabel: gl({es:'Salir igualmente', ca:'Sortir igualment', en:'Leave anyway'})}).then(ok => { if(ok) sigue(); });
    return;
  }
  sigue();
}
// Minutos reales de reparto de un código postal: mediana de las entregas de los últimos 60 días (mínimo 5), o null si no hay histórico.
function tiempoRepartoCp(cp){
  cp = String(cp || '').replace(/\s+/g, ''); if(!cp) return null;
  const desde = Date.now() - 60 * 86400000, mins = [];
  (DB.sales || []).forEach(s => {
    const tm = s && s.tiempos; if(!tm || !tm.salio || !tm.entregado || String(tm.cp || '').replace(/\s+/g, '') !== cp) return;
    const a = new Date(tm.salio).getTime(), b = new Date(tm.entregado).getTime();
    if(!isNaN(a) && !isNaN(b) && b > a && b >= desde) mins.push((b - a) / 60000);
  });
  if(mins.length < 5) return null;
  mins.sort((x, y) => x - y);
  return Math.max(5, Math.round(mins[Math.floor(mins.length / 2)]));
}
// Marcas de tiempo del pedido, para la analítica (#18). Se guardan en la venta, que es lo que no se purga.
function entTiemposDeOrder(order){
  if(!order || (order.tipo !== 'takeaway' && order.tipo !== 'delivery')) return null;
  const prom = (order.date && order.time) ? new Date(order.date + 'T' + order.time) : null;
  const v = ventanaPromesaPedido(order);
  return {
    canal: order.tipo, cp: order.clienteCodigoPostal || '', origen: order.origenOnline ? 'web' : (order.plataformaId ? 'plataforma' : 'local'),
    creado: order.createdAt || '', prometida: prom && !isNaN(prom) ? prom.toISOString() : '', hasta: v ? v.hasta : '',
    aceptado: order.aceptadoAt || '', listo: order.listoAt || '', salio: order.entregaSalidaAt || '', entregado: order.entregadoAt || '', recogido: order.recogidoAt || '',
    repartidor: order.repartidorId || order.repartidorCourierId || null
  };
}
function entGuardarTiempos(order){
  try{ const sale = (DB.sales || []).find(s => s && s.id === order.id); const tm = entTiemposDeOrder(order); if(sale && tm) sale.tiempos = tm; }catch(e){}
}

/* ───────── 4. LISTA DE EMPAQUETADO Y ETIQUETA DE BOLSA (#9, #17) ─────────
   Lo que más falla es la bolsa: la bebida, la salsa, los cubiertos. Una lista que hay que completar antes de salir, con una
   comprobación más si el pedido lleva alergias, y la etiqueta «bolsa 1 de 2» para el rollo de 58/80 mm. */
const ENT_RX_ALERGIA = /alerg|celiac|cel[ií]ac|gluten|lactosa|frutos? secos|cacahuet|marisco|huevo|s[eé]samo|sulfit|intoleran/i;
function entTieneAlergia(order){
  if(ENT_RX_ALERGIA.test(String(order.notas || '') + ' ' + String(order.instrucciones || ''))) return true;
  return (order.items || []).some(l => ENT_RX_ALERGIA.test(String(l.notas || '')));
}
function entEmpaquetadoLineas(order){
  const out = [];
  (order.items || []).filter(l => !l.isShipping).forEach((l, i) => out.push({k: 'l' + i, txt: l.qty + '× ' + l.name, bebida: !!l.bebida}));
  out.push({k: 'cub', txt: gl({es:'Cubiertos y servilletas', ca:'Coberts i tovallons', en:'Cutlery and napkins'})});
  out.push({k: 'sal', txt: gl({es:'Salsas y extras', ca:'Salses i extres', en:'Sauces and extras'})});
  out.push({k: 'tic', txt: gl({es:'Bolsa revisada contra el ticket', ca:'Bossa revisada contra el tiquet', en:'Bag checked against the receipt'})});
  if(entTieneAlergia(order)) out.push({k: 'ale', txt: gl({es:'Alergias: comprobado dos veces', ca:'Al·lèrgies: comprovat dues vegades', en:'Allergies: checked twice'})});
  return out;
}
function entEmpaquetadoCompleto(order){
  if(!order || (order.tipo !== 'delivery' && order.tipo !== 'takeaway')) return true;
  if(!(order.items || []).length) return true;
  const c = (order.empaq && order.empaq.c) || {};
  return entEmpaquetadoLineas(order).every(x => c[x.k]);
}
function entEmpaqToggle(orderId, k){
  const order = DB.tpvOrders.find(o => o.id === orderId); if(!order) return;
  if(!order.empaq) order.empaq = {c: {}, bolsas: 1};
  order.empaq.c[k] = !order.empaq.c[k];
  saveDB(); refreshEntregaUI(orderId);
}
function entEmpaqBolsas(orderId, n){
  const order = DB.tpvOrders.find(o => o.id === orderId); if(!order) return;
  if(!order.empaq) order.empaq = {c: {}, bolsas: 1};
  order.empaq.bolsas = Math.min(9, Math.max(1, parseInt(n) || 1));
  saveDB(); refreshEntregaUI(orderId);
}
function refreshEntregaUI(orderId){
  if(document.querySelector('.modal-overlay.active') && !document.getElementById('repartos-control-modal-body')) renderTableOrderModal(orderId);
  else if(typeof renderTPV === 'function') renderTPV();
}
// Resumen para la pestaña «Empaquetado»: «2/3» artículos metidos en bolsa.
function entEmpaqueResumen(order){
  const lineas = entEmpaquetadoLineas(order), c = (order.empaq && order.empaq.c) || {};
  if(!lineas.length) return '';
  const hechos = lineas.filter(x => c[x.k]).length;
  return ` <span class="badge ${hechos === lineas.length ? 'badge-green' : 'badge-amber'} txt-xs">${hechos}/${lineas.length}</span>`;
}
function entEmpaquetadoHtml(order){
  const lineas = entEmpaquetadoLineas(order), c = (order.empaq && order.empaq.c) || {}, bolsas = (order.empaq && order.empaq.bolsas) || 1;
  const hechos = lineas.filter(x => c[x.k]).length;
  return `<div class="card ent-empaq" id="ent-empaq-${order.id}">
    <h3 style="justify-content:space-between;font-size:14px"><span><i class="ti ti-package"></i> ${escapeHtml(gl({es:'Empaquetado', ca:'Empaquetat', en:'Packing'}))}</span><span class="badge ${hechos === lineas.length ? 'badge-green' : 'badge-amber'}">${hechos}/${lineas.length}</span></h3>
    <div class="ent-empaq-lista">${lineas.map(x => `<label class="ent-chk${c[x.k] ? ' is-hecho' : ''}"><input type="checkbox" ${c[x.k] ? 'checked' : ''} onchange="entEmpaqToggle(${order.id}, '${x.k}')"><span>${escapeHtml(x.txt)}${x.bebida ? ' <i class="ti ti-cup"></i>' : ''}</span></label>`).join('')}</div>
    <div class="ent-empaq-pie">
      <label class="txt-xs">${escapeHtml(gl({es:'Bolsas', ca:'Bosses', en:'Bags'}))} <input type="number" min="1" max="9" value="${bolsas}" style="width:64px" onchange="entEmpaqBolsas(${order.id}, this.value)"></label>
      <button type="button" class="btn btn-sm btn-fino" onclick="entImprimirEtiquetas(${order.id})"><i class="ti ti-printer"></i> ${escapeHtml(gl({es:'Etiquetas de bolsa', ca:'Etiquetes de bossa', en:'Bag labels'}))}</button>
    </div>
  </div>`;
}
function entTituloComanda(order){
  const v = ventanaPromesaPedido(order);
  const hora = v ? entHoraCorta(new Date(v.desde)) + '–' + entHoraCorta(new Date(v.hasta)) : (order.time || '');
  const canal = order.tipo === 'delivery' ? gl({es:'DOMICILIO', ca:'DOMICILI', en:'DELIVERY'}) : gl({es:'RECOGER', ca:'RECOLLIR', en:'PICKUP'});
  const ref = order.clientRef && typeof codigoCortoPublico === 'function' ? ' · Nº ' + codigoCortoPublico(order.clientRef) : '';
  return [canal, order.clienteNombre || '', hora, ref.trim()].filter(Boolean).join(' · ');
}
function entImprimirEtiquetas(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId); if(!order) return;
  const n = (order.empaq && order.empaq.bolsas) || 1;
  const ancho = 80;
  const v = ventanaPromesaPedido(order);
  const hora = v ? entHoraCorta(new Date(v.desde)) + '–' + entHoraCorta(new Date(v.hasta)) : (order.time || '');
  const ref = order.clientRef && typeof codigoCortoPublico === 'function' ? codigoCortoPublico(order.clientRef) : String(order.id).slice(-4);
  const alergia = entTieneAlergia(order);
  const una = i => `<div style="${i < n ? 'page-break-after:always;' : ''}text-align:center;padding:4px 0">
    <div style="font-size:22px;font-weight:800">${escapeHtml(order.clienteNombre || togoOrderLabel(order))}</div>
    <div style="font-size:15px;margin:2px 0">${escapeHtml(order.tipo === 'delivery' ? gl({es:'Domicilio', ca:'Domicili', en:'Delivery'}) : gl({es:'Para recoger', ca:'Per recollir', en:'Pickup'}))} · ${escapeHtml(hora)}</div>
    <div style="font-size:15px">Nº ${escapeHtml(ref)}</div>
    <div style="font-size:30px;font-weight:800;margin-top:4px;border-top:1px dashed #000;padding-top:4px">${escapeHtml(gl({es:'BOLSA', ca:'BOSSA', en:'BAG'}))} ${i} / ${n}</div>
    ${alergia ? `<div style="border:2px solid #000;margin-top:6px;padding:3px;font-weight:700;font-size:14px">⚠ ${escapeHtml(gl({es:'ALERGIAS: revisar', ca:'AL·LÈRGIES: revisar', en:'ALLERGIES: check'}))}</div>` : ''}
  </div>`;
  /* TIQUETERA PRIMERO (17/12): lo que se imprime en rollo sale por la impresora de comandas, no por la del navegador. Si el negocio imprime
     (Mi Negocio → Impresoras) y hay una tiquetera activa que lleve comida o todo, cada etiqueta sale por ella como un vale corto (nombre,
     canal y hora, Nº, bolsa i/n y aviso de alergias); si no, se mantiene la vía de siempre (impresora del navegador). */
  const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
  const tiqueteras = (modo === 'impresion' && typeof ensureComandaPrinters === 'function') ? ensureComandaPrinters().filter(p => p.activo && ['todo', 'comida'].includes(p.contenido)) : [];
  if(tiqueteras.length && typeof printComandaTicket === 'function'){
    const p = tiqueteras[0];
    for(let i = 1; i <= n; i++){
      const lineas = [{qty: '', name: order.clienteNombre || togoOrderLabel(order), notas: ''}, {qty: '', name: (order.tipo === 'delivery' ? gl({es:'Domicilio', ca:'Domicili', en:'Delivery'}) : gl({es:'Para recoger', ca:'Per recollir', en:'Pickup'})) + ' · ' + hora, notas: ''}, {qty: '', name: 'Nº ' + ref, notas: ''}];
      if(alergia) lineas.push({qty: '', name: '⚠ ' + gl({es:'ALERGIAS: revisar', ca:'AL·LÈRGIES: revisar', en:'ALLERGIES: check'}), notas: ''});
      printComandaTicket(p.nombre, '🛍 ' + gl({es:'BOLSA', ca:'BOSSA', en:'BAG'}) + ' ' + i + ' / ' + n, lineas, p.anchoTicket, null, p.id);
    }
    return;
  }
  let h = ''; for(let i = 1; i <= n; i++) h += una(i);
  printViaBrowser(h, ancho, gl({es:'Etiquetas de bolsa', ca:'Etiquetes de bossa', en:'Bag labels'}), {html: true});
}

/* ───────── RUTAS SUGERIDAS (17/12) ─────────
   El reparto salía pedido a pedido: cada domicilio se asignaba solo y la «ruta» solo existía DESPUÉS de repartirlos (los de un mismo
   repartidor). Ahora el panel de Repartos propone cómo juntar los que AÚN NO HAN SALIDO en vueltas razonables, sin coste (nada de APIs
   de pago: solo código postal, hora prometida y un tope de paradas):
     · misma zona: el mismo código postal o uno vecino (mismo prefijo de 3 cifras y diferencia ≤ 1);
     · horas compatibles: la hora prometida de cada parada a menos de `ventanaRutaMin` (30 por defecto) de la primera de la ruta;
     · capacidad: como mucho `maxParadasPorRuta` (4 por defecto) paradas;
     · sin pisar a nadie: un pedido ya asignado solo se junta con los del MISMO repartidor.
   Solo se enseñan las rutas de 2 o más paradas (un domicilio suelto no necesita sugerencia). «Asignar ruta» pone al repartidor elegido en todos
   sus pedidos de una vez; «Abrir en Maps» abre la vuelta con las paradas ordenadas por hora. No cambia nada por sí sola. */
function entCpVecinos(a, b){
  const x = String(a || '').replace(/\D/g, ''), y = String(b || '').replace(/\D/g, '');
  if(!x || !y) return false;
  if(x === y) return true;
  return x.length === 5 && y.length === 5 && x.slice(0, 3) === y.slice(0, 3) && Math.abs(parseInt(x) - parseInt(y)) <= 1;
}
function entHoraPrometida(o){
  const v = (typeof ventanaPromesaPedido === 'function') ? ventanaPromesaPedido(o) : null;
  const t0 = v ? new Date(v.desde).getTime() : NaN;
  return isNaN(t0) ? new Date(o.createdAt || Date.now()).getTime() : t0;
}
function entRutasSugeridas(){
  const p = (DB.business && DB.business.pedidos) || {};
  const ventana = (p.ventanaRutaMin != null ? p.ventanaRutaMin : 30) * 60000, max = Math.max(2, p.maxParadasPorRuta != null ? p.maxParadasPorRuta : 4);
  const pend = getActiveRepartosOrders().filter(o => o.entregaEstado !== 'encamino' && o.entregaEstado !== 'entregado' && o.clienteDireccion);
  const clave = o => o.repartidorId ? 'emp:' + o.repartidorId : (o.repartidorCourierId ? 'courier:' + o.repartidorCourierId : '');
  pend.sort((a, b) => entHoraPrometida(a) - entHoraPrometida(b));
  const rutas = [];
  pend.forEach(o => {
    const t0 = entHoraPrometida(o), k = clave(o);
    const r = rutas.find(x => x.orders.length < max && entCpVecinos(x.orders[0].clienteCodigoPostal, o.clienteCodigoPostal) && Math.abs(t0 - x.t0) <= ventana && (!x.k || !k || x.k === k));
    if(r){ r.orders.push(o); if(k) r.k = k; }
    else rutas.push({orders: [o], t0, k});
  });
  return rutas.filter(r => r.orders.length >= 2).map((r, i) => {
    const horas = r.orders.map(entHoraPrometida), fmt = ms => new Date(ms).toTimeString().slice(0, 5);
    const cps = [...new Set(r.orders.map(o => String(o.clienteCodigoPostal || '').trim()).filter(Boolean))];
    return {n: i + 1, orders: r.orders, repartidor: r.k, zona: cps.join(' · '), desde: fmt(Math.min(...horas)), hasta: fmt(Math.max(...horas)), cobrar: r.orders.reduce((a, o) => a + (o.pagado ? 0 : orderTotal(o)), 0)};
  });
}
function entRutasSugeridasHtml(){
  const rutas = entRutasSugeridas();
  if(!rutas.length) return '';
  return `<h4 style="margin:6px 0"><i class="ti ti-route"></i> ${escapeHtml(gl({es:'Rutas sugeridas', ca:'Rutes suggerides', en:'Suggested routes'}))} (${rutas.length})</h4>
    <p class="pr-ayuda" style="margin:0 0 8px">${escapeHtml(gl({es:'Domicilios que aún no han salido, juntos por zona y hora prometida. Solo es una propuesta: no cambia nada hasta que asignes la ruta.', ca:'Domicilis que encara no han sortit, junts per zona i hora promesa. Només és una proposta: no canvia res fins que assignis la ruta.', en:'Deliveries that have not left yet, grouped by area and promised time. It is only a suggestion: nothing changes until you assign the route.'}))}</p>
    <div class="ent-rutas">${rutas.map(r => `
      <div class="card ent-ruta" data-ruta="${r.n}">
        <h3 style="justify-content:space-between;font-size:14px"><span><i class="ti ti-route"></i> ${escapeHtml(gl({es:'Ruta', ca:'Ruta', en:'Route'}))} ${r.n} · ${r.orders.length} ${escapeHtml(gl({es:'paradas', ca:'parades', en:'stops'}))}</span><span class="badge badge-gray">${escapeHtml(r.desde)}${r.hasta !== r.desde ? '–' + escapeHtml(r.hasta) : ''}</span></h3>
        ${r.zona ? `<div class="txt-xs" style="color:var(--muted);margin-bottom:6px"><i class="ti ti-map-pin"></i> ${escapeHtml(r.zona)}${r.cobrar ? ` · ${escapeHtml(gl({es:'a cobrar', ca:'a cobrar', en:'to collect'}))} ${fmtMoney(r.cobrar)}` : ''}</div>` : ''}
        <ol class="ent-ruta-paradas">${r.orders.map(o => `<li><b>${escapeHtml(o.clienteNombre || togoOrderLabel(o))}</b> <span class="txt-xs">${escapeHtml(o.clienteDireccion || '')}</span> <small>${escapeHtml(new Date(entHoraPrometida(o)).toTimeString().slice(0, 5))}</small></li>`).join('')}</ol>
        <div class="ent-ruta-acc">
          ${(DB.employees.some(e => (e.area || 'cocina') === 'sala') || ((DB.business && DB.business.ownCouriers) || []).length) ? `<span class="ent-ruta-sel">${renderRepartidorFieldHtml('ent-ruta-rep-' + r.n, r.repartidor || '')}</span><button type="button" class="btn btn-sm btn-fino is-on" onclick="entAsignarRuta(${r.n})"><i class="ti ti-user-check"></i> ${escapeHtml(gl({es:'Asignar ruta', ca:'Assignar ruta', en:'Assign route'}))}</button>` : ''}
          <a class="btn btn-sm btn-fino" href="${escapeHtml(buildRouteMapsUrl(r.orders, {respetarOrden: true}) || '#')}" target="_blank" rel="noopener"><i class="ti ti-map-2"></i> ${escapeHtml(gl({es:'Abrir en Maps', ca:'Obrir a Maps', en:'Open in Maps'}))}</a>
        </div>
      </div>`).join('')}</div>`;
}
function entAsignarRuta(n){
  const r = entRutasSugeridas().find(x => x.n === n); if(!r) return;
  const raw = (document.getElementById('ent-ruta-rep-' + n) || {}).value || '';
  if(!raw){ showToast(gl({es:'Elige a quién se la das.', ca:'Tria a qui li la dónes.', en:'Choose who gets it.'})); return; }
  r.orders.forEach(o => assignRepartidorForOrder(o.id, raw));
  showToast(gl({es:`Ruta de ${r.orders.length} paradas asignada`, ca:`Ruta de ${r.orders.length} parades assignada`, en:`${r.orders.length}-stop route assigned`}));
  if(document.getElementById('repartos-control-modal-body') && typeof renderRepartosControlModalBody === 'function') renderRepartosControlModalBody();
}

/* ───────── 5. VISTA DEL REPARTIDOR (#15) ─────────
   Lo mínimo para quien va en moto: lista por hora prometida, un botón enorme por paso («Salgo», «Entregado»), dirección con Maps
   y Waze, teléfono, cuánto cobrar y con qué billete paga. Funciona sin conexión como el resto de la app. */
function entRepartosDe(empId){
  const todos = getActiveRepartosOrders();
  const mios = empId ? todos.filter(o => o.repartidorId === empId) : todos;
  return mios.slice().sort((a, b) => (((a.date || '') + ' ' + (a.time || '99:99')).localeCompare((b.date || '') + ' ' + (b.time || '99:99'))));
}
function entAbrirRepartidor(){
  openModal(`<div class="modal-header"><h3><i class="ti ti-moped"></i> ${escapeHtml(gl({es:'Mi reparto', ca:'El meu repartiment', en:'My deliveries'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div><div id="ent-rep-body"></div>`, {order: true});
  entPintarRepartidor();
}
function entPintarRepartidor(){
  const box = document.getElementById('ent-rep-body'); if(!box) return;
  const yo = loggedInEmployeeId();
  const lista = entRepartosDe(yo);
  const cobro = o => { const f = computeFinalTotal(o); return f.amountDue; };
  const tarjeta = o => lista.length ? `
    <article class="card ent-rep-card${o.entregaEstado === 'encamino' ? ' is-encamino' : ''}${o === lista[0] ? ' is-siguiente' : ''}">
      <div class="ent-rep-top"><b>${escapeHtml(o.clienteNombre || togoOrderLabel(o))}</b><span class="ent-rep-hora"><i class="ti ti-clock"></i> ${escapeHtml(o.time || '—')}</span></div>
      ${o.clienteDireccion ? `<div class="ent-rep-dir"><i class="ti ti-map-pin"></i> ${escapeHtml(o.clienteDireccion)}${o.clienteCodigoPostal ? ' (' + escapeHtml(o.clienteCodigoPostal) + ')' : ''}</div>
        <div class="ent-rep-nav"><a class="btn btn-fino" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(o.clienteDireccion + ' ' + (o.clienteCodigoPostal || ''))}"><i class="ti ti-map-2"></i> Maps</a>
        <a class="btn btn-fino" target="_blank" rel="noopener" href="https://waze.com/ul?q=${encodeURIComponent(o.clienteDireccion + ' ' + (o.clienteCodigoPostal || ''))}&navigate=yes"><i class="ti ti-navigation"></i> Waze</a>
        ${o.clienteTelefono ? `<a class="btn btn-fino" href="tel:${escapeHtml(o.clienteTelefono.replace(/\s+/g, ''))}"><i class="ti ti-phone"></i> ${escapeHtml(gl({es:'Llamar', ca:'Trucar', en:'Call'}))}</a>` : ''}</div>` : ''}
      ${o.instrucciones ? `<div class="ent-rep-nota"><i class="ti ti-note"></i> ${escapeHtml(o.instrucciones)}</div>` : ''}
      ${o.sinContacto ? `<div class="ent-rep-nota">${o.fotoEntrega ? `<img src="${o.fotoEntrega}" alt="" style="max-width:120px;border-radius:4px;vertical-align:middle"> ` : `<button type="button" class="btn btn-sm btn-fino" onclick="entFotoEntrega(${o.id})"><i class="ti ti-camera"></i> ${escapeHtml(gl({es:'Foto de entrega', ca:'Foto de lliurament', en:'Delivery photo'}))}</button> `}<i class="ti ti-hand-off"></i> ${escapeHtml(gl({es:'Sin contacto: déjalo en la puerta', ca:'Sense contacte: deixa-ho a la porta', en:'Contactless: leave at the door'}))}</div>` : ''}
      <div class="ent-rep-cobro">${o.pagado ? `<span class="tp-av is-pago"><i class="ti ti-credit-card"></i> ${escapeHtml(t('label.paidOnline'))}</span>` : o.metodoPagoLocal === 'tarjeta' ? `<span class="tp-av"><i class="ti ti-credit-card"></i> ${escapeHtml(gl({es:'Paga con tarjeta al llegar · ', ca:'Paga amb targeta en arribar · ', en:'Pays by card on arrival · '}))}${fmtMoney(cobro(o))}</span>` : `<span class="tp-av is-inc"><i class="ti ti-cash"></i> ${escapeHtml(gl({es:'Cobrar ', ca:'Cobrar ', en:'Collect '}))}<b>${fmtMoney(cobro(o))}</b>${o.pagaCon ? ' · ' + escapeHtml(gl({es:'paga con ', ca:'paga amb ', en:'pays with '})) + fmtMoney(o.pagaCon) + ' → ' + escapeHtml(gl({es:'cambio ', ca:'canvi ', en:'change '})) + fmtMoney(Math.max(0, o.pagaCon - cobro(o))) : ''}</span>`}</div>
      <div class="ent-rep-btns">
        ${o.entregaEstado !== 'encamino' ? `<button type="button" class="btn btn-primary ent-grande" onclick="markRepartoSalida(${o.id}); setTimeout(entPintarRepartidor, 50)"><i class="ti ti-moped"></i> ${escapeHtml(gl({es:'Salgo', ca:'Surto', en:'Leaving'}))}</button>` : ''}
        <button type="button" class="btn ${o.entregaEstado === 'encamino' ? 'btn-primary' : 'btn-fino'} ent-grande" onclick="markRepartoEntregado(${o.id}); setTimeout(entPintarRepartidor, 50)"><i class="ti ti-circle-check"></i> ${escapeHtml(gl({es:'Entregado', ca:'Lliurat', en:'Delivered'}))}</button>
      </div>
    </article>` : '';
  const ruta = lista.length ? buildRouteMapsUrl(lista, {respetarOrden: true}) : null;
  box.innerHTML = `
    ${lista.length ? `<div class="ent-rep-sig"><span class="ent-rot">${escapeHtml(gl({es:'Siguiente parada', ca:'Propera parada', en:'Next stop'}))}</span><b>${escapeHtml(lista[0].clienteNombre || togoOrderLabel(lista[0]))}</b> · ${escapeHtml(lista[0].time || '—')}${lista[0].clienteDireccion ? ' · ' + escapeHtml(lista[0].clienteDireccion) : ''}${ruta && lista.length > 1 ? `<a class="btn btn-primary" target="_blank" rel="noopener" href="${ruta}"><i class="ti ti-route"></i> ${escapeHtml(gl({es:'Ruta completa (' + lista.length + ' paradas, por hora prometida)', ca:'Ruta completa (' + lista.length + ' parades, per hora promesa)', en:'Full route (' + lista.length + ' stops, by promised time)'}))}</a>` : ''}</div>` : ''}
    <p class="pr-ayuda">${escapeHtml(yo ? gl({es:'Solo ves los pedidos que te tocan.', ca:'Només veus les comandes que et toquen.', en:'You only see the orders assigned to you.'}) : gl({es:'Ves todos los repartos en curso, ordenados por la hora prometida.', ca:'Veus tots els repartiments en curs, ordenats per l\'hora promesa.', en:'You see every delivery in progress, ordered by promised time.'}))}</p>
    ${lista.length ? `<div class="ent-rep-lista">${lista.map(tarjeta).join('')}</div>` : `<div class="empty es-vacio"><i class="ti ti-moped"></i>${escapeHtml(gl({es:'No hay repartos pendientes.', ca:'No hi ha repartiments pendents.', en:'No deliveries pending.'}))}</div>`}
    ${yo || entEsRepartidorActual() ? `<div style="margin-top:10px"><button type="button" class="btn btn-fino" onclick="entAbrirMonedero()"><i class="ti ti-wallet"></i> ${escapeHtml(gl({es:'Mi monedero de hoy', ca:'La meva cartera d\'avui', en:'My wallet today'}))}</button></div>` : `<div style="margin-top:10px"><button type="button" class="btn btn-fino owner-only" onclick="entAbrirMonedero()"><i class="ti ti-wallet"></i> ${escapeHtml(gl({es:'Monederos de hoy', ca:'Carteres d\'avui', en:'Wallets today'}))}</button></div>`}`;
}
function entEsRepartidorActual(){ const id = loggedInEmployeeId(); const e = id ? (DB.employees || []).find(x => x.id === id) : null; return !!(e && e.esRepartidor); }

/* ───────── 6. MONEDERO Y LIQUIDACIÓN DEL REPARTIDOR (#16) ─────────
   Fondo (cambio que se le da) + efectivo que cobra − lo que entrega en caja = esperado. El encargado cuenta lo recibido SIN ver el
   esperado hasta guardar (a ciegas), y la diferencia queda anotada. La propina de cada pedido es del repartidor (norma del plan,
   igual que Toast); un bote común sería una decisión del negocio. */
// La jornada de un reparto: lo entregado antes de las 6:00 es de la noche anterior, y en hora del local (antes se cortaba la fecha UTC: pasada la medianoche el
// monedero salía a cero con el efectivo de la cena todavía encima). 25/12.
function entJornada(iso){
  const d = iso ? new Date(iso) : new Date(), dia = dateStr(d);
  return d.getHours() < 6 ? diaAnteriorStr(dia) : dia;
}
// Lo que queda por liquidar: el repartidor que liquida a mediodía y vuelve a repartir por la noche tiene otra vuelta que contar.
function entMonederoPendiente(m, d){ return Math.max(0, Math.round(((d ? d.efectivo : 0) - ((m && m.cerrado) ? (m.liquidado != null ? m.liquidado : (d ? d.efectivo : 0)) : ((m && m.liquidado) || 0))) * 100) / 100); }
function entMonederoCerrado(m, d){ return !!(m && m.cerrado) && entMonederoPendiente(m, d) < 0.005; }
function entMonederoDatos(fecha){
  if(!DB.business.repartoMonederos) DB.business.repartoMonederos = {};
  const dia = DB.business.repartoMonederos[fecha] || (DB.business.repartoMonederos[fecha] = {});
  return dia;
}
function entRepartosEntregadosDe(fecha){
  const out = {};
  const sumar = (o, ent) => {
    const k = o.repartidorId ? 'emp:' + o.repartidorId : (o.repartidorCourierId ? 'courier:' + o.repartidorCourierId : null); if(!k) return;
    const r = out[k] || (out[k] = {k, n: 0, efectivo: 0, propinas: 0});
    r.n++; const f = computeFinalTotal(o);
    if(!o.pagado && o.metodoPagoLocal !== 'tarjeta') r.efectivo += f.amountDue || 0;
    r.propinas += o.propina || 0;
  };
  (DB.tpvOrders || []).forEach(o => { if(esRepartoPropio(o) && o.entregaEstado === 'entregado' && o.entregadoAt && entJornada(o.entregadoAt) === fecha) sumar(o); });
  return out;
}
function entRiderNombre(k){
  if(k.startsWith('emp:')){ const e = (DB.employees || []).find(x => x.id === parseInt(k.slice(4))); return e ? e.name : gl({es:'Repartidor eliminado', ca:'Repartidor eliminat', en:'Deleted courier'}); }
  const c = ((DB.business && DB.business.ownCouriers) || []).find(x => x.id === parseInt(k.slice(8))); return c ? c.nombre : gl({es:'Repartidor eliminado', ca:'Repartidor eliminat', en:'Deleted courier'});
}
function entMonederosAbiertos(fecha){
  const dia = (DB.business.repartoMonederos || {})[fecha || entJornada()] || {};
  return Object.values(entRepartosEntregadosDe(fecha || entJornada())).filter(r => r.efectivo > 0 && !entMonederoCerrado(dia[r.k], r));
}
function entAbrirMonedero(){
  const hoy = entJornada(), datos = entRepartosEntregadosDe(hoy), dia = entMonederoDatos(hoy);
  const yo = loggedInEmployeeId(); const mioKey = yo ? 'emp:' + yo : null;
  const claves = new Set(Object.keys(datos)); Object.keys(dia).forEach(k => claves.add(k));
  if(mioKey) claves.add(mioKey);
  const filas = Array.from(claves).filter(k => !mioKey || k === mioKey).map(k => {
    const d = datos[k] || {n: 0, efectivo: 0, propinas: 0}, m0 = dia[k] || {};
    const cerrado = entMonederoCerrado(m0, d), otraVuelta = !!m0.cerrado && !cerrado;
    const m = otraVuelta ? {fondo: m0.fondoSig} : Object.assign({}, m0, {cerrado});
    const yaLiquidado = otraVuelta ? `<div class="txt-xs" style="color:var(--muted)">${escapeHtml(gl({es:'Ya liquidado hoy a las ', ca:'Ja liquidat avui a les ', en:'Already settled today at '}))}${escapeHtml(entHoraCorta(new Date(m0.ts)))}: ${fmtMoney(m0.contado)}. ${escapeHtml(gl({es:'Esto es lo de después.', ca:'Això és el de després.', en:'This is what came after.'}))}</div>` : '';
    return `<div class="card ent-mon" data-k="${escapeHtml(k)}">
      <h3 style="justify-content:space-between;font-size:14px"><span><i class="ti ti-user"></i> ${escapeHtml(entRiderNombre(k))}</span>${m.cerrado ? `<span class="badge badge-green">${escapeHtml(gl({es:'Liquidado', ca:'Liquidat', en:'Settled'}))}</span>` : `<span class="badge badge-amber">${escapeHtml(gl({es:'Abierto', ca:'Obert', en:'Open'}))}</span>`}</h3>
      <div class="txt-xs">${escapeHtml(gl({es:'Entregas hoy: ', ca:'Lliuraments avui: ', en:'Deliveries today: '}))}<b>${d.n}</b> · ${escapeHtml(((DB.business.pedidos || {}).propinaBote) ? gl({es:'Propinas (al bote común): ', ca:'Propines (al pot comú): ', en:'Tips (shared pot): '}) : gl({es:'Propinas (suyas): ', ca:'Propines (seves): ', en:'Tips (theirs): '}))}<b>${fmtMoney(d.propinas)}</b></div>
      ${yaLiquidado}<div class="ent-mon-campos">
        <label>${escapeHtml(gl({es:'Cambio que lleva (fondo)', ca:'Canvi que porta (fons)', en:'Change carried (float)'}))}<input type="number" min="0" step="0.5" id="ent-mon-fondo-${escapeHtml(k)}" value="${m.fondo != null ? m.fondo : ''}" ${m.cerrado ? 'disabled' : ''} onchange="entMonederoFondo('${escapeHtml(k)}', this.value)"></label>
        <label>${escapeHtml(gl({es:'Efectivo que entrega', ca:'Efectiu que lliura', en:'Cash handed in'}))}<input type="number" min="0" step="0.01" id="ent-mon-contado-${escapeHtml(k)}" value="${m.contado != null ? m.contado : ''}" ${m.cerrado ? 'disabled' : ''}></label>
      </div>
      ${m.cerrado ? `<div class="txt-xs">${escapeHtml(gl({es:'Esperado ', ca:'Esperat ', en:'Expected '}))}<b>${fmtMoney(m.esperado)}</b> · ${escapeHtml(gl({es:'contado ', ca:'comptat ', en:'counted '}))}<b>${fmtMoney(m.contado)}</b> · ${escapeHtml(gl({es:'diferencia ', ca:'diferència ', en:'difference '}))}<b style="color:${Math.abs(m.diferencia) < 0.01 ? 'var(--olive)' : 'var(--red)'}">${fmtMoney(m.diferencia)}</b></div>`
        : `<button type="button" class="btn btn-primary btn-sm" onclick="entMonederoLiquidar('${escapeHtml(k)}')">${escapeHtml(gl({es:'Liquidar', ca:'Liquidar', en:'Settle'}))}</button>`}
    </div>`;
  }).join('') || `<div class="empty es-vacio">${escapeHtml(gl({es:'Hoy no hay repartos con efectivo.', ca:'Avui no hi ha repartiments amb efectiu.', en:'No cash deliveries today.'}))}</div>`;
  openModal(`<div class="modal-header"><h3><i class="ti ti-wallet"></i> ${escapeHtml(gl({es:'Monedero del repartidor', ca:'Cartera del repartidor', en:'Rider wallet'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <p class="pr-ayuda">${escapeHtml(gl({es:'Cuenta el efectivo que te entrega SIN mirar el esperado: el esperado solo se enseña al liquidar.', ca:'Compta l\'efectiu que et lliura SENSE mirar l\'esperat: l\'esperat només es mostra en liquidar.', en:'Count the cash handed in WITHOUT looking at the expected amount: it is only shown once settled.'}))}</p>${filas}`);
}
function entMonederoFondo(k, v){ const dia = entMonederoDatos(entJornada()); const m = dia[k] || (dia[k] = {}); m[m.cerrado ? 'fondoSig' : 'fondo'] = parseFloat(v) || 0; saveDB(); }
function entMonederoLiquidar(k){
  const jornada = entJornada(), dia = entMonederoDatos(jornada); const m = dia[k] || (dia[k] = {});
  const el = document.getElementById('ent-mon-contado-' + k); const contado = parseFloat(el && el.value);
  if(isNaN(contado) || contado < 0){ showToast(gl({es:'Escribe el efectivo que entrega', ca:'Escriu l\'efectiu que lliura', en:'Enter the cash handed in'})); return; }
  const d = entRepartosEntregadosDe(jornada)[k] || {efectivo: 0};
  if(entMonederoCerrado(m, d)) return;   // ya estaba liquidado y no ha cobrado nada más
  const pendiente = entMonederoPendiente(m, d);
  if(m.cerrado){ (m.previas || (m.previas = [])).push({fondo: m.fondo || 0, contado: m.contado, esperado: m.esperado, diferencia: m.diferencia, ts: m.ts}); m.fondo = m.fondoSig || 0; delete m.fondoSig; }
  m.contado = contado; m.liquidado = d.efectivo; m.esperado = Math.round(((parseFloat(m.fondo) || 0) + pendiente) * 100) / 100; m.diferencia = Math.round((contado - m.esperado) * 100) / 100; m.cerrado = true; m.ts = new Date().toISOString();
  // Solo se guardan los últimos 60 días: sin esto el bloque del negocio crecería para siempre.
  const lim = dateStr(new Date(Date.now() - 60 * 86400000));
  Object.keys(DB.business.repartoMonederos).forEach(f => { if(f < lim) delete DB.business.repartoMonederos[f]; });
  saveDB(); entAbrirMonedero();
}
// Aviso (no bloqueo) en el cierre de caja: hay efectivo de reparto sin liquidar.
function entAvisoMonederosHtml(){
  const ab = entMonederosAbiertos(); if(!ab.length) return '';
  return `<div class="manual-warning"><i class="ti ti-wallet"></i> ${escapeHtml(gl({es:'Hay efectivo de reparto sin liquidar: ' + ab.map(r => entRiderNombre(r.k)).join(', ') + '. Puedes cerrar la caja igualmente.', ca:'Hi ha efectiu de repartiment sense liquidar: ' + ab.map(r => entRiderNombre(r.k)).join(', ') + '. Pots tancar la caixa igualment.', en:'There is delivery cash not settled: ' + ab.map(r => entRiderNombre(r.k)).join(', ') + '. You can close the till anyway.'}))}</div>`;
}

/* ───────── 7. PEDIDO POR TELÉFONO EN EL TPV (#14) ─────────
   Hasta hoy un pedido para llevar o a domicilio solo podía nacer en la web. Ahora se toma al teléfono con cliente, hora y zona, y
   entra en el MISMO flujo que uno de la web (franja, cocina, reparto, seguimiento). */
function entNuevoPedidoTelefono(){
  const p = (DB.business && DB.business.pedidos) || {};
  // De 5 en 5 hacia arriba sobre la HORA entera: redondeando solo los minutos, a las 20:27 proponía «20:00» (una hora atrás), y a las 23:45 las 00:15 de HOY (25/12).
  const d = new Date(Math.ceil((Date.now() + 30 * 60000) / 300000) * 300000); const hh = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const tipos = DB.business.tiposServicio || {};
  openModal(`<div class="modal-header"><h3><i class="ti ti-phone-plus"></i> ${escapeHtml(gl({es:'Pedido por teléfono', ca:'Comanda per telèfon', en:'Phone order'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <div class="modal-body">
      <div class="field"><label>${escapeHtml(gl({es:'Tipo', ca:'Tipus', en:'Type'}))}</label>
        <select id="tel-tipo" onchange="entTelTipo()"><option value="takeaway">${escapeHtml(gl({es:'Para recoger', ca:'Per recollir', en:'Pickup'}))}</option><option value="delivery">${escapeHtml(gl({es:'A domicilio', ca:'A domicili', en:'Delivery'}))}</option></select></div>
      <div class="field"><label>${escapeHtml(gl({es:'Nombre', ca:'Nom', en:'Name'}))}</label><input id="tel-nombre" autocomplete="off"></div>
      <div class="field"><label>${escapeHtml(gl({es:'Teléfono', ca:'Telèfon', en:'Phone'}))}</label><input id="tel-tel" type="tel" inputmode="tel" autocomplete="off"></div>
      <div id="tel-dom" style="display:none">
        <div class="field"><label>${escapeHtml(gl({es:'Dirección', ca:'Adreça', en:'Address'}))}</label><input id="tel-dir" autocomplete="off"></div>
        <div class="field"><label>${escapeHtml(gl({es:'Código postal', ca:'Codi postal', en:'Postal code'}))}</label><input id="tel-cp" inputmode="numeric" maxlength="5" autocomplete="off" oninput="entTelCp()"><small id="tel-cp-av" class="txt-xs" style="color:var(--red)"></small></div>
      </div>
      <div class="field"><label>${escapeHtml(gl({es:'Día', ca:'Dia', en:'Day'}))}</label><input id="tel-fecha" type="date" value="${dateStr(d)}" min="${todayStr()}"></div>
      <div class="field"><label>${escapeHtml(gl({es:'Hora', ca:'Hora', en:'Time'}))}</label><input id="tel-hora" type="time" value="${hh}"></div>
      <div class="field"><label>${escapeHtml(gl({es:'Notas, alergias o instrucciones', ca:'Notes, al·lèrgies o instruccions', en:'Notes, allergies or instructions'}))}</label><textarea id="tel-notas" rows="2"></textarea></div>
      ${p.pedidoMinimo ? `<p class="txt-xs">${escapeHtml(gl({es:'Mínimo de pedido: ', ca:'Mínim de comanda: ', en:'Order minimum: '}))}${fmtMoney(p.pedidoMinimo)}</p>` : ''}
    </div>
    <div class="modal-footer"><button class="btn" onclick="closeModal()">${escapeHtml(t('common.cancel'))}</button><button class="btn btn-primary" onclick="entCrearPedidoTelefono()">${escapeHtml(gl({es:'Crear y añadir platos', ca:'Crear i afegir plats', en:'Create and add dishes'}))}</button></div>`);
  void tipos;
}
function entTelTipo(){ const d = document.getElementById('tel-dom'); if(d) d.style.display = document.getElementById('tel-tipo').value === 'delivery' ? '' : 'none'; entTelCp(); }
function entTelCp(){
  const av = document.getElementById('tel-cp-av'); if(!av) return;
  const cp = (document.getElementById('tel-cp').value || '').replace(/\s+/g, '');
  const lista = ((DB.business.pedidos || {}).cpList) || [];
  const dom = document.getElementById('tel-tipo').value === 'delivery' && cp.length === 5;
  const fuera = dom && lista.length && !lista.includes(cp);
  av.style.color = fuera ? 'var(--red)' : 'var(--muted)';
  const c = dom && !fuera ? condicionesDeEnvio(DB.business.pedidos || {}, cp) : null;
  av.textContent = fuera ? gl({es:'Fuera de tu zona de reparto', ca:'Fora de la teva zona de repartiment', en:'Outside your delivery area'})
    : c && (c.fee || c.minimo || c.gratis) ? [gl({es:'Envío', ca:'Enviament', en:'Delivery'}) + ' ' + fmtMoney(c.fee), c.minimo ? gl({es:'mínimo', ca:'mínim', en:'minimum'}) + ' ' + fmtMoney(c.minimo) : '', c.gratis ? gl({es:'gratis desde', ca:'gratis des de', en:'free from'}) + ' ' + fmtMoney(c.gratis) : ''].filter(Boolean).join(' · ') : '';
}
function entCrearPedidoTelefono(){
  const tipo = document.getElementById('tel-tipo').value === 'delivery' ? 'delivery' : 'takeaway';
  const nombre = document.getElementById('tel-nombre').value.trim();
  const tel = document.getElementById('tel-tel').value.trim();
  const dir = (document.getElementById('tel-dir') || {}).value || '', cp = ((document.getElementById('tel-cp') || {}).value || '').replace(/\s+/g, '');
  const hora = document.getElementById('tel-hora').value, notas = document.getElementById('tel-notas').value.trim();
  const fecha = (document.getElementById('tel-fecha') || {}).value || todayStr();
  if(fecha < todayStr()){ showToast(gl({es:'El día no puede ser anterior a hoy', ca:'El dia no pot ser anterior a avui', en:'The day cannot be before today'})); return; }
  if(!hora){ showToast(gl({es:'Falta la hora', ca:'Falta l\'hora', en:'Time missing'})); return; }
  if(new Date(fecha + 'T' + hora).getTime() < Date.now() - 5 * 60000){ showToast(gl({es:'Esa hora ya ha pasado', ca:'Aquesta hora ja ha passat', en:'That time has already passed'})); return; }
  if(!nombre){ showToast(gl({es:'Falta el nombre', ca:'Falta el nom', en:'Name missing'})); return; }
  if(tipo === 'delivery' && (!dir.trim() || !cp)){ showToast(gl({es:'Faltan la dirección y el código postal', ca:'Falten l\'adreça i el codi postal', en:'Address and postal code missing'})); return; }
  const matched = tel ? findClientByPhone(tel) : null;
  const lista = ((DB.business.pedidos || {}).cpList) || [];
  const fuera = tipo === 'delivery' && lista.length && !lista.includes(cp);
  const fin = () => {
    const id = genId();
    DB.tpvOrders.push({
      id, tableId: null, tipo, clienteNombre: nombre, clienteTelefono: tel, clienteEmail: '', clienteDireccion: tipo === 'delivery' ? dir.trim() : '', clienteCodigoPostal: tipo === 'delivery' ? cp : '',
      notas, date: fecha, time: hora, costeEnvio: tipo === 'delivery' ? costeEnvioPedidoPublico('delivery', 0, 0, cp) : 0, propina: 0,
      status: 'abierta', items: [], tandas: [], createdAt: new Date().toISOString(), aceptadoAt: new Date().toISOString(), origenOnline: false, origenTelefono: true,
      clientRef: entNuevoToken(), clientId: matched ? matched.id : null, metodoPagoLocal: null, pagaCon: null
    });
    // Con token propio entra en el tablero de listos y tiene su Nº como cualquier pedido de la web.
    try{ syncOrderStatusForPublic(DB.tpvOrders[DB.tpvOrders.length - 1]); }catch(e){}
    saveDB(); closeModal(); renderTPV(); openTableOrder(null, id);
  };
  if(fuera){ confirmModal(gl({es:'Ese código postal está fuera de tu zona de reparto. ¿Crear el pedido igualmente?', ca:'Aquest codi postal és fora de la teva zona de repartiment. Crear la comanda igualment?', en:'That postal code is outside your delivery area. Create the order anyway?'}), {confirmLabel: gl({es:'Crear igualmente', ca:'Crear igualment', en:'Create anyway'})}).then(ok => { if(ok) fin(); }); return; }
  fin();
}

/* El envío de un pedido por TELÉFONO se calculaba al crearlo, con la comanda vacía y sin mirar el código postal (25/12): ni la tarifa de su zona ni «envío gratis
   desde X €» se aplicaban nunca. Se recalcula con lo que lleva la comanda, con la MISMA regla que la web, hasta que hay dinero de por medio. */
function entEnvioTelefono(order){
  if(!order || !order.origenTelefono || order.tipo !== 'delivery' || order.status !== 'abierta' || order.pagado || (order.splitPayments || []).some(p => p.paid)) return;
  const antes = Number(order.costeEnvio) || 0, platos = Math.round((orderTotal(order) - antes) * 100) / 100;
  const envio = costeEnvioPedidoPublico('delivery', platos, antes, order.clienteCodigoPostal);
  if(Math.abs(envio - antes) > 0.004){ order.costeEnvio = envio; saveDB(); }
}

/* ───────── 8. ANALÍTICA DE TIEMPOS (#18) ─────────
   Sale de las marcas que ya se guardan en cada venta de para llevar/domicilio (`sale.tiempos`). Sin ellas nadie sabe si la promesa
   se cumple: es lo que enseña dónde se pierde el tiempo (cocina, bolsa o calle) y qué código postal se queda corto. */
function entAnaliticaDatos(dias){
  const desde = Date.now() - dias * 86400000;
  const v = (DB.sales || []).filter(s => s && s.tiempos && new Date(s.createdAt || s.date || 0).getTime() >= desde);
  const ms = (a, b) => { const x = new Date(a).getTime(), y = new Date(b).getTime(); return (isNaN(x) || isNaN(y) || !a || !b) ? null : (y - x) / 60000; };
  const prom = arr => arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : null;
  let tarde = 0, conPromesa = 0; const listoARec = [], salidaAEnt = [], porCp = {};
  v.forEach(s => {
    const tm = s.tiempos;
    const fin = tm.entregado || tm.recogido || '';
    if(tm.hasta && fin){ conPromesa++; if(new Date(fin).getTime() > new Date(tm.hasta).getTime()) tarde++; }
    const a = ms(tm.listo, tm.recogido || tm.salio); if(a != null && a >= 0 && a < 600) listoARec.push(a);
    const b = ms(tm.salio, tm.entregado); if(b != null && b >= 0 && b < 600){ salidaAEnt.push(b); if(tm.cp){ (porCp[tm.cp] = porCp[tm.cp] || []).push(b); } }
  });
  return {total: v.length, conPromesa, tarde, pctTarde: conPromesa ? Math.round(tarde * 100 / conPromesa) : null, listoARec: prom(listoARec), salidaAEnt: prom(salidaAEnt),
    porCp: Object.keys(porCp).map(cp => ({cp, n: porCp[cp].length, min: prom(porCp[cp])})).sort((a, b) => b.n - a.n).slice(0, 8)};
}
let entAnDias = 30;
function entAbrirAnalitica(){
  openModal(`<div class="modal-header"><h3><i class="ti ti-chart-line"></i> ${escapeHtml(gl({es:'Tiempos de para llevar y domicilio', ca:'Temps de per emportar i domicili', en:'Pickup and delivery timings'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div><div id="ent-an-body"></div>`);
  entPintarAnalitica();
}
function entAnDiasSet(n){ entAnDias = n; entPintarAnalitica(); }
function entPintarAnalitica(){
  const box = document.getElementById('ent-an-body'); if(!box) return;
  const d = entAnaliticaDatos(entAnDias);
  const perdidos = (DB.auditLog || []).filter(a => a && /rechaz|rejected|cancel/i.test(String(a.action || a.text || a.msg || '')) && new Date(a.ts || a.date || 0).getTime() >= Date.now() - entAnDias * 86400000).length;
  void perdidos;
  const kpi = (v, l) => `<div class="kpi"><div class="val te-valor">${v}</div><div class="lbl">${escapeHtml(l)}</div></div>`;
  box.innerHTML = `
    <div class="cl-chips" role="group">${[7, 30, 90].map(n => `<button type="button" class="btn btn-sm btn-fino${entAnDias === n ? ' is-on' : ''}" onclick="entAnDiasSet(${n})">${n} ${escapeHtml(gl({es:'días', ca:'dies', en:'days'}))}</button>`).join('')}</div>
    ${d.total ? `<div class="grid grid-3" style="margin:10px 0">
      ${kpi(d.pctTarde == null ? '—' : d.pctTarde + ' %', gl({es:'Pedidos fuera de la ventana prometida', ca:'Comandes fora de la finestra promesa', en:'Orders outside the promised window'}))}
      ${kpi(d.listoARec == null ? '—' : d.listoARec + ' min', gl({es:'Desde «listo» hasta recogida o salida', ca:'Des de «llest» fins a recollida o sortida', en:'From "ready" to pickup or departure'}))}
      ${kpi(d.salidaAEnt == null ? '—' : d.salidaAEnt + ' min', gl({es:'Desde la salida hasta la entrega', ca:'Des de la sortida fins al lliurament', en:'From departure to delivery'}))}</div>
    <h4>${escapeHtml(gl({es:'Por código postal', ca:'Per codi postal', en:'By postal code'}))}</h4>
    ${d.porCp.length ? `<table class="table"><thead><tr><th>CP</th><th>${escapeHtml(gl({es:'Entregas', ca:'Lliuraments', en:'Deliveries'}))}</th><th>${escapeHtml(gl({es:'Tiempo medio', ca:'Temps mitjà', en:'Average time'}))}</th></tr></thead><tbody>${d.porCp.map(r => `<tr><td>${escapeHtml(r.cp)}</td><td>${r.n}</td><td>${r.min} min</td></tr>`).join('')}</tbody></table>` : `<p class="txt-xs">${escapeHtml(gl({es:'Aún no hay entregas con salida marcada.', ca:'Encara no hi ha lliuraments amb sortida marcada.', en:'No deliveries with a departure mark yet.'}))}</p>`}
    <p class="txt-xs" style="color:var(--muted)">${escapeHtml(gl({es:d.total + ' pedidos medidos. Los tiempos salen de las marcas que se hacen al aceptar, dejar listo, salir y entregar; un pedido sin esas marcas no cuenta. Con 5 entregas o más a un código postal, la hora estimada del cliente usa su tiempo real.', ca:d.total + ' comandes mesurades. Els temps surten de les marques que es fan en acceptar, deixar llest, sortir i lliurar; una comanda sense aquestes marques no compta. Amb 5 lliuraments o més a un codi postal, l\'hora estimada del client fa servir el seu temps real.', en:d.total + ' orders measured. Times come from the marks made on accept, ready, leave and deliver; an order without them does not count. With 5+ deliveries to a postal code, the customer\'s estimate uses its real time.'}))}</p>`
      : `<div class="empty es-vacio"><i class="ti ti-chart-line"></i>${escapeHtml(gl({es:'Todavía no hay pedidos medidos. Aparecerán según se vayan cobrando.', ca:'Encara no hi ha comandes mesurades. Apareixeran a mesura que es cobrin.', en:'No measured orders yet. They will appear as they are charged.'}))}</div>`}`;
}

/* ───────── 9. AVISO POR WHATSAPP AL CLIENTE, YA ESCRITO (#6) ───────── */
function entMensajeCliente(order, que){
  const nom = order.clienteNombre || '';
  const neg = (DB.business && DB.business.name) || '';
  if(que === 'encamino') return gl({es:'Hola ' + nom + ', tu pedido de ' + neg + ' ya va en camino.', ca:'Hola ' + nom + ', la teva comanda de ' + neg + ' ja va de camí.', en:'Hi ' + nom + ', your order from ' + neg + ' is on its way.'});
  return gl({es:'Hola ' + nom + ', tu pedido de ' + neg + ' ya está listo para recoger.', ca:'Hola ' + nom + ', la teva comanda de ' + neg + ' ja és a punt per recollir.', en:'Hi ' + nom + ', your order from ' + neg + ' is ready for pickup.'});
}

/* ───────── 10. AVISOS DEL CLIENTE SOBRE SU PEDIDO (#23, #24, #22) ─────────
   «Ya estoy aquí», cancelar y «¿algo ha ido mal?» llegan por el buzón público como `pedido_aviso`. ⚠️ Necesita las reglas nuevas
   (tipo `pedido_aviso`): con las viejas la web lo dice y manda llamar. Se busca el pedido por el token, nunca por id. */
function entAvisoDelCliente(req){
  const o = (DB.tpvOrders || []).find(x => x.clientRef && x.clientRef === req.token);
  if(!o) return false;
  const ahora = new Date().toISOString();
  if(req.accion === 'llegada' || req.accion === 'cinco'){
    o.llegadaAviso = {accion: req.accion, ts: ahora};
    logAudit('edit', gl({es:'El cliente avisa de su llegada: ' + (o.clienteNombre || '?'), ca:'El client avisa de la seva arribada: ' + (o.clienteNombre || '?'), en:'Customer announces arrival: ' + (o.clienteNombre || '?')}));
    return true;
  }
  if(req.accion === 'cancelar'){
    const empezado = (o.items || []).some(l => l.estado === 'preparando' || l.estado === 'entregado') || !!o.listoAt || o.entregaEstado === 'encamino' || o.entregaEstado === 'entregado';
    if(o.status === 'pagada') return false;
    if(!o.pagado && !empezado && (o.status === 'pendiente-online' || o.status === 'abierta')){
      restockForVoidedItems(o.items, {includeIngredients: false});
      printAnulacionPedidoIfEnabled(o);
      syncOrderStatusForPublic(o, 'rechazado');
      anularVentaPagoOnline(o);
      moveToTrash('order', o);
      logAudit('delete', gl({es:'Pedido cancelado por el cliente: ' + (o.clienteNombre || '?'), ca:'Comanda cancel·lada pel client: ' + (o.clienteNombre || '?'), en:'Order cancelled by customer: ' + (o.clienteNombre || '?')}), 'critical');
      DB.tpvOrders = DB.tpvOrders.filter(x => x.id !== o.id);
      return true;
    }
    // Ya pagado o ya en marcha: no se cancela solo (hay dinero o comida de por medio). Se marca y el negocio decide.
    o.cancelacionPedida = ahora;
    syncOrderStatusForPublic(o);
    return true;
  }
  if(req.accion === 'incidencia'){
    const motivo = ['faltaba', 'mal', 'frio', 'otro'].includes(req.motivo) ? req.motivo : 'otro';
    if(!Array.isArray(o.incidencias)) o.incidencias = [];
    o.incidencias.push({id: genId(), tipo: 'cliente', estado: 'abierta', creadaAt: ahora, motivo, mensajes: [{de: 'cliente', texto: String(req.detalle || '').slice(0, 300) || motivo, ts: ahora}], sinLeer: {sala: true, cocina: true}});
    return true;
  }
  return false;
}

/* ───────── 11. LATIDO DE LA APP (14/11, auditoría de veracidad) ─────────
   La web da un pedido por «confirmado» al instante, pero si la tablet está cerrada nadie lo ve. Cada 2 min (y al volver a la pestaña) la
   app escribe un sello en `info/appVistaTs`: una sola escritura mínima, en la nube del propio negocio. Si el sello es viejo, la web lo dice. */
function entLatido(){
  try{
    if(typeof DB === 'undefined' || !DB || !DB.business || typeof firebase === 'undefined' || document.visibilityState === 'hidden') return;
    /* N3: con el oyente de solicitudes sin enganchar (el SDK cargó tarde, o Firebase lo canceló) esta app NO está atendiendo la web: decir «estoy abierta» haría que la web diera por confirmado un pedido que nadie va a ver. */
    if(typeof publicRequestsListenerAttached !== 'undefined' && !publicRequestsListenerAttached) return;
    const id = typeof getPublicId === 'function' ? getPublicId() : null; if(!id) return;
    const ahora = Date.now(); espejoAppVistaTs = ahora;   // lo reescribe también syncPublicMirror (info.set borraría el sello)
    getPublicMirrorApp().then(app => { if(app) app.database().ref('gastrogoan/public/' + id + '/info/appVistaTs').set(ahora).catch(() => {}); }).catch(() => {});
  }catch(e){}
}
setInterval(entLatido, 120000);
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') setTimeout(entLatido, 1500); });
setTimeout(entLatido, 8000);

/* ───────── 12. ZONAS CON TARIFA PROPIA Y CÓDIGOS PROMOCIONALES (14/11, plan delivery #20, #21) ───────── */
function entZonasDeTexto(txt){
  const out = [];
  String(txt || '').split('\n').forEach(l => {
    const c = l.split('|').map(x => x.trim()); if(c.length < 2 || !c[1]) return;
    const cps = c[1].split(/[,\s]+/).map(x => x.replace(/\D/g, '')).filter(x => x.length === 5);
    if(!cps.length) return;
    const num = v => { const n = parseFloat(String(v || '').replace(',', '.')); return isNaN(n) ? '' : Math.max(0, n); };
    out.push({nombre: c[0].slice(0, 40), cps, fee: num(c[2]), minimo: num(c[3]), gratis: num(c[4])});
  });
  return out.slice(0, 30);
}
function entCodigosDeTexto(txt, previos){
  const usados = {}; (previos || []).forEach(c => { usados[c.codigo] = c.usados || 0; });
  const out = [];
  String(txt || '').split('\n').forEach(l => {
    const c = l.split('|').map(x => x.trim()); const codigo = (c[0] || '').toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20);
    if(!codigo || !c[1]) return;
    const m = c[1].replace(',', '.').match(/^(\d+(?:\.\d+)?)\s*(%|€|eur)?$/i); if(!m) return;
    const v = parseFloat(m[1]); const esPct = m[2] === '%' || !m[2];
    const it = {codigo, minimo: parseFloat(String(c[2] || '').replace(',', '.')) || 0, hasta: /^\d{4}-\d{2}-\d{2}$/.test(c[3] || '') ? c[3] : '', usosMax: parseInt(c[4]) || 0, usados: usados[codigo] || 0};
    if(esPct) it.pct = Math.min(100, v); else it.eur = v;
    out.push(it);
  });
  // Los códigos de compensación por retraso (los crea la app, un solo uso) no se editan a mano: se conservan.
  return out.concat((previos || []).filter(c => c.compensacion && !(c.usosMax > 0 && c.usados >= c.usosMax))).slice(0, 60);
}
/* ───────── 12b. FILAS (3/12, pedido del dueño: «cada configuración en su casilla, no todo en un texto») ─────────
   CÓDIGOS POSTALES DONDE REPARTES: una fila por código postal con su tarifa, su pedido mínimo y su envío gratis (vacío = el valor general). Se guarda en el MISMO
   formato de siempre —`pedidos.cpList` (todos los códigos) y `pedidos.zonas` (uno por código con algún valor propio)— así la web y el resto de la app no cambian.
   CÓDIGOS PROMOCIONALES: una fila por código (código, % o €, valor, pedido mínimo, válido hasta, usos máximos). Los de compensación por retraso los crea la app y no se editan.
   Cada fila avisa EN EL MOMENTO de lo que está mal y lo correcto se guarda al salir de la casilla; lo incorrecto no se guarda hasta corregirlo (se ve en rojo). */
const PZ_NUM = v => { const n = parseImporte(String(v == null ? '' : v), {milesSiUnPunto: false}); return (isNaN(n) || n < 0) ? null : n; };
function pzFilasDeZonas(p){
  const filas = [], vistos = new Set();
  const poner = (cp, z) => { if(vistos.has(cp)) return; vistos.add(cp); filas.push({cp, fee: z && z.fee !== '' && z.fee != null ? z.fee : '', minimo: z && z.minimo !== '' && z.minimo != null ? z.minimo : '', gratis: z && z.gratis !== '' && z.gratis != null ? z.gratis : ''}); };
  (p.zonas || []).forEach(z => (z.cps || []).forEach(cp => poner(String(cp), z)));
  (p.cpList || []).forEach(cp => poner(String(cp), null));
  return filas.sort((a, b) => a.cp.localeCompare(b.cp));
}
function pzFilaZonaHtml(f){
  f = f || {cp: '', fee: '', minimo: '', gratis: ''};
  const ph = escapeHtml(gl({es:'general', ca:'general', en:'general'}));
  const campo = (cls, etiqueta, valor, extra) => `<div class="field"><label>${escapeHtml(etiqueta)}</label><input class="${cls}" ${extra || 'inputmode="decimal"'} value="${escapeHtml(valor)}" placeholder="${ph}" onchange="pzGuardar('zonas')"></div>`;
  return `<div class="pz-fila" data-pz="zona" data-clave="${escapeHtml(f.cp)}">
    <div class="field"><label>${escapeHtml(gl({es:'Código postal', ca:'Codi postal', en:'Postcode'}))}</label><input class="pz-cp" inputmode="numeric" maxlength="5" autocomplete="off" value="${escapeHtml(f.cp)}" placeholder="08001" onchange="pzGuardar('zonas')"></div>
    ${campo('pz-fee', gl({es:'Tarifa de envío (€)', ca:'Tarifa d\'enviament (€)', en:'Delivery fee (€)'}), f.fee)}
    ${campo('pz-min', gl({es:'Pedido mínimo (€)', ca:'Comanda mínima (€)', en:'Minimum order (€)'}), f.minimo)}
    ${campo('pz-gra', gl({es:'Envío gratis desde (€)', ca:'Enviament gratuït des de (€)', en:'Free delivery from (€)'}), f.gratis)}
    <button type="button" class="btn btn-fino pz-quitar" onclick="pzQuitar(this,'zonas')" aria-label="${escapeHtml(gl({es:'Quitar este código postal', ca:'Treure aquest codi postal', en:'Remove this postcode'}))}" data-tip="${escapeHtml(gl({es:'Quitar', ca:'Treure', en:'Remove'}))}"><i class="ti ti-trash"></i></button>
    <p class="pz-aviso txt-xs" aria-live="polite"></p>
  </div>`;
}
function pzZonasHtml(p){
  const filas = pzFilasDeZonas(p || {});
  return `<div id="pz-zonas-filas">${filas.map(pzFilaZonaHtml).join('')}</div>
    <div class="pz-acciones">
      <button type="button" class="btn btn-sm" onclick="pzAnadir('zonas')"><i class="ti ti-plus"></i> ${escapeHtml(gl({es:'Añadir código postal', ca:'Afegir codi postal', en:'Add postcode'}))}</button>
      <button type="button" class="btn btn-sm" onclick="pzPegarVarios()"><i class="ti ti-clipboard-text"></i> ${escapeHtml(gl({es:'Pegar varios', ca:'Enganxar-ne diversos', en:'Paste several'}))}</button>
      <span id="pz-zonas-estado" class="txt-xs pz-estado" role="status" aria-live="polite"></span>
    </div>`;
}
function pzFilaCodigoHtml(c){
  c = c || {codigo: '', tipo: 'pct', valor: '', minimo: '', hasta: '', usosMax: '', usados: 0};
  const lbl = t0 => escapeHtml(t0);
  return `<div class="pz-fila pz-fila-cod" data-pz="codigo" data-clave="${escapeHtml(c.codigo)}" data-usados="${escapeHtml(c.usados || 0)}">
    <div class="field"><label>${lbl(gl({es:'Código', ca:'Codi', en:'Code'}))}</label><input class="pc-cod" maxlength="20" autocapitalize="characters" autocomplete="off" value="${escapeHtml(c.codigo)}" placeholder="BIENVENIDA" onchange="pzGuardar('codigos')"></div>
    <div class="field"><label>${lbl(gl({es:'Descuento', ca:'Descompte', en:'Discount'}))}</label><div class="pz-doble"><select class="pc-tipo" onchange="pzGuardar('codigos')" aria-label="${lbl(gl({es:'Tipo de descuento', ca:'Tipus de descompte', en:'Discount type'}))}"><option value="pct" ${c.tipo !== 'eur' ? 'selected' : ''}>%</option><option value="eur" ${c.tipo === 'eur' ? 'selected' : ''}>€</option></select><input class="pc-val" inputmode="decimal" value="${escapeHtml(c.valor)}" placeholder="10" onchange="pzGuardar('codigos')" aria-label="${lbl(gl({es:'Valor del descuento', ca:'Valor del descompte', en:'Discount value'}))}"></div></div>
    <div class="field"><label>${lbl(gl({es:'Pedido mínimo (€)', ca:'Comanda mínima (€)', en:'Minimum order (€)'}))}</label><input class="pc-min" inputmode="decimal" value="${escapeHtml(c.minimo)}" placeholder="0" onchange="pzGuardar('codigos')"></div>
    <div class="field"><label>${lbl(gl({es:'Válido hasta', ca:'Vàlid fins', en:'Valid until'}))}</label><input class="pc-hasta" type="date" value="${escapeHtml(c.hasta)}" onchange="pzGuardar('codigos')"></div>
    <div class="field"><label>${lbl(gl({es:'Usos máximos', ca:'Usos màxims', en:'Max uses'}))}</label><input class="pc-usos" inputmode="numeric" value="${escapeHtml(c.usosMax)}" placeholder="${lbl(gl({es:'sin límite', ca:'sense límit', en:'unlimited'}))}" onchange="pzGuardar('codigos')"></div>
    <button type="button" class="btn btn-fino pz-quitar" onclick="pzQuitar(this,'codigos')" aria-label="${lbl(gl({es:'Quitar este código', ca:'Treure aquest codi', en:'Remove this code'}))}" data-tip="${lbl(gl({es:'Quitar', ca:'Treure', en:'Remove'}))}"><i class="ti ti-trash"></i></button>
    ${(() => { const base = c.usados ? gl({es:'Usado ' + c.usados + (c.usosMax ? ' de ' + c.usosMax : '') + ' veces', ca:'Usat ' + c.usados + (c.usosMax ? ' de ' + c.usosMax : '') + ' vegades', en:'Used ' + c.usados + (c.usosMax ? ' of ' + c.usosMax : '') + ' times'}) : ''; return `<p class="pz-aviso txt-xs" aria-live="polite" data-base="${escapeHtml(base)}">${escapeHtml(base)}</p>`; })()}
  </div>`;
}
function pzCodigosHtml(p){
  const filas = (p && p.codigos || []).filter(c => c && !c.compensacion).map(c => ({codigo: c.codigo, tipo: c.eur ? 'eur' : 'pct', valor: c.eur ? c.eur : (c.pct || ''), minimo: c.minimo || '', hasta: c.hasta || '', usosMax: c.usosMax || '', usados: c.usados || 0}));
  const comp = (p && p.codigos || []).filter(c => c && c.compensacion).length;
  return `<div id="pz-codigos-filas">${filas.map(pzFilaCodigoHtml).join('')}</div>
    <div class="pz-acciones">
      <button type="button" class="btn btn-sm" onclick="pzAnadir('codigos')"><i class="ti ti-plus"></i> ${escapeHtml(gl({es:'Añadir código promocional', ca:'Afegir codi promocional', en:'Add promo code'}))}</button>
      <span id="pz-codigos-estado" class="txt-xs pz-estado" role="status" aria-live="polite"></span>
    </div>
    ${comp ? `<p class="txt-xs" style="color:var(--muted)">${escapeHtml(gl({es:comp + ' código(s) de compensación por retraso activos (los crea la app, de un solo uso).', ca:comp + ' codi(s) de compensació per retard actius (els crea l\'app, d\'un sol ús).', en:comp + ' late-delivery compensation code(s) active (created by the app, single use).'}))}</p>` : ''}`;
}
// Lee las filas de la pantalla. Cada fila: {el, ...datos, error:'texto'|''}
function pzLeerZonas(){
  const filas = [...document.querySelectorAll('#pz-zonas-filas .pz-fila')], vistos = new Set();
  return filas.map(el => {
    const cp = el.querySelector('.pz-cp').value.replace(/\s+/g, ''), v = c => el.querySelector(c).value.trim();
    const fee = v('.pz-fee'), minimo = v('.pz-min'), gratis = v('.pz-gra');
    const vacia = !cp && !fee && !minimo && !gratis;
    let error = '';
    if(!vacia){
      const prov = parseInt(cp.slice(0, 2), 10);
      if(!/^\d{5}$/.test(cp) || prov < 1 || prov > 52) error = gl({es:'Un código postal tiene 5 cifras y empieza por 01-52.', ca:'Un codi postal té 5 xifres i comença per 01-52.', en:'A postcode has 5 digits and starts with 01-52.'});
      else if(vistos.has(cp)) error = gl({es:'Este código postal ya está en otra fila.', ca:'Aquest codi postal ja és en una altra fila.', en:'This postcode is already in another row.'});
      else if([fee, minimo, gratis].some(x => x !== '' && PZ_NUM(x) === null)) error = gl({es:'Tarifa, mínimo y envío gratis deben ser números (o estar vacíos).', ca:'Tarifa, mínim i enviament gratuït han de ser números (o estar buits).', en:'Fee, minimum and free delivery must be numbers (or empty).'});
      vistos.add(cp);
    }
    return {el, cp, fee: fee === '' ? '' : PZ_NUM(fee), minimo: minimo === '' ? '' : PZ_NUM(minimo), gratis: gratis === '' ? '' : PZ_NUM(gratis), vacia, error};
  });
}
function pzLeerCodigos(){
  const filas = [...document.querySelectorAll('#pz-codigos-filas .pz-fila')], vistos = new Set();
  return filas.map(el => {
    const raw = el.querySelector('.pc-cod').value, codigo = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 20), v = c => el.querySelector(c).value.trim();
    const tipo = el.querySelector('.pc-tipo').value, valRaw = v('.pc-val'), valor = valRaw === '' ? null : PZ_NUM(valRaw), minimo = v('.pc-min'), hasta = v('.pc-hasta'), usos = v('.pc-usos');
    const vacia = !raw.trim() && valRaw === '' && minimo === '' && !hasta && usos === '';
    let error = '';
    if(!vacia){
      if(codigo.length < 3) error = gl({es:'El código necesita al menos 3 letras o números.', ca:'El codi necessita almenys 3 lletres o números.', en:'The code needs at least 3 letters or numbers.'});
      else if(raw.trim().toUpperCase() !== codigo) error = gl({es:'Solo letras, números, guion y guion bajo (sin espacios ni acentos): quedaría «' + codigo + '».', ca:'Només lletres, números, guió i guió baix (sense espais ni accents): quedaria «' + codigo + '».', en:'Only letters, numbers, hyphen and underscore (no spaces or accents): it would be “' + codigo + '”.'});
      else if(vistos.has(codigo)) error = gl({es:'Este código ya está en otra fila.', ca:'Aquest codi ja és en una altra fila.', en:'This code is already in another row.'});
      else if(valor === null || !(valor > 0)) error = gl({es:'Pon el valor del descuento (mayor que 0).', ca:'Posa el valor del descompte (més gran que 0).', en:'Enter the discount value (greater than 0).'});
      else if(tipo === 'pct' && valor > 100) error = gl({es:'Un porcentaje no puede pasar de 100.', ca:'Un percentatge no pot passar de 100.', en:'A percentage cannot exceed 100.'});
      else if(minimo !== '' && PZ_NUM(minimo) === null) error = gl({es:'El pedido mínimo debe ser un número.', ca:'La comanda mínima ha de ser un número.', en:'The minimum order must be a number.'});
      else if(usos !== '' && !(parseInt(usos) >= 0)) error = gl({es:'Los usos máximos deben ser un número entero.', ca:'Els usos màxims han de ser un nombre enter.', en:'Max uses must be a whole number.'});
      vistos.add(codigo);
    }
    return {el, codigo, tipo, valor, minimo: minimo === '' ? 0 : (PZ_NUM(minimo) || 0), hasta, usosMax: parseInt(usos) || 0, usados: parseInt(el.dataset.usados) || 0, vacia, error};
  });
}
function pzCpsDeLasFilas(){ return pzLeerZonas().filter(f => !f.vacia && !f.error).map(f => f.cp); }
function pzFilasConError(){ return pzLeerZonas().filter(f => f.error).length + pzLeerCodigos().filter(f => f.error).length; }
// Guarda lo correcto de la sección (no repinta nada: no se pierde el foco) y marca en rojo lo incorrecto.
function pzGuardar(que){
  const b = DB.business; if(!b) return;
  const p = b.pedidos || (b.pedidos = {});
  const pinta = (filas, estadoId) => {
    // Una fila con error, o recién añadida y vacía, solo existe en la pantalla: mientras esté así, un cambio de otro aparato no la repinta (se perdería).
    filas.forEach(f => { f.el.toggleAttribute('data-gg-a-medias', !!(f.error || f.vacia)); f.el.classList.toggle('is-error', !!f.error); const av = f.el.querySelector('.pz-aviso'); if(av && f.error){ av.textContent = f.error; av.classList.add('is-error'); } else if(av){ av.classList.remove('is-error'); av.textContent = av.dataset.base || ''; } });
    const malas = filas.filter(f => f.error).length, e = document.getElementById(estadoId);
    if(e) e.textContent = malas ? gl({es:malas + ' fila(s) con errores: no se guardan hasta corregirlas.', ca:malas + ' fila/es amb errors: no es desen fins corregir-les.', en:malas + ' row(s) with errors: not saved until fixed.'}) : gl({es:'Guardado ✓', ca:'Desat ✓', en:'Saved ✓'});
    return malas;
  };
  if(que === 'zonas'){
    const filas = pzLeerZonas(); pinta(filas, 'pz-zonas-estado');
    const buenas = filas.filter(f => !f.vacia && !f.error);
    pzConservarConError(filas, buenas, pzFilasDeZonas(p), x => x.cp);
    p.cpList = buenas.map(f => f.cp).sort();
    p.zonas = buenas.filter(f => f.fee !== '' || f.minimo !== '' || f.gratis !== '').map(f => ({nombre: f.cp, cps: [f.cp], fee: f.fee, minimo: f.minimo, gratis: f.gratis})).slice(0, 200);
  }else{
    const filas = pzLeerCodigos(); pinta(filas, 'pz-codigos-estado');
    const comp = (p.codigos || []).filter(c => c && c.compensacion && !(c.usosMax > 0 && c.usados >= c.usosMax));
    /* Los usos los cuenta la app según entran pedidos: lo escrito en la fila es de cuando se abrió la pantalla. Guardar una casilla con la pantalla abierta desde hacía
       rato devolvía el contador atrás y un código de 50 usos servía para más (25/12). Manda siempre el mayor. */
    const usosVivos = clave => { const c = (p.codigos || []).find(x => x && x.codigo === clave); return (c && c.usados) || 0; };
    const buenos = filas.filter(f => !f.vacia && !f.error).map(f => { const it = {codigo: f.codigo, minimo: f.minimo, hasta: f.hasta, usosMax: f.usosMax, usados: Math.max(f.usados, usosVivos(f.codigo), usosVivos(f.el.dataset.clave))}; if(f.tipo === 'eur') it.eur = f.valor; else it.pct = Math.min(100, f.valor); return it; });
    pzConservarConError(filas, buenos, (p.codigos || []).filter(c => c && !c.compensacion), x => x.codigo);
    const items = buenos;
    p.codigos = items.concat(comp).slice(0, 80);
  }
  saveDB();
}
/* Una fila que YA estaba guardada y ahora tiene un error a medio corregir sigue valiendo como estaba. Antes se quitaba del todo hasta corregirla: por escribir «12 euros»
   en el mínimo, ese código postal se quedaba sin reparto en la web (o el código promocional dejaba de existir) sin que nadie lo hubiera pedido (25/12). */
function pzConservarConError(filas, buenas, previas, clave){
  const ya = new Set(buenas.map(clave));
  filas.filter(f => f.error && f.el.dataset.clave && !ya.has(f.el.dataset.clave)).forEach(f => {
    const antes = previas.find(x => clave(x) === f.el.dataset.clave);
    if(antes){ buenas.push(antes); ya.add(f.el.dataset.clave); }
  });
  filas.filter(f => !f.error && !f.vacia).forEach(f => { f.el.dataset.clave = f.cp || f.codigo; });
}
function pzAnadir(que){
  const caja = document.getElementById(que === 'zonas' ? 'pz-zonas-filas' : 'pz-codigos-filas'); if(!caja) return;
  caja.insertAdjacentHTML('beforeend', que === 'zonas' ? pzFilaZonaHtml() : pzFilaCodigoHtml());
  const nueva = caja.lastElementChild; if(nueva) nueva.setAttribute('data-gg-a-medias', ''); const i = nueva && nueva.querySelector('input'); if(i) i.focus();
}
function pzQuitar(btn, que){
  const fila = btn.closest('.pz-fila'); if(fila) fila.remove();
  pzGuardar(que);
}
function pzPegarVarios(){
  openModal(`<div class="modal-header"><h3><i class="ti ti-clipboard-text"></i> ${escapeHtml(gl({es:'Pegar códigos postales', ca:'Enganxar codis postals', en:'Paste postcodes'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <p class="txt-xs" style="color:var(--muted)">${escapeHtml(gl({es:'Pega los códigos separados por comas, espacios o líneas. Se añaden como filas nuevas (los que ya estén se respetan) y luego puedes ponerles tarifa a cada uno.', ca:'Enganxa els codis separats per comes, espais o línies. S\'afegeixen com a files noves (els que ja hi siguin es respecten) i després els pots posar tarifa.', en:'Paste the codes separated by commas, spaces or lines. They are added as new rows (existing ones are kept) and then you can give each a fee.'}))}</p>
    <textarea id="pz-pegar" rows="5" style="width:100%" placeholder="08001, 08002, 08003"></textarea>
    <div class="modal-footer"><button class="btn" onclick="closeModal()">${t('common.cancel')}</button><button class="btn btn-primary" onclick="pzPegarAceptar()">${escapeHtml(gl({es:'Añadir', ca:'Afegir', en:'Add'}))}</button></div>`);
  setTimeout(() => { const e = document.getElementById('pz-pegar'); if(e) e.focus(); }, 60);
}
function pzPegarAceptar(){
  const txt = (document.getElementById('pz-pegar') || {}).value || '';
  const r = parseCpList(txt), ya = new Set(pzLeerZonas().map(f => f.cp));
  const nuevos = r.validos.filter(c => !ya.has(c));
  if(r.invalidos.length){ showToast(gl({es:'No son códigos postales válidos: ' + r.invalidos.join(', '), ca:'No són codis postals vàlids: ' + r.invalidos.join(', '), en:'Not valid postcodes: ' + r.invalidos.join(', ')})); return; }
  const caja = document.getElementById('pz-zonas-filas');
  if(caja) nuevos.forEach(c => caja.insertAdjacentHTML('beforeend', pzFilaZonaHtml({cp: c, fee: '', minimo: '', gratis: ''})));
  closeModal(); pzGuardar('zonas');
  showToast(gl({es:nuevos.length + ' código(s) añadidos', ca:nuevos.length + ' codi(s) afegits', en:nuevos.length + ' code(s) added'}));
}
/* VISTA PREVIA (18/11, dueño: «solo escribes y ya, que todo tenga un porqué»): debajo de cada campo se ve CÓMO lo ha entendido la app, línea a línea,
   y cuáles NO entiende (se ignoran al guardar). Guarda solo al salir del campo (onchange) y lo dice. */
function entPreviewHtml(que, txt){
  const lineas = String(txt || '').split('\n').map(l => l.trim()).filter(Boolean);
  if(!lineas.length) return `<small class="mn-prev-vacio">${escapeHtml(que === 'zonas' ? gl({es:'Sin zonas: se usa la tarifa, el mínimo y el envío gratis generales.', ca:'Sense zones: es fa servir la tarifa, el mínim i l\'enviament gratuït generals.', en:'No zones: the general fee, minimum and free delivery apply.'}) : gl({es:'Sin códigos: tus clientes no tienen ningún descuento por código.', ca:'Sense codis: els teus clients no tenen cap descompte per codi.', en:'No codes: customers have no discount codes.'}))}</small>`;
  const eur = v => (v === '' || v == null) ? '' : fmtMoney(v);
  const items = lineas.map(l => {
    if(que === 'zonas'){
      const z = entZonasDeTexto(l)[0];
      if(!z) return `<li class="mn-prev-mal"><i class="ti ti-alert-triangle"></i> ${escapeHtml(l)} — ${escapeHtml(gl({es:'no entendida (hace falta nombre | códigos postales de 5 cifras | …)', ca:'no entesa (cal nom | codis postals de 5 xifres | …)', en:'not understood (needs name | 5-digit postal codes | …)'}))}</li>`;
      const partes = [`CP ${z.cps.join(', ')}`, z.fee !== '' ? `${gl({es:'tarifa', ca:'tarifa', en:'fee'})} ${eur(z.fee)}` : gl({es:'tarifa general', ca:'tarifa general', en:'general fee'}), z.minimo !== '' ? `${gl({es:'mínimo', ca:'mínim', en:'minimum'})} ${eur(z.minimo)}` : '', z.gratis ? `${gl({es:'gratis desde', ca:'gratuït des de', en:'free from'})} ${eur(z.gratis)}` : ''].filter(Boolean);
      return `<li class="mn-prev-ok"><i class="ti ti-check"></i> <b>${escapeHtml(z.nombre || gl({es:'Zona', ca:'Zona', en:'Zone'}))}</b> · ${escapeHtml(partes.join(' · '))}</li>`;
    }
    const c = entCodigosDeTexto(l, [])[0];
    if(!c) return `<li class="mn-prev-mal"><i class="ti ti-alert-triangle"></i> ${escapeHtml(l)} — ${escapeHtml(gl({es:'no entendida (hace falta CÓDIGO | 10% o 5€ | …)', ca:'no entesa (cal CODI | 10% o 5€ | …)', en:'not understood (needs CODE | 10% or 5€ | …)'}))}</li>`;
    const partes = [c.pct ? `−${c.pct} %` : `−${eur(c.eur)}`, c.minimo ? `${gl({es:'pedido mínimo', ca:'comanda mínima', en:'min. order'})} ${eur(c.minimo)}` : '', c.hasta ? `${gl({es:'hasta', ca:'fins', en:'until'})} ${fechaImpresaLegible ? fechaImpresaLegible(c.hasta) : c.hasta}` : '', c.usosMax ? `${c.usosMax} ${gl({es:'usos', ca:'usos', en:'uses'})}` : ''].filter(Boolean);
    return `<li class="mn-prev-ok"><i class="ti ti-check"></i> <b>${escapeHtml(c.codigo)}</b> · ${escapeHtml(partes.join(' · '))}</li>`;
  });
  return `<ul class="mn-prev-lista">${items.join('')}</ul><small class="mn-prev-pie">${escapeHtml(gl({es:'Se guarda al salir del campo. Las líneas con ⚠ no se guardan.', ca:'Es desa en sortir del camp. Les línies amb ⚠ no es desen.', en:'Saved when you leave the field. Lines with ⚠ are not saved.'}))}</small>`;
}
// Importe en € de un código sobre (platos + envío). REGLA ÚNICA: la web pública (`descuentoDeCodigo`, reservagastrogoan.html) lleva la MISMA fórmula escrita igual
// (un código en € es un importe fijo sobre platos + envío; en % es el % de ese mismo total). Antes la app convertía los € a % SOBRE LOS PLATOS y luego aplicaba
// ese % al total con envío: platos 20 € + envío 3 € + código 5 € → la web cobraba 18,00 € y la app 17,25 €.
function entImporteCodigo(c, subtotal, envio){
  const base = (Number(subtotal) || 0) + (Number(envio) || 0);
  const importe = Math.min(base, c.pct > 0 ? Math.round(base * c.pct) / 100 : (Number(c.eur) || 0));
  return Math.round(importe * 100) / 100;
}
// Pedidos de la web con este código que aún no se han aceptado: cuentan para el tope de usos (si no, dos pedidos pendientes gastarían el mismo código de un solo uso).
function entCodigoPendientes(codigo){
  const cod = String(codigo || '').toUpperCase();
  return (DB.tpvOrders || []).filter(o => o && o.codigoPromo && String(o.codigoPromo).toUpperCase() === cod && !o.codigoUsoContado).length;
}
// La app valida el código con SUS reglas al recibir el pedido (el navegador solo lo enseña). Devuelve {codigo, pct} o null.
// NO cuenta el uso: un pedido que no se paga o se rechaza no debe quemar usos (compensaciones de un solo uso). El uso se anota al ACEPTAR (`entContarUsoCodigo`).
function entAplicarCodigo(codigo, subtotal, envio){
  const p = (DB.business && DB.business.pedidos) || {}; const cod = String(codigo || '').trim().toUpperCase(); if(!cod) return null;
  const c = (p.codigos || []).find(x => x && String(x.codigo).toUpperCase() === cod); if(!c) return null;
  if(c.hasta && c.hasta < todayStr()) return null;
  if(c.usosMax > 0 && (c.usados || 0) + entCodigoPendientes(cod) >= c.usosMax) return null;
  if(c.minimo > 0 && subtotal + 0.001 < c.minimo) return null;
  const base = (Number(subtotal) || 0) + (Number(envio) || 0);
  const importe = entImporteCodigo(c, subtotal, envio);
  const pct = c.pct > 0 ? c.pct : (base > 0 ? Math.min(100, Math.round(importe / base * 100000000) / 1000000) : 0);
  return {codigo: c.codigo, pct, importe};
}
// Anota el uso del código de un pedido cuando se ACEPTA (una sola vez por pedido).
function entContarUsoCodigo(order){
  try{
    if(!order || !order.codigoPromo || order.codigoUsoContado) return;
    const c = (((DB.business || {}).pedidos || {}).codigos || []).find(x => x && String(x.codigo).toUpperCase() === String(order.codigoPromo).toUpperCase());
    order.codigoUsoContado = true;
    if(c) c.usados = (c.usados || 0) + 1;
  }catch(e){}
}
// Compensación por retraso: si llegó tarde (pasada la ventana por más de `compensarMin`), la app prepara un código de UN solo uso y lo deja
// listo para mandarlo por WhatsApp. Nunca se manda solo (no hay API de mensajes): lo pulsa una persona.
function entOfrecerCompensacion(order){
  try{
    const p = (DB.business && DB.business.pedidos) || {}; const pct = parseFloat(p.compensarRetrasoPct) || 0; if(pct <= 0) return;
    const v = ventanaPromesaPedido(order); if(!v || !order.entregadoAt) return;
    const tarde = Math.round((new Date(order.entregadoAt) - new Date(v.hasta)) / 60000);
    if(tarde < (parseInt(p.compensarMin) || 10)) return;
    const hasta = dateStr(new Date(Date.now() + 30 * 86400000));
    const cod = 'LO' + Math.random().toString(36).slice(2, 7).toUpperCase();
    confirmModal(gl({es:'El pedido llegó ' + tarde + ' min tarde. ¿Preparar un código de ' + pct + ' % para el cliente?', ca:'La comanda ha arribat ' + tarde + ' min tard. Preparar un codi del ' + pct + ' % per al client?', en:'The order arrived ' + tarde + ' min late. Prepare a ' + pct + ' % code for the customer?'}), {confirmLabel: gl({es:'Preparar código', ca:'Preparar codi', en:'Prepare code'})}).then(ok => {
      if(!ok) return;
      if(!Array.isArray(p.codigos)) p.codigos = [];
      p.codigos.push({codigo: cod, pct, minimo: 0, hasta, usosMax: 1, usados: 0, compensacion: true});
      saveDB();
      const texto = gl({es:'Hola ' + (order.clienteNombre || '') + ', sentimos el retraso. Para tu próximo pedido tienes un ' + pct + ' % con el código ' + cod + ' (válido 30 días).', ca:'Hola ' + (order.clienteNombre || '') + ', sentim el retard. Per a la teva propera comanda tens un ' + pct + ' % amb el codi ' + cod + ' (vàlid 30 dies).', en:'Hi ' + (order.clienteNombre || '') + ', sorry for the delay. For your next order you get ' + pct + ' % off with code ' + cod + ' (valid 30 days).'});
      const num = whatsappDeTelefono(order.clienteTelefono);
      if(num) window.open('https://wa.me/' + num + '?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      else { try{ navigator.clipboard.writeText(texto); }catch(e){} showToast(gl({es:'Código ' + cod + ' copiado: el cliente no tiene móvil para WhatsApp', ca:'Codi ' + cod + ' copiat: el client no té mòbil per a WhatsApp', en:'Code ' + cod + ' copied: the customer has no mobile for WhatsApp'})); }
    });
  }catch(e){ console.error(e); }
}

/* ───────── 13. AUTOPAUSA (#28) ─────────
   Con `pedidos.autopausaN` = N, al llegar a N pedidos para llevar/domicilio EN CURSO se pausan los dos canales 15 min (con aviso). La válvula de
   «cocina saturada» sin que nadie tenga que acordarse; el negocio la reanuda cuando quiera. */
function entEnCurso(){ return (DB.tpvOrders || []).filter(o => o && (o.tipo === 'takeaway' || o.tipo === 'delivery') && o.status === 'abierta' && o.entregaEstado !== 'entregado' && !(typeof esPedidoProgramadoLejano === 'function' && esPedidoProgramadoLejano(o))).length; }
function entAutopausaTick(){
  try{
    const n = parseInt(((DB.business && DB.business.pedidos) || {}).autopausaN) || 0; if(n <= 0) return;
    if(entCanalPausado('takeaway') && entCanalPausado('delivery')) return;
    if(entFuturo(DB.business.pedidos.autopausaNoAntes)) return;   // reanudado a mano hace menos de media hora
    if(entEnCurso() < n) return;
    const p = entPedidosCfg(), hasta = new Date(Date.now() + 15 * 60000).toISOString();
    if(!entCanalPausado('takeaway')) p.pausaTakeawayHasta = hasta;
    if(!entCanalPausado('delivery')) p.pausaDeliveryHasta = hasta;
    saveDB(); entProgramarCaducidad();
    logAudit('edit', gl({es:'Autopausa: ' + n + ' pedidos en curso, canales pausados 15 min', ca:'Autopausa: ' + n + ' comandes en curs, canals en pausa 15 min', en:'Auto-pause: ' + n + ' orders in progress, channels paused 15 min'}));
    showToast(gl({es:'Autopausa: hay ' + n + ' pedidos en curso. Pedidos pausados 15 min.', ca:'Autopausa: hi ha ' + n + ' comandes en curs. Comandes en pausa 15 min.', en:'Auto-pause: ' + n + ' orders in progress. Orders paused for 15 min.'}));
    if(typeof renderTPV === 'function' && document.querySelector('#view-tpv.active')) renderTPV();
  }catch(e){}
}
setInterval(entAutopausaTick, 20000);

/* ───────── 14. RELOJ DESAJUSTADO (#1) ─────────
   Todo lo que se promete se mide con el reloj de la tablet. Si va adelantada o atrasada, «a las 21:10» es mentira. Se compara con el reloj del
   servidor de Firebase (`.info/serverTimeOffset`, sin coste) y se avisa desde 3 min de diferencia. */
let entRelojOffsetMs = null;
function entComprobarReloj(){
  try{
    if(typeof firebase === 'undefined' || typeof getPublicMirrorApp !== 'function') return;
    getPublicMirrorApp().then(app => { if(!app) return; app.database().ref('.info/serverTimeOffset').once('value').then(sn => { entRelojOffsetMs = Number(sn.val()) || 0; entPintarAvisoReloj(); }).catch(() => {}); }).catch(() => {});
  }catch(e){}
}
function entPintarAvisoReloj(){
  const b = document.getElementById('ent-aviso-reloj'); if(!b) return;
  const min = Math.round(Math.abs(entRelojOffsetMs || 0) / 60000);
  b.hidden = min < 3; if(min >= 3) b.textContent = gl({es:'El reloj de este aparato va ' + min + ' min ' + (entRelojOffsetMs > 0 ? 'atrasado' : 'adelantado') + ': las horas prometidas saldrán mal. Corrígelo en los ajustes del aparato.', ca:'El rellotge d\'aquest aparell va ' + min + ' min ' + (entRelojOffsetMs > 0 ? 'endarrerit' : 'avançat') + ': les hores promeses sortiran malament. Corregeix-ho als ajustos de l\'aparell.', en:'This device\'s clock is ' + min + ' min ' + (entRelojOffsetMs > 0 ? 'behind' : 'ahead') + ': promised times will be wrong. Fix it in the device settings.'});
}
setInterval(entComprobarReloj, 30 * 60000); setTimeout(entComprobarReloj, 15000);

/* ───────── 15. FOTO DE ENTREGA «sin contacto» (#25) ─────────
   Solo en pedidos «déjalo en la puerta». Se reduce a 480 px y calidad .5 (~25 KB) y se guarda en el pedido y en su venta (la nube del propio
   negocio): sin servidor ni almacenamiento extra por licencia. */
function entFotoEntrega(orderId){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment');
  inp.onchange = () => {
    const f = inp.files && inp.files[0]; if(!f) return;
    const img = new Image(), url = URL.createObjectURL(f);
    img.onload = () => {
      const k = Math.min(1, 480 / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      const o = DB.tpvOrders.find(x => x.id === orderId); URL.revokeObjectURL(url); if(!o) return;
      o.fotoEntrega = c.toDataURL('image/jpeg', 0.5); const sale = (DB.sales || []).find(x => x && x.id === orderId); if(sale) sale.fotoEntrega = o.fotoEntrega;
      saveDB(); showToast(gl({es:'Foto guardada', ca:'Foto desada', en:'Photo saved'})); if(document.getElementById('ent-rep-body')) entPintarRepartidor();
    };
    img.src = url;
  };
  inp.click();
}

/* ───────── 16. ORDEN DE COCINA PARA QUE TODO TERMINE A LA VEZ (#27) ─────────
   Con los minutos de la ficha técnica de cada plato (`ficha.pasosDet[].min`), se calcula a qué hora empezar cada uno para que el pedido
   termine junto. Es una ayuda: se enseña en la hoja del pedido y no mueve nada solo. */
function entMinutosPlato(linea){
  try{
    const plato = typeof findActiveDishByName === 'function' ? findActiveDishByName(linea.name) : null;
    const rid = (linea.recipeId != null ? linea.recipeId : (plato && plato.recipeId));
    const f = rid != null ? (DB.fichas || []).find(x => String(x.recipeId) === String(rid)) : null;
    return f && Array.isArray(f.pasosDet) ? f.pasosDet.reduce((s, x) => s + (parseInt(x && x.min) || 0), 0) : 0;
  }catch(e){ return 0; }
}
function entOrdenCocina(order){
  const v = ventanaPromesaPedido(order); if(!v) return null;
  const fin = new Date(v.desde).getTime(), lineas = (order.items || []).filter(l => !l.isShipping && !l.bebida).map(l => ({n: l.qty + '× ' + l.name, min: entMinutosPlato(l)})).filter(l => l.min > 0);
  if(lineas.length < 2) return null;
  return lineas.sort((a, b) => b.min - a.min).map(l => ({n: l.n, min: l.min, empezar: new Date(fin - l.min * 60000)}));
}
function entOrdenCocinaHtml(order){
  const o = entOrdenCocina(order); if(!o) return '';
  return `<div class="card ent-empaq"><h3 style="font-size:14px"><i class="ti ti-chef-hat"></i> ${escapeHtml(gl({es:'Orden de cocina', ca:'Ordre de cuina', en:'Kitchen order'}))}</h3><p class="txt-xs">${escapeHtml(gl({es:'Para que todo esté a la hora prometida, según los minutos de cada ficha técnica:', ca:'Perquè tot estigui a l\'hora promesa, segons els minuts de cada fitxa tècnica:', en:'So everything is ready at the promised time, from each recipe card\'s minutes:'}))}</p><ul class="tp-mini">${o.map(l => `<li><b>${entHoraCorta(l.empezar)}</b> ${escapeHtml(l.n)} <span class="txt-xs">(${l.min} min)</span></li>`).join('')}</ul></div>`;
}

/* ───────── 17. KIT DE CAPTACIÓN (#26) ─────────
   Enlaces con `?origen=` (Google, Instagram, WhatsApp, bolsa) para saber de dónde llega cada pedido, su QR y un flyer imprimible para meter en
   la bolsa de los pedidos de plataforma («la próxima vez, directo y sin comisión») con un código del primer pedido. */
const ENT_ORIGENES = [['google', 'Google'], ['instagram', 'Instagram'], ['whatsapp', 'WhatsApp'], ['bolsa', gl({es:'Flyer en la bolsa', ca:'Flyer a la bossa', en:'Bag flyer'})]];
function entEnlaceOrigen(o){ const base = getPublicClientLink(); return base ? base + (base.includes('?') ? '&' : '?') + 'origen=' + o : ''; }
function entAbrirKit(){
  const p = (DB.business && DB.business.pedidos) || {}; const cod = (p.codigos || []).filter(c => !c.compensacion);
  openModal(`<div class="modal-header"><h3><i class="ti ti-share"></i> ${escapeHtml(gl({es:'Kit de captación', ca:'Kit de captació', en:'Acquisition kit'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <div class="modal-body">
      <p class="pr-ayuda">${escapeHtml(gl({es:'Un enlace por canal: así ves de dónde llega cada pedido (queda en el pedido como «origen»). Para Google, pégalo en tu ficha como enlace de «Pedir» / «Comida por encargo».', ca:'Un enllaç per canal: així veus d\'on arriba cada comanda (queda a la comanda com a «origen»). Per a Google, enganxa\'l a la teva fitxa com a enllaç de «Demanar» / «Menjar per encàrrec».', en:'One link per channel: you see where each order comes from (it is stored on the order as «origin»). For Google, paste it in your listing as the «Order» / «Food pickup» link.'}))}</p>
      ${ENT_ORIGENES.map(([k, nom]) => { const url = entEnlaceOrigen(k); return `<div class="card" style="margin-bottom:8px"><b>${escapeHtml(nom)}</b><div class="txt-xs" style="word-break:break-all">${escapeHtml(url)}</div><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px"><button class="btn btn-sm btn-fino" onclick="navigator.clipboard.writeText('${escapeHtml(url)}');showToast('${escapeHtml(gl({es:'Enlace copiado', ca:'Enllaç copiat', en:'Link copied'}))}')"><i class="ti ti-copy"></i> ${escapeHtml(gl({es:'Copiar', ca:'Copiar', en:'Copy'}))}</button></div></div>`; }).join('')}
      <div class="field"><label>${escapeHtml(gl({es:'Código para el flyer de la bolsa', ca:'Codi per al flyer de la bossa', en:'Code for the bag flyer'}))}</label>
        <select id="ent-kit-cod"><option value="">${escapeHtml(gl({es:'(sin código)', ca:'(sense codi)', en:'(no code)'}))}</option>${cod.map(c => `<option value="${escapeHtml(c.codigo)}">${escapeHtml(c.codigo)} · ${c.pct ? c.pct + '%' : c.eur + '€'}</option>`).join('')}</select>
        <small style="color:var(--muted)">${escapeHtml(gl({es:'Créalos en Mi Negocio › Pedidos › Códigos promocionales.', ca:'Crea\'ls a Mi Negocio › Comandes › Codis promocionals.', en:'Create them in My Business › Orders › Promo codes.'}))}</small></div>
    </div>
    <div class="modal-footer"><button class="btn btn-primary" onclick="entImprimirFlyer()"><i class="ti ti-printer"></i> ${escapeHtml(gl({es:'Imprimir flyer para la bolsa', ca:'Imprimir flyer per a la bossa', en:'Print bag flyer'}))}</button></div>`);
}
function entImprimirFlyer(){
  const url = entEnlaceOrigen('bolsa'); const sel = document.getElementById('ent-kit-cod'); const cod = sel ? sel.value : '';
  const c = ((DB.business.pedidos || {}).codigos || []).find(x => x.codigo === cod);
  const dto = c ? (c.pct ? c.pct + ' %' : c.eur + ' €') : '';
  const nombre = (DB.business && DB.business.name) || '';
  const h = `<div style="font-family:sans-serif;text-align:center;padding:24px;border:3px solid #000;max-width:520px;margin:0 auto">
    <div style="font-size:28px;font-weight:800">${escapeHtml(nombre)}</div>
    <div style="font-size:22px;margin:14px 0">${escapeHtml(gl({es:'¿Te ha gustado? La próxima vez, pide directo.', ca:'T\'ha agradat? La propera vegada, demana directe.', en:'Enjoyed it? Next time, order direct.'}))}</div>
    <div style="font-size:16px">${escapeHtml(gl({es:'Sin comisiones de plataforma: mejor para ti y para nosotros.', ca:'Sense comissions de plataforma: millor per a tu i per a nosaltres.', en:'No platform fees: better for you and for us.'}))}</div>
    ${dto ? `<div style="font-size:26px;font-weight:800;border:2px dashed #000;margin:16px 0;padding:10px">${escapeHtml(dto)} ${escapeHtml(gl({es:'en tu primer pedido · código', ca:'a la teva primera comanda · codi', en:'off your first order · code'}))} ${escapeHtml(c.codigo)}</div>` : ''}
    <img src="${qrImagenUrl(url, 260)}" width="220" height="220" alt="QR"><div style="font-size:13px;margin-top:6px">${escapeHtml(url)}</div></div>`;
  printReportWindow(gl({es:'Flyer para la bolsa', ca:'Flyer per a la bossa', en:'Bag flyer'}), h);
}

/* ───────── 18. PANTALLA DE PEDIDOS LISTOS PARA EL LOCAL (14/11) ─────────
   Una tele o tablet junto al mostrador con «En preparación» y «Listos para recoger», solo con el número de pedido. Antes el enlace vivía dentro
   del «Kit de captación» (mal sitio: es de operación diaria, no de captación) y no tenía botones. */
function entEnlaceTablero(){ const b = getPublicClientLink(); return b ? b + (b.includes('?') ? '&' : '?') + 'listos=1' : ''; }
function entAbrirTablero(){
  const url = entEnlaceTablero();
  openModal(`<div class="modal-header"><h3><i class="ti ti-device-tv"></i> ${escapeHtml(gl({es:'Pantalla de pedidos listos', ca:'Pantalla de comandes llestes', en:'Ready-orders screen'}))}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <div class="modal-body">
      <p class="pr-ayuda">${escapeHtml(gl({es:'Ábrela en una tele o tablet junto al mostrador. Enseña dos columnas, «En preparación» y «Listos para recoger», solo con el NÚMERO de pedido (el mismo que ve el cliente en su seguimiento y el que sale en cada pedido del TPV), nunca nombres ni teléfonos. Avisa de los que llevan 10 min o más sin recoger. Incluye los pedidos de la web y los que tomas por teléfono; no los de plataformas externas.', ca:'Obre-la en una tele o tauleta al costat del taulell. Mostra dues columnes, «En preparació» i «Llestos per recollir», només amb el NÚMERO de comanda (el mateix que veu el client al seu seguiment i el que surt a cada comanda del TPV), mai noms ni telèfons. Avisa dels que porten 10 min o més sense recollir. Inclou les comandes del web i les que prens per telèfon; no les de plataformes externes.', en:'Open it on a TV or tablet by the counter. It shows two columns, "Being prepared" and "Ready for pickup", with the order NUMBER only (the same the customer sees in their tracking and shown on each POS order), never names or phones. It flags orders waiting 10+ min. It includes web orders and the ones you take by phone; not external platforms.'}))}</p>
      <div class="card" style="word-break:break-all;font-size:13px">${escapeHtml(url)}</div>
    </div>
    <div class="modal-footer">
      <button class="btn btn-toque" onclick="navigator.clipboard.writeText('${escapeHtml(url)}');showToast('${escapeHtml(gl({es:'Enlace copiado', ca:'Enllaç copiat', en:'Link copied'}))}')"><i class="ti ti-copy"></i> ${escapeHtml(gl({es:'Copiar enlace', ca:'Copiar enllaç', en:'Copy link'}))}</button>
      <a class="btn btn-primary" href="${escapeHtml(url)}" target="_blank" rel="noopener"><i class="ti ti-external-link"></i> ${escapeHtml(gl({es:'Abrir pantalla', ca:'Obrir pantalla', en:'Open screen'}))}</a>
    </div>`);
}
// Token propio para un pedido tomado por teléfono (mismo formato que el de la web: 12+ caracteres, ver reglas de orderStatus).
function entNuevoToken(){ return Array.from(crypto.getRandomValues(new Uint8Array(10))).map(b => b.toString(36).padStart(2, '0')).join(''); }

/* Mi Negocio › Pedidos (18/11): CADA campo de la tarjeta se guarda al salir de él, como el resto de Mi Negocio. Antes solo lo hacía el botón «Guardar» y
   quien escribía una zona, un código o una cifra no veía que pasara nada («solo escribes y ya»). Los textareas de zonas y códigos ya lo hacen por su cuenta. */
document.addEventListener('change', e => {
  const el = e.target;
  if(!el || !el.closest || el.id === 'mn-zonas' || el.id === 'mn-codigos') return;
  if(!/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || el.hasAttribute('onchange') || !/^mn-/.test(el.id || '')) return;
  const card = el.closest('.card'); if(!card) return;
  ['savePedidosConfig', 'saveTicketConfig'].forEach(fn => {
    if(typeof window[fn] === 'function' && card.querySelector(`button[onclick="${fn}()"]`)) window[fn]();
  });
});
