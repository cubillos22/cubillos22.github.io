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
      var r = x.getBoundingClientRect(), k = calma() ? 1 : Math.min(1, Math.max(0, (innerHeight * .92 - r.top) / (innerHeight * .42 + r.height))), v = [].slice.call(x.querySelectorAll('[lang="' + html.dataset.lang + '"] .pal>span'));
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
    var m = d.getElementById(a.getAttribute("href").slice(1)); if (!m || !/^(SECTION|MAIN)$/.test(m.tagName) || m.classList.contains("area") || calma() || !d.startViewTransition || Math.abs(m.getBoundingClientRect().top) < innerHeight * 2) return;
    e.preventDefault(); history.pushState(null, "", a.getAttribute("href")); html.classList.add("vt-salto");
    d.startViewTransition(function () { m.scrollIntoView({ behavior: "instant", block: "start" }); if (!m.hasAttribute("tabindex")) m.setAttribute("tabindex", "-1"); m.focus({ preventScroll: true }); }).finished.finally(function () { html.classList.remove("vt-salto"); });
  });

  /* ---------- botones flotantes: WhatsApp se esconde donde ya hay uno a la vista; «Pregúntame» se encoge después de presentarse ---------- */
  var hay = new Set(), iw = new IntersectionObserver(function (es) { es.forEach(function (e) { e.isIntersecting ? hay.add(e.target) : hay.delete(e.target); }); html.classList.toggle("sin-wa", hay.size > 0); });
  $("[data-ctas], .roja, footer, .cinta-b, .cta-linea, .sector-cta, .offer-cta").forEach(function (x) { iw.observe(x); });
  var pg = d.querySelector(".float-cta"); if (pg) { var mo = new MutationObserver(function () { if (!pg.classList.contains("is-shown")) return; mo.disconnect(); setTimeout(function () { pg.classList.add("es-corta"); }, 4200); });
    var cp = d.querySelector(".cinta-pie"); if (cp) new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { pg.classList.add("es-corta"); o.disconnect(); } }).observe(cp);
    mo.observe(pg, { attributes: true, attributeFilter: ["class"] }); }

  /* ---------- laboratorio en teléfono: cinco demos y el resto a un toque ---------- */
  var mas = d.querySelector("[data-lab-mas]"); if (mas) mas.addEventListener("click", function () { var g = d.querySelector(".lab-grid"); g.classList.remove("es-corta"); var q = g.children[5]; q && q.querySelector("a").focus({ preventScroll: true }); });
})(document, window);
