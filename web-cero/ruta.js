/* ══ LA CARRETERA ══ (26/12, pedido del dueño: «un efecto de camino»). La cámara baja la vista desde la frase y ahí está el camino, hasta el horizonte: se avanza por él y la historia va pintada en el asfalto,
   alargada como las letras de verdad de una carretera. Al fondo aparece la primera parada. El cierre es el mismo viaje entero, deprisa, con sus fotos a los lados; y la cámara vuelve a levantar la vista.
   Es matemática en la tarjeta gráfica (un plano visto en perspectiva): ni vídeo ni librerías. Unidades: 1 = media calzada. */
const RTX=['Con 21 años','quise saber|qué era','*tener|*algo mío:','un|negocio,','una|responsabilidad,','un porqué.','*Y la primera|*parada fue…'],
 RTP=[['2012','Grado medio'],['2015','Grado superior'],['2017','Los mejores'],['2018','Máster'],['2019','Food truck'],['2020','Covid'],['2021','Mi local'],['2022','Chef en Europa'],['2026','Tres vías']];
const rtS=z=>{z=lim(z);return z*z*(3-2*z)},rtV=170;
/* las curvas: el rumbo del camino a cada distancia */
let rtK=1;const rtC=d=>rtK*(1.9*Math.sin(d*.145)+.9*Math.sin(d*.33+1.1)),rtD=d=>rtK*(1.9*.145*Math.cos(d*.145)+.9*.33*Math.cos(d*.33+1.1));
const rtc=document.createElement('canvas');rtc.className='rt';rtc.setAttribute('aria-hidden','true');
for(const[k,t]of[[6,RTX.map(t=>t.replace(/[*|]/g,m=>m==='|'?' ':'')).join(' ')],[13,RTP.map(p=>p.join(', ')).join('. ')]])foS[k].e.insertAdjacentHTML('beforeend',`<p class="sr">${t}</p>`);
const RT={6:{},13:{},g:null};
const rtArranca=()=>{const g=rtc.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'low-power'});if(!g)return;
 const vs='#version 300 es\nin vec2 a;void main(){gl_Position=vec4(a,0.,1.);}',fs=`#version 300 es
 precision highp float;out vec4 o;uniform vec2 R;uniform float D,hy,h,F,s,lz,K,fi,pi,q;uniform vec4 L[12];uniform sampler2D T;
 float C(float d){return K*(1.9*sin(d*.145)+.9*sin(d*.33+1.1));}
 float az(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){vec2 p=vec2(gl_FragCoord.x,R.y*D-gl_FragCoord.y)/D;float y=p.y-hy;vec3 cie=vec3(.702,.886,.749),sue=vec3(.612,.812,.668),as=vec3(.0667);
  if(y<=0.){o=vec4(cie,1.);return;}
  float z=h*F/y,d=s+z,X=(p.x-R.x*.5)*z/F-(C(d)-C(s)-q*z),e=z/F/D,u=abs(X);
  float nb=1.-exp(-z*.030);vec3 c=mix(sue,cie,clamp(nb*1.5,0.,1.));
  float ca=1.-smoothstep(1.-e,1.+e,u);
  /* el grano del asfalto: es lo que da la velocidad */
  float gr=((az(floor(vec2(X*190.,d*70.)))-.5)*.05+(az(floor(vec2(X*90.,d*34.)))-.5)*.022)*(1.-smoothstep(1.2,5.,z));
  vec3 a=as+gr;
  float bo=smoothstep(.915-e,.915+e,u)*(1.-smoothstep(.945-e,.945+e,u));a=mix(a,vec3(.93),bo*.92);
  float li=1.,tx=0.;
  for(int i=0;i<12;i++){vec4 r=L[i];if(r.y<=0.)break;float t=(d-r.x)/r.y;li*=smoothstep(.18,.30,max(r.x-d,d-r.x-r.y));
   if(t>0.&&t<1.){vec2 k=vec2(X*.5+.5,mix(r.w,r.z,t));float dv=(r.w-r.z)/r.y;tx=textureGrad(T,k,vec2(.5*z/F/D,0.),vec2(0.,dv*z*z/(h*F)/D)).r*(1.-smoothstep(lz*.72,lz,z));}}
  float ra=step(fract(d/1.05),.52)*li*(1.-smoothstep(.022-e,.022+e,u));a=mix(a,vec3(.702,.886,.749),ra*.95);
  /* las letras se apagan antes de llegar a los números de abajo */a=mix(a,vec3(1.),tx*(1.-smoothstep(pi-46.,pi,p.y)));ca*=step(d,fi);
  a=mix(a,cie,clamp(nb*1.15-.12,0.,1.));
  o=vec4(mix(c,a,ca),1.);}`;
 const P=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);if(!g.getShaderParameter(x,g.COMPILE_STATUS)){console.warn(g.getShaderInfoLog(x));return}g.attachShader(P,x)}g.linkProgram(P);if(!g.getProgramParameter(P,g.LINK_STATUS))return;g.useProgram(P);
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);const a=g.getAttribLocation(P,'a');g.enableVertexAttribArray(a);g.vertexAttribPointer(a,2,g.FLOAT,false,0,0);
 RT.g=g;RT.u={};for(const n of['R','D','hy','h','F','s','lz','L','T','K','fi','pi','q'])RT.u[n]=g.getUniformLocation(P,n);RT.ani=g.getExtension('EXT_texture_filter_anisotropic')};rtArranca();
/* un móvil puede quitarle la gráfica a la página al irse a otra app: se vuelve a montar. Sin gráfica, el texto sale escrito */
rtc.addEventListener('webglcontextlost',e=>{e.preventDefault();RT.g=null});rtc.addEventListener('webglcontextrestored',()=>{RT[6].t=RT[13].t=null;rtArranca();rtMide()});
/* pinta en un lienzo aparte lo que va escrito en el suelo. L: rótulos con sus líneas [texto, tamaño] */
function rtEscribe(r,L,paso,d0){const c=document.createElement('canvas'),x=c.getContext('2d'),e=r.e,al=L.map(l=>l.reduce((a,[,f])=>a+f*e*1.02,0)+.10);c.width=1024;c.height=Math.min(4096,Math.ceil(al.reduce((a,b)=>a+b*rtV+8,0)));x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);x.fillStyle='#fff';x.textBaseline='alphabetic';
 let y=4,d=d0;r.L=L.map((l,i)=>{const v0=y;let q=y+.05*rtV;for(const[t,f]of l){const g=t[0]==='*',s=g?t.slice(1):t,k=e*rtV/512;x.save();x.translate(512,q+f*e*rtV*.80);x.scale(1,k);x.font=`${g?700:400} ${f*512}px SG`;const w=x.measureText(s).width,tr=f*512*.045;let X=-(w-tr*(s.length-1))/2;[...s].forEach((ch,j)=>{x.fillText(ch,X+x.measureText(s.slice(0,j)).width-j*tr,0)});x.restore();q+=f*e*1.02*rtV}
  const o=[d,al[i],v0/c.height,(v0+al[i]*rtV)/c.height];y+=al[i]*rtV+8;d+=al[i]+paso;return o});r.fin=d-paso;const g=RT.g;if(!g)return;r.t=r.t||g.createTexture();g.bindTexture(g.TEXTURE_2D,r.t);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texImage2D(g.TEXTURE_2D,0,g.R8,g.RED,g.UNSIGNED_BYTE,c);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);if(RT.ani)g.texParameteri(g.TEXTURE_2D,RT.ani.TEXTURE_MAX_ANISOTROPY_EXT,8)}
/* hy: el horizonte; h: altura de la cámara; F: lente; s: por dónde vamos */
function rtPinta(k,hy,s){const r=RT[k],g=RT.g;r.hy=hy;r.s=s;r.q=mix(rtD(s),(rtC(r.d||0)-rtC(s))/Math.max(1,(r.d||0)-s),k===6?rtS((14-(r.d-s))/8):0);if(rtc.parentNode!==foS[k].e)foS[k].e.insertBefore(rtc,foS[k].e.querySelector(k===6?'.im':'.fr'));foS[k].e.querySelector('.sr').classList.toggle('sg',!g);if(!g)return;const D=Math.min(2,devicePixelRatio||1,Math.sqrt(4.4e6/(W*H))),w=Math.round(W*D),h=Math.round(H*D),u=RT.u;if(rtc.width!==w||rtc.height!==h){rtc.width=w;rtc.height=h}g.viewport(0,0,w,h);g.bindTexture(g.TEXTURE_2D,r.t);
 g.uniform2f(u.R,W,h/D);g.uniform1f(u.D,D);g.uniform1f(u.hy,hy);g.uniform1f(u.h,r.h);g.uniform1f(u.F,r.F);g.uniform1f(u.s,s);g.uniform1f(u.lz,r.lz);g.uniform1f(u.K,rtK);g.uniform1f(u.q,r.q);g.uniform1f(u.fi,k===6?r.d:1e6);g.uniform1f(u.pi,caG.pie?H-caG.pie+4:H);const a=new Float32Array(48);r.L.forEach((l,i)=>a.set(l,i*4));g.uniform4fv(u.L,a);g.uniform1i(u.T,0);g.drawArrays(g.TRIANGLES,0,3)}
/* dónde cae en pantalla algo que está de pie en el mundo: [x, y del suelo, px por unidad] */
const rtMundo=(r,X,d,s,hy)=>{const z=Math.max(.05,d-s),p=r.F/z;return[W/2+p*(X+rtC(d)-rtC(s)-r.q*z),hy+p*r.h,p]};
/* el ancho de un texto, en medias calzadas, a tamaño 1 */
const rtAn=t=>{const x=rtAn.x=rtAn.x||document.createElement('canvas').getContext('2d'),g=t[0]==='*';x.font=`${g?700:400} 100px SG`;const s=g?t.slice(1):t;return x.measureText(s).width/100-(s.length-1)*.045};
function rtMide(){const v=W<H,bj=esBajo();rtK=v?.22:.62;
 for(const k of[6,13]){const r=RT[k];r.F=H*(v?1:1.05);r.h=v?1.62:lim(1.09*H*.73/(W/2-foG.F*2.368*foG.c-M.pad*1.6),1.03,1.6);r.e=v?2.7:2.5;r.ho=H*(v?.30:.27);r.lz=v?13:10}
 {const r=RT[6],cap=v?.52:.36,paso=v?2.1:2.0;rtEscribe(r,RTX.map(t=>{const l=v||t.length>17?t.split('|'):[t.replace(/\|\*?/,' ')],f=Math.min(cap,(v?1.34:1.70)/Math.max(...l.map(rtAn)));return l.map(x=>[x,f])}),paso,v?5.6:5.2);r.a=-1.2;r.d=r.fin+(v?4.2:3.6);r.b=r.d-(v?5.2:3.1)}
 {const r=RT[13];rtEscribe(r,RTP.map(([a,t])=>[['*'+a,v?.55:.46],[t,Math.min(v?.27:.19,(v?1.3:1.7)/rtAn(t))]]),v?2.6:2.4,v?7:6.5);r.a=0;r.b=r.fin+1.5}}
/* 6: p de 0 a 1 = de la primera letra a la primera parada; un poco más despacio al pasar por cada rótulo */
function r6Va(p){const r=RT[6],n=RTX.length;return mix(r.a,r.b,mix(p,rtS(p),.35))}

/* 13: el viaje de vuelta por todo el camino; el año grande de la esquina va con él */
const r13Va=d=>{const r=RT[13],p=lim((d-2.72)/3.45);return mix(r.a,r.b,mix(p,rtS(p),.45))};
const r13Ano=d=>{const Y=FO[13].a,r=RT[13],L=r.L;if(!L||d<1.70)return Y;if(d<2.65)return mix(Y,2012,rtS((d-1.70)/.95));const z=r.lz*.38,s=r13Va(d)+z,A=i=>i>=RTP.length?Y:+RTP[i][0],P=i=>i>=RTP.length?r.b+z:L[i][0]+L[i][1]*.5;if(s<=P(0))return 2012;for(let i=1;i<=RTP.length;i++)if(s<P(i))return mix(A(i-1),A(i),lim((s-P(i-1))/(P(i)-P(i-1))));return Y};
/* ¿este punto de la pantalla cae sobre el asfalto? (para el color de los números de las esquinas y del cursor) */
const rtSobre=(k,x,y)=>{const r=RT[k];if(!r.h||r.hy===undefined||y<=r.hy||rtc.parentNode!==foS[k].e||rtc.style.visibility==='hidden')return false;const z=r.h*r.F/(y-r.hy),s=r.s,d=s+z;return z<9&&Math.abs((x-W/2)*z/r.F-(rtC(d)-rtC(s)-r.q*z))<1};
