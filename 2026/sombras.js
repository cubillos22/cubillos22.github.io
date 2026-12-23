// Los programas de la tarjeta gráfica: mapa de papel en capas, piezas de cartón, láminas, carteles, letras y rutas.
export const BASE = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform mat4 uVP,uVL;uniform vec3 uOjo,uLuz,uFon,uBajo,uAlto;uniform sampler2D uH0,uH1,uH2,uZ;uniform vec4 uR0,uR1,uR2;uniform vec4 uOnda[3],uPl[2];uniform float uEx,uT,uDist,uPxKm,uZs;uniform vec2 uPant;
const vec3 PASO=vec3(1.8,.55,.2);
vec4 toma(sampler2D s,vec4 r,vec2 p,float l){vec2 v=(p-r.xy)/(r.zw-r.xy);return textureLod(s,vec2(v.x,1.-v.y),max(l,0.));}
float peso(vec4 r,vec2 p,float m){vec2 a=(p-r.xy)/m,b=(r.zw-p)/m;return clamp(min(min(a.x,a.y),min(b.x,b.y)),0.,1.);}
vec4 terreno(vec2 p,float fw){float l=log2(max(fw,.001));vec4 t=toma(uH0,uR0,p,l-log2(PASO.x));float w=peso(uR1,p,24.);if(w>0.)t=mix(t,toma(uH1,uR1,p,l-log2(PASO.y)),w);w=peso(uR2,p,9.);if(w>0.)t=mix(t,toma(uH2,uR2,p,l-log2(PASO.z)),w);t.xyz*=smoothstep(0.,1.,peso(uR0,p,40.));
 for(int i=0;i<2;i++)if(uPl[i].z>0.){float k=smoothstep(1.35,1.,length(p-uPl[i].xy)/uPl[i].z);t.x=mix(t.x,uPl[i].w,k);t.yz*=1.-k;}return t;}
float onda(vec2 p){float z=0.;for(int i=0;i<3;i++){vec4 o=uOnda[i];if(o.w==0.)continue;float r=length(p-o.xy),a=abs(o.w)*2.2+uDist*.022;float q=(r-o.z)/a;z+=o.w*exp(-q*q)*cos(q*1.4)/(1.+o.z/uDist*1.6);}return z;}
float azar(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float sol(vec3 p){if(uZs<=0.)return 1.;vec3 q=(uVL*vec4(p,1.)).xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.||q.z>1.)return 1.;float s=0.;float g=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<6;i++){float a=g+float(i)*2.4;float r=sqrt((float(i)+.5)/6.)*uZs*1.5;s+=step(q.z-.0012,textureLod(uZ,q.xy+vec2(cos(a),sin(a))*r,0.).r);}return s/6.;}
vec3 recta(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
`.replace("float sol(", "\n#ifdef FRAG\nfloat sol(").replace("vec3 recta(", "\n#endif\nvec3 recta(");
const F = BASE.replace("#version 300 es\n", "#version 300 es\n#define FRAG 1\n") + "layout(location=0)out vec4 sal;";
export const TERRENO = [BASE + `layout(location=0)in vec2 aG;uniform vec2 uC;uniform float uCel,uN,uPaso;out vec2 vG;void main(){vec2 c=floor(uC/(2.*uCel)+.5)*2.*uCel;vec2 p=c+aG*uCel;vec2 d=abs(p-uC)/uCel/(uN*.5);float a=clamp((max(d.x,d.y)-.70)/.2,0.,1.);p-=fract(aG*.5)*2.*uCel*a;vG=p;float h=terreno(p,uCel*(1.+a)*1.5).x;if(h>1.){float k=h/uPaso;h=uPaso*(floor(k)+smoothstep(.86,1.,fract(k)));}gl_Position=uVP*vec4(p,h*.001*uEx+onda(p),1.);}`,
F + `in vec2 vG;uniform vec4 uHueco;uniform float uPaso;uniform vec2 uRampa;uniform vec4 uAgua;uniform vec3 uAguaC;
void main(){if(abs(vG.x-uHueco.x)<uHueco.z&&abs(vG.y-uHueco.y)<uHueco.w)discard;
 float fw=max(length(dFdx(vG)),length(dFdy(vG)));fw=min(fw,uDist*.05);float h=terreno(vG,fw*1.1).x,e=uPaso,k=floor(h/e);if(h<1.)k=-1.;float z=max(k,0.)*e*.001*uEx+onda(vG);vec3 P=vec3(vG,z);
 vec2 s=normalize(uLuz.xy);float ta=uLuz.z/length(uLuz.xy);vec3 b=k<0.?uFon:mix(uBajo,uAlto,clamp(floor((k-uRampa.x)/uRampa.y*4.+.001)/3.,0.,1.));
 float sh=0.;for(int i=1;i<=10;i++){float r=uDist*.0011*float(i*i)*.5;float g=terreno(vG+s*r,fw*.8).x;float kg=g<1.?-1.:floor(g/e);sh=max(sh,step(k+.5,kg)*step(r*ta,(kg-k)*e*.001*uEx));}
 sh=max(sh,1.-sol(P+vec3(0.,0.,uDist*.0006)));
 if(uAgua.w>0.&&h<uAgua.w&&length(vG-uAgua.xy)<uAgua.z){b=uAguaC;float w=abs(fract((h-uAgua.w)/18.)-.5);b=mix(b,vec3(1.),smoothstep(.46,.49,w)*.35);}
 float w=fwidth(h/e),f=fract(h/e);float borde=k<0.?0.:smoothstep(1.7*w,.5*w,f)*smoothstep(.6,.15,w);
 vec3 c=mix(b,b*.40+vec3(.004),sh);c=mix(c,min(b*1.25+.10,vec3(1.)),borde*(1.-sh)*.9);
 float l=length(P-uOjo);float fo=1.-exp(-pow(l/(uDist*3.1),4.));c=mix(c,uFon,clamp(fo,0.,1.));sal=vec4(c,1.);}`];
export const CIELO = [`#version 300 es
void main(){gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,.99999,1.);}`, `#version 300 es
precision highp float;uniform vec3 uFon;out vec4 s;void main(){s=vec4(uFon,1.);}`];
// Piezas de cartón: color por vértice. El alfa del color es la fase para crecer o saltar.
export const PIEZA = [BASE + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uM;uniform float uSalto,uCrece;out vec3 vP,vN;flat out vec3 vC;
void main(){vec3 p=aP;float a=aC.a*255.;if(a<254.5){float f=a/250.;if(uSalto>0.)p.z+=uSalto*abs(sin(uT*7.4+f*6.283));if(uCrece<9.){float k=clamp((uCrece-f)/.35,0.,1.);k=1.-pow(1.-k,3.);p.z*=k;if(k<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}}}vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*aN;vC=recta(aC.rgb);gl_Position=uVP*w;}`,
F + `in vec3 vP,vN;flat in vec3 vC;uniform vec4 uTinte;void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float nl=dot(n,uLuz);float so=nl>0.?sol(vP+n*uDist*.0010):0.;float l=smoothstep(0.,.12,nl)*so;vec3 b=mix(vC,uTinte.rgb,uTinte.a);float o=dot(b,vec3(.3,.6,.1));
 vec3 c=b*mix(.34,mix(.74,1.,smoothstep(.1,.75,nl)),l);c+=mix(.030,.0,smoothstep(0.,.05,o))*mix(.25,1.4*max(nl,0.)+.3,l);sal=vec4(c,1.);}`];
export const SOMBRA = [`#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=2)in vec4 aC;uniform mat4 uVL,uM;uniform float uSalto,uCrece,uT,uEsc;void main(){vec3 p=aP*uEsc;float a=aC.a*255.;if(uEsc==1.&&a<254.5){float f=a/250.;if(uSalto>0.)p.z+=uSalto*abs(sin(uT*7.4+f*6.283));if(uCrece<9.){float k=clamp((uCrece-f)/.35,0.,1.);k=1.-pow(1.-k,3.);p.z*=k;}}gl_Position=uVL*uM*vec4(p,1.);}`, `#version 300 es
precision highp float;out vec4 s;void main(){s=vec4(1.);}`];
export const LETRA = [BASE + `layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;uniform mat4 uM;out vec3 vP,vN;void main(){vec4 w=uM*vec4(aP*32767./8000.,1.);vP=w.xyz;vN=mat3(uM)*aN.xyz;gl_Position=uVP*w;}`,
F + `in vec3 vP,vN;uniform mat4 uM;uniform vec3 uTono,uCanto;void main(){vec3 n=normalize(vN);float c=smoothstep(.80,.97,dot(n,-normalize(uM[1].xyz)));float nl=dot(n,uLuz);float so=nl>0.?sol(vP+n*uDist*.001):0.;vec3 k=uCanto*mix(.45,1.,smoothstep(0.,.2,nl)*so);sal=vec4(mix(k,uTono,c),1.);}`];
// Cartel: una foto, una etiqueta o una silueta recortada, parada en la escena
export const CARTEL = [BASE + `uniform mat4 uM;uniform vec4 uE;out vec2 vU;out vec3 vP;void main(){vec2 q=vec2(ivec2(gl_VertexID%2,gl_VertexID/2));vU=vec2(q.x,1.-q.y)*uE.xy+uE.zw;vec4 w=uM*vec4(q.x-.5,0.,q.y,1.);vP=w.xyz;gl_Position=uVP*w;}`,
F + `in vec2 vU;in vec3 vP;uniform sampler2D uI;uniform vec4 uLiso;uniform float uK,uCorte;void main(){vec4 t=texture(uI,vU);float a=uCorte>.5?clamp((t.a-.5)/max(fwidth(t.a),.02)+.5,0.,1.):1.;if(a<.02)discard;vec3 c=recta(t.rgb);c=mix(c,uLiso.rgb,uLiso.a);float s=sol(vP-normalize(vP-uOjo)*uDist*.004);sal=vec4(c*mix(.62,1.,s)*uK,a);}`];
export const SOMBRAC = [`#version 300 es
precision highp float;uniform mat4 uVL,uM;out vec2 vU;void main(){vec2 q=vec2(ivec2(gl_VertexID%2,gl_VertexID/2));vU=vec2(q.x,1.-q.y);gl_Position=uVL*uM*vec4(q.x-.5,0.,q.y,1.);}`, `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uI;uniform float uCorte;out vec4 s;void main(){if(uCorte>.5&&texture(uI,vU).a<.5)discard;s=vec4(1.);}`];
// Lámina de hexágonos: cada una es una variable; al juntarse se vuelven un solo mapa con relieve
export const LAMINA = [BASE + `layout(location=0)in vec3 aP;layout(location=1)in vec3 aN;layout(location=2)in vec4 aC;uniform mat4 uM;uniform float uSem,uJunto,uSube;uniform vec3 uTono;out vec3 vP,vN;flat out vec3 vC;
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(azar(i),azar(i+vec2(1,0)),f.x),mix(azar(i+vec2(0,1)),azar(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 c=(aC.xy*255.-vec2(8.));vec2 q=c*.45+uSem*7.31;float v=ru(q)*.65+ru(q*2.3+4.)*.35;float j=clamp(1.15-length(c-vec2(2.,1.))*.16+(ru(c*.6+3.)-.5)*.55,0.,1.);float n=floor(clamp(mix((v-.2)*1.6,j,uJunto),0.,.999)*4.);
 vec3 p=aP;if(aP.z>0.)p.z=mix(aP.z,aP.z+.12+n*n*.30,uSube);vec3 A=vec3(.92,.92,.90),B=uTono;vec3 k=mix(A,B,n/3.);vec3 J=n<.5?A:n<1.5?vec3(1.,.66,0.):n<2.5?vec3(.75,.0015,0.):vec3(.006);vC=mix(k,J,uJunto);vec4 w=uM*vec4(p,1.);vP=w.xyz;vN=mat3(uM)*aN;gl_Position=uVP*w;}`,
F + `in vec3 vP,vN;flat in vec3 vC;void main(){vec3 n=normalize(vN);float nl=dot(n,uLuz);float so=nl>0.?sol(vP+n*uDist*.001):0.;float l=smoothstep(0.,.12,nl)*so;vec3 c=vC*mix(.38,mix(.74,1.,smoothstep(.1,.75,nl)),l)+.012*l;sal=vec4(c,1.);}`];
// Ruta: cinta de tinta plana pegada al mapa o en arco
export const CINTA = [BASE + `layout(location=0)in vec4 aS;layout(location=1)in vec4 aD;uniform float uAncho,uAlt;uniform vec2 uBase;out float vS;void main(){int k=gl_VertexID;float e=float(k/2),l=float(k%2)*2.-1.;
 vec3 a=vec3(aS.xy,terreno(aS.xy,uPxKm*2.).x*.001*uEx+onda(aS.xy)),b=vec3(aS.zw,terreno(aS.zw,uPxKm*2.).x*.001*uEx+onda(aS.zw));if(uAlt>0.){a.z=mix(uBase.x,uBase.y,aD.x)+aD.z*uAlt;b.z=mix(uBase.x,uBase.y,aD.y)+aD.w*uAlt;}float o=uDist*.004;a.z+=o;b.z+=o;
 vec4 A=uVP*vec4(a,1.),B=uVP*vec4(b,1.);if(A.w<.001||B.w<.001){gl_Position=vec4(2.,2.,2.,1.);return;}vec2 d=(B.xy/B.w-A.xy/A.w)*uPant;d=length(d)>1e-4?normalize(d):vec2(1.,0.);vec4 q=e<.5?A:B;q.xy+=(vec2(-d.y,d.x)*l*uAncho+d*(e*2.-1.)*uAncho*.45)/uPant*q.w*2.;q.z-=.0006*q.w;gl_Position=q;vS=mix(aD.x,aD.y,e);}`,
F + `in float vS;uniform float uAvance;uniform vec3 uTono;void main(){if(vS>uAvance)discard;sal=vec4(uTono,1.);}`];
// Foto en 3D: el fondo se hunde detrás de la ventana y las personas salen del marco
export const FOTO3D = [BASE + `uniform mat4 uM;uniform sampler2D uD;uniform vec2 uDim;uniform float uCapa,uAbre;uniform ivec2 uG;out vec3 vL,vP;out vec2 vU;
void main(){int c=gl_VertexID/6,q=gl_VertexID%6;vec2 g=vec2(ivec2(c%uG.x,c/uG.x)+ivec2(q==1||q==2||q==4?1:0,q==2||q==4||q==5?1:0))/vec2(uG);vU=vec2(g.x,1.-g.y);vec2 d=textureLod(uD,vU,0.).rg;float w=uDim.x,y=uCapa<.5?w*.42*(1.-d.r):w*(.40*(1.-d.g)-.20);y*=uAbre;y-=uCapa*w*.014;float s=1.+y/w*.42;if(uCapa<.5)s+=.06*uAbre;
 vec3 p=vec3((g.x-.5)*w*s,y,uDim.y*(.5+(g.y-.5)*s));vL=p;vec4 m=uM*vec4(p,1.);vP=m.xyz;gl_Position=uVP*m;}`,
F + `in vec3 vL,vP;in vec2 vU;uniform sampler2D uI;uniform mat4 uM;uniform vec2 uDim;uniform vec3 uOjoL;uniform float uCapa;
void main(){vec4 t=texture(uI,vU);float a=uCapa>.5?clamp((t.a-.5)/max(fwidth(t.a),.02)+.5,0.,1.):1.;float z=gl_FragCoord.z;if(vL.y>0.){vec3 r=vL-uOjoL,h=uOjoL-r*(uOjoL.y/r.y);if(abs(h.x)>uDim.x*.5||h.z<0.||h.z>uDim.y)discard;vec4 q=uVP*(uM*vec4(h,1.));z=mix(q.z/q.w*.5+.5,z,.02);}else if(uCapa<.5&&(abs(vL.x)>uDim.x*.5||vL.z<0.||vL.z>uDim.y))discard;if(a<.02)discard;gl_FragDepth=z;
 vec3 P=vP;if(uCapa<.5)P=(uM*vec4(vL.x,min(vL.y,uDim.x*.05),vL.z,1.)).xyz;else P-=normalize(vP-uOjo)*uDist*.006;float s=sol(P);sal=vec4(recta(t.rgb)*mix(.60,1.,s),a);}`];
const PLENO = `#version 300 es
out vec2 vU;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vU=p*.5+.5;gl_Position=vec4(p,.99999,1.);}`;
// El papel sale tal cual (alfa 1); los regalos de metal pasan por el revelado de cine (alfa 0)
const VER = `vec3 aces(vec3 z){z*=.72;return pow(clamp(z*(2.51*z+.03)/(z*(2.43*z+.59)+.14),0.,1.),vec3(.4545));}
vec3 directo(vec3 c){c=clamp(c,0.,1.);return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
vec3 ver(sampler2D s,vec2 u){vec4 c=texture(s,u);return mix(aces(c.rgb),directo(c.rgb),clamp(c.a,0.,1.));}
`;
export const REVELA = [PLENO, `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uS;uniform float uFunde;out vec4 s;
${VER}void main(){s=vec4(ver(uS,vU)*uFunde,1.);}`];
// Las transiciones: una escena se vuelve la otra con algo que se toca. A sale, B entra, p va de 0 a 1
export const PASO = [PLENO, `#version 300 es
precision highp float;in vec2 vU;uniform sampler2D uA,uB,uS;uniform int uTipo;uniform float uP,uAsp,uT;uniform vec4 uF,uE;uniform vec3 uK;out vec4 s;
${VER}
float az(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float ru(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return ru(p)*.5+ru(p*2.1+3.)*.25+ru(p*4.3+7.)*.125+ru(p*9.1+1.)*.0625;}
vec4 titere(vec2 u,vec2 pie,float alto){vec2 q=vec2((u.x-pie.x)*uAsp/(alto*uE.x),(u.y-pie.y)/alto);if(uE.y>.5)q.x=1.-q.x;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);return texture(uS,vec2(q.x,1.-q.y));}
float luzB(vec2 u){vec3 c=ver(uB,u);return dot(c,vec3(.3,.5,.2));}
void main(){vec2 u=vU,a=vec2(u.x*uAsp,u.y);float p=uP;vec3 o;
 if(uTipo==1){ // telón: yo lo arrastro de derecha a izquierda
  float h=uE.w*.76,xl=mix(1.1+.1/uAsp,-.75,smoothstep(0.,.86,p)),xr=mix(2.6,-.35,smoothstep(.12,1.,p));float dv=u.y-h;float el=xl+.16*pow(abs(dv),1.35)*(dv>0.?.7:1.)+.012*sin(u.y*9.+p*14.),er=xr+.22*(1.-u.y)*(1.-u.y)+.02*sin(u.y*7.+p*16.);
  o=u.x>er?ver(uB,u):ver(uA,u);float som=u.x<el?smoothstep(.07,.0,el-u.x):smoothstep(.09,.0,u.x-er);o*=1.-.45*som*step(.001,abs(u.x-el));
  if(u.x>=el&&u.x<=er){float f=(u.x-el)*uAsp*6.5+sin(u.y*2.6+p*8.)*.55+(u.y-h)*(u.y-h)*1.6;float w=abs(fract(f)-.5)*2.;o=mix(uK*.52,uK,smoothstep(.28,.34,w));o=mix(o,uK*.80,smoothstep(.62,.68,w));o=mix(o,min(uK*1.12+.05,vec3(1.)),smoothstep(.93,.96,w));o=mix(o,uK*.4,smoothstep(.006,.0,u.x-el));}
  vec4 m=titere(u,vec2(xl-.012,-.04+.012*abs(sin(p*22.))),uE.w);o=mix(o,m.rgb,m.a);
 }else if(uTipo==2){ // puntos de imprenta
  float n=uAsp>1.?34.:46.;mat2 R=mat2(.7071,.7071,-.7071,.7071);vec2 q=R*a*n,c=(floor(q)+.5);vec2 cu=transpose(R)*c/n;float g=dot(vec2(cu.x/uAsp,cu.y),normalize(vec2(1.,.55)))/1.36;float r=clamp((p*1.75-g)*1.15,0.,1.)*.78;float d=length(q-c)-r;float e=fwidth(length(q))*1.;o=mix(ver(uB,u),ver(uA,u),smoothstep(-e,e,d));
 }else if(uTipo==3){ // papel rasgado
  vec2 n=normalize(vec2(1.,-.38));float pos=mix(-.52,1.18*uAsp/max(uAsp,1.)+.12,smoothstep(0.,1.,p))*max(uAsp,1.);float d=dot(a,n)-pos;float bo=(fbm(a*5.)-.45)*.22+(fbm(a*31.)-.45)*.035;float bl=.018+.05*fbm(a*8.+4.);vec2 ua=u+vec2(.0,-.02)*p;o=d<bo?ver(uB,u):ver(uA,ua);if(d<bo)o*=1.-.42*smoothstep(-.10,.0,d-bo);if(d>=bo&&d<bo+bl)o=vec3(.965,.96,.945)*(.90+.10*ru(a*90.));
 }else if(uTipo==4||uTipo==9){ // entrar en algo: pantalla (4) o círculo (9)
  float e=p*p*(3.-2.*p),z=exp(mix(log(max(uF.z,.02)),log(.5),e));vec2 hs=vec2(z,mix(uF.w/uF.z*z,.5,smoothstep(.35,1.,e))),c=mix(uF.xy,vec2(.5),smoothstep(0.,1.,e));vec2 r=(u-c)/hs;vec2 ua=uF.xy+(u-c)*max(uF.zw/hs,vec2(uTipo==4?0.:.26));float R9=hs.x*mix(1.,2.4,smoothstep(.45,1.,e))*max(1.,uAsp);vec2 ub=uTipo==4?.5+(u-c)/hs*.5:mix(.5+(u-c)*max(1.,.5/max(R9,.01)),u,smoothstep(.35,.62,R9));ua=abs(mod(ua+1.,2.)-1.);ub=1.-abs(1.-abs(ub));float d=uTipo==4?max(abs(r.x),abs(r.y))-1.:length(r*vec2(1.,hs.y/hs.x/uAsp*1.))*1.-mix(1.,2.4,smoothstep(.45,1.,e));float w=fwidth(d);float m=smoothstep(w,-w,d);m*=smoothstep(.02,.12,p);o=mix(ver(uA,clamp(ua,0.,1.)),ver(uB,clamp(ub,0.,1.)),m);float bo=smoothstep(.035,.03,abs(d-.0));o=mix(o,vec3(.965),bo*(1.-smoothstep(.75,1.,p))*smoothstep(.02,.1,p)*step(0.,d));
 }else if(uTipo==5){ // la escena sube y la otra entra por debajo, como hojas
  float y=1.-smoothstep(0.,1.,p);o=u.y<1.-y?ver(uB,vec2(u.x,u.y+y)):ver(uA,vec2(u.x,u.y-(1.-y)*.45));float d=u.y-(1.-y);if(d>0.)o*=1.-.5*smoothstep(.08,.0,d);if(abs(d)<.006)o=vec3(.965);
 }else if(uTipo==6){ // pasar la hoja
  vec2 n=normalize(vec2(1.,-.55));float M=dot(vec2(uAsp,0.),n),m=dot(vec2(0.,1.),n);float f=mix(M+.02,m-.62*(M-m),p*p*(3.-2.*p));float d=dot(a,n);vec2 r=a+n*2.*(f-d);bool enc=r.x<=uAsp&&r.y>=0.&&r.x>=0.&&r.y<=1.;if(d>f){o=ver(uB,u);o*=1.-.40*smoothstep(.16,.0,d-f);}else if(enc){float q=(f-d);o=vec3(.955,.95,.935)*(1.-.16*smoothstep(.10,.0,q));vec3 tr=ver(uA,vec2(r.x/uAsp,r.y));o=mix(o,tr,.07);}else{o=ver(uA,u);float q=f-d;vec2 rr=a+n*2.*(f-d);float fu=max(max(rr.x-uAsp,-rr.y),max(-rr.x,rr.y-1.));o*=1.-.38*smoothstep(.07,.0,fu)*step(0.,q);}
 }else if(uTipo==7){ // primero es un plano dibujado y después se vuelve lugar
  float su=smoothstep(0.,.36,p);vec3 A=ver(uA,u);vec2 px=vec2(1.,uAsp)*.0011*(uAsp>1.?1.:1.8);float gx=luzB(u+vec2(px.x,0.))-luzB(u-vec2(px.x,0.)),gy=luzB(u+vec2(0.,px.y))-luzB(u-vec2(0.,px.y));float l=smoothstep(.035,.11,length(vec2(gx,gy)));vec2 gr=abs(fract(a*14.)-.5);float g=smoothstep(.487,.495,max(gr.x,gr.y))*.22;vec3 P=mix(uK,vec3(.97),max(l,g));float d=su*1.12-.06-u.y+.02*sin(u.x*3.+p*4.)*(1.-su);float D=fwidth(u.y);o=mix(A*(1.-.45*smoothstep(-.07,.0,d)),P,smoothstep(-D,D,d));float q=smoothstep(.50,1.,p)*1.30-.15;float de=q-(u.y*.55+(u.x-.0)*.45);float ce=smoothstep(-.02,.02,de+(fbm(a*7.)-.45)*.16);o=mix(o,ver(uB,u),ce);
 }else if(uTipo==8){ // el mapa doblado se abre en pliegues
  float e=smoothstep(0.,1.,p),W=mix(.02,1.,e);float x=(u.x-.5)/W+.5;float k=x*6.,i=floor(k),f=fract(k);float su=mod(i,2.)<.5?f:1.-f;float dy=(su-.5)*(1.-e)*.16;float H=mix(.72,1.,smoothstep(.2,1.,e));float y=(u.y-.5-dy)/H+.5;bool en=x>0.&&x<1.&&y>0.&&y<1.;vec3 A=ver(uA,u);float so=max(abs(u.x-.5)-W*.5,abs(u.y-.5)-H*.5);A*=1.-.42*smoothstep(.07,.0,so);o=A;if(en){o=ver(uB,vec2(x,y));o*=mix(1.,mod(i,2.)<.5?1.04:.70,1.-e);float bl=max(abs(x-.5),abs(y-.5));o=mix(o,vec3(.97),smoothstep(.492,.495,bl)*(1.-smoothstep(.85,1.,e)));}
 }else{ // las bicis (o el avión) jalan la hoja nueva
  float x=mix(-.30,1.45,smoothstep(0.,1.,p));float ed=x+.012*sin(u.y*8.+p*18.)+.03*(u.y-.4);o=u.x<ed?ver(uB,vec2(clamp(u.x+max(1.-ed,0.)*.55,0.,1.),u.y)):ver(uA,u);float d=u.x-ed;if(d>0.)o*=1.-.40*smoothstep(.06,.0,d);if(d<0.&&d>-.007)o=vec3(.965);vec4 m=titere(u,vec2(x-uE.w*uE.x/uAsp*.35,uE.z+.014*abs(sin(p*26.))),uE.w);o=mix(o,m.rgb,m.a);}
 s=vec4(o,1.);}`];
