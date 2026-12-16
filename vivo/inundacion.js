/* ¿Y si se rompe el jarillón? Inundación sobre el terreno LiDAR 2025 de Bogotá (SDP / IDECA, CC BY 4.0).
   El agua se calcula en la tarjeta gráfica con la forma «inercial local» de las aguas someras (Bates et al. 2010; de Almeida y Bates 2013),
   con fricción de Manning y descarga crítica como tope en cada cara. Nada está grabado: cada cifra sale del cálculo en marcha. */
import { THREE, $, EN, t, num, clamp, mix, suave, CHICO, CALMA, bajar, alturas, capa, GPU, ruido, CIELO_GLSL, hacerCielo, domo, Salida, Camara, Ritmo } from "./simulacion.js?v=2";

const PRM = new URLSearchParams(location.search), L = 2048, NF = 1024, Z0 = 2538, Y0 = 2543.9 - Z0, N = +PRM.get("malla") || (CHICO ? 256 : 512), DX = L / N, MAN = .045, DT = .7 * DX / Math.sqrt(9.81 * 8.2);
const CRESTA = 2547.5 - Z0, POTRERO = 2543.9 - Z0, DIQUE = 2.5, RED = new THREE.Color(0xE2231A);
if (EN) { document.documentElement.lang = "en"; document.title = "What if the levee breaks? · Miguel Cubillos"; }
$("h").textContent = t("¿Y si se rompe el jarillón?", "What if the levee breaks?");
$("cargaT").textContent = t("Cargando el terreno real: un meandro del río Bogotá", "Loading the real terrain: a bend of the Bogotá River");
$("gl").setAttribute("aria-label", t("Vista aérea en 3D de un meandro del río Bogotá. Flechas para girar, más y menos para acercar.", "3D aerial view of a bend of the Bogotá River. Arrow keys to turn, plus and minus to zoom."));

/* ---------- arranque ---------- */
const cv = $("gl"); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: "high-performance", preserveDrawingBuffer: false }); } catch (e) { fallo(e); throw e; }
renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.info.autoReset = true;
const gpu = new GPU(renderer), gl = gpu.gl, TARJ = (e => e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "")(gl.getExtension("WEBGL_debug_renderer_info")) || "", FLOJO = /Radeon\(TM\) Graphics|Vega|Intel|UHD|Iris|Basic Render|SwiftShader/i.test(TARJ); if (!gpu.flota) { fallo(); throw new Error("sin texturas de punto flotante"); }
function fallo() { $("cargaT").textContent = t("Este navegador no puede calcular el agua: necesita WebGL2 con punto flotante. Ábrelo en un computador o en un celular más reciente.", "This browser cannot compute the water: it needs WebGL2 with floating point. Open it on a computer or a newer phone."); document.querySelector("#carga i").hidden = true; }
const avance = {}, avisa = k => (n) => { avance[k] = n; $("barra").style.width = Math.min(100, Object.values(avance).reduce((a, b) => a + b, 0) / (CHICO ? 5.1e6 : 6.3e6) * 100) + "%"; };
const textura = (u, k) => bajar(u, avisa(k)).then(b => createImageBitmap(new Blob([b]), { imageOrientation: "flipY", colorSpaceConversion: "none" })).then(im => { const x = new THREE.Texture(im); x.flipY = false; x.generateMipmaps = true; x.minFilter = THREE.LinearMipmapLinearFilter; x.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); x.needsUpdate = true; return x; });
const [bc, bl, D, tOrto, tOrtoL] = await Promise.all([bajar("data/inundacion-cerca.bin?v=1", avisa("c")), bajar("data/inundacion-lejos.bin?v=1", avisa("l")), bajar("data/inundacion.json?v=1").then(b => JSON.parse(new TextDecoder().decode(b))), textura(`data/inundacion-orto${CHICO ? "-m" : ""}.webp?v=1`, "o"), textura("data/inundacion-lejos.webp?v=1", "ol")]);

/* ---------- terreno ---------- */
const zf = alturas(bc, NF, 0, .01), fl = capa(bc, NF, NF * NF * 2), zl = alturas(bl, 512, 2500 - Z0, .05), fbl = capa(bl, 512, 512 * 512 * 2);
const K = NF / N, zs = new Float32Array(N * N * 2), masc = new Float32Array(N * N);                                   // celda del cálculo: promedio; en la cresta del jarillón, el punto más alto
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  let s = 0, m = -1, c = 0, r = 0, v = 1; for (let b = 0; b < K; b++) for (let a = 0; a < K; a++) { const k = (j * K + b) * NF + i * K + a, z = zf[k], f = fl[k]; s += z; m = Math.max(m, z); c |= f & 128; r += (f >> 6) & 1; if (!(f & 63)) v = 0; }
  const k = j * N + i, rio = r * 2 > K * K; zs[k * 2] = rio ? Math.min(s / K / K, 2.8) : c ? m : s / K / K; masc[k] = !v ? -1 : rio ? 1 : 0;
}
function cauce(nivel) { const d = new Uint8Array(N * N), p = []; for (let k = 0; k < N * N; k++) if (masc[k] === 1) { d[k] = 1; p.push(k); } while (p.length) { const k = p.pop(), i = k % N; for (const q of [i ? k - 1 : -1, i < N - 1 ? k + 1 : -1, k - N, k + N]) if (q >= 0 && q < N * N && !d[q] && masc[q] >= 0 && zs[q * 2] < nivel) { d[q] = 1; p.push(q); } } return d; }
{ const c = cauce(2546 - Z0); for (let k = 0; k < N * N; k++) zs[k * 2 + 1] = masc[k] === 0 && c[k] ? .5 : masc[k]; }
const VALIDAS = (() => { let n = 0; for (let k = 0; k < N * N; k++) if (zs[k * 2 + 1] >= 0 && zs[k * 2 + 1] < .9) n++; return n; })();
const en = (x, y) => [clamp((x + L / 2) / L * NF - .5, 0, NF - 1.001), clamp((y + L / 2) / L * NF - .5, 0, NF - 1.001)];
function altura(x, y) { const [a, b] = en(x, y), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * NF + i; return mix(mix(zf[k], zf[k + 1], u), mix(zf[k + NF], zf[k + NF + 1], u), v); }
const marcaEn = (x, y) => { const [a, b] = en(x, y); return fl[Math.round(b) * NF + Math.round(a)]; };
// cresta del jarillón: por cada punto, hacia dónde queda el río (normal) para abrir la brecha derecha
const CR = []; {
  const rio = []; for (let j = 2; j < NF - 2; j += 2) for (let i = 2; i < NF - 2; i += 2) { const k = j * NF + i; if (fl[k] & 64 && !(fl[k + 2] & 64 && fl[k - 2] & 64 && fl[k + 2 * NF] & 64 && fl[k - 2 * NF] & 64)) rio.push([(i + .5) * 2 - 1024, (j + .5) * 2 - 1024]); }
  const C = new Map(); rio.forEach(p => { const k = (p[0] >> 6) + "," + (p[1] >> 6); (C.get(k) || C.set(k, []).get(k)).push(p); });
  for (let j = 4; j < NF - 4; j += 2) for (let i = 4; i < NF - 4; i += 2) {
    const k = j * NF + i, z = zf[k]; if (!(fl[k] & 128) || z < 8.6 || z > 12.6) continue; let mx = true; for (let b = -4; b <= 4 && mx; b++) for (let a = -4; a <= 4; a++) if (zf[k + b * NF + a] > z + .22) { mx = false; break; } if (!mx) continue;
    const x = (i + .5) * 2 - 1024, y = (j + .5) * 2 - 1024; let d = 1e9, q = null; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) for (const p of C.get(((x >> 6) + a) + "," + ((y >> 6) + b)) || []) { const e = Math.hypot(p[0] - x, p[1] - y); if (e < d) { d = e; q = p; } }
    if (!q || d > 55 || d < 6) continue; const nx = (x - q[0]) / d, ny = (y - q[1]) / d, px = x + nx * 70, py = y + ny * 70; if (Math.abs(px) > 1010 || Math.abs(py) > 1010 || (marcaEn(px, py) & 63) < 40 || altura(px, py) > 7.6 || altura(px + nx * 60, py + ny * 60) > 7.6) continue; CR.push([x, y, nx, ny, z]);
  }
}

/* ---------- programas del cálculo ---------- */
const EDITA = `
uniform int nb,nd; uniform vec4 br[6], bp[6], dk[64];
float edita(vec2 p,float z){ float z0=z;
  for(int i=0;i<nb;i++){ vec2 r=p-br[i].xy; float n=dot(r,br[i].zw), s=dot(r,vec2(-br[i].w,br[i].z)); if(bp[i].x>0.){ float q=bp[i].y+max(0.,abs(s)-bp[i].x)*.9+max(0.,abs(n)-42.)*.5; z=min(z,q); } }
  for(int i=0;i+1<nd;i++){ if(dk[i+1].z>.5) continue; vec2 a=dk[i].xy,b=dk[i+1].xy-a,c=p-a; float d=length(c-b*clamp(dot(c,b)/max(dot(b,b),1e-4),0.,1.)), H=min(dk[i].w,dk[i+1].w); float k=clamp(1.-(d-3.2)/5.,0.,1.); if(k>0.) z=max(z,z0+H*k); }
  return z; }`;
const pZf = gpu.prog(`uniform sampler2D B; uniform float l; out vec4 o; ${EDITA} void main(){ float z=texelFetch(B,ivec2(gl_FragCoord.xy),0).x, e=edita((gl_FragCoord.xy/vec2(textureSize(B,0))-.5)*l,z); o=vec4(e,e-z,0.,1.); }`);
const pZs = gpu.prog(`uniform sampler2D B; uniform float l; out vec4 o; ${EDITA} void main(){ vec2 z=texelFetch(B,ivec2(gl_FragCoord.xy),0).xy; o=vec4(z.y>.9||z.y<-.5?z.x:edita((gl_FragCoord.xy/vec2(textureSize(B,0))-.5)*l,z.x),z.y,0.,1.); }`);
const pQ = gpu.prog(`uniform sampler2D Z,S,Q; uniform float dt,dx,nm,tope; out vec4 o; const float G=9.81;
float cara(vec2 a,float ha,vec2 b,float hb,float q,float qs){ if(a.y<-.5||b.y<-.5) return 0.; float ea=a.x+ha, eb=b.x+hb, hf=max(ea,eb)-max(a.x,b.x); if(hf<1e-3) return 0.; float r=(qs-G*hf*dt*(eb-ea)/dx)/(1.+G*dt*nm*nm*abs(q)/pow(hf,2.3333333)), m=tope*hf*sqrt(hf); return clamp(r,-m,m); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), n=textureSize(Z,0)-1, X=ivec2(1,0), Y=ivec2(0,1); vec2 z=texelFetch(Z,p,0).xy, q=texelFetch(Q,p,0).xy; float h=texelFetch(S,p,0).x; vec2 r=vec2(0.);
  if(p.x<n.x){ float qs=.8*q.x+.1*(texelFetch(Q,max(p-X,0),0).x+texelFetch(Q,p+X,0).x); r.x=cara(z,h,texelFetch(Z,p+X,0).xy,texelFetch(S,p+X,0).x,q.x,qs); }
  if(p.y<n.y){ float qs=.8*q.y+.1*(texelFetch(Q,max(p-Y,0),0).y+texelFetch(Q,p+Y,0).y); r.y=cara(z,h,texelFetch(Z,p+Y,0).xy,texelFetch(S,p+Y,0).x,q.y,qs); }
  o=vec4(r,0.,1.); }`);
const CARAS = `vec4 caras(ivec2 p){ vec2 q=texelFetch(Q,p,0).xy; return vec4(q, p.x>0?texelFetch(Q,p-ivec2(1,0),0).x:0., p.y>0?texelFetch(Q,p-ivec2(0,1),0).y:0.); }`;   // este, norte, oeste, sur
const pK = gpu.prog(`uniform sampler2D S,Q; uniform float dt,dx; out vec4 o; ${CARAS} void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 f=caras(p); float s=max(f.x,0.)+max(f.y,0.)+max(-f.z,0.)+max(-f.w,0.); o=vec4(s>0.?min(1.,texelFetch(S,p,0).x*dx/(s*dt)):1.,0.,0.,1.); }`);
const pS = gpu.prog(`uniform sampler2D Z,S,Q,K; uniform float dt,dx,niv,ll,ti; out vec4 o; ${CARAS}
float k(ivec2 p){ return texelFetch(K,p,0).x; }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy), n=textureSize(Z,0)-1; vec2 z=texelFetch(Z,p,0).xy; vec4 s=texelFetch(S,p,0); if(z.y<-.5){ o=vec4(0.,0.,-1.,0.); return; } vec4 f=caras(p); float me=k(p);
  f.x*=f.x>0.?me:k(min(p+ivec2(1,0),n)); f.y*=f.y>0.?me:k(min(p+ivec2(0,1),n)); f.z*=f.z>0.?k(max(p-ivec2(1,0),0)):me; f.w*=f.w>0.?k(max(p-ivec2(0,1),0)):me;
  float h=s.x+dt/dx*(f.z-f.x+f.w-f.y), g=s.y; h=max(h,0.); if(z.y>.9){ if(niv>-50.){ float m=max(niv-z.x,0.); g+=m-h; h=m; } } else h+=ll*dt;
  float a=s.z; if(a>ti) a=-1.; if(a<0.&&h>.05) a=ti; o=vec4(h,g,a,length(vec2(f.x+f.z,f.y+f.w))*.5/max(h,.02)); }`);
const pW = gpu.prog(`uniform sampler2D Z,S,Q; uniform float ti; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy), n=textureSize(Z,0)-1; vec2 z=texelFetch(Z,p,0).xy; vec4 s=texelFetch(S,p,0); float e=z.x+s.x, m=z.y>.3?2.:s.z>=0.&&s.z<=ti?1.:0.;
  vec2 q=texelFetch(Q,p,0).xy+vec2(texelFetch(Q,max(p-ivec2(1,0),0),0).x,texelFetch(Q,max(p-ivec2(0,1),0),0).y), v=s.x>.02?clamp(q*.5/max(s.x,.05),-6.,6.):vec2(0.);
  if(s.x<.015){ float a=0.,c=0.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ ivec2 k=clamp(p+ivec2(i,j),ivec2(0),n); float h=texelFetch(S,k,0).x; if(h>=.015){ a+=texelFetch(Z,k,0).x+h; c+=1.; } } e=c>0.?min(a/c,z.x):z.x-.6; } o=vec4(e,v,m); }`);
const pR1 = gpu.prog(`uniform sampler2D Z,S; out vec4 o; void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*8; vec4 a=vec4(0.); for(int j=0;j<8;j++)for(int i=0;i<8;i++){ ivec2 p=b+ivec2(i,j); vec2 z=texelFetch(Z,p,0).xy; if(z.y<-.5) continue; vec4 s=texelFetch(S,p,0); a.xy+=s.xy; if(abs(z.y)<.1&&s.x>.05) a.zw+=vec2(1.,s.x); } o=a; }`);
const pR2 = gpu.prog(`uniform sampler2D Z,S; out vec4 o; void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*8; vec4 a=vec4(0.); for(int j=0;j<8;j++)for(int i=0;i<8;i++){ ivec2 p=b+ivec2(i,j); vec2 z=texelFetch(Z,p,0).xy; if(abs(z.y)>.1) continue; vec4 s=texelFetch(S,p,0); a.x=max(a.x,s.x); if(s.x>.1) a.y=max(a.y,s.w); a.z+=s.x; } o=a; }`);
const pSuma = gpu.prog(`uniform sampler2D A; uniform int mx; out vec4 o; void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*8, n=textureSize(A,0); vec4 a=vec4(0.); for(int j=0;j<8;j++)for(int i=0;i<8;i++){ ivec2 p=b+ivec2(i,j); if(p.x>=n.x||p.y>=n.y) continue; vec4 v=texelFetch(A,p,0); if(mx==1){ a.xy=max(a.xy,v.xy); a.zw+=v.zw; } else a+=v; } o=a; }`);
const pGuarda = gpu.prog(`uniform sampler2D S,Q; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); o=vec4(texelFetch(S,p,0).xy,texelFetch(Q,p,0).xy); }`);
const pVuelveS = gpu.prog(`uniform sampler2D G,S; out vec4 o; void main(){ ivec2 p=ivec2(gl_FragCoord.xy); vec4 s=texelFetch(S,p,0); o=vec4(texelFetch(G,p,0).xy,s.zw); }`), pVuelveQ = gpu.prog(`uniform sampler2D G; out vec4 o; void main(){ o=vec4(texelFetch(G,ivec2(gl_FragCoord.xy),0).zw,0.,1.); }`);

/* ---------- estado ---------- */
const bZf = gpu.tex(NF, NF, "R32F", zf), bZs = gpu.tex(N, N, "RG32F", zs), tZf = gpu.tex(NF, NF, "RG16F", null, true), tZs = gpu.tex(N, N, "RG32F"), S = gpu.par(N, N, "RGBA32F"), Q = gpu.par(N, N, "RG32F"), tK = gpu.tex(N, N, "R32F"), tW = gpu.tex(N, N, "RGBA16F", null, true);
const R = [1, 2].map(() => { const a = []; let n = N; while (n > 1) { n = Math.ceil(n / 8); a.push(gpu.tex(n, n, "RGBA32F")); } return a; });
const E = { t: 0, niv: 2546 - Z0, meta: 2546 - Z0, lluvia: 0, vLl: 0, v0: 0, br: [], dk: [], vel: 300, anda: !CALMA, caudal: 0, area: 0, vol: 0, prof: 0, veloc: 0, err: 0, sucio: true, tRot: -1, tmax: 0 };
const FOTOS = []; let cada = 60, libres = [];
const brU = new Float32Array(24), bpU = new Float32Array(24), dkU = new Float32Array(256);
function editar() {                                                                                                  // la brecha crece: primero baja, después se ensancha (40 min)
  const B = E.br.filter(b => b.t <= E.t).slice(-6), P = E.dk.filter(d => d.t <= E.t).slice(-64); let vivo = false;
  B.forEach((b, i) => { const p = (E.t - b.t) / 60, baja = suave(0, 7, p), w = mix(4, b.w / 2, suave(2, 40, p)); if (p < 41) vivo = true; brU.set([b.x, b.y, b.nx, b.ny], i * 4); bpU.set([p > 0 ? w : 0, mix(b.z, b.pie, baja), 0, 0], i * 4); b.ancho = p > 0 ? w * 2 : 0; });
  P.forEach((d, i) => dkU.set([d.x, d.y, d.ini, d.h], i * 4));
  const u = { l: L, nb: B.length, nd: P.length, br: brU, bp: bpU, dk: dkU }; gpu.pasa(pZf, tZf, { B: bZf, ...u }); gpu.pasa(pZs, tZs, { B: bZs, ...u }); E.sucio = vivo; sombrasViejas = true;
}
function iniciar(nivel = E.meta) {
  E.t = 0; E.niv = E.meta = nivel; E.br = []; E.dk = []; E.vLl = 0; E.tRot = -1; E.tmax = 0; E.caudal = E.area = E.vol = E.prof = E.veloc = E.err = 0; ant = null; libres.push(...FOTOS.map(f => f.x)); FOTOS.length = 0; cada = 60;
  const c = cauce(nivel), s = new Float32Array(N * N * 4); let v = 0; for (let k = 0; k < N * N; k++) { const h = c[k] ? Math.max(0, nivel - zs[k * 2]) : 0; s[k * 4] = h; s[k * 4 + 2] = c[k] ? 0 : -1; v += h; } E.v0 = v;
  for (const x of [S.a, S.b]) { gl.bindTexture(gl.TEXTURE_2D, x.x); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RGBA, gl.FLOAT, s); } const z = new Float32Array(N * N * 2); for (const x of [Q.a, Q.b]) { gl.bindTexture(gl.TEXTURE_2D, x.x); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RG, gl.FLOAT, z); }
  gpu.empieza(); editar(); foto(); gpu.termina(); E.sucio = true;
}
function pasos(n) {
  for (let i = 0; i < n; i++) {
    if (E.sucio && i % 12 === 0) editar(); const d = E.meta - E.niv; E.niv += clamp(d, -.02 * DT, .02 * DT);
    gpu.pasa(pQ, Q.b, { Z: tZs, S: S.a, Q: Q.a, dt: DT, dx: DX, nm: MAN, tope: 1.705 }); Q.gira(); gpu.pasa(pK, tK, { S: S.a, Q: Q.a, dt: DT, dx: DX });
    const ll = E.lluvia / 3.6e6; E.t += DT; gpu.pasa(pS, S.b, { Z: tZs, S: S.a, Q: Q.a, K: tK, dt: DT, dx: DX, niv: E.niv, ll, ti: E.t }); S.gira(); E.vLl += ll * DT * VALIDAS;
    if (E.t - (FOTOS.at(-1)?.t ?? -1e9) >= cada) foto();
  }
  E.tmax = Math.max(E.tmax, E.t);
}
function foto() { const TOPE = CHICO ? 40 : 56; if (FOTOS.length >= TOPE) { for (let i = FOTOS.length - 2; i > 0; i -= 2) libres.push(FOTOS.splice(i, 1)[0].x); cada *= 2; } const x = libres.pop() || gpu.tex(N, N, "RGBA32F"); gpu.pasa(pGuarda, x, { S: S.a, Q: Q.a }); FOTOS.push({ t: E.t, x, niv: E.niv, vLl: E.vLl }); }
function ir(tt) {                                                                                                   // mover el tiempo: vuelve a un momento ya calculado
  if (!FOTOS.length) return; if (E.t >= E.tmax - .5 && FOTOS.at(-1).t < E.t - .5) { gpu.empieza(); foto(); gpu.termina(); } let f = FOTOS[0]; for (const g of FOTOS) if (Math.abs(g.t - tt) < Math.abs(f.t - tt)) f = g;
  gpu.empieza(); gpu.pasa(pVuelveS, S.b, { G: f.x, S: S.a }); S.gira(); gpu.pasa(pVuelveQ, Q.b, { G: f.x }); Q.gira(); E.t = f.t; E.niv = f.niv; E.vLl = f.vLl; editar(); E.sucio = true; gpu.termina(); ant = null; medir();
}
function retoma() { if (E.t < E.tmax - .5) { while (FOTOS.length && FOTOS.at(-1).t > E.t + .5) libres.push(FOTOS.pop().x); E.br = E.br.filter(b => b.t <= E.t); E.dk = E.dk.filter(d => d.t <= E.t); if (!E.br.some(b => b.t === E.tRot)) E.tRot = E.br[0]?.t ?? -1; E.tmax = E.t; E.sucio = true; } }
let ant = null;
function cifras(a, b, ti, vLl) {
  const A = DX * DX; E.area = a[2] * A / 1e4; E.vol = b[2] * A; E.prof = b[0]; E.veloc = b[1]; const entra = a[1] + vLl; E.err = Math.abs(a[0] - E.v0 - entra) / Math.max(E.v0, 1) * 100; E.total = a[0] * A;
  if (ant && ti > ant.t + 20) { const q = (E.vol - ant.v - (vLl - ant.ll) * A) / (ti - ant.t); E.caudal = mix(E.caudal, q, .5); ant = { t: ti, v: E.vol, ll: vLl }; } else if (!ant || ti < ant.t) ant = { t: ti, v: E.vol, ll: vLl };
}
function medir(ya) {
  gpu.empieza(); const u = { Z: tZs, S: S.a }; gpu.pasa(pR1, R[0][0], u); gpu.pasa(pR2, R[1][0], u); for (const k of [0, 1]) for (let i = 1; i < R[k].length; i++) gpu.pasa(pSuma, R[k][i], { A: R[k][i - 1], mx: k });
  const ti = E.t, ll = E.vLl; if (ya) { const a = gpu.leerYa(R[0].at(-1)), b = gpu.leerYa(R[1].at(-1)); gpu.termina(); cifras(a, b, ti, ll); return; }
  let a0; gpu.leer(R[0].at(-1), 0, 0, 1, 1, a => { a0 = a; }); gpu.leer(R[1].at(-1), 0, 0, 1, 1, b => { cifras(a0, b, ti, ll); letrero(); }); gpu.termina();
}

/* ---------- escena ---------- */
const SOL = new THREE.Vector3(), AZ = 112 * Math.PI / 180, EL = 18 * Math.PI / 180; SOL.set(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));
const escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, 4, 26000), camR = new THREE.PerspectiveCamera(), cielo = hacerCielo(renderer, SOL, { nubes: .55 }); cielo.pinta(0);
const tRu = ruido(256), tFl = (() => { const d = new Uint8Array(NF * NF); for (let k = 0; k < d.length; k++) d[k] = (fl[k] & 63) * 4; const x = new THREE.DataTexture(d, NF, NF, THREE.RedFormat); x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true; return x; })();
const tCr = (() => { const d = new Uint8Array(NF * NF); for (const c of CR) { const i = (c[0] + 1024) / 2 | 0, j = (c[1] + 1024) / 2 | 0; for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) d[(j + b) * NF + i + a] = 255; } const x = new THREE.DataTexture(d, NF, NF, THREE.RedFormat); x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true; return x; })();
const SH = CHICO ? 2048 : 4096, rtS = new THREE.WebGLRenderTarget(SH, SH, { depthBuffer: true, depthTexture: new THREE.DepthTexture(SH, SH, THREE.UnsignedIntType) }), cS = new THREE.OrthographicCamera(-1350, 1350, 1000, -1000, 100, 5200); rtS.depthTexture.minFilter = rtS.depthTexture.magFilter = THREE.NearestFilter;
cS.position.copy(SOL).multiplyScalar(2600); cS.lookAt(0, 0, 0); cS.updateMatrixWorld(); let sombrasViejas = true;
const rtR = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
const U = { tOrto: { value: tOrto }, tCielo: { value: cielo.tex }, tZf: { value: tZf.three }, tW: { value: tW.three }, tFl: { value: tFl }, tCr: { value: tCr }, tLuz: { value: null }, tRu: { value: tRu }, tS: { value: rtS.depthTexture }, mS: { value: new THREE.Matrix4().multiplyMatrices(cS.projectionMatrix, cS.matrixWorldInverse) }, tR: { value: rtR.texture }, res: { value: new THREE.Vector2(1, 1) }, sol: { value: SOL }, ti: { value: 0 }, corte: { value: -1e5 }, tor: { value: 0 }, modo: { value: 0 }, guia: { value: 1 }, refl: { value: 1 }, y0: { value: Y0 }, cSol: { value: new THREE.Vector3(4.6, 3.35, 2.1) }, cAmb: { value: new THREE.Vector3(.62, .72, .88) }, tr: { value: t(0, 0) } };
const COMUN = `
uniform sampler2D tOrto,tZf,tW,tFl,tRu,tS,tR,tCr,tLuz; uniform mat4 mS; uniform vec3 sol,cSol,cAmb; uniform float ti,corte,tor,modo,guia,refl,y0; uniform vec2 res; ${CIELO_GLSL}
float sombra(vec3 p,float b){ vec4 q=mS*vec4(p,1.); vec3 s=q.xyz*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.) return 1.; float r=0.; vec2 e=1.15/vec2(textureSize(tS,0)); float g=fract(sin(dot(floor(p.xz*7.),vec2(12.98,78.23)))*43758.5)*6.28; mat2 m=mat2(cos(g),-sin(g),sin(g),cos(g)); for(int i=0;i<4;i++){ vec2 o=m*vec2(i<2?-1.:1.,(i&1)==0?-1.:1.)*e; r+=step(s.z-b,texture(tS,s.xy+o).r); } return r*.25; }
float sombra1(vec3 p,float b){ vec4 q=mS*vec4(p,1.); vec3 s=q.xyz*.5+.5; if(s.x<0.||s.y<0.||s.x>1.||s.y>1.) return 1.; return step(s.z-b,texture(tS,s.xy).r); }
vec3 niebla(vec3 c,vec3 p){ vec3 d=p-cameraPosition; float l=length(d); float f=1.-exp(-pow(l*mix(.000085,.00024,tor),1.25)); return mix(c,bruma(d/l),f); }
vec3 sinDato(vec3 al,vec3 N,vec3 p){ vec3 d=normalize(p-cameraPosition); float l=dot(al,vec3(.3,.59,.11)), n=texture(tRu,p.xz/760.+ti*.0011).r*.6+texture(tRu,p.zx/290.-ti*.0016).g*.4; vec3 g=vec3(l)*vec3(.95,1.,1.08)*(cSol*.3*(1.-.82*tor)+cAmb*.75); return niebla(mix(g,bruma(d)*.96,smoothstep(.38,.66,n)*.72+.1),p); }
vec3 luz(vec3 N,float s){ return cSol*(1.-.82*tor)*max(dot(N,sol),0.)*s+cAmb*mix(1.,.72,tor)*(.55+.45*N.y); }`;
const VT = `varying vec2 u; varying vec3 vp;`;
const gT = (n, l) => { const g = new THREE.PlaneGeometry(l, l, n, n); g.rotateX(-Math.PI / 2); return g; };                         // u hacia el este, v hacia el norte
const NV = CHICO || FLOJO ? 256 : 512;
const mTer = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `uniform sampler2D tZf; uniform float y0; ${VT} void main(){ u=uv; vp=vec3(position.x,texture2D(tZf,uv).x-y0,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.); }`,
  fragmentShader: `${VT} ${COMUN}
  void main(){ vec2 lz=texture2D(tLuz,u).xy; vec4 r1=texture2D(tRu,vp.xz/9.),r2=texture2D(tRu,vp.xz/41.); float dz=texture2D(tZf,u).y; vec3 al=pow(texture2D(tOrto,u).rgb,vec3(2.2))*2.1; al=mix(vec3(dot(al,vec3(.3,.59,.11))),al,1.12);
    float tierra=smoothstep(.12,.5,-dz), saco=smoothstep(.08,.35,dz); al=mix(al,vec3(.2,.135,.085)*(.6+.8*r1.x),tierra); if(saco>0.) al=mix(al,vec3(.66,.63,.57)*(.55+.75*texture2D(tRu,vp.xz/5.).x),saco);
    float m=min(texture2D(tW,u).w,1.); al=mix(al,al*vec3(.5,.44,.36)+vec3(.018,.013,.007),m*.75*(1.-saco)); al*=.78+.22*r1.y+.22*r2.x;
    vec3 col=al*(cSol*(1.-.82*tor)*lz.x+cAmb*mix(1.,.72,tor)*lz.y); float g=texture2D(tCr,u).r*guia; col=mix(col,vec3(1.6,.05,.03)*(.75+.35*sin(ti*3.-vp.x*.02)),smoothstep(.25,.7,g)*.92);
    float fb=texture2D(tFl,u).r, k=smoothstep(.02,.8,fb+(r2.y-.5)*.5); col=niebla(col,vp); if(k<1.) col=mix(sinDato(al,vec3(0.,1.,0.),vp),col,k); gl_FragColor=vec4(col,1.); }` });
const LZ = CHICO ? 1024 : 2048, rtLuz = new THREE.WebGLRenderTarget(LZ, LZ, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, anisotropy: 4 }); U.tLuz.value = rtLuz.texture;
const eLuz = new THREE.Scene(), cLuz = new THREE.OrthographicCamera(); eLuz.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { ...U, tLuz: { value: null } }, depthTest: false, depthWrite: false, vertexShader: `${VT} void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }`, fragmentShader: `${VT} ${COMUN}
  void main(){ vec2 e=vec2(1./${NF}.,0.); float a=texture2D(tZf,u-e.xy).x,b=texture2D(tZf,u+e.xy).x,c=texture2D(tZf,u-e.yx).x,d=texture2D(tZf,u+e.yx).x; vec2 p=(u-.5)*${L}.; vec3 q=vec3(p.x,texture2D(tZf,u).x-y0+.25,-p.y); vec4 r=texture2D(tRu,q.xz/9.); vec3 N=normalize(vec3((a-b)/4.*1.5+(r.z-.5)*.35,1.,(d-c)/4.*1.5+(r.w-.5)*.35)); float s=0.; for(int k=0;k<4;k++) s+=sombra(q+vec3(float(k&1)-.5,0.,float(k>>1)-.5)*.9,.0007); gl_FragColor=vec4(max(dot(N,sol),0.)*s*.25,.55+.45*N.y,0.,1.); }` })));
const ter = new THREE.Mesh(gT(NV, L), mTer); ter.frustumCulled = false; escena.add(ter);
// lo que se ve a lo lejos: el mismo terreno y la misma foto, a 32 m
const gl2 = gT(CHICO ? 200 : 400, D.lejos.l), UL = { ...U, tOrto: { value: tOrtoL }, tZl: { value: null }, tBl: { value: null } }; { const f = new Float32Array(512 * 512 * 4); for (let k = 0; k < 512 * 512; k++) { f[k * 4] = zl[k]; f[k * 4 + 1] = fbl[k] / 255; } const h = new THREE.DataTexture(f, 512, 512, THREE.RGBAFormat, THREE.FloatType); h.needsUpdate = true; UL.tZl.value = h; }
const CXL = D.lejos.x0 + D.lejos.l / 2, CYL = D.lejos.y1 - D.lejos.l / 2;
const mLej = new THREE.ShaderMaterial({ uniforms: UL, side: THREE.DoubleSide, vertexShader: `uniform sampler2D tZl; uniform float y0; ${VT} varying float fb; varying vec3 n; vec4 z(vec2 p){ vec2 q=p*512.-.5,f=fract(q); ivec2 i=ivec2(floor(q)); ivec2 m=ivec2(511); return mix(mix(texelFetch(tZl,clamp(i,ivec2(0),m),0),texelFetch(tZl,clamp(i+ivec2(1,0),ivec2(0),m),0),f.x),mix(texelFetch(tZl,clamp(i+ivec2(0,1),ivec2(0),m),0),texelFetch(tZl,clamp(i+ivec2(1,1),ivec2(0),m),0),f.x),f.y); }
  void main(){ u=uv; vec4 q=z(uv); fb=q.y; float e=1./512.; n=normalize(vec3(z(uv-vec2(e,0.)).x-z(uv+vec2(e,0.)).x,64.,-(z(uv-vec2(0.,e)).x-z(uv+vec2(0.,e)).x))); vp=vec3(position.x+${CXL.toFixed(1)},q.x-y0-1.5,position.z-(${CYL.toFixed(1)})); gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.); }`,
  fragmentShader: `${VT} varying float fb; varying vec3 n; ${COMUN} void main(){ if(vp.y<corte||max(abs(vp.x),abs(vp.z))<1016.) discard; vec3 al=pow(texture2D(tOrto,u).rgb,vec3(2.2))*1.9; vec3 N=normalize(n*vec3(1.3,1.,1.3)); vec3 col=niebla(al*luz(N,1.),vp); gl_FragColor=vec4(mix(sinDato(al,N,vp),col,smoothstep(.05,.9,fb)),1.); }` });
const lej = new THREE.Mesh(gl2, mLej); lej.frustumCulled = false; escena.add(lej, domo(U.tCielo));

/* ---------- árboles (sitio y copa tomados de la ortofoto; alto estimado) y casas (huella y pisos de Catastro) ---------- */
function copa(fina) {
  const ps = [], az = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(11), G = [];
  const B = fina ? Array.from({ length: FLOJO ? 7 : 11 }, (_, i) => { const a = i * 2.399, y = .34 + .6 * (i / (FLOJO ? 6 : 10)) + (az() - .5) * .08, q = (.46 - .36 * Math.abs(y - .5) / .5) * (.55 + .6 * az()); return [Math.cos(a) * q, y, Math.sin(a) * q, .2 + .12 * az() + (y < .7 ? .05 : 0) + (FLOJO ? .05 : 0)]; }) : [[0, .62, 0, .52]];
  for (const [x, y, z, r] of B) { const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i).normalize(), k = r * (1 + .24 * Math.sin(v.x * 9 + x * 20) * Math.cos(v.y * 8 + z * 9) + .16 * Math.sin(v.z * 17 + y * 30)); p.setXYZ(i, x + v.x * k, y + v.y * k * .82, z + v.z * k); } G.push(g); }
  const tr = new THREE.CylinderGeometry(.035, .055, .5, 5).toNonIndexed(); tr.translate(0, .2, 0); G.push(tr);
  let n = 0; G.forEach(g => n += g.attributes.position.count); const P = new Float32Array(n * 3), M = new Float32Array(n * 3); let o = 0; G.forEach((g, gi) => { const p = g.attributes.position, b = B[gi]; for (let i = 0; i < p.count; i++, o++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); P.set([x, y, z], o * 3); const d = b ? new THREE.Vector3(x - b[0], (y - b[1]) * 1.2, z - b[2]).normalize() : new THREE.Vector3(x, 0, z).normalize(); M.set([d.x, d.y, d.z], o * 3); } });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.BufferAttribute(M, 3)); return g;
}
const VA = `attribute vec4 pos; attribute vec4 col; uniform float y0,ti; varying vec3 vp,n,l; varying vec4 c; void main(){ float a=pos.w*6.2831853; mat2 r=mat2(cos(a),-sin(a),sin(a),cos(a)); vec3 p=position; float H=pos.z*(1.9+.9*fract(pos.w*7.))+3.; p.xz=r*p.xz*pos.z*(1.75+.5*fract(pos.w*13.)); p.y*=H; p.xz+=vec2(.06,.04)*position.y*position.y*pos.z*sin(ti*1.3+pos.x*.1+pos.y*.13); vp=vec3(pos.x,col.w-y0-.3,-pos.y)+p; l=position; n=normal; n.xz=r*n.xz; c=col; gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.); }`;
const mArb = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: VA, fragmentShader: `varying vec3 vp,n,l; varying vec4 c; ${COMUN}
  void main(){ if(vp.y<corte) discard; vec3 N=normalize(n), V=normalize(cameraPosition-vp); float d=distance(cameraPosition,vp); vec3 q=vp*1.15; float h=texture2D(tRu,q.xz*.11+q.y*.07).x*.5+texture2D(tRu,q.xy*.16+q.z*.05).y*.5; float b=1.-abs(dot(N,V)); if(l.y>.3&&h<.3+.42*max(b-.3,0.)&&d<1500.) discard;
    vec3 al=pow(c.rgb,vec3(2.2))*2.6; al=l.y<.24?vec3(.1,.075,.05):mix(al*vec3(.9,1.02,.62),mix(vec3(.05,.07,.028),vec3(.1,.1,.045),fract(l.x*0.+c.w*37.)),.5)*(.3+1.55*h); float ao=mix(.35,1.,smoothstep(.15,.95,l.y))*(.6+.4*max(N.y,0.)+.25*h);
    N=normalize(N+(h-.5)*1.2); float s=sombra1(vp+N*.9,.0012); vec3 col=al*(cSol*(1.-.82*tor)*(max(dot(N,sol)*.75+.25,0.)*s+.55*pow(max(dot(-V,sol),0.),3.)*s*vec3(.8,1.,.3))+cAmb*mix(1.,.72,tor)*(.6+.4*N.y))*ao; gl_FragColor=vec4(niebla(col,vp),1.); }` });
const arboles = new THREE.Group(); {
  const A = D.arboles, P = new Float32Array(A.length * 4), C = new Float32Array(A.length * 4); A.forEach((a, i) => { P.set([a[0], a[1], a[2], (i * .618034) % 1], i * 4); C.set([a[3] / 255, a[4] / 255, a[5] / 255, altura(a[0], a[1])], i * 4); });
  for (const fina of [true, false]) { const g = new THREE.InstancedBufferGeometry(), b = copa(fina); g.setAttribute("position", b.attributes.position); g.setAttribute("normal", b.attributes.normal); g.setAttribute("pos", new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute("col", new THREE.InstancedBufferAttribute(C, 4)); g.instanceCount = A.length; const m = new THREE.Mesh(g, mArb); m.frustumCulled = false; m.name = fina ? "fina" : "simple"; arboles.add(m); }
  escena.add(arboles);
}
const mCas = new THREE.ShaderMaterial({ uniforms: U, side: THREE.DoubleSide, vertexShader: `attribute vec2 tx; attribute float techo; varying vec3 vp,n; varying vec2 u; varying float k; void main(){ vp=position; n=normal; u=tx; k=techo; gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.); }`, fragmentShader: `varying vec3 vp,n; varying vec2 u; varying float k; ${COMUN} void main(){ if(vp.y<corte) discard; vec3 al=k>.5?pow(texture2D(tOrto,u).rgb,vec3(2.2))*2.2:vec3(.62,.6,.56)*(.8+.3*texture2D(tRu,vp.xy*.13+vp.z*.1).x); if(k<.5){ float a=fract(dot(vp.xz,vec2(n.z,-n.x))/3.4), y=fract((u.x)/3.); if(a>.3&&a<.62&&y>.34&&y<.74) al=vec3(.05,.06,.07); } float s=sombra(vp+n*.4,.0008); gl_FragColor=vec4(niebla(al*luz(n,s),vp),1.); }` });
{
  const P = [], Nn = [], T = [], K2 = [], pon = (x, y, z, n, u, v, k) => { P.push(x, y, z); Nn.push(...n); T.push(u, v); K2.push(k); };
  for (const c of D.casas) { const h = c[0] * 2.9 + .6, q = []; for (let i = 1; i < c.length; i += 2) q.push(new THREE.Vector2(c[i], c[i + 1])); if (THREE.ShapeUtils.area(q) < 0) q.reverse(); const b = Math.min(...q.map(p => altura(p.x, p.y))) - Y0, y = b + h + .4;
    for (const f of THREE.ShapeUtils.triangulateShape(q, [])) for (const i of f) pon(q[i].x, y, -q[i].y, [0, 1, 0], q[i].x / L + .5, q[i].y / L + .5, 1);
    for (let i = 0; i < q.length; i++) { const a = q[i], d = q[(i + 1) % q.length], l = Math.hypot(d.x - a.x, d.y - a.y) || 1, n = [(d.y - a.y) / l, 0, (d.x - a.x) / l]; for (const [p, w] of [[a, b - .6], [d, b - .6], [d, y], [a, b - .6], [d, y], [a, y]]) pon(p.x, w, -p.y, n, w - b, 0, 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3)); g.setAttribute("tx", new THREE.Float32BufferAttribute(T, 2)); g.setAttribute("techo", new THREE.Float32BufferAttribute(K2, 1)); const m = new THREE.Mesh(g, mCas); m.frustumCulled = false; escena.add(m); var casas = m;
}

/* ---------- agua ---------- */
const mAgua = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendEquation: THREE.AddEquation,
  vertexShader: `uniform sampler2D tW; uniform float y0; ${VT} void main(){ u=uv; vp=vec3(position.x,texture2D(tW,uv).x-y0,position.z); gl_Position=projectionMatrix*viewMatrix*vec4(vp,1.); }`,
  fragmentShader: `${VT} ${COMUN}
  vec2 onda(vec2 p,vec2 v){ vec2 w=vec2(.9,.45)*ti; mat2 A=mat2(.8,.6,-.6,.8), B=mat2(.28,-.96,.96,.28); float rf=smoothstep(.34,.66,texture2D(tRu,(p+w*6.)/610.).r*.65+texture2D(tRu,(A*p+w*9.)/233.).g*.35);
    vec2 g=(texture2D(tRu,(p+w*1.4)/61.).zw-.5)*.75+(texture2D(tRu,(A*p-w*1.1)/23.7).zw-.5)*A*.8+(texture2D(tRu,(B*p+w*.7)/7.9).zw-.5)*B*(.6+tor*1.2); g*=.3+1.25*rf+tor*.6; float f=min(length(v),3.);
    if(f>.06){ float a=fract(ti*.22),b=fract(ti*.22+.5); vec2 d=v*3.2; vec2 q=mix(texture2D(tRu,(p-d*a)/9.7).zw,texture2D(tRu,(p-d*b)/9.7+.37).zw,abs(a*2.-1.))-.5; g+=q*(.5+1.5*f); } return g; }
  float burb(vec2 p){ mat2 A=mat2(.8,.6,-.6,.8), B=mat2(.28,-.96,.96,.28); float x=texture2D(tRu,p/8.7).x*.34+texture2D(tRu,A*p/23.3).y*.33+texture2D(tRu,B*p/67.).x*.33; return clamp((x-.5)*2.1+.5,0.,1.); }
  vec3 rampa(float h){ vec3 a=vec3(1.,.86,.82),b=vec3(.96,.45,.36),c=vec3(.89,.137,.10),d=vec3(.42,.02,.03),e=vec3(.10,0.,.01); return h<.5?mix(a,b,h*2.):h<1.?mix(b,c,h*2.-1.):h<2.?mix(c,d,h-1.):mix(d,e,clamp(h-2.,0.,1.)); }
  void main(){ vec4 w=texture2D(tW,u); float zf=texture2D(tZf,u).x, h=w.x-zf, fb=texture2D(tFl,u).r; if(h<.012||fb<.03) discard; vec2 v=vec2(w.y,-w.z); float f=length(v); vec3 V=cameraPosition-vp; float d=length(V); V/=d;
    vec2 g=onda(vp.xz,v)*mix(.34,.16,smoothstep(300.,2200.,d)); vec3 N=normalize(vec3(-g.x,1.,-g.y)); float nv=max(dot(N,V),.02), F=.02+.98*pow(1.-nv,5.); vec3 Rr=reflect(-V,N); Rr.y=abs(Rr.y)+.01; vec3 rf=cielo(normalize(Rr),1.5+2.*smoothstep(200.,2500.,d));
    if(refl>.5){ vec4 r=texture2D(tR,gl_FragCoord.xy/res+N.xz*vec2(.05,.09)); rf=mix(rf,r.rgb,r.a); }
    float s=sombra(vp+vec3(0.,.4,0.),.0009); rf+=cSol*(pow(max(dot(Rr,sol),0.),420.)*5.5+pow(max(dot(Rr,sol),0.),60.)*.13)*s*(1.-tor);
    vec3 lodo=mix(vec3(.23,.175,.105),vec3(.105,.085,.055),smoothstep(0.,2.8,h)), cu=lodo*(cSol*(1.-.82*tor)*(.42*s+.06)+cAmb*.95); float T=exp(-h*2.6/max(V.y,.22));
    float es=mix(burb(vp.xz-v*3.*fract(ti*.2)),burb(vp.xz-v*3.*fract(ti*.2+.5)+31.),abs(fract(ti*.2)*2.-1.)); float am=smoothstep(.55,2.6,f); float ef=smoothstep(.74-.5*am,.92-.42*am,es)*smoothstep(.5,1.,f)+smoothstep(.14,.03,h)*smoothstep(.12,.7,f)*.6*es; ef=clamp(ef,0.,1.);
    vec3 col=cu*(1.-T)*(1.-F)+rf*F; float a=1.-T*(1.-F); vec3 bl=vec3(.74,.7,.62)*(cSol*.4*(1.-.8*tor)*(.3+.7*s)+cAmb*.8); col=mix(col,bl,ef*.85); a=mix(a,1.,ef*.85);
    if(modo>.001){ vec3 rp=pow(rampa(h),vec3(2.2))*(.85+.5*max(dot(N,sol),0.)); float q=modo*(1.-smoothstep(1.2,1.7,w.w)); col=mix(col,rp*1.08,q); a=mix(a,.94,q); }
    float o=smoothstep(.012,.06,h)*smoothstep(.03,.6,fb); vec3 nb=niebla(col/max(a,.001),vp); gl_FragColor=vec4(nb*a*o,a*o); }` });
const agua = new THREE.Mesh(gT(NV, L), mAgua); agua.frustumCulled = false; agua.renderOrder = 5; escena.add(agua);
// lluvia
const gLl = new THREE.BufferGeometry(); { const n = CHICO ? 900 : 2600, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const a = Math.random(), b = Math.random(), c = Math.random(); p.set([a, b, c, a, b, c + 10], i * 6); } gLl.setAttribute("position", new THREE.BufferAttribute(p, 3)); }
const mLl = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, fu: { value: 0 } }, vertexShader: `uniform float ti; varying float k; void main(){ float c=position.z>5.?1.:0.; vec3 q=vec3(position.x,position.y,position.z-10.*c); vec3 b=vec3(160.,120.,160.), p=mod(vec3(q.x,q.y,q.z)*b-vec3(-9.,62.+20.*q.z,-4.)*-ti*vec3(1.,-1.,1.)-cameraPosition,b)-b*.5; p+=c*vec3(.32,-2.4,.14)*-1.; vec4 m=viewMatrix*vec4(p+cameraPosition,1.); k=smoothstep(3.,16.,-m.z)*smoothstep(85.,40.,-m.z); gl_Position=projectionMatrix*m; }`, fragmentShader: "uniform float fu; varying float k; void main(){ gl_FragColor=vec4(vec3(.75,.8,.86),k*fu); }" });
const lluvia = new THREE.LineSegments(gLl, mLl); lluvia.frustumCulled = false; lluvia.visible = false; lluvia.renderOrder = 9; escena.add(lluvia);

/* ---------- cámara y calidad ---------- */
const ctl = new Camara(cv, cam, { suelo: (x, z) => Math.abs(x) < 1020 && Math.abs(z) < 1020 ? Math.max(altura(x, -z) - Y0, 0) : 0, dibuja: () => herr === "dique", lim: { d: [110, 2600], el: [.045, 1.5], r: 1000 } });
const VISTA = { ini: { x: -40, z: -120, d: 1180, az: -2.42, el: .24 }, alto: { x: 20, z: -90, d: 1750, az: -2.42, el: .92 } };
if (innerWidth < innerHeight) { Object.assign(VISTA.ini, { x: -230, z: -330, d: 1330, el: .46 }); VISTA.alto.d = 2500; }
const salida = new Salida(renderer, { exposicion: .92 }); let dpr = Math.min(devicePixelRatio || 1, CHICO ? 1.6 : FLOJO ? 1 : 1.75), reflejo = !CHICO, topePasos = CHICO ? 16 : 48, muestras = FLOJO ? 0 : CHICO ? 2 : 4;
function mide() { const w = innerWidth, h = innerHeight; tapa = document.querySelector(".abajo").getBoundingClientRect().top; renderer.setPixelRatio(1); const W = Math.round(w * dpr), H = Math.round(h * dpr); renderer.setSize(W, H, false); salida.mide(W, H, muestras); rtR.setSize(Math.max(2, W / (FLOJO ? 3 : 2) | 0), Math.max(2, H / (FLOJO ? 3 : 2) | 0)); U.res.value.set(W, H); cam.aspect = w / h; cam.fov = w < h ? 56 : 42; if (w < h) { const a = document.querySelector(".arriba").getBoundingClientRect().bottom, b = document.querySelector(".abajo").getBoundingClientRect().top; cam.setViewOffset(w, h, 0, Math.round(h / 2 - (a + b) / 2), w, h); } else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
let nivelCal = 0; const ritmo = new Ritmo(() => { nivelCal++; if (nivelCal === 1) { dpr = Math.min(dpr, FLOJO ? .85 : 1.1); topePasos = 24; } else if (nivelCal === 2) { dpr = Math.min(dpr, .9) * .9; muestras = 0; } else if (nivelCal === 3) { dpr = .72; reflejo = false; topePasos = 14; } else if (nivelCal === 4) { arboles.children[0].visible = false; FINA = false; topePasos = 10; dpr = .7; } else return; mide(); }); let FINA = !CHICO; addEventListener("resize", mide);
const Mesp = new THREE.Matrix4();
function pintar(dest = null) {
  gpu.empieza(); gpu.pasa(pW, tW, { Z: tZs, S: S.a, Q: Q.a, ti: E.t }); gpu.termina();
  if (sombrasViejas) { sombrasViejas = false; agua.visible = lej.visible = false; const d = escena.children.find(c => c.renderOrder === -10); d.visible = false; arboles.children[0].visible = FINA; arboles.children[1].visible = !FINA; U.tS.value = null; renderer.setRenderTarget(rtS); renderer.clear(); renderer.render(escena, cS); U.tS.value = rtS.depthTexture; agua.visible = lej.visible = d.visible = true; renderer.setRenderTarget(rtLuz); renderer.render(eLuz, cLuz); }
  U.refl.value = reflejo && U.modo.value < .9 ? 1 : 0;
  if (U.refl.value) {
    const p = Math.max(E.area > 1 ? U.plano || 0 : E.niv - Y0, -3); Mesp.set(1, 0, 0, 0, 0, -1, 0, 2 * p, 0, 0, 1, 0, 0, 0, 0, 1); camR.matrixAutoUpdate = camR.matrixWorldAutoUpdate = false; cam.updateMatrixWorld(); camR.matrixWorld.multiplyMatrices(Mesp, cam.matrixWorld); camR.matrixWorldInverse.copy(camR.matrixWorld).invert(); camR.projectionMatrix.copy(cam.projectionMatrix); camR.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    U.corte.value = p + .15; agua.visible = lluvia.visible = ter.visible = lej.visible = false; const d = escena.children.find(c => c.renderOrder === -10); d.visible = false; arboles.children[0].visible = false; arboles.children[1].visible = true; const tr = U.tR.value; U.tR.value = null; renderer.setRenderTarget(rtR); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(escena, camR); U.tR.value = tr; U.corte.value = -1e5; agua.visible = ter.visible = lej.visible = d.visible = true;
  }
  arboles.children[0].visible = FINA; arboles.children[1].visible = !FINA; lluvia.visible = mLl.uniforms.fu.value > .01; salida.pinta(escena, cam, dest);
}

/* ---------- herramientas ---------- */
let herr = "rompe", anillo = null; const vel = [60, 300, 900];
function rayo(cx, cy) {                                                                                             // punto del terreno bajo el dedo
  const d = new THREE.Vector3(cx / innerWidth * 2 - 1, 1 - cy / innerHeight * 2, .5).unproject(cam).sub(cam.position).normalize(), p = cam.position; let a = 0; for (let s = 5; s < 6000; s *= 1.012, s += 1.5) { const x = p.x + d.x * s, z = p.z + d.z * s, y = p.y + d.y * s, i = Math.abs(x) < 1022 && Math.abs(z) < 1022; if (y < (i ? altura(x, -z) - Y0 : 0)) { for (let k = 0; k < 14; k++) { const m = (a + s) / 2, X = p.x + d.x * m, Z = p.z + d.z * m; if (p.y + d.y * m < (Math.abs(X) < 1022 && Math.abs(Z) < 1022 ? altura(X, -Z) - Y0 : 0)) s = m; else a = m; } const X = p.x + d.x * s, Z = p.z + d.z * s; return Math.abs(X) < 1022 && Math.abs(Z) < 1022 ? [X, -Z] : null; } a = s; } return null;
}
function romper(x, y, w = 60) { let m = 1e9, c = null; for (const q of CR) { const d = Math.hypot(q[0] - x, q[1] - y); if (d < m) { m = d; c = q; } } if (!c) return false; retoma(); const pie = Math.max(altura(c[0] + c[2] * 62, c[1] + c[3] * 62), altura(c[0] + c[2] * 95, c[1] + c[3] * 95)) + .05; E.br.push({ x: c[0], y: c[1], nx: c[2], ny: c[3], z: c[4], pie, w, t: E.t }); if (E.br.length > 6) E.br.shift(); if (E.tRot < 0) E.tRot = E.t; E.sucio = true; anda(true); letrero(); return m; }
let ultimo = null; function trazo(e, f) { const p = rayo(e.clientX, e.clientY); if (f === -1) { const i = E.dk.map(d => d.ini).lastIndexOf(1); if (i >= 0) E.dk.length = i; E.sucio = true; return; } if (f === 0) { retoma(); ultimo = null; } if (p && (!ultimo || Math.hypot(p[0] - ultimo[0], p[1] - ultimo[1]) > 14)) { if (E.dk.length < 64) E.dk.push({ x: p[0], y: p[1], ini: ultimo ? 0 : 1, h: DIQUE, t: E.t }); else E.lleno = true; ultimo = p; E.sucio = true; if (!E.anda) { gpu.empieza(); editar(); gpu.termina(); } } if (f === 2) { if (E.dk.at(-1)?.ini === 1) E.dk.pop(); E.sucio = true; letrero(); } }
ctl.trazo = trazo; ctl.toque = e => { const p = rayo(e.clientX, e.clientY); if (!p) return; let m = 1e9; for (const q of CR) m = Math.min(m, Math.hypot(q[0] - p[0], q[1] - p[1])); if (herr === "rompe" && m < Math.max(60, ctl.v.d * .07)) romper(...p); else sondear(p, true, e.clientX, e.clientY); };
let sP = null, sT = 0; function sondear(p, fijo, cx, cy) { const i = clamp((p[0] + L / 2) / DX | 0, 0, N - 1), j = clamp((p[1] + L / 2) / DX | 0, 0, N - 1), m = zs[(j * N + i) * 2 + 1]; if (m < 0) { $("sonda").hidden = true; return; } gpu.leer(S.a, i, j, 1, 1, a => { const h = a[0], el = $("sonda"); if (h < .05 && !fijo) { el.hidden = true; return; } const ll = a[2] >= 0 && m < .1 && E.tRot >= 0 ? a[2] - E.tRot : -1; el.textContent = m > .4 ? t(`Río: ${num(h, 1)} m sobre el nivel del vuelo`, `River: ${num(h, 1)} m above the flight level`) : h < .05 ? t("Aquí está seco", "It is dry here") : `${num(h, 1)} m` + (ll > 0 ? t(` · llegó a los ${dura(ll)}`, ` · arrived after ${dura(ll)}`) : ""); el.hidden = false; el.style.transform = `translate(${clamp(cx + 16, 8, innerWidth - el.offsetWidth - 8)}px,${clamp(cy - 46, 8, innerHeight - 60)}px)`; if (fijo) { clearTimeout(sP); sP = setTimeout(() => el.hidden = true, 3200); } }); }
cv.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || e.buttons || performance.now() - sT < 110) return; sT = performance.now(); const p = rayo(e.clientX, e.clientY); if (p) sondear(p, false, e.clientX, e.clientY); else $("sonda").hidden = true; }); cv.addEventListener("pointerleave", () => $("sonda").hidden = true);

/* ---------- textos y controles ---------- */
const dura = s => { const m = Math.round(s / 60), h = m / 60 | 0; return h ? `${h} h ${m % 60} min` : `${m} min`; };
const IC = { pausa: "M6 4h4v16H6zM14 4h4v16h-4z", sigue: "M7 4l13 8-13 8z", otra: "M12 5V1L6 6l6 5V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" };
const boton = (txt, fn, o = {}) => { const b = document.createElement("button"); b.type = "button"; b.className = "b " + (o.c || ""); if (o.ic) { b.classList.add("ic"); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[o.ic]}"/></svg>`; b.setAttribute("aria-label", txt); b.title = txt; } else b.textContent = txt; b.onclick = fn; return b; };
const reg = (id, txt, min, max, paso, val, fn) => { const d = document.createElement("div"); d.className = "reg"; d.innerHTML = `<label for="${id}"><span></span><b></b></label><input id="${id}" type="range" min="${min}" max="${max}" step="${paso}" value="${val}">`; d.querySelector("span").textContent = txt; const i = d.querySelector("input"); i.oninput = () => fn(+i.value); return d; };
const HE = { rompe: boton(t("Romper el jarillón", "Break the levee"), () => usa("rompe")), dique: boton(t("Levantar un dique", "Build a wall"), () => usa("dique")), lluvia: boton(t("Lluvia", "Rain"), () => llueve(E.lluvia ? 0 : 60)) };
const bProf = boton(t("Ver profundidad", "Show depth"), () => profundo(!(metaModo > .5)));
$("herr").append(HE.rompe, HE.dique, HE.lluvia, bProf); $("herr").setAttribute("aria-label", t("Herramientas", "Tools"));
const rNiv = reg("niv", t("Nivel del río", "River level"), 2541, 2548.5, .1, 2546, v => { retoma(); E.meta = v - Z0; anda(true, true); letrero(); }); $("reg").append(rNiv);
const bP = boton("", () => anda(!E.anda), { ic: "pausa", c: "bl" }), bR = boton(t("Empezar de nuevo", "Start again"), () => reiniciar(), { ic: "otra" }), bV = boton("", () => { E.vel = vel[(vel.indexOf(E.vel) + 1) % vel.length]; letrero(); }); const rT = reg("tie", t("Tiempo", "Time"), 0, 1000, 1, 1000, v => { anda(false); ir(v / 1000 * E.tmax); letrero(); }); $("tiempo").append(bP, bR, rT, bV);
$("lim").innerHTML = t("<b>Modelo simplificado para explicar, no es un estudio de amenaza.</b> Terreno y foto reales de 2025 (SDP, UAECD, IDECA, CC BY 4.0): LiDAR de 1 m, calculado a " + DX + " m. Supuestos: el río en un nivel fijo, la rotura, los diques y la lluvia; el suelo no absorbe y las casas no frenan el agua. La niebla tapa lo que no tiene dato. Árboles: lugar tomado de la foto, altura estimada.", "<b>Simplified model to explain, not a hazard study.</b> Real 2025 terrain and photo (SDP, UAECD, IDECA, CC BY 4.0): 1 m LiDAR, computed at " + DX + " m. Assumed: the river at a fixed level, the breach, the walls and the rain; the soil does not absorb water and houses do not slow it down. The mist covers what has no data. Trees: position taken from the photo, height estimated.");
$("ley").innerHTML = `<span>${t("Profundidad", "Depth")}</span><i></i><em><b>0</b><b>1</b><b>2</b><b>3 m</b></em>`; $("ley").querySelector("i").style.background = "linear-gradient(90deg,#ffdbd1 0,#f5735c 16.6%,#e2231a 33.3%,#6b0508 66.6%,#1a0003 100%)";
function usa(h) { herr = h; HE.rompe.setAttribute("aria-pressed", h === "rompe"); HE.dique.setAttribute("aria-pressed", h === "dique"); document.body.classList.toggle("traza", h === "dique"); letrero(); }
function llueve(mm) { retoma(); E.lluvia = mm; HE.lluvia.setAttribute("aria-pressed", !!mm); if (mm) anda(true); letrero(); }
let metaModo = 0; function profundo(v) { metaModo = v ? 1 : 0; bProf.setAttribute("aria-pressed", !!v); $("ley").hidden = !v; }
function anda(v, quieto) { if (v) { retoma(); if (calma) animar(true); } E.anda = v; bP.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${v ? IC.pausa : IC.sigue}"/></svg>`; bP.setAttribute("aria-label", v ? t("Pausa", "Pause") : t("Seguir", "Play")); bP.title = bP.getAttribute("aria-label"); if (!v && !quieto && FOTOS.length) medir(); if (!quieto) letrero(); }
function reiniciar() { iniciar(rNiv.querySelector("input").value - Z0); llueve(0); usa("rompe"); anda(true); ctl.vuela(VISTA.ini, 2.5); autoT = 0; ctl.usada = true; }
let dicho = ""; function letrero() {
  const d = E.niv - POTRERO, rota = E.tRot >= 0 && E.tRot <= E.t, agua_ = E.area >= .1; let n, x;
  if (!rota && !agua_) { n = `${num(Math.abs(d), 1)}<i>m</i>`; x = d > .05 ? t("El río va así de alto por encima del potrero. Lo único que lo separa es el jarillón, en rojo: tócalo y se rompe.", "That is how high the river runs above the field. Only the levee, in red, keeps them apart: tap it and it breaks.") : t("El río va por debajo del potrero. Súbele el nivel y después rompe el jarillón, en rojo.", "The river runs below the field. Raise it, then break the levee, in red."); }
  else { n = `${num(E.area, E.area < 10 ? 1 : 0)}<i>ha</i>`; x = rota ? t(`con agua, ${dura(E.t - E.tRot)} después de la rotura.`, `under water, ${dura(E.t - E.tRot)} after the breach.`) : E.lluvia ? t(`con agua, solo con la lluvia: ${E.lluvia} mm por hora.`, `under water, from rain alone: ${E.lluvia} mm per hour.`) : t("con agua: el río pasó por el punto más bajo del jarillón, sin romperlo.", "under water: the river went over the lowest point of the levee, without breaking it."); }
  if (herr === "dique") x = E.dk.length >= 64 ? t("Se acabó el material para diques. Empieza de nuevo si quieres otro.", "No more material for walls. Start again if you want another one.") : t("Arrastra sobre el terreno para levantar un muro de 2,5 m. Con dos dedos, o con el botón derecho, mueves la vista.", "Drag on the ground to build a 2.5 m wall. Use two fingers, or the right button, to move the view.");
  if (dicho !== n) { $("n").innerHTML = n; dicho = n; } if ($("t").textContent !== x) $("t").textContent = x;
  const c = $("cifras"); c.hidden = !(rota || agua_); if (!c.hidden) { const q = E.caudal > 5 ? [[`${num(E.caudal < 100 ? Math.round(E.caudal) : Math.round(E.caudal / 10) * 10)} m³/s`, t("entran al potrero", "flow into the field")]] : E.caudal < -5 ? [[`${num(Math.round(-E.caudal))} m³/s`, t("vuelven al río", "flow back to the river")]] : [["0 m³/s", t("ya no entra más agua", "no more water comes in")]]; const f = [...q, [`${num(E.prof, 1)} m`, t("en lo más hondo", "at the deepest point")], [`${num(E.vol / 1e6, 2)} M m³`, t("de agua afuera del río", "of water outside the river")]]; c.innerHTML = f.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(""); }
  rNiv.querySelector("b").textContent = num(E.meta + Z0, 1) + t(" m s. n. m.", " m a.s.l."); rT.querySelector("b").textContent = dura(E.t); if (document.activeElement !== rT.querySelector("input") || E.anda) rT.querySelector("input").value = E.tmax ? E.t / E.tmax * 1000 : 1000; bV.textContent = t(`1 s = ${E.vel / 60} min`, `1 s = ${E.vel / 60} min`); bV.title = t("Cambiar la velocidad", "Change speed");
}

/* ---------- animación ---------- */
let calma = CALMA, tA = 0, autoT = 0, tm = 0, cont = 0, resto = 0, rafOk = false;
function animar(v) { calma = !v; $("animar").hidden = v; if (v) { if (!rafOk) { rafOk = true; tA = performance.now(); requestAnimationFrame(cuadro); } } }
let tapa = 1e4; const marcaB = () => { const b = E.br.filter(b => b.t <= E.t).at(-1), m = $("marca"); if (!b || E.caudal < 5) { m.hidden = true; return; } const p = new THREE.Vector3(b.x, altura(b.x, b.y) - Y0 + 4, -b.y).project(cam); if (p.z > 1 || Math.abs(p.x) > .98 || p.y > .95 || (.5 - p.y * .5) * innerHeight > tapa) { m.hidden = true; return; } m.hidden = false; const x = t(`Brecha de ${num(Math.round(b.ancho))} m`, `${num(Math.round(b.ancho))} m breach`); if (m.textContent !== x) m.textContent = x; m.style.transform = `translate(${(p.x * .5 + .5) * innerWidth - 15}px,${(.5 - p.y * .5) * innerHeight - 66}px)`; };
function avanzar(dt) {
  const espera = !E.br.length && !E.lluvia && E.area < .1 && Math.abs(E.meta - E.niv) < .005 && E.niv < 8.2; if (E.anda && !espera) { const q = Math.min(dt, .026) * E.vel / DT + resto, n = Math.min(Math.floor(q), topePasos); resto = Math.min(q - n, 1); if (n) { gpu.empieza(); pasos(n); gpu.termina(); } } else if (E.sucio) { gpu.empieza(); editar(); gpu.termina(); }
  gpu.sondea(); if (++cont % 10 === 0 && E.anda && gpu.lect.length < 3) medir(); if (cont % 15 === 0) letrero();
}
function ambiente(dt) { U.ti.value = tm; const k = 1 - Math.exp(-dt * 3); U.modo.value += (metaModo - U.modo.value) * k; const mt = E.lluvia ? 1 : 0, v = U.tor.value; U.tor.value += (mt - v) * (1 - Math.exp(-dt * 1.1)); if (Math.abs(U.tor.value - (ambiente.u ?? 0)) > .02) { ambiente.u = U.tor.value; cielo.pinta(ambiente.u); } mLl.uniforms.fu.value = .34 * suave(.2, 1, U.tor.value); const g = herr === "rompe" && !E.br.length && E.area < .1 ? 1 : 0; U.guia.value += (g - U.guia.value) * k; U.plano = mix(U.plano || 0, E.area > 1 ? E.vol / (E.area * 1e4) : 0, .05); }
function cuadro(a) {
  if (calma) { rafOk = false; return; } const ms = a - tA, dt = clamp(ms / 1000, .001, .05); tA = a; tm += dt; requestAnimationFrame(cuadro); if (document.hidden) return; ritmo.mide(ms);
  if (!ctl.usada && !ctl.fly) ctl.m.az += dt * .012; autoT += dt; if (autoT > 9 && !ctl.usada && !E.br.length && !E.lluvia && E.anda && !PRM.has("quieto")) romper(-330, 590);       // si nadie toca, se rompe sola para mostrar qué pasa
  avanzar(dt); ctl.paso(dt); ambiente(dt); pintar(); marcaB();
}
function quieta() { $("animar").hidden = false; $("animar").textContent = t("Animar", "Animate"); romper(-330, 590); anda(false); calma = true; $("animar").hidden = false; gpu.empieza(); pasos(Math.round(3180 / DT)); gpu.termina(); medir(true); gpu.empieza(); pasos(Math.round(120 / DT)); gpu.termina(); medir(true); E.caudal *= 2; ctl.pon(VISTA.ini); ctl.paso(0); ambiente(9); U.guia.value = 0; pintar(); letrero(); }
$("animar").onclick = () => { animar(true); anda(true); };
cv.addEventListener("pointermove", () => { if (calma) requestAnimationFrame(() => { ctl.paso(.2); pintar(); marcaB(); }); }); cv.addEventListener("wheel", () => { if (calma) requestAnimationFrame(() => { ctl.paso(.2); pintar(); }); });
addEventListener("keydown", e => {
  if (e.key === "Escape") parent.postMessage("vivo:cerrar", location.origin); if (e.target.tagName === "INPUT" || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase();
  if (k === " " && e.target.tagName !== "BUTTON") { e.preventDefault(); anda(!E.anda); } else if (k === "b" || k === "1") usa("rompe"); else if (k === "d" || k === "2") usa("dique"); else if (k === "l" || k === "3") llueve(E.lluvia ? 0 : 60); else if (k === "p" || k === "4") profundo(!(metaModo > .5)); else if (k === "r") reiniciar(); else if (k === "enter" && e.target === cv) romper(ctl.v.x, -ctl.v.z); else if (ctl.tecla(e)) { e.preventDefault(); ctl.usada = true; if (calma) { ctl.paso(.5); pintar(); } }
});
cv.addEventListener("webglcontextlost", e => { e.preventDefault(); location.reload(); });

letrero(); mide(); iniciar(); usa("rompe"); anda(E.anda); bP.title ||= ""; letrero();
ctl.pon({ ...VISTA.ini, d: VISTA.ini.d * 1.55, el: VISTA.ini.el + .16, az: VISTA.ini.az - .35 }); ctl.paso(0); pintar(); document.body.classList.remove("cargando");
if (CALMA) quieta(); else { ctl.vuela(VISTA.ini, 5); animar(true); }
window.Inunda = { E, S, Q, gpu, ctl, CR, VISTA, U, N, DX, DT, MAN, iniciar, pasos: n => { gpu.empieza(); pasos(n); gpu.termina(); }, medir, romper, profundo, llueve, ir, anda, altura, pintar, letrero, ritmo, capas: { ter, lej, agua, arboles, casas }, set(o) { if ("reflejo" in o) reflejo = o.reflejo; if ("muestras" in o) muestras = o.muestras; if ("dpr" in o) dpr = o.dpr; if ("fina" in o) FINA = o.fina; mide(); }, fijo(dt) { calma = true; tm += dt; autoT = 0; avanzar(dt); ctl.paso(dt); ambiente(dt); pintar(); marcaB(); }, progs: { pQ, pK, pS }, tex: { tZs, bZs, tK }, get calidad() { return { dpr, reflejo, topePasos, nivelCal, malla: N }; } };
