// Los programas de la tarjeta gráfica: terreno, letras, vallas, líneas, puntos, haces de luz y el revelado final.
export const BASE = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform mat4 uVP;uniform vec3 uOjo,uA,uB,uCielo;uniform sampler2D uH0,uH1,uH2;uniform vec4 uR0,uR1,uR2;uniform vec4 uOnda[3];uniform float uEx,uT,uGlobo,uDist,uPxKm,uAma;uniform vec2 uGc,uPant;
const vec3 PASO=vec3(1.8,.55,.2);
vec4 toma(sampler2D s,vec4 r,vec2 p,float l){vec2 v=(p-r.xy)/(r.zw-r.xy);return textureLod(s,vec2(v.x,1.-v.y),max(l,0.));}
float peso(vec4 r,vec2 p,float m){vec2 a=(p-r.xy)/m,b=(r.zw-p)/m;return clamp(min(min(a.x,a.y),min(b.x,b.y)),0.,1.);}
vec4 terreno(vec2 p,float fw){float l=log2(max(fw,.001));vec4 t=toma(uH0,uR0,p,l-log2(PASO.x));float w=peso(uR1,p,24.);if(w>0.)t=mix(t,toma(uH1,uR1,p,l-log2(PASO.y)),w);w=peso(uR2,p,9.);if(w>0.)t=mix(t,toma(uH2,uR2,p,l-log2(PASO.z)),w);t.xyz*=smoothstep(0.,1.,peso(uR0,p,40.));return t;}
float onda(vec2 p){float z=0.;for(int i=0;i<3;i++){vec4 o=uOnda[i];if(o.w==0.)continue;float r=length(p-o.xy),a=abs(o.w)*2.2+uDist*.022;float q=(r-o.z)/a;z+=o.w*exp(-q*q)*cos(q*1.4)/(1.+o.z/uDist*1.6);}return z;}
vec3 dobla(vec2 p,float z){if(uGlobo<=0.)return vec3(p,z);vec2 d=p-uGc;float r=length(d),a=min(r*uGlobo,3.1);vec2 e=r>1e-4?d/r:vec2(0.);float R=1./uGlobo+z;return vec3(uGc+e*sin(a)*R,cos(a)*R-1./uGlobo);}
vec3 suelo(vec2 p,float fw){return dobla(p,terreno(p,fw).x*.001*uEx+onda(p));}
float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
`;
const FIN = `layout(location=0)out vec4 sal;`;
const NIEBLA = `vec3 cielo(vec3 d){float h=d.z>0.?d.z:-d.z*1.5;vec3 c=mix(uCielo*.55+uA*.010,uCielo*.10,smoothstep(0.,.30,h));c+=uA*.050*exp(-h*13.);c+=uAma*mix(vec3(.62,.17,.07),vec3(.07,.03,.11),smoothstep(0.,.30,h))*.62;return c;}
vec3 niebla(vec3 c,vec3 p){vec3 d=p-uOjo;float l=length(d);float f=1.-exp(-pow(l/(uDist*3.1),2.4));return mix(c,cielo(d/l),clamp(f,0.,1.));}`;
export const TERRENO = [BASE + `layout(location=0)in vec2 aG;uniform vec2 uC;uniform float uCel,uN;out vec2 vG;out float vM;void main(){vec2 c=floor(uC/(2.*uCel)+.5)*2.*uCel;vec2 p=c+aG*uCel;vec2 d=abs(p-uC)/uCel/(uN*.5);float a=clamp((max(d.x,d.y)-.70)/.2,0.,1.);p-=fract(aG*.5)*2.*uCel*a;vG=p;vM=length(p-uGc)*uGlobo;gl_Position=uVP*vec4(suelo(p,uCel*(1.+a)),1.);}`,
BASE + FIN + NIEBLA + `in vec2 vG;in float vM;uniform vec3 uLuz;uniform vec4 uHueco,uFoco[8],uFocoC[8];uniform float uCurva,uReja,uTapa;uniform sampler2D uZ;uniform mat4 uVL;uniform float uZs;
float linea(float v,float g){float f=fwidth(v);return smoothstep(g*f,g*f*.25,abs(fract(v-.5)-.5))*smoothstep(.55,.2,f);}
void main(){if(abs(vG.x-uHueco.x)<uHueco.z&&abs(vG.y-uHueco.y)<uHueco.w)discard;if(vM>3.05)discard;
 float fw=max(length(dFdx(vG)),length(dFdy(vG)));fw=min(fw,uDist*.05);vec4 t=terreno(vG,fw*.8);float z=t.x*.001*uEx;vec3 n=normalize(vec3(-t.yz*.001*uEx,1.));
 vec3 P=dobla(vG,z+onda(vG));vec3 v=normalize(uOjo-P);
 if(uGlobo>0.){vec2 d=vG-uGc;float r=length(d),a=r*uGlobo;vec2 e=r>1e-3?d/r:vec2(1.,0.),q=vec2(-e.y,e.x);float nr=dot(n.xy,e),nt=dot(n.xy,q);n=vec3(e*(nr*cos(a)+n.z*sin(a))+q*nt,n.z*cos(a)-nr*sin(a));}
 float nl=max(dot(n,uLuz),0.),so=1.;
#if PASOS>0
 if(uGlobo<=0.){vec2 s=normalize(uLuz.xy);float k=uLuz.z/length(uLuz.xy),q=uDist*.0035;for(int i=0;i<PASOS;i++){float h=terreno(vG+s*q,q*.35).x*.001*uEx;so=min(so,(z+k*q-h)/(q*.16)+.6);q*=1.55;}so=clamp(so,0.,1.);}
#endif
 if(uZs>0.){vec4 q=uVL*vec4(P,1.);vec3 c=q.xyz/q.w*.5+.5;if(c.x>0.&&c.x<1.&&c.y>0.&&c.y<1.){float s=0.;for(int i=0;i<9;i++)s+=step(c.z-.0016,textureLod(uZ,c.xy+vec2(i%3-1,i/3-1)*uZs,0.).r);so*=mix(.12,1.,s/9.);}}
 float mar=smoothstep(1.,-1.,t.x)*step(uDist,1e9);float al=clamp(t.x/4200.,0.,1.);float ao=t.w;
 vec3 b=mix(vec3(.030,.034,.046),vec3(.085,.088,.10),smoothstep(0.,.55,al));b=mix(b,vec3(.34,.36,.40),smoothstep(.62,1.05,al)*smoothstep(.55,.9,n.z));b=mix(b,vec3(.008,.012,.020),mar);
 vec3 la=mix(vec3(1.),uA/max(max(uA.r,uA.g),uA.b),.42);vec3 c=b*la*(nl*so*2.3)*mix(.35,1.,ao);
 vec3 l2=normalize(vec3(-uLuz.x,-uLuz.y,.35));c+=b*uB*max(dot(n,l2),0.)*.95*ao+b*.16*ao;
 c+=b*pow(1.-max(dot(n,v),0.),3.)*uA*1.3*ao;
 for(int i=0;i<8;i++){vec4 f=uFoco[i];if(f.w<=0.)continue;float r=length(vG-f.xy)/f.z;float g=smoothstep(1.,.72,r)*(.55+.45*smoothstep(1.,.2,r));c+=(b*2.2+.012)*uFocoC[i].rgb*f.w*g*(.35+.65*nl*so)*mix(.4,1.,ao);c+=uFocoC[i].rgb*f.w*.022*smoothstep(.03,.0,abs(r-.94));}
 float e=uCurva;if(e>0.&&t.x>2.){float k=linea(t.x/e,1.0),k5=linea(t.x/(e*5.),1.35);c+=uA*(k*.035+k5*.10)*(.35+.65*ao)*(1.-uTapa);}
 if(uReja>0.){vec2 g=vec2(vG.x/110.836,vG.y/111.195+4.6)/2.;float k=max(linea(g.x,1.1),linea(g.y,1.1));c+=mix(uA,vec3(1.),.3)*k*.55*uReja;}
 float orilla=smoothstep(30.,0.,abs(t.x-6.))*step(.5,t.x)*smoothstep(400.,1400.,uDist);c+=uA*orilla*.10;
 c+=uAma*vec3(1.,.42,.12)*max(dot(n,normalize(vec3(.3,.9,.2))),0.)*b*7.*so;
 c*=1.-uTapa;sal=vec4(uGlobo>0.?mix(c,uCielo*.4,.0):niebla(c,P),0.);}`];
export const LETRA = [BASE + `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;uniform mat4 uM;out vec3 vP,vN;out float vZ;void main(){vec3 p=aP*32767./8000.;vZ=p.z;vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*aN.xyz;gl_Position=uVP*w;}`,
BASE + FIN + NIEBLA + `in vec3 vP,vN;in float vZ;uniform mat4 uM;uniform float uPrende;uniform vec3 uTono;void main(){vec3 n=normalize(vN);vec3 f=-normalize(uM[1].xyz);float c=dot(n,f);float cara=smoothstep(.80,.97,c);vec3 v=normalize(uOjo-vP);
 vec3 lado=mix(uA,uB,.25+.5*max(dot(n,normalize(uM[0].xyz)),0.))*(.16+.55*max(n.z,0.)+.30*abs(dot(n,normalize(uM[0].xyz))));vec3 fr=mix(uTono*.80,uTono*1.04,smoothstep(0.,1.,vZ));float bis=smoothstep(.97,.80,c)*smoothstep(.2,.7,c);
 vec3 l=mix(lado,fr*uPrende+uA*.05*(1.-uPrende),cara)+bis*uA*.6;l=mix(l,niebla(l,vP),.35);sal=vec4(l,1.);}`];
export const SOMBRA = [`#version 300 es
precision highp float;layout(location=0)in vec3 aP;uniform mat4 uVL,uM;void main(){gl_Position=uVL*uM*vec4(aP*32767./8000.,1.);}`, `#version 300 es
precision highp float;out vec4 s;void main(){s=vec4(1.);}`];
// Valla de tres caras: tablillas que giran y cambian la foto
export const VALLA = [BASE + `uniform vec3 uO,uX,uY;uniform float uGiro,uTab,uMarco;out vec2 vU;out float vK,vL;flat out int vF;void main(){
 if(uMarco>.5){int b=gl_InstanceID;vec4 r=b==0?vec4(-.012,-.02,1.012,0.):b==1?vec4(-.012,1.,1.012,1.02):b==2?vec4(-.012,0.,0.,1.):b==3?vec4(1.,0.,1.012,1.):b==4?vec4(.16,-uMarco,.175,-.02):vec4(.825,-uMarco,.84,-.02);vec2 q=vec2(ivec2(gl_VertexID%2,gl_VertexID/2));vec2 p=mix(r.xy,r.zw,q);vU=p;vF=-1;vK=0.;vL=1.;gl_Position=uVP*vec4(uO+uX*p.x+uY*p.y-normalize(cross(uX,uY))*length(uX)*(b>3?.012:-.004),1.);return;}
 int i=gl_InstanceID/2,f=gl_InstanceID%2;float w=1./uTab,ret=float(i)/uTab*.45;float g=clamp((uGiro-ret)/.55,0.,1.);g=g*g*(3.-2.*g);float a=(float(f)-g)*2.0943951;vec2 q=vec2(ivec2(gl_VertexID%2,gl_VertexID/2));float ap=w/3.4641016;vec2 l=vec2((q.x-.5)*w,ap);float c=cos(a),s=sin(a);vec2 r=vec2(l.x*c+l.y*s,l.y*c-l.x*s);
 vec3 N=normalize(cross(uX,uY));vec3 p=uO+uX*((float(i)+.5)*w+r.x)+uY*q.y+N*length(uX)*(r.y-ap);vU=vec2((float(i)+q.x)*w,1.-q.y);vF=f;vL=max(cos(a),0.);vK=q.x;gl_Position=uVP*vec4(p,1.);}`,
BASE + FIN + `in vec2 vU;in float vK,vL;flat in int vF;uniform sampler2D uI0,uI1;uniform vec4 uE0,uE1;uniform float uMarco,uBri,uHay0,uHay1;uniform vec3 uX;void main(){if(vF<0){sal=vec4(uA*.05+.008,1.);return;}
 vec4 e=vF==0?uE0:uE1;vec2 t=vU*e.xy+e.zw;float hay=vF==0?uHay0:uHay1;vec3 c;if(hay>.5){c=vF==0?texture(uI0,t).rgb:texture(uI1,t).rgb;c=c*c*(c*.305+.682)+c*.0125;}else c=mix(uA,uB,vU.x)*(.10+.30*step(.5,fract((vU.x+vU.y*.6)*7.-uT*.25)));
 float a=.55+.45*vL*vL;vec2 q=vU*vec2(320.,320.*length(vec2(e.y,0.))/max(e.x,.01)*.6);c*=a*uBri;c+=uA*pow(1.-vL,3.)*.12;sal=vec4(c,1.);}`];
export const CINTA = [BASE + `layout(location=0)in vec4 aS;layout(location=1)in vec4 aD;uniform float uAncho,uAvance,uAlto;uniform vec2 uBase;out float vS,vL;out vec3 vP;void main(){int k=gl_VertexID;float e=float(k/2),l=float(k%2)*2.-1.;
 vec3 a=vec3(aS.xy,terreno(aS.xy,uPxKm*2.).x*.001*uEx+onda(aS.xy)+aD.z*uAlto),b=vec3(aS.zw,terreno(aS.zw,uPxKm*2.).x*.001*uEx+onda(aS.zw)+aD.w*uAlto);if(uAlto>0.){a.z=mix(uBase.x,uBase.y,aD.x)+aD.z*uAlto;b.z=mix(uBase.x,uBase.y,aD.y)+aD.w*uAlto;}float o=uDist*.0022;a.z+=o;b.z+=o;
 vec4 A=uVP*vec4(a,1.),B=uVP*vec4(b,1.);if(A.w<.001||B.w<.001){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=(B.xy/B.w-A.xy/A.w)*uPant;d=length(d)>1e-4?normalize(d):vec2(1.,0.);vec4 q=e<.5?A:B;q.xy+=(vec2(-d.y,d.x)*l*uAncho+d*(e*2.-1.)*uAncho*.5)/uPant*q.w*2.;q.z-=.0004*q.w;gl_Position=q;vS=mix(aD.x,aD.y,e);vL=l;vP=e<.5?a:b;}`,
BASE + FIN + NIEBLA + `in float vS,vL;in vec3 vP;uniform float uAvance,uFuerza,uCola;uniform vec3 uTono;void main(){if(vS>uAvance)discard;float c=smoothstep(1.,.45,abs(vL));float k=exp(-(uAvance-vS)*uCola);vec3 l=uTono*(uFuerza*(.55+k*2.2));float f=exp(-pow(length(vP-uOjo)/(uDist*3.),2.));sal=vec4(l*c*f,0.);}`];
export const PUNTOS = [BASE + `layout(location=0)in vec3 aP;layout(location=1)in vec4 aC;uniform vec4 uCaja;uniform vec3 uSpan;uniform float uArma,uTam;out vec3 vC;out float vB;void main(){float i=float(gl_VertexID);float r=fract(sin(i*12.9898)*43758.5453),r2=fract(sin(i*78.233)*24634.63);vec3 q=aP*65535./8191.;vec2 l=(q.xy-.5)*uSpan.xy;float d=length(l)/.9;float g=clamp((uArma*2.5-d*1.0-r*.5),0.,1.);float e=1.-pow(1.-g,3.);vec2 s=l+vec2(cos(r2*6.283+e*3.),sin(r2*6.283+e*3.))*(1.-e)*.12;
 vec3 p=vec3(uCaja.xy+s,uCaja.z+q.z*uSpan.z*mix(.0,1.,e)+(1.-e)*(.05+r*r*.42));vec4 h=uVP*vec4(p,1.);gl_Position=h;gl_PointSize=max(1.,clamp(uTam*uPant.y/h.w,1.,9.)*mix(.4,1.,e));float barre=exp(-pow((d-(uT*.22-floor(uT*.22/1.6)*1.6))/.016,2.));vB=barre*step(.99,uArma);vC=aC.rgb*aC.rgb*1.25+.012;vC=mix(mix(uB,uA,r2)*.42,vC,smoothstep(.55,.97,e));if(g<=0.)gl_Position=vec4(2.,2.,2.,1.);}`,
BASE + FIN + `in vec3 vC;in float vB;void main(){sal=vec4(vC+uA*vB*.38,1.);}`];
export const HEX = [BASE + `uniform vec4 uCampo;uniform vec2 uCuantos;uniform float uSube;out vec3 vN,vP;out float vH,vQ;void main(){int n=int(uCuantos.x);vec2 k=vec2(gl_InstanceID%n,gl_InstanceID/n);float s=uCampo.z;vec2 c=uCampo.xy+vec2((k.x+mod(k.y,2.)*.5)*s,k.y*s*.8660254);float h=terreno(c,s*.6).x;float d=(c.x+c.y*.35+420.)/900.;float g=clamp(uSube*2.2-(1.-d)-azar(k)*.25,0.,1.);g=g*g*(3.-2.*g);if(h<4.||g<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
 int v=gl_VertexID;vec2 e;float z;vec3 N;float R=s*.5773503*.94;if(v<36){int f=v/6,q=v%6;int a=(q==0||q==2||q==3)?0:1;float w=(q==0||q==1||q==4)?0.:1.;float A=(float((f+a))+.5)*1.0471976,M=(float(f)+1.)*1.0471976;e=vec2(cos(A),sin(A))*R;z=w;N=vec3(cos(M),sin(M),0.);}else{int f=(v-36)/3,q=(v-36)%3;float A=(float(f+(q==2?1:0))+.5)*1.0471976;e=q==0?vec2(0.):vec2(cos(A),sin(A))*R;z=1.;N=vec3(0.,0.,1.);}
 float H=(h*.001*uEx*1.15+uDist*.004+onda(c))*g*(1.+.06*sin(uT*1.3+c.x*.02+c.y*.03));vP=vec3(c+e,z*H);vN=N;vH=h;vQ=z;gl_Position=uVP*vec4(vP,1.);}`,
BASE + FIN + NIEBLA + `in vec3 vN,vP;in float vH,vQ;void main(){vec3 n=normalize(vN);vec3 s=normalize(vec3(.35,.86,.22));float al=clamp(vH/3600.,0.,1.);vec3 b=mix(vec3(.05,.045,.07),vec3(.30,.26,.30),al);vec3 c=b*(.18+.5*max(n.z,0.))+b*vec3(1.6,.62,.20)*max(dot(n,s),0.)*2.6*uAma;c+=uA*pow(al,1.5)*.55*step(.5,n.z)*uAma;c+=uB*b*max(dot(n,normalize(vec3(-.6,-.7,.3))),0.)*1.1;c*=mix(.25,1.,smoothstep(0.,.7,vQ));sal=vec4(niebla(c,vP),0.);}`];
export const FILAS = [BASE + `uniform vec4 uCampo;uniform vec2 uCuantos;uniform float uSube;uniform vec4 uGolpe;out float vV,vY,vH;void main(){float i=float(gl_InstanceID)/(uCuantos.y-1.),x=float(gl_VertexID/2)/(uCuantos.x-1.);float a=float(gl_VertexID%2);vec2 p=mix(uCampo.xy,uCampo.zw,vec2(x,i));float h=terreno(p,6.).x*.001*uEx;float bd=smoothstep(0.,.10,x)*smoothstep(1.,.90,x);
 float k=0.;for(int j=0;j<3;j++){float f=float(j+1);k+=sin(p.x*.022*f+uT*(1.6+f*.7)+i*17.*f)*sin(p.x*.0085*f-uT*.9+i*9.)/f;}float m=smoothstep(.02,1.2,h/uEx*1.);float z=uDist*.004+(h*(1.06+.34*uGolpe.x*sin(uT*2.1+i*8.))+max(k,0.)*uDist*.022*(.30+uGolpe.x)*(m+.10))*bd*uSube;vV=a;vH=z;vY=i;gl_Position=uVP*vec4(p,mix(-uDist*.05,z,a),1.);}`,
BASE + FIN + `in float vV,vY,vH;uniform float uSube;uniform vec4 uGolpe;void main(){float f=fwidth(vV);float l=smoothstep(3.8*f,1.9*f,1.-vV);float g=clamp(vH/(uDist*.045),0.,1.);vec3 c=mix(vec3(.55),mix(uA,vec3(1.),.35)*1.5,g);sal=vec4(c*l*uSube*(.42+.9*g),0.);}`];
export const HAZ = [BASE + `uniform vec3 uP,uD;uniform float uLargo,uA0,uA1;out vec2 vU;void main(){vec2 q=vec2(ivec2(gl_VertexID%2,gl_VertexID/2));vec3 c=uP+uD*uLargo*q.y;vec3 s=normalize(cross(uD,uOjo-c));vU=vec2(q.x*2.-1.,q.y);gl_Position=uVP*vec4(c+s*vU.x*mix(uA0,uA1,q.y),1.);}`,
BASE + FIN + `in vec2 vU;uniform vec3 uTono;uniform float uFuerza;void main(){float x=abs(vU.x);float c=pow(max(1.-x*x,0.),2.2);float g=c*pow(max(1.-vU.y,0.),1.6)*(1.+3.*exp(-vU.y*26.));g*=.88+.12*sin(vU.y*40.-uT*2.+vU.x*3.);sal=vec4(uTono*uFuerza*g,0.);}`];
export const LUCES = [BASE + `layout(location=0)in vec4 aP;layout(location=1)in vec4 aC;out vec4 vC;void main(){vec4 h=uVP*vec4(aP.xyz,1.);gl_Position=h;gl_PointSize=min(aP.w,220.);vC=aC;}`,
BASE + FIN + `in vec4 vC;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float g=pow(1.-r,3.)*.45+smoothstep(.085,.04,r)*2.2;sal=vec4(vC.rgb*g*vC.a,0.);}`];
export const PLENO = `#version 300 es
out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,.99999,1.);}`;
export const CIELO = [PLENO, BASE + FIN + NIEBLA + `in vec2 vU;uniform vec3 uDx,uDy,uDz;uniform float uNoche;void main(){vec2 q=vU*2.-1.;vec3 d=normalize(uDz+uDx*q.x+uDy*q.y);vec3 c=cielo(d);vec3 g=d*140.;vec3 i=floor(g);float r=fract(sin(dot(i,vec3(12.98,78.23,37.72)))*43758.54);float e=smoothstep(.34,.0,length(fract(g)-.5))*step(.9965,r);c+=e*(.5+.5*sin(uT*2.+r*900.))*.7*uNoche*smoothstep(-.05,.25,d.z);
 if(uAma>0.){vec3 s=normalize(vec3(.10,.99,.02+.085*uAma));float k=max(dot(d,s),0.);c+=uAma*(vec3(1.,.36,.10)*pow(k,14.)*.55+vec3(1.,.55,.22)*pow(k,220.)*1.2+vec3(1.,.8,.55)*smoothstep(.9991,.9995,k)*3.)*smoothstep(-.02,.02,d.z);}
 sal=vec4(c,0.);}`];
export const BAJA = [PLENO, `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uS;uniform float uPrim;out vec4 s;void main(){vec2 t=.5/vec2(textureSize(uS,0));vec4 c=vec4(0.);for(int i=0;i<4;i++)c+=textureLod(uS,vU+t*vec2(i%2*2-1,i/2*2-1)*1.0,0.);c*=.25;if(uPrim>.5){float m=max(c.r,max(c.g,c.b));c.rgb*=smoothstep(.62,1.5,m);c.rgb=min(c.rgb,vec3(6.));}s=vec4(c.rgb,1.);}`];
export const SUBE = [PLENO, `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uS;out vec4 s;void main(){vec2 t=1./vec2(textureSize(uS,0));vec3 c=textureLod(uS,vU,0.).rgb*4.;for(int i=0;i<4;i++){c+=textureLod(uS,vU+t*vec2(i%2*2-1,i/2*2-1),0.).rgb;vec2 o=i<2?vec2(i*2-1,0):vec2(0,i*2-5);c+=textureLod(uS,vU+t*o,0.).rgb*2.;}s=vec4(c/16.,1.);}`];
export const REVELA = [PLENO, `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uS,uBr;uniform float uBrillo,uFunde,uT;uniform vec2 uPant;out vec4 s;
vec3 aces(vec3 z){z*=.72;return pow(clamp(z*(2.51*z+.03)/(z*(2.43*z+.59)+.14),0.,1.),vec3(.4545));}
vec3 directo(vec3 c){float m=max(c.r,max(c.g,c.b));float k=m<.82?m:.82+.18*(1.-exp(-(m-.82)/.18));c*=m>0.?k/m:1.;c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec4 c=texture(uS,vU);vec3 b=texture(uBr,vU).rgb*uBrillo;vec3 a=aces(c.rgb+b),d=directo(c.rgb+b*.35);vec3 o=mix(a,d,clamp(c.a,0.,1.));vec2 q=vU-.5;o*=1.-dot(q,q)*.42*(1.-c.a);o+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-.5)/200.;s=vec4(o*uFunde,1.);}`];
export const ESTUDIO = [PLENO, `#version 300 es
precision highp float;in vec2 vU;uniform vec3 uA;uniform float uK,uAsp;out vec4 s;void main(){vec2 q=(vU-vec2(.5,.52))*vec2(uAsp,1.);float r=length(q);vec3 c=mix(uA*.055+vec3(.018,.019,.024),vec3(.004,.004,.006),smoothstep(.05,.95,r));s=vec4(c*uK,uK);}`];
