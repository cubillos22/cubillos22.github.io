/* ¿De qué está hecho tu barrio? Cada punto son 250 m² de una sola clase de suelo. Lo escribe tools/barrio/pagina.py: no editar aquí. */
(async () => {
  const $ = s => document.getElementById(s);
  const html = document.documentElement, EN = () => html.dataset.lang === 'en', T = (a, b) => EN() ? b : a, lee1 = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const datos = $('dos').dataset, calma = lee1('motion') === '0' || (lee1('motion') !== '1' && matchMedia('(prefers-reduced-motion:reduce)').matches); let alCambiar = () => {};
  function idioma(l, guarda) {
    l = l === 'en' ? 'en' : 'es'; html.lang = html.dataset.lang = l;
    document.querySelectorAll('[data-label-en]').forEach(e => { if (!e.dataset.labelEs) e.dataset.labelEs = e.getAttribute('aria-label'); e.setAttribute('aria-label', l === 'en' ? e.dataset.labelEn : e.dataset.labelEs); });
    document.querySelectorAll('[data-casa]').forEach(e => { e.href = (l === 'en' ? './?lang=en' : './') + e.dataset.casa; }); document.querySelectorAll('[data-otra]').forEach(e => { e.href = e.dataset.otra + (l === 'en' ? '?lang=en' : ''); });
    document.title = T('¿De qué está hecho tu barrio?', 'What is your neighbourhood made of?') + ' · Miguel Cubillos';
    if (guarda) { try { localStorage.setItem('lang', l); } catch (e) {} const u = new URL(location.href); l === 'en' ? u.searchParams.set('lang', 'en') : u.searchParams.delete('lang'); history.replaceState(null, '', u); }
    alCambiar();
  }
  idioma(new URLSearchParams(location.search).get('lang') || lee1('lang') || ((navigator.language || 'es').slice(0, 2) === 'es' ? 'es' : 'en')); document.querySelector('.len').onclick = () => idioma(EN() ? 'es' : 'en', true);
  const CL = [
    { n: ['Parques y zonas verdes', 'Parks and green areas'], c: [74, 166, 96] }, { n: ['Agua y humedales', 'Water and wetlands'], c: [84, 152, 232] }, { n: ['Edificios y casas', 'Buildings and houses'], c: [222, 222, 222] },
    { n: ['Patios, lotes, parqueaderos', 'Yards, lots, car parks'], c: [112, 112, 112] }, { n: ['Sin clasificar', 'Unclassified'], c: [165, 140, 165] }, { n: ['Calzada: carros, buses, motos', 'Roadway: cars, buses, motorbikes'], c: [255, 60, 48] },
    { n: ['Andenes y vías peatonales', 'Pavements, pedestrian streets'], c: [255, 255, 255] }, { n: ['Separadores', 'Medians'], c: [120, 160, 112] }, { n: ['Ciclorrutas', 'Bike lanes'], c: [255, 190, 40] }];
  const CORTO = [['Verde', 'Green'], ['Agua', 'Water'], ['Edificios', 'Buildings'], ['Patios y lotes', 'Yards and lots'], ['Sin clasificar', 'Unclassified'], ['Calzada', 'Roadway'], ['Andenes', 'Pavements'], ['Separadores', 'Medians'], ['Ciclorrutas', 'Bike lanes']], di = p => p[EN() ? 1 : 0];
  const rgb = c => `rgb(${c.join()})`, U32 = CL.map(k => (255 << 24 | k.c[2] << 16 | k.c[1] << 8 | k.c[0]) >>> 0);
  const MOLDE = CL.map(k => (255 << 24 | k.c[2] * .26 << 16 | k.c[1] * .26 << 8 | k.c[0] * .26) >>> 0), ORDEN = [2, 0, 3, 1, 4, 5, 6, 7, 8], CALLE = [5, 6, 7, 8], NC = 9;
  const sum = a => a.reduce((x, y) => x + y, 0), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const pct = (v, d = 1) => v.toLocaleString(EN() ? 'en-GB' : 'es-CO', { minimumFractionDigits: d, maximumFractionDigits: d }), por = (v, d) => pct(v, d) + (EN() ? '%' : ' %');
  const plano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  let M, P;
  try {
    const [a, b] = await Promise.all([fetch(datos.barrios), fetch(datos.puntos)]);
    if (!a.ok || !b.ok) throw new Error('red');
    M = await a.json(); P = new Uint8Array(await b.arrayBuffer());
  } catch (e) { $('cargando').textContent = T('No se pudo cargar el mapa. Recarga la página.', 'The map could not load. Reload the page.'); return; }
  // ---- puntos: x, y en celdas de 10 m
  const total = M.b.reduce((s, b) => s + sum(b[6]), 0), X = new Uint16Array(total), Y = new Uint16Array(total), K = new Uint8Array(total), INI = new Uint32Array(M.b.length + 1);
  { let q = 0, i = 0;
    M.b.forEach((b, bi) => { INI[bi] = i; const w = b[4];
      for (let k = 0; k < NC; k++) { let v = 0; for (let n = b[6][k]; n--;) { let z = 0, s = 0, d; do { d = P[q++]; z |= (d & 127) << s; s += 7; } while (d > 127); v += z; X[i] = b[2] + v % w; Y[i] = b[3] + (v / w | 0); K[i++] = k; } } });
    INI[M.b.length] = i; }
  const deg = r => { const o = []; let x = 0, y = 0; for (let i = 0; i < r.length; i += 2) { x += r[i]; y += r[i + 1]; o.push([x / 5, y / 5]); } return o; }; // unidades de 2 m -> celdas de 10 m
  M.loc.forEach(l => l.p = l.r.map(deg)); const PERI = M.peri.map(deg); M.b.forEach(b => b.p = b[8].map(deg));
  const azar = (() => { const t = new Float32Array(8192); let s = 7; for (let i = 0; i < 8192; i++) { s = (s * 16807) % 2147483647; t[i] = s / 2147483647; } return t; })();
  // ---- estado
  const lienzo = $('c'), cx = lienzo.getContext('2d'); let sel = { t: 'c' }, PX, PY, PK, DE, V, img, pix, W, H, BAR, CI, CC, BI, FONDO, TRAZO, FINA = false, lleno = 1;
  const NB = 1024, EB = new Int32Array(NC), PB = new Uint8Array(NB), prog = new Float32Array(NC), meta = new Float32Array(NC), espera = new Float32Array(NC); let rafa = 0, ultimo = 0, anima = !calma;
  const area = s => s.t === 'c' ? M.ciudad : s.t === 'l' ? M.loc[s.i].a : M.b[s.i][7];
  const nombre = s => s.t === 'c' ? 'Bogotá' : s.t === 'l' ? M.loc[s.i].n : M.b[s.i][0];
  const anillos = s => s.t === 'c' ? PERI : s.t === 'l' ? M.loc[s.i].p : M.b[s.i].p;
  const VEC = new Map(), vecinos = l => { if (!VEC.has(l)) { const P = M.loc[l].p, a = P.flat(), x0 = Math.min(...a.map(v => v[0])), x1 = Math.max(...a.map(v => v[0])), y0 = Math.min(...a.map(v => v[1])), y1 = Math.max(...a.map(v => v[1])), R = []; M.b.forEach((b, i) => { if (b[1] === l || b[2] > x1 || b[2] + b[4] < x0 || b[3] > y1 || b[3] + b[5] < y0) return; let n = 0, d = 0; for (let q = INI[i], s = Math.max(1, (INI[i + 1] - q) / 60 | 0); q < INI[i + 1]; q += s) { n++; if (dentro(P, X[q] + .5, Y[q] + .5)) d++; } if (d / n > .03) R.push(i); }); VEC.set(l, R); } return VEC.get(l); };
  function medida() {
    const d = Math.min(devicePixelRatio || 1, 2), r = lienzo.getBoundingClientRect(); W = lienzo.width = Math.round(r.width * d); H = lienzo.height = Math.round(r.height * d); img = cx.createImageData(W, H); pix = new Uint32Array(img.data.buffer);
    const bw = Math.round(clamp(W * .085, 26 * d, 64 * d)), m = Math.round(14 * d); BAR = { x: W - m - bw, w: bw, y0: m, y1: H - m };
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; let L = []; if (sel.t === 'b') L = [sel.i]; else M.b.forEach((b, i) => { if (sel.t === 'c' || b[1] === sel.i) L.push(i); });
    for (const i of L) { const b = M.b[i]; x0 = Math.min(x0, b[2]); x1 = Math.max(x1, b[2] + b[4]); y0 = Math.min(y0, b[3]); y1 = Math.max(y1, b[3] + b[5]); }
    const aw = BAR.x - 3 * m, ah = H - 2 * m, e = Math.min(aw / (x1 - x0), ah / (y1 - y0)); V = { e, x: m + (aw - (x1 - x0) * e) / 2 - x0 * e, y: m + (ah - (y1 - y0) * e) / 2 - y0 * e };
    let DENTRO = null; if (sel.t === 'l') { L.push(...vecinos(sel.i)); const o = document.createElement('canvas'); o.width = W; o.height = H; const x = o.getContext('2d', { willReadFrequently: true }); x.beginPath(); for (const a of M.loc[sel.i].p) { a.forEach(([q, w], i) => x[i ? 'lineTo' : 'moveTo'](V.x + q * V.e, V.y + w * V.e)); x.closePath(); } x.fill('evenodd'); const d = x.getImageData(0, 0, W, H).data; DENTRO = new Uint8Array(W * H); for (let z = 0; z < DENTRO.length; z++) DENTRO[z] = d[z * 4 + 3] > 100 ? 1 : 0; }
    // mapa: cuántos puntos de cada clase caen en cada píxel (todos, sin muestrear)
    const lado = Math.max(1, Math.ceil(Math.sqrt(2.5) * e)), cnt = new Uint8Array(NC * W * H), hay = new Uint8Array(W * H); lleno = lado * lado / (2.5 * e * e); let n = 0, m2 = 0; const fina = sel.t !== 'c' && L.every(i => !M.b[i][9] || CASA.has(i));
    const pon = (px, py, l, k) => { for (let b = Math.max(0, py), b1 = Math.min(H, py + l); b < b1; b++) for (let a = Math.max(0, px), a1 = Math.min(W, px + l); a < a1; a++) { const z = b * W + a; if (DENTRO && !DENTRO[z]) continue; if (cnt[z * NC + k] < 255) cnt[z * NC + k]++; if (!hay[z]) { hay[z] = 1; m2++; } } };
    if (fina) { const u = e / 5, l = Math.max(1, Math.ceil(u)); lleno = Math.max(1, .8 / (u * u)); for (const i of L) { if (!M.b[i][9]) { for (let q = INI[i]; q < INI[i + 1]; q++) pon(V.x + X[q] * e | 0, V.y + Y[q] * e | 0, lado, K[q]); continue; } const { w, h, d } = CASA.get(i), x = V.x + M.b[i][9][3] * u, y = V.y + M.b[i][9][4] * u; for (let r = 0, z = 0; r < h; r++) for (let q = 0; q < w; q++, z++) if (d[z] < NC) pon(x + q * u | 0, y + r * u | 0, l, d[z]); } for (const i of L) n += INI[i + 1] - INI[i]; }
    else for (const i of L) for (let q = INI[i]; q < INI[i + 1]; q++) { n++; const px = V.x + (X[q] + azar[q & 8191]) * e - lado / 2 + .5 | 0, py = V.y + (Y[q] + azar[(q * 7 + 13) & 8191]) * e - lado / 2 + .5 | 0, k = K[q];
      pon(px, py, lado, k); }
    const turnoDe = z => Math.max(1, Math.min(NB - 1, (.72 * (1 - clamp((z % W - m) / aw, 0, 1)) + .28 * azar[(z * 31 + 5) & 8191]) * NB | 0)), tz = new Uint16Array(W * H); BI = new Uint32Array(NB + 1); for (let z = 0; z < W * H; z++) if (hay[z]) BI[(tz[z] = turnoDe(z)) + 1]++; for (let b = 0; b < NB; b++) BI[b + 1] += BI[b];
    const pos = BI.slice(); CI = new Uint32Array(m2); CC = new Uint8Array(m2 * NC); for (let z = 0; z < W * H; z++) if (hay[z]) { const j = pos[tz[z]]++; CI[j] = z; for (let k = 0; k < NC; k++) CC[j * NC + k] = cnt[z * NC + k]; } let j = 0; FONDO = new Uint32Array(W * H).fill(0xff000000); EB.fill(-1);
    FINA = fina; TRAZO = document.createElement('canvas'); TRAZO.width = W; TRAZO.height = H; { const t = TRAZO.getContext('2d'); t.lineJoin = 'round'; t.strokeStyle = sel.t === 'c' ? 'rgba(255,255,255,.34)' : 'rgba(255,255,255,.75)'; const via = A => { const p = new Path2D(); for (const a of A) { a.forEach(([x, y], i) => p[i ? 'lineTo' : 'moveTo'](V.x + x * V.e, V.y + y * V.e)); p.closePath(); } return p; }, a = via(PERI), b = sel.t === 'c' ? null : via(anillos(sel)), g = Math.max(1, W / 900); t.lineWidth = b ? g * 2 : g; // el contorno se recorta al suelo urbano
      if (b) { t.save(); t.clip(b, 'evenodd'); t.stroke(a); t.restore(); t.save(); t.clip(a, 'evenodd'); t.stroke(b); t.restore(); } else t.stroke(a); t.lineWidth = 1; t.strokeStyle = '#8a8a8a'; t.strokeRect(BAR.x - 2, BAR.y0 - 2, BAR.w + 4, BAR.y1 - BAR.y0 + 4); }
    // vuelo: una muestra de esos puntos
    const paso = Math.max(1, Math.ceil(n / 90000)), t = Math.ceil(n / paso) + 1; PX = new Float32Array(t); PY = new Float32Array(t); PK = new Uint8Array(t); DE = new Float32Array(t); let c = 0; j = 0;
    for (const i of L) for (let q = INI[i]; q < INI[i + 1]; q++) if (c++ % paso === 0) { PX[j] = V.x + (X[q] + azar[q & 8191]) * e; PY[j] = V.y + (Y[q] + azar[(q * 7 + 13) & 8191]) * e; if (DENTRO && !DENTRO[(PY[j] | 0) * W + (PX[j] | 0)]) continue; PK[j] = K[q]; DE[j++] = .72 * (1 - clamp((PX[j - 1] - m) / aw, 0, 1)) + .28 * azar[(q * 31 + 5) & 8191]; }
    PK = PK.subarray(0, j);
  }
  function punto(x, y, s, c) { const a = Math.max(0, x | 0), b = Math.max(0, y | 0), a1 = Math.min(W, (x | 0) + s), b1 = Math.min(H, (y | 0) + s); for (let q = b; q < b1; q++) { const f = q * W; for (let p = a; p < a1; p++) pix[f + p] = c; } }
  function pinta() {
    const A = area(sel), T = sum(A), F = .45, alt = BAR.y1 - BAR.y0, fr = new Float32Array(NC), base = new Float32Array(NC), cu = new Float64Array(NC), to = new Float64Array(NC), vuelo = [];
    const e = new Float32Array(NC); for (let k = 0; k < NC; k++) e[k] = prog[k] * (1 + F);
    PB.fill(0); for (let k = 0; k < NC; k++) { const b = Math.min(NB, Math.floor(e[k] * NB)); if (EB[k] < 0) PB.fill(1); else for (let q = Math.min(EB[k], b); q < Math.max(EB[k], b); q++) PB[q] = 1; EB[k] = b; }
    for (let q = 0; q < NB; q++) if (PB[q]) for (let i = BI[q], z = i * NC; i < BI[q + 1]; i++, z += NC) { let r = 0, g = 0, b = 0, w = 0, n = 0, todo = 0; const tapa = !FINA && CC[z + 2] && q >= EB[2];
      for (let k = 0; k < NC; k++) { const c = CC[z + k]; todo += c; if (c && q >= EB[k]) { const v = c * c, u = tapa && k > 4 ? v * .55 : v, t = CL[k].c; r += u * t[0]; g += u * t[1]; b += u * t[2]; w += v; n += c; } }
      if (n) { const l = Math.min(1, Math.pow(Math.min(1, n / (FINA ? todo : lleno)), .55) * (FINA || tapa ? 1 : 1.7)) / w; FONDO[CI[i]] = 0xff000000 | b * l << 16 | g * l << 8 | r * l; } else FONDO[CI[i]] = 0xff000000; }
    pix.set(FONDO);
    for (let i = 0; i < PK.length; i++) { const k = PK[i]; to[k]++; const u = (e[k] - DE[i]) / F; if (u >= 1) cu[k]++; else if (u > 0) vuelo.push(i, u); }
    let y = BAR.y1; for (const k of ORDEN) { fr[k] = to[k] ? cu[k] / to[k] : prog[k]; const a = A[k] / T * alt, h = fr[k] * a; base[k] = y - h; for (let q = Math.max(0, Math.round(y - a)); q < Math.round(y); q++) pix.fill(q >= Math.round(y - h) ? U32[k] : MOLDE[k], q * W + BAR.x, q * W + BAR.x + BAR.w); y -= a; }
    const s = Math.max(2, Math.round(W / (sel.t === 'b' ? 200 : 420)));
    for (let i = 0; i < vuelo.length; i += 2) { const j = vuelo[i], k = PK[j], t = Math.pow(vuelo[i + 1], 1.8), q = 1 - t, bx = BAR.x + azar[j & 8191] * (BAR.w - s), mx = PX[j] + (bx - PX[j]) * .45, my = PY[j] + (base[k] - PY[j]) * .12; punto(q * q * PX[j] + 2 * q * t * mx + t * t * bx, q * q * PY[j] + 2 * q * t * my + t * t * base[k], s, U32[k]); }
    cx.putImageData(img, 0, 0); cx.drawImage(TRAZO, 0, 0);
  }
  function cuadro(t) { const dt = Math.min(.1, (t - ultimo) / 1000 || .016); ultimo = t; let sigue = false;
    for (let k = 0; k < NC; k++) { if (prog[k] === meta[k]) continue; sigue = true; if (espera[k] > 0) { espera[k] -= dt; continue; } prog[k] = anima ? (meta[k] > prog[k] ? Math.min(meta[k], prog[k] + dt / 1.7) : Math.max(meta[k], prog[k] - dt / 1.1)) : meta[k]; }
    pinta(); if (sigue) rafa = requestAnimationFrame(cuadro); else rafa = 0; }
  const anda = () => { if (!rafa) { ultimo = performance.now(); rafa = requestAnimationFrame(cuadro); } };
  // ---- plano real a 2 m por píxel: un paquete por grupo de barrios, solo al elegir
  const CASA = new Map(), PAQ = new Map(); let turno = 0;
  const paquete = p => { if (!PAQ.has(p)) PAQ.set(p, fetch(datos.casas + String(p).padStart(2, '0') + '.bin?v=' + datos.vc).then(r => { if (!r.ok) throw new Error('red'); return r.arrayBuffer(); }).catch(e => { PAQ.delete(p); throw e; })); return PAQ.get(p); };
  async function abre(i) { if (CASA.has(i)) return; const [p, a, n] = M.b[i][9], g = await createImageBitmap(new Blob([new Uint8Array(await paquete(p), a, n)], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = g.width; c.height = g.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(g, 0, 0); g.close(); const q = x.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(q.length / 4); for (let z = 0; z < d.length; z++) d[z] = q[z * 4] + 8 >> 4; CASA.set(i, { w: c.width, h: c.height, d }); }
  async function detalle() { const t = ++turno, s = sel; if (s.t === 'c') return; const L = []; M.b.forEach((b, i) => { if (b[9] && (s.t === 'b' ? i === s.i : b[1] === s.i || vecinos(s.i).includes(i))) L.push(i); }); if (L.every(i => CASA.has(i))) return;
    try { await Promise.all(L.map(abre)); } catch (e) { return; } if (t !== turno) return; medida(); pinta(); if (CASA.size > 260) for (const k of [...CASA.keys()]) { if (!L.includes(k)) CASA.delete(k); } }
  // ---- panel
  const lista = $('clases'); ORDEN.forEach(k => { const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.innerHTML = '<i></i><span></span><b></b><small></small>'; b.children[0].style.background = rgb(CL[k].c); b.onclick = () => { meta[k] = meta[k] ? 0 : 1; espera[k] = 0; panel(); anda(); }; li.append(b); lista.append(li); });
  function frase() { const A = area(sel), S = sum(A), c = sum(CALLE.map(k => A[k])) / S * 100, cc = sum(CALLE.map(k => M.ciudad[k])) / sum(M.ciudad) * 100, d = Math.round(c) - Math.round(cc), r = A[8] ? Math.round(A[5] / A[8]) : 0;
    const bici = A[8] < 50 ? T('No tiene ciclorruta dibujada en los datos oficiales.', 'The official data shows no bike lanes here.') : T(`Por cada metro cuadrado de ciclorruta hay ${pct(r, 0)} de calzada.`, `For every square metre of bike lane there are ${pct(r, 0)} of roadway.`), p = Math.abs(d);
    return (sel.t === 'c' ? T(`La calle ocupa el ${por(c, 0)} de la ciudad. `, `Streets take up ${por(c, 0)} of the city. `) : T(`La calle ocupa el ${por(c, 0)}${d ? `, ${p} ${p === 1 ? 'punto' : 'puntos'} ${d > 0 ? 'más' : 'menos'} que en Bogotá` : ', igual que en Bogotá'}. `, `Streets take up ${por(c, 0)}${d ? `, ${p} ${p === 1 ? 'point' : 'points'} ${d > 0 ? 'more' : 'less'} than Bogotá` : ', the same as Bogotá'}. `)) + bici; }
  function panel() { const A = area(sel), S = sum(A), TC = sum(M.ciudad); $('nombre').textContent = nombre(sel) + (sel.t !== 'b' ? '' : ', ' + (M.loc[M.b[sel.i][1]].n === nombre(sel) ? T('el barrio', 'the neighbourhood') : M.loc[M.b[sel.i][1]].n)); $('dato').textContent = `${pct(S / 1e4, S < 1e6 ? 1 : 0)} ${T('hectáreas de suelo urbano', 'hectares of urban land')}. ` + frase();
    for (const b of lista.querySelectorAll('button')) { const k = +b.dataset.k, v = A[k] / S * 100, c = M.ciudad[k] / TC * 100, d = Math.round(v * 10) / 10 - Math.round(c * 10) / 10; b.children[1].textContent = di(CL[k].n); b.children[2].textContent = por(v); b.children[3].textContent = sel.t === 'c' ? `${pct(A[k] / 1e6, 1)} km²` : Math.abs(d) < .05 ? T('igual', 'same') : `${pct(Math.abs(d))} ${T('puntos', 'points')} ${d > 0 ? T('más', 'more') : T('menos', 'less')}`; b.classList.toggle('en', !!meta[k]); b.setAttribute('aria-pressed', meta[k] ? 'true' : 'false'); }
    const todas = meta.every(v => v === 1); $('desarmar').textContent = todas ? T('Volver a armar', 'Put it back') : T('Desarmar', 'Take it apart'); $('nota').textContent = sel.t === 'c' ? T('Toca una clase para sacarla del mapa. La diferencia aparece al elegir un barrio o una localidad.', 'Tap a class to take it off the map. The difference appears when you choose a neighbourhood or a district.') : T('Al lado de cada cifra va la diferencia con toda Bogotá. Toca una clase para sacarla del mapa.', 'Next to each figure is the difference from Bogotá as a whole. Tap a class to take it off the map.');
    document.querySelectorAll('.pru [data-b]').forEach(b => { if (b.dataset.b) b.setAttribute('aria-pressed', b.dataset.b === clave(sel)); }); $('todo').setAttribute('aria-pressed', sel.t === 'c'); $('loc').value = sel.t === 'l' ? sel.i : sel.t === 'b' ? M.b[sel.i][1] : ''; lienzo.setAttribute('aria-label', `${T('Mapa de', 'Map of')} ${nombre(sel)}: ` + ORDEN.map(k => `${di(CL[k].n)} ${por(A[k] / S * 100)}`).join(', ')); }
  const slug = s => plano(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const clave = s => s.t === 'c' ? '' : s.t === 'l' ? 'localidad-' + slug(M.loc[s.i].n) : slug(M.b[s.i][0]) + '.' + slug(M.loc[M.b[s.i][1]].n);
  function elige(s, guarda = true) { sel = s; prog.fill(0); meta.fill(0); espera.fill(0); medida(); panel(); comparar(); if (guarda) history.replaceState(null, '', clave(s) ? '#' + clave(s) : location.pathname + location.search); $('q').value = s.t === 'b' ? M.b[s.i][0] : ''; $('toque').hidden = true; pinta(); detalle(); }
  $('desarmar').onclick = () => { const arma = meta.every(v => v === 1); let e = 0; for (const k of arma ? [...ORDEN].reverse() : ORDEN) { if (meta[k] !== (arma ? 0 : 1)) { espera[k] = anima ? e : 0; e += arma ? .12 : .75; } meta[k] = arma ? 0 : 1; } panel(); anda(); };
  const mov = () => { $('mov').setAttribute('aria-pressed', anima); $('mov').textContent = anima ? T('Animación: sí', 'Animation: on') : T('Animación: no', 'Animation: off'); }; $('mov').onclick = () => { anima = !anima; mov(); }; mov();
  $('enlace').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(location.href); } catch (e) { ok = false; } $('enlace').textContent = ok ? T('Enlace copiado', 'Link copied') : T('Cópialo de la barra', 'Copy it from the bar'); setTimeout(() => $('enlace').textContent = T('Copiar enlace', 'Copy link'), 2200); };
  // ---- buscar
  M.loc.map((l, i) => [l.n, i]).sort((a, b) => a[0].localeCompare(b[0], 'es')).forEach(([n, i]) => { const o = document.createElement('option'); o.value = i; o.textContent = n; $('loc').append(o); });
  $('loc').onchange = e => elige(e.target.value === '' ? { t: 'c' } : { t: 'l', i: +e.target.value }); $('todo').onclick = () => elige({ t: 'c' });
  const BN = M.b.map((b, i) => ({ i, n: b[0], p: plano(b[0]), l: b[1] >= 0 ? M.loc[b[1]].n : '' })).filter(b => b.n); const LN = M.loc.map((l, i) => ({ loc: 1, i, n: l.n, p: plano(l.n) })); let act = -1, res = [];
  function sugiere() { const q = plano($('q').value.split(',')[0].trim()), u = $('sug'); act = -1; u.textContent = ''; res = q.length < 2 ? [] : [...LN.filter(b => b.p.startsWith(q)), ...BN.filter(b => b.p.includes(q)).sort((a, b) => (b.p.startsWith(q) - a.p.startsWith(q)) || a.p.length - b.p.length || a.n.localeCompare(b.n))].slice(0, 9);
    res.forEach((b, j) => { const li = document.createElement('li'), s = document.createElement('span'); li.id = 's' + j; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', 'false'); li.append(b.n); s.textContent = b.loc ? T('Localidad completa', 'Whole district') : b.l; li.append(s); li.onmousedown = e => e.preventDefault(); li.onclick = () => toma(j); u.append(li); });
    if (q.length > 1 && !res.length) { const li = document.createElement('li'); li.textContent = T('No está con ese nombre. Tócalo en el mapa.', 'No match for that name. Tap it on the map.'); u.append(li); } u.hidden = q.length < 2; $('q').setAttribute('aria-expanded', !u.hidden); }
  function cierra() { $('sug').hidden = true; $('q').setAttribute('aria-expanded', 'false'); $('q').removeAttribute('aria-activedescendant'); }
  function toma(j) { cierra(); elige({ t: res[j].loc ? 'l' : 'b', i: res[j].i }); $('q').blur(); }
  $('q').oninput = sugiere; $('q').onfocus = e => { const i = e.target; i.select(); const f = () => setTimeout(() => i.selectionStart === i.selectionEnd && i.select()); i.addEventListener("click", f, { once: true }); setTimeout(() => i.removeEventListener("click", f), 700); }; $('q').onblur = cierra; $('buscar').onsubmit = e => { e.preventDefault(); if (res.length) toma(Math.max(0, act)); };
  $('q').onkeydown = e => { if (e.key === 'Escape') return cierra(); if (!/^Arrow(Up|Down)$/.test(e.key) || !res.length) return; e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : res.length - 1 + (act < 0))) % res.length; [...$('sug').children].forEach((l, j) => l.setAttribute('aria-selected', j === act)); $('q').setAttribute('aria-activedescendant', 's' + act); $('sug').children[act].scrollIntoView({ block: 'nearest' }); };
  // ---- tocar el mapa
  const dentro = (p, x, y) => { let c = false; for (const a of p) for (let i = 0, j = a.length - 1; i < a.length; j = i++) if ((a[i][1] > y) !== (a[j][1] > y) && x < (a[j][0] - a[i][0]) * (y - a[i][1]) / (a[j][1] - a[i][1]) + a[i][0]) c = !c; return c; };
  const cual = e => { const r = lienzo.getBoundingClientRect(), d = W / r.width, x = ((e.clientX - r.left) * d - V.x) / V.e, y = ((e.clientY - r.top) * d - V.y) / V.e; return M.b.findIndex(b => b[0] && x >= b[2] - 1 && y >= b[3] - 1 && x <= b[2] + b[4] + 1 && y <= b[3] + b[5] + 1 && dentro(b.p, x, y)); };
  lienzo.onclick = e => { const i = cual(e); if (i >= 0 && !(sel.t === 'b' && sel.i === i)) elige({ t: 'b', i }); };
  lienzo.onpointermove = e => { if (e.pointerType !== 'mouse') return; const i = cual(e), t = $('toque'); t.hidden = i < 0 || sel.t === 'b' && sel.i === i; if (t.hidden) return; t.textContent = M.b[i][0]; const r = lienzo.getBoundingClientRect(); t.style.left = clamp(e.clientX - r.left + 14, 0, r.width - t.offsetWidth) + 'px'; t.style.top = clamp(e.clientY - r.top - 34, 0, r.height) + 'px'; }; lienzo.onpointerleave = () => $('toque').hidden = true;
  // ---- comparar
  let comp = 8; ORDEN.forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.onclick = () => { comp = k; comparar(); }; $('cual').append(b); });
  function comparar() { for (const b of $('cual').children) { b.textContent = di(CORTO[b.dataset.k]); b.setAttribute('aria-pressed', +b.dataset.k === comp); } const f = M.loc.map((l, i) => ({ n: l.n, i, v: l.a[comp] / sum(l.a) * 100 })).sort((a, b) => b.v - a.v), mx = f[0].v, c = M.ciudad[comp] / sum(M.ciudad) * 100, yo = sel.t === 'l' ? sel.i : sel.t === 'b' ? M.b[sel.i][1] : -1, d = comp === 8 || mx < 3 ? 2 : 1, u = f[f.length - 1], B = $('barras'); B.textContent = '';
    const v = u.v > 0 ? f[0].v / u.v : 0; $('cmpdato').textContent = `${di(CORTO[comp])}: ${f[0].n} ${T('tiene', 'has')} ${por(f[0].v, d)} ${T('y', 'and')} ${u.n}, ${por(u.v, d)}.` + (v >= 1.5 && v < 100 ? T(` La diferencia es de ${pct(v)} a 1.`, ` That is ${pct(v)} to 1.`) : '');
    f.push({ n: 'Bogotá', i: -2, v: c }); f.sort((a, b) => b.v - a.v).forEach(o => { const b = document.createElement('button'); b.type = 'button'; b.className = 'bar' + (o.i === yo ? ' yo' : '') + (o.i === -2 ? ' med' : ''); b.innerHTML = '<span></span><i></i><b></b>'; b.children[0].textContent = o.n; b.children[1].style.width = Math.max(.4, o.v / mx * 100) + '%'; b.children[1].style.background = o.i === -2 ? '#5b5b5b' : rgb(CL[comp].c); b.children[2].textContent = por(o.v, d); b.onclick = () => { elige(o.i === -2 ? { t: 'c' } : { t: 'l', i: o.i }); $('dos').scrollIntoView({ behavior: anima ? 'smooth' : 'auto' }); }; B.append(b); }); }
  // ---- arranque
  function lee(h = decodeURIComponent(location.hash.slice(1))) { if (h.startsWith('localidad-')) { const i = M.loc.findIndex(l => 'localidad-' + slug(l.n) === h); if (i >= 0) return { t: 'l', i }; } else if (h) { const b = BN.find(b => clave({ t: 'b', i: b.i }) === h); if (b) return { t: 'b', i: b.i }; } return { t: 'c' }; }
  $('cargando').remove(); const U = new URL(location.href), pide = U.searchParams.get('q'); elige(lee(), false); addEventListener('hashchange', () => elige(lee(), false));
  if (pide !== null) { U.searchParams.delete('q'); history.replaceState(null, '', U); $('q').value = pide.slice(0, 60); sugiere(); if (res.length) toma(0); else if (pide.trim()) $('q').focus({ preventScroll: true }); }
  document.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { const s = b.dataset.b ? lee(b.dataset.b) : { t: 'b', i: BN[Math.floor(Math.random() * BN.length)].i }; elige(s); });
  alCambiar = () => { panel(); comparar(); mov(); $('enlace').textContent = T('Copiar enlace', 'Copy link'); $('q').placeholder = T('Escribe tu barrio', 'Type a name'); $('loc').options[0].textContent = T('Todas', 'All'); if (!$('sug').hidden) sugiere(); }; alCambiar(); document.body.dataset.listo = '1';
  let an = 0; new ResizeObserver(() => { const r = lienzo.getBoundingClientRect(), k = Math.round(r.width) * 1e4 + Math.round(r.height); if (k === an) return; an = k; medida(); pinta(); }).observe(lienzo);
  window.__barrio = { vecinos, X, Y, INI, dentro, BN, M, total, pinta, fina: () => FINA, sel: () => sel, elige, prog, area };
})();
