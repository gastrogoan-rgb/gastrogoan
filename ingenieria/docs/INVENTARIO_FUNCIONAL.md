# Inventario funcional

Estado: **EN VALIDACIÓN** · fase F01 · 2/12/2026

69 funcionalidades en 13 áreas, sacadas del código (no de la documentación) por tres lectores en paralelo y revisadas por Claude. La lista con su estado y sus incidencias está en el Control Center (pestaña Inventario) y en `ingenieria/datos/estado.json → modulos`.

**Qué significa «inventariado»:** de cada funcionalidad se sabe qué funciones la hacen (fichero:línea), qué datos lee y escribe, cómo se comporta con y sin conexión, quién puede usarla y qué pruebas la cubren. **No** significa auditada: eso es F03-F12.

**Qué es comprobación de Claude y qué no:** los hallazgos marcados «Comprobado por Claude» en las incidencias se han leído en el código o en las reglas. El resto vienen de la lectura de los agentes y están «EN ANÁLISIS, pendiente de verificar».

## Áreas

| Área | Funcionalidades | Ficheros principales |
|---|---|---|
| Acceso | Propietario, empleado, cambio de PIN, GGGG, email, canje, revocación, selector, sucursales | js/core.js |
| Nube | Configuración, sincronización por bloques, lápidas, ventas una a una, espejo público, service workers, copias | js/core.js, js/ventas-nube.js, sw.js, sw-reservas.js |
| Plataforma | Panel de admin, panel del coach, Worker de pagos, Worker de pedidos externos | generador-licencias.html, admin-panel/, worker/ |
| Cocina | Oferta, Escandallo, Fichas, Mega Lista, Proveedores, Pedidos, Stock, Comandas | js/menu.js, js/recipes.js, js/finance.js, js/operations.js, js/tpv.js |
| Sala | TPV (mesas, cobro, anulaciones), cierre de caja, delivery, reservas, clientes y vales, QR y grupo | js/tpv.js, js/tpv-sala.js, js/entregas.js, js/reservas.js, js/clientes.js, js/grupo-mesa.js |
| Web pública | Reservar, pedir y pagar, seguimiento, NPS | reservagastrogoan.html |
| Gestión | Panel, avisos, Gestión Económica (10 pestañas), conciliación, cierre de mes, motor fiscal | js/hr.js, js/finance.js, js/panel.js, js/motor-fiscal.js |
| Personal | Horarios, fichajes, vacaciones, Mi puesto | js/hr.js, js/app.js |
| APPCC | Limpieza, temperaturas, alérgenos, plagas, mantenimiento | js/app.js |
| Marketing | Promoción, Novedades | js/app.js, js/novedades.js |
| IA | I+D, Pregúntale a tus números | js/idr.js |
| Coach | Plan 360º, mantenimiento | js/app.js |
| Transversal | Mi Negocio, chat, manual y tour, idiomas, impresión | js/app.js, js/ui.js, js/manual.js, js/i18n.js |

## Funciones de riesgo SIN ninguna prueba (según los lectores; por confirmar)

`addSucursal`, `addNewBusiness`, `doFichaje`, `saveEditedFichaje`, `applyBulkTurno`, `ownerApproveTurnoSwap`, `pruneLimpiezaLogs`, `openTipsSplitModal`, `fiscalMarcarGuardar`, `changeOwnerPin`, `revisarPreciosPedidoPublico`, `recibirPedidoMesaQr`, `grupoVerificarSolicitud`, `apuntarVentaPagoOnline`, `cerrarMesaPagadaQr`, `discountStockForOrder`, `canjearValeEnCobro`, `saveReservation`, `saveMenu`, `submitNps`, `submitReservationChange`, `cancelMyReservation`.

Pruebas de emulador que existen pero **no corren en la batería** (solo con `SOLO=`): gggg-reset, acceso-email, version-vieja, csp-nube, cobro, parpadeo.

## Discrepancias entre CLAUDE.md y el código (a corregir en la documentación)

1. Orden del build: CLAUDE.md lista 12 ficheros; `build.sh` concatena 27.
2. La plataforma guarda mucho más que licencias y espejo (cuentas, reclamaciones, revocados, guías, coach, pagos, registro del admin).
3. Revocación: además de `revoked-licenses.json` (por tenantId) consulta `revokedCodes/{code}`.
4. La sesión no lleva `ts`; lleva `slotId` en empleados.
5. `database.rules.propuesta.json` ya NO es copia de las reglas de la plataforma (le falta `coaching360` y difiere en `issuedCodes`); ninguna prueba las compara.
6. CLAUDE.md se contradice sobre `tenantLookup` (las reglas actuales sí impiden sobrescribirlo).
7. El generador se publica en admin.gastrogoan.com aunque CLAUDE.md dice «nunca publicar».
8. Sucursal: clona `business` entero, no solo carta y recetas (GG-018).
9. El pedido en grupo, el tablero de listos, códigos promocionales, compensación, tarifas por zona y autopausa **están hechos**; CLAUDE.md los da por pendientes en dos sitios.
10. Los QR ya se dibujan en local; el alias de QR ya existe.
11. `pago_mesa` lo sigue usando la web para «pagar mi parte» en grupo.
12. Comentarios obsoletos en tpv.js sobre dos cobros de la misma mesa y sobre el PIN al bajar cantidades.
13. Gestión «sin PIN alternativo»: `ownerUnlocked` también abre Gestión y lo activa el tour.
14. «Nunca toISOString para fechas»: sigue usándose en conciliación, motor fiscal e I+D (GG-026).
15. APPCC: el comentario dice 1 año; se conservan 9-12 meses (GG-021).
16. Reparto de propinas: sigue usando la ventana de tiempo que el cierre de caja abandonó.
17. `fmtMoney`/`fmtNum` siguen fijos en `es-ES`.
18. Un empleado con edición ve los datos de contacto de los clientes en Novedades.
19. I+D: oculto para el empleado sin edición, pero se puede entrar navegando directamente.
