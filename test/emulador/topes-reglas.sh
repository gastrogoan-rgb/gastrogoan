#!/usr/bin/env bash
# Corre la sonda de reglas permisivas contra tres juegos de reglas del emulador (26/11):
#   actuales (con topes) → sin aviso · 14/09 y 14/11 (antes del endurecimiento del 25/11) → aviso.
# Cada variante levanta su propio emulador; entre una y otra se asegura de que el anterior ha muerto (si sobrevive, mantiene las reglas viejas
# y el resultado depende de la carrera). Las reglas antiguas van en reglas-antiguas/ (sin las claves "//", que el
# emulador no admite). Antes se sacaban de git, y en GitHub, que solo baja el último commit, esta prueba fallaba siempre (25/12).
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
FALLO=0
limpiar(){ pkill -f "firebase emulators:start" 2>/dev/null; pkill -f "firebase-database-emulator.*--port 9000" 2>/dev/null; pkill -f "http.server 8951" 2>/dev/null; sleep 4; }
corre(){ # $1 etiqueta · $2 ESPERADO · $3 fichero de reglas ('' = las actuales)
  limpiar
  echo "== reglas $1"
  if [ -n "$3" ]; then REGLAS_NEGOCIO="$3" ESPERADO="$2" SOLO=topes-reglas.mjs bash "$RAIZ/test/emulador/run.sh"; else ESPERADO="$2" SOLO=topes-reglas.mjs bash "$RAIZ/test/emulador/run.sh"; fi || FALLO=1
}
VIEJAS="$RAIZ/test/emulador/reglas-antiguas"
corre actuales con ""
corre "14/09" sin "$VIEJAS/0914.json"
corre "antes del 25/11" sin "$VIEJAS/1114.json"
limpiar
[ $FALLO = 0 ] && echo "topes de reglas: las tres variantes en orden" || echo "topes de reglas: FALLA alguna variante"
exit $FALLO
