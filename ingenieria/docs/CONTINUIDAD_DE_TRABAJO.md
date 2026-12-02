# Continuidad de trabajo

Estado: **EN ANÁLISIS** · actualizado: 2/12/2026

## Punto exacto de continuación
- Fase actual: **F01 Inventario completo** (el inventario automático está hecho; falta el funcional, tarea T-004).
- Siguiente: inventario funcional módulo a módulo (pantalla, datos que lee/escribe, online/offline, permisos) y alta de cada módulo en `estado.json → modulos`.
- Después: F02 arquitectura real y, en paralelo y sin tocar código, T-007 (qué puede hacer una sesión anónima, con el emulador) y T-008 (escenarios de sincronización).

## Sesión del 2/12/2026
- Objetivo: arrancar el encargo maestro (pasos 1 y 2: protección del proyecto y Control Center).
- Hecho: T-001 (protección, VALIDADO); Control Center construido (T-002, en validación); primer diagnóstico real; 13 incidencias registradas con su evidencia; 2 decisiones técnicas; 4 mensajes a dirección.
- Archivos creados: `ingenieria/` entero. **Ningún fichero de la app se ha modificado.**
- Pruebas: diagnóstico rápido (8 comprobaciones ejecutadas; ver `datos/diagnosticos`). Se comprobó que el detector de declaraciones repetidas caza una inyectada a propósito (y se revirtió).
- Bloqueos: GG-002 (cliente), T-013 (exportación de la plataforma), decisiones M-002/M-003.

## Al empezar una sesión
1. `git status` y `git log --oneline -10`.
2. `node ingenieria/cc.mjs estado`.
3. Leer respuestas del panel (colección `respuestas`) y apuntarlas.
4. `node ingenieria/diagnostico.mjs`.
5. No dar nada por hecho porque esté escrito aquí: comprobarlo.

## Al terminar una sesión
Actualizar este fichero (fase, hecho, archivos, pruebas, bloqueos, siguiente), `cc.mjs snapshot`, publicar el panel, commit y push de la rama.
