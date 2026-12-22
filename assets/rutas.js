/* «Combino mis pasiones»: la hoja con todas mis salidas en bici. Las rutas llegan ya recortadas (tools/rutas): aquí no hay ningún trazo de las zonas privadas. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, sec = d.querySelector("[data-rutas]"); if (!sec) return;
  var $ = function (s) { return sec.querySelector(s); }, $$ = function (s) { return [].slice.call(sec.querySelectorAll(s)); };
  var EN = function () { return html.dataset.lang === "en"; }, L = function (a, b) { return EN() ? b : a; }, quieto = function () { return html.classList.contains("calm"); };
  var cv = $("canvas"), esc = $(".ru-esc"), dice = $(".ru-dice"), punto = $(".ru-punto"), ver = sec.dataset.v, chico = Math.min(innerWidth, innerHeight) < 700, base = "assets/rutas/", net = navigator.connection || {};
  if (!window.Terreno || !window.DecompressionStream || net.saveData) { sec.classList.add("sin-3d"); return; }
  var A = JSON.parse($("script[type='application/json']").textContent), nf = function (v, k) { return new Intl.NumberFormat(EN() ? "en-US" : "es-CO", { maximumFractionDigits: k || 0, minimumFractionDigits: k || 0 }).format(v); };
  var T = null, pedido = false, listo = false, visto = false, guion = [], R = null, rot = [], modo = { relieve: 0, rutas: 0, tarde: 0 }, anio = 2026, subida = null, W2 = 1, ALM = 1.88 * A.hkm / A.km, HO = [1, (ALM + .055 + .285) / 2], MA = [-.94, HO[1] - .055 - ALM, .94, HO[1] - .055];   // el marco guarda la proporción real del terreno

  function baja(n) { return fetch(base + n + "?v=" + ver).then(function (r) { if (!r.ok) throw new Error(n + " " + r.status); return new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); }); }
  function alturas(b) { var w = A.w, h = A.h, n = w * h, q = new Uint8Array(b), z = new Float32Array(n), i, j, k; for (k = 0; k < n; k++) { var v = (q[k] | q[n + k] << 8) << 16 >> 16; i = k % w; j = (k / w) | 0; z[k] = v + (i && j ? z[k - 1] + z[k - w] - z[k - w - 1] : i ? z[k - 1] : j ? z[k - w] : 0); } for (k = 0; k < n; k++) z[k] *= A.q; return z; }
  function red(b) {
    var q = new DataView(b), nl = A.lineas, np = A.puntos, i, j, k = 0, o = nl * 2, tr = np - nl, P = new Uint16Array(tr * 4), C = new Uint8Array(tr * 16), X = new Uint16Array(np), Y = new Uint16Array(np), U = new Uint8Array(b, o + np * 4), S = new Uint8Array(np * 8);
    for (i = 0; i < np; i++) { X[i] = q.getUint16(o + i * 2, true); Y[i] = q.getUint16(o + np * 2 + i * 2, true); for (j = 0; j < 8; j++) S[i * 8 + j] = U[j * np + i]; }
    for (var l = 0, a = 0; l < nl; l++) { var n = q.getUint16(l * 2, true); for (i = a; i < a + n - 1; i++, k++) { P[k * 4] = X[i]; P[k * 4 + 1] = Y[i]; P[k * 4 + 2] = X[i + 1]; P[k * 4 + 3] = Y[i + 1]; C.set(S.subarray(i * 8, i * 8 + 16), k * 16); } a += n; }
    return { P: P, C: C, X: X, Y: Y, S: S, n: np };
  }

  // en la subida la cámara va a ras: esa vía se dibuja con su trazo suave, no con los tramos de la red compartida
  var RS = null;
  function suave() {
    if (RS) return RS; var s = A.sube, n = s.x.length, P = [], C = [], i, j, z = 6.5535, seg = [];
    for (i = 0; i < n - 1; i += 2) { j = Math.min(n - 1, i + 2); seg.push([s.x[i] * z, s.y[i] * z, s.x[j] * z, s.y[j] * z]); }
    var esc = A.hkm / A.km, lim = 65535 / A.km * .9; lim *= lim;
    for (i = 0; i < R.P.length / 4; i++) {
      var mx = (R.P[i * 4] + R.P[i * 4 + 2]) / 2, my = (R.P[i * 4 + 1] + R.P[i * 4 + 3]) / 2, lejos = seg.every(function (q) { var dx = (q[0] + q[2]) / 2 - mx, dy = ((q[1] + q[3]) / 2 - my) * esc; return dx * dx + dy * dy > lim; });
      if (lejos) { P.push(R.P[i * 4], R.P[i * 4 + 1], R.P[i * 4 + 2], R.P[i * 4 + 3]); for (j = 0; j < 16; j++) C.push(R.C[i * 16 + j]); }
    }
    seg.forEach(function (q) { P.push(q[0], q[1], q[2], q[3]); for (j = 0; j < 16; j++) C.push(j % 8 ? 0 : 1); });
    return (RS = { P: new Uint16Array(P), C: new Uint8Array(C) });
  }

  /* ---------- la impresión de la hoja ---------- */
  function hoja() {
    var w = chico ? 1536 : 2560, h = Math.round(w * HO[1]), c = d.createElement("canvas"), g = c.getContext("2d"), u = w / 2, x = function (v) { return (v + 1) * u; }, y = function (v) { return (HO[1] - v) * u; }, k, pie = y(MA[1]); c.width = w; c.height = h;
    g.fillStyle = "#f7f7f5"; g.fillRect(0, 0, w, h); g.strokeStyle = "#111"; g.lineWidth = w * .0011; g.strokeRect(x(MA[0]), y(MA[3]), x(MA[2]) - x(MA[0]), pie - y(MA[3]));
    var px = w * .053, m = w * .03; g.fillStyle = "#0b0b0b"; g.textBaseline = "alphabetic"; g.font = "800 " + px + "px Jost, Arial, sans-serif"; g.fillText(L("Quince mil kilómetros", "Fifteen thousand km"), m - w * .003, pie + px * 1.13);
    g.font = "500 " + w * .0158 + "px Archivo, Arial, sans-serif"; g.fillStyle = "#333"; g.fillText(L("Mis salidas en bici, de 2019 a 2026, sobre el relieve de los Andes.", "My bike rides, 2019 to 2026, over the relief of the Andes."), m, pie + px * 1.62);
    // cuánto vale el alto del hilo
    var x0 = w * .625, y0 = pie + px * 1.12, al = A.alto * u; g.fillStyle = "#E2231A"; [1, 10, 40].forEach(function (n, i) { var a = Math.max(w * .0016, n / A.tope * al * 1.0); g.fillRect(x0 + i * w * .036, y0 - a, w * .026, a); });
    g.fillStyle = "#333"; g.font = "600 " + w * .0128 + "px Archivo, Arial, sans-serif"; ["1", "10", "40"].forEach(function (n, i) { g.fillText(n, x0 + i * w * .036, y0 + w * .0165); }); g.font = "500 " + w * .0128 + "px Archivo, Arial, sans-serif"; g.fillText(L("veces que pasé", "times I rode it"), x0, y0 + w * .033);
    // escala y norte
    var e = w * .772, km = (x(MA[2]) - x(MA[0])) / A.km, l = 50 * km; g.fillStyle = "#0b0b0b"; for (k = 0; k < 5; k++) { g.fillStyle = k % 2 ? "#f7f7f5" : "#0b0b0b"; g.fillRect(e + l * k / 5, y0 - w * .007, l / 5, w * .007); } g.strokeStyle = "#0b0b0b"; g.strokeRect(e, y0 - w * .007, l, w * .007); g.fillStyle = "#333"; g.fillText("0", e, y0 + w * .0165); g.textAlign = "right"; g.fillText("50 km", e + l, y0 + w * .0165); g.textAlign = "left"; g.fillText(L("Alturas exageradas " + A.ex + " veces", "Heights exaggerated " + A.ex + " times"), e, y0 + w * .033);
    return c;
  }

  /* ---------- armado ---------- */
  function monta() {
    if (pedido) return; pedido = true; sec.classList.add("carga");
    Promise.all([baja("alturas.gz"), baja("red.gz"), d.fonts ? Promise.all([d.fonts.load("800 60px Jost"), d.fonts.load("500 20px Archivo"), d.fonts.load("600 20px Archivo")]).catch(function () {}) : 0]).then(function (b) {
      T = window.Terreno(cv, { chico: chico, doblada: !quieto(), quieto: quieto, corre: corre, tras: tras, cada: cada, fov: chico ? 34 : 27, dice: function (x) { console.error(x); } }); if (!T) throw new Error("sin WebGL2");
      T.T.grueso = GR = chico ? .0085 : .0052; T.alturas(alturas(b[0]), A.w, A.h, A.km, { hoja: HO, marco: MA, exagera: A.ex }); R = red(b[1]); T.rutas(R.P, R.C, A.tope, A.alto); T.papel(hoja()); encuadra(true); aplica(true); listo = true; sec.classList.remove("carga"); sec.classList.add("con-3d"); T.activo(cerca); if (visto) arranca(); sec.dataset.listo = "1";
    }).catch(function (x) { sec.classList.remove("carga"); sec.classList.add("sin-3d"); if (window.console) console.warn(x); });
  }
  function encuadra(ya) { estorbos(); var e = T.e, p = cv.clientWidth / Math.max(1, cv.clientHeight) < 1; chico = Math.min(innerWidth, innerHeight) < 700; e.elt = p ? 50 : 42; e.azt = p ? -8 : -14; e.dst = lejos(); e.ct = [0, p ? -.02 : -.06, 0]; if (ya) T.ya(); T.pide(); }
  function lejos() { var a = cv.clientWidth / Math.max(1, cv.clientHeight); return (a < 1.12 ? 3.45 / Math.min(a, 1) : 4.95) * zum; }
  var zum = 1, GR = .0052;
  function corre() { var p = cv.clientWidth / Math.max(1, cv.clientHeight) < 1; return subida ? [0, 0] : [p ? .02 : .16, p ? -.27 : -.07]; }

  /* ---------- casillas ---------- */
  function aplica(ya) {
    T.relieve(modo.relieve); T.alzaRutas(modo.rutas); T.tarde(modo.tarde); T.anios(modo.rutas ? A.anios.map(function (y) { return y <= anio ? 1 : 0; }) : [0, 0, 0, 0, 0, 0, 0, 0]); if (ya) T.ya();
    $$("[data-ru]").forEach(function (b) { b.setAttribute("aria-pressed", String(!!modo[b.dataset.ru])); }); $$("[data-anio]").forEach(function (b) { b.setAttribute("aria-pressed", String(+b.dataset.anio === anio)); b.classList.toggle("ya", +b.dataset.anio <= anio); }); $(".ru-anios").classList.toggle("off", !modo.rutas); cuenta();
  }
  function cuenta() { var i = A.anios.indexOf(anio), q = A.acum[i]; var p = $(".ru-cuenta"); p.textContent = L("Hasta " + anio + ": " + nf(q[1]) + " km en " + q[0] + " salidas", "Up to " + anio + ": " + nf(q[1]) + " km over " + q[0] + " rides"); }
  function corta() { guion.forEach(clearTimeout); guion = []; sec.classList.remove("corre"); }
  function luego(ms, f) { guion.push(setTimeout(f, ms)); }
  function arranca() {
    if (!listo || sec.dataset.ya) return; sec.dataset.ya = "1"; if (quieto()) { modo = { relieve: 1, rutas: 1, tarde: 1 }; aplica(true); return; }
    sec.classList.add("corre"); anio = 2019; T.T.vel = 2.6; T.e.el = 66; T.e.az = -30; T.e.ds = lejos() * 1.25; T.abre(1);
    luego(1500, function () { modo.relieve = 1; aplica(); }); luego(2700, function () { modo.rutas = 1; aplica(); }); A.anios.forEach(function (y, i) { luego(2700 + i * 420, function () { anio = y; aplica(); }); }); luego(6500, function () { modo.tarde = 1; aplica(); }); luego(7600, function () { T.T.vel = 4.2; corta(); });
  }
  sec.addEventListener("click", function (x) {
    var b = x.target.closest("button"); if (!b || !T) return; var a = b.dataset;
    if (a.ru || a.anio || a.giro || a.zoom || "sube" in a || "corre" in a) { if (guion.length) { corta(); T.abre(1); } }
    if (a.ru) { if (subida) baja_(); modo[a.ru] = modo[a.ru] ? 0 : 1; aplica(); }
    else if (a.anio) { anio = +a.anio; modo.rutas = 1; aplica(); }
    else if ("corre" in a) { modo.rutas = 1; A.anios.forEach(function (y, i) { luego(i * 620, function () { anio = y; aplica(); if (i === A.anios.length - 1) corta(); }); }); }
    else if (a.giro) { T.e.azt += +a.giro; T.pide(); } else if (a.zoom) { zum = Math.max(.42, Math.min(1.15, zum * (+a.zoom > 0 ? .78 : 1.28))); T.e.dst = lejos(); T.pide(); }
    else if ("sube" in a) subida ? baja_() : sube();
  });

  /* ---------- girar con el dedo o el ratón ---------- */
  var x0 = null, y0 = 0, movio = 0, dedos = {}, sep = 0;
  cv.addEventListener("pointerdown", function (x) { if (!T || x.button) return; dedos[x.pointerId] = [x.clientX, x.clientY]; if (Object.keys(dedos).length === 2) { sep = lado(); x0 = null; return; } x0 = x.clientX; y0 = x.clientY; movio = 0; if (guion.length) { corta(); T.abre(1); } });
  function lado() { var k = Object.keys(dedos).map(function (i) { return dedos[i]; }); return Math.hypot(k[0][0] - k[1][0], k[0][1] - k[1][1]); }
  addEventListener("pointermove", function (x) {
    if (!T) return; if (dedos[x.pointerId]) dedos[x.pointerId] = [x.clientX, x.clientY]; if (sep && Object.keys(dedos).length === 2) { var l = lado(); zum = Math.max(.42, Math.min(1.15, zum * sep / l)); sep = l; T.e.dst = lejos(); T.pide(); return; }
    if (x0 !== null && !subida) { var dx = x.clientX - x0, dy = x.clientY - y0; movio += Math.abs(dx) + Math.abs(dy); if (movio > 5) { try { cv.setPointerCapture(x.pointerId); } catch (z) {} sec.classList.add("gira"); T.e.azt -= dx * .28; if (x.pointerType !== "touch") T.e.elt = Math.max(16, Math.min(86, T.e.elt + dy * .2)); T.pide(); } x0 = x.clientX; y0 = x.clientY; if (movio > 5) { calla(); return; } }
    if (x.target === cv && x.pointerType !== "touch") mira(x);
  });
  ["pointerup", "pointercancel"].forEach(function (n) { addEventListener(n, function (x) { if (!T) return; delete dedos[x.pointerId]; if (Object.keys(dedos).length < 2) sep = 0; if (x0 !== null && movio <= 5 && x.pointerType === "touch" && x.target === cv && n === "pointerup") mira(x, true); x0 = null; sec.classList.remove("gira"); }); });
  cv.addEventListener("pointerleave", function (x) { if (x.pointerType !== "touch") calla(); });
  cv.addEventListener("keydown", function (x) { var m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 6], ArrowDown: [0, -6] }[x.key]; if (!m || !T || subida) return; x.preventDefault(); corta(); T.abre(1); T.e.azt += m[0]; T.e.elt = Math.max(16, Math.min(86, T.e.elt + m[1])); T.pide(); });

  /* ---------- «por aquí pasé N veces» ---------- */
  function lug(i) { return [MA[0] + R.X[i] / 65535 * (MA[2] - MA[0]), MA[3] - R.Y[i] / 65535 * (MA[3] - MA[1])]; }
  function veces(i) { var s = 0; for (var j = 0; j < 8; j++) if (A.anios[j] <= anio) s += R.S[i * 8 + j]; return s; }
  function calla() { dice.hidden = true; punto.hidden = true; elegido = -1; }
  var elegido = -1;
  function mira(x, dedo) {
    if (!listo || !modo.rutas || subida) return; var r = cv.getBoundingClientRect(), px = x.clientX - r.left, py = x.clientY - r.top, mj = dedo ? 32 : 18, b = -1, K = T.e.K; mj *= mj;
    for (var i = 0; i < R.n; i++) { var n = veces(i); if (!n) continue; var l = lug(i), z = T.altura(l[0], l[1]) * K + n / A.tope * T.e.R * .5, s = T.pantalla(l[0], l[1], z), q = (s[0] - px) * (s[0] - px) + (s[1] - py) * (s[1] - py); if (q < mj && !T.tapado(l[0], l[1], z)) { mj = q; b = i; } }
    if (b < 0) { calla(); return; } elegido = b; var v = veces(b); dice.textContent = v === 1 ? L("Por aquí pasé 1 vez", "I rode this once") : L("Por aquí pasé " + v + " veces", "I rode this " + v + " times"); dice.hidden = punto.hidden = false; marca();
  }
  function marca() { if (elegido < 0) return; var l = lug(elegido), s = T.pantalla(l[0], l[1], T.altura(l[0], l[1]) * T.e.K + veces(elegido) / A.tope * T.e.R + .002); punto.style.transform = "translate(" + s[0].toFixed(1) + "px," + s[1].toFixed(1) + "px)"; var a = Math.max(8, Math.min(cv.clientWidth - dice.offsetWidth - 8, s[0] - dice.offsetWidth / 2)); dice.style.transform = "translate(" + a.toFixed(1) + "px," + (s[1] - dice.offsetHeight - 16 < tapa.reduce(function (m, t) { return Math.abs(t[0] - s[0]) < t[2] / 2 + 60 ? Math.max(m, t[1] + t[3] - 44) : m; }, 8) ? s[1] + 18 : s[1] - dice.offsetHeight - 16).toFixed(1) + "px)"; }

  /* ---------- nombres sobre el mapa ---------- */
  var tapa = [];
  function estorbos() { var c = cv.getBoundingClientRect(); tapa = $$(".ru-cab h2,.ru-cab p").map(function (x) { var r = x.getBoundingClientRect(); return [r.left - c.left + r.width / 2, r.top - c.top + r.height / 2 + 26, r.width, r.height / 2 + 22]; }); }   // los nombres no se meten debajo del título
  function rotula() { var c = $(".ru-rot"); c.textContent = ""; rot = A.lugares.map(function (q) { var s = d.createElement("span"), b = d.createElement("b"); b.textContent = q[0]; s.appendChild(b); c.appendChild(s); return { s: s, x: MA[0] + q[1] * (MA[2] - MA[0]), y: MA[3] - q[2] * (MA[3] - MA[1]), a: q[3], w: 0 }; }); }
  function tras() {
    var on = modo.relieve && T.e.K > T.tope() * .5 && T.e.D < .02 && !subida, puestos = tapa.slice(); esc.classList.toggle("con-rot", !!on); if (on) rot.forEach(function (q) { var z = T.altura(q.x, q.y) * T.e.K, s = T.pantalla(q.x, q.y, z), v = s[0] > 30 && s[0] < cv.clientWidth - 30 && s[1] > 60 && s[1] < cv.clientHeight && !T.tapado(q.x, q.y, z + .012); q.w = q.w || q.s.firstChild.offsetWidth; if (v) for (var i = 0; i < puestos.length; i++) { var p = puestos[i]; if (Math.abs(p[0] - s[0]) < (p[2] + q.w) / 2 + 6 && Math.abs(p[1] - s[1]) < (p[3] || 25)) { v = false; break; } } q.s.classList.toggle("ve", v); if (v) { puestos.push([s[0], s[1], q.w]); q.s.style.transform = "translate(" + s[0].toFixed(1) + "px," + s[1].toFixed(1) + "px)"; } });
    marca();
  }

  /* ---------- la subida, desde la bici ---------- */
  var bar = $("[data-km]"), perf = $(".ru-perfil"), ca = null;
  function sobre(km) { var s = A.sube, n = s.x.length - 1, t = Math.max(0, Math.min(1, km / s.km)) * n, i = Math.min(n - 1, t | 0), f = t - i, m = function (v) { return v[i] + (v[i + 1] - v[i]) * f; }; return { x: MA[0] + m(s.x) / 1e4 * (MA[2] - MA[0]), y: MA[3] - m(s.y) / 1e4 * (MA[3] - MA[1]), z: m(s.z) }; }
  function sube() { corta(); T.abre(1); subida = { km: 0, va: !quieto(), t: 0 }; modo.relieve = modo.rutas = 1; anio = 2026; aplica(); calla(); T.T.grueso = chico ? .0030 : .0021; var g = suave(); T.rutas(g.P, g.C, A.tope, A.alto); sec.classList.add("sube"); $("[data-sube]").setAttribute("aria-pressed", "true"); T.relieve(.5); T.alzaRutas(.35); T.tarde(.3); perfil(); ca = null; T.pide(); }
  function baja_() { subida = null; calla(); sec.classList.remove("sube"); $("[data-sube]").setAttribute("aria-pressed", "false"); T.camara(null); T.T.grueso = GR; T.rutas(R.P, R.C, A.tope, A.alto); encuadra(); aplica(); }
  function perfil() { var s = A.sube, n = s.z.length, a = Math.min.apply(0, s.z), b = Math.max.apply(0, s.z), p = "M0 100"; s.z.forEach(function (z, i) { p += "L" + (i / (n - 1) * 1000).toFixed(1) + " " + (96 - (z - a) / (b - a) * 88).toFixed(1); }); perf.querySelector("path").setAttribute("d", p + "L1000 100Z"); }
  function cada(t, dt) {
    if (!subida) return false; if (dt > 1) dt = .016; var s = A.sube, u = subida; if (u.va) { u.km = Math.min(s.km, u.km + s.km / 34 * dt); if (u.km >= s.km) u.va = false; bar.value = u.km; }
    var p = sobre(u.km), q = sobre(Math.min(s.km, u.km + 5)), a = sobre(Math.max(0, u.km - 5)), K = T.e.K, dx = q.x - a.x, dy = q.y - a.y, l = Math.hypot(dx, dy) || 1, z = T.altura(p.x, p.y) * K, ob = [p.x - dx / l * .30 + dy / l * .13, p.y - dy / l * .30 - dx / l * .13, 0]; ob[2] = Math.max(z + .10, T.altura(ob[0], ob[1]) * K + .055); var mb = [p.x + dx / l * .12, p.y + dy / l * .12, z + .022];
    if (!ca) ca = { o: ob, m: mb }; var f = quieto() ? 1 : 1 - Math.exp(-2.4 * dt); for (var k = 0; k < 3; k++) { ca.o[k] += (ob[k] - ca.o[k]) * f; ca.m[k] += (mb[k] - ca.m[k]) * f * 1.0; } T.camara({ o: ca.o, m: ca.m });
    var pe = (sobre(Math.min(s.km, u.km + .5)).z - sobre(Math.max(0, u.km - .5)).z) / 10; $(".ru-hud").textContent = L("Km " + nf(u.km, 1) + " de " + nf(s.km) + " · " + nf(p.z) + " m de altura · pendiente " + nf(pe, 1) + " %", "Km " + nf(u.km, 1) + " of " + nf(s.km) + " · " + nf(p.z) + " m above sea level · " + nf(pe, 1) + "% gradient"); perf.style.setProperty("--p", (u.km / s.km * 100).toFixed(2) + "%");
    u.pt = T.pantalla(p.x, p.y, z + .004); punto.hidden = false; punto.style.transform = "translate(" + u.pt[0].toFixed(1) + "px," + u.pt[1].toFixed(1) + "px)"; return u.va || Math.hypot(ob[0] - ca.o[0], ob[1] - ca.o[1], ob[2] - ca.o[2]) > .0008;
  }
  bar.addEventListener("input", function () { if (!subida) return; subida.va = false; subida.km = +bar.value; T.pide(); });
  bar.max = A.sube.km;

  /* ---------- cuándo pedir y cuándo parar ---------- */
  var cerca = false;
  new IntersectionObserver(function (e) { if (e[0].isIntersecting) monta(); }, { rootMargin: "900px 0px" }).observe(sec);
  new IntersectionObserver(function (e) { cerca = e[0].isIntersecting; if (T) T.activo(cerca); }, { rootMargin: "120px 0px" }).observe(esc);
  new IntersectionObserver(function (e) { if (e[0].isIntersecting) { visto = true; arranca(); } }, { threshold: .42 }).observe(esc);
  addEventListener("resize", function () { if (T && !subida) { estorbos(); rot.forEach(function (q) { q.w = 0; }); T.e.dst = lejos(); T.pide(); } });
  var idioma = html.dataset.lang; new MutationObserver(function () { if (html.dataset.lang !== idioma) { idioma = html.dataset.lang; if (T) { T.papel(hoja()); cuenta(); calla(); } } }).observe(html, { attributes: true, attributeFilter: ["data-lang"] });
  rotula(); window.Rutas = { get t() { return T; }, modo: modo, sube: sube, foto: function () { corta(); modo.relieve = modo.rutas = modo.tarde = 1; anio = 2026; T.abre(1); encuadra(true); aplica(true); } };
})();
