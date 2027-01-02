# El Pase · cómo seguir desde cualquier cuenta de Claude

Actualizado el **2/01/2027** (por la tarde). Aquí no hay método ni datos de nadie: el repositorio es público. El trabajo entero va cifrado al lado, en `el-pase.cifrado`.

## Para el dueño: qué hacer en la cuenta nueva
1. En la cuenta nueva, conectar el mismo GitHub de siempre y abrir una sesión con este repositorio.
2. Adjuntar en el chat **`el-pase-completo.zip`** (la versión de hoy 2/01/2027 o posterior; el que tenías antes no tiene `CONTINUIDAD.md`).
3. Pegar el texto de `docs/el-pase/PROMPT-PARA-OTRO-CLAUDE.md` (está en la rama `claude/beautiful-dijkstra-58bru6`, no en la principal). Sus normas y lo hecho están dentro del paquete, en `el-pase/CONTINUIDAD.md`.

Dentro del zip va también la llave. Si no encuentras el zip, sirve `llave-el-pase.txt`, adjuntada como fichero: con ella se abre el `el-pase.cifrado` de aquí. **Sin el zip y sin la llave, lo de dentro no se puede recuperar.** Ninguno de los dos se sube nunca a GitHub.

## Para Claude: abrirlo
```
openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in docs/el-pase/el-pase.cifrado -pass file:<ruta>/llave-el-pase.txt | tar xz -C <carpeta de trabajo>
```
Siempre en la carpeta temporal de la sesión, **nunca dentro del repositorio**. Después, leer `el-pase/LEEME-PRIMERO.md`: qué es cada carpeta, cómo se monta, qué pruebas hay y cómo se hace la carta siguiente.

Al terminar un trabajo, volver a guardarlo con **la misma llave** (si él la ha adjuntado) y darle el zip nuevo:
```
tar -czf el-pase.tar.gz el-pase
openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt -in el-pase.tar.gz -out docs/el-pase/el-pase.cifrado -pass file:<ruta>/llave-el-pase.txt
```
Comprobar que se abre y que `h/junta.sh` funciona **antes** de subirlo. Si la llave no está, no inventar otra sin decírselo: se le da el zip y se le pregunta.

## Dónde está todo
| Qué | Dónde |
|---|---|
| Las cartas por dentro, que es lo que se está haciendo | Página privada «El Pase, las ocho primeras cartas», en la cuenta donde se hizo: https://claude.ai/artifact/3hRDEF6rLdYWazU2DapVTx . Otra cuenta no la puede abrir ni cambiar: se crea una nueva, privada, con el paquete |
| Negocios guardados dentro de esa página | En la base de datos de la propia página. **No van en el paquete.** Si se ha guardado alguno de verdad, sacarlo desde la página antes de dejar la cuenta |
| **El programa entero** (interfaz y cartas juntas) | https://el-pase.pages.dev (con `?ejemplo`, datos inventados). Abierto y sin llave por decisión del dueño (2/01/2027). Cómo se sube, en `LEEME-PRIMERO.md` del paquete |
| Lo que la app le pasa a El Pase | `js/pase-datos.js` y el apartado «El Pase ↔ la app» de `CLAUDE.md` |

## Cómo va
**Hechas, en la página privada (8 de 16):** Concepto, Oferta, Captación, Venta, Producción, Entrega, Fidelizar, Medir y corregir. Todas vistas en ordenador, tablet y móvil.
**Faltan (8):** Calidad, Valor humano, Diferenciación, Finanzas, Tú, Conocimiento, Alianzas, Administración. Después, las 16 negras.

## Cómo se trabaja con él
- Primero se piensa y se le propone en el chat, corto. Sin su ok no se hace. Con su ok, se hace entero.
- Él pega lo de ChatGPT y lo de su ficha de Kosno. **Todo tiene que quedar dentro**, sin repetir lo que ya está en otra carta. De Kosno, solo preguntas y etiquetas genéricas; nunca datos de un cliente.
- Cada carta abre con su objetivo, y cada punto termina en algo que se hace con ese dato (`CLAUDE.md`, normas de las cartas).
- **Cada punto tiene dos vistas** (2/01/2027): la del negocio, donde «Tú» es siempre el hostelero, que es quien rellena, y la de Marcos, que supervisa y marca lo revisado. Arriba se dice qué hace cada uno; lo que se rellena es siempre la misma caja. Las cartas nuevas nacen así (formato, en el paquete: `h/COMO-SE-AÑADE-UNA-CARTA.md`).
- Siempre un argumento en contra, y nunca «es mucho tiempo» ni «son muchos puntos».
- Interfaz potente, no texto: una herramienta viva en cada punto. Se mira en los tres tamaños antes de enseñarla.
- Ninguna cifra inventada sin decir que es un ejemplo. Nada de emojis, rayas largas ni lemas de tres en tres.

## Lo que espera respuesta suya
- [ ] Qué le parecen las dos vistas (la del negocio y la suya), y si se sigue con Calidad.
- [ ] Producción: ¿le parece bien Gestión con 12 puntos y Cocina y Sala con 5 cada una?
- [ ] Al ordenar los cambios, el dinero pesa 40 y lo demás 20. ¿Lo deja así?
- [ ] Cuando el programa esté entero, meterlo dentro de la app.
- [ ] Si el diseño del libro de marca entra en los 950 €.
