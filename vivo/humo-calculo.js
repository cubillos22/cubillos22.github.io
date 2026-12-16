/* Humo de un incendio en un edificio: aire en tres dimensiones con empuje por calor, en la tarjeta gráfica.
   Malla escalonada de celdas cúbicas guardada como un mosaico (cada capa de altura es una baldosa). Boussinesq con la densidad real del aire caliente,
   avance de segundo orden con limitador (van Leer) en forma de flujos, y presión con una iteración de Jacobi acelerada (Chebyshev) que empieza y termina amortiguada, para no dejar un tablero de ajedrez en los cuartos cerrados.
   El humo y el calor pasan de celda a celda por sus caras: lo que sale de una entra en la otra, así que la masa se conserva. */
export const G = 9.81, T0 = 293, RHOCP = 1.2 * 1.005;                                                             // kJ/(m³·K)
export class Aire {
  constructor(gpu, nx, ny, nz, dx, tx = 4) {
    Object.assign(this, { gpu, nx, ny, nz, dx, tx, t: 0, iter: 22, om: 1.8, hp: .012, dt: .03, emitido: 0, calor: 0 }); const W = this.W = nx * tx, H = this.H = nz * Math.ceil(ny / tx);
    this.V = gpu.par(W, H, "RGBA32F"); this.S = gpu.par(W, H, "RGBA32F"); this.P = gpu.par(W, H, "RG32F"); this.D = gpu.tex(W, H, "RG32F"); this.F = gpu.tex(W, H, "RGBA8"); this.tipo = new Uint8Array(nx * ny * nz); this.ax = new Float32Array(nx * ny * nz).fill(1); this.az = new Float32Array(nx * ny * nz).fill(1); this.caras = new Uint8Array(W * H * 4);
    const L = this.L = `const int NX=${nx},NY=${ny},NZ=${nz},TX=${tx}; const float DX=${dx.toFixed(6)};
    ivec2 A(ivec3 c){ return ivec2(c.x+(c.y%TX)*NX,c.z+(c.y/TX)*NZ); } ivec3 celda(){ ivec2 f=ivec2(gl_FragCoord.xy); return ivec3(f.x%NX,f.x/NX+(f.y/NZ)*TX,f.y%NZ); }
    ivec3 lim(ivec3 c){ return clamp(c,ivec3(0),ivec3(NX,NY,NZ)-1); }\n`, U = `uniform sampler2D F,V,S,P,D; uniform float dt; out vec4 o; ${L}
    const ivec3 E[3]=ivec3[3](ivec3(1,0,0),ivec3(0,1,0),ivec3(0,0,1));
    vec4 fc(ivec3 c){ return c.y<0||c.y>=NY?vec4(0.):texelFetch(F,A(lim(c)),0); }                                 // abertura de las caras de abajo en x, y, z; y tipo de celda: 0 muro, 0,5 afuera, 1 aire
    vec4 ve(ivec3 c){ return c.y<0||c.y>=NY?vec4(0.):texelFetch(V,A(lim(c)),0); }
    float vl(float a,float b){ return a*b>0.?2.*a*b/(a+b):0.; }\n`, p = s => gpu.prog(U + s);
    // 1) velocidad provisional: avance de la cantidad de movimiento, empuje y resistencia en las rendijas
    this.pM = p(`

    void main(){ ivec3 c=celda(); vec4 f=fc(c); if(f.x+f.y+f.z<=0.){ o=vec4(0.); return; } vec4 v0=ve(c), m1[3], p1[3], m2[3], p2[3]; for(int d=0;d<3;d++){ m1[d]=ve(c-E[d]); p1[d]=ve(c+E[d]); m2[d]=ve(c-2*E[d]); p2[d]=ve(c+2*E[d]); }
      vec3 r=vec3(0.); for(int i=0;i<3;i++){ float a=f[i], q=v0[i]; if(a<=0.) continue; if(a<.9){ r[i]=q; continue; } float s=0.;
        for(int d=0;d<3;d++){ float um=.5*(v0[d]+m1[i][d]), up=.5*(p1[d][d]+ve(c+E[d]-E[i])[d]); if(d==i){ um=.5*(m1[i][i]+q); up=.5*(q+p1[i][i]); }
          float qm=m1[d][i], qp=p1[d][i], cm=abs(um)*dt/DX, cp=abs(up)*dt/DX;
          float fm=um>0.?qm+.5*(1.-cm)*vl(qm-m2[d][i],q-qm):q+.5*(1.-cm)*vl(q-qp,qm-q), fp=up>0.?q+.5*(1.-cp)*vl(q-qm,qp-q):qp+.5*(1.-cp)*vl(qp-p2[d][i],q-qp);
          s+=up*(fp-q)-um*(fm-q); }
        r[i]=q-dt/DX*s; }
      if(f.y>0.){ float a=max(texelFetch(S,A(c),0).y,0.), b=c.y>0?max(texelFetch(S,A(c-E[1]),0).y,0.):a, h=.5*(a+b); r.y+=dt*${G}*f.y*h/(${T0}.+h); }
      for(int i=0;i<3;i++) if(f[i]>0.&&f[i]<.9) r[i]/=1.+dt*2.7*abs(r[i])/(2.*DX*f[i]);
      o=vec4(r,0.); }`);
    // 2) lo que le sobra a cada celda y la suma de sus aberturas
    this.pD = p(`void main(){ ivec3 c=celda(); vec4 f=fc(c); if(f.w<.75){ o=vec4(0.); return; } vec4 v=ve(c); float ex=ve(c+E[0]).x, ey=ve(c+E[1]).y, ez=ve(c+E[2]).z; o=vec4(ex-v.x+ey-v.y+ez-v.z, f.x+f.y+f.z+fc(c+E[0]).x+fc(c+E[1]).y+fc(c+E[2]).z,0.,0.); }`);
    // 3) presión
    this.pP = p(`uniform float om; float pr(ivec3 c){ return c.y<0||c.y>=NY?0.:texelFetch(P,A(lim(c)),0).x; }
    void main(){ ivec3 c=celda(); vec2 d=texelFetch(D,A(c),0).xy; if(d.y<=0.){ o=vec4(0.); return; } vec4 f=fc(c); float s=f.x*pr(c-E[0])+f.y*pr(c-E[1])+f.z*pr(c-E[2])+fc(c+E[0]).x*pr(c+E[0])+fc(c+E[1]).y*pr(c+E[1])+fc(c+E[2]).z*pr(c+E[2]); vec2 q=texelFetch(P,A(c),0).xy; o=vec4(mix(om<1.?q.x:q.y,(s-d.x)/d.y,om),q.x,0.,0.); }`);
    // 4) velocidad final
    this.pV = p(`float pr(ivec3 c){ return c.y<0||c.y>=NY?0.:texelFetch(P,A(lim(c)),0).x; } void main(){ ivec3 c=celda(); vec4 f=fc(c), v=ve(c); float a=pr(c); o=vec4(v.xyz-f.xyz*(a-vec3(pr(c-E[0]),pr(c-E[1]),pr(c-E[2]))),0.); o.xyz=clamp(o.xyz,-15.,15.); if(f.x<=0.) o.x=0.; if(f.y<=0.) o.y=0.; if(f.z<=0.) o.z=0.; }`);
    // 5) humo (x: cuánta luz tapa por metro) y calor (y: grados sobre el ambiente); z: segundo en que llegó; en las celdas de afuera z y w suman lo que salió
    this.pS = p(`uniform vec4 fu; uniform vec3 fr; uniform float ti,hp,kl;
    vec2 cara(vec4 a2,vec4 a1,vec4 b1,vec4 b2,float q){ vec2 u,d,e; if(q==0.) return vec2(0.); if(q>0.){ u=a1.xy; d=b1.x<0.?vec2(0.):b1.xy-u; e=a2.x<-.5?vec2(0.):u-a2.xy; } else { u=b1.xy; d=a1.x<-.5?vec2(0.):a1.xy-u; e=b2.x<-.5?vec2(0.):u-b2.xy; } float c=.5*(1.-abs(q)*dt/DX); return q*(u+c*vec2(vl(d.x,e.x),vl(d.y,e.y))); }
    vec4 es(ivec3 c){ return c.y<0||c.y>=NY?vec4(-1.):texelFetch(S,A(lim(c)),0); }
    void main(){ ivec3 c=celda(); vec4 f=fc(c); if(f.w<.25){ o=vec4(-1.,0.,0.,0.); return; } vec4 s=es(c), v=ve(c); vec2 b=vec2(0.); float ns=0.;
      for(int d=0;d<3;d++){ vec4 a2=es(c-2*E[d]),a1=es(c-E[d]),b1=es(c+E[d]),b2=es(c+2*E[d]); float q0=v[d], q1=ve(c+E[d])[d]; b+=cara(a2,a1,s,b1,q0)-cara(a1,s,b1,b2,q1); ns+=step(a1.x,-.5)+step(b1.x,-.5); }
      b*=dt/DX; if(f.w<.75){ o=vec4(0.,0.,s.z+b.x,s.w+b.y); return; }
      s.xy+=b; vec3 r=(vec3(c)+.5-fu.xyz)/fu.w; float w=c.y<3?exp(-dot(r.xz,r.xz))*exp(-r.y*r.y*.5):0.; if(w>.02) s.xy+=w*fr.xy*dt;
      float pe=s.y*min(1.,hp*ns*dt/DX); s.y-=pe; s.w+=pe; if(s.z<=0.&&s.x>kl) s.z=max(ti,.01); o=s; }`);
    this.pC = p(`uniform vec4 v; void main(){ o=v; }`);
    // resumen para las cifras: en planta, humo a la altura de los ojos, humo bajo el techo, calor a la altura de los ojos, primera llegada
    this.pX = gpu.prog(`uniform sampler2D S; uniform int e0,e1; out vec4 o; ${L} void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float k=0.,h=0.,n=0.,m=0.; for(int j=0;j<NY;j++){ vec4 s=texelFetch(S,A(ivec3(p.x,j,p.y)),0); if(s.x<-.5) continue; if(j>=e0&&j<=e1){ k+=s.x; h+=s.y; n++; } if(j>=NY-2) m=max(m,s.x); } float z=1e9; for(int j=e0;j<=e1;j++){ float a=texelFetch(S,A(ivec3(p.x,j,p.y)),0).z; if(a>0.) z=min(z,a); } o=vec4(n>0.?k/n:0.,m,n>0.?h/n:0.,z<1e8?z:0.); }`);
    this.X = gpu.tex(nx, nz, "RGBA32F");
    this.pR = gpu.prog(`uniform sampler2D S,F,V; out vec4 o; ${L} void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*8, n=textureSize(S,0); vec4 a=vec4(0.); for(int j=0;j<8;j++)for(int i=0;i<8;i++){ ivec2 p=b+ivec2(i,j); if(p.x>=n.x||p.y>=n.y) continue; float f=texelFetch(F,p,0).w; if(f<.25) continue; vec4 s=texelFetch(S,p,0); if(f<.75) a.y+=s.z; else { a.x+=s.x; a.z+=s.y; } vec3 v=abs(texelFetch(V,p,0).xyz); a.w=max(a.w,v.x+v.y+v.z); } o=a; }`);
    this.pR2 = gpu.prog(`uniform sampler2D Q; out vec4 o; void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*8, n=textureSize(Q,0); vec4 a=vec4(0.); for(int j=0;j<8;j++)for(int i=0;i<8;i++){ ivec2 p=b+ivec2(i,j); if(p.x>=n.x||p.y>=n.y) continue; vec4 q=texelFetch(Q,p,0); a=vec4(a.xyz+q.xyz,max(a.w,q.w)); } o=a; }`);
    this.R = []; for (let w = W, h = H; w > 1 || h > 1;) { w = Math.ceil(w / 8); h = Math.ceil(h / 8); this.R.push(gpu.tex(w, h, "RGBA32F")); }
  }
  i(x, y, z) { return (z * this.ny + y) * this.nx + x; }
  // tipo: 0 muro, 1 afuera, 2 aire. ax y az: qué fracción de la cara de abajo está abierta (puertas cerradas, celosías)
  aplica() {
    const { nx, ny, nz, tx, W, tipo, ax, az, caras } = this; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
      const i = this.i(x, y, z), a = tipo[i], o = ((z + (y / tx | 0) * nz) * W + x + (y % tx) * nx) * 4, f = (b, k) => a && b && a + b > 2 ? Math.max(1, Math.round(k * 255)) : 0;
      caras[o] = x ? f(tipo[i - 1], ax[i]) : 0; caras[o + 1] = y ? f(tipo[i - nx], 1) : 0; caras[o + 2] = z ? f(tipo[i - nx * ny], az[i]) : 0; caras[o + 3] = [0, 128, 255][a];
    }
    const g = this.gpu.gl; g.bindTexture(g.TEXTURE_2D, this.F.x); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.texSubImage2D(g.TEXTURE_2D, 0, 0, 0, W, this.H, g.RGBA, g.UNSIGNED_BYTE, caras);
  }
  cero() { const z = { v: [0, 0, 0, 0] }; for (const q of [this.V, this.S, this.P]) { this.gpu.pasa(this.pC, q.a, z); this.gpu.pasa(this.pC, q.b, z); } this.t = 0; this.emitido = 0; this.calor = 0; }
  // fuego en metros de la malla, con radio r. Reparte el humo y el calor en las celdas de aire cercanas
  fuego(x, y, z, r) {
    const d = this.dx, q = this.fu = [x / d, y / d, z / d, Math.max(r / d, 1.15)]; let s = 0; for (let k = Math.max(0, q[2] - 9 | 0); k < Math.min(this.nz, q[2] + 9); k++) for (let j = 0; j < 3; j++) for (let i = Math.max(0, q[0] - 9 | 0); i < Math.min(this.nx, q[0] + 9); i++) if (this.tipo[this.i(i, j, k)] === 2) { const a = (i + .5 - q[0]) / q[3], b = (j + .5 - q[1]) / q[3], c = (k + .5 - q[2]) / q[3], w = Math.exp(-a * a - c * c) * Math.exp(-b * b * .5); if (w > .02) s += w; } this.sw = s;
  }
  // humo: m² de luz tapada por segundo (rendimiento de hollín × área específica); kW: calor que se lleva el aire
  paso(dt, humo = 0, kW = 0) {
    const g = this.gpu, { V, S, P, D, F } = this, v3 = this.dx ** 3, k = this.sw ? 1 / (this.sw * v3) : 0; this.emitido += humo * dt; this.calor += kW / RHOCP * dt; this.t += dt; this.dt = dt;
    g.pasa(this.pM, V.b, { F, V: V.a, S: S.a, dt }); V.gira(); g.pasa(this.pD, D, { F, V: V.a, dt });
    for (let i = 0; i < this.iter; i++) { g.pasa(this.pP, P.b, { F, P: P.a, D, om: i && i < this.iter - 2 ? this.om : .67 }); P.gira(); }
    g.pasa(this.pV, V.b, { F, V: V.a, P: P.a, dt }); V.gira();
    g.pasa(this.pS, S.b, { F, V: V.a, S: S.a, dt, fu: this.fu || [-99, 0, -99, 1], fr: [humo * k, kW / RHOCP * k, 0], ti: this.t, hp: this.hp, kl: this.kl || .03 }); S.gira();
  }
  resume() { let q = this.R[0]; this.gpu.pasa(this.pR, q, { S: this.S.a, F: this.F, V: this.V.a }); for (const r of this.R.slice(1)) { this.gpu.pasa(this.pR2, r, { Q: q }); q = r; } return q; }       // suma de humo adentro, humo que salió, calor, y mayor velocidad
  planta(e0, e1) { this.gpu.pasa(this.pX, this.X, { S: this.S.a, e0, e1 }); return this.X; }
}
