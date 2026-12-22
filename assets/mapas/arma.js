/* «Prueba con tu lugar»: arma una lámina en el navegador con alturas reales.
   Relieve: Terrain Tiles (Mapzen y colaboradores; SRTM, 3DEP y otras fuentes abiertas), servido por AWS Open Data. No guarda ni envía nada: solo pide las teselas del lugar que se está viendo. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, raiz = d.getElementById("arma"); if (!raiz) return;
  var $ = function (s) { return raiz.querySelector(s); }, $$ = function (s) { return [].slice.call(raiz.querySelectorAll(s)); };
  var EN = function () { return html.dataset.lang === "en"; }, T = function (a, b) { return EN() ? b : a; };
  var N = "#0b0b0b", B = "#f6f6f4", R = "#E2231A", FUENTE = "https://s3.amazonaws.com/elevation-tiles-prod/terrarium/", KMS = [6, 10, 16, 25, 40, 65, 100, 160, 260, 420, 700];
  var ESTILOS = { curvas: ["curvas de nivel", "contour lines"], perfiles: ["perfiles", "ridgelines"], tinta: ["una sola tinta", "single ink"], color: ["relieve a color", "colour relief"] };
  var cv = $("canvas"), cx = cv.getContext("2d"), W = cv.width, H = cv.height, chico = matchMedia("(max-width:700px)").matches, dice = $(".ar-dice"), campo = $("[name=donde]"), tit = $("[name=titulo]"), lista = $(".ar-lista");
  var E = EN() ? { t: "Mount Rainier", la: 46.853, lo: -121.76, km: 40, e: "curvas" } : { t: "Salento", la: 4.655, lo: -75.49, km: 40, e: "curvas" }, vez = 0, vista = null, puesto = false, inicio = true, malla3 = null, H3 = null, alza = false;

  /* lo que venga en la dirección: ?m=lat,lon,km,estilo&t=título */
  (function () { var q = new URLSearchParams(location.search), m = (q.get("m") || "").split(","); if (m.length < 4) return; var a = +m[0], o = +m[1], k = +m[2]; if (!(Math.abs(a) <= 80 && Math.abs(o) <= 180 && k >= 4 && k <= 900 && ESTILOS[m[3]])) return; E = { t: (q.get("t") || "").slice(0, 26), la: a, lo: o, km: k, e: m[3] }; puesto = true; inicio = false; })();

  /* ---------- alturas ---------- */
  var cajon = new Map();
  function tesela(z, x, y) {
    var n = 1 << z, k; x = ((x % n) + n) % n; if (y < 0 || y >= n) return Promise.resolve(null); k = z + "/" + x + "/" + y; if (cajon.has(k)) return cajon.get(k);
    var p = fetch(FUENTE + k + ".png", { referrerPolicy: "no-referrer" }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { return createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" }); }).then(function (im) {
      var c = d.createElement("canvas"), g, q, z1 = new Float32Array(65536); c.width = c.height = 256; g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); q = g.getImageData(0, 0, 256, 256).data;
      for (var i = 0; i < 65536; i++) z1[i] = q[i * 4] * 256 + q[i * 4 + 1] + q[i * 4 + 2] / 256 - 32768; return z1;
    });
    p.catch(function () { cajon.delete(k); }); cajon.set(k, p); if (cajon.size > 160) cajon.delete(cajon.keys().next().value); return p;
  }
  function malla(la, lo, km, gw, gh) {                     // rejilla de gw x gh alturas centrada en el lugar; el norte arriba
    var f = la * Math.PI / 180, z = Math.max(1, Math.min(13, Math.ceil(Math.log2(gw * 156543.034 * Math.cos(f) / (km * 1000))))), n = 256 * (1 << z), ax = km * 1000 / (156543.034 * Math.cos(f) / (1 << z)), paso = ax / gw;
    var X = (lo + 180) / 360 * n, Y = (1 - Math.log(Math.tan(f) + 1 / Math.cos(f)) / Math.PI) / 2 * n, x0 = X - ax / 2, y0 = Y - paso * gh / 2, tx0 = Math.floor((x0 - 1) / 256), ty0 = Math.floor((y0 - 1) / 256), tx1 = Math.floor((x0 + ax + 1) / 256), ty1 = Math.floor((y0 + paso * gh + 1) / 256), pide = [], nx = tx1 - tx0 + 1;
    for (var ty = ty0; ty <= ty1; ty++) for (var tx = tx0; tx <= tx1; tx++) pide.push(tesela(z, tx, ty));
    return Promise.all(pide).then(function (L) {
      var o = new Float32Array(gw * gh), v = function (x, y) { var t = L[((y >> 8) - ty0) * nx + (x >> 8) - tx0]; return t ? t[(y & 255) * 256 + (x & 255)] : 0; };
      for (var j = 0; j < gh; j++) { var py = y0 + (j + .5) * paso - .5, yi = Math.floor(py), b = py - yi; for (var i = 0; i < gw; i++) { var px = x0 + (i + .5) * paso - .5, xi = Math.floor(px), a = px - xi; o[j * gw + i] = (v(xi, yi) * (1 - a) + v(xi + 1, yi) * a) * (1 - b) + (v(xi, yi + 1) * (1 - a) + v(xi + 1, yi + 1) * a) * b; } }
      return o;
    });
  }
  function suave(z, w, h, veces) { for (; veces--;) { var o = new Float32Array(z.length), i, j, k; for (j = 0; j < h; j++) for (i = 0; i < w; i++) { k = j * w + i; o[k] = (z[j * w + Math.max(0, i - 1)] + 2 * z[k] + z[j * w + Math.min(w - 1, i + 1)]) / 4; } var q = new Float32Array(z.length); for (j = 0; j < h; j++) for (i = 0; i < w; i++) { k = j * w + i; q[k] = (o[Math.max(0, j - 1) * w + i] + 2 * o[k] + o[Math.min(h - 1, j + 1) * w + i]) / 4; } z = q; } return z; }
  function rango(z) { var a = [], i; for (i = 0; i < z.length; i += 7) a.push(Math.max(0, z[i])); a.sort(function (x, y) { return x - y; }); return [a[a.length * .003 | 0], a[Math.min(a.length - 1, a.length * .9985 | 0)]]; }

  /* ---------- estilos: cada uno dibuja en un lienzo del tamaño de su ventana ---------- */
  function lienzo(w, h) { var c = d.createElement("canvas"); c.width = w; c.height = h; return c; }
  function curvas(z, gw, gh, w, h, r) {
    var c = lienzo(w, h), g = c.getContext("2d"), s = w / gw, dif = r[1] - r[0], paso = [5, 10, 20, 25, 50, 100, 200, 250, 500].find(function (p) { return dif / p <= 34; }) || 500, rojo = Math.ceil((r[0] + dif * .84) / paso) * paso, i, j, k;
    z = suave(z, gw, gh, 2); var hay = false; for (i = 0; i < z.length && !hay; i += 5) hay = z[i] <= 0;
    if (hay) { var m = lienzo(gw, gh), mg = m.getContext("2d"), im = mg.createImageData(gw, gh); for (i = 0; i < z.length; i++) if (z[i] <= 0) { im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 214; im.data[i * 4 + 3] = 255; } mg.putImageData(im, 0, 0); g.drawImage(m, 0, 0, w, h); }
    var P = [new Path2D(), new Path2D(), new Path2D(), new Path2D(), new Path2D()];
    function corte(p, v, a, b, c1, e, x, y) { var L = [], f = function (q, t) { return (v - q) / (t - q); }; if (a > v !== b > v) L.push(x + f(a, b), y); if (b > v !== c1 > v) L.push(x + 1, y + f(b, c1)); if (e > v !== c1 > v) L.push(x + f(e, c1), y + 1); if (a > v !== e > v) L.push(x, y + f(a, e)); for (var q = 0; q + 3 < L.length; q += 4) { p.moveTo((L[q] + .5) * s, (L[q + 1] + .5) * s); p.lineTo((L[q + 2] + .5) * s, (L[q + 3] + .5) * s); } }
    for (j = 0; j < gh - 1; j++) for (i = 0; i < gw - 1; i++) {
      k = j * gw + i; var a = z[k], b = z[k + 1], e = z[k + gw], f = z[k + gw + 1], lo = Math.min(a, b, e, f), hi = Math.max(a, b, e, f); if (lo <= 0 && hi > 0) corte(P[4], .01, a, b, f, e, i, j);
      for (var v = Math.max(paso, (Math.floor(lo / paso) + 1) * paso); v <= hi; v += paso) corte(P[(v >= rojo ? 2 : 0) + (Math.round(v / paso) % 5 === 0 ? 1 : 0)], v, a, b, f, e, i, j);
    }
    g.lineCap = "round"; [[N, .8], [N, 2], [R, 1], [R, 2.4], [N, 2.6]].forEach(function (q, n) { g.strokeStyle = q[0]; g.lineWidth = q[1]; g.stroke(P[n]); }); c.nota = T("Curvas cada " + paso + " m", "Contours every " + paso + " m"); return c;
  }
  function perfiles(z, gw, gh, w, h, r) {
    var c = lienzo(w, h), g = c.getContext("2d"), n = 62, alto = h / (n + 11), dif = Math.max(r[1] - r[0], 1), amp = alto * 11 * Math.min(1, .25 + dif / 900), i, j, k, q; g.fillStyle = N; g.fillRect(0, 0, w, h); g.strokeStyle = "#fff"; g.lineWidth = 1.7; g.lineJoin = "round"; z = suave(z, gw, gh, 3);
    for (i = 0; i < n; i++) { k = Math.round(i / (n - 1) * (gh - 5)) + 2; var y0 = alto * (i + 10.8), p = new Path2D(), t = new Path2D(); t.moveTo(0, y0 + alto * 3); for (j = 0; j < gw; j++) { q = 0; for (var m = -2; m <= 2; m++) q += Math.max(0, z[(k + m) * gw + j]); var y = y0 - Math.max(0, q / 5 - r[0]) / dif * amp, x = j / (gw - 1) * w; j ? p.lineTo(x, y) : p.moveTo(x, y); t.lineTo(x, y); } t.lineTo(w, y0 + alto * 3); g.fill(t); g.stroke(p); }
    c.nota = T(n + " cortes de oeste a este", n + " slices from west to east"); return c;
  }
  function rampa(l) { var t = new Uint8Array(768), i, k; for (i = 0; i < 256; i++) { for (k = 0; k < l.length - 2 && i / 255 > l[k + 1][0]; k++); var a = l[k], b = l[k + 1], f = Math.min(1, Math.max(0, (i / 255 - a[0]) / (b[0] - a[0]))); for (var q = 0; q < 3; q++) t[i * 3 + q] = a[q + 1] + (b[q + 1] - a[q + 1]) * f; } return t; }
  var TINTA = rampa([[0, 22, 8, 10], [.34, 122, 18, 13], [.62, 226, 35, 26], [.86, 255, 138, 127], [1, 255, 244, 241]]), COLOR = rampa([[0, 47, 107, 74], [.06, 95, 154, 90], [.18, 169, 180, 120], [.34, 207, 185, 138], [.52, 192, 138, 85], [.72, 125, 82, 56], [.86, 167, 156, 147], [.93, 255, 255, 255], [1, 255, 255, 255]]);
  function sombra(z, gw, gh, w, h, r, color) {
    var c = lienzo(w, h), m = lienzo(gw, gh), g = m.getContext("2d"), im = g.createImageData(gw, gh), D = im.data, dif = Math.max(r[1] - r[0], 1), ve = Math.max(1, Math.min(9, .17 * E.km * 1000 / dif)), dx = E.km * 1000 / gw / ve, i, j, k, q, S = new Float32Array(z.length), mn = 9, mx = -9; z = suave(z, gw, gh, 1);
    var luz = [[315, 36, .72], [30, 50, .28]].map(function (l) { var a = l[0] * Math.PI / 180, b = l[1] * Math.PI / 180; return [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), Math.sin(b), l[2]]; });
    for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) { k = j * gw + i; var gx = (z[j * gw + Math.min(gw - 1, i + 1)] - z[j * gw + Math.max(0, i - 1)]) / (2 * dx), gy = (z[Math.max(0, j - 1) * gw + i] - z[Math.min(gh - 1, j + 1) * gw + i]) / (2 * dx), n = Math.sqrt(gx * gx + gy * gy + 1), s = 0; for (q = 0; q < 2; q++) s += luz[q][3] * Math.max(0, (-gx * luz[q][0] - gy * luz[q][1] + luz[q][2]) / n); S[k] = s; if (z[k] > 0) { if (s < mn) mn = s; if (s > mx) mx = s; } }
    var tope = r[1] > 4700 ? 1 : .78;
    for (k = 0; k < z.length; k++) { var t; if (z[k] <= 0) { t = color ? [13, 20, 25] : [22, 8, 10]; } else if (color) { q = Math.min(255, Math.max(0, (z[k] - r[0]) / dif * tope * 255 | 0)) * 3; var l = Math.min(1.28, Math.max(.2, .42 + 1.02 * S[k])); t = [COLOR[q] * l, COLOR[q + 1] * l, COLOR[q + 2] * l]; } else { q = Math.min(255, Math.max(0, (S[k] - mn) / (mx - mn || 1) * 255 | 0)) * 3; t = [TINTA[q], TINTA[q + 1], TINTA[q + 2]]; } D[k * 4] = Math.min(255, t[0]); D[k * 4 + 1] = Math.min(255, t[1]); D[k * 4 + 2] = Math.min(255, t[2]); D[k * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(m, 0, 0, w, h); c.nota = color ? T("Relieve a color", "Colour relief") : T("Relieve en una sola tinta", "Relief in a single ink"); return c;
  }

  /* ---------- lámina ---------- */
  var FORMA = { curvas: [B, N], perfiles: [N, "#fff"], tinta: [R, "#fff"], color: [N, "#fff"] };
  function ventana() { return E.e === "color" ? [0, 0, W, Math.round(H * .845)] : [Math.round(W * .075), Math.round(H * .055), Math.round(W * .85), Math.round(H * .79)]; }
  function grados() { var f = function (v, p, n) { return Math.abs(v).toFixed(3).replace(".", EN() ? "." : ",") + "° " + (v < 0 ? n : p); }; return f(E.la, "N", "S") + ", " + f(E.lo, "E", T("O", "W")); }
  function ancho() { return Math.round(E.km) + " km"; }
  function pinta(ox, oy) {
    var f = FORMA[E.e], v = ventana(), t = (E.t || "").trim(), px = 104; cx.fillStyle = f[0]; cx.fillRect(0, 0, W, H); if (vista) { cx.save(); cx.beginPath(); cx.rect(v[0], v[1], v[2], v[3]); cx.clip(); cx.drawImage(vista, v[0] + (ox || 0), v[1] + (oy || 0)); cx.restore(); }
    cx.fillStyle = f[1]; cx.textBaseline = "alphabetic"; do { cx.font = "800 " + px + "px Jost, Arial, sans-serif"; px -= 4; } while (px > 36 && cx.measureText(t).width > W * .85); cx.fillText(t, W * .075 - 3, H * .93);
    cx.font = "500 25px Archivo, Arial, sans-serif"; cx.fillText((vista ? vista.nota + ". " : "") + grados(), W * .077, H * .9655);
  }
  /* ---------- la misma lámina, levantada con sus alturas (assets/terreno.js, se pide solo si hace falta) ---------- */
  var bz = $("[data-alza]"), cz = $(".ar-z"), luz = $("[name=luz]"), motor = null, zx = null, zy = 0;
  function trae3() { return motor || (motor = new Promise(function (si, no) { var s = d.createElement("script"); s.src = raiz.dataset.motor; s.onload = si; s.onerror = function () { motor = null; no(new Error("motor")); }; d.head.appendChild(s); })); }
  function levanta(otra) {
    if (!malla3) return; trae3().then(function () {
      if (!alza) return; if (!H3) { cz.hidden = false; H3 = window.Terreno(cz, { chico: chico, plana: true, fov: 30, quieto: quieta }); if (!H3) throw new Error("sin WebGL2"); var e = H3.e; e.ds = 5.2; e.dst = 5.9; e.el = 80; e.elt = 47; e.az = 0; e.azt = -20; }
      cz.hidden = false; var m = malla3, v = m[3], n = new Float32Array(m[0].length), r = rango(m[0]); for (var i = 0; i < n.length; i++) n[i] = Math.max(0, m[0][i]);
      if (otra) { H3.e.K = 0; } H3.alturas(suave(n, m[1], m[2], 1), m[1], m[2], E.km, { hoja: [1, H / W], marco: [v[0] / W * 2 - 1, (H - 2 * (v[1] + v[3])) / W, (v[0] + v[2]) / W * 2 - 1, (H - 2 * v[1]) / W], alto: .2, base: r[0] }); H3.papel(cv); H3.relieve(1); H3.tarde(+luz.value / 100); H3.activo(true); raiz.classList.add("alzada"); raiz.dataset.alzada = E.t; di2();
    }).catch(function (x) { alza = false; cz.hidden = true; marca3(); di(T("Este navegador no puede mostrar el relieve en 3D. La lámina plana sí funciona.", "This browser cannot show the relief in 3D. The flat print still works.")); });
  }
  function baja3() { if (H3) { H3.relieve(0); H3.e.elt = 88; H3.e.azt = 0; H3.e.dst = 5.2; H3.pide(); setTimeout(function () { if (!alza) { cz.hidden = true; H3.activo(false); raiz.classList.remove("alzada"); H3.e.elt = 47; H3.e.azt = -20; H3.e.dst = 5.9; } }, quieta() ? 0 : 650); } }
  function quieta() { return html.classList.contains("calm") || matchMedia("(prefers-reduced-motion:reduce)").matches && localStorage.getItem("motion") !== "1"; }
  function marca3() { bz.setAttribute("aria-pressed", String(alza)); $(".ar-luz").hidden = !alza; }
  function di2() { cz.setAttribute("aria-label", T("La misma lámina con el relieve levantado: ", "The same print with its relief raised: ") + (E.t || grados())); }
  bz.addEventListener("click", function () { alza = !alza; bz.dataset.tocado = "1"; marca3(); alza ? levanta() : baja3(); });
  luz.addEventListener("input", function () { if (H3) H3.tarde(+luz.value / 100); });
  cz.addEventListener("pointerdown", function (e) { if (e.button) return; zx = e.clientX; zy = e.clientY; try { cz.setPointerCapture(e.pointerId); } catch (x) {} });
  cz.addEventListener("pointermove", function (e) { if (zx === null || !H3) return; H3.e.azt -= (e.clientX - zx) * .35; if (e.pointerType !== "touch") H3.e.elt = Math.max(16, Math.min(88, H3.e.elt + (e.clientY - zy) * .25)); zx = e.clientX; zy = e.clientY; H3.pide(); });
  ["pointerup", "pointercancel"].forEach(function (n) { cz.addEventListener(n, function () { zx = null; }); });
  cz.addEventListener("keydown", function (e) { var m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[e.key]; if (!m || !H3) return; e.preventDefault(); H3.e.azt += m[0]; H3.e.elt = Math.max(16, Math.min(88, H3.e.elt + m[1])); H3.pide(); });
  new IntersectionObserver(function (es) { if (H3) H3.activo(es[0].isIntersecting && alza); }).observe(cv);
  // la primera vez se levanta sola, para que se vea que se puede
  var ob3 = new IntersectionObserver(function (es) { if (!es[0].isIntersecting) return; ob3.disconnect(); if (quieta() || (navigator.connection || {}).saveData) return; var n = 0; (function mira() { if (bz.dataset.tocado) return; if (vista) setTimeout(function () { if (!bz.dataset.tocado) { alza = true; marca3(); levanta(); } }, 1100); else if (n++ < 80) setTimeout(mira, 150); })(); }, { threshold: .5 }); ob3.observe(cv);
  function di(x) { dice.textContent = x; }
  function hacer() {
    var yo = ++vez, v = ventana(), gw = chico ? 340 : 500, gh = Math.round(gw * v[3] / v[2]); raiz.classList.add("pide"); di(T("Dibujando…", "Drawing…"));
    return Promise.all([malla(E.la, E.lo, E.km, gw, gh), d.fonts ? Promise.all([d.fonts.load("800 60px Jost"), d.fonts.load("500 25px Archivo")]).catch(function () {}) : 0]).then(function (x) {
      if (yo !== vez) return; var z = x[0], r = rango(z), dif = Math.round(r[1] - r[0]); vista = E.e === "curvas" ? curvas(z, gw, gh, v[2], v[3], r) : E.e === "perfiles" ? perfiles(z, gw, gh, v[2], v[3], r) : sombra(z, gw, gh, v[2], v[3], r, E.e === "color"); malla3 = [z, gw, gh, v]; pinta(); raiz.classList.remove("pide"); avisa(); if (alza) levanta(true);
      cv.setAttribute("aria-label", T("Lámina de ", "Print of ") + (E.t || grados()) + ", " + ESTILOS[E.e][EN() ? 1 : 0]); var nf = new Intl.NumberFormat(EN() ? "en-US" : "es-CO");
      di(dif < 60 ? T("Aquí el terreno es casi plano: solo cambia " + dif + " m. Para este lugar queda mejor un mapa de calles; pídelo igual y te digo cómo se vería.", "The ground here is almost flat: it only changes by " + dif + " m. A street map suits this place better; ask anyway and I will tell you how it would look.") : T("Se ven " + ancho() + " de lado a lado. El terreno va de " + nf.format(Math.round(r[0])) + " a " + nf.format(Math.round(r[1])) + " metros.", "You are looking at " + ancho() + " from side to side. The ground goes from " + nf.format(Math.round(r[0])) + " to " + nf.format(Math.round(r[1])) + " metres."));
      raiz.dataset.listo = E.e + "|" + E.la.toFixed(3) + "|" + E.km;
    }).catch(function () { if (yo !== vez) return; raiz.classList.remove("pide"); di(T("No pude traer el relieve. Revisa la conexión e intenta de nuevo.", "I could not load the terrain. Check your connection and try again.")); });
  }
  function marca() { $$("[data-e]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.e === E.e)); }); tit.value = E.t; $("[data-km='-1']").disabled = E.km <= KMS[0]; $("[data-km='1']").disabled = E.km >= KMS[KMS.length - 1]; }
  function ir(l, km) { inicio = false; E.t = l[0].slice(0, 26); E.la = l[2]; E.lo = l[3]; E.km = km || l[4] || 30; puesto = true; marca(); hacer(); if (chico) { campo.blur(); var r = cv.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 60) scrollTo({ top: scrollY + r.top - 76, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); } }
  function mueve(x, y) { inicio = false; var k = E.km / 111.32; E.la = Math.max(-78, Math.min(78, E.la + y * k)); E.lo = ((E.lo + x * k / Math.cos(E.la * Math.PI / 180) + 540) % 360) - 180; puesto = true; hacer(); }
  function acerca(s) { inicio = false; var i = KMS.findIndex(function (k) { return k >= E.km - .01; }); if (i < 0) i = KMS.length - 1; if (s > 0 && KMS[i] > E.km + .01) i--; E.km = KMS[Math.max(0, Math.min(KMS.length - 1, i + s))]; puesto = true; marca(); hacer(); }

  /* ---------- controles ---------- */
  $$("[data-e]").forEach(function (b) { b.addEventListener("click", function () { E.e = b.dataset.e; inicio = false; vista = null; marca(); hacer(); }); });
  $$("[data-km]").forEach(function (b) { b.addEventListener("click", function () { acerca(+b.dataset.km); }); });
  $$("[data-m]").forEach(function (b) { b.addEventListener("click", function () { var m = b.dataset.m.split(","); mueve(m[0] * .22, m[1] * .22); }); });
  $$("[data-l]").forEach(function (b) { b.addEventListener("click", function () { var l = JSON.parse(EN() ? b.dataset.lEn : b.dataset.l); campo.value = ""; ir(l); }); });
  tit.addEventListener("input", function () { E.t = tit.value; inicio = false; pinta(); avisa(); if (H3 && alza) H3.papel(cv); });
  cv.addEventListener("keydown", function (e) { var m = { ArrowLeft: [-.12, 0], ArrowRight: [.12, 0], ArrowUp: [0, .12], ArrowDown: [0, -.12] }[e.key]; if (m) { e.preventDefault(); mueve(m[0], m[1]); } else if (e.key === "+" || e.key === "=") acerca(-1); else if (e.key === "-") acerca(1); });
  var x0 = null, y0 = 0, dx = 0, dy = 0;
  cv.addEventListener("pointerdown", function (e) { if (e.button || !vista) return; x0 = e.clientX; y0 = e.clientY; dx = dy = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
  cv.addEventListener("pointermove", function (e) { if (x0 === null) return; var s = W / cv.clientWidth; dx = (e.clientX - x0) * s; dy = e.pointerType === "touch" ? 0 : (e.clientY - y0) * s; pinta(dx, dy); });
  ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { if (x0 === null) return; x0 = null; var v = ventana(); if (Math.hypot(dx, dy) > 6) mueve(-dx / v[2], dy / v[2]); else pinta(); }); });

  /* ---------- buscador de lugares: lista propia, sin servicios de terceros ---------- */
  var L = null, op = [], en = -1, limpia = function (s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim(); };
  function trae() { if (!L) L = fetch(raiz.dataset.lugares).then(function (r) { return r.json(); }).then(function (x) { return x.map(function (l) { l.k = limpia(l[0]); l.c = l.k + " " + limpia(l[1]); return l; }); }).catch(function () { L = null; return []; }); return L; }
  function cierra() { lista.hidden = true; campo.setAttribute("aria-expanded", "false"); campo.removeAttribute("aria-activedescendant"); en = -1; }
  function coord(s) { var m = s.trim().match(/^(-?\d{1,2}(?:\.\d+)?)[°\s,;]+(-?\d{1,3}(?:\.\d+)?)°?$/); return m && Math.abs(m[1]) <= 78 && Math.abs(m[2]) <= 180 ? [T("Mi lugar", "My place"), m[1] + ", " + m[2], +m[1], +m[2], 25] : null; }
  function busca() {
    var q = limpia(campo.value); if (q.length < 2) { cierra(); return; }
    trae().then(function (l) {
      if (limpia(campo.value) !== q) return; var co = coord(campo.value); op = co ? [co] : l.filter(function (x) { return x.k.indexOf(q) === 0; }).concat(l.filter(function (x) { return x.k.indexOf(q) > 0 || (x.k.indexOf(q) < 0 && x.c.indexOf(q) >= 0); })).slice(0, 6);
      lista.textContent = ""; en = -1; op.forEach(function (x, i) { var li = d.createElement("li"), b = d.createElement("b"), s = d.createElement("span"); li.id = "ar-o" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false"); b.textContent = x[0]; s.textContent = x[1]; li.appendChild(b); li.appendChild(s); li.addEventListener("pointerdown", function (e) { e.preventDefault(); }); li.addEventListener("click", function () { elige(i); }); lista.appendChild(li); });
      if (!op.length) { var li = d.createElement("li"); li.className = "nada"; li.textContent = T("No está en la lista. Escribe sus coordenadas (4.65, -75.49) o pídelo abajo con su nombre.", "Not on the list. Type its coordinates (46.85, -121.76) or ask for it below by name."); lista.appendChild(li); }
      lista.hidden = false; campo.setAttribute("aria-expanded", "true");
    });
  }
  function elige(i) { var x = op[i]; if (!x) return; campo.value = x[0]; cierra(); ir(x); }
  // viene de «Un mapa de tu lugar» de la portada: ?q=lo que escribió
  (function () { var q = (new URLSearchParams(location.search).get("q") || "").trim().slice(0, 80); if (!q || puesto) return; campo.value = q; var n = 0; busca(); (function mira() { if (campo.value !== q) return; if (op.length) return elige(0); if (n++ < 60) setTimeout(mira, 100); })(); })();   // si no está en la lista, busca() ya lo dice y ofrece las coordenadas
  campo.addEventListener("focus", trae); campo.addEventListener("input", busca); campo.addEventListener("blur", function () { setTimeout(cierra, 120); });
  campo.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { cierra(); return; } if (e.key === "Enter") { e.preventDefault(); if (op.length && !lista.hidden) elige(Math.max(0, en)); return; } if ((e.key !== "ArrowDown" && e.key !== "ArrowUp") || lista.hidden || !op.length) return;
    e.preventDefault(); en = (en + (e.key === "ArrowDown" ? 1 : -1) + op.length) % op.length; [].forEach.call(lista.children, function (li, i) { li.setAttribute("aria-selected", String(i === en)); }); campo.setAttribute("aria-activedescendant", "ar-o" + en);
  });

  /* ---------- pedido: el mensaje lleva un enlace que abre esta misma lámina ---------- */
  function enlace() { return "https://cubillos22.github.io/mapas.html?" + (EN() ? "lang=en&" : "") + "m=" + E.la.toFixed(4) + "," + E.lo.toFixed(4) + "," + E.km + "," + E.e + "&t=" + encodeURIComponent((E.t || "").trim()) + "#arma"; }
  function avisa() { d.dispatchEvent(new Event("mapas:lamina")); }
  function que(en) { return en ? ESTILOS[E.e][1] + " print, " + ancho() + " wide" : "lámina en " + ESTILOS[E.e][0].replace("perfiles", "perfiles de montaña") + ", " + ancho() + " de ancho"; }
  window.Arma = { titulo: function () { return (E.t || "").trim() || grados(); }, que: que, enlace: enlace };     // lo usa pared.js
  $$("[data-pide]").forEach(function (b) { b.addEventListener("click", function () { if (window.Mapas) window.Mapas.pide({ t: (E.t || "").trim(), es: que(), en: que(1), u: enlace }); }); });
  d.addEventListener("mapas:lang", function () { if (inicio) { E = EN() ? { t: "Mount Rainier", la: 46.853, lo: -121.76, km: 40, e: E.e } : { t: "Salento", la: 4.655, lo: -75.49, km: 40, e: E.e }; } marca(); if (vista) hacer(); });
  marca(); pinta(); var ob = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { ob.disconnect(); hacer(); } }, { rootMargin: "500px 0px" }); ob.observe(raiz); if (puesto) addEventListener("load", function () { setTimeout(function () { raiz.scrollIntoView(); }, 60); }, { once: true });
})();
