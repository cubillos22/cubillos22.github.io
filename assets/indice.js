/* Archivo como índice de hojas: 12 temas y las piezas del tema elegido, todas con foto grande y título (la que está bajo
   el cursor crece y las demás le hacen campo). Cada pieza abre su hoja a pantalla completa, con su demo viva, su video o su
   imagen para acercar. Los textos salen de las fichas de .area-acc; un enlace #pieza de cualquier parte del sitio abre su hoja. */
(function (d, w) {
  var html = d.documentElement, raiz = d.querySelector("[data-idx]"); if (!raiz || typeof HTMLDialogElement !== "function") return;
  function $(s, r) { return (r || d).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || d).querySelectorAll(s)); }
  function en() { return html.dataset.lang === "en"; }
  function T(a, b) { return en() ? b : a; }
  function calma() { return html.classList.contains("calm"); }
  var grid = $(".idx-g", raiz), panel = $(".idx-p", raiz), lista = $(".idx-f", raiz), hojas = $$(".hj", grid), chips = $$(".idx-f button", raiz), dice = $$(".idx-d p", raiz), area = chips[0].dataset.a, foco = null, sitio = [1, 1, []];
  var ancho = matchMedia("(min-width:1000px)"), lupa = matchMedia("(hover:hover) and (pointer:fine) and (min-width:1000px)");
  function vis() { return hojas.filter(function (h) { return h.dataset.a === area; }); }

  /* ---------- reparto: las piezas del tema llenan siempre el recuadro completo ---------- */
  var REJA = { 1: [1, 1], 2: [2, 1], 3: [3, 1], 4: [2, 2], 5: [3, 2], 6: [3, 2], 7: [4, 2], 8: [4, 2], 9: [3, 3] };
  var todas = false, mas = d.createElement("button"); mas.type = "button"; mas.className = "idx-m"; panel.appendChild(mas);   // en teléfono, un tema largo empieza con cuatro piezas para no enterrar los demás
  mas.addEventListener("click", function () { todas = true; reparte(); vis()[4].focus({ preventScroll: true }); });
  function rotula() { mas.textContent = T("Ver las " + vis().length + " piezas", "See all " + vis().length + " pieces"); }
  function reparte() {
    var v = vis(), corta = !ancho.matches && !todas && v.length > 6; mas.hidden = !corta; rotula(); if (corta) v = v.slice(0, 4);
    var n = v.length, r = ancho.matches ? REJA[n] || [4, Math.ceil(n / 4)] : [n === 1 ? 1 : 2, Math.ceil(n / 2)], c = r[0], sobra = c * r[1] - n, k = 0, p = [];
    hojas.forEach(function (h) { h.hidden = v.indexOf(h) < 0; h.style.gridColumn = ""; h.classList.remove("is-ancha"); });
    v.forEach(function (h, i) { var an = i ? 1 : 1 + sobra; p.push([k % c, Math.floor(k / c), an]); k += an; if (an > 1) { h.style.gridColumn = "span " + an; h.classList.add("is-ancha"); } });
    sitio = [c, r[1], p]; grid.style.setProperty("--c", c); grid.style.setProperty("--f", r[1]); grid.dataset.f = r[1]; grid.dataset.n = n; mira(null);
  }
  /* lupa: la pieza bajo el cursor crece y las demás le hacen campo */
  function pista(n, i, an, k) { var a = []; for (var j = 0; j < n; j++) a.push(j >= i && j < i + an ? k + "fr" : "1fr"); return a.join(" "); }
  function mira(h) {
    foco = h; hojas.forEach(function (x) { x.classList.toggle("is-lupa", !!h && x === h); });
    var q = h && lupa.matches && sitio[2][vis().indexOf(h)]; if (!q) { grid.style.gridTemplateColumns = grid.style.gridTemplateRows = ""; return; }
    grid.style.gridTemplateColumns = pista(sitio[0], q[0], q[2], 1.45); grid.style.gridTemplateRows = pista(sitio[1], q[1], 1, 1.3);
  }
  grid.addEventListener("pointerover", function (e) { var h = e.target.closest(".hj"); if (h && e.pointerType !== "touch" && h !== foco) mira(h); });
  grid.addEventListener("pointerleave", function () { mira(null); });
  grid.addEventListener("focusin", function (e) { var h = e.target.closest(".hj"); if (h && h.matches(":focus-visible")) mira(h); });

  /* un solo alto en el tabulador; las flechas recorren las piezas del tema */
  function vara(h) { hojas.forEach(function (x) { x.tabIndex = x === h ? 0 : -1; }); }
  grid.addEventListener("keydown", function (e) {
    var h = e.target.closest(".hj"), v = vis(), c = sitio[0], m = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: c, ArrowUp: -c }[e.key], i = v.indexOf(h);
    if (e.key === "Home") m = -i; else if (e.key === "End") m = v.length - 1 - i; if (m === undefined || i < 0) return;
    e.preventDefault(); var n = v[Math.max(0, Math.min(v.length - 1, i + m))]; vara(n); n.focus();
  });

  /* ---------- temas: al lado en pantalla ancha; en teléfono y tableta el panel se abre debajo del tema tocado ---------- */
  function lugar(b) { if (ancho.matches) { if (panel.parentNode !== raiz) raiz.appendChild(panel); } else if (b.nextSibling !== panel) b.after(panel); }
  function filtra(a, quieta) {
    var b = chips.find(function (x) { return x.dataset.a === a; }), antes = b.getBoundingClientRect().top; if (a !== area) todas = false; area = a; panel.hidden = false;
    chips.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); dice.forEach(function (p) { p.hidden = p.dataset.a !== a; });
    lugar(b); reparte(); vara(vis()[0]); if (!ancho.matches && !quieta) w.scrollBy({ top: b.getBoundingClientRect().top - antes, behavior: "instant" });
    if (!quieta && !calma() && grid.animate) vis().forEach(function (h, i) { h.animate([{ opacity: 0, transform: "translateY(10px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: i * 28, easing: "cubic-bezier(.23,1,.32,1)", fill: "backwards" }); });
  }
  chips.forEach(function (b) { b.addEventListener("click", function () {
    if (!ancho.matches && b.getAttribute("aria-pressed") === "true" && !panel.hidden) { panel.hidden = true; b.setAttribute("aria-pressed", "false"); return; }
    filtra(b.dataset.a);
  }); });
  ancho.addEventListener("change", function () { filtra(area, true); });

  /* ---------- la hoja ---------- */
  var X = function (p) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + p + '"/></svg>'; };
  var dlg = d.createElement("dialog"); dlg.className = "hoja"; dlg.setAttribute("aria-labelledby", "hoja-t");
  dlg.innerHTML = '<header><p class="ho-n"><b></b><span></span></p><div class="ho-m"><button type="button" data-ho="-1">' + X("M15 5l-7 7 7 7") + '</button><span></span><button type="button" data-ho="1">' + X("M9 5l7 7-7 7") + '</button></div><button type="button" class="ho-x" autofocus></button></header><div class="ho-c"><div class="ho-v"></div><div class="ho-f"><h2 id="hoja-t"></h2><div class="ho-b"></div><p class="ho-p"><a class="btn ho-w" target="_blank" rel="noopener"></a></p></div></div>';
  d.body.appendChild(dlg);
  var V = $(".ho-v", dlg), B = $(".ho-b", dlg), act = null, propia = false, titulo = d.title;
  function txt(n) { if (!n) return ""; var s = n.querySelector('[lang="' + (en() ? "en" : "es") + '"]'); return (s || n).textContent.trim(); }
  function boton(cls, es, ing, mas) { var b = d.createElement("button"); b.type = "button"; b.className = cls; b.innerHTML = "<b></b>"; b.firstChild.textContent = T(es, ing); if (mas) { var s = d.createElement("small"); s.textContent = mas; b.appendChild(s); } return b; }
  function escena(h, art) {
    if (w.Mesa) w.Mesa.apaga(); V.replaceChildren(); V.className = "ho-v";
    var fr = $(".frame", art), vid = fr && $("video", fr), im = fr && $("img", fr), A = $$("a.live", art), mia = A.find(function (a) { return /^vivo\//.test(a.getAttribute("href")); }), app = !mia && A.find(function (a) { return /^https:/.test(a.getAttribute("href")); });
    var src = h.dataset.foto || (im && im.getAttribute("src")) || (vid && (vid.dataset.poster || vid.getAttribute("poster")));
    if (!src) { V.classList.add("ho-letra"); var p = d.createElement("p"); p.textContent = txt($(".hj-c", h)); V.appendChild(p); return; }
    if (vid && !mia) {
      var v = d.createElement("video"), s = $("source", vid); Object.assign(v, { src: (s && s.getAttribute("src")) || vid.getAttribute("src"), poster: src, controls: true, muted: true, loop: true, playsInline: true, autoplay: !calma() }); v.setAttribute("aria-label", vid.getAttribute("aria-label") || ""); V.appendChild(v);
      if (app) { var o = boton("mesa-ya", "Abrir la app", "Open the app"); o.addEventListener("click", function () { w.Vivo.abrir(app); }); V.appendChild(o); V.classList.add("ho-video"); }
      return;
    }
    var i = d.createElement("img"); i.src = src; i.alt = (im && im.alt) || ""; i.decoding = "async"; V.appendChild(i);
    if (mia && w.Mesa) {
      var mb = Number((w.innerWidth <= 760 && h.dataset.mbm) || h.dataset.mb || 0), b = boton("mesa-ya", "Usarla aquí", "Use it here", mb ? String(mb < 2 ? mb.toFixed(1) : Math.round(mb)).replace(".", en() ? "." : ",") + " MB" : "");
      V.classList.add("mesa-p"); V.appendChild(b); b.addEventListener("click", function () { w.Mesa.prende(V, mia, true); });
      if (mb && mb <= 2 && !calma() && matchMedia("(pointer:fine)").matches) setTimeout(function () { if (dlg.open && act === h && !w.Mesa.viva()) w.Mesa.prende(V, mia); }, 650);
    } else if (app) { var c = boton("mesa-ya", "Abrir la app", "Open the app"); c.addEventListener("click", function () { w.Vivo.abrir(app); }); V.appendChild(c); }
    else {   // solo imagen: se acerca donde está el cursor o el dedo
      V.classList.add("ho-foto"); var pon = function (e) { var r = i.getBoundingClientRect(); if (!V.classList.contains("is-cerca")) { i.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + "% " + ((e.clientY - r.top) / r.height * 100) + "%"; } };
      var l = boton("ho-lupa", "Acercar", "Zoom in"); V.appendChild(l);
      var alterna = function (e) { if (e.detail) pon(e); V.classList.toggle("is-cerca"); l.firstChild.textContent = V.classList.contains("is-cerca") ? T("Alejar", "Zoom out") : T("Acercar", "Zoom in"); };
      i.addEventListener("click", alterna); l.addEventListener("click", function () { i.style.transformOrigin = "50% 50%"; alterna({}); });
      V.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse" || !V.classList.contains("is-cerca")) return; var q = V.getBoundingClientRect(); i.style.transformOrigin = ((e.clientX - q.left) / q.width * 100) + "% " + ((e.clientY - q.top) / q.height * 100) + "%"; });
    }
  }
  function llena(h) {
    act = h; var art = d.getElementById(h.hash.slice(1)), info = $(".info", art).cloneNode(true), v = hojas; if (h.dataset.a !== area) filtra(h.dataset.a, true); if (h.hidden) { todas = true; reparte(); }
    $(".ho-n b", dlg).textContent = h.dataset.n; $(".ho-n span", dlg).textContent = txt($(".hj-t small", h)); $("#hoja-t").innerHTML = $("h4", info).innerHTML;
    $$(".piece-id,h4", info).forEach(function (x) { x.remove(); });
    $$("details.ficha", info).forEach(function (x) { x.replaceWith($("dl", x)); });
    B.replaceChildren(info); escena(h, art);
    $(".ho-m span", dlg).textContent = (v.indexOf(h) + 1) + " / " + v.length; $(".ho-x", dlg).textContent = T("Cerrar", "Close");
    $("[data-ho='-1']", dlg).setAttribute("aria-label", T("Pieza anterior", "Previous piece")); $("[data-ho='1']", dlg).setAttribute("aria-label", T("Pieza siguiente", "Next piece"));
    var fl = $(".wa-float[data-wa]"), wa = $(".ho-w", dlg); if (fl) { var ic = $("svg", fl); wa.textContent = T("Quiero algo así", "I want something like this"); if (ic) wa.prepend(ic.cloneNode(true)); wa.href = "https://wa.me/" + fl.dataset.wa.split("").reverse().join("") + "?text=" + encodeURIComponent(T("Hola Miguel, vi en tu portafolio «", "Hi Miguel, I saw “") + txt($("h4", art)).replace(/[«»“”]/g, "") + T("» y quiero algo así.", "” in your portfolio and I want something like it.")); }
    $(".ho-f", dlg).scrollTop = 0; $(".ho-c", dlg).scrollTop = 0; vara(h);
  }
  function sin() { return location.pathname + location.search; }
  function paso(h, nueva, desde) {
    var hace = function () { llena(h); if (!dlg.open) { html.classList.add("hoja-on"); dlg.showModal(); } }, a = desde && $("img", desde);
    if (nueva) { history.pushState({ hoja: 1 }, "", h.hash); propia = true; } else if (location.hash !== h.hash) history.replaceState(history.state, "", h.hash);
    if (!d.startViewTransition || calma()) return hace();
    html.classList.add("vt-hoja"); if (a) a.style.viewTransitionName = "hoja-img";
    var vt = d.startViewTransition(function () { if (a) a.style.viewTransitionName = ""; hace(); var i = $(".ho-v>img,.ho-v>video", dlg); if (a && i) i.style.viewTransitionName = "hoja-img"; });
    vt.ready.catch(function () {}); vt.finished.catch(function () {}).then(function () { html.classList.remove("vt-hoja"); var i = $(".ho-v>img,.ho-v>video", dlg); if (i) i.style.viewTransitionName = ""; });
  }
  function cierra() { if (!dlg.open) return; if (w.Mesa) w.Mesa.apaga(); V.replaceChildren(); html.classList.remove("hoja-on"); dlg.close(); if (act && grid.contains(act)) { var u = act, ve = function () { var q = u.getBoundingClientRect(); if (!dlg.open && (q.bottom < 60 || q.top > innerHeight - 60)) u.scrollIntoView({ block: "center", behavior: "instant" }); }; ve(); setTimeout(ve, 90); u.focus({ preventScroll: true }); } act = null; }
  function sale() { if (propia) { propia = false; history.back(); } else { history.replaceState(null, "", sin()); cierra(); } }
  function anda(n) { var v = hojas; paso(v[(v.indexOf(act) + n + v.length) % v.length], false); }
  $(".ho-x", dlg).addEventListener("click", sale); dlg.addEventListener("cancel", function (e) { e.preventDefault(); sale(); });
  $$("[data-ho]", dlg).forEach(function (b) { b.addEventListener("click", function () { anda(+b.dataset.ho); }); });
  dlg.addEventListener("keydown", function (e) { if (e.target.closest("video,iframe")) return; if (e.key === "ArrowRight") { e.preventDefault(); anda(1); } else if (e.key === "ArrowLeft") { e.preventDefault(); anda(-1); } });
  dlg.addEventListener("click", function (e) {   // enlaces de la ficha: las apps van en su propia hoja y un #ancla cambia de pieza o cierra
    var a = e.target.closest(".ho-b a"); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (a.classList.contains("live")) { e.preventDefault(); var u = a.getAttribute("href"); if (/^vivo\//.test(u) && w.Mesa && V.classList.contains("mesa-p")) { w.Mesa.prende(V, a, true); V.scrollIntoView({ block: "nearest" }); } else { if (w.Mesa) w.Mesa.apaga(); w.Vivo.abrir(a); } }
  });
  w.addEventListener("popstate", function () { var h = de(location.hash); if (h) { if (h !== act) paso(h, false); } else if (dlg.open) { propia = false; cierra(); } });
  function de(x) { return hojas.find(function (h) { return h.hash === x; }); }
  function abre(id) {
    var h = id && de("#" + id); if (h) { if (dlg.open) paso(h, false); else paso(h, location.hash !== h.hash); return true; }
    if (id && chips.some(function (b) { return b.dataset.a === id; })) { filtra(id); d.getElementById("areas").scrollIntoView({ block: "start", behavior: calma() ? "auto" : "smooth" }); return true; }
    return false;
  }
  grid.addEventListener("click", function (e) { var h = e.target.closest(".hj"); if (!h || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); e.stopPropagation(); paso(h, true, h); });
  d.addEventListener("estudio:lang", function () { rotula(); if (dlg.open && act) llena(act); });
  w.Hoja = { abre: abre, cierra: sale };
  raiz.classList.add("is-on"); filtra(area, true);
  if (location.hash) { var id0 = location.hash.slice(1); if (de("#" + id0)) paso(de("#" + id0), false); else if (chips.some(function (b) { return b.dataset.a === id0; })) abre(id0); }
})(document, window);
