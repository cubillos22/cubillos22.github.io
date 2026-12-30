/* ¿Dónde cae tu lote? El visitante escribe el este y el norte de su plano y ve en la foto satelital a dónde van a dar según el origen con que se lean.
   Nada de lo que escribe se guarda ni se envía: las cuentas corren aquí (origenes-cuentas.js) y al mapa solo se le piden las fotos de la zona. */
import { SIS, ida, vuelta, km, hectarea, numero, lugar } from "./origenes-cuentas.js?v=1";
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a, ix = EN ? 1 : 0;
const num = (v, d = 0) => v.toLocaleString(EN ? "en-US" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" });
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
if (EN) { document.documentElement.lang = "en"; document.title = "Where does your lot land? · Miguel Cubillos"; }
const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, boton = (x, fn, c) => { const b = el("button", c, x); b.type = "button"; b.onclick = fn; return b; };
const D = await fetch("data/origenes.json?v=1").then(r => r.json());
const sis = k => SIS.find(s => s.k === k), nom = s => s.n[ix], kms = v => v < 1 ? num(v * 1000) + " m" : num(v, v < 10 ? 1 : 0) + " km";

/* ---------- estado: los dos números, el origen del plano (base) y el que se está mirando ---------- */
const EJ = [975322.1, 1033598.8]; let Z = EJ.slice(), base = "bo", ve = null, propio = false, P = {}, gira = 0;
$("h").textContent = t("¿Dónde cae tu lote?", "Where does your lot land?"); $("le").textContent = t("Este, en metros", "Easting, in meters"); $("ln").textContent = t("Norte, en metros", "Northing, in meters"); $("l").setAttribute("aria-label", t("Origen con el que se leen los números", "Origin used to read the numbers"));
$("lim").textContent = t("Lo que escribes no se guarda ni se envía: al mapa solo se le piden las fotos de la zona. Orígenes MAGNA-SIRGAS (EPSG 9377 y 3114 a 3118). Límites: DANE y Natural Earth. El ejemplo no es un predio real.",
  "What you type is not saved or sent: the map only asks for photos of the area. MAGNA-SIRGAS origins (EPSG 9377 and 3114 to 3118). Boundaries: DANE and Natural Earth. The example is not a real lot.");

/* ---------- el mapa ---------- */
const map = L.map("map", { zoomControl: false, attributionControl: true, minZoom: 2, maxZoom: 18, zoomSnap: .25, maxBounds: [[-75, -200], [84, 60]], maxBoundsViscosity: .8, zoomAnimation: !calma, fadeAnimation: !calma, markerZoomAnimation: !calma }).setView([4, -84], 4);
L.control.zoom({ position: "bottomright", zoomInTitle: t("Acercar", "Zoom in"), zoomOutTitle: t("Alejar", "Zoom out") }).addTo(map); map.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
const S = "https://server.arcgisonline.com/ArcGIS/rest/services/";
L.tileLayer(S + "World_Imagery/MapServer/tile/{z}/{y}/{x}", { attribution: "Esri, Maxar, Earthstar Geographics", maxNativeZoom: 17, maxZoom: 18, className: "base" }).addTo(map);
map.createPane("rotulos"); Object.assign(map.getPane("rotulos").style, { zIndex: 350, pointerEvents: "none" }); L.tileLayer(S + "Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { pane: "rotulos", maxNativeZoom: 13, maxZoom: 18, opacity: .85 }).addTo(map);
const lineas = L.layerGroup().addTo(map), puntos = {}; map.on("zoomend", () => $("map").classList.toggle("cerca", map.getZoom() >= 11));
SIS.forEach(s => {
  const i = el("i", "p"); i.append(el("u")); const m = puntos[s.k] = L.marker([0, 0], { icon: L.divIcon({ className: "", html: i, iconSize: [0, 0] }), title: "", alt: nom(s), keyboard: false, riseOnHover: true }); m.on("click", () => mira(s.k));
});
const cerca = () => innerWidth <= 820 || innerWidth / innerHeight <= 1, alto = () => document.querySelector(".dice").offsetHeight, caja = () => cerca() ? { paddingTopLeft: [70, alto() - 8], paddingBottomRight: [34, 46] } : { paddingTopLeft: [90, alto()], paddingBottomRight: [80, 70] };
const centro = (p, z) => map.unproject(map.project(p, z).subtract([0, Math.min(alto() - 20, map.getSize().y * .5) / 2]), z);   // el lote queda en la parte libre, debajo del número
const pt = k => [P[k].q[1], P[k].q[0]], arco = (a, b) => {        // círculo máximo, para que la línea sea el camino de verdad
  const r = Math.PI / 180, v = ([x, y]) => [Math.cos(y * r) * Math.cos(x * r), Math.cos(y * r) * Math.sin(x * r), Math.sin(y * r)], p = v(a), q = v(b), w = Math.acos(Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])); if (w < 1e-4) return [a, b].map(z => [z[1], z[0]]);
  return Array.from({ length: 49 }, (_, i) => { const s = i / 48, m = Math.sin((1 - s) * w) / Math.sin(w), n = Math.sin(s * w) / Math.sin(w), c = [0, 1, 2].map(j => m * p[j] + n * q[j]); return [Math.asin(c[2]) / r, Math.atan2(c[1], c[0]) / r]; });
};
function vuela() {
  if (!P[base]) return; const o = caja();
  if (!ve) { const b = L.latLngBounds(SIS.filter(s => P[s.k]).map(s => pt(s.k))); return calma ? map.fitBounds(b, o) : map.flyToBounds(b, { ...o, duration: 1.1 }); }
  // en tierra se baja hasta el lote; en el mar no hay nada que ver de cerca, y se queda en la distancia
  if (P[ve].l.mar && ve !== base) { const b = L.latLngBounds([pt(base), pt(ve)]); return calma ? map.fitBounds(b, o) : map.flyToBounds(b, { ...o, duration: 1.8 }); }
  const z = P[ve].l.mar ? 6 : 16, c = centro(pt(ve), z); calma ? map.setView(c, z) : map.flyTo(c, z, { duration: 2.2 });
}

/* ---------- pintar ---------- */
function cuenta(v) {                                              // el número grande sube mientras el mapa viaja
  cancelAnimationFrame(gira); const k = $("k"), pon = x => { k.textContent = kms(x); }; if (calma || document.hidden) return pon(v);
  const t0 = performance.now(), paso = h => { const u = Math.min(1, (h - t0) / 1500), w = 1 - (1 - u) ** 3; pon(u < 1 ? Math.max(1, Math.round(v * w)) : v); if (u < 1) gira = requestAnimationFrame(paso); }; gira = requestAnimationFrame(paso);
}
function dice() {
  const f = $("fila"); f.replaceChildren(); cancelAnimationFrame(gira); $("k").className = "num" + (!ve || ve === base ? " pal" : "");
  if (!P[base]) { $("k").textContent = "?"; $("t").textContent = t("Con esos números no hay a dónde ir.", "There is nowhere to go with those numbers."); return; }
  if (!ve) { const n = SIS.filter(s => P[s.k]).length; $("k").textContent = `${n} ${t("lugares", "places")}`; $("t").textContent = t("para el mismo par de números. Toca un origen y mira dónde cae, o toca el mapa para mover el lote.", "for the same pair of numbers. Tap an origin to see where it lands, or tap the map to move the lot."); return; }
  const p = P[ve], s = sis(ve), l = p.l.n[ix];
  if (ve === base) { $("k").textContent = p.l.co ? t("Aquí es", "Right here") : t("Desde aquí", "From here"); $("t").textContent = t(`${l}, leído con origen ${nom(s)}. Los demás se miden desde aquí.`, `${l}, read with the ${nom(s)} origin. The others are measured from here.`); }
  else { cuenta(p.km); $("t").textContent = t(`de donde está el lote. ${l}, leído con origen ${nom(s)}.`, `away from the lot. ${l}, read with the ${nom(s)} origin.`); if (!p.l.mar) f.append(boton(t("Mi lote es este", "This is my lot"), () => { base = ve; todo(); }, "b r")); }
  f.append(boton(t("Ver los seis", "See all six"), () => mira(null), "b s"));
}
function lista() {
  const foco = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : null;
  $("l").replaceChildren(...SIS.map(s => {
    const p = P[s.k], b = boton("", () => mira(ve === s.k ? null : s.k), "o" + (p && s.k === base ? " aqui" : "")); b.dataset.k = s.k; b.setAttribute("aria-pressed", String(ve === s.k)); b.disabled = !p; if (p) { b.onpointerenter = () => puntos[s.k].getElement()?.firstChild.classList.add("so"); b.onpointerleave = () => puntos[s.k].getElement()?.firstChild.classList.remove("so"); }
    const q = el("b", "", nom(s)); if (s.k === "nac") q.append(el("i", "", t("el de hoy", "in use today"))); b.append(q, el("span", "", p ? p.l.n[ix] : t("fuera del mapa", "off the map")), el("em", "", !p ? "–" : s.k === base ? (p.l.co ? t("aquí es", "here") : t("desde aquí", "from here")) : P[base] ? kms(p.km) : "")); return b;
  }));
  if (foco) { const b = $("l").querySelector(`[data-k="${foco}"]`); if (b) b.focus({ preventScroll: true }); }
}
function aviso(x, txt, fn) { const a = $("av"); a.textContent = x; if (txt) a.append(" ", boton(txt, fn)); }
function hoy() {
  const h = $("hoy"); h.replaceChildren(); if (!P[base] || !P[base].l.co) return;   // fuera de Colombia, el origen Nacional no aplica
   const [lo, la] = P[base].q, s = sis(base), esNac = base === "nac";
  const q = esNac ? SIS.slice(1).reduce((a, b) => Math.abs(b.lo - lo) < Math.abs(a.lo - lo) ? b : a) : sis("nac"), [E, N] = ida(lo, la, q), dl = el("dl"), ha = Math.round(hectarea(lo, la, s, q));
  [[t("Este", "Easting"), E], [t("Norte", "Northing"), N]].forEach(([k, v]) => dl.append(el("dt", "", k), el("dd", "", num(v, 2))));
  const c = boton(t("Copiar", "Copy"), async () => { const x = `${E.toFixed(2)}, ${N.toFixed(2)}`; try { await navigator.clipboard.writeText(x); c.textContent = t("Copiado", "Copied"); } catch (e) { c.textContent = x; } setTimeout(() => { c.textContent = t("Copiar", "Copy"); }, 2400); }, "lin"), k = el("p", "lk"), a = el("a", "lin", t("Conversor oficial del IGAC", "Official IGAC converter")); a.href = "https://origen.igac.gov.co/herramientas.html"; a.target = "_blank"; a.rel = "noopener"; k.append(c, a);
  h.append(el("h2", "", esNac ? t(`Así saldría en un plano viejo, origen ${nom(q)}`, `On an old plan, ${nom(q)} origin, it would read`) : t("El mismo lugar en el origen de hoy, Nacional", "The same place in today’s origin, National")), dl,
    el("p", "", ha === 10000 ? t("Una hectárea mide lo mismo en los dos.", "One hectare measures the same in both.") : t(`Una hectárea de tu plano mide ahí ${num(ha)} m². El terreno es el mismo; cambia la escala del mapa.`, `One hectare on your plan measures ${num(ha)} m² there. The land is the same; the map scale changes.`)));
  if (!esNac) h.append(el("p", "", t("Si el plano es de antes de 2005, puede correrse unos metros más: el país usaba otro datum.", "If the plan is older than 2005, it may be off by a few more meters: the country used another datum."))); h.append(k);
}
function mapa() {
  lineas.clearLayers(); SIS.forEach(s => {
    const p = P[s.k], m = puntos[s.k]; if (!p) { m.remove(); return; } m.setLatLng([p.q[1], p.q[0]]).addTo(map); m.setZIndexOffset(s.k === base ? 500 : s.k === ve ? 400 : 0); const i = m.getElement().firstChild; i.className = "p" + (s.k === base ? " es" : "") + (s.k === ve ? " ve" : ""); i.firstChild.textContent = s.k === base ? t("El lote", "The lot") : t(`Con origen ${nom(s)}`, `${nom(s)} origin`);
    if (P[base] && s.k !== base) L.polyline(arco(P[base].q, p.q), { color: s.k === ve ? "#E2231A" : "#fff", weight: s.k === ve ? 4 : 1.5, opacity: !ve ? .8 : s.k === ve ? 1 : .35, interactive: false }).addTo(lineas);
  });
}
function pinta() { lista(); dice(); hoy(); mapa(); }
function mira(k) { ve = k; pinta(); vuela(); }

/* ---------- leer lo que escribe ---------- */
function calcula() {
  P = {}; const [E, N] = Z; if (!isFinite(E) || !isFinite(N)) return; SIS.forEach(s => { const q = vuelta(E, N, s); if (q) P[s.k] = { q, l: lugar(D, q) }; });
  if (P[base]) SIS.forEach(s => { if (P[s.k]) P[s.k].km = km(P[base].q, P[s.k].q); });
}
const enCo = () => SIS.filter(s => P[s.k] && P[s.k].l.co);
function todo(sinVuelo) {
  calcula(); const c = enCo(), [E, N] = Z;
  if (!isFinite(E) || !isFinite(N)) aviso(t("Escribe los dos números, como salen en el plano.", "Type both numbers, as they appear on the plan."));
  else if (Math.abs(E) <= 180 && Math.abs(N) <= 180) { P = {}; aviso(t("Eso parece latitud y longitud. Aquí van las coordenadas planas, en metros.", "That looks like latitude and longitude. This needs plane coordinates, in meters.")); }
  else if (!c.length && Math.min(E, N) > 5e4 && Math.max(E, N) < 2e5) aviso(t("Parecen de la cuadrícula propia de una ciudad, como la de Bogotá. Aquí solo se leen los seis orígenes del país.", "These look like a city’s own grid, such as Bogotá’s. This page only reads the six national origins."));
  else if (!c.length) {
    const g = SIS.find(s => { const q = vuelta(N, E, s); return q && lugar(D, q).co; });
    if (g) aviso(t("Así no cae en Colombia. ¿Están al revés?", "Like this it does not land in Colombia. Are they swapped?"), t("Cambiar el orden", "Swap them"), () => { Z = [N, E]; base = g.k; ve = null; escribe(); todo(); }); else aviso(t("Con ninguno de los seis cae en Colombia. Revisa los números.", "None of the six lands in Colombia. Check the numbers."));
  } else {
    if (!c.some(s => s.k === base) && propio) { base = c[0].k; calcula(); }
    if (!propio) aviso(t("Es un ejemplo. Escribe los números de tu plano.", "This is an example. Type the numbers from your plan."));
    else if (c.length === 1) aviso(t(`Solo con origen ${nom(c[0])} cae en Colombia.`, `Only the ${nom(c[0])} origin lands in Colombia.`));
    else aviso(t(`Con ${c.length} orígenes cae en Colombia. Ábrelos y busca tu lote en la foto.`, `With ${c.length} origins it lands in Colombia. Open them and look for your lot in the photo.`));
  }
  if (ve && !P[ve]) ve = null; pinta(); if (!sinVuelo) vuela();
}
function escribe() { [["e", 0], ["n", 1]].forEach(([i, j]) => { const v = Z[j]; $(i).value = isFinite(v) ? v.toLocaleString(EN ? "en-US" : "es-CO", { maximumFractionDigits: 3, useGrouping: "always" }) : $(i).value; }); }
let espera = 0; const tecla = ya => { clearTimeout(espera); const f = () => { const q = [numero($("e").value), numero($("n").value)]; if (q[0] === Z[0] && q[1] === Z[1]) return; Z = q; propio = true; ve = null; todo(); }; ya ? f() : espera = setTimeout(f, 650); };
["e", "n"].forEach(i => { $(i).addEventListener("input", () => tecla()); $(i).addEventListener("focus", e => { const c = e.target; c.select(); const f = () => setTimeout(() => c.selectionStart === c.selectionEnd && c.select()); c.addEventListener("click", f, { once: true }); setTimeout(() => c.removeEventListener("click", f), 700); }); $(i).addEventListener("change", () => { tecla(true); escribe(); }); }); $("f").addEventListener("submit", e => { e.preventDefault(); tecla(true); escribe(); document.activeElement.blur(); });
map.on("click", e => {                                            // tocar el mapa mueve el lote: cambian los números, con el mismo origen
  const { lat, lng } = e.latlng; if (Math.abs(lng - sis(base).lo) > 40 || Math.abs(lat) > 70) return; const q = ida(lng, lat, sis(base)); Z = q.map(v => Math.round(v * 10) / 10); propio = true; const c = map.getZoom(); ve = c >= 9 ? base : null; escribe(); todo(true);
});
addEventListener("keydown", e => { if (e.key === "Escape") { if (ve) mira(null); else parent.postMessage("vivo:cerrar", location.origin); } });
let an = 0; addEventListener("resize", () => { clearTimeout(an); an = setTimeout(() => { map.invalidateSize(); if (!ve) vuela(); }, 200); });
escribe(); calcula(); pinta(); aviso(t("Es un ejemplo. Escribe los números de tu plano.", "This is an example. Type the numbers from your plan.")); map.fitBounds(L.latLngBounds(SIS.map(s => pt(s.k))), caja());
window.Origenes = { SIS, ida, vuelta, km, mira, map, D, lugar: q => lugar(D, q), pon: (E, N, b) => { Z = [E, N]; propio = true; if (b) base = b; ve = null; escribe(); todo(); }, get estado() { return { Z, base, ve, P }; } };
