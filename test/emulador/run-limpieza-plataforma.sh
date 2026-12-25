#!/usr/bin/env bash
# Corre test/emulador/limpieza-plataforma.mjs con su PROPIO emulador en puertos propios (db 9590, auth 9591; se cambian con LP_DB / LP_AUTH),
# en dos pasadas: (1) las reglas REALES de reglas/reglas-de-la-plataforma.json y (2) una CANDADA que se genera aquí a partir de ellas
# (crear `public/$id/info` solo si ya hay guía en `publicLookup`): sirve para medir qué cortaría. No usa SDK ni navegador (REST).
# Fuera de run.sh y de todo.sh, como las demás de reglas. Nada de esto se pega en ningún sitio: la candada NO se publica.
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BASE="${TMPDIR:-/tmp}/gg_emulador"
TRABAJO="${TMPDIR:-/tmp}/gg_emulador_lp"
export LP_DB="${LP_DB:-9590}" LP_AUTH="${LP_AUTH:-9591}"
HUB=$((LP_DB + 2)); LOG=$((LP_DB + 3))

limpiar(){
  [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null
  for p in $(pgrep -f "firebase emulators" 2>/dev/null); do
    [ "$(readlink "/proc/$p/cwd" 2>/dev/null)" = "$TRABAJO/emu" ] && kill "$p" 2>/dev/null
  done
}
trap limpiar EXIT

if [ ! -x "$BASE/fbtools/node_modules/.bin/firebase" ]; then
  echo "→ instalando firebase-tools…"; mkdir -p "$BASE/fbtools"
  echo '{"name":"fbtools","private":true,"version":"1.0.0"}' > "$BASE/fbtools/package.json"
  (cd "$BASE/fbtools" && npm install firebase-tools@15 >/dev/null 2>&1)
fi
FIREBASE_BIN="$BASE/fbtools/node_modules/.bin/firebase"

mkdir -p "$TRABAJO/emu"
cat > "$TRABAJO/emu/firebase.json" <<JSON
{
  "database": [
    { "instance": "demo-gastrogoan", "rules": "database.rules.json" },
    { "instance": "demo-plataforma", "rules": "plataforma.rules.json" }
  ],
  "emulators": {
    "database": { "port": $LP_DB, "host": "127.0.0.1" },
    "auth":     { "port": $LP_AUTH, "host": "127.0.0.1" },
    "hub":      { "port": $HUB, "host": "127.0.0.1" },
    "logging":  { "port": $LOG, "host": "127.0.0.1" },
    "ui":       { "enabled": false }
  }
}
JSON
cp "$RAIZ/reglas/reglas-de-cada-negocio.json" "$TRABAJO/emu/database.rules.json"

# Reglas CANDADAS = las de la plataforma + «solo se crea public/$id/info si ya existe publicLookup/$id» (o es el admin).
node -e '
const fs=require("fs"); const r=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));
const info=r.rules.gastrogoan.public.$publicId.info;
info[".write"] += " && (data.exists() || root.child(\"gastrogoan/publicLookup/\"+$publicId).exists() || auth.token.email === \"gastrogoan@gmail.com\")";
fs.writeFileSync(process.argv[2], JSON.stringify(r,null,2));' "$RAIZ/reglas/reglas-de-la-plataforma.json" "$TRABAJO/candada.json" || exit 1

arrancar(){   # $1 = reglas de la plataforma
  cp "$1" "$TRABAJO/emu/plataforma.rules.json"
  ( cd "$TRABAJO/emu" && env -u JAVA_TOOL_OPTIONS -u HTTPS_PROXY -u HTTP_PROXY -u https_proxy -u http_proxy -u ALL_PROXY -u all_proxy \
      "$FIREBASE_BIN" emulators:start --only database,auth --project demo-gastrogoan > "$TRABAJO/emu.log" 2>&1 ) &
  PID_EMU=$!
  for i in $(seq 1 30); do
    db=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LP_DB/.json?ns=demo-plataforma" 2>/dev/null)
    au=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:$LP_AUTH/" 2>/dev/null)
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
echo "→ emulador con las reglas ACTUALES de la plataforma (db:$LP_DB auth:$LP_AUTH)…"
arrancar "$RAIZ/reglas/reglas-de-la-plataforma.json" || exit 1
MODO=actuales node "$RAIZ/test/emulador/limpieza-plataforma.mjs" || SALIDA=1
parar
echo; echo "→ emulador con la regla CANDADA (solo medir qué cortaría; NO está en el repositorio)…"
arrancar "$TRABAJO/candada.json" || exit 1
MODO=candada node "$RAIZ/test/emulador/limpieza-plataforma.mjs" || SALIDA=1
exit $SALIDA
