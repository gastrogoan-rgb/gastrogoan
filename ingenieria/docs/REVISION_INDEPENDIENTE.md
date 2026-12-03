# Revisión independiente (F18)

Estado: **PREPARADO EL PAQUETE; NO HECHA**. Esta auditoría NO es una certificación externa ni sustituye una revisión humana.

## Qué se entrega al revisor
- `ingenieria/docs/*.md` (arquitectura, inventario, plan, diseño de reglas e identidad, incidencias) y `ingenieria/datos/estado.json` (todas las incidencias con evidencia).
- Reproducibles: `bash test/todo.sh`, `bash test/emulador/run.sh`, `run-aislamiento.sh`, `run-suplantacion.sh`, `run-sync-escenarios.sh`, `run-capacidad-dueno.sh` (cada ataque se demuestra con el emulador y las reglas reales).
- Reglas: `reglas/` (3 copias idénticas, vigiladas por `test/reglas.mjs`) y las candidatas generadas por `test/emulador/reglas-candidatas-capacidad.mjs`.

## Qué debe mirar un humano (no automatizable aquí)
Reglas de Firebase antes/después con datos reales de un negocio; el Worker de pagos desplegado (no solo el fichero); configuración de Cloudflare, DNS y Hetzner; RGPD y contratos; VeriFactu; accesibilidad real; un pentest del flujo de cuentas (`ownerAuth`, `codeClaims`, GGGG).

## Regla
Todo lo que el revisor señale entra en el registro como incidencia con su evidencia; lo que contradiga lo escrito aquí manda el revisor.
