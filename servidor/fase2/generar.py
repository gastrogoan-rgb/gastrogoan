#!/usr/bin/env python3
"""Genera los cloud-init de la FASE 2 (segundo servidor de la web de reservas) con el MISMO generador de la fase 1
(servidor/fase1/generar-cloud-init.py), así que nada de lo ya probado se reescribe: solo cambian la dirección de prueba (según el
proveedor) y el reenvío de los desafíos del certificado al otro servidor.

Los nombres «par1» y «par2» son registros DNS de solo-DNS (nube gris) que el dueño crea en Cloudflare, uno por servidor, para que si una
IP cambia (servidor recreado) baste con cambiar el registro y no regenerar nada:
   par1.reservas.gastrogoan.com  ->  IP del servidor 1 (el de hoy)
   par2.reservas.gastrogoan.com  ->  IP del servidor 2 (el nuevo)

Uso:  python3 servidor/fase2/generar.py
Sale:
   cloud-init-servidor2-hetzner.yaml   segundo servidor en Hetzner (otra ubicación), par = servidor 1
   cloud-init-servidor2-oracle.yaml    segundo servidor en Oracle Always Free (gratis; NO probado en Oracle), par = servidor 1
   cloud-init-servidor1-con-par.yaml   para cuando se RECREE el servidor 1 (el de hoy no reenvía desafíos), par = servidor 2
"""
import pathlib, subprocess, sys
aqui = pathlib.Path(__file__).parent
gen = aqui.parent / "fase1" / "generar-cloud-init.py"
PAR1, PAR2 = "par1.reservas.gastrogoan.com", "par2.reservas.gastrogoan.com"
trabajos = [
    ("hetzner", PAR1, "cloud-init-servidor2-hetzner.yaml"),
    ("oracle", PAR1, "cloud-init-servidor2-oracle.yaml"),
    ("hetzner", PAR2, "cloud-init-servidor1-con-par.yaml"),
]
for proveedor, par, salida in trabajos:
    r = subprocess.run([sys.executable, str(gen), "--proveedor", proveedor, "--par", par, "--salida", str(aqui / salida)])
    if r.returncode:
        sys.exit(r.returncode)
