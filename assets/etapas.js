/* Inmobiliarias: cambia la vista fija según la etapa que se está leyendo (assets/etapas.css). */
(function (d) {
  var box = d.querySelector("[data-etapas]"); if (!box || !("IntersectionObserver" in window)) return;
  var cards = [].slice.call(box.querySelectorAll(".etapa")), vis = [].slice.call(box.querySelectorAll(".etapas-vista [data-etapa]")), on = -1;
  function poner(n) {
    if (n === on) return; on = n;
    cards.concat(vis).forEach(function (e) { var k = +e.getAttribute("data-etapa"); e.classList.toggle("is-on", k === n); e.classList.toggle("is-past", k < n); });
  }
  var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) poner(+e.target.getAttribute("data-etapa")); }); }, { rootMargin: "-42% 0px -42% 0px" });
  cards.forEach(function (c) { io.observe(c); }); poner(1);
})(document);
