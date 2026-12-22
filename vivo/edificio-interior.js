// edificio-interior.js — el apartaestudio que ya existe en el portafolio, puesto dentro de la unidad elegida. Se carga solo al entrar.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { MeshoptDecoder } from './meshopt_decoder_reference.js?v=2';

const A3 = p => [p[0], p[2], p[1]];                                              // plano (x, y, z) -> three (x, z, y)
export async function cargarInterior({ base, renderer, movil, prog, giro }) {
  const datos = await fetch(base + 'interior.json').then(r => r.json()), r = await fetch(base + 'interior.glb'); if (!r.ok) throw new Error('interior ' + r.status);
  const lector = r.body.getReader(), partes = []; let n = 0; for (;;) { const { done, value } = await lector.read(); if (done) break; partes.push(value); n += value.length; prog(5 + Math.min(80, n / 6.1e6 * 80)); }
  const buf = new Uint8Array(n); let o = 0; partes.forEach(p => { buf.set(p, o); o += p.length; });
  const car = new GLTFLoader(); car.setMeshoptDecoder(MeshoptDecoder); car.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'texturas_img' }; });      // la política del sitio no deja pedir blob: con fetch
  const raiz = (await car.parseAsync(buf.buffer, '')).scene; prog(96);
  const g = new THREE.Group(); g.add(raiz); const cuarto = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer), .04).texture, vistos = new Set(), emis = [], todos = [];
  const nombre = x => { while (x && !/^(N1_|N2_|ARQ_|MURO_|TECHO_)/.test(x.name || '')) x = x.parent; return x ? x.name : ''; };
  const malla = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 64, 64); x.fillStyle = '#000'; for (let i = 0; i < 16; i++) x.fillRect(i % 4 * 16 + 4, (i >> 2) * 16 + 4, 9, 9); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / .048, 1 / .048); return t; })();
  raiz.traverse(x => {
    if (!x.isMesh) return; const nm = nombre(x), ms = Array.isArray(x.material) ? x.material : [x.material];
    ms.forEach(m => {
      if (vistos.has(m)) return; vistos.add(m); todos.push(m); const q = m.name || ''; m.envMap = cuarto; if (m.transmission) { m.transmission = 0; Object.assign(m, { transparent: true, opacity: .2, depthWrite: false }); }
      if (q === 'Vidrio') { Object.assign(m, { transparent: true, opacity: .14, roughness: .05, metalness: 0, depthWrite: false }); m.color.set('#dfeaea'); }
      else if (q === 'Malla_perforada') { m.color.set('#141414'); Object.assign(m, { alphaMap: malla, transparent: true, side: THREE.DoubleSide, depthWrite: false }); }
      else if (q === 'Espejo') { m.metalness = 1; m.roughness = .03; m.color.set('#dddddd'); }
      if (m.sheen) m.sheenColor.multiplyScalar(.12); if (q.startsWith('Roble_piso')) m.color.setRGB(.95, .7, .52);      // el brillo de tela blanquea lo oscuro; el piso es foto de madera real, entibiada
      if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > .01 && m.emissiveIntensity > .02) { m.userData.e0 = m.emissiveIntensity; emis.push(m); }
    });
    const tr = ms.some(m => m.transparent), em = ms.some(m => m.userData.e0 !== undefined); x.castShadow = !tr && !em; x.receiveShadow = !em;
    if (nm.startsWith('MURO_S')) x.visible = false;                              // la fachada la pone el edificio: por ahí entran la vista y el sol reales
  });
  const NEUTRO = new THREE.Color('#fff1e2');                                       // sobre negro, una luz muy naranja vuelve café la pintura
  const focos = datos.luces.map(l => { const p = new THREE.PointLight(new THREE.Color(l.c).lerp(NEUTRO, .62), 0, l.d * 1.25, 2); p.position.set(...A3(l.p)); p.userData.i = l.i; g.add(p); return p; }), C = datos.cams;
  const deLente = l => Math.min(84, Math.max(46, 2 * Math.atan(13 / l) * 180 / Math.PI)), cam = c => ({ p: A3(c.pos), q: A3(c.mira), f: deLente(c.lente) });
  const cams = { salon: { p: [2, 1.55, 7.3], q: [1, 1.7, 2.6], f: 74 }, cocina: cam(C.cocina), estudio: cam(C.estudio), mezzanine: cam(C.mezzanine), bano: { p: [1.1, 1.6, 1.9], q: [.1, .95, .7], f: 80 }, ventana: { p: [1.25, 1.62, 3.95], q: [1.62, 1.72, 7.78], f: 74 } };
  // El interior vive en su propia escena y se pinta encima de la ciudad: así la ciudad no recompila sus materiales por las luces de adentro
  const esc = new THREE.Scene(), eje = new THREE.Group(); esc.add(eje); eje.add(g); eje.rotation.y = giro; const camI = new THREE.PerspectiveCamera(60, 1, .06, 90);
  const solI = new THREE.DirectionalLight(0xffffff, 0); solI.castShadow = true; solI.shadow.mapSize.setScalar(movil ? 1024 : 2048); Object.assign(solI.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 60 }); solI.shadow.bias = -.0004; solI.shadow.normalBias = .012; esc.add(solI, solI.target);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); tapa.castShadow = true; g.add(tapa); const lados = [0, 1].map(() => { const o = tapa.clone(); g.add(o); return o; });
  let ao = null, capa = null, chico = null, sucia = true, w = 1, h = 1;
  if (!movil) {
    ao = new GTAOPass(esc, camI, 1, 1); ao.output = GTAOPass.OUTPUT.Denoise; ao.updateGtaoMaterial({ radius: .3, distanceExponent: 1, thickness: 1, scale: 1, samples: 16, distanceFallOff: 1, screenSpaceRadius: false }); ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 16 });
    chico = new THREE.WebGLRenderTarget(1, 1); capa = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: ao.pdRenderTarget.texture } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.MultiplyBlending, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vU; uniform sampler2D t; void main(){ gl_FragColor = vec4(vec3(mix(1., pow(texture2D(t, vU).r, .55), .8)), 1.); }' }));
  }
  const motor = { g, esc, eje, cams, raiz, focos, camI,
    luces(no) { const f = 1.12 + 1.2 * no; focos.forEach(p => { p.intensity = p.userData.i * f; }); emis.forEach(m => { m.emissiveIntensity = m.userData.e0 * (.5 + .5 * no); }); todos.forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = .66 - .56 * no; }); },
    // dir: hacia el sol, en el mundo. parte: qué parte del ventanal recibe sol según el cálculo de la ciudad. fondo: hasta dónde sale la losa de arriba
    sol(dir, color, fuerza, parte, fondo) { eje.updateMatrixWorld(true); solI.target.position.copy(g.localToWorld(new THREE.Vector3(1.5, 1.6, 4.6))); solI.position.copy(solI.target.position).addScaledVector(dir, 30); solI.target.updateMatrixWorld(); solI.color.copy(color); solI.intensity = fuerza * parte;
      tapa.scale.set(9, .3, fondo); tapa.position.set(1.5, 4.35, 7.88 + fondo / 2); lados.forEach((o, i) => { o.scale.set(.07, 4.2, fondo * .8); o.position.set(i ? 3.1 : -.1, 2.1, 7.88 + fondo * .4); }); sucia = true; },
    medir(a, b) { w = a; h = b; if (ao) { const k = renderer.getPixelRatio(); ao.setSize(Math.round(w * k), Math.round(h * k)); } },
    preparar: () => renderer.compileAsync(esc, camI),
    pase(camera) {
      camI.copy(camera, false); camI.near = .06; camI.far = 90; camI.updateProjectionMatrix(); const au = renderer.autoClear; renderer.autoClear = false;
      if (sucia) { renderer.shadowMap.needsUpdate = true; sucia = false; } renderer.clearDepth(); renderer.render(esc, camI);
      if (ao) { ao.render(renderer, chico, chico); renderer.setRenderTarget(null); renderer.autoClear = false; capa.render(renderer); } renderer.autoClear = au;
    } };
  return motor;
}
