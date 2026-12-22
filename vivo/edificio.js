// edificio.js — visor de un edificio de muestra en su ciudad. Estados y precios inventados; ciudad, sol y vista calculados con datos abiertos.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { sol, dirSol, diaDelAnio, horizonte, horizonteCerros, libreDeLaTorre, RAD, NB, PASO } from './edificio-sol.js?v=2';
import { cargarCiudad, U } from './edificio-ciudad.js?v=2';
import { construirTorre, unidades, contorno, tBorde, nivel, torreAMundo, AZ, FACH, ALTO, NP, B } from './edificio-torre.js?v=2';
import { crearCielo } from './edificio-cielo.js?v=2';
import { EN, I, tt, MES, hhmm, hym, coma, EST, htmlFicha, rayoPlano, htmlSobre } from './edificio-ficha.js?v=2';

const Q = new URLSearchParams(location.search), $ = id => document.getElementById(id);
if (EN) { document.documentElement.lang = 'en'; const mk = document.querySelector('.marca'); mk.href = mk.getAttribute('href').replace('index.html', 'index.html?lang=en'); const T = { titulo: 'Sample building', aviso: 'Invented project: status and prices are fictional', filtrar: 'Filter', cargando: 'Loading the city' }; document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T[e.dataset.t]; }); }
const VIDEO = Q.has('video'), ANGOSTO = () => innerWidth <= 820, MOVIL = !VIDEO && (matchMedia('(pointer: coarse)').matches || ANGOSTO() || Q.has('movil')), CALMA = !VIDEO && matchMedia('(prefers-reduced-motion: reduce)').matches;
if (VIDEO) document.body.classList.add('video');
const stage = $('stage'), canvas = $('c'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: VIDEO }); }
catch (e) { $('carga').textContent = tt('Este navegador no pudo abrir el 3D.', 'This browser could not open the 3D view.'); throw e; }
renderer.setPixelRatio(VIDEO ? 1 : Math.min(devicePixelRatio || 1, MOVIL ? 1.5 : 1.75)); renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, 1, 2, 60000), rot = new CSS2DRenderer({ element: $('labels') }), ctl = new OrbitControls(camera, canvas);
scene.fog = new THREE.FogExp2(0xffffff, 1.5e-4);
Object.assign(ctl, { enableDamping: true, dampingFactor: .07, minDistance: 34, maxDistance: 900, maxPolarAngle: 1.53, minPolarAngle: .12, zoomSpeed: .7, rotateSpeed: .55, autoRotateSpeed: .35 }); ctl.target.set(0, 22, 0);
const luz = new THREE.DirectionalLight(0xffffff, 3); luz.castShadow = true; luz.shadow.mapSize.setScalar(MOVIL ? 2048 : 4096); luz.shadow.camera.near = 50; luz.shadow.camera.far = 2600; scene.add(luz, luz.target);
const cielo = crearCielo({ renderer, scene, movil: MOVIL }), cieloListo = cielo.compilar();

// ---------- texturas ----------
const tl = new THREE.TextureLoader(), BASE = 'data/edificio/', aniso = renderer.capabilities.getMaxAnisotropy(); let sucio = 4;
const pedir = (n = 3) => { sucio = Math.max(sucio, n); };
const textura = (n, srgb) => { const t = tl.load(BASE + n, () => pedir()); t.anisotropy = Math.min(8, aniso); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
const cargarFoto = n => new Promise(r => { const t = tl.load(BASE + n, () => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; renderer.initTexture(t); r(t); pedir(); }, undefined, () => r(null)); });

// ---------- datos ----------
const prog = p => { $('prog').style.width = p + '%'; };
let ciudad;
try { ciudad = await cargarCiudad({ base: BASE, movil: MOVIL, aniso, textura, scene }); }
catch (e) { $('carga').textContent = tt('No se pudieron cargar los datos. Recarga la página.', 'The data could not be loaded. Please reload.'); throw e; }
prog(45);
const [LON, LAT] = ciudad.C.centro, LU = unidades(), torre = construirTorre({ scene, L: LU, texH: textura('hojas.webp', true), movil: MOVIL, lote: ciudad.C.lote }); prog(60);
ciudad.foto.uLej.value = await cargarFoto('lejos_m.webp') || ciudad.foto.uLej.value; prog(75);
[ciudad.foto.uMed.value, ciudad.foto.uCer.value] = (await Promise.all([cargarFoto('orto_media_m.webp'), cargarFoto(`orto_cerca${MOVIL ? '_m' : ''}.webp`)])).map(t => t || ciudad.foto.uLej.value); prog(92);
const fondoInt = cargarFoto('interior_fondo.webp').then(t => { if (t) { torre.uInt.value = t; pedir(); } });
const fotosHD = MOVIL ? null : new Promise(r => setTimeout(async () => { for (const [k, n] of [['uMed', 'orto_media.webp'], ['uLej', 'lejos.webp']]) { const a = await cargarFoto(n); if (a) { ciudad.foto[k].value = a; pedir(); } } r(); }, VIDEO ? 0 : 1500));

// ---------- sol ----------
const hoy = new Date(), est = { hora: 16.75, mes: hoy.getMonth(), dm: hoy.getDate(), modo: 'estado', sel: null, vista: 'ciudad', sitio: '', fil: { p0: 2, p1: 10, area: 'todas', sol: 0, ver: 0, est: 'todos' } };
const dia = () => diaDelAnio(est.mes, est.dm), dS = new THREE.Vector3(); let pos = sol(LAT, LON, dia(), est.hora), tCielo = 0, pendCielo = null;
function sombra() {                                                              // el cuadro de sombra se ajusta a lo que se está mirando
  let c, R;
  if (est.vista !== 'ciudad' && est.sel) { c = camera.position.clone().addScaledVector(frente(est.sel), 150); c.y = 8; R = 210; }
  else { c = ctl.target.clone().setY(8); R = Math.max(62, Math.min(430, camera.position.distanceTo(ctl.target) * .95)); }
  const s = luz.shadow.camera; luz.target.position.copy(c); luz.position.copy(c).addScaledVector(dS, 1300); Object.assign(s, { left: -R, right: R, top: R, bottom: -R }); s.updateProjectionMatrix();
  luz.shadow.normalBias = 2 * R / luz.shadow.mapSize.x * 1.4; luz.shadow.bias = -.00012; luz.target.updateMatrixWorld(); renderer.shadowMap.needsUpdate = true; sombra.R = R; pedir();
}
const exponer = () => { renderer.toneMappingExposure = cielo.est.expo * (est.vista === 'interior' ? 1.2 : 1.12); };
function solAdentro() {                                                           // el sol entra a la unidad solo si el cálculo dice que le llega
  if (!motorInt || est.vista !== 'interior') return; const u = est.sel; motorInt.sol(dS, luz.color, luz.intensity, horiz.listo ? solEn(u, pos, dirSol(pos)) / 6 : 1, tBorde(u.k + 1, u.sc, u.lado) - FACH);
}
function aplicarSol(ya) {
  pos = sol(LAT, LON, dia(), est.hora); const d = dirSol(pos); dS.set(d[0], d[2], -d[1]);
  const hacer = () => {
    tCielo = performance.now(); pendCielo = null; cielo.poner(pos.el, dS); const e = cielo.est; luz.color.copy(e.sol); luz.intensity = e.fuerza * 1.15;
    scene.fog.color.copy(e.hor).multiplyScalar(.82).lerp(new THREE.Color(.55, .62, .7), .12 * U.dia.value); torre.luzPB.intensity = U.noche.value * 160; if (motorInt) motorInt.luces(U.noche.value); solAdentro(); exponer(); sombra();
  };
  clearTimeout(pendCielo); if (ya || performance.now() - tCielo > (MOVIL ? 140 : 50)) hacer(); else pendCielo = setTimeout(hacer, MOVIL ? 140 : 50);
  $('oHora').value = hhmm(est.hora); $('rHora').value = est.hora; textoSol(); if (horiz.listo) { contarSol(); if (est.sel && !$('ficha').hidden) rayoPlano(est.sel, pos); }
}
function textoSol() {
  $('sHora').textContent = pos.el < 0 ? tt('El sol no está sobre el horizonte', 'The sun is below the horizon')
    : tt(`Sol a ${Math.round(pos.el)}° de altura`, `Sun ${Math.round(pos.el)}° high`) + (contarSol.n != null ? tt(`, da en ${contarSol.n} unidades`, `, on ${contarSol.n} units`) : '');
}

// ---------- horas de sol y vista por unidad: se calculan en el navegador, a ratos, sin frenar la pantalla ----------
const horiz = { listo: false, cerros: [] }, PTS = [[.25, .7], [.75, .7], [.25, 1.9], [.75, 1.9], [.25, 3.2], [.75, 3.2]], ua = AZ * RAD;
const aTorre = d => [d[0] * Math.sin(ua) + d[1] * Math.cos(ua), d[0] * Math.cos(ua) - d[1] * Math.sin(ua), d[2]], ind = a => ((Math.round(a / PASO) % NB) + NB) % NB;
for (let k = 0; k < NP; k++) horiz.cerros[k] = horizonteCerros(ciudad.z, nivel(k) + 2, ciudad.perfil);
const lee = (H, az) => { const f = az / PASO, i = Math.floor(f), t = f - i; return H[i % NB] * (1 - t) + H[(i + 1) % NB] * t; };
function prepararUnidad(u) {
  const losa = contorno(u.k + 1);
  u.pts = PTS.map(([f, y]) => {
    const s = u.s0 + (u.s1 - u.s0) * f, t = (FACH + .02) * u.lado, [x, n] = torreAMundo(s, t);
    return { p: { s, t, y, fuera: u.lado, s0: u.b0 ? u.s0 : null, s1: u.b0 + u.n < 7 ? u.s1 : null }, H: horizonte(ciudad.M, x, n, nivel(u.k) + y, u.az, 90).H, losa, tb: tBorde(u.k, s, u.lado) - .22 };
  });
  const s = u.sc, t = (tBorde(u.k, s, u.lado) - .35) * u.lado, [x, n] = torreAMundo(s, t), h = nivel(u.k) + 1.6, v = horizonte(ciudad.M, x, n, h, u.az, 90, true), C = horiz.cerros[u.k].H;
  let lib = 0, tot = 0, cer = 0, cerT = 0; const por = {}, cerca = {}, ros = [];
  for (let g = -90; g <= 90; g += PASO) {
    const j = ind(u.az + g), b = v.Q[j] < 1e8, id = v.I[j]; tot++; ros.push([g, b ? v.Q[j] : null]);
    if (!b) lib++; else { por[id] = (por[id] || 0) + PASO; cerca[id] = Math.min(cerca[id] ?? 1e9, v.Q[j]); }
    if (C[j] > 1.5) { cerT++; if (C[j] > v.H[j] + .3) cer++; }
  }
  u.vista = { lib: Math.round(lib / tot * 100), ros, ojo: [x, n, h], cerros: cerT / tot > .25 ? Math.round(cer / cerT * 100) : null,
    tapan: Object.entries(por).filter(([, a]) => a >= 3).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id, a]) => ({ ...ciudad.info[id], ancho: Math.round(a), d: Math.round(cerca[id]) })) };
}
function solEn(u, p, d) {                                                        // cuántos de los 6 puntos del ventanal reciben sol directo
  if (p.el <= .3) return 0; const dl = aTorre(d); if (dl[1] * u.lado <= .01 || p.el <= lee(horiz.cerros[u.k].H, p.az)) return 0;
  let n = 0; for (const q of u.pts) if (p.el > lee(q.H, p.az) && libreDeLaTorre(q.p, dl, q.losa, ALTO, q.tb)) n++; return n;
}
const cache = new Map();
function horas(u, dd) {
  const c = u.i * 400 + dd; if (cache.has(c)) return cache.get(c); let m = 0, a = null, b = null;
  for (let i = 0; i < 158; i++) { const t = 5.5 + i / 12, p = sol(LAT, LON, dd, t); if (solEn(u, p, dirSol(p)) >= 3) { m++; if (a == null) a = t; b = t + 1 / 12; } }
  const r = { h: m / 12, a, b }; cache.set(c, r); return r;
}
function contarSol() { const d = dirSol(pos); contarSol.n = LU.filter(u => (u.ahora = solEn(u, pos, d)) >= 3).length; textoSol(); }

// ---------- color por unidad ----------
const cc = new THREE.Color(), RS = ['#1d1d20', '#5a1512', '#E2231A', '#FF8A1F', '#FFD54A'].map(c => new THREE.Color(c)), RV = ['#1d1f22', '#17434c', '#0b8296', '#3fc3d1', '#d4fbff'].map(c => new THREE.Color(c)), TOPE = 6;
const ramp = (P, f) => { f = Math.max(0, Math.min(.9999, f)) * (P.length - 1); const i = Math.floor(f); return cc.copy(P[i]).lerp(P[i + 1], f - i); };
const pasa = u => { const f = est.fil; return u.piso >= f.p0 && u.piso <= f.p1 && (f.area === 'todas' || u.tipo === f.area) && (f.est === 'todos' || u.estado === f.est) && (!horiz.listo || (horas(u, dia()).h >= f.sol - 1e-6 && u.vista.lib >= f.ver)); };
function pintar() {
  const M = est.modo; let n = 0;
  torre.tenir(u => {
    const ok = u.ok = pasa(u); if (ok) n++; if (!ok) return [.25, .26, .28, .1, .62]; if (M === 'foto' || est.vista !== 'ciudad') return [0, 0, 0, 0, 0];
    const c = M === 'estado' ? cc.set(EST[u.estado][0]) : !horiz.listo ? cc.set('#555') : M === 'sol' ? ramp(RS, horas(u, dia()).h / TOPE) : ramp(RV, u.vista.lib / 100), s = est.sel === u;
    return [c.r, c.g, c.b, s ? .9 : .78, s ? .2 : M === 'estado' ? .34 : .5];
  });
  $('nUni').textContent = n; document.querySelectorAll('#modos .b').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === M));
  $('leyenda').innerHTML = M === 'foto' ? '' : M === 'estado' ? Object.entries(EST).map(([k, [c, t]]) => `<span><i style="background:${c}"></i>${t[I]} ${LU.filter(u => u.estado === k).length}</span>`).join('')
    : `${M === 'sol' ? tt(`Horas de sol directo, ${est.dm} ${MES[est.mes]}`, `Hours of direct sun, ${est.dm} ${MES[est.mes]}`) : tt('Vista libre desde el balcón', 'Open view from the balcony')}<b class="rampa" style="background:linear-gradient(90deg,${(M === 'sol' ? RS : RV).map(c => '#' + c.getHexString()).join()})"></b><b class="ex"><em>0${M === 'sol' ? ' h' : ' %'}</em><em>${M === 'sol' ? TOPE + ' h' : '100 %'}</em></b>`;
  listar(); pedir();
}
[['estado', ['Estado', 'Status']], ['sol', ['Sol', 'Sun']], ['vista', ['Vista', 'View']], ['foto', ['Sin color', 'No colour']]].forEach(([m, t]) => { const b = document.createElement('button'); b.className = 'b'; b.type = 'button'; b.dataset.m = m; b.textContent = t[I]; b.onclick = () => { est.modo = m; pintar(); }; $('modos').append(b); });

// ---------- filtros ----------
{
  const F = $('filtros'), ran = (id, t, min, max, paso, v) => `<div class="fila"><span>${t}</span><input id="${id}" type="range" min="${min}" max="${max}" step="${paso}" value="${v}" aria-label="${t}"><output id="o_${id}"></output></div>`;
  const ch = (id, t, op) => `<div class="fila"><span>${t}</span><div class="ch" id="${id}">${op.map(([v, x], i) => `<button type="button" data-v="${v}" aria-pressed="${!i}">${x}</button>`).join('')}</div></div>`;
  F.innerHTML = ch('fEst', tt('Estado', 'Status'), [['todos', tt('Todos', 'All')], ...Object.entries(EST).map(([k, v]) => [k, v[1][I]])]) + ch('fArea', tt('Área', 'Area'), [['todas', tt('Todas', 'All')], ['A', '36 m²'], ['C', '72 m²'], ['D', '108 m²']])
    + ran('fP0', tt('Desde el piso', 'From floor'), 2, 10, 1, 2) + ran('fP1', tt('Hasta el piso', 'Up to floor'), 2, 10, 1, 10) + ran('fSol', tt('Sol mínimo', 'Minimum sun'), 0, 5, .5, 0) + ran('fVer', tt('Vista mínima', 'Minimum view'), 0, 90, 5, 0) + '<div id="lista"></div>';
  const leer = () => {
    const f = est.fil; f.p0 = +$('fP0').value; f.p1 = Math.max(f.p0, +$('fP1').value); f.sol = +$('fSol').value; f.ver = +$('fVer').value;
    $('o_fP0').value = f.p0; $('o_fP1').value = f.p1; $('o_fSol').value = f.sol ? `${hym(f.sol)}` : tt('Cualquiera', 'Any'); $('o_fVer').value = f.ver ? `${f.ver} %` : tt('Cualquiera', 'Any'); pintar();
  };
  F.addEventListener('input', leer);
  for (const [id, k] of [['fEst', 'est'], ['fArea', 'area']]) $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; est.fil[k] = b.dataset.v; [...$(id).children].forEach(x => x.setAttribute('aria-pressed', x === b)); leer(); };
  $('bFil').onclick = () => { F.hidden = !F.hidden; $('bFil').setAttribute('aria-expanded', !F.hidden); $('sobre').hidden = true; if (!F.hidden) leer(); };
}
function listar() {
  const C = $('lista'); if (!C || $('filtros').hidden) return; const L = LU.filter(u => u.ok).sort((a, b) => horiz.listo ? b.vista.lib - a.vista.lib : a.i - b.i).slice(0, 30); C.innerHTML = '';
  if (!L.length) { C.innerHTML = `<p>${tt('Ninguna unidad cumple todo. Baja el sol o la vista mínima.', 'No unit meets every filter. Lower the minimum sun or view.')}</p>`; return; }
  for (const u of L) { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<b>${u.id}</b>${u.area} m²${horiz.listo ? `<br>${hym(horas(u, dia()).h)} ${tt('de sol', 'of sun')}` : ''}`; b.onclick = () => { $('filtros').hidden = true; elegir(u); }; C.append(b); }
}

// ---------- cámara ----------
const suave = f => f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z); let tw = null;
const frente = u => { const a = u.az * RAD; return V3(Math.sin(a), 0, -Math.cos(a)); }, enMundo = (s, t, h) => { const [x, n] = torreAMundo(s, t); return V3(x, h, -n); };
function volar(p1, q1, f1, d = 1500) {
  if (CALMA) { camera.position.copy(p1); ctl.target.copy(q1); camera.fov = f1; camera.updateProjectionMatrix(); ctl.update(); sombra(); return; }
  const c = ctl.target.clone(), e0 = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c)), e1 = new THREE.Spherical().setFromVector3(p1.clone().sub(q1)), dt = ((e1.theta - e0.theta + Math.PI * 5) % (Math.PI * 2)) - Math.PI;
  tw = { t0: null, d, c, q1, e0, e1, dt, f0: camera.fov, f1 };
}
function medir() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); rot.setSize(w, h); camera.aspect = w / h;
  const F = $('ficha'), ab = !F.hidden && !VIDEO, lado = ab && !ANGOSTO() ? F.offsetWidth : 0, alto = ab && ANGOSTO() ? F.offsetHeight : 0;
  if (lado || alto) camera.setViewOffset(w, h, lado / 2, alto / 2, w, h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); if (motorInt) motorInt.medir(w, h); pedir();
}
const general = () => { const a = stage.clientWidth / stage.clientHeight; return a < .8 ? { p: V3(-172, 84, 118), q: V3(0, 19, 0), f: 46 } : { p: V3(-128, 47, 84), q: V3(0, 25, 0), f: 38 }; };
const deFrente = u => { const n = frente(u), l = V3(-n.z, 0, n.x), q = enMundo(u.sc, FACH * u.lado * .6, nivel(u.k) + 1.8); return { p: q.clone().addScaledVector(n, 44 + u.n * 4).addScaledVector(l, 15).setY(nivel(u.k) + 13), q, f: ANGOSTO() ? 52 : 38 }; };

// ---------- elegir, balcón, entrar ----------
const et = document.createElement('div'); et.className = 'et sel'; const etO = new CSS2DObject(et); etO.center.set(.5, 1.5); etO.visible = false; scene.add(etO); let labs = [];
const limpiar = () => { labs.forEach(l => scene.remove(l)); labs = []; };
function verFicha(u) {
  const F = $('ficha'); F.innerHTML = htmlFicha(u, { h: horas(u, dia()), anio: MES.map((_, m) => horas(u, diaDelAnio(m, 21)).h), est });
  F.querySelector('.x').onclick = () => elegir(null); $('aBal').onclick = () => balcon(u); $('aEnt').onclick = () => entrar(u); rayoPlano(u, pos);
  const C = F.querySelector('.cuerpo'); C.scrollTop = verFicha.u === u ? verFicha.y || 0 : 0; verFicha.u = u; C.onscroll = () => { verFicha.y = C.scrollTop; };
}
function elegir(u, vuela = true) {
  est.sel = u; torre.enmarcar(u); pintar(); document.body.classList.toggle('conFicha', !!u); $('ficha').hidden = !u; etO.visible = !!u; ctl.autoRotate = false; if (!u) { medir(); return; }
  if (ANGOSTO()) $('filtros').hidden = true; et.textContent = `${u.id}, ${EST[u.estado][1][I].toLowerCase()}`; etO.position.copy(enMundo(u.sc, (FACH + 2) * u.lado, nivel(u.k) + 4.4)); verFicha(u); medir();
  if (vuela) { const d = deFrente(u); volar(d.p, d.q, d.f); }
}
const mira = { yaw: 0, pit: 0, fov: 66 };
const aplicarMira = () => { camera.rotation.set(mira.pit, mira.yaw, 0, 'YXZ'); camera.fov = mira.fov * (camera.aspect < .8 ? 1.12 : 1); camera.updateProjectionMatrix(); pedir(); };
const fundir = f => new Promise(r => { $('fundido').classList.add('si'); setTimeout(async () => { try { await f(); } catch (e) { console.error(e); } pedir(6); requestAnimationFrame(() => requestAnimationFrame(() => { $('fundido').classList.remove('si'); r(); })); }, 240); });
function modoPrimera(si) {
  pintar();
  ctl.enabled = !si; const f = !si && est.sel; document.body.classList.toggle('adentro', si); document.body.classList.toggle('conFicha', !!f); $('ficha').hidden = !f; if (si) $('filtros').hidden = true;
  $('lugares').hidden = !si; torre.enmarcar(si ? null : est.sel); etO.visible = !!f; camera.near = si ? (est.vista === 'interior' ? .4 : .18) : 2; medir();
}
// ¿se ve un punto del mundo desde otro? (contra las huellas de los edificios y el terreno)
function seVe(a, b) {
  const F = ciudad.M.F, dx = b[0] - a[0], dy = b[1] - a[1], D = Math.hypot(dx, dy);
  for (let i = 0; i < F.length; i += 6) { const ex = F[i + 2] - F[i], ey = F[i + 3] - F[i + 1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const qx = F[i] - a[0], qy = F[i + 1] - a[1], t = (qx * ey - qy * ex) / den, s = (qx * dy - qy * dx) / den; if (t > .002 && t < .985 && s >= 0 && s <= 1 && F[i + 4] > a[2] + (b[2] - a[2]) * t) return false; }
  if (D > 1500) for (let t = .08; t < .97; t += .02) if (ciudad.z(a[0] + dx * t, a[1] + dy * t) > a[2] + (b[2] - a[2]) * t) return false; return true;
}
const kx = 111320 * Math.cos(LAT * RAD), VIRREY = ['Parque El Virrey', 'El Virrey park'];
const SITIOS = [[['Monserrate', 'Monserrate'], (-74.0555 - LON) * kx, (4.6058 - LAT) * 110574, 3152 - ciudad.C.z0, 40], [VIRREY, -62, -92, 3, 5], [VIRREY, 60, -70, 3, 5], [['Parque de la 93', 'Parque de la 93'], 204, 536, 4, 6]];
const desvio = (u, x, n) => Math.abs(((Math.atan2(x - u.vista.ojo[0], n - u.vista.ojo[1]) / RAD - u.az + 540) % 360) - 180);
function rotulosBalcon(u) {
  limpiar(); const O = u.vista.ojo, pon = (c, t, x, n, h) => { const e = document.createElement('div'); e.className = 'et ' + c; e.innerHTML = t; const o = new CSS2DObject(e); o.center.set(.5, 1.55); o.position.set(x, h, -n); scene.add(o); labs.push(o); };
  u.vista.tapan.forEach(e => { if (desvio(u, e.x, e.y) < 80) pon('', `${e.n} ${tt(e.n === 1 ? 'piso' : 'pisos', 'floors')}, ${tt('a', 'at')} ${e.d} m<small>${tt(`tapa ${e.ancho}° de la vista`, `blocks ${e.ancho}° of the view`)}</small>`, e.x, e.y, e.top); });
  const hecho = new Set(); for (const [t, x, n, h, extra] of SITIOS) { const d = Math.hypot(x - O[0], n - O[1]); if (hecho.has(t[0]) || desvio(u, x, n) > 88 || !seVe(O, [x, n, h])) continue; hecho.add(t[0]); pon('ver', `${t[I]}<small>${d > 1000 ? coma(d / 1000) + ' km' : Math.round(d / 10) * 10 + ' m'}</small>`, x, n, h + extra); }
  if (u.vista.cerros > 15) { let m = 0, mg = 0; const H = horiz.cerros[u.k]; for (let g = -60; g <= 60; g++) { const e = H.H[ind(u.az + g)] - Math.abs(g) * .02; if (e > m && u.vista.ros[Math.round((g + 90) / PASO)][1] == null) { m = e; mg = g; } }
    if (m > 2) { const j = ind(u.az + mg), a = (u.az + mg) * RAD, d = H.D[j]; pon('ver', `${tt('Cerros Orientales', 'Eastern Hills')}<small>${coma(d / 1000)} km</small>`, O[0] + Math.sin(a) * d, O[1] + Math.cos(a) * d, O[2] + d * Math.tan(H.H[j] * RAD)); } }
}
function irBalcon(u) {
  est.vista = 'balcon'; est.sitio = 'balcon'; if (gInt) gInt.visible = false; torre.esconderVidrio(u, false); modoPrimera(true); const s = u.sc + (u.n > 1 ? 0 : .5); camera.position.copy(enMundo(s, (tBorde(u.k, s, u.lado) - .9) * u.lado, nivel(u.k) + 1.62));
  mira.yaw = -u.az * RAD + .08 * u.lado; mira.pit = -.13; mira.fov = 70; aplicarMira(); rotulosBalcon(u); lugares(u); exponer(); sombra();
}
const balcon = (u, ya) => { if (est.sel !== u) elegir(u, false); return ya ? irBalcon(u) : fundir(() => irBalcon(u)); };
let gInt = null, motorInt = null;
async function abrirInterior() {
  const K = $('carga'); K.classList.remove('ya'); K.querySelector('b').textContent = tt('Abriendo el interior', 'Opening the interior'); prog(5);
  try { const m = await import('./edificio-interior.js?v=2'); motorInt = await m.cargarInterior({ base: BASE, renderer, movil: MOVIL, prog, giro: torre.g.rotation.y }); gInt = motorInt.g; motorInt.medir(stage.clientWidth, stage.clientHeight); motorInt.luces(U.noche.value); await motorInt.preparar(); K.classList.add('ya'); return true; }
  catch (e) { console.error(e); K.querySelector('b').textContent = tt('No se pudo abrir el interior', 'The interior could not be opened'); setTimeout(() => K.classList.add('ya'), 1800); return false; }
}
function irInterior(u, sitio) {
  limpiar(); est.vista = 'interior'; modoPrimera(true); const b = u.tipo === 'A' ? 0 : u.extremo < 0 || u.tipo === 'D' ? 1 : 0, s0 = u.s0 + b * B;
  gInt.visible = true; gInt.position.set(u.lado > 0 ? s0 + .1 : s0 + B - .1, nivel(u.k) + .01, u.lado * (FACH - 7.88)); gInt.rotation.y = u.lado > 0 ? 0 : Math.PI; torre.esconderVidrio(u, true); irA(sitio); lugares(u); solAdentro(); exponer(); sombra();
}
async function entrar(u, sitio = 'salon', ya) { if (est.sel !== u) elegir(u, false); if (!motorInt && !await abrirInterior()) return; if (ya) irInterior(u, sitio); else await fundir(() => irInterior(u, sitio)); }
function irA(s) {
  const c = motorInt.cams[s]; est.sitio = s; motorInt.eje.updateMatrixWorld(true); const p = gInt.localToWorld(V3(...c.p)), d = gInt.localToWorld(V3(...c.q)).sub(p).normalize();
  camera.position.copy(p); mira.yaw = Math.atan2(-d.x, -d.z); mira.pit = Math.asin(d.y); mira.fov = c.f; aplicarMira(); document.querySelectorAll('#lugares .b').forEach(b => { b.setAttribute('aria-pressed', b.dataset.s === s); if (b.dataset.s === s) b.scrollIntoView({ inline: 'center', block: 'nearest' }); });
}
function lugares(u) {
  const C = $('lugares'); C.innerHTML = ''; const pon = (t, f, c, s) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'b ' + c; b.textContent = t; b.dataset.s = s; b.onclick = f; b.setAttribute('aria-pressed', s === est.sitio); C.append(b); };
  pon(tt('Balcón', 'Balcony'), () => balcon(u), '', 'balcon');
  [['salon', ['Salón', 'Living room']], ['ventana', ['Ventana', 'Window']], ['cocina', ['Cocina', 'Kitchen']], ['estudio', ['Estudio', 'Study']], ['mezzanine', ['Mezzanine', 'Mezzanine']], ['bano', ['Baño', 'Bathroom']]].forEach(([s, t]) => pon(t[I], () => est.vista === 'interior' ? fundir(() => { irA(s); sombra(); }) : entrar(u, s), '', s));
  pon(tt('Salir', 'Exit'), salir, 'neg', 'x');
}
function irAfuera() { const u = est.sel; est.vista = 'ciudad'; limpiar(); if (gInt) gInt.visible = false; torre.esconderVidrio(u, false); verFicha(u); modoPrimera(false); const d = deFrente(u); camera.position.copy(d.p); ctl.target.copy(d.q); camera.fov = d.f; camera.updateProjectionMatrix(); ctl.update(); exponer(); sombra(); }
const salir = () => fundir(irAfuera);

// ---------- barra del sol ----------
let an = null; const parar = () => { an = null; $('bPlay').textContent = '▶'; };
{
  const S = $('fecha'), op = [[est.mes, est.dm, tt('Hoy', 'Today')], [2, 21, tt('21 mar', '21 Mar')], [5, 21, tt('21 jun', '21 Jun')], [8, 21, tt('21 sep', '21 Sep')], [11, 21, tt('21 dic', '21 Dec')], ...MES.map((m, i) => [i, 15, `15 ${m}`])];
  S.innerHTML = op.map(([m, d, t]) => `<option value="${m},${d}">${t}</option>`).join('');
  S.onchange = () => { [est.mes, est.dm] = S.value.split(',').map(Number); aplicarSol(true); pintar(); if (est.sel && est.vista === 'ciudad') verFicha(est.sel); };
  $('rHora').oninput = e => { parar(); est.hora = +e.target.value; aplicarSol(); };
  $('bPlay').onclick = () => { if (an) return parar(); ctl.autoRotate = false; an = { t: performance.now(), h: est.hora > 18.2 ? 5.5 : est.hora }; $('bPlay').textContent = '❚❚'; };
}
function pasoDia(t) { if (!an) return; est.hora = an.h + Math.max(0, t - an.t) / 1000 * .55; if (est.hora >= 18.9) { est.hora = 18.9; parar(); } aplicarSol(); }

// ---------- mouse y dedo ----------
const ray = new THREE.Raycaster(), pt = new THREE.Vector2(), ded = new Map(); let baja = null, pin = 0;
const tocar = e => { const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, camera); const h = ray.intersectObjects(torre.cajon, false)[0]; return h ? h.object.userData.u : null; };
canvas.addEventListener('pointerdown', e => { baja = [e.clientX, e.clientY]; ded.set(e.pointerId, baja); ctl.autoRotate = false; tw = null; $('sobre').hidden = true; if (!ctl.enabled) try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* puntero ya suelto */ } });
canvas.addEventListener('pointermove', e => {
  const p = ded.get(e.pointerId); if (!p) { if (ctl.enabled && e.pointerType === 'mouse') canvas.classList.toggle('mano', !!tocar(e)); return; } if (ctl.enabled) return;
  if (ded.size === 1) { const k = camera.fov / stage.clientHeight * RAD * 1.05; mira.yaw += (e.clientX - p[0]) * k; mira.pit = Math.max(-1.35, Math.min(1.35, mira.pit + (e.clientY - p[1]) * k)); aplicarMira(); } ded.set(e.pointerId, [e.clientX, e.clientY]);
  if (ded.size === 2) { const [a, b] = [...ded.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pin) { mira.fov = Math.max(30, Math.min(88, mira.fov * pin / d)); aplicarMira(); } pin = d; }
});
const suelta = e => { ded.delete(e.pointerId); pin = 0; }; canvas.addEventListener('pointercancel', suelta);
canvas.addEventListener('pointerup', e => { suelta(e); if (!baja || Math.hypot(e.clientX - baja[0], e.clientY - baja[1]) > 7 || est.vista !== 'ciudad' || !horiz.listo) return; const u = tocar(e); if (u && u.ok !== false) elegir(u); });
canvas.addEventListener('wheel', e => { if (ctl.enabled) { ctl.autoRotate = false; return; } e.preventDefault(); mira.fov = Math.max(30, Math.min(88, mira.fov * (1 + Math.sign(e.deltaY) * .06))); aplicarMira(); }, { passive: false });
ctl.addEventListener('change', () => pedir(2)); ctl.addEventListener('end', () => { const d = camera.position.distanceTo(ctl.target) * .95; if (Math.abs(d - sombra.R) > sombra.R * .25) sombra(); });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (est.vista !== 'ciudad') salir(); else if (est.sel) elegir(null); else if (parent !== window) parent.postMessage('vivo:cerrar', location.origin); });
$('info').onclick = () => { $('sobre').hidden = !$('sobre').hidden; $('filtros').hidden = true; }; $('sobre').innerHTML = htmlSobre();

// ---------- arranque ----------
new ResizeObserver(medir).observe(stage); medir(); { const g = general(); camera.position.copy(g.p); ctl.target.copy(g.q); camera.fov = g.f; camera.updateProjectionMatrix(); ctl.update(); } await cieloListo; aplicarSol(true); pintar(); prog(96); await renderer.compileAsync(scene, camera);
let turno = 0; const listoP = new Promise(r => { const paso = () => { const t = performance.now(); while (turno < LU.length && performance.now() - t < (VIDEO ? 200 : 12)) prepararUnidad(LU[turno++]); if (turno < LU.length) setTimeout(paso, 0); else { horiz.listo = true; contarSol(); pintar(); document.body.dataset.listo = '1'; r(); } }; paso(); });
$('carga').classList.add('ya'); if (!CALMA && !VIDEO) ctl.autoRotate = true;
function pintarCuadro() { renderer.render(scene, camera); if (est.vista === 'interior' && motorInt) { const e = renderer.toneMappingExposure; renderer.toneMappingExposure = cielo.est.expo * 1.45; motorInt.pase(camera); renderer.toneMappingExposure = e; } rot.render(scene, camera); if (labs.length) enCuadro(); }
const pv = new THREE.Vector3(), enCuadro = () => { const w = stage.clientWidth; labs.forEach(l => { const x = (pv.copy(l.position).project(camera).x + 1) / 2 * w, m = l.element.offsetWidth / 2 + 4; l.element.style.opacity = x > m && x < w - m ? 1 : 0; }); };      // un rótulo cortado por el borde no se muestra
function cuadro(t) {
  pasoDia(t);
  if (tw) {
    if (tw.t0 == null) tw.t0 = t; const f = Math.min(1, Math.max(0, (t - tw.t0) / tw.d)), e = suave(f), s = new THREE.Spherical(tw.e0.radius + (tw.e1.radius - tw.e0.radius) * e, tw.e0.phi + (tw.e1.phi - tw.e0.phi) * e, tw.e0.theta + tw.dt * e);
    ctl.target.lerpVectors(tw.c, tw.q1, e); camera.position.setFromSpherical(s).add(ctl.target); camera.fov = tw.f0 + (tw.f1 - tw.f0) * e; camera.updateProjectionMatrix(); pedir(); if (f >= 1) { tw = null; sombra(); }
  }
  if (ctl.enabled) { ctl.update(); if (ctl.autoRotate) pedir(1); } if (sucio <= 0) return; sucio--; pintarCuadro();
}
if (!VIDEO) renderer.setAnimationLoop(cuadro);
window.__ed = { THREE, scene, camera, ctl, est, LU, torre, ciudad, renderer, horas, horiz, sol: () => pos, dS, elegir, balcon, entrar, irA, salir, irAfuera, aplicarSol, pintar, sombra, cielo, mira, aplicarMira, pintarCuadro, listoP, fotosHD, fondoInt, medir, luz, U, enMundo, frente, deFrente, solEn, dirSol, solPos: (d, h) => sol(LAT, LON, d, h), seVe, rot, limpiar, interior: () => motorInt, gInt: () => gInt };
