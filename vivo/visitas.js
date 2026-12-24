/* ¿En qué orden las visitas? Doce visitas en Bogotá: cada quien arma su ruta tocando el mapa o la lista, y la compara con la lista, con «siempre a la más cercana» y con el mejor orden.
   Distancias y trazos por calle: OSRM sobre OpenStreetMap, ya bajados (tools/visitas_osrm.py). El mejor orden y la cuenta de los 11! órdenes son exactos (tools/visitas_datos.py). */
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a;
const num = (v, d = 0) => v.toLocaleString(EN ? "en-US" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" }), km1 = m => num(m / 1000, 1), km0 = m => num(Math.round(m / 1000));
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
if (EN) { document.documentElement.lang = "en"; document.title = "What order would you visit them in? · Miguel Cubillos"; }
const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, boton = (x, fn, c) => { const b = el("button", c, x); b.type = "button"; b.onclick = fn; return b; };
const NS = "http://www.w3.org/2000/svg", svg = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const D = await fetch("data/visitas.json?v=1").then(r => r.json()), n = D.n.length, TODOS = 39916800;
const TR = Object.fromEntries(Object.entries(D.t).map(([k, d]) => { let x = d[0], y = d[1]; const q = [[x, y]]; for (let i = 2; i < d.length; i += 2) q.push([x += d[i], y += d[i + 1]]); return [k, q]; }));
const largo = o => { let s = 0; for (let i = 1; i < o.length; i++) s += D.m[o[i - 1]][o[i]]; return s; };
const puesto = m => { let a = 0, b = D.top.length; while (a < b) { const c = a + b >> 1; D.top[c] < m ? a = c + 1 : b = c; } return a + 1; };   // cuántos son más cortos, más uno
const parte = m => { const x = m / 1000 - D.pct0, i = Math.max(0, Math.min(D.pct.length - 2, Math.floor(x))), u = Math.max(0, Math.min(1, x - i)); return D.pct[i] + (D.pct[i + 1] - D.pct[i]) * u; };   // qué parte de los órdenes es así o más corta

/* ---------- estado: mi ruta empieza siempre en la primera de la lista ---------- */
const PL = { lista: { o: D.lista, n: t("El orden de la lista", "The list order") }, yo: { o: null, n: t("Tú", "You") }, cerca: { o: D.cerca, n: t("Siempre a la más cercana", "Always the nearest one") }, mejor: { o: D.mejor, n: t("El mejor orden", "The best order") } };
let yo = [0], pasos = [], ve = "lista", vistos = new Set(["lista"]), gira = 0, W = 0, H = 0, esc = 1, ox = 0, oy = 0, mira = -1; PL.yo.o = yo;
const MB = largo(D.mejor), ML = largo(D.lista), fin = () => yo.length === n;

$("h").textContent = t("¿En qué orden las visitas?", "What order would you visit them in?"); $("l").setAttribute("aria-label", t("Las doce visitas", "The twelve visits")); $("c").setAttribute("aria-label", t("Comparar los órdenes", "Compare the orders"));
$("lim").textContent = t("Doce bibliotecas públicas, de ejemplo: no son clientes de nadie. Se sale siempre de la primera y no se vuelve. Distancias por calle: OSRM sobre © OpenStreetMap, sin trancón. Lotes: Catastro Bogotá, CC BY 4.0.",
  "Twelve public libraries, as an example: they are nobody’s clients. You always start at the first one and do not go back. Street distances: OSRM on © OpenStreetMap, without traffic. Lots: Catastro Bogotá, CC BY 4.0.");
const osm = el("a", "", "© OpenStreetMap"); osm.href = "https://www.openstreetmap.org/copyright"; osm.target = "_blank"; osm.rel = "noopener"; $("cred").append(osm, " · Catastro Bogotá");

/* ---------- el mapa: metros a pixeles, con la ciudad a la derecha del número ---------- */
const fila = $("fila"), g = $("g"), capas = { otra: svg("g", { class: "otra" }), va: svg("g", { class: "va" }), pre: svg("g", { class: "pre" }) }; g.append(capas.otra, capas.va, capas.pre);
const X = D.p.map(p => p[0]), Y = D.p.map(p => p[1]), LADO = { 0: "d", 9: "d", 10: "i" }, FONDO = { x: -21736, y: 21221.2, e: 17.875, w: 1728, h: 2160 };   // el fondo es el mapa de lotes del video
const pt = [], pos = ([x, y]) => [ox + x / esc, oy - y / esc], trazo = q => "M" + q.map(p => pos(p).map(v => v.toFixed(1)).join(" ")).join("L");
const botones = D.n.map((s, i) => { const b = boton("", () => toca(i), "v"), u = el("u", LADO[i] || "d", s); b.append(el("b"), u); b.dataset.i = i; b.onfocus = () => previa(i); b.onblur = () => previa(-1); $("p").append(b); return b; });
function mide() {
  const c = $("mapa").getBoundingClientRect(), estrecho = c.width < 620; if (!c.width || !c.height || (c.width === W && c.height === H)) return; W = c.width; H = c.height;
  const mx = estrecho ? 26 : 90, arr = estrecho ? 26 : 56, aba = estrecho ? 48 : 84, a = Math.max(...X) - Math.min(...X), h = Math.max(...Y) - Math.min(...Y);
  esc = Math.max(h / (H - arr - aba), a / (W * (estrecho ? .74 : .6) - mx)); oy = arr + (H - arr - aba - h / esc) / 2 + Math.max(...Y) / esc; ox = W - (estrecho ? mx : Math.max(56, 1700 / esc)) - Math.max(...X) / esc; const aba2 = innerWidth <= 820 || innerWidth <= innerHeight; if (aba2 !== (fila.parentNode === $("mando"))) (aba2 ? $("mando") : document.querySelector(".dice")).append(fila);
  g.setAttribute("viewBox", `0 0 ${W} ${H}`); const f = $("fondo").style, k = FONDO.e / esc; f.width = FONDO.w * k + "px"; f.height = FONDO.h * k + "px"; f.left = ox + FONDO.x / esc + "px"; f.top = oy - FONDO.y / esc + "px";
  D.p.forEach((p, i) => { pt[i] = pos(p); });
  const sep = estrecho ? 23 : 25; for (let r = 0; r < 30; r++) for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const dx = pt[j][0] - pt[i][0], dy = pt[j][1] - pt[i][1], d = Math.hypot(dx, dy); if (d < sep) { const q = (sep - d) / 2 / (d || 1); pt[i][0] -= dx * q; pt[i][1] -= dy * q; pt[j][0] += dx * q; pt[j][1] += dy * q; } }   // dos visitas muy juntas se separan lo justo para poder tocarlas
  botones.forEach((b, i) => { b.style.transform = `translate(${pt[i][0].toFixed(1)}px,${pt[i][1].toFixed(1)}px)`; }); dibuja(false);
}

/* ---------- trazos ---------- */
const lineas = (gr, d, anima, ms) => {                            // borde negro debajo, para que se lea dónde se cruza la ruta
  const a = svg("path", { d, class: "bo", pathLength: 1 }), b = svg("path", { d, class: "li", pathLength: 1 }); gr.append(a, b);
  if (anima && !calma) for (const p of [a, b]) p.animate([{ strokeDasharray: "0 1" }, { strokeDasharray: "1 1" }], { duration: ms, easing: "linear", fill: "none" });
};
const ruta = o => o.slice(1).map((k, i) => TR[`${o[i]},${k}`]);
function dibuja(anima, solo) {                                    // anima: true = la ruta completa se recorre; solo = nada más el último tramo
  const o = PL[ve].o; capas.otra.replaceChildren(); capas.pre.replaceChildren(); if (!solo) capas.va.replaceChildren(); g.dataset.ve = ve;
  if (ve !== "yo" && fin()) ruta(yo).forEach(q => lineas(capas.otra, trazo(q)));
  if (solo) lineas(capas.va, trazo(ruta(o).at(-1)), true, 520);
  else if (anima && o.length > 1) { const T = largo(o), DU = dura(o); let s = 0; ruta(o).forEach((q, i) => { const m = D.m[o[i]][o[i + 1]], d = trazo(q), a = svg("path", { d, class: "bo", pathLength: 1 }), b = svg("path", { d, class: "li", pathLength: 1 }); capas.va.append(a, b); if (!calma) for (const p of [a, b]) p.animate([{ strokeDasharray: "0 1", opacity: 0 }, { strokeDasharray: "0 1", opacity: 1, offset: .001 }, { strokeDasharray: "1 1", opacity: 1 }], { delay: s / T * DU, duration: Math.max(30, m / T * DU), fill: "backwards" }); s += m; }); }
  else ruta(o).forEach(q => lineas(capas.va, trazo(q)));
}
const DUR = 2600, dura = o => Math.min(DUR, 520 * (o.length - 1));   // la ruta completa se recorre en 2,6 s; el primer tramo, en medio segundo
function previa(i) {                                              // al pasar por encima: por dónde iría y cuánto suma
  if (i === mira) return; mira = i; capas.pre.replaceChildren(); botones.forEach((b, k) => b.classList.toggle("so", k === i)); $("mas").hidden = true;
  if (i < 0 || (ve !== "yo" && ve !== "lista") || (ve === "lista" && yo.length > 1) || yo.includes(i)) return; const u = yo.at(-1);
  capas.pre.append(svg("path", { d: trazo(TR[`${u},${i}`]) })); const m = $("mas"); m.textContent = `+${km1(D.m[u][i])} km`; m.hidden = false; m.style.transform = `translate(${Math.min(W - 84, pt[i][0] - 34)}px,${pt[i][1] - 44}px)`;
}

/* ---------- jugar ---------- */
const pone = o => { pasos.push(yo); yo = PL.yo.o = o; }, deshace = () => { yo = PL.yo.o = pasos.pop(); ve = "yo"; todo(false); }, empieza = () => { pone([0]); ve = "yo"; todo(false); };
function toca(i) {
  previa(-1); const j = yo.indexOf(i); if (ve !== "yo" && j >= 0 && yo.length > 1) return muestra("yo");
  if (j >= 0) { if (j < yo.length - 1) pone(yo.slice(0, j + 1)); ve = "yo"; return todo(false); }   // tocar una ya numerada devuelve la ruta a ese punto
  const venia = ve; pone([...yo, i]); ve = "yo"; if (yo.length === n - 1) yo.push([...Array(n).keys()].find(k => !yo.includes(k)));   // la última no hay que tocarla: es la que queda
  todo(true, venia !== "yo" || yo.length === n ? null : i);
}
const muestra = k => { if (k !== "yo") vistos.add(k); ve = k; todo(true); };
function cuenta(v, ms) {
  cancelAnimationFrame(gira); const k = $("k"), a = cuenta.v || 0, pon = x => { cuenta.v = x; k.textContent = `${km0(x)} km`; }; if (calma || document.hidden || !ms) return pon(v);
  const t0 = performance.now(), paso = h => { const u = Math.max(0, Math.min(1, (h - t0) / ms)); pon(a + (v - a) * u); if (u < 1) gira = requestAnimationFrame(paso); else pon(v); }; gira = requestAnimationFrame(paso);
}
function dice() {
  const o = PL[ve].o, m = largo(o), f = $("fila"), T = $("t"); f.replaceChildren(); let x;
  if (ve === "lista") x = yo.length > 1 ? t(`en el orden de la lista: ${num((ML - MB) / 1000)} más que el mejor.`, `in list order: ${num((ML - MB) / 1000)} more than the best.`) : t("en el orden de la lista. ¿Cuánto le bajas? Toca las visitas en tu orden.", "in list order. How much can you save? Tap the visits in your order.");
  else if (ve === "cerca") x = t(`yendo siempre a la más cercana. Suena bien, pero deja ${num((m - MB) / 1000)} km de más.`, `always going to the nearest one. It sounds right, but it adds ${num((m - MB) / 1000)} extra km.`);
  else if (ve === "mejor") x = t(`en el mejor orden. De ${num(TODOS)} posibles, no hay uno más corto.`, `in the best order. Out of ${num(TODOS)} possible ones, none is shorter.`);
  else if (yo.length === 1) x = t(`Sales de ${D.n[0]}. ¿A cuál vas primero?`, `You start at ${D.n[0]}. Where do you go first?`);
  else if (!fin()) { const u = yo.at(-1); x = t(`Vas en ${D.n[u]}, la ${yo.length} de ${n}.`, `You are at ${D.n[u]}, stop ${yo.length} of ${n}.`); }
  else if (m === MB) x = t(`¡Ese es! De ${num(TODOS)} órdenes posibles, no hay uno más corto.`, `That’s the one! Out of ${num(TODOS)} possible orders, none is shorter.`);
  else {
    const dl = Math.round((ML - m) / 1000), r = puesto(m), p = parte(m) * 100, c = dl > 0 ? t(`${dl} menos que la lista`, `${dl} less than the list`) : dl < 0 ? t(`${-dl} más que la lista`, `${-dl} more than the list`) : t("lo mismo que la lista", "the same as the list"), q = Math.max(1, Math.round((m - MB) / 1000));
    x = t(`${c} y ${q} más que el mejor. `, `${c} and ${q} more than the best. `) + (r <= D.top.length ? t(`Puesto ${num(r)} entre ${num(TODOS)}.`, `Rank ${num(r)} out of ${num(TODOS)}.`) : p < 50 ? t(`Más corto que el ${num(Math.min(99.9, 100 - p), 1)} % de los posibles.`, `Shorter than ${num(Math.min(99.9, 100 - p), 1)}% of all possible ones.`) : t(`Uno al azar suele dar ${num(D.mitad)}.`, `A random one is usually around ${num(D.mitad)}.`));
  }
  T.textContent = x;
  if (ve === "yo") { if (fin() && m !== MB) f.append(boton(t("Ver el mejor", "See the best"), () => muestra("mejor"), "b r")); if (pasos.length) f.append(boton(t("Deshacer", "Undo"), deshace, "b s")); if (yo.length > 1) f.append(boton(fin() ? t("Otra vez", "Again") : t("Empezar de nuevo", "Start over"), empieza, "b s")); }
  else if (yo.length > 1) f.append(boton(fin() ? t("Volver al tuyo", "Back to yours") : t("Seguir con el tuyo", "Keep going"), () => muestra("yo"), "b r"));
  else if (ve !== "lista") f.append(boton(t("Armar el mío", "Make mine"), () => { ve = "yo"; todo(false); }, "b r"));
  else f.append(boton(t("Ver el mejor", "See the best"), () => muestra("mejor"), "b s"));
}
function lista() {                                                // mientras se arma, las filas no se mueven; al terminar toman el orden de la ruta
  const o = PL[ve].o, orden = ve === "yo" && !fin() ? D.lista : o, l = $("l"), foco = document.activeElement?.dataset?.f, antes = new Map([...l.children].map(b => [b.dataset.f, b.getBoundingClientRect()]));
  l.replaceChildren(...orden.map(i => { const j = o.indexOf(i), b = boton("", () => toca(i), "f" + (j >= 0 ? " ya" : "")); b.dataset.f = i; b.append(el("b", "", j >= 0 ? j + 1 : ""), el("span", "", D.n[i]), el("em", "", j > 0 ? km1(D.m[o[j - 1]][i]) : j === 0 ? t("salida", "start") : "")); b.onpointerenter = e => { if (e.pointerType === "mouse") previa(i); }; b.onpointerleave = () => previa(-1); b.onfocus = () => { if (b.matches(":focus-visible")) previa(i); }; b.onblur = () => previa(-1); return b; }));
  if (foco) l.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll: true });
  if (!calma) for (const b of l.children) { const a = antes.get(b.dataset.f), d = b.getBoundingClientRect(); if (a && (Math.abs(a.top - d.top) > 2 || Math.abs(a.left - d.left) > 2)) b.animate([{ transform: `translate(${a.left - d.left}px,${a.top - d.top}px)` }, { transform: "none" }], { duration: 480, easing: "cubic-bezier(.2,.8,.2,1)" }); }
}
function compara() {
  const c = $("c"), max = 180000, foco = document.activeElement?.dataset?.c;
  if (!c.children.length) for (const k in PL) { const b = boton("", () => muestra(k), "q"); b.dataset.c = k; b.append(el("span", "", PL[k].n), el("em"), el("i")); c.append(b); }
  for (const b of c.children) { const k = b.dataset.c, m = largo(PL[k].o), sabe = k === "yo" ? yo.length > 1 : vistos.has(k) || fin(); b.setAttribute("aria-pressed", String(ve === k)); b.disabled = k === "yo" && yo.length < 2; b.querySelector("em").textContent = sabe ? km0(m) : k === "yo" ? "–" : "?"; b.querySelector("i").style.width = sabe ? Math.min(100, m / max * 100) + "%" : "0"; b.setAttribute("aria-label", `${PL[k].n}: ${sabe ? km0(m) + " km" : k === "yo" ? t("sin empezar", "not started") : t("sin ver", "not seen yet")}`); }
  if (foco) c.querySelector(`[data-c="${foco}"]`)?.focus({ preventScroll: true });
}
function todo(anima, ultimo = null) {
  const o = PL[ve].o; mira = -1; $("mas").hidden = true; document.body.classList.toggle("fin", fin() || ve !== "yo" && vistos.size > 1); document.body.dataset.ve = ve; dibuja(anima, ultimo != null);
  const larga = anima && ultimo == null, m = largo(o); if (larga) cuenta.v = 0; cuenta(m, larga ? dura(o) : ultimo != null ? 520 : 0); let s = 0;
  botones.forEach((b, i) => { const j = o.indexOf(i); b.firstChild.textContent = j >= 0 ? j + 1 : ""; b.className = "v" + (j >= 0 ? " ya" : "") + (j === o.length - 1 && ve === "yo" && !fin() ? " aqui" : ""); b.setAttribute("aria-label", D.n[i] + (j >= 0 ? t(`, visita ${j + 1}`, `, stop ${j + 1}`) : t(", sin visitar", ", not visited"))); });
  if (larga && !calma) o.forEach((i, j) => { if (j) s += D.m[o[j - 1]][i]; botones[i].firstChild.animate([{ transform: "scale(.4)", opacity: .3 }, { transform: "scale(1.25)", opacity: 1, offset: .6 }, { transform: "none", opacity: 1 }], { delay: s / m * dura(o), duration: 260, fill: "backwards" }); });
  dice(); lista(); compara();
}

/* en el mapa manda la visita más cercana al dedo: no hay que atinarle al punto */
const cual = e => { const c = $("mapa").getBoundingClientRect(), x = e.clientX - c.left, y = e.clientY - c.top; let b = -1, d = e.pointerType === "mouse" ? 34 : 40; pt.forEach((p, i) => { const v = Math.hypot(p[0] - x, p[1] - y) + (ve === "yo" && yo.includes(i) ? 9 : 0); if (v < d) { d = v; b = i; } }); return b; };
$("mapa").addEventListener("click", e => { if (e.target.closest("button,a")) return; const i = cual(e); if (i >= 0) toca(i); });
$("mapa").addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const i = e.target.closest("button,a") ? -1 : cual(e); $("mapa").classList.toggle("mano", i >= 0); previa(i); });
$("mapa").addEventListener("pointerleave", () => previa(-1));
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (ve !== "yo" && yo.length > 1) muestra("yo"); else if (parent !== window) parent.postMessage("vivo:cerrar", location.origin); });
new ResizeObserver(() => mide()).observe($("mapa"));
mide(); todo(true); window.Visitas = { D, toca, muestra, largo, puesto, parte, estado: () => ({ yo: yo.slice(), ve, m: largo(PL[ve].o) }), pt };
