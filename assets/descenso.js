/* La bajada: del relieve de dos países a los andenes de una estación, en un solo movimiento de cámara.
   Todo está centrado en el mismo punto (Metro de Bogotá, estación Calle 72): cada ortofoto mide un tercio de la anterior
   y se dibuja a su tamaño real en metros, así que el acercamiento es geografía, no un efecto.
   - Con animaciones: avanza con el scroll, dentro de un escenario fijo.
   - Con «menos movimiento» (html.calm): no se mueve sola; se recorre con el control deslizante.
   Ortofoto 2025: SDP / IDECA (CC BY 4.0). La usa también el video de LinkedIn (window.Descenso). */
(function (d, w) {
  "use strict";
  var LON = -74.06169, LAT = 4.66055, R = 6378137;
  var CX = R * LON * Math.PI / 180, CY = R * Math.log(Math.tan(Math.PI / 4 + LAT * Math.PI / 360));
  var REL = [-9026299, -7438658, -562076, 1400020];                                                  // encuadre del relieve en metros: x0, x1, y0, y1
  var RELIEVES = [1e6, 5e5, 2.5e5, 1.25e5, 6.25e4];                      // el mismo relieve con más detalle, centrado en el punto (im[8] a im[12])
  var ANCHOS = [27000, 9000, 3000, 1000, 330], FIN = .70, VFIN = 170;  // metros que mide cada ortofoto; hasta dónde llega el zoom
  var lim = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var suave = function (a, b, v) { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };

  // metros que abarca el lado mayor de la pantalla en el avance p
  function vista(p, W, H) {
    var M = Math.max(W, H), V0 = Math.max(2.15e6 * M / H, 1.75e6 * M / W), z = lim(p / FIN);
    z = z < .06 ? z * z / .12 : z - .03; z = z / .97;                 // arranque suave
    return V0 * Math.pow(VFIN / V0, lim(z));
  }
  function cubrir(c, im, W, H, s) {
    var k = Math.max(W / im.width, H / im.height) * s; c.drawImage(im, (W - im.width * k) / 2, (H - im.height * k) / 2, im.width * k, im.height * k);
  }
  function dibujar(c, W, H, p, im) {
    var M = Math.max(W, H), V = vista(p, W, H), V0 = vista(0, W, H), k = M / V, f = (V - VFIN) / (V0 - VFIN);
    var ox = ((REL[0] + REL[1]) / 2 - CX) * f, oy = ((REL[2] + REL[3]) / 2 - CY) * f;      // el centro viaja del país al punto
    c.globalAlpha = 1; c.fillStyle = "#0b0b0b"; c.fillRect(0, 0, W, H); c.imageSmoothingQuality = "high";
    var a = (1 - .7 * suave(60000, 16000, V)) * (1 - suave(6000, 2500, V));
    if (im[0] && a > 0) { c.globalAlpha = a; c.drawImage(im[0], W / 2 + (REL[0] - CX - ox) * k, H / 2 - (REL[3] - CY - oy) * k, (REL[1] - REL[0]) * k, (REL[3] - REL[2]) * k); }
    for (var j = 0; a > 0 && j < RELIEVES.length; j++) {
      var rt = RELIEVES[j] * k, rg = im[8 + j], ra = suave(1.15, 1.5, rt / M);
      if (!rg || !ra || (im[9 + j] && RELIEVES[j + 1] * k > M * 1.5)) continue;
      c.globalAlpha = a * ra; c.drawImage(rg, W / 2 - rt / 2 - ox * k, H / 2 - rt / 2 + oy * k, rt, rt);
    }
    for (var i = 0; i < ANCHOS.length; i++) {
      var t = ANCHOS[i] * k, g = im[i + 1];
      if (!g || t < M * .05) continue;
      if (ANCHOS[i + 1] && im[i + 2] && ANCHOS[i + 1] * k > M * 1.5) continue;             // ya la tapa la siguiente
      c.globalAlpha = i ? suave(.34, .8, t / M) : suave(.05, .3, t / M);
      c.drawImage(g, W / 2 - t / 2 - ox * k, H / 2 - t / 2 + oy * k, t, t);
    }
    var b = suave(FIN - .03, FIN + .05, p), e = suave(.84, .91, p);
    if (im[6] && b > 0) { c.globalAlpha = b; cubrir(c, im[6], W, H, 1.02 + .5 * lim((p - FIN + .03) / .24)); }
    if (im[7] && e > 0) { c.globalAlpha = e; cubrir(c, im[7], W, H, 1.02 + .16 * lim((p - .84) / .16)); }
    c.globalAlpha = 1;
    // la marca roja señala el punto mientras todavía es un punto
    var r = (1 - suave(.5, .62, p)) * suave(0, .03, p + .03);
    if (r > 0) {
      var x = W / 2 - ox * k, y = H / 2 + oy * k, q = Math.max(9, Math.min(W, H) * .016);
      c.globalAlpha = r; c.strokeStyle = "#E2231A"; c.lineWidth = Math.max(2, q * .2); c.beginPath(); c.arc(x, y, q, 0, 7); c.stroke();
      c.fillStyle = "#E2231A"; c.beginPath(); c.arc(x, y, q * .28, 0, 7); c.fill(); c.globalAlpha = 1;
    }
    return V;
  }
  var PASOS = [0, .17, .5, .71, .86];
  var paso = function (p) { var n = 0; PASOS.forEach(function (x, i) { if (p >= x) n = i; }); return n; };
  w.Descenso = { dibujar: dibujar, vista: vista, paso: paso, FIN: FIN };

  var sec = d.querySelector("[data-descenso]");
  if (!sec) return;
  var cv = sec.querySelector("canvas"), c = cv.getContext("2d"), rango = sec.querySelector("input"), medida = sec.querySelector("[data-d-ancho]"), uncm = sec.querySelector("[data-d-cm]"), textos = sec.querySelectorAll("[data-d-paso]");
  var quieto = d.documentElement.classList.contains("calm"), im = [], W = 0, H = 0, dpr = 1, p = 0, meta = 0, activo = false, ultimo = -1, net = navigator.connection;
  var chico = Math.max(innerWidth, innerHeight) * Math.min(devicePixelRatio || 1, 2) < 1300 || (net && (net.saveData || net.downlink < 5)) ? "-m" : "";
  var rutas = ["assets/img/hero-relieve.webp"].concat([1, 2, 3, 4, 5, 6, 7].map(function (n) { return "assets/img/descenso/" + n + chico + ".webp"; }), [1, 2, 3, 4, 5].map(function (n) { return "assets/img/descenso/r" + n + chico + ".webp"; }));
  sec.classList.add(quieto ? "is-manual" : "is-scroll");

  function medir() {
    var r = cv.parentElement.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 1.75);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); pintar();
  }
  function metros(v) {
    var en = d.documentElement.dataset.lang === "en", km = v >= 1000, x = km ? v / 1000 : v, dec = km && x < 10 ? 1 : 0;
    if (x >= 100) x = Math.round(x / 10) * 10;
    return new Intl.NumberFormat(en ? "en" : "es-CO", { maximumFractionDigits: dec }).format(x) + (km ? " km" : " m");
  }
  function pintar() {
    if (!W) return;
    var V = dibujar(c, cv.width, cv.height, p, im), n = paso(p);
    if (n !== ultimo) { textos.forEach(function (x, i) { x.classList.toggle("is-on", i === n); }); ultimo = n; }
    medida.textContent = p < FIN ? metros(V * W / Math.max(W, H)) : "";
    medida.parentElement.classList.toggle("is-off", p >= FIN);
    if (uncm) {                                                                              // la lección de la escala: un centímetro de esta pantalla, en el terreno
      var pxcm = 96 / 2.54; try { pxcm = +localStorage.getItem("escala.pxcm") || pxcm; } catch (e) {}   // si ya calibraste la pantalla en la demo «Escala», se usa esa medida
      uncm.textContent = p < FIN ? "\u2248 " + metros(V / Math.max(W, H) * pxcm) : ""; uncm.parentElement.classList.toggle("is-off", p >= FIN);
    }
    if (rango && !quieto) rango.value = Math.round(p * 1000);
  }
  function avance() { var r = sec.getBoundingClientRect(), alto = r.height - innerHeight; return alto > 0 ? lim(-r.top / alto) : 0; }
  function cuadro() {
    if (!activo) return;
    meta = avance(); var dif = meta - p;
    var h = performance.now(), dt = Math.min(.05, (h - (cuadro.h || h - 16)) / 1000); cuadro.h = h; if (Math.abs(dif) > .0004) { p += dif * (1 - Math.exp(-dt / .095)); pintar(); }
    requestAnimationFrame(cuadro);
  }
  function calienta(x) { try { c.save(); c.globalAlpha = .004; c.drawImage(x, 0, 0, 1, 1); c.restore(); } catch (e) { /* sigue sin calentar */ } }
  function cargar() {
    if (cargar.ya) return; cargar.ya = 1;
    var cola = rutas.map(function (src, i) { return [src, i]; }).slice(primera.ya ? 1 : 0);                          // de a cuatro y en el orden en que aparecen: lo primero que se ve llega primero
    function otra() { var x = cola.shift(); if (x) una(x[0], x[1]); }
    cargar.otra = otra;
    for (var k = 0; k < 4; k++) otra();
  }
  function primera() { if (!primera.ya) { primera.ya = 1; una(rutas[0], 0); } }                 // la primera foto va siempre, para que la sección nunca salga en negro
  function una(src, i) { var g = new Image(), sigue = function () { if (cargar.otra) cargar.otra(); }; g.onerror = sigue; g.decoding = "async"; g.onload = function () { sigue();                                    // se decodifica fuera del hilo principal y se sube a la gráfica antes de que haga falta: así la bajada no da tirones
      (w.createImageBitmap ? createImageBitmap(g) : Promise.reject()).catch(function () { return g; }).then(function (x) { calienta(x); im[i] = x; pintar(); });
    }; g.src = src; }
  // en PC son 3 MB de fotos: se piden cuando la sección está cerca Y el visitante ya dio la primera señal de que va a bajar
  var cerca = false, baja = scrollY > 0; function pide() { if (cerca && baja) cargar(); }
  ["scroll", "wheel", "touchstart", "keydown", "pointerdown"].forEach(function (t) { addEventListener(t, function () { baja = true; pide(); }, { passive: true, once: true }); });
  new IntersectionObserver(function (e) { cerca = e[0].isIntersecting; if (cerca) primera(); pide(); }, { rootMargin: "1200px" }).observe(sec);
  if (quieto) rango.addEventListener("input", function () { cargar(); p = rango.value / 1000; pintar(); });
  else new IntersectionObserver(function (e) { var v = e[0].isIntersecting; if (v && !activo) { activo = true; requestAnimationFrame(cuadro); } else if (!v) activo = false; }).observe(sec);
  d.addEventListener("estudio:lang", function () { pintar(); });
  addEventListener("resize", medir); medir();
})(document, window);
