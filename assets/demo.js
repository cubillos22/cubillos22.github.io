/* Demo abierta desde un enlace compartido (LinkedIn, WhatsApp, correo). Lo agrega tools/compartir.py en el <head> de cada visor.
   1. Idioma: sin ?lang en la dirección, usa el que el visitante eligió en el portafolio o el de su navegador,
      y escribe ?lang=en antes de que el visor lo lea. Así un cliente de EE. UU. no cae en una demo en español.
   2. Contacto: en su propia pestaña (no dentro del diálogo del portafolio) deja un botón para escribir. */
(function (d, w) {
  var u, q, donde = (d.currentScript && d.currentScript.getAttribute("data-cta")) || "";
  try { u = new URL(w.location.href); q = u.searchParams.get("lang"); } catch (e) { return; }
  if (!q) {
    var guardado = null; try { guardado = localStorage.getItem("lang"); } catch (e) {}
    var nav = (navigator.languages || [navigator.language || "es"])[0] || "es";
    if ((guardado || (/^es/i.test(nav) ? "es" : "en")) === "en") {
      u.searchParams.set("lang", "en"); q = "en";
      try { history.replaceState(history.state, "", u.href); } catch (e) {}
    }
  }
  if (w.top !== w.self) return;
  var en = q === "en";
  function poner() {
    var a = d.createElement("a"), s = d.createElement("span"), b = d.createElement("b");
    a.className = "demo-cta" + (donde ? " " + donde : ""); a.href = "../index.html" + (en ? "?lang=en" : "") + "#contacto";
    s.textContent = en ? "Want this with your data?" : "¿La quieres con tus datos?";
    b.textContent = en ? "Let's talk" : "Hablemos";
    a.append(s, b); d.body.appendChild(a);
    // en una página larga se recoge a mitad de camino para no tapar controles; vuelve arriba y al final
    var ver = function () { var y = w.scrollY, a1 = d.documentElement.scrollHeight, v = w.innerHeight; a.classList.toggle("va", a1 > v * 2.2 && y > 240 && y + v < a1 - 500); }; w.addEventListener("scroll", ver, { passive: true }); w.addEventListener("resize", ver); ver();
  }
  d.readyState === "loading" ? d.addEventListener("DOMContentLoaded", poner) : poner();
})(document, window);
