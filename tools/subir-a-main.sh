#!/usr/bin/env bash
# Sube a `main` SOLO los ficheros que se le dicen, tal como están en el último commit de la rama actual:  tools/subir-a-main.sh "mensaje" fichero...
# (main y las ramas de trabajo divergen: no se fusionan, ver CLAUDE.md). Para borrar un fichero en main, basta con que ya no exista en la rama.
#
# ⚠️ Cambia SIEMPRE deploy/reservas/public/version-servidor.txt. El servidor de reservas en marcha (creado el 26/11) lleva un guion que, si la carpeta no
# cambia en varias publicaciones seguidas, borra la versión en uso y da 404 (pasó el 26/12). El guion está corregido en servidor/fase1/, pero solo vale para
# un servidor NUEVO: hasta recrearlo, no se sube nada a main sin este paso.
set -euo pipefail
[ $# -ge 2 ] || { echo "Uso: $0 \"mensaje\" fichero..." >&2; exit 1; }
cd "$(git rev-parse --show-toplevel)"; MSG="$1"; shift
git fetch -q origin main; BASE="$(git rev-parse FETCH_HEAD)"
export GIT_INDEX_FILE="$(mktemp -u)"; git read-tree "$BASE"
for f in "$@"; do
  linea="$(git ls-tree HEAD -- "$f")"
  if [ -z "$linea" ]; then git update-index --force-remove -- "$f"; else git update-index --add --cacheinfo "${linea%% *},$(echo "$linea" | awk '{print $3}'),$f"; fi
done
S="$(printf 'Subido a main: %s\n' "$(date -u +%FT%T.%NZ)" | git hash-object -w --stdin)"
git update-index --add --cacheinfo "100644,$S,deploy/reservas/public/version-servidor.txt"
C="$(printf '%s\n' "$MSG" | git commit-tree "$(git write-tree)" -p "$BASE")"; unset GIT_INDEX_FILE
git diff --stat "$BASE" "$C"; git push origin "$C:refs/heads/main"
