/* EL PASE · la agenda de la web (Google Apps Script, en la cuenta de Google de Marcos. Gratis).
   1 · doGet: le dice a la web SOLO qué días no se pueden elegir. Nunca nombres, títulos ni horas de tu calendario.
   2 · apuntarPagos (cada 5 minutos): cuando alguien paga El Pase en Stripe, apunta su Día 1 y su Día 2 en tu calendario y te avisa por email.

   CÓMO SE USA, en tu Google Calendar de siempre:
   · Cualquier cosa apuntada al mediodía quita la comida de ese día; por la noche, quita la cena. Un evento de todo el día quita el día entero.
   · Un evento marcado como «Libre» no quita nada (los de todo el día quitan siempre).
   · Un cliente que no viene de la web: apúntalo con un título que empiece por «El Pase» y ocupa plaza 30 días.
   · Si con alguno sigues más de 30 días (la garantía), pon el día 31 otro evento «El Pase · sigue · su negocio».

   ⚠️ La clave de Stripe NO va aquí: va en Configuración del proyecto → Propiedades de la secuencia de comandos, con el nombre STRIPE.
   Tiene que ser una clave restringida (rk_…) que solo pueda LEER «Checkout Sessions». */
const TZ = 'Europe/Madrid';
const MAX = 3;        // clientes a la vez
const DURA = 30;      // días que ocupa cada uno
const HASTA = 130;    // días que se miran hacia delante
const FRANJA = {c: [12 * 60 + 30, 16 * 60 + 30], n: [19 * 60 + 30, 23 * 60 + 30]}; // comida y cena del Día 1, en minutos
const DIA2 = [9 * 60 + 30, 18 * 60 + 30];                                          // el Día 2 está allí todo el día
const PRECIO = 95000; // 950,00 € sin IVA, en céntimos

/* ── fechas, siempre como 'aaaa-mm-dd' ── */
const suma = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diaDe = d => Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
const minDe = d => { const [h, m] = Utilities.formatDate(d, TZ, 'HH:mm').split(':'); return h * 60 + +m; };
const fecha = (s, h) => Utilities.parseDate(s + ' ' + h, TZ, 'yyyy-MM-dd HH:mm');
const esPase = t => /^\s*el pase\b/i.test(t || '');

/* ── lo que hay apuntado ── */
function leerAgenda_(hoy) {
  const desde = fecha(suma(hoy, -DURA), '00:00'), hasta = fecha(suma(hoy, HASTA + DURA + 2), '00:00');
  const ocupa = {}, altas = [];
  const pon = (dia, a, b) => (ocupa[dia] = ocupa[dia] || []).push([a, b]);
  let cals = CalendarApp.getAllOwnedCalendars().filter(c => !c.isHidden());
  if (!cals.length) cals = [CalendarApp.getDefaultCalendar()];
  for (const c of cals) for (const e of c.getEvents(desde, hasta)) {
    if (e.getMyStatus() === CalendarApp.GuestStatus.NO) continue;
    let tipo = ''; try { tipo = String(e.getEventType()); } catch (x) {}
    if (/BIRTHDAY|WORKING_LOCATION/.test(tipo)) continue;
    const todo = e.isAllDayEvent();
    const ini = todo ? diaDe(e.getAllDayStartDate()) : diaDe(e.getStartTime());
    if (esPase(e.getTitle())) altas.push(ini);
    if (todo) { const fin = diaDe(e.getAllDayEndDate()); for (let d = ini; d < fin; d = suma(d, 1)) pon(d, 0, 1440); continue; }
    if (String(e.getTransparency()) === 'TRANSPARENT') continue;
    const fin = diaDe(e.getEndTime());
    for (let d = ini; d <= fin; d = suma(d, 1)) pon(d, d === ini ? minDe(e.getStartTime()) : 0, d === fin ? minDe(e.getEndTime()) : 1440);
  }
  return {ocupa, altas};
}
const pisa_ = (A, dia, [a, b]) => (A.ocupa[dia] || []).some(([x, y]) => x < b && y > a);
/* si empieza ese día, ¿habría algún momento con más de MAX a la vez? */
function lleno_(A, dia) {
  for (let i = 0; i < DURA; i++) { const t = suma(dia, i); if (A.altas.filter(s => s <= t && t < suma(s, DURA)).length >= MAX) return true; }
  return false;
}
/* 'c' = no hay comida · 'n' = no hay cena · 'cn' = ese día, nada */
function noPuedo_(A, dia) {
  if (lleno_(A, dia) || pisa_(A, suma(dia, 1), DIA2)) return 'cn';
  return ['c', 'n'].filter(k => pisa_(A, dia, FRANJA[k])).join('');
}

/* ── lo que pregunta la web ── */
function doGet() {
  let r;
  try {
    const ca = CacheService.getScriptCache(); r = ca.get('agenda');
    if (!r) {
      const hoy = diaDe(new Date()), A = leerAgenda_(hoy), no = {};
      for (let i = 0; i <= HASTA; i++) { const d = suma(hoy, i), k = noPuedo_(A, d); if (k) no[d] = k; }
      r = JSON.stringify({ok: 1, no}); ca.put('agenda', r, 120);
    }
  } catch (e) { console.error(e); r = '{"ok":0}'; }
  return ContentService.createTextOutput(r).setMimeType(ContentService.MimeType.JSON);
}

/* ── los pagos ── */
function sesiones_(desde) {
  const k = (PropertiesService.getScriptProperties().getProperty('STRIPE') || '').trim();
  if (!/^rk_(live|test)_/.test(k)) throw new Error('Falta la clave restringida de Stripe (rk_…) en las propiedades, con el nombre STRIPE. Las que empiezan por sk_ no valen: pueden hacer de todo.');
  const o = []; let tras = '';
  for (let i = 0; i < 10; i++) {
    const r = UrlFetchApp.fetch('https://api.stripe.com/v1/checkout/sessions?limit=100&status=complete&created%5Bgte%5D=' + desde + (tras && '&starting_after=' + tras), {headers: {Authorization: 'Bearer ' + k}, muteHttpExceptions: true});
    if (r.getResponseCode() !== 200) throw new Error('Stripe ha contestado ' + r.getResponseCode() + '. Revisa que la clave pueda leer «Checkout Sessions».');
    const j = JSON.parse(r.getContentText()); o.push(...j.data);
    if (!j.has_more || !j.data.length) break; tras = j.data[j.data.length - 1].id;
  }
  return o;
}
function apuntarPagos() {
  const ll = LockService.getScriptLock(); if (!ll.tryLock(5000)) return;
  try {
    const P = PropertiesService.getScriptProperties(), ahora = Math.floor(Date.now() / 1000), hechos = JSON.parse(P.getProperty('HECHOS') || '{}');
    let mal = null;
    /* lo que ya se apuntó no se repite, aunque borres el evento */
    for (const s of sesiones_(ahora - 8 * 86400).reverse()) {
      if (hechos[s.id] || s.payment_status !== 'paid' || s.mode !== 'payment') continue;
      const con = /^dia1_/.test(s.client_reference_id || ''); if (!con && s.amount_subtotal !== PRECIO) continue; // una licencia de la App
      try { apuntar_(s); } catch (e) { mal = e; continue; } // uno que falle no para a los demás, y se reintenta
      hechos[s.id] = ahora;
      for (const id in hechos) if (hechos[id] < ahora - 20 * 86400) delete hechos[id];
      P.setProperty('HECHOS', JSON.stringify(hechos)); CacheService.getScriptCache().remove('agenda');
    }
    if (mal) throw mal; // Google te avisa por email de que algo ha fallado
  } finally { ll.releaseLock(); }
}
function apuntar_(s) {
  const hoy = diaDe(new Date()), m = /^dia1_(\d{4}-\d\d-\d\d)_(comida|cena)$/.exec(s.client_reference_id || '');
  const c = s.customer_details || {}, dir = c.address || {}, lim = t => String(t == null ? '' : t).replace(/<[^>]*>/g, '').replace(/[<>\s]+/g, ' ').trim().slice(0, 200);
  const campos = (s.custom_fields || []).map(f => [lim(f.label && f.label.custom), lim(f[f.type] && f[f.type].value)]);
  const neg = (campos.find(f => /negoci|business|local/i.test(f[0])) || [])[1] || lim(c.name) || 'cliente nuevo';
  const datos = [['Negocio', neg], ['Nombre', lim(c.name)], ['Teléfono', lim(c.phone)], ['Email', lim(c.email)], ['Dirección', [dir.line1, dir.line2, dir.postal_code, dir.city].map(lim).filter(Boolean).join(', ')], ['NIF', (c.tax_ids || []).map(t => lim(t.value)).join(', ')], ['Pagado', (s.amount_total / 100).toFixed(2).replace('.', ',') + ' €']].filter(x => x[1]).map(x => x.join(': ')).join('\n');
  const correo = (a, t) => MailApp.sendEmail(Session.getEffectiveUser().getEmail(), a, t);
  /* el día viene en la dirección de Stripe y cualquiera puede cambiarlo: solo vale uno que exista y que la web ofrezca */
  let dia = '', cena, ojo = '';
  try { dia = m ? suma(m[1], 0) : ''; } catch (e) {}
  const bien = dia && dia === m[1] && dia > hoy && dia <= suma(hoy, HASTA);
  if (!bien) return correo('El Pase · han pagado y falta el día: ' + neg, 'Ha pagado El Pase, pero no ha llegado un día que valga. Escríbele y apúntalo tú en el calendario (título: «El Pase · Día 1 · ' + neg + '»).\n\n' + datos);
  cena = m[2] === 'cena';
  const A = leerAgenda_(hoy); if (noPuedo_(A, dia).includes(cena ? 'n' : 'c')) ojo = 'REVISAR · ';
  const cal = CalendarApp.getDefaultCalendar();
  cal.createEvent('El Pase · ' + ojo + 'Día 1 · ' + neg, fecha(dia, cena ? '20:30' : '13:30'), fecha(dia, cena ? '23:00' : '16:00'), {description: datos});
  cal.createEvent('Día 2 de El Pase · ' + neg, fecha(suma(dia, 1), '10:00'), fecha(suma(dia, 1), '18:00'), {description: datos});
  correo((ojo ? 'REVISAR EL DÍA · ' : '') + 'El Pase vendido: ' + neg, (ojo ? 'Ojo: cuando ha entrado el pago, ese día ya estaba ocupado o tenías tres clientes. Escríbele y busca otro.\n\n' : '') + 'Día 1: ' + Utilities.formatDate(fecha(dia, '12:00'), TZ, 'dd/MM/yyyy') + ', en la ' + m[2] + '. Ya está en tu calendario.\n\n' + datos);
}

/* ── se pulsa UNA vez, al montarlo ── */
function instalar() {
  const r = JSON.parse(doGet().getContent()); if (!r.ok) throw new Error('No he podido leer tu calendario.');
  sesiones_(Math.floor(Date.now() / 1000) - 86400); // si la clave no vale, lo dice aquí
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'apuntarPagos').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('apuntarPagos').timeBased().everyMinutes(5).create();
  console.log('Listo. Días que ahora no se pueden elegir: ' + (Object.keys(r.no).join(', ') || 'ninguno'));
}
