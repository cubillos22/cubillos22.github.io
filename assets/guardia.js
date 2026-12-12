/* Guardia contra marcos ajenos (clickjacking y copias "incrustadas").
   GitHub Pages no deja enviar X-Frame-Options ni frame-ancestors, así que se hace aquí:
   - en su propia pestaña, o dentro de un marco de cubillos22.github.io (los visores en vivo), todo sigue igual;
   - dentro de un marco de otro sitio, intenta salir del marco y, si el navegador no lo deja,
     esconde la página y deja solo un enlace al original.
   Se carga sin defer en el <head>, antes de pintar. */
(function (d, w) {
  var h = d.documentElement, propio = w.top === w.self;
  if (!propio) { try { propio = w.top.location.origin === w.location.origin; } catch (e) { propio = false; } }
  if (propio) { h.classList.add("en-casa"); return; }
  h.classList.add("ajena");
  try { w.top.location.replace(w.location.href); } catch (e) {}
  d.addEventListener("DOMContentLoaded", function () {
    var en = (h.lang || "es").slice(0, 2) === "en";
    var box = d.createElement("div"); box.className = "guardia"; box.setAttribute("role", "alert");
    var p = d.createElement("p");
    p.textContent = en ? "This page was embedded in another site without permission. Open the original:"
                       : "Esta página quedó incrustada en otro sitio sin permiso. Abre el original:";
    var a = d.createElement("a"); a.href = w.location.href; a.target = "_top"; a.rel = "noopener";
    a.textContent = "cubillos22.github.io";
    box.append(p, a); d.body.appendChild(box);
  });
})(document, window);
