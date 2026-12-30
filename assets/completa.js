/* «Completa la pregunta»: una frase con un hueco rojo; los mismos puntos (WebGL) arman Bogotá con sus localidades y barrios, el país, la montaña o el lote.
   Lo pide assets/ritmo.js cuando la sección se acerca. Datos: tools/completa.py. Alturas: Terrain Tiles, solo al elegir una montaña. Nada de lo que se escribe se guarda ni se envía. */
(() => {
  "use strict";
  const d = document, w = window, html = d.documentElement, raiz = d.querySelector("[data-completa]"); if (!raiz || raiz.dataset.vivo) return; raiz.dataset.vivo = "1";
  const $ = s => raiz.querySelector(s), $$ = s => [...raiz.querySelectorAll(s)], EN = () => html.dataset.lang === "en", T = (a, b) => EN() ? b : a, calma = () => html.classList.contains("calm");
  const cv = $("canvas"), capa = $(".cq-l"), caja = $(".cq-x"), lista = $(".cq-s"), chico = matchMedia("(max-width:700px)").matches, N = chico ? 68000 : 110000, X = raiz.dataset;
  const nf = (n, c = 0) => n.toLocaleString(EN() ? "en-GB" : "es-CO", { minimumFractionDigits: c, maximumFractionDigits: c, useGrouping: n >= 1000 }), por = (n, c = 0) => nf(n, c) + (EN() ? "%" : "\u00a0%"), lim = (v, a, b) => v < a ? a : v > b ? b : v, sum = a => a.reduce((x, y) => x + y, 0);
  const plano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(), slug = s => plano(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const todo = i => { i.select(); const f = () => setTimeout(() => i.selectionStart === i.selectionEnd && i.select()); i.addEventListener("click", f, { once: true }); setTimeout(() => i.removeEventListener("click", f), 700); };   // Safari suelta la selección al terminar el toque o el clic: se vuelve a poner
  const h = (t, c, x) => { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.append(x); return e; };
  const bajado = {}, baja = (u, tipo = "json") => bajado[u] || (bajado[u] = fetch(u).then(r => { if (!r.ok) throw new Error(r.status); return r[tipo](); }).catch(e => { delete bajado[u]; throw e; }));
  const azar = new Float32Array(8192); { let s = 7; for (let i = 0; i < 8192; i++) { s = s * 16807 % 2147483647; azar[i] = s / 2147483647; } }

  /* ---------- los puntos ---------- */
  const NADA = [38, 38, 38];
  async function clases(blob) {                              // una imagen de clases, sin tocar sus valores
    const g = await createImageBitmap(blob, { colorSpaceConversion: "none", premultiplyAlpha: "none" }), c = d.createElement("canvas"), x = (c.width = g.width, c.height = g.height, c.getContext("2d", { willReadFrequently: true })); x.drawImage(g, 0, 0); g.close();
    const q = x.getImageData(0, 0, c.width, c.height).data, n = q.length / 4, o = new Uint8Array(n), z = new Uint8Array(n); for (let i = 0; i < n; i++) { o[i] = q[i * 4]; z[i] = (q[i * 4 + 1] + 8 >> 4) << 4 | q[i * 4 + 2] + 8 >> 4; } return { W: c.width, H: c.height, k: o, z };   // z: el grupo (localidad o barrio) en dos mitades de 4 bits
  }
  function trama(im, vale, color) {                          // de una rejilla de clases a N puntos que la llenan completa
    const { W, H, k } = im; let m = 0; for (let i = 0; i < k.length; i++) if (vale(k[i])) m++; let paso = Math.max(1, Math.sqrt(m / N)), L;
    for (;; paso *= 1.01) { L = []; const nw = Math.floor(W / paso), nh = Math.floor(H / paso); for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) { const z = Math.floor((j + .5) * paso) * W + Math.floor((i + .5) * paso); if (vale(k[z])) L.push(z, i, j); } if (L.length <= N * 3) break; }
    const p = new Float32Array(N * 3), c = new Uint8Array(N * 4), q = new Uint8Array(N), g = new Float32Array(N), n = L.length / 3;
    for (let i = 0; i < N; i++) { const z = Math.floor(i * n / N) * 3; p[i * 3] = (L[z + 1] + .5) * paso - W / 2; p[i * 3 + 1] = H / 2 - (L[z + 2] + .5) * paso; q[i] = k[L[z]]; if (im.z) g[i] = im.z[L[z]]; }
    const s = { p, c, q, z: g, w: W, h: H, cel: paso, im, tinta(solo) { for (let i = 0; i < N; i++) { const v = solo == null || solo(q[i]) ? color(q[i], i) : NADA; c[i * 4] = v[0]; c[i * 4 + 1] = v[1]; c[i * 4 + 2] = v[2]; c[i * 4 + 3] = 255; } } }; s.tinta(); return s;
  }

  /* ---------- la máquina: de una forma a otra ---------- */
  let gl = null, cx = null, prog, U = {}, B = {}, F0 = null, F1 = null, t = 1, rafa = 0, antes = 0, ancho = 1, alto = 1, dpr = 1, giro = 0, alza = .86, meta = null, visible = false, fo = 0, fk = 0, fkM = 0; const CERO = new Float32Array(N);   // fo: el grupo que queda encendido; fk: cuánto se apaga el resto
  const VS = "attribute vec3 a,b;attribute vec4 ca,cb;attribute float r,g;uniform float fo,fk;uniform mat3 ma,mb;uniform vec2 pt;uniform float t;varying vec3 v;void main(){float k=clamp(t*1.7-r*.7,0.,1.),e=k<.5?4.*k*k*k:1.-pow(-2.*k+2.,3.)/2.,s=sin(e*3.14159);vec3 p=mix(ma*a,mb*b,e);p.xy+=s*.07*vec2(sin(r*91.),cos(r*57.));gl_Position=vec4(p,1.);gl_PointSize=max(1.,mix(pt.x,pt.y,e)*(1.-.4*s));v=mix(ca.rgb,cb.rgb,e)*(abs(g-fo)<.5?1.:1.-.64*fk);}";
  const FS = "precision mediump float;varying vec3 v;void main(){gl_FragColor=vec4(v,1.);}";
  function arranca() {
    const o = { alpha: false, antialias: false, depth: true, powerPreference: "default" }; gl = cv.getContext("webgl", o); if (!gl) { cx = cv.getContext("2d"); return; }
    const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); return x; }; prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog); gl.useProgram(prog);
    for (const n of ["ma", "mb", "pt", "t", "fo", "fk"]) U[n] = gl.getUniformLocation(prog, n); for (const n of ["a", "b", "ca", "cb", "r", "g"]) { B[n] = { b: gl.createBuffer(), l: gl.getAttribLocation(prog, n) }; gl.enableVertexAttribArray(B[n].l); }
    const r = new Float32Array(N); for (let i = 0; i < N; i++) r[i] = azar[i * 7 + 3 & 8191]; mete("r", r, 1, gl.FLOAT, false); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.clearColor(.043, .043, .043, 1);
  }
  function mete(n, x, k, tipo, nor) { gl.bindBuffer(gl.ARRAY_BUFFER, B[n].b); gl.bufferData(gl.ARRAY_BUFFER, x, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(B[n].l, k, tipo, nor, 0, 0); }
  const sube = (n, f) => { if (!gl) return; mete(n, f.p, 3, gl.FLOAT, false); mete("c" + n, f.c, 4, gl.UNSIGNED_BYTE, true); if (n === "b") mete("g", f.g || CERO, 1, gl.FLOAT, false); };
  const escala = f => Math.min((ancho - (f.mx || 40)) / f.w, (alto - (f.my || 48)) / f.h);
  function matriz(f) {                                       // columnas de una mat3: x, y, z de la forma a la pantalla
    const e = escala(f), fx = 2 * e / ancho, fy = 2 * e / alto; if (!f.disco) return [fx, 0, 0, 0, fy, 0, 0, 0, 1];
    const c = Math.cos(f.giro), s = Math.sin(f.giro), sa = Math.sin(alza), ca = Math.cos(alza), q = .9 / f.w; return [c * fx, s * sa * fy, s * ca * q, -s * fx, c * sa * fy, c * ca * q, 0, ca * fy, -sa * q];
  }
  const proy = (f, x, y, z = 0) => { const m = matriz(f); return [(m[0] * x + m[3] * y + m[6] * z + 1) / 2 * ancho, (1 - (m[1] * x + m[4] * y + m[7] * z)) / 2 * alto]; };
  const punto = f => Math.ceil(f.cel * escala(f) * dpr * (f.disco ? 1.55 : 1) + (f.disco ? .6 : 0));
  function pinta() {
    if (!F1) return; F1.pone && F1.pone();
    if (gl) { gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix3fv(U.ma, false, matriz(F0 || F1)); gl.uniformMatrix3fv(U.mb, false, matriz(F1)); gl.uniform2f(U.pt, punto(F0 || F1), punto(F1)); gl.uniform1f(U.t, t); gl.uniform1f(U.fo, fo); gl.uniform1f(U.fk, fk); gl.drawArrays(gl.POINTS, 0, N); return; }
    cx.fillStyle = "#0b0b0b"; cx.fillRect(0, 0, cv.width, cv.height); const m = matriz(F1), l = punto(F1), orden = F1.disco ? [...Array(N).keys()].sort((a, b) => (m[2] * F1.p[b * 3] + m[5] * F1.p[b * 3 + 1]) - (m[2] * F1.p[a * 3] + m[5] * F1.p[a * 3 + 1])) : null;
    for (let j = 0; j < N; j++) { const i = orden ? orden[j] : j, x = F1.p[i * 3], y = F1.p[i * 3 + 1], z = F1.p[i * 3 + 2]; cx.fillStyle = `rgb(${F1.c[i * 4]},${F1.c[i * 4 + 1]},${F1.c[i * 4 + 2]})`; cx.fillRect((m[0] * x + m[3] * y + 1) / 2 * cv.width | 0, (1 - m[1] * x - m[4] * y - m[7] * z) / 2 * cv.height | 0, l, l); }
  }
  function cuadro(ya) {
    rafa = 0; const dt = Math.max(0, Math.min(.05, (ya - antes) / 1000)); antes = ya; if (t < 1) { t = Math.min(1, t + dt / 1.55); if (t === 1) capa.classList.add("en"); }
    if (meta != null && F1 && F1.disco) { const q = meta - F1.giro; F1.giro += q * Math.min(1, dt * 2.6); if (Math.abs(q) < .004) { F1.giro = meta; meta = null; } }
    if (fk !== fkM) { fk += (fkM - fk) * Math.min(1, dt * 11); if (Math.abs(fkM - fk) < .01) fk = fkM; } pinta(); if (visible && (t < 1 || meta != null || fk !== fkM)) anda();
  }
  function enfoca(g) { if (!gl || (g ? fkM === 1 && fo === g : !fkM)) return; if (g) fo = g; fkM = g ? 1 : 0; [...capa.children].forEach(e => e.classList.toggle("va", !!g && +e.dataset.g === g)); if (calma()) { fk = fkM; pinta(); } else anda(); }
  const anda = () => { if (!rafa) { if (performance.now() - antes > 100) antes = performance.now(); rafa = requestAnimationFrame(cuadro); } };
  function muestra(f, seco) {
    F0 = seco ? f : F1; F1 = f; fk = fkM = 0; tip.hidden = true; if (F0) sube("a", F0); else sube("a", f); sube("b", f); t = seco || calma() || !gl || !F0 ? 1 : 0; meta = f.disco && !calma() && gl ? f.giro + .9 : null; capa.replaceChildren(...(f.capa || [])); capa.classList.toggle("en", t === 1); cv.classList.toggle("gira", !!f.disco); cv.tabIndex = f.disco ? 0 : -1; visible ? anda() : pinta();
  }
  function mide() { const r = cv.parentNode.getBoundingClientRect(); if (r.width < 2) return; ancho = r.width; alto = r.height; dpr = Math.min(w.devicePixelRatio || 1, 2); const a = Math.round(ancho * dpr), b = Math.round(alto * dpr); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } pinta(); }
  const tip = h("p", "cq-tip"); tip.hidden = true;
  const rotulo = (c, x) => h("span", c, x), lleva = (e, p) => { e.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px)`; };

  /* ---------- 1. Bogotá: la ciudad, una localidad o un barrio ---------- */
  const CL = [[74, 166, 96], [84, 152, 232], [222, 222, 222], [112, 112, 112], [165, 140, 165], [255, 60, 48], [255, 158, 146], [168, 44, 36], [255, 190, 40]], CLN = [["zona verde", "green area"], ["agua", "water"], ["edificio o casa", "building"], ["patio, lote o parqueadero", "yard, lot or car park"], ["sin clasificar", "unclassified"], ["calzada", "roadway"], ["andén", "pavement"], ["separador", "median"], ["ciclorruta", "bike lane"]];
  const FILAS = [[["Edificios y casas", "Buildings and houses"], [2], [222, 222, 222]], [["Calle", "Street"], [5, 6, 7, 8], [255, 60, 48]], [["Patios, lotes, parqueaderos", "Yards, lots, car parks"], [3], [112, 112, 112]], [["Verde y agua", "Green and water"], [0, 1], [74, 166, 96]], [["Sin clasificar", "Unclassified"], [4], [165, 140, 165]]];
  async function trozo(p, a, n, vc) {                        // solo el pedazo de ese barrio, no el paquete entero
    const u = "assets/barrio/casas/" + String(p).padStart(2, "0") + ".bin?v=" + vc, k = u + a; if (!bajado[k]) bajado[k] = fetch(u, { headers: { Range: `bytes=${a}-${a + n - 1}` } }).then(async r => { if (!r.ok) throw new Error(r.status); const b = await r.arrayBuffer(); return new Uint8Array(r.status === 206 ? b : b.slice(a, a + n)); }).catch(e => { delete bajado[k]; throw e; }); return bajado[k];
  }
  const escalas = [50, 100, 200, 500, 1000, 2000, 5000, 10000], parte = (A, i) => sum(FILAS[i][1].map(k => A[k])) / sum(A) * 100, deque = i => EN() ? FILAS[i][0][1].toLowerCase() : i === 4 ? "suelo sin clasificar" : FILAS[i][0][0].toLowerCase();
  const Q = {};
  Q.barrio = {
    async op() {                                             // o.i: 0 la ciudad, 1 a 19 una localidad; los barrios llevan o.l, su localidad
      const M = await baja(X.barrios); if (M.op) return M.op; M.en = M.loc.map(() => [null]); const de = (n, i, A, a, b, c) => ({ n, i, A, k: plano(n), c: plano(n + " " + c), get s() { return T(a, b); } });
      M.op = [de("Bogotá", 0, M.ciudad, "toda la ciudad", "the whole city", "toda la ciudad whole city"), ...M.loc.map((n, j) => de(n, j + 1, M.la[j], "localidad", "district", "localidad district"))];
      for (const b of M.b) { const o = { n: b[0], s: M.loc[b[1]], b, l: b[1] + 1, A: b[2], k: plano(b[0]), c: plano(b[0] + " " + M.loc[b[1]]) }; M.en[b[1]].push(o); M.op.push(o); } return M.op;
    },
    primeros: ["Bogotá", "Suba", "Kennedy", "Cedritos", "Restrepo", "La Macarena", "Usme"], pide: ["Toca el mapa, escribe una localidad o un barrio, o prueba con", "Tap the map, type a district or a neighbourhood, or try"],
    async arma(o) {
      const M = await baja(X.barrios), mapa = !o.b, im = await clases(mapa ? await baja(`assets/completa/bogota/${String(o.i).padStart(2, "0")}${chico ? "-m" : ""}.webp?v=${M.vb}`, "blob") : new Blob([await trozo(o.b[3], o.b[4], o.b[5], M.vc)], { type: "image/webp" })); for (let i = 0; i < im.k.length; i++) im.k[i] = im.k[i] + 8 >> 4;
      const f = trama(im, k => k < 9, k => CL[k]), bar = rotulo("cq-e"), px = f.px = mapa ? M.cel[o.i][chico ? 1 : 0] : 2; f.capa = [bar, rotulo("cq-nn", o.i === 0 ? T("← Norte", "← North") : T("Norte ↑", "North ↑"))]; if (mapa) f.g = f.z;
      const mide = () => { const e = escala(f) / px, m = escalas.find(m => m * e > 60) || 10000; bar.style.width = m * e + "px"; bar.textContent = m < 1000 ? nf(m) + " m" : nf(m / 1000) + " km"; };
      const en = (x, y) => { const e = escala(f), i = Math.floor((x - ancho / 2) / e + im.W / 2), j = Math.floor((y - alto / 2) / e + im.H / 2), z = j * im.W + i; return i >= 0 && j >= 0 && i < im.W && j < im.H && im.k[z] < 9 ? z : -1; };
      if (!mapa) { f.pone = mide; f.dice = (x, y) => { const z = en(x, y), k = z < 0 ? 9 : im.k[z]; return k < 9 ? { t: CLN[k][EN() ? 1 : 0], f: FILAS.findIndex(r => r[1].includes(k)) } : null; }; f.clic = q => q && solo(q.f); return f; }
      const S = o.i ? M.en[o.i - 1] : M.op.slice(0, 20), P = S.map(() => [0, 0, 0]); for (let z = 0; z < im.z.length; z++) { const p = im.k[z] < 9 && P[im.z[z]]; if (p) { p[0] += z % im.W; p[1] += z / im.W | 0; p[2]++; } } P.forEach(p => { p[0] /= p[2]; p[1] /= p[2]; p[3] = 1e9; }); for (let z = 0; z < im.z.length; z++) { const p = im.k[z] < 9 && P[im.z[z]]; if (p) { const x = z % im.W, y = z / im.W | 0, r = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (r < p[3]) { p[3] = r; p[4] = x; p[5] = y; } } } f.centro = g => proy(f, P[g][4] + .5 - im.W / 2, im.H / 2 - P[g][5] - .5);   // el cuadro propio más cercano al centro: siempre cae dentro
      const nom = o.i ? [] : S.slice(1).map((q, j) => { const e = rotulo("cq-lo", q.n); e.dataset.g = j + 1; return e; }); f.capa.push(...nom); let visto = "";   // los nombres que no caben sin montarse no salen; al pasar por encima se leen todos
      f.pone = () => { mide(); if (!nom.length || visto === ancho + "x" + alto || !nom[0].isConnected) return; visto = ancho + "x" + alto; const ya = []; nom.map((e, j) => [e, j + 1]).sort((a, b) => P[b[1]][2] - P[a[1]][2]).forEach(([e, g]) => { const [x, y] = f.centro(g), a = e.offsetWidth / 2 + 5, h = e.offsetHeight / 2 + 4, cabe = x - a > 0 && x + a < ancho && !ya.some(r => Math.abs(r[0] - x) < r[2] + a && Math.abs(r[1] - y) < r[3] + h); e.classList.toggle("no", !cabe); if (cabe) ya.push([x, y, a, h]); lleva(e, [x, y]); }); };
      f.dice = (x, y, cerca) => { let z = en(x, y); if (cerca && (z < 0 || !im.z[z])) for (const r of [7, 14]) for (let a = 0; a < 8 && (z < 0 || !im.z[z]); a++) z = en(x + r * Math.cos(a * .785), y + r * Math.sin(a * .785)); if (z < 0) return null; const g = im.z[z], q = g && S[g]; if (!q) return { t: T("Sector sin nombre", "Unnamed sector"), mudo: 1 }; const c = marcada < 0 ? 1 : marcada; return { t: `${q.n}: ${por(parte(q.A, c))} ${EN() ? "" : "de "}${deque(c)}`, g, o: q }; };
      f.clic = q => q && q.o && elige(q.o); return f;
    },
    panel(o, f) {
      const M = this.M, A = o.A, c = Math.round(parte(A, 1)), z = c - Math.round(parte(M.ciudad, 1)), q = Math.abs(z), v = Math.round(parte(A, 0)) - c, km = nf(sum(A) / 1e6, sum(A) < 1e7 ? 1 : 0);
      if (o.i === 0) cifra(por(c), T(`del suelo urbano de Bogotá es calle, con andenes y ciclorrutas. Los edificios y las casas ocupan ${v} puntos más.`, `of urban Bogotá is street, pavements and bike lanes included. Buildings and houses take up ${v} points more.`));
      else cifra(por(c), T(`del suelo es calle, con andenes y ciclorrutas. ${z ? `Son ${q} ${q === 1 ? "punto" : "puntos"} ${z > 0 ? "más" : "menos"} que en la Bogotá urbana.` : "Igual que en la Bogotá urbana."}`, `of the land is street, pavements and bike lanes included. ${z ? `That is ${q} ${q === 1 ? "point" : "points"} ${z > 0 ? "more" : "less"} than urban Bogotá.` : "The same as urban Bogotá."}`));
      if (o.i !== 0) { const n = h("div", "cq-mi"); n.setAttribute("role", "group"); n.setAttribute("aria-label", T("Volver", "Go back")); [M.op[0], o.l && M.op[o.l]].forEach((p, i) => { if (!p) return; const b = h("button", "", "← " + (i ? p.n : T("Toda Bogotá", "All of Bogotá"))); b.type = "button"; b.onclick = () => elige(p); n.append(b); }); caja.prepend(n); }
      const u = h("div", "cq-b"); u.setAttribute("role", "group"); u.setAttribute("aria-label", T("Ver un solo color", "Show one colour only")); FILAS.forEach((r, i) => { const x = parte(A, i); if (i === 4 && x < .5) return; const b = h("button"); b.type = "button"; b.dataset.f = i; b.setAttribute("aria-pressed", "false"); const s = h("i"); s.style.background = `rgb(${r[2]})`; s.style.width = Math.max(1, x) + "%"; b.append(h("span", "", r[0][EN() ? 1 : 0]), h("b", "", por(x)), s); b.onclick = () => solo(i); u.append(b); }); caja.append(u);
      if (o.i === 0) { caja.append(h("div", "cq-mm")); extremos(); }
      const cr = T("Mapa de Referencia de Bogotá (IDECA) y parques del IDRD, CC BY 4.0. Lo verde fuera de los parques, de satélite a 10 m: © ESA WorldCover 2021, con datos Copernicus.", "Bogotá Reference Map (IDECA) and IDRD parks, CC BY 4.0. Green outside parks, from satellite at 10 m: © ESA WorldCover 2021, with Copernicus data."), cua = o.b ? "" : T(` Cada punto es un cuadro de ${f.px} m y los colores guardan las proporciones reales.`, ` Each dot is a ${f.px} m square and the colours keep the true proportions.`);
      pie("barrio.html" + (EN() ? "?lang=en" : "") + (o.b ? "#" + slug(o.n) + "." + slug(o.s) : o.i ? "#localidad-" + slug(o.n) : ""), T("Abrirlo en el mapa de Bogotá", "Open it on the Bogotá map"), (o.b ? `${o.n}, ${o.s}. ` : T(`Suelo urbano: ${km} km²${o.i ? "" : ", sin la zona rural"}.`, `Urban land: ${km} km²${o.i ? "" : ", rural area not included"}.`) + cua + " ") + cr);
    }
  };
  let marcada = -1;
  function extremos() {                                      // la localidad que más y la que menos tiene de la clase elegida
    const p = caja.querySelector(".cq-mm"); if (!p) return; const c = marcada < 0 ? 1 : marcada, L = Q.barrio.M.op.slice(1, 20).map(o => [parte(o.A, c), o]).sort((a, b) => b[0] - a[0]), corto = [["edificios", "buildings"], ["calle", "street"], ["patios y lotes", "yards and lots"], ["verde y agua", "green and water"], ["sin clasificar", "unclassified"]][c][EN() ? 1 : 0];
    p.replaceChildren(...[[L[0], T("Más ", "Most ")], [L[18], T("Menos ", "Least ")]].map(([[x, o], y]) => { const b = h("button", "", h("span", "", y + corto)); b.type = "button"; b.append(h("b", "", o.n), " ", h("i", "", por(x))); b.onclick = () => elige(o); return b; }));
  }
  function solo(i) { marcada = marcada === i ? -1 : i; const r = FILAS[marcada]; F1.tinta(r ? k => r[1].includes(k) : null); $$(".cq-b button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.f === marcada)); extremos(); if (gl) mete("cb", F1.c, 4, gl.UNSIGNED_BYTE, true); anda(); }

  /* ---------- 2. el artista ---------- */
  Q.artista = {
    async op() { const M = await baja(X.artistas); return M.op || (M.op = M.a.map(a => ({ n: a[0], s: M.lu[a[1]][0], a, k: plano(a[0]), c: plano(a[0] + " " + M.lu[a[1]][0]) }))); },
    primeros: ["Shakira", "Juanes", "Carlos Vives", "Karol G", "Grupo Niche", "Fonseca"], pide: ["Escribe un artista, toca un municipio del mapa o prueba con", "Type an artist, tap a town on the map or try"],
    async arma(o) {
      const M = await baja(X.artistas), im = this.im || (this.im = await clases(await baja(X.colombia, "blob"))), L = M.lu[o.a[1]], dp = L[1] + 1, f = trama(im, k => k > 0, (k, i) => k === dp ? [226, 35, 26] : (g => [g, g, g])([66, 92, 78, 104, 72, 98, 85][k % 7]));
      const e = rotulo("cq-pin", rotulo("", L[0])), bola = (l, i) => { const n = M.n[i], z = rotulo("cq-o", n > 9 ? String(n) : ""), r = Math.round((n > 9 ? 10 : 3.4) + Math.sqrt(n) * (n > 9 ? 1.5 : 1.7)); z.style.width = z.style.height = z.style.lineHeight = r * 2 * (chico ? .82 : 1) + "px"; const w = h("span", "cq-oo", z); w.style.zIndex = n; return [l, w]; }, otros = M.lu.map((l, i) => i === o.a[1] ? null : bola(l, i)).filter(Boolean); f.capa = [...otros.map(x => x[1]), e]; const en = l => proy(f, l[2] * M.k - im.W / 2, im.H / 2 - l[3] * M.k); f.pone = () => { const q = en(L); otros.forEach(x => { const z = en(x[0]); lleva(x[1], z); x[1].firstChild.classList.toggle("sin", Math.hypot(z[0] - q[0], z[1] - q[1]) < (chico ? 24 : 19)); }); lleva(e, q); e.classList.toggle("izq", L[0] === "Barranquilla" || q[0] > ancho * .62); };
      f.dice = (x, y) => { let mj = chico ? 30 : 20, g = null; M.lu.forEach((l, i) => { const q = en(l), r = Math.hypot(q[0] - x, q[1] - y) - (M.n[i] > 9 ? 8 : 0); if (r < mj) { mj = r; g = i; } }); if (g != null) { const a = M.op.filter(z => z.a[1] === g); return { t: M.lu[g][0] + ": " + a.slice(0, 3).map(z => z.n).join(", ") + (a.length > 3 ? T(" y ", " and ") + (a.length - 3) + T(" más", " more") : ""), o: a }; } return null; };
      f.clic = q => { if (!q) return; const i = q.o.indexOf(o); elige(q.o[(i + 1) % q.o.length]); }; return f;
    },
    panel(o) {
      const M = this.M, [, l, P] = o.a, dep = M.dp[M.lu[l][1]]; cifra(M.lu[l][0], (M.lu[l][0] === dep ? "" : dep + ". ") + T(`${o.n} tiene ${P.length} de los 179 Grammy y Latin Grammy ganados por colombianos.`, `${o.n} has ${P.length} of the 179 Grammys and Latin Grammys won by Colombians.`), M.lu[l][0].length > 11);
      const u = h("div", "cq-y"), di = h("p", "cq-yd"), ve = (p, b) => { u.querySelectorAll("button").forEach(z => z.setAttribute("aria-pressed", z === b)); di.replaceChildren(h("b", "", p[1]), `${p[0]}. ${p[EN() ? 3 : 2]}${p[4] ? ", Grammy" : ""}`); }; u.setAttribute("role", "group"); u.setAttribute("aria-label", T("Un cuadro por premio", "One square per award"));
      let y = 0, col; P.forEach(p => { if (p[0] !== y) { y = p[0]; col = h("div"); col.append(h("small", "", "’" + String(y).slice(2))); u.append(col); } const b = h("button"); b.type = "button"; b.setAttribute("aria-label", `${p[0]}: ${p[1]}`); b.onclick = () => ve(p, b); b.onpointerenter = e => { if (e.pointerType === "mouse") ve(p, b); }; col.append(b); }); caja.append(u, di); u.scrollLeft = 1e4; ve(P[P.length - 1], u.lastChild.lastChild);
      pie("grammy.html?" + (EN() ? "lang=en&" : "") + "d=" + encodeURIComponent(dep), T("Oír 30 segundos de cada obra", "Hear 30 seconds of each work"), T("Un cuadro por premio; solo salen los años con premio, de 2000 a 2026. El círculo crece con los premios del municipio. Un grupo va donde se formó o tiene su sede. Consulta: 23 de diciembre de 2026.", "One square per award; only years with an award appear, from 2000 to 2026. Each circle grows with its town’s awards. A group sits where it formed or is based. Consulted on 23 December 2026."));
    }
  };

  /* ---------- 3. la montaña ---------- */
  const TES = new Map();
  function tesela(z, x, y) { const n = 1 << z, k = z + "/" + ((x % n) + n) % n + "/" + y; if (y < 0 || y >= n) return Promise.resolve(null); if (!TES.has(k)) { const p = fetch("https://s3.amazonaws.com/elevation-tiles-prod/terrarium/" + k + ".png", { referrerPolicy: "no-referrer" }).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b, { colorSpaceConversion: "none", premultiplyAlpha: "none" })).then(im => { const c = d.createElement("canvas"); c.width = c.height = 256; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(im, 0, 0); const q = g.getImageData(0, 0, 256, 256).data, o = new Float32Array(65536); for (let i = 0; i < 65536; i++) o[i] = q[i * 4] * 256 + q[i * 4 + 1] + q[i * 4 + 2] / 256 - 32768; return o; }); p.catch(() => TES.delete(k)); TES.set(k, p); if (TES.size > 60) TES.delete(TES.keys().next().value); } return TES.get(k); }
  async function malla(la, lo, km, g) {
    const f = la * Math.PI / 180, res = 156543.034 * Math.cos(f), z = lim(Math.round(Math.log2(g * res / (km * 1000))), 1, 13), n = 256 * (1 << z), ax = km * 1000 / (res / (1 << z)), ps = ax / g, x0 = (lo + 180) / 360 * n - ax / 2, y0 = (1 - Math.log(Math.tan(f) + 1 / Math.cos(f)) / Math.PI) / 2 * n - ax / 2, a0 = Math.floor((x0 - 1) / 256), b0 = Math.floor((y0 - 1) / 256), a1 = Math.floor((x0 + ax + 1) / 256), b1 = Math.floor((y0 + ax + 1) / 256), L = [], nx = a1 - a0 + 1;
    for (let y = b0; y <= b1; y++) for (let x = a0; x <= a1; x++) L.push(tesela(z, x, y)); const R = await Promise.all(L), v = (x, y) => { const q = R[((y >> 8) - b0) * nx + (x >> 8) - a0]; return q ? q[(y & 255) * 256 + (x & 255)] : 0; }, o = new Float32Array(g * g);
    for (let j = 0; j < g; j++) { const py = y0 + (j + .5) * ps - .5, yi = Math.floor(py), b = py - yi; for (let i = 0; i < g; i++) { const px = x0 + (i + .5) * ps - .5, xi = Math.floor(px), a = px - xi; o[j * g + i] = (v(xi, yi) * (1 - a) + v(xi + 1, yi) * a) * (1 - b) + (v(xi, yi + 1) * (1 - a) + v(xi + 1, yi + 1) * a) * b; } } return o;
  }
  Q.monte = {
    async op() { const L = await baja(X.lugares); return L.op || (L.op = L.map(l => ({ n: l[0], s: l[1], l, k: plano(l[0]), c: plano(l[0] + " " + l[1]) }))); },
    primeros: ["Salento", "Nevado del Ruiz", "Medellín", "Villa de Leyva", "Machu Picchu", "Cork"], pide: ["Escribe un pueblo, una ciudad o una montaña, o prueba con", "Type a town, a city or a mountain, or try"],
    async arma(o) {
      const [, , la, lo, km = 30] = o.l, g = chico ? 268 : 350, Z0 = await malla(la, lo, km, 350), Z = chico ? new Float32Array(g * g).map((_, i) => Z0[Math.floor((Math.floor(i / g) + .5) * 350 / g) * 350 + Math.floor((i % g + .5) * 350 / g)]) : Z0, r2 = g * g / 4, dentro = (i, j) => (i + .5 - g / 2) ** 2 + (j + .5 - g / 2) ** 2 <= r2; let mn = 1e9, mx = -1e9, alt = 0;
      for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) if (dentro(i, j)) { const z = Math.max(0, Z[j * g + i]); if (z > mx) { mx = z; alt = j * g + i; } }
      mx = 0; for (let j = 0; j < 350; j++) for (let i = 0; i < 350; i++) if ((i - 174.5) ** 2 + (j - 174.5) ** 2 <= 30625) { const z = Math.max(0, Z0[j * 350 + i]); if (z < mn) mn = z; if (z > mx) mx = z; }   // las cifras salen siempre de la misma rejilla, en teléfono y en computador
      const dif = Math.max(mx - mn, 1), ex = lim(.3 * km * 1000 / dif, 1, 6), u = ex * g / (km * 1000), base = -g * .075, cu = [10, 20, 50, 100, 200, 250, 500, 1000].find(c => dif / c <= (chico ? 7 : 11)) || 1000, P = [], C = [], lee = (M, i, j) => M[lim(j, 0, g - 1) * g + lim(i, 0, g - 1)], zz = (i, j) => lee(Z, i, j);
      let Y = Z; for (let v = 0; v < (chico ? 3 : 2); v++) { const o = new Float32Array(g * g); for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) o[j * g + i] = (lee(Y, i, j) * 2 + lee(Y, i - 1, j) + lee(Y, i + 1, j) + lee(Y, i, j - 1) + lee(Y, i, j + 1)) / 6; Y = o; }   // las curvas salen de una copia suavizada: sin ruido de un punto
      for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) { if (!dentro(i, j)) continue; const z = zz(i, j), dx = (zz(i + 1, j) - zz(i - 1, j)) * u / 2, dy = (zz(i, j - 1) - zz(i, j + 1)) * u / 2, n = Math.sqrt(dx * dx + dy * dy + 1), s = Math.max(0, (dx * .52 - dy * .52 + .68) / n) * .8 + Math.max(0, (-dx * .6 + .8) / n) * .24, y0 = Math.floor(lee(Y, i, j) / cu), cv1 = z > 0 && (y0 !== Math.floor(lee(Y, i + 1, j) / cu) || y0 !== Math.floor(lee(Y, i, j + 1) / cu)), b = lim(26 + 236 * Math.pow(s, 1.25), 18, 250); P.push(i + .5 - g / 2, g / 2 - j - .5, (Math.max(z, 0) - mn) * u); if (z <= 0) C.push(20, 34, 48); else if (cv1) C.push(lim(70 + b * .85, 90, 240), 34 + b * .06, 26 + b * .05); else C.push(b, b, b * .985); }
      const ar = Math.round(Math.PI * g); for (let q = 0; q < ar; q++) { const a = q / ar * 2 * Math.PI, x = Math.cos(a) * (g / 2 - .5), y = Math.sin(a) * (g / 2 - .5), z = (Math.max(0, zz(Math.floor(x + g / 2), Math.floor(g / 2 - y))) - mn) * u, l = 34 + 26 * Math.max(0, -Math.cos(a) * .5 + -Math.sin(a) * .6); for (let k = base; k < z; k += 1) { P.push(x, y, k); C.push(l, l, l); } }
      const m = P.length / 3, p = new Float32Array(N * 3), c = new Uint8Array(N * 4); for (let i = 0; i < N; i++) { const j = m > N ? Math.floor(i * m / N) : i % m; p[i * 3] = P[j * 3]; p[i * 3 + 1] = P[j * 3 + 1]; p[i * 3 + 2] = P[j * 3 + 2] - (mx - mn) * u * .35; c[i * 4] = C[j * 3]; c[i * 4 + 1] = C[j * 3 + 1]; c[i * 4 + 2] = C[j * 3 + 2]; c[i * 4 + 3] = 255; }
      const e = rotulo("cq-pin", rotulo("", "")), f = { p, c, w: g * 1.02, h: g * 1.06, my: 30, cel: 1, disco: true, giro: -.9, d: { mn, mx, dif, ex, cu, km } }, ai = alt % g + .5 - g / 2, aj = g / 2 - Math.floor(alt / g) - .5; const nor = rotulo("cq-no2", "N"), ve = rotulo("cq-ve", ex > 1.05 ? T(`Alturas ×${nf(ex, 1)}`, `Heights ×${nf(ex, 1)}`) : T("Alturas reales", "True heights")); f.capa = [e, nor, ve]; f.pone = () => { lleva(nor, proy(f, 0, g * .555, base * .2)); e.firstChild.textContent = nf(Math.round(mx / 10) * 10) + " m"; const q = proy(f, ai, aj, (mx - mn) * u * .65); lleva(e, q); e.classList.toggle("izq", q[0] > ancho * .7); }; return f;
    },
    panel(o, f) {
      const { mn, mx, ex, cu, km } = f.d, a = Math.round(mx / 10) * 10, b = Math.round(mn / 10) * 10; cifra(nf(a - b) + " m", T(`de desnivel en un círculo de ${nf(km)} km de diámetro: de ${nf(b)} a ${nf(a)} metros sobre el mar, según el modelo de alturas.`, `of relief in a circle ${nf(km)} km wide: from ${nf(b)} to ${nf(a)} metres above sea level, according to the elevation model.`));
      const g = h("div", "cq-g2"); [["↺", T("Girar a la izquierda", "Turn left"), -.7], ["↻", T("Girar a la derecha", "Turn right"), .7]].forEach(([s, n, q]) => { const z = h("button", "", s); z.type = "button"; z.setAttribute("aria-label", n); z.onclick = () => gira(q); g.append(z); }); g.append(h("span", "", T("Arrástralo para girarlo", "Drag it to turn it"))); caja.append(g);
      pie(`mapas.html?${EN() ? "lang=en&" : ""}m=${o.l[2]},${o.l[3]},${km},curvas&t=${encodeURIComponent(o.n.slice(0, 26))}`, T("Verlo como lámina", "See it as a print"), T(`Una curva roja cada ${nf(cu)} m${ex > 1.05 ? `; el dibujo exagera las alturas ${nf(ex, 1)} veces` : ""}. Son alturas aproximadas de Terrain Tiles, que reúne SRTM y otras fuentes abiertas: la cima puede diferir de la cifra oficial.`, `One red contour every ${nf(cu)} m${ex > 1.05 ? `; the drawing exaggerates heights ${nf(ex, 1)} times` : ""}. Approximate heights from Terrain Tiles, which gathers SRTM and other open sources: the summit may differ from the official figure.`));
    }
  };
  const gira = q => { if (!F1 || !F1.disco) return; if (calma()) { F1.giro += q; meta = null; return pinta(); } meta = (meta == null ? F1.giro : meta) + q; anda(); };

  /* ---------- 4. el lote ---------- */
  const num = v => { const s = String(v).trim().replace(/\s|m²|m2/gi, ""); if (!s) return NaN; return +(s.includes(",") ? s.replace(/\./g, "").replace(",", ".") : /^\d{1,3}(\.\d{3})+$/.test(s) ? s.replace(/\./g, "") : s); };
  function lote(e, c) {
    const a = Math.sqrt(e), b = Math.sqrt(c), mx = Math.max(a, b), mi = Math.min(a, b), g = Math.floor(Math.sqrt(N)), k = new Uint8Array(g * g), ps = mx / g, ra = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find(r => mx / r <= 34) || 2000;
    for (let j = 0; j < g; j++) for (let i = 0; i < g; i++) { const x = (i + .5) * ps, y = (g - j - .5) * ps, raya = x % ra < ps * 1.01 || y % ra < ps * 1.01; k[j * g + i] = x < mi && y < mi ? raya ? 2 : 1 : raya ? 4 : 3; }
    const f = trama({ W: g, H: g, k }, q => q > 0, q => q === 1 ? [226, 226, 224] : q === 2 ? [150, 150, 148] : q === 3 ? [226, 35, 26] : [140, 18, 12]); f.mx = 130; f.my = 110; f.u = [a, b, mx, g];
    const A = rotulo("cq-la"), C = rotulo("cq-lc"), as = rotulo("cq-as"), cu = rotulo("cq-ve", T(`Cuadros de ${nf(ra)} m`, `Squares of ${nf(ra)} m`)); f.capa = [A, C, as, cu]; f.pone = () => { const q = m => proy(f, m / mx * g - g / 2, m / mx * g - g / 2), z = q(b), y = q(a); A.textContent = T("Escritura ", "Deed ") + nf(e, e % 1 ? 1 : 0) + " m²"; C.textContent = T("Catastro ", "Cadastre ") + nf(c, c % 1 ? 1 : 0) + " m²"; const o = proy(f, -g / 2, 0)[0]; lleva(A, [o, a >= b ? y[1] - 30 : y[1] + 8]); lleva(C, [o, b > a ? z[1] - 30 : a === b ? z[1] + 8 : z[1] + 8]); A.classList.toggle("sobre", a < b); C.classList.toggle("sobre", b <= a); lleva(as, z); };
    f.asa = () => proy(f, b / mx * g - g / 2, b / mx * g - g / 2); f.m = (x, y) => { const s = escala(f) * g / mx, o = proy(f, -g / 2, -g / 2); return Math.max((x - o[0]) / s, (o[1] - y) / s); }; return f;
  }
  Q.lote = {
    pide: ["El primero es el de la escritura y el segundo, el de catastro. Pon los tuyos o arrastra la esquina.", "The first is the deed and the second, the cadastre. Type yours or drag the corner."],
    panel(o) {
      const { e, c } = o, df = Math.abs(e - c), p = df / Math.min(e, c) * 100, l = Math.abs(Math.sqrt(e) - Math.sqrt(c));
      if (!df) cifra("0 m²", T("de diferencia. Revisa también los linderos: dos lotes distintos pueden tener la misma área.", "difference. Check the boundaries too: two different lots can have the same area."));
      else cifra(nf(df, df % 1 ? 1 : 0) + " m²", T(`de diferencia. ${e > c ? "La escritura" : "El catastro"} dice ${por(p, p < 10 ? 1 : 0)} más que ${e > c ? "el catastro" : "la escritura"}. Si el lote fuera cuadrado, cada lado cambiaría ${l < 1 ? nf(l * 100) + " cm" : nf(l, 1) + " m"}.`, `apart. The ${e > c ? "deed" : "cadastre"} says ${por(p, p < 10 ? 1 : 0)} more than the ${e > c ? "cadastre" : "deed"}. If the lot were square, each side would change by ${l < 1 ? nf(l * 100) + " cm" : nf(l, 1) + " m"}.`));
      caja.append(h("p", "cq-n", T("Para saber cuál se acerca al terreno hay que medir en campo. Los linderos y los títulos se revisan aparte.", "To know which one is closer to the land, someone has to survey it. Boundaries and titles are checked separately.")));
      pie(EN() ? "catastro.html#english" : "catastro.html#areas", T("Comparar cuatro áreas", "See the page and its tools"), T("Los números del comienzo son un ejemplo. Nada de lo que escribes se guarda ni se envía.", "The starting numbers are an example. Nothing you type is stored or sent."), true); if (!EN()) { const a = h("a", "", "Copiar el modelo de petición"); a.href = "catastro.html#pedir"; caja.querySelector(".cq-a").append(a); }
    }
  };

  /* ---------- panel ---------- */
  function cifra(n, x, largo) { caja.replaceChildren(); const p = h("p", "cq-g" + (largo ? " largo" : "")); p.append(h("b", "", n), h("span", "", x)); caja.append(p); }
  const eje = $(".cq-e2");
  function ejemplos() { const q = Q[cual], o = puesto[cual]; eje.replaceChildren(h("p", "", q.pide[EN() ? 1 : 0])); if (!q.primeros || !q.M && !o) return; const g = h("div"); q.primeros.filter(n => n !== "Bogotá" && (!o || n !== o.n)).slice(0, chico ? 2 : 4).forEach(n => { const b = h("button", "", n); b.type = "button"; b.onclick = async () => { const L = await q.op(); elige(L.find(z => z.n === n)); }; g.append(b); }); const z = h("button", "az", T("Al azar", "Random")); z.type = "button"; z.onclick = alAzar; g.append(z); eje.append(g); }
  function pie(u, x, nota) { const p = h("p", "cq-a"), a = h("a", "", x); a.href = u; p.append(a); caja.append(p, h("p", "cq-n", nota)); }

  /* ---------- la frase ---------- */
  let cual = "barrio", vez = 0; const puesto = {}, forma = t => $(`.cq-f[data-q="${t}"]`), campo = () => forma(cual).elements.q;
  const DE = [[/^(Valle|Nevado|Cañón|Páramo|Parque|Volcán|Nudo|Alto|Lago|Lake|Pico|Monte|Mount|Mont|Grand|Fiordo|Fitz|Ben|Cotopaxi|Chimborazo|Huascarán|Aconcagua|Auyantepui|Roraima|Popocatépetl|Teide|Matterhorn|Eiger|Etna|Vesubio|Kilimanjaro|Atlas|Everest|Annapurna|Carrauntoohil)( |,|$)/, " el"], [/^(Sierra|Serranía|Piedra|Isla) /, " la"], [/^(Cerros|Picos) /, " los"], [/^(Barrancas|Dolomitas)/, " las"]];   // «en el Nevado del Ruiz», pero «en Salento»
  const HECHA = ["Bogotá", "Suba", "Bosa", "Santa Fe", "La Candelaria"];   // «hecha Suba», pero «hecho Kennedy» y «hecho» para cualquier barrio
  const talla = i => { i.previousElementSibling.textContent = i.value || " "; };
  async function elige(o, foco) {
    const yo = ++vez, q = Q[cual], c = cual; cierra(); marcada = -1; puesto[c] = o; if (o.n) { campo().value = o.n; talla(campo()); if (c === "monte") $(".cq-el").textContent = !EN() && o.l.length > 4 ? (DE.find(z => z[0].test(o.n)) || ["", ""])[1] : ""; if (c === "barrio") $(".cq-ge").textContent = HECHA.includes(o.n) && !o.b ? "hecha" : "hecho"; if (!foco) campo().blur(); } raiz.classList.add("pide");
    try { if (X[{ barrio: "barrios", artista: "artistas" }[c]]) q.M = await baja(X[{ barrio: "barrios", artista: "artistas" }[c]]); const f = c === "lote" ? lote(o.e, o.c) : await q.arma(o); if (yo !== vez) return; muestra(f); q.panel(o, f); ejemplos(); cv.setAttribute("aria-label", (o.n ? o.n + ", " + o.s + ". " : "") + (caja.querySelector(".cq-g") || caja).textContent); }
    catch (e) { if (yo === vez) { cifra(T("Sin conexión", "No connection"), T("No pude bajar esos datos. Vuelve a intentarlo en un momento.", "I could not download that data. Try again in a moment."), true); const b = h("button", "cq-re", T("Reintentar", "Try again")); b.type = "button"; b.onclick = () => elige(o); caja.append(b); } } if (yo === vez) raiz.classList.remove("pide");
  }
  async function alAzar() { const L = await Q[cual].op(); let o; do o = L[Math.random() * L.length | 0]; while (o === puesto[cual]); elige(o); }
  function deLote() { const f = forma("lote").elements, e = num(f.e.value), c = num(f.c.value); if (!(e >= 1 && c >= 1 && e < 1e8 && c < 1e8)) return; const o = { e, c }; puesto.lote = o; if (cual !== "lote") return; marcada = -1; const g = lote(e, c); vez++; muestra(g, F1 && F1.asa ? true : false); Q.lote.panel(o); }
  async function ir(k) {
    if (k === cual && puesto[k]) return; cual = k; cierra(); $$("[data-ir]").forEach(b => b.setAttribute("aria-pressed", b.dataset.ir === k)); $$(".cq-f").forEach(f => { f.hidden = f.dataset.q !== k; }); if (k === "lote") return elige(puesto.lote || { e: 120, c: 108 });
    try { const L = await Q[k].op(); if (cual === k) elige(puesto[k] || L.find(o => o.n === campo().value) || L[0]); } catch (e) { cifra(T("Sin conexión", "No connection"), T("No pude bajar la lista. Vuelve a intentarlo en un momento.", "I could not download the list. Try again in a moment."), true); }
  }
  let op = [], en = -1;
  function cierra() { lista.hidden = true; op = []; en = -1; $$('[role="combobox"]').forEach(i => { i.setAttribute("aria-expanded", "false"); i.removeAttribute("aria-activedescendant"); }); }
  async function busca(todo) {
    const i = campo(), c = cual, q = plano(i.value); let L; try { L = await Q[c].op(); } catch (e) { return; } if (c !== cual || d.activeElement !== i || plano(i.value) !== q) return; const tope = chico ? 5 : 6;
    if (todo || !q) op = Q[c].primeros.map(n => L.find(o => o.n === n)).filter(Boolean); else { const a = [], b = [], z = []; for (const o of L) { if (o.k.startsWith(q)) a.push(o); else if (o.c.split(" ").some(p => p.startsWith(q))) b.push(o); else if (o.c.includes(q)) z.push(o); } const corto = (x, y) => x.k.length - y.k.length; op = [...a.sort(corto), ...b.sort(corto), ...z]; } op = op.slice(0, tope); en = -1; lista.replaceChildren();
    if (!op.length) { const li = h("li", "no", T("No está en la lista. Prueba con otro nombre.", "Not on the list. Try another name.")); lista.append(li); } op.forEach((o, n) => { const li = h("li", "", h("b", "", o.n)); li.id = "cq-o" + n; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false"); li.append(h("span", "", o.s)); li.onpointerdown = e => { if (e.pointerType === "mouse") e.preventDefault(); }; li.onclick = () => elige(o); lista.append(li); });
    const r = i.closest(".cq-h").getBoundingClientRect(), p = $(".cq-fs").getBoundingClientRect(); lista.style.left = lim(r.left - p.left, 0, Math.max(0, p.width - 340)) + "px"; lista.style.top = r.bottom - p.top + 8 + "px"; lista.hidden = false; i.setAttribute("aria-expanded", "true");
  }
  const marca = n => { en = n; [...lista.children].forEach((l, j) => l.setAttribute("aria-selected", j === n)); campo().setAttribute("aria-activedescendant", "cq-o" + n); };
  $$(".cq-f").forEach(f => { f.addEventListener("submit", e => { e.preventDefault(); if (cual === "lote") { deLote(); d.activeElement.blur(); return; } if (op.length) elige(op[Math.max(0, en)]); }); });
  $$(".cq-h input").forEach(i => {
    talla(i); i.addEventListener("input", () => { talla(i); if (i.name === "q") busca(); else deLote(); }); if (i.name !== "q") { i.addEventListener("focus", () => todo(i)); i.addEventListener("blur", () => { const o = puesto.lote; if (o && !(num(i.value) >= 1)) { i.value = nf(o[i.name], o[i.name] % 1 ? 1 : 0); talla(i); } }); return; }
    i.addEventListener("focus", () => { todo(i); busca(true); }); i.addEventListener("blur", () => setTimeout(() => { if (d.activeElement === i) return; cierra(); const o = puesto[i.form.dataset.q]; if (o && i.value !== o.n) { i.value = o.n; talla(i); } }, 180));
    i.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!op.length) return busca(true); marca((en + (e.key === "ArrowDown" ? 1 : -1) + op.length + (en < 0 && e.key === "ArrowUp" ? 1 : 0)) % op.length); } else if (e.key === "Escape" && !lista.hidden) { e.stopPropagation(); cierra(); } });
  });
  $$("[data-ir]").forEach(b => { b.onclick = () => ir(b.dataset.ir); });

  /* ---------- tocar el dibujo ---------- */
  cv.parentNode.append(tip); let agarre = null;
  const lugar = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointermove", e => {
    const [x, y] = lugar(e); if (agarre && agarre.lote) { const m = Math.max(1, Math.round(agarre.f.m(x, y) ** 2 / agarre.r) * agarre.r), i = forma("lote").elements.c; if (num(i.value) !== m) { i.value = nf(m); talla(i); deLote(); } return; }
    if (agarre) { F1.giro = agarre.g + (x - agarre.x) * .009; if (e.pointerType === "mouse") alza = lim(agarre.a + (y - agarre.y) * .005, .42, 1.35); meta = null; anda(); return; }
    if (e.pointerType !== "mouse" || !F1) return; const q = t === 1 && F1.dice ? F1.dice(x, y) : null; enfoca(q && q.g || 0); cv.classList.toggle("mano", !!q && !q.mudo || !!(F1.asa && Math.hypot(...F1.asa().map((v, k) => v - [x, y][k])) < 34)); tip.hidden = !q; if (q) { tip.textContent = q.t; tip.style.transform = `translate(${lim(x + 14, 8, Math.max(8, ancho - tip.offsetWidth - 8))}px,${lim(y - 38, 6, alto - 40)}px)`; }
  });
  cv.addEventListener("pointerleave", () => { tip.hidden = true; enfoca(0); });
  cv.addEventListener("pointerdown", e => { if (!F1 || e.button) return; const [x, y] = lugar(e); if (F1.disco) { agarre = { x, y, g: F1.giro, a: alza }; cv.setPointerCapture(e.pointerId); cv.classList.add("tira"); } else if (F1.asa && Math.hypot(...F1.asa().map((v, k) => v - [x, y][k])) < 34) { const c = puesto.lote.c; agarre = { lote: 1, f: F1, r: c > 20000 ? 100 : c > 2000 ? 10 : 1 }; cv.setPointerCapture(e.pointerId); e.preventDefault(); } });
  const deja = () => { agarre = null; cv.classList.remove("tira"); }; cv.addEventListener("pointerup", deja); cv.addEventListener("pointercancel", deja);
  cv.addEventListener("touchstart", e => { if (agarre && agarre.lote) e.preventDefault(); }, { passive: false });
  cv.addEventListener("click", e => { if (!F1 || !F1.clic || t < 1) return; const [x, y] = lugar(e); F1.clic(F1.dice(x, y, chico)); });
  cv.addEventListener("keydown", e => { const q = { ArrowLeft: -.35, ArrowRight: .35 }[e.key]; if (q && F1 && F1.disco) { e.preventDefault(); gira(q); } });
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); if (rafa) cancelAnimationFrame(rafa); rafa = 0; }); cv.addEventListener("webglcontextrestored", () => { arranca(); if (F1) { sube("a", F1); sube("b", F1); t = 1; mide(); } });
  d.addEventListener("estudio:lang", () => { const o = puesto[cual]; if (o && F1 && Q[cual].panel) elige(o, 1); });

  /* ---------- arranque: los puntos llegan como un signo de pregunta ---------- */
  function signo() { const c = d.createElement("canvas"), W = c.width = 340, H = c.height = 440, x = c.getContext("2d", { willReadFrequently: true }); x.font = '800 470px Jost, "Archivo", sans-serif'; x.textAlign = "center"; x.fillStyle = "#fff"; x.fillText("?", W / 2, H * .86); const q = x.getImageData(0, 0, W, H).data, k = new Uint8Array(W * H); for (let i = 0; i < k.length; i++) k[i] = q[i * 4 + 3] > 120 ? (i / W | 0) > H * .66 ? 2 : 1 : 0; return trama({ W, H, k }, v => v > 0, v => v === 2 ? [226, 35, 26] : [236, 236, 234]); }
  arranca(); new ResizeObserver(mide).observe(cv.parentNode); mide(); if (!calma()) muestra(signo(), true); raiz.classList.add("on");
  Q.barrio.op().catch(() => {}); let entro = false; new IntersectionObserver(es => { const e = es[es.length - 1]; visible = e.isIntersecting; if (visible) anda(); if (!entro && e.intersectionRatio > .45) { entro = true; setTimeout(() => { if (!puesto.barrio && cual === "barrio") { cual = ""; ir("barrio"); } }, calma() ? 0 : 420); } }, { threshold: [0, .1, .5] }).observe(cv);
  w.__completa = { centro: g => F1.centro(g), foco: () => fk && fo, dice: (x, y) => F1.dice(x, y), listo: () => t === 1 && meta == null && !raiz.classList.contains("pide"), cual: () => cual, puesto: () => puesto[cual], asa: () => F1.asa && F1.asa(), giro: () => F1.giro, t: () => t, en: n => { const M = Q.artista.M, l = M.lu.find(z => z[0] === n); return proy(F1, l[2] * M.k - F1.im.W / 2, F1.im.H / 2 - l[3] * M.k); }, gl: () => !!gl };
})();
