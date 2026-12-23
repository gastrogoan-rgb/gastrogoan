// Monta web-cero/index.html en un solo fichero (fuentes e imágenes dentro) a partir de index.src.html.
import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url';
const D=path.dirname(fileURLToPath(import.meta.url)),b=(f,t)=>`data:${t};base64,`+fs.readFileSync(path.join(D,f)).toString('base64');
let h=fs.readFileSync(path.join(D,'index.src.html'),'utf8');
const r={PARADAS:fs.readFileSync(path.join(D,'paradas.js'),'utf8'),VIAJE:fs.readFileSync(path.join(D,'viaje.js'),'utf8'),SG4:b('../fonts/schibsted-grotesk-400-normal.woff2','font/woff2'),SG7:b('../fonts/schibsted-grotesk-700-normal.woff2','font/woff2'),FOTOS:[['trayectoria',.724,.40,.5,.40,1.09,1.36],['mentalidad',.387,.5,.56,.45,1,1.22],['libro',.514,.5,.5,.58,1,1.16],['asesoria',.545,.5,.5,.52,1,1.14],['app',.436,.56,.452,.57,1,1.42,1.3],['petit',.573,.68,.565,.6,1,1.32]].map(([n,x,y,x2,y2,z,z2,zp=1.02],i)=>`${i}:{bn:'${b(`img/p-${n}-bn.webp`,'image/webp')}',color:'${b(`img/p-${n}.webp`,'image/webp')}',f:[${x},${y}],f2:[${x2},${y2}],zz:[${z},${z2}],zp:${zp}}`).join(','),IMG:['asesoria','app-oscura','petit'].map(n=>`'${b(`img/${n}.webp`,'image/webp')}'`).join(',')};
for(const k in r)h=h.split(`{{${k}}}`).join(r[k]);
fs.writeFileSync(path.join(D,'index.html'),h);console.log(Math.round(h.length/1024)+' KB');
