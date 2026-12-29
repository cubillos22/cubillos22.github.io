/* contenido.html: cada pieza se mira y, si tiene visor, se toca en el mismo marco. Cada una aparece sola en su fecha (hora de Bogotá). ?todo las muestra todas. */
(function () {
  "use strict";
  const d = document, w = window, html = d.documentElement, $ = (s, e) => (e || d).querySelector(s), $$ = (s, e) => [...(e || d).querySelectorAll(s)];
  const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, EN = () => html.dataset.lang === "en", T = (a, b) => EN() ? b : a, L = () => EN() ? "en" : "es", par = p => p[EN() ? 1 : 0];
  const calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches); html.classList.toggle("calma", calma);
  const el = (n, c, x) => { const e = d.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const TR = { ve: "M7 4.5v15l12.5-7.5z", va: "M5 12h13M12.5 6l6 6-6 6", iz: "M15 5l-7 7 7 7", de: "M9 5l7 7-7 7", toca: "M9 11V5.5a1.8 1.8 0 0 1 3.6 0V11m0-1.4a1.7 1.7 0 0 1 3.4 0V12m0-.6a1.6 1.6 0 0 1 3.2 0V16a5.6 5.6 0 0 1-5.6 5.6h-1.4c-2 0-3.2-.9-4.3-2.5l-3.2-4.6a1.6 1.6 0 0 1 2.6-1.9L9 14.5V11" };
  const svg = k => { const s = d.createElementNS("http://www.w3.org/2000/svg", "svg"), p = d.createElementNS("http://www.w3.org/2000/svg", "path"); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); p.setAttribute("d", TR[k]); s.append(p); return s; };
  const A = "assets/contenido/", U = new URL(location.href), TODO = U.searchParams.has("todo"), caja = $("#pieza"), esc = $(".esc"), gri = $(".gri"), fil = $(".fil"), muro = $("#muro"), SE_TOCA = "*";
  let libre = false; const pone = (g, s) => { if (libre) g.src = s; else g.dataset.s = s; };   // con la red lenta, primero la portada que se pidió y después las demás
  const quedo = new Map();                                   // en qué segundo quedó cada video
  let D = null, V = [], P = null, tema = "", modo = "mira", marco = null, reloj = 0, espera = null;    // espera: la pieza que pidió el enlace y todavía no sale

  /* cada pieza sale en su fecha: con solo el día, a las 0:00 de Bogotá; con solo el mes, el día 1 */
  const cuando = s => Date.parse(s.length === 7 ? s + "-01T00:00:00-05:00" : s.length === 10 ? s + "T00:00:00-05:00" : s), sale = p => TODO || cuando(p.d) <= Date.now();
  const dia = (p, o) => new Date(cuando(p.d)).toLocaleDateString(EN() ? "en-GB" : "es-CO", { timeZone: "America/Bogota", ...o });
  const url = p => { const u = new URL(location.pathname, location.href); if (EN()) u.searchParams.set("lang", "en"); u.hash = p.i; return TODO ? u.href.replace("#", (u.search ? "&" : "?") + "todo#") : u.href; };
  const enlace = p => { let u = p.u; if (EN()) { const [a, h] = u.split("#"); u = a + (a.includes("?") ? "&" : "?") + "lang=en" + (h ? "#" + h : ""); } return u; };
  const boton = (c, k, x, f) => { const b = el("button", c); b.type = "button"; if (k) b.append(svg(k)); if (x) b.append(el("span", "", x)); if (f) b.onclick = f; return b; };
  const mega = n => (n < 2 ? n.toFixed(1) : String(Math.round(n))).replace(".", T(",", ".")) + " MB", cel = () => innerWidth <= 760 || matchMedia("(pointer:coarse)").matches;
  const entra = (p, k) => !k || (k === SE_TOCA ? !!p.a : p.k === k), fila = () => { const l = V.filter(p => entra(p, tema)); return l.includes(P) ? l : V; };
  const sube = () => scrollTo({ top: 0, behavior: "instant" });

  /* ---------- el marco: video, láminas o visor ---------- */
  function suelta() { clearTimeout(reloj); if (marco) { marco.remove(); marco = null; } $$("video", esc).forEach(v => { v.pause(); quedo.set(v.dataset.i, v.ended ? 0 : v.currentTime); v.removeAttribute("src"); v.load(); }); }
  function llama() {                                         // el botón rojo: toca aquí mismo si hay visor; si no, abre la página
    if (P.a) { const b = boton("b", "toca", par(P.ut), () => pon("toca", true)), n = P.mm[cel() ? 1 : 0]; b.dataset.toca = ""; if (n > 2) b.append(el("small", "", mega(n))); return b; }
    const a = el("a", "b"); a.href = enlace(P); a.append(el("span", "", par(P.ut))); if (EN() && P.u.startsWith("catastro")) a.append(el("small", "", "in Spanish")); a.append(svg("va")); return a;
  }
  function video(m, pie) {
    const p = P, img = el("img"), b = boton("pl", "", "", toca), s = el("span"); img.src = A + p.p; img.alt = ""; img.width = 720; img.height = 900; img.fetchPriority = "high"; b.setAttribute("aria-label", T("Ver el video: ", "Play the video: ") + par(p.n)); s.append(svg("ve")); b.append(s); m.append(img, b);
    pie.append(el("span", "pv", `${Math.floor(p.du / 60)}:${String(Math.round(p.du) % 60).padStart(2, "0")} · ${mega(p.mb)} · ${p.au ? T("con sonido", "with sound") : T("sin sonido", "no sound")}`));
    function toca() {
      const v = el("video"), t = quedo.get(p.i) || 0; v.dataset.i = p.i; v.controls = true; v.playsInline = true; v.preload = "auto"; v.poster = A + p.p; v.setAttribute("aria-label", par(p.n)); if (t > 1) v.addEventListener("loadedmetadata", () => { v.currentTime = t; }, { once: true }); v.src = A + p.v; m.replaceChildren(v); v.focus({ preventScroll: true }); const z = v.play(); if (z) z.catch(() => {});
      v.onended = () => { if (!p.u || d.fullscreenElement) return; const f = el("div", "fin"); f.append(el("p", "", p.a ? T("Ahora tócalo.", "Now try it.") : T("Ahora explóralo.", "Now explore it.")), llama(), boton("lin", "", T("Ver otra vez", "Watch again"), () => { f.remove(); v.currentTime = 0; v.play(); v.focus({ preventScroll: true }); })); m.append(f); };
      v.onplay = () => { const f = $(".fin", m); if (f) f.remove(); };
      v.onerror = () => { if (!v.getAttribute("src")) return; const c = el("p", "car", T("El video no cargó. ", "The video did not load. ")); c.setAttribute("role", "status"); c.append(boton("lin", "", T("Reintentar", "Try again"), toca)); m.replaceChildren(img, c); };
    }
  }
  function laminas(m, pie) {
    const l = P.l[L()] || P.l.es, c = el("div", "lam"); c.tabIndex = 0; c.setAttribute("role", "group"); c.setAttribute("aria-label", T("Láminas", "Slides"));
    l.forEach((s, i) => { const g = el("img"); g.width = 1080; g.height = 1350; g.decoding = "async"; if (i) { g.loading = "lazy"; pone(g, A + s); } else { g.fetchPriority = "high"; g.src = A + s; } g.alt = l.length > 1 ? T(`Lámina ${i + 1} de ${l.length}: `, `Slide ${i + 1} of ${l.length}: `) + par(P.n) : par(P.n); c.append(g); }); m.append(c);
    const g = el("a", "lin", T("Ampliar", "Enlarge")); g.target = "_blank"; g.rel = "noopener"; g.href = A + l[0]; const es = EN() && !P.l.en ? el("span", "pv", "In Spanish") : ""; if (l.length < 2) { pie.append(es, g); return; }
    const n = el("b"), [a, b, x, y] = [["", "iz", -1], ["", "de", 1], ["lado iz", "iz", -1], ["lado de", "de", 1]].map(([k, s, q]) => { const z = boton(k, s, "", () => ir(q)); z.setAttribute("aria-label", q < 0 ? T("Lámina anterior", "Previous slide") : T("Lámina siguiente", "Next slide")); return z; });   // x, y: las de los lados, solo si hay margen
    const cual = () => Math.round(c.scrollLeft / Math.max(1, c.clientWidth)), ir = q => c.scrollTo({ left: (cual() + q) * c.clientWidth, behavior: calma ? "auto" : "smooth" }), pinta = () => { const i = cual(); n.textContent = `${i + 1} / ${l.length}`; a.disabled = x.disabled = !i; b.disabled = y.disabled = i === l.length - 1; g.href = A + l[i]; };
    c.addEventListener("scroll", pinta, { passive: true }); c.onkeydown = e => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); e.stopPropagation(); ir(e.key === "ArrowRight" ? 1 : -1); } }; pie.append(a, n, b, es, g); m.before(x); m.after(y); pinta();
  }
  function visor(m) {
    const [a, h] = P.a.split("#"), c = el("p", "car", T("Abriendo el visor…", "Opening the viewer…")), f = marco = el("iframe"); let llego = false; c.setAttribute("role", "status"); m.append(Object.assign(el("img"), { src: A + P.p, alt: "" }), c);
    f.title = par(P.ut); f.allow = "fullscreen"; f.onload = () => { llego = true; }; f.src = `${a}?marco=1&lang=${L()}${h ? "#" + h : ""}`; m.append(f);
    const mira = n => { if (marco !== f) return; if (llego) return m.classList.add("ya"); c.textContent = T("Sigue cargando. ", "Still loading. "); if (n > 1) c.append(boton("lin", "", T("Reintentar", "Try again"), escena)); reloj = setTimeout(() => mira(n + 1), 9000); }; reloj = setTimeout(() => mira(1), 9000);
  }
  w.addEventListener("message", e => { if (e.origin !== location.origin || !marco || e.source !== marco.contentWindow) return; if (e.data === "mesa:lista") { clearTimeout(reloj); const m = marco.parentNode; setTimeout(() => m.classList.add("ya"), 250); } if (e.data === "vivo:cerrar") pon("mira", true); });

  function escena() {
    suelta(); esc.replaceChildren(); caja.classList.toggle("toca", modo === "toca"); const m = el("div", "mar"), toca = modo === "toca", pie = el("div", toca ? "bar" : "nav");
    if (toca) { const a = el("a", "lin", T("Pantalla completa", "Full screen")), v = boton("lin", "", P.v ? T("Volver al video", "Back to the video") : T("Volver a las láminas", "Back to the slides"), () => pon("mira", true)); v.dataset.vuelve = ""; a.href = enlace(P); pie.append(el("b", "", par(P.ut)), v, a); esc.append(pie, m); visor(m); }
    else { esc.append(m); if (P.v) video(m, pie); else laminas(m, pie); esc.append(pie); }
  }
  function pon(k, enfoca) { if (k === modo) return; modo = k; pasa(() => { escena(); arriba(); if (enfoca) { const b = $(k === "toca" ? "[data-vuelve]" : "[data-toca]", caja); if (b) b.focus({ preventScroll: true }); } }); }
  const arriba = () => scrollTo({ top: Math.max(0, (modo === "toca" ? esc : caja).getBoundingClientRect().top + scrollY - 74), behavior: "instant" });

  /* ---------- lo que se lee ---------- */
  function texto() {
    const x = P[L()], a = el("div", "tx-a"), b = el("div", "tx-x"), m = el("p", "meta"), h = el("h2", x.t.length < 26 ? "co" : x.t.length > 82 ? "la" : "", x.t); h.tabIndex = -1;
    m.append(el("span", "", par(P.f)), V.filter(p => p.k === P.k).length > 1 ? boton("lin", "", par(D.temas[P.k]), () => { filtra(P.k); alMuro(); }) : el("span", "", par(D.temas[P.k])));
    if (espera) { const o = { day: "numeric", month: "long" }; a.append(el("p", "aviso", T(`Esa pieza sale el ${dia(espera, o)}. Mientras tanto, mira esta.`, `That one comes out on ${dia(espera, o)}. In the meantime, here is this one.`))); } a.append(m, h); if (P.u) { const c = el("p", "acc"); c.append(llama()); a.append(c); }
    x.x.forEach(s => { const m = /^(\d+)\. (.+)/.exec(s); if (!m) return b.append(el("p", "", s)); let l = b.lastChild; if (m[1] === "1" || !l || l.tagName !== "OL") b.append(l = el("ol")); l.append(el("li", "", m[2])); });   // «1. …» es una lista de pasos
    if (P.e) { const l = el("ul", "enl"); P.e.forEach(([u, es, en]) => { const i = el("li"), k = el("a", "lin", T(es, en)); k.href = u; k.target = "_blank"; k.rel = "noopener"; i.append(k); l.append(i); }); b.append(l); }
    if (x.q) b.append(el("p", "q", x.q));
    if (x.c || x.s) { const l = el("dl"); [[T("Cómo lo hice", "How I made it"), x.c], [T("De dónde salen los datos", "Where the data comes from"), x.s]].forEach(([k, v]) => { if (v) { const q = el("div"); q.append(el("dt", "", k), el("dd", "", v)); l.append(q); } }); b.append(l); }
    const cp = boton("lin", "", T("Copiar enlace", "Copy link"), async () => {
      const u = url(P).replace(/([?&])todo&?/, "$1").replace(/[?&]#/, "#"), t = cp.firstChild, di = s => { t.textContent = s; setTimeout(() => { t.textContent = T("Copiar enlace", "Copy link"); }, 2600); };
      if (navigator.share && matchMedia("(pointer:coarse)").matches) { try { await navigator.share({ title: par(P.n), url: u }); } catch (e) {} return; }
      try { await navigator.clipboard.writeText(u); di(T("Enlace copiado", "Link copied")); } catch (e) { di(u); }
    }), c2 = el("p", "acc cop"); cp.firstChild.setAttribute("aria-live", "polite"); c2.append(cp); b.append(c2);
    $$(".tx-a,.tx-x,.tex", caja).forEach(e => e.remove()); caja.insertBefore(a, esc); caja.append(b);   // en el orden en que se lee: título, video, texto
  }

  /* ---------- la pared ---------- */
  function pared() {
    const foco = fil.contains(d.activeElement), n = k => V.filter(p => entra(p, k)).length; fil.replaceChildren();
    [["", T("Todo", "All")], [SE_TOCA, T("Se tocan", "Ready to try")], ...Object.keys(D.temas).map(k => [k, par(D.temas[k])])].filter(([k]) => n(k) > 1 && (k !== SE_TOCA || n(k) < V.length) || k === tema).forEach(([k, x]) => { const b = boton(k === SE_TOCA ? "pt" : "", "", x, () => pasa(() => filtra(k), true)); b.append(el("span", "", String(n(k)))); b.dataset.k = k; b.setAttribute("aria-pressed", String(k === tema)); fil.append(b); if (foco && k === tema) b.focus({ preventScroll: true }); });
    gri.replaceChildren(...V.filter(p => entra(p, tema)).map(p => {
      const a = el("a", "af"), m = el("span", "af-m"), g = el("img"), s = el("small", p.a ? "pt" : "", par(p.f)); a.href = url(p); a.dataset.i = p.i; g.width = 440; g.height = 550; g.loading = "lazy"; g.decoding = "async"; g.alt = ""; pone(g, A + p.m); m.append(g); if (p.a) s.append(el("span", "oculto", T(", se toca aquí mismo", ", ready to try right here")));
      if (p === P) { a.setAttribute("aria-current", "true"); m.append(el("i", "vi", T("Viendo", "Viewing"))); } a.append(m, el("b", "", par(p.n)), s);
      a.onclick = e => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); if (p === P) return modo === "toca" ? pon("mira", true) : (sube(), $(".tx-a h2").focus({ preventScroll: true })); history.replaceState({ y: scrollY, k: tema }, ""); history.pushState(null, "", url(p)); abre(p, g); }; return a;
    }));
    const q = D.piezas.filter(p => !sale(p)).pop(); if (q && !tema) { const a = el("div", "af prox"), m = el("span", "af-m"); m.append(el("i", "", dia(q, { day: "numeric" })), el("em", "", dia(q, { month: "long" }))); a.append(m, el("b", "", T("La próxima", "Coming next"))); gri.append(a); }
  }
  function filtra(k) { tema = k; pared(); flechas(); }
  function alMuro() { muro.scrollIntoView({ behavior: calma ? "auto" : "smooth" }); $("#h-muro").focus({ preventScroll: true }); }
  $$('a[href="#muro"]').forEach(a => { a.addEventListener("click", e => { e.preventDefault(); alMuro(); }); });

  /* ---------- cambiar de pieza ---------- */
  function pasa(f, fichas) {                                 // con View Transitions la portada vuela de la pared al marco; sin ellas, cambia y ya
    if (calma || !d.startViewTransition || d.hidden) return f();
    const marca = v => { if (fichas) $$("a.af", gri).slice(0, 24).forEach(a => { a.style.viewTransitionName = v ? "f-" + a.dataset.i : ""; }); }; marca(true);
    try { const t = d.startViewTransition(() => { f(); marca(true); }); t.finished.finally(() => marca(false)); t.ready.catch(() => {}); } catch (e) { f(); }
  }
  function abre(p, g, solo) {
    const f = () => { if (g) g.style.viewTransitionName = ""; P = p; modo = "mira"; escena(); texto(); pared(); flechas(); titulo(); if (!solo) { sube(); $(".tx-a h2").focus({ preventScroll: true }); } };
    if (solo) return f(); const m = $(".mar", esc); if (m) m.style.viewTransitionName = "none"; if (g) g.style.viewTransitionName = "pz"; espera = null; pasa(f);
  }
  const titulo = () => { d.title = (P ? par(P.n) : T("Lo que publico, para tocarlo", "What I post, ready to try")) + " · Miguel Cubillos"; };
  function flechas() {                                       // siguen el filtro que esté puesto y dicen qué viene
    const l = fila(), i = l.indexOf(P); $$("[data-pasa]").forEach(b => { const p = l[i + +b.dataset.pasa], q = b.dataset.pasa === "1"; b.disabled = !p; b.setAttribute("aria-label", (q ? T("Siguiente", "Next") : T("Anterior", "Previous")) + (p ? ": " + par(p.n) : "")); const s = $("b", b); if (s) s.textContent = p ? par(p.n) : ""; if (p && q && libre) (w.requestIdleCallback || setTimeout)(() => { new Image().src = A + p.p; }); });
  }
  function mueve(q) { const l = fila(), p = l[l.indexOf(P) + q]; if (p) { history.pushState(null, "", url(p)); abre(p); } }
  $$("[data-pasa]").forEach(b => { b.onclick = () => mueve(+b.dataset.pasa); });
  d.addEventListener("keydown", e => { if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || !P || e.target.closest("video,input,.lam,.fil")) return; if (e.key === "ArrowRight") mueve(1); else if (e.key === "ArrowLeft") mueve(-1); else if (e.key === "Escape" && modo === "toca") pon("mira", true); });

  function pedida() {                                        // lo que pide el enlace; si esa pieza todavía no sale, la más reciente y una línea que lo dice
    let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) {} const x = D.piezas.find(p => p.i === h); espera = x && !sale(x) ? x : null; return x && sale(x) ? x : V[0];
  }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  w.addEventListener("popstate", e => { if (!D) return; const s = e.state, p = pedida(); if (s && s.y != null) tema = s.k; if (p !== P || modo === "toca") abre(p, null, true); else { pared(); flechas(); } if ((new URL(location.href).searchParams.get("lang") === "en") !== EN()) history.replaceState(s, "", url(P)); scrollTo({ top: s && s.y != null ? s.y : 0, behavior: "instant" }); });

  /* ---------- idioma: el mismo que se eligió en el portafolio ---------- */
  function idioma(l, guarda) {
    l = l === "en" ? "en" : "es"; html.lang = html.dataset.lang = l;
    $$("[data-label-en]").forEach(e => { if (!e.dataset.labelEs) e.dataset.labelEs = e.getAttribute("aria-label"); e.setAttribute("aria-label", l === "en" ? e.dataset.labelEn : e.dataset.labelEs); });
    $$("[data-casa]").forEach(e => { e.href = (l === "en" ? "./?lang=en" : "./") + e.dataset.casa; }); $$("[data-otra]").forEach(e => { e.href = e.dataset.otra + (l === "en" ? "?lang=en" : ""); });
    if (guarda) { try { localStorage.setItem("lang", l); } catch (e) {} if (P) history.replaceState(history.state, "", url(P)); }
    if (P) { escena(); texto(); pared(); flechas(); } titulo();
  }
  $(".len").onclick = () => idioma(EN() ? "es" : "en", true);

  // fuera de pantalla no queda nada corriendo: el video se detiene enseguida y el visor suelta la tarjeta gráfica cuando ya quedó lejos
  if ("IntersectionObserver" in w) {
    const lejos = (f, r) => new IntersectionObserver(es => { if (!es[es.length - 1].isIntersecting && !d.fullscreenElement) f(); }, { rootMargin: r }).observe(esc);
    lejos(() => $$("video", esc).forEach(v => v.pause()), "0px");
    lejos(() => { if (!marco) return; const y = caja.offsetHeight, s = scrollY; modo = "mira"; escena(); if (s > caja.offsetTop) scrollTo({ top: s + caja.offsetHeight - y, behavior: "instant" }); }, "120% 0px");
  }
  d.addEventListener("visibilitychange", () => {
    if (d.hidden) { if (!d.pictureInPictureElement) $$("video", esc).forEach(v => v.pause()); return; }
    if (D && D.piezas.filter(sale).length !== V.length) { V = D.piezas.filter(sale); pared(); flechas(); }   // la pestaña quedó abierta y ya salió otra
  });

  idioma(U.searchParams.get("lang") || lee("lang") || (/^es/i.test(navigator.language || "es") ? "es" : "en"));
  fetch($("main").dataset.piezas).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(j => {
    D = j; V = D.piezas.filter(sale); abre(pedida(), null, true); caja.removeAttribute("aria-busy");
    const g = $(".mar img", esc), ya = () => { if (libre) return; libre = true; $$("img[data-s]").forEach(i => { i.src = i.dataset.s; i.removeAttribute("data-s"); }); flechas(); }; if (!g || g.complete) ya(); else { g.addEventListener("load", ya); g.addEventListener("error", ya); setTimeout(ya, 6000); } if (location.hash === "#muro") muro.scrollIntoView();
    w.__contenido = { V: () => V.map(p => p.i), P: () => P.i, modo: () => modo, listo: () => !!(marco && marco.parentNode.classList.contains("ya")) };
  }).catch(() => { caja.removeAttribute("aria-busy"); const p = el("p", "falla", T("No pude cargar las piezas. ", "The posts did not load. ")); p.setAttribute("role", "alert"); p.append(boton("lin", "", T("Recargar", "Reload"), () => location.reload())); caja.replaceChildren(p); });
})();
