// Monta web-cero/index.html en un solo fichero (fuentes e imágenes dentro) a partir de index.src.html.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),b=(f,t)=>`data:${t};base64,`+fs.readFileSync(path.join(D,f)).toString('base64');
let h=fs.readFileSync(path.join(D,'index.src.html'),'utf8');
const r={SG4:b('../fonts/schibsted-grotesk-400-normal.woff2','font/woff2'),SG7:b('../fonts/schibsted-grotesk-700-normal.woff2','font/woff2'),IMG:['asesoria','app-oscura','petit','pase'].map(n=>`'${b(`img/${n}.webp`,'image/webp')}'`).join(',')};
for(const k in r)h=h.split(`{{${k}}}`).join(r[k]);
fs.writeFileSync(path.join(D,'index.html'),h);console.log(Math.round(h.length/1024)+' KB');
