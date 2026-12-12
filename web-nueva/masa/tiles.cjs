const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('about:blank');
const A=JSON.parse(fs.readFileSync('../web2/objetos-alfa.json','utf8')),P=JSON.parse(fs.readFileSync('../web2/piezas.json','utf8'));
const src={cuchillo:A.cuchillo.url,app:A.app.url,bandeja:A.bandeja.url,marco:A.marco.url,libro:A.libro.url,pasaporte:P.pasaporte.url,bombilla:P.bombilla.url,maletin:P.maletin.url,icono:P.icono.url};
// cuánto ocupa cada objeto dentro de su tesela (proporción visual parecida a la referencia)
const ocupa={cuchillo:.86,app:.9,bandeja:.92,marco:.74,libro:.74,pasaporte:.7,bombilla:.72,maletin:.78,icono:.56};
const out=await p.evaluate(async([src,ocupa])=>{const r={};for(const k in src){const im=new Image();im.src=src[k];await im.decode();
 const W=800,H=1000,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';
 const o=ocupa[k],s=Math.min(W*o/im.naturalWidth,H*o/im.naturalHeight),w=im.naturalWidth*s,h=im.naturalHeight*s,x0=(W-w)/2,y0=(H-h)/2;
 x.shadowColor='rgba(40,30,12,.30)';x.shadowBlur=38;x.shadowOffsetX=16;x.shadowOffsetY=26;x.drawImage(im,x0,y0,w,h);
 x.shadowColor='rgba(40,30,12,.18)';x.shadowBlur=8;x.shadowOffsetX=3;x.shadowOffsetY=5;x.drawImage(im,x0,y0,w,h);
 r[k]=c.toDataURL('image/webp',.88)}return r},[src,ocupa]);
for(const k in out)console.log(k,Math.round(out[k].length/1024)+'KB');fs.writeFileSync('tiles.json',JSON.stringify(out));
await p.setContent('<body style="margin:0;background:#ebe6d8;display:flex;flex-wrap:wrap;gap:20px;padding:20px">'+Object.values(out).map(u=>'<img src="'+u+'" style="width:250px">').join(''));await p.setViewportSize({width:1400,height:700});await p.waitForTimeout(300);await p.screenshot({path:'tiles.png'});await b.close()})();
