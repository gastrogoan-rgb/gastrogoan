#!/usr/bin/env bash
# rueda.sh escenas/NOMBRE.py [borrador|medio|final] [TOMA] [SALIDA.png]
#   borrador 640×360 (segundos) · medio 1120×630 (un minuto) · final 1920×1080 (varios minutos)
# Hace cola sola con las demás escenas. La foto sale revelada en SALIDA y sin revelar en SALIDA_crudo.png.
set -euo pipefail
D="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"; E="$1"; [ -f "$E" ] || E="$D/$1"; N="$(basename "$E" .py)"; C="${2:-borrador}"; T="${3:-}"
export GG_CALIDAD="$C" GG_TOMA="$T" GG_CACHE="${GG_CACHE:-/tmp/claude-0/b3d/cache}" GG_SALIDA="${4:-/tmp/claude-0/b3d/out/$N/${N}_${T:+${T}_}$C.png}" PYTHONPATH="$D${PYTHONPATH:+:$PYTHONPATH}" PYTHONWARNINGS=ignore
[ -f "$GG_CACHE/letras/sg700.ttf" ] || "${GG_PY:-/tmp/claude-0/b3d/v/bin/python}" "$D/letras.py"
[[ "$C" = borrador || "$C" = guion ]] && COLA=rapida || COLA=lenta
flock "$GG_CACHE/cola_$COLA.lock" nice -n 12 "${GG_PY:-/tmp/claude-0/b3d/v/bin/python}" "$E" 2>&1 | grep -v "Deprecat\|use_nodes\|^Fra:\|^$\|| Saved\|glTF\|INFO:\|Data are loaded\|Blender create\|Importing" | tail -40
