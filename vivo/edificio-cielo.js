// edificio-cielo.js — cielo con nubes, color del sol y luz ambiente según la altura del sol. Se dibuja una vez por hora elegida, no en cada cuadro.
import * as THREE from 'three';
import { U } from './edificio-ciudad.js?v=1';
const K = [                                                                    // altura del sol: cenit, horizonte, resplandor, sol, fuerza del sol, fuerza del ambiente, exposición
  [-14, '#05070d', '#0d131f', '#141a28', '#000000', 0, .34, 1.75], [-6, '#111d3a', '#3c4560', '#8a5a4e', '#000000', 0, .5, 1.6], [-1.5, '#24406f', '#a58a86', '#ff9a4d', '#ff6a2a', .05, .7, 1.2], [2, '#2f5688', '#d3b095', '#ffb163', '#ff8a42', 2.2, .75, .95],
  [8, '#3566a0', '#dccdb8', '#ffd29a', '#ffc48a', 4.3, .95, .84], [22, '#2c66ae', '#ccd4d8', '#ffeccb', '#ffe6cb', 5.4, 1, .76], [60, '#1f5cb3', '#b3cde2', '#ffffff', '#fff3e3', 5.6, 1, .7]];
const c1 = new THREE.Color(), c2 = new THREE.Color();
export function crearCielo({ renderer, scene, movil }) {
  const W = movil ? 1024 : 2048, rt = new THREE.WebGLRenderTarget(W, W / 2, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping });
  const u = { uSol: U.sol, uCen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uRes: { value: new THREE.Color() }, uLuz: { value: new THREE.Color() }, uNub: { value: .5 }, uEl: { value: 20 } };
  const mat = new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
varying vec2 vU; uniform vec3 uSol, uCen, uHor, uRes, uLuz; uniform float uNub, uEl;
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + vec2(1, 1)), f.x), f.y); }
float fb(vec2 p){ float s = 0., a = .5; mat2 m = mat2(1.6, 1.2, -1.2, 1.6); for (int i = 0; i < 7; i++){ s += a * vn(p); p = m * p + 3.1; a *= .5; } return s; }
float den(vec2 p){ float g = fb(p * .55 + 7.), d = fb(p * 1.35 + vec2(fb(p * 2.1), fb(p * 2.1 + 9.)) * .55); return smoothstep(1. - uNub, 1. - uNub + .26, d * .72 + g * .42); }
void main(){
  float az = (vU.x - .5) * 6.2831853, el = (vU.y - .5) * 3.1415927; vec3 d = vec3(sin(az) * cos(el), sin(el), -cos(az) * cos(el));
  float y = max(d.y, 0.), mu = dot(d, uSol), h = pow(1. - y, 5.), cerca = pow(max(mu, 0.), 3.);
  vec3 c = mix(uCen, uHor, pow(1. - y, 3.2)); c = mix(c, uRes, h * cerca * .75); c += uRes * pow(max(mu, 0.), 24.) * .22 * smoothstep(-8., 4., uEl);
  if (d.y > .012) { vec2 p = d.xz / (d.y + .1) * 1.15; float n = den(p); if (n > .001) { vec2 s = normalize(uSol.xz + 1e-4) * .11 * (1. - uSol.y * .6); float o = den(p + s) * .5 + den(p + s * 2.2) * .33 + den(p + s * 4.) * .25; float luz = exp(-o * 1.75);
     vec3 som = mix(uHor, uCen, .42) * .62 + uLuz * .05; vec3 cl = som + uLuz * luz * (.34 + .5 * pow(max(mu, 0.), 6.)); float lej = smoothstep(.012, .16, d.y); c = mix(c, mix(uHor * 1.05, cl, lej), n * .93 * smoothstep(.012, .1, d.y)); } }
  float disco = smoothstep(.99985, .99993, mu); c += uLuz * disco * 22. * step(0., d.y); c += uLuz * pow(max(mu, 0.), 900.) * .9;
  if (d.y < 0.) c = mix(uHor, uHor * .55, smoothstep(0., -.12, d.y)) ;
  gl_FragColor = vec4(c, 1.); }` });
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), es = new THREE.Scene(); es.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
  const domo = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 32), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { t: { value: rt.texture } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: 'varying vec3 vD; uniform sampler2D t; void main(){ vec3 d = normalize(vD); vec2 u = vec2(atan(d.x, -d.z) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.1415927 + .5); gl_FragColor = textureLod(t, u, 0.); \n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }' })); domo.renderOrder = -10; domo.frustumCulled = false; scene.add(domo);
  // ambiente: el mismo cielo arriba y el rebote del suelo abajo
  const pm = new THREE.PMREMGenerator(renderer), amb = new THREE.Scene(), sue = new THREE.Color(), bola = new THREE.Mesh(new THREE.SphereGeometry(50, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { t: { value: rt.texture }, s: { value: sue } }, vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec3 vD; uniform sampler2D t; uniform vec3 s; void main(){ vec3 d = normalize(vD); vec2 u = vec2(atan(d.x, -d.z) / 6.2831853 + .5, asin(clamp(d.y, -1., 1.)) / 3.1415927 + .5); vec3 c = min(textureLod(t, u, 0.).rgb, vec3(3.)); c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(1.05, 1., .94), .5) * 1.35; gl_FragColor = vec4(mix(s, c, smoothstep(-.06, .04, d.y)), 1.); }' })); amb.add(bola);
  let env = null; const est = { sol: new THREE.Color(), fuerza: 0, amb: 1, expo: 1, hor: u.uHor.value, el: 0 };
  return { est, rt, domo, async compilar() {                                             // deja listos, sin congelar la página, los sombreadores del cielo y del filtro del ambiente (three 0.160, versión fija)
    const en = (e, c) => { renderer.setRenderTarget(rt); const p = renderer.compileAsync(e, c); renderer.setRenderTarget(null); return p; }, tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; const L = [en(es, cam), en(amb, cam)];
    try { pm._setSize(256); const z = pm._allocateTargets(), e = new THREE.Scene(); e.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), pm._blurMaterial)); L.push(en(e, cam)); z.dispose(); } catch (_) { /* si cambia por dentro, solo se compila más tarde */ }
    renderer.toneMapping = tm; await Promise.all(L); }, poner(el, dir) {
    let i = 0; while (i < K.length - 2 && el > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], f = Math.max(0, Math.min(1, (el - a[0]) / (b[0] - a[0]))), mz = (o, n) => o.copy(c1.set(a[n])).lerp(c2.set(b[n]), f), nu = n => a[n] + (b[n] - a[n]) * f;
    mz(u.uCen.value, 1); mz(u.uHor.value, 2); mz(u.uRes.value, 3); mz(est.sol, 4); est.fuerza = nu(5); est.amb = nu(6); est.expo = nu(7); est.el = el; u.uLuz.value.copy(est.sol).multiplyScalar(.35 + est.fuerza * .34); if (el < -1.5) u.uLuz.value.copy(u.uRes.value).multiplyScalar(.5); u.uEl.value = el;
    U.sol.value.copy(dir); U.noche.value = THREE.MathUtils.smoothstep(-el, -5, 3); U.dia.value = Math.max(0, Math.min(1, el / 10)) * Math.min(1, est.fuerza / 3);
    renderer.setRenderTarget(rt); renderer.render(es, cam); renderer.setRenderTarget(null);
    sue.copy(est.sol).multiplyScalar(est.fuerza * (.1 + Math.max(0, dir.y)) * .13).add(c1.copy(u.uHor.value).multiplyScalar(.22)); const n = pm.fromScene(amb, 0, .1, 100); if (env) env.dispose(); env = n; scene.environment = env.texture; } };
}
