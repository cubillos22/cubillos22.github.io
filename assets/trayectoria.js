/* Sobre mí y Formación (assets/trayectoria.css):
   1. El nombre como ventana: cada letra deja ver un proyecto que empieza por esa letra; el color pasa de una a otra y al tocarla se abre.
   2. La trayectoria como plano de líneas: cada parada es un trabajo, un título o una charla real; tocar una muestra su ficha.
   3. La formación como plano predial: 1 curso = 1 unidad de área.
   Todo sale del HTML: sin JavaScript quedan las listas. */
(function (d, w) {
  "use strict";
  var html = d.documentElement, SVG = "http://www.w3.org/2000/svg";
  var calma = function () { return html.classList.contains("calm"); }, en = function () { return html.dataset.lang === "en"; };
  function el(n, a, p) { var x = d.createElementNS(SVG, n); for (var k in a) x.setAttribute(k, a[k]); if (p) p.appendChild(x); return x; }
  function alVer(x, f, m) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); f(); } }, { rootMargin: m || "300px" }); io.observe(x); }

  /* ---------- 1. el nombre como ventana ---------- */
  var nm = d.querySelector("[data-nombre]"); if (nm) alVer(nm, nombre, "500px");
  function nombre() {
    var ls = [].slice.call(nm.querySelectorAll(".nombre-l a")), f = nm.querySelector(".nombre-f"), on = -1, quieto = 0, vis = false, tactil = false;
    ls.forEach(function (a, i) {
      a.style.backgroundImage = 'linear-gradient(var(--velo),var(--velo)),url("' + a.dataset.img + '")'; a.style.backgroundSize = "auto,auto " + a.dataset.z + "%"; a.style.setProperty("--x", a.dataset.x + "%"); a.style.setProperty("--y", a.dataset.y + "%");
      a.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { quieto = Infinity; ver(i); } }); a.addEventListener("focus", function () { quieto = Date.now() + 8000; ver(i); });
      a.addEventListener("pointerdown", function (e) { tactil = e.pointerType !== "mouse" && on !== i; });
      a.addEventListener("click", function (e) { if (!tactil) return; tactil = false; e.preventDefault(); e.stopImmediatePropagation(); quieto = Date.now() + 9000; ver(i); }, true);   // en pantalla táctil, el primer toque muestra y el segundo abre
    });
    function ver(i) {
      on = i; ls.forEach(function (a, j) { a.classList.toggle("is-on", j === i); }); var a = ls[i], k = en() ? "En" : "";
      f.querySelector("[data-n-l]").textContent = a.textContent; f.querySelector("[data-n-p]").textContent = a.dataset["p" + k]; f.querySelector("[data-n-d]").textContent = a.dataset["d" + k];
    }
    f.querySelector("[data-n-ir]").addEventListener("click", function () { tactil = false; ls[on].click(); });
    nm.addEventListener("pointerleave", function () { quieto = Date.now() + 1500; mover(0, 0); });
    function mover(x, y) { nm.style.setProperty("--mx", x.toFixed(1) + "px"); nm.style.setProperty("--my", y.toFixed(1) + "px"); }
    nm.addEventListener("pointermove", function (e) { if (calma() || e.pointerType !== "mouse") return; var b = nm.getBoundingClientRect(); mover(((e.clientX - b.left) / b.width - .5) * -46, ((e.clientY - b.top) / b.height - .5) * -34); });
    new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }, { threshold: .3 }).observe(nm);
    var faltan = ls.length, pase = setInterval(function () { if (!faltan) return clearInterval(pase); if (vis && !calma() && d.visibilityState === "visible" && Date.now() > quieto) { faltan--; ver((on + 1) % ls.length); } }, 1100);   // una pasada completa y descansa
    d.addEventListener("estudio:lang", function () { ver(on); }); f.hidden = false; nm.classList.add("is-on"); ver(0);
  }

  /* ---------- 2. plano de líneas ---------- */
  var pl = d.querySelector("[data-plano]");
  if (pl) plano();
  function plano() {
    var li = [].slice.call(pl.querySelectorAll(".parada")), caja = pl.querySelector(".plano-mapa"), pie = pl.querySelector(".plano-pie"), cuenta = pie.querySelector("p"), tocar = pie.querySelector("[data-pl-tocar]"), U = 73, X0 = 44, Y = { a: 95, b: 235, c: 375 }, act = -1, reloj = 0, mov = 0;
    var X = function (c) { return X0 + c * U; }, svg = el("svg", { viewBox: "0 0 1290 462", role: "group" }, caja), g = el("g", {}, svg);
    function linea(cls, p) { el("path", { d: "M" + p.map(function (q) { return X(q[0]).toFixed(1) + " " + q[1]; }).join("L"), "class": "pl " + cls }, g); }
    var k = 122 / U;
    linea("pl1", [[0, Y.b], [2.2, Y.b], [2.2 + k, 113], [4, 113]]);
    linea("pl2", [[3, Y.a], [5.05, Y.a], [5.05 + 140 / U, Y.b]]);
    var l4 = [[7, 244], [7, 355], [7 + 20 / U, Y.c], [11.05, Y.c], [11.05 + k, 253], [13.3, 253], [13.3 + k, Y.c], [15, Y.c]]; linea("pl4", l4); linea("pl4b", l4);
    linea("pl3", [[7, Y.b], [14, Y.b]]); linea("pl5", [[14.25, Y.b], [16, Y.b]]);
    var es = li.map(function (l, i) {
      var c = +l.dataset.c, y = Y[l.dataset.y], ar = l.dataset.r === "s", doble = l.dataset.doble, y2 = doble ? 104 : y, e = el("g", { "class": "pe", tabindex: "0", role: "button" }, svg), x = X(c);
      if (doble === "a") y2 = 104; if (doble === "b") y2 = 244; l._x = x; l._y = doble ? y2 : y;
      el("rect", { x: x - 34, y: ar ? l._y - 74 : l._y - 24, width: 68, height: 98, fill: "transparent" }, e);
      if (doble) el("rect", { x: x - 11, y: y2 - 20, width: 22, height: 40, rx: 11, "class": "cap" }, e); else el("circle", { cx: x, cy: y, r: 9, "class": "pt" }, e);
      l._t = [0, 1].map(function (q) { return l.dataset[q ? "sEn" : "s"].split("|"); }); l._g = e;
      e.addEventListener("click", function () { parar(); ir(i); }); e.addEventListener("keydown", function (v) { if (v.key === "Enter" || v.key === " ") { v.preventDefault(); parar(); ir(i); } });
      return e;
    });
    var tren = el("g", { "class": "tren", "aria-hidden": "true" }, svg); el("rect", { x: -19, y: -11, width: 38, height: 22, rx: 8 }, tren); el("path", { d: "M-10 -2h5M-2 -2h5M6 -2h5" }, tren);
    function rotulos() {
      svg.setAttribute("aria-label", en() ? "Line map of my career" : "Plano de líneas de mi trayectoria");
      li.forEach(function (l) {
        [].slice.call(l._g.querySelectorAll("text")).forEach(function (x) { x.remove(); });
        var t = l._t[en() ? 1 : 0], lado = +l.dataset.dx || 0, tx = l._x + lado, an2 = lado ? "start" : "middle", ar = l.dataset.r === "s", base = ar ? l._y - 24 - (t.length - 1) * 17 : l._y + (l.dataset.doble ? 42 : 34), an = l.dataset[en() ? "anEn" : "an"];
        l._g.setAttribute("aria-label", t.join(" ") + ", " + an); el("text", { x: tx, y: base - (ar ? 17 : 0), "text-anchor": an2, "class": "an" }, l._g).textContent = an;
        t.forEach(function (s, i) { el("text", { x: tx, y: base + (ar ? 0 : 17) + i * 17, "text-anchor": an2 }, l._g).textContent = s; });
      });
    }
    function poner(x, y) { tren._x = x; tren._y = y; tren.setAttribute("transform", "translate(" + x.toFixed(1) + " " + y.toFixed(1) + ")"); }
    function llevar(x, y, ms) {
      cancelAnimationFrame(mov); if (calma() || !ms || tren._x == null) return poner(x, y); var a = tren._x, b = tren._y, t0 = performance.now();
      (function paso(t) { var q = Math.min(1, Math.max(0, (t - t0) / ms)), e = q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2; poner(a + (x - a) * e, b + (y - b) * e); if (q < 1) mov = requestAnimationFrame(paso); })(t0);
    }
    function ir(i, ms, sinMover) {
      act = (i + li.length) % li.length; li.forEach(function (l, j) { l.classList.toggle("is-on", j === act); es[j].classList.toggle("is-on", j === act); es[j].setAttribute("aria-pressed", String(j === act)); });
      var l = li[act]; llevar(l._x, l._y, ms == null ? 650 : ms); cuenta.textContent = (act + 1) + " / " + li.length;
      if (!sinMover && caja.scrollWidth > caja.clientWidth + 4) caja.scrollTo({ left: l._x / 1290 * svg.clientWidth - caja.clientWidth / 2, behavior: calma() ? "auto" : "smooth" });
    }
    function parar() { clearInterval(reloj); reloj = 0; tocar.setAttribute("aria-pressed", "false"); tocar.querySelector(".p-va").hidden = false; tocar.querySelector(".p-no").hidden = true; }
    tocar.addEventListener("click", function () {
      if (reloj) return parar(); tocar.setAttribute("aria-pressed", "true"); tocar.querySelector(".p-va").hidden = true; tocar.querySelector(".p-no").hidden = false; ir(act >= li.length - 1 ? 0 : act + 1);
      reloj = setInterval(function () { if (act >= li.length - 1) return parar(); ir(act + 1); }, 3200);
    });
    pie.querySelector("[data-pl-ant]").addEventListener("click", function () { parar(); ir(act - 1); }); pie.querySelector("[data-pl-sig]").addEventListener("click", function () { parar(); ir(act + 1); });
    svg.addEventListener("keydown", function (e) { if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return; e.preventDefault(); parar(); ir(act + (e.key === "ArrowRight" ? 1 : -1)); es[act].focus({ preventScroll: true }); });
    function medir() {                                                 // la ficha más alta fija el alto: cambiar de parada no mueve la página
      var ol = pl.querySelector(".paradas"), h = 0, on = act; ol.style.minHeight = ""; if (cel.matches) return; li.forEach(function (l) { l.classList.remove("is-on"); }); li.forEach(function (l) { l.classList.add("is-on"); h = Math.max(h, l.offsetHeight); l.classList.remove("is-on"); }); ol.style.minHeight = h + "px"; li[Math.max(0, on)].classList.add("is-on");
    }
    /* En el teléfono la misma línea va de arriba abajo: se ven todas las paradas y cada una se abre al tocarla */
    var cel = w.matchMedia("(max-width:760px)"), ol0 = pl.querySelector(".paradas"), sv = el("svg", { "class": "pv", "aria-hidden": "true", width: "76" }), rutas = [], bot = [], pt = [], tv = null;
    li.forEach(function (l, i) {
      var c = d.createElement("div"), a = d.createElement("div"), b = d.createElement("button"); c.className = "par-c"; a.className = "par-d"; while (l.firstChild) a.appendChild(l.firstChild); c.appendChild(a); c.id = "parada-" + i; b.type = "button"; b.className = "par-b"; b.setAttribute("aria-expanded", "false"); b.setAttribute("aria-controls", c.id); l.appendChild(b); l.appendChild(c); bot.push(b);
      b.addEventListener("click", function () { var on = !l.classList.contains("abre"); l.classList.toggle("abre", on); b.setAttribute("aria-expanded", String(on)); tv = i; pone(); });
    });
    function lee() { li.forEach(function (l, i) { var t = l._t[en() ? 1 : 0].join(" "); bot[i].textContent = ""; [["b", l.dataset[en() ? "anEn" : "an"]], ["span", t]].forEach(function (q) { var x = d.createElement(q[0]); x.textContent = q[1]; bot[i].appendChild(x); }); }); }
    function vertical() {
      if (!cel.matches) return; if (!sv.parentNode) { ol0.appendChild(sv); [].slice.call(g.children).forEach(function (r) { var q = r.getAttribute("d").slice(1).split("L").map(function (s) { s = s.split(" "); return [(s[0] - X0) / U, +s[1]]; }); rutas.push([el("path", { "class": r.getAttribute("class") }, sv), q]); }); li.forEach(function (l) { var db = l.dataset.doble; pt.push(db ? el("rect", { "class": "pt", width: 28, height: 14, rx: 7 }, sv) : el("circle", { "class": "pt", r: 6 }, sv)); }); sv._t = el("g", { "class": "tren" }, sv); el("rect", { x: -7, y: -13, width: 14, height: 26, rx: 5 }, sv._t); el("path", { d: "M-3 -7h6M-3 0h6" }, sv._t); }
      var ys = li.map(function (l, i) { return l.offsetTop + bot[i].offsetHeight / 2; }), cs = li.map(function (l) { return +l.dataset.c; }), LX = function (y) { return 10 + (y - 95) * .2; };
      function V(c) { for (var i = 0; i < cs.length - 1; i++) if (c <= cs[i + 1]) return ys[i] + (ys[i + 1] - ys[i]) * (c - cs[i]) / (cs[i + 1] - cs[i]); return ys[ys.length - 1]; }
      sv.setAttribute("height", ol0.offsetHeight); rutas.forEach(function (r) { r[0].setAttribute("d", "M" + r[1].map(function (q) { return LX(q[1]).toFixed(1) + " " + V(q[0]).toFixed(1); }).join("L")); });
      li.forEach(function (l, i) { var x = LX(Y[l.dataset.y]), p = pt[i]; if (l.dataset.doble) { p.setAttribute("x", LX(l.dataset.doble === "a" ? 104 : 244) - 14); p.setAttribute("y", ys[i] - 7); } else { p.setAttribute("cx", x); p.setAttribute("cy", ys[i]); } l._v = [l.dataset.doble ? LX(l.dataset.doble === "a" ? 104 : 244) : x, ys[i]]; }); pone(true);
    }
    function pone(ya) { if (!sv._t) return; var v = li[tv == null ? 0 : tv]._v; sv._t.style.transition = ya ? "none" : ""; sv._t.style.transform = "translate(" + v[0] + "px," + v[1] + "px)"; }
    lee(); new ResizeObserver(vertical).observe(ol0); cel.addEventListener("change", function () { medir(); vertical(); }); d.addEventListener("estudio:lang", function () { lee(); vertical(); });
    new IntersectionObserver(function (e, io) { if (!e[0].isIntersecting || !cel.matches) return; io.disconnect(); if (calma()) { tv = +pl.dataset.inicio || 0; return pone(true); } var i = 0, fin = +pl.dataset.inicio || 0; (function va() { if (tv !== null && tv !== i - 1) return; tv = i; pone(); if (i++ < fin) setTimeout(va, 190); })(); }, { rootMargin: "0px 0px -35% 0px" }).observe(ol0);
    pl.classList.add("is-on"); pie.hidden = false; rotulos(); var ini = +pl.dataset.inicio || 0; ir(ini, 0, true); medir();
    d.addEventListener("estudio:lang", function () { rotulos(); medir(); }); var rz; w.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(medir, 200); }); w.addEventListener("load", medir);
    // al llegar, el tren hace el recorrido completo una vez y se detiene en la parada de inicio
    alVer(caja, function () { ir(ini, 0); if (calma()) return; poner(li[0]._x, li[0]._y); var i = 0; (function sigue() { if (reloj || act !== ini) return; i++; if (i > ini) return; llevar(li[i]._x, li[i]._y, 170); setTimeout(sigue, 180); })(); }, "-120px");
  }

  /* ---------- 3. plano predial de la formación ---------- */
  var pr = d.querySelector("[data-predio]"); if (pr) predio();
  function predio() {
    var fs = [].slice.call(pr.querySelectorAll("[data-lote]")).sort(function (a, b) { return b.dataset.lote - a.dataset.lote; }), m = pr.querySelector(".predio-m"), sel = 0, bs;
    function cuadros(it, x, y, an, al) {                               // reparto «squarified»: lotes lo más cuadrados posible
      var out = [], tot = it.reduce(function (s, v) { return s + v; }, 0), esc = an * al / tot, i = 0;
      while (i < it.length) {
        var lado = Math.min(an, al), fila = [], s = 0, peor = Infinity;
        while (i + fila.length < it.length) { var v = it[i + fila.length] * esc, s2 = s + v, f2 = fila.concat([v]), p = Math.max.apply(null, f2.map(function (q) { var z = s2 / lado; return Math.max(q / z / z, z * z / q); })); if (p > peor) break; peor = p; fila = f2; s = s2; }
        var g = s / lado, u = 0; fila.forEach(function (q) { var l = q / g; out.push(an >= al ? [x, y + u, g, l] : [x + u, y, l, g]); u += l; }); if (an >= al) { x += g; an -= g; } else { y += g; al -= g; } i += fila.length;
      }
      return out;
    }
    function dibujar() {
      var R = m.clientHeight / m.clientWidth, c = cuadros(fs.map(function (f) { return +f.dataset.lote; }), 0, 0, 100, 100 * R); m.textContent = "";
      bs = fs.map(function (f, i) {
        var b = d.createElement("button"), q = c[i], t = d.createElement("span"), n = d.createElement("b"); b.type = "button"; n.textContent = f.dataset.lote; t.textContent = f.dataset[en() ? "corEn" : "cor"]; b.appendChild(t); b.appendChild(n);
        b.style.left = q[0] + "%"; b.style.top = q[1] / R + "%"; b.style.width = q[2] + "%"; b.style.height = q[3] / R + "%"; if (q[2] * m.clientWidth / 100 < 120 || q[3] / R * m.clientHeight / 100 < 100) b.className = "es-chico"; b.style.setProperty("--i", i); b.addEventListener("click", function () { ver(i); }); m.appendChild(b); return b;
      }); ver(sel);
    }
    fs.forEach(function (f) {   // en teléfono las listas largas muestran cinco cursos y un botón
      var u = f.querySelector("ul"), n = u ? u.children.length : 0; if (n < 8) return; u.classList.add("corta"); var b = d.createElement("button"); b.type = "button"; b.className = "predio-mas";
      function di() { b.textContent = en() ? "See all " + n : "Ver los " + n; } di(); d.addEventListener("estudio:lang", di); b.addEventListener("click", function () { u.classList.remove("corta"); b.remove(); }); u.after(b);
    });
    function ver(i) { sel = i; fs.forEach(function (f, j) { f.hidden = j !== i; }); bs.forEach(function (b, j) { b.setAttribute("aria-pressed", String(j === i)); }); }
    pr.hidden = false; pr.closest(".formacion").classList.add("con-predio"); dibujar(); alVer(m, function () { if (calma()) return; m.classList.add("va"); setTimeout(function () { m.classList.remove("va"); }, 1400); }, "-90px"); d.addEventListener("estudio:lang", dibujar); var rz; w.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(dibujar, 200); });
  }
})(document, window);

/* «Con qué trabajo»: cada herramienta abre los trabajos del archivo donde la usé (los ids los pone contenido.py a partir de las fichas) */
(function (d) {
  var r = d.querySelector("[data-usos]"); if (!r) return; var dl = r.querySelector("dl"), p = d.createElement("div"), act = null; p.className = "usos-r"; p.setAttribute("aria-live", "polite");
  function en() { return d.documentElement.dataset.lang === "en"; }
  function nombre(id) { var e = d.getElementById(id), q = e && e.querySelector("h3,h4"); if (!q) return ""; var i = q.querySelector('[lang="' + (en() ? "en" : "es") + '"]') || q; return i.textContent.trim(); }
  function pinta() {
    p.textContent = ""; if (!act) return p.remove(); var ids = act.dataset.uso.split(" "), n = act.firstElementChild ? act.cloneNode(true) : null, h = d.createElement("p"), u = d.createElement("ul"); n.querySelector("i").remove(); var no = (n.querySelector('[lang="' + (en() ? "en" : "es") + '"]') || n).textContent;
    h.textContent = en() ? no + ", in " + ids.length + (ids.length > 1 ? " pieces" : " piece") : no + ", en " + ids.length + (ids.length > 1 ? " trabajos" : " trabajo"); p.append(h, u);
    ids.forEach(function (id) { var t = nombre(id); if (!t) return; var l = d.createElement("li"), a = d.createElement("a"); a.href = "#" + id; a.textContent = t; a.setAttribute("data-open", ""); l.appendChild(a); u.appendChild(l); });
    var g = act.closest("dl>div"); matchMedia("(max-width:900px)").matches ? g.appendChild(p) : dl.after(p);
  }
  r.addEventListener("click", function (e) { var b = e.target.closest("[data-uso]"); if (!b) return; act = act === b ? null : b; r.querySelectorAll("[data-uso]").forEach(function (x) { x.setAttribute("aria-expanded", x === act); }); pinta(); var y = act ? p.getBoundingClientRect().top - innerHeight * .6 : 0; if (y > innerHeight * .2) scrollBy({ top: y, behavior: d.documentElement.classList.contains("calm") ? "auto" : "smooth" }); });
  d.addEventListener("estudio:lang", function () { if (act) pinta(); }); r.classList.add("is-on");
})(document);
