// colegio-ciudad.js — la ciudad alrededor del colegio, al ritmo del visor de edificios (9-dic).
// Datos: data/colegio-ciudad.json (s17e_ciudad.py): edificios de Catastro hasta 800 m (los de cerca ya los levanta barrio() con fachadas
// en 3D), calzadas y andenes = el espacio entre las manzanas de Catastro, ejes, parques y árboles de OpenStreetMap, carros y postes
// ilustrativos ya comprobados sobre la calzada y el andén. Texturas en data/ciudad/: fachadas de los edificios lejanos (las del visor de
// mi visor de edificios: 4 vanos x 2 pisos por tesela de 12 x 5,6 m) y asfalto, andén, pasto y teja de ambientCG (CC0).
// Marco: x, y del IFC en decímetros -> mundo three: X = x, Z = -y.
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

const ARR = new THREE.Vector3(0, 1, 0);
const mulb = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619); } return x >>> 0; };
const anilloDm = f => { const o = []; for (let i = 0; i < f.length; i += 2) o.push([f[i] / 10, -f[i + 1] / 10]); return o; };     // [X, Z]
const areaXZ = r => { let s = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; s += p[0] * q[1] - q[0] * p[1]; } return s / 2; };
const dentro = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1] + 1e-12) + r[i][0]) c = !c; return c; };

function acc() { return { p: [], n: [], uv: [], c: [] }; }
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _x = new THREE.Vector3();
function tri(A, v0, v1, v2, N, t0, t1, t2, col) {
  _a.subVectors(v1, v0); _b.subVectors(v2, v0); _x.crossVectors(_a, _b);
  if (_x.dot(N) < 0) { [v1, v2] = [v2, v1]; [t1, t2] = [t2, t1]; }
  for (const [v, t] of [[v0, t0], [v1, t1], [v2, t2]]) { A.p.push(v.x, v.y, v.z); A.n.push(N.x, N.y, N.z); A.uv.push(t[0], t[1]); A.c.push(col.r, col.g, col.b); }
}
function malla(A, mat, sombra = false) {
  if (!A.p.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(A.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(A.n, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(A.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(A.c, 3));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; return m;
}
// muros de un anillo [X, Z] con UV en teselas de tx x ty metros (u corrido u0, v corrido v0)
function muros(A, r, y0, y1, hueco, col, tx, ty, u0 = 0, v0 = 0, base = 0) {
  let s = areaXZ(r) > 0 ? 1 : -1; if (hueco) s = -s;
  let u = u0;
  for (let i = 0; i < r.length; i++) {
    const p = r[i], q = r[(i + 1) % r.length], dx = q[0] - p[0], dz = q[1] - p[1], L = Math.hypot(dx, dz);
    if (L < 0.05) continue;
    const N = new THREE.Vector3(s * dz, 0, -s * dx).normalize();
    const a0 = new THREE.Vector3(p[0], y0, p[1]), a1 = new THREE.Vector3(q[0], y0, q[1]), a2 = new THREE.Vector3(q[0], y1, q[1]), a3 = new THREE.Vector3(p[0], y1, p[1]);
    const ta = [u / tx, (y0 - base + v0) / ty], tb = [(u + L) / tx, (y0 - base + v0) / ty], tc = [(u + L) / tx, (y1 - base + v0) / ty], td = [u / tx, (y1 - base + v0) / ty];
    tri(A, a0, a1, a2, N, ta, tb, tc, col); tri(A, a0, a2, a3, N, ta, tc, td, col);
    u += L;
  }
}
// tapa horizontal (contorno y huecos) con UV en metros del mundo
function tapa(A, r, huecos, y, col) {
  const cont = r.map(p => new THREE.Vector2(p[0], p[1])), hs = huecos.map(h => h.map(p => new THREE.Vector2(p[0], p[1])));
  let caras; try { caras = THREE.ShapeUtils.triangulateShape(cont, hs); } catch (e) { return; }
  const todos = cont.concat(...hs);
  for (const f of caras) {
    const a = todos[f[0]], b = todos[f[1]], c = todos[f[2]]; if (!a || !b || !c) continue;
    tri(A, new THREE.Vector3(a.x, y, a.y), new THREE.Vector3(b.x, y, b.y), new THREE.Vector3(c.x, y, c.y), ARR, [a.x, a.y], [b.x, b.y], [c.x, c.y], col);
  }
}

export function ciudad({ Cd, S, grupo, matTecho, fotos, tosco, aniso, listo }) {
  const cota = S.cota, R = tosco ? 520 : Cd.radio, [cx, cy] = Cd.centro;
  const cerca = (x, y) => Math.hypot(x - cx, y - cy) <= R;
  const tl = new THREE.TextureLoader();
  const tex = (n, srgb) => { const t = tl.load("data/ciudad/" + n + ".jpg?v=1", listo); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const col = new THREE.Color();

  // ---------- materiales
  // mugre: chorreo bajo ventanas y remates y salpicado cerca del suelo (como en mi visor de edificios)
  const ensuciar = (m, fuerza, clave) => {
    m.onBeforeCompile = sh => {
      sh.uniforms.uSucio = { value: fuerza };
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvCP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
varying vec3 vCP; uniform float uSucio;
float cH(vec3 p){ return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float cN(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
 return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
 { vec3 q = vCP; float ch = cN(vec3(q.x * 2.6, q.y * .11, q.z * 2.6)) * cN(vec3(q.x * .7, q.y * .04, q.z * .7));
   float su = 1. - smoothstep(0., 1.3, q.y - ${cota.toFixed(2)}); float pa = cN(q * .33);
   diffuseColor.rgb *= 1. - clamp(ch + su * .5 + (pa - .5) * .3, 0., 1.) * uSucio * .42; }`);
    };
    m.customProgramCacheKey = () => "ciudad_" + clave;
    return m;
  };
  const TX = 12, TY = 5.6;
  const fachada = t => ensuciar(new THREE.MeshStandardMaterial({ map: tex("fachada_" + t + "_c", true), normalMap: tex("fachada_" + t + "_n"), normalScale: new THREE.Vector2(0.9, 0.9),
    roughnessMap: tex("fachada_" + t + "_r"), roughness: 1, metalness: 0, vertexColors: true, envMapIntensity: 0.55 }), 0.55, "f" + t);
  const suelo = (c, n, rep, extra = {}) => {
    const map = tex(c, true), nm = tex(n); map.repeat.set(1 / rep, 1 / rep); nm.repeat.set(1 / rep, 1 / rep);
    return new THREE.MeshStandardMaterial(Object.assign({ map, normalMap: nm, roughness: 0.95, metalness: 0, vertexColors: true, envMapIntensity: 0.3 }, extra));
  };
  const sobre = (m, k) => { m.polygonOffset = true; m.polygonOffsetFactor = -k; m.polygonOffsetUnits = -k * 2; return m; };
  const MAT = { ladrillo: fachada("ladrillo"), estuco: fachada("estuco"), concreto: fachada("concreto") };
  const MAT_TEJA = suelo("teja_c", "teja_n", 1.6, { roughness: 0.8 });

  // ---------- edificios del anillo (más allá de la foto de cerca): fachada en textura, cubierta con la foto aérea o en teja
  const TINTE = { ladrillo: ["#ffffff", "#f4ebe6", "#ead9cf", "#fff6f0", "#dfcfc6", "#f0e2da"],
    estuco: ["#ffffff", "#f7f0e3", "#efe7d7", "#f5e9e2", "#e8eef2", "#f4ead1", "#ebe6de", "#e3ecdf"], concreto: ["#ffffff", "#efece6", "#e2dfd8", "#f5f3ee"] };
  const ACC = { ladrillo: acc(), estuco: acc(), concreto: acc() }, TECHO = acc(), TEJA = acc(), TANQ = [];
  let nEd = 0;
  for (const b of Cd.edificios) {
    const r0 = anilloDm(b.r[0]), hs = b.r.slice(1).map(anilloDm);
    let mx = 0, mz = 0; for (const p of r0) { mx += p[0]; mz += p[1]; } mx /= r0.length; mz /= r0.length;
    if (!cerca(mx, -mz)) continue;
    nEd++;
    const hh = hash(b.r[0].slice(0, 6).join(",")), k = hh % 1000 / 1000, k2 = hash("x" + hh) % 1000 / 1000, k3 = hash("y" + hh) % 1000 / 1000;
    const p = b.p || 1, h = p * 2.8 + (b.s ? 1.2 : 0), ant = p >= 3 ? 0.9 : 0;
    const tipo = b.p === 0 ? "concreto" : p >= 3 ? (k < 0.62 ? "ladrillo" : k < 0.86 ? "estuco" : "concreto") : (k < 0.42 ? "ladrillo" : k < 0.88 ? "estuco" : "concreto");
    const pal = TINTE[tipo]; col.set(pal[Math.floor(k2 * pal.length)]);
    const A = ACC[tipo], u0 = (hh % 16) * 3, v0 = (b.s ? -1.2 : 0) + ((hh >> 4) % 8) * 2.8;
    muros(A, r0, cota, cota + h + ant, false, col, TX, TY, u0, v0, cota);
    for (const hu of hs) muros(A, hu, cota, cota + h + ant, true, col, TX, TY, u0, v0, cota);
    if (ant) muros(A, r0, cota + h, cota + h + ant, true, col, TX, TY, u0, v0, cota);
    if (p <= 2 && k3 < 0.4) { col.set(["#ffffff", "#ead8cc", "#d9c2b4"][Math.floor(k2 * 3)]); tapa(TEJA, r0, hs, cota + h, col); }
    else { col.set("#ffffff"); tapa(TECHO, r0, hs, cota + h, col); }
    if (p >= 2 && p <= 6 && k2 < 0.5 && dentro(mx + 1.2, mz + 1.2, r0) && dentro(mx - 1.2, mz - 1.2, r0)) TANQ.push([mx + (k - 0.5) * 2, cota + h, mz + (k3 - 0.5) * 2]);
  }
  // tanques también sobre los vecinos de cerca (los de barrio())
  for (const v of S.vecinos || []) {
    const r0 = v.p[0].map(q => [q[0], -q[1]]), p = v.pi || Math.max(1, Math.round(v.h / 2.8)), hh = hash(r0[0].join(",") + "|" + v.h), k = hh % 1000 / 1000, k2 = hash("t" + hh) % 1000 / 1000;
    if (p < 2 || p > 6 || k2 >= 0.5) continue;
    let mx = 0, mz = 0; for (const q of r0) { mx += q[0]; mz += q[1]; } mx /= r0.length; mz /= r0.length;
    if (dentro(mx + 1.2, mz + 1.2, r0) && dentro(mx - 1.2, mz - 1.2, r0)) TANQ.push([mx + (k - 0.5) * 2, cota + v.h, mz]);
  }
  for (const t of ["ladrillo", "estuco", "concreto"]) { const m = malla(ACC[t], MAT[t]); if (m) grupo.add(m); }
  { const m = malla(TECHO, matTecho); if (m) grupo.add(m); }
  { const m = malla(TEJA, MAT_TEJA); if (m) grupo.add(m); }
  if (TANQ.length) {
    const tq = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.6, 1.15, 14), new THREE.MeshStandardMaterial({ roughness: 0.55 }), TANQ.length);
    const rT = mulb(9), m4 = new THREE.Matrix4();
    TANQ.forEach((q, i) => { m4.makeTranslation(q[0], q[1] + 0.58, q[2]); tq.setMatrixAt(i, m4); tq.setColorAt(i, col.set(rT() < 0.7 ? "#1c1c1c" : rT() < 0.5 ? "#2b4f86" : "#9a9a96")); });
    tq.receiveShadow = true; grupo.add(tq);
  }

  // ---------- espacio público: calzada en asfalto, andén y separadores levantados 15 cm con su bordillo, parques y canchas en pasto
  const Y_CALZ = cota + 0.03, Y_AND = cota + 0.15, Y_VER = cota + 0.155;
  const blanco = new THREE.Color(1, 1, 1);
  const superficie = (lista, y, tinte, bordillo) => {
    const A = acc(), B = acc();
    for (const t of lista) {
      const tx = (t.c[0] + 0.5) * 100, ty = (t.c[1] + 0.5) * 100;
      if (!cerca(tx, ty) && Math.hypot(tx - cx, ty - cy) > R + 75) continue;
      for (const pol of t.p) {
        const rs = pol.map(anilloDm); if (rs[0].length < 3) continue;
        tapa(A, rs[0], rs.slice(1), y, tinte || blanco);
        if (bordillo) for (let i = 0; i < rs.length; i++) muros(B, rs[i], Y_CALZ - 0.03, y, i > 0, blanco, 1, 1);
      }
    }
    return [A, B];
  };
  const [AC, ] = superficie(Cd.calzada, Y_CALZ, null, false);
  const [AA, AB] = superficie(Cd.anden, Y_AND, null, true);
  const [AP, ] = superficie(Cd.parque, Y_VER, null, false);
  const [ACa, ] = superficie(Cd.cancha, Y_VER, null, false);
  const matVia = sobre(suelo("asfalto_c", "asfalto_n", 6, { roughness: 0.9 }), 3); matVia.color.set("#5a5958");
  // la foto aérea manda en el color del espacio público: donde la foto muestra pasto (separadores, zonas verdes) sale pasto con su
  // grano; donde muestra piso duro sale el andén con las manchas de la foto. En parques y canchas, el color de la foto con grano de pasto.
  const texPasto = tex("pasto_c", true);
  const conFoto = (m, modo) => {
    if (!fotos) return m;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uF1: fotos.uF1, uA1: fotos.uA1, uF2: fotos.uF2, uA2: fotos.uA2, uHay2: fotos.uHay2, uMed: fotos.uMed, uMk: fotos.uMk, uAM: fotos.uAM, uPasto: { value: texPasto } });
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vFW;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvFW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>
uniform sampler2D uF1; uniform sampler2D uF2; uniform sampler2D uPasto; uniform vec3 uA1[2]; uniform vec3 uA2[2]; uniform float uHay2; uniform vec3 uMed; uniform sampler2D uMk; uniform vec3 uAM[2]; varying vec3 vFW;
vec2 fUV(vec3 a0, vec3 a1) { return vec2(dot(a0.xy, vFW.xz) + a0.z, dot(a1.xy, vFW.xz) + a1.z); }`)
        .replace("#include <map_fragment>", `#include <map_fragment>
 { vec2 um = fUV(uAM[0], uAM[1]); if (um.x > 0. && um.x < 1. && um.y > 0. && um.y < 1. && texture2D(uMk, um).r > .5) discard; }   // dentro del predio manda el modelo: ningún parque ni andén del mapa entra a la cancha
 { vec2 u1 = fUV(uA1[0], uA1[1]); vec2 d1 = min(u1, 1. - u1); float k1 = smoothstep(0., .05, min(d1.x, d1.y));
   vec3 lej = uMed;
   if (uHay2 > .5) { vec2 u2 = fUV(uA2[0], uA2[1]); vec2 d2 = min(u2, 1. - u2); lej = mix(uMed, texture2D(uF2, clamp(u2, 0., 1.)).rgb, smoothstep(0., .06, min(d2.x, d2.y))); }
   vec3 P = mix(lej, texture2D(uF1, clamp(u1, 0., 1.)).rgb, k1) * 1.3;
   float gr = clamp(dot(texture2D(uPasto, vFW.xz / 4.).rgb, vec3(.3, .59, .11)) / .135, .45, 1.7);
   vec3 pasto = P * mix(1., gr, .8);
   ${modo === "publico" ? `float g = smoothstep(.012, .05, P.g - max(P.r, P.b) * .95);
   vec3 duro = diffuseColor.rgb * mix(1., clamp(dot(P, vec3(.3, .59, .11)) / .30, .55, 1.25), .45);
   diffuseColor.rgb = mix(duro, pasto, g);` : `diffuseColor.rgb = pasto;`} }`);
    };
    m.customProgramCacheKey = () => "ciudadFoto_" + modo;
    return m;
  };
  const matAnden = conFoto(sobre(suelo("anden_c", "anden_n", 2.5), 2), "publico"); matAnden.color.set("#cdcbc5");
  const matBord = new THREE.MeshStandardMaterial({ color: 0xbdb6aa, roughness: 0.9, vertexColors: true });
  const matPasto = conFoto(sobre(suelo("pasto_c", "pasto_n", 5), 4), "verde");
  const matCancha = conFoto(sobre(suelo("pasto_c", "pasto_n", 3), 4), "verde");
  for (const [A, m] of [[AC, matVia], [AA, matAnden], [AB, matBord], [AP, matPasto], [ACa, matCancha]]) { const o = malla(A, m); if (o) grupo.add(o); }
  // rayas: trazos de 3 m cada 9 m por el eje de las vías de 7 m o más (amarillas en las arterias)
  { const A = acc(), am = new THREE.Color("#f2c230"), bl = new THREE.Color("#f2f2ee");
    const VEH = new Set(["primary", "secondary", "tertiary", "trunk", "unclassified", "residential"]);
    for (const s of Cd.calles) {
      if (!VEH.has(s.c) || s.w < 7) continue;
      const pts = anilloDm(s.p), c = ["primary", "secondary", "tertiary", "trunk"].includes(s.c) ? am : bl; let acum = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const p = pts[i], q = pts[i + 1], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 0.01) continue;
        if (!cerca(p[0], -p[1])) { acum += L; continue; }
        const ux = (q[0] - p[0]) / L, uz = (q[1] - p[1]) / L, nx = -uz * 0.07, nz = ux * 0.07;
        for (let s0 = (9 - acum % 9) % 9; s0 < L; s0 += 9) {
          const s1 = Math.min(L, s0 + 3), P = (t, k) => new THREE.Vector3(p[0] + ux * t + nx * k, Y_CALZ + 0.015, p[1] + uz * t + nz * k);
          tri(A, P(s0, 1), P(s0, -1), P(s1, -1), ARR, [0, 0], [0, 0], [0, 0], c); tri(A, P(s0, 1), P(s1, -1), P(s1, 1), ARR, [0, 0], [0, 0], [0, 0], c);
        }
        acum += L;
      }
    }
    const o = malla(A, sobre(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), 5)); if (o) grupo.add(o); }

  // ---------- los árboles de la foto aérea cuya copa tapa la vía quedaban con el tronco en mitad de la calzada: se corren al borde,
  // 1,4 m adentro del andén (es donde está el tronco de verdad; la foto solo ve la copa)
  { const copa = grupo.getObjectByName("arbolesFotoCopa"), tronco = grupo.getObjectByName("arbolesFotoTronco"), A = S.arboles || [];
    if (copa && tronco && A.length === copa.count) {
      const IDX = new Map();
      for (const t of Cd.calzada) IDX.set(t.c[0] + "," + t.c[1], t.p.map(pol => pol.map(anilloDm)));
      const corte = (u, v) => Math.abs(u - v) < 1e-3 && Math.abs(u / 100 - Math.round(u / 100)) < 1e-4;
      const enCalzada = (X, Z) => { const pols = IDX.get(Math.floor(X / 100) + "," + Math.floor(-Z / 100)); return pols && pols.find(rs => dentro(X, Z, rs[0]) && !rs.slice(1).some(h => dentro(X, Z, h))); };
      const borde = (x, z, rs) => { let mejor = null, dm = 1e9;
        for (const r of rs) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length], ex = b[0] - a[0], ez = b[1] - a[1], L2 = ex * ex + ez * ez || 1e-9;
          if (corte(a[0], b[0]) || corte(a[1], b[1])) continue;     // el corte entre teselas no es borde de la vía
          const t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / L2)), px = a[0] + ex * t, pz = a[1] + ez * t, d = Math.hypot(x - px, z - pz);
          if (d < dm) { dm = d; mejor = [px, pz, d]; } }
        return mejor; };
      const M = new THREE.Matrix4(), pos = new THREE.Vector3(), rot = new THREE.Quaternion(), esc = new THREE.Vector3();
      let n = 0;
      A.forEach(([x, y], i) => {
        const X = x, Z = -y; let nx = X, nz = Z, pol = enCalzada(X, Z);
        for (let paso = 0; pol && paso < 3; paso++) {          // a veces el borde más cercano lleva a la tesela vecina, que también es vía
          const b = borde(nx, nz, pol); if (!b || b[2] > 9) return;
          const k = (b[2] + 1.4) / Math.max(b[2], 0.05); nx += (b[0] - nx) * k; nz += (b[1] - nz) * k; pol = enCalzada(nx, nz);
        }
        if (pol || (nx === X && nz === Z)) return;
        for (const im of [copa, tronco]) { im.getMatrixAt(i, M); M.decompose(pos, rot, esc); pos.x += nx - X; pos.z += nz - Z; M.compose(pos, rot, esc); im.setMatrixAt(i, M); }
        n++;
      });
      copa.instanceMatrix.needsUpdate = tronco.instanceMatrix.needsUpdate = true; copa.computeBoundingSphere(); tronco.computeBoundingSphere();
      console.info("ciudad:", n, "árboles de la foto corridos de la calzada al andén");
    } }

  // ---------- carros parqueados y postes de luz (ilustrativos; s17e_ciudad.py ya comprobó que caen en la calzada y en el andén)
  const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sv = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3();
  { const L = Cd.carros.filter(c => cerca(c[0], c[1])), N = L.length;
    if (N) {
      const cuerpo = mergeGeometries([new THREE.BoxGeometry(4.2, 0.72, 1.74).translate(0, 0.58, 0), new THREE.BoxGeometry(0.5, 0.3, 1.6).translate(1.85, 0.4, 0)]);
      const cabina = new THREE.BoxGeometry(2.2, 0.58, 1.58).translate(-0.25, 1.22, 0);
      const ruedas = mergeGeometries([[1.35, 0.8], [1.35, -0.8], [-1.35, 0.8], [-1.35, -0.8]].map(([x, z]) => new THREE.CylinderGeometry(0.33, 0.33, 0.22, 12).rotateX(Math.PI / 2).translate(x, 0.33, z)));
      const carros = new THREE.InstancedMesh(cuerpo, new THREE.MeshStandardMaterial({ roughness: 0.32, metalness: 0.55, envMapIntensity: 1.2 }), N);
      const vidrios = new THREE.InstancedMesh(cabina, new THREE.MeshStandardMaterial({ color: 0x15191d, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.4 }), N);
      const llantas = new THREE.InstancedMesh(ruedas, new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8 }), N);
      const COLORES = ["#f4f4f2", "#f4f4f2", "#f4f4f2", "#b9bcc0", "#b9bcc0", "#6d7075", "#1a1c1e", "#8e1d1d", "#24406e", "#f2c200", "#f2c200"];
      const rC = mulb(55);
      L.forEach(([x, y, a, c], i) => {
        m4.compose(pv.set(x, Y_CALZ + 0.02, -y), qq.setFromAxisAngle(ARR, a + (rC() < 0.5 ? 0 : Math.PI)), sv); carros.setMatrixAt(i, m4); vidrios.setMatrixAt(i, m4); llantas.setMatrixAt(i, m4);
        carros.setColorAt(i, col.set(COLORES[c % COLORES.length]));
      });
      carros.castShadow = vidrios.castShadow = true; carros.receiveShadow = true; grupo.add(carros, vidrios, llantas);
    } }
  { const L = Cd.postes.filter(c => cerca(c[0], c[1])), N = L.length;
    if (N) {
      const poste = new THREE.InstancedMesh(mergeGeometries([new THREE.CylinderGeometry(0.07, 0.11, 9, 6).translate(0, 4.5, 0), new THREE.BoxGeometry(1.6, 0.08, 0.08).translate(-0.8, 8.9, 0)]),
        new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.5, metalness: 0.6 }), N);
      const lampara = new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.1, 0.28).translate(-1.5, 8.84, 0), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: 0.5 }), N);
      L.forEach(([x, y, a, l], i) => { m4.compose(pv.set(x, Y_AND, -y), qq.setFromAxisAngle(ARR, a + (l > 0 ? Math.PI / 2 : -Math.PI / 2)), sv); poste.setMatrixAt(i, m4); lampara.setMatrixAt(i, m4); });
      poste.castShadow = true; grupo.add(poste, lampara);
    } }

  // ---------- árboles: los de OSM (reales) y los de los parques (ilustrativos); copa de varias masas con relieve
  { const P = [...Cd.arboles_osm, ...Cd.arboles_ilus].filter(p => cerca(p[0], p[1])), NA = P.length;
    if (NA) {
      const rr = mulb(77), partes = [];
      for (const [x, y, z, s] of [[0, 0, 0, 1], [0.55, 0.25, 0.2, 0.72], [-0.45, 0.35, -0.3, 0.68], [0.1, 0.62, -0.1, 0.6]]) {
        const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;   // 80 caras por masa: son árboles de lejos
        const f = rr() * 6.28;   // abolladura según la posición del vértice: los vértices repetidos se mueven igual y la copa no se abre
        for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i), c = p.getZ(i), k = 0.9 + 0.1 * Math.sin(a * 5.1 + f) * Math.sin(b * 4.3 + f * 1.7) * Math.sin(c * 4.7 - f) + 0.06 * Math.sin(a * 9 + b * 7 - c * 8 + f);
          p.setXYZ(i, a * s * k + x, b * s * k * 0.85 + y, c * s * k + z); }
        g.deleteAttribute("normal"); g.deleteAttribute("uv"); partes.push(g);
      }
      const gC = mergeVertices(mergeGeometries(partes)); gC.computeVertexNormals();
      const copa = new THREE.InstancedMesh(gC, new THREE.MeshStandardMaterial({ roughness: 0.95, envMapIntensity: 0.5 }), NA);
      const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.2, 1, 7), new THREE.MeshStandardMaterial({ color: 0x4d3b2d, roughness: 1 }), NA);
      const rA = mulb(62);
      P.forEach((p, i) => {
        const x = p[0], z = -p[1], rad = 1.7 + rA() * 2.0, th = 1.8 + rA() * 2.2, alto = rA() < 0.12;      // algunos altos, como eucaliptos y urapanes
        m4.compose(pv.set(x, Y_VER + th + rad * (alto ? 1.4 : 0.8), z), qq.setFromAxisAngle(ARR, rA() * 6.28), sv.set(rad, rad * (alto ? 1.9 : 0.9 + rA() * 0.3), rad)); copa.setMatrixAt(i, m4);
        m4.compose(pv.set(x, Y_VER + (th + rad * (alto ? 1.2 : 0.4)) / 2, z), qq.identity(), sv.set(1, th + rad * (alto ? 1.2 : 0.4), 1)); tronco.setMatrixAt(i, m4);
        copa.setColorAt(i, col.setHSL(0.22 + rA() * 0.08, 0.32 + rA() * 0.2, 0.09 + rA() * 0.07));
      });
      sv.set(1, 1, 1);
      copa.castShadow = tronco.castShadow = true; copa.receiveShadow = true; grupo.add(copa, tronco);
    } }
  console.info("ciudad:", nEd, "edificios del anillo,", TANQ.length, "tanques,", Cd.carros.length, "carros,", Cd.postes.length, "postes");
  return { edificios: nEd };
}
