// GG-035: el cierre de caja avisa de cuentas divididas con partes ya cobradas y sin cerrar.
import fs from 'fs';
const s = fs.readFileSync(new URL('../js/operations.js', import.meta.url), 'utf8');
let ok = true; const chk = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if(!c) ok = false; };
chk(/function cuentasDivididasSinCerrar\(/.test(s), 'existe la detección de cuentas divididas abiertas');
chk(/openCashClosureModal[\s\S]{0,1500}avisoCuentasDivididasSinCerrarHtml\(\)/.test(s), 'la ventana de cierre pinta el aviso');
chk(/o\.status !== 'pagada'[\s\S]{0,120}p\.paid/.test(s), 'solo cuenta cuentas no cerradas con alguna parte pagada');
if(ok) console.log('el aviso de cuentas divididas abiertas está');
process.exit(ok ? 0 : 1);
