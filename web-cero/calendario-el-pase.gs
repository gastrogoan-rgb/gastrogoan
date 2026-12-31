/* LA AGENDA DE GASTROGOAN.COM (Google Apps Script, en la cuenta de Google de Marcos. Gratis).
   EL PASE
   1 · Le dice a la web SOLO qué días no se pueden elegir. Nunca nombres, títulos ni horas de tu calendario.
   2 · Cada 5 minutos mira si alguien ha pagado El Pase en Stripe: apunta su Día 1 y su Día 2 en tu calendario,
       te avisa por email y le manda a él la confirmación.
   LA APP
   3 · Cuando alguien compra la App te avisa por email. En gastrogoan.com/gracias el cliente elige la hora de su puesta en marcha entre tus huecos:
       se apunta sola en tu calendario, con videollamada de Meet, y Google le manda la invitación.
   4 · Si a las 24 horas no ha elegido hora, te avisa para que le escribas.

   CÓMO SE USA, en tu Google Calendar de siempre:
   · Cualquier cosa apuntada al mediodía quita la comida de ese día; por la noche, quita la cena. Un evento de todo el día quita el día entero.
   · Un evento marcado como «Libre» no quita nada (los de todo el día quitan siempre).
   · Un cliente que no viene de la web: apúntalo con un título que empiece por «El Pase» y ocupa plaza 30 días.
   · Si con alguno sigues más de 30 días (la garantía), pon el día 31 otro evento «El Pase · sigue · su negocio».

   ⚠️ La clave de Stripe NO va aquí: va en Configuración del proyecto → Propiedades de la secuencia de comandos, con el nombre STRIPE.
   Tiene que ser una clave restringida (rk_…) que solo pueda LEER «Checkout Sessions».
   ⚠️ En «Servicios» (menú de la izquierda) tiene que estar añadido «Google Calendar API», con el nombre Calendar. */
const TZ = 'Europe/Madrid', WEB = 'https://gastrogoan.com';
const MAX = 3;        // clientes a la vez
const DURA = 30;      // días que ocupa cada uno
const HASTA = 130;    // días que se miran hacia delante
const FRANJA = {c: [12 * 60 + 30, 16 * 60 + 30], n: [19 * 60 + 30, 23 * 60 + 30]}; // comida y cena del Día 1, en minutos
const DIA2 = [9 * 60 + 30, 18 * 60 + 30];                                          // el Día 2 está allí todo el día
const PRECIO = 95000; // 950,00 € sin IVA, en céntimos
/* las horas a las que puede EMPEZAR la puesta en marcha de la App (dura una): domingo, lunes … sábado */
const LV = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18], HORAS = [[], LV, LV, LV, LV, LV, []];
const AVISO = 48, DIAS_APP = 30; // con cuántas horas de antelación, y cuántos días se enseñan
const FIESTAS = ' 01-01 01-06 05-01 06-24 08-15 09-11 10-12 11-01 12-06 12-08 12-25 12-26 ';

/* ── fechas, siempre como 'aaaa-mm-dd' ── */
const suma = (s, n) => { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const diaDe = d => Utilities.formatDate(d, TZ, 'yyyy-MM-dd');
const minDe = d => { const [h, m] = Utilities.formatDate(d, TZ, 'HH:mm').split(':'); return h * 60 + +m; };
const fecha = (s, h) => Utilities.parseDate(s + ' ' + h, TZ, 'yyyy-MM-dd HH:mm');
const esPase = t => /^\s*el pase\b/i.test(t || '');

/* ── lo que hay apuntado ── */
function leerAgenda_(hoy) {
  const desde = fecha(suma(hoy, -DURA), '00:00'), hasta = fecha(suma(hoy, HASTA + DURA + 2), '00:00');
  const ocupa = {}, altas = [], pase = {};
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
    if (/^\s*(día 2 de )?el pase\b/i.test(e.getTitle() || '')) pase[ini] = 1; // un cliente por día: ese día, entero
    const fin = diaDe(e.getEndTime());
    for (let d = ini; d <= fin; d = suma(d, 1)) pon(d, d === ini ? minDe(e.getStartTime()) : 0, d === fin ? minDe(e.getEndTime()) : 1440);
  }
  return {ocupa, altas, pase};
}
const pisa_ = (A, dia, [a, b]) => (A.ocupa[dia] || []).some(([x, y]) => x < b && y > a);
/* si empieza ese día, ¿habría algún momento con más de MAX a la vez? */
function lleno_(A, dia) {
  for (let i = 0; i < DURA; i++) { const t = suma(dia, i); if (A.altas.filter(s => s <= t && t < suma(s, DURA)).length >= MAX) return true; }
  return false;
}
/* El Pase es de lunes a viernes: el Día 2 es el siguiente laborable (de un viernes, el lunes) */
const semana_ = s => new Date(s + 'T12:00:00Z').getUTCDay();
const dia2_ = s => suma(s, semana_(s) === 5 ? 3 : 1);
/* 'c' = no hay comida · 'n' = no hay cena · 'cn' = ese día, nada */
function noPuedo_(A, dia) {
  if (semana_(dia) % 6 === 0 || lleno_(A, dia) || A.pase[dia] || A.pase[dia2_(dia)] || pisa_(A, dia2_(dia), DIA2)) return 'cn';
  return ['c', 'n'].filter(k => pisa_(A, dia, FRANJA[k])).join('');
}

/* ── lo que pregunta la web ── */
function doGet(e) {
  if (e && e.parameter && e.parameter.s) return app_(e.parameter.s);
  let r;
  try {
    const ca = CacheService.getScriptCache(); r = ca.get('agenda');
    if (!r) {
      const hoy = diaDe(new Date()), A = leerAgenda_(hoy), no = {};
      for (let i = 0; i <= HASTA; i++) { const d = suma(hoy, i), k = noPuedo_(A, d); if (k) no[d] = k; }
      r = JSON.stringify({ok: 1, v: 10, no}); ca.put('agenda', r, 120);
    }
  } catch (e) { console.error(e); r = '{"ok":0}'; }
  return sale_(r);
}
const sale_ = r => ContentService.createTextOutput(typeof r === 'string' ? r : JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);

/* ── la puesta en marcha de la App ── */
/* solo quien acaba de pagar: la dirección de vuelta de Stripe lleva el número de su compra, y se comprueba */
function compra_(id) {
  if (!/^cs_(live|test)_[A-Za-z0-9]{10,200}$/.test(id || '')) return null;
  const ca = CacheService.getScriptCache(), k = 'c' + id.slice(-60), v = ca.get(k); if (v) return JSON.parse(v);
  const malas = +(ca.get('malas') || 0); if (malas > 60) throw new Error('demasiados números inventados seguidos');
  const r = stripe_('/' + id), s = r.ok ? r.j : null;
  if (!s || s.status !== 'complete' || s.mode !== 'subscription' || !/^(paid|no_payment_required)$/.test(s.payment_status) || s.created < Date.now() / 1000 - 90 * 86400) { ca.put('malas', String(malas + 1), 600); return null; }
  const o = {id, email: (s.customer_details || {}).email || '', ...datos_(s)}; ca.put(k, JSON.stringify(o), 1200); return o;
}
function cita_(id) {
  const x = (Calendar.Events.list('primary', {privateExtendedProperty: 'ggs=' + id, showDeleted: false, singleEvents: true, timeMin: new Date(Date.now() - 36e5).toISOString()}).items || [])[0];
  return x ? {ev: x.id, i: Utilities.formatDate(new Date(x.start.dateTime), TZ, 'yyyy-MM-dd HH:mm'), meet: x.hangoutLink || ''} : null;
}
function huecos_() {
  const hoy = diaDe(new Date()), A = leerAgenda_(hoy), desde = Date.now() + AVISO * 36e5, o = {};
  for (let n = 0; n <= DIAS_APP; n++) {
    const d = suma(hoy, n); if (FIESTAS.includes(' ' + d.slice(5) + ' ')) continue;
    const l = HORAS[new Date(d + 'T12:00:00Z').getUTCDay()].filter(h => !pisa_(A, d, [h * 60, h * 60 + 60])).map(h => ('0' + h).slice(-2) + ':00').filter(h => fecha(d, h).getTime() >= desde);
    if (l.length) o[d] = l;
  }
  return o;
}
function app_(id) {
  try {
    const c = compra_(id); if (!c) return sale_({ok: 0, no: 'compra'});
    const q = cita_(id); return sale_({ok: 1, cita: q && {i: q.i, meet: q.meet}, horas: huecos_()});
  } catch (e) { console.error(e); return sale_({ok: 0}); }
}
const TITULO = {es: 'Puesta en marcha de GastroGoan', ca: 'Posada en marxa de GastroGoan', en: 'Setting up GastroGoan'};
const TEN = {es: 'Ten a mano tu carta con precios, el horario del local, el plano de mesas y los nombres de tu equipo.\nPara cambiar la hora: ', ca: 'Tingues a mà la carta amb preus, l’horari del local, el plànol de taules i els noms del teu equip.\nPer canviar l’hora: ', en: 'Have your priced menu, opening hours, table plan and team names to hand.\nTo change the time: '};
/* al cliente de la App: su hora confirmada (además de la invitación de Google) o, si ha comprado sin elegirla, el enlace para hacerlo */
const APP = {
  es: {h: 'Puesta en marcha de GastroGoan: ', a: ', a las ', r: 'Tu puesta en marcha: ', d: ' (hora de España). Dura una hora, por videollamada.', m: 'Entra aquí: ', t: 'TEN A MANO\n- Tu carta, con precios.\n- El horario del local.\n- El plano de mesas.\n- Los nombres de tu equipo.\n- Un ordenador o una tablet, y una cuenta de Google de la que sepas la contraseña.', c: 'Si necesitas cambiar la hora, puedes hacerlo aquí hasta 48 horas antes: ', s: 'GastroGoan: elige la hora de tu puesta en marcha', x: 'Ya tienes GastroGoan. Falta una cosa: elegir cuándo la ponemos en marcha juntos. Es una hora, por videollamada.\n\nElige tu hora aquí: '},
  ca: {h: 'Posada en marxa de GastroGoan: ', a: ', a les ', r: 'La teva posada en marxa: ', d: ' (hora d’Espanya). Dura una hora, per videotrucada.', m: 'Entra aquí: ', t: 'TINGUES A MÀ\n- La teva carta, amb preus.\n- L’horari del local.\n- El plànol de taules.\n- Els noms del teu equip.\n- Un ordinador o una tauleta, i un compte de Google del qual sàpigues la contrasenya.', c: 'Si necessites canviar l’hora, ho pots fer aquí fins a 48 hores abans: ', s: 'GastroGoan: tria l’hora de la teva posada en marxa', x: 'Ja tens GastroGoan. Falta una cosa: triar quan la posem en marxa junts. És una hora, per videotrucada.\n\nTria la teva hora aquí: '},
  en: {h: 'Setting up GastroGoan: ', a: ', at ', r: 'Your set-up session: ', d: ' (Spanish time). It takes one hour, by video call.', m: 'Join here: ', t: 'HAVE TO HAND\n- Your menu, with prices.\n- Your opening hours.\n- Your table plan.\n- Your team’s names.\n- A computer or tablet, and a Google account whose password you know.', c: 'If you need to change the time, you can do it here up to 48 hours before: ', s: 'GastroGoan: pick the time for your set-up', x: 'GastroGoan is yours. One thing left: picking when we set it up together. It takes one hour, by video call.\n\nPick your time here: '}};
function appCliente_(para, l, id, cita) {
  if (!para) return; const t = APP[l], url = WEB + '/gracias?s=' + id, fin = '\n\nMarcos\nGastroGoan';
  if (!cita) return manda_({to: para, subject: t.s, body: t.x + url + '\n\n' + t.t + fin});
  const [d, h] = cita.i.split(' '), f = diaTxt_(d, l) + t.a + h;
  manda_({to: para, subject: t.h + f, body: t.r + f + t.d + (cita.meet ? '\n' + t.m + cita.meet : '') + '\n\n' + t.t + '\n\n' + t.c + url + fin});
}
/* reservar o cambiar la hora. De uno en uno: dos personas no pueden coger la misma */
function doPost(e) {
  const ll = LockService.getScriptLock();
  try {
    const p = JSON.parse(e.postData.contents), c = compra_(p.s); if (!c) return sale_({ok: 0, no: 'compra'});
    if (!ll.tryLock(15000)) return sale_({ok: 0});
    const m = /^(\d{4}-\d\d-\d\d) (\d\d:00)$/.exec(p.pon || ''), H = huecos_(), q = cita_(c.id);
    if (q && fecha(...q.i.split(' ')).getTime() < Date.now() + AVISO * 36e5) return sale_({ok: 0, no: 'tarde', cita: {i: q.i, meet: q.meet}});
    if (!m || !(H[m[1]] || []).includes(m[2])) return sale_({ok: 0, no: 'hora', cita: q && {i: q.i, meet: q.meet}, horas: H});
    const l = TITULO[p.l] ? p.l : 'es', a = fecha(m[1], m[2]), hora = d => ({dateTime: d.toISOString(), timeZone: TZ}), cuando = {start: hora(a), end: hora(new Date(a.getTime() + 36e5))};
    if (q) Calendar.Events.patch(cuando, 'primary', q.ev, {sendUpdates: 'all'});
    else Calendar.Events.insert({...cuando, summary: TITULO[l] + ' · ' + c.neg, description: TEN[l] + WEB + '/gracias?s=' + c.id, attendees: c.email ? [{email: c.email}] : [], extendedProperties: {private: {ggs: c.id}}, reminders: {useDefault: false, overrides: [{method: 'popup', minutes: 30}]},
      conferenceData: {createRequest: {requestId: Utilities.getUuid(), conferenceSolutionKey: {type: 'hangoutsMeet'}}}}, 'primary', {conferenceDataVersion: 1, sendUpdates: 'all'});
    CacheService.getScriptCache().remove('agenda');
    const n = cita_(c.id);
    correo_((q ? 'Ha cambiado la hora: ' : 'Puesta en marcha reservada: ') + c.neg, Utilities.formatDate(a, TZ, 'dd/MM/yyyy') + ' a las ' + m[2] + (n && n.meet ? '\nVideollamada: ' + n.meet : '') + '\n\n' + c.txt);
    const nueva = n ? {i: n.i, meet: n.meet} : {i: m[0], meet: ''}; appCliente_(c.email, l, c.id, nueva);
    return sale_({ok: 1, cita: nueva});
  } catch (x) { console.error(x); return sale_({ok: 0}); } finally { try { ll.releaseLock(); } catch (x) {} }
}

/* ── los pagos ── */
function stripe_(ruta) {
  const k = (PropertiesService.getScriptProperties().getProperty('STRIPE') || '').trim();
  if (!/^rk_(live|test)_/.test(k)) throw new Error('Falta la clave restringida de Stripe (rk_…) en las propiedades, con el nombre STRIPE. Las que empiezan por sk_ no valen: pueden hacer de todo.');
  const r = UrlFetchApp.fetch('https://api.stripe.com/v1/checkout/sessions' + ruta, {headers: {Authorization: 'Bearer ' + k}, muteHttpExceptions: true}), n = r.getResponseCode();
  if (n === 404) return {ok: false};
  if (n !== 200) throw new Error('Stripe ha contestado ' + n + '. Revisa que la clave pueda leer «Checkout Sessions».');
  return {ok: true, j: JSON.parse(r.getContentText())};
}
function sesiones_(desde) {
  const o = []; let tras = '';
  for (let i = 0; i < 10; i++) {
    const j = stripe_('?limit=100&status=complete&created%5Bgte%5D=' + desde + (tras && '&starting_after=' + tras)).j; o.push(...j.data);
    if (!j.has_more || !j.data.length) break; tras = j.data[j.data.length - 1].id;
  }
  return o;
}
/* si un email falla (Google tiene un tope al día), no se pierde lo apuntado ni se apunta dos veces */
const manda_ = o => { try { MailApp.sendEmail({name: 'Marcos · GastroGoan', ...o}); } catch (e) { console.error(e); } };
const correo_ = (a, t) => manda_({to: Session.getEffectiveUser().getEmail(), subject: a, body: t});
/* los datos de quien ha pagado, limpios */
const lim_ = t => String(t == null ? '' : t).replace(/<[^>]*>/g, '').replace(/[<>\s]+/g, ' ').trim().slice(0, 200);
function datos_(s) {
  const c = s.customer_details || {}, dir = c.address || {}, lim = lim_;
  const campos = (s.custom_fields || []).map(f => [lim(f.label && f.label.custom), lim(f[f.type] && f[f.type].value)]), esDir = f => /direcci|adreça|address/i.test(f[0]), esNeg = f => /negoci|business|local/i.test(f[0]) && !esDir(f);
  const neg = (campos.find(esNeg) || [])[1] || lim(c.name) || 'cliente nuevo';
  const txt = [['Negocio', neg], ['Nombre', lim(c.name)], ['Teléfono', lim(c.phone)], ['Email', lim(c.email)], ['Dirección', [dir.line1, dir.line2, dir.postal_code, dir.city].map(lim).filter(Boolean).join(', ')], ['NIF', (c.tax_ids || []).map(t => lim(t.value)).join(', ')], ...campos.filter(f => !esNeg(f)), ['Pagado', (s.amount_total / 100).toFixed(2).replace('.', ',') + ' ' + ((s.currency || 'eur') === 'eur' ? '€' : s.currency.toUpperCase())]].filter(x => x[1]).map(x => x.join(': ')).join('\n');
  /* dónde está el local: manda la dirección del negocio; si no lleva código postal, la de facturación */
  const cp = ((((campos.find(esDir) || [])[1] || '').match(/\b\d{5}\b/g) || []).pop()) || lim(dir.postal_code); return {neg, txt, fuera: !!cp && !(/^(08|17|25|43)\d{3}$/.test(cp) && (dir.country || 'ES') === 'ES')};
}
function apuntarPagos() {
  const ll = LockService.getScriptLock(); if (!ll.tryLock(5000)) return;
  try {
    const P = PropertiesService.getScriptProperties(), ahora = Math.floor(Date.now() / 1000), hechos = JSON.parse(P.getProperty('HECHOS') || '{}');
    let mal = null;
    /* lo que ya se apuntó no se repite, aunque borres el evento */
    for (const s of sesiones_(ahora - 8 * 86400).reverse()) {
      if (hechos[s.id] || !/^(paid|no_payment_required)$/.test(s.payment_status)) continue;
      const app = s.mode === 'subscription'; if (!app && !/^dia1_/.test(s.client_reference_id || '') && s.amount_subtotal !== PRECIO) continue; // otra cosa (el libro, por ejemplo)
      try { if (app) appVendida_(s, P); else apuntar_(s); } catch (e) { mal = e; continue; } // uno que falle no para a los demás, y se reintenta
      hechos[s.id] = ahora;
      for (const id in hechos) if (hechos[id] < ahora - 20 * 86400) delete hechos[id];
      P.setProperty('HECHOS', JSON.stringify(hechos)); CacheService.getScriptCache().remove('agenda');
    }
    sinHora_(P);
    if (mal) throw mal; // Google te avisa por email de que algo ha fallado
  } finally { ll.releaseLock(); }
}
function apuntar_(s) {
  const hoy = diaDe(new Date()), m = /^dia1_(\d{4}-\d\d-\d\d)_(comida|cena)(?:_(es|ca|en))?$/.exec(s.client_reference_id || '');
  const {neg, txt: datos, fuera} = datos_(s), correo = correo_;
  /* el día viene en la dirección de Stripe y cualquiera puede cambiarlo: solo vale uno que exista y que la web ofrezca */
  let dia = '', cena, ojo = '';
  try { dia = m ? suma(m[1], 0) : ''; } catch (e) {}
  const bien = dia && dia === m[1] && dia > hoy && dia <= suma(hoy, HASTA);
  if (!bien) return correo('El Pase · han pagado y falta el día: ' + neg, 'Ha pagado El Pase, pero no ha llegado un día que valga. Escríbele y apúntalo tú en el calendario (título: «El Pase · Día 1 · ' + neg + '»).\n\n' + datos);
  cena = m[2] === 'cena';
  const A = leerAgenda_(hoy); if (noPuedo_(A, dia).includes(cena ? 'n' : 'c')) ojo = 'REVISAR · ';
  const cal = CalendarApp.getDefaultCalendar();
  cal.createEvent('El Pase · ' + ojo + 'Día 1 · ' + neg, fecha(dia, cena ? '20:30' : '13:30'), fecha(dia, cena ? '23:00' : '16:00'), {description: datos});
  cal.createEvent('Día 2 de El Pase · ' + neg, fecha(dia2_(dia), '10:00'), fecha(dia2_(dia), '18:00'), {description: datos});
  correo((ojo ? 'REVISAR EL DÍA · ' : '') + 'El Pase vendido: ' + neg, (ojo ? 'Ojo: cuando ha entrado el pago, ese día ya estaba ocupado o tenías tres clientes. Escríbele y busca otro.\n\n' : '') + 'Día 1: ' + Utilities.formatDate(fecha(dia, '12:00'), TZ, 'dd/MM/yyyy') + ', en la ' + m[2] + '. Ya está en tu calendario.\n\n' + (fuera ? 'OJO: la dirección es de fuera de Cataluña. Pregúntale dónde está el local.\n\n' : '') + datos);
  /* y al cliente, su confirmación. Si el día no puede ser, no: le escribes tú */
  const para = lim_((s.customer_details || {}).email); if (!ojo && para) manda_({to: para, ...confirma_(dia, cena, m[3] || (s.locale === 'en' ? 'en' : 'es'))});
}
const SEM = {es: 'domingo lunes martes miércoles jueves viernes sábado', ca: 'diumenge dilluns dimarts dimecres dijous divendres dissabte', en: 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'};
const MES = {es: 'enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre', ca: 'de gener|de febrer|de març|d’abril|de maig|de juny|de juliol|d’agost|de setembre|d’octubre|de novembre|de desembre', en: 'January February March April May June July August September October November December'};
/* lo que tiene que preparar el cliente. Se cambia aquí, en los tres idiomas */
const PREPARA = {
  es: d2 => 'QUÉ TENER PREPARADO PARA EL DÍA 1\n- La carta actual, con sus precios.\n- Las ventas de los últimos 3 meses. Vale lo que saque tu caja o tu TPV.\n- Las facturas de tus proveedores del último mes.\n- Lo que pagas cada mes: alquiler, sueldos (solo el total), luz, gestoría…\n- El horario del equipo y qué hace cada uno.\n- Las recetas o fichas de tus platos, si las tienes.\n\nSi algo no lo tienes, no pasa nada: lo vemos juntos. No hace falta que me lo mandes por email.\n\nY no le digas a tu equipo que voy. Necesito ver un día normal.\n\nPARA EL DÍA 2: ' + d2.toUpperCase() + '\n- Cuenta con todo el día y con tu equipo. Os enseño a llevar el negocio con la app y hacemos una sesión todos juntos.\n- Un ordenador o una tablet con internet, y una cuenta de Google de la que sepas la contraseña.\n\n',
  ca: d2 => 'QUÈ HAS DE TENIR A PUNT PER AL DIA 1\n- La carta actual, amb els preus.\n- Les vendes dels últims 3 mesos. Val el que tregui la teva caixa o el teu TPV.\n- Les factures dels teus proveïdors de l’últim mes.\n- El que pagues cada mes: lloguer, sous (només el total), llum, gestoria…\n- L’horari de l’equip i què fa cadascú.\n- Les receptes o fitxes dels teus plats, si les tens.\n\nSi alguna cosa no la tens, no passa res: ho veiem junts. No cal que m’ho enviïs per correu.\n\nI no diguis al teu equip que vinc. Necessito veure un dia normal.\n\nPER AL DIA 2: ' + d2.toUpperCase() + '\n- Compta amb tot el dia i amb el teu equip. Us ensenyo a portar el negoci amb l’app i fem una sessió tots junts.\n- Un ordinador o una tauleta amb internet, i un compte de Google del qual sàpigues la contrasenya.\n\n',
  en: d2 => 'WHAT TO HAVE READY FOR DAY 1\n- Your current menu, with prices.\n- Sales for the last 3 months. Whatever your till or POS gives you is fine.\n- Last month’s supplier invoices.\n- What you pay every month: rent, wages (just the total), electricity, accountant…\n- The team’s schedule and what each person does.\n- The recipes or spec sheets for your dishes, if you have them.\n\nIf something’s missing, no problem: we’ll look at it together. No need to email me any of it.\n\nAnd don’t tell your team I’m coming. I need to see a normal day.\n\nFOR DAY 2: ' + d2.toUpperCase() + '\n- Set aside the whole day, with your team. I’ll show you how to run the business with the app and we’ll have a session all together.\n- A computer or tablet with internet, and a Google account whose password you know.\n\n'};
const diaTxt_ = (s, l) => { const d = new Date(s + 'T12:00:00Z'), w = SEM[l].split(' ')[d.getUTCDay()], n = d.getUTCDate(), M = MES[l].split(l === 'ca' ? '|' : ' ')[d.getUTCMonth()]; return l === 'es' ? w + ' ' + n + ' de ' + M : w + ' ' + n + ' ' + M; };
function confirma_(dia, cena, l) {
  const prep = PREPARA[l](diaTxt_(dia2_(dia), l)), d = new Date(dia + 'T12:00:00Z'), w = SEM[l].split(' ')[d.getUTCDay()], n = d.getUTCDate(), M = MES[l].split(l === 'ca' ? '|' : ' ')[d.getUTCMonth()], c = cena ? 1 : 0, k = WEB + '/' + {es: 'condiciones', ca: 'condicions', en: 'terms'}[l] + '#el-pase';
  if (l === 'ca') return {subject: 'El Pase, reservat: ' + w + ' ' + n + ' ' + M, body: 'Reservat. El pla es posa en marxa.\n\nEl teu Dia 1: ' + w + ', ' + n + ' ' + M + ', ' + ['al dinar', 'al sopar'][c] + '.\n\nVindré al teu local com a client misteriós. No sabràs a quina hora arribo. En acabar em presento, seiem i comença El Pase.\n\nHI HAS DE SER. Necessito que aquell dia siguis al teu local durant ' + ['el dinar', 'el sopar'][c] + ' i en acabar. Si no hi ets i no m’has avisat com a mínim 48 hores abans, El Pase s’anul·la i perds l’import íntegre.\n\n' + prep + 'Si necessites canviar el dia, respon a aquest correu. Ho pots fer una vegada, fins a 48 hores abans.\nLes condicions que has acceptat: ' + k + '\n\nMarcos\nGastroGoan'};
  if (l === 'en') return {subject: 'The Pass, booked: ' + w + ' ' + n + ' ' + M, body: 'Booked. The plan gets going.\n\nYour Day 1: ' + w + ' ' + n + ' ' + M + ', ' + ['at lunch', 'at dinner'][c] + '.\n\nI’ll come to your place as a mystery guest. You won’t know what time I arrive. When I finish I introduce myself, we sit down and The Pass begins.\n\nYOU HAVE TO BE THERE. I need you at your place that day during ' + ['lunch', 'dinner'][c] + ' and afterwards. If you’re not there and you haven’t told me at least 48 hours before, The Pass is cancelled and you lose the full amount.\n\n' + prep + 'If you need to change the day, reply to this email. You can do it once, up to 48 hours before.\nThe terms you accepted: ' + k + '\n\nMarcos\nGastroGoan'};
  return {subject: 'El Pase, reservado: ' + w + ' ' + n + ' de ' + M, body: 'Reservado. El plan se pone en marcha.\n\nTu Día 1: ' + w + ', ' + n + ' de ' + M + ', ' + ['en la comida', 'en la cena'][c] + '.\n\nIré a tu local como cliente misterioso. No sabrás a qué hora llego. Al terminar me presento, nos sentamos y empieza El Pase.\n\nTIENES QUE ESTAR. Necesito que ese día estés en tu local durante ' + ['la comida', 'la cena'][c] + ' y al terminar. Si no estás y no me has avisado al menos 48 horas antes, El Pase se anula y pierdes el importe íntegro.\n\n' + prep + 'Si necesitas cambiar el día, responde a este email. Puedes hacerlo una vez, hasta 48 horas antes.\nLas condiciones que has aceptado: ' + k + '\n\nMarcos\nGastroGoan'};
}

/* la App: te avisa al venderse y, si a las 24 horas no ha elegido hora, otra vez */
function appVendida_(s, P) {
  const d = datos_(s), pe = JSON.parse(P.getProperty('SIN_HORA') || '{}'); let q = null; try { q = cita_(s.id); } catch (e) {}
  correo_('App vendida: ' + d.neg, d.txt + '\n\n' + (q ? 'Ya ha elegido hora: ' + q.i + '. Está en tu calendario.' : 'Todavía no ha elegido la hora de su puesta en marcha. Puede hacerlo aquí:\n' + WEB + '/gracias?s=' + s.id) + '\n\nLo que te toca: crear su cuenta y su código en el panel antes de la reunión.');
  if (!q) appCliente_(lim_((s.customer_details || {}).email), (/(?:^|_)(es|ca|en)\b/.exec((s.client_reference_id || '') + ' ') || [0, s.locale === 'en' ? 'en' : 'es'])[1], s.id, null);
  if (!q) { pe[s.id] = Math.floor(Date.now() / 1000); P.setProperty('SIN_HORA', JSON.stringify(pe)); }
}
function sinHora_(P) {
  const pe = JSON.parse(P.getProperty('SIN_HORA') || '{}'), ya = Date.now() / 1000 - 86400; let toca = false;
  for (const id in pe) if (pe[id] < ya) {
    toca = true; delete pe[id]; if (cita_(id)) continue;
    const c = compra_(id); if (c) correo_('Sin hora todavía: ' + c.neg, 'Compró la App hace un día y no ha elegido la hora de su puesta en marcha. Mándale este enlace:\n' + WEB + '/gracias?s=' + id + '\n\n' + c.txt);
  }
  if (toca) P.setProperty('SIN_HORA', JSON.stringify(pe));
}

/* ── se pulsa al montarlo y cada vez que se cambia el programa ── */
function instalar() {
  if (typeof Calendar === 'undefined') throw new Error('Falta un paso: en «Servicios», a la izquierda, pulsa + y añade «Google Calendar API».');
  Calendar.Events.list('primary', {maxResults: 1});
  const r = JSON.parse(doGet().getContent()); if (!r.ok) throw new Error('No he podido leer tu calendario.');
  sesiones_(Math.floor(Date.now() / 1000) - 86400); // si la clave no vale, lo dice aquí
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'apuntarPagos').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('apuntarPagos').timeBased().everyMinutes(5).create();
  console.log('Listo. Días que ahora no se pueden elegir: ' + (Object.keys(r.no).join(', ') || 'ninguno') + '. Huecos para la App en los próximos días: ' + Object.values(huecos_()).reduce((n, l) => n + l.length, 0));
}
