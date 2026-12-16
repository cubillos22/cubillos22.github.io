/* Piezas comunes de las simulaciones (inundación, remoción en masa, humo): cálculo en la tarjeta gráfica con WebGL2,
   cielo, ruido, cámara y lectura de cifras sin frenar la imagen. Sin librerías fuera de three.js. */
import * as THREE from "three";
export { THREE };
export const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a;
export const num = (v, d = 0) => v.toLocaleString(EN ? "en" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k, suave = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
export const CHICO = Math.min(innerWidth, innerHeight) < 620 || matchMedia("(pointer:coarse)").matches;
let quiere = false; try { quiere = localStorage.getItem("motion") === "1"; } catch (e) {}
export const CALMA = matchMedia("(prefers-reduced-motion: reduce)").matches && !quiere;

/* ---------- datos: enteros de 16 bits con la diferencia entre vecinos, por filas de norte a sur ---------- */
export async function bajar(url, avisa) {
  for (let k = 0; ; k++) {                                                                                         // si el servidor falla un momento (5xx) o se corta la red, vuelve a pedirlo
    try { return await pedir(url, avisa); } catch (e) { if (k < 3 && !(e.estado >= 400 && e.estado < 500)) { await new Promise(r => setTimeout(r, [600, 1800, 4000][k])); continue; } sinDatos(); throw e; }
  }
}
function sinDatos() {
  const c = $("cargaT"); if (!c || $("otravez")) return; c.textContent = t("No se pudieron bajar los datos. Revisa la conexión y prueba otra vez.", "The data could not be downloaded. Check your connection and try again.");
  const b = document.createElement("button"); b.id = "otravez"; b.type = "button"; b.className = "b r"; b.style.cssText = "justify-self:center;min-height:56px"; b.textContent = t("Intentar de nuevo", "Try again"); b.onclick = () => location.reload(); $("carga").append(b); b.focus();
}
async function pedir(url, avisa) {
  const r = await fetch(url); if (!r.ok) throw Object.assign(new Error(url + " " + r.status), { estado: r.status });
  if (!r.body) return (await r.arrayBuffer());
  const tot = +r.headers.get("content-length") || 0, l = r.body.getReader(), tr = []; let n = 0;                  // con gzip, la longitud no sirve para reservar memoria
  for (;;) { const { done, value } = await l.read(); if (done) break; tr.push(value); n += value.length; avisa && avisa(n, tot); }
  const s = new Uint8Array(n); let o = 0; for (const x of tr) { s.set(x, o); o += x.length; } return s.buffer;
}
export function alturas(buf, n, z0, k) {                                                                          // devuelve metros, con la fila 0 en el sur
  const q = new Uint16Array(buf, 0, n * n), z = new Float32Array(n * n);
  for (let j = 0; j < n; j++) { let a = 0; const f = (n - 1 - j) * n; for (let i = 0; i < n; i++) { a = (a + q[j * n + i]) & 65535; z[f + i] = z0 + a * k; } } return z;
}
export function capa(buf, n, desde) { const q = new Uint8Array(buf, desde, n * n), z = new Uint8Array(n * n); for (let j = 0; j < n; j++) z.set(q.subarray(j * n, j * n + n), (n - 1 - j) * n); return z; }

/* ---------- cálculo en la GPU ---------- */
const VS = `#version 300 es
void main(){ vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2)); gl_Position=vec4(p*2.-1.,0.,1.); }`;
export class GPU {
  constructor(renderer) {
    const gl = this.gl = renderer.getContext(); this.r = renderer; this.vao = gl.createVertexArray(); this.fb = new Map(); this.lect = [];
    this.flota = !!gl.getExtension("EXT_color_buffer_float"); gl.getExtension("OES_texture_float_linear");
    const s = gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(s, VS); gl.compileShader(s); this.vs = s;
  }
  prog(src) {
    const gl = this.gl, f = gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(f, "#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D;\n" + src); gl.compileShader(f);
    if (!gl.getShaderParameter(f, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(f));
    const p = gl.createProgram(); gl.attachShader(p, this.vs); gl.attachShader(p, f); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); let un = 0;
    for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace("[0]", ""); u[k] = { l: gl.getUniformLocation(p, a.name), t: a.type, n: a.size, un: a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_3D ? un++ : -1 }; }
    return { p, u };
  }
  tex(w, h, f, datos = null, lineal = false) {                                                                   // f: R32F, RG32F, RGBA32F, R16F, RGBA16F…
    const gl = this.gl, T = { R32F: [gl.RED, gl.FLOAT], RG32F: [gl.RG, gl.FLOAT], RGBA32F: [gl.RGBA, gl.FLOAT], R16F: [gl.RED, gl.FLOAT], RG16F: [gl.RG, gl.FLOAT], RGBA16F: [gl.RGBA, gl.FLOAT], RGBA8: [gl.RGBA, gl.UNSIGNED_BYTE] }[f], x = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, x); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl[f], w, h); if (datos) gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, T[0], T[1], datos);
    const q = lineal ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, q); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, q); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const o = { x, w, h, f }; o.three = new THREE.Texture(); const pr = this.r.properties.get(o.three); pr.__webglTexture = x; pr.__webglInit = true; return o;
  }
  par(w, h, f, d, l) { const a = [this.tex(w, h, f, d, l), this.tex(w, h, f, null, l)]; return { get a() { return a[0]; }, get b() { return a[1]; }, gira() { a.reverse(); }, w, h }; }
  marco(t) { const gl = this.gl; let f = this.fb.get(t); if (!f) { f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.x, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error("marco " + t.f); this.fb.set(t, f); } return f; }
  empieza() { const gl = this.gl; gl.bindVertexArray(this.vao); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true); gl.depthMask(false); }
  pasa(pr, dest, us) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco(dest)); gl.viewport(0, 0, dest.w, dest.h); if (this.act !== pr) { gl.useProgram(pr.p); this.act = pr; }
    for (const k in us) { const u = pr.u[k]; if (!u) continue; const v = us[k];
      if (u.un >= 0) { gl.activeTexture(gl.TEXTURE0 + u.un); gl.bindTexture(gl.TEXTURE_2D, v.x); gl.uniform1i(u.l, u.un); }
      else if (u.t === gl.FLOAT) u.n > 1 ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); else if (u.t === gl.INT) gl.uniform1i(u.l, v); else if (u.t === gl.FLOAT_VEC2) gl.uniform2fv(u.l, v); else if (u.t === gl.FLOAT_VEC3) gl.uniform3fv(u.l, v); else if (u.t === gl.FLOAT_VEC4) gl.uniform4fv(u.l, v); else if (u.t === gl.INT_VEC2) gl.uniform2iv(u.l, v); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  termina() { const gl = this.gl; this.act = null; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null); gl.depthMask(true); this.r.resetState(); }
  leer(tx, x, y, w, h, fn) {                                                                                     // lectura con espera: la cifra llega uno o dos cuadros después
    const gl = this.gl, b = gl.createBuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco(tx)); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, b); gl.bufferData(gl.PIXEL_PACK_BUFFER, w * h * 16, gl.STREAM_READ);
    gl.readPixels(x, y, w, h, gl.RGBA, gl.FLOAT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.lect.push({ b, s: gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), n: w * h * 4, fn }); gl.flush();
  }
  sondea() { const gl = this.gl; while (this.lect.length) { const q = this.lect[0], e = gl.clientWaitSync(q.s, 0, 0); if (e === gl.TIMEOUT_EXPIRED) break; this.lect.shift(); const a = new Float32Array(q.n); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, q.b); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(q.b); gl.deleteSync(q.s); q.fn(a); } }
  leerYa(tx, x = 0, y = 0, w = tx.w, h = tx.h) { const gl = this.gl, a = new Float32Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, this.marco(tx)); gl.readPixels(x, y, w, h, gl.RGBA, gl.FLOAT, a); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return a; }
}

/* ---------- ruido que se repite sin costura: R y G para la espuma, B y A son la pendiente de la ondulación ---------- */
export function ruido(n = 256, sem = 7) {
  let s = sem; const az = () => (s = (s * 16807) % 2147483647) / 2147483647, d = new Uint8Array(n * n * 4);
  for (let c = 0; c < 2; c++) {
    const v = new Float32Array(n * n); let am = 1, tot = 0;
    for (let p = 8; p <= n / 2; p *= 2, am *= .6) { const g = Float32Array.from({ length: p * p }, az); tot += am;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i / n * p, y = j / n * p, a = x | 0, b = y | 0; let u = x - a, w = y - b; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const A = a % p, B = (a + 1) % p, C = (b % p) * p, D = ((b + 1) % p) * p; v[j * n + i] += am * mix(mix(g[C + A], g[C + B], u), mix(g[D + A], g[D + B], u), w); } }
    for (let k = 0; k < n * n; k++) d[k * 4 + c] = v[k] / tot * 255;
  }
  const O = Array.from({ length: 46 }, () => { const k = 2.5 + 17 * az() ** 1.6, a = az() * 6.2832, x = Math.round(k * Math.cos(a)), y = Math.round(k * Math.sin(a)), q = Math.hypot(x, y) || 1; return [x, y, az() * 6.2832, 1 / Math.pow(q, 1.15)]; });      // suma de olas con direcciones al azar: se repite sin costura y no deja retícula
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let gx = 0, gy = 0; for (const [a, b, f, m] of O) { const s = Math.sin(6.2832 * (a * i + b * j) / n + f) * m; gx += a * s; gy += b * s; } const k = (j * n + i) * 4; d[k + 2] = clamp(127.5 + gx * 15, 0, 255); d[k + 3] = clamp(127.5 + gy * 15, 0, 255); }
  const x = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x;
}

/* ---------- cielo: se pinta una vez en una textura y la usan el fondo, la niebla y el reflejo ---------- */
export const CIELO_GLSL = `
uniform sampler2D tCielo;
const float PI_=3.14159265;
vec2 dirUV(vec3 d){ return vec2(atan(d.z,d.x)/(2.*PI_)+.5, asin(clamp(d.y,-1.,1.))/PI_+.5); }
vec3 cielo(vec3 d,float l){ return textureLod(tCielo,dirUV(d),l).rgb; }
vec3 bruma(vec3 d){ return cielo(normalize(vec3(d.x,.015,d.z)),4.); }`;
export function hacerCielo(renderer, sol, o = {}) {
  const W = CHICO ? 1024 : 2048, rt = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, depthBuffer: false });
  const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { sol: { value: sol }, tor: { value: o.tormenta || 0 }, nub: { value: o.nubes ?? .5 }, cal: { value: new THREE.Color(...(o.calido || [1, .62, .32])) } }, vertexShader: "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }",
    fragmentShader: `varying vec2 u; uniform vec3 sol,cal; uniform float tor,nub;
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float fb(vec2 p){ float a=.5,s=0.; for(int i=0;i<7;i++){ s+=a*n(p); p=mat2(1.6,1.2,-1.2,1.6)*p+3.1; a*=.5; } return s; }
    void main(){ float la=(u.y-.5)*3.14159265, lo=(u.x-.5)*6.2831853; vec3 d=vec3(cos(la)*cos(lo),sin(la),cos(la)*sin(lo)); float y=max(d.y,0.), s=max(dot(d,sol),0.);
      vec3 ce=mix(vec3(.17,.31,.56),vec3(.17,.19,.22),tor), ho=mix(vec3(.74,.77,.80),vec3(.40,.43,.46),tor);
      vec3 c=mix(ho,ce,pow(smoothstep(0.,.75,y),.55)); c+=cal*(.55*pow(s,6.)+.5*pow(s,32.))*(1.-.75*tor)*(1.-.5*smoothstep(.1,.6,y)); c=mix(c,ho*mix(vec3(1),cal*1.25,.55*pow(s,3.)*(1.-tor)),exp(-y*14.));
      vec2 q=d.xz/(y+.16); float a=fb(q*.85+7.), b=fb(q*.85+7.+sol.xz*.11), e=fb(q*2.6+1.7); float cu=smoothstep(.62-.3*nub-.22*tor,.86-.16*tor,a*.8+e*.22)*smoothstep(0.,.11,y);
      float lu=clamp(.5+(a-b)*5.,0.,1.); vec3 nb=mix(mix(vec3(.46,.5,.56),vec3(.2,.215,.235),tor),mix(vec3(1.02,.99,.95),vec3(.42,.44,.46),tor),lu); nb+=cal*pow(s,8.)*.9*(1.-cu*.5)*(1.-tor);
      c=mix(c,nb,cu*.92); c+=vec3(1.,.86,.66)*(smoothstep(.9994,.9998,s)*26.+pow(s,700.)*3.)*(1.-cu*.85)*(1.-tor);
      gl_FragColor=vec4(d.y<0.?mix(c,c*.8,smoothstep(0.,-.4,d.y)):c,1.); }` });
  const e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m)); const cam = new THREE.OrthographicCamera();
  return { tex: rt.texture, pinta(tor) { m.uniforms.tor.value = tor; const v = renderer.getRenderTarget(); renderer.setRenderTarget(rt); renderer.render(e, cam); renderer.setRenderTarget(v); } };
}
export function domo(tCielo) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { tCielo }, vertexShader: "varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }", fragmentShader: `varying vec3 d; ${CIELO_GLSL} void main(){ gl_FragColor=vec4(cielo(normalize(d),0.),1.); }` })); m.frustumCulled = false; m.renderOrder = -10; return m; }

/* ---------- salida: de luz lineal a pantalla, con un poco de brillo, viñeta y grano ---------- */
export class Salida {
  constructor(renderer, o = {}) {
    this.r = renderer; this.rt = null; this.o = o; this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.e = new THREE.Scene(); this.e.add(this.q); this.c = new THREE.OrthographicCamera();
    const V = "varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }", M = (f, un) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: "varying vec2 u; " + f, uniforms: un });
    this.mB = M("uniform sampler2D t; uniform vec2 p; uniform float k; void main(){ vec3 c=vec3(0.); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ vec3 s=min(texture2D(t,u+vec2(i,j)*p*1.5).rgb,vec3(12.)); c+=k>0.?max(s-k,0.):s; } gl_FragColor=vec4(c/9.,1.); }", { t: { value: null }, p: { value: new THREE.Vector2() }, k: { value: 0 } });
    this.mF = M(`uniform sampler2D t,b1,b2; uniform float ex,gr,ti,fx; uniform vec2 px; vec3 ac(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float lm(vec3 c){ return dot(c/(1.+c),vec3(.3,.59,.11)); }
      vec3 suav(vec2 u){ vec3 m=texture2D(t,u).rgb; if(fx<.5) return m; float a=lm(texture2D(t,u+vec2(-1.,-1.)*px).rgb),b=lm(texture2D(t,u+vec2(1.,-1.)*px).rgb),c=lm(texture2D(t,u+vec2(-1.,1.)*px).rgb),d=lm(texture2D(t,u+vec2(1.,1.)*px).rgb),e=lm(m),mi=min(e,min(min(a,b),min(c,d))),ma=max(e,max(max(a,b),max(c,d))); if(ma-mi<max(.03,ma*.1)) return m;
        vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); g=clamp(g/(min(abs(g.x),abs(g.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*px; vec3 p=.5*(texture2D(t,u-g/6.).rgb+texture2D(t,u+g/6.).rgb), q=p*.5+.25*(texture2D(t,u-g*.5).rgb+texture2D(t,u+g*.5).rgb); float l=lm(q); return l<mi||l>ma?p:q; }
      void main(){ vec3 c=suav(u)+texture2D(b1,u).rgb*.22+texture2D(b2,u).rgb*.3; float v=length((u-.5)*vec2(1.,.82)); c*=ex*(1.-.55*smoothstep(.32,.86,v)); c=ac(c); c=pow(c,vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.32); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.1); float g=fract(sin(dot(gl_FragCoord.xy+ti,vec2(12.9898,78.233)))*43758.5453); gl_FragColor=vec4(c+(g-.5)*gr,1.); }`, { t: { value: null }, b1: { value: null }, b2: { value: null }, ex: { value: o.exposicion ?? 1 }, gr: { value: .022 }, ti: { value: 0 }, fx: { value: 0 }, px: { value: new THREE.Vector2() } });
  }
  mide(w, h, muestras) { this.mF.uniforms.fx.value = muestras ? 0 : 1; this.mF.uniforms.px.value.set(1 / w, 1 / h); this.rt?.dispose(); this.a?.forEach(x => x.dispose()); const H = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; this.rt = new THREE.WebGLRenderTarget(w, h, { ...H, samples: muestras, depthBuffer: true }); this.a = [4, 4, 16, 16].map(k => new THREE.WebGLRenderTarget(Math.max(2, w / k | 0), Math.max(2, h / k | 0), { ...H, depthBuffer: false })); }
  _p(m, d) { this.q.material = m; this.r.setRenderTarget(d); this.r.render(this.e, this.c); }
  pinta(escena, cam, dest = null) {
    const { r, rt, a, mB, mF } = this; r.setRenderTarget(rt); r.clear(); r.render(escena, cam); const B = (t, d, k) => { mB.uniforms.t.value = t.texture; mB.uniforms.p.value.set(1 / t.width, 1 / t.height); mB.uniforms.k.value = k; this._p(mB, d); };
    B(rt, a[0], 1.15); B(a[0], a[1], 0); B(a[1], a[2], 0); B(a[2], a[3], 0); mF.uniforms.t.value = rt.texture; mF.uniforms.b1.value = a[1].texture; mF.uniforms.b2.value = a[3].texture; mF.uniforms.ti.value = (mF.uniforms.ti.value + 1.7) % 97; this._p(mF, dest);
  }
}

/* ---------- cámara: girar, acercar y correr; con ratón, dedos y teclado ---------- */
export class Camara {
  constructor(el, cam, o) {
    Object.assign(this, { el, cam, m: { x: 0, y: 0, z: 0, d: 1000, az: 0, el: .4 }, lim: { d: [60, 4000], el: [.04, 1.45], r: 1100 }, suelo: () => 0, toque: null, trazo: null, dibuja: () => false, usada: false }, o); this.v = { ...this.m }; this.p = new Map(); this.fly = null;
    el.addEventListener("contextmenu", e => e.preventDefault());
    el.addEventListener("pointerdown", e => { el.setPointerCapture(e.pointerId); this.p.set(e.pointerId, { x: e.clientX, y: e.clientY, b: e.button }); this.mov = 0; this.fly = null; if (this.p.size === 1) { this.modo = this.dibuja() && e.button === 0 ? "trazo" : e.button === 0 && !e.shiftKey ? "gira" : "corre"; if (this.modo === "trazo") this.trazo?.(e, 0); } else { if (this.modo === "trazo") this.trazo?.(e, -1); this.modo = "dos"; } this.usada = true; });
    el.addEventListener("pointermove", e => {
      const q = this.p.get(e.pointerId); if (!q) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; this.mov += Math.abs(dx) + Math.abs(dy);
      if (this.modo === "trazo") this.trazo?.(e, 1); else if (this.modo === "gira") this.gira(dx, dy); else if (this.modo === "corre") this.corre(dx, dy);
      else if (this.p.size === 2) { const [a, b] = [...this.p.values()], d0 = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2; q.x = e.clientX; q.y = e.clientY; const d1 = Math.hypot(a.x - b.x, a.y - b.y); this.acerca(d0 / Math.max(d1, 1)); this.corre((a.x + b.x) / 2 - cx, (a.y + b.y) / 2 - cy); }
      q.x = e.clientX; q.y = e.clientY;
    });
    const fin = e => { const q = this.p.get(e.pointerId); this.p.delete(e.pointerId); if (!q) return; if (this.modo === "trazo") { this.trazo?.(e, 2); this.modo = ""; } else if (this.modo === "gira" && this.mov < 7 && e.type === "pointerup") this.toque?.(e); if (!this.p.size) this.modo = ""; };
    el.addEventListener("pointerup", fin); el.addEventListener("pointercancel", fin);
    el.addEventListener("wheel", e => { e.preventDefault(); this.usada = true; this.fly = null; this.acerca(Math.exp(clamp(e.deltaY, -120, 120) * .0013)); }, { passive: false });
  }
  gira(dx, dy) { this.m.az -= dx * .0048; this.m.el = clamp(this.m.el + dy * .0042, ...this.lim.el); }
  acerca(k) { this.m.d = clamp(this.m.d * k, ...this.lim.d); }
  corre(dx, dy) { const k = this.m.d * .0011, s = Math.sin(this.m.az), c = Math.cos(this.m.az); this.m.x += (-dx * c - dy * s) * k; this.m.z += (dx * s - dy * c) * k; const r = Math.hypot(this.m.x, this.m.z); if (r > this.lim.r) { this.m.x *= this.lim.r / r; this.m.z *= this.lim.r / r; } }
  tecla(e) { const k = e.key, D = { ArrowLeft: [26, 0], ArrowRight: [-26, 0], ArrowUp: [0, 18], ArrowDown: [0, -18] }[k]; if (D) { this.fly = null; e.shiftKey ? this.corre(D[0], D[1]) : this.gira(...D); return true; } if (k === "+" || k === "=") { this.acerca(.88); return true; } if (k === "-") { this.acerca(1.14); return true; } return false; }
  vuela(a, s = 4) { const de = { ...this.m }; let da = (a.az ?? de.az) - de.az; da -= Math.round(da / 6.2831853) * 6.2831853; this.fly = { de, a: { ...de, ...a, az: de.az + da }, t: 0, s }; }
  pon(a) { Object.assign(this.m, a); Object.assign(this.v, this.m); this.fly = null; }
  paso(dt) {
    if (this.fly) { const f = this.fly; f.t += dt / f.s; const k = f.t >= 1 ? 1 : f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2; for (const c in f.a) this.m[c] = c === "d" ? Math.exp(mix(Math.log(f.de.d), Math.log(f.a.d), k)) : mix(f.de[c], f.a[c], k); if (f.t >= 1) this.fly = null; }
    const k = 1 - Math.exp(-dt * 9); for (const c in this.m) this.v[c] += (this.m[c] - this.v[c]) * k;
    const v = this.v, ce = Math.cos(v.el), px = v.x + v.d * ce * Math.sin(v.az), pz = v.z + v.d * ce * Math.cos(v.az), y0 = v.y + this.suelo(v.x, v.z); let py = y0 + v.d * Math.sin(v.el); py = Math.max(py, this.suelo(px, pz) + 6); this.cam.position.set(px, py, pz); this.cam.lookAt(v.x, y0, v.z);
  }
}

/* ---------- ritmo: baja la calidad sola cuando el equipo no alcanza ---------- */
export class Ritmo { constructor(baja, sube) { this.baja = baja; this.n = 0; this.s = 0; this.fps = 60; this.malos = 0; } mide(ms) { if (ms > 250 || ms <= 0) return; this.s += ms; if (++this.n < 45) return; this.fps = 1000 / (this.s / this.n); this.n = this.s = 0; if (this.fps < 42) { if (++this.malos > 1) { this.malos = 0; this.baja(); } } else this.malos = 0; } }
