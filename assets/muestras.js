/* «En qué puedo ayudar»: cada tema trae una muestra pequeña que funciona ahí mismo, con datos reales (assets/muestras/muestras.json, lo genera tools/muestras.py).
   Todas hablan igual: cifra arriba, dibujo en el centro, botones abajo. En teléfono la lista es un acordeón con la primera abierta. */
(function (d, w) {
  var html = d.documentElement, raiz = d.querySelector("[data-muestras]"); if (!raiz || !w.fetch || !w.IntersectionObserver) return;
  var D = null, N = "http://www.w3.org/2000/svg", hechas = {}, chica = matchMedia("(max-width:700px)"), lis = [].slice.call(raiz.children);
  function en() { return html.dataset.lang === "en"; }
  function T(a, b) { return en() ? b : a; }
  function calma() { return html.classList.contains("calm"); }
  function num(n, c) { return n.toLocaleString(en() ? "en-US" : "es-CO", { minimumFractionDigits: c || 0, maximumFractionDigits: c || 0 }); }
  function h(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function s(t, a, p) { var e = d.createElementNS(N, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function svg(p, W, H, r) {   // z agranda los rótulos cuando el dibujo se encoge: en pantalla nunca bajan de 12 px
    var g = s("svg", { viewBox: "0 0 " + W + " " + H, role: "group", "aria-label": r, preserveAspectRatio: "xMidYMid meet" }, p), k = Math.min(p.clientWidth / W, p.clientHeight / H) || 1;
    g.z = Math.min(1.4, Math.max(1, 12.4 / 12.5 / k)); g.style.setProperty("--z", g.z.toFixed(3)); return g;
  }
  function marca(b, si) { b.setAttribute("aria-pressed", si ? "true" : "false"); }
  function tecla(e, f) { e.addEventListener("click", f); e.addEventListener("keydown", function (ev) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); f(); } }); }
  function boton(p, x, on, f) { var b = h("button", "", x); b.type = "button"; marca(b, on); b.addEventListener("click", function () { f(b); }); p.appendChild(b); return b; }
  function uno(p, ops, k, f) { var g = h("div", "mu-u"), B = ops.map(function (o, i) { return boton(g, o, i === k, function () { B.forEach(function (b, j) { marca(b, j === i); }); f(i); }); }); p.appendChild(g); return B; }
  function minmax(a) { return [Math.min.apply(null, a), Math.max.apply(null, a)]; }

  /* cada muestra recibe {v: lienzo, c: botones, di(cifra, texto), e: estado que sobrevive al cambio de idioma} y devuelve lo que hace al entrar en pantalla */
  var M = {
    ruta: function (o) {
      var R = D.ruta, W = 420, H = 250, e = o.e, raf = 0; e.d = e.d || 0; e.m = e.m || "pie";
      var AL = [-13, 13, 0], ca = Math.cos(-.5), sa = Math.sin(-.5), K = 5.55;
      function pr(x, y, z) { var a = x * ca - (z - 10) * sa, b = x * sa + (z - 10) * ca; return [204 + a * K, 150 + b * K * .5 - y * K * 1.3]; }
      function li(P) { return "M" + P.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join("L"); }
      var g = svg(o.v, W, H, T("Edificio del colegio por pisos, con la ruta desde la entrada", "The school building by floor, with the route from the entrance")), base = s("g", {}, g), linea = s("path", { "class": "r-r" }, g), punto = s("circle", { r: 5.5, "class": "r-b" }, g), ini = pr.apply(null, R.dest[0].pie.p[0]);
      s("circle", { cx: ini[0], cy: ini[1], r: 5, "class": "r-i" }, g); s("text", { x: ini[0] - 10, y: ini[1] + 6 + 12 * g.z, "class": "r-t", "text-anchor": "middle" }, g).textContent = T("Entrada", "Entrance");
      function piso(y, lleno) { s("path", { d: li(R.huella.map(function (q) { return pr(q[0], y, q[1]); })) + "Z", "class": lleno ? "r-l" : "r-v" }, base); }
      var ps = R.dest.map(function (x, i) {
        var q = x.pie.p, f = pr.apply(null, q[q.length - 1]), t = en() ? x.en : x.es, z = g.z, an = t.length * 6.6 * z + 16, iz = i === 2, de = Math.min(10, W - 12 - an - f[0]), b = s("g", { "class": "r-d", tabindex: 0, role: "button", "aria-label": t, transform: "translate(" + f[0].toFixed(1) + " " + f[1].toFixed(1) + ")" }, g);
        s("rect", { x: iz ? -an - 10 : de, y: (AL[i] - 12) * z, width: an, height: 24 * z }, b); s("text", { x: iz ? -an / 2 - 10 : an / 2 + de, y: (AL[i] + 4.5) * z, "text-anchor": "middle" }, b).textContent = t; s("circle", { r: 4.5 }, b); tecla(b, function () { e.d = i; pinta(); }); return b;
      });
      function dice(x, dif) {
        var n = (en() ? x.en : x.es).toLowerCase(), m = num(x[e.m].m) + " m"; if (e.m === "pie") return o.di(m, en() ? "on foot to " + (/\d/.test(n) ? "" : "the ") + n : "a pie hasta " + (/^sala/.test(n) ? "la " : "el ") + n);
        o.di(m, dif > 1 ? T("en silla de ruedas: " + dif + " metros más, por rampas más empinadas que la norma", "in a wheelchair: " + dif + " metres more, on ramps steeper than the standard allows") : T("en silla de ruedas, por la rampa de los carros: 18 % de pendiente", "in a wheelchair, down the car ramp: 18% slope"));
      }
      function pinta() {
        var x = R.dest[e.d], q = x[e.m].p, fin = q[q.length - 1][1]; base.textContent = "";
        [-1.65, 0, 5, 8.2].forEach(function (y) { piso(y, Math.abs(y - fin) < .3); }); if (fin > 8) R.piso3.forEach(function (r) { s("path", { d: li(r.map(function (a) { return pr(a[0], 8.2, a[1]); })) + "Z", "class": "r-s" }, base); });
        linea.setAttribute("d", li(q.map(function (a) { return pr(a[0], a[1], a[2]); }))); ps.forEach(function (b, i) { b.classList.toggle("ya", i === e.d); marca(b, i === e.d); }); dice(x, Math.round(x.silla.m - x.pie.m));
        cancelAnimationFrame(raf); var L = linea.getTotalLength(), t0 = 0, ms = Math.min(2600, 700 + L * 3);
        function pon(k) { var c = linea.getPointAtLength(L * k); punto.setAttribute("cx", c.x); punto.setAttribute("cy", c.y); linea.style.strokeDasharray = L * k + " " + (L + 9); }
        if (calma()) return pon(1); pon(0);
        raf = requestAnimationFrame(function paso(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / ms); pon(k < .5 ? 2 * k * k : 1 - Math.pow(2 - 2 * k, 2) / 2); if (k < 1) raf = requestAnimationFrame(paso); });
      }
      uno(o.c, [T("A pie", "On foot"), T("En silla de ruedas", "In a wheelchair")], e.m === "pie" ? 0 : 1, function (i) { e.m = i ? "silla" : "pie"; pinta(); }); pinta(); return pinta;
    },

    serie: function (o) {
      var W = 420, H = 250, e = o.e, cam = 0; if (e.f === undefined) e.f = true; var NI = [1e5, 1.5e5, 2e5, 2.5e5, 3e5, 4e5, 5e5, 6e5, 7.5e5, 1e6, 1.25e6, 1.5e6, 1.75e6, 2e6, 2.5e6, 3e6, 4e6, 5e6], g = svg(o.v, W, H, T("Serie de 33 hojas, una por departamento", "Series of 33 sheets, one per department")), hj = s("g", { "class": "s-m" }, g), gran = s("g", { "class": "s-g" }, g);
      function corto(n) { return n.indexOf("Archip") ? n : T("San Andrés y Providencia", "San Andrés and Providencia"); }
      function ancho() { return e.h ? 279 : 216; }   // hoja carta, en milímetros
      function esc(x) { var A = e.h ? [250, 146] : [190, 212], k = Math.max(x.w * 1e5 / A[0], x.h * 1e5 / A[1]); return NI.filter(function (n) { return n >= k; })[0]; }
      function hoja(p, x, W1) { var HO = W1 * (e.h ? 216 / 279 : 279 / 216), k = 1e5 / esc(x) * W1 / ancho(); s("rect", { width: W1, height: HO, "class": "s-h" }, p); s("path", { d: x.d, "class": "s-d", transform: "translate(" + (W1 / 2 - x.w * k / 2) + " " + (HO * .45 - x.h * k / 2) + ") scale(" + k + ")" }, p); return HO; }
      function dice() {
        if (e.g != null) return o.di("1:" + num(esc(D.dep[e.g])), T("Hoja ", "Sheet ") + (e.g + 1) + T(" de 33: ", " of 33: ") + corto(D.dep[e.g].n) + T(". La escala la calcula el script.", ". The script works out the scale."));
        o.di(T("33 hojas", "33 sheets"), cam ? T("actualizadas con un solo cambio en la plantilla. Toca una hoja", "updated with one change to the template. Tap a sheet") : T("y una sola plantilla: cámbiala, o toca una hoja", "and a single template: change it, or tap a sheet"));
      }
      function cierra() { e.g = null; gran.textContent = ""; g.classList.remove("con"); dice(); }
      function abre(i) {
        e.g = i; gran.textContent = ""; g.classList.add("con"); var x = D.dep[i], W1 = e.h ? 286 : 184, p = s("g", { transform: "translate(" + (W - W1) / 2 + " " + (H - W1 * (e.h ? 216 / 279 : 279 / 216)) / 2 + ")" }, gran), HO = hoja(p, x, W1), k = 1e6 / esc(x) * W1 / ancho(), km = [1, 2, 5, 10, 20, 25, 50, 100, 200].filter(function (q) { return q * k > W1 * .12; })[0], L = km * k;
        s("text", { x: 10, y: HO - 21, "class": "s-n" }, p).textContent = corto(x.n); s("text", { x: 10, y: HO - 9, "class": "s-e" }, p).textContent = "1:" + num(esc(x)); s("path", { d: "M" + (W1 - 10 - L) + " " + (HO - 9) + "h" + L, "class": "s-k" }, p); s("text", { x: W1 - 10, y: HO - 14, "class": "s-e", "text-anchor": "end" }, p).textContent = km + " km";
        s("path", { d: "M" + (W1 - 14) + " 9l5 13l-5 -3l-5 3z", "class": "s-f" }, p); s("text", { x: W1 - 14, y: 32, "class": "s-e", "text-anchor": "middle" }, p).textContent = "N"; dice();
      }
      gran.addEventListener("click", cierra);
      function arma() {
        var C = e.h ? 7 : 9, W1 = e.h ? 54 : 41, dx = e.h ? 60 : 46.6, dy = e.h ? 50 : 62.6; hj.textContent = "";
        D.dep.forEach(function (x, i) {
          var p = s("g", { "class": "s-u", tabindex: i ? -1 : 0, role: "button", "aria-label": corto(x.n), transform: "translate(" + ((W - (C - 1) * dx - W1) / 2 + (i % C) * dx) + " " + (2 + Math.floor(i / C) * dy) + ")" }, hj), HO = hoja(p, x, W1); s("path", { d: "M3.5 " + (HO - 5) + "h" + W1 * .42 + "M" + W1 * .73 + " " + (HO - 5) + "h" + W1 * .18, "class": "s-t" }, p); p.style.setProperty("--i", i);
          tecla(p, function () { if (e.g === i) cierra(); else abre(i); });
          p.addEventListener("keydown", function (ev) { var q = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: C, ArrowUp: -C }[ev.key]; if (q && hj.children[i + q]) { ev.preventDefault(); hj.children[i + q].focus(); if (e.g != null) abre(i + q); } });
        });
      }
      function estilo() { g.classList.toggle("ll", !!e.f); g.classList.toggle("ro", !!e.r); }
      [["f", T("Relleno", "Filled")], ["r", T("En rojo", "In red")], ["h", T("Horizontal", "Landscape")]].forEach(function (x) { boton(o.c, x[1], e[x[0]], function (b) { e[x[0]] = !e[x[0]]; marca(b, e[x[0]]); cam++; if (x[0] === "h") arma(); estilo(); if (e.g != null) abre(e.g); else dice(); }); });
      arma(); estilo(); if (e.g != null) abre(e.g); else dice();
      return function () { if (!calma()) [].forEach.call(hj.children, function (p, i) { p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: i * 26, fill: "backwards" }); }); };
    },

    tablero: function (o) {
      var I = D.inv, e = o.e, l = en() ? 1 : 0, P = [4, 3, 2, 1, 0], S = I.sis.map(function (_, i) { return i; }).sort(function (a, b) { return tot(null, b) - tot(null, a); }), DON = [["en el sótano", "in the basement"], ["en el piso 1", "on floor 1"], ["en el piso 2", "on floor 2"], ["en el piso 3", "on floor 3"], ["en la cubierta", "on the roof"]]; if (e.p === undefined) e.p = e.s = null;
      function tot(p, q) { var n = 0; I.m.forEach(function (f, i) { if (p == null || p === i) f.forEach(function (v, j) { if (q == null || q === j) n += v; }); }); return n; }
      var ca = h("div", "t-c"), A = h("div", "t-p"), B = h("div", "t-s"); ca.appendChild(A); ca.appendChild(B); o.v.appendChild(ca);
      var quita = boton(o.c, T("Ver todo el edificio", "Show the whole building"), false, function () { e.p = e.s = null; pinta(); }); quita.removeAttribute("aria-pressed");
      function fila(p, n, q, k) { var b = h("button"), f = { b: b, i: h("i"), v: h("b"), k: k }; b.type = "button"; b.title = n; b.appendChild(f.i); b.appendChild(h("span", "", n)); b.appendChild(f.v); b.addEventListener("click", function () { e[q] = e[q] === k ? null : k; pinta(); }); p.appendChild(b); return f; }
      var FP = P.map(function (k) { return fila(A, I.piso[k][l], "p", k); }), FS = S.map(function (k) { return fila(B, I.sis[k][l], "s", k); });
      function llena(F, val, sel) { var V = F.map(function (f) { return val(f.k); }), mx = Math.max.apply(null, V) || 1; F.forEach(function (f, i) { f.v.textContent = num(V[i]); f.i.style.transform = "scaleX(" + V[i] / mx + ")"; f.b.classList.toggle("no", sel != null && sel !== f.k); marca(f.b, sel === f.k); }); }
      function pinta() {
        llena(FP, function (k) { return tot(k, e.s); }, e.p); llena(FS, function (k) { return tot(e.p, k); }, e.s); quita.disabled = e.p == null && e.s == null;
        var don = e.p == null ? T("en todo el edificio", "in the whole building") : DON[e.p][l]; o.di(num(tot(e.p, e.s)), quita.disabled ? T("piezas en el edificio: toca un piso o un sistema", "pieces in the building: tap a floor or a system") : T("piezas ", "pieces ") + don + (e.s == null ? "" : ": " + I.sis[e.s][l].charAt(0).toLowerCase() + I.sis[e.s][l].slice(1)));
      }
      pinta(); return function () { if (!calma()) FP.concat(FS).forEach(function (f, i) { f.i.animate([{ transform: "scaleX(0)" }, { transform: f.i.style.transform }], { duration: 620, delay: i * 34, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" }); }); };
    },

    radar: function (o) {
      var e = o.e; e.k = e.k || 0; o.v.classList.add("es-foto");
      var F = ["medido", "modelo"].map(function (n, i) { var m = h("img"); m.width = 720; m.height = 540; m.alt = i ? T("Desplazamiento vertical según el modelo del USGS: un levantamiento y un hundimiento bien definidos.", "Vertical displacement from the USGS model: one clear uplift and one clear subsidence.") : T("Desplazamiento medido con Sentinel-1: manchas de ruido sin un patrón claro.", "Displacement measured with Sentinel-1: noisy patches with no clear pattern."); m.src = "assets/muestras/radar-" + n + ".webp"; o.v.appendChild(m); return m; });
      function pinta() { F.forEach(function (m, i) { m.classList.toggle("ya", i === e.k); m.setAttribute("aria-hidden", i === e.k ? "false" : "true"); }); if (e.k) o.di("+38 mm", T("de levantamiento máximo según el modelo del USGS. No es una medición", "of maximum uplift in the USGS model. It is not a measurement")); else o.di(num(.066, 3), T("de coherencia: lo que midió el radar no se distingue del ruido", "coherence: what the radar measured cannot be told apart from noise")); }
      uno(o.c, [T("Lo medido", "Measured"), T("Lo modelado", "Modelled")], e.k, function (i) { e.k = i; pinta(); }); pinta(); return null;
    },

    riesgo: function (o) {
      var W = 420, H = 250, P = D.sismo, e = o.e, SI = [4, 3, 2, 0]; e.k = e.k || 0;   // precisión: 0 exacta, 1 ~100 m, 2 tramo vial, 3 barrio, 4 centro urbano
      var X = minmax(P.map(function (p) { return p[0]; })), Y = minmax(P.map(function (p) { return p[1]; })), k = Math.min(210 / (Y[1] - Y[0]), 330 / (X[1] - X[0])), DE = ["27", "76", "66", "17", "63"], ROT = [["Chocó", 45500, 21050], ["Valle del|Cauca", 45900, 19900], ["Risaralda", 46480, 21190], ["Caldas", 47550, 21560], ["Quindío", 47620, 20560], [T("Océano|Pacífico", "Pacific|Ocean"), 44300, 20450, " q-m"]]; function px(x) { return W / 2 + (x - (X[0] + X[1]) / 2) * k; } function py(y) { return H / 2 - (y - (Y[0] + Y[1]) / 2) * k; }
      var g = svg(o.v, W, H, T("Mapa de los puntos con daños del sismo", "Map of the earthquake damage points")); D.dep.forEach(function (x) { if (px(x.x) < W + 200 && px(x.x + x.w) > -200 && py(x.y) < H + 60 && py(x.y - x.h) > -60) s("path", { d: x.d, "class": DE.indexOf(x.c) < 0 ? "q-f" : "q-d", transform: "translate(" + px(x.x) + " " + py(x.y) + ") scale(" + k + ")" }, g); });
      ROT.forEach(function (r) { r[0].split("|").forEach(function (q, i) { s("text", { x: px(r[1]), y: py(r[2]) + i * 12.5 * g.z, "class": "q-t" + (r[3] || ""), "text-anchor": "middle" }, g).textContent = q; }); });
      var C = P.map(function (p, i) { var c = s("circle", { cx: px(p[0]), cy: py(p[1]), r: 6.5 }, g); c.style.transitionDelay = i * 9 + "ms"; return c; });
      function pinta() {
        var n = 0; P.forEach(function (p, i) { var si = p[2] <= SI[e.k]; n += si; C[i].setAttribute("class", si ? "q-s" : "q-n"); });
        o.di(e.k ? n + T(" de ", " of ") + P.length : num(n), [T("puntos con daños, cada uno con su fuente. ¿Con qué precisión te sirven?", "damage points, each with its source. How precise do you need them?"), T("ubicados en su barrio o mejor", "placed in their neighbourhood or better"), T("ubicados a unos 100 metros, en su vía o mejor", "placed within about 100 metres, on their road or better"), T("con dirección exacta: solo a esos se llega directo", "with an exact address: the only ones you can go straight to")][e.k]);
      }
      uno(o.c, [T("Todos", "All"), T("Barrio", "Area"), "100 m", T("Exacta", "Exact")], e.k, function (i) { e.k = i; pinta(); }); pinta();
      return function () { if (!calma()) C.forEach(function (c, i) { c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: i * 34, fill: "backwards" }); }); };
    },

    taller: function (o) {
      var W = 420, H = 250, e = o.e, V = D.dep.map(function (x) { return x.a; }), O = V.slice().sort(function (a, b) { return a - b; }), U = O.length; e.m = e.m || 0; e.n = e.n || 4;
      var TI = D.dep.filter(function (x) { return x.c !== "88"; }), x0 = Math.min.apply(null, TI.map(function (x) { return x.x; })), y1 = Math.max.apply(null, TI.map(function (x) { return x.y; })), k = 246 / (y1 - Math.min.apply(null, TI.map(function (x) { return x.y - x.h; })));
      var g = svg(o.v, W, H, T("Departamentos de Colombia coloreados según su superficie", "Departments of Colombia coloured by area")), F = D.dep.map(function (x) { var is = x.c === "88", p = s("path", { d: x.d, "class": "c-d", transform: "translate(" + (is ? 6 : 14 + (x.x - x0) * k) + " " + (is ? 8 : 2 + (y1 - x.y) * k) + ") scale(" + k * (is ? 2.2 : 1) + ")" }, g); s("title", {}, p); return p; }), le = h("div", "c-l"); o.v.appendChild(le);
      function naturales(n) {   // Fisher-Jenks: la partición que deja menos variación dentro de cada clase
        var A = [], Z = [], m = [0], q = [0], i, j, c, t, r = []; O.forEach(function (v, a) { m.push(m[a] + v); q.push(q[a] + v * v); }); function va(a, b) { var z = m[b] - m[a]; return q[b] - q[a] - z * z / (b - a); }
        for (i = 1; i <= U; i++) { A[i] = [0, va(0, i)]; Z[i] = []; } for (c = 2; c <= n; c++) for (i = c; i <= U; i++) { A[i][c] = Infinity; for (j = c - 1; j < i; j++) if ((t = A[j][c - 1] + va(j, i)) < A[i][c]) { A[i][c] = t; Z[i][c] = j; } }
        for (i = U, c = n; c > 1; c--) { i = Z[i][c]; r.unshift(O[i - 1]); } return r;
      }
      function cortes(n) { if (e.m === 2) return naturales(n); var q = []; for (var i = 1; i < n; i++) q.push(e.m ? O[Math.round(U * i / n) - 1] : O[0] + (O[U - 1] - O[0]) * i / n); return q; }
      function color(i, n) { var t = i / (n - 1) * 2, a = t <= 1 ? [250, 219, 216] : [226, 35, 26], b = t <= 1 ? [226, 35, 26] : [92, 8, 4]; if (t > 1) t--; return "rgb(" + a.map(function (v, j) { return Math.round(v + (b[j] - v) * t); }).join() + ")"; }
      function pinta() {
        var n = e.n, q = cortes(n), cl = V.map(function (v) { var i = 0; while (i < n - 1 && v > q[i]) i++; return i; }), hay = [], hi = q.concat(O[U - 1]), i; for (i = 0; i < n; i++) hay.push(cl.filter(function (c) { return c === i; }).length);
        F.forEach(function (p, j) { p.style.fill = color(cl[j], n); p.firstChild.textContent = D.dep[j].n + ": " + num(V[j]) + " km²"; }); le.textContent = ""; le.appendChild(h("p", "", T("Superficie, km²", "Area, km²")));
        for (i = n - 1; i >= 0; i--) { var f = h("div"), c = h("i"); c.style.background = color(i, n); f.appendChild(c); f.appendChild(h("span", "", T("hasta ", "up to ") + num(Math.round(hi[i])))); f.appendChild(h("b", "", hay[i])); le.appendChild(f); }
        o.di(Math.max.apply(null, hay) + T(" de ", " of ") + U, T("departamentos quedan del mismo color. Cambia el método y mira el mapa", "departments end up the same colour. Change the method and watch the map")); cu.textContent = n; me.disabled = n <= 3; ma.disabled = n >= 6;
      }
      uno(o.c, [T("Iguales", "Equal"), T("Cuantiles", "Quantiles"), T("Naturales", "Natural")], e.m, function (i) { e.m = i; pinta(); });
      var ks = h("div", "mu-u mu-k"), me = boton(ks, "−", false, function () { e.n--; pinta(); }), cu = ks.appendChild(h("span")), ma = boton(ks, "+", false, function () { e.n++; pinta(); }); [me, ma].forEach(function (b, i) { b.removeAttribute("aria-pressed"); b.setAttribute("aria-label", i ? T("Una clase más", "One more class") : T("Una clase menos", "One class fewer")); }); o.c.appendChild(ks); pinta(); return null;
    }
  };

  function monta(li) {
    var k = li.dataset.mu, x = hechas[k] || (hechas[k] = { e: {} }), z = li.querySelector(".mu-e"), di = h("p", "mu-d"), b = h("b"), t = h("span"), v = h("div", "mu-v"), c = h("div", "mu-c"), nt = h("small", "mu-n", T(z.dataset.n, z.dataset.nEn)); z.textContent = "";
    di.setAttribute("aria-live", "polite"); di.appendChild(b); di.appendChild(t); [di, v, nt, c].forEach(function (q) { z.appendChild(q); }); x.entra = M[k]({ v: v, c: c, e: x.e, di: function (a, q) { b.textContent = a; t.textContent = q; } });
  }
  function entra(li) { var x = hechas[li.dataset.mu]; if (!x || x.vista) return; x.vista = true; if (x.entra) x.entra(); }
  var ve = new IntersectionObserver(function (E) { E.forEach(function (q) { if (q.isIntersecting && q.target.offsetHeight) entra(q.target.closest("li")); }); }, { threshold: .5 });
  function carga() { fetch("assets/muestras/muestras.json?v=" + raiz.dataset.muestras).then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (j) { D = j; lis.forEach(function (li) { monta(li); ve.observe(li.querySelector(".mu-e")); }); raiz.classList.add("viva"); }).catch(function () { raiz.classList.add("sin"); }); }
  var cerca = new IntersectionObserver(function (E) { if (E.some(function (q) { return q.isIntersecting; })) { cerca.disconnect(); carga(); } }, { rootMargin: "900px 0px" }); cerca.observe(raiz);
  d.addEventListener("estudio:lang", function () { if (D) lis.forEach(monta); });

  /* teléfono: acordeón con el primero abierto */
  function tit(li) { return li.querySelector("h3 button"); }
  function pliega(li, ab) { li.classList.toggle("ab", ab); if (chica.matches) tit(li).setAttribute("aria-expanded", ab ? "true" : "false"); }
  function modo() { lis.forEach(function (li) { if (chica.matches) { tit(li).removeAttribute("tabindex"); pliega(li, li.classList.contains("ab")); } else { tit(li).tabIndex = -1; tit(li).removeAttribute("aria-expanded"); } }); }
  lis.forEach(function (li, i) {
    pliega(li, !i); tit(li).addEventListener("click", function () {
      if (!chica.matches) return; var ab = !li.classList.contains("ab"), y = tit(li).getBoundingClientRect().top; lis.forEach(function (q) { pliega(q, q === li && ab); }); w.scrollBy({ top: tit(li).getBoundingClientRect().top - y, behavior: "instant" });
      if (ab && hechas[li.dataset.mu]) { hechas[li.dataset.mu].vista = false; requestAnimationFrame(function () { entra(li); }); }
    });
  }); modo(); chica.addEventListener("change", modo);
})(document, window);

/* Registros públicos: el que se toca pasa a grande. Flechas para recorrerlos. */
(function (d) {
  var r = d.querySelector("[data-registros]"); if (!r) return; var T = [].slice.call(r.querySelectorAll("[role=tab]")), P = [].slice.call(r.querySelectorAll("[role=tabpanel]")); r.classList.add("viva");
  function ve(i, foco) { T.forEach(function (b, j) { b.setAttribute("aria-selected", i === j ? "true" : "false"); b.tabIndex = i === j ? 0 : -1; P[j].classList.toggle("ya", i === j); }); if (foco) T[i].focus({ preventScroll: true }); }
  T.forEach(function (b, i) { b.addEventListener("click", function () { ve(i); }); b.addEventListener("keydown", function (e) { var q = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!q) return; e.preventDefault(); ve((i + q + T.length) % T.length, true); }); });
})(document);
