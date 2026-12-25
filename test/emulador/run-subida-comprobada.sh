#!/usr/bin/env bash
# Corre test/emulador/subida-comprobada.mjs (varios aparatos, cortes de red y nada pisado) con el emulador y los puertos de run-sync-escenarios.sh.
SE_PRUEBA=subida-comprobada.mjs exec bash "$(dirname "${BASH_SOURCE[0]}")/run-sync-escenarios.sh" "$@"
