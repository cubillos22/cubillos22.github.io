/* Los seis casos y el edificio en obra se tocan ahí mismo, con datos reales (assets/casos/, los genera tools/casos.py).
   Todas las piezas hablan igual: cifra arriba, dibujo en el centro, controles abajo. Se cargan solas cuando la sección se acerca (biombo.js las pide)
   y cada una baja sus datos solo cuando su tarjeta queda al frente. Sin JavaScript queda la foto. */
(function (d, w) {
  if (w.Piezas) return; w.Piezas = 1;
  var html = d.documentElement, RAIZ = "assets/casos/", N = "http://www.w3.org/2000/svg", TAU = Math.PI * 2, bajado = {};
  function en() { return html.dataset.lang === "en"; }
  function T(a, b) { return en() ? b : a; }
  function calma() { return html.classList.contains("calm"); }
  function num(n, c) { return n.toLocaleString(en() ? "en-US" : "es-CO", { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); }
  function h(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function s(t, a, p) { var e = d.createElementNS(N, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function suave(a, b, v) { v = lim((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function sinDelta(q, i, k) { var r = [q[i] / k, q[i + 1] / k]; for (i += 2; i < q.length; i += 2) r.push(r[r.length - 2] + q[i] / k, r[r.length - 1] + q[i + 1] / k); return r; }
  function baja(f) { return bajado[f] || (bajado[f] = fetch(RAIZ + f).then(function (r) { if (!r.ok) throw r.status; return /json$/.test(f) ? r.json() : r.arrayBuffer(); }).catch(function (e) { bajado[f] = 0; throw e; })); }

  /* ---------- el marco común ---------- */
  function marco(caja, e, rotulo) {
    var o = { e: e, caja: h("div", "cv-e"), vivo: false }, cab = h("p", "cv-d"), b = h("b"), x = h("span"); cab.append(b, x);
    o.v = h("div", "cv-v"); o.c = h("div", "cv-c"); o.caja.append(cab, o.v, o.c); caja.querySelectorAll(".cv-e").forEach(function (z) { z.remove(); }); caja.appendChild(o.caja);
    o.di = function (n, t) { if (b.textContent !== n) b.textContent = n; if (x.textContent !== t) x.textContent = t; };
    o.lienzo = function (pinta) {   // lienzo nítido que se repinta cuando cambia de tamaño
      var c = h("canvas"), g = c.getContext("2d"), pide = 0; c.setAttribute("role", "img"); c.setAttribute("aria-label", rotulo); o.v.appendChild(c); o.cv = c;
      o.pinta = function () { if (!pide) pide = requestAnimationFrame(function () { pide = 0; if (!o.W) return; g.setTransform(o.k, 0, 0, o.k, 0, 0); g.clearRect(0, 0, o.W, o.H); pinta(g, o.W, o.H); }); };
      function mide() { o.W = o.v.clientWidth; o.H = o.v.clientHeight; o.k = Math.min(w.devicePixelRatio || 1, 2); c.width = o.W * o.k; c.height = o.H * o.k; o.cel = o.W < 520; o.pinta(); }
      new ResizeObserver(mide).observe(o.v); mide(); if (d.fonts) d.fonts.ready.then(o.pinta); return c;
    };
    o.boton = function (p, t, on, f) { var z = h("button", "", t); z.type = "button"; if (on != null) z.setAttribute("aria-pressed", on); z.addEventListener("click", function () { f(z); }); p.appendChild(z); return z; };
    o.uno = function (ops, k, f, r) { var g = h("div", "cv-u"), B = ops.map(function (t, i) { return o.boton(g, t, i === k, function () { B.forEach(function (z, j) { z.setAttribute("aria-pressed", j === i); }); f(i); }); }); if (r) { g.setAttribute("role", "group"); g.setAttribute("aria-label", r); } o.c.appendChild(g); g.marca = function (i) { B.forEach(function (z, j) { z.setAttribute("aria-pressed", j === i); }); }; return g; };
    o.barra = function (r, a, z, paso, v, dice, f) {
      var g = h("div", "cv-r"), i = h("input"); i.type = "range"; i.min = a; i.max = z; i.step = paso; i.value = v; i.setAttribute("aria-label", r); g.appendChild(i); o.c.appendChild(g);
      function pon() { g.style.setProperty("--p", ((i.value - a) / (z - a) * 100).toFixed(2) + "%"); i.setAttribute("aria-valuetext", dice(+i.value)); }
      i.addEventListener("input", function () { pon(); o.para && o.para(); f(+i.value); }); g.pon = function (q) { i.value = q; pon(); }; pon(); return g;
    };
    o.arrastra = function (f) {   // tocar el dibujo también mueve la pieza; el dedo hacia arriba o abajo sigue moviendo la página
      var c = o.cv, a = null; c.style.touchAction = "pan-y"; c.classList.add("se-arrastra");
      c.addEventListener("pointerdown", function (ev) { if (ev.button > 0) return; ev.stopPropagation(); a = { x: ev.offsetX, y: ev.offsetY }; try { c.setPointerCapture(ev.pointerId); } catch (_) {} o.para && o.para(); f(0, 0, a.x, a.y); });
      c.addEventListener("pointermove", function (ev) { if (!a) return; f(ev.offsetX - a.x, ev.offsetY - a.y, ev.offsetX, ev.offsetY, ev.pointerType); a = { x: ev.offsetX, y: ev.offsetY }; });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (k) { c.addEventListener(k, function () { a = null; }); });
    };
    o.correr = function (t, f, parar) {   // botón de reproducir: avanza solo, se detiene al tocar cualquier control o al salir de pantalla
      var raf = 0, u = 0, z = o.boton(o.c, "", false, function () { raf ? o.para() : va(); }); z.className = "cv-va";
      function nom() { z.textContent = raf ? T("Pausar", "Pause") : t; z.setAttribute("aria-pressed", !!raf); }
      function va() { u = 0; raf = requestAnimationFrame(function sig(q) { var dt = u ? Math.min(q - u, 60) : 0; u = q; raf = o.vivo && f(dt / 1000) !== false ? requestAnimationFrame(sig) : 0; if (!raf) nom(); }); nom(); }
      o.para = function () { if (raf) { cancelAnimationFrame(raf); raf = 0; nom(); } }; o.va = va; nom(); return z;
    };
    return o;
  }
  function rotulo(g, t, x, y, a, f, c) {   // texto con su placa negra: siempre se lee, esté lo que esté debajo
    g.font = "600 13px Archivo,Arial,sans-serif"; var n = g.measureText(t).width + 12; x = a === "c" ? x - n / 2 : a === "d" ? x - n : x; g.fillStyle = f || "#0b0b0b"; g.fillRect(x, y - 11, n, 22); g.fillStyle = c || "#fff"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillText(t, x + 6, y + .5);
  }
  function entre(P, t, k) { var a = 0, b = P.length - 1; while (b - a > 1) { var m = a + b >> 1; P[m][k] <= t ? a = m : b = m; } return [a, lim((t - P[a][k]) / ((P[b][k] - P[a][k]) || 1), 0, 1)]; }

  var M = {
    /* ---------- Metro: la ruta de acceso a acceso, minuto a minuto, entre los edificios de Catastro ---------- */
    metro: ["metro.json", function (caja, e, D) {
      var o = marco(caja, e, T("Ruta entre las estaciones Calle 63 y Calle 72 del Metro, en 3D, entre los edificios de la Avenida Caracas", "Route between the Calle 63 and Calle 72 Metro stations, in 3D, among the buildings of Avenida Caracas"));
      if (!D.B) { D.B = D.edif.map(function (q) { var r = sinDelta(q, 1, 1), x = 0, y = 0, n = r.length / 2; for (var i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; } return { h: q[0], r: r, x: x / n, y: y / n }; }); D.P = D.pisos.map(function (q) { return { e: q[0], z: q[1], r: sinDelta(q, 2, 10) }; }).sort(function (a, b) { return a.z - b.z; }); }
      e.r = e.r || 0; e.t = e.t == null ? 1.2 : e.t; var perfil, bar;
      function suelo(y) { return 8.9 * lim((710 - y) / 1288, 0, 1); }
      function pos(R, t) { var a = entre(R.p, t, 3), p = R.p[a[0]], q = R.p[a[0] + 1] || p, f = a[1]; return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f, a[0]]; }
      function dibuja(g, W, H) {
        var R = D.ruta[e.r], c = pos(R, e.t), tr = suave(0, .45, Math.min(e.t - R.tren[0] + .25, R.tren[1] - e.t + .25)), K = (o.cel ? 1.75 : 3) * (1 - tr) + (o.cel ? .8 : 1.35) * tr, an = (o.cel ? 24 : 36) * Math.PI / 180, ca = Math.cos(an), sa = Math.sin(an), u0 = c[0] * ca + c[1] * sa, v0 = -c[0] * sa + c[1] * ca, X = W / 2, Y = H * .56;
        function px(x, y) { return X + (x * ca + y * sa - u0) * K; } function py(x, y, z) { return Y - (-x * sa + y * ca - v0) * K * .6 - (z - c[2]) * K * .8; }
        function trazo(r, z) { g.beginPath(); for (var i = 0; i < r.length; i += 2) g.lineTo(px(r[i], r[i + 1]), py(r[i], r[i + 1], z)); g.closePath(); }
        var L = D.B.filter(function (b) { b.v = -b.x * sa + b.y * ca; var x = px(b.x, b.y), y = py(b.x, b.y, 8); return x > -90 && x < W + 90 && y > -90 && y < H + 160; }).sort(function (a, b) { return b.v - a.v; });
        L.forEach(function (b) {
          var r = b.r, n = r.length, z0 = suelo(b.y), z1 = z0 + b.h, i, j;
          for (i = 0; i < n; i += 2) {
            j = (i + 2) % n; var dx = r[j] - r[i], dy = r[j + 1] - r[i + 1], l = Math.hypot(dx, dy) || 1, nu = (dy * ca - dx * sa) / l, nv = (-dy * sa - dx * ca) / l; if (nv >= 0) continue; var q = Math.round(38 - nu * 17);
            g.fillStyle = "rgb(" + q + "," + q + "," + q + ")"; g.beginPath(); g.moveTo(px(r[i], r[i + 1]), py(r[i], r[i + 1], z0)); g.lineTo(px(r[j], r[j + 1]), py(r[j], r[j + 1], z0)); g.lineTo(px(r[j], r[j + 1]), py(r[j], r[j + 1], z1)); g.lineTo(px(r[i], r[i + 1]), py(r[i], r[i + 1], z1)); g.fill();
          }
          var t = 70 + Math.min(b.h, 45) * 1.1 | 0; trazo(r, z1); g.fillStyle = "rgb(" + t + "," + t + "," + t + ")"; g.fill(); g.strokeStyle = "rgba(0,0,0,.55)"; g.lineWidth = 1; g.stroke();
        });
        D.P.forEach(function (q) { var y = py(q.r[0], q.r[1], q.z); if (y < -80 || y > H + 80) return; var ya = Math.abs(q.z - c[2]) < 2.6; trazo(q.r, q.z); g.fillStyle = ya ? "rgba(255,255,255,.2)" : "rgba(255,255,255,.05)"; g.fill(); g.strokeStyle = ya ? "rgba(255,255,255,.85)" : "rgba(255,255,255,.26)"; g.lineWidth = ya ? 1.1 : .7; g.stroke(); });
        function via(a, b) { g.beginPath(); R.p.forEach(function (p, i) { if (p[3] >= a && p[3] <= b) g.lineTo(px(p[0], p[1]), py(p[0], p[1], p[2])); }); }
        g.lineJoin = g.lineCap = "round"; via(R.tren[0], R.tren[1]); g.strokeStyle = "#1a1a1a"; g.lineWidth = 11 * K; g.stroke(); g.strokeStyle = "#8d8d8d"; g.lineWidth = 9 * K; g.stroke();
        via(0, 99); g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 2.4; g.setLineDash([1, 7]); g.stroke(); g.setLineDash([]);
        g.beginPath(); for (var i = 0; i <= c[3]; i++) g.lineTo(px(R.p[i][0], R.p[i][1]), py(R.p[i][0], R.p[i][1], R.p[i][2])); g.lineTo(X, Y); g.strokeStyle = "#fff"; g.lineWidth = 7; g.stroke(); g.strokeStyle = "#e2231a"; g.lineWidth = 4.4; g.stroke();
        [["63", "Calle 63"], ["72", "Calle 72"]].forEach(function (q) { var z = q[0] === "63" ? [-146, -640, 34] : [196, 672, 26], x = px(z[0], z[1]), y = py(z[0], z[1], z[2]) - 26; if (x > 30 && x < W - 30 && y > 14 && y < H - 14) rotulo(g, q[1], x, y, "c", "#fff", "#0b0b0b"); });
        g.beginPath(); g.arc(X, Y, 9, 0, TAU); g.fillStyle = "#e2231a"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 3; g.stroke();
      }
      function dice() {
        var R = D.ruta[e.r], p = R.pasos.filter(function (q) { return q[0] <= e.t + .001; }).pop() || R.pasos[0], fin = e.t >= R.min - .01;
        o.di(T("Minuto ", "Minute ") + num(e.t, 1), fin ? T("Llegaste a " + R.a + ": " + num(R.m) + " metros en total", "You reached " + R.a + ": " + num(R.m) + " metres in all") : T(p[1], p[2]) + " · " + T("faltan ", "") + num(R.min - e.t, 1) + T(" min", " min left"));
      }
      function silueta() { var R = D.ruta[e.r]; perfil.setAttribute("d", "M0 40" + R.p.map(function (p) { return "L" + (p[3] / R.min * 1000).toFixed(1) + " " + (38 - p[2] * 1.3).toFixed(1); }).join("") + "L1000 40Z"); }
      function pon(t, b) { e.t = lim(t, 0, D.ruta[e.r].min); if (b) bar.pon(e.t / D.ruta[e.r].min * 100); dice(); o.pinta(); }
      o.lienzo(dibuja); bar = o.barra(T("Minuto del recorrido", "Minute of the trip"), 0, 100, .5, e.t / D.ruta[e.r].min * 100, function (v) { return num(v / 100 * D.ruta[e.r].min, 1) + " min"; }, function (v) { pon(v / 100 * D.ruta[e.r].min); });
      var sv = s("svg", { viewBox: "0 0 1000 40", preserveAspectRatio: "none", "aria-hidden": "true", "class": "cv-s" }); perfil = s("path", {}, sv); bar.prepend(sv); bar.classList.add("con-perfil");
      o.uno([T("Hacia Calle 63", "To Calle 63"), T("Hacia Calle 72", "To Calle 72")], e.r, function (i) { o.para(); e.r = i; e.t = 0; silueta(); pon(0, 1); }, T("Sentido", "Direction"));
      o.correr(T("Hacer el viaje", "Take the trip"), function (dt) { if (e.t >= D.ruta[e.r].min - .01) e.t = 0; pon(e.t + dt * (e.t > D.ruta[e.r].tren[0] && e.t < D.ruta[e.r].tren[1] ? 1 : .7), 1); return e.t < D.ruta[e.r].min - .005; });
      o.arrastra(function (dx) { if (dx) pon(e.t + dx / o.W * 5, 1); }); silueta(); dice(); return o;
    }],

    /* ---------- video de dron: la nube se gira con el dedo ---------- */
    lingbot: [["nube.json", "nube.bin"], function (caja, e, D, bin) {
      var o = marco(caja, e, T("Nube de puntos 3D sacada de un video de dron. Arrástrala para girarla.", "3D point cloud taken from a drone video. Drag it to turn it.")), n = D.n, P = new Uint16Array(bin, 0, n * 3), C = new Uint16Array(bin, n * 6, n), S = D.span, im = null, zb = null, of = h("canvas"), og = of.getContext("2d"), ciclo = 0;
      e.a = e.a == null ? -.5 : e.a; e.i = e.i || .62; e.c = e.c || 0; e.v = e.v !== false; e.q = e.q || 100;
      function dibuja(g, W, H) {
        var f = Math.min(o.k, 1.5), w1 = Math.round(W * f), h1 = Math.round(H * f), i, x, y, z, c = Math.cos(e.a), q = Math.sin(e.a), se = Math.sin(e.i), ce = Math.cos(e.i), ac = Math.abs(c), aq = Math.abs(q), K = Math.min(W * .5 / ((S[0] * ac + S[1] * aq) * .43), H * .5 / ((S[0] * aq + S[1] * ac) * .43 * se + S[2] * 1.5 * ce)) * f, m = n * e.q / 100 | 0, r = e.q < 30 ? 4 : 3; if (of.width !== w1 || of.height !== h1 || !im) { of.width = w1; of.height = h1; im = og.createImageData(w1, h1); zb = new Float32Array(w1 * h1); }
        var px = new Uint32Array(im.data.buffer); px.fill(0); zb.fill(-1e9);
        for (var j = 0; j < m; j++) {
          i = (j * 7919) % n; x = P[i * 3] / 65535 * S[0] - S[0] / 2; y = P[i * 3 + 1] / 65535 * S[1] - S[1] / 2; z = (P[i * 3 + 2] / 65535 - .35) * S[2] * 1.15;
          var u = x * c + y * q, v = -x * q + y * c, sx = w1 / 2 + u * K | 0, sy = h1 * .52 - (v * se + z * ce) * K | 0, pr = z * se - v * ce, col, k = C[i], a, b;
          if (sx < 1 || sy < 1 || sx > w1 - 5 || sy > h1 - 5) continue;
          if (e.c) { var t = lim((P[i * 3 + 2] / 65535 - .12) / .6, 0, 1); col = t < .5 ? 0xff000000 | (26 + t * 20) << 16 | (30 + t * 16) << 8 | (70 + t * 312) : 0xff000000 | (36 + (t - .5) * 420) << 16 | (38 + (t - .5) * 420) << 8 | (226 + (t - .5) * 56); }
          else col = 0xff000000 | Math.min(255, (k & 31) * 8.6) << 16 | Math.min(255, (k >> 5 & 63) * 4.3) << 8 | Math.min(255, (k >> 11) * 8.6);
          for (a = 0; a < r; a++) for (b = 0; b < r; b++) { var w2 = (sy + b) * w1 + sx + a; if (zb[w2] < pr) { zb[w2] = pr; px[w2] = col; } }
        }
        og.putImageData(im, 0, 0); g.drawImage(of, 0, 0, W, H);
        if (e.v) {
          var L = D.track.map(function (t) { var x = t[0] - S[0] / 2, y = t[1] - S[1] / 2, z = t[2] - S[2] * .35, u = x * c + y * q, v = -x * q + y * c; return [W / 2 + u * K / f, H * .52 - (v * se + z * ce) * K / f]; });
          g.beginPath(); L.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.strokeStyle = "#e2231a"; g.lineWidth = 3; g.lineJoin = "round"; g.stroke(); rotulo(g, T("Vuelo del dron", "Drone flight"), lim(L[0][0], 60, W - 60), lim(L[0][1] - 18, 14, H - 14), "c", "#e2231a");
        }
      }
      function dice() { o.di(num(n * e.q / 100 | 0) + T(" puntos", " points"), T("de los " + num(D.de) + " que salieron de un solo video. Arrastra para girar.", "of the " + num(D.de) + " taken from a single video. Drag to turn.")); }
      o.lienzo(dibuja); o.barra(T("Cuántos puntos se ven", "How many points you see"), 2, 100, 1, e.q, function (v) { return num(n * v / 100 | 0) + T(" puntos", " points"); }, function (v) { e.q = v; dice(); o.pinta(); });
      o.uno([T("Color del video", "Video colour"), T("Por altura", "By height")], e.c, function (i) { o.para(); e.c = i; o.pinta(); }, "Color");
      o.boton(o.c, T("Vuelo", "Flight"), e.v, function (b) { e.v = !e.v; b.setAttribute("aria-pressed", e.v); o.pinta(); });
      o.correr(T("Girar", "Turn"), function (dt) { e.a += dt * .35; o.pinta(); });
      o.arrastra(function (dx, dy, x, y, tipo) { e.a -= dx * .008; if (tipo === "mouse") e.i = lim(e.i + dy * .005, .2, 1.4); o.pinta(); }); dice(); return o;
    }],

    /* ---------- sismo: cuántas fuentes se le piden a cada punto ---------- */
    sismo: ["sismo.json", function (caja, e, D) {
      var o = marco(caja, e, ""), W = 0, sv = null; e.m = e.m || 3; e.s = e.s || null; var tot = [0, 1, 2, 3, 4].map(function (k) { return D.c.reduce(function (a, c) { return a + c[3].filter(function (q) { return q[3] >= k; }).length; }, 0); });
      function dice() {
        if (e.s) { var q = D.c[e.s[0]][3][e.s[1]]; return o.di(q[3] + (q[3] === 1 ? T(" fuente", " source") : T(" fuentes", " sources")), q[0] + ", " + D.c[e.s[0]][0] + ". " + T(q[1], q[2]) + ". " + q[4]); }
        o.di(tot[e.m] + T(" de 32", " of 32"), e.m === 1 ? T("puntos del mapa, con 83 fuentes en total. Toca un cuadro para ver las suyas.", "points on the map, with 83 sources in all. Tap a square to see its own.") : e.m === 4 ? T("puntos tienen cuatro fuentes. Pedir tanto deja casi todo por fuera.", "points have four sources. Asking for that many leaves almost everything out.") : T("puntos tienen " + (e.m === 2 ? "dos" : "tres") + " fuentes o más. Los demás hay que seguirlos verificando.", "points have " + (e.m === 2 ? "two" : "three") + " sources or more. The rest still need checking."));
      }
      function dibuja() {
        W = o.v.clientWidth; var H = o.v.clientHeight, cel = W < 520, Q = cel ? 20 : 26, G = cel ? 4 : 5, y0 = 18930, y1 = 22330, K = cel ? H / 6900 : (H - 16) / (y1 - y0) * 1.12, xs = D.c.map(function (c) { return c[1]; }), cx = cel ? (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2 : 45900; if (!W || !H) return; o.v.textContent = "";
        sv = s("svg", { viewBox: "0 0 " + W + " " + H, width: W, height: H, role: "group", "aria-label": T("Mapa del occidente de Colombia con los 32 puntos del sismo por ciudad", "Map of western Colombia with the 32 earthquake points by city") }, o.v);
        function X(x) { return W * (cel ? .525 : .45) + (x - cx) * K; } function Y(y) { return cel ? H - (y - 17200) * K : H - 8 - (y - y0) * K + H * .06; }
        D.dep.forEach(function (p) { s("path", { d: p[1].map(function (r) { r = sinDelta(r, 0, 1); var t = ""; for (var i = 0; i < r.length; i += 2) t += (i ? "L" : "M") + X(r[i]).toFixed(1) + " " + Y(r[i + 1]).toFixed(1); return t + "Z"; }).join(""), "class": "zs-dep" }, sv); });
        [40, 80, 120].forEach(function (k) { s("circle", { cx: X(D.epi[0]), cy: Y(D.epi[1]), r: k * 10 * K, "class": "zs-on" }, sv); });
        var IZ = { "Quibdó": 0, "Unión Panamericana": 1, "Istmina": 2, "San José del Palmar": 3 }, DE = { "Manizales": 0, "Pereira": 1, "Armenia": 2, "Cali": 3 }, por = cel ? 4 : 6, sig = [cel ? 14 : 20, cel ? 14 : 20], cajas = [], alto = D.c.reduce(function (a, c) { var l = c[0] in IZ ? 0 : 1; a[l] += 19 + Math.ceil(c[3].length / por) * (Q + G) ; return a; }, [0, 0]), aire = alto.map(function (a) { return lim((H - 24 - a) / 4, 4, 34); });
        D.c.map(function (c, i) { return [c, i]; }).sort(function (a, b) { var p = a[0][0], q = b[0][0]; return (p in IZ ? IZ[p] : DE[p]) - (q in IZ ? IZ[q] : DE[q]); }).forEach(function (z) {
          var c = z[0], l = c[0] in IZ ? 0 : 1, n = c[3].length, an = Math.min(n, por) * (Q + G) - G, x = l ? W - (cel ? 8 : 26) - (Math.min(por, 11) * (Q + G) - G) : (cel ? 8 : 26), y = sig[l], fi = Math.ceil(n / por); sig[l] += 19 + fi * (Q + G) + aire[l]; cajas.push([c, z[1], x, y, an, l]);
          var xa = l ? x - 7 : x + Math.max(an, 0) + 7, ya = y + 19 + Q / 2; s("path", { d: "M" + xa + " " + ya + "L" + X(c[1]).toFixed(1) + " " + Y(c[2]).toFixed(1), "class": "zs-l" }, sv); s("circle", { cx: X(c[1]), cy: Y(c[2]), r: 4, "class": "zs-p" }, sv);
        });
        var ep = s("g", { transform: "translate(" + X(D.epi[0]) + " " + Y(D.epi[1]) + ")", "class": "zs-e" }, sv); s("path", { d: "M-9 0H9M0 -9V9" }, ep); s("text", cel ? { x: 0, y: 24, "text-anchor": "middle" } : { x: 12, y: -8 }, ep).textContent = "M7,4".replace(",", en() ? "." : ",");
        var orden = []; cajas.forEach(function (k) {
          s("text", { x: k[2], y: k[3] + 11, "class": "zs-t" }, sv).textContent = W > 280 ? cel && k[0][0] === "Unión Panamericana" ? "U. Panamericana" : k[0][0] : { "Unión Panamericana": "U. Panam.", "San José del Palmar": "S. J. Palmar" }[k[0][0]] || k[0][0];
          k[0][3].forEach(function (q, j) {
            var si = q[3] >= e.m, ya = e.s && e.s[0] === k[1] && e.s[1] === j, r = s("rect", { x: k[2] + j % por * (Q + G), y: k[3] + 19 + (j / por | 0) * (Q + G), width: Q, height: Q, "class": "zs-c" + (si ? " si" : "") + (ya ? " ya" : ""), role: "button", tabindex: orden.length ? -1 : 0, "aria-label": q[0] + ", " + k[0][0] + ": " + q[3] + (q[3] === 1 ? T(" fuente", " source") : T(" fuentes", " sources")) }, sv);
            s("text", { x: k[2] + j % por * (Q + G) + Q / 2, y: k[3] + 19 + (j / por | 0) * (Q + G) + Q / 2 + 4.5, "class": "zs-n" + (si ? " si" : "") }, sv).textContent = q[3]; orden.push([r, k[1], j]);
          });
        });
        orden.forEach(function (z, i) {
          function elige() { e.s = e.s && e.s[0] === z[1] && e.s[1] === z[2] ? null : [z[1], z[2]]; orden.forEach(function (u) { u[0].classList.toggle("ya", !!e.s && u[1] === e.s[0] && u[2] === e.s[1]); }); dice(); }
          z[0].addEventListener("click", elige); z[0].addEventListener("keydown", function (ev) { var k = ev.key, j = k === "ArrowRight" || k === "ArrowDown" ? i + 1 : k === "ArrowLeft" || k === "ArrowUp" ? i - 1 : -1; if (k === "Enter" || k === " ") { ev.preventDefault(); elige(); } else if (orden[j]) { ev.preventDefault(); ev.stopPropagation(); z[0].tabIndex = -1; orden[j][0].tabIndex = 0; orden[j][0].focus(); } });
        });
      }
      o.v.addEventListener("pointerdown", function (ev) { if (ev.target.closest(".zs-c")) ev.stopPropagation(); });
      o.pinta = dibuja; new ResizeObserver(function () { if (o.v.clientWidth !== W) dibuja(); }).observe(o.v); dibuja();
      o.c.appendChild(h("span", "cv-q", T("Cada cuadro es un lugar y el número, sus fuentes. ¿Cuántas le pides?", "Each square is a place and the number, its sources. How many do you ask for?"))); o.uno(["1", "2", "3", "4"].map(function (k) { return k + (k === "4" ? "" : "+"); }), e.m - 1, function (i) { e.m = i + 1; e.s = null; dibuja(); dice(); }, T("Mínimo de fuentes", "Minimum sources")); dice(); return o;
    }],

    /* ---------- buses: diez minutos reales del feed abierto ---------- */
    buses: ["buses.json", function (caja, e, D) {
      var o = marco(caja, e, T("Buses entre las calles 63 y 72 de Bogotá, durante diez minutos reales", "Buses between Calle 63 and Calle 72 in Bogotá, over ten real minutes")), bar; e.t = e.t == null ? 150 : e.t; e.e = e.e == null ? 1 : e.e;
      if (!D.C) { D.C = D.calles.map(function (q) { return sinDelta(q, 0, 1); }); D.R = D.b.map(function (b) { var p = []; for (var i = 0; i < b[2].length; i += 3) p.push([b[2][i], b[2][i + 1], b[2][i + 2]]); return { r: b[0], s: b[1], p: p }; }); }
      var A = D.est[0], B = D.est[1], L = Math.hypot(B[1] - A[1], B[2] - A[2]), ax = (B[1] - A[1]) / L, ay = (B[2] - A[2]) / L, mx = (A[1] + B[1]) / 2, my = (A[2] + B[2]) / 2;
      function en_(b, t) { var p = b.p, f = p[p.length - 1]; if (t < p[0][0] || t > f[0] + 75) return null; if (t >= f[0]) return f.slice(1); var a = entre(p, t, 0), q = p[a[0]], r = p[a[0] + 1]; return [q[1] + (r[1] - q[1]) * a[1], q[2] + (r[2] - q[2]) * a[1]]; }
      function cerca() { var E = D.est[e.e], m = null; D.R.forEach(function (b) { var q = en_(b, e.t); if (!q) return; var x = Math.hypot(q[0] - E[1], q[1] - E[2]); if (!m || x < m.d) m = { d: x, b: b, q: q }; }); return m; }
      function hora() { var z = D.hora.split(":"), k = +z[0] * 3600 + +z[1] * 60 + +z[2] + Math.round(e.t), f = function (v) { return (v < 10 ? "0" : "") + v; }; return (k / 3600 | 0) + ":" + f(k / 60 % 60 | 0) + ":" + f(k % 60); }
      function dibuja(g, W, H) {
        var K = W / (o.cel ? 1750 : 2150), X = function (x, y) { return W / 2 + ((x - mx) * ax + (y - my) * ay) * K; }, Y = function (x, y) { return H / 2 + ((x - mx) * ay - (y - my) * ax) * K; };
        g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#3d3d3d"; g.lineWidth = o.cel ? 2 : 3; g.beginPath(); D.C.forEach(function (r) { g.moveTo(X(r[0], r[1]), Y(r[0], r[1])); for (var i = 2; i < r.length; i += 2) g.lineTo(X(r[i], r[i + 1]), Y(r[i], r[i + 1])); }); g.stroke();
        var n = 0, m = cerca(); D.R.map(function (b) { return [b, en_(b, e.t)]; }).filter(function (z) { return z[1]; }).sort(function (a, b) { return b[0].s - a[0].s; }).forEach(function (z) {
          var b = z[0], q = z[1], x = X(q[0], q[1]), y = Y(q[0], q[1]); if (x < -20 || x > W + 20 || y < -20 || y > H + 20) return; n++;
          g.beginPath(); for (var k = Math.max(b.p[0][0], e.t - 70); k < e.t; k += 14) { var a = en_(b, k); if (a) g.lineTo(X(a[0], a[1]), Y(a[0], a[1])); } g.lineTo(x, y); g.strokeStyle = b.s ? "rgba(255,255,255,.42)" : "rgba(226,35,26,.75)"; g.lineWidth = 2.6; g.stroke();
          g.beginPath(); g.arc(x, y, o.cel ? 3.4 : 4.6, 0, TAU); g.fillStyle = b.s === 0 ? "#e2231a" : b.s === 1 ? "#fff" : "#9a9a9a"; g.fill(); g.strokeStyle = "#0b0b0b"; g.lineWidth = 1.4; g.stroke();
        }); e.n = n;
        D.est.forEach(function (E, i) { var x = X(E[1], E[2]), y = Y(E[1], E[2]), si = i === e.e; g.strokeStyle = "#fff"; g.lineWidth = si ? 3 : 1.6; g.strokeRect(x - 9, y - 9, 18, 18); rotulo(g, E[0], lim(x, 40, W - 40), y - 26, "c", si ? "#fff" : "#0b0b0b", si ? "#0b0b0b" : "#fff"); });
        if (m) { var E = D.est[e.e], x = X(m.q[0], m.q[1]), y = Y(m.q[0], m.q[1]); g.beginPath(); g.moveTo(X(E[1], E[2]), Y(E[1], E[2])); g.lineTo(x, y); g.strokeStyle = "#e2231a"; g.lineWidth = 3; g.stroke(); g.beginPath(); g.arc(x, y, 10, 0, TAU); g.stroke(); if (m.b.r) rotulo(g, m.b.r, x, y + 25, "c", "#e2231a"); }
        var ly = H - 13; g.font = "600 13px Archivo,Arial,sans-serif"; var xx = 12; [["#e2231a", "TransMilenio"], ["#fff", T("Zonal", "Local")], ["#9a9a9a", T("Sin dato", "No data")]].forEach(function (q) { var a = g.measureText(q[1]).width; g.fillStyle = "#0b0b0b"; g.fillRect(xx - 5, ly - 11, a + 27, 22); g.fillStyle = q[0]; g.beginPath(); g.arc(xx + 5, ly, 4.5, 0, TAU); g.fill(); g.fillStyle = "#fff"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(q[1], xx + 15, ly + .5); xx += a + 31; });
        rotulo(g, T("Norte →", "North →"), W - 8, 15, "d");
      }
      function dice() { var m = cerca(); o.di(m ? num(Math.round(m.d / 10) * 10) + " m" : "—", T("al bus más cercano a " + D.est[e.e][0] + " a las " + hora() + (m && m.b.r ? ", ruta " + m.b.r : ""), "to the bus closest to " + D.est[e.e][0] + " at " + hora() + (m && m.b.r ? ", route " + m.b.r : ""))); }
      function pon(t, b) { e.t = lim(t, 0, D.dur); if (b) bar.pon(e.t); dice(); o.pinta(); }
      o.lienzo(dibuja); bar = o.barra(T("Hora", "Time"), 0, D.dur, 5, e.t, function (v) { e.t = v; return hora(); }, function (v) { pon(v); });
      o.uno(["Calle 63", "Calle 72"], e.e, function (i) { e.e = i; pon(e.t); }, T("Estación", "Station")); o.correr(T("Ver los 10 minutos", "Watch the 10 minutes"), function (dt) { if (e.t >= D.dur - 1) e.t = 0; pon(e.t + dt * 34, 1); return e.t < D.dur - .5; });
      o.arrastra(function (dx) { if (dx) pon(e.t + dx / o.W * 300, 1); }); dice(); return o;
    }],

    /* ---------- clima: qué tan lejos queda la estación más cercana ---------- */
    downscaling: ["clima.json", function (caja, e, D) {
      var o = marco(caja, e, T("Mapa de Colombia y Ecuador con 635 estaciones de clima", "Map of Colombia and Ecuador with 635 climate stations")), im = new Image(), tierra = null, V = {}, rad = Math.PI / 180, my = function (la) { return Math.log(Math.tan(Math.PI / 4 + la * rad / 2)) / rad; }, y0 = my(D.b[1]), y1 = my(D.b[3]); e.p = e.p || [-74.08, 4.65]; e.l = e.l == null ? 0 : e.l;
      var S = []; for (var i = 0; i < D.p.length; i += 3) S.push([D.p[i] / 100, D.p[i + 1] / 100, D.p[i + 2]]);
      function cerca(p) { var m = 1e9, k = null; S.forEach(function (q) { var a = (q[0] - p[0]) * Math.cos((q[1] + p[1]) / 2 * rad), b = q[1] - p[1], x = a * a + b * b; if (x < m) { m = x; k = q; } }); return [Math.sqrt(m) * 111.195, k]; }
      function X(lo) { return V.x + (lo - D.b[0]) / (D.b[2] - D.b[0]) * V.w; } function Y(la) { return V.y + (y1 - my(la)) / (y1 - y0) * V.h; }
      function dibuja(g, W, H) {
        V.h = H * (o.cel ? 1 : 1.06); V.w = V.h * .7778; V.x = (o.cel ? .5 : .27) * W - V.w / 2; V.y = o.cel ? 0 : -H * .02; if (im.naturalWidth) g.drawImage(im, V.x, V.y, V.w, V.h);
        g.fillStyle = "#0b0b0b"; S.forEach(function (q) { g.beginPath(); g.arc(X(q[0]), Y(q[1]), o.cel ? 1.5 : 1.9, 0, TAU); g.fill(); });
        var c = cerca(e.p), x = X(e.p[0]), y = Y(e.p[1]), a = X(c[1][0]), b = Y(c[1][1]), r = Math.hypot(a - x, b - y); g.beginPath(); g.arc(x, y, Math.max(r, 1), 0, TAU); g.fillStyle = "rgba(11,11,11,.28)"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 4; g.stroke(); g.strokeStyle = "#e2231a"; g.lineWidth = 2.4; g.stroke();
        g.beginPath(); g.moveTo(x, y); g.lineTo(a, b); g.stroke(); g.beginPath(); g.arc(a, b, 5, 0, TAU); g.fillStyle = "#0b0b0b"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2; g.stroke(); g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fillStyle = "#e2231a"; g.fill(); g.lineWidth = 3; g.stroke();
        if (o.cel) return; var hx = W * .56, hw = W * .4, hy = H * .8, hh = H * .46, bw = hw / D.h.length, mx = Math.max.apply(null, D.h), km = c[0], cual = lim(km / 20 | 0, 0, D.h.length - 1); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillStyle = "#fff"; g.font = "700 27px Jost,Arial,sans-serif"; g.fillText(D.mas50 + T(" % de Colombia", "% of Colombia"), hx, H * .13); g.font = "500 16px Archivo,Arial,sans-serif"; g.fillStyle = "#d2d2d2"; g.fillText(T("queda a más de 50 km de una estación.", "is more than 50 km from a station."), hx, H * .13 + 23);
        D.h.forEach(function (v, i) { var a = Math.max(v / mx * hh, v ? 2 : 0); g.fillStyle = i === cual ? "#e2231a" : "#8a8a8a"; g.fillRect(hx + i * bw + 1.5, hy - a, bw - 3, a); }); g.fillStyle = "#8a8a8a"; g.fillRect(hx, hy, hw, 1.5); g.font = "600 13px Archivo,Arial,sans-serif"; g.fillStyle = "#d2d2d2"; g.textBaseline = "top"; [0, 100, 200, 300].forEach(function (k) { g.textAlign = k ? "center" : "left"; g.fillText(k + (k === 300 ? " km" : ""), hx + k / 20 * bw, hy + 8); });
        g.textAlign = "left"; g.fillText(T("Distancia a la estación más cercana", "Distance to the nearest station"), hx, hy + 27); var tx = hx + (cual + .5) * bw, ty = hy - Math.max(D.h[cual] / mx * hh, 2) - 16; rotulo(g, T("Tu punto", "Your point"), lim(tx, hx + 34, hx + hw - 34), ty, "c", "#e2231a");
      }
      function dice() { var k = cerca(e.p)[0]; o.di(num(k < 10 ? k : Math.round(k), k < 10 ? 1 : 0) + " km", e.l === 1 ? T("hasta la estación más cercana. Es el punto de Colombia más lejos de una.", "to the nearest station. It is the point in Colombia furthest from one.") : T("hasta la estación más cercana. Mueve el punto rojo por el mapa.", "to the nearest station. Move the red dot across the map.")); }
      im.onload = function () { try { var c = h("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = 175; c.height = 225; g.drawImage(im, 0, 0, 175, 225); tierra = g.getImageData(0, 0, 175, 225).data; } catch (_) {} o.pinta(); }; im.src = RAIZ + "clima.webp";
      o.lienzo(dibuja); var B = o.uno(["Bogotá", T("El punto más lejano", "The furthest point"), "Quito"], e.l, function (i) { e.l = i; e.p = [[-74.08, 4.65], D.lejos.slice(0, 2), [-78.49, -.2]][i]; dice(); o.pinta(); }, T("Ir a un lugar", "Go to a place"));
      o.arrastra(function (dx, dy, x, y) { var a = (x - V.x) / V.w, b = (y - V.y) / V.h, i = ((b * 225 | 0) * 175 + (a * 175 | 0)) * 4 + 3; if (a < 0 || b < 0 || a >= 1 || b >= 1 || (tierra && tierra[i] < 60)) return; e.p = [D.b[0] + a * (D.b[2] - D.b[0]), (Math.atan(Math.exp((y1 - b * (y1 - y0)) * rad)) * 2 - Math.PI / 2) / rad]; e.l = -1; B.marca(-1); dice(); o.pinta(); });
      dice(); return o;
    }],

    /* ---------- corredor de 230 kV: el cable baja cuando se calienta ---------- */
    "energia-demo": ["cable.json", function (caja, e, D) {
      var o = marco(caja, e, T("Perfil del corredor de 230 kV: suelo, árboles y cable, con la distancia más corta", "Profile of the 230 kV corridor: ground, trees and wire, with the shortest distance")), E = D.E, m0 = 0; e.t = e.t || 0;
      function cab(i, k, u, dT) { var L = E[i + 1][1] - E[i][1], p = D.f[i][k], q = D.f[i + 1][k], c = Math.sqrt(D.C[i][k] * D.C[i][k] + D.k * dT) * L; return [p[0] + u * (q[0] - p[0]), p[1] + u * (q[1] - p[1]) - c * L * u * (1 - u), (q[1] - p[1]) / L - c * (1 - 2 * u)]; }
      function minimo(dT) { var m = { d: 1e9 }; D.v.forEach(function (v) { for (var i = 0; i < E.length - 1; i++) if (v[0] >= E[i][1] && v[0] <= E[i + 1][1]) { var u = (v[0] - E[i][1]) / (E[i + 1][1] - E[i][1]); for (var k = 0; k < 3; k++) { var c = cab(i, k, u, dT), x = Math.hypot(v[1] - c[0], (v[2] - c[1]) / Math.hypot(1, c[2])); if (x < m.d) m = { d: x, v: v, i: i, k: k, u: u, z: c[1] }; } break; } }); return m; }
      m0 = minimo(0).d;
      function dibuja(g, W, H) {
        var m = minimo(e.t), z0 = 1e9, z1 = -1e9, i, j; for (i = 1; i < D.suelo.length; i += 2) z0 = Math.min(z0, D.suelo[i]); E.forEach(function (q) { z1 = Math.max(z1, q[2] + q[3]); }); var KX = (W - 28) / (E[E.length - 1][1] + 14), KZ = (H - (o.cel ? 30 : 46)) / (z1 - z0), X = function (q) { return 14 + (q + 7) * KX; }, Y = function (z) { return H - 14 - (z - z0) * KZ; };
        g.beginPath(); g.moveTo(X(D.techo[0]), H); for (i = 0; i < D.techo.length; i += 2) g.lineTo(X(D.techo[i]), Y(D.techo[i + 1])); g.lineTo(X(D.techo[D.techo.length - 2]), H); g.fillStyle = "#4d5a47"; g.fill();
        g.beginPath(); g.moveTo(0, H); for (i = 0; i < D.suelo.length; i += 2) g.lineTo(i ? i > D.suelo.length - 3 ? W : X(D.suelo[i]) : 0, Y(D.suelo[i + 1])); g.lineTo(W, H); g.fillStyle = "#262626"; g.fill(); g.strokeStyle = "#8a8a8a"; g.lineWidth = 1.4; g.stroke();
        E.forEach(function (q) { g.strokeStyle = "#fff"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(X(q[1]), Y(q[2])); g.lineTo(X(q[1]), Y(q[2] + q[3])); g.moveTo(X(q[1]) - 7, Y(q[2] + q[4])); g.lineTo(X(q[1]) + 7, Y(q[2] + q[4])); g.stroke(); });
        function linea(dT, c, a) { for (i = 0; i < E.length - 1; i++) for (var k = 0; k < 3; k++) { g.beginPath(); for (j = 0; j <= 24; j++) { var u = j / 24; g.lineTo(X(E[i][1] + u * (E[i + 1][1] - E[i][1])), Y(cab(i, k, u, dT)[1])); } g.strokeStyle = c; g.lineWidth = a; g.stroke(); } }
        if (e.t) { g.setLineDash([3, 5]); linea(0, "rgba(255,255,255,.55)", 1.2); g.setLineDash([]); } linea(e.t, e.t ? "#ff5a4f" : "#fff", 2);
        var x = X(m.v[0]), y = Y((m.z + m.v[2]) / 2), r = o.cel ? 62 : 92, lx = lim(x + (x < W / 2 ? 1 : -1) * (o.cel ? 118 : 215), r + 6, W - r - 6), ly = r + (o.cel ? 4 : 10), q = r / 13;
        g.strokeStyle = "#e2231a"; g.lineWidth = 2.5; g.strokeRect(x - 13, y - 16, 26, 32); g.beginPath(); g.moveTo(x + (lx > x ? 13 : -13), y - 8); g.lineTo(lx + (lx > x ? -r : r) * .94, ly + r * .34); g.stroke(); rotulo(g, T("Alturas ", "Heights ") + "×" + num(KZ / KX, 1), 8, H - 16, "i");
        g.save(); g.beginPath(); g.arc(lx, ly, r, 0, TAU); g.fillStyle = "#0b0b0b"; g.fill(); g.clip(); var cz = (m.z + m.v[2]) / 2; D.v.forEach(function (v) { var a = (v[0] - m.v[0]) * q, b = (v[2] - cz) * q; if (Math.abs(a) > r || Math.abs(b) > r) return; g.fillStyle = "#8fa583"; g.fillRect(lx + a - 1.6, ly - b - 1.6, 3.2, 3.2); });
        g.beginPath(); for (j = -14; j <= 14; j++) { var u2 = m.u + j / (E[m.i + 1][1] - E[m.i][1]); g.lineTo(lx + j * q, ly - (cab(m.i, m.k, u2, e.t)[1] - cz) * q); } g.strokeStyle = e.t ? "#ff5a4f" : "#fff"; g.lineWidth = 3.4; g.stroke(); g.beginPath(); g.moveTo(lx, ly - (m.z - cz) * q); g.lineTo(lx, ly - (m.v[2] - cz) * q); g.strokeStyle = "#e2231a"; g.lineWidth = 3; g.stroke(); g.fillStyle = "#e2231a"; g.beginPath(); g.arc(lx, ly - (m.v[2] - cz) * q, 5, 0, TAU); g.fill(); g.restore();
        g.beginPath(); g.arc(lx, ly, r, 0, TAU); g.strokeStyle = "#fff"; g.lineWidth = 2.4; g.stroke(); rotulo(g, T("Cable", "Wire"), lx + (lx > W / 2 ? -r * .3 : r * .3), ly - (m.z - cz) * q - 15, "c"); rotulo(g, T("Árbol", "Tree"), lx + (lx > W / 2 ? -r * .3 : r * .3), ly - (m.v[2] - cz) * q + 17, "c");
        e.m = m;
      }
      function dice() { var k = minimo(e.t).d; o.di(num(k, 2) + " m", e.t ? T("entre el cable y el árbol más cercano, con el cable " + e.t + " °C más caliente: " + num(m0 - k, 2) + " m menos.", "between the wire and the nearest tree, with the wire " + e.t + " °C hotter: " + num(m0 - k, 2) + " m less.") : T("entre el cable y el árbol más cercano, el día del vuelo. Calienta el cable.", "between the wire and the nearest tree, on the day of the flight. Heat the wire.")); }
      var bar; function pon(t, b) { e.t = Math.round(lim(t, 0, 60)); if (b) bar.pon(e.t); dice(); o.pinta(); }
      o.lienzo(dibuja); bar = o.barra(T("Cuánto se calienta el cable", "How much the wire heats up"), 0, 60, 1, e.t, function (v) { return "+" + v + " °C"; }, function (v) { pon(v); }); o.uno([T("Día del vuelo", "Flight day"), "+30 °C", "+60 °C"], [0, 30, 60].indexOf(e.t), function (i) { var a = e.t, z = i * 30, t0 = performance.now(); if (calma()) return pon(z, 1); requestAnimationFrame(function f(q) { var k = suave(0, 520, q - t0); pon(a + (z - a) * k, 1); if (k < 1) requestAnimationFrame(f); }); }, T("Temperatura", "Temperature"));
      o.arrastra(function (dx) { if (dx) { e.f = lim((e.f == null ? e.t : e.f) + dx / o.W * 70, 0, 60); pon(e.f, 1); } else e.f = e.t; }); dice(); return o;
    }]
  };

  /* ---------- el edificio en obra: antes, durante y después, en un solo dibujo ---------- */
  function obra(raiz, e, D, bin) {
    var li = [].slice.call(raiz.querySelectorAll(".etapa")), caja = raiz.querySelector("[data-obra-d]"), o = marco(caja, e, T("El mismo colegio en tres momentos: el lote con sus vecinos, la obra pieza por pieza y el edificio en uso", "The same school at three moments: the plot and its neighbours, the build part by part, and the building in use")), n = D.n, Q = new Uint16Array(bin, 0, n * 3), G = new Uint8Array(bin, n * 6, n), Z = new Uint8Array(bin, n * 7, n), of = h("canvas"), og = of.getContext("2d"), im = null, zb = null, bar, et;
    var nace = e.t == null; e.t = nace ? calma() ? 66 : 24 : e.t; e.a = e.a == null ? .62 : e.a;
    var COL = [[238, 238, 238], [150, 150, 150], [205, 190, 170], [58, 134, 214], [168, 128, 92], [232, 62, 52], [78, 176, 150], [236, 196, 60], [240, 150, 44], [156, 122, 214]].map(function (c) { return 0xff000000 | c[2] << 16 | c[1] << 8 | c[0]; });
    if (!D.V) { D.V = D.vec.map(function (q) { var r = sinDelta(q, 1, 1), x = 0, y = 0, a = 0, m = r.length; for (var i = 0; i < m; i += 2) { x += r[i]; y += r[i + 1]; a += r[i] * r[(i + 3) % m] - r[(i + 2) % m] * r[i + 1]; } if (a < 0) { var z = []; for (i = m - 2; i >= 0; i -= 2) z.push(r[i], r[i + 1]); r = z; } return { h: q[0] * 2.8, r: r, x: x * 2 / m, y: y * 2 / m }; }); D.L = sinDelta(D.lote, 0, 10); D.F = sinDelta(D.piso, 0, 10); D.A = D.aulas.map(function (q) { return sinDelta(q, 0, 10); }); }
    // en estos datos el plano es x (oriente) y z (sur), y la altura es y
    function dibuja(g, W, H) {
      var t = e.t, ant = suave(0, 26, t), k = t < 33 ? 0 : lim((t - 33) / 33, 0, 1), des = suave(68, 76, t), c = Math.cos(e.a), q = Math.sin(e.a), cerca = suave(24, 44, t), K = (o.cel ? W / 200 : Math.min(W / 330, H / 118)) * (1 + cerca * (o.cel ? 1 : 1.3)), X0 = W * (o.cel ? .5 - .05 * cerca : .5), Y0 = H * (o.cel ? .6 + .1 * cerca : .62), i, j;
      function px(x, z) { return X0 + (x * c + z * q) * K; } function py(x, z, y) { return Y0 + (-x * q + z * c) * K * .5 - (y + 1.7) * K * .86; }
      function trazo(r, y) { g.beginPath(); for (var i = 0; i < r.length; i += 2) g.lineTo(px(r[i], r[i + 1]), py(r[i], r[i + 1], y)); g.closePath(); }
      var V = D.V.filter(function (b) { var x = px(b.x, b.y), y = py(b.x, b.y, 0); b.v = -b.x * q + b.y * c; return x > -60 && x < W + 60 && y > -40 && y < H + 60; }).sort(function (a, b) { return a.v - b.v; });
      function casa(b) {
        var r = b.r, m = r.length, y1 = -1.7 + b.h * ant; g.globalAlpha = 1 - .35 * cerca;
        for (i = 0; i < m; i += 2) { j = (i + 2) % m; var dx = r[j] - r[i], dz = r[j + 1] - r[i + 1], l = Math.hypot(dx, dz) || 1, nu = (dz * c - dx * q) / l, nv = (-dz * q - dx * c) / l; if (nv <= 0) continue; var s1 = Math.round(40 - nu * 16); g.fillStyle = "rgb(" + s1 + "," + s1 + "," + s1 + ")"; g.beginPath(); g.moveTo(px(r[i], r[i + 1]), py(r[i], r[i + 1], -1.7)); g.lineTo(px(r[j], r[j + 1]), py(r[j], r[j + 1], -1.7)); g.lineTo(px(r[j], r[j + 1]), py(r[j], r[j + 1], y1)); g.lineTo(px(r[i], r[i + 1]), py(r[i], r[i + 1], y1)); g.fill(); }
        var a = 74 + Math.min(b.h, 30) * 1.5 | 0; trazo(r, y1); g.fillStyle = "rgb(" + a + "," + a + "," + a + ")"; g.fill(); g.strokeStyle = "rgba(0,0,0,.5)"; g.lineWidth = 1; g.stroke(); g.globalAlpha = 1;
      }
      var fr = V.filter(function (b) { return b.v > 0; }); V.forEach(function (b) { if (b.v <= 0) casa(b); });
      trazo(D.L, -1.7); g.fillStyle = "rgba(226,35,26," + (.2 * (1 - cerca * .6)).toFixed(2) + ")"; g.fill(); g.strokeStyle = "#e2231a"; g.lineWidth = 2.6; g.stroke();
      fr.forEach(casa);
      if (t < 60) { g.setLineDash([4, 5]); g.strokeStyle = "rgba(255,255,255," + (.9 * (1 - suave(40, 60, t))).toFixed(2) + ")"; g.lineWidth = 1.5; [-1.7, 1.65, 5, 8.35, 11.6].forEach(function (y, i) { if (t > 6 + i * 4) { trazo(D.F, y); g.stroke(); } }); g.setLineDash([]); }
      if (k > 0) {
        var f = Math.min(o.k, 1.5), w1 = Math.round(W * f), h1 = Math.round(H * f), m = Math.round(n * k), a = D.lo, b = D.hi, sx = (b[0] - a[0]) / 65535, sy = (b[1] - a[1]) / 65535, sz = (b[2] - a[2]) / 65535, r = o.cel ? 3 : 4, nl = Z[Math.max(m - 1, 0)]; D.niv.forEach(function (v, i) { if (i > nl || (i && v[3] <= D.niv[i - 1][3])) return; trazo(D.F, v[3] - .05); g.fillStyle = "rgba(255,255,255," + (.1 * (1 - des * .7)).toFixed(3) + ")"; g.fill(); g.strokeStyle = "rgba(255,255,255," + (.75 * (1 - des * .8)).toFixed(2) + ")"; g.lineWidth = 1.3; g.stroke(); }); if (of.width !== w1 || of.height !== h1 || !im) { of.width = w1; of.height = h1; im = og.createImageData(w1, h1); zb = new Float32Array(w1 * h1); } var P = new Uint32Array(im.data.buffer); P.fill(0); zb.fill(-1e9);
        for (i = 0; i < m; i++) {
          var x = a[0] + Q[i * 3] * sx, y = a[1] + Q[i * 3 + 1] * sy, z = a[2] + Q[i * 3 + 2] * sz, cae = i > m - 420 && k < 1 && !calma() ? (i - m + 420) / 420 * 5 : 0, u = px(x, z) * f | 0, v = py(x, z, y + cae) * f | 0, pr = (-x * q + z * c) * .86 + y * .5, cl = G[i], al = des ? (cl === 0 ? 1 : 1 - .8 * des) : 1; if (u < 1 || v < 1 || u > w1 - 5 || v > h1 - 5) continue;
          var co = COL[cl]; if (al < 1) co = 0xff000000 | (co >> 16 & 255) * al << 16 | (co >> 8 & 255) * al << 8 | (co & 255) * al; else if (des) co = 0xff000000 | (150 * des + (co >> 16 & 255) * (1 - des)) << 16 | (150 * des + (co >> 8 & 255) * (1 - des)) << 8 | (150 * des + (co & 255) * (1 - des));
          for (var p = 0; p < r; p++) for (var p2 = 0; p2 < r; p2++) { var w2 = (v + p2) * w1 + u + p; if (zb[w2] < pr) { zb[w2] = pr; P[w2] = co; } }
        }
        og.putImageData(im, 0, 0); g.drawImage(of, 0, 0, W, H);
      }
      if (des > 0) {
        g.globalAlpha = des; D.A.forEach(function (r) { trazo(r, D.aulaY); g.fillStyle = "rgba(255,255,255,.14)"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 1.2; g.stroke(); });
        var ns = suave(84, 98, t) * D.sens.length | 0; g.fillStyle = "#ffd54a"; for (i = 0; i < ns; i++) g.fillRect(px(D.sens[i][0], D.sens[i][2]) - 1.7, py(D.sens[i][0], D.sens[i][2], D.sens[i][1]) - 1.7, 3.4, 3.4);
        var R = D.ruta, av = suave(70, 90, t) * (R.length - 1), u0; g.beginPath(); for (i = 0; i <= av; i++) { u0 = R[i]; g.lineTo(px(R[i][0], R[i][2]), py(R[i][0], R[i][2], R[i][1])); } g.lineJoin = g.lineCap = "round"; g.strokeStyle = "#fff"; g.lineWidth = 7; g.stroke(); g.strokeStyle = "#e2231a"; g.lineWidth = 4.4; g.stroke();
        if (u0) { g.beginPath(); g.arc(px(u0[0], u0[2]), py(u0[0], u0[2], u0[1]), 7, 0, TAU); g.fillStyle = "#e2231a"; g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 2.6; g.stroke(); } if (t > 89) rotulo(g, T("Aula 5", "Classroom 5"), px(u0[0], u0[2]) - 16, py(u0[0], u0[2], u0[1]) - 6, "d", "#fff", "#0b0b0b"); g.globalAlpha = 1;
      }
      if (k > 0 && !des && !o.cel) { var C = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (i = Math.round(n * k) - 1; i >= 0; i--) C[G[i]]++; g.font = "600 13.5px Archivo,Arial,sans-serif"; g.fillStyle = "rgba(11,11,11,.86)"; g.fillRect(6, 6, 100 + Math.max.apply(null, D.grupos.map(function (z) { return g.measureText(z[en() ? 1 : 0]).width; })), 10 + 23 * C.filter(Boolean).length); g.textBaseline = "middle"; C.map(function (v, i) { return [v, i]; }).filter(function (z) { return z[0]; }).sort(function (a, b) { return D.grupos[b[1]][2] - D.grupos[a[1]][2]; }).forEach(function (z, i) { var y = 22 + i * 23, co = COL[z[1]]; g.fillStyle = "rgb(" + (co & 255) + "," + (co >> 8 & 255) + "," + (co >> 16 & 255) + ")"; g.fillRect(16, y - 5.5, 11, 11); g.fillStyle = "#fff"; g.textAlign = "right"; g.fillText(num(z[0]), 78, y); g.fillStyle = "#d2d2d2"; g.textAlign = "left"; g.fillText(D.grupos[z[1]][en() ? 1 : 0], 88, y); }); }
      if (k > 0 && !des && o.cel) { g.font = "600 12px Archivo,Arial,sans-serif"; g.textBaseline = "middle"; g.textAlign = "left"; g.fillStyle = "rgba(11,11,11,.8)"; g.fillRect(0, 0, W, 98); D.grupos.map(function (z, i) { return [z, i]; }).sort(function (a, b) { return b[0][2] - a[0][2]; }).forEach(function (z, i) { var x = i % 2 ? W * (W < 350 ? .56 : .52) : W < 350 ? 8 : 12, y = 14 + (i >> 1) * 17.6, co = COL[z[1]]; g.fillStyle = "rgb(" + (co & 255) + "," + (co >> 8 & 255) + "," + (co >> 16 & 255) + ")"; g.fillRect(x, y - 5, 10, 10); g.fillStyle = "#e6e6e6"; g.fillText(z[0][en() ? 1 : 0], x + 16, y + .5); }); }
      if (t < 33) rotulo(g, T("Lote: ", "Plot: ") + num(D.lote_m2) + " m²", px(o.cel ? -72 : -98, 8), py(o.cel ? -72 : -98, 8, -1.7), "c", "#e2231a");
    }
    function paso(t) { return t < 33 ? 0 : t < 67 ? 1 : 2; }
    function dice() {
      var t = e.t, p = paso(t); if (p === 0) o.di(num(D.V.length), T("construcciones vecinas alrededor del lote, con los pisos que registra Catastro", "neighbouring buildings around the plot, with the floors on record at the cadastre"));
      else if (p === 1) { var m = Math.max(1, Math.round(n * lim((t - 33) / 33, 0, 1))), g = D.grupos[G[m - 1]], v = D.niv[Z[m - 1]]; o.di(num(m) + T(" piezas", " parts"), m >= n ? T("puestas, todas con su identificador: el modelo está completo", "in place, each with its own ID: the model is complete") : T("de " + num(n) + ", el modelo de un colegio. Ahora: " + v[0] + ", " + g[0].toLowerCase(), "of " + num(n) + ", the model of a school. Now: " + v[1] + ", " + g[1].toLowerCase())); }
      else o.di(num(D.ruta_m) + " m", T("a pie de la entrada al aula 5. En amarillo, " + D.sens_n + " sensores puestos en el modelo", "on foot from the entrance to classroom 5. In yellow, " + D.sens_n + " sensors placed in the model"));
      if (e.p !== p) { e.p = p; li.forEach(function (x, i) { x.classList.toggle("ya", i === p); }); if (et) et.marca(p); }
    }
    function pon(t, b) { e.t = lim(t, 0, 100); if (b) bar.pon(e.t); dice(); o.pinta(); }
    e.p = -1; raiz.classList.add("is-on"); o.lienzo(dibuja);
    et = o.uno([T("Antes", "Before"), T("Durante", "During"), T("Después", "After")], paso(e.t), function (i) { o.para(); var a = e.t, z = [24, 66, 100][i], t0 = performance.now(); if (calma()) return pon(z, 1); requestAnimationFrame(function f(q) { var k = suave(0, 1500, q - t0); if (o.parado) return; pon(a + (z - a) * k, 1); if (k < 1) requestAnimationFrame(f); }); }, T("Etapa", "Stage")); et.classList.add("grande");
    bar = o.barra(T("Avance de la obra", "Progress of the build"), 0, 100, .5, e.t, function (v) { return [T("Antes de la obra", "Before construction"), T("Durante la obra", "During construction"), T("Después de la entrega", "After handover")][paso(v)]; }, function (v) { pon(v); });
    o.correr(T("Construirlo", "Build it"), function (dt) { var z = o.hasta || 99.9; if (!o.hasta && e.t >= 99.9) e.t = 0; pon(Math.min(e.t + dt * 7, z), 1); return e.t < z || (o.hasta = 0) > 0; });
    var pa = o.para; o.para = function () { o.hasta = 0; pa(); }; o.arrastra(function (dx) { e.a -= dx * .006; o.pinta(); }); dice();
    if (nace && !calma()) { o.hasta = 66; var una = new IntersectionObserver(function (s) { if (!s[0].isIntersecting) return; una.disconnect(); if (o.hasta && e.t === 24) { o.vivo = true; o.va(); } }, { threshold: .6 }); una.observe(o.v); }   // la primera vez se construye sola; cualquier toque la detiene
    return o;
  }

  /* ---------- quién se enciende y cuándo ---------- */
  var todas = [], ojo = new IntersectionObserver(function (es) { es.forEach(function (x) { var q = x.target._pz; if (!q) return; q.ve = x.isIntersecting; if (q.o) q.o.vivo = q.ve; if (q.ve) arma(q); }); }, { rootMargin: "160px 0px" });
  function arma(q) {
    if (q.o || q.va || !q.toca()) return; q.va = true;
    Promise.all([].concat(q.f).map(baja)).then(function (r) { q.va = false; q.o = q.hace.apply(null, [q.n, q.e].concat(r)); q.o.vivo = q.ve; q.n.classList.add("is-vivo"); if (q.sale) q.sale(q); }).catch(function () { q.va = false; q.n.classList.add("sin"); });   // si no hay datos queda la foto
  }
  d.querySelectorAll("[data-caso]").forEach(function (n) { var m = M[n.dataset.caso]; if (!m) return; var li = n.closest(".case"), q = n._pz = { n: n, e: {}, f: m[0], hace: m[1], toca: function () { return !li.closest(".biombo.is-on") || li.classList.contains("is-frente"); } }; todas.push(q); ojo.observe(n); });
  d.querySelectorAll("[data-obra]").forEach(function (n) { var q = n._pz = { n: n, e: {}, f: ["obra.json", "obra.bin"], hace: obra, toca: function () { return true; } }; todas.push(q); ojo.observe(n); });
  d.addEventListener("biombo:frente", function () { todas.forEach(function (q) { if (q.o && !q.toca() && q.o.para) q.o.para(); if (q.ve) arma(q); }); });
  d.addEventListener("estudio:lang", function () { todas.forEach(function (q) { if (!q.o) return; if (q.o.para) q.o.para(); q.o = null; arma(q); }); });
})(document, window);
