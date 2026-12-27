/* ¿Es la misma puerta? Se escribe una dirección y la página la parte, la escribe de cinco maneras y la dibuja: el nombre de la vía es la vía y la puerta queda a los metros que dice la placa.
   También lee una lista completa y junta las que son la misma puerta. Todo pasa aquí: lo que se escribe no se guarda, no se envía y no sale en la dirección de la página. */
import { leer, maneras, LARGA } from "./direcciones-leer.js?v=1";
const $ = i => document.getElementById(i), PQ = new URLSearchParams(location.search), EN = PQ.get("lang") === "en", t = (a, b) => EN ? b : a, num = v => v.toLocaleString(EN ? "en-US" : "es-CO", { useGrouping: "always" });
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
document.documentElement.classList.add(calma ? "calma" : "mueve"); if (EN) { document.documentElement.lang = "en"; document.title = "Is it the same door? · Miguel Cubillos"; }
const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, boton = (x, fn, c) => { const b = el("button", c, x); b.type = "button"; b.onclick = fn; return b; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CIFRA = t(["cero", "una", "dos", "tres", "cuatro", "cinco"], ["zero", "one", "two", "three", "four", "five"]);

/* las cinco escrituras de la publicación y lo que respondió un buscador abierto a cada una (Nominatim, 22-dic-2026) */
const PRUEBA = [["Calle 11 # 4-14", t("llegó", "found it")], ["CL 11 4 14", t("llegó", "found it")], ["Cll. 11 No. 4 - 14", t("a 6,3 km", "6.3 km away")], ["calle once 4-14", t("sin respuesta", "no answer")], ["Cl 11 N° 4 14 La Candelaria", t("sin respuesta", "no answer")]];
/* ejemplo de lista: solo edificios públicos de Bogotá (biblioteca Luis Ángel Arango, museos Botero, Nacional y del Oro, Alcaldía Mayor, biblioteca Virgilio Barco) */
const EJEMPLO = ["Calle 11 # 4-14", "Carrera 7 # 28-66", "CL 11 4 14", "Cra. 8 No. 10 - 65", "Avenida Carrera 60 # 57-60", "Cll. 11 No. 4 - 14", "KR 7 28 66", "Calle 11 # 4-41", "Kra 6 N° 15 88", "calle once 4-14", "carrera séptima 28-66", "AK 60 57 60", "KR 8 10 65", "Cl 11 N° 4 14 La Candelaria"];

/* ---------- estado ---------- */
let modo = "una", txt = PRUEBA[0][0], r = leer(txt), V = PRUEBA.map(p => p[0]), igual = false, ult = r, fijo = 0, W = 0, H = 0, movio = false, claveV = r.clave;
$("h").textContent = t("¿Es la misma puerta?", "Is it the same door?"); $("lb").textContent = t("Escribe una dirección", "Type a Colombian address"); $("b").placeholder = "Calle 11 # 4-14"; $("la").textContent = t("Pega tu lista, una dirección por renglón", "Paste your list, one address per line");
$("lim").textContent = t("Esquema, no es un mapa. En 12.087 puertas de siete zonas de Bogotá (Catastro Bogotá, CC BY 4.0), cerca de la mitad queda a 7 metros o menos de lo que dice su placa. El lector entiende 98,5 de cada 100 direcciones de calle de la lista nacional de colegios (Ministerio de Educación, CC BY-SA 4.0).",
  "A diagram, not a map. Across 12,087 doors in seven areas of Bogotá (Catastro Bogotá, CC BY 4.0), about half are within 7 meters of what their number says. The reader understands 98.5 of every 100 street addresses in the national list of schools (Ministry of Education, CC BY-SA 4.0).");
const MB = [["una", t("Una dirección", "One address")], ["lista", t("Una lista", "A list")]].map(([k, x]) => { const b = boton(x, () => cambia(k), "b"); b.dataset.k = k; $("mando").append(b); return b; }); $("mando").setAttribute("aria-label", t("Qué leer", "What to read"));

/* ---------- una dirección ---------- */
const FALTA = {
  vacio: t("Escribe una dirección con su vía, su cruce y su placa.", "Type an address: street, cross street and door number."), tipo: t("No reconozco el tipo de vía. Prueba con calle, carrera, diagonal, transversal o avenida.", "I can't find the street type. Try calle, carrera, diagonal, transversal or avenida."),
  numero: t("Falta el número de la vía. Por ejemplo, Calle 11.", "The street number is missing. For example, Calle 11."), cruce: t("Falta la vía que cruza, la que va después del #.", "The cross street is missing: the number after the #."), placa: t("Falta la placa, que son los metros desde la esquina.", "The door number is missing: the meters from the corner."),
  rural: t("Las direcciones de vereda, kilómetro o manzana no se leen así. Prueba con una de calle y carrera.", "Rural addresses (vereda, kilometer or block) don't work this way. Try one with calle or carrera.") };
const QUE = { via: t("vía", "street"), cruce: t("vía que cruza", "cross street"), placa: t("placa", "door number"), rumbo: t("sector", "sector"), extra: t("no cambia la puerta", "doesn't change the door") };
function partes() {                                                // lo que se escribió, partido en sus pedazos
  const P = [...r.partes].sort((a, b) => a.i - b.i), R = []; for (let i = 0; i < P.length; i++) { let { k, i: a, j: b } = P[i]; if (k === "tipo") { const s = P[i + 1]; if (!s || s.k === "tipo") continue; k = s.k; b = s.j; i++; } R.push([k, txt.slice(a, b)]); }
  $("pz").replaceChildren(...R.map(([k, x]) => { const s = el("span", k); s.append(el("b", "", x), el("i", "", QUE[k])); return s; }));
}
function escrituras() {
  if (r.ok && (r.clave !== claveV || !V.includes(txt))) { const M = maneras(r); V = PRUEBA.some(p => p[0] === txt) ? PRUEBA.map(p => p[0]) : M.includes(txt) ? M : [txt, ...M.filter(x => x !== txt)].slice(0, 5); if (r.clave !== claveV) igual = false; claveV = r.clave; }
  const L = $("L"), pr = V.every((x, i) => x === PRUEBA[i][0]); L.hidden = $("ig").hidden = !r.ok; $("con").textContent = r.ok ? igual ? t("Una sola manera", "One way") : t("Cinco maneras", "Five ways") : ""; $("ig").textContent = igual ? t("Ver las cinco", "See all five") : t("Escribirlas igual", "Write them the same"); $("ig").setAttribute("aria-pressed", igual); $("ig").classList.toggle("r", !igual);
  if (r.ok) { while (L.children.length < 5) { const li = el("li"), b = boton("", () => { pon(b.dataset.x); }, ""); b.append(el("b"), el("b"), el("em")); li.append(b); L.append(li); }
    [...L.children].forEach((li, i) => { const b = li.firstChild, [x, y, z] = b.children; b.dataset.x = V[i]; x.textContent = V[i].replace(/(?<=\w)-(?=\d)/g, "\u2060-\u2060"); y.textContent = r.corta; z.textContent = pr ? PRUEBA[i][1] : ""; x.ariaHidden = igual; y.ariaHidden = !igual; b.setAttribute("aria-current", !igual && V[i] === txt); }); L.classList.toggle("ig", igual); }
  $("pie").textContent = !r.ok ? "" : (pr && !igual ? t("A la derecha, lo que respondió un buscador de mapas abierto (Nominatim, 22-dic-2026). ", "On the right, what an open map search answered (Nominatim, Dec 22, 2026). ") : "") + t("En Bogotá, los números pares quedan al norte en las calles y al oriente en las carreras.", "In Bogotá, even numbers sit on the north side of a calle and on the east side of a carrera.");
}
let antes = "";
function dice(n, x) { const k = $("k"); k.hidden = n === ""; if (n !== antes) { k.textContent = n; k.classList.remove("salta"); if (!calma && antes !== "") { void k.offsetWidth; k.classList.add("salta"); } antes = n; } if ($("t").textContent !== x) $("t").textContent = x; }
function frase() {
  if (!r.ok) return dice("", FALTA[r.falta]);
  const c = r.corta.replace(/ /g, "\u00a0"); igual ? dice("1", t(`cliente. Escritas igual, las cinco dicen ${c}.`, `client. Written the same way, all five say ${c}.`)) : dice("5", t("clientes distintos para una base que compara letra por letra. La puerta es una sola.", "different clients for a database that compares letter by letter. There is only one door."));
}
function pinta(foco) { ult = r.ok ? r : ult; if ($("b").value !== txt && !foco) $("b").value = txt; partes(); escrituras(); frase(); cuadra(); }
function pon(x, foco) { txt = x; r = leer(x); pinta(foco); }
$("b").addEventListener("input", () => pon($("b").value, true)); $("b").addEventListener("keydown", e => { if (e.key === "Enter") $("b").blur(); }); $("b").addEventListener("paste", e => { const x = e.clipboardData?.getData("text") || ""; if (/\n\s*\S/.test(x.trim())) { e.preventDefault(); $("a").value = x.trim(); cambia("lista"); } });   // si pegan varias, es una lista
$("ig").onclick = () => { igual = !igual; escrituras(); frase(); };

/* ---------- la cuadra ---------- */
const lienzo = document.createElement("canvas").getContext("2d"), ancho = x => { lienzo.font = "italic 900 100px Jost"; return lienzo.measureText(x).width - x.length * 3.5; }, PASOS = [40, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500, 700, 1000, 1500, 2000, 3000, 5000, 9999];
let G = null, nace = !calma;                                       // al abrir, la puerta sale de la esquina y camina hasta su metro
const alReves = d => (/^(KR|AK|TV)$/.test(d.tipo) ? d.cruce?.r === "SUR" : d.cruce?.r === "ESTE");   // hacia el sur y hacia el oriente la cuenta corre al otro lado, así que los pares cambian de mano
const nombreVia = d => { const n = (d.via?.raw || d.nomVia || (d.via?.nom ?? (d.via ? [d.via.n + d.via.l, d.via.b, d.via.l2, d.via.r].filter(Boolean).join(" ") : ""))); return `${LARGA[d.tipo][0]} ${n}`.trim().toUpperCase(); };
let dib = "", lads = [];                                          // lo último que se dibujó: al arrastrar solo cambia la puerta, así que calles y regla no se rehacen
function mide() { const c = $("plano").getBoundingClientRect(); W = c.width; H = c.height; dib = ""; }
function cuadra() {
  if (!W) mide(); if (!W || modo !== "una") return; const cel = W < 560, hay = !!r.tipo, d = r;
  const av = Math.round(clamp(H * .19, 52, 170)), ac = Math.round(clamp(W * .125, 46, 150)), yo = Math.round(H * (cel ? .6 : .62) - av / 2), xo = Math.round(W * (cel ? .04 : .05)), X0 = xo + ac, tope = fijo || PASOS.find(p => p >= (r.placa || 14) * 1.3) || 9999, esc = (W - X0 - (cel ? 14 : 30)) / tope; G = { av, yo, X0, tope, esc };
  const nv = hay ? nombreVia(d) : t("¿QUÉ VÍA?", "WHICH STREET?"), nc = d.cruce ? (r.ok ? (r.tipoCruce ? LARGA[d.tc || r.tipoCruce][0] + " " : "") + r.nomCruce : String(d.cruce.n)).toUpperCase() : t("¿CRUCE?", "CROSS?");
  const par = r.placa != null ? r.placa % 2 === 0 : true, abajo = par !== alReves(d.tipo ? d : ult); G.abajo = abajo; G.rev = alReves(d.tipo ? d : ult);
  const K = [W, H, nv, nc, tope, abajo, G.rev].join("|"); if (K !== dib) { dib = K;
  const vi = $("vi"), cr = $("cr"); vi.style.cssText = `left:0;right:0;top:${yo}px;height:${av}px`; cr.style.cssText = `left:${xo}px;width:${ac}px;top:0;bottom:0`; vi.classList.toggle("duda", !hay); cr.classList.toggle("duda", !d.cruce);
  const a = ancho(nv), s = Math.min(av * .92, (W - X0 - (cel ? 20 : 40)) / a * 100) / 100, b = vi.firstChild; b.textContent = nv; b.style.transform = `translate(${X0 + (cel ? 8 : 16)}px,${(av - 104 * s) / 2}px) scale(${s})`;
  const a2 = ancho(nc), largo = H - 16, s2 = Math.min(ac * .84, largo / a2 * 100) / 100, b2 = cr.firstChild; b2.textContent = nc; b2.style.transform = `translate(${(ac - 104 * s2) / 2}px,${H - 10}px) rotate(-90deg) scale(${s2})`;
  const paso = [10, 20, 50, 100, 200, 500, 1000, 2500].find(p => tope / p <= (cel ? 5 : 8)) || 5000, R = [], cab = cel ? 18 : 30;
  for (let m = paso; m < tope; m += paso) { const x = X0 + m * esc; for (const y of [yo - cab, yo + av]) { const e = el("i", "raya"); e.style.cssText = `left:${x}px;top:${y}px;height:${cab}px`; R.push(e); } const q = el("span", "met", num(m) + " m"); q.style.cssText = `left:${x}px;top:${abajo ? yo - cab - (cel ? 15 : 18) : yo + av + cab + 5}px`; if (x < W - (cel ? 60 : 110)) R.push(q); }
  const l1 = el("span", "lad", G.rev ? t("pares", "even") : t("impares", "odd")), l2 = el("span", "lad", G.rev ? t("impares", "odd") : t("pares", "even")); l1.style.top = yo - (cel ? 17 : 24) + "px"; l2.style.top = yo + av + (cel ? 5 : 10) + "px"; R.push(l1, l2); lads = [l1, l2]; $("re").replaceChildren(...R);
  }
  const pu = $("pu"), me = $("med"), di = $("dis"), si = r.ok; pu.hidden = me.hidden = di.hidden = !si; if (!si) return dado(cel, X0, yo);
  const x = X0 + (nace ? 0 : clamp(r.placa, 0, tope)) * esc, tal = cel || H < 420 ? 12 : H < 700 ? 16 : 26, pb = pu.firstChild; pb.textContent = `${r.nomCruce.replace(/ (SUR|ESTE|NORTE|OESTE)$/, "")}-${r.placa}`; pu.style.setProperty("--t", tal + "px"); const w = pb.offsetWidth, h = pb.offsetHeight, dx = clamp(-w / 2, X0 + 8 - x, W - 10 - x - w); G.px = [x, abajo ? yo + av + tal + h / 2 : yo - tal - h / 2];
  pu.className = abajo ? "ab" : "ar"; if (arrastra) pu.classList.add("va"); pu.style.transform = `translate(${x}px,${abajo ? yo + av : yo}px)`; pb.style.transform = `translate(${dx}px,${abajo ? tal : -tal - h}px)`; me.style.cssText = `left:${X0}px;top:${abajo ? yo + av - 3 : yo - 3}px;width:${x - X0}px`;
  di.replaceChildren(el("span", "", cel ? t(`a unos ${num(r.placa)} m`, `about ${num(r.placa)} m`) : t(`a unos ${num(r.placa)} m de la esquina`, `about ${num(r.placa)} m from the corner`)), ...(movio ? [] : [el("br"), el("u", "", t("Arrástrala", "Drag it"))])); const dw = di.offsetWidth, dh = di.offsetHeight, der = x + dx + w + 12, izq = x + dx - dw - 12, cabe = der + dw < W - (cel ? 8 : 74); di.style.transform = `translate(${cabe ? der : Math.max(X0 + 6, izq)}px,${(abajo ? yo + av + tal + (h - dh) / 2 : yo - tal - h + (h - dh) / 2)}px)`; di.style.textAlign = cabe ? "left" : "right"; di.style.visibility = cabe || izq > X0 + 4 ? "" : "hidden"; di.style.left = di.style.top = "0"; lads[abajo ? 0 : 1].hidden = false; lads[abajo ? 1 : 0].hidden = (cabe ? der + dw : x + dx + w) > W - (cel ? 66 : 84);   // «pares» no se encima con la placa ni con su nota
  pu.setAttribute("aria-valuemin", 1); pu.setAttribute("aria-valuemax", tope); pu.setAttribute("aria-valuenow", r.placa); pu.setAttribute("aria-label", t("Placa de la puerta", "Door number")); pu.setAttribute("aria-valuetext", t(`Placa ${r.placa}, lado ${par ? "par" : "impar"}, a unos ${r.placa} metros de la esquina`, `Number ${r.placa}, ${par ? "even" : "odd"} side, about ${r.placa} meters from the corner`));
  dado(cel, X0, yo);
}
function dado(cel, X0, yo) { const d = $("dice"); d.style.left = X0 + (cel ? 12 : 20) + "px"; d.style.right = "0"; }

/* arrastrar la puerta: cambia la placa en lo que se escribió, y de lado si se cruza la calle */
let arrastra = false, agarre = 0;
function mueve(n) { if (!r.ok) return; const p = r.partes.find(q => q.k === "placa"); n = clamp(n, 1, G.tope); if (n === r.placa) return; movio = true; pon(txt.slice(0, p.i) + n + txt.slice(p.j)); }
function aqui(e, corre = 0) { const c = $("plano").getBoundingClientRect(), x = e.clientX - c.left + corre, y = e.clientY - c.top, par = (y > G.yo + G.av / 2) !== G.rev; let n = Math.round((x - G.X0) / G.esc); if ((n % 2 === 0) !== par) n += (x - G.X0) / G.esc > n ? 1 : -1; if (n < 1) n = par ? 2 : 1; if (n > G.tope) n -= 2; return n; }
$("pu").addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); $("pu").focus({ preventScroll: true }); arrastra = true; agarre = G.px[0] - (e.clientX - $("plano").getBoundingClientRect().left); fijo = G.tope; $("pu").setPointerCapture(e.pointerId); $("plano").classList.add("lleva"); $("pu").classList.add("va"); });
$("pu").addEventListener("pointermove", e => { if (arrastra) mueve(aqui(e, agarre)); }); const suelta = () => { if (!arrastra) return; arrastra = false; fijo = 0; $("plano").classList.remove("lleva"); cuadra(); }; for (const x of ["pointerup", "pointercancel", "lostpointercapture"]) $("pu").addEventListener(x, suelta);
$("pu").addEventListener("keydown", e => { const s = { ArrowRight: 2, ArrowLeft: -2, ArrowUp: 1, ArrowDown: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!s) return; e.preventDefault(); mueve(Math.max(1, r.placa + s)); });
$("plano").addEventListener("click", e => { if (modo !== "una" || !r.ok || e.target.closest("#pu")) return; const c = $("plano").getBoundingClientRect(), x = e.clientX - c.left, y = e.clientY - c.top; if (x > G.X0 && y > G.yo - 90 && y < G.yo + G.av + 90) { fijo = G.tope; mueve(aqui(e)); fijo = 0; } });

/* ---------- una lista ---------- */
let turno = 0, LI = null;
async function lista() {
  const yo = ++turno, X = $("a").value.split(/\r?\n/).map(x => x.trim()).filter(Boolean), M = new Map(), no = [], textos = new Set(); LI = null;
  for (let i = 0; i < X.length; i++) { if (i && i % 2000 === 0) { dice("…", t(`Leyendo ${num(i)} de ${num(X.length)}.`, `Reading ${num(i)} of ${num(X.length)}.`)); await new Promise(q => setTimeout(q)); if (yo !== turno) return; } const x = X[i], q = leer(x); textos.add(x); if (!q.ok) { no.push(x); continue; } const g = M.get(q.clave) || M.set(q.clave, { c: q.corta, n: 0, T: new Set() }).get(q.clave); g.n++; g.T.add(x); }
  const D = [...M.values()].sort((a, b) => b.n - a.n), re = D.filter(g => g.n > 1).length; LI = { X, D, no, textos: textos.size };
  if (!X.length) dice("", t("Pega tu lista en el cuadro: una dirección por renglón.", "Paste your list in the box: one address per line.")); else dice(num(D.length), t(`${D.length === 1 ? "puerta" : "puertas"} en ${num(X.length)} ${X.length === 1 ? "renglón" : "renglones"}. ${textos.size > D.length + no.length ? `Letra por letra parecen ${num(textos.size)} direcciones distintas.` : "Ninguna está escrita de dos maneras."}`, `${D.length === 1 ? "door" : "doors"} in ${num(X.length)} ${X.length === 1 ? "line" : "lines"}. ${textos.size > D.length + no.length ? `Letter by letter they look like ${num(textos.size)} different addresses.` : "None is written in two ways."}`));
  const TOPE = 60, P = D.slice(0, TOPE).map(g => { const b = boton(null, () => { const u = b.querySelector("ul"), a = b.getAttribute("aria-expanded") === "true"; b.setAttribute("aria-expanded", !a); if (u) u.hidden = a; }, "pl" + (g.n > 1 ? " re" : "")); b.setAttribute("aria-expanded", "false"); const T = [...g.T], u = el("ul"); u.hidden = true; u.append(...T.slice(0, 30).map(x => el("li", "", x))); b.append(el("b", "", g.c), el("span", "", g.n === 1 ? t("1 renglón", "1 line") : T.length === 1 ? t(`${num(g.n)} renglones iguales`, `${num(g.n)} identical lines`) : t(`${num(g.n)} renglones, ${num(T.length)} maneras`, `${num(g.n)} lines, ${num(T.length)} ways`)), u); return b; });
  if (D.length > TOPE) { const c = el("div", "pl no"); c.append(el("b", "", "+" + num(D.length - TOPE)), el("span", "", t("puertas más. Salen todas al copiar.", "more doors. Copy to get them all."))); P.push(c); }
  if (no.length) { const c = el("div", "pl no"), u = el("ul"); u.append(...no.slice(0, 12).map(x => el("li", "", x))); c.append(el("b", "", t(`${num(no.length)} sin leer`, `${num(no.length)} not read`)), el("span", "", t("Les falta la vía, el cruce o la placa.", "The street, the cross street or the number is missing.")), u); P.push(c); }
  $("muro").replaceChildren(...P); $("muro").classList.toggle("po", P.length <= 9); $("copia").disabled = !D.length; LI.re = re; acomoda();
}
function acomoda() { if (modo !== "lista") return; const d = $("dice"), c = $("plano").getBoundingClientRect(); d.style.left = "var(--m)"; d.style.right = "0"; $("muro").style.top = Math.min(c.height * .6, d.getBoundingClientRect().bottom - c.top + 18) + "px"; }
const copia = boton(t("Copiar escrita igual", "Copy it rewritten"), async () => { const T = LI.X.map(x => { const q = leer(x); return x + "\t" + (q.ok ? q.corta : ""); }).join("\r\n"); let ok = true; try { await navigator.clipboard.writeText(T); } catch (e) { ok = false; } copia.textContent = ok ? t("Copiada", "Copied") : t("El navegador no dejó copiar", "The browser blocked the copy"); setTimeout(() => { copia.textContent = t("Copiar escrita igual", "Copy it rewritten"); }, 2200); }, "b r"); copia.id = "copia";
const ejem = boton(t("Poner el ejemplo", "Use the sample"), () => { $("a").value = EJEMPLO.join("\n"); lista(); }, "b s"); $("fila").append(copia, ejem);
$("pie2").textContent = t("Lo que pegas no se guarda ni se envía. Misma puerta no siempre es el mismo cliente: en un edificio viven muchos. Y la misma dirección puede existir en varios municipios, así que compara también el municipio.", "What you paste is neither saved nor sent. Same door is not always the same client: many people live in one building. And the same address can exist in several towns, so compare the town too.");
let reloj = 0; $("a").addEventListener("input", () => { clearTimeout(reloj); reloj = setTimeout(lista, 160); });

/* ---------- cambiar de modo, tamaño y arranque ---------- */
function cambia(k) { modo = k; const l = k === "lista"; MB.forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k)); $("bus").hidden = $("uno").hidden = $("cuadra").hidden = l; $("muchas").hidden = $("muro").hidden = !l; $("dice").classList.toggle("li", l); turno++; if (l) { if (!$("a").value) $("a").value = EJEMPLO.join("\n"); lista(); } else pinta(); $("aba").scrollTop = 0; }
new ResizeObserver(() => { mide(); cuadra(); acomoda(); }).observe($("plano"));
await Promise.race([document.fonts.load("italic 900 100px Jost", "CALLE 11"), new Promise(q => setTimeout(q, 1500))]).catch(() => {}); if (nace) $("plano").classList.add("lleva"); cambia("una"); if (nace) requestAnimationFrame(() => requestAnimationFrame(() => { nace = false; $("plano").classList.remove("lleva"); cuadra(); })); document.fonts.ready.then(() => { mide(); cuadra(); acomoda(); });
/* en teléfono, el botón de escribir pasa al final del panel: suelto tapaba la dirección */
const cta = () => { const a = document.querySelector(".demo-cta"); if (a && matchMedia("(max-width:820px),(max-aspect-ratio:1/1)").matches) { $("aba").append(a); return true; } return !!a; }; if (!cta()) { const o = new MutationObserver(() => { if (cta()) o.disconnect(); }); o.observe(document.body, { childList: true }); setTimeout(() => o.disconnect(), 6000); }
window.Direcciones = { estado: () => ({ modo, txt, r, V, igual, G: G && { ...G }, W, H, LI: LI && { x: LI.X.length, d: LI.D.length, no: LI.no.length, t: LI.textos } }), pon, leer, maneras }; document.documentElement.dataset.listo = "1";
