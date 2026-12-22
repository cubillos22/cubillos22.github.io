/* Mapas de tu lugar: idioma, volcán que gira, galería y mensaje. Nada se envía solo: el mensaje sale por WhatsApp cuando la persona lo decide. */
(function () {
  "use strict";
  var d = document, html = d.documentElement, $ = function (s, e) { return (e || d).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || d).querySelectorAll(s)); };
  var lee = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, EN = function () { return html.dataset.lang === "en"; }, T = function (a, b) { return EN() ? b : a; };

  /* ---------- idioma: el mismo que se eligió en el portafolio ---------- */
  function idioma(l, guarda) {
    l = l === "en" ? "en" : "es"; html.lang = l; html.dataset.lang = l;
    $$("[data-label-en]").forEach(function (e) { if (!e.dataset.labelEs) e.dataset.labelEs = e.getAttribute("aria-label"); e.setAttribute("aria-label", l === "en" ? e.dataset.labelEn : e.dataset.labelEs); });
    $$("[data-alt-en]").forEach(function (e) { if (!e.dataset.altEs) e.dataset.altEs = e.alt; e.alt = l === "en" ? e.dataset.altEn : e.dataset.altEs; });
    $$("[data-ph-en]").forEach(function (e) { if (!e.dataset.phEs) e.dataset.phEs = e.placeholder; e.placeholder = l === "en" ? e.dataset.phEn : e.dataset.phEs; });
    $$("[data-casa]").forEach(function (e) { e.href = l === "en" ? "./?lang=en" : "./"; });
    d.title = l === "en" ? "Maps of your place · Miguel Cubillos" : "Mapas de tu lugar · Miguel Cubillos";
    if (guarda) { try { localStorage.setItem("lang", l); } catch (e) {} var u = new URL(location.href); l === "en" ? u.searchParams.set("lang", "en") : u.searchParams.delete("lang"); history.replaceState(null, "", u); }
    d.dispatchEvent(new Event("mapas:lang")); if (listo) { mensaje(); if (hoja.open) muestra(cual); }
  }

  /* ---------- volcán: 36 vistas del mismo render ---------- */
  var g = $("[data-giro]"), gi = $("img", g), N = 36, v = [], paso = 0, pedidas = false, anim = 0;
  function pide() { if (pedidas) return; pedidas = true; for (var i = 0; i < N; i++) { v[i] = new Image(); v[i].src = "assets/mapas/giro/" + (i < 10 ? "0" : "") + i + ".webp"; } }
  function pon(k) { paso = ((k % N) + N) % N; var i = Math.round(paso) % N; if (v[i] && v[i].complete && v[i].naturalWidth) gi.src = v[i].src; g.setAttribute("aria-valuenow", String(i * 10)); g.setAttribute("aria-valuetext", i * 10 + "°"); }
  var x0 = null, p0 = 0;
  g.addEventListener("pointerenter", pide); g.addEventListener("focus", pide);
  g.addEventListener("pointerdown", function (e) { if (e.button) return; pide(); cancelAnimationFrame(anim); x0 = e.clientX; p0 = paso; g.classList.add("ya"); try { g.setPointerCapture(e.pointerId); } catch (x) {} });
  g.addEventListener("pointermove", function (e) { if (x0 !== null) pon(p0 + (e.clientX - x0) / g.clientWidth * N * 1.1); });
  ["pointerup", "pointercancel"].forEach(function (n) { g.addEventListener(n, function () { x0 = null; }); });
  g.addEventListener("keydown", function (e) { var k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 9, PageDown: -9 }[e.key]; if (!k) return; e.preventDefault(); cancelAnimationFrame(anim); g.classList.add("ya"); pon(Math.round(paso) + k); });
  var quieto = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
  function entra() {                                       // un cuarto de vuelta al abrir, para que se note que gira
    pide(); if (quieto) return; Promise.all(v.map(function (x) { return x.decode ? x.decode().catch(function () {}) : 0; })).then(function () {
      if (x0 !== null || g.classList.contains("ya")) return; var t0 = 0;
      (function f(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / 2600), e = 1 - Math.pow(1 - k, 3); pon(-9 + 9 * e); if (k < 1 && !g.classList.contains("ya")) anim = requestAnimationFrame(f); })(performance.now());
    });
  }
  if (d.readyState === "complete") setTimeout(entra, 200); else addEventListener("load", function () { setTimeout(entra, 200); }, { once: true });

  /* ---------- galería ---------- */
  var muro = $(".muro"), obras = $$(".obra"), hoja = $(".hoja"), cual = 0, vuelve = null;
  $$("[data-f]").forEach(function (b) { b.addEventListener("click", function () { $$("[data-f]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); obras.forEach(function (o) { o.hidden = !!b.dataset.f && !o.classList.contains("o-" + b.dataset.f); }); muro.className = "muro" + (b.dataset.f ? " solo-" + b.dataset.f : ""); }); });
  function visibles() { return obras.filter(function (o) { return !o.hidden; }); }
  function muestra(i) {
    var l = visibles(); cual = (i + l.length) % l.length; var o = l[cual], im = $("img", o), G = $(".h-img img", hoja), c = $(".h-tx>div", hoja);
    $(".h-img", hoja).className = "h-img " + (o.classList.contains("o-lam") ? "lam" : "p3d"); G.src = im.dataset.g; G.alt = im.alt; c.textContent = ""; c.appendChild($("template", o).content.cloneNode(true));
  }
  obras.forEach(function (o) { $("button", o).addEventListener("click", function () { vuelve = this; muestra(visibles().indexOf(o)); hoja.showModal(); }); });
  $("[data-ant]").addEventListener("click", function () { muestra(cual - 1); }); $("[data-sig]").addEventListener("click", function () { muestra(cual + 1); });
  $(".cierra").addEventListener("click", function () { hoja.close(); });
  hoja.addEventListener("keydown", function (e) { if (e.key === "ArrowLeft") muestra(cual - 1); if (e.key === "ArrowRight") muestra(cual + 1); });
  hoja.addEventListener("close", function () { if (vuelve) vuelve.focus({ preventScroll: true }); });
  $("[data-quiero]").addEventListener("click", function () {
    var o = visibles()[cual]; ref = [$("template", o).content.querySelector("h2 [lang=es]").textContent, $("template", o).content.querySelector("h2 [lang=en]").textContent]; elige("forma", o.classList.contains("o-lam") ? 0 : 1); vuelve = null; hoja.close(); mensaje();
    $("#pide").scrollIntoView({ behavior: quieto ? "auto" : "smooth" }); setTimeout(function () { campo.focus({ preventScroll: true }); }, quieto ? 0 : 700);
  });

  /* ---------- mensaje ---------- */
  var campo = $("[name=lugar]"), wa = $(".wa"), sale = $(".msj-t"), ref = null, idea = null, suya = null, sel = {};
  function elige(n, i) { $$('[data-pil="' + n + '"] button').forEach(function (b, k) { var on = k === i; b.setAttribute("aria-pressed", String(on)); if (on) sel[n] = b; }); if (i < 0) sel[n] = null; }
  $$("[data-pil]").forEach(function (p) { $$("button", p).forEach(function (b, i) { b.addEventListener("click", function () { elige(p.dataset.pil, b.getAttribute("aria-pressed") === "true" ? -1 : i); mensaje(); }); }); });
  $$("[data-idea]").forEach(function (b) { b.setAttribute("aria-pressed", "false"); b.addEventListener("click", function () { var on = b.getAttribute("aria-pressed") !== "true"; $$("[data-idea]").forEach(function (x) { x.setAttribute("aria-pressed", "false"); }); b.setAttribute("aria-pressed", String(on)); idea = on ? b : null; mensaje(); if (on) campo.focus({ preventScroll: true }); }); });
  function texto() {
    var L = EN() ? "en" : "es", s = [T("Hola Miguel, vi tus mapas y tengo una idea.", "Hi Miguel, I saw your maps and I have an idea.")], q = campo.value.trim();
    if (idea) s.push(T("Idea: ", "Idea: ") + idea.dataset[L] + "."); if (q) s.push(T("Lugar: ", "Place: ") + q.replace(/[.\s]+$/, "") + ".");
    if (sel.forma) s.push(T("Lo imagino como ", "I picture ") + sel.forma.dataset[L] + "."); if (sel.para) s.push(T("Es para ", "It is for ") + sel.para.dataset[L] + "."); if (ref) s.push(T("Me gustó el de ", "I liked the one of ") + ref[EN() ? 1 : 0] + ".");
    if (suya) s.push(T("Lo armé en tu página: ", "I made it on your page: ") + (suya.t ? "«" + suya.t + "», " : "") + suya[L] + ". " + suya.u());
    return s.join(" ");
  }
  function mensaje() { var x = texto(); sale.textContent = x; wa.href = "https://wa.me/" + wa.dataset.n.split("").reverse().join("") + "?text=" + encodeURIComponent(x); }
  campo.addEventListener("input", mensaje); $(".ped").addEventListener("submit", function (e) { e.preventDefault(); });
  var cop = $("[data-copia]"), reloj = 0;
  cop.addEventListener("click", function () { var ok = function () { var a = $$("span", cop), b = ["Copiado", "Copied"]; clearTimeout(reloj); a.forEach(function (s, i) { if (!s.dataset.t) s.dataset.t = s.textContent; s.textContent = b[i]; }); reloj = setTimeout(function () { a.forEach(function (s) { s.textContent = s.dataset.t; }); }, 1800); };
    if (navigator.clipboard) navigator.clipboard.writeText(texto()).then(ok, function () {}); });

  window.Mapas = { idea: function (k) { var b = $$("[data-idea]").filter(function (x) { return x.dataset.es === k; })[0]; $$("[data-idea]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); idea = b || null; }, pide: function (o) {   // lo llaman «Escríbeme por este mapa» de arma.js y de pared.js
    suya = o; ref = null; if (!campo.value.trim() || campo.dataset.suyo) { campo.value = o.t; campo.dataset.suyo = "1"; } if (!sel.forma) elige("forma", 0); mensaje(); $("#pide").scrollIntoView({ behavior: quieto ? "auto" : "smooth" });
  } };
  campo.addEventListener("input", function () { delete campo.dataset.suyo; });
  var listo = true, q = new URLSearchParams(location.search).get("lang"), nav = (navigator.languages || [navigator.language || "es"])[0] || "es";
  $(".len").addEventListener("click", function () { idioma(EN() ? "es" : "en", true); });
  idioma(q || lee("lang") || (/^es/i.test(nav) ? "es" : "en")); mensaje();
})();
