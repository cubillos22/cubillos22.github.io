/* ¿Dónde empieza el rojo? Los mismos 123 promedios en dos mapas; lo único que cambia es en qué número empieza cada tono.
   Las franjas de abajo son la leyenda, el control y la fila de municipios a la vez: el borde entre dos franjas ES el corte. Datos: tools/cortes_datos.py */
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a, NS = "http://www.w3.org/2000/svg";
const num = (v, d = 0) => v.toLocaleString(EN ? "en-US" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" }), corto = v => Math.abs(v - Math.round(v)) < .05 ? num(Math.round(v)) : num(v, 1);
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
document.documentElement.classList.add(calma ? "calma" : "mueve"); if (EN) { document.documentElement.lang = "en"; document.title = "Where does red start? · Miguel Cubillos"; }
const sv = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const D = await fetch("data/cortes.json?v=1").then(r => r.json()), M = D.m.map(([n, p, e, d, x0, y0, x1, y1]) => ({ n, p, e, d, x0, y0, x1, y1 })), N = M.length, V = M.map(m => m.p);   // vienen de menor a mayor
const TONO = ["#ffffff", "#f3a7a3", "#E2231A", "#5e0a06"], TINTA = ["#0b0b0b", "#0b0b0b", "#ffffff", "#ffffff"], A = 204, Z = 300, HUECO = .5;

/* ---------- las reglas para cortar ---------- */
const clase = (p, c) => (p >= c[0]) + (p >= c[1]) + (p >= c[2]);
function saltos() {                                               // Jenks: de todos los cortes posibles, los que dejan menos diferencia dentro de cada tono
  const P = [0], Q = [0]; V.forEach((v, i) => { P.push(P[i] + v); Q.push(Q[i] + v * v); }); const s = (a, b) => Q[b] - Q[a] - (P[b] - P[a]) ** 2 / (b - a); let m = Infinity, r;
  for (let a = 1; a < N - 2; a++) for (let b = a + 1; b < N - 1; b++) { const x = s(0, a) + s(a, b); if (x < m) for (let c = b + 1; c < N; c++) { const y = x + s(b, c) + s(c, N); if (y < m) { m = y; r = [V[a], V[b], V[c]]; } } } return r;
}
const REGLA = {
  iguales: [1, 2, 3].map(i => V[0] + (V[N - 1] - V[0]) * i / 4), cantidad: [1, 2, 3].map(i => V[Math.floor(N * i / 4)]), saltos: saltos(), oscuro: [220, 230, 240], claro: [270, 280, 290]
}, NOM = { iguales: t("Rangos iguales", "Equal ranges"), cantidad: t("Igual cantidad", "Equal count"), saltos: t("Saltos naturales", "Natural breaks"), oscuro: t("Casi todo oscuro", "Nearly all dark"), claro: t("Casi todo claro", "Nearly all light"), tuyos: t("Tus cortes", "Your breaks") };
const CORTO = { iguales: t("Rangos", "Ranges"), cantidad: t("Cantidad", "Count"), saltos: t("Saltos", "Breaks"), oscuro: t("Oscuro", "Dark"), claro: t("Claro", "Light") };
const cual = c => Object.keys(REGLA).find(k => REGLA[k].every((v, i) => Math.abs(v - c[i]) < .06)) || "tuyos";
function tope(c) {                                                // con el otro mapa quieto, cuántos municipios pueden cambiar como mucho
  let f = [0, 0, 0, 0], i = 0; while (i < N) { let j = i; while (j < N && V[j] === V[i]) j++; const a = clase(V[i], c); let m = -1; f = f.map((v, k) => (m = Math.max(m, v)) + (k !== a ? j - i : 0)); i = j; } return Math.max(...f);
}

/* ---------- estado ---------- */
const mapa = [{ c: [...REGLA.iguales], v: [...REGLA.iguales] }, { c: [...REGLA.iguales], v: [...REGLA.iguales] }]; let act = 1, fc = [...REGLA.iguales], sel = -1, sobre = -1, ver = false, W = 0, H = 0, S = 0, tocado = false, tw = null, cuadro = 0;
const foco = () => sobre >= 0 ? sobre : sel, X = p => (p - A) / (Z - A) * W, inv = x => A + x / W * (Z - A);

/* ---------- las piezas ---------- */
const G = [0, 1].map(k => { const s = $("m" + k).querySelector("svg"); s.setAttribute("viewBox", `0 0 ${D.w} ${D.h}`); const P = M.map((m, i) => { const p = sv("path", { d: m.d, class: "p", "data-i": i }); s.append(p); return p; }), s1 = sv("path", { class: "s1" }), s2 = sv("path", { class: "s2" }); s.append(s1, s2); return { s, P, s1, s2, k: new Int8Array(N).fill(-1), et: $("m" + k).querySelector(".et") }; });
const FR = $("franja"), fr = TONO.map((c, i) => { const d = document.createElement("div"); d.className = "fr"; d.style.background = c; d.style.color = TINTA[i]; const b = document.createElement("b"), s = document.createElement("span"); d.append(b, s); FR.append(d); return { d, b, s, n: -1 }; });
const PI = sv("svg", { id: "pila", "aria-hidden": "true" }), EJE = [], SI = M.map((m, i) => { const p = sv("circle", { "data-i": i }); PI.append(p); return p; }), sk = new Int8Array(N).fill(-1), HI = [0, 1, 2].map(() => { const l = sv("polyline", { class: "hi" }); PI.append(l); return l; }), ARO = sv("circle", { class: "aro", r: 0 }); PI.append(ARO);
for (let p = 210; p < 300; p += 10) { const x = sv("text", {}); x.textContent = p; PI.insertBefore(x, HI[0]); EJE.push([p, x]); } FR.append(PI);
const TAG = [0, 1, 2].map(i => { const d = document.createElement("div"); d.className = "tag"; d.dataset.c = i; d.setAttribute("role", "slider"); d.tabIndex = 0; d.setAttribute("aria-label", t(`Corte ${i + 1}: dónde empieza ${["el rosado", "el rojo", "el rojo oscuro"][i]}`, `Break ${i + 1}: where ${["pink", "red", "dark red"][i]} starts`)); d.setAttribute("aria-valuemin", A); d.setAttribute("aria-valuemax", Z); d.append(document.createElement("b")); FR.append(d); return d; });
const POS = M.map(() => [0, 0]);
function monton() {                                               // la fila: cada municipio en su puntaje, encima del que ya estaba
  const base = H - (W < 700 ? 21 : 25), libre = base - (W < 700 ? 62 : Math.min(96, H * .4)); S = W < 700 ? 11 : clamp(W / 74, 13, 24);
  for (; S > 5; S -= .5) { let alto = 0; for (let i = 0; i < N; i++) { const x = X(V[i]), C = [S / 2]; let y = 0; const J = []; for (let j = i - 1; j >= 0; j--) { const dx = x - POS[j][0]; if (dx >= S) break; J.push([dx, POS[j][1]]); C.push(POS[j][1] + Math.sqrt(S * S - dx * dx)); } C.sort((a, b) => a - b); y = C.find(c => J.every(([dx, q]) => dx * dx + (c - q) ** 2 >= S * S - .01)); POS[i] = [x, y]; alto = Math.max(alto, y + S / 2); } if (alto <= libre) break; }
  SI.forEach((p, i) => { POS[i][1] = base - POS[i][1]; p.setAttribute("cx", POS[i][0].toFixed(2)); p.setAttribute("cy", POS[i][1].toFixed(2)); p.setAttribute("r", (S * .45).toFixed(2)); });
  for (const [p, x] of EJE) { x.setAttribute("x", X(p)); x.setAttribute("y", H - 7); const m = W < 700; x.style.display = m && (p / 10) % 2 ? "none" : ""; x.textContent = p === (m ? 280 : 290) ? p + t(" puntos", " points") : p; }
}

/* ---------- pintar ---------- */
const cuantos = c => { const n = [0, 0, 0, 0]; for (const v of V) n[clase(v, c)]++; return n; };
function pinta() {
  let cam = 0; const igual = M.map((m, i) => { const a = clase(m.p, mapa[0].v), b = clase(m.p, mapa[1].v); if (a !== b) cam++; [a, b].forEach((c, k) => { if (G[k].k[i] !== c) { G[k].k[i] = c; G[k].P[i].style.fill = TONO[c]; } }); return a === b; });
  if (ver) igual.forEach((g, i) => [G[0].P[i], G[1].P[i], SI[i]].forEach(p => p.classList.toggle("ig", g)));
  M.forEach((m, i) => { const c = clase(m.p, fc); if (sk[i] !== c) { sk[i] = c; SI[i].style.fill = TINTA[c]; } }); for (const [p, x] of EJE) { x.style.fill = TINTA[clase(p, fc)]; const m = x.textContent.length * 3.6 + 5; x.style.opacity = fc.some(c => Math.abs(X(c) - X(p)) < m) ? 0 : 1; }
  const n = cuantos(fc), B = [0, ...fc.map(X), W], grande = W < 700 ? 40 : clamp(H * .3, 48, 82);
  fr.forEach((f, i) => { const a = B[i], w = Math.max(0, B[i + 1] - a); f.d.style.transform = `translateX(${a}px)`; f.d.style.width = w + "px"; if (f.n !== n[i]) { f.n = n[i]; f.b.textContent = n[i]; f.an = f.b.offsetWidth; f.s.textContent = n[i] === 1 ? t("municipio", "town") : t("municipios", "towns"); f.sn = f.s.offsetWidth; } const e = Math.min(grande / 100, w * .92 / f.an); f.b.style.transform = `translateY(${W < 700 ? 6 : 8}px) scale(${e})`; f.b.style.opacity = e * 100 < 17 ? 0 : 1; const al = f.an * e + 6, hay = w > al + f.sn + 8; f.s.style.cssText = `left:${al}px;top:${(W < 700 ? 6 : 8) + e * 76}px;transform:translateY(-100%);opacity:${hay ? 1 : 0}`; });
  let q = fc.map(X); const an = TAG.map((d, i) => { const s = corto(fc[i]); if (d.te !== s) { d.te = s; d.firstChild.textContent = s; d.an = d.offsetWidth; } return d.an; }), T = [...q];   // etiquetas: cada una sobre su corte y, si se juntan, se reparten
  for (let k = 0; k < 12; k++) { for (let i = 0; i < 2; i++) { const f = (an[i] + an[i + 1]) / 2 + 3 - (T[i + 1] - T[i]); if (f > 0) { T[i] -= f / 2; T[i + 1] += f / 2; } } T.forEach((v, i) => { T[i] = clamp(v, an[i] / 2 + 2, W - an[i] / 2 - 2); }); }
  TAG.forEach((d, i) => { d.style.transform = `translateX(${(T[i] - an[i] / 2).toFixed(1)}px)`; HI[i].setAttribute("points", `${T[i].toFixed(1)},-6 ${q[i].toFixed(1)},4 ${q[i].toFixed(1)},${H}`); });
  $("k").textContent = cam; return cam;
}
function marca() {
  const i = foco(), m = M[i], R = $("rot"); G.forEach(g => { const d = m ? m.d : ""; g.s1.setAttribute("d", d); g.s2.setAttribute("d", d); }); R.hidden = !m; if (!m) { ARO.setAttribute("r", 0); return; }
  ARO.setAttribute("cx", POS[i][0]); ARO.setAttribute("cy", POS[i][1]); ARO.setAttribute("r", S * .5 + 5); ARO.style.stroke = TINTA[clase(m.p, fc)];
  const a = clase(m.p, mapa[0].c), b = clase(m.p, mapa[1].c); R.children[0].textContent = `${m.n}: ${num(m.p, 1)} ${t("puntos", "points")}`; R.children[1].textContent = `${num(m.e)} ${m.e === 1 ? t("estudiante", "student") : t("estudiantes", "students")}. ${a === b ? t("Mismo tono en los dos.", "Same color on both.") : t("Cambia de tono.", "It changes color.")}`;
  const c = $("mapas").getBoundingClientRect(), g = G[act].s.getBoundingClientRect(), e = Math.min(g.width / D.w, g.height / D.h), ox = g.left - c.left + (g.width - D.w * e) / 2, oy = g.top - c.top + (g.height - D.h * e) / 2, w = R.offsetWidth, h = R.offsetHeight, cx = ox + (m.x0 + m.x1) / 2 * e; let y = oy + m.y0 * e - h - 9; if (y < 2) y = oy + m.y1 * e + 9;
  R.style.transform = `translate(${clamp(cx - w / 2, 4, c.width - w - 4).toFixed(1)}px,${y.toFixed(1)}px)`;
}

/* ---------- lo que se lee ---------- */
const y2 = (a, b) => EN ? `${a} and ${b}` : `${a} ${/^h?i(?!e)/i.test(b) ? "e" : "y"} ${b}`;
function textos() {
  const cam = M.filter(m => clase(m.p, mapa[0].c) !== clase(m.p, mapa[1].c)).length, max = tope(mapa[1 - act].c), c = mapa[act].c, r = cual(c), n = cuantos(c), L = c.map(corto), E = $("ex");
  $("t").textContent = cam === 1 ? t(`de los ${N} municipios de Boyacá cambia de tono. El dato es el mismo: el promedio de Saber 11 de 2022.`, `of Boyacá’s ${N} towns changes color. The data is the same: the 2022 average in Colombia’s school exam.`) : t(`de los ${N} municipios de Boyacá cambian de tono. El dato es el mismo: el promedio de Saber 11 de 2022.`, `of Boyacá’s ${N} towns change color. The data is the same: the 2022 average in Colombia’s school exam.`);
  $("k").classList.toggle("tope", cam === max); $("max").textContent = cam === max ? (N - max === 1 ? t("Más no se puede: uno siempre queda igual.", "That is the limit: one always stays the same.") : t(`Más no se puede: ${N - max} siempre quedan iguales.`, `That is the limit: ${N - max} always stay the same.`)) : t(`Arrastra los cortes: puedes llegar a ${max}.`, `Drag the breaks: you can reach ${max}.`);
  let d = 9e9, w = 0; for (let i = 1; i < N; i++) if (V[i] - V[i - 1] < d && clase(V[i], c) !== clase(V[i - 1], c)) { d = V[i] - V[i - 1]; w = i; } const par = w ? y2(M[w - 1].n, M[w].n) : "", dif = num(d, 2), dos = Math.max(n[0] + n[1], n[1] + n[2], n[2] + n[3]);
  const T = {
    iguales: () => t(`Cada tono cubre los mismos ${num((V[N - 1] - V[0]) / 4, 1)} puntos. Suena justo, pero ${dos} de los ${N} municipios quedan en solo dos tonos.`, `Each color covers the same ${num((V[N - 1] - V[0]) / 4, 1)} points. It sounds fair, but ${dos} of the ${N} towns end up in just two colors.`),
    cantidad: () => t(`Cada tono lleva unos ${Math.round(N / 4)} municipios. ${par} quedan en tonos distintos por solo ${dif} puntos.`, `Each color holds about ${Math.round(N / 4)} towns. ${par} get different colors over just ${dif} points.`),
    saltos: () => t("Junta los puntajes más parecidos. Solo sirven para estos datos: con los de otro año saldrían otros cortes.", "It groups the scores most alike. They only work for this data: another year would give other breaks."),
    oscuro: () => t(`Cortes redondos: ${L[0]}, ${L[1]} y ${L[2]}. Parecen neutros, y ${n[3]} municipios quedan en el tono más oscuro.`, `Round breaks: ${L[0]}, ${L[1]} and ${L[2]}. They look neutral, and ${n[3]} towns get the darkest color.`),
    claro: () => t(`Cortes redondos: ${L[0]}, ${L[1]} y ${L[2]}. Parecen neutros, y ${n[0]} municipios quedan en blanco.`, `Round breaks: ${L[0]}, ${L[1]} and ${L[2]}. They look neutral, and ${n[0]} towns stay white.`),
    tuyos: () => !w ? t("Con estos cortes, todo Boyacá queda de un solo color.", "With these breaks, all of Boyacá gets a single color.") : t(`El más apretado separa a ${par} por ${dif} puntos. ¿Cómo lo explicarías?`, `The tightest one splits ${par} by ${dif} points. How would you explain it?`)
  }; E.textContent = ""; const b = document.createElement("b"); b.textContent = NOM[r] + ". "; E.append(b, T[r]());
  [0, 1].forEach(k => { const q = cual(mapa[k].c), s = G[k].et.querySelector("span"); s.textContent = NOM[q]; G[k].et.setAttribute("aria-pressed", k === act); G[k].et.setAttribute("aria-label", t(`Mapa ${k + 1}: ${NOM[q]}`, `Map ${k + 1}: ${NOM[q]}`)); $("m" + k).classList.toggle("act", k === act); const z = cuantos(mapa[k].c); G[k].s.setAttribute("aria-label", t(`Mapa ${k + 1} de Boyacá, de menor a mayor puntaje: ${z.join(", ")} municipios por tono`, `Map ${k + 1} of Boyacá, from lowest to highest score: ${z.join(", ")} towns per color`)); });
  $("cu").textContent = t(`Cortes del mapa ${act + 1}`, `Breaks for map ${act + 1}`); for (const k in BR) BR[k].setAttribute("aria-pressed", k === r);
  TAG.forEach((e, i) => { e.setAttribute("aria-valuenow", +c[i].toFixed(1)); e.setAttribute("aria-valuetext", t(`${L[i]} puntos. ${n[i + 1]} municipios en ese tono`, `${L[i]} points. ${n[i + 1]} towns in that color`)); });
}

/* ---------- mover los cortes ---------- */
function anima(ms) {                                              // los cortes que se ven van hasta los elegidos
  const de = [[...mapa[0].v], [...mapa[1].v], [...fc]], a = [[...mapa[0].c], [...mapa[1].c], [...mapa[act].c]], t0 = performance.now(); cancelAnimationFrame(cuadro); if (calma) ms = 0;
  const paso = ya => { const u = ms ? clamp((ya - t0) / ms, 0, 1) : 1, e = u < .5 ? 4 * u ** 3 : 1 - (-2 * u + 2) ** 3 / 2; [mapa[0].v, mapa[1].v, fc].forEach((v, k) => { for (let i = 0; i < 3; i++) v[i] = u === 1 ? a[k][i] : de[k][i] + (a[k][i] - de[k][i]) * e; }); pinta(); if (foco() >= 0) ARO.style.stroke = TINTA[clase(M[foco()].p, fc)]; tw = u < 1; if (tw) cuadro = requestAnimationFrame(paso); }; paso(t0);
}
const pon = (c, ms = 520) => { mapa[act].c = [...c]; textos(); anima(ms); marca(); }, activa = k => { if (k === act) return; tocado = true; act = k; textos(); anima(520); requestAnimationFrame(marca); };
function mueve(i, p) {                                            // un corte empuja a los demás: nunca se cruzan
  const c = mapa[act].c; c[i] = Math.round(clamp(p, A + .5 + i * HUECO, Z - .5 - (2 - i) * HUECO) * 10) / 10; for (let j = i + 1; j < 3; j++) c[j] = Math.max(c[j], +(c[j - 1] + HUECO).toFixed(2)); for (let j = i - 1; j >= 0; j--) c[j] = Math.min(c[j], +(c[j + 1] - HUECO).toFixed(2));
}
const arrastra = () => { cancelAnimationFrame(cuadro); tw = false; mapa[0].v = [...mapa[0].c]; mapa[1].v = [...mapa[1].c]; fc = [...mapa[act].c]; if (!arrastra.p) { arrastra.p = 1; requestAnimationFrame(() => { arrastra.p = 0; pinta(); textos(); marca(); }); } };
let ag = null;
FR.addEventListener("pointerdown", e => {
  if (e.button) return; const r = FR.getBoundingClientRect(), x = e.clientX - r.left, g = e.target.closest(".tag"), c = mapa[act].c.map(X); let i = g ? +g.dataset.c : 0; if (!g) c.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(c[i] - x)) i = k; });
  tocado = true; ag = { i, x, y: e.clientY, g: !!g, de: g || Math.abs(c[i] - x) < 30 ? c[i] - x : 0, va: false, m: e.target.dataset?.i, id: e.pointerId, juntos: c.filter(v => Math.abs(v - c[i]) < 5).length > 1 };
});
FR.addEventListener("pointermove", e => {
  const x = e.clientX - FR.getBoundingClientRect().left; if (!ag) { if (e.pointerType === "mouse") toca(e.target.dataset?.i); return; }
  if (!ag.va) { const dx = x - ag.x; if (Math.abs(dx) < (e.pointerType === "mouse" ? 3 : 6)) return; if (ag.juntos && !ag.g) { const c = mapa[act].c, v = c[ag.i]; ag.i = dx > 0 ? c.findLastIndex(q => Math.abs(X(q) - X(v)) < 5) : c.findIndex(q => Math.abs(X(q) - X(v)) < 5); } ag.va = true; try { FR.setPointerCapture(ag.id); } catch (q) {} TAG[ag.i].classList.add("va"); sobre = -1; }
  mueve(ag.i, inv(x + ag.de)); arrastra();
});
const suelta = e => { if (!ag) return; const a = ag; ag = null; TAG.forEach(d => d.classList.remove("va")); if (a.va || e.type === "pointercancel") return; if (a.m != null) elige(+a.m === sel ? -1 : +a.m); else if (!a.g) { mueve(a.i, inv(a.x)); pon(mapa[act].c, 300); } };
FR.addEventListener("pointerup", suelta); FR.addEventListener("pointercancel", suelta); FR.addEventListener("pointerleave", () => { if (!ag) toca(null); });
TAG.forEach((d, i) => d.addEventListener("keydown", e => { const k = { ArrowLeft: -.5, ArrowDown: -.5, ArrowRight: .5, ArrowUp: .5, PageDown: -5, PageUp: 5 }[e.key], c = mapa[act].c[i]; if (k == null && e.key !== "Home" && e.key !== "End") return; e.preventDefault(); tocado = true; mueve(i, e.key === "Home" ? A : e.key === "End" ? Z : c + k); arrastra(); }));

/* ---------- los municipios ---------- */
const toca = i => { i = i == null ? -1 : +i; if (i !== sobre) { sobre = i; marca(); } }, elige = i => { sel = i; sobre = -1; $("mu").value = i < 0 ? "" : i; marca(); };
G.forEach((g, k) => { g.s.addEventListener("pointermove", e => { if (e.pointerType === "mouse") toca(e.target.dataset?.i); }); g.s.addEventListener("pointerleave", () => toca(null)); g.s.addEventListener("click", e => { const i = e.target.dataset?.i; elige(i == null || +i === sel ? -1 : +i); }); g.et.onclick = () => activa(k); });
{ const s = $("mu"), o0 = document.createElement("option"); o0.value = ""; o0.textContent = t("Busca un municipio", "Find a town"); s.append(o0); s.setAttribute("aria-label", o0.textContent); M.map((m, i) => [m.n, i]).sort((a, b) => a[0].localeCompare(b[0], "es")).forEach(([n, i]) => { const o = document.createElement("option"); o.value = i; o.textContent = n; s.append(o); }); s.onchange = () => { elige(s.value === "" ? -1 : +s.value); if (s.value !== "" && matchMedia("(max-width:820px)").matches) $("mapas").scrollIntoView({ block: "center", behavior: calma ? "auto" : "smooth" }); }; }
$("ver").textContent = t("Ver solo los que cambian", "Show only the ones that change"); $("ver").onclick = () => { ver = !ver; $("ver").setAttribute("aria-pressed", ver); $("todo").classList.toggle("solo", ver); if (ver) pinta(); };

/* ---------- arranque ---------- */
{ const h = $("h"), [a, b, c] = t(["¿Dónde empieza el ", "rojo", "?"], ["Where does ", "red", " start?"]), m = document.createElement("em"); m.textContent = b; h.append(a, m, c); }
{ const s = document.createElement("span"); s.textContent = t("Por municipio del colegio, calendario A. ", "By the school’s town, second half of 2022. "); $("lim").append(s, t(`${num(M.reduce((s, m) => s + m.e, 0))} estudiantes. Datos: Icfes (CC BY-SA 4.0). Límites: DANE, geoBoundaries (CC BY 4.0).`, `${num(M.reduce((s, m) => s + m.e, 0))} students. Data: Icfes (CC BY-SA 4.0). Boundaries: DANE, geoBoundaries (CC BY 4.0).`)); }
const BR = {}; for (const k in REGLA) { const b = document.createElement("button"), u = document.createElement("u"), s = document.createElement("s"); b.type = "button"; b.className = "b"; u.textContent = NOM[k]; s.textContent = CORTO[k]; b.setAttribute("aria-label", NOM[k]); b.append(u, s); b.onclick = () => { tocado = true; pon(REGLA[k]); }; $("reglas").append(b); BR[k] = b; }
$("reglas").setAttribute("aria-labelledby", "cu");
const mide = () => { const w = FR.clientWidth, h = FR.clientHeight; if (!w || !h) return; if (w !== W || h !== H) { W = w; H = h;   // sin el borde de arriba: el dibujo empieza debajo de él
  PI.setAttribute("viewBox", `0 0 ${W} ${H}`); fr.forEach(f => { f.n = -1; }); TAG.forEach(d => { d.te = null; }); monton(); } pinta(); marca(); };
textos(); mide(); new ResizeObserver(mide).observe(FR); new ResizeObserver(mide).observe($("mapas")); document.fonts?.ready.then(() => { W = 0; mide(); });
if (calma) pon(REGLA.cantidad, 0); else setTimeout(() => { if (!tocado) pon(REGLA.cantidad, 1700); }, 900);
/* en teléfono, «Hablemos» va al final */
const cta = () => { const a = document.querySelector(".demo-cta"); if (a && matchMedia("(max-width:820px),(max-aspect-ratio:1/1)").matches) { $("mas").append(a); return true; } return !!a; }; if (!cta()) { const o = new MutationObserver(() => { if (cta()) o.disconnect(); }); o.observe(document.body, { childList: true }); setTimeout(() => o.disconnect(), 6000); }
window.Cortes = { M, REGLA, mapa, clase, tope, cual, estado: () => ({ act, sel, ver, fc: [...fc], c: mapa.map(m => [...m.c]), W, H, S, POS }), listo: () => !tw };
