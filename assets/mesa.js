/* La mesa: una demo de verdad corre dentro de la página, sin hoja aparte (assets/mesa.css, y ?marco=1 en assets/demo.js).
   [data-mesa] = escenario con su lista; [data-marco] = una foto suelta que se vuelve demo al tocarla (casos).
   Solo hay una demo viva a la vez: al salir de la pantalla, o al abrir otra, vuelve la foto y se libera la tarjeta gráfica. */
(function (d, w) {
  var html = d.documentElement;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  if (!w.Vivo || !("IntersectionObserver" in w)) return;
  var viva = null;
  function en() { return html.dataset.lang === "en"; }
  function cel() { return w.innerWidth <= 760 || matchMedia("(pointer: coarse)").matches; }
  function calma() { return html.classList.contains("calm"); }

  function dir(a) {
    var p = (a.getAttribute("href") || a.dataset.marco).split("#");
    var ancla = p[1] && p[1] !== "nube3d" ? "#" + p[1] : "";   // un ancla con scroll movería también esta página; en el marco, energía solo trae la nube
    return p[0] + (p[0].indexOf("?") < 0 ? "?" : "&") + "marco=1&lang=" + (en() ? "en" : "es") + ancla;
  }
  function apaga() {
    if (!viva) return;
    var v = viva; viva = null; clearTimeout(v.t); v.c.classList.remove("is-viva", "is-carga"); v.c.removeChild(v.f);
  }
  function lista() {
    if (!viva) return;
    clearTimeout(viva.t); viva.c.classList.add("is-viva"); viva.c.classList.remove("is-carga");
  }
  function prende(caja, a, foco) {
    apaga();
    var f = d.createElement("iframe"); f.className = "mesa-f"; f.title = (en() && a.dataset.titleEn) || a.dataset.title || ""; f.allow = "fullscreen"; f.src = dir(a);
    viva = { c: caja, f: f, a: a, t: setTimeout(lista, 9000) };
    caja.classList.add("is-carga"); caja.appendChild(f); if (foco) f.focus({ preventScroll: true });
  }
  w.addEventListener("message", function (e) {
    if (e.origin !== location.origin || !viva || e.source !== viva.f.contentWindow) return;
    if (e.data === "mesa:lista") setTimeout(lista, 250);
    if (e.data === "vivo:cerrar") { var b = $(".mesa-ya", viva.c); apaga(); if (b) b.focus({ preventScroll: true }); }
  });
  function lejos(caja) {
    new IntersectionObserver(function (es) { if (!es[es.length - 1].isIntersecting && viva && viva.c === caja) apaga(); }, { rootMargin: "25% 0px" }).observe(caja);
  }
  // la hoja a pantalla completa usa su propia copia: la de la página se apaga
  new MutationObserver(function () { if (html.classList.contains("live-open")) apaga(); }).observe(html, { attributes: true, attributeFilter: ["class"] });
  d.addEventListener("estudio:lang", function () { if (viva) prende(viva.c, viva.a); });

  $$("[data-mesa]").forEach(function (m) {
    var P = $(".mesa-p", m), img = $("img", P), ya = $(".mesa-ya", P), li = $$(".mesa-l li", m), A = li.map(function (l) { return $("a", l); }), act = 0, solo = false;
    var tit = $("[data-mesa-t]", m), des = $("[data-mesa-d]", m), num = $("[data-mesa-n]", m), pasos = $$(".mesa-c > *", m), flt = $$("[data-mesa-f]", m), grande = $("[data-mesa-g]", m);
    function vis() { return li.map(function (l, i) { return i; }).filter(function (i) { return !li[i].hidden; }); }
    function centra(i) {
      var L = li[i].parentNode, r = li[i].getBoundingClientRect(), q = L.getBoundingClientRect();
      if (L.scrollHeight > L.clientHeight + 4) L.scrollTop += r.top - q.top - (q.height - r.height) / 2;
      else if (L.scrollWidth > L.clientWidth + 4) L.scrollLeft += r.left - q.left - (q.width - r.width) / 2;
    }
    function pinta(i) {
      act = i;
      var a = A[i], foto = $("img", a), mb = +((cel() && a.dataset.mbm) || a.dataset.mb);
      if (a.dataset.foto) img.src = a.dataset.foto; else if (foto) img.src = foto.currentSrc || foto.src;
      A.forEach(function (x, k) { x.setAttribute("aria-current", String(k === i)); }); centra(i);
      if (tit) { tit.innerHTML = $("b", a).innerHTML; des.innerHTML = $("small", a).innerHTML; }
      if (num) num.textContent = (vis().indexOf(i) + 1) + " / " + vis().length;
      pasos.forEach(function (x, k) { x.hidden = k !== i; });
      $("small", ya).textContent = String(mb < 2 ? mb.toFixed(1) : Math.round(mb)).replace(".", en() ? "." : ",") + " MB";
    }
    function elige(i, corre, foco) {
      solo = true; pinta(i);
      if (!corre) { apaga(); return; }
      prende(P, A[i], foco);
      var r = P.getBoundingClientRect();
      if (r.top < 60 || r.bottom > w.innerHeight) P.scrollIntoView({ block: r.height > w.innerHeight * .8 ? "start" : "center", behavior: calma() ? "auto" : "smooth" });
    }
    m.addEventListener("click", function (e) {
      var a = e.target.closest(".mesa-l a");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button) return;
      e.preventDefault(); e.stopImmediatePropagation(); elige(A.indexOf(a), true);
    }, true);
    ya.addEventListener("click", function () { solo = true; prende(P, A[act], true); });
    $$("[data-mesa-m]", m).forEach(function (b) {
      b.addEventListener("click", function () { var v = vis(), k = v.indexOf(act); elige(v[(k + Number(b.dataset.mesaM) + v.length) % v.length], !cel() || !!(viva && viva.c === P)); });
    });
    if (grande) grande.addEventListener("click", function () { w.Vivo.abrir(A[act]); });
    flt.forEach(function (b) {
      b.addEventListener("click", function () {
        flt.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
        li.forEach(function (l) { l.hidden = b.dataset.mesaF !== "todas" && l.dataset.g !== b.dataset.mesaF; });
        if (li[act].hidden) elige(vis()[0], false); else pinta(act);
      });
    });
    // en computador, la demo que está puesta arranca sola si es liviana y el escenario ya se ve
    var t = 0;
    new IntersectionObserver(function (es) {
      clearTimeout(t); var c = navigator.connection;
      if (es[es.length - 1].intersectionRatio < .6 || solo || cel() || calma() || (c && c.saveData) || Number(A[act].dataset.mb) > 2) return;
      t = setTimeout(function () { if (!solo && !viva && !html.classList.contains("live-open")) prende(P, A[act]); }, 700);
    }, { threshold: [0, .3, .61, .9] }).observe(P);
    lejos(P); m.classList.add("is-on"); pinta(0);
    d.addEventListener("estudio:lang", function () { pinta(act); });
  });

  $$("[data-marco]").forEach(function (c) {
    var b = d.createElement("button"); b.type = "button"; b.className = "mesa-ya"; b.innerHTML = '<b><span lang="es">Usarla aquí</span><span lang="en">Use it here</span></b>';
    c.appendChild(b); c.classList.add("mesa-p"); lejos(c);
    b.addEventListener("click", function (e) { e.preventDefault(); e.stopPropagation(); prende(c, c, true); });
  });
  w.Mesa = { apaga: apaga, prende: prende, viva: function () { return viva; } };
})(document, window);
