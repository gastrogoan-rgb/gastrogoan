// Uso: node tesela.cjs clave imagen modo(rect|silueta) ocupa
const {chromium}=require('playwright');const fs=require('fs');
const [,,clave,ruta,modo='silueta',ocupaS='.8',umbralS='222']=process.argv;const ocupa=+ocupaS,umbral=+umbralS;
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('about:blank');
const mime=ruta.endsWith('.png')?'image/png':ruta.endsWith('.webp')?'image/webp':'image/jpeg';
const data='data:'+mime+';base64,'+fs.readFileSync(ruta).toString('base64');
const r=await p.evaluate(async([src,modo,ocupa,umbral])=>{const im=new Image();im.src=src;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,W,H),a=d.data;
 let mx=W,my=H,Mx=0,My=0;
 if(modo==='rect'){ // objeto rectangular (marco, libro, tablet): caja de los píxeles oscuros
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const i=(y*W+xx)*4,l=(a[i]+a[i+1]+a[i+2])/3;if(l<175){if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(y<my)my=y;if(y>My)My=y}}
 }else{ // silueta: fondo claro conectado con el borde -> transparente
  const bg=new Uint8Array(W*H),isBg=i=>{const R=a[i*4],G=a[i*4+1],B=a[i*4+2];return Math.min(R,G,B)>=umbral&&Math.max(R,G,B)-Math.min(R,G,B)<=18};
  const st=[];for(let i=0;i<W;i++)st.push(i,(H-1)*W+i);for(let j=0;j<H;j++)st.push(j*W,j*W+W-1);
  while(st.length){const i=st.pop();if(bg[i]||!isBg(i))continue;bg[i]=1;const xx=i%W,yy=(i/W)|0;if(xx>0)st.push(i-1);if(xx<W-1)st.push(i+1);if(yy>0)st.push(i-W);if(yy<H-1)st.push(i+W)}
  for(let i=0;i<W*H;i++){if(bg[i])a[i*4+3]=0;else{const xx=i%W,yy=(i/W)|0;if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(yy<my)my=yy;if(yy>My)My=yy}}
  x.putImageData(d,0,0);
 }
 const cw=Mx-mx+1,ch=My-my+1;
 // tesela 4:5 con la sombra común a todos los objetos (luz arriba-izquierda)
 const TW=1000,TH=1250,T=document.createElement('canvas');T.width=TW;T.height=TH;const t=T.getContext('2d');t.imageSmoothingQuality='high';
 const s=Math.min(TW*ocupa/cw,TH*ocupa/ch),dw=cw*s,dh=ch*s,dx=(TW-dw)/2,dy=(TH-dh)/2-TH*.01;
 t.save();t.shadowColor='rgba(40,30,12,.26)';t.shadowBlur=46;t.shadowOffsetX=18;t.shadowOffsetY=28;t.drawImage(c,mx,my,cw,ch,dx,dy,dw,dh);t.restore();
 t.save();t.shadowColor='rgba(40,30,12,.16)';t.shadowBlur=8;t.shadowOffsetX=3;t.shadowOffsetY=5;t.drawImage(c,mx,my,cw,ch,dx,dy,dw,dh);t.restore();
 return {url:T.toDataURL('image/webp',.92),orig:[W,H],obj:[cw,ch],esc:s}},[data,modo,ocupa,umbral]);
const f='teselas.json';const all=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{};all[clave]=r.url;fs.writeFileSync(f,JSON.stringify(all));
console.log(clave,'original',r.orig.join('x'),'objeto',r.obj.join('x'),'ampliación x'+r.esc.toFixed(2),Math.round(r.url.length/1024)+'KB');await b.close()})();
