# Pendiente maestro de GastroGoan

**Un solo sitio para todo lo que queda por hacer.** Actualizado el **01/01/2027**. Meta: app terminada según `docs/PLAN-DE-TRABAJO-APP.md` y empezar a vender.
Quién: **Yo** = Claude · **Juntos** = hacen falta tus cuentas · **Tú** = solo tú puedes. Marca `[x]` al terminar y ponle la fecha.
Los demás pendientes antiguos siguen en `docs/PENDIENTES.md`, `docs/PENDIENTE.md` y `reports/`; este manda cuando haya duda.

## ⏸ DÓNDE NOS QUEDAMOS (1/01/2027, de madrugada). Leer primero

**Cómo está todo ahora** (comprobado al cerrar): app publicada con sello **01/01/2027 06:03**; web, reservas y El Pase abren bien; nada a medias ni sin subir.

**1. Informes de personal: hecho el 1/01** (informe de horas de cada empleado, informes del equipo, pluses y festivos, paso a la nómina). Queda del dueño:
- [ ] **Tú**: escribir en Fichajes → Pluses y festivos lo que paga (lo fija el convenio; preguntar a la gestoría) y las dos fiestas del municipio.
- [ ] **Juntos**: que una gestoría mire un informe de un mes real y diga si le falta algo.

**AHORA (1/01/2027, noche): las cartas de El Pase por dentro. Empezar por `docs/el-pase/LEEME.md`**, que explica cómo seguir también desde otra cuenta de Claude. Hechas 8 de 16; la siguiente es Calidad: pensarla, proponérsela y esperar lo de ChatGPT y Kosno.

**2. Después, seguir con la interfaz de El Pase** (https://el-pase.pages.dev; con datos de mentira, añadiendo `?ejemplo`)

| Pantalla | Estado |
|---|---|
| Panel: Agenda, Plan, Jugadas, Números, Reuniones, Documentos, Antes y después | Primera versión publicada, dada por buena por el dueño |
| Tablero | Publicada la mesa con las 32 cartas y una página por carta. **Falta que el dueño diga qué le parece.** Por dentro, vacías |
| Mis datos | Vacía |

**Preguntas que esperan su respuesta**
- [ ] ¿Cambia algo de la mesa? En el móvil salen antes las negras; se le ofreció poner primero las verdes.
- [x] Se empezó por Concepto el 1/01; van ocho cartas (`docs/el-pase/LEEME.md`).
- [ ] Conversación y Actividad: Claude propuso no hacerlas.

**Antes de llenar las cartas:** el método solo puede verse entrando desde la app, porque hoy la dirección la abre cualquiera.

**Dónde está el código de la interfaz:** en claro no está aquí, que es público. Va cifrado en `docs/el-pase/`. Otra copia, con sus notas (`CONTRATO.md`) y sus pruebas, está en la página privada «El Pase por dentro» del dueño, fichero `codigo-interfaz-4.json` (versión «Código con el Tablero»). No lleva la letra (`letra.woff2`, está al lado), las dos texturas (las hace `pano.py`) ni `pdf.js` (se baja de npm); `_leeme` lo explica.

## ▶ EMPEZAR AQUÍ (26/12/2026). Manda sobre todo lo de abajo
App publicada con sello **26/12/2026 01:41**. Auditoría terminada: no queda ningún fallo conocido que impida vender. Primeros clientes: enero de 2027.

**Tú, antes del primer cliente**
- [ ] Abogado: condiciones, privacidad, Plan 360, mantenimiento, RGPD y publicidad a clientes antiguos.
  Añadido el 26/12: contrato de licencia 1.1 (precio y renovación automática), garantía de El Pase (`/garantia-el-pase` y acuerdo del Plan 360: hasta 30 días más, una vez, con cinco condiciones a la vez; el titular de la web dice «No me voy hasta que se note» y las condiciones le ponen tope), y dos cosas que no casan entre papeles: la cláusula 7 del contrato dice que GastroGoan NO es encargado del tratamiento y las condiciones de la web dicen que sí para una parte; y el Plan 360 habla de 28 días en la app y de 30 en la web.
- [x] Firebase de la plataforma: reglas nuevas puestas y probadas por el dueño el 26/12 (sincronización, entrada de propietario, panel y recuperar el PIN por email: todo bien, según el dueño). Vuelta atrás: `reglas/NOTAS.md`.
- [x] Repuesto de las reservas: instalado, probado y terminado el 26/12 (`docs/REPUESTO-RESERVAS.md`).
- [ ] Probar iPhone, iPad, impresora y cajón; enlace de compra de Stripe; devolver los 0,55 €.
- [ ] Soporte (WhatsApp y horario), DNI en «Mis datos de coach», segunda persona con acceso.
- [ ] Decir cómo acabó lo de Mikarma (GG-002: 4 de 15 empleados llegaron a la nube).
- [ ] Comprobar que llegan a tu correo los avisos de fallo de GitHub Actions.

- [ ] Recrear el servidor de Hetzner con el `servidor/fase1/cloud-init.yaml` corregido (juntos, sin partido; el repuesto cubre mientras). Motivo: «Primera avería real» en `docs/REPUESTO-RESERVAS.md`.

**Juntos:** alta completa de un cliente de prueba · borrar la basura de la plataforma (unas 43.600 fichas públicas el 10/12) con la copia de la noche hecha.

**Web nueva PUBLICADA en gastrogoan.com el 30/12/2026**, con el pago de El Pase encendido (visto bueno del abogado, según el dueño). 

- [x] **Compra de prueba de El Pase y de la App, HECHA el 31/12**: pago, 1.149,50 € y NIF, calendario, avisos y Meet, bien. De ahí salió: reservar siempre lleva a Stripe, El Pase de lunes a viernes con una semana de margen, un cliente por día, cambios con 48 h, puesta en marcha con 48 h y sin sábados, y emails al cliente con qué tener preparado.
- [x] Guion de Google **versión 10** puesto y contestando en vivo (31/12): el email al cliente sale en el idioma de la web donde compró, en la App y en El Pase.
- [ ] Limpiar la prueba (el dueño la da por hecha el 31/12, pero ese mismo día la agenda seguía cerrando del 6 al 8 de enero: mirar si quedan los eventos del 7 y el 8): cancelar la suscripción de «el barrio», borrar los eventos del 7 y el 8 de enero y la cita del 4, y desactivar el código de descuento.
- [ ] Decirle al abogado que el aviso para cambiar el Día 1 pasa de 7 días a 48 horas.
- [ ] Verla en un iPhone de verdad.
- [ ] Stripe: desactivar el enlace antiguo de 240 €.

**Web y app, lo que cuelga de ellas** (cómo se vuelve a publicar la web: `web-cero/LEEME.md`, «PUBLICADA en gastrogoan.com»):
- [ ] **Interfaz de El Pase, empezada el 31/12** (paso a paso con el dueño, que va diciendo cada pantalla): proyecto `el-pase` de Cloudflare Pages, sin conectar a GitHub. Es la que tendrá para siempre quien compre El Pase y se entra desde la app, así que no lleva entrada propia: **sin abrirla desde la app cualquiera ve la página vacía, así que nada del método dentro**. Oscura, en base a la de Kosno y al Plan 360 viejo. Hecho: tres pestañas numeradas con el lenguaje visual de Kosno y la identidad de GastroGoan; el Panel es **una agenda de verdad** (mes y semana, hoja del día, repeticiones, pagos, notas, buscador, arrastrar, deshacer, fiestas) y los 30 días de El Pase se marcan solos al poner el Día 1 (`?ejemplo` la enseña llena). **Cada pestaña es su propia página, con su dirección** (nada apilado bajo el calendario): **Plan** (las tareas son las mismas de la agenda, quién hace cada una, y las propuestas a las que el dueño dice que sí), **Números** (27 cifras de dinero, sala, clientes, equipo, cocina y el dueño, frente al Día 1 o a la semana anterior; a mano solo cinco: reseñas, nota de Google, horas, días librados y estrés), con las ventas de cada día y **de dónde llegan** los clientes, y **Antes y después**. Lo pendiente sale entero en la hoja del día, sin tope. **Reuniones y Documentos siguen vacías** (se llenan de una en una, proponiendo antes) y las amenazas irán al Tablero. **Conectada con la app el 31/12**: se abre desde Gestión → Plan 360° → «Abrir El Pase», lee el resumen que deja la app (`pase/app`), guarda lo suyo en `pase/tu` y se cierra sola a las 8 h. **Números tiene siete páginas**: Cómo va, Tu semana, Día a día (con Excel y «qué cambia tus ventas»), ¿Y si…?, Tu carta, Tus turnos y Tus clientes; se imprime en hoja blanca. **El Diario va dentro de cada día de la agenda**: cómo ha ido frente a un día igual, qué ha pasado (con un toque) y gente que se fue sin mesa; el calendario trae la venta de cada día y lo que ya sabe la app (grupos, pedidos, pagos, vacaciones, cierres). Falta: verlo con un negocio de verdad y en un iPhone; que Marcos entre desde el panel de admin; Tablero y Mis datos, vacías. **Tu semana**: de lunes a domingo, se escribe sola (qué ha ido a mejor y a peor, mejor día, turnos que no se pagaron, lo que pasó); el dueño la cuenta en cinco pasos cortos, elige **una sola cosa** para la siguiente (se ve arriba de la agenda y es la misma tarea del plan) y se la manda a Marcos por WhatsApp viéndola antes. **Mediciones** (1/01), dentro de «Antes y después»: Día 1, Día 15 («a mitad de camino», sin veredicto) y Día 30, con seis datos a mano (ficha de Google ×3, banco, deuda a proveedores y lo que ya sale sin el dueño, doce cosas a tocar), tres columnas, Excel e impreso; la app pone además los clientes a los que puede escribir y propone el saldo y lo que queda por pagar (`cp`, `sb`, `pe` en js/pase-datos.js). **Plan de 30 días** (1/01), con el guion del dueño: Día 1 (cliente misterioso, reunión, Marcos prepara el plan), Día 2 (presentación, app y team building), aplicación por semanas con cada lunes «medimos y corregimos», y Día 30 (análisis general y si se sigue). Objetivos acordados que se miden solos, plan que se pega entero, y queda escrito qué se acordó y cuándo se hizo: de eso depende la garantía. **Jugadas** (1/01), con pestaña propia: movimientos hacia un objetivo; se dice que sí, que no o se habla, tres en marcha como mucho, se prueban unas semanas, la app las mide sola (también solo unos días o solo el mediodía), cuentan lo que pueden dejar y lo que están dejando, y se decide si se quedan. **Reuniones** (1/01): las del Plan salen solas, con el orden del día escrito solo; lo que se decide entra en el plan como tarea, acuerdo o jugada, y se ve si se cumplió; resumen para WhatsApp y pegar notas. **Documentos** (1/01): lo que falta para el Día 1, papeles pedidos, carpetas, lo que caduca y ver los PDF y las fotos dentro; los archivos van a la nube de cada negocio (`pase/archivos`), 7 MB por archivo y 150 MB en total. **Tablero, primera versión** (1/01): la mesa de timba con las 32 cartas y cada carta con su página, aún sin nada dentro. Siguiente: el dueño la ve y se empieza a llenar carta a carta (cuestionario del Día 1 y el Día 30, y su espacio de trabajo). El Tablero será una mesa de timba: las negras enfrente y las del negocio de su lado. **El código y el método NO van a este repositorio, que es público**: copia en el artefacto privado «El Pase por dentro» (`codigo-interfaz-4.json`, lo último; `codigo-elpase.json` es la versión anterior, de cantera).
  - **Guardado para más adelante en la interfaz de El Pase** (el dueño, 1/01: «todo lo que quede pendiente lo guardas para hacerlo más adelante»):
    - [ ] **Acceso de Marcos (coach)** desde el panel de admin: ver y escribir el plan, las jugadas y las reuniones de cada cliente.
    - [ ] **Borrar sin dejar rastro**: hoy el cliente puede quitar una tarea o un objetivo ya acordado y no queda escrito. Con el acceso de Marcos, lo acordado se archiva en vez de borrarse (de eso depende la garantía).
    - [x] Parte de la app de Mediciones publicada el 1/01 (sello 01/01/2027 02:19), con la batería en verde.
    - [ ] Verlo con un negocio de verdad y en un iPhone.
    - [ ] Entrar desde otro aparato sin pasar por la app.
    - [x] Reuniones y Documentos, publicadas el 1/01.
    - [ ] Conversación y Actividad: decidir si hacen falta.
    - [x] Tablero: la mesa de timba (1/01).
    - [ ] Dentro de cada carta, su espacio y su cuestionario del Día 1 y el Día 30. Antes hay que decidir cómo se protege el método: la dirección es pública.
    - [ ] Mis datos.
    - [ ] Cambiar «Plan 360» por «El Pase» en la app y en el panel.
- [x] **App y panel PUBLICADOS el 31/12, sello 31/12/2026 16:08**: El Pase dura 30 días (los que estén en marcha con 28 acaban en 28; Día 1 en viernes, Día 2 en lunes), ya no se firma el acuerdo antiguo y la app y el panel enlazan las condiciones de la web. Batería y emulador en verde.
- [x] **Precio corregido y publicado (26/12)**: el contrato que enlaza Stripe decía 100 € sin renovación y el mensaje de renovación del panel, 100 €/año. Ya dicen lo que se cobra (300 € + IVA el primer año, 240 € + IVA después).
- [x] **Garantía de El Pase en el acuerdo del Plan 360** (cláusula 5): escrita y probada en la rama; se publica con la siguiente versión de la app, cuando el dueño haya leído las condiciones. **Publicado el 31/12.**
- [x] **Panel del coach, dos guardados a la vez** (26/12): si se guardaba algo con el guardado anterior de camino, la pantalla podía quedarse con la copia vieja, y al cambiar de cliente en ese instante lo de uno podía ir a la ficha del otro. Corregido y probado en la rama; sale con la siguiente versión de la app y el panel (`bash deploy/actualizar.sh`, lo lanza el dueño). **Publicado el 31/12.**

**Claude, después**
- [ ] Llave por empleado (fase 2 de la puerta de acceso). **El dueño decidió el 26/12 dejarla PENDIENTE**: hacerla cuando el primer cliente lleve un mes bien y siempre antes de llegar a 10. Eliminar o desactivar a un empleado ya le impide entrar en la app; esto cubre a quien se la salte por fuera.
- [ ] Tablas de 2027 que faltan (BOE, enero y febrero): `docs/TABLAS-OFICIALES.md`.
- [ ] Repasar uno a uno los estados de `ingenieria/datos/estado.json`: hay arreglados que siguen «en validación» y hechos que figuran abiertos (GG-004, GG-007, GG-019, GG-046, GG-117…).

- [x] «Pruebas» en GitHub del 26/12 (51877036585): todo en verde, 399. La pasada anterior, la de la versión publicada (51872466558) dio 400 en verde y 2 en rojo, `manual` y `plan360-app-qa`: la app se comprobó y va bien, se ajustaron las dos pruebas.

**Ya funciona solo:** copia diaria cifrada de la plataforma con restauración probada (comprobado el 25/12) · vigilancia diaria de app, reservas, panel, web, pagos y copias (`vigilancia.yml`, ampliada y en verde el 26/12).

## AUDITORÍA COMPLETA 25/12/2026, primera vuelta

Recorrida entera (acceso, selector, portada, Cocina, Sala, Gestión, página pública) y probada con varios aparatos y cortes de red de verdad. Lo que no se puede volver a romper está en `CLAUDE.md`, apartado «Auditoría completa (25/12)».

**Arreglado, de más a menos grave:**
- [x] La tablet que volvía de un corte de wifi **pisaba lo que habían hecho las demás** (comandas, reservas, notas, turnos y stock). En la prueba de caña se descontaban 33 de 76 unidades vendidas; ahora, 76 de 76.
- [x] Al volver internet la app podía seguir **desconectada hasta 5 minutos** (cocina sin recibir comandas). Ahora vuelve en segundos.
- [x] Cierre de caja de madrugada: faltaban descuentos y anulaciones de la noche, lo de Glovo/Uber caía en el día siguiente y, con un día de descanso por medio, un cierre olvidado dejaba ventas fuera para siempre.
- [x] Editar y recargar al instante perdía el cambio; con el disco del aparato lleno dejaba de guardar **sin avisar**.
- [x] IVA del ticket descuadrado 1 céntimo en algunas cuentas partidas.
- [x] Panel: comparaba la semana a medias con la semana entera (−51 % cuando era −9,9 %) y el food cost pesaba por unidades, no por euros.
- [x] 1/1/2027: índice de módulos corregido y aviso donde se usen tablas oficiales de 2026.
- [x] Tesorería, Beneficio y Cuenta de Resultados: 10 veces más rápidas.
- [x] Página pública: nombres cortados en el móvil, «13,50 € desde», rótulo tapado, casilla descolocada.
- [x] Demo: «Reimprimir», «Factura» y «Anular» no hacían nada.
- [x] Selector de negocio en el móvil, con varios locales: al primero le desaparecían la flecha y la papelera, y cada sucursal ocupaba el doble de alto.
- [x] **Los lunes desaparecía lo que quedó sin hacer el domingo** en Distribución del trabajo y en «Mi puesto»: ahora avisa y «Verla» abre ese día (la prueba de «Mi puesto» fallaba todos los lunes por esto).
- [x] La batería daba por buenas pruebas con casos en rojo, y dos pruebas compartían archivo de resultados.

**Los tres encargos del dueño (25/12):**
- [x] **`GGGG` quitado del todo.** Escribirlo es un PIN incorrecto más. El propietario recupera el PIN **solo por email**; el del empleado lo restablece el propietario (Personal → su ficha → «Restablecer PIN a 1234»). Al quitarlo salieron tres callejones sin salida que `GGGG` tapaba, y están cubiertos:
  - Dueño **sin email vinculado**: la app avisa sin bloquear (campana, selector de negocios y Mi Negocio → PIN del negocio → «Tu acceso de propietario») y, si ya olvidó el PIN, le dice que escriba a GastroGoan. Tú le das uno nuevo en el panel: ficha del cliente → **«Nuevo PIN»** (el botón no existía). Conserva sus negocios.
  - Dueño que **cambió el PIN después** de vincular el email: el email apuntaba a la cuenta vieja y el enlace no servía. La app lo sabe y le pide confirmarlo otra vez. Con la regla opcional de abajo pasa solo.
  - **Móvil lento al volver del correo**: la pantalla de entrada se pintaba tarde y cerraba la ventana del PIN nuevo, con el enlace ya gastado.
- [ ] **Tú, LO PRIMERO** · Firebase de la plataforma → Authentication → Método de acceso: comprobar que **«Vínculo del correo electrónico»** está activado y que `app.gastrogoan.com` está en Dominios autorizados. Sin eso, un dueño que olvide el PIN solo podrá entrar con el que le des tú desde el panel. **Y hacer una prueba real de punta a punta** (pedir el enlace, abrirlo en el móvil, poner un PIN nuevo): a primeros de diciembre quedó apuntado que en la app publicada fallaba con un error que nunca se llegó a leer (`docs/PLAN-MIERCOLES.md`), y no consta que se haya vuelto a probar. En el emulador funciona; en el Firebase de verdad no lo he podido comprobar.
- [ ] **Tú, saberlo** · El plan gratuito de Firebase manda **5 enlaces de acceso al día para todos los clientes juntos**. Pasado el tope, la app dice que escriban a GastroGoan. Con el plan de pago por uso el tope es de 25.000.
- [x] La regla del email va dentro del archivo único de reglas (ver «Segunda vuelta», abajo).

- [x] **Freno a los intentos de PIN.** Tras 5 fallos seguidos hay que esperar 30 s, y cada fallo más dobla la espera (tope 5 minutos), con la cuenta atrás a la vista. Vale en los nueve sitios donde se teclea un PIN (empleado, propietario y negocio). Cuenta por persona y por aparato, aguanta recargar y los cambios de hora, y no para el servicio: los demás entran y una sesión abierta sigue cobrando. Límite: frena a quien prueba en la pantalla, no a quien sepa usar las herramientas del navegador en ese aparato.

**Decisiones del dueño:**
- [~] **Tablas oficiales de 2027.** Cargado todo lo publicado a 25/12/2026: salario mínimo, MEI, solidaridad, retención de las nóminas, módulos y modelo 130 al 19 %. Cada mes usa las tablas de su año, las nóminas guardadas pasan solas al año nuevo y la pantalla nombra lo que sigue siendo de 2026. Procedimiento y fuentes: `docs/TABLAS-OFICIALES.md`. **Falta, porque no está publicado o no se ha podido leer:**
  - [ ] Base máxima, bases mínimas por grupo y recargo de contratos de menos de 30 días → **Orden de cotización de 2027**, en el BOE (mirar en enero y febrero).
  - [ ] Escala autonómica del IRPF de la **C. Valenciana** para 2027 → Ley 5/2026, BOE-A-2026-19331 (ya publicada; faltan por leer sus tramos). **Madrid y Andalucía** la tenían en proyecto; del resto, mirar en el boletín de cada una.
  - [ ] Límite de retención con 2 o más hijos → algoritmo de retenciones 2027, web de la AEAT. No mueve ninguna retención (comprobado).
  - [ ] **Tú o tu gestor** · Abrir los enlaces del BOE de la tabla y confirmar las cifras: desde el taller solo se han podido leer a través del buscador.
- [x] **Cálculos de 2026 que la app publicada hace mal desde el 25/11** (RDL 43/2026): difícil justificación al 10 % con tope de 3.000 € (la app usaba 5 % y 2.000 €) y reducción de módulos al 10 % (usaba el 5 %). Afecta al IRPF anual de 2026 y al 130/131 del 4.º trimestre, que se presenta en enero: arreglado con esta tanda.
- [ ] **Dos pestañas a la vez y sin internet**: hoy avisa y pregunta antes de cerrar; quitar el riesgo del todo es un cambio mayor.

**Límites conocidos:** hasta que un aparato se actualice sigue pisando como antes; si dos aparatos cambian LO MISMO a la vez gana la nube y se avisa (decisión C2/T6).

## SEGUNDA VUELTA DE LA AUDITORÍA (25/12/2026)

**En producción: sello 26/12/2026 01:41** (tanda del 26/12). Antes: 25/12/2026 23:41 (primera y segunda vuelta de la auditoría, recuperación solo por email, freno al PIN, tablas oficiales 2027 y entradas/salidas de caja). Vuelta atrás: revertir en `main` el commit «Publicación 25/12», o Cloudflare Pages → Deployments → Rollback.

Código leído módulo a módulo; cada fallo se reprodujo antes de tocarlo y dejó una prueba. Reglas para no volver a romperlo: `CLAUDE.md`, «Segunda vuelta».

**Tuyo, por orden de importancia:**
- [x] (El dueño dice que ya está, 26/12; falta que confirme la prueba real de punta a punta.) **Recuperar el acceso por email, comprobado en la app publicada.** Desde esta versión es la única puerta de un propietario que olvida su PIN. En la Firebase de la plataforma → Authentication: «Vínculo del correo electrónico» activado y `app.gastrogoan.com` en los dominios autorizados; después, una prueba real de punta a punta. El plan gratuito manda pocos enlaces al día para todos los clientes: mirar el tope. Mientras tanto, la salida es «Nuevo PIN» en el panel de licencias.
- [ ] **VeriFactu: consulta con un asesor** las obligaciones del FABRICANTE del programa, que tienen su propia fecha, distinta de la de los clientes. Estado: `docs/VERIFACTU_PENDIENTE.md`.
- [ ] **Reglas de Firebase, un solo archivo** (el dueño las pega ya, sin esperar los 7 días: aún no hay clientes; solo tiene que abrir antes sus propios aparatos en la versión nueva): `reglas/propuesta-plataforma-completa.json`. Pasos y vuelta atrás en `reglas/NOTAS.md`.
- [ ] **Clientes antiguos y publicidad**: las fichas nuevas nacen sin permiso; las de antes siguen contando como si lo hubieran dado. Decídelo con el abogado (lo prudente: pedirlo otra vez).
- [x] (El dueño dice que hecho el 26/12; falta que confirme que `/version` dice 26/12/2026.) Worker de pagos: pegar en Cloudflare la versión del repositorio (pasos en `worker/README.md`, «Publicarlo») y comprobar que `/version` dice 26/12/2026. El límite de peticiones ya va dentro del código. El puente de pedidos externos no hace falta hasta que haya un cliente con Glovo o Uber conectado.
- [ ] Probar con aparatos de verdad: iPhone, iPad, impresora, cajón y un pago real de Stripe.

**Comprobado en directo el 26/12 (00:05):** `app`, `reservas` y `admin` sirven lo probado, byte a byte, y la app abre también sin conexión. Única diferencia: Cloudflare («Email Address Obfuscation», ajuste del dominio) reescribe el correo de contacto de Ayuda y añade su propio guion para descifrarlo; el cliente lo ve bien, pero depende de un fichero que no es nuestro. En la próxima tanda: envolverlo en `<!--email_off-->…<!--/email_off-->` o apagar ese ajuste.

**Tanda del 26/12 (hecha, con prueba cada una):**
- [x] Señal sin pagar: suelta la mesa a los 30 min; si paga tarde, la recupera o avisa de devolverla (`test/senal-caduca.mjs`). La app tiene que estar abierta en algún aparato.
- [x] «Ver mañana» en el pedido web de noche, casilla opcional de novedades y alérgenos en los extras (`test/extras-novedades.mjs`).
- [x] Producir una elaboración gasta sus ingredientes; mermas de platos ya hechos (`test/stock-produccion-mermas.mjs`).
- [x] Puente de pedidos externos: una clave por negocio (`test/puente-clave.mjs`). El puente no está desplegado; al desplegarlo, leer `worker/README.md`.
- [x] La puerta del negocio, DORMIDA, en las reglas que pega cada cliente (`bash test/emulador/run-puerta-negocio.sh`, 13 casos). No cambia nada hasta que la app la use.
- [ ] **Puerta de acceso, tres fases.** Fase 1 (reglas dormidas): hecha. Fase 3 (encenderla, negocio a negocio, tras probar con aparatos de verdad): pendiente, es la última. **Fase 2, sin empezar, pendiente de que el dueño diga que sí:** que la app cree una clave por empleado al ponerle el PIN, la presente en cada aparato y la borre al darlo de baja. Encenderla solo tras probarla con aparatos de verdad: un fallo aquí deja a un local sin sincronizar. Los negocios que ya tienen nube necesitan pegar antes las reglas nuevas.

## ESTADO 18/12/2026 (lo primero que hay que leer; manda sobre todo lo de abajo)

**En producción:** `app.gastrogoan.com` sello **18/12/2026 17:52** (incluye 2×1, combos revisados, producción, firma mensual de fichajes, manual al día, licencia 300 €, avisos). **En la rama, en batería, a punto de publicar:** licencia nueva a **300 € + IVA**, avisos sin botones mudos (incl. «Ver» de reglas antiguas → asistente), autoarreglo de la web de pedidos («mucho movimiento» por copia vieja) con detalle técnico, **promoción «lleva N, paga M» (2×1, 3×2) y combos** en TPV, web y app. Registro punto a punto: `docs/PLAN-DE-TRABAJO-APP.md`.

**Ya hecho y publicado desde el 27/11:** acceso por email, GG-126 (aviso de recibos), GG-127 (objetivos), GG-120/121/122/123, Plan 360 y mantenimiento separados, tandas 1-9 y 11 del plan, fichajes, alarma de pedidos.

### A · Lo que hace Claude (Yo)
- [x] **Publicado el 18/12 noche (sello 21:14)**: revisión independiente de cobros/reservas (4 fallos), producción que suma al stock, repaso de copias viejas (5 arreglos + aviso de «nube distinta»), gitleaks/Semgrep. Batería: sin fallos nuevos; emulador: solo el caso conocido de Plan 360. **Tuyo**: comprobar la web de pedidos con una demo.
- [x] **Producción en Distribución del trabajo** (18/12, en la rama y en batería): botón «Producción» junto a «Añadir» (plato, elaboración o menú, cantidad, día o cada semana), receta a un toque y «Hoja de producción» imprimible. Pendiente a futuro: que al marcarla hecha sume al stock de la elaboración.
- [~] **Web nueva** (25/12): hecha desde cero en `web-cero/` (ver su `LEEME.md`), en la vista previa gastrogoan-nueva.pages.dev, NO en gastrogoan.com. Las seis secciones están montadas en es/ca/en: Trayectoria, Mentalidad, El libro, El Pase, App y Le Petit Comité. **Falta**: que el dueño vea App y Le Petit Comité en un móvil de verdad, sus «cositas» de El Pase, los años por confirmar de la trayectoria, textos legales y Google, y pasarla a gastrogoan.com cuando él lo diga.
- [x] **Panel de Control, dos fallos** (vistos el 25/12 al montar la app dentro de la web; arreglados en la rama de la auditoría): la cifra «Resultado de hoy» sale diminuta, y en pantallas de unos 1000 px «Semana | Mes» se monta sobre el selector de fechas.
- [x] Control Center: tandas registradas el 18/12.
- [x] `plan360.mjs` (Mantenimiento): no depende de la hora (pasa con el reloj en 00:20, 12:00 y 23:50); falló solo con la máquina cargada por la batería. Si vuelve a fallar bajo carga, subir su espera.
- [x] Firma mensual del fichaje por el empleado (hecha 18/12, en batería; geolocalización DESCARTADA: LOPDGDD art. 90). Combos con 2×1 en el mismo plato: hoy no se combinan.
- [x] **Comprobado el 25/12 con el reloj en 4/1/2027 (lunes)**: ninguna prueba fallará por el cambio de año; las que quedaban en rojo eran por el reloj falso (datos de ejemplo de diciembre, código que corre dentro de Node) y pasan con los dos relojes a la vez. De paso salió el fallo de los lunes. Lo de abajo queda como historia.
- [x] **Pruebas independientes del año, ANTES del 1/1/2027** (≈25 pruebas con fechas fijas de 2026 fallarían ese día y pondrían rojo el CI de GitHub; no son fallos de la app). Lista en `docs/PLAN-DE-TRABAJO-APP.md` (registro del 18/12 noche).
- [x] Producción → stock (18/12): suma solo si la unidad de la tarea coincide con la de la elaboración; si no, no toca nada.
- [x] Repaso con ojos nuevos (18/12 noche, sello 23:49): Cobros, Take away, Reservas, Sala (6 arreglos) y Gestión Económica (3 arreglos; 4 decisiones de criterio apuntadas arriba para ti).
- [~] Herramientas automáticas de seguridad (18/12): **hecho** búsqueda de claves en todo lo versionado (solo sale la `apiKey` pública de Firebase de la plataforma, que no es un secreto; ninguna clave privada, de Stripe, de GitHub ni de AWS), cabeceras de los 4 dominios correctas (HSTS, CSP, nosniff; `app` y `admin` con X-Frame-Options; `reservas` embebible a propósito) y `npm audit`: 5 avisos altos, TODOS en herramientas de pruebas (puppeteer, ws, zod), que no viajan al cliente. **Hecho el 18/12 (noche)**: `.github/workflows/seguridad.yml` + `.gitleaks.toml` (gitleaks sobre todo el historial, rojo si hay algo; Semgrep solo informa; en cada subida a main y cada lunes; aún sin ver su primera ejecución en GitHub). **Falta** el repasado global de fallos de copias viejas (sección 3).
- [ ] Importar liquidaciones de Glovo/Uber/Just Eat cuando haya ficheros reales; combos y promociones: llevar el cupo diario (`maxUses`) también a combos.

### B · Lo que hace el dueño (Tú)
- [ ] **Probar la app de arriba abajo** (propia, con tus ojos) cuando se publique lo de hoy; anotar lo que no cuadre.
- [ ] Pedido web con **2×1 / combo y tarjeta de prueba de Stripe** (hoy solo probado con cuentas, no con cobro real).
- [ ] Abrir el enlace «Comprar licencia» (300 € + IVA) y confirmar que Stripe lo tiene activo; el de 240 € ya no se usa.
- [ ] Confirmar con el cliente de la «sirena» que era la alarma de pedidos pendientes.
- [ ] Leer los capítulos del manual (es/ca/en) y decir qué no cuadra. Frases de Batali: decidir.
- [ ] **Vigilante de reservas** (conmutación a Cloudflare si cae Hetzner): comprobar en GitHub si está activo (ver «LaLiga» abajo).
- [ ] Textos de «Mi trayectoria» y «Mentalidad», fecha del libro, glosario y 3 diseños para la **web nueva**.
- [ ] Resto de pendientes «Tú» de las secciones 1, 2 y 5: abogado (condiciones, privacidad, contratos 360 y mantenimiento, RGPD), informático (email y dossier), 2-3 primeros clientes, copia maestra y acceso de emergencia, practicar la marcha atrás en Cloudflare Pages, soporte (WhatsApp y horario), reglas de Firebase del pedido en grupo, Stripe (comisión y devolver el cobro de 0,55 €), borrar `FIREBASE_DB_SECRET`, segunda IA revisando el repositorio, probar I+D con clave real, hardware (térmica, cajón, iPhone/iPad), primer servicio real con un cliente.

### C · Juntos
- [ ] **LaLiga y servidor** (ver análisis siguiente): decidir cuándo mover app y web comercial; activar el vigilante; segundo servidor.
- [ ] Prueba de alta completa de un cliente nuevo en el dominio real; cobro automático del Plan 360 con Stripe; Glovo/Uber/Just Eat; ventas una a una en la nube (encender por negocio); cobro que se cuelga (sin causa confirmada).

### Auditoría contable independiente: decisiones de criterio RESUELTAS por el dueño (18/12 noche)
1A Tesorería queda como CAJA y se llama «Lo que queda en caja» · 2A la señal con anulación se deja como está (caso raro; hablarlo con el gestor) · 3A «Ventas» del Panel sin propina (`salesTotalForRange`); «Facturación bruta» de Tesorería sigue siendo caja con propina · 4A el food cost real solo cuenta MATERIA PRIMA, BEBIDAS y CAFÉ/INFUSIONES · 5A el día de inicio de un rango obedece los días marcados (`promoOccursOn`; `fechasDeRango` no cambia: lista los días del rango entero). Prueba: `test/promo-tipos-rango.mjs`.

### Auditoría contable independiente (18/12 noche): lo que se había apuntado (histórico)
Arreglados con prueba (`test/revision-gestion.mjs`): reserva de IVA de Tesorería con compensación de trimestres a favor, fecha local de los vales univalentes y mes/año de los gastos automáticos. **Quedan por decidir contigo** (la cifra depende de qué quieres que signifique):
- **Tesorería «Beneficio/Ahorro» ≠ Resultado neto de la Cuenta de Resultados**: Tesorería es de caja (incluye el sueldo del titular de un autónomo y la cuota entera del préstamo); la Cuenta de Resultados usa amortización + intereses. ¿Se deja de caja y se cambia la etiqueta/comentario, o se iguala? El Punto de equilibrio manual también suma el titular y la cuota.
- **Venta anulada que llevaba señal**: el paquete del gestor y el 303 difieren en 20 € de base / 2 € de IVA por periodo si la rectificativa cae en otro trimestre. Caso raro; hay que decidirlo con el gestor.
- **«Ventas» con y sin propina**: el Panel y Tesorería suman `sale.total` (con propina); la pestaña Ventas la resta. ¿Una sola definición?
- **«Tu food cost real este mes»** cuenta TODAS las compras variables (comisiones de Stripe, envíos…); «Usarlo» lo fija como objetivo y puede duplicar la comisión del datáfono.
- **Promoción en rango con días concretos**: el día de inicio siempre cuenta aunque no sea uno de los días marcados (lo fija `test/promo-tipos-rango`). ¿Es lo que quieres o debe obedecer los días también el primero? Si lo cambias, hay que tocar `promoOccursOn` y `fechasDeRango`.
- Código muerto: `libroIngresos` (js/hr.js) no incluye vales univalentes y nadie lo llama; si se reactiva, su IVA no cuadra con el 303.

### LaLiga: análisis y recomendación (18/12)
- **Hoy:** solo `reservas.gastrogoan.com` sale de un servidor propio (Hetzner, IP 5.222.10.11). La app, el panel y la web comercial siguen en Cloudflare Pages, que algunos operadores bloquean en partidos.
- **Qué sufre cada cosa en un bloqueo:** la app instalada abre desde su copia guardada (`sw.js`) y los datos van por Firebase (Google), pero **quien abre por primera vez, o con la copia borrada** (Safari de iPhone la borra tras ~7 días sin uso), no entra. La web comercial (`gastrogoan.com`) la ve un cliente nuevo: **es la que más duele al vender**.
- **Recomendación por orden:** (1) activar el vigilante y poner el **segundo servidor** (Oracle gratis o Hetzner ~5,5 €/mes) ANTES de mover nada; (2) mover primero la **web comercial** (estática, pequeña, sin riesgo de datos); (3) mover la **app y el panel** cuando haya dos servidores y se haya visto funcionar un partido; (4) mantener Cloudflare Pages como marcha atrás. No es buen momento de mover la app entera con UN solo servidor: se pasaría de «bloqueado alguna vez en partido» a «caído si falla esa máquina», que es peor para quien ya es cliente.
- **¿Conmutación automática Hetzner → Cloudflare?** **No, no es automática por defecto.** Existe un vigilante en GitHub Actions (`.github/workflows/vigilante-reservas.yml`, cada 5 min) que, si Hetzner no responde 3 veces, apunta el dominio a Cloudflare Pages; pero **nace en simulación** y solo actúa si el dueño creó los secretos `CF_API_TOKEN`/`CF_ZONE_ID` y la variable `VIGILANTE_ACTIVO=si`. Tarda 5-15 min y **en un partido no sirve** (Cloudflare está bloqueado). Dos registros A (con segundo servidor) cubren solo «el servidor rechaza la conexión», no «colgado» o «error 503».

### Producción en Distribución del trabajo (diseño, 18/12)
Hoy `d.produccion[día]` es la plantilla semanal de tareas escritas (su nombre engaña) y `d.tareasUnicas[fecha]` las puntuales. Se añade a la tarea puntual y a la semanal un bloque opcional `prod = {tipo:'plato'|'elab'|'menu', nombre, cant, unidad}`: se elige con buscador de la carta, escandallo o menús, se pone cantidad y se asigna a un empleado y un día. Sale en «Mi puesto» como cualquier tarea (misma cuenta «hechas/total»), con la receta a un toque, y el propietario ve la **hoja de producción del día** (todo lo que hay que producir, por empleado y total) para imprimirla. No toca stock en esta primera versión.

⚠️ Las secciones de abajo son del 25-27/11 y se conservan como historial: donde choquen con este bloque, manda este.

## GG-126 y GG-127 (10/12, rama de trabajo, sin publicar)
- **Aviso de recibos (GG-126)**: gasto fijo con «Avisar N días antes» (3 por defecto al crearlo; vacío = sin aviso; los anteriores no avisan) y compra con vencimiento opcional (`fechaPago` + `avisoDias`) salen en la campana y en «Hoy — Atención»; el recibo domiciliado avisa el día del cargo sin pedir pagar. Un gasto fijo no tiene «marca de pagado»: el aviso caduca al pasar el día y «Visto» lo apaga por aparato. Prueba `test/aviso-recibos.mjs`.
- **Objetivos por periodo (GG-127)**: `DB.ge.objetivos['AAAA-MM'|'AAAA-T1'|'AAAA']`; tarjeta al principio de Gestión Económica › Ventas y resumen en el Panel (`js/finance.js` `objProgreso`). Prueba `test/objetivos.mjs`. Pendiente: capítulo del manual en los tres idiomas y pregunta de Ayuda.
- [ ] **Yo** · Publicar con el resto de la tanda (`deploy/actualizar.sh`, commit y merge a `main`).

## Estado 27/11

**Publicado hoy:** `app.gastrogoan.com/version.json` con sello **27/11/2026 07:15** (merge `8229c6cb` en `main`). Incluye:
- **Pedido en grupo en la mesa (QR)**: los comensales piden y pagan cada uno su parte desde su móvil, con huecos fijos por comensal en `mesaGrupo` de la nube del negocio. **Apagado por defecto**: solo se ofrece si el negocio activa la casilla de grupo en Mi Negocio y el QR de mesa está activo. Un negocio sin las reglas nuevas, o sin su nube propia, sigue con el pedido normal.
- **Sonda de reglas**: `comprobarEspejoEnNubePropia` comprueba los topes de las reglas antes de publicar el espejo.
- Pequeños pendientes: «atrás» cierra los paneles antes de salir, textos de ajustes por aparato, prueba de versión vieja en el emulador, herramientas de seguridad y fiscal (escala 2025 del País Vasco comprobada en Álava y Gipuzkoa).
- Batería completa de anoche: **EXIT 0** (según el coordinador).

**Acceso por email (30/11, rama `claude/beautiful-dijkstra-58bru6`, sin publicar):** el alta del generador manda el enlace al email del propietario y la app lo liga a su cuenta sin preguntar el email (`vincular` y `email` en la URL). Reenvío desde la ficha del cliente. Prueba: `SOLO=acceso-email.mjs bash test/emulador/run.sh` 9/9.
- [ ] **Yo** · Publicar: `deploy/actualizar.sh`, commit y merge a `main` (incluye el panel: `test/alta-generador.mjs` fallará hasta entonces, por la copia).
- [ ] **Tú** · Firebase Auth de la plataforma: activar «Enlace de email» y confirmar que `app.gastrogoan.com` está en Dominios autorizados.
- [ ] **Tú** · Si las reglas de la plataforma cambian en el repositorio, pegarlas en la consola (en esta tanda no han cambiado).

**Lo que queda del dueño (Tú):**
- [ ] **Tú** · Pegar en Firebase las reglas del pedido en grupo, en los dos sitios: las de cada negocio (`reglas/reglas-de-cada-negocio.json`) y las de la plataforma (`reglas/reglas-de-la-plataforma.json`). **Hasta que no las pegues, el grupo no se ofrece en ningún negocio** (no pasa nada más: sigue todo como pedido normal).
- [ ] **Tú** · Stripe: revisar la comisión por cobro (parte fija incluida, a cargo del restaurante, no de GastroGoan) y **devolver el cobro de prueba de 0,55 €**.
- [ ] **Tú** · Borrar el secreto heredado `FIREBASE_DB_SECRET` de Cloudflare cuando confirmes que la cuenta de servicio funciona (hoy queda solo de respaldo).
- [ ] **Tú** · Abogado: condiciones de compra, privacidad, contrato del Plan 360, acuerdo de mantenimiento (y su traducción), contrato de encargado y registro de actividades RGPD.
- [ ] **Tú** · Elegir 2 o 3 primeros clientes a los que puedas llamar cada día.
- [ ] **Tú** · Informático: enviar el email y el dossier (ya redactados, en PDF). Antes, que diga si el análisis tiene coste.

**Sin probar todavía (ni con hardware ni con emulador de dos móviles reales):**
- El pedido en grupo con **dos móviles reales**, un cobro real de cada comensal y la mesa cerrada por el camarero. Las pruebas de emulador `test/emulador/grupo-mesa.mjs` y `grupo-reglas.mjs` existen y están en `run.sh`, pero no hay una pasada con hardware.
- Impresora térmica, cajón, iPhone y iPad (sigue como en la sección 3).
- El cobro del grupo con Stripe en modo real, con reglas pegadas en el negocio.

## 1. En curso ahora mismo
- [x] **Yo** · Pedido en grupo en la mesa (QR): publicado en `main` el 27/11 (commits `9102808c` y `8229c6cb`), apagado por defecto. Detalle en «Estado 27/11».
- [x] **Yo** · Plan 360º, tanda 2: publicada en `main` el 25/11 (commit `0f51e962`: panel del coach, fotos aparte, marcador semanal, informe de cierre, datos del coach fuera del código, manual en es/ca/en). Cerrada el 26/11 con la **prueba de ciclo completo** (`test/plan360-ciclo-app.mjs`: 5 etapas × 320/360/390 × es/ca/en × 17 pantallas; `test/plan360-ciclo-panel.mjs`: 4 etapas × 3 anchos × 19 pantallas) y un arreglo: la descripción de una tarea que fuera el aviso «(Contenido pendiente de definir)» se pintaba al cliente (`plan360DescReal`, js/app.js). Ambas pruebas están en `todo.sh`.
  - **Sigue abierto del Plan 360**: el **cobro automático con Stripe** (decisión tuya, aparcado). Haría falta: enlace de pago o Checkout de Stripe para 950 € + IVA (o 475 € + 475 € el día 15), una ruta nueva en el Worker (`worker/pagos-worker.js`) que reciba el aviso firmado de Stripe y lo deje en `gastrogoan/pagos`, que el panel lo escriba en `plan360Servicio.cobros360`, el aviso en la agenda y pegar el Worker a mano en Cloudflare. Hoy los cobros se anotan a mano en el panel.
  - **Contrato propio del mantenimiento** (`PLAN360_MANT_CONTRACT_TEXT`, «Acuerdo de servicio de mantenimiento»): **publicado con la tanda del 26/11** (sello 15:33; comprobado en `deploy/app/public/index.html`). El negocio lo lee y lo firma al pulsar «Sí, quiero activarlo»; el panel lo ve en Documentación inicial › «Acuerdo de mantenimiento» (sin enviar / enviado / firmado) y puede prepararlo, enviarlo o firmarlo en persona. «Mi agenda» avisa de «Mantenimiento activo sin acuerdo firmado». La cláusula 11 del acuerdo del 360 remite a este contrato (los ya firmados no cambian: `signedText`). Prueba `test/plan360-contrato-mant.mjs`. El cobro es por **Stripe, no transferencia**: el IBAN del coach ya no es obligatorio. Un negocio que ya estaba en mantenimiento recibirá el aviso «Firma el acuerdo de mantenimiento».
  - **Falta:** que el abogado revise el contrato del 360 y el de mantenimiento (ver «Tú», sección 2).
  - Comprobar con el abogado el contrato del Plan 360 y el nuevo del mantenimiento (con los datos del coach ya fuera del código: si alguna vez estuvieron en el repositorio público, siguen en su historial).
- [x] **Yo** · Batería completa y publicación con sello **26/11/2026 15:33** (en `origin/main`, commits `181778eb`/`41319a48`; después `7b6cfc00` y `839319f4` con la cuenta de servicio de los Workers). Contenido: CSP de las tres webs, revisión de seguridad, PIN H3, ventas de plataformas en el cierre, ventas por meses (apagado por negocio), fiscal, contratos del Plan 360º y mantenimiento, favicon de reservas.

## 2. Antes del lunes (para vender tranquilos)
Detalle en `docs/CHECKLIST-LUNES.md`.

**Hecho y publicado (26/11):**
- [x] **Yo** · Revisión de seguridad con mentalidad de atacante: CSP, filtro de bots, aforo con autocuración y regla de `aforoHold`, `PUENTE_CLAVE` obligatoria, Worker de pagos que exige la cuenta del dueño, `tenantLookup` endurecido.
- [x] **Yo** · Cifrado del PIN reforzado (H3, PBKDF2, migración perezosa; el H2 sigue por compatibilidad, ver CLAUDE.md).
- [x] **Tú** · Pruebas reales del 26/11: reserva en la web publicada, entrada como empleado, **cobro real de 0,55 €** con el aviso de Stripe marcando el pedido como pagado, UptimeRobot, verificación en dos pasos, servidor de Hetzner nuevo (el viejo, borrado), reglas de Firebase de la plataforma y del negocio pegadas.
- [x] **Juntos** · Retirado el «Database secret» obsoleto como método principal: los Workers usan una cuenta de servicio. Queda el secreto como respaldo (ver «Tú» en Estado 27/11).
- [x] ~~Turnstile~~ **descartado a propósito** (las reglas de Firebase no pueden exigir un captcha y haría falta un Worker intermedio, justo lo que el servidor propio evita).

**Pendiente:**
- [ ] **Yo** · Herramientas automáticas: gitleaks, Semgrep, `npm audit`, cabeceras de los tres dominios.
- [ ] **Tú** · Segunda IA (Gemini o ChatGPT) revisando el repositorio con los mismos objetivos de atacante.
- [ ] **Juntos** · Prueba de alta completa de un cliente nuevo en el dominio real.
- [ ] **Tú** · Escribir tu DNI e IBAN en «Mis datos de coach» del panel (el IBAN ya es opcional: los contratos cobran por Stripe; el DNI sí hace falta).
- [ ] **Tú** · Comprobar el enlace de Stripe de la App y que la web diga 300 € + IVA el primer año.
- [ ] **Tú** · Abogado: condiciones de compra, privacidad, contrato del Plan 360, acuerdo de mantenimiento (y su traducción al catalán y al inglés), contrato de encargado y registro de actividades RGPD.
- [ ] **Tú** · Soporte: WhatsApp, horario y qué hacer si un cliente pierde el PIN.
- [ ] **Tú** · Elegir 2 o 3 primeros clientes a los que puedas llamar cada día.
- [ ] **Tú** · Copia maestra fuera de nuestras cuentas (código, `issuedCodes`, `ownerNames`, `codeClaims`, `adminSalesLog`) y segunda persona con acceso de emergencia. La verificación en dos pasos ya está hecha; faltan los códigos de recuperación impresos.
- [ ] **Tú** · Practicar una vez la marcha atrás en Cloudflare Pages (versión anterior en dos clics).
- [ ] **Tú** · Informático: enviar el email y el dossier (ya redactados, en PDF). Antes, que diga si el análisis tiene coste.

## 3. Después del lunes (por orden)
- [ ] **Juntos** · **Plan de continuidad: que la app no se caiga y no dependamos de nadie.** Un solo punto con cinco partes: (1) copias fuera de nuestras cuentas, del código y del registro de licencias (`issuedCodes`, `ownerNames`, `codeClaims`, `adminSalesLog`), con una restauración probada de verdad; (2) accesos de respaldo, o sea verificación en dos pasos, códigos impresos y una segunda persona con acceso de emergencia en GitHub, Cloudflare, Firebase y Stripe; (3) volver a la versión anterior en dos clics, practicado una vez; (4) vigilancia gratuita que avise si cae `app.`, `reservas.` o `admin.`; (5) guías al día (`CLAUDE.md`, `docs/GUIA-PARA-EL-DUENO.md`) y un procedimiento para que otra persona o IA pueda retomar el proyecto sin nosotros. Detalle en `docs/GUIA-PARA-EL-DUENO.md`, secciones 3 a 5 y 9.
- [x] (hecho 18/12, ver arriba; queda abierto solo el aviso del espejo público al arrancar con copia vieja, baja) **Yo** · **Repasado global de fallos de copias viejas** (lo que pidió el 25/11 tras el bug de la contraseña): empleados (bajas, permisos, sesiones abiertas), nombre y licencia del negocio, web pública frente a la app, ajustes por aparato (claves de IA, VeriFactu, idioma, QR de mesa). Un agente a la vez, con una prueba por hallazgo.
- [~] **Tú** · Ventas una a una en la nube (26/11, `js/ventas-nube.js`): HECHO y probado con emulador de dos aparatos, pero **apagado en los negocios existentes**. Tras publicar, activarlo en un negocio con muchas ventas (Mi Negocio → Datos) cuando TODOS sus aparatos hayan abierto la app actualizada. Ver CLAUDE.md.
- [~] **Yo** · Cobro doble de la misma mesa en dos aparatos: arreglado en código (las dos ventas se conservan; `ventaIdBase` en js/core.js; prueba `test/cobro-misma-mesa.mjs`). Pendiente de confirmar: el emulador `test/emulador/cobro.mjs` (casos 1 y 1b) y el caso 3 (reserva que aparece sola), que seguía en rojo por otra causa el 26/11. Repetir con el emulador antes de darlo por cerrado.
- [ ] **Yo** · Cobro que se cuelga: sigue sin causa confirmada. Cuando lo notes, dime cuántas ventas llevas en el día y qué pulsas.
- [x] **Yo** · `tenantLookup` endurecido el 25/11 (no se puede apuntar a otra nube ni borrar) y publicado. Reglas pegadas por el dueño el 26/11.
- [x] **Yo** · Política de contenido (CSP) de las tres webs: hecha y publicada (con `'unsafe-inline'` a propósito; `test/csp.mjs`).
- [x] **Juntos** · «Secreto heredado de Firebase» sustituido por cuenta de servicio (26/11). Falta borrar el secreto (ver Estado 27/11).
- [x] **Yo** · Barredor de ventanas a 360 px (`test/ventanas-todas.mjs`): **arreglado el cuelgue** (esperaba a animaciones infinitas de la portada). Termina en ~10 s por vista. ⚠️ Cobertura baja, pendiente: inicio abre 0 ventanas, Mega Lista 1 de 5 botones, I+D 1 de 7; una corrida sin ventanas ya sale en rojo. Ver `CONTROL_CALIDAD/INCIDENCIAS.md` C-05.
- [~] **Yo** · Pruebas antiguas del emulador (QR y espejo): `espejo-sesion` **arreglada**. `cobro.mjs` ya sale con código 1 si algo falla; el estado de `cobro`, `aparato-nuevo` y `qr-mesa-nube` está en la sección 3 quater.
- [ ] **Yo** · Importar la liquidación de Glovo, Uber Eats y Just Eat cuando tengamos ficheros reales (ventas, comisión e IVA).
- [ ] **Tú** · Mensajes a Glovo, Uber Eats, Just Eat y Deliverect para pedir acceso a su API (textos preparados antes). Credenciales de pruebas siempre por `request_credential`, nunca en el chat.
- [ ] **Juntos** · Servidores para LaLiga (ver sección 4): segundo servidor y probar en un partido real.
- [ ] **Tú** · Probar con una clave real de IA el módulo de I+D (Gemini, Claude o ChatGPT). Sin eso no sabemos si el módulo vale.
- [ ] **Tú** · Probar con el hardware delante: impresora térmica, cajón, iPhone y iPad.
- [ ] **Juntos** · Cobro automático del Plan 360º con Stripe y delivery (Glovo/Uber/Just Eat): ambos se hacen «juntos», más adelante.
- [ ] **Tú** · Primer servicio real con un cliente: es lo que más fallos encuentra.

## 3 bis. LaLiga: decidido el 25/11 (noche), esperar y ver
- Fase 1 hecha: la web de reservas sale de un servidor de Hetzner. **Recreado el 26/11: IP actual 5.222.10.11** (el de 5.222.2.92 se borró). Vigilado con UptimeRobot. **Se deja con UN solo servidor unos días y se mira cómo va** (vigilancia + un partido real) antes de más cambios.
- **Para valorar después, por este orden:** (1) segundo servidor con dos registros A (los navegadores prueban el otro solos si uno cae); (2) versión 3 del servidor: web comercial `gastrogoan.com` y desvío de los pagos de Stripe a través del servidor (sin mover claves); (3) cambio automático a Cloudflare si el servidor cae (vigilante en GitHub + llave de Cloudflare limitada; tarda 5-15 min; ver las limitaciones en la conversación del 25/11).
- **La app y el panel NO se mueven** (decisión razonada: quien ya tiene la app instalada no sufre bloqueos; moverla concentra el riesgo en una sola máquina).

## 3 ter. Revisión completa de pendientes (25/11, noche): lo que se añadió a la lista
Tres lectores revisaron todos los documentos de pendientes y comprobaron contra el código qué sigue abierto (descartaron unos 55 puntos ya hechos). Se añadieron: protección contra bots en la web de reservas (hecha el 26/11 con campo trampa y mínimo de 3 s; Turnstile descartado); el PIN del cliente en claro en `adminSalesLog` del generador; fiscal sin código (horas extra, finiquitos, 349, comisiones de Glovo en el 347, límites de módulos, País Vasco foral y ejercicios ≤ 2022); pequeños (fecha fija en `js/novedades.js`, 8 frases que faltan, «atrás» desde la hoja de Escandallo/Fichas y las ventanas, constante residual `PLAN360_DEFAULT_PROGRAM` en el panel, documentos viejos). **Cerrado el 26/11:** fecha de Novedades (`localeActual()`, prueba `novedades-fecha`), constante del panel (campo `task` quitado, la lectura se conserva), 8 frases con cita comprobada en Wikiquote (365, `frases-dia`), «atrás» de Escandallo y Fichas (`atras-hojas`; las ventanas-modal ya cierran con «atrás» desde el 18/11), documentos viejos (sección 8 marcada histórica). Detalle en `CONTROL_CALIDAD/INCIDENCIAS.md`, C-01 a C-08. Sigue abierto: criterios del gestor; repetir el vídeo en un Android real; VeriFactu (no sirve aún: falta cuenta de pago, declaración responsable —el enlace apunta a un fichero inexistente— y decisión autónomo/sociedad); pedido en grupo y fidelización; los ~90 emojis del generador; inspección visual de los paneles del coach.
- Contradicción de `tenantLookup` cerrada: se endureció el 25/11 (`reglas/NOTAS.md` conserva el estudio del 17/11 como histórico).

## 3 quater. Pruebas del emulador (26/11)
Ejecutadas de verdad el 26/11 con el emulador oficial (`SOLO=<prueba> bash test/emulador/run.sh`; arranca sin problemas aquí):
- `aparato-nuevo.mjs`: **9 de 9 en verde**, repetida dos veces (sin fallos intermitentes).
- `qr-mesa-nube.mjs`: **7 de 7 en verde**, repetida dos veces.
- `cobro.mjs`: sale con **código 1** si algo falla. Estado el 26/11: 2 de 4 en rojo (casos 1 y 1b, el cobro doble de la misma mesa). Ese fallo tiene arreglo en código desde el 26/11 (ver sección 3); **falta repetir la prueba**. El caso 3 (reserva nueva aparece sola) seguía en rojo por otra causa. `cobro.mjs` no está en `run.sh`.

## 4. LaLiga (bloqueos de Cloudflare en partidos)
- Causa: operadores bloquean por IP; Cloudflare no da IP dedicada en el plan gratuito.
- Estado: UN servidor (Hetzner, 5.222.10.11) con la web de reservas; el segundo está por decidir. Plan: dos servidores con IP propia en proveedores distintos (por ejemplo Hetzner y otro), con Caddy, `unattended-upgrades` y despliegue automático desde GitHub. Primero la web de reservas y la comercial; la app después. Kit preparado en `servidor/`, sin usar.
- Coste previsto: unos 5 a 10 € al mes por servidor. Es la excepción a tu norma de cero cuotas, ya aceptada.
- [ ] **Tú** · Elegir proveedores y crear las cuentas. **Yo** · comprobar antes que las IP no estén en la lista de bloqueo (hayahora.futbol), preparar el kit y probarlo en un partido.

## 5. Decisiones que dependen de ti
- [ ] ¿Repositorio privado? Oculta el generador de licencias, pero tiene tres consecuencias: (1) la revocación de licencias se lee de `raw.githubusercontent.com` en `js/core.js` y dejaría de funcionar (sería fail-open, nadie se bloquea, pero tampoco se revoca); (2) el servidor de Hetzner baja la web de GitHub sin llaves y dejaría de poder; (3) GitHub Actions pasa a 2.000 min/mes y la batería completa en cada push los gastaría.
- [ ] Cobro automático del Plan 360º y delivery: decididos «juntos», más adelante.
- [x] `tenantLookup`: corregido. Ventas por meses: hecho, apagado en negocios existentes (se enciende por negocio).
- [ ] ¿Traducir el contrato del Plan 360 al catalán y al inglés con revisión legal, o dejarlo solo en castellano?
- [ ] ¿Cuándo se migra todo (app, comercial y admin) al servidor propio?

## 6. No prometer todavía
VeriFactu como funcional · pedidos de Glovo/Uber/Just Eat dentro de la app · Bizum con Stripe Connect v2 · cobro automático del Plan 360 (hasta que esté hecho) · pedido en grupo en un negocio sin las reglas pegadas · que no habrá fallos.

## 7. Hechos hoy (25/11)
- Cambio de contraseña: la antigua deja de valer en todos los aparatos (dueño) y el PIN del trabajador manda la nube. Publicado con sello 25/11/2026 11:44.
- Dossier técnico para el informático (PDF y Word) y borrador de respuesta.
- Plan 360º: auditoría completa, plantilla base de 34 tareas, arreglos de la tanda 1 en app y panel.
- Documentos: `docs/CHECKLIST-LUNES.md`, `docs/GUIA-PARA-EL-DUENO.md` y este.

## 8. Hechos el 26/11
- Publicación con sello 26/11/2026 15:33 (ver sección 1). Workers con cuenta de servicio. El Worker `gastro` se recreó sin Git (estaba conectado a GitHub y se redesplegaba borrando el código de pagos). Servidor de reservas recreado. Documentos para el informático: `docs/PREVISION-DE-COSTES.md`, `docs/RGPD-REGISTRO-DE-ACTIVIDADES.md`, `docs/RGPD-CONTRATO-ENCARGADO.md`.

## 9. Hechos el 27/11
- Publicación con sello 27/11/2026 07:15: pedido en grupo en la mesa (apagado por defecto), sonda de reglas, pequeños pendientes (ver «Estado 27/11»).
- Batería completa de anoche: EXIT 0.


## C1/B del Control Center (11/12): preparado, a la espera de ti
- [ ] **Tú** · Cuando quieras cerrar la suplantación de propietarios (GG-015): publicar la app (lleva `movedFrom`), esperar ~7 días y pegar `reglas/propuesta-plataforma-b1.json` en la plataforma. Pasos exactos y cómo deshacerlo en `reglas/NOTAS.md` (sección «C1/B»). **No pegues nada antes de publicar la app.**
- [ ] **Tú** · Tras actualizar, en cada negocio copiar el enlace/QR NUEVO de Mi Negocio (lleva la huella `k`, GG-076) y reimprimir el QR. Los antiguos siguen funcionando, sin esa protección.


## Estado a 19/12/2026 (sello 19/12/2026 02:54)

- **Hecho**: revisión de cobros/reservas/sala/gestión, reglas de plataforma con lectura de admin y versión «candada», paso «Elige tu plan de Firebase» en el alta, desconexión por inactividad de la web pública, botonera del TPV, herramienta de limpieza de espejos (borrados 40.169), seguridad en GitHub (gitleaks + semgrep verdes), `docs/SEGUIMIENTO-NUEVOS-CLIENTES.md`.
- **Dueño**: confirmar con el gestor la reducción de 6.498 € (no se ha tocado); en 2-3 días mirar `403 no_dueno` en Cloudflare y el uso de Firebase; pedido web con 2×1/combo pagando con tarjeta de prueba y devolución; impresora/cajón/I+D con clave real; decidir segundo servidor de LaLiga (a ~20 clientes); emojis del generador y `plan360.html`.
- **Claude**: segunda pasada de limpieza de los «Bar»/«Casa Manolo…» (primero «Clasificar»); fiscal abierto (Bizkaia, ejercicios ≤ 2022, tope de módulos 2026); «Pruebas» de GitHub falla en 2 casos que necesitan emulador/Caddy (en local pasan).
