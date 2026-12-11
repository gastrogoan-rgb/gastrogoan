const {chromium}=require('playwright');const fs=require('fs');const W2='../web2/';
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto('about:blank');
const alfa=JSON.parse(fs.readFileSync(W2+'objetos-alfa.json','utf8'));const pz=JSON.parse(fs.readFileSync(W2+'piezas3d.json','utf8'));
const app='data:image/png;base64,'+fs.readFileSync('../app-home.png').toString('base64');
const r=await p.evaluate(async([app,marco])=>{const load=async u=>{const i=new Image();i.src=u;await i.decode();return i};
 const a=await load(app);const c=document.createElement('canvas');c.width=1280;c.height=800;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(a,0,0,1280,800);const bg=x.getImageData(120,40,1,1).data;x.fillStyle='rgb('+bg[0]+','+bg[1]+','+bg[2]+')';x.fillRect(132,6,166,76);x.strokeStyle='#cfd8d0';x.lineWidth=2;x.beginPath();x.roundRect(146,22,152,32,6);x.stroke();x.fillStyle='#4A5D4E';x.beginPath();x.arc(162,38,5,0,6.3);x.fill();x.font='15px monospace';x.fillText('Nube conectada',174,43);const appUrl=c.toDataURL('image/webp',.86);
 // retrato: buscar dentro del marco el rectángulo de la foto (zona no crema)
 const m=await load(marco);const W=m.naturalWidth,H=m.naturalHeight;const d=document.createElement('canvas');d.width=W;d.height=H;const dx=d.getContext('2d');dx.drawImage(m,0,0);const px=dx.getImageData(0,0,W,H).data;
 const crema=(i)=>{const r=px[i],g=px[i+1],b=px[i+2];return r>200&&g>190&&b>170&&Math.abs(r-g)<22&&px[i+3]>200};
 // filas/columnas centrales con < 40% crema dentro del 20-80%
 let x0=W,x1=0,y0=H,y1=0;for(let y=Math.round(H*.08);y<H*.95;y++)for(let xx=Math.round(W*.12);xx<W*.88;xx++){const i=(y*W+xx)*4;if(!crema(i)&&px[i+3]>200){const lum=(px[i]+px[i+1]+px[i+2])/3;if(lum<235){}}}
 // aproximación robusta: recorrer la diagonal central buscando transición crema->foto
 const row=Math.round(H*.45);let L=0,R=W-1;for(let xx=Math.round(W*.1);xx<W/2;xx++){if(crema((row*W+xx)*4)){L=xx}else if(L)break}
 for(let xx=Math.round(W*.9);xx>W/2;xx--){if(crema((row*W+xx)*4)){R=xx}else if(R<W-1)break}
 const col=Math.round(W*.5);let T=0,B=H-1;for(let y=Math.round(H*.05);y<H/2;y++){if(crema((y*W+col)*4)){T=y}else if(T)break}
 for(let y=Math.round(H*.95);y>H/2;y--){if(crema((y*W+col)*4)){B=y}else if(B<H-1)break}
 const e=document.createElement('canvas');const cw=R-L-4,ch=B-T-4;e.width=cw;e.height=ch;e.getContext('2d').drawImage(m,L+2,T+2,cw,ch,0,0,cw,ch);
 return {appUrl,retrato:e.toDataURL('image/webp',.92),box:[L,T,R,B,W,H]}},[app,alfa.marco.url]);
console.log(r.box,Math.round(r.appUrl.length/1024),Math.round(r.retrato.length/1024));
fs.writeFileSync('assets.json',JSON.stringify({app:r.appUrl,retrato:r.retrato,contornos:{icono:pz.icono,logoTexto:pz.logoTexto,logoPunto:pz.logoPunto}}));
await p.setContent('<img src="'+r.retrato+'" style="height:400px"><img src="'+r.appUrl+'" style="height:400px">');await p.setViewportSize({width:1100,height:420});await p.screenshot({path:'assets.png'});await b.close()})();
