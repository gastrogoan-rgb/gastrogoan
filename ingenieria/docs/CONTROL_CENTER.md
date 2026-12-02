# GastroGoan Engineering Control Center

Estado: **EN VALIDACIÓN** (construido el 2/12/2026)

Centro de mando de la auditoría, la reparación y la preparación comercial. Es la fuente de verdad del estado del proyecto y el canal de comunicación con dirección.

## Cómo está hecho (y por qué)

| Pieza | Dónde | Qué hace |
|---|---|---|
| Datos | `ingenieria/datos/estado.json` | Fases, tareas, incidencias, reparaciones, decisiones, mensajes, copias de seguridad. Versionado en git: sobrevive a cualquier sesión y cada cambio se ve en un diff. |
| Actividad | `ingenieria/datos/actividad.jsonl` | Un evento por línea (fecha de Madrid, fase, módulo, acción, resultado, evidencia, estado). Solo se añade, nunca se reescribe. |
| Diagnósticos | `ingenieria/datos/diagnosticos/D-*.json` | Cada ejecución del motor, con comprobaciones, pruebas y errores capturados. `ultimo.json` = la más reciente. |
| Inventario | `ingenieria/datos/inventario.json` | Lo genera el motor: ficheros, JS, funciones, pruebas, entregables. |
| Motor | `ingenieria/diagnostico.mjs` | Diagnóstico real y de solo lectura: git, inventario, sintaxis (también los scripts en línea de los HTML), declaraciones repetidas en el script concatenado, JSON, secretos, `npm audit`, pruebas clave; `--completo` añade la batería entera y el historial de git. |
| Órdenes | `ingenieria/cc.mjs` | La única puerta para escribir el estado. Rechaza estados y gravedades que no existen y **no deja marcar VALIDADO sin evidencia**. |
| Panel | `ingenieria/app/index.html` + `datos.json` | Se publica como artefacto PRIVADO de claude.ai (no en ningún dominio de GastroGoan). |
| Respuestas | Base de datos del artefacto, colección `respuestas` | Lo que el dueño escribe en «Comunicación». |

Decisión: DT-001 en el registro. El panel no se conecta a ninguna nube de clientes ni lleva secretos (`cc.mjs snapshot` se niega a generar los datos si encuentra algo con forma de secreto).

## Uso

```bash
node ingenieria/cc.mjs estado                    # al empezar: resumen y lo que espera al dueño
node ingenieria/diagnostico.mjs                  # diagnóstico rápido (segundos)
node ingenieria/diagnostico.mjs --completo       # + batería entera (260+ pruebas, ~30-60 min) + historial de git
node ingenieria/cc.mjs evento "Qué se hizo" --modulo X --resultado Y --evidencia Z
node ingenieria/cc.mjs add incidencias '{"titulo":"…","gravedad":"P1","modulo":"…", …}'
node ingenieria/cc.mjs set incidencias GG-003 estado="EN REPARACIÓN"
node ingenieria/cc.mjs set tareas T-007 estado=VALIDADO evidencia="test/emulador/x.mjs 12/12"
node ingenieria/cc.mjs respuesta M-003 "texto de la respuesta del dueño"
node ingenieria/cc.mjs snapshot                  # genera ingenieria/app/datos.json
node ingenieria/cc.mjs informe                   # exporta ingenieria/informes/estado-AAAA-MM-DD.md
```

Publicar el panel (lo hace Claude): `snapshot` y después la herramienta Artifact con `ingenieria/app/index.html` y `files: {"datos.json": "ingenieria/app/datos.json"}` sobre la misma URL. Capacidades: `db` (respuestas) y `downloads` (exportar).

## Para el dueño

- **Abrirlo:** el enlace del artefacto (privado). En el móvil se ve igual que en el PC.
- **Consultar el estado:** pestaña Resumen. El % solo cuenta tareas VALIDADAS con evidencia.
- **Incidencias / pruebas / actividad:** sus pestañas, con filtros.
- **Responder:** pestaña Comunicación → escribir debajo del mensaje → Enviar. También hay «Mensaje nuevo para Claude».
- **Exportar:** Documentos → «Exportar informe».

## Limitaciones (dichas claro)

- **No es en directo.** El panel enseña la foto del último `snapshot` publicado (la hora está arriba a la derecha). Claude lo publica tras cada bloque de trabajo.
- **Las respuestas no llegan a la terminal al instante.** Claude las lee al empezar cada sesión (`ArtifactData list respuestas`), las apunta con `cc.mjs respuesta` y el mensaje pasa a «respondido». No hay conversación en tiempo real con el proceso de Claude Code, y el panel no lo finge.
- **El diagnóstico automático no es una auditoría de seguridad**: no sustituye a pruebas con el emulador ni a la revisión independiente.
- No hay type-checking: el proyecto es JavaScript sin tipos (DT-002).

## Reanudar en otra sesión

1. Leer `ingenieria/docs/CONTINUIDAD_DE_TRABAJO.md`.
2. `node ingenieria/cc.mjs estado` y `git log --oneline -10` (comprobar que lo escrito coincide con el repositorio).
3. Leer las respuestas del panel y apuntarlas.
4. `node ingenieria/diagnostico.mjs` para ver el estado real de hoy.
