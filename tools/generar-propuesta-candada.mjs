// Genera reglas/propuesta-plataforma-candada.json = las reglas VIGENTES de la plataforma + «solo se crea public/$id/info si ya existe su guía
// (publicLookup/$id), o ya existía, o es el administrador». Cierra el hueco por el que cualquiera con sesión anónima podía crear fichas nuevas en
// la plataforma (43.849 fichas de prueba, 88 MB). Es la misma transformación que mide test/emulador/run-limpieza-plataforma.sh (MODO=candada).
// ⚠️ PROPUESTA: NO está en las copias vigentes. Se pega a mano en Firebase (plataforma-gastrogoan → Realtime Database → Reglas) cuando NINGÚN negocio
// publique su espejo en la plataforma (todos con las reglas de su propia nube al día). Uso: node tools/generar-propuesta-candada.mjs
import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync('reglas/reglas-de-la-plataforma.json', 'utf8'));
const info = r.rules.gastrogoan.public.$publicId.info;
const cond = ' && (data.exists() || root.child("gastrogoan/publicLookup/"+$publicId).exists() || auth.token.email === "gastrogoan@gmail.com")';
if(!info['.write'].includes('publicLookup/')) info['.write'] += cond;
fs.writeFileSync('reglas/propuesta-plataforma-candada.json', JSON.stringify(r, null, 2) + '\n');
console.log('reglas/propuesta-plataforma-candada.json escrito');
