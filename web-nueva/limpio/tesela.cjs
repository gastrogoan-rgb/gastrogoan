// Uso: node tesela.cjs clave imagen modo(rect|silueta) ocupa
const {chromium}=require('playwright');const fs=require('fs');
const [,,clave,ruta,modo='silueta',ocupaS='.8',umbralS='222',satS='34']=process.argv;const ocupa=+ocupaS,umbral=+umbralS,sat=+satS;
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('about:blank');
const mime=ruta.endsWith('.png')?'image/png':ruta.endsWith('.webp')?'image/webp':'image/jpeg';
const data='data:'+mime+';base64,'+fs.readFileSync(ruta).toString('base64');
await p.evaluate(h=>{Object.assign(window,h)},{HUECOS:+(process.env.HUECOS||0),HUECOX:+(process.env.HUECOX||1),SUAVE:+(process.env.SUAVE||0),HUECOL:+(process.env.HUECOL||222),GRISMIN:+(process.env.GRISMIN||0),PASO:+(process.env.PASO||0),ERODE:+(process.env.ERODE||0),EROL:+(process.env.EROL||215),LIMPIA:+(process.env.LIMPIA||0),CTA:+(process.env.CTA||0),CTAK:+(process.env.CTAK||1.6),SATC:+(process.env.SATC||20),SINSOMBRA:+(process.env.SINSOMBRA||0)});const r=await p.evaluate(async([src,modo,ocupa,umbral,sat])=>{const im=new Image();im.src=src;await im.decode();const W=im.naturalWidth,H=im.naturalHeight;
 const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,W,H),a=d.data;
 let mx=W,my=H,Mx=0,My=0;
 if(modo==='alfa'){ // la foto ya viene sin fondo: se usa su transparencia tal cual (la sombra de la foto, si es semitransparente y sin color, se quita)
  const SS=+window.SINSOMBRA||0;
  for(let i=0;i<W*H;i++){const al=a[i*4+3];if(SS&&al<SS){const R=a[i*4],G=a[i*4+1],B=a[i*4+2];if(Math.max(R,G,B)-Math.min(R,G,B)<24&&(R+G+B)/3<140)a[i*4+3]=0}}
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){if(a[(y*W+xx)*4+3]>60){if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(y<my)my=y;if(y>My)My=y}}
  x.putImageData(d,0,0);
 }else if(modo==='rect'){ // objeto rectangular (marco, libro, tablet): caja de los píxeles oscuros
  for(let y=0;y<H;y++)for(let xx=0;xx<W;xx++){const i=(y*W+xx)*4,l=(a[i]+a[i+1]+a[i+2])/3;if(l<175){if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(y<my)my=y;if(y>My)My=y}}
 }else if(modo==='modelo'){ // fondo con degradado: se modela el fondo con los bordes y se quita lo que se parece a él (y está conectado al borde)
  const tol=umbral;const g=4,cols=Math.ceil(W/g),rows=Math.ceil(H/g);
  // muestras del borde para un plano cuadrático por canal: c = a + bx + cy + dx2 + ey2 + fxy
  const S=[];const add=(xx,yy)=>{const i=(yy*W+xx)*4;S.push([xx/W,yy/H,a[i],a[i+1],a[i+2]])};
  for(let xx=0;xx<W;xx+=6){add(xx,2);add(xx,H-3)}for(let yy=0;yy<H;yy+=6){add(2,yy);add(W-3,yy)}
  const fit=k=>{const n=6,A=Array.from({length:n},()=>new Float64Array(n+1));for(const s of S){const v=[1,s[0],s[1],s[0]*s[0],s[1]*s[1],s[0]*s[1]];for(let r=0;r<n;r++){for(let c=0;c<n;c++)A[r][c]+=v[r]*v[c];A[r][n]+=v[r]*s[2+k]}}
   for(let c=0;c<n;c++){let p=c;for(let r=c+1;r<n;r++)if(Math.abs(A[r][c])>Math.abs(A[p][c]))p=r;[A[c],A[p]]=[A[p],A[c]];for(let r=0;r<n;r++){if(r===c)continue;const f=A[r][c]/A[c][c];for(let q=c;q<=n;q++)A[r][q]-=f*A[c][q]}}return A.map((r,i)=>r[n]/r[i])};
  const M=[fit(0),fit(1),fit(2)];const mod=(xx,yy,k)=>{const u=xx/W,v=yy/H,m=M[k];return m[0]+m[1]*u+m[2]*v+m[3]*u*u+m[4]*v*v+m[5]*u*v};
  const esBg=i=>{const xx=i%W,yy=(i/W)|0;let dmax=0;for(let k=0;k<3;k++)dmax=Math.max(dmax,Math.abs(a[i*4+k]-mod(xx,yy,k)));return dmax<=tol};
  const bg=new Uint8Array(W*H),st=[];const sem=i=>{if(!bg[i]&&esBg(i)){bg[i]=1;st.push(i)}};for(let i=0;i<W;i++){sem(i);sem((H-1)*W+i)}for(let j=0;j<H;j++){sem(j*W);sem(j*W+W-1)}
  while(st.length){const i=st.pop();const xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0&&!bg[j]&&esBg(j)){bg[j]=1;st.push(j)}}
  // segunda pasada: la sombra original (gris, suave, sin saltos) se come desde el fondo hasta topar con el borde del objeto
  const dif=(i,j)=>Math.max(Math.abs(a[i*4]-a[j*4]),Math.abs(a[i*4+1]-a[j*4+1]),Math.abs(a[i*4+2]-a[j*4+2]));
  const gris=j=>{const R=a[j*4],G=a[j*4+1],B=a[j*4+2];return Math.max(R,G,B)-Math.min(R,G,B)<16&&(R+G+B)/3>(window.GRISMIN||(window.SUAVE?150:165))};
  const SUAVE=+(window.SUAVE||0);const liso=j=>{if(!SUAVE)return true;const xx=j%W,yy=(j/W)|0;if(xx<2||yy<2||xx>W-3||yy>H-3)return true;for(const k of [j-2,j+2,j-2*W,j+2*W,j-2*W-2,j-2*W+2,j+2*W-2,j+2*W+2])if(dif(j,k)>SUAVE)return false;return true};
  const PASO=+(window.PASO||(SUAVE?6:4));
  for(let i=0;i<W*H;i++)if(bg[i])st.push(i);
  while(st.length){const i=st.pop();const xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0&&!bg[j]&&gris(j)&&dif(i,j)<=PASO&&liso(j)){bg[j]=1;st.push(j)}}
  // erosión: anillo claro y sin color pegado al objeto (resto de sombra o de reflejo del fondo)
  for(let it=0;it<(+window.ERODE||0);it++){const q=[];for(let i=0;i<W*H;i++){if(bg[i])continue;const xx=i%W,yy=(i/W)|0;const v=(xx>0&&bg[i-1])||(xx<W-1&&bg[i+1])||(yy>0&&bg[i-W])||(yy<H-1&&bg[i+W]);if(!v)continue;const R=a[i*4],G=a[i*4+1],B=a[i*4+2];if(Math.max(R,G,B)-Math.min(R,G,B)<14&&(R+G+B)/3>=(+window.EROL||215)&&liso(i))q.push(i)}for(const i of q)bg[i]=1}
  // limpieza de dientes: píxel claro y sin color con muchos vecinos de fondo -> fondo; luego borde difuminado
  for(let it=0;it<(+window.LIMPIA||0);it++){const q=[];for(let i=0;i<W*H;i++){if(bg[i])continue;const xx=i%W,yy=(i/W)|0;if(xx<1||yy<1||xx>W-2||yy>H-2)continue;let n=0;for(const k of [i-1,i+1,i-W,i+W,i-W-1,i-W+1,i+W-1,i+W+1])n+=bg[k];if(n<3)continue;const R=a[i*4],G=a[i*4+1],B=a[i*4+2];if(Math.max(R,G,B)-Math.min(R,G,B)<18&&(R+G+B)/3>=170)q.push(i)}for(const i of q)bg[i]=1}
  // huecos cerrados (asas de una bandeja): manchas grandes del color del fondo que no tocan el borde
  const esHueco=j=>{const R=a[j*4],G=a[j*4+1],B=a[j*4+2];return Math.max(R,G,B)-Math.min(R,G,B)<14&&(R+G+B)/3>=(window.HUECOL||222)};
  if(+(window.HUECOS||0)>0){const vis=new Uint8Array(W*H);for(let s0=0;s0<W*H;s0++){if(bg[s0]||vis[s0]||!esHueco(s0))continue;const comp=[s0];vis[s0]=1;for(let k=0;k<comp.length;k++){const i=comp[k],xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0&&!bg[j]&&!vis[j]&&esHueco(j)){vis[j]=1;comp.push(j)}}
   let cx=0;for(const i of comp)cx+=i%W;cx/=comp.length;const HX=+(window.HUECOX||1);if(comp.length>=window.HUECOS&&comp.length<W*H*.03&&(cx<W*HX||cx>W*(1-HX))){for(const i of comp)bg[i]=1;const st2=comp.slice();while(st2.length){const i=st2.pop();const xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0&&!bg[j]&&gris(j)&&dif(i,j)<=4){bg[j]=1;st2.push(j)}}}}}
  const ctaHecho=new Uint8Array(W*H);
  // «color a alfa» en la franja del borde: lo que se parece al fondo se vuelve transparente en la misma medida
  // (el resto de sombra o de reflejo desaparece o queda como sombra suave de verdad; el objeto conserva su aspecto)
  const CTA=+window.CTA||0;let distB=null;if(CTA){distB=new Int16Array(W*H).fill(-1);let q=[];for(let i=0;i<W*H;i++)if(bg[i]){distB[i]=0;q.push(i)}
   for(let dd=1;dd<=CTA&&q.length;dd++){const nq=[];for(const i of q){const xx=i%W,yy=(i/W)|0;for(const j of [xx>0?i-1:-1,xx<W-1?i+1:-1,yy>0?i-W:-1,yy<H-1?i+W:-1])if(j>=0&&distB[j]<0){distB[j]=dd;nq.push(j)}}q=nq}
   const SATC=+window.SATC||20;
   for(let i=0;i<W*H;i++){if(bg[i]||distB[i]<1)continue;const R=a[i*4],G=a[i*4+1],B=a[i*4+2];if(Math.max(R,G,B)-Math.min(R,G,B)>=SATC)continue;const xx=i%W,yy=(i/W)|0;
    let al=0;const bgc=[0,0,0];for(let k=0;k<3;k++){const m=Math.min(254,Math.max(1,mod(xx,yy,k)));bgc[k]=m;const c=a[i*4+k];const ak=c<m?(m-c)/m:(c-m)/(255-m);if(ak>al)al=ak}
    al=Math.min(1,al*(+window.CTAK||1.6));if(al>=.999)continue;
    for(let k=0;k<3;k++){const c=bgc[k]+(a[i*4+k]-bgc[k])/Math.max(al,.01);a[i*4+k]=Math.max(0,Math.min(255,c))}a[i*4+3]=Math.round(al*255);ctaHecho[i]=1}}
  for(let i=0;i<W*H;i++){if(bg[i])a[i*4+3]=0;else{const xx=i%W,yy=(i/W)|0;const v=(xx>0&&bg[i-1])||(xx<W-1&&bg[i+1])||(yy>0&&bg[i-W])||(yy<H-1&&bg[i+W]);if(ctaHecho[i]){}else if(v)a[i*4+3]=window.LIMPIA?110:150;else if(window.LIMPIA&&xx>1&&yy>1&&xx<W-2&&yy<H-2&&(bg[i-2]||bg[i+2]||bg[i-2*W]||bg[i+2*W]))a[i*4+3]=200;if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(yy<my)my=yy;if(yy>My)My=yy}}
  x.putImageData(d,0,0);
 }else if(modo==='crecer'){ // fondo con degradado: crece de vecino en vecino mientras el cambio de color sea pequeño
  const bg=new Uint8Array(W*H),del=umbral,lumMin=sat;const L=i=>a[i*4]+a[i*4+1]+a[i*4+2];
  const dif=(i,j)=>Math.max(Math.abs(a[i*4]-a[j*4]),Math.abs(a[i*4+1]-a[j*4+1]),Math.abs(a[i*4+2]-a[j*4+2]));
  const st=[];const sem=i=>{if(!bg[i]&&L(i)/3>=lumMin){bg[i]=1;st.push(i)}};for(let i=0;i<W;i++){sem(i);sem((H-1)*W+i)}for(let j=0;j<H;j++){sem(j*W);sem(j*W+W-1)}
  while(st.length){const i=st.pop();const xx=i%W,yy=(i/W)|0;const vs=[];if(xx>0)vs.push(i-1);if(xx<W-1)vs.push(i+1);if(yy>0)vs.push(i-W);if(yy<H-1)vs.push(i+W);
   for(const j of vs){if(!bg[j]&&dif(i,j)<=del&&L(j)/3>=lumMin){bg[j]=1;st.push(j)}}}
  // borde suave: los píxeles del objeto que tocan el fondo, medio transparentes
  for(let i=0;i<W*H;i++){if(bg[i])a[i*4+3]=0;else{const xx=i%W,yy=(i/W)|0;const v=(xx>0&&bg[i-1])||(xx<W-1&&bg[i+1])||(yy>0&&bg[i-W])||(yy<H-1&&bg[i+W]);if(v)a[i*4+3]=140;if(xx<mx)mx=xx;if(xx>Mx)Mx=xx;if(yy<my)my=yy;if(yy>My)My=yy}}
  x.putImageData(d,0,0);
 }else{ // silueta: fondo claro conectado con el borde -> transparente
  const bg=new Uint8Array(W*H),isBg=i=>{const R=a[i*4],G=a[i*4+1],B=a[i*4+2];return Math.min(R,G,B)>=umbral&&Math.max(R,G,B)-Math.min(R,G,B)<=sat};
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
 return {url:T.toDataURL('image/webp',.92),orig:[W,H],obj:[cw,ch],esc:s}},[data,modo,ocupa,umbral,sat]);
const f='teselas.json';const all=fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{};all[clave]=r.url;fs.writeFileSync(f,JSON.stringify(all));
console.log(clave,'original',r.orig.join('x'),'objeto',r.obj.join('x'),'ampliación x'+r.esc.toFixed(2),Math.round(r.url.length/1024)+'KB');await b.close()})();
