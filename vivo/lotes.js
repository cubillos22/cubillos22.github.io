/* Pasa el cursor por cualquier lote: los lotes de Catastro alrededor del colegio, sobre la ortofoto 2025, con sus construcciones
   levantadas por número de pisos. Área geodésica calculada de la geometría (tools/lab/lotes_datos.py). No hay datos de venta: no se inventan. */
import * as T from "three";
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a;
const num = (v, d = 0) => v.toLocaleString(EN ? "en" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches && localStorage.getItem("motion") !== "1";
const fino = matchMedia("(hover:hover) and (pointer:fine)").matches, RED = "#E2231A";
if (EN) { document.documentElement.lang = "en"; document.title = "Hover over any lot · Miguel Cubillos"; $("c").setAttribute("aria-label", "Cadastral lots around the school, on the orthophoto, with the buildings in 3D"); }
const D = await fetch("data/lotes.json?v=1").then(r => r.json()), L = D.lotes, NL = L.length, COL = D.col, PISO = 3;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, mix = (a, b, k) => a + (b - a) * k;
const pares = a => { const r = []; for (let i = 0; i < a.length; i += 2) r.push([a[i], a[i + 1]]); return r; };

/* ---------- escena ---------- */
const c = $("c"), R = new T.WebGLRenderer({ canvas: c, antialias: true }); R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setClearColor(0x0b0b0b);
const S = new T.Scene(); S.fog = new T.Fog(0x0b0b0b, 800, 3000);
const cam = new T.PerspectiveCamera(38, 1, 1, 12000);
S.add(new T.HemisphereLight(0xffffff, 0x4a4a4a, 2.1)); const sol = new T.DirectionalLight(0xffffff, 1.7); sol.position.set(-240, 520, 160); S.add(sol);
const suelo = new T.Mesh(new T.PlaneGeometry(14000, 14000).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x141414 })); suelo.position.y = -.4; S.add(suelo);
{ // ortofoto: la ventana WGS84 de la foto llevada al plano (esquinas SO, SE, NE, NO)
  const g = new T.BufferGeometry(), e = D.orto.esq; g.setAttribute("position", new T.Float32BufferAttribute(e.flatMap(([x, y]) => [x, 0, -y]), 3));
  g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const tx = new T.TextureLoader().load("data/" + D.orto.img, () => pedir()); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = R.capabilities.getMaxAnisotropy();
  S.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: tx, color: 0xcfcfcf })));
}
{ // manzanas hasta 800 m: solo contexto para la bajada
  const p = []; for (const m of D.manz) { const r = pares(m); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; p.push(a[0], .05, -a[1], b[0], .05, -b[1]); }); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x4d4d4d })));
}
// relleno de lotes: una sola malla con color por vértice (RGBA); caraLote dice a qué lote pertenece cada triángulo
const lotV = [], caraLote = [], rango = [];
for (let i = 0; i < NL; i++) {
  const g = new T.ShapeGeometry(new T.Shape(pares(L[i].p).map(([x, y]) => new T.Vector2(x, y)))).toNonIndexed(), a = g.attributes.position.array, ini = lotV.length / 3;
  for (let k = 0; k < a.length; k += 3) lotV.push(a[k], .15, -a[k + 1]);
  for (let k = 0; k < a.length / 9; k++) caraLote.push(i); rango.push([ini, lotV.length / 3]); g.dispose();
}
const gLot = new T.BufferGeometry(); gLot.setAttribute("position", new T.Float32BufferAttribute(lotV, 3)); gLot.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(lotV.length / 3 * 4), 4));
const mLot = new T.Mesh(gLot, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); S.add(mLot);
{ const p = []; for (const l of L) { const r = pares(l.p); r.forEach((a, i) => { const b = r[(i + 1) % r.length]; p.push(a[0], .2, -a[1], b[0], .2, -b[1]); }); }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .55 }))); }
// construcciones: huella de Catastro levantada 3 m por piso (supuesto); las de 0 pisos quedan como una losa de 0,5 m
const bV = [], bN = [], caraB = [], bIni = [];
D.cons.forEach((b, j) => {
  const sh = new T.Shape(pares(b.r[0]).map(([x, y]) => new T.Vector2(x, y))); for (const h of b.r.slice(1)) sh.holes.push(new T.Path(pares(h).map(([x, y]) => new T.Vector2(x, y))));
  const g = new T.ExtrudeGeometry(sh, { depth: b.p > 0 ? b.p * PISO : .5, bevelEnabled: false, curveSegments: 1 }).rotateX(-Math.PI / 2), a = g.attributes.position.array, n = g.attributes.normal.array;
  bIni.push(bV.length / 3); for (let k = 0; k < a.length; k++) { bV.push(a[k]); bN.push(n[k]); } for (let k = 0; k < a.length / 9; k++) caraB.push(j); g.dispose();
}); bIni.push(bV.length / 3);
const gB = new T.BufferGeometry(); gB.setAttribute("position", new T.Float32BufferAttribute(bV, 3)); gB.setAttribute("normal", new T.Float32BufferAttribute(bN, 3)); gB.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(bV.length), 3));
const mB = new T.Mesh(gB, new T.MeshLambertMaterial({ vertexColors: true })); S.add(mB);
// marca del colegio del ejercicio
const marca = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 26, 20).translate(0, 13, 0), new T.MeshBasicMaterial({ color: RED })); marca.position.set(D.cc[0], 0, -D.cc[1]); S.add(marca);
// contorno grueso del lote elegido y línea al colegio (cintas planas: las líneas de WebGL solo tienen 1 px)
const mCinta = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, depthWrite: false, transparent: true }), cinta = new T.Mesh(new T.BufferGeometry(), mCinta); cinta.renderOrder = 3; S.add(cinta);
const raya = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, depthTest: false, transparent: true })); raya.renderOrder = 4; S.add(raya);
function hacerCinta(i, w) {
  const r = pares(L[i].p), n = r.length, p = [], ix = [];
  for (let k = 0; k < n; k++) {
    const a = r[(k - 1 + n) % n], b = r[k], q = r[(k + 1) % n], n1 = norm([a[1] - b[1], b[0] - a[0]]), n2 = norm([b[1] - q[1], q[0] - b[0]]), m = norm([n1[0] + n2[0], n1[1] + n2[1]]), s = w / 2 / Math.max(.35, m[0] * n1[0] + m[1] * n1[1]);
    p.push(b[0] + m[0] * s, .35, -(b[1] + m[1] * s), b[0] - m[0] * s, .35, -(b[1] - m[1] * s)); const u = 2 * k, v = 2 * ((k + 1) % n); ix.push(u, u + 1, v, u + 1, v + 1, v);
  }
  cinta.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); cinta.geometry = g;
}
function hacerRaya(a, b, w) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d], nn = [-u[1] * w / 2, u[0] * w / 2], paso = Math.max(4, w * 5), p = [];
  for (let s = 0; s < d; s += paso) { const e = Math.min(d, s + paso * .6), A = [a[0] + u[0] * s, a[1] + u[1] * s], B = [a[0] + u[0] * e, a[1] + u[1] * e];
    p.push(A[0] + nn[0], 1, -(A[1] + nn[1]), A[0] - nn[0], 1, -(A[1] - nn[1]), B[0] + nn[0], 1, -(B[1] + nn[1]), A[0] - nn[0], 1, -(A[1] - nn[1]), B[0] - nn[0], 1, -(B[1] - nn[1]), B[0] + nn[0], 1, -(B[1] + nn[1])); }
  raya.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); raya.geometry = g;
}
const norm = v => { const h = Math.hypot(v[0], v[1]) || 1; return [v[0] / h, v[1] / h]; };

/* ---------- colores ---------- */
const lin = h => { const k = new T.Color().setStyle(h, T.SRGBColorSpace); return [k.r, k.g, k.b]; };
const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / p) * p; };
const orden = L.map(l => l.a).sort((a, b) => a - b), CORTE = [.2, .4, .6, .8].map(q => nice(orden[Math.floor(q * NL)]));
const RAMPA = ["#7a7a7a", "#c4c4c4", "#f0a49d", "#ea5a4f", RED], ALFA = [.05, .12, .2, .28, .36];
const clA = a => CORTE.filter(x => a >= x).length, clP = p => p <= 0 ? -1 : p <= 2 ? 0 : p <= 4 ? 1 : p <= 7 ? 2 : 3;
const RP = ["#efefef", "#f3bdb7", "#ec7469", RED], sinC = L.filter(l => !l.n).length, maxP = Math.max(...L.map(l => l.pi));
let modo = "area", sobre = -1, elegido = -1;
function relleno(i) {
  const l = L[i]; if (i === sobre || i === elegido) return [...lin("#ffffff"), .5];
  if (modo === "area") { const k = clA(l.a); return [...lin(RAMPA[k]), ALFA[k]]; }
  if (modo === "pisos") { const k = clP(l.pi); return k < 0 ? [0, 0, 0, .3] : [...lin(RP[k]), .12 + k * .07]; }
  return l.n ? [0, 0, 0, .4] : [...lin(RED), .55];
}
function pintarLotes() { const a = gLot.attributes.color.array; for (let i = 0; i < NL; i++) { const f = relleno(i); for (let v = rango[i][0]; v < rango[i][1]; v++) a.set(f, v * 4); } gLot.attributes.color.needsUpdate = true; }
function pintarCons() {
  const a = gB.attributes.color.array;
  D.cons.forEach((b, j) => { const k = modo === "pisos" ? (b.p > 0 ? lin(RP[clP(b.p)]) : lin("#777777")) : modo === "sin" ? lin("#8f8f8f") : lin("#d9d9d9"); for (let v = bIni[j]; v < bIni[j + 1]; v++) a.set(k, v * 3); });
  gB.attributes.color.needsUpdate = true;
}

/* ---------- cámara: objetivo, distancia, rumbo e inclinación ---------- */
const V = { x: 0, y: 0, d: 2600, az: 0, el: 1.555 }, FIN = () => ({ x: D.cc[0] - 10, y: D.cc[1] + 6, d: innerWidth < 700 ? 820 : 470, az: -.38, el: .9 });
let anim = null;
function volar(to, dur) { if (calma || !dur) { Object.assign(V, to); anim = null; } else { let dz = to.az - V.az; dz = Math.atan2(Math.sin(dz), Math.cos(dz)); anim = { de: { ...V }, a: { ...to, az: V.az + dz }, t: 0, dur }; } pedir(); }
let W = 1, H = 1, cX = .5, cY = .5;
function encuadre() {                                                                    // el lote elegido queda en el hueco libre entre los textos
  const ar = document.querySelector(".arriba").getBoundingClientRect(), ab = document.querySelector(".abajo").getBoundingClientRect(), ancho = W > H * 1.2;
  cX = ancho ? W * .6 : W / 2; cY = ancho ? Math.max(H * .4, ab.top * .52) : (Math.min(ar.bottom, H * .45) + ab.top) / 2;
  cam.setViewOffset(W, H, W / 2 - cX, H / 2 - cY, W, H);
}
function medidas() { W = innerWidth; H = innerHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.fov = W < H ? 52 : 38; encuadre(); cam.updateProjectionMatrix(); }
function ponerCam() {
  const ce = Math.cos(V.el); cam.position.set(V.x - Math.sin(V.az) * ce * V.d, Math.sin(V.el) * V.d, -(V.y - Math.cos(V.az) * ce * V.d)); cam.up.set(0, 1, 0); cam.lookAt(V.x, 0, -V.y);
  S.fog.near = V.d * 1.1; S.fog.far = V.d * 4.2;
}

/* ---------- textos ---------- */
const m2 = a => `${num(a >= 100 ? Math.round(a) : a, a >= 100 ? 0 : 1)}<small>m²</small>`;
const metros = d => d < 1000 ? num(Math.round(d)) + " m" : num(d / 1000, 2) + " km";
function obra(l) {
  if (!l.n) return t("Sin construcción registrada en Catastro", "No building registered in the cadastre");
  const p = l.pi ? t(`hasta ${l.pi} piso${l.pi > 1 ? "s" : ""}`, `up to ${l.pi} floor${l.pi > 1 ? "s" : ""}`) : t("sin pisos registrados", "no floors registered");
  const s = l.s == null ? t("sótanos sin dato", "basements: no data") : l.s ? t(`hasta ${l.s} sótano${l.s > 1 ? "s" : ""}`, `up to ${l.s} basement${l.s > 1 ? "s" : ""}`) : t("sin sótano", "no basement");
  return t(`${l.n} construcci${l.n > 1 ? "ones" : "ón"}, ${p}, ${s}`, `${l.n} building${l.n > 1 ? "s" : ""}, ${p}, ${s}`);
}
const predios = u => u > 1 ? t(`${num(u)} predios en el lote`, `${num(u)} property units on the lot`) : t("1 predio", "1 property unit");
function textos() {
  const i = sobre >= 0 ? sobre : elegido;
  if (i < 0) {
    $("h").textContent = fino ? t("Pasa el cursor por cualquier lote", "Hover over any lot") : t("Toca cualquier lote", "Tap any lot");
    $("n").innerHTML = `${NL}<small>${t("lotes", "lots")}</small>`;
    $("t").textContent = modo === "area" ? t(`Los de Catastro alrededor del colegio, en Suba. La mitad mide menos de ${num(Math.round(orden[NL >> 1]))} m²; el más grande, ${num(Math.round(orden[NL - 1]))} m².`, `The cadastral lots around the school, in Suba, Bogotá. Half of them are under ${num(Math.round(orden[NL >> 1]))} m²; the largest is ${num(Math.round(orden[NL - 1]))} m².`)
      : modo === "pisos" ? t(`Cada construcción levantada según sus pisos en Catastro. La más alta tiene ${maxP}.`, `Each building raised by its floor count in the cadastre. The tallest has ${maxP}.`)
      : t(`${sinC} de ${NL} lotes no tienen construcción registrada. Muchos son vías, parques o zonas verdes: el dato no dice el uso.`, `${sinC} of ${NL} lots have no registered building. Many are streets, parks or green areas: the data does not say the use.`);
  } else {
    const l = L[i], donde = i === elegido;
    $("h").textContent = t(`Lote ${l.c}`, `Lot ${l.c}`); $("n").innerHTML = m2(l.a);
    if (!donde) $("t").textContent = obra(l) + "." + (fino ? t(" Clic para ver dónde está.", " Click to see where it is.") : "");
    else $("t").textContent = (i === COL ? t(`Aquí está el colegio del ejercicio, a ${metros(l.d)} del centro del lote. `, `The school exercise sits here, ${metros(l.d)} from the centre of the lot. `)
      : t(`A ${metros(l.d)} del colegio, en línea recta. `, `${metros(l.d)} from the school, in a straight line. `)) + t(`Manzana ${l.m}. `, `Block ${l.m}. `) + obra(l) + ". " + predios(l.u) + ".";
  }
  ley(); encuadre(); cam.updateProjectionMatrix();
}
function ley() {
  const s = (col, txt) => `<span style="border-color:${col}">${txt}</span>`;
  $("ley").innerHTML = modo === "area" ? [`< ${num(CORTE[0])}`, ...CORTE.slice(0, 3).map((x, k) => `${num(x)}–${num(CORTE[k + 1])}`), `≥ ${num(CORTE[3])} m²`].map((x, k) => s(RAMPA[k], x)).join("")
    : modo === "pisos" ? [["#3a3a3a", t("Sin obra", "None")], [RP[0], "1–2"], [RP[1], "3–4"], [RP[2], "5–7"], [RP[3], t(`8–${maxP} pisos`, `8–${maxP} floors`)]].map(([a, b]) => s(a, b)).join("")
    : s(RED, t(`Sin construcción registrada (${sinC})`, `No registered building (${sinC})`)) + s("#555", t(`Con construcción (${NL - sinC})`, `With buildings (${NL - sinC})`));
}
const boton = (txt, fn, cl = "") => { const b = document.createElement("button"); b.type = "button"; b.className = "b " + cl; b.textContent = txt; b.onclick = fn; return b; };
function botones() {
  const et = document.createElement("span"); et.className = "et"; et.textContent = t("Colorear por", "Colour by");
  const m = [["area", t("Área", "Area")], ["pisos", t("Pisos", "Floors")], ["sin", innerWidth < 700 ? t("Sin construcción", "No building") : t("Sin construcción registrada", "No registered building")]].map(([k, x]) => { const b = boton(x, () => { modo = k; pintarLotes(); pintarCons(); botones(); textos(); pedir(); }, "s"); b.setAttribute("aria-pressed", modo === k); return b; });
  $("fila").replaceChildren(et, ...m, ...(elegido >= 0 ? [boton(t("Volver a la manzana", "Back to the block"), soltar, "r")] : []));
}

/* ---------- elegir ---------- */
let wCinta = 0;
function marcar() {
  const i = sobre >= 0 ? sobre : elegido; cinta.visible = i >= 0; raya.visible = elegido >= 0 && elegido !== COL;
  if (i >= 0) { wCinta = clamp(V.d * .006, .6, 8); hacerCinta(i, wCinta); }
  if (raya.visible) hacerRaya(L[elegido].k, D.cc, clamp(V.d * .004, .4, 5));
}
function elegir(i) {
  elegido = i; sobre = -1; pintarLotes(); marcar(); botones(); textos();
  const l = L[i], r = pares(l.p), ex = Math.max(...r.map(p => Math.hypot(p[0] - l.k[0], p[1] - l.k[1]))), d0 = Math.hypot(D.cc[0] - l.k[0], D.cc[1] - l.k[1]);
  const mx = i === COL ? l.k : [mix(l.k[0], D.cc[0], .45), mix(l.k[1], D.cc[1], .45)];                       // se ve el lote y hacia dónde queda el colegio
  const th = Math.atan2(D.cc[0] - l.k[0], D.cc[1] - l.k[1]), op = [th + Math.PI / 2, th - Math.PI / 2], az = i === COL ? V.az : op.sort((p, q) => Math.abs(Math.atan2(Math.sin(p - V.az), Math.cos(p - V.az))) - Math.abs(Math.atan2(Math.sin(q - V.az), Math.cos(q - V.az))))[0];
  volar({ x: mx[0], y: mx[1], d: clamp(Math.max(ex * 3.4, d0 * 2), 110, 900) * (W < H ? 1.5 : 1), az, el: clamp(V.el, .95, 1.2) }, 1.3);   // la línea al colegio queda de lado a lado
}
function soltar() { elegido = -1; sobre = -1; pintarLotes(); marcar(); botones(); textos(); volar(FIN(), 1.4); }
const rc = new T.Raycaster(), ndc = new T.Vector2();
function lotEn(x, y) { ndc.set(x / W * 2 - 1, -(y / H) * 2 + 1); rc.setFromCamera(ndc, cam); const h = rc.intersectObjects([mB, mLot], false)[0]; if (!h) return -1; return h.object === mB ? D.cons[caraB[h.faceIndex]].l : caraLote[h.faceIndex]; }
function sobreLote(i) { if (i === sobre) return; sobre = i; c.classList.toggle("mano", i >= 0); pintarLotes(); marcar(); textos(); pedir(); }

/* ---------- gestos ---------- */
const dedos = new Map(); let arrastre = null, pellizco = 0, movio = false;
c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); anim = null; movio = false;
  if (dedos.size === 2) { const [a, b] = [...dedos.values()]; pellizco = Math.hypot(a[0] - b[0], a[1] - b[1]); arrastre = null; } else arrastre = [e.clientX, e.clientY, V.az, V.el]; });
c.addEventListener("pointermove", e => {
  if (!dedos.has(e.pointerId)) { if (fino && e.pointerType === "mouse") { mov = [e.clientX, e.clientY]; if (!mirando) { mirando = 1; requestAnimationFrame(() => { mirando = 0; sobreLote(lotEn(...mov)); }); } } return; }
  dedos.set(e.pointerId, [e.clientX, e.clientY]);
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], h = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pellizco) zoom(pellizco / h); pellizco = h; movio = true; return; }
  if (!arrastre) return; const dx = e.clientX - arrastre[0], dy = e.clientY - arrastre[1]; if (!movio && Math.hypot(dx, dy) < 7) return;
  movio = true; V.az = arrastre[2] - dx * .006; V.el = clamp(arrastre[3] + dy * .004, .32, 1.555); pedir();
});
let mov = [0, 0], mirando = 0;
const fin = e => { if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId); if (dedos.size < 2) pellizco = 0;
  if (!movio && e.type === "pointerup" && !dedos.size) { const i = lotEn(e.clientX, e.clientY); if (i >= 0) elegir(i); } if (!dedos.size) arrastre = null; };
c.addEventListener("pointerup", fin); c.addEventListener("pointercancel", fin);
c.addEventListener("pointerleave", e => { if (e.pointerType === "mouse" && !dedos.size) sobreLote(-1); });
function zoom(k) { V.d = clamp(V.d * k, 60, 2600); if (cinta.visible && Math.abs(V.d * .006 - wCinta) / wCinta > .2) marcar(); pedir(); }
c.addEventListener("wheel", e => { e.preventDefault(); anim = null; zoom(Math.exp(e.deltaY * .0012)); }, { passive: false });
const porX = [...L.keys()].sort((a, b) => L[a].k[0] - L[b].k[0] || L[b].k[1] - L[a].k[1]);
addEventListener("keydown", e => {
  if (e.key === "Escape") { if (elegido >= 0) soltar(); else parent.postMessage("vivo:cerrar", location.origin); return; }
  if (document.activeElement !== c) return;
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); const k = porX.indexOf(elegido); elegir(porX[(k + (e.key === "ArrowRight" ? 1 : porX.length - 1) + (k < 0 ? 1 : 0)) % porX.length]); }
});

/* ---------- dibujo ---------- */
const v3 = new T.Vector3();
function etiqueta(el, x, y, h, txt, ver) {
  v3.set(x, h, -y).project(cam); const vis = ver && v3.z < 1 && Math.abs(v3.x) < 1.05 && Math.abs(v3.y) < 1.05;
  el.style.opacity = vis ? 1 : 0; if (!vis) return; el.textContent = txt; el.style.left = ((v3.x + 1) / 2 * W) + "px"; el.style.top = ((1 - v3.y) / 2 * H) + "px";
}
function dibujar() {
  ponerCam(); R.render(S, cam);
  const l = elegido >= 0 && elegido !== COL ? L[elegido] : null, cerca = V.d < 1300;
  etiqueta($("ec"), D.cc[0], D.cc[1], 26, t("Colegio", "School"), cerca);
  etiqueta($("et"), l ? (l.k[0] + D.cc[0]) / 2 : 0, l ? (l.k[1] + D.cc[1]) / 2 : 0, 1, l ? metros(l.d) : "", !!l && !anim);
}
let vivo = 0, antes = 0; const pedir = () => { if (!vivo) { vivo = 1; antes = performance.now(); requestAnimationFrame(cuadro); } };
function cuadro(h) {
  const dt = Math.min(.05, (h - antes) / 1000); antes = h; let sigue = false;
  if (anim) { anim.t = Math.min(1, anim.t + dt / anim.dur); const k = eio(anim.t); for (const q of ["x", "y", "d", "az", "el"]) V[q] = mix(anim.de[q], anim.a[q], k);
    if (anim.t >= 1) { anim = null; marcar(); } sigue = true; }
  dibujar(); if (sigue) requestAnimationFrame(cuadro); else vivo = 0;
}
$("lim").textContent = t(`Catastro Bogotá (UAECD), datos abiertos: lotes del 29-nov-2026 y construcciones del 9-dic-2026. Ortofoto 2025: SDP / IDECA (CC BY 4.0). Área geodésica calculada de la geometría catastral, no la jurídica del folio. Supuesto: ${PISO} m por piso. Distancia en línea recta al centro del colegio del ejercicio. «Sin construcción registrada» no es lo mismo que lote libre. No hay datos de venta.`,
  `Catastro Bogotá (UAECD), open data: lots of 29 Nov 2026 and buildings of 9 Dec 2026. Orthophoto 2025: SDP / IDECA (CC BY 4.0). Geodesic area computed from the cadastral geometry, not the legal area on the title. Assumption: ${PISO} m per floor. Straight-line distance to the centre of the school exercise. "No registered building" is not the same as a vacant lot. There is no sales data.`);
addEventListener("resize", () => { medidas(); botones(); pedir(); });
pintarLotes(); pintarCons(); botones(); textos(); medidas(); cinta.visible = raya.visible = false;
await document.fonts.load("italic 800 18px Jost").catch(() => {});
medidas(); volar(FIN(), 5.2);
window.Lotes = { pantalla: i => { v3.set(L[i].k[0], 0, -L[i].k[1]).project(cam); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; }, elegir, soltar, lotEn, get v() { return { ...V }; }, get anim() { return !!anim; }, L, set modo(m) { modo = m; pintarLotes(); pintarCons(); botones(); textos(); pedir(); } };
