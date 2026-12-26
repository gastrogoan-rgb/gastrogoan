#!/usr/bin/env bash
# Corre test/emulador/borrar-en-dos.mjs (borrar y apuntar a la vez en Limpieza, I+D y Gestión Económica) con el emulador y los puertos de run-sync-escenarios.sh.
SE_PRUEBA=borrar-en-dos.mjs exec bash "$(dirname "${BASH_SOURCE[0]}")/run-sync-escenarios.sh" "$@"
