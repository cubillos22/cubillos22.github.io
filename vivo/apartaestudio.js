// Visor del apartaestudio de muestra. Los datos salen de tools/apto_generico.py: no se editan a mano.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ---------- idioma ----------
const EN = new URLSearchParams(location.search).get('lang') === 'en', I = EN ? 1 : 0, $ = id => document.getElementById(id);
const T = EN ? {
  kicker: 'Sample project · 2026', title: 'A studio flat you can walk through before furnishing it',
  lead: 'Drag to rotate, scroll or pinch to zoom. Tap a part to see what it is.',
  aviso: 'The project name and the details that identified it have been changed. This is my own design, not sales material from a builder.',
  sVistas: 'Views', sLuz: 'Light and layers', dia: 'Day', noche: 'Night', medidas: 'Measurements', mezz: 'Mezzanine', sMuro: 'Wall colour, lower half', sAlta: 'Upper walls and ceiling', sPiso: 'Floor',
  lim: 'Measurements are approximate: they are not for construction or for selling a unit. Walls, doors and services are checked on site.',
  cred: 'Furniture credits', credTxt: 'The design, the built-in furniture and the viewer are mine. These models are by other people, under CC BY 4.0; I adapted their scale, colour, parts and weight.',
  cc0: 'There are also models and woods from Poly Haven, concrete from ambientCG, and two works from the Cleveland Museum of Art: Portrait Head of a Youth (1st century) and Twilight in the Wilderness, by F. E. Church (1860). All CC0.' } : {};
if (EN) {
  document.documentElement.lang = 'en'; document.title = 'Studio flat in 3D, sample project · Miguel Cubillos'; $('msg').textContent = 'Loading the studio flat…';
  document.querySelectorAll('[data-t]').forEach(e => { if (T[e.dataset.t]) e.textContent = T[e.dataset.t]; });
  $('fold').setAttribute('aria-label', 'Fold panel'); $('fichaX').setAttribute('aria-label', 'Close'); $('stage').setAttribute('aria-label', 'Studio flat in 3D');
}
const TECLA = matchMedia('(any-pointer: fine)').matches ? ' (X)' : '';                                  // en teléfono no hay teclado: sin la letra
const ABRIR = ['Abrir todo' + TECLA, 'Open everything' + TECLA], CERRAR = ['Cerrar todo' + TECLA, 'Close everything' + TECLA];
const CREDITOS = [
  [['Sofá cama, silla, colgante del salón, tapete y butacos', 'Sofa bed, chair, living room pendant, rug and bar stools'], 'Amazon Berkeley Objects (Amazon.com)', 'https://amazon-berkeley-objects.s3.amazonaws.com/index.html'],
  [['Microondas', 'Microwave'], '«Micro-ondes», boitaloran', 'https://sketchfab.com/3d-models/3e4e78ea50844879a87064c6ee021762'],
  [['Nevera', 'Fridge'], '«Refrigerator - Grey Polished Metal», Glowbox 3D', 'https://sketchfab.com/3d-models/2071bda681b642218b6829b82e4fd93b'],
  [['Lavadora y secadora', 'Washer and dryer'], '«غساله4», eyes360vr', 'https://sketchfab.com/3d-models/a2dce5767c2941988e3bd90e41ba80c9'],
  [['Bicicleta', 'Bicycle'], '«old bicycle», Jonefv', 'https://sketchfab.com/3d-models/0d4592517dd0436a8c9bcddb63099659'],
  [['Robot aspiradora', 'Robot vacuum'], '«Xiaomi Robot Mop - Automatic Vacuum Cleaner», Kaktus', 'https://sketchfab.com/3d-models/01c808d0ab9f44e184ef3005cf0fe82d'],
];
const enlace = (txt, url) => { const a = document.createElement('a'); a.href = url; a.textContent = txt; a.target = '_blank'; a.rel = 'noopener'; return a; };
const renglon = (...x) => { const li = document.createElement('li'); li.append(...x); $('creditos').append(li); };
CREDITOS.forEach(([q, quien, url]) => renglon(q[I] + ': ', enlace(quien, url)));
renglon(enlace(EN ? 'CC BY 4.0 licence' : 'Licencia CC BY 4.0', 'https://creativecommons.org/licenses/by/4.0/'));

// ---------- qué es cada pieza (manda el primer prefijo que coincide) ----------
const INFO = [
  ['N1_bici', ['Bici detrás de puertas ocultas', 'Bike behind hidden doors'], ['Cuelga en vertical de un gancho, contra el muro: ocupa el fondo de un clóset.', 'It hangs upright from a hook, against the wall: it takes up the depth of a wardrobe.']],
  ['N1_locker', ['Locker ventilado', 'Ventilated locker'], ['Para casco y chaqueta, cerca de la puerta y con ranuras de ventilación ocultas.', 'For a helmet and jacket, near the door, with hidden ventilation slots.']],
  ['N1_ropas', ['Zona de ropas', 'Laundry'], ['Lavadora y secadora en torre, detrás de una puerta del color del muro.', 'Stacked washer and dryer behind a door in the wall colour.']],
  ['N1_lavadora', ['Lavadora', 'Washer']], ['N1_secadora', ['Secadora', 'Dryer']],
  ['N1_nevera_puerta_congelador', ['Puerta del congelador', 'Freezer door']], ['N1_nevera_puerta', ['Puerta de la nevera', 'Fridge door']],
  ['N1_nevera', ['Nevera y microondas', 'Fridge and microwave'], ['Apilados en un nicho, con un gabinete arriba que abre con pistón.', 'Stacked in a niche, with a lift-up cabinet above.']],
  ['N1_microondas', ['Microondas', 'Microwave']],
  ['N1_puerta_oculta', ['Puerta oculta', 'Hidden door'], ['Hoja lisa del color del muro, sin manija: se abre empujando.', 'Flat panel in the wall colour with no handle: push to open.']],
  ['N1_nicho', ['Nicho de llegada', 'Entrance niche'], ['Repisas con luz para llaves y correo junto a la puerta.', 'Lit shelves for keys and post next to the door.']],
  ['N1_galeria_cajon', ['Cajón para llaves', 'Drawer for keys'], ['Sale 35 cm hacia el pasillo.', 'It comes out 35 cm into the hallway.']],
  ['N1_galeria', ['Nichos de la entrada', 'Entrance display'], ['Nichos iluminados para objetos propios.', 'Lit niches for personal objects.']],
  ['N1_espejo', ['Espejo con bisagras', 'Hinged mirror'], ['De cuerpo entero; por detrás guarda cosas delgadas.', 'Full length; it hides slim storage behind it.']],
  ['N1_butacos', ['Butacos', 'Bar stools'], ['Entran bajo el voladizo de la barra para dejar el paso libre.', 'They tuck under the bar overhang to keep the walkway clear.']],
  ['N1_barra_sonido', ['Barra de sonido', 'Soundbar']],
  ['N1_barra', ['Barra conectada', 'Kitchen bar'], ['Al mismo nivel del mesón, para que también sirva de mesón. Seis cajones hacia la cocina.', 'At worktop height, so it works as a worktop too. Six drawers face the kitchen.']],
  ['N1_cafe', ['Estación de café', 'Coffee station'], ['En fila contra el muro, al lado de la cocina.', 'In a row against the wall, next to the kitchen.']],
  ['N1_lavavajillas', ['Lavavajillas de 45 cm', '45 cm dishwasher'], ['Panelado: cerrado se ve como un mueble más.', 'Panelled: when closed it looks like another cabinet.']],
  ['N1_cocina', ['Cocina', 'Kitchen'], ['Inducción de dos zonas, mesón en piedra negra, roble claro y azulejo hexagonal en negro, café y arena.', 'Two-zone induction hob, black stone worktop, light oak and hexagonal tiles in black, brown and sand.']],
  ['N1_colgante_salon', ['Lámpara de la doble altura', 'Double-height pendant']],
  ['N1_colgante', ['Tres lámparas colgantes', 'Three pendant lamps'], ['A distinta altura sobre la barra.', 'At different heights above the bar.']],
  ['N1_hongo', ['Lámpara de mesa', 'Table lamp']],
  ['N1_arco', ['Lámpara de arco', 'Arc lamp'], ['Para leer en el sillón.', 'For reading in the armchair.']],
  ['N1_escalera', ['Escalera', 'Stairs'], ['Lámina negra, huella en roble, malla perforada como baranda y luz en cada escalón.', 'Black sheet metal, oak treads, a perforated screen as railing and light on every step.']],
  ['N1_estudio', ['Estudio bajo el mezzanine', 'Study under the mezzanine'], ['Escritorio de muro a muro, con un cajón más bajo la escalera.', 'Wall-to-wall desk, with one more drawer under the stairs.']],
  ['N1_robot', ['Garaje del robot', 'Robot garage'], ['El robot aspiradora vive bajo la escalera y pasa por debajo del sofá.', 'The robot vacuum lives under the stairs and fits under the sofa.']],
  ['N1_sofa', ['Sofá cama', 'Sofa bed'], ['Abre hacia el televisor sin mover la barra.', 'It opens towards the TV without moving the bar.']],
  ['N1_cojin', ['Cojines', 'Cushions']],
  ['N1_sillon', ['Sillón con otomana', 'Armchair with ottoman'], ['En la esquina de la ventana.', 'In the window corner.']],
  ['N1_mesa', ['Mesa de centro', 'Coffee table'], ['64 cm de diámetro: deja 59 cm de paso frente al televisor.', '64 cm across: it leaves a 59 cm walkway in front of the TV.']], ['N1_tapete', ['Tapete', 'Rug']], ['N1_planta', ['Planta', 'Plant']], ['N1_libros', ['Libros', 'Books']],
  ['N1_mueble_tv', ['Mueble flotante', 'Floating unit'], ['Flota a 22 cm del piso, con dos frentes que bajan.', 'It floats 22 cm above the floor, with two drop-down fronts.']],
  ['N1_muro_tv_tablas', ['Muro en roble negro', 'Black oak wall'], ['Tablas verticales de 18 cm. Detrás van los cables, y el televisor queda a ras.', 'Vertical 18 cm boards. The cables run behind them and the TV sits flush.']],
  ['N1_muro_tv', ['Muro técnico', 'Service wall'], ['Esconde los cables y deja el televisor a ras.', 'It hides the cables and sets the TV flush.']],
  ['N1_tv', ['Televisor tipo cuadro', 'Picture-frame TV'], ['Apagado muestra un paisaje de F. E. Church, de 1860.', 'When it is off it shows a landscape by F. E. Church from 1860.']],
  ['N1_consola', ['Consola', 'Console']], ['N1_control', ['Control', 'Controller']], ['N1_subwoofer', ['Subwoofer', 'Subwoofer']], ['N1_router', ['Router', 'Router']],
  ['N1_cortina', ['Cortinas verde botella', 'Bottle green curtains'], ['De piso a techo, a los dos lados de la ventana.', 'Floor to ceiling, on both sides of the window.']],
  ['N1_arte_mapa', ['Mapa con curvas de nivel', 'Contour map'], ['Arte original: el terreno es inventado.', 'Original art: the terrain is made up.']],
  ['N1_arte_luz', ['Luz de cuadro', 'Picture light'], ['Barra negra con luz cálida hacia abajo.', 'Black bar with warm light pointing down.']],
  ['N1_arte', ['Escultura en blanco y negro', 'Black and white sculpture'], ['Cabeza de un joven, siglo I. Foto del Cleveland Museum of Art, de uso libre (CC0).', 'Portrait Head of a Youth, 1st century. Photo by the Cleveland Museum of Art, free to use (CC0).']],
  ['N1_bano_sanitario', ['Sanitario suspendido', 'Wall-hung toilet'], ['Pieza genérica.', 'Generic part.']],
  ['N1_bano_muro', ['Muro técnico del baño', 'Bathroom service wall'], ['Dos nichos con luz sobre el sanitario.', 'Two lit niches above the toilet.']],
  ['N1_bano', ['Baño', 'Bathroom'], ['Microcemento gris oscuro, mueble flotante y ducha con división en cuadrícula negra.', 'Dark grey microcement, a floating vanity and a black-grid shower screen.']],
  ['N1_LED', ['Luz indirecta', 'Indirect light'], ['Cinta cálida escondida.', 'Hidden warm LED strip.']],
  ['N1_pintura', ['Pintura en bloque', 'Colour block'], ['Negro mate hasta la línea del mezzanine. Cambia el color en el panel.', 'Matt black up to the mezzanine line. Change the colour in the panel.']],
  ['N1_tomas', ['Toma propuesta', 'Proposed socket'], ['Ubicación propuesta, sin revisar en sitio.', 'Proposed position, not checked on site.']],
  ['N2_cama_cajon', ['Cajones bajo la cama', 'Drawers under the bed'], ['Salen 45 cm hacia la zona de vestir.', 'They come out 45 cm towards the dressing area.']],
  ['N2_cama', ['Cama de 1,40 m', '1.40 m bed'], ['Con cajones debajo y cabecero tapizado.', 'With drawers below and an upholstered headboard.']],
  ['N2_cabecero', ['Cabecero tapizado', 'Upholstered headboard']], ['N2_lectura', ['Lámpara de lectura', 'Reading lamp']], ['N2_mesas', ['Mesas de noche flotantes', 'Floating bedside tables']],
  ['N2_tenis', ['Colección de tenis', 'Sneaker collection'], ['Modelos propios, sin logos.', 'My own models, with no logos.']], ['N2_gorra', ['Gorras', 'Caps']],
  ['N2_vitrina', ['Vitrina', 'Display case'], ['Puertas corredizas de vidrio: no quitan paso.', 'Sliding glass doors: they take no floor space.']],
  ['N2_zapatero', ['Vitrina', 'Display case'], ['Niveles con luz.', 'Lit shelves.']],
  ['N2_closet', ['Clóset corrido', 'Full-width wardrobe'], ['De piso a techo, con puertas corredizas y espejo.', 'Floor to ceiling, with sliding doors and a mirror.']],
  ['N2_baranda', ['Baranda de vidrio', 'Glass railing']], ['N2_tv', ['Televisor del dormitorio', 'Bedroom TV']],
  ['N2_mezz', ['Mezzanine', 'Mezzanine'], ['El dormitorio queda arriba, sobre la cocina y el estudio.', 'The bedroom sits above the kitchen and the study.']],
  ['N2_LED', ['Luz del dormitorio', 'Bedroom light']], ['N2_pintura', ['Pintura en bloque', 'Colour block']], ['N2_', ['Ropa de cama', 'Bedding']],
  ['MURO_S_ventana', ['Ventana de doble altura', 'Double-height window']], ['MURO_S_persiana', ['Persiana enrollable', 'Roller blind']],
  ['MURO_N_puerta', ['Puerta de entrada', 'Front door']], ['MURO_N_manija', ['Puerta de entrada', 'Front door']],
  ['MURO_E', ['Muro en microcemento gris', 'Grey microcement wall'], ['Sube de piso a techo: aclara el espacio y descansa del negro.', 'It runs from floor to ceiling: it brightens the space and gives a rest from the black.']], ['MURO_N_pintura', ['Pintura en bloque', 'Colour block']], ['MURO_S_pintura', ['Pintura en bloque', 'Colour block']],
  ['ARQ_piso_bano', ['Piso del baño', 'Bathroom floor']], ['ARQ_piso', ['Piso en tablas', 'Plank floor'], ['Cambia el tono en el panel.', 'Change the tone in the panel.']],
  ['TECHO_LED', ['Luz indirecta del cielo raso', 'Indirect ceiling light']],
  ['TECHO_cielo', ['Cielo raso', 'Ceiling'], ['Una ranura alrededor lleva la luz indirecta.', 'A gap around the edge holds the indirect light.']],
];

// ---------- escena ----------
const stage = $('stage'), canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true }); }
catch (e) { $('msg').textContent = EN ? 'This browser could not open the 3D view.' : 'Este navegador no pudo abrir el 3D.'; throw e; }
let guardado = null; try { guardado = localStorage.getItem('motion'); } catch (e) { /* sin almacenamiento */ }
const MOVIL = matchMedia('(pointer: coarse)').matches, CALMA = guardado === '0';
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, MOVIL ? 1.5 : 2));
renderer.toneMapping = THREE.AgXToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), DIA = new THREE.Color('#E7E5E0'), NOCHE = new THREE.Color('#111114');
scene.background = DIA.clone();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(renderer), 0.04).texture;
const camera = new THREE.PerspectiveCamera(42, 1, 0.03, 200), rotulos = new CSS2DRenderer({ element: $('labels') }), controls = new OrbitControls(camera, canvas);
Object.assign(controls, { enableDamping: true, dampingFactor: .08, maxDistance: 30, minDistance: .05 });
const A3 = p => new THREE.Vector3(p[0], p[2], p[1]);              // plano (x, y, z) -> three (x, z, y)
const hemi = new THREE.HemisphereLight(0xeef2fb, 0x8b7660, .55), sol = new THREE.DirectionalLight(0xfff0dc, 2.4);
sol.castShadow = true; sol.shadow.mapSize.set(MOVIL ? 1024 : 2048, MOVIL ? 1024 : 2048); sol.shadow.bias = -.0004; sol.shadow.normalBias = .02;
Object.assign(sol.shadow.camera, { left: -6, right: 6, top: 7, bottom: -7, near: .5, far: 30 });
scene.add(hemi, sol, sol.target);
let composer = null;
if (!MOVIL) {                                                     // sombras de contacto: solo en computador
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, 1, 1); ao.blendIntensity = 1;
  ao.updateGtaoMaterial({ radius: .45, distanceExponent: 1, thickness: 1, scale: 1, samples: 16, distanceFallOff: 1, screenSpaceRadius: false });
  ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 4, rings: 2, samples: 16 });
  composer.addPass(ao); composer.addPass(new OutputPass());
}
let vista = null, tocado = false, tween = null;
// el modelo se centra en el hueco que deja el panel: a la derecha en computador, arriba en el celular
function hueco() {
  const w = stage.clientWidth, h = stage.clientHeight, p = $('panel'), abierto = !p.classList.contains('min');
  const lado = abierto && w > 760 ? p.offsetWidth + 14 : 0, alto = abierto && w <= 560 ? p.offsetHeight + 10 : 0;
  return { w, h, lado, alto, aspecto: (w - lado) / (h - alto) };
}
function medir() {
  const { w, h, lado, alto } = hueco(); if (!w || !h) return;
  renderer.setSize(w, h, false); rotulos.setSize(w, h); if (composer) composer.setSize(w, h);
  camera.aspect = w / h;
  if (lado || alto) camera.setViewOffset(w, h, -lado / 2, alto / 2, w, h); else camera.clearViewOffset();
  camera.updateProjectionMatrix();
  if (vista && !tocado) ir(vista, true);
}

// ---------- acabados ----------
const malla = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#000'; for (let i = 0; i < 16; i++) g.fillRect(i % 4 * 16 + 4, (i >> 2) * 16 + 4, 9, 9);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / .048, 1 / .048); return t;
})();
// el piso es una foto de madera real: los otros tonos la aclaran o la oscurecen, sin perder la veta
const PISOS = [[['Roble cálido', 'Warm oak'], '#7a563d', [.95, .7, .52]], [['Roble claro', 'Light oak'], '#b89a7a', [2, 2.1, 2.25]], [['Nogal oscuro', 'Dark walnut'], '#49352a', [.4, .33, .29]]];
const MUROS = [[['Negro mate', 'Matt black'], '#292929'], [['Grafito', 'Graphite'], '#3d3f42'], [['Vino', 'Wine'], '#4a1f24'], [['Verde', 'Green'], '#1f3a2e'], [['Petróleo', 'Teal'], '#1d3a46'], [['Terracota', 'Terracotta'], '#7a3520']];
const ALTAS = [[['Negro mate', 'Matt black'], '#292929'], [['Blanco', 'White'], '#e6e4de']];
const VISTAS = [['axo', ['General', 'Overview']], ['axo_primer_piso', ['Primer piso', 'Lower level']], ['salon', ['Salón', 'Living room']], ['cocina', ['Cocina', 'Kitchen']], ['entrada', ['Entrada', 'Entrance']], ['galeria', ['Pasillo', 'Hallway']],
  ['estudio', ['Estudio', 'Study']], ['mezzanine', ['Mezzanine', 'Mezzanine']], ['mezz_tv', ['Cama', 'Bed']], ['bano', ['Baño', 'Bathroom']], ['salon_tv', ['Televisor', 'TV wall']]];

// ---------- carga ----------
const V = '20261222b';
async function bajar(url, total) {
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
  const lector = r.body.getReader(), partes = []; let n = 0;
  for (;;) { const { done, value } = await lector.read(); if (done) break; partes.push(value); n += value.length; $('prog').style.width = Math.min(100, n / total * 100) + '%'; }
  const u = new Uint8Array(n); let o = 0; partes.forEach(p => { u.set(p, o); o += p.length; }); return u.buffer;
}
let raiz, datos;
try {
  datos = await fetch('data/apartaestudio.json?v=' + V).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); });
  const buf = await bajar('data/apartaestudio.glb?v=' + V, datos.bytes), cargador = new GLTFLoader();
  // la CSP del sitio no deja hacer fetch() a blob:, así que las texturas se cargan como <img> (img-src sí lo permite)
  cargador.register(p => { p.textureLoader = new THREE.TextureLoader(p.options.manager); return { name: 'texturas_img' }; });
  raiz = (await cargador.parseAsync(buf, '')).scene;
} catch (e) { $('msg').textContent = EN ? 'The model could not be loaded. Reload the page to try again.' : 'No se pudo cargar el modelo. Recarga la página para intentar de nuevo.'; throw e; }
const { W, L, H } = datos.medidas;
sol.position.set(3.2, 7.5, L + 7); sol.target.position.set(1.5, 0, 3.6);
const NEUTRO = new THREE.Color('#fff1e2');       // sobre negro, una luz muy naranja vuelve café la pintura
const luces = datos.luces.map(l => { const p = new THREE.PointLight(new THREE.Color(l.c).lerp(NEUTRO, .62), 0, l.d * 1.25, 2); p.position.copy(A3(l.p)); p.userData.i = l.i; scene.add(p); return p; });
scene.add(raiz);
const grupos = { N: [], S: [], E: [], O: [], TECHO: [], N2: [] }, tocables = [], emisivos = new Set(), franja = new Set(), alta = new Set(), maderas = new Set(), todos = new Set();
const nombre = o => { let p = o; while (p && !/^(N1_|N2_|ARQ_|MURO_|TECHO_)/.test(p.name || '')) p = p.parent; return p ? p.name : ''; };
raiz.traverse(o => {
  if (!o.isMesh) return;
  const ms = Array.isArray(o.material) ? o.material : [o.material], n = nombre(o);
  ms.forEach(m => {
    if (todos.has(m)) return; todos.add(m); const q = m.name || '';
    if (q === 'Vidrio') { Object.assign(m, { transparent: true, opacity: .16, roughness: .05, metalness: 0, depthWrite: false }); m.color.set('#dfeaea'); }
    else if (q.startsWith('Persiana')) Object.assign(m, { transparent: true, opacity: .55, depthWrite: false });
    else if (q === 'Malla_perforada') { m.color.set('#141414'); Object.assign(m, { alphaMap: malla, transparent: true, side: THREE.DoubleSide, depthWrite: false }); }
    else if (q === 'Espejo') { m.metalness = 1; m.roughness = .03; m.color.set('#dddddd'); }
    if (m.sheen) m.sheenColor.multiplyScalar(.12);                // el brillo de tela del modelo, completo, blanquea las telas oscuras
    if (q === 'Pintura_franja') franja.add(m); else if (q === 'Pintura_alta') alta.add(m);
    if (q.startsWith('Roble_piso')) maderas.add(m);
    if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > .01 && m.emissiveIntensity > .02) { m.userData.e0 = m.emissiveIntensity; emisivos.add(m); }
  });
  const trans = ms.some(m => m.transparent), emi = ms.some(m => m.userData.e0 !== undefined), tela = /edredon|pie_de_cama|almohada|cojin/.test(n);
  o.castShadow = !trans && !emi && !tela; o.receiveShadow = !emi;
  if (n.startsWith('MURO_N')) grupos.N.push(o);
  else if (n.startsWith('MURO_S') || n.startsWith('N1_cortina')) grupos.S.push(o);
  else if (n.startsWith('MURO_E')) grupos.E.push(o);
  else if (n.startsWith('MURO_O')) grupos.O.push(o);
  if (n.startsWith('TECHO_')) grupos.TECHO.push(o);
  if (n.startsWith('N2_')) grupos.N2.push(o);
  if (!n.includes('LED_reflejo')) tocables.push(o);
});

// ---------- medidas ----------
const est = { medidas: false, mezz: true, sinMezz: false }, cotas = [], matCota = new THREE.LineBasicMaterial({ color: 0xE2231A, depthTest: false, transparent: true });
datos.dims.forEach(d => {
  const a = A3(d.a), b = A3(d.b), v = Math.abs(b.y - a.y) > .9 * a.distanceTo(b) ? new THREE.Vector3(.06, 0, 0) : new THREE.Vector3(0, .06, 0);
  const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([a, b, a.clone().add(v), a.clone().sub(v), b.clone().add(v), b.clone().sub(v)]), matCota); l.renderOrder = 999;
  const el = document.createElement('div'); el.className = 'lbl'; el.textContent = d.t[I];
  const r = new CSS2DObject(el); r.position.copy(a.clone().add(b).multiplyScalar(.5)); scene.add(l, r); cotas.push({ l, r, n: d.n });
});
function capas() {
  const m = est.mezz && !est.sinMezz; grupos.N2.forEach(o => { o.visible = m; });
  cotas.forEach(c => { c.l.visible = c.r.visible = est.medidas && (m || c.n !== 2); }); $('mezz').setAttribute('aria-pressed', m);
}

// ---------- puertas y cajones ----------
const mov = { abierto: false, k: 0, anim: null, piezas: [], rot: [] };
const aLaVista = o => { while (o) { if (!o.visible) return false; o = o.parent; } return true; };
function preparar() {
  if (mov.piezas.length) return;
  raiz.updateMatrixWorld(true); const caja = new THREE.Box3(), hay = new Set();
  datos.moviles.forEach(m => {
    const o = raiz.getObjectByName(m.n); if (!o || !o.parent) return;
    caja.setFromObject(o); if (caja.isEmpty()) return;
    const c = caja.getCenter(new THREE.Vector3()), gira = m.tipo !== 'cajon' && m.eje, eje = gira ? A3(m.eje.v).normalize() : null;
    const P = gira ? A3(m.eje.p) : c.clone(), D = m.d ? A3(m.d) : new THREE.Vector3(), pv = new THREE.Object3D();
    pv.position.copy(P); raiz.add(pv); pv.updateMatrixWorld(true); pv.attach(o);
    mov.piezas.push({ o, pv, P, D, eje, ang: gira ? THREE.MathUtils.degToRad(+m.ang) : 0, g: m.g }); hay.add(m.g);
  });
  datos.grupos.forEach(g => {
    if (!hay.has(g.g)) return;
    const el = document.createElement('div'); el.className = 'lbl mov'; el.textContent = g.t[I];
    const r = new CSS2DObject(el); r.position.copy(A3(g.p)); r.visible = false; r.userData.g = g.g; scene.add(r); mov.rot.push(r);
  });
}
function posar(k) { mov.piezas.forEach(p => { p.pv.position.copy(p.P).addScaledVector(p.D, k); if (p.eje) p.pv.quaternion.setFromAxisAngle(p.eje, p.ang * k); }); }
function abrir(si) {
  preparar(); mov.abierto = si; $('abrir').setAttribute('aria-pressed', si); $('abrir').textContent = (si ? CERRAR : ABRIR)[I];
  mov.anim = { t0: performance.now(), k0: mov.k, k1: si ? 1 : 0, d: CALMA ? 1 : 750 * Math.max(.01, Math.abs((si ? 1 : 0) - mov.k)) };
  if (!tocado && datos.cams[vista + '_abierta']) ir(vista);
}
const suave = f => f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
function rotulosMov() {                                           // solo los más cercanos, para que no se encimen
  const ver = mov.k > .5, cerca = mov.rot.map(r => {
    const v = r.position.clone().project(camera);
    return { r, v, d: r.position.distanceTo(camera.position), ok: ver && v.z < 1 && Math.abs(v.x) < .85 && Math.abs(v.y) < .85 && mov.piezas.some(p => p.g === r.userData.g && aLaVista(p.o)) };
  }).filter(x => x.ok && x.d < 4).sort((a, b) => a.d - b.d).reduce((q, x) => {
    if (q.length < (MOVIL ? 2 : 3) && !q.some(k => Math.abs(k.v.x - x.v.x) < 400 / stage.clientWidth && Math.abs(k.v.y - x.v.y) < 130 / stage.clientHeight)) q.push(x); return q;
  }, []).map(x => x.r);
  mov.rot.forEach(r => { r.visible = cerca.includes(r); });
}

// ---------- luz, vistas y acabados ----------
function luz(noche) {
  $('dia').setAttribute('aria-pressed', !noche); $('noche').setAttribute('aria-pressed', noche); stage.classList.toggle('noche', noche);
  scene.background.copy(noche ? NOCHE : DIA); hemi.intensity = noche ? .05 : .4; sol.intensity = noche ? 0 : 3.4; renderer.toneMappingExposure = noche ? 1.18 : 1.12;
  todos.forEach(m => { if ('envMapIntensity' in m) m.envMapIntensity = noche ? .09 : .55; });
  emisivos.forEach(m => { m.emissiveIntensity = m.userData.e0 * (noche ? 1 : .4); });
  luces.forEach(p => { p.intensity = noche ? p.userData.i * 2.7 : 0; });
}
function ir(v, ya) {
  const c = (mov.abierto && datos.cams[v + '_abierta']) || datos.cams[v]; if (!c) return;          // con el espejo abierto, la entrada se mira desde el pasillo
  vista = v; document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vista === v));
  est.sinMezz = c.nivel === 'n1'; capas();
  const { h, alto, aspecto } = hueco(), p1 = A3(c.pos), q1 = A3(c.mira);
  const rad = Math.PI / 180, ext = (f) => 2 * Math.atan(Math.tan(f * rad / 2) * h / (h - alto)) / rad;   // el alto útil manda, no el de la ventana
  const f1 = v.startsWith('axo') ? Math.min(88, ext(aspecto < 1.35 ? Math.min(78, 46 * Math.pow(1.35 / aspecto, .8)) : 46)) : Math.min(84, ext(Math.min(78, Math.max(36, 2 * Math.atan(13 / c.lente) / rad))));
  if (ya || CALMA) { tween = null; camera.position.copy(p1); controls.target.copy(q1); camera.fov = f1; camera.updateProjectionMatrix(); controls.update(); return; }
  tween = { t0: performance.now(), p0: camera.position.clone(), p1, q0: controls.target.clone(), q1, f0: camera.fov, f1 };
}
function boton(caja, txt, fn, color) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.setAttribute('aria-pressed', 'false');
  if (color) { const i = document.createElement('i'); i.className = 'muestra'; i.style.background = color; b.append(i); }
  b.append(txt); b.onclick = () => fn(b); $(caja).append(b); return b;
}
const uno = (caja, b) => $(caja).querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
VISTAS.forEach(([v, t]) => { boton('vistas', t[I], () => { tocado = false; ir(v); }).dataset.vista = v; });
const colores = (caja, lista, mats) => lista.forEach(([t, c], i) => { const f = b => { uno(caja, b); mats.forEach(m => m.color.set(c)); }, b = boton(caja, t[I], f, c); if (!i) uno(caja, b); });
colores('muros', MUROS, franja); colores('altas', ALTAS, alta);
PISOS.forEach(([t, c, k], i) => { const f = b => { uno('pisos', b); maderas.forEach(m => m.color.setRGB(...k)); }, b = boton('pisos', t[I], f, c); if (!i) f(b); });
$('dia').onclick = () => luz(false);
$('noche').onclick = () => luz(true);
$('medidas').onclick = () => { est.medidas = !est.medidas; $('medidas').setAttribute('aria-pressed', est.medidas); capas(); };
$('mezz').onclick = () => { est.mezz = !(est.mezz && !est.sinMezz); est.sinMezz = false; capas(); };
$('abrir').onclick = () => abrir(!mov.abierto); $('abrir').textContent = ABRIR[I]; $('abrir').setAttribute('aria-keyshortcuts', 'X');
$('fold').onclick = () => { const p = $('panel'); p.classList.toggle('min'); $('fold').textContent = p.classList.contains('min') ? '+' : '–'; medir(); };
$('fichaX').onclick = () => { $('ficha').hidden = true; };

// ---------- tocar una pieza ----------
const rayo = new THREE.Raycaster(), pt = new THREE.Vector2(); let baja = null;
canvas.addEventListener('pointerdown', e => { baja = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', e => {
  if (!baja || Math.hypot(e.clientX - baja[0], e.clientY - baja[1]) > 6) return;
  const r = canvas.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); rayo.setFromCamera(pt, camera);
  const h = rayo.intersectObjects(tocables, false).find(x => aLaVista(x.object) && !(x.object.material.name === 'Vidrio' && !nombre(x.object).startsWith('N2_baranda')));
  const it = h && INFO.find(([p]) => nombre(h.object).startsWith(p));
  if (!it) { $('ficha').hidden = true; return; }
  $('ft').textContent = it[1][I]; $('fd').textContent = it[2] ? it[2][I] : ''; $('ficha').hidden = false;
});
addEventListener('keydown', e => {                                // X abre y cierra todo
  if ((e.key !== 'x' && e.key !== 'X') || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
  e.preventDefault(); abrir(!mov.abierto);
});
$('stage').addEventListener('pointerenter', () => { if (parent !== window && !document.hasFocus()) window.focus(); });   // dentro de la portada: que la tecla llegue aquí
addEventListener('keydown', e => { if (e.key === 'Escape' && parent !== window) parent.postMessage('vivo:cerrar', location.origin); });
controls.addEventListener('start', () => { tween = null; tocado = true; document.querySelectorAll('[data-vista]').forEach(b => b.setAttribute('aria-pressed', 'false')); });

// ---------- bucle ----------
luz(false); capas(); new ResizeObserver(medir).observe(stage); medir(); ir('axo', true); $('status').classList.add('fuera');
renderer.setAnimationLoop(t => {
  if (tween) {
    const k = Math.min(1, Math.max(0, (t - tween.t0) / 1000)), e = suave(k);
    camera.position.lerpVectors(tween.p0, tween.p1, e); controls.target.lerpVectors(tween.q0, tween.q1, e); camera.fov = tween.f0 + (tween.f1 - tween.f0) * e; camera.updateProjectionMatrix();
    if (k >= 1) tween = null;
  }
  if (mov.anim) { const a = mov.anim, f = Math.min(1, Math.max(0, (t - a.t0) / a.d)); mov.k = a.k0 + (a.k1 - a.k0) * suave(f); posar(mov.k); if (f >= 1) mov.anim = null; }
  controls.update(); const c = camera.position;                   // muros y techo se esconden cuando la cámara queda afuera
  grupos.N.forEach(o => { o.visible = c.z > -.05; }); grupos.S.forEach(o => { o.visible = c.z < L + .05; });
  grupos.E.forEach(o => { o.visible = c.x < W + .05; }); grupos.O.forEach(o => { o.visible = c.x > -.05; }); grupos.TECHO.forEach(o => { o.visible = c.y < H - .02; });
  if (mov.piezas.length) rotulosMov();
  if (composer) composer.render(); else renderer.render(scene, camera);
  rotulos.render(scene, camera);
});
