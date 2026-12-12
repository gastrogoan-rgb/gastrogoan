const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('about:blank');
const data='data:image/webp;base64,'+fs.readFileSync('hoja-foto.webp').toString('base64');
// celdas de la hoja (1344x756) sin el rótulo de debajo
const celdas={cuchillo:[0,40,340,330],app:[340,40,670,330],bandeja:[670,40,1040,330],marco:[1040,40,1344,330],pasaporte:[0,400,370,680],libro:[370,400,660,680],contacto:[660,400,1020,680],bombilla:[1020,400,1344,680]};
const ocupa={cuchillo:.86,app:.9,bandeja:.92,marco:.74,pasaporte:.7,libro:.74,contacto:.86,bombilla:.72};
const out=await p.evaluate(async([src,celdas,ocupa])=>{const im=new Image();im.src=src;await im.decode();const r={};
for(const k in celdas){const [x0,y0,x1,y1]=celdas[k];const w=x1-x0,h=y1-y0,S=2,W=w*S,H=h*S;const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,x0,y0,w,h,0,0,W,H);
 const d=x.getImageData(0,0,W,H),a=d.data;const bg=new Uint8Array(W*H);const isBg=i=>{const R=a[i*4],G=a[i*4+1],B=a[i*4+2];return Math.min(R,G,B)>=226&&Math.max(R,G,B)-Math.min(R,G,B)<=14};
 const st=[];for(let i=0;i<W;i++){st.push(i,(H-1)*W+i)}for(let j=0;j<H;j++){st.push(j*W,j*W+W-1)}while(st.length){const i=st.pop();if(bg[i]||!isBg(i))continue;bg[i]=1;const xx=i%W,yy=(i/W)|0;if(xx>0)st.push(i-1);if(xx<W-1)st.push(i+1);if(yy>0)st.push(i-W);if(yy<H-1)st.push(i+W)}
 let mx=W,my=H,Mx=0,My=0;for(let i=0;i<W*H;i++){if(!bg[i]){const xx=i%W,yy=(i/W)|0;if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(yy<my)my=yy;if(yy>My)My=yy}a[i*4+3]=bg[i]?0:255}
 x.putImageData(d,0,0);const cw=Mx-mx+1,ch=My-my+1;
 const T=document.createElement('canvas');T.width=800;T.height=1000;const t=T.getContext('2d');const o=ocupa[k],s=Math.min(800*o/cw,1000*o/ch),dw=cw*s,dh=ch*s,dx=(800-dw)/2,dy=(1000-dh)/2;
 t.shadowColor='rgba(40,30,12,.30)';t.shadowBlur=38;t.shadowOffsetX=16;t.shadowOffsetY=26;t.drawImage(c,mx,my,cw,ch,dx,dy,dw,dh);t.shadowColor='rgba(40,30,12,.18)';t.shadowBlur=8;t.shadowOffsetX=3;t.shadowOffsetY=5;t.drawImage(c,mx,my,cw,ch,dx,dy,dw,dh);
 r[k]=T.toDataURL('image/webp',.88)}return r},[data,celdas,ocupa]);
fs.writeFileSync('tiles-foto.json',JSON.stringify(out));
await p.setContent('<body style="margin:0;background:#ebe6d8;display:flex;flex-wrap:wrap;gap:10px;padding:10px">'+Object.values(out).map(u=>'<img src="'+u+'" style="width:200px">').join(''));await p.setViewportSize({width:900,height:560});await p.waitForTimeout(300);await p.screenshot({path:'tiles-foto.png'});await b.close()})();
