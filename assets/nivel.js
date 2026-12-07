/* Nivel · edición 24: archivo en acordeón, filtro de casos, scroll fijo, armador de mensaje
   y las microinteracciones con nombre (tecla X). Lo que sigue al cursor solo corre con mouse y sin "reducir movimiento". */
(() => {
  const d = document, html = d.documentElement;
  const reduce = document.documentElement.classList.contains("calm");   // lo fija el script del <head>: sistema + eleccion guardada
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const $$ = (s, r = d) => [...r.querySelectorAll(s)];
  const en = () => html.dataset.lang === "en";
  const EASE = "cubic-bezier(.23,1,.32,1)";

  /* ---------- menú para móvil ---------- */
  const menuBtn = d.querySelector("[data-menu]");
  if (menuBtn) {
    const setMenu = on => { html.classList.toggle("menu-open", on); menuBtn.setAttribute("aria-expanded", String(on)); };
    menuBtn.addEventListener("click", () => setMenu(!html.classList.contains("menu-open")));
    $$(".top nav a").forEach(a => a.addEventListener("click", () => setMenu(false)));
    addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });
    d.addEventListener("click", e => { if (html.classList.contains("menu-open") && !e.target.closest(".top")) setMenu(false); });
  }

  /* ---------- animaciones: el visitante decide (y se guarda) ---------- */
  const setMotion = v => { try { localStorage.setItem("motion", v); } catch (e) {} };
  $$("[data-motion]").forEach(b => b.addEventListener("click", () => { setMotion(reduce ? "1" : "0"); location.reload(); }));
  const note = d.querySelector(".motion-note");
  if (note) {
    let saved = null; try { saved = localStorage.getItem("motion"); } catch (e) {}
    if (saved === null && matchMedia("(prefers-reduced-motion: reduce)").matches) note.hidden = false;
    $$("[data-motion-set]", note).forEach(b => b.addEventListener("click", () => { setMotion(b.dataset.motionSet); if (b.dataset.motionSet === "1") location.reload(); else note.hidden = true; }));
  }

  /* ---------- archivo de trabajo: acordeón con enlaces profundos ---------- */
  const areas = $$(".archive .area");
  const btnOf = s => s.querySelector("[data-area]"), bodyOf = s => s.querySelector(".area-body");
  const isOpen = s => s.classList.contains("is-open");
  const openAll = d.querySelector("[data-open-all]");
  function syncAll() { if (openAll) openAll.setAttribute("aria-pressed", String(areas.length > 0 && areas.every(isOpen))); }
  function setOpen(sec, open, animate) {
    if (isOpen(sec) === open) return;
    const body = bodyOf(sec), btn = btnOf(sec);
    btn.setAttribute("aria-expanded", String(open));
    body.getAnimations().forEach(a => a.cancel());
    if (open) {
      sec.classList.add("is-open"); body.removeAttribute("hidden");
      if (animate && !reduce) body.animate([{ height: "0px", opacity: 0 }, { height: body.scrollHeight + "px", opacity: 1 }], { duration: 520, easing: EASE });
    } else {
      const done = () => { sec.classList.remove("is-open"); body.setAttribute("hidden", "until-found"); };
      if (animate && !reduce) body.animate([{ height: body.offsetHeight + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 380, easing: EASE }).finished.then(done, () => {});
      else done();
    }
    syncAll();
  }
  areas.forEach(sec => {
    const body = bodyOf(sec);
    body.setAttribute("hidden", "until-found");
    body.addEventListener("beforematch", () => setOpen(sec, true, false));   // buscar en la página abre el área
    btnOf(sec).addEventListener("click", () => {
      const open = !isOpen(sec);
      setOpen(sec, open, true);
      if (!open && sec.getBoundingClientRect().top < 0) sec.scrollIntoView({ block: "start" });
    });
  });
  if (openAll) openAll.addEventListener("click", () => { const open = !areas.every(isOpen); areas.forEach(s => setOpen(s, open, false)); });
  function goTo(id, smooth) {
    const el = id && d.getElementById(id); if (!el) return false;
    const sec = el.closest(".archive .area"); if (!sec) return false;
    if (!isOpen(sec)) setOpen(sec, true, false);
    requestAnimationFrame(() => el.scrollIntoView({ behavior: smooth && !reduce ? "smooth" : "auto", block: "start" }));
    return true;
  }
  const hashId = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; } };
  d.addEventListener("click", e => {
    const a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a || a.hasAttribute("data-wa") || a.hasAttribute("data-wab")) return;
    const id = decodeURIComponent(a.getAttribute("href").slice(1));
    if (goTo(id, true)) { e.preventDefault(); history.pushState(null, "", "#" + id); }
  });
  addEventListener("hashchange", () => goTo(hashId(), false));
  if (location.hash) goTo(hashId(), false);

  /* ---------- seis casos: filtro por entrada ---------- */
  const fBtns = $$(".case-filter [data-f]"), cases = $$(".case[data-entry]");
  function setFilter(k) {
    fBtns.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.f === k)));
    cases.forEach(c => c.classList.toggle("is-out", k !== "all" && c.dataset.entry !== k));
  }
  fBtns.forEach(b => b.addEventListener("click", () => setFilter(b.dataset.f)));
  $$(".entry-list a[data-entry]").forEach(a => a.addEventListener("click", () => setFilter(a.dataset.entry)));

  /* ---------- proceso: scroll fijo ---------- */
  const steps = $$(".pin-steps li"), shots = $$(".pin-stage img"), count = d.querySelector(".pin-count b");
  if (steps.length) {
    const act = i => { steps.forEach((s, k) => s.classList.toggle("is-on", k === i)); shots.forEach((s, k) => s.classList.toggle("is-on", k === i)); if (count) count.textContent = String(i + 1); };
    act(0);
    const pio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) act(steps.indexOf(e.target)); }), { rootMargin: "-48% 0px -48% 0px" });
    steps.forEach(s => pio.observe(s));
  }

  /* ---------- armador de mensaje ---------- */
  const brief = d.querySelector("[data-brief]");
  if (brief) {
    const out = brief.querySelector(".brief-out"), wa = brief.querySelector("[data-wab]"), mail = brief.querySelector("[data-brief-mail]"), copy = brief.querySelector("[data-brief-copy]");
    const base = mail ? mail.getAttribute("href").split("?")[0] : "";
    const join = (xs, e) => {
      if (xs.length < 2) return xs.join("");
      const last = xs[xs.length - 1], y = e ? "and" : (/^h?i(?!e)/i.test(last) ? "e" : "y");
      return xs.slice(0, -1).join(", ") + " " + y + " " + last;
    };
    const picked = g => $$(`.brief-g[data-g="${g}"] button[aria-pressed="true"]`, brief).map(b => b.dataset[en() ? "en" : "es"]);
    function text() {
      const e = en(), have = picked("have"), need = picked("need"), when = picked("when")[0];
      if (!have.length && !need.length && !when) return out.dataset[e ? "emptyEn" : "emptyEs"];
      let s = e ? "Hi Miguel, I saw your portfolio." : "Hola Miguel, vi tu portafolio.";
      if (have.length) s += (e ? " I have " : " Tengo ") + join(have, e) + ".";
      if (need.length) s += (e ? " I need " : " Necesito ") + join(need, e) + ".";
      if (when) s += (e ? " Timing: " : " Plazo: ") + when + ".";
      return s;
    }
    function sync() {
      const s = text(); out.textContent = s;
      if (wa) { const n = (wa.dataset.wab || "").split("").reverse().join(""); if (/^\d{10,15}$/.test(n)) wa.href = "https://wa.me/" + n + "?text=" + encodeURIComponent(s); }
      if (mail) mail.href = base + "?subject=" + encodeURIComponent(en() ? "GIS project" : "Proyecto SIG") + "&body=" + encodeURIComponent(s);
    }
    brief.addEventListener("click", e => {
      const b = e.target.closest(".brief-chips button"); if (!b) return;
      const g = b.closest(".brief-g"), on = b.getAttribute("aria-pressed") !== "true";
      if (g.hasAttribute("data-one")) $$("button", g).forEach(x => x.setAttribute("aria-pressed", "false"));
      b.setAttribute("aria-pressed", String(on)); sync();
    });
    if (copy) {
      const label = copy.innerHTML; let tm;
      copy.addEventListener("click", () => {
        const done = () => { copy.innerHTML = '<span lang="es">Copiado</span><span lang="en">Copied</span>'; clearTimeout(tm); tm = setTimeout(() => { copy.innerHTML = label; }, 1600); };
        const s = out.textContent;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(s).then(done, () => {});
        else { const r = d.createRange(); r.selectNodeContents(out); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); try { d.execCommand("copy"); done(); } catch (err) {} }
      });
    }
    d.addEventListener("estudio:lang", sync); sync();
  }

  /* ---------- tecla X: cada efecto muestra su nombre ---------- */
  const FX = {
    "hover reveal": ["Hover reveal", "Hover reveal"], "magnetic button": ["Botón magnético", "Magnetic button"], "tilt 3D": ["Tilt 3D", "3D tilt"],
    "spotlight": ["Spotlight", "Spotlight"], "underline draw": ["Underline draw", "Underline draw"], "gooey blob": ["Gooey blob", "Gooey blob"],
    "cursor swarm": ["Cursor swarm", "Cursor swarm"], "ink fill": ["Ink fill", "Ink fill"], "pinned scroll": ["Pinned scroll", "Pinned scroll"],
    "draggable cards": ["Draggable cards", "Draggable cards"]
  };
  const legend = d.querySelector(".fx-legend"), fxBtns = $$("[data-fx-toggle]");
  let tags = [];
  function drawTags() {
    tags.forEach(t => t.remove()); tags = [];
    $$("[data-fx]").forEach(el => {
      const r = el.getBoundingClientRect(); if (!r.width && !r.height) return;
      const name = FX[el.dataset.fx]; if (!name) return;
      const fixed = !!el.closest(".top"), t = d.createElement("span");
      t.className = "fx-tag"; t.textContent = name[en() ? 1 : 0];
      t.style.position = fixed ? "fixed" : "absolute";
      t.style.left = clamp(r.left + (fixed ? 0 : scrollX), 8, html.clientWidth - 150) + "px";
      t.style.top = (fixed ? r.bottom + 22 : r.top + scrollY - 20) + "px";
      d.body.appendChild(t); tags.push(t);
    });
  }
  function setFx(on) {
    html.classList.toggle("fx-on", on);
    fxBtns.forEach(b => b.setAttribute("aria-pressed", String(on)));
    if (legend) legend.hidden = !on;
    if (on) drawTags(); else { tags.forEach(t => t.remove()); tags = []; }
  }
  fxBtns.forEach(b => b.addEventListener("click", () => setFx(!html.classList.contains("fx-on"))));
  addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || d.querySelector("dialog[open]")) return;
    const tg = e.target, typing = tg && (tg.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName));
    if ((e.key === "x" || e.key === "X") && !typing) setFx(!html.classList.contains("fx-on"));
    else if (e.key === "Escape" && html.classList.contains("fx-on")) setFx(false);
  });
  addEventListener("resize", () => { if (html.classList.contains("fx-on")) drawTags(); });
  d.addEventListener("estudio:lang", () => { if (html.classList.contains("fx-on")) drawTags(); });

  if (!fine || reduce) return;   // de aquí en adelante, solo con mouse y con movimiento permitido

  /* ---------- botón magnético: el botón se mueve 0,3 y el texto 0,6 ---------- */
  $$("[data-magnet]").forEach(b => {
    const inner = d.createElement("span"); inner.className = "mag-in";
    while (b.firstChild) inner.appendChild(b.firstChild);
    b.appendChild(inner);
    b.addEventListener("pointermove", e => {
      const r = b.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
      b.style.transition = inner.style.transition = "transform .12s linear";
      b.style.transform = `translate(${(x * .3).toFixed(1)}px,${(y * .3).toFixed(1)}px)`;
      inner.style.transform = `translate(${(x * .3).toFixed(1)}px,${(y * .3).toFixed(1)}px)`;   // .3 del botón + .3 propio = .6
    });
    b.addEventListener("pointerleave", () => {
      b.style.transition = inner.style.transition = "transform .6s cubic-bezier(.34,1.56,.64,1)";
      b.style.transform = inner.style.transform = "";
    });
  });

  /* ---------- tilt 3D en las tarjetas de casos ---------- */
  $$(".case a").forEach(a => {
    const shot = a.querySelector("[data-tilt]"); if (!shot) return;
    a.addEventListener("pointermove", e => {
      const r = shot.getBoundingClientRect(), px = clamp((e.clientX - r.left) / r.width, 0, 1), py = clamp((e.clientY - r.top) / r.height, 0, 1);
      shot.classList.add("is-tilt");
      shot.style.transform = `rotateX(${((.5 - py) * 12).toFixed(2)}deg) rotateY(${((px - .5) * 12).toFixed(2)}deg) scale(1.02)`;
      shot.style.setProperty("--gx", (px * 100).toFixed(0) + "%"); shot.style.setProperty("--gy", (py * 100).toFixed(0) + "%");
    });
    a.addEventListener("pointerleave", () => { shot.classList.remove("is-tilt"); shot.style.transform = ""; });
  });

  /* ---------- spotlight: la luz sigue al cursor dentro de cada encargo ---------- */
  $$(".offer-grid li").forEach(li => li.addEventListener("pointermove", e => {
    const r = li.getBoundingClientRect();
    li.style.setProperty("--sx", (e.clientX - r.left).toFixed(0) + "px"); li.style.setProperty("--sy", (e.clientY - r.top).toFixed(0) + "px");
  }));

  /* ---------- cursor swarm: las fichas de habilidades se acercan al cursor ---------- */
  const skills = d.querySelector(".skills");
  if (skills) {
    const chips = $$(".swarm li", skills); let pts = [], raf = 0, mx = 0, my = 0;
    const measure = () => { chips.forEach(c => { c.style.transform = ""; }); pts = chips.map(c => { const r = c.getBoundingClientRect(); return { x: r.left + r.width / 2 + scrollX, y: r.top + r.height / 2 + scrollY }; }); };
    const tick = () => {
      raf = 0;
      chips.forEach((c, i) => {
        const dx = mx - pts[i].x, dy = my - pts[i].y, dist = Math.hypot(dx, dy), R = 170;
        if (dist > R) { if (c.style.transform) c.style.transform = ""; c.classList.remove("is-near"); return; }
        const k = Math.pow(1 - dist / R, 2) * 14 / Math.max(dist, 1);
        c.classList.add("is-near"); c.style.transform = `translate(${(dx * k).toFixed(1)}px,${(dy * k).toFixed(1)}px)`;
      });
    };
    skills.addEventListener("pointerenter", measure);
    skills.addEventListener("pointermove", e => { mx = e.pageX; my = e.pageY; if (!pts.length) measure(); if (!raf) raf = requestAnimationFrame(tick); });
    skills.addEventListener("pointerleave", () => { chips.forEach(c => { c.style.transform = ""; c.classList.remove("is-near"); }); });
    addEventListener("resize", () => { pts = []; });
  }

  /* ---------- draggable cards: las tarjetas de «Fuera del mapa» se pueden mover ---------- */
  const desk = d.querySelector("[data-desk]");
  if (desk) {
    let z = 1;
    $$("[data-drag]", desk).forEach(card => {
      const pos = { x: 0, y: 0 }; let st = null, moved = false;
      card.addEventListener("pointerdown", e => { if (e.button !== 0) return; st = { x: e.clientX - pos.x, y: e.clientY - pos.y }; moved = false; card.setPointerCapture(e.pointerId); });
      card.addEventListener("pointermove", e => {
        if (!st) return;
        const x = e.clientX - st.x, y = e.clientY - st.y;
        if (!moved && Math.hypot(x - pos.x, y - pos.y) < 5) return;
        moved = true; card.classList.add("is-drag", "is-moved"); card.style.zIndex = String(++z); card.style.transition = "none";
        const lim = desk.getBoundingClientRect(), c = card.getBoundingClientRect();
        pos.x = clamp(x, pos.x + (lim.left - c.left) - 40, pos.x + (lim.right - c.right) + 40);
        pos.y = clamp(y, pos.y + (lim.top - c.top) - 220, pos.y + (lim.bottom - c.bottom) + 60);
        card.style.transform = `translate(${pos.x.toFixed(0)}px,${pos.y.toFixed(0)}px)`;
      });
      const end = () => { if (!st) return; st = null; card.classList.remove("is-drag"); card.style.transition = ""; };
      card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
      card.addEventListener("click", e => { if (moved) { e.preventDefault(); moved = false; } }, true);
      card.addEventListener("dragstart", e => e.preventDefault());
      card._reset = () => { pos.x = pos.y = 0; card.style.transition = "transform .6s cubic-bezier(.34,1.56,.64,1)"; card.style.transform = ""; card.classList.remove("is-moved"); setTimeout(() => { card.style.transition = ""; }, 650); };
    });
    const tidy = d.querySelector("[data-desk-reset]");
    if (tidy) tidy.addEventListener("click", () => $$("[data-drag]", desk).forEach(c => c._reset()));
  }

  /* ---------- gooey blob: la gota roja del contacto persigue al cursor ---------- */
  const goo = d.querySelector(".goo"), contact = d.querySelector(".contact");
  if (goo && contact) {
    const dots = $$("span", goo).slice(1), P = dots.map(() => ({ x: 0, y: 0 }));
    const home = [[-.32, -.23], [.3, .2], [.12, -.36]], speed = [.1, .065, .04];
    let on = false, id = 0, tx = null, ty = null, t0 = performance.now();
    contact.addEventListener("pointermove", e => { const r = goo.getBoundingClientRect(); tx = e.clientX - (r.left + r.width / 2); ty = e.clientY - (r.top + r.height / 2); });
    contact.addEventListener("pointerleave", () => { tx = ty = null; });
    const frame = now => {
      if (!on) return;
      const size = goo.offsetWidth, t = (now - t0) / 1000, max = size * .62;
      dots.forEach((s, i) => {
        let gx = home[i][0] * size + Math.cos(t * (.5 + i * .17) + i * 2) * size * .05, gy = home[i][1] * size + Math.sin(t * (.6 + i * .13) + i) * size * .05;
        if (tx !== null) { const m = Math.hypot(tx, ty) || 1, k = Math.min(1, max / m) * (1 - i * .22); gx = tx * k; gy = ty * k; }
        P[i].x = lerp(P[i].x, gx, speed[i]); P[i].y = lerp(P[i].y, gy, speed[i]);
        s.style.transform = `translate(${P[i].x.toFixed(1)}px,${P[i].y.toFixed(1)}px)`;
      });
      id = requestAnimationFrame(frame);
    };
    new IntersectionObserver(es => { on = es[0].isIntersecting && !d.hidden; cancelAnimationFrame(id); if (on) id = requestAnimationFrame(frame); }, { threshold: 0 }).observe(contact);
    d.addEventListener("visibilitychange", () => { if (d.hidden) { on = false; cancelAnimationFrame(id); } });
  }
})();
