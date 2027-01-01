// Ventana de impresión con un diseño consistente compartido por todos los
// informes "de oficina" de la app (cierre de caja, pedidos a proveedor,
// protocolos de limpieza, distribución del trabajo, fichas técnicas,
// escandallo, alérgenos, horarios, creaciones de I+D...). Antes era un
// volcado de Arial sin marca ni cuidado — el dueño lo pidió a nivel de la
// hoja de vale regalo (ver printGiftVoucher): logo/color del propio
// negocio, tipografía cuidada y una cabecera con presencia, para que lo
// que se entrega a un proveedor, un empleado o una inspección tenga un
// aspecto profesional, no de borrador.
/* ═══ IMPRESIÓN (12/11, pedido del dueño: «la foto no sale y se ve todo fatal») ═══
   La ventana de impresión se escribía y se mandaba a imprimir EN EL MISMO INSTANTE: la foto (un data: de varios MB) y las
   fuentes aún no estaban cargadas y el papel salía sin foto y con Arial. Ahora TODAS las ventanas de impresión pasan por
   `ggEsperarYImprimir`: esperan a que las imágenes estén decodificadas y a las fuentes (con un tope de 6 s para que nunca
   se quede colgada) y solo entonces imprimen. Las fuentes de la marca se piden a la propia app (carpeta fonts/), no a
   Google: así también salen con mala cobertura y la ventana no depende de una web externa. La ventana lleva una barra
   «Imprimir / Guardar PDF» (que NO sale en el papel) por si se cierra el diálogo y se quiere volver a abrir. */
function ggFuentesImpresionCss(){
  let base = '';
  try{ base = new URL('fonts/', location.href).href; }catch(e){}
  const f = (fam, peso, arch) => `@font-face{font-family:'${fam}';font-weight:${peso};font-style:normal;font-display:swap;src:url('${base}${arch}.woff2') format('woff2')}`;
  return [f('Schibsted Grotesk',400,'schibsted-grotesk-400-normal'), f('Schibsted Grotesk',500,'schibsted-grotesk-500-normal'),
    f('Schibsted Grotesk',600,'schibsted-grotesk-600-normal'), f('Schibsted Grotesk',700,'schibsted-grotesk-700-normal'),
    f('IBM Plex Mono',400,'ibm-plex-mono-400-normal'), f('IBM Plex Mono',500,'ibm-plex-mono-500-normal')].join('');
}
// CSS de la barra de la ventana (no se imprime) y su HTML.
const GG_BARRA_IMPRESION_CSS = '.pr-barra{position:sticky;top:0;z-index:5;display:flex;gap:8px;justify-content:flex-end;padding:10px 14px;background:#1C1A17}.pr-barra button{font:600 13px "Schibsted Grotesk",Arial,sans-serif;padding:9px 16px;border:1px solid #F1EFE9;background:#F1EFE9;color:#1C1A17;cursor:pointer}.pr-barra button.sec{background:none;color:#F1EFE9}@media print{.pr-barra{display:none!important}}';
function ggBarraImpresionHtml(){
  return `<div class="pr-barra"><button type="button" class="sec" onclick="window.close()">${gl({es:'Cerrar', ca:'Tancar', en:'Close'})}</button><button type="button" onclick="window.print()">${gl({es:'Imprimir / Guardar PDF', ca:'Imprimir / Desar PDF', en:'Print / Save as PDF'})}</button></div>`;
}
function ggEsperarYImprimir(win, opts){
  opts = opts || {};
  const esperar = () => {
    const doc = win.document || {};
    const imgs = [...(doc.images || [])].map(im => (im.complete && im.naturalWidth) ? (im.decode ? im.decode().catch(() => {}) : null)
      : new Promise(r => { im.addEventListener('load', () => r()); im.addEventListener('error', () => r()); }));
    const fuentes = (doc.fonts && doc.fonts.ready) ? doc.fonts.ready.catch(() => {}) : null;
    return Promise.race([Promise.all([...imgs, fuentes]), new Promise(r => setTimeout(r, 6000))]);
  };
  return esperar().then(() => new Promise(r => setTimeout(r, opts.retardo || 0))).then(() => {
    if(window.__ggSinImprimir) return;
    try{ win.focus(); win.print(); }catch(e){ if(opts.error) opts.error(e); }
  });
}
function printReportWindow(title, bodyHtml, opts={}){
  const win = window.open('', '_blank', opts.winSize || 'width=760,height=860');
  if(!win){ showToast(t('msg.allowPopupsPrint')); return; }
  const accent = (DB.business && DB.business.brandColor) || '#4A5D4E';
  const fechaGen = new Date().toLocaleString(localeActual(), {day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'});
  // Es un documento INTERNO del propio negocio (para un proveedor, un
  // empleado o una inspección) — no lleva nada de marca GastroGoan, el
  // papel es del negocio, no nuestro. Membrete sobrio de nombre + fecha
  // arriba, como una carta de verdad, en vez de una cabecera con avatar y
  // franja de color a modo de "plantilla de SaaS".
  win.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title>
    <style>
      ${ggFuentesImpresionCss()}
      ${GG_BARRA_IMPRESION_CSS}
      *{box-sizing:border-box}
      body{font-family:'Schibsted Grotesk',Arial,Helvetica,sans-serif;color:#1C1A17;margin:0;padding:0;font-size:13px;line-height:1.5;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
      .pr-page{max-width:${opts.landscape ? '1000px' : '720px'};margin:0 auto;padding:26px 6px 30px}
      .pr-letterhead{display:flex;justify-content:space-between;align-items:baseline;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:10.5px;color:#716C65;text-transform:uppercase;letter-spacing:.09em;margin-bottom:22px;padding-bottom:10px;border-bottom:1px solid #E7E2D9}
      .pr-header{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:6px;padding-bottom:14px;border-bottom:2px solid #1C1A17}
      .pr-logo{max-height:38px;max-width:130px;object-fit:contain;flex:none}
      h1{font-size:28px;margin:0 0 4px;font-weight:700;letter-spacing:-.03em;line-height:1.1;color:#1C1A17}
      .pr-subtitle{font-size:13px;color:#716C65;margin-top:2px}
      .pr-meta{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11px;color:#716C65;letter-spacing:.03em}
      h2{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11px;text-transform:uppercase;letter-spacing:.09em;color:${accent};font-weight:600;margin:20px 0 8px;padding-bottom:5px;border-bottom:1px solid #E7E2D9;break-after:avoid}
      h3{font-size:16px;font-weight:700;margin:22px 0 10px;color:#1C1A17;letter-spacing:-.01em;break-after:avoid}
      .pr-page p{margin:0 0 10px}
      .pr-page ul{margin:0 0 12px 18px}
      .pr-page ul li{margin-bottom:5px}
      table{width:100%;border-collapse:collapse;margin-bottom:8px}
      tr{break-inside:avoid}
      thead{display:table-header-group}
      th,td{padding:7px 6px;text-align:left;font-size:12.5px;vertical-align:top}
      th{font-family:'IBM Plex Mono',ui-monospace,monospace;font-weight:500;border-bottom:1px solid #1C1A17;text-transform:uppercase;font-size:10px;color:#716C65;letter-spacing:.07em}
      td{border-bottom:1px solid #EFEBE3}
      .pr-num{text-align:right;white-space:nowrap;font-family:'IBM Plex Mono',ui-monospace,monospace;font-variant-numeric:tabular-nums;font-weight:500}
      .pr-total-row td{font-weight:700;border-top:2px solid #1C1A17;border-bottom:none;padding-top:11px;font-size:14px}
      .pr-note{font-size:12px;color:#716C65;margin-top:6px}
      .pr-empty{font-size:12px;color:#716C65;padding:8px 0}
      .pr-divider{border-top:1px dashed #D5CFC4;margin:16px 0}
      ul.pr-steps{padding-left:20px;margin:0}
      ul.pr-steps li{margin-bottom:7px}
      .manual-step{display:flex;gap:10px;margin-bottom:8px;break-inside:avoid}
      .manual-step .sn{flex:none;width:22px;height:22px;border-radius:50%;background:${accent};color:#fff;display:flex;align-items:center;justify-content:center;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11px;font-weight:600}
      .manual-step .st{font-size:12.5px;line-height:1.5}
      .manual-tip,.manual-warning{background:#FAF8F4;border-left:3px solid ${accent};border-radius:0 3px 3px 0;padding:9px 13px;margin:12px 0;font-size:12px;break-inside:avoid}
      .manual-detail h4{font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:11px;color:#716C65;text-transform:uppercase;letter-spacing:.07em;margin:20px 0 8px}
      .pr-footer{margin-top:16px;padding-top:8px;border-top:1px solid #E7E2D9;font-family:'IBM Plex Mono',ui-monospace,monospace;font-size:10px;color:#716C65;letter-spacing:.04em}
      @media print{
        .pr-page{padding:0 2mm 0}
        .pr-footer{display:none}
        @page{${opts.landscape ? 'size:A4 landscape;' : ''}margin:12mm 12mm 16mm;@bottom-right{content:counter(page) " / " counter(pages);font-family:'IBM Plex Mono',monospace;font-size:9px;color:#716C65}@bottom-left{content:"${fechaGen.replace(/"/g, '')}";font-family:'IBM Plex Mono',monospace;font-size:9px;color:#716C65}}
      }
    </style>
    </head><body>
      ${ggBarraImpresionHtml()}
      <div class="pr-page">
        ${bodyHtml}
        <div class="pr-footer">${escapeHtml(fechaGen)}</div>
      </div>
    </body></html>`);
  win.document.close();
  ggEsperarYImprimir(win);
  return win;
}
// Cabecera común (membrete del negocio + título del informe + subtítulo
// opcional) para reutilizar en todos los printX() que usan printReportWindow.
// El logo es el que ya sube el negocio en Mi Negocio → Identidad; si no
// tiene, se omite sin más — nada de avatar ni inicial de relleno, que un
// membrete real no lleva eso cuando no hay logo, solo el nombre.
function printReportHeaderHtml(title, subtitle){
  const biz = DB.business || {};
  const bizName = biz.name || '';
  return `
    ${bizName && !biz.logo ? `<div class="pr-letterhead"><span>${escapeHtml(bizName)}</span></div>` : ''}
    <div class="pr-header">
      <div style="min-width:0">
        <h1>${escapeHtml(title)}</h1>
        ${subtitle ? `<div class="pr-subtitle">${subtitle}</div>` : ''}
      </div>
      ${biz.logo ? `<img class="pr-logo" src="${escapeHtml(biz.logo)}">` : ''}
    </div>
  `;
}

// «2026-11-10» → «mar, 10 nov 2026»: una fecha impresa se lee como una fecha, no como la guarda la base de datos.
function fechaImpresaLegible(ds){
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ds || '');
  if(!m) return ds || '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(localeActual(), {weekday:'short', day:'numeric', month:'short', year:'numeric'});
}
// Alias de fechaLegibleCorta (el helper común de la rama base) que usan los puntos de Cocina de este paquete.
function ggFechaCorta(ds){ return fechaLegibleCorta(ds); }
// «2026-11-10» → «10 nov 2026»: la misma idea, más corta (sin día de la semana) para chips y celdas estrechas de móvil. Cualquier
// texto que no sea una fecha ISO se devuelve tal cual.
/* La fecha para escribirle a un cliente: «sábado, 26 de diciembre». Los recordatorios de WhatsApp decían «el 2026-12-26». */
function fechaParaCliente(ds){
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ds || '');
  if(!m) return ds || '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(localeActual(), {weekday:'long', day:'numeric', month:'long'});
}
function fechaLegibleCorta(ds){
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(ds || '');
  if(!m) return ds || '';
  return new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(localeActual(), {day:'numeric', month:'short', year:'numeric'});
}
// Un color de marca oscuro (el verde oliva, un granate…) no se lee sobre fondo negro: se aclara hacia el blanco hasta tener contraste suficiente.
function ggAcentoSobreOscuro(hex){
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if(!m) return '#E9D9A6';
  let [r, g, b] = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
  const lum = (r, g, b) => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const fondo = lum(28, 26, 23);
  for(let k = 0; k <= 1; k += .05){
    const rr = Math.round(r + (255 - r) * k), gg = Math.round(g + (255 - g) * k), bb = Math.round(b + (255 - b) * k);
    if((lum(rr, gg, bb) + .05) / (fondo + .05) >= 5.5) return '#' + [rr, gg, bb].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  return '#F1EFE9';
}
// Lista de comprobación imprimible (protocolos de apertura/cierre, lavado de manos…): una fila por paso con su casilla, para tenerla
// en la pared o en una carpeta y marcarla a mano. Con fecha/responsable arriba, iniciales por paso y observaciones + firma al pie.
function printChecklistHtml(pasos, opts){
  opts = opts || {};
  const lbl = {
    fecha: gl({es:'Fecha', ca:'Data', en:'Date'}), resp: gl({es:'Responsable', ca:'Responsable', en:'Person in charge'}), turno: gl({es:'Turno', ca:'Torn', en:'Shift'}),
    paso: gl({es:'Paso', ca:'Pas', en:'Step'}), ini: gl({es:'Iniciales', ca:'Inicials', en:'Initials'}),
    obs: gl({es:'Observaciones', ca:'Observacions', en:'Notes'}), firma: gl({es:'Firma de quien revisa', ca:'Signatura de qui revisa', en:'Reviewer signature'})
  };
  return `
  <style>
    .cl-meta{display:flex;gap:18px;margin:14px 0 18px}
    .cl-meta div{flex:1;border-bottom:1.5px solid #1C1A17;padding-bottom:2px;min-height:30px}
    .cl-meta span{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#716C65}
    .cl-cab,.cl-fila{display:grid;grid-template-columns:22px 26px minmax(0,1fr) 72px;gap:0 12px;align-items:center}
    .cl-cab{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#716C65;border-bottom:1px solid #1C1A17;padding-bottom:6px}
    .cl-cab span:last-child{text-align:center}
    .cl-fila{padding:${opts.compacto ? '9px' : (pasos.length <= 9 ? '16px' : '12px')} 0;border-bottom:1px solid #E7E2D9;break-inside:avoid}
    .cl-box{width:18px;height:18px;border:1.6px solid #1C1A17;display:block}
    .cl-n{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:#716C65;text-align:right}
    .cl-t{font-size:${pasos.length <= 9 ? '16px' : '15px'};line-height:1.4}
    .cl-ini{height:22px;border-bottom:1px solid #1C1A17;display:block}
    .cl-pie{display:flex;gap:22px;margin-top:26px;break-inside:avoid}
    .cl-pie div{flex:1}
    .cl-pie span{font-family:'IBM Plex Mono',monospace;font-size:9.5px;letter-spacing:.08em;text-transform:uppercase;color:#716C65;display:block;margin-bottom:4px}
    .cl-lin{height:26px;border-bottom:1px solid #1C1A17}
  </style>
  <div class="cl-meta"><div><span>${lbl.fecha}</span></div><div><span>${lbl.resp}</span></div>${opts.sinTurno ? '' : `<div><span>${lbl.turno}</span></div>`}</div>
  <div class="cl-cab"><span></span><span></span><span>${lbl.paso}</span><span>${lbl.ini}</span></div>
  ${pasos.map((p, i) => `<div class="cl-fila"><span class="cl-box"></span><span class="cl-n">${i + 1}</span><span class="cl-t">${escapeHtml(p)}</span><span class="cl-ini"></span></div>`).join('')}
  <div class="cl-pie"><div style="flex:2"><span>${lbl.obs}</span><div class="cl-lin"></div><div class="cl-lin"></div></div><div><span>${lbl.firma}</span><div class="cl-lin" style="height:52px"></div></div></div>`;
}

/* ============== Tour virtual de bienvenida ==============
   Cada paso, además del texto, indica a qué pantalla ir (folder/view) y
   qué elemento resaltar (target), para que el tour navegue de verdad por
   la app y muestre en vivo lo que está explicando — no son diapositivas
   sueltas, es la app real usándose sola delante del usuario. "phase"
   agrupa los pasos en Introducción/Cocina/Sala/Gestión/Ayuda para la
   mini-navegación por fases de la burbuja (ver TOUR_PHASES). */
const TOUR_PHASES = [
  {key:'intro',   labelKey:'tour.phase.intro',   icon:'ti-confetti'},
  {key:'cocina',  labelKey:'tour.phase.cocina',  icon:'ti-tools-kitchen-2'},
  {key:'sala',    labelKey:'tour.phase.sala',    icon:'ti-device-desktop'},
  {key:'gestion', labelKey:'tour.phase.gestion', icon:'ti-layout-dashboard'},
  {key:'ayuda',   labelKey:'tour.phase.ayuda',   icon:'ti-lifebuoy'},
];
const TOUR_STEPS = [
  {icon:'ti-confetti', titleKey:'tour.s1.title', descKey:'tour.s1.desc', phase:'intro'},

  // ---- Cómo entra cada persona (pantallas de login, en modo demo) ----
  {icon:'ti-fingerprint', titleKey:'tour.s34.title', descKey:'tour.s34.desc', screen:'access-choice', target:'.access-choice-list', phase:'intro'},
  {icon:'ti-users', titleKey:'tour.s35.title', descKey:'tour.s35.desc', screen:'access-employee', target:'.access-card', phase:'intro'},
  {icon:'ti-user-shield', titleKey:'tour.s36.title', descKey:'tour.s36.desc', screen:'access-owner', target:'.access-card', phase:'intro'},
  {icon:'ti-building-store', titleKey:'tour.s37.title', descKey:'tour.s37.desc', screen:'business-select', target:'.bs-box', phase:'intro'},

  {icon:'ti-layout-grid', titleKey:'tour.s2.title', descKey:'tour.s2.desc', target:'.folder-grid', phase:'intro'},

  // ---- Cocina ----
  {icon:'ti-tools-kitchen-2', titleKey:'tour.s13.title', descKey:'tour.s13.desc', folder:'cocina', view:'carta', phase:'cocina'},
  {icon:'ti-download', titleKey:'tour.s14.title', descKey:'tour.s14.desc', folder:'cocina', view:'carta', phase:'cocina'},
  {icon:'ti-list-details', titleKey:'tour.s15.title', descKey:'tour.s15.desc', folder:'cocina', view:'carta', phase:'cocina'},
  {icon:'ti-building-factory-2', titleKey:'tour.s19.title', descKey:'tour.s19.desc', folder:'cocina', view:'megalista', phase:'cocina'},
  {icon:'ti-truck', titleKey:'tour.s47.title', descKey:'tour.s47.desc', folder:'cocina', view:'proveedores', phase:'cocina'},
  {icon:'ti-calculator', titleKey:'tour.s20.title', descKey:'tour.s20.desc', folder:'cocina', view:'escandallo', phase:'cocina'},
  {icon:'ti-clipboard-text', titleKey:'tour.s42.title', descKey:'tour.s42.desc', folder:'cocina', view:'fichas', phase:'cocina'},
  {icon:'ti-sparkles', titleKey:'tour.s48.title', descKey:'tour.s48.desc', folder:'cocina', view:'idr', phase:'cocina'},
  {icon:'ti-package', titleKey:'tour.s21.title', descKey:'tour.s21.desc', folder:'cocina', view:'stock', phase:'cocina'},
  {icon:'ti-truck-delivery', titleKey:'tour.s43.title', descKey:'tour.s43.desc', folder:'cocina', view:'pedidos', phase:'cocina'},
  {icon:'ti-clipboard-list', titleKey:'tour.s22.title', descKey:'tour.s22.desc', folder:'cocina', view:'horarios', phase:'cocina'},
  {icon:'ti-users', titleKey:'tour.s28.title', descKey:'tour.s28.desc', folder:'cocina', view:'horarios', phase:'cocina', sinFocoMovil:true},
  {icon:'ti-list-check', titleKey:'tour.s44.title', descKey:'tour.s44.desc', folder:'cocina', view:'distribucion', phase:'cocina'},
  {icon:'ti-spray', titleKey:'tour.s45.title', descKey:'tour.s45.desc', folder:'cocina', view:'limpieza', phase:'cocina'},
  {icon:'ti-bell-ringing', titleKey:'tour.s8.title', descKey:'tour.s8.desc', folder:'cocina', view:'comandascocina', phase:'cocina'},

  // ---- Sala ----
  {icon:'ti-device-desktop', titleKey:'tour.s46.title', descKey:'tour.s46.desc', folder:'sala', target:'#folder-modules', phase:'sala'},
  {icon:'ti-device-desktop', titleKey:'tour.s3.title', descKey:'tour.s3.desc', folder:'sala', view:'tpv', target:['.tp-cab', '#tpv-mesas-section'], phase:'sala'},
  {icon:'ti-calendar-event', titleKey:'tour.s4.title', descKey:'tour.s4.desc', folder:'sala', view:'tpv', target:['.tp-mesa', '#tpv-mesas-section'], phase:'sala'},
  {icon:'ti-receipt-2', titleKey:'tour.s5.title', descKey:'tour.s5.desc', folder:'sala', view:'tpv', target:['.tp-mesa', '#tpv-mesas-section'], phase:'sala', sinFocoMovil:true},
  {icon:'ti-adjustments', titleKey:'tour.s6.title', descKey:'tour.s6.desc', folder:'sala', view:'tpv', target:['.tp-mesa', '#tpv-mesas-section'], phase:'sala', sinFocoMovil:true},
  {icon:'ti-chef-hat', titleKey:'tour.s7.title', descKey:'tour.s7.desc', folder:'sala', view:'tpv', target:['.tp-mesa', '#tpv-mesas-section'], phase:'sala', sinFocoMovil:true},
  {icon:'ti-cash', titleKey:'tour.s9.title', descKey:'tour.s9.desc', folder:'sala', view:'tpv', target:['.tp-mesa', '#tpv-mesas-section'], phase:'sala', sinFocoMovil:true},
  {icon:'ti-shopping-bag', titleKey:'tour.s10.title', descKey:'tour.s10.desc', folder:'sala', view:'tpv', target:'#tpv-togo-section', phase:'sala'},
  {icon:'ti-world', titleKey:'tour.s11.title', descKey:'tour.s11.desc', folder:'sala', view:'tpv', target:'#tpv-online-toggle-btn', phase:'sala'},
  {icon:'ti-cash-register', titleKey:'tour.s12.title', descKey:'tour.s12.desc', folder:'sala', view:'tpv', target:'#tpv-close-cash-btn', phase:'sala'},
  {icon:'ti-calendar-plus', titleKey:'tour.s16.title', descKey:'tour.s16.desc', folder:'sala', view:'reservas', phase:'sala'},
  {icon:'ti-users', titleKey:'tour.s17.title', descKey:'tour.s17.desc', folder:'sala', view:'reservas', phase:'sala'},
  {icon:'ti-address-book', titleKey:'tour.s18.title', descKey:'tour.s18.desc', folder:'sala', view:'clientes', phase:'sala'},
  {icon:'ti-speakerphone', titleKey:'tour.s23.title', descKey:'tour.s23.desc', folder:'sala', view:'promocion', phase:'sala'},

  {icon:'ti-mail-forward', titleKey:'tour.s49.title', descKey:'tour.s49.desc', folder:'sala', view:'promocion', phase:'sala'},

  // ---- Gestión ----
  {icon:'ti-layout-dashboard', titleKey:'tour.s24.title', descKey:'tour.s24.desc', folder:'gestion', view:'dashboard', gestion:true, phase:'gestion'},
  {icon:'ti-coin', titleKey:'tour.s25.title', descKey:'tour.s25.desc', folder:'gestion', view:'economia', gestion:true, phase:'gestion'},
  {icon:'ti-building-store', titleKey:'tour.s26.title', descKey:'tour.s26.desc', folder:'gestion', view:'minegocio', gestion:true, phase:'gestion'},
  {icon:'ti-cloud', titleKey:'tour.s27.title', descKey:'tour.s27.desc', folder:'gestion', view:'minegocio', gestion:true, phase:'gestion', sinFocoMovil:true},

  // ---- Cabecera (siempre visible, en cualquier pantalla) ----
  {icon:'ti-home', titleKey:'tour.s38.title', descKey:'tour.s38.desc', target:['#app-logo-icon', '.app-header'], phase:'ayuda'},
  {icon:'ti-language', titleKey:'tour.s39.title', descKey:'tour.s39.desc', target:'#lang-btn', phase:'ayuda'},
  {icon:'ti-building-store', titleKey:'tour.s40.title', descKey:'tour.s40.desc', target:'#business-switch-btn', phase:'ayuda'},
  {icon:'ti-logout', titleKey:'tour.s41.title', descKey:'tour.s41.desc', target:'#logout-btn', phase:'ayuda'},
  {icon:'ti-messages', titleKey:'tour.s29.title', descKey:'tour.s29.desc', target:'#chat-fab', phase:'ayuda'},
  {icon:'ti-help-hexagon', titleKey:'tour.s30.title', descKey:'tour.s30.desc', target:'#help-fab', phase:'ayuda'},
  {icon:'ti-book', titleKey:'tour.s31.title', descKey:'tour.s31.desc', folder:'gestion', view:'manual', gestion:true, target:'.mnl-indice', phase:'ayuda'},

  // ---- Cierre ----
  {icon:'ti-rocket', titleKey:'tour.s33.title', descKey:'tour.s33.desc', phase:'ayuda', finale:true},
];
let tourStepIndex = 0;
let tourCurrentTargetEl = null;
let tourReflowHandler = null;
let tourKeyHandler = null;

function promptAppTour(){
  // El recorrido señala elementos concretos de la pantalla con una burbuja
  // encima — en un móvil, por pequeña que se haga, sigue tapando bastante
  // de lo que se está explicando. Se avisa antes de empezar, no se bloquea
  // (quien quiera verlo en el móvil igualmente puede).
  const mobileHint = window.innerWidth < 640
    ? `<p style="font-size:12.5px;color:var(--muted);margin-top:8px"><i class="ti ti-device-tablet"></i> ${escapeHtml(t('tour.prompt.mobileHint'))}</p>`
    : '';
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-map-2"></i> ${escapeHtml(t('tour.prompt.title'))}</h3>
    </div>
    <p>${escapeHtml(t('tour.prompt.desc'))}</p>
    ${mobileHint}
    <div class="modal-footer">
      <button class="btn" onclick="dismissTour()">${escapeHtml(t('tour.prompt.no'))}</button>
      <button class="btn btn-primary" onclick="startAppTour()"><i class="ti ti-player-play"></i> ${escapeHtml(t('tour.prompt.yes'))}</button>
    </div>
  `);
}
function dismissTour(){
  DB.business.tourSeen = true;
  saveDB();
  closeModal();
}
function startAppTour(){
  closeModal();
  tourStepIndex = 0;
  tourLastStepSignature = null;
  tourBuildChrome();
  renderTourStep();
}

/* Crea (una sola vez) los elementos fijos del tour: el velo que oscurece el
   resto de la pantalla y bloquea los clics, el "foco" recortado sobre el
   elemento que se está explicando, la flecha que lo conecta con la burbuja,
   y la propia burbuja. Antes solo existía la burbuja flotando siempre abajo
   del todo, sin nada que dirigiera la vista hacia lo que se estaba
   explicando de verdad. */
function tourBuildChrome(){
  if(!document.getElementById('tour-curtain')){
    const curtain = document.createElement('div');
    curtain.id = 'tour-curtain';
    curtain.className = 'tour-curtain';
    document.body.appendChild(curtain);
  }
  if(!document.getElementById('tour-overlay')){
    const overlay = document.createElement('div');
    overlay.id = 'tour-overlay';
    overlay.className = 'tour-overlay';
    document.body.appendChild(overlay);
  }
  if(!document.getElementById('tour-spotlight')){
    const spot = document.createElement('div');
    spot.id = 'tour-spotlight';
    spot.className = 'tour-spotlight';
    document.body.appendChild(spot);
  }
  if(!document.getElementById('tour-arrow')){
    const arrow = document.createElement('div');
    arrow.id = 'tour-arrow';
    arrow.className = 'tour-arrow';
    document.body.appendChild(arrow);
  }
  if(!document.getElementById('tour-bubble')){
    const b = document.createElement('div');
    b.id = 'tour-bubble';
    b.className = 'tour-bubble';
    document.body.appendChild(b);
  }
  requestAnimationFrame(() => document.getElementById('tour-overlay').classList.add('active'));
  const burbuja = document.getElementById('tour-bubble');
  if(burbuja){ burbuja.setAttribute('role', 'dialog'); burbuja.setAttribute('aria-live', 'polite'); burbuja.setAttribute('aria-label', t('tour.prompt.title')); }
  if(!tourKeyHandler){
    // Flechas para avanzar y retroceder, Escape para salir: se puede seguir el tour sin ratón.
    tourKeyHandler = e => {
      if(!document.getElementById('tour-bubble')) return;
      if(e.key === 'ArrowRight'){ e.preventDefault(); tourNext(); }
      else if(e.key === 'ArrowLeft'){ e.preventDefault(); tourPrev(); }
      else if(e.key === 'Escape'){ e.preventDefault(); finishTour(); }
    };
    document.addEventListener('keydown', tourKeyHandler);
  }
  if(!tourReflowHandler){
    tourReflowHandler = () => tourPositionUI();
    window.addEventListener('resize', tourReflowHandler);
    window.addEventListener('scroll', tourReflowHandler, true);
  }
}
function tourDestroyChrome(){
  // Por si el tour termina justo en un paso de pantalla de login/selector de
  // negocio: hay que devolver esas pantallas a su estado oculto normal, no
  // dejarlas visibles tapando la app real.
  hideAccessSelectScreen();
  hideBusinessSelectScreen();
  ['tour-curtain','tour-overlay','tour-spotlight','tour-arrow','tour-bubble'].forEach(id => {
    const el = document.getElementById(id);
    if(el) el.remove();
  });
  if(tourKeyHandler){ document.removeEventListener('keydown', tourKeyHandler); tourKeyHandler = null; }
  if(tourReflowHandler){
    window.removeEventListener('resize', tourReflowHandler);
    window.removeEventListener('scroll', tourReflowHandler, true);
    tourReflowHandler = null;
  }
}

/* Lleva la app a la pantalla del paso actual — de verdad, navegando como lo
   haría el usuario — y recuerda cuál es el elemento a enfocar para que
   tourPositionUI() pueda recortar el foco sobre él en cuanto termine de
   moverse/renderizarse. */
// Pantallas de login/selector de negocio (fuera del sistema de vistas de
// navigate()) que el tour puede mostrar como "demo" sin tocar la sesión
// real: solo cambian qué HTML se pinta dentro de su contenedor y si tiene
// la clase .hide, igual que ya hacen showAccessSelectScreen()/
// showBusinessSelectScreen() en el flujo normal de la app.
function tourShowScreen(screenKey){
  hideAccessSelectScreen();
  hideBusinessSelectScreen();
  if(screenKey === 'access-choice'){ accessScreenMode = 'choice'; renderAccessScreen(); }
  else if(screenKey === 'access-employee'){ accessScreenMode = 'employee'; renderAccessScreen(); }
  else if(screenKey === 'access-owner'){ accessScreenMode = 'owner'; renderAccessScreen(); }
  else if(screenKey === 'business-select'){ showBusinessSelectScreen(); }
}

/* Segunda mitad de tourGoToStep: hace el cambio de pantalla de verdad
   (screen/view/folder/home), resuelve el elemento a enfocar y arranca el
   posicionamiento — separado en su propia función para poder retrasarlo
   hasta que la cortina de transición ya esté cubriendo la pantalla. */
function tourApplyStep(step){
  if(step.gestion){
    if(!ownerUnlocked) tourOwnerUnlockedByTour = true;
    ownerUnlocked = true;
    const lockBtn = document.getElementById('lock-btn');
    if(lockBtn) lockBtn.style.display = '';
  }else if(tourOwnerUnlockedByTour){
    // Solo volvemos a bloquear Gestión al salir del paso si fue el propio
    // tour quien la desbloqueó — antes se quedaba desbloqueada sin PIN
    // durante el resto del tour aunque ya no se estuviera en un paso de
    // gestión, y solo se relockeaba al terminar el tour del todo.
    ownerUnlocked = false;
    tourOwnerUnlockedByTour = false;
    const lockBtn = document.getElementById('lock-btn');
    if(lockBtn) lockBtn.style.display = 'none';
  }
  if(step.screen){
    tourShowScreen(step.screen);
  }else{
    hideAccessSelectScreen();
    hideBusinessSelectScreen();
    if(step.folder) currentFolder = step.folder;
    if(step.view) navigate(step.view);
    else if(step.folder) navigate('folder');
    else navigate('home');
  }

  // Si el paso no trae un target explícito, se intenta primero la primera
  // ".card" real de la vista (más concreta y vistosa para el foco) y solo
  // si no hay ninguna se cae a la vista entera. OJO: esto tiene que ser un
  // fallback en JS, no un selector con coma — "A .card, A" con querySelector
  // no prioriza lo específico, devuelve el primero en orden del documento,
  // y como el contenedor A aparece ANTES que sus propios hijos, siempre
  // "ganaba" la vista entera y el foco acababa siendo gigante (tapando la
  // pantalla casi entera, sin recorte real que se notara).
  // `target` puede ser un selector o una lista de selectores probados en orden (el primero que exista y se vea).
  // Sin objetivo, se resalta el primer BLOQUE de contenido de la pantalla (lo que hay justo debajo del título),
  // que es lo que de verdad se está explicando — no la pantalla entera ni un recuadro de otro diseño.
  const visible = n => { if(!n) return false; const r = n.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  let el = null;
  // Pasos que explican algo que NO existe en la pantalla de fondo (la comanda de una mesa, una pestaña interna): en móvil
  // enmarcar «la primera mesa» o un bloque cualquiera era un recuadro que no era lo explicado (vídeo del 15/11). Sin foco.
  const sinFoco = !!(step.sinFocoMovil && window.innerWidth < 640);
  if(sinFoco){
    tourCurrentTargetEl = null;
    return null;
  }
  if(step.target){
    const lista = Array.isArray(step.target) ? step.target : [step.target];
    for(const sel of lista){ const n = document.querySelector(sel); if(visible(n)){ el = n; break; } }
    if(!el) el = document.querySelector(lista[0]);
  }else if(step.view){
    const vista = document.getElementById('view-' + step.view);
    // El primer bloque VISIBLE y con algo escrito dentro: un contenedor vacío o de solo huecos salía como un recuadro oscuro sin nada.
    const conTexto = n => visible(n) && (n.innerText || '').trim().length > 0 && n.getBoundingClientRect().height >= 40;
    const bloque = vista && [...vista.children].find(n => !n.matches('.btn-back,.view-title,.view-subtitle,script,style') && conTexto(n));
    el = bloque || (vista && (vista.querySelector('.card') || vista));
  }else if(step.folder){
    el = document.querySelector('#folder-modules .module-card') || document.querySelector('.folder-card.folder-' + step.folder);
  }
  tourCurrentTargetEl = el || null;
  return el;
}

function tourGoToStep(step){
  tourCurrentTargetEl = null;
  const curtain = document.getElementById('tour-curtain');
  const changesScreen = tourLastStepSignature !== tourStepSignature(step);
  tourLastStepSignature = tourStepSignature(step);
  if(!changesScreen){
    // Mismo destino que el paso anterior (p.ej. varios pasos seguidos
    // dentro del TPV): no hace falta cortina ni reflow, solo reposicionar
    // sobre el nuevo target dentro de la misma pantalla ya visible.
    const el = tourApplyStep(step);
    setTimeout(() => tourPositionUI({ajustar: true}), el ? 120 : 0);
    return;
  }
  // Cambia de pantalla de verdad: cortina de transición — la mostramos
  // primero, esperamos a que la animación de opacidad termine, hacemos el
  // cambio real (navigate()/screen) con la pantalla ya tapada, y solo
  // entonces la retiramos mientras se posiciona el foco sobre lo nuevo.
  if(curtain) curtain.classList.add('active');
  setTimeout(() => {
    const el = tourApplyStep(step);
    setTimeout(() => {
      if(curtain) curtain.classList.remove('active');
      tourPositionUI({ajustar: true});
    }, el ? 160 : 120);
  }, curtain ? 180 : 0);
}
// Identifica "a qué pantalla lleva este paso" (no el paso exacto) para
// saber si hace falta cortina de transición o el paso anterior ya estaba
// en la misma pantalla y solo cambia el elemento resaltado.
function tourStepSignature(step){
  return step.screen ? ('screen:'+step.screen) : (step.view ? ('view:'+step.view) : (step.folder ? ('folder:'+step.folder) : 'home'));
}
let tourLastStepSignature = null;

/* Coloca el foco (spotlight), la flecha y la burbuja según dónde esté AHORA
   MISMO tourCurrentTargetEl — se llama tanto al cambiar de paso como en
   cada resize/scroll mientras el tour está activo, para que el foco no se
   quede descolgado del elemento real si la pantalla se mueve. */
/* Desplaza lo explicado (en la ventana o en el contenedor con scroll en el que esté) para que quede en la franja LIBRE de la
   pantalla — la que la burbuja no ocupa. Antes se centraba en toda la pantalla y, en un móvil, la hoja inferior lo tapaba. */
function tourScrollTarget(el, topMargin, bottomLimit){
  const r = el.getBoundingClientRect();
  const alto = Math.max(40, bottomLimit - topMargin);
  const dy = r.height <= alto ? (r.top - topMargin) - (alto - r.height) / 2 : r.top - topMargin;
  if(Math.abs(dy) < 2) return;
  let sc = el.parentElement;
  while(sc && sc !== document.body && sc !== document.documentElement){
    const o = getComputedStyle(sc).overflowY;
    if((o === 'auto' || o === 'scroll') && sc.scrollHeight > sc.clientHeight + 2) break;
    sc = sc.parentElement;
  }
  if(!sc || sc === document.body || sc === document.documentElement) window.scrollBy(0, dy); else sc.scrollTop += dy;
}

/* La burbuja NUNCA tapa lo que explica (8/11, el dueño: «cuando explica las letras tapa lo que está mostrando»).
   · Móvil (< 640 px): una hoja fija abajo del todo; antes de pintar el foco se desplaza el elemento a la franja libre de arriba
     y el foco se recorta por donde empieza la hoja.
   · PC y tablet: la burbuja va al lado (derecha, izquierda, debajo o encima) en el primer sitio donde cabe SIN solaparse con el
     elemento. Si el elemento es enorme (una pantalla entera) y no hay sitio, la burbuja se ACOPLA a un lateral y el foco se recorta
     para no pasar por debajo de ella.
   Se llama al cambiar de paso (opts.ajustar = true: también desplaza) y en cada resize/scroll (solo recoloca). */
function tourPositionUI(opts){
  const spot = document.getElementById('tour-spotlight');
  const arrow = document.getElementById('tour-arrow');
  const bubble = document.getElementById('tour-bubble');
  if(!spot || !bubble) return;
  const ajustar = !!(opts && opts.ajustar);
  const vw = window.innerWidth, vh = window.innerHeight;
  const vvh = window.visualViewport ? window.visualViewport.height : vh;
  const movil = vw < 640;
  const el = tourCurrentTargetEl;
  const medir = () => el ? el.getBoundingClientRect() : null;
  const valido = r => r && r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < vh;
  let rect = medir();
  // Lo explicado existe pero un paso anterior dejó la pantalla desplazada y queda fuera de la vista: se trae a la vista antes de decidir que
  // «no hay nada que resaltar» (con una pantalla más alta —p. ej. el TPV con su franja de pedidos— el foco se perdía y el paso salía en blanco).
  if(ajustar && el && rect && rect.width > 0 && rect.height > 0 && !(rect.bottom > 0 && rect.top < vh)){
    try{ el.scrollIntoView({block: 'center'}); }catch(e){}
    rect = medir();
  }

  if(!valido(rect)){
    spot.classList.add('no-target'); spot.classList.add('active');
    spot.style.top = '50%'; spot.style.left = '50%'; spot.style.width = '0px'; spot.style.height = '0px';
    if(arrow) arrow.style.display = 'none';
    bubble.classList.remove('tour-bubble-sheet', 'tour-bubble-sheet-top', 'tour-bubble-dock');
    // En móvil, un paso sin foco usa la MISMA hoja compacta de abajo (sin cambiar de forma entre pasos); solo el final/primero van centrados.
    const step = TOUR_STEPS[tourStepIndex];
    if(movil && step && !step.finale && tourStepIndex > 0){
      bubble.classList.remove('tour-bubble-centered'); bubble.classList.add('tour-bubble-sheet');
      bubble.style.top = 'auto'; bubble.style.left = '0px';
      const desc = bubble.querySelector('.tour-bubble-desc'), mas = bubble.querySelector('.tour-mas');
      if(desc && mas){ const abierto = bubble.classList.contains('tour-texto-abierto'); mas.hidden = !abierto && desc.scrollHeight <= desc.clientHeight + 1; }
      return;
    }
    bubble.classList.add('tour-bubble-centered');
    return;
  }
  const pad = 10;
  bubble.classList.remove('tour-bubble-centered');
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight;

  // ── Móvil: hoja inferior ──
  if(movil){
    bubble.classList.add('tour-bubble-sheet'); bubble.classList.remove('tour-bubble-dock');
    bubble.style.top = 'auto'; bubble.style.left = '0px';
    // «Leer más» solo si el texto recortado a 3 renglones de verdad no cabe entero.
    const desc = bubble.querySelector('.tour-bubble-desc'), mas = bubble.querySelector('.tour-mas');
    if(desc && mas){ const abierto = bubble.classList.contains('tour-texto-abierto'); mas.hidden = !abierto && desc.scrollHeight <= desc.clientHeight + 1; }
    if(arrow) arrow.style.display = 'none';
    const bhHoja = bubble.offsetHeight;   // ya con la clase de hoja (y el texto recortado): se mide DESPUÉS de ponerla
    const limite = vh - bhHoja - 14;
    bubble.classList.remove('tour-bubble-sheet-top');
    if(ajustar && el){ tourScrollTarget(el, 72, limite); rect = medir(); }
    // Si la página no deja subir lo explicado por encima de la hoja (ya está al final del scroll), la hoja pasa ARRIBA en vez de
    // taparlo: queda enfrente, en el hueco libre de la mitad que no ocupa el elemento.
    let arriba = rect.top - pad, abajo = Math.min(rect.bottom + pad, limite - 6);
    if(rect.bottom + pad > limite - 6 && rect.top - pad > bhHoja + 14){
      bubble.classList.add('tour-bubble-sheet-top');
      abajo = rect.bottom + pad;
    }
    spot.classList.remove('no-target'); spot.classList.add('active');
    spot.style.top = Math.max(arriba, 4) + 'px'; spot.style.left = Math.max(rect.left - pad, 4) + 'px';
    spot.style.width = Math.min(rect.width + pad * 2, vw - 8) + 'px';
    spot.style.height = Math.max(40, abajo - Math.max(arriba, 4)) + 'px';
    return;
  }
  bubble.classList.remove('tour-bubble-sheet', 'tour-bubble-sheet-top');

  // ── PC y tablet ──
  if(ajustar && el){ tourScrollTarget(el, 14, vh - 14); rect = medir(); }
  const r = {l: rect.left - pad, t: rect.top - pad, r: rect.right + pad, b: rect.bottom + pad};
  const hueco = 18, m = 14;
  const clampY = y => Math.max(m, Math.min(y, vh - bh - m));
  const clampX = x => Math.max(m, Math.min(x, vw - bw - m));
  const cx = (r.l + r.r) / 2;
  const candidatos = {
    derecha:   {ok: r.r + hueco + bw + m <= vw,  x: r.r + hueco,        y: clampY((r.t + r.b) / 2 - bh / 2), flecha: 'left'},
    izquierda: {ok: r.l - hueco - bw - m >= 0,   x: r.l - hueco - bw,   y: clampY((r.t + r.b) / 2 - bh / 2), flecha: 'right'},
    debajo:    {ok: r.b + hueco + bh + m <= vh,  x: clampX(cx - bw / 2), y: r.b + hueco,                       flecha: 'bottom'},
    encima:    {ok: r.t - hueco - bh - m >= 0,   x: clampX(cx - bw / 2), y: r.t - hueco - bh,                  flecha: 'top'},
  };
  const orden = cx < vw / 2 ? ['derecha', 'debajo', 'encima', 'izquierda'] : ['izquierda', 'debajo', 'encima', 'derecha'];
  const elegido = orden.find(k => candidatos[k].ok);
  spot.classList.remove('no-target'); spot.classList.add('active');
  if(elegido){
    const c = candidatos[elegido];
    bubble.classList.remove('tour-bubble-dock');
    bubble.style.left = c.x + 'px'; bubble.style.top = c.y + 'px';
    spot.style.top = r.t + 'px'; spot.style.left = r.l + 'px'; spot.style.width = (r.r - r.l) + 'px'; spot.style.height = (r.b - r.t) + 'px';
    if(arrow){
      arrow.style.display = '';
      arrow.className = 'tour-arrow tour-arrow-' + c.flecha;
      if(c.flecha === 'left' || c.flecha === 'right'){
        arrow.style.left = (c.flecha === 'left' ? c.x - 10 : c.x + bw) + 'px';
        arrow.style.top = Math.max(c.y + 16, Math.min((r.t + r.b) / 2 - 9, c.y + bh - 34)) + 'px';
      }else{
        arrow.style.left = Math.max(c.x + 18, Math.min(cx - 9, c.x + bw - 28)) + 'px';
        arrow.style.top = (c.flecha === 'bottom' ? c.y - 9 : c.y + bh + 1) + 'px';
      }
    }
    return;
  }
  // No cabe al lado de nada: se acopla a un lateral y el foco se recorta para no pasar por debajo.
  const aLaIzq = r.l > vw * 0.5;
  bubble.classList.add('tour-bubble-dock');
  bubble.style.top = clampY(Math.max(m, (vh - bh) / 2)) + 'px';
  bubble.style.left = (aLaIzq ? m : vw - bw - m) + 'px';
  if(arrow) arrow.style.display = 'none';
  const izq = aLaIzq ? Math.max(r.l, bw + m * 2) : r.l;
  const der = aLaIzq ? r.r : Math.min(r.r, vw - bw - m * 2);
  spot.style.top = Math.max(r.t, 4) + 'px'; spot.style.left = izq + 'px';
  spot.style.width = Math.max(60, der - izq) + 'px'; spot.style.height = Math.max(40, Math.min(r.b, vh - 4) - Math.max(r.t, 4)) + 'px';
}

// Fase a la que pertenece el paso actual, y su índice dentro de TOUR_PHASES
// (para pintar la mini-navegación de fases arriba de la burbuja).
function tourPhaseIndex(phaseKey){ return TOUR_PHASES.findIndex(p => p.key === phaseKey); }
// Salta directamente al primer paso de una fase — permite repasar solo
// "Sala" o solo "Gestión" sin tener que darle a Siguiente 20 veces.
function tourJumpToPhase(phaseKey){
  const idx = TOUR_STEPS.findIndex(s => s.phase === phaseKey);
  if(idx === -1) return;
  tourStepIndex = idx;
  renderTourStep();
}

function renderTourStep(){
  const step = TOUR_STEPS[tourStepIndex];
  tourGoToStep(step);

  const bubble = document.getElementById('tour-bubble');
  if(!bubble) return;
  const pct = Math.round(((tourStepIndex+1) / TOUR_STEPS.length) * 100);
  const curPhaseIdx = tourPhaseIndex(step.phase);
  const phasePills = TOUR_PHASES.map((p,i) => {
    const state = i === curPhaseIdx ? 'current' : (i < curPhaseIdx ? 'done' : '');
    return `<button class="tour-phase-pill ${state}" onclick="tourJumpToPhase('${p.key}')" title="${escapeHtml(t(p.labelKey))}"><i class="ti ${p.icon}"></i><span>${escapeHtml(t(p.labelKey))}</span></button>`;
  }).join('');

  bubble.classList.remove('tour-bubble-anim', 'tour-texto-abierto');
  bubble.classList.toggle('tour-bubble-finale', !!step.finale);
  void bubble.offsetWidth; // fuerza reflow para poder relanzar la animación de entrada en cada paso
  bubble.classList.add('tour-bubble-anim');

  bubble.innerHTML = `
    ${step.finale ? '' : `<div class="tour-phase-nav">${phasePills}</div>`}
    <div class="tour-bubble-head">
      <div class="tour-icon-badge ${step.finale?'tour-icon-badge-finale':''}"><i class="ti ${step.icon}"></i></div>
      <div style="flex:1;min-width:0">
        <h3>${escapeHtml(t(step.titleKey))}</h3>
        ${step.finale ? '' : `<div class="tour-step-count">${t('tour.stepCount').replace('${n}', tourStepIndex+1).replace('${total}', TOUR_STEPS.length)}</div>`}
      </div>
      <button class="modal-close" onclick="finishTour()" aria-label="${escapeHtml(t('common.close'))}">&times;</button>
    </div>
    <p class="tour-bubble-desc">${escapeHtml(t(step.descKey))}</p>
    ${step.finale ? '' : `<button type="button" class="tour-mas" onclick="tourAlternarTexto()">${escapeHtml(t('tour.more'))}</button>`}
    ${step.finale ? '' : `<div class="tour-progress"><div class="tour-progress-fill" style="width:${pct}%"></div></div>`}
    <div class="modal-footer tour-bubble-footer">
      ${step.finale
        ? `<button class="btn btn-primary" style="width:100%" onclick="finishTour()"><i class="ti ti-rocket"></i> ${escapeHtml(t('tour.finale.cta'))}</button>`
        : `
          ${tourStepIndex > 0 ? `<button class="btn btn-sm" onclick="tourPrev()"><i class="ti ti-arrow-left"></i> ${escapeHtml(t('common.prev'))}</button>` : `<button class="btn btn-sm" onclick="finishTour()">${escapeHtml(t('common.skip'))}</button>`}
          <button class="btn btn-primary btn-sm" onclick="tourNext()">${escapeHtml(t('common.next'))} <i class="ti ti-arrow-right"></i></button>
        `}
    </div>
  `;
}
/* Hoja del móvil: el texto va recortado a 3 renglones y este botón lo despliega (y lo vuelve a recoger). Los botones Anterior/Siguiente
   no se mueven nunca: el cuerpo es lo único que hace scroll. */
function tourAlternarTexto(){
  const b = document.getElementById('tour-bubble'); if(!b) return;
  const abierto = b.classList.toggle('tour-texto-abierto');
  const btn = b.querySelector('.tour-mas'); if(btn) btn.textContent = t(abierto ? 'tour.less' : 'tour.more');
  tourPositionUI();
}
function tourNext(){ tourStepIndex = Math.min(tourStepIndex+1, TOUR_STEPS.length-1); renderTourStep(); }
function tourPrev(){ tourStepIndex = Math.max(tourStepIndex-1, 0); renderTourStep(); }
function finishTour(){
  DB.business.tourSeen = true;
  saveDB();
  tourDestroyChrome();
  tourCurrentTargetEl = null;
  // Solo bloqueamos Gestión aquí si fue el propio tour quien la desbloqueó.
  // Si el usuario ya la había desbloqueado de verdad con su PIN antes de
  // empezar el tour, terminar el tour no debe deshacer ese desbloqueo real.
  if(tourOwnerUnlockedByTour){
    ownerUnlocked = false;
    tourOwnerUnlockedByTour = false;
    const lockBtn = document.getElementById('lock-btn');
    if(lockBtn) lockBtn.style.display = 'none';
  }
  goHome();
}

/* ============== Centro de ayuda / Asistente ============== */
const HELP_FAQS = [
  { keywords:{es:['grupo','pedir en grupo','dividir la cuenta','cada uno paga','pagar mi parte','qr mesa grupo'],
      ca:['grup','demanar en grup','dividir el compte','cadascú paga','pagar la meva part','qr taula grup'],
      en:['group','group order','split the bill','everyone pays','pay my share','table qr group']},
    answers:{
      es:'El <strong>pedido en grupo</strong> deja que varios comensales de una mesa pidan desde su móvil (QR de mesa) y que cada uno pague su parte con tarjeta. Se enciende en <strong>Mi Negocio</strong>, en la tarjeta del QR de mesa (casilla «Pedido en grupo»); necesita tu nube propia y las reglas de Firebase al día, y la tarjeta te lo comprueba. En el TPV ves quién ha pedido, pagado o debe, puedes expulsar a alguien y, con todo cobrado, pulsas <strong>Cerrar mesa</strong>: no se cierra sola.',
      ca:'La <strong>comanda en grup</strong> deixa que diversos comensals d\'una taula demanin des del seu mòbil (QR de taula) i que cadascú pagui la seva part amb targeta. S\'encén a <strong>El Meu Negoci</strong>, a la targeta del QR de taula (casella «Comanda en grup»); necessita el teu núvol propi i les regles de Firebase al dia, i la targeta t\'ho comprova. Al TPV veus qui ha demanat, pagat o deu, pots expulsar algú i, amb tot cobrat, prems <strong>Tancar taula</strong>: no es tanca sola.',
      en:'<strong>Group ordering</strong> lets several guests at a table order from their phones (table QR) and each pay their own share by card. Turn it on in <strong>My Business</strong>, in the table QR card (the «Group ordering» checkbox); it needs your own cloud and up-to-date Firebase rules, and the card checks it for you. In the POS you see who ordered, paid or owes, you can remove someone and, once everything is collected, press <strong>Close table</strong>: it does not close by itself.'
    }},
  { keywords:{es:['abrir mesa','abrir una mesa','mesa nueva','nueva mesa','tipo de cliente','cliente de paso'],
      ca:['obrir taula','obrir una taula','taula nova','nova taula','tipus de client','client de pas'],
      en:['open table','open a table','new table','customer type','walk-in']},
    answers:{
      es:'Para abrir una mesa, pulsa sobre ella en el <strong>TPV</strong>. Te preguntará si el cliente es <strong>"de paso"</strong> (indicas el número de comensales) o <strong>"tiene reserva"</strong> (eliges una reserva de hoy y se rellena todo automáticamente). Luego pulsa "Aceptar" para crear la comanda.',
      ca:'Per obrir una taula, prem-hi al <strong>TPV</strong>. Et preguntarà si el client és <strong>"de pas"</strong> (indiques el nombre de comensals) o <strong>"té reserva"</strong> (tries una reserva d\'avui i s\'omple tot automàticament). Després prem "Acceptar" per crear la comanda.',
      en:'To open a table, tap it in the <strong>POS</strong>. It will ask whether the customer is a <strong>"walk-in"</strong> (you enter the number of guests) or <strong>"has a reservation"</strong> (you pick today\'s reservation and everything fills in automatically). Then tap "Accept" to create the order.' } },
  { keywords:{es:['tiene reserva','asignar reserva al abrir','vincular reserva con mesa','reserva a la mesa'],
      ca:['te reserva','assignar reserva en obrir','vincular reserva amb taula','reserva a la taula'],
      en:['has a reservation','assign reservation when opening','link reservation to table','reservation to the table']},
    answers:{
      es:'Si al abrir una mesa eliges <strong>"Tiene reserva"</strong>, selecciona la reserva de la lista (solo aparecen las reservas de hoy aún no llegadas). Se rellenan automáticamente el cliente y el número de personas, la reserva se marca como "Llegó" y, si no tenía mesa asignada, se le asigna esta.',
      ca:'Si en obrir una taula tries <strong>"Té reserva"</strong>, selecciona la reserva de la llista (només apareixen les reserves d\'avui encara no arribades). S\'omplen automàticament el client i el nombre de persones, la reserva es marca com "Ha arribat" i, si no tenia taula assignada, se li assigna aquesta.',
      en:'If when opening a table you choose <strong>"Has a reservation"</strong>, select the reservation from the list (only today\'s not-yet-arrived reservations appear). The customer and party size fill in automatically, the reservation is marked as "Arrived" and, if it had no table assigned, this one is assigned.' } },
  { keywords:{es:['añadir plato','agregar plato','añadir un plato','poner un plato','pedir un plato'],
      ca:['afegir plat','agregar plat','afegir un plat','posar un plat','demanar un plat'],
      en:['add dish','add a dish','add an item','order a dish','add item to order']},
    answers:{
      es:'Dentro de la comanda, toca un plato de la carta (organizada por secciones) para añadirlo. Si lo tocas varias veces se suma la cantidad. Usa los botones <strong>+</strong> y <strong>−</strong> para ajustar unidades, y el menú <strong>⋯</strong> de la línea para quitarla.',
      ca:'Dins de la comanda, toca un plat de la carta (organitzada per seccions) per afegir-lo. Si el toques diverses vegades se suma la quantitat. Usa els botons <strong>+</strong> i <strong>−</strong> per ajustar unitats, i el menú <strong>⋯</strong> de la línia per treure-la.',
      en:'Inside the order, tap a dish from the menu (organized by sections) to add it. Tapping it again increases the quantity. Use the <strong>+</strong> and <strong>−</strong> buttons to adjust units, and the <strong>⋯</strong> menu on the line to remove it.' } },
  { keywords:{es:['extra','extra queso','modificador','modificadores','añadir extra','extra al plato'],
      ca:['extra','extra formatge','modificador','modificadors','afegir extra','extra al plat'],
      en:['extra','extra cheese','modifier','modifiers','add extra','extra on a dish']},
    answers:{
      es:'Si un plato tiene extras configurados (ej. "Extra queso"), al añadirlo se abre una ventana donde marcas los extras que quieras y se suman a su precio. Para configurar extras nuevos en un plato, entra en <strong>Oferta Gastronómica</strong>, abre el plato y pulsa el botón <strong>"Extras"</strong> — desde ahí también puedes editar el nombre o el precio de uno ya creado, no solo añadir o borrar.',
      ca:'Si un plat té extres configurats (ex. "Extra formatge"), en afegir-lo s\'obre una finestra on marques els extres que vulguis i se sumen al seu preu. Per configurar extres nous en un plat, entra a <strong>Oferta Gastronòmica</strong>, obre el plat i prem el botó <strong>"Extres"</strong> — des d\'allà també pots editar el nom o el preu d\'un ja creat, no només afegir-lo o esborrar-lo.',
      en:'If a dish has extras configured (e.g. "Extra cheese"), adding it opens a window where you check the extras you want and they\'re added to its price. To configure new extras on a dish, go to <strong>Menu Offering</strong>, open the dish and tap the <strong>"Extras"</strong> button — from there you can also edit the name or price of one you already created, not just add or delete it.' } },
  { keywords:{es:['nota','notas','sin cebolla','comentario del plato','comentarios'],
      ca:['nota','notes','sense ceba','comentari del plat','comentaris'],
      en:['note','notes','no onion','dish comment','comments']},
    answers:{
      es:'Para dejar una nota en un plato (ej. "sin cebolla"), pulsa el menú <strong>⋯</strong> de su línea en la comanda y elige <strong>Notas</strong>: escribes una nota libre o tocas una de las frases rápidas. La nota aparece debajo del plato y también se ve en la pantalla de cocina.',
      ca:'Per deixar una nota en un plat (ex. "sense ceba"), prem el menú <strong>⋯</strong> de la seva línia a la comanda i tria <strong>Notes</strong>: escrius una nota lliure o toques una de les frases ràpides. La nota apareix sota el plat i també es veu a la pantalla de cuina.',
      en:'To leave a note on a dish (e.g. "no onion"), tap the <strong>⋯</strong> menu on its line in the order and choose <strong>Notes</strong>: write a free note or tap one of the quick phrases. The note appears under the dish and is also shown on the kitchen screen.' } },
  { keywords:{es:['editar nota','cambiar nota','modificar nota','corregir nota'],
      ca:['editar nota','canviar nota','modificar nota','corregir nota'],
      en:['edit note','change note','modify note','update note']},
    answers:{
      es:'En la comanda, cada línea de plato tiene un menú <strong>⋯</strong>. Pulsa <strong>Notas</strong> para abrir, editar o borrar la nota de ese plato en cualquier momento.',
      ca:'A la comanda, cada línia de plat té un menú <strong>⋯</strong>. Prem <strong>Notes</strong> per obrir, editar o esborrar la nota d\'aquest plat en qualsevol moment.',
      en:'In the order, each dish line has a <strong>⋯</strong> menu. Tap <strong>Notes</strong> to open, edit or clear the note for that dish at any time.' } },
  { keywords:{es:['tanda','tandas','marchar','marchar a cocina','enviar a cocina','primeros y segundos'],
      ca:['torn','torns','enviar a cuina','enviar la comanda','primers i segons'],
      en:['course','courses','send to kitchen','fire course','starters and mains']},
    answers:{
      es:'Puedes agrupar los platos en <strong>tandas</strong> (primeros, segundos, postres...) para controlar el ritmo del servicio. Cuando una tanda esté lista para prepararse, pulsa <strong>"Marchar a cocina"</strong> y aparecerá al instante en Comandas Cocina.',
      ca:'Pots agrupar els plats en <strong>torns</strong> (primers, segons, postres...) per controlar el ritme del servei. Quan un torn estigui llest per preparar-se, prem <strong>"Enviar a cuina"</strong> i apareixerà a l\'instant a Comandes Cuina.',
      en:'You can group dishes into <strong>courses</strong> (starters, mains, desserts...) to control the pace of service. When a course is ready to be prepared, tap <strong>"Send to kitchen"</strong> and it will instantly appear on the Kitchen Orders screen.' } },
  { keywords:{es:['comandas cocina','pantalla cocina','en preparacion','listo para servir','ver comandas'],
      ca:['comandes cuina','pantalla cuina','en preparacio','llest per servir','veure comandes'],
      en:['kitchen orders','kitchen screen','preparing','ready to serve','view orders']},
    answers:{
      es:'En <strong>Comandas Cocina</strong> se ven en tiempo real todos los platos marchados desde sala. Dentro de cada mesa o pedido, se agrupan en bloques: primero todo lo pedido de Carta (con el nombre de cada carta), y luego cada Menú aparte, con su propia cabecera. Cocina puede marcar cada plato o cada bloque entero como <strong>"En preparación"</strong> y <strong>"Listo"</strong>, y sala lo verá al instante para servirlo. Si alguien se equivoca de toque, el botón general <strong>"Deshacer"</strong> revierte el último movimiento (de un plato o de un bloque entero), incluso si la comanda ya está cerrada.',
      ca:'A <strong>Comandes Cuina</strong> es veuen en temps real tots els plats enviats des de sala. Dins de cada taula o comanda, s\'agrupen en blocs: primer tot el demanat de Carta (amb el nom de cada carta), i després cada Menú a part, amb la seva pròpia capçalera. Cuina pot marcar cada plat o cada bloc sencer com <strong>"En preparació"</strong> i <strong>"Llest"</strong>, i sala ho veurà a l\'instant per servir-lo. Si algú s\'equivoca de toc, el botó general <strong>"Desfer"</strong> reverteix l\'últim moviment (d\'un plat o d\'un bloc sencer), fins i tot si la comanda ja està tancada.',
      en:'On the <strong>Kitchen Orders</strong> screen you see in real time all dishes sent from the dining room. Within each table or order, dishes are grouped into blocks: first everything ordered from the à la carte menu (with each menu\'s name), then each combo menu separately, with its own header. The kitchen can mark each dish, or a whole block at once, as <strong>"Preparing"</strong> and <strong>"Ready"</strong>, and the dining room will see it instantly to serve it. If a tap was a mistake, the general <strong>"Undo"</strong> button reverts the last move (a single dish or a whole block), even after the order has already been closed.' } },
  { keywords:{es:['cobrar','cobro','dividir cuenta','metodo de pago','cerrar comanda','cerrar mesa','pagar'],
      ca:['cobrar','cobrament','dividir compte','metode de pagament','tancar comanda','tancar taula','pagar'],
      en:['charge','checkout','split the bill','payment method','close order','close table','pay']},
    answers:{
      es:'Cuando el cliente termina, abre la comanda y pulsa <strong>"Cobrar"</strong>. Puedes dividir la cuenta, aplicar descuentos y elegir el método de pago (efectivo, tarjeta...). Al cerrar, la venta se registra automáticamente en Gestión Económica y el Panel de Control.',
      ca:'Quan el client acaba, obre la comanda i prem <strong>"Cobrar"</strong>. Pots dividir el compte, aplicar descomptes i triar el mètode de pagament (efectiu, targeta...). En tancar, la venda es registra automàticament a Gestió Econòmica i al Tauler de Control.',
      en:'When the customer is done, open the order and tap <strong>"Charge"</strong>. You can split the bill, apply discounts and choose the payment method (cash, card...). Once closed, the sale is automatically recorded in Financial Management and the Dashboard.' } },
  { keywords:{es:['take away','para llevar','recogida','recoger pedido'],
      ca:['take away','per emportar','recollida','recollir comanda'],
      en:['take away','takeaway','pickup','collect order']},
    answers:{
      es:'En el TPV pulsa <strong>"Pedido Express"</strong> y elige <strong>"Para recoger"</strong>. Funciona igual que una mesa: añades platos, extras y notas, y cobras al finalizar. Si el cliente da su teléfono y ya es cliente registrado, el pedido queda vinculado a su ficha (suma puntos de fidelidad).',
      ca:'Al TPV prem <strong>"Comanda Express"</strong> i tria <strong>"Per recollir"</strong>. Funciona igual que una taula: afegeixes plats, extres i notes, i cobres al final. Si el client dona el seu telèfon i ja és client registrat, la comanda queda vinculada a la seva fitxa (suma punts de fidelitat).',
      en:'In the POS tap <strong>"Express Order"</strong> and choose <strong>"Pickup"</strong>. It works just like a table: add dishes, extras and notes, and charge at the end. If the customer gives their phone and is already a registered client, the order gets linked to their record (earns loyalty points).' } },
  { keywords:{es:['delivery','a domicilio','reparto','envio a domicilio','reparto propio','repartidor'],
      ca:['delivery','a domicili','repartiment','enviament a domicili','repartiment propi','repartidor'],
      en:['delivery','home delivery','order to be delivered','own delivery','delivery rider']},
    answers:{
      es:'En el TPV pulsa <strong>"Pedido Express"</strong> y elige <strong>"A domicilio"</strong>. Indica dirección y si lo reparte una plataforma externa (Glovo, Uber Eats...) o tu propio negocio ("Reparto propio", pudiendo asignar qué repartidor lo lleva). El coste de envío de Mi Negocio solo se cobra si es reparto propio. Si programas una hora de entrega, el pedido no aparece en el TPV hasta una hora antes.',
      ca:'Al TPV prem <strong>"Comanda Express"</strong> i tria <strong>"A domicili"</strong>. Indica l\'adreça i si ho reparteix una plataforma externa (Glovo, Uber Eats...) o el teu propi negoci ("Repartiment propi", podent assignar quin repartidor ho porta). El cost d\'enviament d\'El Meu Negoci només es cobra si és repartiment propi. Si programes una hora d\'entrega, la comanda no apareix al TPV fins una hora abans.',
      en:'In the POS tap <strong>"Express Order"</strong> and choose <strong>"Delivery"</strong>. Enter the address and whether it\'s delivered by an external platform (Glovo, Uber Eats...) or your own business ("Own delivery", letting you assign which rider does it). The delivery fee from My Business only applies for own delivery. If you schedule a delivery time, the order won\'t show up in the POS until one hour before.' } },
  { keywords:{es:['pedido online','pedidos online','aceptar pedido','rechazar pedido','pedidos pendientes'],
      ca:['comanda en linia','comandes en linia','acceptar comanda','rebutjar comanda','comandes pendents'],
      en:['online order','online orders','accept order','reject order','pending orders']},
    answers:{
      es:'Si tienes pedidos online activados, los nuevos pedidos llegan a una bandeja de <strong>pendientes</strong> dentro del TPV. Desde ahí puedes <strong>aceptarlos</strong> (se convierten en Take Away/Delivery) o <strong>rechazarlos</strong> si no puedes atenderlos.',
      ca:'Si tens comandes en línia activades, les noves comandes arriben a una safata de <strong>pendents</strong> dins del TPV. Des d\'allà les pots <strong>acceptar</strong> (es converteixen en Take Away/Delivery) o <strong>rebutjar</strong> si no les pots atendre.',
      en:'If you have online orders enabled, new orders arrive in a <strong>pending</strong> tray inside the POS. From there you can <strong>accept</strong> them (they become a Take Away/Delivery order) or <strong>reject</strong> them if you can\'t fulfil them.' } },
  { keywords:{es:['cierre de caja','arqueo','cuadre de caja','cerrar caja','efectivo esperado'],
      ca:['tancament de caixa','arqueig','quadre de caixa','tancar caixa','efectiu esperat'],
      en:['cash closure','cash count','close the register','expected cash','cash register closure']},
    answers:{
      es:'Al terminar el turno, abre el <strong>Cierre de caja</strong> (dentro de TPV). La app calcula el efectivo esperado según las ventas en efectivo del día; introduces el efectivo contado y guarda el resultado. Todo el histórico queda guardado.',
      ca:'En acabar el torn, obre el <strong>Tancament de caixa</strong> (dins del TPV). L\'app calcula l\'efectiu esperat segons les vendes en efectiu del dia; introdueixes l\'efectiu comptat i desa el resultat. Tot l\'històric queda desat.',
      en:'At the end of the shift, open the <strong>Cash closure</strong> (inside the POS). The app calculates the expected cash based on the day\'s cash sales; enter the counted cash and save the result. The full history is saved.' } },
  { keywords:{es:['carta','crear carta','seccion de la carta','añadir plato a la carta','varias cartas'],
      ca:['carta','crear carta','seccio de la carta','afegir plat a la carta','diverses cartes'],
      en:['menu','create menu','menu section','add dish to menu','multiple menus']},
    answers:{
      es:'En <strong>Oferta Gastronómica</strong> puedes crear varias cartas (comida, bebida, brunch...) organizadas en secciones. Dentro de cada sección añade platos con su nombre y precio. La carta activa es la que se usa en el TPV y en pedidos online.',
      ca:'A <strong>Oferta Gastronòmica</strong> pots crear diverses cartes (menjar, begudes, brunch...) organitzades en seccions. Dins de cada secció afegeix plats amb el seu nom i preu. La carta activa és la que s\'usa al TPV i en comandes en línia.',
      en:'In <strong>Menu Offering</strong> you can create several menus (food, drinks, brunch...) organized into sections. Inside each section, add dishes with their name and price. The active menu is the one used in the POS and online orders.' } },
  { keywords:{es:['agotado','no disponible','marcar plato','plato sin stock'],
      ca:['esgotat','no disponible','marcar plat','plat sense estoc'],
      en:['sold out','not available','mark dish','out of stock dish']},
    answers:{
      es:'En <strong>Oferta Gastronómica</strong>, abre el plato y marca el interruptor de <strong>"Disponible"</strong>. Si lo desmarcas (agotado), ese plato no podrá pedirse desde el TPV ni desde los pedidos online hasta que vuelvas a activarlo.',
      ca:'A <strong>Oferta Gastronòmica</strong>, obre el plat i marca l\'interruptor de <strong>"Disponible"</strong>. Si el desmarques (esgotat), aquest plat no es podrà demanar des del TPV ni des de les comandes en línia fins que el tornis a activar.',
      en:'In <strong>Menu</strong>, open the dish and toggle the <strong>"Available"</strong> switch. If you turn it off (sold out), that dish can\'t be ordered from the POS or online orders until you enable it again.' } },
  { keywords:{es:['configurar extra','extras en carta','precio extra','añadir extra al plato','doble carne'],
      ca:['configurar extra','extres a la carta','preu extra','afegir extra al plat','doble carn'],
      en:['configure extra','extras in menu','extra price','add extra to dish','double meat']},
    answers:{
      es:'Para configurar extras de un plato, ve a <strong>Oferta Gastronómica</strong>, abre ese plato y pulsa el botón <strong>"Extras"</strong>. Ahí puedes añadir opciones con nombre y precio (ej. "Extra queso" +1€, "Doble carne" +2€), y también editar o borrar las que ya tenías.',
      ca:'Per configurar extres d\'un plat, vés a <strong>Oferta Gastronòmica</strong>, obre aquest plat i prem el botó <strong>"Extres"</strong>. Allà pots afegir opcions amb nom i preu (ex. "Extra formatge" +1€, "Doble carn" +2€), i també editar o esborrar les que ja tenies.',
      en:'To configure extras for a dish, go to <strong>Menu</strong>, open that dish and tap the <strong>"Extras"</strong> button. There you can add options with a name and price (e.g. "Extra cheese" +1€, "Double meat" +2€), and also edit or delete the ones you already have.' } },
  { keywords:{es:['importar plato','importar del escandallo','escandallo a carta','traer plato del escandallo'],
      ca:['importar plat','importar de l\'escandall','escandall a carta','portar plat de l\'escandall'],
      en:['import dish','import from costing','costing to menu','bring dish from costing']},
    answers:{
      es:'Para no escribir los platos dos veces, en <strong>Oferta Gastronómica</strong> puedes importarlos directamente desde el <strong>Escandallo</strong> (ya con su coste calculado). Solo tienes que indicar el precio de venta.',
      ca:'Per no escriure els plats dues vegades, a <strong>Oferta Gastronòmica</strong> els pots importar directament des de l\'<strong>Escandall</strong> (ja amb el seu cost calculat). Només has d\'indicar el preu de venda.',
      en:'To avoid entering dishes twice, in <strong>Menu Offering</strong> you can import them directly from <strong>Costing</strong> (already with their cost calculated). You just need to set the selling price.' } },
  { keywords:{es:['menu','menus','menu del dia','combo','grupo de opciones','menu de precio fijo'],
      ca:['menu','menus','menu del dia','combo','grup d\'opcions','menu de preu fix'],
      en:['combo menu','combo menus','daily menu','set menu','option group','fixed price menu']},
    answers:{
      es:'En <strong>Menús</strong> puedes crear menús de precio fijo (ej. "Menú del día") agrupando platos en grupos de opciones (ej. "Primero a elegir entre 3"). El cliente elige una opción de cada grupo y se cobra el precio único del menú.',
      ca:'A <strong>Menús</strong> pots crear menús de preu fix (ex. "Menú del dia") agrupant plats en grups d\'opcions (ex. "Primer a triar entre 3"). El client tria una opció de cada grup i es cobra el preu únic del menú.',
      en:'In <strong>Combo Menus</strong> you can create fixed-price menus (e.g. "Daily menu") by grouping dishes into option groups (e.g. "Starter — choose 1 of 3"). The customer picks one option from each group and is charged the menu\'s single price.' } },
  { keywords:{es:['crear reserva','nueva reserva','hacer una reserva','reservar mesa','añadir reserva'],
      ca:['crear reserva','nova reserva','fer una reserva','reservar taula','afegir reserva'],
      en:['create reservation','new reservation','make a reservation','book a table','add reservation']},
    answers:{
      es:'En <strong>Reservas</strong>, pulsa "Nueva reserva" e indica fecha, hora, número de personas y elige un cliente de tu base de datos (o crea uno nuevo ahí mismo). Puedes añadir notas como alergias o peticiones especiales.',
      ca:'A <strong>Reserves</strong>, prem "Nova reserva" i indica data, hora, nombre de persones i tria un client de la teva base de dades (o crea\'n un de nou allà mateix). Pots afegir notes com al·lèrgies o peticions especials.',
      en:'In <strong>Reservations</strong>, tap "New reservation" and enter the date, time, party size and pick a customer from your database (or create a new one right there). You can add notes such as allergies or special requests.' } },
  { keywords:{es:['asignar mesa a reserva','mesa a la reserva','elegir mesa para reserva'],
      ca:['assignar taula a reserva','taula a la reserva','triar taula per a reserva'],
      en:['assign table to reservation','table for reservation','choose table for reservation']},
    answers:{
      es:'Desde la vista de día en <strong>Reservas</strong>, abre la reserva y asigna una mesa con antelación. Si no la asignas, se asignará automáticamente al abrir la mesa correspondiente en el TPV.',
      ca:'Des de la vista de dia a <strong>Reserves</strong>, obre la reserva i assigna una taula amb antelació. Si no l\'assignes, s\'assignarà automàticament en obrir la taula corresponent al TPV.',
      en:'From the day view in <strong>Reservations</strong>, open the reservation and assign a table in advance. If you don\'t assign one, it will be assigned automatically when opening the corresponding table in the POS.' } },
  { keywords:{es:['llegada','ha llegado','marcar llegada','llego el cliente','cliente llego'],
      ca:['arribada','ha arribat','marcar arribada','ha arribat el client','client arribat'],
      en:['arrival','has arrived','mark arrival','customer arrived','guest arrived']},
    answers:{
      es:'En la vista de día de <strong>Reservas</strong> hay una columna "Llegada" con un botón para marcar manualmente si el cliente ha llegado. Normalmente esto se marca solo, automáticamente, al abrir su mesa en el TPV con esa reserva.',
      ca:'A la vista de dia de <strong>Reserves</strong> hi ha una columna "Arribada" amb un botó per marcar manualment si el client ha arribat. Normalment això es marca sol, automàticament, en obrir la seva taula al TPV amb aquesta reserva.',
      en:'In the day view of <strong>Reservations</strong> there\'s an "Arrived" column with a button to manually mark whether the customer has arrived. This is normally marked automatically when opening their table in the POS with that reservation.' } },
  { keywords:{es:['añadir cliente','nuevo cliente','crear cliente','ficha de cliente','dar de alta cliente'],
      ca:['afegir client','nou client','crear client','fitxa de client','donar d\'alta client'],
      en:['add customer','new customer','create customer','customer profile','register customer']},
    answers:{
      es:'En <strong>Clientes</strong>, pulsa "Nuevo cliente" y rellena su nombre, teléfono, email, alergias y notas. También puedes crear un cliente nuevo directamente desde la pantalla de Reservas.',
      ca:'A <strong>Clients</strong>, prem "Nou client" i omple el seu nom, telèfon, email, al·lèrgies i notes. També pots crear un client nou directament des de la pantalla de Reserves.',
      en:'In <strong>Customers</strong>, tap "New customer" and fill in their name, phone, email, allergies and notes. You can also create a new customer directly from the Reservations screen.' } },
  { keywords:{es:['puntos','fidelizacion','puntos de fidelidad','programa de puntos'],
      ca:['punts','fidelitzacio','punts de fidelitat','programa de punts'],
      en:['points','loyalty','loyalty points','points program']},
    answers:{
      es:'Cada cliente tiene una ficha con sus <strong>puntos de fidelización</strong>. Puedes consultarlos y editarlos desde su ficha en <strong>Clientes</strong>.',
      ca:'Cada client té una fitxa amb els seus <strong>punts de fidelització</strong>. Pots consultar-los i editar-los des de la seva fitxa a <strong>Clients</strong>.',
      en:'Each customer has a profile with their <strong>loyalty points</strong>. You can view and edit them from their profile in <strong>Customers</strong>.' } },
  { keywords:{es:['mega lista','ingrediente','proveedor','añadir ingrediente','lista de ingredientes'],
      ca:['mega llista','ingredient','proveidor','afegir ingredient','llista d\'ingredients'],
      en:['master list','ingredient','supplier','add ingredient','ingredients list']},
    answers:{
      es:'La <strong>Mega Lista</strong> centraliza todos tus ingredientes con su unidad y precio de compra, vinculados a tus proveedores. Es la base que usa el Escandallo para calcular el coste real de cada plato.',
      ca:'La <strong>Mega Llista</strong> centralitza tots els teus ingredients amb la seva unitat i preu de compra, vinculats als teus proveïdors. És la base que usa l\'Escandall per calcular el cost real de cada plat.',
      en:'The <strong>Master List</strong> centralizes all your ingredients with their unit and purchase price, linked to your suppliers. It\'s the foundation Costing uses to calculate the real cost of each dish.' } },
  { keywords:{es:['ficha tecnica','escandallo','coste del plato','margen','calcular coste'],
      ca:['fitxa tecnica','escandall','cost del plat','marge','calcular cost'],
      en:['technical sheet','costing','dish cost','margin','calculate cost']},
    answers:{
      es:'En <strong>Escandallo</strong> calculas el coste de cada plato indicando los ingredientes y cantidades de la Mega Lista: la app te da el coste por ración, el margen y el food cost. La ficha para cocinar (paso a paso, alérgenos y fotos) está en <strong>Fichas Técnicas</strong>.',
      ca:'A <strong>Escandall</strong> calcules el cost de cada plat indicant els ingredients i quantitats de la Mega Llista: l\'app et dona el cost per ració, el marge i el food cost. La fitxa per cuinar (pas a pas, al·lèrgens i fotos) és a <strong>Fitxes Tècniques</strong>.',
      en:'In <strong>Costing</strong> you work out the cost of each dish from the ingredients and quantities in the Master List: the app gives you cost per portion, margin and food cost. The sheet for cooking (step by step, allergens and photos) is in <strong>Technical Sheets</strong>.' } },
  { keywords:{es:['stock','inventario','pedido a proveedor','stock minimo','existencias'],
      ca:['estoc','inventari','comanda a proveidor','estoc minim','existencies'],
      en:['stock','inventory','purchase order','minimum stock','supplies']},
    answers:{
      es:'En <strong>Stock</strong> controlas el inventario de tu almacén y defines niveles mínimos. En <strong>Pedidos</strong> generas pedidos a proveedores cuando un ingrediente esté por debajo de ese mínimo.',
      ca:'A <strong>Estoc</strong> controles l\'inventari del teu magatzem i defineixes nivells mínims. A <strong>Comandes</strong> generes comandes a proveïdors quan un ingredient estigui per sota d\'aquest mínim.',
      en:'In <strong>Stock</strong> you control your storeroom inventory and set minimum levels. In <strong>Orders</strong> you generate purchase orders to suppliers when an ingredient drops below that minimum.' } },
  { keywords:{es:['horario del personal','turnos','distribucion del trabajo','tareas del equipo','horario de trabajo'],
      ca:['horari del personal','torns','distribucio de la feina','tasques de l\'equip','horari de treball'],
      en:['staff schedule','shifts','work distribution','team tasks','work schedule']},
    answers:{
      es:'En <strong>Horario del Personal</strong> organizas los turnos de tu equipo, y en <strong>Distribución del Trabajo</strong> repartes las tareas diarias entre los empleados de cada turno.',
      ca:'A <strong>Horari del Personal</strong> organitzes els torns del teu equip, i a <strong>Distribució de la Feina</strong> reparteixes les tasques diàries entre els empleats de cada torn.',
      en:'In <strong>Staff Schedule</strong> you organize your team\'s shifts, and in <strong>Work Distribution</strong> you distribute daily tasks among employees in each shift.' } },
  { keywords:{es:['limpieza','plan de limpieza','appcc','protocolo de higiene'],
      ca:['neteja','pla de neteja','appcc','protocol d\'higiene'],
      en:['cleaning','cleaning plan','haccp','hygiene protocol']},
    answers:{
      es:'En <strong>Plan de Limpieza</strong> gestionas los checklists de limpieza e higiene (APPCC) para asegurar que todo queda en orden tras cada turno.',
      ca:'A <strong>Pla de Neteja</strong> gestiones els checklists de neteja i higiene (APPCC) per assegurar que tot queda en ordre després de cada torn.',
      en:'In <strong>Cleaning Plan</strong> you manage cleaning and hygiene checklists (HACCP) to ensure everything is in order after each shift.' } },
  { keywords:{es:['promocion','marketing','redes sociales','promociones','descuento en promocion'],
      ca:['promocio','marketing','xarxes socials','promocions','descompte a promocio'],
      en:['promotion','marketing','social media','promotions','discount in promotion']},
    answers:{
      es:'En <strong>Promoción</strong> puedes preparar contenido y campañas de marketing, y también crear promociones con <strong>efecto real en el TPV</strong>: marca "Aplica un descuento real", elige un plato/bebida y un %, y ese descuento se aplicará solo al pedirlo ese día (durante todo el día, no por franja horaria). Puedes marcar "Se repite cada semana" para que no haga falta recrearla. Si dos promociones con descuento coinciden en el mismo plato y fecha, la app avisa al guardar para que no compitan sin que te enteres. (Este módulo solo lo puede abrir el propietario.)',
      ca:'A <strong>Promoció</strong> pots preparar contingut i campanyes de màrqueting, i també crear promocions amb <strong>efecte real al TPV</strong>: marca "Aplica un descompte real", tria un plat/beguda i un %, i aquest descompte s\'aplicarà sol en demanar-lo aquell dia (tot el dia, no per franja horària). Pots marcar "Es repeteix cada setmana" perquè no calgui recrear-la. Si dues promocions amb descompte coincideixen en el mateix plat i data, l\'app avisa en desar perquè no competeixin sense que te n\'adonis. (Aquest mòdul només el pot obrir el propietari.)',
      en:'In <strong>Promotion</strong> you can prepare marketing content and campaigns, and also create promotions with a <strong>real effect at the till</strong>: tick "Applies a real discount", pick a dish/drink and a %, and that discount is applied automatically when it\'s ordered that day (all day long, not a specific time slot). You can tick "Repeats every week" so you don\'t have to recreate it. If two discounted promotions target the same dish on the same date, the app warns you when saving so they don\'t silently compete. (Only the owner can open this module.)' } },
  { keywords:{es:['panel de control','dashboard','kpi','resumen del negocio','indicadores'],
      ca:['tauler de control','dashboard','kpi','resum del negoci','indicadors'],
      en:['dashboard','kpi','business overview','indicators']},
    answers:{
      es:'El <strong>Panel de Control</strong> muestra de un vistazo cómo va tu negocio: ventas del día, comparativas, resultado del mes, punto de equilibrio y alertas automáticas. (Este módulo solo lo puede abrir el propietario.)',
      ca:'El <strong>Tauler de Control</strong> mostra d\'una ullada com va el teu negoci: vendes del dia, comparatives, resultat del mes, punt d\'equilibri i alertes automàtiques. (Aquest mòdul només el pot obrir el propietari.)',
      en:'The <strong>Dashboard</strong> shows at a glance how your business is doing: daily sales, comparisons, monthly result, break-even point and automatic alerts. (Only the owner can open this module.)' } },
  { keywords:{es:['gasto','ingreso','gestion economica','punto de equilibrio','resultado del mes','gastos e ingresos'],
      ca:['despesa','ingres','gestio economica','punt d\'equilibri','resultat del mes','despeses i ingressos'],
      en:['expense','income','financial management','break-even point','monthly result','expenses and income']},
    answers:{
      es:'En <strong>Gestión Económica</strong> registras gastos e ingresos. La app calcula automáticamente tu cuenta de resultados y tu punto de equilibrio (cuánto necesitas vender para cubrir costes). (Este módulo solo lo puede abrir el propietario.)',
      ca:'A <strong>Gestió Econòmica</strong> registres despeses i ingressos. L\'app calcula automàticament el teu compte de resultats i el teu punt d\'equilibri (quant necessites vendre per cobrir costos). (Aquest mòdul només el pot obrir el propietari.)',
      en:'In <strong>Financial Management</strong> you record expenses and income. The app automatically calculates your profit and loss statement and break-even point (how much you need to sell to cover costs). (Only the owner can open this module.)' } },
  { keywords:{es:['pin','contraseña','bloquear','clave de acceso','cambiar pin','modo edicion','tipos de pin','cuantos pin'],
      ca:['pin','contrasenya','bloquejar','clau d\'acces','canviar pin','mode edicio','tipus de pin'],
      en:['pin','password','lock','access code','change pin','edit mode','types of pin']},
    answers:{
      es:'GastroGoan usa <strong>tres claves distintas</strong>, cada una para una cosa: 1) tu <strong>usuario y PIN de propietario</strong> (6-12 letras o números), con el que entras tú y que es lo único que da acceso a Gestión (Mi Negocio y Gestión Económica); 2) el <strong>PIN de cada empleado</strong> (4 dígitos), para entrar en su área y fichar; y 3) el <strong>modo edición</strong> de Cocina/Sala, que el propietario delega a un empleado concreto marcando «Puede entrar en modo edición» en su ficha — así ese empleado edita turnos y stock de su propia área con su propio PIN, sin entrar nunca a Gestión. <strong>Si olvidas tu PIN:</strong> en la pantalla de entrada pulsa <strong>«¿Olvidaste tu PIN?»</strong>, escribe el email que vinculaste a tu cuenta y abre el enlace que te llega: ahí eliges un PIN nuevo, que vale en todos tus aparatos. Si nunca vinculaste un email, escribe el código maestro que te dio GastroGoan en el campo del PIN, en un aparato donde ya hayas entrado.',
      ca:'GastroGoan fa servir <strong>tres claus diferents</strong>, cadascuna per a una cosa: 1) el teu <strong>usuari i PIN de propietari</strong> (6-12 lletres o números), amb què entres tu i que és l\'únic que dona accés a Gestió (El Meu Negoci i Gestió Econòmica); 2) el <strong>PIN de cada empleat</strong> (4 dígits), per entrar a la seva àrea i fitxar; i 3) el <strong>mode edició</strong> de Cuina/Sala, que el propietari delega a un empleat concret marcant «Pot entrar en mode edició» a la seva fitxa — així aquest empleat edita torns i estoc de la seva pròpia àrea amb el seu propi PIN, sense entrar mai a Gestió. <strong>Si oblides el PIN:</strong> a la pantalla d\'entrada prem <strong>«Has oblidat el teu PIN?»</strong>, escriu l\'email que vas vincular al teu compte i obre l\'enllaç que t\'arriba: allà tries un PIN nou, que val a tots els teus aparells. Si mai no vas vincular cap email, escriu el codi mestre que et va donar GastroGoan al camp del PIN, en un aparell on ja hagis entrat.',
      en:'GastroGoan uses <strong>three different keys</strong>, each for one thing: 1) your <strong>owner username and PIN</strong> (6-12 letters or numbers), which you use to sign in and which is the only thing that opens Management (My Business and Financial Management); 2) each <strong>employee\'s PIN</strong> (4 digits), to enter their area and clock in; and 3) the Kitchen/Floor <strong>edit mode</strong>, which the owner delegates to a specific employee by ticking «Can unlock edit mode» on their record — that employee edits shifts and stock of their own area with their own PIN, never entering Management. <strong>If you forget your PIN:</strong> on the sign-in screen press <strong>"Forgot your PIN?"</strong>, type the email you linked to your account and open the link you receive: there you choose a new PIN, which works on all your devices. If you never linked an email, type the master code GastroGoan gave you in the PIN field, on a device where you have already signed in.' } },
  { keywords:{es:['nube','firebase','sincronizar','copia de seguridad','conectar la nube','base de datos propia'],
      ca:['nuvol','firebase','sincronitzar','copia de seguretat','connectar el nuvol','base de dades propia'],
      en:['cloud','firebase','sync','backup','connect cloud','own database']},
    answers:{
      es:'En <strong>Mi Negocio</strong> conectas tu propia nube (Firebase) para sincronizar y respaldar automáticamente todos tus datos entre dispositivos. Es obligatorio configurarla la primera vez que usas la app. Para saber si funciona de verdad, pulsa el indicador <strong>«Nube conectada»</strong> de la cabecera y luego <strong>«Probar mi nube ahora»</strong>: escribe un dato, lo lee de vuelta y te dice si llega. Si algo falla, sale una franja roja bajo la cabecera. (Mi Negocio solo lo puede abrir el propietario.)',
      ca:'A <strong>El Meu Negoci</strong> connectes el teu propi núvol (Firebase) per sincronitzar i fer còpia de seguretat automàtica de totes les teves dades entre dispositius. És obligatori configurar-lo la primera vegada que uses l\'app. Per saber si funciona de debò, prem l\'indicador <strong>«Núvol connectat»</strong> de la capçalera i després <strong>«Provar el meu núvol ara»</strong>: escriu una dada, la llegeix de tornada i et diu si arriba. Si alguna cosa falla, surt una franja vermella sota la capçalera. (El Meu Negoci només el pot obrir el propietari.)',
      en:'In <strong>My Business</strong> you connect your own cloud (Firebase) to automatically sync and back up all your data across devices. It must be set up the first time you use the app. To know whether it really works, press the <strong>"Cloud connected"</strong> indicator in the header and then <strong>"Test my cloud now"</strong>: it writes a value, reads it back and tells you whether it arrives. If something fails, a red strip appears under the header. (Only the owner can open My Business.)' } },
  { keywords:{es:['idioma','cambiar idioma','language','catalan','ingles','castellano'],
      ca:['idioma','canviar idioma','llengua','catala','angles','castella'],
      en:['language','change language','spanish','catalan','english']},
    answers:{
      es:'Cambia el idioma con el selector <strong>ES · CA · EN</strong> de la cabecera. <strong>El idioma es de cada aparato y de cada persona</strong>: si tú pones la app en catalán, tu compañero puede seguir viéndola en castellano en el suyo; no se sincroniza ni cambia el de nadie más. Está disponible en castellano, català y English.',
      ca:'Canvia l\'idioma amb el selector <strong>ES · CA · EN</strong> de la capçalera. <strong>L\'idioma és de cada aparell i de cada persona</strong>: si tu poses l\'app en català, el teu company pot seguir veient-la en castellà al seu; no se sincronitza ni canvia el de ningú més. Està disponible en castellà, català i English.',
      en:'Change the language with the <strong>ES · CA · EN</strong> selector in the header. <strong>The language belongs to each device and each person</strong>: if you set the app to Catalan, your colleague can keep seeing it in Spanish on theirs; it is not synced and never changes anyone else\'s. It\'s available in Spanish, Catalan and English.' } },
  { keywords:{es:['licencia','codigo de activacion','activar licencia','clave de licencia'],
      ca:['llicencia','codi d\'activacio','activar llicencia','clau de llicencia'],
      en:['license','activation code','activate license','license key']},
    answers:{
      es:'La primera vez que abres la app debes introducir tu <strong>código de activación</strong> (licencia). Una vez activada, no necesitas volver a introducirla en ese dispositivo. (Esto se pide al principio; una vez dentro, solo el propietario puede volver a verla en Mi Negocio.)',
      ca:'La primera vegada que obres l\'app has d\'introduir el teu <strong>codi d\'activació</strong> (llicència). Un cop activada, no l\'has de tornar a introduir en aquest dispositiu. (Això es demana al principi; un cop dins, només el propietari la pot tornar a veure a El Meu Negoci.)',
      en:'The first time you open the app you must enter your <strong>activation code</strong> (license). Once activated, you don\'t need to enter it again on that device. (This is requested at the start; once inside, only the owner can view it again in My Business.)' } },
  { keywords:{es:['tour','ver tour','repetir tour','tutorial','volver a ver el tour'],
      ca:['tour','veure tour','repetir tour','tutorial','tornar a veure el tour'],
      en:['tour','view tour','replay tour','tutorial','watch the tour again']},
    answers:{
      es:'Puedes repetir el tour guiado en cualquier momento desde <strong>Manual de Uso</strong> (en Gestión), pulsando el botón <strong>"Iniciar tour guiado"</strong>.',
      ca:'Pots repetir el tour guiat en qualsevol moment des de <strong>Manual d\'Ús</strong> (a Gestió), prement el botó <strong>"Iniciar tour guiat"</strong>.',
      en:'You can replay the guided tour anytime from the <strong>User Manual</strong> (in Management), by pressing the <strong>"Start guided tour"</strong> button.' } },
  { keywords:{es:['enlace publico','codigo qr','qr','web de reservas','pagina web','web publica'],
      ca:['enllac public','codi qr','qr','web de reserves','pagina web','web publica'],
      en:['public link','qr code','qr','reservations website','website','public website']},
    answers:{
      es:'Con la licencia activada, en <strong>Mi Negocio</strong> tienes tu <strong>enlace público</strong> y un <strong>código QR</strong> para que tus clientes reserven mesa o hagan pedidos online sin que tengas que programar nada. (Mi Negocio solo lo puede abrir el propietario.)',
      ca:'Amb la llicència activada, a <strong>El Meu Negoci</strong> tens el teu <strong>enllaç públic</strong> i un <strong>codi QR</strong> perquè els teus clients reservin taula o facin comandes en línia sense que hagis de programar res. (El Meu Negoci només el pot obrir el propietari.)',
      en:'With the license activated, in <strong>My Business</strong> you have your <strong>public link</strong> and a <strong>QR code</strong> so your customers can book a table or place online orders without you having to program anything. (Only the owner can open My Business.)' } },
  { keywords:{es:['aforo','plazas por turno','capacidad','limite de mesas','lista de espera','turno lleno','cancelar reserva'],
      ca:['aforament','places per torn','capacitat','limit de taules','llista d\'espera','torn ple','cancel·lar reserva'],
      en:['capacity','seats per shift','venue capacity','table limit','waitlist','full shift','cancel reservation']},
    answers:{
      es:'En <strong>Mi Negocio</strong> indicas tu <strong>aforo</strong> (plazas por turno) — eso solo lo puede configurar el propietario. En Reservas (accesible también al personal de Sala) verás cuántas personas hay reservadas frente al aforo de cada turno, y si al confirmar una reserva se supera el aforo, puedes elegir entre <strong>confirmarla igualmente</strong>, ponerla en <strong>lista de espera</strong> (no cuenta para el aforo, con su propio botón para confirmarla cuando haya sitio) o cancelarla. Una reserva confirmada se puede <strong>cancelar</strong> sin más (queda registrada, no se borra), y si eliges un cliente con no-shows anteriores, te avisará.',
      ca:'A <strong>El Meu Negoci</strong> indiques el teu <strong>aforament</strong> (places per torn) — això només ho pot configurar el propietari. A Reserves (accessible també al personal de Sala) veuràs quantes persones hi ha reservades respecte a l\'aforament de cada torn, i si en confirmar una reserva se supera l\'aforament, pots triar entre <strong>confirmar-la igualment</strong>, posar-la en <strong>llista d\'espera</strong> (no compta per a l\'aforament, amb el seu propi botó per confirmar-la quan hi hagi lloc) o cancel·lar-la. Una reserva confirmada es pot <strong>cancel·lar</strong> sense més (queda registrada, no s\'esborra), i si tries un client amb no-shows anteriors, t\'avisarà.',
      en:'In <strong>My Business</strong> you set your <strong>capacity</strong> (seats per shift) — only the owner can configure that. In Reservations (also accessible to Floor staff) you\'ll see how many people are booked versus the capacity of each shift, and if confirming a reservation would exceed capacity, you can choose to <strong>confirm it anyway</strong>, put it on the <strong>waitlist</strong> (doesn\'t count towards capacity, with its own button to confirm once there\'s room) or cancel it. A confirmed reservation can simply be <strong>cancelled</strong> (it stays on record, it\'s not deleted), and picking a client with previous no-shows will warn you.' } },
  { keywords:{es:['verifactu','factura electronica','ticket bre','declaracion responsable','facturacion certificada'],
      ca:['verifactu','factura electronica','declaracio responsable','facturacio certificada'],
      en:['verifactu','electronic invoice','responsible declaration','certified invoicing']},
    answers:{
      es:'VeriFactu es la nueva normativa española de facturación electrónica. En Mi Negocio aparece como «Próximamente»: la función está <strong>en desarrollo</strong> y todavía no emite facturas verificables ni sirve para cumplir la normativa, así que de momento no la actives ni cuentes con ella. Cuando esté homologada y lista, se activará en esa misma tarjeta y te lo avisaremos. Mientras tanto, cada ticket ya lleva su número de factura simplificada propio de cada dispositivo. (Mi Negocio solo lo puede abrir el propietario.)',
      ca:'VeriFactu és la nova normativa espanyola de facturació electrònica. A El Meu Negoci apareix com a «Pròximament»: la funció està <strong>en desenvolupament</strong> i encara no emet factures verificables ni serveix per complir la normativa, així que de moment no l\'activis ni hi comptis. Quan estigui homologada i a punt, s\'activarà en aquesta mateixa targeta i t\'ho avisarem. Mentrestant, cada tiquet ja porta el seu número de factura simplificada propi de cada dispositiu. (El Meu Negoci només el pot obrir el propietari.)',
      en:'VeriFactu is the new Spanish electronic invoicing regulation. In My Business it shows as «Coming soon»: the feature is <strong>under development</strong> and does not yet issue verifiable invoices or satisfy the regulation, so don\'t turn it on or rely on it for now. When it is certified and ready it will be activated on that same card and we\'ll let you know. Meanwhile every receipt already carries its own simplified-invoice number per device. (Only the owner can open My Business.)' } },
  { keywords:{es:['dar de alta empleado','nuevo empleado','crear empleado','alta trabajador','añadir camarero','añadir cocinero'],
      ca:['donar d\'alta empleat','nou empleat','crear empleat','alta treballador','afegir cambrer','afegir cuiner'],
      en:['add employee','new employee','create employee','hire staff','add waiter','add cook']},
    answers:{
      es:'En <strong>Horario del Personal</strong> → pestaña Personal, pulsa <strong>"+ Nuevo empleado"</strong>: nombre, rol (solo descriptivo), color identificativo para el calendario y, si quieres, teléfono/email. Se asigna automáticamente al área (Cocina o Sala) desde la que lo creas. Al final le pones un <strong>PIN de 4 dígitos</strong> — con su nombre y el código de negocio, es lo que usa para entrar desde "Acceso Empleados" en la pantalla inicial, sin que nadie tenga que "darlo de alta" antes en ese dispositivo en concreto. Si se va temporalmente, desmarca su casilla <strong>Activo</strong> (conserva su histórico); si se va del todo, elimina su ficha.',
      ca:'A <strong>Horari del Personal</strong> → pestanya Personal, prem <strong>"+ Nou empleat"</strong>: nom, rol (només descriptiu), color identificatiu per al calendari i, si vols, telèfon/email. S\'assigna automàticament a l\'àrea (Cuina o Sala) des de la qual el crees. Al final li poses un <strong>PIN de 4 dígits</strong> — amb el seu nom i el codi de negoci, és el que fa servir per entrar des de "Accés Empleats" a la pantalla inicial, sense que ningú l\'hagi de "donar d\'alta" abans en aquest dispositiu en concret. Si marxa temporalment, desmarca la casella <strong>Actiu</strong> (conserva el seu històric); si marxa del tot, elimina la seva fitxa.',
      en:'In <strong>Staff Schedule</strong> → Staff tab, click <strong>"+ New employee"</strong>: name, role (just descriptive), an identifying color for the calendar and, if you want, phone/email. It\'s automatically assigned to the area (Kitchen or Floor) you create it from. At the end you set a <strong>4-digit PIN</strong> — together with their name and the business code, that\'s what they use to log in from "Staff Access" on the start screen, without anyone needing to "register" them first on that particular device. If they leave temporarily, untick their <strong>Active</strong> checkbox (keeps their history); if they leave for good, delete their record.' } },
  { keywords:{es:['reserva no se confirma','reserva pendiente','confirmar reserva','por que no se confirma','pedido web pendiente','reserva web'],
      ca:['reserva no es confirma','reserva pendent','confirmar reserva','per que no es confirma','comanda web pendent','reserva web'],
      en:['booking not confirmed','pending booking','confirm booking','why not confirmed','web order pending','web booking']},
    answers:{
      es:'Las reservas y los pedidos de tu web <strong>se confirman solos</strong> si hay sitio (mesa y aforo en una reserva; tiempo y zona en un pedido). Quedan <strong>pendientes</strong> solo cuando: es un <strong>grupo grande</strong> (el tamaño que marcaste en <strong>Mi Negocio → Reservas de grupo</strong>), se pide una <strong>señal</strong> o un pago con tarjeta que aún no está confirmado, el reparto cae <strong>fuera de tu zona</strong> o ya no queda mesa libre cuando tu app la procesa. Si tu app estaba cerrada, el cliente ve la confirmación como provisional hasta que la abres.',
      ca:'Les reserves i les comandes de la teva web <strong>es confirmen soles</strong> si hi ha lloc (taula i aforament en una reserva; temps i zona en una comanda). Queden <strong>pendents</strong> només quan: és un <strong>grup gran</strong> (la mida que has marcat a <strong>Mi Negocio → Reserves de grup</strong>), es demana una <strong>senyal</strong> o un pagament amb targeta que encara no està confirmat, el repartiment cau <strong>fora de la teva zona</strong> o ja no queda taula lliure quan la teva app la processa. Si la teva app era tancada, el client veu la confirmació com a provisional fins que l\'obres.',
      en:'Bookings and orders from your website <strong>confirm themselves</strong> when there is room (table and capacity for a booking; time and zone for an order). They stay <strong>pending</strong> only when: it is a <strong>large group</strong> (the size you set in <strong>My Business → Group bookings</strong>), a <strong>deposit</strong> or card payment is not yet confirmed, delivery falls <strong>outside your zone</strong>, or no table is left when your app processes it. If your app was closed, the customer sees the confirmation as provisional until you open it.' } },
  { keywords:{es:['objetivos','objetivo de ventas','objetivo del mes','objetivo trimestral','fijar objetivos','como voy','ritmo previsto'],
      ca:['objectius','objectiu de vendes','objectiu del mes','objectiu trimestral','fixar objectius','com vaig','ritme previst'],
      en:['targets','sales target','monthly target','quarterly target','set targets','how am i doing','projected pace']},
    answers:{
      es:'En <strong>Gestión Económica → Ventas</strong>, la tarjeta <strong>Objetivos</strong> te deja fijar, por <strong>Mes</strong>, <strong>Trimestre</strong> o <strong>Año</strong>, cuánto quieres vender (sin IVA), de resultado antes de impuestos, de food cost (máximo) y de tickets. Pulsa <strong>Fijar objetivos</strong> y rellena solo lo que quieras. Cada uno sale con su barra, el <strong>Ritmo previsto</strong> y una etiqueta: <strong>En camino</strong>, <strong>Justo</strong> o <strong>Por debajo</strong> (con menos de 3 días de periodo pone <strong>Pocos días</strong>). El mismo resumen está en el <strong>Panel de Control</strong>, bajo el punto de equilibrio.',
      ca:'A <strong>Gestió Econòmica → Vendes</strong>, la targeta <strong>Objectius</strong> et deixa fixar, per <strong>Mes</strong>, <strong>Trimestre</strong> o <strong>Any</strong>, quant vols vendre (sense IVA), de resultat abans d\'impostos, de food cost (màxim) i de tiquets. Prem <strong>Fixar objectius</strong> i omple només el que vulguis. Cadascun surt amb la seva barra, el <strong>Ritme previst</strong> i una etiqueta: <strong>En camí</strong>, <strong>Just</strong> o <strong>Per sota</strong> (amb menys de 3 dies de període posa <strong>Pocs dies</strong>). El mateix resum és al <strong>Tauler de Control</strong>, sota el punt d\'equilibri.',
      en:'In <strong>Financial Management → Sales</strong>, the <strong>Targets</strong> card lets you set, per <strong>Month</strong>, <strong>Quarter</strong> or <strong>Year</strong>, how much you want to sell (excl. VAT), your result before tax, your food cost (maximum) and your tickets. Press <strong>Set targets</strong> and fill in only what you want. Each one shows its bar, the <strong>Projected</strong> pace and a label: <strong>On track</strong>, <strong>Close</strong> or <strong>Behind</strong> (with under 3 days of the period it says <strong>Too early</strong>). The same summary is on the <strong>Dashboard</strong>, under the break-even point.' } },
  { keywords:{es:['recibo domiciliado','domiciliado','avisar antes del pago','vencimiento','aviso de pago','pagar factura proveedor','marcar pagada'],
      ca:['rebut domiciliat','domiciliat','avisar abans del pagament','venciment','avis de pagament','pagar factura proveidor','marcar pagada'],
      en:['direct debit','domiciled','remind before payment','due date','payment reminder','pay supplier invoice','mark as paid']},
    answers:{
      es:'Para que no se te pase un pago: en <strong>Gastos Fijos</strong>, rellena <strong>Avisar N días antes del pago</strong> (necesita el día de pago); en <strong>Gastos Variables</strong>, pon un <strong>Vencimiento (opcional)</strong> y <strong>Avisar N días antes</strong>, y cuando pagues usa ⋯ → <strong>Marcar pagada</strong>. Los avisos salen en la campana y en <strong>Hoy — Atención</strong>. Si te lo cobran solo en la cuenta, marca <strong>Recibo domiciliado</strong>: no hay que pagarlo y solo avisa el día del cargo. En un proveedor, <strong>Forma de pago → Recibo domiciliado</strong> pide los días hasta el cargo, y en cada pedido puedes cambiar la forma de pago y la <strong>Fecha en que lo pasan</strong>.',
      ca:'Perquè no se\'t passi un pagament: a <strong>Despeses Fixes</strong>, omple <strong>Avisar N dies abans del pagament</strong> (necessita el dia de pagament); a <strong>Despeses Variables</strong>, posa un <strong>Venciment (opcional)</strong> i <strong>Avisar N dies abans</strong>, i quan paguis fes servir ⋯ → <strong>Marcar pagada</strong>. Els avisos surten a la campana i a <strong>Avui — Atenció</strong>. Si te\'l cobren sol al compte, marca <strong>Rebut domiciliat</strong>: no cal pagar-lo i només avisa el dia del càrrec. A un proveïdor, <strong>Forma de pagament → Rebut domiciliat</strong> demana els dies fins al càrrec, i a cada comanda pots canviar la forma de pagament i la <strong>Data en què el passen</strong>.',
      en:'So you never miss a payment: in <strong>Fixed Expenses</strong>, fill in <strong>Remind me N days before payment</strong> (it needs the payment day); in <strong>Variable Expenses</strong>, set a <strong>Due date (optional)</strong> and <strong>Remind me N days before</strong>, and when you pay use ⋯ → <strong>Mark as paid</strong>. Reminders show in the bell and in <strong>Today — Attention</strong>. If it is charged to your account automatically, tick <strong>Direct debit</strong>: there is nothing to pay and it only reminds you on the charge day. On a supplier, <strong>Payment method → Direct debit</strong> asks for the days until the charge, and on each order you can change the payment method and the <strong>Date it is charged</strong>.' } },
  { keywords:{es:['cambios descartados','se descartó un cambio','descartado al sincronizar','conflicto entre aparatos','reglas antiguas','nube aún no protege','duplicados mega lista','fusionar productos'],
      ca:['canvis descartats','s\'ha descartat un canvi','descartat en sincronitzar','conflicte entre aparells','regles antigues','nuvol encara no protegeix','duplicats mega llista','fusionar productes'],
      en:['discarded changes','a change was discarded','discarded when syncing','conflict between devices','old rules','cloud does not yet protect','master list duplicates','merge products']},
    answers:{
      es:'<strong>«Se descartó un cambio tuyo en…»</strong> (campana): dos aparatos tocaron lo mismo a la vez y ganó la versión de uno. Pulsa el aviso para ver, en <strong>Cambios descartados por conflicto</strong>, qué se descartó y qué ganó; repite el cambio si hace falta y pulsa <strong>Marcar como visto</strong>. Si es dinero, revisa los importes. <strong>«Tu nube aún no protege la ficha pública…»</strong>: son reglas de Firebase antiguas; todo funciona igual, y se quita con <strong>Actualizar mis reglas</strong> o con <strong>Visto</strong>. Y si en la Mega Lista ves <strong>Posibles duplicados</strong>, pulsa <strong>Revisar</strong> y <strong>Fusionar</strong>: se pide confirmación y los repetidos van a la papelera.',
      ca:'<strong>«S\'ha descartat un canvi teu a…»</strong> (campana): dos aparells han tocat el mateix alhora i ha guanyat la versió d\'un. Prem l\'avís per veure, a <strong>Canvis descartats per conflicte</strong>, què s\'ha descartat i què ha guanyat; repeteix el canvi si cal i prem <strong>Marcar com a vist</strong>. Si és diners, revisa els imports. <strong>«El teu núvol encara no protegeix la fitxa pública…»</strong>: són regles de Firebase antigues; tot funciona igual, i es treu amb <strong>Actualitzar les meves regles</strong> o amb <strong>Vist</strong>. I si a la Mega Llista veus <strong>Possibles duplicats</strong>, prem <strong>Revisar</strong> i <strong>Fusionar</strong>: es demana confirmació i els repetits van a la paperera.',
      en:'<strong>"A change of yours in … was discarded"</strong> (bell): two devices touched the same thing at once and one version won. Tap the notice to see, in <strong>Changes discarded by conflict</strong>, what was discarded and what won; redo the change if needed and press <strong>Mark as seen</strong>. If it is money, check the amounts. <strong>"Your cloud does not yet protect the public listing…"</strong>: these are old Firebase rules; everything works the same, and it goes away with <strong>Update my rules</strong> or <strong>Seen</strong>. And if you see <strong>Possible duplicates</strong> in the Master List, press <strong>Review</strong> and <strong>Merge</strong>: it asks for confirmation and the duplicates go to the bin.' } },
  /* 17/12 (plan de trabajo, tanda 2): las DUDAS GRANDES de un negocio. Antes casi todo era «cómo se hace X»; faltaba qué hacer cuando algo va mal o cómo empezar. */
  { keywords:{es:['empezar','primer dia','primer servicio','por donde empiezo','configurar mi negocio','como empiezo','puesta en marcha'],
      ca:['comencar','primer dia','primer servei','per on començo','configurar el meu negoci','com començo','posada en marxa'],
      en:['get started','first day','first service','where do i start','set up my business','how do i start']},
    answers:{
      es:'Para el primer servicio, en este orden: 1) <strong>Mi Negocio</strong>: nombre, horario, mesas y plazas. 2) <strong>Mega Lista</strong>: tus ingredientes con su precio de compra. 3) <strong>Escandallo</strong>: tus platos con su receta y precio. 4) <strong>Oferta Gastronómica</strong>: crea tu carta con esos platos. 5) <strong>Personal</strong>: da de alta a tu equipo, cada uno con su PIN. 6) Con eso ya puedes abrir una mesa en el <strong>TPV</strong>, tomar nota y cobrar. Lo demás (stock, reservas, limpieza, Gestión Económica) lo vas añadiendo cuando te haga falta. Si te pierdes, el <strong>tour guiado</strong> te lo enseña pantalla a pantalla.',
      ca:'Per al primer servei, en aquest ordre: 1) <strong>El Meu Negoci</strong>: nom, horari, taules i places. 2) <strong>Mega Llista</strong>: els teus ingredients amb el preu de compra. 3) <strong>Escandall</strong>: els teus plats amb la recepta i el preu. 4) <strong>Oferta Gastronòmica</strong>: crea la teva carta amb aquests plats. 5) <strong>Personal</strong>: dona d\'alta el teu equip, cadascú amb el seu PIN. 6) Amb això ja pots obrir una taula al <strong>TPV</strong>, prendre nota i cobrar. La resta (estoc, reserves, neteja, Gestió Econòmica) ho vas afegint quan et faci falta. Si et perds, el <strong>tour guiat</strong> t\'ho ensenya pantalla a pantalla.',
      en:'For your first service, in this order: 1) <strong>My Business</strong>: name, opening hours, tables and seats. 2) <strong>Master List</strong>: your ingredients with their purchase price. 3) <strong>Costing</strong>: your dishes with recipe and price. 4) <strong>Menu</strong>: build your menu with those dishes. 5) <strong>Staff</strong>: add your team, each with their own PIN. 6) That is enough to open a table in the <strong>POS</strong>, take the order and charge. The rest (stock, reservations, cleaning, Financial Management) you add when you need it. If you get lost, the <strong>guided tour</strong> shows you screen by screen.' } },
  { keywords:{es:['no sincroniza','no se sincroniza','franja roja','nube roja','otro aparato no ve','no llegan los datos','sin sincronizar','borrar datos del navegador'],
      ca:['no sincronitza','no es sincronitza','franja vermella','nuvol vermell','l\'altre aparell no veu','no arriben les dades','sense sincronitzar','esborrar dades del navegador'],
      en:['not syncing','does not sync','red strip','red cloud','other device does not see','data not arriving','unsynced','clear browser data']},
    answers:{
      es:'Si la nube falla, la app te lo dice <strong>en rojo bajo la cabecera</strong> (en ámbar si solo es que no hay internet: todo se guarda en el aparato y sube al volver). Qué hacer: 1) pulsa <strong>Reintentar</strong>; 2) pulsa el indicador de nube y <strong>«Probar mi nube ahora»</strong>: te dice si la nube guarda de verdad; 3) si dice que rechaza escribir, revisa las reglas de tu Firebase con <strong>«Actualizar mis reglas»</strong>; 4) si no se arregla, <strong>«Copiar diagnóstico»</strong> y mándalo a soporte. <strong>Nunca borres los datos del navegador</strong> sin comprobar antes que todo está en la nube: lo que solo existe en un aparato se pierde.',
      ca:'Si el núvol falla, l\'app t\'ho diu <strong>en vermell sota la capçalera</strong> (en ambre si només és que no hi ha internet: tot es desa a l\'aparell i puja en tornar). Què fer: 1) prem <strong>Reintentar</strong>; 2) prem l\'indicador de núvol i <strong>«Provar el meu núvol ara»</strong>: et diu si el núvol desa de debò; 3) si diu que rebutja escriure, revisa les regles del teu Firebase amb <strong>«Actualitzar les meves regles»</strong>; 4) si no es resol, <strong>«Copiar diagnòstic»</strong> i envia\'l a suport. <strong>Mai esborris les dades del navegador</strong> sense comprovar abans que tot és al núvol: el que només existeix en un aparell es perd.',
      en:'If the cloud fails, the app tells you <strong>in red under the header</strong> (amber if it is only that there is no internet: everything is kept on the device and uploads when it returns). What to do: 1) press <strong>Retry</strong>; 2) press the cloud indicator and <strong>"Test my cloud now"</strong>: it tells you whether the cloud really saves; 3) if it says it refuses writes, check your Firebase rules with <strong>"Update my rules"</strong>; 4) if it does not fix, <strong>"Copy diagnostics"</strong> and send it to support. <strong>Never clear the browser data</strong> without first checking that everything is in the cloud: what exists only on one device is lost.' } },
  { keywords:{es:['nuevo aparato','otra tablet','otro movil','cambiar de tablet','entrar desde otro dispositivo','instalar en otro','mi equipo entra'],
      ca:['nou aparell','una altra tauleta','un altre mobil','canviar de tauleta','entrar des d\'un altre dispositiu','instal·lar en un altre','el meu equip entra'],
      en:['new device','another tablet','another phone','switch tablet','sign in from another device','my team signs in']},
    answers:{
      es:'<strong>Tú (propietario):</strong> abre la app en el aparato nuevo, <strong>Acceso Propietarios</strong>, tu usuario y PIN: tus negocios aparecen solos y sus datos bajan de la nube (necesita internet la primera vez). <strong>Tu equipo:</strong> <strong>Acceso Empleados</strong> con su nombre, su PIN y el <strong>código del negocio</strong> (lo ves en Mi Negocio). Cada persona elige su idioma en su aparato. Si un aparato se pierde o lo deja alguien, cambia tu PIN y el de los empleados afectados.',
      ca:'<strong>Tu (propietari):</strong> obre l\'app a l\'aparell nou, <strong>Accés Propietaris</strong>, el teu usuari i PIN: els teus negocis apareixen sols i les seves dades baixen del núvol (necessita internet la primera vegada). <strong>El teu equip:</strong> <strong>Accés Empleats</strong> amb el seu nom, el seu PIN i el <strong>codi del negoci</strong> (el veus a El Meu Negoci). Cada persona tria el seu idioma al seu aparell. Si un aparell es perd o el deixa algú, canvia el teu PIN i el dels empleats afectats.',
      en:'<strong>You (owner):</strong> open the app on the new device, <strong>Owner access</strong>, your username and PIN: your businesses appear on their own and their data comes down from the cloud (it needs internet the first time). <strong>Your team:</strong> <strong>Employee access</strong> with their name, their PIN and the <strong>business code</strong> (you see it in My Business). Each person picks their own language on their device. If a device is lost or someone leaves, change your PIN and that of the employees affected.' } },
  { keywords:{es:['sin internet','se va internet','sin conexion','sin wifi','offline','se cae internet','cortes de internet'],
      ca:['sense internet','se\'n va internet','sense connexio','sense wifi','offline','cau internet','talls d\'internet'],
      en:['no internet','internet down','offline','no wifi','connection lost','internet cut']},
    answers:{
      es:'<strong>La app sigue funcionando sin internet</strong>: abrir mesas, tomar nota, cobrar y cerrar caja se guardan en el aparato y suben solos al volver la conexión. Lo que sí necesita internet: <strong>entrar por primera vez</strong> en un aparato nuevo, canjear una licencia, cambiar el PIN, las reservas y pedidos que llegan de la web, y que otros aparatos vean lo que haces al momento. Si hay varios aparatos y se va internet, cada uno trabaja con lo suyo y se fusiona al volver; evita tocar la misma mesa en dos aparatos a la vez. Pasados 7 días sin poder comprobar tu cuenta, la app te pedirá conexión (con una entrada de emergencia de 24 h).',
      ca:'<strong>L\'app continua funcionant sense internet</strong>: obrir taules, prendre nota, cobrar i tancar caixa es desen a l\'aparell i pugen sols en tornar la connexió. El que sí necessita internet: <strong>entrar per primera vegada</strong> en un aparell nou, bescanviar una llicència, canviar el PIN, les reserves i comandes que arriben de la web, i que altres aparells vegin el que fas a l\'instant. Si hi ha diversos aparells i se\'n va internet, cadascun treballa amb el seu i es fusiona en tornar; evita tocar la mateixa taula en dos aparells alhora. Passats 7 dies sense poder comprovar el teu compte, l\'app et demanarà connexió (amb una entrada d\'emergència de 24 h).',
      en:'<strong>The app keeps working without internet</strong>: opening tables, taking orders, charging and closing the till are saved on the device and upload by themselves when the connection returns. What does need internet: <strong>signing in for the first time</strong> on a new device, redeeming a license, changing the PIN, reservations and orders coming from the web, and other devices seeing what you do instantly. With several devices, if the internet drops each works with its own data and they merge when it returns; avoid touching the same table on two devices at once. After 7 days without being able to check your account, the app will ask for a connection (with a 24 h emergency entry).' } },
  { keywords:{es:['varios locales','segundo local','sucursal','otro negocio','abrir sucursal','comprar otra licencia','mas de un negocio','cambiar de negocio'],
      ca:['diversos locals','segon local','sucursal','un altre negoci','obrir sucursal','comprar una altra llicencia','mes d\'un negoci','canviar de negoci'],
      en:['several venues','second venue','branch','another business','open branch','buy another license','more than one business','switch business']},
    answers:{
      es:'Con el botón <strong>Negocios</strong> de la cabecera ves todos los tuyos y cambias de uno a otro. Cada local necesita <strong>su propia licencia</strong> (otro código). <strong>Nuevo independiente</strong>: un negocio aparte y vacío, con su propia nube. <strong>Abrir sucursal</strong>: copia del local que elijas su carta, recetas, ingredientes, proveedores y protocolos (no mesas, empleados ni ventas) y hereda su nube; abre antes el local padre en ese aparato para que haya datos que copiar. El nombre de cada negocio es el que pones en <strong>Mi Negocio</strong>. Con 2 o más negocios tienes <strong>Visión global</strong>: sus cifras juntas.',
      ca:'Amb el botó <strong>Negocis</strong> de la capçalera veus tots els teus i canvies de l\'un a l\'altre. Cada local necessita <strong>la seva pròpia llicència</strong> (un altre codi). <strong>Nou independent</strong>: un negoci a part i buit, amb el seu propi núvol. <strong>Obrir sucursal</strong>: copia del local que triïs la seva carta, receptes, ingredients, proveïdors i protocols (no taules, empleats ni vendes) i hereta el seu núvol; obre abans el local pare en aquest aparell perquè hi hagi dades que copiar. El nom de cada negoci és el que poses a <strong>El Meu Negoci</strong>. Amb 2 o més negocis tens <strong>Visió global</strong>: les seves xifres juntes.',
      en:'With the <strong>Businesses</strong> button in the header you see all of yours and switch between them. Each venue needs <strong>its own license</strong> (another code). <strong>New independent</strong>: a separate, empty business with its own cloud. <strong>Open branch</strong>: copies from the venue you choose its menu, recipes, ingredients, suppliers and protocols (not tables, employees or sales) and inherits its cloud; open the parent venue on that device first so there is data to copy. Each business name is the one you set in <strong>My Business</strong>. With 2 or more businesses you get <strong>Overview</strong>: their figures together.' } },
  { keywords:{es:['impuestos','iva','irpf','modelo 303','gestor','enviar al gestor','estimacion de impuestos','cuanto pagare de impuestos','hacienda'],
      ca:['impostos','iva','irpf','model 303','gestor','enviar al gestor','estimacio d\'impostos','quant pagare d\'impostos','hisenda'],
      en:['taxes','vat','income tax','form 303','accountant','send to accountant','tax estimate','how much tax will i pay']},
    answers:{
      es:'La app <strong>ordena tus números como los pide un gestor</strong> y estima impuestos (IVA, retenciones, pagos a cuenta, impuesto del ejercicio) según la <strong>forma jurídica y el régimen</strong> que fijó GastroGoan al darte de alta, la comunidad y el año; cada cifra dice si es <strong>estimada</strong> o devengada. <strong>No es una gestoría</strong>: presentar los modelos lo hace tu gestor, y lo que no se puede verificar no se presenta como certeza. En <strong>Gestión Económica</strong> ves la Cuenta de Resultados, Tesorería («dinero que no es tuyo», calendario de pagos a Hacienda) y Beneficio y caja; con <strong>Exportar → Enviar al gestor</strong> le mandas en un ZIP los libros de ingresos y gastos, el Excel, las facturas y un LEEME. Si algo de tu situación no encaja (otra forma jurídica, otra comunidad), dilo: lo fija GastroGoan.',
      ca:'L\'app <strong>ordena els teus números com els demana un gestor</strong> i estima impostos (IVA, retencions, pagaments a compte, impost de l\'exercici) segons la <strong>forma jurídica i el règim</strong> que va fixar GastroGoan en donar-te d\'alta, la comunitat i l\'any; cada xifra diu si és <strong>estimada</strong> o meritada. <strong>No és una gestoria</strong>: presentar els models ho fa el teu gestor, i el que no es pot verificar no es presenta com a certesa. A <strong>Gestió Econòmica</strong> veus el Compte de Resultats, Tresoreria («diners que no són teus», calendari de pagaments a Hisenda) i Benefici i caixa; amb <strong>Exportar → Enviar al gestor</strong> li envies en un ZIP els llibres d\'ingressos i despeses, l\'Excel, les factures i un LLEGEIX-ME. Si alguna cosa de la teva situació no encaixa (una altra forma jurídica, una altra comunitat), digues-ho: ho fixa GastroGoan.',
      en:'The app <strong>organizes your numbers the way an accountant needs them</strong> and estimates taxes (VAT, withholdings, advance payments, annual tax) according to the <strong>legal form and regime</strong> GastroGoan set when registering you, your region and the year; each figure says whether it is <strong>estimated</strong> or accrued. It is <strong>not an accountancy firm</strong>: filing the returns is done by your accountant, and what cannot be verified is not presented as certain. In <strong>Financial Management</strong> you see the Income Statement, Treasury ("money that is not yours", payment calendar to the tax office) and Profit and cash; with <strong>Export → Send to accountant</strong> you send a ZIP with the income and expense books, the Excel, the invoices and a README. If something in your situation does not fit (another legal form, another region), say so: GastroGoan sets it.' } },
  { keywords:{es:['anular venta','me equivoque al cobrar','devolver dinero','error de cobro','rectificativa','borrar una venta','corregir un cobro'],
      ca:['anul·lar venda','m\'he equivocat en cobrar','tornar diners','error de cobrament','rectificativa','esborrar una venda','corregir un cobrament'],
      en:['cancel sale','charged by mistake','refund','charging error','credit note','delete a sale','correct a payment']},
    answers:{
      es:'Una venta cobrada <strong>no se borra: se anula</strong>, y queda registrado quién, cuándo y por qué. Anular es cosa del <strong>propietario o de un empleado con permiso de edición</strong> (pide el motivo y confirmación). Al anular un ticket cobrado se emite una <strong>factura rectificativa</strong> que resta en su mes, sin reescribir periodos ya presentados. Las anulaciones las ves por día en <strong>Anulaciones</strong> (TPV). Si te equivocaste de forma de pago, anula y vuelve a cobrar bien.',
      ca:'Una venda cobrada <strong>no s\'esborra: s\'anul·la</strong>, i queda registrat qui, quan i per què. Anul·lar és cosa del <strong>propietari o d\'un empleat amb permís d\'edició</strong> (demana el motiu i confirmació). En anul·lar un tiquet cobrat s\'emet una <strong>factura rectificativa</strong> que resta al seu mes, sense reescriure períodes ja presentats. Les anul·lacions les veus per dia a <strong>Anul·lacions</strong> (TPV). Si t\'has equivocat de forma de pagament, anul·la i torna a cobrar bé.',
      en:'A charged sale is <strong>never deleted: it is cancelled</strong>, and who, when and why is recorded. Cancelling is for the <strong>owner or an employee with edit permission</strong> (it asks for the reason and confirmation). Cancelling a charged ticket issues a <strong>credit note</strong> that subtracts in its own month, without rewriting periods already filed. You see cancellations by day in <strong>Cancellations</strong> (POS). If you picked the wrong payment method, cancel and charge again correctly.' } },
  { keywords:{es:['imprimir fichajes','informe de horas','horas nocturnas','plus festivo','plus domingo','pluses','festivos','informe de bajas','informe de vacaciones','horas de más','retrasos'],
      ca:['imprimir fitxatges','informe d\'hores','hores nocturnes','plus festiu','plus diumenge','plusos','festius','informe de baixes','informe de vacances','hores de més','retards'],
      en:['print clock-ins','hours report','night hours','holiday bonus','sunday bonus','bonuses','public holidays','sick leave report','holiday report','extra hours','late arrivals']},
    answers:{
      es:'Para <strong>una persona</strong>: en <strong>Personal</strong> abre su ficha y pulsa <strong>Informe de horas</strong>. Eliges mes, trimestre, año o fechas, y lo imprimes, lo guardas en PDF o lo bajas en Excel. Para <strong>todo el equipo</strong>: botón <strong>Informes</strong> (horas y pluses, vacaciones, bajas, puntualidad y una hoja por empleado para firmar). Las horas <strong>nocturnas, en domingo y en festivo</strong> se cuentan solas; lo que pagas por ellas lo pones tú en <strong>Fichajes → Pluses y festivos</strong>, porque lo fija tu convenio. Con <strong>Pasar a la nómina</strong> llegan a la nómina de ese mes.',
      ca:'Per a <strong>una persona</strong>: a <strong>Personal</strong> obre la seva fitxa i prem <strong>Informe d\'hores</strong>. Tries mes, trimestre, any o dates, i l\'imprimeixes, el deses en PDF o el baixes en Excel. Per a <strong>tot l\'equip</strong>: botó <strong>Informes</strong> (hores i plusos, vacances, baixes, puntualitat i un full per empleat per signar). Les hores <strong>nocturnes, en diumenge i en festiu</strong> es compten soles; el que pagues per elles ho poses tu a <strong>Fitxatges → Plusos i festius</strong>, perquè ho fixa el teu conveni. Amb <strong>Passar a la nòmina</strong> arriben a la nòmina d\'aquell mes.',
      en:'For <strong>one person</strong>: in <strong>Staff</strong> open their record and press <strong>Hours report</strong>. Choose month, quarter, year or dates, then print it, save it as PDF or download it in Excel. For <strong>the whole team</strong>: the <strong>Reports</strong> button (hours and bonuses, holidays, sick leave, punctuality and one sheet per employee to sign). <strong>Night, Sunday and public holiday</strong> hours are counted for you; what you pay for them you enter in <strong>Clock-ins → Bonuses and holidays</strong>, because your collective agreement sets it. <strong>Send to payroll</strong> takes them to that month\'s payroll.' } },
  { keywords:{es:['se olvidó de fichar','olvido de fichaje','fichaje','incidencias nómina','nominas','horas trabajadas','añadir fichaje','corregir fichaje','registro de jornada'],
      ca:['s\'ha oblidat de fitxar','oblit de fitxatge','fitxatge','incidències nòmina','nòmines','hores treballades','afegir fitxatge','corregir fitxatge','registre de jornada'],
      en:['forgot to clock in','missed clock-in','clock in','payroll incidents','payroll','hours worked','add clock-in','fix clock-in','time record']},
    answers:{
      es:'En <strong>Horarios → Fichajes</strong> (solo el propietario) ves, mes a mes, las <strong>incidencias</strong>: quién no fichó teniendo turno, quién entró y no salió, llegadas tarde, horas de más y días sin turno. Cada una lleva su botón: <strong>Añadir fichaje</strong> (cuando alguien se olvidó del todo) o <strong>Corregir</strong>, siempre con un <strong>motivo</strong>; la app guarda quién lo cambió, cuándo y la hora de antes (sin rastro, el registro no vale ante la Inspección). Un fichaje sin salida <strong>no suma horas</strong> hasta que lo cierres. Un empleado puede pedir el cambio desde su ficha con <strong>«Me olvidé de fichar»</strong>: te llega a la campana y, si lo aceptas, se convierte en fichaje. Con <strong>Descargar para la nómina</strong> sale un Excel (o CSV) con el resumen por empleado, las incidencias y el registro de jornada para tu gestoría.',
      ca:'A <strong>Horaris → Fitxatges</strong> (només el propietari) veus, mes a mes, les <strong>incidències</strong>: qui no va fitxar tenint torn, qui va entrar i no va sortir, arribades tard, hores de més i dies sense torn. Cadascuna té el seu botó: <strong>Afegir fitxatge</strong> (quan algú s\'ha oblidat del tot) o <strong>Corregir</strong>, sempre amb un <strong>motiu</strong>; l\'app guarda qui ho ha canviat, quan i l\'hora d\'abans (sense rastre, el registre no val davant la Inspecció). Un fitxatge sense sortida <strong>no suma hores</strong> fins que el tanquis. Un empleat pot demanar el canvi des de la seva fitxa amb <strong>«M\'he oblidat de fitxar»</strong>: et arriba a la campana i, si l\'acceptes, es converteix en fitxatge. Amb <strong>Descarregar per a la nòmina</strong> surt un Excel (o CSV) amb el resum per empleat, les incidències i el registre de jornada per a la teva gestoria.',
      en:'In <strong>Schedules → Clock-ins</strong> (owner only) you see, month by month, the <strong>incidents</strong>: who did not clock in despite having a shift, who clocked in and never out, late arrivals, extra hours and days without a shift. Each has its button: <strong>Add clock-in</strong> (when someone forgot completely) or <strong>Fix</strong>, always with a <strong>reason</strong>; the app keeps who changed it, when and the time before (without a trail the record is worthless to an inspector). A clock-in with no clock-out <strong>counts no hours</strong> until you close it. An employee can ask for the change from their card with <strong>"I forgot to clock"</strong>: it reaches your bell and, if you accept, becomes a clock-in. With <strong>Download for payroll</strong> you get an Excel (or CSV) with the summary by employee, the incidents and the time record for your accountant.' } },
];
// Índice de temas navegables del centro de ayuda: agrupa las preguntas de
// HELP_FAQS (por posición) en categorías, para poder consultarlas sin tener
// que adivinar cómo escribirlas en el buscador del asistente.
const HELP_TOPIC_GROUPS = [
  { cat:{es:'Dudas grandes: empezar y cuando algo va mal', ca:'Dubtes grans: començar i quan alguna cosa va malament', en:'Big questions: getting started and when something goes wrong'}, items:[
    {idx:45, label:{es:'Cómo empiezo: mi primer servicio', ca:'Com començo: el meu primer servei', en:'How do I start: my first service'}},
    {idx:46, label:{es:'La nube no sincroniza (franja roja)', ca:'El núvol no sincronitza (franja vermella)', en:'The cloud does not sync (red strip)'}},
    {idx:47, label:{es:'Entrar desde un aparato nuevo', ca:'Entrar des d’un aparell nou', en:'Sign in from a new device'}},
    {idx:48, label:{es:'Si se va internet', ca:'Si se’n va internet', en:'If the internet drops'}},
    {idx:49, label:{es:'Varios locales, sucursales y licencias', ca:'Diversos locals, sucursals i llicències', en:'Several venues, branches and licenses'}},
    {idx:50, label:{es:'Impuestos, estimaciones y gestor', ca:'Impostos, estimacions i gestor', en:'Taxes, estimates and accountant'}},
    {idx:51, label:{es:'Me equivoqué al cobrar: anular una venta', ca:'M’he equivocat en cobrar: anul·lar una venda', en:'I charged by mistake: cancel a sale'}},
    {idx:52, label:{es:'Imprimir fichajes, informes y pluses', ca:'Imprimir fitxatges, informes i plusos', en:'Print clock-ins, reports and bonuses'}},
    {idx:53, label:{es:'Se olvidaron de fichar: incidencias y nómina', ca:'S’han oblidat de fitxar: incidències i nòmina', en:'Forgot to clock in: incidents and payroll'}}
  ]},
  { cat:{es:'TPV y Comandas', ca:'TPV i Comandes', en:'POS and Orders'}, items:[
    /* 17/12: los índices de aquí se habían quedado UNO por detrás desde que la pregunta «pedir en grupo» pasó a ser la primera (posición 0): cada tema abría la
       respuesta de la pregunta anterior. `test/ayuda-grandes-dudas.mjs` comprueba ahora que cada tema abre una pregunta cuyas palabras clave lo describen. */
    {idx:0, label:{es:'Pedir en grupo y pagar cada uno su parte', ca:'Demanar en grup i pagar cadascú la seva part', en:'Group ordering and paying your own share'}},
    {idx:1, label:{es:'Abrir una mesa', ca:'Obrir una taula', en:'Open a table'}},
    {idx:2, label:{es:'Vincular una reserva al abrir mesa', ca:'Vincular una reserva en obrir taula', en:'Link a reservation when opening a table'}},
    {idx:3, label:{es:'Añadir un plato a la comanda', ca:'Afegir un plat a la comanda', en:'Add a dish to the order'}},
    {idx:4, label:{es:'Extras y modificadores', ca:'Extres i modificadors', en:'Extras and modifiers'}},
    {idx:5, label:{es:'Añadir una nota al plato', ca:'Afegir una nota al plat', en:'Add a note to a dish'}},
    {idx:6, label:{es:'Editar o borrar una nota', ca:'Editar o esborrar una nota', en:'Edit or remove a note'}},
    {idx:7, label:{es:'Tandas y marchar a cocina', ca:'Torns i enviar a cuina', en:'Courses and firing to the kitchen'}},
    {idx:8, label:{es:'Pantalla de Comandas Cocina', ca:'Pantalla de Comandes Cuina', en:'Kitchen Orders screen'}},
    {idx:9, label:{es:'Cobrar y dividir la cuenta', ca:'Cobrar i dividir el compte', en:'Charging and splitting the bill'}},
    {idx:10, label:{es:'Pedidos Take Away', ca:'Comandes Take Away', en:'Take Away orders'}},
    {idx:11, label:{es:'Pedidos Delivery', ca:'Comandes Delivery', en:'Delivery orders'}},
    {idx:12, label:{es:'Aceptar o rechazar pedidos online', ca:'Acceptar o rebutjar comandes en línia', en:'Accept or reject online orders'}},
    {idx:13, label:{es:'Cierre de caja', ca:'Tancament de caixa', en:'Cash closure'}}
  ]},
  { cat:{es:'Carta y Menús', ca:'Carta i Menús', en:'Menu'}, items:[
    {idx:14, label:{es:'Crear y organizar tu carta', ca:'Crear i organitzar la teva carta', en:'Create and organize your menu'}},
    {idx:15, label:{es:'Marcar un plato agotado', ca:'Marcar un plat esgotat', en:'Mark a dish as sold out'}},
    {idx:16, label:{es:'Configurar extras en un plato', ca:'Configurar extres en un plat', en:'Configure extras on a dish'}},
    {idx:17, label:{es:'Importar plato desde Escandallo', ca:'Importar plat des de l’Escandall', en:'Import a dish from Costing'}},
    {idx:18, label:{es:'Crear menús de precio fijo', ca:'Crear menús de preu fix', en:'Create combo menus'}}
  ]},
  { cat:{es:'Reservas y Clientes', ca:'Reserves i Clients', en:'Reservations and Customers'}, items:[
    {idx:19, label:{es:'Crear una reserva', ca:'Crear una reserva', en:'Create a reservation'}},
    {idx:20, label:{es:'Asignar mesa a una reserva', ca:'Assignar taula a una reserva', en:'Assign a table to a reservation'}},
    {idx:21, label:{es:'Marcar la llegada del cliente', ca:'Marcar l’arribada del client', en:'Mark customer arrival'}},
    {idx:22, label:{es:'Añadir un cliente nuevo', ca:'Afegir un client nou', en:'Add a new customer'}},
    {idx:23, label:{es:'Puntos de fidelización', ca:'Punts de fidelització', en:'Loyalty points'}},
    {idx:41, label:{es:'Mi reserva o pedido web no se confirma', ca:'La meva reserva o comanda web no es confirma', en:'My reservation or web order is not confirmed'}}
  ]},
  { cat:{es:'Cocina y Costes', ca:'Cuina i Costos', en:'Kitchen and Costing'}, items:[
    {idx:24, label:{es:'Mega Lista de ingredientes', ca:'Mega Llista d’ingredients', en:'Master ingredient list'}},
    {idx:25, label:{es:'Ficha técnica y coste del plato', ca:'Fitxa tècnica i cost del plat', en:'Technical sheet and dish cost'}},
    {idx:26, label:{es:'Control de stock y pedidos a proveedor', ca:'Control d’estoc i comandes a proveïdor', en:'Stock control and purchase orders'}}
  ]},
  { cat:{es:'Personal y Limpieza', ca:'Personal i Neteja', en:'Staff and Cleaning'}, items:[
    {idx:27, label:{es:'Horario del personal y tareas', ca:'Horari del personal i tasques', en:'Staff schedule and tasks'}},
    {idx:28, label:{es:'Plan de limpieza (APPCC)', ca:'Pla de neteja (APPCC)', en:'Cleaning plan (HACCP)'}},
    {idx:40, label:{es:'Dar de alta a un empleado', ca:'Donar d’alta un empleat', en:'Add a new employee'}}
  ]},
  { cat:{es:'Gestión y Marketing', ca:'Gestió i Marketing', en:'Management and Marketing'}, items:[
    {idx:29, label:{es:'Promoción y marketing', ca:'Promoció i marketing', en:'Promotion and marketing'}},
    {idx:30, label:{es:'Panel de Control (Dashboard)', ca:'Tauler de Control (Dashboard)', en:'Dashboard'}},
    {idx:31, label:{es:'Gestión Económica y punto de equilibrio', ca:'Gestió Econòmica i punt d’equilibri', en:'Financial management and break-even'}},
    {idx:42, label:{es:'Objetivos de ventas y resultado', ca:'Objectius de vendes i resultat', en:'Sales and result targets'}},
    {idx:43, label:{es:'Avisos de pago y recibos domiciliados', ca:'Avisos de pagament i rebuts domiciliats', en:'Payment reminders and direct debits'}},
    {idx:44, label:{es:'Cambios descartados y otros avisos', ca:'Canvis descartats i altres avisos', en:'Discarded changes and other notices'}}
  ]},
  { cat:{es:'Configuración y Cuenta', ca:'Configuració i Compte', en:'Settings and Account'}, items:[
    {idx:32, label:{es:'PIN y bloqueo de acceso', ca:'PIN i bloqueig d’accés', en:'PIN and access lock'}},
    {idx:33, label:{es:'Conectar tu nube (Firebase)', ca:'Connectar el teu núvol (Firebase)', en:'Connect your cloud (Firebase)'}},
    {idx:34, label:{es:'Cambiar el idioma', ca:'Canviar l’idioma', en:'Change the language'}},
    {idx:35, label:{es:'Activar tu licencia', ca:'Activar la teva llicència', en:'Activate your license'}},
    {idx:36, label:{es:'Repetir el tour guiado', ca:'Repetir el tour guiat', en:'Replay the guided tour'}},
    {idx:37, label:{es:'Enlace público y código QR', ca:'Enllaç públic i codi QR', en:'Public link and QR code'}},
    {idx:38, label:{es:'Configurar el aforo', ca:'Configurar l’aforament', en:'Set your venue capacity'}},
    {idx:39, label:{es:'VeriFactu (facturación electrónica)', ca:'VeriFactu (facturació electrònica)', en:'VeriFactu (electronic invoicing)'}}
  ]}
];
function renderHelpTopics(){
  const box = document.getElementById('help-topics-list');
  if(!box) return;
  const lang = getLang();
  box.innerHTML = HELP_TOPIC_GROUPS.map(g => `
    <div class="help-topic-group">
      <div class="help-topic-group-title">${escapeHtml(g.cat[lang] || g.cat.es)}</div>
      ${g.items.map(it => `<button class="help-topic-item" onclick="askHelpTopic(${it.idx})">${escapeHtml(it.label[lang] || it.label.es)}</button>`).join('')}
    </div>
  `).join('');
}
function askHelpTopic(idx){
  const faq = HELP_FAQS[idx];
  if(!faq) return;
  const lang = getLang();
  const group = HELP_TOPIC_GROUPS.flatMap(g => g.items).find(it => it.idx === idx);
  const label = group ? (group.label[lang] || group.label.es) : '';
  switchHelpTab('asistente');
  document.getElementById('help-suggestions').innerHTML = '';
  if(label) appendHelpMessage(escapeHtml(label), 'user');
  // Entrar por un tema también fija el contexto: a partir de aquí un "¿y
  // cómo?" se resuelve contra este tema, igual que si se hubiera preguntado.
  helpConvo.lastIdx = idx;
  helpConvo.misses = 0;
  appendHelpMessage((faq.answers[lang] || faq.answers.es) + helpButtonsHtml(helpRelatedIdxs(idx, 2)), 'bot');
}
let helpChatStarted = false;
function applyHelpI18n(){
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.getAttribute('data-i18n')); });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
}
function toggleHelpPanel(){
  const panel = document.getElementById('help-panel');
  const opening = !panel.classList.contains('active');
  panel.classList.toggle('active');
  if(opening){
    if(!helpChatStarted){
      helpChatStarted = true;
      appendHelpMessage(t('help.assistant.welcome'), 'bot');
      renderHelpSuggestions();
    }
    renderHelpTopics();
  }
}
const HELP_TABS = ['asistente', 'temas', 'contacto'];
function switchHelpTab(tab){
  HELP_TABS.forEach(tb => {
    document.getElementById('help-tab-btn-'+tb).classList.toggle('active', tb===tab);
    document.getElementById('help-tab-'+tb).classList.toggle('active', tb===tab);
  });
}
function renderHelpSuggestions(){
  const box = document.getElementById('help-suggestions');
  const sugs = [t('help.suggestion.1'), t('help.suggestion.2'), t('help.suggestion.3'), t('help.suggestion.4')];
  box.innerHTML = sugs.map(s => `<button class="help-suggestion" onclick="askHelpSuggestion(this)">${escapeHtml(s)}</button>`).join('');
}
function askHelpSuggestion(btn){
  const text = btn.textContent;
  document.getElementById('help-suggestions').innerHTML = '';
  appendHelpMessage(escapeHtml(text), 'user');
  respondHelp(text);
}
function sendHelpMessage(){
  const input = document.getElementById('help-chat-input');
  const text = input.value.trim();
  if(!text) return;
  document.getElementById('help-suggestions').innerHTML = '';
  appendHelpMessage(escapeHtml(text), 'user');
  input.value = '';
  respondHelp(text);
}
/* ============================================================
   ASISTENTE DEL CENTRO DE AYUDA
   Antes era una búsqueda por palabras clave sin memoria: cada mensaje se
   comparaba contra HELP_FAQS y, si no llegaba a la puntuación mínima, se
   contestaba siempre lo mismo. No entendía "¿y cómo?" ni "eso no me
   funciona", no sabía nada del negocio de quien preguntaba, y ante una
   pregunta ambigua elegía una respuesta a ciegas en vez de preguntar.

   Sigue sin haber ninguna IA detrás -a propósito: cuesta dinero por
   consulta, necesita internet y mandaría fuera datos del negocio-, pero
   ahora hace cuatro cosas que antes no:
     1. Mira el estado real de la app antes de responder (helpDynamicAnswer).
        Es lo que ningún asistente externo podría hacer: sabe si quien
        pregunta es el dueño o un empleado, si la nube está configurada, si
        hay mesas dadas de alta...
     2. Recuerda de qué se estaba hablando, así que resuelve los "¿y cómo?"
        y los "no me funciona" contra la última respuesta.
     3. Si duda entre dos temas parecidos, pregunta cuál en vez de acertar
        por casualidad.
     4. Cuando falla dos veces seguidas, ofrece contactar en vez de repetir
        el mismo "no lo he encontrado".
   ============================================================ */

// De qué se está hablando ahora mismo. Es lo que convierte una lista de
// preguntas sueltas en algo que se parece a una conversación.
let helpConvo = { lastIdx: null, candidates: [], misses: 0 };

// Palabras que aparecen en casi cualquier pregunta y solo añaden ruido al
// comparar ("como", "puedo", "quiero"...).
const HELP_STOPWORDS = new Set([
  'como','com','how','que','qué','quin','what','donde','on','where','cual','quina','which',
  'para','per','for','con','amb','with','del','de','la','el','los','las','un','una','uns','unes',
  'the','and','and','por','pel','puedo','puc','can','quiero','vull','want','hacer','fer','make',
  'tengo','tinc','have','hay','hi','there','mi','meu','my','me','em','se','es','en','al','als',
  'si','yes','no','y','i','o','or','a','sobre','about','desde','des','from','esto','aixo','this'
]);

// Un hostelero no escribe "comanda", escribe "pedido", "orden" o "ticket".
// Cada fila agrupa formas de decir lo mismo: si el usuario usa cualquiera,
// cuentan todas al buscar.
const HELP_SYNONYMS = [
  ['mesa','mesas','taula','taules','table','tables'],
  ['comanda','comandas','pedido','pedidos','orden','ordenes','ticket','tickets','order','orders'],
  ['cobrar','cobro','pagar','pago','cuenta','factura','charge','pay','bill','invoice'],
  ['carta','menu','menus','menú','menús','platos','plats','dishes','dish'],
  ['empleado','empleados','camarero','camareros','personal','trabajador','treballador','staff','employee','waiter'],
  ['nube','núvol','cloud','firebase','sincronizar','sincronizacion','sync','sincronitzar'],
  ['reserva','reservas','reservar','reserves','booking','bookings'],
  ['qr','enlace','link','url','web','online'],
  ['pin','contrasena','contraseña','clave','password','acceso','access','entrar','login'],
  ['licencia','llicencia','license','codigo','codi','code','activar','activate'],
  ['stock','inventario','existencias','inventari','inventory'],
  ['escandallo','escandall','coste','cost','costo','ficha','fitxa','costing'],
  ['caja','caixa','cierre','tancament','arqueo','closure'],
  ['cocina','cuina','kitchen','kds'],
  ['sala','floor','comedor'],
  ['borrar','eliminar','quitar','esborrar','delete','remove'],
  ['cambiar','modificar','editar','canviar','change','edit'],
  ['crear','anadir','añadir','nuevo','afegir','nou','add','new','create'],
  ['agotado','agotados','agotar','acabado','acabar','acabo','terminado','esgotat','esgotar','acabat','soldout','sold','out'],
  ['nota','notas','comentario','observacion','anotacion','nota','notes','comment'],
  ['dividir','separar','partir','dividir','split','separate'],
  ['tanda','tandas','marchar','torn','torns','course','courses','fire'],
];
// Índice inverso: palabra -> grupo al que pertenece, para no recorrer la
// tabla entera en cada comparación.
const HELP_SYNONYM_INDEX = (() => {
  const idx = {};
  HELP_SYNONYMS.forEach((grupo, i) => grupo.forEach(w => { idx[w] = i; }));
  return idx;
})();

function normalizeHelpText(s){
  return String(s || '').toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:()"']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
// Reduce una palabra a su raíz aproximada quitando los finales más comunes
// del castellano y el catalán, para que "abriendo", "abrir" y "abro" cuenten
// como la misma. No es un lematizador de verdad, pero acierta mucho más que
// cortar a 3 letras como se hacía antes: "mesa" y "menu" ya no colisionan.
function helpStem(w){
  if(w.length <= 3) return w;
  // Se quitan terminaciones de más a menos larga, incluida la vocal final:
  // sin eso "abro" (4 letras) se quedaba entero mientras "abrir" pasaba a
  // "abr", y no casaban. Cortar la vocal junta también singular y plural
  // ("mesa"/"mesas" → "mes") sin necesidad de reglas aparte.
  const raiz = w
    .replace(/(ciones|cions|mientos|ments|iendo|endo|ando|ados|idos|adas|idas)$/, '')
    .replace(/(cion|cio|miento|ment|ado|ido|ada|ida|ar|er|ir|an|en|as|os|es|a|o|e|s)$/, '');
  return raiz.length >= 3 ? raiz : w;
}
function helpTokens(s){
  const out = new Set();
  normalizeHelpText(s).split(' ').forEach(w => {
    if(!w || w.length < 2 || HELP_STOPWORDS.has(w)) return;
    out.add(helpStem(w));
    // Si la palabra pertenece a un grupo de sinónimos, se añade el grupo
    // entero como una marca común, de modo que "pedido" case con "comanda".
    const g = HELP_SYNONYM_INDEX[w];
    if(g !== undefined) out.add('§' + g);
  });
  return out;
}

// Etiquetas de la pestaña Temas indexadas por pregunta: son formas naturales
// de nombrar cada tema ("Marcar un plato agotado") y funcionan como palabras
// clave extra sin tener que duplicarlas a mano.
const HELP_LABELS_BY_IDX = (() => {
  const m = {};
  HELP_TOPIC_GROUPS.forEach(g => g.items.forEach(it => { m[it.idx] = it.label; }));
  return m;
})();

/* Puntúa cada pregunta frecuente contra lo que ha escrito el usuario y
   devuelve la lista ordenada. Se separa de "responder" para poder decidir
   fuera si hay una ganadora clara, si hay empate (y toca preguntar) o si no
   hay nada. */
function scoreHelpFaqs(text){
  const lang = getLang();
  const norm = normalizeHelpText(text);
  const tokens = helpTokens(text);
  if(!tokens.size) return [];
  // Se puntúa cada frase clave POR SEPARADO y se queda la mejor, en vez de
  // juntar las palabras de todas. Sumándolas, un tema con muchas frases
  // acumulaba coincidencias sueltas y empataba con el que trata justo de lo
  // preguntado: "cómo abro una mesa" puntuaba igual en "Abrir una mesa" que
  // en "Vincular una reserva al abrir mesa", porque su etiqueta también
  // contiene "abrir" y "mesa".
  return HELP_FAQS.map((faq, idx) => {
    const label = HELP_LABELS_BY_IDX[idx];
    const frases = (faq.keywords[lang] || faq.keywords.es)
      .concat(faq.keywords.es)
      .concat(label ? [label[lang] || label.es] : []);
    let mejorFrase = 0, frasesQueTocan = 0;
    frases.forEach(k => {
      const kn = normalizeHelpText(k);
      if(!kn) return;
      const kTokens = helpTokens(k);
      if(!kTokens.size) return;
      let comunes = 0;
      kTokens.forEach(tk => { if(tokens.has(tk)) comunes++; });
      if(!comunes) return;
      frasesQueTocan++;
      // cobertura = qué parte de la frase clave cubre la pregunta. Es el
      // factor que más pesa: una frase corta cubierta del todo ("abrir mesa")
      // describe la intención mucho mejor que media etiqueta larga.
      const cobertura = comunes / kTokens.size;
      const cuantoUsa = comunes / tokens.size;
      let puntos = comunes * 2 + cobertura * 8 + cuantoUsa * 4;
      if(norm.includes(kn)) puntos += kn.split(' ').length * 6; // frase literal
      if(puntos > mejorFrase) mejorFrase = puntos;
    });
    // Que varias frases del mismo tema toquen algo es señal débil pero real.
    const score = mejorFrase ? mejorFrase + Math.min(frasesQueTocan - 1, 3) * 0.5 : 0;
    return {idx, faq, score};
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
}

function helpAnswerOf(idx){
  const lang = getLang();
  const faq = HELP_FAQS[idx];
  return faq ? (faq.answers[lang] || faq.answers.es) : '';
}
function helpLabelOf(idx){
  const lang = getLang();
  const l = HELP_LABELS_BY_IDX[idx];
  return l ? (l[lang] || l.es) : '';
}

/* ------------------------------------------------------------
   Respuestas que dependen del estado real de este negocio.
   Se comprueban ANTES que las preguntas frecuentes: si alguien pregunta por
   qué no puede entrar en Gestión Económica, la respuesta correcta depende de
   si ha entrado como dueño o como empleado, y ninguna respuesta enlatada
   puede acertar siempre.
   ------------------------------------------------------------ */
function helpDynamicAnswer(text, idxDetectado){
  const tokens = helpTokens(text);
  const tiene = (...ws) => ws.some(w => tokens.has(helpStem(normalizeHelpText(w))));
  const session = (typeof getAccessSession === 'function') ? getAccessSession() : null;
  const esEmpleado = session && session.type === 'employee';

  // "No puedo entrar en Gestión Económica / Mi Negocio"
  if(tiene('gestion','economica','economia','minegocio') || /mi negocio|gestion economica/.test(normalizeHelpText(text))){
    if(esEmpleado) return t('help.dyn.gestionEmployee');
    return t('help.dyn.gestionOwner');
  }
  // Nube: la respuesta útil depende de si ya está configurada
  if(tiene('nube','cloud','firebase','sincronizar')){
    const cfg = (typeof getCloudConfig === 'function') ? getCloudConfig() : null;
    return cfg ? t('help.dyn.cloudOk') : t('help.dyn.cloudMissing');
  }
  // Reservas y pedidos online: sin nube no funcionan, y conviene decirlo antes
  if(tiene('reserva','qr','enlace','online')){
    const cfg = (typeof getCloudConfig === 'function') ? getCloudConfig() : null;
    if(!cfg) return t('help.dyn.onlineNeedsCloud');
  }
  // Empleados: si no hay ninguno dado de alta, eso es lo que hay que decir
  if(tiene('empleado','personal','camarero')){
    const emps = (typeof DB !== 'undefined' && DB && DB.employees) ? DB.employees.filter(e => e.active !== false) : [];
    if(!emps.length) return t('help.dyn.noEmployees');
  }
  // Mesas: igual — sin mesas configuradas, el TPV no puede abrir ninguna.
  // El tema 0 es "Abrir una mesa": si el buscador ya ha llegado ahí, da igual
  // cómo lo haya escrito el usuario.
  if(idxDetectado === 0 || idxDetectado === 1 || (tiene('mesa') && tiene('abrir','crear','anadir'))){
    const mesas = (typeof DB !== 'undefined' && DB && DB.tables) ? DB.tables : [];
    if(!mesas.length) return t('help.dyn.noTables');
  }
  return null;
}

/* ------------------------------------------------------------
   Continuaciones: mensajes que no se entienden por sí solos y solo tienen
   sentido respecto a lo último que se dijo.
   ------------------------------------------------------------ */
const HELP_FOLLOWUP_RE = /^(y |i |and )?(como|com|how|que|qué|cual|quina|y eso|i aixo|mas|més|mes|more|otra|una altra|another|no entiendo|no ho entenc|i don'?t understand|explicame|explica'm|explain|no funciona|no va|no em funciona|doesn'?t work|not working|no me sirve|no serveix|sigue igual|segueix igual|still)\b/i;
const HELP_NEGATIVE_RE = /(no funciona|no va|no me sirve|no sirve|no serveix|no em funciona|doesn'?t work|not working|no era eso|no es eso|no es aixo|sigue igual|segueix igual|still)/i;

// Temas de la misma categoría que el último respondido: es lo más parecido a
// "cuéntame más" que se puede ofrecer sin inventarse contenido nuevo.
function helpRelatedIdxs(idx, max){
  const grupo = HELP_TOPIC_GROUPS.find(g => g.items.some(it => it.idx === idx));
  if(!grupo) return [];
  return grupo.items.map(it => it.idx).filter(i => i !== idx).slice(0, max || 3);
}
function helpButtonsHtml(idxs){
  if(!idxs.length) return '';
  return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' +
    idxs.map(i => `<button class="help-suggestion" onclick="askHelpTopic(${i})">${escapeHtml(helpLabelOf(i))}</button>`).join('') +
    '</div>';
}

function respondHelp(text){
  // 1. ¿Es una continuación de lo anterior? ("¿y cómo?", "no me funciona")
  const esContinuacion = HELP_FOLLOWUP_RE.test(normalizeHelpText(text)) && helpTokens(text).size <= 3;
  // Si venimos de una desambiguación todavía no hay respuesta dada, pero sí
  // sabemos entre qué temas dudábamos: sirven igual para continuar.
  const contexto = helpConvo.lastIdx !== null ? helpConvo.lastIdx
                 : (helpConvo.candidates.length ? helpConvo.candidates[0] : null);
  if(esContinuacion && contexto !== null){
    const relacionados = helpConvo.lastIdx !== null
      ? helpRelatedIdxs(helpConvo.lastIdx, 3)
      : helpConvo.candidates.slice(0, 3);
    if(HELP_NEGATIVE_RE.test(text)){
      appendHelpMessage(t('help.assistant.notWorking') + helpButtonsHtml(relacionados), 'bot');
    }else{
      appendHelpMessage(t('help.assistant.related') + helpButtonsHtml(relacionados), 'bot');
    }
    return;
  }

  // 2. Buscar entre las preguntas frecuentes (hace falta antes que el paso 3:
  //    saber de qué tema se habla es lo que permite responder con el estado
  //    real sin tener que adivinar el verbo que ha usado el usuario).
  const res = scoreHelpFaqs(text);
  const mejor = res[0];

  // 3. ¿La respuesta depende del estado real del negocio?
  const dinamica = helpDynamicAnswer(text, mejor ? mejor.idx : null);
  if(dinamica){
    helpConvo.misses = 0;
    if(mejor) helpConvo.lastIdx = mejor.idx;
    appendHelpMessage(dinamica, 'bot');
    return;
  }

  if(!mejor || mejor.score < 4){
    helpConvo.misses++;
    // Al segundo fallo seguido no tiene sentido repetir "no lo encuentro":
    // se ofrece hablar con una persona.
    appendHelpMessage(helpConvo.misses >= 2 ? t('help.assistant.escalate') : t('help.assistant.fallback'), 'bot');
    return;
  }

  // 4. Empate: dos temas casi igual de probables. Preguntar en vez de acertar
  //    por casualidad — equivocarse aquí manda al usuario a otra pantalla.
  const segundo = res[1];
  if(segundo && segundo.score >= mejor.score * 0.9 && mejor.score < 10){
    helpConvo.candidates = [mejor.idx, segundo.idx];
    const tercero = res[2] && res[2].score >= mejor.score * 0.9 ? [res[2].idx] : [];
    appendHelpMessage(
      t('help.assistant.disambiguate') + helpButtonsHtml(helpConvo.candidates.concat(tercero)),
      'bot');
    return;
  }

  // 5. Respuesta clara
  helpConvo.misses = 0;
  helpConvo.lastIdx = mejor.idx;
  appendHelpMessage(helpAnswerOf(mejor.idx) + helpButtonsHtml(helpRelatedIdxs(mejor.idx, 2)), 'bot');
}
function appendHelpMessage(html, who){
  const box = document.getElementById('help-chat-messages');
  const div = document.createElement('div');
  div.className = 'help-msg ' + who;
  div.innerHTML = html;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function openHelpContactEmail(){
  const subject = encodeURIComponent(t('help.contact.subject') + ((DB.business && DB.business.name) ? ' - ' + DB.business.name : ''));
  const body = encodeURIComponent(t('help.contact.bodyIntro') + ((DB.business && DB.business.name) ? ' ' + t('help.contact.businessSuffix').replace('${name}', DB.business.name) : '') + ':\n\n');
  window.location.href = 'mailto:gastrogoan@gmail.com?subject=' + subject + '&body=' + body;
}
/* ============================================================
   INFORMAR DE UN FALLO
   ============================================================
   De los fallos serios encontrados hasta hoy, casi todos los encontró el dueño
   USANDO la app, no las pruebas. Con 5.000 licencias habrá 5.000 personas
   usándola de formas que nadie puede simular, y hasta ahora esa información no
   tenía por dónde llegar: el cliente se encuentra algo raro, se encoge de
   hombros y sigue. Un fallo que nadie cuenta es un fallo que sigue ahí.

   Lo que hace útil un aviso NO es la descripción —"no me deja editar los
   empleados" costó una conversación entera de averiguar—, es el CONTEXTO
   técnico. Y eso el hostelero no lo sabe contar. Lo rellena la app.

   Se manda por `mailto:`, abriendo su propio correo: sin servidor, sin
   formulario de pago, sin nada que crezca con el número de licencias. A 5.000
   clientes sigue costando cero. Lo que se pierde es que puede cerrar el correo
   sin darle a enviar; es un precio justo por no montar un backend.

   ⚠️ NO VIAJA NINGÚN DATO DEL NEGOCIO. Ni ventas, ni clientes, ni el código de
   licencia, ni PINes. Solo qué pantalla, qué versión, qué navegador y en qué
   estado está la nube. */
function contextoParaInformeDeFallo(){
  const lineas = [];
  const vista = document.querySelector('.view.active');
  lineas.push('Pantalla: ' + (vista ? vista.id.replace('view-', '') : '(ninguna)'));
  lineas.push('Área: ' + (typeof currentArea === 'function' ? currentArea() : '?'));
  lineas.push('Versión: ' + (typeof GG_BUILD !== 'undefined' ? GG_BUILD : '?'));
  lineas.push('Idioma: ' + (typeof getLang === 'function' ? getLang() : '?'));
  // Qué modo de sesión: el mismo fallo se comporta distinto según quién entre,
  // y es lo primero que hay que saber para reproducirlo.
  const ses = (typeof getAccessSession === 'function') ? getAccessSession() : null;
  lineas.push('Sesión: ' + (ses ? ses.type + (ses.area ? ' (' + ses.area + ')' : '') : '?'));
  lineas.push('Nube: ' + (typeof lastSyncBadgeState !== 'undefined' ? (lastSyncBadgeState || 'sin conectar') : '?')
    + (typeof lastSyncErrorCode !== 'undefined' && lastSyncErrorCode ? ' — ' + lastSyncErrorCode : ''));
  lineas.push('Pantalla: ' + window.innerWidth + '×' + window.innerHeight);
  lineas.push('Navegador: ' + navigator.userAgent);
  if(Array.isArray(window.ggErroresRecientes) && window.ggErroresRecientes.length){
    lineas.push('Últimos errores: ' + window.ggErroresRecientes.slice(-3).join(' | '));
  }
  return lineas.join('\n');
}

/* Los errores de JavaScript que se hayan producido, para adjuntarlos. Es lo
   que convierte "se queda en blanco" en algo localizable. Solo los tres
   últimos y recortados: no se trata de mandar un volcado. */
if(typeof window !== 'undefined'){
  window.ggErroresRecientes = [];
  window.addEventListener('error', e => {
    const txt = (e && e.message ? e.message : 'error') + (e && e.filename ? ' @' + String(e.filename).split('/').pop() + ':' + e.lineno : '');
    window.ggErroresRecientes.push(txt.slice(0, 200));
    if(window.ggErroresRecientes.length > 5) window.ggErroresRecientes.shift();
  });
  // GG-060: una promesa rechazada sin gestionar (un guardado, una fusión de la nube) no pasa por «error» y dejaba el informe de fallo sin rastro.
  window.addEventListener('unhandledrejection', e => {
    const r = e && e.reason; const m = r && (r.message || String(r)) || 'promesa rechazada';
    window.ggErroresRecientes.push(('promesa: ' + m).slice(0, 200));
    if(window.ggErroresRecientes.length > 5) window.ggErroresRecientes.shift();
  });
}

function enviarInformeDeFallo(){
  const quePaso = (document.getElementById('bug-que-paso') || {}).value || '';
  const queEsperaba = (document.getElementById('bug-que-esperaba') || {}).value || '';
  if(!quePaso.trim()){
    showToast(t('help.bug.needWhat'));
    const el = document.getElementById('bug-que-paso');
    if(el) el.focus();
    return;
  }
  const nombre = (DB.business && DB.business.name) || '';
  const asunto = 'FALLO GastroGoan' + (nombre ? ' - ' + nombre : '');
  const cuerpo = t('help.bug.mailWhat') + ':\n' + quePaso.trim()
    + '\n\n' + t('help.bug.mailExpected') + ':\n' + (queEsperaba.trim() || '-')
    + '\n\n--- ' + t('help.bug.mailContext') + ' ---\n' + contextoParaInformeDeFallo() + '\n';
  window.location.href = 'mailto:gastrogoan@gmail.com?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(cuerpo);
  showToast(t('help.bug.sent'));
}

// Copia el email de soporte al portapapeles, por si el cliente de correo
// del dispositivo no se abre automáticamente con el enlace mailto.
function copyHelpContactEmail(){
  const email = 'gastrogoan@gmail.com';
  const done = () => showToast(t('help.contact.copied'));
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(email).then(done).catch(done);
  } else {
    const ta = document.createElement('textarea');
    ta.value = email; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch(e){}
    document.body.removeChild(ta);
    done();
  }
}

/* ===== Chat interno ===== */
const CHAT_CHANNELS = ['general', 'cocina', 'sala'];
const CHAT_CHANNEL_LABEL_KEYS = {general:'label.general', cocina:'folder.cocina.title', sala:'folder.sala.title'};
function chatChannelLabel(ch){ return t(CHAT_CHANNEL_LABEL_KEYS[ch]) || ch; }
let currentChatChannel = 'general';
// Qué canales puede VER cada uno depende del área en la que esté el
// dispositivo/persona en ese momento (currentFolder), igual que el resto de
// la app separa Cocina de Sala: en Cocina solo se ve General+Cocina, en
// Sala solo General+Sala, para que un camarero no pueda leer el chat de
// cocina ni un cocinero el de sala. El dueño/a, al entrar en Gestión (o en
// cualquier otro punto sin un área de sala/cocina concreta, como el inicio),
// ve los tres para poder supervisar ambos.
function visibleChatChannels(){
  if(currentFolder === 'cocina') return ['general', 'cocina'];
  if(currentFolder === 'sala') return ['general', 'sala'];
  return CHAT_CHANNELS.slice();
}
// Quién escribe en el chat lo determina siempre la sesión con la que se ha
// entrado — empleado con su propio PIN, o propietario con el PIN del
// negocio — igual que loggedInEmployeeId() ya usa en el resto de la app
// (mesa asignada, autorización de descuentos...) para no preguntar dos
// veces algo que ya se sabe. No hace falta ningún selector ni volver a
// verificar con PIN solo para mandar un mensaje: quien ha entrado como
// propietario ya se sabe que es el propietario, y quien ha entrado como
// empleado ya se sabe quién es.
function getChatAuthor(){
  const empId = loggedInEmployeeId();
  return empId != null ? String(empId) : 'owner';
}
function getChatAuthorName(val){
  if(val === 'owner') return t('common.chef');
  const e = DB.employees.find(x => String(x.id) === String(val));
  return e ? e.name : t('common.chef');
}
function populateChatAuthorSelect(){
  const label = document.getElementById('chat-author-row-label');
  if(label) label.textContent = t('label.writingAsName').replace('${name}', getChatAuthorName(getChatAuthor()));
}
// Oculta las pestañas de canal que no le corresponden ver a esta área
// (ver visibleChatChannels), y si el canal activo ya no es visible, cambia
// al primero que sí lo sea.
function applyChatAreaRestrictions(){
  const visible = visibleChatChannels();
  CHAT_CHANNELS.forEach(c => {
    const btn = document.getElementById('chat-tab-btn-'+c);
    if(btn) btn.style.display = visible.includes(c) ? '' : 'none';
  });
  if(!visible.includes(currentChatChannel)){
    currentChatChannel = visible[0];
  }
  CHAT_CHANNELS.forEach(c => document.getElementById('chat-tab-btn-'+c)?.classList.toggle('active', c===currentChatChannel));
}
function toggleChatPanel(){
  const panel = document.getElementById('chat-panel');
  const opening = !panel.classList.contains('active');
  panel.classList.toggle('active');
  if(opening){
    applyChatAreaRestrictions();
    populateChatAuthorSelect();
    chatRecordarLeido(currentChatChannel);
    renderChatMessages();
    markChatRead(currentChatChannel);
    updateChatBadge();
  }
}
function switchChatTab(channel){
  currentChatChannel = channel;
  CHAT_CHANNELS.forEach(c => document.getElementById('chat-tab-btn-'+c).classList.toggle('active', c===channel));
  populateChatAuthorSelect();
  chatRecordarLeido(channel);
  renderChatMessages();
  markChatRead(channel);
  updateChatBadge();
}
/* Los mensajes AUTOMÁTICOS del chat (pedir ayuda, avisar de un pase, una incidencia, un aviso rápido a sala) se guardaban ya escritos
   en el idioma del aparato que los mandó: un camarero con la app en inglés dejaba «Manager needs help right now» y el dueño lo leía en
   inglés entre mensajes en castellano. Un dato guardado no se traduce, se traduce al mostrarlo (norma de i18n): el mensaje lleva
   `sys` = {k, …parámetros} y se compone aquí en el idioma de quien lo lee. `text` se conserva como respaldo (otros aparatos con una
   versión anterior, avisos del navegador) y para los mensajes antiguos, que se reconocen por su plantilla en cualquiera de los tres idiomas. */
function chatNombreAutor(m){
  return String(m && m.authorId) === 'owner' ? t('common.chef') : (m && m.authorName) || '';
}
function chatTextoDe(m){
  if(!m) return '';
  const s = m.sys;
  if(s && s.k === 'urgentHelp') return t('chat.urgentDefaultText').replace('${name}', chatNombreAutor(m));
  if(s && s.k === 'pase') return `🍳 ${s.titulo}: ${gl({es:'listo en el pase, venid a recogerlo', ca:'llest al pas, veniu a recollir-ho', en:'ready at the pass, come and collect'})}`;
  if(s && s.k === 'avisoSala' && typeof AVISOS_SALA !== 'undefined' && AVISOS_SALA[s.i]) return '🍳 ' + gl(AVISOS_SALA[s.i]);
  if(s && s.k === 'avisoCocina' && typeof AVISOS_COCINA !== 'undefined' && AVISOS_COCINA[s.i]) return '🔔 ' + gl(AVISOS_COCINA[s.i]);
  if(s && s.k === 'agotado') return (s.agotado ? '🚫 ' + gl({es:'Agotado', ca:'Esgotat', en:'Sold out'}) : '✅ ' + gl({es:'Vuelve a haber', ca:'Torna a haver-n\'hi', en:'Back in stock'})) + ': ' + s.nombre;
  if(s && s.k === 'incidencia' && typeof incidenciaTipoLabel === 'function') return `⚠ ${s.titulo}: ${incidenciaTipoLabel(s.tipo)}${s.texto ? ' — ' + s.texto : ''}`;
  // Mensajes de antes de `sys`: «<nombre> necesita ayuda ahora mismo» en cualquiera de los tres idiomas
  if(m.urgent && !s){
    for(const lg of ['es', 'ca', 'en']){
      const plantilla = (I18N[lg] || {})['chat.urgentDefaultText'];
      if(!plantilla) continue;
      const [pre, post] = plantilla.split('${name}');
      if(String(m.text).startsWith(pre) && String(m.text).endsWith(post)) return t('chat.urgentDefaultText').replace('${name}', chatNombreAutor(m));
    }
  }
  return m.text;
}
function renderChatMessages(){
  const box = document.getElementById('chat-messages');
  const author = getChatAuthor();
  const msgs = (DB.chatMessages||[]).filter(m => m.channel === currentChatChannel);
  chatPintados = (DB.chatMessages||[]).length;
  const leido = chatLeidoAlEntrar[currentChatChannel];
  const esNuevo = m => leido !== undefined && String(m.authorId) !== String(author) && (!leido || m.ts > leido);
  box.innerHTML = msgs.map(m => `
    <div class="help-msg ${String(m.authorId)===String(author) ? 'own' : 'other'}${m.urgent?' chat-msg-urgent':''}${esNuevo(m)?' chat-msg-new':''}">
      <span class="chat-meta">${m.urgent?'<i class="ti ti-alert-triangle"></i> ':''}${escapeHtml(chatNombreAutor(m))} · ${fmtHora(m.ts)}${esNuevo(m)?` <span class="chat-new-tag">${t('chat.new')}</span>`:''}<button class="chat-pin" onclick="pinChatMessage(${m.id})" data-tip="${escapeHtml(t('chat.pinMessage'))}" aria-label="${escapeHtml(t('chat.pinMessage'))}"><i class="ti ti-pin"></i></button></span>
      <span class="chat-txt">${escapeHtml(chatTextoDe(m))}</span>
    </div>
  `).join('') || `<div class="empty" style="padding:20px"><i class="ti ti-messages-off"></i> ${t('msg.noMessagesInChannelYet').replace('${channel}', escapeHtml(chatChannelLabel(currentChatChannel)))}</div>`;
  box.scrollTop = box.scrollHeight;
  renderChatPinned();
}
function sendChatMessage(){
  const input = document.getElementById('chat-input');
  const text = input.value.trim();
  if(!text) return;
  const authorId = getChatAuthor();
  DB.chatMessages.push({
    id: genId(),
    channel: currentChatChannel,
    authorId,
    authorName: getChatAuthorName(authorId),
    text,
    ts: new Date().toISOString()
  });
  saveDB();
  input.value = '';
  renderChatMessages();
  markChatRead(currentChatChannel); updateChatBadge();
}

// Mensaje fijado por canal: queda arriba del todo hasta que alguien lo
// quite, para avisos del día ("hoy no hay salmón") que no deben perderse
// entre los mensajes sueltos del chat.
function renderChatPinned(){
  const box = document.getElementById('chat-pinned');
  if(!box) return;
  if(!DB.chatPinned) DB.chatPinned = {};
  const pinnedId = DB.chatPinned[currentChatChannel];
  const msg = pinnedId ? (DB.chatMessages||[]).find(m => m.id === pinnedId) : null;
  box.innerHTML = msg ? `
    <div class="chat-pinned-bar">
      <i class="ti ti-pin"></i>
      <span style="flex:1"><strong>${escapeHtml(chatNombreAutor(msg))}:</strong> ${escapeHtml(chatTextoDe(msg))}</span>
      <button class="btn btn-sm btn-icon" onclick="unpinChatMessage()"><i class="ti ti-x"></i></button>
    </div>` : '';
}
function pinChatMessage(msgId){
  if(!DB.chatPinned) DB.chatPinned = {};
  DB.chatPinned[currentChatChannel] = msgId;
  saveDB();
  renderChatPinned();
  showToast(t('chat.pinnedOk'));
}
function unpinChatMessage(){
  if(!DB.chatPinned) return;
  delete DB.chatPinned[currentChatChannel];
  saveDB();
  renderChatPinned();
}

// Botón de "necesito ayuda ya": manda un mensaje marcado como urgente al
// canal General (lo ven todos, no solo el área actual) con un pitido, para
// pedir ayuda al encargado/dueño sin tener que ir a buscarlo físicamente.
function sendUrgentHelpAlert(){
  const authorId = getChatAuthor();
  const authorName = getChatAuthorName(authorId);
  DB.chatMessages.push({
    id: genId(), channel: 'general', authorId, authorName,
    text: t('chat.urgentDefaultText').replace('${name}', authorName), sys: {k: 'urgentHelp'},
    ts: new Date().toISOString(), urgent: true
  });
  saveDB();
  if(typeof playNewRequestAlert === 'function') playNewRequestAlert();
  if(typeof sendPushToAll === 'function') sendPushToAll('🚨 ' + authorName, t('chat.urgentDefaultText').replace('${name}', authorName));
  showToast(t('chat.urgentSent'));
  if(currentChatChannel !== 'general'){ switchChatTab('general'); } else { renderChatMessages(); }
}
/* «Leído hasta» = lo MÁS TARDÍO entre ahora y el último mensaje del canal. Con solo la hora de este aparato, un mensaje
   enviado desde otro con el reloj unos minutos adelantado tenía una hora FUTURA y se quedaba «sin leer» para siempre:
   se abría el chat y el aviso no se quitaba. */
function markChatRead(channel){
  let hasta = new Date().toISOString();
  (DB.chatMessages || []).forEach(m => { if(m.channel === channel && m.ts > hasta) hasta = m.ts; });
  localStorage.setItem(chatLeidoClave(channel), hasta);
  if(typeof avisosProgramar === 'function') avisosProgramar();   // leer un chat apaga su aviso en la campana
}
/* Lo que ya estaba leído al ENTRAR en cada canal: lo posterior se pinta resaltado («Nuevo») mientras dure esta visita,
   también lo que llegue con el panel abierto. Al volver a entrar ya cuenta como leído. */
const chatLeidoAlEntrar = {};
/* 17/12: «leído hasta» es de ESTE aparato Y de este negocio (lsClaveDeNegocio): con dos negocios en el mismo aparato, leer el chat de uno daba por leído el del otro.
   El negocio por defecto conserva la clave de siempre, así que no se pierde lo ya guardado. */
function chatLeidoClave(channel){ return lsClaveDeNegocio('chatLastRead_' + channel); }
function chatRecordarLeido(channel){ chatLeidoAlEntrar[channel] = localStorage.getItem(chatLeidoClave(channel)) || ''; }
let chatPintados = -1;
/* Llega algo de la nube: el contador se recalcula SIN que nadie toque nada y, si el chat está abierto, se pinta lo nuevo. */
function chatAlLlegarDeLaNube(){
  const n = (DB.chatMessages || []).length;
  const panel = document.getElementById('chat-panel');
  if(panel && panel.classList.contains('active') && n !== chatPintados) renderChatMessages();
  /* 17/12: con la ventana de mensajes directos abierta, lo que llega de otro aparato se pinta al momento (antes solo al cerrarla y volver a abrirla) y, como se
     está mirando, cuenta como leído (si no, la respuesta que estabas viendo salía luego como «sin leer»). */
  if(typeof dmChatEmployeeId !== 'undefined' && dmChatEmployeeId != null && document.getElementById('dm-chat-messages')){
    renderDirectChatMessages();
    markChatRead(directChatChannel(dmChatEmployeeId));
  }
  updateChatBadge();
}
function updateChatBadge(){
  const badge = document.getElementById('chat-badge');
  if(!badge) return;
  let unread = 0;
  // Solo cuenta los canales visibles en el área actual (no avisa del área contraria).
  // Mis propios mensajes NO cuentan (antes, al escribir en el chat te salía un «1» por lo que acababas de mandar), y con el panel
  // abierto en ese canal tampoco: lo que llega mientras lo estás mirando ya lo estás leyendo.
  const yo = getChatAuthor();
  const panelAbierto = !!(document.getElementById('chat-panel') && document.getElementById('chat-panel').classList.contains('active'));
  visibleChatChannels().forEach(c => {
    if(panelAbierto && c === currentChatChannel){ markChatRead(c); return; }
    const lastRead = localStorage.getItem(chatLeidoClave(c));
    const count = (DB.chatMessages||[]).filter(m => m.channel===c && String(m.authorId) !== String(yo) && (!lastRead || m.ts > lastRead)).length;
    unread += count;
  });
  const fab = document.getElementById('chat-fab');
  if(fab) fab.classList.toggle('chat-con-aviso', unread > 0);
  if(unread > 0){
    badge.style.display = 'flex';
    badge.textContent = unread > 9 ? '9+' : String(unread);
  } else {
    badge.style.display = 'none';
  }
}

/* ===== Chat directo dueño-empleado =====
   Reutiliza DB.chatMessages (ya en MERGEABLE_ARRAYS, ya sincroniza solo)
   con un canal 'dm:<employeeId>' por empleado — solo dos participantes,
   dueño y ese empleado. Funciones aparte de las del chat de equipo
   (renderChatMessages/sendChatMessage) porque esas usan los ids fijos
   #chat-messages/#chat-input del panel de chat interno, que está SIEMPRE
   en el DOM (aunque oculto): reusar esos mismos ids en un modal aparte
   pisaría uno de los dos con un id duplicado.
   El autor NO se decide con getChatAuthor() (la sesión general del
   dispositivo) sino con el parámetro asOwner, que refleja con qué se
   desbloqueó ESTA tarjeta en concreto: sesión de propietario, o el PIN
   del propio empleado — es más fiable en un dispositivo compartido donde
   la sesión general no tiene por qué coincidir con quién está mirando
   la ficha en ese momento. */
function directChatChannel(employeeId){ return 'dm:' + employeeId; }
let dmChatEmployeeId = null;
let dmChatAsOwner = false;
function directChatUnreadCount(employeeId, asOwner){
  const channel = directChatChannel(employeeId);
  const lastRead = localStorage.getItem(chatLeidoClave(channel));
  const otherAuthor = asOwner ? String(employeeId) : 'owner';
  return (DB.chatMessages||[]).filter(m => m.channel===channel && String(m.authorId)===otherAuthor && (!lastRead || m.ts > lastRead)).length;
}
function openEmployeeDirectChat(employeeId, asOwner){
  const e = DB.employees.find(x=>x.id===employeeId);
  if(!e) return;
  dmChatEmployeeId = employeeId;
  dmChatAsOwner = asOwner;
  const otherName = asOwner ? e.name : t('common.chef');
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-message"></i> ${escapeHtml(otherName)}</h3>
      <button class="modal-close" onclick="closeModal()">&times;</button>
    </div>
    <div class="help-chat-messages" id="dm-chat-messages" style="max-height:50vh"></div>
    <div class="help-chat-input-row">
      <input type="text" id="dm-chat-input" placeholder="${t('ph.writeMessage')}" onkeydown="if(event.key==='Enter') sendDirectChatMessage()">
      <button onclick="sendDirectChatMessage()"><i class="ti ti-send"></i></button>
    </div>
  `);
  renderDirectChatMessages();
  markChatRead(directChatChannel(employeeId));
}
function renderDirectChatMessages(){
  const box = document.getElementById('dm-chat-messages');
  if(!box || dmChatEmployeeId == null) return;
  const author = dmChatAsOwner ? 'owner' : String(dmChatEmployeeId);
  const msgs = (DB.chatMessages||[]).filter(m => m.channel === directChatChannel(dmChatEmployeeId));
  box.innerHTML = msgs.map(m => `
    <div class="help-msg ${String(m.authorId)===author ? 'own' : 'other'}">
      <span class="chat-meta">${escapeHtml(m.authorName)} · ${fmtHora(m.ts)}</span>
      ${escapeHtml(m.text)}
    </div>
  `).join('') || `<div class="empty" style="padding:20px"><i class="ti ti-messages-off"></i> ${t('chat.dmEmpty')}</div>`;
  box.scrollTop = box.scrollHeight;
}
function sendDirectChatMessage(){
  const input = document.getElementById('dm-chat-input');
  const text = input.value.trim();
  if(!text || dmChatEmployeeId == null) return;
  const authorId = dmChatAsOwner ? 'owner' : dmChatEmployeeId;
  DB.chatMessages.push({
    id: genId(),
    channel: directChatChannel(dmChatEmployeeId),
    authorId,
    authorName: getChatAuthorName(authorId),
    text,
    ts: new Date().toISOString()
  });
  saveDB();
  input.value = '';
  renderDirectChatMessages();
  markChatRead(directChatChannel(dmChatEmployeeId));
}

/* ============== Áreas de trabajo ============== */
const FOLDERS = {
  cocina: {
    icon:'ti-chef-hat', color:'var(--ink)',
    modules:[
      {id:'comandascocina', icon:'ti-bell-ringing'},
      {id:'carta', icon:'ti-tools-kitchen-2'},
      {id:'idr', icon:'ti-flask'},
      {id:'proveedores', icon:'ti-building-factory-2'},
      {id:'megalista', icon:'ti-list-details'},
      {id:'escandallo', icon:'ti-calculator'},
      {id:'fichas', icon:'ti-file-description'},
      {id:'pedidos', icon:'ti-shopping-cart'},
      {id:'stock', icon:'ti-package'},
      {id:'horarios', icon:'ti-calendar-time'},
      {id:'distribucion', icon:'ti-clipboard-list'},
      {id:'limpieza', icon:'ti-spray'},
    ]
  },
  sala: {
    icon:'ti-glass-full', color:'var(--olive)',
    modules:[
      {id:'tpv', icon:'ti-device-desktop'},
      {id:'reservas', icon:'ti-calendar-event'},
      {id:'clientes', icon:'ti-address-book'},
      {id:'carta', icon:'ti-glass-cocktail'},
      {id:'idr', icon:'ti-flask'},
      {id:'proveedores', icon:'ti-building-factory-2'},
      {id:'megalista', icon:'ti-list-details'},
      {id:'escandallo', icon:'ti-calculator'},
      {id:'fichas', icon:'ti-file-description'},
      {id:'stock', icon:'ti-package'},
      {id:'pedidos', icon:'ti-shopping-cart'},
      {id:'horarios', icon:'ti-calendar-time'},
      {id:'distribucion', icon:'ti-clipboard-list'},
      {id:'limpieza', icon:'ti-spray'},
      {id:'promocion', icon:'ti-speakerphone'},
    ]
  },
  gestion: {
    icon:'ti-chart-histogram', color:'var(--ink)',
    modules:[
      {id:'manual', icon:'ti-book'},
      {id:'minegocio', icon:'ti-building-store'},
      {id:'dashboard', icon:'ti-layout-dashboard'},
      {id:'economia', icon:'ti-coin'},
      {id:'plan360', icon:'ti-compass'},
    ]
  }
};
// Módulos que solo aportan valor si se pueden editar de verdad (costes,
// márgenes, gestión de proveedores...): a un empleado sin permiso de
// edición no le sirve de nada verlos en modo solo-lectura, así que
// directamente no aparecen en su carpeta — menos ruido, y no ve datos de
// coste/margen que no le corresponden. El propietario y quien SÍ tiene
// permiso de editar (canUnlockEdit) los siguen viendo todos.
const HIDDEN_MODULES_WHEN_LOCKED = {
  cocina: ['carta', 'proveedores', 'megalista', 'escandallo', 'idr'],
  sala: ['carta', 'proveedores', 'megalista', 'escandallo', 'idr']
};
const MODULE_FOLDER = {};
Object.entries(FOLDERS).forEach(([key, f]) => f.modules.forEach(m => { if(MODULE_FOLDER[m.id] === undefined) MODULE_FOLDER[m.id] = key; }));

let currentFolder = null;

/* Devuelve el área (Cocina/Sala) según la carpeta de trabajo actual.
   Los módulos compartidos (Mega Lista, Escandallo, Stock, etc.) se
   filtran por esta área para mantener cocina y sala separados. */
function currentArea(){
  return currentFolder === 'sala' ? 'sala' : 'cocina';
}

// Última área (Cocina/Sala) en la que el usuario estuvo trabajando de
// verdad, para que las pantallas de Gestión (Manual, etc.) que no
// pertenecen a ninguna de las dos áreas puedan mostrar contenido area-aware
// con criterio, en vez de asumir siempre Cocina por defecto.
let lastArea = localStorage.getItem('gg_last_area') || 'cocina';
function rememberLastArea(key){
  if(key === 'cocina' || key === 'sala'){
    lastArea = key;
    localStorage.setItem('gg_last_area', key);
  }
}

/* ============== Navigation ============== */
function goHome(){
  if(ggEditorSucio()){ ggGuardarSiHaceFalta(() => goHome()); return; }
  const session = getAccessSession();
  if(session && session.type === 'employee'){
    // Un empleado no tiene "Inicio": su única carpeta es su área de
    // trabajo, así que "ir a inicio" simplemente se queda en ella.
    openFolder(session.area);
    return;
  }
  if(!(session && session.type === 'owner')) lockEditMode();
  if(ownerUnlocked){ ownerUnlocked = false; const lockBtn = document.getElementById('lock-btn'); if(lockBtn) lockBtn.style.display = 'none'; }
  areaUnlocked = {cocina:false, sala:false};
  navigate('home');
}
function openFolder(key){
  if(ggEditorSucio()){ ggGuardarSiHaceFalta(() => openFolder(key)); return; }
  const session = getAccessSession();
  // Un empleado solo puede estar en su propia área — nunca en la otra.
  if(session && session.type === 'employee' && session.area) key = session.area;
  if(!(session && session.type === 'owner')) lockEditMode();
  if(ownerUnlocked){ ownerUnlocked = false; const lockBtn = document.getElementById('lock-btn'); if(lockBtn) lockBtn.style.display = 'none'; }
  // Igual que Gestión: salir de Cocina/Sala (o simplemente volver a entrar)
  // vuelve a pedir el PIN del área la próxima vez.
  areaUnlocked = {cocina:false, sala:false};
  currentFolder = key;
  rememberLastArea(key);
  navigate('folder');
  // Si el chat quedó abierto de antes, actualiza qué pestañas puede ver
  // ahora que ha cambiado de área (Cocina/Sala/Gestión).
  if(document.getElementById('chat-panel')?.classList.contains('active')){
    applyChatAreaRestrictions();
    renderChatMessages();
  }
}
let ownerUnlocked = false;
let tourOwnerUnlockedByTour = false;
let editUnlocked = false;

// Sesión de propietario real, a diferencia de editUnlocked (que también
// tiene un empleado con "puede editar" activo). Úsalo en cualquier acción
// que toque datos de OTRO empleado (asignar/quitar tareas o platos suyos,
// gestionar su ficha, etc.) — editUnlocked por sí solo no basta para eso.
function isOwnerSession(){
  return document.body.classList.contains('owner-session');
}

function lockEditMode(){
  editUnlocked = false;
  document.body.classList.remove('edit-unlocked');
}

// Quien entró por "Acceso Propietarios" ya se identificó a nivel de
// dispositivo: no tiene sentido pedirle otro PIN más para poder editar
// Cocina/Sala (antes hacía falta aunque ya fueras el dueño). Se llama al
// iniciar sesión como propietario y al reanudar una sesión de propietario
// guardada en el arranque.
//
// "owner-session" es distinto de "edit-unlocked": edit-unlocked (.owner-only)
// se concede también a un empleado con canUnlockEdit, pensado solo para que
// no tenga que pedir PIN para tocar turnos/inventario de SU área. Pero eso
// dejaba a la vista (y accionables) botones pensados solo para el
// propietario real — editar la ficha de otro compañero, resetearle el PIN,
// aprobar sus vacaciones o cambios de turno — a cualquier empleado con ese
// permiso, aunque nunca se le quiso dar gestión de personal de todo el
// equipo. .owner-strict (gobernado por esta clase) solo se muestra en una
// sesión de propietario de verdad.
function applyOwnerSessionEditRights(){
  editUnlocked = true;
  document.body.classList.add('edit-unlocked', 'owner-session');
}

// Un empleado ya se identificó con su propio PIN al entrar por "Acceso
// Empleados" — no tiene sentido pedirle un PIN otra vez para editar. Ya no
// hay botón que pulsar: si el propietario marcó su ficha como "puede
// editar" (canUnlockEdit), entra directamente en modo edición de su área;
// si no, se queda en vista de solo consulta, sin ningún control para
// cambiarlo. Se llama al iniciar sesión de empleado y al reanudarla.
function applyEmployeeSessionEditRights(employeeId){
  document.body.classList.remove('owner-session');
  const emp = (DB.employees||[]).find(e => e.id === employeeId);
  if(emp && emp.canUnlockEdit){
    editUnlocked = true;
    document.body.classList.add('edit-unlocked');
  }else{
    lockEditMode();
  }
}

// Los 4 módulos de HIDDEN_MODULES_WHEN_LOCKED (más arriba) solo se ocultaban
// en el listado de la carpeta — un empleado sin canUnlockEdit podía seguir
// entrando a navigate('carta')/renderView('escandallo') directamente (URL a
// mano, o simplemente llamando la función desde la consola), viendo costes y
// márgenes que por diseño no le corresponden, y en varias de sus funciones
// de creación/edición podía además guardar cambios reales (el borrado ya
// comprobaba permiso, pero crear/editar no). Este guard es la protección de
// verdad, no solo la de ocultarlos en el listado.
function isReadonlyLockedModule(view){
  if(isOwnerSession() || editUnlocked) return false;
  return ['carta', 'proveedores', 'megalista', 'escandallo'].includes(view);
}
function isGestionLocked(view){
  if(ownerUnlocked) return false;
  // Quien ya entró por "Acceso Propietarios" no tiene que volver a meter el
  // PIN del negocio para entrar en Gestión — ya se identificó como
  // propietario a nivel de dispositivo/sesión, igual que ya pasa con Cocina
  // y Sala (ver isOperationalAreaLocked). Antes esto solo miraba
  // "ownerUnlocked" (que solo se pone a true metiendo el PIN aquí mismo),
  // así que una sesión de propietario de verdad tenía que desbloquear
  // Gestión con PIN de todos modos — justo lo contrario de "solo puede
  // verlo él".
  const session = getAccessSession();
  if(session && session.type === 'owner') return false;
  if(MODULE_FOLDER[view] === 'gestion') return true;
  if(view === 'folder' && currentFolder === 'gestion') return true;
  return false;
}

// A qué carpeta pertenece de verdad esta vista, dando prioridad a la carpeta
// en la que ya se está trabajando (algunos módulos como Stock/Escandallo
// existen tanto en Cocina como en Sala; MODULE_FOLDER solo recuerda la
// primera que los declaró, así que por sí solo no basta para saber en cuál
// de las dos está realmente el usuario ahora mismo).
function resolveTargetFolder(view){
  const inCurrentFolder = currentFolder && FOLDERS[currentFolder] && FOLDERS[currentFolder].modules.some(m => m.id === view);
  return inCurrentFolder ? currentFolder : MODULE_FOLDER[view];
}

// Antes cualquiera con el dispositivo delante podía usar TPV/Cocina/Sala sin
// identificarse en absoluto — el único PIN real era para Gestión. Esto hace
// imposible revocar de verdad a un empleado que se marcha: si nadie tiene
// que identificarse para entrar, borrarlo no impide a nadie más seguir
// usando el dispositivo con normalidad. Ahora, para entrar en Cocina o Sala
// hace falta el PIN de alguien de esa área (activo), o el PIN del negocio
// ("Soy el propietario") — igual de simple que el desbloqueo de Gestión,
// sin fichar ni elegir nombre de una lista: solo un PIN. areaUnlocked dura
// mientras se está "dentro" de esa carpeta, igual que ownerUnlocked para
// Gestión, y se resetea cada vez que se abre una carpeta (ver openFolder).
// Si esa área no tiene ningún empleado registrado, no se pide PIN (no hay
// a quién pedírselo — típico de un negocio muy pequeño donde el propio
// dueño lo hace todo sin dar de alta "empleados").
let areaUnlocked = {cocina:false, sala:false};
function isOperationalAreaLocked(view){
  if(ownerUnlocked) return false;
  // Quien ya entró por "Acceso Propietarios" en la pantalla de arranque no
  // tiene que volver a identificarse para Cocina/Sala — ya se autenticó a
  // nivel de dispositivo. Este candado por área queda como red de seguridad
  // para accesos que se salten esa pantalla (enlaces directos, etc.).
  const session = getAccessSession();
  if(session && session.type === 'owner') return false;
  const targetFolder = view === 'folder' ? currentFolder : resolveTargetFolder(view);
  if(targetFolder !== 'cocina' && targetFolder !== 'sala') return false;
  if(session && session.type === 'employee' && session.area === targetFolder) return false;
  if(areaUnlocked[targetFolder]) return false;
  const areaEmps = (DB.employees||[]).filter(e => (e.area||'cocina') === targetFolder);
  if(!areaEmps.length) return false;
  return true;
}

let areaGatePendingView = null;
// Lo abre el PIN de cualquiera del área, así que la cuenta es de la puerta, no de una persona: quien esté en espera aquí puede entrar por Acceso Empleados.
const PIN_CAMPO_AREA = {campo: 'area-gate-pin-input', boton: 'area-gate-pin-btn', negocio: true, persona: () => pinFrenoIdArea(areaGatePendingView === 'folder' ? currentFolder : resolveTargetFolder(areaGatePendingView))};
function requestFichaGate(view){
  areaGatePendingView = view;
  const area = view === 'folder' ? currentFolder : resolveTargetFolder(view);
  openModal(`
    <div class="modal-header">
      <h3><i class="ti ti-lock"></i> ${area === 'sala' ? t('folder.sala.title') : t('folder.cocina.title')}</h3>
    </div>
    <p style="font-size:13px;color:var(--muted)">${t('msg.areaPinDesc')}</p>
    <div class="field">
      <label>${t('label.accessPin')}</label>
      <input type="password" id="area-gate-pin-input" maxlength="4" inputmode="numeric" placeholder="••••" style="letter-spacing:8px;font-size:22px;text-align:center" oninput="this.value=this.value.replace(/[^0-9]/g,'')" onkeydown="if(event.key==='Enter')confirmAreaGatePin()">
    </div>
    <div class="modal-footer">
      <button class="btn" onclick="closeModal();goHome()">${t('common.cancel')}</button>
      <button class="btn btn-primary" id="area-gate-pin-btn" onclick="confirmAreaGatePin()">${t('common.unlock')}</button>
    </div>
  `);
  pinFrenoVigilar(PIN_CAMPO_AREA);
  setTimeout(()=>document.getElementById('area-gate-pin-input')?.focus(), 50);
}
async function confirmAreaGatePin(){
  const view = areaGatePendingView;
  const area = view === 'folder' ? currentFolder : resolveTargetFolder(view);
  const areaEmps = (DB.employees||[]).filter(e => (e.area||'cocina') === area && e.active !== false && !(typeof empEnBaja === 'function' && empEnBaja(e)));   // de baja: su PIN no abre el área
  const r = await pinProbar({...PIN_CAMPO_AREA, negocio: areaEmps.length > 0, comprobar: async val => { for(const e of areaEmps) if(await pinPropioCoincideAsync(val, e)) return true; return false; }});
  if(!r.ok){ if(!r.frenado && !r.ocupado) showToast(t('msg.pinIncorrect')); return; }
  areaUnlocked[area] = true;
  closeModal();
  areaGatePendingView = null;
  navigate(view);
}

// Al cambiar de sub-pestaña dentro de una vista (Gestión Económica, Stock,
// Reservas, Promoción, APPCC...) la pestaña nueva casi nunca mide lo mismo
// que la anterior — si era más corta, el navegador recorta el scroll solo
// porque ya no hay tanto que desplazar, y eso se sentía como "cada vez que
// toco una pestaña vuelve al inicio" de forma impredecible según cuál
// tocaras. Forzar el scroll arriba SIEMPRE, a propósito, hace que cambiar
// de pestaña se comporte igual de previsible en todas partes: siempre
// empiezas a ver la pestaña nueva desde su principio.
function scrollContentToTop(){
  const c = document.querySelector('.content');
  if(c) c.scrollTop = 0;
}

// Las filas de pestañas (.ge-tab-row) hacen scroll horizontal cuando no
// caben todas en la pantalla del móvil. Sin esto, al tocar una pestaña que
// queda fuera de la vista (p.ej. "CAPEX" al final de Gestión Económica) la
// fila no se movía sola: parecía que el toque no había hecho nada porque
// la pestaña que se marcaba como activa quedaba fuera de pantalla.
function scrollActiveTabIntoView(rowEl){
  if(!rowEl) return;
  const active = rowEl.querySelector('.ge-tab.active');
  // Solo se mueve la FILA hacia los lados. Con scrollIntoView la página entera también subía hasta enseñar la fila de pestañas: ese era
  // el «salto arriba del todo» de Gestión Económica cada vez que se repintaba una pestaña estando más abajo.
  if(active){
    const r = rowEl.getBoundingClientRect(), a = active.getBoundingClientRect();
    if(a.left < r.left) rowEl.scrollTo({left: rowEl.scrollLeft - (r.left - a.left) - 8, behavior: 'smooth'});
    else if(a.right > r.right) rowEl.scrollTo({left: rowEl.scrollLeft + (a.right - r.right) + 8, behavior: 'smooth'});
  }
  updateTabRowFade(rowEl);
}
// Mismo problema, uno más sutil: hasta que no se toca sin querer, nada
// avisa de que "CAPEX", "Punto de equilibrio" o cualquier chip de Mi
// Negocio se han quedado fuera de la pantalla en móvil — la fila cabía
// entera en escritorio y el corte solo se ve en un tamaño concreto, así que
// no saltaba a la vista revisando en escritorio. Un desvanecido en el borde
// (sin necesitar acertar el color de fondo exacto de cada pantalla, que
// varía: blanco, #FAF8F4, #F1EFE9... por eso es una sombra hacia dentro, no
// un degradado con un color de fondo que copiar) avisa de que hay más.
function updateTabRowFade(el){
  if(!el) return;
  const scrollable = el.scrollWidth > el.clientWidth + 1;
  el.classList.toggle('has-scroll-right', scrollable && el.scrollLeft < el.scrollWidth - el.clientWidth - 1);
  el.classList.toggle('has-scroll-left', el.scrollLeft > 1);
}
// Delegado en document (los `scroll` no burbujean) para no tener que
// engancharse a cada fila una por una — y como se repintan por innerHTML en
// cada cambio de pestaña, un listener puesto a mano se perdería cada vez.
document.addEventListener('scroll', e => {
  const el = e.target;
  if(el && el.classList && (el.classList.contains('ge-tab-row') || el.classList.contains('mn-indice'))) updateTabRowFade(el);
}, true);
window.addEventListener('resize', () => {
  document.querySelectorAll('.ge-tab-row, .mn-indice').forEach(updateTabRowFade);
});

/* ═══ BOTONES: PANTALLAS CON EL DISEÑO NUEVO, SIN REESCRIBIR CADA BOTÓN (29/10) ═══
   El botón fino (`btn-fino`) es el de la cabecera. Una pantalla vieja tiene cientos de `.btn` escritos a mano en
   su JS; en vez de tocar uno a uno, se declara aquí qué contenedores ya van con el diseño nuevo y un vigilante
   convierte lo que se pinte dentro: `.btn-primary` pasa a verde de marca (`is-on`), `.btn-danger` a rojo suave
   (`is-off`), y los botones de solo icono llevan su nombre accesible. Para pasar OTRA pantalla basta con añadir
   su selector a GG_FINO_CONTENEDORES. `.btn-back` (el «Volver») se queda como está. */
/* ── Menú de tres puntos (norma 30/10) ──
   Editar y borrar no van como dos botones sueltos en cada fila: van dentro de un botón «⋯» que despliega el menú.
   `acciones` = [{icono, texto, fn, peligro, owner}] donde `fn` es el código que se ejecuta (como un onclick) y
   `owner` marca las que solo ve quien puede editar; si TODAS lo son, el propio botón desaparece para los demás.
   El menú es uno solo, flotante y fuera de la fila: así no lo recorta ningún contenedor con overflow. */
let ggMenuAbierto = null;
/* RÓTULOS EN TÁCTIL (7/11): el rótulo de un icono (data-tip) sale al pasar el ratón, y en una tablet o un móvil no hay
   «pasar por encima». Ahora, manteniendo el dedo medio segundo sobre el icono, sale el rótulo y NO se ejecuta la acción
   (un toque corto sigue ejecutándola, igual que siempre). Se quita solo a los dos segundos. */
(function(){
  let timer = null, activo = null, suprimirClic = false, quitar = null;
  const limpiar = () => { clearTimeout(timer); timer = null; };
  const quitarTip = () => { if(activo){ activo.classList.remove('tip-on'); activo = null; } clearTimeout(quitar); };
  document.addEventListener('touchstart', e => {
    const el = e.target.closest ? e.target.closest('[data-tip]') : null;
    quitarTip();
    if(!el) return;
    limpiar();
    timer = setTimeout(() => { activo = el; el.classList.add('tip-on'); suprimirClic = true; quitar = setTimeout(quitarTip, 2000); }, 450);
  }, {passive:true});
  ['touchend','touchmove','touchcancel'].forEach(ev => document.addEventListener(ev, limpiar, {passive:true}));
  // el clic que sigue a una pulsación larga no debe ejecutar la acción
  document.addEventListener('click', e => {
    if(!suprimirClic) return;
    suprimirClic = false;
    if(e.target.closest && e.target.closest('[data-tip]')){ e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('contextmenu', e => { if(e.target.closest && e.target.closest('[data-tip]') && 'ontouchstart' in window) e.preventDefault(); });
})();
function ggMenuAcciones(acciones, opts){
  opts = opts || {};
  const lista = (acciones || []).filter(Boolean);
  if(!lista.length) return '';
  const etiqueta = opts.etiqueta || gl({es:'Más acciones', ca:'Més accions', en:'More actions'});
  const soloOwner = lista.every(a => a.owner || a.estricto);
  const soloEstricto = lista.every(a => a.estricto);
  return `<button type="button" class="${opts.clase || 'btn btn-fino mn-btn'}${soloEstricto ? ' owner-strict' : soloOwner ? ' owner-only' : ''}" aria-haspopup="menu" aria-expanded="false" ${opts.tip ? `data-tip="${escapeHtml(etiqueta)}"` : `title="${escapeHtml(etiqueta)}"`} aria-label="${escapeHtml(etiqueta)}" data-acc="${escapeHtml(JSON.stringify(lista))}" onclick="event.stopPropagation();ggAbrirMenuAcciones(this, event)"><i class="ti ${opts.icono || 'ti-dots'}"></i></button>`;
}
function ggCerrarMenuAcciones(devolverFoco){
  if(!ggMenuAbierto) return;
  const {btn, menu} = ggMenuAbierto;
  ggMenuAbierto = null;
  menu.remove();
  if(btn && btn.isConnected){ btn.setAttribute('aria-expanded', 'false'); if(devolverFoco) btn.focus(); }
}
function ggAbrirMenuAcciones(btn, ev){
  const yaAbierto = ggMenuAbierto && ggMenuAbierto.btn === btn;
  ggCerrarMenuAcciones();
  if(yaAbierto) return;
  let acciones;
  try{ acciones = JSON.parse(btn.dataset.acc || '[]'); }catch(e){ return; }
  if(!acciones.length) return;
  const menu = document.createElement('div');
  menu.className = 'mn-menu';
  menu.setAttribute('role', 'menu');
  menu.innerHTML = acciones.map(a => `<button type="button" role="menuitem" class="mn-item${a.peligro ? ' is-off' : ''}${a.estricto ? ' owner-strict' : a.owner ? ' owner-only' : ''}" onclick="${escapeHtml('ggCerrarMenuAcciones();' + a.fn)}"><i class="ti ${escapeHtml(a.icono || '')}"></i><span>${escapeHtml(a.texto)}</span></button>`).join('');
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  // Alineado al borde derecho del botón; si no cabe a su izquierda, al borde izquierdo.
  let left = r.right - mw;
  if(left < 8) left = r.left;
  left = Math.min(Math.max(8, left), window.innerWidth - mw - 8);
  let top = r.bottom + 4;
  if(top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 4);   // sin sitio debajo, se abre hacia arriba
  // Un menú más alto que la pantalla (muchas acciones en un móvil apaisado) se salía por abajo: se ajusta al hueco y hace scroll por dentro.
  if(top + mh > window.innerHeight - 8) top = Math.max(8, window.innerHeight - mh - 8);
  menu.style.left = left + 'px';
  menu.style.top = top + 'px';
  btn.setAttribute('aria-expanded', 'true');
  ggMenuAbierto = {btn, menu};
  // Con teclado (Enter o espacio llegan con detail 0) se entra en la primera acción; con ratón o dedo, sin aro de foco.
  menu.tabIndex = -1;
  const primero = menu.querySelector('.mn-item');
  if(primero && (!ev || ev.detail === 0)) primero.focus(); else menu.focus();
}
if(typeof document !== 'undefined'){
  // Un toque fuera lo cierra; el propio botón decide si abre o cierra (por eso se le deja pasar).
  document.addEventListener('click', e => {
    if(ggMenuAbierto && !ggMenuAbierto.menu.contains(e.target) && !(e.target.closest && e.target.closest('[data-acc],.pe-sel'))) ggCerrarMenuAcciones();
  }, true);
  document.addEventListener('keydown', e => {
    if(!ggMenuAbierto) return;
    const items = [...ggMenuAbierto.menu.querySelectorAll('.mn-item')].filter(i => i.offsetParent !== null);
    const i = items.indexOf(document.activeElement);
    if(e.key === 'Escape'){ e.preventDefault(); ggCerrarMenuAcciones(true); }
    else if(e.key === 'ArrowDown'){ e.preventDefault(); (items[i + 1] || items[0]).focus(); }
    else if(e.key === 'ArrowUp'){ e.preventDefault(); (items[i - 1] || items[items.length - 1]).focus(); }
    else if(e.key === 'Tab') ggCerrarMenuAcciones();
  });
  window.addEventListener('resize', () => ggCerrarMenuAcciones());
  window.addEventListener('scroll', () => ggCerrarMenuAcciones(), true);
}

/* ── Selector de periodo (año y mes) — reutilizable (30/10) ──
   Sustituye a la fila de doce píldoras con flechas de año: es un solo control —«‹  octubre 2026 ▾  ›»— que se mueve de
   mes en mes con las flechas y, al abrirlo, enseña el año con sus doce meses y cuántos registros hay en cada uno (los
   meses vacíos se ven apagados), más «todo el año». Quien lo use solo guarda `anio` y `mes` (0-11, o null = año entero)
   y le da una función global `cb(anio, mes)` que repinta. `datos` = {'AAAA-MM': n}.
   Uso:  ggPeriodoHtml({anio, mes, cb:'miFuncion', datos, anual:true}) */
function ggPeriodoEtiqueta(anio, mes){
  return mes == null ? String(anio) : `${t('months.full')[mes]} ${anio}`;
}
function ggPeriodoHtml(cfg){
  const json = escapeHtml(JSON.stringify({anio: cfg.anio, mes: cfg.mes == null ? null : cfg.mes, cb: cfg.cb, datos: cfg.datos || {}, anual: cfg.anual !== false}));
  return `<div class="pe-sel" data-cfg="${json}">
    <button type="button" class="btn btn-fino pe-flecha" aria-label="${escapeHtml(gl({es:'Periodo anterior', ca:'Període anterior', en:'Previous period'}))}" onclick="ggPeriodoPaso(this, -1)"><i class="ti ti-chevron-left"></i></button>
    <button type="button" class="btn btn-fino pe-actual" aria-haspopup="dialog" aria-expanded="false" onclick="ggPeriodoAbrir(this)"><i class="ti ti-calendar-month"></i><span>${escapeHtml(ggPeriodoEtiqueta(cfg.anio, cfg.mes))}</span><i class="ti ti-chevron-down"></i></button>
    <button type="button" class="btn btn-fino pe-flecha" aria-label="${escapeHtml(gl({es:'Periodo siguiente', ca:'Període següent', en:'Next period'}))}" onclick="ggPeriodoPaso(this, 1)"><i class="ti ti-chevron-right"></i></button>
  </div>`;
}
function ggPeriodoCfg(el){
  const sel = el.closest ? el.closest('.pe-sel') : null;
  try{ return sel ? JSON.parse(sel.dataset.cfg) : null; }catch(e){ return null; }
}
function ggPeriodoElegir(cfg, anio, mes){
  ggCerrarMenuAcciones();
  if(typeof window[cfg.cb] === 'function') window[cfg.cb](anio, mes);
}
// Las flechas avanzan un mes (o un año, si se mira el año entero).
function ggPeriodoPaso(btn, dir){
  const cfg = ggPeriodoCfg(btn);
  if(!cfg) return;
  ggCerrarMenuAcciones();
  if(cfg.mes == null){ ggPeriodoElegir(cfg, cfg.anio + dir, null); return; }
  let m = cfg.mes + dir, a = cfg.anio;
  if(m < 0){ m = 11; a--; } else if(m > 11){ m = 0; a++; }
  ggPeriodoElegir(cfg, a, m);
}
function ggPeriodoPopHtml(cfg, anioVista){
  const cortos = t('months.short');
  const hoy = new Date();
  const celdas = cortos.map((nom, i) => {
    const n = (cfg.datos || {})[`${anioVista}-${String(i + 1).padStart(2, '0')}`] || 0;
    const on = cfg.mes === i && cfg.anio === anioVista;
    const ahora = hoy.getFullYear() === anioVista && hoy.getMonth() === i;
    return `<button type="button" class="pe-mes${on ? ' is-on' : ''}${n ? ' tiene' : ''}${ahora ? ' es-hoy' : ''}" onclick="ggPeriodoMes(${anioVista}, ${i})"><span>${escapeHtml(nom)}</span>${n ? `<em>${n}</em>` : ''}</button>`;
  }).join('');
  return `
    <div class="pe-anio">
      <button type="button" class="btn btn-fino" aria-label="${escapeHtml(gl({es:'Año anterior', ca:'Any anterior', en:'Previous year'}))}" onclick="ggPeriodoAnioVista(-1)"><i class="ti ti-chevron-left"></i></button>
      <b>${anioVista}</b>
      <button type="button" class="btn btn-fino" aria-label="${escapeHtml(gl({es:'Año siguiente', ca:'Any següent', en:'Next year'}))}" onclick="ggPeriodoAnioVista(1)"><i class="ti ti-chevron-right"></i></button>
    </div>
    <div class="pe-meses">${celdas}</div>
    <div class="pe-pie">
      ${cfg.anual ? `<button type="button" class="btn btn-sm btn-fino${cfg.mes == null && cfg.anio === anioVista ? ' is-on' : ''}" onclick="ggPeriodoMes(${anioVista}, null)"><i class="ti ti-calendar"></i> ${gl({es:'Todo el año', ca:'Tot l\'any', en:'Whole year'})}</button>` : '<span></span>'}
      <button type="button" class="btn btn-sm btn-fino" onclick="ggPeriodoMes(${hoy.getFullYear()}, ${hoy.getMonth()})"><i class="ti ti-calendar-event"></i> ${gl({es:'Este mes', ca:'Aquest mes', en:'This month'})}</button>
    </div>`;
}
let ggPeriodoVista = null;     // {cfg, anioVista} del selector abierto
function ggPeriodoAbrir(btn){
  const yaAbierto = ggMenuAbierto && ggMenuAbierto.btn === btn;
  ggCerrarMenuAcciones();
  if(yaAbierto) return;
  const cfg = ggPeriodoCfg(btn);
  if(!cfg) return;
  ggPeriodoVista = {cfg, anioVista: cfg.anio};
  const menu = document.createElement('div');
  menu.className = 'mn-menu pe-pop';
  menu.setAttribute('role', 'dialog');
  menu.setAttribute('aria-label', gl({es:'Elegir periodo', ca:'Triar període', en:'Choose period'}));
  menu.innerHTML = ggPeriodoPopHtml(cfg, cfg.anio);
  document.body.appendChild(menu);
  const r = btn.getBoundingClientRect();
  const mw = menu.offsetWidth, mh = menu.offsetHeight;
  let left = Math.min(Math.max(8, r.left), window.innerWidth - mw - 8);
  let top = r.bottom + 4;
  if(top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 4);
  if(top + mh > window.innerHeight - 8) top = Math.max(8, window.innerHeight - mh - 8);
  menu.style.left = left + 'px'; menu.style.top = top + 'px';
  btn.setAttribute('aria-expanded', 'true');
  ggMenuAbierto = {btn, menu};
}
function ggPeriodoAnioVista(dir){
  if(!ggPeriodoVista || !ggMenuAbierto) return;
  ggPeriodoVista.anioVista += dir;
  ggMenuAbierto.menu.innerHTML = ggPeriodoPopHtml(ggPeriodoVista.cfg, ggPeriodoVista.anioVista);
}
function ggPeriodoMes(anio, mes){
  if(!ggPeriodoVista) return;
  ggPeriodoElegir(ggPeriodoVista.cfg, anio, mes);
}

/* ── Filas plegables en móvil ──
   En un móvil una fila con nombre, precio, proveedor, IVA, alérgenos y botones es un muro de texto. La norma: se ve
   lo que identifica (nombre y precio) y el resto cuelga de un toque. En PC todo sigue a la vista.
   Marcado: la fila lleva `plegable` y un `data-pl` único; lo que se esconde, `pl-extra`; y un botón `pl-chev`.
   El estado se guarda aparte para que sobreviva a repintar la lista. */
const ggPlegablesAbiertos = new Set();
function ggEsMovilPlegable(){ return window.matchMedia('(max-width: 760px)').matches; }
function ggTogglePlegable(ev, fila){
  if(!fila || !ggEsMovilPlegable()) return;
  // Un toque dentro de un control (el IVA, un botón, un enlace) es del control, no de la fila.
  if(ev && ev.target && ev.target.closest && ev.target.closest('select,input,textarea,a,label,button:not(.pl-chev)')) return;
  const abierta = !fila.classList.contains('is-abierta');
  fila.classList.toggle('is-abierta', abierta);
  const clave = fila.dataset.pl;
  if(clave){ if(abierta) ggPlegablesAbiertos.add(clave); else ggPlegablesAbiertos.delete(clave); }
  const chev = fila.querySelector('.pl-chev');
  if(chev) chev.setAttribute('aria-expanded', abierta ? 'true' : 'false');
}
// El nombre y el precio de una fila se pulsan para editarlos; con la fila plegada en móvil, ese primer toque la abre.
function ggSiPlegada(ev, el){
  const fila = el && el.closest ? el.closest('.plegable') : null;
  if(!fila || !ggEsMovilPlegable() || fila.classList.contains('is-abierta')) return false;
  if(ev && ev.stopPropagation) ev.stopPropagation();
  ggTogglePlegable(null, fila);
  return true;
}
function ggPlegableAbierta(clave){ return ggPlegablesAbiertos.has(String(clave)); }

/* Secciones plegables SOLO en móvil (7/11). El Panel de Control medía 14.047 px y Tesorería 5.164: son largos por contenido, y en un
   móvil nadie los recorre enteros. Una sección marcada `.gg-plegable` enseña su cabecera (h3/h4/.ge-sec-head) y se abre con un toque.
   `data-acc-abierto="1"` = abierta de partida. Lo que el usuario abre o cierra se RECUERDA por clave porque estas pantallas se repintan
   enteras al guardar o cambiar de pestaña. En PC no hace nada (las reglas viven en el @media del CSS). */
const GG_ACC_ABIERTOS = new Set(), GG_ACC_CERRADOS = new Set();
function ggAccMovil(){ return !!(window.matchMedia && window.matchMedia('(max-width:760px)').matches); }
/* ── Lo que REALMENTE se ve (13/11) ──────────────────────────────────────────────────────────────────────────────────────────
   En un móvil, la barra de direcciones, el teclado y la barra de gestos cambian el área visible sin que `position:fixed` lo note
   (iOS en particular: el teclado se come la parte baja de la ventana centrada). `visualViewport` sí lo sabe. Se publica en tres variables
   que usan las ventanas (`.modal-overlay`), los avisos (`.toast`) y los menús flotantes:
     --vvh = alto visible · --vvt = cuánto se ha desplazado la parte visible desde arriba · --vvb = lo que tapa por abajo (teclado, barra). */
function ggSincronizarAreaVisible(){
  try{
    const vv = window.visualViewport, root = document.documentElement;
    const h = vv ? vv.height : window.innerHeight, t = vv ? vv.offsetTop : 0;
    root.style.setProperty('--vvh', Math.round(h) + 'px');
    root.style.setProperty('--vvt', Math.round(t) + 'px');
    root.style.setProperty('--vvb', Math.max(0, Math.round(window.innerHeight - h - t)) + 'px');
  }catch(e){}
}
if(typeof window !== 'undefined'){
  ggSincronizarAreaVisible();
  window.addEventListener('resize', ggSincronizarAreaVisible);
  if(window.visualViewport){ window.visualViewport.addEventListener('resize', ggSincronizarAreaVisible); window.visualViewport.addEventListener('scroll', ggSincronizarAreaVisible); }
}
function ggAccPreparar(){
  if(!ggAccMovil()) return;
  const vista = document.querySelector('.view.active'); if(!vista) return;
  /* TABLAS ANCHAS EN MÓVIL (vídeo del 15/11): una tabla de más de 3 columnas que no se apila en tarjetas (`.table-cards`) se queda dentro de su
     `.table-wrap` con scroll horizontal, y se marca `.tbl-scroll` para que lleve la primera columna fija y una sombra que avisa de que hay más
     a la derecha. Así ninguna cifra se monta encima de otra ni se corta sin señal. */
  vista.querySelectorAll('.table-wrap > table:not(.table-cards)').forEach(tb => {
    const wrap = tb.parentElement; if(wrap.classList.contains('tbl-scroll')) return;
    const fila = tb.querySelector('thead tr') || tb.querySelector('tr');
    if(fila && fila.children.length > 3) wrap.classList.add('tbl-scroll');
  });
  // Tiras de pestañas/filtros largas (`.gg-pest-col`): botón «Más / Menos» que despliega el resto (ver CSS, punto 9 de VIDEO-MÓVIL).
  // 18/11 (dueño): el botón «Más» de las tiras de pestañas se QUITÓ en toda la app («deja ver las secciones tal cual»): las tiras envuelven y
  // se ven todas. Si queda algún botón antiguo en el DOM, se retira.
  vista.querySelectorAll('.gg-pest-col > .gg-pest-mas').forEach(b => b.remove());
  vista.querySelectorAll('.gg-plegable').forEach(el => {
    const h = el.querySelector(':scope > .ge-sec-head, :scope > h3, :scope > h4'); if(!h) return;
    if(!h.classList.contains('gg-acc-h')){ h.classList.add('gg-acc-h'); h.setAttribute('role','button'); h.tabIndex = 0; }
    const clave = el.dataset.accKey || (el.dataset.accKey = vista.id + ':' + h.textContent.trim().replace(/\s+/g,' ').slice(0,40));
    const deSerie = el.dataset.accAbierto === '1';
    const abierto = deSerie ? !GG_ACC_CERRADOS.has(clave) : GG_ACC_ABIERTOS.has(clave);
    el.classList.toggle('gg-abierto', abierto); h.setAttribute('aria-expanded', abierto ? 'true' : 'false');
  });
  // «Análisis de Platos» (un <details> con ~10 tablas) empieza cerrado en móvil la primera vez.
  vista.querySelectorAll('details.card[open]').forEach(d => { if(!d.dataset.accVisto){ d.dataset.accVisto = '1'; d.removeAttribute('open'); } });
}
function ggAccAlternar(h){
  const el = h.closest('.gg-plegable'); if(!el) return;
  const clave = el.dataset.accKey, deSerie = el.dataset.accAbierto === '1', ab = !el.classList.contains('gg-abierto');
  el.classList.toggle('gg-abierto', ab); h.setAttribute('aria-expanded', ab ? 'true' : 'false');
  if(deSerie){ ab ? GG_ACC_CERRADOS.delete(clave) : GG_ACC_CERRADOS.add(clave); } else { ab ? GG_ACC_ABIERTOS.add(clave) : GG_ACC_ABIERTOS.delete(clave); }
}
document.addEventListener('click', e => { if(!ggAccMovil()) return; const h = e.target.closest && e.target.closest('.gg-plegable > .gg-acc-h'); if(!h || e.target.closest('button,a,input,select,textarea,label')) return; ggAccAlternar(h); });
document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('gg-acc-h')){ e.preventDefault(); ggAccAlternar(e.target); } });
// Estas pantallas se pintan por trozos (innerHTML de cada contenedor): se vuelve a preparar cuando aparece algo nuevo.
(function(){ let t = null; const obs = new MutationObserver(() => { clearTimeout(t); t = setTimeout(ggAccPreparar, 60); });
  const arrancar = () => { const c = document.getElementById('content') || document.body; obs.observe(c, {childList:true, subtree:true}); ggAccPreparar(); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar(); })();
/* Nota de ayuda larga que en móvil se pliega tras un «?» (norma del 30/10: las explicaciones largas no van a la vista; en el vídeo
   de Android ocupaban 5-8 renglones en gris antes de los datos). En PC el texto sigue a la vista y el botón no existe.
   `texto` ya viene escapado/HTML; `clase` es opcional (es-nota, es-pista…) y se aplica al texto. */
function ggNota(texto, clase){
  // En móvil se usa la clase común `.gg-ayuda` (details con «?»); en PC el texto va a la vista.
  if(typeof matchMedia === 'function' && matchMedia('(max-width:760px)').matches)
    return `<details class="gg-ayuda"><summary aria-label="${escapeHtml(gl({es:'Más información', ca:'Més informació', en:'More info'}))}">?</summary><div class="${clase || ''}">${texto}</div></details>`;
  return `<div class="gg-nota"><button type="button" class="gg-nota-q" aria-expanded="false" onclick="ggNotaToggle(this)"><i class="ti ti-help-circle"></i> ${gl({es:'Más información', ca:'Més informació', en:'More info'})}</button><div class="gg-nota-txt${clase ? ' ' + clase : ''}">${texto}</div></div>`;
}
function ggNotaToggle(btn){
  const n = btn.closest('.gg-nota'); if(!n) return;
  const abierta = n.classList.toggle('is-abierta');
  btn.setAttribute('aria-expanded', abierta ? 'true' : 'false');
}
/* Teclado numérico en TODO campo de cantidad o importe (vídeo en Android del 15/11): con el teclado de letras, teclear «0,25» obliga a
   cambiar de teclado. El campo sigue siendo type=number (validación y flechas intactas); inputmode solo elige el teclado:
   «decimal» si admite decimales (por defecto, o step con coma/«any»), «numeric» si el paso es entero. Un campo que ya trae su
   inputmode (o un type=text a propósito) no se toca. Se aplica a lo que ya hay y a lo que se pinte después (pantallas y ventanas se
   repintan por innerHTML), así que una pantalla nueva nace con el teclado bien sin acordarse. */
function ggInputmodeNumerico(raiz){
  (raiz || document).querySelectorAll('input[type=number]:not([inputmode])').forEach(el => {
    const st = (el.getAttribute('step') || '').trim();
    el.setAttribute('inputmode', st && /^\d+$/.test(st) && st !== '0' ? 'numeric' : 'decimal');
  });
}
(function(){ let t = null; const obs = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => ggInputmodeNumerico(), 40); });
  const arrancar = () => { obs.observe(document.body, {childList:true, subtree:true}); ggInputmodeNumerico(); };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar(); })();
const GG_VISTAS_NUEVAS = ['view-home', 'view-folder', 'view-idr', 'view-carta', 'view-comandascocina', 'view-proveedores', 'view-megalista', 'view-escandallo', 'view-fichas', 'view-pedidos', 'view-stock', 'view-horarios', 'view-distribucion', 'view-limpieza', 'view-promocion', 'view-clientes', 'view-reservas', 'view-tpv', 'view-manual', 'view-minegocio', 'view-dashboard', 'view-economia', 'view-plan360'];   // pantallas que ya tienen el diseño nuevo
const GG_FINO_CONTENEDORES = GG_VISTAS_NUEVAS.map(v => '#' + v).concat(['#modal-box.ds-nuevo']);
function ggAfinarBotones(raiz){
  if(!raiz || !raiz.querySelectorAll) return;
  raiz.querySelectorAll('.btn:not(.btn-fino):not(.btn-back)').forEach(b => {
    b.classList.add('btn-fino');
    if(b.classList.contains('btn-primary')) b.classList.add('is-on');
    if(b.classList.contains('btn-danger')) b.classList.add('is-off');
    if(!b.getAttribute('aria-label') && !(b.textContent || '').trim() && b.title) b.setAttribute('aria-label', b.title);
  });
}
function ggAfinarTodo(){
  GG_FINO_CONTENEDORES.forEach(sel => { const el = document.querySelector(sel); if(el) ggAfinarBotones(el); });
}
/* Un botón fino dibuja su caja en ::before con 28 px fijos: si su texto envuelve a dos líneas («Historial de Pedidos», «Ver todos 6» en 360 px)
   el texto SOBRA por arriba y por abajo de la caja. Aquí se detecta (una línea de texto = un rectángulo de Range) y se marca `btn-multi`,
   que hace que la caja ocupe el botón entero y le da aire. Se cuenta con Range, no con la altura del botón (el padding engañaría). */
let ggMultiPend = false;
function ggBotonesMulti(){
  ggMultiPend = false;
  const bs = [];
  GG_FINO_CONTENEDORES.forEach(sel => { const el = document.querySelector(sel); if(el) el.querySelectorAll('.btn.btn-fino').forEach(b => bs.push(b)); });
  // 1.º un botón que se sale de su contenedor (texto en una sola línea más ancho que la pantalla: «Sorpréndeme (idea rápida para hoy)»
  //    a 320 px) pasa a envolver su texto; 2.º se cuentan las líneas con el ancho ya corregido.
  const ancho = bs.map(b => {
    if(!b.getClientRects().length || b.classList.contains('btn-icon')) return false;
    const rb = b.getBoundingClientRect(), pr = b.parentElement ? b.parentElement.getBoundingClientRect() : null;
    const limite = Math.min(window.innerWidth, pr ? pr.right : window.innerWidth);
    return rb.right > limite + 0.5 && rb.width > 80;
  });
  bs.forEach((b, i) => { if(ancho[i]) b.classList.add('btn-ajusta'); });
  const r = document.createRange();
  const lineas = bs.map(b => {
    if(!b.getClientRects().length || b.classList.contains('btn-icon') || b.classList.contains('btn-toque')) return 0;
    r.selectNodeContents(b);
    const tops = new Set(); [...r.getClientRects()].forEach(q => { if(q.width > 1) tops.add(Math.round(q.top / 4)); });
    return tops.size;
  });
  bs.forEach((b, i) => b.classList.toggle('btn-multi', lineas[i] > 1));
}
function ggBotonesMultiProgramar(){ if(ggMultiPend) return; ggMultiPend = true; requestAnimationFrame(ggBotonesMulti); }
if(typeof window !== 'undefined') window.addEventListener('resize', ggBotonesMultiProgramar);
if(typeof document !== 'undefined' && typeof MutationObserver !== 'undefined'){
  const arrancar = () => {
    const vigilar = document.getElementById('content');
    const modal = document.getElementById('modal-box');
    const obs = new MutationObserver(() => { ggAfinarTodo(); ggBotonesMultiProgramar(); });
    // Solo cuelgan hijos nuevos: cambiar una clase no vuelve a disparar nada (no hay bucle).
    if(vigilar) obs.observe(vigilar, {childList:true, subtree:true});
    if(modal) obs.observe(modal, {childList:true, subtree:true});
    ggAfinarTodo();
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
}

/* ═══ CAMBIOS SIN GUARDAR (29/10, pedido del dueño: «si hay algún cambio y se sale del lugar, que pregunte») ═══
   Una pantalla con borrador (Carta, Menús…) se REGISTRA aquí diciendo si tiene cambios (`sucio`), cómo guardarlos
   (`guardar`, devuelve true/false) y cómo tirarlos (`descartar`). Todo lo que saca al usuario de ahí —cambiar de
   pantalla, volver al inicio, cerrar sesión, cambiar de negocio, recargar la pestaña— pasa por
   `ggGuardarSiHaceFalta(accion)`: si no hay nada sin guardar, sigue; si lo hay, pregunta. Para añadir otra pantalla
   basta con llamar a `ggRegistrarEditor`. */
const ggEditores = {};
function ggRegistrarEditor(id, ed){ ggEditores[id] = ed; }
function ggEditorSucio(){
  for(const id in ggEditores){ try{ if(ggEditores[id].sucio()) return ggEditores[id]; }catch(e){} }
  return null;
}
let ggSalidaResolve = null, ggSalidaSobre = false;
function ggSalidaHtmlBotones(){
  return `
        <button class="btn btn-fino" onclick="ggRespondeSalida('seguir')"><i class="ti ti-pencil"></i> ${gl({es:'Seguir editando', ca:'Seguir editant', en:'Keep editing'})}</button>
        <button class="btn btn-fino is-off" onclick="ggRespondeSalida('descartar')"><i class="ti ti-trash"></i> ${gl({es:'Salir sin guardar', ca:'Sortir sense desar', en:'Leave without saving'})}</button>
        <button class="btn btn-fino is-on" onclick="ggRespondeSalida('guardar')"><i class="ti ti-device-floppy"></i> ${gl({es:'Guardar y salir', ca:'Desar i sortir', en:'Save and leave'})}</button>`;
}
// Con una ventana abierta (un formulario a medias) el aviso NO puede abrirse con openModal: sustituiría el formulario y «Seguir editando» lo habría perdido.
// Va en su propia capa, por encima de todo, y deja la ventana intacta debajo.
function ggPreguntarSalidaSobre(nombre){
  return new Promise(resolve => {
    ggSalidaResolve = resolve; ggSalidaSobre = true;
    const d = document.createElement('div');
    d.id = 'gg-salida-sobre'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'gg-salida-titulo');
    d.innerHTML = `<div class="gg-salida-caja">
      <h3 id="gg-salida-titulo"><i class="ti ti-device-floppy"></i> ${gl({es:'Hay cambios sin guardar', ca:'Hi ha canvis sense desar', en:'You have unsaved changes'})}</h3>
      ${nombre ? `<p class="gg-salida-nombre">${escapeHtml(nombre)}</p>` : ''}
      <p class="gg-salida-txt">${gl({es:'Si sales ahora, se perderán. ¿Qué quieres hacer?', ca:'Si surts ara, es perdran. Què vols fer?', en:'If you leave now, they will be lost. What would you like to do?'})}</p>
      <div class="gg-salida-pie">${ggSalidaHtmlBotones()}</div></div>`;
    d._previo = document.activeElement;
    document.body.appendChild(d);
    const seguir = d.querySelector('.btn'); if(seguir) seguir.focus();
  });
}
function ggPreguntarSalida(ed){
  const ov = document.getElementById('modal-overlay');
  if(ov && ov.classList.contains('active') && document.getElementById('modal-box').innerHTML.trim()) return ggPreguntarSalidaSobre(ed && ed.nombre ? ed.nombre() : '');
  return new Promise(resolve => {
    ggSalidaResolve = resolve;
    openModal(`
      <div class="modal-header">
        <h3><i class="ti ti-device-floppy"></i> ${gl({es:'Hay cambios sin guardar', ca:'Hi ha canvis sense desar', en:'You have unsaved changes'})}</h3>
        <button class="modal-close" onclick="ggRespondeSalida('seguir')">&times;</button>
      </div>
      <p style="font-size:14px;line-height:1.5;margin:0 0 4px">${escapeHtml(ed && ed.nombre ? ed.nombre() : '')}</p>
      <p style="font-size:13.5px;line-height:1.5;color:var(--muted);margin:0">${gl({es:'Si sales ahora, se perderán. ¿Qué quieres hacer?', ca:'Si surts ara, es perdran. Què vols fer?', en:'If you leave now they will be lost. What would you like to do?'})}</p>
      <div class="modal-footer">
        <button class="btn btn-fino" onclick="ggRespondeSalida('seguir')"><i class="ti ti-pencil"></i> ${gl({es:'Seguir editando', ca:'Seguir editant', en:'Keep editing'})}</button>
        <button class="btn btn-fino is-off" onclick="ggRespondeSalida('descartar')"><i class="ti ti-trash"></i> ${gl({es:'Descartar', ca:'Descartar', en:'Discard'})}</button>
        <button class="btn btn-fino is-on" onclick="ggRespondeSalida('guardar')"><i class="ti ti-device-floppy"></i> ${gl({es:'Guardar y salir', ca:'Desar i sortir', en:'Save and leave'})}</button>
      </div>`);
  });
}
function ggRespondeSalida(r){
  const f = ggSalidaResolve; ggSalidaResolve = null;
  // Se decide por lo que HAY en pantalla, no por una bandera: si la capa de aviso desapareció por otro camino, la bandera quedaba puesta y la
  // ventana normal ya no se cerraba nunca.
  const d = document.getElementById('gg-salida-sobre');
  ggSalidaSobre = false;
  if(d){
    const previo = d._previo; d.remove();
    // El foco vuelve a donde estaba dentro de la ventana que sigue abierta.
    if(previo && previo.isConnected){ try{ previo.focus({preventScroll: true}); }catch(_){ } }
  } else closeModal();
  if(f) f(r);
}
async function ggGuardarSiHaceFalta(accion){
  const ed = ggEditorSucio();
  if(!ed) return accion();
  const r = await ggPreguntarSalida(ed);
  if(r === 'seguir') return;
  if(r === 'guardar'){ const ok = await ed.guardar(); if(!ok) return; }
  else ed.descartar();
  return accion();
}
if(typeof window !== 'undefined' && window.addEventListener){
  window.addEventListener('beforeunload', e => { if(ggEditorSucio() || (typeof ggGPendientes === 'function' && ggGPendientes(true).length)){ e.preventDefault(); e.returnValue = ''; } });
}

/* ═══ CAMBIOS SIN GUARDAR EN TODA LA APP (13/11, pedido del dueño: «que pase en cualquier lado») ═══
   Hasta hoy solo avisaban las pantallas que se registraban a mano (Escandallo, Fichas, cartas y menús). Ahora vale para CUALQUIER formulario o ventana,
   sin registrar nada, con una sola regla:
       «Si el usuario TOCÓ un campo y en ese mismo formulario hay un botón de guardar, hay cambios sin guardar.»
   · Se vigila lo que el USUARIO hace (eventos de confianza), no lo que la app rellena sola: un campo rellenado por código no cuenta.
   · El valor de partida se apunta justo antes del primer cambio, así que volver al valor original deja el formulario limpio.
   · Ventana (modal): el botón de guardar es su botón principal. Fuera de una ventana: un botón `save…()` / `guardar…()` del mismo bloque
     (tarjeta, formulario o sección). Sin botón de guardar no se avisa: son ajustes que se aplican al momento o simples filtros.
   · Quedan fuera los campos de búsqueda/filtro, las contraseñas y PIN, los que ya guardan solos (`onchange="save…"`), `[data-gg-libre]`, el chat y la comanda del TPV.
   · Sale al: cerrar la ventana (X, Cancelar o tocar fuera), cambiar de pantalla, volver atrás, cambiar de negocio, cerrar sesión y cerrar o recargar la pestaña.
   · Forzar un formulario concreto: `data-gg-form` en su contenedor (+ `data-gg-nombre`). Excluir: `data-gg-libre`.
   Prueba: test/sin-guardar.mjs recorre ventanas y pantallas. Una pantalla nueva con un «Guardar» ya nace protegida. */
const GG_G_CAMPOS = new Set();
const GG_G_ORIGEN = new WeakMap();
let ggGForzar = false;
function ggGVigilable(el){
  if(!el || !el.tagName) return false;
  const tag = el.tagName;
  if(tag !== 'INPUT' && tag !== 'SELECT' && tag !== 'TEXTAREA') return false;
  const ty = (el.type || '').toLowerCase();
  if(['search', 'password', 'hidden', 'file', 'button', 'submit', 'reset', 'range', 'image', 'color'].includes(ty)) return false;
  if(el.disabled || el.readOnly) return false;
  if(el.closest('[data-gg-libre], #chat-panel, #avisos-panel, .help-panel, .modal-order, #gg-salida-sobre, .tour-bubble, [id^="acc-"], #business-select-screen, #access-select-screen')) return false;
  if(/buscar|search|cerca|filtr|escribe un mensaje/i.test(el.placeholder || '') || /search|buscar|filtro|busca/i.test(el.id || '')) return false;
  const h = (el.getAttribute('onchange') || '') + ' ' + (el.getAttribute('oninput') || '');
  if(/\b(save|guardar)\w*\(/i.test(h)) return false;
  return true;
}
function ggGValor(el){
  const ty = (el.type || '').toLowerCase();
  return (ty === 'checkbox' || ty === 'radio') ? String(!!el.checked) : String(el.value);
}
function ggGSnapshot(el){
  if(!ggGVigilable(el) || GG_G_ORIGEN.has(el)) return;
  GG_G_ORIGEN.set(el, ggGValor(el));
}
function ggGMarcar(el){
  if(!ggGVigilable(el)) return;
  if(!GG_G_ORIGEN.has(el)){
    const ty = (el.type || '').toLowerCase();
    // Sin foto previa (p. ej. una casilla pulsada por su etiqueta): el valor de partida es el contrario al de ahora o el que traía el HTML.
    GG_G_ORIGEN.set(el, (ty === 'checkbox') ? String(!el.checked) : (ty === 'radio' ? String(!!el.defaultChecked) : (el.tagName === 'SELECT' ? String([...el.options].find(o => o.defaultSelected) ? [...el.options].find(o => o.defaultSelected).value : el.options[0] && el.options[0].value) : String(el.defaultValue))));
  }
  GG_G_CAMPOS.add(el);
}
// Botón que GUARDA en una ventana: el principal del pie (o de la ventana), si no es de cerrar, de PIN ni de diálogo.
function ggGBotonModal(box){
  const cands = [...box.querySelectorAll('.modal-footer .btn-primary, .modal-footer .is-on, .btn-primary')];
  return cands.find(b => {
    const oc = (b.getAttribute('onclick') || '').trim();
    if(!oc) return false;
    if(/^(closeModal|cancel\w*)\(/i.test(oc)) return false;
    if(/pin\w*\(|confirmTextPrompt|confirmPickOption|confirmModal|alertModal|resolve/i.test(oc)) return false;
    return true;
  }) || null;
}
function ggGBotonGuardar(n){
  if(n.hasAttribute && n.hasAttribute('data-gg-guardar')) return n;
  return [...n.querySelectorAll('[data-gg-guardar], button[onclick]')].find(b => b.hasAttribute('data-gg-guardar') || /^\s*(save|guardar)\w*\(/i.test(b.getAttribute('onclick') || '')) || null;
}
function ggGContexto(el){
  const box = document.getElementById('modal-box');
  if(box && box.contains(el)){
    if(box.classList.contains('modal-order')) return null;
    const b = ggGBotonModal(box);
    return b ? {raiz: box, boton: b, modal: true} : null;
  }
  const exp = el.closest('[data-gg-form]');
  if(exp){ const b = ggGBotonGuardar(exp); return b ? {raiz: exp, boton: b, modal: false} : null; }
  const fr = el.closest('.card, form, section, article, .ge-section, .mn-card');
  if(fr){ const b = ggGBotonGuardar(fr); if(b) return {raiz: fr, boton: b, modal: false}; }
  return null;
}
function ggGNombre(p){
  if(!p) return '';
  const h = p.raiz.querySelector('h3, h4, h2, .modal-header');
  return h ? (h.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80) : '';
}
// Formularios con cambios: {raiz, boton, modal, campos[]}. `soloFuera` = sin las ventanas.
function ggGPendientes(incluirModal){
  const grupos = new Map();
  for(const el of [...GG_G_CAMPOS]){
    if(!el.isConnected){ GG_G_CAMPOS.delete(el); continue; }
    if(!ggGVigilable(el)) continue;
    // Los editores de carta y menú tienen su propio control (cartaBase/menuBase). Si además los vigilara la regla común, un campo tocado en un
    // editor YA CERRADO (oculto) volvía a avisar desde el listado y «Guardar y salir» pulsaba un guardado sin carta («Ponle un nombre a la carta»).
    if(el.closest && el.closest('#carta-editor-view, #menu-editor-view')) continue;
    if(ggGValor(el) === GG_G_ORIGEN.get(el)) continue;
    const c = ggGContexto(el);
    if(!c) continue;
    if(c.modal && incluirModal === false) continue;
    if(!c.modal && incluirModal === 'solo-modal') continue;
    if(!grupos.has(c.raiz)) grupos.set(c.raiz, Object.assign({campos: []}, c));
    grupos.get(c.raiz).campos.push(el);
  }
  return [...grupos.values()];
}
const ggGEsperar = ms => new Promise(r => setTimeout(r, ms));
// «Guardar y salir»: se pulsa el botón de guardar tal cual (con sus validaciones). Si tras un momento los campos siguen sin guardar, no se sale.
async function ggGGuardar(p){
  try{ p.boton.click(); }catch(e){ return false; }
  for(let i = 0; i < 12; i++){
    await ggGEsperar(150);
    const aun = ggGPendientes(true).some(x => x.raiz === p.raiz && x.campos.some(c => p.campos.includes(c)));
    if(!aun) return true;
  }
  return false;
}
function ggGDescartar(p){ (p ? p.campos : [...GG_G_CAMPOS]).forEach(c => { if(c.isConnected) GG_G_ORIGEN.set(c, ggGValor(c)); }); }
if(typeof document !== 'undefined'){
  ['pointerdown', 'keydown', 'focusin'].forEach(ev => document.addEventListener(ev, e => ggGSnapshot(e.target), true));
  ['input', 'change'].forEach(ev => document.addEventListener(ev, e => { if(e.isTrusted) ggGMarcar(e.target); }, true));
  // Pantallas y formularios que no son ventana: entran en el mismo sistema que Escandallo o Fichas (navegar, inicio, cerrar sesión, cambiar de negocio, recargar).
  if(typeof ggRegistrarEditor === 'function') ggRegistrarEditor('guardia', {
    sucio: () => ggGPendientes(false).length > 0,
    nombre: () => ggGNombre(ggGPendientes(false)[0]),
    guardar: async () => { const p = ggGPendientes(false)[0]; return p ? ggGGuardar(p) : true; },
    descartar: () => ggGDescartar(null)
  });
  // Ventanas: cerrarla (X, Cancelar o tocar fuera) con algo sin guardar pregunta. Cerrarla por código —al guardar— no pasa por aquí.
  const ov = document.getElementById('modal-overlay');
  if(ov) ov.addEventListener('click', e => {
    if(ggGForzar) return;
    const t = e.target, fondo = t.id === 'modal-overlay';
    const btn = (t.closest && t.closest('button, .btn, .modal-close')) || null;
    let sale = fondo;
    if(!fondo && btn && document.getElementById('modal-box').contains(btn)){
      const oc = (btn.getAttribute('onclick') || '').trim();
      sale = btn.classList.contains('modal-close') || /^(closeModal|cancel\w*)\(/i.test(oc);
    }
    if(!sale) return;
    const p = ggGPendientes('solo-modal')[0];
    if(!p) return;
    e.stopImmediatePropagation(); e.preventDefault();
    ggPreguntarSalidaSobre(ggGNombre(p)).then(async r => {
      if(r === 'seguir') return;
      if(r === 'guardar'){ const ok = await ggGGuardar(p); if(!ok) return; if(!document.getElementById('modal-overlay').classList.contains('active')) return; }
      ggGDescartar(p);
      ggGForzar = true;
      try{ (fondo ? ov : btn).click(); } finally { ggGForzar = false; }
      if(ov.classList.contains('active') && r === 'guardar') closeModal();
    });
  }, true);
}

/* ═══ UN CAMBIO DE OTRO APARATO NO BORRA LO QUE SE ESTÁ ESCRIBIENDO (25/12) ═══
   Cada cambio que llega de la nube repinta la pantalla entera, y con ella se iban lo tecleado y sin guardar (la temperatura de la cámara a medias, el nombre del
   negocio, las 28 respuestas del cuestionario del Plan 360) y el foco: en el móvil se cerraba el teclado a mitad de palabra. En un local con varios aparatos pasa
   cada pocos segundos. Regla, para toda la app y sin registrar nada:
   · Se apunta cada campo que TOCA la persona. Tras repintar, lo que siga sin guardar se vuelve a escribir en su sitio, con el foco y el cursor donde estaban.
     El resto de la pantalla sí se pone al día (dejar la pantalla vieja haría que «Guardar» machacase lo que acaba de cambiar el otro aparato).
   · Lo que no se puede volver a localizar —una fila nueva que aún no existe en los datos, un campo sin id— no se toca: el repintado espera a que se termine.
   · Con el dedo o el ratón pulsado también se espera: el botón se cambiaba por otro entre apretar y soltar y ese toque no hacía nada.
   Prueba: test/escribir-con-nube.mjs recorre las pantallas con campos. */
const GG_ESC_TOCADOS = new Map();   // campo → valor con el que se pintó
let ggEscPulsado = 0;
const GG_ESC_TEXTO = 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]):not([type=hidden]):not([type=range]):not([type=color]), textarea';
function ggEscEsTexto(el){ return !!(el && el.matches && el.matches(GG_ESC_TEXTO)); }
function ggEscEsCampo(el){ return !!(el && el.matches && el.matches('input:not([type=button]):not([type=submit]):not([type=file]):not([type=hidden]), textarea, select')); }
// El valor sigue siendo solo de la pantalla: ha cambiado y nadie lo ha recogido. Un campo que guarda al salir de él (onchange) ya lo ha hecho si no tiene el foco.
function ggEscSinGuardar(el){
  if(!el.isConnected || !GG_ESC_TOCADOS.has(el) || ggGValor(el) === GG_ESC_TOCADOS.get(el)) return false;
  return !el.getAttribute('onchange') || el === document.activeElement;
}
function ggEscRaiz(){
  const ov = document.getElementById('modal-overlay');
  return ov && ov.classList.contains('active') ? document.getElementById('modal-box') : document.querySelector('.view.active');
}
// ¿Hay algo a medias que un repintado no sabría devolver a su sitio? Entonces se espera.
function ggEscHayQueEsperar(){
  if(ggEscPulsado && Date.now() - ggEscPulsado < 1500) return true;
  const raiz = ggEscRaiz(); if(!raiz) return false;
  if(raiz.querySelector('[data-gg-a-medias]')) return true;
  const a = document.activeElement;
  if(a && !a.id && raiz.contains(a) && ggEscEsTexto(a)) return true;
  for(const el of [...GG_ESC_TOCADOS.keys()]){
    if(!el.isConnected){ GG_ESC_TOCADOS.delete(el); continue; }
    if(!el.id && raiz.contains(el) && ggEscSinGuardar(el)) return true;
  }
  return false;
}
// Repinta con `fn` y deja lo que se estaba escribiendo como estaba.
function ggConLoEscrito(fn){
  const raiz = ggEscRaiz(), act = document.activeElement, foto = [];
  if(raiz) for(const el of [...GG_ESC_TOCADOS.keys()]){
    if(!el.isConnected){ GG_ESC_TOCADOS.delete(el); continue; }
    if(el.id && raiz.contains(el) && ggEscSinGuardar(el)) foto.push({id: el.id, origen: GG_ESC_TOCADOS.get(el), valor: el.value, marcado: el.checked, casilla: el.type === 'checkbox' || el.type === 'radio', datos: Object.assign({}, el.dataset), alto: el.style.height, guardia: GG_G_CAMPOS.has(el)});
  }
  let foco = null;
  if(raiz && act && act.id && raiz.contains(act) && ggEscEsCampo(act)){
    foco = {id: act.id, valor: act.value, a: null, b: null};
    try{ foco.a = act.selectionStart; foco.b = act.selectionEnd; }catch(e){}
  }
  const r = fn();
  foto.forEach(x => {
    let el = document.getElementById(x.id);
    /* Ids por posición (objetivo 0, 1, 2…): si el otro aparato ha metido o quitado una fila, ese id es ahora OTRA fila. Se reconoce por el valor de partida; si no
       aparece, no se escribe en ningún sitio: mejor perder una frase que ponerla en la fila equivocada. */
    if(el && /\d$/.test(x.id) && ggGValor(el) !== x.origen && el.value !== x.valor){
      const pre = x.id.replace(/\d+$/, '');
      el = [...document.querySelectorAll('[id^="' + CSS.escape(pre) + '"]')].find(e => e.id.replace(/\d+$/, '') === pre && ggEscEsCampo(e) && x.origen && ggGValor(e) === x.origen);
      if(el && foco && foco.id === x.id) foco.id = el.id;
      x.id = el ? el.id : '';
    }
    if(!el || el.disabled || el.readOnly) return;
    const pintado = ggGValor(el);
    if(x.casilla) el.checked = x.marcado; else el.value = x.valor;
    if(x.alto) el.style.height = x.alto;
    Object.keys(x.datos).forEach(k => { if(!(k in el.dataset)) el.dataset[k] = x.datos[k]; });
    GG_ESC_TOCADOS.set(el, pintado);
    if(x.guardia){ GG_G_ORIGEN.set(el, pintado); GG_G_CAMPOS.add(el); }
    for(let d = el.closest('details'); d; d = d.parentElement && d.parentElement.closest('details')) d.open = true;
    /* El navegador solo avisa de «ha cambiado» si se teclea con el campo ya enfocado: a uno repuesto y del que se sale sin más no le avisaría, y lo que guarda al
       salir se quedaría escrito en pantalla y sin guardar. */
    if(el.getAttribute('onchange')){
      let avisado = false;
      el.addEventListener('change', () => { avisado = true; });
      el.addEventListener('blur', () => { if(!avisado && el.isConnected && ggGValor(el) !== pintado) el.dispatchEvent(new Event('change', {bubbles: true})); }, {once: true});
    }
  });
  if(foco){
    const el = document.getElementById(foco.id);
    if(el && el !== document.activeElement && !el.disabled){
      try{ el.focus({preventScroll: true}); }catch(e){}
      if(foco.a != null && el.value === foco.valor){ try{ el.setSelectionRange(foco.a, foco.b); }catch(e){} }
    }
  }
  // Lo que se calcula a partir del campo (el margen de un plato, el texto del contrato) se rehace con lo escrito, igual que si se acabara de teclear.
  foto.forEach(x => {
    const el = document.getElementById(x.id);
    if(el && el.getAttribute('oninput') && ggGValor(el) !== GG_ESC_TOCADOS.get(el)){ try{ el.dispatchEvent(new Event('input', {bubbles: true})); }catch(e){} }
  });
  return r;
}
if(typeof document !== 'undefined' && document.addEventListener){
  ['pointerdown', 'keydown', 'focusin'].forEach(ev => document.addEventListener(ev, e => {
    if(ev === 'pointerdown') ggEscPulsado = Date.now();
    if(ggEscEsCampo(e.target) && !GG_ESC_TOCADOS.has(e.target)) GG_ESC_TOCADOS.set(e.target, ggGValor(e.target));
  }, true));
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { setTimeout(() => { ggEscPulsado = 0; }, 60); }, true));
}

/* «ATRÁS» EN TODA LA APP (8/11, dueño: «cuando haces click a algo que lleva a otra página, al volver atrás no vuelve a donde estabas»)
   Causa: navigate() solo escribía location.hash. El navegador/móvil registraba el cambio, pero NADIE escuchaba el «atrás», así que
   cambiaba la dirección y la pantalla se quedaba donde estaba. Ahora cada pantalla —y cada «página» dentro de una pantalla: detalle
   de un pedido, historial de un cliente, un tema del manual— es una entrada del historial (pushState); al volver se reabre esa
   pantalla, con su pestaña y por donde iba el scroll. Pestañas y filtros NO añaden entradas: se recuerdan al salir (ggRutaGuardarSalida).
   Lo que se recuerda vive en memoria (por id de entrada), no en el estado del historial: tras recargar solo vuelve la pantalla. */
let ggRutaId = null, ggRutaN = 0;
const ggRutaSub = {}, ggRutaScroll = {};
const GG_RUTA_PROV = {
  clientes:   {guardar: () => ({p: clientesPantalla}), restaurar: s => { clientesPantalla = s.p || 'lista'; renderClientes(); }},
  pedidos:    {guardar: () => ({d: pedidoDetailId, t: pedidosTab}), restaurar: s => {
    if(s.d){ pedidosTab = 'historial'; pedidoDetailId = s.d; updatePedidosTabsUI(); renderPedidoDetail(); }
    else { pedidoDetailId = null; if(s.t) pedidosTab = s.t; renderPedidos(); } }},
  manual:     {guardar: () => ({a: manualArea, c: manualChapter}), restaurar: s => { manualArea = s.a || null; manualChapter = (s.c == null ? -1 : s.c); manualSearch = ''; renderManual(); }},
  horarios:   {guardar: () => ({t: horariosTab}), restaurar: s => { if(s.t) horariosTab = s.t; renderHorarios(); }},
  promocion:  {guardar: () => ({t: promoTab}), restaurar: s => { if(s.t) promoTab = s.t; renderPromocion(); }},
  carta:      {guardar: () => ({t: ofertaTab}), restaurar: s => { if(s.t) ofertaTab = s.t; renderOferta(); }},
  // Hoja de un plato o elaboración (Escandallo): solo se recuerda la receta. Una hoja nueva sin guardar no sobrevive a «atrás»
  // (no tiene id): vuelve a la lista, que es lo que se ve al salir sin guardar.
  escandallo: {guardar: () => ({h: escandalloHoja ? {i: escandalloHoja.id, b: !!escandalloHoja.isBase} : null}), restaurar: s => {
    const r = s.h && s.h.i ? getRecipe(s.h.i) : null;
    if(r){ escandalloHoja = {id: r.id, isBase: !!s.h.b}; escandalloTab = s.h.b ? 'elaboraciones' : 'platos'; recipeModalLines = (r.ingredients || []).map(l => ({...l})); }
    else { escandalloHoja = null; recipeModalLines = []; escandalloHojaBase = ''; }
    renderEscandallo(); }},
  fichas:     {guardar: () => ({h: fichaHoja && fichaModalState && fichaModalState.id ? fichaModalState.id : null}), restaurar: s => {
    if(s.h && getFicha(s.h)) openFichaModal(s.h, null, {restaurar: true});
    else { fichaHoja = false; fichaModalState = null; fichaHojaBase = ''; renderFichas(); } }},
  economia:   {guardar: () => { const a = document.querySelector('#view-economia .ge-tab-panel.active'); return {t: a ? a.id.replace('ge-', '') : null}; }, restaurar: s => { if(s.t) GE.tab(s.t); }},
};
function ggRutaVista(){ const a = document.querySelector('.view.active'); return a ? a.id.replace('view-', '') : null; }
function ggRutaScrollLeer(){ const c = document.querySelector('.content'); return {c: c ? c.scrollTop : 0, w: window.scrollY || 0}; }
function ggRutaScrollPoner(o){ if(!o) return; const c = document.querySelector('.content'); if(c) c.scrollTop = o.c || 0; if(o.w) window.scrollTo(0, o.w); }
// Lo que hay AHORA en pantalla (pestaña, detalle abierto, scroll) se guarda bajo la entrada actual, justo antes de irse.
function ggRutaGuardarSalida(){
  if(ggRutaId == null) return;
  const prov = GG_RUTA_PROV[ggRutaVista()];
  try{ ggRutaSub[ggRutaId] = prov ? prov.guardar() : null; }catch(e){}
  ggRutaScroll[ggRutaId] = ggRutaScrollLeer();
}
function ggRutaEstado(vista){ return {gg: 1, i: ggRutaId, v: vista || ggRutaVista(), f: (typeof currentFolder !== 'undefined' ? currentFolder : null)}; }
// Nueva entrada del historial (o, la primera vez y al repintar la misma pantalla, se sustituye la actual).
function ggRutaMarca(vista, forzarNueva){
  try{
    const mismo = history.state && history.state.gg && history.state.v === vista;
    if(ggRutaId == null || (mismo && !forzarNueva)){
      if(ggRutaId == null) ggRutaId = Date.now() * 1000 + (++ggRutaN);
      history.replaceState(ggRutaEstado(vista), '', '#' + vista);
    }else{
      ggRutaId = Date.now() * 1000 + (++ggRutaN);
      history.pushState(ggRutaEstado(vista), '', '#' + vista);
    }
  }catch(e){ try{ location.hash = vista; }catch(e2){} }
}
// Una «página» dentro de una pantalla (detalle de un pedido, historial de un cliente, un tema del manual): se guarda el estado de
// ANTES, se cambia (fn) y se añade la entrada nueva. El «atrás» vuelve a lo de antes, no a la pantalla anterior.
function ggRutaPagina(fn){
  ggRutaGuardarSalida();
  fn();
  if(ggRutaId != null) ggRutaMarca(ggRutaVista(), true);
}
// Paneles y menús que se abren ENCIMA de una pantalla sin ser ventana (chat, ayuda, campana de avisos, menú «⋯»): «atrás» los
// cierra en vez de sacar de la pantalla (26/11; `test/atras-paneles.mjs`). Devuelve true si cerró alguno.
function ggRutaCerrarCapaAbierta(){
  const abierto = id => { const e = document.getElementById(id); return !!(e && e.classList.contains('active')); };
  if(typeof ggMenuAbierto !== 'undefined' && ggMenuAbierto){ ggCerrarMenuAcciones(); return true; }
  if(abierto('avisos-panel')){ cerrarAvisos(); return true; }
  if(abierto('chat-panel')){ toggleChatPanel(); return true; }
  if(abierto('help-panel')){ toggleHelpPanel(); return true; }
  return false;
}
if(typeof window !== 'undefined' && window.addEventListener){
  window.addEventListener('popstate', ev => {
    if(!document.getElementById('gg-salida-sobre') && ggRutaCerrarCapaAbierta()){
      try{ history.pushState(ggRutaEstado(), '', '#' + ggRutaVista()); }catch(e){}
      return;
    }
    // «Atrás» con una ventana abierta (18/11): cierra la ventana en vez de sacar de la pantalla. Sin tocar openModal/closeModal (un
    // intento anterior que añadía una entrada al historial por ventana rompía el aviso de «cambios sin guardar» en la ventana
    // siguiente): el navegador ya retrocedió, así que se vuelve a poner la entrada de ESTA pantalla y se cierra la ventana por el
    // mismo camino que tocar fuera, que pregunta si hay algo sin guardar.
    const ovAtras = document.getElementById('modal-overlay');
    if(ovAtras && ovAtras.classList.contains('active') && !document.getElementById('gg-salida-sobre')){
      try{ history.pushState(ggRutaEstado(), '', '#' + ggRutaVista()); }catch(e){}
      ovAtras.dispatchEvent(new MouseEvent('click', {bubbles: true}));
      return;
    }
    const st = ev.state;
    const v = (st && st.gg) ? st.v : (location.hash || '').replace('#', '');
    if(!v || !document.getElementById('view-' + v)) return;
    if(typeof getAccessSession === 'function' && !getAccessSession()) return;   // con la pantalla de entrada delante no se navega
    ggRutaGuardarSalida();
    const idDestino = (st && st.gg) ? st.i : null;
    if(st && st.gg && st.f && typeof FOLDERS !== 'undefined' && FOLDERS[st.f]) currentFolder = st.f;
    navigate(v, false, {historia: true, id: idDestino,
      // Si el hostelero cancela porque tiene cambios sin guardar, el navegador ya retrocedió: se vuelve a poner la entrada de ESTA pantalla.
      alCancelar: () => { try{ history.pushState(ggRutaEstado(), '', '#' + ggRutaVista()); }catch(e){} }});
  });
}

function navigate(view, forzado, opts){
  // Salir de una pantalla con cambios sin guardar: se pregunta antes (ver ggGuardarSiHaceFalta).
  if(!forzado && ggEditorSucio()){
    const actual = document.querySelector('.view.active');
    if(!actual || actual.id !== 'view-' + view){
      ggGuardarSiHaceFalta(() => navigate(view, true, opts)).then(() => { if(opts && opts.alCancelar && ggEditorSucio()) opts.alCancelar(); });
      return;
    }
  }
  // Una hoja de Escandallo abierta no sobrevive a salir de la pantalla: al volver se ve la lista, no un plato a medias.
  if(view !== 'escandallo' && typeof escandalloHoja !== 'undefined' && escandalloHoja){ escandalloHoja = null; recipeModalLines = []; escandalloHojaBase = ''; }
  if(view !== 'fichas' && typeof fichaHoja !== 'undefined' && fichaHoja){ fichaHoja = false; fichaModalState = null; fichaHojaBase = ''; }
  if(view === 'home'){
    const session = getAccessSession();
    if(session && session.type === 'employee'){ goHome(); return; }
  }
  if(isGestionLocked(view)){
    denyGestionAccess();
    return;
  }
  if(isReadonlyLockedModule(view)){
    showToast(t('msg.needsEditPermission'));
    goHome();
    return;
  }
  if(isOperationalAreaLocked(view)){
    requestFichaGate(view);
    return;
  }

  if(!(opts && opts.historia)) ggRutaGuardarSalida();
  const prevActive = document.querySelector('.view.active');
  const wasAlreadyInPedidos = prevActive && prevActive.id === 'view-pedidos';
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  const target = document.getElementById('view-' + view);
  if(target) target.classList.add('active');

  // Entrar en Pedidos desde otro módulo siempre aterriza en la lista del
  // historial, nunca directo en el detalle del último pedido que se hubiera
  // abierto — si no, parecía que "saltaba" a un pedido al azar en vez de
  // dejar elegir cuál mirar.
  if(view === 'pedidos' && !wasAlreadyInPedidos) pedidoDetailId = null;
  // Clientes se abre siempre por su lista (no por el historial de vales de la última vez).
  if(view === 'clientes' && !(prevActive && prevActive.id === 'view-clientes')) clientesPantalla = 'lista';

  const inCurrentFolder = currentFolder && FOLDERS[currentFolder] && FOLDERS[currentFolder].modules.some(m => m.id === view);
  if(!inCurrentFolder && MODULE_FOLDER[view]) currentFolder = MODULE_FOLDER[view];

  renderView(view);
  if(opts && opts.historia){
    // Volver con «atrás»: se reabre lo que había (pestaña, detalle, scroll) y la entrada del historial se queda como está.
    ggRutaId = opts.id != null ? opts.id : (ggRutaId == null ? Date.now() * 1000 + (++ggRutaN) : ggRutaId);
    try{ history.replaceState(ggRutaEstado(view), '', '#' + view); }catch(e){}
    const sub = ggRutaSub[ggRutaId], prov = GG_RUTA_PROV[view];
    try{ if(sub && prov) prov.restaurar(sub); }catch(e){ console.error(e); }
    const sc = ggRutaScroll[ggRutaId];
    // Dos veces: algunas pantallas (Gestión Económica, Panel) acaban de pintar su contenido en el siguiente fotograma y el primer intento queda corto.
    if(sc){ requestAnimationFrame(() => ggRutaScrollPoner(sc)); setTimeout(() => ggRutaScrollPoner(sc), 250); }
  }else{
    ggRutaMarca(view);
  }
}

// Gestión (Gestión Económica, Mi Negocio) es exclusiva del propietario: una
// sesión de propietario ya pasa de largo en isGestionLocked() (ver esa
// función), así que si se llega aquí es siempre una sesión de empleado —
// antes se ofrecía un PIN compartido para entrar igualmente, pero ese PIN
// quedaba en su valor por defecto hasta que alguien lo cambiara, así que
// cualquier empleado que lo supiera (o lo adivinara) podía entrar y
// quedarse con acceso exclusivo. Ahora Gestión simplemente no es
// accesible fuera de una sesión de propietario, sin PIN de por medio.
function denyGestionAccess(){
  showToast(t('msg.gestionOwnerOnly'));
  goHome();
}
// isGestionLocked() ya se comprueba en navigate() antes de llegar aquí,
// pero eso no protege una llamada directa a renderView('economia') o
// renderView('minegocio') desde la consola del navegador saltándose
// navigate() por completo — por eso se repite aquí, como último punto de
// paso real antes de pintar cualquier vista.
function renderView(view){
  return typeof conVentasEnCache === 'function' ? conVentasEnCache(() => renderViewSinCache(view)) : renderViewSinCache(view);
}
function renderViewSinCache(view){
  if(typeof avisosProgramar === 'function') avisosProgramar(1200);   // cada pantalla que se pinta refresca la campana (los datos del arranque llegan escalonados)
  if(isGestionLocked(view)){ denyGestionAccess(); return; }
  // Última barrera antes de pintar, por si se llega aquí saltándose
  // navigate() (p.ej. renderView('escandallo') a mano desde la consola de
  // un empleado sin permiso de edición).
  if(isReadonlyLockedModule(view)){ showToast(t('msg.needsEditPermission')); goHome(); return; }
  // Palabras de cada área en los textos fijos de la vista (Sala: bebidas,
  // productos, preparaciones…). Antes del pintado, que puede afinar alguno.
  if(typeof aplicarPalabrasDeArea === 'function') aplicarPalabrasDeArea(document.getElementById('view-' + view));
  switch(view){
    case 'home': renderHome(); break;
    case 'folder': renderFolder(); break;
    case 'dashboard': renderDashboard(); break;
    case 'idr': renderIdr(); break;
    case 'megalista': renderMegalista(); break;
    case 'proveedores': renderProveedores(); break;
    case 'escandallo': renderEscandallo(); break;
    case 'fichas': renderFichas(); break;
    case 'carta': renderOferta(); break;
    case 'tpv': renderTPV(); break;
    case 'comandascocina': renderComandasCocina(); break;
    case 'stock': renderStock(); break;
    case 'pedidos': renderPedidos(); break;
    case 'economia': GE.init(); break;
    case 'horarios': renderHorarios(); break;
    case 'limpieza': renderLimpieza(); break;
    case 'clientes': renderClientes(); break;
    case 'reservas': renderReservas(); break;
    case 'promocion': renderPromocion(); break;
    case 'distribucion': renderDistribucion(); break;
    case 'minegocio': renderMiNegocio(); break;
    case 'manual': manualAlEntrar(); renderManual(); break;
    case 'plan360': renderPlan360(); break;
  }
  requestAnimationFrame(function(){ if(typeof runPolishAnimations==='function') runPolishAnimations(); });
  if(view === 'home' && typeof ggAvisoInstalar === 'function') ggAvisoInstalar();   // se ofrece anclar la app (solo móvil, una vez; ver ggAvisoInstalar)
}

/* ═══ ANCLAR LA APP A LA PANTALLA DE INICIO (16/11, pedido del dueño) ═══
   En el móvil, entrar desde el icono es mucho mejor que desde el navegador: pantalla completa, arranque directo y sin barras. Pero casi
   nadie sabe que se puede, así que la primera vez que se llega a Inicio (ya identificado) se ofrece, con un «Ahora no» que lo calla.
   · Android/Chrome avisa cuando se puede instalar (`beforeinstallprompt`): botón «Instalar». Si no lo avisa, se dan los pasos del menú.
   · iPhone/iPad no tiene botón: se explican los dos toques (Compartir → Añadir a pantalla de inicio).
   · Nunca en un ordenador, ni si ya está instalada (display-mode: standalone), ni en localhost, ni con una ventana abierta.
   · «Ahora no» → 7 días; a la tercera, no vuelve. Instalada o «Entendido» → no vuelve. Coste cero: es solo una tarjeta. */
const GG_INSTALAR_LS = 'gastrogoan_instalar';
let ggInstalarEvento = null;
if(typeof window !== 'undefined'){
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); ggInstalarEvento = e; });
  window.addEventListener('appinstalled', () => { ggInstalarEvento = null; try{ localStorage.setItem(GG_INSTALAR_LS, JSON.stringify({nunca:true})); }catch(_){} const x = document.getElementById('gg-instalar'); if(x) x.remove(); });
}
function ggEsMovil(){ try{ return matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820; }catch(_){ return false; } }
function ggYaInstalada(){ try{ return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true; }catch(_){ return false; } }
function ggEsIos(){ return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function ggInstalarPermitido(){
  if(!ggEsMovil() || ggYaInstalada()) return false;
  if(!/^https?:$/.test(location.protocol) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return false;
  try{
    const m = JSON.parse(localStorage.getItem(GG_INSTALAR_LS) || '{}');
    if(m.nunca || (m.veces || 0) >= 3) return false;
    if(m.hasta && Date.now() < m.hasta) return false;
  }catch(_){}
  return true;
}
function ggAvisoInstalar(){
  if(window.__ggInstalarProgramado || !ggInstalarPermitido()) return;
  window.__ggInstalarProgramado = true;
  const intentar = (reintentos) => {
    if(!ggInstalarPermitido()) return;
    const sesion = typeof getAccessSession === 'function' ? getAccessSession() : null;
    const modal = document.getElementById('modal-overlay');
    const ocupado = !sesion || document.getElementById('gg-instalar') || (modal && modal.classList.contains('active')) || !document.querySelector('#view-home.active');
    if(ocupado){ if(reintentos > 0) setTimeout(() => intentar(reintentos - 1), 8000); return; }
    ggPintarAvisoInstalar();
  };
  setTimeout(() => intentar(3), 4000);
}
function ggPintarAvisoInstalar(){
  const ios = ggEsIos();
  const pasos = ios
    ? [gl({es:'Toca el botón Compartir (el cuadrado con la flecha hacia arriba), abajo en Safari.', ca:'Toca el botó Compartir (el quadrat amb la fletxa cap amunt), a baix a Safari.', en:'Tap the Share button (the square with an arrow pointing up) at the bottom of Safari.'}),
       gl({es:'Elige «Añadir a pantalla de inicio» y confirma.', ca:'Tria «Afegir a la pantalla d\'inici» i confirma.', en:'Choose “Add to Home Screen” and confirm.'})]
    : [gl({es:'Abre el menú del navegador (los tres puntos ⋮).', ca:'Obre el menú del navegador (els tres punts ⋮).', en:'Open the browser menu (the three dots ⋮).'}),
       gl({es:'Elige «Instalar aplicación» o «Añadir a la pantalla de inicio».', ca:'Tria «Instal·la l\'aplicació» o «Afegeix a la pantalla d\'inici».', en:'Choose “Install app” or “Add to Home screen”.'})];
  const conBoton = !!ggInstalarEvento && !ios;   // Safari de iPhone no tiene botón de instalar: allí se explican los pasos
  const el = document.createElement('div');
  el.id = 'gg-instalar'; el.className = 'gg-instalar'; el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', gl({es:'Añadir GastroGoan a la pantalla de inicio', ca:'Afegir GastroGoan a la pantalla d\'inici', en:'Add GastroGoan to the home screen'}));
  el.innerHTML = `<div class="gg-instalar-cab"><span class="gg-instalar-ico"><i class="ti ti-device-mobile-down"></i></span>
      <div style="flex:1;min-width:0"><strong>${escapeHtml(gl({es:'Ten GastroGoan a un toque', ca:'Tingues GastroGoan a un toc', en:'Keep GastroGoan one tap away'}))}</strong>
      <p>${escapeHtml(gl({es:'Añádela a tu pantalla de inicio: se abre a pantalla completa, más rápido y sin barras del navegador.', ca:'Afegeix-la a la pantalla d\'inici: s\'obre a pantalla completa, més ràpid i sense barres del navegador.', en:'Add it to your home screen: it opens full screen, faster and without browser bars.'}))}</p>
      ${conBoton ? '' : `<ol>${pasos.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ol>`}</div>
      <button class="gg-instalar-x" onclick="ggCerrarAvisoInstalar(false)" aria-label="${escapeHtml(gl({es:'Cerrar', ca:'Tanca', en:'Close'}))}">&times;</button></div>
    <div class="gg-instalar-bt">
      <button class="btn" onclick="ggCerrarAvisoInstalar(false)">${escapeHtml(gl({es:'Ahora no', ca:'Ara no', en:'Not now'}))}</button>
      ${conBoton ? `<button class="btn btn-primary" onclick="ggInstalarAhora()"><i class="ti ti-download"></i> ${escapeHtml(gl({es:'Instalar', ca:'Instal·la', en:'Install'}))}</button>` : `<button class="btn btn-primary" onclick="ggCerrarAvisoInstalar(true)">${escapeHtml(gl({es:'Entendido', ca:'Entesos', en:'Got it'}))}</button>`}
    </div>`;
  document.body.appendChild(el);
}
function ggCerrarAvisoInstalar(hecho){
  const el = document.getElementById('gg-instalar'); if(el) el.remove();
  try{
    const m = JSON.parse(localStorage.getItem(GG_INSTALAR_LS) || '{}');
    m.veces = (m.veces || 0) + 1; m.hasta = Date.now() + 7 * 86400000;
    if(hecho) m.nunca = true;       // «Entendido» tras leer los pasos: ya sabe cómo, no hace falta insistir
    localStorage.setItem(GG_INSTALAR_LS, JSON.stringify(m));
  }catch(_){}
}
async function ggInstalarAhora(){
  const ev = ggInstalarEvento; if(!ev){ ggCerrarAvisoInstalar(false); return; }
  try{ ev.prompt(); await ev.userChoice; }catch(_){}
  ggInstalarEvento = null; ggCerrarAvisoInstalar(false);
}

function renderHome(){
  // El inicio es una puerta, no un cuadro de mandos: a la izquierda el día, a la derecha la pregunta y
  // debajo tres áreas con solo su icono y su nombre. Las cifras del negocio viven en el Panel de Control.
  const hoy = new Date();
  const loc = localeActual();
  const dow = hoy.toLocaleDateString(loc, {weekday:'short'}).replace('.', '');
  const mes = hoy.toLocaleDateString(loc, {month:'long'});
  const fechaEl = document.getElementById('home-date');
  if(fechaEl) fechaEl.innerHTML = `<span>${escapeHtml(dow)}</span><b>${hoy.getDate()}</b><span>${escapeHtml(mes)}</span>`;
  document.getElementById('home-title').textContent = t('home.title');
  const sello = document.getElementById('home-version');
  if(sello) sello.textContent = t('idr.version').replace('${v}', (typeof GG_BUILD !== 'undefined' ? GG_BUILD : '—'));

  document.getElementById('home-folders').innerHTML = Object.entries(FOLDERS).map(([key, f]) => `
    <button type="button" class="folder-card folder-${key}" onclick="openFolder('${key}')">
      <span class="area-icon"><i class="ti ${f.icon}"></i></span>
      <span class="area-foot"><h2>${escapeHtml(t(`folder.${key}.title`))}</h2><i class="ti ti-arrow-right area-go" aria-hidden="true"></i></span>
    </button>`).join('');
  // Se pinta DESPUÉS de las carpetas: si algo fallara aquí, el inicio ya está
  // dibujado y el cliente puede seguir trabajando igual.
  if(typeof renderPuestaAPunto === 'function') renderPuestaAPunto();
}

function renderFolder(){
  const f = FOLDERS[currentFolder];
  if(!f){ navigate('home'); return; }
  document.getElementById('folder-title').innerHTML = `<i class="ti ${f.icon}"></i> ${escapeHtml(t(`folder.${currentFolder}.title`))}`;
  document.getElementById('folder-subtitle').textContent = t(`folder.${currentFolder}.subtitle`);
  // Ya no hay botón de editar que pulsar: el propietario siempre edita, y
  // un empleado edita automáticamente si su ficha lo autoriza (ver
  // applyEmployeeSessionEditRights) — nada que desbloquear a mano.
  const session = getAccessSession();
  const homeBtn = document.getElementById('folder-home-btn');
  // Un empleado no tiene "Inicio": solo existe su propia área de trabajo.
  if(homeBtn) homeBtn.style.display = (session && session.type === 'employee') ? 'none' : '';
  const hiddenIds = editUnlocked ? [] : (HIDDEN_MODULES_WHEN_LOCKED[currentFolder] || []);
  // La pestaña Plan 360º solo tiene sentido para los negocios que lo
  // contrataron: al resto (la inmensa mayoría) les sobraría una pestaña
  // vacía que no van a usar nunca.
  const visibleModules = f.modules.filter(m => !hiddenIds.includes(m.id) && (m.id !== 'plan360' || (DB.business && DB.business.plan360)));
  document.getElementById('folder-modules').innerHTML = visibleModules.map(m => `
    <div class="module-card" onclick="navigate('${m.id}')">
      <i class="ti ${m.icon} module-icon"></i>
      <h3>${escapeHtml(t(`module.${currentFolder}.${m.id}.name`))}</h3>
      <p>${escapeHtml(t(`module.${currentFolder}.${m.id}.desc`))}</p>
      <div class="module-open"><i class="ti ti-arrow-right"></i> ${escapeHtml(t('common.open'))}</div>
    </div>
  `).join('');
  if(typeof renderModuleBadges === 'function') renderModuleBadges();
}

/* ============== Modal helpers ============== */
function openModal(html, opts){
  const box = document.getElementById('modal-box');
  box.innerHTML = html;
  // Una ventana abierta desde una pantalla con el diseño nuevo (o hecha para ella) lo lleva también.
  const activa = document.querySelector('.view.active');
  box.classList.toggle('ds-nuevo', (activa && GG_VISTAS_NUEVAS.includes(activa.id)) || /class="idr-modal"/.test(html));
  box.classList.toggle('modal-xl', !!(opts && opts.xl));
  box.classList.toggle('modal-order', !!(opts && opts.order));
  wrapModalBody(box);
  const ovA = document.getElementById('modal-overlay');
  // Quién la abrió: solo si no había ya una ventana (si se sustituye una por otra, el que cuenta es el primero).
  if(!ovA.classList.contains('active')){
    const a = document.activeElement;
    ggModalOpener = (a && a !== document.body && a.focus) ? a : null;
  }
  ovA.classList.add('active');
  ggModalAccesible(box);
}

// Envuelve automáticamente todo lo que no sea el header ni el pie de un
// modal en un contenedor ".modal-body" con su propio scroll independiente.
// Sin esto, con el pie "sticky" (para que nunca quede inalcanzable) y todo
// dentro del mismo scroll que el resto del contenido, el pie se queda
// pegado al fondo visible desde el principio del scroll (por ser el último
// elemento) y tapa las últimas filas de campos/casillas hasta llegar al
// final del todo — en formularios largos (p.ej. Nuevo Ingrediente con la
// rejilla de alérgenos) se veía como si el contenido "desapareciera" detrás
// del pie. Con el header y el pie fuera del área que hace scroll, nunca
// puede haber solape: el cuerpo se detiene justo donde empieza el pie.
// Se aplica en el propio openModal() para que beneficie a todos los
// modales de la app sin tener que tocar cada uno por separado.
function wrapModalBody(box){
  const header = box.querySelector(':scope > .modal-header');
  const footer = box.querySelector(':scope > .modal-footer');
  const body = document.createElement('div');
  body.className = 'modal-body';
  [...box.childNodes].forEach(node => {
    if(node === header || node === footer) return;
    body.appendChild(node);
  });
  if(header) header.after(body);
  else box.prepend(body);
}
function closeModal(){
  const habiaAbierta = document.getElementById('modal-overlay').classList.contains('active');
  document.getElementById('modal-overlay').classList.remove('active');
  const box = document.getElementById('modal-box');
  box.innerHTML = '';
  box.classList.remove('modal-xl');
  box.classList.remove('modal-order');
  ['aria-labelledby', 'aria-label'].forEach(a => box.removeAttribute(a));
  // El foco vuelve a quien abrió la ventana (si sigue en pantalla).
  const o = ggModalOpener; ggModalOpener = null;
  if(habiaAbierta && o && o.isConnected && !o.disabled){ try{ o.focus({preventScroll: true}); }catch(_){ } }
}

/* VENTANAS COMO DIÁLOGO ACCESIBLE (10/12). `role=dialog`, `aria-modal`, nombre = su título, el foco entra al abrir y vuelve a quien la abrió
   al cerrar, Tab no se sale mientras está abierta y Escape cierra por el mismo camino que tocar fuera (que ya pregunta si hay cambios sin guardar).
   Se hace aquí, en openModal/closeModal, para que ninguna de las ~170 ventanas tenga que acordarse. No cambia el aspecto.
   · La capa `#gg-salida-sobre` (cambios sin guardar) tiene prioridad: es lo que atrapa Tab y responde a Escape («Seguir editando»).
   · Los menús flotantes (`.mn-menu`) y el tour llevan su propio teclado: aquí no se tocan. */
let ggModalOpener = null;
const GG_FOCABLES = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function ggFocables(cont){
  return [...cont.querySelectorAll(GG_FOCABLES)].filter(el => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden');
}
function ggModalAccesible(box){
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('tabindex', '-1');
  const tit = box.querySelector('.modal-header h1, .modal-header h2, .modal-header h3, .modal-header h4') || box.querySelector('h1, h2, h3, h4');
  if(tit){
    if(!tit.id) tit.id = 'modal-titulo';
    box.setAttribute('aria-labelledby', tit.id);
    box.removeAttribute('aria-label');
  } else {
    box.removeAttribute('aria-labelledby');
    box.setAttribute('aria-label', gl({es:'Ventana', ca:'Finestra', en:'Dialog'}));
  }
  // El foco entra: si el contenido ya puso el suyo (autofocus), se respeta; si no, a la propia ventana (sin abrir el teclado del móvil).
  if(!box.contains(document.activeElement)){ try{ box.focus({preventScroll: true}); }catch(_){ } }
}
document.addEventListener('keydown', e => {
  if(e.defaultPrevented) return;
  const sobre = document.getElementById('gg-salida-sobre');
  const ov = document.getElementById('modal-overlay');
  const abierta = !!(ov && ov.classList.contains('active'));
  if(!sobre && !abierta) return;
  if(document.querySelector('.mn-menu, .tour-bubble')) return;
  if(e.key === 'Escape'){
    e.preventDefault();
    if(sobre || ggSalidaResolve) return ggRespondeSalida('seguir');
    ov.click(); // mismo camino que tocar fuera: confirmaciones pendientes y «cambios sin guardar»
    return;
  }
  if(e.key !== 'Tab') return;
  const cont = sobre || document.getElementById('modal-box');
  const fs = ggFocables(cont);
  if(!fs.length){ e.preventDefault(); try{ cont.focus({preventScroll: true}); }catch(_){ } return; }
  const primero = fs[0], ultimo = fs[fs.length - 1], act = document.activeElement;
  if(!cont.contains(act) || act === cont){ e.preventDefault(); (e.shiftKey ? ultimo : primero).focus(); return; }
  if(e.shiftKey && act === primero){ e.preventDefault(); ultimo.focus(); }
  else if(!e.shiftKey && act === ultimo){ e.preventDefault(); primero.focus(); }
});
document.getElementById('modal-overlay').addEventListener('click', (e)=>{
  if(e.target.id !== 'modal-overlay') return;
  // Tocar fuera del cuadro (gesto habitual, sobre todo en móvil) antes
  // cerraba el modal sin más — si había un confirmModal()/alertModal()/
  // promptText() pendiente, su Promise se quedaba colgada para siempre y
  // el código que la esperaba (p.ej. un location.reload() tras guardar)
  // no llegaba a ejecutarse nunca, sin ningún aviso. Ahora se resuelve
  // igual que si se hubiera pulsado el botón correspondiente.
  if(typeof pendingConfirmModalResolve !== 'undefined' && pendingConfirmModalResolve) return cancelConfirmModal();
  if(typeof pendingAlertModalResolve !== 'undefined' && pendingAlertModalResolve) return acceptAlertModal();
  if(typeof pendingTextPromptResolve !== 'undefined' && pendingTextPromptResolve) return cancelTextPrompt();
  closeModal();
});

/* TEXTAREA QUE CRECE CON LO ESCRITO, EN TODA LA APP (18/11, pedido del dueño tras verlo en un Android real).
   Los campos de texto largo enseñaban el tirador de redimensionar y, con texto previo, se abrían a 2 renglones y había que
   arrastrar. Ahora: sin tirador (CSS, `resize:none`) y el alto sigue al contenido, hacia abajo.
   Es DELEGADO: una escucha global de `input` + un observador del DOM para los que se pintan ya con texto (fichas, notas, modales,
   Mi Negocio…). Ninguna pantalla tiene que acordarse de nada. `data-gg-fijo` en un textarea lo excluye.
   · Un textarea OCULTO (pestaña o acordeón cerrado) mide 0: no se toca, y el ResizeObserver lo ajusta cuando aparece o cambia de ancho.
   · Al encoger se pasa por `height:auto`, lo que acorta la página un instante y mueve el scroll: se guarda y se restaura. */
function ggAutoAltoTextarea(ta){
  if(!ta || ta.tagName !== 'TEXTAREA' || ta.hasAttribute('data-gg-fijo')) return;
  if(!ta.isConnected || (!ta.offsetParent && getComputedStyle(ta).position !== 'fixed')) return;
  const guardados = [];
  for(let p = ta.parentElement; p; p = p.parentElement) if(p.scrollTop > 0) guardados.push([p, p.scrollTop]);
  const cs = getComputedStyle(ta);
  ta.style.height = 'auto';
  const borde = (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
  const relleno = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
  const alto = cs.boxSizing === 'border-box' ? ta.scrollHeight + borde : ta.scrollHeight - relleno;
  // Tope del 70 % de la pantalla: un texto pegado enorme no puede empujar el resto fuera; a partir de ahí, scroll propio.
  const tope = Math.max(240, Math.round(window.innerHeight * 0.7));
  ta.style.height = Math.min(Math.max(alto, 0), tope) + 'px';
  ta.style.overflowY = alto > tope ? 'auto' : 'hidden';
  guardados.forEach(([p, y]) => { if(p.scrollTop !== y) p.scrollTop = y; });
}
(function ggAutoAltoInstalar(){
  if(typeof document === 'undefined' || window.__ggAutoAlto) return;
  window.__ggAutoAlto = true;
  const vistos = new WeakSet();
  const anchos = new WeakMap();
  const pendientes = new Set();
  let programado = false;
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(entradas => {
    entradas.forEach(e => {
      const w = Math.round(e.contentRect.width);
      if(anchos.get(e.target) !== w){ anchos.set(e.target, w); ggAutoAltoTextarea(e.target); }
    });
  }) : null;
  const vaciar = () => { programado = false; const lista = [...pendientes]; pendientes.clear(); lista.forEach(ta => { ggAutoAltoTextarea(ta); }); };
  const apuntar = ta => {
    if(!vistos.has(ta)){ vistos.add(ta); if(ro) ro.observe(ta); }
    pendientes.add(ta);
    if(!programado){ programado = true; requestAnimationFrame(vaciar); }
  };
  document.addEventListener('input', e => { if(e.target && e.target.tagName === 'TEXTAREA') ggAutoAltoTextarea(e.target); }, true);
  const revisar = nodo => {
    if(!nodo || nodo.nodeType !== 1) return;
    if(nodo.tagName === 'TEXTAREA') apuntar(nodo);
    else if(nodo.querySelectorAll) nodo.querySelectorAll('textarea').forEach(apuntar);
  };
  const arrancar = () => {
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(revisar))).observe(document.body, {childList:true, subtree:true});
    document.querySelectorAll('textarea').forEach(apuntar);
    if(document.fonts && document.fonts.ready) document.fonts.ready.then(() => document.querySelectorAll('textarea').forEach(apuntar));
  };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
})();

