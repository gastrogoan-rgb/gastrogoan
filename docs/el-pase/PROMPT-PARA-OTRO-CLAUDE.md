# El Pase · texto para abrir la sesión nueva

Copiar y pegar tal cual en la sesión nueva de Claude, con el repositorio ya conectado y **los dos ficheros adjuntos**: `el-pase-completo.zip` y `llave-el-pase.txt` (el zip también trae la llave; basta con uno de los dos, el zip es lo normal).

---

Vamos a seguir con El Pase, el programa de consultoría de 30 días de GastroGoan. Antes de proponer nada:

1. Ve a la rama `claude/beautiful-dijkstra-58bru6` y lee `docs/el-pase/LEEME.md`.
2. Abre el paquete en una carpeta temporal de esta sesión, nunca dentro del repositorio: `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in docs/el-pase/el-pase.cifrado -pass file:<ruta de la llave>/llave-el-pase.txt | tar xz -C <carpeta temporal>`. Si te adjunto el zip, descomprímelo igual en la carpeta temporal.
3. Dentro del paquete lee **`el-pase/CONTINUIDAD.md` primero**, luego `LEEME-PRIMERO.md`. Ahí están mis normas, lo hecho y cómo se publica.
4. Cumple mis normas sin excepción: primero piensas y me lo enseñas en el chat, corto, con un argumento en contra que no sea ni el tiempo ni el número de puntos ni si la página está abierta. Sin mi ok no tocas código ni subes nada. Con mi ok, lo haces entero y probado.
5. La siguiente carta es **Calidad**. Antes de escribir nada, pregúntame por lo que tengo que pegarte (lo de ChatGPT y lo de Kosno), y propón el plan.

Al acabar cada tanda: cifra de nuevo el paquete con la misma llave, comprueba que se abre y que `h/junta.sh` funciona, y dame el zip nuevo. Nunca subas el zip ni la llave al repositorio.
