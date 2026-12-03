# Guía: pegar las reglas nuevas de Firebase (la hace el dueño)

Estado: **PREPARADA, NO APLICADA** · 3/12/2026. Nada de esto se ha tocado en ningún proyecto de Firebase.

## Qué cambia y por qué
Las reglas nuevas añaden tres nodos en `public/{publicId}`: `owners`, `ownerKeys` y `cifrado`. Con ellas, la **clave de cifrado de las solicitudes** de un negocio solo la puede escribir su propietario (hoy cualquiera con el enlace público puede cambiarla y así anular el cifrado, GG-076). Todo lo demás (carta, aforo, reservas de clientes, pedidos, QR de mesa) **sigue funcionando igual**.

## Cuándo (orden obligatorio)
1. La app con `ggReclamarPropiedad` y `cifrado` ya está publicada (sellos del 03/12). Los aparatos la reciben solos en horas.
2. **Espera unos días** y abre la app del negocio como propietario (con usuario y PIN) en el aparato principal del local: así el negocio queda «reclamado» cuando las reglas ya estén.
3. Entonces pega las reglas (abajo). Si lo haces antes, no se rompe nada: la app lo intenta cada 6 horas.

## Cómo (cada proyecto de Firebase, uno por negocio y el de la plataforma)
1. Firebase Console → tu proyecto → **Realtime Database** → pestaña **Reglas**.
2. **Antes de cambiar nada, copia las reglas actuales a un archivo** (es tu vuelta atrás).
3. Pega el contenido de `reglas/reglas-de-cada-negocio.json` (para un negocio) o de `reglas/reglas-de-la-plataforma.json` (para `plataforma-gastrogoan`). El asistente «Actualizar mis reglas» de la app también lo copia solo.
4. **Publicar**.

## Cómo comprobar que ha ido bien (5 minutos)
- Abre la web de reservas del negocio y haz una reserva de prueba: debe llegar a la app.
- En la app, Mi Negocio no debe mostrar avisos rojos de reglas.
- En el panel, la incidencia GG-076 se pasa a validada solo cuando `test/emulador/run-capacidad-dueno.sh` pase contra el proyecto (o con la comprobación manual: desde una ventana de incógnito no se puede escribir en `public/<id>/cifrado`).

## Si algo va mal
Vuelve a pegar el archivo que guardaste en el paso 2. La app sigue funcionando con las reglas antiguas (la clave se queda en `info`, como hoy).

## Límite honesto
Gana quien reclame el negocio primero. Reclámalo tú pronto, antes de compartir el enlace público de un negocio nuevo.
