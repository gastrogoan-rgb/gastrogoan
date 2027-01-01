#!/usr/bin/env bash
# Toda la batería, EN PARALELO. Las cuatro pruebas grandes son
# independientes entre sí, así que encadenarlas solo servía para esperar:
# unos 20 minutos en serie contra el tiempo de la más lenta en paralelo.
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$RAIZ"
SALIDA="${TMPDIR:-/tmp}/gg_bateria"
# 18/12: pruebas con fechas de 2026 escritas a mano (IS, serie de facturas, bajas, copias…): se FIJA su reloj (página y Node) para que den lo mismo en cualquier año. Sin esto ~25 fallarían el 1/1/2027.
PIN="env GG_FECHA=2026-12-18T12:00 GG_FECHA_NODE=1 NODE_OPTIONS=--import=./test/_reloj.mjs"

# Cuántas pruebas a la vez. Cada una levanta un Chromium con la app entera
# dentro, así que pasarse no acelera nada: hace que se peleen por la memoria y
# empiecen a caducar navegaciones. Se puede subir en una máquina más grande:
#   GG_TANDA=12 bash test/todo.sh
TANDA="${GG_TANDA:-6}"
lanzar(){  # espera a que haya hueco antes de arrancar la siguiente
  while [ "$(jobs -rp | wc -l)" -ge "$TANDA" ]; do sleep 1; done
}
rm -rf "$SALIDA"; mkdir -p "$SALIDA"
# 25/12: dos pruebas escribían en el mismo «calendario.txt» y la segunda podía tapar un fallo de la primera. Cada una, su archivo.
REPES="$(grep '^lanzar;' "${BASH_SOURCE[0]}" | grep -oE '\$SALIDA/[^"]+' | sort | uniq -d)"
[ -z "$REPES" ] || { echo "❌ dos pruebas escriben en el mismo archivo de resultados: $REPES"; exit 1; }

limpiar(){ [ -n "${PID_WEB:-}" ] && kill "$PID_WEB" 2>/dev/null; }
trap limpiar EXIT

# 1. Sintaxis: instantáneo, y si falla no merece la pena seguir.
for f in js/*.js; do
  node -c "$f" || { echo "❌ sintaxis en $f"; exit 1; }
done
echo "✅ sintaxis (todos los ficheros)"

# 2. Servidor para las pruebas de navegador
( python3 -m http.server 8950 >/dev/null 2>&1 ) & PID_WEB=$!
sleep 2

# 2b. El fixture de datos de test/movil.mjs y video/grabar-recorrido.mjs
# (dist/ggburger.json) no lo genera build.sh ni está versionado — hasta
# el 16/09 vivía solo en el disco de este contenedor, así que un checkout
# limpio (como el de GitHub Actions) nunca lo tenía y test/movil.mjs
# reventaba con un 404 al pedirlo. Se genera aquí, ANTES de la batería
# paralela, reutilizando la siembra real (ver demo/generar-ggburger-json.mjs).
node demo/generar-ggburger-json.mjs || { echo "❌ no se pudo generar dist/ggburger.json"; exit 1; }

# 3. Las cuatro grandes, a la vez
lanzar; node test/smoke.test.mjs           > "$SALIDA/smoke.txt"   2>&1 & P1=$!
lanzar; node test/audit-active.mjs         > "$SALIDA/sync.txt"    2>&1 & P2=$!
lanzar; node test/click-audit.mjs          > "$SALIDA/botones.txt" 2>&1 & P3=$!
lanzar; node test/visual-audit.mjs         > "$SALIDA/visual.txt"  2>&1 & P4=$!
lanzar; node test/visual-defectos.mjs      > "$SALIDA/defectos.txt" 2>&1 & P5=$!
lanzar; node test/contraste.mjs            > "$SALIDA/contraste.txt" 2>&1 & P6=$!
lanzar; node test/publica-visual.mjs       > "$SALIDA/publica.txt"  2>&1 & P7=$!
lanzar; node test/extremos.mjs             > "$SALIDA/extremos.txt" 2>&1 & P8=$!
lanzar; node test/recorridos.mjs           > "$SALIDA/recorridos.txt" 2>&1 & P9=$!
lanzar; node test/pestanas.mjs             > "$SALIDA/pestanas.txt"  2>&1 & P10=$!
lanzar; node test/acceso-alta.mjs          > "$SALIDA/acceso.txt"    2>&1 & P11=$!
lanzar; node test/idiomas.mjs              > "$SALIDA/idiomas.txt"   2>&1 & P12=$!
lanzar; node test/transversales.mjs        > "$SALIDA/transv.txt"    2>&1 & P13=$!
lanzar; node test/modales.mjs              > "$SALIDA/modales.txt"   2>&1 & P14=$!
lanzar; node test/pantallas-vacias.mjs     > "$SALIDA/vacias.txt"    2>&1 & P15=$!
lanzar; node test/publica-volumen.mjs      > "$SALIDA/volumen.txt"   2>&1 & P16=$!
lanzar; node test/formularios.mjs          > "$SALIDA/formularios.txt" 2>&1 & P17=$!
lanzar; node test/errores.mjs             > "$SALIDA/errores.txt"     2>&1 & P18=$!
lanzar; node test/bebidas.mjs             > "$SALIDA/bebidas.txt"     2>&1 & P19=$!
lanzar; node test/idr.mjs                 > "$SALIDA/idr.txt"         2>&1 & P20=$!
lanzar; node test/alergenos.mjs           > "$SALIDA/alergenos.txt"   2>&1 & P21=$!
lanzar; node test/i18n-paridad.mjs        > "$SALIDA/i18n.txt"        2>&1 & P22=$!
lanzar; node test/estatico.mjs            > "$SALIDA/estatico.txt"    2>&1 & P23=$!
lanzar; node test/modales-todas.mjs        > "$SALIDA/modtodas.txt"    2>&1 & P24=$!
lanzar; node test/dinero.mjs               > "$SALIDA/dinero.txt"      2>&1 & P25=$!
lanzar; node test/sin-salida.mjs           > "$SALIDA/sinsalida.txt"   2>&1 & P26=$!
lanzar; node test/cuentas.mjs              > "$SALIDA/cuentas.txt"     2>&1 & P27=$!
lanzar; node test/version.mjs              > "$SALIDA/version.txt"     2>&1 & P28=$!
lanzar; node test/escala.mjs               > "$SALIDA/escala.txt"      2>&1 & P29=$!
lanzar; node test/enlaces-publicos.mjs     > "$SALIDA/enlaces.txt"     2>&1 & P30=$!
lanzar; node test/generador.mjs            > "$SALIDA/generador.txt"   2>&1 & P31=$!
lanzar; node test/demo.mjs                 > "$SALIDA/demo.txt"       2>&1 & P32=$!
lanzar; node test/visual-real.mjs          > "$SALIDA/visualreal.txt" 2>&1 & P33=$!
lanzar; node test/traducciones.mjs         > "$SALIDA/traduce.txt"    2>&1 & P34=$!
lanzar; node test/permisos.mjs             > "$SALIDA/permisos.txt"   2>&1 & P35=$!
lanzar; node test/apple.mjs                > "$SALIDA/apple.txt"      2>&1 & P36=$!
lanzar; node test/puesta.mjs               > "$SALIDA/puesta.txt"     2>&1 & P37=$!
lanzar; node test/categorias.mjs           > "$SALIDA/categorias.txt" 2>&1 & P38=$!
lanzar; node test/reglas.mjs               > "$SALIDA/reglas.txt" 2>&1 & P39=$!
lanzar; node test/fallos.mjs               > "$SALIDA/fallos.txt" 2>&1 & P40=$!
lanzar; node test/idr-ficha.mjs            > "$SALIDA/idrficha.txt" 2>&1 & P41=$!
lanzar; node test/conexiones.mjs           > "$SALIDA/conexiones.txt" 2>&1 & P42=$!
lanzar; node test/categorias-ingrediente-seed.mjs > "$SALIDA/catingseed.txt" 2>&1 & P43=$!
lanzar; node test/limpieza-ux.mjs           > "$SALIDA/limpiezaux.txt" 2>&1 & P44=$!
lanzar; node test/email-reservas.mjs        > "$SALIDA/emailreservas.txt" 2>&1 & P45=$!
lanzar; node test/calendario-reservas.mjs   > "$SALIDA/calendario-reservas.txt" 2>&1 & P46=$!
lanzar; node test/carrera-sync-carta.mjs    > "$SALIDA/carrerasync.txt" 2>&1 & P49=$!
lanzar; node test/carrera-sync-employees.mjs > "$SALIDA/carrerasyncemp.txt" 2>&1 & P50=$!
lanzar; node test/carrera-sync-dinero.mjs    > "$SALIDA/carrerasyncdinero.txt" 2>&1 & P51=$!
lanzar; node test/horario-fijo.mjs           > "$SALIDA/horariofijo.txt" 2>&1 & P52=$!
lanzar; node test/confirmacion-pedido-reserva.mjs > "$SALIDA/confirmacion.txt" 2>&1 & P47=$!
lanzar; node test/aviso-cambio-reserva.mjs  > "$SALIDA/avisocambio.txt" 2>&1 & P48=$!
lanzar; node test/pedido-solicitud.mjs      > "$SALIDA/pedidosolicitud.txt" 2>&1 & P53=$!
lanzar; node test/aviso-cancelar-pedido.mjs > "$SALIDA/avisocancelarpedido.txt" 2>&1 & P54=$!
lanzar; node test/separacion-areas-personal.mjs > "$SALIDA/separacionareas.txt" 2>&1 & P55=$!
lanzar; node test/stock-empleados.mjs > "$SALIDA/stockempleados.txt" 2>&1 & P56=$!
lanzar; node test/cocina-paso-atras.mjs > "$SALIDA/cocinapasoatras.txt" 2>&1 & P57=$!
lanzar; node test/menu-header-comanda.mjs > "$SALIDA/menuheader.txt" 2>&1 & P58=$!
lanzar; node test/editar-modificadores.mjs > "$SALIDA/editarmods.txt" 2>&1 & P59=$!
lanzar; node test/menu-carta-header-cocina.mjs > "$SALIDA/menucartacocina.txt" 2>&1 & P60=$!
lanzar; node test/sala-cabecera-mesa.mjs > "$SALIDA/salacabecera.txt" 2>&1 & P61=$!
lanzar; node test/codigo-negocio-recordado.mjs > "$SALIDA/codigorecordado.txt" 2>&1 & P62=$!
lanzar; node test/distribucion-volver-equipo.mjs > "$SALIDA/distvolver.txt" 2>&1 & P63=$!
lanzar; node test/ge-ventas-propinas-tipo.mjs > "$SALIDA/geventastipo.txt" 2>&1 & P65=$!
lanzar; node test/ge-fijos-irpf.mjs > "$SALIDA/gefijosirpf.txt" 2>&1 & P66=$!
lanzar; node test/ge-tesoreria-irpf.mjs > "$SALIDA/geteirpf.txt" 2>&1 & P67=$!
lanzar; node test/ge-variables.mjs > "$SALIDA/gevariables.txt" 2>&1 & P68=$!
lanzar; node test/ge-cdr-unificado.mjs > "$SALIDA/gecdrunif.txt" 2>&1 & P69=$!
lanzar; node test/ge-cdr-afinado.mjs > "$SALIDA/gecdrafinado.txt" 2>&1 & P70=$!
lanzar; node test/ge-tesoreria-fixes.mjs > "$SALIDA/getefixes.txt" 2>&1 & P71=$!
lanzar; node test/ge-tesoreria-revision.mjs > "$SALIDA/geterevision.txt" 2>&1 & P72=$!
lanzar; node test/ge-tab-persiste-sync.mjs > "$SALIDA/getabsync.txt" 2>&1 & P73=$!
lanzar; node test/ge-export-gestor-global.mjs > "$SALIDA/geexportglobal.txt" 2>&1 & P74=$!
lanzar; node test/escandallo-pvp-delivery.mjs > "$SALIDA/escpvpdelivery.txt" 2>&1 & P75=$!
lanzar; node test/tabs-scroll-fade.mjs > "$SALIDA/tabsscrollfade.txt" 2>&1 & P76=$!
lanzar; node test/auditoria-general-11-09.mjs > "$SALIDA/auditoriageneral.txt" 2>&1 & P77=$!
lanzar; $PIN node test/revision-12-09.mjs > "$SALIDA/revision1209.txt" 2>&1 & P78=$!
lanzar; node test/inmutabilidad-registros.mjs > "$SALIDA/inmutable.txt" 2>&1 & P79=$!
lanzar; node test/repaso-video-12-09.mjs > "$SALIDA/repasovideo.txt" 2>&1 & P80=$!
lanzar; node test/cancelaciones-permiso.mjs > "$SALIDA/cancelperm.txt" 2>&1 & P81=$!
lanzar; node test/caos-cocina.mjs > "$SALIDA/caoscocina.txt" 2>&1 & P82=$!
lanzar; node test/cdr-periodo.mjs > "$SALIDA/cdrperiodo.txt" 2>&1 & P83=$!
lanzar; node test/cliente-en-riesgo.mjs > "$SALIDA/clienteriesgo.txt" 2>&1 & P84=$!
lanzar; node test/movil.mjs > "$SALIDA/movil.txt" 2>&1 & P85=$!
lanzar; node test/endurecido-publico.mjs > "$SALIDA/endurecido.txt" 2>&1 & P86=$!
lanzar; node test/vales-cocina.mjs > "$SALIDA/vales-cocina.txt" 2>&1 & P121=$!
lanzar; node test/oferta.mjs > "$SALIDA/oferta.txt" 2>&1 & P122=$!
lanzar; node test/iconos-comida.mjs > "$SALIDA/iconos-comida.txt" 2>&1 & P123=$!
lanzar; node test/ia-proveedores.mjs > "$SALIDA/ia-proveedores.txt" 2>&1 & P124=$!
lanzar; node test/subpantallas.mjs > "$SALIDA/subpantallas.txt" 2>&1 & P125=$!
lanzar; node test/proveedores.mjs > "$SALIDA/proveedores.txt" 2>&1 & P126=$!
lanzar; node test/megalista.mjs > "$SALIDA/megalista.txt" 2>&1 & P127=$!
lanzar; node test/plegables.mjs > "$SALIDA/plegables.txt" 2>&1 & P128=$!
lanzar; node test/menu-acciones.mjs > "$SALIDA/menu-acciones.txt" 2>&1 & P129=$!
lanzar; node test/escandallo.mjs > "$SALIDA/escandallo.txt" 2>&1 & P130=$!
lanzar; node test/fichas.mjs > "$SALIDA/fichas.txt" 2>&1 & P131=$!
lanzar; node test/pedidos.mjs > "$SALIDA/pedidos.txt" 2>&1 & P132=$!
lanzar; node test/cambios-precio.mjs > "$SALIDA/cambios-precio.txt" 2>&1 & P133=$!
lanzar; node test/stock.mjs > "$SALIDA/stock.txt" 2>&1 & P134=$!
lanzar; node test/solicitud-saneada.mjs > "$SALIDA/solicitud-saneada.txt" 2>&1 & PSANEA=$!
lanzar; node test/web-publica-saneada.mjs > "$SALIDA/web-publica-saneada.txt" 2>&1 & PSANEW=$!
lanzar; node test/guardado-fiable.mjs > "$SALIDA/guardado-fiable.txt" 2>&1 & PGUARF=$!
lanzar; node test/aviso-nube.mjs > "$SALIDA/aviso-nube.txt" 2>&1 & PAVNUB=$!
lanzar; node test/cierre-dia-anterior.mjs > "$SALIDA/cierre-dia-anterior.txt" 2>&1 & PCDIA=$!
lanzar; node test/cierre-cuenta-dividida.mjs > "$SALIDA/cierre-cuenta-dividida.txt" 2>&1 & PCSPL=$!
lanzar; node test/dinero-tanda2.mjs > "$SALIDA/dinero-tanda2.txt" 2>&1 & PDT2=$!
lanzar; $PIN node test/empleado-baja.mjs > "$SALIDA/empleado-baja.txt" 2>&1 & PCBAJA=$!
lanzar; node test/negocios-sin-duplicar.mjs > "$SALIDA/negocios-sin-duplicar.txt" 2>&1 & PCDUP=$!
lanzar; node test/pedidos-verifactu-robustez.mjs > "$SALIDA/pedidos-verifactu-robustez.txt" 2>&1 & PCROB=$!
lanzar; node test/acceso-fase1.mjs > "$SALIDA/acceso-fase1.txt" 2>&1 & PCAF1=$!
lanzar; node test/medir-listas.mjs > "$SALIDA/medir-listas.txt" 2>&1 & PCML=$!
lanzar; node test/nodos-sin-regla.mjs > "$SALIDA/nodos-sin-regla.txt" 2>&1 & PCNSR=$!
lanzar; node test/pago-mixto-exacto.mjs > "$SALIDA/pago-mixto-exacto.txt" 2>&1 & PCPMX=$!
lanzar; node test/iva-por-ticket.mjs > "$SALIDA/iva-por-ticket.txt" 2>&1 & PCIVT=$!
lanzar; $PIN node test/copia-nube-diaria.mjs > "$SALIDA/copia-nube-diaria.txt" 2>&1 & PCCND=$!
lanzar; node test/ticket-complemento.mjs > "$SALIDA/ticket-complemento.txt" 2>&1 & PCTCO=$!
lanzar; node test/plataforma-admin.mjs > "$SALIDA/plataforma-admin.txt" 2>&1 & PCPLA=$!
lanzar; node test/plataforma-limpieza.mjs > "$SALIDA/plataforma-limpieza.txt" 2>&1 & PCLIMP=$!
lanzar; node test/plan360-xss.mjs > "$SALIDA/plan360-xss.txt" 2>&1 & PCP3XSS=$!
lanzar; node test/espejo-appvista.mjs > "$SALIDA/espejo-appvista.txt" 2>&1 & PEAV=$!
lanzar; node test/web-cache-plataforma.mjs > "$SALIDA/web-cache-plataforma.txt" 2>&1 & PWCP=$!
lanzar; node test/cuenta-por-comensal.mjs > "$SALIDA/cuenta-por-comensal.txt" 2>&1 & PCPC=$!
lanzar; node test/fechas-locales.mjs > "$SALIDA/fechas-locales.txt" 2>&1 & PFLOC=$!
lanzar; node test/datos-no-se-pierden.mjs > "$SALIDA/datos-no-se-pierden.txt" 2>&1 & PDNSP=$!
lanzar; node test/cierre-mes-fecha.mjs > "$SALIDA/cierre-mes-fecha.txt" 2>&1 & PCMF=$!
lanzar; node test/reclamar-propiedad.mjs > "$SALIDA/reclamar-propiedad.txt" 2>&1 & PRECP=$!
lanzar; node test/identidad-negocio.mjs > "$SALIDA/identidad-negocio.txt" 2>&1 & PIDNEG=$!
lanzar; node test/sin-escribir-en-plataforma.mjs > "$SALIDA/sin-plataforma.txt" 2>&1 & PIDSINPLAT=$!
lanzar; node test/precio-escandallo-tpv.mjs > "$SALIDA/precio-escandallo-tpv.txt" 2>&1 & PPETPV=$!
lanzar; node test/pago-dos-tablets.mjs > "$SALIDA/pago-dos-tablets.txt" 2>&1 & PPDT=$!
lanzar; node test/vales-dos-aparatos.mjs > "$SALIDA/vales-dos-aparatos.txt" 2>&1 & PVDA=$!
lanzar; node test/senal-devolver.mjs > "$SALIDA/senal-devolver.txt" 2>&1 & PSDEV=$!
lanzar; node test/senal-caduca.mjs > "$SALIDA/senal-caduca.txt" 2>&1 & PSCAD=$!
lanzar; node test/stock-produccion-mermas.mjs > "$SALIDA/stock-produccion-mermas.txt" 2>&1 & PSTPM=$!
lanzar; node test/extras-novedades.mjs > "$SALIDA/extras-novedades.txt" 2>&1 & PEXNO=$!
lanzar; node test/anular-linea-pagada.mjs > "$SALIDA/anular-linea-pagada.txt" 2>&1 & PALP=$!
lanzar; node test/cifrado-aparte.mjs > "$SALIDA/cifrado-aparte.txt" 2>&1 & PCIFA=$!
lanzar; node test/huella-enlace.mjs > "$SALIDA/huella-enlace.txt" 2>&1 & PHUE=$!
lanzar; node test/reglas-propuesta.mjs > "$SALIDA/reglas-propuesta.txt" 2>&1 & PRPR=$!
lanzar; node test/qr-antiguo-cerrado.mjs > "$SALIDA/qr-antiguo-cerrado.txt" 2>&1 & PQRA=$!
lanzar; node test/generador-enlace.mjs > "$SALIDA/generador-enlace.txt" 2>&1 & PGEN=$!
lanzar; node test/puesta-fiscal-auto.mjs > "$SALIDA/puesta-fiscal-auto.txt" 2>&1 & PPFA=$!
lanzar; node test/nombre-negocio-otro-aparato.mjs > "$SALIDA/nombre-negocio-otro-aparato.txt" 2>&1 & PNNOA=$!
lanzar; node test/pin-empleado-confirma.mjs > "$SALIDA/pin-empleado-confirma.txt" 2>&1 & PPEC=$!
lanzar; node test/oyentes-sin-duplicar.mjs > "$SALIDA/oyentes-sin-duplicar.txt" 2>&1 & POSD=$!
lanzar; node test/oyente-solicitudes-reenganche.mjs > "$SALIDA/oyente-solicitudes-reenganche.txt" 2>&1 & POSR=$!
lanzar; node test/cierre-candado.mjs > "$SALIDA/cierre-candado.txt" 2>&1 & PCCA=$!
lanzar; node test/lectura-local-fallida.mjs > "$SALIDA/lectura-local-fallida.txt" 2>&1 & PLLF=$!
lanzar; node test/historiales-fusion.mjs > "$SALIDA/historiales-fusion.txt" 2>&1 & PHFU=$!
lanzar; node test/business-arranque-tres-bandas.mjs > "$SALIDA/business-arranque-tres-bandas.txt" 2>&1 & PBAT=$!
lanzar; node test/selector-sin-fantasma.mjs > "$SALIDA/selector-sin-fantasma.txt" 2>&1 & PSSF=$!
lanzar; node test/sync-tanda3.mjs > "$SALIDA/sync-tanda3.txt" 2>&1 & PST3=$!
lanzar; node test/descartes-sync.mjs > "$SALIDA/descartes-sync.txt" 2>&1 & PDESC=$!
lanzar; node test/catalogo-sin-repetidos.mjs > "$SALIDA/catalogo-sin-repetidos.txt" 2>&1 & PCSR=$!
lanzar; node test/recibo-domiciliado.mjs > "$SALIDA/recibo-domiciliado.txt" 2>&1 & PRDOM=$!
lanzar; node test/failover-dns.mjs > "$SALIDA/failover-dns.txt" 2>&1 & PFOV=$!
lanzar; node test/aviso-recibos.mjs > "$SALIDA/aviso-recibos.txt" 2>&1 & PARE=$!
lanzar; node test/objetivos.mjs > "$SALIDA/objetivos.txt" 2>&1 & POBJ=$!
lanzar; node test/importes.mjs > "$SALIDA/importes.txt" 2>&1 & PIMPT=$!
lanzar; node test/dos-cargas.mjs > "$SALIDA/dos-cargas.txt" 2>&1 & PDOSC=$!
lanzar; node test/personal.mjs > "$SALIDA/personal.txt" 2>&1 & P135=$!
lanzar; node test/mi-puesto.mjs > "$SALIDA/mipuesto.txt" 2>&1 & P136=$!
lanzar; node test/calendario.mjs > "$SALIDA/calendario.txt" 2>&1 & P137=$!
lanzar; node test/limpieza.mjs > "$SALIDA/limpieza-nueva.txt" 2>&1 & P138=$!
lanzar; node test/idr-sala.mjs > "$SALIDA/idr-sala.txt" 2>&1 & P139=$!
lanzar; node test/sala-adaptada.mjs > "$SALIDA/sala-adaptada.txt" 2>&1 & P140=$!
lanzar; node test/promocion.mjs > "$SALIDA/promocion.txt" 2>&1 & P141=$!
lanzar; $PIN node test/novedades.mjs > "$SALIDA/novedades.txt" 2>&1 & P142=$!
lanzar; $PIN node test/clientes.mjs > "$SALIDA/clientes.txt" 2>&1 & P143=$!
lanzar; node test/reservas.mjs > "$SALIDA/reservas.txt" 2>&1 & P144=$!
lanzar; node test/tpv.mjs > "$SALIDA/tpv.txt" 2>&1 & P145=$!
lanzar; node test/manual.mjs > "$SALIDA/manual.txt" 2>&1 & P146=$!
lanzar; node test/mi-negocio-2.mjs > "$SALIDA/minegocio2.txt" 2>&1 & P147=$!
lanzar; node test/panel.mjs > "$SALIDA/panel.txt" 2>&1 & P148=$!
lanzar; node test/economia-ventas.mjs > "$SALIDA/economiaventas.txt" 2>&1 & P149=$!
lanzar; node test/economia-fijos.mjs > "$SALIDA/economiafijos.txt" 2>&1 & P150=$!
lanzar; node test/economia-variables.mjs > "$SALIDA/economiavariables.txt" 2>&1 & P151=$!
lanzar; $PIN node test/economia-tesoreria.mjs > "$SALIDA/economiatesoreria.txt" 2>&1 & P152=$!
lanzar; node test/economia-equilibrio.mjs > "$SALIDA/economiaequilibrio.txt" 2>&1 & P153=$!
lanzar; node test/economia-inversiones.mjs > "$SALIDA/economiainversiones.txt" 2>&1 & P154=$!
lanzar; $PIN node test/economia-resultados.mjs > "$SALIDA/economiaresultados.txt" 2>&1 & P155=$!
lanzar; $PIN node test/fiscal-independiente.mjs > "$SALIDA/fiscalindependiente.txt" 2>&1 & P156=$!
lanzar; node test/fiscal-fijado.mjs > "$SALIDA/fiscalfijado.txt" 2>&1 & P157=$!
lanzar; node test/fiscal-motor.mjs > "$SALIDA/fiscalmotor.txt" 2>&1 & P158=$!
lanzar; node test/beneficio-caja.mjs > "$SALIDA/beneficiocaja.txt" 2>&1 & P159=$!
lanzar; node test/web-publica-pasos.mjs > "$SALIDA/webpublicapasos.txt" 2>&1 & P160=$!
lanzar; node test/descripcion-plato.mjs > "$SALIDA/descripcionplato.txt" 2>&1 & P161=$!
lanzar; node test/claves-sin-traducir.mjs > "$SALIDA/clavessintraducir.txt" 2>&1 & P162=$!
lanzar; node test/movil-lectura.mjs > "$SALIDA/movillectura.txt" 2>&1 & P163=$!
lanzar; node test/acceso-caducado.mjs > "$SALIDA/accesocaducado.txt" 2>&1 & P164=$!
lanzar; node test/comandas-cocina.mjs > "$SALIDA/comandascocina.txt" 2>&1 & P165=$!
lanzar; node test/envio-gastos.mjs > "$SALIDA/enviogastos.txt" 2>&1 & P166=$!
lanzar; node test/oferta-importar.mjs > "$SALIDA/ofertaimportar.txt" 2>&1 & P167=$!
lanzar; node test/tpv-comanda.mjs > "$SALIDA/tpvcomanda.txt" 2>&1 & P168=$!
lanzar; node test/tpv-mesas-cobros.mjs > "$SALIDA/tpvmesascobros.txt" 2>&1 & P169=$!
lanzar; node test/tpv-delivery.mjs > "$SALIDA/tpvdelivery.txt" 2>&1 & P170=$!
lanzar; node test/tpv-impresion.mjs > "$SALIDA/tpvimpresion.txt" 2>&1 & P171=$!
lanzar; node test/tpv-vale.mjs > "$SALIDA/tpvvale.txt" 2>&1 & P172=$!
lanzar; node test/reservas-ajustes.mjs > "$SALIDA/reservasajustes.txt" 2>&1 & P173=$!
lanzar; $PIN node test/clientes-filtros.mjs > "$SALIDA/clientesfiltros.txt" 2>&1 & P174=$!
lanzar; node test/mi-negocio-ronda.mjs > "$SALIDA/minegociorona.txt" 2>&1 & P175=$!
lanzar; node test/atras.mjs > "$SALIDA/atras.txt" 2>&1 & P176=$!
lanzar; node test/atras-hojas.mjs > "$SALIDA/atrashojas.txt" 2>&1 & PATRH=$!
lanzar; node test/atras-paneles.mjs > "$SALIDA/atraspaneles.txt" 2>&1 & PATRP=$!
lanzar; node test/ajustes-por-aparato.mjs > "$SALIDA/ajustesaparato.txt" 2>&1 & PAJAP=$!
lanzar; node test/novedades-fecha.mjs > "$SALIDA/novedadesfecha.txt" 2>&1 & PNOVF=$!
lanzar; node test/plan360-programa-base.mjs > "$SALIDA/plan360prog.txt" 2>&1 & PP360B=$!
lanzar; node test/frases-dia.mjs > "$SALIDA/frasesdia.txt" 2>&1 & PFRDIA=$!
lanzar; node test/panel-v2.mjs > "$SALIDA/panelv2.txt" 2>&1 & P177=$!
lanzar; node test/chat-ayuda.mjs > "$SALIDA/chatayuda.txt" 2>&1 & P178=$!
lanzar; node test/gestion-scroll.mjs > "$SALIDA/gestionscroll.txt" 2>&1 & P179=$!
lanzar; $PIN node test/ge-prevision-caja.mjs > "$SALIDA/previsioncaja.txt" 2>&1 & P180=$!
lanzar; node test/chat-avisos.mjs > "$SALIDA/chatavisos.txt" 2>&1 & P181=$!
lanzar; node test/avisos-campana.mjs > "$SALIDA/avisoscampana.txt" 2>&1 & P182=$!
lanzar; node test/avisos-destinos.mjs > "$SALIDA/avisosdestinos.txt" 2>&1 & PAVDES=$!
lanzar; node test/promo-nxm.mjs > "$SALIDA/promonxm.txt" 2>&1 & PNXM=$!
lanzar; node test/promo-nxm-web.mjs > "$SALIDA/promonxmweb.txt" 2>&1 & PNXMW=$!
lanzar; node test/promo-combo.mjs > "$SALIDA/promocombo.txt" 2>&1 & PCMB=$!
lanzar; node test/distribucion-produccion.mjs > "$SALIDA/distprod.txt" 2>&1 & PDPR=$!
lanzar; node test/revision-cobros-reservas.mjs > "$SALIDA/revcobros.txt" 2>&1 & PRCR=$!
lanzar; node test/copias-viejas.mjs > "$SALIDA/copiasviejas.txt" 2>&1 & PCVJ=$!
lanzar; node test/revision-sala.mjs > "$SALIDA/revsala.txt" 2>&1 & PRSA=$!
lanzar; node test/revision-gestion.mjs > "$SALIDA/revgestion.txt" 2>&1 & PRGE=$!
lanzar; node test/fiscal-fuentes-oficiales.mjs > "$SALIDA/fiscalfuentes.txt" 2>&1 & PFFO=$!
lanzar; node test/web-ocio-y-plan-firebase.mjs > "$SALIDA/webocio.txt" 2>&1 & PWOP=$!
lanzar; node test/web-saturacion-cache.mjs > "$SALIDA/websatcache.txt" 2>&1 & PWSC=$!
lanzar; node test/parpadeo.mjs > "$SALIDA/parpadeo.txt" 2>&1 & PPARP=$!
lanzar; node test/instalar.mjs > "$SALIDA/instalar.txt" 2>&1 & PINST=$!
lanzar; node test/mesa-ajustada.mjs > "$SALIDA/mesaajustada.txt" 2>&1 & PMAJ=$!
lanzar; node test/juntar-mesas.mjs > "$SALIDA/juntarmesas.txt" 2>&1 & PJMS=$!
lanzar; node test/avisos-empleado.mjs > "$SALIDA/avisosempleado.txt" 2>&1 & P183=$!
lanzar; node test/acceso-empleado-codigo.mjs > "$SALIDA/accempcodigo.txt" 2>&1 & P184=$!
lanzar; node test/sync-negocios.mjs > "$SALIDA/syncnegocios.txt" 2>&1 & P185=$!
lanzar; node test/economia-real.mjs > "$SALIDA/economiareal.txt" 2>&1 & P186=$!
lanzar; node test/reglas-asistente.mjs > "$SALIDA/reglasasistente.txt" 2>&1 & P187=$!
lanzar; node test/alta-generador.mjs > "$SALIDA/altagenerador.txt" 2>&1 & P188=$!
lanzar; node test/csp.mjs > "$SALIDA/csp.txt" 2>&1 & PSEC1=$!
lanzar; node test/web-publica-bots.mjs > "$SALIDA/webbots.txt" 2>&1 & PSEC2=$!
lanzar; node test/generador-pin.mjs > "$SALIDA/generadorpin.txt" 2>&1 & PSEC3=$!
lanzar; node test/puente-clave.mjs > "$SALIDA/puenteclave.txt" 2>&1 & PSEC4=$!
lanzar; node test/tpv-menu-pasos.mjs > "$SALIDA/tpvmenupasos.txt" 2>&1 & P189=$!
lanzar; IMPRESOS_OUT="$SALIDA/impresos" node test/impresos.mjs > "$SALIDA/impresos.txt" 2>&1 & P190=$!
lanzar; node test/qr-local.mjs > "$SALIDA/qrlocal.txt" 2>&1 & P191=$!
lanzar; node test/video-movil-paquete2.mjs > "$SALIDA/videom2.txt" 2>&1 & PVM2=$!
lanzar; node test/pendientes-agente-a.mjs > "$SALIDA/pvma.txt" 2>&1 & PVMA=$!
lanzar; node test/pendientes-movil-b.mjs > "$SALIDA/pvmb.txt" 2>&1 & PVMB=$!
lanzar; node test/contraste-movil.mjs > "$SALIDA/contrastem.txt" 2>&1 & PCOM=$!
lanzar; node test/plan360-fusion.mjs > "$SALIDA/p360fusion.txt" 2>&1 & P360F=$!
lanzar; node test/plan360-fecha.mjs > "$SALIDA/p360fecha.txt" 2>&1 & P360D=$!
lanzar; node test/plan360-panel-fusion.mjs > "$SALIDA/p360pf.txt" 2>&1 & P360P=$!
lanzar; node test/plan360-informe.mjs > "$SALIDA/p360inf.txt" 2>&1 & P360I=$!
lanzar; node test/plan360-avisos.mjs > "$SALIDA/p360av.txt" 2>&1 & P360V=$!
lanzar; node test/plan360-plan-accion.mjs > "$SALIDA/p360pa.txt" 2>&1 & P360A=$!
lanzar; node test/plan360-diagnostico.mjs > "$SALIDA/p360dg.txt" 2>&1 & P360G=$!
lanzar; node test/plan360-carta.mjs > "$SALIDA/p360ca.txt" 2>&1 & P360C=$!
lanzar; node test/plan360-auto.mjs > "$SALIDA/p360au.txt" 2>&1 & P360U=$!
lanzar; node test/plan360-enlace.mjs > "$SALIDA/p360en.txt" 2>&1 & P360E=$!
lanzar; node test/plan360-equipo.mjs > "$SALIDA/p360eq.txt" 2>&1 & P360Q=$!
lanzar; node test/plan360-acta.mjs > "$SALIDA/p360ac.txt" 2>&1 & P360T=$!
lanzar; node test/plan360-app-qa.mjs > "$SALIDA/p360qa.txt" 2>&1 & P360QA=$!
lanzar; node test/plan360-sublime-app.mjs > "$SALIDA/p360sublime.txt" 2>&1 & P360SUBL=$!
lanzar; node test/plan360-idiomas.mjs > "$SALIDA/p360idiomas.txt" 2>&1 & P360IDIO=$!
lanzar; node test/plan360-panel-auditoria.mjs > "$SALIDA/p360pau.txt" 2>&1 & P360PA=$!
lanzar; node test/pedidos-plataforma.mjs > "$SALIDA/platf.txt" 2>&1 & PPLAT=$!
lanzar; node test/plan360-servicio.mjs > "$SALIDA/p360sv.txt" 2>&1 & P360S=$!
lanzar; node test/plan360-cobros.mjs > "$SALIDA/p360co.txt" 2>&1 & P360O=$!
lanzar; node test/plan360-plantilla.mjs > "$SALIDA/p360pl.txt" 2>&1 & P360L=$!
lanzar; node test/plan360-plantilla-base.mjs > "$SALIDA/p360pb.txt" 2>&1 & P360PB=$!
lanzar; $PIN node test/plan360-panel-coach.mjs > "$SALIDA/p360pco.txt" 2>&1 & P360PCO=$!
lanzar; node test/plan360-informe-coach.mjs > "$SALIDA/p360ic.txt" 2>&1 & P360IC=$!
lanzar; node test/fotos-platos.mjs > "$SALIDA/fotopl.txt" 2>&1 & PFOTOPL=$!
lanzar; node test/tpv-nota-movil.mjs > "$SALIDA/tpvnm.txt" 2>&1 & PTPVNM=$!
lanzar; node test/inicio-acceso.mjs > "$SALIDA/inicac.txt" 2>&1 & PINICAC=$!
lanzar; node test/solicitudes-cifradas.mjs > "$SALIDA/solcif.txt" 2>&1 & PSOLCIF=$!
lanzar; node test/fiscal-pendientes.mjs > "$SALIDA/fiscalpend.txt" 2>&1 & PFISPEN=$!
lanzar; $PIN node test/fiscal-nomina-extras.mjs > "$SALIDA/fiscal-nomina-extras.txt" 2>&1 & PFNEX=$!
lanzar; node test/fiscal-111-14pagas.mjs > "$SALIDA/fiscal-111-14pagas.txt" 2>&1 & PF111=$!
lanzar; node test/premios-dos-aparatos.mjs > "$SALIDA/premios-dos-aparatos.txt" 2>&1 & PPREM=$!
lanzar; $PIN node test/fiscal-tanda4.mjs > "$SALIDA/fiscal-tanda4.txt" 2>&1 & PFT4=$!
lanzar; node test/fiscal-349-347.mjs > "$SALIDA/fiscal-349-347.txt" 2>&1 & PF349=$!
lanzar; node test/movil-oferta-cocina.mjs > "$SALIDA/movilofco.txt" 2>&1 & PMOFC=$!
lanzar; node test/cambio-contrasena.mjs > "$SALIDA/cambiocontra.txt" 2>&1 & PCAMPIN=$!
lanzar; node test/acceso-bloque1.mjs > "$SALIDA/accesob1.txt" 2>&1 & PACCB1=$!
lanzar; node test/idioma-por-aparato.mjs > "$SALIDA/idiomaap.txt" 2>&1 & PIDAP=$!
lanzar; node test/nube-prueba-real.mjs > "$SALIDA/nubereal.txt" 2>&1 & PNUBER=$!
lanzar; node test/ayuda-grandes-dudas.mjs > "$SALIDA/ayudagd.txt" 2>&1 & PAYGD=$!
lanzar; node test/chat-bloque2.mjs > "$SALIDA/chatb2.txt" 2>&1 & PCHATB2=$!
lanzar; node test/aviso-cocina-sala.mjs > "$SALIDA/avisocs.txt" 2>&1 & PAVCS=$!
lanzar; node test/kds-sin-huecos.mjs > "$SALIDA/kdssh.txt" 2>&1 & PKDSSH=$!
lanzar; node test/sincronia-global.mjs > "$SALIDA/sincronia-global.txt" 2>&1 & PSINCGLO=$!
lanzar; node test/pin-h3.mjs > "$SALIDA/pinh3.txt" 2>&1 & PPINH3=$!
lanzar; node test/tpv-scroll.mjs > "$SALIDA/tpvscroll.txt" 2>&1 & PTPVSC=$!
lanzar; node test/tpv-tomar-nota-pda.mjs > "$SALIDA/tpvpda.txt" 2>&1 & PTPVPDA=$!
lanzar; node test/tpv-historiales-mes.mjs > "$SALIDA/tpvhist.txt" 2>&1 & PTPVHIST=$!
lanzar; node test/mi-negocio-zonas-codigos.mjs > "$SALIDA/mnzonas.txt" 2>&1 & PMNZON=$!
lanzar; node test/scroll-global.mjs > "$SALIDA/scrollglob.txt" 2>&1 & PSCRG=$!
lanzar; node test/existencias.mjs > "$SALIDA/existencias.txt" 2>&1 & P192=$!
lanzar; node test/qr-mesa-stripe.mjs > "$SALIDA/qrmesastripe.txt" 2>&1 & P193=$!
lanzar; node test/ventanas-visibles.mjs > "$SALIDA/ventanasvis.txt" 2>&1 & P194=$!
lanzar; node test/panel-equilibrio.mjs > "$SALIDA/panelequil.txt" 2>&1 & P195=$!
lanzar; node test/sin-guardar.mjs > "$SALIDA/singuardar.txt" 2>&1 & P196=$!
lanzar; node test/ventanas-accesibles.mjs > "$SALIDA/ventanas-accesibles.txt" 2>&1 & PVACC=$!
lanzar; node test/web-salida.mjs > "$SALIDA/websalida.txt" 2>&1 & P197=$!
lanzar; node test/entregas.mjs > "$SALIDA/entregas.txt" 2>&1 & P198=$!
lanzar; node test/entregas-veracidad.mjs > "$SALIDA/entregasver.txt" 2>&1 & P199=$!
lanzar; node test/pase-datos.mjs            > "$SALIDA/pasedatos.txt"  2>&1 & PPASE=$!
lanzar; node test/sw-reservas.mjs > "$SALIDA/swreservas.txt" 2>&1 & P200=$!
lanzar; node test/sw-app-offline.mjs > "$SALIDA/swappoff.txt" 2>&1 & P201=$!
lanzar; node test/sw-externo.mjs > "$SALIDA/swexterno.txt" 2>&1 & PSWEXT=$!
lanzar; node test/economia-movil.mjs > "$SALIDA/economiamovil.txt" 2>&1 & P202=$!
lanzar; node test/cocina-movil-1811.mjs > "$SALIDA/cocinamovil1811.txt" 2>&1 & P203=$!
lanzar; node test/cocina-movil-1811b.mjs > "$SALIDA/cocinamovil1811b.txt" 2>&1 & P204=$!
lanzar; node test/buscadores-lupa.mjs > "$SALIDA/buscadoreslupa.txt" 2>&1 & P205=$!
lanzar; node test/cierre-plataformas.mjs > "$SALIDA/cierreplataformas.txt" 2>&1 & P206=$!
lanzar; node test/rendimiento-cobro.mjs > "$SALIDA/rendcobro.txt" 2>&1 & P207=$!
lanzar; node test/cobro-misma-mesa.mjs > "$SALIDA/cobromisma.txt" 2>&1 & P208=$!
lanzar; node test/food-cost-objetivo.mjs > "$SALIDA/fcobjetivo.txt" 2>&1 & PFCO=$!
lanzar; node test/megalista-seed-sin-duplicados.mjs > "$SALIDA/mlseed.txt" 2>&1 & PMLS=$!
lanzar; node test/alarma-no-satura.mjs > "$SALIDA/alarmanosatura.txt" 2>&1 & PALN=$!
lanzar; node test/fichajes-incidencias.mjs > "$SALIDA/fichincid.txt" 2>&1 & PFIN=$!
lanzar; node test/informes-personal.mjs > "$SALIDA/informes-personal.txt" 2>&1 & PINFP=$!
lanzar; node test/fichas-t6.mjs > "$SALIDA/fichast6.txt" 2>&1 & PFT6=$!
lanzar; node test/escandallo-ordenar.mjs > "$SALIDA/escordenar.txt" 2>&1 & PESO=$!
lanzar; node test/pedido-resumen-categorias.mjs > "$SALIDA/pedcat.txt" 2>&1 & PPCA=$!
lanzar; node test/merma-unidades.mjs > "$SALIDA/mermauni.txt" 2>&1 & PMUN=$!
lanzar; node test/nota-turno-estado.mjs > "$SALIDA/notaturno.txt" 2>&1 & PNTE=$!
lanzar; node test/limpieza-como.mjs > "$SALIDA/limpcomo.txt" 2>&1 & PLCO=$!
lanzar; node test/promo-tipos-rango.mjs > "$SALIDA/promotipos.txt" 2>&1 & PPTR=$!
lanzar; node test/clientes-segmentos.mjs > "$SALIDA/cliseg.txt" 2>&1 & PCSG=$!
lanzar; node test/tpv-doble-toque.mjs > "$SALIDA/tpvdoble.txt" 2>&1 & PTDT=$!
lanzar; node test/tpv-anulaciones-dia.mjs > "$SALIDA/tpvanuldia.txt" 2>&1 & PTAD=$!
lanzar; node test/tpv-lista-espera.mjs > "$SALIDA/tpvlistaesp.txt" 2>&1 & PTLE=$!
lanzar; node test/tpv-agotado-avisa.mjs > "$SALIDA/tpvagotado.txt" 2>&1 & PTAG=$!
lanzar; node test/tpv-mesas-avisan.mjs > "$SALIDA/tpvmesasav.txt" 2>&1 & PTMA=$!
lanzar; node test/tpv-delivery-secciones.mjs > "$SALIDA/tpvdelsec.txt" 2>&1 & PTDS=$!
lanzar; node test/listos-pantalla.mjs > "$SALIDA/listospant.txt" 2>&1 & PLPA=$!
lanzar; node test/tpv-rutas-reparto.mjs > "$SALIDA/tpvrutas.txt" 2>&1 & PTRR=$!
lanzar; bash test/emulador/topes-reglas.sh > "$SALIDA/topesreglas.txt" 2>&1 & PTOPES=$!
lanzar; node test/iconos.mjs > "$SALIDA/iconos.txt" 2>&1 & P87=$!
lanzar; node test/sw-legal.mjs > "$SALIDA/sw-legal.txt" 2>&1 & P88=$!
lanzar; node test/plan360.mjs > "$SALIDA/plan360.txt" 2>&1 & P89=$!
lanzar; node test/precios.mjs > "$SALIDA/precios.txt" 2>&1 & P90=$!
lanzar; node test/repuesto-reservas.mjs > "$SALIDA/repuesto-reservas.txt" 2>&1 & PREPR=$!
lanzar; node test/pagos-worker.mjs > "$SALIDA/pagos-worker.txt" 2>&1 & P91=$!
lanzar; node test/pagos-worker-cuenta-servicio.mjs > "$SALIDA/pagos-worker-cuenta-servicio.txt" 2>&1 & PWSA=$!
lanzar; node test/empleado-cabecera.mjs > "$SALIDA/empleado-cabecera.txt" 2>&1 & PEMPCAB=$!
lanzar; node test/pagos-app.mjs > "$SALIDA/pagos-app.txt" 2>&1 & P92=$!
lanzar; node test/reservas-mesas.mjs > "$SALIDA/reservas-mesas.txt" 2>&1 & P93=$!
lanzar; node test/modulos.mjs > "$SALIDA/modulos.txt" 2>&1 & P94=$!
lanzar; node test/facturas.mjs > "$SALIDA/facturas.txt" 2>&1 & P95=$!
lanzar; node test/dispositivo-nuevo.mjs > "$SALIDA/dispositivo-nuevo.txt" 2>&1 & P96=$!
lanzar; $PIN node test/auditoria-contable.mjs > "$SALIDA/auditoria-contable.txt" 2>&1 & P97=$!
lanzar; node test/paquete-gestor.mjs > "$SALIDA/paquete-gestor.txt" 2>&1 & P98=$!
lanzar; $PIN node test/kpis-coach.mjs > "$SALIDA/kpis-coach.txt" 2>&1 & P99=$!
lanzar; node test/plan360-fases.mjs > "$SALIDA/plan360-fases.txt" 2>&1 & P100=$!
lanzar; node test/plan360-contrato-mant.mjs > "$SALIDA/p360contratomant.txt" 2>&1 & P360CM=$!
lanzar; node test/plan360-ciclo-app.mjs > "$SALIDA/p360cicloapp.txt" 2>&1 & P360CA=$!
lanzar; node test/plan360-ciclo-panel.mjs > "$SALIDA/p360ciclopanel.txt" 2>&1 & P360CP=$!
lanzar; node test/vision-global.mjs > "$SALIDA/vision-global.txt" 2>&1 & P101=$!
lanzar; node test/impresion.mjs > "$SALIDA/impresion.txt" 2>&1 & P102=$!
lanzar; node test/leer-facturas.mjs > "$SALIDA/leer-facturas.txt" 2>&1 & P103=$!
lanzar; $PIN node test/fiscal-rapido.mjs > "$SALIDA/fiscal-rapido.txt" 2>&1 & P120=$!
lanzar; node test/qr-mesa.mjs > "$SALIDA/qr-mesa.txt" 2>&1 & P104=$!
lanzar; node test/grupo-cuentas.mjs > "$SALIDA/grupo-cuentas.txt" 2>&1 & PGRUPOA=$!
lanzar; node test/grupo-web.mjs > "$SALIDA/grupo-web.txt" 2>&1 & PGRUPOW=$!
lanzar; node test/factura-pedido.mjs > "$SALIDA/factura-pedido.txt" 2>&1 & P111=$!
lanzar; node test/preguntale.mjs > "$SALIDA/preguntale.txt" 2>&1 & P110=$!
lanzar; node test/movil-nuevas.mjs > "$SALIDA/movil-nuevas.txt" 2>&1 & P112=$!
lanzar; node test/video-movil-global.mjs > "$SALIDA/video-movil-global.txt" 2>&1 & PVM1=$!
lanzar; node test/cocina-movil.mjs > "$SALIDA/cocina-movil.txt" 2>&1 & PVM4=$!
lanzar; node test/teclado.mjs > "$SALIDA/teclado.txt" 2>&1 & PTECL=$!
lanzar; node test/dinero-azar.mjs > "$SALIDA/dinero-azar.txt" 2>&1 & PAZAR=$!
lanzar; node test/ano-nuevo.mjs > "$SALIDA/ano-nuevo.txt" 2>&1 & PANO=$!
lanzar; node test/recarga-inmediata.mjs > "$SALIDA/recarga-inmediata.txt" 2>&1 & PRECI=$!
lanzar; node test/remates-auditoria.mjs > "$SALIDA/remates-auditoria.txt" 2>&1 & PREMA=$!
lanzar; node test/tpv-unidades.mjs > "$SALIDA/tpv-unidades.txt" 2>&1 & PTPVU=$!
lanzar; node test/alergenos-todas.mjs > "$SALIDA/alergenos-todas.txt" 2>&1 & PALET=$!
lanzar; node test/reservas-clientes-fino.mjs > "$SALIDA/reservas-clientes-fino.txt" 2>&1 & PRCFI=$!
lanzar; node test/turnos-medianoche.mjs > "$SALIDA/turnos-medianoche.txt" 2>&1 & PMEDN=$!
lanzar; node test/fichajes-limpieza-fino.mjs > "$SALIDA/fichajes-limpieza-fino.txt" 2>&1 & PFICF=$!
lanzar; node test/turnos-vacaciones-fino.mjs > "$SALIDA/turnos-vacaciones-fino.txt" 2>&1 & PTVAC=$!
lanzar; node test/reparto-telefono-fino.mjs > "$SALIDA/reparto-telefono-fino.txt" 2>&1 & PRTEL=$!
lanzar; node test/escribir-con-nube.mjs > "$SALIDA/escribir-con-nube.txt" 2>&1 & PESCNU=$!
lanzar; node test/restaurar-copia.mjs > "$SALIDA/restaurar-copia.txt" 2>&1 & PRESCO=$!
lanzar; node test/mi-negocio-mesas-logo.mjs > "$SALIDA/mi-negocio-mesas-logo.txt" 2>&1 & PMNML=$!
lanzar; node test/web-pago-fallido.mjs > "$SALIDA/web-pago-fallido.txt" 2>&1 & PWPF=$!
lanzar; node test/ventas-coherentes.mjs > "$SALIDA/ventas-coherentes.txt" 2>&1 & PVCOH=$!
lanzar; node test/cocina-unidades.mjs > "$SALIDA/cocina-unidades.txt" 2>&1 & PCOCU=$!
lanzar; node test/compras-historico.mjs > "$SALIDA/compras-historico.txt" 2>&1 & PCOMH=$!
lanzar; node test/tpv-juntar-dividir.mjs > "$SALIDA/tpv-juntar-dividir.txt" 2>&1 & PTPVJ=$!
lanzar; node test/robot.mjs > "$SALIDA/robot.txt" 2>&1 & PROBO=$!
lanzar; node test/caja-movimientos.mjs > "$SALIDA/caja-movimientos.txt" 2>&1 & PCJMV=$!
lanzar; node test/pin-freno.mjs > "$SALIDA/pin-freno.txt" 2>&1 & PFREN=$!
lanzar; node test/tablas-oficiales.mjs > "$SALIDA/tablas-oficiales.txt" 2>&1 & PTABL=$!
lanzar; ANCHO=360 node test/ventanas-todas.mjs > "$SALIDA/ventanas-todas-360.txt" 2>&1 & PVT360=$!
lanzar; ANCHO=1280 node test/ventanas-todas.mjs > "$SALIDA/ventanas-todas-1280.txt" 2>&1 & PVT1280=$!

echo "→ pruebas, de $TANDA en $TANDA…"
FALLOS=0
espera(){ # pid, nombre, fichero, patrón de éxito
  # ⚠️ El patrón NO puede llevar el número de casos a pelo ("los 10 casos
  #    pasaron"): añadir un caso a una prueba hacía que la batería cantara
  #    fallo aunque los hubiera pasado TODOS. Un banco que se queja porque
  #    escribes más pruebas es un banco que enseña a ignorarlo.
  # ⚠️ Y con encontrar el patrón NO basta (25/12): varias pruebas terminan en «✅ Sin errores de JavaScript», y la línea salía aunque otro caso del
  #    mismo fichero estuviera en rojo. Así llevaba días escondido uno de Mi Negocio. Cualquier caso «❌» tumba la prueba.
  wait "$1"
  if grep -qE "$4" "$3" 2>/dev/null && ! grep -qE "^[[:space:]]*❌" "$3"; then echo "✅ $2"
  else echo "❌ $2 — ver $3"; grep -E "^[[:space:]]*❌" -A1 "$3" | head -12; tail -6 "$3"; FALLOS=1; fi
}
acepta(){ # igual que espera, pero un fallo NO tumba la batería
  # Para el único fallo que está aceptado a conciencia. Antes se toleraba
  # "de memoria": la batería salía en rojo siempre y había que acordarse de
  # que ese rojo era el bueno. Eso vale con una persona mirando; no vale
  # para una comprobación automática, donde un rojo permanente enseña a no
  # mirar ninguno. Aquí se dice cuál es y por qué, y cualquier OTRO fallo
  # sigue tumbando la tanda.
  wait "$1"
  if grep -qE "$4" "$3" 2>/dev/null; then echo "✅ $2"
  else echo "🟡 $2 — fallo ACEPTADO: $5"; fi
}
espera $P1 "cálculos (dinero, IVA, stock, recetas)" "$SALIDA/smoke.txt"   "✅ Todo OK"
espera $P2 "sincronización"                          "$SALIDA/sync.txt"    "Todas las pruebas activas"
espera $P3 "botones (275 en 31 pantallas)"           "$SALIDA/botones.txt" "Ninguno lanzó un error"
espera $P4 "responsive (6 tamaños × 25 vistas)"      "$SALIDA/visual.txt"  "Sin desbordamientos"
espera $P5 "defectos visuales (móvil/tablet/escritorio)" "$SALIDA/defectos.txt"  "nada que señalar"
espera $P6 "contraste del texto"                      "$SALIDA/contraste.txt" "contraste suficiente"
espera $P7 "web pública (3 pantallas)"                "$SALIDA/publica.txt"   "se ve bien"
espera $P8 "contenido extremo"                        "$SALIDA/extremos.txt"  "aguanta contenido largo"
espera $P9  "recorridos completos (de ingrediente a factura)" "$SALIDA/recorridos.txt" "recorridos completos pasaron"
espera $P10 "84 pestañas internas"                    "$SALIDA/pestanas.txt"  "nada que señalar"
espera $P11 "acceso y alta del negocio"               "$SALIDA/acceso.txt"    "nada que señalar"
espera $P12 "catalán e inglés"                        "$SALIDA/idiomas.txt"   "nada que señalar"
espera $P13 "cabecera, chat y ayuda"                  "$SALIDA/transv.txt"    "nada que señalar"
espera $P14 "ventanas emergentes"                     "$SALIDA/modales.txt"   "se comportan bien"
espera $P15 "pantallas vacías"                        "$SALIDA/vacias.txt"    "se comportan bien"
espera $P16 "web pública con carta grande"            "$SALIDA/volumen.txt"   "aguanta una carta grande"
espera $P17 "formularios: rellenar y guardar de verdad" "$SALIDA/formularios.txt" "casos pasaron"
espera $P18 "caminos de error (lo que debe rechazar)"    "$SALIDA/errores.txt"     "casos pasaron"
espera $P19 "fichas de bebida (sala)"                  "$SALIDA/bebidas.txt"     "casos pasaron"
espera $P20 "I+D (platos, menús y cartas)"             "$SALIDA/idr.txt"         "casos pasaron"
espera $P21 "alérgenos: de la ficha al registro APPCC"   "$SALIDA/alergenos.txt"   "casos pasaron"
espera $P22 "los tres idiomas, clave a clave"          "$SALIDA/i18n.txt"        "casos pasaron"
espera $P23 "auditoría en frío del código"              "$SALIDA/estatico.txt"    "casos pasaron"
espera $P24 "las 73 ventanas emergentes, una a una"     "$SALIDA/modtodas.txt"    "se comportan bien"
espera $P25 "el dinero, función por función"           "$SALIDA/dinero.txt"      "casos pasaron"
espera $P26 "callejones sin salida del alta"          "$SALIDA/sinsalida.txt"   "casos pasaron"
espera $P27 "aislamiento entre cuentas"                "$SALIDA/cuentas.txt"     "casos pasaron"
espera $P28 "aviso de version nueva y ahorro de trafico"  "$SALIDA/version.txt"     "casos pasaron"
espera $P29 "escala: nada crece con el numero de clientes" "$SALIDA/escala.txt"      "casos pasaron"
espera $P30 "los enlaces de la web publica (QR y nombre corto)" "$SALIDA/enlaces.txt"     "casos pasaron"
espera $P31 "el generador: emitir y ANULAR licencias"     "$SALIDA/generador.txt"   "casos pasaron"
espera $P32 "la demo (datos creibles y sin asistentes)"    "$SALIDA/demo.txt"       "casos pasaron"
acepta $P33 "visual real en PC, tablet y movil"        "$SALIDA/visualreal.txt" "Nada que señalar" \
  "los botones compactos de Comandas Cocina (91x25 px) quedan por debajo del minimo tactil. Los pidio asi el dueno el 9/09 para que no ocupen media pantalla en hora punta."
espera $P34 "traducciones (es/ca/en, 41 pantallas)"    "$SALIDA/traduce.txt"    "se puede usar en los tres idiomas"
espera $P35 "los 6 modos de sesion (empleado, edicion, reparto)" "$SALIDA/permisos.txt" "los [0-9]+ casos pasaron"
espera $P36 "iPhone y iPad (trampas de Safari)"        "$SALIDA/apple.txt"     "los [0-9]+ casos pasaron"
espera $P37 "la puesta a punto del negocio"            "$SALIDA/puesta.txt"    "los [0-9]+ casos pasaron"
espera $P38 "renombrar y borrar carpetas"              "$SALIDA/categorias.txt" "los [0-9]+ casos pasaron"
espera $P39 "las reglas de Firebase, coherentes"        "$SALIDA/reglas.txt"     "los [0-9]+ casos pasaron"
espera $P40 "informar de un fallo desde la app"        "$SALIDA/fallos.txt"     "los [0-9]+ casos pasaron"
espera $P41 "el I+D engancha su ficha técnica"          "$SALIDA/idrficha.txt"   "casos pasaron"
espera $P42 "conexiones: alérgenos, menús, fidelidad, lápidas" "$SALIDA/conexiones.txt" "casos pasaron"
espera $P43 "categorías de Mega Lista, seleccionables al editar"  "$SALIDA/catingseed.txt" "casos pasaron"
espera $P44 "limpieza: lavado de manos y limpieza puntual"  "$SALIDA/limpiezaux.txt" "casos pasaron"
espera $P45 "email de reservas: mensaje y aviso al modificar"  "$SALIDA/emailreservas.txt" "casos pasaron"
espera $P46 "calendario interactivo de reservas"  "$SALIDA/calendario-reservas.txt" "casos pasaron"
espera $P47 "página de confirmación unificada"  "$SALIDA/confirmacion.txt" "casos pasaron"
espera $P48 "avisar al cliente al cancelar/editar una reserva"  "$SALIDA/avisocambio.txt" "casos pasaron"
espera $P49 "la nube en retraso no deshace ediciones de carta/menú"  "$SALIDA/carrerasync.txt" "casos pasaron"
espera $P50 "la nube en retraso no deshace ediciones de empleados/turnos/fichajes"  "$SALIDA/carrerasyncemp.txt" "casos pasaron"
espera $P51 "dinero: cobro doble y plato reaparecido siguen protegidos"  "$SALIDA/carrerasyncdinero.txt" "casos pasaron"
espera $P52 "horario fijo: patrón semanal que se repite, sin pisar ediciones manuales"  "$SALIDA/horariofijo.txt" "casos pasaron"
espera $P53 "pedir lo que falta: I+D oculto sin edición, solicitud de pedido sin proveedor"  "$SALIDA/pedidosolicitud.txt" "casos pasaron"
espera $P54 "avisar al cliente al cancelar/rechazar un pedido, sin prometer un email que no existe"  "$SALIDA/avisocancelarpedido.txt" "casos pasaron"
espera $P55 "cocina y sala no se mezclan (clima, turnos por desplegable) y el PIN se puede repetir"  "$SALIDA/separacionareas.txt" "casos pasaron"
espera $P56 "stock en modo empleado: cantidad actual editable, mínimo y valor bloqueados"  "$SALIDA/stockempleados.txt" "casos pasaron"
espera $P57 "cocina: un paso atrás en el estado de un plato, incluso ya cerrada la comanda"  "$SALIDA/cocinapasoatras.txt" "casos pasaron"
espera $P58 "el nombre del menú sale una vez por tanda, no repetido en cada plato"  "$SALIDA/menuheader.txt" "casos pasaron"
espera $P59 "editar un modificador/extra ya creado (Carta y Menú)"  "$SALIDA/editarmods.txt" "casos pasaron"
espera $P60 "en Comandas Cocina, menú/carta se dice una vez por tanda, no por plato"  "$SALIDA/menucartacocina.txt" "casos pasaron"
espera $P61 "Sala: Cambiar de mesa sube al principio de la cabecera"  "$SALIDA/salacabecera.txt" "casos pasaron"
espera $P62 "código de negocio recordado en el desplegable, sin autoseleccionar" "$SALIDA/codigorecordado.txt" "casos pasaron"
espera $P63 "Distribución del Trabajo: empleado directo a su ficha, dueño puede volver al equipo" "$SALIDA/distvolver.txt" "casos pasaron"
espera $P65 "GE Ventas: sin propina en el total, desglose real por tipo de servicio" "$SALIDA/geventastipo.txt" "casos pasaron"
espera $P66 "GE Gastos Fijos: IRPF separado y visible, Personal sin mención a IVA" "$SALIDA/gefijosirpf.txt" "casos pasaron"
espera $P67 "GE Tesorería: IRPF retenido trimestral y previsión con resultado neto" "$SALIDA/geteirpf.txt" "casos pasaron"
espera $P68 "GE Gastos Variables: meses centrados, food cost editable, pedidos↔gasto verificado" "$SALIDA/gevariables.txt" "casos pasaron"
espera $P69 "GE Cuenta de Resultados unificada: Mensual/Trimestral, sin filas faltantes, columna fija" "$SALIDA/gecdrunif.txt" "casos pasaron"
espera $P70 "GE CDR: IVA real por compra, facturación con IVA arriba, tooltips" "$SALIDA/gecdrafinado.txt" "casos pasaron"
espera $P71 "GE Tesorería: meses centrados, fix reparto en móvil, cierre mes, conciliación" "$SALIDA/getefixes.txt" "casos pasaron"
espera $P72 "GE Tesorería: reparto en una línea, sin gráfico duplicado, semáforo verificado" "$SALIDA/geterevision.txt" "casos pasaron"
espera $P73 "GE: una sincronización de nube ya no resetea la pestaña activa a Ventas" "$SALIDA/getabsync.txt" "casos pasaron"
espera $P74 "GE global: informe al gestor cuadrado, cierre de mes respetado en TPV, fusión de cierres/fijosLog" "$SALIDA/geexportglobal.txt" "casos pasaron"
espera $P75 "Suplemento delivery: se suma en pedidos a domicilio del propio negocio (TPV y web pública), no en para llevar" "$SALIDA/escpvpdelivery.txt" "casos pasaron"
espera $P76 "Aviso de scroll en tiras de pestañas (GE, Limpieza, Mi Negocio) en móvil" "$SALIDA/tabsscrollfade.txt" "casos pasaron"
espera $P77 "Auditoría general: fechas de proveedor/archivado y renombrar sin permiso avisan" "$SALIDA/auditoriageneral.txt" "casos pasaron"
espera $P78 "Repaso 12/09: Mi Negocio sin huecos, ventas por mes, compras recibidas fijas, semáforo y resultado neto" "$SALIDA/revision1209.txt" "casos pasaron"
espera $P79 "Nada registrado se modifica: gastos y ventas solo se anulan, con motivo y PIN" "$SALIDA/inmutable.txt" "casos pasaron"
espera $P80 "Repaso del vídeo 12/09: precio al pedir, 10 registros APPCC, tickets separados, propina Otro" "$SALIDA/repasovideo.txt" "casos pasaron"
espera $P81 "Cancelar (reserva, pedido, venta, espera) es solo del dueño o de quien puede editar" "$SALIDA/cancelperm.txt" "casos pasaron"
espera $P82 "Modo caos en Cocina: lo pendiente en una lista, por orden de espera" "$SALIDA/caoscocina.txt" "casos pasaron"
espera $P83 "Cuenta de Resultados: se elige año Y periodo (mes o trimestre)" "$SALIDA/cdrperiodo.txt" "casos pasaron"
espera $P84 "Clientes: \"en riesgo\" solo para quien de verdad ha dejado de venir" "$SALIDA/clienteriesgo.txt" "casos pasaron"
espera $P85 "La app en un móvil de verdad: 5 anchos (320-430), nada cortado ni apiñado" "$SALIDA/movil.txt" "se ve bien en los cinco anchos"

espera $P86 "Espejo público endurecido: holds sin saltos, tokens largos, zoom libre" "$SALIDA/endurecido.txt" "casos pasaron"
espera $P87 "Iconos recortados: ninguno de los que usa la app se ha quedado fuera" "$SALIDA/iconos.txt" "casos pasaron"
espera $P88 "El service worker no secuestra el contrato ni la privacidad (los enlaces de Stripe)" "$SALIDA/sw-legal.txt" "respeta /legal/"
espera $P89 "Plan 360: coach y negocio no se pisan, y lo vacío no rompe nada" "$SALIDA/plan360.txt" "casos pasaron"
espera $P90 "Subidas de precio: historial, albarán, gasto real y aviso con impacto" "$SALIDA/precios.txt" "casos pasaron"
espera $PREPR "Repuesto automático de la web de reservas: cuándo entra, cuándo no y qué avisa" "$SALIDA/repuesto-reservas.txt" "todos los casos pasaron"
espera $P91 "Worker de pagos (Stripe): cuenta del negocio, cobro directo, aviso firmado, pagos a la plataforma" "$SALIDA/pagos-worker.txt" "casos pasaron"
espera $PWSA "Worker de pagos con cuenta de servicio de Firebase: JWT firmado, token reutilizado, sin el secreto obsoleto, y el heredado sigue valiendo" "$SALIDA/pagos-worker-cuenta-servicio.txt" "los [0-9]+ casos pasaron"
espera $PEMPCAB "Cabecera: el nombre del empleado se ve (recortado si es largo) en 320-430 px y escritorio, sin desbordes ni solapes, y no sale al propietario" "$SALIDA/empleado-cabecera.txt" "los [0-9]+ casos pasaron"
espera $P92 "Pagos y pedidos online: precios de la carta, pago corto no confirma, confirmación por consulta" "$SALIDA/pagos-app.txt" "casos pasaron"
espera $P93 "Reservas: horas verde/rojo por mesa de N a N+2, el cliente elige mesa, grupos por teléfono" "$SALIDA/reservas-mesas.txt" "casos pasaron"
espera $P94 "Módulos: previsión de IRPF/IVA verificada contra la Orden HAC/1425/2025, comparador con el beneficio real" "$SALIDA/modulos.txt" "casos pasaron"
espera $P95 "Facturas adjuntas: foto o PDF en Gastos Fijos/Variables y facturas sueltas, comprimidas" "$SALIDA/facturas.txt" "casos pasaron"
espera $P96 "Móvil nuevo: una cuenta con negocios en la nube ve su lista, no pide activar licencia" "$SALIDA/dispositivo-nuevo.txt" "casos pasaron"
espera $P97 "Auditoría contable: retención 115/111, envío al 10%, IVA de la señal al cobrarla" "$SALIDA/auditoria-contable.txt" "casos pasaron"
espera $P98 "Paquete para el gestor: periodo, Excel + CSV con columnas de libro registro, fotos de facturas y LÉEME" "$SALIDA/paquete-gestor.txt" "casos pasaron"
espera $P99 "Números para el coach: indicadores del mes, foto del Día 1, marcador en euros e informe para WhatsApp" "$SALIDA/kpis-coach.txt" "casos pasaron"
espera $P100 "Plan 360 y mantenimiento separados: servicio activo de cada cliente y agenda del coach" "$SALIDA/plan360-fases.txt" "casos pasaron"
espera $P360CM "Plan 360º · acuerdo de mantenimiento propio: texto relleno, firma al aceptar (activa el servicio), el del 360 ya firmado no cambia, panel del coach y aviso en la agenda" "$SALIDA/p360contratomant.txt" "acuerdo de mantenimiento"
espera $P360CA "Plan 360º · ciclo completo de la app (5 etapas × 320/360/390 × es/ca/en)" "$SALIDA/p360cicloapp.txt" "ciclo completo de la app"
espera $P360CP "Plan 360º · ciclo completo del panel del coach (4 etapas × 320/360/390)" "$SALIDA/p360ciclopanel.txt" "ciclo completo del panel"
espera $P101 "Visión global de mis negocios: suma bien, nunca el ajeno, sin tocar el slot activo ni ninguna IndexedDB" "$SALIDA/vision-global.txt" "todos los casos pasaron"
espera $P102 "Impresión sin Bluetooth: Navegador/AirPrint en rollo de 80/58 mm, datos escapados y caída avisada" "$SALIDA/impresion.txt" "todos los casos de impresión pasaron"
espera $P103 "Leer facturas con foto: casa líneas, caza descuadres, gasto con nº de factura, precio con historial y stock opcional" "$SALIDA/leer-facturas.txt" "casos pasaron"
espera $P120 "Fiscal: otras rentas, hijos, inicio de actividad, cooperativas con FEP/FRO y tipos del IS por año" "$SALIDA/fiscal-rapido.txt" "todos los casos de fiscal rápido pasaron"
espera $P104 "Carta por QR en la mesa: token por mesa, precios de la carta, pago parcial no cierra, pago completo con factura" "$SALIDA/qr-mesa.txt" "casos pasaron"
espera $P111 "Factura dentro del pedido: cuadre línea a línea, precios con historial, gasto sin duplicar, lo recibido no se pisa" "$SALIDA/factura-pedido.txt" "todos los casos de factura-pedido pasaron"
espera $P110 "Pregúntale a tus números: clave de IA en Mi Negocio (solo en el aparato), cifras reales al modelo, empleado fuera, alta saltable" "$SALIDA/preguntale.txt" "todos los casos de pregúntale pasaron"
espera $P112 "Pantallas nuevas en móvil (5 anchos): leer factura, cuadre del pedido, visión global, pregúntale, Mi Negocio, alta IA y web de la mesa" "$SALIDA/movil-nuevas.txt" "todos los casos de móvil nuevas pasaron"
espera $PVM1 "Vídeo móvil, paquete 1: fila del selector, tablas, aviso arriba, fundidos, acceso, Volver único y tour" "$SALIDA/video-movil-global.txt" "todo en orden"
espera $P121 "Cocina: un vale nuevo cada vez que la mesa pide otra vez, y la cabecera de la carta en verde como la del menú" "$SALIDA/vales-cocina.txt" "casos pasaron"
espera $P122 "Oferta Gastronómica: horario semanal en una fila, aviso de cambios sin guardar, y raciones/agotado que mandan lo guardado" "$SALIDA/oferta.txt" "casos pasaron"
espera $P123 "Iconos de la carta: catálogo de comida de trazo, «Sin icono» primero, emoji antiguos que se siguen viendo, web pública idéntica" "$SALIDA/iconos-comida.txt" "casos pasaron"
espera $P124 "IA: Gemini, Claude y ChatGPT con su petición y su respuesta exactas, errores traducidos y la prueba de conexión que no rompe lo que ya funciona" "$SALIDA/ia-proveedores.txt" "casos pasaron"
espera $P125 "Sub-pantallas de Comandas, Oferta e I+D: cada modal y selector con botones finos, sin barras de acento viejas y sin desbordar (PC y 360)" "$SALIDA/subpantallas.txt" "casos pasaron"
espera $P126 "Proveedores: tarjeta con nombre y tres botones, ficha completa, WhatsApp solo en móviles, editar, eliminar y buscar" "$SALIDA/proveedores.txt" "casos pasaron"
espera $P127 "Mega Lista: carpetas con icono de trazo, precio sin IVA con el IVA al lado, por revisar, IVA en línea y por carpeta, formulario y selector de iconos" "$SALIDA/megalista.txt" "casos pasaron"
espera $P128 "Norma de móvil: las filas densas de la carta y del menú se pliegan a nombre y precio, y en PC se ve todo" "$SALIDA/plegables.txt" "casos pasaron"
espera $P129 "Menú de tres puntos: editar y eliminar dentro, con teclado, sin salirse de la pantalla y solo para quien puede" "$SALIDA/menu-acciones.txt" "casos pasaron"
espera $P130 "Escandallo: carpetas, platos en tarjetas y la hoja única para crear, ver y editar (cálculo en vivo, guardar, descartar, elaboraciones, móvil)" "$SALIDA/escandallo.txt" "casos pasaron"
espera $P131 "Fichas técnicas: la ficha como documento (paso a paso con tiempo y ojo, lápiz para editar cada paso), una sola pantalla para crear y editar, producción que escala, solo lectura e impreso" "$SALIDA/fichas.txt" "casos pasaron"
espera $P132 "Pedidos: realizar pedido como lista de la compra, déficit que descuenta lo que viene de camino, enviar e imprimir, historial con selector de periodo y la hoja de recepción" "$SALIDA/pedidos.txt" "casos pasaron"
espera $P133 "Cambios de precio: subidas y bajadas, efecto en cada plato (también por elaboraciones base) y precio de venta sugerido para mantener el food cost" "$SALIDA/cambios-precio.txt" "casos pasaron"
espera $P134 "Stock: resumen, carpetas con alertas, filas con − / + que guardan una vez, mínimo y menú ⋯ plegados en móvil, merma e historial por producto y permisos" "$SALIDA/stock.txt" "casos pasaron"
espera $P135 "Personal: resumen, avisos de decisión, tarjetas con rótulo en cada icono, editar y eliminar en el ⋯, formulario, ficha y selector de horario, y un empleado solo ve lo suyo" "$SALIDA/personal.txt" "casos pasaron"
espera $P136 "Mi puesto: el panel del empleado (hoy, semana, a su cargo, manual del puesto) y que un empleado solo ve y toca el suyo" "$SALIDA/mipuesto.txt" "casos pasaron"
espera $P137 "Calendario de Horarios: Día con línea de horas y personal por hora, Semana (tabla o tarjetas), Mes con selector de periodo y las ventanas de turno" "$SALIDA/calendario.txt" "casos pasaron"
espera $P138 "Plan de Limpieza: estado de hoy, protocolos, tareas, registros APPCC con tarjetas por equipo, alérgenos con filtro y mantenimiento" "$SALIDA/limpieza-nueva.txt" "casos pasaron"
espera $P139 "I+D de Sala: cócteles, preparaciones, maridajes y carta de bebidas con lo suyo, y nada de Cocina entra en Sala ni al revés" "$SALIDA/idr-sala.txt" "casos pasaron"
espera $P140 "Sala adaptada a Sala: sin vocabulario de cocina en 14 pantallas × es/ca/en, categorías y mermas de cada área" "$SALIDA/sala-adaptada.txt" "Sala adaptada a Sala"
espera $P141 "Promoción: seis pestañas con el diseño nuevo, ventanas, rebajar platos y bebidas, fin de promo semanal, WhatsApp con prefijo, móviles" "$SALIDA/promocion.txt" "casos de Promoción pasaron"
espera $P142 "Novedades: audiencias, email HTML, guía de envío por correo y lista de difusión, .eml, .vcf, bajas, historial, tres idiomas y móviles" "$SALIDA/novedades.txt" "casos de Novedades pasaron"
espera $P143 "Clientes: tarjetas sin mover de lado, ficha entera, notas amplias, historial en pantalla propia y vales regalo (caducidad, canje parcial, contabilidad, anulación)" "$SALIDA/clientes.txt" "casos de Clientes y vales pasaron"
espera $P144 "Reservas: cifras del día, acción principal por reserva, Semana y Mes, búsqueda, hoja del día, solicitudes compactas y WhatsApp con prefijo" "$SALIDA/reservas.txt" "casos de Reservas pasaron"
espera $P145 "TPV rehecho: franja corta, cartas en un botón, mesas como fichas con filtros, tomar nota con la comanda a la vista, notas rápidas, para llevar y aire por los cuatro lados (7 anchos)" "$SALIDA/tpv.txt" "todos los casos pasaron"
espera $P146 "Manual: índice por áreas, capítulos en tres idiomas, buscador que marca, saltos, anterior/siguiente, móvil plegado y tour guiado de punta a punta" "$SALIDA/manual.txt" "todos los casos pasaron"
espera $P147 "Mi Negocio (2/11): sesión de 8 h, zonas sin plazas, días cerrados, códigos postales, colores de marca, enlace fijado, € en la térmica y cajón" "$SALIDA/minegocio2.txt" "todos los casos pasaron"
espera $P148 "Panel de Control (2/11): gráfico de curva con pestañas, puntos que se tocan, hora punta y sin desbordes en 5 anchos" "$SALIDA/panel.txt" "todos los casos pasaron"
espera $P149 "Gestión Económica → Ventas: el canal elegido manda, sin vales, selector de periodo, curva diaria y el aviso del mes de factura lleva al gasto" "$SALIDA/economiaventas.txt" "todos los casos pasaron"
espera $P150 "Gestión Económica → Gastos Fijos: filas con chips y menú ⋯, composición, próximos pagos y ficha por secciones" "$SALIDA/economiafijos.txt" "todos los casos pasaron"
espera $P151 "Gestión Económica → Gastos Variables: compras en filas con menú ⋯, reparto por categoría y proveedor, hormiga y anulados" "$SALIDA/economiavariables.txt" "todos los casos pasaron"
espera $P152 "Gestión Económica → Tesorería: reparto redondo, verde/rojo con tick/cruz, reservas IVA/IRPF a mano, plantillas y conciliación" "$SALIDA/economiatesoreria.txt" "todos los casos pasaron"
espera $P153 "Gestión Económica → Punto de equilibrio: cuentas a mano, gráfico, palancas, food cost sincronizado, escenarios y cubiertos reales" "$SALIDA/economiaequilibrio.txt" "todos los casos pasaron"
espera $P154 "Gestión Económica → Inversiones: cartera a mano, tarjetas con ⋯, filtros, progreso de cuotas, duplicar y vacío" "$SALIDA/economiainversiones.txt" "todos los casos pasaron"
espera $P155 "Gestión Económica → Cuenta de Resultados: gráfica con hover, ayudas detrás de botones, intereses con el caso real y móvil" "$SALIDA/economiaresultados.txt" "todos los casos pasaron"
espera $P156 "Fiscalidad INDEPENDIENTE: IRPF, IS por tramos, IVA, 111 y CB con cifras hechas a mano" "$SALIDA/fiscalindependiente.txt" "todos los casos pasaron"
espera $P157 "Forma jurídica y régimen fijados desde el alta: bloqueados en Mi Negocio, motor fiscal con lo de la licencia y comprobar cambios" "$SALIDA/fiscalfijado.txt" "todos los casos pasaron"
espera $P158 "Motor fiscal: reglas con fuente, escala de Cataluña a mano, traza, fiabilidad, obligaciones presentadas/pagadas y simulador" "$SALIDA/fiscalmotor.txt" "todos los casos pasaron"
espera $P159 "Beneficio y caja: puente del beneficio al dinero con cuentas a mano, disponible de verdad, razones y liquidez" "$SALIDA/beneficiocaja.txt" "todos los casos pasaron"
espera $P160 "Web pública 2.0: cabecera que se adapta al logo, reservas y pedidos por pasos, menús y carta navegables, delivery controlado y tres idiomas sin scroll lateral" "$SALIDA/webpublicapasos.txt" "todos los casos pasaron"
espera $P161 "Descripción en carta: la escribe la ficha técnica, la ven el cliente (web) y el camarero (ⓘ del TPV), y la carta guardada no se toca" "$SALIDA/descripcionplato.txt" "todos los casos pasaron"
espera $P162 "Claves sin traducir: ninguna pantalla (30 vistas, 3 carpetas) enseña una clave interna en es, ca ni en" "$SALIDA/clavessintraducir.txt" "ninguna clave interna a la vista"
espera $P163 "Lectura en móvil: 47 pantallas × 5 anchos, campos a 16 px (sin zoom de iPhone) y ningún texto aplastado en columna de letras" "$SALIDA/movillectura.txt" "todos los campos a 16 px"
espera $P164 "Sesión caducada + dirección guardada: la entrada manda y no sale ningún PIN de área encima (el «login raro»)" "$SALIDA/accesocaducado.txt" "todos los casos pasaron"
espera $P165 "Comandas Cocina: solo cocina, el nombre del bloque avanza el bloque, sin botón de pase, borde por comanda" "$SALIDA/comandascocina.txt" "casos pasaron"
espera $P166 "Envío de proveedor: entra en Gastos con su IVA y suma al total del pedido" "$SALIDA/enviogastos.txt" "casos pasaron"
espera $P167 "Oferta: importar del Escandallo por carpetas y después platos (marcas que se recuerdan, buscador global, opciones de menú agrupadas)" "$SALIDA/ofertaimportar.txt" "casos pasaron"
espera $P168 "TPV · comanda: rondas (segundo bloque), una fila por línea, camarero bloqueado y alérgenos de la mesa con un clic" "$SALIDA/tpvcomanda.txt" "casos pasaron"
espera $P169 "TPV · cambio de mesa, fusión y formas de cobro (efectivo, tarjeta, mixto, descuento, propina y cuenta dividida)" "$SALIDA/tpvmesascobros.txt" "casos pasaron"
espera $P170 "TPV · delivery: lo pedido a la vista en la ficha, reparto en su pestaña, Control de repartos, ruta agrupada y entregado" "$SALIDA/tpvdelivery.txt" "casos pasaron"
espera $P171 "TPV · impresión: lo que sale solo se imprime (un vale), anulaciones, ticket por el rollo del aparato y cuenta antes de cobrar" "$SALIDA/tpvimpresion.txt" "casos pasaron"
espera $P172 "TPV · vale regalo como forma de pago: parcial, total con saldo, rechazos, quitar, anular devuelve y cierre de caja" "$SALIDA/tpvvale.txt" "casos pasaron"
espera $P173 "Reservas · un solo botón nuevo, cuartos de hora con margen de cierre, acciones sueltas en PC/tablet y semana compacta" "$SALIDA/reservasajustes.txt" "casos pasaron"
espera $P174 "Clientes · nueve filtros (Recurrentes y Ocasionales) y Promoción › Clientes con la última visita real" "$SALIDA/clientesfiltros.txt" "casos pasaron"
espera $P175 "Mi Negocio · fiscal bloqueado, reservas por grupo desmarcable, plano de sala en rejilla, horario especial, IVA por producto e impresoras con estado" "$SALIDA/minegociorona.txt" "Todo en verde"
espera $P176 "Atrás en toda la app: cada pantalla y cada página interior (pedido, historial de cliente, tema del manual) es una entrada del historial; vuelve con su pestaña y su scroll" "$SALIDA/atras.txt" "todos los casos pasaron"
espera $PATRH "Atrás en Escandallo y Fichas: la hoja de un plato o una ficha es una página del historial (atrás la cierra, adelante la reabre, Volver también)" "$SALIDA/atrashojas.txt" "Escandallo y Fichas pasaron"
espera $PATRP "Atrás cierra el chat, la ayuda, la campana y el menú ⋯ en vez de salir de la pantalla" "$SALIDA/atraspaneles.txt" "todos los casos pasaron"
espera $PAJAP "Ajustes del aparato (alarma, avisos del navegador, Bluetooth) lo dicen en pantalla; claves secretas solo en localStorage" "$SALIDA/ajustesaparato.txt" "todos los casos pasaron"
espera $PNOVF "Novedades: el día de una oferta semanal sale en el idioma activo (es, ca, en) y no queda ningún locale fijo" "$SALIDA/novedadesfecha.txt" "fecha de Novedades pasaron"
espera $PP360B "Plan 360º · semilla del programa del panel: sin texto de relleno y 30 días" "$SALIDA/plan360prog.txt" "semilla del programa pasaron"
espera $PFRDIA "Frases del día: 365 frases, sin repetir, con autor y fuente en es, ca y en" "$SALIDA/frasesdia.txt" "todas las frases del día pasaron"
espera $P177 "Panel de Control v2: equilibrio destacado, reservas/ventas/gastos/resultado con gráfica de semana o mes, análisis con picos, clientela y atención ampliada" "$SALIDA/panelv2.txt" "todos los casos pasaron"
espera $P178 "Chat interno (mis mensajes no avisan, áreas separadas, fijar, urgente, directo) y Ayuda (cada tema se encuentra en los tres idiomas)" "$SALIDA/chatayuda.txt" "todos los casos pasaron"
espera $P179 "Gestión Económica: repintar una pestaña o cambiar un reparto/periodo no devuelve la página arriba del todo" "$SALIDA/gestionscroll.txt" "todos los casos pasaron"
espera $P180 "Previsión de caja a 30/60/90 días: ritmo de caja, sin doble descuento de gastos periódicos y modelos del trimestre anterior (cuentas a mano)" "$SALIDA/previsioncaja.txt" "casos pasaron"
espera $P181 "Chat: un mensaje de otro aparato enciende el aviso, se resalta como Nuevo (también con el panel abierto), se quita al entrar y aguanta relojes adelantados" "$SALIDA/chatavisos.txt" "todos los casos pasaron"
espera $P182 "Campana de avisos: vacaciones y cambios de turno con Aceptar/Rechazar, reservas y pedidos web, informativos con «Visto», el empleado no ve lo del dueño, también desde la nube y en móvil" "$SALIDA/avisoscampana.txt" "todos los casos pasaron"
espera $PAVDES "Botones de los avisos (Ver y acciones, campana y «Hoy — Atención»): ninguno se queda mudo; ya estando en la pantalla avisa de dónde mirar" "$SALIDA/avisosdestinos.txt" "todos los casos pasaron"
espera $PNXM "Promoción «lleva N, paga M» (2×1, 3×2) en el TPV: total, línea regalada al cobrar, venta de 19 €, sin promo nada cambia, la web no la recibe" "$SALIDA/promonxm.txt" "todos los casos pasaron"
espera $PNXMW "Promoción «lleva N, paga M» en la web pública: subtotal con las unidades gratis, línea en el resumen y la app decide al recibir (2 pagadas + 1 gratis, mismo total)" "$SALIDA/promonxmweb.txt" "todos los casos pasaron"
espera $PCMB "Combos (hamburguesa + caña por 12 €): cálculo exacto, TPV, cobro real, sin combo nada cambia, pedido de la web y ventana de promociones" "$SALIDA/promocombo.txt" "todos los casos pasaron"
espera $PDPR "Producción en Distribución del trabajo: asignar producir X (cantidad) a un empleado, cada semana o un día, receta a un toque, hoja de producción" "$SALIDA/distprod.txt" "todos los casos pasaron"
espera $PRCR "revisión independiente: pedidos web, señal y promos vigentes" "$SALIDA/revcobros.txt" "todos los casos pasaron"
espera $PCVJ "copias viejas entre aparatos: forma jurídica corregida, clave de solicitudes tras la nube y vigencia periódica" "$SALIDA/copiasviejas.txt" "todos los casos pasaron"
espera $PRSA "revisión independiente de Sala: baja al fusionar, vale con venta, rango de promo, olvido RGPD, lista de espera y cupo de promo" "$SALIDA/revsala.txt" "todos los casos pasaron"
espera $PRGE "auditoría contable independiente: IVA reservado con compensación, fecha local de los vales y de los gastos automáticos" "$SALIDA/revgestion.txt" "todos los casos pasaron"
espera $PFFO "fiscal con fuente oficial: reducción de rentas bajas en módulos y 130 con pérdidas del año anterior" "$SALIDA/fiscalfuentes.txt" "todos los casos pasaron"
espera $PWOP "web pública que suelta la conexión sin uso y paso del plan de Firebase en el alta" "$SALIDA/webocio.txt" "todos los casos pasaron"
espera $PWSC "Web de pedidos: si la nube no responde borra la copia de la plataforma y reintenta una vez (sin bucle) y el aviso lleva detalle técnico" "$SALIDA/websatcache.txt" "todos los casos pasaron"
espera $PPARP "Parpadeo: una ráfaga de cambios remotos se funde en un repintado y no vuelve a animar las cifras" "$SALIDA/parpadeo.txt" "todos los casos pasaron"
espera $PINST "Anclar a la pantalla de inicio: app y web de reservas, Android e iPhone, nunca en un ordenador, «Ahora no» lo calla" "$SALIDA/instalar.txt" "todos los casos pasaron"
espera $PMAJ "Mesa más ajustada: entre las libres solo se ofrece el tamaño menor que encaje (web y app); las grandes se guardan para grupos grandes" "$SALIDA/mesaajustada.txt" "todos los casos pasaron"
espera $PJMS "juntar mesas solas (misma zona, nunca si hay mesa sola del tamaño)" "$SALIDA/juntarmesas.txt" "todos los casos pasaron"
espera $P183 "Avisos al empleado (respuesta a vacaciones y cambios de turno, mensajes directos) y mesas a cargo: selector por zona/mesa, Mis mesas del TPV y ayuda en mesas de compañeros sin bloqueo" "$SALIDA/avisosempleado.txt" "todos los casos pasaron"
espera $P184 "Acceso de empleados: el código de negocio se recuerda y se ve (relleno + botones con el nombre, Otro negocio, móvil)" "$SALIDA/accempcodigo.txt" "todos los casos pasaron"
espera $P185 "Sync de negocios entre aparatos: un negocio ya configurado no pide asistentes en un aparato nuevo, sin conexión no pregunta nada, los borrados llegan a todos (lápida + cola de reintentos) y el PIN ya cambiado no se vuelve a ofrecer" "$SALIDA/syncnegocios.txt" "todos los casos pasaron"
espera $P186 "Cuenta de Resultados › «Lo que te queda de verdad» (cuentas a mano: préstamo 10.000 € a 24 × 450 €), sin tocar el resultado oficial, en móvil y sin inversiones" "$SALIDA/economiareal.txt" "todos los casos pasaron"
espera $P187 "Asistente «Actualizar mis reglas»: 6 pasos exactos (portada de Firebase, cuenta y proyecto, Realtime Database → Reglas, copiar, borrar todo, pegar, Publicar), comprobación automática, campana solo del propietario, tres idiomas y móvil" "$SALIDA/reglasasistente.txt" "todos los casos pasaron"
espera $P188 "Generador de licencias: alta de cliente paso a paso (automáticos, manuales, progreso, mensaje de bienvenida, móvil)" "$SALIDA/altagenerador.txt" "^OK alta paso a paso"
espera $PSEC1 "Content-Security-Policy: app, reservas y admin sirven su cabecera real a un Chromium (sin violaciones; la política muerde)" "$SALIDA/csp.txt" "la CSP está puesta"
espera $PSEC2 "Web de reservas: filtro anti-bots (campo trampa invisible + tiempo mínimo) sin dañar a clientes" "$SALIDA/webbots.txt" "filtra bots baratos"
espera $PSEC3 "Generador: el PIN del cliente ya no se guarda en claro (se ve una vez; limpieza de lo antiguo)" "$SALIDA/generadorpin.txt" "ya no se guarda en claro"
espera $PSEC4 "Puente de pedidos externos: PUENTE_CLAVE obligatoria" "$SALIDA/puenteclave.txt" "ya no acepta pedidos sin clave"
espera $P189 "TPV · el menú se pide paso a paso (un apartado cada vez, avanza solo salvo con extras, Atrás, total en el botón final y lo guardado no cambia)" "$SALIDA/tpvmenupasos.txt" "el menú por pasos del TPV funciona"
espera $P190 "Impresos: los 22 documentos (ficha con foto, protocolos, vale, arqueo, pedido, reservas, QR, tickets, manual, I+D, contratos…) se generan en la ventana de impresión con fotos y fuentes cargadas, sin desbordes y a PDF A4" "$SALIDA/impresos.txt" "todos los impresos se generan bien"
espera $P191 "QR propio (reseña del ticket, VeriFactu, QR de mesas y de reservas): se dibuja en la app, sin servicio externo, y se LEE con un lector real en las 40 versiones, con acentos y con tamaños distintos" "$SALIDA/qrlocal.txt" "el QR propio se genera y se lee"
espera $P192 "Variación de existencias: el almacén que sube/baja cambia el resultado con las cuentas a mano, sin mes anterior no se aplica nada, la foto automática y la explicación en Gastos Variables" "$SALIDA/existencias.txt" "la variación de existencias hace las cuentas bien"
espera $P193 "Cobro al pedir con Stripe SIMULADO de punta a punta: web real + Worker real + aviso firmado + plataforma + app (abandono, firma falsa, reintento, ataque de 0,50 €, Stripe caído, dos mesas)" "$SALIDA/qrmesastripe.txt" "los 11 casos pasaron"
espera $P194 "Ventanas y avisos siempre enteros: 9 tamaños, 5 ventanas, avisos, desplegables flotantes y teclado abierto" "$SALIDA/ventanasvis.txt" "ventanas y avisos siempre enteros"
espera $P195 "Punto de equilibrio del Panel: cuentas a mano, coincide con Gestión Económica, comisiones y existencias fuera de los fijos, préstamo explicado" "$SALIDA/panelequil.txt" "el equilibrio del Panel es cierto"
espera $P196 "Cambios sin guardar en TODA la app: ventanas, formularios, pantallas, Pedidos con borrador, cerrar pestaña; avisa donde debe y no en buscadores, PIN ni lo rellenado por código" "$SALIDA/singuardar.txt" "cambios sin guardar: avisa donde debe"
espera $P197 "Web pública de pedidos: avisa al cerrar con el carrito a medias, no al ir a pagar" "$SALIDA/websalida.txt" "la web de pedidos avisa al salir"
espera $P198 "Para llevar y delivery: alarma, modo ocupado, En camino, ventana prometida, empaquetado, monedero, pedido por teléfono, avisos del cliente, web (repetir, alérgenos, pausas)" "$SALIDA/entregas.txt" "fase 1 y 2 .lo hecho. funcionan"
espera $P199 "Veracidad del seguimiento: estados, ventana, llegada estimada y latido son hechos reales, no relleno" "$SALIDA/entregasver.txt" "es veraz"
espera $PPASE "El Pase: lo que la app deja en la nube para su interfaz, con las cuentas a mano (días, turnos, meses, platos, agenda), sin datos de clientes y sin parar la pantalla" "$SALIDA/pasedatos.txt" "Sin errores"
espera $P200 "La web de reservas abre sin red tras la primera visita (bloqueos de LaLiga)" "$SALIDA/swreservas.txt" "abre sin red tras la primera visita"
espera $P201 "La app abre sin red una vez instalada (bloqueos de LaLiga)" "$SALIDA/swappoff.txt" "abre sin red una vez instalada"
espera $PSWEXT "El service worker no intercepta lo ajeno (SDK de Firebase) y la CSP lo permite: sin esto, tras la 2.ª carga todo caía en «falta de conexión»" "$SALIDA/swexterno.txt" "los 5 casos pasaron"
espera $P202 "Gestión Económica y Panel en móvil (vídeo 15/11): Tesorería sin cifras montadas, pestañas, nombres enteros, tablas sin cortar, deducible con botones" "$SALIDA/economiamovil.txt" "Panel en móvil: 5 anchos"
espera $P203 "Cocina en móvil (vídeo 18/11): «?» de ayuda junto a su rótulo, texto fuera de la lupa, lápiz y ⋯ de cada paso en la fila del número, textarea sin tirador que crece, paso largo sin desbordar" "$SALIDA/cocinamovil1811.txt" "Todo en orden"
espera $P204 "Cocina en móvil (18/11, datos reales): ningún botón con el texto fuera de su caja, iconos de Personal dentro de la tarjeta, Higiene con las siete secciones a la vista, Proveedores con índice A–Z e historial sin solapes, ningún paso con un lápiz o ⋯ solo en su fila" "$SALIDA/cocinamovil1811b.txt" "Todo en orden"
espera $P205 "Buscadores con lupa: el texto empieza a la derecha del icono en 7 anchos y 11 pantallas" "$SALIDA/buscadoreslupa.txt" "buscadores con lupa"
espera $P206 "Cierre de caja con plataformas (Glovo, Uber Eats, Just Eat a mano): venta de Delivery con IVA, comisión en gastos (isp y factura real), fuera de la caja y la conciliación, sin duplicar al reabrir, anulación con rectificativa" "$SALIDA/cierreplataformas.txt" "los [0-9]+ casos pasaron"
espera $P207 "Cobrar con 20.000 ventas (CPU x4): con las ventas una a una un cobro sube solo la venta nueva (no los 12 MB del historial), la subida y recibir la venta de otro aparato no cuelgan la pantalla, y el ticket sale enseguida" "$SALIDA/rendcobro.txt" "los [0-9]+ casos pasaron"
espera $P208 "Dos aparatos cobrando la MISMA mesa (efectivo y tarjeta): se conservan las dos ventas con id derivado estable, el cierre de caja cuadra, avisa al dueño una vez, y dos ventas idénticas siguen siendo una (fusión y ventas una a una)" "$SALIDA/cobromisma.txt" "los [0-9]+ casos pasaron"
espera $PFCO "Oferta: food cost objetivo por carta y por menú (verde si cumple, rojo si se pasa; media y peor combinación del menú; el objetivo se guarda)" "$SALIDA/fcobjetivo.txt" "todos los casos pasaron"
espera $PMLS "Mega Lista: el catálogo base de una licencia nueva no trae productos repetidos (es/ca/en, cocina y sala), ids estables y la detección de duplicados funciona" "$SALIDA/mlseed.txt" "todos los casos pasaron"
espera $PALN "Alarma de pedidos y reservas pendientes: se espacia y calla a los 15 min, las reservas de otro día no suenan, cartel con texto y «Silenciar»" "$SALIDA/alarmanosatura.txt" "todos los casos pasaron"
espera $PFIN "Fichajes e incidencias: detecta sin fichar, sin salida, tarde, horas de más y sin turno; añadir o corregir con motivo y rastro; resumen y descarga para la nómina; solo propietario" "$SALIDA/fichincid.txt" "todos los casos pasaron"
espera $PFT6 "Fichas técnicas: temperatura exacta a mano, conservación y detalles, elaboración base con enlace a su ficha y copia de sus pasos" "$SALIDA/fichast6.txt" "todos los casos pasaron"
espera $PESO "Escandallo: ordenar por precio, food cost, margen y coste (sin precio siempre al final) y margen en cada tarjeta" "$SALIDA/escordenar.txt" "todos los casos pasaron"
espera $PPCA "Pedido a proveedor: el resumen agrupa por categoría con subtotales y cataloga solos los productos sin categoría" "$SALIDA/pedcat.txt" "todos los casos pasaron"
espera $PMUN "Anotar merma: buscador de producto y unidad de uso (g, cl, ml) convertida a la del producto, con su coste y su stock" "$SALIDA/mermauni.txt" "todos los casos pasaron"
espera $PNTE "Nota para el siguiente turno: leída / hecha con quién y hora, sin romper aparatos antiguos; horas del mes en Mi puesto" "$SALIDA/notaturno.txt" "todos los casos pasaron"
espera $PLCO "Limpieza: la tarea pide producto, con qué, dónde y cómo se limpia (producto y forma obligatorios; las antiguas se editan sin rellenarlos)" "$SALIDA/limpcomo.txt" "todos los casos pasaron"
espera $PPTR "Promociones: rango de fechas (con días de la semana) y descuentos en %, € fijos, precio especial y gratis, igual en caja, en lo que se acepta del público y en la web de pedidos" "$SALIDA/promotipos.txt" "todos los casos pasaron"
espera $PCSG "Clientes: filtrar por código postal y por edad (sumados al filtro de arriba) y enviar una novedad a ese segmento; Novedades «Por edad»" "$SALIDA/cliseg.txt" "todos los casos pasaron"
espera $PTDT "TPV: doble toque sobre un plato con ×2 o más quita uno (con ×1 no; marchado, pide PIN)" "$SALIDA/tpvdoble.txt" "todos los casos pasaron"
espera $PTAD "TPV: anulaciones por día (tira de días con su cuenta, filtra, se limpia al cambiar de mes)" "$SALIDA/tpvanuldia.txt" "todos los casos pasaron"
espera $PTLE "TPV: lista de espera con puesto en la cola, cronómetro por cliente con color, tiempo prometido y aviso por WhatsApp" "$SALIDA/tpvlistaesp.txt" "todos los casos pasaron"
espera $PTAG "Marcar agotado avisa a todos: chat general (urgente, 3 idiomas), franja «Agotado ahora» en TPV y cocina, y vale impreso en cada impresora activa" "$SALIDA/tpvagotado.txt" "todos los casos pasaron"
espera $PTMA "TPV: la mesa avisa sola en el plano (comida lista en el pase, plato agotado), se apaga al entrar y sin movimiento sigue viéndose" "$SALIDA/tpvmesasav.txt" "todos los casos pasaron"
espera $PTDS "TPV delivery: sin camarero, pestañas Pedido → Empaquetado → Reparto y etiqueta de bolsa por la tiquetera" "$SALIDA/tpvdelsec.txt" "todos los casos pasaron"
espera $PLPA "Pantalla de listos (?listos=1) para verla desde lejos: tinta, números enormes, vacíos con texto, destello solo en lo nuevo y solo con movimiento, móvil sin desborde" "$SALIDA/listospant.txt" "todos los casos pasaron"
espera $PTRR "Reparto: rutas sugeridas por zona, hora prometida y tope de paradas; asignar la ruta entera; no mezcla repartidores distintos" "$SALIDA/tpvrutas.txt" "todos los casos pasaron"

espera $PVM2 "Vídeo móvil, paquete 2 (TPV, Comandas Cocina, Reservas, Promoción, Clientes): cabecera de comanda, tiempos legibles, columna única en Cocina, calendarios y filtros a 320-430 px" "$SALIDA/videom2.txt" "casos pasaron"
espera $PVM4 "Vídeo móvil, paquete 4 (Cocina): teclado numérico, cantidades pequeñas, plurales, Stock con etiqueta viva y orden fijo, Personal, Distribución, alérgenos que envuelven y fechas legibles" "$SALIDA/cocina-movil.txt" "Todo en orden"
espera $PVMA "Vídeo móvil, pendientes zona A (ficha, Mi puesto, Limpieza, Stock, Mega Lista, TPV, foco oliva, botones Ver/Copiar enlace con caja y 44 px): 5 anchos, nombres largos" "$SALIDA/pvma.txt" "Todo en orden"
espera $PVMB "Vídeo móvil, pendientes zona B (Nube, Manual, Gestión, Panel, Novedades, Oferta, Mi Negocio, carga temprana)" "$SALIDA/pvmb.txt" "todo en orden"
espera $PCOM "Contraste del texto a 360 px con datos llenos" "$SALIDA/contrastem.txt" "llega a 4,5:1"
espera $P360F "Plan 360º · la fusión a tres bandas casa tareas/objetivos/inversiones por id, no por posición" "$SALIDA/p360fusion.txt" "en orden"
espera $P360D "Plan 360º · la fecha de inicio la confirma el coach y el «antes» es un mes completo" "$SALIDA/p360fecha.txt" "en orden"
espera $P360P "Plan 360º · el panel del coach funde el programa con la nube antes de subirlo" "$SALIDA/p360pf.txt" "en orden"
espera $P360I "Plan 360º · informe de cierre primero, oferta de mantenimiento después" "$SALIDA/p360inf.txt" "en orden"
espera $P360V "Plan 360º · avisos de tareas de hoy/atrasadas e informe de cierre en el Panel y la campana" "$SALIDA/p360av.txt" "en orden"
espera $P360A "Plan 360º · «Mi plan de acción» imprimible: objetivos por prioridad, tareas con casilla" "$SALIDA/p360pa.txt" "en orden"
espera $P360G "Plan 360º · «Dinero sobre la mesa»: diagnóstico en euros al año con las cifras reales" "$SALIDA/p360dg.txt" "en orden"
espera $P360C "Plan 360º · ingeniería de carta (estrellas, caballos, puzles, perros)" "$SALIDA/p360ca.txt" "en orden"
espera $P360U "Plan 360º · objetivos que se miden solos con una cifra de la app" "$SALIDA/p360au.txt" "en orden"
espera $P360E "Plan 360º · tareas con «Se hace en…» y botón «Ir a…»" "$SALIDA/p360en.txt" "en orden"
espera $P360Q "Plan 360º · tareas pasadas al equipo salen en «Mi puesto» como «Puesta por el coach»" "$SALIDA/p360eq.txt" "en orden"
espera $P360T "Plan 360º · acta en vivo: el coach apunta decisiones y el negocio las lee" "$SALIDA/p360ac.txt" "en orden"
espera $P360QA "Plan 360º · app del negocio: duración, contrato en vivo, prueba en tareas, avisos, tarea plegable, objetivos, mantenimiento, idiomas" "$SALIDA/p360qa.txt" "en orden"
espera $P360SUBL "Plan 360º · app (tanda sublime): fotos de prueba en su bloque, datos del coach fuera del código, marcador semanal, radar, informe de cierre y solo lectura" "$SALIDA/p360sublime.txt" "los [0-9]+ casos pasaron"
espera $P360IDIO "Plan 360º · la app en catalán e inglés sin castellano suelto (salvo contrato y playbooks)" "$SALIDA/p360idiomas.txt" "en orden"
espera $P360PA "Plan 360º · panel del coach (auditoría 25/11: estado por cliente, banco plegado, guía, ⋯, 390 px)" "$SALIDA/p360pau.txt" "en orden"
espera $PPLAT "Pedidos de plataformas (Glovo, Uber Eats…): entran por el buzón, por aceptar, sin duplicados, con su etiqueta" "$SALIDA/platf.txt" "en orden"
espera $P360S "Plan 360º · «Mi mantenimiento» (cuota, cobros, baja) y resumen semanal para WhatsApp" "$SALIDA/p360sv.txt" "en orden"
espera $P360O "Plan 360º · cobros del programa y CSV para el gestor" "$SALIDA/p360co.txt" "en orden"
espera $P360L "Plan 360º · plantilla del programa (guardar y aplicar sin pisar nada)" "$SALIDA/p360pl.txt" "en orden"
espera $P360PB "Plan 360º · plantilla base de GastroGoan (tareas reales, solo días laborables, sin duplicar)" "$SALIDA/p360pb.txt" "los [0-9]+ casos pasaron"
espera $P360PCO "Plan 360º · panel del coach: orden del día, alertas, datos de coach, archivar, pruebas, ⋯ y móvil" "$SALIDA/p360pco.txt" "los [0-9]+ casos pasaron"
espera $P360IC "Plan 360º · informe semanal del coach: hechas/sin hacer, área y objetivos" "$SALIDA/p360ic.txt" "en orden"
espera $PFOTOPL "Fotos de platos en la web de pedidos: miniatura pequeña, solo con el interruptor encendido" "$SALIDA/fotopl.txt" "en orden"
espera $PTPVNM "Tomar nota en móvil: botones del plato de 44 px" "$SALIDA/tpvnm.txt" "en orden"
espera $PTPVSC "TPV: marchar un plato no devuelve el scroll de la comanda arriba" "$SALIDA/tpvscroll.txt" "Sin errores"
espera $PTPVPDA "TPV Tomar nota estilo PDA: cartas en desplegable, Tu selección, una línea por plato" "$SALIDA/tpvpda.txt" "Sin errores"
espera $PTPVHIST "TPV: anulaciones y arqueos por mes (mes en curso + selector)" "$SALIDA/tpvhist.txt" "Sin errores"
espera $PMNZON "Mi Negocio: zonas con tarifa y códigos promocionales enseñan cómo se entienden y se guardan al salir del campo" "$SALIDA/mnzonas.txt" "Sin errores"
espera $PSCRG "Scroll global: repintar una pantalla conserva el scroll y navegar sube arriba" "$SALIDA/scrollglob.txt" "Sin errores"
espera $PINICAC "Entrada: frase sin comillas dobles y título de Puesta a punto sin cortar" "$SALIDA/inicac.txt" "en orden"
espera $PSOLCIF "Solicitudes públicas cifradas: la web cifra los datos personales y solo la app los abre" "$SALIDA/solcif.txt" "en orden"
espera $PFISPEN "Motor fiscal, pendientes cerrados: 5 % en el 130, mínimos autonómicos, IVA que no aplica y ejercicio 2024, con cuentas a mano" "$SALIDA/fiscalpend.txt" "todos los casos pasaron"
espera $PFNEX "Fiscal, horas extra y pluses: base de cotización con tope, solidaridad, pluses que no cotizan, 111 y titular, con cuentas a mano" "$SALIDA/fiscal-nomina-extras.txt" "los [0-9]+ casos pasaron"
espera $PF111 "Fiscal, 111 con 14 pagas: retención al pagar (150 al mes, 300 en junio y diciembre; 450/600/450/600), cuentas a mano" "$SALIDA/fiscal-111-14pagas.txt" "[0-9]+ casos del 111 con 14 pagas pasaron"
espera $PPREM "Premios de fidelidad en dos aparatos: se conservan los dos, sin foto se unen y lo descartado en cartas activas se anota" "$SALIDA/premios-dos-aparatos.txt" "los casos de premios en dos aparatos pasaron"
espera $PFT4 "Fiscal tanda 4: archivar sin pérdida ficticia, bajas con la foto del mes, hoja Personal, 111 por bajas, vencimiento del 202 y extras de mes cerrado, con cuentas a mano" "$SALIDA/fiscal-tanda4.txt" "los [0-9]+ casos pasaron"
espera $PF349 "Fiscal, 349 intracomunitarias, comisiones de delivery en el 347 (con NIF, ISP y umbral) y avisos de módulos, con cuentas a mano" "$SALIDA/fiscal-349-347.txt" "los [0-9]+ casos pasaron"
espera $PMOFC "Vista móvil 18/11: campana por delante del chat, botones de Comandas Cocina que caben (Deshacer compacto), ⋯ de cada carta junto al nombre, horas de los días legibles y cabecera de sección compacta (320-430 y tablet)" "$SALIDA/movilofco.txt" "en orden"
espera $PCAMPIN "Cambio de contraseña: la antigua deja de valer en todos los aparatos (dueño) y el PIN del trabajador sale de la nube" "$SALIDA/cambiocontra.txt" "todos los casos pasaron"
espera $PACCB1 "Acceso y cuentas (bloque 1): cambio de PIN sin cuenta vacía ni PIN viejo resucitado, doble Enter, selector sin negocios ajenos" "$SALIDA/accesob1.txt" "todos los casos pasaron"
espera $PIDAP "Idioma por aparato: cada aparato el suyo, nunca heredado de la nube" "$SALIDA/idiomaap.txt" "todos los casos pasaron"
espera $PNUBER "Prueba real de la nube (ida y vuelta) y sin reservas/pedidos online en su aviso" "$SALIDA/nubereal.txt" "todos los casos pasaron"
espera $PAYGD "Centro de ayuda: dudas grandes, cada tema abre su pregunta, tres idiomas, sin PIN de Gestión" "$SALIDA/ayudagd.txt" "todos los casos pasaron"
espera $PCHATB2 "Chat: leído por negocio y mensaje directo que llega con la ventana abierta" "$SALIDA/chatb2.txt" "todos los casos pasaron"
espera $PAVCS "Avisos cocina↔sala: franja en pantalla que no se pierde, Avisar a cocina, y ticket impreso" "$SALIDA/avisocs.txt" "todos los casos pasaron"
espera $PKDSSH "Comandas de cocina: tickets de distinta altura sin huecos" "$SALIDA/kdssh.txt" "todos los casos pasaron"
espera $PSINCGLO "Sincronía global (Y6): «Visto» y aviso de archivar por negocio, lápida de negocio no pisada, área de empleado, espejo público tras la nube, huella de nube por negocio" "$SALIDA/sincronia-global.txt" "todos los casos pasaron"
espera $PTOPES "Reglas permisivas (sonda de topes, emulador): con las reglas actuales no avisa; con las de antes del endurecimiento avisa sin degradar el espejo; sin residuos; red caída y fallos que no son permiso no avisan" "$SALIDA/topesreglas.txt" "las tres variantes en orden"
espera $PPINH3 "PIN con H3 (PBKDF2): migración perezosa y compatible (H2 se queda), versión vieja sigue entrando, sin WebCrypto, sin código maestro y aviso de PIN corto" "$SALIDA/pinh3.txt" "los [0-9]+ casos pasaron"
espera $PGRUPOA "Pedido en grupo (app): reparto al céntimo, hueco verificado, precios de la carta, «mi parte» con propina, sobrante y hueco falso a «Pagos sin pedido», la mesa no se cierra sola, degradación" "$SALIDA/grupo-cuentas.txt" "los [0-9]+ casos del grupo"
espera $PGRUPOW "Pedido en grupo (web): unirse, borradores sin precios, compartir plato, pagar mi parte, expulsado, desconexión a los 3 min y REST, 5 anchos × 3 idiomas" "$SALIDA/grupo-web.txt" "los [0-9]+ casos de la web de grupo"
espera $PSANEA "Solicitudes públicas saneadas (GG-062): people/fecha/hora/textos validados a la entrada y escapados al pintar; el script inyectado NO se ejecuta" "$SALIDA/solicitud-saneada.txt" "los casos de saneado de solicitudes públicas pasaron"
espera $PSANEW "Web pública saneada (F06): la ficha del negocio la escribe cualquiera, así que horario con HTML, mesas con comillas y plazas con HTML no ejecutan nada" "$SALIDA/web-publica-saneada.txt" "los casos de saneado de la web pública pasaron"
espera $PGUARF "Guardado fiable (A2): saveDB dice si guardó, y un bloque que no se puede fusionar se ve en rojo y no marca la nube al día" "$SALIDA/guardado-fiable.txt" "los casos de guardado fiable pasaron"
espera $PAVNUB "Aviso de nube (A3, norma nº 1): franja roja o ámbar según el estado y los minutos, campana, diagnóstico sin datos personales, 320 px" "$SALIDA/aviso-nube.txt" "los casos del aviso de nube pasaron"
espera $PDOSC "Dos cargas (A3b, norma nº 1): app abierta 2 veces con service worker y CSP reales; el SDK sigue cargando y el SW no intercepta lo ajeno" "$SALIDA/dos-cargas.txt" "la app abre dos veces con el service worker"
espera $PIMPT "Importes (A4, GG-065): «1.250,50» se lee 1250,50, nunca 1,25; vacío y texto no son 0" "$SALIDA/importes.txt" "los casos de lectura de importes pasaron"
espera $PSSF "Selector de negocios sin el hueco vacío «Mi negocio» cuando ya hay uno con licencia (GG-003)" "$SALIDA/selector-sin-fantasma.txt" "los casos del selector sin fantasma pasaron"
espera $PBAT "Mi Negocio al arrancar a tres bandas (GG-082): el ajuste hecho sin conexión no se pierde si otro aparato cambió otras claves" "$SALIDA/business-arranque-tres-bandas.txt" "los casos de Mi Negocio al arrancar a tres bandas pasaron"
espera $PHFU "Historiales de Stock y Personal fusionados por id entre aparatos (GG-053)" "$SALIDA/historiales-fusion.txt" "los casos de historiales fusionados pasaron"
espera $PLLF "Lectura local fallida al arrancar (GG-055): no se escribe el negocio vacío encima de los datos reales" "$SALIDA/lectura-local-fallida.txt" "los casos de lectura local fallida pasaron"
espera $PCCA "Candado del cierre de caja: se suelta cuando la nube confirma la subida y siempre si algo falla (GG-059)" "$SALIDA/cierre-candado.txt" "los casos del candado del cierre de caja pasaron"
espera $POSR "Oyente de solicitudes públicas: si Firebase lo cancela se vuelve a enganchar con espera creciente (GG-064)" "$SALIDA/oyente-solicitudes-reenganche.txt" "los casos del reenganche del oyente de solicitudes pasaron"
espera $POSD "Oyentes de bloques sin duplicar (GG-063): cada reconexión deja un solo juego activo" "$SALIDA/oyentes-sin-duplicar.txt" "los casos de oyentes sin duplicar pasaron"
espera $PPEC "PIN propio del empleado para confirmar acciones delicadas (el del negocio se mantiene; el de otro compañero no vale)" "$SALIDA/pin-empleado-confirma.txt" "los casos del PIN propio del empleado pasaron"
espera $PNNOA "Nombre del negocio entre aparatos: el móvil recibe el nombre puesto en otro aparato" "$SALIDA/nombre-negocio-otro-aparato.txt" "los casos del nombre del negocio entre aparatos pasaron"
espera $PPFA "Puesta a punto sin horario falso y forma jurídica del generador que llega sola al negocio" "$SALIDA/puesta-fiscal-auto.txt" "los casos de puesta a punto y forma jurídica automática pasaron"
espera $PGEN "Generador: emitir licencia con enlace de reservas sin leer la lista issuedCodes (permission_denied)" "$SALIDA/generador-enlace.txt" "los casos del enlace de reservas del generador pasaron"
espera $PQRA "QR antiguo ?mesa= cerrado (GG-032): la web no abre el autopedido y la app descarta el pedido sin token" "$SALIDA/qr-antiguo-cerrado.txt" "los casos del QR antiguo cerrado pasaron"
espera $PCIFA "Clave de cifrado en su propio nodo (C1): info deja de llevarla cuando el propietario puede publicarla aparte; reglas con owners, ownerKeys y cifrado" "$SALIDA/cifrado-aparte.txt" "los casos de la clave de cifrado aparte pasaron"
espera $PALP "Anular una línea ya pagada online (GG-033): el dinero a devolver queda en Pagos sin pedido" "$SALIDA/anular-linea-pagada.txt" "los casos de anular una línea pagada pasaron"
espera $PSDEV "Señal de reserva a devolver (GG-038): cancelación del cliente y borrado marcan la señal pagada" "$SALIDA/senal-devolver.txt" "los casos de señal a devolver pasaron"
espera $PEXNO "Extras con alérgenos, «Ver mañana» en los pedidos de noche y casilla opcional de novedades" "$SALIDA/extras-novedades.txt" "noche sin callejón y novedades con permiso"
espera $PSTPM "Stock: producir una elaboración gasta sus ingredientes y la merma de un plato ya hecho" "$SALIDA/stock-produccion-mermas.txt" "tirar un plato también"
espera $PSCAD "Señal sin pagar: a los 30 minutos se libera la mesa y el pago tardío recupera la reserva o se devuelve" "$SALIDA/senal-caduca.txt" "el pago tardío tiene salida"
espera $PVDA "Vales regalo en dos aparatos (GG-034): los canjes se unen y el saldo no se recupera" "$SALIDA/vales-dos-aparatos.txt" "los casos de vales con dos aparatos pasaron"
espera $PPDT "Pago con tarjeta en dos tablets (GG-037): la comisión no se duplica al sincronizar" "$SALIDA/pago-dos-tablets.txt" "los casos de pago con dos tablets pasaron"
espera $PPETPV "Precio Escandallo → TPV (GG-031): cambiar el PVP llega al precio que cobra el TPV sin abrir la Oferta" "$SALIDA/precio-escandallo-tpv.txt" "los casos de precio Escandallo → TPV pasaron"
espera $PRECP "Reclamar la propiedad del negocio sin correo (C1): capacidad derivada de usuario+PIN, tolerante a reglas antiguas" "$SALIDA/reclamar-propiedad.txt" "los casos de reclamar la propiedad pasaron"
espera $PIDNEG "Identidad del negocio sin correo (C1): segundo aparato del dueño, sesión renovada, aviso discreto con reglas antiguas, reglas con el candado" "$SALIDA/identidad-negocio.txt" "los casos de identidad del negocio pasaron"
espera $PHUE "Huella en los enlaces y QR (GG-076): la web solo envía datos personales si la clave de cifrado y la nube que lee dan la huella del enlace; clave reescrita o borrada y guía a una nube ajena no envían; enlaces antiguos siguen igual; aviso rojo si reclamaron el negocio antes" "$SALIDA/huella-enlace.txt" "Huella del enlace: [0-9]+ casos en orden"
espera $PRPR "Reglas propuestas B1 (GG-015, sin aplicar): solo los dos cambios de ownerAuth, generadas por su script, ninguna copia vigente las lleva y la app ya escribe movedFrom" "$SALIDA/reglas-propuesta.txt" "Reglas propuestas: [0-9]+ casos en orden"
espera $PIDSINPLAT "Las pruebas automáticas no abren la plataforma de producción (43.605 espejos de prueba el 10/12)" "$SALIDA/sin-plataforma.txt" "Sin escribir en la plataforma"
espera $PCMF "Cierre de mes con fecha (A4, GG-024): hora de cierre, fusión entre aparatos y aviso de ventas posteriores" "$SALIDA/cierre-mes-fecha.txt" "los casos del cierre de mes con fecha pasaron"
espera $PDNSP "Datos que no se pierden (A5): archivar solo ejercicios cerrados, jornada con autor, empleado sin acceso a la nube, sucursal sin identidad del padre" "$SALIDA/datos-no-se-pierden.txt" "los casos de datos que no se pierden pasaron"
espera $PFLOC "Fechas locales a las 00:30 de Madrid (A4, GG-026): conciliación, motor fiscal e I+D" "$SALIDA/fechas-locales.txt" "los casos de fechas locales pasaron"
espera $PCPC "Cuenta por comensal con descuento (A4, GG-066): las partes suman el total al céntimo" "$SALIDA/cuenta-por-comensal.txt" "los casos de cuenta por comensal pasaron"
espera $PCDIA "Cierre de caja con ventas de ayer sin arquear (A4, GG-022)" "$SALIDA/cierre-dia-anterior.txt" "los casos del cierre con ventas del día anterior pasaron"
espera $PCSPL "Cierre de caja avisa de cuentas divididas a medias (GG-035)" "$SALIDA/cierre-cuenta-dividida.txt" "el aviso de cuentas divididas abiertas está"
espera $PDT2 "Dinero, tanda 2: sobrante online a devolver y cola de VeriFactu sobre la venta viva (N9, N10)" "$SALIDA/dinero-tanda2.txt" "los casos de dinero de la tanda 2 pasaron"
espera $PCBAJA "Empleado de baja: no ficha, sin turnos ni tareas ni reparto, y solo ve el aviso" "$SALIDA/empleado-baja.txt" "los casos del empleado de baja pasaron"
espera $PCDUP "Negocios: la lista de la cuenta no crea duplicados y cada creación queda anotada" "$SALIDA/negocios-sin-duplicar.txt" "los casos de negocios sin duplicar pasaron"
espera $PCROB "Pedidos y VeriFactu: no se deshace una recepción en mes cerrado y la cola no se queda parada (GG-039, GG-061)" "$SALIDA/pedidos-verifactu-robustez.txt" "los casos de robustez de pedidos y VeriFactu pasaron"
espera $PCAF1 "Acceso del propietario: PIN actual al cambiar, PIN corto obligatorio, conexión a los 7 días con emergencia (DT-016 a DT-018)" "$SALIDA/acceso-fase1.txt" "los casos del acceso del propietario fase 1 pasaron"
espera $PCML "Medir listas grandes y avisar sin borrar nada (GG-068)" "$SALIDA/medir-listas.txt" "los casos de medir listas pasaron"
espera $PCNSR "Nodos de public/{id}/ sin regla: nada escribe donde las reglas rechazan; aviso de saturación muerto retirado (GG-050)" "$SALIDA/nodos-sin-regla.txt" "los casos de nodos sin regla pasaron"
espera $PCPMX "Pago mixto: efectivo + tarjeta suman exactamente la cuenta (la tarjeta absorbe el céntimo de tolerancia) y base + cuota de VeriFactu = total (GG-067)" "$SALIDA/pago-mixto-exacto.txt" "los casos de pago mixto exacto pasaron"
espera $PCIVT "IVA por ticket redondeado: 303, Panel y libro suman lo mismo (GG-025)" "$SALIDA/iva-por-ticket.txt" "los casos del IVA por ticket pasaron"
espera $PCCND "Copia diaria en la nube del propio negocio (T-026)" "$SALIDA/copia-nube-diaria.txt" "los casos de la copia diaria en la nube pasaron"
espera $PCTCO "Pedido pagado online al que se añade algo: ticket original intacto y segundo ticket (GG-036)" "$SALIDA/ticket-complemento.txt" "los casos del segundo ticket por lo añadido pasaron"
espera $PCPLA "Admin: mantenimiento de la plataforma con copia previa y confirmación (GG-042)" "$SALIDA/plataforma-admin.txt" "las barandillas del mantenimiento de la plataforma están"
espera $PCLIMP "Admin: limpiar espejos de prueba solo borra lo que está fuera de toda duda, con copia, doble confirmación y número (GG-042b)" "$SALIDA/plataforma-limpieza.txt" "la limpieza de espejos de prueba solo borra lo que está fuera de toda duda"
espera $PCP3XSS "Panel del coach: lo que llega de la nube de un negocio no ejecuta nada (día, id de objetivo, imagen, criterios) y solo se conecta a una Firebase real (N1)" "$SALIDA/plan360-xss.txt" "los casos de XSS del panel del coach pasaron"
espera $PST3 "Sincronización, tanda 3 (N1-N8): lo borrado sin nube no resucita, ventas con cierre sin subir se conservan, línea de comanda anulada no vuelve, oyente de la web tras SDK tardío, negocio quitado con cambios sin subir, hora del negocio, candado del cierre" "$SALIDA/sync-tanda3.txt" "los casos de la tanda 3 de sincronización pasaron"
espera $PEAV "Espejo público: republicar la ficha no borra el latido «hay alguien mirando la app» (appVistaTs)" "$SALIDA/espejo-appvista.txt" "el espejo conserva el latido de la app"
espera $PWCP "Web de reservas: caché de 10 min de la guía de la plataforma y del estado de Stripe; un fallo o un «no existe» nunca se cachea" "$SALIDA/web-cache-plataforma.txt" "la web de reservas cachea lo bueno y nunca un fallo"
espera $PDESC "Cambios descartados en un conflicto de sincronización (T6, GG-080/081): una edición pisada por la nube o un borrado que gana a una edición se anota (campo, valor perdido, valor ganador) y sale en la campana, sin cambiar quién gana, sin ruido, sin bucle de subida y con tope de 50" "$SALIDA/descartes-sync.txt" "cambios descartados en un conflicto de sincronización: todo en orden"
espera $PCSR "Catálogo de materia prima sin repetidos (GG-123): la siembra usa ids fijos (dos aparatos no duplican el catálogo) y Mega Lista avisa de posibles duplicados y los fusiona sin perder precios, stock ni recetas" "$SALIDA/catalogo-sin-repetidos.txt" "los casos del catálogo sin repetidos pasaron"
espera $PRDOM "Recibo domiciliado de proveedores (GG-122): sin aviso de pago pendiente, fecha de cargo en gastos y previsión, datos antiguos como siempre" "$SALIDA/recibo-domiciliado.txt" "los casos del recibo domiciliado de proveedores pasaron"
espera $PFOV "Segundo servidor con conmutación (GG-120): cloud-init de la fase 2 generado sin tocar la fase 1, cliente con dos direcciones, límites medidos, vigilante del DNS, Caddy del par y copia sin red" "$SALIDA/failover-dns.txt" "el segundo servidor con conmutación: generador"
espera $PARE "Aviso de recibos (GG-126): gasto fijo con «avisar N días antes» y compra con vencimiento avisan en la campana a su tiempo, respetan periodicidad y mes sin datos, caducan al pasar el día, el domiciliado avisa el día del cargo sin pedir pagar y los datos antiguos no cambian" "$SALIDA/aviso-recibos.txt" "Todo bien: aviso de recibos"
espera $POBJ "Objetivos por periodo (GG-127): ventas, resultado, food cost y tickets por mes, trimestre y año con cuentas a mano, ritmo previsto, semáforo, Gestión Económica, Panel y móvil en 5 anchos" "$SALIDA/objetivos.txt" "Todo bien: objetivos por periodo"
espera $PVACC "Ventanas accesibles: toda ventana es un diálogo (role, aria-modal, título), el foco entra y vuelve, Tab queda atrapado y Escape cierra por el camino de tocar fuera" "$SALIDA/ventanas-accesibles.txt" "Todas las ventanas son diálogos accesibles"
espera $PAZAR "120 cuentas al azar (2×1, combos, vales, propinas, partes, mixto): cada céntimo cuadra en ticket, IVA, cierre, stock y vale" "$SALIDA/dinero-azar.txt" "los cobros al azar cuadran"
espera $PANO "Nochevieja con la app abierta: ventas, tickets y cierre en su sitio, y aviso de tablas oficiales de otro año" "$SALIDA/ano-nuevo.txt" "el cambio de año no rompe nada"
espera $PRECI "Editar y recargar al instante no pierde el cambio; con el disco lleno avisa y sigue guardando" "$SALIDA/recarga-inmediata.txt" "se queda en el aparato"
espera $PTPVJ "TPV: juntar mesas y dividir la cuenta con dinero ya puesto (señal, QR, pagos por móvil)" "$SALIDA/tpv-juntar-dividir.txt" "todos los casos de juntar y dividir pasaron"
espera $PCOMH "Compras: totales históricos, corrección de lo recibido, abonos, facturas repetidas y atrasadas" "$SALIDA/compras-historico.txt" "todos los casos de compras pasaron"
espera $PCOCU "Cocina: cambiar de unidad convierte escandallo y stock; precios por gramo exactos" "$SALIDA/cocina-unidades.txt" "todos los casos de unidades de cocina pasaron"
espera $PALET "Alérgenos: la misma verdad en carta pública, comanda, TPV y lista de la inspección" "$SALIDA/alergenos-todas.txt" "todos los casos de alérgenos en todas las pantallas pasaron"
espera $PRCFI "Reservas, clientes y papelera: señal a mano, tickets anulados, +34, RGPD y restaurar con sus usos" "$SALIDA/reservas-clientes-fino.txt" "todos los casos de reservas, clientes y papelera pasaron"
espera $PMEDN "Turnos que pasan de medianoche y antelación en la web pública y en la app" "$SALIDA/turnos-medianoche.txt" "todos los casos de turnos de medianoche pasaron"
espera $PFICF "Personal y limpieza: turno partido, salida olvidada, propinas de madrugada, día 31" "$SALIDA/fichajes-limpieza-fino.txt" "Personal y limpieza, en verde"
espera $PTVAC "Turnos, vacaciones aprobadas, cambios de turno y nota de traspaso" "$SALIDA/turnos-vacaciones-fino.txt" "Turnos, vacaciones y nota de traspaso, en verde"
espera $PRTEL "Monedero del repartidor de noche, pedido por teléfono, autopausa y vale de pedido anulado" "$SALIDA/reparto-telefono-fino.txt" "Reparto y pedidos por teléfono, en verde"
espera $PESCNU "Lo que se está escribiendo no se borra cuando llega un cambio de otro aparato (todas las pantallas)" "$SALIDA/escribir-con-nube.txt" "✅ escribir con la nube en marcha"
espera $PRESCO "Restaurar una copia: vuelve lo borrado y lo roto, y no se toca lo posterior, el PIN ni la nube" "$SALIDA/restaurar-copia.txt" "✅ restaurar copia"
espera $PWPF "Web pública: el pago falla o se cancela → se suelta la mesa y se puede reintentar" "$SALIDA/web-pago-fallido.txt" "ok, 0 fallos"
espera $PMNML "Mi Negocio: mesas sin repetir, zonas que se juntan, reservas avisadas, logo ligero, Excel sin fórmulas y repartidor con dinero" "$SALIDA/mi-negocio-mesas-logo.txt" "✅ mi negocio: mesas, logo y descargas"
espera $PVCOH "Ventas hoy, margen, camarero, cliente y Panel: la misma cifra, sin anulados ni propina" "$SALIDA/ventas-coherentes.txt" "Ventas coherentes: todos los casos pasaron"
espera $PTPVU "TPV: añadir y quitar unidades (menús, pagado online, hora feliz, cupo, cocina y raciones)" "$SALIDA/tpv-unidades.txt" "todos los casos de unidades de la comanda pasaron"
espera $PREMA "Remates de la auditoría: Panel compara lo comparable, formatos, recordatorios, Mi Negocio, comanda legible, contadores de dos aparatos y demo" "$SALIDA/remates-auditoria.txt" "todos los casos pasaron"
espera $PROBO "Robot: 780 toques al azar en tres campañas (móvil, ordenador y tablet; es, ca y en; con datos y vacío) sin un solo error ni pantalla rota" "$SALIDA/robot.txt" "El robot no ha roto nada"
espera $PCJMV "Caja: entradas y salidas de efectivo, que explican el cajón y entran en un cierre y solo en uno" "$SALIDA/caja-movimientos.txt" "Entradas y salidas de caja, en verde"
espera $PFREN "Freno a los intentos de PIN: 5 fallos seguidos y espera de 30 s que se dobla (tope 5 min) en los nueve campos donde se teclea un PIN; por persona y aparato, aguanta recargar y cambios de hora, y nunca para el servicio" "$SALIDA/pin-freno.txt" "freno a los intentos de PIN"
espera $PTABL "Tablas oficiales por año: 2026 y 2027 cada una con lo suyo (salario mínimo, cotizaciones, retenciones, módulos, difícil justificación, 130 al 19 %), el aviso nombra lo que falta, y las nóminas pasan solas al año nuevo sin mover los meses de antes" "$SALIDA/tablas-oficiales.txt" "las tablas oficiales van cada una con su año"
espera $PTECL "Teclado del móvil abierto: la pantalla útil se queda en ~45 % y aun así se puede terminar (llegar al botón de guardar) cualquier formulario" "$SALIDA/teclado.txt" "con el teclado abierto se puede terminar cualquier formulario"
espera $PVT360 "Todas las ventanas de la app (57, pulsando los botones de cada pantalla) a 360 px: nada cortado, palabras partidas, letra < 11 px, toque < 36 px (28 px en la comanda del TPV) ni campos < 16 px" "$SALIDA/ventanas-todas-360.txt" "ventanas sin hallazgos a 360px"
espera $PINFP "Informes de personal: horas nocturnas, en domingo y en festivo, retrasos, de más y de menos, vacaciones puestas a mano, pluses, festivos del BOE, papel, Excel y paso a la nómina, con cifras hechas a mano" "$SALIDA/informes-personal.txt" "Sin errores"
espera $PVT1280 "Todas las ventanas de la app (59) a 1280 px, con los mismos criterios" "$SALIDA/ventanas-todas-1280.txt" "ventanas sin hallazgos a 1280px"
exit $FALLOS
