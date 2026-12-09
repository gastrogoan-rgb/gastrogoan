# Plan de reparación tras la auditoría (9/12/2026)

Origen: informes A1-A4, B, C en el scratchpad de la sesión (`.../scratchpad/auditoria/`).
Autorizado por el dueño el 9/12: «arregla todo lo que ha encontrado la auditoría y lo pendiente del plan maestro».

## Reglas de cada tanda
1. Primero la prueba que FALLA sin el arreglo; después el arreglo.
2. Cambios mínimos y localizados; sin rediseñar la sincronización (C2 sigue sin decidir).
3. Batería completa (`test/todo.sh`, solo los fallos conocidos) y emulador sin fallos nuevos; dos aparatos si toca dinero o sincronización.
4. Se publica en `main` solo si todo está limpio (pipeline `publicar-bN.sh`). Nunca se sube `ingenieria/` ni pruebas de ataque.
5. Sin tocar reglas de Firebase en producción (las pega el dueño).

## Tandas
- **T1 Seguridad (P0)**: XSS panel del coach (`admin-panel/plan360.html`: day, img.data, id de objetivos, remoteBiz, databaseURL), XSS web de reservas (ids de platos/menús/opciones/extras/carpetas: `idSeguro` + escape), reabrir GG-075, protección del botón «Borrar» de Plataforma.
- **T2 Dinero**: cuenta dividida con partes pagadas (bloquear cambios + comprobar cobrado = total), tope de saldo del vale y devolución que no se deshace al sincronizar, venta online recogida con propina (complemento, no rehacer), código promocional con envío, redondeo de reparto y IVA con descuento.
- **T3 Sincronización**: venta modificada sin subir (vnProcesar), lápidas antes de fundir al arrancar sin nube, lápida por línea de comanda, oyente de solicitudes web tras SDK tardío, «Quitar negocio de este dispositivo» sin borrar lo no subido.
- **T4 Fiscal**: archivar sin perder el año anterior (IS/202), bajas con el sueldo de su fecha, 202 con vencimiento en la previsión, hoja Personal y 111 con bajas, horas extra en mes cerrado.
- **T5 Escala**: aviso (no silencio) cuando la copia diaria supera 7 MB; medir y reducir descargas en cada apertura.

## Decisiones del dueño aún abiertas
- GGGG (toma de cuenta): se mantiene como decidió. 
- C2: no se toca la fusión por registro.
