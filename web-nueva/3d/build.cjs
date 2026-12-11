const fs=require('fs');const {execSync}=require('child_process');const F='/home/user/gastrogoan/fonts/';
const b=p=>'data:font/woff2;base64,'+fs.readFileSync(p).toString('base64');
execSync('npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=out.js --log-level=warning',{stdio:'inherit'});
let h=fs.readFileSync('tpl.html','utf8');
const m={s4:b(F+'schibsted-grotesk-400-normal.woff2'),s6:b(F+'schibsted-grotesk-600-normal.woff2'),mono:b(F+'ibm-plex-mono-400-normal.woff2'),gam:b('../fuentes/min/gambarino/Gambarino_Complete/Fonts/WEB/fonts/Gambarino-Regular.woff2')};
for(const k in m)h=h.split('{{'+k+'}}').join(m[k]);
const assets=fs.readFileSync('assets.json','utf8');
h+='<script>window.GG_ASSETS='+assets+'</script>\n<script>'+fs.readFileSync('out.js','utf8').replace(/<\/script/g,'<\\/script')+'</script>\n';
fs.writeFileSync('index.html',h);console.log(Math.round(h.length/1024)+' KB');
