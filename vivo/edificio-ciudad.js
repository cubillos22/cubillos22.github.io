// edificio-ciudad.js — la ciudad real alrededor del edificio de muestra: huellas y pisos de Catastro Bogotá, foto aérea 2025, terreno y árboles.
// Las fachadas son una ficción calculada en el sombreador (ventanas con fondo, cortinas y luz de noche): de los vecinos solo son reales la huella y los pisos.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Muros } from './edificio-sol.js?v=2';

export const mulb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const PISO = 2.8, REMATE = .9;
export const U = { sol: { value: new THREE.Vector3(0, 1, 0) }, noche: { value: 0 }, dia: { value: 1 } };   // compartidos por todos los materiales
const RUIDO = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float cub(vec2 p, vec4 r, vec2 w){ vec2 a = clamp((min(p + w * .5, r.zw) - max(p - w * .5, r.xy)) / w, 0., 1.); return a.x * a.y; }`;

// ---------- fachada de los vecinos, toda en el sombreador ----------
export function matFachada(cajas) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, envMapIntensity: 1 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uSol: U.sol, uNoche: U.noche });
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aF; flat varying vec4 vF; varying vec2 vU; varying vec3 vWP; varying vec3 vWN; flat varying vec3 vTin; ${cajas ? '' : 'attribute vec3 aT;'}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
${cajas ? `vec3 es = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
 float La = abs(normal.x) > .5 ? es.z : es.x; vU = vec2(uv.x * La, uv.y * es.y); vF = vec4(La, es.y, aF.x, normal.y > .5 ? 9. : aF.y);
 vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * (mat3(instanceMatrix) * (objectNormal / (es * es)))); vTin = vec3(aF.z);`
    : `vU = uv; vF = aF; vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = mat3(modelMatrix) * objectNormal; vTin = aT;`}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
flat varying vec4 vF; varying vec2 vU; varying vec3 vWP; varying vec3 vWN; flat varying vec3 vTin; uniform vec3 uSol; uniform float uNoche; ${RUIDO}
float gVid, gLuz; vec3 gEm;`)
      .replace('#include <map_fragment>', `
 vec3 N0 = normalize(vWN), T0 = normalize(cross(vec3(0, 1, 0), N0) + 1e-5), V0 = normalize(cameraPosition - vWP);
 vec3 vt = vec3(dot(V0, T0), V0.y, max(dot(V0, N0), .12)), so = vec3(dot(uSol, T0), uSol.y, dot(uSol, N0));
 float L = vF.x, HH = vF.y, sem = vF.z, tipo = vF.w; gVid = 0.; gLuz = 0.; gEm = vec3(0);
 vec3 pared = ${cajas ? 'mix(vec3(.5, .5, .495), vec3(.86, .855, .84), vTin.x)' : 'vTin'};
 float gr = vn(vU * 1.7 + sem * 50.) * .5 + vn(vU * 7.) * .3 + vn(vec2(vU.x * 3., vU.y * .25)) * .2; pared *= .84 + .26 * gr;
 pared *= mix(.68, 1., smoothstep(0., 5., vU.y));
 if (tipo < 8.5) {
  float fh = ${PISO.toFixed(1)}, nb = max(1., floor(L / mix(2.7, 3.7, fract(sem * 7.3)) + .5)), bw = L / nb; vec2 c = vec2(bw, fh), ce = floor(vU / c), p = vU - ce * c, fw = max(fwidth(vU), vec2(.004));
  float techo = step((ce.y + 1.) * fh, HH + .05), an = fract(sem * 13.7); vec4 r; float banda = 0.;
  if (tipo < .5) r = vec4(bw * .5 - .8 - an * .25, .9, bw * .5 + .8 + an * .25, 2.35);
  else if (tipo < 1.5) r = vec4(.03, .95, bw - .03, 2.45);
  else if (tipo < 2.5) { r = vec4(.2, .28, bw - .2, 2.55); banda = 1.; }
  else r = vec4(.03, .1, bw - .03, 2.72);
  if (ce.y < .5) r = vec4(.22, .12, bw - .22, 2.45);
  float hay = techo * step(2., L) * step(0., vU.y), k = cub(p, r, fw) * hay, lej = smoothstep(.5, 1.6, max(fw.x / bw, fw.y / fh) * 2.);
  k = mix(k, (r.z - r.x) * (r.w - r.y) / (bw * fh) * hay, lej);
  if (k > .002) {
   float hd = .16 + .1 * an; vec2 pg = p - vt.xy / vt.z * hd; float gl = mix(cub(pg, r, fw), 1., lej);
   vec2 q = min(pg - r.xy, r.zw - pg); float w = r.z - r.x, pn = max(1., floor(w / 1.15 + .5)), mx = abs(fract((pg.x - r.x) / w * pn + .5) - .5) * w / pn;
   float marco = max(1. - smoothstep(.035, .035 + fw.x, min(q.x, mx)), 1. - smoothstep(.04, .04 + fw.y, q.y)) * (1. - lej);
   float rn = h1(ce + sem * 91.), rm = h1(ce.yx + sem * 37. + 3.); vec3 d = vec3(-vt.xy, vt.z); vec2 tl = (step(0., d.xy) * c - pg) / (abs(d.xy) + 1e-4) * sign(d.xy + 1e-6);
   float pf = 3.2 + rn * 1.5, tz = pf / d.z, tx = abs(tl.x), ty = abs(tl.y), t = min(min(tx, ty), tz); bool fon = tz <= tx && tz <= ty; vec3 hp = vec3(pg + d.xy * t, d.z * t);
   vec3 mu = mix(vec3(.55, .52, .48), vec3(.36, .37, .39), rm); vec3 inn = fon ? mu * (.62 + .38 * vn(hp.xy * 1.6 + sem * 9.)) : ty < tx ? (d.y > 0. ? vec3(.7) : vec3(.22, .17, .13)) : mu * .8;
   float cae = exp(-hp.z * .5); vec3 dentro = inn * cae * .34;
   float cor = step(rm, .62) * step(abs(pg.x / bw - step(.5, rn)), .12 + .42 * fract(rn * 9.)); vec3 tela = vec3(.62, .6, .56) * (.75 + .25 * sin(pg.x * 34. + rn * 9.)); dentro = mix(dentro, tela * .55, cor * (1. - lej));
   vec3 vid = mix(dentro, vec3(.03, .032, .036), marco); vec3 jamba = pared * .55; vec3 hue = mix(jamba, vid, gl);
   vec2 ps = pg + so.xy / max(so.z, .05) * hd; float som = so.z > .02 ? 1. - cub(ps, r, vec2(.05)) : 0.; hue *= 1. - .55 * som * (1. - lej);
   float on = step(h1(ce * 1.7 + sem * 11.), .46) * uNoche; gEm = (inn * cae * vec3(1., .74, .46) * 1.5 + tela * vec3(1., .72, .42) * cor * .5) * on * gl * (1. - marco) * k; gVid = gl * (1. - marco) * k * (1. - cor * .35);
   if (banda > .5 && ce.y > .5) { float bar = cub(pg, vec4(0., .28, bw, 1.2), fw) * (1. - lej); hue = mix(hue, mix(hue, vec3(.42, .46, .48), .42), bar); }
   pared = mix(pared, hue, k);
  }
  float lin = (1. - smoothstep(.02, .03 + fw.y, abs(p.y - .02))) * (1. - lej); pared *= 1. - .28 * lin;
  if (banda > .5) { float lo = cub(p, vec4(0., 0., bw, .27), fw) * (1. - lej); pared = mix(pared, vec3(.78, .77, .75), lo * .8 * step(.5, ce.y)); pared *= 1. - .35 * cub(p, vec4(0., 2.45, bw, 2.8), fw) * (1. - lej); }
 } else pared = vec3(.5, .49, .47) * (.75 + .4 * vn(vWP.xz * .4 + sem * 9.)) * (.9 + .2 * vn(vWP.xz * 3.));
 diffuseColor.rgb = pared;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .07, gVid);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = 0.;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor = mix(material.specularColor, vec3(.16, .17, .18), gVid);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gEm * 1.25;');
  };
  m.customProgramCacheKey = () => 'fach' + (cajas ? 1 : 0);
  return m;
}

const PALETA = ['#dddcd9', '#ecebe7', '#c8c7c4', '#f4f3f1', '#a9aaaa', '#909193', '#d9d6d0', '#75777a', '#ccc8c0', '#e6e5e2'].map(c => new THREE.Color(c));
const area = r => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
function malla(A, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.n, 3));
  if (A.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(A.uv, 2)); if (A.f) g.setAttribute('aF', new THREE.Float32BufferAttribute(A.f, 4)); if (A.t) g.setAttribute('aT', new THREE.Float32BufferAttribute(A.t, 3));
  return new THREE.Mesh(g, mat);
}

export async function cargarCiudad({ base, movil, aniso, textura, scene }) {
  const j = u => fetch(base + u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }), b = u => fetch(base + u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.arrayBuffer(); });
  const [C, Ar, Bc, Bt] = await Promise.all([j('ciudad.json'), j('arboles.json'), b('cajas.bin'), b('terreno.bin')]);
  const grupo = new THREE.Group(); scene.add(grupo);
  // ---------- terreno ----------
  const NC = 57, NL = 288, RL = 14000, I16 = new Int16Array(Bt), Zc = I16.subarray(0, NC * NC), Zl = I16.subarray(NC * NC, NC * NC + NL * NL), perfil = Array.from(I16.subarray(NC * NC + NL * NL), v => v / 100);
  const bil = (A, n, u, v) => { const i = Math.max(0, Math.min(n - 2, Math.floor(v))), k = Math.max(0, Math.min(n - 2, Math.floor(u))), a = Math.max(0, Math.min(1, v - i)), c = Math.max(0, Math.min(1, u - k)), o = i * n + k; return (A[o] * (1 - c) + A[o + 1] * c) * (1 - a) + (A[o + n] * (1 - c) + A[o + n + 1] * c) * a; };
  const uL = x => (Math.sign(x) * Math.pow(Math.min(1, Math.abs(x) / RL), 1 / 1.6) + 1) / 2 * (NL - 1);
  const aplana = d => { const t = Math.max(0, Math.min(1, (d - 26) / 24)); return t * t * (3 - 2 * t); };                                  // el lote y su andén quedan a nivel
  const z = (x, y) => Math.max(Math.abs(x), Math.abs(y)) < 690 ? bil(Zc, NC, (x + 700) / 25, (700 - y) / 25) / 20 * aplana(Math.hypot(x, y)) : bil(Zl, NL, uL(x), uL(-y)) / 5;
  const suelo = (xs, zs, mat, hueco, baja) => {
    const n = xs.length, m = zs.length, p = new Float32Array(n * m * 3), uv = new Float32Array(n * m * 2), ix = [];
    for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) { const o = i * n + k; p[o * 3] = xs[k]; p[o * 3 + 1] = z(xs[k], -zs[i]) - baja(xs[k], zs[i]); p[o * 3 + 2] = zs[i]; uv[o * 2] = xs[k]; uv[o * 2 + 1] = -zs[i];
      if (i < m - 1 && k < n - 1 && !(hueco && Math.max(Math.abs(xs[k]), Math.abs(xs[k + 1])) < hueco && Math.max(Math.abs(zs[i]), Math.abs(zs[i + 1])) < hueco)) ix.push(o, o + n, o + 1, o + 1, o + n, o + n + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); const o = new THREE.Mesh(g, mat); o.receiveShadow = true; grupo.add(o); return o;
  };
  const foto = { uCer: { value: null }, uMed: { value: null }, uLej: { value: null } };
  const gris = new THREE.DataTexture(new Uint8Array([104, 102, 96, 255]), 1, 1); gris.needsUpdate = true; gris.colorSpace = THREE.SRGBColorSpace; for (const k in foto) foto[k].value = gris;
  const conFoto = (m, modo) => {                                                                                                              // color de la foto aérea según la posición en el mundo
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, foto);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * vec4(transformed, 1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform sampler2D uCer; uniform sampler2D uMed; uniform sampler2D uLej; ${RUIDO}`).replace('#include <map_fragment>', modo === 'lejos'
        ? `{ vec3 f = texture2D(uLej, vec2(vW.x, -vW.z) / 14336. + .5).rgb; float r = max(abs(vW.x), abs(vW.z)); diffuseColor.rgb = mix(f, vec3(.075, .095, .05) * (.8 + .5 * vn(vW.xz / 160.)), smoothstep(6700., 7150., r)) * (.86 + .28 * vn(vW.xz / 23.)); }`
        : `{ vec2 u = vec2(vW.x, -vW.z); vec3 f = texture2D(uMed, u / 1280. + .5).rgb; float r = max(abs(u.x), abs(u.y)); ${modo === 'cerca' ? 'f = mix(texture2D(uCer, u / 256. + .5).rgb, f, smoothstep(108., 126., r)); f = pow(f, vec3(.74)) * (.86 + .22 * vn(vW.xz * 9.));' : 'float lu = dot(f, vec3(.33)); f = mix(f, lu * vec3(1.02, 1., .965), .82) * (.95 + .2 * vn(vW.xz * 5.)) * 1.12;'} diffuseColor.rgb = f; }`);
    }; m.customProgramCacheKey = () => 'foto' + modo; return m;
  };
  const lin = (a, c, n) => Array.from({ length: n }, (_, i) => a + (c - a) * i / (n - 1));
  suelo(lin(-640, 640, 97), lin(-640, 640, 97), conFoto(new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .8 }), 'cerca'), 0, () => 0);
  const gl = Array.from({ length: NL }, (_, i) => { const t = i / (NL - 1) * 2 - 1; return Math.sign(t) * Math.pow(Math.abs(t), 1.6) * RL; });
  suelo(gl, gl, conFoto(new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .8 }), 'lejos'), 600, (x, zz) => Math.max(Math.abs(x), Math.abs(zz)) < 700 ? 1.2 : 0);
  // silueta de las montañas que quedan más allá de la malla
  { const p = [], ix = []; for (let a = 0; a <= 360; a++) { const t = a * Math.PI / 180, e = Math.max(perfil[a % 360], -.2), s = Math.sin(t) * 21000, c = -Math.cos(t) * 21000; p.push(s, -900, c, s, 25 + 21000 * Math.tan(e * Math.PI / 180), c); if (a < 360) ix.push(a * 2, a * 2 + 1, a * 2 + 2, a * 2 + 2, a * 2 + 1, a * 2 + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); grupo.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x10160f, side: THREE.DoubleSide }))); }

  // ---------- edificios de cerca: huella completa ----------
  const M = Muros(), info = [], W = { p: [], n: [], uv: [], f: [], t: [] }, T = { p: [], n: [] }, cajon = [], balcon = [], R = mulb(62);
  const tri = (A, a, c, d, n) => { A.p.push(...a, ...c, ...d); A.n.push(...n, ...n, ...n); };
  C.edificios.forEach((e, id) => {
    const n = Math.max(e[0], 1), y0 = z(e[3][0] / 10, e[3][1] / 10) - .4, h = n * PISO + (e[1] ? 1.2 : 0), rem = n >= 3 ? REMATE : .25, rs = e.slice(3).map(f => { const r = []; for (let i = 0; i < f.length; i += 2) r.push([f[i] / 10, -f[i + 1] / 10]); return r; });   // [X, Z]
    const A0 = Math.abs(area(rs[0])), sem = R(), sem2 = R(), tipo = e[0] === 0 ? 8 : n >= 7 && sem2 < .3 ? 3 : n >= 4 ? (sem2 < .42 ? 2 : sem2 < .72 ? 1 : 0) : sem2 < .7 ? 0 : 1, c = PALETA[Math.floor(R() * PALETA.length)].clone().multiplyScalar(.7), top = y0 + .4 + h;
    let cx = 0, cy = 0; for (const q of rs[0]) { cx += q[0]; cy += q[1]; } cx /= rs[0].length; cy /= rs[0].length; info[id] = { x: cx, y: -cy, n, top };
    rs.forEach((r, k) => {
      if ((area(r) > 0) === (k === 0)) r.reverse();                         // u crece hacia cross(arriba, normal): así el sombreador sabe dónde queda cada lado
      for (let i = 0; i < r.length; i++) {
        const a = r[i], d = r[(i + 1) % r.length], dx = d[0] - a[0], dz = d[1] - a[1], Lr = Math.hypot(dx, dz); if (Lr < .06) continue;
        const N = [-dz / Lr, 0, dx / Lr], yt = top + rem, v = yt - y0;
        tri(W, [a[0], y0, a[1]], [d[0], y0, d[1]], [d[0], yt, d[1]], N); tri(W, [a[0], y0, a[1]], [d[0], yt, d[1]], [a[0], yt, a[1]], N);
        W.uv.push(0, -.4, Lr, -.4, Lr, v - .4, 0, -.4, Lr, v - .4, 0, v - .4); for (let q = 0; q < 6; q++) { W.f.push(Lr, h, sem, tipo); W.t.push(c.r, c.g, c.b); }
        if (rem > .5) { tri(W, [d[0], top, d[1]], [a[0], top, a[1]], [a[0], yt, a[1]], [-N[0], 0, -N[2]]); tri(W, [d[0], top, d[1]], [a[0], yt, a[1]], [d[0], yt, d[1]], [-N[0], 0, -N[2]]); W.uv.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1); for (let q = 0; q < 6; q++) { W.f.push(Lr, 0, sem, 8); W.t.push(c.r, c.g, c.b); } }
        if (k === 0) M.muro(a[0], -a[1], d[0], -d[1], top + rem, id);
        if (tipo === 2 && k === 0 && Lr > 6.5 && Math.hypot(cx, cy) < (movil ? 130 : 260)) for (let f = 1; f < n; f++) balcon.push([(a[0] + d[0]) / 2 + N[0] * .5, y0 + .4 + f * PISO, (a[1] + d[1]) / 2 + N[2] * .5, Math.atan2(-dz, dx), Lr * .84]);
      }
    });
    const co = rs[0].map(q => new THREE.Vector2(q[0], q[1])), hs = rs.slice(1).map(r => r.map(q => new THREE.Vector2(q[0], q[1]))); let ca = []; try { ca = THREE.ShapeUtils.triangulateShape(co, hs); } catch (_) { /* huella rara: sin techo */ }
    const to = co.concat(...hs); for (const f of ca) { let [a, d, q] = f.map(i => to[i]); if ((d.x - a.x) * (q.y - a.y) - (d.y - a.y) * (q.x - a.x) > 0) [d, q] = [q, d]; tri(T, [a.x, top, a.y], [d.x, top, d.y], [q.x, top, q.y], [0, 1, 0]); }
    if (n >= 4 && A0 > 120) { const s = 2.6 + R() * 2.4; cajon.push([cx + (R() - .5) * 3, top, cy + (R() - .5) * 3, s, 2.4 + R() * 1.4, s * (.7 + R() * .9)]); }
  });
  const mF = matFachada(false), muros = malla(W, mF); muros.castShadow = muros.receiveShadow = true; grupo.add(muros);
  const techos = malla(T, conFoto(new THREE.MeshStandardMaterial({ roughness: .9, envMapIntensity: .8 }), 'techo')); techos.castShadow = techos.receiveShadow = true; grupo.add(techos);
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), e3 = new THREE.Vector3(), ARR = new THREE.Vector3(0, 1, 0), inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); grupo.add(o); return o; };
  { const o = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ color: 0x8d8a84, roughness: .85 }), cajon.length); cajon.forEach((c, i) => o.setMatrixAt(i, m4.compose(v3.set(c[0], c[1], c[2]), q4.setFromAxisAngle(ARR, .46), e3.set(c[3], c[4], c[5])))); o.castShadow = o.receiveShadow = true; }
  if (balcon.length) { const lo = inst(new THREE.BoxGeometry(1, .2, 1.1), new THREE.MeshStandardMaterial({ color: 0xcfccc5, roughness: .85 }), balcon.length), ba = inst(new THREE.BoxGeometry(1, 1, .05).translate(0, .6, .52), new THREE.MeshStandardMaterial({ color: 0x59636a, roughness: .12, transparent: true, opacity: .5 }), balcon.length);
    balcon.forEach((c, i) => { m4.compose(v3.set(c[0], c[1], c[2]), q4.setFromAxisAngle(ARR, c[3]), e3.set(c[4], 1, 1)); lo.setMatrixAt(i, m4); ba.setMatrixAt(i, m4); }); lo.castShadow = lo.receiveShadow = true; }

  // ---------- edificios de lejos: cajas con su ancho, fondo, giro y pisos ----------
  { const D = new DataView(Bc), tot = Bc.byteLength / 10, n = Math.min(tot, movil ? 5000 : tot), g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); g.setIndex(Array.from(g.index.array).filter((_, i) => i < 18 || i >= 24));   // sin cara de abajo
    const aF = new Float32Array(n * 3), o = new THREE.InstancedMesh(g, matFachada(true), n), rr = mulb(8);
    for (let i = 0; i < tot; i++) {
      const k = i * 10, x = D.getInt16(k, true) / 3, y = D.getInt16(k + 2, true) / 3, zb = z(x, y), a = D.getUint8(k + 6) / 2, c = D.getUint8(k + 7) / 2, an = D.getUint8(k + 8) / 255 * Math.PI, p = D.getUint8(k + 9), h = p * PISO + .9, id = info.length; info.push({ x, y, n: p, top: zb + h });
      const ca = Math.cos(an), sa = Math.sin(an), V = [[-a, -c], [a, -c], [a, c], [-a, c]].map(([s, t]) => [x + (s * ca - t * sa) / 2, y + (s * sa + t * ca) / 2]); for (let q = 0; q < 4; q++) M.muro(...V[q], ...V[(q + 1) % 4], zb + h, id);
      if (i >= n) continue; m4.compose(v3.set(x, zb - 1, -y), q4.setFromAxisAngle(ARR, an), e3.set(a, h + 1, c)); o.setMatrixAt(i, m4); aF.set([rr(), p >= 8 && rr() < .35 ? 3 : Math.floor(rr() * 2.99), rr()], i * 3);
    }
    g.setAttribute('aF', new THREE.InstancedBufferAttribute(aF, 3)); o.frustumCulled = false; o.receiveShadow = true; grupo.add(o); }

  // ---------- árboles: copa, sitio y color salen de la foto aérea; la altura se estima con el ancho de la copa ----------
  const texH = textura('hojas.webp', true); const RC = movil ? 170 : 250, cerca = Ar.filter(t => Math.hypot(t[0], t[1]) < RC * 10), lejos = Ar.filter(t => Math.hypot(t[0], t[1]) >= RC * 10);
  const arboles = []; for (let v = 0; v < 3; v++) { const L = cerca.filter((_, i) => i % 3 === v); arboles.push(...arbol(L, v, texH, grupo, z, movil)); }
  { const g = new THREE.IcosahedronGeometry(1, movil ? 1 : 2), p = g.attributes.position, nn = []; for (let i = 0; i < p.count; i++) { const a = p.getX(i), c = p.getY(i), d = p.getZ(i), k = movil ? .92 + .09 * Math.sin(a * 5.3 + 1) * Math.sin(d * 5.9 + 2) : .84 + .2 * Math.sin(a * 5.3 + 1) * Math.sin(c * 4.7) * Math.sin(d * 5.9 + 2) + .12 * Math.sin(a * 13 + c * 11 - d * 12); p.setXYZ(i, a * k, c * k, d * k); nn.push(a, c, d); } g.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3));
    const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: .7 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vO;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = (modelMatrix * instanceMatrix * vec4(transformed, 1.)).xyz; vO = position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec3 vO; ${RUIDO}`).replace('#include <map_fragment>', 'diffuseColor.rgb *= (.35 + .95 * vn(vW.xz * 1.5 + vW.y * 1.3)) * (.7 + .5 * vn(vW.zy * 3.7)) * (.55 + .45 * smoothstep(-.7, .6, vO.y));'); };
    const o = inst(g, m, lejos.length), c = new THREE.Color(), rr = mulb(3); lejos.forEach((t, i) => { const x = t[0] / 10, y = t[1] / 10, r = t[2] / 10, h = t[3] / 10; o.setMatrixAt(i, m4.compose(v3.set(x, z(x, y) + h * .6, -y), q4.setFromAxisAngle(ARR, rr() * 6.28), e3.set(r * 1.12, h * .42, r * 1.12))); o.setColorAt(i, c.setRGB(t[4] / 255, t[5] / 255, t[6] / 255, THREE.SRGBColorSpace).lerp(new THREE.Color(.1, .15, .035), .45).multiplyScalar(2.1)); }); o.receiveShadow = o.castShadow = true; o.frustumCulled = false; }
  return { C, z, M: M.cerrar(), info, perfil, foto, grupo, textura };
}

// copa hecha de racimos de hojas (tarjetas con transparencia) sobre varias masas; normales esféricas para que la luz la lea como volumen
export function arbol(L, v, texH, grupo, z, movil, opc = {}) {
  if (!L.length) return []; const R = mulb(100 + v), masas = [[0, .05, 0, .78], [.42, .22, .2, .55], [-.4, .12, .28, .56], [.05, .42, -.36, .55], [-.15, -.2, -.4, .5], [.25, -.18, .42, .48]], nT = movil ? 46 : 86, P = [], N = [], Uv = [], Cc = [];
  for (let i = 0; i < nT; i++) {
    const m = masas[i % masas.length], a = R() * 6.283, b = Math.acos(1 - 1.85 * R()), d = new THREE.Vector3(Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)), c = d.clone().multiplyScalar(m[3] * (.72 + .28 * R())).add(new THREE.Vector3(m[0], m[1], m[2]));
    const w = (movil ? .5 : .4) * (.8 + R() * .5), ej = new THREE.Vector3(R() - .5, R() - .5, R() - .5).normalize(), t1 = new THREE.Vector3().crossVectors(d, ej).normalize(), n2 = d.clone().lerp(ej, .55).normalize(), t2 = new THREE.Vector3().crossVectors(n2, t1).normalize(), q = Math.floor(R() * 4), u0 = (q % 2) / 2, v0 = Math.floor(q / 2) / 2, nor = c.clone().setY(c.y + .25).normalize(), ao = .42 + .58 * Math.min(1, Math.max(0, (c.length() - .25) / .75)) * (.62 + .38 * Math.max(-.6, c.y + .4));
    const es = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => c.clone().addScaledVector(t1, s * w).addScaledVector(t2, t * w)), uu = [[u0, v0], [u0 + .5, v0], [u0 + .5, v0 + .5], [u0, v0 + .5]];
    for (const k of [0, 1, 2, 0, 2, 3]) { P.push(es[k].x, es[k].y, es[k].z); const nn = es[k].clone().sub(c).multiplyScalar(.5).add(nor).normalize(); N.push(nn.x, nn.y, nn.z); Uv.push(...uu[k]); Cc.push(ao, ao, ao); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3));
  const m = new THREE.MeshStandardMaterial({ map: texH, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .9, envMapIntensity: .7 });
  m.onBeforeCompile = s => { s.uniforms.uSol = U.sol; s.uniforms.uDia = U.dia; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;').replace('#include <project_vertex>', '#include <project_vertex>\nvWN = normalize(mat3(instanceMatrix) * normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSol; uniform float uDia; varying vec3 vWN;').replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.specularColor *= .3; material.specularF90 = .12;')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * vec3(1.1, 1.05, .5) * uDia * .3 * smoothstep(.1, -.8, dot(vWN, uSol));'); };
  m.customProgramCacheKey = () => 'hoja';
  const cop = new THREE.InstancedMesh(g, m, L.length), tro = new THREE.InstancedMesh(mergeGeometries([new THREE.CylinderGeometry(.35, .7, 1, 7).translate(0, .5, 0), new THREE.CylinderGeometry(.16, .3, .5, 5).rotateZ(.6).translate(-.5, .95, 0), new THREE.CylinderGeometry(.16, .3, .5, 5).rotateX(.6).translate(0, .98, .5)]), new THREE.MeshStandardMaterial({ color: 0x5a4c3f, roughness: 1 }), L.length);
  cop.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: texH, alphaTest: .42, side: THREE.DoubleSide });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color(), AR = new THREE.Vector3(0, 1, 0);
  L.forEach((t, i) => { const x = t[0] / 10, y = t[1] / 10, r = t[2] / 10, h = t[3] / 10, z0 = t[7] ?? z(x, y); cop.setMatrixAt(i, m4.compose(p.set(x, z0 + h * .6, -y), q.setFromAxisAngle(AR, R() * 6.283), s.set(r * 1.18, h * .44, r * 1.18))); tro.setMatrixAt(i, m4.compose(p.set(x, z0 - .2, -y), q, s.set(.1 + r * .05, h * .5, .1 + r * .05)));
    c.setRGB(t[4] / 105, t[5] / 108, t[6] / 92); const k = (c.r + c.g + c.b) / 3; cop.setColorAt(i, c.multiplyScalar(1 / k).lerp(new THREE.Color(1, 1, 1), .35).multiplyScalar(1.34 + .45 * Math.min(1.3, k))); });
  cop.castShadow = cop.receiveShadow = tro.castShadow = tro.receiveShadow = true; cop.frustumCulled = tro.frustumCulled = false; (opc.grupo || grupo).add(cop, tro); return [cop, tro];
}
