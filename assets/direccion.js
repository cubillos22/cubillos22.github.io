/* La dirección pasa entre cuadra.html, suelo.html, riesgo.html, sombra.html y charcos.html sin escribirla otra vez.
   Va en sessionStorage: no sale en el enlace, no sale del navegador y se borra al usarla. */
(() => {
"use strict";
const $ = x => document.getElementById(x), en = new URLSearchParams(location.search).get("lang") === "en", f = $("f"), q = $("q"), s = $("s"), r = $("r"); if (!f || !q || !s || !r) return;
if (!document.documentElement.classList.contains("marco")) {
  const p = document.createElement("p"), a = document.createElement("a"); p.style.cssText = "margin-top:22px;font-size:19px;font-weight:700"; p.hidden = true; a.href = "cuadra.html" + (en ? "?lang=en" : ""); a.textContent = en ? "See this block in 3D, with its sun and four more answers" : "Ver esta cuadra en 3D, con su sol y otras cuatro respuestas"; p.append(a); r.after(p);
  a.onclick = () => { const t = s.querySelector("p"); try { sessionStorage.setItem("direccion", (t ? t.textContent : q.value).split(" · ")[0]); } catch (e) { } };
  new MutationObserver(() => { p.hidden = !r.childElementCount; }).observe(r, { childList: true });
}
let v = ""; try { v = sessionStorage.getItem("direccion") || ""; sessionStorage.removeItem("direccion"); } catch (e) { } if (v) { q.value = v.replace(/\u2060/g, "").replace(/\u00a0/g, " "); f.requestSubmit(); }
})();
