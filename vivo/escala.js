/* ¿Cuánto mide un centímetro? La ortofoto de Bogotá dibujada a escala de verdad en la pantalla, con una regla roja.
   Primero se calibra la pantalla con una tarjeta bancaria (8,56 cm, norma ISO/IEC 7810 ID-1); sin eso se usa el supuesto
   del navegador (96 px por pulgada). Luego se acerca el mapa y se ve por qué el rótulo «1:25.000» deja de ser verdad
   y la barra de escala no. Ortofoto 2025: SDP / IDECA (CC BY 4.0). */
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a;
const num = (v, d = 0) => v.toLocaleString(EN ? "en" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches && localStorage.getItem("motion") !== "1", RED = "#E2231A";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/* ---------- la foto ----------
   Cinco ortofotos cuadradas de 1.200 px centradas en la estación Calle 72 (lon −74,06169, lat 4,66055), en Web Mercator.
   assets/descenso.js les da 27.000, 9.000, 3.000, 1.000 y 330 m de Mercator; comparadas con las capas exportadas en EPSG:3857
   (tools/lab/video-bajada/hd/capas.py) cada una mide en realidad 1,010 veces eso (correlación 0,998 en la de 1.000 m).
   En Mercator el metro de mapa vale cos(lat) metros de terreno: a 4,66° N cada metro de terreno se ve 1,0033 veces más grande. */
const LAT = 4.66055, MERC = 1 / Math.cos(LAT * Math.PI / 180), AJUSTE = 1.010;
const ANCHOS = [27000, 9000, 3000, 1000, 330], LADO = ANCHOS.map(a => a * AJUSTE / MERC), PX = 1200;   // metros de terreno por lado
const fotos = ANCHOS.map((_, i) => { const im = new Image(); im.decoding = "async"; im.src = `../assets/img/descenso/${i + 1}.webp`; im.onload = () => pedir(); return im; });

/* ---------- la pantalla ---------- */
const BASE = 96 / 2.54;                                              // px CSS por cm que supone el navegador
function leerCal() {
  const v = parseFloat(localStorage.getItem("escala.pxcm")), d = parseFloat(localStorage.getItem("escala.dpr")) || devicePixelRatio || 1;
  return v > 5 && v < 400 ? v * d / (devicePixelRatio || 1) : 0;    // si cambió el zoom del navegador, el px CSS cambió de tamaño
}
let pxcm = leerCal() || BASE, calibrado = !!leerCal();
const ESCALAS = [5000, 10000, 25000, 50000];
let S = 25000, z = 1, zMeta = 1, off = [0, 0], W = 1, H = 1, dpr = 1, zona = [0, 1], A = [0, 0], B = [0, 0], pend = null;
const c = $("c"), x = c.getContext("2d");
const mpp = () => S / z / pxcm / 100;                               // metros de terreno por px CSS
let bajo = false, tocada = false, lado = 0, pisoL = 0; const centro = () => [(lado || W) / 2, (zona[0] + zona[1]) / 2];
const aPantalla = p => { const [cx, cy] = centro(), m = mpp(); return [cx + (p[0] - off[0]) / m, cy - (p[1] - off[1]) / m]; };
const aTerreno = q => { const [cx, cy] = centro(), m = mpp(); return [off[0] + (q[0] - cx) * m, off[1] - (q[1] - cy) * m]; };
const sig = (v, n = 3) => { if (!v) return 0; const k = Math.pow(10, Math.floor(Math.log10(Math.abs(v))) - n + 1); return Math.round(v / k) * k; };
const esc = v => "1:" + num(sig(v));
const metros = (m, mayus) => { const s = m >= 10000 ? num(m / 1000, 1) + "\u00a0km" : num(sig(m)) + "\u00a0m"; return mayus ? s.toUpperCase() : s; };
const cmDe = () => Math.hypot(B[0] - A[0], B[1] - A[1]) / pxcm;

function medidas() {
  W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
  zona = [$("t").getBoundingClientRect().bottom + 8, $("abajo").getBoundingClientRect().top - 8];
  const aj = $("abajo").getBoundingClientRect(); lado = aj.left > W * .3 ? aj.left : 0; if (lado) zona[1] = H - 8; pisoL = zona[1]; bajo = lado > 0 || W < 700 && zona[1] - zona[0] < 330; if (bajo) zona[1] -= 42;   // en un teléfono el rótulo de la escala va en una sola línea
}
function regla4() { const [cx, cy] = centro(), l = 4 * pxcm, y = cy + (bajo ? 50 : Math.min(56, (zona[1] - zona[0]) * .18)); A = [cx - l / 2, y]; B = [cx + l / 2, y]; pend = null; tocada = false; }   // un poco abajo, para no tapar la estación
function acotar() { const r = LADO[0] / 2 * .92; off = [clamp(off[0], -r, r), clamp(off[1], -r, r)]; }

/* ---------- dibujo ---------- */
function dibujar() {
  x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = "#0b0b0b"; x.fillRect(0, 0, W, H); x.imageSmoothingQuality = "high";
  const m = mpp();
  fotos.forEach((im, i) => {                                         // de la más gruesa a la más fina: la fina tapa a la gruesa donde la hay
    if (!im.complete || !im.naturalWidth) return; const l = LADO[i] / m; if (l < 4) return;
    const [sx, sy] = aPantalla([-LADO[i] / 2, LADO[i] / 2]); x.drawImage(im, sx, sy, l, l);
  });
  const est = aPantalla([0, 0]);                                     // la estación, para ubicarse
  x.strokeStyle = "#fff"; x.lineWidth = 2.5; x.beginPath(); x.arc(est[0], est[1], 7, 0, 7); x.stroke();
  x.font = "600 13px Archivo"; x.fillStyle = "#fff"; x.textAlign = "left"; x.shadowColor = "#000"; x.shadowBlur = 6;
  x.fillText(t("Estación Calle 72", "Calle 72 station"), est[0] + 12, est[1] + (bajo ? -4 : 4)); x.shadowBlur = 0;
  leyenda(); regla();
  if (pend) { const p = aPantalla(pend); x.strokeStyle = RED; x.lineWidth = 4; x.beginPath(); x.arc(p[0], p[1], 10, 0, 7); x.stroke(); x.fillStyle = RED; x.beginPath(); x.arc(p[0], p[1], 3, 0, 7); x.fill(); }
}
// el rótulo dice la escala elegida y no cambia; la barra se dibuja con el mapa y crece con él
function leyenda() {
  const barM = S * 2 / 100, l = barM / mpp(), x0 = Math.max(16, W < 700 ? 18 : W * .026), y0 = $("abajo").getBoundingClientRect().top - 26, falso = Math.abs(z - 1) > .004;
  if (bajo) {
    const y = pisoL, rt = t("Escala ", "Scale ") + esc(S), m = metros(barM); x.font = "italic 800 17px Jost"; const w = x.measureText(rt).width, x1 = x0 + w + 16; x.font = "600 12px Archivo"; const wm = x.measureText(m).width;
    x.fillStyle = "rgba(11,11,11,.82)"; x.fillRect(x0 - 12, y - 34, Math.min((lado || W) - x0 + 6, w + l + wm + 48), 34); x.textAlign = "left"; x.fillStyle = "#fff"; x.fillText(m, x1 + l + 8, y - 12);
    x.save(); x.beginPath(); x.rect(x1 - 1, y - 24, W - x1 - 12, 14); x.clip(); for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? "#0b0b0b" : "#fff"; x.fillRect(x1 + l * i / 4, y - 21, l / 4, 8); } x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.strokeRect(x1, y - 21, l, 8); x.restore();
    x.font = "italic 800 17px Jost"; x.fillStyle = falso ? "#a8a8a8" : "#fff"; x.fillText(rt, x0, y - 11); if (falso) { x.strokeStyle = RED; x.lineWidth = 3; x.beginPath(); x.moveTo(x0 - 3, y - 17); x.lineTo(x0 + w + 3, y - 17); x.stroke(); }
    return;
  }
  x.font = "italic 800 17px Jost"; const rot = t("Escala ", "Scale ") + esc(S), wr = x.measureText(rot).width, ancho = Math.max(wr, l + 40) + 24;
  x.fillStyle = "rgba(11,11,11,.82)"; x.fillRect(x0 - 12, y0 - 62, ancho, 76);
  x.fillStyle = falso ? "#a8a8a8" : "#fff"; x.textAlign = "left"; x.fillText(rot, x0, y0 - 38);
  if (falso) { x.strokeStyle = RED; x.lineWidth = 3; x.beginPath(); x.moveTo(x0 - 3, y0 - 44); x.lineTo(x0 + wr + 3, y0 - 44); x.stroke(); }
  for (let i = 0; i < 4; i++) { x.fillStyle = i % 2 ? "#0b0b0b" : "#fff"; x.fillRect(x0 + l * i / 4, y0 - 14, l / 4, 8); }
  x.strokeStyle = "#fff"; x.lineWidth = 1.5; x.strokeRect(x0, y0 - 14, l, 8);
  x.font = "600 12px Archivo"; x.fillStyle = "#fff"; x.fillText("0", x0 - 3, y0 + 8); x.fillText(metros(barM), x0 + l - 8, y0 + 8);
}
function regla() {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  x.save(); x.translate(A[0], A[1]); x.rotate(a);
  x.fillStyle = RED; x.fillRect(0, -15, L, 30); x.strokeStyle = "#0b0b0b"; x.lineWidth = 1; x.strokeRect(0, -15, L, 30);
  x.strokeStyle = "#fff"; x.lineWidth = 1; x.beginPath();
  const mm = pxcm / 10, paso = mm >= 3 ? 1 : 5;
  for (let i = 0; i * mm <= L + .01; i += paso) { const h = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5; x.moveTo(i * mm, -15); x.lineTo(i * mm, -15 + h); }
  x.stroke(); x.fillStyle = "#fff"; x.font = "700 11px Archivo"; x.textAlign = "center";
  const cada = pxcm < 22 ? 2 : 1; for (let k = cada; k * pxcm <= L - 12; k += cada) x.fillText(num(k), k * pxcm, 11);   // sin el 0 ni el último: ahí van las puntas
  x.restore();
  for (const p of [A, B]) { x.fillStyle = "#fff"; x.beginPath(); x.arc(p[0], p[1], 9, 0, 7); x.fill(); x.strokeStyle = RED; x.lineWidth = 4; x.stroke(); }
  // lo que mide, al lado de la regla y del lado que no tapa
  const g = cmDe() * S / z / 100, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, nx = -dy / (L || 1), ny = dx / (L || 1), s = ny > 0 ? -1 : 1;
  x.font = "italic 800 20px Jost"; x.textAlign = "center"; x.fillStyle = "#fff"; x.shadowColor = "#000"; x.shadowBlur = 8;
  x.fillText(metros(g), mx + nx * 34 * s, my + ny * 34 * s + 7); x.shadowBlur = 0;
}

/* ---------- textos ---------- */
function textos() {
  const cm = cmDe(), Sr = S / z, g = cm * Sr / 100, falso = Math.abs(z - 1) > .004;
  $("n").innerHTML = metros(g, true).replace(/ (K?M)$/, " $1") + "<i>.</i>";
  const linea = t(`En el mapa: <b>${num(cm, 1)} cm</b> · En el terreno: <b>${metros(g)}</b>.`, `On the map: <b>${num(cm, 1)} cm</b> · On the ground: <b>${metros(g)}</b>.`);
  let r;
  if (pend) r = t("Toca el segundo punto.", "Tap the second point.");
  else if (falso) r = t(`El rótulo sigue diciendo ${esc(S)} y ya es falso: 1 cm son ${metros(Sr / 100)} (${esc(Sr)}). La barra creció con el mapa y sigue midiendo bien. Por eso los mapas web usan barra.`,
    `The label still says ${esc(S)} and it is now false: 1 cm is ${metros(Sr / 100)} (${esc(Sr)}). The bar grew with the map and still measures right. That is why web maps use a bar.`);
  else r = t(`A ${esc(S)}, 1 cm son ${metros(S / 100)}.`, `At ${esc(S)}, 1 cm is ${metros(S / 100)}.`) + " " + (calibrado ? t("Pantalla calibrada.", "Screen calibrated.") : t("Sin calibrar: la escala es aproximada.", "Not calibrated: the scale is approximate."));
  $("t").innerHTML = linea + " " + r;
  // píxel de la foto más fina bajo el centro de la pantalla
  const p = aTerreno(centro()); let i = 0; LADO.forEach((l, k) => { if (Math.abs(p[0]) < l / 2 && Math.abs(p[1]) < l / 2) i = k; });
  $("lim").textContent = t(`Exacto solo si calibras: sin calibrar se supone lo del navegador, 96 px por pulgada. La ortofoto viene en Web Mercator, que a 4,66° N agranda ×1,0033; ya está corregido. Píxel de la foto aquí: ${num(LADO[i] / PX, 2)} m. Si cambias de pantalla, calibra otra vez. Ortofoto 2025: SDP / IDECA (CC BY 4.0).`,
    `Exact only if you calibrate: otherwise the browser's 96 px per inch is assumed. The orthophoto is in Web Mercator, which enlarges ×1.0033 at 4.66° N; already corrected. Photo pixel here: ${num(LADO[i] / PX, 2)} m. On another screen, calibrate again. Orthophoto 2025: SDP / IDECA (CC BY 4.0).`);
  document.querySelectorAll("#esc .b").forEach(b => b.setAttribute("aria-pressed", String(+b.dataset.s === S && !falso)));
  $("zoom").textContent = falso ? t("Sin zoom", "No zoom") : t("Acércate", "Zoom in");
}

/* ---------- controles ---------- */
const boton = (txt, fn, cl = "s") => { const b = document.createElement("button"); b.type = "button"; b.className = "b " + cl; b.textContent = txt; b.onclick = fn; return b; };
$("esc").replaceChildren(...ESCALAS.map(s => { const b = boton(esc(s), () => { S = s; z = zMeta = 1; acotar(); todo(); }); b.dataset.s = s; return b; }));
const bz = boton("", () => { zMeta = Math.abs(z - 1) > .004 ? 1 : 2; if (calma) { zoomA(zMeta, centro()); todo(); } else pedir(); }, "r"); bz.id = "zoom";
$("fila").replaceChildren(boton(t("Calibrar", "Calibrate"), abrirCal), boton(t("Regla 4 cm", "4 cm ruler"), () => { regla4(); todo(); }), bz);
function zoomA(nz, q) { const p = aTerreno(q); z = clamp(nz, .6, 4); const [cx, cy] = centro(), m = mpp(); off = [p[0] - (q[0] - cx) * m, p[1] + (q[1] - cy) * m]; acotar(); }

/* arrastrar el mapa, las puntas o la regla; tocar dos puntos para medir; pellizcar o la rueda para acercar */
const ptr = new Map(); let modo = null, ini = null, pinza = null;
const aSeg = (p) => { const dx = B[0] - A[0], dy = B[1] - A[1], u = clamp(((p[0] - A[0]) * dx + (p[1] - A[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); return Math.hypot(p[0] - A[0] - u * dx, p[1] - A[1] - u * dy); };
c.addEventListener("pointerdown", e => {
  c.setPointerCapture(e.pointerId); const p = [e.clientX, e.clientY]; ptr.set(e.pointerId, p);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()]; pinza = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z, p: aTerreno([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]) }; modo = "pinza"; zMeta = z; return; }
  if (ptr.size > 2) return;
  const tol = e.pointerType === "touch" ? 26 : 16;
  modo = Math.hypot(p[0] - B[0], p[1] - B[1]) < tol ? "b" : Math.hypot(p[0] - A[0], p[1] - A[1]) < tol ? "a" : aSeg(p) < 18 ? "regla" : "mapa";
  ini = { p, t: performance.now(), A: [...A], B: [...B], off: [...off], lejos: 0 }; c.classList.add("mueve");
});
c.addEventListener("pointermove", e => {
  if (!ptr.has(e.pointerId)) return; const p = [e.clientX, e.clientY]; ptr.set(e.pointerId, p);
  if (modo === "pinza" && ptr.size >= 2) {
    const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), q = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    z = zMeta = clamp(pinza.z * d / (pinza.d || 1), .6, 4); const [cx, cy] = centro(), m = mpp(); off = [pinza.p[0] - (q[0] - cx) * m, pinza.p[1] + (q[1] - cy) * m]; acotar(); todo(); return;
  }
  if (!ini) return; const dx = p[0] - ini.p[0], dy = p[1] - ini.p[1]; ini.lejos = Math.max(ini.lejos, Math.hypot(dx, dy));
  if (modo !== "mapa") tocada = true;
  if (modo === "a") A = [ini.A[0] + dx, ini.A[1] + dy]; else if (modo === "b") B = [ini.B[0] + dx, ini.B[1] + dy];
  else if (modo === "regla") { A = [ini.A[0] + dx, ini.A[1] + dy]; B = [ini.B[0] + dx, ini.B[1] + dy]; }
  else if (modo === "mapa") { const m = mpp(); off = [ini.off[0] - dx * m, ini.off[1] + dy * m]; acotar(); }
  todo();
});
function suelta(e) {
  if (!ptr.has(e.pointerId)) return; ptr.delete(e.pointerId);
  if (modo === "pinza") { if (!ptr.size) modo = null; ini = null; return; }
  if (modo === "mapa" && ini && ini.lejos < 8 && performance.now() - ini.t < 600 && e.type === "pointerup") tocar(ini.p);
  modo = null; ini = null; c.classList.remove("mueve");
}
c.addEventListener("pointerup", suelta); c.addEventListener("pointercancel", suelta);
function tocar(q) { tocada = true;
  if (!pend) { pend = aTerreno(q); todo(); return; }
  A = aPantalla(pend); B = [...q]; pend = null; todo();
}
c.addEventListener("wheel", e => { e.preventDefault(); zMeta = z * Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0015)); zoomA(zMeta, [e.clientX, e.clientY]); zMeta = z; todo(); }, { passive: false });
addEventListener("keydown", e => { if (e.key === "Escape") { if (!$("cal").hidden) cerrarCal(); else if (pend) { pend = null; todo(); } else parent.postMessage("vivo:cerrar", location.origin); } });

/* ---------- calibrar con una tarjeta ---------- */
const TARJ = [8.56, 5.398];                                          // ISO/IEC 7810 ID-1, en cm
let calPx = pxcm;
function abrirCal() { calPx = pxcm; $("cal").hidden = false; ponCal(); $("calr").focus(); }
function cerrarCal() { $("cal").hidden = true; }
function ponCal() {
  const r = $("calz").getBoundingClientRect(), alto = r.height > r.width, lmax = Math.max(r.width, r.height) * .98, cmax = Math.min(r.width, r.height) * .98;
  const tope = Math.max(20, Math.min(lmax / TARJ[0], cmax / TARJ[1])); $("calr").max = tope.toFixed(2); calPx = clamp(calPx, 15, tope); $("calr").value = calPx;
  const L = TARJ[0] * calPx, C = TARJ[1] * calPx, tj = $("tarjeta").style; tj.width = (alto ? C : L) + "px"; tj.height = (alto ? L : C) + "px"; tj.borderRadius = .318 * calPx + "px";
  $("tarjl").textContent = num(TARJ[0], 2) + " cm"; $("tarjl").style.transform = alto ? "rotate(-90deg)" : "";
  $("calv").textContent = t(`${num(calPx, 1)} px por cm (el navegador supone ${num(BASE, 1)}).`, `${num(calPx, 1)} px per cm (the browser assumes ${num(BASE, 1)}).`);
}
$("calh").textContent = t("Calibra tu pantalla", "Calibrate your screen");
$("calt").textContent = t("Pon una tarjeta bancaria (8,56 × 5,40 cm) contra la pantalla y ajusta el rectángulo hasta que coincida con sus bordes.", "Hold a bank card (8.56 × 5.40 cm) against the screen and adjust the rectangle until it matches its edges.");
$("calr").addEventListener("input", e => { calPx = +e.target.value; ponCal(); });
$("menos").onclick = () => { calPx -= .1; ponCal(); }; $("mas").onclick = () => { calPx += .1; ponCal(); };
$("menos").setAttribute("aria-label", t("Más pequeño", "Smaller")); $("mas").setAttribute("aria-label", t("Más grande", "Larger")); $("calr").setAttribute("aria-label", t("Tamaño del rectángulo", "Rectangle size"));
$("calf").replaceChildren(
  boton(t("Guardar", "Save"), () => { const k = pxcm; pxcm = calPx; calibrado = true; localStorage.setItem("escala.pxcm", pxcm.toFixed(3)); localStorage.setItem("escala.dpr", String(devicePixelRatio || 1)); escalarRegla(k); cerrarCal(); todo(); }, "r"),
  boton(t("Cancelar", "Cancel"), cerrarCal),
  boton(t("Quitar la calibración", "Remove calibration"), () => { const k = pxcm; localStorage.removeItem("escala.pxcm"); localStorage.removeItem("escala.dpr"); pxcm = BASE; calibrado = false; escalarRegla(k); cerrarCal(); todo(); }));
function escalarRegla(k) { const f = pxcm / k, m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; A = [m[0] + (A[0] - m[0]) * f, m[1] + (A[1] - m[1]) * f]; B = [m[0] + (B[0] - m[0]) * f, m[1] + (B[1] - m[1]) * f]; }

/* ---------- arranque ---------- */
let vivo = 0, antes = 0; const pedir = () => { if (!vivo) { vivo = 1; antes = performance.now(); requestAnimationFrame(cuadro); } };
function cuadro(h) {
  const dt = Math.min(.05, (h - antes) / 1000); antes = h; let sigue = false;
  if (Math.abs(zMeta - z) > .002 && !modo) { zoomA(z * Math.pow(zMeta / z, Math.min(1, dt * 4)), centro()); if (Math.abs(zMeta - z) < .003) zoomA(zMeta, centro()); textos(); sigue = true; }
  dibujar(); if (sigue) requestAnimationFrame(cuadro); else vivo = 0;
}
const todo = () => { textos(); pedir(); };
if (EN) { document.documentElement.lang = "en"; document.title = "How long is one centimetre? · Miguel Cubillos"; $("caja").href = "../index.html?lang=en#laboratorio"; c.setAttribute("aria-label", "Orthophoto of Bogotá around the Calle 72 Metro station, with a red ruler"); }
$("h").textContent = t("¿Cuánto mide un centímetro?", "How long is one centimetre?");
textos(); medidas(); regla4(); textos(); medidas();
addEventListener("resize", () => { const w0 = W; medidas(); if (W !== w0 || A[0] > W || B[0] > W || bajo && !tocada) regla4(); if (!$("cal").hidden) ponCal(); todo(); });
await document.fonts.load("italic 800 20px Jost"); await document.fonts.load("600 13px Archivo"); todo();
window.Escala = { get estado() { return { S, z, pxcm, calibrado, A: [...A], B: [...B], cm: cmDe(), terreno: cmDe() * S / z / 100, LADO, mpp: mpp() }; }, poner: s => { S = s; z = zMeta = 1; todo(); }, regla4: () => { regla4(); todo(); }, zoom: v => { zoomA(v, centro()); zMeta = z; todo(); } };
