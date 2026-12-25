#!/usr/bin/env bash
# Corre test/emulador/identidad-negocio.mjs (la APP real contra Firebase de verdad) con su PROPIO emulador y servidor, en puertos propios
# (por defecto db 9540, auth 9549, web 9141; se cambian con IDN_DB / IDN_AUTH / IDN_WEB) para no chocar con run.sh ni con otras pruebas.
# Dos pasadas: reglas NUEVAS (las del repositorio) y reglas ANTIGUAS (las mismas sin owners / ownerKeys / cifrado), y después las reglas a pelo
# (capacidad-dueno.mjs, por REST). Usa las reglas REALES de reglas/, nunca unas abiertas.
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BASE="${TMPDIR:-/tmp}/gg_emulador"        # firebase-tools y SDK ya instalados por run.sh, si se ha corrido antes
TRABAJO="${TMPDIR:-/tmp}/gg_emulador_idn"
export IDN_DB="${IDN_DB:-9540}" IDN_AUTH="${IDN_AUTH:-9549}" IDN_WEB="${IDN_WEB:-9141}"
export SUP_DB="$IDN_DB" SUP_AUTH="$IDN_AUTH"
HUB=$((IDN_DB + 11)); LOG=$((IDN_DB + 12))

limpiar(){
  [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null
  [ -n "${PID_WEB:-}" ] && kill "$PID_WEB" 2>/dev/null
  for p in $(pgrep -f "firebase emulators" 2>/dev/null); do
    [ "$(readlink "/proc/$p/cwd" 2>/dev/null)" = "$TRABAJO/emu" ] && kill "$p" 2>/dev/null
  done
  rm -rf "$RAIZ/__sdk"
}
trap limpiar EXIT

if [ ! -x "$BASE/fbtools/node_modules/.bin/firebase" ]; then
  echo "→ instalando firebase-tools…"; mkdir -p "$BASE/fbtools"
  echo '{"name":"fbtools","private":true,"version":"1.0.0"}' > "$BASE/fbtools/package.json"
  (cd "$BASE/fbtools" && npm install firebase-tools@15 >/dev/null 2>&1)
fi
if [ ! -f "$BASE/sdk/node_modules/firebase/firebase-app-compat.js" ]; then
  echo "→ bajando el SDK de Firebase desde npm…"; mkdir -p "$BASE/sdk"
  echo '{"name":"sdk","private":true,"version":"1.0.0"}' > "$BASE/sdk/package.json"
  (cd "$BASE/sdk" && npm install firebase@10.14.1 >/dev/null 2>&1)
fi
FIREBASE_BIN="$BASE/fbtools/node_modules/.bin/firebase"
SDK="$BASE/sdk/node_modules/firebase"

# SDK servido desde __sdk/ con la autenticación y la plataforma redirigidas al emulador (copia del parche de run.sh con NUESTROS puertos).
mkdir -p "$RAIZ/__sdk"
cp "$SDK/firebase-app-compat.js" "$SDK/firebase-database-compat.js" "$RAIZ/__sdk/"
cp "$SDK/firebase-auth-compat.js" "$RAIZ/__sdk/firebase-auth-compat.js"
sed -n '/^\/\* Solo para pruebas/,/^})();/p' "$RAIZ/test/emulador/run.sh" \
  | sed -e "s/9099/$IDN_AUTH/g" -e "s/127.0.0.1:9000/127.0.0.1:$IDN_DB/g" >> "$RAIZ/__sdk/firebase-auth-compat.js"
grep -q "alEmulador" "$RAIZ/__sdk/firebase-auth-compat.js" || { echo "❌ no se pudo preparar el parche del SDK"; exit 1; }

mkdir -p "$TRABAJO/emu"
cat > "$TRABAJO/emu/firebase.json" <<JSON
{
  "database": [
    { "instance": "demo-gastrogoan", "rules": "database.rules.json" },
    { "instance": "demo-plataforma", "rules": "plataforma.rules.json" }
  ],
  "emulators": {
    "database": { "port": $IDN_DB, "host": "127.0.0.1" },
    "auth":     { "port": $IDN_AUTH, "host": "127.0.0.1" },
    "hub":      { "port": $HUB, "host": "127.0.0.1" },
    "logging":  { "port": $LOG, "host": "127.0.0.1" },
    "ui":       { "enabled": false }
  }
}
JSON
cp "$RAIZ/reglas/reglas-de-la-plataforma.json" "$TRABAJO/emu/plataforma.rules.json"
# Reglas ANTIGUAS = las del repositorio sin los tres nodos del candado.
node -e '
const fs=require("fs"); const r=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));
let quitados=0;
(function quitar(o){ if(o&&typeof o==="object"){ for(const k of Object.keys(o)){ if(["ownerKeys","owners","cifrado"].includes(k)){ delete o[k]; quitados++; } else quitar(o[k]); } } })(r);
if(!quitados){ console.error("no habia nodos del candado que quitar"); process.exit(1); }
fs.writeFileSync(process.argv[2], JSON.stringify(r,null,2));' \
  "$RAIZ/reglas/reglas-de-cada-negocio.json" "$TRABAJO/reglas-antiguas.json" || exit 1

( cd "$RAIZ" && exec python3 -m http.server "$IDN_WEB" >/dev/null 2>&1 ) &
PID_WEB=$!

arrancar(){   # $1 = fichero de reglas del negocio
  cp "$1" "$TRABAJO/emu/database.rules.json"
  ( cd "$TRABAJO/emu" && env -u JAVA_TOOL_OPTIONS -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy -u ALL_PROXY -u all_proxy \
      "$FIREBASE_BIN" emulators:start --only database,auth --project demo-gastrogoan > "$TRABAJO/emu.log" 2>&1 ) &
  PID_EMU=$!
  for i in $(seq 1 30); do
    db=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$IDN_DB/.json?ns=demo-gastrogoan" 2>/dev/null)
    au=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$IDN_AUTH/" 2>/dev/null)
    { [ "$db" = "200" ] || [ "$db" = "401" ]; } && [ "$au" = "200" ] && return 0
    sleep 2
  done
  echo "❌ el emulador no arrancó. Log en $TRABAJO/emu.log"; tail -20 "$TRABAJO/emu.log"; return 1
}
parar(){
  [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null
  for p in $(pgrep -f "firebase emulators" 2>/dev/null); do
    [ "$(readlink "/proc/$p/cwd" 2>/dev/null)" = "$TRABAJO/emu" ] && kill "$p" 2>/dev/null
  done
  sleep 3
}

SALIDA=0
echo "→ emulador con las reglas NUEVAS (db:$IDN_DB auth:$IDN_AUTH web:$IDN_WEB)…"
arrancar "$RAIZ/reglas/reglas-de-cada-negocio.json" || exit 1
MODO=nuevas node "$RAIZ/test/emulador/identidad-negocio.mjs" || SALIDA=1
echo; node "$RAIZ/test/emulador/capacidad-dueno.mjs" || SALIDA=1
parar
echo; echo "→ emulador con las reglas ANTIGUAS…"
arrancar "$TRABAJO/reglas-antiguas.json" || exit 1
MODO=antiguas node "$RAIZ/test/emulador/identidad-negocio.mjs" || SALIDA=1
exit $SALIDA
