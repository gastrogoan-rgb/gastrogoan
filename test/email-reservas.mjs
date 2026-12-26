// Pruebas estáticas (leen el código fuente con regex, no lo ejecutan) sobre
// reservas, pedidos y varios hallazgos sueltos a lo largo del proyecto —
// nombre del archivo heredado de cuando empezó siendo solo sobre el email de
// confirmación de reservas (7/09/2026: se quitó EmailJS de toda la app,
// sustituido por el seguimiento en vivo + "accede a tu reserva" + aviso por
// WhatsApp/email nativo al cancelar/editar; ver más abajo).
//
// Muchas de estas pruebas son ESTÁTICAS a propósito: el flujo real corre
// dentro del listener de Firebase (initPublicRequestsListener), que solo se
// puede probar de verdad contra el emulador oficial (test/emulador/) — coste
// alto para cambios que siguen al pie de la letra un patrón ya usado y
// verificado en producción.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const core = fs.readFileSync(path.join(raiz, 'js/core.js'), 'utf8');
const app = fs.readFileSync(path.join(raiz, 'js/app.js'), 'utf8');
const tpv = fs.readFileSync(path.join(raiz, 'js/tpv.js'), 'utf8') + fs.readFileSync(path.join(raiz, 'js/tpv-sala.js'), 'utf8');
const menu = fs.readFileSync(path.join(raiz, 'js/menu.js'), 'utf8');
const publica = fs.readFileSync(path.join(raiz, 'reservagastrogoan.html'), 'utf8');
// El análisis de platos del Panel vive desde el 8/11 en js/panel.js (antes en finance.js): se leen los dos.
const finance = fs.readFileSync(path.join(raiz, 'js/finance.js'), 'utf8') + '\n' + fs.readFileSync(path.join(raiz, 'js/panel.js'), 'utf8');
const hr = fs.readFileSync(path.join(raiz, 'js/hr.js'), 'utf8');
const operations = fs.readFileSync(path.join(raiz, 'js/operations.js'), 'utf8');
const idr = fs.readFileSync(path.join(raiz, 'js/idr.js'), 'utf8');
const i18n = fs.readFileSync(path.join(raiz, 'js/i18n.js'), 'utf8');

let fallos = 0;
function caso(nombre, fn){
  try{ const d = fn(); console.log(`✅ ${nombre}${d ? '  → ' + d : ''}`); }
  catch(e){ fallos++; console.error(`❌ ${nombre}\n   ${e.message}`); }
}










caso('El aviso de antelación vs. horario solo mira la antelación de PEDIDOS, no la de reservas', () => {
  // 5/09/2026: el dueño reportó que el aviso "la antelación es mayor que el
  // horario de Martes" salía SIEMPRE que guardaba cualquier cosa en Mi
  // Negocio. Causa: se comparaba Math.max(antelación reservas, antelación
  // pedidos) contra el horario de un solo día — pero la antelación de
  // reservas se mide en DÍAS (2 días = 2880 min es una política normal) y
  // no tiene relación con cuánto dura un turno suelto; solo la de PEDIDOS
  // (que se cumple el mismo día) tiene sentido compararla así.
  const m = app.match(/DB\.business\.horario, [^)]*\);\s*\n\s*saveDB\(\);/);
  assert.ok(m, 'no se encontró la llamada a leadTimeVsHorarioWarning justo antes de saveDB() en la función de guardado de Mi Negocio');
  assert.ok(m[0].includes('leadTimeMinPedidos') && !m[0].includes('leadTimeMinReservas') && !m[0].includes('Math.max'),
    'sigue comparando con la antelación de reservas (o con el máximo de las dos) — el aviso volverá a saltar siempre con una antelación de reservas de varios días');
});

caso('La señal de reserva se puede pedir solo a partir de un número de personas (0 = siempre)', () => {
  assert.ok(publica.includes('function depositAppliesForPeople'), 'no se encontró depositAppliesForPeople en reservagastrogoan.html');
  const m = publica.match(/function depositAppliesForPeople\(people\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se pudo aislar el cuerpo de depositAppliesForPeople');
  assert.ok(m[0].includes('depositMinPeople'), 'no lee el umbral de personas (depositMinPeople)');
  assert.ok(publica.includes('depositAppliesForPeople(people)') && !publica.includes('!!(DB.business||{}).requireDeposit && pagoOnlineActivo'),
    'submitReserva sigue exigiendo la señal a TODAS las reservas sin mirar el umbral de personas');
  assert.ok(/oninput="[^"]*updateDepositNoticeUi\(\)/.test(publica),
    'el aviso de señal y el texto del botón no se actualizan al cambiar el número de personas, sin recargar la página');
});

caso('printTicket no imprime hasta que las imágenes (el QR) están listas — antes salía en blanco', () => {
  const m = tpv.match(/function printTicket\(sale, opts=\{\}\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró printTicket');
  assert.ok(!/win\.print\(\);\s*\n\}/.test(m[0]),
    'printTicket sigue llamando a win.print() justo después de escribir el HTML, antes de que carguen las imágenes');
  // Desde el 12/11 el QR se dibuja en la propia app (data:image, sin servicio externo) y toda impresión espera a imágenes y fuentes (ggEsperarYImprimir).
  assert.ok(/ggEsperarYImprimir|imprimirRollo|printViaBrowser|window\.onload=function\(\)\{window\.print\(\);\}/.test(m[0]),
    'printTicket no espera a que carguen las imágenes antes de imprimir');
});

caso('El tutorial de Netlify solo se enseña fuera de *.gastrogoan.com (autoalojado), y se despliega junto a index.html', () => {
  // Reportado: el enlace "tutorial-netlify.html" dentro de Mi Negocio
  // llevaba de vuelta a la propia app. Causa doble: (1) el archivo nunca se
  // copiaba a dist/ ni a deploy/app/public/, así que en app.gastrogoan.com
  // daba 404 y el comodín de la SPA devolvía la app; (2) ese aviso es del
  // modelo antiguo de autoalojamiento (el Kit descargable) y no pinta nada
  // en la app alojada por GastroGoan, donde no hay nada que subir a ningún
  // sitio.
  assert.ok(core.includes('function esKitAutoAlojado'), 'no se encontró esKitAutoAlojado en core.js');
  const m = core.match(/function renderOnlineCard\(\)\{[\s\S]*?\n\}\n/);
  assert.ok(m, 'no se encontró renderOnlineCard');
  assert.ok(/esKitAutoAlojado\(\)\s*\?\s*`\s*<details/.test(m[0]),
    'el aviso de alojamiento (con el enlace a tutorial-netlify.html) sigue mostrándose siempre, no solo cuando la app está autoalojada');

  const build = fs.readFileSync(path.join(raiz, 'build.sh'), 'utf8');
  assert.ok(build.includes('cp tutorial-netlify.html dist/tutorial-netlify.html'),
    'build.sh no copia tutorial-netlify.html a dist/ — en cualquier sitio autoalojado que sí lo enseñe, el enlace seguiría dando 404');
  const deployScript = fs.readFileSync(path.join(raiz, 'deploy/actualizar.sh'), 'utf8');
  assert.ok(deployScript.includes('tutorial-netlify.html'),
    'deploy/actualizar.sh no copia tutorial-netlify.html junto al resto de index.html');
});

caso('"Platos más vendidos" del Panel de Control ordena por UNIDADES, no por dinero facturado', () => {
  // Reportado: "análisis de ventas" y "análisis de platos" (la misma
  // pantalla, Panel de Control) parecían dar información distinta. Causa:
  // la tabla "Platos más vendidos" sumaba price*qty (dinero) y ordenaba por
  // ESO — un plato vendido UNA vez a 50€ salía por delante de uno vendido
  // 100 veces a 2€, que es justo el que cualquiera llamaría "más vendido".
  // Encima la tabla solo mostraba el importe, nunca las unidades, así que
  // no había forma de comprobarlo a simple vista.
  // Desde el 8/11 el ranking vive en js/panel.js (dpAnalisisPintar): prod = unidades por plato, top = orden por unidades.
  const m = finance.match(/const prod = \{\}, marg = \{\};[\s\S]*?const top = Object\.values\(prod\)[^;]*;/);
  assert.ok(m, 'no se encontró el cálculo prod/top en js/panel.js');
  assert.ok(m[0].includes('.units += q') && m[0].includes('b.units - a.units'),
    'top sigue sin sumar/ordenar por unidades (it.qty) — puede seguir ordenando por dinero facturado');
});

caso('"Platos más vendidos" del Panel de Control agrupa por receta, no por el texto del nombre (evita el "Salmón"/"Salmon" duplicado)', () => {
  // El dueño vio el mismo plato salir DOS VECES en el ranking del Panel de
  // Control ("Salmón" y "Salmon"). Causa: se agrupaba por it.name a secas;
  // en cuanto una venta antigua o un renombrado del plato guardó el nombre
  // de otra forma, se contaba como un plato distinto. "Análisis de Platos"
  // (platosStats, js/hr.js) ya agrupaba por recipeId con el nombre como
  // fallback — mismo criterio aquí para que los dos paneles coincidan sobre
  // los mismos datos.
  const m = finance.match(/const dishKey = it => [^;]*;[\s\S]*?const topM = Object\.values\(marg\)[\s\S]*?;/);
  assert.ok(m, 'no se encontró dishKey/prod/marg en js/panel.js');
  assert.ok(m[0].includes("it.recipeId ? ('r' + it.recipeId) : ('m' + (it.name || ''))"),
    'dishKey no agrupa por recipeId cuando existe — puede seguir separando el mismo plato por una diferencia de texto en el nombre');
  assert.ok((m[0].match(/dishKey\(it\)/g)||[]).length >= 1,
    'prod/marg no usan dishKey — alguno de los dos sigue agrupando por el nombre a secas');
});

caso('"Análisis de Platos" arranca en "Últimos 30 días", la misma ventana que "Análisis de ventas" del Panel de Control', () => {
  // El dueño veía cifras distintas entre los dos paneles con solo abrir la
  // pantalla: "Análisis de ventas" mira siempre los últimos 30 días,
  // "Análisis de Platos" arrancaba en "Este mes" (del día 1 a hoy) — dos
  // ventanas de tiempo distintas mirando la MISMA tabla de ventas. Ahora
  // los dos arrancan con la misma ventana móvil de 30 días.
  assert.ok(hr.includes("let platosPeriod = '30dias'"), 'el periodo por defecto de Análisis de Platos ya no es "últimos 30 días"');
  const m = hr.match(/function getPlatosRange\(\)\{[\s\S]*?\n  \}/);
  assert.ok(m, 'no se encontró getPlatosRange');
  assert.ok(m[0].includes("platosPeriod === '30dias'") && m[0].includes('29*86400000'),
    'getPlatosRange no calcula "30dias" con la misma ventana de 29 días atrás + hoy que usa renderDashboard (js/finance.js)');
});

caso('Punto de Equilibrio: "Usar datos reales" siembra el ticket medio SIN IVA, no el bruto', () => {
  // El food cost objetivo del Punto de Equilibrio se compara siempre contra
  // ingresos SIN IVA (mismo criterio que renderVariables: tvNeto/facNeta).
  // peUseRealData rellenaba el ticket medio con sale.total (CON IVA):
  // el margen de contribución salía inflado y el punto de equilibrio
  // necesario, infravalorado en más de un 10% con IVA del 21% — un negocio
  // por debajo del equilibrio real podía ver el semáforo en verde.
  const m = hr.match(/function peUseRealData\(\)\{[\s\S]*?\n  \}/);
  assert.ok(m, 'no se encontró peUseRealData');
  assert.ok(!/const total = sales\.reduce\(\(s,x\)=>s\+parseFloat\(x\.total\|\|0\)\)/.test(m[0]),
    'sigue sumando x.total (bruto) directamente para el ticket medio');
  assert.ok(m[0].includes('rate/100') && m[0].includes('avgTicket = totalNeto/cubiertos'),
    'peUseRealData no calcula el ticket medio quitando el IVA de cada línea');
});

caso('Análisis de Platos: el margen por plato se calcula SIN IVA y con el descuento de la venta aplicado (hallazgo de Codex)', () => {
  // Mismo bug que ya se corrigió en recipeFoodCostPct y en el "Top margen
  // bruto" del Dashboard: platosStats calculaba el margen restando el coste
  // (siempre neto) del importe CON IVA de la línea, y encima sin aplicar el
  // descuento de la venta — un plato con IVA alto y vendido con descuento
  // podía aparecer rentable cuando su margen real era mucho menor, o incluso
  // negativo.
  const m = hr.match(/function platosStats\(\)\{[\s\S]*?\n  \}/);
  assert.ok(m, 'no se encontró platosStats');
  assert.ok(m[0].includes('descPct') && m[0].includes('1 - descPct/100'),
    'platosStats no aplica el descuento de la venta a la línea del plato');
  assert.ok(m[0].includes('revenueNeto') && m[0].includes('lineRevenue / (1 + rate/100)'),
    'platosStats no calcula un ingreso SIN IVA por línea');
  assert.ok(/margin = cost!=null \? it\.revenueNeto - cost/.test(m[0]),
    'el margen sigue restando el coste del ingreso CON IVA, no del ingreso neto');
});

caso('La venta de liquidación de una plataforma recibe cierreId, no se duplica en el siguiente cierre (hallazgo de Codex)', () => {
  // registerPlatformSettlementSale se llamaba ANTES de que existiera
  // closure.id, así que la venta agregada de Glovo/Uber Eats/etc. nunca
  // recibía cierreId — getSalesForClosure() la volvía a coger entera en el
  // SIGUIENTE cierre de caja del mismo día, duplicando su importe.
  // 3/12 (GG-059): el cuerpo del cierre pasó a performCashClosureConCandado (performCashClosure solo toma y suelta el candado).
  const m = operations.match(/function performCashClosureConCandado\(lock\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró el cuerpo del cierre de caja');
  assert.ok(m[0].includes('platformSaleObjs.push(r.sale)'),
    'no se guarda la referencia a la venta de liquidación creada');
  assert.ok(m[0].includes('platformSaleObjs.forEach(s => { s.cierreId = closure.id; })'),
    'la venta de liquidación de plataforma no recibe cierreId — se duplicará en el próximo cierre');
});

caso('Un pedido online que reserva franja y luego se rechaza (zona fuera de cobertura, cambio insuficiente) libera esa franja (hallazgo de Codex)', () => {
  // reservePedidoSlotAtomic ocupaba la franja ANTES de las comprobaciones de
  // zona de reparto y de cambio suficiente. Si cualquiera de las dos
  // rechazaba el pedido, la función salía con un `return` sin liberar la
  // franja — un hueco real quedaba "lleno" para el resto del servicio sin
  // ningún pedido detrás, hasta que el negocio volviera a sincronizar.
  assert.ok(publica.includes('function releasePedidoSlot('), 'no se encontró releasePedidoSlot');
  const m = publica.match(/if\(zoneRestricted\)\{[\s\S]*?\n  \}/);
  assert.ok(m, 'no se encontró el bloque de comprobación de zona');
  // 25/12: lo apartado (franja, mesa, aforo) se apunta en `apartadoAhora` y se suelta todo junto; que la franja se apunta ahí es lo que lo hace valer.
  assert.ok(/apartadoAhora = \[\(\) => releasePedidoSlot\(date, slot\)\]/.test(publica) && /function soltarLoApartado\(\)\{[^\n]*l\.forEach\(f => \{ try\{ const p = f\(\)/.test(publica), 'la franja no se apunta para soltarla');
  assert.ok(m[0].includes('soltarLoApartado()'),
    'el fallo de zona de reparto no libera la franja ya reservada');
  const m2 = publica.match(/if\(isNaN\(pagaCon\) \|\| pagaCon < total\)\{[\s\S]*?\n\s*\}/);
  assert.ok(m2, 'no se encontró la validación de "paga con"');
  assert.ok(m2[0].includes('soltarLoApartado()'),
    'el fallo de cambio insuficiente no libera la franja ya reservada');
});

caso('La clave y la cuota del I+D son por SLOT, no solo por dispositivo (hallazgo de Codex)', () => {
  // Un dueño con varios negocios en la misma tablet (o una tablet que pasa
  // de un negocio a otro) compartía sin querer la clave del proveedor de IA
  // y la cuota de 500 llamadas/día, porque las dos vivían en una clave FIJA
  // de localStorage ('gastrogoan_idr_key'/'gastrogoan_idr_gasto'), igual
  // para cualquier slot activo. Ahora incorporan ACTIVE_SLOT, mismo
  // criterio que slotLicenseKey (js/core.js).
  assert.ok(idr.includes("function idrKeyLS()") && idr.includes("ACTIVE_SLOT === 'default' ? 'gastrogoan_idr_key' : 'gastrogoan_idr_key_' + ACTIVE_SLOT"),
    'la clave de IA no está aislada por slot');
  assert.ok(idr.includes("function idrGastoLS()") && idr.includes("ACTIVE_SLOT === 'default' ? 'gastrogoan_idr_gasto' : 'gastrogoan_idr_gasto_' + ACTIVE_SLOT"),
    'la cuota diaria de IA no está aislada por slot');
  assert.ok(!/\bIDR_KEY_LS\b/.test(idr) && !/\bIDR_GASTO_LS\b/.test(idr),
    'queda algún uso de la clave fija sin aislar por slot');
});

caso('downloadJSON devuelve la promesa de guardarArchivo (hallazgo de Codex sobre js/app.js)', () => {
  // Sin el `return`, quien hace `await downloadJSON(...)` (el archivado, que
  // BORRA después) recibía `undefined` al instante en vez del rechazo real
  // de una hoja de compartir cancelada en iPad.
  const m = app.match(/function downloadJSON\(obj, filename\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró downloadJSON');
  assert.ok(m[0].includes('return guardarArchivo('), 'downloadJSON no devuelve la promesa de guardarArchivo');
});

caso('downloadFullBackup solo marca la copia como hecha si downloadJSON no falla/cancela', () => {
  const m = app.match(/async function downloadFullBackup\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró downloadFullBackup (¿sigue sin ser async?)');
  assert.ok(m[0].includes('try{') && m[0].includes('await downloadJSON') && m[0].includes('catch(e){'),
    'downloadFullBackup no espera ni comprueba el resultado de downloadJSON');
  const idxCatchClose = m[0].indexOf("}catch(e){\n    showToast(t('msg.backupFailedNoDelete'), 6000);\n    return;\n  }");
  const idxAssignLastBackupAt = m[0].indexOf('DB.business.lastBackupAt = ');
  assert.ok(idxCatchClose !== -1 && idxAssignLastBackupAt > idxCatchClose, 'DB.business.lastBackupAt se asigna antes de comprobar si la descarga funcionó');
});

caso('El archivado borra por los IDs exportados, no re-filtrando DB por fecha (evita borrar lo que llegó después de exportar)', () => {
  const m = app.match(/async function archiveOldData\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró archiveOldData');
  assert.ok(m[0].includes('const salesIds = new Set(sales.map(s => s.id))'), 'no se capturan los IDs de ventas exportados');
  assert.ok(m[0].includes('DB.sales = DB.sales.filter(s => !salesIds.has(s.id))'),
    'el borrado de ventas sigue re-aplicando el filtro de fecha en vez de borrar por ID exportado');
  assert.ok(m[0].includes('DB.reservations = DB.reservations.filter(r => !reservationIds.has(r.id))'), 'igual para reservas');
  assert.ok(m[0].includes('DB.cashClosures = DB.cashClosures.filter(c => !cashClosureIds.has(c.id))'), 'igual para cierres de caja');
});

caso('Borrar una mesa vuelve a comprobar la comanda justo antes de borrarla (no la versión de antes del confirmModal)', () => {
  // Dos dispositivos: uno añade un plato a la mesa mientras el otro confirma
  // borrarla. Sin re-consultar, se borraba la comanda YA ACTUAL (con el
  // plato nuevo) usando una referencia capturada antes de esperar.
  const m = app.match(/async function deleteTableFromConfig\(id\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró deleteTableFromConfig');
  assert.ok(m[0].includes('const ordenActual = DB.tpvOrders.find(o => o.id === order.id)'),
    'no se vuelve a consultar la comanda actual justo antes de borrarla');
});

caso('"Guardar todo" no pisa los tipos de servicio leyéndolos otra vez del DOM (evita revertir un cambio sincronizado)', () => {
  const m = app.match(/async function saveBusiness\(silent\)\{[\s\S]*?\n\}\n\n\/\/ Compara/);
  assert.ok(m, 'no se encontró saveBusiness completo');
  assert.ok(!m[0].includes("el('mn-serv-mesa').checked"),
    'saveBusiness sigue leyendo los checkboxes de tipos de servicio del DOM: puede revertir un cambio remoto reciente');
});

caso('El horario NO se puede guardar en silencio cuando el propio horario es lo que acaba de cambiar', () => {
  // saveBusiness(true) (silente) se salta la confirmación de horario
  // inválido a propósito para no interrumpir por campos ajenos — pero eso
  // incluía los propios campos de horario, que nunca llegaban a bloquear
  // nada por mucho que el cierre quedara antes que la apertura.
  assert.ok(!/id="\$\{prefix\}-ini"[^>]*onchange="saveBusiness\(true\)"/.test(app) && !app.includes('${prefix}-ini" class="mn-horario-time" value="${escapeHtml(tramo.ini||\'\')}" style="padding:3px 5px;font-size:12.5px;width:auto;min-height:auto" onchange="saveBusiness(true)"'),
    'el campo de hora de inicio del horario sigue guardando en silencio');
  const m = app.match(/function toggleHorarioDia\(i\)\{[\s\S]*?\n\}/);
  assert.ok(m && !m[0].includes('saveBusiness(true)') && m[0].includes('saveBusiness()'),
    'toggleHorarioDia sigue guardando el horario en silencio');
  const m2 = app.match(/function toggleHorarioModo\(i\)\{[\s\S]*?\n\}/);
  assert.ok(m2 && !m2[0].includes('saveBusiness(true)') && m2[0].includes('saveBusiness()'),
    'toggleHorarioModo sigue guardando el horario en silencio');
});

caso('El IVA general del ticket rechaza valores negativos o mayores de 100 (evita una división por cero en el desglose fiscal)', () => {
  const m = app.match(/function saveTicketConfig\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró saveTicketConfig');
  assert.ok(m[0].includes('isFinite(ivaPct)') && m[0].includes('ivaPct < 0') && m[0].includes('ivaPct > 100'),
    'saveTicketConfig no valida el rango del IVA antes de guardarlo');
  assert.ok(m[0].includes('return;'), 'saveTicketConfig no rechaza el guardado con un IVA inválido');
});

caso('Borrar una zona completa vuelve a comprobar sus mesas justo antes de borrarlas (mismo patrón que la mesa suelta)', () => {
  // Mismo hallazgo que deleteTableFromConfig, encontrado en una segunda
  // pasada de la auditoría buscando el mismo patrón: la lista de mesas se
  // capturaba antes del confirmModal, y al borrar se volvía a filtrar DB.tables
  // por zona en vez de por los IDs concretos ya comprobados — una mesa nueva
  // llegada por sincronización durante la espera se borraba sin haberse
  // mostrado ni comprobado, y una reserva podía quedar apuntando a ella.
  const m = app.match(/async function deleteZonaCompleta\(zona\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró deleteZonaCompleta');
  assert.ok(m[0].includes('const tablesNow = DB.tables.filter(tb => tb.zona === zona)'),
    'no se vuelve a consultar las mesas de la zona justo antes de borrar');
  assert.ok(m[0].includes('clearDanglingTableRefs(tablesNow.map(tb => tb.id))'),
    'la limpieza de referencias sigue usando la lista capturada antes de confirmar, no la actual');
});

caso('Desactivar el pago online no se da por hecho si el Worker rechaza la petición (hallazgo de Codex sobre conexiones externas)', () => {
  const m = core.match(/async function desconectarStripe\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró desconectarStripe');
  assert.ok(m[0].includes('if(!res.ok || data.error)'),
    'desconectarStripe no comprueba res.ok — puede mostrarse como desactivado aunque el Worker haya fallado');
  const idxCheck = m[0].indexOf('if(!res.ok || data.error)');
  const idxLimpieza = m[0].indexOf('pagoOnlineActivo = false');
  assert.ok(idxLimpieza > idxCheck, 'se marca como desactivado antes de comprobar si el Worker confirmó la desactivación');
});



caso('El guardado local se espera ANTES de borrar la solicitud pública de Firebase, y SOLO se borra si salió bien (evita perder un pedido/reserva; GG-057)', () => {
  // La forma del código cambió en la tanda A2: antes `await saveDB();` y ya; ahora se mira el resultado (saveDB devuelve false si falló).
  const m = core.match(/reqRef\.child\('_claimedAt'\)\.transaction[\s\S]*?showToast\(t\('msg\.solicitudFallida'\)\);\n      \}\);/);
  assert.ok(m, 'no se encontró el manejador de reclamación de solicitudes públicas');
  assert.ok(m[0].includes('.then(async claimResult') , 'el manejador ya no es async: no puede esperar el guardado');
  assert.ok(/await saveDB\(\)/.test(m[0]), 'el guardado local no se espera antes de borrar la solicitud de la nube');
  const idxAwait = m[0].indexOf('await saveDB()');
  const idxRemove = m[0].indexOf('reqRef.remove();');
  assert.ok(idxAwait !== -1 && idxRemove > idxAwait, 'reqRef.remove() sigue pudiendo ejecutarse antes de que el guardado local termine');
  const idxFalse = m[0].indexOf('guardadoOk === false', idxAwait);
  assert.ok(idxFalse !== -1 && idxFalse < idxRemove, 'no se comprueba el resultado del guardado antes de borrar la solicitud');
  const tramo = m[0].slice(idxFalse, idxRemove);
  assert.ok(/return;/.test(tramo), 'si el guardado falló, el manejador debe salir SIN borrar la solicitud');
  assert.ok(m[0].includes('msg.solicitudFallida'), 'un fallo al procesar la solicitud debe avisar al dueño');
});

caso('El cuaderno de I+D se fusiona igual en la carga inicial completa que en la sincronización en caliente (hallazgo de Codex)', () => {
  // mergeRemoteIntoLocal (arranque) le faltaba el mismo tratamiento que
  // applyRemoteBlock (listener incremental) ya tenía: sin él, abrir la app
  // sustituía el cuaderno de IA entero por el de la nube, perdiendo una
  // prueba local sin subir o una respuesta que llegara a mitad de conversación.
  const m = core.match(/function mergeRemoteIntoLocal\(val\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró mergeRemoteIntoLocal');
  assert.ok(m[0].includes("if(key === 'idr' && DB[key] && typeof value === 'object')"),
    'a la carga inicial completa le sigue faltando el tratamiento especial de idr');
  assert.ok(m[0].includes('mergeBloqueConListas(key, DB[key], value,') && /idr: \['creaciones', 'carpetas'\]/.test(core) && m[0].includes('fusionarCreacionIdr(local, c)'),
    'falta fusionar las creaciones de IDR por id y por conversación, no solo por documento completo');
});

caso('La propina de un autopedido de mesa pagado online no cuenta como cobrada hasta que el banco confirma (hallazgo de Codex)', () => {
  // 3/12 (GG-032): el QR antiguo ?mesa= ya no se acepta, así que ya no hay otro sitio que cree propinas pendientes (el autopedido por token no las usa).
  // Lo que importa sigue siendo que una propina pendiente que EXISTA (de una comanda abierta antes) no cuente como cobrada hasta que el banco confirme.
  assert.ok(!/order\.propinaPagadaOnline = \(order\.propinaPagadaOnline\|\|0\) \+ req\.propina/.test(core),
    'una propina de autopedido pagado online se suma a propinaPagadaOnline en cuanto llega la solicitud, antes de que el banco confirme nada');
  // Desde el 30/09 la confirmación vive en aplicarPagoConfirmado (la usan
  // el buzón y la consulta a la plataforma).
  const m = core.match(/function aplicarPagoConfirmado\(req\)\{[\s\S]*?\n\}/);
  assert.ok(m && m[0].includes('o.propinasPendientes.find(p => p.ref === req.orderRef)'), 'no se encontró el reclamo de propinas pendientes en pago_confirmado');
  assert.ok(m[0].includes('o.propinaPagadaOnline = (o.propinaPagadaOnline||0) + pendiente.importe'),
    'pago_confirmado no mueve la propina pendiente a propinaPagadaOnline al confirmarse el pago');
});

caso('El listener de conexión de la nube no se duplica en cada reconexión (hallazgo de Codex)', () => {
  assert.ok(core.includes('let infoConnectedListenerAttached = false;'), 'no se encontró el flag de listener único');
  const m = core.match(/if\(!infoConnectedListenerAttached\)\{[\s\S]*?'\.info\/connected'\)\.on\('value'/);
  assert.ok(m, 'el listener de .info/connected ya no está protegido por el flag');
});

caso('Los reintentos de subida a la nube crecen con backoff exponencial, no cada 15s fijos (hallazgo de Codex)', () => {
  const m = core.match(/function scheduleCloudSyncRetry\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró scheduleCloudSyncRetry');
  assert.ok(m[0].includes('cloudSyncRetryAttempt++') && m[0].includes('Math.pow(2, cloudSyncRetryAttempt - 1)'),
    'los reintentos de subida siguen siendo cada 15s fijos, sin backoff — machacan la nube sin parar si el permiso está denegado de forma permanente');
  assert.ok(core.includes('cloudSyncRetryAttempt = 0; // subida buena'),
    'el contador de reintentos no se resetea tras una subida buena');
});

caso('Dividir cuenta a partes iguales o por artículos incluye la propina ya pagada online, no solo la de caja (hallazgo de Codex)', () => {
  const m = tpv.match(/function generateEqualSplit\(orderId\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró generateEqualSplit');
  assert.ok(m[0].includes("(order.propina || 0) + (order.propinaPagadaOnline || 0)"),
    'generateEqualSplit no suma propinaPagadaOnline al total a repartir — esa propina desaparece de la cuenta al dividir');
  const m2 = tpv.match(/function generateItemsSplit\(orderId\)\{[\s\S]*?\n\}/);
  assert.ok(m2, 'no se encontró generateItemsSplit');
  assert.ok(m2[0].includes("const propina = (order.propina || 0) + (order.propinaPagadaOnline || 0)"),
    'generateItemsSplit no suma propinaPagadaOnline al total a repartir');
});

caso('Dos instancias de menú distintas no comparten línea aunque elijan la misma opción (hallazgo de Codex)', () => {
  const m = tpv.match(/const existing = order\.items\.find\(l =>[\s\S]*?\);/);
  assert.ok(m, 'no se encontró la búsqueda de línea existente al añadir un menú');
  assert.ok(m[0].includes('l.menuInstanceId === menuInstanceId'),
    'la fusión de líneas de menú no comprueba menuInstanceId — dos instancias distintas con la misma opción se funden en una sola línea, descuadrando el stock de menús al marchar');
});

// Cambió a propósito el 30/09: antes era solo un aviso, porque el importe lo
// decidía el navegador y los precios del pedido también, así que un pedido
// de 12 € pagado con 0,01 € «cuadraba». Ahora el precio lo pone la carta del
// negocio y lo pagado es lo que confirma el banco: si falta dinero, no se da
// por pagado. El caso de verdad lo prueba test/pagos-app.mjs.
caso('Un pago con tarjeta con importe distinto se avisa, y si falta dinero NO se da por pagado (hallazgo de Codex, endurecido el 30/09)', () => {
  const m = core.match(/function aplicarPagoConfirmado\(req\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró la comprobación de importe del pago online en el manejador de pago_confirmado');
  const bloque = m[0];
  assert.ok(bloque.includes('orderTotal(order)'), 'el importe esperado no se calcula a partir de orderTotal(order)');
  assert.ok(bloque.includes('Math.abs(importeConfirmado - importeEsperado) > 0.02'), 'falta el margen de tolerancia');
  assert.ok(bloque.includes('DB.paymentAmountMismatches'), 'los desajustes de importe no quedan anotados');
  assert.ok(bloque.includes("notifyDesktop(t('notif.paymentMismatchTitle')"), 'un desajuste de importe no avisa al hostelero');
  assert.ok(bloque.includes('if(importeConfirmado + 0.02 < importeEsperado)'), 'pagar de menos sigue dando el pedido por pagado');
  const apariciones = (i18n.match(/'notif\.paymentMismatchTitle'/g) || []).length;
  assert.equal(apariciones, 3, 'falta la traducción del aviso de importe no coincidente en alguno de los tres idiomas');
});

caso('La web pública recibe la zona de reparto y el coste de envío del negocio (hallazgo real, probado con un pedido de verdad)', () => {
  const m = core.match(/const CAMPOS_PUBLICOS_DEL_NEGOCIO = \[[\s\S]*?\];/);
  assert.ok(m, 'no se encontró CAMPOS_PUBLICOS_DEL_NEGOCIO');
  assert.ok(m[0].includes("'pedidos'"),
    'sin "pedidos" en la lista blanca del espejo público, reservagastrogoan.html siempre ve `p = {}`: acepta CUALQUIER código postal sin avisar y nunca cobra el envío a domicilio, aunque el negocio los tenga configurados. Se detectó pidiendo de verdad con un CP fuera de la zona configurada.');
});



caso('El código postal avisa al momento si entra o no en la zona de reparto, sin esperar a enviar el pedido', () => {
  const m = publica.match(/function checkCpLive\(\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró checkCpLive');
  assert.ok(m[0].includes("cpList.includes(cp)"), 'no comprueba el código postal contra cpList al momento');
  assert.ok(m[0].includes("t('cp.fueraDeZona').replace('${lista}', cpList.join(', '))"),
    'si el código postal no entra, debe decir qué códigos SÍ se aceptan, no solo que este no vale');
  assert.ok(publica.includes('oninput="checkCpLive()'), 'el campo de código postal no dispara la comprobación al escribir');
});


caso('El cliente puede guardarse/enviarse el enlace de seguimiento sin depender del email', () => {
  const m = publica.match(/function shareTrackUrl\(url, isReserva, btnEl\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró shareTrackUrl');
  assert.ok(m[0].includes('navigator.share'), 'debe usar el panel nativo de compartir cuando está disponible (móvil: ahí aparece WhatsApp solo, sin integrar nada)');
  assert.ok(m[0].includes('navigator.clipboard') && m[0].includes('prompt('), 'en escritorio (sin panel nativo) debe poder copiarse, con un último recurso manual si el portapapeles falla');
  assert.ok(publica.includes("onclick=\"shareTrackUrl(") && publica.includes("t('success.shareLink')"),
    'el botón de compartir no está enganchado a la pantalla de éxito del pedido/reserva');
});

caso('Una mesa nunca es más pequeña que el grupo que reserva (se quitó el margen por abajo)', () => {
  assert.ok(!/plazas \|\| 0\) \+ RESERVATION_TABLE_MARGIN >=/.test(core), 'js/core.js todavía deja emparejar una mesa más pequeña que el grupo (margen por abajo)');
  assert.ok(!/tb\.plazas \+ RESERVATION_TABLE_MARGIN >= people/.test(publica), 'reservagastrogoan.html todavía deja emparejar una mesa más pequeña que el grupo (margen por abajo)');
  assert.ok(/plazas >= people && plazas <= people \+ MESA_MARGEN_PLAZAS/.test(publica), 'la web ya no exige mesa de N a N+2 plazas');
  assert.ok(/plazas >= n && plazas <= n \+ MESA_MARGEN_PLAZAS/.test(core), 'la app ya no exige mesa de N a N+2 plazas');
  assert.ok(publica.includes('function motivoSinReservaOnline') && publica.includes('avisoGrupoHtml'), 'falta el aviso de grupo (llamar o escribir) en la web');
  const apariciones = (core.match(/const AUTO_CONFIRM_MARGIN = 2;/g) || []).length;
  assert.equal(apariciones, 2, 'el margen superior (mesa demasiado grande para autoconfirmar sola) debe estar en los dos sitios: crear reserva y auto-editarla');
});

// Cambió a propósito el 1/10 (decisión del dueño): si el grupo cabe en una
// mesa libre, se confirma solo aunque la mesa sea más grande. Antes 3
// personas en una mesa de 6 quedaban pendientes, igual que 25 sin mesa.
caso('Una reserva que cabe en una mesa libre se confirma sola, aunque la mesa sea más grande', () => {
  assert.ok(!/mesaSobredimensionada = true/.test(core), 'vuelve a dejar pendiente una reserva por tener la mesa «demasiado grande»');
  assert.ok(core.includes('!exigeConfirmacionManual) ? \'confirmada\' : \'pendiente\''), 'el estado de la reserva no tiene en cuenta si hace falta confirmación manual');
});

caso('Pedidos online (1/10): entran solos, el cliente ve «listo» al tocar el grupo en cocina, y para llevar no hay «recogido»', () => {
  assert.ok(tpv.includes('if(anyMismatch && order.pagado && !auto)'), 'un pedido pagado con algún desajuste vuelve a quedarse sin aceptar en automático');
  // El camino de guardar y publicar vive en avanzarLineasCocina (lo comparten el botón del ticket y el del modo caos).
  assert.ok(/function cycleGroupEstado[\s\S]*?avanzarLineasCocina\(/.test(tpv), 'cycleGroupEstado ya no pasa por avanzarLineasCocina');
  const m = tpv.match(/function avanzarLineasCocina[\s\S]*?\n\}/);
  assert.ok(m && m[0].includes('syncOrderStatusForPublic(order)'), 'avanzar un grupo en cocina no publica el estado al cliente');
  assert.ok(publica.includes("if(!esDelivery && status === 'entregado') status = 'listo';"), 'el seguimiento de un pedido para llevar vuelve a tener el paso «recogido»');
});

caso('Al volver de Stripe hay un aviso: ni éxito ni «sigue en revisión» se quedaban mudos (1/10)', () => {
  // Hallazgo real: volver antes mandaba a la URL pelada (#home), sin ningún
  // rastro de Stripe por ningún lado — el dueño no sabía si había ido bien.
  assert.ok(core.includes("const volver = location.origin + location.pathname + '#minegocio';"), 'la vuelta de Stripe ya no lleva a Mi Negocio');
  assert.ok(core.includes("localStorage.setItem(STRIPE_VUELTA_LS, '1')"), 'no se marca que se va a Stripe, para avisar a la vuelta');
  assert.ok(core.includes('if(data.conectado && data.activo) showToast(t(\'mn.pago.vueltaOk\'))'), 'no se avisa al volver con la cuenta ya activa');
  assert.ok(core.includes('else if(data.conectado) showToast(t(\'mn.pago.vueltaPendiente\'))'), 'no se avisa al volver con la cuenta todavía en revisión');
});

caso('El idioma se puede cambiar en la pantalla de seguimiento y en la de gestionar reserva', () => {
  // Hallazgo real: esas dos pantallas no pasan por currentTab/renderTabContent
  // (tienen su propio listener en vivo), así que setLang() cambiaba el botón
  // de color pero no repintaba NADA del texto de debajo — un cliente que
  // llegaba directo a su enlace de seguimiento se quedaba atascado en el
  // idioma con el que cargó la página la primera vez.
  assert.ok(publica.includes('let lastTrackStatusData = null;'), 'falta guardar el último estado del pedido para poder repintarlo');
  assert.ok(publica.includes('lastTrackStatusData = data;'), 'renderTrackStatus no guarda el último dato recibido');
  const fn = publica.match(/function setLang\(lang\)\{[\s\S]*?\n\}/);
  assert.ok(fn, 'no se encontró setLang');
  assert.ok(fn[0].includes('renderTrackStatus(lastTrackStatusData)'), 'cambiar de idioma no repinta la pantalla de seguimiento del pedido');
  assert.ok(fn[0].includes('renderReservationStatus(lastResStatusData)'), 'cambiar de idioma no repinta la pantalla de gestionar reserva');
});

caso('Un plato manual (sin receta) se puede editar el precio después de crearlo, no solo al nacer', () => {
  // Hallazgo real: un plato sin receta vinculada (una bebida suelta, un
  // plato sin escandallar) se podía crear con un precio, pero no había
  // NINGÚN sitio donde cambiárselo después.
  assert.ok(/function addCartaPlato\(secId, ?platoId\)/.test(menu), 'addCartaPlato ya no admite platoId para reutilizarse como editor');
  assert.ok(menu.includes("addCartaPlato(${sec.id},${p.id})\" title=\"${t('title.editPrice')}\""), 'el precio de un plato sin receta ya no es clicable para editarlo');
  assert.ok(menu.includes("fn: p.recipeId ? `renameCartaPlato(${sec.id},${p.id})` : `addCartaPlato(${sec.id},${p.id})`"), 'el menú de tres puntos del plato debe ofrecer editarlo');
  assert.ok(/if\(platoId\)\{[\s\S]{0,200}p\.precio = precio;/.test(menu), 'confirmAddCartaPlato no actualiza el plato existente al editar');
});

caso('El «recogido» lo marca COCINA (8/11, revierte lo del 1/10): hay botón en su ticket y Sala ya no tiene ninguno', () => {
  assert.ok(!/else if\(line\.estado === 'entregado' && !line\.recogidoAt\) markLineRecogida/.test(tpv), 'cycleLineEstado no mezcla el recogido con avanzar un plato');
  assert.ok(tpv.includes('function marcarTandaRecogida('), 'falta la función con la que COCINA marca recogida una tanda entera');
  assert.ok(tpv.includes("marcarTandaRecogida(${order.id}, '${escapeJsAttr(tanda)}', ${vale||1})"), 'en el ticket de Cocina no hay botón que llame a marcarTandaRecogida');
  assert.ok(!tpv.includes("bt('btn-primary', `marcarTandaRecogidaDesdeSala("), 'Sala todavía tiene un botón de «Entregar/recogido»');
});

caso('Las plazas de una mesa son obligatorias (sin ellas la web no puede ofrecerla)', () => {
  // 2/11: al crear la zona ya NO se piden plazas (solo nombre y nº de mesas); cada mesa nace con un valor y se ajusta en su casilla.
  assert.ok(!app.includes('id="mn-zona-plazas"'), 'crear una zona vuelve a pedir las plazas por mesa');
  assert.ok(/const MESA_PLAZAS_DEFECTO = \d+;/.test(app) && /plazas: plazasZona\}\);/.test(app), 'las mesas de una zona nueva deben nacer con plazas');
  assert.ok(!/plazas: null\}\);/.test(app), 'alguna mesa nueva nace sin plazas');
  assert.ok(/if\(!\(n >= 1 && n <= 50\)\)\{ showToast\(t\('msg.enterSeats'\)\)/.test(app), 'se pueden borrar las plazas de una mesa');
});

caso('El negocio puede exigir confirmar a mano las reservas a partir de X comensales', () => {
  assert.ok(core.includes('DB.business.reservaConfirmManualDesde'), 'no se lee el umbral de confirmación manual configurado por el negocio');
  const m = app.match(/function toggleReservaConfirmManual\(checked\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró toggleReservaConfirmManual');
  assert.ok(app.includes("id=\"mn-require-manual-confirm\"") && app.includes("t('mn.ops.requireManualConfirm')"),
    'falta la casilla en Mi Negocio para activar la confirmación manual de reservas grandes');
});

caso('Accede a tu reserva: la clave de búsqueda da el mismo resultado en la app y en la web pública, y exige los tres datos', () => {
  const mCore = core.match(/function reservaLookupKey\(nombre, email, telefono\)\{[\s\S]*?\n\}/);
  const mPub = publica.match(/function reservaLookupKey\(nombre, email, telefono\)\{[\s\S]*?\n\}/);
  assert.ok(mCore, 'no se encontró reservaLookupKey en js/core.js');
  assert.ok(mPub, 'no se encontró reservaLookupKey en reservagastrogoan.html');
  assert.ok(mCore[0].includes('return null;') && mPub[0].includes('return null;'),
    'la clave debe exigir los TRES datos (nombre, email, teléfono) a la vez, nunca uno solo');
  // Las dos copias del hash (ggLicHash) y el mismo texto de sal ('·gastrogoan·reserva·lookup·v1')
  // tienen que coincidir letra a letra — si no, un mismo cliente calcularía
  // claves DISTINTAS en la app y en la web pública, y la búsqueda nunca
  // encontraría nada aunque los datos estén bien escritos.
  const salCore = core.match(/'·gastrogoan·reserva·lookup·v1'/);
  const salPub = publica.match(/'·gastrogoan·reserva·lookup·v1'/);
  assert.ok(salCore && salPub, 'falta la sal de la clave en alguno de los dos ficheros');
  const hashCore = core.match(/function ggLicHash\(str\)\{[\s\S]*?\n\}/);
  const hashPub = publica.match(/function ggLicHash\(str\)\{[\s\S]*?\n\}/);
  assert.ok(hashCore && hashPub, 'falta ggLicHash en alguno de los dos ficheros');
  assert.equal(hashCore[0], hashPub[0], 'ggLicHash debe ser idéntica letra a letra en los dos ficheros');

  // Prueba funcional de verdad, no solo textual: se ejecutan las dos
  // versiones con los mismos datos (escritos de forma distinta a propósito
  // — mayúsculas, acentos, espacios) y tienen que dar la MISMA clave.
  const normCore = core.match(/function reservaLookupNormalize\(nombre, email, telefono\)\{[\s\S]*?\n\}/);
  const bodyCore = 'function ggLicHash(str){' + hashCore[0].split('{').slice(1).join('{') +
    (normCore ? normCore[0] : '') + mCore[0] +
    "\nreturn reservaLookupKey('María Pérez', 'Maria.Perez@Gmail.com ', '600 111 222');";
  const bodyPub = hashPub[0] + mPub[0] +
    "\nreturn reservaLookupKey('maria perez', 'maria.perez@gmail.com', '600111222');";
  const claveCore = new Function(bodyCore)();
  const clavePub = new Function(bodyPub)();
  assert.ok(claveCore, 'la versión de js/core.js no devolvió ninguna clave con datos válidos');
  assert.equal(claveCore, clavePub, 'con los mismos datos (escritos de forma distinta), las dos versiones deben dar la misma clave de búsqueda');
});

caso('Cada sincronización de una reserva actualiza también su índice de búsqueda', () => {
  const m = core.match(/function syncReservationStatusForPublic\(reservation\)\{[\s\S]*?\n\}/);
  assert.ok(m, 'no se encontró syncReservationStatusForPublic');
  assert.ok(m[0].includes('reservaLookupKey(reservation.clientName, reservation.clientEmail, reservation.clientPhone)'),
    'syncReservationStatusForPublic no actualiza el índice de "accede a tu reserva" — si el cliente cambia su nombre/email/teléfono al editar, la búsqueda con los datos nuevos no encontraría nada');
  assert.ok(m[0].includes('reservationLookup/'), 'no se escribe en el nodo reservationLookup');
});

caso('Las reglas de Firebase (plantilla del negocio) dan acceso al nuevo nodo reservationLookup', () => {
  const reglas = fs.readFileSync(path.join(raiz, 'reglas/reglas-de-cada-negocio.json'), 'utf8');
  assert.ok(reglas.includes('reservationLookup'), 'falta la regla de reservationLookup en la plantilla que copian los negocios — sin ella, ni se puede escribir el índice ni buscarlo');
});

console.log('\n' + '═'.repeat(64));
console.log(fallos ? `❌ ${fallos} fallaron` : `✅ casos pasaron`);
process.exit(fallos ? 1 : 0);
