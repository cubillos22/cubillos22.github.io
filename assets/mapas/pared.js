/* «Míralo en tu pared»: la lámina colgada a escala real sobre una foto de pared (render propio), con la luz de la misma ventana.
   Todo se dibuja en un solo canvas y solo cuando algo cambia. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, R = d.getElementById("pared"); if (!R) return;
  var $ = function (s) { return R.querySelector(s); }, $$ = function (s) { return [].slice.call(R.querySelectorAll(s)); }, T = function (a, b) { return html.dataset.lang === "en" ? b : a; };
  var cv = $(".pa-f canvas"), cx = cv.getContext("2d"), mano = $(".pa-m"), dice = $(".pa-d"), cerca = $("[data-cerca]"), tu = d.querySelector("#arma .ar-h canvas"), ANCHO = 5.2, TOPE = 2.7625, ALTO = 2.925;
  var TAM = { "30": [.297, .42], "50": [.5, .7], "70": [.7, 1], "100": [1, 1.4] }, PUL = { "30": "12 × 17", "50": "20 × 28", "70": "28 × 40", "100": "40 × 55" };
  var MARCO = { negro: ["#2a2a2c", "#1c1c1e", "#121213", "#171718"], blanco: ["#ffffff", "#f3f3f1", "#dcdcd9", "#e6e6e3"], madera: ["#c99a63", "#bd8d57", "#a57743", "#b18150"], sin: null };
  var E = { m: "bogota", t: "70", f: "negro", p: true, x: 2.72, z: 1.6 }, A = { w: .7, h: 1, x: 2.72, z: 1.6, v: null, g: .022, p: .06, k: 1 }, foto = null, luz = null, art = {}, antes = null, mezcla = 1, zoom = false, cota = 0, vivo = false, cuadro = 0, dpr = 1, W = 0, H = 0, ult = 0, seno = null, pedido = false, tuMini = null, tuMin4 = null, movido = false;
  function quieto() { return html.classList.contains("calm") || matchMedia("(prefers-reduced-motion:reduce)").matches && lee("motion") !== "1" || lee("motion") === "0"; }
  function lee(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function img(u) { return new Promise(function (si, no) { var i = new Image(); i.onload = function () { si(i); }; i.onerror = no; i.src = u; }); }
  function boton(m) { return $('[data-mapa="' + m + '"]'); }

  /* ---------- qué parte de la pared se ve ---------- */
  function vista() {
    var a = W / H, h, w, x, y;
    if (zoom) { h = Math.max(A.h * 1.22, A.w * 1.18 / a); w = h * a; x = A.x - w / 2; y = TOPE - A.z - h / 2; }
    else { h = Math.min(ALTO, ANCHO / a); w = h * a; x = a > 1 ? .08 : .1; y = ALTO - h; }
    return [Math.max(0, Math.min(ANCHO - w, x)), Math.max(0, Math.min(ALTO - h, y)), w, h];
  }
  // los muebles van delante de la pared: el cuadro no se deja meter detrás
  function piso(x) { return x < 1.12 ? 1.2 : x < 1.46 ? .7 : x < 1.96 ? .47 : .17; }
  function limita() { var t = TAM[E.t], a = W / H, h = Math.min(ALTO, ANCHO / a), x1 = Math.min(ANCHO, (a > 1 ? .08 : .1) + h * a); E.x = Math.max(.14 + t[0] / 2, Math.min(x1 - .07 - t[0] / 2, E.x)); E.z = Math.max(piso(E.x - t[0] / 2) + t[1] / 2, Math.min(TOPE - Math.max(0, ALTO - h) - .07 - t[1] / 2, E.z)); }

  /* ---------- dibujo ---------- */
  function veta() {                                        // veta de madera para el marco
    if (seno) return seno; var c = d.createElement("canvas"), g; c.width = 1024; c.height = 40; g = c.getContext("2d"); var s = 7; function al() { s = (s * 16807) % 2147483647; return s / 2147483647; }
    for (var i = 0; i < 90; i++) { var y = al() * 40, l = 200 + al() * 800, x = al() * 1024 - 100; g.strokeStyle = al() > .5 ? "rgba(70,38,12," + (.05 + al() * .13) + ")" : "rgba(255,226,180," + (.04 + al() * .1) + ")"; g.lineWidth = .6 + al() * 1.8; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l * .3, y + al() * 4 - 2, x + l * .6, y + al() * 4 - 2, x + l, y + al() * 3 - 1.5); g.stroke(); }
    return seno = c;
  }
  function lado(p, c, giro, l, g) { cx.save(); cx.beginPath(); p.forEach(function (q, i) { cx[i ? "lineTo" : "moveTo"](q[0], q[1]); }); cx.closePath(); cx.fillStyle = c; cx.fill(); if (E.f === "madera") { cx.clip(); cx.translate(p[0][0], p[0][1]); if (giro) { cx.rotate(Math.PI / 2); cx.scale(1, -1); } cx.drawImage(veta(), 0, 0, l, g); } cx.restore(); }
  function lamina(im, x, y, w, h) { if (im === tu) { if (tuMini && w <= tuMini.width) im = tuMini; if (tuMin4 && w <= tuMin4.width) im = tuMin4; } var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.min(iw / w, ih / h), sw = w * k, sh = h * k; cx.drawImage(im, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x, y, w, h); }
  function pinta() {
    var v = A.v, s = W / v[2], k = foto.width / ANCHO, X = function (m) { return (m - v[0]) * s; }, Y = function (m) { return (m - v[1]) * s; };
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = "source-over"; cx.globalAlpha = 1; cx.imageSmoothingQuality = "high"; cx.drawImage(foto, v[0] * k, v[1] * k, v[2] * k, v[3] * k, 0, 0, W, H);
    var g = A.g * s, x = X(A.x - A.w / 2), y = Y(TOPE - A.z - A.h / 2), w = A.w * s, h = A.h * s, ox = x - g, oy = y - g, ow = w + 2 * g, oh = h + 2 * g, f = MARCO[E.f], prof = f ? .032 : .005;
    // sombra: la de contacto y, donde pega el sol, la que tira el canto del marco
    function sombra(c, b, dx, dy) { cx.save(); cx.shadowColor = c; cx.shadowBlur = b; cx.shadowOffsetX = dx + 4 * W; cx.shadowOffsetY = dy; cx.fillStyle = "#000"; cx.fillRect(ox - 4 * W, oy, ow, oh); cx.restore(); }
    cx.globalAlpha = A.k; sombra("rgba(20,22,26,.42)", .07 * s, .006 * s, .02 * s); sombra("rgba(20,22,26,.5)", .014 * s, .002 * s, .005 * s);
    cx.globalCompositeOperation = "darken"; sombra("rgb(146,148,152)", .01 * s, prof * 1.19 * s, prof * 1.01 * s); cx.globalCompositeOperation = "source-over";
    cx.save(); cx.beginPath(); cx.rect(ox, oy, ow, oh); cx.clip();
    if (f) { var a = [ox, oy], b = [ox + ow, oy], c = [ox + ow, oy + oh], e = [ox, oy + oh], a2 = [x, y], b2 = [x + w, y], c2 = [x + w, y + h], e2 = [x, y + h]; lado([a, b, b2, a2], f[0], 0, ow, g); lado([a, e, e2, a2], f[1], 1, oh, g); lado([b, c, c2, b2].map(function (q) { return q; }), f[2], 0, 0, 0); lado([e, c, c2, e2], f[3], 0, ow, g);
      if (E.f === "madera") { cx.save(); cx.beginPath(); cx.moveTo(b[0], b[1]); cx.lineTo(c[0], c[1]); cx.lineTo(c2[0], c2[1]); cx.lineTo(b2[0], b2[1]); cx.clip(); cx.translate(b2[0], b[1]); cx.rotate(Math.PI / 2); cx.scale(1, -1); cx.drawImage(veta(), 0, 0, oh, g); cx.restore(); }
      cx.strokeStyle = "rgba(0,0,0,.28)"; cx.lineWidth = Math.max(.6, .0011 * s); cx.beginPath(); [[a, a2], [b, b2], [c, c2], [e, e2]].forEach(function (q) { cx.moveTo(q[0][0], q[0][1]); cx.lineTo(q[1][0], q[1][1]); }); cx.stroke(); }
    var p = A.p * s; cx.fillStyle = "#fbfaf7"; cx.fillRect(x, y, w, h);
    var px = x + p, py = y + p, pw = w - 2 * p, ph = h - 2 * p, im = art[E.m];
    if (antes && mezcla < 1) lamina(antes, px, py, pw, ph); if (im) { cx.globalAlpha = A.k * mezcla; lamina(im, px, py, pw, ph); cx.globalAlpha = A.k; }
    if (p > 1) { cx.strokeStyle = "rgba(0,0,0,.2)"; cx.lineWidth = Math.max(.7, .0018 * s); cx.strokeRect(px, py, pw, ph); cx.strokeStyle = "rgba(255,255,255,.9)"; cx.strokeRect(px - cx.lineWidth, py - cx.lineWidth, pw + 2 * cx.lineWidth, ph + 2 * cx.lineWidth); }
    if (f) { [[x, y, 0, .015 * s, w, .015 * s], [x, y, .013 * s, 0, .013 * s, h]].forEach(function (q) { var gr = cx.createLinearGradient(q[0], q[1], q[0] + q[2], q[1] + q[3]); gr.addColorStop(0, "rgba(16,17,20,.5)"); gr.addColorStop(1, "rgba(16,17,20,0)"); cx.fillStyle = gr; cx.fillRect(q[0], q[1], q[4], q[5]); }); }
    var kl = luz.width / ANCHO; cx.globalCompositeOperation = "multiply"; cx.drawImage(luz, v[0] * kl, v[1] * kl, v[2] * kl, v[3] * kl, 0, 0, W, H); cx.globalCompositeOperation = "source-over";
    if (f) { var r = cx.createLinearGradient(x, y, x + w, y + h * .8); r.addColorStop(0, "rgba(255,255,255,.10)"); r.addColorStop(.42, "rgba(255,255,255,.03)"); r.addColorStop(.43, "rgba(255,255,255,0)"); cx.fillStyle = r; cx.fillRect(x, y, w, h); }
    cx.restore(); cx.globalAlpha = 1; if (cota > 0) cotas(ox, oy, ow, oh, s);
    var q = W / cv.clientWidth; mano.style.transform = "translate(" + ox / q + "px," + oy / q + "px)"; mano.style.width = ow / q + "px"; mano.style.height = oh / q + "px";
  }
  function cotas(x, y, w, h, s) {
    var u = dpr, t = TAM[E.t], o = 16 * u, k = 5 * u, en = html.dataset.lang === "en", pu = PUL[E.t].split(" × "), a = en ? pu[0] + " in" : E.t === "30" ? "30 cm" : Math.round(t[0] * 100) + " cm", b = en ? pu[1] + " in" : Math.round(t[1] * 100) + " cm";
    cx.save(); cx.globalAlpha = Math.min(1, cota); cx.strokeStyle = cx.fillStyle = "#0b0b0b"; cx.lineWidth = 1.5 * u; cx.font = "700 " + 16 * u + "px Jost, Arial, sans-serif"; cx.beginPath(); var yy = y + h + o + 6 * u, xx = x - o; cx.moveTo(x, yy); cx.lineTo(x + w, yy); cx.moveTo(x, yy - k); cx.lineTo(x, yy + k); cx.moveTo(x + w, yy - k); cx.lineTo(x + w, yy + k); cx.moveTo(xx, y); cx.lineTo(xx, y + h); cx.moveTo(xx - k, y); cx.lineTo(xx + k, y); cx.moveTo(xx - k, y + h); cx.lineTo(xx + k, y + h); cx.stroke();
    cx.textAlign = "center"; cx.fillText(a, x + w / 2, yy + 22 * u); cx.textAlign = "right"; cx.fillText(b, xx - 9 * u, y + h / 2 + 5 * u); cx.restore();
  }
  function meta() { var t = TAM[E.t], f = MARCO[E.f]; return { w: t[0], h: t[1], x: E.x, z: E.z, g: f ? .014 + .011 * t[0] : 0, p: E.p ? .035 + .055 * t[0] : 0, k: 1 }; }
  function paso(t) {
    cuadro = 0; if (!foto || !luz) return; var dt = Math.min(.05, (t - ult) / 1000 || .016); ult = t; var q = quieto(), k = q ? 1 : 1 - Math.exp(-dt * 13), M = meta(), sigue = false;
    for (var n in M) { var dd = M[n] - A[n]; if (Math.abs(dd) > 4e-4) { A[n] += dd * k; sigue = sigue || !q; } else A[n] = M[n]; }
    var v = vista(); if (!A.v) A.v = v; else { var kv = q ? 1 : 1 - Math.exp(-dt * 8.5); for (var i = 0; i < 4; i++) { var dv = v[i] - A.v[i]; if (Math.abs(dv) > 8e-4) { A.v[i] += dv * kv; sigue = sigue || !q; } else A.v[i] = v[i]; } }
    if (mezcla < 1) { mezcla = q ? 1 : Math.min(1, mezcla + dt / .24); sigue = true; } if (cota > 0) { cota = Math.max(0, cota - dt * (cota > 1 ? 1 : 3)); sigue = true; }
    pinta(); if (sigue) pide();
  }
  function pide() { if (!cuadro && vivo) { if (!ult || performance.now() - ult > 200) ult = performance.now(); cuadro = requestAnimationFrame(paso); } }
  function mide() { var r = cv.getBoundingClientRect(); if (!r.width) return; dpr = Math.min(2, devicePixelRatio || 1); var w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (w === W && h === H) return; W = cv.width = w; H = cv.height = h; A.v = null; limita(); A.x = E.x; A.z = E.z; pide(); }

  /* ---------- estado y textos ---------- */
  function trae(m) {
    if (m === "tuyo") { art.tuyo = tu; return Promise.resolve(tu); } var g = zoom ? "" : "-m", u = "assets/mapas/" + m + g + ".webp"; if (art[m] && (art[m].grande || !zoom)) return Promise.resolve(art[m]);
    return img(u).then(function (i) { i.grande = zoom; art[m] = i; pide(); return i; });
  }
  // reducir a la mitad cada vez: de un solo golpe las curvas finas se vuelven puntos
  function mitad(o) { var c = d.createElement("canvas"); c.width = o.width / 2; c.height = o.height / 2; c.getContext("2d").drawImage(o, 0, 0, c.width, c.height); return c; }
  function nombre() { return E.m === "tuyo" ? (window.Arma ? window.Arma.titulo() : "") : T(boton(E.m).dataset.es, boton(E.m).dataset.en); }
  function medida(en) { return en ? PUL[E.t] + " in" : (E.t === "30" ? "30 × 42" : Math.round(TAM[E.t][0] * 100) + " × " + Math.round(TAM[E.t][1] * 100)) + " cm"; }
  function descrip(en) {
    var f = en ? { negro: "black frame", blanco: "white frame", madera: "wooden frame", sin: "no frame" }[E.f] : { negro: "marco negro", blanco: "marco blanco", madera: "marco de madera", sin: "sin marco" }[E.f];
    return (en ? medida(1) + ", " : "de " + medida() + ", ") + f + (E.p ? (en ? " and white mat" : " y borde blanco") : "");
  }
  function marca() {
    $$("[data-mapa]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.mapa === E.m)); }); $$("[data-tam]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.tam === E.t)); }); $$("[data-marco]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.marco === E.f)); });
    $("[data-borde]").setAttribute("aria-pressed", String(E.p)); var s = (nombre() ? nombre() + ", " : "") + T(descrip(), descrip(1)); dice.textContent = s.charAt(0).toUpperCase() + s.slice(1) + "." + (movido ? "" : T(" Puedes arrastrarlo.", " You can drag it.")); mano.setAttribute("aria-label", dice.textContent + " " + T("Muévelo con las flechas; Entrar para verlo de cerca.", "Move it with the arrow keys; press Enter for a close-up."));
    cerca.querySelectorAll("span").forEach(function (x) { x.textContent = x.lang === "en" ? (zoom ? "See the whole wall" : "See it up close") : (zoom ? "Ver toda la pared" : "Verlo de cerca"); }); R.classList.toggle("de-cerca", zoom);
  }
  function cambia(m) { if (m === E.m) return; antes = art[E.m]; E.m = m; mezcla = 1; marca(); trae(m).then(function () { if (E.m === m) { mezcla = 0; pide(); } }); }
  function acerca(si) { zoom = si; marca(); trae(E.m); cota = 0; pide(); }
  $$("[data-mapa]").forEach(function (b) { b.addEventListener("click", function () { cambia(b.dataset.mapa); }); });
  $$("[data-tam]").forEach(function (b) { b.addEventListener("click", function () { E.t = b.dataset.tam; limita(); cota = zoom ? 0 : 2.6; marca(); pide(); }); });
  $$("[data-marco]").forEach(function (b) { b.addEventListener("click", function () { E.f = b.dataset.marco; marca(); pide(); }); });
  $("[data-borde]").addEventListener("click", function () { E.p = !E.p; marca(); pide(); }); cerca.addEventListener("click", function () { acerca(!zoom); });
  $("[data-pide-pared]").addEventListener("click", function () {
    if (!window.Mapas) return; var ru = E.m === "rutas", tuyo = E.m === "tuyo" && window.Arma, u = function () { return tuyo ? window.Arma.enlace() : "https://cubillos22.github.io/mapas.html?" + (html.dataset.lang === "en" ? "lang=en&" : "") + "pared=" + [E.m, E.t, E.f, E.p ? 1 : 0].join(".") + "#pared"; };
    if (ru) window.Mapas.idea("mi ruta de bici o de caminata"); window.Mapas.pide({ t: ru ? "" : nombre(), es: (ru ? "lámina de mis rutas como la tuya, " : tuyo ? window.Arma.que() + ", " : "lámina ") + descrip(), en: (ru ? "print of my routes like yours, " : tuyo ? window.Arma.que(1) + ", " : "print, ") + descrip(1), u: u });
  });
  // arrastrar el cuadro; un toque sin mover lo acerca
  var p0 = null;
  mano.addEventListener("pointerdown", function (e) { if (e.button) return; p0 = [e.clientX, e.clientY, E.x, E.z, 0]; try { mano.setPointerCapture(e.pointerId); } catch (x) {} });
  mano.addEventListener("pointermove", function (e) { if (!p0) return; var dx = e.clientX - p0[0], dy = e.clientY - p0[1]; if (Math.abs(dx) + Math.abs(dy) > 5) { p0[4] = 1; if (!movido) { movido = true; marca(); } } if (!p0[4] || zoom) return; var k = A.v[2] / cv.clientWidth; E.x = p0[2] + dx * k; if (e.pointerType !== "touch") E.z = p0[3] - dy * k; limita(); A.x = E.x; A.z = E.z; mano.classList.add("va"); pide(); });
  ["pointerup", "pointercancel"].forEach(function (n) { mano.addEventListener(n, function (e) { var c = p0 && !p0[4] && n === "pointerup"; p0 = null; mano.classList.remove("va"); if (c) acerca(!zoom); }); });
  mano.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); acerca(!zoom); return; } if (e.key === "Escape" && zoom) { acerca(false); return; } var m = { ArrowLeft: [-.08, 0], ArrowRight: [.08, 0], ArrowUp: [0, .06], ArrowDown: [0, -.06] }[e.key]; if (!m || zoom) return; e.preventDefault(); E.x += m[0]; E.z += m[1]; limita(); pide(); });

  /* ---------- «tu lugar»: lo que se arma arriba ---------- */
  var mini = $('[data-mapa="tuyo"] canvas'), ya = false;
  d.addEventListener("mapas:lamina", function () { ya = true; tuMini = mitad(tu); tuMin4 = mitad(tuMini); var c = mini.getContext("2d"); c.drawImage(tuMin4, 0, 0, mini.width, mini.height); if (E.m === "tuyo") { trae("tuyo"); marca(); pide(); } });
  d.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest("[data-a-pared]"); if (!b) return; cambia("tuyo"); R.scrollIntoView({ behavior: quieto() ? "auto" : "smooth" }); });
  d.addEventListener("mapas:lang", function () { marca(); pide(); });

  /* ---------- arranque: enlace con el cuadro ya armado y carga al acercarse ---------- */
  var q = (new URLSearchParams(location.search).get("pared") || "").split("."); if (q[0] && boton(q[0])) E.m = q[0]; if (TAM[q[1]]) E.t = q[1]; if (q[2] in MARCO) E.f = q[2]; if (q[3] === "0") E.p = false; marca();
  if (innerWidth <= 900) { E.x = 1.86; E.z = 1.66; } A.k = 0;
  new IntersectionObserver(function (es) {
    vivo = es[0].isIntersecting; if (!vivo) return; if (!pedido) { pedido = true; Promise.all([img(R.dataset.foto.split("|")[innerWidth * (devicePixelRatio || 1) > 1500 ? 0 : 1]), img(R.dataset.luz), trae(E.m)]).then(function (r) { luz = r[1]; foto = r[0]; mide(); var m = meta(); for (var n in m) A[n] = m[n]; if (!quieto()) { A.k = 0; A.z = E.z + .05; } R.dataset.listo = "1"; pide(); }).catch(function () { R.classList.add("sin-foto"); }); } mide(); pide();
  }, { rootMargin: "300px 0px" }).observe(cv);
  new ResizeObserver(function () { if (foto) mide(); }).observe(cv);
})();
