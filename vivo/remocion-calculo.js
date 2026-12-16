/* Remoción en masa: flujo promediado en la profundidad con la fricción de Voellmy (Coulomb μ más turbulenta ξ, y una resistencia mínima).
   Malla escalonada: el espesor va en el centro de la celda y la velocidad en las caras; el avance de la cantidad de movimiento es aguas arriba
   (Stelling y Duinmeijer 2003) y el volumen se reparte con un tope por celda, así que la masa se conserva. La gravedad se corrige con la pendiente (g·cos²θ). */
export const G = 9.81;
const CARAS = `vec4 caras(ivec2 p){ vec2 q=texelFetch(Q,p,0).xy; return vec4(q, p.x>0?texelFetch(Q,p-ivec2(1,0),0).x:0., p.y>0?texelFetch(Q,p-ivec2(0,1),0).y:0.); }`;      // este, norte, oeste, sur
export class Masa {
  constructor(gpu, n, dx) {
    this.gpu = gpu; this.n = n; this.dx = dx; this.dt = .0052 * dx; this.mu = .2; this.xi = 500; this.c = .28; this.t = 0;
    this.Z = gpu.tex(n, n, "RGBA32F"); this.S = gpu.par(n, n, "RGBA32F"); this.V = gpu.par(n, n, "RG32F"); this.P = gpu.tex(n, n, "RG32F"); this.Q = gpu.tex(n, n, "RG32F"); this.K = gpu.tex(n, n, "R32F");
    const p = s => gpu.prog(s), U = "uniform sampler2D Z,S,V,P,Q,K; uniform float dt,dx,mu,xi,co,ti; out vec4 o; const float G=9.81, EPS=.02; ivec2 n; ivec2 lim(ivec2 p){ return clamp(p,ivec2(0),n-1); }\n";
    // terreno: altura y coseno² de la pendiente
    this.pZ = p(`uniform sampler2D B; uniform float dx; out vec4 o; float z(ivec2 p){ return texelFetch(B,clamp(p,ivec2(0),textureSize(B,0)-1),0).x; } void main(){ ivec2 p=ivec2(gl_FragCoord.xy); float a=(z(p+ivec2(1,0))-z(p-ivec2(1,0)))/(2.*dx), b=(z(p+ivec2(0,1))-z(p-ivec2(0,1)))/(2.*dx); if(p.x==0||p.x==textureSize(B,0).x-1) a*=2.; if(p.y==0||p.y==textureSize(B,0).y-1) b*=2.; o=vec4(z(p),1./(1.+a*a+b*b),a,b); }`);
    // 1) velocidad provisional en las caras: avance y peso
    this.pA = p(U + `
    float cara(ivec2 p,int e){ ivec2 X=e==0?ivec2(1,0):ivec2(0,1), Y=e==0?ivec2(0,1):ivec2(1,0); if((e==0?p.x:p.y)>=(e==0?n.x:n.y)-1) return 0.; ivec2 r=p+X; float hL=texelFetch(S,p,0).x,hR=texelFetch(S,r,0).x; if(hL<EPS&&hR<EPS) return 0.;
      vec2 zL=texelFetch(Z,p,0).xy,zR=texelFetch(Z,r,0).xy; float u=texelFetch(V,p,0)[e], uW=texelFetch(V,lim(p-X),0)[e], uE=texelFetch(V,lim(p+X),0)[e], uS=texelFetch(V,lim(p-Y),0)[e], uN=texelFetch(V,lim(p+Y),0)[e], hb=max(.5*(hL+hR),EPS);
      float qL=.5*(texelFetch(Q,lim(p-X),0)[e]+texelFetch(Q,p,0)[e]), qR=.5*(texelFetch(Q,p,0)[e]+texelFetch(Q,lim(p+X),0)[e]); int f=1-e; float qS=.5*(texelFetch(Q,lim(p-Y),0)[f]+texelFetch(Q,lim(p-Y+X),0)[f]), qN=.5*(texelFetch(Q,p,0)[f]+texelFetch(Q,r,0)[f]);
      vec4 c=vec4(max(qL,0.),max(-qR,0.),max(qS,0.),max(-qN,0.))*dt/(hb*dx); float s=c.x+c.y+c.z+c.w; if(s>1.) c/=s; u=u-dot(c,vec4(u-uW,u-uE,u-uS,u-uN));
      u-=dt*G*.5*(zL.y+zR.y)*(zR.x+hR-zL.x-hL)/dx; return u; }
    void main(){ n=textureSize(S,0); ivec2 p=ivec2(gl_FragCoord.xy); o=vec4(cara(p,0),cara(p,1),0.,1.); }`);
    // 2) fricción de Voellmy sobre la velocidad completa; si alcanza para frenarla, se queda quieta
    this.pF = p(U + `
    float cara(ivec2 p,int e){ ivec2 X=e==0?ivec2(1,0):ivec2(0,1), Y=e==0?ivec2(0,1):ivec2(1,0); if((e==0?p.x:p.y)>=(e==0?n.x:n.y)-1) return 0.; ivec2 r=p+X; float u=texelFetch(P,p,0)[e], h=u>0.?texelFetch(S,p,0).x:texelFetch(S,r,0).x; if(h<EPS) return 0.; int f=1-e;
      float v=.25*(texelFetch(P,p,0)[f]+texelFetch(P,r,0)[f]+((e==0?p.y:p.x)>0?texelFetch(P,p-Y,0)[f]+texelFetch(P,r-Y,0)[f]:0.)), s=sqrt(u*u+v*v)+1e-6, c=.5*(texelFetch(Z,p,0).y+texelFetch(Z,r,0).y);
      u*=max(0.,1.-dt*(mu*G*c+co/h)/s)/(1.+dt*G*s/(xi*h*c)); return clamp(u,-70.,70.); }
    void main(){ n=textureSize(S,0); ivec2 p=ivec2(gl_FragCoord.xy); o=vec4(cara(p,0),cara(p,1),0.,1.); }`);
    this.pQ = p(U + `void main(){ n=textureSize(S,0); ivec2 p=ivec2(gl_FragCoord.xy); vec2 u=texelFetch(V,p,0).xy; float h=texelFetch(S,p,0).x; o=vec4(u.x>0.?u.x*h:u.x*texelFetch(S,lim(p+ivec2(1,0)),0).x, u.y>0.?u.y*h:u.y*texelFetch(S,lim(p+ivec2(0,1)),0).x,0.,1.); }`);
    this.pK = p(U + CARAS + `void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 f=caras(p); float s=max(f.x,0.)+max(f.y,0.)+max(-f.z,0.)+max(-f.w,0.); o=vec4(s>0.?min(1.,texelFetch(S,p,0).x*dx/(s*dt)):1.,0.,0.,1.); }`);
    this.pS = p(U + CARAS + `float k(ivec2 p){ return texelFetch(K,lim(p),0).x; }
    void main(){ n=textureSize(S,0); ivec2 p=ivec2(gl_FragCoord.xy); vec4 s=texelFetch(S,p,0), f=caras(p), z=texelFetch(Z,p,0); float me=k(p); f.x*=f.x>0.?me:k(p+ivec2(1,0)); f.y*=f.y>0.?me:k(p+ivec2(0,1)); f.z*=f.z>0.?k(p-ivec2(1,0)):me; f.w*=f.w>0.?k(p-ivec2(0,1)):me;
      float h=max(s.x+dt/dx*(f.z-f.x+f.w-f.y),0.); vec2 u=.5*vec2(f.x+f.z,f.y+f.w)/max(h,.1); float w=dot(u,z.zw), v=min(sqrt(dot(u,u)+w*w),80.); if(h<.15) v=0.; o=vec4(h,s.y<0.&&h>.15?ti:s.y,max(s.z,v),max(s.w,h)); }`);       // espesor, hora de llegada, velocidad máxima sobre la ladera y espesor máximo
    this.pSuelta = p(`uniform sampler2D S; uniform vec4 el; uniform vec3 ex; uniform float dx,ti; out vec4 o; void main(){ vec4 s=texelFetch(S,ivec2(gl_FragCoord.xy),0); vec2 r=gl_FragCoord.xy*dx-el.xy; r=vec2(dot(r,el.zw),dot(r,vec2(-el.w,el.z)))/ex.xy; float d=ex.z*max(0.,1.-dot(r,r)); if(d>0.){ s.x+=d; if(s.y<0.) s.y=ti; s.w=max(s.w,s.x); } o=s; }`);
    this.pCero = p("uniform vec4 v; out vec4 o; void main(){ o=v; }");
  }
  terreno(tx) { this.gpu.pasa(this.pZ, this.Z, { B: tx, dx: this.dx }); }                                          // la textura de entrada lleva la altura en el rojo
  cero() { for (const x of [this.S.a, this.S.b]) this.gpu.pasa(this.pCero, x, { v: [0, -1, 0, 0] }); for (const x of [this.V.a, this.V.b, this.P, this.Q]) this.gpu.pasa(this.pCero, x, { v: [0, 0, 0, 0] }); this.t = 0; }
  suelta(x, y, dirx, diry, a, b, d) { this.gpu.pasa(this.pSuelta, this.S.b, { S: this.S.a, el: [x, y, dirx, diry], ex: [a, b, d], dx: this.dx, ti: this.t }); this.S.gira(); }
  paso() {
    const { gpu: g, dt, dx, mu, xi } = this, u = { dt, dx, mu, xi, co: this.c, Z: this.Z, S: this.S.a, Q: this.Q, P: this.P, K: this.K };
    g.pasa(this.pA, this.P, { ...u, V: this.V.a }); g.pasa(this.pF, this.V.b, u); this.V.gira(); g.pasa(this.pQ, this.Q, { ...u, V: this.V.a }); g.pasa(this.pK, this.K, u); this.t += dt; g.pasa(this.pS, this.S.b, { ...u, ti: this.t }); this.S.gira();
  }
}
