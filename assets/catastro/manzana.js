// Generado por hacer_pagina.py con el motor de los videos. Manzana inventada de lotes de 8 x 17 m.
let x, W = 1080, H = 760; const RED = "#E2231A", cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (t, a, b) => cl((t - a) / (b - a));
const reb = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.6 * Math.pow(x - 1, 3) + 1.6 * Math.pow(x - 1, 2), azar = i => { const s = Math.sin(i * 127.1 + 3.7) * 43758.5453; return s - Math.floor(s); };
const con = (a, f) => { if (a <= 0) return; x.save(); x.globalAlpha = Math.min(1, a); f(); x.restore(); }, caja = (X, Y, w, h, c, r = 0) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
/* ---------- axonometría ---------- */
const cam = { a: -.6, e: .72, s: 20, x: 540, y: 800, tx: 0, ty: 0 };
const P = (X, Y, Z = 0) => { const dx = X - cam.tx, dy = Y - cam.ty, u = dx * Math.cos(cam.a) - dy * Math.sin(cam.a), v = dx * Math.sin(cam.a) + dy * Math.cos(cam.a); return [cam.x + cam.s * u, cam.y - cam.s * (v * Math.sin(cam.e) + Z * Math.cos(cam.e)), v]; };
const traza = ps => { x.beginPath(); ps.forEach((p, i) => { const q = P(...p); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); }); };
const poli = (ps, f, b, lw = 3) => { traza(ps); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } if (b) { x.strokeStyle = b; x.lineWidth = lw; x.stroke(); } };
const rec = (a, b, c, d, z = 0) => [[a, b, z], [c, b, z], [c, d, z], [a, d, z]];
const LZ = (() => { const v = [-.45, -.62, .75], m = Math.hypot(...v); return v.map(k => k / m); })(); let AMB = .30; const luz = a => { AMB = a; };
function solido(caras, ctr, base) { const d = [-Math.sin(cam.a) * Math.cos(cam.e), -Math.cos(cam.a) * Math.cos(cam.e), Math.sin(cam.e)];
  for (const f of caras) { const [a, b, c] = f, u = b.map((k, i) => k - a[i]), v = c.map((k, i) => k - a[i]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const m = Math.hypot(...n); n = n.map(k => k / m); if (n[0] * (a[0] - ctr[0]) + n[1] * (a[1] - ctr[1]) + n[2] * (a[2] - ctr[2]) < 0) n = n.map(k => -k);
    if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] <= 0) continue; const L = AMB + (1 - AMB) * Math.max(0, n[0] * LZ[0] + n[1] * LZ[1] + n[2] * LZ[2]) / .75, col = `rgb(${base.map(k => Math.round(Math.min(255, k * Math.min(1, L)))).join()})`; poli(f, col, col, 1); } }
const cubo = (a, b, c, d, h, col, z = 0) => ({ v: P((a + c) / 2, (b + d) / 2)[2], f: () => solido([rec(a, b, c, d, z + h), [[a, b, z], [c, b, z], [c, b, z + h], [a, b, z + h]], [[a, d, z], [c, d, z], [c, d, z + h], [a, d, z + h]], [[a, b, z], [a, d, z], [a, d, z + h], [a, b, z + h]], [[c, b, z], [c, d, z], [c, d, z + h], [c, b, z + h]]], [(a + c) / 2, (b + d) / 2, z + h / 2], col) });
const sombra = (a, b, c, d, h, col) => { const k = h * .62, u = k * .72, v = k; traza([[a, b, 0], [c, b, 0], [c + u, b + v, 0], [c + u, d + v, 0], [a + u, d + v, 0], [a, d, 0]]); x.closePath(); x.fillStyle = col; x.fill(); };
const casa = (a, b, c, d, h, rh, col, tej) => { const m = (a + c) / 2, o = .35, q = [(a + c) / 2, (b + d) / 2, h / 2]; return { v: P(q[0], q[1])[2], f: () => {
  solido([[[a, b, 0], [c, b, 0], [c, b, h], [m, b, h + rh], [a, b, h]], [[a, d, 0], [c, d, 0], [c, d, h], [m, d, h + rh], [a, d, h]], [[a, b, 0], [a, d, 0], [a, d, h], [a, b, h]], [[c, b, 0], [c, d, 0], [c, d, h], [c, b, h]]], q, col);
  poli([[m - .7, b, 0], [m + .7, b, 0], [m + .7, b, 2.1], [m - .7, b, 2.1]], "rgba(0,0,0,.6)"); for (const s of [-2.3, 1.3]) poli([[m + s, b, 1.1], [m + s + 1, b, 1.1], [m + s + 1, b, 2.1], [m + s, b, 2.1]], "rgba(0,0,0,.45)");
  const z0 = h - o * rh / (m - a); solido([[[a - o, b - o, z0], [m, b - o, h + rh], [m, d + o, h + rh], [a - o, d + o, z0]], [[c + o, b - o, z0], [m, b - o, h + rh], [m, d + o, h + rh], [c + o, d + o, z0]]], [m, q[1], 0], tej); } }; };

const AN = 8, FO = 17, NC = 6, SU = 2, lote = (i, j) => [i * AN, j * FO, (i + 1) * AN, (j + 1) * FO];
function manzana({ foco = 1, dy = null, z = 0, tinte = .10, cruce = 0, varas = 0, t = 0, todos = 0 }) {
  poli(rec(-9, -9, NC * AN + 9, 2 * FO + 9), "#1b1b1b"); poli(rec(-1.6, -1.6, NC * AN + 1.6, 2 * FO + 1.6), "#2c2c2c");
  for (const k of [-5.3, 2 * FO + 5.3]) for (let i = -8; i < NC * AN + 7; i += 4) poli(rec(i, k - .12, i + 2, k + .12), "#5a5a5a");
  const os = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < NC; i++) { const [a, b, c, d] = lote(i, j), yo = i === SU && j === 0, n = j * NC + i; poli(rec(a, b, c, d), yo ? `rgba(255,255,255,${.12 + .22 * foco})` : "#242424", "#6d6d6d", 2);
    const f = 7.5 + 2.6 * azar(n), h = 2.8 + (!yo && azar(n + 9) > .6 ? 2.4 : 0), y0 = j ? d - f - .8 : b + .8, g = yo ? 255 : Math.round(120 + 45 * azar(n + 4)); os.push([casa(a + .5, y0, c - .5, y0 + f, h, 1.7, [g, g, g], yo ? [225, 225, 225] : [g * .72, g * .72, g * .72]), a + .5, y0, c - .5, y0 + f, h]); }
  os.forEach(o => sombra(...o.slice(1), "rgba(0,0,0,.35)")); os.sort((p, q) => q[0].v - p[0].v).forEach(o => o[0].f());
  const [a, b, c, d] = lote(SU, 0);
  if (varas) [[a, d], [c, d], [a, b], [c, b]].forEach(([X, Y], i) => { const k = reb(seg(varas, i * .14, i * .14 + .4)); if (!k) return; const p = P(X, Y), q = P(X, Y, 7 * k); x.strokeStyle = "#fff"; x.lineWidth = 5; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(q[0], q[1]); x.stroke(); caja(q[0] - 15, q[1] - 9, 30, 12, "#fff", 5); const on = (t * .9 + i * .25) % 1; con(1 - on, () => { x.strokeStyle = "#fff"; x.lineWidth = 3; x.beginPath(); x.ellipse(p[0], p[1], 10 + on * 46, (10 + on * 46) * Math.sin(cam.e), 0, 0, 7); x.stroke(); }); });
  if (varas >= .9) poli(rec(a, b, c, d, .05), null, "#fff", 6);
  if (dy !== null) { const m = 3; poli(rec(-m, dy - m, NC * AN + m, 2 * FO + dy + m, z), `rgba(226,35,26,${tinte})`);
    for (let j = 0; j < 2; j++) for (let i = 0; i < NC; i++) { const [p, q, r, s] = lote(i, j), yo = i === SU && j === 0; poli(rec(p, q + dy, r, s + dy, z), yo ? "rgba(226,35,26,.30)" : todos ? `rgba(226,35,26,${.22 * todos})` : null, RED, 4); }
    poli(rec(a, b + dy, c, d + dy, z), null, "#ff5a50", 8); }
  if (cruce) { x.save(); traza(rec(a, b + dy, c, d, .1)); x.closePath(); x.clip(); x.globalAlpha = cruce; x.fillStyle = "#fff"; x.fillRect(0, 0, W, H); x.restore(); }
}

export function dibuja(cv, d, a) {   // d = metros corridos; a = giro
  x = cv.getContext("2d"); const an = 1080, k = cv.width / an, alto = cv.height / k; W = an; H = alto; x.setTransform(k, 0, 0, k, 0, 0); x.lineJoin = x.lineCap = "round"; x.fillStyle = "#0b0b0b"; x.fillRect(0, 0, W, H);
  const largo = alto > 800; cam.a = a; cam.e = .74; cam.s = largo ? 21 : 19; cam.tx = SU * AN + (largo ? 5 : 11); cam.ty = 15; cam.x = largo ? 540 : 640; cam.y = alto * (largo ? .50 : .56);
  manzana({ dy: d, z: 0, varas: 1, t: .35, cruce: d < FO ? .55 : 0, todos: .25, foco: .8 });
}
