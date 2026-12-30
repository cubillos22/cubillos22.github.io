/* ¿Qué pasa si sube el internet en casa? El país en 3D: se mueve una barra, se elige un municipio y se ve su propia recta, hecha con sus vecinos, frente a la recta única del país.
   Las pendientes y la prueba estadística vienen de la pieza (tools/internet_datos.py) y se comprobaron por otro camino (tools/lab/v55/cuentas_internet.py). WebGL2 sin librerías; si no hay, un mapa plano. */
const $ = i => document.getElementById(i), PQ = new URLSearchParams(location.search), EN = PQ.get("lang") === "en", t = (a, b) => EN ? b : a;
const num = (v, d = 0) => v.toLocaleString(EN ? "en-US" : "es-CO", { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: "always" }), mas = v => { const r = Math.round(v); return (r > 0 ? "+" : r < 0 ? "−" : "") + num(Math.abs(r)); };
const lee = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, calma = lee("motion") === "0" || (lee("motion") !== "1" && matchMedia("(prefers-reduced-motion:reduce)").matches);
if (EN) { document.documentElement.lang = "en"; document.title = "What happens if more students get internet at home? · Miguel Cubillos"; }
const el = (n, c, x) => { const e = document.createElement(n); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, boton = (x, fn, c) => { const b = el("button", c, x); b.type = "button"; b.onclick = fn; return b; };
const D = await fetch("data/internet.json?v=1").then(r => r.json()), N = D.m.length, KM = D.g / 1000, A0 = D.a, B0 = D.b;
const M = D.m.map(([n, d, p, cx, cy, x, y, b, s]) => ({ n, d: D.dp[d], p, c: [cx * 100 / D.g, cy * 100 / D.g], hay: x !== undefined, x, y, b, s })), CON = M.map((m, i) => i).filter(i => M[i].hay);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mezcla = (a, b, u) => a + (b - a) * u;

/* ---------- los vecinos y la recta de cada municipio (núcleo bicuadrado, como en la pieza) ---------- */
const RE = new Map();
function recta(i) {
  if (RE.has(i)) return RE.get(i); const c = M[i].c, d = CON.map(j => Math.hypot(M[j].c[0] - c[0], M[j].c[1] - c[1])), h = Float64Array.from(d).sort()[D.k], w = d.map(v => v < h ? (1 - (v / h) ** 2) ** 2 : 0);
  let s = 0, sx = 0, sy = 0, sxx = 0, sxy = 0, x0 = 100, x1 = 0; CON.forEach((j, q) => { const v = w[q], m = M[j]; if (!v) return; s += v; sx += v * m.x; sy += v * m.y; sxx += v * m.x * m.x; sxy += v * m.x * m.y; x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x); });
  const b = (s * sxy - sx * sy) / (s * sxx - sx * sx), r = { b, a: sy / s - M[i].b * sx / s, x0, x1, w: new Map(CON.map((j, q) => [j, w[q]]).filter(e => e[1] > 0)) }; RE.set(i, r); return r;
}

/* ---------- estado ---------- */
let u = 20, modo = "cada", sel = -1, sobre = -1, W = 0, H = 0, tocado = false;
const foco = () => sobre >= 0 ? sobre : sel, sube = i => { const m = M[i]; return !m.hay ? 0 : modo === "una" ? B0 * u : m.s ? m.b * u : 0; };
const CL = CON.filter(i => M[i].s), bs = CL.map(i => M[i].b), BMIN = Math.min(...bs), BMAX = Math.max(...bs), TOPE = 22, FA = 58;   // FA = cuánto se levanta cada punto, en unidades del mapa
$("h").textContent = t("¿Qué pasa si sube el internet en casa?", "What happens if more students get internet at home?");

/* ---------- las piezas del mapa ---------- */
const PA = []; {                                                  // cada parte: municipio y sus puntos, en contra de las manecillas
  const by = Int8Array.from(atob(D.d), c => c.charCodeAt(0)); let q = 0, o = 0; M.forEach((m, i) => { for (let k = 0; k < m.p; k++) { let x = D.p[q], y = D.p[q + 1]; const n = D.p[q + 2], P = [x, y]; q += 3; for (let j = 1; j < n; j++) { x += by[o++]; y += by[o++]; P.push(x, y); } PA.push([i, P]); } });
}
const CAJA = PA.reduce((c, [, P]) => { for (let j = 0; j < P.length; j += 2) { c[0] = Math.min(c[0], P[j]); c[1] = Math.min(c[1], P[j + 1]); c[2] = Math.max(c[2], P[j]); c[3] = Math.max(c[3], P[j + 1]); } return c; }, [1e9, 1e9, -1e9, -1e9]), C0 = [(CAJA[0] + CAJA[2]) / 2, (CAJA[1] + CAJA[3]) / 2];
function triangula(P) {                                           // corta orejas; los polígonos son pequeños y no traen huecos
  const n = P.length / 2, I = [...Array(n).keys()], T = [], cr = (a, b, c) => (P[2 * b] - P[2 * a]) * (P[2 * c + 1] - P[2 * a + 1]) - (P[2 * b + 1] - P[2 * a + 1]) * (P[2 * c] - P[2 * a]); let i = 0, falla = 0;
  while (I.length > 3) {
    const L = I.length, a = I[(i + L - 1) % L], b = I[i % L], c = I[(i + 1) % L], k = cr(a, b, c); let oreja = k > 0;
    if (oreja) for (const j of I) { if (j === a || j === b || j === c) continue; if (cr(a, b, j) >= 0 && cr(b, c, j) >= 0 && cr(c, a, j) >= 0 && !((P[2 * j] === P[2 * a] && P[2 * j + 1] === P[2 * a + 1]) || (P[2 * j] === P[2 * c] && P[2 * j + 1] === P[2 * c + 1]) || (P[2 * j] === P[2 * b] && P[2 * j + 1] === P[2 * b + 1]))) { oreja = false; break; } }
    if (oreja || k === 0 || falla > L) { if (k !== 0) T.push(a, b, c); I.splice(i % L, 1); falla = 0; if (i >= I.length) i = 0; } else { i = (i + 1) % L; falla++; }
  }
  if (I.length === 3) T.push(...I); return T;
}

/* ---------- la cámara: vista paralela, para que dos alturas iguales se vean iguales en todo el país ---------- */
const cam = { az: -.12, el: .9, z: 1, c: C0.slice() }, BASE = { ...cam, c: C0.slice() }; let ox = 0, oy = 0, S0 = 1;
const giro = () => [Math.cos(cam.az), Math.sin(cam.az), Math.sin(cam.el), Math.cos(cam.el)];
function pos(x, y, h = 0) { const [c, s, a, b] = giro(), dx = x - cam.c[0], dy = y - cam.c[1], S = S0 * cam.z; return [ox + (dx * c - dy * s) * S, oy - ((dx * s + dy * c) * a + h * FA * b) * S]; }
function suelo(px, py) { const [c, s, a] = giro(), S = S0 * cam.z, X = (px - ox) / S, Y = (oy - py) / S / a; return [cam.c[0] + X * c + Y * s, cam.c[1] - X * s + Y * c]; }
function acerca(k, px = ox, py = oy) { const g = suelo(px, py); cam.z = clamp(cam.z * k, 1, 9); const n = suelo(px, py); centra(cam.c[0] + g[0] - n[0], cam.c[1] + g[1] - n[1]); }
function centra(x, y) { const q = (1 - 1 / cam.z) * .56; cam.c = [clamp(x, C0[0] - (CAJA[2] - CAJA[0]) * q, C0[0] + (CAJA[2] - CAJA[0]) * q), clamp(y, C0[1] - (CAJA[3] - CAJA[1]) * q, C0[1] + (CAJA[3] - CAJA[1]) * q)]; }

/* ---------- colores y alturas de cada municipio: van hacia su meta en cada cuadro ---------- */
const alto = new Float32Array(N), tono = new Float32Array(N * 3), meta = new Float32Array(N * 4), TX = new Float32Array(N * 8), VIVO = [255, 60, 48];
function metas() {
  const f = foco(), v = f >= 0 && modo === "cada" && M[f].hay ? recta(f).w : null;
  for (let i = 0; i < N; i++) {
    const m = M[i], h = sube(i), k = Math.min(1, Math.max(0, h) / TOPE) ** .75, g = !m.hay ? 32 : modo === "cada" && !m.s ? 62 : 78, d = i === f ? 1 : v ? (v.has(i) ? 1 : .34) : f >= 0 && modo === "cada" ? .5 : 1;
    meta[i * 4] = h; for (let c = 0; c < 3; c++) meta[i * 4 + 1 + c] = i === f ? 255 : (m.hay ? mezcla(g, VIVO[c], k) : g) * d;
  }
}
function avanza(dt) {                                             // devuelve si algo sigue en movimiento
  const a = calma ? 1 : 1 - Math.exp(-dt / 90), b = calma ? 1 : 1 - Math.exp(-dt / 65); let q = 0;
  for (let i = 0; i < N; i++) { let d = meta[i * 4] - alto[i]; alto[i] += d * a; if (Math.abs(d) > .02) q = 1; else alto[i] = meta[i * 4]; for (let c = 0; c < 3; c++) { d = meta[i * 4 + 1 + c] - tono[i * 3 + c]; tono[i * 3 + c] += d * b; if (Math.abs(d) > .8) q = 1; else tono[i * 3 + c] = meta[i * 4 + 1 + c]; } }
  return q;
}

/* ---------- el dibujo ---------- */
const lienzo = $("m"); let gl = null, G = null, c2 = null;
function arma() {
  gl = PQ.get("plano") === "1" ? null : lienzo.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "low-power" }); if (!gl) { c2 = lienzo.getContext("2d"); return; }
  const VS = `#version 300 es
precision highp float;layout(location=0) in vec2 p;layout(location=1) in vec4 q;uniform highp sampler2D E;uniform vec4 V,U;uniform vec2 O;uniform float F;uniform int K;out vec3 c;
void main(){int i=int(q.w+.5);float h=texelFetch(E,ivec2(i,0),0).x*F*q.z;vec3 k=texelFetch(E,ivec2(i,1),0).rgb/255.;vec2 d=p-U.xy;float X=d.x*V.x-d.y*V.y,Y=d.x*V.y+d.y*V.x;
/* sin «flat»: en Windows su emulación deja tapas negras un cuadro sí y otro no, y aquí los tres vértices ya llevan el mismo color */gl_Position=vec4(X*U.z+O.x,(Y*V.z+h*V.w)*U.w+O.y,clamp((Y*V.w-h*V.z)/16000.,-1.,1.),1.);
if(K==2)c=vec3(float(i&255),float(i>>8),255.)/255.;else if(K==1)c=k*.52;else if(q.x==0.&&q.y==0.)c=k;else{float n=q.x*V.x-q.y*V.y;c=k*(.4+.09*n/100.);}}`;
  const FS = `#version 300 es
precision mediump float;in vec3 c;out vec4 o;void main(){o=vec4(c,1.);}`;
  const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(pr, x); } gl.linkProgram(pr); gl.useProgram(pr);
  const V = [], T = [], L = [], X = [], PR = new Map(); let n = 0;   // techos, paredes y bordes en un solo arreglo
  PA.forEach(([i, P]) => { const c = P.length / 2; if (M[i].p > 1) for (let j = 0; j < c; j++) { const k = (j + 1) % c, a = [P[2 * j], P[2 * j + 1]].join(), b = [P[2 * k], P[2 * k + 1]].join(), e = i + ":" + (a < b ? a + "|" + b : b + "|" + a); PR.set(e, (PR.get(e) || 0) + 1); } });
  PA.forEach(([i, P]) => {
    const c = P.length / 2, n0 = n; for (let j = 0; j < c; j++) V.push(P[2 * j], P[2 * j + 1], 0, 0, 1, i); n += c; for (const q of triangula(P)) T.push(n0 + q);
    for (let j = 0; j < c; j++) { const k = (j + 1) % c, ax = P[2 * j], ay = P[2 * j + 1], bx = P[2 * k], by = P[2 * k + 1]; if (M[i].p > 1) { const a = ax + "," + ay, b = bx + "," + by; if (PR.get(i + ":" + (a < b ? a + "|" + b : b + "|" + a)) > 1) continue; } L.push(n0 + j, n0 + k); X.push([i, ax, ay, bx, by]); }
  });
  for (const [i, ax, ay, bx, by] of X) { const l = Math.hypot(bx - ax, by - ay) || 1, nx = Math.round((by - ay) / l * 100) || 1, ny = Math.round((ax - bx) / l * 100); V.push(ax, ay, nx, ny, 0, i, bx, by, nx, ny, 0, i, bx, by, nx, ny, 1, i, ax, ay, nx, ny, 1, i); T.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Int16Array(V), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.SHORT, false, 12, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.SHORT, false, 12, 4);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array([...T, ...L]), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, 2, 0, gl.RGBA, gl.FLOAT, null); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  const fb = gl.createFramebuffer(), rc = gl.createRenderbuffer(), rd = gl.createRenderbuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.bindRenderbuffer(gl.RENDERBUFFER, rc); gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, 1, 1); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, rc); gl.bindRenderbuffer(gl.RENDERBUFFER, rd); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, 1, 1); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rd); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const un = k => gl.getUniformLocation(pr, k); G = { nt: T.length, nl: L.length, fb, V: un("V"), U: un("U"), O: un("O"), F: un("F"), K: un("K") }; gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); gl.clearColor(.024, .024, .024, 1);
}
const uniformes = () => { const S = S0 * cam.z; gl.uniform4f(G.V, ...giro()); gl.uniform4f(G.U, cam.c[0], cam.c[1], 2 * S / W, 2 * S / H); gl.uniform2f(G.O, 2 * ox / W - 1, 1 - 2 * oy / H); gl.uniform1f(G.F, FA); };
function dibuja() {
  if (!W) return;
  if (c2) return plano();
  if (gl.isContextLost()) return; for (let i = 0; i < N; i++) { TX[i * 4] = alto[i]; const o = (N + i) * 4; TX[o] = tono[i * 3]; TX[o + 1] = tono[i * 3 + 1]; TX[o + 2] = tono[i * 3 + 2]; }
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, 2, gl.RGBA, gl.FLOAT, TX); gl.viewport(0, 0, lienzo.width, lienzo.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); uniformes();
  gl.uniform1i(G.K, 0); gl.drawElements(gl.TRIANGLES, G.nt, gl.UNSIGNED_INT, 0); gl.uniform1i(G.K, 1); gl.drawElements(gl.LINES, G.nl, gl.UNSIGNED_INT, G.nt * 4);
}
function plano() {                                                // sin WebGL2: el mismo mapa, visto desde arriba y con los mismos colores
  const q = lienzo.width / W; c2.setTransform(q, 0, 0, q, 0, 0); c2.fillStyle = "#060606"; c2.fillRect(0, 0, W, H); c2.lineWidth = .5; c2.strokeStyle = "#111";
  for (const [i, P] of PA) { c2.beginPath(); for (let j = 0; j < P.length; j += 2) c2[j ? "lineTo" : "moveTo"](...pos(P[j], P[j + 1])); c2.closePath(); c2.fillStyle = `rgb(${tono[i * 3] | 0},${tono[i * 3 + 1] | 0},${tono[i * 3 + 2] | 0})`; c2.fill(); c2.stroke(); }
}
function cual(px, py) {                                           // qué municipio hay bajo el cursor
  if (c2) { const [x, y] = suelo(px, py); for (const [i, P] of PA) { let d = false; for (let j = 0, k = P.length - 2; j < P.length; k = j, j += 2) if ((P[j + 1] > y) !== (P[k + 1] > y) && x < (P[k] - P[j]) * (y - P[j + 1]) / (P[k + 1] - P[j + 1]) + P[j]) d = !d; if (d) return i; } return -1; }
  if (!G || gl.isContextLost()) return -1; const q = lienzo.width / W, b = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, G.fb); gl.viewport(-Math.floor(px * q), -Math.floor((H - py) * q), lienzo.width, lienzo.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); uniformes(); gl.uniform1i(G.K, 2); gl.drawElements(gl.TRIANGLES, G.nt, gl.UNSIGNED_INT, 0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return b[2] === 255 ? b[0] + b[1] * 256 : -1;
}
lienzo.addEventListener("webglcontextlost", e => e.preventDefault()); lienzo.addEventListener("webglcontextrestored", () => { arma(); anda(); });

/* ---------- los rótulos ---------- */
const RO = [0, 1].map(() => { const d = el("div", "ro"); d.append(el("b"), el("span")); $("r").append(d); return d; }), DEP = { "La Guajira": 0, Casanare: 0 }; for (const d in DEP) { const v = CON.filter(i => M[i].d === d), b = v.map(i => M[i].b).sort((x, y) => x - y), n = b.length, g = [0, 1].map(k => v.reduce((q, i) => q + M[i].c[k], 0) / n); DEP[d] = { b: (b[n >> 1] + b[(n - 1) >> 1]) / 2, i: v.reduce((p, q) => Math.hypot(M[q].c[0] - g[0], M[q].c[1] - g[1]) < Math.hypot(M[p].c[0] - g[0], M[p].c[1] - g[1]) ? q : p) }; }
const puntos = v => `${mas(v)} ${Math.abs(Math.round(v)) === 1 ? t("punto", "point") : t("puntos", "points")}`, vale = i => { const m = M[i]; return !m.hay ? t("Sin cuenta", "No estimate") : modo === "una" ? puntos(B0 * u) : m.s ? puntos(m.b * u) : t("Sin relación clara", "No clear relation"); };
let cajas = null; const angosto = matchMedia("(max-width:820px),(max-aspect-ratio:1/1)"), letras = () => { if (!cajas) { const o = mapa.getBoundingClientRect(); cajas = ["k", "t", "fila"].map(i => { const q = $(i).getBoundingClientRect(); return [q.left - o.left, q.top - o.top, q.right - o.left, q.bottom - o.top]; }).filter(b => b[3] > b[1]); } return cajas; };
function rotulos() {
  const f = foco(), Q = f >= 0 ? [[f, M[f].n, vale(f)]] : modo === "cada" && u ? [[DEP["La Guajira"].i, "La Guajira", puntos(DEP["La Guajira"].b * u)], [DEP.Casanare.i, "Casanare", t("Sin relación clara", "No clear relation")]] : [];
  RO.forEach((r, k) => { const q = Q[k]; r.hidden = !q; if (!q) return; const [x, y] = pos(...M[q[0]].c, c2 ? 0 : alto[q[0]]); if (r.children[0].textContent !== q[1]) r.children[0].textContent = q[1]; if (r.children[1].textContent !== q[2]) r.children[1].textContent = q[2]; if (!r.an || r.te !== q[1] + q[2]) { r.te = q[1] + q[2]; r.an = r.offsetWidth; } const c = clamp(x, r.an / 2 + 8, W - r.an / 2 - 8), s = angosto.matches ? 66 : 80; r.classList.toggle("abajo", letras().some(b => c - r.an / 2 < b[2] + 6 && c + r.an / 2 > b[0] && y - s < b[3] && y > b[1])); r.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; r.style.setProperty("--x", (c - x).toFixed(1) + "px"); r.classList.toggle("fuera", x < 0 || x > W || y < 0 || y > H); });
}

/* ---------- la gráfica: cada punto es un municipio; la recta sale de los vecinos ---------- */
const gr = $("g"), cg = gr.getContext("2d"), fondo = el("canvas"), X0 = 0, X1 = 100, Y0 = 168, Y1 = 306; let GW = 0, GH = 0, ln = null, lm = null;
const gx = x => 34 + (x - X0) / (X1 - X0) * (GW - 44), gy = y => GH - 24 - (y - Y0) / (Y1 - Y0) * (GH - 34), F1 = (p, z) => `${p} ${z}px Archivo,Arial,sans-serif`;
function base() {                                                 // lo que no cambia: ejes y todos los municipios
  const q = Math.min(2, devicePixelRatio || 1); for (const c of [gr, fondo]) { c.width = Math.round(GW * q); c.height = Math.round(GH * q); } const c = fondo.getContext("2d"); c.setTransform(q, 0, 0, q, 0, 0); c.clearRect(0, 0, GW, GH); c.fillStyle = "#7a7a7a"; for (const i of CON) { c.beginPath(); c.arc(gx(M[i].x), gy(M[i].y), 1.5, 0, 7); c.fill(); } cg.setTransform(q, 0, 0, q, 0, 0);
}
function ejes(c) {
  c.font = F1(500, 12); c.fillStyle = "#b4b4b4"; c.strokeStyle = "#333"; c.lineWidth = 1;
  for (const y of [200, 250, 300]) { c.beginPath(); c.moveTo(34, Math.round(gy(y)) + .5); c.lineTo(GW - 10, Math.round(gy(y)) + .5); c.stroke(); c.textAlign = "right"; c.fillText(num(y), 28, gy(y) + 4); }
  c.textAlign = "center"; for (const x of [0, 50, 100]) c.fillText(num(x), clamp(gx(x), 38, GW - 14), GH - 6);
}
function metaRecta() { const f = foco(); if (modo === "una") return { a: A0, b: B0, x0: 3, x1: 100, xi: f >= 0 && M[f].hay ? M[f].x : 40 }; if (f < 0 || !M[f].hay) return null; const r = recta(f); return { a: r.a, b: M[f].b, x0: r.x0, x1: Math.max(r.x1, Math.min(100, M[f].x + u)), xi: M[f].x }; }
function grafica(dt) {
  lm = metaRecta(); let q = 0; if (!lm) ln = null; else if (!ln || calma) ln = { ...lm }; else { const a = 1 - Math.exp(-dt / 80); for (const k in lm) { const d = lm[k] - ln[k]; ln[k] += d * a; if (Math.abs(d) > (k === "b" ? .002 : .05)) q = 1; else ln[k] = lm[k]; } }
  if (!fondo.width || !fondo.height) return q;                     // aún sin tamaño: al tenerlo, mide() la vuelve a pintar
  const f = foco(), c = cg, w = f >= 0 && modo === "cada" && M[f].hay ? recta(f).w : null, claro = modo === "una" || (f >= 0 && M[f].s); c.clearRect(0, 0, GW, GH); ejes(c); c.globalAlpha = w ? .62 : 1; c.drawImage(fondo, 0, 0, GW, GH); c.globalAlpha = 1; c.lineCap = "round";
  if (modo === "cada") { if (!ln) { c.lineWidth = 1; for (const i of CON) { const r = recta(i), s = M[i].s, a = Math.max(r.x0, M[i].x - 12), b = Math.min(r.x1, M[i].x + 12); c.strokeStyle = s ? "rgba(255,60,48,.2)" : "rgba(190,190,190,.09)"; c.beginPath(); c.moveTo(gx(a), gy(r.a + M[i].b * a)); c.lineTo(gx(b), gy(r.a + M[i].b * b)); c.stroke(); } } c.setLineDash([2, 6]); c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(gx(3), gy(A0 + B0 * 3)); c.lineTo(gx(100), gy(A0 + B0 * 100)); c.stroke(); c.setLineDash([]); }
  if (w) for (const [j, v] of w) if (j !== f) { c.beginPath(); c.arc(gx(M[j].x), gy(M[j].y), 2.2 + 3.2 * v, 0, 7); c.fillStyle = claro ? `rgba(255,60,48,${.45 + .55 * v})` : `rgba(214,214,214,${.35 + .5 * v})`; c.fill(); }
  if (ln) {
    const Y = x => ln.a + ln.b * x, a = ln.xi, b = Math.min(100, ln.xi + u); c.strokeStyle = claro ? "#ff3c30" : "#d6d6d6"; c.lineWidth = claro ? 3 : 2; if (!claro) c.setLineDash([7, 6]); c.beginPath(); c.moveTo(gx(ln.x0), gy(Y(ln.x0))); c.lineTo(gx(ln.x1), gy(Y(ln.x1))); c.stroke(); c.setLineDash([]);
    if (claro && b - a > .3) { c.strokeStyle = "#fff"; c.lineWidth = 2; c.beginPath(); c.moveTo(gx(a), gy(Y(a))); c.lineTo(gx(b), gy(Y(a))); c.stroke(); c.lineWidth = 4; c.lineCap = "butt"; c.beginPath(); c.moveTo(gx(b), gy(Y(a)) + 1); c.lineTo(gx(b), gy(Y(b))); c.stroke(); const s = mas(ln.b * (b - a)), d = gx(b) > GW - 58; c.font = F1(800, 15); c.textAlign = d ? "right" : "left"; c.lineWidth = 5; c.lineJoin = "round"; c.strokeStyle = "#0b0b0b"; const tx = gx(b) + (d ? -8 : 8), ty = (gy(Y(a)) + gy(Y(b))) / 2 + (d ? 24 : 6); c.strokeText(s, tx, ty); c.fillStyle = "#fff"; c.fillText(s, tx, ty); }
  }
  if (f >= 0 && M[f].hay) { c.beginPath(); c.arc(gx(M[f].x), gy(M[f].y), 5.5, 0, 7); c.fillStyle = "#0b0b0b"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#fff"; c.stroke(); }
  return q;
}

/* ---------- lo que se lee ---------- */
function textos() { cajas = null;
  const f = foco(), m = M[f], una = Math.round(B0 * u), K = $("k"), rr = `${mas(BMIN * u)} ${t("a", "to")} ${mas(BMAX * u)}`; let k = mas(B0 * u), x, pal = false, c, p;
  if (!u) { k = "0"; x = t("puntos. Mueve la barra: ¿y si más estudiantes tuvieran internet en casa?", "points. Move the slider: what if more students had internet at home?"); }
  else if (modo === "una") x = f < 0 ? t("puntos en Saber 11, los mismos en todo el país. Es lo que responde una sola recta.", "points in the Saber 11 school test, the same all over the country. That is what one single line says.") : m.hay ? t(`puntos en ${m.n}, los mismos que en cualquier otro municipio. Una sola recta no sabe dónde queda.`, `points in ${m.n}, the same as in any other town. One single line does not know where it is.`) : "";
  else if (f < 0) { k = rr; pal = true; x = t("puntos en Saber 11, según el municipio. En gris, los datos no alcanzan. Toca uno.", "points in the Saber 11 school test, depending on the town. In gray, there is not enough data. Tap one."); }
  else if (m.hay && m.s) { const v = Math.round(m.b * u), d = v - una; k = mas(v); x = t(`puntos en ${m.n}. La recta del país ${d ? `decía ${una}: son ${Math.abs(d)} ${d > 0 ? "más" : "menos"}` : "dice lo mismo"}.`, `points in ${m.n}. The country’s line ${d ? `said ${una}: ${Math.abs(d)} ${d > 0 ? "more" : "fewer"}` : "says the same"}.`); }
  else if (m.hay) { k = t("Sin relación clara", "No clear relation"); pal = true; x = t(`en ${m.n}. Con sus vecinos la cuenta da ${mas(m.b * u)}, pero podría ser casualidad.`, `in ${m.n}. With its neighbors the estimate is ${mas(m.b * u)}, but it could be chance.`); }
  if (f >= 0 && !m.hay && u) { k = t("Sin cuenta", "No estimate"); pal = true; x = t(`En ${m.n} hay menos de 30 estudiantes con datos, muy pocos para una recta.`, `${m.n} has fewer than 30 students with data, too few for a line.`); }
  if (u && f >= 0 && m.hay && (m.s || modo === "una") && m.x + u > 100) { const c0 = Math.round(100 - m.x), p0 = Math.round((modo === "una" ? B0 : m.b) * (100 - m.x)); x += t(` Pero ya tiene ${num(100 - c0)} de cada 100: le caben ${c0} más, que serían ${p0} ${p0 === 1 ? "punto" : "puntos"}.`, ` But it already has ${num(100 - c0)} in every 100: there is room for ${c0} more, about ${p0} ${p0 === 1 ? "point" : "points"}.`); }
  if (K.textContent !== k) K.textContent = k; K.classList.toggle("pal", pal); if ($("t").textContent !== x) $("t").textContent = x;
  $("ue").textContent = u ? t(`+${u} de cada 100`, `+${u} in every 100`) : t("como hoy", "as today"); $("u").style.setProperty("--p", u / 20 * 100 + "%"); $("u").setAttribute("aria-valuetext", $("ue").textContent);
  if (modo === "una") { c = t("Una sola recta para todo el país", "One single line for the whole country"); p = t("Cada punto es un municipio. A la derecha, más internet en casa; arriba, mejor puntaje.", "Each dot is a town. Farther right, more internet at home; higher up, a better score."); }
  else if (f < 0 || !m.hay) { c = t("Una recta por municipio", "One line per town"); p = t("Cada punto es un municipio. A la derecha, más internet en casa; arriba, mejor puntaje. En blanco, la recta única.", "Each dot is a town. Farther right, more internet at home; higher up, a better score. In white, the single line."); }
  else { c = t(`La recta de ${m.n}`, `The line for ${m.n}`); p = m.s ? t(`En rojo, los ${recta(f).w.size - 1} vecinos con los que se hizo; el más cercano pesa más. En blanco, la recta del país.`, `In red, the ${recta(f).w.size - 1} neighbors used to make it; the closest weighs the most. In white, the country’s line.`) : t(`Sus ${recta(f).w.size - 1} vecinos no siguen una recta clara. En blanco, la del país.`, `Its ${recta(f).w.size - 1} neighbors do not follow a clear line. In white, the country’s.`); }
  $("con").textContent = c; $("pie").textContent = p + t(" Es relación, no causa.", " It is a relation, not a cause."); gr.setAttribute("aria-label", c + ". " + p);
  bu.setAttribute("aria-pressed", String(modo === "una")); bc.setAttribute("aria-pressed", String(modo === "cada")); botonPais();
}
const movida = () => cam.z > 1.02 || Math.abs(cam.az - BASE.az) > .02 || Math.abs(cam.el - BASE.el) > .02, botonPais = () => { bp.hidden = sel < 0 && !movida(); };

/* ---------- el reloj: solo corre mientras algo se mueve ---------- */
let raf = 0, antes = 0, viaje = null;
function cuadro(h) {
  raf = 0; const dt = clamp(h - antes, 0, 60) || 16; antes = h; let q = 0;
  if (viaje) { const v = Math.min(1, (h - viaje.t) / viaje.ms), s = 1 - (1 - v) ** 3; cam.z = mezcla(viaje.a.z, viaje.b.z, s); cam.az = mezcla(viaje.a.az, viaje.b.az, s); cam.el = mezcla(viaje.a.el, viaje.b.el, s); centra(mezcla(viaje.a.c[0], viaje.b.c[0], s), mezcla(viaje.a.c[1], viaje.b.c[1], s)); if (v < 1) q = 1; else { viaje = null; botonPais(); } }
  q = avanza(dt) | q; dibuja(); rotulos(); q = grafica(dt) | q; if (q) raf = requestAnimationFrame(cuadro); else antes = 0;
}
const anda = () => { metas(); if (!raf) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } }, vuela = (b, ms = 700) => { b = { ...cam, ...b }; if (calma) { Object.assign(cam, b); centra(...b.c); viaje = null; } else viaje = { a: { ...cam, c: cam.c.slice() }, b, t: performance.now(), ms }; anda(); };

/* ---------- jugar ---------- */
function elige(i, desde) { tocado = true; sel = i; sobre = -1; if (i >= 0) { $("b").value = M[i].n; if (desde === "busca" && cam.z > 1.02) vuela({ c: M[i].c.slice() }); } else $("b").value = ""; textos(); anda(); }
function pon(v) { u = clamp(Math.round(v), 0, 20); $("u").value = u; textos(); anda(); }
function cambia(m) { modo = m; textos(); anda(); }
const bu = boton(t("Igual para todos", "Same for all"), () => { tocado = true; cambia("una"); }, "b s"), bc = boton(t("Según el municipio", "Town by town"), () => { tocado = true; cambia("cada"); }, "b s"), bp = boton(t("Todo el país", "Whole country"), () => { elige(-1); vuela({ z: 1, az: BASE.az, el: BASE.el, c: C0.slice() }); }, "b s suelto");
const par = el("div", "par"); par.setAttribute("role", "group"); par.setAttribute("aria-label", t("Cómo se hace la cuenta", "How the estimate is made")); par.append(bu, bc); $("fila").append(par); $("zo").append(bp); 
$("lu").textContent = t("Estudiantes con internet", "Students with internet"); $("u").addEventListener("input", e => { tocado = true; pon(+e.target.value); });
$("lim").textContent = t("Icfes, Saber 11 de 2022, totales por municipio, CC BY-SA 4.0: 1.009 municipios con 30 estudiantes o más. Límites: DANE. Donde hay más internet también suele haber más ingresos; eso no se separa aquí. En gris, lo que no pasa la prueba estadística.",
  "Icfes, Saber 11 school test, 2022, totals per town, CC BY-SA 4.0: 1,009 towns with 30 students or more. Boundaries: DANE. Places with more internet also tend to have higher incomes; that is not separated here. In gray, what does not pass the statistical test.");

/* buscador */
const llano = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(), IDX = M.map((m, i) => [llano(m.n), i, llano(m.d)]), bs1 = $("b"), li = $("li"); let op = [], cu = -1;
bs1.placeholder = t("Busca tu municipio", "Find a town"); bs1.setAttribute("aria-label", bs1.placeholder); li.setAttribute("aria-label", t("Municipios", "Towns"));
function lista(v) {
  const q = llano(v.trim()); op = !q ? [] : IDX.map(([n, i, d]) => [n === q ? 0 : (" " + n + " ").includes(" " + q + " ") ? .5 : n.startsWith(q) ? 1 : n.includes(" " + q) ? 2 : n.includes(q) ? 3 : d.startsWith(q) ? 4 : 9, n.length, i]).filter(r => r[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 6).map(r => r[2]); cu = op.length ? 0 : -1;
  li.replaceChildren(...op.map((i, k) => { const o = el("li"); o.id = "o" + k; o.setAttribute("role", "option"); o.append(el("b", "", M[i].n), el("span", "", M[i].d + (!M[i].hay ? t(" · sin cuenta", " · no estimate") : M[i].s ? "" : t(" · sin relación clara", " · no clear relation"))), el("em", "", M[i].hay && M[i].s ? mas(M[i].b * 20) : "")); o.onpointerdown = e => e.preventDefault(); o.onclick = () => cierra(i); return o; }), ...(q && !op.length ? [el("li", "no", t("No aparece. San Andrés quedó fuera: no tiene vecinos por tierra.", "Not found. San Andrés is left out: it has no neighbors by land."))] : [])); li.hidden = !q; marca();
}
function marca() { $("bus").classList.toggle("abre", !li.hidden); [...li.children].forEach((o, k) => o.setAttribute("aria-selected", String(k === cu))); bs1.setAttribute("aria-expanded", String(!li.hidden)); if (cu >= 0 && !li.hidden) bs1.setAttribute("aria-activedescendant", "o" + cu); else bs1.removeAttribute("aria-activedescendant"); }
function cierra(i) { li.hidden = true; marca(); if (i !== undefined) { elige(i, "busca"); bs1.blur(); } else bs1.value = sel >= 0 ? M[sel].n : ""; }
bs1.addEventListener("input", () => lista(bs1.value)); bs1.addEventListener("focus", () => { bs1.select(); const f = () => setTimeout(() => bs1.selectionStart === bs1.selectionEnd && bs1.select()); bs1.addEventListener("click", f, { once: true }); setTimeout(() => bs1.removeEventListener("click", f), 700); }); bs1.addEventListener("blur", () => { if (!li.hidden) cierra(); else if (!bs1.value && sel >= 0) elige(-1); });
bs1.addEventListener("keydown", e => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!op.length) return; e.preventDefault(); cu = (cu + (e.key === "ArrowDown" ? 1 : op.length - 1)) % op.length; marca(); } else if (e.key === "Enter") { e.preventDefault(); if (op[cu] !== undefined && !li.hidden) cierra(op[cu]); } else if (e.key === "Escape" && !li.hidden) { e.preventDefault(); e.stopPropagation(); cierra(); } });
addEventListener("keydown", e => { if (e.key !== "Escape") return; if (sel >= 0) elige(-1); else if (parent !== window) parent.postMessage("vivo:cerrar", location.origin); });

/* tocar, girar y acercar */
const mapa = $("mapa"), dedos = new Map(); let ini = null, pm = 0, ult = null; const local = e => { const c = mapa.getBoundingClientRect(); return [e.clientX - c.left, e.clientY - c.top]; }, propio = e => !e.target.closest("button,a,input");
mapa.addEventListener("pointerdown", e => { if (!propio(e) || e.button) return; dedos.set(e.pointerId, local(e)); ini = dedos.size === 1 ? { p: local(e), az: cam.az, el: cam.el, m: false } : { ...ini, m: true }; viaje = null; try { mapa.setPointerCapture(e.pointerId); } catch (x) {} });
mapa.addEventListener("pointermove", e => {
  const p = local(e); if (!dedos.has(e.pointerId)) { if (e.pointerType !== "mouse" || e.buttons) return; ult = propio(e) ? p : null; if (!pm) pm = requestAnimationFrame(() => { pm = 0; const i = ult ? cual(...ult) : -1; if (i !== sobre) { if (i >= 0) tocado = true; sobre = i; textos(); anda(); } mapa.classList.toggle("ma", i >= 0); }); return; }
  if (dedos.size === 2) { const a = [...dedos.values()], d0 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), m0 = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; dedos.set(e.pointerId, p); const b = [...dedos.values()], d1 = Math.hypot(b[0][0] - b[1][0], b[0][1] - b[1][1]), m1 = [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2], g = suelo(...m0); acerca(d1 / (d0 || 1), ...m1); const n = suelo(...m1); centra(cam.c[0] + g[0] - n[0], cam.c[1] + g[1] - n[1]); botonPais(); anda(); return; }
  dedos.set(e.pointerId, p); if (!ini) return; const dx = p[0] - ini.p[0], dy = p[1] - ini.p[1]; if (!ini.m && Math.hypot(dx, dy) < 6) return; if (!ini.m) { ini.m = true; tocado = true; sobre = -1; mapa.classList.add("gira"); textos(); } if (dedos.size > 1) return; cam.az = ini.az + dx * .006; if (!c2) cam.el = clamp(ini.el + dy * .005, .45, 1.5); botonPais(); anda();
});
const suelta = e => { if (!dedos.delete(e.pointerId)) return; mapa.classList.remove("gira"); if (!dedos.size) { if (ini && !ini.m && e.type === "pointerup") { const i = cual(...ini.p); elige(i === sel ? -1 : i); if (e.pointerType === "mouse") sobre = -1; } ini = null; } else ini = { p: [...dedos.values()][0], az: cam.az, el: cam.el, m: true }; };
mapa.addEventListener("pointerup", suelta); mapa.addEventListener("pointercancel", suelta); mapa.addEventListener("pointerleave", () => { ult = null; if (sobre >= 0 && !dedos.size) { sobre = -1; textos(); anda(); } });
mapa.addEventListener("wheel", e => { e.preventDefault(); viaje = null; tocado = true; acerca(Math.exp(-clamp(e.deltaY, -120, 120) * .0022), ...local(e)); botonPais(); anda(); }, { passive: false });
for (const [id, k, a] of [["z1", 1.7, t("Acercar", "Zoom in")], ["z0", 1 / 1.7, t("Alejar", "Zoom out")]]) { $(id).setAttribute("aria-label", a); $(id).onclick = () => { tocado = true; const z = cam.z, c = cam.c.slice(), f = sel >= 0 && k > 1 ? M[sel].c : cam.c; cam.z = clamp(z * k, 1, 9); centra(...f); const b = { z: cam.z, c: cam.c.slice() }; cam.z = z; cam.c = c; vuela(b, 380); }; }

/* ---------- medidas ---------- */
function mide() { cajas = null;
  const c = mapa.getBoundingClientRect(), g = gr.getBoundingClientRect(), baja = innerWidth <= 820 || innerWidth <= innerHeight, q = Math.min(2, devicePixelRatio || 1); if (!c.width || !c.height) return;
  const fi = $("fila"); if (baja !== (fi.parentNode === $("mando"))) (baja ? $("mando") : document.querySelector(".dice")).append(fi);
  if (c.width !== W || c.height !== H) {
    W = c.width; H = c.height; lienzo.width = Math.round(W * q); lienzo.height = Math.round(H * q); const [ca, sa, a, b] = [Math.cos(BASE.az), Math.sin(BASE.az), Math.sin(BASE.el), Math.cos(BASE.el)]; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const m of M) { const dx = m.c[0] - C0[0], dy = m.c[1] - C0[1], X = dx * ca - dy * sa, Y = (dx * sa + dy * ca) * a; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y + sube(M.indexOf(m)) * FA * b); }
    const an = W < 620, mx = an ? 10 : 34, iz = an ? W * .16 : W * .15, ar = an ? 62 : 84, ab = an ? 10 : 22; S0 = Math.min((W - iz - mx) / (x1 - x0 + 420), (H - ar - ab) / (y1 - y0 + 360)); ox = W - mx - (x1 + 210) * S0; oy = ar + (H - ar - ab) / 2 + (y1 + y0) / 2 * S0; 
  }
  if (g.width !== GW || g.height !== GH) { GW = g.width; GH = g.height; base(); }
  RO.forEach(r => { r.an = 0; }); anda();
}
arma(); new ResizeObserver(mide).observe(mapa); new ResizeObserver(mide).observe(gr); document.fonts?.ready.then(() => { GW = 0; mide(); });
/* en teléfono, «Hablemos» va al final del panel: flotando tapaba el buscador o la gráfica */
const hablemos = () => { const a = document.querySelector(".demo-cta"), d = angosto.matches ? document.querySelector(".lado") : document.body; if (a && a.parentNode !== d) d.append(a); }; hablemos(); addEventListener("load", hablemos); angosto.addEventListener("change", hablemos);
/* al llegar: primero la promesa de la recta única, después lo que responde el mapa */
const listo = () => { document.documentElement.dataset.listo = "1"; };
if (calma) { textos(); mide(); listo(); }
else { modo = "una"; textos(); mide(); alto.fill(0); setTimeout(() => { if (!tocado) cambia("cada"); listo(); }, 1900); }
window.Internet = { D, M, recta, elige, cambia, pon, cual, px: i => pos(...M[i].c, c2 ? 0 : alto[i]), busca: n => M.findIndex(m => m.n === n), estado: () => ({ u, modo, sel, sobre, z: cam.z, az: cam.az, el: cam.el, gl: !!G, quieto: !raf, alto: sel >= 0 ? alto[sel] : null }) };
