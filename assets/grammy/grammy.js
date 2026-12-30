/* El mapa de los Grammy: filtros por departamento, año, género y artista, y la muestra oficial de cada obra. El audio solo sale al tocar «Escuchar». */
(function () {
  "use strict";
  const d = document, html = d.documentElement, $ = (s, e) => (e || d).querySelector(s), $$ = (s, e) => [...(e || d).querySelectorAll(s)];
  const AUDIO = "https://audio-ssl.itunes.apple.com/itunes-assets/", TIENDA = "https://music.apple.com/", Y0 = 2000, Y1 = 2026, DE_A = 12;
  const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, EN = () => html.dataset.lang === "en", T = (a, b) => EN() ? b : a;
  const calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches); html.classList.toggle("calma", calma);
  const el = (n, c, x) => { const e = d.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const sv = (n, a) => { const e = d.createElementNS("http://www.w3.org/2000/svg", n); for (const k in a) e.setAttribute(k, a[k]); return e; };

  let D = null, F = { d: null, y: null, h: null, g: null, a: null }, van = DE_A, reloj = 0, suena = -1, ultima = -1, encima = null, K = 1;
  const svg = $(".mapa svg"), cta = $(".cuenta"), bar = $(".barras"), gen = $(".gen"), est = $(".est"), lista = $(".lista"), mas = $("[data-mas]"), toca = $(".toca"), au = $("audio");

  /* ---------- idioma: el mismo que se eligió en el portafolio ---------- */
  function idioma(l, guarda) {
    l = l === "en" ? "en" : "es"; html.lang = html.dataset.lang = l;
    $$("[data-label-en]").forEach(e => { if (!e.dataset.labelEs) e.dataset.labelEs = e.getAttribute("aria-label"); e.setAttribute("aria-label", l === "en" ? e.dataset.labelEn : e.dataset.labelEs); });
    $$("[data-casa]").forEach(e => { e.href = (l === "en" ? "./?lang=en" : "./") + e.dataset.casa; }); $$("[data-lang-link]").forEach(e => { e.href = "mapas.html" + (l === "en" ? "?lang=en" : ""); });
    d.title = T("¿De dónde salen los Grammy de Colombia?", "Where do Colombia’s Grammys come from?") + " · Miguel Cubillos";
    if (guarda) { try { localStorage.setItem("lang", l); } catch (e) {} const u = new URL(location.href); l === "en" ? u.searchParams.set("lang", "en") : u.searchParams.delete("lang"); history.replaceState(null, "", u); }
    if (D) { arma(); pinta(); if (suena >= 0) ficha(); }
  }

  /* ---------- filtros ---------- */
  // obra: [año, obra, categoría, categoría en inglés, género, ¿Grammy?, nota, nota en inglés, [[artista, lugar]], audio, tienda, canción que suena]
  const luga = a => a[8].filter(c => c[1] >= 0).map(c => c[1]), radio = n => n ? 3.4 * Math.sqrt(n) + 1.6 : 0, CI = [];
  const deps = a => a[8].filter(c => c[1] >= 0).map(c => D.lu[c[1]][1]);
  const pasa = (a, x) => { const f = Object.assign({}, F, x); return (f.d === null || deps(a).includes(f.d)) && (f.y === null || a[0] === f.y) && (f.h === null || a[0] <= f.h) && (f.g === null || a[4] === f.g) && (f.a === null || a[8].some(c => c[0] === f.a)); };
  const cuentan = (l, f) => { const o = new Map(); l.forEach(a => new Set(f(a)).forEach(k => o.set(k, (o.get(k) || 0) + 1))); return o; };
  const premios = n => n + " " + (n === 1 ? T("premio", "award") : T("premios", "awards"));
  const hay = () => Object.values(F).some(v => v !== null);

  /* ---------- lo que no cambia con los filtros ---------- */
  function arma() {
    if (!svg.firstChild) {
      D.dp.forEach((p, i) => { const e = sv("path", { class: "dp", d: p.p, "data-d": i }); svg.append(e); });
      const g = sv("g", { class: "circulos" }); [...cuentan(D.p, luga)].sort((a, b) => b[1] - a[1]).forEach(x => { const l = D.lu[x[0]]; g.append(CI[x[0]] = sv("circle", { class: "mu", cx: l[2], cy: l[3], r: 0, "data-d": l[1] })); }); svg.append(g, sv("g", { class: "cifra" }));
      const n = sv("text", { class: "mn", x: 12, y: 112 }); ["San Andrés y", "Providencia"].forEach(x => { const s = sv("tspan", { x: 12, dy: "1.2em" }); s.textContent = x; n.append(s); }); svg.append(n);
      const mide = () => { const k = svg.getScreenCTM(); if (!k) return; const n = Math.min(2.2, Math.max(.9, 1 / k.a)); if (Math.abs(n - K) < .01) return; K = n; svg.style.setProperty("--k", K.toFixed(3)); if (d.body.dataset.listo) pinta(); }; mide(); new ResizeObserver(mide).observe(svg);   // la letra del mapa mide lo mismo en cualquier pantalla
      for (let y = Y0; y <= Y1; y++) { const s = el("span"); s.dataset.y = y; s.append(el("i", "g"), el("i")); bar.append(s); }
    }
    gen.replaceChildren(...[[T("Todos", "All"), null]].concat(D.ge.map((g, i) => [g[EN() ? 1 : 0], i])).map(x => { const b = el("button", "", x[0]); b.type = "button"; b.dataset.g = x[1] === null ? "" : x[1]; return b; }));
    const top = (k, m, nom) => { const l = [...m].sort((a, b) => b[1] - a[1]).slice(0, 8), mx = l[0][1];
      $(`[data-top=${k}]`).replaceChildren(...l.map(x => { const b = el("button", "fi"), p = el("progress"); b.type = "button"; b.dataset.k = k; b.dataset.v = x[0]; p.max = mx; p.value = x[1]; p.setAttribute("aria-hidden", "true"); b.append(el("span", "", nom(x[0])), el("b", "", x[1]), p); return b; })); };
    top("d", cuentan(D.p, deps), i => D.dp[i].n); top("a", cuentan(D.p, a => a[8].map(c => c[0])), x => x); top("g", cuentan(D.p, a => [a[4]]), i => D.ge[i][EN() ? 1 : 0]);
  }

  function dice(i) {                                       // la cifra grande: lo elegido o el departamento que se está señalando
    const l = i === null ? D.p.filter(a => pasa(a)) : D.p.filter(a => pasa(a, { d: i })), q = [i === null ? F.d === null ? "" : D.dp[F.d].n : D.dp[i].n];
    if (i === null) { if (F.a) q.push(F.a); if (F.g !== null) q.push(D.ge[F.g][EN() ? 1 : 0]); }
    if (F.y !== null) q.push(F.y); else if (F.h !== null && F.h >= Y0) q.push(T("hasta ", "up to ") + F.h);
    $("b", cta).textContent = l.length; $("span", cta).replaceWith(el("span", "", (l.length === 1 ? T("premio", "award") : T("premios", "awards")) + (q.filter(Boolean).length ? " · " + q.filter(Boolean).join(" · ") : "")));
  }

  function pinta() {
    const L = D.p.filter(a => pasa(a)), S = D.p.filter(a => pasa(a, { d: null })), cd = cuentan(S, deps), cl = cuentan(S, luga);
    $$(".dp", svg).forEach(e => { const i = +e.dataset.d, n = cd.get(i) || 0; e.classList.toggle("con", n > 0); e.classList.toggle("on", F.d === i);
      if (n || F.d === i) { e.setAttribute("tabindex", "0"); e.setAttribute("role", "button"); e.setAttribute("aria-pressed", F.d === i); e.setAttribute("aria-label", D.dp[i].n + ", " + premios(n)); } else ["tabindex", "role", "aria-pressed", "aria-label"].forEach(k => e.removeAttribute(k)); });
    const g = $(".cifra", svg), son = suena >= 0 ? luga(D.p[suena]) : [], ya = []; g.replaceChildren();
    CI.map((e, i) => [e, i, cl.get(i) || 0]).sort((a, b) => b[2] - a[2]).forEach(([e, i, n]) => { const l = D.lu[i], no = F.d !== null && l[1] !== F.d; e.setAttribute("r", radio(n).toFixed(1)); e.classList.toggle("no", no);
      if (son.includes(i)) g.append(sv("circle", { class: "onda", cx: l[2], cy: l[3], r: Math.max(9, radio(n)).toFixed(1) }));
      // la cifra sale si cabe en su círculo y no choca con otra: 20 y 23 pegados se leerían como un año
      if (n >= 9 && !no && radio(n) >= 7.4 * K && !ya.some(q => Math.abs(q[2] - l[2]) < 21 * K && Math.abs(q[3] - l[3]) < 15 * K)) { ya.push(l); const t = sv("text", { class: "mt", x: l[2], y: l[3] + 1 }); t.textContent = n; g.append(t); } });
    // años: rojo Latin Grammy, blanco Grammy
    const A = D.p.filter(a => pasa(a, { y: null, h: null })), py = {}; A.forEach(a => { (py[a[0]] = py[a[0]] || [0, 0])[a[5]]++; }); const mx = Math.max(1, ...Object.values(py).map(v => v[0] + v[1]));
    bar.classList.toggle("f", F.y !== null || F.h !== null);
    $$("span", bar).forEach(s => { const y = +s.dataset.y, v = py[y] || [0, 0]; s.children[0].style.height = v[1] / mx * 90 + "%"; s.children[1].style.height = v[0] / mx * 90 + "%"; s.classList.toggle("on", F.y === y || (F.h !== null && y <= F.h)); });
    bar.setAttribute("aria-valuenow", F.y || Y0 - 1); bar.setAttribute("aria-valuetext", F.y ? F.y + ", " + premios(L.length) : T("Todos los años", "All years"));
    const cg = cuentan(D.p.filter(a => pasa(a, { g: null })), a => [a[4]]);
    $$("button", gen).forEach(b => { const v = b.dataset.g === "" ? null : +b.dataset.g; b.setAttribute("aria-pressed", F.g === v); b.disabled = v !== null && F.g !== v && !cg.get(v); });
    $$(".fi").forEach(b => { const k = b.dataset.k; b.setAttribute("aria-pressed", String(F[k]) === b.dataset.v); });
    dice(encima);
    const q = [F.d !== null && D.dp[F.d].n, F.a, F.g !== null && D.ge[F.g][EN() ? 1 : 0], F.y || (F.h !== null && F.h >= Y0 && T("hasta ", "up to ") + F.h)].filter(Boolean);
    est.replaceChildren(el("span", "", premios(L.length) + (q.length ? " · " + q.join(" · ") : ""))); if (hay()) { const b = el("button", "lin", T("Ver todo", "Show all")); b.type = "button"; b.dataset.todo = ""; est.append(b); }
    obras(L);
  }

  function obras(L) {
    const V = L.slice().reverse(); lista.replaceChildren(...V.slice(0, van).map(fila)); if (!V.length) lista.append(el("p", "nota", T("No encontré premios con ese filtro.", "I found no awards with that filter.")));
    mas.hidden = V.length <= van; mas.textContent = T("Ver más, faltan ", "Show more, ") + (V.length - van) + T("", " left");
  }
  const plano = s => s.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  function fila(a) {
    const i = D.p.indexOf(a), r = el("article", "pr" + (i === suena ? " on" : "")), c = el("div"), h = el("h3", "", a[1]), o = el("div", "o"), p = el("p"), nota = a[EN() ? 7 : 6]; r.dataset.i = i;
    if (a[5]) h.append(el("span", "us", "GRAMMY"));
    p.append(el("b", "", a[8].map(x => x[0]).join(", ")), nota ? ` (${nota})` : "");
    const lu = [...new Set(luga(a).map(i => D.lu[i][0]).concat(a[8].some(x => x[1] < 0) ? T(a[8].length > 1 ? "y nacido fuera del país" : "Nació fuera del país", a[8].length > 1 ? "and born abroad" : "Born abroad") : []))].join(", ").replace(", y ", " y ").replace(", and ", " and ");
    c.append(h, p, el("p", "", a[EN() ? 3 : 2] + " · " + lu));
    if (a[9] && plano(a[11].replace(/ [([]feat.*/i, "")) !== plano(a[1])) c.append(el("p", "", T("Suena: ", "You hear: ") + a[11]));
    if (a[9]) { const b = el("button", "b" + (i === suena ? "" : " hueco"), i === suena ? T("Parar", "Stop") : T("Escuchar", "Listen")); b.type = "button"; b.dataset.oir = i; b.setAttribute("aria-label", b.textContent + ": " + a[1]); o.append(b);
      if (a[10]) { const l = el("a", "lin", T("En Apple Music", "On Apple Music")); l.href = TIENDA + a[10]; l.target = "_blank"; l.rel = "noopener"; o.append(l); } r.append(el("span", "y", a[0]), c, o); }
    else r.append(el("span", "y", a[0]), c, el("span", "sin", T("Sin muestra", "No preview")));
    return r;
  }

  /* ---------- sonido ---------- */
  function ficha() { const a = D.p[suena]; $("b", toca).textContent = a[11] || a[1]; $(".to-t span", toca).textContent = a[8].map(c => c[0]).join(", ") + " · " + a[0]; const l = $("a", toca); l.hidden = !a[10]; if (a[10]) l.href = TIENDA + a[10]; }
  function para() { if (suena < 0) return; au.pause(); suena = -1; toca.hidden = true; d.body.classList.remove("suena"); pinta(); }
  function oye(i) {
    if (i === suena) return para(); suena = ultima = i; $("progress", toca).value = 0; ficha(); toca.hidden = false; d.body.classList.add("suena"); pinta();
    au.src = AUDIO + D.p[i][9]; au.play().catch(e => { if (e.name !== "AbortError" && suena === i) $(".to-t span", toca).textContent = T("Esta muestra no está disponible ahora.", "This preview is not available right now."); });
  }
  au.addEventListener("ended", para); au.addEventListener("timeupdate", () => { if (au.duration) $("progress", toca).value = au.currentTime / au.duration; });
  function azar() { corta(); let l = D.p.map((a, i) => i).filter(i => D.p[i][9] && pasa(D.p[i]) && i !== ultima); if (!l.length) l = D.p.map((a, i) => i).filter(i => D.p[i][9] && i !== ultima); oye(l[Math.floor(Math.random() * l.length)]); }

  /* ---------- años ---------- */
  const bc = $("[data-corre]"), textoCorre = bc.innerHTML;
  function corta() { if (!reloj) return; clearInterval(reloj); reloj = 0; bc.innerHTML = textoCorre; if (F.h >= Y1) F.h = null; }
  function corre() { if (reloj) { corta(); return pinta(); } F.y = null; F.h = Y0; bc.textContent = T("Pausar", "Pause"); pinta(); reloj = setInterval(() => { F.h++; if (F.h >= Y1) corta(); pinta(); }, 700); }
  function anio(y) { corta(); F.h = null; F.y = y; van = DE_A; pinta(); }
  let tira = null;
  const cual = x => { const r = bar.getBoundingClientRect(); return Math.min(Y1, Math.max(Y0, Y0 + Math.floor((x - r.left) / r.width * (Y1 - Y0 + 1)))); };
  bar.addEventListener("pointerdown", e => { if (e.button) return; const y = cual(e.clientX); tira = { y0: F.y, y, movio: false }; try { bar.setPointerCapture(e.pointerId); } catch (x) {} if (e.pointerType === "mouse") anio(y); });
  bar.addEventListener("pointermove", e => { if (!tira) return; const y = cual(e.clientX); if (y !== tira.y) { tira.y = y; tira.movio = true; anio(y); } });
  bar.addEventListener("pointerup", () => { if (!tira) return; const t = tira; tira = null; if (!t.movio) anio(t.y0 === t.y ? null : t.y); });
  bar.addEventListener("pointercancel", () => { tira = null; });
  bar.addEventListener("keydown", e => { const k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (k) { e.preventDefault(); anio(F.y === null ? k > 0 ? Y0 : Y1 : Math.min(Y1, Math.max(Y0, F.y + k))); } else if (e.key === "Home" || e.key === "Escape") { e.preventDefault(); anio(null); } });

  /* ---------- mandos ---------- */
  const elige = (k, v) => { corta(); F[k] = F[k] === v ? null : v; van = DE_A; encima = null; pinta(); };
  svg.addEventListener("click", () => {});                                              // Safari solo avisa el toque en un dibujo si el dibujo mismo escucha
  d.addEventListener("click", e => {
    if (e.target.closest(".len")) return idioma(EN() ? "es" : "en", true); if (!D) return; const q = s => e.target.closest(s); let b;
    if (q("[data-azar]")) azar(); else if (q("[data-para]")) para(); else if (q("[data-corre]")) corre(); else if (q("[data-todo]")) { corta(); F = { d: null, y: null, h: null, g: null, a: null }; van = DE_A; pinta(); $("button", gen).focus({ preventScroll: true }); }
    else if (b = q("[data-oir]")) { const i = +b.dataset.oir; oye(i); const n = $(`[data-oir="${i}"]`); if (n) n.focus({ preventScroll: true }); }
    else if (b = q(".dp,.mu")) elige("d", +b.dataset.d); else if (b = q(".gen button")) { corta(); F.g = b.dataset.g === "" ? null : +b.dataset.g; van = DE_A; pinta(); }
    else if (q("[data-mas]")) { const n = van; van += DE_A * 2; pinta(); const x = lista.children[n]; if (x && $("button,a", x)) $("button,a", x).focus({ preventScroll: true }); }
    else if (b = q(".fi")) { const v = b.dataset.k === "a" ? b.dataset.v : +b.dataset.v, ya = F[b.dataset.k] === v; corta(); F = { d: null, y: null, h: null, g: null, a: null }; if (!ya) F[b.dataset.k] = v; van = DE_A; pinta(); if (!ya) $(".dos").scrollIntoView({ behavior: calma ? "auto" : "smooth" }); }
  });
  svg.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("dp")) { e.preventDefault(); elige("d", +e.target.dataset.d); } });
  svg.addEventListener("pointerover", e => { if (e.pointerType !== "mouse" || !D) return; const p = e.target.closest(".dp,.mu"); encima = p ? +p.dataset.d : null; dice(encima); });
  svg.addEventListener("pointerleave", () => { if (encima !== null) { encima = null; dice(null); } });

  const q = new URLSearchParams(location.search).get("lang"); idioma(q || lee("lang") || ((navigator.language || "es").slice(0, 2) === "es" ? "es" : "en"));
  fetch($("[data-datos]").dataset.datos).then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { D = j; const i = D.dp.findIndex(x => x.n === new URLSearchParams(location.search).get("d")); if (i >= 0) F.d = i; arma(); pinta(); d.body.dataset.listo = "1"; })
    .catch(() => { est.textContent = T("No se pudo cargar el mapa. Recarga la página.", "The map could not load. Reload the page."); });
})();
