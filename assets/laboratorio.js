/* Laboratorio: las vistas previas aparecen cuando ya corren, y la tarjeta grande lleva una lámpara que sigue el cursor (o pasea sola). */
(() => {
  const d = document, html = d.documentElement;
  d.querySelectorAll(".lab-m video").forEach(v => v.addEventListener("playing", () => v.classList.add("is-on"), { once: true }));
  // corre la vista previa señalada o, si nadie señala, las dos más cercanas al centro de la pantalla: el resto espera quieto
  const vs = [...d.querySelectorAll(".lab-m video[data-lab]")], aVista = new Set(); let senal = null, espera = 0;
  const elegir = () => {
    const c = innerHeight / 2, orden = [...aVista].filter(v => v !== senal).map(v => { const b = v.getBoundingClientRect(); return [Math.abs(b.top + b.height / 2 - c), v]; }).sort((x, y) => x[0] - y[0]).map(x => x[1]);
    const si = new Set(html.classList.contains("calm") ? [] : senal ? [senal] : orden.slice(0, 2));
    vs.forEach(v => { if (si.has(v)) { if (v.paused) { v.muted = true; v.preload = "auto"; const p = v.play(); p && p.catch(() => {}); } } else if (!v.paused) v.pause(); });
  };
  const luego = () => { clearTimeout(espera); espera = setTimeout(elegir, 140); };
  const vo = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? aVista.add(e.target) : aVista.delete(e.target)); luego(); }, { threshold: .35 });
  vs.forEach(v => { vo.observe(v); const t = v.closest("a"); ["pointerenter", "focus"].forEach(n => t.addEventListener(n, () => { senal = v; elegir(); })); ["pointerleave", "blur"].forEach(n => t.addEventListener(n, () => { senal = null; luego(); })); });
  addEventListener("scroll", () => { if (aVista.size) luego(); }, { passive: true });

  const a = d.querySelector(".lab-l a"), m = a && a.querySelector(".lab-m"), dia = a && a.querySelector(".lab-dia"); if (!dia) return;
  let x = .62, y = .58, tx = x, ty = y, r = 0, mano = 0, ve = false, corre = false, antes = 0, t = 0;
  const pone = () => { const b = m.getBoundingClientRect(); dia.style.setProperty("--x", (x * 100).toFixed(2) + "%"); dia.style.setProperty("--y", (y * 100).toFixed(2) + "%"); dia.style.setProperty("--r", (Math.min(b.width, b.height) * (.27 + .05 * r)).toFixed(1) + "px"); };
  const cuadro = h => {
    const dt = Math.min(.05, (h - antes) / 1000); antes = h; t += dt; mano -= dt;
    if (mano <= 0) { tx = .5 + .33 * Math.sin(t * .55 + .7); ty = .53 + .2 * Math.sin(t * .83); }
    const k = 1 - Math.exp(-dt * (mano > 0 ? 14 : 2.2)); x += (tx - x) * k; y += (ty - y) * k; r += ((mano > 0 ? 1 : 0) - r) * Math.min(1, dt * 6); pone();
    if (ve && !html.classList.contains("calm")) requestAnimationFrame(cuadro); else corre = false;
  };
  const anda = () => { if (!corre && ve && !html.classList.contains("calm")) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro); } };
  new IntersectionObserver(e => { ve = e[0].isIntersecting; if (ve) { pone(); anda(); } }, { threshold: .05 }).observe(m);
  a.addEventListener("pointermove", e => { const b = m.getBoundingClientRect(); tx = (e.clientX - b.left) / b.width; ty = (e.clientY - b.top) / b.height; mano = 2.5; if (html.classList.contains("calm")) { x = tx; y = ty; pone(); } else anda(); });
  addEventListener("resize", pone, { passive: true });
})();
