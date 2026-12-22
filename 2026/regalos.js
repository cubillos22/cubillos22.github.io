// Los regalos de mis estudiantes en 3D: moneda dorada, medalla del águila y águila de bronce.
// Las monedas son mallas levantadas con el relieve sacado de las fotos; el águila es un modelo hecho pluma por pluma.
const AMB = `
vec3 estudio(vec3 d,float r){ // estudio de luz: caja grande arriba, dos tiras y piso oscuro
 float s=.06+r*.9; vec3 c=mix(vec3(.018,.02,.03),vec3(.10,.11,.15),smoothstep(-.6-s,.9+s,d.z));
 float a=smoothstep(.80-s,.80+s*.6,d.z)*1.5; c+=vec3(1.,.97,.92)*a;
 float t1=smoothstep(.20+s,.02,abs(d.x*.8+d.y*.35-.52))*smoothstep(-.45-s,.05+s,d.z)*smoothstep(1.02,.80,d.z); c+=uTinteA*t1*1.7;
 float t2=smoothstep(.16+s,.02,abs(d.x*.85-d.y*.30+.66))*smoothstep(-.60-s,.0+s,d.z)*smoothstep(1.02,.75,d.z); c+=uTinteB*t2*1.5;
 float f=smoothstep(.55-s,.75+s*.5,-d.y*.92+d.z*.30)*(.32+.5*step(.0,r)); c+=vec3(.95,.97,1.)*f*.45;
 return c;}
vec3 metalico(vec3 n,vec3 v,vec3 col,float rug,float ao){ vec3 r=reflect(-v,n); float nv=max(dot(n,v),0.); vec3 F=col+(1.-col)*pow(1.-nv,5.)*.9; vec3 l=estudio(r,rug); vec3 h=normalize(v+uLuz); float e=pow(max(dot(n,h),0.),mix(420.,18.,sqrt(rug)))*mix(5.,.7,sqrt(rug)); return F*(l+e*uLuzC)*ao+col*estudio(n,1.)*.28*ao;}
vec3 lacado(vec3 n,vec3 v,vec3 col,float ao){ vec3 r=reflect(-v,n); float nv=max(dot(n,v),0.); float F=.045+.955*pow(1.-nv,5.); vec3 h=normalize(v+uLuz); float e=pow(max(dot(n,h),0.),260.)*3.; return col*(estudio(n,1.)*1.1+uLuzC*max(dot(n,uLuz),0.)*.55)*ao+F*(estudio(r,.06)+e*uLuzC);}
`;
const COMUN = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;uniform vec3 uOjo,uLuz,uLuzC,uTinteA,uTinteB;uniform float uMezcla;in vec3 vP;out vec4 sal;`;
const VS_CARA = `#version 300 es
precision highp float;precision highp int;uniform mat4 uVP,uM;uniform sampler2D uN;uniform vec4 uG;uniform float uL,uRE,uAlto,uMitad,uCara;uniform int uDisco;out vec3 vP;out vec2 vT;
void main(){int c=gl_VertexID/6,q=gl_VertexID%6,nx=int(uG.x);ivec2 k=ivec2(c%nx,c/nx)+ivec2(q==1||q==2||q==4?1:0,q==2||q==4||q==5?1:0);vec2 g=vec2(k)/uG.xy;vec2 p;
 if(uDisco==1){float r=pow(g.y,.75)*uRE,a=g.x*6.2831853;p=vec2(cos(a),sin(a))*r;}else p=(g*2.-1.)*uL;
 vT=p/uL*.5+.5;float h=textureLod(uN,vec2(vT.x,(2.+clamp(vT.y,.001,.999))/3.),0.).r;
 vec3 w=vec3(p.x*uCara,-uCara*(uMitad+h*uAlto),-p.y);vP=(uM*vec4(w,1.)).xyz;gl_Position=uVP*vec4(vP,1.);}`;
const FS_CARA = COMUN + `in vec2 vT;uniform sampler2D uC,uN;uniform mat4 uM;uniform float uCara,uFuerza;uniform int uDisco;` + AMB + `
void main(){vec4 c=texture(uC,vT);if(uDisco==0&&c.a<.5)discard;vec2 y=vec2(vT.x,clamp(vT.y,.0008,.9992)/3.);vec2 m=vec2(texture(uN,y).r,texture(uN,y+vec2(0,1./3.)).r)*2.-1.;float h=texture(uN,y+vec2(0,2./3.)).r;
 m*=uFuerza;vec3 n=normalize(vec3(m.x*uCara,-uCara*sqrt(max(1.-dot(m,m),.05)),-m.y));n=normalize(mat3(uM)*n);vec3 v=normalize(uOjo-vP);if(dot(n,v)<.02)n=normalize(n+v*(.02-dot(n,v)));
 vec3 a=c.rgb*c.rgb*(c.rgb*.3+.7);vec3 l;
 if(uDisco==1){float me=smoothstep(-.02,.10,c.r-c.b);float ao=mix(.55,1.,smoothstep(.2,.42,h));float b=dot(c.rgb,vec3(.4,.5,.1));vec3 oro=vec3(1.,.60,.17);vec3 foto=vec3(1.,.66,.24)*b*b*b*1.35;l=mix(lacado(n,v,a*.75+vec3(.001,.002,.012),1.),metalico(n,v,oro*(.16+.92*b*b),.12,ao*ao)+foto*.55*(.5+.6*max(dot(n,uLuz),0.)),me);}
 else{float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));float me=smoothstep(.20,.05,s)*smoothstep(.20,.50,dot(c.rgb,vec3(.33)));float ao=mix(.62,1.,smoothstep(.1,.45,h));l=mix(lacado(n,v,a*.62,ao),metalico(n,v,a*.50+.02,.26,ao),me*.75);}
 sal=vec4(l,0.);}`;
const VS_CANTO = `#version 300 es
precision highp float;layout(location=0)in vec4 aP;layout(location=1)in vec3 aN;uniform mat4 uVP,uM;uniform float uMitad;out vec3 vP,vN;out float vS;out float vY;void main(){vP=(uM*vec4(aP.x,aP.y*uMitad,aP.z,1.)).xyz;vN=mat3(uM)*aN;vS=aP.w;vY=aP.y;gl_Position=uVP*vec4(vP,1.);}`;
const FS_CANTO = COMUN + `in vec3 vN;in float vS,vY;uniform vec3 uCol;uniform mat4 uM;uniform float uEstria;` + AMB + `
void main(){vec3 n=normalize(vN),v=normalize(uOjo-vP);vec3 t=normalize(cross(mat3(uM)[1],n));float w=fwidth(vS)*uEstria;float s=sin(vS*uEstria*6.2831853);n=normalize(n+t*s*.75*smoothstep(1.2,.3,w)+mat3(uM)[1]*vY*vY*vY*.8);sal=vec4(metalico(n,v,uCol,.22,1.),0.);}`;
const VS_AG = `#version 300 es
precision highp float;layout(location=0)in vec3 aP;layout(location=1)in vec4 aN;layout(location=2)in vec4 aX;uniform mat4 uVP,uM;out vec3 vP,vN,vO;out vec2 vU;out float vA,vW,vL;flat out float vMat;void main(){vO=aP*32767./24000.;vP=(uM*vec4(vO,1.)).xyz;vN=mat3(uM)*(aN.xyz*127./126.);vL=aN.w*127.;vec4 x=floor(aX*255.+.5);vU=vec2(x.x/100.-1.,x.y/200.);vA=x.z/255.;vMat=floor(x.w/64.);vW=mod(x.w,64.)/63.;gl_Position=uVP*vec4(vP,1.);}`;
const FS_AG = COMUN + `in vec3 vN,vO;in vec2 vU;in float vA,vW,vL;flat in float vMat;uniform sampler2D uC;` + AMB + `
float ruido(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 a=vec4(0,1,57,58)+dot(i,vec3(1,57,113));vec4 b=fract(sin(a)*43758.5453),c=fract(sin(a+113.)*43758.5453);vec4 m=mix(b,c,f.z);vec2 k=mix(m.xz,m.yw,f.x);return mix(k.x,k.y,f.y);}
vec3 bultoG(vec3 n,float hx,float hy){vec3 dx=dFdx(vP),dy=dFdy(vP);vec3 a=cross(dy,n),b=cross(n,dx);float d=dot(dx,a);vec3 g=sign(d)*(hx*a+hy*b);return normalize(max(abs(d),1e-12)*n-g);}
vec3 bulto(vec3 n,float h){return bultoG(n,dFdx(h),dFdy(h));}
void main(){vec3 v=normalize(uOjo-vP),n=normalize(vN);if(!gl_FrontFacing&&vMat>1.5&&vMat<2.5)n=-n;float ao=vA;vec3 l;
 if(vMat>2.5){if(vL>90.){vec3 t=texture(uC,vec2(vU.x*.5+.5,1.-vU.y)).rgb;float o=smoothstep(.12,.4,t.r);float g=ruido(vO*900.);n=normalize(n+(vec3(ruido(vO*700.),g,ruido(vO*810.))-.5)*.10);l=mix(lacado(n,v,vec3(.012,.010,.008),1.),metalico(n,v,t*mix(t,vec3(1.),.3)*vec3(1.25,1.02,.66)+.01,.42,1.),o);}
  else{float g=ruido(vec3(vO.x*14.,vO.y*14.,vO.z*160.)+ruido(vO*9.)*2.);n=bulto(n,g*.0011);l=lacado(n,v,vec3(.0050,.0045,.0045)*(.7+.6*g),mix(.4,1.,ao))*vec3(.55);}}
 else{float w=vW,cav=0.;
  if(vMat>1.5){float r=abs(vU.x),L=vL/370.;float f=(vU.y*L-r*.013)*(L>.09?230.:300.);float a=fwidth(f);float k=smoothstep(.9,.25,a);float s1=sin(f*6.2831853),b=.5+.5*cos(f*6.2831853);b*=b;float surco=smoothstep(.12,.04,r);float dh=s1*.0030*(.5+.5*cos(f*6.2831853))*(1.-surco)*k;n=bultoG(n,dh*dFdx(f),dh*dFdy(f));cav=b*k*.6*(1.-surco);w=mix(w,1.,surco*.5);}
  else{float g=ruido(vO*70.)*.6+ruido(vO*160.)*.4;n=bulto(n,g*(vMat>.5?.0022:.0014));w=clamp(w+(g-.5)*.35,0.,1.);}
  float p=clamp(w*1.15*mix(.35,1.,ao)-cav*.55,0.,1.);float pat=ruido(vO*11.);vec3 c=mix(vec3(.020,.013,.009),vec3(.20,.118,.052),smoothstep(.10,.66,p));c=mix(c,vec3(.62,.41,.19),smoothstep(.60,1.,p)*.85);c*=.8+.4*pat;
  l=metalico(n,v,c,mix(.55,.24,p),mix(.16,1.,ao*ao)*(1.-cav*.5));}
 sal=vec4(l,0.);}`;

export async function descomprime(url, avance) {
  const r = await fetch(url); if (!r.ok) throw Error(url + " " + r.status);
  const b = await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); avance?.(); return b;
}
export function programa(gl, vs, fs, atr) {
  const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); p["_" + t] = h; }
  gl.linkProgram(p); p.listo = () => { if (p.u) return p; if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw Error((gl.getProgramInfoLog(p) || "") + (gl.getShaderInfoLog(p["_" + gl.VERTEX_SHADER]) || "") + (gl.getShaderInfoLog(p["_" + gl.FRAGMENT_SHADER]) || ""));
    p.u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace("[0]", ""); p.u[a] = gl.getUniformLocation(p, a); } return p; }; return p;
}
export async function textura(gl, url, { gris = false, niveles = true, repite = false } = {}) {
  const r = await fetch(url); if (!r.ok) throw Error(url + " " + r.status); const im = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }); const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gris ? gl.R8 : gl.RGBA8, gris ? gl.RED : gl.RGBA, gl.UNSIGNED_BYTE, im); t.ancho = im.width; t.alto = im.height; im.close();
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, w, repite ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  if (niveles) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); const e = gl.getExtension("EXT_texture_filter_anisotropic"); if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 8); } else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  return t;
}
export class Regalos {
  constructor(gl, base) { this.gl = gl; this.base = base; this.listo = {}; this.pc = programa(gl, VS_CARA, FS_CARA); this.pb = programa(gl, VS_CANTO, FS_CANTO); this.pa = programa(gl, VS_AG, FS_AG); this.vacio = gl.createVertexArray(); }
  async carga(avance) {
    const gl = this.gl, B = this.base, T = (n, o) => textura(gl, B + n + ".webp", o), J = async n => (await fetch(B + n + ".json")).json(); const inf = this.inf = await J("regalos");
    const caras = async (n, k) => { const [a, an, b, bn] = await Promise.all([T(k + "1"), T(k + "1-n", { gris: true }), T(k + "2"), T(k + "2-n", { gris: true })]); this.listo[n] = { caras: [[a, an], [b, bn]] }; avance?.(n); };
    const circ = []; for (let i = 0; i < 360; i++) { const a = i / 360 * 2 * Math.PI; circ.push(Math.cos(a) * inf.RE, Math.sin(a) * inf.RE); }
    this.canto = { moneda: this.hazCanto(circ), medalla: this.hazCanto(inf.borde) };
    const ave = async () => { const [j, b, pl] = await Promise.all([J("aguila"), descomprime(B + "aguila.gz"), T("placa")]); const v = gl.createVertexArray(); gl.bindVertexArray(v); const bb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bb); gl.bufferData(gl.ARRAY_BUFFER, b, gl.STATIC_DRAW); const o = Math.ceil(j.nv * 6 / 4) * 4;
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, true, 6, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 4, o); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 4, o + j.nv * 4); const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(b, o + j.nv * 8), gl.STATIC_DRAW); gl.bindVertexArray(null); this.listo.aguila = { v, n: j.ni, t: j.u32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, pl }; avance?.("aguila"); };
    await Promise.all([caras("moneda", "oro"), caras("medalla", "med"), ave()]);
  }
  hazCanto(c) { // pared del canto: contorno (x, y imagen) subido a (x, ±1, z)
    const gl = this.gl, n = c.length / 2, d = []; let s = 0; const P = i => [c[(i + n) % n * 2], -c[(i + n) % n * 2 + 1]]; let area = 0; for (let i = 0; i < n; i++) { const a = P(i), b = P(i + 1); area += a[0] * b[1] - b[0] * a[1]; } const sg = Math.sign(area);
    for (let i = 0; i <= n; i++) { const a = P(i), p = P(i - 1), q = P(i + 1); let nx = (q[1] - p[1]) * sg, nz = -(q[0] - p[0]) * sg; const l = Math.hypot(nx, nz) || 1; for (const y of [-1, 1]) d.push(a[0], y, a[1], s, nx / l, 0, nz / l); s += Math.hypot(q[0] - a[0], q[1] - a[1]); }
    const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16); gl.bindVertexArray(null); return { v, n: (n + 1) * 2 };
  }
  uso(p, o) { const gl = this.gl; p.listo(); gl.useProgram(p); const u = p.u; gl.uniformMatrix4fv(u.uVP, false, o.vp); gl.uniformMatrix4fv(u.uM, false, o.m); gl.uniform3fv(u.uOjo, o.ojo); gl.uniform3fv(u.uLuz, o.luz || [-.35, -.62, .70]); gl.uniform3fv(u.uLuzC, o.luzC || [1.25, 1.2, 1.1]); gl.uniform3fv(u.uTinteA, o.tinteA || [1, .93, .82]); gl.uniform3fv(u.uTinteB, o.tinteB || [.62, .78, 1.05]); return u; }
  dibuja(n, o) { // n: moneda | medalla | aguila
    const gl = this.gl, L = this.listo[n]; if (!L) return false; const tex = (i, t) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); };
    if (n === "aguila") { const u = this.uso(this.pa, o); tex(0, L.pl); gl.uniform1i(u.uC, 0); gl.bindVertexArray(L.v); gl.drawElements(gl.TRIANGLES, L.n, L.t, 0); gl.bindVertexArray(null); return true; }
    const oro = n === "moneda", mit = oro ? .060 : .055, alto = oro ? .075 : .13; let u = this.uso(this.pc, o); gl.bindVertexArray(this.vacio); gl.uniform1i(u.uC, 0); gl.uniform1i(u.uN, 1); gl.uniform1i(u.uDisco, oro ? 1 : 0); const G = oro ? [264, 120] : [240, 240]; gl.uniform4f(u.uG, G[0], G[1], 0, 0); gl.uniform1f(u.uL, oro ? this.inf.LO : this.inf.LM); gl.uniform1f(u.uRE, this.inf.RE); gl.uniform1f(u.uAlto, alto); gl.uniform1f(u.uMitad, mit); gl.uniform1f(u.uFuerza, oro ? .92 : .85);
    for (const k of [0, 1]) { tex(0, L.caras[k][0]); tex(1, L.caras[k][1]); gl.uniform1f(u.uCara, k ? -1 : 1); gl.drawArrays(gl.TRIANGLES, 0, G[0] * G[1] * 6); }
    u = this.uso(this.pb, o); gl.uniform1f(u.uMitad, mit + alto * (oro ? .26 : .20)); gl.uniform3fv(u.uCol, oro ? [1, .60, .18] : [.36, .37, .39]); gl.uniform1f(u.uEstria, oro ? 15 : 10); const c = this.canto[n]; gl.bindVertexArray(c.v); gl.drawArrays(gl.TRIANGLE_STRIP, 0, c.n); gl.bindVertexArray(null); return true;
  }
}
