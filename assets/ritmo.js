/* Ritmo: el lenguaje de movimiento de todo el sitio (assets/ritmo.css). Un solo principio por tipo de elemento:
   títulos = las palabras suben desde su línea · frases = se encienden con el scroll · cifras = cuentan una vez · filas = la tinta entra por donde entra el cursor.
   Con «menos movimiento» (html.calm) todo aparece quieto y completo. */
(function (d, w) {
  "use strict";
  var html = d.documentElement, $ = function (s) { return [].slice.call(d.querySelectorAll(s)); }, calma = function () { return html.classList.contains("calm"); };

  /* ---------- palabras: se parten dentro de cada idioma, así cambiar ES/EN no rompe nada ---------- */
  function partir(el) {
    var n = 0; (function baja(x) {
      [].slice.call(x.childNodes).forEach(function (c) {
        if (c.nodeType === 1) { if (c.lang) n = 0; return baja(c); } if (c.nodeType !== 3 || !c.data.trim()) return;
        var f = d.createDocumentFragment(); c.data.split(/(\s+)/).forEach(function (p) { if (!p) return; if (!p.trim()) return f.appendChild(d.createTextNode(p)); var a = d.createElement("span"), b = d.createElement("span"); a.className = "pal"; b.textContent = p; b.style.setProperty("--n", n++); a.appendChild(b); f.appendChild(a); });
        x.replaceChild(f, c);
      });
    })(el);
  }
  var titulos = $(".head h2, .offer h2, .contact h2, .plano-h h3, .visits h3"), frases = $(".thought");
  titulos.forEach(function (x) { partir(x); x.classList.add("tit"); x.classList.remove("will-reveal"); }); frases.forEach(function (x) { partir(x); x.classList.add("luz"); x.classList.remove("will-reveal"); });
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("ya"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px -12% 0px" });
  titulos.forEach(function (x) { io.observe(x); });

  /* ---------- frases que se leen con el scroll ---------- */
  var vivas = new Set(), pide = 0, iv = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) return vivas.add(e.target); vivas.delete(e.target); if (e.boundingClientRect.top < 0) [].forEach.call(e.target.querySelectorAll(".pal>span"), function (p) { p.classList.add("on"); }); }); mirar(); });
  frases.forEach(function (x) { iv.observe(x); });
  function encender() {
    pide = 0; vivas.forEach(function (x) {
      var r = x.getBoundingClientRect(), k = calma() ? 1 : Math.min(1, Math.max(0, (innerHeight * .92 - r.top) / (innerHeight * .3 + r.height))), v = [].slice.call(x.querySelectorAll(':scope [lang="' + html.dataset.lang + '"] .pal>span'));
      v.forEach(function (p, i) { p.classList.toggle("on", i < Math.ceil(k * v.length + .001) && k > 0); });
    });
  }
  function mirar() { if (!pide) pide = requestAnimationFrame(encender); }
  w.addEventListener("scroll", mirar, { passive: true }); w.addEventListener("resize", mirar); d.addEventListener("estudio:lang", mirar);

  /* ---------- cifras: cuentan una sola vez, con su mismo formato ---------- */
  var ic = new IntersectionObserver(function (es) { es.forEach(function (e) { if (!e.isIntersecting) return; ic.unobserve(e.target); contar(e.target); }); }, { rootMargin: "0px 0px -8% 0px" });
  $(".figures b, .edu-stats b, .hero-proof b").forEach(function (x) { ic.observe(x); });
  function contar(b) {
    if (calma()) return; var h = b.querySelectorAll("[lang]"); (h.length ? [].slice.call(h) : [b]).forEach(function (x) {
      var t = x.textContent, m = t.match(/\d[\d.,]*/); if (!m || /^GMT/.test(t)) return; var sep = (m[0].match(/[.,]/) || [""])[0], fin = parseInt(m[0].replace(/[.,]/g, ""), 10), t0 = performance.now(); if (fin < 3) return;
      (function paso(a) { var k = Math.min(1, Math.max(0, (a - t0) / 1100)), v = Math.round(fin * (1 - Math.pow(1 - k, 4))), s = String(v); if (sep) s = s.replace(/\B(?=(\d{3})+$)/g, sep); x.textContent = t.replace(m[0], s); if (k < 1) requestAnimationFrame(paso); else x.textContent = t; })(t0);
    });
  }

  /* ---------- filas de tinta: el relleno entra por el lado por donde entra el cursor ---------- */
  $(".tinta").forEach(function (f) { function lado(e) { var r = f.getBoundingClientRect(); f.style.setProperty("--desde", e.clientY < r.top + r.height / 2 ? "0%" : "100%"); } f.addEventListener("pointerenter", lado); f.addEventListener("pointerleave", lado); });

  /* ---------- saltos largos: una banda roja en vez de recorrer media página ---------- */
  d.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.dataset.wa || a.hasAttribute("data-open") || a.hasAttribute("data-ayuda") || a.hasAttribute("data-entry")) return;
    var m = d.getElementById(a.getAttribute("href").slice(1)); if (!m || !/^(SECTION|MAIN|NAV)$/.test(m.tagName) || m.classList.contains("area") || calma() || !d.startViewTransition || Math.abs(m.getBoundingClientRect().top) < innerHeight * 2) return;
    e.preventDefault(); history.pushState(null, "", a.getAttribute("href")); html.classList.add("vt-salto");
    var vt = d.startViewTransition(function () { m.scrollIntoView({ behavior: "instant", block: "start" }); if (!m.hasAttribute("tabindex")) m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }); vt.ready.catch(function () {}); vt.finished.finally(function () { html.classList.remove("vt-salto"); });
  });

  /* ---------- botones flotantes: WhatsApp se esconde donde ya hay uno a la vista; el del chat vive en ayuda.js ---------- */
  var hay = new Set(), iw = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? hay.add(e.target) : hay.delete(e.target); }); html.classList.toggle("sin-wa", hay.size > 0); });
  $(".hero-wa, .roja, footer").forEach(function (x) { iw.observe(x); });

  /* ---------- en teléfono, los botones flotantes se apartan al bajar y vuelven al subir o al quedarse quieto; sobre el rojo se pintan al revés ---------- */
  var y0 = w.scrollY, acum = 0, reposo = 0; w.addEventListener("scroll", function () { clearTimeout(reposo); reposo = setTimeout(function () { html.classList.remove("va-bajando"); acum = 0; }, 900); var y = w.scrollY, k = y - y0; y0 = y; acum = k * acum > 0 ? acum + k : k; if (Math.abs(acum) > 24) html.classList.toggle("va-bajando", acum > 0 && y > 300); }, { passive: true });
  var pu = d.querySelector(".puertas"); if (pu) new IntersectionObserver(function (es) { html.classList.toggle("en-puertas", es[es.length - 1].isIntersecting); }).observe(pu);
  // en teléfono los flotantes tampoco tapan los controles de una demo
  var mb = new Set(), im = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? mb.add(e.target) : mb.delete(e.target); }); html.classList.toggle("en-mandos", mb.size > 0); }, { rootMargin: "-55% 0px 0px 0px" }); d.querySelectorAll(".mesa-b,.ru-ctl").forEach(function (m) { im.observe(m); });
  var rojo = d.querySelector(".roja"); if (rojo) new IntersectionObserver(function (es) { html.classList.toggle("sobre-rojo", es[es.length - 1].isIntersecting); }, { rootMargin: "-86% 0px -4% 0px" }).observe(rojo);

  /* ---------- «Completa la pregunta»: su motor se pide cuando la sección está a una pantalla de distancia ---------- */
  (function () { var c = d.querySelector("[data-completa]"); if (!c || !w.IntersectionObserver || !w.fetch || !w.ResizeObserver || !w.createImageBitmap) return; var o = new IntersectionObserver(function (es) { if (!es.some(function (e) { return e.isIntersecting; })) return; o.disconnect(); var s = d.createElement("script"); s.src = c.dataset.motor; d.body.appendChild(s); }, { rootMargin: "110% 0px" }); o.observe(c); })();
})(document, window);
/* el idioma en que se está leyendo pasa a las demás páginas del sitio, aunque se haya llegado con ?lang= y no con el botón */
(function () {
  function pasaIdioma(e) { var a = e.target.closest && e.target.closest("a[href]"); if (!a || a.origin !== location.origin || !/\.html$/.test(a.pathname)) return; try { localStorage.setItem("lang", document.documentElement.dataset.lang === "en" ? "en" : "es"); } catch (x) {} }
  document.addEventListener("pointerdown", pasaIdioma, true); document.addEventListener("click", pasaIdioma, true);
})();
/* «Lo último que publiqué»: las cuatro piezas que ya salieron, según la hora de Bogotá; cambia sola el día que sale una nueva */
(function () {
  var d = document, s = d.querySelector("[data-ultimas]"); if (!s || !window.fetch || !window.IntersectionObserver) return;
  var o = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return; o.disconnect();
    fetch(s.dataset.ultimas).then(function (r) { return r.json(); }).then(function (l) {
      var g = s.querySelector(".ult-g"), v = l.filter(function (p) { return Date.parse(p.d.length === 7 ? p.d + "-01T00:00:00-05:00" : p.d.length === 10 ? p.d + "T00:00:00-05:00" : p.d) <= Date.now(); }).slice(0, 4);
      if (v.map(function (p) { return p.i; }).join() === [].map.call(g.children, function (a) { return a.dataset.i; }).join()) return;
      var dos = function (n, t) { var e = d.createElement(n); ["es", "en"].forEach(function (k, i) { var x = d.createElement("span"); x.lang = k; x.textContent = t[i]; e.appendChild(x); }); return e; };
      g.replaceChildren.apply(g, v.map(function (p) { var a = d.createElement("a"), m = d.createElement("span"), f = d.createElement("img"); a.className = "af"; a.href = "contenido.html#" + p.i; a.dataset.i = p.i; m.className = "af-m"; f.width = 440; f.height = 550; f.alt = ""; f.decoding = "async"; f.src = "assets/contenido/" + p.m; m.appendChild(f); a.append(m, dos("b", p.n), dos("small", p.f)); return a; }));
    }).catch(function () {});
  }, { rootMargin: "80% 0px" }); o.observe(s);
})();
