/* ¿Cuántas palmas ves? El visitante cuenta sobre una foto de dron propia y después ve las cajas de Grounding DINO (Apache-2.0)
   a distintos umbrales. Las cajas son las de la corrida real, con su puntaje. */
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a, num = (v, d = 0) => v.toLocaleString(EN ? "en" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d });
if (EN) { document.documentElement.lang = "en"; document.title = "How many palm trees do you see? · Miguel Cubillos"; }
const D = await fetch("data/palmas.json").then(r => r.json()), N = D.palmas.length, marco = $("marco");
$("img").src = `data/palmas${Math.max(innerWidth, innerHeight) * (devicePixelRatio || 1) < 1100 ? "-m" : ""}.webp`; $("img").alt = t("Grupo de palmas en un parque de Melbourne, visto desde un dron", "Group of palm trees in a Melbourne park, seen from a drone");
$("lim").textContent = t("Foto propia de dron, Melbourne, 3 de diciembre de 2023. Conteo real hecho a ojo sobre la misma foto.", "My own drone photo, Melbourne, 3 December 2023. The real count was made by eye on the same photo.");
let marcas = [], t0 = 0, t1 = 0, fase = 0;
const boton = (txt, fn, c = "") => { const b = document.createElement("button"); b.type = "button"; b.className = "b " + c; b.textContent = txt; b.onclick = fn; return b; };
const dist = (a, b) => Math.hypot((a[0] - b[0]) * 1102, (a[1] - b[1]) * 1500);
function pinta() { marco.querySelectorAll(".m,.falta").forEach(e => e.remove()); marcas.forEach((p, i) => { const e = document.createElement("i"); e.className = "m" + (p.mal ? " mal" : ""); e.textContent = i + 1; e.style.left = p[0] * 100 + "%"; e.style.top = p[1] * 100 + "%"; marco.append(e); }); }
function empezar() {
  fase = 0; document.body.classList.remove("ia"); marcas = []; t0 = 0; $("svg").replaceChildren(); $("ctrl").hidden = $("tabla").hidden = true; pinta();
  $("h").textContent = t("¿Cuántas palmas ves?", "How many palm trees do you see?"); $("n").textContent = "0"; $("t").textContent = t("Toca el centro de cada palma. El reloj arranca con la primera.", "Tap the centre of each palm tree. The clock starts with the first one.");
  const ya = boton(t("Ya las conté", "I counted them"), revisar); ya.disabled = true; ya.id = "ya"; $("fila").replaceChildren(ya, boton(t("Borrar la última", "Undo"), () => { marcas.pop(); sigue(); }, "s"));
}
function sigue() { pinta(); $("n").textContent = marcas.length; $("ya").disabled = !marcas.length; }
marco.addEventListener("click", e => {
  if (fase) return; const r = marco.getBoundingClientRect(), p = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  const k = marcas.findIndex(q => dist(p, q) < 26); if (k >= 0) marcas.splice(k, 1); else marcas.push(p); if (!t0) t0 = performance.now(); sigue();
});
function revisar() {
  fase = 1; t1 = (performance.now() - t0) / 1000; const libres = new Set(marcas.keys()); let ok = 0; const faltan = [];
  D.palmas.forEach(p => { let m = -1, d = 115; for (const i of libres) { const x = dist(p, marcas[i]); if (x < d) { d = x; m = i; } } if (m >= 0) { libres.delete(m); ok++; } else faltan.push(p); });
  for (const i of libres) marcas[i].mal = 1; pinta(); faltan.forEach(p => { const e = document.createElement("i"); e.className = "falta"; e.style.left = p[0] * 100 + "%"; e.style.top = p[1] * 100 + "%"; marco.append(e); });
  $("h").textContent = t("Son", "There are"); $("n").innerHTML = N + "<i>.</i>";
  $("t").textContent = ok === N && !libres.size ? t(`Las encontraste todas en ${num(t1, 1)} segundos. Ahora le toca a la IA.`, `You found them all in ${num(t1, 1)} seconds. Now it is the AI's turn.`)
    : t(`Marcaste ${marcas.length} en ${num(t1, 1)} segundos: ${ok} son palmas${faltan.length ? `, te faltaron ${faltan.length} (círculos blancos)` : ""}${libres.size ? ` y ${libres.size} no coinciden (en negro)` : ""}. Ahora le toca a la IA.`, `You marked ${marcas.length} in ${num(t1, 1)} seconds: ${ok} are palm trees${faltan.length ? `, you missed ${faltan.length} (white circles)` : ""}${libres.size ? ` and ${libres.size} do not match (in black)` : ""}. Now it is the AI's turn.`);
  $("fila").replaceChildren(boton(t("Que cuente la IA", "Let the AI count"), maquina, "r"), boton(t("Otra vez", "Try again"), empezar, "s"));
}
// una caja sirve si cubre una palma y no es más grande que el grupo
const clase = D.cajas.map(b => (b[3] - b[1]) * (b[4] - b[2]) > .2 ? "grande" : D.palmas.reduce((a, p, i) => { const d = dist(p, [(b[1] + b[3]) / 2, (b[2] + b[4]) / 2]); return d < a[0] ? [d, i] : a; }, [1e9, -1])); // [distancia, palma]
function maquina() {
  fase = 2; document.body.classList.add("ia"); marco.querySelectorAll(".m,.falta").forEach(e => e.remove());
  $("svg").replaceChildren(...D.cajas.map(b => { const r = document.createElementNS("http://www.w3.org/2000/svg", "rect"); r.setAttribute("x", b[1]); r.setAttribute("y", b[2]); r.setAttribute("width", b[3] - b[1]); r.setAttribute("height", b[4] - b[2]); return r; }));
  $("ctrl").hidden = false; $("tabla").hidden = false; $("h").textContent = t("La IA cuenta", "The AI counts"); $("ul").textContent = t("Mueve el umbral: qué tan segura debe estar para contar una.", "Move the threshold: how sure it must be to count one."); $("ua").textContent = t("Cuenta con dudas", "Counts with doubts"); $("ub").textContent = t("Solo lo más seguro", "Only the surest");
  $("fila").replaceChildren(boton(t("Contar otra vez", "Count again"), empezar, "s"));
  $("lim").textContent = t(`Grounding DINO base (2023, Apache-2.0) sobre esta foto: ${num(D.seg, 2)} s en un portátil. Cajas y puntajes de esa corrida, sin retocar.`, `Grounding DINO base (2023, Apache-2.0) on this photo: ${num(D.seg, 2)} s on a laptop. Boxes and scores from that run, not edited.`);
  $("u").value = 30; umbral();
}
function umbral() {
  const u = $("u").value / 100, v = D.cajas.map(b => b[0] >= u), n = v.filter(Boolean).length, vistas = new Set(); let malas = 0, agarra = false;
  [...$("svg").children].forEach((r, i) => { const c = clase[i]; let mala = c === "grande" || c[0] > 190 || (v[i] && vistas.has(c[1])); if (v[i]) { if (mala) { malas++; if (c === "grande") agarra = true; } else vistas.add(c[1]); } r.setAttribute("class", (v[i] ? "" : "no ") + (mala ? "mala" : "")); });
  $("n").innerHTML = n + "<i>.</i>"; const bien = vistas.size, faltan = N - bien;
  $("tabla").innerHTML = `<b>${num(u, 2)}</b><span>${t("umbral", "threshold")}</span><b>${bien}</b><span>${t("palmas bien marcadas de", "palm trees marked right, out of")} ${N}</span><b>${malas}</b><span>${t("cajas que sobran (en rojo)", "extra boxes (in red)")}</span>`;
  $("t").textContent = n === N ? (malas ? t(`Dio ${N}, el número correcto. Y aun así está mal: una caja agarra el grupo entero y le falta ${faltan === 1 ? "una palma" : faltan + " palmas"}.`, `It says ${N}, the right number. And it is still wrong: one box takes the whole group and ${faltan === 1 ? "one palm tree is" : faltan + " palm trees are"} missing.`) : "")
    : n > N ? t("Cuenta de más. Si nadie mira la foto, ese número se va al informe.", "It counts too many. If nobody looks at the photo, that number goes into the report.") : n === 0 ? t("Con esa exigencia no ve ninguna.", "With that demand it sees none.") : t("Cuenta de menos. Busca el umbral en el que dice 14.", "It counts too few. Find the threshold where it says 14.");
}
$("u").addEventListener("input", umbral);
addEventListener("keydown", e => { if (e.key === "Escape") parent.postMessage("vivo:cerrar", location.origin); });
empezar();
window.Palmas = { D, marcar: p => { marcas = p.slice(); t0 = performance.now() - 9400; sigue(); }, revisar, maquina, umbral: v => { $("u").value = v; umbral(); } };
