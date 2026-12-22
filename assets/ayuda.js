/* Chat y buscador del sitio. No es una IA: compara lo que se escribe con respuestas escritas de antemano y con las demos y fichas del sitio
   (assets/buscar.json, que arma tools/asistente.py). Todo pasa en el navegador: nada de lo que se escribe se envía ni se guarda.
   Si no hay respuesta lo dice y ofrece WhatsApp con la pregunta ya escrita. */
(function (d, w) {
  "use strict";
  var html = d.documentElement, wa = d.querySelector(".wa-float"); if (typeof HTMLDialogElement !== "function") return;
  var B = null, cargando = null, dlg, caja, campo, enlace, sug, ultima = "", log = [], pendiente = null, origen = null;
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

  /* ---------- ventana de chat: en PC flota abajo a la derecha y deja usar la página; en teléfono ocupa toda la pantalla ---------- */
  var chica = w.matchMedia("(max-width:700px)"), fino = w.matchMedia("(hover:hover) and (pointer:fine)"), calma = function () { return html.classList.contains("calm"); };
  var INICIO = ["servicios", "metodo", "datos-minimos", "datos-abiertos"];
  function traer() { if (!cargando) cargando = fetch("assets/buscar.json?v=" + (html.dataset.v || "")).then(function (r) { return r.json(); }).then(preparar).catch(function (e) { cargando = null; throw e; }); return cargando; }
  function cara() { var c = h("span", "ay-cara", "C"); c.setAttribute("aria-hidden", "true"); return c; }
  function equis(c) { var x = h("button", c); x.type = "button"; x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; return x; }
  function armar() {
    dlg = h("dialog", "ay"); dlg.setAttribute("aria-labelledby", "ay-t");
    var c = h("div", "ay-h"), i = h("div"), x = equis("ay-x"); c.appendChild(cara()); i.appendChild(h("h2")).id = "ay-t"; i.appendChild(h("p")); x.addEventListener("click", function () { dlg.close(); }); c.appendChild(i); c.appendChild(x);
    caja = h("div", "ay-c"); caja.setAttribute("role", "log"); caja.setAttribute("aria-live", "polite"); caja.tabIndex = 0;
    var pie = h("div", "ay-pie"), f = h("form"); sug = h("div", "ay-sug"); sug.hidden = true; campo = h("input"); campo.type = "text"; campo.autocomplete = "off"; campo.maxLength = 160; campo.setAttribute("enterkeyhint", "send"); var b = h("button"); b.type = "submit"; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7-7 7"/></svg>';
    f.appendChild(campo); f.appendChild(b); enlace = h("a", "ay-wa"); enlace.target = "_blank"; enlace.rel = "noopener"; if (wa) { var s = wa.querySelector("svg"); if (s) enlace.appendChild(s.cloneNode(true)); } enlace.appendChild(h("span")); pie.appendChild(sug); pie.appendChild(f); pie.appendChild(enlace);
    dlg.appendChild(c); dlg.appendChild(caja); dlg.appendChild(pie); d.body.appendChild(dlg);
    f.addEventListener("submit", function (e) { e.preventDefault(); if (campo.value.trim()) preguntar(campo.value.trim()); });
    var rl; campo.addEventListener("input", function () { clearTimeout(rl); rl = setTimeout(sugerir, 90); });
    dlg.addEventListener("keydown", function (e) { if (e.key !== "Escape") return; e.preventDefault(); if (!sug.hidden) callarSug(); else dlg.close(); });
    dlg.addEventListener("close", function () { html.classList.remove("ay-open"); dlg.style.height = dlg.style.top = ""; var o = origen; if (o && o.isConnected && o.getClientRects().length && (d.activeElement === d.body || dlg.contains(d.activeElement))) o.focus({ preventScroll: true }); });
    var vv = w.visualViewport; if (vv) { var ajustar = function () { if (!dlg.open || !chica.matches) return; dlg.style.height = Math.round(vv.height) + "px"; dlg.style.top = Math.round(vv.offsetTop) + "px"; }; vv.addEventListener("resize", ajustar); vv.addEventListener("scroll", ajustar); }   // el teclado del teléfono no tapa el campo
    rotular();
  }
  function rotular() {
    if (boton) boton.setAttribute("aria-label", T("Pregúntame: abrir el chat", "Ask me: open the chat"));
    if (!dlg) return; dlg.querySelector("h2").textContent = T("Pregúntame", "Ask me"); dlg.querySelector(".ay-h p").textContent = T("Respuestas ya escritas. No es una IA.", "Pre-written answers. Not an AI.");
    campo.placeholder = T("Escribe tu pregunta", "Type your question"); campo.setAttribute("aria-label", campo.placeholder); caja.setAttribute("aria-label", T("Conversación", "Conversation")); dlg.querySelector(".ay-x").setAttribute("aria-label", T("Cerrar el chat", "Close the chat")); dlg.querySelector(".ay-pie form button").setAttribute("aria-label", T("Enviar", "Send")); whatsapp();
  }
  function whatsapp() {
    var n = wa ? (wa.dataset.wa || "").split("").reverse().join("") : ""; enlace.hidden = !/^\d{10,15}$/.test(n); if (enlace.hidden) return;
    enlace.querySelector("span").textContent = ultima ? T("Pasarle esta pregunta a Miguel", "Send this question to Miguel") : T("Hablar con Miguel por WhatsApp", "Talk to Miguel on WhatsApp");
    enlace.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(ultima ? T("Hola Miguel, estuve en tu sitio y tengo esta pregunta: «" + ultima + "»", "Hi Miguel, I was on your site and I have this question: “" + ultima + "”") : T("Hola Miguel, vi tu portafolio y quiero contarte una idea.", "Hi Miguel, I saw your portfolio and I have an idea to share with you."));
  }

  /* ---------- piezas de la conversación ---------- */
  function fila(n) { var f = h("div", "ay-m"), c = h("div", "ay-mc"); n.forEach(function (x) { if (x) c.appendChild(x); }); f.appendChild(cara()); f.appendChild(c); return f; }
  function globo(p) { var g = h("div", "ay-g"); g.appendChild(p); return g; }
  function botones(l) { var u = h("ul", "ay-chips"); l.forEach(function (x) { var li = h("li"), b = h("button", "", x[1]); b.type = "button"; b.addEventListener("click", function () { responder(B.i[x[0]], x[1]); }); li.appendChild(b); u.appendChild(li); }); return u; }
  function preguntas(l) { return botones(l.map(function (x) { return [x, B.i[x].q[L()]]; })); }
  function tarjetas(l) {
    var u = h("ul", "ay-l"), K = [["Demo para tocar", "Demo to play with"], ["Ficha de trabajo", "Work sheet"], ["Sección", "Section"]]; l.forEach(function (f) {
      var li = h("li"), a = h("a", "ay-t"), x = h("span"); a.href = f.u; if (f.i) { var i = h("span", "ay-i"), m = h("img"); m.src = f.i; m.alt = ""; m.loading = "lazy"; i.appendChild(m); a.appendChild(i); }
      x.appendChild(h("b", "", f.t[L()])); x.appendChild(h("small", "", K[f.k][L()])); a.appendChild(x);
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (f.k === 0) { if (!w.Vivo) return; e.preventDefault(); a.dataset.title = f.t[0]; a.dataset.titleEn = f.t[1]; a.dataset.kind = "Demo"; w.Vivo.abrir(a); } else if (f.u.charAt(0) === "#" && chica.matches) { origen = null; dlg.close(); }
      }); li.appendChild(a); u.appendChild(li);
    }); return u;
  }
  function parrafo(s) {                                                // [texto](url) se vuelve enlace; lo demás es texto plano
    var p = h("p"), re = /\[([^\]]+)\]\((https:\/\/[^)]+)\)/g, i = 0, m; while ((m = re.exec(s))) { p.appendChild(d.createTextNode(s.slice(i, m.index))); var a = h("a", "", m[1]); a.href = m[2]; a.target = "_blank"; a.rel = "noopener"; p.appendChild(a); i = re.lastIndex; } p.appendChild(d.createTextNode(s.slice(i))); return p;
  }
  function saludo() {
    return fila([globo(h("p", "", T("Hola. Pregúntame por un tema, por una demo o por cómo trabaja Miguel. Puedes empezar por aquí:", "Hi. Ask me about a topic, a demo or how Miguel works. You can start here:"))), preguntas(INICIO),
      h("p", "ay-o", T("O elige un tema", "Or pick a topic")), botones(B.t.map(function (x) { return [x[0], x[1 + L()]]; }))]);
  }
  function respuesta(r, extra) {
    var g = r ? globo(parrafo(r.a[L()])) : globo(h("p", "", extra.length ? T("No tengo una respuesta escrita para eso, pero esto se le acerca:", "I do not have a written answer for that, but this comes close:") : T("No tengo una respuesta escrita para eso. Miguel sí te la puede dar: el botón verde le lleva tu pregunta tal como la escribiste.", "I do not have a written answer for that. Miguel can give you one: the green button takes him your question exactly as you typed it.")));
    return fila([g, extra.length ? tarjetas(extra) : null, preguntas(r ? r.m : ["servicios", "sig"])]);
  }
  function pintarLog() { if (pendiente) { clearTimeout(pendiente.reloj); pendiente = null; } caja.textContent = ""; caja.appendChild(saludo()); log.forEach(function (x) { caja.appendChild(h("p", "ay-yo", x.t)); caja.appendChild(respuesta(x.r, x.f)); }); }
  function bajar(a) { caja.scrollTo({ top: Math.max(0, a.offsetTop - 14), behavior: calma() ? "auto" : "smooth" }); }
  function agregar(t, r, f) {
    if (pendiente) pendiente.ya(); log.push({ t: t, r: r, f: f }); campo.value = ""; callarSug(); ultima = t; whatsapp();
    var yo = h("p", "ay-yo", t); caja.appendChild(yo); if (calma()) { caja.appendChild(respuesta(r, f)); return bajar(yo); }
    var pts = h("div", "ay-g ay-pts"); pts.setAttribute("aria-hidden", "true"); for (var i = 0; i < 3; i++) pts.appendChild(h("i")); var esp = fila([pts]); caja.appendChild(esp); bajar(yo);   // tres puntos: se nota que llega una respuesta
    var ya = function () { clearTimeout(pendiente.reloj); pendiente = null; esp.replaceWith(respuesta(r, f)); bajar(yo); }; pendiente = { ya: ya, reloj: setTimeout(ya, 520) };
  }
  function responder(r, t) { agregar(t, r, r.v.map(function (k) { return B.f[k]; })); }
  function preguntar(t) {
    var x = buscar(t), r = x.r[0] && x.r[0].r; if (r) { var f = r.v.map(function (k) { return B.f[k]; }); if (r.v.some(function (k) { return B.f[k].k !== 2; })) x.f.slice(0, 2).forEach(function (q) { if (f.indexOf(q.f) < 0 && f.length < 4 && q.s > 2.4) f.push(q.f); }); agregar(t, r, f); } else agregar(t, null, x.f.slice(0, 3).map(function (q) { return q.f; }));
  }

  /* ---------- lo que se le parece a lo que vas escribiendo, encima del campo ---------- */
  function callarSug() { if (!sug) return; sug.hidden = true; sug.textContent = ""; }
  function sugerir() {
    var t = campo.value.trim(); callarSug(); if (t.length < 2 || !B) return; var x = buscar(t, true), q = x.r.slice(0, 3), f = x.f.slice(0, q.length ? 2 : 4); if (!q.length && !f.length) return; if (!f.length) f = q[0].r.v.map(function (k) { return { f: B.f[k] }; }).filter(function (y) { return y.f.k === 0; }).slice(0, 2);
    q.forEach(function (y) { var b = h("button", "ay-q", y.r.q[L()]); b.type = "button"; b.addEventListener("click", function () { responder(y.r, y.r.q[L()]); if (fino.matches) campo.focus({ preventScroll: true }); }); sug.appendChild(b); });
    if (f.length) sug.appendChild(tarjetas(f.map(function (y) { return y.f; }))); sug.hidden = false;
  }

  /* ---------- abrir y cerrar ---------- */
  function abrir(t, escribir) {
    if (!dlg) armar(); quitarInv(true); html.classList.add("ay-open"); if (!dlg.open) { if (chica.matches) dlg.showModal(); else dlg.show(); }
    if (escribir !== false && !t || fino.matches) campo.focus({ preventScroll: true }); else dlg.querySelector(".ay-x").focus({ preventScroll: true });
    return traer().then(function () { if (!caja.firstChild || caja.querySelector(".ay-falla")) pintarLog(); if (t) preguntar(t); }).catch(function () { caja.textContent = ""; caja.appendChild(h("p", "ay-falla", T("No pude cargar las respuestas. Revisa tu conexión o escríbele a Miguel con el botón de abajo.", "I could not load the answers. Check your connection or message Miguel with the button below."))); });
  }
  w.Ayuda = { abrir: abrir, buscar: function (t) { return traer().then(function () { return buscar(t); }); } };
  d.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-ayuda]"); if (!a) return; e.preventDefault(); e.stopPropagation(); if (dlg && dlg.open) return campo.focus({ preventScroll: true }); origen = a; abrir("", a !== boton || fino.matches); }, true);
  d.addEventListener("keydown", function (e) { if (e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.key === "/" && !e.ctrlKey && !e.metaKey || e.key.toLowerCase() === "k" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); origen = d.activeElement; abrir(); } });
  d.addEventListener("estudio:lang", function () { rotular(); if (B && dlg) { callarSug(); pintarLog(); } });

  /* ---------- botón flotante: con texto en la portada, solo el globo al bajar; y un saludo, una vez por visita ---------- */
  var boton = d.querySelector(".float-cta"), inv = null, relojInv = 0;
  function quitarInv(visto) { clearTimeout(relojInv); if (visto) try { sessionStorage.setItem("saludo", "1"); } catch (e) {} if (!inv) return; var x = inv; inv = null; x.classList.remove("ya"); setTimeout(function () { x.remove(); }, calma() ? 0 : 320); }
  /* el saludo solo sale donde no tapa nada: ni texto, ni fotos, ni controles */
  function despejado() {
    var an = Math.min(286, w.innerWidth - 24), x1 = w.innerWidth - 10, y1 = w.innerHeight - 142, x, y; for (y = y1 - 100; y <= y1; y += 20) for (x = x1 - an; x <= x1; x += 26) {
      var e = d.elementFromPoint(x, y); if (!e) continue; if (e.closest("a,button,input,label,select,summary,img,video,canvas,iframe,svg,h1,h2,h3,h4,p,li,dt,dd,small,blockquote,[role=button],[role=tab]")) return false;
    } return true;
  }
  function invitar() {
    var k = null; try { k = sessionStorage.getItem("saludo"); } catch (e) {} if (k || chica.matches || html.classList.contains("ay-open") || d.querySelector("dialog[open]")) return;
    inv = h("div", "ay-inv"); var b = h("button", "ay-inv-b"), x = equis("ay-inv-x"); b.type = "button"; b.appendChild(h("b", "", T("Hola. ¿Buscas algo?", "Hi. Looking for something?"))); b.appendChild(h("span", "", T("Pregúntame por un tema, una demo o un mapa.", "Ask me about a topic, a demo or a map.")));
    x.setAttribute("aria-label", T("Cerrar el saludo", "Close the greeting")); b.addEventListener("click", function () { origen = boton; abrir("", fino.matches); }); x.addEventListener("click", function () { quitarInv(true); }); inv.appendChild(b); inv.appendChild(x); d.body.appendChild(inv);
    void inv.offsetWidth; inv.classList.add("ya"); relojInv = setTimeout(function () { quitarInv(true); }, 9000); var y0 = w.scrollY; w.addEventListener("scroll", function f() { if (Math.abs(w.scrollY - y0) > 160) { w.removeEventListener("scroll", f); quitarInv(true); } }, { passive: true });
  }
  if (boton) {
    var corta = function () { boton.classList.toggle("es-corta", w.scrollY > w.innerHeight * .3); }; w.addEventListener("scroll", corta, { passive: true }); corta(); rotular();
    setTimeout(function () { boton.classList.add("is-shown"); }, calma() ? 0 : 1100);
    var quieto = 0, espera = function () { clearTimeout(quieto); if (w.scrollY < w.innerHeight * .9) return; var zm = d.querySelector(".zoom"), zr = zm && zm.getBoundingClientRect(); if (zr && zr.top < 0 && zr.bottom > w.innerHeight * .5) return; if ([].some.call(d.querySelectorAll("[data-mesa], .blanca"), function (m) { var r = m.getBoundingClientRect(); return r.top < w.innerHeight * .8 && r.bottom > w.innerHeight * .3; })) return; quieto = setTimeout(function () { if (!despejado()) return; w.removeEventListener("scroll", espera); invitar(); }, 900); }; w.addEventListener("scroll", espera, { passive: true });
  }

  /* ---------- campo de la portada: los ejemplos se escriben solos ---------- */
  var b = d.querySelector("[data-busca]"); if (!b) return; var inp = b.querySelector("input"), ej = JSON.parse(b.dataset.busca), n = 0, k = 0, borra = false, vis = true, pasadas = 0;
  b.addEventListener("submit", function (e) { e.preventDefault(); var t = inp.value.trim() || (k > 0 && !html.classList.contains("calm") ? ej[n][L()] : ""); inp.value = ""; inp.blur(); origen = inp; abrir(t); });
  inp.addEventListener("focus", traer); new IntersectionObserver(function (es) { vis = es[0].isIntersecting; }).observe(b);
  function fijo() { inp.placeholder = T("¿Qué quieres ver en un mapa?", "What do you want to see on a map?"); }
  function teclea() {
    if (html.classList.contains("calm") || d.activeElement === inp) { fijo(); return setTimeout(teclea, 900); } if (!vis) return setTimeout(teclea, 900);
    var t = ej[n][L()]; k += borra ? -2 : 1; if (k < 0) k = 0; inp.placeholder = t.slice(0, k) || "\u200b"; var ms = borra ? 22 : 52; if (!borra && k >= t.length) { borra = true; ms = 2300; } else if (borra && k <= 0) { borra = false; n = (n + 1) % ej.length; ms = 380; if (++pasadas > 1) return fijo(); } setTimeout(teclea, ms);
  }
  fijo(); setTimeout(teclea, 2600);
})(document, window);
