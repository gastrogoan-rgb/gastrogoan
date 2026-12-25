/* ══ EL PASE ══ La asesoría, contada como un pase de cocina (idea del dueño, 24/12). Es el apartado más importante de la web.
   1 QUÉ ES Y PARA QUIÉN · pase1.js     2 EL CAMBIO EN 30 DÍAS · pase2.js     3 LAS ÁREAS, EN CARTAS · pase3.js     4 LAS SEIS FASES · pase4.js
   5 LA VENTA · pase5.js (lo que gana y la garantía); la cuenta sale de la impresora aquí.
   Este fichero lleva lo común: medidas, imprenta de tiquets, papeles y fotos en 3D (WebGL propio), cámara y guion.
   El método sale del ajedrez de Kosno, pero aquí se cuenta como un restaurante. Fotos: ChatGPT, del dueño (fotos-herramientas/).
   ⚠️ Precio, mantenimiento y app: en pase-textos.mjs. La garantía es una PROPUESTA pendiente de que el dueño la confirme. */
const pa=$('pa'),paL=pa.firstElementChild,paG=$('paG'),paS=$('paS'),paN=$('paN'),paB=$('paB'),paA=$('paA'),paNo=$('paNo'),paF=$('paF'),paFh=$('paFh'),paFp=$('paFp'),paFb=$('paFb'),paFd=$('paFd'),paFm=$('paFm'),
 /* etapa 1  */ KA=1.80,KB=KA+1.62,KC=KB+3.06,KD=KC+2.16,KE=KD+2.78,KF=KE+2.26,
 /* etapa 2  */ KG=KF+1.98,KH=KG+1.40,KI=KH+.98,KJ=KI+2.40,KT=KJ+1.02,
/* etapa 3  */ CA=KT-.02,CB=CA+.42,CP=.58,CC=CB+1.05,CD=CC+1.12,CE=CD+8*CP+.12,CF=CE+1.62,CG=CF+1.0+3*CP+.34,
 /* fases    */ HA=CG+1.42,HB=HA+.98,HC=HB+2.95,HD=HC+3.0,HE=HD+2.95,HF=HE+2.60,HG=HF+2.75,JA=HG+2.95,JB=JA+2.02,JC=JB+1.98,F11=JC+2.06,PZ=F11+4.0;
/* ── textos: en pase-textos.mjs, en los tres idiomas ── */
const PA_I={{PA_TXT}},PA_C=PA_I.C,PA_K=PA_I.K,PA_NOTA=PA_I.nota,PA_P=PA_I.P,PA_V=PA_I.V;
/* desde · hasta · sitio (l al lado · b abajo · a arriba): los títulos de las fases */
const PA_T=[[HA+.36,HB-.06,'b'],[HB+.14,HC-.12,'b'],[HC+.30,HD-.12,'l'],[HD+.30,HE-.12,'a'],[HE+.30,HF-.12,'l'],[HF+.30,HG-.12,'l'],[HG+.44,JA-.14,'b']].map(([a,b,z],i)=>{const [t,p,f]=PA_I.T[i];return[t,p,a,b,z,f]});
/* ── piezas de la página ── */
const paH=t=>{let n=0;return t.split(' ').map(p=>{if(p[0]==='*')n=1;const g=n;if(p.endsWith('*'))n=0;let x=p.replace(/\*/g,''),f='';if(/[^.]\.$/.test(x)&&g){x=x.slice(0,-1);f='<i class="pto"></i>'}return g?`<b>${x}${f}</b>`:x}).join(' ')};
const paUno=(p,c,h)=>{const e=document.createElement('div');e.className='pa-t '+c;e.innerHTML=h;p.append(e);return e};
const paVa=PA_V.map(([t,l],i)=>paUno(i?paB:paN,'va',`<h4>${t}<i class="pto"></i></h4><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`));
paS.innerHTML=PA_T.map(t=>`<div class="pa-g ${t[4]}"><em>${t[5]}</em><h3 aria-label="${t[0].replace(/\*|§ /g,'')}"></h3><p>${t[1]}</p></div>`).join('');
const paGs=[...paS.children].map((e,i)=>({e,m:e.children[0],h:e.children[1],p:e.children[2],t:PA_T[i]}));
{const f=PA_I.F;paF.firstElementChild.innerHTML=`<img alt="">${f.e}`;paFh.innerHTML=paH(f.h);paFp.textContent=f.p;paFb.innerHTML=document.querySelector('#wa a[href*="wa.me"] svg').outerHTML+`<span>${f.b}</span>`;paFd.textContent=f.d;paFm.textContent=f.m}
{const w=document.querySelector('#wa a[href*="wa.me"]').href.split('?')[0]+'?text=';paFb.href=w+encodeURIComponent(PA_I.F.wb);paFd.href=w+encodeURIComponent(PA_I.F.wd)}
let paV=0,paO=1,paPo=0,paM=null,paTe=0,paSel=-1,paSv=0,paDt=0;const paQ={},paR={x:0,y:0,sx:0,sy:0};
/* ── fotos ── */
const PA_F={acero:'{{PA_ACERO}}',plato0:'{{PA_PLATO0}}',plato1:'{{PA_PLATO1}}',plato2:'{{PA_PLATO2}}',/* los del dueño: 3-4 huevos rotos · 5-6 pescado · 7 tostada · 8 tarta */plato3:'{{PA_PLATO3}}',plato4:'{{PA_PLATO4}}',plato5:'{{PA_PLATO5}}',plato6:'{{PA_PLATO6}}',plato7:'{{PA_PLATO7}}',plato8:'{{PA_PLATO8}}',mesa7:'{{PA_MESA7}}',llamada:'{{PA_LLAMADA}}',marcos:'{{PA_MARCOS}}',mesaA:'{{PA_MESAA}}',mesaB:'{{PA_MESAB}}',mesaM:'{{PA_MESAM}}',mesaS:'{{PA_MESAS_F}}'},paFo={};
const paCarga=()=>{if(paFo.acero)return;paA.src='{{PA_PINZAS}}';p1Im.src=PA_F.plato1;p1P.firstChild.src=PA_F.plato3;p1P.lastChild.src=PA_F.plato4;p1Yo.src=PA_F.marcos;paF.querySelector('img').src=PA_F.llamada;p1Ho.firstChild.src='{{PA_CAMARERO}}';p1Pl.forEach((e,i)=>{e.firstChild.src=PA_F.plato0;e.lastChild.src=PA_F['plato'+[4,6,2][i]]});for(const[c,f]of[['.pl',PA_F.plato0],['.te','{{PA_TENEDOR}}'],['.cu','{{PA_CUCHILLO}}'],['.mo','{{PA_MONEDA}}']])[p1Rl,p5B,p5T].forEach(r=>r.querySelectorAll(c).forEach(e=>e.src=f));p5T.querySelector('.p2').src=PA_F.plato8;for(const k in PA_F){const i=paFo[k]={ar:1},va=(c,w,h)=>{i.ar=h/w;i.w=w;i.h=h;i.c=c},pl=()=>{const m=new Image();m.onload=()=>va(m,m.naturalWidth,m.naturalHeight);m.src=PA_F[k]};
 /* se descomprime fuera del hilo principal: si no, cada foto es un tirón */if(self.createImageBitmap)fetch(PA_F[k]).then(r=>{if(!r.ok)throw 0;return r.blob()}).then(b=>createImageBitmap(b,{premultiplyAlpha:'premultiply'})).then(b=>va(b,b.width,b.height)).catch(pl);else pl()}};
/* ── imprimir tiquets: cada uno es un lienzo ── */
let paGr;const paRu=()=>{if(paGr)return paGr;const c=paGr=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=Math.random()*255;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=10}g.putImageData(d,0,0);return c};
function paImp(id,ls,o={}){const co=o.co||27,TW=o.tw||640,mx=o.mx||44,fs=o.fs||(TW-2*mx)/co/.6,lh=fs*1.46,K=o.k||1,neg=o.neg;let y=o.my==null?mx+4:o.my;const ops=[];
 for(const l of ls){if(typeof l==='number'){y+=lh*l;continue}if(l==='-'){ops.push(['-',y+lh*.50]);y+=lh;continue}const [t,d,q={}]=l,s=q.s||1;y+=lh*(s>1?s*.98:1);ops.push([t,y-lh*.38*s*.9,d,q,s])}
 const Hh=o.h||y+mx*.8,c=document.createElement('canvas');c.width=Math.round(TW*K);c.height=Math.round(Hh*K);const x=c.getContext('2d');x.scale(K,K);x.fillStyle=neg?'#1b1c1d':'#f8f7f3';x.fillRect(0,0,TW,Hh);x.fillStyle=x.createPattern(paRu(),'repeat');x.fillRect(0,0,TW,Hh);
 x.fillStyle=neg?'#f4f3ef':'#1d1f22';x.textBaseline='alphabetic';
 for(const p of ops){if(p[0]==='-'){x.globalAlpha=.85;for(let i=mx;i<TW-mx-4;i+=14)x.fillRect(i,p[1],8,2.4);x.globalAlpha=1;continue}const [t,yy,d,q,s]=p;x.font=`${q.b?500:400} ${fs*s}px TQ`;if(q.b){x.lineWidth=fs*s*.035;x.strokeStyle=x.fillStyle}const w=x.measureText(t).width,xx=q.c?(TW-w)/2:mx;x.fillText(t,xx,yy);if(q.b)x.strokeText(t,xx,yy);if(d){const a=x.measureText(d).width;x.fillText(d,TW-mx-a,yy);if(q.b)x.strokeText(d,TW-mx-a,yy)}}
 /* cabezal térmico: alguna columna imprime flojo */if(!neg)for(let i=0;i<16;i++){x.globalAlpha=.07+.16*azar(i+3);x.fillStyle='#f8f7f3';x.fillRect(azar(i*5+1)*TW,0,1+azar(i)*2.4,Hh)}x.globalAlpha=1;
 /* corte en diente de sierra */if(!o.liso){x.globalCompositeOperation='destination-out';const z=TW/(o.di||40);for(const[a,b]of[[0,1],[Hh,-1]]){x.beginPath();for(let i=0;i*z<=TW+z;i++){x.moveTo(i*z-z/2,a);x.lineTo(i*z,a+b*z*.55);x.lineTo(i*z+z/2,a)}x.fill()}x.globalCompositeOperation='source-over'}
 const T=paQ[id]=paQ[id]||{};if(T.tx&&paW)paW.deleteTexture(T.tx);Object.assign(T,{c,x,ar:Hh/TW,TW,Hh,K,tx:null,n:-1,ba:null,neg});return T}
/* escribe a mano encima (rotulador verde), trazo a trazo. L: ['ok'|texto, x, y, cuerpo, giro] en medidas del tiquet */
function paMano(T,L,n){if(T.n===n)return;T.n=n;if(!T.ba){T.ba=document.createElement('canvas');T.ba.width=T.c.width;T.ba.height=T.c.height;T.ba.getContext('2d').drawImage(T.c,0,0)}const x=T.x;x.save();x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='copy';x.drawImage(T.ba,0,0);x.restore();x.fillStyle=x.strokeStyle='#2f6e4a';let k=n;
 for(const [t,a,b,f,r] of L){if(k<=0)break;x.save();x.translate(a,b);if(t==='circ'){const q=Math.min(1,k/10);x.lineWidth=f*.09;x.lineCap='round';x.beginPath();for(let i=0;i<=26*q;i++){const g=-1.9+i/26*6.9,w=f*(1+.05*Math.sin(g*2+1)-i*.002);x[i?'lineTo':'moveTo'](Math.cos(g)*w,Math.sin(g)*w*.86)}x.stroke();k-=12}else if(t==='ok'){const q=Math.min(1,k/8);x.lineWidth=f*.13;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(0,0);const p1=Math.min(1,q*2.6),p2=Math.max(0,(q-.385)/.615);x.lineTo(f*.32*p1,f*.36*p1);if(p2>0)x.lineTo(f*(.32+.72*p2),f*(.36-1.08*p2));x.stroke();k-=8}else{x.rotate(r||0);x.font=f+'px MANO';x.fillText(t.toUpperCase().slice(0,Math.floor(k)),0,0);k-=t.length+6}x.restore()}T.re=true}
/* ── 3D: todo se mide en píxeles de pantalla, con una cámara encima ── */
let paW=null,paPr,paU={},paBu,paX=[],paLe=16,paCa=2;
function paCrea(){paW=paG.getContext('webgl2',{alpha:false,antialias:true});const g=paW;if(!g)return;const s=(t,c)=>{const o=g.createShader(t);g.shaderSource(o,c);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o};paPr=g.createProgram();
 g.attachShader(paPr,s(g.VERTEX_SHADER,`attribute vec3 aP,aN;attribute vec2 aU;uniform vec4 uC,uV;varying vec2 vU,vP;varying vec3 vN;void main(){float w=1.-aP.z/uC.w;vec2 q=(aP.xy-uC.xy)*uC.z;gl_Position=vec4(q.x*2./uV.x,-q.y*2./uV.y,0.,w);vU=aU;vP=aP.xy;vN=aN;}`));
 g.attachShader(paPr,s(g.FRAGMENT_SHADER,`precision highp float;varying vec2 vU,vP;varying vec3 vN;uniform sampler2D uT,uS,uR;uniform float uP[8],uC2;uniform float uM,uA,uE,uQ,uW;uniform vec4 uV,uB,uZ;uniform vec2 uL;
 float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
 /* lámparas: una por parada; al viajar, la luz se queda atrás y llega otra */
 float la(vec2 p,float a){float s=0.;for(float k=-1.;k<2.;k+=1.){float x=mod(p.x-uV.z+uV.w*.5,uV.w)-uV.w*.5+k*uV.w;s+=exp(-(x*x)/(a*a));}return s;}
 void main(){float R=min(uV.y,uV.x*1.5);
 if(uM>10.5){/* el tapete: fieltro verde, con su borde ondulado mientras cae */float q=(vU.x*2.-1.)*1.6,e=uL.x-uL.y*q*q+sin(vU.x*24.)*uL.y*.12;if(vP.y>e)discard;float f=texture2D(uT,vP/256.).r*1.15,l=exp(-dot((vP-vec2(uC2,-R*.05))/vec2(R*1.05,R*.74),(vP-vec2(uC2,-R*.05))/vec2(R*1.05,R*.74)));vec3 c=vec3(.165,.240,.192)*(.80+.34*f)*(.50+1.05*l)+vec3(.045,.040,.018)*l;c*=1.-.45*smoothstep(e-R*.16,e,vP.y)*step(.5,uL.y);float a=smoothstep(0.,.10,vU.x)*smoothstep(0.,.10,1.-vU.x);gl_FragColor=vec4(c*a,uL.y>.5?1.:a+(1.-a));return;}
 if(uM>9.5){/* un recorte, con la luz de la mesa */vec4 c=texture2D(uT,vU);gl_FragColor=vec4(c.rgb*uB.rgb,c.a)*uA;return;}
 if(uM>8.5){/* la misma mesa, dos fotos: cada trozo cambia cuando se va lo suyo */vec2 q=vec2(clamp(vU.x,.004,.996),vU.y);vec3 a=texture2D(uR,vec2(q.x/3.,q.y)).rgb,b=texture2D(uR,vec2((q.x+1.)/3.,q.y)).rgb,d=texture2D(uR,vec2((q.x+2.)/3.,q.y)).rgb;float k=(a.r*uP[0]+a.g*uP[1]+a.b*uP[2]+b.r*uP[3]+b.g*uP[4]+b.b*uP[5]+d.r*uP[6]+d.g*uP[7])/max(.01,a.r+a.g+a.b+b.r+b.g+b.b+d.r+d.g);vec2 e=smoothstep(vec2(0.),uL,vU)*smoothstep(vec2(0.),uL,1.-vU);gl_FragColor=vec4(mix(texture2D(uT,vU).rgb,texture2D(uS,vU).rgb,k)*uB.rgb*e.x*e.y,1.);return;}
 if(uM>7.5){/* oscuridad alrededor de una foto */vec2 a=smoothstep(vec2(0.),uL,vU)*smoothstep(vec2(0.),uL,1.-vU);gl_FragColor=vec4(0.,0.,0.,a.x*a.y*uA);return;}
 if(uM>6.5){/* foto entera, con los bordes en penumbra */vec2 a=smoothstep(vec2(0.),uL,vU)*smoothstep(vec2(0.),uL,1.-vU);vec3 c=texture2D(uT,vU).rgb;float l=mix(.05,1.,uE);c*=l;gl_FragColor=vec4(c*a.x*a.y,1.)*uA;return;}
 if(uM>5.5){/* sombra con la forma de una foto recortada */float a=0.;for(float i=0.;i<5.;i+=1.){vec2 o=vec2(cos(i*1.2566),sin(i*1.2566))*uZ.x;a+=texture2D(uT,vU+o,uZ.y).a;}gl_FragColor=vec4(0.,0.,0.,a*.2*uA);return;}
 if(uM>4.5){/* plato y manos: foto recortada; uQ pasa de una a otra a manchas */vec4 c=texture2D(uT,vU);if(uQ>0.){vec4 d=texture2D(uS,vU);float n=vn(vU*7.+3.)*.45+vn(vU*19.)*.15+length(vU-.5)*.80,m=smoothstep(uQ*1.25-.16,uQ*1.25,n);c=mix(d,c,m);}
  float br=la(vP,R*.75*uW);vec3 t=mix(vec3(.50,.47,.44),vec3(1.05,.99,.90),clamp(br*uE*1.15+.12,0.,1.));gl_FragColor=vec4(c.rgb*mix(t,vec3(uZ.w),step(.001,uZ.w)),c.a)*uA;return;}
 if(uM>3.5){/* carril de comandas */float y=vU.y,s=.26+.62*exp(-pow((y-.28)*5.2,2.))+.12*exp(-pow((y-.82)*9.,2.))-.20*smoothstep(.72,1.,y);s*=.84+.16*vn(vec2(vP.x*.004,y*30.));gl_FragColor=vec4(vec3(.66,.60,.53)*s*(.30+.95*la(vP,R*.8*uW)*uE),1.)*uA;return;}
 if(uM>2.5){/* sombra de un papel: más separada y más blanda donde el papel se levanta */vec2 q=vN.xy;float z=uZ.x+uB.z*exp(-max(0.,q.y-uL.y*uZ.x+uB.y)/uZ.y)+uB.w*exp(-max(0.,uB.y-q.y+uL.y*uZ.x)/uZ.y);vec2 p=q-uL*z,d=abs(p)-uB.xy;float sd=length(max(d,0.))+min(max(d.x,d.y),0.),so=3.+z*.95,a=(1.-smoothstep(-so*.75,so,sd))*uA*.66/(1.+z*.010);gl_FragColor=vec4(0.,0.,0.,a);return;}
 if(uM>1.5){/* acero: la foto da los arañazos y la luz se la ponemos nosotros */float d=texture2D(uT,vU).r/.44;float y=vP.y/uV.y,al=1.5*exp(-pow((y+.58)/.30,2.))+.7*exp(-pow((y-.62)/.30,2.))+.55,br=la(vP,R*.62*uW),es=la(vP,R*.17*uW);
  vec3 c=vec3(.088,.077,.066)*pow(d,1.5);c+=vec3(1.,.72,.44)*br*.105*pow(d,1.9)*(.55+.45*al)*uE;c+=vec3(1.,.80,.54)*es*.20*pow(d,2.6)*al*uE;gl_FragColor=vec4(c,1.);return;}
 vec3 L=normalize(vec3(-.42,-.52,.80)),n=normalize(vN);float back=uM;n=back>.5?-n:n;float l=max(dot(n,L),0.);vec4 t=texture2D(uT,vU);if(back>.5&&uQ>.5)t=texture2D(uS,vec2(1.-vU.x,vU.y));else if(back>.5)t=vec4(uZ.w>.5?vec3(.13):vec3(.90,.895,.87),1.)*t.a;
 float br=la(vP,R*.95*uW)*uE;vec3 c=t.rgb*(.34+.82*l)*mix(vec3(.52,.49,.46),vec3(1.05,1.005,.94),clamp(br*1.2+uZ.z,0.,1.));c=min(c,vec3(1.,.985,.945)*(.90+.10*l));gl_FragColor=vec4(c,t.a)*uA;}`));
 g.linkProgram(paPr);g.useProgram(paPr);for(const k of['uC','uV','uT','uS','uM','uA','uE','uQ','uW','uB','uZ','uL','uR','uP','uC2'])paU[k]=g.getUniformLocation(paPr,k);g.uniform1i(paU.uS,1);g.uniform1i(paU.uR,2);paBu=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,paBu);['aP','aN','aU'].forEach((n,i)=>{const a=g.getAttribLocation(paPr,n);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,i<2?3:2,g.FLOAT,false,32,i*12)});g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.disable(g.DEPTH_TEST)}
/* enlaza la textura de un tiquet o de una foto (la crea si hace falta) */
const paTex=(T,un=0,esp=false)=>{const g=paW;g.activeTexture(g.TEXTURE0+un);if(T.tx&&!T.re){g.bindTexture(g.TEXTURE_2D,T.tx);return}if(!T.tx){T.tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,T.tx);const w=esp?g.MIRRORED_REPEAT:g.CLAMP_TO_EDGE;for(const[a,b]of[[g.TEXTURE_WRAP_S,w],[g.TEXTURE_WRAP_T,w],[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameterf(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4)}else g.bindTexture(g.TEXTURE_2D,T.tx);
 g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,T.c);g.generateMipmap(g.TEXTURE_2D);T.re=false};
const paVe=(a,b,c,d,na,nb,ua,ub,uc,ud)=>{for(const[p,n,u]of[[a,na,ua],[b,na,ub],[c,nb,uc],[a,na,ua],[c,nb,uc],[d,nb,ud]])paX.push(p[0],p[1],p[2],n[0],n[1],n[2],u[0],u[1])};
const paSu=()=>{const g=paW,n=paX.length/8;g.bufferData(g.ARRAY_BUFFER,new Float32Array(paX),g.DYNAMIC_DRAW);paX=[];return n},paTr=()=>{const n=paSu();paW.drawArrays(paW.TRIANGLES,0,n)};
/* un rectángulo girado; en la normal van sus medidas propias (las usa la sombra) */
function paCu(cx,cy,hw,hh,r=0,z=0,m=[0,0,0,0],e=[0,0,1,1]){const c=Math.cos(r),s=Math.sin(r),P=[[-hw-m[0],-hh-m[1]],[hw+m[2],-hh-m[1]],[hw+m[2],hh+m[3]],[-hw-m[0],hh+m[3]]],V=P.map(q=>[cx+q[0]*c-q[1]*s,cy+q[0]*s+q[1]*c,z]),U=[[e[0],e[1]],[e[2],e[1]],[e[2],e[3]],[e[0],e[3]]];for(const i of[0,1,2,0,2,3])paX.push(...V[i],P[i][0],P[i][1],1,...U[i])}
const PA0={x:0,y:0,s:1,r:0,z:0,rx:0,ry:0,ct:.25,cb:.55,on:0,al:1};
/* un papel: perfil de verdad (el ángulo se acumula hacia las puntas), girado, levantado y con su sombra */
function paPapel(T,w,p,claro=.12){const g=paW,s=p.s,h=w*T.ar,N=T.N||20,la=Math.min(h*.30,w*.30),P=[];let y=0,z=0;for(let i=0;i<=N;i++){const v=i/N*h,th=-p.ct*Math.exp(-v/la)+p.cb*Math.exp(-(h-v)/la)+p.on*Math.sin(v/h*7.2-paTe*7)*Math.sin(Math.PI*v/h);P.push([y,z,th,i/N]);y+=Math.cos(th)*h/N;z+=Math.sin(th)*h/N}const y0=(P[0][0]+P[N][0])/2,z0=Math.min(...P.map(q=>q[1])),zt=P[0][1]-z0,zb=P[N][1]-z0;
 const cr=Math.cos(p.r),sr=Math.sin(p.r),cx=Math.cos(p.rx),sx=Math.sin(p.rx),cy=Math.cos(p.ry),sy=Math.sin(p.ry),gi=(X,Y,Z)=>{const a=Y*cx-Z*sx,b=Y*sx+Z*cx,c=X*cy+b*sy,d=-X*sy+b*cy;return[c*cr-a*sr,c*sr+a*cr,d]};
 if(!T.plano){/* sombra */const ri=(T.ri||0)*w*s,hw=Math.max(1,w/2*s*Math.abs(cy)+.5-ri),hh=Math.max(1,(P[N][0]-P[0][0])/2*s*Math.abs(cx)+.5-ri),zz=p.z+Math.abs(sx)*h*s*.25,mg=26+Math.max(zt,zb)*s*1.7+zz*1.7,lx=.52,ly=.66;g.uniform1f(paU.uM,3);g.uniform1f(paU.uA,p.al);g.uniform4f(paU.uB,hw,hh,zt*s,zb*s);g.uniform4f(paU.uZ,zz,la*s*.6,0,0);g.uniform2f(paU.uL,lx*cr+ly*sr,-lx*sr+ly*cr);paCu(p.x,p.y,hw,hh,p.r,0,[mg,mg,mg,mg]);paTr()}
 /* papel: primero lo que mira hacia arriba y luego lo que se ha enrollado */if(T.dorso)paTex(paQ[T.dorso],1);paTex(T);g.uniform4f(paU.uZ,0,0,claro,T.neg?1:0);let a=null;for(const q of P){const Y=(q[0]-y0)*s,Z=(q[1]-z0)*s,L=gi(-w/2*s,Y,Z),R=gi(w/2*s,Y,Z),n=gi(0,-Math.sin(q[2]),Math.cos(q[2]));for(const e of[L,R]){e[0]+=p.x;e[1]+=p.y;e[2]+=p.z}const b=[L,R,n,q[3]];if(a)paVe(a[0],a[1],b[1],b[0],a[2],b[2],[0,a[3]],[1,a[3]],[1,b[3]],[0,b[3]]);a=b}const n=paSu();
 g.enable(g.CULL_FACE);g.cullFace(g.FRONT);g.uniform1f(paU.uM,0);g.drawArrays(g.TRIANGLES,0,n);if(p.cb>1.3||p.ct>1.3||cx*cy<.25||p.on>.4){g.cullFace(g.BACK);g.uniform1f(paU.uM,1);g.uniform1f(paU.uQ,T.dorso?1:0);g.drawArrays(g.TRIANGLES,0,n);g.uniform1f(paU.uQ,0)}g.disable(g.CULL_FACE)}
/* una foto recortada con su sombra. q: mezcla con b */
function paFoto(A,cx,cy,w,p,B,q,luz=0){if(!A.c||B&&!B.c)return;const g=paW,hw=w/2*p.s,hh=hw*A.ar*(p.sy||1);paTex(A);if(B)paTex(B,1);g.uniform1f(paU.uM,6);g.uniform1f(paU.uA,p.so*p.al);const d=p.z*.55+7*p.s;g.uniform4f(paU.uZ,.004+p.z*.00006,Math.min(6.5,2.6+p.z*.02),0,0);paCu(cx+d*.62,cy+d,hw,hh,p.r,0);paTr();
 g.uniform1f(paU.uM,5);g.uniform1f(paU.uA,p.al);g.uniform1f(paU.uQ,B?Math.max(q,.0001):0);g.uniform4f(paU.uZ,0,0,0,luz);paCu(cx,cy,hw,hh,p.r,p.z);paTr();g.uniform1f(paU.uQ,0)}
/* ── fotogramas clave ── */
const paEa={s:x=>sua(x),o:x=>oq(x),i:x=>x*x,l:x=>x};
const paKf=(K,u)=>{let a=K[0];if(u<=a[0])return{...a[1]};for(let i=1;i<K.length;i++){const b=K[i];if(u<b[0]){const t=paEa[b[2]||'s'](lim((u-a[0])/(b[0]-a[0]))),o={};for(const k in b[1])o[k]=mix(a[1][k],b[1][k],t);return o}a=b}return{...a[1]}};
const paKk=(...l)=>{let p={...PA0};return l.map(([u,q,e])=>[u,p={...p,...q},e])};
/* llega desde fuera de la pantalla, volando, y se posa */
const paCae=(u,x,y,r=0,o={})=>[[u-.55,{x:x+W*.10,y:y-H*1.05,z:H*.42,r:r+.7,rx:-.55,on:.30,cb:.9}],[u,{x,y,z:0,r,rx:0,on:0,cb:.75,...o},'s'],[u+.16,{cb:.5,...o},'o']];
/* reparte un título en líneas, lo más grande que quepa */
function paArma(p,t,an,al,f,min){let n=0;const W1=t.split(' '),br=[],W0=W1.filter((q,i)=>{if(q!=='|')return true;br.push(i-br.length);return false}),jn=a=>a.map((q,i)=>(br.includes(i)?'<br>':'')+q).join(' '),w=W0.map((q,i)=>{if(q[0]==='*')n=1;const g=n;if(q.endsWith('*'))n=0;let x=q.replace(/\*/g,'');if(i===W0.length-1&&/[^.]\.$/.test(x))x=x.slice(0,-1)+'<i class="pto"></i>';return`<span${g?' class="g"':''}>${x}</span>`});p.style.width=an+'px';p.innerHTML=jn(w);for(let i=0;i<44;i++){p.style.fontSize=f+'px';if((p.offsetHeight<=al&&p.scrollWidth<=an+1)||f<=min)break;f*=.96}
 const s=p.querySelectorAll(':scope>span'),L=[];s.forEach((e,i)=>{if(!i||e.offsetTop>s[i-1].offsetTop+f*.4)L.push([]);L[L.length-1].push(w[i])});p.innerHTML=L.map(l=>`<span class="ml"><span>${l.join(' ')}</span></span>`).join('');p._l=[...p.querySelectorAll('.ml>span')];p._e=-1;return f}
/* baja el cuerpo hasta que el bloque quepa */
const paCabe=(es,f,al,min=15)=>{for(let i=0;i<50;i++){es.forEach(e=>e.style.fontSize=f+'px');if(es[0].offsetHeight<=al&&es[0].scrollWidth<=es[0].clientWidth+1||f<=min)break;f*=.96}es.forEach(e=>e._h=e.offsetHeight);return f};
/* ── medidas ── */
function paMedir(){const m=W<H*1.05,ph=W<700,baj=!m&&H<480,tb=m&&!ph,pie=M.pad+44;pa.classList.toggle('ver',m);pa.classList.toggle('baj',baj);pa.style.setProperty('--alto',H+'px');paL.style.height=H*(1+PZ*MU)+'px';
 const G=paM={m,ph,baj,pie,sy:M.pad+(ph?38:baj?30:42),OO:Math.max(W*1.3,m?H*.55+W*.87:0),X:m?0:W*.225};
 const an=W-2*M.pad;
 /* tiquets: se imprimen una vez a la resolución que toca */
 const K=lim(Math.min(devicePixelRatio||1,2)*(m?.72:.80)*Math.max(1,H/950),.62,1.6),Kk=[K.toFixed(2),paTq].join();if(G.K!==Kk&&paIk!==Kk){paIk=Kk;paImp('cuenta',PA_K.cuenta,{k:K,co:31,mx:38});paImp('tira',[],{k:.25,h:1500,liso:1});PA_I.X.forEach((w,i)=>paImp('x'+i,[[w[0],null,{b:1,s:1.5}],[w[1]],.35],{k:K,co:19,tw:480,mx:32}));p3Imprime(Math.min(devicePixelRatio||1,2),m);p4Imprime(K,m);p5Sello(K)}
 const Q=paQ,X=G.X,sc=k=>(k-1)*G.OO,zy=H-G.sy;G.sc=sc;const T=G.T=[];p1Medir(G);p2Medir(G);p3Medir(G);p4Medir(G);
 /* la cuenta */
 {const ar=Q.cuenta.ar,fw=m?an:W*.46;paF.style.width=fw+'px';paF.style.left=(m?M.pad:M.pad+W*.018)+'px';paFp.style.fontSize=(m?Math.min(W*(tb?.036:.045),H*.024):lim(Math.min(W*.0195,H*(baj?.044:.036)),14.5,38))+'px';const bf=m?(ph?18:W*.028):lim(W*.0148,baj?15:18,32);paFb.style.fontSize=bf+'px';paFb.style.minHeight=(baj?44:bf*2.7)+'px';paFd.style.fontSize=bf*.88+'px';paFm.style.fontSize=Math.max(13,bf*.74)+'px';paF.firstElementChild.style.fontSize=parseFloat(paFp.style.fontSize)*.96+'px';paFm.style.display=baj?'none':'';
  /* el título: la negrita entera en su línea */let hf=m?Math.min(W*(tb?.098:.118),H*.062):lim(Math.min(W*.070,H*.125),26,150);for(let i=0;i<30;i++){paFh.style.fontSize=hf+'px';if(paFh.scrollWidth<=fw+1&&paF.offsetHeight<=(m?H*.50:H-pie*.4-M.pad-(baj?6:40)))break;hf*=.96}
  const fh=paF.offsetHeight,ft=m?H-pie-12-fh:Math.max(M.pad+(baj?14:26),(H-pie*.5-fh)/2);paF.style.top=ft+'px';const hc=m?H*.84-G.sy:H-G.sy-(baj?8:H*.03),/* en vertical, que al final se vean el total y el sello */w=m?Math.min(hc/ar,(ft-12-G.sy)/(ar*.43),W*.84):Math.min(hc/ar,W*.375),h=w*ar,y=-H/2+G.sy+h/2+4;G.xc=m?0:W*.25;G.cu={x:sc(9)+G.xc,y,w,h,y2:m?Math.min(y,-H/2+ft-12-h/2):y};T.push({T:Q.cuenta,w,k:'cuenta',K:paKk([F11,{ct:.05,cb:.6,x:sc(9)+G.xc}],[F11+1.75,{y}],[F11+2.35,{y:G.cu.y2}])});T.push({T:Q.tira,w,k:'tira2',K:paKk([0,{ct:0,cb:0}])})}
 p5Medir(G);
 /* títulos */
 const zt={l:m?{x:M.pad,y:H*.665,w:an,h:H-pie-14-H*.665}:{x:M.pad+W*.018,y:M.pad+30,w:W*.395,h:H-pie-M.pad-30},a:{x:M.pad,y:M.pad+(ph?34:baj?4:12),w:an,h:m?H*.225-M.pad-34:H*.245-M.pad-12},b:baj?{x:M.pad+4,y:H*.60,w:W/2-94-M.pad,h:H-10-H*.60}:{x:m?M.pad:W*.07,y:H*(m?.63:.645),w:m?an:W*.86,h:H-pie-10-H*(m?.63:.645)}},fz={l:ph?W*.098:tb?W*.084:lim(Math.min(W*.076,H*.138),24,170),a:ph?W*.082:tb?W*.072:lim(Math.min(W*.043,H*.078),22,92),b:ph?W*.112:tb?W*.096:lim(Math.min(W*.062,H*.112),24,130)},sb=ph?lim(W*.042,14,18):tb?W*.031:lim(Math.min(W*.0192,H*.0355),13.5,38);G.fz={};
 for(let v=0;v<2;v++)for(const g of paGs){const z=zt[g.t[4]];g.p.style.fontSize=sb+'px';g.m.style.fontSize=sb*(ph?.93:.92)+'px';g.e.style.width=z.w+'px';const ex=(g.t[1]?g.p.offsetHeight+sb*.55:0)+(g.t[5]?sb*1.55:0);const c=g.t[4],fi=paArma(g.h,g.t[0].replace(' § ',m?' ':' | '),z.w,z.h-ex,fz[c],17);if(c!=='l'||m)fz[c]=Math.min(fz[c],fi)}
 for(const g of paGs){const z=zt[g.t[4]];g.e.style.left=z.x+'px';const h=g.e.offsetHeight;g.e.style.top=(g.t[4]==='l'&&!m?z.y+(z.h-h)*.46:g.t[4]==='a'?z.y+Math.max(0,(z.h-h)*.5):z.y+Math.max(0,(z.h-h)*(m?.25:.6)))+'px'}
}
let paIk='',paTq=0,paQu=true,paLi=false,paEs=0;Promise.all(['400 40px TQ','500 40px TQ','40px MANO'].map(f=>document.fonts.load(f,'aÁ1'))).then(()=>{paTq=1;if(paV>0)paMedir()});
/* ── posición de la raya y del papel blanco ── */
const paPo2=(e,y,v=1)=>e.forEach(x=>{const k=v>0?y.toFixed(1)+'|'+v.toFixed(2):'';if(x._k===k)return;x._k=k;x.style.visibility=v>0?'visible':'hidden';if(v>0){x.style.transform=`translateY(${y.toFixed(1)}px)`;x.style.opacity=v}});
/* papel que sale a tirones, línea a línea */
const paTir=(t,n)=>{t=lim(t)*n;const k=Math.floor(t);return Math.min(1,(k+sua((t-k)*1.7))/n)};
function paPinta(u,dt){const G=paM,m=G.m,ea=(a,d)=>sua((u-a)/d),eo=(a,d)=>oq((u-a)/d),ei=(a,d)=>{const t=lim((u-a)/d);return t*t};pa.style.opacity=paO;paTe+=dt;paDt=dt;
 /* ── la raya ── */
 let L=p1L4(u,eo);L=mix(L,-6,ei(KG-.02,.26));if(u>JB-.1)L=u<JC+.62?H+4:0;if(u>F11-.1)L=mix(0,G.sy,ea(F11,.5));
 p2Pinta(u,ea,eo,ei);let R=[0,L,W,H],bl=u<KG+.42?1:0;
 if(u>JC-.1){R=[0,mix(H+4,0,ea(JC+.02,.52)),W,H];bl=u>JC?1:0}p5Pinta(u,L,R[1]);
 if(u>F11){const t=ea(F11+.05,.55),w=G.cu.w,X2=W/2+G.xc;R=[mix(0,X2-w/2,t),L,mix(W,X2+w/2,t),H];bl=u<F11+.72?1-lim((u-F11-.62)/.10):0}
 paN.style.clipPath=`inset(0 0 ${Math.max(0,H-L).toFixed(1)}px 0)`;G.Ln=L;paB.style.visibility=bl>0?'visible':'hidden';paB.style.opacity=bl;paB.style.clipPath=`inset(${R[1].toFixed(1)}px ${(W-R[2]).toFixed(1)}px ${(H-R[3]).toFixed(1)}px ${R[0].toFixed(1)}px)`;if(G.tiro>0&&bl&&u<KT)paB.style.clipPath=p2Mantel();
 p1Pinta(u,ea,eo,ei);
 /* lo que ganas */
 paVa.forEach((e,i)=>{const b0=i?JC:JB,k=ea(b0+(i?.46:.34),.3)*(1-(i?ea(F11-.18,.18):ea(JC+.5,.05)));paPo2([e],e._y,k);if(k>0)[...e.lastChild.children].forEach((q,j)=>{const a=ea(b0+(i?.66:.54)+j*.24,.26);if(q._a!==a){q._a=a;q.style.opacity=a;q.style.transform=a<1?`translateY(${((1-a)*.6).toFixed(2)}em)`:''}})});
 /* ── títulos de las fases ── */
 for(const g of paGs){const b=g.t[3],a=g.t[2],e=lim((u-a)/.42),s=lim((u-b+.16)/.24);meLin(g.h,e,s);const o=sua((u-a-.22)/.28)*(1-sua(s*1.6)),q=(o*100|0);if(g._o!==q){g._o=q;for(const x of[g.p,g.m]){x.style.opacity=o;x.style.visibility=o>0?'visible':'hidden'}}}
 p3Pinta(u,dt);p4Pinta(u);
 /* ── final ── */
 {const t0=F11+2.40;[...paF.children].forEach((e,i)=>{const k=sua((u-t0-i*.13-(i>2?.50:0))/.36);e.style.opacity=k.toFixed(3);e.style.visibility=k>0?'visible':'hidden';e.style.transform=k<1?`translateY(${((1-k)*16).toFixed(1)}px)`:''})}
 $('volver').style.color='#fff';if(u<HA-.2&&(paQu||u>KE+.6&&u<KG-.15))paCalienta();
 const ve=u<1.42;if(ve||u>KG-.05&&(u<JA+.42||u>F11-.02))paDib(u,dt);paG.style.visibility=ve||u>KG-.05?'visible':'hidden'}
/* mientras se lee el contexto, se van subiendo los papeles y las fotos a la gráfica, de uno en uno: así el show no da tirones */
function paCalienta(){if(!paW)paCrea();if(!paW)return;for(const k in paFo){const F=paFo[k];if(k==='marcos')continue;if(F.c&&!F.tx){paTex(F,0,k==='acero');return}}for(const k in paQ){const T=paQ[k];if(T.c&&!T.tx){paTex(T);return}}}
/* ── la escena ── */
const paSin=u=>u>KG-.06&&u<HA-.07;
function paDib(u,dt){if(!paW)paCrea();const g=paW,G=paM,m=G.m,ea=(a,d)=>sua((u-a)/d);if(!g||!paFo.acero||!paFo.acero.c)return;
 /* si el aparato no llega, baja la resolución */paLe=paEs<1.5?16:mix(paLe,dt*1000||16,.06);if(paLe>27&&paCa>1&&!document.hidden){paCa-=.5;paLe=16}/* en el título los platos se ven solo por las letras y en marcha: con menos puntos sobra */const K=Math.min(devicePixelRatio||1,u<KA?Math.min(paCa,1.25):paCa),cw=Math.round(W*K),ch=Math.round(H*K);if(paG.width!==cw||paG.height!==ch){paG.width=cw;paG.height=ch}g.viewport(0,0,cw,ch);
 /* cámara: una parada por fase */const S=G.sc,via=[[HA,1],[HC,2],[HD,3],[HE,4],[HF,5],[HG,6]],X=G.X,lu=[0,0,X,0,X,X,0];let cx=u>KA?S(0):0,lx=0,cy=0,cs=1+.055*ea(KJ-.12,.6)*(1-ea(KT,.4));for(const[a,k]of via){const q=ea(a-.06,.68);cx=mix(cx,S(k),q);lx=mix(lx,lu[k],q)}if(u>JA+.6){cx=S(9);lx=X}
 /* en la mesa 7, hasta la libreta */for(const[a,b,f]of[[HB+.95,HC-.34,G.fm[0]],[HG+1.05,JA-.36,G.fm[1]]]){const n=ea(a,.85)*(1-ea(b,.3));const se=f===G.fm[1];cx+=n*f.w*(m?(se?0:.265):se?.095:.055);cy+=n*f.h*(m?-.02:-.035);cs+=n*(m?.10:.09)}
 paR.sx+=(paR.x-paR.sx)*.06;paR.sy+=(paR.y-paR.sy)*.06;cx+=paR.sx*9;cy+=paR.sy*7+p3Golpe(u)+p5Golpe(u);
 const E=1,Wd=u<KA?2.6:mix(2.2,1,ea(HA,.6))+.7*(ea(HD-.06,.6)*(1-ea(HE-.06,.6)));
 const C={x:cx,y:cy,s:cs};G.cam=C;g.uniform4f(paU.uC,cx,cy,cs,H*1.75);g.uniform4f(paU.uV,W,H,lx,G.OO);g.uniform1f(paU.uE,E);g.uniform1f(paU.uW,Wd);g.uniform1f(paU.uA,1);g.uniform1f(paU.uQ,0);
 /* acero; en la mesa y en el tapete no se ve, así que ni se pinta */if(paSin(u)){g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT)}else{const F=paFo.acero;paTex(F,0,true);g.uniform1f(paU.uM,2);const hw=W/2/cs+20,hh=H/2/cs+20,n=Math.ceil(Math.max(1100,H*1.06/F.ar)/G.OO),tw=G.OO*(n%2?n:n+1),th=tw*F.ar;paCu(cx,cy,hw,hh,0,0,[0,0,0,0],[(cx-hw)/tw+.5,(cy-hh)/th+.5,(cx+hw)/tw+.5,(cy+hh)/th+.5]);paTr()}
 if(u<KA){p1Platos(u);return}
 if(u<CA+.48)p2Dib(u,cx);if(u>CA&&u<HA+.8)p3Dib(u,cx);if(u>HA-.10&&u<JA+.45)p4Dib(u,cx,cs);
 /* la cuenta, de la impresora */if(u<F11)return;const L=[];for(const t of G.T){const p=paKf(t.K,u);
  if(t.k==='cuenta'){p.x=G.cu.x;if(u<F11+1.75)p.y=mix(-H/2+G.sy-G.cu.h/2,G.cu.y,paTir((u-F11-.62)/.95,13))}
  else{if(u<F11+.5||u>F11+2.1)continue;const a=mix(-H/2+G.sy,G.cu.y+G.cu.h/2,paTir((u-F11-.62)/.95,13)),h=t.w*t.T.ar;p.x=G.cu.x;p.y=a+h/2+1+Math.pow(lim((u-F11-1.30)/.40),2)*H*1.3}
  L.push([p.z,t,p])}L.sort((a,b)=>a[0]-b[0]);for(const[,t,p]of L){paPapel(t.T,t.w,p);if(t.k==='cuenta')p5Dib(u,p)}}
/* ── guion ── */
const guion3=()=>{const U=(...h)=>h.map(([u,s])=>[u*MU,s]),q=(a,s,h)=>[[a,s],[a,h]];return[...p1Guion(U,q),...p2Guion(U,q),
 ...p3Guion(U,q),...p4Guion(U,q),
 ...p5Guion(U,q)]};
function paPaso(dt){if(sec===3)paCarga();if(sec!==3||C<R.fin){pa.hidden=true;return false}
 if(hacia<0){if(paV<=0){pa.hidden=true;return false}paO=Math.max(0,paO-dt/.35);pa.style.opacity=paO;if(paO<=0){paV=0;paO=1;pa.scrollTop=0;pa.hidden=true;return false}return true}
 pa.hidden=false;if(paV===0){paCarga();pa.scrollTop=0;paPo=0;paSel=-1;paLi=false;paEs=0;paMedir();peInicia(pa,guion3());pa.focus({preventScroll:true})}paV+=dt;
 /* antes de empezar, a oscuras, se prepara lo que se ve primero; si la red no llega, se empieza igual */paEs+=dt;if(!paLi){if(Peli.on)Peli.t=0;if(!paW)paCrea();else for(const k of['acero','plato1']){const F=paFo[k];if(F.c&&!F.tx){paTex(F,0,k==='acero');break}}if(paEs>1.8||paFo.acero.tx&&paFo.plato1.tx&&paEs>.22){paLi=true;paEs=0}}paG.style.opacity=paLi?lim(paEs/.45):0;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);paPo+=(o-paPo)*k;paQu=Math.abs(o-paPo)<.0015&&paEs>.8;if(Math.abs(o-paPo)<.0008)paPo=o;paPinta(paPo,dt);return true}
window.ggPa=u=>{paCarga();li.hidden=me.hidden=yo.hidden=true;ggSec(3,R.fin);hacia=1;pa.hidden=false;paO=1;paQu=paLi=true;paG.style.opacity=1;paMedir();paV=9;peInicia(pa,guion3());Peli.on=false;Peli.par=true;paPo=u;pa.scrollTop=u*H*MU;for(let i=0;i<3;i++)paPinta(u,.02);pePaso(0)};
window.ggPaL=()=>!!paFo.llamada&&Object.values(paFo).every(f=>f.c)&&paTq===1;window.ggPaC={KA,KB,KC,KD,KE,KF,KG,KH,KI,KJ,KT,CA,CB,CC,CD,CE,CF,CG,CP,HA,HB,HC,HD,HE,HF,HG,JA,JB,JC,F11,PZ};window.ggPaP=u=>{paPo=u;paPinta(u,.02)};window.ggPaToca=i=>{paSel=i;for(let k=0;k<60;k++)paPinta(paPo,.03)};window.ggPaDonde=l=>l.map(i=>{const C=paM.cam,p=p3Pose(i,paPo),q=i>15?0:-p.w*.5;return[(p.x+Math.sin(-p.r)*q-C.x)*C.s+W/2,(p.y+Math.cos(p.r)*q-C.y)*C.s+H/2]});
