/* Una décima de grado: gira la huella del colegio sobre el lote de Catastro y mira cuánto se mueve la esquina y cuándo pisa al vecino.
   Después, el otro error: las mismas coordenadas leídas en el sistema que no es. Todo se calcula aquí con la geometría real del ejercicio. */
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a, num = (v, d = 0) => v.toLocaleString(EN ? "en" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
if (EN) { document.documentElement.lang = "en"; document.title = "A tenth of a degree · Miguel Cubillos"; $("c").setAttribute("aria-label", "Plan of the school inside its lot"); }
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches && localStorage.getItem("motion") !== "1", RED = "#E2231A";
const D = await fetch("data/giro.json?v=2").then(r => r.json()), rel = new Image(); rel.src = "../assets/img/hero-relieve.webp";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, mix = (a, b, k) => a + (b - a) * k;
const c = $("c"), x = c.getContext("2d"), PIV = [-34.617, 31.837];                     // punto base del modelo (origen UTM pasado a este plano)
const LEJOS = D.piso.reduce((a, p) => Math.hypot(p[0] - PIV[0], p[1] - PIV[1]) > Math.hypot(a[0] - PIV[0], a[1] - PIV[1]) ? p : a), RAD = Math.hypot(LEJOS[0] - PIV[0], LEJOS[1] - PIV[1]);
const gira = (p, g) => { const a = -g * Math.PI / 180, X = p[0] - PIV[0], Y = p[1] - PIV[1]; return [PIV[0] + X * Math.cos(a) - Y * Math.sin(a), PIV[1] + X * Math.sin(a) + Y * Math.cos(a)]; };
const dentro = (p, r) => { let d = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) d = !d; return d; };
const alBorde = (p, r) => { let b = [1e9]; for (let i = 0; i < r.length - 1; i++) { const a = r[i], q = r[i + 1], dx = q[0] - a[0], dy = q[1] - a[1], u = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), z = [a[0] + u * dx, a[1] + u * dy], d = Math.hypot(p[0] - z[0], p[1] - z[1]); if (d < b[0]) b = [d, z]; } return b; };
function medir(g) {                                                                      // distancia con signo al lindero: negativa = adentro del vecino
  const P = D.piso.map(p => gira(p, g)); let peor = null;
  for (const p of P) { const f = !dentro(p, D.lote), [d, z] = alBorde(p, D.lote), s = f ? -d : d; if (!peor || s < peor.s) peor = { s, p, z }; }
  if (peor.s > 0) for (const q of D.lote) { const [d, z] = alBorde(q, P); if (d < peor.s) peor = { s: dentro(q, P) ? -d : d, p: z, z: q }; }
  return { P, ...peor, mov: 2 * RAD * Math.sin(Math.abs(g) * Math.PI / 360) };
}
let cruce = [null, null]; for (const s of [1, -1]) for (let g = 0; g <= 300; g++) if (medir(s * g / 100).s < 0) { cruce[s > 0 ? 0 : 1] = s * g / 100; break; }

/* ---------- casos del sistema equivocado (medidos con arcpy, distancias geodésicas) ---------- */
const R0 = 6378137, merc = (la, lo) => [R0 * lo * Math.PI / 180, R0 * Math.log(Math.tan(Math.PI / 4 + la * Math.PI / 360))], SITIO = [4.746, -74.087], REL = [-9026299, -7438658, -562076, 1400020];
const CASOS = [
  { la: .29713, lo: -77.65723, km: 632.1, a: ["UTM zona 18N", "UTM zone 18N"], b: ["MAGNA Colombia Bogotá", "MAGNA Colombia Bogota"], d: ["Cae en la frontera con Ecuador.", "It lands on the border with Ecuador."] },
  { la: 9.16818, lo: -70.463, km: 632, a: ["MAGNA Colombia Bogotá", "MAGNA Colombia Bogota"], b: ["UTM zona 18N", "UTM zone 18N"], d: ["Cae en Venezuela.", "It lands in Venezuela."] },
];
let W = 1, H = 1, dpr = 1, g = 0, meta = 0, viaje = 0, destino = 0, caso = 0, vuelo = 0, M = medir(0), giro = false;
const CJ = [0, 1].flatMap(i => { const v = D.piso.map(p => p[i]); return [Math.min(...v), Math.max(...v)]; });   // la caja del edificio: x0, x1, y0, y1
const angN = Math.atan2(.3813465, .9244803);                                             // el norte de este plano está girado 22,4°
function medidas() { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); c.width = W * dpr; c.height = H * dpr; }
const camino = (r, f) => { x.beginPath(); r.forEach((p, i) => { const q = f(p); i ? x.lineTo(...q) : x.moveTo(...q); }); x.closePath(); };
function dibujar() {
  const aj = document.querySelector(".abajo").getBoundingClientRect(), lado = aj.left > W * .3, e = eio(viaje), ancho = !lado && W > H * 1.35, V0 = ancho ? 235 : 165, Vf = 2.5e6, z0 = $("t").getBoundingClientRect().bottom + 10, z1 = lado ? H - 10 : aj.top - 10, zh = Math.max(90, z1 - z0), Z = lado ? aj.left - 4 : W,   // en un teléfono, el dibujo va en lo que dejan libre el texto y los mandos
    rl = ancho ? Math.min(120, H * .17) : clamp(Math.min(zh * .24, Z * .14), 32, 110), anB = Z - 2 * rl - 58, kC = Math.min(anB / (CJ[1] - CJ[0]), (zh - 26) / (CJ[3] - CJ[2]), Z / V0),
    px = ancho ? W * .66 : mix(16 + anB / 2, Z * .5, e), py = ancho ? H * .45 : mix(z0 + (zh - 22) / 2, z0 + zh * .5, e), k = ancho ? Math.min(W * .68, H * 1.1) / (V0 * Math.pow(Vf / V0, e)) : kC * Math.pow(Math.min(Z, H * 1.1) / Vf / kC, e);
  const C0 = ancho ? [-18, 2] : [(CJ[0] + CJ[1]) / 2, (CJ[2] + CJ[3]) / 2], rot = angN * clamp(e * 3, 0, 1), cs = Math.cos(rot), sn = Math.sin(rot), q = CASOS[caso], S = merc(...SITIO), T = merc(q.la, q.lo), cen = [(S[0] + T[0]) / 2 - S[0], S[1] - (S[1] + T[1]) / 2], ce = clamp((e - .55) / .45, 0, 1);
  const f = p => { const X = p[0] - mix(C0[0], 0, clamp(e * 2, 0, 1)), Y = p[1] - mix(C0[1], 0, clamp(e * 2, 0, 1)); return [px + (X * cs - Y * sn - cen[0] * ce) * k, py + (X * sn + Y * cs - cen[1] * ce) * k]; };
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = "#0b0b0b"; x.fillRect(0, 0, W, H);
  if (e > .3 && rel.complete && rel.naturalWidth) { x.globalAlpha = clamp((e - .4) / .35, 0, 1); x.drawImage(rel, px + (REL[0] - S[0] - cen[0] * ce) * k, py + (S[1] - REL[3] - cen[1] * ce) * k, (REL[1] - REL[0]) * k, (REL[3] - REL[2]) * k); x.globalAlpha = 1; }
  const cerca = 1 - clamp(e * 4, 0, 1);
  if (cerca > 0) {
    x.globalAlpha = cerca; x.lineWidth = 1; x.strokeStyle = "#4a4a4a"; for (const l of D.lotes) { camino(l, f); x.stroke(); }
    x.fillStyle = "#262626"; for (const b of D.constr) { camino(b, f); x.fill(); }
    const mal = M.s < 0; camino(D.lote, f); x.fillStyle = "rgba(255,255,255,.07)"; x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke();
    if (g) { camino(D.piso, f); x.setLineDash([6, 6]); x.lineWidth = 1.5; x.strokeStyle = "rgba(255,255,255,.75)"; x.stroke(); x.setLineDash([]); }
    camino(M.P, f); x.fillStyle = mal ? RED : "#f4f4f2"; x.fill();
    const b = f(PIV); x.fillStyle = RED; x.beginPath(); x.arc(...b, 8, 0, 7); x.fill(); x.lineWidth = 3; x.strokeStyle = "#0b0b0b"; x.stroke();
    x.font = "600 13px Archivo"; x.fillStyle = "#fff"; x.textAlign = "right"; if (ancho) x.fillText(t("punto base", "base point"), b[0] - 14, b[1] + 5); else { x.textAlign = "left"; x.fillText(t("punto base", "base point"), Math.max(16, b[0] - 8), b[1] + 24); }
    const l = f(gira(LEJOS, g)); x.strokeStyle = RED; x.lineWidth = 4; x.beginPath(); x.arc(...l, 11, 0, 7); x.stroke();
    // lupa en el punto más cercano al lindero
    const r = rl, z = r / 1.9, o = [M.p[0], M.p[1]], a = f(o), L = ancho ? [W - r - 44, H * .3] : [Z - r - 16, z0 + r + 2];
    x.strokeStyle = "rgba(255,255,255,.6)"; x.lineWidth = 1.5; x.beginPath(); x.arc(...a, 9, 0, 7); x.moveTo(a[0], a[1]); x.lineTo(L[0], L[1]); x.stroke();
    x.save(); x.beginPath(); x.arc(...L, r, 0, 7); x.clip(); x.fillStyle = "#151515"; x.fill(); const h = p => { const X = p[0] - o[0], Y = p[1] - o[1]; return [L[0] + X * z, L[1] + Y * z]; };
    camino(D.lote, h); x.fillStyle = "#3a3a3a"; x.fill(); camino(M.P, h); x.fillStyle = mal ? RED : "#f4f4f2"; x.fill(); if (g) { camino(D.piso, h); x.setLineDash([5, 5]); x.strokeStyle = "#999"; x.lineWidth = 1.5; x.stroke(); x.setLineDash([]); }
    camino(D.lote, h); x.strokeStyle = "#fff"; x.lineWidth = 4; x.stroke(); x.beginPath(); x.moveTo(...h(M.p)); x.lineTo(...h(M.z)); x.strokeStyle = mal ? "#000" : RED; x.lineWidth = 5; x.stroke(); x.restore();
    x.beginPath(); x.arc(...L, r, 0, 7); x.strokeStyle = mal ? RED : "#fff"; x.lineWidth = 4; x.stroke(); x.globalAlpha = 1;
    $("lupaT").style.left = ancho ? L[0] + "px" : ""; $("lupaT").style.top = L[1] + r + (ancho ? 10 : 6) + "px"; $("lupaT").style.right = ancho ? "" : W - Z + 4 + "px"; $("lupaT").style.width = ancho ? "" : 2 * r + 24 + "px"; $("lupaT").classList.toggle("der", !ancho); $("lupaT").style.opacity = cerca;
  } else $("lupaT").style.opacity = 0;
  if (e > .2) {
    const a = [px - cen[0] * ce * k, py - cen[1] * ce * k], n = eio(vuelo), b = [px + (T[0] - S[0] - cen[0] * ce) * k, py + (S[1] - T[1] - cen[1] * ce) * k], m = [mix(a[0], b[0], n), mix(a[1], b[1], n) - Math.sin(n * Math.PI) * 50];
    x.globalAlpha = clamp((e - .2) * 4, 0, 1); x.fillStyle = "#fff"; x.beginPath(); x.arc(...a, 7, 0, 7); x.fill();
    if (n > 0) { x.strokeStyle = "#fff"; x.lineWidth = 3; x.beginPath(); x.moveTo(...a); for (let i = 1; i <= 30; i++) { const u = n * i / 30; x.lineTo(mix(a[0], b[0], u), mix(a[1], b[1], u) - Math.sin(u * Math.PI) * 50); } x.stroke(); }
    x.save(); x.translate(...m); x.rotate(n * 9.42); x.fillStyle = RED; x.fillRect(-12, -8, 24, 16); x.restore();
    x.font = "italic 800 18px Jost"; x.fillStyle = "#fff"; x.textAlign = "left"; x.shadowColor = "#000"; x.shadowBlur = 8; x.fillText(t("Su lote, Suba", "Its lot, Suba"), a[0] + 16, a[1] + 6); if (n > .95) x.fillText(t("Aquí cayó", "It landed here"), b[0] + 20, b[1] + 6); x.shadowBlur = 0; x.globalAlpha = 1;
  }
}
function textos() {
  const a = Math.abs(g), mal = M.s < 0 && !destino; document.body.classList.toggle("rojo", mal);
  if (destino) {
    const q = CASOS[caso], k = EN ? 1 : 0; $("h").textContent = t("El otro error: el sistema que no es", "The other error: the wrong system"); $("n").innerHTML = num(q.km * eio(vuelo)) + " KM<i>.</i>";
    $("t").textContent = t(`Las mismas coordenadas en ${q.a[0]}, leídas como ${q.b[0]}. ${q.d[0]} Este da risa porque se ve. El de la décima de grado no se ve.`, `The same coordinates in ${q.a[1]}, read as ${q.b[1]}. ${q.d[1]} This one is funny because you can see it. The tenth of a degree you cannot see.`); return;
  }
  $("h").textContent = a < .005 ? t("El colegio está bien puesto. Gíralo.", "The school is in the right place. Turn it.") : t(`Un giro de ${num(a, 2)}° mueve la esquina`, `A ${num(a, 2)}° turn moves the corner`);
  $("n").innerHTML = (M.mov < 1 ? num(M.mov * 100) + " CM" : num(M.mov, 2) + " M") + "<i>.</i>"; $("gv").textContent = num(g, 2) + "°";
  $("t").textContent = mal ? t(`Ya se metió ${num(-M.s * 100)} cm en el lote vecino. En el modelo todo sigue viéndose perfecto.`, `It is already ${num(-M.s * 100)} cm inside the neighbour's lot. In the model everything still looks perfect.`)
    : a < .005 ? t("Hay un lindero a menos de un metro. ¿Cuánto puedes girarlo antes de pisar al vecino?", "There is a boundary less than one metre away. How far can you turn it before you step on the neighbour?") : a <= .12 ? t("En el plano no se nota. En la obra ya está fundido.", "You cannot see it on the plan. On site, the concrete is already poured.") : t("Mira la lupa: ahí se acaba el lote.", "Look at the lens: the lot ends there.");
  $("lupaT").textContent = mal ? t(`${num(-M.s * 100)} cm por fuera`, `${num(-M.s * 100)} cm outside`) : t(`${num(M.s * 100)} cm al lindero`, `${num(M.s * 100)} cm to the boundary`);
}
const boton = (txt, fn, cl = "") => { const b = document.createElement("button"); b.type = "button"; b.className = "b " + cl; b.textContent = txt; b.onclick = fn; return b; };
function botones() {
  $("ctrl").hidden = !!destino;
  if (destino) $("fila").replaceChildren(boton(t("Volver al lote", "Back to the lot"), () => ir(0), "r"), boton(t("Probar al revés", "Try the other way"), () => { caso = 1 - caso; vuelo = 0; textos(); }, "s"));
  else $("fila").replaceChildren(boton("0,1°".replace(",", EN ? "." : ","), () => poner(.1), "s"), boton(t("Norte de cuadrícula", "Grid north"), () => { poner(-.09); nota = 1; }, "s"), boton("1°", () => poner(1), "s"), boton(t("Cambiar el sistema de coordenadas", "Change the coordinate system"), () => ir(1), "r"));
}
let nota = 0; const poner = v => { nota = 0; meta = v; giro = true; pedir(); }, ir = v => { destino = v; vuelo = 0; botones(); textos(); pedir(); };
$("gl").textContent = t("Gira el edificio sobre su punto base", "Turn the building around its base point");
$("lim").textContent = t("Modelo de ejercicio sobre un lote real. Lotes y construcciones: Catastro Bogotá (UAECD), datos abiertos. El ejercicio supone el lote vacío. No es un concepto de norma. Norte de cuadrícula: en Origen Nacional se aparta 0,09° del verdadero en este sitio.", "Training model on a real lot. Lots and buildings: Catastro Bogotá (UAECD), open data. The exercise assumes an empty lot. Not a planning opinion. Grid north: in Origen Nacional it is 0.09° away from true north at this site.");
$("g").addEventListener("input", e => { meta = g = e.target.value / 100; giro = false; M = medir(g); textos(); pedir(); });
let quita = null; c.addEventListener("pointerdown", e => { if (destino) return; quita = [e.clientX, meta]; c.setPointerCapture(e.pointerId); }); c.addEventListener("pointermove", e => { if (!quita) return; meta = g = clamp(quita[1] + (e.clientX - quita[0]) / W * 5, -3, 3); $("g").value = g * 100; giro = false; M = medir(g); textos(); pedir(); }); for (const v of ["pointerup", "pointercancel"]) c.addEventListener(v, () => quita = null);
addEventListener("keydown", e => { if (e.key === "Escape") parent.postMessage("vivo:cerrar", location.origin); });
let vivo = 0, antes = 0; const pedir = () => { if (!vivo) { vivo = 1; antes = performance.now(); requestAnimationFrame(cuadro); } };
function cuadro(h) {
  const dt = Math.min(.05, (h - antes) / 1000) * (calma ? 1e3 : 1); antes = h; let sigue = false;
  if (giro && Math.abs(meta - g) > .0005) { const d = meta - g; g += Math.sign(d) * Math.min(Math.abs(d), Math.max(.0015, Math.abs(d) * 5 * dt)); $("g").value = g * 100; M = medir(g); textos(); sigue = true; } else if (giro) { g = meta; giro = false; M = medir(g); textos(); }
  if (viaje !== destino) { viaje = clamp(viaje + Math.sign(destino - viaje) * dt / 2.4, 0, 1); sigue = true; } else if (destino && vuelo < 1) { vuelo = Math.min(1, vuelo + dt / 1.6); textos(); sigue = true; }
  dibujar(); if (sigue) requestAnimationFrame(cuadro); else vivo = 0;
}
addEventListener("resize", () => { medidas(); dibujar(); }); rel.onload = () => dibujar(); medidas(); botones(); textos(); await document.fonts.load("italic 800 18px Jost"); dibujar(); if (!calma) setTimeout(() => { if (!g && !destino) poner(.1); }, 1400);
window.Giro = { poner, ir, cruce, get m() { return { g, s: M.s, mov: M.mov, RAD, LEJOS }; } };
