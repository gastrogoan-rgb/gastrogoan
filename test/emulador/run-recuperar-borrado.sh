#!/usr/bin/env bash
# Corre test/emulador/recuperar-borrado.mjs (papelera y copia de seguridad con dos aparatos) con el emulador y los puertos de run-sync-escenarios.sh.
SE_PRUEBA=recuperar-borrado.mjs exec bash "$(dirname "${BASH_SOURCE[0]}")/run-sync-escenarios.sh" "$@"
