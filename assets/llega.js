/* «Así llega / Así sale»: tres entradas, cada una con dos imágenes reales del mismo encuadre y una línea que se arrastra.
   Sin JS las dos imágenes quedan una al lado de la otra. En calma no hay barrido: la línea queda en la mitad.
   Solo se carga la pareja que está a la vista; las otras dos llegan cuando la primera ya terminó de moverse. */
(function (d) {
  "use strict";
  var html = d.documentElement, caja = d.querySelector("[data-llega]"); if (!caja) return;
  var lista = function (q) { return Array.prototype.slice.call(caja.querySelectorAll(q)); };
  var calma = function () { return html.classList.contains("calm"); }, T = function (a, b) { return html.dataset.lang === "en" ? b : a; };
  var fichas = lista(".ll-t"), paneles = lista(".ll-p"), act = 0, visto = false;

  var comp = paneles.map(function (p) {
    var o = { c: p.querySelector(".ll-c"), m: d.createElement("button"), x: 50, raf: 0 }, m = o.m;
    m.type = "button"; m.className = "ll-m"; m.setAttribute("role", "slider"); m.setAttribute("aria-orientation", "horizontal"); m.setAttribute("aria-valuemin", "0"); m.setAttribute("aria-valuemax", "100");
    m.innerHTML = '<i><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M10 7l-7 7 7 7M18 7l7 7-7 7"/></svg></i>';
    o.c.appendChild(m); mano(o); teclas(o); poner(o, 50); return o;
  });

  function poner(o, x) {
    o.x = Math.max(0, Math.min(100, x)); o.c.style.setProperty("--x", o.x.toFixed(2) + "%");
    var an = o.c.clientWidth || 1000; o.c.classList.toggle("sin-a", o.x * an < 14500); o.c.classList.toggle("sin-b", (100 - o.x) * an < 14500);
    o.m.setAttribute("aria-valuenow", String(Math.round(o.x)));
    o.m.setAttribute("aria-valuetext", T(Math.round(o.x) + " % como llega, " + Math.round(100 - o.x) + " % como sale", Math.round(o.x) + "% as it comes in, " + Math.round(100 - o.x) + "% as it goes out"));
  }
  function parar(o) { cancelAnimationFrame(o.raf); o.raf = 0; }
  function llevar(o, fin, ms, sigue) {
    parar(o); if (calma()) { poner(o, fin); return sigue && sigue(); }
    var ini = o.x, t0 = 0; (function paso(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / ms), s = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; poner(o, ini + (fin - ini) * s); if (k < 1) o.raf = requestAnimationFrame(paso); else { o.raf = 0; if (sigue) sigue(); } })(performance.now());
  }

  /* ---------- la mano: con el ratón se toma en cualquier parte; con el dedo, solo si el gesto es horizontal ---------- */
  function mano(o) {
    var dentro = false, x0 = 0, y0 = 0, movio = false, r;
    var pos = function (e) { return (e.clientX - r.left) / r.width * 100; };
    o.c.addEventListener("pointerdown", function (e) {
      if (e.button || !e.isPrimary) return; r = o.c.getBoundingClientRect(); x0 = e.clientX; y0 = e.clientY; movio = false; dentro = true;
      if (e.pointerType !== "touch" || o.m.contains(e.target)) { parar(o); movio = true; o.c.classList.add("en-mano"); try { o.c.setPointerCapture(e.pointerId); } catch (_) {} if (Math.abs(pos(e) - o.x) > 4) llevar(o, pos(e), 220); }
      if (e.pointerType !== "touch") e.preventDefault(); o.m.focus({ preventScroll: true, focusVisible: false });
    });
    o.c.addEventListener("pointermove", function (e) {
      if (!dentro) return; var dx = Math.abs(e.clientX - x0);
      if (!movio) { if (dx < 8 || dx < Math.abs(e.clientY - y0)) return; movio = true; o.c.classList.add("en-mano"); try { o.c.setPointerCapture(e.pointerId); } catch (_) {} }
      if (dx > 2) { parar(o); poner(o, pos(e)); }
    });
    function soltar(e) { if (!dentro) return; dentro = false; o.c.classList.remove("en-mano"); if (e.type === "pointerup" && !movio && e.pointerType === "touch") llevar(o, pos(e), 320); }
    o.c.addEventListener("pointerup", soltar); o.c.addEventListener("pointercancel", soltar);
  }
  function teclas(o) {
    o.m.addEventListener("keydown", function (e) {
      var p = { ArrowLeft: -4, ArrowDown: -4, ArrowRight: 4, ArrowUp: 4, PageDown: -16, PageUp: 16 }[e.key], v = e.key === "Home" ? 0 : e.key === "End" ? 100 : p ? o.x + p : null;
      if (v === null) return; e.preventDefault(); parar(o); poner(o, v);
    });
  }

  /* ---------- barrido de presentación: primero se ve lo que llega y la línea lo va resolviendo ---------- */
  function listas(o, sigue) {
    var im = Array.prototype.slice.call(o.c.querySelectorAll("img")), hecho = false, fin = function () { if (!hecho) { hecho = true; sigue(); } };
    Promise.all(im.map(function (i) { i.loading = "eager"; return i.decode ? i.decode().catch(function () {}) : 0; })).then(fin); setTimeout(fin, 3500);
  }
  function presentar(o, larga) {
    if (calma()) return poner(o, 50); poner(o, 100);
    listas(o, function () { if (o !== comp[act] || o.x < 99) return; larga ? llevar(o, 20, 1500, function () { llevar(o, 50, 800); }) : llevar(o, 50, 1050); });
  }
  function elegir(i, foco) {
    if (i === act) return; parar(comp[act]); act = i; visto = true;
    fichas.forEach(function (f, k) { f.setAttribute("aria-selected", String(k === i)); f.tabIndex = k === i ? 0 : -1; }); paneles.forEach(function (p, k) { p.classList.toggle("is-on", k === i); });
    if (foco) fichas[i].focus(); presentar(comp[i]);
  }
  fichas.forEach(function (f, i) {
    f.addEventListener("click", function () { elegir(i); });
    f.addEventListener("keydown", function (e) { var n = fichas.length, k = e.key === "ArrowRight" ? (i + 1) % n : e.key === "ArrowLeft" ? (i + n - 1) % n : e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1; if (k < 0) return; e.preventDefault(); elegir(k, true); });
  });

  function rotular() { comp.forEach(function (o) { o.m.setAttribute("aria-label", T("Línea entre lo que llega y lo que sale", "Line between what comes in and what goes out")); poner(o, o.x); }); }
  rotular(); d.addEventListener("estudio:lang", rotular);

  if (!("IntersectionObserver" in window)) return;
  new IntersectionObserver(function (es, io) {
    if (!es[0].isIntersecting) return; io.disconnect(); if (!visto) { visto = true; presentar(comp[0], true); }
    var red = navigator.connection; if (red && red.saveData) return;
    setTimeout(function () { comp.forEach(function (o) { o.c.querySelectorAll("img").forEach(function (i) { i.loading = "eager"; }); }); }, 3200);
  }, { threshold: .45 }).observe(comp[0].c);
})(document);
