# Registro de incidencias

Estado: **EN ANÁLISIS**

El registro vive en UN solo sitio para no tener dos versiones que se contradigan: `ingenieria/datos/estado.json → incidencias`. Se consulta en la pestaña «Incidencias» del Control Center (con filtros) y se exporta con `node ingenieria/cc.mjs informe`.

Gravedades: P0 crítico (pérdida de datos, acceso no autorizado, exposición grave, pagos, operaciones esenciales imposibles) · P1 alto · P2 medio · P3 bajo.

Regla: una incidencia solo pasa a VALIDADO con una prueba que lo demuestre (la herramienta lo impide sin evidencia).
