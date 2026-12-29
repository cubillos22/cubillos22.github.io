/* Seis casos como un biombo que se dobla (assets/biombo.css). Idea tomada de las galerías de páginas que se pliegan.
   Flechas a los lados y abajo, puntos, arrastre, teclado y rueda horizontal; un clic en una vecina la trae al frente; solo la del frente abre el caso.
   Respeta el filtro por entrada (nivel.js pone .is-out) y «menos movimiento» (html.calm). */
(function (d, w) {
  var box = d.querySelector("[data-biombo]"); if (!box) return;
  var grid = box.querySelector(".case-grid"), todas = [].slice.call(grid.querySelectorAll(".case")), pie = box.querySelector(".biombo-pie"),
      dots = box.querySelector(".biombo-dots"), num = box.querySelector(".biombo-n b"), tot = box.querySelector(".biombo-n span"), html = d.documentElement, lados = box.querySelectorAll(".biombo-l");
  var vis = [], act = 0, cw = 0, ang = 60, G = 12, arr = null, soltado = 0, firma = "";
  function en() { return (html.lang || "es").slice(0, 2) === "en"; }
  function medir() {
    vis = todas.filter(function (c) { return !c.classList.contains("is-out"); });
    var on = vis.length > 0; box.classList.toggle("is-on", on); pie.hidden = vis.length < 2; lados.forEach(function (b) { b.hidden = pie.hidden; });
    if (!on) {
      todas.forEach(function (c) { c.style.transform = c.style.transformOrigin = c.style.zIndex = ""; c.classList.remove("is-frente", "is-lejos"); c.querySelectorAll("a").forEach(function (a) { a.removeAttribute("tabindex"); }); });
      grid.style.height = ""; return;
    }
    var W = box.clientWidth, cel = W < 700; ang = cel ? 72 : 58;
    cw = Math.round(Math.min(cel ? W * .84 : W * .64, 900)); box.style.setProperty("--cw", cw + "px");
    var h = 0; vis.forEach(function (c) { h = Math.max(h, c.offsetHeight); }); grid.style.height = h + "px";
    act = Math.min(act, vis.length - 1); puntos();
    // al medir o filtrar, las tarjetas se ponen en su sitio de una vez: animarlas desde el centro las dejaba encimadas e ilegibles
    box.classList.add("is-quieto"); poner(0); void grid.offsetWidth; requestAnimationFrame(function () { box.classList.remove("is-quieto"); });
  }
  // con tres o más, el biombo da la vuelta: la primera también tiene vecina a la izquierda
  function vuelta(o) { var n = vis.length; return n < 3 ? o : ((o + n / 2) % n + n) % n - n / 2; }
  function puntos() {
    dots.replaceChildren(); tot.textContent = vis.length;
    vis.forEach(function (c, i) {
      var b = d.createElement("button"); b.type = "button";
      b.setAttribute("aria-label", (en() ? "Case " : "Caso ") + (i + 1) + ": " + ((c.querySelector("h3") || {}).textContent || "").trim());
      b.addEventListener("click", function () { ir(i); }); dots.appendChild(b);
    });
  }
  // o = posición respecto al frente (0 = frente). Las vecinas giran sobre el borde que toca a la del frente, como las hojas de un biombo.
  function poner(dx) {
    var k = cw * Math.cos(ang * Math.PI / 180), f = -dx / (cw + G);
    vis.forEach(function (c, i) {
      var o = vuelta(i - act + f), s = o < 0 ? -1 : 1, m = Math.abs(o), a = Math.min(m, 1);
      var x = s * ((cw + G) * a + Math.max(m - 1, 0) * k * .3);
      c.style.transformOrigin = (s < 0 ? "100%" : "0%") + " 50%";
      c.style.transform = "translateX(" + x.toFixed(1) + "px) rotateY(" + (s * ang * a).toFixed(2) + "deg)";
      c.style.zIndex = String(100 - Math.round(m * 10));
      var frente = Math.round(o) === 0; c.classList.toggle("is-frente", frente); c.classList.toggle("is-lejos", m > 1.55);
      c.querySelectorAll("a").forEach(function (l) { frente ? l.removeAttribute("tabindex") : l.setAttribute("tabindex", "-1"); });
    });
    num.textContent = act + 1; if (!dx) altura(); if (!dx) d.dispatchEvent(new Event("biombo:frente"));
    [].slice.call(dots.children).forEach(function (b, i) { b.setAttribute("aria-current", String(i === act)); });
  }
  // las flechas de los lados van a media altura de la imagen del frente
  function altura() {
    var e = vis[act] && vis[act].querySelector(".shot"); if (!e) return; var y = e.offsetHeight / 2;
    while (e && e !== box) { y += e.offsetTop; e = e.offsetParent; }
    box.style.setProperty("--fy", Math.round(y) + "px");
  }
  function ir(i) { if (!vis.length) return; act = (i + vis.length) % vis.length; poner(0); }
  [["ant", -1], ["sig", 1]].forEach(function (k) { box.querySelectorAll("[data-biombo-" + k[0] + "]").forEach(function (b) { b.addEventListener("click", function () { ir(act + k[1]); }); }); });
  grid.addEventListener("click", function (e) {
    if (!box.classList.contains("is-on")) return;
    if (Date.now() - soltado < 350) { e.preventDefault(); e.stopPropagation(); return; }      // venía de arrastrar
    var c = e.target.closest(".case"); if (!c || c.classList.contains("is-frente")) return;
    e.preventDefault(); e.stopPropagation(); ir(vis.indexOf(c));                               // una vecina no abre: se trae al frente
  }, true);
  grid.addEventListener("dragstart", function (e) { if (box.classList.contains("is-on")) e.preventDefault(); });   // si no, el navegador arrastra la imagen y cancela el gesto
  grid.addEventListener("pointerdown", function (e) { if (box.classList.contains("is-on") && e.button < 1) arr = { x: e.clientX, y: e.clientY, dx: 0, mov: false }; });
  w.addEventListener("pointermove", function (e) {
    if (!arr) return; arr.dx = e.clientX - arr.x;
    if (!arr.mov && Math.abs(arr.dx) > 8 && Math.abs(arr.dx) > Math.abs(e.clientY - arr.y)) { arr.mov = true; box.classList.add("is-arrastre"); }
    if (arr.mov) poner(vis.length < 3 ? Math.max(-(vis.length - 1 - act), Math.min(act, arr.dx / (cw + G))) * (cw + G) : arr.dx);
  });
  function soltar() {
    if (!arr) return; var a = arr; arr = null; box.classList.remove("is-arrastre");
    if (!a.mov) return; soltado = Date.now();
    var n = Math.round(-a.dx / (cw + G)); if (!n && Math.abs(a.dx) > 45) n = a.dx < 0 ? 1 : -1;
    if (vis.length < 3) act = Math.max(0, Math.min(vis.length - 1, act + n)); else act = ((act + n) % vis.length + vis.length) % vis.length; poner(0);
  }
  w.addEventListener("pointerup", soltar); w.addEventListener("pointercancel", soltar);
  var ultima = 0;
  grid.addEventListener("wheel", function (e) {
    if (!box.classList.contains("is-on") || Math.abs(e.deltaX) < Math.abs(e.deltaY) || Math.abs(e.deltaX) < 12) return;
    e.preventDefault(); var t = Date.now(); if (t - ultima < 450) return; ultima = t; ir(act + (e.deltaX > 0 ? 1 : -1));
  }, { passive: false });
  box.addEventListener("keydown", function (e) {
    if (!box.classList.contains("is-on") || e.target.closest(".cv-e")) return;                      // dentro de una pieza las flechas mueven la pieza
    if (e.key === "ArrowRight") { e.preventDefault(); ir(act + 1); } else if (e.key === "ArrowLeft") { e.preventDefault(); ir(act - 1); }
  });
  // el filtro de casos (nivel.js) cambia .is-out: solo eso rehace el biombo
  new MutationObserver(function () {
    var f = todas.map(function (c) { return c.classList.contains("is-out") ? 0 : 1; }).join("");
    if (f !== firma) { firma = f; act = 0; medir(); }
  }).observe(grid, { subtree: true, attributes: true, attributeFilter: ["class"] });
  firma = todas.map(function (c) { return c.classList.contains("is-out") ? 0 : 1; }).join("");
  var rz; w.addEventListener("resize", function () { clearTimeout(rz); rz = setTimeout(medir, 150); });
  w.addEventListener("beforeprint", function () { box.classList.remove("is-on"); grid.style.height = ""; todas.forEach(function (c) { c.style.transform = ""; }); });
  w.addEventListener("afterprint", medir);
  d.addEventListener("estudio:lang", function () { puntos(); poner(0); });
  w.addEventListener("load", medir); medir();
})(document, window);
/* las piezas que se tocan (assets/piezas.js) no pesan al abrir la página: se piden cuando su sección está a una pantalla de distancia */
(function (d, w) {
  var v = (d.currentScript || {}).src || "", q = d.querySelectorAll("[data-caso],[data-obra]"); if (!q.length || !w.IntersectionObserver || !w.fetch || !w.ResizeObserver) return;
  var o = new IntersectionObserver(function (es) { if (!es.some(function (e) { return e.isIntersecting; })) return; o.disconnect(); var s = d.createElement("script"); s.src = "assets/piezas.js" + (v.match(/\?.*$/) || [""])[0]; d.body.appendChild(s); }, { rootMargin: "110% 0px" });
  [].forEach.call(q, function (e) { o.observe(e); });
})(document, window);
