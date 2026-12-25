#!/usr/bin/env bash
# Corre SOLO test/emulador/sync-escenarios.mjs (fase F05: sincronización y offline) con su PROPIO emulador y su PROPIO servidor web, en puertos
# distintos de run.sh (9000/9099/8951), run-ventas.sh (9100/9199/8961), run-aislamiento.sh (9300/9399, 9310/9319): db 9400, auth 9499, web 8971.
# Cada aparato de la prueba usa además un proxy TCP propio (9410…) por el que se corta la red; ver la cabecera de sync-escenarios.mjs.
# NO va en run.sh ni en test/todo.sh a propósito (lo pidió así el encargo que la creó).
# Variables: SE_PRUEBA=subida-comprobada.mjs (otra prueba con el mismo montaje, ver run-subida-comprobada.sh), SE_SOLO=S1,S3 (solo esos escenarios), SE_PROXY0=… (primer puerto de proxies).
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BASE="${TMPDIR:-/tmp}/gg_emulador"        # firebase-tools y SDK ya instalados por run.sh, si se ha corrido antes
TRABAJO="${TMPDIR:-/tmp}/gg_emulador_se"
export SE_DB=9400 SE_AUTH=9499 SE_WEB=8971 SE_SDK=__sdk_se
SDKDIR="$SE_SDK"

limpiar(){
  [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null
  [ -n "${PID_WEB:-}" ] && kill "$PID_WEB" 2>/dev/null
  for p in $(pgrep -f "firebase emulators" 2>/dev/null); do
    [ "$(readlink "/proc/$p/cwd" 2>/dev/null)" = "$TRABAJO/emu" ] && kill "$p" 2>/dev/null
  done
  pkill -f "port $SE_DB" 2>/dev/null
  rm -rf "$RAIZ/$SDKDIR"
}
trap limpiar EXIT

# 1. firebase-tools y SDK (se cachean; si run.sh ya los instaló, se reutilizan)
if [ ! -x "$BASE/fbtools/node_modules/.bin/firebase" ]; then
  echo "→ instalando firebase-tools…"
  mkdir -p "$BASE/fbtools"; echo '{"name":"fbtools","private":true,"version":"1.0.0"}' > "$BASE/fbtools/package.json"
  (cd "$BASE/fbtools" && npm install firebase-tools@15 >/dev/null 2>&1)
fi
if [ ! -f "$BASE/sdk/node_modules/firebase/firebase-app-compat.js" ]; then
  echo "→ bajando el SDK de Firebase desde npm…"
  mkdir -p "$BASE/sdk"; echo '{"name":"sdk","private":true,"version":"1.0.0"}' > "$BASE/sdk/package.json"
  (cd "$BASE/sdk" && npm install firebase@10.14.1 >/dev/null 2>&1)
fi
[ -x "$BASE/fbtools/node_modules/.bin/firebase" ] || { echo "❌ no se pudo instalar firebase-tools"; exit 1; }

# 2. El SDK servido en local (gstatic puede estar bloqueado) con el parche de Auth→emulador sacado de run.sh, con MIS puertos. Solo existe en pruebas.
SDK="$BASE/sdk/node_modules/firebase"
mkdir -p "$RAIZ/$SDKDIR"
cp "$SDK/firebase-app-compat.js" "$SDK/firebase-database-compat.js" "$RAIZ/$SDKDIR/"
{ cat "$SDK/firebase-auth-compat.js"; echo
  sed -n "/<<'PATCH'/,/^PATCH\$/p" "$RAIZ/test/emulador/run.sh" | sed '1d;$d' | sed "s/9099/$SE_AUTH/g; s/127.0.0.1:9000/127.0.0.1:$SE_DB/g"
} > "$RAIZ/$SDKDIR/firebase-auth-compat.js"

# 3. Emulador con las reglas REALES
mkdir -p "$TRABAJO/emu"
cat > "$TRABAJO/emu/firebase.json" <<JSON
{
  "database": [
    { "instance": "demo-gastrogoan", "rules": "database.rules.json" },
    { "instance": "demo-plataforma", "rules": "plataforma.rules.json" }
  ],
  "emulators": {
    "database": { "port": $SE_DB, "host": "127.0.0.1" },
    "auth":     { "port": $SE_AUTH, "host": "127.0.0.1" },
    "hub":      { "port": 4431, "host": "127.0.0.1" },
    "logging":  { "port": 4531, "host": "127.0.0.1" },
    "ui":       { "enabled": false }
  }
}
JSON
cp "$RAIZ/reglas/reglas-de-cada-negocio.json" "$TRABAJO/emu/database.rules.json"
cp "$RAIZ/reglas/reglas-de-la-plataforma.json" "$TRABAJO/emu/plataforma.rules.json"

# 4. Arrancar SIN proxy de entorno (el CLI habla con su emulador por localhost y un proxy por medio le corta la llamada)
echo "→ levantando el emulador (db:$SE_DB auth:$SE_AUTH web:$SE_WEB)…"
( cd "$TRABAJO/emu" && env -u JAVA_TOOL_OPTIONS -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy -u ALL_PROXY -u all_proxy \
    "$BASE/fbtools/node_modules/.bin/firebase" emulators:start --only database,auth --project demo-gastrogoan > "$TRABAJO/emu.log" 2>&1 ) &
PID_EMU=$!
( cd "$RAIZ" && exec python3 -m http.server "$SE_WEB" >/dev/null 2>&1 ) &
PID_WEB=$!

for i in $(seq 1 30); do
  db=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$SE_DB/.json?ns=demo-gastrogoan" 2>/dev/null)
  au=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$SE_AUTH/" 2>/dev/null)
  { [ "$db" = "200" ] || [ "$db" = "401" ]; } && [ "$au" = "200" ] && break
  sleep 2
done
if { [ "${db:-}" != "200" ] && [ "${db:-}" != "401" ]; } || [ "${au:-}" != "200" ]; then
  echo "❌ el emulador no arrancó. Log en $TRABAJO/emu.log"; tail -30 "$TRABAJO/emu.log"; exit 1
fi
echo "→ emulador listo"

node "$RAIZ/test/emulador/${SE_PRUEBA:-sync-escenarios.mjs}" "$@"
exit $?
