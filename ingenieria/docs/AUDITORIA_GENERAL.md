# Auditoría general de GastroGoan

Estado: **EN ANÁLISIS**

Documento índice. El detalle vive en los demás documentos de esta carpeta y el estado de cada elemento en `ingenieria/datos/estado.json` (lo enseña el Control Center).

## Qué es GastroGoan técnicamente (verificado contra el repositorio el 2/12)
- Aplicación 100 % de navegador: 26 ficheros JS (~82.000 líneas, ~3.000 funciones) que `build.sh` concatena en UN solo `<script>` dentro de `dist/index.html`.
- Datos en IndexedDB de cada aparato y en una nube Firebase (Realtime Database) **por negocio**, en la cuenta de cada negocio.
- Proyecto central `plataforma-gastrogoan`: licencias, cuentas de propietario, reclamaciones de códigos, guía de la web pública, registro del panel de admin.
- Web pública de reservas/pedidos (`reservagastrogoan.html`), panel de admin (`generador-licencias.html` → `admin.gastrogoan.com/app.html`), Worker de pagos de Stripe en Cloudflare, service workers (`sw.js`, `sw-reservas.js`).
- Publicación: Cloudflare Pages desde `main`; la web de reservas además desde un servidor propio en Hetzner.
- 275 pruebas en `test/` + 21 contra el emulador oficial de Firebase.

## Veredicto actual
**No preparado para comercialización general.** Motivos (ver incidencias): un fallo de sincronización con un cliente real recién corregido y sin validar del todo (GG-001/002), el código de licencia como credencial permanente (GG-004), ninguna copia de seguridad con restauración probada (GG-007).

## Riesgos del encargo (§3.2) y su estado
| # | Riesgo | Estado | Dónde |
|---|---|---|---|
| 1 | Código de licencia como contraseña permanente | **Confirmado por las reglas** (P1) | GG-004 |
| 2 | Generador en el repositorio público | **Confirmado** (P2; no permite emitir licencias) | GG-006 |
| 3 | Sin copias programadas de la plataforma | Sin evidencia de que existan; falta mirar la consola | GG-007 |
| 4 | Pérdida si se borra el Firebase de un negocio | Por investigar en F09 | GG-007 |
| 5 | Copias que dependen de cada aparato | Confirmado para los negocios | Backups |
| 6 | Conflictos, duplicados o pérdidas en la sincronización | Hubo casos reales (GG-001, GG-003, GG-013) | F05 |
| 7 | Recuperación tras mucho tiempo sin conexión | Por probar | T-008 |
| 8 | Dependencia de proveedores | Por documentar | F07 |
