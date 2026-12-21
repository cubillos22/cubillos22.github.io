// Página «Un predio, tres oficinas». Todo se calcula en el navegador: no se guarda ni se envía nada.
import { dibuja } from "./manzana.js";
const $ = s => document.querySelector(s), quieto = matchMedia("(prefers-reduced-motion:reduce)");

/* ---------- mapa corrido ---------- */
const cv = $("#mapa"), corre = $("#corre"), FONDO = 17; let ang = -.52, id = 0;
function pinta() {
  const d = +corre.value, p = Math.round((FONDO - d) / FONDO * 100), an = cv.clientWidth, r = Math.min(2, devicePixelRatio || 1), alto = an < 620 ? .92 : .60;
  const w = Math.round(an * r), h = Math.round(an * alto * r); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  dibuja(cv, d, ang); $("#pct").textContent = p + " %"; $("#mts").textContent = d ? `coincide con el mapa corrido ${String(d).replace(".", ",")} ${d === 1 ? "metro" : "metros"}` : "coincide: el mapa está en su sitio"; corre.setAttribute("aria-valuetext", `${d} metros, coincide el ${p} %`);
}
const suave = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
function lleva(a, ms = 1500) { cancelAnimationFrame(id); const de = +corre.value, t0 = performance.now(); if (quieto.matches) { corre.value = a; return pinta(); } const paso = t => { const k = Math.min(1, (t - t0) / ms); corre.value = de + (a - de) * suave(k); ang = -.52 + .16 * Math.sin(k * Math.PI); pinta(); if (k < 1) id = requestAnimationFrame(paso); else $("#corrige").textContent = +corre.value ? "Corregir la manzana" : "Volver a correrlo"; }; id = requestAnimationFrame(paso); }
corre.addEventListener("input", () => { cancelAnimationFrame(id); $("#corrige").textContent = +corre.value ? "Corregir la manzana" : "Volver a correrlo"; pinta(); });
$("#corrige").addEventListener("click", () => lleva(+corre.value ? 0 : 10)); new ResizeObserver(pinta).observe(cv.parentElement); pinta();

/* ---------- cuatro áreas ---------- */
const NOM = { e: "Escritura", f: "Folio de matrícula", c: "Catastro", m: "Medición en campo" }, num = v => { const s = String(v).trim().replace(/\s|m²|m2/gi, ""); if (!s) return NaN; return +(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s); }, fm = n => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });
$("#cuatro").addEventListener("submit", e => e.preventDefault());
$("#cuatro").addEventListener("input", () => {
  const f = new FormData($("#cuatro")), d = Object.keys(NOM).map(k => [k, num(f.get(k))]).filter(([, v]) => v > 0 && isFinite(v)), mx = Math.max(...d.map(a => a[1])), mn = Math.min(...d.map(a => a[1])), caja = $("#barras"); caja.textContent = "";
  for (const [k, v] of d) { const r = document.createElement("div"), s = document.createElement("span"), c = document.createElement("span"), i = document.createElement("i"); if (k === "m") r.className = "m"; s.textContent = NOM[k]; i.style.width = Math.max(18, v / mx * 100) + "%"; i.textContent = fm(v) + " m²"; c.append(i); r.append(s, c); caja.append(r); }
  const q = $("#dice"); if (d.length < 2) { q.textContent = "Con dos áreas ya se puede comparar."; return; }
  const dif = mx - mn, por = dif / mn * 100, a = d.find(z => z[1] === mx)[0], b = d.find(z => z[1] === mn)[0];
  if (dif === 0) { q.textContent = "Coinciden. Revise también los linderos: dos lotes distintos pueden tener la misma área."; return; }
  const tiene = k => d.some(z => z[0] === k); q.textContent = `Entre ${NOM[a].toLowerCase()} y ${NOM[b].toLowerCase()} hay ${fm(dif)} m² de diferencia (${fm(por)} %). ` + (tiene("m") ? "Lleve esta tabla y el plano al gestor catastral: él dice si la diferencia cabe en las tolerancias o si toca rectificar." : "Falta la medición en campo. Sin ella no se sabe cuál de los papeles tiene la razón.");
});

/* ---------- plazos: días hábiles con los festivos de Colombia ---------- */
const mas = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n), cla = d => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate();
function pascua(a) { const g = a % 19, c = Math.floor(a / 100), h = (c - Math.floor(c / 4) - Math.floor((8 * c + 13) / 25) + 19 * g + 15) % 30, i = h - Math.floor(h / 28) * (1 - Math.floor(29 / (h + 1)) * Math.floor((21 - g) / 11)), j = (a + Math.floor(a / 4) + i + 2 - c + Math.floor(c / 4)) % 7, l = i - j, m = 3 + Math.floor((l + 40) / 44); return new Date(a, m - 1, l + 28 - 31 * Math.floor(m / 4)); }
const memo = new Map(); function festivos(a) { if (memo.has(a)) return memo.get(a); const s = new Set(), lunes = d => mas(d, (8 - d.getDay()) % 7), p = pascua(a); for (const [m, d] of [[0, 1], [4, 1], [6, 20], [7, 7], [11, 8], [11, 25]]) s.add(cla(new Date(a, m, d))); for (const [m, d] of [[0, 6], [2, 19], [5, 29], [7, 15], [9, 12], [10, 1], [10, 11]]) s.add(cla(lunes(new Date(a, m, d)))); for (const n of [-3, -2, 43, 64, 71]) s.add(cla(mas(p, n))); memo.set(a, s); return s; }
export const habil = d => d.getDay() % 6 !== 0 && !festivos(d.getFullYear()).has(cla(d));
export function vence(d, n) { while (!habil(d)) d = mas(d, 1); while (n) { d = mas(d, 1); if (habil(d)) n--; } return d; }
const dia = $("#dia"), hoy = new Date(); dia.value = [hoy.getFullYear(), String(hoy.getMonth() + 1).padStart(2, "0"), String(hoy.getDate()).padStart(2, "0")].join("-");
function plazo() { const [a, m, d] = dia.value.split("-").map(Number); if (!a || a < 1990 || a > 2100) { $("#hasta").textContent = "Escriba una fecha"; $("#vence").textContent = "…"; $("#cuenta").textContent = ""; return; } const n = +document.querySelector("[name=tipo]:checked").value, v = vence(new Date(a, m - 1, d), n), t = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()), q = Math.round((v - t) / 864e5);
  $("#hasta").textContent = q < 0 ? "El plazo venció el" : "Tienen hasta el"; $("#vence").textContent = v.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long", year: "numeric" }); $("#cuenta").textContent = `${n} días hábiles` + (q < 0 ? `. Hace ${-q} ${q === -1 ? "día" : "días"}.` : q ? `. Faltan ${q} ${q === 1 ? "día" : "días"} de calendario.` : ". Es hoy."); }
dia.addEventListener("input", plazo); document.querySelectorAll("[name=tipo]").forEach(r => r.addEventListener("change", plazo)); plazo();

$("#copia").addEventListener("click", async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($("#modelo").textContent); b.textContent = "Copiado"; } catch { getSelection().selectAllChildren($("#modelo")); b.textContent = "Seleccionado: cópielo"; } setTimeout(() => b.textContent = "Copiar el modelo", 2500); });
const vs = [...document.querySelectorAll("video")]; vs.forEach(v => v.addEventListener("play", () => vs.forEach(o => o !== v && o.pause())));

/* ---------- la herencia que da vueltas ---------- */
const RON = { vive: [["El dueño", "pide corregir"], ["El catastro", "revisa y corrige"], ["Registro", "inscribe"]], murio: [["Para registrar", "hay que corregir"], ["Para corregir", "hay que ser dueño"], ["Para ser dueño", "hay que registrar"]], pide: [["El heredero", "lo prueba y pide"], ["Tres oficinas,", "un solo borrador"], ["Registro", "inscribe"]] };
const RDI = { vive: "Si el dueño vive, son tres pasos. Él pide, el catastro revisa y registro inscribe.", murio: "Para registrar hay que corregir. Para corregir hay que ser el dueño. Para ser el dueño hay que registrar.", pide: "Si el heredero pudiera pedir, el trámite no moriría con el dueño. Pedir no es adjudicar: nadie queda dueño por pedir que midan." };
const ron = $("#ronda"), nodos = [...ron.querySelectorAll(".nodo")], papel = $("#papel"), arco = $("#arco"); let rid = 0, vuelta = 0, caso = "murio";
const pon = v => { const a = (v % 1) * Math.PI * 2 - Math.PI / 2; papel.setAttribute("transform", `translate(${(380 + 222 * Math.cos(a)).toFixed(1)} ${(330 + 222 * Math.sin(a)).toFixed(1)}) rotate(${(Math.sin(v * 25) * 7).toFixed(1)})`); arco.style.strokeDashoffset = caso === "murio" ? 0 : 100 - Math.min(1, v) * 100; };
const letras = v => { $("#vueltas").textContent = caso === "murio" ? v : v >= 1 ? "Listo" : ""; $("#cual").textContent = caso === "murio" ? (v === 1 ? "vuelta" : "vueltas") : ""; };
function rueda(c, anima) {
  cancelAnimationFrame(rid); if (c !== caso) vuelta = 0; caso = c; nodos.forEach((n, i) => { const [a, b] = n.querySelectorAll("text"); a.textContent = RON[c][i][0]; b.textContent = RON[c][i][1]; });
  document.querySelectorAll(".elige button").forEach(b => b.setAttribute("aria-pressed", b.dataset.c === c)); $("#rdice").textContent = RDI[c];
  const de = c === "murio" ? vuelta : 0, a = c === "murio" ? de + 3 : 1, ms = c === "murio" ? 4800 : 1900; if (!anima) { vuelta = a; pon(c === "murio" ? .2 : 1); return letras(a); }
  const t0 = performance.now(), paso = t => { const k = Math.min(1, (t - t0) / ms), v = de + (a - de + (c === "murio" ? .2 : 0)) * k; pon(v); letras(Math.floor(v + 1e-6)); if (k < 1) rid = requestAnimationFrame(paso); else vuelta = a; }; rid = requestAnimationFrame(paso);
}
document.querySelector(".elige").addEventListener("click", e => { const b = e.target.closest("button"); if (b) rueda(b.dataset.c, true); });   // el clic es de quien mira: siempre se mueve
rueda("murio", false); if (!quieto.matches) { vuelta = 0; letras(0); new IntersectionObserver((v, o) => { if (v[0].isIntersecting) { o.disconnect(); rueda("murio", true); } }, { threshold: .5 }).observe(ron); }
