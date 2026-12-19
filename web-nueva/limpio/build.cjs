// Monta index.html (todo en un fichero) a partir de tpl.html. Rutas relativas a esta carpeta:
// funciona igual en la sesión y en GitHub Actions.
const fs=require('fs'),path=require('path');const D=__dirname,F=path.join(D,'..','..','fonts');
const b=f=>'data:font/woff2;base64,'+fs.readFileSync(path.join(F,f)).toString('base64');
const leer=f=>fs.readFileSync(path.join(D,f),'utf8');
let h=leer('tpl.html').split('{{s4}}').join(b('schibsted-grotesk-400-normal.woff2')).split('{{s6}}').join(b('schibsted-grotesk-600-normal.woff2')).split('{{ICF}}').join(leer('iconos3d.json')).split('{{TES}}').join(fs.existsSync(path.join(D,'teselas.json'))?leer('teselas.json'):'{}');
fs.writeFileSync(path.join(D,'index.html'),h);console.log(Math.round(h.length/1024)+'KB');
