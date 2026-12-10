#!/usr/bin/env python3
"""Genera cloud-init.yaml (el texto que se pega en «user data» al crear el servidor) a partir de los ficheros de esta
carpeta, para que NUNCA se desincronicen: se edita Caddyfile / gg-actualizar.sh / docker-compose.yml y se regenera.
Uso:  python3 servidor/fase1/generar-cloud-init.py        (sin argumentos: el de la fase 1, idéntico byte a byte al de siempre)

Parametrizado para la fase 2 (segundo servidor, docs/SEGUNDO-SERVIDOR-FAILOVER.md); ver servidor/fase2/generar.py:
  --proveedor hetzner|oracle|generico   cómo averigua su IP pública la dirección de prueba y qué firewall extra necesita
  --par HOST                            el OTRO servidor: lo que no sea un desafío propio de Let's Encrypt se le reenvía (certificado con dos servidores)
  --salida FICHERO                      dónde escribir el resultado (por defecto cloud-init.yaml junto a este script)"""
import argparse, pathlib, sys
aqui = pathlib.Path(__file__).parent

def bloque(ruta, destino, modo="0644", transformar=None):
    texto = (aqui / ruta).read_text(encoding="utf-8")
    if transformar: texto = transformar(texto)
    cuerpo = "\n".join(("      " + l) if l.strip() else "" for l in texto.rstrip("\n").split("\n"))
    return f"  - path: {destino}\n    permissions: '{modo}'\n    content: |\n{cuerpo}\n"

def inline(destino, texto, modo="0644"):
    cuerpo = "\n".join(("      " + l) if l.strip() else "" for l in texto.rstrip("\n").split("\n"))
    return f"  - path: {destino}\n    permissions: '{modo}'\n    content: |\n{cuerpo}\n"

servicio = """[Unit]
Description=GastroGoan: bajar la última web de reservas de GitHub
After=network-online.target
Wants=network-online.target
[Service]
Type=oneshot
ExecStart=/usr/local/bin/gg-actualizar
"""
temporizador = """[Unit]
Description=GastroGoan: comprobar cada 5 minutos si hay web nueva
[Timer]
OnBootSec=1min
OnUnitActiveSec=5min
Persistent=true
[Install]
WantedBy=timers.target
"""
cabecera = """#cloud-config
# GastroGoan · servidor de la FASE 1 (web de reservas en IP propia). Vale para cualquier Ubuntu reciente (probado
# el diseño con 24.04; en 26.04 no depende de ningún paquete que cambie de nombre).
# GENERADO por servidor/fase1/generar-cloud-init.py: no editar a mano.
#
# Se pega en el campo «User data» (Cloud config) al crear el servidor en Hetzner. NO lleva llaves ni contraseñas.
# Qué deja hecho: firewall (solo 80 y 443; el 22 de entrada CERRADO), actualizaciones de seguridad automáticas,
# Caddy (descarga oficial verificada por huella) con HTTPS automático y un temporizador que cada 5 minutos baja de
# GitHub la última web de reservas. Va escribiendo por la consola de Hetzner (>_) lo que hace. Sin acceso remoto:
# si hiciera falta tocarlo, se borra y se vuelve a crear con este mismo texto (3-5 minutos; los datos viven en Firebase).
timezone: Europe/Madrid
package_update: true
package_upgrade: false
packages:
  - ca-certificates
  - curl
  - git
  - ufw
  - unattended-upgrades
ssh_pwauth: false
write_files:
"""
ap = argparse.ArgumentParser(description="Genera el cloud-init del servidor de la web de reservas")
ap.add_argument("--proveedor", choices=["hetzner", "oracle", "generico"], default="hetzner")
ap.add_argument("--par", default="", help="nombre DNS o IP del OTRO servidor (fase 2: reenvío de los desafíos del certificado)")
ap.add_argument("--salida", default=str(aqui / "cloud-init.yaml"))
args = ap.parse_args()

# --- Dirección de prueba: cada proveedor da su IP pública de una manera. Hetzner es lo ya probado y NO se toca. ---
LINEA_IP_HETZNER = 'IP="$(curl -fsS --max-time 15 http://169.254.169.254/hetzner/v1/metadata/public-ipv4 2>>"$LOG" || true)"'
# Fuera de Hetzner no hay metadato con la IP pública igual de fiable: se pregunta a un servicio externo. Si falla, el arranque sigue
# (la dirección de prueba no se crea y se prueba con el DNS); no es crítico.
LINEA_IP_OTROS = 'IP="$(curl -fsS --max-time 15 https://api.ipify.org 2>>"$LOG" || true)"'

def arranque(texto):
    if args.proveedor == "hetzner": return texto
    if LINEA_IP_HETZNER not in texto: sys.exit("gg-arranque.sh ya no tiene la línea de la IP de Hetzner: revisar el generador")
    return texto.replace(LINEA_IP_HETZNER, LINEA_IP_OTROS)

# --- Certificado con DOS servidores: cada uno pide el suyo a Let's Encrypt, que valida desde fuera contra UNA de las dos IP. Si cae en el
# otro servidor (que no conoce ese desafío), falla. Remedio sin secretos ni almacenamiento compartido: lo que no sea un desafío propio se
# le reenvía al otro servidor, que sí lo conoce. X-GG-Par evita el bucle si ninguno lo conoce. ---
BLOQUE_NORMAL = "reservas.gastrogoan.com {\n\timport reservas\n}"
def bloque_par(par):
    return f"""# FASE 2 · hay DOS servidores con la misma web. El desafío HTTP de Let's Encrypt (renovación del certificado) puede caer en el otro:
# si este no lo reconoce, se lo reenvía al par ({par}); X-GG-Par corta el bucle. El resto del tráfico a http:// sube a https://.
http://reservas.gastrogoan.com {{
	@bucle header X-GG-Par 1
	handle @bucle {{
		respond "" 404
	}}
	handle /.well-known/acme-challenge/* {{
		reverse_proxy http://{par}:80 {{
			header_up X-GG-Par 1
			transport http {{
				dial_timeout 3s
				response_header_timeout 5s
			}}
		}}
	}}
	handle {{
		redir https://{{host}}{{uri}} permanent
	}}
}}

{BLOQUE_NORMAL}"""

def caddyfile(texto):
    if not args.par: return texto
    if BLOQUE_NORMAL not in texto: sys.exit("El Caddyfile ya no tiene el bloque de reservas esperado: revisar el generador")
    return texto.replace(BLOQUE_NORMAL, bloque_par(args.par))

firewall = "ufw default deny incoming; ufw default allow outgoing; ufw allow 80/tcp; ufw allow 443/tcp; ufw allow 443/udp; ufw --force enable"

salida = cabecera
salida += bloque("Caddyfile", "/etc/caddy/Caddyfile", transformar=caddyfile)
salida += bloque("gg-actualizar.sh", "/usr/local/bin/gg-actualizar", "0755")
salida += bloque("gg-arranque.sh", "/usr/local/bin/gg-arranque", "0755", transformar=arranque)
salida += bloque("caddy.service", "/etc/systemd/system/caddy.service")
salida += inline("/etc/systemd/system/gg-actualizar.service", servicio)
salida += inline("/etc/systemd/system/gg-actualizar.timer", temporizador)
salida += inline("/etc/apt/apt.conf.d/20auto-upgrades", 'APT::Periodic::Update-Package-Lists "1";\nAPT::Periodic::Unattended-Upgrade "1";')
salida += "runcmd:\n"
if args.proveedor == "oracle":
    # Las imágenes de Oracle traen reglas de iptables que rechazan todo salvo el 22. NO PROBADO en Oracle: son las que indica su propia documentación.
    salida += '  - [ bash, -c, "iptables -I INPUT -p tcp --dport 80 -j ACCEPT; iptables -I INPUT -p tcp --dport 443 -j ACCEPT; iptables -I INPUT -p udp --dport 443 -j ACCEPT; (command -v netfilter-persistent >/dev/null && netfilter-persistent save) || true" ]\n'
salida += f'  - [ bash, -c, "{firewall}" ]\n'
salida += '  - [ /usr/local/bin/gg-arranque ]\n'
destino = pathlib.Path(args.salida)
destino.write_text(salida, encoding="utf-8")
print(f"{destino.name} generado ({args.proveedor}{', par=' + args.par if args.par else ''}):", len(salida.encode()), "bytes (el límite de Hetzner es 32.768)")
