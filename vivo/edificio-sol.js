// edificio-sol.js — sol, sombra y vista calculados. Sin three: solo geometría, para poder comprobarlo aparte.
// Marco: x = este, y = norte (metros desde el centro del lote), h = altura sobre el suelo del lote.
export const RAD = Math.PI / 180;
export const diaDelAnio = (m, d) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][m] + d;      // m: 0 a 11
// posición del sol (ecuaciones de la NOAA, hora de Colombia = UTC-5). dia 1..365, hora decimal -> {az, el} en grados (az desde el norte)
export function sol(lat, lon, dia, hora, ut = -5) {
  const g = 2 * Math.PI / 365 * (dia - 1 + (hora - ut - 12) / 24), c = Math.cos, s = Math.sin;
  const et = 229.18 * (.000075 + .001868 * c(g) - .032077 * s(g) - .014615 * c(2 * g) - .040849 * s(2 * g));
  const dec = .006918 - .399912 * c(g) + .070257 * s(g) - .006758 * c(2 * g) + .000907 * s(2 * g) - .002697 * c(3 * g) + .00148 * s(3 * g);
  const ha = ((hora * 60 + et + 4 * lon - 60 * ut) / 4 - 180) * RAD, f = lat * RAD;
  const sel = s(f) * s(dec) + c(f) * c(dec) * c(ha), el = Math.asin(Math.max(-1, Math.min(1, sel)));
  const E = -c(dec) * s(ha), Nn = s(dec) * c(f) - c(dec) * s(f) * c(ha);
  return { az: (Math.atan2(E, Nn) / RAD + 360) % 360, el: el / RAD };
}
export const dirSol = p => [Math.sin(p.az * RAD) * Math.cos(p.el * RAD), Math.cos(p.az * RAD) * Math.cos(p.el * RAD), Math.sin(p.el * RAD)];

// muros de la ciudad: un segmento por arista, con la altura a la que termina
export function Muros() {
  const A = [];
  return { A, muro(x1, y1, x2, y2, top, id) { A.push(x1, y1, x2, y2, top, id); }, cerrar() { this.F = new Float32Array(A); this.n = A.length / 6; return this; } };
}
export const PASO = .5, NB = 720, TAPA = 3;      // TAPA: un edificio cuenta como que tapa si sube más de 3° sobre la altura de los ojos
// horizonte de edificios desde un punto: por cada medio grado, el ángulo del obstáculo más alto y el primer muro que tapa la vista
export function horizonte(M, x, y, h, azC = 0, abre = 180, vista = false) {
  const H = new Float32Array(NB), Q = vista ? new Float32Array(NB).fill(1e9) : null, I = vista ? new Int32Array(NB).fill(-1) : null, F = M.F, k = 1 / Math.tan(1.2 * RAD);
  for (let i = 0; i < F.length; i += 6) {
    const dz = F[i + 4] - h; if (dz <= 0) continue;
    const ax = F[i] - x, ay = F[i + 1] - y, bx = F[i + 2] - x, by = F[i + 3] - y, ex = bx - ax, ey = by - ay, L2 = ex * ex + ey * ey || 1e-9;
    const t = Math.max(0, Math.min(1, -(ax * ex + ay * ey) / L2)), dm = Math.hypot(ax + ex * t, ay + ey * t);
    if (dm > dz * k || dm < .3) continue;
    let a0 = Math.atan2(ax, ay) / RAD, a1 = Math.atan2(bx, by) / RAD, da = ((a1 - a0 + 540) % 360) - 180; if (da < 0) { a0 = a1; da = -da; }
    const cr = ex * ay - ey * ax;                                          // distancia del rayo az: d = cruz(a, e) / cruz(dir, e)
    for (let b = Math.ceil((a0 - 1e-6) / PASO); b * PASO <= a0 + da + 1e-6; b++) {
      const az = b * PASO; if (abre < 180 && Math.abs(((az - azC + 540) % 360) - 180) > abre) continue;
      const sx = Math.sin(az * RAD), sy = Math.cos(az * RAD), den = ex * sy - ey * sx; if (Math.abs(den) < 1e-9) continue;
      const d = cr / den; if (d < .3) continue;
      const j = ((b % NB) + NB) % NB, e = Math.atan2(dz, d) / RAD; if (e > H[j]) H[j] = e;
      if (vista && e > TAPA && d < Q[j]) { Q[j] = d; I[j] = F[i + 5]; }
    }
  }
  return { H, Q, I };
}
// horizonte del terreno (cerros) desde una altura h: z(x, y) es el terreno, perfil[360] lo que queda más allá de la malla
export function horizonteCerros(z, h, perfil, R = 13500) {
  const H = new Float32Array(NB), D = new Float32Array(NB);
  for (let j = 0; j < NB; j++) {
    const a = j * PASO * RAD, sx = Math.sin(a), sy = Math.cos(a); let m = perfil[Math.round(j * PASO) % 360], md = 20000;
    for (let d = 700; d < R; d *= 1.02) { const e = Math.atan2(z(sx * d, sy * d) - h - d * d * .87 / 12742000, d) / RAD; if (e > m) { m = e; md = d; } }
    H[j] = Math.max(0, m); D[j] = md;
  }
  return { H, D };
}
const enPol = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// ¿le da el sol a un punto de la ventana? p = {s, t, y: altura sobre el piso, fuera: +1|-1, s0, s1}; losa = contorno de la losa de arriba (coordenadas de la torre)
// dl = dirección del sol en la torre (s, t, arriba)
export function libreDeLaTorre(p, dl, losa, alto, tBalcon) {
  const tt = dl[1] * p.fuera; if (tt <= .01) return false;                    // el sol está detrás de la fachada
  if (dl[2] > 1e-4 && losa) { const k = (alto - p.y) / dl[2]; if (enPol(p.s + dl[0] * k, p.t + dl[1] * k, losa)) return false; }     // balcón de arriba
  for (const sb of [p.s0, p.s1]) {                                             // divisiones laterales del balcón
    if (sb == null || Math.abs(dl[0]) < 1e-6) continue; const k = (sb - p.s) / dl[0]; if (k <= 0) continue;
    if (p.y + dl[2] * k < alto && (p.t + dl[1] * k) * p.fuera < tBalcon) return false;
  }
  return true;
}
