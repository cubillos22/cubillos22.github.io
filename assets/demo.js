/* Demo abierta desde un enlace compartido (LinkedIn, WhatsApp, correo). Lo agrega tools/compartir.py en el <head> de cada visor.
   1. Idioma: sin ?lang en la dirección, usa el que el visitante eligió en el portafolio o el de su navegador,
      y escribe ?lang=en antes de que el visor lo lea. Así un cliente de EE. UU. no cae en una demo en español.
   2. Contacto: en su propia pestaña (no dentro del diálogo del portafolio) deja un botón para escribir.
   3. Marco (?marco=1): la demo corre dentro de la página del portafolio (assets/mesa.js). Se quitan título y logo, que ya
      están afuera; la rueda y el dedo siguen bajando la página, y con Ctrl o el pellizco se acerca la demo. */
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
  if (w.top !== w.self) {
    if (u.searchParams.get("marco") !== "1") return;
    var h = d.documentElement, dice = function (m) { try { w.parent.postMessage(m, w.location.origin); } catch (e) {} }; h.classList.add("marco");
    w.addEventListener("wheel", function (e) { if (!e.ctrlKey) e.stopImmediatePropagation(); }, { capture: true, passive: true });
    w.addEventListener("pointerdown", function () { dice("mesa:tocada"); }, { once: true, capture: true });
    w.addEventListener("load", function () {
      dice("mesa:lista");
      var p = d.getElementById("panel"), f = d.getElementById("fold"); if (p && f && !p.classList.contains("min") && (w.innerWidth < 760 || w.innerHeight < 500 || !donde && !p.querySelector("#muros"))) f.click();
      var g = d.getElementById("v3go"); if (g) { g.click(); if (w.innerWidth < 760) { var k = d.getElementById("v3fold"); if (k) k.click(); } }
    });
    return;
  }
  var en = q === "en";
  function poner() {
    var a = d.createElement("a"), s = d.createElement("span"), b = d.createElement("b");
    a.className = "demo-cta" + (donde ? " " + donde : ""); a.href = "../index.html" + (en ? "?lang=en" : "") + "#contacto";
    s.textContent = en ? "Got a similar idea?" : "¿Tienes una idea parecida?";
    b.textContent = en ? "Let's talk" : "Hablemos";
    a.append(s, b); d.body.appendChild(a);
    // en una página larga se recoge a mitad de camino para no tapar controles; vuelve arriba y al final
    var ver = function () { var y = w.scrollY, a1 = d.documentElement.scrollHeight, v = w.innerHeight; a.classList.toggle("va", a1 > v * 2.2 && y > 240 && y + v < a1 - 500); }; w.addEventListener("scroll", ver, { passive: true }); w.addEventListener("resize", ver); ver();
  }
  // en un teléfono (con las barras del navegador queda poco alto) la letra chica del laboratorio va en dos líneas; «Fuentes» la abre completa
  function recoge() {
    var l = d.getElementById("lim"), c = l && l.parentElement; if (!l || !c.classList.contains("abajo")) return;
    var m = w.matchMedia("(max-width:640px) and (max-height:720px),(max-height:480px) and (min-aspect-ratio:4/3)"), k = d.createElement("div"), b = d.createElement("button"), abierta = false, era = "", avisa = function () { var x = l.textContent + "|" + k.className; if (x === era) return; era = x; w.dispatchEvent(new Event("resize")); };   // solo si algo cambió: hay páginas que reescriben el texto al acomodarse
    k.className = "lim-c"; b.type = "button"; b.className = "lim-b"; b.setAttribute("aria-controls", "lim"); c.insertBefore(k, l); k.append(l, b);
    var ver = function () { k.classList.toggle("corta", m.matches && !abierta); b.hidden = !m.matches || !abierta && l.scrollHeight <= l.clientHeight + 3; k.classList.toggle("con", !b.hidden); b.textContent = abierta ? (en ? "Close" : "Cerrar") : en ? "Sources" : "Fuentes"; b.setAttribute("aria-expanded", abierta); };
    b.addEventListener("click", function () { abierta = !abierta; ver(); avisa(); }); m.addEventListener("change", function () { abierta = false; ver(); });
    new MutationObserver(function () { ver(); avisa(); }).observe(l, { childList: true, characterData: true, subtree: true }); ver(); avisa();
    if (d.fonts) d.fonts.ready.then(function () { ver(); avisa(); });
  }
  var listo = function () { poner(); recoge(); };
  d.readyState === "loading" ? d.addEventListener("DOMContentLoaded", listo) : listo();
})(document, window);
