/* Cuentas de vivo/origenes.html, sin mapa ni página, para poder comprobarlas aparte (tools/lab/v55/cuentas.mjs las compara con pyproj).
   Transversa de Mercator por la serie de Krüger, que sirve lejos del meridiano central, y distancia geodésica de Vincenty. Elipsoide GRS80. */
const R = Math.PI / 180, a = 6378137, f = 1 / 298.257222101, n = f / (2 - f), e = Math.sqrt(f * (2 - f)), A = a / (1 + n) * (1 + n ** 2 / 4 + n ** 4 / 64);
const AL = [n / 2 - 2 * n ** 2 / 3 + 5 * n ** 3 / 16 + 41 * n ** 4 / 180, 13 * n ** 2 / 48 - 3 * n ** 3 / 5 + 557 * n ** 4 / 1440, 61 * n ** 3 / 240 - 103 * n ** 4 / 140, 49561 * n ** 4 / 161280];
const BE = [n / 2 - 2 * n ** 2 / 3 + 37 * n ** 3 / 96 - n ** 4 / 360, n ** 2 / 48 + n ** 3 / 15 - 437 * n ** 4 / 1440, 17 * n ** 3 / 480 - 37 * n ** 4 / 840, 4397 * n ** 4 / 161280];
const LA = 4 + 35 / 60 + 46.3215 / 3600, LO = -(74 + 4 / 60 + 39.0285 / 3600), viejo = (k, c, d, es, en) => ({ k, c, lo: LO + d, la: LA, k0: 1, E: 1e6, N: 1e6, n: [es, en] });
/* los cinco orígenes que se usaban y el único de hoy */
export const SIS = [{ k: "nac", c: 9377, lo: -73, la: 4, k0: .9992, E: 5e6, N: 2e6, n: ["Nacional", "National"] }, viejo("oo", 3114, -6, "Oeste-Oeste", "Far West"), viejo("oe", 3115, -3, "Oeste", "West"),
  viejo("bo", 3116, 0, "Bogotá", "Bogotá"), viejo("es", 3117, 3, "Este", "East Central"), viejo("ee", 3118, 6, "Este-Este", "East")];

const crudo = (dl, la) => { const s = Math.sin(la), T = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), x = Math.atan2(T, Math.cos(dl)), y = Math.asinh(Math.sin(dl) / Math.hypot(T, Math.cos(dl))); let X = x, Y = y; AL.forEach((v, j) => { const m = 2 * (j + 1); X += v * Math.sin(m * x) * Math.cosh(m * y); Y += v * Math.cos(m * x) * Math.sinh(m * y); }); return [X, Y]; };
SIS.forEach(s => { s.m0 = crudo(0, s.la * R)[0]; });
/** de longitud y latitud a este y norte */
export const ida = (lo, la, s) => { const [X, Y] = crudo((lo - s.lo) * R, la * R); return [s.E + s.k0 * A * Y, s.N + s.k0 * A * (X - s.m0)]; };
/** de este y norte a longitud y latitud; null si con ese origen los números no dan un lugar al que valga la pena ir */
export function vuelta(E, N, s) {
  const x = (N - s.N) / (s.k0 * A) + s.m0, y = (E - s.E) / (s.k0 * A); if (!(Math.abs(y) < .95 && Math.abs(x) < 1.35)) return null;
  let X = x, Y = y; BE.forEach((v, j) => { const m = 2 * (j + 1); X -= v * Math.sin(m * x) * Math.cosh(m * y); Y -= v * Math.cos(m * x) * Math.sinh(m * y); });
  const T = Math.sin(X) / Math.hypot(Math.sinh(Y), Math.cos(X)); let la = Math.atan(T); for (let i = 0; i < 12; i++) la = Math.asin(Math.tanh(Math.asinh(T) + e * Math.atanh(e * Math.sin(la))));
  return [s.lo + Math.atan2(Math.sinh(Y), Math.cos(X)) / R, la / R];
}
/** kilómetros sobre el elipsoide */
export function km(p, q) {
  if (Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-10) return 0;
  const b = a * (1 - f), L = (q[0] - p[0]) * R, U = Math.atan((1 - f) * Math.tan(p[1] * R)), V = Math.atan((1 - f) * Math.tan(q[1] * R)), su = Math.sin(U), cu = Math.cos(U), sv = Math.sin(V), cv = Math.cos(V); let l = L, ss, cs, s, c2, cm;
  for (let i = 0; i < 80; i++) { const sl = Math.sin(l), cl = Math.cos(l); ss = Math.hypot(cv * sl, cu * sv - su * cv * cl); cs = su * sv + cu * cv * cl; s = Math.atan2(ss, cs); const sa = cu * cv * sl / ss; c2 = 1 - sa * sa; cm = c2 ? cs - 2 * su * sv / c2 : 0; const C = f / 16 * c2 * (4 + f * (4 - 3 * c2)), z = L + (1 - C) * f * sa * (s + C * ss * (cm + C * cs * (2 * cm * cm - 1))); if (Math.abs(z - l) < 1e-13) { l = z; break; } l = z; }
  const u = c2 * (a * a - b * b) / (b * b), G = 1 + u / 16384 * (4096 + u * (-768 + u * (320 - 175 * u))), B = u / 1024 * (256 + u * (-128 + u * (74 - 47 * u)));
  return b * G * (s - B * ss * (cm + B / 4 * (cs * (2 * cm * cm - 1) - B / 6 * cm * (4 * ss * ss - 3) * (4 * cm * cm - 3)))) / 1000;
}
/** cuántos m² mide en el sistema q una hectárea del sistema s, en ese punto */
export function hectarea(lo, la, s, q) { const h = 4e-4, w = z => { const u = ida(lo - h, la, z), v = ida(lo + h, la, z); return Math.hypot(u[0] - v[0], u[1] - v[1]); }; return 1e4 * (w(q) / w(s)) ** 2; }

/** «975.322,1», «975,322.1», «975322.1 m»: como venga escrito en el plano */
export function numero(t) {
  let s = String(t).replace(/[^\d.,-]/g, ""); const p = s.lastIndexOf("."), c = s.lastIndexOf(","); if (!/\d/.test(s)) return NaN;
  if (p >= 0 && c >= 0) { const d = p > c ? "." : ","; s = s.split(d === "." ? "," : ".").join("").replace(d, "."); }
  else if (p >= 0 || c >= 0) { const d = p >= 0 ? "." : ",", q = s.split(d); s = q.length > 2 || (q[1].length === 3 && q[0].replace("-", "").length < 4) ? q.join("") : q.join("."); }
  return Number(s);
}

/* ---------- qué hay ahí ---------- */
const cruza = (x, y, r) => { let d = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) d = !d; return d; };
const lejos = (x, y, r) => { let m = 9; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const ux = r[i] - r[j], uy = r[i + 1] - r[j + 1], k = Math.max(0, Math.min(1, ((x - r[j]) * ux + (y - r[j + 1]) * uy) / (ux * ux + uy * uy || 1))); m = Math.min(m, Math.hypot(x - r[j] - k * ux, y - r[j + 1] - k * uy)); } return m; };
/** {n: [es, en], co: en Colombia, mar} */
export function lugar(D, [x, y]) {
  const d = D.dep.find(z => z[1].some(r => cruza(x, y, r))); if (d) return { n: [d[0], d[0]], co: true };
  const p = D.pais.find(z => z[2].some(r => cruza(x, y, r))); if (p) return { n: [p[0], p[1]] };
  for (const z of D.dep) if (z[1].some(r => lejos(x, y, r) < .02)) return { n: [z[0], z[0]], co: true };   // en la raya de la costa, el límite simplificado se queda corto
  for (const z of D.pais) if (z[2].some(r => lejos(x, y, r) < .06)) return { n: [z[0], z[1]] };
  let oeste = false; for (const z of [...D.dep.map(q => q[1]), ...D.pais.map(q => q[2])]) for (const r of z) if (r.length > 40) for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i] < x) oeste = true;
  return { mar: true, n: !oeste ? ["Océano Pacífico", "Pacific Ocean"] : y > 8 && y < 22 && x < -60 && x > -90 ? ["Mar Caribe", "Caribbean Sea"] : ["Océano Atlántico", "Atlantic Ocean"] };
}
