/* Buscador y asistente del sitio. No es una IA: compara lo que se escribe con respuestas escritas de antemano y con las demos y fichas del sitio
   (assets/buscar.json, que arma tools/asistente.py). Todo pasa en el navegador: nada de lo que se escribe se envía ni se guarda.
   Si no hay respuesta lo dice y ofrece WhatsApp con la pregunta ya escrita. */
(function (d, w) {
  "use strict";
  var html = d.documentElement, wa = d.querySelector(".wa-float"); if (typeof HTMLDialogElement !== "function") return;
  var B = null, cargando = null, dlg, caja, campo, enlace, ultima = "", vacio = true, log = [];
  var L = function () { return html.dataset.lang === "en" ? 1 : 0; }, T = function (a, b) { return L() ? b : a; };
  function h(n, c, t) { var x = d.createElement(n); if (c) x.className = c; if (t != null) x.textContent = t; return x; }

  /* ---------- motor: palabras sin tildes, raíz simple, sinónimos por clave y tolerancia a errores de escritura ---------- */
  var VACIAS = Object.create(null); ("a al algo ante aqui asi con como cual cuales cuando cuanto cuanta cuantos de del desde donde e el ella en entre era es esa ese eso esta este esto estoy hay ir la las le les lo los mas me mi mis muy no nos o para pero por porque puede puedes puedo pueden que quiero quisiera se ser si sin sobre son su sus tambien te tengo tiene tienen tienes tu tus un una unos usted ver y ya yo hacer hace haces saber dime favor pasa soy mismo sitio caen " +
    "about an and any are as at be by can could did do does for from get give has have he how i if in into is it its me my of on or please she should so some that the their there these this to us want was we were what when where which will with would you your tell show happens happen same").split(" ").forEach(function (x) { VACIAS[x] = 1; });
  function llano(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/(\d)[.,](\d)/g, "$1$2").replace(/[^a-z0-9]+/g, " ").trim(); }
  function raiz(p) { if (p.length > 3 && p.slice(-1) === "s" && p.slice(-2) !== "ss") p = p.slice(0, -1); if (p.length > 3 && /[aeo]$/.test(p)) p = p.slice(0, -1); return p; }
  function palabras(s, todas) { return llano(s).split(" ").filter(function (p) { return p && (todas || !VACIAS[p]); }).map(raiz); }
  function lejos(a, b, max) {                                          // distancia de edición, con corte y con letras cambiadas de lugar
    if (Math.abs(a.length - b.length) > max) return 9; var p0, p = [], c, i, j; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { c = [i]; for (j = 1; j <= b.length; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p0[j - 2] + 1); } p0 = p; p = c; }
    return p[b.length];
  }
  function bolsa(partes) { var m = Object.create(null); partes.forEach(function (x) { palabras(x[0]).forEach(function (p) { m[p] = Math.max(m[p] || 0, x[1]); }); }); return m; }
  function preparar(j) {
    B = j; B.i = {}; B.docs = B.r.map(function (r) { B.i[r.id] = r; return { r: r, m: bolsa([[r.c, 3], [r.q.join(" "), 2], [r.a.join(" "), .5]]) }; });
    B.fichas = Object.keys(B.f).map(function (k) { var f = B.f[k]; f.id = k; return { f: f, m: bolsa([[f.t.join(" "), 3], [f.d.join(" "), 1.2], [(f.a || []).join(" "), 1.5]]) }; });
    var df = Object.create(null); B.docs.forEach(function (x) { for (var p in x.m) if (x.m[p] >= 2) df[p] = (df[p] || 0) + 1; }); B.peso = function (p) { return Math.log(1 + B.docs.length / (df[p] || 1)) / 3; };
    return B;
  }
  function calzar(q, m, vivo) {
    var s = 0, n = 0; q.forEach(function (p, i) {
      var v = 0, k = p; if (m[p]) v = m[p]; else for (var x in m) {
        var f = 0; if (p.length >= 3 && x.indexOf(p) === 0 && (vivo && i === q.length - 1 || p.length >= 5)) f = .75; else if (p.length >= 5 && x[0] === p[0] && lejos(p, x, p.length >= 8 ? 2 : 1) <= (p.length >= 8 ? 2 : 1)) f = .7;
        if (f * m[x] > v) { v = f * m[x]; k = x; }
      }
      if (v) { s += v * B.peso(k); if (v >= 1) n++; }
    }); return { s: s, n: n / Math.max(1, q.length) };
  }
  function buscar(txt, vivo) {
    var q = palabras(txt); if (!q.length) q = palabras(txt, true); var o = function (a, b) { return b.s - a.s; };
    var r = B.docs.map(function (x) { var c = calzar(q, x.m, vivo); return { r: x.r, s: c.s * (.5 + c.n / 2) * (x.r.id === "precio" ? 1.6 : 1), n: c.n }; }).filter(function (x) { return x.s > (vivo ? 1 : 1.7) && x.n >= .3 || x.s > 2.1 && x.n > .26; }).sort(o);
    var f = B.fichas.map(function (x) { var c = calzar(q, x.m, vivo); return { f: x.f, s: c.s * (.5 + c.n / 2) * (x.f.k === 0 ? 1.25 : 1), n: c.n }; }).filter(function (x) { return x.s > 1 && x.n >= .5; }).sort(o);
    return { r: r, f: f };
  }

  /* ---------- panel ---------- */
  function traer() { if (!cargando) cargando = fetch("assets/buscar.json?v=" + (html.dataset.v || "")).then(function (r) { return r.json(); }).then(preparar).catch(function (e) { cargando = null; throw e; }); return cargando; }
  function armar() {
    dlg = h("dialog", "ay"); dlg.setAttribute("aria-labelledby", "ay-t");
    var c = h("div", "ay-h"), i = h("div"), x = h("button", "ay-x", "×"); i.appendChild(h("h2")).id = "ay-t"; i.appendChild(h("p")); x.type = "button"; x.addEventListener("click", function () { dlg.close(); }); c.appendChild(i); c.appendChild(x);
    caja = h("div", "ay-c"); caja.setAttribute("role", "log"); caja.setAttribute("aria-live", "polite");
    var pie = h("div", "ay-pie"), f = h("form"); campo = h("input"); campo.type = "text"; campo.autocomplete = "off"; campo.maxLength = 160; campo.setAttribute("enterkeyhint", "send"); var b = h("button"); b.type = "submit"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg>';
    f.appendChild(campo); f.appendChild(b); enlace = h("a", "ay-wa"); enlace.target = "_blank"; enlace.rel = "noopener"; if (wa) { var s = wa.querySelector("svg"); if (s) enlace.appendChild(s.cloneNode(true)); } enlace.appendChild(h("span")); pie.appendChild(f); pie.appendChild(enlace);
    dlg.appendChild(c); dlg.appendChild(caja); dlg.appendChild(pie); d.body.appendChild(dlg);
    f.addEventListener("submit", function (e) { e.preventDefault(); if (campo.value.trim()) preguntar(campo.value.trim()); });
    var rl; campo.addEventListener("input", function () { clearTimeout(rl); rl = setTimeout(sugerir, 90); });
    dlg.addEventListener("close", function () { html.classList.remove("ay-open"); });
    dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
    rotular();
  }
  function rotular() {
    if (!dlg) return; dlg.querySelector("h2").textContent = T("Buscar o preguntar", "Search or ask"); dlg.querySelector(".ay-h p").textContent = T("Respuestas escritas sobre mapas y sobre este sitio. No es una IA.", "Written answers about maps and this site. It is not an AI.");
    campo.placeholder = T("Escribe un tema o una pregunta", "Type a topic or a question"); campo.setAttribute("aria-label", campo.placeholder); dlg.querySelector(".ay-x").setAttribute("aria-label", T("Cerrar", "Close")); dlg.querySelector(".ay-pie form button").setAttribute("aria-label", T("Preguntar", "Ask")); whatsapp();
  }
  function whatsapp() {
    var n = wa ? (wa.dataset.wa || "").split("").reverse().join("") : ""; enlace.hidden = !/^\d{10,15}$/.test(n); if (enlace.hidden) return;
    enlace.querySelector("span").textContent = ultima ? T("Pasarle esta pregunta a Miguel", "Send this question to Miguel") : T("Hablar con Miguel por WhatsApp", "Talk to Miguel on WhatsApp");
    enlace.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(ultima ? T("Hola Miguel, estuve en tu sitio y tengo esta pregunta: «" + ultima + "»", "Hi Miguel, I was on your site and I have this question: “" + ultima + "”") : T("Hola Miguel, vi tu portafolio y quiero hablarte de un proyecto SIG.", "Hi Miguel, I saw your portfolio and I would like to talk about a GIS project."));
  }
  function botones(l) { var u = h("ul", "ay-chips"); l.forEach(function (x) { var li = h("li"), b = h("button", "", x[1]); b.type = "button"; b.addEventListener("click", function () { responder(B.i[x[0]], x[1]); }); li.appendChild(b); u.appendChild(li); }); return u; }
  function tarjetas(l) {
    var u = h("ul", "ay-l"), K = [["Demo para tocar", "Demo to play with"], ["Ficha de trabajo", "Work sheet"], ["Sección", "Section"]]; l.forEach(function (f) {
      var li = h("li"), a = h("a", "ay-t"), x = h("span"); a.href = f.u; if (f.i) { var i = h("span", "ay-i"), m = h("img"); m.src = f.i; m.alt = ""; m.loading = "lazy"; i.appendChild(m); a.appendChild(i); }
      x.appendChild(h("b", "", f.t[L()])); x.appendChild(h("small", "", K[f.k][L()])); a.appendChild(x);
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (f.k === 0) { if (!w.Vivo) return; e.preventDefault(); a.dataset.title = f.t[0]; a.dataset.titleEn = f.t[1]; a.dataset.kind = "Demo"; w.Vivo.abrir(a); } else dlg.close();
      }); li.appendChild(a); u.appendChild(li);
    }); return u;
  }
  function parrafo(s) {                                                // [texto](url) se vuelve enlace; lo demás es texto plano
    var p = h("p"), re = /\[([^\]]+)\]\((https:\/\/[^)]+)\)/g, i = 0, m; while ((m = re.exec(s))) { p.appendChild(d.createTextNode(s.slice(i, m.index))); var a = h("a", "", m[1]); a.href = m[2]; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); i = re.lastIndex; } p.appendChild(d.createTextNode(s.slice(i))); return p;
  }
  function portada() {
    caja.textContent = ""; caja.appendChild(h("h3", "", T("Elige un tema", "Pick a topic"))); caja.appendChild(botones(B.t.map(function (x) { return [x[0], x[1 + L()]]; })));
    caja.appendChild(h("h3", "", T("Lo que más se pregunta", "Most asked"))); caja.appendChild(botones(["servicios", "precio", "contratar", "datos-minimos", "sig", "datos-abiertos"].map(function (x) { return [x, B.i[x].q[L()]]; })));
  }
  function bloque(r, txt, extra) {
    var c = h("div", "ay-r"); if (r) { c.appendChild(parrafo(r.a[L()])); } else c.appendChild(h("p", "", extra.length ? T("No tengo una respuesta escrita para eso, pero esto se le acerca:", "I do not have a written answer for that, but this comes close:") : T("No tengo una respuesta escrita para eso. Miguel sí te la puede dar: el botón de abajo le lleva tu pregunta tal como la escribiste.", "I do not have a written answer for that. Miguel can give you one: the button below takes him your question exactly as you typed it.")));
    if (extra.length) c.appendChild(tarjetas(extra)); c.appendChild(botones(r ? r.m.map(function (x) { return [x, B.i[x].q[L()]]; }) : [["servicios", B.i.servicios.q[L()]], ["sig", B.i.sig.q[L()]]])); return c;
  }
  function pintarLog() { caja.textContent = ""; if (!log.length) return portada(); log.forEach(function (x) { caja.appendChild(h("p", "ay-yo", x.t)); caja.appendChild(bloque(x.r, x.t, x.f)); }); }
  function agregar(t, r, f) {
    if (caja.querySelector(".ay-s") || !log.length) { log.push({ t: t, r: r, f: f }); pintarLog(); } else { log.push({ t: t, r: r, f: f }); caja.appendChild(h("p", "ay-yo", t)); caja.appendChild(bloque(r, t, f)); }
    campo.value = ""; ultima = t; whatsapp(); var y = caja.querySelectorAll(".ay-yo"), u = y[y.length - 1]; caja.scrollTo({ top: u.offsetTop - 14, behavior: html.classList.contains("calm") ? "auto" : "smooth" });
  }
  function responder(r, t) { agregar(t, r, r.v.map(function (k) { return B.f[k]; })); }
  function preguntar(t) {
    var x = buscar(t), r = x.r[0] && x.r[0].r; if (r) { var f = r.v.map(function (k) { return B.f[k]; }); x.f.slice(0, 2).forEach(function (q) { if (f.indexOf(q.f) < 0 && f.length < 4 && q.s > 2.4) f.push(q.f); }); agregar(t, r, f); } else agregar(t, null, x.f.slice(0, 3).map(function (q) { return q.f; }));
  }
  function sugerir() {
    var t = campo.value.trim(); if (t.length < 2) return pintarLog(); var x = buscar(t, true); caja.textContent = ""; var s = h("div", "ay-s"); caja.appendChild(s);
    if (x.r.length) { s.appendChild(h("h3", "", T("Preguntas", "Questions"))); x.r.slice(0, 3).forEach(function (q) { var b = h("button", "ay-q", q.r.q[L()]); b.type = "button"; b.addEventListener("click", function () { responder(q.r, q.r.q[L()]); }); s.appendChild(b); }); s.appendChild(h("br")); }
    var f = x.f.slice(0, 5).map(function (q) { return q.f; }); if (!f.length && x.r[0]) f = x.r[0].r.v.map(function (k) { return B.f[k]; });
    if (f.length) { s.appendChild(h("h3", "", T("Para ver aquí", "To see here"))); s.appendChild(tarjetas(f)); }
    if (!f.length && !x.r.length) s.appendChild(h("p", "", T("Todavía nada con esas palabras. Escribe la pregunta completa y toca la flecha.", "Nothing with those words yet. Type the full question and tap the arrow.")));
  }
  function abrir(t) {
    if (!dlg) armar(); html.classList.add("ay-open"); if (!dlg.open) dlg.showModal(); campo.focus({ preventScroll: true });
    return traer().then(function () { if (t) preguntar(t); else if (!campo.value) pintarLog(); }).catch(function () { caja.textContent = ""; caja.appendChild(h("p", "", T("No pude cargar las respuestas. Revisa tu conexión o escríbele a Miguel con el botón de abajo.", "I could not load the answers. Check your connection or message Miguel with the button below."))); });
  }
  w.Ayuda = { abrir: abrir, buscar: function (t) { return traer().then(function () { return buscar(t); }); } };
  d.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-ayuda]"); if (!a) return; e.preventDefault(); e.stopPropagation(); abrir(); }, true);
  d.addEventListener("keydown", function (e) { if (e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "/" && !e.ctrlKey && !e.metaKey || e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); abrir(); } });
  d.addEventListener("estudio:lang", function () { rotular(); if (B && dlg) pintarLog(); });

  /* ---------- campo de la portada: los ejemplos se escriben solos ---------- */
  var b = d.querySelector("[data-busca]"); if (!b) return; var inp = b.querySelector("input"), ej = JSON.parse(b.dataset.busca), n = 0, k = 0, borra = false, vis = true, pasadas = 0;
  b.addEventListener("submit", function (e) { e.preventDefault(); var t = inp.value.trim() || (k > 0 && !html.classList.contains("calm") ? ej[n][L()] : ""); inp.value = ""; inp.blur(); abrir(t); });
  inp.addEventListener("focus", traer); new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(b);
  function fijo() { inp.placeholder = T("¿Qué quieres ver en un mapa?", "What do you want to see on a map?"); }
  function teclea() {
    if (html.classList.contains("calm") || d.activeElement === inp) { fijo(); return setTimeout(teclea, 900); } if (!vis) return setTimeout(teclea, 900);
    var t = ej[n][L()]; k += borra ? -2 : 1; if (k < 0) k = 0; inp.placeholder = t.slice(0, k) || "\u200b"; var ms = borra ? 22 : 52; if (!borra && k >= t.length) { borra = true; ms = 2300; } else if (borra && k <= 0) { borra = false; n = (n + 1) % ej.length; ms = 380; if (++pasadas > 1) return fijo(); } setTimeout(teclea, ms);
  }
  fijo(); setTimeout(teclea, 2600);
})(document, window);
