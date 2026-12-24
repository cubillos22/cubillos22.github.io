/* ¿Dónde abrirías tu próxima sede? Cada quien pone hasta tres sedes en Bogotá y ve, en vivo, a qué distancia queda en promedio cada uno de los 813.030 lotes.
   Lotes: Catastro Bogotá, agrupados en cuadros de 100 m (tools/sedes_datos.py). Los mejores puntos son los de la pieza y se comprobaron por otro camino (tools/lab/v55/cuentas_sedes.py). */
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a;
const num = (v, d = 0) => v.toLocaleString(EN ? "en-US" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" }), km1 = m => num(m / 1000, 1), por = v => num(v) + (EN ? "%" : " %");
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
if (EN) { document.documentElement.lang = "en"; document.title = "Where would you open your next branch? · Miguel Cubillos"; }
const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, boton = (x, fn, c) => { const b = el("button", c, x); b.type = "button"; b.onclick = fn; return b; };
const dibujo = new Image(); dibujo.src = "data/sedes-lotes.webp?v=1";
const D = await fetch("data/sedes.json?v=1").then(r => r.json()), { an, al, p: P } = D, AN = an * P, AL = al * P;

/* ---------- los lotes: cuántos hay en cada cuadro de 100 m y en qué localidad cae ---------- */
const CX = [], CY = [], CW = [], LO = new Uint8Array(an * al); { let i = 0; for (const v of D.g) { if (v < 0) i -= v; else { CX.push((i % an + .5) * P); CY.push(((i / an | 0) + .5) * P); CW.push(v); i++; } } i = 0; for (let k = 0; k < D.li.length; k += 2) { LO.fill(D.li[k], i, i += D.li[k + 1]); } }
const NC = CW.length, dis2 = (a, x, y) => (a[0] - x) ** 2 + (a[1] - y) ** 2;
function mide1(S) {                                               // distancia media a la sede más cercana y cuántos lotes le tocan a cada una
  let s = 0; const r = S.map(() => 0); for (let i = 0; i < NC; i++) { let b = 0, d = dis2(S[0], CX[i], CY[i]); for (let j = 1; j < S.length; j++) { const e = dis2(S[j], CX[i], CY[i]); if (e < d) { d = e; b = j; } } s += Math.sqrt(d) * CW[i]; r[b] += CW[i]; } return { m: s / D.n, r };
}
const media = S => mide1(S).m, cerca = ([x, y]) => { let b = 0, d = 1e12; for (let i = 0; i < NC; i++) { const e = dis2([x, y], CX[i], CY[i]); if (e < d) { d = e; b = i; } } return [b, Math.sqrt(d)]; };
const loca = (x, y) => LO[Math.max(0, Math.min(al - 1, y / P | 0)) * an + Math.max(0, Math.min(an - 1, x / P | 0))], deCuadro = i => loca(CX[i], CY[i]), donde = q => (loca(...q) || deCuadro(cerca(q)[0])) - 1;
const partes = (r, n = D.n) => { const x = r.map(v => v / n * 100), f = x.map(Math.floor); let q = 100 - f.reduce((a, b) => a + b, 0); x.map((v, i) => [v - f[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (q-- > 0) f[i]++; }); return f; };   // enteros que suman 100
const centro = D.l.map((_, k) => { let x = 0, y = 0, w = 0; for (let i = 0; i < NC; i++) if (deCuadro(i) === k + 1) { x += CX[i] * CW[i]; y += CY[i] * CW[i]; w += CW[i]; } let b = 0, d = 1e12; for (let i = 0; i < NC; i++) if (deCuadro(i) === k + 1) { const e = dis2([x / w, y / w], CX[i], CY[i]); if (e < d) { d = e; b = i; } } return [CX[b], CY[b]]; });
const REF = { una: [1, 2, 3].map(n => media(D.una.slice(0, n))), mejor: D.plan.map(media) };

/* ---------- estado ---------- */
let yo = [], pasos = [], ve = "yo", nv = 3, W = 0, H = 0, esc = 1, ox = 0, oy = 0, casi = null, raf = 0, act = [], fr = [], val = 0;
const LLENO = 15000, cuantas = () => ve === "yo" ? Math.max(1, yo.length) : nv, sedes = () => ve === "yo" ? yo : ve === "una" ? D.una.slice(0, nv) : D.plan[nv - 1];
const NO = { yo: t("Tú", "You"), una: t("Abrir de a una", "Opening one at a time"), mejor: t("Pensarlas juntas", "Planning them together") };
$("h").textContent = t("¿Dónde abrirías tu próxima sede?", "Where would you open your next branch?"); $("l").setAttribute("aria-label", t("Tus sedes", "Your branches")); $("c").setAttribute("aria-label", t("Comparar maneras de abrir", "Compare ways of opening"));
$("lim").textContent = t("Sedes de ejemplo. Distancia en línea recta; cada lote pesa igual, sea casa o edificio. No mira vías, arriendo, competencia ni norma. 813.030 lotes urbanos: Catastro Bogotá, nov. 2026. Localidades: IDECA. CC BY 4.0.",
  "Example branches. Straight-line distance; every lot weighs the same, house or tower. It ignores streets, rent, competitors and zoning. 813,030 urban lots: Catastro Bogotá, Nov 2026. Districts: IDECA. CC BY 4.0.");

/* ---------- el dibujo: un color por cuadro de 200 m según la distancia, y encima los lotes ---------- */
const lienzo = $("m"), c2 = lienzo.getContext("2d"), campo = el("canvas"), cc = campo.getContext("2d"), lotes = el("canvas"), cl = lotes.getContext("2d"); const GA = P * 2, ga = Math.ceil(an / 2), gl = Math.ceil(al / 2); campo.width = ga; campo.height = gl; const IM = cc.createImageData(ga, gl), PX = IM.data; for (let i = 3; i < PX.length; i += 4) PX[i] = 255;
const TONO = { yo: [255, 60, 48], una: [196, 196, 196], mejor: [255, 255, 255] }, MU = (() => { const q = []; let s = 0, z = 0; const T = D.n / 720; for (let i = 0; i < NC; i++) { s += CW[i]; while (s > z) { q.push([CX[i], CY[i]]); z += T; } } return q; })();   // una muestra pareja de lotes, para los hilos
const GR = 82, F = new Float32Array(1024); for (let i = 0; i < 1024; i++) F[i] = Math.max(0, 1 - i * 16 / 11500) ** 1.15;
const pos = ([x, y]) => [ox + x / esc, oy - y / esc], metros = (x, y) => [(x - ox) * esc, (oy - y) * esc];
function pinta() {
  const [r, g, b] = TONO[ve], n = act.length; let o = 0;
  for (let j = gl - 1; j >= 0; j--) { const y = (j + .5) * GA; for (let i = 0; i < ga; i++, o += 4) { const x = (i + .5) * GA; let f = 0; for (let k = 0; k < n; k++) { const d = Math.sqrt(dis2(act[k], x, y)); if (d < fr[k]) { const v = F[Math.min(1023, d / 16 | 0)] * Math.min(1, (fr[k] - d) / 900); if (v > f) f = v; } } PX[o] = GR + (r - GR) * f; PX[o + 1] = GR + (g - GR) * f; PX[o + 2] = GR + (b - GR) * f; } }
  cc.putImageData(IM, 0, 0); const q = lienzo.width / W, X = Math.round(ox * q), Y = Math.round((oy - AL / esc) * q); c2.setTransform(1, 0, 0, 1, 0, 0); c2.globalCompositeOperation = "source-over"; c2.fillStyle = "#000"; c2.fillRect(0, 0, lienzo.width, lienzo.height);
  c2.imageSmoothingEnabled = true; c2.drawImage(campo, 0, 0, an / 2, al / 2, X, Y, lotes.width, lotes.height); c2.globalCompositeOperation = "multiply"; c2.drawImage(lotes, X, Y); c2.globalCompositeOperation = "lighten"; c2.fillStyle = "#060606"; c2.fillRect(0, 0, lienzo.width, lienzo.height); c2.globalCompositeOperation = "source-over"; c2.setTransform(q, 0, 0, q, 0, 0);
  if (n) { c2.beginPath(); for (const m of MU) { let k = 0, d = dis2(act[0], ...m); for (let j = 1; j < n; j++) { const e = dis2(act[j], ...m); if (e < d) { d = e; k = j; } } d = Math.sqrt(d); const u = Math.max(0, Math.min(1, (fr[k] - d) / 1500)); if (!u) continue; const [x0, y0] = pos(act[k]), [x1, y1] = pos(m); c2.moveTo(x0, y0); c2.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); } c2.strokeStyle = ve === "yo" ? "rgba(255,190,184,.2)" : "rgba(255,255,255,.17)"; c2.lineWidth = 1; c2.stroke(); }
  if (ve !== "yo") for (const s of yo.slice(0, nv)) { const [x, y] = pos(s); c2.beginPath(); c2.arc(x, y, 9, 0, 7); c2.lineWidth = 7; c2.strokeStyle = "#060606"; c2.stroke(); c2.lineWidth = 3.5; c2.strokeStyle = "#ff3c30"; c2.stroke(); }   // donde quedaron las tuyas
  marcas.forEach((b, i) => { const s = act[i]; b.hidden = !s || i >= visibles(); if (b.hidden) return; const [x, y] = pos(s); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; b.classList.toggle("iz", x > W - 190); });
}
const visibles = () => ve === "yo" ? yo.length + (casi ? 1 : 0) : nv, cifra = m => { val = m; $("k").textContent = `${km1(m)} km`; };
function anima(ms, paso, fin) { cancelAnimationFrame(raf); if (calma || document.hidden) { paso(1); pinta(); fin?.(); return; } const t0 = performance.now(), f = h => { const u = Math.max(0, Math.min(1, (h - t0) / ms)); paso(u); pinta(); if (u < 1) raf = requestAnimationFrame(f); else fin?.(); }; raf = requestAnimationFrame(f); }
const suave = u => u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2;

/* ---------- marcadores: se arrastran, y con el teclado se mueven con las flechas ---------- */
const dentro = ([x, y]) => [Math.max(200, Math.min(AN - 200, x)), Math.max(200, Math.min(AL - 200, y))], foto = () => yo.map(s => s.slice()), guarda = () => { pasos.push(foto()); if (pasos.length > 60) pasos.shift(); };
const marcas = [0, 1, 2].map(i => {
  const b = boton("", null, "v"); b.append(el("b", "", i + 1), el("u")); b.hidden = true; let ini = null, movio = false;
  b.onpointerdown = e => { if (ve !== "yo" || i >= yo.length || e.button) return; ini = [e.clientX, e.clientY, foto(), pos(yo[i])]; movio = false; b.setPointerCapture(e.pointerId); };
  b.onpointermove = e => { if (!ini) return; const dx = e.clientX - ini[0], dy = e.clientY - ini[1]; if (!movio && Math.hypot(dx, dy) < 4) return; if (!movio) { movio = true; b.classList.add("lleva"); pasos.push(ini[2]); } lleva(i, metros(ini[3][0] + dx, ini[3][1] + dy)); };
  b.onpointerup = b.onpointercancel = b.onlostpointercapture = () => { if (!ini) return; ini = null; b.classList.remove("lleva"); if (movio) todo(); };
  b.onclick = e => e.stopPropagation();
  b.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d || ve !== "yo" || i >= yo.length) return; e.preventDefault(); if (!e.repeat) guarda(); const k = e.shiftKey ? 1000 : 250; lleva(i, [yo[i][0] + d[0] * k, yo[i][1] + d[1] * k]); textos(); };
  $("p").append(b); return b;
});
let pide = 0;
function lleva(i, q) { yo[i] = dentro(q); if (pide) return; pide = requestAnimationFrame(() => { pide = 0; cancelAnimationFrame(raf); if (ve !== "yo") return; act = yo.slice(); fr = act.map(() => LLENO); const r = mide1(yo); cifra(r.m); pinta(); panel(r); if (marcas[i].classList.contains("lleva")) $("t").textContent = frase(); }); }

/* ---------- jugar ---------- */
function abre(q, k = yo.length) {                                 // pone una sede nueva o muda la k
  casi = null; guarda(); q = dentro(q); const nueva = k >= yo.length, de = nueva ? null : yo[k].slice(); yo[Math.min(k, yo.length)] = q; ve = "yo"; const a = val, m = media(yo); act = yo.slice(); fr = act.map((_, j) => nueva && j === k ? 0 : LLENO); textos(); panel();
  if (nueva) anima(1000, u => { fr[k] = u >= 1 ? LLENO : 14000 * u; cifra(a && yo.length > 1 ? a + (m - a) * suave(u) : m); });
  else anima(520, u => { const v = suave(u); act[k] = [de[0] + (q[0] - de[0]) * v, de[1] + (q[1] - de[1]) * v]; cifra(media(act)); });
}
function todo(crece) { casi = null; act = sedes().map(s => s.slice()); fr = act.map(() => LLENO); textos(); panel(); const m = act.length ? media(act) : 0; if (crece && act.length) { cifra(m); anima(1000, u => { fr = act.map(() => u >= 1 ? LLENO : 14000 * u); }); } else { cancelAnimationFrame(raf); if (m) cifra(m); pinta(); } }
const deshace = () => { yo = pasos.pop(); ve = "yo"; todo(); }, empieza = () => { guarda(); yo = []; ve = "yo"; todo(); };
function muestra(k, n = k === "yo" ? 3 : ve === "yo" ? Math.max(1, yo.length || 3) : nv) {
  const venia = ve, antes = act.map(s => s.slice()); if (k === "yo") { ve = "yo"; return todo(true); } ve = k; nv = n; if (venia !== k || !antes.length) return todo(true);
  const S = sedes().map(s => s.slice()), de = S.map((s, i) => antes[i] || (k === "una" ? antes[0] : antes.at(-1))); casi = null; textos(); panel(); fr = S.map(() => LLENO); if (antes.length > S.length) { const fin = antes.map((s, i) => S[i] || (k === "una" ? S[0] : S.at(-1))); anima(900, u => { const v = suave(u); act = u >= 1 ? S : antes.map((s, i) => [s[0] + (fin[i][0] - s[0]) * v, s[1] + (fin[i][1] - s[1]) * v]); fr = act.map(() => LLENO); cifra(media(act)); }); } else anima(1100, u => { const v = suave(u); act = S.map((s, i) => [de[i][0] + (s[0] - de[i][0]) * v, de[i][1] + (s[1] - de[i][1]) * v]); cifra(media(act)); });
}

/* ---------- lo que se lee ---------- */
const PAL = EN ? ["", "one", "two", "three"] : ["", "una", "dos", "tres"];
function frase() {
  const n = visibles(), m = casi ? media([...yo, casi]) : null;
  if (casi) { const l = D.l[donde(casi)], a = loca(...casi) ? t("Si abres aquí", "If you open here") : t("Si abres aquí, cerca de", "If you open here, near"); return t(`de cada lote a la sede${yo.length ? " más cercana" : ""}, en promedio. `, `from each lot to the ${yo.length ? "nearest " : ""}branch, on average. `) + (loca(...casi) ? `${a}: ${l}.` : `${a} ${l}.`); }
  if (ve === "yo") {
    if (!yo.length) return t("Abre tres sedes en Bogotá. Toca el mapa para poner la primera.", "Open three branches in Bogotá. Tap the map to place the first one.");
    const v = media(yo), b = REF.mejor[n - 1], u = REF.una[n - 1], ya = km1(v) === km1(b) || v < b, base = n === 1 ? t("de cada lote a tu sede, en promedio. ", "from each lot to your branch, on average. ") : t("de cada lote a la sede más cercana, en promedio. ", "from each lot to the nearest branch, on average. ");
    if (n === 1) return base + (ya ? t("Para una sola no hay mejor punto. Abre la segunda.", "There is no better spot for a single one. Open the second.") : t(`La mejor queda a ${km1(b)}. Arrástrala, o abre la segunda.`, `The best one is at ${km1(b)}. Drag it, or open the second.`));
    if (n === 2) return base + (ya ? t("Con dos no se puede bajar más. Abre la tercera.", "With two you cannot go lower. Open the third.") : t(`Con dos se llega a ${km1(b)}. Arrástralas, o abre la tercera.`, `With two you can reach ${km1(b)}. Drag them, or open the third.`));
    return base + (ya ? t("Con tres no se puede bajar más.", "With three you cannot go lower.") : v < u ? t(`Le ganas a abrir de a una (${km1(u)}). Pensándolas juntas se llega a ${km1(b)}.`, `You beat opening one at a time (${km1(u)}). Planned together, they reach ${km1(b)}.`) : t(`Abriendo de a una se llega a ${km1(u)}; pensándolas juntas, a ${km1(b)}.`, `Opening one at a time reaches ${km1(u)}; planned together, ${km1(b)}.`));
  }
  if (ve === "mejor") return [t("en el mejor punto para una sola sede. Mira qué pasa con dos.", "at the best spot for a single branch. See what happens with two."), t("con las dos mejores. El punto de la única ya no sirve.", "with the best two. The single one’s spot no longer works."), t("con las tres mejores. La del norte casi no se mueve; la del sur se parte en dos.", "with the best three. The northern one barely moves; the southern one splits in two.")][nv - 1];
  return [t("con la primera, en el mejor punto para una sola.", "with the first one, at the best spot for a single branch."), t(`si la primera ya no se puede mover. Son ${km1(REF.una[1] - REF.mejor[1])} km más que pensando en las dos.`, `if the first one can no longer move. That is ${km1(REF.una[1] - REF.mejor[1])} km more than planning both.`), t(`abriendo de a una, sin mirar la siguiente: ${por(Math.round((REF.una[2] / REF.mejor[2] - 1) * 100))} más lejos que pensando en las tres.`, `opening one at a time, without looking ahead: ${por(Math.round((REF.una[2] / REF.mejor[2] - 1) * 100))} farther than planning all three.`)][nv - 1];
}
function textos() {
  document.body.dataset.ve = ve; $("t").textContent = frase(); if (ve === "yo" && !yo.length && !casi) { $("k").textContent = t("3 sedes", "3 branches"); val = 0; } $("mapa").classList.toggle("pone", ve === "yo" && yo.length < 3);
  const f = $("fila"), foco = f.contains(document.activeElement) ? document.activeElement.textContent : null; f.replaceChildren();
  if (ve === "yo") { if (yo.length === 3) f.append(boton(t("Ver las mejores", "See the best"), () => muestra("mejor"), "b r")); if (pasos.length) f.append(boton(t("Deshacer", "Undo"), deshace, "b s")); if (yo.length) f.append(boton(yo.length === 3 ? t("Otra vez", "Again") : t("Empezar de nuevo", "Start over"), empieza, "b s")); if (!yo.length && !pasos.length) f.append(boton(t("Ver las mejores", "See the best"), () => muestra("mejor", 1), "b s")); }
  else { const c = el("div", "cu"); c.setAttribute("role", "group"); c.setAttribute("aria-label", t("Cuántas sedes", "How many branches")); [1, 2, 3].forEach(i => { const b = boton(String(i), () => muestra(ve, i), "b s"); b.setAttribute("aria-pressed", String(i === nv)); b.setAttribute("aria-label", i === 1 ? t("1 sede", "1 branch") : t(`${i} sedes`, `${i} branches`)); c.append(b); }); f.append(c, boton(yo.length ? t("Volver a las tuyas", "Back to yours") : t("Abrir las tuyas", "Open yours"), () => muestra("yo"), "b r")); }
  if (foco) ([...f.querySelectorAll("button")].find(b => b.textContent === foco) || f.querySelector("button"))?.focus({ preventScroll: true });
}
const cab = el("p", "cap"); cab.append(el("span", "", t("Sede", "Branch")), el("span", "", t("Lotes que le tocan", "Its share of lots"))); $("l").append(cab);
const filas = [0, 1, 2].map(i => { const f = el("div", "f"), s = el("select"); s.append(new Option("", "")); D.l.map((n, k) => [n, k]).sort((a, b) => a[0].localeCompare(b[0], "es")).forEach(([n, k]) => s.append(new Option(n, k))); s.onchange = () => { if (s.value !== "") abre(centro[+s.value], Math.min(i, yo.length)); }; f.append(el("b", "", i + 1), s, el("em")); $("l").append(f); return f; });
const barras = Object.keys(NO).map(k => { const b = boton("", () => muestra(k), "q"); b.dataset.c = k; b.append(el("span", "", NO[k]), el("em"), el("i")); $("c").append(b); return b; });
function panel(ya1) {
  const S = casi ? [...yo, casi] : sedes(), n = S.length, r = n ? ya1 || mide1(S) : null, q = n ? partes(r.r) : [], c = Math.max(1, n);
  filas.forEach((f, i) => { const s = f.children[1], ya = i < n, k = ya ? String(donde(S[i])) : ""; f.classList.toggle("ya", ya); s.disabled = ve !== "yo" || i > yo.length; s.options[0].textContent = ve === "yo" && (i === n || (casi && i === n - 1)) ? t("Elige una localidad", "Choose a district") : t("Sin abrir", "Not open yet"); s.options[0].disabled = ya; s.value = k; s.setAttribute("aria-label", t(`Localidad de la sede ${i + 1}`, `District of branch ${i + 1}`)); f.children[2].textContent = ya ? por(q[i]) : ""; });
  marcas.forEach((b, i) => { if (i >= n) return; const l = D.l[donde(S[i])]; b.lastChild.textContent = l; b.classList.toggle("casi", !!casi && i === n - 1); b.tabIndex = ve === "yo" && !casi ? 0 : -1; b.setAttribute("aria-label", t(`Sede ${i + 1}, ${l}, ${por(q[i])} de los lotes. Muévela con las flechas.`, `Branch ${i + 1}, ${l}, ${por(q[i])} of lots. Move it with the arrow keys.`)); });
  $("con").textContent = t(`Distancia media con ${PAL[c]} ${c === 1 ? "sede" : "sedes"}`, `Average distance with ${PAL[c]} ${c === 1 ? "branch" : "branches"}`); const sabe = n > 0;
  barras.forEach(b => { const k = b.dataset.c, suyo = k === "yo" ? (ve === "yo" ? n > 0 : yo.length >= c) : sabe, m = k === "yo" ? (ve === "yo" ? r?.m : suyo ? media(yo.slice(0, c)) : 0) : REF[k][c - 1]; b.disabled = k === "yo" && !yo.length; b.setAttribute("aria-pressed", String(ve === k && (k !== "yo" || yo.length > 0))); b.children[1].textContent = suyo ? km1(m) : "–"; b.children[2].style.width = suyo ? Math.min(100, m / 14000 * 100) + "%" : "0"; b.setAttribute("aria-label", `${NO[k]}: ${suyo ? km1(m) + " km" : t("sin cifra todavía", "no figure yet")}`); });
}

/* ---------- el mapa: tocar abre; con el ratón se ve antes de abrir ---------- */
const deEvento = e => { const c = $("mapa").getBoundingClientRect(); return metros(e.clientX - c.left, e.clientY - c.top); }, sirve = q => cerca(q)[1] < 1800;
$("mapa").addEventListener("click", e => {
  if (e.target.closest("button,a,select") || ve !== "yo") return; const q = deEvento(e); if (!sirve(q)) return;
  if (yo.length < 3) return abre(q); let k = 0; yo.forEach((s, i) => { if (dis2(s, ...q) < dis2(yo[k], ...q)) k = i; }); abre(q, k);   // con las tres puestas, se muda la más cercana
});
let ult = null, pm = 0;
$("mapa").addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || e.buttons || ve !== "yo" || yo.length > 2) return; ult = e.target.closest("button,a") ? null : deEvento(e); if (pm) return;
  pm = requestAnimationFrame(() => { pm = 0; if (ve !== "yo" || yo.length > 2) return; if (!ult || !sirve(ult)) return quita(); cancelAnimationFrame(raf); casi = dentro(ult); act = [...yo, casi]; fr = act.map(() => LLENO); const r = mide1(act); cifra(r.m); pinta(); panel(r); $("t").textContent = frase(); });
});
function quita() { if (!casi) return; casi = null; todo(); }
$("mapa").addEventListener("pointerleave", () => { ult = null; quita(); });
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (ve !== "yo") muestra("yo"); else if (parent !== window) parent.postMessage("vivo:cerrar", location.origin); });

// mientras baja el dibujo fino, la ciudad se ve con los mismos cuadros de 100 m
let base = el("canvas"); { base.width = an; base.height = al; const c = base.getContext("2d"), I = c.createImageData(an, al); for (let i = 3; i < I.data.length; i += 4) I.data[i] = 255; for (let i = 0; i < NC; i++) { const o = ((al - 1 - (CY[i] / P | 0)) * an + (CX[i] / P | 0)) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = Math.min(200, 26 * Math.sqrt(CW[i])); } c.putImageData(I, 0, 0); }
function reduce() { lotes.width = Math.max(1, Math.round(AN / esc * lienzo.width / W)); lotes.height = Math.max(1, Math.round(AL / esc * lienzo.width / W)); cl.imageSmoothingQuality = "high"; cl.drawImage(base, 0, 0, lotes.width, lotes.height); }
dibujo.decode().then(() => { base = dibujo; if (W) { reduce(); pinta(); } document.documentElement.dataset.listo = "1"; }, () => {});
function mide() {
  const c = $("mapa").getBoundingClientRect(), estrecho = c.width < 620; if (!c.width || !c.height || (c.width === W && c.height === H)) return; W = c.width; H = c.height; const q = Math.min(2, devicePixelRatio || 1); lienzo.width = Math.round(W * q); lienzo.height = Math.round(H * q);
  const mx = estrecho ? 4 : 60, arr = estrecho ? 6 : 18, aba = estrecho ? 20 : document.documentElement.classList.contains("marco") ? 30 : 66; esc = Math.max(AL / (H - arr - aba), AN / (W * (estrecho ? .78 : .62) - mx)); ox = W - mx - AN / esc; oy = arr + (H - arr - aba + AL / esc) / 2;
  const f = $("fila"), baja = innerWidth <= 820 || innerWidth <= innerHeight; if (baja !== (f.parentNode === $("mando"))) (baja ? $("mando") : document.querySelector(".dice")).append(f);
  reduce(); pinta();
}
new ResizeObserver(mide).observe($("mapa")); textos(); panel(); mide(); if (!calma) lienzo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: "ease-out" });
window.Sedes = { D, media, abre, muestra, centro, REF, px: q => pos(q), estado: () => ({ yo: foto(), ve, n: cuantas(), m: sedes().length ? media(sedes()) : 0, casi }) };
