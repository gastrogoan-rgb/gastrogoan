const fs=require('fs');const {execSync}=require('child_process');
execSync('npx esbuild src/lienzo.js --bundle --minify --format=iife --target=es2020 --outfile=lienzo.out.js --log-level=warning',{stdio:'inherit'});
const a=JSON.parse(fs.readFileSync('assets.json','utf8'));
let h=fs.readFileSync('lienzo-tpl.html','utf8')+'<script>window.GG_ASSETS='+JSON.stringify({contornos:a.contornos})+'</script><script>'+fs.readFileSync('lienzo.out.js','utf8')+'</script></body></html>';
fs.writeFileSync('lienzo.html',h);console.log(Math.round(h.length/1024)+' KB');
