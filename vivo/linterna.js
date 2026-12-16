/* La linterna: el colegio BIM a oscuras. El cursor (o el dedo) es la luz y va descubriendo sillas, redes, sensores y rutas;
   al encender, amanece desde la lámpara. Mismos datos del visor BIM (colegio-bim.json/.bin) y de las capas públicas del portal.
   Cada pieza tiene dos estados (noche y día) en una textura; el frente del amanecer decide cuál se pinta. */
import * as THREE from "three";
const $ = i => document.getElementById(i), Q = new URLSearchParams(location.search), EN = Q.get("lang") === "en", t = (a, b) => EN ? b : a;
const RED = "#E2231A", calma = matchMedia("(prefers-reduced-motion: reduce)").matches && localStorage.getItem("motion") !== "1";
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, eo = x => 1 - Math.pow(1 - x, 3);
const mil = n => Math.round(n).toLocaleString(EN ? "en" : "es-CO");
if (EN) { document.documentElement.lang = "en"; document.title = "The flashlight · Miguel Cubillos"; $("gl").setAttribute("aria-label", "3D school in the dark. The light follows the cursor."); }
$("cargaT").textContent = t("Buscando la linterna…", "Looking for the flashlight…");
const falla = m => { $("cargaT").textContent = m; $("barra").parentElement.remove(); throw new Error(m); };

/* ---------- datos ---------- */
const P = "data/", PESO = 19.0e6;
async function binario(u) {
  const r = await fetch(u); if (!r.ok) falla(t("No pude cargar el modelo. Recarga la página.", "The model did not load. Please reload the page."));
  if (!r.body) return r.arrayBuffer();
  const rd = r.body.getReader(), partes = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; partes.push(value); n += value.length; $("barra").style.width = Math.min(96, 96 * n / PESO) + "%"; }
  const o = new Uint8Array(n); let k = 0; for (const p of partes) { o.set(p, k); k += p.length; } return o.buffer;
}
const [M, buf, D] = await Promise.all([fetch(P + "colegio-bim.json").then(r => r.json()), binario(P + "colegio-bim.bin"), fetch(P + "linterna.json").then(r => r.json())]);

/* ---------- 3D ---------- */
let R; try { R = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: true, alpha: true, powerPreference: "high-performance" }); } catch (e) { falla(t("Este navegador no tiene 3D activo.", "This browser has no 3D support turned on.")); }
const movil = matchMedia("(pointer: coarse)").matches;
R.setClearColor(0, 0); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NoToneMapping;
R.shadowMap.enabled = !movil; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 3000);
const n = M.n, AN = 256, AL = Math.ceil((n + 1) / AN), est = new Uint8Array(AN * AL * 8), tex = new THREE.DataTexture(est, AN, AL * 2); tex.minFilter = tex.magFilter = THREE.NearestFilter;
const cA = [], cB = [], cM = [];
for (let i = 0; i < 32; i++) { const c = M.clases[i] || [-1, 0, .6, 0, 1, 0]; cA.push(new THREE.Vector4(c[0], c[1], c[2], c[3])); cB.push(new THREE.Vector4(c[4], c[5], 0, 0)); }
for (let i = 0; i < 16; i++) { const c = M.tex.capas[i]; cM.push(new THREE.Vector3().fromArray(c ? c.media : [.5, .5, .5])); }
const U = { uEst: { value: tex }, uCA: { value: cA }, uCB: { value: cB }, uMedia: { value: cM }, uLamp: { value: new THREE.Vector3(30, 8, 30) }, uLR: { value: 2 }, uAmb: { value: .05 },
  uLp: { value: new THREE.Vector2() }, uWr: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uTr: { value: 0 } };
const LEE = `float bId=floor(eid.r*255.+.5)+floor(eid.g*255.+.5)*256.+floor(eid.b*255.+.5)*65536.; ivec2 bP=ivec2(int(mod(bId,${AN}.)),int(floor(bId/${AN}.)));`;
const LUZ = `float lD=distance(vWP,uLamp)/uLR; float lF=1./(1.+lD*lD*lD*2.2);`;
const DIA = `distance(gl_FragCoord.xy,uLp)<uWr`;
function material(pase) {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, transparent: pase === 1, depthWrite: pase === 0 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uPase: { value: pase } });
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
attribute vec4 eid; attribute vec4 acol; uniform highp sampler2D uEst; uniform vec4 uCA[32]; uniform vec4 uCB[32]; uniform vec3 uMedia[16]; uniform vec2 uLp,uRes; uniform float uWr,uTr; varying vec4 vC; varying vec4 vM; varying vec3 vWP;`)
      .replace("#include <project_vertex>", `#include <project_vertex>
 ${LEE} vec2 bQ=(gl_Position.xy/gl_Position.w*.5+.5)*uRes; float bDia=distance(bQ,uLp)<uWr?1.:0.;
 vec4 bS=texelFetch(uEst,bP+ivec2(0,bDia>.5?${AL}:0),0); float bA=floor(bS.a*255.+.5);
 int k=int(acol.a*255.+.5); float pr=mod(bA,2.); vec4 a=uCA[k]; vec3 c=mix(bS.rgb,a.y>.5&&a.x>-.5?uMedia[int(a.x+.5)]:acol.rgb,pr);
 vC=vec4(pow(c,vec3(2.2)),(bA>=254.?1.:bA/255.)*uCB[k].x); vM=vec4(a.z,a.w,uCB[k].y*pr,pr);
 vec4 w=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 w=instanceMatrix*w;
 #endif
 vWP=(modelMatrix*w).xyz; if(uTr<.5&&bA<.5) gl_Position=vec4(2.,2.,2.,1.);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
uniform float uPase,uLR,uAmb,uWr; uniform vec2 uLp; uniform vec3 uLamp; varying vec4 vC; varying vec4 vM; varying vec3 vWP;`)
      .replace("vec4 diffuseColor = vec4( diffuse, opacity );", `vec4 diffuseColor=vC; if(uPase<.5){if(vC.a<.99)discard;}else if(vC.a>=.99||vC.a<.004)discard;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor=clamp(vM.x,.2,1.);").replace("#include <metalnessmap_fragment>", "float metalnessFactor=vM.y*.4;")
      .replace("#include <normal_fragment_begin>", "float faceDirection=1.; vec3 normal=normalize(vNormal); if(dot(normal,vViewPosition)<0.) normal=-normal; vec3 nonPerturbedNormal=normal;")
      .replace("#include <opaque_fragment>", `#include <opaque_fragment>
 if(!(${DIA})){ ${LUZ} vec3 L=normalize((viewMatrix*vec4(uLamp,1.)).xyz+vViewPosition); float nl=abs(dot(normal,L)); vec3 b=vC.rgb; float op=vC.a;
  if(vM.w>.5) gl_FragColor=vec4(b*(uAmb+lF*(.35+1.5*nl)),op);
  else { float fr=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.); gl_FragColor=vec4(b*(uAmb*3.+lF*(.5+.9*nl)+(op<.9?fr*.8*lF:0.)),clamp(op*(.35+lF*1.5+fr*lF*2.),0.,1.)); } }`);
  };
  m.customProgramCacheKey = () => "linterna" + pase; return m;
}
const mO = material(0), mT = material(1);
const mS = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
mS.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 eid; attribute vec4 acol; uniform highp sampler2D uEst; uniform vec4 uCB[32];").replace("#include <project_vertex>", `#include <project_vertex>\n ${LEE} float bA=floor(texelFetch(uEst,bP+ivec2(0,${AL}),0).a*255.+.5); if(bA<200.||uCB[int(acol.a*255.+.5)].x<.99) gl_Position=vec4(2.,2.,2.,1.);`); };
const G = new THREE.Group(); scene.add(G);
function geo(d) {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Uint16Array(buf, d.pos, d.nv * 3), 3, true)); g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array(buf, d.nrm, d.nv * 4), 4, true));
  g.setAttribute("acol", new THREE.BufferAttribute(new Uint8Array(buf, d.col, d.nv * 4), 4, true)); g.setIndex(new THREE.BufferAttribute(d.i32 ? new Uint32Array(buf, d.idx, d.ni) : new Uint16Array(buf, d.idx, d.ni), 1)); return g;
}
const poner = (o, x) => { for (const y of [o, x]) { y.frustumCulled = false; y.receiveShadow = true; } o.castShadow = true; o.customDepthMaterial = mS; x.renderOrder = 1; G.add(o, x); };
for (const d of M.bin.mallas) { const g = geo(d); g.setAttribute("eid", new THREE.BufferAttribute(new Uint8Array(buf, d.eid, d.nv * 4), 4, true)); const o = new THREE.Mesh(g, mO), x = new THREE.Mesh(g, mT); for (const y of [o, x]) { y.position.fromArray(d.o); y.scale.fromArray(d.s); } poner(o, x); }
const m4 = new THREE.Matrix4();
for (const d of M.bin.inst) {
  const g = geo(d); g.setAttribute("eid", new THREE.InstancedBufferAttribute(new Uint8Array(buf, d.eid, d.k * 4), 4, true));
  const o = new THREE.InstancedMesh(g, mO, d.k), x = new THREE.InstancedMesh(g, mT, d.k), X = new Float32Array(buf, d.mat, d.k * 12);
  for (let j = 0, k = 0; j < d.k; j++, k += 12) { m4.set(...X.subarray(k, k + 12), 0, 0, 0, 1); o.setMatrixAt(j, m4); } x.instanceMatrix = o.instanceMatrix; poner(o, x);
}
const cen = new Float32Array(buf, M.bin.cen, n * 4), capa = M.el.capa, gru = i => M.capas[capa[i]].g, nom = M.capas.map(c => c.es);
const sol = new THREE.DirectionalLight(0xfff4e6, 2.5); sol.position.set(60, 95, 45); sol.castShadow = !movil; sol.shadow.mapSize.set(2048, 2048);
Object.assign(sol.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 320 }); sol.shadow.bias = -.0004; sol.shadow.normalBias = .06;
scene.add(sol, sol.target, new THREE.HemisphereLight(0xffffff, 0xb9b4ac, 2.1));
const piso = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: .2 })); piso.rotation.x = -Math.PI / 2; piso.position.y = -.14; piso.receiveShadow = true; scene.add(piso);
// piezas propias: la lámpara también las descubre, y de día tienen su luz normal
function propio(col) {
  const m = new THREE.MeshStandardMaterial({ color: col, roughness: .9, side: THREE.DoubleSide });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP=(modelMatrix*vec4(transformed,1.)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uLR,uAmb,uWr; uniform vec2 uLp; uniform vec3 uLamp; varying vec3 vWP;").replace("#include <opaque_fragment>", `#include <opaque_fragment>\n if(!(${DIA})){ ${LUZ} vec3 L=normalize((viewMatrix*vec4(uLamp,1.)).xyz+vViewPosition); gl_FragColor.rgb=diffuseColor.rgb*(uAmb+lF*(.35+.9*abs(dot(normal,L)))); }`); };
  return m;
}
const basico = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true, ...o });
const forma = r => { const s = new THREE.Shape(r[0].map(p => new THREE.Vector2(p[0], -p[2]))); r.slice(1).forEach(h => s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], -p[2]))))); return s; };
const extr = (r, h, y, mat) => { const g = new THREE.ExtrudeGeometry(forma(r), { depth: h, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat); m.position.y = y; return m; };
function tubo(pts, r, mat) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k])));
  const T = L.at(-1), al = s => { s = clamp(s, 0, T); let i = 1; while (i < L.length - 1 && L[i] < s) i++; const k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1); return new THREE.Vector3(...pts[i].map((v, j) => mix(pts[i - 1][j], v, k))); };
  const N = Math.min(900, Math.ceil(T / .25)), v = []; for (let i = 0; i <= N; i++) v.push(al(T * i / N));
  const c = new THREE.CatmullRomCurve3(v, false, "centripetal"); c.getPointAt = c.getPoint; c.arcLengthDivisions = 1;
  const g = new THREE.TubeGeometry(c, N, r, 8, false), m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.userData = { T, al, ver: k => g.setDrawRange(0, Math.floor(clamp(k) * N) * 48) }; return m;
}
const suave = (p, it = 2) => { for (let k = 0; k < it; k++) p = p.map((q, i) => i === 0 || i === p.length - 1 ? q : q.map((v, j) => (p[i - 1][j] + 2 * v + p[i + 1][j]) / 4)); return p; };

/* ---------- estado por pieza: 0 noche, 1 día ---------- */
const pon = (dia, i, r, g, b, a) => { const k = (i + dia * AN * AL) * 4; est[k] = r; est[k + 1] = g; est[k + 2] = b; est[k + 3] = a; };
const PAR = a => Math.max(2, Math.round(a / 2) * 2);                                    // alfa par = color del modo; impar = material real
const gris = (i, a) => { pon(0, i, 205, 210, 218, PAR(a)); pon(1, i, 60, 64, 70, PAR(a)); }, nada = i => { pon(0, i, 0, 0, 0, 0); pon(1, i, 0, 0, 0, 0); };
const COL = { 3: [58, 134, 214], 4: [166, 116, 66], 5: [226, 48, 40], 6: [60, 180, 150], 7: [245, 190, 30], 8: [250, 150, 30], 9: [140, 96, 214] };
const todos = [...Array(n).keys()];

/* ---------- las cinco preguntas ---------- */
const v = new Float32Array(n);            // segundo en que la luz encontró cada pieza
let reloj = 0, hist = null, noche = true, w = 0, encontrado = 0;
const CERRADO = [[38, 34], [26, 26], [2, 25], [-24, 22], [-27, 4], [-12, -16], [10, -18], [28, -6]];
const paseo = s => { const N = CERRADO.length, u = (s / 1.55) % N, i = Math.floor(u), k = u - i, p = j => CERRADO[(i + j + N) % N], f = c => { const a = p(-1)[c], b = p(0)[c], d = p(1)[c], e = p(2)[c]; return .5 * (2 * b + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k * k * k); }; return [f(0), f(1)]; };
const cuadrilla = (S, dibuja) => { let j = 0; const L = U.uLamp.value, r = U.uLR.value * .5; for (const i of S) { if (v[i] > 1e8 && Math.hypot(cen[4 * i] - L.x, (cen[4 * i + 1] - L.y) * .25, cen[4 * i + 2] - L.z) < r) v[i] = reloj; if (v[i] < 1e8) { j++; if (reloj - v[i] < 1.2) dibuja(i, clamp(1 - (reloj - v[i]) / .9)); } } return j; };
const H = [
  (() => {                                                                             // 1 · sillas
    const SI = new Set(D.sillas), dot = todos.filter(i => gru(i) === 2), es = new Uint8Array(n); dot.forEach(i => es[i] = SI.has(M.el.id[i]) ? 1 : 0);
    const S = dot.filter(i => es[i]);
    return { pre: t("¿Cuántas sillas tiene\neste colegio?", "How many chairs\ndoes this school have?"), palabra: "678", uni: t("sillas, sin salir a contarlas", "chairs, without going out to count them"), de: 678, que: t("sillas encontradas", "chairs found"),
      pie: t("Alguien puso cada silla en el BIM. El modelo ya sabía la respuesta. Modelo de ejercicio.", "Someone placed every chair in the BIM model. The model already knew the answer. Training model."), cam: [34, 40, 190, 0, 3, 0], yL: 8, rL: 17,
      armar() { for (const i of todos) { const g = gru(i); if (g === 2) { pon(0, i, 0, 0, 0, 0); es[i] ? pon(1, i, 226, 35, 26, 254) : pon(1, i, 150, 150, 150, 254); } else if (g <= 1 && !/cubierta|losa/i.test(nom[capa[i]])) gris(i, /Muro|columna|celos/.test(nom[capa[i]]) ? 18 : 24); else nada(i); } },
      cuadro() { cuadrilla(dot, (i, f) => es[i] ? pon(0, i, 255, mix(60, 255, f), mix(45, 255, f), 254) : pon(0, i, 214, 214, 214, 254)); let j = 0; for (const i of S) if (v[i] < 1e8) j++; return j; } };
  })(),
  (() => {                                                                             // 2 · redes
    const S = todos.filter(i => gru(i) >= 3 && Math.abs(cen[4 * i]) < 36 && Math.abs(cen[4 * i + 2]) < 34);
    return { pre: t("¿Qué hay encima\ndel cielo raso?", "What is above\nthe ceiling?"), palabra: "11,3 KM", palabraEn: "11.3 KM", uni: t("de tubos, cables y ductos", "of pipes, cables and ducts"), de: S.length, que: t("piezas de red encontradas", "network parts found"),
      pie: t("Agua, desagües, incendio, aire, luz, energía y datos. Redes propuestas para el ejercicio.", "Water, drains, fire, air, lighting, power and data. Networks proposed for the exercise."), cam: [42, 34, 188, 0, 3, 0], yL: 8, rL: 19,
      armar() { for (const i of todos) if (gru(i) <= 1 && /Muro|columna|n.cleo/.test(nom[capa[i]])) gris(i, 13); else nada(i); for (const i of S) pon(1, i, ...COL[gru(i)], 254); },
      cuadro() { return cuadrilla(S, (i, f) => { const c = COL[gru(i)]; pon(0, i, mix(c[0], 255, f), mix(c[1], 255, f), mix(c[2], 255, f), 254); }); } };
  })(),
  (() => {                                                                             // 3 · sensores
    const S = D.sensores, vs = new Float32Array(S.length); let im, au;
    return { pre: t("«Hay 31 grados.»\nBueno, ¿y en qué salón?", "“It is 31 degrees.”\nFine, but in which room?"), palabra: "589", uni: t("sensores con su piso y su sitio", "sensors, each with its floor and its place"), de: S.length, que: t("sensores encontrados", "sensors found"),
      pie: t("Primero el orden, después el dato en vivo. Los sensores son una propuesta: todavía no hay nada instalado.", "First the order, then the live data. The sensors are a proposal: nothing is installed yet."), cam: [30, 36, 186, 0, 3, 0], yL: 8, rL: 18,
      armar() { vs.fill(1e9); for (const i of todos) gru(i) <= 1 && !/cubierta|losa|acabado/i.test(nom[capa[i]]) ? gris(i, 20) : nada(i);
        if (!im) { im = new THREE.InstancedMesh(new THREE.SphereGeometry(.42, 14, 10), basico("#ffffff"), S.length); au = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), basico(RED, { opacity: .2, depthWrite: false }), S.length); im.frustumCulled = au.frustumCulled = false; im.renderOrder = 22; au.renderOrder = 21; this.obj = [im, au]; scene.add(im, au); } },
      cuadro() { let j = 0; const L = U.uLamp.value; im.material.color.set(w > .5 ? RED : "#ffffff");
        S.forEach((s, i) => { if (vs[i] > 1e8 && (w > .02 ? Math.hypot(s[0] - L.x, s[2] - L.z) < w * 190 : Math.hypot(s[0] - L.x, s[2] - L.z) < 8)) vs[i] = reloj; const e = reloj - vs[i]; if (e >= 0) j++;
          const a = e < 0 ? 0 : eo(clamp(e / .35)), p = e < 0 ? 0 : e < 1.2 ? .4 + 2.2 * eo(e / 1.2) * (1 - .35 * e / 1.2) : .95 + (calma ? 0 : .45 * Math.sin(reloj * 2.6 + i * 1.7)); m4.makeScale(a, a, a).setPosition(...s); im.setMatrixAt(i, m4); m4.makeScale(p, p, p).setPosition(...s); au.setMatrixAt(i, m4); });
        im.instanceMatrix.needsUpdate = au.instanceMatrix.needsUpdate = true; return j; } };
  })(),
  (() => {                                                                             // 4 · la ruta accesible
    const T = D.rutas.map(r => { const a = tubo(suave(r.pie.p.map(p => [p[0], p[1] + .55, p[2]])), .3, basico("#ffffff")), b = tubo(suave(r.silla.p.map(p => [p[0], p[1] + .55, p[2]])), .42, basico(RED)); a.renderOrder = 21; b.renderOrder = 20; a.visible = b.visible = false; scene.add(a, b); return [a, b]; });
    let k = 0, t0 = 0;
    const o = { pre: "", palabra: "", uni: "", pie: t("Rutas medidas en la red del modelo, desde la entrada. Más lejos en silla, pero se llega.", "Routes measured on the model network, from the entrance. Longer in a wheelchair, but you get there."), cam: [32, 36, 178, 4, 3, 4], yL: 7, rL: 19, libre: 1,
      elegir(j) { k = j; t0 = reloj; const r = D.rutas[k], f = Math.round(r.silla.m - r.pie.m); o.pre = t(`Entrada → ${r.es}.\nA pie son ${Math.round(r.pie.m)} metros. ¿En silla de ruedas?`, `Entrance → ${r.en}.\n${Math.round(r.pie.m)} metres on foot. By wheelchair?`); o.palabra = Math.round(r.silla.m) + " M"; o.uni = t(`${f} metros más para llegar al mismo lugar`, `${f} metres more to get to the same place`); T.forEach((x, i) => x.forEach(y => y.visible = i === k)); textos(); [...$("destinos").children].forEach((b, i) => b.setAttribute("aria-pressed", i === k)); },
      armar() { for (const i of todos) { const c = nom[capa[i]]; gru(i) > 1 || /cubierta|losa|acabado/i.test(c) ? nada(i) : gris(i, /rampa|escalera|baranda|descanso/i.test(c) ? 70 : 18); }
        $("destinos").replaceChildren(...D.rutas.map((r, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = t(r.es, r.en); b.onclick = () => o.elegir(i); return b; })); $("destinos").hidden = false; document.body.classList.add("elige"); o.elegir(k); },
      salir() { T.flat().forEach(y => y.visible = false); $("destinos").hidden = true; document.body.classList.remove("elige"); },
      guia() { const r = D.rutas[k], p = T[k][1].userData.al(T[k][1].userData.T * seg(reloj - t0, .4, .4 + r.silla.m / 28)); return [p.x, p.z]; },
      cuadro() { const r = D.rutas[k], m = calma || w > .5 ? r.silla.m : r.silla.m * seg(reloj - t0, .4, .4 + r.silla.m / 28); T[k][1].userData.ver(m / r.silla.m); T[k][0].userData.ver(m / r.pie.m); T[k][0].material.color.set(w > .5 ? "#000000" : "#ffffff"); o.fin = m >= r.silla.m; return m; } };
    return o;
  })(),
  (() => {                                                                             // 5 · el recinto perdido
    let B, ch, tj, red = [], im, C = [0, 0]; const g = new THREE.Group();
    const den = (p, r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][2] > p[1]) !== (r[j][2] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][2]) / (r[j][2] - r[i][2]) + r[i][0]) d = !d; return d; };
    const o = { pre: t("Un recinto del piso 3 tumbó\ntoda la red de rutas. Encuéntralo.", "One room on level 3 broke\nthe whole route network. Find it."), palabra: "60 CM²", uni: t("medía el recinto que tumbó la red", "was the size of the room that broke it"), que: t("de la luz al recinto", "from the light to the room"), juego: 1,
      pie: t("Más pequeño que una tarjeta de crédito. Desde ese día reviso primero los recintos más chiquitos.", "Smaller than a credit card. Since that day I check the smallest rooms first."), cam: [32, 50, 178, -2, 0, 0], yL: 2.4, rL: 13, z: 0, t1: 0,
      armar() { G.visible = false; piso.visible = true; o.z = 0; o.t1 = 0; encontrado = 0; for (const i of todos) nada(i); if (!B) construir(); g.visible = true; },
      salir() { G.visible = true; g.visible = false; },
      cuadro() { const L = U.uLamp.value, d = Math.hypot(L.x - C[0], L.z - C[1]); if (noche && !encontrado && d < 1.5 && manual) { encontrado = 1; o.t1 = reloj; aviso(""); } const meta = encontrado && noche ? 1 : 0, dt = calma ? 1 : .016; o.z = clamp(o.z + (meta > o.z ? dt / 1.7 : -dt / .6)); const z = eio(o.z);
        B.forEach(m => m.material.color.setScalar(mix(.9, .05, z))); tj.visible = z > .4; ch.visible = z > .02 || w > .3; const e = w > .3 ? 14 * eio(seg(w, .3, 1)) : 1; ch.scale.set(e || 1, 1, e || 1);
        const onda = w > .9 ? (reloj - luzT - 1.2) * 26 : 0; red.forEach((r, i) => { const a = onda > 0 ? eo(clamp((onda - r[2]) / 6)) : 0; m4.makeScale(a, 1, a).setPosition(r[0], .6, r[1]); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; return d; } };
    function construir() {
      const R3 = D.recintos, z = R3.find(r => r.n === "P3-01").p[0]; C = [z.reduce((s, p) => s + p[0], 0) / z.length, z.reduce((s, p) => s + p[2], 0) / z.length];
      B = R3.map(r => { const m = extr(r.p, .5, 0, propio("#f2f2f0")); m.castShadow = m.receiveShadow = true; const l = tubo(r.p[0].map(p => [p[0], .56, p[2]]), .09, propio("#111111")); g.add(m, l); return m; });
      ch = new THREE.Mesh(new THREE.BoxGeometry(.0775, .03, .0775), basico(RED)); ch.position.set(C[0], .58, C[1]); ch.renderOrder = 30;
      tj = new THREE.Mesh(new THREE.PlaneGeometry(.0856, .054), basico("#ffffff", { side: THREE.DoubleSide })); tj.rotation.set(-Math.PI / 2, 0, .7); tj.position.set(C[0] + .1, .58, C[1] - .084); tj.renderOrder = 31;
      for (const r of R3) { const xs = r.p[0].map(p => p[0]), zs = r.p[0].map(p => p[2]); for (let a = Math.ceil(Math.min(...xs)); a < Math.max(...xs); a++) for (let b = Math.ceil(Math.min(...zs)); b < Math.max(...zs); b++) if (den([a, b], r.p[0])) red.push([a, b, Math.hypot(a - C[0], b - C[1])]); }
      im = new THREE.InstancedMesh(new THREE.CylinderGeometry(.17, .17, .08, 10), basico(RED, { depthTest: true }), red.length); im.frustumCulled = false; g.add(ch, tj, im); scene.add(g); o.C = C;
    }
    return o;
  })(),
];

/* ---------- cámara y lámpara ---------- */
let W = 1, Al = 1, dpr = 1, gx = 0, gy = 0, zoom = 1, deriva = 0;
function medir() { W = innerWidth; Al = innerHeight; dpr = Math.min(devicePixelRatio || 1, movil ? 1.4 : 1.6); R.setPixelRatio(dpr); R.setSize(W, Al, false); U.uRes.value.set(W * dpr, Al * dpr); if (hist) textos(); }
function camara() {
  const c = hist.cam, a = W / Al, z = hist.z ? eio(hist.z) : 0, d0 = c[2] * Math.max(.8 / a, .72) * zoom, d = Math.exp(mix(Math.log(d0), Math.log(1.15), z)), C = hist.C || [0, 0];
  const az = (mix(c[0] + deriva + gx, 40, z)) * Math.PI / 180, el = clamp(mix(c[1] + gy, 70, z), 8, 86) * Math.PI / 180, T = [mix(c[3], C[0], z), mix(c[4], .55, z), mix(c[5], C[1], z)];
  cam.aspect = a; cam.near = z > .4 ? .05 : 1; cam.position.set(T[0] + d * Math.cos(el) * Math.sin(az), T[1] + d * Math.sin(el), T[2] + d * Math.cos(el) * Math.cos(az)); cam.lookAt(...T);
  cam.setViewOffset(W, Al, a > 1.1 ? -W * .07 * (1 - z) : 0, -Al * (a > 1.1 ? .05 : .03) * (1 - z), W, Al); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
const rayo = new THREE.Raycaster(), plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -8), hit = new THREE.Vector3(), raton = new THREE.Vector2(.5, .3);
let manual = false, ultimo = -1e9, px = 0, py = 0; const lp = new THREE.Vector3(30, 8, 30), meta = new THREE.Vector3(30, 8, 30), q = new THREE.Vector3();
function lampara(dt) {
  const y = hist.yL; plano.constant = -y;
  if (manual && reloj - ultimo > 7 && !hist.juego && !calma) manual = false;
  if (manual) { rayo.setFromCamera(raton, cam); if (rayo.ray.intersectPlane(plano, hit)) meta.set(clamp(hit.x, -46, 46), y, clamp(hit.z, -42, 42)); }
  else { const p = hist.guia ? hist.guia() : hist.juego ? [27, 24] : calma ? [18, 18] : paseo(reloj * .55); meta.set(p[0], y, p[1]); }
  if (hist.z > .01) meta.set(hist.C[0], mix(y, .62, eio(hist.z)), hist.C[1]);
  const k = calma ? 1 : 1 - Math.exp(-dt * (manual ? 16 : 5)); lp.lerp(meta, k); if (noche || w < .02) U.uLamp.value.copy(lp); U.uLR.value = hist.z > .01 ? mix(hist.rL, .3, eio(hist.z)) : mix(U.uLR.value, hist.rL, calma ? 1 : 1 - Math.exp(-dt * 2.5));
  q.copy(U.uLamp.value).project(cam); px = (q.x + 1) / 2 * W; py = (1 - q.y) / 2 * Al;
}

/* ---------- textos ---------- */
let caja = { x: 0, y: 0, r: 14 }, aviT = 0;
const aviso = s => { $("pista").textContent = s || $("pista").textContent; $("pista").classList.toggle("ver", !!s); aviT = s ? reloj + 6 : 0; };
function textos() {
  $("pre").textContent = hist.pre; $("pie").textContent = noche ? movil || W < 700 ? t("Modelo de ejercicio.", "Training model.") : t("Modelo de ejercicio. Teclas: 1 a 5, espacio para la luz.", "Training model. Keys: 1 to 5, space for the light.") : hist.pie; const p = $("palabra"), s = EN && hist.palabraEn || hist.palabra; p.textContent = s;
  const c = document.createElement("canvas").getContext("2d"); c.font = "900 100px Jost"; c.letterSpacing = "-3.5px"; const a = c.measureText(s).width / 100, arriba = $("pre").getBoundingClientRect().bottom + Al * .025, izq = $("pre").getBoundingClientRect().left;
  const f = Math.min((W - izq * 2.4) / (a + .24), Al * (W > Al * 1.1 ? .4 : .24)); p.style.fontSize = f + "px"; p.style.top = arriba + "px"; caja = { x: izq + a * f + f * .12, y: arriba + f * .66, r: Math.max(8, f * .1) };
}
const luzB = $("luz"), sigB = $("sig"); let luzT = 0, idx = 0; const hechas = new Set();
function encender(x) {
  noche = !x; luzT = reloj; if (x) { hechas.add(idx); congelado = [px, py]; if (hist.z !== undefined) encontrado = 0; R.shadowMap.needsUpdate = true; aviso(""); manual = false; }
  luzB.textContent = x ? t("Apagar la luz", "Lights off") : t("Encender la luz", "Lights on"); luzB.classList.remove("llama"); sigB.hidden = !x; textos(); [...$("preguntas").children].forEach((b, i) => b.classList.toggle("hecha", hechas.has(i)));
}
let congelado = [0, 0];
function ir(i) {
  if (hist) hist.salir?.(); $("destinos").hidden = true; idx = (i + H.length) % H.length; hist = H[idx]; H.forEach((h, j) => h.obj?.forEach(o => o.visible = j === idx)); v.fill(1e9); manual = false; zoom = 1; gx = gy = 0; U.uLR.value = 2; w = 0; hist.armar(); hist.obj?.forEach(o => o.visible = true); tex.needsUpdate = true; encender(false); textos();
  [...$("preguntas").children].forEach((b, j) => b.setAttribute("aria-pressed", j === idx)); $("contador").classList.remove("listo");
  aviso(hist.juego ? (movil ? t("Busca con el dedo. El número te dice si te acercas.", "Search with your finger. The number tells you how close you are.") : t("Busca con la luz. El número te dice si te acercas.", "Search with the light. The number tells you how close you are."))
    : hist.libre ? t("Elige a dónde vas.", "Choose where you are going.") : movil ? t("Pasa el dedo: es la linterna.", "Slide your finger: it is the flashlight.") : t("Mueve el cursor: es la linterna. Arrastra para girar.", "Move the cursor: it is the flashlight. Drag to turn."));
}
H.forEach((h, i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = i + 1; b.setAttribute("aria-label", t("Pregunta ", "Question ") + (i + 1)); b.onclick = () => ir(i); $("preguntas").append(b); });
luzB.onclick = () => encender(noche); sigB.textContent = t("Otra pregunta →", "Next question →"); sigB.onclick = () => ir(idx + 1);

/* ---------- mano ---------- */
const gl = $("gl"), dedos = new Map(); let pinza = 0;
const apunta = e => { raton.set(e.clientX / W * 2 - 1, 1 - e.clientY / Al * 2); if (!(hist.z > .01)) { manual = true; ultimo = reloj; } };
gl.addEventListener("pointerdown", e => { gl.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (e.pointerType !== "mouse" && dedos.size === 1 && noche) apunta(e); if (e.pointerType === "mouse") document.body.classList.add("girando"); });
gl.addEventListener("pointermove", e => {
  const a = dedos.get(e.pointerId), raton1 = e.pointerType === "mouse";
  if (a) {
    const dx = e.clientX - a[0], dy = e.clientY - a[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]);
    if (raton1 || dedos.size > 1 || !noche) { gx -= dx * .28 / (dedos.size || 1); gy = clamp(gy + dy * .2 / (dedos.size || 1), -26, 44); }
    if (dedos.size === 2) { const [p, r] = [...dedos.values()], d = Math.hypot(p[0] - r[0], p[1] - r[1]); if (pinza) zoom = clamp(zoom * pinza / d, .45, 1.5); pinza = d; }
    if (!raton1 && dedos.size === 1 && noche) apunta(e);
  }
  if (raton1 && noche) apunta(e);
});
for (const ev of ["pointerup", "pointercancel"]) gl.addEventListener(ev, e => { dedos.delete(e.pointerId); pinza = 0; document.body.classList.remove("girando"); });
gl.addEventListener("wheel", e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * .0011), .45, 1.5); }, { passive: false });
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const enBoton = e.target.closest?.("button,a");
  if (/^[1-5]$/.test(e.key)) ir(+e.key - 1); else if ((e.key === " " || e.key === "Enter") && !enBoton) { e.preventDefault(); encender(noche); }
  else if (e.key === "ArrowLeft") gx -= 8; else if (e.key === "ArrowRight") gx += 8; else if (e.key === "ArrowUp") gy = clamp(gy + 5, -26, 44); else if (e.key === "ArrowDown") gy = clamp(gy - 5, -26, 44); else if (e.key === "Escape") parent.postMessage("vivo:cerrar", location.origin);
});
addEventListener("resize", medir);

/* ---------- cuadro ---------- */
let antes = performance.now(), cl = false;
function cuadro(ahora) {
  const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; reloj += dt; if (!calma && !dedos.size && !(hist.z > 0)) deriva += dt * (noche ? 1.1 : 2.4);
  w = clamp(w + (noche ? -1 : 1) * dt / (calma ? .2 : 1.05)); camara(); lampara(dt);
  const c = hist.cuadro(); tex.needsUpdate = true;
  const e = eio(w), [lx, ly] = w > 0 ? congelado : [px, py], rad = e * Math.hypot(Math.max(lx, W - lx), Math.max(ly, Al - ly)) * 1.04; U.uLp.value.set(lx * dpr, (Al - ly) * dpr); U.uWr.value = rad * dpr; U.uTr.value = w > 0 && w < 1 ? 1 : 0; piso.visible = w >= 1;
  $("dia").style.clipPath = `circle(${rad.toFixed(1)}px at ${lx.toFixed(1)}px ${ly.toFixed(1)}px)`; if (cl !== w > .42) { cl = w > .42; document.body.classList.toggle("claro", cl); }
  const b = eio(seg(w, .3, 1)), X = mix(px, caja.x, b), Y = mix(py, caja.y, b) - Math.sin(b * Math.PI) * 60, ta = mix(1 + (calma ? 0 : .1 * Math.sin(reloj * 5)), caja.r / 14, b) / 3; $("punto").style.transform = `translate(${X.toFixed(1)}px,${Y.toFixed(1)}px) scale(${ta.toFixed(3)})`; $("punto").style.opacity = hist.z > .5 && noche ? 0 : 1;
  $("resplandor").style.transform = `translate(${px.toFixed(0)}px,${py.toFixed(0)}px)`;
  // contador
  const num = $("num"), uni = $("uni"), K = $("contador");
  if (w > .5) { num.textContent = ""; uni.textContent = hist.uni; K.classList.remove("listo"); }
  else if (hist.juego) { num.textContent = encontrado ? t("Esto.", "This.") : mil(c) + " m"; uni.textContent = encontrado ? t("al lado, una tarjeta de crédito", "next to it, a credit card") : hist.que; K.classList.toggle("listo", !!encontrado || c < 6); if (encontrado && reloj - hist.t1 > 2.6) noche && luzB.classList.add("llama"); }
  else if (hist.libre) { num.textContent = mil(c) + " m"; uni.textContent = t("en silla de ruedas, por la rampa", "by wheelchair, using the ramp"); K.classList.add("listo"); if (hist.fin && noche) luzB.classList.add("llama"); }
  else { num.textContent = mil(c); uni.textContent = `${t("de", "of")} ${mil(hist.de)} ${hist.que}`; const f = c / hist.de; K.classList.toggle("listo", f > .985); if (f > .6 && noche) luzB.classList.add("llama"); }
  if (aviT && reloj > aviT) aviso("");
  R.render(scene, cam); if (!window.__parar) requestAnimationFrame(cuadro);
}
medir(); await document.fonts.load("900 100px Jost"); $("barra").style.width = "100%"; ir(clamp((+Q.get("p") || 1) - 1, 0, H.length - 1)); camara();
R.compile(scene, cam); document.body.classList.remove("cargando"); requestAnimationFrame(a => { antes = a; cuadro(a); });
window.Linterna = { ir, encender, get estado() { return { idx, noche, w, reloj, n: $("num").textContent }; } };
