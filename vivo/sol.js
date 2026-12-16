/* ¿Quién pierde el sol? Sombra del colegio sobre sus vecinos, hora por hora. La posición del sol sale de las ecuaciones de la NOAA
   para el sitio; un vecino pierde sol cuando el rayo que va de su primer piso al sol choca con el colegio. Las alturas son pisos x altura típica. */
import * as T from "three";
const $ = i => document.getElementById(i), EN = new URLSearchParams(location.search).get("lang") === "en", t = (a, b) => EN ? b : a;
if (EN) { document.documentElement.lang = "en"; document.title = "Who loses the sun? · Miguel Cubillos"; $("c").setAttribute("aria-label", "The school and its neighbours in 3D, with the shadow of each hour"); }
const calma = matchMedia("(prefers-reduced-motion: reduce)").matches && localStorage.getItem("motion") !== "1", RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const D = await fetch("data/giro.json?v=2").then(r => r.json()), LAT = 4.7463 * RAD, LON = -74.087, PISO = 3.3, VPISO = 2.8, B = 22.4158 * RAD;
const sinCierre = p => Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < .01 ? p.slice(0, -1) : p, COL = sinCierre(D.piso), VEC = D.constr.map((p, i) => ({ p: sinCierre(p), n: D.np[i] })).filter(v => v.n > 0);
const DIAS = [{ d: 172, es: "21 de junio", en: "21 June" }, { d: 80, es: "21 de marzo", en: "21 March" }, { d: 355, es: "21 de diciembre", en: "21 December" }];
let dia = 0, hora = 430, pisos = 3, corre = false;

/* ---------- el sol: hacia dónde está (x, z del plano) y a qué altura ---------- */
function sol(doy, min) {
  const g = 2 * Math.PI / 365 * (doy - 1 + (min / 60 - 12) / 24), c = Math.cos, s = Math.sin;
  const eq = 229.18 * (.000075 + .001868 * c(g) - .032077 * s(g) - .014615 * c(2 * g) - .040849 * s(2 * g)), de = .006918 - .399912 * c(g) + .070257 * s(g) - .006758 * c(2 * g) + .000907 * s(2 * g) - .002697 * c(3 * g) + .00148 * s(3 * g);
  const H = ((min + eq + 4 * LON + 300) / 4 - 180) * RAD, se = s(LAT) * s(de) + c(LAT) * c(de) * c(H), h = Math.asin(se), az = Math.atan2(-s(H) * c(de), (s(de) - s(LAT) * se) / c(LAT));
  return { h, az, x: Math.cos(B) * s(az) - Math.sin(B) * c(az), z: -Math.sin(B) * s(az) - Math.cos(B) * c(az) };          // el eje del modelo está girado 22,4° respecto al norte
}
const choque = (p, dx, dz) => { let m = 1e9; for (let i = 0; i < COL.length; i++) { const a = COL[i], b = COL[(i + 1) % COL.length], ex = b[0] - a[0], ez = b[1] - a[1], Q = dx * ez - dz * ex; if (Math.abs(Q) < 1e-9) continue; const d = ((a[0] - p[0]) * ez - (a[1] - p[1]) * ex) / Q, u = ((a[0] - p[0]) * dz - (a[1] - p[1]) * dx) / Q; if (d > 0 && d < m && u >= 0 && u <= 1) m = d; } return m; };
const memo = {};                                                                         // por día: altura que tendría que tener el colegio para taparle el sol a cada esquina
function alturas(k) { if (memo[k]) return memo[k]; const tab = []; for (let m = 360; m <= 1080; m += 5) { const s = sol(DIAS[k].d, m); if (s.h > 3 * RAD) tab.push([s.x, s.z, Math.tan(s.h)]); } return memo[k] = VEC.map(v => v.p.map(p => tab.map(([x, z, ta]) => choque(p, x, z) * ta).filter(h => h < 60))); }
function perdida(k, n) { const H = n * PISO; return alturas(k).map(v => Math.max(...v.map(e => { let c = 0; for (const h of e) if (h <= H) c += 5; return c; }))); }

/* ---------- la escena ---------- */
const R = new T.WebGLRenderer({ canvas: $("c"), antialias: true, powerPreference: "high-performance" }); R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 5, 3000), luz = new T.DirectionalLight(0xffffff, 3), amb = new T.HemisphereLight(0xffffff, 0x333333, .5); S.background = new T.Color("#0b0b0b"); S.add(luz, luz.target, amb);
luz.castShadow = true; luz.shadow.mapSize.setScalar(innerWidth < 800 ? 2048 : 4096); Object.assign(luz.shadow.camera, { left: -240, right: 240, top: 240, bottom: -240, near: 10, far: 1500 }); luz.shadow.bias = -.0006; luz.shadow.normalBias = .4;
const suelo = new T.Mesh(new T.CircleGeometry(900, 48).rotateX(-Math.PI / 2), new T.MeshLambertMaterial({ color: "#4b4b4b" })); suelo.receiveShadow = true; S.add(suelo); S.fog = new T.Fog("#0b0b0b", 420, 760);
function prisma(p, h, P, N) {                                                             // paredes y cubierta, sin índices
  const g = p.map(q => new T.Vector2(q[0], -q[1])), cw = T.ShapeUtils.isClockWise(g);
  p.forEach((a, i) => { let b = p[(i + 1) % p.length]; let [m, n] = cw ? [b, a] : [a, b]; const dx = n[0] - m[0], dz = n[1] - m[1], l = Math.hypot(dx, dz) || 1; for (const [q, y] of [[m, 0], [n, 0], [n, h], [m, 0], [n, h], [m, h]]) { P.push(q[0], y, q[1]); N.push(-dz / l, 0, dx / l); } });
  for (const f of T.ShapeUtils.triangulateShape(g, [])) for (const i of (g[f[1]].x - g[f[0]].x) * (g[f[2]].y - g[f[0]].y) - (g[f[1]].y - g[f[0]].y) * (g[f[2]].x - g[f[0]].x) < 0 ? [f[0], f[2], f[1]] : f) { P.push(p[i][0], h, p[i][1]); N.push(0, 1, 0); }
}
const P = [], N = [], tramo = []; for (const v of VEC) { const a = P.length / 3; prisma(v.p, v.n * VPISO, P, N); tramo.push([a, P.length / 3]); }
const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(P, 3)); geo.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); geo.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(P.length), 3));
const barrio = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })); barrio.castShadow = barrio.receiveShadow = true; S.add(barrio);
const cp = [], cn = []; prisma(COL, 1, cp, cn); const cg = new T.BufferGeometry(); cg.setAttribute("position", new T.Float32BufferAttribute(cp, 3)); cg.setAttribute("normal", new T.Float32BufferAttribute(cn, 3));
const colegio = new T.Mesh(cg, new T.MeshLambertMaterial({ color: "#fff", emissive: "#666", side: T.DoubleSide })); colegio.castShadow = true; S.add(colegio);
const linea = (pts, c, y) => new T.Line(new T.BufferGeometry().setFromPoints(pts.map(p => new T.Vector3(p[0], y, p[1]))), new T.LineBasicMaterial({ color: c }));
for (const l of D.lotes) S.add(linea(l, "#6a6a6a", .12)); S.add(linea(D.lote, "#ffffff", .2));
const roja = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ color: "#E2231A", side: T.DoubleSide })); roja.frustumCulled = false; S.add(roja); const tapa = T.ShapeUtils.triangulateShape(COL.map(p => new T.Vector2(...p)), []);
const arco = new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: "#fff", transparent: true, opacity: .55, fog: false })), astro = new T.Mesh(new T.SphereGeometry(5, 24, 16), new T.MeshBasicMaterial({ color: "#fff", fog: false, transparent: true })); arco.frustumCulled = false; S.add(arco, astro);

let W = 1, A = 1, gx = 205 * RAD, gy = 40 * RAD, zoom = 1; const ARC = 150, CEN = new T.Vector3(-12, 0, 10), gris = new T.Color("#8d8d8d"), rojo = new T.Color("#E2231A"), col = new T.Color();
function medir() { W = innerWidth; A = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(W, A, false); cam.aspect = W / A; pedir(); }
function camara() { const ancho = W > A * 1.1, d = (ancho ? 430 : 560) * zoom; S.fog.near = d + 60; S.fog.far = d + 420; cam.position.set(CEN.x + d * Math.cos(gy) * Math.sin(gx), d * Math.sin(gy), CEN.z + d * Math.cos(gy) * Math.cos(gx)); cam.lookAt(CEN); cam.setViewOffset(W, A, ancho ? -W * .13 : 0, ancho ? -A * .02 : A * .06, W, A); }
function sombra() {
  const s = sol(DIAS[dia].d, hora), H = pisos * PISO; colegio.scale.y = H; const alto = clamp(Math.sin(s.h) * 2.4, 0, 1);
  astro.visible = s.h > 0; astro.position.set(CEN.x + ARC * Math.cos(s.h) * s.x, ARC * Math.sin(s.h), CEN.z + ARC * Math.cos(s.h) * s.z);
  const q = astro.position.clone().project(cam), b = $("n").getBoundingClientRect(), px = (q.x + 1) / 2 * W, py = (1 - q.y) / 2 * A;
  astro.material.opacity = px > b.left - 24 && px < b.right + 24 && py < $("t").getBoundingClientRect().bottom + 10 ? .16 : 1;
  luz.position.set(CEN.x + 700 * Math.cos(s.h) * s.x, Math.max(6, 700 * Math.sin(s.h)), CEN.z + 700 * Math.cos(s.h) * s.z); luz.target.position.copy(CEN); luz.intensity = s.h > 0 ? .5 + 2.6 * alto : 0; amb.intensity = .35 + .75 * alto;
  const V = [], y = .16; roja.visible = s.h > 1 * RAD;
  if (roja.visible) { const k = Math.min(500, H / Math.tan(s.h)), ox = -s.x * k, oz = -s.z * k; for (const f of tapa) for (const i of f) V.push(COL[i][0] + ox, y, COL[i][1] + oz); COL.forEach((a, i) => { const b = COL[(i + 1) % COL.length]; V.push(a[0], y, a[1], b[0], y, b[1], b[0] + ox, y, b[1] + oz, a[0], y, a[1], b[0] + ox, y, b[1] + oz, a[0] + ox, y, a[1] + oz); }); }
  roja.geometry.dispose(); roja.geometry = new T.BufferGeometry(); roja.geometry.setAttribute("position", new T.Float32BufferAttribute(V, 3)); R.shadowMap.needsUpdate = true;
}
const trayecto = () => { const pts = []; for (let m = 340; m <= 1100; m += 10) { const s = sol(DIAS[dia].d, m); if (s.h > 0) pts.push(new T.Vector3(CEN.x + ARC * Math.cos(s.h) * s.x, ARC * Math.sin(s.h), CEN.z + ARC * Math.cos(s.h) * s.z)); } arco.geometry.dispose(); arco.geometry = new T.BufferGeometry().setFromPoints(pts); };
const dur = m => m < 60 ? `${m} MIN` : `${Math.floor(m / 60)} H${m % 60 ? " " + String(m % 60).padStart(2, "0") : ""}`, durT = m => m < 60 ? t(`${m} minutos`, `${m} minutes`) : `${Math.floor(m / 60)} h${m % 60 ? " " + String(m % 60).padStart(2, "0") + " min" : ""}`;
function vecinos() {
  const L = perdida(dia, pisos), peor = Math.max(...L), n = L.filter(v => v >= 30).length, otro = dia === 2 ? 0 : 2, o = Math.max(...perdida(otro, pisos)), c = geo.attributes.color.array, f = EN ? "en" : "es";
  tramo.forEach(([a, b], i) => { col.copy(gris).lerp(rojo, clamp(L[i] / 75, 0, 1)); for (let k = a; k < b; k++) col.toArray(c, k * 3); }); geo.attributes.color.needsUpdate = true;
  $("h").textContent = t("¿Quién pierde el sol?", "Who loses the sun?"); $("n").innerHTML = dur(peor) + "<i>.</i>";
  $("t").textContent = t(`de sol pierde el vecino más afectado el ${DIAS[dia].es}, con un colegio de ${pisos} pisos. El ${DIAS[otro].es} serían ${durT(o)}. ${n ? `${n} ${n === 1 ? "construcción pierde" : "construcciones pierden"} media hora o más.` : "Nadie más pierde media hora."}`, `of sun is what the most affected neighbour loses on ${DIAS[dia].en}, with a ${pisos}-floor school. On ${DIAS[otro].en} it would be ${durT(o)}. ${n ? `${n} ${n === 1 ? "building loses" : "buildings lose"} half an hour or more.` : "Nobody else loses half an hour."}`);
}
const boton = (txt, fn, cl = "") => { const b = document.createElement("button"); b.type = "button"; b.className = "b " + cl; b.textContent = txt; b.onclick = fn; return b; };
const ver = boton(t("Ver el día", "Play the day"), () => { corre = !corre; if (corre && hora >= 1075) hora = 360; botones(); pedir(); }, "r"), dias = DIAS.map((d, i) => boton(innerWidth < 700 ? t(d.es, d.en).replace(/ de (\w{3})\w*/, " $1").replace(/(\d+ \w{3})\w*/, "$1") : t(d.es, d.en), () => { dia = i; trayecto(); vecinos(); sombra(); botones(); pedir(); }, "s"));
const paso = document.createElement("div"); paso.className = "pisos"; paso.innerHTML = `<button type="button" aria-label="${t("Quitar un piso", "Remove a floor")}">−</button><span role="status"></span><button type="button" aria-label="${t("Agregar un piso", "Add a floor")}">+</button>`;
const [menos, cuantos, mas] = paso.children, piso = v => { pisos = clamp(pisos + v, 1, 12); vecinos(); sombra(); botones(); pedir(); }; menos.onclick = () => piso(-1); mas.onclick = () => piso(1); $("fila").append(ver, paso, ...dias);
function botones() { ver.textContent = corre ? t("Pausa", "Pause") : t("Ver el día", "Play the day"); cuantos.textContent = t(`${pisos} ${pisos === 1 ? "piso" : "pisos"}`, `${pisos} ${pisos === 1 ? "floor" : "floors"}`); menos.disabled = pisos === 1; mas.disabled = pisos === 12; dias.forEach((b, i) => b.setAttribute("aria-pressed", i === dia)); reloj(); }
const reloj = () => { $("hv").textContent = `${Math.floor(hora / 60)}:${String(Math.round(hora) % 60).padStart(2, "0")}`; $("hora").value = hora; $("hora").setAttribute("aria-valuetext", $("hv").textContent); };
$("hora").setAttribute("aria-label", t("Hora del día", "Time of day")); $("hora").addEventListener("input", e => { hora = +e.target.value; corre = false; botones(); sombra(); pedir(); });
$("lim").textContent = t("Modelo de ejercicio en Suba, Bogotá. Vecinos: Catastro Bogotá (UAECD), a 2,8 m por piso; colegio a 3,3 m por piso, con la huella de su primer piso. Cuenta solo la sombra del colegio sobre el primer piso del vecino, con cielo despejado y el sol a más de 3°.", "Training model in Suba, Bogotá. Neighbours: Catastro Bogotá (UAECD), 2.8 m per floor; school at 3.3 m per floor, with its first-floor footprint. It counts only the school's shadow on the neighbour's first floor, with a clear sky and the sun above 3°.");

const c = $("c"), dedos = new Map(); let pinza = 0; c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); dedos.set(e.pointerId, [e.clientX, e.clientY]); });
c.addEventListener("pointermove", e => { const a = dedos.get(e.pointerId); if (!a) return; gx -= (e.clientX - a[0]) * .005 / dedos.size; gy = clamp(gy + (e.clientY - a[1]) * .004 / dedos.size, .2, 1.5); dedos.set(e.pointerId, [e.clientX, e.clientY]); if (dedos.size === 2) { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinza) zoom = clamp(zoom * pinza / d, .35, 1.5); pinza = d; } pedir(); });
for (const v of ["pointerup", "pointercancel"]) c.addEventListener(v, e => { dedos.delete(e.pointerId); pinza = 0; }); c.addEventListener("wheel", e => { e.preventDefault(); zoom = clamp(zoom * Math.exp(e.deltaY * .0011), .35, 1.5); pedir(); }, { passive: false });
addEventListener("keydown", e => { if (e.key === "Escape") parent.postMessage("vivo:cerrar", location.origin); }); addEventListener("resize", medir);
let vivo = false, antes = 0; function pedir() { if (!vivo) { vivo = true; antes = performance.now(); requestAnimationFrame(cuadro); } }
function cuadro(h) { const dt = Math.min(.05, (h - antes) / 1000); antes = h; if (corre) { hora = Math.min(1080, hora + dt * 72); if (hora >= 1080) { corre = false; botones(); } reloj(); sombra(); } camara(); R.render(S, cam); if (corre) requestAnimationFrame(cuadro); else vivo = false; }
trayecto(); vecinos(); sombra(); botones(); medir(); if (!calma) setTimeout(() => { if (!corre && hora === 430) ver.click(); }, 1600);
window.Sol = { set: o => { if (o.dia != null) dia = o.dia; if (o.hora != null) hora = o.hora; if (o.pisos) pisos = o.pisos; corre = false; trayecto(); vecinos(); sombra(); botones(); pedir(); }, gira: a => { gx = a; pedir(); } };
