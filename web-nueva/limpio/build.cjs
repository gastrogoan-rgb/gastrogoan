const fs=require('fs');const F='/home/user/gastrogoan/fonts/';const b=p=>'data:font/woff2;base64,'+fs.readFileSync(p).toString('base64');
let h=fs.readFileSync('tpl.html','utf8').split('{{s4}}').join(b(F+'schibsted-grotesk-400-normal.woff2')).split('{{s6}}').join(b(F+'schibsted-grotesk-600-normal.woff2')).split('{{ICF}}').join(fs.readFileSync('iconos-fondo.json','utf8')).split('{{TES}}').join(fs.existsSync('teselas.json')?fs.readFileSync('teselas.json','utf8'):'{}');
fs.writeFileSync('index.html',h);console.log(Math.round(h.length/1024)+'KB');
