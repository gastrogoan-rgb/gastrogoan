// Genera las reglas CANDIDATAS de la capacidad del propietario (C1 sin correo) a partir de las reales. NO se publican: solo para el emulador.
// uso: node reglas-candidatas-capacidad.mjs <reglas-reales.json> <salida.json>
import fs from 'node:fs';
const [,, entrada, salida] = process.argv;
const r = JSON.parse(fs.readFileSync(entrada, 'utf8'));
const pub = r.rules.gastrogoan.public.$publicId;
const P = "'gastrogoan/public/'+$publicId";
const largo = "$publicId.length >= 4 && $publicId.length <= 30";
// 1) lo sensible solo lo escribe un propietario DADO DE ALTA; mientras el negocio no tenga propietarios, como hoy (migración sin dejar a nadie fuera)
pub.info['.write'] = `auth != null && ${largo} && (!root.child(${P}+'/owners').exists() || root.child(${P}+'/owners/'+auth.uid).exists())`;
// 2) la clave de capacidad S solo se crea si aún no hay NINGÚN propietario dado de alta (primera reclamación; una clave basura sembrada antes no bloquea al dueño) o por un propietario ya dado de alta; nadie puede LEERLA
pub.ownerKeys = {'$k': {'.write': `auth != null && ${largo} && $k.length >= 32 && $k.length <= 128 && (!root.child(${P}+'/owners').exists() || root.child(${P}+'/owners/'+auth.uid).exists())`, '.validate': 'newData.val() === true'}};
// 3) un aparato se da de alta como propietario aportando S (que solo conoce quien tiene usuario + PIN); su uid es el de su sesión
pub.owners = {'$uid': {'.write': `auth != null && ${largo} && auth.uid === $uid && root.child(${P}+'/ownerKeys/'+newData.child('k').val()).exists()`, '.validate': "newData.hasChild('k') && newData.child('k').isString() && newData.child('k').val().length >= 32"}};
fs.writeFileSync(salida, JSON.stringify(r, null, 1));
