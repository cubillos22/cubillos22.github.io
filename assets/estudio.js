/* Estudio: idioma, tema, cordón, linterna, índice y scroll. */
(() => {
  const d = document, html = d.documentElement; 
  /* ---------- la portada ya se vio: el resto se acomoda sección por sección, no todo en un tirón ---------- */
  const cola = [...d.querySelectorAll("main>:nth-child(n+3)")];
  const suelta = () => { if (!html.classList.contains("frio")) return; html.classList.remove("frio"); cola.length = 0; dispatchEvent(new Event("resize")); };
  if (location.hash.length > 1 || scrollY > 120 || !("contentVisibility" in html.style)) html.classList.remove("frio");
  else {
    const paso = () => { const s = cola.shift(); if (!s) return suelta(); s.classList.add("listo"); requestAnimationFrame(() => setTimeout(paso, 0)); };
    requestAnimationFrame(() => setTimeout(paso, 0)); addEventListener("beforeprint", suelta);
    d.addEventListener("click", e => { if (e.target.closest && e.target.closest('a[href^="#"]')) suelta(); }, true);   // un salto necesita las alturas de verdad
  }
  const reduce = document.documentElement.classList.contains("calm");   // lo fija el script del <head>: sistema + eleccion guardada
  const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const store = {
    get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- idioma ---------- */
  const ATTRS = ["alt", "label", "title"];
  const real = a => a === "label" ? "aria-label" : a;
  const biEls = [...d.querySelectorAll(ATTRS.map(a => `[data-${a}-en]`).join(","))];
  biEls.forEach(el => ATTRS.forEach(a => { if (el.dataset[a + "En"] !== undefined && el.dataset[a + "Es"] === undefined) el.dataset[a + "Es"] = el.getAttribute(real(a)) || ""; }));
  const titleEl = d.querySelector("title"), descEl = d.querySelector('meta[name="description"]');
  function setLang(l, o = {}) {
    if (l !== "es" && l !== "en") l = "es";
    const apply = () => {
      html.lang = l; html.dataset.lang = l;
      biEls.forEach(el => ATTRS.forEach(a => { const v = el.dataset[a + (l === "en" ? "En" : "Es")]; if (v !== undefined) el.setAttribute(real(a), v); }));
      if (titleEl && titleEl.dataset[l]) d.title = titleEl.dataset[l];
      if (descEl && descEl.dataset[l]) descEl.setAttribute("content", descEl.dataset[l]);
      d.querySelectorAll(".lang-toggle").forEach(b => b.setAttribute("aria-pressed", String(l === "en")));
      d.dispatchEvent(new CustomEvent("estudio:lang", { detail: l }));
    };
    if (o.save) store.set("lang", l);
    if (o.url !== false) { const u = new URL(location.href); l === "en" ? u.searchParams.set("lang", "en") : u.searchParams.delete("lang"); history.replaceState(null, "", u); }
    if (o.animate && !reduce) { html.classList.add("is-switching"); setTimeout(() => { apply(); html.classList.remove("is-switching"); }, 200); }
    else apply();
  }
  const q = new URLSearchParams(location.search).get("lang");
  const nav = (navigator.languages || [navigator.language || "es"])[0] || "es";
  setLang(q || store.get("lang") || (/^es/i.test(nav) ? "es" : "en"), { url: false });
  d.querySelectorAll(".lang-toggle").forEach(b => b.addEventListener("click", () => setLang(html.dataset.lang === "en" ? "es" : "en", { save: true, animate: true })));

  /* ---------- lámpara de ideas = tema ---------- */
  const themeMeta = d.querySelector('meta[name="theme-color"]');
  const pullBtns = d.querySelectorAll("[data-lamp]");
  function setLight(on, o = {}) {
    html.dataset.theme = on ? "light" : "dark";
    const mapLight = d.querySelector(".hero-map .lit"); if (mapLight && on) mapLight.style.clipPath = "";
    html.classList.toggle("lamp-on", on);
    pullBtns.forEach(b => b.setAttribute("aria-pressed", String(on)));
    if (themeMeta) themeMeta.setAttribute("content", on ? "#ffffff" : "#0b0b0b");
    if (o.save) store.set("light", on ? "1" : "0");
    syncLightLabels();
  }
  function syncLightLabels() {
    const on = html.dataset.theme === "light", en = html.dataset.lang === "en";
    const label = en ? (on ? "Dark mode" : "Light mode") : (on ? "Modo oscuro" : "Modo claro");
    pullBtns.forEach(b => {
      const text = b.classList.contains("lamp-pull") ? (en ? "Pull the cord: " : "Hala el cordón: ") + label.toLowerCase() : label;
      b.setAttribute("aria-label", text); b.title = text;
    });
  }
  d.addEventListener("estudio:lang", syncLightLabels);
  const saved = store.get("light");
  setLight(saved ? saved === "1" : !matchMedia("(prefers-color-scheme: dark)").matches);
  // ink fill: el tema nuevo se abre en círculo desde el interruptor (View Transitions); sin soporte, cambia de una
  const toggleLight = src => {
    const on = !html.classList.contains("lamp-on"), go = () => setLight(on, { save: true });
    if (reduce || !d.startViewTransition) return go();
    const r = src && src.getBoundingClientRect ? src.getBoundingClientRect() : null;
    const x = r ? r.left + r.width / 2 : innerWidth / 2, y = r ? r.top + r.height / 2 : 0;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    html.classList.add("vt-run");
    const vt = d.startViewTransition(go);
    vt.ready.then(() => html.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
      { duration: 620, easing: "cubic-bezier(.77,0,.175,1)", pseudoElement: "::view-transition-new(root)" })).catch(() => {});
    vt.finished.finally(() => html.classList.remove("vt-run"));
  };
  const bulb = d.querySelector(".lamp .bulb");
  pullBtns.forEach(b => b.addEventListener("click", () => { if (b.dataset.dragged === "1") { b.dataset.dragged = ""; return; } toggleLight(b.classList.contains("lamp-pull") && bulb ? bulb : b); }));
  // el cordón se estira al arrastrar (con amortiguación) y vuelve con resorte
  const cord = d.querySelector(".lamp-pull");
  if (cord) {
    const str = cord.querySelector(".str"), bead = cord.querySelector(".bead");
    let y0 = null, pulled = 0;
    const set = px => { str.style.transform = `scaleY(${(66 + px) / 66})`; bead.style.transform = `translateY(${px}px)`; };
    cord.addEventListener("pointerdown", e => { y0 = e.clientY; pulled = 0; cord.setPointerCapture(e.pointerId); html.classList.add("is-pulling"); str.style.transition = bead.style.transition = "none"; });
    cord.addEventListener("pointermove", e => { if (y0 === null) return; const raw = Math.max(0, e.clientY - y0); pulled = raw < 40 ? raw : 40 + (raw - 40) * .25; set(pulled); });
    const end = () => {
      if (y0 === null) return; y0 = null; html.classList.remove("is-pulling");
      str.style.transition = bead.style.transition = reduce ? "none" : "transform .55s cubic-bezier(.34,1.56,.64,1)";
      set(0);
      if (pulled > 16) { cord.dataset.dragged = "1"; toggleLight(bulb || cord); }
    };
    cord.addEventListener("pointerup", end); cord.addEventListener("pointercancel", end);
  }

  /* ---------- puntero compartido ---------- */
  const m = { x: innerWidth * .7, y: innerHeight * .45, moved: false };
  addEventListener("pointermove", e => { m.x = e.clientX; m.y = e.clientY; m.moved = true; }, { passive: true });

  const lit = d.querySelector(".hero-map .lit");
  let litRect = null;
  const measure = () => { const r = lit ? lit.getBoundingClientRect() : null; litRect = r ? {left:r.left, top:r.top + scrollY, width:r.width, height:r.height} : null; };
  addEventListener("resize", measure);
  new ResizeObserver(measure).observe(d.querySelector(".hero"));
  measure();
  const lp = { lx: 55, ly: 42 };
  const peek = d.querySelector(".peek"), peekImg = peek && peek.querySelector("img");
  const pp = { x: m.x, y: m.y };
  // vista previa junto al cursor: la foto del tema y, si uno se queda, sus piezas. Con menos movimiento sale igual, quieta y sin pasar fotos
  // En la lista de temas sale al lado, sin tapar los otros nombres, y las piezas de atrás se atenúan; en las entradas sale encima del cursor
  let peekT = 0, peekN = 0, listas = {}, donde = null;
  const sitio = () => {
    const w = peek.offsetWidth, L = donde; let x = m.x + 24, y = m.y - w - 26;
    if (L) { x = L.right + 16 + (m.x - L.left) * .1; y = m.y - w / 2; } else if (y < 12) y = m.y + 28;
    return [Math.min(x, innerWidth - w - 12), clamp(y, 12, innerHeight - w - 12)];
  };
  const trae = s => listas[s] || (listas[s] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(s); i.onerror = () => { delete listas[s]; no(); }; i.src = s; }));
  const oculta = () => { peekN++; clearTimeout(peekT); peek.classList.remove("is-on"); d.querySelectorAll(".is-asoma").forEach(x => x.classList.remove("is-asoma")); };
  if (peek && fine) d.querySelectorAll("[data-peek]").forEach(row => {
    const F = [row.dataset.peek].concat((row.dataset.peekMas || "").split(" ").filter(Boolean));
    row.addEventListener("pointerenter", e => {
      if (e.pointerType === "touch" || row.getAttribute("aria-selected") === "true") return;
      const seguia = peek.classList.contains("is-on"), idx = row.closest(".idx"); oculta(); const yo = peekN; m.x = e.clientX; m.y = e.clientY; donde = idx && row.parentNode.getBoundingClientRect(); if (!seguia) [pp.x, pp.y] = sitio();
      row.parentNode.querySelectorAll("[data-peek]").forEach(o => trae(o.dataset.peek).catch(() => {}));   // las demás de la lista quedan listas
      const pasa = i => trae(F[i]).then(s => { if (yo !== peekN) return; peekImg.src = s; peek.classList.add("is-on"); if (idx) idx.classList.add("is-asoma"); if (F[1] && !reduce) peekT = setTimeout(pasa, 1000, (i + 1) % F.length); }, () => {});
      pasa(0);
    });
    row.addEventListener("pointerleave", oculta); row.addEventListener("click", oculta);
  });

  d.addEventListener("estudio:lang", measure);
  d.fonts.ready.then(measure);
  let running = true, frameId;
  d.addEventListener("visibilitychange", () => { running = !d.hidden; cancelAnimationFrame(frameId); if (running) frameId = requestAnimationFrame(frame); });
  function frame() {
    if (!running) return;
    if (lit && !reduce && fine && !html.classList.contains("lamp-on")) {
      if (!litRect) measure();
      const tx = clamp((m.x - litRect.left) / litRect.width * 100, -20, 120), ty = clamp((m.y + scrollY - litRect.top) / litRect.height * 100, -20, 120);
      lp.lx = lerp(lp.lx, m.moved ? tx : 55, .12); lp.ly = lerp(lp.ly, m.moved ? ty : 42, .12);
      lit.style.setProperty("--lx", lp.lx.toFixed(1) + "%"); lit.style.setProperty("--ly", lp.ly.toFixed(1) + "%");
    }
    if (peek && peek.classList.contains("is-on")) {
      const kp = reduce ? 1 : 1 - Math.exp(-Math.min(50, performance.now() - (pp.h || 0)) / 75); pp.h = performance.now(); const [sx, sy] = sitio(); pp.x = lerp(pp.x, sx, kp); pp.y = lerp(pp.y, sy, kp);
      peek.style.transform = `translate3d(${pp.x}px,${pp.y}px,0)`;
    }
    updateScroll();
    frameId = requestAnimationFrame(frame);
  }
  frameId = requestAnimationFrame(frame);

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -32px 0px" });
  d.querySelectorAll("[data-split], .reveal-img").forEach(el => {
    if (!reduce) { el.classList.add("will-reveal"); io.observe(el); }
  });

  /* ---------- videos: solo corren a la vista ---------- */
  const pio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { pio.unobserve(e.target); e.target.poster = e.target.dataset.poster; } }), { rootMargin: "700px 0px" });
  d.querySelectorAll("video[data-poster]").forEach(v => pio.observe(v));
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting && !reduce) { if (v.preload === "none") v.preload = "auto"; const p = v.play(); p && p.catch(() => {}); } else v.pause();
  }), { threshold: .3 });
  d.querySelectorAll("video[data-autoplay]").forEach(v => { v.muted = true; vio.observe(v); });

  /* ---------- cabecera, progreso y área activa ---------- */
  const top = d.querySelector(".top"), prog = d.querySelector(".progress"); let lastY = scrollY, ticking = false;
  let scrollHeight = html.scrollHeight;
  // el menú marca el capítulo donde vas; en computador se queda fijo, menos en la bajada, que ocupa toda la pantalla
  const caps = [...d.querySelectorAll('.top nav a[href^="#"]')].map(a => ({ a, s: d.getElementById(a.hash.slice(1)), y: 0 })).filter(c => c.s), fijo = matchMedia("(min-width:1061px) and (min-height:640px)");
  const zs = d.getElementById("bajada"), pin = { a: 1e9, b: 0 }, mide = () => { scrollHeight = html.scrollHeight; if (zs) { const r = zs.getBoundingClientRect(); pin.a = r.top + scrollY; pin.b = pin.a + r.height - innerHeight * .6; } caps.forEach(c => { c.y = c.s.getBoundingClientRect().top + scrollY; }); };
  const capitulo = y => { let on = null; for (const c of caps) if (c.y <= y + innerHeight * .4) on = c; if (caps.on === on) return; caps.on = on; caps.forEach(c => c === on ? c.a.setAttribute("aria-current", "true") : c.a.removeAttribute("aria-current")); };
  mide(); new ResizeObserver(() => { mide(); ticking = true; }).observe(d.body);
  addEventListener("scroll", () => { ticking = true; }, { passive: true });
  function updateScroll() {
    if (!ticking) return;
    const y = scrollY;
    top.classList.toggle("is-scrolled", y > 24);
    if (y !== lastY || y <= 500) top.classList.toggle("is-hidden", y > lastY && y > 500 && (!fijo.matches || (y > pin.a && y < pin.b)) && !d.querySelector("dialog[open]") && !top.contains(d.activeElement));
    lastY = y; ticking = false; capitulo(y);
    if (prog) prog.style.transform = `scaleX(${clamp(y / Math.max(1, scrollHeight - innerHeight), 0, 1)})`;
  }
  const areaLinks = new Map([...d.querySelectorAll(".areas-nav a")].map(a => [a.getAttribute("href").slice(1), a]));
  if (areaLinks.size) {
    const aio = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { areaLinks.forEach(a => a.classList.remove("is-active")); const a = areaLinks.get(e.target.id); a && a.classList.add("is-active"); }
    }), { rootMargin: "-40% 0px -55% 0px" });
    areaLinks.forEach((a, id) => { const s = d.getElementById(id); s && aio.observe(s); });
  }
  window.Estudio = { setLang, setLight };
})();

/* WhatsApp: el número va invertido en data-wa; aquí se arma el enlace con un mensaje en el idioma de la página */
(function(){const els=document.querySelectorAll("[data-wa]");if(!els.length)return;
const set=()=>{const en=document.documentElement.dataset.lang==="en";
const msg=en?"Hi Miguel, I saw your portfolio and I would like to talk about a GIS project.":"Hola Miguel, vi tu portafolio y quiero hablarte de un proyecto SIG.";
els.forEach(a=>{const n=(a.dataset.wa||"").split("").reverse().join("");const m=(en?a.dataset.waMsgEn:a.dataset.waMsg)||msg;if(/^\d{10,15}$/.test(n))a.href="https://wa.me/"+n+"?text="+encodeURIComponent(m)})};
set();document.addEventListener("estudio:lang",set)})();
