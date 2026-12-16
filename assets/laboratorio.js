/* Laboratorio: las vistas previas aparecen cuando ya corren, y la tarjeta grande lleva una lámpara que sigue el cursor (o pasea sola). */
(() => {
  const d = document, html = d.documentElement;
  d.querySelectorAll(".lab-m video").forEach(v => v.addEventListener("playing", () => v.classList.add("is-on"), { once: true }));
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
