#!/usr/bin/env bash
# Corre SOLO test/emulador/identidad-c1.mjs con su PROPIO emulador, en puertos propios
# (db 9300, auth 9399) distintos de run.sh (9000/9099/8951) y run-ventas.sh (9100/9199/8961), así no
# choca si alguno de esos dos está corriendo a la vez. No usa SDK ni navegador: la prueba habla con el
# emulador por REST (como test/emulador/holds-atacados.mjs), así que no hace falta servidor web.
# Como las demás de este tipo, NO va en run.sh ni en test/todo.sh (necesita Java y firebase-tools).
#   bash test/emulador/run-identidad-c1.sh                    → reglas de hoy: FALLA a propósito (demuestra GG-015)
#   MODO=propuesta bash test/emulador/run-identidad-c1.sh      → reglas propuestas: pasa
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BASE="${TMPDIR:-/tmp}/gg_emulador"        # firebase-tools ya instalado por run.sh, si se ha corrido antes
TRABAJO="${TMPDIR:-/tmp}/gg_emulador_c1"
SUP_DB=9330 SUP_AUTH=9339
export SUP_DB SUP_AUTH

limpiar(){
  [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null
  for p in $(pgrep -f "firebase emulators" 2>/dev/null); do
    [ "$(readlink "/proc/$p/cwd" 2>/dev/null)" = "$TRABAJO/emu" ] && kill "$p" 2>/dev/null
  done
}
trap limpiar EXIT

# 1. firebase-tools (se cachea; si run.sh ya lo instaló, se reutiliza)
if [ ! -x "$BASE/fbtools/node_modules/.bin/firebase" ]; then
  echo "→ instalando firebase-tools…"
  mkdir -p "$BASE/fbtools"
  echo '{"name":"fbtools","private":true,"version":"1.0.0"}' > "$BASE/fbtools/package.json"
  (cd "$BASE/fbtools" && npm install firebase-tools@15 >/dev/null 2>&1)
fi
FIREBASE_BIN="$BASE/fbtools/node_modules/.bin/firebase"
if [ ! -x "$FIREBASE_BIN" ]; then
  echo "❌ no se pudo instalar firebase-tools"; exit 1
fi

# 2. Configuración del emulador — LAS REGLAS REALES, no unas abiertas.
mkdir -p "$TRABAJO/emu"
cat > "$TRABAJO/emu/firebase.json" <<JSON
{
  "database": [
    { "instance": "demo-gastrogoan", "rules": "database.rules.json" },
    { "instance": "demo-plataforma", "rules": "plataforma.rules.json" }
  ],
  "emulators": {
    "database": { "port": $SUP_DB, "host": "127.0.0.1" },
    "auth":     { "port": $SUP_AUTH, "host": "127.0.0.1" },
    "hub":      { "port": 4430, "host": "127.0.0.1" },
    "logging":  { "port": 4530, "host": "127.0.0.1" },
    "ui":       { "enabled": false }
  }
}
JSON
cp "$RAIZ/reglas/reglas-de-cada-negocio.json" "$TRABAJO/emu/database.rules.json"
# MODO=vigente (por defecto): las reglas que hay HOY en el repositorio y en producción.
# MODO=propuesta: reglas/propuesta-plataforma-b1.json (B1, sin aplicar en ningún sitio).
MODO="${MODO:-vigente}"; export MODO
# MODO=completa: reglas/propuesta-plataforma-completa.json (el archivo único que pega el dueño); se exige lo mismo que a la propuesta.
if [ "$MODO" = "completa" ]; then MODO=propuesta; cp "$RAIZ/reglas/propuesta-plataforma-completa.json" "$TRABAJO/emu/plataforma.rules.json"
elif [ "$MODO" = "propuesta" ]; then cp "$RAIZ/reglas/propuesta-plataforma-b1.json" "$TRABAJO/emu/plataforma.rules.json"
else cp "$RAIZ/reglas/reglas-de-la-plataforma.json" "$TRABAJO/emu/plataforma.rules.json"; fi

# 3. Arrancar, sin proxy (el CLI habla con su propio emulador por localhost).
echo "→ levantando el emulador (db:$SUP_DB auth:$SUP_AUTH)…"
( cd "$TRABAJO/emu" && env -u JAVA_TOOL_OPTIONS -u HTTPS_PROXY -u HTTP_PROXY \
    -u https_proxy -u http_proxy -u ALL_PROXY -u all_proxy \
    "$FIREBASE_BIN" emulators:start --only database,auth --project demo-gastrogoan > "$TRABAJO/emu.log" 2>&1 ) &
PID_EMU=$!

for i in $(seq 1 30); do
  db=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$SUP_DB/.json?ns=demo-gastrogoan" 2>/dev/null)
  au=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$SUP_AUTH/" 2>/dev/null)
  { [ "$db" = "200" ] || [ "$db" = "401" ]; } && [ "$au" = "200" ] && break
  sleep 2
done
if { [ "${db:-}" != "200" ] && [ "${db:-}" != "401" ]; } || [ "${au:-}" != "200" ]; then
  echo "❌ el emulador no arrancó. Log en $TRABAJO/emu.log"; tail -30 "$TRABAJO/emu.log"; exit 1
fi
echo "→ emulador listo"

node "$RAIZ/test/emulador/identidad-c1.mjs"
exit $?
