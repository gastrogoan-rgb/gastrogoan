# Plan de trabajo de la app (dictado por el dueño el 12/12/2026)

> **Estado: EN EJECUCIÓN desde el 16/12** (el dueño: «ponte a ello, crea el plan y ejecútalo»). Tandas 1-4 hechas y 5 en curso; ver «Registro de avance».
> Este documento es el **encargo completo**, el **prompt de trabajo**, el **plan** y la **lista de comprobación**. Si algo de aquí contradice a `CLAUDE.md`, se pregunta antes de tocar; si no hay contradicción, manda este plan.

---

## 0. Prompt de trabajo (leer ANTES de cada sesión de este plan)

Eres el ingeniero de GastroGoan. El dueño te ha dado un plan de trabajo por bloques (abajo). Para cada punto:

1. **Lee el código real** de lo que toca (no te fíes del nombre de una función ni de lo escrito en `CLAUDE.md`: compruébalo). Mira también lo que depende de ello.
2. **Haz el cambio mínimo que cumple lo pedido**, con la voz y el diseño que ya tiene la app (ver «Norma de diseño»). Si algo es ambiguo, decide lo razonable, anótalo en «Decisiones tomadas» y avisa; solo pregunta lo que de verdad cambie el resultado.
3. **Escribe la prueba que falla sin el arreglo** y pasa con él (`test/*.mjs`). Si tocas sincronización o dinero: escenario de **dos aparatos** con el emulador.
4. **Todo texto nuevo en es/ca/en.** Nada de relleno visible. Móvil en 5 anchos (320, 360, 390, 412, 430).
5. **Todo lo que se ve o se hace en pantalla tiene su equivalente en ticket impreso** (norma nueva, ver abajo).
6. Pasa el **filtro de cierre** (sección 9) antes de dar el punto por hecho. Un punto sin filtro pasado NO está hecho.
7. Registra en el Control Center (`cc.mjs`), actualiza este fichero (casilla marcada, con fecha y prueba) y publica por tandas con las puertas de siempre (batería `test/todo.sh` + emulador sin fallos nuevos). Dile al dueño **qué sello de versión** tiene que ver.

No hagas de golpe lo que el dueño pidió de uno en uno: cada bloque es una tanda con su publicación.

---

## 1. Normas nuevas que salen de este encargo (pasar a CLAUDE.md cuando se empiece)

- **NORMA TPV (12/12):** el TPV es el módulo que MÁS se usa y debe pensarse para un servicio muy ajetreado: pocos toques, sin pantallas intermedias, lo urgente destaca solo, nada obliga a entrar a mirar. Ante cualquier duda de diseño en el TPV gana la rapidez de servicio.
- **NORMA PANTALLA = TICKET (12/12):** todo lo que se pueda hacer o se vea en pantalla (pedidos, marchar, agotado, avisos entre cocina y sala, anulaciones, avisos del TPV…) debe poder hacerse/verse también **por ticket impreso**. Si algo solo existe en pantalla, es un fallo.
- **NORMA IDIOMA POR APARATO (12/12):** cada persona elige su idioma en SU aparato; el compañero puede verla en otro. El idioma nunca se sincroniza. (Según `CLAUDE.md` ya vive en `localStorage`: **verificar** que de verdad es así en todos los sitios, también en tickets y web pública, y que nada lo lee de `DB.business`).
- **NORMA BUSCADOR (12/12):** donde haya muchos elementos (listas largas, selectores de platos, productos, mermas, ingredientes…) hay un **buscador**, no un listado entero. Se aplica en toda la app.
- **NORMA DEL NOMBRE DEL NEGOCIO (12/12):** el nombre del negocio es el de **Mi Negocio**, y es el mismo en todos los sitios (selector, cabecera, visión general, tickets, web pública). Una sola fuente.
- **NORMA IMPUESTOS (12/12, «irrefutable»):** estimaciones, impuestos y cálculos delicados deben estar bien calculados, bien organizados y bien explicados. Cuentas hechas a mano en la prueba; lo no verificado no se presenta como certeza.
- **Norma de diseño:** sistema de diseño de GastroGoan (oliva, tinta, crema, Schibsted + IBM Plex Mono). Los iconos se cambian por un juego mejor (ver 3.4), **no** por otra paleta.

---

## 2. BLOQUE 1 · Inicio, acceso y cuentas

### 2.1 Frases del día
- [x] Revisar las 357 frases de `js/frases.js`: que **todas** sean de gente del sector (chefs, sumilleres, críticos, maîtres, cocineros históricos…), con autor y obra/fuente comprobable. Quitar las que no lo sean (poetas, filósofos, políticos sin vínculo gastronómico claro, citas dudosas).
- [x] Reponer hasta tener un ciclo útil solo con frases verificadas (si no se llega a 365, que el ciclo se repita; **nunca inventar**).
- [x] Prueba: cada frase con autor, sin duplicados, sin autor vacío.

### 2.2 «¿Olvidaste tu PIN?»
- [x] Verificar de punta a punta: el enlace llega, abre, deja poner PIN nuevo, el PIN nuevo vale en todos los aparatos, la ruta antigua se borra, no rompe nada (negocios, sesiones, empleados).
- [x] Casos límite: sin red, enlace caducado, email distinto, cuenta sin email vinculado, dos aparatos a la vez, doble pulsación.
- [x] (Ya detectado en el barrido del 12/12, pendiente de arreglar) `ggEmailAlVolver` deja el login local corrupto si falla; el cambio de PIN puede colgarse o decir «PIN en uso» con el propio.

### 2.3 Selector de negocios
- [x] **El nombre del negocio viene de Mi Negocio y queda fijado en todos lados** (selector, cabecera, visión general, lista de la cuenta en la nube, otros aparatos, sucursales, tickets, web pública). Una sola fuente; el rename se propaga y se comprueba con dos aparatos.
- [x] (Detectado) El selector enseña negocios de OTRA cuenta al desplegar un grupo o al buscar (`toggleBsGroup`, `filterBusinessSlots` usan `getBusinessSlots()` en vez de `slotsVisiblesDelDueno()`); al borrar el activo el fallback puede ser de otra cuenta (`reallyRemoveBusinessSlot`); el arranque con sesión no comprueba que el negocio activo es de esa cuenta.
- [x] (Detectado) Quitar un negocio no debe destruir lo que no ha subido a la nube sin avisar (`slotTieneCambiosSinSubir`, regla 4 de la Norma Nº 1).

### 2.4 Visión general
- [x] Revisar que tiene lógica: cifras coherentes con el Panel y con la Cuenta de Resultados de cada negocio, periodos, negocios sin datos, sucursales, moneda, solo lectura sin guardados.

### 2.5 Nuevo independiente · Abrir sucursal · Comprar licencia · Cambiar contraseña
- [x] **Nuevo independiente:** negocio aparte, vacío, con su nube; licencia propia; aparece en todos los aparatos.
- [x] **Abrir sucursal:** qué copia y qué hereda (carta, recetas, proveedores…); (detectado) no copiar `plan360*` ni `fiscalFijado` del padre; que se distinga como sucursal en todos los aparatos (guardar `parentCode` en la lista de la cuenta); avisar si el padre no está abierto en este aparato.
- [x] **Comprar licencia:** el flujo desde la app lleva al pago correcto y el código canjeado queda en la cuenta.
- [x] **Cambiar contraseña:** se actualiza en TODOS los lados (nube, aparatos abiertos, aparatos nuevos, GGGG, email). (Detectado) la cola de la lista de negocios reescribe la ruta antigua y **revive el PIN viejo**.
- [x] Errores de canje que dicen la causa (con la línea de diagnóstico), tope de tiempo en la reserva del código, doble Enter.

---

## 3. BLOQUE 2 · Página inicial (Inicio) y cabecera

- [x] **Idioma por aparato:** que cada persona elija el suyo y no afecte a los demás (ver norma). Probar con dos aparatos y con empleados.
- [x] **Indicador de nube:** quitar de la cabecera lo de «reservas y pedidos online». La cabecera solo dice si la nube sincroniza **de verdad**; la configuración de reservas/pedidos vive solo en Mi Negocio. Comprobar que el indicador refleja el estado real (norma Nº 1: rojo y visible si no sincroniza).
- [x] **Centro de ayuda:** reescribirlo para que resuelva las **dudas grandes** de un negocio (empezar, primer servicio, cobrar, cerrar caja, reservas, stock, personal, impuestos, qué hacer si falla la nube, perder el PIN, nuevo aparato…). Los `HELP_FAQS` actuales tienen textos viejos.
- [x] **Avisos (campana):** que todo funcione y llegue; revisar cada tipo de aviso, «Visto», permisos por rol.
- [x] **Chat interno:** funciona de punta a punta (envío, recibir, no leídos, canales, mensajes directos, dos aparatos, offline).

---

## 4. BLOQUE 3 · Cocina

### 4.1 Comandas de cocina y comunicación con sala
- [x] **«Avisar a sala» no llega** (el dueño: no llega ningún aviso ni mensaje a sala). Investigar de verdad: dónde se genera, dónde se lee, qué ve sala. Arreglar.
- [x] **Sala → cocina:** en Sala el equivalente «Avisar a cocina», que llegue bien.
- [x] **Por ticket impreso:** esas comunicaciones (y marchar, agotado, anular…) salen también en ticket (norma PANTALLA = TICKET).
- [x] **Tickets de varias medidas sin huecos** en la pantalla de cocina: que tickets de distinto alto no dejen espacios muertos (maquetación tipo mampostería/columnas compactas).

### 4.2 Iconos de toda la app
- [x] **Cambiar los iconos** (el dueño: «son feos de cojones»), sobre todo en la **página de cada cliente** (secciones) y en general. Proponer un juego nuevo (mejor trazo, más reconocible, coherente con el sistema de diseño), enseñar muestras antes de aplicarlo en toda la app. Mantener el recorte (`tools/recortar-iconos.py`, `tools/generar-iconos-gg.py`) y el tamaño del HTML.

### 4.3 Carta y menú (Oferta gastronómica)
- [x] Verificar y pulir **todo lo que afecta a las opciones de platos de carta y menú**: diseño, edición, grupos, extras, orden, estados, guarda de cambios.
- [x] **Food cost objetivo por carta y por menú** (cocina y sala): campo donde se escribe; **al lado de cada plato**, su food cost en **verde** (≤ objetivo) o **rojo** (> objetivo).
- [x] **Al añadir una opción**, en vez de listar todos los platos: **buscador** (norma BUSCADOR). Aplicarlo en todos los sitios de la app con mucha información.

### 4.4 I+D
- [x] Revisión general (módulo `js/idr.js`): que todo funcione y esté bien (flujos, errores, claves, topes).

### 4.5 Proveedores
- [x] Tarjeta con **cuatro botones visibles en una fila junto al nombre** (captura del dueño: la «i» y el «⋯» caen debajo del nombre): **i** (info del proveedor) · **lista de artículos** · **reloj** (historial) · **⋯** (editar / eliminar). Si no cabe en móvil, dejarlo como está. Decidir con captura en 360 px.

### 4.6 Mega Lista
- [x] **Licencias nuevas: catálogo base sin productos duplicados** (`buildBaseIngredientsSeed`; ya hay una incidencia: GG-123). Depurar y probar que no hay repetidos.
- [x] Filtros/ordenación (ver 4.7) también en Mega Lista donde proceda (precio, etc.).

### 4.7 Escandallo
- [x] En la vista de un plato: junto a «coste final» y «PVP», mostrar en el hueco el **margen** que da el plato.
- [x] **Filtrar/ordenar** por precio (menor/mayor), food cost (mayor/menor), etc. (y en Mega Lista en su medida).
- [x] **Línea de ingrediente: neto → merma → bruto → coste.** Orden de entrada: **cantidad neta** (lo que se necesita) → **% merma** → **cantidad bruta** (calculada: bruto = neto ÷ (1 − merma)) → coste total. Ej.: 1 kg de lubina neta con 10 % de merma ⇒ comprar ≈ 1,11 kg. El coste se calcula sobre el **bruto**. Migrar los escandallos existentes sin cambiar su coste (cantidad actual = neto con merma 0, o la merma que ya tuvieran).

### 4.8 Fichas técnicas
- [x] **Descripción en carta** bajo el nombre del plato, con **límite de caracteres** para que en el TPV no sea un párrafo.
- [x] **Temperatura de servicio:** permitir escribir una a mano.
- [x] **Elaboración base dentro de un plato:** si un ingrediente es una elaboración base, que tenga **enlace** (clic → abre su ficha) y un botón **«copiar cómo se prepara»** que traiga sus pasos/ingredientes a la ficha del plato para no teclearlo todo a mano (diseño a pensar: copiar vs. referenciar; mínimo: copiar con un toque y poder editar después).
- [x] **Método de conservación** (campo propio) y **detalles** (campo propio), ordenados en la ficha y en el impreso.

### 4.9 Pedidos
- [x] En el resumen del pedido, los productos se **catalogan solos por categoría** (huevos y pollo → su categoría) con agrupación y subtotales coherentes.

### 4.10 Stock
- [x] «Anotar merma»: **buscador** (no listado entero) y **unidades correctas** (en el gramaje/unidad del producto, no todo en kg).

### 4.11 Personal y Distribución del trabajo
- [x] **Notas para el siguiente turno:** hoy solo se escribe; que se pueda **marcar como leída/hecha** (estilo nota con estado) por el siguiente turno.
- [x] **Manual del puesto** más completo y ver **horas de la semana y del mes** del empleado; revisar que todo funciona.

### 4.12 APPCC · Limpieza
- [x] Al crear una tarea de limpieza: pedir **producto, forma de limpiar, con qué y dónde** (y frecuencia), para que quede claro **cómo** se limpia.

---

## 5. BLOQUE 4 · Sala

- [~] **Módulos especializados:** los módulos de Sala que se parecen a los de Cocina (Mega Lista, Escandallo, Fichas, Stock, Pedidos, Proveedores, I+D…) deben ser **de Sala y para Sala** (bebidas), y los de Cocina para cocina. Revisar nombres, textos y datos propios de cada área. _(solo revisado con pruebas (Sala adaptada del 1/11), sin trabajo nuevo)_

### 5.1 Promoción
- [x] Una promo no es solo un día: **desde un día hasta otro** (rango), además de días de la semana.
- [~] El descuento no es solo %: **cantidad fija**, **bebida gratis**, **2×1**, otros tipos. Pensar qué más aporta (combos, horarios «happy hour», primer pedido, código…). Que el TPV y la web los apliquen. _(hecho: %, € fijo, precio fijo, gratis, happy hour y 2×1/3×2 solo en el TPV; faltan combos)_
- [~] Revisión general y propuestas de mejora. _(revisión con propuestas: hecho lo de arriba)_

### 5.2 Clientes
- [x] **Vales regalo:** revisar que todo funciona y que se **canjean** bien (TPV, parcial, caducidad, anular, contabilidad).
- [x] **Filtros** por código postal, edad y similares útiles para segmentar (y que sirvan para Novedades).
- [~] Revisión general. _(revisión por las pruebas existentes)_

### 5.3 Reservas
- [~] Revisión general y mejoras si faltan. _(revisado solo con la cobertura de pruebas, sin cambios)_

### 5.4 TPV (el módulo que más se usa)
- [x] **Aviso desde fuera:** en el plano de mesas, **cada mesa destaca/parpadea cuando hay algo que hacer o mirar** (cocina ha dicho algo, ha marchado, plato listo en el pase, mensaje, agotado, incidencia, cuenta pedida…); **al entrar se apaga** y se gestiona **por tipo de acción**. Sin tener que entrar mesa por mesa.
- [x] **Lista de espera:** más funcional; **temporizador por cliente** (cuánto lleva esperando).
- [x] **Anulaciones:** que se vean **por día**.
- [x] **Marcar agotado:** si lo marca **cocina o sala**, sale un aviso **en TPV, en pantalla de cocina y por ticket**.
- [x] **TPV por pantalla Y por ticket:** todo lo que se pueda hacer en el TPV se puede hacer también desde la impresora/ticket (norma).
- [x] **Quitar platos con doble toque:** si un plato lleva ×N, un doble clic/toque elimina uno (o los que se indique).
- [~] **Cobro:** revisar todas las modalidades (efectivo, tarjeta, mixto, dividir cuenta, vale, propina, factura) con lógica y sin descuadres. _(revisado solo con la cobertura de pruebas, sin cambios)_
- [x] **Etiqueta de bolsa (delivery):** imprimible en la **tiquetera de comandas** (no impresora normal). Vale para toda la app: lo que se imprime en rollo sale por tiquetera.
- [x] **Delivery:** **no asignar camarero** (desaparece donde sobra).
- [x] **Empaquetado en delivery:** hoy sale debajo de la cuenta. Una sección propia y clara; el botón «Pedido» no es gigante. Orden de la pantalla: **Pedido → Empaquetado → Reparto**.
- [x] **Reparto logístico:** estudiar cómo se organizan los pedidos para llevar y los repartos: **agrupar varios pedidos en una misma ruta** de forma lógica y que aproveche el trayecto (por zona/código postal, hora prometida, capacidad del repartidor). Entregar diseño + implementación razonable sin coste por cliente (nada de APIs de pago).
- [~] **Take away:** revisarlo entero (está olvidado). _(revisado solo con la cobertura de pruebas, sin cambios)_
- [x] **Pantalla de listos:** rediseñarla (ahora «muy simple»): más clara, con presencia, pensada para verla desde lejos.

---

## 6. BLOQUE 5 · Gestión

- [~] **Manual de uso:** reescribir/ampliar para que **alguien que no conoce la app** pueda aprender a usarla sin dudas: paso a paso, ejemplos, qué pasa si algo falla. En es/ca/en. (Cada pantalla cambiada en este plan actualiza su capítulo.) _(manual al día en es/ca/en; falta que el dueño lo lea)_
- [~] **Mi Negocio:** revisarlo entero y que esté perfecto (organiza el negocio entero): campos que guardan, textos claros, nada que «no haga nada». _(auditoría de campos hecha: sin campos muertos)_
- [~] **Panel de control:** que de un vistazo se vea **lo importante del negocio** y se puedan tomar decisiones (simple, claro, sin ruido). _(revisado con captura: ya cumple el orden pedido, sin cambios)_
- [~] **Gestión económica:** revisar que **todos los cálculos estén bien**; impuestos y estimaciones **bien calculados, organizados y estimados** (norma irrefutable). Cuentas hechas a mano. _(revisado con las pruebas de cuentas a mano, sin hallazgos nuevos)_

---

## 7. BLOQUE 6 · Web pública de reservas y pedidos

- [x] **Barrido general de hacer reservas y pedidos** (todos los servicios, pagos, errores, 5 anchos, 3 idiomas).
- [x] **Después de hechos:** cómo los ve el negocio (Reservas, TPV, pantalla de listos, avisos, ticket) y **cómo se interactúa** (confirmar, modificar, cancelar, avisar al cliente).

---

## 8. Cómo se reparte en tandas (propuesta)

| Tanda | Contenido | Se publica |
|---|---|---|
| T1 | Bloque 1 (acceso, selector, cuentas) + hallazgos del barrido del 12/12 | tras batería + emulador |
| T2 | Bloque 2 (inicio, idioma por aparato, nube, ayuda, avisos, chat) | idem |
| T3 | Comunicación cocina↔sala + tickets (norma PANTALLA = TICKET) + huecos en tickets | idem, con dos aparatos |
| T4 | Iconos nuevos (muestras primero) | idem |
| T5 | Oferta/carta/menú, food cost objetivo, buscadores, I+D, proveedores, Mega Lista | idem |
| T6 | Escandallo (margen, orden, neto/merma/bruto) y fichas técnicas | idem |
| T7 | Pedidos, Stock, Personal, Distribución, APPCC | idem |
| T8 | Sala: módulos especializados, Promoción, Clientes, Reservas | idem |
| T9 | **TPV** (avisos de mesa, lista de espera, anulaciones, agotado, doble toque, cobros) | idem, con dos aparatos |
| T10 | **Delivery / take away** (bolsa, empaquetado, reparto en ruta, pantalla de listos) | idem |
| T11 | Gestión (manual, Mi Negocio, panel, gestión económica) | idem |
| T12 | Web pública: barrido y pulido | idem |

Orden recomendado: T1 → T3 → T9 → T10 (lo que más afecta al servicio) y el resto después; el dueño puede reordenarlo.

---

## 9. Filtro de cierre (cada punto, antes de marcarlo)

- [ ] ¿Leí el código real y entiendo qué hacía antes?
- [ ] ¿Hay **prueba que falla sin el arreglo**? (y, si toca dinero/sincronización, **escenario de dos aparatos**)
- [ ] ¿**es/ca/en** completos y sin cadenas sueltas?
- [ ] ¿Se ve bien en **320 / 360 / 390 / 412 / 430** y en PC (nada cortado, nada apelotonado, aire al final)?
- [ ] ¿Lo que cambia en pantalla tiene su **versión en ticket**? ¿El TPV sigue siendo rápido?
- [ ] ¿Contraste, objetivo táctil, letra mínima, `.txt-xs`, norma de aire, plegables en móvil?
- [ ] ¿Funciona **sin conexión** y **con dos aparatos**? ¿Algo se pierde en silencio?
- [ ] ¿Permisos: los seis modos de sesión? ¿Un permiso negado explica por qué?
- [ ] ¿Manual de uso y Centro de ayuda actualizados?
- [ ] **Batería completa** (`bash test/todo.sh`) y **suite de emulador** sin fallos nuevos.
- [ ] Control Center actualizado; este fichero con la casilla marcada (fecha + prueba).
- [ ] Publicado en `main` y **dicho al dueño qué sello de versión ver**.

---

## 10. Decisiones / dudas que conviene confirmar con el dueño al empezar

1. **Idioma por aparato:** según `CLAUDE.md` ya vive en `localStorage`. ¿Qué viste exactamente que lo contradice? (¿el selector del idioma de un compañero cambió el tuyo? ¿en los tickets? ¿en la web pública?).
2. **Iconos:** ¿buscar un juego nuevo completo (tipo línea más gruesa/rellenos) o solo mejorar los de la ficha del cliente y las secciones? Proponer 2-3 muestras.
3. **Reparto en ruta:** ¿quieres solo agrupar pedidos y ordenar paradas, o también sugerir qué repartidor lleva cada grupo?
4. **Notas del siguiente turno:** ¿una nota se marca «leída» por cada compañero o «hecha» una sola vez?
5. **Copiar elaboración base a la ficha:** ¿copia editable (se separa) o vínculo vivo (se actualiza solo)? Propuesta: copia editable + enlace a la original.
6. **Frases:** ¿dejamos el ciclo con menos de 365 si no hay suficientes verificadas?

---

## 11. Registro de avance

- **16-17/12 · Tanda 1 (bloque 1: inicio, acceso y cuentas) — HECHA.** Prueba nueva `test/acceso-bloque1.mjs` (21 casos, en `todo.sh`), `test/vision-global.mjs` (+3), `test/frases-dia.mjs` (reescrita).
  - Cambio de PIN: no crea una cuenta vacía si ya se mudó en otro aparato; reintento tras corte no dice «en uso»; sin esperas sin tope; la cola de la lista de negocios ya no resucita la ruta vieja (PIN viejo).
  - «¿Olvidaste tu PIN?»: la recuperación por email no pisa la entrada guardada antes de saber si el cambio sale bien. Doble Enter = una sola entrada.
  - Selector: nunca negocios de otra cuenta (buscar, desplegar grupo, sucursales); quitar el abierto nunca deja abierto uno ajeno; el nombre del abierto sale de Mi Negocio y corrige la copia del selector y de la cuenta.
  - Sucursal: no copia `plan360*` ni `fiscalFijado`; la lista de la cuenta guarda `parentCode` y los demás aparatos la ven como sucursal; aviso si el padre no tiene datos en ese aparato.
  - Visión global: tickets de plataforma (pedidosN), «datos de este aparato hasta el…», nota del mes en curso.
  - Frases: 296 de 74 autores del sector, todas con fuente; fuera escritores/políticos y 68 atribuidas a chefs sin verificar; Batali fuera por riesgo de imagen (decisión del dueño pendiente).
  - Comprar licencia: el enlace responde (240 € + IVA, sin instalación); el dueño debe confirmar con un clic que Stripe lo tiene activo.
  - Pendiente del bloque 1 para el barrido con el dueño: lo que él encontró (no llegó al chat) y la revisión de permisos de empleados.

- **17/12 · Tanda 2 (bloque 2: página inicial) — HECHA** (sello 17/12/2026 18:09). Idioma por aparato (`getLang` ya no lee `DB.business.lang`), indicador de nube con prueba real de ida y vuelta (`pruebaNubeIdaYVuelta`), Centro de ayuda con «Dudas grandes» (7 FAQs nuevas, índices de grupos corregidos), chat (no leído por negocio, DM abierto se marca leído) y campana. Pruebas: `idioma-por-aparato`, `nube-prueba-real`, `ayuda-grandes-dudas`, `chat-bloque2`.
- **17/12 · Tanda 3 (cocina↔sala) — HECHA** (sello 17/12/2026 19:25). Avisos urgentes en pantalla (banner rojo persistente + sonido + vibración, solo canales visibles), «Avisar a cocina» desde Sala con su ticket impreso, Comandas de cocina sin huecos con tickets de distinta altura (`kdsAcomodar`). Pruebas: `aviso-cocina-sala`, `kds-sin-huecos`. **Queda para T9:** agotado y mensajes del TPV también por ticket.
- **17/12 · Tanda 4 (iconos) — HECHA.** Decisión del dueño: **la web pública va SIN iconos de comida** (ni en carpetas ni en la entrada; el catálogo ya no viaja dentro de `reservagastrogoan.html`, ~95 KB menos) y los iconos internos se amplían: catálogo a 486 (aves y caza, cerdo, ternera, cordero, pulpo, despensa…), con grupos nuevos «Aves y caza» y «Despensa», y el icono de cada sección se adivina por el nombre (`ICONOS_PALABRAS`). El generador ya no escribe en la web pública y tolera glifos que SVGO no puede optimizar. Pruebas: `iconos-comida` (+1, y el caso de la web ahora exige cero iconos), `web-publica-pasos`.
- **17/12 · Tanda 5 (Oferta, Proveedores, Mega Lista) — EN CURSO.**
  - Food cost objetivo por carta y por menú (`fcObjetivo`, vacío = el del negocio): campo «Objetivo FC» en el editor, semáforo verde (≤) / rojo (>) en cada plato comparando el valor que se ve, y en el menú el food cost medio y el de la peor combinación, más el de cada opción «si el cliente la elige». Sala usa «CB» (coste de bebida). Prueba `food-cost-objetivo` (cuentas a mano).
  - Buscador en los desplegables largos (`ggSelectBuscable`, js/menu.js): opción de menú (plato y bebida), cliente del vale regalo y plato de la promoción. Sin tildes, por carpeta, elige el único resultado.
  - Mega Lista: el catálogo base no trae duplicados en es/ca/en ni entre cocina y sala, ids estables (GG-123 verificado). Prueba `megalista-seed-sin-duplicados`.
  - Proveedores: nombre y cuatro botones (i · artículos · historial · ⋯) en una fila también en 360 px (probado a mano con la prueba de medidas; `proveedores.mjs` actualizada).
  - I+D: revisado sin cambios (91 casos + simulación pasan; los errores de clave/cuota/modelo ya tienen mensaje propio).

- **17/12 (noche) · Fichajes, alarma, tandas 6-9 y 11 (manual) — HECHAS, en batería.**
  - **Alarma «sirena»** (cliente): `ENT_ALARMA_FASES` (cada 8 s el primer minuto y medio, cada 60 s hasta los 15 min, luego silencio) + banner de texto «Es esta alarma: …» con Ver/Silenciar; reservas solo si son de hoy. `test/alarma-no-satura.mjs`.
  - **Fichajes** (`js/fichajes.js`, pestaña «Fichajes» de Horarios, solo propietario): incidencias (sin fichar, sin salida, tarde, menos, extra, sin turno, corregido), añadir/corregir con motivo y rastro (`original`/`historial`), solicitud «Me olvidé de fichar» del empleado, descarga Excel/CSV para nóminas. Un fichaje abierto > 16 h no suma. `test/fichajes-incidencias.mjs`. Ideas no hechas: aviso al cierre, geolocalización opcional, bloqueo de meses cerrados, firma mensual.
  - **T6**: fichas (temperatura exacta, conservación, detalles, ficha de elaboración base, impreso), Escandallo (cantidad bruta, orden, margen en tarjeta). **T7**: pedido agrupado por categoría con subtotales, merma con buscador y unidades, notas de turno con estado, horas del mes en Mi puesto, manual del puesto completo, limpieza con producto/cómo; `genId` monótono.
  - **T8**: promociones por rango de fechas y días, descuento en % / € / precio fijo / gratis (**el 2×1 NO se ofrece a propósito**: el TPV fija el precio unitario al añadir); Clientes con filtros de código postal y edad y segmento «Por edad» en Novedades. Reservas y módulos de Sala: revisados con la cobertura de pruebas existente, sin hallazgos nuevos.
  - **T9**: doble toque quita una unidad, anulaciones por día, lista de espera con cronómetro y aviso por WhatsApp, agotado avisa (chat + ticket), la mesa avisa sola (pase listo / plato agotado), delivery con pestañas Pedido · Empaquetado · Reparto, etiquetas de bolsa por la tiquetera, rutas sugeridas, pantalla de listos para verla desde lejos. Take away y cobros: auditados con las pruebas existentes, sin hallazgos.
  - **T11 (parcial)**: manual al día en es/ca/en; auditoría de Mi Negocio sin campos muertos (los que no guardan al salir pertenecen a tarjetas con su propio «Guardar»).
  - Regresión cazada por la batería: una promo antigua con solo `menuItemPlatoId` dejó de rebajar el precio en la web; corregido en `promoTieneDescuento`.

- **18/12 · Publicado (sello 18/12/2026 01:37): fichajes, alarma, tandas 6-9 y manual.** Batería completa en verde (salvo el 🟡 aceptado) y emulador solo con el caso conocido de Plan 360 («3 · El propietario firma…»). Dos pruebas con hora fija fallaban pasada la medianoche (`tpv-rutas-reparto`, `entregas`: un pedido a las 21:00 es «programado lejano» a las 00:20); arregladas fijando `esPedidoProgramadoLejano`.
- **18/12 · Tanda 12 (barrido de la web pública) — cubierta con la batería, sin hallazgos nuevos.** `web-publica-pasos` (pasos, 5 anchos + 768/1100, es/ca/en, norma de confirmación, «i» de alérgenos, hora sin campo), `qr-mesa`, `pagos-app` (precios de la carta, pago corto no confirma), `web-salida`, `publica-visual`, `reservas*`, `entregas*`, `listos-pantalla` pasan sobre el build publicado. Lo que ve el negocio después (Reservas, TPV, campana, ticket) está cubierto por `reservas`, `tpv*`, `avisos-campana`, `tpv-impresion`. Pendiente con el dueño: probarlo con un pedido real de punta a punta y una tarjeta de prueba de Stripe, y leer los capítulos del manual.

- **18/12 · Pendiente del dueño (aparcado a petición suya):** comprobar con una promoción activa que el pedido online cobra el precio rebajado (el circuito Stripe de punta a punta ya lo probó y salió bien).

- **18/12 · Publicado (sello 18/12/2026 10:28): avisos sin botones mudos + fichajes.** El dueño vio avisos cuyo «Ver» o botón de acción no llevaba a ningún sitio. Se comprobaron las 27 acciones declaradas y todos los botones de los 8 avisos reales de la campana: todos hacen algo; el caso que se quedaba mudo es **pulsar «Ver» estando ya en esa pantalla**. Ahora `avisoActuar` avisa («Ya estás en esa pantalla: lo que pide atención está arriba») y sube arriba; lo usan la campana y los chips de «Hoy — Atención». Prueba `test/avisos-destinos.mjs`. Fichajes: un mes cerrado en Tesorería no se corrige y la campana avisa de los fichajes por revisar de los últimos 3 días.
  - Panel de control y Gestión Económica revisados con las pruebas de cuentas a mano existentes (`auditoria-contable`, `fiscal-*`, `economia-*`, `panel-equilibrio`), todas en verde; sin hallazgos nuevos.
  - Decisión: geolocalización del fichaje DESCARTADA (art. 90 LOPDGDD, consentimiento expreso); la firma mensual del empleado queda como idea para cuando un cliente la pida.
  - `plan360.mjs` (caso de Mantenimiento) falló en dos ejecuciones seguidas de madrugada y pasa de día: dependencia de hora del día aún por localizar. `parpadeo.mjs` falla solo bajo carga.

- **18/12 (tarde) · Publicado (sello 18/12/2026 16:02): 2×1/3×2 y combos en TPV, web y app; producción en Distribución del trabajo; licencia nueva a 300 € + IVA; avisos sin botones mudos; autoarreglo de la web de pedidos.** Combos: el descuento se reparte entre las unidades para que el IVA de cada línea siga siendo el suyo; la app decide al recibir el pedido de la web. Producción: tarea con plato/elaboración/menú, cantidad, receta a un toque y hoja de producción imprimible.
- **18/12 (noche) · En la rama, en batería:** firma mensual de fichajes (`DB.fichajeFirmas`: el empleado confirma sus horas del mes anterior desde Mi puesto; el propietario ve «Firmado / Sin firmar / Cambió tras la firma» en la pestaña Fichajes) y el cupo diario no se ofrece en combos (no se cuenta el uso de un combo). Control Center: eventos de las tandas registrados (`ingenieria/`, solo en la rama).
- **Batería con el reloj en 1/1/2027 (`GG_FECHA=2027-01-01T00:30 … bash test/todo.sh`): ~25 pruebas fallan, TODAS por fechas fijas de 2026 en las pruebas, no por la app**: tipos del IS de 2027 (17.900 en vez de 19.300: es la ley), serie de facturas con el año (`R273EH` en vez de `R263EH`), gráfica con un solo mes llegado, «Día 1» del coach, copias diarias y bajas con fechas escritas a mano. Con el reloj en 2027 las de «hoy está de baja» y «últimas 7 copias» fallan también a mitad de mes: son fixtures con año fijo. ⚠️ **Pendiente: hacer esas pruebas independientes del año ANTES del 1/1/2027**, o el CI de GitHub (corre la batería en cada push) se pondrá rojo ese día.
- **No hecho a propósito:** que la producción sume al stock al marcarla hecha. La unidad de la producción (raciones, kg, L) no tiene por qué coincidir con la del stock de la elaboración, y sumar mal es peor que no sumar; hace falta definir primero la unidad de cada elaboración.

- **18/12 (noche) · Publicado (sello 18/12/2026 17:52): firma mensual de fichajes, manual al día (2×1/combos, producción, firma) y correcciones de una revisión independiente de 2×1 y combos.** Otro agente leyó el código sin mis conclusiones y encontró fallos reales, corregidos con prueba (`test/promo-combo.mjs`): (1) los combos ya no se recalculan sobre líneas pagadas online ni sobre pedidos que llegan resueltos de la web (el cliente había pagado ese precio); (2) al abrir el cobro y volver, líneas con notas o extras distintos ya no se funden (`tpvLineaIgual`); (3) con varias promociones en un plato la web mira la primera que vale AHORA, igual que la app (si no, la web cobraba de más con tarjeta); (4) `originalPrice` ya no se pisa (estadísticas de promo; el precio previo va en `nxmBase`/`comboBase`); (5) líneas de precio 0 fuera de combos también en la web y la app. **Conocido y aceptado:** un combo se evalúa con el reloj en cada cálculo (en el minuto exacto en que acaba su franja el total puede cambiar entre el modal y el cobro); el cupo diario del 2×1 cuenta líneas y no unidades.
