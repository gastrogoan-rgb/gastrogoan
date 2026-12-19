// Recorte de la brújula con gorro (Asesoría, 19/12). Uso: TOL=5 YS=840 SP=0.13 CX=757 CY=618 R=259 OC=.76 node recorte-brujula.cjs (lee originales/…, escribe teselas.json SOLO con asesoria: copiar a mano)
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();const u='data:image/webp;base64,'+fs.readFileSync('originales/asesoria-brujula-gorro.webp').toString('base64');
const r=await p.evaluate(async ([u,env])=>{const im=new Image();im.src=u;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,W,H),a=d.data;
 const BG=Array.from(x.getImageData(20,20,1,1).data.slice(0,3));
 // 1) fondo: solo lo que es casi exactamente el color del fondo (el gorro es blanco y se parece al crema)
 const TOL=+(env.TOL||7);
 const casi=i=>Math.max(Math.abs(a[i*4]-BG[0]),Math.abs(a[i*4+1]-BG[1]),Math.abs(a[i*4+2]-BG[2]))<=TOL;
 // 2) sombra de la foto: fondo oscurecido (proporciones iguales), solo por debajo de YS
 const YS=+(env.YS||0);
 const tipo=i=>{const r=[a[i*4]/BG[0],a[i*4+1]/BG[1],a[i*4+2]/BG[2]];return Math.max(...r)-Math.min(...r)<(+env.SP||0.05)};
 const bg=new Uint8Array(W*H);const st=[];const ok=i=>casi(i)||(((i/W)|0)>=YS&&YS>0&&tipo(i));const sem=i=>{if(!bg[i]&&ok(i)){bg[i]=1;st.push(i)}};
 for(let i=0;i<W;i++){sem(i);sem((H-1)*W+i)}for(let j=0;j<H;j++){sem(j*W);sem(j*W+W-1)}
 while(st.length){const i=st.pop();const xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0)sem(j)}
 // la brújula es un círculo: por debajo de su centro, lo que queda fuera del aro es sombra de la foto
 if(env.CX){const CX=+env.CX,CY=+env.CY,R=+env.R;for(let yy=CY;yy<H;yy++)for(let xx=0;xx<W;xx++){if(Math.hypot(xx-CX,yy-CY)>R)bg[yy*W+xx]=1}}
 // borde suave: en una franja de 3 px junto al fondo, la opacidad depende de cuánto se separa el color del fondo;
 // después se difumina la opacidad con un 3x3 para quitar los dientes
 let mx=W,my=H,Mx=0,My=0;const dist=new Int16Array(W*H).fill(99);let q=[];for(let i=0;i<W*H;i++)if(bg[i]){dist[i]=0;q.push(i)}
 for(let dd=1;dd<=3&&q.length;dd++){const nq=[];for(const i of q){const xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0&&dist[j]===99){dist[j]=dd;nq.push(j)}}q=nq}
 const al=new Float32Array(W*H);
 for(let i=0;i<W*H;i++){if(bg[i]){al[i]=0;continue}if(dist[i]<=3){const cd=Math.max(Math.abs(a[i*4]-BG[0]),Math.abs(a[i*4+1]-BG[1]),Math.abs(a[i*4+2]-BG[2]));al[i]=Math.min(1,Math.max(.25,cd/22)*(dist[i]/3+.34))}else al[i]=1;
  const xx=i%W,yy=(i/W)|0;if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(yy<my)my=yy;if(yy>My)My=yy}
 for(let i=0;i<W*H;i++){const xx=i%W,yy=(i/W)|0;if(dist[i]>4||xx<1||yy<1||xx>W-2||yy>H-2){a[i*4+3]=Math.round(al[i]*255);continue}
  let s2=0;for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++)s2+=al[i+oy*W+ox];a[i*4+3]=Math.round(Math.min(al[i]+.15,s2/9)*255)}
 x.putImageData(d,0,0);const cw=Mx-mx+1,ch=My-my+1;
 // tesela 4:5 con la sombra común (misma receta que tesela.cjs) y salida a 800x1000 como el resto
 const TW=1000,TH=1250,T=document.createElement('canvas');T.width=TW;T.height=TH;const t=T.getContext('2d');t.imageSmoothingQuality='high';
 const ocupa=+(env.OC||.66),s=Math.min(TW*ocupa/cw,TH*ocupa/ch),dw=cw*s,dh=ch*s,dx=(TW-dw)/2,dy=(TH-dh)/2-TH*.01;
 t.save();t.shadowColor='rgba(40,30,12,.26)';t.shadowBlur=46;t.shadowOffsetX=18;t.shadowOffsetY=28;t.drawImage(c,mx,my,cw,ch,dx,dy,dw,dh);t.restore();
 t.save();t.shadowColor='rgba(40,30,12,.16)';t.shadowBlur=8;t.shadowOffsetX=3;t.shadowOffsetY=5;t.drawImage(c,mx,my,cw,ch,dx,dy,dw,dh);t.restore();
 const O=document.createElement('canvas');O.width=800;O.height=1000;const o=O.getContext('2d');o.imageSmoothingQuality='high';o.drawImage(T,0,0,800,1000);
 return {url:O.toDataURL('image/webp',.9),obj:[cw,ch],esc:s*0.8}},[u,{TOL:process.env.TOL,YS:process.env.YS,SP:process.env.SP,CX:process.env.CX,CY:process.env.CY,R:process.env.R,OC:process.env.OC}]);
fs.writeFileSync('tesela-asesoria.json',JSON.stringify({asesoria:r.url}));console.log('objeto',r.obj.join('x'),'ampliación x'+r.esc.toFixed(2),Math.round(r.url.length*.75/1024)+'KB');await b.close()})();
