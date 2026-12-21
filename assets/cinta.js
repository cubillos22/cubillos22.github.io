/* La cinta del Laboratorio: un aro con todas las demos. Se arrastra, se pasa con los botones o con las flechas,
   pasea sola tres demos al llegar y después la giran el scroll o la mano (nunca con «menos movimiento»). La tarjeta del frente abre su demo. */
(() => {
  const d = document, html = d.documentElement, raiz = d.querySelector("[data-cinta]"); if (!raiz) return;
  const esc = raiz.querySelector(".cinta-e"), aro = raiz.querySelector(".cinta-aro"), cs = [...aro.children], N = cs.length, PASO = 360 / N;
  const num = raiz.querySelector(".cinta-n b"), textos = [...raiz.querySelectorAll(".cinta-t li")], calma = () => html.classList.contains("calm");
  const mod = (a, n) => ((a % n) + n) % n, lim = (v, a, b) => Math.min(b, Math.max(a, v));
  let ang = 0, meta = 0, R = 0, cw = 0, inclina = -8, frente = -1, ve = false, corre = false, antes = 0, quieto = 0, encima = false, paseo = 13;
  let dedo = null, x0 = 0, a0 = 0, movio = 0, vel = 0, tv = null;

  function medir() {
    cw = cs[0].offsetWidth; if (!cw) return;
    R = Math.round(cw / 2 / Math.tan(Math.PI / N) * 1.07); inclina = innerWidth <= 640 ? -6 : -8;
    cs.forEach((c, i) => { c.style.transform = "rotateY(" + (i * PASO).toFixed(3) + "deg) translateZ(" + R + "px)"; });
    // el escenario mide lo que mide el aro: la tarjeta del frente abajo y el fondo del aro arriba, con el punto de fuga en el eje
    const ch = cs[0].offsetHeight, p = innerWidth <= 640 ? 1000 : 1400, s = Math.sin(-inclina * Math.PI / 180), k = Math.cos(inclina * Math.PI / 180);
    const kF = p / (p + R - R * k), kB = p / (p + R + R * k), arriba = (R * s + ch / 2) * kB, abajo = (R * s + ch / 2) * kF, aire = innerWidth <= 640 ? 14 : 22;
    esc.style.perspective = p + "px"; esc.style.perspectiveOrigin = "50% " + (aire + arriba).toFixed(0) + "px"; aro.style.top = (aire + arriba).toFixed(0) + "px"; esc.style.height = Math.ceil(arriba + abajo + aire * 2) + "px";
    pone();
  }
  function pone() {
    aro.style.transform = "translateZ(" + (-R) + "px) rotateX(" + inclina + "deg) rotateY(" + ang.toFixed(3) + "deg)";
    for (let i = 0; i < N; i++) {
      const a = mod(i * PASO + ang + 180, 360) - 180, k = Math.cos(a * Math.PI / 180), c = cs[i];
      c.classList.toggle("is-atras", k < 0); c.style.setProperty("--som", (k > 0 ? lim(1 - k * k * k, 0, .8) : .86).toFixed(3));
    }
    const f = mod(Math.round(-ang / PASO), N);
    if (f !== frente) {
      if (frente >= 0) { cs[frente].classList.remove("is-frente"); const v = cs[frente].querySelector("video"); v && v.remove(); }
      frente = f; cs[f].classList.add("is-frente"); num.textContent = String(f + 1).padStart(2, "0");
      textos.forEach((t, i) => t.classList.toggle("is-on", i === f)); clearTimeout(tv);
    }
  }
  // la vista previa en video solo corre en la tarjeta del frente y cuando la cinta está quieta
  function video() {
    clearTimeout(tv);
    tv = setTimeout(() => {
      const a = cs[frente].firstElementChild, net = navigator.connection;
      if (!ve || a.querySelector("video") || !a.dataset.v || (net && net.saveData) || Math.abs(meta - ang) > .5) return;
      const v = d.createElement("video"); v.muted = true; v.loop = true; v.playsInline = true; v.preload = "auto"; v.tabIndex = -1; v.setAttribute("aria-hidden", "true"); v.src = a.dataset.v;
      v.addEventListener("playing", () => v.classList.add("is-on"), { once: true }); a.appendChild(v); v.play().catch(() => v.remove());
    }, 700);
  }
  function cuadro(h) {
    const dt = Math.min(.05, (h - antes) / 1000); antes = h; quieto -= dt;
    if (dedo === null) {
      if (Math.abs(vel) > 2) { meta += vel * dt; vel *= Math.exp(-dt * 4.5); if (Math.abs(vel) <= 2) { vel = 0; meta = Math.round(meta / PASO) * PASO; } }
      else if (quieto <= 0 && !encima && paseo > 0) { meta -= dt * 4.2; paseo -= dt; if (paseo <= 0) meta = Math.round(meta / PASO) * PASO; }   // al llegar pasea tres demos y descansa
      ang += (meta - ang) * (1 - Math.exp(-dt * 9));
    }
    pone();
    const vivo = dedo !== null || vel || paseo > 0 || Math.abs(meta - ang) > .01; if (ve && !calma() && vivo) requestAnimationFrame(cuadro); else corre = false;
  }
  function anda() { if (calma()) { ang = meta; pone(); video(); return; } if (!corre && ve) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro); } }
  function toca(seg) { quieto = seg; vel = 0; paseo = 0; }
  // el scroll también la gira: bajar la página pasa las demos
  let yAnt = scrollY, calza = 0;
  addEventListener("scroll", () => {
    const dy = scrollY - yAnt; yAnt = scrollY; if (!ve || dedo !== null || calma() || Math.abs(dy) > innerHeight) return;
    paseo = 0; meta -= dy * .035; anda(); clearTimeout(calza); calza = setTimeout(() => { if (dedo === null && !vel) { meta = Math.round(meta / PASO) * PASO; anda(); video(); } }, 170);
  }, { passive: true });
  function ir(n) { toca(7); meta = Math.round(meta / PASO) * PASO - n * PASO; anda(); video(); }
  function irA(i) { const a = mod(i * PASO + meta + 180, 360) - 180; toca(7); meta -= a; meta = Math.round(meta / PASO) * PASO; anda(); video(); }

  esc.addEventListener("pointerdown", e => { if (e.button) return; dedo = e.pointerId; x0 = e.clientX; a0 = ang; movio = 0; vel = 0; });
  addEventListener("pointermove", e => {
    if (e.pointerId !== dedo) return;
    const dx = e.clientX - x0; if (!movio && Math.abs(dx) < 7) return;
    if (!movio) { try { esc.setPointerCapture(dedo); } catch (_) {} esc.classList.add("is-mano"); }
    const na = a0 + dx * PASO / (cw * 1.07), ahora = performance.now(); vel = (na - ang) / Math.max(.008, (ahora - (movio || ahora - 16)) / 1000); movio = ahora;
    ang = meta = na; quieto = 7; if (calma()) pone(); else anda();
  }, { passive: true });
  const suelta = e => {
    if (e.pointerId !== dedo) return; dedo = null; esc.classList.remove("is-mano");
    if (!movio) return;
    if (calma() || Math.abs(vel) < 25) { vel = 0; meta = Math.round(ang / PASO) * PASO; } else vel = lim(vel, -260, 260);
    anda(); video(); setTimeout(() => { movio = 0; }, 0);
  };
  addEventListener("pointerup", suelta); addEventListener("pointercancel", suelta);
  // solo la tarjeta del frente abre; las demás traen la suya al frente
  aro.addEventListener("click", e => {
    const c = e.target.closest(".cinta-c"); if (!c) return; const i = cs.indexOf(c);
    if (movio || i !== frente) { e.preventDefault(); e.stopPropagation(); if (!movio) irA(i); }
  }, true);
  esc.addEventListener("wheel", e => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.5 && Math.abs(e.deltaX) > 4) { e.preventDefault(); toca(7); meta -= e.deltaX * .05; clearTimeout(esc._w); esc._w = setTimeout(() => { meta = Math.round(meta / PASO) * PASO; anda(); video(); }, 160); anda(); } }, { passive: false });
  raiz.addEventListener("pointerenter", () => { encima = true; meta = Math.round(meta / PASO) * PASO; anda(); video(); });
  raiz.addEventListener("pointerleave", () => { encima = false; });
  raiz.addEventListener("focusin", () => { toca(1e6); meta = Math.round(meta / PASO) * PASO; anda(); });
  raiz.addEventListener("focusout", () => { quieto = 5; });
  raiz.querySelector("[data-cinta-ant]").addEventListener("click", () => ir(-1));
  raiz.querySelector("[data-cinta-sig]").addEventListener("click", () => ir(1));
  raiz.querySelector("[data-cinta-abrir]").addEventListener("click", () => cs[frente].firstElementChild.click());
  raiz.addEventListener("keydown", e => { if (e.key === "ArrowLeft") { ir(-1); e.preventDefault(); } else if (e.key === "ArrowRight") { ir(1); e.preventDefault(); } });
  new IntersectionObserver(e => { ve = e[0].isIntersecting; if (ve) { medir(); anda(); } else clearTimeout(tv); }, { threshold: .15 }).observe(esc);
  addEventListener("resize", medir, { passive: true }); medir();
})();
