#!/usr/bin/env bash
# Levanta el emulador oficial de Firebase y corre la prueba de dos
# dispositivos sincronizando de verdad. Ver README.md de esta carpeta.
set -uo pipefail
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
TRABAJO="${TMPDIR:-/tmp}/gg_emulador"
PUERTO_WEB=8951

limpiar(){
  [ -n "${PID_EMU:-}" ] && kill "$PID_EMU" 2>/dev/null
  [ -n "${PID_WEB:-}" ] && kill "$PID_WEB" 2>/dev/null
  # 25/12: PID_EMU es el subshell; firebase seguía vivo y la pasada siguiente hablaba con el emulador viejo (sus datos y sus reglas) sin saberlo.
  for i in 1 2 3 4 5 6 7 8; do
    vivos=0
    for p in $(pgrep -f "firebase"); do
      [ "$(readlink "/proc/$p/cwd" 2>/dev/null)" = "$TRABAJO/emu" ] && { vivos=1; kill "$p" 2>/dev/null; }
    done
    [ $vivos = 0 ] && break; sleep 1
  done
}
trap limpiar EXIT
if curl -s --noproxy '*' -o /dev/null -m 3 "http://127.0.0.1:9000/" 2>/dev/null; then echo "❌ ya hay un emulador en el puerto 9000: ciérralo antes (si no, se probaría contra los datos y las reglas del otro)"; exit 1; fi

mkdir -p "$TRABAJO"

# 1. Herramientas (se cachean entre ejecuciones)
if [ ! -x "$TRABAJO/fbtools/node_modules/.bin/firebase" ]; then
  echo "→ instalando firebase-tools…"
  mkdir -p "$TRABAJO/fbtools"
  echo '{"name":"fbtools","private":true,"version":"1.0.0"}' > "$TRABAJO/fbtools/package.json"
  (cd "$TRABAJO/fbtools" && npm install firebase-tools@15 >/dev/null 2>&1)
fi
if [ ! -f "$TRABAJO/sdk/node_modules/firebase/firebase-app-compat.js" ]; then
  echo "→ bajando el SDK de Firebase desde npm…"
  mkdir -p "$TRABAJO/sdk"
  echo '{"name":"sdk","private":true,"version":"1.0.0"}' > "$TRABAJO/sdk/package.json"
  (cd "$TRABAJO/sdk" && npm install firebase@10.14.1 >/dev/null 2>&1)
fi

# 2. El SDK, servido en local. gstatic puede estar bloqueado; y al fichero
#    de Auth se le añade el enganche al emulador (solo en pruebas).
SDK="$TRABAJO/sdk/node_modules/firebase"
mkdir -p "$RAIZ/__sdk"
cp "$SDK/firebase-app-compat.js" "$SDK/firebase-database-compat.js" "$RAIZ/__sdk/"
cat "$SDK/firebase-auth-compat.js" > "$RAIZ/__sdk/firebase-auth-compat.js"
cat >> "$RAIZ/__sdk/firebase-auth-compat.js" <<'PATCH'

/* Solo para pruebas: toda la autenticación al emulador local. Hay que
   cubrir los DOS caminos — firebase.auth() (la nube del negocio) y
   app.auth() sobre una instancia con nombre (la plataforma) — porque el
   segundo se salta cualquier parche hecho solo sobre el primero. */
;(function(){
  function alEmulador(au){
    if(au && !au.__emu){ au.__emu = true; try{ au.useEmulator('http://127.0.0.1:9099', {disableWarnings:true}); }catch(e){} }
    return au;
  }
  function envolver(obj, prop){
    var orig = obj[prop];
    if(typeof orig !== 'function' || orig.__envuelto) return;
    var w = function(){ return alEmulador(orig.apply(this, arguments)); };
    for(var k in orig){ try{ w[k] = orig[k]; }catch(e){} }
    try{ Object.setPrototypeOf(w, orig); }catch(e){}
    w.__envuelto = true;
    obj[prop] = w;
  }
  /* Este parche solo existe en las pruebas con emulador: la plataforma se redirige al emulador, así que la app puede abrirla aunque el navegador sea automatizado. */
  try{ window.__ggPlataformaEsEmulador = true; }catch(e){}
  try{
    var ns = (typeof firebase !== 'undefined') ? firebase : window.firebase;
    if(!ns) return;
    envolver(ns, 'auth');
    var origInit = ns.initializeApp;
    ns.initializeApp = function(){
      /* La PLATAFORMA (cuentas de propietario, lista de negocios, referencias de nube) también al emulador, en su propio espacio y con SUS reglas
         reales. Sin esto la prueba de «un aparato nuevo» no podía correr contra Firebase de verdad. */
      var cfg0 = arguments[0];
      if(cfg0 && typeof cfg0.databaseURL === 'string' && /plataforma-gastrogoan/.test(cfg0.databaseURL)){
        var copia = {}; for(var kk in cfg0) copia[kk] = cfg0[kk];
        copia.databaseURL = 'http://127.0.0.1:9000/?ns=demo-plataforma';
        arguments[0] = copia;
      }
      var app = origInit.apply(this, arguments);
      try{ if(app && typeof app.auth === 'function') envolver(app, 'auth'); }catch(e){}
      return app;
    };
    for(var k in origInit){ try{ ns.initializeApp[k] = origInit[k]; }catch(e){} }
  }catch(e){ console.warn('parche del emulador de auth falló', e); }
})();
PATCH

# 3. Configuración del emulador
mkdir -p "$TRABAJO/emu"
cat > "$TRABAJO/emu/firebase.json" <<'JSON'
{
  "database": [
    { "instance": "demo-gastrogoan", "rules": "database.rules.json" },
    { "instance": "demo-plataforma", "rules": "plataforma.rules.json" }
  ],
  "emulators": {
    "database": { "port": 9000, "host": "127.0.0.1" },
    "auth":     { "port": 9099, "host": "127.0.0.1" },
    "ui":       { "enabled": false }
  }
}
JSON
# ⚠️ LAS REGLAS DE VERDAD, no unas abiertas.
#
# Esto corría con {".read":true,".write":true}, o sea que el único sitio del
# proyecto donde se prueba contra una Firebase real NO probaba nunca las
# reglas. Por ahí se colaron tres rechazos de permisos que estaban en
# producción y que ninguna de las 38 pruebas veía:
#   · borrar los holds de aforo/mesa/pedidos (se borraba el nodo padre, y en
#     Firebase el permiso BAJA pero no SUBE, así que se rechazaba siempre);
#   · borrar una solicitud ya procesada;
#   · la sonda del espejo escribiendo en orderStatus.
# Todos fallaban EN SILENCIO. Con las reglas reales cargadas aquí, cualquier
# operación que la app haga y las reglas no permitan sale sola.
# REGLAS_NEGOCIO=<fichero> prueba contra otras reglas (p. ej. las de antes del endurecimiento)
cp "${REGLAS_NEGOCIO:-$RAIZ/reglas/reglas-de-cada-negocio.json}" "$TRABAJO/emu/database.rules.json"
cp "${REGLAS_PLATAFORMA:-$RAIZ/reglas/reglas-de-la-plataforma.json}" "$TRABAJO/emu/plataforma.rules.json"   # las reglas REALES de la plataforma (cuentas, lista de negocios…)

# 4. Arrancar. Se quita el proxy: el CLI habla con su propio emulador por
#    localhost y un proxy por medio le corta esa llamada.
echo "→ levantando los emuladores…"
( cd "$TRABAJO/emu" && env -u JAVA_TOOL_OPTIONS -u HTTPS_PROXY -u HTTP_PROXY \
    -u https_proxy -u http_proxy -u ALL_PROXY -u all_proxy \
    "$TRABAJO/fbtools/node_modules/.bin/firebase" emulators:start \
    --only database,auth --project demo-gastrogoan > "$TRABAJO/emu.log" 2>&1 ) &
PID_EMU=$!

( cd "$RAIZ" && exec python3 -m http.server "$PUERTO_WEB" >/dev/null 2>&1 ) &
PID_WEB=$!

for i in $(seq 1 30); do
  db=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:9000/.json?ns=demo-gastrogoan" 2>/dev/null)
  au=$(curl -s --noproxy '*' -o /dev/null -w '%{http_code}' "http://127.0.0.1:9099/" 2>/dev/null)
  # 401 también vale: con las reglas reales cargadas la raíz está cerrada y contesta "permiso denegado", que prueba que el emulador está vivo.
  { [ "$db" = "200" ] || [ "$db" = "401" ]; } && [ "$au" = "200" ] && break
  sleep 3
done
if { [ "${db:-}" != "200" ] && [ "${db:-}" != "401" ]; } || [ "${au:-}" != "200" ]; then
  echo "❌ los emuladores no arrancaron. Log en $TRABAJO/emu.log"; tail -20 "$TRABAJO/emu.log"; exit 1
fi
echo "→ emuladores listos (database:9000, auth:9099)"

# REGLAS_PLATAFORMA=reglas/propuesta-plataforma-b1.json  → corre con las reglas PROPUESTAS de la plataforma (ruta absoluta o relativa a la raíz)
# SOLO=aparato-nuevo.mjs bash test/emulador/run.sh  → corre solo ese (para ir rápido al depurar)
if [ -n "${SOLO:-}" ]; then
  node "$RAIZ/test/emulador/$SOLO"; SALIDA=$?
  rm -rf "$RAIZ/__sdk"; exit $SALIDA
fi
node "$RAIZ/test/emulador/sync-real.mjs"
SALIDA=$?
echo
node "$RAIZ/test/emulador/escenarios.mjs" || SALIDA=1
echo
node "$RAIZ/test/emulador/reservas-publico.mjs" || SALIDA=1
echo
node "$RAIZ/test/emulador/bucle-sync.mjs" || SALIDA=1
echo
node "$RAIZ/test/emulador/aparato-nuevo.mjs" || SALIDA=1
node "$RAIZ/test/emulador/qr-mesa-nube.mjs" || SALIDA=1
node "$RAIZ/test/emulador/sonda-reglas.mjs" || SALIDA=1
node "$RAIZ/test/emulador/topes-reglas.mjs" || SALIDA=1   # con las reglas cargadas (por defecto las actuales); las variantes antiguas: topes-reglas.sh
node "$RAIZ/test/emulador/espejo-sesion.mjs" || SALIDA=1
node "$RAIZ/test/emulador/plan360-sync.mjs" || SALIDA=1
node "$RAIZ/test/emulador/holds-atacados.mjs" || SALIDA=1
node "$RAIZ/test/emulador/ventas-nube.mjs" || SALIDA=1
node "$RAIZ/test/emulador/grupo-reglas.mjs" || SALIDA=1
node "$RAIZ/test/emulador/grupo-mesa.mjs" || SALIDA=1
echo
node "$RAIZ/test/emulador/reglas-asistente.mjs" || SALIDA=1
rm -rf "$RAIZ/__sdk"
exit $SALIDA
