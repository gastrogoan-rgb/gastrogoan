/* ============================================================
   TPV — Comandas, mesas y tickets
   ============================================================ */
let _lastPurgeDate = '';
function purgePaidOrders(){
  const now = new Date();
  const today = todayStr();
  if(now.getHours() < 6 || _lastPurgeDate === today) return;
  const before = DB.tpvOrders.length;
  // Solo las de jornadas ANTERIORES (25/12). `_lastPurgeDate` vive en memoria: cada vez que se abría o recargaba la app en CUALQUIER aparato, esto borraba también
  // las cobradas hoy, y con ellas los repartos entregados y el efectivo del monedero de cada repartidor.
  const corte = new Date(now); corte.setHours(6, 0, 0, 0);
  DB.tpvOrders = DB.tpvOrders.filter(o => o.status !== 'pagada' || new Date(o.closedAt || o.entregadoAt || o.createdAt || 0).getTime() >= corte.getTime());
  if(DB.tpvOrders.length < before){ saveDB(); }
  _lastPurgeDate = today;
}

// Control de repartos propios (reparto hecho por el propio negocio, no por
// una plataforma externa tipo Glovo/Uber Eats — esos ya llevan su propio
// repartidor y su propio seguimiento, fuera de esta app). El reparto se
// asigna solo (ver autoAssignRepartidor) a un repartidor de turno en cuanto
// el pedido entra, y el repartidor solo tiene que hacer una cosa al acabar:
// marcarlo como entregado.
function esRepartoPropio(order){
  return order.tipo === 'delivery' && !order.plataformaId;
}
function repartoStatusBadgeHtml(order){
  if(order.entregaEstado === 'entregado') return ` <span class="badge badge-green"><i class="ti ti-circle-check"></i> ${t('reparto.entregado')}</span>`;
  if(order.entregaEstado === 'encamino') return ` <span class="badge badge-blue"><i class="ti ti-moped"></i> ${escapeHtml(gl({es:'En camino', ca:'En camí', en:'On its way'}))}</span>`;
  if(order.repartidorId || order.repartidorCourierId) return ` <span class="badge badge-blue"><i class="ti ti-moped"></i> ${t('reparto.enCamino')}</span>`;
  return ` <span class="badge badge-amber"><i class="ti ti-alert-triangle"></i> ${t('reparto.sinAsignar')}</span>`;
}
// Único paso que necesita el repartidor: marcar el pedido como entregado.
// Queda registrado en auditoría quién lo marcó (sesión del empleado
// conectado), igual que el resto de acciones sensibles de esta sesión.
function markRepartoEntregado(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || order.entregaEstado === 'entregado') return;
  order.entregaEstado = 'entregado';
  order.entregadoAt = new Date().toISOString();
  if(!order.entregaSalidaAt) order.entregaSalidaAt = order.entregadoAt;   // sin «Salgo»: la salida se da por la entrega (no inventa un tiempo de reparto)
  if(typeof entGuardarTiempos === 'function') entGuardarTiempos(order);
  if(typeof entOfrecerCompensacion === 'function') setTimeout(() => entOfrecerCompensacion(order), 400);
  logAudit('edit', t('audit.orderDelivered').replace('${name}', order.clienteNombre||'?'));
  saveDB();
  if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  // Ya pagado entero por internet: entregado = cerrado, y se apunta la venta.
  // Antes se quedaba abierto esperando un «Cobrar» que nadie pulsaba.
  const pendiente = order.items && order.items.length ? Math.max(0, roundMoney(orderTotal(order) * (1 - (order.descuentoPct||0)/100) + (order.propina||0) - orderAmountPaidOnline(order))) : 1;
  if(order.pagado && pendiente <= 0.001 && order.status !== 'pagada'){
    finalizeCharge(orderId, {auto: true});
    refreshRepartoUI(orderId);
    return;
  }
  refreshRepartoUI(orderId);
  showToast(t('msg.deliveryMarkedDelivered'));
}
// Vuelve a pintar lo que haga falta después de tocar algo del reparto
// (repartidor asignado, cambio a preparar, entregado...): el panel de
// control si está abierto, o si no la propia tarjeta del pedido si es esa
// la que está abierta — si no, el badge/importe se quedaban con el valor
// viejo hasta cerrar y reabrir el pedido a mano.
function refreshRepartoUI(orderId){
  if(document.getElementById('repartos-control-modal-body')) renderRepartosControlModalBody();
  else if(document.querySelector('.modal-overlay.active')) renderTableOrderModal(orderId);
  renderTPV();
}
function assignRepartidorForOrder(orderId, raw){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  // Mismo criterio que confirmSetCamarero: quitarle un reparto YA asignado
  // a otra persona para dárselo a otra es cosa del propietario, no de
  // cualquier empleado — la primera asignación (auto o manual) sigue
  // abierta a cualquiera, como el resto de esta sesión.
  const yaAsignado = order.repartidorId != null || order.repartidorCourierId != null;
  if(yaAsignado && !isOwnerSession()){
    showToast(t('msg.onlyOwnerCanReassignRider'));
    refreshRepartoUI(orderId); // repinta el <select> a su valor real (deshace el cambio visual)
    return;
  }
  Object.assign(order, parseRepartidorFieldValue(raw));
  logAudit('edit', t('audit.reassignedRider').replace('${name}', order.clienteNombre||'?').replace('${rider}', repartidorNombre(order)));
  saveDB();
  refreshRepartoUI(orderId);
}

// Asignación automática: entre los empleados de Sala marcados como
// "repartidor" y que están de turno AHORA MISMO (ver isEmployeeOnShiftNow,
// js/hr.js), se elige el que menos repartos activos tenga en este momento
// (reparto de la carga si hay varios), para no cargar siempre al mismo. Si
// no hay ningún repartidor de turno, el pedido se queda sin asignar y el
// personal lo asigna a mano desde la tarjeta del pedido.
function autoAssignRepartidor(order){
  if(order.repartidorId || order.repartidorCourierId) return; // ya tiene uno asignado a mano
  const candidatos = DB.employees.filter(e => e.area === 'sala' && e.active !== false && !empEnBaja(e) && e.esRepartidor && typeof isEmployeeOnShiftNow === 'function' && isEmployeeOnShiftNow(e.id));
  if(!candidatos.length) return;
  const cargaActual = id => DB.tpvOrders.filter(o => esRepartoPropio(o) && o.repartidorId === id && o.entregaEstado !== 'entregado' && o.status !== 'pagada').length;
  candidatos.sort((a,b) => cargaActual(a.id) - cargaActual(b.id));
  order.repartidorId = candidatos[0].id;
  order.repartidorCourierId = null;
  order.entregaAsignadoAt = new Date().toISOString();
  // Si quien acaba de aceptar/crear el pedido en ESTE dispositivo es a la
  // vez el repartidor asignado (negocio pequeño, un solo dispositivo para
  // todo), el aviso es inmediato — si es otro dispositivo, se avisa al
  // llegar el cambio por la nube (ver applyRemoteBlock, js/core.js).
  if(order.repartidorId === loggedInEmployeeId()){
    if(typeof playNewRequestAlert === 'function') playNewRequestAlert();
    showToast(t('msg.newDeliveryAssignedToYou').replace('${name}', order.clienteNombre||'?'));
  }
}

// Si un empleado deja de repartir (se le quita la casilla o se le borra),
// sus pedidos de reparto propio todavía sin entregar quedaban "en camino"
// apuntando a alguien que ya no reparte, sin ningún aviso — llamado desde
// saveEmployee y reallyDeleteEmployee (js/hr.js).
function liberarPedidosDeRepartidor(employeeId){
  (DB.tpvOrders||[]).forEach(o => {
    if(o.repartidorId !== employeeId || o.entregaEstado === 'entregado') return;
    o.repartidorId = null;
    o.entregaAsignadoAt = null;
    autoAssignRepartidor(o);
  });
}

// Pedidos de reparto propio "vivos" ahora mismo (aún sin entregar), para el
// contador del botón de la barra de herramientas.
/* Cuándo se lanza a cocina un pedido programado (13/11, plan delivery #8): a «hora prometida − preparación − margen», no una hora antes para
   todos (un café y una paletilla no tardan lo mismo). Preparación y margen son del negocio (`pedidos.prepMin`, `pedidos.margenMin`);
   en un domicilio se suma además el tiempo de reparto (`pedidos.repartoMin`). Devuelve milisegundos. */
function margenDeMarchaMs(order){
  const p = (DB.business && DB.business.pedidos) || {};
  const prep = Math.max(0, parseInt(p.prepMin)); const margen = Math.max(0, parseInt(p.margenMin)); const rep = Math.max(0, parseInt(p.repartoMin));
  const total = (isNaN(prep) ? 25 : prep) + (isNaN(margen) ? 10 : margen) + ((order && order.tipo === 'delivery') ? (isNaN(rep) ? 15 : rep) : 0);
  return Math.min(total, 180) * 60 * 1000;
}
/* Un pedido para dentro de X horas no cuenta como "activo" todavía: mismo
   margen que usa acceptOnlineOrder/marcharPedidosProgramadosQueYaTocan, para
   que las tres partes (marchar, cocina, reparto) se muevan juntas. */
function esPedidoProgramadoLejano(order){
  if(!order || !order.date || !order.time) return false;
  const horaPedida = new Date(order.date + 'T' + order.time);
  if(isNaN(horaPedida)) return false;
  return (horaPedida.getTime() - Date.now()) > margenDeMarchaMs(order);
}
function getActiveRepartosOrders(){
  return DB.tpvOrders.filter(o => esRepartoPropio(o) && o.status !== 'pagada' && o.status !== 'pendiente-online' && o.entregaEstado !== 'entregado' && !esPedidoProgramadoLejano(o));
}
// Pedidos de reparto propio entregados HOY, para el histórico del panel de
// control — así el dueño puede revisar a final del día quién repartió qué,
// a qué hora salió y a qué hora llegó, sin tener que ir pedido a pedido.
function getDeliveredTodayRepartosOrders(){
  const jornada = entJornada();   // hora del local, y lo de después de medianoche es de esta noche
  return DB.tpvOrders.filter(o => esRepartoPropio(o) && o.entregaEstado === 'entregado' && o.entregadoAt && entJornada(o.entregadoAt) === jornada);
}
function repartidorNombre(order){
  if(order.repartidorId){ const e = DB.employees.find(x=>x.id===order.repartidorId); return e ? e.name : t('common.unassigned'); }
  if(order.repartidorCourierId){ const c = (DB.business.ownCouriers||[]).find(x=>x.id===order.repartidorCourierId); return c ? c.nombre : t('common.unassigned'); }
  return t('common.unassigned');
}

// Ruta agrupada: si el mismo repartidor tiene varios pedidos activos a la
// vez (lo normal cuando entran varios pedidos seguidos y no hay más
// repartidores de turno para repartir la carga), tiene sentido que los
// lleve todos en una sola vuelta en vez de ir y volver al negocio entre
// cada uno. Se agrupan por repartidor asignado (empleado o externo), no
// por franja horaria de llegada — si el repartidor los tiene todos a la
// vez sin entregar, es su ruta ahora mismo, da igual cuándo entró cada uno.
function getRouteGroupForOrder(order){
  const key = order.repartidorId ? `emp:${order.repartidorId}` : (order.repartidorCourierId ? `courier:${order.repartidorCourierId}` : null);
  if(!key) return [order];
  let group = getActiveRepartosOrders().filter(o => {
    const k = o.repartidorId ? `emp:${o.repartidorId}` : (o.repartidorCourierId ? `courier:${o.repartidorCourierId}` : null);
    return k === key;
  });
  const p = (DB.business && DB.business.pedidos) || {};
  const anchorTime = new Date(order.createdAt).getTime();
  // Ventana de tiempo: no agrupa en la misma ruta un pedido que lleva horas
  // esperando con uno que acaba de entrar, aunque el mismo repartidor los
  // tenga los dos activos a la vez — pueden ir en direcciones/momentos muy
  // distintos y no tiene sentido forzarlos juntos.
  const ventanaMin = p.ventanaRutaMin != null ? p.ventanaRutaMin : 30;
  if(ventanaMin > 0){
    group = group.filter(o => Math.abs(new Date(o.createdAt).getTime() - anchorTime) <= ventanaMin * 60000);
  }
  // Tope de paradas: si aun así quedan más pedidos de los que caben en una
  // ruta, se queda con los más cercanos en el tiempo a ESTE pedido (el resto
  // formará su propia ruta al mirarla desde su propia tarjeta).
  const maxParadas = p.maxParadasPorRuta != null ? p.maxParadasPorRuta : 4;
  if(maxParadas > 0 && group.length > maxParadas){
    group = [...group]
      .sort((a,b) => Math.abs(new Date(a.createdAt).getTime()-anchorTime) - Math.abs(new Date(b.createdAt).getTime()-anchorTime))
      .slice(0, maxParadas);
  }
  group.sort((a,b) => (a.createdAt||'').localeCompare(b.createdAt||''));
  return group;
}
// URL de Google Maps con varias paradas (sin necesitar API de pago): el
// prefijo "optimize:true" en waypoints le pide a Maps que reordene las
// paradas intermedias por la ruta más rápida al abrir la app/web — no hay
// forma 100% oficial de pedir esto sin clave de la API de rutas de pago,
// pero este prefijo es el que usan históricamente apps de reparto para
// conseguirlo con la Maps normal y gratuita.
function buildRouteMapsUrl(orders, opts){
  const addresses = orders.map(o => (o.clienteDireccion||'') + (o.clienteCodigoPostal ? ' ' + o.clienteCodigoPostal : '')).filter(Boolean);
  if(!addresses.length) return null;
  if(addresses.length === 1) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addresses[0])}`;
  const destination = addresses[addresses.length-1];
  const waypoints = addresses.slice(0, -1);
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&waypoints=${(opts && opts.respetarOrden) ? '' : 'optimize:true|'}${waypoints.map(encodeURIComponent).join('|')}&travelmode=driving`;
}
function setRepartoNotasForOrder(orderId, value){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  order.repartoNotas = value.trim();
  saveDB();
}
// Panel central de control de repartos: pensado tanto para el dueño (ver de
// un vistazo todos los repartos en curso y quién lleva cada uno) como para
// quien reparte, si usa su propio móvil con su sesión de empleado — ve aquí
// mismo sus repartos pendientes con dirección, teléfono e importe a cobrar,
// sin tener que navegar el TPV completo.
function openRepartosControlModal(){
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-moped"></i> ${t('title.repartosControl')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div id="repartos-control-modal-body"></div>
  `);
  renderRepartosControlModalBody();
}
function renderRepartosControlModalBody(){
  const box = document.getElementById('repartos-control-modal-body');
  if(!box) return;
  const active = getActiveRepartosOrders();
  const delivered = getDeliveredTodayRepartosOrders();
  // "Mis repartos" primero si quien está conectado es a la vez el repartidor
  // asignado — para que un empleado que reparte con su propio móvil vea de
  // inmediato lo suyo arriba del todo, sin tener que buscar entre todos.
  const myId = loggedInEmployeeId();
  active.sort((a,b) => {
    const aMine = myId && a.repartidorId === myId ? 0 : 1;
    const bMine = myId && b.repartidorId === myId ? 0 : 1;
    if(aMine !== bMine) return aMine - bMine;
    return (a.entregaSalidaAt||a.createdAt||'').localeCompare(b.entregaSalidaAt||b.createdAt||'');
  });
  const renderRow = o => {
    const group = getRouteGroupForOrder(o);
    const isRoute = group.length > 1;
    return `
    <div class="card" style="cursor:pointer" onclick="closeModal();openTableOrder(null, ${o.id})">
      <h3 style="justify-content:space-between;font-size:14px">
        <span>${escapeHtml(o.clienteNombre || togoOrderLabel(o))}</span>
        ${repartoStatusBadgeHtml(o)}
      </h3>
      ${o.clienteDireccion ? `<div style="font-size:13px"><i class="ti ti-map-pin"></i> ${escapeHtml(o.clienteDireccion)}</div>` : `<div style="font-size:12px;color:var(--muted)">${t('reparto.noAddress')}</div>`}
      ${o.clienteTelefono ? `<div style="font-size:12px;color:var(--muted)"><i class="ti ti-phone"></i> ${escapeHtml(o.clienteTelefono)}</div>` : ''}
      ${isRoute ? `<div style="font-size:11px;color:var(--ink);margin-top:4px"><i class="ti ti-route"></i> ${t('reparto.routeWith').replace('${n}', group.length)}</div>` : ''}
      ${o.repartoNotas ? `<div style="font-size:11px;color:var(--red);margin-top:4px"><i class="ti ti-note"></i> ${escapeHtml(o.repartoNotas)}</div>` : ''}
      <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
        <span style="font-size:12px;color:var(--muted)"><i class="ti ti-user"></i> ${escapeHtml(repartidorNombre(o))}</span>
        <strong style="color:var(--ink)">${o.pagado ? t('label.paidOnline') : fmtMoney(orderTotal(o))}</strong>
      </div>
    </div>
  `;};
  box.innerHTML = `
    ${typeof entRutasSugeridasHtml === 'function' ? entRutasSugeridasHtml() : ''}
    <h4 style="margin:6px 0"><i class="ti ti-clock"></i> ${t('reparto.enCurso')} (${active.length})</h4>
    ${active.length ? `<div class="grid grid-3" style="margin-bottom:18px">${active.map(renderRow).join('')}</div>` : `<div class="empty" style="padding:14px;margin-bottom:14px">${t('reparto.emptyActive')}</div>`}
    <h4 style="margin:6px 0"><i class="ti ti-history"></i> ${t('reparto.historialHoy')} (${delivered.length})</h4>
    ${delivered.length ? `
      <table class="table" style="font-size:13px">
        <thead><tr><th>${t('label.client')}</th><th>${t('label.deliveryRider')}</th><th>${t('reparto.leftAt')}</th><th>${t('reparto.deliveredAt')}</th><th>${t('reparto.notas')}</th></tr></thead>
        <tbody>
          ${delivered.map(o => `<tr>
            <td>${escapeHtml(o.clienteNombre||'—')}</td>
            <td>${escapeHtml(repartidorNombre(o))}</td>
            <td>${o.entregaSalidaAt ? new Date(o.entregaSalidaAt).toLocaleTimeString(localeActual(),{hour:'2-digit',minute:'2-digit'}) : '—'}</td>
            <td>${new Date(o.entregadoAt).toLocaleTimeString(localeActual(),{hour:'2-digit',minute:'2-digit'})}</td>
            <td>${escapeHtml(o.repartoNotas||'—')}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    ` : `<div class="empty" style="padding:14px">${t('reparto.emptyHistorial')}</div>`}
  `;
}

// Tarjeta con todo lo que necesita quien reparte el pedido: dirección,
// teléfono, cuánto cobrar (si no está ya pagado online) y el repartidor
// asignado, más el botón para ir avanzando el estado del reparto.
function setPagaConForOrder(orderId, value){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const n = parseFloat(value);
  order.pagaCon = (value === '' || isNaN(n)) ? null : n;
  saveDB();
  refreshRepartoUI(orderId);
}
// Toda la información que necesita quien reparte, en una sola tarjeta:
// dirección (con botón directo a Google Maps), teléfono, cuánto cobrar y
// cambio a preparar si paga en efectivo, repartidor asignado y el único
// botón que necesita al acabar: marcar como entregado.
function renderRepartoControlCardHtml(order){
  const currentValue = order.repartidorId ? `emp:${order.repartidorId}` : (order.repartidorCourierId ? `courier:${order.repartidorCourierId}` : '');
  const repartidorSelectHtml = renderRepartidorFieldHtml('reparto-repartidor-sel-' + order.id, currentValue)
    .replace(`id="reparto-repartidor-sel-${order.id}"`, `id="reparto-repartidor-sel-${order.id}" onchange="assignRepartidorForOrder(${order.id}, this.value)"`);
  const total = orderTotal(order);
  const cambio = (!order.pagado && order.pagaCon != null && order.pagaCon >= total) ? order.pagaCon - total : null;
  const entregado = order.entregaEstado === 'entregado';
  const routeGroup = !entregado ? getRouteGroupForOrder(order) : [order];
  const isRoute = routeGroup.length > 1;
  const mapsUrl = isRoute ? buildRouteMapsUrl(routeGroup) : (order.clienteDireccion ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.clienteDireccion + (order.clienteCodigoPostal ? ' ' + order.clienteCodigoPostal : ''))}` : null);
  return `
    <div class="card" style="margin-bottom:10px;border:2px solid var(--ink)">
      <h3 style="justify-content:space-between;font-size:14px"><span><i class="ti ti-moped"></i> ${t('reparto.title')}</span>${repartoStatusBadgeHtml(order)}</h3>
      ${isRoute ? `<div style="font-size:12px;color:var(--ink);margin-top:2px"><i class="ti ti-route"></i> ${t('reparto.routeWith').replace('${n}', routeGroup.length)}</div>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:6px">
        <div style="flex:1;min-width:220px">
          ${order.clienteDireccion ? `
            <div style="font-size:14px"><i class="ti ti-map-pin"></i> ${escapeHtml(order.clienteDireccion)}${order.clienteCodigoPostal ? ' ('+escapeHtml(order.clienteCodigoPostal)+')' : ''}</div>
            <a class="btn btn-sm" style="margin-top:6px;text-decoration:none;display:inline-flex" href="${mapsUrl}" target="_blank" rel="noopener"><i class="ti ${isRoute?'ti-route':'ti-map-2'}"></i> ${isRoute ? t('reparto.openRoute') : t('reparto.openMaps')}</a>
          ` : `<div style="font-size:13px;color:var(--muted)">${t('reparto.noAddress')}</div>`}
          ${order.clienteTelefono ? `<div style="font-size:14px;margin-top:8px"><i class="ti ti-phone"></i> <a href="tel:${escapeHtml(order.clienteTelefono)}">${escapeHtml(order.clienteTelefono)}</a></div>` : ''}
          <div style="font-size:14px;margin-top:8px">
            ${order.pagado
              ? `<span class="badge badge-green"><i class="ti ti-credit-card"></i> ${t('label.paidOnline')}</span>`
              : `<strong style="color:var(--ink)"><i class="ti ti-cash"></i> ${t('reparto.toCollect')}: ${fmtMoney(total)}</strong>`}
          </div>
          ${!order.pagado && order.metodoPagoLocal === 'tarjeta' ? `
            <div style="font-size:13px;margin-top:6px"><span class="badge badge-blue"><i class="ti ti-credit-card"></i> ${t('reparto.paysCardOnArrival')}</span></div>
          ` : ''}
          ${!order.pagado && order.metodoPagoLocal !== 'tarjeta' ? `
            <div class="field" style="margin-top:8px;max-width:220px">
              <label style="font-size:12px">${t('reparto.pagaCon')}</label>
              <input type="number" min="0" step="0.5" value="${order.pagaCon!=null?order.pagaCon:''}" placeholder="${t('reparto.pagaConPlaceholder')}" onchange="setPagaConForOrder(${order.id}, this.value)">
              ${order.pagaCon!=null && order.metodoPagoLocal==='efectivo' ? `<small style="color:var(--muted)">${t('reparto.pagaConFromClient')}</small>` : ''}
            </div>
            ${cambio != null ? `<div style="font-size:14px;margin-top:4px"><strong style="color:var(--red)"><i class="ti ti-cash-banknote"></i> ${t('reparto.change')}: ${fmtMoney(cambio)}</strong></div>` : ''}
            ${order.pagaCon != null && order.pagaCon < total ? `<div style="font-size:12px;margin-top:4px;color:var(--red)"><i class="ti ti-alert-triangle"></i> ${t('reparto.pagaConInsuficiente')}</div>` : ''}
          ` : ''}
          ${order.entregadoAt ? `<div style="font-size:12px;color:var(--muted);margin-top:8px"><i class="ti ti-flag-check"></i> ${t('reparto.deliveredAt')} ${new Date(order.entregadoAt).toLocaleTimeString(localeActual(),{hour:'2-digit',minute:'2-digit'})}</div>` : ''}
        </div>
        <div style="flex:1;min-width:200px">
          ${repartidorSelectHtml}
          ${(!entregado && order.entregaEstado !== 'encamino') ? `<button class="btn btn-primary" style="width:100%;margin-top:6px" onclick="markRepartoSalida(${order.id})"><i class="ti ti-moped"></i> ${escapeHtml(gl({es:'Salgo (en camino)', ca:'Surto (en camí)', en:'Leaving (on its way)'}))}</button>` : ''}
          ${!entregado ? `<button class="btn btn-primary" style="width:100%;margin-top:6px" onclick="markRepartoEntregado(${order.id})"><i class="ti ti-circle-check"></i> ${t('reparto.btn.entregado')}</button>` : ''}
          <div class="field" style="margin-top:8px">
            <label style="font-size:12px">${t('reparto.notas')}</label>
            <textarea placeholder="${t('reparto.notasPlaceholder')}" onchange="setRepartoNotasForOrder(${order.id}, this.value)" style="min-height:50px">${escapeHtml(order.repartoNotas||'')}</textarea>
          </div>
        </div>
      </div>
    </div>
  `;
}
function getActiveCartas(){
  const ids = DB.activeCartaIds||[];
  return DB.cartas.filter(c=>ids.includes(c.id));
}


/* N6: la hora con la que se decide qué carta está activa es la DEL NEGOCIO, no la del aparato. El móvil del dueño en Londres o Dubái calculaba otra lista
   de cartas activas que la tablet del local y, como `activeCartaIds` se sincroniza, se la reescribían cada minuto (y la web pública cambiaba de carta sola).
   La zona se apunta sola en el aparato que COBRA (numerarTicket), que es el que está en el local; sin ella, la del aparato como siempre. */
function zonaHorariaDelNegocio(){
  const z = DB.business && DB.business.zonaHoraria;
  if(!z || typeof z !== 'string') return '';
  try{ new Intl.DateTimeFormat('en-GB', {timeZone: z}); return z; }catch(e){ return ''; }
}
function ahoraDelNegocio(){
  const ahora = new Date();
  const zona = zonaHorariaDelNegocio();
  if(!zona) return ahora;
  try{
    const p = {};
    new Intl.DateTimeFormat('en-GB', {timeZone: zona, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit'})
      .formatToParts(ahora).forEach(x => { p[x.type] = x.value; });
    // Un Date LOCAL con la hora de pared del negocio: getDay/getHours/getMinutes dan lo que marca el reloj del local.
    return new Date(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, 0, 0);
  }catch(e){ return ahora; }
}
function anotarZonaHorariaDelNegocio(){
  try{
    if(!DB.business || DB.business.zonaHoraria) return;
    const z = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if(z) DB.business.zonaHoraria = z;
  }catch(e){}
}

// Comprueba si una carta debería estar activa ahora mismo, según el horario
// semanal propio configurado en su editor (días + franjas horarias opcionales).
/* ⚠️ La madrugada es del día ANTERIOR (25/12). Una carta de sábado 20:00–02:00 con el domingo desmarcado desaparecía del TPV y de la web a las 00:00 en pleno
   servicio (se miraba el domingo), y a cambio salía activa el sábado a la 1:00 de la madrugada, que es viernes noche. Lo mismo una carta «todo el día»: sigue
   activa pasada la medianoche mientras el local siga abierto con el turno de anoche. */
function cartaIsActiveNow(c, now){
  const hoyIdx = (now.getDay() + 6) % 7; // 0=lunes..6=domingo
  const horario = migrateItemHorario(c);
  const time = String(now.getHours()).padStart(2,'0') + ':' + String(now.getMinutes()).padStart(2,'0');
  const franjasDe = d => (!d || d.activo === false) ? [] : (d.franjas && d.franjas.length ? d.franjas : [{desde:'', hasta:''}]);
  const todoElDia = f => !f.desde || !f.hasta;   // sin franja concreta: activa todo el día
  if(franjasDe(horario[hoyIdx]).some(f => todoElDia(f) || (f.hasta < f.desde ? time >= f.desde : (time >= f.desde && time <= f.hasta)))) return true;
  const ayer = franjasDe(horario[(hoyIdx + 6) % 7]);
  if(ayer.some(f => !todoElDia(f) && f.hasta < f.desde && time <= f.hasta)) return true;
  if(now.getHours() >= 12 || !ayer.some(todoElDia)) return false;
  const min = now.getHours() * 60 + now.getMinutes();
  return (getTurnosForDate(diaAnteriorStr(dateStr(now))) || []).some(tr => { const a = timeStrToMinutes(tr.abre), z = timeStrToMinutes(tr.cierra); return a != null && z != null && z <= a && min < z; });
}

// Todas las cartas que deberían estar activas ahora mismo (puede haber varias
// a la vez, p.ej. la carta de comida y la de bebidas), según el horario propio
// configurado en cada carta.
function computeAutoActiveCartaIds(){
  if(!DB.cartas || !DB.cartas.length) return [];
  const now = ahoraDelNegocio();
  return DB.cartas.filter(c => cartaIsActiveNow(c, now)).map(c=>c.id);
}

// Si el cambio automático está activado, ajusta las cartas activas del TPV
// según lo programado. force=true vuelve a calcular aunque ya hubiera activas.
function updateAutoActiveCarta(force){
  if(!DB.business) return;
  const autoIds = computeAutoActiveCartaIds();
  // OJO: antes, si ninguna carta coincidía con el horario ahora mismo (autoIds
  // vacío), se salía sin tocar DB.activeCartaIds — así que la última carta
  // activa se quedaba "activa" para siempre tras cerrar su franja horaria, en
  // TPV y en la carta pública. Ahora sí se vacía también en ese caso.
  const current = DB.activeCartaIds||[];
  const changed = force || autoIds.length !== current.length || autoIds.some(id=>!current.includes(id));
  if(changed){
    DB.activeCartaIds = autoIds;
    saveDB();
    if(document.getElementById('view-tpv')?.classList.contains('active')) renderTPV();
  }
}
// "Otro" se mantiene aquí (usado por el cierre de caja como cajón de sastre
// para cualquier venta histórica con un método de pago no reconocido) pero
// ya NO se ofrece como opción al cobrar — solo Efectivo, Tarjeta o Mixto,
// para no dar pie a un método ambiguo que no aporta nada al cerrar caja.
const PAYMENT_METHODS = ['Efectivo','Tarjeta','Otro'];
const SELECTABLE_PAYMENT_METHODS = ['Efectivo','Tarjeta'];
// El método de pago se guarda siempre en español (valor interno/histórico);
// esto solo traduce la etiqueta que se le muestra al usuario.
const PAYMENT_METHOD_LABEL_KEYS = {'Efectivo':'pay.cash','Tarjeta':'pay.card','Otro':'pago.otro','Mixto':'pay.mixed','Online':'label.paidOnline'};
function paymentMethodTpvLabel(value){
  if(value === 'Vale') return gl({es:'Vale regalo', ca:'Val regal', en:'Gift voucher'});
  if(value === 'Plataforma') return gl({es:'Plataforma', ca:'Plataforma', en:'Platform'});   // ventas de Glovo/Uber… apuntadas en el cierre: ni efectivo ni tarjeta
  return PAYMENT_METHOD_LABEL_KEYS[value] ? t(PAYMENT_METHOD_LABEL_KEYS[value]) : (value||'');
}
let paymentTab = 'full'; // 'full' | 'equal' | 'items' — pestaña activa del modal de cobro
let tpvSelectedCartaId = null; // id de la carta/menú seleccionada en las pestañas de la comanda
let tpvSelectedSeccionId = null; // sección abierta dentro de la carta seleccionada (null = viendo las carpetas)
// En móvil, carta y comanda ya no van una al lado de la otra (no cabían
// bien) ni apiladas en dos cajas pequeñas con scroll propio cada una (poco
// sitio para ver de verdad lo que se está tomando): se muestra solo una de
// las dos a la vez, a casi toda la altura, con un interruptor para
// cambiar. Empieza en 'carta' (lo primero que hace falta al abrir una
// mesa) y se mantiene mientras se van añadiendo platos, para no tener que
// volver a tocar el interruptor entre plato y plato.
let tpvOrderMobilePane = 'carta';
function setTpvOrderMobilePane(pane, orderId){
  tpvOrderMobilePane = pane;
  renderTableOrderModal(orderId);
}

// Icono elegido a mano por el cliente para una carpeta de categoría, guardado
// por nombre de categoría en uno de dos espacios independientes:
// - 'recipe': Escandallo y Fichas Técnicas (categorías de platos/elaboraciones)
// - 'ingredient': Mega Lista y Stock (categorías de ingredientes)
// Así "Carnes" puede tener un icono distinto en cada lado si el negocio quiere,
// pero se mantiene coherente entre los dos apartados que comparten esa misma
// taxonomía. Sin icono elegido, se usa 📁 por defecto.
// Los iconos que se pueden elegir son los del catálogo de comida de trazo (iconoSelectorHtml, js/menu.js): en Sala
// salen primero los de bebida. Lo guardado antes como emoji se sigue viendo igual.
function getCategoryIcon(key, ns){
  const v = (DB.categoryIcons && DB.categoryIcons[ns] && DB.categoryIcons[ns][key]) || '';
  // «ic:<clave>» es un icono del catálogo de trazo (se pinta como dibujo); lo antiguo es un emoji y se ve igual que siempre.
  if(v === 'ic:none') return '';
  if(v.startsWith('ic:')) return iconoSeccionHtml(v, key, 24) || '📁';
  return v || '📁';
}
// Aviso de una sola vez (por negocio) para que se sepa que el icono de cada
// carpeta se puede cambiar — hoy el único indicio era el cursor y un title
// al pasar el ratón, poco visible sobre todo en pantallas táctiles. Se
// llama desde las pantallas que muestran carpetas con icono editable
// (Mega Lista, Stock, Escandallo, Fichas Técnicas); tras la primera vez que
// se ve cualquiera de ellas, ya no vuelve a salir.
function maybeShowCategoryIconHint(){
  if(!DB.business || DB.business.categoryIconHintSeen) return;
  DB.business.categoryIconHintSeen = true;
  saveDB();
  showToast(t('msg.categoryIconHint'), 6000);
}
function openCategoryIconModal(key, label, reRenderFn, ns){
  const k = escapeJsAttr(key), re = escapeJsAttr(reRenderFn);
  const actual = (DB.categoryIcons && DB.categoryIcons[ns] && DB.categoryIcons[ns][key]) || '';
  openModal(`
    <div class="modal-header">
      <h3>${t('title.chooseFolderIcon')}: ${escapeHtml(label)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    ${iconoSelectorHtml(actual, v => `setCategoryIcon('${k}','${v}','${re}','${ns}')`)}
    <div class="modal-footer">
      <button type="button" class="btn btn-fino" onclick="closeModal()">${t('common.close')}</button>
    </div>
  `, {xl:true});
}
function setCategoryIcon(key, emoji, reRenderFn, ns){
  if(!DB.categoryIcons) DB.categoryIcons = {recipe:{}, ingredient:{}};
  if(!DB.categoryIcons[ns]) DB.categoryIcons[ns] = {};
  if(emoji) DB.categoryIcons[ns][key] = emoji; else delete DB.categoryIcons[ns][key];
  saveDB();
  closeModal();
  if(typeof window[reRenderFn] === 'function') window[reRenderFn]();
}

function getOpenOrderForTable(tableId){
  return DB.tpvOrders.find(o => o.tableId === tableId && o.status !== 'pagada');
}




// Zonas heredadas (fijas antiguamente) con traducción propia; cualquier zona
// nueva creada en Mi Negocio → Operativa es simplemente el nombre que le puso
// el negocio (Rango 1, Terraza grande...), sin traducir.
const ZONA_LABEL_KEYS = {interior:'zone.interior', terraza:'zone.terrace', barra:'zone.bar'};
const ZONA_ICONS = {interior:'ti-home', terraza:'ti-sun', barra:'ti-glass-cocktail'};
// Una zona escrita en minúscula («exterior») se pinta con mayúscula inicial, como «Interior».
function zonaLabel(z){ return ZONA_LABEL_KEYS[z] ? t(ZONA_LABEL_KEYS[z]) : (typeof z === 'string' && z ? z.charAt(0).toUpperCase() + z.slice(1) : z); }
function zonaIconClass(z){ return ZONA_ICONS[z] || 'ti-map-pin'; }

// Orden en el que se muestran las zonas/rangos de mesas en el TPV: el que el
// negocio fue creando (DB.business.zonaOrder), más cualquier zona antigua o
// suelta que exista en las mesas pero no esté todavía en esa lista (para no
// perder mesas de instalaciones anteriores al plano de sala personalizado).
/* El nombre de una mesa cuando sale de su zona (ticket de cocina, listas, avisos). La app creaba «Mesa 1, 2, 3…» en CADA zona, así que con sala y terraza había dos
   «Mesa 1» y el papel de cocina no decía cuál: el plato iba a la mesa equivocada. Si el nombre está repetido se añade la zona; si no, se queda como estaba. (25/12) */
function mesaNombreClaro(tb){
  const n = String((tb && tb.name) || '').trim(), k = n.toLowerCase();
  if(!n || !tb.zona) return n;
  return (DB.tables || []).some(x => x && x.id !== tb.id && String(x.name || '').trim().toLowerCase() === k) ? n + ' · ' + zonaLabel(tb.zona) : n;
}
function getZonaOrder(){
  const stored = Array.isArray(DB.business.zonaOrder) ? [...new Set(DB.business.zonaOrder)] : [];
  const seen = new Set(stored);
  ['interior','terraza','barra'].forEach(z => {
    if(!seen.has(z) && DB.tables.some(t => t.zona === z)){ stored.push(z); seen.add(z); }
  });
  DB.tables.forEach(t => {
    if(t.zona && !seen.has(t.zona)){ stored.push(t.zona); seen.add(t.zona); }
  });
  return stored;
}

// Chip de camarero/a a cargo de la mesa: círculo con su color de identificación
// (el mismo que en Personal/Distribución) y su nombre de pila, para saber de
// un vistazo quién atiende cada mesa sin tener que entrar en ella. Si la
// abrió el propietario (sin PIN de empleado concreto), se muestra un chip
// fijo de "Propietario" en vez de invitar a "asignar camarero" — ya se sabe
// quién la abrió, no hace falta preguntarlo ni ofrecer completarlo.
function mesaWaiterChipHtml(camareroId, openedByOwner){
  if(!camareroId){
    if(!openedByOwner) return '';
    return `
      <span class="mesa-waiter-chip" title="${escapeHtml(t('label.waiter'))}: ${escapeHtml(t('label.owner'))}">
        <span class="mesa-waiter-avatar is-propietario">${escapeHtml(t('label.owner').charAt(0).toUpperCase())}</span>
        ${escapeHtml(t('label.owner'))}
      </span>
    `;
  }
  const emp = DB.employees.find(e => e.id === camareroId);
  if(!emp) return '';
  const initial = (emp.name||'?').trim().charAt(0).toUpperCase();
  const firstName = (emp.name||'').trim().split(/\s+/)[0];
  return `
    <span class="mesa-waiter-chip" title="${escapeHtml(t('label.waiter'))}: ${escapeHtml(emp.name)}">
      <span class="mesa-waiter-avatar" style="background:${emp.color||'#DF7039'}">${escapeHtml(initial)}</span>
      ${escapeHtml(firstName)}
    </span>
  `;
}

// Igual que mesaWaiterChipHtml pero para el repartidor de un pedido delivery
// con reparto propio: mismo estilo de avatar, con un icono de moto delante
// para no confundirlo con el camarero/a que tomó el pedido.
function mesaRepartidorChipHtml(repartidorId, repartidorCourierId){
  // Puede ser un empleado de Sala (con color propio) o un repartidor
  // externo de Mi Negocio → Delivery (sin color de identificación, se usa
  // uno neutro fijo).
  let name, color;
  if(repartidorId){
    const emp = DB.employees.find(e => e.id === repartidorId);
    if(!emp) return '';
    name = emp.name; color = emp.color || '#DF7039';
  } else if(repartidorCourierId){
    const courier = (DB.business && DB.business.ownCouriers || []).find(c => c.id === repartidorCourierId);
    if(!courier) return '';
    name = courier.nombre; color = '#6E5A6B';
  } else {
    return '';
  }
  const initial = (name||'?').trim().charAt(0).toUpperCase();
  const firstName = (name||'').trim().split(/\s+/)[0];
  return `
    <span class="mesa-waiter-chip" title="${escapeHtml(t('label.deliveryRider'))}: ${escapeHtml(name)}">
      <i class="ti ti-moped" style="font-size:11px"></i>
      <span class="mesa-waiter-avatar" style="background:${color}">${escapeHtml(initial)}</span>
      ${escapeHtml(firstName)}
    </span>
  `;
}

// Fase de servicio de una mesa ocupada (la más avanzada de sus platos de
// comida; las bebidas no cuentan, se gestionan aparte desde Sala). Devuelve
// también una clave para pintar la mesa con un acento de color propio de esa
// fase, en vez de un verde plano igual para "recién sentados" que para
// "listos para cobrar".
function mesaPhase(order){
  if(!order) return null;
  // OJO: "servido" exige que TODOS los platos de comida (allFoodLines,
  // incluidos los que aún no tienen ni estado por no haberse marchado nunca)
  // estén entregados — antes solo miraba los que YA tenían estado, así que
  // un plato añadido a la comanda pero nunca enviado a cocina (p.ej. el
  // segundo de un menú aún sin marchar) quedaba excluido del cálculo, y si
  // el resto ya estaba servido la mesa se pintaba como "✅ Servido" en Sala
  // aunque en realidad quedara un plato pendiente de marchar.
  const allFoodLines = (order.items||[]).filter(l => !l.bebida);
  const foodItems = allFoodLines.filter(l => l.estado);
  // Si a un plato YA marcado "entregado" se le sube la cantidad (p.ej. una
  // segunda unidad), la línea sigue con estado:'entregado' aunque
  // qty>marchada — sin comprobar esto aquí, "servido" daba por buena una
  // mesa con una unidad nueva todavía sin ni siquiera marchar a cocina.
  const pending = (order.items||[]).some(l => !l.bebida && l.qty > (l.marchada||0));
  const allDelivered = allFoodLines.length > 0 && !pending && allFoodLines.every(l => l.estado === 'entregado');
  if(allDelivered) return {key:'served', icon:'ti-check', label: t('status.served')};
  const preparing = foodItems.some(l => l.estado === 'preparando');
  if(preparing) return {key:'preparing', icon:'ti-flame', label: t('status.inKitchen')};
  const inKitchen = foodItems.some(l => l.estado === 'cocina');
  if(inKitchen) return {key:'kitchen', icon:'ti-clock', label: t('status.sentToKitchen')};
  if(pending) return {key:'taking', icon:'ti-pencil', label: t('status.takingOrder')};
  // Mesa sin ningún plato de comida (solo bebidas, o sin nada marchado ni
  // pendiente todavía): sin esto, la ausencia de fase hacía que
  // renderMesaCard cayera por defecto en 'served' (verde), pintando como
  // "Servido" una mesa donde en realidad no se ha marchado nada.
  return {key:'occupied', icon:'ti-users', label: t('status.occupied')};
}




/* ============================================================
   CALENDARIO DE PEDIDOS PROGRAMADOS (Take Away / Delivery)
   Un pedido para llevar/delivery ya aceptado y programado para dentro de
   varios días no aparece en la pantalla principal (ver
   TOGO_VISIBILITY_WINDOW_MIN más abajo, a propósito para no saturarla), así
   que sin esto no había forma de ver de un vistazo cuántos pedidos hay ya
   comprometidos para un día/semana/mes concreto — solo lo del día a día.
   ============================================================ */
let togoCalMode = 'mes'; // 'dia'|'semana'|'mes'
let togoCalDate = null; // Date del día de referencia (hoy al abrir)
function togoOrdersForDate(dateStr){
  return (DB.tpvOrders||[]).filter(o => o.status !== 'pagada' && (o.tipo==='takeaway'||o.tipo==='delivery') && (o.date||todayStr())===dateStr);
}
function openTogoCalendarModal(){
  togoCalMode = 'mes';
  togoCalDate = new Date();
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-calendar-stats"></i> ${t('title.togoCalendar')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div id="togo-cal-body"></div>
  `, {xl:true});
  renderTogoCalendarBody();
}
function setTogoCalMode(mode){ togoCalMode = mode; renderTogoCalendarBody(); }
function shiftTogoCal(delta){
  const d = new Date(togoCalDate);
  if(togoCalMode==='dia') d.setDate(d.getDate()+delta);
  else if(togoCalMode==='semana') d.setDate(d.getDate()+delta*7);
  else d.setMonth(d.getMonth()+delta);
  togoCalDate = d;
  renderTogoCalendarBody();
}
function renderTogoCalendarBody(){
  const box = document.getElementById('togo-cal-body');
  if(!box) return;
  const modeBtns = ['dia','semana','mes'].map(m => `<button type="button" class="btn btn-fino${togoCalMode===m?' is-on':''}" aria-pressed="${togoCalMode===m}" onclick="setTogoCalMode('${m}')">${t('togocal.'+m)}</button>`).join('');
  let gridHtml = '', label = '', dayListHtml = '';
  if(togoCalMode==='mes'){
    const year = togoCalDate.getFullYear(), month = togoCalDate.getMonth();
    label = `${t('months.short')[month]} ${year}`;
    const firstDow = (new Date(year, month, 1).getDay()+6)%7; // 0=lunes
    const nDias = daysInMonth(year, month);
    // Sin los nombres de los días no se sabía en qué columna cae cada fecha (el 1 de noviembre quedaba solo en la esquina).
    let cells = (t('days.short') || []).slice(0, 7).map(n => `<div class="togo-dn" style="text-align:center;color:var(--muted);font-family:var(--mono);font-size:11px;white-space:nowrap;min-width:0"><span class="togo-dn-l">${escapeHtml(n)}</span><span class="togo-dn-c">${escapeHtml(n.slice(0,2))}</span></div>`).join('');
    for(let i=0;i<firstDow;i++) cells += `<div></div>`;
    for(let d=1; d<=nDias; d++){
      const ds = `${year}-${String(month+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
      const n = togoOrdersForDate(ds).length;
      const isToday = ds === todayStr();
      cells += `
        <div class="card cal-day-cell tg-dia${isToday?' is-hoy':''}" onclick="togoCalDate=new Date('${ds}T00:00:00');setTogoCalMode('dia')">
          <div style="font-weight:700">${d}</div>
          ${n ? `<span class="badge badge-blue cal-day-badge" title="${escapeHtml(n===1?t('togocal.oneOrder'):t('togocal.nOrders').replace('${n}', n))}">${n}</span>` : ''}
        </div>`;
    }
    gridHtml = `<div class="cal-grid">${cells}</div>`;
  }else if(togoCalMode==='semana'){
    const dow = (togoCalDate.getDay()+6)%7;
    const monday = new Date(togoCalDate); monday.setDate(togoCalDate.getDate()-dow);
    const days = Array.from({length:7}, (_,i) => { const d = new Date(monday); d.setDate(monday.getDate()+i); return d; });
    // «9 nov – 15 nov», no «2026-11-09 — 2026-11-15»
    label = `${days[0].getDate()} ${t('months.short')[days[0].getMonth()]} – ${days[6].getDate()} ${t('months.short')[days[6].getMonth()]} ${days[6].getFullYear()}`;
    let cells = '';
    days.forEach(d => {
      const ds = dateStr(d);
      const n = togoOrdersForDate(ds).length;
      const isToday = ds === todayStr();
      cells += `
        <div class="card cal-day-cell tg-dia${isToday?' is-hoy':''}" onclick="togoCalDate=new Date('${ds}T00:00:00');setTogoCalMode('dia')">
          <div class="tg-dow">${escapeHtml(t('days.short')[(d.getDay()+6)%7])}</div><div style="font-weight:700">${d.getDate()}</div>
          ${n ? `<span class="badge badge-blue cal-day-badge" title="${escapeHtml(n===1?t('togocal.oneOrder'):t('togocal.nOrders').replace('${n}', n))}">${n}</span>` : ''}
        </div>`;
    });
    gridHtml = `<div class="cal-grid" style="grid-template-columns:repeat(7,1fr)">${cells}</div>`;
  }else{
    const ds = dateStr(togoCalDate);
    label = escapeHtml(pmFechaLarga(ds, true));
    const orders = togoOrdersForDate(ds).sort((a,b) => (a.time||'').localeCompare(b.time||''));
    dayListHtml = orders.length ? `
      <div class="table-wrap"><table class="table-cards">
        <thead><tr><th>${t('common.time')}</th><th>${t('th.client')}</th><th>${t('common.type')}</th><th>${t('common.total')}</th><th>${t('label.paidOnline')}</th></tr></thead>
        <tbody>${orders.map(o => `<tr style="cursor:pointer" onclick="closeModal();openTableOrder(null, ${o.id})">
          <td data-label="${escapeHtml(t('common.time'))}">${escapeHtml(o.time||'—')}</td><td data-label="${escapeHtml(t('th.client'))}">${escapeHtml(o.clienteNombre || togoOrderLabel(o))}</td>
          <td data-label="${escapeHtml(t('common.type'))}">${o.tipo==='delivery'?t('label.deliveryShort'):t('label.pickupOrder')}</td><td data-label="${escapeHtml(t('common.total'))}">${fmtMoney(orderTotal(o))}</td>
          <td data-label="${escapeHtml(t('label.paidOnline'))}">${o.pagado ? `<span class="badge badge-green">${t('common.yes')}</span>` : `<span class="badge badge-amber">${t('common.no')}</span>`}</td>
        </tr>`).join('')}</tbody>
      </table></div>` : `<div class="empty"><i class="ti ti-calendar-off"></i>${t('togocal.emptyDay')}<div style="margin-top:10px"><button type="button" class="btn btn-fino is-on" onclick="shiftTogoCal(1)">${escapeHtml(gl({es:'Ver el día siguiente', ca:'Veure el dia següent', en:'See the next day'}))} <i class="ti ti-chevron-right"></i></button></div></div>`;
  }
  box.innerHTML = `
    <div class="tg-modos">${modeBtns}</div>
    <div class="tg-nav">
      <button type="button" class="btn btn-fino tg-flecha" aria-label="${escapeHtml(gl({es:'Anterior', ca:'Anterior', en:'Previous'}))}" onclick="shiftTogoCal(-1)"><i class="ti ti-chevron-left"></i></button>
      <span class="tg-label">${label}</span>
      <button type="button" class="btn btn-fino tg-flecha" aria-label="${escapeHtml(gl({es:'Siguiente', ca:'Següent', en:'Next'}))}" onclick="shiftTogoCal(1)"><i class="ti ti-chevron-right"></i></button>
    </div>
    <div class="tg-cuerpo">${gridHtml}${dayListHtml}</div>
  `;
}

// Minutos que faltan para la hora programada de un pedido (hoy); null si no
// se puede calcular. Se usa para ordenar y para marcar como "urgente" los
// pedidos para llevar/delivery cuya hora programada está cerca. Con fecha, el momento es
// exacto: a las 23:50, las 00:15 de mañana están a 25 minutos, no «hace 23 horas y media».
function minutesUntilScheduled(time, date){
  if(date && time){ const m = new Date(date + 'T' + time); if(!isNaN(m)) return Math.round((m.getTime() - Date.now()) / 60000); }
  const mins = reservaTimeToMinutes ? reservaTimeToMinutes(time) : null;
  if(mins == null) return null;
  const now = new Date();
  return mins - (now.getHours()*60 + now.getMinutes());
}

// Un pedido para llevar/delivery (venga de la Central de Pedidos y Reservas
// o creado a mano en el TPV) solo debe aparecer en pantalla desde una hora
// antes de su recogida/entrega programada: si alguien lo hizo con dos
// semanas de antelación, no tiene sentido que ocupe sitio en el TPV todos
// esos días — debe aparecer justo cuando ya toca prepararlo.
const TOGO_VISIBILITY_WINDOW_MIN = 60;
function isTogoOrderVisibleNow(o){
  if(!o.time) return !(o.date && o.date > todayStr());
  // Con la fecha y no solo la hora (25/12): el pedido de las 00:15 entraba en cocina a las 23:35 y el TPV no lo enseñaba hasta las 00:00.
  const dueMins = minutesUntilScheduled(o.time, o.date);
  // La misma ventana con la que el pedido llega a cocina (30/11): hora prometida − preparación − margen − reparto. Antes eran 60 min fijos,
  // así que el TPV lo enseñaba antes de que la cocina lo recibiera.
  return dueMins === null || dueMins <= margenDeMarchaMs(o) / 60000;
}

// Pestaña activa dentro de Para Llevar/Delivery: 'activos' (pedidos ya
// aceptados/en curso) o 'pendientes' (recién llegados, esperando aceptar o
// rechazar). Antes los pendientes se mostraban en su propia sección arriba
// de TODO el TPV, lejos del interruptor de Pedidos Online y de la sección
// de Para Llevar/Delivery a la que en realidad pertenecen.
let togoTab = 'pendientes';
let togoTabManual = false;
function setTogoTabManual(tabName){
  togoTab = tabName;
  togoTabManual = true;
  renderTPV();
}
// TODOS los pendientes, sean para ahora o para el sábado (1/10): un pedido
// pendiente espera una decisión (aceptar/rechazar) o que llegue el pago, y
// eso no puede esperar a «una hora antes». Con el filtro de visibilidad, un
// pedido pagado con tarjeta para más tarde —que sigue pendiente hasta que
// llega la confirmación— no salía en NINGÚN sitio. Los de hoy primero, por hora.
function getPendingOnlineOrders(){
  const hoy = todayStr();
  return DB.tpvOrders.filter(o => o.status === 'pendiente-online')
    .sort((a, b) => ((a.date || hoy) + ' ' + (a.time || '00:00')).localeCompare((b.date || hoy) + ' ' + (b.time || '00:00')));
}
// Pedidos de HOY, ya aceptados, pero programados para dentro de más de
// TOGO_VISIBILITY_WINDOW_MIN (1h) — isTogoOrderVisibleNow los oculta a
// propósito de "En curso" para no saturar esa pantalla con todo el día por
// delante, pero eso los dejaba invisibles en cualquier sitio hasta que
// faltaba poco: aquí sí se listan (sin botones de aceptar/rechazar, ya
// están aceptados), para que el personal sepa de un vistazo qué hay
// comprometido para más tarde hoy mismo sin tener que abrir el calendario.
function getTodayScheduledLaterOrders(){
  const today = todayStr(), manana = addDaysStr(today, 1);
  return DB.tpvOrders.filter(o => {
    if(o.status === 'pagada' || o.status === 'pendiente-online') return false;
    if(o.tipo !== 'takeaway' && o.tipo !== 'delivery') return false;
    // La madrugada es de esta noche: lo de las 00:15 de «mañana» también es para luego.
    if(!o.time || ((o.date||today) !== today && !(o.date === manana && o.time < '06:00'))) return false;
    const dueMins = minutesUntilScheduled(o.time, o.date);
    return dueMins !== null && dueMins > margenDeMarchaMs(o) / 60000;
  }).sort((a,b) => ((a.date||today)+(a.time||'')).localeCompare((b.date||today)+(b.time||'')));
}





// Busca un plato por nombre (comparación insensible a mayúsculas/tildes) en
// las cartas activas ahora mismo, para poder avisar si un pedido online se
// pidió con un precio o disponibilidad que ya no coincide con la carta.
function findActiveDishByName(name){
  const norm = stripAccents(String(name||'').trim().toLowerCase());
  if(!norm) return null;
  for(const c of getActiveCartas()){
    for(const sec of (c.secciones||[])){
      for(const p of (sec.platos||[])){
        if(stripAccents(String(p.nombre||'').trim().toLowerCase()) === norm) return p;
      }
    }
  }
  return null;
}

// El plato de la carta activa que corresponde a una línea que llegó de la web. Se busca por su id y, si no lo trae, por el nombre SIN los extras, que viajan
// entre paréntesis: «Hamburguesa (Queso)» no se encontraba, así que no gastaba ración y salía marcada como agotada (25/12).
function platoActivoDeLinea(l){
  if(!l || l.menuId != null) return null;
  if(l.platoId != null){ for(const c of getActiveCartas()) for(const sec of (c.secciones||[])){ const p = (sec.platos||[]).find(x => x.id === l.platoId); if(p) return p; } }
  return findActiveDishByName(l.name) || findActiveDishByName(String(l.name || '').replace(/\s*\(.*\)\s*$/, ''));
}
// ¿La línea de la web se puede servir hoy y al menos a su precio? Un menú se mira como menú: buscarlo entre los platos daba siempre «no disponible».
function lineaWebAgotada(l){
  if(l.menuId != null){ const m = (DB.menus||[]).find(x => x.id === l.menuId); return !m || m.disponible === false; }
  const dish = platoActivoDeLinea(l); return !dish || dish.disponible === false;
}

// Interruptor de emergencia para cuando la cocina va desbordada: con los
// pedidos online en OFF, la web pública deja de aceptar Take Away/Delivery
// (avisando al cliente de que lo intente en unos minutos) y, por si llega
// alguno de todos modos por una carrera de tiempos, se queda en la bandeja
// de pendientes en vez de descartarse. Vuelve a ON por defecto: apagarlo es
// una decisión explícita del negocio, nunca el estado de partida.
function toggleOnlineOrdersSwitch(){
  DB.business.pedidosOnlineActivos = DB.business.pedidosOnlineActivos === false ? true : false;
  saveDB();
  renderTPV();
}

// `auto` distingue la aceptación automática (interruptor de Pedidos Online
// en ON, ver renderTpvToGo) de la manual desde la bandeja de pendientes: en
// automático nunca se puede mostrar un confirm() a nadie, así que un
// desajuste de precio/disponibilidad solo se marca en las líneas.
async function acceptOnlineOrder(orderId, auto){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return false;
  if(order.tipo === 'takeaway' || order.tipo === 'delivery'){
    // Comprobación de precio/disponibilidad frente a la carta activa actual,
    // ANTES de tocar nada: si el pedido ya está pagado (Stripe) y hay algún
    // desajuste, el personal debe confirmarlo explícitamente, porque al
    // cliente ya se le ha cobrado un importe que puede no coincidir con lo
    // que realmente se le va a servir.
    let anyMismatch = false;
    (order.items||[]).forEach(l => {
      // El nombre de la línea lleva los extras entre paréntesis: se busca por
      // el plato. Y el precio ya viene revisado con la carta al llegar
      // (revisarPreciosPedidoPublico, js/core.js), así que aquí solo cuenta
      // que sea MÁS BAJO de lo que vale el plato. Antes se exigía igual al
      // precio base, y cualquier pedido con extras o suplemento de domicilio
      // «no cuadraba»: pagado con tarjeta, no entraba solo nunca.
      const dish = platoActivoDeLinea(l);
      const minimo = dish && typeof dish.precio === 'number' ? ((typeof promoPublicaPrecio === 'function') ? promoPublicaPrecio(dish.id, dish.precio) : dish.precio) : 0;
      if(lineaWebAgotada(l) || l.price + 0.01 < minimo){
        anyMismatch = true;
      }
    });
    // ⚠️ En automático se acepta igual (decisión del dueño, 1/10: los
    // pedidos online entran SOLOS). El precio ya viene recalculado con la
    // carta al llegar (revisarPreciosPedidoPublico) y un pago de menos no
    // se da por pagado (aplicarPagoConfirmado), así que este control solo
    // conseguía dejar pedidos pagados esperando a que alguien los viera.
    // Las líneas dudosas se marcan igual más abajo (unavailableNow /
    // priceMismatch) para que el personal las vea en la comanda.
    if(anyMismatch && order.pagado && !auto){
      if(!(await confirmModal(t('msg.confirmAcceptPaidMismatch'), {danger:true, confirmLabel:t('common.accept')}))) return false;
    }

    order.status = 'abierta';
    if(typeof entContarUsoCodigo === 'function') entContarUsoCodigo(order);   // el código solo gasta un uso cuando el pedido se acepta
    const ahora = new Date().toISOString();
    if(!order.aceptadoAt) order.aceptadoAt = ahora;
    if(order.tipo === 'delivery' && !order.pinEntrega) order.pinEntrega = String(Math.floor(1000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 9000)));
    /* ⚠️ UN PEDIDO PROGRAMADO PARA MÁS ADELANTE NO SE MARCHA HOY.

       "Aceptar" solo confirma que el negocio lo ha visto y lo va a preparar —
       hasta ahora eso marchaba TODAS las líneas a cocina y asignaba
       repartidor en el acto, aunque el pedido fuera para dentro de dos
       semanas: Cocina lo enseñaba como si hubiera que cocinarlo ya, y el
       reparto automático le cargaba un pedido a un repartidor de un turno
       que ni siquiera ha llegado. Con más de un margen de aviso de
       diferencia entre ahora y la hora pedida, se acepta pero se deja
       pendiente de marchar — igual que un pedido normal que aún no se ha
       enviado a cocina. */
    const margenAntesDeMarchar = margenDeMarchaMs(order);
    const horaPedida = (order.date && order.time) ? new Date(order.date + 'T' + order.time) : null;
    const esParaMasAdelante = horaPedida && !isNaN(horaPedida) && (horaPedida.getTime() - Date.now()) > margenAntesDeMarchar;
    (order.items||[]).forEach(l => {
      const dish = platoActivoDeLinea(l);
      l.unavailableNow = lineaWebAgotada(l);
      // Los extras y el suplemento de domicilio no son un precio que no cuadra: se descuentan antes de comparar.
      const extras = (l.modificadores || []).reduce((s, m) => s + (Number(m && m.precio) || 0), 0);
      l.priceMismatch = !!(dish && typeof dish.precio === 'number' && l.promoId == null && !l.nxmGratis && l.comboId == null && Math.abs(platoPriceForOrder(dish, order) + extras - l.price) > 0.011);
      if(!l.estado && !esParaMasAdelante){
        l.estado = 'cocina';
        delete l.recogidoAt;
        l.enviadoAt = ahora;
        l.marchada = l.qty;
        if(dish) decrementDishStock(dish.id, l.qty);
        decrementMenuStock(order, l, l.qty); decrementMenuOptionStock(l, l.qty);
        (order.__aImprimir = order.__aImprimir || []).push({qty: l.qty, name: l.name, notas: l.notas, bebida: l.bebida, platoId: l.platoId, recipeId: l.recipeId});
      }
    });
    // El pedido de la web que se acepta también sale por la impresora de comandas (antes solo se veía en pantalla).
    if(order.__aImprimir && order.__aImprimir.length){ const lin = order.__aImprimir; delete order.__aImprimir; try{ printMarchadasIfEnabled(order, lin); }catch(e){ console.error(e); } }
    order.cerrada = false;
    if(esRepartoPropio(order) && !esParaMasAdelante) autoAssignRepartidor(order);
    saveDB();
    if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
    if(!auto){ renderTPV(); showToast(anyMismatch ? t('msg.orderAcceptedWithMismatch') : t('msg.orderAccepted')); }
    return true;
  }
  order.status = 'abierta';
  saveDB();
  if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  if(!auto){ renderTPV(); showToast(t('msg.orderAccepted')); }
  return true;
}

function rejectOnlineOrder(orderId){
  if(!puedeCancelar()) return;
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  requestBusinessPinAction(t('title.rejectOrder'), t('msg.confirmRejectOrder'), () => {
    // Datos del cliente guardados ANTES de mover a la papelera/borrar: una
    // vez borrado el pedido ya no hay de dónde sacarlos para el aviso manual
    // de abajo.
    const clienteNombre = order.clienteNombre;
    const {telefono: clienteTelefono, email: clienteEmail} = contactoParaAvisoDePedido(order);
    // Se avisa ANTES de mover a la papelera/borrar: una vez borrado ya no
    // queda order.clientRef al que asociar el aviso.
    if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order, 'rechazado');
    anularVentaPagoOnline(order);
    moveToTrash('order', order);
    logAudit('delete', t('audit.rejectedOnlineOrder').replace('${name}', order.clienteNombre||'?'), 'critical');
    DB.tpvOrders = DB.tpvOrders.filter(o => o.id !== orderId);
    saveDB();
    renderTPV();
    showToast(t('msg.orderRejected'));
    openOrderNotifyModal(clienteNombre, clienteTelefono, clienteEmail, 'rechazado');
  });
}

// A diferencia de rejectOnlineOrder (que solo aplica a un pedido AÚN pendiente
// de aceptar), esto cancela un pedido para llevar/delivery que YA está
// aceptado y en marcha (p.ej. se ha quedado sin un ingrediente a mitad de
// servicio). Igual que rechazar, pide PIN por ser una acción sensible que
// borra el pedido. El cliente NO recibe ningún aviso automático (su enlace
// de seguimiento cambia, pero nadie le avisa de que lo mire) — por eso, si
// dejó teléfono o email, se ofrece avisarle a mano con un clic, igual que
// ya se hace al cancelar o editar una reserva.
function cancelAcceptedOnlineOrder(orderId){
  if(!puedeCancelar()) return;
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  requestBusinessPinAction(t('title.cancelOrder'), t('msg.confirmCancelOrder'), () => {
    /* El stock ya se había descontado al aceptar el pedido (líneas ya
       "marchadas" arriba) — al cancelarlo hay que devolverlo, si no el
       contador de raciones queda corto para siempre.
       ⚠️ SOLO las raciones, NO los ingredientes. Los ingredientes se
       descuentan al COBRAR (discountStockForOrder), y este botón solo existe
       mientras el pedido NO está cobrado: devolvía a Mega Lista un consumo que
       nunca se había restado, así que cancelar un pedido de cuatro
       hamburguesas SUBÍA el stock de pan, carne y queso por encima de lo que
       había antes. Es el mismo criterio que ya se aplica en confirmVoidLine. */
    restockForVoidedItems(order.items, {includeIngredients: false});
    printAnulacionPedidoIfEnabled(order);
    const clienteNombre = order.clienteNombre;
    const {telefono: clienteTelefono, email: clienteEmail} = contactoParaAvisoDePedido(order);
    if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order, 'rechazado');
    anularVentaPagoOnline(order);
    moveToTrash('order', order);
    logAudit('delete', t('audit.cancelledOnlineOrder').replace('${name}', order.clienteNombre||'?'), 'critical');
    DB.tpvOrders = DB.tpvOrders.filter(o => o.id !== orderId);
    saveDB();
    closeModal();
    renderTPV();
    showToast(t('msg.orderCancelled'));
    openOrderNotifyModal(clienteNombre, clienteTelefono, clienteEmail, 'cancelado');
  });
}

// Aviso manual al cancelar/rechazar un pedido para llevar/domicilio — mismo
// patrón que openReservationNotifyChangeModal (js/app.js): no hay backend
// para avisar solo, así que se deja el mensaje ya escrito y un botón por
// WhatsApp y otro por email, listos para un clic. Si no dejó ni teléfono ni
// email no hay nada que ofrecer y no se abre nada.
let orderNotifyState = null;
/* El teléfono y el email del pedido son los que escribió el cliente en la web.
   Pero un pedido puede venir de una ficha de cliente ya existente (o haberse
   creado desde el TPV) y no traerlos encima: entonces no se abría nada y el
   hostelero cancelaba sin ver ningún mensaje que enviar — que es justo lo que
   contó el dueño el 12/09. Antes de rendirse se mira su ficha de cliente. */
function contactoParaAvisoDePedido(order){
  let telefono = order.clienteTelefono || '';
  let email = order.clienteEmail || '';
  if(telefono && email) return {telefono, email};
  const ficha = order.clientId
    ? (DB.clients||[]).find(c => c.id === order.clientId)
    : (order.clienteNombre ? (DB.clients||[]).find(c => (c.name||'').toLowerCase() === order.clienteNombre.toLowerCase()) : null);
  if(ficha){
    telefono = telefono || ficha.phone || '';
    email = email || ficha.email || '';
  }
  return {telefono, email};
}
function openOrderNotifyModal(nombre, telefono, email, tipo){
  // Sin ningún contacto no hay nada que ofrecer, pero callarse se lee como
  // que la app se ha tragado el aviso: se dice por qué no hay mensaje.
  if(!telefono && !email){ showToast(t('msg.orderNoContactToNotify'), 5000); return; }
  orderNotifyState = {telefono, email};
  const bizName = (DB.business && DB.business.name) || t('mn.online.ourRestaurant');
  const claveMsg = tipo === 'cancelado' ? 'msg.orderCancelledNotify' : 'msg.orderRejectedNotify';
  const msg = t(claveMsg).replace('${name}', nombre||'').replace('${biz}', bizName);
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-message-circle"></i> ${t('title.notifyOrderChange')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p style="font-size:12.5px;color:var(--muted)">${t('msg.notifyOrderHint')}</p>
    <div class="field">
      <textarea id="order-notify-text" rows="4">${escapeHtml(msg)}</textarea>
    </div>
    <div class="promo-share-actions" style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn btn-fino is-on" style="flex:1" onclick="sendOrderNotifyWhatsapp()" ${!telefono?`disabled title="${t('promo.clients.noPhone')}"`:''}><i class="ti ti-brand-whatsapp"></i> WhatsApp / SMS</button>
      <button class="btn" style="flex:1" onclick="sendOrderNotifyEmail()" ${!email?`disabled title="${t('msg.noEmail')}"`:''}><i class="ti ti-mail"></i> Email</button>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.close')}</button>
    </div>
  `);
}
function sendOrderNotifyWhatsapp(){
  const telefono = orderNotifyState && orderNotifyState.telefono;
  if(!telefono){ showToast(t('msg.noPhone')); return; }
  const tel = whatsappDeTelefono(telefono);
  if(!tel){ showToast(gl({es:'Este teléfono no parece un móvil: WhatsApp no lo abre.', ca:'Aquest telèfon no sembla un mòbil: WhatsApp no l\'obre.', en:'This number does not look like a mobile: WhatsApp will not open it.'})); return; }
  const txt = encodeURIComponent(document.getElementById('order-notify-text').value);
  window.open('https://wa.me/'+tel+'?text='+txt, '_blank', 'noopener');
  closeModal();
}
function sendOrderNotifyEmail(){
  const email = orderNotifyState && orderNotifyState.email;
  if(!email){ showToast(t('msg.noEmail')); return; }
  const bizName = (DB.business && DB.business.name) || t('mn.online.ourRestaurant');
  const subject = encodeURIComponent(t('msg.orderChangeSubject').replace('${biz}', bizName));
  const body = encodeURIComponent(document.getElementById('order-notify-text').value);
  window.location.href = 'mailto:'+encodeURIComponent(email)+'?subject='+subject+'&body='+body;
  closeModal();
}

/* ¿Puede esta sesión CANCELAR algo? (12/09)
   Cancelar una reserva, rechazar o cancelar un pedido online, anular una
   venta o quitar a alguien de la lista de espera son todas la misma clase de
   acción: deshacen algo que el negocio ya había dado por bueno, y casi
   siempre delante del cliente. El criterio del dueño es único para todas:
   **solo el propietario o un empleado con permiso de editar**.

   No basta con el PIN de negocio que ya pedían algunas: el PIN lo puede
   llegar a saber cualquiera del equipo, y varias de estas ni siquiera lo
   pedían (cancelar una reserva confirmada era un confirm() y ya). Tampoco
   basta con esconder el botón: esto se comprueba DENTRO de cada función,
   así que llamarla desde la consola tampoco sirve.

   Y avisa: el botón lleva .owner-only y no debería verse sin permiso, pero
   si por lo que sea se llega aquí, un `return` mudo se lee como una app
   rota (ver saveEmployee en CLAUDE.md). */
function puedeCancelar(){
  if(editUnlocked) return true;
  showToast(t('msg.cancelNeedsEditPermission'), 6000);
  return false;
}

// Pide el PIN del negocio antes de ejecutar una acción sensible (rechazar un
// pedido online, borrar una mesa...), en vez de un simple confirm().
let businessPinPendingAction = null;
// Su propio PIN (si entró como empleado) o el del negocio. NUNCA el de otro compañero: se compara solo con la ficha de quien tiene la sesión.
const PIN_CAMPO_ACCION = {campo: 'biz-pin-action-input', boton: 'biz-pin-action-btn', negocio: true, persona: () => { const e = empleadoDeLaSesion(); return e ? pinFrenoIdEmpleado(e.name) : ''; }};
/* El PIN de una acción sensible es para que un empleado no pueda anular una
   venta o borrar un empleado por su cuenta. Al PROPIETARIO, que ya ha
   entrado con su usuario y su PIN, volvérselo a pedir cada vez solo estorba:
   la sesión de dueño ES la autorización. Se le pide confirmación, que para
   lo que sirve de verdad -no darle a un botón sin querer- vale igual.

   Las really* siguen protegidas: comprueban esto mismo, así que llamarlas
   desde la consola sin ser dueño ni saber el PIN sigue sin funcionar. */
// 3/12 (decisión del dueño): el personal con permiso de editar confirma las acciones delicadas con SU PROPIO PIN (el que usa para entrar), y se mantiene el PIN del negocio
// como clave de apoyo. Así queda claro quién lo confirmó y no hace falta compartir una clave de todo el equipo.
function empleadoDeLaSesion(){
  try{ const id = (typeof loggedInEmployeeId === 'function') ? loggedInEmployeeId() : null; return id != null ? (DB.employees || []).find(e => e && e.id === id && e.active !== false) || null : null; }catch(e){ return null; }
}
function accionSensibleAutorizada(pin){
  if(typeof isOwnerSession === 'function' && isOwnerSession()) return true;
  const emp = empleadoDeLaSesion();
  if(emp && pinDeEmpleadoCoincide(pin, emp.pin || '1234', codigoNegocioParaPin())) return true;
  return pinDeNegocioCoincide(pin);
}

async function requestBusinessPinAction(title, desc, actionFn){
  if(typeof isOwnerSession === 'function' && isOwnerSession()){
    if(!(await confirmModal(desc, {title, danger:true}))) return;
    actionFn(null);
    return;
  }
  businessPinPendingAction = actionFn;
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-lock"></i> ${escapeHtml(title)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${escapeHtml(desc)}</p>
    <div class="field">
      <label>${t('label.accessPin')}</label>
      <small style="display:block;color:var(--muted);margin:-2px 0 6px">${escapeHtml(gl({es:'Pon tu PIN (el que usas para entrar) o el del negocio.', ca:'Posa el teu PIN (el que fas servir per entrar) o el del negoci.', en:'Enter your PIN (the one you use to sign in) or the business PIN.'}))}</small>
      <input type="password" id="biz-pin-action-input" maxlength="4" inputmode="numeric" placeholder="••••" style="letter-spacing:8px;font-size:22px;text-align:center" oninput="this.value=this.value.replace(/[^0-9]/g,'')" onkeydown="if(event.key==='Enter')confirmBusinessPinAction()">
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
      <button class="btn btn-danger" id="biz-pin-action-btn" onclick="confirmBusinessPinAction()">${t('common.confirm')}</button>
    </div>
  `);
  pinFrenoVigilar(PIN_CAMPO_ACCION);
  setTimeout(()=>document.getElementById('biz-pin-action-input')?.focus(), 50);
}
async function confirmBusinessPinAction(){
  const val = document.getElementById('biz-pin-action-input').value;
  const r = await pinProbar({...PIN_CAMPO_ACCION, comprobar: p => pinPropioCoincideAsync(p, empleadoDeLaSesion())});
  if(!r.ok){ if(!r.frenado && !r.ocupado) showToast(t('msg.pinIncorrect')); return; }
  const fn = businessPinPendingAction;
  businessPinPendingAction = null;
  closeModal();
  // El PIN ya validado se pasa a la acción — las "really*" más sensibles
  // (anular venta, borrar empleado/ingrediente/elaboración, borrar/revertir
  // pedido) lo vuelven a comprobar ellas mismas, para que el PIN sea una
  // protección real de la función y no solo de este modal: llamarlas
  // directamente desde la consola sin conocer el PIN ya no funciona.
  if(fn) fn(val);
}

// Ventas cerradas atendidas por un camarero/a en un conjunto de fechas
// (para Personal → Fichar), a partir del camareroId guardado en cada venta.
function camareroSalesInRange(empId, dateStrs){
  const dateSet = new Set(dateStrs);
  const sales = activeSales().filter(s => s.camareroId === empId && dateSet.has(s.date));   // sin anuladas ni propina (25/12)
  return {count: sales.length, total: sales.reduce((sum,s) => sum + ventaFacturada(s), 0)};
}

// Selector de camarero/a que toma la comanda, para REASIGNAR el de una mesa
// ya abierta (quien la abre se asigna solo, sin preguntar nada — ver
// confirmOpenTableOrder). Se deja "sin asignar" como opción, por si hace
// falta corregirlo o dejarlo libre temporalmente.
function renderCamareroFieldHtml(selectId, selectedId){
  // Solo empleados del área sala que sean camareros
  const camareros = DB.employees.filter(e => (e.area||'cocina') === 'sala');
  if(!camareros.length) return '';
  return `
    <div class="field">
      <label>${t('label.waiter')}</label>
      <select id="${selectId}">
        <option value="">${t('common.unassigned')}</option>
        ${camareros.map(e => `<option value="${e.id}" ${e.id===selectedId?'selected':''}>${escapeHtml(e.name)}</option>`).join('')}
      </select>
    </div>
  `;
}

// Repartidor a cargo del reparto propio de un pedido delivery (distinto del
// camarero/a que tomó el pedido): mismo pool de empleados de Sala, campo
// aparte y opcional, para no confundir "quién lo atendió" con "quién lo lleva".
// El repartidor puede ser un empleado de Sala (con PIN/color, ya dado de
// alta en Personal) o uno de los "repartidores propios" de Mi Negocio
// (colaboradores externos, solo nombre y teléfono, con acceso rápido a
// WhatsApp) — antes esa segunda lista se guardaba y editaba en Mi Negocio
// pero nunca aparecía aquí, así que no tenía ningún efecto real.
function renderRepartidorFieldHtml(selectId, selectedValue){
  const empleados = DB.employees.filter(e => (e.area||'cocina') === 'sala');
  const couriers = (DB.business && DB.business.ownCouriers) || [];
  if(!empleados.length && !couriers.length) return '';
  return `
    <div class="field">
      <label>${t('label.deliveryRider')}</label>
      <select id="${selectId}">
        <option value="">${t('common.unassigned')}</option>
        ${empleados.length ? `<optgroup label="${t('label.staff')}">${empleados.map(e => `<option value="emp:${e.id}" ${selectedValue===`emp:${e.id}`?'selected':''}>${escapeHtml(e.name)}</option>`).join('')}</optgroup>` : ''}
        ${couriers.length ? `<optgroup label="${t('mn.couriers.title')}">${couriers.map(c => `<option value="courier:${c.id}" ${selectedValue===`courier:${c.id}`?'selected':''}>${escapeHtml(c.nombre)}</option>`).join('')}</optgroup>` : ''}
      </select>
    </div>
  `;
}

// A partir del valor del <select> (emp:123 / courier:456), devuelve
// {repartidorId, repartidorCourierId} listos para guardar en el pedido.
function parseRepartidorFieldValue(raw){
  if(!raw) return {repartidorId:null, repartidorCourierId:null};
  if(raw.startsWith('emp:')) return {repartidorId: parseInt(raw.slice(4)), repartidorCourierId:null};
  if(raw.startsWith('courier:')) return {repartidorId:null, repartidorCourierId: parseInt(raw.slice(8))};
  return {repartidorId:null, repartidorCourierId:null};
}

function orderTotal(order){
  const bruto = (order.items||[]).reduce((sum, line) => sum + line.price * line.qty, 0), ahorro = roundMoney(tpvNxMAhorro(order) + tpvComboAhorro(order));
  // Siempre en céntimos justos (25/12): 9,50 + 3 × 2,35 + 3,10 suma 19,650000000000002, y con un 50 % de descuento el ticket redondeaba 9,825 para un lado y
  // el IVA (ivaDeTicketPorTipo, que parte de céntimos) para el otro: base + IVA no eran lo cobrado por un céntimo.
  return roundMoney(bruto - ahorro + (order.costeEnvio || 0));
}

/* ───────── PROMOCIÓN «LLEVA N, PAGA M» (2×1, 3×2…), 18/12 — SOLO en el TPV (no se publica a la web) ─────────
   Las líneas de un plato con esa promo llevan `line.nxm = {id, n, m}` y su precio NORMAL. De cada n unidades de ese plato en la cuenta se
   regalan n − m, las MÁS BARATAS. Tres tiempos, para no tocar ninguna ruta de edición de la comanda:
   1) mientras se toma nota: `orderTotal` resta `tpvNxMAhorro` (el total ya sale bien) y la línea queda como está;
   2) al cobrar (`tpvNxMMaterializar`, en openPaymentModal / finalizeCharge / finalizeSplitOrder): las unidades regaladas pasan a una línea
      aparte de precio 0 (`nxmGratis`), así el ticket, el IVA, el stock y la venta ven lo que de verdad se cobra;
   3) al volver a la comanda (`tpvNxMDesmaterializar`, al pintarla) se deshace: se vuelve a poder editar con normalidad.
   Sin ninguna línea `nxm` todo esto no hace nada. */
function tpvNxMGrupos(order){
  const g = {};
  (order.items || []).forEach(l => { if(l && l.nxm) (g[l.nxm.id + '|' + (l.platoId != null ? l.platoId : l.name)] = g[l.nxm.id + '|' + (l.platoId != null ? l.platoId : l.name)] || []).push(l); });
  return Object.values(g);
}
function tpvNxMGratisEsperadas(lineas){
  const { n, m } = lineas[0].nxm;
  const T = lineas.reduce((s, l) => s + l.qty, 0);
  return Math.floor(T / n) * (n - m);
}
function tpvNxMAhorro(order){
  let ahorro = 0;
  tpvNxMGrupos(order).forEach(lineas => {
    const yaGratis = lineas.filter(l => l.nxmGratis).reduce((s, l) => s + l.qty, 0);
    let faltan = tpvNxMGratisEsperadas(lineas) - yaGratis;
    if(faltan <= 0) return;
    // las unidades de pago, de la más barata a la más cara
    lineas.filter(l => !l.nxmGratis).slice().sort((a, b) => a.price - b.price).forEach(l => {
      const k = Math.min(faltan, l.qty); ahorro += k * l.price; faltan -= k;
    });
  });
  return roundMoney(ahorro);
}
function tpvNxMMaterializar(order){ tpvNxMMaterializarSolo(order); tpvComboMaterializar(order); }
function tpvNxMMaterializarSolo(order){
  if(!order || !(order.items || []).some(l => l && l.nxm)) return;
  tpvNxMGrupos(order).forEach(lineas => {
    const yaGratis = lineas.filter(l => l.nxmGratis).reduce((s, l) => s + l.qty, 0);
    let faltan = tpvNxMGratisEsperadas(lineas) - yaGratis;
    if(faltan <= 0) return;
    lineas.filter(l => !l.nxmGratis).slice().sort((a, b) => a.price - b.price).forEach(l => {
      if(faltan <= 0) return;
      const k = Math.min(faltan, l.qty); faltan -= k;
      const marchadas = Math.min(k, l.marchada || 0);
      const libre = Object.assign({}, l, {lineId: genId(), qty: k, price: 0, nxmBase: l.price, nxmGratis: true, marchada: marchadas || undefined, promoTxt: l.promoTxt});
      if(!libre.marchada) delete libre.marchada;
      if(l.modificadores) libre.modificadores = l.modificadores.map(x => Object.assign({}, x));
      l.qty -= k; if(l.marchada) l.marchada = Math.max(0, l.marchada - marchadas);
      order.items.splice(order.items.indexOf(l) + 1, 0, libre);
      if(l.qty <= 0) order.items.splice(order.items.indexOf(l), 1);
    });
  });
}
// Dos líneas se pueden fundir en una SOLO si son la misma en todo lo que importa (notas, extras, tanda, vale, pagada online): si no, se perdería una nota.
function tpvLineaIgual(a, b){
  const mods = x => JSON.stringify((x.modificadores || []).map(m => [m.nombre, Number(m.precio) || 0]).sort());
  return (a.tanda || '') === (b.tanda || '') && (a.vale || 1) === (b.vale || 1) && (a.notas || '') === (b.notas || '') && mods(a) === mods(b) && !!a.pagadoOnline === !!b.pagadoOnline && !!a.bebida === !!b.bebida;
}
function tpvNxMDesmaterializar(order){ tpvNxMDesmaterializarSolo(order); tpvComboDesmaterializar(order); }
function tpvNxMDesmaterializarSolo(order){
  if(!order || !(order.items || []).some(l => l && l.nxmGratis)) return;
  order.items.filter(l => l.nxmGratis).forEach(libre => {
    const pago = order.items.find(l => !l.nxmGratis && l.nxm && libre.nxm && l.nxm.id === libre.nxm.id && l.platoId === libre.platoId && l.price === libre.nxmBase && tpvLineaIgual(l, libre));
    if(pago){ pago.qty += libre.qty; if(libre.marchada) pago.marchada = (pago.marchada || 0) + libre.marchada; }
    else { libre.price = libre.nxmBase; delete libre.nxmGratis; delete libre.nxmBase; return; }
    order.items.splice(order.items.indexOf(libre), 1);
  });
}

/* COMBOS en el TPV (18/12): misma idea que el 2×1 —mientras se toma nota `orderTotal` resta `tpvComboAhorro`; al cobrar `tpvComboMaterializar` pasa
   cada unidad del combo a una línea de 1 unidad con su precio repartido (IVA por línea correcto) y al volver a la comanda se deshace—. El cálculo es
   `comboCalcular` (js/core.js). No entran las líneas con 2×1 ni las ya materializadas. */
function tpvComboLineasUsables(order){
  // Nunca sobre lo que ya llegó resuelto: pedidos de la web (los descuenta la app al recibirlos) y líneas pagadas online (el cliente ya pagó ESE precio).
  if(order.origenOnline) return [];
  return (order.items || []).filter(l => l && !l.nxm && !l.nxmGratis && !l.comboId && !l.pagadoOnline && !l.pagoOnlinePendiente && l.platoId != null && l.price > 0);
}
function tpvComboCalcular(order){
  if(typeof comboCalcular !== 'function' || typeof combosActivosAhora !== 'function') return {ahorro: 0, sets: []};
  const combos = combosActivosAhora(); if(!combos.length) return {ahorro: 0, sets: []};
  return comboCalcular(tpvComboLineasUsables(order).map(l => ({ref: l, id: String(l.platoId), price: l.price, qty: l.qty})), combos.map(c => Object.assign({}, c, {comboPlatos: (c.comboPlatos || []).map(x => ({id: String(x.id), nombre: x.nombre}))})));
}
function tpvComboAhorro(order){ return order && (order.items || []).length ? tpvComboCalcular(order).ahorro : 0; }
function tpvComboMaterializar(order){
  if(!order || !(order.items || []).length) return;
  const {sets} = tpvComboCalcular(order);
  sets.forEach(st => st.partes.forEach(pt => {
    const l = pt.ref, idx = order.items.indexOf(l); if(idx < 0 || l.qty < 1) return;
    const marchada = (l.marchada || 0) > 0 ? 1 : 0;
    const nueva = Object.assign({}, l, {lineId: genId(), qty: 1, price: pt.nuevo, comboBase: l.price, comboId: st.combo.id});
    if(l.modificadores) nueva.modificadores = l.modificadores.map(x => Object.assign({}, x));
    if(marchada) nueva.marchada = 1; else delete nueva.marchada;
    l.qty -= 1; if(marchada) l.marchada = Math.max(0, l.marchada - 1);
    order.items.splice(idx + 1, 0, nueva);
    if(l.qty <= 0) order.items.splice(order.items.indexOf(l), 1);
  }));
}
function tpvComboDesmaterializar(order){
  if(!order || !(order.items || []).some(l => l && l.comboId)) return;
  order.items.filter(l => l.comboId).forEach(c => {
    const pago = order.items.find(l => !l.comboId && !l.nxmGratis && l.platoId === c.platoId && l.price === c.comboBase && tpvLineaIgual(l, c));
    if(pago){ pago.qty += c.qty; if(c.marchada) pago.marchada = (pago.marchada || 0) + c.marchada; order.items.splice(order.items.indexOf(c), 1); }
    else { c.price = c.comboBase; delete c.comboId; delete c.comboBase; }
  });
}

// Cuánto de esta comanda ya se cobró aparte, por móvil, antes de llegar a
// caja (autopedido de mesa con "Pagar ahora", QR por comensal — ver la rama
// 'pedido' tipo 'mesa' en initPublicRequestsListener, js/core.js). Solo
// cuenta lo YA CONFIRMADO por el banco (line.pagadoOnline), nunca lo
// pendiente de confirmar (line.pagoOnlinePendiente) — así un pago que
// fallara o nunca llegase a confirmarse no le regala comida a nadie.
// orderTotal() sigue representando el valor total de lo servido (para
// contabilidad); esto es aparte, para saber cuánto queda por cobrar en caja.
function orderAmountPaidOnline(order){
  // Pedido para llevar / a domicilio pagado ENTERO por internet (Stripe):
  // lo que confirmó el pago. Faltaba (1/10): el pedido pagado seguía
  // diciendo «Cobrar · 25 €», al pulsarlo se cobraba OTRA vez en caja, y si
  // nadie lo pulsaba la venta no se apuntaba en ningún sitio.
  if(order && order.pagado && !order.pagoInsuficiente){
    const pagado = parseFloat(order.pagoImporte);
    if(pagado > 0) return roundMoney(pagado + (order.depositAmount || 0));
  }
  const itemsPaid = (order.items||[]).filter(l => l.pagadoOnline).reduce((sum, l) => sum + l.price * l.qty, 0);
  // order.depositAmount: señal de la reserva vinculada, ya cobrada aparte
  // (ver confirmOpenTableOrder) — se resta igual que lo pagado por móvil,
  // para que el cliente no la pague dos veces al cobrar la mesa.
  // Lo pagado desde la carta por QR (cuenta de la mesa, todo o una parte),
  // solo lo ya confirmado por Stripe (ver aplicarPagoMesaQr, js/core.js).
  const qr = (order.pagosMesaQr || []).reduce((s, p) => s + (Number(p && p.importe) || 0), 0);
  return itemsPaid + qr + (order.propinaPagadaOnline || 0) + (order.depositAmount || 0);
}

// Coste real de ingredientes de todo lo vendido en un pedido/venta, a
// partir del escandallo de cada receta — para saber el margen real de esa
// mesa concreta, no solo lo cobrado. Solo cuenta líneas con receta
// vinculada; lo que no tiene receta (p.ej. un extra manual) no suma coste.
function orderFoodCost(order){
  return (order.items||[]).reduce((sum, line) => {
    // Usa el coste estampado en la venta (costeUnitario/costeUnitario por
    // selección de menú) si ya existe — pedido todavía abierto sin cobrar
    // (nunca lo tiene) cae al cálculo en vivo de siempre.
    let costePorUnidad = 0;
    if(line.recipeId) costePorUnidad = costoUnitarioDeLinea(line);
    else if(Array.isArray(line.menuSelections)){
      costePorUnidad = line.menuSelections.reduce((s,sel) => {
        if(!sel.recipeId) return s;
        if(sel.costeUnitario != null) return s + sel.costeUnitario;
        const r = getRecipe(sel.recipeId);
        return s + (r ? recipeCost(r) : 0);
      }, 0);
    }
    return sum + costePorUnidad * line.qty;
  }, 0);
}

// Etiqueta del pedido para TPV, cocina y ticket: los tickets rápidos de mostrador se llaman "Pedido Express".
function togoOrderLabel(order){
  if(order.express) return t('title.expressOrder');
  return order.tipo==='delivery' ? t('label.deliveryShort') : t('label.takeawayShort');
}

function openTableOrder(tableId, orderId){
  // Una mesa con pedido ya empezado se abre en «Pedido» (lo que hay y el cobro); una vacía, en «Tomar nota» (7/11).
  const abrirPedido = o => { tpvOrderMobilePane = (o && (o.items||[]).length) ? 'comanda' : 'carta'; };
  if(orderId){
    abrirPedido(DB.tpvOrders.find(o => o.id === orderId));
    if(typeof tpvMarcarAvisosVistos === 'function') tpvMarcarAvisosVistos(DB.tpvOrders.find(o => o.id === orderId));
    renderTableOrderModal(orderId);
    return;
  }
  const order = getOpenOrderForTable(tableId);
  if(order){
    /* Se puede abrir y ayudar en la mesa de un compañero (María toma nota y Pedro trae las bebidas): NO se bloquea nada, solo se dice de quién es. */
    const yo = typeof tpvEmpleadoSesion === 'function' ? tpvEmpleadoSesion() : null;
    if(yo && order.camareroId && order.camareroId !== yo){
      const otro = (DB.employees || []).find(e => e.id === order.camareroId);
      if(otro) showToast(gl({es:'Esta mesa la lleva ' + otro.name + '. Puedes ayudar.', ca:'Aquesta taula la porta ' + otro.name + '. Pots ajudar.', en:'This table is ' + otro.name + '\'s. You can help out.'}));
    }
    abrirPedido(order); if(typeof tpvMarcarAvisosVistos === 'function') tpvMarcarAvisosVistos(order); renderTableOrderModal(order.id); return;
  }
  tpvOrderMobilePane = 'carta';
  openNewOrderPaxModal(tableId);
}

function getTodayPendingReservations(){
  const today = todayStr();
  return DB.reservations.filter(r => r.date === today && (
    (r.status === 'confirmada' && !r.llegada) ||
    // Si la llegada ya se marcó desde la pestaña Reservas (toggleReservaLlegada,
    // que solo cambia el estado y no abre ninguna comanda) pero la señal
    // cobrada online todavía no se ha aplicado a ninguna mesa, la reserva
    // sigue apareciendo aquí — si no, en cuanto se marcaba la llegada
    // desaparecía de "Ya tiene reserva" y la señal se quedaba huérfana para
    // siempre: al cerrar la mesa como cliente de paso, se le cobraba al
    // cliente el importe completo, la señal ya pagada aparte.
    (r.status === 'completada' && r.llegada && (r.depositSalePending||0) > 0)
  )).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
}

function openNewOrderPaxModal(tableId){
  const table = DB.tables.find(t=>t.id===tableId);
  if(repararSenalesAMano()) saveDB();
  const pendingReservas = getTodayPendingReservations();
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-users"></i> ${t('title.openTable')}${table?` — ${escapeHtml(mesaNombreClaro(table))}`:''}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="field">
      <label>${t('label.clientType')}</label>
      <div class="ao-tipo" role="radiogroup" aria-label="${escapeHtml(t('label.clientType'))}">
        <label class="ao-op"><input type="radio" name="new-order-tipo-cliente" value="paso" checked onchange="toggleNewOrderReservaField()"><span>${t('label.walkInClient')}</span></label>
        <label class="ao-op${!pendingReservas.length ? ' is-off' : ''}"><input type="radio" name="new-order-tipo-cliente" value="reserva" onchange="toggleNewOrderReservaField()" ${!pendingReservas.length?'disabled':''}><span>${t('label.hasReservation')}${pendingReservas.length ? ` (${pendingReservas.length} ${t('common.today')})` : ''}</span></label>
      </div>
      ${!pendingReservas.length ? `<small class="ao-nota">${escapeHtml(gl({es:'No quedan reservas por llegar hoy.', ca:'No queden reserves per arribar avui.', en:'No reservations left to arrive today.'}))}</small>` : ''}
    </div>
    <div class="field" id="new-order-reserva-field" style="display:none">
      <label>${t('label.selectReservation')}</label>
      <select id="new-order-reserva-sel">
        ${pendingReservas.map(r=>{
          const client = DB.clients.find(c=>c.id===r.clientId);
          const name = client ? client.name : (r.clientName||'—');
          return `<option value="${r.id}">${escapeHtml(r.time)} · ${escapeHtml(name)} · ${escapeHtml(String(r.people))} ${t('common.persAbbr')}</option>`;
        }).join('')}
      </select>
    </div>
    <div class="field" id="new-order-pax-field">
      <label>${t('label.howManyPeople')}</label>
      <input type="number" id="new-order-pax" min="1" max="50" value="2">
      <label style="margin-top:8px">${t('label.walkInClientOptional')}</label>
      <div style="position:relative">
        <input type="text" id="new-order-client-name" placeholder="${t('ph.walkInClientName')}" autocomplete="off" oninput="runTypeahead('new-order-client-name')" onfocus="runTypeahead('new-order-client-name')" onblur="setTimeout(()=>hideTypeahead('new-order-client-name'),150)">
        <div id="new-order-client-name-results" class="typeahead-results" style="display:none"></div>
      </div>
      <small style="color:var(--muted)">${t('label.walkInClientHint')}</small>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="confirmOpenTableOrder(${tableId})">${t('title.openTable')}</button>
    </div>
  `);
  attachTypeahead('new-order-client-name', 'new-order-client-name-results',
    q => DB.clients.filter(c => c.name.toLowerCase().includes(q)),
    c => escapeHtml(c.name),
    c => { document.getElementById('new-order-client-name').value = c.name; });
}

function toggleNewOrderReservaField(){
  const isReserva = document.querySelector('input[name="new-order-tipo-cliente"]:checked').value === 'reserva';
  document.getElementById('new-order-reserva-field').style.display = isReserva ? '' : 'none';
  document.getElementById('new-order-pax-field').style.display = isReserva ? 'none' : '';
}

async function confirmOpenTableOrder(tableId){
  const tipo = document.querySelector('input[name="new-order-tipo-cliente"]:checked')?.value || 'paso';
  let pax, clienteNombre = '', clientId = null, reservationId = null, depositToApply = 0;
  if(tipo === 'reserva'){
    const resId = parseInt(document.getElementById('new-order-reserva-sel').value);
    const r = DB.reservations.find(x=>x.id===resId);
    if(!r){ showToast(t('msg.selectReservation')); return; }
    pax = r.people;
    clientId = r.clientId;
    const client = DB.clients.find(c=>c.id===r.clientId);
    clienteNombre = client ? client.name : (r.clientName||'');
    reservationId = r.id;
    // Si esta reserva pagó una señal (ya registrada como venta aparte el
    // día que se cobró de verdad, ver 'pago_confirmado' en js/core.js), se
    // traslada aquí para descontarla del total quel se cobre en esta mesa
    // — si no, el cliente pagaría la señal dos veces. Se consume ahora
    // (depositSalePending a 0) para que no se pueda aplicar dos veces si la
    // mesa se abre/cierra/reabre varias veces para la misma reserva.
    if(r.depositSalePending){
      depositToApply = r.depositSalePending;
      r.depositSalePending = 0;
    }
    // Marca la llegada y, sobre todo, actualiza la mesa de la reserva a la
    // mesa REAL donde se sienta (no solo si estaba sin asignar): si la sala
    // se reorganiza sobre la marcha, la reserva no debe quedar "atada" a una
    // mesa distinta a la que de verdad se está usando.
    setReservationArrival(r.id, true, tableId);
  }else{
    pax = parseInt(document.getElementById('new-order-pax').value) || 0;
    if(pax <= 0){ showToast(t('msg.indicatePax')); return; }
    // Un descuido de un dígito de más (500 en vez de 50) consumiría de golpe
    // casi todo el aforo del turno configurado, bloqueando reservas online
    // reales sin ningún aviso — el atributo max del campo no basta por sí
    // solo, así que se acota también aquí.
    pax = Math.min(pax, 50);
    // Antes "Cliente de paso" nunca vinculaba clientId: un habitual con una
    // alergia grave registrada en su ficha, sentado directamente en una
    // mesa (el caso más común, sin pasar por reserva), no disparaba ningún
    // aviso de alergia ni en sala ni en cocina — el único aviso posible era
    // que el camarero se acordara de teclearla a mano. Si el nombre
    // tecleado aquí coincide con un cliente ya dado de alta, se vincula
    // igual que ya hace el flujo de reserva, y el aviso de alergias
    // (orderAllergyWarningHtml) empieza a funcionar también en este caso.
    const typedName = (document.getElementById('new-order-client-name')?.value || '').trim();
    if(typedName){
      const matched = DB.clients.find(c => c.name.trim().toLowerCase() === typedName.toLowerCase());
      if(matched){ clientId = matched.id; clienteNombre = matched.name; }
      else clienteNombre = typedName;
    }
    // Aviso (no bloqueante) si se va a sentar a alguien sin reserva en una
    // mesa que tiene una reserva próxima (dentro de la ventana de 90 min) —
    // el camarero decide si sentar igualmente porque sabe que esa mesa se
    // habrá ido a tiempo, en vez de impedírselo del todo.
    const upcoming = getUpcomingReservationForTable(tableId);
    if(upcoming){
      const client = DB.clients.find(c=>c.id===upcoming.clientId);
      const name = client ? client.name : (upcoming.clientName||'');
      if(!(await confirmModal(t('msg.confirmSeatDespiteReservation').replace('${time}', upcoming.time).replace('${name}', name).replace('${people}', upcoming.people), {icon:'ti-alert-triangle'}))) return;
      // Antes este aviso no dejaba rastro: si luego llegaba el cliente de
      // la reserva y la mesa estaba ocupada, no había forma de revisar que
      // ya se había avisado y quién decidió sentar al walk-in de todas
      // formas. Queda registrado en el mismo log de auditoría que ya usan
      // otras acciones de TPV.
      logAudit('reservation_warning_dismissed', t('audit.seatedDespiteReservation').replace('${table}', mesaNombreClaro(DB.tables.find(t=>t.id===tableId))||'').replace('${name}', name).replace('${time}', upcoming.time));
    }
  }
  // Si quien está fichado ahora mismo entró con su propio PIN de empleado,
  // la app ya sabe quién es — se asigna solo, sin preguntar nada. Si entra
  // como propietario (sin identidad de empleado concreta), también se
  // asigna solo: la mesa queda a nombre de "Propietario" en vez de pedirle
  // elegir a un camarero a mano cada vez que abre una mesa.
  const loggedEmployeeId = loggedInEmployeeId();
  const camareroId = loggedEmployeeId;
  const openedByOwner = loggedEmployeeId === null;

  const order = {id: genId(), tableId, tipo:'mesa', pax, clienteNombre, clientId, reservationId, camareroId, openedByOwner, status:'abierta', items:[], tandas:[], createdAt: new Date().toISOString(), depositAmount: depositToApply || undefined};
  DB.tpvOrders.push(order);
  saveDB();
  renderTableOrderModal(order.id);
}

// Liberar una mesa abierta por error (0 platos), sin salir del TPV. Antes
// la única forma de deshacer un "Abrir mesa" a la mesa equivocada era ir a
// Mi Negocio > Operativa y borrar la mesa física entera del plano de sala
// — un efecto colateral desproporcionado solo para deshacer un mis-clic.
async function releaseEmptyTable(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || (order.items||[]).length) return;
  if(!(await confirmModal(t('msg.confirmReleaseEmptyTable')))) return;
  DB.tpvOrders = DB.tpvOrders.filter(o => o.id !== orderId);
  saveDB();
  closeModal();
  renderTPV();
}

// Una carta es de bebidas si se creó en el área de Sala (campo area==='sala').
// Para cartas antiguas sin ese campo, se mantiene la detección por nombre
// (p.ej. "Bebidas", "Carta de Bebidas"). El resto se consideran de comida.
function isBebidaCarta(c){
  if(c && c.area) return c.area === 'sala';
  return /bebida/i.test(c.nombre||'');
}

function findCartaSeccion(secId){
  for(const c of getActiveCartas()){
    const sec = (c.secciones||[]).find(s=>s.id===secId);
    if(sec) return sec;
  }
  return null;
}
function isSeccionBebida(secId){
  for(const c of (DB.cartas||[])){
    if((c.secciones||[]).some(s=>s.id===secId)) return isBebidaCarta(c);
  }
  return false;
}

/* MENÚ PASO A PASO EN EL TPV (12/11, pedido del dueño: «como en la web de pedidos»). Antes salían TODOS los apartados de golpe, en el
   estilo viejo. Ahora se elige un apartado cada vez —primeros, segundos, postres…— con barra de progreso; elegir una opción avanza solo,
   «Atrás» corrige y el último botón dice «Añadir al pedido · total». Se pintan todos los apartados y se muestra uno (confirmAddMenuToOrder
   sigue leyendo los radios de todos, así que no cambia nada de lo que se guarda).
   ⚠️ Una opción CON extras (modificadores) NO avanza sola: el camarero tiene que poder marcarlos; ahí manda «Siguiente».
   ⚠️ Nada viene marcado por defecto salvo que solo haya UNA opción disponible: con el primero preseleccionado, un toque distraído en
   «Siguiente» servía un plato que nadie había pedido. */
let tpvMenuPaso = null;   // {orderId, menuId, idx, picks:{grupoId: opcionId}}
function openMenuConfigModal(orderId, menuId, conservar){
  const m = DB.menus.find(x=>x.id===menuId);
  if(!m) return;
  const grupos = m.grupos || [];
  const previo = (conservar && tpvMenuPaso && tpvMenuPaso.orderId === orderId && tpvMenuPaso.menuId === menuId) ? tpvMenuPaso : null;
  tpvMenuPaso = {orderId, menuId, idx: previo ? previo.idx : 0, picks: previo ? previo.picks : {}};
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-list-details"></i> ${escapeHtml(tItem(m))} · ${fmtMoney(m.precio)}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    <div class="tp-mp-cab"><div class="tp-mp-eye" id="tp-mp-eye"></div><div class="tp-mp-prog" aria-hidden="true"><i id="tp-mp-prog-i"></i></div></div>
    ${grupos.map((g, gi) => {
      /* Marcar una opción como agotada tiene que impedir pedirla, no solo avisar: se deshabilita. */
      const libres = (g.opciones||[]).filter(o => o.disponible !== false);
      const pick = tpvMenuPaso.picks[g.id];
      return `
      <fieldset class="tp-mp-g" data-step="${gi}" ${gi === tpvMenuPaso.idx ? '' : 'hidden'}>
        <legend>${escapeHtml(tItem(g))}</legend>
        ${(g.opciones||[]).map(o => {
          const marcada = o.disponible !== false && (pick != null ? pick === o.id : libres.length === 1);
          return `
          <div class="tp-mp-fila${o.disponible===false?' off':''}">
            <label class="tp-mp-opt">
              <input type="radio" name="menu-grupo-${g.id}" value="${o.id}" ${marcada?'checked':''} ${o.disponible===false?'disabled':''} onchange="tpvMenuElegida(${gi}, ${g.id}, ${o.id})">
              <span class="tp-mp-n">${escapeHtml(tItem(o))}</span>
              ${o.suplemento ? `<span class="tp-mp-p">+${fmtMoney(o.suplemento)}</span>` : ''}${o.disponible===false ? ` <span class="badge badge-red txt-xs"><i class="ti ti-flame-off"></i> ${t('common.unavailable')}</span>` : ''}
            </label>
            <button type="button" class="tp-mp-i" data-tip="${t('label.dishInfo')}" aria-label="${t('label.dishInfo')}" onclick="event.preventDefault();event.stopPropagation();openDishInfoModal(${o.recipeId||'null'}, '${escapeJsAttr(tItem(o))}', '', 'openMenuConfigModal(${orderId}, ${menuId}, true)')"><i class="ti ti-info-circle"></i></button>
          </div>
          ${(o.modificadores||[]).length ? `<div class="menu-extras-${g.id}-${o.id} tp-mp-extras" style="display:${marcada?'block':'none'}">
            ${o.modificadores.map(mod => `
              <label class="tp-mp-mod">
                <input type="checkbox" class="menu-mod-${g.id}" data-opcion="${o.id}" data-mod-id="${mod.id}" onchange="tpvMenuRefrescar()">
                ${escapeHtml(tItem(mod))}${mod.precio ? ` <span class="tp-mp-p">+${fmtMoney(mod.precio)}</span>` : ''}${(mod.allergens || []).length ? modAlergResumen(mod) : ''}
              </label>
            `).join('')}
          </div>` : ''}`;
        }).join('')}
      </fieldset>`;
    }).join('')}
    <div class="modal-footer">
      <button class="btn" id="tp-mp-atras" onclick="tpvMenuAtras(${orderId})"></button>
      <button class="btn btn-primary" id="tp-mp-sig" onclick="tpvMenuSiguiente()"></button>
    </div>
  `);
  tpvMenuIr(tpvMenuPaso.idx);
}

function tpvMenuMenu(){ return tpvMenuPaso ? DB.menus.find(x => x.id === tpvMenuPaso.menuId) : null; }
// Un apartado está resuelto si hay algo marcado, o si no tiene ninguna opción disponible (no se puede atascar a nadie en él).
function tpvMenuGrupoResuelto(g){
  if(!g) return true;
  if(!(g.opciones||[]).some(o => o.disponible !== false)) return true;
  return !!document.querySelector(`input[name="menu-grupo-${g.id}"]:checked`);
}
function tpvMenuIr(i){
  const m = tpvMenuMenu(); if(!m) return;
  const grupos = m.grupos || [], n = grupos.length;
  if(!n) return;
  tpvMenuPaso.idx = Math.max(0, Math.min(n - 1, i));
  document.querySelectorAll('.tp-mp-g').forEach(f => { f.hidden = +f.dataset.step !== tpvMenuPaso.idx; });
  const modal = document.getElementById('modal-box'); if(modal) modal.scrollTop = 0;
  tpvMenuRefrescar();
}
function tpvMenuRefrescar(){
  const m = tpvMenuMenu(); if(!m) return;
  const grupos = m.grupos || [], n = grupos.length, i = tpvMenuPaso.idx, g = grupos[i];
  const eye = document.getElementById('tp-mp-eye');
  if(eye) eye.textContent = gl({es:`Paso ${i+1} de ${n}`, ca:`Pas ${i+1} de ${n}`, en:`Step ${i+1} of ${n}`}) + ' · ' + tItem(g);
  const bar = document.getElementById('tp-mp-prog-i'); if(bar) bar.style.width = ((i + 1) / n * 100) + '%';
  const atras = document.getElementById('tp-mp-atras');
  if(atras) atras.textContent = i === 0 ? t('common.cancel') : gl({es:'Atrás', ca:'Enrere', en:'Back'});
  // Total con suplementos y extras de lo elegido hasta ahora (lo que llevará el botón del último paso)
  let extra = 0;
  grupos.forEach(gr => {
    const sel = document.querySelector(`input[name="menu-grupo-${gr.id}"]:checked`);
    const o = sel && (gr.opciones||[]).find(x => x.id === parseInt(sel.value));
    if(!o) return;
    extra += o.suplemento || 0;
    document.querySelectorAll(`.menu-mod-${gr.id}:checked`).forEach(el => {
      if(parseInt(el.dataset.opcion) !== o.id) return;
      const mod = (o.modificadores||[]).find(x => x.id === parseInt(el.dataset.modId));
      if(mod) extra += mod.precio || 0;
    });
  });
  const sig = document.getElementById('tp-mp-sig');
  if(sig){
    const ultimo = i >= n - 1;
    sig.disabled = !tpvMenuGrupoResuelto(g);
    sig.innerHTML = ultimo
      ? `<i class="ti ti-plus"></i> ${t('btn.addToOrder')} · ${fmtMoney((m.precio||0) + extra)}`
      : `${gl({es:'Siguiente', ca:'Següent', en:'Next'})}: ${escapeHtml(tItem(grupos[i + 1]))} <i class="ti ti-arrow-right"></i>`;
  }
}
function tpvMenuElegida(gi, grupoId, opcionId){
  const m = tpvMenuMenu(); if(!m) return;
  tpvMenuPaso.picks[grupoId] = opcionId;
  const g = (m.grupos||[])[gi], o = g && (g.opciones||[]).find(x => x.id === opcionId);
  // Los extras solo se ven (y solo cuentan) en la opción elegida
  document.querySelectorAll(`[class*="menu-extras-${grupoId}-"]`).forEach(el => el.style.display = 'none');
  const extrasDiv = document.querySelector(`.menu-extras-${grupoId}-${opcionId}`); if(extrasDiv) extrasDiv.style.display = 'block';
  document.querySelectorAll(`.menu-mod-${grupoId}`).forEach(el => { if(parseInt(el.dataset.opcion) !== opcionId) el.checked = false; });
  tpvMenuRefrescar();
  // Avanza solo, salvo en el último apartado (ahí está «Añadir») y cuando la opción lleva extras que marcar
  if(gi >= (m.grupos||[]).length - 1 || (o && (o.modificadores||[]).length)) return;
  clearTimeout(tpvMenuElegida._t);
  tpvMenuElegida._t = setTimeout(() => { if(tpvMenuPaso && tpvMenuPaso.idx === gi) tpvMenuIr(gi + 1); }, 260);
}
function tpvMenuAtras(orderId){
  if(!tpvMenuPaso || tpvMenuPaso.idx === 0){ tpvMenuPaso = null; renderTableOrderModal(orderId); return; }
  tpvMenuIr(tpvMenuPaso.idx - 1);
}
function tpvMenuSiguiente(){
  const m = tpvMenuMenu(); if(!m) return;
  const g = (m.grupos||[])[tpvMenuPaso.idx];
  if(!tpvMenuGrupoResuelto(g)) return;
  if(tpvMenuPaso.idx >= (m.grupos||[]).length - 1){ const o = tpvMenuPaso.orderId, mi = tpvMenuPaso.menuId; tpvMenuPaso = null; confirmAddMenuToOrder(o, mi); }
  else tpvMenuIr(tpvMenuPaso.idx + 1);
}
function confirmAddMenuToOrder(orderId, menuId){
  const order = DB.tpvOrders.find(o=>o.id===orderId);
  const m = DB.menus.find(x=>x.id===menuId);
  if(!order || !m) return;
  if(esPedidoSoloLectura(order)) return;
  if(edicionBloqueadaPorCuentaDividida(order)) return;
  let suplementoTotal = 0;
  let extrasTotal = 0;
  const selections = (m.grupos||[]).map(g => {
    const selectedId = parseInt(document.querySelector(`input[name="menu-grupo-${g.id}"]:checked`)?.value);
    const o = (g.opciones||[]).find(x=>x.id===selectedId) || (g.opciones||[])[0];
    if(!o) return {grupoNombre: g.nombre, opcionNombre:'', recipeId:null, suplemento:0, modificadores:[]};
    suplementoTotal += o.suplemento||0;
    const selectedMods = [...document.querySelectorAll(`.menu-mod-${g.id}:checked`)]
      .filter(el => parseInt(el.dataset.opcion) === o.id)
      .map(el => (o.modificadores||[]).find(mod => mod.id === parseInt(el.dataset.modId)))
      .filter(Boolean);
    const modExtra = selectedMods.reduce((s,mod) => s + (mod.precio||0), 0);
    extrasTotal += modExtra;
    /* `grupoId`/`opcionId` para poder descontar las raciones DE ESA OPCIÓN
       ("quedan 8 merluzas"), que es donde está el límite de verdad en una
       cocina: cuando se acaba la merluza no se deja de vender el menú, se deja
       de ofrecer merluza. */
    return {grupoNombre: g.nombre, opcionNombre: o.nombre, grupoId: g.id, opcionId: o.id, recipeId: o.recipeId ?? null, suplemento: o.suplemento||0, modificadores: selectedMods.map(modCopia)};
  });
  const price = m.precio + suplementoTotal + extrasTotal;
  const notas = selections.map(s => {
    let txt = `${s.grupoNombre}: ${s.opcionNombre}`;
    if(s.suplemento) txt += ` (+${fmtMoney(s.suplemento)})`;
    if(s.modificadores.length) txt += ` [${s.modificadores.map(mod => mod.nombre + (mod.precio ? ' +' + fmtMoney(mod.precio) : '')).join(', ')}]`;
    return txt;
  }).join(' · ');

  // Todas las líneas de esta compra de menú (una por plato/grupo) comparten un
  // mismo menuInstanceId. Solo la primera línea "lleva" el precio del menú
  // (menuBaseAmount) para no sumarlo varias veces; si esa línea se borra más
  // tarde, reassignMenuBasePrice() traspasa ese importe a otra línea hermana
  // en vez de perderlo, para no acabar sirviendo el resto del menú gratis.
  const menuInstanceId = genId();
  const vale = valeParaNuevaLinea(order);
  order.tandas = order.tandas || [];
  const indicePrimerApartadoComida = selections.findIndex(sel => { const gr = m.grupos.find(g => g.nombre === sel.grupoNombre); return !(gr && gr.bebida) && sel.opcionNombre; });
  selections.forEach((s, i) => {
    if(!order.tandas.includes(s.grupoNombre)) order.tandas.push(s.grupoNombre);
    const modExtra = s.modificadores.reduce((sum,mod) => sum + (mod.precio||0), 0);
    const lineName = s.modificadores.length ? `${s.opcionNombre} (${s.modificadores.map(mod=>mod.nombre).join(', ')})` : s.opcionNombre;
    const grupo = m.grupos.find(g => g.nombre === s.grupoNombre);
    const baseAmount = i===0 ? m.precio : 0;
    const linePrice = baseAmount + s.suplemento + modExtra;
    const isBebida = !!(grupo && grupo.bebida);
    // ⚠️ Hace falta comprobar también menuInstanceId: sin esto, DOS instancias
    // de menú distintas (dos "Menú del día" separados) que eligieran la MISMA
    // opción en el mismo grupo (p.ej. las dos "Ensalada" de primero) se
    // fundían en una sola línea con qty:2 y el menuInstanceId de la primera —
    // la segunda instancia se quedaba sin ninguna línea con su propio id para
    // ese grupo. decrementMenuStock (que descuenta UNA ración de menú por
    // primera línea de cada instancia) contaba entonces mal: la línea
    // fusionada descontaba de más (su qty, no 1) y la instancia que se quedó
    // sin línea propia para ese grupo igualmente descontaba por sus OTRAS
    // líneas — 3 raciones de menú en vez de 2. Hallazgo de una auditoría
    // externa. Aquí `menuInstanceId` es siempre el de ESTA llamada (se genera
    // una vez por instancia, más arriba), así que solo se fusiona con una
    // línea que ya sea de la MISMA instancia — nunca con la de otra.
    const existing = order.items.find(l =>
      l.menuId === m.id && l.name === lineName && (l.tanda||'') === (s.grupoNombre||'') &&
      l.menuInstanceId === menuInstanceId &&
      !l.estado && (l.marchada||0) === 0
    );
    let line;
    if(existing){
      existing.qty += 1;
      line = existing;
    } else {
      line = {
        lineId: genId(),
        menuId: m.id, grupoId: s.grupoId, opcionId: s.opcionId, recipeId: s.recipeId ?? null, platoId: null,
        name: lineName, price: linePrice,
        qty:1, tanda: s.grupoNombre, notas: `Menú: ${m.nombre}`,
        modificadores: s.modificadores, menuInstanceId, menuBaseAmount: baseAmount, vale
      };
      if(isBebida) line.bebida = true;
      order.items.push(line);
      autoSendTakeawayLine(order, line);
    }
    syncBebidaLineEstado(line, order);
    // NORMA (18/11): el PRIMER apartado de comida de un menú (los «primeros») se marcha solo al pedirlo; el resto
    // (segundos, postres…) espera a que la sala lo marche. Se mira la posición, no el nombre: cada negocio llama a sus apartados como quiere.
    if(i === indicePrimerApartadoComida) autoSendMenuFirstGroup(order, line);
    else if(indicePrimerApartadoComida < 0) decrementMenuStock(order, line, 1);   // menú solo de bebidas (merienda, vermut): no pasa por cocina, pero gasta ración
  });
  saveDB();
  renderTableOrderModal(orderId);
}
// Marcha la línea de un primer apartado de menú sin pulsar nada (en para llevar ya la marcha autoSendTakeawayLine).
function autoSendMenuFirstGroup(order, line){
  if(!line || line.bebida || order.tipo === 'takeaway') return;
  const qtyFired = line.qty - (line.marchada||0);
  if(qtyFired <= 0) return;
  line.estado = 'cocina';
  delete line.recogidoAt;
  line.enviadoAt = line.enviadoAt || new Date().toISOString();
  line.marchada = line.qty;
  decrementMenuStock(order, line, qtyFired); decrementMenuOptionStock(line, qtyFired);
  order.cerrada = false;
  encolarImpresionMarchada(order, {qty: qtyFired, name: line.name, notas: line.notas, bebida: false, platoId: line.platoId, recipeId: line.recipeId});
}

// Si se borra la línea que llevaba el precio base de un menú, ese importe pasa
// a otra línea del mismo menuInstanceId que siga en el pedido, para que el
// resto del menú no se quede sirviendo gratis por error.
function reassignMenuBasePrice(order, removedLine){
  if(!removedLine || !removedLine.menuInstanceId || !removedLine.menuBaseAmount) return;
  const sibling = order.items.find(l => l.menuInstanceId === removedLine.menuInstanceId);
  if(!sibling) return;
  sibling.price += removedLine.menuBaseAmount;
  sibling.menuBaseAmount = (sibling.menuBaseAmount||0) + removedLine.menuBaseAmount;
}

// itemsWithIdx opcional: si se pasa (ya filtrado, p.ej. solo carta o solo
// menú), agrupa ESE subconjunto por tanda en vez de todas las líneas del
// pedido — así carta y menú se pueden mostrar como dos bloques separados
// sin mezclar sus tandas aunque compartan nombre (ambos pueden tener un
// "Segundos", por ejemplo).
function groupOrderItemsByTanda(order, itemsWithIdx){
  const groups = {};
  const source = itemsWithIdx || (order.items||[]).map((line, idx) => ({line, idx}));
  source.forEach(({line, idx}) => {
    const key = line.tanda || '';
    if(!groups[key]) groups[key] = [];
    groups[key].push({line, idx});
  });
  // Una línea cuya tanda no figura en order.tandas (datos de otro dispositivo o antiguos) NO puede desaparecer de la comanda:
  // se añade al final en vez de esconderse (8/11).
  const orden = [...new Set([...(order.tandas||[]), ...Object.keys(groups).filter(k => k !== ''), ''])];
  return orden.filter(t => groups[t]).map(t => ({tanda: t, items: groups[t]}));
}


// Marcha automáticamente el primer grupo de comida con platos pendientes.
// Las bebidas nunca pasan por aquí: ya tienen su propio estado desde que se
// añaden (ver syncBebidaLineEstado), sin necesitar ningún "Marchar".
/* UN VALE POR CADA VEZ QUE LA MESA PIDE (29/10, pedido del dueño: «si piden otra vez entra un vale nuevo»).
   Cada línea lleva el número de vale en que se pidió. Un pedido nuevo abre vale cuando el actual ya tiene algo
   marchado y han pasado más de 8 minutos desde lo último que se añadió: así, los platos que se van apuntando
   en una misma toma de comanda (aunque el primero se marche solo) siguen en el mismo vale, y lo que se pide
   cuando ya se está comiendo llega a cocina como un vale aparte. */
const VALE_NUEVO_TRAS_MIN = 8;
function valeParaNuevaLinea(order){
  const ahora = Date.now();
  const actual = order.valeActual || 1;
  const ultima = order.ultimaAdicion ? new Date(order.ultimaAdicion).getTime() : 0;
  const marchado = (order.items||[]).some(l => !l.bebida && (l.vale||1) === actual && l.estado);
  if(marchado && ultima && (ahora - ultima) > VALE_NUEVO_TRAS_MIN * 60000) order.valeActual = actual + 1;
  order.ultimaAdicion = new Date(ahora).toISOString();
  return order.valeActual || 1;
}
function marcharValeCompleto(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const ahora = new Date().toISOString();
  const fired = [];

  const groups = groupOrderItemsByTanda(order);
  const firstPendingFood = groups.find(g => g.items.some(({line}) => !line.bebida && line.qty > (line.marchada||0)));
  if(firstPendingFood){
    firstPendingFood.items.forEach(({line}) => {
      if(!line.bebida && line.qty > (line.marchada||0)){
        const qtyFired = line.qty - (line.marchada||0);
        fired.push({qty: qtyFired, name: line.name, notas: line.notas, bebida: false});
        line.estado = 'cocina';
        delete line.recogidoAt;
        line.enviadoAt = ahora;
        line.marchada = line.qty;
        decrementDishStock(line.platoId, qtyFired);
        decrementMenuStock(order, line, qtyFired); decrementMenuOptionStock(line, qtyFired);
      }
    });
  }

  if(!fired.length){ showToast(t('msg.noNewDishes')); return; }
  order.cerrada = false;
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  printMarchadasIfEnabled(order, fired);
  renderTableOrderModal(order.id);
  showToast(t('msg.courseSent'));
}

// Marcha un solo plato (línea) a cocina, sin esperar al resto del grupo.
function marcharLine(orderId, idx){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  if(esPedidoSoloLectura(order)) return;
  const line = (order.items||[])[idx];
  if(!line || line.qty <= (line.marchada||0)){ showToast(t('msg.noNewDishes')); return; }
  const qtyFired = line.qty - (line.marchada||0);
  const fired = [{qty: qtyFired, name: line.name, notas: line.notas, bebida: line.bebida}];
  line.estado = 'cocina';
  delete line.recogidoAt;
  line.enviadoAt = new Date().toISOString();
  line.marchada = line.qty;
  decrementDishStock(line.platoId, qtyFired);
  decrementMenuStock(order, line, qtyFired); decrementMenuOptionStock(line, qtyFired);
  order.cerrada = false;
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  printMarchadasIfEnabled(order, fired);
  renderTableOrderModal(order.id);
  showToast(t('msg.dishSentToKitchen'));
}

// Avisos de la reserva (notas) y del cliente (alergias/notas) vinculados a esta
// comanda, para que camareros y cocina los vean sin tener que ir a buscarlos
// a Reservas o Clientes.
function renderOrderClientNotesHtml(order){
  const parts = [];
  if(order.reservationId){
    const r = DB.reservations.find(x => x.id === order.reservationId);
    if(r && r.notes) parts.push({icon:'ti-calendar-event', text: r.notes});
  }
  if(order.clientId){
    const c = DB.clients.find(x => x.id === order.clientId);
    if(c){
      // Las alergias del cliente NO se repiten aquí: ya las enseña el botón «Alérgenos» de la cabecera (18/11, el dueño: «está repetido»).
      if(c.notes) parts.push({icon:'ti-note', text: c.notes});
    }
  }
  // Alérgenos anotados a mano para esta mesa (independiente de si hay algún
  // cliente vinculado) — para comensales sueltos que no están dados de alta
  // como cliente pero sí han avisado de una alergia al sentarse.
  if(!parts.length) return '';
  return `<div class="card" style="border:2px solid var(--ink);background:var(--amber-l);margin-bottom:10px;padding:8px 12px">
    ${parts.map(p => `<div style="display:flex;gap:6px;align-items:flex-start;font-size:12.5px;margin-bottom:2px"><i class="ti ${p.icon}" style="margin-top:2px;color:var(--ink);flex-shrink:0"></i><span>${escapeHtml(p.text)}</span></div>`).join('')}
  </div>`;
}

// Solo el aviso de alergias (sin notas generales de reserva/cliente, que no
// son urgentes) para la pantalla de cocina: antes esta información solo se
// veía en el modal de mesa de Sala, así que un cocinero podía preparar un
// plato con un alérgeno peligroso para ese cliente sin enterarse, porque el
// modo por defecto es "pantalla" (no impresión de tickets, que sí lo incluye).
function orderAllergyWarningHtml(order){
  const texts = [];
  if(order.clientId){
    const c = DB.clients.find(x => x.id === order.clientId);
    if(c && c.allergies) texts.push(c.allergies);
  }
  if(tableAllergensTexto(order)) texts.push(tableAllergensTexto(order));
  // Lo que ya se sabe del propio plato (escandallo/ficha, o marcado a mano
  // en un plato sin receta) — antes esta pantalla solo repetía lo que el
  // camarero hubiera escrito a mano sobre la mesa, ignorando por completo
  // lo que la ficha técnica del plato ya tenía marcado.
  const dishAllergenSet = new Set();
  (order.items||[]).forEach(l => lineAllergens(l).forEach(a => dishAllergenSet.add(allergenLabel(a))));
  if(dishAllergenSet.size) texts.push(Array.from(dishAllergenSet).join(', '));
  if(!texts.length) return '';
  // Discreto (18/11): un botón pequeño que despliega el texto, no un bloque rojo gigante en cada ticket.
  return `<details class="tp-alg-det"><summary><i class="ti ti-alert-triangle"></i> ${escapeHtml(t('label.allergensPresent'))}</summary><span>${escapeHtml(texts.join(' / '))}</span></details>`;
}

// Alergias de la mesa + las del cliente enlazado, para el botón «Alérgenos» de la cabecera.
function mesaAlergiasTexto(order){
  const out = [];
  if(order.clientId){
    const c = (DB.clients || []).find(x => x.id === order.clientId);
    if(c && c.allergies) out.push(c.allergies);
  }
  const m = tableAllergensTexto(order);
  if(m) out.push(m);
  return out.join(' / ');
}


// Selector de platos dentro de una carta concreta (secciones + platos visibles).
// Navegación por carpetas (sección → platos → volver), en vez de enseñar de
// golpe todas las secciones con todos sus platos apilados: con una carta de
// varias secciones grandes, había que hacer scroll largo para encontrar el
// plato que se busca. Mismo patrón que ya usa la configuración de menús
// (getOrderMenuFolders/openTpvMenuFolder), aplicado aquí a la carta suelta.
/* ⚠️ UN PEDIDO QUE HIZO EL CLIENTE POR LA WEB NO SE TOCA, y esto tiene que
   defenderse en las funciones que MODIFICAN, no solo en el botón que las
   llama — el botón se escondía, pero +/- de cantidad, notas, marchar y
   borrar seguían sueltos en la fila de la línea, sin ninguna comprobación.
   Es la misma función que ya decide el selector (soloConsulta ahí dentro);
   se saca a un sitio único para que todo lo que toque una línea de un
   pedido online pase por el mismo criterio. */
function esPedidoSoloLectura(order){
  // Un pedido que tomó el camarero por teléfono lleva token (clientRef) para el seguimiento y el tablero de listos,
  // pero lo creó la tablet: se puede editar igual que una mesa. Sin esta excepción, el token lo bloqueaba y no se podía añadir nada.
  if(order && order.origenTelefono) return false;
  return !!(order && (order.origenOnline || order.clientRef));
}
// Antes, para saber si un plato llevaba lácteos o gluten, quien tomaba
// comanda tenía que ir a mirar la Ficha Técnica en otra pantalla (o
// preguntar en cocina) — en plena sala, con el cliente delante, eso no pasa.
// El botón de información (i) junto a cada plato/opción de menú abre esto
// mismo sin salir de la comanda: sus ingredientes (bajando a las
// elaboraciones base que use) con los que llevan alérgeno en negrita y
// destacados, más el resumen de alérgenos arriba del todo.
function openDishInfoModal(recipeId, nombre, allergensManualStr, volverJs, desc){
  openModal(renderDishInfoModalHtml(recipeId, nombre, allergensManualStr, volverJs, desc));
}
function dishInfoIngredientLinesHtml(recipe, visited){
  visited = visited || new Set();
  if(!recipe || visited.has(recipe.id)) return '';
  visited.add(recipe.id);
  return (recipe.ingredients||[]).map(line => {
    if(line.type === 'base'){
      const base = getRecipe(line.baseRecipeId);
      if(!base) return '';
      const inner = dishInfoIngredientLinesHtml(base, visited);
      return `<div style="margin:6px 0 2px;font-size:12px;font-weight:600;color:var(--muted)">${escapeHtml(base.name)}</div>${inner}`;
    }
    const ing = getIngredient(line.ingredientId);
    if(!ing) return '';
    const alergenos = ing.allergens || [];
    const tiene = alergenos.length > 0;
    return `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:13px;${tiene?'font-weight:700':''}">
      <span>${escapeHtml(ing.name)}</span>
      ${tiene ? `<span style="color:var(--red,#8A4A3B)">${alergenos.map(a=>escapeHtml(allergenLabel(a))).join(', ')}</span>` : ''}
    </div>`;
  }).join('');
}
function renderDishInfoModalHtml(recipeId, nombre, allergensManualStr, volverJs, desc){
  const recipe = recipeId ? getRecipe(recipeId) : null;
  // El nombre que se pasó ya es el que se ve en la comanda (el del plato de
  // Carta, con su propia traducción vía tItem) — recipe.name es el nombre
  // interno del Escandallo, sin i18n propio, y puede no coincidir si el
  // plato se renombró en Carta después de vincular la receta.
  const titulo = nombre || (recipe && recipe.name) || '';
  const allergensManual = (allergensManualStr||'').split('|').filter(Boolean);
  const allergens = recipe ? allergensForRecipe(recipe) : allergensManual;
  const cerrar = volverJs || 'closeModal()';
  return `
    <div class="modal-header">
      <h3><i class="ti ti-info-circle"></i> ${escapeHtml(titulo)}</h3>
      <button class="modal-close" onclick="${escapeHtml(cerrar)}">&times;</button>
    </div>
    ${desc ? `<p class="tp-desc-plato" style="margin:0 0 12px;font-size:14px;line-height:1.5;color:var(--ink)">${escapeHtml(desc)}</p>` : ''}
    ${allergens.length ? `<div style="border:2px solid var(--red,#8A4A3B);border-radius:8px;padding:8px 10px;margin-bottom:12px">
      <div style="font-weight:700;color:var(--red,#8A4A3B);font-size:13px"><i class="ti ti-alert-triangle"></i> ${t('label.allergensPresent')}</div>
      <div style="font-size:13px;margin-top:2px">${allergens.map(a=>escapeHtml(allergenLabel(a))).join(', ')}</div>
    </div>` : `<div class="empty" style="padding:10px;margin-bottom:8px">${t('label.noAllergensDetected')}</div>`}
    ${recipe ? `<div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:4px">${t('label.ingredients')}</div>
      <div>${dishInfoIngredientLinesHtml(recipe)}</div>` : ''}
    <div class="modal-footer">
      <button class="btn btn-primary" style="width:100%" onclick="${escapeHtml(cerrar)}">${t('common.close')}</button>
    </div>
  `;
}





// Permite anotar o cambiar qué camarero/a ha tomado o atiende esta comanda.
// Alérgenos anotados para la mesa entera (no ligados a ningún cliente
// dado de alta): se anotan al abrirla o en cualquier momento, se ven en
// pantalla en la comanda y se imprimen destacados en el vale de cocina.

// Lista de espera: clientes que llegan sin reserva y no hay mesa libre. No
// asigna mesa ni bloquea nada — es solo una cola visible para todo el
// equipo, con la opción de "sentar" cuando se libera un hueco (lo que hace
// es simplemente quitarlos de la lista; abrir la comanda de la mesa se
// sigue haciendo a mano, como con cualquier cliente).
/* TEMPORIZADOR POR CLIENTE (17/12): la lista de espera enseñaba «12 minutos» en gris y nada más. Ahora cada cliente lleva su puesto en la cola,
   un cronómetro que se actualiza solo (cada 15 s mientras la ventana está abierta) y un color que avisa: sin tiempo prometido, ámbar a los 15
   min y rojo a los 30; con tiempo prometido («te damos mesa en 20 min»), ámbar al 75 % y rojo cuando se pasa. Y un botón para avisarle por
   WhatsApp de que su mesa está lista (solo con móvil: whatsappDeTelefono). */
function waitlistEstado(w){
  const min = waitlistMinutesWaiting(w), pr = parseInt(w.promesa) > 0 ? parseInt(w.promesa) : 0;
  const clase = pr ? (min >= pr ? 'rojo' : min >= pr * 0.75 ? 'ambar' : 'ok') : (min >= 30 ? 'rojo' : min >= 15 ? 'ambar' : 'ok');
  return {min, pr, clase, resta: pr ? pr - min : null};
}
function waitlistChipHtml(w){
  const e = waitlistEstado(w);
  const txt = e.pr ? (e.resta > 0 ? gl({es:`quedan ${e.resta} min`, ca:`queden ${e.resta} min`, en:`${e.resta} min left`}) : gl({es:`se pasó ${-e.resta} min`, ca:`s'ha passat ${-e.resta} min`, en:`${-e.resta} min over`})) : '';
  return `<span class="wl-t wl-t-${e.clase}" data-wl="${w.id}"><i class="ti ti-clock"></i> <b>${e.min}</b> ${escapeHtml(t('waitlist.minutesWaiting'))}${e.pr ? ` · ${escapeHtml(gl({es:'prometido', ca:'promès', en:'promised'}))} ${e.pr}` : ''}${txt ? ` · ${escapeHtml(txt)}` : ''}</span>`;
}
function waitlistAvisoWa(w){
  const n = (typeof whatsappDeTelefono === 'function') ? whatsappDeTelefono(w.phone) : '';
  if(!n) return '';
  const neg = (DB.business && DB.business.name) || '';
  const msg = gl({es:`Hola ${w.name}, ya tenemos mesa para ${w.people} en ${neg}. ¡Te esperamos!`, ca:`Hola ${w.name}, ja tenim taula per a ${w.people} a ${neg}. Us esperem!`, en:`Hi ${w.name}, your table for ${w.people} at ${neg} is ready. See you now!`});
  return `<a class="btn btn-sm btn-icon" href="https://wa.me/${n}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener" data-tip="${escapeHtml(gl({es:'Avisar por WhatsApp: mesa lista', ca:'Avisar per WhatsApp: taula llesta', en:'WhatsApp: table ready'}))}" aria-label="${escapeHtml(gl({es:'Avisar por WhatsApp', ca:'Avisar per WhatsApp', en:'WhatsApp'}))}"><i class="ti ti-brand-whatsapp"></i></a>`;
}
let _wlReloj = null;
function waitlistTick(){
  const caja = document.getElementById('wl-lista');
  if(!caja){ clearInterval(_wlReloj); _wlReloj = null; return; }   // la ventana ya no está: el reloj se apaga solo
  (DB.waitlist || []).filter(w => w.status === 'esperando').forEach(w => { const el = caja.querySelector(`[data-wl="${w.id}"]`); if(el) el.outerHTML = waitlistChipHtml(w); });
  const med = document.getElementById('wl-resumen'); if(med) med.innerHTML = waitlistResumenHtml();
}
function waitlistResumenHtml(){
  const L = (DB.waitlist || []).filter(w => w.status === 'esperando');
  if(!L.length) return '';
  const media = Math.round(L.reduce((a, w) => a + waitlistMinutesWaiting(w), 0) / L.length), personas = L.reduce((a, w) => a + (w.people || 0), 0);
  return `<b>${L.length}</b> ${escapeHtml(gl({es:L.length === 1 ? 'grupo' : 'grupos', ca:L.length === 1 ? 'grup' : 'grups', en:L.length === 1 ? 'party' : 'parties'}))} · <b>${personas}</b> ${escapeHtml(gl({es:'personas', ca:'persones', en:'guests'}))} · ${escapeHtml(gl({es:'espera media', ca:'espera mitjana', en:'average wait'}))} <b>${media}</b> min`;
}
function openWaitlistModal(){
  const waiting = (DB.waitlist||[]).filter(w => w.status === 'esperando').sort((a,b) => new Date(a.createdAt) - new Date(b.createdAt));
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-users-group"></i> ${t('waitlist.title')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p class="wl-resumen" id="wl-resumen">${waitlistResumenHtml()}</p>
    <div id="wl-lista" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px">
      ${!waiting.length ? `<div class="empty"><i class="ti ti-mood-smile"></i>${t('waitlist.empty')}</div>` : waiting.map((w, i) => `
        <div class="card wl-fila" style="padding:10px 12px" data-wlfila="${w.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
            <div style="min-width:0">
              <span class="wl-n" aria-label="${escapeHtml(gl({es:'Puesto en la cola', ca:'Lloc a la cua', en:'Place in the queue'}))}">${i + 1}</span>
              <strong>${escapeHtml(w.name)}</strong> · <i class="ti ti-users"></i> ${w.people}
              ${w.phone ? `<div style="font-size:12px;color:var(--muted)"><i class="ti ti-phone"></i> ${escapeHtml(w.phone)}</div>` : ''}
              ${w.notes ? `<div style="font-size:12px;color:var(--muted)">${escapeHtml(w.notes)}</div>` : ''}
              <div style="margin-top:4px">${waitlistChipHtml(w)}</div>
            </div>
            <div style="display:flex;gap:6px">
              ${w.phone ? `<a class="btn btn-sm btn-icon" href="tel:${escapeHtml(w.phone)}" title="${t('waitlist.callHint')}"><i class="ti ti-phone"></i></a>` : ''}
              ${waitlistAvisoWa(w)}
              <button class="btn btn-sm btn-primary" onclick="openSeatWaitlistTableModal(${w.id})" title="${t('waitlist.seatHint')}"><i class="ti ti-armchair"></i></button>
              <button class="owner-only btn btn-sm btn-danger" onclick="cancelWaitlistEntry(${w.id})" title="${t('waitlist.cancelHint')}"><i class="ti ti-x"></i></button>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
    <h4 style="margin:0 0 8px"><i class="ti ti-plus"></i> ${t('waitlist.addTitle')}</h4>
    <div class="field-row">
      <div class="field"><label>${t('label.clientName')}</label><input type="text" id="wl-name"></div>
      <div class="field"><label>${t('th.people')}</label><input type="number" id="wl-people" value="2" min="1" max="50"></div>
      <div class="field"><label>${escapeHtml(gl({es:'Tiempo prometido (min)', ca:'Temps promès (min)', en:'Promised wait (min)'}))}</label><input type="number" id="wl-promesa" min="1" max="240" inputmode="numeric" placeholder="${escapeHtml(gl({es:'opcional', ca:'opcional', en:'optional'}))}"></div>
    </div>
    <div class="field"><label>${t('waitlist.phone')}</label><input type="tel" id="wl-phone" placeholder="600 000 000"></div>
    <div class="field"><label>${t('waitlist.notes')}</label><input type="text" id="wl-notes"></div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.close')}</button>
      <button class="btn btn-primary" onclick="addWaitlistEntry()"><i class="ti ti-plus"></i> ${t('waitlist.add')}</button>
    </div>
  `);
  if(_wlReloj) clearInterval(_wlReloj);
  _wlReloj = setInterval(waitlistTick, 15000);
}
function waitlistMinutesWaiting(w){
  return Math.max(0, Math.round((Date.now() - new Date(w.createdAt).getTime()) / 60000));
}
async function addWaitlistEntry(){
  const name = document.getElementById('wl-name').value.trim();
  const people = parseInt(document.getElementById('wl-people').value) || 1;
  const phone = document.getElementById('wl-phone').value.trim();
  const notes = document.getElementById('wl-notes').value.trim();
  const promesa = parseInt((document.getElementById('wl-promesa') || {}).value) || null;
  if(!name){ showToast(t('waitlist.needName')); return; }
  if(!DB.waitlist) DB.waitlist = [];
  // La lista sincroniza entre dispositivos y es normal que varios camareros
  // la miren/editen a la vez (ver comentario en confirmSeatWaitlistAtTable)
  // — sin este aviso, el mismo grupo podía quedar apuntado dos veces, doble
  // puesto en la cola y contador del botón falseado.
  const dupe = DB.waitlist.find(w => w.status==='esperando' && (
    mismoTelefono(phone, w.phone) ||
    w.name.trim().toLowerCase() === name.toLowerCase()
  ));
  if(dupe && !(await confirmModal(t('waitlist.confirmDuplicate').replace('${name}', dupe.name)))) return;
  DB.waitlist.push({id: genId(), name, phone, people, notes, ...(promesa ? {promesa} : {}), status: 'esperando', createdAt: new Date().toISOString()});
  saveDB();
  openWaitlistModal();
}
// Sentar a alguien de la lista de espera ya no era más que marcarlo como
// "sentado" sin más: no abría ninguna mesa, así que había que ir aparte a
// TPV > Mesas y abrir una a mano, tecleando otra vez el nombre y el número
// de personas que ya se había apuntado en la lista de espera. Ahora se
// elige la mesa libre y se abre directamente con esos datos ya puestos.
function openSeatWaitlistTableModal(id){
  const w = (DB.waitlist||[]).find(x => x.id === id);
  if(!w) return;
  const freeTables = DB.tables.filter(t2 => !getOpenOrderForTable(t2.id));
  if(!freeTables.length){ showToast(t('waitlist.noFreeTables')); return; }
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-armchair"></i> ${t('waitlist.seatTitle')} — ${escapeHtml(w.name)}</h3>
      <button class="modal-close" onclick="openWaitlistModal()">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('waitlist.seatPickTableDesc')}</p>
    <div style="display:flex;flex-direction:column;gap:6px">
      ${freeTables.map(t2 => `<button class="btn${t2.plazas && w.people>t2.plazas?' btn-danger':''}" onclick="confirmSeatWaitlistAtTable(${w.id}, ${t2.id})">${escapeHtml(t2.name)}${t2.zona?` · ${escapeHtml(t2.zona)}`:''}${t2.plazas?` · ${t2.plazas} ${t('common.persAbbr')}${w.people>t2.plazas?` <i class="ti ti-alert-triangle"></i>`:''}`:''}</button>`).join('')}
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="openWaitlistModal()">${t('common.cancel')}</button>
    </div>
  `);
}
async function confirmSeatWaitlistAtTable(waitlistId, tableId){
  const w = (DB.waitlist||[]).find(x => x.id === waitlistId);
  if(!w) return;
  // Otro camarero pudo haber ocupado esa mesa entre elegirla y confirmar
  // (la lista de espera sincroniza entre dispositivos, así que dos personas
  // mirando la misma lista es el caso normal, no la excepción).
  if(getOpenOrderForTable(tableId)){ showToast(t('waitlist.tableNoLongerFree')); openSeatWaitlistTableModal(waitlistId); return; }
  const table = DB.tables.find(t2 => t2.id === tableId);
  // Mismo aviso (no bloqueante) que ya existe al crear una reserva para una
  // mesa más pequeña que el grupo — aquí faltaba del todo: un grupo de 6 se
  // podía sentar en una mesa de 2 sin ningún aviso de aforo.
  if(table && table.plazas && w.people > table.plazas){
    if(!(await confirmModal(t('msg.confirmTableTooSmall').replace('${table}', table.name).replace('${plazas}', table.plazas).replace('${people}', w.people), {icon:'ti-alert-triangle'}))) return;
  }
  const loggedEmployeeId = loggedInEmployeeId();
  const matchedClient = w.phone ? findClientByPhone(w.phone) : null;
  const order = {id: genId(), tableId, tipo:'mesa', pax: w.people, clienteNombre: w.name, clientId: matchedClient ? matchedClient.id : null, reservationId: null, camareroId: loggedEmployeeId, openedByOwner: loggedEmployeeId === null, status:'abierta', items:[], tandas:[], createdAt: new Date().toISOString()};
  DB.tpvOrders.push(order);
  w.status = 'sentado';
  w.seatedAt = new Date().toISOString();
  w.tableId = tableId;
  saveDB();
  renderTableOrderModal(order.id);
  showToast(t('waitlist.seatedOk').replace('${name}', w.name));
}
function cancelWaitlistEntry(id){
  if(!puedeCancelar()) return;
  const w = (DB.waitlist||[]).find(x => x.id === id);
  if(!w) return;
  w.status = 'cancelada';
  saveDB();
  openWaitlistModal();
}

/* ALÉRGENOS DE LA MESA (7/11, pedido del dueño): los 14 de declaración obligatoria como botones, un toque y queda marcado
   (antes era una caja de texto). Se guardan como lista (`tableAllergenList`, con los nombres estables en castellano) y, además,
   `tableAllergens` como texto, que es lo que leen el vale impreso y las pantallas de cocina; `tableAllergenNote` es lo libre. */
function tableAllergensTexto(order){
  if(!order) return '';
  const lista = Array.isArray(order.tableAllergenList) ? order.tableAllergenList : null;
  if(!lista) return (order.tableAllergens || '').trim();
  return [...lista.map(a => allergenLabel(a)), (order.tableAllergenNote || '').trim()].filter(Boolean).join(', ');
}
let tpvAlgSel = null;
function promptTableAllergens(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  // Una mesa con texto de antes (sin lista) conserva ese texto como nota: no se pierde nada.
  tpvAlgSel = new Set(Array.isArray(order.tableAllergenList) ? order.tableAllergenList : []);
  const nota = Array.isArray(order.tableAllergenList) ? (order.tableAllergenNote || '') : (order.tableAllergens || '');
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-alert-triangle"></i> ${escapeHtml(t('tpv.tableAllergens.add'))}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    <p class="es-pista" style="margin:0 0 10px">${escapeHtml(t('tpv.tableAllergens.hint'))}</p>
    <div class="alg-grid tp-alg-grid" role="group">
      ${ALLERGEN_LIST.map(a => `<button type="button" class="alg-pill tp-alg${tpvAlgSel.has(a) ? ' on' : ''}" aria-pressed="${tpvAlgSel.has(a)}" data-a="${escapeHtml(a)}" onclick="tpvAlgToggle(this)">${escapeHtml(allergenLabel(a))}</button>`).join('')}
    </div>
    <div class="field" style="margin-top:12px">
      <label for="tpv-alg-nota">${escapeHtml(gl({es:'Otras indicaciones (opcional)', ca:'Altres indicacions (opcional)', en:'Other notes (optional)'}))}</label>
      <input type="text" id="tpv-alg-nota" value="${escapeHtml(nota)}" placeholder="${escapeHtml(gl({es:'Celíaco, intolerancia a…', ca:'Celíac, intolerància a…', en:'Coeliac, intolerant to…'}))}">
    </div>
    <div class="modal-footer">
      <button class="btn btn-fino" onclick="tpvAlgLimpiar(${orderId})">${escapeHtml(gl({es:'Quitar todos', ca:'Treure\'ls tots', en:'Clear all'}))}</button>
      <button class="btn btn-fino" onclick="renderTableOrderModal(${orderId})">${escapeHtml(t('common.cancel'))}</button>
      <button class="btn btn-fino is-on" onclick="tpvAlgGuardar(${orderId})"><i class="ti ti-check"></i> ${escapeHtml(t('common.save'))}</button>
    </div>
  `);
}
function tpvAlgToggle(btn){
  const a = btn.getAttribute('data-a');
  if(tpvAlgSel.has(a)) tpvAlgSel.delete(a); else tpvAlgSel.add(a);
  const on = tpvAlgSel.has(a);
  btn.classList.toggle('on', on); btn.setAttribute('aria-pressed', on ? 'true' : 'false');
}
function tpvAlgGuardar(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  order.tableAllergenList = ALLERGEN_LIST.filter(a => tpvAlgSel.has(a));
  order.tableAllergenNote = (document.getElementById('tpv-alg-nota')?.value || '').trim();
  order.tableAllergens = tableAllergensTexto(order);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  renderTableOrderModal(orderId);
}
function tpvAlgLimpiar(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  order.tableAllergenList = []; order.tableAllergenNote = ''; order.tableAllergens = '';
  saveDB();
  renderTableOrderModal(orderId);
}

// El camarero de una mesa ya se asigna solo al abrirla, según quién esté
// fichado (ver confirmOpenTableOrder) — eso es lo que luego reparte ventas
// y estadísticas por empleado. Cambiarlo A POSTERIORI (no asignarlo por
// primera vez) es distinto: antes cualquiera podía "quitarle" la mesa a un
// compañero con un solo clic, sin ninguna restricción, pudiendo desviar a
// quién se atribuye la venta. Ahora solo el propietario real puede
// reasignar una mesa que ya tenía camarero; asignarla por primera vez
// (estaba sin nadie) sigue abierto a cualquiera, igual que al crearla.
function openSetCamareroModal(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  if(order.camareroId != null && !isOwnerSession()){ showToast(t('msg.onlyOwnerCanReassignWaiter')); return; }
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-user"></i> ${t('label.waiterShort')}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    ${renderCamareroFieldHtml('set-camarero-sel', order.camareroId)}
    <div class="modal-footer">
      <button class="btn" onclick="renderTableOrderModal(${orderId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="confirmSetCamarero(${orderId})"><i class="ti ti-check"></i> ${t('common.save')}</button>
    </div>
  `);
}
function confirmSetCamarero(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  if(order.camareroId != null && !isOwnerSession()) return;
  const sel = document.getElementById('set-camarero-sel');
  const newId = sel && sel.value ? parseInt(sel.value) : null;
  if(order.camareroId !== newId){
    const before = order.camareroId ? DB.employees.find(e=>e.id===order.camareroId) : null;
    const after = newId ? DB.employees.find(e=>e.id===newId) : null;
    logAudit('edit', t('audit.reassignedWaiter').replace('${from}', before?before.name:t('common.unassigned')).replace('${to}', after?after.name:t('common.unassigned')));
  }
  order.camareroId = newId;
  saveDB();
  renderTableOrderModal(orderId);
}

// isMenu: undefined = cualquiera, true = solo líneas de menú, false = solo
// carta suelta. Hace falta para no marchar de golpe la carta Y el menú
// cuando comparten el mismo nombre de tanda (p.ej. ambos tienen "Segundos")
// pero se muestran ahora en dos secciones separadas de la comanda.
function orderPendingKitchenLines(order, tanda, isMenu){
  return (order.items||[])
    .filter(l => tanda === undefined || (l.tanda||'') === (tanda||''))
    .filter(l => isMenu === undefined || !!l.menuId === isMenu)
    .map(l => ({name: l.name, qty: l.qty - (l.marchada||0), notas: l.notas||'', tanda: l.tanda||''}))
    .filter(l => l.qty > 0);
}

function marcharComanda(orderId, tanda, isMenu){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  if(esPedidoSoloLectura(order)) return;
  const pending = orderPendingKitchenLines(order, tanda, isMenu);
  if(!pending.length){ showToast(t('msg.noNewDishes')); return; }

  const ahora = new Date().toISOString();
  const fired = [];
  (order.items||[]).forEach(l => {
    if((tanda === undefined || (l.tanda||'') === (tanda||'')) && (isMenu === undefined || !!l.menuId === isMenu) && l.qty > (l.marchada||0)){
      const qtyFired = l.qty - (l.marchada||0);
      fired.push({qty: qtyFired, name: l.name, notas: l.notas, bebida: l.bebida, platoId: l.platoId, recipeId: l.recipeId});
      l.estado = 'cocina';
      delete l.recogidoAt;
      l.enviadoAt = ahora;
      l.marchada = l.qty;
      decrementDishStock(l.platoId, qtyFired);
      decrementMenuStock(order, l, qtyFired); decrementMenuOptionStock(l, qtyFired);
    }
  });
  order.cerrada = false;
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  printMarchadasIfEnabled(order, fired);
  renderTableOrderModal(order.id);
  showToast(t('msg.orderSentToKitchen'));
}

// Antes el vale de cocina solo avisaba de lo que el camarero había escrito a
// MANO sobre la mesa (order.tableAllergens) — el alérgeno YA marcado en la
// ficha técnica o el escandallo del plato (o en un plato manual sin receta,
// ver openPlatoAllergensModal) nunca llegaba a cocina, ni en pantalla ni en
// el ticket impreso. Se combinan ambas fuentes: lo estructurado del plato
// SIEMPRE, más lo escrito a mano si lo hay.
function comandaAllergensText(order, lineas){
  const set = new Set();
  (lineas||[]).forEach(l => lineAllergens(l).forEach(a => set.add(allergenLabel(a))));
  const partes = [];
  if(set.size) partes.push(Array.from(set).join(', '));
  if(order && tableAllergensTexto(order)) partes.push(tableAllergensTexto(order));
  return partes.join(' · ') || null;
}

// Si hay algún perfil de impresora de comandas activo, imprime un vale por cada
// uno de ellos con las líneas recién marchadas que le correspondan según su
// contenido configurado (comida / bebida / todo el pedido).
/* LO QUE SALE SOLO TAMBIÉN SE IMPRIME (8/11, auditoría de impresión). La primera tanda de una mesa, un pedido para llevar y las
   bebidas se marchan al añadirlas, sin pulsar «Marchar»: hasta hoy no pasaban por la impresora de comandas, así que con
   «Imprimir» activado la cocina no recibía el primer plato y la barra no recibía NINGUNA bebida. Para no sacar un vale por cada
   toque (seis entrantes = seis vales) se espera 2,5 s desde el último y sale UN vale con todo lo que entró junto. */
const colaImpresionMarchadas = {};
function encolarImpresionMarchada(order, linea){
  if(!order || !linea || !(linea.qty > 0)) return;
  const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
  if(modo !== 'impresion') return;
  const c = colaImpresionMarchadas[order.id] || (colaImpresionMarchadas[order.id] = {lineas: [], timer: null});
  const previa = c.lineas.find(l => l.name === linea.name && (l.notas || '') === (linea.notas || '') && !!l.bebida === !!linea.bebida);
  if(previa) previa.qty += linea.qty; else c.lineas.push(Object.assign({}, linea));
  clearTimeout(c.timer);
  c.timer = setTimeout(() => {
    const lineas = c.lineas; delete colaImpresionMarchadas[order.id];
    const vivo = DB.tpvOrders.find(o => o.id === order.id) || order;
    try{ printMarchadasIfEnabled(vivo, lineas); }catch(e){ console.error(e); }
  }, 2500);
}
// Un plato o bebida YA marchado que se anula: cocina/barra reciben un vale «ANULADO» para no preparar (o parar) lo que ya no se pide.
function printAnulacionIfEnabled(order, line, qty){
  if(!order || !line || !(qty > 0)) return;
  const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
  if(modo !== 'impresion') return;
  const printers = (typeof ensureComandaPrinters === 'function' ? ensureComandaPrinters() : []).filter(p => p.activo);
  const table = order.tableId ? DB.tables.find(t2 => t2.id === order.tableId) : null;
  const titulo = '⛔ ' + gl({es:'ANULADO', ca:'ANUL·LAT', en:'CANCELLED'}) + ' · ' + (table ? mesaNombreClaro(table) : togoOrderLabel(order));
  printers.forEach(p => {
    if(!(p.contenido === 'todo' || (p.contenido === 'comida' ? !line.bebida : line.bebida))) return;
    printComandaTicket(p.nombre, titulo, [{qty, name: line.name, notas: line.notas || '', bebida: !!line.bebida}], p.anchoTicket, null, p.id);
  });
}
// El pedido ENTERO se cae (lo cancela el cliente o el negocio) con platos ya en cocina: un solo vale por impresora con todo lo que hay que parar. Antes no salía
// nada, y con comandas en papel la cocina seguía haciendo un pedido que ya no existía (25/12).
function printAnulacionPedidoIfEnabled(order){
  try{
    const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
    const lineas = ((order && order.items) || []).filter(l => l && !l.isShipping && (l.marchada || 0) > 0);
    if(modo !== 'impresion' || !lineas.length) return;
    const titulo = '⛔ ' + gl({es:'PEDIDO ANULADO', ca:'COMANDA ANUL·LADA', en:'ORDER CANCELLED'}) + ' · ' + togoOrderLabel(order);
    (typeof ensureComandaPrinters === 'function' ? ensureComandaPrinters() : []).filter(p => p.activo).forEach(p => {
      const suyas = lineas.filter(l => p.contenido === 'todo' || (p.contenido === 'comida' ? !l.bebida : l.bebida));
      if(suyas.length) printComandaTicket(p.nombre, titulo, suyas.map(l => ({qty: l.marchada, name: l.name, notas: l.notas || '', bebida: !!l.bebida})), p.anchoTicket, null, p.id);
    });
  }catch(e){ console.error(e); }
}
function printMarchadasIfEnabled(order, firedLines){
  if(!firedLines || !firedLines.length) return;
  // El interruptor "Mostrar en pantalla" / "Imprimir" es el que manda: si el
  // negocio eligió pantalla, no se imprime nada aunque queden perfiles de
  // impresora activos de una configuración anterior.
  const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
  if(modo !== 'impresion') return;
  const printers = (typeof ensureComandaPrinters === 'function' ? ensureComandaPrinters() : (DB.business && DB.business.comandas && DB.business.comandas.printers) || []).filter(p => p.activo);
  if(!printers.length) return;
  const table = order.tableId ? DB.tables.find(t=>t.id===order.tableId) : null;
  const titulo = table ? mesaNombreClaro(table) : ((order.tipo === 'takeaway' || order.tipo === 'delivery') && typeof entTituloComanda === 'function' ? entTituloComanda(order) : togoOrderLabel(order));
  printers.forEach(p => {
    const lineas = firedLines.filter(l => l.qty > 0 && (p.contenido==='todo' || (p.contenido==='comida' ? !l.bebida : l.bebida)));
    if(lineas.length) printComandaTicket(p.nombre, titulo, lineas, p.anchoTicket, comandaAllergensText(order, lineas), p.id);
  });
}

/* ============================================================
   COMANDAS COCINA — Pantalla en tiempo real para cocina
   ============================================================ */
let comandasCocinaTab = 'activas';
function setComandasCocinaTab(tab){
  comandasCocinaTab = tab;
  renderComandasCocina();
}

// Comprueba si todos los platos marchados de una comanda están entregados y, si es así, la cierra
function checkComandaCierre(order){
  const food = (order.items||[]).filter(l => !esLineaDeBebida(l));
  // Cocina lleva el ciclo completo de cada plato: esperando -> preparación
  // -> listo para recoger -> recogido. Si la comanda se cerrara nada más
  // terminar de cocinar (como antes), desaparecería de "Activas" justo
  // cuando cocina todavía tiene que confirmar que alguien se lo ha llevado
  // del pase, y esa confirmación se quedaría sin ningún sitio desde el que
  // dar el último toque.
  order.cerrada = food.length > 0 && food.every(l => l.estado === 'entregado' && l.recogidoAt);
}

function setLineEstado(orderId, idx, estado){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const line = (order.items||[])[idx];
  if(!line) return;
  pushKitchenUndo(orderId, [idx]);
  line.estado = estado;
  if(estado === 'preparando') line.preparandoAt = new Date().toISOString();
  if(estado === 'entregado') line.entregadoAt = new Date().toISOString();
  checkComandaCierre(order);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  if((order.tipo === 'takeaway' || order.tipo === 'delivery') && typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  withScrollPreserved(() => {
    const active = document.querySelector('.view.active');
    if(active && active.id === 'view-comandascocina') renderComandasCocina();
    else if(active && active.id === 'view-tpv') renderTPV();
    const overlay = document.getElementById('modal-overlay');
    if(overlay && overlay.classList.contains('active')) renderTableOrderModal(orderId);
  });
}

// Nombre a mostrar de la mesa de una comanda, con las mesas fusionadas a
// continuación ("Mesa 3 + Mesa 4") en vez de mostrar solo la mesa destino
// como si el pedido de la mesa origen nunca hubiera existido.
function orderTableDisplayName(order, table){
  if(!table) return '';
  const extra = order.mergedTableNames||[];
  const nombre = mesaNombreClaro(table);
  return extra.length ? `${nombre} + ${extra.join(' + ')}` : nombre;
}
function comandaOrderTitle(order){
  const table = order.tableId ? DB.tables.find(t => t.id === order.tableId) : null;
  if(table) return `${orderTableDisplayName(order, table)}${order.pax ? ` · ${order.pax} ${t('common.persAbbr')}` : ''}`;
  return `${togoOrderLabel(order)}${order.clienteNombre ? ' — '+order.clienteNombre : ''}`;
}

// Una duración en minutos, legible: «45 min», «3 h 20», «2 d» (con tope «+30 d»). Mil seiscientos sesenta y cinco minutos
// pintados tal cual («1665'») eran ilegibles Y empujaban el nombre de la mesa a dos renglones en una ficha de 160 px.
// Las unidades (min, h, d) son las mismas en los tres idiomas, así que no necesita traducción.
function fmtDurMin(mins){
  const m = Math.max(0, Math.round(Number(mins) || 0));
  if(m < 60) return m + ' min';
  const h = Math.floor(m / 60);
  if(h < 24) return h + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
  const d = Math.floor(h / 24);
  return d > 30 ? '+30 d' : d + ' d';
}
// Versión corta para la esquina de una ficha de mesa: «12'», «1 h 05», «2 d».
function fmtDurCorta(mins){
  const m = Math.max(0, Math.round(Number(mins) || 0));
  return m < 60 ? m + "'" : fmtDurMin(m);
}
function timeAgo(iso){
  if(!iso) return '';
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if(mins < 1) return t('time.now');
  return mins < 60 ? t('time.minsAgo').replace('${n}', mins) : t('time.ago').replace('${d}', fmtDurMin(mins));
}

function minutesSince(iso){
  if(!iso) return 0;
  return Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
}


// Click sobre un plato en cocina: avanza su estado en espera -> en
// preparación -> listo para recoger -> recogido. Los tres primeros pasos
// los da cocina sola; el último (recogido) también lo puede dar cocina
// tocando otra vez el mismo botón cuando alguien se lo lleva del pase —
// antes ese último paso solo lo podía dar Sala desde su propia pantalla,
// y en cocinas donde el mismo puesto controla el pase no tenía sentido
// obligar a cambiar de pantalla para una confirmación tan simple.
// ⚠️ Decisión del dueño (1/10): cocina termina en "entregado" (servido,
// listo en el pase) y ya no puede dar el paso siguiente. Antes este mismo
// ciclo dejaba que cocina marcara también "recogido" — el paso que le
// corresponde a SALA (ver marcarTandaRecogidaDesdeSala) — así que un
// pedido para llevar podía quedar "recogido" sin que nadie de sala lo
// hubiera tocado nunca.
function cycleLineEstado(orderId, idx){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const line = order && order.items[idx];
  if(!line) return;
  if(line.estado === 'cocina') setLineEstado(orderId, idx, 'preparando');
  else if(line.estado === 'preparando') setLineEstado(orderId, idx, 'entregado');
}

// "Deshacer" a nivel general (pedido del dueño, 9/09): un toque de más en
// cocina no tenía ninguna forma de arreglarse sin liarla más. No hace falta
// una flecha en cada plato — basta un único botón que deshaga el ÚLTIMO
// movimiento, sea de un plato suelto o de una tanda entera marcada de
// golpe. Guarda solo el estado de ANTES de cada acción (no todo el pedido),
// y solo en memoria: no hace falta que sobreviva a un recargo de página,
// es para el "uy, me he equivocado" de hace 5 segundos.
let kitchenUndoStack = [];
function pushKitchenUndo(orderId, idxs){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const changes = idxs.map(idx => {
    const l = order.items[idx] || {};
    return {idx, estado: l.estado, preparandoAt: l.preparandoAt, entregadoAt: l.entregadoAt, recogidoAt: l.recogidoAt};
  });
  kitchenUndoStack.push({orderId, changes});
  if(kitchenUndoStack.length > 10) kitchenUndoStack.shift();
}
function undoLastKitchenAction(){
  const last = kitchenUndoStack.pop();
  if(!last){ showToast(t('kitchen.nothingToUndo')); return; }
  const order = DB.tpvOrders.find(o => o.id === last.orderId);
  if(!order) return;
  last.changes.forEach(prev => {
    const l = order.items[prev.idx];
    if(!l) return;
    ['estado','preparandoAt','entregadoAt','recogidoAt'].forEach(field => {
      if(prev[field] === undefined) delete l[field];
      else l[field] = prev[field];
    });
  });
  checkComandaCierre(order);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  if((order.tipo === 'takeaway' || order.tipo === 'delivery') && typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  showToast(t('kitchen.undoneOk'));
  withScrollPreserved(() => {
    const active = document.querySelector('.view.active');
    if(active && active.id === 'view-comandascocina') renderComandasCocina();
    else if(active && active.id === 'view-tpv') renderTPV();
    const overlay = document.getElementById('modal-overlay');
    if(overlay && overlay.classList.contains('active')) renderTableOrderModal(last.orderId);
  });
}

function markLineRecogida(orderId, idx){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const line = order && order.items[idx];
  if(!line || line.recogidoAt) return;
  pushKitchenUndo(orderId, [idx]);
  line.recogidoAt = new Date().toISOString();
  if(typeof checkComandaCierre === 'function') checkComandaCierre(order);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  withScrollPreserved(() => {
    const active = document.querySelector('.view.active');
    if(active && active.id === 'view-comandascocina') renderComandasCocina();
    else if(active && active.id === 'view-tpv') renderTPV();
    const overlay = document.getElementById('modal-overlay');
    if(overlay && overlay.classList.contains('active')) renderTableOrderModal(orderId);
  });
}

// Click sobre el nombre de un grupo (tanda) en cocina: avanza el estado de todos sus platos a la vez
function cycleGroupEstado(orderId, tanda, vale){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const idxsAfectados = [];
  (order.items||[]).forEach((line, idx) => {
    if((line.tanda||'') === tanda && (vale == null || (line.vale||1) === Number(vale))){
      if(line.estado === 'cocina' || line.estado === 'preparando') idxsAfectados.push(idx);
    }
  });
  avanzarLineasCocina(orderId, idxsAfectados);
}
// Avanza un paso un grupo concreto de platos de un pedido (los de una tanda entera, o los de una «ronda»
// del modo caos): en espera → en preparación → listo en el pase. Todo el camino de guardar, deshacer,
// sincronizar y repintar vive aquí, para que los dos botones hagan EXACTAMENTE lo mismo.
function avanzarLineasCocina(orderId, idxs){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !idxs || !idxs.length) return;
  pushKitchenUndo(orderId, idxs);
  let changed = false;
  idxs.forEach(idx => {
    const line = order.items[idx];
    if(!line) return;
    if(line.estado === 'cocina'){ line.estado = 'preparando'; line.preparandoAt = new Date().toISOString(); changed = true; }
    else if(line.estado === 'preparando'){ line.estado = 'entregado'; line.entregadoAt = new Date().toISOString(); changed = true; }
  });
  if(!changed) return;
  checkComandaCierre(order);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  // Sin esto, el cliente seguía viendo «en preparación» aunque cocina ya lo
  // hubiera dado por hecho tocando el grupo (1/10): solo se publicaba al
  // tocar plato a plato (setLineEstado).
  if((order.tipo === 'takeaway' || order.tipo === 'delivery') && typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  withScrollPreserved(() => {
    const active = document.querySelector('.view.active');
    if(active && active.id === 'view-comandascocina') renderComandasCocina();
    else if(active && active.id === 'view-tpv') renderTPV();
    const overlay = document.getElementById('modal-overlay');
    if(overlay && overlay.classList.contains('active')) renderTableOrderModal(orderId);
  });
}

// SALA confirma que el cliente (o el repartidor) se ha llevado TODA una
// tanda de golpe — el paso final del ciclo, que ya NO puede dar cocina
// (ver cycleLineEstado/cycleGroupEstado). Mismo patrón de "marcar grupo"
// que ya usa cocina para sus propios pasos, pero solo para este último.
/* ⚠️ DECISIÓN DEL DUEÑO (8/11): el «recogido» ya NO lo marca Sala, lo marca COCINA. Sala solo marcha las comandas y ve
   «Listo en el pase»; cuando el camarero se lleva el plato, quien pulsa es la cocina. (Revierte lo del 1/10.) */
function marcarTandaRecogida(orderId, tanda, vale){ return marcarTandaRecogidaDesdeSala(orderId, tanda, vale); }
function marcarTandaRecogidaDesdeSala(orderId, tanda, vale){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const idxs = [];
  (order.items||[]).forEach((line, idx) => {
    if((line.tanda||'') === tanda && line.estado === 'entregado' && !line.recogidoAt && (vale == null || (line.vale||1) === Number(vale))) idxs.push(idx);
  });
  if(!idxs.length) return;
  pushKitchenUndo(orderId, idxs);
  idxs.forEach(idx => { order.items[idx].recogidoAt = new Date().toISOString(); });
  checkComandaCierre(order);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  if((order.tipo === 'takeaway' || order.tipo === 'delivery') && typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  withScrollPreserved(() => {
    const active = document.querySelector('.view.active');
    if(active && active.id === 'view-tpv') renderTPV();
    else if(active && active.id === 'view-comandascocina') renderComandasCocina();
    const overlay = document.getElementById('modal-overlay');
    if(overlay && overlay.classList.contains('active')) renderTableOrderModal(orderId);
  });
}

// Marcar un plato/bebida como agotado a media comanda, sin salir de la
// pantalla que ya se tiene abierta (Comandas Cocina, o el TPV en Sala) ni
// pedir permiso de editar: "Oferta Gastronómica" (Carta) está oculta para
// el personal sin permiso de edición, así que antes la única forma de
// avisar de que algo se había terminado era decírselo a alguien con
// acceso. Este toggle actúa directamente sobre DB.cartas (no pasa por el
// borrador del editor de Carta, cartaEdit) y se guarda al instante.
/* AGOTADO AVISA A TODOS (17/12): marcar un plato como agotado (o devolverlo) lo veía solo quien lo marcaba, hasta que sincronizaba la carta.
   Ahora, lo marque cocina o sala: (1) un aviso en el chat general (con banner urgente cuando se agota), (2) una franja «Agotado ahora»
   siempre a la vista en el TPV y en la pantalla de cocina, y (3) si el negocio imprime, un vale en cada impresora de comandas. */
function agotadosAhora(){
  const out = [];
  getActiveCartas().forEach(c => (c.secciones || []).forEach(sec => (sec.platos || []).forEach(p => { if(p.disponible === false) out.push(tItem(p)); })));
  (DB.menus || []).forEach(m => {
    if(m.disponible === false) out.push(tItem(m));
    (m.grupos || []).forEach(g => (g.opciones || []).forEach(o => { if(o.disponible === false) out.push(`${tItem(o)} (${tItem(m)})`); }));
  });
  return [...new Set(out)];
}
function agotadosFranjaHtml(){
  const L = agotadosAhora();
  if(!L.length) return '';
  const ver = L.slice(0, 10).map(n => `<span class="gg-ag-n">${escapeHtml(n)}</span>`).join('');
  return `<div class="gg-agotados" role="status"><i class="ti ti-flame-off" aria-hidden="true"></i><b>${escapeHtml(gl({es:'Agotado ahora', ca:'Esgotat ara', en:'Sold out now'}))}</b>${ver}${L.length > 10 ? `<span class="gg-ag-mas">+${L.length - 10}</span>` : ''}</div>`;
}
// La franja «Agotado ahora» tiene que cambiar en cuanto se marca, no al repintar la pantalla por otra causa.
function agotadosRefrescar(){
  try{
    const a = document.querySelector('.view.active');
    if(!a) return;
    if(a.id === 'view-tpv' && typeof renderTPV === 'function') renderTPV();
    else if(a.id === 'view-comandascocina') renderComandasCocina();
  }catch(e){}
}
function avisarAgotado(nombre, agotado){
  try{
    const authorId = getChatAuthor(), autor = getChatAuthorName(authorId);
    if(!DB.chatMessages) DB.chatMessages = [];
    const txt = (agotado ? '🚫 Agotado: ' : '✅ Vuelve a haber: ') + nombre;
    DB.chatMessages.push({id: genId(), channel: 'general', authorId, authorName: autor, text: txt, sys: {k: 'agotado', nombre, agotado: !!agotado}, ts: new Date().toISOString(), ...(agotado ? {urgent: true} : {})});
    if(agotado && typeof sendPushToAll === 'function') sendPushToAll('🚫 ' + autor, txt);
    setTimeout(agotadosRefrescar, 0);
    const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
    if(modo === 'impresion' && typeof ensureComandaPrinters === 'function'){
      const titulo = (agotado ? gl({es:'AGOTADO', ca:'ESGOTAT', en:'SOLD OUT'}) : gl({es:'DISPONIBLE DE NUEVO', ca:'DISPONIBLE DE NOU', en:'BACK IN STOCK'})) + ' · ' + autor;
      ensureComandaPrinters().filter(p => p.activo).forEach(p => printComandaTicket(p.nombre, (agotado ? '🚫 ' : '✅ ') + titulo, [{qty: '', name: nombre, notas: ''}], p.anchoTicket, null, p.id));
    }
  }catch(e){ console.error('avisarAgotado', e); }
}
function quickToggleDishAvailability(cartaId, secId, platoId){
  const carta = (DB.cartas||[]).find(c => c.id === cartaId);
  const sec = carta && (carta.secciones||[]).find(s => s.id === secId);
  const p = sec && (sec.platos||[]).find(x => x.id === platoId);
  if(!p) return;
  p.disponible = p.disponible === false ? true : false;
  logAudit('availability', t(p.disponible===false ? 'audit.dishMarkedOut' : 'audit.dishMarkedAvailable').replace('${name}', tItem(p)));
  avisarAgotado(tItem(p), p.disponible === false);
  saveDB();
  renderMarkDishOutModal();
  const active = document.querySelector('.view.active');
  if(active && active.id === 'view-carta' && typeof renderCartaSecciones === 'function') renderCartaSecciones();
}
/* Los menús también se agotan, y de dos formas distintas: puede acabarse una
   OPCIÓN concreta (el solomillo de los Segundos) sin que el menú deje de
   servirse, o puede acabarse el menú entero. Antes este modal solo recorría
   DB.cartas, así que lo único que se podía marcar era carta suelta y quien
   quisiera avisar de que se había terminado un plato del menú del día tenía
   que ir a buscar a alguien con permiso de edición. */
function quickToggleMenuOptionAvailability(menuId, grupoId, opcionId){
  const m = (DB.menus||[]).find(x => x.id === menuId);
  const g = m && (m.grupos||[]).find(x => x.id === grupoId);
  const o = g && (g.opciones||[]).find(x => x.id === opcionId);
  if(!o) return;
  o.disponible = o.disponible === false ? true : false;
  avisarAgotado(`${tItem(o)} (${tItem(m)})`, o.disponible === false);
  saveDB();
  renderMarkDishOutModal();
}
function quickToggleMenuAvailability(menuId){
  const m = (DB.menus||[]).find(x => x.id === menuId);
  if(!m) return;
  m.disponible = m.disponible === false ? true : false;
  avisarAgotado(tItem(m), m.disponible === false);
  saveDB();
  renderMarkDishOutModal();
}
/* «Marcar agotado» en tres pasos (29/10, pedido del dueño): antes salían TODOS los platos del tirón, en una
   lista larguísima. Ahora se entra por lo que se sirve (cartas y menús), luego por categoría y, dentro de
   cada una, los platos con su interruptor. `dishOutNav` recuerda dónde se está para que, al marcar un
   plato, el modal se repinte en el mismo sitio y no vuelva al principio. */
let dishOutNav = {nivel:'raiz'};
function openMarkDishOutModal(){
  dishOutNav = {nivel:'raiz'};
  renderMarkDishOutModal();
}
function dishOutIr(nivel, ids){
  dishOutNav = Object.assign({nivel}, ids || {});
  renderMarkDishOutModal();
}
function renderMarkDishOutModal(){
  const area = currentArea();
  // Antes se excluían las cartas de bebidas con !isBebidaCarta(c), que en
  // Sala (donde toda carta ES de bebidas) dejaba la lista siempre vacía —
  // el filtro por área ya es suficiente, esa exclusión era innecesaria en
  // Cocina (sus cartas nunca son de bebidas) y rompía Sala del todo.
  const cartas = (DB.cartas||[]).filter(c => (c.area||'cocina')===area);
  const menus = (DB.menus||[]).filter(m => (m.area||'cocina')===area);
  const nav = dishOutNav || {nivel:'raiz'};
  const cuenta = lista => ({total: lista.length, fuera: lista.filter(x => x.disponible===false).length});
  const resumen = c => c.total
    ? `${c.total} ${gl({es:c.total===1?'plato':'platos', ca:c.total===1?'plat':'plats', en:c.total===1?'item':'items'})}${c.fuera ? ` · <b class="dishout-fuera">${c.fuera} ${gl({es:c.fuera===1?'agotado':'agotados', ca:c.fuera===1?'esgotat':'esgotats', en:'out'})}</b>` : ''}`
    : gl({es:'Sin platos', ca:'Sense plats', en:'No items'});
  const fila = (icono, nombre, c, onclick) => `
    <button type="button" class="dishout-fila" onclick="${onclick}">
      <span class="dishout-ico"><i class="ti ${icono}"></i></span>
      <span class="dishout-txt"><strong>${escapeHtml(nombre)}</strong><small>${resumen(c)}</small></span>
      <i class="ti ti-chevron-right dishout-go" aria-hidden="true"></i>
    </button>`;
  const interruptor = (agotado, onclick) => `<button type="button" class="btn btn-sm btn-fino ${agotado?'is-off':''}" onclick="${onclick}"><i class="ti ${agotado?'ti-flame-off':'ti-check'}"></i> ${agotado?t('common.unavailable'):t('common.available')}</button>`;
  const filaPlato = (nombre, agotado, onclick) => `
    <div class="dishout-plato${agotado?' is-off':''}"><span>${escapeHtml(nombre)}</span>${interruptor(agotado, onclick)}</div>`;

  let titulo = t(area==='sala' ? 'title.markDishOutSala' : 'title.markDishOut');
  let migas = '', atras = '', cuerpo = '', ayuda = `<p class="dishout-ayuda">${tA('label.markDishOutHelp')}</p>`;

  const carta = nav.cartaId != null ? cartas.find(c => c.id === nav.cartaId) : null;
  const menu = nav.menuId != null ? menus.find(m => m.id === nav.menuId) : null;
  const sec = carta && nav.secId != null ? (carta.secciones||[]).find(s => s.id === nav.secId) : null;
  const grupo = menu && nav.grupoId != null ? (menu.grupos||[]).find(g => g.id === nav.grupoId) : null;

  if(nav.nivel === 'plato' && carta && sec){
    migas = `${escapeHtml(carta.nombre)} › ${escapeHtml(sec.nombre)}`;
    atras = `dishOutIr('cat',{cartaId:${carta.id}})`;
    cuerpo = (sec.platos||[]).map(p => filaPlato(tItem(p), p.disponible===false, `quickToggleDishAvailability(${carta.id},${sec.id},${p.id})`)).join('')
      || `<div class="empty" style="padding:14px">${t('empty.noDishesToday')}</div>`;
    ayuda = '';
  }else if(nav.nivel === 'cat' && carta){
    migas = escapeHtml(carta.nombre);
    atras = `dishOutIr('raiz')`;
    const secs = (carta.secciones||[]).filter(s => (s.platos||[]).length);
    cuerpo = secs.map(s => fila('ti-folder', s.nombre, cuenta(s.platos), `dishOutIr('plato',{cartaId:${carta.id},secId:${s.id}})`)).join('')
      || `<div class="empty" style="padding:14px">${t('empty.noDishesToday')}</div>`;
    ayuda = '';
  }else if(nav.nivel === 'opcion' && menu && grupo){
    migas = `${escapeHtml(tItem(menu))} › ${escapeHtml(tItem(grupo))}`;
    atras = `dishOutIr('grupo',{menuId:${menu.id}})`;
    cuerpo = (grupo.opciones||[]).map(o => filaPlato(tItem(o), o.disponible===false, `quickToggleMenuOptionAvailability(${menu.id},${grupo.id},${o.id})`)).join('');
    ayuda = '';
  }else if(nav.nivel === 'grupo' && menu){
    migas = escapeHtml(tItem(menu));
    atras = `dishOutIr('raiz')`;
    const grupos = (menu.grupos||[]).filter(g => (g.opciones||[]).length);
    cuerpo = `<div class="dishout-plato dishout-menu${menu.disponible===false?' is-off':''}"><span><i class="ti ti-list-details"></i> ${gl({es:'Menú entero', ca:'Menú sencer', en:'Whole menu'})}</span>${interruptor(menu.disponible===false, `quickToggleMenuAvailability(${menu.id})`)}</div>`
      + grupos.map(g => fila('ti-folder', tItem(g), cuenta(g.opciones), `dishOutIr('opcion',{menuId:${menu.id},grupoId:${g.id}})`)).join('');
    ayuda = '';
  }else{
    // Raíz: lo que se sirve. Cartas primero, menús después.
    const filasCartas = cartas.map(c => {
      const platos = (c.secciones||[]).reduce((a, x) => a.concat(x.platos||[]), []);
      return platos.length ? fila('ti-book-2', c.nombre, cuenta(platos), `dishOutIr('cat',{cartaId:${c.id}})`) : '';
    }).join('');
    const filasMenus = menus.map(m => {
      const opciones = (m.grupos||[]).reduce((a, g) => a.concat(g.opciones||[]), []);
      const c = cuenta(opciones); if(m.disponible===false) c.fuera = c.total;
      return fila('ti-list-details', tItem(m), c, `dishOutIr('grupo',{menuId:${m.id}})`);
    }).join('');
    const etq = txt => `<div class="dishout-etq">${txt}</div>`;
    cuerpo = (filasCartas ? etq(gl({es:'Cartas', ca:'Cartes', en:'Menus (à la carte)'})) + filasCartas : '')
      + (filasMenus ? etq(gl({es:'Menús', ca:'Menús', en:'Set menus'})) + filasMenus : '');
    if(!cuerpo) cuerpo = `<div class="empty" style="padding:14px">${t('empty.noDishesToday')}</div>`;
  }

  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-flame-off"></i> ${titulo}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    ${atras ? `<div class="dishout-nav"><button type="button" class="btn btn-sm btn-fino" onclick="${atras}"><i class="ti ti-arrow-left"></i> ${t('common.back')}</button><span class="dishout-migas">${migas}</span></div>` : ayuda}
    <div class="dishout-lista">${cuerpo}</div>
    <div class="modal-footer">
      <button class="btn btn-fino" onclick="closeModal()">${t('common.close')}</button>
    </div>
  `, {xl:true});
}

// De qué carta viene un plato de línea suelta (no de menú) — un plato de
// carta se guarda en la línea solo con su platoId (el id dentro de la
// sección de ESA carta), sin más referencia. Se busca en todas las cartas
// del área porque los ids de plato son únicos en todo el negocio.
function findCartaNombreForPlatoId(platoId){
  if(platoId == null) return null;
  for(const c of (DB.cartas||[])){
    for(const s of (c.secciones||[])){
      if((s.platos||[]).some(p => p.id === platoId)) return c.nombre;
    }
  }
  return null;
}

/* MODO CAOS EN COCINA (13/09, pedido del dueño)
   ─────────────────────────────────────────────
   El hermano del de Sala, y por la misma razón. En hora punta, los tickets
   bien ordenados por pedido dejan de ayudar: el cocinero no necesita saber
   de qué mesa es cada cosa, necesita saber QUÉ SACA AHORA. Con ocho tickets
   en pantalla, eso obliga a comparar relojes a ojo mientras suena todo.

   Aquí se tira la organización bonita y queda una sola lista con lo que está
   PENDIENTE (nada entregado ni recogido), el que más lleva esperando arriba,
   el tiempo en grande y un solo botón por plato. La mesa se dice, pero en
   pequeño: es el dato de apoyo, no el criterio.

   Es un modo de VER, no de trabajar distinto: los botones son los mismos
   (cycleLineEstado), así que lo que se marca aquí vale igual en la vista
   normal y en Sala. */
let chaosCocina = false;
function toggleChaosCocina(){
  chaosCocina = !chaosCocina;
  renderComandasCocina();
  scrollContentToTop();
}

// Todo lo que cocina tiene pendiente, de todos los pedidos, en una sola
// lista y por orden de espera. Se excluyen las bebidas (no son de cocina) y
// lo que ya está entregado o recogido.
/* COCINA = SOLO COCINA (7/11). Una línea es de bebida si lleva la marca, o si su plato vive en una carta de
   SALA (líneas antiguas o creadas por otra vía podían no llevarla). Todo lo que pinta Comandas Cocina pasa por
   aquí: antes las alergias de una bebida se colaban en el aviso de un ticket de cocina. */
function esLineaDeBebida(line){
  if(!line) return false;
  if(line.bebida) return true;
  if(line.platoId != null && !line.menuId){
    for(const c of (DB.cartas||[])){
      if((c.area||'cocina') !== 'sala') continue;
      for(const sec of (c.secciones||[])){
        if((sec.platos||[]).some(p => p.id === line.platoId)) return true;
      }
    }
  }
  return false;
}
function lineasPendientesCocina(allOrders){
  const fuera = [];
  allOrders.forEach(order => {
    (order.items||[]).forEach((line, idx) => {
      if(esLineaDeBebida(line)) return;
      if(!line.estado) return;                         // sin marchar: no es de cocina todavía
      if(line.estado === 'entregado' || line.recogidoAt) return;
      const enviado = line.enviadoAt ? new Date(line.enviadoAt).getTime() : Date.now();
      fuera.push({order, line, idx, enviado, mins: Math.max(0, Math.round((Date.now()-enviado)/60000))});
    });
  });
  // El que más lleva esperando, primero.
  fuera.sort((a,b) => a.enviado - b.enviado);
  return fuera;
}

/* MODO CAOS, REPENSADO (29/10): POR MESAS.
   La primera versión era una lista plana de platos por espera. En un servicio real eso rompe a la mesa: sus
   platos quedaban esparcidos por la lista, y si pedía en dos momentos (entrantes ahora, una ración más a los
   diez minutos) parecían pedidos sin relación. Ahora cada mesa es UNA tarjeta, ordenadas por lo que más lleva
   esperando su plato más antiguo (el criterio de siempre), y dentro de ella lo pendiente va en «rondas»: lo que
   se marchó junto, con su propia hora, su estado y su botón. «Por plato» suma lo mismo por plato (6 croquetas
   entre cuatro mesas): para cocinar por tandas, solo para mirar. */
let chaosVista = 'mesas';
function setChaosVista(v){
  chaosVista = v === 'plato' ? 'plato' : 'mesas';
  renderComandasCocina();
}
// Las líneas pendientes de UN pedido se agrupan en rondas: misma tanda y marchadas con menos de 90 s de
// diferencia (un solo toque de «marchar» las deja con segundos de diferencia, nunca con minutos).
function rondasDePedido(lineas){
  const orden = [...lineas].sort((a, b) => a.enviado - b.enviado);
  const rondas = [];
  orden.forEach(x => {
    const tanda = x.line.tanda || '';
    const vale = x.line.vale || 1;
    const r = rondas.find(q => q.tanda === tanda && q.vale === vale && Math.abs(x.enviado - q.inicio) <= 90000);
    if(r) r.lineas.push(x);
    else rondas.push({tanda, vale, inicio: x.enviado, lineas: [x]});
  });
  return rondas;
}
function cycleRondaEstado(orderId, idxsTxt){
  avanzarLineasCocina(orderId, String(idxsTxt).split(',').map(Number).filter(n => !isNaN(n)));
}
function nivelEspera(mins){ return mins >= 15 ? 'r' : mins >= 5 ? 'a' : ''; }

/* LO QUE ESPERA EN EL PASE (29/10): platos ya listos que sala todavía no ha recogido. Es comida que se enfría
   y, hasta ahora, desaparecía de esta pantalla en cuanto cocina la marcaba como lista. Se enseña por mesa, con
   cuánto lleva esperando (ámbar a los 3 min, rojo a los 6) y un botón para avisar a sala sin escribir nada. */
function lineasEnPase(allOrders){
  const porPedido = new Map();
  allOrders.forEach(order => (order.items||[]).forEach(line => {
    if(esLineaDeBebida(line) || line.estado !== 'entregado' || line.recogidoAt) return;
    const desde = line.entregadoAt ? new Date(line.entregadoAt).getTime() : Date.now();
    if(!porPedido.has(order.id)) porPedido.set(order.id, {order, lineas: [], desde});
    const g = porPedido.get(order.id);
    g.lineas.push(line); g.desde = Math.min(g.desde, desde);
  }));
  return [...porPedido.values()].sort((a, b) => a.desde - b.desde);
}
function paseHtml(allOrders){
  const grupos = lineasEnPase(allOrders);
  if(!grupos.length) return '';
  const total = grupos.reduce((a, g) => a + g.lineas.length, 0);
  const filas = grupos.map(({order, lineas, desde}) => {
    const mins = Math.max(0, Math.round((Date.now() - desde) / 60000));
    const nivel = mins >= 6 ? 'r' : mins >= 3 ? 'a' : '';
    const { titulo } = ticketTituloMeta(order);
    const avisado = order.paseAvisadoAt && (Date.now() - new Date(order.paseAvisadoAt).getTime()) < 3 * 60000;
    return `
      <div class="cz-pase-it ${nivel}">
        <div class="cz-pase-txt"><strong>${escapeHtml(titulo)}</strong><span>${lineas.map(l => `${fmtNum(l.qty)}× ${escapeHtml(l.name)}`).join(' · ')}</span></div>
        <b class="cz-pase-min">${fmtDurCorta(mins)}</b>
        <button type="button" class="btn btn-sm btn-fino is-on" onclick="marcarPaseRecogido(${order.id})" title="${escapeHtml(gl({es:'Sala se lo ha llevado', ca:'La sala s\'ho ha endut', en:'The floor took it'}))}"><i class="ti ti-check"></i> ${gl({es:'Recogido', ca:'Recollit', en:'Picked up'})}</button>
        <button type="button" class="btn btn-sm btn-fino${avisado ? ' is-on' : ''}" ${avisado ? 'disabled' : ''} onclick="avisarPase(${order.id})"><i class="ti ${avisado ? 'ti-check' : 'ti-bell-ringing'}"></i> ${avisado ? gl({es:'Avisado', ca:'Avisat', en:'Alerted'}) : gl({es:'Avisar', ca:'Avisar', en:'Alert'})}</button>
      </div>`;
  }).join('');
  return `
    <div class="cz-pase">
      <div class="cz-pase-cab"><span><i class="ti ti-bell-ringing"></i> ${gl({es:'En el pase', ca:'Al pas', en:'At the pass'})}</span><small>${total} ${gl({es:total===1?'plato esperando a sala':'platos esperando a sala', ca:total===1?'plat esperant la sala':'plats esperant la sala', en:'waiting for the floor'})}</small></div>
      ${filas}
    </div>`;
}
function marcarPaseRecogido(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const tandas = [...new Set((order.items||[]).filter(l => !esLineaDeBebida(l) && l.estado === 'entregado' && !l.recogidoAt).map(l => l.tanda || ''))];
  tandas.forEach(tn => marcarTandaRecogidaDesdeSala(orderId, tn));
}
function avisarPase(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const { titulo } = ticketTituloMeta(order);
  const authorId = getChatAuthor();
  const autor = getChatAuthorName(authorId);
  const texto = `🍳 ${titulo}: ${gl({es:'listo en el pase, venid a recogerlo', ca:'llest al pas, veniu a recollir-ho', en:'ready at the pass, come and collect'})}`;
  DB.chatMessages.push({id: genId(), channel: 'sala', authorId, authorName: autor, text: texto, sys: {k: 'pase', titulo}, ts: new Date().toISOString(), urgent: true});
  order.paseAvisadoAt = new Date().toISOString();
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  if(typeof sendPushToAll === 'function') sendPushToAll('🍳 ' + autor, texto);
  showToast(gl({es:'Sala avisada', ca:'Sala avisada', en:'Dining room alerted'}));
  renderComandasCocina();
}

function renderChaosCocinaHtml(allOrders){
  const pendientes = lineasPendientesCocina(allOrders);
  const pase = paseHtml(allOrders);
  if(!pendientes.length){
    return pase + `<div class="empty"><i class="ti ti-mood-smile"></i>${t('kitchen.chaos.empty')}</div>`;
  }
  const porPedido = new Map();
  pendientes.forEach(x => { if(!porPedido.has(x.order.id)) porPedido.set(x.order.id, {order: x.order, lineas: []}); porPedido.get(x.order.id).lineas.push(x); });
  const mesas = [...porPedido.values()].sort((a, b) => Math.min(...a.lineas.map(x => x.enviado)) - Math.min(...b.lineas.map(x => x.enviado)));
  const platos = pendientes.length;

  const vistas = `
    <div class="cz-vistas">
      <button type="button" class="btn btn-sm btn-fino ${chaosVista==='mesas'?'is-on':''}" onclick="setChaosVista('mesas')"><i class="ti ti-layout-list"></i> ${gl({es:'Por mesas', ca:'Per taules', en:'By table'})}</button>
      <button type="button" class="btn btn-sm btn-fino ${chaosVista==='plato'?'is-on':''}" onclick="setChaosVista('plato')"><i class="ti ti-chart-bar"></i> ${gl({es:'Por plato', ca:'Per plat', en:'By dish'})}</button>
    </div>`;
  const cabecera = `
    <div class="cz-cab">
      <span><i class="ti ti-flame"></i> ${t('kitchen.chaos.title')}</span>
      <span class="cz-cuenta">${mesas.length} ${gl({es:mesas.length===1?'mesa':'mesas', ca:mesas.length===1?'taula':'taules', en:mesas.length===1?'table':'tables'})} · ${platos} ${platos === 1 ? t('kitchen.chaos.dish') : t('kitchen.chaos.dishes')}</span>
    </div>`;

  if(chaosVista === 'plato'){
    const grupos = new Map();
    pendientes.forEach(x => {
      const k = (x.line.name || '').trim();
      if(!grupos.has(k)) grupos.set(k, {nombre: k, qty: 0, prep: 0, primero: x.enviado, donde: [], fam: familiaDeLinea(x.line, x.line.tanda)});
      const g = grupos.get(k);
      const q = Number(x.line.qty) || 1;
      g.qty += q; if(x.line.estado === 'preparando') g.prep += q;
      g.donde.push({titulo: comandaOrderTitle(x.order).split(' · ')[0], qty: q, mins: x.mins});
    });
    const filas = [...grupos.values()].sort((a, b) => a.primero - b.primero).map(g => `
      <div class="cz-plato-fila">
        <div class="cz-cant">${fmtNum(g.qty)}<small>×</small></div>
        <div class="cz-plato-txt">
          <strong>${escapeHtml(g.nombre)}</strong>
          ${g.fam ? `<span class="cz-fam">${escapeHtml(g.fam)}</span>` : ''}
          <div class="cz-donde">${g.donde.map(d => `<span class="cz-chip ${nivelEspera(d.mins)}">${escapeHtml(d.titulo)}${d.qty > 1 ? ' ×' + fmtNum(d.qty) : ''} · ${fmtDurCorta(d.mins)}</span>`).join('')}</div>
        </div>
        ${g.prep ? `<span class="kt-st p">${fmtNum(g.prep)} ${gl({es:'en preparación', ca:'en preparació', en:'preparing'})}</span>` : ''}
      </div>`).join('');
    return cabecera + pase + vistas + `<div class="cz-lista">${filas}</div>`;
  }

  const tarjetas = mesas.map(({order, lineas}) => {
    const masViejo = Math.min(...lineas.map(x => x.enviado));
    const mins = Math.max(0, Math.round((Date.now() - masViejo) / 60000));
    const nivel = nivelEspera(mins);
    const table = order.tableId ? (DB.tables||[]).find(x => x.id === order.tableId) : null;
    const titulo = table ? orderTableDisplayName(order, table) : togoOrderLabel(order);
    const meta = [];
    if(table){
      if(order.pax) meta.push(`${order.pax} ${t('common.persAbbr')}`);
      const emp = order.camareroId ? (DB.employees||[]).find(e => e.id === order.camareroId) : null;
      if(emp) meta.push((emp.name||'').trim().split(/\s+/)[0]);
    }else{
      if(order.clienteNombre) meta.push(order.clienteNombre);
      if(order.time) meta.push(gl({es:'a las ', ca:'a les ', en:'at '}) + order.time);
    }
    const alergias = ticketAlergiaTextos(order);
    const rondas = rondasDePedido(lineas);
    const sinMarchar = (order.items||[]).filter(l => !esLineaDeBebida(l) && !l.estado);
    const rondasHtml = rondas.map(r => {
      const rMins = Math.max(0, Math.round((Date.now() - r.inicio) / 60000));
      const hay = r.lineas.some(x => x.line.estado === 'cocina');
      const idxs = r.lineas.map(x => x.idx).join(',');
      const hora = new Date(r.inicio).toLocaleTimeString(localeActual(), {hour:'2-digit', minute:'2-digit'});
      const nom = r.tanda || (rondas.length > 1 ? gl({es:'Pedido de las ', ca:'Comanda de les ', en:'Order from '}) + hora : gl({es:'Todo junto', ca:'Tot junt', en:'All together'}));
      const cls = hay ? 'nuevo' : 'prep';
      return `
        <div class="kt-cu ${cls} cz-ronda">
          <div class="kt-rail"><span class="kt-dot p"></span></div>
          <div>
            <button type="button" class="kt-cn avanza" onclick="cycleRondaEstado(${order.id}, '${idxs}')" title="${escapeHtml(gl({es:'Tocar para avanzar todo el bloque', ca:'Toca per avançar tot el bloc', en:'Tap to advance the whole block'}))}"><b>${escapeHtml(nom)}</b><i class="ti ti-chevrons-right kt-go" aria-hidden="true"></i><span class="cz-hora ${nivelEspera(rMins)}">${rMins}'</span></button>
            ${r.lineas.map(({line}) => {
              const fam = familiaDeLinea(line, r.tanda);
              return `<div class="kt-pl"><span class="q">${fmtNum(line.qty)}×</span><span class="n">${escapeHtml(line.name)}${line.estado === 'preparando' ? ' <i class="ti ti-flame kt-fuego"></i>' : ''}</span>${fam ? `<span class="fam">${escapeHtml(fam)}</span>` : ''}</div>
                ${line.notas && !/^Menú: /.test(line.notas) ? `<div class="kt-nt">${escapeHtml(line.notas)}</div>` : ''}`;
            }).join('')}

          </div>
        </div>`;
    }).join('');
    return `
      <div class="kt cz-mesa" data-orden="${order.id}">
        <div class="kt-bar ${nivel}"></div>
        <div class="kt-h">
          <div><div class="kt-mesa">${escapeHtml(titulo)}</div><div class="kt-meta">${meta.map(escapeHtml).join(' · ')}</div></div>
          <div class="kt-tm ${nivel}">${fmtDurCorta(mins)}<small>${gl({es:'esperando', ca:'esperant', en:'waiting'})}</small></div>
        </div>
        ${alergias.length ? `<div class="kt-alergia"><i class="ti ti-alert-triangle"></i><div><small>${gl({es:'Alergias', ca:'Al·lèrgies', en:'Allergies'})}</small>${escapeHtml(alergias.join(' · '))}</div></div>` : ''}
        ${incidenciaFranjaHtml(order, 'cocina')}
        <div class="cz-rondas">${rondasHtml}</div>
        ${sinMarchar.length ? `<div class="cz-pendiente"><i class="ti ti-clock-pause"></i> ${sinMarchar.length} ${gl({es:sinMarchar.length===1?'plato sin marchar':'platos sin marchar', ca:sinMarchar.length===1?'plat sense marxar':'plats sense marxar', en:'not fired yet'})}</div>` : ''}
        <div class="kt-ev"><button type="button" class="btn btn-sm btn-fino" onclick="openIncidenciaModal(${order.id}, 'cocina')"><i class="ti ti-alert-triangle"></i> ${gl({es:'Incidencia en esta comanda', ca:'Incidència en aquesta comanda', en:'Incident on this order'})}</button></div>
      </div>`;
  }).join('');
  return cabecera + pase + vistas + `<div class="cz-grid">${tarjetas}</div>`;
}

/* 17/12 (dueño: «aunque haya tickets de distintas medidas que no queden espacios huecos»). Con columnas CSS (`columns`) un ticket alto que no cabe al final de una
   columna salta a la siguiente y deja un HUECO debajo de la anterior. Ahora cada ticket va a la columna MÁS BAJA en ese momento (el orden de llegada se respeta:
   el más antiguo arriba a la izquierda): las columnas acaban casi a la misma altura sea cual sea el alto de cada ticket. En móvil (una columna) no hace nada.
   Se coloca moviendo los propios nodos: sus botones y su estado siguen siendo los mismos. */
function kdsAcomodar(){
  document.querySelectorAll('#comandascocina-content .grid-kds').forEach(g => {
    const items = [...g.querySelectorAll(':scope > .kds-col > *')].concat([...g.querySelectorAll(':scope > *:not(.kds-col)')]);
    // El orden original es el del DOM antes de colocar: si ya está en columnas, se reconstruye por posición de llegada (data-kds-i).
    items.forEach((it, i) => { if(it.dataset.kdsI === undefined) it.dataset.kdsI = String(i); });
    items.sort((x, y) => Number(x.dataset.kdsI) - Number(y.dataset.kdsI));
    const w = innerWidth, movil = w <= 600;
    const gap = w <= 1100 ? 12 : 22, minCol = w <= 1100 ? 310 : 340;
    const ancho = g.clientWidth || g.parentElement.clientWidth || w;
    const n = movil ? 1 : Math.max(1, Math.floor((ancho + gap) / (minCol + gap)));
    const hechas = g.querySelectorAll(':scope > .kds-col').length;
    if(n === 1 || movil){
      if(hechas){ items.forEach(it => g.appendChild(it)); g.querySelectorAll(':scope > .kds-col').forEach(c => c.remove()); }
      g.classList.remove('kds-masonry'); return;
    }
    if(hechas === n && g.classList.contains('kds-masonry') && items.length === g.querySelectorAll(':scope > .kds-col > *').length && g.__kdsN === n && !g.__kdsRehacer) return;
    g.classList.add('kds-masonry'); g.__kdsN = n; g.__kdsRehacer = false;
    g.querySelectorAll(':scope > .kds-col').forEach(c => c.remove());
    const cols = Array.from({length: n}, () => { const c = document.createElement('div'); c.className = 'kds-col'; g.appendChild(c); return c; });
    items.forEach(it => { const baja = cols.reduce((m, c) => (c.offsetHeight < m.offsetHeight ? c : m), cols[0]); baja.appendChild(it); });
  });
}
if(typeof window !== 'undefined' && !window.__kdsResize){
  window.__kdsResize = true;
  let t = 0;
  window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { document.querySelectorAll('#comandascocina-content .grid-kds').forEach(g => { g.__kdsRehacer = true; }); kdsAcomodar(); }, 150); });
}
function renderComandasCocina(){
  const box = document.getElementById('comandascocina-content');
  if(!box) return;
  /* Esta pantalla se repinta cada 3 s para que los minutos corran. Antes cada repintado SUSTITUÍA todo el
     contenido, y como los tickets entran con una animación de aparición, cada 3 s la pantalla entera
     «parpadeaba». Ahora solo se toca el DOM si el HTML ha cambiado de verdad (un minuto más, un plato
     marcado, un pedido nuevo); si es idéntico no se hace nada. */
  const pintar = html => { if(box.__ultimoHtml !== html){ box.innerHTML = html; box.__ultimoHtml = html; kdsAcomodar(); } };

  /* Red de seguridad, además de que acceptOnlineOrder ya no marcha las líneas
     de un pedido programado: un pedido para dentro de dos semanas no puede
     verse en Cocina hoy, sea cual sea el estado de sus líneas. */
  const allOrders = DB.tpvOrders.filter(o => o.status !== 'pagada' && !esPedidoProgramadoLejano(o));

  // Sello de "ha llegado a la pantalla de Cocina", para que Sala tenga una
  // confirmación visible (ver badge en renderTableOrderModal) en vez de
  // mandar la comanda a ciegas sin saber si de verdad se está viendo en
  // cocina. Se marca solo una vez, la primera vez que esta pantalla la
  // pinta — no es prueba de que un humano la haya leído, pero sí de que
  // ha llegado de verdad al dispositivo de cocina.
  let stampedAny = false;
  allOrders.forEach(o => {
    if(!o.recibidoEnCocinaAt && (o.items||[]).some(l => l.estado && !l.bebida)){
      o.recibidoEnCocinaAt = new Date().toISOString();
      stampedAny = true;
    }
  });
  if(stampedAny) saveDB();

  const tabsHtml = `
    <div class="kds-toolbar">
      <button class="btn btn-sm btn-fino kds-tab ${comandasCocinaTab==='activas' ? 'is-on' : ''}" onclick="setComandasCocinaTab('activas')"><i class="ti ti-tools-kitchen-2"></i> ${t('tab.activeOrders')}</button>
      <button class="btn btn-sm btn-fino kds-tab ${comandasCocinaTab==='cerradas' ? 'is-on' : ''}" onclick="setComandasCocinaTab('cerradas')"><i class="ti ti-history"></i> ${t('tab.closedOrders')}</button>
      <button class="btn btn-sm btn-fino kds-undo" onclick="undoLastKitchenAction()" data-tip="${t('kitchen.undo')}" aria-label="${t('kitchen.undo')}"><i class="ti ti-arrow-back-up"></i><span class="kds-undo-txt"> ${t('kitchen.undo')}</span></button>
      <button class="btn btn-sm btn-fino" onclick="openAvisoSalaModal()"><i class="ti ti-bell-ringing"></i> ${gl({es:'Avisar a sala', ca:'Avisar la sala', en:'Alert dining room'})}</button>
      <span class="kds-sep" aria-hidden="true"></span>
      <button class="btn btn-sm btn-fino kds-toolbar-caos ${chaosCocina?'is-on':''}" onclick="toggleChaosCocina()" title="${t('kitchen.chaos.hint')}"><i class="ti ti-flame"></i> ${t('tpv.chaos.btn')}</button>
      <button class="btn btn-sm btn-fino" onclick="openMarkDishOutModal()"><i class="ti ti-flame-off"></i> ${t('btn.markDishOut')}</button>
    </div>
    ${agotadosFranjaHtml()}
  `;

  if(comandasCocinaTab === 'cerradas'){
    const todayStart = new Date(); todayStart.setHours(0,0,0,0);
    const todayMs = todayStart.getTime();
    const closed = allOrders
      .filter(o => o.cerrada)
      .map(order => {
        const lines = (order.items||[]).filter(l => l.estado && !esLineaDeBebida(l));
        const maxMs = Math.max(0, ...lines.map(l => l.entregadoAt ? new Date(l.entregadoAt).getTime() : 0));
        return {order, lines, maxMs};
      })
      .filter(({lines, maxMs}) => lines.length && maxMs >= todayMs)
      .sort((a,b) => b.maxMs - a.maxMs);

    if(!closed.length){
      pintar(tabsHtml + `<div class="empty"><i class="ti ti-history"></i>${t('empty.noClosedOrders')}</div>`);
      return;
    }

    pintar(tabsHtml + `<div class="grid grid-kds">${closed.map(({order, lines, maxMs}) => {
      // El pedido sale de "Activas" en cuanto cocina termina su parte (eso no
      // cambia: aquí ya no hay nada más que cocinar). Pero el badge de esta
      // lista histórica no debe decir "Entregado" si sala todavía no ha
      // confirmado que se lo ha llevado — si no, cocina ve "Entregado" y
      // asume que ya está en la mesa cuando puede seguir esperando en el pase.
      const allPicked = lines.every(l => l.recogidoAt);
      const { titulo, meta } = ticketTituloMeta(order);
      const estado = allPicked
        ? `<div class="kt-ok"><i class="ti ti-circle-check"></i> ${t('kitchen.delivered')}</div>`
        : `<div class="kt-ok"><i class="ti ti-bell-ringing"></i> ${t('kitchen.allReady')}</div>`;
      return `
      <div class="kt kt-cerrada" data-orden="${order.id}">
        <div class="kt-bar"></div>
        <div class="kt-h">
          <div><div class="kt-mesa">${escapeHtml(titulo)}</div><div class="kt-meta">${meta.map(escapeHtml).join(' · ')}</div></div>
          <div class="kt-tm">${maxMs ? escapeHtml(timeAgo(new Date(maxMs).toISOString())) : ''}</div>
        </div>
        <div class="kt-bl"><div class="kt-cu" style="grid-template-columns:minmax(0,1fr)"><div>
          ${lines.map(line => { const fam = familiaDeLinea(line, line.tanda); return `<div class="kt-pl hecho"><span class="q">${fmtNum(line.qty)}×</span><span class="n">${escapeHtml(line.name)}</span>${fam ? `<span class="fam">${escapeHtml(fam)}</span>` : ''}</div>`; }).join('')}
        </div></div></div>
        <div class="kt-act">${estado}</div>
      </div>`;
    }).join('')}</div>`);
    return;
  }

  /* El modo caos sustituye a los tickets, pero solo en "Activas": en el
     histórico de cerradas no hay nada pendiente que ordenar por espera. */
  if(chaosCocina){
    pintar(tabsHtml + renderChaosCocinaHtml(allOrders));
    return;
  }

  allOrders.filter(o => !o.cerrada).forEach(o => checkComandaCierre(o));

  // Un ticket por VALE (cada vez que la mesa pide, entra un vale nuevo), no por pedido entero.
  const tickets = [];
  allOrders.filter(o => !o.cerrada).forEach(order => {
    const todas = (order.items||[]).map((line, idx) => ({line, idx})).filter(({line}) => !esLineaDeBebida(line));
    const porVale = new Map();
    todas.forEach(x => { const v = x.line.vale || 1; if(!porVale.has(v)) porVale.set(v, []); porVale.get(v).push(x); });
    const vales = [...porVale.keys()].sort((a, b) => a - b);
    vales.forEach(v => {
      const allLines = porVale.get(v);
      if(allLines.some(({line}) => line.estado)) tickets.push({order, allLines, vale: v, totalVales: vales.length});
    });
  });

  tickets.sort((a,b) => {
    const envA = a.allLines.filter(({line}) => line.enviadoAt).map(({line}) => new Date(line.enviadoAt).getTime());
    const envB = b.allLines.filter(({line}) => line.enviadoAt).map(({line}) => new Date(line.enviadoAt).getTime());
    const ta = envA.length ? Math.min(...envA) : Date.now();
    const tb = envB.length ? Math.min(...envB) : Date.now();
    return ta - tb;
  });

  if(!tickets.length){
    pintar(tabsHtml + `<div class="empty"><i class="ti ti-bell-ringing"></i>${t('empty.noPendingOrders')}</div>`);
    return;
  }

  // 19/11 (dueño): cuántas comandas hay y cuánto lleva la más antigua, a la vista aunque haya que desplazarse.
  const primeraEnv = a => { const e = a.allLines.filter(({line}) => line.enviadoAt).map(({line}) => new Date(line.enviadoAt).getTime()); return e.length ? Math.min(...e) : null; };
  const masAntigua = primeraEnv(tickets[0]);
  const resumenKds = `<div class="kds-resumen" role="status"><b>${tickets.length}</b> ${tickets.length === 1 ? gl({es:'comanda', ca:'comanda', en:'order'}) : gl({es:'comandas', ca:'comandes', en:'orders'})}${masAntigua ? ` · ${gl({es:'la más antigua lleva', ca:'la més antiga porta', en:'oldest waiting'})} <b>${fmtDurCorta((Date.now() - masAntigua) / 60000)}</b>` : ''}</div>`;
  pintar(tabsHtml + resumenKds + `<div class="grid grid-kds">${tickets.map(({order, allLines, vale, totalVales}) => ticketCocinaHtml(order, allLines, vale, totalVales)).join('')}</div>`);
}

/* ═══════════════ COMANDAS COCINA: TICKETS NUEVOS (29/10) ═══════════════
   Pensados como los pensaría quien cocina: lo primero es qué mesa es y cuánto lleva esperando (barra de
   color), después si hay alergia, y luego, separado en CARTA y MENÚ, cada CURSO con su estado (esperando
   marchar → en cocina → listo en el pase) y la familia de cada plato. Abajo, UN botón grande que avanza el
   curso en marcha, y la forma de hablar con sala: la incidencia de esa comanda. */
// La familia de un plato de carta es su categoría (la sección donde está en la carta).
function findCartaSeccionNombreForPlatoId(platoId){
  if(platoId == null) return '';
  for(const c of (DB.cartas||[])){
    for(const s of (c.secciones||[])){
      if((s.platos||[]).some(p => p.id === platoId)) return s.nombre || '';
    }
  }
  return '';
}
function familiaDeLinea(line, tandaNombre){
  if(line.menuId){
    const m = (DB.menus||[]).find(x => x.id === line.menuId);
    const g = m && (m.grupos||[]).find(x => x.id === line.grupoId);
    const n = g ? (g.nombre || '') : '';
    // en un menú el grupo suele llamarse igual que el curso: repetirlo sobra
    return n && n.trim().toLowerCase() !== String(tandaNombre||'').trim().toLowerCase() ? n : '';
  }
  // En la carta pasa lo mismo que en el menú: si la sección se llama igual que el bloque («Entrantes» dentro de
  // «Entrantes»), repetirla en cada plato solo mete ruido (7/11).
  const sec = findCartaSeccionNombreForPlatoId(line.platoId);
  return sec && sec.trim().toLowerCase() !== String(tandaNombre||'').trim().toLowerCase() ? sec : '';
}
function estadoCursoCocina(lines){
  const fired = lines.filter(l => l.estado);
  const activas = fired.filter(l => l.estado === 'cocina' || l.estado === 'preparando');
  if(activas.length){
    return activas.some(l => l.estado === 'preparando')
      ? {k:'prep', dot:'p', texto: gl({es:'En preparación', ca:'En preparació', en:'Preparing'}), activo:true}
      : {k:'nuevo', dot:'p', texto: gl({es:'Nuevo', ca:'Nou', en:'New'}), activo:true};
  }
  if(!fired.length) return {k:'held', dot:'', texto: gl({es:'Esperando marchar', ca:'Esperant marxar', en:'Waiting to fire'}), activo:false};
  const recogido = fired.every(l => l.recogidoAt);
  return recogido
    ? {k:'rec', dot:'l', texto: gl({es:'Recogido', ca:'Recollit', en:'Picked up'}), activo:false}
    : {k:'listo', dot:'l', texto: gl({es:'Listo en el pase', ca:'Llest al pas', en:'Ready at the pass'}), activo:false};
}
function ticketAlergiaTextos(order){
  const texts = [];
  if(order.clientId){
    const c = (DB.clients||[]).find(x => x.id === order.clientId);
    if(c && c.allergies) texts.push(c.allergies);
  }
  if(tableAllergensTexto(order)) texts.push(tableAllergensTexto(order));
  /* ⚠️ Solo los alérgenos de las PERSONAS (ficha del cliente y los de la mesa), nunca los de los platos (decisión del dueño, 16/11:
     «solo quiero ver los alérgenos de los comensales»). Los de los platos salían en cada ticket y, al estar siempre, no avisaban de nada:
     cocina conoce sus platos; lo que NO sabe es quién de la mesa tiene una alergia. El detalle de los platos sigue en su ficha técnica. */
  return texts;
}
// Título grande y línea pequeña de un pedido, igual en todas las pantallas de cocina.
function ticketTituloMeta(order){
  const table = order.tableId ? (DB.tables||[]).find(x => x.id === order.tableId) : null;
  const titulo = table ? orderTableDisplayName(order, table) : togoOrderLabel(order);
  const meta = [];
  if(table){
    meta.push(gl({es:'Sala', ca:'Sala', en:'Dining room'}));
    if(order.pax) meta.push(`${order.pax} ${t('common.persAbbr')}`);
    const emp = order.camareroId ? (DB.employees||[]).find(e => e.id === order.camareroId) : null;
    if(emp) meta.push((emp.name||'').trim().split(/\s+/)[0]);
    else if(order.openedByOwner) meta.push(t('label.owner'));
  }else{
    if(order.origenOnline) meta.push('Online');
    if(order.clienteNombre) meta.push(order.clienteNombre);
    if(order.time) meta.push(gl({es:'a las ', ca:'a les ', en:'at '}) + order.time);
  }
  return {titulo, meta};
}
function ticketCocinaHtml(order, allLines, vale, totalVales){
  const envTimes = allLines.filter(({line}) => line.enviadoAt).map(({line}) => new Date(line.enviadoAt).getTime());
  const minMs = envTimes.length ? Math.min(...envTimes) : Date.now();
  const mins = minutesSince(new Date(minMs).toISOString());
  const nivel = mins >= 15 ? 'r' : mins >= 5 ? 'a' : '';
  const table = order.tableId ? (DB.tables||[]).find(x => x.id === order.tableId) : null;
  const titulo = table ? orderTableDisplayName(order, table) : togoOrderLabel(order);
  const meta = [];
  if(table){
    meta.push(gl({es:'Sala', ca:'Sala', en:'Dining room'}));
    if(order.pax) meta.push(`${order.pax} ${t('common.persAbbr')}`);
    const emp = order.camareroId ? (DB.employees||[]).find(e => e.id === order.camareroId) : null;
    if(emp) meta.push((emp.name||'').trim().split(/\s+/)[0]);
    else if(order.openedByOwner) meta.push(t('label.owner'));
  }else{
    if(order.origenOnline) meta.push('Online');
    if(order.clienteNombre) meta.push(order.clienteNombre);
    if(order.time) meta.push(gl({es:'a las ', ca:'a les ', en:'at '}) + order.time);
  }
  // «Antes: Mesa 4»: si la mesa se cambió hace menos de 45 min, cocina lo ve en el propio ticket (7/11).
  if(order.mesaAnterior && order.mesaCambiadaAt && (Date.now() - new Date(order.mesaCambiadaAt).getTime()) < 45*60000){
    meta.unshift(gl({es:'antes: ', ca:'abans: ', en:'was: '}) + order.mesaAnterior);
  }
  const alergias = ticketAlergiaTextos(order);
  const alergiaHtml = alergias.length ? `
    <div class="kt-alergia"><i class="ti ti-alert-triangle"></i><div><small>${gl({es:'Alergias', ca:'Al·lèrgies', en:'Allergies'})}</small>${escapeHtml(alergias.join(' · '))}</div></div>` : '';

  // Bloques: primero la carta, después cada menú (misma norma que antes: cada cosa junta y bien separada).
  const bloques = [];
  allLines.forEach(item => {
    const { line } = item;
    let key, tipo, nombre;
    if(line.menuId){
      tipo = 'menu';
      const m = (DB.menus||[]).find(x => x.id === line.menuId);
      nombre = m ? m.nombre : null;
      key = 'menu:' + line.menuId;
    }else{
      tipo = 'carta';
      nombre = findCartaNombreForPlatoId(line.platoId);
      key = 'carta:' + (nombre || '');
    }
    let bloque = bloques.find(b => b.key === key);
    if(!bloque){ bloque = {key, tipo, nombre, lineas: []}; bloques.push(bloque); }
    bloque.lineas.push(item);
  });
  bloques.sort((a, b) => (a.tipo==='carta'?0:1) - (b.tipo==='carta'?0:1));

  // Cursos del pedido entero (una misma tanda puede estar en la carta y en el menú a la vez).
  const tandas = [...new Set(allLines.map(({line}) => line.tanda || ''))];
  const nombreCurso = tt => tt || gl({es:'Todo junto', ca:'Tot junt', en:'All together'});
  const cursoActivo = tandas.find(tt => estadoCursoCocina(allLines.filter(({line}) => (line.tanda||'') === tt).map(x => x.line)).activo);

  const bloqueHtml = bloque => {
    const tt = [...new Set(bloque.lineas.map(({line}) => line.tanda || ''))];
    const instancias = bloque.tipo === 'menu' ? new Set(bloque.lineas.map(({line}) => line.menuInstanceId).filter(Boolean)).size : 0;
    const cursos = tt.map((tanda, i) => {
      const lineas = bloque.lineas.filter(({line}) => (line.tanda||'') === tanda);
      const est = estadoCursoCocina(lineas.map(x => x.line));
      const filas = lineas.map(({line, idx}) => {
        const fam = familiaDeLinea(line, tanda);
        const avanza = line.estado === 'cocina' || line.estado === 'preparando';
        const hecho = line.estado === 'entregado';
        const porRecoger = hecho && !line.recogidoAt;
        return `
          <div class="kt-pl${!line.estado ? ' held' : ''}${hecho ? ' hecho' : ''}${avanza ? ' avanza' : ''}${porRecoger ? ' por-recoger' : ''}"${avanza ? ` onclick="cycleLineEstado(${order.id}, ${idx})" title="${escapeHtml(gl({es:'Tocar para avanzar solo este plato', ca:'Toca per avançar només aquest plat', en:'Tap to advance just this dish'}))}"` : porRecoger ? ` onclick="markLineRecogida(${order.id}, ${idx})" title="${escapeHtml(gl({es:'Tocar cuando sala haya recogido este plato', ca:'Toca quan la sala hagi recollit aquest plat', en:'Tap once the floor has picked up this dish'}))}"` : ''}>
            <span class="q">${fmtNum(line.qty)}×</span><span class="n">${escapeHtml(line.name)}${line.estado === 'preparando' ? ' <i class="ti ti-flame kt-fuego"></i>' : ''}</span>${fam ? `<span class="fam">${escapeHtml(fam)}</span>` : ''}
          </div>
          ${line.notas && !(bloque.tipo === 'menu' && bloque.nombre && line.notas === `Menú: ${bloque.nombre}`) ? `<div class="kt-nt">${escapeHtml(line.notas)}</div>` : ''}`;
      }).join('');
      return `
        <div class="kt-cu ${est.k}">
          <div class="kt-rail"><span class="kt-dot ${est.dot}${est.k==='rec' ? ' rec' : ''}"></span>${i < tt.length - 1 ? '<span class="kt-line"></span>' : ''}</div>
          <div>
            ${est.k === 'listo'
              ? `<button type="button" class="kt-cn avanza recoge" onclick="marcarTandaRecogida(${order.id}, '${escapeJsAttr(tanda)}', ${vale||1})" title="${escapeHtml(gl({es:'Tocar cuando sala lo haya recogido', ca:'Toca quan la sala ho hagi recollit', en:'Tap once the floor has picked it up'}))}"><b>${escapeHtml(nombreCurso(tanda))}</b><i class="ti ti-check kt-go" aria-hidden="true"></i><span class="kt-st l">${gl({es:'Listo en el pase', ca:'Llest al pas', en:'Ready at the pass'})}</span></button>`
              : est.activo
              ? `<button type="button" class="kt-cn avanza" onclick="cycleGroupEstado(${order.id}, '${escapeJsAttr(tanda)}', ${vale||1})" title="${escapeHtml(gl({es:'Tocar para avanzar todo el bloque', ca:'Toca per avançar tot el bloc', en:'Tap to advance the whole block'}))}"><b>${escapeHtml(nombreCurso(tanda))}</b><i class="ti ti-chevrons-right kt-go" aria-hidden="true"></i><span class="kt-st ${est.dot}">${est.texto}</span></button>`
              : `<div class="kt-cn"><b>${escapeHtml(nombreCurso(tanda))}</b><span class="kt-st ${est.dot}">${est.texto}</span></div>`}
            ${filas}
          </div>
        </div>`;
    }).join('');
    const etiqueta = bloque.tipo === 'menu' ? gl({es:'Menú', ca:'Menú', en:'Set menu'}) : gl({es:'Carta', ca:'Carta', en:'À la carte'});
    return `
      <div class="kt-bl${bloques.length === 1 && bloque.tipo === 'carta' ? ' kt-bl-solo' : ''}">
        <div class="kt-bh ${bloque.tipo === 'menu' ? 'm' : 'c'}"><span><i class="ti ${bloque.tipo === 'menu' ? 'ti-list-details' : 'ti-book-2'}"></i> ${etiqueta}${bloque.nombre ? ' · ' + escapeHtml(bloque.nombre) : ''}</span>${instancias > 1 ? `<i>${instancias} ${gl({es:'menús', ca:'menús', en:'menus'})}</i>` : ''}</div>
        ${cursos}
      </div>`;
  };

  // Ya NO hay botón grande de pase (7/11, pedido del dueño): para avanzar se toca el nombre del bloque
  // (todo el bloque a la vez) o cada plato (solo ese). Aquí solo queda el estado cuando nada está en marcha.
  let accion = '';
  if(cursoActivo === undefined){
    const pendiente = tandas.find(tt => estadoCursoCocina(allLines.filter(({line}) => (line.tanda||'') === tt).map(x => x.line)).k === 'held');
    accion = pendiente !== undefined
      ? `<div class="kt-wait"><i class="ti ti-clock-pause"></i> ${gl({es:'Esperando que sala marche', ca:'Esperant que la sala marxi', en:'Waiting for the floor to fire'})} ${escapeHtml(nombreCurso(pendiente).toLowerCase())}</div>`
      : `<div class="kt-ok"><i class="ti ti-circle-check"></i> ${gl({es:'Todo listo en el pase', ca:'Tot llest al pas', en:'Everything ready at the pass'})}</div>`;
  }
  const inc = incidenciaAbierta(order);

  return `
    <div class="kt" data-orden="${order.id}" data-vale="${vale||1}">
      <div class="kt-bar ${nivel}"></div>
      <div class="kt-h">
        <div><div class="kt-mesa">${escapeHtml(titulo)}${totalVales > 1 ? ` <span class="kt-vale">${gl({es:'Vale', ca:'Val', en:'Slip'})} ${vale||1}</span>` : ''}</div><div class="kt-meta">${meta.map(escapeHtml).join(' · ')}</div></div>
        <div class="kt-tm ${nivel}">${fmtDurCorta(mins)}<small>${gl({es:'esperando', ca:'esperant', en:'waiting'})}</small></div>
      </div>
      ${alergiaHtml}
      ${incidenciaFranjaHtml(order, 'cocina')}
      ${bloques.map(bloqueHtml).join('')}
      ${accion ? `<div class="kt-act">${accion}</div>` : ''}
      <div class="kt-ev"><button type="button" class="btn btn-sm btn-fino${inc ? ' is-off' : ''}" onclick="openIncidenciaModal(${order.id}, 'cocina')"><i class="ti ti-alert-triangle"></i> ${inc ? gl({es:'Ver incidencia', ca:'Veure incidència', en:'View incident'}) : gl({es:'Incidencia', ca:'Incidència', en:'Incident'})}</button><button type="button" class="btn btn-sm btn-fino kt-undo" onclick="undoLastKitchenAction()" title="${escapeHtml(t('kitchen.undo'))}" aria-label="${escapeHtml(t('kitchen.undo'))}"><i class="ti ti-arrow-back-up"></i> ${escapeHtml(t('kitchen.undo'))}</button></div>
    </div>`;
}

/* ═══════════════ INCIDENCIAS: cocina y sala hablan de UNA comanda ═══════════════
   Vive dentro del propio pedido (order.incidencias), así viaja con él por la nube y la ven los dos
   lados sin ningún canal nuevo. Una incidencia abierta tiene un hilo de mensajes; cualquiera de los dos
   lados responde y cualquiera la da por resuelta. `sinLeer` dice a quién le falta verla. */
const INCIDENCIA_TIPOS = [
  {k:'falta',   es:'Falta un producto',  ca:'Falta un producte',   en:'Missing product'},
  {k:'retraso', es:'Retraso',            ca:'Retard',              en:'Delay'},
  {k:'duda',    es:'Duda sobre el plato',ca:'Dubte sobre el plat', en:'Question about a dish'},
  {k:'error',   es:'Error en la comanda',ca:'Error a la comanda',  en:'Order mistake'},
  {k:'otro',    es:'Otra cosa',          ca:'Una altra cosa',      en:'Something else'}
];
let incidenciaTipoSel = 'falta';
function incidenciaTipoLabel(k){ const x = INCIDENCIA_TIPOS.find(i => i.k === k) || INCIDENCIA_TIPOS[4]; return gl(x); }
function incidenciaAbierta(order){ return ((order && order.incidencias) || []).find(i => i.estado === 'abierta') || null; }
function incidenciaSinLeer(order, lado){ const i = incidenciaAbierta(order); return !!(i && i.sinLeer && i.sinLeer[lado]); }
function incidenciaFranjaHtml(order, lado){
  const i = incidenciaAbierta(order);
  if(!i) return '';
  const ult = (i.mensajes||[])[(i.mensajes||[]).length - 1];
  const nuevo = !!(i.sinLeer && i.sinLeer[lado]);
  return `
    <button type="button" class="kt-inc${nuevo ? ' nuevo' : ''}" onclick="openIncidenciaModal(${order.id}, '${lado}')">
      <i class="ti ti-alert-triangle"></i>
      <span><small>${gl({es:'Incidencia', ca:'Incidència', en:'Incident'})} · ${escapeHtml(incidenciaTipoLabel(i.tipo))}</small>${ult ? escapeHtml(ult.texto) : ''}</span>
      <em>${nuevo ? gl({es:'Nuevo', ca:'Nou', en:'New'}) : gl({es:'Abrir', ca:'Obrir', en:'Open'})}</em>
    </button>`;
}
function incidenciaRefrescar(orderId){
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  const active = document.querySelector('.view.active');
  if(active && active.id === 'view-comandascocina') renderComandasCocina();
  else if(active && active.id === 'view-tpv') renderTPV();
}
function incidenciaAutor(lado){
  let n = '';
  try{ n = getChatAuthorName(getChatAuthor()) || ''; }catch(e){}
  return n || (lado === 'cocina' ? gl({es:'Cocina', ca:'Cuina', en:'Kitchen'}) : gl({es:'Sala', ca:'Sala', en:'Dining room'}));
}
function openIncidenciaModal(orderId, lado){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order){ closeModal(); return; }
  lado = lado === 'sala' ? 'sala' : 'cocina';
  const otro = lado === 'cocina' ? gl({es:'sala', ca:'sala', en:'the floor'}) : gl({es:'cocina', ca:'cuina', en:'the kitchen'});
  const table = order.tableId ? DB.tables.find(x => x.id === order.tableId) : null;
  const titulo = table ? orderTableDisplayName(order, table) : togoOrderLabel(order);
  const inc = incidenciaAbierta(order);
  if(inc && inc.sinLeer && inc.sinLeer[lado]){ inc.sinLeer[lado] = false; incidenciaRefrescar(orderId); }
  let cuerpo;
  if(!inc){
    cuerpo = `
      <p class="inc-ayuda">${gl({es:'Cuéntaselo a', ca:'Explica-ho a', en:'Let'})} ${otro}${gl({es:': aparecerá marcado en esta comanda y podrán contestarte.', ca:': apareixerà marcat en aquesta comanda i et podran respondre.', en:' know: it will be flagged on this order and they can reply.'})}</p>
      <div class="inc-tipos">${INCIDENCIA_TIPOS.map(x => `<button type="button" class="btn btn-sm btn-fino${incidenciaTipoSel === x.k ? ' is-on' : ''}" onclick="incidenciaTipoSel='${x.k}';openIncidenciaModal(${orderId}, '${lado}')">${escapeHtml(gl(x))}</button>`).join('')}</div>
      <textarea id="inc-texto" class="inc-texto" rows="3" placeholder="${escapeHtml(gl({es:'Qué pasa (opcional)', ca:'Què passa (opcional)', en:"What's happening (optional)"}))}"></textarea>
      <div class="modal-footer">
        <button class="btn btn-fino" onclick="cerrarIncidencia(${orderId}, '${lado}')">${t('common.close')}</button>
        <button class="btn btn-fino is-on" onclick="crearIncidencia(${orderId}, '${lado}')"><i class="ti ti-send"></i> ${gl({es:'Enviar a', ca:'Enviar a', en:'Send to'})} ${otro}</button>
      </div>`;
  }else{
    const burbujas = (inc.mensajes||[]).map(m => `
      <div class="inc-msg ${m.de === lado ? 'mio' : 'suyo'}"><small>${escapeHtml(m.autor || '')} · ${m.de === 'cocina' ? gl({es:'Cocina', ca:'Cuina', en:'Kitchen'}) : gl({es:'Sala', ca:'Sala', en:'Dining room'})} · ${escapeHtml(timeAgo(m.ts))}</small>${escapeHtml(m.texto)}</div>`).join('');
    cuerpo = `
      <div class="inc-tipo"><i class="ti ti-alert-triangle"></i> ${escapeHtml(incidenciaTipoLabel(inc.tipo))}</div>
      <div class="inc-hilo">${burbujas}</div>
      <textarea id="inc-texto" class="inc-texto" rows="2" placeholder="${escapeHtml(gl({es:'Escribe una respuesta…', ca:'Escriu una resposta…', en:'Write a reply…'}))}"></textarea>
      <div class="modal-footer">
        <button class="btn btn-fino" onclick="cerrarIncidencia(${orderId}, '${lado}')">${t('common.close')}</button>
        <button class="btn btn-fino" onclick="resolverIncidencia(${orderId}, '${lado}')"><i class="ti ti-circle-check"></i> ${gl({es:'Marcar resuelta', ca:'Marcar resolta', en:'Mark resolved'})}</button>
        <button class="btn btn-fino is-on" onclick="responderIncidencia(${orderId}, '${lado}')"><i class="ti ti-send"></i> ${gl({es:'Responder', ca:'Respondre', en:'Reply'})}</button>
      </div>`;
  }
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-alert-triangle"></i> ${gl({es:'Incidencia', ca:'Incidència', en:'Incident'})} · ${escapeHtml(titulo)}</h3>
      <button class="modal-close" onclick="cerrarIncidencia(${orderId}, '${lado}')">&times;</button>
    </div>
    ${cuerpo}`);
}
// Sala abre la incidencia desde el modal de la mesa: al cerrarla vuelve a esa mesa, no a la nada.
function cerrarIncidencia(orderId, lado){
  if(lado === 'sala' && DB.tpvOrders.some(o => o.id === orderId)) renderTableOrderModal(orderId);
  else closeModal();
}
function crearIncidencia(orderId, lado){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const texto = (document.getElementById('inc-texto')?.value || '').trim();
  const otro = lado === 'cocina' ? 'sala' : 'cocina';
  const tipoTxt = incidenciaTipoLabel(incidenciaTipoSel);
  if(!order.incidencias) order.incidencias = [];
  order.incidencias.push({
    id: genId(), tipo: incidenciaTipoSel, estado: 'abierta', creadaAt: new Date().toISOString(),
    mensajes: [{de: lado, autor: incidenciaAutor(lado), texto: texto || tipoTxt, ts: new Date().toISOString()}],
    sinLeer: {cocina: lado !== 'cocina', sala: lado !== 'sala'}
  });
  // Además del aviso en la comanda, un mensaje urgente al canal del otro lado: así suena y llega el aviso
  // del navegador igual que cualquier urgencia del chat, sin construir un canal nuevo.
  try{
    const table = order.tableId ? DB.tables.find(x => x.id === order.tableId) : null;
    const titulo = table ? orderTableDisplayName(order, table) : togoOrderLabel(order);
    const authorId = getChatAuthor();
    const autor = getChatAuthorName(authorId);
    const texto2 = `⚠ ${titulo}: ${tipoTxt}${texto ? ' — ' + texto : ''}`;
    DB.chatMessages.push({id: genId(), channel: otro, authorId, authorName: autor, text: texto2, sys: {k: 'incidencia', titulo, tipo: incidenciaTipoSel, texto}, ts: new Date().toISOString(), urgent: true});
    if(typeof sendPushToAll === 'function') sendPushToAll('⚠ ' + autor, texto2);
  }catch(e){}
  incidenciaRefrescar(orderId);
  showToast(gl({es:'Incidencia enviada', ca:'Incidència enviada', en:'Incident sent'}));
  openIncidenciaModal(orderId, lado);
}
function responderIncidencia(orderId, lado){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const inc = order && incidenciaAbierta(order);
  const texto = (document.getElementById('inc-texto')?.value || '').trim();
  if(!inc || !texto) return;
  inc.mensajes.push({de: lado, autor: incidenciaAutor(lado), texto, ts: new Date().toISOString()});
  inc.sinLeer = inc.sinLeer || {};
  inc.sinLeer[lado === 'cocina' ? 'sala' : 'cocina'] = true;
  inc.sinLeer[lado] = false;
  incidenciaRefrescar(orderId);
  openIncidenciaModal(orderId, lado);
}
function resolverIncidencia(orderId, lado){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const inc = order && incidenciaAbierta(order);
  if(!inc) return;
  inc.estado = 'resuelta'; inc.resueltaAt = new Date().toISOString(); inc.resueltaPor = lado;
  incidenciaRefrescar(orderId);
  cerrarIncidencia(orderId, lado);
  showToast(gl({es:'Incidencia resuelta', ca:'Incidència resolta', en:'Incident resolved'}));
}

/* «Avisar a sala» (desde cocina) y «Avisar a cocina» (desde sala, 17/12): un mensaje rápido a TODO el otro equipo, no a una comanda. Va al chat del otro
   canal como urgente y, en el aparato que lo recibe, sale una franja que se queda hasta «Entendido» (avisoUrgenteEnPantalla, js/core.js). Frases hechas para no
   escribir en pleno servicio. NORMA PANTALLA = TICKET: con la impresión activada, el aviso sale también por la impresora del equipo al que va. */
const AVISOS_SALA = [
  {es:'Pase lleno: venid a recoger ya', ca:'Pas ple: veniu a recollir ja', en:'Pass is full: come and collect now'},
  {es:'Cocina saturada: id más despacio con las comandas', ca:'Cuina saturada: aneu més a poc a poc amb les comandes', en:'Kitchen is slammed: slow down the orders'},
  {es:'Se está acabando un producto: mirad Marcar agotado', ca:'S\'està acabant un producte: mireu Marcar esgotat', en:'Running out of something: check Mark as out'},
  {es:'Necesito ayuda en el pase', ca:'Necessito ajuda al pas', en:'I need help at the pass'}
];
const AVISOS_COCINA = [
  {es:'Mesa con prisa: sacad su comanda ya', ca:'Taula amb pressa: serviu la seva comanda ja', en:'Table in a hurry: send their order out now'},
  {es:'Hay una alergia en una mesa: revisad la comanda', ca:'Hi ha una al·lèrgia en una taula: reviseu la comanda', en:'There is an allergy at a table: check the order'},
  {es:'Hay que repetir un plato', ca:'Cal repetir un plat', en:'A dish has to be remade'},
  {es:'Necesito ayuda en cocina con una mesa', ca:'Necessito ajuda a cuina amb una taula', en:'I need help from the kitchen with a table'}
];
const AVISO_A = {
  sala:   {canal: 'sala',   emoji: '🍳', lista: () => AVISOS_SALA,   titulo: {es:'Avisar a sala', ca:'Avisar la sala', en:'Alert the dining room'},
           ayuda: {es:'Llega a todo el equipo de sala como aviso urgente. Para hablar de una mesa concreta usa «Incidencia» en su comanda.', ca:'Arriba a tot l\'equip de sala com a avís urgent. Per parlar d\'una taula concreta fes servir «Incidència» a la seva comanda.', en:'It reaches the whole floor team as an urgent alert. For a specific table use «Incident» on its order.'},
           enviado: {es:'Aviso enviado a sala', ca:'Avís enviat a la sala', en:'Alert sent to the dining room'}, vale: {es:'AVISO A SALA', ca:'AVÍS A SALA', en:'ALERT TO FLOOR'}, impresoras: ['bebida', 'todo']},
  cocina: {canal: 'cocina', emoji: '🔔', lista: () => AVISOS_COCINA, titulo: {es:'Avisar a cocina', ca:'Avisar la cuina', en:'Alert the kitchen'},
           ayuda: {es:'Llega a todo el equipo de cocina como aviso urgente. Para hablar de una mesa concreta usa «Incidencia» en su comanda.', ca:'Arriba a tot l\'equip de cuina com a avís urgent. Per parlar d\'una taula concreta fes servir «Incidència» a la seva comanda.', en:'It reaches the whole kitchen team as an urgent alert. For a specific table use «Incident» on its order.'},
           enviado: {es:'Aviso enviado a cocina', ca:'Avís enviat a la cuina', en:'Alert sent to the kitchen'}, vale: {es:'AVISO A COCINA', ca:'AVÍS A CUINA', en:'ALERT TO KITCHEN'}, impresoras: ['comida', 'todo']}
};
function openAvisoModal(hacia){
  const d = AVISO_A[hacia]; if(!d) return;
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-bell-ringing"></i> ${gl(d.titulo)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <p class="inc-ayuda">${gl(d.ayuda)}</p>
    <div class="dishout-lista">${d.lista().map((x, i) => `<button type="button" class="dishout-fila" onclick="enviarAviso('${hacia}',${i})"><span class="dishout-ico"><i class="ti ti-send"></i></span><span class="dishout-txt"><strong>${escapeHtml(gl(x))}</strong></span></button>`).join('')}</div>
    <textarea id="aviso-texto" class="inc-texto" rows="2" placeholder="${escapeHtml(gl({es:'O escribe otro aviso…', ca:'O escriu un altre avís…', en:'Or write another alert…'}))}"></textarea>
    <div class="modal-footer">
      <button class="btn btn-fino" onclick="closeModal()">${t('common.close')}</button>
      <button class="btn btn-fino is-on" onclick="enviarAviso('${hacia}',-1)"><i class="ti ti-send"></i> ${gl({es:'Enviar', ca:'Enviar', en:'Send'})}</button>
    </div>`);
}
function openAvisoSalaModal(){ openAvisoModal('sala'); }
function openAvisoCocinaModal(){ openAvisoModal('cocina'); }
/* Con «Imprimir» activado en Mi Negocio, el aviso sale por la(s) impresora(s) del equipo al que va (cocina: comida/todo; sala o barra: bebida/todo). */
function printAvisoIfEnabled(hacia, texto, autor){
  const d = AVISO_A[hacia];
  const modo = (DB.business && DB.business.comandas && DB.business.comandas.modo) || 'pantalla';
  if(!d || modo !== 'impresion') return 0;
  const printers = (typeof ensureComandaPrinters === 'function' ? ensureComandaPrinters() : []).filter(p => p.activo && d.impresoras.includes(p.contenido));
  printers.forEach(p => printComandaTicket(p.nombre, '🔔 ' + gl(d.vale) + ' · ' + autor, [{qty: '', name: texto, notas: ''}], p.anchoTicket, null, p.id));
  return printers.length;
}
function enviarAviso(hacia, i){
  const d = AVISO_A[hacia]; if(!d) return;
  const texto = i >= 0 ? gl(d.lista()[i]) : (document.getElementById('aviso-texto')?.value || '').trim();
  if(!texto) return;
  const authorId = getChatAuthor();
  const autor = getChatAuthorName(authorId);
  const msg = d.emoji + ' ' + texto;
  DB.chatMessages.push({id: genId(), channel: d.canal, authorId, authorName: autor, text: msg, ...(i >= 0 ? {sys: {k: hacia === 'sala' ? 'avisoSala' : 'avisoCocina', i}} : {}), ts: new Date().toISOString(), urgent: true});
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  if(typeof sendPushToAll === 'function') sendPushToAll(d.emoji + ' ' + autor, texto);
  try{ printAvisoIfEnabled(hacia, texto, autor); }catch(e){ console.error(e); }
  closeModal();
  showToast(gl(d.enviado));
}
function enviarAvisoSala(i){ enviarAviso('sala', i); }

function findCartaPlato(secId, platoId){
  for(const c of getActiveCartas()){
    const sec = (c.secciones||[]).find(s=>s.id===secId);
    if(sec){ const p = (sec.platos||[]).find(x=>x.id===platoId); if(p) return p; }
  }
  return null;
}
// Busca un plato por su id en TODAS las cartas (no solo las activas), para
// poder descontar sus raciones aunque la carta se haya desactivado entre
// medias con un pedido todavía abierto.
function findCartaPlatoById(platoId){
  if(platoId == null) return null;
  for(const c of DB.cartas){
    for(const sec of (c.secciones||[])){
      const p = (sec.platos||[]).find(x=>x.id===platoId);
      if(p) return p;
    }
  }
  return null;
}
// Descuenta "qty" raciones del plato al marcharlo a cocina, si tiene un
// límite de raciones configurado (p.stock != null). Al llegar a 0 se marca
// "No disponible" sola, sin que nadie tenga que estar pendiente durante el
// servicio. Los platos sin límite (p.stock == null, el caso normal) no se
// tocan aquí.
function decrementDishStock(platoId, qty){
  if(!qty || qty <= 0) return;
  const p = findCartaPlatoById(platoId);
  if(!p || p.stock == null) return;
  p.stock = Math.max(0, p.stock - qty);
  if(p.stock === 0) p.disponible = false;
}
/* Lo mismo para un MENÚ entero ("hoy solo hay 20 menús del día"), que es
   justo donde más falta hace: el menú se agota antes que ningún plato
   suelto. Antes solo se podían limitar raciones de un plato de la Carta, así
   que quien vendía menús no tenía forma de decir cuántos le quedaban y se
   enteraba cuando ya los había vendido de más. */
/* ⚠️ UN MENÚ DESCUENTA UNA RACIÓN, no una por plato.

   Un menú se añade a la comanda como UNA LÍNEA POR GRUPO (entrante, segundo,
   postre) y todas llevan el mismo `menuId`. Como se descontaba línea a línea,
   un menú de tres platos gastaba TRES raciones: con 20 puestas, el menú se
   marcaba agotado a los 7 vendidos, en pleno mediodía y con 13 por vender.

   Se agrupa por `menuInstanceId` —el identificador de ESA ración concreta del
   menú— y solo descuenta la primera línea de cada instancia. Se usa ese campo
   y no el precio base porque `reassignMenuBasePrice` lo mueve de línea al
   borrar, y un menú a precio 0 tampoco tendría portadora. */
/* Las raciones de UNA OPCIÓN del menú ("quedan 8 merluzas"). Es donde está el
   límite real de una cocina: se compran 8 merluzas, no 20 menús. Al llegar a 0
   la opción se marca no disponible y el TPV y la web pública dejan de
   ofrecerla, pero el menú se sigue vendiendo con las demás opciones. */
function opcionDeMenuDeLinea(linea){
  if(!linea || linea.menuId == null || linea.opcionId == null) return null;
  const m = (DB.menus||[]).find(x => x.id === linea.menuId);
  const g = m && (m.grupos||[]).find(x => x.id === linea.grupoId);
  return (g && (g.opciones||[]).find(x => x.id === linea.opcionId)) || null;
}
function decrementMenuOptionStock(linea, qty){
  if(!qty || qty <= 0) return;
  const o = opcionDeMenuDeLinea(linea);
  if(!o || o.stock == null) return;
  o.stock = Math.max(0, o.stock - qty);
  if(o.stock === 0) o.disponible = false;
}
function restockMenuOptionStock(linea, qty){
  if(!qty || qty <= 0) return;
  const o = opcionDeMenuDeLinea(linea);
  if(!o || o.stock == null) return;
  const seHabiaAgotado = o.stock === 0;
  o.stock = o.stock + qty;
  if(seHabiaAgotado) o.disponible = true;
}

function decrementMenuStock(order, linea, qty){
  if(!linea || linea.menuId == null || !qty || qty <= 0) return;
  if(linea.menuInstanceId){
    /* La ración la gasta la PRIMERA línea que se marcha, y se queda apuntada en ella (`menuRacion`). Antes solo descontaba «la primera línea del menú»: con la
       bebida como primer apartado, que no pasa por aquí, un «hoy solo 20 menús» no bajaba nunca de 20 (25/12). */
    const hermanas = ((order && order.items) || []).filter(l => l !== linea && l.menuInstanceId === linea.menuInstanceId);
    if(hermanas.some(l => l.menuRacion)) return;
    if(hermanas.some(l => !l.bebida && (l.marchada || 0) > 0)) return;   // comanda abierta con la versión anterior: ya la descontó su primera línea
    linea.menuRacion = true;
  }
  const m = (DB.menus||[]).find(x => x.id === linea.menuId);
  if(!m || m.stock == null) return;
  m.stock = Math.max(0, m.stock - qty);
  if(m.stock === 0) m.disponible = false;
}
/* Marcha a cocina los pedidos programados que ya han llegado a su hora, y
   asigna reparto a los que le toca. Se llama desde un ciclo de fondo
   (js/app.js) — sin esto, un pedido aceptado para "dentro de dos semanas"
   se quedaría pendiente para siempre, porque acceptOnlineOrder solo lo dejó
   marcado como aceptado, sin marchar, a propósito. */
function marcharPedidosProgramadosQueYaTocan(){
  const ahora = new Date().toISOString();
  let huboAlguno = false;
  DB.tpvOrders.forEach(order => {
    if(order.status !== 'abierta') return;
    if(!order.date || !order.time) return;
    const horaPedida = new Date(order.date + 'T' + order.time);
    if(isNaN(horaPedida) || (horaPedida.getTime() - Date.now()) > margenDeMarchaMs(order)) return;
    let algunaLinea = false;
    (order.items||[]).forEach(l => {
      if(l.estado) return;   // ya marchada, o no es un plato (bebida sin cocina)
      const dish = platoActivoDeLinea(l);
      l.estado = 'cocina';
      delete l.recogidoAt;
      l.enviadoAt = ahora;
      l.marchada = l.qty;
      if(dish) decrementDishStock(dish.id, l.qty);
      decrementMenuStock(order, l, l.qty); decrementMenuOptionStock(l, l.qty);
      algunaLinea = true;
    });
    if(algunaLinea){
      huboAlguno = true;
      if(esRepartoPropio(order)) autoAssignRepartidor(order);
    }
  });
  if(huboAlguno) saveDB();
}

// Tipo de IVA repercutido real de una línea de comanda, buscando en el
// menú/plato/receta que la originó — se guarda (se "estampa") en cada línea
// de la venta en el momento de cobrar, para que quede fijo en el histórico
// tal como era entonces aunque luego cambie el IVA del plato en Carta.
function resolveLineIvaPct(line){
  if(!line) return null;
  if(line.menuId != null){
    const m = DB.menus.find(x=>x.id===line.menuId);
    if(m && m.ivaPct != null) return m.ivaPct;
  }
  if(line.platoId != null){
    const p = findCartaPlatoById(line.platoId);
    if(p && p.ivaPct != null) return p.ivaPct;
  }
  if(line.recipeId != null){
    const r = DB.recipes.find(x=>x.id===line.recipeId);
    if(r && r.ivaPct != null) return r.ivaPct;
  }
  return null;
}

// Líneas de la venta a partir del pedido, con el IVA de cada plato/bebida
// resuelto Y una línea aparte para el coste de envío si lo hay. Antes el
// envío solo vivía dentro de order.costeEnvio, sumado al total del pedido
// pero SIN representación en sale.items — como toda la facturación neta y
// el IVA repercutido del mes (Gestión Económica) se calculan iterando
// sale.items, ese dinero cobrado por envío desaparecía de esos cálculos
// (aunque sí contaba en el bruto del ticket), y su IVA nunca se declaraba
// en la liquidación. El envío lleva el tipo general (21%), no el reducido
// de la comida, por eso se le asigna su propio ivaPct explícito en vez de
// dejar que resolveLineIvaPct lo intente resolver (fallaría, al no tener
// platoId/recipeId, y caería en el tipo por defecto de las ventas).
// El coste de un plato (recipeCost) se recalcula siempre con los precios
// ACTUALES de ingredientes — necesario en Escandallo/Stock para saber cuánto
// cuesta hoy. Pero si un informe de márgenes de hace 3 meses usa esa misma
// función, el coste (y por tanto el margen) de esa venta pasada cambia solo
// cada vez que sube el precio de un ingrediente, aunque el ingreso (line.price)
// ya esté fijo desde el momento de la venta. Se "estampa" aquí el coste
// unitario vigente en ese instante, igual que ya se hace con el IVA
// (resolveLineIvaPct) — los informes históricos (ver costoUnitarioDeLinea en
// hr.js/finance.js) usan este valor cuando existe y solo recalculan en vivo
// para ventas antiguas guardadas antes de este cambio.
function buildSaleItemsForOrder(order){
  const items = order.items.map(l => {
    const r = l.recipeId ? getRecipe(l.recipeId) : null;
    const menuSelections = Array.isArray(l.menuSelections)
      ? l.menuSelections.map(sel => {
          const selRecipe = sel.recipeId ? getRecipe(sel.recipeId) : null;
          return {...sel, costeUnitario: selRecipe ? recipeCost(selRecipe) : null};
        })
      : l.menuSelections;
    return {...l, ivaPct: resolveLineIvaPct(l), costeUnitario: r ? recipeCost(r) : null, ...(menuSelections ? {menuSelections} : {})};
  });
  if(order.costeEnvio > 0){
    // El envío es una prestación ACCESORIA a la comida (art. 79.Dos LIVA): sigue
    // el tipo de lo principal, el 10% de la hostelería — no el 21% general.
    items.push({name: t('label.shippingLineItem'), price: order.costeEnvio, qty: 1, ivaPct: 10, bebida: false, isShipping: true});
  }
  return items;
}
// Coste unitario de una línea de venta ya cobrada: el estampado en su
// momento si existe (ventas nuevas), o si no (ventas antiguas, previas a
// este cambio) recalculado en vivo como se hacía siempre — para no dejar
// sin coste ni romper los informes con el histórico ya guardado.
function costoUnitarioDeLinea(line){
  if(line.costeUnitario != null) return line.costeUnitario;
  const r = line.recipeId ? getRecipe(line.recipeId) : null;
  return r ? recipeCost(r) : 0;
}
// Para los pedidos "para llevar" (tickets rápidos), los platos pasan a cocina automáticamente
// al añadirlos o aumentar su cantidad, sin necesidad de pulsar "Marchar".
function autoSendTakeawayLine(order, line){
  if(order.tipo !== 'takeaway' || !line) return;
  const qtyFired = line.qty - (line.marchada||0);
  line.estado = 'cocina';
  delete line.recogidoAt;
  line.enviadoAt = line.enviadoAt || new Date().toISOString();
  line.marchada = line.qty;
  decrementDishStock(line.platoId, qtyFired);
  decrementMenuStock(order, line, qtyFired); decrementMenuOptionStock(line, qtyFired);
  order.cerrada = false;
  encolarImpresionMarchada(order, {qty: qtyFired, name: line.name, notas: line.notas, bebida: line.bebida, platoId: line.platoId, recipeId: line.recipeId});
}

// Las bebidas nunca pasan por Cocina (no hay nada que cocinar) ni por el
// paso de "Marchar" — se sirven directamente desde Sala, así que en cuanto
// se añaden (o sube su cantidad) ya tienen que estar listas para su propio
// ciclo de estado (pedida → preparando → servida) sin ningún clic previo.
// marchada siempre igual a qty para que nunca cuenten como "pendiente de
// marchar" en ningún sitio (contador de la tanda, botón de "Marchar vale"...).
function syncBebidaLineEstado(line, order){
  if(!line || !line.bebida) return;
  const nuevas = line.qty - (line.marchada || 0);
  line.marchada = line.qty;
  // Una botella con «quedan 6» también se acaba: como las bebidas no pasan por «Marchar», su contador no bajaba nunca (y al anular sí subía).
  if(nuevas > 0){ decrementDishStock(line.platoId, nuevas); decrementMenuOptionStock(line, nuevas); }
  if(order && nuevas > 0) encolarImpresionMarchada(order, {qty: nuevas, name: line.name, notas: line.notas, bebida: true, platoId: line.platoId, recipeId: line.recipeId});
  if(!line.estado){
    line.estado = 'cocina';
    delete line.recogidoAt;
    line.enviadoAt = line.enviadoAt || new Date().toISOString();
  }
}

// El primer grupo de platos (primer tanda añadida a la comanda) se marcha a
// cocina automáticamente. Los siguientes grupos se marchan manualmente.
function autoSendFirstCourse(order, line, tanda){
  if(!line || order.tipo === 'takeaway') return;
  const firstTanda = (order.tandas||[])[0];
  if(firstTanda === undefined || (tanda||'') !== (firstTanda||'')) return;
  const qtyFired = line.qty - (line.marchada||0);
  line.estado = 'cocina';
  delete line.recogidoAt;
  line.enviadoAt = line.enviadoAt || new Date().toISOString();
  line.marchada = line.qty;
  decrementDishStock(line.platoId, qtyFired);
  decrementMenuStock(order, line, qtyFired); decrementMenuOptionStock(line, qtyFired);
  order.cerrada = false;
  encolarImpresionMarchada(order, {qty: qtyFired, name: line.name, notas: line.notas, bebida: line.bebida, platoId: line.platoId, recipeId: line.recipeId});
}

// Suplemento delivery (js/recipes.js, ficha del plato): importe fijo que se
// SUMA al precio de sala en pedidos a domicilio hechos con el reparto del
// propio negocio (order.tipo==='delivery'), para compensar que no se cobra
// el servicio de mesa — decisión del negocio, no automática. Sin suplemento
// configurado se cobra igual que en sala. No aplica a "para llevar" (recoger
// en el local): ese sigue siendo el precio de sala sin más.
function platoPriceForOrder(p, order){
  if(order && order.tipo === 'delivery' && p.deliverySupplement) return roundMoney(p.precio + p.deliverySupplement);
  return p.precio;
}
// P1 (tanda 2, dinero): con una parte de la cuenta ya cobrada NO se tocan las líneas. Las partes se fijan al generarse y `finalizeSplitOrder`
// cierra con el total de lo que haya en la comanda: añadir un plato dejaba una venta de 80 € con 60 € cobrados (y quitar uno cobraba de más)
// sin ningún aviso. Devuelve true (y avisa) si la edición está bloqueada. Sin ninguna parte cobrada, el reparto generado queda obsoleto
// con el cambio y se descarta (se vuelve a generar al dividir otra vez), como hace `cancelSplit`.
function cuentaDivididaConPartesCobradas(order){
  return !!(order && Array.isArray(order.splitPayments) && order.splitPayments.some(p => p && p.paid));
}
function edicionBloqueadaPorCuentaDividida(order){
  if(!order) return false;
  if(cuentaDivididaConPartesCobradas(order)){
    try{ showToast(t('msg.splitPaidLocked')); }catch(e){}
    return true;
  }
  if(order.splitPayments || order.splitMode){
    delete order.splitMode; delete order.splitPayments; delete order.itemAssignments; delete order.splitItemsN;
  }
  return false;
}
/* AÑADIR OTRA UNIDAD (25/12). Una unidad nueva solo se suma a una línea que ya existe si las dos son EXACTAMENTE lo mismo AHORA. Va en línea aparte cuando:
   - la línea ya la pagó el cliente desde el móvil (sumada ahí salía gratis);
   - ya se está preparando o se ha servido (cocina veía «2×» y hacía uno de más);
   - es de un comensal concreto (pedido en grupo) y la añade el camarero desde la carta: se le cargaba a ese comensal un plato que no pidió;
   - no cuesta lo mismo: la hora feliz ha empezado o acabado, la promo ha agotado su cupo del día o el precio ha cambiado en la carta. */
function lineaAdmiteOtra(l, p, order, autoSend){
  if(!l || l.menuId != null || l.pagadoOnline || l.pagoOnlinePendiente || l.nxmGratis || l.comboId) return false;
  if(l.estado === 'entregado' || l.estado === 'preparando') return false;
  if((l.marchada || 0) > 0 && !autoSend && !l.bebida) return false;
  if(!p) return true;
  const extras = (l.modificadores || []).reduce((s, m) => s + (Number(m && m.precio) || 0), 0);
  const base = l.originalPrice != null ? l.originalPrice : l.price;
  if(Math.abs(base - (platoPriceForOrder(p, order) + extras)) > 0.004) return false;
  const promo = getActivePromoForDish(p.nombre, p.id);
  return (promo ? promo.id : null) === (l.promoId ?? null);
}
// Lo que hay que hacer con cualquier unidad recién añadida, venga de la carta o del «+»: marcharla si le toca y avisar si falta género.
function trasAnadirUnidad(order, line){
  autoSendTakeawayLine(order, line);
  autoSendFirstCourse(order, line, line.tanda || '');
  syncBebidaLineEstado(line, order);
  warnIfRecipeStockShort(line.recipeId);
}
// El «+» de una línea de la comanda.
function sumarUnidadALinea(order, line){
  const p = line.platoId != null ? findCartaPlatoById(line.platoId) : null;
  const autoSend = order.tipo === 'takeaway' || (line.tanda || '') === ((order.tandas || [])[0] || '');
  let destino = null;
  if(!(line.marchada > 0) && lineaAdmiteOtra(line, p, order, autoSend)) destino = line;   // aún sin marchar: es corregir la cantidad, no pedir otra vez
  else {
    const vale = valeParaNuevaLinea(order);
    const comparable = l => Object.assign({}, l, {vale: 1, pagadoOnline: false});
    destino = [line, ...order.items].find(l => (l.vale || 1) === vale && l.platoId === line.platoId && l.name === line.name && tpvLineaIgual(comparable(l), comparable(line)) && lineaAdmiteOtra(l, p, order, autoSend)) || null;
    if(!destino){
      const extras = (line.modificadores || []).reduce((s, m) => s + (Number(m && m.precio) || 0), 0);
      const nueva = {lineId: genId(), platoId: line.platoId ?? null, recipeId: line.recipeId ?? null, name: line.name, price: p ? roundMoney(platoPriceForOrder(p, order) + extras) : (line.originalPrice != null ? line.originalPrice : line.price),
        qty: 1, tanda: line.tanda || '', notas: line.notas || '', vale};
      if(line.modificadores) nueva.modificadores = line.modificadores.map(m => Object.assign({}, m));
      if(line.menuSelections) nueva.menuSelections = JSON.parse(JSON.stringify(line.menuSelections));
      if(line.menuId != null) nueva.menuId = line.menuId;
      if(line.bebida) nueva.bebida = true;
      if(p) applyActivePromoToLine(nueva, p.nombre);
      order.items.splice(order.items.indexOf(line) + 1, 0, nueva);
      trasAnadirUnidad(order, nueva);
      return;
    }
  }
  destino.qty += 1;
  if(destino.promoId != null) registerPromoUse(destino.promoId);
  trasAnadirUnidad(order, destino);
}
function addOrderItem(orderId, secId, platoId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const p = findCartaPlato(secId, platoId);
  if(!order || !p) return;
  if(edicionBloqueadaPorCuentaDividida(order)) return;
  if((p.modificadores||[]).length){
    openAddItemModal(orderId, secId, platoId);
    return;
  }
  const sec = findCartaSeccion(secId);
  const tanda = sec ? sec.nombre : '';
  order.tandas = order.tandas || [];
  if(tanda && !order.tandas.includes(tanda)) order.tandas.push(tanda);
  // ¿Esta unidad se marchará automáticamente? (takeaway o primera tanda)
  const autoSend = order.tipo === 'takeaway' || (tanda||'') === ((order.tandas||[])[0]||'');
  // Agrupar en una línea existente del mismo plato (x2, x3...). Si la línea ya
  // está marchada, solo agrupamos cuando esta adición también se marcha sola,
  // para no fusionarla con platos que aún están pendientes de marchar a mano.
  const vale = valeParaNuevaLinea(order);
  const existing = order.items.find(l => !l.comensal && (l.vale||1) === vale && l.platoId === platoId && (l.recipeId ?? null) === (p.recipeId ?? null) && !(l.notas) && (l.tanda||'') === tanda && lineaAdmiteOtra(l, p, order, autoSend));
  let line;
  if(existing){ existing.qty += 1; if(existing.promoId != null) registerPromoUse(existing.promoId); line = existing; }
  else{
    /* `?? null` y no `p.recipeId` a secas: un plato de la carta creado a mano
       (o de datos antiguos) no tiene siquiera la clave, y la comanda se
       quedaba con recipeId undefined. Firebase rechaza la subida ENTERA por
       un solo undefined, así que una comanda así dejaba al negocio sin
       sincronizar. El saneado de core.js ya lo cubre; esto lo arregla también
       en el origen, para que el dato local sea correcto. */
    line = {lineId: genId(), platoId: p.id, recipeId: p.recipeId ?? null, name: tItem(p), price: platoPriceForOrder(p, order), qty:1, tanda, notas:'', vale};
    if(isSeccionBebida(secId)) line.bebida = true;
    applyActivePromoToLine(line, p.nombre);
    order.items.push(line);
  }
  trasAnadirUnidad(order, line);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  renderTableOrderModal(orderId);
}

/* ============== Extras y notas al añadir un plato a la comanda ============== */
function openAddItemModal(orderId, secId, platoId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const p = findCartaPlato(secId, platoId);
  if(!p) return;
  const mods = p.modificadores || [];
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-tools-kitchen-2"></i> ${escapeHtml(tItem(p))} · ${fmtMoney(platoPriceForOrder(p, order))}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    ${mods.length ? `
      <div class="field">
        <label>${t('title.extras')}</label>
        <div style="display:flex;flex-direction:column;gap:6px">
          ${mods.map(m => `
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer">
              <input type="checkbox" class="add-item-mod" value="${m.id}" style="width:auto">
              ${escapeHtml(tItem(m))}${m.precio ? ` <span style="color:var(--ink);font-weight:600">+${fmtMoney(m.precio)}</span>` : ''}${(m.allergens || []).length ? modAlergResumen(m) : ''}
            </label>
          `).join('')}
        </div>
      </div>
    ` : ''}
    <div class="field">
      <label>${t('label.notesOptional')}</label>
      <textarea id="add-item-notas" rows="2" placeholder="${t('ph.egOrderNote')}"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderTableOrderModal(${orderId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="confirmAddOrderItem(${orderId}, ${secId}, ${platoId})"><i class="ti ti-plus"></i> ${t("btn.addToOrder")}</button>
    </div>
  `);
  setTimeout(()=>document.getElementById('add-item-notas')?.focus(), 50);
}
function confirmAddOrderItem(orderId, secId, platoId){
  {
    const order0 = DB.tpvOrders.find(o => o.id === orderId);
    if(esPedidoSoloLectura(order0)) return;   // aunque se llame a mano/consola
  }
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const p = findCartaPlato(secId, platoId);
  if(!order || !p) return;
  if(edicionBloqueadaPorCuentaDividida(order)) return;
  const mods = p.modificadores || [];
  const selectedMods = [...document.querySelectorAll('.add-item-mod:checked')]
    .map(el => mods.find(m => m.id === parseInt(el.value)))
    .filter(Boolean);
  const notas = (document.getElementById('add-item-notas')?.value || '').trim();
  const extra = selectedMods.reduce((s,m)=>s+(m.precio||0), 0);
  const name = selectedMods.length ? `${p.nombre} (${selectedMods.map(m=>m.nombre).join(', ')})` : p.nombre;
  const sec = findCartaSeccion(secId);
  const tanda = sec ? sec.nombre : '';
  order.tandas = order.tandas || [];
  if(tanda && !order.tandas.includes(tanda)) order.tandas.push(tanda);
  const modKey = selectedMods.map(m=>m.id).sort().join(',');
  const normMods = (m) => JSON.stringify(m && m.length ? m.map(x=>x.nombre).sort() : []);
  const autoSend = order.tipo === 'takeaway' || (tanda||'') === ((order.tandas||[])[0]||'');
  const vale = valeParaNuevaLinea(order);
  const existing = order.items.find(l => !l.comensal && (l.vale||1) === vale && l.platoId === platoId && (l.tanda||'') === tanda && (l.notas||'') === notas && normMods(l.modificadores) === normMods(selectedMods) && lineaAdmiteOtra(l, p, order, autoSend));
  let line;
  // Cupo diario de la promo (maxUses): cada unidad que se suma a una línea CON promo gasta cupo; con el cupo agotado, `lineaAdmiteOtra` la manda a línea aparte.
  if(existing){
    existing.qty += 1;
    if(existing.promoId != null) registerPromoUse(existing.promoId);
    line = existing;
  } else {
    line = {
      lineId: genId(),
      platoId: p.id, recipeId: p.recipeId ?? null, name, price: platoPriceForOrder(p, order) + extra, qty:1, tanda, vale,
      notas, modificadores: selectedMods.map(modCopia)
    };
    if(isSeccionBebida(secId)) line.bebida = true;
    applyActivePromoToLine(line, p.nombre);
    order.items.push(line);
  }
  trasAnadirUnidad(order, line);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  renderTableOrderModal(orderId);
}
function changeOrderItemQty(orderId, idx, delta){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.items[idx]) return;
  if(esPedidoSoloLectura(order)) return;   // defensa real: no solo el botón escondido
  if(edicionBloqueadaPorCuentaDividida(order)) return;
  const line = order.items[idx];
  // Bajar la cantidad de un plato que ya se ha marchado a cocina (o servido)
  // exige PIN y motivo: si no, se podría reducir en silencio la venta de
  // comida que el cliente ya se ha comido.
  if(delta < 0 && ((line.marchada||0) > 0 || line.pagadoOnline || line.pagoOnlinePendiente)){
    requestVoidLine(orderId, idx, 'qty', delta);
    return;
  }
  if(delta > 0 && line.menuInstanceId){
    // Un plato de un menú no se suma suelto: el segundo de un menú lleva precio 0 (salía gratis) y el primero lleva el precio del menú ENTERO. «Uno más» es otro menú.
    const m = (DB.menus||[]).find(x => x.id === line.menuId);
    if(!m || m.disponible === false){ showToast(t('common.unavailable')); return; }
    openMenuConfigModal(orderId, line.menuId);
    showToast(gl({es:'Es un plato de un menú: elige el menú entero que quieres añadir', ca:'És un plat d\'un menú: tria el menú sencer que vols afegir', en:'This dish belongs to a set menu: choose the full menu you want to add'}));
    return;
  }
  if(delta > 0){ for(let i = 0; i < delta; i++) sumarUnidadALinea(order, line); }
  else {
    devolverUsoPromo(line, Math.min(-delta, line.qty));
    line.qty += delta;
    if(line.qty <= 0){
      order.items.splice(idx,1);
      reassignMenuBasePrice(order, line);
    } else { autoSendTakeawayLine(order, line); syncBebidaLineEstado(line, order); }
  }
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  renderTableOrderModal(orderId);
}
function removeOrderItem(orderId, idx){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.items[idx]) return;
  if(esPedidoSoloLectura(order)) return;
  if(edicionBloqueadaPorCuentaDividida(order)) return;
  const line = order.items[idx];
  // Si el plato ya se ha marchado a cocina (incluido si ya se ha entregado),
  // o si ya lo pagó el cliente por su cuenta desde el móvil (confirmado o
  // aún pendiente de confirmar), anularlo exige PIN y motivo — en el caso
  // del pago, para no borrar en silencio algo que ya se ha cobrado de
  // verdad, quede o no constancia en cocina.
  if((line.marchada||0) > 0 || line.pagadoOnline || line.pagoOnlinePendiente){
    requestVoidLine(orderId, idx, 'remove', null);
    return;
  }
  devolverUsoPromo(line, line.qty);
  order.items.splice(idx,1);
  reassignMenuBasePrice(order, line);
  saveDB();
  renderTableOrderModal(orderId);
}

// Motivos estándar de anulación de un plato, para el registro de auditoría.
const VOID_REASON_KEYS = {
  error_comanda: 'void.reason.orderError', cliente_cambio: 'void.reason.clientChanged',
  cocina_error: 'void.reason.kitchenError', producto_agotado: 'void.reason.outOfStock', otro: 'void.reason.other'
};
let voidPending = null; // {orderId, idx, type:'remove'|'qty', delta}
function requestVoidLine(orderId, idx, type, delta){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const line = order && order.items[idx];
  if(!line) return;
  voidPending = {orderId, idx, type, delta};
  // Si quien está fichado ahora mismo entró con su propio PIN de empleado,
  // la app ya sabe quién es y no hace falta preguntarlo — solo si entra
  // como propietario (sin identidad de empleado concreta) se deja elegir a
  // mano, igual que ya se hace con los descuentos.
  const loggedEmployeeId = loggedInEmployeeId();
  const camareros = DB.employees.filter(e => (e.area||'cocina') === 'sala');
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-alert-triangle"></i> ${t('title.voidDish')}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">"${escapeHtml(line.name)}" ${t('msg.voidDishDesc')}</p>
    ${loggedEmployeeId === null && camareros.length ? `<div class="field">
      <label>${t('label.responsible')}</label>
      <select id="void-responsable-sel">
        <option value="">—</option>
        ${camareros.map(e => `<option value="${e.id}" ${order.camareroId===e.id?'selected':''}>${escapeHtml(e.name)}</option>`).join('')}
      </select>
    </div>` : ''}
    <div class="field">
      <label>${t('label.voidReason')}</label>
      <select id="void-reason-select" onchange="document.getElementById('void-reason-other').style.display=this.value==='otro'?'block':'none'">
        ${Object.entries(VOID_REASON_KEYS).map(([k,labelKey])=>`<option value="${k}">${t(labelKey)}</option>`).join('')}
      </select>
      <textarea id="void-reason-other" rows="2" placeholder="${t('ph.describeReason')}" style="display:none;margin-top:6px"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderTableOrderModal(${orderId})">${t('common.cancel')}</button>
      <button class="btn btn-danger" onclick="confirmVoidLine()"><i class="ti ti-trash"></i> ${t('btn.voidDish')}</button>
    </div>
  `);
}
// Ya no pide el PIN de negocio (igual que los descuentos): quien anula queda
// igualmente identificado por su sesión (o elegido a mano solo si nadie
// está fichado individualmente), y la anulación se ve en el Historial de
// Anulaciones para que el responsable pueda revisar quién ha hecho qué y
// actuar si algo no cuadra — el control pasa a ser "queda constancia", no
// "hace falta un PIN para poder hacerlo".
function confirmVoidLine(){
  if(!voidPending) return;
  const {orderId, idx, type, delta} = voidPending;
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const line = order && order.items[idx];
  if(!order || !line) return;
  if(edicionBloqueadaPorCuentaDividida(order)){ voidPending = null; return; }
  const reasonSel = document.getElementById('void-reason-select').value;
  const reasonOther = document.getElementById('void-reason-other').value.trim();
  const motivo = reasonSel === 'otro' ? (reasonOther || t(VOID_REASON_KEYS.otro)) : t(VOID_REASON_KEYS[reasonSel]);
  const mesa = order.tableId ? mesaNombreClaro(DB.tables.find(t=>t.id===order.tableId)) : togoOrderLabel(order);
  const respSel = document.getElementById('void-responsable-sel');
  const loggedEmployeeId = loggedInEmployeeId();
  const responsableId = loggedEmployeeId !== null ? loggedEmployeeId : (respSel && respSel.value ? parseInt(respSel.value) : null);
  const responsable = responsableId ? DB.employees.find(e => e.id === responsableId) : null;
  // Si nadie fichado como empleado ni elegido a mano, es el propio dueño
  // quien lo ha hecho — antes se quedaba en blanco, dando a entender que no
  // había quedado registrado nadie.
  const responsableNombre = responsable ? responsable.name : (loggedEmployeeId === null ? t('label.owner') : '');

  if(!DB.voidLog) DB.voidLog = [];
  DB.voidLog.push({
    id: genId(), fecha: todayStr(), hora: new Date().toTimeString().slice(0,5), createdAt: new Date().toISOString(),
    plato: line.name, cantidad: type==='remove' ? line.qty : Math.abs(delta),
    estado: line.estado||'', motivo, mesa: mesa||'',
    responsableId, responsableNombre
  });
  // Sigue viviendo en su propio Historial de Anulaciones (con más detalle:
  // motivo, mesa...) — esto es solo para que también salga en el registro
  // general, sin duplicar cuál es la fuente de verdad de ese historial.
  logAudit('void', t('audit.voidedDish').replace('${dish}', line.name).replace('${table}', mesa||'?'), 'critical');

  // GG-033: una línea YA PAGADA por el cliente desde el móvil que se anula dejaba desaparecer ese dinero de la cuenta sin ningún rastro: nadie sabía que
  // había que devolverlo. Se anota en «Pagos sin pedido» (la misma lista de dinero cobrado a gestionar a mano) con el plato, la mesa y el motivo.
  if(line.pagadoOnline){
    const unidades = type === 'remove' ? (line.qty || 1) : Math.min(Math.abs(delta), line.qty || 1);
    const importe = roundMoney((Number(line.price) || 0) * unidades);
    if(importe > 0){
      if(!DB.unmatchedOnlinePayments) DB.unmatchedOnlinePayments = [];
      DB.unmatchedOnlinePayments.push({id: genId(), orderRef: line.pagoRef || '', amount: importe, createdAt: new Date().toISOString(), detectedAt: new Date().toISOString(),
        motivo: 'linea-anulada', plato: line.name, mesa: mesa || '', motivoAnulacion: motivo});
      DB.voidLog[DB.voidLog.length - 1].pagadoOnline = true; DB.voidLog[DB.voidLog.length - 1].importePagado = importe;
      try{ showToast(gl({es:`Esa línea ya estaba pagada por el cliente: ${fmtMoney(importe)} quedan en «Pagos sin pedido» para devolver`, ca:`Aquesta línia ja estava pagada pel client: ${fmtMoney(importe)} queden a «Pagaments sense comanda» per tornar`, en:`That line was already paid by the customer: ${fmtMoney(importe)} is now in “Payments without an order” to refund`})); }catch(e){}
    }
  }
  // Solo se descontó stock por las raciones que de verdad se "marcharon"
  // a cocina (line.marchada) — si la línea nunca llegó a marchar, no hay
  // nada que devolver. Restaura justo esa parte, no toda la línea, para no
  // sobre-restituir si solo se había marchado una parte de la cantidad.
  const firedQty = line.marchada || 0;
  // Los ingredientes de la receta (Mega Lista) NUNCA se descuentan al marchar
  // a cocina — eso solo pasa al cobrar (discountStockForOrder, en
  // finalizeCharge/finalizeSplitOrder). Devolverlos aquí (como se hacía
  // antes) sumaba stock de ingredientes que nunca se había restado, inflando
  // el inventario en cada anulación previa al cobro. Solo se restituyen las
  // raciones directas del plato (p.stock), que sí se descontaron al marchar
  // (decrementDishStock).
  if(firedQty > 0) printAnulacionIfEnabled(order, line, type === 'remove' ? line.qty : Math.min(Math.abs(delta), firedQty));
  if(type === 'remove'){
    const sinRacionDeMenu = menuRacionSigueViva(order, line);
    if(firedQty > 0) restockForVoidedItems([{...line, qty: firedQty}], {includeIngredients: false, sinRacionDeMenu});
    devolverUsoPromo(line, line.qty);
    order.items.splice(idx,1);
    reassignMenuBasePrice(order, line);
  } else {
    const removedQty = Math.abs(delta);
    const restockQty = Math.min(removedQty, firedQty);
    if(restockQty > 0) restockForVoidedItems([{...line, qty: restockQty}], {includeIngredients: false, sinRacionDeMenu: line.qty + delta > 0 ? false : menuRacionSigueViva(order, line)});
    devolverUsoPromo(line, removedQty);
    line.qty += delta;
    if(line.qty <= 0){
      order.items.splice(idx,1);
      reassignMenuBasePrice(order, line);
    } else if(line.marchada > line.qty) line.marchada = line.qty;
  }
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  voidPending = null;
  renderTableOrderModal(orderId);
  showToast(t('msg.voidRegistered'));
}
// Anula una venta YA COBRADA (mesa equivocada, cobro duplicado, disputa de
// tarjeta...). Antes no existía ningún camino para esto — una vez pagada,
// la venta era permanente y había que retocar los datos a mano. Revierte
// el stock que se descontó al marchar cada línea (raciones limitadas del
// plato + ingredientes/elaboraciones de su receta) y deja constancia en
// DB.voidLog en vez de borrar el ticket, para no perder el rastro contable.
// Pide siempre el PIN del negocio: es la acción más delicada de TPV.
function requestCancelSale(saleId){
  if(!puedeCancelar()) return;
  const sale = (DB.sales||[]).find(s => s.id === saleId);
  if(!sale || sale.status === 'anulada') return;
  // La anulación ya no toca el mes de la venta: emite una rectificativa con
  // fecha de HOY. Lo que no se puede es emitirla en un mes ya cerrado.
  if(typeof geIsDateClosed === 'function' && geIsDateClosed(todayStr())){
    showToast(t('msg.cannotCancelClosedMonth'));
    return;
  }
  requestBusinessPinAction(t('title.cancelSale'), t('msg.confirmCancelSale'), (pin) => reallyCancelSale(saleId, pin));
}
// Unidades de una línea que de verdad pasaron a cocina (y por tanto gastaron ración).
function racionesMarchadas(line){
  if(!line) return 0;
  const qty = Number(line.qty) || 0;
  if(line.marchada != null) return Math.max(0, Math.min(qty, Number(line.marchada) || 0));
  return line.estado ? qty : 0;
}
/* Al quitar UN plato de un menú, su ración de menú solo vuelve si era el último que quedaba: si quedan más, la marca pasa a otro plato del mismo menú.
   Antes, anular un menú de tres platos plato a plato devolvía tres raciones. Devuelve true si no hay que devolver ración de menú. */
function menuRacionSigueViva(order, line){
  if(!line || !line.menuInstanceId) return false;
  const hermana = ((order && order.items) || []).find(l => l !== line && l.menuInstanceId === line.menuInstanceId);
  if(!hermana) return !line.menuRacion && !!line.bebida;   // una bebida sin marca nunca gastó la ración
  if(line.menuRacion){ hermana.menuRacion = true; delete line.menuRacion; }
  return true;
}
/* La marca `menuStockYaDevuelto` es de USAR Y TIRAR dentro de este recorrido:
   sirve para no devolver la misma ración de menú una vez por cada plato. Se
   limpia al salir para que una anulación posterior de las mismas líneas no se
   la encuentre puesta. */
function restockForVoidedItems(items, opts){
  // includeIngredients=false: solo se restituyen las raciones directas del
  // plato (p.stock), no los ingredientes de su escandallo — para el caso de
  // anular ANTES de cobrar, donde discountStockForOrder todavía no se ha
  // ejecutado y no hay nada que devolver a Mega Lista (ver confirmVoidLine).
  const includeIngredients = !opts || opts.includeIngredients !== false;
  (items||[]).forEach(l => { delete l.menuStockYaDevuelto; });   // por si quedó de una vuelta anterior
  (items||[]).forEach(line => {
    // Las raciones se gastan al MARCHAR, así que solo se devuelven las que se marcharon. Cancelar un encargo para mañana, o que el cliente anulara un pedido
    // aún sin aceptar, devolvía raciones que nadie había gastado: 8 merluzas pasaban a ser 12 (25/12).
    const marchadas = racionesMarchadas(line);
    if(!line.isShipping && line.platoId != null && marchadas > 0){
      const p = findCartaPlatoById(line.platoId);
      if(p && p.stock != null){
        const wasOut = p.stock === 0;
        p.stock = p.stock + marchadas;
        if(wasOut) p.disponible = true;
      }
    }
    /* Y la ración del MENÚ entero. Sin esto, anular una comanda con menús
       dejaba su contador por debajo de lo real: el restaurante se quedaba
       creyendo que había servido menús que nunca salieron, y a media noche
       el menú se marcaba agotado con raciones todavía por vender. */
    /* ⚠️ Una ración por MENÚ, no una por plato — el espejo exacto del
       descuento. Un menú son varias líneas (entrante, segundo, postre) con el
       mismo `menuId`, así que devolver línea a línea inflaba el contador:
       anular un menú de tres platos devolvía tres raciones. Se agrupa por
       `menuInstanceId`, igual que al descontar. */
    // Y las raciones de la OPCIÓN concreta que se eligió (la merluza), que sí
    // van una por línea: cada línea es un plato del menú.
    if(!line.isShipping) restockMenuOptionStock(line, marchadas);
    if(!line.isShipping && line.menuId != null && !line.menuStockYaDevuelto && marchadas > 0 && !(opts && opts.sinRacionDeMenu)){
      if(line.menuInstanceId){
        (items||[]).forEach(l => { if(l.menuInstanceId === line.menuInstanceId) l.menuStockYaDevuelto = true; });
      }
      const m = (DB.menus||[]).find(x => x.id === line.menuId);
      if(m && m.stock != null){
        const wasOut = m.stock === 0;
        m.stock = m.stock + marchadas;
        if(wasOut) m.disponible = true;
      }
    }
    // Una opción de menú elegida por stock directo (bebida de Carta con
    // raciones limitadas, sel.platoId) se descuenta igual que un plato normal
    // en discountStockForOrder — sin esto, aquí nunca se le devolvía su
    // ración al anular, dejando su contador de raciones por debajo de lo real.
    // (Se descuenta al COBRAR, no al marchar: antes del cobro no hay nada que devolver.)
    if(includeIngredients && Array.isArray(line.menuSelections)){
      line.menuSelections.forEach(sel => {
        if(sel.platoId == null) return;
        const p = findCartaPlatoById(sel.platoId);
        if(p && p.stock != null){
          const wasOut = p.stock === 0;
          p.stock = p.stock + (line.qty||0);
          if(wasOut) p.disponible = true;
        }
      });
    }
    if(!includeIngredients) return;
    const recetas = [];
    if(line.recipeId) recetas.push(line.recipeId);
    else if(Array.isArray(line.menuSelections)) line.menuSelections.forEach(sel => { if(sel.recipeId) recetas.push(sel.recipeId); });
    recetas.forEach(recipeId => {
      const r = getRecipe(recipeId);
      if(!r) return;
      (r.ingredients||[]).forEach(ri => {
        // Misma merma (%) que discountStockForOrder aplica al descontar: sin
        // esto se devolvía menos de lo que de verdad se había restado, y cada
        // anulación de una venta ya cobrada dejaba el stock por debajo del
        // consumo real, tanto más cuanta más merma tuviera la receta.
        // mermaBruto (js/recipes.js): la misma cuenta que el escandallo.
        // Antes aquí se sumaba el % de merma en vez de descontarlo, así que
        // se descontaba MENOS ingrediente del que de verdad se gasta y el
        // inventario se iba quedando optimista servicio tras servicio.
        const bruto = mermaBruto(ri) * (line.qty||0);
        if(ri.type === 'base'){
          const elab = (DB.elaboraciones||[]).find(e => e.recipeId === ri.baseRecipeId);
          if(elab) elab.qty = (elab.qty||0) + bruto;
          return;
        }
        const s = getStockEntry(ri.ingredientId);
        s.qty = (s.qty||0) + bruto;
      });
    });
  });
}
function reallyCancelSale(saleId, pin){
  // El PIN se vuelve a comprobar aquí, no solo en el modal que llama a esta
  // función: sin esto, cualquiera con la consola del navegador podía anular
  // cualquier venta llamando reallyCancelSale(id) directamente, sin conocer
  // el PIN del negocio — el modal era un candado de interfaz, no de datos.
  if(!accionSensibleAutorizada(pin)) return;
  const sale = (DB.sales||[]).find(s => s.id === saleId);
  if(!sale || sale.status === 'anulada') return;
  restockForVoidedItems(sale.items);
  // registerClientVisit sumó 1 punto al cobrar (tope 10): sin esto, anular
  // una venta dejaba al cliente con un punto de fidelidad de una venta que
  // ya no existe, igual de silencioso que el stock sin revertir.
  if(sale.clientId){
    const c = DB.clients.find(x => x.id === sale.clientId);
    if(c) c.points = Math.max(0, (c.points||0) - 1);
  }
  sale.status = 'anulada';
  sale.anuladaAt = new Date().toISOString();
  if(sale.valeId && typeof devolverValeDeVenta === 'function') devolverValeDeVenta(sale);
  emitirRectificativa(sale, t('msg.saleVoidedAfterCharge'));
  const loggedEmployeeId = loggedInEmployeeId();
  const responsable = loggedEmployeeId != null ? DB.employees.find(e => e.id === loggedEmployeeId) : null;
  // Sin empleado fichado, es el propio dueño quien anula — antes se quedaba
  // en blanco, dando a entender que no había quedado registrado nadie.
  sale.anuladaResponsableNombre = responsable ? responsable.name : (loggedEmployeeId === null ? t('label.owner') : '');
  if(!DB.voidLog) DB.voidLog = [];
  DB.voidLog.push({
    id: genId(), fecha: todayStr(), hora: new Date().toTimeString().slice(0,5), createdAt: new Date().toISOString(),
    plato: t('label.wholeSaleVoided').replace('${amount}', fmtMoney(sale.total)),
    cantidad: 1, estado: 'pagada', motivo: t('msg.saleVoidedAfterCharge'), mesa: '',
    responsableId: loggedEmployeeId, responsableNombre: sale.anuladaResponsableNombre
  });
  // Si ya se había enviado a VeriFactu, NO se puede simplemente "deshacer" —
  // hace falta una factura rectificativa. Como ese flujo con Invocash
  // todavía no está probado en vivo (ver docs/VERIFACTU_PENDIENTE.md), se
  // deja marcada para gestionarla a mano en su panel en vez de intentar
  // automatizar algo sin confirmar.
  if(sale.verifactu && sale.verifactu.status === 'sent'){
    sale.verifactu.needsRectification = true;
  }
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  closeModal();
  renderTPV();
  showToast(t('msg.saleVoided'));
}

/* ANULACIONES POR DÍA (17/12): el historial agrupaba todo el mes en una tabla; para revisar la caja de un día había que leer fila a fila.
   Ahora, sobre la tabla, una tira con los DÍAS del mes que tienen anulaciones (y cuántas) y un toque filtra ese día; «Todo el mes»
   vuelve. El día elegido solo vale dentro del mes que se está mirando (al cambiar de mes se limpia). */
let tpvVoidDia = '';
function tpvVoidSetDia(d){ tpvVoidDia = d || ''; openVoidLogModal(true); }
function openVoidLogModal(keep){
  if(keep !== true){ tpvHistReset(); tpvVoidDia = ''; }
  const todas = [...(DB.voidLog||[])].reverse();
  const delMes = tpvHistFiltra(todas, e => e.fecha);
  const dias = {};
  delMes.forEach(e => { const d = dias[e.fecha] = dias[e.fecha] || {n: 0, unid: 0}; d.n++; d.unid += (Number(e.cantidad) || 0); });
  if(tpvVoidDia && !dias[tpvVoidDia]) tpvVoidDia = '';
  const log = tpvVoidDia ? delMes.filter(e => e.fecha === tpvVoidDia) : delMes;
  const diasHtml = Object.keys(dias).length ? `<div class="tp-void-dias" role="group" aria-label="${escapeHtml(gl({es:'Anulaciones por día', ca:'Anul·lacions per dia', en:'Voids by day'}))}">
      <button type="button" class="btn btn-sm btn-fino${tpvVoidDia ? '' : ' is-on'}" aria-pressed="${!tpvVoidDia}" onclick="tpvVoidSetDia('')">${escapeHtml(gl({es:'Todo el mes', ca:'Tot el mes', en:'Whole month'}))} <b>${delMes.length}</b></button>
      ${Object.keys(dias).sort().reverse().map(d => `<button type="button" class="btn btn-sm btn-fino${tpvVoidDia === d ? ' is-on' : ''}" aria-pressed="${tpvVoidDia === d}" data-dia="${d}" onclick="tpvVoidSetDia('${d}')">${escapeHtml(fechaLegibleCorta(d))} <b>${dias[d].n}</b></button>`).join('')}
    </div>` : '';
  const selectorPeriodo = ggPeriodoHtml({anio: tpvHistPeriodo.anio, mes: tpvHistPeriodo.mes, cb: 'tpvHistCbVoids', datos: tpvHistDatos(todas, e => e.fecha), anual: true});
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-alert-triangle"></i> ${t('title.voidLog')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="tp-hist-per">${selectorPeriodo}</div>
    ${diasHtml}
    ${tpvVoidDia ? `<p class="tp-void-res">${escapeHtml(gl({es:`${log.length} ${log.length === 1 ? 'anulación' : 'anulaciones'} el ${fechaLegibleCorta(tpvVoidDia)} · ${dias[tpvVoidDia].unid} ${dias[tpvVoidDia].unid === 1 ? 'unidad' : 'unidades'}`, ca:`${log.length} ${log.length === 1 ? 'anul·lació' : 'anul·lacions'} el ${fechaLegibleCorta(tpvVoidDia)} · ${dias[tpvVoidDia].unid} ${dias[tpvVoidDia].unid === 1 ? 'unitat' : 'unitats'}`, en:`${log.length} ${log.length === 1 ? 'void' : 'voids'} on ${fechaLegibleCorta(tpvVoidDia)} · ${dias[tpvVoidDia].unid} ${dias[tpvVoidDia].unid === 1 ? 'unit' : 'units'}`}))}</p>` : ''}
    <div class="table-wrap">
      <table class="table-cards">
        <thead><tr><th>${t('common.date')}</th><th>${t('th.time')}</th><th>${t('label.tables')}</th><th>${t('label.dishElaboration')}</th><th>${t('label.quantity')}</th><th>${t('label.responsible')}</th><th>${t('label.voidReason')}</th></tr></thead>
        <tbody>${log.length ? log.map(e => `<tr><td data-label="${t('common.date')}">${escapeHtml(fechaLegibleCorta(e.fecha))}</td><td data-label="${t('th.time')}">${escapeHtml(e.hora)}</td><td data-label="${t('label.tables')}">${escapeHtml(e.mesa||'—')}</td><td data-label="${t('label.dishElaboration')}">${escapeHtml(e.plato)}</td><td data-label="${t('label.quantity')}">${e.cantidad}</td><td data-label="${t('label.responsible')}">${escapeHtml(e.responsableNombre||'—')}</td><td data-label="${t('label.voidReason')}">${escapeHtml(e.motivo)}</td></tr>`).join('') : `<tr><td colspan="7"><div class="empty" style="padding:14px">${t('empty.noVoidsRegistered')}</div></td></tr>`}</tbody>
      </table>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.close')}</button>
    </div>
  `);
}

// Momentos de servicio típicos para poder marchar la comanda por tandas
// (primeros, segundos...) independientemente de la sección de la carta.
function getCourseOptions(){ return t('tpv.courseOptions'); }

function openLineNotesModal(orderId, idx){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const line = order && order.items[idx];
  if(!line) return;
  if(esPedidoSoloLectura(order)) return;
  const options = [...new Set([...getCourseOptions(), ...(order.tandas||[]), line.tanda||''])].filter(o=>o!=='');
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-note"></i> ${escapeHtml(line.name)}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    <div class="field">
      <label>${t('label.serviceMoment')}</label>
      <select id="line-tanda-input">
        <option value="">${t('label.noTandaSingleDish')}</option>
        ${options.map(opt => `<option value="${escapeHtml(opt)}" ${line.tanda===opt?'selected':''}>${escapeHtml(opt)}</option>`).join('')}
      </select>
      <small style="color:var(--muted)">${t('label.serviceMomentHint')}</small>
    </div>
    <div class="field">
      <label>${t('label.kitchenNotes')}</label>
      <textarea id="line-notas-input" rows="3" placeholder="${t('ph.egOrderNote')}">${escapeHtml(line.notas||'')}</textarea>
      ${tpvNotasRapidasHtml()}
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderTableOrderModal(${orderId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="confirmLineNotes(${orderId}, ${idx})"><i class="ti ti-check"></i> ${t('common.save')}</button>
    </div>
  `);
  setTimeout(()=>{ tpvNotasRapidasMarcar(); document.getElementById('line-notas-input')?.focus(); }, 50);
}
function confirmLineNotes(orderId, idx){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const line = order && order.items[idx];
  if(!line) return;
  line.notas = (document.getElementById('line-notas-input').value||'').trim();
  const tanda = document.getElementById('line-tanda-input').value;
  line.tanda = tanda;
  order.tandas = order.tandas || [];
  if(tanda && !order.tandas.includes(tanda)) order.tandas.push(tanda);
  saveDB();
  renderTableOrderModal(orderId);
}

function openPaymentModal(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.items.length) return;
  entEnvioTelefono(order);
  tpvNxMMaterializar(order);   // 2×1: las unidades regaladas pasan a su línea de precio 0 antes de cobrar
  paymentTab = order.splitMode || 'full';
  renderPaymentModal(orderId);
}

function setPaymentTab(orderId, tab){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(order && order.splitPayments && order.splitPayments.some(p=>p.paid) && order.splitMode !== tab){
    showToast(t('msg.finishSplitFirst'));
    return;
  }
  paymentTab = tab;
  renderPaymentModal(orderId);
}

function renderPaymentModal(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.items.length) return;
  const total = orderTotal(order);
  const tabs = [
    {id:'full', labelKey:'label.fullBill', icon:'ti-receipt'},
    {id:'equal', labelKey:'label.splitEqually', icon:'ti-users-group'},
    {id:'items', labelKey:'label.splitByDiner', icon:'ti-friends'}
  ];
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-cash"></i> ${t('title.chargeOrder')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="kpi" style="margin-bottom:12px">
      <div class="label">${t('label.billTotal')}</div>
      <div class="value">${fmtMoney(total)}</div>
    </div>
    <div class="tabs" style="margin-bottom:12px">
      ${tabs.map(tb => `<div class="tab${paymentTab===tb.id?' active':''}" onclick="setPaymentTab(${order.id}, '${tb.id}')"><i class="ti ${tb.icon}"></i> ${t(tb.labelKey)}</div>`).join('')}
    </div>
    <div id="payment-tab-body">
      ${paymentTab === 'equal' ? renderEqualSplitTab(order) : paymentTab === 'items' ? renderItemsSplitTab(order) : renderFullPaymentTab(order, total)}
    </div>
    <div class="modal-footer">
      ${renderPaymentModalFooterButtons(order)}
    </div>
  `);
}

// Único pie de botones del modal de cobro, sea cual sea la pestaña activa
// (cuenta completa / dividir a partes iguales / por comensal). Antes cada
// pestaña de división tenía su propio pie de botones aparte, anidado
// dentro del mismo modal que el pie general — al ser ambos "sticky" al
// fondo, podían acabar superpuestos visualmente. Centralizarlo aquí en un
// único pie evita el problema de raíz en vez de parchearlo.
function renderPaymentModalFooterButtons(order){
  const backBtn = `<button class="btn" onclick="renderTableOrderModal(${order.id})">${t('common.back')}</button>`;
  if(paymentTab === 'full'){
    return `${backBtn}<button class="btn btn-primary" onclick="finalizeCharge(${order.id})"><i class="ti ti-check"></i> ${t('btn.confirmCharge')}</button>`;
  }
  const inSplitMode = order.splitPayments && order.splitMode === paymentTab;
  if(!inSplitMode){
    // Todavía no se ha generado el reparto: el botón de "repartir/calcular" es la acción principal.
    const genFn = paymentTab === 'equal' ? `generateEqualSplit(${order.id})` : `generateItemsSplit(${order.id})`;
    const genLabel = paymentTab === 'equal' ? t('btn.splitBill') : t('btn.calcSplit');
    return `${backBtn}<button class="btn btn-primary" onclick="${genFn}"><i class="ti ti-divide"></i> ${genLabel}</button>`;
  }
  // Reparto ya generado: mostrar cancelar y, si todas las partes están cobradas, finalizar.
  const allPaid = order.splitPayments.every(p=>p.paid);
  return `${backBtn}<button class="btn" onclick="cancelSplit(${order.id})"><i class="ti ti-x"></i> ${t('btn.cancelSplit')}</button>${allPaid ? `<button class="btn btn-primary" onclick="finalizeSplitOrder(${order.id})"><i class="ti ti-check"></i> ${t('btn.finalizeCharge')}</button>` : ''}`;
}

/* ------------------ Pestaña: cuenta completa ------------------ */
// Descuento (%) y propina (importe) solo se aplican en el cobro de cuenta
// completa: cuando se divide la cuenta, cada parte se cobra por su importe
// exacto sin más ajustes, para no complicar cómo se reparten.
// El descuento SIEMPRE se lee de order.descuentoPct (ya aplicado con PIN +
// motivo), nunca directamente del input, para que no se pueda cobrar un
// descuento sin haberlo autorizado.
// Redondea a céntimos evitando el arrastre de errores de coma flotante
// típico de JS (p.ej. 12.34 - 1.851 = 10.489000000000001): todo cálculo de
// dinero que se vaya a comparar o restar (cambio, mixto, reparto) pasa por
// aquí antes de mostrarse o guardarse.
function roundMoney(x){
  return Math.round((x + Number.EPSILON) * 100) / 100;
}

// Si hay una promo con descuento real activa hoy para este plato/bebida
// (getActivePromoForDish, en js/app.js), se aplica el precio rebajado en el
// momento de añadirlo a la comanda, guardando el precio original para poder
// mostrar el badge de promo en el panel de comanda.
function applyActivePromoToLine(line, dishName){
  const promo = getActivePromoForDish(dishName || line.name, line.platoId);
  if(!promo) return;
  line.originalPrice = line.price;
  line.price = promoPrecioAplicado(promo, line.price);
  line.promoId = promo.id;
  if(promo.maxUses) line.promoDia = todayStr();   // de qué día gasta cupo, para devolverlo si se quita (la comanda puede pasar de medianoche)
  if(promo.descTipo === 'nxm'){
    // 2×1 / 3×2: el precio de la unidad NO cambia; las unidades regaladas se calculan sobre toda la cuenta (tpvNxM*).
    line.nxm = {id: promo.id, n: Number(promo.nxmN) || 2, m: Number(promo.nxmM) || 1};
    line.promoPct = 0; line.promoTxt = promoEtiquetaDescuento(promo);
    registerPromoUse(promo.id);
    return;
  }
  // promoPct: lo que de verdad se rebaja, en %, para las pantallas que ya lo leen (badge de la comanda); equivale al −N % de siempre.
  line.promoPct = (promo.descTipo === 'fijo' || promo.descTipo === 'precio') ? (line.originalPrice > 0 ? Math.round((1 - line.price / line.originalPrice) * 1000) / 10 : 0) : promo.discountPct;
  if(promo.descTipo === 'fijo' || promo.descTipo === 'precio') line.promoTxt = promoEtiquetaDescuento(promo);
  registerPromoUse(promo.id);
}

// Una unidad que se quita de la comanda deja de gastar cupo de la promo: apuntar una caña de más y borrarla consumía un uso del día para siempre.
function devolverUsoPromo(line, n){
  if(!line || line.promoId == null || !(n > 0)) return;
  const p = (DB.promos || []).find(x => x.id === line.promoId), dia = line.promoDia || todayStr();
  if(!p || !p.maxUses || !p.usedDates || !p.usedDates[dia]) return;
  p.usedDates[dia] = Math.max(0, p.usedDates[dia] - n);
}

// Desglose claro del cálculo (subtotal → descuento → propina → total),
// en vez de mostrar solo el número final sin más contexto — así se ve de
// un vistazo, por ejemplo, "100€ − 10% (10€) = 90€" en lugar de solo "90€".
function renderPaymentBreakdownHtml(total, descuentoPct, propina){
  const descuentoImporte = roundMoney(total * descuentoPct / 100);
  const parts = [`${t('label.subtotal')}: <strong>${fmtMoney(total)}</strong>`];
  if(descuentoPct > 0) parts.push(`${t('label.discount')} (${descuentoPct}%): <strong style="color:var(--red)">−${fmtMoney(descuentoImporte)}</strong>`);
  if(propina > 0) parts.push(`${t('label.tip')}: <strong style="color:var(--green)">+${fmtMoney(propina)}</strong>`);
  return parts.join(' &nbsp;·&nbsp; ');
}

function computeFinalTotal(order){
  const total = orderTotal(order);
  const tipEl = document.getElementById('payment-tip');
  const descuentoPct = order.descuentoPct || 0;
  // "propina" es solo la que se cobra ahora en caja (la del campo editable,
  // que parte de order.propina) — la propina ya pagada por móvil
  // (order.propinaPagadaOnline) NO se mete aquí para no liar el desglose que
  // ve el camarero (el campo de propina no la refleja), pero SÍ tiene que
  // sumarse a finalTotal más abajo, porque forma parte del valor real de la
  // cuenta igual que la comida ya pagada.
  const propina = tipEl ? Math.max(0, parseFloat(tipEl.value)||0) : (order.propina||0);
  const propinaOnline = order.propinaPagadaOnline || 0;
  const descuentoImporte = roundMoney(total * descuentoPct / 100);
  const finalTotal = roundMoney(total - descuentoImporte + propina + propinaOnline);
  // amountPaidOnline: lo que ya pagaron por su cuenta desde el móvil, comida
  // + propina (ver orderAmountPaidOnline). amountDue: lo que de verdad queda
  // por cobrar en caja — finalTotal sigue siendo el valor total real de la
  // cuenta (para contabilidad), amountDue es lo nuevo.
  const amountPaidOnline = orderAmountPaidOnline(order);
  // Vale regalo (8/11): parte de la cuenta que cubre un vale de importe elegido en el cobro. Se lee SIEMPRE del saldo vivo del vale y se
  // recorta a lo que queda por pagar (cambiar el descuento o la propina no deja un vale «de más» aplicado).
  const valeAplicado = valeAplicadoEnCobro(order, Math.max(0, roundMoney(finalTotal - amountPaidOnline)));
  const amountDue = Math.max(0, roundMoney(finalTotal - amountPaidOnline - valeAplicado));
  return {total, descuentoPct, descuentoImporte, propina, finalTotal, amountPaidOnline, amountDue, valeAplicado};
}
function valeAplicadoEnCobro(order, tope){
  if(!order || !order.valeRegalo || typeof valesLista !== 'function') return 0;
  const v = valesLista().find(x => x.id === order.valeRegalo.valeId);
  if(!v || v.tipo !== 'importe' || !['pendiente', 'parcial'].includes(valeEstado(v))) return 0;
  return Math.max(0, roundMoney(Math.min(valeSaldo(v), tope)));
}
// Busca un vale por su código tal como lo escribe el camarero (sin guiones, sin mayúsculas, sin espacios).
function valeBuscarPorCodigo(txt){
  const norm = x => String(x || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const n = norm(txt);
  if(!n) return null;
  return valesLista().find(v => norm(v.code) === n) || null;
}
// Por qué un vale NO se puede usar para pagar (texto para el camarero), o '' si sirve.
function valeErrorCobro(v){
  if(!v) return gl({es:'No encuentro ese vale. Revisa el código.', ca:'No trobo aquest val. Revisa el codi.', en:'I cannot find that voucher. Check the code.'});
  const est = valeEstado(v);
  if(est === 'caducado') return gl({es:'Ese vale está caducado.', ca:'Aquest val està caducat.', en:'That voucher has expired.'});
  if(est === 'anulado') return gl({es:'Ese vale está anulado.', ca:'Aquest val està anul·lat.', en:'That voucher was voided.'});
  if(est === 'canjeado') return gl({es:'Ese vale ya está canjeado del todo.', ca:'Aquest val ja està bescanviat del tot.', en:'That voucher is already fully redeemed.'});
  if(v.tipo !== 'importe') return gl({es:'Es un vale de experiencia: se canjea desde Clientes, no resta importe de la cuenta.', ca:'És un val d\'experiència: es bescanvia des de Clients, no resta import del compte.', en:'This is an experience voucher: redeem it from Customers, it does not take money off the bill.'});
  return '';
}
function aplicarValeEnCobro(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const el = document.getElementById('payment-vale-code');
  if(!order || !el) return;
  const v = valeBuscarPorCodigo(el.value);
  const error = valeErrorCobro(v);
  if(error) return showToast(error);
  order.valeRegalo = {valeId: v.id};
  saveDB();
  renderPaymentModal(orderId);
}
function quitarValeEnCobro(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  delete order.valeRegalo; saveDB(); renderPaymentModal(orderId);
}

function renderFullPaymentTab(order, total){
  const descuentoPct = order.descuentoPct || 0;
  const propina = order.propina || 0;
  const propinaOnline = order.propinaPagadaOnline || 0;
  const finalTotal = total - (total*descuentoPct/100) + propina + propinaOnline;
  const amountPaidOnline = orderAmountPaidOnline(order);
  const valeAplicado = valeAplicadoEnCobro(order, Math.max(0, roundMoney(finalTotal - amountPaidOnline)));
  const amountDue = Math.max(0, roundMoney(finalTotal - amountPaidOnline - valeAplicado));
  const valeAp = order.valeRegalo ? valesLista().find(x => x.id === order.valeRegalo.valeId) : null;
  const valeHtml = valeAplicado > 0 && valeAp
    ? `<div class="pm-vale-ap"><i class="ti ti-gift-card"></i><span><b>${escapeHtml(gl({es:'Vale regalo', ca:'Val regal', en:'Gift voucher'}))} ${escapeHtml(valeAp.code)}</b> · −${fmtMoney(valeAplicado)}${valeSaldo(valeAp) > valeAplicado + 0.005 ? ` · ${escapeHtml(gl({es:'le quedarán ', ca:'li quedaran ', en:'it will keep '}))}${fmtMoney(roundMoney(valeSaldo(valeAp) - valeAplicado))}` : ''}</span><button type="button" class="btn btn-sm btn-fino" onclick="quitarValeEnCobro(${order.id})">${escapeHtml(t('common.remove') || 'Quitar')}</button></div>`
    : `<div class="field"><label for="payment-vale-code">${escapeHtml(gl({es:'Vale regalo (código)', ca:'Val regal (codi)', en:'Gift voucher (code)'}))}</label><div style="display:flex;gap:6px"><input type="text" id="payment-vale-code" autocomplete="off" autocapitalize="characters" maxlength="24" placeholder="${escapeHtml(gl({es:'Escribe el código del vale', ca:'Escriu el codi del val', en:'Type the voucher code'}))}" style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();aplicarValeEnCobro(${order.id})}"><button type="button" class="btn btn-sm" onclick="aplicarValeEnCobro(${order.id})">${escapeHtml(gl({es:'Aplicar', ca:'Aplicar', en:'Apply'}))}</button></div></div>`;
  // Nombres de quienes ya pagaron su parte por móvil (QR de mesa), para que
  // el camarero sepa de un vistazo quién falta por cobrar, no solo cuánto.
  const payerNames = [...new Set((order.items||[]).filter(l => l.pagadoOnline && l.pagadorNombre).map(l => l.pagadorNombre))];
  return `
    <div class="field-row">
      <div class="field">
        <label>${t('label.discountPct')}</label>
        <div style="display:flex;gap:6px">
          <input type="number" id="payment-discount" min="0" max="100" step="1" value="${descuentoPct}" style="flex:1" onfocus="this.select()">
          <button class="btn btn-sm" onclick="requestApplyDiscount(${order.id})">${t('btn.applyDiscount')}</button>
        </div>
        ${descuentoPct > 0 ? `<small style="color:var(--muted)">${t('label.discountAppliedBy')}: ${escapeHtml(order.descuentoResponsableNombre||'—')} — "${escapeHtml(order.descuentoMotivo||'')}"</small>` : ''}
      </div>
      <div class="field">
        <label>${t('label.tip')} (€)</label>
        <input type="number" id="payment-tip" min="0" step="0.5" value="${propina}" oninput="updatePaymentTip(${order.id})" onfocus="this.select()">
      </div>
    </div>
    <div id="payment-breakdown" style="font-size:12.5px;color:var(--muted);margin-bottom:6px">
      ${renderPaymentBreakdownHtml(total, descuentoPct, propina)}
    </div>
    ${amountPaidOnline > 0 ? `
    <div style="background:var(--brand-cream);border:1px solid var(--border);border-radius:8px;padding:8px 10px;font-size:12.5px;margin-bottom:10px">
      <i class="ti ti-credit-card" style="color:var(--ink)"></i> ${t('label.paidOnlinePartial').replace('${amount}', fmtMoney(amountPaidOnline))}${payerNames.length ? ` (${payerNames.map(escapeHtml).join(', ')})` : ''}
    </div>` : ''}
    ${valeHtml}
    <div class="kpi" style="margin-bottom:12px">
      <div class="label">${(amountPaidOnline > 0 || valeAplicado > 0) ? t('label.remainingToCharge') : t('label.totalToCharge')}</div>
      <div class="value" id="payment-final-total">${fmtMoney(amountDue)}</div>
    </div>
    <div class="field">
      <label>${t('label.paymentMethod')}</label>
      <select id="payment-method" onchange="togglePaymentCash()">
        ${SELECTABLE_PAYMENT_METHODS.map(m=>`<option value="${m}">${paymentMethodTpvLabel(m)}</option>`).join('')}
        <option value="Mixto">${t('pay.mixed')}</option>
      </select>
    </div>
    <div class="field" id="payment-cash-field">
      <label>${t('label.amountGiven')}</label>
      <input type="number" id="payment-cash" step="0.01" min="0" value="${amountDue.toFixed(2)}" oninput="updatePaymentChange(${order.id})" onfocus="this.select()">
    </div>
    <div class="kpi" id="payment-change-kpi" style="margin-bottom:12px">
      <div class="label">${t('label.change')}</div>
      <div class="value" id="payment-change">${fmtMoney(0)}</div>
    </div>
    <div id="payment-mixed-fields" style="display:none">
      <div class="field-row">
        <div class="field">
          <label>${t('pay.cash')} (€)</label>
          <input type="number" id="payment-mixed-cash" step="0.01" min="0" value="${(amountDue/2).toFixed(2)}" oninput="updatePaymentMixed(${order.id}, 'cash')">
        </div>
        <div class="field">
          <label>${t('pay.card')} (€)</label>
          <input type="number" id="payment-mixed-card" step="0.01" min="0" value="${(amountDue - amountDue/2).toFixed(2)}" oninput="updatePaymentMixed(${order.id}, 'card')">
        </div>
      </div>
      <p style="font-size:12px;color:var(--muted)" id="payment-mixed-hint"></p>
    </div>
  `;
}

function togglePaymentCash(){
  const method = document.getElementById('payment-method').value;
  const isCash = method === 'Efectivo';
  const isMixed = method === 'Mixto';
  document.getElementById('payment-cash-field').style.display = isCash ? '' : 'none';
  document.getElementById('payment-change-kpi').style.display = isCash ? '' : 'none';
  document.getElementById('payment-mixed-fields').style.display = isMixed ? '' : 'none';
  if(isMixed) updatePaymentMixedHint();
}

// Al editar uno de los dos importes del pago mixto, ajusta el otro para que
// la suma siga cuadrando con el total a cobrar.
function updatePaymentMixed(orderId, changed){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const {amountDue} = computeFinalTotal(order);
  const cashEl = document.getElementById('payment-mixed-cash');
  const cardEl = document.getElementById('payment-mixed-card');
  if(changed === 'cash'){
    const cash = Math.max(0, Math.min(amountDue, parseFloat(cashEl.value) || 0));
    cardEl.value = roundMoney(amountDue - cash).toFixed(2);
  } else {
    const card = Math.max(0, Math.min(amountDue, parseFloat(cardEl.value) || 0));
    cashEl.value = roundMoney(amountDue - card).toFixed(2);
  }
  updatePaymentMixedHint();
}
// GG-067: efectivo + tarjeta de un pago mixto, en céntimos y SUMANDO EXACTAMENTE lo que se debe. La diferencia (que la comprobación tolera hasta 1 céntimo)
// la absorbe la tarjeta; si no hay tarjeta, el efectivo.
function repartoMixtoExacto(cash, card, debido){
  let c = roundMoney(Math.max(0, parseFloat(cash) || 0)), k = roundMoney(Math.max(0, parseFloat(card) || 0));
  const dif = roundMoney(roundMoney(parseFloat(debido) || 0) - c - k);
  if(dif !== 0){ if(k > 0) k = roundMoney(k + dif); else c = roundMoney(c + dif); }
  return {cash: Math.max(0, c), card: Math.max(0, k)};
}
function updatePaymentMixedHint(){
  const hint = document.getElementById('payment-mixed-hint');
  if(!hint) return;
  const cash = parseFloat(document.getElementById('payment-mixed-cash')?.value) || 0;
  const card = parseFloat(document.getElementById('payment-mixed-card')?.value) || 0;
  hint.textContent = `${t('pay.cash')}: ${fmtMoney(cash)} + ${t('pay.card')}: ${fmtMoney(card)} = ${fmtMoney(cash+card)}`;
}

function updatePaymentTip(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const tipEl = document.getElementById('payment-tip');
  order.propina = tipEl ? Math.max(0, parseFloat(tipEl.value)||0) : 0;
  saveDB();
  const {total, descuentoPct, propina, amountDue} = computeFinalTotal(order);
  const kpiEl = document.getElementById('payment-final-total');
  if(kpiEl) kpiEl.textContent = fmtMoney(amountDue);
  const breakdownEl = document.getElementById('payment-breakdown');
  if(breakdownEl) breakdownEl.innerHTML = renderPaymentBreakdownHtml(total, descuentoPct, propina);
  const cashEl = document.getElementById('payment-cash');
  if(cashEl) cashEl.value = amountDue.toFixed(2);
  updatePaymentChange(orderId);
}

// Aplicar un descuento exige indicar el responsable y el motivo, para que
// quede constancia (visible al cerrar caja) de quién lo dio, cuánto y por qué.
let discountPending = null; // {orderId, pct}
function requestApplyDiscount(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  // Un descuento nuevo con partes ya cobradas cambia el total que esas partes ya no recogen (mismo motivo que las líneas).
  if(cuentaDivididaConPartesCobradas(order)){ showToast(t('msg.splitPaidLocked')); return; }
  const discPctEl = document.getElementById('payment-discount');
  const pct = Math.max(0, Math.min(100, parseFloat(discPctEl.value)||0));
  if(pct <= 0){
    // Quitar un descuento ya aplicado también queda registrado (con importe
    // negativo), para que en el cierre de caja se vea que se revirtió y no
    // solo que en algún momento se concedió.
    if(order.descuentoPct){
      if(!DB.discountLog) DB.discountLog = [];
      DB.discountLog.push({
        id: genId(), fecha: todayStr(), hora: new Date().toTimeString().slice(0,5), createdAt: new Date().toISOString(),
        mesa: order.tableId ? mesaNombreClaro(DB.tables.find(t=>t.id===order.tableId)) : togoOrderLabel(order),
        porcentaje: -order.descuentoPct, importe: -roundMoney(orderTotal(order) * order.descuentoPct / 100),
        motivo: t('msg.discountReverted') + (order.descuentoMotivo ? ` (${order.descuentoMotivo})` : ''),
        responsableId: order.descuentoResponsableId, responsableNombre: order.descuentoResponsableNombre || ''
      });
      logAudit('discount', t('audit.discountReverted').replace('${pct}', order.descuentoPct), 'normal');
    }
    order.descuentoPct = 0;
    order.descuentoMotivo = '';
    order.descuentoResponsableId = null;
    order.descuentoResponsableNombre = '';
    saveDB();
    renderPaymentModal(orderId);
    return;
  }
  discountPending = {orderId, pct};
  const loggedEmployeeId = loggedInEmployeeId();
  const camareros = DB.employees.filter(e => (e.area||'cocina') === 'sala');
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-discount-2"></i> ${t('title.applyDiscount')}</h3>
      <button class="modal-close" onclick="renderPaymentModal(${orderId})">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('msg.applyDiscountDesc')}</p>
    ${loggedEmployeeId === null && camareros.length ? `<div class="field">
      <label>${t('label.responsible')}</label>
      <select id="discount-responsable-sel">
        <option value="">—</option>
        ${camareros.map(e => `<option value="${e.id}" ${order.camareroId===e.id?'selected':''}>${escapeHtml(e.name)}</option>`).join('')}
      </select>
    </div>` : ''}
    <div class="field">
      <label>${t('label.discountReason')}</label>
      <textarea id="discount-reason-input" rows="2" placeholder="${t('ph.discountReasonExample')}"></textarea>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderPaymentModal(${orderId})">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="confirmApplyDiscount()"><i class="ti ti-check"></i> ${t('btn.applyDiscount')}</button>
    </div>
  `);
  setTimeout(()=>document.getElementById('discount-reason-input')?.focus(), 50);
}
function confirmApplyDiscount(){
  if(!discountPending) return;
  const {orderId, pct} = discountPending;
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  if(cuentaDivididaConPartesCobradas(order)){ showToast(t('msg.splitPaidLocked')); return; }
  const reason = document.getElementById('discount-reason-input').value.trim();
  if(!reason){ showToast(t('msg.discountReasonRequired')); return; }
  const respSel = document.getElementById('discount-responsable-sel');
  const loggedEmployeeId = loggedInEmployeeId();
  const responsableId = loggedEmployeeId !== null ? loggedEmployeeId : (respSel && respSel.value ? parseInt(respSel.value) : null);
  const responsable = responsableId ? DB.employees.find(e => e.id === responsableId) : null;
  // Igual que en anular un plato: sin empleado fichado ni elegido a mano,
  // es el propio dueño quien lo ha hecho — antes se quedaba en blanco.
  const responsableNombre = responsable ? responsable.name : (loggedEmployeeId === null ? t('label.owner') : '');

  const subtotal = orderTotal(order);
  const importe = roundMoney(subtotal * pct / 100);
  order.descuentoPct = pct;
  order.descuentoMotivo = reason;
  order.descuentoResponsableId = responsableId;
  order.descuentoResponsableNombre = responsableNombre;

  if(!DB.discountLog) DB.discountLog = [];
  DB.discountLog.push({
    id: genId(), fecha: todayStr(), hora: new Date().toTimeString().slice(0,5), createdAt: new Date().toISOString(),
    mesa: order.tableId ? mesaNombreClaro(DB.tables.find(t=>t.id===order.tableId)) : togoOrderLabel(order),
    porcentaje: pct, importe, motivo: reason, responsableId, responsableNombre
  });
  // Un descuento pequeño (redondeo, cortesía puntual) es normal del día a
  // día; uno grande de verdad afecta al margen — se marca en rojo a partir
  // del 20%, igual de criterio que un descuadre de caja "de verdad".
  logAudit('discount', t('audit.discountApplied').replace('${pct}', pct).replace('${amount}', fmtMoney(importe)), pct >= 20 ? 'critical' : 'normal');
  saveDB();
  discountPending = null;
  renderPaymentModal(orderId);
  showToast(t('msg.discountApplied'));
}

function updatePaymentChange(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const {amountDue} = computeFinalTotal(order);
  const cash = parseFloat(document.getElementById('payment-cash').value) || 0;
  document.getElementById('payment-change').textContent = fmtMoney(Math.max(0, roundMoney(cash - amountDue)));
}

// opts.auto: cierre sin ventana de cobro (pedido ya pagado online al
// entregarlo o con «Cerrar pedido»): sin cajón ni ticket, solo la venta.
/* La venta de un pedido pagado ENTERO por internet se apunta en cuanto llega
   el pago (1/10), no al cerrar el pedido: el dinero ya ha entrado, y si
   nadie pulsaba «Cerrar pedido» la venta no aparecía nunca en Ventas (la
   comisión de Stripe sí). El pedido sigue abierto para cocina y reparto; al
   cerrarlo solo se descuenta el stock y se cierra, sin apuntar otra venta. */
function apuntarVentaPagoOnline(order){
  if(!order || !order.pagado || order.pagoInsuficiente || order.ventaApuntada) return false;
  if(order.tipo !== 'takeaway' && order.tipo !== 'delivery') return false;
  if(!Array.isArray(order.items) || !order.items.length) return false;
  if((DB.sales || []).some(x => x && x.id === order.id)){ order.ventaApuntada = true; return false; }
  const subtotal = orderTotal(order);
  const descuentoPct = order.descuentoPct || 0;
  const descuentoImporte = roundMoney(subtotal * descuentoPct / 100);
  const propina = order.propina || 0;
  const total = roundMoney(subtotal - descuentoImporte + propina);
  const sale = {id: order.id, date: diaLocalDe(order.pagoFecha || new Date().toISOString()), createdAt: new Date().toISOString(),
    total, subtotal, descuentoPct, descuentoImporte, descuentoMotivo: '', descuentoResponsableNombre: '', propina,
    tableId: null, pax: null, tipo: order.tipo, express: false, clienteNombre: order.clienteNombre || '', clientId: order.clientId || null,
    camareroId: null, metodoPago: 'Online', pagos: [{label: t('label.paidOnline'), amount: total, metodoPago: 'Online'}],
    items: buildSaleItemsForOrder(order), pagoOnlineAnticipado: true, tiempos: (typeof entTiemposDeOrder === 'function' ? entTiemposDeOrder(order) : null) || undefined, origenCaptacion: order.origenCaptacion || undefined};
  applyDeliveryCommission(order, sale);
  if(!Array.isArray(DB.sales)) DB.sales = [];
  numerarTicket(sale);
  DB.sales.push(sale);
  if(typeof enqueueVerifactuSubmission === 'function') enqueueVerifactuSubmission(sale);
  if(order.clientId && typeof registerClientVisit === 'function') registerClientVisit(order.clientId);
  order.ventaApuntada = true;
  return true;
}
// Pedido pagado y rechazado/cancelado después: la venta NO se borra (lo
// registrado no se toca), se anula — y hay que devolver el dinero en Stripe.
function anularVentaPagoOnline(order){
  if(!order || !order.ventaApuntada) return;
  const sale = (DB.sales || []).find(x => x && x.id === order.id);
  if(!sale || sale.status === 'anulada') return;
  sale.status = 'anulada';
  sale.anuladaAt = new Date().toISOString();
  sale.anuladaMotivo = t('msg.saleVoidedOnlineRefund');
  emitirRectificativa(sale, t('msg.saleVoidedOnlineRefund'));
  if(sale.clientId){ const c = (DB.clients || []).find(x => x.id === sale.clientId); if(c) c.points = Math.max(0, (c.points || 0) - 1); }
  showToast(t('msg.saleVoidedOnlineRefund'));
}
// «AAAA-MM-DD» del día LOCAL de una fecha ISO (que puede venir en UTC).
function diaLocalDe(iso){
  const d = new Date(iso);
  if(isNaN(d.getTime())) return todayStr();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
/* GG-036 (DT-024): un pedido pagado entero por internet ya tiene su ticket (numerado y en la cola de VeriFactu). Si al recogerlo se AÑADE algo, el ticket original NO se
   toca: lo añadido se cobra en un SEGUNDO ticket (complemento), con su número y su propio envío a VeriFactu. Solo si las cuentas cuadran al céntimo (solo se añadieron
   líneas, nada se quitó ni cambió de precio y el total del segundo ticket es lo que queda por cobrar); si no, se hace como antes (rehacer la venta). Devuelve null o
   {lineas, subtotal, descuentoPct, descuentoImporte, propina, total}. */
function ventaComplementoPosible(order, s1, c){
  const vendidas = {};
  (s1.items || []).forEach(x => { if(x && x.lineId != null && !x.isShipping) vendidas[x.lineId] = x; });
  const nuevas = []; let sub = 0;
  for(const l of (order.items || [])){
    const q = parseFloat(l.qty) || 0, p = parseFloat(l.price) || 0, v = vendidas[l.lineId];
    const qv = v ? (parseFloat(v.qty) || 0) : 0;
    if(v && Math.abs((parseFloat(v.price) || 0) - p) > 0.001) return null;   // cambió de precio
    if(q < qv - 1e-9) return null;                                              // se quitó algo del ticket original
    if(v) delete vendidas[l.lineId];
    if(q > qv + 1e-9){ nuevas.push(Object.assign({}, l, {qty: q - qv})); sub += p * (q - qv); }
  }
  if(Object.keys(vendidas).length) return null;                                 // algo vendido ya no está en el pedido
  const propina = roundMoney(Math.max(0, (c.propinaCaja || 0) + (order.propinaPagadaOnline || 0) - (parseFloat(s1.propina) || 0)));
  // P1 (tanda 2, dinero): el caso MÁS común al recoger un pedido pagado online es dejar propina en efectivo: no hay líneas nuevas, solo propina. Antes eso
  // devolvía null y se BORRABA el ticket numerado para rehacerlo (hueco en la serie, venta movida de mes). Ahora la propina es un segundo ticket sin líneas.
  // Un descuento distinto del que ya llevaba el ticket sí cambia lo ya facturado: ese caso no es complemento (se anula con rectificativa).
  if(!nuevas.length){
    if(!(propina > 0.001)) return null;                                         // nada nuevo que cobrar aparte
    if(Math.abs((parseFloat(c.descuentoPct) || 0) - (parseFloat(s1.descuentoPct) || 0)) > 0.001) return null;
  }
  const desc = nuevas.length ? (parseFloat(c.descuentoPct) || 0) : 0;
  const subtotal = roundMoney(sub), descuentoImporte = roundMoney(subtotal * desc / 100);
  const total = roundMoney(subtotal - descuentoImporte + propina);
  if(Math.abs(total - roundMoney((c.amountDue || 0) + (c.valeAplicado || 0))) > 0.02) return null;   // las cuentas no cuadran: camino de siempre
  return {lineas: nuevas, subtotal, descuentoPct: desc, descuentoImporte, propina, total};
}
// Id del segundo ticket: DETERMINISTA a partir del pedido (dos aparatos que lo cierren a la vez no lo duplican) y distinto del de la venta original.
// Id de la venta REHECHA (tras anular con rectificativa el ticket original, que conserva el id del pedido): determinista, igual en todos los aparatos.
function ventaRehechaId(order){ const n = Number(order.id); return Number.isFinite(n) ? n * 10 + 3 : String(order.id) + 'c3'; }
function ventaComplementoId(order){ const n = Number(order.id); return Number.isFinite(n) ? n * 10 + 2 : String(order.id) + 'c2'; }
function finalizeCharge(orderId, opts){
  { const _o = DB.tpvOrders.find(o => o.id === orderId); if(_o) tpvNxMMaterializar(_o); }   // 2×1 (idempotente)
  const auto = !!(opts && opts.auto);
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.items.length) return;
  // Guarda de re-entrada: aunque hoy la función es síncrona (sin await de
  // por medio, así que un doble-tap real no consigue colar una segunda
  // ejecución antes de que el modal de ticket sustituya el botón), esto
  // es barato de comprobar y evita un doble cobro/doble descuento de stock
  // si en el futuro se añade algo asíncrono antes de marcar 'pagada'.
  if(order.status === 'pagada') return;
  if((order.tipo === 'takeaway' || order.tipo === 'delivery') && !order.recogidoAt) order.recogidoAt = new Date().toISOString();
  const {total: subtotal, descuentoPct, descuentoImporte, propina: propinaCaja, finalTotal: total, amountPaidOnline, amountDue, valeAplicado} = computeFinalTotal(order);
  // La venta ya se apuntó al llegar el pago (apuntarVentaPagoOnline): cerrar
  // es solo cerrar. Si al recogerlo se añadió algo y queda dinero por cobrar,
  // se rehace la venta entera con lo nuevo (mismo id: no se duplica).
  let modoCompl = null, ventaRehecha = false;
  if(order.ventaApuntada){
    const yaApuntada = (DB.sales || []).find(x => x && x.id === order.id);
    if(yaApuntada && amountDue <= 0.001){
      discountStockForOrder(order);
      order.status = 'pagada';
      order.closedAt = new Date().toISOString();
      saveDB();
      if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
      renderTPV();
      if(auto) showToast(t('msg.orderClosedPaidOnline'));
      else openTicketDeliveryModal(yaApuntada.id);
      return yaApuntada;
    }
    modoCompl = yaApuntada ? ventaComplementoPosible(order, yaApuntada, {descuentoPct, propinaCaja, amountDue, valeAplicado}) : null;
    if(!modoCompl){
      // P1 (tanda 2, dinero): un ticket ya numerado NO se borra nunca. Se anula con su rectificativa más abajo, justo antes de apuntar la venta rehecha
      // (si el cobro se aborta por una validación, el original queda intacto).
      if(yaApuntada) ventaRehecha = yaApuntada; else order.ventaApuntada = false;
    }
  }
  // La propina que se registra en la venta es la de caja + la ya pagada
  // online (order.propinaPagadaOnline): las dos son propina real cobrada,
  // total (que sí incluye ambas, ver computeFinalTotal) tiene que cuadrar
  // con subtotal - descuento + propina.
  const propina = roundMoney(propinaCaja + (order.propinaPagadaOnline || 0));
  // Todo pagado ya por internet: la venta es «Online», no el método que
  // estuviera marcado por defecto en la ventana de cobro (salía «Efectivo»
  // y el arqueo esperaba en caja un dinero que nunca pasó por ella).
  const pmEl = document.getElementById('payment-method');
  const todoOnline = amountDue <= 0.001 && amountPaidOnline > 0;
  const todoVale = amountDue <= 0.001 && valeAplicado > 0 && !todoOnline;
  if(!pmEl && !todoOnline) return;   // sin ventana de cobro solo se cierra lo ya pagado
  const metodoPago = todoOnline ? 'Online' : todoVale ? 'Vale' : pmEl.value;
  // Si el camarero teclea por error un importe entregado menor que lo
  // debido, el cambio mostrado se queda en 0€ (Math.max(0,...) en
  // updatePaymentChange) y no avisa de nada raro — sin este control el
  // cobro se cerraría igual, dando de facto un descuento no autorizado.
  if(metodoPago === 'Efectivo'){
    const cashGiven = parseFloat(document.getElementById('payment-cash').value) || 0;
    if(cashGiven + 0.01 < amountDue){ showToast(t('msg.cashGivenInsufficient')); return; }
  }
  let pagos = null;
  if(metodoPago === 'Mixto'){
    const cash = Math.max(0, parseFloat(document.getElementById('payment-mixed-cash').value) || 0);
    const card = Math.max(0, parseFloat(document.getElementById('payment-mixed-card').value) || 0);
    if(Math.abs((cash+card) - amountDue) > 0.01){ showToast(t('msg.mixedPaymentMismatch')); return; }
    pagos = [];
    // GG-067: la comprobación de arriba tolera 1 céntimo; sin esto las patas sumaban 14,99 de una cuenta de 15,00 y el arqueo/libros perdían o inventaban ese céntimo.
    const exacto = repartoMixtoExacto(cash, card, amountDue);
    if(exacto.cash > 0) pagos.push({label: t('pay.cash'), amount: exacto.cash, metodoPago: 'Efectivo'});
    if(exacto.card > 0) pagos.push({label: t('pay.card'), amount: exacto.card, metodoPago: 'Tarjeta'});
  }
  // Lo ya pagado por móvil (QR de mesa, "Pagar ahora") se documenta como una
  // pata más del pago, igual que ya se hace con el reparto Efectivo/Tarjeta
  // del "Mixto" — así sale.total sigue siendo el valor real de toda la
  // cuenta (para contabilidad/VeriFactu), pero queda constancia exacta de
  // que una parte ya se cobró antes, no ahora mismo en caja.
  if(amountPaidOnline > 0 || valeAplicado > 0){
    if(!pagos) pagos = amountDue > 0.001 ? [{label: paymentMethodTpvLabel(metodoPago), amount: amountDue, metodoPago}] : [];
    if(valeAplicado > 0) pagos.push({label: gl({es:'Vale regalo', ca:'Val regal', en:'Gift voucher'}), amount: valeAplicado, metodoPago: 'Vale'});
  }
  if(amountPaidOnline > 0 && !modoCompl){   // el complemento solo lleva lo que se cobra AHORA: lo pagado por internet ya está en el ticket original
    // La señal de la reserva (si la hay) se desglosa aparte del resto de lo
    // ya pagado por móvil, para que quede claro en el ticket/informe de
    // dónde viene cada parte — orderAmountPaidOnline() ya la suma dentro
    // de amountPaidOnline, aquí solo se separa para mostrarla.
    let depositPart = Math.min(order.depositAmount||0, amountPaidOnline);
    let onlinePart = roundMoney(amountPaidOnline - depositPart);
    // N9 (tanda 2, dinero): si lo pagado online SUPERA la cuenta (se anuló un plato ya cobrado por QR, la señal era mayor que lo consumido…), la venta no puede
    // llevar más patas de pago que total: el sobrante se anota en «Pagos sin pedido» para devolverlo, con su motivo, y la pata online se recorta.
    const exceso = roundMoney(amountPaidOnline - total);
    if(exceso > 0.02){   // (un céntimo de redondeo entre Stripe y la app no es un sobrante)
      const deOnline = Math.min(onlinePart, exceso); onlinePart = roundMoney(onlinePart - deOnline);
      depositPart = roundMoney(depositPart - Math.min(depositPart, roundMoney(exceso - deOnline)));
      if(!DB.unmatchedOnlinePayments) DB.unmatchedOnlinePayments = [];
      DB.unmatchedOnlinePayments.push({id: genId(), orderRef: order.clientRef || '', amount: exceso, createdAt: new Date().toISOString(), detectedAt: new Date().toISOString(),
        motivo: 'sobrante-al-cobrar', mesa: order.tableId ? ((DB.tables.find(x => x.id === order.tableId) || {}).name || '') : togoOrderLabel(order)});
      try{ showToast(gl({es:`Se pagó online ${fmtMoney(exceso)} más de lo que vale la cuenta: queda en «Pagos sin pedido» para devolverlo`, ca:`S'ha pagat en línia ${fmtMoney(exceso)} més del que val el compte: queda a «Pagaments sense comanda» per tornar-ho`, en:`${fmtMoney(exceso)} more than the bill was paid online: it is in “Payments without an order” to refund`})); }catch(e){}
    }
    if(onlinePart > 0.001) pagos.push({label: t('label.paidOnlinePartialShort'), amount: onlinePart, metodoPago: 'Online'});
    if(depositPart > 0.001) pagos.push({label: t('label.depositAlreadyPaid'), amount: depositPart, metodoPago: 'Online'});
  }
  // El id de la venta es el del propio pedido, no uno aleatorio: si dos
  // dispositivos cobran la misma mesa casi a la vez (cada uno la ve como
  // libre para cobrar antes de enterarse del otro por sync), ambas "ventas"
  // comparten id y la fusión remota (mergeArraysById) se queda con una
  // sola en vez de duplicar el importe — un pedido genera como mucho una
  // venta normal, así que no hay riesgo de colisión con otra venta real.
  // Si el pedido ya se pagó por adelantado online (pago online/Stripe,
  // order.pagado), el dinero de verdad entró el día que el banco confirmó
  // el cobro (order.pagoFecha) — no el día en que el personal termina de
  // cerrar el pedido, que en uno programado con antelación (para llevar o
  // delivery de otro día) puede ser bastante después. Sin esto, un pedido
  // cobrado hoy para dentro de una semana aparecía como venta de dentro de
  // una semana, no de hoy.
  // PERO solo cuando ya no queda nada por cobrar ahora mismo (amountDue==0):
  // si al recoger el pedido se añade algo más (típicamente una propina en
  // efectivo), ese dinero nuevo entra HOY y tiene que poder cuadrar en el
  // arqueo de HOY — dejar la venta entera fechada en el pasado hacía que
  // ese efectivo cobrado hoy no apareciera en ningún cierre de caja, ni
  // hoy (el arqueo de hoy solo mira sale.date===hoy) ni nunca.
  // ⚠️ El día en hora de AQUÍ, no recortando la fecha ISO: pagoFecha viene
  // en UTC (la pone el Worker), y un pago a la 01:00 de Madrid es la víspera
  // en UTC — la venta caía en el día (y el mes) anterior y no aparecía en
  // Ventas, mientras la comisión sí (1/10).
  const saleDate = (order.pagado && order.pagoFecha && amountDue <= 0.001) ? diaLocalDe(order.pagoFecha) : todayStr();
  const sale = {id: ventaRehecha ? ventaRehechaId(order) : order.id, date: saleDate, createdAt: new Date().toISOString(), total, subtotal, descuentoPct, descuentoImporte, descuentoMotivo: order.descuentoMotivo||'', descuentoResponsableNombre: order.descuentoResponsableNombre||'', propina, tableId: order.tableId, pax: order.pax||null, tipo: order.tipo||'mesa', express: order.express||false, clienteNombre: order.clienteNombre||'', clientId: order.clientId||null, camareroId: order.camareroId||null, metodoPago, pagos, items: buildSaleItemsForOrder(order), tiempos: (typeof entTiemposDeOrder === 'function' ? entTiemposDeOrder(order) : null) || undefined, origenCaptacion: order.origenCaptacion || undefined};
  if(modoCompl){
    // Segundo ticket: solo lo añadido. El original (con su número, su IVA y su envío a VeriFactu) queda tal cual.
    const s1 = (DB.sales || []).find(x => x && x.id === order.id);
    Object.assign(sale, {id: ventaComplementoId(order), total: modoCompl.total, subtotal: modoCompl.subtotal, descuentoPct: modoCompl.descuentoPct, descuentoImporte: modoCompl.descuentoImporte, propina: modoCompl.propina,
      items: buildSaleItemsForOrder(Object.assign({}, order, {items: modoCompl.lineas, costeEnvio: 0})), complementoDe: order.id, complementoDeTicket: (s1 && (s1.ticketNum || s1.facturaNum)) || ''});
    sale.date = todayStr();
  } else estamparSenalEnVenta(order, sale);
  if(valeAplicado > 0){
    sale.valeId = order.valeRegalo.valeId; sale.valeImporte = valeAplicado;
    if(typeof canjearValeEnCobro === 'function') canjearValeEnCobro(order.valeRegalo.valeId, valeAplicado, sale);
  }
  if(ventaRehecha){
    const yaApuntada = ventaRehecha;
    if(yaApuntada.status !== 'anulada'){
      yaApuntada.status = 'anulada';
      yaApuntada.anuladaAt = new Date().toISOString();
      yaApuntada.anuladaMotivo = gl({es:'Pedido modificado al recogerlo: se anula este ticket y se emite uno nuevo', ca:'Comanda modificada en recollir-la: s\'anul·la aquest tiquet i se n\'emet un de nou', en:'Order changed at pickup: this ticket is voided and a new one is issued'});
      emitirRectificativa(yaApuntada, yaApuntada.anuladaMotivo);
      if(yaApuntada.clientId){ const cl = (DB.clients || []).find(x => x.id === yaApuntada.clientId); if(cl) cl.points = Math.max(0, (cl.points || 0) - 1); }
    }
    order.ventaApuntada = false;
  }
  numerarTicket(sale);
  if(!modoCompl) applyDeliveryCommission(order, sale);
  discountStockForOrder(order);
  DB.sales.push(sale);
  enqueueVerifactuSubmission(sale);
  if(order.clientId && !modoCompl) registerClientVisit(order.clientId);
  order.status = 'pagada';
  order.closedAt = new Date().toISOString();
  saveDB();
  // Cajón portamonedas: se abre en CUALQUIER forma de pago (también tarjeta),
  // que es como funciona un TPV normal — el camarero puede necesitar dar
  // cambio, guardar un justificante o dejar el ticket dentro. En silencio y
  // sin await: si el negocio no tiene cajón, o la impresora no está
  // conectada, no pasa absolutamente nada y el cobro sigue su curso.
  if(typeof syncOrderStatusForPublic === 'function') syncOrderStatusForPublic(order);
  if(auto){
    renderTPV();
    showToast(t('msg.orderClosedPaidOnline'));
    return sale;
  }
  if(typeof openCashDrawerOnSale === 'function') openCashDrawerOnSale();
  renderTPV();
  openTicketDeliveryModal(sale.id);
  return sale;
}
// «Cerrar pedido (pagado online)»: no hay nada que cobrar, así que no se
// abre la ventana de cobro — se apunta la venta y listo.
function cerrarPedidoPagadoOnline(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order) return;
  const sale = finalizeCharge(orderId, {auto: true});
  if(sale && document.querySelector('.modal-overlay.active')) closeModal();
}

/* ------------------ Pestaña: dividir a partes iguales ------------------ */
function renderEqualSplitTab(order){
  if(!order.splitPayments || order.splitMode !== 'equal'){
    // Por defecto, tantas partes como comensales tiene la mesa (order.pax
    // ya incluye la suma si se han juntado dos mesas) — antes siempre
    // empezaba en 2 sin más, dando la falsa impresión de que juntar mesas
    // no sumaba los comensales. onfocus="this.select()" para que, al
    // tocar el campo en una tablet, el número de partida quede
    // seleccionado y el primer dígito que se escriba lo sustituya en vez
    // de añadirse detrás (p.ej. escribir "6" sobre un "2" sin seleccionar
    // antes daba "26", no "6" — parecía que el campo "no dejaba cambiarlo").
    const defaultN = Math.max(2, Math.min(20, order.pax || 2));
    return `
      <div class="field">
        <label>${t('label.howManySplitBill')}</label>
        <input type="number" id="split-equal-n" min="2" max="20" step="1" value="${defaultN}" onfocus="this.select()">
      </div>
    `;
  }
  return renderSplitPartsList(order);
}

function generateEqualSplit(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const n = Math.max(2, Math.min(20, parseInt(document.getElementById('split-equal-n').value) || 2));
  // Un descuento ya autorizado a la mesa (PIN + motivo) tiene que reflejarse
  // también al dividir cuenta — si no, cada comensal pagaría sobre el precio
  // lleno y el descuento desaparecería sin dejar rastro en lo cobrado.
  const descuentoPct = order.descuentoPct || 0;
  // ⚠️ Falta sumar propinaPagadaOnline: applyOnlinePrepaidToSplit() (justo
  // abajo) SÍ resta ese importe de lo ya pagado (vía orderAmountPaidOnline),
  // pero si aquí no se suma primero al total a repartir, esa propina online
  // desaparece de la cuenta — el ejemplo real: 100€ de comida, 30€ pagados
  // online, 5€ de propina online y 10€ de propina en caja: se cobraban 75€
  // más en vez de los 80€ que de verdad faltan (115€ de venta final − 35€ ya
  // pagados online). Mismo criterio que computeFinalTotal. Hallazgo de una
  // auditoría externa.
  // Misma fórmula que `finalizeSplitOrder` (subtotal − descuento redondeado): redondear `subtotal·(1−d)` daba 1 céntimo de más en 14 de 400 cuentas.
  const baseDividir = orderTotal(order);
  const total = roundMoney(roundMoney(baseDividir - roundMoney(baseDividir * descuentoPct / 100)) + (order.propina || 0) + (order.propinaPagadaOnline || 0));
  order.splitMode = 'equal';
  order.splitPayments = makeEqualParts(total, n).map((amount,i) => ({
    id: i+1, label: t('label.personN').replace('${n}', i+1), amount, paid:false, metodoPago:null
  }));
  applyOnlinePrepaidToSplit(order);
  saveDB();
  renderPaymentModal(orderId);
}

// La señal ya tributó el día que se cobró (ver ventasIvaGroups, js/hr.js):
// la venta final se lleva apuntado cuánto y cuándo, para descontar ESE IVA
// del mes de la cena en vez de pagarlo dos veces.
function estamparSenalEnVenta(order, sale){
  if(!(order.depositAmount > 0) || !order.reservationId) return;
  const r = (DB.reservations||[]).find(x => x.id === order.reservationId);
  sale.reservationId = order.reservationId;
  sale.senal = order.depositAmount;
  sale.senalPagoFecha = (r && r.depositPagoFecha) || null;
}
// Lo que ya se pagó online (señal de reserva, líneas/propina pagadas por
// móvil — ver orderAmountPaidOnline) no se les puede volver a cobrar a los
// comensales al dividir cuenta: sin esto, cada comensal pagaba sobre el
// importe COMPLETO de la mesa, cobrando dos veces esa parte ya pagada.
// Reparte la resta entre las partes en céntimos, proporcional a lo que ya
// le tocaba a cada una (método del resto mayor: no se pierde ni sobra
// ningún céntimo, y ninguna parte puede quedar negativa).
function applyOnlinePrepaidToSplit(order, suyoPagado){
  let paidOnline = orderAmountPaidOnline(order);
  if(paidOnline <= 0.001 || !order.splitPayments || !order.splitPayments.length) return;
  // Dividiendo por platos, lo que cada comensal ya pagó de LO SUYO se le descuenta a él. Antes se repartía entre todos: el que había pagado su plato desde el
  // móvil volvía a pagar una parte de los platos de los demás (25/12).
  if(Array.isArray(suyoPagado)) order.splitPayments.forEach((p, i) => {
    const suyo = Math.min(p.amount, roundMoney(suyoPagado[i] || 0), roundMoney(paidOnline));
    if(suyo > 0){ p.amount = roundMoney(p.amount - suyo); paidOnline = roundMoney(paidOnline - suyo); }
  });
  if(paidOnline <= 0.001) return;
  const totalCents = order.splitPayments.reduce((s,p) => s + Math.round(p.amount*100), 0);
  if(totalCents <= 0) return;
  const paidCents = Math.min(totalCents, Math.round(paidOnline*100));
  const targetCents = totalCents - paidCents;
  const raw = order.splitPayments.map(p => Math.round(p.amount*100) * targetCents / totalCents);
  const floors = raw.map(Math.floor);
  const used = floors.reduce((a,b)=>a+b,0);
  const remainder = targetCents - used;
  const byFrac = raw.map((v,i) => ({i, frac: v - floors[i]})).sort((a,b) => b.frac - a.frac);
  const finalCents = floors.slice();
  for(let k=0; k<remainder; k++) finalCents[byFrac[k % byFrac.length].i] += 1;
  order.splitPayments.forEach((p,i) => { p.amount = finalCents[i] / 100; });
}

// Reparte el total en `n` partes en céntimos, sin perder ni un céntimo por redondeo
function makeEqualParts(total, n){
  const totalCents = Math.round(total * 100);
  const base = Math.floor(totalCents / n);
  const remainder = totalCents - base * n;
  return Array.from({length:n}, (_,i) => (base + (i < remainder ? 1 : 0)) / 100);
}

/* ------------------ Pestaña: por comensal (platos, unidad a unidad) ------------------ */
function renderItemsSplitTab(order){
  if(!order.splitPayments || order.splitMode !== 'items'){
    const n = order.splitItemsN || 2;
    let assignments = order.itemAssignments;
    if(!assignments || assignments.length !== order.items.length || order.items.some((l,idx)=>!assignments[idx] || assignments[idx].length !== l.qty)){
      assignments = order.items.map(l => Array.from({length:l.qty}, ()=>1));
    }
    return `
      <div class="field">
        <label>${t('label.numDiners')}</label>
        <!-- onchange, NO oninput: con oninput se recalculaba en CADA tecla y,
             como el número de comensales se fuerza a un mínimo de 2, al
             escribir "10" el primer "1" se convertía en "2" al instante y ya
             no había forma de terminar de escribir el número — parecía que el
             campo estuviera bloqueado en 2. Con onchange se recalcula al
             salir del campo, cuando ya está escrito entero. El select() al
             enfocar hace que teclear sustituya el valor en vez de añadirse
             detrás (mismo comportamiento que el reparto a partes iguales). -->
        <input type="number" id="split-items-n" min="2" max="20" step="1" value="${n}" onfocus="this.select()" onchange="updateItemsSplitDiners(${order.id})">
      </div>
      <p style="font-size:13px;color:var(--muted);margin:0 0 8px">${t('label.assignUnitsHint')}</p>
      <div id="split-items-body" style="display:flex;flex-direction:column;gap:8px;margin-bottom:10px">
        ${order.items.map((line,idx) => `
          <div class="card card-compact">
            <div style="font-weight:700;margin-bottom:6px">${escapeHtml(line.name)} <span style="color:var(--muted);font-weight:400">(${fmtMoney(line.price)}/ud.)</span></div>
            <div style="display:flex;flex-wrap:wrap;gap:8px">
              ${Array.from({length:line.qty}, (_,u) => `
                <div style="display:flex;align-items:center;gap:4px">
                  <span style="font-size:11px;color:var(--muted)">${t('label.unitN').replace('${n}', u+1)}</span>
                  <select id="split-item-assign-${idx}-${u}" data-idx="${idx}" data-unit="${u}">
                    ${Array.from({length:n}, (_,i)=>i+1).map(p => `<option value="${p}"${assignments[idx][u]===p?' selected':''}>${t('label.dinerN').replace('${n}', p)}</option>`).join('')}
                  </select>
                </div>
              `).join('')}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }
  return renderSplitPartsList(order);
}

// Cuando cambia el nº de comensales, regenera las opciones de los desplegables
// conservando la asignación de cada unidad siempre que siga siendo válida.
function updateItemsSplitDiners(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const n = Math.max(2, Math.min(20, parseInt(document.getElementById('split-items-n').value) || 2));
  order.itemAssignments = order.items.map((line,idx) => Array.from({length:line.qty}, (_,u) => {
    const sel = document.getElementById(`split-item-assign-${idx}-${u}`);
    const current = sel ? parseInt(sel.value) : 1;
    return Math.min(current || 1, n);
  }));
  order.splitItemsN = n;
  saveDB();
  renderPaymentModal(orderId);
}

// GG-066: redondear cada parte por separado hacía que lo cobrado y el total de la venta difirieran un céntimo o más (3 × 1,05 € con 10 % de
// descuento: 3 × 0,95 = 2,85 frente a 2,835 → 2,83). Se redondea el TOTAL una vez y los céntimos se reparten por mayor resto: la suma de las
// partes es SIEMPRE el total. Las partes llegan con el importe sin redondear.
function repartirEnCentimos(partes, totalVenta){
  if(!partes || !partes.length) return;
  const crudos = partes.map(p => Math.max(0, p.amount) * 100);
  const suma = crudos.reduce((a, b) => a + b, 0);
  // El objetivo es el total de la venta tal como lo calcula computeFinalTotal; si no cuadra con la suma (±2 cént.), manda la suma redondeada.
  const objetivo = (typeof totalVenta === 'number' && Math.abs(totalVenta * 100 - suma) <= 2) ? Math.round(totalVenta * 100) : Math.round(suma + 1e-9);
  const base = crudos.map(c => Math.floor(c + 1e-9));
  let resto = objetivo - base.reduce((a, b) => a + b, 0);
  const orden = crudos.map((c, i) => ({i, f: c - Math.floor(c + 1e-9)})).sort((x, y) => y.f - x.f || x.i - y.i);
  for(let k = 0; resto > 0 && orden.length; k = (k + 1) % orden.length, resto--) base[orden[k].i]++;
  partes.forEach((p, i) => { p.amount = base[i] / 100; });
}

function generateItemsSplit(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const n = Math.max(2, Math.min(20, parseInt(document.getElementById('split-items-n').value) || 2));
  const assignments = order.items.map((line,idx) => Array.from({length:line.qty}, (_,u) => {
    const sel = document.getElementById(`split-item-assign-${idx}-${u}`);
    return Math.min(Math.max(1, sel ? parseInt(sel.value) : 1), n);
  }));
  order.itemAssignments = assignments;
  order.splitItemsN = n;
  order.splitMode = 'items';
  // El coste de envío es un gasto del pedido entero, no de ningún plato
  // concreto: antes no se repartía entre los comensales, así que lo cobrado
  // sumaba menos que orderTotal() (lo que se imprime en ticket/factura) y
  // faltaba dinero en caja. Se reparte en céntimos enteros a partes iguales,
  // dando 1 céntimo extra a los primeros comensales hasta agotar el resto
  // (en vez de metérselo todo al último), para que ningún comensal pueda
  // acabar con un importe NEGATIVO cuando costeEnvio/n no es exacto.
  const costeEnvio = order.costeEnvio || 0;
  const costeEnvioCents = Math.round(costeEnvio * 100);
  const envioBaseCents = Math.floor(costeEnvioCents / n);
  const envioRestoCents = costeEnvioCents - envioBaseCents * n;
  // Igual que en el reparto a partes iguales: un descuento ya autorizado a la
  // mesa se aplica a partes iguales sobre cada comensal (no tiene sentido
  // repartirlo por plato), y la propina se reparte también a partes iguales.
  const descuentoPct = order.descuentoPct || 0;
  // Mismo motivo que en generateEqualSplit: sin sumar propinaPagadaOnline
  // aquí, applyOnlinePrepaidToSplit (al final de esta función) resta ese
  // importe de un total que nunca lo incluyó, y la propina ya pagada por
  // móvil desaparece de la cuenta en vez de descontarse de lo que queda por
  // cobrar. Hallazgo de una auditoría externa.
  const propina = (order.propina || 0) + (order.propinaPagadaOnline || 0);
  const propinaCents = Math.round(propina * 100);
  const propinaBaseCents = Math.floor(propinaCents / n);
  const propinaRestoCents = propinaCents - propinaBaseCents * n;
  order.splitPayments = Array.from({length:n}, (_,i) => {
    const personIdx = i+1;
    let amount = 0;
    const itemNames = [];
    order.items.forEach((line, idx) => {
      const units = assignments[idx].filter(p=>p===personIdx).length;
      if(units > 0){
        amount += line.price * units;
        itemNames.push(units === line.qty ? line.name : `${units} x ${line.name}`);
      }
    });
    if(costeEnvio > 0){
      const envioAsignadoCents = envioBaseCents + (personIdx <= envioRestoCents ? 1 : 0);
      const envioAsignado = envioAsignadoCents / 100;
      amount += envioAsignado;
      itemNames.push(`${t('label.deliveryCost')}: ${fmtMoney(envioAsignado)}`);
    }
    if(descuentoPct > 0) amount = amount * (1 - descuentoPct/100);
    if(propina > 0){
      const propinaAsignadoCents = propinaBaseCents + (personIdx <= propinaRestoCents ? 1 : 0);
      amount += propinaAsignadoCents / 100;
    }
    return {
      id: personIdx, label: t('label.dinerN').replace('${n}', personIdx), amount,
      itemNames, paid:false, metodoPago:null
    };
  });
  { const base = orderTotal(order); repartirEnCentimos(order.splitPayments, roundMoney(base - roundMoney(base * descuentoPct / 100)) + propina); }
  applyOnlinePrepaidToSplit(order, order.splitPayments.map(p => order.items.reduce((s, line, idx) => s + (line.pagadoOnline ? line.price * assignments[idx].filter(x => x === p.id).length : 0), 0)));
  saveDB();
  renderPaymentModal(orderId);
}

/* ------------------ Lista de partes y cobro individual ------------------ */
function renderSplitPartsList(order){
  return `
    <div class="table-wrap" style="margin-bottom:10px">
      <table>
        <thead><tr><th>${t('label.whoPays')}</th><th>${t('label.amount')}</th><th>${t('label.status')}</th><th></th></tr></thead>
        <tbody>
          ${order.splitPayments.map(p => `
            <tr>
              <td>${escapeHtml(p.label)}${p.itemNames && p.itemNames.length ? `<div style="font-size:12px;color:var(--muted)">${escapeHtml(p.itemNames.join(', '))}</div>` : ''}</td>
              <td>${fmtMoney(p.amount)}</td>
              <td>${p.paid ? `<span class="badge badge-green"><i class="ti ti-check"></i> ${t('common.paid')}${p.metodoPago ? ' · '+escapeHtml(p.metodoPago) : ''}</span>` : `<span class="badge">${t('common.pending')}</span>`}</td>
              <td>${p.paid ? '' : `<button class="btn btn-primary" onclick="openSplitPartPayment(${order.id}, ${p.id})"><i class="ti ti-cash"></i> ${t('btn.charge')}</button>`}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;
}

function cancelSplit(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  // Si ya se ha cobrado alguna parte, no se puede cancelar la división: se
  // perdería el rastro de ese dinero ya cobrado sin dejar ningún registro.
  // Hay que terminar de cobrar las partes que quedan pendientes.
  if(order.splitPayments && order.splitPayments.some(p=>p.paid)){
    showToast(t('msg.cannotCancelSplitPaid'));
    return;
  }
  delete order.splitMode;
  delete order.splitPayments;
  delete order.itemAssignments;
  delete order.splitItemsN;
  saveDB();
  paymentTab = 'full';
  renderPaymentModal(orderId);
}

function openSplitPartPayment(orderId, partId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const part = order.splitPayments.find(p=>p.id===partId);
  if(!part) return;
  // Con un vale regalo aplicado a esta parte (8/11), lo que se cobra en caja es el RESTO.
  const resto = splitParteRestante(part);
  const valeAp = part.valeId ? valesLista().find(x => x.id === part.valeId) : null;
  const valeHtml = (valeAp && part.valeImporte > 0)
    ? `<div class="pm-vale-ap"><i class="ti ti-gift-card"></i><span><b>${escapeHtml(gl({es:'Vale regalo', ca:'Val regal', en:'Gift voucher'}))} ${escapeHtml(valeAp.code)}</b> · −${fmtMoney(part.valeImporte)}</span><button type="button" class="btn btn-sm btn-fino" onclick="quitarValeEnParte(${order.id}, ${part.id})">${escapeHtml(t('common.remove'))}</button></div>`
    : `<div class="field"><label for="split-part-vale">${escapeHtml(gl({es:'Vale regalo (código)', ca:'Val regal (codi)', en:'Gift voucher (code)'}))}</label><div style="display:flex;gap:6px"><input type="text" id="split-part-vale" autocomplete="off" autocapitalize="characters" maxlength="24" placeholder="${escapeHtml(gl({es:'Escribe el código del vale', ca:'Escriu el codi del val', en:'Type the voucher code'}))}" style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();aplicarValeEnParte(${order.id}, ${part.id})}"><button type="button" class="btn btn-sm" onclick="aplicarValeEnParte(${order.id}, ${part.id})">${escapeHtml(gl({es:'Aplicar', ca:'Aplicar', en:'Apply'}))}</button></div></div>`;
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-cash"></i> ${t('btn.charge')} — ${escapeHtml(part.label)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="kpi" style="margin-bottom:12px">
      <div class="label">${t('label.amount')}</div>
      <div class="value" id="split-part-resto">${fmtMoney(resto)}</div>
    </div>
    ${valeHtml}
    <div class="field">
      <label>${t('label.paymentMethod')}</label>
      <select id="split-part-method" onchange="toggleSplitPartCash(${resto})" ${resto <= 0.001 ? 'disabled' : ''}>
        ${SELECTABLE_PAYMENT_METHODS.map(m=>`<option value="${m}">${paymentMethodTpvLabel(m)}</option>`).join('')}
      </select>
    </div>
    <div class="field" id="split-part-cash-field">
      <label>${t('label.amountGiven')}</label>
      <input type="number" id="split-part-cash" step="0.01" min="0" value="${resto.toFixed(2)}" oninput="updateSplitPartChange(${resto})">
    </div>
    <div class="kpi" id="split-part-change-kpi" style="margin-bottom:12px">
      <div class="label">${t('label.change')}</div>
      <div class="value" id="split-part-change">${fmtMoney(0)}</div>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderPaymentModal(${order.id})">${t("common.back")}</button>
      <button class="btn btn-primary" onclick="confirmSplitPartPayment(${order.id}, ${part.id})"><i class="ti ti-check"></i> ${t('btn.confirmCharge')}</button>
    </div>
  `);
}

function splitParteRestante(part){ return Math.max(0, roundMoney(part.amount - (part.valeImporte || 0))); }
// Lo que el resto de partes de ESTA cuenta ya tienen reservado de un mismo vale (no se gasta hasta cobrar la cuenta entera).
function valeReservadoEnSplit(order, valeId, exceptPartId){
  return (order.splitPayments || []).filter(p => p.id !== exceptPartId && p.valeId === valeId).reduce((s, p) => s + (p.valeImporte || 0), 0);
}
function aplicarValeEnParte(orderId, partId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const part = order && (order.splitPayments || []).find(p => p.id === partId);
  const el = document.getElementById('split-part-vale');
  if(!part || !el) return;
  const v = valeBuscarPorCodigo(el.value);
  const error = valeErrorCobro(v);
  if(error) return showToast(error);
  const libre = roundMoney(valeSaldo(v) - valeReservadoEnSplit(order, v.id, part.id));
  const aplica = Math.min(libre, part.amount);
  if(!(aplica > 0)) return showToast(gl({es:'Ese vale ya está repartido entre las otras partes.', ca:'Aquest val ja està repartit entre les altres parts.', en:'That voucher is already used up by the other parts.'}));
  part.valeId = v.id; part.valeImporte = roundMoney(aplica);
  saveDB(); openSplitPartPayment(orderId, partId);
}
function quitarValeEnParte(orderId, partId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const part = order && (order.splitPayments || []).find(p => p.id === partId);
  if(!part) return;
  delete part.valeId; delete part.valeImporte; saveDB(); openSplitPartPayment(orderId, partId);
}
function toggleSplitPartCash(amount){
  const method = document.getElementById('split-part-method').value;
  const isCash = method === 'Efectivo';
  document.getElementById('split-part-cash-field').style.display = isCash ? '' : 'none';
  document.getElementById('split-part-change-kpi').style.display = isCash ? '' : 'none';
}

function updateSplitPartChange(amount){
  const cash = parseFloat(document.getElementById('split-part-cash').value) || 0;
  document.getElementById('split-part-change').textContent = fmtMoney(Math.max(0, roundMoney(cash - amount)));
}

function confirmSplitPartPayment(orderId, partId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const part = order.splitPayments.find(p=>p.id===partId);
  if(!part) return;
  const resto = splitParteRestante(part);
  const metodoParte = resto <= 0.001 ? 'Vale' : document.getElementById('split-part-method').value;
  if(metodoParte === 'Efectivo'){
    const dado = parseFloat(document.getElementById('split-part-cash').value) || 0;
    if(dado + 0.01 < resto){ showToast(t('msg.cashGivenInsufficient')); return; }
  }
  part.paid = true;
  part.metodoPago = metodoParte;
  saveDB();
  // Cada parte de una cuenta dividida es un cobro real por sí mismo (el
  // comensal entrega su dinero ahí), así que el cajón se abre en cada una.
  // A propósito NO se abre además en finalizeSplitOrder: ese cierre ocurre
  // justo después de pagarse la última parte y abriría el cajón dos veces
  // seguidas sin motivo.
  if(typeof openCashDrawerOnSale === 'function') openCashDrawerOnSale();
  showToast(escapeHtml(part.label) + ': ' + t('title.chargeRegistered'));
  renderPaymentModal(orderId);
}

function finalizeSplitOrder(orderId){
  { const _o = DB.tpvOrders.find(o => o.id === orderId); if(_o) tpvNxMMaterializar(_o); }   // 2×1 (idempotente)
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.items.length || !order.splitPayments || !order.splitPayments.every(p=>p.paid)) return;
  // Misma guarda de re-entrada que finalizeCharge: un doble tap en "Finalizar
  // cobro" antes de que el modal de ticket sustituya el botón repetiría
  // discountStockForOrder() y añadiría una venta duplicada en DB.sales.
  if(order.status === 'pagada') return;
  const subtotal = orderTotal(order);
  const descuentoPct = order.descuentoPct || 0;
  const descuentoImporte = roundMoney(subtotal * descuentoPct / 100);
  // La propina real de la venta es la de caja (repartida en las partes) +
  // la ya pagada online (order.propinaPagadaOnline) — igual que en
  // finalizeCharge. Antes se perdía la propina online al dividir cuenta,
  // porque aquí solo se sumaba order.propina.
  const propina = roundMoney((order.propina || 0) + (order.propinaPagadaOnline || 0));
  const amountPaidOnline = orderAmountPaidOnline(order);
  // El total FISCAL de la venta es el de toda la cuenta (comida + propina),
  // igual que en finalizeCharge — no solo la suma de las partes que se han
  // cobrado ahora en caja, que ya excluye lo pagado online por adelantado
  // (señal de reserva, líneas pagadas por móvil): generateEqualSplit/
  // generateItemsSplit reparten precisamente ESE importe menor entre los
  // comensales para que nadie pague dos veces lo ya cobrado online.
  const total = roundMoney(subtotal - descuentoImporte + propina);
  const collected = roundMoney(order.splitPayments.reduce((s,p)=>s+p.amount,0));
  // P1 (tanda 2, dinero): lo cobrado en las partes + lo ya pagado online TIENE que ser el total de la venta. Antes `collected` se calculaba y no se
  // comparaba con nada: una línea tocada tras repartir daba una venta de 80 € con 60 € cobrados. Si no cuadra al céntimo (±0,05), no se cierra.
  // (Un pago online MAYOR que la cuenta, tras anular líneas, no se cobra en caja —collected 0— y no se bloquea: es el caso del «Pagos sin pedido».)
  const difCobro = roundMoney(collected + amountPaidOnline - total);
  if(Math.abs(difCobro) > 0.05 && !(difCobro > 0 && collected <= 0.05)){
    showToast(gl({
      es: `Lo cobrado en las partes (${fmtMoney(roundMoney(collected + amountPaidOnline))}) no coincide con el total de la cuenta (${fmtMoney(total)}). No se cierra para no registrar una venta que no cuadra: no cambies platos, descuento ni propina de esta cuenta; si ya se tocó algo, avisa al propietario.`,
      ca: `El cobrat a les parts (${fmtMoney(roundMoney(collected + amountPaidOnline))}) no coincideix amb el total del compte (${fmtMoney(total)}). No es tanca per no registrar una venda que no quadra: no canviïs plats, descompte ni propina d'aquest compte; si ja s'ha tocat alguna cosa, avisa el propietari.`,
      en: `What was charged in the parts (${fmtMoney(roundMoney(collected + amountPaidOnline))}) does not match the bill total (${fmtMoney(total)}). It is not closed so a sale that does not add up is not recorded: do not change dishes, discount or tip on this bill; if something was already changed, tell the owner.`
    }));
    return;
  }
  // P2 (tanda 2, dinero): el vale solo se gasta al cerrar la cuenta entera, así que entre «reservar» en una parte y este momento OTRA cuenta (o un canje a mano)
  // ha podido gastarlo. Se revalida el saldo vivo AHORA, antes de apuntar nada: si no llega, no se cierra, se suelta el vale de las partes afectadas
  // (que vuelven a quedar por cobrar) y se avisa. Así un mismo vale no se gasta dos veces.
  {
    const reservado = {};
    order.splitPayments.forEach(p => { if(p.valeId && p.valeImporte > 0) reservado[p.valeId] = (reservado[p.valeId] || 0) + p.valeImporte; });
    const malos = Object.keys(reservado).filter(id => {
      const v = (typeof valesLista === 'function' ? valesLista() : []).find(x => String(x.id) === String(id));
      return !v || valeErrorCobro(v) || reservado[id] > valeSaldo(v) + 0.005;
    });
    if(malos.length){
      order.splitPayments.forEach(p => { if(p.valeId && malos.includes(String(p.valeId))){ delete p.valeId; delete p.valeImporte; p.paid = false; p.metodoPago = null; } });
      saveDB();
      showToast(gl({
        es: 'Un vale regalo de esta cuenta ya no tiene saldo suficiente (se ha usado en otra cuenta o se ha canjeado a mano). Se ha quitado de las partes afectadas: vuelve a cobrarlas. La cuenta no se ha cerrado.',
        ca: 'Un val regal d\'aquest compte ja no té prou saldo (s\'ha fet servir en un altre compte o s\'ha bescanviat a mà). S\'ha tret de les parts afectades: torna a cobrar-les. El compte no s\'ha tancat.',
        en: 'A gift voucher on this bill no longer has enough balance (used on another bill or redeemed by hand). It was removed from the affected parts: charge them again. The bill was not closed.'
      }));
      try{ renderPaymentModal(orderId); }catch(e){}
      return;
    }
  }
  discountStockForOrder(order);
  // Una parte pagada en parte con vale regalo se anota en DOS patas (lo de caja y lo del vale), igual que en la cuenta completa.
  const pagos = [];
  order.splitPayments.forEach(p => {
    const vale = p.valeImporte > 0 ? p.valeImporte : 0;
    const caja = roundMoney(p.amount - vale);
    if(caja > 0.001 || !vale) pagos.push({label: p.label, amount: caja > 0.001 ? caja : p.amount, metodoPago: p.metodoPago});
    if(vale) pagos.push({label: p.label + ' · ' + gl({es:'Vale regalo', ca:'Val regal', en:'Gift voucher'}), amount: vale, metodoPago: 'Vale'});
  });
  if(amountPaidOnline > 0){
    // Mismo desglose que finalizeCharge: separa la señal de reserva del
    // resto de lo ya pagado por móvil, para que quede constancia exacta de
    // dónde viene cada parte del total.
    const depositPart = Math.min(order.depositAmount||0, amountPaidOnline);
    const onlinePart = roundMoney(amountPaidOnline - depositPart);
    if(onlinePart > 0.001) pagos.push({label: t('label.paidOnlinePartialShort'), amount: onlinePart, metodoPago: 'Online'});
    if(depositPart > 0.001) pagos.push({label: t('label.depositAlreadyPaid'), amount: depositPart, metodoPago: 'Online'});
  }
  const metodos = [...new Set(order.splitPayments.map(p=>p.metodoPago))];
  // Igual que en finalizeCharge: si el pedido ya venía pagado online para
  // otro día y en caja no se ha cobrado nada nuevo ahora (collected==0), la
  // venta se fecha el día real del cobro (pagoFecha), no hoy. Si sí se ha
  // cobrado algo ahora en caja (lo normal al dividir cuenta), la fecha es
  // hoy, para que ese dinero nuevo cuadre en el arqueo de hoy.
  const saleDate = (order.pagado && order.pagoFecha && collected <= 0.001) ? diaLocalDe(order.pagoFecha) : todayStr();
  // Mismo motivo que en finalizeCharge: id determinista a partir del
  // pedido, no aleatorio, para que dos dispositivos cobrando la misma
  // mesa dividida casi a la vez no dupliquen la venta al fusionarse.
  const sale = {
    id: order.id, date: saleDate, createdAt: new Date().toISOString(), total, subtotal,
    descuentoPct, descuentoImporte, descuentoMotivo: order.descuentoMotivo||'', descuentoResponsableNombre: order.descuentoResponsableNombre||'', propina,
    tableId: order.tableId, pax: order.pax||null, tipo: order.tipo||'mesa', express: order.express||false,
    clienteNombre: order.clienteNombre||'', clientId: order.clientId||null, camareroId: order.camareroId||null,
    metodoPago: metodos.length===1?metodos[0]:'Dividido',
    pagos, items: buildSaleItemsForOrder(order), tiempos: (typeof entTiemposDeOrder === 'function' ? entTiemposDeOrder(order) : null) || undefined, origenCaptacion: order.origenCaptacion || undefined
  };
  estamparSenalEnVenta(order, sale);
  // Los vales solo se gastan ahora, al cerrar la cuenta entera (si se cancela el reparto no se ha tocado ninguno).
  const porVale = {};
  order.splitPayments.forEach(p => { if(p.valeId && p.valeImporte > 0) porVale[p.valeId] = (porVale[p.valeId] || 0) + p.valeImporte; });
  const ids = Object.keys(porVale);
  if(ids.length && typeof canjearValeEnCobro === 'function'){
    ids.forEach(id => canjearValeEnCobro(parseInt(id, 10), roundMoney(porVale[id]), sale));
    sale.valeId = parseInt(ids[0], 10); sale.valeImporte = roundMoney(ids.reduce((s, id) => s + porVale[id], 0));
    sale.valesUsados = ids.map(id => ({valeId: parseInt(id, 10), importe: roundMoney(porVale[id])}));
  }
  numerarTicket(sale);
  applyDeliveryCommission(order, sale);
  DB.sales.push(sale);
  enqueueVerifactuSubmission(sale);
  if(order.clientId) registerClientVisit(order.clientId);
  order.status = 'pagada';
  order.closedAt = new Date().toISOString();
  delete order.splitMode;
  delete order.splitPayments;
  delete order.itemAssignments;
  delete order.splitItemsN;
  saveDB();
  renderTPV();
  openTicketDeliveryModal(sale.id);
}

// Comprueba si vender UNA unidad más de este plato dejaría algún ingrediente
// (o elaboración base que use) por debajo de lo que hace falta, con el stock
// que hay AHORA MISMO (el descuento real no ocurre hasta cobrar, en
// discountStockForOrder — este chequeo es solo un aviso anticipado al añadir
// el plato a la comanda). No bloquea la venta: puede que se sirva igual con
// lo que quede y se reponga después, pero al menos quien cobra se entera.
function recipeStockShortageWarning(recipeId){
  const r = getRecipe(recipeId);
  if(!r) return null;
  const short = [];
  (r.ingredients||[]).forEach(line => {
    const need = mermaBruto(line);
    if(line.type === 'base'){
      const elab = (DB.elaboraciones||[]).find(e => e.recipeId === line.baseRecipeId);
      if(elab && (elab.qty||0) < need) short.push(elab.name);
      return;
    }
    const ing = getIngredient(line.ingredientId);
    if(!ing || ing.activo === false) return; // descatalogado: ya no se repone, no tiene sentido avisar
    const s = getStockEntry(line.ingredientId);
    if((s.qty||0) < need) short.push(ing.name);
  });
  return short.length ? short : null;
}
// Avisa (toast, no bloqueante) si el plato recién añadido/incrementado deja
// algún ingrediente por debajo de lo necesario.
function warnIfRecipeStockShort(recipeId){
  if(!recipeId) return;
  const short = recipeStockShortageWarning(recipeId);
  if(short) showToast(t('msg.lowStockForDish').replace('${items}', short.slice(0,3).join(', ') + (short.length>3?'…':'')));
}

function discountStockForOrder(order){
  order.items.forEach(line => {
    // Una opción de menú puede llevar un plato de Carta con raciones
    // limitadas en vez de una receta (p.ej. una bebida gestionada por stock
    // directo, sel.platoId) — sin esto, elegirla dentro de un menú nunca
    // descontaba su ración, dejando su contador de disponibilidad por
    // encima de lo real.
    if(Array.isArray(line.menuSelections)){
      line.menuSelections.forEach(sel => {
        if(sel.platoId == null) return;
        const p = findCartaPlatoById(sel.platoId);
        if(p && p.stock != null){
          p.stock = Math.max(0, p.stock - (line.qty||0));
          if(p.stock === 0) p.disponible = false;
        }
      });
    }
    // Una línea normal descuenta su propia receta; un menú sin desglosar
    // descuenta las recetas de cada opción elegida (menuSelections).
    const recetas = [];
    if(line.recipeId) recetas.push(line.recipeId);
    else if(Array.isArray(line.menuSelections)) line.menuSelections.forEach(sel => { if(sel.recipeId) recetas.push(sel.recipeId); });
    recetas.forEach(recipeId => {
      const r = getRecipe(recipeId);
      if(!r) return;
      (r.ingredients||[]).forEach(ri => {
        // Igual que en el coste (recipeIngredientCost) y en el aviso de stock
        // corto (recipeStockShortageWarning): la merma (%) es lo que de
        // verdad se gasta al elaborar, no solo lo que queda en el plato —
        // antes se descontaba sin merma, así que el inventario se quedaba
        // sistemáticamente por encima del consumo real declarado en el
        // escandallo, tanto más cuanta más merma tuviera la receta.
        const bruto = mermaBruto(ri) * line.qty;
        if(ri.type === 'base'){
          // La línea usa una elaboración base (almíbar, caldo...) como ingrediente:
          // esa elaboración tiene su propio stock (DB.elaboraciones), no Mega Lista.
          const elab = (DB.elaboraciones||[]).find(e => e.recipeId === ri.baseRecipeId);
          if(elab) elab.qty = Math.max(0, (elab.qty||0) - bruto);
          return;
        }
        const s = getStockEntry(ri.ingredientId);
        s.qty = Math.max(0, s.qty - bruto);
      });
    });
  });
}

// Si el pedido es de delivery y ha llegado a través de una app (Glovo, Uber Eats...)
// calcula y guarda en la venta la comisión que esa app cobra (comisión% + IVA sobre la
// comisión), para que se descuente automáticamente como gasto en Gestión Económica.
function applyDeliveryCommission(order, sale){
  if(order.tipo !== 'delivery' || !order.plataformaId) return;
  const plat = (DB.business.deliveryPlatforms||[]).find(p => p.id === order.plataformaId);
  if(!plat) return;
  const comisionPct = parseFloat(plat.comisionPct) || 0;
  // Plataforma que factura desde otro país de la UE (Uber Eats lo hace
  // desde Países Bajos): su factura llega SIN IVA español y es el negocio
  // quien lo autoliquida — inversión del sujeto pasivo (art. 84.Uno.2º
  // LIVA). La comisión es solo la base; el IVA se devenga y se deduce a la
  // vez en el 303 (lo enseña el resumen del año).
  const ivaPct = plat.isp ? 0 : (parseFloat(plat.ivaPct) || 0);
  // Algunas plataformas (acuerdo comercial habitual con Glovo/Uber Eats)
  // cobran su % de comisión solo sobre la comanda, no sobre el gasto de
  // envío — antes esto no se podía distinguir y siempre se calculaba sobre
  // sale.total completo (comanda + envío), sobrestimando la comisión real
  // en negocios con ese tipo de acuerdo.
  const comisionSobreEnvio = plat.comisionSobreEnvio !== false;
  // La propina NUNCA cuenta para la comisión de la plataforma: es dinero
  // para el repartidor o el negocio, no facturación sobre la que Glovo/Uber
  // Eats cobre su porcentaje. sale.total la incluye (ver computeFinalTotal),
  // así que hay que restarla igual que ya se resta el envío.
  const baseComision = Math.max(0, sale.total - sale.propina - (comisionSobreEnvio ? 0 : (order.costeEnvio || 0)));
  const comision = baseComision * (comisionPct/100) * (1 + ivaPct/100);
  sale.plataforma = {id: plat.id, nombre: plat.nombre, comisionPct, ivaPct, comisionSobreEnvio, isp: !!plat.isp, facturaReal: !!plat.facturaReal};
  sale.comisionPlataforma = Math.round(comision * 100) / 100;
}

/* ------------------ Transferir / fusionar mesas ------------------ */
function openTableTransferModal(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !order.tableId) return;
  const freeTables = DB.tables.filter(t => t.id !== order.tableId && !getOpenOrderForTable(t.id));
  const occupiedTables = DB.tables.filter(t => t.id !== order.tableId && getOpenOrderForTable(t.id));
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-transfer"></i> ${t('title.transferTable')}</h3>
      <button class="modal-close" onclick="renderTableOrderModal(${orderId})">&times;</button>
    </div>
    <div class="field">
      <label>${t('label.moveToFreeTable')}</label>
      <select id="transfer-table-sel">
        <option value="">—</option>
        ${freeTables.map(tb => `<option value="${tb.id}">${escapeHtml(mesaNombreClaro(tb))}</option>`).join('')}
      </select>
    </div>
    <div style="margin-bottom:16px">
      <button class="btn btn-primary" onclick="confirmTransferTable(${orderId})" ${!freeTables.length?'disabled':''}><i class="ti ti-check"></i> ${t('btn.moveOrder')}</button>
    </div>
    <hr style="border:none;border-top:1px solid var(--border);margin:0 0 16px">
    <div class="field">
      <label>${t('label.mergeIntoOccupiedTable')}</label>
      <select id="merge-table-sel">
        <option value="">—</option>
        ${occupiedTables.map(tb => { const o = getOpenOrderForTable(tb.id); return `<option value="${tb.id}">${escapeHtml(mesaNombreClaro(tb))} (${fmtMoney(orderTotal(o))})</option>`; }).join('')}
      </select>
      <small style="color:var(--muted)">${t('msg.mergeTableDesc')}</small>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="renderTableOrderModal(${orderId})">${t('common.cancel')}</button>
      <button class="btn btn-danger" onclick="confirmMergeTable(${orderId})" ${!occupiedTables.length?'disabled':''}><i class="ti ti-arrows-join"></i> ${t('btn.mergeOrders')}</button>
    </div>
  `);
}
function confirmTransferTable(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const sel = document.getElementById('transfer-table-sel');
  const newTableId = parseInt(sel.value);
  if(!newTableId){ showToast(t('msg.selectTable')); return; }
  if(getOpenOrderForTable(newTableId)){ showToast(t('msg.tableBusy')); return; }
  const mesaAntes = DB.tables.find(t2 => t2.id === order.tableId);
  const mesaAhora = DB.tables.find(t2 => t2.id === newTableId);
  order.tableId = newTableId;
  // Cocina tiene el vale en marcha con el nombre de la mesa antigua: se lo dejamos escrito en el propio vale («antes: Mesa 4»)
  // y se avisa por el chat de Sala, para que nadie lleve el plato a una mesa vacía (7/11).
  if(mesaAntes && (order.items || []).some(l => l.estado)){
    order.mesaAnterior = mesaAntes.name; order.mesaCambiadaAt = new Date().toISOString();
    try{
      if(Array.isArray(DB.chatMessages)){
        const authorId = getChatAuthor();
        DB.chatMessages.push({id: genId(), channel: 'sala', authorId, authorName: getChatAuthorName(authorId),
          text: `🔁 ${mesaAntes.name} → ${mesaAhora ? mesaAhora.name : ''}`, ts: new Date().toISOString(), urgent: false});
      }
    }catch(e){}
  }
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  renderTableOrderModal(orderId);
  showToast(t('msg.tableTransferred'));
}
async function confirmMergeTable(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  const sel = document.getElementById('merge-table-sel');
  const targetTableId = parseInt(sel.value);
  if(!targetTableId){ showToast(t('msg.selectTable')); return; }
  const targetOrder = getOpenOrderForTable(targetTableId);
  if(!targetOrder) return;
  // Si cualquiera de las dos mesas tiene una división de cuenta con partes ya
  // cobradas, no se fusiona: se perdería el rastro de ese dinero, igual que
  // ya se bloquea al cancelar una división con pagos hechos.
  const hasPaidSplit = o => o.splitPayments && o.splitPayments.some(p => p.paid);
  if(hasPaidSplit(order) || hasPaidSplit(targetOrder)){
    showToast(t('msg.cannotMergeSplitPaid'));
    return;
  }
  if(!(await confirmModal(t('msg.confirmMergeTables')))) return;
  // Se guarda el nombre de la mesa que se suma, para poder mostrar
  // "Mesa 3 + Mesa 4" en vez de perder esa identidad tras la fusión.
  const fromTableForMerge = DB.tables.find(t2 => t2.id === order.tableId);
  targetOrder.mergedTableNames = [...(targetOrder.mergedTableNames||[]), ...(fromTableForMerge?[fromTableForMerge.name]:[]), ...(order.mergedTableNames||[])];
  // Los vales de la mesa que desaparece se renumeran DETRÁS de los de la mesa destino: si los dos eran «vale 1», cocina los
  // veía como UN solo ticket mezclando dos mesas (7/11).
  const valeBase = targetOrder.valeActual || 1;
  const valeMaxOrigen = Math.max(order.valeActual || 1, ...(order.items || []).map(l => l.vale || 1));
  order.items.forEach(l => { l.vale = (l.vale || 1) + valeBase; });
  targetOrder.valeActual = valeBase + valeMaxOrigen;
  targetOrder.items.push(...order.items);
  // Alérgenos avisados en la mesa que desaparece: no se pierden, se suman a los de la destino.
  if(order.tableAllergenList || targetOrder.tableAllergenList || order.tableAllergens || targetOrder.tableAllergens){
    const lista = new Set([...(targetOrder.tableAllergenList || []), ...(order.tableAllergenList || [])]);
    const notas = [targetOrder.tableAllergenNote || (!targetOrder.tableAllergenList ? targetOrder.tableAllergens : ''), order.tableAllergenNote || (!order.tableAllergenList ? order.tableAllergens : '')].filter(Boolean);
    targetOrder.tableAllergenList = [...lista];
    targetOrder.tableAllergenNote = [...new Set(notas)].join(', ');
    targetOrder.tableAllergens = tableAllergensTexto(targetOrder);
  }
  if(!targetOrder.clientId && order.clientId){ targetOrder.clientId = order.clientId; targetOrder.clienteNombre = targetOrder.clienteNombre || order.clienteNombre; }
  if(!targetOrder.reservationId && order.reservationId) targetOrder.reservationId = order.reservationId;
  if(Array.isArray(order.incidencias) && order.incidencias.length) targetOrder.incidencias = [...(targetOrder.incidencias || []), ...order.incidencias];
  if(!targetOrder.recibidoEnCocinaAt && order.recibidoEnCocinaAt) targetOrder.recibidoEnCocinaAt = order.recibidoEnCocinaAt;
  targetOrder.propinaPagadaOnline = roundMoney((targetOrder.propinaPagadaOnline || 0) + (order.propinaPagadaOnline || 0));
  // El dinero que la mesa que desaparece YA había puesto —la señal de su reserva y lo pagado por el QR— viene con ella: se perdía, y se le cobraba otra vez (25/12).
  if(order.depositAmount > 0) targetOrder.depositAmount = roundMoney((targetOrder.depositAmount || 0) + order.depositAmount);
  ['pagosMesaQr', 'pagosMesaQrPendientes'].forEach(k => { if(Array.isArray(order[k]) && order[k].length) targetOrder[k] = [...(targetOrder[k] || []), ...order[k]]; });
  if(order.grupo) targetOrder.grupo = true;
  // Un reparto de cuenta generado (sin ninguna parte cobrada) quedaría con importes de antes de la fusión: se descarta.
  delete targetOrder.splitPayments; delete targetOrder.splitMode; delete targetOrder.itemAssignments; delete targetOrder.splitItemsN;
  targetOrder.cerrada = false;
  targetOrder.tandas = [...new Set([...(targetOrder.tandas||[]), ...(order.tandas||[])])];
  targetOrder.pax = (targetOrder.pax||0) + (order.pax||0);
  if(!targetOrder.camareroId && order.camareroId) targetOrder.camareroId = order.camareroId;
  targetOrder.propina = (targetOrder.propina||0) + (order.propina||0);
  // Un descuento ya autorizado en la mesa que desaparece no debe perderse en
  // silencio: si la mesa destino no tiene uno propio, se traspasa entero.
  if(order.descuentoPct){
    if(!targetOrder.descuentoPct){
      targetOrder.descuentoPct = order.descuentoPct;
      targetOrder.descuentoMotivo = order.descuentoMotivo;
      targetOrder.descuentoResponsableId = order.descuentoResponsableId;
      targetOrder.descuentoResponsableNombre = order.descuentoResponsableNombre;
    } else {
      showToast(t('msg.mergeDiscountConflict'));
    }
  }
  DB.tpvOrders = DB.tpvOrders.filter(o => o.id !== order.id);
  saveDB();
  if(typeof flushCloudSync === 'function') flushCloudSync();
  closeModal();
  renderTPV();
  showToast(t('msg.tablesMerged'));
}

/* ------------------ Ventas de hoy / reimprimir tique ------------------ */
function openTodaySalesModal(){
  const today = todayStr();
  // Sin el spread: filter() YA devuelve un array nuevo, así que copiarlo otra
  // vez para poder invertirlo era una copia de más. Con 10.000 ventas se nota.
  const sales = DB.sales.filter(s => s.date === today).reverse();
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-receipt"></i> ${t('title.todaySales')}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="table-wrap">
      <table class="table-cards">
        <thead><tr><th>${t('th.time')}</th><th>${t('label.tables')}</th><th>${t('label.total')}</th><th class="owner-strict">${t('tpv.margin.label')}</th><th>${t('label.paymentMethod')}</th><th></th></tr></thead>
        <tbody>${sales.length ? sales.map(s => {
          const table = s.tableId ? DB.tables.find(t=>t.id===s.tableId) : null;
          const manual = typeof esVentaPlataformaManual === 'function' && esVentaPlataformaManual(s);
          const label = manual ? ((s.plataforma && s.plataforma.nombre) || paymentMethodTpvLabel('Plataforma')) : (table ? mesaNombreClaro(table) : togoOrderLabel(s));
          const hora = s.createdAt ? new Date(s.createdAt).toTimeString().slice(0,5) : '';
          const anulada = s.status === 'anulada';
          const margin = ventaSinIva(s) - orderFoodCost(s);   // sin IVA ni propina, como en el resto de la app (25/12: comparaba el total con IVA)
          if(manual) return `<tr>
            <td data-label="${t('th.time')}">${escapeHtml(hora)}</td>
            <td data-label="${t('label.tables')}">${escapeHtml(label)}${s.status==='anulada' ? ' · ' + escapeHtml(gl({es:'anulada', ca:'anul·lada', en:'cancelled'})) : ''}</td>
            <td data-label="${t('label.total')}">${fmtMoney(s.total)}</td>
            <td class="owner-strict" data-label="${t('tpv.margin.label')}">—</td>
            <td data-label="${t('label.paymentMethod')}">${escapeHtml(paymentMethodTpvLabel(s.metodoPago))}</td>
            <td>${s.status==='anulada' ? '' : `<button class="btn btn-sm btn-icon owner-only" title="${t('ticket.cancelSaleBtn')}" onclick="requestCancelSale(${s.id})"><i class="ti ti-receipt-refund"></i></button>`}</td>
          </tr>`;
          return `<tr>
            <td data-label="${t('th.time')}">${escapeHtml(hora)}</td>
            <td data-label="${t('label.tables')}">${escapeHtml(label)}${s.clienteNombre?` — ${escapeHtml(s.clienteNombre)}`:''}${anulada ? ' · ' + escapeHtml(gl({es:'anulada', ca:'anul·lada', en:'cancelled'})) : ''}</td>
            <td data-label="${t('label.total')}"${anulada ? ' style="text-decoration:line-through;color:var(--muted)"' : ''}>${fmtMoney(s.total)}</td>
            <td class="owner-strict" data-label="${t('tpv.margin.label')}"${anulada ? '' : ` style="color:${margin>=0?'var(--green)':'var(--red)'}"`}>${anulada ? '—' : fmtMoney(margin)}</td>
            <td data-label="${t('label.paymentMethod')}">${escapeHtml(paymentMethodTpvLabel(s.metodoPago))}</td>
            <td><button class="btn btn-sm btn-icon" title="${t('btn.reprintTicket')}" onclick="printTicket(DB.sales.find(x=>x.id===${s.id}),{duplicado:true})"><i class="ti ti-printer"></i></button>${s.status==='anulada' ? (s.rectificativa ? `<button class="btn btn-sm btn-icon" title="${t('factura.rect.btn')}" onclick="printRectificativa(${s.id})"><i class="ti ti-receipt-refund"></i></button>` : '') : `<button class="btn btn-sm btn-icon" title="${t('ticket.invoiceBtn')}" onclick="closeModal();printInvoice(${s.id})"><i class="ti ti-file-invoice"></i></button>`}<button class="btn btn-sm btn-icon" title="${t('print.ticketHint')}" onclick="printToThermalPrinter(buildTicketText(DB.sales.find(x=>x.id===${s.id}),{duplicado:true}))"><i class="ti ti-device-usb"></i></button></td>
          </tr>`;
        }).join('') : `<tr><td colspan="6"><div class="empty" style="padding:14px">${t('empty.noSalesToday')}</div></td></tr>`}</tbody>
      </table>
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.close')}</button>
    </div>
  `);
}

/* ============================================================
   VeriFactu — envío a proveedor certificado (cuenta propia del negocio)
   ============================================================

   MODELO: cada negocio contrata y paga SU PROPIA cuenta con uno de estos
   proveedores certificados (no una cuenta de GastroGoan). Aquí solo se
   guarda su clave de API (Mi Negocio → VeriFactu) y se llama a su servicio
   al cerrar cada venta. GastroGoan no interviene en el pago, no es el
   titular del contrato, y no tiene coste propio por esto.

   ⚠️ IMPORTANTE — ESTADO DE ESTA INTEGRACIÓN, LEER ANTES DE ACTIVAR NADA:

   "facturahub" — NO RECOMENDADO. Se implementó inicialmente por tener
   documentación pública fácil de encontrar en GitHub, pero una revisión
   posterior encontró señales serias de que no es un proveedor de
   producción fiable: todos sus repos se crearon el mismo fin de semana
   (junio 2026), con 0 estrellas/forks/issues, y según su propio README lo
   opera una persona física en Países Bajos, sin declaración responsable
   publicada. Un proveedor gratuito así puede desaparecer en cualquier
   momento, dejando la cadena de huellas de tus clientes rota. Se deja el
   código por si en el futuro se confirma que es fiable, pero NO debe
   usarse con clientes reales sin volver a verificarlo a fondo.

   "verifactuapi" — proveedor recomendado por ahora. Opera como
   Colaborador Social AEAT (figura legal reconocida para representar a
   terceros ante Hacienda), tiene un SDK con actividad real en GitHub
   (github.com/NemonInvocash/verifactu-php, con forks genuinos), soporta
   explícitamente multi-negocio (un emisor = un NIF = su propia clave de
   API, mediante sus métodos crearEmisor/generarApiKey), y sus campos de
   petición siguen el esquema oficial de la AEAT (IDEmisorFactura,
   NumSerieFactura, Desglose...), no una simplificación propia.
   CONFIRMADO el 31-07-2026 contra su documentación real (aportada por el
   usuario, app.verifactuapi.es/docs/): endpoint exacto, formato de fecha,
   códigos de Desglose, y estructura de la respuesta (incluyendo que la
   huella no llega en la creación sino que hay que consultarla después,
   ya implementado). Lo único que sigue sin confirmar: su declaración
   responsable — preguntarles directamente antes de producción.

   "facturadirecta" y "contasimple" quedan como alternativas de pago sin
   confirmar contra documentación real.

   NÚMERO DE FACTURA (NumSerieFactura) — NOTA DE DISEÑO SUPERADA: esto se
   escribió pensando que GastroGoan tendría que generar el número de
   factura (de ahí verifactuSerie/nextVerifactuNumSerieFactura, y el
   campo "Serie" en Mi Negocio → VeriFactu). Al confirmar el esquema real
   de los 3 proveedores implementados (verifactuapi, facturahub, y el
   genérico de facturadirecta/contasimple — ver submitSaleToVerifactuApi/
   FacturaHub/GenericProvider más abajo), NINGUNO acepta un número de
   factura puesto por el cliente: el ID/número de factura lo asigna el
   proveedor en su respuesta (created._id, data.numeroFactura...), como
   corresponde a quien lleva la numeración fiscal oficial de verdad.
   nextVerifactuNumSerieFactura() se deja sin llamar a propósito (no
   "olvidado por conectar" — conectarlo mandaría un dato que la API
   ignoraría, o peor, que podría chocar con la numeración real del
   proveedor). El campo "Serie" en Mi Negocio queda como referencia
   interna del dispositivo, sin afectar a la factura enviada.
*/
const VERIFACTU_PROVIDERS = {
  verifactuapi: {label: 'VeriFactuAPI (recomendado)', apiBase: 'https://app.verifactuapi.es'},
  facturahub: {label: 'FacturaHub (NO recomendado, ver aviso en el código)', apiBase: 'https://api.facturahub.com'},
  facturadirecta: {label: 'FacturaDirecta', apiBase: 'https://api.facturadirecta.com/v1'},
  contasimple: {label: 'Contasimple', apiBase: 'https://api.contasimple.com/v1'},
};

function verifactuSerie(){
  return localStorage.getItem('gg_verifactu_serie') || '';
}
function setVerifactuSerie(serie){
  localStorage.setItem('gg_verifactu_serie', serie.trim());
}
function nextVerifactuNumSerieFactura(){
  const serie = verifactuSerie() || 'T1';
  const counterKey = 'gg_verifactu_counter_' + serie;
  const next = (parseInt(localStorage.getItem(counterKey)) || 0) + 1;
  localStorage.setItem(counterKey, next);
  return `${serie}-${String(next).padStart(6,'0')}`;
}

// Cuánto tiempo esperar entre reintentos de envío pendientes (la normativa
// permite remitir "de forma inmediata o inmediatamente después", así que un
// reintento cada pocos minutos si no hay conexión es correcto, no un parche).
const VERIFACTU_RETRY_MS = 3 * 60 * 1000;
let verifactuRetryTimer = null;

// La clave del proveedor de facturación vive en ESTE aparato (localStorage), no en
// DB.business: ese bloque se sincroniza con la nube del negocio y cualquier
// empleado, o quien consiguiera leer esa nube, podría usarla fuera de la app. Mismo
// criterio que la clave de la IA. Hay que ponerla en cada aparato que emita facturas.
function verifactuKeyLS(){ return ACTIVE_SLOT === 'default' ? 'gastrogoan_vf_key' : 'gastrogoan_vf_key_' + ACTIVE_SLOT; }
function verifactuConfig(){
  const base = (DB.business && DB.business.verifactu) || {enabled:false, provider:'', apiKey:''};
  let key = '';
  try{
    key = localStorage.getItem(verifactuKeyLS()) || '';
    // Migración única: una clave guardada antes en la base sincronizada pasa al aparato y se borra de ahí.
    if(base.apiKey){
      if(!key){ key = base.apiKey; localStorage.setItem(verifactuKeyLS(), key); }
      base.apiKey = ''; saveDB();
    }
  }catch(e){}
  return {...base, apiKey: key};
}

// Se llama justo después de guardar cada venta. Si VeriFactu no está
// activado para este negocio, no hace nada (comportamiento actual sin
// cambios). Si está activado, marca la venta como pendiente e intenta
// enviarla ya mismo; si falla (sin conexión, error del proveedor), queda en
// la cola y se reintentará solo, sin bloquear el cobro ni la impresión del
// ticket — el ticket se imprime igual, con o sin el QR de VeriFactu ya
// confirmado (ver nota en buildTicketText).
function enqueueVerifactuSubmission(sale){
  const cfg = verifactuConfig();
  if(!cfg.enabled || !cfg.provider || !cfg.apiKey) return;
  sale.verifactu = {status: 'pending'};
  saveDB();
  processVerifactuQueue();
}

// IVA por DEFECTO de una línea que no trae el suyo (ventas anteriores a que cada plato lo estampara, o un plato sin tipo): el de
// bebidas si el negocio lo ha puesto y la línea es una bebida; si no, el general de Mi Negocio → Ticket. Cada plato lleva el suyo
// (Oferta, Escandallo): esto solo cubre lo que no lo tiene, nunca manda sobre un tipo propio.
function ivaPorDefectoDe(line){
  const tk = (DB.business && DB.business.ticket) || {};
  if(line && line.bebida && tk.ivaBebidasPct != null && tk.ivaBebidasPct !== '' && isFinite(parseFloat(tk.ivaBebidasPct))) return parseFloat(tk.ivaBebidasPct);
  return tk.ivaPct != null ? tk.ivaPct : 10;
}
// Tipo de IVA real de una línea de venta para la factura fiscal: el
// estampado al cobrar (resolveLineIvaPct, aplicado en finalizeCharge), o el
// general de reserva solo si la venta es de antes de ese cambio.
function fiscalLineIvaPct(line){
  return line.ivaPct != null ? line.ivaPct : ivaPorDefectoDe(line);
}
// Agrupa una venta por tipo de IVA real de cada línea (con el descuento de
// la venta prorrateado), para declarar un desglose correcto a Hacienda en
// vez de un único tipo para todo el ticket — imprescindible en cuanto se
// mezclan platos con distinto IVA (ej. comida al 10% y un refresco para llevar al 21%; en sala, la copa también va al 10%).
function saleIvaGroupsForFiscal(sale){
  // Misma cuenta que el 303 y los libros (ivaDeTicketPorTipo): el ticket impreso y VeriFactu declaran lo mismo que se cobró, al céntimo.
  const porTipo = ivaDeTicketPorTipo(sale);
  return Object.keys(porTipo).map(Number).sort((a,b)=>b-a).map(rate => ({ivaPct: rate, base: porTipo[rate].base, cuota: porTipo[rate].iva}));
}

/* GG-025 (DT-020): UNA sola cuenta del IVA de un ticket para TODO lo fiscal (303, libros, Cuenta de Resultados, paquete del gestor). Se redondea POR TICKET y por tipo,
   como el ticket impreso: la base se redondea a céntimos y la cuota es lo que falta hasta el total del ticket (base + cuota = total, siempre). Cada vista suma
   esos mismos números ya redondeados, así que ninguna se separa de otra por céntimos. `signo` -1 para la rectificativa. Devuelve {tipo: {base, iva, gross}}. */
function ivaDeTicketPorTipo(sale, signo){
  const k = signo == null ? 1 : signo;
  const descPct = parseFloat(sale.descuentoPct) || 0;
  // Brutos por tipo SIN descuento, en céntimos enteros.
  const brutos = {};
  (sale.items || []).forEach(line => {
    const g = (parseFloat(line.price) || 0) * (parseFloat(line.qty) || 0);
    if(!(g > 0)) return;   // como siempre: una línea a cero o negativa no cuenta
    const rate = line.ivaPct != null ? parseFloat(line.ivaPct) : parseFloat(ivaPorDefectoDe(line));
    brutos[rate] = (brutos[rate] || 0) + g;
  });
  const tipos = Object.keys(brutos);
  const cents = {}; let S = 0;
  tipos.forEach(r => { cents[r] = Math.round(brutos[r] * 100 + 1e-9); S += cents[r]; });
  // P3 (tanda 2, dinero): el ticket cobra `subtotal − round(subtotal·d)`. Antes cada tipo redondeaba `Σ·(1−d)` por su cuenta y base+cuota salía 1 céntimo
  // por encima de lo cobrado (15 de 400 tickets con un solo tipo). Ahora el descuento YA redondeado de la venta se reparte entre tipos, proporcional
  // y por mayor resto, así que la suma de brutos es EXACTAMENTE lo cobrado por la comida.
  const D = descPct > 0 ? Math.round(roundMoney(S / 100 * descPct / 100) * 100) : 0;
  const parte = {}; let usado = 0;
  const resto = tipos.map(r => { const crudo = S > 0 ? D * cents[r] / S : 0; parte[r] = Math.floor(crudo + 1e-9); usado += parte[r]; return {r, f: crudo - Math.floor(crudo + 1e-9)}; })
    .sort((a, b) => b.f - a.f);
  for(let n = D - usado, q = 0; n > 0 && resto.length; n--, q = (q + 1) % resto.length) parte[resto[q].r]++;
  const out = {};
  tipos.forEach(r => {
    const rate = parseFloat(r), gross = (cents[r] - parte[r]) / 100 * k;
    const base = Math.round(gross / (1 + rate / 100) * 100) / 100;
    out[rate] = {base, iva: Math.round((gross - base) * 100) / 100, gross};
  });
  return out;
}
async function submitSaleToVerifactuProvider(sale, cfg){
  const provider = VERIFACTU_PROVIDERS[cfg.provider];
  if(!provider) throw new Error('Proveedor VeriFactu no reconocido: ' + cfg.provider);
  if(cfg.provider === 'verifactuapi') return submitSaleToVerifactuApi(sale, cfg, provider);
  if(cfg.provider === 'facturahub') return submitSaleToFacturaHub(sale, cfg, provider);
  return submitSaleToGenericProvider(sale, cfg, provider);
}

// VeriFactuAPI (Invocash) — REESCRITO Y CONFIRMADO EN VIVO el 10/08/2026
// contra una llamada real (HTTP 200, factura creada) desde el Portal de
// Desarrolladores de una cuenta real de Invocash. La versión anterior de
// esta función usaba un esquema de campos y una URL fija que YA NO SON
// LOS CORRECTOS (Invocash cambió de API en algún momento entre julio y
// agosto de 2026) — daba siempre "Token inválido" sin que tuviera nada
// que ver con la clave ni la cuenta. Lo confirmado ahora:
//   - La URL NO es fija: cada negocio tiene su propio dominio de Invocash
//     (el mismo que el de su panel, ej. "tunegocio.invo.cash"), guardado en
//     DB.business.verifactu.domain. Base real: https://{domain}/api
//   - Autenticación: cabecera "X-API-Key: <clave>" (NO "Authorization:
//     Bearer" — ese formato es solo para el login de usuario del panel,
//     no para integraciones de terceros, y da "Token inválido" en vez de
//     avisar de que la cabecera es la equivocada).
//   - Endpoint de creación: POST /invoices (no /api/alta-registro-facturacion).
//   - Payload en su propio esquema (no los nombres de campo oficiales de la
//     AEAT): due, comments, verifactu_issuer_territory, simplified, lines[]
//     con tax_base/tax_pctge/tax_amount ya calculados por nosotros (la API
//     NO los calcula), total.
// PENDIENTE (no confirmado todavía): el endpoint para VALIDAR la factura
// creada y que se envíe de verdad a la AEAT (la respuesta de creación trae
// "validated": false, "verifactu_status": null — la factura se crea pero
// se queda en borrador hasta ese segundo paso). Hasta que se localice ese
// endpoint, se lanza un error controlado para que la venta quede en la
// cola de reintento (processVerifactuQueue) en vez de darla por enviada
// sin estarlo. Ver docs/VERIFACTU_PENDIENTE.md.
async function submitSaleToVerifactuApi(sale, cfg, provider){
  if(!cfg.domain) throw new Error('VeriFactuAPI: falta configurar el dominio de tu cuenta Invocash en Mi Negocio → VeriFactu');
  const apiBase = `https://${cfg.domain}/api`;
  const headers = {'Content-Type': 'application/json', 'X-API-Key': cfg.apiKey};
  const groups = saleIvaGroupsForFiscal(sale);
  // La propina NO se factura ni se declara en el IVA (así lo confirma el
  // negocio): sale.total sí la incluye (finalTotal = total - descuento +
  // propina), así que aquí se resta para que el total enviado a VeriFactu
  // cuadre exactamente con la suma de las líneas (que tampoco la llevan).
  const total = Math.round((sale.total - (parseFloat(sale.propina)||0))*100)/100;
  const fecha = new Date(sale.date);
  const due = `${fecha.getFullYear()}-${String(fecha.getMonth()+1).padStart(2,'0')}-${String(fecha.getDate()).padStart(2,'0')}`;

  const body = {
    due,
    comments: sale.items.map(l => `${l.qty}x ${l.name}`).join(', ').slice(0, 500),
    verifactu_issuer_territory: 'MAINLAND',
    simplified: true, // ticket a consumidor final, sin cliente registrado — el caso normal de un restaurante
    lines: groups.map(g => ({
      product_id: null,
      description: sale.items.map(l => l.name).join(', ').slice(0, 250),
      quantity: 1,
      unit_price: Math.round(g.base*100)/100,
      tax_base: Math.round(g.base*100)/100,
      tax_pctge: g.ivaPct,
      tax_amount: Math.round(g.cuota*100)/100,
      tax_withholding_pctge: 0,
      tax_withholding_amount: 0,
      tax_type: 'IVA',
      clave_regimen: '01',
      qualification_operation: 'S1',
      exempt_operation: null,
      total: Math.round((g.base + g.cuota)*100)/100,
    })),
    total,
  };
  // Idempotencia: si un intento anterior ya creó la factura (sale.verifactuInvoiceId
  // guardado) pero falló el paso de validar, un reintento NO debe volver a crear
  // otra factura desde cero — eso duplicaba la factura en el proveedor cada vez
  // que fallaba justo después de crearla. Se reutiliza el id ya creado.
  let itemId = sale.verifactuInvoiceId;
  if(!itemId){
    const createRes = await fetch(`${apiBase}/invoices`, {method: 'POST', headers, body: JSON.stringify(body)});
    if(!createRes.ok) throw new Error(`VeriFactuAPI (crear factura) respondió ${createRes.status}`);
    const created = await createRes.json();
    const item = created.data && created.data.items && created.data.items[0];
    if(!item || !item.id) throw new Error('VeriFactuAPI no devolvió un id de factura');
    itemId = item.id;
    sale.verifactuInvoiceId = itemId;
    saveDB();
  }

  // Validar la factura (dispara la generación del número definitivo y el
  // envío a la AEAT) — CONFIRMADO en vivo el 10/08/2026: HTTP 200,
  // "validated":true, número de factura asignado. OJO: este endpoint solo
  // se puede llamar UNA VEZ por factura (su propia documentación lo avisa).
  // Si esto falla, el siguiente reintento (más arriba) reutiliza itemId en
  // vez de crear otra factura — pero este POST en sí no se reintenta contra
  // el mismo id sin más: si vuelve a fallar, queda registrada la incidencia
  // para revisar a mano en el panel del proveedor.
  const validateRes = await fetch(`${apiBase}/invoice/${itemId}/validate`, {method: 'POST', headers});
  if(!validateRes.ok) throw new Error(`VeriFactuAPI (validar factura #${itemId}) respondió ${validateRes.status} — revisar a mano en su panel`);
  const validated = await validateRes.json();
  const vItem = validated.data && validated.data.items && validated.data.items[0];

  // verifactu_status/verifactu_log llegan vacíos justo tras validar — la AEAT
  // los procesa de forma asíncrona (confirmado en vivo, tarda un rato). El
  // PDF con el QR sí está disponible ya (GET /invoice/{id}/downloadPdf,
  // devuelve el PDF en base64 dentro de JSON, no como binario directo) y es
  // lo que se imprime/adjunta al ticket.
  let pdfBase64 = null;
  try{
    const pdfRes = await fetch(`${apiBase}/invoice/${itemId}/downloadPdf`, {headers});
    if(pdfRes.ok){
      const pdfJson = await pdfRes.json();
      if(pdfJson && pdfJson.success && pdfJson.data) pdfBase64 = pdfJson.data;
    }
  }catch(e){ /* el PDF es un extra, no bloquea la venta si falla */ }

  return {
    invoiceId: (vItem && vItem.invoicenumber) || itemId,
    hash: null,
    qrData: null,
    pdfBase64,
  };
}

// FacturaHub: flujo documentado públicamente (crear factura → emitir a
// VeriFactu → consultar estado) en
// github.com/FacturaHub-com/facturahub-verifactu. Ver el aviso de la
// cabecera del bloque sobre qué campos de la respuesta de /status siguen
// sin confirmar.
async function submitSaleToFacturaHub(sale, cfg, provider){
  const headers = {'Content-Type': 'application/json', 'x-api-key': cfg.apiKey};

  // 1) Crear la factura en FacturaHub. Un ticket de restaurante a consumidor
  // final no siempre tiene NIF del cliente; se usa un nombre genérico si no
  // hay uno registrado, como hace ya el resto de la app con las facturas
  // simplificadas. Cada línea lleva su propio tipo de IVA real (no uno
  // único adivinado para todo el ticket), para declarar bien una venta que
  // mezcle platos con distinto IVA.
  // Idempotencia: igual que en submitSaleToVerifactuApi, si un intento
  // anterior ya creó la factura pero falló el paso de emitir, un reintento
  // no debe volver a crear otra desde cero.
  let invoiceId = sale.verifactuInvoiceId;
  if(!invoiceId){
    const createRes = await fetch(`${provider.apiBase}/api/invoices`, {
      method: 'POST', headers,
      body: JSON.stringify({
        client: {name: sale.clienteNombre || t('ticket.finalConsumer')},
        items: sale.items.map(l => ({description: l.name, quantity: l.qty, unitPrice: l.price, taxRate: fiscalLineIvaPct(l)})),
      }),
    });
    if(!createRes.ok) throw new Error(`FacturaHub (crear factura) respondió ${createRes.status}`);
    const created = await createRes.json();
    invoiceId = created._id || created.id;
    if(!invoiceId) throw new Error('FacturaHub no devolvió un id de factura');
    sale.verifactuInvoiceId = invoiceId;
    saveDB();
  }

  // 2) Emitirla a VeriFactu.
  const emitRes = await fetch(`${provider.apiBase}/api/einvoice/emit`, {
    method: 'POST', headers, body: JSON.stringify({invoiceId}),
  });
  if(!emitRes.ok) throw new Error(`FacturaHub (emitir a VeriFactu) respondió ${emitRes.status}`);

  // 3) Consultar el estado para obtener la huella/hash y el QR ya generados.
  // ⚠️ Nombres de campo (verifactuHash/qrUrl) asumidos por convención, sin
  // confirmar contra la respuesta real — ajustar tras una prueba real.
  const statusRes = await fetch(`${provider.apiBase}/api/einvoice/status/${invoiceId}`, {headers});
  if(!statusRes.ok) throw new Error(`FacturaHub (consultar estado) respondió ${statusRes.status}`);
  const status = await statusRes.json();
  return {
    invoiceId,
    hash: status.verifactuHash || status.hash || null,
    qrData: status.qrUrl || status.qr || null,
  };
}

// Proveedores de pago alternativos (FacturaDirecta, Contasimple): sin
// confirmar todavía contra su documentación/sandbox real (ver aviso de la
// cabecera del bloque). Estructura genérica de referencia.
async function submitSaleToGenericProvider(sale, cfg, provider){
  const body = {
    fecha: sale.date,
    cliente: sale.clienteNombre || null,
    lineas: sale.items.map(l => ({descripcion: l.name, cantidad: l.qty, precioUnitario: l.price, ivaPct: fiscalLineIvaPct(l)})),
    total: sale.total,
  };
  const res = await fetch(`${provider.apiBase}/facturas`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json', 'Authorization': `Bearer ${cfg.apiKey}`},
    body: JSON.stringify(body),
  });
  if(!res.ok) throw new Error(`Proveedor VeriFactu respondió ${res.status}`);
  const data = await res.json();
  return {invoiceId: data.numeroFactura || data.id, hash: data.huella || data.hash || null, qrData: data.qr || data.qrUrl || null};
}

// Procesa todas las ventas con envío pendiente (recién cerradas, o de una
// sesión anterior que se quedó sin conexión). Se puede llamar tantas veces
// como haga falta: las que ya estén enviadas o en curso no se reintentan.
let verifactuProcessing = false;
async function processVerifactuQueue(){
  if(verifactuProcessing) return;
  const cfg = verifactuConfig();
  if(!cfg.enabled || !cfg.provider || !cfg.apiKey) return;
  // Una venta anulada mientras estaba pendiente de envío (p. ej. cobrada sin
  // conexión y anulada antes de que el reintento tuviera éxito) no debe
  // enviarse a Hacienda como si fuera válida: se marca aparte para que quede
  // constancia de por qué no se envió, en vez de reintentarla como si nada.
  const pending = DB.sales.filter(s => s.verifactu && s.verifactu.status === 'pending' && s.status !== 'anulada');
  const anuladasPendientes = DB.sales.filter(s => s.verifactu && s.verifactu.status === 'pending' && s.status === 'anulada');
  anuladasPendientes.forEach(s => { s.verifactu = {status: 'cancelled_before_send', cancelledAt: new Date().toISOString()}; });
  if(!pending.length){
    if(anuladasPendientes.length) saveDB();
    return;
  }
  verifactuProcessing = true;
  // GG-061: «finally» para que una excepción inesperada (guardar, un campo raro) NO deje la cola parada hasta recargar la página.
  try{
    for(const sale of pending){
      // N10: la fusión con otro aparato pudo SUSTITUIR el objeto de la venta durante el await: se escribe en la viva y no se pisa un «enviada» ajeno.
      const viva = () => (DB.sales || []).find(x => x && x.id === sale.id) || sale;
      try{
        const result = await submitSaleToVerifactuProvider(sale, cfg);
        const v = viva(); if(v.verifactu && v.verifactu.status === 'sent') continue;
        v.verifactu = {status: 'sent', ...result, sentAt: new Date().toISOString()};
      }catch(e){
        const v = viva(); if(v.verifactu && v.verifactu.status === 'sent') continue;
        v.verifactu = {status: 'pending', lastError: e.message, lastAttemptAt: new Date().toISOString()};
      }
    }
    saveDB();
  } finally {
    verifactuProcessing = false;
  }
  clearTimeout(verifactuRetryTimer);
  if(DB.sales.some(s => s.verifactu && s.verifactu.status === 'pending')){
    verifactuRetryTimer = setTimeout(processVerifactuQueue, VERIFACTU_RETRY_MS);
  }
}
if(typeof window !== 'undefined'){
  window.addEventListener('online', () => processVerifactuQueue());
}

/* ------------------ Ticket: contenido, impresión, email y factura ------------------ */
function buildTicketHeaderLines(){
  const b = DB.business || {};
  const tc = b.ticket || {};
  const lines = [b.name || 'GastroGoan'];
  if(tc.mostrarDireccion !== false && b.address) lines.push(b.address);
  if(tc.mostrarTelefono !== false && b.phone) lines.push(t('ticket.phone').replace('${phone}', b.phone));
  if(tc.mostrarWeb && b.web) lines.push(b.web);
  // El NIF del que expide es obligatorio también en el ticket (factura
  // simplificada, art. 7.1.c RD 1619/2012): ya no se puede ocultar.
  if(b.cif) lines.push(t('ticket.taxIdLabel').replace('${cif}', b.cif));
  return lines;
}

// Qué documento es y su número: factura completa (con el cliente y a qué
// ticket sustituye), rectificativa (a cuál rectifica y por qué) o, por
// defecto, factura simplificada. Las ventas de antes de la numeración
// conservan su "factura" antigua si la tenían.
function docFiscalLineas(sale, opts={}){
  if(opts.rectificativa && sale.rectificativa){
    const r = sale.rectificativa;
    return [t('factura.rect.titulo').replace('${num}', r.num), t('factura.rect.rectifica').replace('${num}', r.rectifica), ...(r.motivo ? [t('factura.rect.motivo').replace('${motivo}', r.motivo)] : []), t('factura.rect.importe').replace('${total}', fmtMoney(-sale.total))];
  }
  if(opts.factura && sale.facturaCompleta){
    const f = sale.facturaCompleta;
    return [t('factura.completa.numero').replace('${num}', f.num), `${f.nombre} · ${f.nif}`, f.direccion, ...(f.sustituye ? [t('factura.completa.sustituye').replace('${num}', f.sustituye)] : [])];
  }
  if(opts.factura && sale.facturaNum) return [t('ticket.invoiceNumber') + ' ' + sale.facturaNum];
  if(sale.ticketNum) return [t('factura.simplificada').replace('${num}', sale.ticketNum)];
  return [];
}
function buildTicketText(sale, opts={}){
  const tc = (DB.business && DB.business.ticket) || {};
  const lines = [...buildTicketHeaderLines()];
  if(opts.duplicado) lines.push(t('ticket.duplicateLabel'));
  lines.push(...docFiscalLineas(sale, opts));
  if(sale.complementoDeTicket) lines.push(gl({es:'Complemento del ticket ', ca:'Complement del tiquet ', en:'Addition to ticket '}) + sale.complementoDeTicket);
  lines.push(sale.date);
  lines.push(`${sale.tipo==='mesa'?t('label.table'):sale.express?t('label.expressOrder'):sale.tipo==='delivery'?t('label.delivery'):t('label.takeAway')}${sale.clienteNombre?' - '+sale.clienteNombre:''}`);
  lines.push('------------------------------');
  // El ticket de texto plano asume un ancho de ~30 columnas (ver los
  // separadores de guiones de abajo, pensados para 58mm). Con un nombre de
  // plato largo, "cantidad x nombre" ya ocupaba solas las 28 columnas
  // reservadas y el precio quedaba pegado justo detrás, sin espacio,
  // ilegible. Si no cabe en una sola línea, el precio pasa a su propia
  // línea alineado a la derecha en vez de aplastarse contra el nombre.
  const TICKET_LINE_WIDTH = 30;
  sale.items.forEach(l => {
    const desc = `${fmtNum(l.qty)} x ${l.name}`;
    const price = fmtMoney(l.price*l.qty);
    if(desc.length <= 28){
      lines.push(desc.padEnd(28) + price);
    }else{
      lines.push(desc);
      lines.push(price.padStart(TICKET_LINE_WIDTH));
    }
  });
  lines.push('------------------------------');
  if(sale.descuentoImporte) lines.push(`${t('label.discount')} (${sale.descuentoPct}%): -${fmtMoney(sale.descuentoImporte)}`);
  if(sale.propina) lines.push(`${t('label.tip')}: ${fmtMoney(sale.propina)}`);
  // Un desglose por cada tipo de IVA real presente en la venta (no un único
  // % adivinado para todo el ticket): si se mezclan platos con distinto IVA
  // (ej. comida al 10% y un refresco para llevar al 21%; en sala, la copa también va al 10%), cada tipo sale por separado.
  const ivaGroups = saleIvaGroupsForFiscal(sale);
  ivaGroups.forEach(g => {
    lines.push(`${t('ticket.taxBase')} (${g.ivaPct}%): ${fmtMoney(g.base)}`);
    lines.push(`${t('common.vat')} (${g.ivaPct}%): ${fmtMoney(g.cuota)}`);
  });
  lines.push(`${t('common.total')}: ${fmtMoney(sale.total)}`);
  if(sale.pagos && sale.pagos.length > 1){
    sale.pagos.forEach(p => lines.push(`${p.label}: ${fmtMoney(p.amount)} (${p.metodoPago||''})`));
  }else{
    lines.push(`${t('ticket.payment')}: ${sale.metodoPago||''}`);
  }
  lines.push('');
  if(sale.verifactu && sale.verifactu.status === 'sent'){
    lines.push('VERI*FACTU');
  } else if(DB.business && DB.business.verifactu && DB.business.verifactu.enabled){
    // Venta hecha con VeriFactu activado pero todavía sin confirmar por el
    // proveedor (p.ej. sin conexión en el momento del cobro): se avisa en el
    // propio ticket en vez de fingir que ya está confirmada.
    lines.push(t('ticket.verifactuPending'));
  }
  lines.push(tc.pie || t('ticket.thanksVisit'));
  // Sin imagen posible en texto plano (impresora térmica, email, WhatsApp):
  // el enlace igualmente sirve, se puede tocar o copiar a mano.
  if(DB.business && DB.business.gmaps && tc.mostrarResenaQr !== false){
    lines.push('');
    lines.push(t('ticket.reviewTitle'));
    lines.push(DB.business.gmaps);
  }
  return lines.join('\n');
}

// Versión con diseño real del ticket/factura para la impresión desde el
// navegador (buildTicketText() se deja tal cual — texto plano — porque la
// usan también la impresora térmica y el envío por email/WhatsApp, donde
// no tiene sentido HTML). Aquí sí: cabecera centrada con el logo si hay
// uno configurado, tabla de líneas con importes alineados, separadores
// reales en vez de guiones, y el total destacado — antes era un volcado de
// texto monoespaciado sin ninguna maquetación.
// La fecha del ticket como se lee en un papel («13/11/2025 15:10»), no como la guarda la base («2025-11-13»). La hora sale de createdAt si la hay.
function ticketFechaLegible(sale){
  const d = sale && sale.createdAt ? new Date(sale.createdAt) : null;
  if(d && !isNaN(d)) return d.toLocaleString(localeActual(), {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'});
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((sale && sale.date) || '');
  return m ? `${m[3]}/${m[2]}/${m[1]}` : ((sale && sale.date) || '');
}
function buildTicketHtml(sale, opts={}){
  const b = DB.business || {};
  const tc = b.ticket || {};
  const accent = b.brandColor || '#4A5D4E';
  const logoHtml = b.logo ? `<img src="${escapeHtml(b.logo)}" alt="" style="max-height:48px;max-width:200px;display:block;margin:0 auto 8px">` : '';
  const metaLines = [];
  if(tc.mostrarDireccion !== false && b.address) metaLines.push(escapeHtml(b.address));
  if(tc.mostrarTelefono !== false && b.phone) metaLines.push(t('ticket.phone').replace('${phone}', escapeHtml(b.phone)));
  if(tc.mostrarWeb && b.web) metaLines.push(escapeHtml(b.web));
  if(b.cif) metaLines.push(t('ticket.taxIdLabel').replace('${cif}', escapeHtml(b.cif)));

  const tipoLabel = sale.tipo==='mesa'?t('label.table'):sale.express?t('label.expressOrder'):sale.tipo==='delivery'?t('label.delivery'):t('label.takeAway');

  const itemsHtml = sale.items.map(l => `
    <tr>
      <td style="padding:3px 4px 3px 0;vertical-align:top;white-space:nowrap">${fmtNum(l.qty)}×</td>
      <td style="padding:3px 4px;vertical-align:top">${escapeHtml(l.name)}</td>
      <td style="padding:3px 0 3px 4px;vertical-align:top;text-align:right;white-space:nowrap">${fmtMoney(l.price*l.qty)}</td>
    </tr>
  `).join('');

  const ivaGroups = saleIvaGroupsForFiscal(sale);
  const summaryRows = [];
  if(sale.descuentoImporte) summaryRows.push([`${t('label.discount')} (${sale.descuentoPct}%)`, `-${fmtMoney(sale.descuentoImporte)}`]);
  if(sale.propina) summaryRows.push([t('label.tip'), fmtMoney(sale.propina)]);
  ivaGroups.forEach(g => {
    summaryRows.push([`${t('ticket.taxBase')} (${g.ivaPct}%)`, fmtMoney(g.base)]);
    summaryRows.push([`${t('common.vat')} (${g.ivaPct}%)`, fmtMoney(g.cuota)]);
  });
  const summaryHtml = summaryRows.map(([lbl,val]) => `
    <div style="display:flex;justify-content:space-between;font-size:12px;color:#555;padding:1px 0">
      <span>${lbl}</span><span>${val}</span>
    </div>
  `).join('');

  const paymentHtml = (sale.pagos && sale.pagos.length > 1)
    ? sale.pagos.map(p => `<div style="display:flex;justify-content:space-between;font-size:12px"><span>${escapeHtml(p.label)}</span><span>${fmtMoney(p.amount)} (${escapeHtml(p.metodoPago||'')})</span></div>`).join('')
    : `<div style="display:flex;justify-content:space-between;font-size:12px"><span>${t('ticket.payment')}</span><span>${escapeHtml(sale.metodoPago||'')}</span></div>`;

  const verifactuHtml = sale.verifactu && sale.verifactu.status === 'sent'
    ? `<div style="text-align:center;font-size:11px;font-weight:700;letter-spacing:.5px;margin-top:10px">VERI*FACTU</div>`
    : (DB.business && DB.business.verifactu && DB.business.verifactu.enabled
      ? `<div style="text-align:center;font-size:11px;color:#a15c00;margin-top:10px">${t('ticket.verifactuPending')}</div>` : '');
  const qrHtml = (sale.verifactu && sale.verifactu.status === 'sent' && sale.verifactu.qrData)
    ? `<div style="text-align:center;margin-top:10px"><img src="${qrImagenUrl(sale.verifactu.qrData, 360)}" style="width:120px;height:120px;image-rendering:pixelated"></div>`
    : '';
  // Pedir la reseña justo al final, cuando el cliente ya tiene el ticket en
  // la mano y acaba de vivir la experiencia — reutiliza el mismo enlace de
  // Google que ya se configura en Mi Negocio → Redes sociales para nada
  // más (no hace falta pedir ni guardar una URL aparte). Se puede ocultar
  // desde Mi Negocio → Ticket sin borrar el enlace guardado.
  const reviewQrHtml = (b.gmaps && tc.mostrarResenaQr !== false)
    ? `<div style="text-align:center;margin-top:16px;padding-top:14px;border-top:1px dashed #bbb">
        <div style="font-size:13px;font-weight:700">${t('ticket.reviewTitle')}</div>
        <div style="font-size:11.5px;color:#555;margin:2px 0 8px">${t('ticket.reviewDesc')}</div>
        <img src="${qrImagenUrl(b.gmaps, 390)}" style="width:130px;height:130px;image-rendering:pixelated" alt="QR">
      </div>`
    : '';

  return `
    <div style="width:300px;margin:0 auto;font-family:'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace;font-size:12px;color:#111">
      ${logoHtml}
      <div style="text-align:center;font-weight:700;font-size:16px;color:${accent}">${escapeHtml(b.name || 'GastroGoan')}</div>
      ${opts.duplicado ? `<div style="text-align:center;font-size:12px;font-weight:700;color:#8A7440;letter-spacing:1px;margin-top:2px">${t('ticket.duplicateLabel')}</div>` : ''}
      ${metaLines.length ? `<div style="text-align:center;font-size:11px;color:#666;line-height:1.5;margin-top:2px">${metaLines.join('<br>')}</div>` : ''}
      ${(() => { const l = docFiscalLineas(sale, opts); return l.length ? `<div style="text-align:center;font-size:12px;margin-top:8px;line-height:1.5"><strong>${escapeHtml(l[0])}</strong>${l.slice(1).map(x=>'<br>'+escapeHtml(x)).join('')}</div>` : ''; })()}
      <div style="border-top:1px dashed #bbb;margin:10px 0"></div>
      <div style="display:flex;justify-content:space-between;font-size:11.5px;color:#555">
        <span>${escapeHtml(ticketFechaLegible(sale))}</span>
        <span>${escapeHtml(tipoLabel)}${sale.clienteNombre?' · '+escapeHtml(sale.clienteNombre):''}</span>
      </div>
      <div style="border-top:1px dashed #bbb;margin:10px 0"></div>
      <table style="width:100%;border-collapse:collapse;font-size:12.5px">
        <thead>
          <tr style="border-bottom:1px solid #ccc;font-size:10.5px;color:#888;text-transform:uppercase">
            <th style="text-align:left;padding:0 4px 4px 0;font-weight:600">${t('common.qty')}</th>
            <th style="text-align:left;padding:0 4px 4px;font-weight:600">${t('common.product')}</th>
            <th style="text-align:right;padding:0 0 4px 4px;font-weight:600">€</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>
      <div style="border-top:1px dashed #bbb;margin:10px 0"></div>
      ${summaryHtml}
      <div style="display:flex;justify-content:space-between;font-weight:700;font-size:16px;margin-top:8px;padding-top:8px;border-top:2px solid ${accent}">
        <span>${t('common.total')}</span><span>${fmtMoney(sale.total)}</span>
      </div>
      <div style="margin-top:8px">${paymentHtml}</div>
      ${verifactuHtml}
      ${qrHtml}
      <div style="text-align:center;font-size:11.5px;color:#666;margin-top:14px;line-height:1.5">${escapeHtml(tc.pie || t('ticket.thanksVisit'))}</div>
      ${reviewQrHtml}
    </div>
  `;
}

/* El TICKET de cliente respeta cómo está configurada la impresora de ESTE aparato (8/11, auditoría de impresión): antes «Imprimir
   ticket» abría siempre una ventana emergente (la bloquean las tablets y en iPad deja una pestaña de la que no se vuelve) e ignoraba
   el ancho del rollo y el Bluetooth. Ahora: impresora térmica ya emparejada → por ahí; si no, el iframe del navegador con el
   papel del rollo (58/80 mm). La FACTURA completa sigue siendo una hoja A4 en ventana aparte. */
function imprimirRollo(html, textoPlano, titulo){
  const ancho = (typeof getTicketPaperWidth === 'function') ? getTicketPaperWidth() : 80;
  const emparejada = typeof getThermalPrinterName === 'function' && getThermalPrinterName('ticket') && typeof getPrintMode === 'function' && getPrintMode('ticket') === 'bluetooth';
  if(emparejada && textoPlano) return printToThermalPrinter(textoPlano, 'ticket', {ancho, html, titulo});
  return printViaBrowser(html, ancho, titulo, {html: true});
}
function printTicket(sale, opts={}){
  const html = buildTicketHtml(sale, opts);
  if(!opts.factura){
    let texto = '';
    try{ texto = buildTicketText(sale, opts); }catch(e){}
    return imprimirRollo(html, texto, t('ticket.printTicket'));
  }
  const win = window.open('', '_blank', 'width=360,height=600');
  if(!win){ showToast(t('msg.allowPopupsPrint')); return; }
  // El QR de reseña de Google (y el de VeriFactu) se dibujan en la propia app (js/qr.js): son un data: URI, como el logo, y no dependen de ningún servicio externo.
  // (Antes se pedían a api.qrserver.com — una URL EXTERNA —.) Llamar a win.print() justo aquí, nada más escribir el HTML,
  // disparaba la impresión antes de que esa imagen hubiera terminado de
  // descargarse — salía en blanco o rota. Igual que ya hace
  // printComandaTicket: se deja que sea la propia ventana la que imprima,
  // en su window.onload, que sí espera a que todas las imágenes carguen.
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${opts.factura?'Factura':'Ticket'}</title>
    <style>@page{margin:6mm} body{margin:0;padding:14px 0}</style>
    </head><body>${html}
    </body></html>`);
  win.document.close();
  ggEsperarYImprimir(win);
}

/* ============================================================
   NUMERACIÓN DE FACTURAS (RD 1619/2012, Reglamento de facturación)
   ============================================================
   Todo ticket es una FACTURA SIMPLIFICADA y tiene que llevar número
   correlativo dentro de su serie (art. 7). Antes solo se numeraba el que
   pedía "Factura", y además con un contador compartido entre aparatos que
   podía repetir número si dos tablets facturaban a la vez sin sincronizar.

   Ahora cada APARATO tiene su propia serie (está permitido usar series
   distintas por punto de venta, art. 6.2), así dos tablets nunca pueden
   dar el mismo número aunque trabajen sin conexión:
     T26K4P-000123  → factura simplificada (ticket)
     F26K4P-000007  → factura completa, con los datos del cliente
     R26K4P-000002  → factura rectificativa (anulación)
   El contador vive en el aparato y se cruza con las ventas que ya hay
   (por si se reinstala): nunca baja, y nunca se salta un número. */
function serieDispositivo(){
  const KEY = 'gastrogoan_serie_disp';
  let cod = null;
  try{ cod = localStorage.getItem(KEY); }catch(e){}
  if(cod && /^[A-Z0-9]{3}$/.test(cod)) return cod;
  const usados = new Set();
  (DB.sales||[]).forEach(v => [v.ticketNum, v.facturaCompleta && v.facturaCompleta.num, v.rectificativa && v.rectificativa.num]
    .forEach(n => { if(n && /^[TFR]\d\d[A-Z0-9]{3}-/.test(n)) usados.add(n.slice(3,6)); }));
  const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  do{
    const rnd = new Uint8Array(3);
    (window.crypto || {}).getRandomValues ? crypto.getRandomValues(rnd) : rnd.forEach((_,i)=>rnd[i]=Math.floor(Math.random()*256));
    cod = Array.from(rnd).map(x => abc[x % abc.length]).join('');
  }while(usados.has(cod));
  try{ localStorage.setItem(KEY, cod); }catch(e){}
  return cod;
}
function siguienteNumeroFactura(tipo, fecha){
  const serie = tipo + (fecha || todayStr()).slice(2,4) + serieDispositivo();
  const tenant = (DB.license && DB.license.tenantId) || 'local';
  const lsKey = 'gastrogoan_contador_' + tenant + '_' + serie;
  let n = 0;
  try{ n = parseInt(localStorage.getItem(lsKey)) || 0; }catch(e){}
  (DB.sales||[]).forEach(v => [v.ticketNum, v.facturaCompleta && v.facturaCompleta.num, v.rectificativa && v.rectificativa.num].forEach(x => {
    if(x && x.startsWith(serie + '-')) n = Math.max(n, parseInt(x.split('-')[1]) || 0);
  }));
  n++;
  try{ localStorage.setItem(lsKey, String(n)); }catch(e){}
  return serie + '-' + String(n).padStart(6, '0');
}
function numerarTicket(sale){
  anotarZonaHorariaDelNegocio();   // N6: el aparato que cobra está en el local
  if(sale && !sale.ticketNum) sale.ticketNum = siguienteNumeroFactura('T', sale.date);
}
// Anular una venta YA cobrada no borra su factura: se emite una
// rectificativa que la deja a cero (art. 15 RD 1619/2012), con su propia
// serie, la referencia a la que rectifica y el motivo.
function emitirRectificativa(sale, motivo){
  if(!sale || sale.rectificativa) return;
  sale.rectificativa = {
    num: siguienteNumeroFactura('R', todayStr()), fecha: todayStr(),
    rectifica: (sale.facturaCompleta && sale.facturaCompleta.num) || sale.ticketNum || sale.facturaNum || String(sale.id),
    motivo: motivo || '',
  };
}
/* LA CUENTA ANTES DE COBRAR (8/11): el cliente pide «la cuenta» y hasta hoy no había forma de sacársela impresa sin cobrar.
   No es una factura ni un ticket de venta (no lleva número ni IVA desglosado): dice «CUENTA», lo consumido, el descuento y el total. */
function printCuenta(orderId){
  const order = DB.tpvOrders.find(o => o.id === orderId);
  if(!order || !(order.items||[]).length){ showToast(t('empty.orderEmpty')); return; }
  const b = DB.business || {};
  const table = order.tableId ? DB.tables.find(x => x.id === order.tableId) : null;
  const nombre = table ? orderTableDisplayName(order, table) : togoOrderLabel(order);
  const total = orderTotal(order);
  const dto = order.descuentoPct ? roundMoney(total * order.descuentoPct / 100) : 0;
  const final = roundMoney(total - dto);
  const filas = order.items.map(l => `<tr><td style="padding:3px 4px 3px 0;white-space:nowrap;vertical-align:top">${fmtNum(l.qty)}×</td><td style="padding:3px 4px;vertical-align:top">${escapeHtml(l.name)}</td><td style="padding:3px 0 3px 4px;text-align:right;white-space:nowrap;vertical-align:top">${fmtMoney(l.price*l.qty)}</td></tr>`).join('');
  const html = `
    <div style="text-align:center;font-weight:700;font-size:15px;margin-bottom:4px">${escapeHtml(b.name || '')}</div>
    <div style="text-align:center;font-weight:700;letter-spacing:.12em;border:1px solid #000;padding:3px 0;margin:4px 0 6px">${escapeHtml(gl({es:'CUENTA', ca:'COMPTE', en:'BILL'}))}</div>
    <div style="font-size:12px;margin-bottom:6px">${escapeHtml(nombre)}${order.pax ? ' · ' + order.pax + ' ' + escapeHtml(t('common.persAbbr')) : ''} · ${escapeHtml(new Date().toLocaleString(localeActual(), {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'}))}</div>
    <table style="width:100%;border-collapse:collapse;font-size:12.5px"><tbody>${filas}</tbody></table>
    <div style="border-top:1px dashed #000;margin:6px 0 4px"></div>
    ${dto ? `<div style="display:flex;justify-content:space-between;font-size:12px"><span>${escapeHtml(t('label.discount'))} (${order.descuentoPct}%)</span><span>-${fmtMoney(dto)}</span></div>` : ''}
    <div style="display:flex;justify-content:space-between;font-weight:700;font-size:16px"><span>${escapeHtml(t('common.total'))}</span><span>${fmtMoney(final)}</span></div>
    <div style="text-align:center;font-size:11px;margin-top:8px">${escapeHtml(gl({es:'Esta cuenta no es una factura.', ca:'Aquest compte no és una factura.', en:'This bill is not an invoice.'}))}</div>`;
  const ancho = 30;
  const texto = [b.name || '', gl({es:'CUENTA', ca:'COMPTE', en:'BILL'}), nombre, '-'.repeat(ancho),
    ...order.items.map(l => `${fmtNum(l.qty)}x ${l.name}`.slice(0, ancho - 9).padEnd(ancho - 8) + fmtMoney(l.price*l.qty).padStart(8)),
    '-'.repeat(ancho), `${t('common.total')}: ${fmtMoney(final)}`, gl({es:'Esta cuenta no es una factura.', ca:'Aquest compte no és una factura.', en:'This bill is not an invoice.'})].join('\n');
  imprimirRollo(html, texto, gl({es:'Cuenta', ca:'Compte', en:'Bill'}));
}
function printRectificativa(saleId){
  const sale = (DB.sales||[]).find(s => s.id === saleId);
  if(sale && sale.rectificativa) printTicket(sale, {rectificativa:true});
}
// Asigna un número de factura secuencial (solo la primera vez) e imprime
// una factura simplificada con desglose de IVA según la configuración del ticket.
// "Factura": la FACTURA COMPLETA que pide un cliente empresa o
// profesional. Necesita su nombre o razón social, NIF y domicilio (art. 6
// RD 1619/2012), y como sustituye al ticket ya entregado, lo dice ("canje",
// art. 15). Se numera en su propia serie (F) la primera vez; volver a
// pedirla es una copia y se marca como tal.
function printInvoice(saleId){
  const sale = DB.sales.find(s => s.id === saleId);
  if(!sale) return;
  if(sale.facturaCompleta){ printTicket(sale, {factura:true, duplicado:true}); return; }
  const cli = sale.clientId ? (DB.clients||[]).find(c => c.id === sale.clientId) : null;
  openModal(`
    <div class="modal-header"><h3><i class="ti ti-file-invoice"></i> ${t('factura.completa.title')}</h3><button class="modal-close" onclick="closeModal()">&times;</button></div>
    <p class="txt-xs" style="color:var(--muted);margin:0 0 12px">${t('factura.completa.desc')}</p>
    <div class="field"><label>${t('factura.completa.nombre')}</label><input type="text" id="fc-nombre" value="${escapeHtml((cli && (cli.razonSocial||cli.name)) || sale.clienteNombre || '')}"></div>
    <div class="field-row">
      <div class="field"><label>${t('hr.libro.nif')}</label><input type="text" id="fc-nif" value="${escapeHtml((cli && cli.nif) || '')}" placeholder="B12345678"></div>
    </div>
    <div class="field"><label>${t('factura.completa.direccion')}</label><input type="text" id="fc-dir" value="${escapeHtml((cli && (cli.direccionFiscal||cli.address)) || '')}"></div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal()">${t('common.cancel')}</button>
      <button class="btn btn-primary" onclick="emitirFacturaCompleta(${saleId})"><i class="ti ti-printer"></i> ${t('factura.completa.emitir')}</button>
    </div>
  `);
}
function emitirFacturaCompleta(saleId){
  const sale = DB.sales.find(s => s.id === saleId);
  if(!sale || sale.facturaCompleta) return;
  const nombre = document.getElementById('fc-nombre').value.trim();
  const nif = document.getElementById('fc-nif').value.trim().toUpperCase();
  const direccion = document.getElementById('fc-dir').value.trim();
  if(!nombre || !nif || !direccion){ showToast(t('factura.completa.faltan')); return; }
  sale.facturaCompleta = {num: siguienteNumeroFactura('F', todayStr()), fecha: todayStr(), nombre, nif, direccion, sustituye: sale.ticketNum || ''};
  // Se recuerda en la ficha del cliente para la próxima vez.
  const cli = sale.clientId ? (DB.clients||[]).find(c => c.id === sale.clientId) : null;
  if(cli){ cli.nif = nif; cli.razonSocial = nombre; cli.direccionFiscal = direccion; }
  saveDB();
  closeModal();
  printTicket(sale, {factura:true});
}

// Abre el cliente de correo del usuario con el ticket en el cuerpo del mensaje.
async function sendTicketByEmail(saleId){
  const sale = DB.sales.find(s => s.id === saleId);
  if(!sale) return;
  const email = (await promptText(t('ticket.promptClientEmail'), '')||'').trim();
  if(!email) return;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ showToast(t('msg.invalidEmail')); return; }
  const subject = t('ticket.emailSubject').replace('${biz}', DB.business.name || 'GastroGoan');
  const body = buildTicketText(sale);
  window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  // mailto: no tiene un límite oficial, pero muchos gestores de correo/SO
  // truncan el cuerpo en algún punto entre 1500-2000 caracteres — con un
  // ticket largo (mesa con muchas líneas + desglose de IVA + pie + reseña)
  // el cliente podía recibir un email cortado a medias sin que nadie se
  // enterara. showToast solo muestra un aviso a la vez (el segundo pisa al
  // primero), así que se combina en un único mensaje en vez de avisar y
  // acto seguido taparlo con "Abriendo cliente de correo...".
  showToast(body.length > 1500 ? t('msg.emailTicketMightTruncate') : t('msg.openingEmail'));
}

// Tras registrar un cobro, deja elegir qué hacer con el ticket.
function openTicketDeliveryModal(saleId){
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-receipt"></i> ${t('ticket.chargeRegistered')}</h3>
      <button class="modal-close" onclick="closeModal();renderTPV()">&times;</button>
    </div>
    <p style="font-size:13px;color:var(--muted);margin-bottom:14px">${t('ticket.whatToDo')}</p>
    <div class="modal-footer" style="flex-wrap:wrap">
      <button class="btn" onclick="closeModal();renderTPV()"><i class="ti ti-x"></i> ${t('ticket.dontPrint')}</button>
      <button class="btn" onclick="sendTicketByEmail(${saleId})"><i class="ti ti-mail"></i> ${t('ticket.sendByEmail')}</button>
      <button class="btn" onclick="printInvoice(${saleId})"><i class="ti ti-file-invoice"></i> ${t('ticket.invoiceBtn')}</button>
      <button class="btn btn-primary" onclick="(()=>{const s=DB.sales.find(x=>x.id===${saleId});if(s)printTicket(s);})()"><i class="ti ti-printer"></i> ${t('ticket.printTicket')}</button>
      <button class="btn" onclick="(()=>{const s=DB.sales.find(x=>x.id===${saleId});if(s)printToThermalPrinter(buildTicketText(s));})()" title="${t('print.ticketHint')}"><i class="ti ti-device-usb"></i> ${t('print.ticketBtn')}</button>
      <button class="owner-only btn btn-danger" onclick="requestCancelSale(${saleId})" title="${t('title.cancelSale')}"><i class="ti ti-receipt-refund"></i> ${t('ticket.cancelSaleBtn')}</button>
    </div>
  `);
}

