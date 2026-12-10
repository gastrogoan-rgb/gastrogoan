#!/usr/bin/env bash
# Prueba de carga contra el EMULADOR de Firebase (GG-121, docs/PRUEBA-DE-CARGA.md). No toca ninguna Firebase real ni gasta nada.
# Uso:  bash tools/carga/run.sh [opciones de carga.mjs]      p. ej.  bash tools/carga/run.sh --negocios 10 --aparatos 15 --segundos 60
# Puertos propios (no chocan con test/emulador/run.sh): CARGA_DB=9560 CARGA_AUTH=9561 CARGA_HUB=9570 CARGA_LOG=9571
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TRABAJO="${TMPDIR:-/tmp}/gg_carga"
FBTOOLS="${FBTOOLS:-${TMPDIR:-/tmp}/gg_emulador/fbtools}"   # se reutiliza la caché de test/emulador/run.sh si existe
SDK="${SDK:-${TMPDIR:-/tmp}/gg_emulador/sdk}"
DB="${CARGA_DB:-9560}"; AUTH="${CARGA_AUTH:-9561}"; HUB="${CARGA_HUB:-9570}"; LOG="${CARGA_LOG:-9571}"
mkdir -p "$TRABAJO"
limpiar(){ pkill -f "gg_carga/emu" 2>/dev/null; [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null; pkill -f "firebase.*--project demo-carga" 2>/dev/null; pkill -f "cloud-firestore-emulator|firebase-database-emulator" 2>/dev/null; true; }
trap limpiar EXIT

if [ ! -x "$FBTOOLS/node_modules/.bin/firebase" ]; then
  echo "→ instalando firebase-tools en $FBTOOLS…"; mkdir -p "$FBTOOLS"
  echo '{"name":"fbtools","private":true,"version":"1.0.0"}' > "$FBTOOLS/package.json"
  (cd "$FBTOOLS" && npm install firebase-tools >/dev/null 2>&1)
fi
if [ ! -f "$SDK/node_modules/firebase/package.json" ]; then
  echo "→ bajando el SDK de Firebase (npm) en $SDK…"; mkdir -p "$SDK"
  echo '{"name":"sdk","private":true,"version":"1.0.0"}' > "$SDK/package.json"
  (cd "$SDK" && npm install firebase@10.14.1 >/dev/null 2>&1)
fi

mkdir -p "$TRABAJO/emu"
cat > "$TRABAJO/emu/firebase.json" <<JSON
{
  "database": { "rules": "database.rules.json" },
  "emulators": {
    "database": { "port": $DB, "host": "127.0.0.1" },
    "auth":     { "port": $AUTH, "host": "127.0.0.1" },
    "hub":      { "port": $HUB, "host": "127.0.0.1" },
    "logging":  { "port": $LOG, "host": "127.0.0.1" },
    "ui":       { "enabled": false }
  }
}
JSON
# Las reglas REALES de cada negocio; carga.mjs las carga además en cada espacio de nombres (un negocio = un «proyecto»).
cp "$RAIZ/reglas/reglas-de-cada-negocio.json" "$TRABAJO/emu/database.rules.json"

( cd "$TRABAJO/emu" && env -u JAVA_TOOL_OPTIONS -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy -u ALL_PROXY -u all_proxy \
    "$FBTOOLS/node_modules/.bin/firebase" emulators:start --only database,auth --project demo-carga > "$TRABAJO/emu.log" 2>&1 ) &
PID_EMU=$!
for i in $(seq 1 40); do
  db=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$DB/.json?ns=demo-carga" 2>/dev/null)
  au=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$AUTH/" 2>/dev/null)
  { [ "$db" = "200" ] || [ "$db" = "401" ]; } && [ "$au" = "200" ] && break
  sleep 2
done
if { [ "${db:-}" != "200" ] && [ "${db:-}" != "401" ]; } || [ "${au:-}" != "200" ]; then echo "❌ los emuladores no arrancaron (ver $TRABAJO/emu.log)"; tail -15 "$TRABAJO/emu.log"; exit 1; fi
echo "→ emuladores listos (database:$DB, auth:$AUTH)"
CARGA_DB="$DB" CARGA_AUTH="$AUTH" SDK_DIR="$SDK/node_modules" node "$RAIZ/tools/carga/carga.mjs" "$@"
SALIDA=$?
exit $SALIDA
