/* ══ EL PLATÓ ══ el motor de cine de los apartados (WebGL2). Una cámara, una luz y foco de verdad.
   No hay fondos lisos ni telones: cada plano es una escena iluminada. Tres clases de escena:
   0 oscuro: humo y una luz que pasa por detrás de las letras y saca rayos · 1 pared: un muro de color con luz y la sombra real de las letras
   2 foto: la foto con su profundidad (img/prof): la cámara entra en ella, el título queda DETRÁS de las personas y el fondo se desenfoca
   3 tres fotos · 4 oscuro con cifras flotando · 5 el año que retrocede
   Los planos se encadenan por foco, por una luz que cruza el objetivo, por negro o entrando en el punto verde del titular.
   Cada apartado aporta su guion (plato0.js es el de Trayectoria). Sin WebGL2 o con «reducir movimiento» se ve la versión anterior. */
const Plato=(()=>{
const cv=document.createElement('canvas'),g=quieto?null:cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!g)return null;
cv.id='pt';cv.setAttribute('aria-hidden','true');cv.hidden=true;secc.insertBefore(cv,secc.children[1]||null);
const HF=!!g.getExtension('EXT_color_buffer_float')||!!g.getExtension('EXT_color_buffer_half_float');g.getExtension('OES_texture_float_linear');
const VS=`#version 300 es
out vec2 v;void main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));v=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const COM=`#version 300 es
precision highp float;precision highp int;in vec2 v;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rui(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float humo(vec2 p){float s=0.,a=.5;mat2 m=mat2(1.6,1.2,-1.2,1.6);for(int i=0;i<4;i++){s+=a*rui(p);p=m*p+7.3;a*=.5;}return s;}
vec2 giro(int i,int n,float j){float a=float(i)*2.39996+j,r=sqrt((float(i)+.5)/float(n));return r*vec2(cos(a),sin(a));}
`;
/* ── la escena ── */
const FE=COM+`layout(location=0) out vec4 o;layout(location=1) out vec4 e;
uniform vec2 S;uniform float K,T,TK;uniform int M,NL;uniform vec3 C0,C1;uniform vec4 L,N,Fq,Cm,Op,Lu,Gq,Hq,An;uniform vec3 P3;uniform vec2 Ve;
uniform sampler2D F,D,G1,G2,t0,t1,t2,t3;uniform vec4 r[4],a[4],b[4],c[4];
vec4 lee(int i,vec2 u,float l){u=clamp(u,0.,1.);return i==0?textureLod(t0,u,l):i==1?textureLod(t1,u,l):i==2?textureLod(t2,u,l):textureLod(t3,u,l);}
vec2 enCapa(int i,vec2 p){return (p-r[i].xy-r[i].zw*.5-c[i].xy)/b[i].x/r[i].zw+.5;}
float cubre(int i,vec2 p,float l){vec2 u=enCapa(i,p);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return 0.;float od=lee(i,u,0.).b,k=smoothstep(0.,1.,(a[i].x*(1.+c[i].w)-od)/c[i].w);vec4 s=lee(i,u,l);return (s.r+s.g)*a[i].z*mix(a[i].w,1.,k);}
vec2 mira(vec2 q0,float d){vec2 z=Fq.xy+Fq.zw*.5;return z+(q0-z)/(1.+Cm.z*(.35+d*1.1))-Cm.xy*(d-Cm.w);}
vec3 satu(vec3 x,float s){float m=dot(x,vec3(.299,.587,.114));return mix(vec3(m),x,s);}
void main(){vec2 p=v*S;float j=h1(gl_FragCoord.xy)*6.283;vec3 col=vec3(0),em=vec3(0);vec2 dl=(p-L.xy)/L.z;float d2=dot(dl,dl),luz=L.w*exp(-dot(dl*vec2(.62,1.),dl*vec2(.62,1.))),esc=9.;
 if(M==0||M==4||M==5){float n=humo(p/S.y*N.y+vec2(T*N.z,-T*N.z*.55)+humo(p/S.y*N.y*.7-T*N.z*.4)*1.3),hz=L.w*(.80*exp(-d2*3.2)+.30/(1.+d2*3.4));col=C0*(.6+.5*n)+C1*hz*N.x*mix(1.,n*n*3.4,N.w);
  if(M==4)for(int l=0;l<3;l++){float z=float(l),ce=S.y*(l==0?.075:l==1?.15:.40),bl=l==0?2.6:l==1?.6:4.4;vec2 q=(p-S*.5)*(1.-.02*z*sin(T*.1))+vec2(T*(4.+z*z*9.),T*-(2.+z*3.));vec2 id=floor(q/ce),f=fract(q/ce);float hh=h1(id+z*31.),dg=floor(h1(id+floor(T*(.25+hh*.5)+hh*9.))*10.);if(hh>(l==2?.84:l==1?.80:.66)){f=(f-.5)*1.05+.5+(vec2(h1(id+3.7),h1(id+8.1))-.5)*.34;float s=0.;if(f.x>0.&&f.x<1.&&f.y>0.&&f.y<1.)s=textureLod(F,vec2((f.x+dg)/10.,f.y),bl).r;col+=vec3(.86,.90,.86)*s*(l==0?.10:l==1?.20:.10)*(.10+luz)*(.4+hh*.6);}}
 }else if(M==1){float f=L.w/(1.+d2*1.15);vec3 so=C1;col=C0*mix(so,vec3(1.02),clamp(f,0.,1.));col*=1.+(rui(p*.9)-.5)*.010+(humo(p/S.y*2.2)-.5)*.035;
  float sh=0.;vec2 di=normalize(L.xy-p+.001);float hl=S.y*N.x,ig=.2+.6*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));for(int i=0;i<NL;i++){if(a[i].z<.01||b[i].y<.05)continue;float s=0.,w=0.,tx=float((i==0?textureSize(t0,0):i==1?textureSize(t1,0):i==2?textureSize(t2,0):textureSize(t3,0)).x)/r[i].z/b[i].x;for(int q=0;q<16;q++){/* juntas al pie de la letra, separadas donde ya es difusa: el desenfoque de cada muestra cubre el hueco hasta la siguiente */float x=(float(q)+ig)/16.,t=x*x,dt=.125*x+.004;float wi=(1.-t)*(1.-t)*dt;s+=wi*cubre(i,p+di*t*hl*b[i].y,log2(max(1.6,dt*hl*b[i].y*1.7)*tx));w+=wi;}sh=max(sh,s/w*(1.-min(1.,a[i].y/60.)));}col*=mix(vec3(1),so*.62,min(1.,sh*1.35));
 }else if(M==2){vec2 q0=Fq.xy+v*Fq.zw,q=q0;float d=0.,h=1.,pa=1./13.;for(int i=0;i<14;i++){h=1.-float(i)*pa;q=mira(q0,h);d=textureLod(D,q,0.).r;if(d>=h-pa*.5)break;}{float a=h,b=min(1.,h+pa);for(int i=0;i<4;i++){float m=(a+b)*.5;vec2 u=mira(q0,m);float e=textureLod(D,u,0.).r;if(e>=m){a=m;q=u;d=e;}else b=m;}}
  bool det=P3.x>1.5&&d-h>.10;if(det){d=.32;q=mira(q0,d);}float R=min(1.,abs(d-Op.x)*1.6)*Op.y;vec3 f=vec3(0);vec2 px=Fq.zw/S;if(det)f=textureLod(G1,q,1.).rgb;else if(R<.8)f=texture(F,q).rgb;else{float lo=max(0.,log2(R*length(vec2(textureSize(F,0))*px)*.40)),w=0.;for(int i=0;i<15;i++){vec2 u=q+giro(i,15,j)*R*px;vec3 s=textureLod(F,u,lo).rgb;float wi=.35+3.*pow(max(s.r,max(s.g,s.b)),4.);f+=s*wi;w+=wi;}f/=w;}
  float lu=max(f.r,max(f.g,f.b)),pr=smoothstep(.52,.95,lu);f=satu(f,Op.w);f*=Op.z*mix(1.,Lu.x,pr);f=mix(f,f*f*(3.-2.*f),.35);
  float n=N.x>.01?humo(vec2(p.x/S.y*1.6+T*.045,p.y/S.y*2.6-T*.03)):0.;float nb=N.x*(1.-smoothstep(.0,.75,d))*(.35+1.1*n);f=mix(f,C1*(.55+.6*lu),clamp(nb,0.,.9));
  float bj=smoothstep(.45,1.,v.y),ar=smoothstep(.42,.0,v.y);f*=1.-Lu.y*bj*bj;f*=1.-Lu.z*ar;f*=1.-Lu.w*smoothstep(.25,.95,length((v-.5)*vec2(1.05,1.)));
  float gl=0.;for(int i=0;i<NL;i++)gl+=cubre(i,p,6.)*smoothstep(-.1,.2,b[i].y-d+.2);col=f*(1.+gl*.5)+vec3(gl)*.035;em=f*pr*.55*Lu.x;esc=d;
 }else if(M==3){bool ve=S.x>S.y*1.05;float x=(ve?v.x:v.y)*3.;int k=int(min(2.,floor(x)));float fx=fract(x),li=P3[k];vec2 u=ve?vec2(fx,v.y):vec2(v.x,fx);vec4 Q=k==0?Fq:k==1?Gq:Hq;float z=1.+Cm.z*(1.+.12*float(k));vec2 q=Q.xy+(.5+(u-.5)/z)*Q.zw;vec3 f=k==0?texture(F,q).rgb:k==1?texture(G1,q).rgb:texture(G2,q).rgb;
  float lu=max(f.r,max(f.g,f.b));f*=li*Op.z*(1.-.66*smoothstep(.45,1.,u.y))*(1.-(ve||k==0?.62:0.)*smoothstep(.34,0.,u.y));f=mix(f,f*f*(3.-2.*f),.3);float ed=min(fx,1.-fx)*(ve?S.x:S.y)/3.;f*=smoothstep(0.,1.6,ed-1.);col=f+C0*.5;em=f*smoothstep(.75,1.,lu)*.3;}
 o=vec4(max(col,0.),min(esc,1.));e=vec4(max(em,0.),1.);}`;
/* ── las letras, encima del fondo ── */
const FL_=COM+`layout(location=0) out vec4 o;layout(location=1) out vec4 e;
uniform vec2 S,Ku,Ve;uniform float TK;uniform int M,NL;uniform vec4 L,Gq,Hq,An;uniform sampler2D U,Ue,F,t0,t1,t2,t3;uniform vec4 r[4],a[4],b[4],c[4];
vec4 lee(int i,vec2 u,float l){u=clamp(u,0.,1.);return i==0?textureLod(t0,u,l):i==1?textureLod(t1,u,l):i==2?textureLod(t2,u,l):textureLod(t3,u,l);}
vec2 enCapa(int i,vec2 p){return (p-r[i].xy-r[i].zw*.5-c[i].xy)/b[i].x/r[i].zw+.5;}
/* x: letra, y: punto, z: cuánto se ha revelado */
vec3 capa(int i,vec2 p,float j){vec2 u=enCapa(i,p);if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec3(0);
 float od=lee(i,u,0.).b,k=clamp((a[i].x*(1.+c[i].w)-od)/c[i].w,0.,1.);k=k*k*(3.-2.*k);u.y-=(1.-k)*b[i].w/r[i].w;
 float R=(a[i].y+(1.-k)*c[i].z)*TK;vec2 s=vec2(0);if(R<.8)s=lee(i,u,0.).rg;else{float l=max(0.,log2(R*.42));for(int q=0;q<20;q++)s+=lee(i,u+giro(q,20,j)*R/(r[i].zw*TK),l).rg;s/=20.;}
 return vec3(s*mix(a[i].w,1.,k)*a[i].z,k);}
void main(){vec2 p=v*S;float j=h1(gl_FragCoord.xy)*6.283,co=0.;vec4 fo=texture(U,v*Ku);vec3 col=fo.rgb,em=texture(Ue,v*Ku).rgb;float esc=fo.a;vec2 dl=(p-L.xy)/L.z;float luz=L.w*exp(-dot(dl*vec2(.62,1.),dl*vec2(.62,1.)));
  if(M==5){/* el año: cuatro rodillos con su barrido */vec2 q=(p-Ve)/An.x;float w=.602,x=q.x+w*2.;int cn=int(floor(x/w));if(cn>=0&&cn<4&&abs(q.y)<.62){float fx=fract(x/w),de=Gq[cn],ve=Hq[cn],s=0.;for(int i=0;i<16;i++){float yy=q.y/1.0+(float(i)+h1(gl_FragCoord.xy+float(i))-8.)/16.*ve,dd=mod(de+yy,10.),tt=(dd+.5)/11.;if(dd>9.5)tt=(dd-10.+.5)/11.;if(tt<0.)tt+=10./11.;s+=textureLod(F,vec2((fx+(cn<2?0.:1.))*.5,tt),0.).r;}s/=16.;float bo=smoothstep(.62,.36,abs(q.y));vec3 tx=vec3(s*bo*An.y);col=col*(1.-s*bo*An.y*.7)+tx*(.10+.95*min(1.2,luz));em+=tx*luz;co=s*bo*An.y;}}
 /* las letras */
 for(int i=0;i<NL;i++){if(a[i].z<.004)continue;vec3 s=capa(i,p,j);if(s.x+s.y<.001)continue;float ve=1.-(M==2?smoothstep(b[i].y-.035,b[i].y+.035,esc):0.);s.xy*=ve;co=max(co,min(1.,s.x+s.y));
  if(M==1){col=mix(col,vec3(.062,.066,.062)*(1.+.5*luz),min(1.,s.x));col=mix(col,vec3(.29,.388,.322),min(1.,s.y));}
  else{float q=mix(1.,.07+1.02*min(1.15,luz),b[i].z);float c3=b[i].w<0.?.5:.9;vec3 t=vec3(1.,.992,.975)*s.x*q,pu=vec3(.70,.886,.749)*s.y;col=col*(1.-min(1.,(s.x+s.y)*.92))+t+pu;em+=(t*b[i].z*mix(.35,1.,luz)*c3+pu*.9);}}
 o=vec4(max(col,0.),1.);e=vec4(max(em,0.),co);}`;
/* ── el paso de un plano a otro ── */
const FM=COM+`layout(location=0) out vec4 o;layout(location=1) out vec4 e;uniform sampler2D A,Ae,B,Be;uniform vec2 S;uniform float p,K;uniform int Q;uniform vec3 Z;uniform vec4 L;
vec3 des(sampler2D t,vec2 u,float R,float j){if(R<.6)return texture(t,u).rgb;vec3 s=vec3(0);float w=0.,l=max(0.,log2(R*K*.44));for(int i=0;i<13;i++){vec3 x=textureLod(t,u+giro(i,13,j)*R/S,l).rgb;float wi=.6+dot(x,vec3(.6));s+=x*wi;w+=wi;}return s/w;}
void main(){float j=h1(gl_FragCoord.xy)*6.283;vec2 m=vec2(.5);vec3 a,b;vec4 ea,eb;float k;
 if(Q==1){/* foco */float x=smoothstep(0.,1.,p);vec2 ua=m+(v-m)/(1.+.075*x*x),ub=m+(v-m)/(1.-.045*(1.-x)*(1.-x)*0.+.045*(1.-x));a=des(A,ua,34.*x*x,j);b=des(B,ub,30.*(1.-x)*(1.-x),j);ea=texture(Ae,ua);eb=texture(Be,ub);float lb=dot(b,vec3(.33));k=smoothstep(0.,1.,clamp(x*1.55-.28*(1.-lb),0.,1.));a*=1.-.25*x;}
 else if(Q==2){/* una luz cruza el objetivo */float x=p*1.9-.45,f=v.x+(v.y-.5)*.22+(rui(v*vec2(2.,3.)+p)-.5)*.10,w=.30;k=smoothstep(x+.02,x-w,f);float ce=exp(-pow((f-x+.10)/.15,2.))*smoothstep(0.,.2,p)*smoothstep(1.,.8,p);a=des(A,v-vec2(.05*ce,0.),30.*ce,j);b=des(B,v+vec2(.04*(1.-k),0.),30.*max(ce,(1.-k)*.6),j);vec3 lz=L.rgb*ce*(.62+.42*rui(v*vec2(3.,5.)+p*4.));lz+=L.rgb*vec3(1.,.72,.42)*exp(-pow((f-x+.30)/.16,2.))*.16*sin(3.1416*p);ea=texture(Ae,v);eb=texture(Be,v);o=vec4(mix(a,b,k)+lz,1.);e=mix(ea,eb,k)+vec4(lz*.35,0.);return;}
 else if(Q==3){/* se entra en el punto verde del titular */float x=p*p*(3.-2.*p),zm=exp(x*log(length(S)*1.15/Z.z));vec2 c=Z.xy/S,q=mix(c,m,x*.0);vec2 u=c+(v-q)/zm;a=vec3(0);for(int i=0;i<10;i++)a+=texture(A,c+(u-c)*(1.-(float(i)+h1(gl_FragCoord.xy+float(i)))/10.*.09*x)).rgb;a/=10.;ea=texture(Ae,u)*vec4(vec3(1.-x),1.);float R=Z.z*zm,d=length((v-q)*S);k=smoothstep(R+1.+3.*x,R-1.-3.*x,d)*smoothstep(0.,.10,p);b=texture(B,m+(v-m)*(1.+.06*(1.-x))).rgb;eb=vec4(0);}
 else{/* por negro */float x=smoothstep(0.,.55,p),y=smoothstep(.45,1.,p);a=des(A,v,10.*x,j)*(1.-x);b=des(B,v,14.*(1.-y),j)*y;ea=texture(Ae,v)*(1.-x);eb=texture(Be,v)*y;o=vec4(a+b,1.);e=ea+eb;return;}
 o=vec4(mix(a,b,k),1.);e=mix(ea,eb,k);}`;
/* rayos: dos pasadas hacia la luz · resplandor: dos pasadas de desenfoque · y el revelado */
const FR_=COM+`out vec4 o;uniform sampler2D A;uniform vec2 c;uniform float l,q;void main(){vec3 s=vec3(0);float w=1.,t=0.;for(int i=0;i<12;i++){s+=texture(A,mix(v,c,(float(i)+(q>.5?h1(gl_FragCoord.xy):.5))/12.*l)).rgb*w;t+=w;w*=.9;}o=vec4(s/t,1.);}`;
const FG=COM+`out vec4 o;uniform sampler2D A;uniform vec2 d;void main(){vec3 s=vec3(0);float t=0.;for(int i=-7;i<=7;i++){float w=exp(-float(i*i)/22.);s+=texture(A,v+d*float(i)).rgb*w;t+=w;}o=vec4(s/t,1.);}`;
const FF=COM+`out vec4 o;uniform sampler2D A,Ea,Ry,Bl;uniform vec2 S;uniform float T,Kr,Kb,Os,Pa;uniform vec3 Tr;void main(){vec2 u=vec2(v.x,1.-v.y),c=u-.5;float r2=dot(c,c);vec2 ca=c*r2*.0045;vec3 x=vec3(texture(A,u+ca).r,texture(A,u).g,texture(A,u-ca).b);
 vec3 ry=texture(Ry,u).rgb,bl=texture(Bl,u).rgb*.6+textureLod(Bl,u,2.5).rgb*.5+textureLod(Bl,u,4.2).rgb*.5;float n=.55+.9*rui(u*vec2(S.x/S.y,1.)*3.2+vec2(T*.05,-T*.04));float co=min(1.,texture(Ea,u).a);vec3 rl=ry*Tr*Kr*n;rl=rl/(1.+rl*.9);x+=(rl+bl*Kb)*(1.-co);
 x*=1.-r2*mix(.20,.62,Os);x=mix(x,.82+.18*(1.-exp(-(x-.82)/.18)),step(.82,x));float l=dot(x,vec3(.33)),gr=h1(gl_FragCoord.xy+floor(T*24.)*vec2(37.,17.))+h1(gl_FragCoord.yx+floor(T*24.)*vec2(11.,53.))-1.;x+=gr*mix(.020,.034,Os)*(1.-l*.55);o=vec4(x*Pa,1.);}`;
const prog=(f,n)=>{const p=g.createProgram(),X=[[g.VERTEX_SHADER,VS],[g.FRAGMENT_SHADER,f]].map(([t,s])=>{const x=g.createShader(t);g.shaderSource(x,s);g.compileShader(x);g.attachShader(p,x);return x});g.linkProgram(p);return{p,n,X}},
 recoge=P=>{const{p,X,n}=P;if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error('plató '+n+': '+(X.map(x=>g.getShaderInfoLog(x)).join(' ')||g.getProgramInfoLog(p)));const u={};for(let i=0,k=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i<k;i++){const x=g.getActiveUniform(p,i),m=x.name.replace('[0]','');u[m]={l:g.getUniformLocation(p,x.name),t:x.type}}P.u=u;return P};
let PE,PL,PM,PR,PG,PF,est=0;const prepara=()=>{if(est)return;est=1;g.getExtension('KHR_parallel_shader_compile');PE=prog(FE,'fondo');PL=prog(FL_,'letras');PM=prog(FM,'paso');PR=prog(FR_,'rayos');PG=prog(FG,'brillo');PF=prog(FF,'revelado')};
const listo=()=>{if(est===3)return false;if(est===2)return true;prepara();try{[PE,PL,PM,PR,PG,PF].forEach(recoge);g.bindVertexArray(g.createVertexArray());est=2;return true}catch(x){console.error(x);est=3;return false}};
const pon=(P,o)=>{g.useProgram(P.p);let n=0;for(const k in P.u){const{l,t}=P.u[k],x=o[k];if(t===g.SAMPLER_2D){g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,x||nada);g.uniform1i(l,n++);continue}if(x==null)continue;t===g.FLOAT?g.uniform1f(l,x):t===g.INT?g.uniform1i(l,x):t===g.FLOAT_VEC2?g.uniform2fv(l,x):t===g.FLOAT_VEC3?g.uniform3fv(l,x):g.uniform4fv(l,x)}};
const TL=(mip,rep)=>{const t=g.createTexture();g.bindTexture(g.TEXTURE_2D,t);const W=rep?g.REPEAT:g.CLAMP_TO_EDGE;g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,W);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,W);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,mip?g.LINEAR_MIPMAP_LINEAR:g.LINEAR);return t};
const nada=TL();g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array(4));
const sube=(t,im)=>{g.bindTexture(g.TEXTURE_2D,t);g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL,g.NONE);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,im);g.generateMipmap(g.TEXTURE_2D);return t};
/* lienzos de trabajo */
let Z={},PW=0,PH=0,K=1,cal=1;const lienzo=(w,h,n,mip)=>{const f=g.createFramebuffer(),t=[];g.bindFramebuffer(g.FRAMEBUFFER,f);for(let i=0;i<n;i++){const x=TL(mip);g.texStorage2D(g.TEXTURE_2D,mip?Math.floor(Math.log2(Math.max(w,h)))+1:1,HF?g.RGBA16F:g.RGBA8,w,h);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0+i,g.TEXTURE_2D,x,0);t.push(x)}g.drawBuffers(t.map((_,i)=>g.COLOR_ATTACHMENT0+i));return{f,t,w,h}};
const tira=()=>{for(const k in Z){Z[k].t.forEach(t=>g.deleteTexture(t));g.deleteFramebuffer(Z[k].f)}Z={}};
const talla=()=>{const d=Math.min(devicePixelRatio||1,2),mx=(W<700?1.5e6:2.8e6)*cal;K=Math.min(d,Math.sqrt(mx/(W*H)));const w=Math.round(W*K),h=Math.round(H*K);if(w===PW&&h===PH)return;PW=w;PH=h;cv.width=w;cv.height=h;tira();Z.a=lienzo(w,h,2,true);Z.b=lienzo(w,h,2,true);Z.c=lienzo(w,h,2,false);Z.f=lienzo(Math.ceil(w*.8),Math.ceil(h*.8),2,false);const q=2.4*K*Math.max(1,Math.min(W,H)/760),a=Math.round(w/q),b=Math.round(h/q);for(const k of['r1','r2','g1'])Z[k]=lienzo(a,b,1);Z.g2=lienzo(a,b,1,true)};
const dib=(z,P,o,k=1)=>{g.bindFramebuffer(g.FRAMEBUFFER,z?z.f:null);g.viewport(0,0,z?Math.round(z.w*k):PW,z?Math.round(z.h*k):PH);pon(P,o);g.drawArrays(g.TRIANGLES,0,3)};

/* ── las fotos ── */
const FX={};const foto=(u)=>{if(!u)return null;let f=FX[u];if(!f){f=FX[u]={t:null,w:1,h:1,ok:false};const i=new Image();i.onload=()=>{const si=()=>{f.w=i.naturalWidth;f.h=i.naturalHeight;f.im=i;f.ok=true};i.decode?i.decode().then(si,si):si()};i.src=u}if(f.ok&&!f.t)f.t=sube(TL(true),f.im);return f};
/* como background-size:cover, con el punto (fx,fy) de la foto llevado al sitio (sx,sy) de la pantalla */
const cubre=(f,w,h,fx=.5,fy=.5,sx=.5,sy=.5,z=1)=>{const a=w/h,b=f.w/f.h;let qw=a>b?1:a/b,qh=a>b?b/a:1;qw/=z;qh/=z;return[lim(fx-sx*qw,0,1-qw),lim(fy-sy*qh,0,1-qh),qw,qh]};

/* ── las letras ── se dibujan una vez por plano: rojo la letra, verde el punto del logo, azul el turno en que se enciende */
const mc=document.createElement('canvas').getContext('2d');const an1=(t,b)=>{mc.font=`${b?700:400} 100px SG`;return mc.measureText(t).width/100};
/* un renglón es [{t,b}]; ancho en em con el espaciado cerrado de la casa */
const TR=-.045,ES=.06,hu=t=>t.split(' ').length-1,ancho=R=>{let w=0;R.forEach(r=>w+=an1(r.t,r.b)+[...r.t].length*TR+hu(r.t)*ES);return w-TR};
const parte=(P,mw)=>{/* reparte las palabras en renglones de ancho parecido */const w=P.map(p=>ancho([{t:p.t,b:p.b}])),es=an1(' ',0)+TR+ES;const n=P.length;let mejor=null;const c=[0],de=[-1];for(let i=1;i<=n;i++){c[i]=1e18;let s=0;for(let k=i-1;k>=0;k--){s+=w[k]+(k<i-1?es:0);if(s>mw&&k<i-1)break;const v=c[k]+(s>mw?1e9:(mw-s)**2*(i===n?.7:1));if(v<c[i]){c[i]=v;de[i]=k}}}const R=[];let i=n;while(i>0){R.unshift(P.slice(de[i],i));i=de[i]}return R};
const aRuns=L=>{const o=[];L.forEach((p,i)=>{const t=(i?' ':'')+p.t,u=o[o.length-1];if(u&&u.b===p.b)u.t+=t;else o.push({t:(i&&u?' ':'')+p.t,b:p.b})});return o};
/* o: {T: renglones o palabras, w, h, max, al:'c'|'l'|'r', lh, modo:'renglones'|'frase'|'cartel', por:'letra'|'palabra', mano} → {cv,w,h,punto,cajas} */
function letra(o){const lh=o.lh||(o.modo==='frase'?1.04:.98);let R,z;if(o.modo==='frase'){let f=o.max||H*.2,lo=6,hi=f;const cabe=f=>{const mw=o.w/f;if(Math.max(...o.T.map(p=>ancho([p])))>mw)return null;const r=parte(o.T,mw);let m=Math.max(...r.map(l=>ancho(aRuns(l))));/* equilibrio: el renglón más corto posible sin sumar renglones */let a=m*.55,b=m;for(let i=0;i<9;i++){const c=(a+b)/2,q=Math.max(...o.T.map(p=>ancho([p])))>c?null:parte(o.T,c);if(q&&q.length<=r.length)b=c;else a=c}const e=parte(o.T,Math.max(b,...o.T.map(p=>ancho([p])))+.01);const u=e.length<=r.length?e:r;return u.length*lh*f<=o.h?u:null};for(let i=0;i<11;i++){const m=(lo+hi)/2;cabe(m)?lo=m:hi=m}R=(cabe(hi)&&(lo=hi),cabe(lo)||parte(o.T,o.w/lo)).map(aRuns);z=R.map(()=>lo)}
 else{R=o.T;const w=R.map(ancho);if(o.modo==='cartel'){z=w.map((x,i)=>Math.min(o.max||1e9,o.w/x*((o.fr||[])[i]||1)));const k=Math.min(1,o.h/z.reduce((a,b)=>a+b*lh,0));z=z.map(x=>x*k)}else{const f=Math.min(o.max||1e9,o.w/Math.max(...w),o.h/(R.length*lh));z=R.map(()=>f)}}
 const an=R.map((r,i)=>ancho(r)*z[i]),bw=Math.max(...an),al=z.map(x=>x*lh),bh=al.reduce((a,b)=>a+b,0),mg=Math.max(...z)*.55+(o.mg||40),w=bw+mg*2,h=bh+mg*2,k=K*(o.k||1.04),c=document.createElement('canvas');c.width=Math.max(2,Math.ceil(w*k));c.height=Math.max(2,Math.ceil(h*k));const x=c.getContext('2d',{alpha:false});x.setTransform(k,0,0,k,0,0);x.globalCompositeOperation='lighter';x.textBaseline='alphabetic';
 const tot=o.por==='palabra'?R.reduce((a,r)=>a+r.map(q=>q.t).join('').split(' ').filter(Boolean).length,0):R.reduce((a,r)=>a+r.reduce((s,q)=>s+[...q.t].length,0),0);let n=0,y=mg,punto=null;const cajas=[],pq=Math.max(2,Math.max(...z)*.24),oc=document.createElement('canvas');oc.width=Math.max(2,Math.ceil(w/pq));oc.height=Math.max(2,Math.ceil(h/pq));const ox=oc.getContext('2d',{alpha:false});ox.setTransform(oc.width/w,0,0,oc.height/h,0,0);
 R.forEach((r,i)=>{const f=z[i],bl=y+al[i]/2+f*.352;let px=mg+(o.al==='l'?0:o.al==='r'?bw-an[i]:(bw-an[i])/2);cajas.push([px,bl-f*.74,an[i],f*.78]);const y0=i?y:0,y1=i===R.length-1?h:y+al[i],L=[];r.forEach(q=>{x.font=`${q.b?700:400} ${f}px SG`;const cs=[...q.t];cs.forEach((ch,m)=>L.push({ch,b:q.b,x:px+x.measureText(cs.slice(0,m).join('')).width+(m*TR+hu(cs.slice(0,m).join(''))*ES)*f}));px+=x.measureText(q.t).width+(cs.length*TR+hu(q.t)*ES)*f});
  L.forEach((l,m)=>{const pt=o.punto!==false&&l.ch==='.'&&i===R.length-1&&m===L.length-1;x.font=`${l.b?700:400} ${f}px SG`;x.fillStyle=pt?'rgb(0,255,0)':'rgb(255,0,0)';x.fillText(l.ch,l.x,bl);if(pt){const t=x.measureText('.'),rr=(t.actualBoundingBoxAscent+t.actualBoundingBoxDescent)/2;punto={x:l.x+(-t.actualBoundingBoxLeft+t.actualBoundingBoxRight)/2,y:bl-rr,r:rr}}
   if(o.por==='palabra'){if(m&&L[m-1].ch===' ')n++}else if(m||i)n++;const x0=m?l.x:0,x1=m<L.length-1?L[m+1].x:w;ox.fillStyle=`rgb(0,0,${Math.round(lim((n+.5)/Math.max(1,tot))*255)})`;ox.fillRect(x0,y0,x1-x0,y1-y0)});if(o.por==='palabra')n++;y+=al[i]});
 x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(oc,0,0,w,h);
 return{cv:c,w,h,bw,bh,mg,k,punto,cajas,z}}
/* las cifras sueltas y los rodillos del año */
const cifras=()=>{const c=document.createElement('canvas'),n=128;c.width=n*10;c.height=n;const x=c.getContext('2d',{alpha:false});x.fillStyle='#f00';x.textAlign='center';x.textBaseline='middle';x.font='600 104px SG';for(let i=0;i<10;i++)x.fillText(i,n*i+n/2,n*.55);return sube(TL(true),c)};
const rodillo=f=>{const c=document.createElement('canvas'),h=Math.min(360,Math.ceil(f*K)),w=Math.ceil(h*.602);c.width=w*2;c.height=h*11;const x=c.getContext('2d',{alpha:false});x.fillStyle='#f00';x.textAlign='center';x.textBaseline='alphabetic';for(let b=0;b<2;b++){x.font=`${b?700:400} ${h}px SG`;for(let i=0;i<11;i++)x.fillText(i%10,w*(b+.5),h*(i+.5)+h*.352)}return sube(TL(),c)};

/* ── el rodaje ── G: planos con {d, paso:[tipo,segundos], M, capas(), luz(x), …}; se miden al abrir y al cambiar de tamaño */
let P=[],fin=0,AT=null;const vivo=new Map();
const medir=G=>{talla();suelta();P=G;let t=0;P.forEach((p,i)=>{const tr=i?p.paso[1]:0;p.a=Math.max(0,t-tr);p.z=p.a+p.d;p.tr=tr;t=p.z;p.C=null});fin=t;return fin};
const suelta=()=>{for(const p of vivo.keys())suelta1(p);};const suelta1=p=>{(p.C||[]).forEach(c=>c.t&&g.deleteTexture(c.t));p.C=null;vivo.delete(p)};
/* prepara las letras de un plano (una sola vez) */
const monta=p=>{if(p.C)return;p.C=(p.capas?p.capas():[]).map(o=>{const l=letra(o),x=o.al==='l'?o.x-l.mg:o.al==='r'?o.x-l.bw-l.mg:o.x-l.w/2,y=(o.ay==='t'?o.y:o.ay==='b'?o.y-l.bh:o.y-l.bh/2)-l.mg;return{o,l,x,y,t:sube(TL(true),l.cv),im:l.cv=null}});vivo.set(p,1);if(p.fotos)p.fotos().forEach(foto)};
const q01=(x,a,d)=>sua((x-a)/Math.max(.001,d));
const escena=(z,p,x,T)=>{monta(p);const n=lim(x/p.d,-.2,1.2),Lz=p.luz?p.luz(x,n):[W/2,H/2,H*.7,1],act=[];
 for(const c of p.C){const o=c.o,s=x-(o.en||0),al=(s<0?0:1)*(1-q01(x,o.sale??1e9,o.dsale||.6));if(al<=.003)continue;act.push([c,o,s,al])}
 const A=act.slice(-4),v4=f=>{const u=new Float32Array(16);A.forEach((q,i)=>u.set(f(...q),i*4));return u};
 const F=p.foto?p.foto(x,n):{},f0=foto(F.f),D0=foto(F.p);
 const cq=(f,r)=>f&&f.ok?cubre(f,...r):[0,0,1,1];let M=p.M;if(M===2&&!(f0&&f0.ok&&D0&&D0.ok))M=0;
 const u={S:[W,H],K,T,TK:K*1.04,M,NL:A.length,C0:p.C0||[.022,.025,.023],C1:p.C1||[.27,.325,.295],L:Lz,N:F.N||p.N||[.55,1.5,.05,.7],Fq:M===3?cq(f0,F.q[0]):f0&&F.q?cq(f0,[W,H,...F.q]):[0,0,1,1],Gq:M===3?cq(foto(F.f2),F.q[1]):M===5?p.dig(x):[0,0,1,1],Hq:M===3?cq(foto(F.f3),F.q[2]):M===5?p.vel(x):[0,0,1,1],Cm:F.cam||[0,0,0,.5],Op:F.op||[.5,0,1,1],Lu:F.lu||[1,0,0,0],P3:F.p3||(M===2&&F.z&&foto(F.z).t?[2,0,0]:[1,1,1]),An:M===5?p.an(x):[1,1,0,0],Ve:M===5?p.cen():[0,0],
  F:M===4?(AT=AT||cifras()):M===5?p.rod():f0&&f0.t,D:D0&&D0.t,G1:M===3?foto(F.f2).t:F.z?foto(F.z).t:null,G2:M===3?foto(F.f3).t:null,t0:A[0]&&A[0][0].t,t1:A[1]&&A[1][0].t,t2:A[2]&&A[2][0].t,t3:A[3]&&A[3][0].t,
  r:v4(c=>[c.x,c.y,c.l.w,c.l.h]),a:v4((c,o,s,al)=>[lim(s/(o.den||1.2)),(o.sale!=null?q01(x,o.sale,o.dsale||.6)*(o.bsale??26):0)+(o.des?o.des(s):0),al,o.dim||0]),b:v4((c,o,s)=>[o.esc?o.esc(s,x):1+.028*(s/p.d),(p.M===1?o.som??1:o.prof??9),o.luz??1,o.sube??H*.02]),c:v4((c,o,s)=>{const m=o.mueve?o.mueve(s,x):[0,0];return[m[0],m[1],o.nace??22,o.suave||.55]})};
 const kf=M===2&&(F.op||[0])[0]<0?.45:M===2||M===3?1:.625;/* lo desenfocado, a menos resolución */dib(Z.f,PE,u,kf);u.U=Z.f.t[0];u.Ue=Z.f.t[1];u.Ku=[(Math.round(Z.f.w*kf)-.5)/Z.f.w,(Math.round(Z.f.h*kf)-.5)/Z.f.h];if(M!==5)u.F=null;dib(z,PL,u);return Lz};
let ul=null;
const pinta=(t,T,pa=1)=>{let i=0;while(i<P.length-1&&t>=P[i+1].a)i++;const p=P[i],x=t-p.a,en=i&&x<p.tr,q=P[i-1];let Lz,zc;
 if(en){const L0=escena(Z.b,q,t-q.a,T),k=lim(x/p.tr);Lz=escena(Z.a,p,x,T);for(const z of[Z.a,Z.b]){g.bindTexture(g.TEXTURE_2D,z.t[0]);g.generateMipmap(g.TEXTURE_2D)}let pt=[W/2,H/2,6];if(p.paso[0]===3){for(const c of q.C)if(c.l.punto){const xq=t-q.a,s=c.o.esc?c.o.esc(xq-(c.o.en||0),xq):1+.028*((xq-(c.o.en||0))/q.d),u=c.l.punto;pt=[c.x+c.l.w/2+(u.x-c.l.w/2)*s,c.y+c.l.h/2+(u.y-c.l.h/2)*s,u.r*s]}}
  dib(Z.c,PM,{A:Z.b.t[0],Ae:Z.b.t[1],B:Z.a.t[0],Be:Z.a.t[1],S:[W,H],p:k,K,Q:p.paso[0],Z:pt,L:p.paso[2]||[1,.93,.80,1]});zc=Z.c;Lz=Lz.map((v,j)=>mix(L0[j],v,sua(k)))}
 else{Lz=escena(Z.a,p,x,T);zc=Z.a;if(i<P.length-1){/* el siguiente se prepara antes de que haga falta, un rato después de empezar este */if(x>p.tr+.4&&!P[i+1].C)monta(P[i+1])}for(const o of vivo.keys())if(Math.abs(P.indexOf(o)-i)>1)suelta1(o)}
 const os=pp=>pp.M===1?0:1,Os=en?mix(os(q),os(p),lim(x/p.tr)):os(p),ry=pp=>(pp.rayos??(pp.M===1||pp.M===2||pp.M===3?0:1)),Kr=en?mix(ry(q),ry(p),lim(x/p.tr)):ry(p),lc=[Lz[0]/W,Lz[1]/H];
 if(zc!==Z.c){g.bindTexture(g.TEXTURE_2D,zc.t[1]);g.generateMipmap(g.TEXTURE_2D)}dib(Z.g1,PG,{A:zc.t[1],d:[1.3/Z.g1.w,0]});dib(Z.g2,PG,{A:Z.g1.t[0],d:[0,1.3/Z.g1.h]});if(Kr>.01){dib(Z.r1,PR,{A:Z.g1.t[0],c:lc,l:.62,q:1});dib(Z.r2,PR,{A:Z.r1.t[0],c:lc,l:.09,q:0})}g.bindTexture(g.TEXTURE_2D,Z.g2.t[0]);g.generateMipmap(g.TEXTURE_2D);
 dib(null,PF,{A:zc.t[0],Ea:zc.t[1],Ry:Kr>.01?Z.r2.t[0]:nada,Bl:Z.g2.t[0],S:[W,H],T,Kr:Kr*.62,Kb:Os*.13,Os,Pa:pa,Tr:[1,.985,.95]});return{i,x,p}};
/* si el aparato no llega, baja la resolución: nunca la fluidez */
let len=0;const mide=r=>{if(r>.030&&r<.4){if(++len>22&&cal>.22){cal*=.68;len=0;talla()}}else if(len>0)len-=.5};
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();est=3});
/* parte en varios los renglones que a tamaño f no caben en w */const corta=(T,w,f)=>T.flatMap(r=>{if(ancho(r)*f<=w)return[r];const p=r.flatMap(q=>q.t.split(' ').filter(Boolean).map(t=>({t,b:q.b})));let a=ancho(r)*f/w,n=Math.ceil(a),m=ancho(r)/n*1.04,o;do{o=parte(p,m);m*=1.05}while(o.length>n&&m*f<w);return o.map(aRuns)});
setTimeout(prepara,1500);
const prueba=(t,n=4)=>{const px=new Uint8Array(4),f=()=>{pinta(t,t);g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px)};f();const a=performance.now();for(let i=0;i<n;i++)f();return(performance.now()-a)/n};
return{prueba,cv,listo,corta,medir,pinta,mide,suelta,foto,letra,rodillo,q01,get P(){return P},get fin(){return fin},get K(){return K},cajas:()=>P.map(p=>{monta(p);const r=p.C.map(c=>({x:c.x,y:c.y,c:c.l.cajas.map(b=>[c.x+b[0],c.y+b[1],b[2],b[3]])}));suelta1(p);return r})}})();
