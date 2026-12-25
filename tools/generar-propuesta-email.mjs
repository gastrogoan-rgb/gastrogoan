// Genera reglas/propuesta-plataforma-email.json = las reglas VIGENTES de la plataforma + «el email de recuperación sigue a la cuenta cuando se cambia el PIN».
// Hoy `ownerByUid/{uid}` (a qué cuenta lleva un email) solo lo escribe quien abrió el correo. Como cambiar el PIN muda la cuenta de ruta, el email se quedaba
// apuntando a la vieja y había que volver a confirmarlo, gastando otro correo del tope diario. Con esto también lo puede mover quien demuestre que la cuenta nueva
// VIENE de la que hay apuntada: `ownerAuth/{nueva}/movedFrom` tiene que ser el valor actual, y para eso hay que conocer la clave vigente (sale del PIN).
// ⚠️ PROPUESTA: no está en las copias vigentes; la pega el dueño a mano (Firebase plataforma-gastrogoan → Realtime Database → Reglas). Sin ella la app funciona
// igual, pero pide confirmar el email otra vez tras cada cambio de PIN. Uso: node tools/generar-propuesta-email.mjs [reglas-de-partida.json]
import fs from 'node:fs';
const r = JSON.parse(fs.readFileSync(process.argv[2] || 'reglas/reglas-de-la-plataforma.json', 'utf8'));
const n = r.rules.gastrogoan.ownerByUid.$uid;
const antes = 'auth != null && auth.uid === $uid && newData.isString() && newData.val().length >= 16 && newData.val().length <= 40';
if(n['.write'] !== antes && !n['.write'].includes('movedFrom')) throw new Error('la regla de ownerByUid no es la esperada: revísala a mano');
n['.write'] = "auth != null && newData.isString() && newData.val().length >= 16 && newData.val().length <= 40 && (auth.uid === $uid || (data.exists() && root.child('gastrogoan/ownerAuth').child(newData.val()).child('movedFrom').val() === data.val()))";
fs.writeFileSync('reglas/propuesta-plataforma-email.json', JSON.stringify(r, null, 2) + '\n');
console.log('reglas/propuesta-plataforma-email.json escrito');
