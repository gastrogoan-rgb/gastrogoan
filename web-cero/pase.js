/* ══ EL PASE ══ La asesoría, contada como un pase de cocina (idea del dueño, 24/12). Es el apartado más importante de la web.
   1 CONTEXTO · la pantalla se parte en dos: arriba la cocina (negro), abajo la sala (blanco). La raya es EL PASE: todo lo que se lee la cruza y el camarero lo lleva y lo trae.
   2 EL SHOW · el blanco se encoge y es el papel de un tiquet. La cámara viaja por el acero (referencia del dueño: 2025.oceanx.org, un barco que navega por paradas): entra el tiquet,
     el chef lo marcha, la mesa 7 se lo come (soy yo, el cliente misterioso), los dos días, las 32 piezas, las tres prioridades, el plan, las cuatro semanas y el dueño que cierra.
   3 LA CUENTA · lo que ganas, el precio como cuenta de restaurante y la garantía: «Si no está bien, vuelve».
   El método sale del ajedrez de Kosno, pero aquí se cuenta como un restaurante. Fotos: ChatGPT, del dueño (fotos-herramientas/pase.py).
   ⚠️ Precio, mantenimiento y app: en pase-textos.mjs. La garantía es una PROPUESTA pendiente de que el dueño la confirme. */
const pa=$('pa'),paL=pa.firstElementChild,paG=$('paG'),paS=$('paS'),paN=$('paN'),paB=$('paB'),paA=$('paA'),paNo=$('paNo'),paF=$('paF'),paFh=$('paFh'),paFp=$('paFp'),paFb=$('paFb'),paFd=$('paFd'),paFm=$('paFm'),
 /* contexto */ KA=1.35,KB=2.65,KC=4.15,KD=5.5,KE=7.9,KT=9.2,
 /* paradas  */ F1=10,F2=F1+1.8,F3=F2+2.6,F4=F3+3.3,F5=F4+2.7,F6=F5+8.5,F7=F6+2.4,F8=F7+2.5,F9=F8+3.0,F10=F9+4.1,F11=F10+3.0,PZ=F11+3.0;
/* ── textos: en pase-textos.mjs, en los tres idiomas ── */
const PA_I={{PA_TXT}},PA_C=PA_I.C,PA_K=PA_I.K,PA_3=PA_I[3],PA_W=PA_I.W,PA_NOTA=PA_I.nota,PA_P=PA_I.P,PA_V=PA_I.V;
/* desde · hasta · sitio (l al lado · a arriba · b abajo); el texto va delante: título, apoyo, fase */
const PA_T=[[F1+.2,F2-.05,'l'],[F2+.35,F3-.25,'l'],[F3+1.0,F4-.2,'b'],[F4+.35,F5-.15,'l'],[F5+.3,F5+2.35,'a'],[F5+2.55,F5+4.35,'a'],[F5+4.5,F5+5.7,'a'],[F5+5.85,F5+7.05,'a'],[F5+7.2,F6-.05,'a'],[F6+.35,F7-.1,'a'],[F7+.35,F8-.1,'l'],[F8+.35,F9-.15,'a'],[F9+.55,F9+1.95,'b'],[F9+2.2,F10-.1,'b']].map(([a,b,z],i)=>{const [t,p,f]=PA_I.T[i];return[t,p,a,b,z,f]});
/* prueba de presión: pieza de fuera, pieza tuya, qué pasa (0 tiembla, 1 cae, 2 aguanta) */
const PA_G=[[21,1,0],[22,4,1],[28,10,2]];
/* ── piezas de la página ── */
const paH=t=>{let n=0;return t.split(' ').map(p=>{if(p[0]==='*')n=1;const g=n;if(p.endsWith('*'))n=0;let x=p.replace(/\*/g,''),f='';if(/[^.]\.$/.test(x)&&g){x=x.slice(0,-1);f='<i class="pto"></i>'}return g?`<b>${x}${f}</b>`:x}).join(' ')};
/* cada texto del contexto vive dos veces: blanco sobre negro y negro sobre blanco. La raya decide cuál se ve */
const paUno=(p,c,h)=>{const e=document.createElement('div');e.className='pa-t '+c;e.innerHTML=h;p.append(e);return e},paDos=(c,h)=>[paN,paB].map(p=>paUno(p,c,h));
const paTi=paDos('gr',paH(PA_C.ti)),paP=['p1','p2','p3'].map(k=>paDos('ce',paH(PA_C[k]))),paPq=[paUno(paN,'ce',paH(PA_C.pq))],paLi=PA_C.li.map(t=>[paUno(paB,'ce',t)]),paOj=[paUno(paB,'ce',paH(PA_C.oj))],paOe=[paUno(paN,'ce eq',PA_C.oe)],paCo=[paUno(paN,'eq',PA_C.co)],paSa=[paUno(paB,'eq',PA_C.sa)];
const paVa=PA_V.map(([t,l],i)=>paUno(i?paB:paN,'va',`<h4>${t}<i class="pto"></i></h4><ul>${l.map(x=>`<li>${x}</li>`).join('')}</ul>`));
paS.innerHTML=PA_T.map(t=>`<div class="pa-g ${t[4]}"><em>${t[5]}</em><h3 aria-label="${t[0].replace(/\*/g,'')}"></h3><p>${t[1]}</p></div>`).join('')+'<div class="pa-g a"><em></em><h3></h3><p></p></div>';
const paGs=[...paS.children].map((e,i)=>({e,m:e.children[0],h:e.children[1],p:e.children[2],t:PA_T[i]})),paPz=paGs.pop();
{const f=PA_I.F;paF.firstElementChild.textContent=f.e;paFh.innerHTML=paH(f.h);paFp.textContent=f.p;paFb.textContent=f.b;paFd.textContent=f.d;paFm.textContent=f.m}
{const w=document.querySelector('#wa a[href*="wa.me"]').href.split('?')[0]+'?text=';paFb.href=w+encodeURIComponent(PA_I.F.wb);paFd.href=w+encodeURIComponent(PA_I.F.wd)}
let paV=0,paO=1,paPo=0,paM=null,paTe=0,paSel=-1,paSv=0,paDt=0;const paQ={},paR={x:0,y:0,sx:0,sy:0};
/* ── fotos ── */
const PA_F={acero:'{{PA_ACERO}}',plato0:'{{PA_PLATO0}}',plato1:'{{PA_PLATO1}}',plato2:'{{PA_PLATO2}}',manos:'{{PA_MANOS}}',mesa7:'{{PA_MESA7}}',cierre:'{{PA_CIERRE}}'},paFo={};
const paCarga=()=>{if(paFo.acero)return;paA.src='{{PA_CAMARERO}}';for(const k in PA_F){const i=paFo[k]={im:new Image(),ar:1};i.im.onload=()=>{i.c=i.im;i.ar=i.im.naturalHeight/i.im.naturalWidth};i.im.src=PA_F[k]}};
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
 for(const [t,a,b,f,r] of L){if(k<=0)break;x.save();x.translate(a,b);if(t==='ok'){const q=Math.min(1,k/8);x.lineWidth=f*.13;x.lineCap=x.lineJoin='round';x.beginPath();x.moveTo(0,0);const p1=Math.min(1,q*2.6),p2=Math.max(0,(q-.385)/.615);x.lineTo(f*.32*p1,f*.36*p1);if(p2>0)x.lineTo(f*(.32+.72*p2),f*(.36-1.08*p2));x.stroke();k-=8}else{x.rotate(r||0);x.font=f+'px MANO';x.fillText(t.toUpperCase().slice(0,Math.floor(k)),0,0);k-=t.length+6}x.restore()}T.re=true}
/* ── 3D: todo se mide en píxeles de pantalla, con una cámara encima ── */
let paW=null,paPr,paU={},paBu,paX=[],paLe=16,paCa=2;
function paCrea(){paW=paG.getContext('webgl2',{alpha:false,antialias:true});const g=paW;if(!g)return;const s=(t,c)=>{const o=g.createShader(t);g.shaderSource(o,c);g.compileShader(o);if(!g.getShaderParameter(o,g.COMPILE_STATUS))console.error(g.getShaderInfoLog(o));return o};paPr=g.createProgram();
 g.attachShader(paPr,s(g.VERTEX_SHADER,`attribute vec3 aP,aN;attribute vec2 aU;uniform vec4 uC,uV;varying vec2 vU,vP;varying vec3 vN;void main(){float w=1.-aP.z/uC.w;vec2 q=(aP.xy-uC.xy)*uC.z;gl_Position=vec4(q.x*2./uV.x,-q.y*2./uV.y,0.,w);vU=aU;vP=aP.xy;vN=aN;}`));
 g.attachShader(paPr,s(g.FRAGMENT_SHADER,`precision highp float;varying vec2 vU,vP;varying vec3 vN;uniform sampler2D uT,uS;uniform float uM,uA,uE,uQ,uW;uniform vec4 uV,uB,uZ;uniform vec2 uL;
 float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
 /* lámparas: una por parada; al viajar, la luz se queda atrás y llega otra */
 float la(vec2 p,float a){float s=0.;for(float k=-1.;k<2.;k+=1.){float x=mod(p.x-uV.z+uV.w*.5,uV.w)-uV.w*.5+k*uV.w;s+=exp(-(x*x)/(a*a));}return s;}
 void main(){float R=min(uV.y,uV.x*1.5);
 if(uM>7.5){/* oscuridad alrededor de una foto */vec2 a=smoothstep(vec2(0.),uL,vU)*smoothstep(vec2(0.),uL,1.-vU);gl_FragColor=vec4(0.,0.,0.,a.x*a.y*uA);return;}
 if(uM>6.5){/* foto entera, con los bordes en penumbra */vec2 a=smoothstep(vec2(0.),uL,vU)*smoothstep(vec2(0.),uL,1.-vU);vec3 c=texture2D(uT,vU).rgb;float l=mix(.05,1.,uE);c*=l;gl_FragColor=vec4(c*a.x*a.y,1.)*uA;return;}
 if(uM>5.5){/* sombra con la forma de una foto recortada */float a=0.;for(float i=0.;i<5.;i+=1.){vec2 o=vec2(cos(i*1.2566),sin(i*1.2566))*uZ.x;a+=texture2D(uT,vU+o,uZ.y).a;}gl_FragColor=vec4(0.,0.,0.,a*.2*uA);return;}
 if(uM>4.5){/* plato y manos: foto recortada; uQ pasa de una a otra a manchas */vec4 c=texture2D(uT,vU);if(uQ>0.){vec4 d=texture2D(uS,vU);float n=vn(vU*7.+3.)*.45+vn(vU*19.)*.15+length(vU-.5)*.80,m=smoothstep(uQ*1.25-.16,uQ*1.25,n);c=mix(d,c,m);}
  float br=la(vP,R*.75*uW);vec3 t=mix(vec3(.50,.47,.44),vec3(1.05,.99,.90),clamp(br*uE*1.15+.12,0.,1.));gl_FragColor=vec4(c.rgb*mix(t,vec3(uZ.w),step(.001,uZ.w)),c.a)*uA;return;}
 if(uM>3.5){/* carril de comandas */float y=vU.y,s=.26+.62*exp(-pow((y-.28)*5.2,2.))+.12*exp(-pow((y-.82)*9.,2.))-.20*smoothstep(.72,1.,y);s*=.84+.16*vn(vec2(vP.x*.004,y*30.));gl_FragColor=vec4(vec3(.66,.60,.53)*s*(.30+.95*la(vP,R*.8*uW)*uE),1.)*uA;return;}
 if(uM>2.5){/* sombra de un papel: más separada y más blanda donde el papel se levanta */vec2 q=vN.xy;float z=uZ.x+uB.z*exp(-max(0.,q.y-uL.y*uZ.x+uB.y)/uZ.y)+uB.w*exp(-max(0.,uB.y-q.y+uL.y*uZ.x)/uZ.y);vec2 p=q-uL*z,d=abs(p)-uB.xy;float sd=length(max(d,0.))+min(max(d.x,d.y),0.),so=3.+z*.95,a=(1.-smoothstep(-so*.75,so,sd))*uA*.66/(1.+z*.010);gl_FragColor=vec4(0.,0.,0.,a);return;}
 if(uM>1.5){/* acero: la foto da los arañazos y la luz se la ponemos nosotros */float d=texture2D(uT,vU).r/.44;float y=vP.y/uV.y,al=1.5*exp(-pow((y+.58)/.30,2.))+.7*exp(-pow((y-.62)/.30,2.))+.55,br=la(vP,R*.62*uW),es=la(vP,R*.17*uW);
  vec3 c=vec3(.088,.077,.066)*pow(d,1.5);c+=vec3(1.,.72,.44)*br*.105*pow(d,1.9)*(.55+.45*al)*uE;c+=vec3(1.,.80,.54)*es*.20*pow(d,2.6)*al*uE;gl_FragColor=vec4(c,1.);return;}
 vec3 L=normalize(vec3(-.42,-.52,.80)),n=normalize(vN);float back=uM;n=back>.5?-n:n;float l=max(dot(n,L),0.);vec4 t=texture2D(uT,vU);if(back>.5)t=vec4(uZ.w>.5?vec3(.13):vec3(.90,.895,.87),1.)*t.a;
 float br=la(vP,R*.95*uW)*uE;vec3 c=t.rgb*(.34+.82*l)*mix(vec3(.52,.49,.46),vec3(1.05,1.005,.94),clamp(br*1.2+uZ.z,0.,1.));c=min(c,vec3(1.,.985,.945)*(.90+.10*l));gl_FragColor=vec4(c,t.a)*uA;}`));
 g.linkProgram(paPr);g.useProgram(paPr);for(const k of['uC','uV','uT','uS','uM','uA','uE','uQ','uW','uB','uZ','uL'])paU[k]=g.getUniformLocation(paPr,k);g.uniform1i(paU.uS,1);paBu=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,paBu);['aP','aN','aU'].forEach((n,i)=>{const a=g.getAttribLocation(paPr,n);g.enableVertexAttribArray(a);g.vertexAttribPointer(a,i<2?3:2,g.FLOAT,false,32,i*12)});g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);g.disable(g.DEPTH_TEST)}
/* enlaza la textura de un tiquet o de una foto (la crea si hace falta) */
const paTex=(T,un=0,esp=false)=>{const g=paW;g.activeTexture(un?g.TEXTURE1:g.TEXTURE0);if(T.tx&&!T.re){g.bindTexture(g.TEXTURE_2D,T.tx);return}if(!T.tx){T.tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,T.tx);const w=esp?g.MIRRORED_REPEAT:g.CLAMP_TO_EDGE;for(const[a,b]of[[g.TEXTURE_WRAP_S,w],[g.TEXTURE_WRAP_T,w],[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR]])g.texParameteri(g.TEXTURE_2D,a,b);const e=g.getExtension('EXT_texture_filter_anisotropic');if(e)g.texParameterf(g.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4)}else g.bindTexture(g.TEXTURE_2D,T.tx);
 g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,T.c);g.generateMipmap(g.TEXTURE_2D);T.re=false};
const paVe=(a,b,c,d,na,nb,ua,ub,uc,ud)=>{for(const[p,n,u]of[[a,na,ua],[b,na,ub],[c,nb,uc],[a,na,ua],[c,nb,uc],[d,nb,ud]])paX.push(p[0],p[1],p[2],n[0],n[1],n[2],u[0],u[1])};
const paSu=()=>{const g=paW,n=paX.length/8;g.bufferData(g.ARRAY_BUFFER,new Float32Array(paX),g.DYNAMIC_DRAW);paX=[];return n},paTr=()=>{const n=paSu();paW.drawArrays(paW.TRIANGLES,0,n)};
/* un rectángulo girado; en la normal van sus medidas propias (las usa la sombra) */
function paCu(cx,cy,hw,hh,r=0,z=0,m=[0,0,0,0],e=[0,0,1,1]){const c=Math.cos(r),s=Math.sin(r),P=[[-hw-m[0],-hh-m[1]],[hw+m[2],-hh-m[1]],[hw+m[2],hh+m[3]],[-hw-m[0],hh+m[3]]],V=P.map(q=>[cx+q[0]*c-q[1]*s,cy+q[0]*s+q[1]*c,z]),U=[[e[0],e[1]],[e[2],e[1]],[e[2],e[3]],[e[0],e[3]]];for(const i of[0,1,2,0,2,3])paX.push(...V[i],P[i][0],P[i][1],1,...U[i])}
const PA0={x:0,y:0,s:1,r:0,z:0,rx:0,ry:0,ct:.25,cb:.55,on:0,al:1};
/* un papel: perfil de verdad (el ángulo se acumula hacia las puntas), girado, levantado y con su sombra */
function paPapel(T,w,p,claro=.12){const g=paW,s=p.s,h=w*T.ar,N=20,la=Math.min(h*.30,w*.30),P=[];let y=0,z=0;for(let i=0;i<=N;i++){const v=i/N*h,th=-p.ct*Math.exp(-v/la)+p.cb*Math.exp(-(h-v)/la)+p.on*Math.sin(v/h*7.2-paTe*7)*Math.sin(Math.PI*v/h);P.push([y,z,th,i/N]);y+=Math.cos(th)*h/N;z+=Math.sin(th)*h/N}const y0=(P[0][0]+P[N][0])/2,z0=Math.min(...P.map(q=>q[1])),zt=P[0][1]-z0,zb=P[N][1]-z0;
 const cr=Math.cos(p.r),sr=Math.sin(p.r),cx=Math.cos(p.rx),sx=Math.sin(p.rx),cy=Math.cos(p.ry),sy=Math.sin(p.ry),gi=(X,Y,Z)=>{const a=Y*cx-Z*sx,b=Y*sx+Z*cx,c=X*cy+b*sy,d=-X*sy+b*cy;return[c*cr-a*sr,c*sr+a*cr,d]};
 /* sombra */const hw=w/2*s*Math.abs(cy)+.5,hh=(P[N][0]-P[0][0])/2*s*Math.abs(cx)+.5,zz=p.z+Math.abs(sx)*h*s*.25,mg=26+Math.max(zt,zb)*s*1.7+zz*1.7,lx=.52,ly=.66;g.uniform1f(paU.uM,3);g.uniform1f(paU.uA,p.al);g.uniform4f(paU.uB,hw,hh,zt*s,zb*s);g.uniform4f(paU.uZ,zz,la*s*.6,0,0);g.uniform2f(paU.uL,lx*cr+ly*sr,-lx*sr+ly*cr);paCu(p.x,p.y,hw,hh,p.r,0,[mg,mg,mg,mg]);paTr();
 /* papel: primero lo que mira hacia arriba y luego lo que se ha enrollado */paTex(T);g.uniform4f(paU.uZ,0,0,claro,T.neg?1:0);let a=null;for(const q of P){const Y=(q[0]-y0)*s,Z=(q[1]-z0)*s,L=gi(-w/2*s,Y,Z),R=gi(w/2*s,Y,Z),n=gi(0,-Math.sin(q[2]),Math.cos(q[2]));for(const e of[L,R]){e[0]+=p.x;e[1]+=p.y;e[2]+=p.z}const b=[L,R,n,q[3]];if(a)paVe(a[0],a[1],b[1],b[0],a[2],b[2],[0,a[3]],[1,a[3]],[1,b[3]],[0,b[3]]);a=b}const n=paSu();
 g.enable(g.CULL_FACE);g.cullFace(g.FRONT);g.uniform1f(paU.uM,0);g.drawArrays(g.TRIANGLES,0,n);if(p.cb>1.3||p.ct>1.3||cx*cy<.25||p.on>.4){g.cullFace(g.BACK);g.uniform1f(paU.uM,1);g.drawArrays(g.TRIANGLES,0,n)}g.disable(g.CULL_FACE)}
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
function paArma(p,t,an,al,f,min){let n=0;const W0=t.split(' '),w=W0.map((q,i)=>{if(q[0]==='*')n=1;const g=n;if(q.endsWith('*'))n=0;let x=q.replace(/\*/g,'');if(i===W0.length-1&&/[^.]\.$/.test(x))x=x.slice(0,-1)+'<i class="pto"></i>';return`<span${g?' class="g"':''}>${x}</span>`});p.style.width=an+'px';p.innerHTML=w.join(' ');for(let i=0;i<44;i++){p.style.fontSize=f+'px';if((p.offsetHeight<=al&&p.scrollWidth<=an+1)||f<=min)break;f*=.96}
 const s=p.querySelectorAll(':scope>span'),L=[];s.forEach((e,i)=>{if(!i||e.offsetTop>s[i-1].offsetTop+f*.4)L.push([]);L[L.length-1].push(w[i])});p.innerHTML=L.map(l=>`<span class="ml"><span>${l.join(' ')}</span></span>`).join('');p._l=[...p.querySelectorAll('.ml>span')];p._e=-1;return f}
/* baja el cuerpo hasta que el bloque quepa */
const paCabe=(es,f,al,min=15)=>{for(let i=0;i<50;i++){es.forEach(e=>e.style.fontSize=f+'px');if(es[0].offsetHeight<=al&&es[0].scrollWidth<=es[0].clientWidth+1||f<=min)break;f*=.96}es.forEach(e=>e._h=e.offsetHeight);return f};
/* ── medidas ── */
function paMedir(){const m=W<H*1.05,ph=W<700,baj=!m&&H<480,tb=m&&!ph,pie=M.pad+44;pa.classList.toggle('ver',m);pa.style.setProperty('--alto',H+'px');paL.style.height=H*(1+PZ*MU)+'px';
 const G=paM={m,ph,baj,pie,sy:M.pad+(ph?38:baj?30:42),OO:Math.max(W*1.3,m?H*.55+W*.87:0),X:m?0:W*.225,L0:H*(m?.60:.61)};
 /* contexto */
 const an=W-2*M.pad;{let q=Math.min(W*.255,H*.60);for(let i=0;i<20;i++){paTi[0].style.fontSize=q+'px';if(paTi[0].scrollWidth<=paTi[0].clientWidth+1)break;q*=.96}paTi[1].style.fontSize=q+'px'}for(const e of paP)for(const x of e)x.style.left=x.style.right=(m?M.pad:W*.075)+'px';paTi.forEach(e=>e._h=e.offsetHeight);
 G.wA=m?Math.min(W*.80,H*.42):Math.min(W*.36,H*.72);paA.style.width=G.wA+'px';G.hA=G.wA*1238/860;G.ri=G.hA*.0205;G.fo=G.hA*.080;
 const fp=ph?W*.098:tb?W*.080:lim(W*.054,26,112),zp=G.L0-(ph?64:M.pad+34);let f=fp;for(const e of paP)f=Math.min(f,paCabe(e,f,zp*.86));for(const e of paP){e.forEach(x=>{x.style.fontSize=f+'px';x._h=x.offsetHeight})}
 for(const e of[paCo[0],paSa[0]]){e.style.textAlign=m?'center':'';e.style.fontSize=(ph?15:tb?W*.024:lim(W*.0135,15,26))+'px';e._h=e.offsetHeight}
 G.L1=H*(m?.24:.27);paCabe(paPq,ph?W*.115:tb?W*.10:lim(W*.062,30,120),G.L1*.62);G.zl=[G.L1+(ph?12:H*.022),H-pie-14];const hs=(G.zl[1]-G.zl[0])/4;let fl=ph?W*.066:tb?W*.054:lim(W*.034,19,68);for(const e of paLi)fl=paCabe(e,fl,hs*.92,14);for(const e of paLi){e[0].style.fontSize=fl+'px';e[0]._h=e[0].offsetHeight}G.hs=hs;
 G.L2=H*(m?.17:.16);paCabe(paOe,ph?W*.058:tb?W*.040:lim(W*.022,18,42),G.L2*.5);paCabe(paOj,ph?W*.125:tb?W*.112:lim(W*.075,30,150),(H-G.L2-pie)*.74);
 /* lo que ganas */
 paVa.forEach((e,i)=>{const y0=i?H/2+(ph?14:H*.03):M.pad+(ph?34:baj?26:30),y1=i?H-pie-10:H/2-(ph?12:H*.03);let q=m?lim(W*(tb?.036:.051),14,46):lim(Math.min(W*.0215,H*.039),13,44);for(let k=0;k<30;k++){e.style.fontSize=q+'px';if(e.offsetHeight<=y1-y0)break;q*=.96}e._h=e.offsetHeight;e._y=y0+(y1-y0-e._h)/2});
 /* tiquets: se imprimen una vez a la resolución que toca */
 const K=lim(Math.min(devicePixelRatio||1,2)*(m?.72:.80)*Math.max(1,H/950),.62,1.6),Kk=[K.toFixed(2),paTq].join();if(G.K!==Kk&&paIk!==Kk){paIk=Kk;for(const k in PA_K)paImp(k,PA_K[k],{k:K,co:k==='d1'||k==='d2'?20:k==='cuenta'?31:27,mx:k==='cuenta'?38:44,my:k==='d1'||k==='d2'?92:null});paImp('tira',[],{k:.25,h:1500,liso:1});
  PA_W.forEach((w,i)=>paImp('w'+i,[[w[0],null,{b:1,s:1.55}],'-',[w[1]],3.0],{k:K,co:18,tw:560,my:84}));PA_3.forEach((w,i)=>paImp('t'+i,[[String(i+1),null,{b:1,s:2.6}],'-',[w[0],null,{b:1,s:1.25}],[w[1]],[w[2]],.4],{k:K,co:20,tw:560}));PA_P.forEach((p,i)=>paImp('p'+i,[[p[0],null,{b:1,c:1}]],{k:K*.9,tw:300,mx:10,fs:40,my:m?56:40,h:m?170:138,di:22,neg:i>15}))}
 const Q=paQ,X=G.X,sc=k=>(k-1)*G.OO,zy=H-G.sy;G.sc=sc;
 /* entrada: el tiquet de la mesa 7 */
 const hM=m?Math.min(H*.46,W*.80*Q.mesa.ar):Math.min(H*.74,W*.36*Q.mesa.ar);G.wM=hM/Q.mesa.ar;G.hM=hM;const yM=-H/2+G.sy+hM/2+(m?H*.022:H*.045),T=G.T=[];G.yM=yM;
 T.push({T:Q.mesa,w:G.wM,k:'mesa',K:paKk([F1,{x:sc(1)+X,y:yM,cb:.35,ct:.1}],[F2-.15,{r:-.012,cb:.6}],[F2+.45,m?{x:sc(2)-W*.24,y:-H*.36,s:.40,r:-.05,z:30}:{x:sc(2)+X-Math.min(W*.20,H*.40),y:-H*.27,s:.42,r:-.06,z:0}],[F2+.6,{z:0}])});
 T.push({T:Q.tira,w:G.wM,k:'tira',K:paKk([0,{ct:0,cb:0}])});
 /* el plato: vacío en el acero, lleno, a la mesa y comido */
 const hv=G.hv=H*(m?.62:.70);{const Wp=Math.max(W*1.04,hv*1.5),Hp=Wp/1.5;G.fm={x:sc(3),y:-H/2+hv*.50-Hp*(.555-.5),w:Wp,h:Hp};const D=Math.min(Wp*(m?.385:.365),H*(m?.40:.52));G.dp=m?Math.min(W*.74,H*.40):Math.min(W*.36,H*.66);const xp=X,yp=m?-H*.085:H*.045,mx=G.fm.x,my=G.fm.y+Hp*(.560-.5);
  G.P=paKk([F2+.05,{x:sc(2)+W*.95,y:yp,r:.9,s:1,z:0,ct:1,cb:0}],[F2+.62,{x:sc(2)+xp,y:yp,r:0},'o'],[F3-.45,{}],[F3-.20,{z:70}],[F3+.55,{x:mx,y:my,z:46,s:D/G.dp,cb:1}],[F3+.80,{z:0},'i']);
  G.Ma=paKk([F2+.55,{x:sc(2)+xp,y:yp-H*.95,z:60}],[F2+.98,{y:yp},'o'],[F2+1.62,{y:yp}],[F2+2.1,{y:yp-H*1.05}])}
 {const Wp=Math.max(W*1.04,hv*1.78),Hp=Wp*.5625;G.fc={x:sc(8),y:-H/2+hv*.53-Hp*(.52-.5),w:Wp,h:Hp};const ar=Q.dia1.ar,w=m?Math.min(W*.66,hv*.42/ar):Math.min(W*.29,hv*.64/ar),h=w*ar,cy=-H/2+hv*(m?.56:.49),x=sc(8);T.push({T:Q.dia1,w,cl:.55,K:paKk(...paCae(F9+1.05,x,cy,-.035),[F9+2.05,{}],[F9+2.55,m?{x:x-W*.05,y:cy-h*.50,r:-.045}:{x:x-w*.54,r:-.03}])});T.push({T:Q.dia28,w,cl:.62,k:'dia28',K:paKk(...paCae(F9+2.75,m?x+W*.04:x+w*.54,m?cy+h*.52:cy+h*.02,0))})}
 /* dos días */
 {const w=m?Math.min(W*.445,H*.27):Math.min(W*.215,H*.42),ds=m?W*.235:w*.565,y=m?-H*.165:-H*.02,x=sc(4)+(m?0:X);G.y4=y-w*Q.d1.ar/2+w*.045;T.push({T:Q.d1,w,K:paKk(...paCae(F4+.75,x-ds,y,-.016,{ct:0}))});T.push({T:Q.d2,w,K:paKk(...paCae(F4+1.45,x+ds,y+w*(Q.d2.ar-Q.d1.ar)/2,.014,{ct:0}))})}
 /* las 32: lo tuyo arriba y lo de fuera abajo, cara a cara */
 {const co=m?4:8,fi=32/co,y0=m?H*.275:H*.305,y1=H-pie-(ph?10:18),rh=(y1-y0)/fi,ar=Q.p0.ar,w=Math.min((W-2*M.pad)/co*.93,rh*.84/ar),cw=Math.min((W-2*M.pad)/co,w*1.22);G.g=[];G.wg=w;G.ar=ar;PA_P.forEach((p,i)=>{/* orden de arriba abajo: sostén, proceso, presión, fuerzas */const b=[1,0,2,3][i>>3],k=i%8,c=k%co,f=b*(8/co)+Math.floor(k/co);G.g.push({x:sc(5)+(c-(co-1)/2)*cw,y:-H/2+y0+(f+.5)*rh+(b>1?rh*.10:-rh*.06),r:(azar(i+2)-.5)*.045});T.push({T:Q['p'+i],w,pz:i})})}
 /* tres prioridades */
 {const ar=Q.t0.ar,w=m?Math.min(W*.50,H*.193/ar):Math.min(W*.235,H*.40);[0,1,2].forEach(i=>{const x=sc(5)+(m?(i%2?1:-1)*W*.13:(i-1)*w*1.16),y=m?H*.075+(i-1)*w*ar*1.03:H*.075+(i===1?-H*.012:0);T.push({T:Q['t'+i],w,K:paKk(...paCae(F6+.85+i*.24,x,y,[-.05,.02,.045][i]),[F7-.1,{}],[F7+.5,{y:y+H*.0}])})})}
 /* el plan sale de una impresora que está fuera de la pantalla */
 {const h=m?H*.565:H*.96,w=Math.min(h/Q.plan.ar,m?W*.80:W*.40),hh=w*Q.plan.ar,y=m?-H/2+M.pad+hh/2+6:-H/2+hh/2+H*.015;G.pl={x:sc(6)+X,y,hh};T.push({T:Q.plan,w,k:'plan',K:paKk([F7,{x:sc(6)+X,y,ct:.05,cb:.7}])})}
 /* cuatro semanas */
 {const w=m?Math.min(W*.43,H*.27):Math.min(W*.215,H*.40),ar=Q.w0.ar,cy=m?H*.03:H*.10;G.y7=[];G.ww=w;[0,1,2,3].forEach(i=>{const c=m?i%2:i,f=m?i>>1:0,x=sc(7)+(m?(c-.5)*W*.475:(c-1.5)*w*1.09),y=cy+(m?(f-.5)*w*ar*1.16:0);if(!c)G.y7.push(y-w*ar/2+w*.045);T.push({T:Q['w'+i],w,se:i,K:paKk(...paCae(F8+.7+i*.16,x,y,(azar(i+9)-.5)*.03,{ct:0}))})})}
 /* la cuenta */
 {const ar=Q.cuenta.ar;paF.style.width=(m?W-2*M.pad:W*.44)+'px';paF.style.left=(m?M.pad:M.pad+W*.018)+'px';paFh.style.fontSize=(m?Math.min(W*(tb?.090:.112),H*.056):lim(Math.min(W*.058,H*.105),26,118))+'px';paFp.style.fontSize=(m?Math.min(W*(tb?.034:.043),H*.0225):lim(W*.0165,14.5,30))+'px';const fh=paF.offsetHeight,ft=m?H-pie-14-fh:Math.max(M.pad+26,(H-pie*.5-fh)/2);paF.style.top=ft+'px';const hc=m?H*.84-G.sy:H-G.sy-(baj?8:H*.03),w=m?Math.min(hc/ar,Math.max((ft-14-G.sy)/ar,W*.70),W*.86):Math.min(hc/ar,W*.375),h=w*ar,y=-H/2+G.sy+h/2+4;G.xc=m?0:W*.25;G.cu={x:sc(9)+G.xc,y,w,h,y2:m?Math.min(y,-H/2+ft-12-h/2):y};T.push({T:Q.cuenta,w,k:'cuenta',K:paKk([F11,{ct:.05,cb:.6,x:sc(9)+G.xc}],[F11+1.75,{y}],[F11+2.35,{y:G.cu.y2}])});T.push({T:Q.tira,w,k:'tira2',K:paKk([0,{ct:0,cb:0}])})}
 /* títulos */
 const zt={l:m?{x:M.pad,y:H*.665,w:an,h:H-pie-14-H*.665}:{x:M.pad+W*.018,y:M.pad+30,w:W*.445,h:H-pie-M.pad-30},a:{x:M.pad,y:M.pad+(ph?34:baj?4:12),w:an,h:m?H*.265-M.pad-34:H*.285-M.pad-12},b:{x:m?M.pad:W*.07,y:H*(m?.63:.675),w:m?an:W*.86,h:H-pie-10-H*(m?.63:.675)}},fz={l:ph?W*.098:tb?W*.084:lim(Math.min(W*.050,H*.092),24,104),a:ph?W*.082:tb?W*.072:lim(Math.min(W*.043,H*.078),22,92),b:ph?W*.112:tb?W*.096:lim(Math.min(W*.062,H*.112),24,130)},sb=ph?lim(W*.042,14,18):tb?W*.031:lim(Math.min(W*.0155,H*.030),13.5,30);G.fz={};
 for(let v=0;v<2;v++)for(const g of paGs){const z=zt[g.t[4]];g.p.style.fontSize=sb+'px';g.m.style.fontSize=sb*(ph?.93:.92)+'px';g.e.style.width=z.w+'px';const ex=(g.t[1]?g.p.offsetHeight+sb*.55:0)+(g.t[5]?sb*1.55:0);fz[g.t[4]]=Math.min(fz[g.t[4]],paArma(g.h,g.t[0],z.w,z.h-ex,fz[g.t[4]],17))}
 for(const g of paGs){const z=zt[g.t[4]];g.e.style.left=z.x+'px';const h=g.e.offsetHeight;g.e.style.top=(g.t[4]==='l'&&!m?z.y+(z.h-h)*.46:g.t[4]==='a'?z.y+Math.max(0,(z.h-h)*.5):z.y+Math.max(0,(z.h-h)*(m?.25:.6)))+'px'}
 {const z=zt.a;paPz.e.style.left=z.x+'px';paPz.e.style.width=z.w+'px';paPz.p.style.fontSize=sb+'px';paPz.m.style.fontSize=sb*.92+'px';G.za=z;G.fa=fz.a;paPz._i=-1}
 paNo.style.fontSize=(ph?lim(W*.048,15,21):tb?W*.040:lim(W*.0205,17,40))+'px';/* que quepa entre el cuchillo y el borde */tecla(paNo.firstChild,PA_NOTA,99);const nw=paNo.offsetWidth,nx=W*(m?.415:.19);if(nw>nx)paNo.style.fontSize=parseFloat(paNo.style.fontSize)*nx/nw+'px'}
let paIk='',paTq=0;Promise.all(['400 40px TQ','500 40px TQ','40px MANO'].map(f=>document.fonts.load(f,'aÁ1'))).then(()=>{paTq=1;if(paV>0)paMedir()});
/* ── posición de la raya y del papel blanco ── */
const paPo2=(e,y,v=1)=>e.forEach(x=>{const k=v>0?y.toFixed(1)+'|'+v.toFixed(2):'';if(x._k===k)return;x._k=k;x.style.visibility=v>0?'visible':'hidden';if(v>0){x.style.transform=`translateY(${y.toFixed(1)}px)`;x.style.opacity=v}});
/* papel que sale a tirones, línea a línea */
const paTir=(t,n)=>{t=lim(t)*n;const k=Math.floor(t);return Math.min(1,(k+sua((t-k)*1.7))/n)};
function paPinta(u,dt){const G=paM,m=G.m,ea=(a,d)=>sua((u-a)/d),eo=(a,d)=>oq((u-a)/d),ei=(a,d)=>{const t=lim((u-a)/d);return t*t};pa.style.opacity=paO;paTe+=dt;paDt=dt;
 /* ── la raya ── */
 let L=H+4;L=mix(L,H/2,ea(.55,.55));L=mix(L,G.L0,ea(KA-.05,.5));L=mix(L,G.L1,ea(KD+.05,.5));L=mix(L,G.L2,ea(KE,.5));L=mix(L,G.sy,ea(KT-.05,.5));L=mix(L,-6,ea(F2-.15,.45));if(u>F10-.2)L=mix(-6,H/2,ea(F10+.12,.46));if(u>F11-.1){L=mix(H/2,G.sy,ea(F11,.5))}
 let R=[0,L,W,H],bl=1;const X1=W/2+G.X;if(u>KT){const t=ea(KT+.05,.55);R=[mix(0,X1-G.wM/2,t),L,mix(W,X1+G.wM/2,t),H];bl=u<KT+.75?1-lim((u-KT-.62)/.10):0}
 if(u>F10-.2){const q=G.r28,t=ea(F10,.55);R=q&&u<F10+.6?[mix(q[0],0,t),mix(q[1],H/2,ea(F10+.20,.38)),mix(q[2],W,t),mix(q[3],H,t)]:[0,L,W,H];bl=u>F10-.02?1:0;if(u<F10+.6)L=Math.min(L,R[1])}
 if(u>F11){const t=ea(F11+.05,.55),w=G.cu.w,X2=W/2+G.xc;R=[mix(0,X2-w/2,t),L,mix(W,X2+w/2,t),H];bl=u<F11+.72?1-lim((u-F11-.62)/.10):0}
 paN.style.clipPath=`inset(0 0 ${Math.max(0,H-L).toFixed(1)}px 0)`;paN.style.visibility=L>-5?'visible':'hidden';paB.style.visibility=bl>0?'visible':'hidden';paB.style.opacity=bl;paB.style.clipPath=`inset(${R[1].toFixed(1)}px ${(W-R[2]).toFixed(1)}px ${(H-R[3]).toFixed(1)}px ${R[0].toFixed(1)}px)`;
 /* ── contexto ── */
 {const h=paTi[0]._h,t=ea(.05,.5),f=ei(KA-.10,.50);paPo2(paTi,H/2-h*.545+(1-t)*h*.18+f*H*1.1,u<KA+.45?t:0)}
 const lb=ea(1.0,.25)*(1-(m?ea(KA-.15,.1):ea(KD-.05,.2))),dy=m?paTi[0]._h*.62:G.ph?7:10;paPo2(paCo,L-paCo[0]._h-dy,lb);paPo2(paSa,L+dy,lb);
 /* el camarero: la bandeja (rim) marca dónde se apoya cada frase */
 {const fu=H+30,P=paP.map(e=>e[0]._h),gp=G.ph?14:H*.030,arr=G.L0,ab=Math.min(H-G.pie-10+gp,G.L0+(H-G.L0)*.5+P[2]/2+gp);let r=fu,y=[-1,-1,-1],v=[0,0,0];const a1=KA+.55;
  /* 1 · la frase baja de cocina y se posa en el plato */if(u>KA+.05&&u<KB+.02){r=mix(fu,arr,eo(KA+.15,.55));const g=mix(-P[0]-20,arr-gp-P[0],sua(lim((u-KA-.1)/.5)));const re=u>a1?Math.sin(Math.min(1,(u-a1)/.35)*Math.PI*2)*Math.exp(-(u-a1)*9)*9:0;r+=re;y[0]=g+re;v[0]=1;const s=ei(KB-.42,.42);r+=s*(H-arr+P[0]+60);y[0]+=s*(H-arr+P[0]+60)}
  /* 2 · sube desde la sala: vuelve a cocina */if(u>=KB+.02&&u<KC){const q=eo(KB+.05,.75),tp=G.ph?H*.40:H*.46;r=mix(H+P[1]+60,tp,q);y[1]=r-gp-P[1];v[1]=1;const s=ei(KC-.42,.42);y[1]-=s*(tp+40);r+=ea(KC-.36,.36)*(H-tp+60)}
  /* 3 · sale por el pase y se queda en la sala */if(u>=KC&&u<KD+.1){const q=ea(KC,.42),b=ea(KC+.42,.55);r=mix(mix(fu,arr,eo(KC,.42)),ab,b);y[2]=mix(mix(-P[2]-20,arr-gp-P[2],q),ab-gp-P[2],b);v[2]=1;const s=ei(KD-.38,.42);r+=s*H*.8;y[2]+=s*H*.8}
  paP.forEach((e,i)=>paPo2(e,y[i],v[i]));const vis=r<H+20;paA.style.visibility=vis?'visible':'hidden';if(vis)paA.style.transform=`translate(${((W-G.wA)/2).toFixed(1)}px,${(r-G.ri).toFixed(1)}px)`}
 /* para quién: cada frase sale del pase, como un tiquet */
 {const e=eo(KD+.2,.45),s=ei(KE-.1,.3);paPo2(paPq,mix(-paPq[0]._h-10,(G.L1+M.pad+12-paPq[0]._h)/2,e)-s*G.L1*1.2,u>KD+.15&&u<KE+.25?1:0);
  paLi.forEach((q,i)=>{const h=q[0]._h,t0=KD+.45+(3-i)*.38,d=G.zl[0]+(i+.5)*G.hs-h/2,t=eo(t0,.5),x=ei(KE-.12+(3-i)*.05,.42);paPo2(q,mix(G.L1-h-6,d,t)+x*H,u>t0&&u<KE+.6?1:0)})}
 /* el objetivo */
 {const e=eo(KE+.30,.5),s=ea(KT-.12,.3),h=paOj[0]._h,z0=G.L2,z1=H-G.pie;paPo2(paOe,mix(-paOe[0]._h-8,(G.L2+(G.ph?26:M.pad*.4)-paOe[0]._h)/2,e)-s*G.L2,u>KE+.25&&u<KT+.3?1:0);paPo2(paOj,mix(L-h,z0+(z1-z0-h)/2,eo(KE+.38,.6))+ei(KT-.14,.34)*H,u>KE+.38&&u<KT+.3?1:0)}
 /* lo que ganas */
 paVa.forEach((e,i)=>{const k=ea(F10+.42+i*.5,.3)*(1-ea(F11-.18,.18));paPo2([e],e._y+(1-ea(F10+.42+i*.5,.4))*18*(i?-1:1)*-1,k);if(k>0)[...e.lastChild.children].forEach((q,j)=>{const a=ea(F10+.62+i*.5+j*.14,.28);if(q._a!==a){q._a=a;q.style.opacity=a;q.style.transform=a<1?`translateY(${((1-a)*.6).toFixed(2)}em)`:''}})});
 /* ── títulos sobre el acero ── */
 const el=u>F5+1.2&&u<F5+4.45;if(!el&&paSel>=0||Peli.on)paSel=-1;paSv+=((paSel>=0?1:0)-paSv)*(1-Math.exp(-dt*12));if(paSv<.004)paSv=0;const so=paSv>0;
 for(const g of paGs){const b=g.t[3],a=g.t[2]+(m&&g===paGs[0]?.62:0),e=lim((u-a)/.42),s=lim((u-b+.16)/.24),k=so&&g.t[4]==='a'?1:s;meLin(g.h,e,k);const o=sua((u-a-.22)/.28)*(1-sua(k*1.6)),q=(o*100|0);if(g._o!==q){g._o=q;for(const x of[g.p,g.m]){x.style.opacity=o;x.style.visibility=o>0?'visible':'hidden'}}}
 {const g=paPz;if(paSel>=0&&g._i!==paSel){g._i=paSel;const p=PA_P[paSel];g.m.textContent=PA_I.de[paSel>15?1:0];g.p.textContent=p[2];const z=G.za,sb=g.p.offsetHeight*1.45+g.m.offsetHeight;paArma(g.h,'*'+p[1]+(paSel>15?'*':'.*'),z.w,z.h-sb,G.fa,17);g.e.style.top=z.y+Math.max(0,(z.h-g.e.offsetHeight)*.5)+'px';paSv=.01}meLin(g.h,lim(paSv*1.1),0);const o=lim(paSv*1.4-.3);for(const x of[g.p,g.m]){x.style.opacity=o;x.style.visibility=o>0?'visible':'hidden'}if(!so)g._i=-1}
 /* notas de la libreta */
 {const t=u-F3-1.55,o=(1-ea(F4-.25,.2))*(t>0?1:0);paNo.style.opacity=o;if(o>0){tecla(paNo.firstChild,PA_NOTA,quieto?99:Math.floor(t/1.05*52));flecha(paNo,sua((t-.95)/.25))}}
 /* ── final ── */
 {const t0=F11+(m?2.15:1.55);[...paF.children].forEach((e,i)=>{const k=sua((u-t0-i*.13)/.4);e.style.opacity=k.toFixed(3);e.style.visibility=k>0?'visible':'hidden';e.style.transform=k<1?`translateY(${((1-k)*16).toFixed(1)}px)`:''})}
 $('volver').style.color='#fff';if(u<KT-.1)paCalienta();
 if(u>KT-.1&&(u<F10+.62||u>F11-.02))paDib(u,dt);paG.style.visibility=u>KT-.1?'visible':'hidden'}
/* mientras se lee el contexto, se van subiendo los papeles y las fotos a la gráfica, de uno en uno: así el show no da tirones */
function paCalienta(){if(!paW)paCrea();if(!paW)return;for(const k in paFo){const F=paFo[k];if(F.c&&!F.tx){paTex(F,0,k==='acero');return}}for(const k in paQ){const T=paQ[k];if(T.c&&!T.tx){paTex(T);return}}}
/* ── la escena ── */
function paDib(u,dt){if(!paW)paCrea();const g=paW,G=paM,m=G.m,ea=(a,d)=>sua((u-a)/d);if(!g||!paFo.acero||!paFo.acero.c)return;
 /* si el aparato no llega, baja la resolución */paLe=mix(paLe,dt*1000||16,.06);if(paLe>27&&paCa>1&&!document.hidden){paCa-=.5;paLe=16}const K=Math.min(devicePixelRatio||1,paCa),cw=Math.round(W*K),ch=Math.round(H*K);if(paG.width!==cw||paG.height!==ch){paG.width=cw;paG.height=ch}g.viewport(0,0,cw,ch);
 /* cámara */const S=G.sc;let cx=0,cy=0,cs=1;const via=[[F2-.10,.62,2],[F3-.30,.80,3],[F4-.25,.60,4],[F5-.20,.55,5],[F7-.15,.55,6],[F8-.15,.55,7],[F9-.20,.70,8]];for(const[a,d,k]of via)cx=mix(cx,S(k),ea(a,d));if(u>F10+.3)cx=S(9);
 /* en la mesa 7, hasta la libreta; en el cierre, un poco más cerca */{const n=ea(F3+1.15,.85)*(1-ea(F4-.3,.3)),f=G.fm;cx+=n*f.w*(m?.265:.055);cy+=n*f.h*(m?-.02:-.035);cs+=n*(m?.10:.09);const q=ea(F9+.3,3.4)*(u<F10+.5?1:0);cs+=q*.045}
 paR.sx+=(paR.x-paR.sx)*.06;paR.sy+=(paR.y-paR.sy)*.06;cx+=paR.sx*9;cy+=paR.sy*7;for(const[i,[,,q]]of PA_G.entries()){const t=u-(F5+4.75+i*1.35)-.30;if(t>0&&t<.5)cy+=Math.sin(t*60)*Math.exp(-t*11)*(q===2?5:11)}
 /* luz: se enciende con un parpadeo, se abre con las 32 y el dueño la apaga */let E=u<F1?lim((u-KT-.05)/.25)*(.55+.45*Math.sign(Math.sin(u*70)+.4))*(u<KT+.42?1:0)+(u>=KT+.42?1:0):1;let Wd=1+1.5*ea(F5-.1,.5)*(1-ea(F7-.1,.5))+1.4*ea(F8-.1,.5)*(1-ea(F9-.2,.4));const lx=G.X*(1-ea(F5-.2,.5)*(1-ea(F7-.1,.5))-ea(F8-.1,.5)*(1-ea(F9-.2,.4)));let Ef=1;if(u>F9&&u<F10+.7){const a=u-F10+.55;if(a>0)Ef=a<.10?1:a<.16?.25:a<.22?.8:.10}
 const C={x:cx,y:cy,s:cs};G.cam=C;g.uniform4f(paU.uC,cx,cy,cs,H*1.75);g.uniform4f(paU.uV,W,H,lx,G.OO);g.uniform1f(paU.uE,E);g.uniform1f(paU.uW,Wd);g.uniform1f(paU.uA,1);g.uniform1f(paU.uQ,0);
 /* acero */{const F=paFo.acero;paTex(F,0,true);g.uniform1f(paU.uM,2);const hw=W/2/cs+20,hh=H/2/cs+20,n=Math.ceil(Math.max(1100,H*1.06/F.ar)/G.OO),tw=G.OO*(n%2?n:n+1),th=tw*F.ar;paCu(cx,cy,hw,hh,0,0,[0,0,0,0],[(cx-hw)/tw+.5,(cy-hh)/th+.5,(cx+hw)/tw+.5,(cy+hh)/th+.5]);paTr()}
 /* las dos mesas */for(const[f,F]of[[G.fm,paFo.mesa7],[G.fc,paFo.cierre]]){if(!F.c||Math.abs(f.x-cx)>f.w/2+W*.85)continue;g.uniform1f(paU.uM,8);g.uniform2f(paU.uL,.22,.001);paCu(f.x,0,f.w/2+W*.26,H*.9,0,0);paTr();paTex(F);g.uniform1f(paU.uM,7);g.uniform1f(paU.uE,F===paFo.cierre?Ef:1);g.uniform2f(paU.uL,.10,.05);paCu(f.x,f.y,f.w/2,f.h/2);paTr();g.uniform1f(paU.uE,E);
  /* abajo se funde a negro: ahí va el texto */const y0=-H/2+H*(m?.555:.560),y1=-H/2+H*(m?.65:.70);g.uniform1f(paU.uM,8);g.uniform2f(paU.uL,.22,(y1-y0)/(H*1.2));paCu(f.x,y0+H*.6,f.w/2+W*.26,H*.6);paTr()}
 /* donde el título va arriba, el acero se apaga por arriba */{const k=Math.max(ea(F5-.1,.4)*(1-ea(F7-.2,.4)),ea(F8-.1,.4)*(1-ea(F9-.2,.4)));if(k>0){g.uniform1f(paU.uM,8);g.uniform1f(paU.uA,.80*k);g.uniform2f(paU.uL,.0001,.62);paCu(cx,cy-H*.52,W*.7,H*.52);paTr();g.uniform1f(paU.uA,1)}}
 /* papeles */
 const via2=[];for(const t of G.T){let p;if(t.pz!=null)p=paPieza(t.pz,u);else if(t.k==='mesa'){if(u<KT+.55||u>F4)continue;p=paKf(t.K,u);if(u<F1+1.2)p.y=mix(-H/2+G.sy-G.hM/2,G.yM,paTir((u-KT-.62)/1.05,9))}
  else if(t.k==='tira'){if(u<KT+.55||u>F1+1.1)continue;p=paKf(t.K,u);const a=mix(-H/2+G.sy,G.yM+G.hM/2,paTir((u-KT-.62)/1.05,9)),h=t.w*t.T.ar;p.x=S(1)+G.X;p.y=a+h/2+1+Math.pow(lim((u-KT-1.30)/.40),2)*H*1.3}
  else if(t.k==='cuenta'){if(u<F11)continue;p=paKf(t.K,u);p.x=G.cu.x;if(u<F11+1.75)p.y=mix(-H/2+G.sy-G.cu.h/2,G.cu.y,paTir((u-F11-.62)/.95,13))}
  else if(t.k==='tira2'){if(u<F11+.5||u>F11+2.1)continue;p=paKf(t.K,u);const a=mix(-H/2+G.sy,G.cu.y+G.cu.h/2,paTir((u-F11-.62)/.95,13)),h=t.w*t.T.ar;p.x=G.cu.x;p.y=a+h/2+1+Math.pow(lim((u-F11-1.30)/.40),2)*H*1.3}
  else if(t.k==='plan'){if(u<F7-.1)continue;p=paKf(t.K,u);p.y=mix(-H/2-G.pl.hh/2-20,G.pl.y,paTir((u-F7-.25)/1.35,16))}
  else{p=paKf(t.K,u);if(u<t.K[0][0])continue}
  if(!p||p.al<=0||Math.abs(p.x-cx)>W/2/cs+t.w*p.s+H*.3)continue;if(t.se!=null)paMano(t.T,[['ok',t.T.TW*.38,t.T.Hh*.80,t.T.TW*.20]],Math.round(lim((u-F8-1.45-t.se*.26)/.24)*8));if(t.k==='dia28'){const h=t.w*t.T.ar,x=(p.x-cx)*cs+W/2,y=(p.y-cy)*cs+H/2;G.r28=[x-t.w/2*cs,y-h/2*cs,x+t.w/2*cs,y+h/2*cs]}via2.push([p.z,t,p])}
 const car=(x,y,w)=>{const h=Math.max(16,H*.027);g.uniform1f(paU.uM,3);g.uniform1f(paU.uA,1);g.uniform4f(paU.uB,w/2,h/2,0,0);g.uniform4f(paU.uZ,9,20,0,0);g.uniform2f(paU.uL,.35,.8);paCu(x,y,w/2,h/2,0,0,[30,30,30,40]);paTr();g.uniform1f(paU.uM,4);paCu(x,y,w/2,h/2,0,0);paTr()};
 via2.sort((a,b)=>a[0]-b[0]);const pinta=q=>paPapel(q[1].T,q[1].w,q[2],q[1].pz!=null&&paSv>0?mix(.12,q[1].pz===paSel?.9:-.62,paSv):q[1].cl||.12);via2.filter(q=>q[0]<6).forEach(pinta);
 /* carriles */if(u>F4-.4&&u<F5+.5)car(S(4)+(m?0:G.X+W*.09),G.y4,m?W*1.1:W*.66);if(u>F8-.4&&u<F9+.5)for(const y of G.y7)car(S(7),y,W*1.2);
 /* el plato y las manos */
 if(u>F2&&u<F4+.4){const p=paKf(G.P,u),me=ea(F3+.10,.5),q1=lim((u-F2-.98)/.55),q2=lim((u-F3-1.25)/.75);p.sy=mix(1,.93,me);p.so=.62;const F=paFo;paFoto(q2>0?F.plato1:F.plato0,p.x,p.y,G.dp,p,q2>0?F.plato2:q1>0?F.plato1:null,q2>0?q2:q1,me>0?mix(1,.90,me):0)}
 via2.filter(q=>q[0]>=6).forEach(pinta);
 if(u>F2+.5&&u<F2+2.15){const p=paKf(G.Ma,u),w=G.dp*1.62,a=paFo.manos;p.so=.40;const t=lim((u-F2-.98)/.6);p.x+=Math.sin(t*15)*w*.010;p.y+=Math.sin(t*22+1)*w*.008;/* la punta de las pinzas cae en el centro del plato */paFoto(a,p.x+w*.02,p.y-w*a.ar*.40,w,p)}
 /* la nota a mano, junto a la libreta */{const f=G.fm,q=(a,b)=>[(f.x+f.w*(a-.5)-cx)*cs+W/2,(f.y+f.h*(b-.5)-cy)*cs+H/2],n=q(m?.79:.805,m?.555:.545);paNo.style.transform=`translate(${n[0].toFixed(1)}px,${n[1].toFixed(1)}px) rotate(-3deg)`}}
/* una de las 32: cae en su sitio, golpea o recibe el golpe, y se va */
function paPieza(i,u){const G=paM,h=G.g[i],n=i>15,p={...PA0,x:h.x,y:h.y,r:h.r,cb:.42,ct:.18};if(u<F5-.6||u>F6+1.1)return null;
 const o=n?F5+2.5+(i-16)*.045:i<8?F5+.35+i*.085:F5+1.10+(i-8)*.055,t=lim((u-o)/.42);if(t<=0)return null;const e=1-t,a=e*e*e;if(n){p.y+=a*H*1.1;p.z=a*H*.10;p.r+=a*(azar(i)-.5)*2}else{p.y-=a*H*1.0;p.z=a*H*.36;p.r+=a*(azar(i)-.5)*2.4;p.rx=-a*.7}
 PA_G.forEach(([b,w,q],k)=>{const t0=F5+4.75+k*1.35,t=(u-t0)/.30,B=G.g[w];if(i===b&&t>0){const im=u-t0-.30,ha=lim(t),x=B.x+(h.x-B.x)*.10,y=B.y+G.wg*G.ar*.55,vu=im>0?sua((im-(q===2?.0:.62))/.38):0,f=ha*ha*(1-vu);p.x=mix(h.x,x,f);p.y=mix(h.y,y,f);p.z=Math.sin(Math.PI*ha)*H*.10+(im>0?Math.sin(Math.PI*vu)*H*.09:0)+(f>.98?5:0);p.r+=Math.sin(ha*Math.PI)*.5}
  if(i===w&&u>t0+.30){const s=u-t0-.30,d=Math.exp(-s*4.2);if(q===0){p.r+=Math.sin(s*42)*.13*d+.10*sua(s*4);p.x+=Math.sin(s*50)*6*d;p.cb+=.5*sua(s*3)}else if(q===1){const c=s*1.5;p.r+=c*1.5;p.rx=c*2.6;p.y+=c*c*H*1.15;p.x+=c*G.wg*.35;p.z=6+Math.sin(Math.min(1,c)*Math.PI)*H*.12;if(c>1.3)p.al=0}else{p.r+=Math.sin(s*48)*.022*d}}});
 /* la que se toca sube hacia ti; las demás se apartan un poco */if(paSv>0&&i===paSel){const z=paSv*H*.24,k=1-z/(H*1.75),C=G.cam||p;p.x=C.x+(p.x-C.x)*k;p.y=C.y+(p.y-C.y)*k;p.z+=z;p.r*=1-paSv;p.cb+=.25*paSv}
 /* fuera las que no se tocan */const f=lim((u-F6-.02-Math.hypot(h.x-G.sc(5),h.y)/W*.25)/.5);if(f>0){const d=f*f,a=Math.atan2(h.y,h.x-G.sc(5))+(azar(i+7)-.5)*.5;p.x+=Math.cos(a)*d*W*.95;p.y+=Math.sin(a)*d*H*1.25;p.z+=d*H*.25;p.r+=d*(azar(i)-.5)*5;p.rx+=d*1.2;if(f>=1)return null}return p}
/* tocar una pieza la levanta y dice qué es; la película espera */
pa.addEventListener('click',e=>{if(!paM||!paM.cam||e.target.closest('a,button'))return;const u=paPo;if(u<F5+1.2||u>F5+4.45){return}const C=paM.cam,x=(e.clientX-W/2)/C.s+C.x,y=(e.clientY-H/2)/C.s+C.y,hw=paM.wg*.56,hh=paM.wg*paM.ar*.66,n=u>F5+3.1?32:16;let k=-1;for(let i=0;i<n;i++){const g=paM.g[i];if(Math.abs(x-g.x)<hw&&Math.abs(y-g.y)<hh)k=i}if(k>=0){Peli.on=false;Peli.par=true;if(k!==paSel){paSel=k;paPz._i=-1;paSv=Math.min(paSv,.02)}}else if(paSel>=0)paSel=-1});
pa.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){paR.x=e.clientX/W*2-1;paR.y=e.clientY/H*2-1;if(paM&&paM.cam){const u=paPo;pa.style.cursor=u>F5+1.2&&u<F5+4.45?'pointer':''}}});
/* ── guion ── */
const guion3=()=>{const U=(...h)=>h.map(([u,s])=>[u*MU,s]),q=(a,s,h)=>[[a,s],[a,h]];return[U(...q(1.18,2.9,1.2)),U(...q(KA+.95,1.7,2.5)),U(...q(KB+.92,1.9,1.3)),U(...q(KC+1.0,2.1,1.4)),U(...q(KD+2.15,4.4,1.5)),U(...q(KE+1.02,1.8,2.1)),
 U([KT+.62,1.4],...q(F1+1.25,2.6,1.3)),U(...q(F2+2.15,4.4,.6)),U([F3+1.2,2.4],[F3+2.75,3.4],[F3+2.75,1.9]),U(...q(F4+2.0,3.2,2.0)),U(...q(F5+2.0,3.4,1.3),...q(F5+4.0,2.8,1.3)),U(...q(F5+5.55,2.4,.8),...q(F5+6.9,2.0,.8),...q(F5+8.2,2.0,.8)),
 U(...q(F6+1.75,2.8,1.8)),U(...q(F7+1.95,3.4,2.8)),U(...q(F8+2.65,4.2,1.0)),U(...q(F9+1.7,3.4,1.0),...q(F9+3.25,2.4,2.2)),U(...q(F10+2.2,3.4,3.2)),U([F11+1.7,3.0],[F11+1.7,1.2],[PZ,2.4],[PZ,1])]};
function paPaso(dt){if(sec!==3||C<R.fin){pa.hidden=true;return false}
 if(hacia<0){if(paV<=0){pa.hidden=true;return false}paO=Math.max(0,paO-dt/.35);pa.style.opacity=paO;if(paO<=0){paV=0;paO=1;pa.scrollTop=0;pa.hidden=true;return false}return true}
 pa.hidden=false;if(paV===0){paCarga();pa.scrollTop=0;paPo=0;paSel=-1;paMedir();peInicia(pa,guion3());pa.focus({preventScroll:true})}paV+=dt;
 const o=peY()/(H*MU),k=quieto?1:1-Math.exp(-dt*10);paPo+=(o-paPo)*k;if(Math.abs(o-paPo)<.0008)paPo=o;paPinta(paPo,dt);return true}
window.ggPa=u=>{paCarga();li.hidden=me.hidden=yo.hidden=true;ggSec(3,R.fin);hacia=1;pa.hidden=false;paO=1;paMedir();paV=9;peInicia(pa,guion3());Peli.on=false;Peli.par=true;paPo=u;pa.scrollTop=u*H*MU;for(let i=0;i<3;i++)paPinta(u,.02);pePaso(0)};
window.ggPaL=()=>!!paFo.cierre&&Object.values(paFo).every(f=>f.c)&&paTq===1;window.ggPaC={KA,KB,KC,KD,KE,KT,F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,PZ};window.ggPaToca=i=>{paSel=i;for(let k=0;k<60;k++)paPinta(paPo,.03)};window.ggPaDonde=l=>l.map(i=>{const C=paM.cam,g=paM.g[i];return[(g.x-C.x)*C.s+W/2,(g.y-C.y)*C.s+H/2]});
