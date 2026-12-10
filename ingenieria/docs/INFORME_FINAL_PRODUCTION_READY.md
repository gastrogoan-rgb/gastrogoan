# Informe final de preparación para producción (F17)

Estado a 10/12/2026: **NO SE PUEDE EMITIR el visto bueno «listo para producción a escala»**. El prompt maestro exige no declararlo sin pruebas; hay bloqueos que no dependen de ingeniería y hallazgos de la auditoría del 9/12 aún en validación.

## Veredicto honesto
GastroGoan está **publicado** (sello de versión 10/12/2026 09:39, `deploy/app/public/version.json`) y lo usa **un solo cliente real, de forma ligera; no hay licencias vendidas** (DT-013, dicho por el dueño). La auditoría de diciembre ha cerrado la mayor parte del riesgo de pérdida silenciosa de datos y de dinero detectado, pero:
- **no** hay una sola incidencia P0 VALIDADA: de 6 P0 abiertas, 4 están EN VALIDACIÓN (GG-001, 002, 098, 099) y 2 CON INCIDENCIAS (GG-015 y GG-076, que dependen de reglas de Firebase que pega el dueño);
- solo **1 de 118** incidencias consta VALIDADA (GG-014); el resto de las cerradas están REPARADAS (arreglo + prueba, sin confirmación en uso real);
- las tandas 4 (fiscal) y 5 (escala) del plan del 9/12 siguen en rama, **pendientes de batería** (GG-111, 112, 113 EN REPARACIÓN).

## Cerrado (REPARADO; evidencia en `estado.json`, no re-ejecutada en esta revisión)
- **Sincronización:** foto base persistente (GG-049/052), guardado fiable (GG-057/058), aviso rojo si la nube no sincroniza (GG-051/056), lápidas al arrancar sin nube (GG-107), oyentes (GG-063/064/109), `DB.business` a tres bandas (GG-082), cierre de mes con fecha (GG-024).
- **Dinero:** importes con punto de miles (GG-065), cierre de caja con ventas de ayer (GG-022), cuenta por comensal (GG-066), vales (GG-034/103), comisión duplicada con dos tablets (GG-037), línea pagada anulada (GG-033), cuenta dividida (GG-035/101), señal a devolver (GG-038), precio Escandallo → TPV (GG-031), IVA por ticket (GG-025).
- **Seguridad y datos:** XSS app y web pública (GG-062), panel del coach y ids de la web (GG-098/099, publicados el 9/12), acceso del propietario (GG-016/079, conexión a los 7 días), empleado y sucursal (GG-017/018), archivar solo ejercicios cerrados (GG-020), APPCC a 12 meses (GG-021), copia de la plataforma cifrada y restaurada en emulador (GG-007).

## Bloqueos para declarar «listo» (con quién)
| Bloqueo | Quién |
|---|---|
| Críticos de identidad GG-004, 015, 029, 076 (y 054, 069-073): demostrados con el emulador; las reglas nuevas ya están en `reglas/*.json` pero **el dueño debe pegarlas en cada proyecto** y la regla B1 de GG-015 ni siquiera está escrita en el repositorio (falta `movedFrom` en la app y en `reglas-de-la-plataforma.json`) | Ingeniería (B1) + dueño |
| Sincronización: edición simultánea del MISMO bloque o registro (GG-083/080/115) sin reparar; decisión del 10/12: avisar de lo descartado en vez de reescribir la fusión (tanda 6, sin verificar) | Ingeniería |
| VeriFactu (GG-067/118): la app no debe venderse como cumplidora | Empresa externa (diciembre) |
| Worker de pagos: nada prueba que lo desplegado coincida con el repositorio (GG-044) ni que funcione con Stripe real (T-012) | Dueño (clave de pruebas) |
| GG-002: datos de un cliente real sin recuperar (aparcado) | Dueño |
| Revisión independiente y asesor legal (RGPD, condiciones, contratos, plazos) | Terceros |
| Barrido funcional pantalla a pantalla (T-014) | Dueño + ingeniería |
| Disponibilidad: un servidor de reservas, 2.º servidor previsto el 9/12 sin constancia (GG-047), Cloudflare/GitHub/Hetzner no inspeccionados (T-011) | Dueño |
| Rendimiento con carga real y accesibilidad con lector (ver fichas F11/F12) | Ingeniería con límites declarados |

## Fallos conocidos de la batería (no ocultos; recuento de hoy no medido)
GG-040 (`demo`, `fiscal-motor` según la fecha; `panel-v2` y `avisos-campana` con valores fijos), `plan360-sync` del emulador (GG-085), `espejo-sesion` inestable (GG-088), y fallos bajo carga de «puesta a punto» y Manual/Tour (GG-084, GG-089). Un único fallo está aceptado a conciencia en `todo.sh` (🟡, botones compactos de Comandas). Ninguno de los conocidos toca dinero ni sincronización.

## Incoherencias del propio panel
`meta.veredicto` y la cabecera del informe generado todavía citan GG-049 como P0 abierto (figura REPARADO) y el informe marca F07-F12 y F16-F19 como NO INICIADO pese a existir su documentación. Hasta reescribirlos con `cc.mjs`, no deben leerse como estado real.
