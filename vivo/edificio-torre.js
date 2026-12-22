// edificio-torre.js — el edificio de muestra: 10 pisos, 82 unidades. Diseño propio y genérico, hecho por reglas; no es ningún proyecto real.
// Marco propio: X = a lo largo (azimut 26,6°), Y = arriba, Z = hacia el oriente (azimut 116,6°). Los balcones ondulan distinto en cada piso.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, mulb, arbol } from './edificio-ciudad.js?v=2';

export const AZ = 26.6, B = 3.2, FACH = 8.9, LADO = 11.4, PB = 5.2, EP = 4.5, ALTO = 4.2, NP = 9, BANDA = .3;
export const nivel = k => PB + EP * k;                                        // piso terminado de la planta k (0 = piso 2)
const TAU = Math.PI * 2, AR = new THREE.Vector3(0, 1, 0);
export const torreAMundo = (s, t) => { const a = AZ * Math.PI / 180; return [s * Math.sin(a) + t * Math.cos(a), s * Math.cos(a) - t * Math.sin(a)]; };   // -> [este, norte]

// contorno de la losa de la planta k: rectángulo redondeado con una onda suave
const NPT = 200;
export const contorno = (() => { const memo = {}; return k => memo[k] || (memo[k] = (() => {
  const hx = LADO + 1.2, hz = FACH + 1.55, r = 4.2, seg = [[hx - r, hz, -(hx - r), hz], null, [-hx, hz - r, -hx, -(hz - r)], null, [-(hx - r), -hz, hx - r, -hz], null, [hx, -(hz - r), hx, hz - r], null], cen = [[-(hx - r), hz - r, Math.PI / 2], [-(hx - r), -(hz - r), Math.PI], [hx - r, -(hz - r), Math.PI * 1.5], [hx - r, hz - r, 0]];
  const la = 2 * (hx - r), lb = 2 * (hz - r), lc = Math.PI / 2 * r, per = 2 * la + 2 * lb + 4 * lc, o = [];
  for (let i = 0; i < NPT; i++) {
    let d = i / NPT * per, p, n; const ls = [la, lc, lb, lc, la, lc, lb, lc];
    for (let q = 0; q < 8; q++) { if (d > ls[q]) { d -= ls[q]; continue; }
      if (seg[q]) { const [a, b, c, e] = seg[q], f = d / ls[q]; p = [a + (c - a) * f, b + (e - b) * f]; n = [[0, 1], [-1, 0], [0, -1], [1, 0]][q / 2]; }
      else { const c = cen[(q - 1) / 2], a = c[2] + d / r; p = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; n = [Math.cos(a), Math.sin(a)]; } break; }
    const f = i / NPT * TAU, w = k >= NP ? .12 : .36 * Math.sin(f * 5 + k * .66) + .16 * Math.sin(f * 9 - k * .9);
    o.push([p[0] + n[0] * w, p[1] + n[1] * w]);
  }
  return o;
})()); })();
export const tBorde = (k, s, lado) => { const c = contorno(k); let m = FACH + 1; for (let i = 0; i < NPT; i++) { const a = c[i], b = c[(i + 1) % NPT]; if ((a[0] > s) !== (b[0] > s)) { const t = a[1] + (b[1] - a[1]) * (s - a[0]) / (b[0] - a[0]); if (t * lado > 0) m = Math.abs(t); } } return m; };

// ---------- unidades ----------
export const TIPOS = { A: { b: 1, n: ['Apartaestudio', 'Studio'] }, C: { b: 2, n: ['Una alcoba, esquinero', 'One bedroom, corner'] }, D: { b: 3, n: ['Dos alcobas', 'Two bedrooms'] } };
export function unidades() {
  const L = [], R = mulb(2026);
  for (let k = 0; k < NP; k++) for (const lado of [1, -1]) {
    const gr = k < 7 ? [[0, 2, 'C'], [2, 1, 'A'], [3, 1, 'A'], [4, 1, 'A'], [5, 2, 'C']] : [[0, 2, 'C'], [2, 3, 'D'], [5, 2, 'C']];
    gr.forEach(([b0, n, tipo], i) => {
      const s0 = -3.5 * B + b0 * B, s1 = s0 + n * B, num = i + 1 + (lado > 0 ? 0 : 5), ct = contorno(k); let ab = 0;
      for (let s = s0; s < s1 - .01; s += .1) ab += (tBorde(k, s + .05, lado) - FACH - .15) * .1;                 // balcón: el área de la curva real
      if (tipo === 'C') ab += 5.2;
      const planta = n * B * 8, mz = n * B * 3.2, area = Math.round(planta + mz), r = R(), alto = k / (NP - 1), est = r < .34 + alto * .08 ? 'vendida' : r < .5 + alto * .05 ? 'separada' : 'libre';
      const precio = Math.round((area * (6.9 + alto * 1.5 + (lado > 0 ? .35 : 0)) + ab * 2.4) / 5) * 5;                                          // ficticio, en millones
      L.push({ i: L.length, id: `${k + 2}${String(num).padStart(2, '0')}`, piso: k + 2, k, lado, b0, n, tipo, s0, s1, sc: (s0 + s1) / 2, planta: Math.round(planta), mz: area - Math.round(planta), area, balcon: Math.round(ab * 10) / 10, estado: est, precio, az: (AZ + (lado > 0 ? 90 : 270)) % 360, extremo: tipo === 'C' ? (b0 === 0 ? -1 : 1) : 0 });
    });
  }
  return L;
}
const unidadEn = (L, k, s, t) => { const lado = t >= 0 ? 1 : -1; return L.find(u => u.k === k && u.lado === lado && s >= u.s0 - (u.b0 === 0 ? 9 : 0) && s < u.s1 + (u.b0 + u.n === 7 ? 9 : 0)); };

// ---------- materiales ----------
const RUIDO = `float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }`;
const conMundo = (m, cod, clave, extra = '') => { m.onBeforeCompile = s => { s.uniforms.uSol = U.sol; s.uniforms.uNoche = U.noche;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying vec3 vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; varying vec3 vON; uniform vec3 uSol; uniform float uNoche; ${RUIDO}`).replace('#include <map_fragment>', cod).replace('#include <emissivemap_fragment>', extra); }; m.customProgramCacheKey = () => 't_' + clave; return m; };

function matVidrio(uInt) {                                                      // ventanal con el interior detrás: la imagen del apartaestudio se proyecta en profundidad
  const m = new THREE.MeshStandardMaterial({ roughness: .05, metalness: 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSol: U.sol, uNoche: U.noche, uInt });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aV; attribute vec4 aTin; flat varying vec4 vV; flat varying vec4 vTi; varying vec2 vU; varying vec3 vWP; varying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvV = aV; vTi = aTin; vU = uv; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
flat varying vec4 vV; flat varying vec4 vTi; varying vec2 vU; varying vec3 vWP; varying vec3 vWN; uniform vec3 uSol; uniform float uNoche; uniform sampler2D uInt; ${RUIDO} vec3 gEm;`)
      .replace('#include <map_fragment>', `
 vec3 N0 = normalize(vWN), T0 = normalize(cross(vec3(0, 1, 0), N0)), V0 = normalize(cameraPosition - vWP); vec3 d = vec3(-dot(V0, T0), -V0.y, max(dot(V0, N0), .06)); float W = vV.x, sem = vV.y, HA = 4.2;
 vec2 p = vU; float pf = 4.4; vec2 tl = (step(0., d.xy) * vec2(W, HA) - p) / (abs(d.xy) + 1e-4) * sign(d.xy + 1e-6); float tz = pf / d.z, tx = abs(tl.x), ty = abs(tl.y), t = min(min(tx, ty), tz); bool fon = tz <= tx && tz <= ty; vec3 hp = vec3(p + d.xy * t, d.z * t);
 float bahia = floor(hp.x / 3.2), gira = step(.5, fract(sem * 7.1 + bahia * .5)); vec2 ui = vec2(fract(hp.x / 3.2), hp.y / HA); ui.x = mix(ui.x, 1. - ui.x, gira); ui = clamp(ui, .015, .985);
 vec3 inn; if (fon) inn = textureLod(uInt, ui, clamp(log2(length(fwidth(p)) * 180.), 0., 6.)).rgb; else if (ty < tx) inn = d.y > 0. ? vec3(.05, .049, .047) * (1. - .08 * hp.z) : vec3(.24, .16, .1) * (.8 + .3 * vn(vec2(hp.x * 8., hp.z * .7))); else inn = (d.x > 0.) == (gira < .5) ? vec3(.36, .35, .335) : vec3(.07, .068, .066);
 float cae = mix(.34, 1., exp(-hp.z * .33)); float q = h1(vec2(sem * 31., 3.)), bx = fract(p.x / 3.2), an = .06 + .2 * h1(vec2(sem, 9.)); float cor = step(min(bx, 1. - bx), an) * step(.35, q); vec3 tela = mix(vec3(.66, .64, .6), vec3(.07, .2, .14), step(.5, h1(vec2(sem * 23., 7.)))) * (.74 + .26 * sin(p.x * 46.));
 vec3 dentro = mix(inn * cae * .62, tela * .5, cor * .94); float on = uNoche * step(h1(vec2(sem * 17., 5.)), .72);
 gEm = (inn * (.35 + .65 * cae) * vec3(1.15, .84, .56) * 1.5 * (1. - cor) + tela * vec3(1., .74, .48) * .62 * cor) * on;
 diffuseColor.rgb = mix(dentro, vTi.rgb * .9, vTi.a); gEm = mix(gEm, vTi.rgb * (.1 + .5 * uNoche), vTi.a);`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = vec3(.13, .135, .14);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm;');
  };
  m.customProgramCacheKey = () => 't_vidrio'; return m;
}
function matBaranda() {
  const m = new THREE.MeshStandardMaterial({ roughness: .06, transparent: true, side: THREE.DoubleSide, depthWrite: false });
  m.onBeforeCompile = s => { s.uniforms.uNoche = U.noche; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aTin; varying vec4 vTi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTi = aTin;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vTi; uniform float uNoche;').replace('#include <map_fragment>', 'diffuseColor = vec4(mix(vec3(.5, .56, .56), vTi.rgb, step(.2, vTi.a)), max(vTi.a, .13));').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += vTi.rgb * step(.2, vTi.a) * (.12 + .4 * uNoche);'); };
  m.customProgramCacheKey = () => 't_baranda'; return m;
}

// ---------- geometría ----------
const sweep = (c, per, A, y, cerrado = true) => {                                // perfil [afuera, alto] recorrido por el contorno
  const n = c.length; for (let i = 0; i < n; i++) { const a = c[i], b = c[(i + 1) % n]; const nn = q => { const p0 = c[(q + n - 1) % n], p1 = c[(q + 1) % n], dx = p1[0] - p0[0], dz = p1[1] - p0[1], l = Math.hypot(dx, dz); return [dz / l * -1, dx / l]; };
    let na = nn(i), nb = nn((i + 1) % n); if (na[0] * a[0] + na[1] * a[1] < 0) { na = [-na[0], -na[1]]; nb = [-nb[0], -nb[1]]; } else if (nb[0] * b[0] + nb[1] * b[1] < 0) nb = [-nb[0], -nb[1]];
    for (let j = 0; j < per.length - 1; j++) { const [o0, h0] = per[j], [o1, h1] = per[j + 1], P = (q, m, o, h) => [q[0] + m[0] * o, y + h, q[1] + m[1] * o], pn = [h1 - h0, -(o1 - o0)], l = Math.hypot(...pn) || 1, N = m => [m[0] * pn[0] / l, pn[1] / l, m[1] * pn[0] / l], v = [P(a, na, o0, h0), P(b, nb, o0, h0), P(b, nb, o1, h1), P(a, na, o1, h1)], w = [N(na), N(nb), N(nb), N(na)];
      for (const q of [0, 2, 1, 0, 3, 2]) { A.p.push(...v[q]); A.n.push(...w[q]); } } }
};
const geo = A => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3)); for (const [k, n] of [['uv', 2], ['aV', 4], ['aTin', 4]]) if (A[k]) g.setAttribute(k, new THREE.Float32BufferAttribute(A[k], n)); return g; };
const tapa = (c, y, arriba, A) => { const v = c.map(p => new THREE.Vector2(p[0], p[1])); for (const f of THREE.ShapeUtils.triangulateShape(v, [])) { let [a, b, d] = f.map(i => v[i]); const cr = (b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x); if ((cr > 0) === arriba) [b, d] = [d, b]; for (const q of [a, b, d]) { A.p.push(q.x, y, q.y); A.n.push(0, arriba ? 1 : -1, 0); } } };

export function construirTorre({ scene, L, texH, movil, lote, textura }) {
  const g = new THREE.Group(); g.rotation.y = Math.PI / 2 - AZ * Math.PI / 180; scene.add(g);
  const add = (geom, mat, s = true, r = true) => { const o = new THREE.Mesh(geom, mat); o.castShadow = s; o.receiveShadow = r; g.add(o); return o; }, R = mulb(7);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const cajas = (lista, mat, s = true, geom = new THREE.BoxGeometry(1, 1, 1)) => { const o = new THREE.InstancedMesh(geom, mat, lista.length); lista.forEach((c, i) => o.setMatrixAt(i, m4.compose(V(c[0], c[1], c[2]), q4.setFromAxisAngle(AR, c[6] || 0), V(c[3], c[4], c[5])))); o.castShadow = s; o.receiveShadow = true; o.frustumCulled = false; g.add(o); return o; };
  const mBlanco = conMundo(new THREE.MeshStandardMaterial({ roughness: .62 }), 'float ad = min(max(abs(vO.x) - 11.4, abs(vO.z) - 8.9), 2.); diffuseColor.rgb = vec3(.84, .83, .8) * (.94 + .09 * vn(vO.xz * .8 + vO.y) + .03 * vn(vec2(vO.x + vO.z, vO.y * 6.) * 3.)) * mix(1., mix(.5, .85, smoothstep(0., 1.6, ad)), step(vON.y, -.5));', 'blanco');
  const mPiso = conMundo(new THREE.MeshStandardMaterial({ roughness: .55 }), 'vec2 q = vO.xz / vec2(1.2, .6); vec2 f = abs(fract(q) - .5), w = fwidth(q); float j = max(smoothstep(.5 - .006 - w.x, .5, f.x), smoothstep(.5 - .012 - w.y, .5, f.y)); diffuseColor.rgb = vec3(.43, .425, .41) * (.9 + .2 * vn(vO.xz * 3.) * vn(vO.xz * .9)) * (1. - .4 * j * step(w.x, .5)) * (vO.y > 45. ? 1. : mix(.5, 1., smoothstep(0., 1.5, max(abs(vO.x) - 11.4, abs(vO.z) - 8.9))));', 'piso');
  const mConc = conMundo(new THREE.MeshStandardMaterial({ roughness: .8 }), 'vec2 q = vec2(vO.z, vO.y - .2); vec2 f = abs(fract(q / vec2(1.43, 1.5)) - .5), w = fwidth(q) / 1.4; float j = max(smoothstep(.494 - w.x, .5, f.x), smoothstep(.494 - w.y, .5, f.y)); diffuseColor.rgb = vec3(.52, .515, .5) * (.8 + .25 * vn(q * 1.3) + .12 * vn(q * 6.)) * (1. - .35 * j);', 'conc');
  const mNegro = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .38, metalness: .6 }), mGris = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: .6, metalness: .35 });

  // losas con borde redondeado
  const Lo = { p: [], n: [] }, Ci = { p: [], n: [] }, Pi = { p: [], n: [] }, per = [[-.4, -BANDA], [-.1, -BANDA], [-.02, -BANDA + .07], [0, -BANDA + .16], [0, .02], [-.03, .09], [-.1, .12], [-.22, .12], [-.22, 0]];
  for (let k = 0; k <= NP; k++) { const c = contorno(k), y = nivel(k); sweep(c, per, Lo, y); const en = c.map(p => { const l = Math.hypot(...p); return [p[0] * (1 - .3 / l), p[1] * (1 - .3 / l)]; }); tapa(en, y - BANDA, false, Ci); tapa(en, y, true, Pi); }
  add(geo(Lo), mBlanco); add(geo(Ci), mBlanco); add(geo(Pi), mPiso);
  // muros de los extremos, antepechos y núcleo
  const mu = []; for (let k = 0; k < NP; k++) for (const e of [1, -1]) for (const t of [1, -1]) { mu.push([e * 11.3, nivel(k) + 2.1, t * 3.05, .2, 4.2, 4.3]); mu.push([e * 11.28, nivel(k) + 2.1, t * 8.8, .22, 4.2, .2]); }
  const bx = new THREE.BoxGeometry(1, 1, 1), mk = (c) => { const q = bx.clone(); q.scale(c[3], c[4], c[5]); q.translate(c[0], c[1], c[2]); return q; }; add(mergeGeometries(mu.map(mk)), mBlanco);
  const al = []; for (let k = 0; k < NP; k++) for (const e of [1, -1]) for (const t of [1, -1]) for (let j = 0; j < 10; j++) al.push([e * 11.48, nivel(k) + 2.05, t * (1.12 + j * .43), .22, 4.1, .07]);
  // ventanales: un paño por unidad, más los vidrios de las esquinas y el corredor
  const Vi = { p: [], n: [], uv: [], aV: [], aTin: [] }, rangoV = [], pano = (a, b, y, n, W, sem) => { const N = [n[0], 0, n[1]], P = [[a[0], y, a[1]], [b[0], y, b[1]], [b[0], y + ALTO, b[1]], [a[0], y + ALTO, a[1]]], uv = [[0, 0], [W, 0], [W, ALTO], [0, ALTO]]; for (const q of [0, 1, 2, 0, 2, 3]) { Vi.p.push(...P[q]); Vi.n.push(...N); Vi.uv.push(...uv[q]); Vi.aV.push(W, sem, 0, 0); Vi.aTin.push(0, 0, 0, 0); } };
  for (const u of L) { const i0 = Vi.p.length / 3, y = nivel(u.k), z = FACH * u.lado, W = u.s1 - u.s0, sem = R(); if (u.lado > 0) pano([u.s0, z], [u.s1, z], y, [0, 1], W, sem); else pano([u.s1, z], [u.s0, z], y, [0, -1], W, sem);
    if (u.extremo) { const x = u.extremo * 11.38, a = [x, 5.2 * u.lado], b = [x, 8.7 * u.lado]; (u.extremo * u.lado > 0) ? pano(b, a, y, [u.extremo, 0], 3.5, sem) : pano(a, b, y, [u.extremo, 0], 3.5, sem); } rangoV.push([i0, Vi.p.length / 3]); }
  for (let k = 0; k < NP; k++) for (const e of [1, -1]) (e > 0) ? pano([11.36, .9], [11.36, -.9], nivel(k), [1, 0], 1.8, .3) : pano([-11.36, -.9], [-11.36, .9], nivel(k), [-1, 0], 1.8, .3);
  const uInt = { value: null }; { const c = document.createElement('canvas'); c.width = c.height = 4; const x = c.getContext('2d'); x.fillStyle = '#8b7c6c'; x.fillRect(0, 0, 4, 4); uInt.value = new THREE.CanvasTexture(c); uInt.value.colorSpace = THREE.SRGBColorSpace; }
  const gV = geo(Vi), ventanal = add(gV, matVidrio(uInt), true, true);
  // perfiles de aluminio negro y divisiones entre balcones
  const pe = [], di = [], mesita = [], silla = [];
  for (const u of L) { const y = nivel(u.k), z = (FACH + .03) * u.lado; for (let b = 0; b < u.n; b++) { const s = u.s0 + b * B; for (const f of [0, 1.066, 2.133]) pe.push([s + f + (f ? 0 : .04), y + 2.1, z, .055, 4.2, .1, 0, u.i]); pe.push([s + B / 2, y + 2.36, z, B, .06, .1, 0, u.i], [s + B / 2, y + .04, z, B, .08, .1, 0, u.i], [s + B / 2, y + 4.16, z, B, .08, .1, 0, u.i]); } pe.push([u.s1 - .04, y + 2.1, z, .055, 4.2, .1, 0, u.i]);
    if (u.extremo) for (const f of [5.2, 6.95]) pe.push([u.extremo * 11.42, y + 2.1, f * u.lado, .1, 4.2, .055, 0, u.i]);
    if (u.b0) { const tb = tBorde(u.k, u.s0, u.lado) - .22, w = tb - FACH; di.push([u.s0, y + 2.1, (FACH + w / 2) * u.lado, .07, 4.2, w]); }
    const sc = u.sc + (u.n > 1 ? .6 : .35), tz = FACH + (tBorde(u.k, sc, u.lado) - FACH) * .5; if (R() < .8) { mesita.push([sc, y + .25, tz * u.lado, .42, .5, .42]); silla.push([sc - .95, y, tz * u.lado, 1, 1, 1, (R() - .5) * .5 + (u.lado > 0 ? 0 : Math.PI)]); } }
  cajas(al, mBlanco); cajas(pe, mNegro); cajas(di, mBlanco); cajas(mesita, mNegro, true, mergeGeometries([new THREE.CylinderGeometry(.5, .5, .05, 28).translate(0, .475, 0), new THREE.CylinderGeometry(.045, .045, .95, 10), new THREE.CylinderGeometry(.34, .34, .03, 24).translate(0, -.485, 0)])); { const c = (x, y, z, a, b, d, rx = 0) => { const q = new THREE.BoxGeometry(a, b, d, 1, 1, 1); q.rotateX(rx); q.translate(x, y, z); return q; }, coj = mergeGeometries([c(0, .4, .02, .58, .13, .6, -.06), c(0, .68, -.3, .58, .5, .12, -.24)]), pat = mergeGeometries([c(-.32, .2, .3, .03, .4, .03), c(.32, .2, .3, .03, .4, .03), c(-.32, .3, -.3, .03, .6, .03), c(.32, .3, -.3, .03, .6, .03), c(-.32, .58, 0, .05, .03, .66), c(.32, .58, 0, .05, .03, .66), c(-.32, .49, .3, .03, .2, .03), c(.32, .49, .3, .03, .2, .03), c(0, .31, .3, .64, .03, .03), c(0, .31, -.28, .64, .03, .03)]);
    cajas(silla, new THREE.MeshStandardMaterial({ color: 0xb9b6b0, roughness: .95 }), true, coj); cajas(silla, mNegro, true, pat); }
  // barandas de vidrio teñibles por unidad y pasamanos
  const Ba = { p: [], n: [], aTin: [] }, Pa = { p: [], n: [] }, rangoB = L.map(() => []);
  for (let k = 0; k < NP; k++) { const c = contorno(k), y = nivel(k), en = c.map(p => { const l = Math.hypot(...p); return [p[0] * (1 - .14 / l), p[1] * (1 - .14 / l)]; });
    for (let i = 0; i < NPT; i++) { const a = en[i], b = en[(i + 1) % NPT], u = unidadEn(L, k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l], sg = n[0] * a[0] + n[2] * a[1] < 0 ? -1 : 1, N = [n[0] * sg, 0, n[2] * sg], P = [[a[0], y + .12, a[1]], [b[0], y + .12, b[1]], [b[0], y + 1.1, b[1]], [a[0], y + 1.1, a[1]]]; rangoB[u.i].push(Ba.p.length / 3); for (const q of [0, 2, 1, 0, 3, 2]) { Ba.p.push(...P[q]); Ba.n.push(...N); Ba.aTin.push(0, 0, 0, 0); } }
    sweep(en, [[-.025, 1.09], [.025, 1.09], [.025, 1.13], [-.025, 1.13], [-.025, 1.09]], Pa, y); }
  const gB = geo(Ba), baranda = add(gB, matBaranda(), false, false); baranda.renderOrder = 3; add(geo(Pa), mNegro);
  // plantas en algunos balcones: materas y follaje
  const mat = [], pl = []; for (const u of L) if (R() < .72) { const s = u.s0 + .55 + R() * .5, t = (tBorde(u.k, s, u.lado) - .62) * u.lado, y = nivel(u.k); mat.push([s, y + .22, t, .9, .44, .36]); for (let q = 0; q < 3; q++) pl.push([(s - .3 + q * .3) * 10, -t * 10, 2.6 + R() * 1.2, 5 + R() * 3.5, 92, 112, 70, y + .3]); }
  cajas(mat, mGris);

  // primer piso: columnas, vestíbulo de vidrio y marquesina
  const col = []; for (const s of [-9.6, -4.8, 0, 4.8, 9.6]) for (const t of [-7.6, 7.6]) if (!(s === 0 && t > 0)) col.push([s, PB / 2 - .15, t, .62, PB - .3, .62]); cajas(col, mBlanco, true, new THREE.CylinderGeometry(.5, .5, 1, 28));
  const Vb = { p: [], n: [], uv: [], aV: [], aTin: [] }; { const w0 = Vi.p; Vi.p = []; const g0 = ['n', 'uv', 'aV', 'aTin'].map(k => Vi[k]); ['n', 'uv', 'aV', 'aTin'].forEach(k => { Vi[k] = []; }); pano([-9, 6.2], [9, 6.2], .35, [0, 1], 18, .9); pano([9, -6.2], [-9, -6.2], .35, [0, -1], 18, .8); pano([9, 6.2], [9, -6.2], .35, [1, 0], 12.4, .7); pano([-9, -6.2], [-9, 6.2], .35, [-1, 0], 12.4, .6); Object.assign(Vb, { p: Vi.p, n: Vi.n, uv: Vi.uv, aV: Vi.aV, aTin: Vi.aTin }); Vi.p = w0; ['n', 'uv', 'aV', 'aTin'].forEach((k, i) => { Vi[k] = g0[i]; }); }
  add(geo(Vb), ventanal.material); const pv = []; for (let s = -9; s <= 9.01; s += 1.5) for (const t of [-6.23, 6.23]) pv.push([s, 2.5, t, .06, 4.6, .1]); for (let t = -6.2; t <= 6.21; t += 1.55) for (const s of [-9.03, 9.03]) pv.push([s, 2.5, t, .1, 4.6, .06]); for (const t of [-6.2, 6.2]) pv.push([0, .25, t, 18.1, .2, .2], [0, 4.72, t, 18.1, .35, .25]); for (const s of [-9, 9]) pv.push([s, .25, 0, .2, .2, 12.5], [s, 4.72, 0, .25, .35, 12.5]); pv.push([0, 3.05, 9.4, 7.2, .16, 6.6], [-3.2, 1.5, 12.3, .12, 3, .12], [3.2, 1.5, 12.3, .12, 3, .12]); cajas(pv, mNegro);
  const luzPB = new THREE.PointLight(0xffc98a, 0, 26, 2); luzPB.position.set(0, 3.4, 8.2); g.add(luzPB);
  // cubierta: terraza, baranda, pérgola de acero, cuarto técnico, paneles y jardineras
  const yc = nivel(NP), ct = contorno(NP).map(p => { const l = Math.hypot(...p); return [p[0] * (1 - .3 / l), p[1] * (1 - .3 / l)]; }), Br = { p: [], n: [], aTin: [] }; for (let i = 0; i < NPT; i++) { const a = ct[i], b = ct[(i + 1) % NPT], l = Math.hypot(...a), P = [[a[0], yc + .1, a[1]], [b[0], yc + .1, b[1]], [b[0], yc + 1.1, b[1]], [a[0], yc + 1.1, a[1]]]; for (const q of [0, 2, 1, 0, 3, 2]) { Br.p.push(...P[q]); Br.n.push(a[0] / l, 0, a[1] / l); Br.aTin.push(0, 0, 0, 0); } } const bT = add(geo(Br), baranda.material, false, false); bT.renderOrder = 3; const Pc = { p: [], n: [] }; sweep(ct, [[-.025, 1.09], [.025, 1.09], [.025, 1.13], [-.025, 1.13], [-.025, 1.09]], Pc, yc); add(geo(Pc), mNegro);
  const te = [[0, yc + 1.5, 0, 6.4, 3, 4.6], [0, yc + 3.08, 0, 6.8, .16, 5]], pg = []; cajas(te, mGris); for (const s of [5.4, 10.2]) for (const t of [-5.4, -.6, 4.2]) pg.push([s, yc + 1.35, t, .14, 2.7, .14]); for (const s of [5.4, 10.2]) pg.push([s, yc + 2.75, -.6, .16, .2, 10]); for (let t = -5.4; t <= 4.3; t += .4) pg.push([7.8, yc + 2.9, t, 5.2, .1, .05]); cajas(pg, mBlanco);
  const so = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) so.push([-9.4 + i * 1.75, yc + .7, -4.6 + j * 2.6, 1.65, .05, 1.1]); const pan = new THREE.InstancedMesh(bx, new THREE.MeshStandardMaterial({ color: 0x0c1524, roughness: .18, metalness: .4 }), so.length); so.forEach((c, i) => pan.setMatrixAt(i, m4.compose(V(c[0], c[1], c[2]), q4.setFromAxisAngle(V(1, 0, 0), .17), V(c[3], c[4], c[5])))); pan.castShadow = true; g.add(pan);
  const jr = []; for (let i = 0; i < 9; i++) { const s = -10 + i * 2.5; jr.push([s, yc + .25, 8.4, 2, .5, .6], [s, yc + .25, -8.4, 2, .5, .6]); for (const t of [8.4, -8.4]) for (let q = 0; q < 4; q++) pl.push([(s - .75 + q * .5) * 10, -t * 10, 4 + R() * 2, 9 + R() * 7, 88, 112, 62, yc + .4]); } cajas(jr, mGris); const so2 = []; for (const t of [-3.6, 2.4]) so2.push([7.8, yc + .22, t, 2.6, .44, .9], [7.8, yc + .6, t + .5, 2.6, .5, .16]); cajas(so2, new THREE.MeshStandardMaterial({ color: 0x9a968f, roughness: .95 }));

  // lote: placa, jardín, setos y árboles propios
  const P2 = lote, aT = (x, y) => { const a = AZ * Math.PI / 180; return [x * Math.sin(a) + y * Math.cos(a), x * Math.cos(a) - y * Math.sin(a)]; }, lt = []; for (let i = 0; i < P2.length; i += 2) lt.push(aT(P2[i] / 10, P2[i + 1] / 10)); const enc = lt.map(([s, t]) => [s * .985, t * .985]), Su = { p: [], n: [] }; tapa(enc, .1, true, Su); const Bd = { p: [], n: [] }; sweep(enc.flatMap((p, i) => { const q = enc[(i + 1) % enc.length]; return Array.from({ length: 12 }, (_, j) => [p[0] + (q[0] - p[0]) * j / 12, p[1] + (q[1] - p[1]) * j / 12]); }), [[0, -.6], [0, .1]], Bd, 0);
  const mLote = conMundo(new THREE.MeshStandardMaterial({ roughness: .9 }), `
 vec2 q = vO.xz; float cam = step(abs(q.x), 3.6) * step(5., q.y), ane = step(abs(q.x), 10.6) * step(abs(q.y), 8.4), an2 = step(abs(q.x), 12.4) * step(abs(q.y), 10.4); float duro = max(max(cam, ane), an2);
 vec2 u = q / vec2(.9, .45); u.x += .5 * step(1., mod(floor(u.y), 2.)); vec2 f = abs(fract(u) - .5), w = fwidth(u); float j = max(smoothstep(.49 - w.x, .5, f.x), smoothstep(.48 - w.y, .5, f.y)) * step(w.y, .8);
 vec3 pl = vec3(.4, .39, .37) * (.82 + .3 * h1(floor(u))) * (1. - .45 * j) * (.9 + .2 * vn(q * 2.)); vec3 pa = mix(vec3(.07, .11, .03), vec3(.15, .2, .06), vn(q * 5.) * .6 + vn(q * 23.) * .5) * (.8 + .4 * vn(q * .5)); diffuseColor.rgb = mix(pa, pl, duro) * mix(1., .55, ane);`, 'lote'); add(geo(Su), mLote, false); add(geo(Bd), mConc, false);
  const dentro = (s, t) => { let c = false; for (let i = 0, j = enc.length - 1; i < enc.length; j = i++) if ((enc[i][1] > t) !== (enc[j][1] > t) && s < (enc[j][0] - enc[i][0]) * (t - enc[i][1]) / (enc[j][1] - enc[i][1]) + enc[i][0]) c = !c; return c; };
  const arb = []; for (let i = 0; i < enc.length; i++) { const a = enc[i], b = enc[(i + 1) % enc.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let d = .9; d < l - .5; d += .62) { const k = .955, s = (a[0] + (b[0] - a[0]) * d / l) * k, t = (a[1] + (b[1] - a[1]) * d / l) * k; if (Math.abs(s) < 4 && t > 8) continue; pl.push([s * 10, -t * 10, 5.5 + R() * 2, 10 + R() * 5, 84, 108, 56, .05]); } }
  for (const [s, t, r, h] of [[-15, 12.5, 2.6, 7.5], [-14.6, 3.5, 2.2, 6.4], [-15.2, -6, 2.8, 8], [14.6, -12.6, 2.4, 7], [15, -3, 2.1, 6.2], [14.4, 9, 2.6, 7.6], [7.5, 14, 2.1, 6], [-8, 14.4, 2.2, 6.4], [-4.5, -13.8, 2.3, 6.6], [5, -14, 2.5, 7.2]]) if (dentro(s, t)) arb.push([s * 10, -t * 10, r * 10, h * 10, 104, 118, 70, .1]);
  for (let i = 0; i < 46; i++) { const s = (R() - .5) * 32, t = (R() - .5) * 33; if (dentro(s * 1.06, t * 1.06) && (Math.abs(s) > 13 || Math.abs(t) > 11) && !(Math.abs(s) < 4.4 && t > 0)) pl.push([s * 10, -t * 10, 4 + R() * 5, 6 + R() * 8, 96 + R() * 30, 112, 60, .05]); }
  arbol(pl, 7, texH, g, () => 0, true, { grupo: g }); arbol(arb, 8, texH, g, () => 0, movil, { grupo: g });

  // marco rojo de la unidad elegida y cajas invisibles para el clic
  const marco = new THREE.Group(), mr = new THREE.MeshBasicMaterial({ color: 0xE2231A, toneMapped: false }), ba = [0, 1, 2, 3].map(() => { const o = new THREE.Mesh(bx, mr); marco.add(o); return o; }); marco.visible = false; g.add(marco);
  const cajon = L.map(u => { const p = FACH + 1.6, o = new THREE.Mesh(bx, new THREE.MeshBasicMaterial()); o.scale.set(u.s1 - u.s0 + (u.extremo ? 1.4 : 0), EP, p - 1); o.position.set(u.sc + u.extremo * .7, nivel(u.k) + EP / 2 - BANDA, (p + 1) / 2 * u.lado); o.userData.u = u; o.visible = false; g.add(o); return o; });
  g.updateMatrixWorld(true);
  const aTv = gV.attributes.aTin, aTb = gB.attributes.aTin;
  return { g, cajon, uInt, ventanal, luzPB, rangoV,
    tenir(f) { L.forEach(u => { const [r, v, a, al, av] = f(u); for (let i = rangoV[u.i][0]; i < rangoV[u.i][1]; i++) aTv.setXYZW(i, r, v, a, av); for (const j of rangoB[u.i]) for (let i = j; i < j + 6; i++) aTb.setXYZW(i, r, v, a, al); }); aTv.needsUpdate = aTb.needsUpdate = true; },
    enmarcar(u) { marco.visible = !!u; if (!u) return; const w = u.s1 - u.s0, y = nivel(u.k), z = (tBorde(u.k, u.sc, u.lado) + .25) * u.lado, e = .13; [[u.sc, y + 4.2, w, e], [u.sc, y - .3, w, e], [u.s0, y + 1.95, e, 4.6], [u.s1, y + 1.95, e, 4.6]].forEach(([s, h, a, b], i) => { ba[i].position.set(s, h, z); ba[i].scale.set(a + (i < 2 ? e : 0), b, e); }); },
    esconderVidrio(u, si) { const p = gV.attributes.position; if (!this._p) this._p = p.array.slice(); for (let i = rangoV[u.i][0]; i < rangoV[u.i][0] + 6; i++) p.setY(i, si ? -50 : this._p[i * 3 + 1]); p.needsUpdate = true; } };
}
