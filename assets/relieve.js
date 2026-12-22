/* Relieve en vivo del inicio. El mismo DEM de 90 m del análisis de El Niño, sombreado en el navegador:
   la lámpara es la luz, el cursor la mueve y la sombra de las cordilleras se calcula en cada cuadro.
   Sin WebGL, con «ahorro de datos» o si algo falla, queda la imagen fija de siempre.
   La textura (assets/img/relieve-dem.webp) la arma tools/relieve_dem.py: altura, pendientes, oclusión y máscara. */
(() => {
  const d = document, html = d.documentElement;
  const map = d.querySelector(".hero-map"), still = map && map.querySelector(".lit");
  if (!map || !still) return;
  const net = navigator.connection;
  if (net && net.saveData) return;

  const ver = (d.currentScript && d.currentScript.src.match(/\?v=[^&]+/) || [""])[0];
  const SRC = "assets/img/relieve-dem" + (matchMedia("(max-width:700px)").matches ? "-m" : "") + ".webp" + ver;   // en teléfono, el mismo atlas a la mitad
  const FW = 1467, FH = 1813, ASP = FH / FW;      // encuadre de la imagen fija, para calzar con ella
  const PAD = .07;                                // margen alrededor, para la sombra que cae sobre el papel
  const TOP = 6550, WIDTH_M = 1587641;            // base + altura máxima de la textura; ancho del encuadre en metros
  const VE = 10;                                  // exageración vertical, la misma para pendientes y sombras
  const calm = html.classList.contains("calm");
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const VS = "attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}";
  const FS = `precision highp float;
varying vec2 v;
uniform sampler2D T;
uniform vec2 pad;
uniform vec3 lamp;
uniform vec3 k;                                   // escala de altura, exageración, alcance de la lámpara
uniform vec2 m;                                   // tema oscuro, encendido
const float ASP=${ASP.toFixed(7)};
const float GMAX=1.2;
const vec2 G=vec2(3.,2.);
float hs(vec2 uv){                                // altura suavizada (casilla 2,1): con ella se arroja la sombra
  if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.)return 0.;
  return texture2D(T,(clamp(uv,.002,.998)+vec2(2.,1.))/G).r;
}
vec3 hyp(float e){
  vec3 c=vec3(.310,.561,.353);
  c=mix(c,vec3(.498,.682,.384),clamp(e/250.,0.,1.));
  c=mix(c,vec3(.725,.780,.478),clamp((e-250.)/350.,0.,1.));
  c=mix(c,vec3(.886,.831,.576),clamp((e-600.)/500.,0.,1.));
  c=mix(c,vec3(.847,.682,.451),clamp((e-1100.)/700.,0.,1.));
  c=mix(c,vec3(.710,.514,.341),clamp((e-1800.)/800.,0.,1.));
  c=mix(c,vec3(.561,.392,.278),clamp((e-2600.)/800.,0.,1.));
  c=mix(c,vec3(.655,.604,.565),clamp((e-3400.)/900.,0.,1.));
  c=mix(c,vec3(.965,.953,.933),clamp((e-4300.)/900.,0.,1.));
  return c;
}
float shadow(vec2 P,float z0,vec3 L,float dist){
  float lxy=max(length(L.xy),1e-4);
  vec2 dir=L.xy/lxy;float rise=L.z/lxy;
  float far=min(dist,.42);
  float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
  float s=1.;
  for(int i=0;i<28;i++){
    float t=far*pow((float(i)+.3+.7*j)/28.,1.6);
    vec2 q=P+dir*t;
    float clear=z0+rise*t-hs(vec2(q.x,q.y/ASP))*k.x;
    s=min(s,clamp(.5+clear*6./t,0.,1.));
  }
  return s;
}
void main(){
  vec2 uv=(v-pad)/(1.-2.*pad);
  vec2 P=vec2(uv.x,uv.y*ASP);
  bool inside=uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.;
  vec2 cu=clamp(uv,.002,.998);
  float mk=inside?texture2D(T,(cu+vec2(1.,1.))/G).r:0.;
  float land=smoothstep(.22,.34,mk),line=smoothstep(.7,.9,mk);
  float hv=inside?texture2D(T,cu/G).r:0.;
  float z0=hs(uv)*k.x;
  vec3 Lp=vec3(lamp.xy-P,lamp.z-z0);
  float dist=length(Lp.xy);
  vec3 L=normalize(Lp);
  float sh=mix(1.,shadow(P,z0,L,dist),m.y);
  float att=k.z>0.?1.-smoothstep(k.z*.3,k.z,dist):1.;
  vec2 c=vec2(texture2D(T,(cu+vec2(1.,0.))/G).r,texture2D(T,(cu+vec2(2.,0.))/G).r)*2.-1.;
  vec2 g=sign(c)*c*c*GMAX*k.y;
  vec3 n=normalize(vec3(-g.x,g.y,1.));
  float rel=max(dot(n,L),0.)/max(L.z,.22);
  float shade=mix(1.,clamp(1.+.85*(rel-1.),.42,1.26),m.y);
  float ao=mix(1.,texture2D(T,(cu+vec2(0.,1.))/G).r,.38);
  vec3 hy=hyp(max(hv*${TOP.toFixed(1)}-250.,0.));
  float pool=mix(1.05,mix(.26,1.08,att),m.x);
  vec3 col=hy*shade*mix(.66,1.,sh)*ao*pool;
  col=mix(col,vec3(.97)*pool,line*.85);
  float edge=clamp(min(min(v.x,1.-v.x)/pad.x,min(v.y,1.-v.y)/pad.y),0.,1.);
  float paper=(1.-land)*edge;
  float ink=(1.-sh)*.17*(1.-m.x)*paper;           // de día: la sombra del relieve cae sobre el papel
  float glow=att*sh*.055*m.x*m.y*paper;           // de noche: la lámpara alcanza a iluminar la mesa
  gl_FragColor=vec4(col*land+vec3(glow),land+ink+glow);
}`;

  let gl, cv, prog, U = {}, frame = { l: 0, t: 0, w: 1 }, ready = false, visible = true, raf = 0;
  let dark = html.dataset.theme === "dark";
  let point = null, sticky = null, scrollK = 0;
  // para capturas y video: ?luz=x,y fija la lámpara (x de 0 a 1 de oeste a este, y de 0 a 1,24 de norte a sur)
  const fixed = (new URLSearchParams(location.search).get("luz") || "").split(",").map(Number);
  if (fixed.length > 1 && fixed.every(isFinite)) sticky = [fixed[0], fixed[1]];
  const cur = { x: 1.4, y: 0, z: .5, reach: 0, dark: dark ? 1 : 0, on: 1 }, to = Object.assign({}, cur);

  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader");
    return s;
  }

  function setup(img) {
    cv = d.createElement("canvas"); cv.className = "live"; cv.setAttribute("aria-hidden", "true");
    gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: "low-power" });
    if (!gl) return false;
    const hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!hp || !hp.precision || gl.getParameter(gl.MAX_TEXTURE_SIZE) < img.naturalWidth) return false;
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
    gl.useProgram(prog);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
    for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b);
    for (const n of ["T", "pad", "lamp", "k", "m"]) U[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(U.T, 0);
    still.after(cv);
    return true;
  }

  // el lienzo ocupa exactamente el rectángulo donde cabe la imagen fija, más el margen
  function layout() {
    const bw = still.clientWidth, bh = still.clientHeight;
    if (!bw || !bh) return;
    const s = Math.min(bw / FW, bh / FH), w = FW * s, h = FH * s, pad = w * PAD;
    const cw = w + 2 * pad, ch = h + 2 * pad, dpr = Math.min(window.devicePixelRatio || 1, 2, 1500 / ch);
    cv.style.width = cw + "px"; cv.style.height = ch + "px";
    cv.style.left = still.offsetLeft + (bw - w) / 2 - pad + "px"; cv.style.top = still.offsetTop + (bh - h) / 2 - pad + "px";
    const pw = Math.max(2, Math.round(cw * dpr)), ph = Math.max(2, Math.round(ch * dpr));
    if (cv.width !== pw || cv.height !== ph) { cv.width = pw; cv.height = ph; gl.viewport(0, 0, pw, ph); }
    gl.uniform2f(U.pad, pad / cw, pad / ch);
    frame.w = w; frame.pad = pad;
    aim(); draw();
  }

  // de la pantalla al encuadre: x de 0 a 1 de oeste a este, y de 0 a ASP de norte a sur
  function local(x, y) {
    const r = cv.getBoundingClientRect(), s = r.width / cv.offsetWidth || 1;
    return [(x - r.left) / s / frame.w - PAD, (y - r.top) / s / frame.w - PAD];
  }

  function home() {
    if (dark) return [.585, .52 + scrollK * .6];
    const b = d.querySelector(".lamp .bulb");
    let p = [1.5, .05];
    if (b && b.getClientRects().length) { const r = b.getBoundingClientRect(); p = local(r.left + r.width / 2, r.top + r.height / 2); }
    let vx = p[0] - .5, vy = p[1] - ASP / 2;                     // la lámpara nunca queda encima ni demasiado lejos
    const len = Math.hypot(vx, vy) || 1, want = clamp(len, .9, 1.5), a = Math.atan2(vy, vx) + scrollK * 1.3;
    return [.5 + Math.cos(a) * want, ASP / 2 + Math.sin(a) * want];
  }

  function aim() {
    const p = point || sticky, h = home();
    to.dark = dark ? 1 : 0;
    to.reach = dark ? .5 : 0;
    to.z = dark ? .17 : .5;
    if (p && dark) { to.x = clamp(p[0], -.2, 1.2); to.y = clamp(p[1], -.2, ASP + .2); }
    else if (p) {                                                 // de día la lámpara no se aleja más de 1,5 anchos del centro
      const vx = p[0] - .5, vy = p[1] - ASP / 2, len = Math.hypot(vx, vy), f = len > 1.5 ? 1.5 / len : 1;
      to.x = .5 + vx * f; to.y = ASP / 2 + vy * f;
    }
    else { to.x = h[0]; to.y = h[1]; }
    kick();
  }

  function draw() {
    gl.uniform3f(U.lamp, cur.x, cur.y, cur.z);
    gl.uniform3f(U.k, TOP * VE / WIDTH_M, VE, cur.reach);
    gl.uniform2f(U.m, cur.dark, cur.on);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  // el avance va por tiempo y no por cuadro: en una pestaña lenta la luz llega igual de rápido
  let last = 0;
  function tick(now) {
    raf = 0;
    const dt = Math.min(1000, last ? now - last : 16);
    let moving = false;
    for (const key in cur) {
      const diff = to[key] - cur[key];
      if (Math.abs(diff) > .0015) { cur[key] += calm ? diff : diff * (1 - Math.exp(-dt / 130)); moving = true; } else cur[key] = to[key];
    }
    draw();
    if (moving && visible) { last = now; raf = requestAnimationFrame(tick); } else last = 0;
  }
  function kick() { if (ready && visible && !raf) raf = requestAnimationFrame(tick); }

  function start(img) {
    try { if (!setup(img)) return; } catch (e) { return; }
    ready = true;
    layout();
    Object.assign(cur, to);                                       // arranca con la misma luz de la imagen fija: el cambio no se nota
    draw(); map.classList.add("live-on");
    if (!calm) { const barre = [-.2, .3]; point = barre; aim(); setTimeout(() => { if (point === barre) { point = null; aim(); } }, 750); }   // la luz entra una vez desde el Pacífico
    setTimeout(layout, 1400);                                     // la lámpara termina de bajar y cambia el punto de luz

    const hero = map.closest(".hero") || map;
    addEventListener("pointermove", e => {
      if (e.pointerType === "touch") return;
      const r = hero.getBoundingClientRect(), inHero = e.clientY < r.bottom && e.clientY > r.top;
      point = inHero ? local(e.clientX, e.clientY) : null;
      if (inHero) sticky = null;
      aim();
    }, { passive: true });
    d.addEventListener("pointerleave", () => { point = null; aim(); });
    map.addEventListener("pointerdown", e => { if (e.pointerType !== "touch") return; sticky = local(e.clientX, e.clientY); aim(); }, { passive: true });
    addEventListener("scroll", () => {
      if (calm || !matchMedia("(pointer:coarse)").matches) return;
      const r = hero.getBoundingClientRect();
      scrollK = clamp(-r.top / Math.max(1, r.height), 0, 1);
      if (visible) aim();
    }, { passive: true });
    addEventListener("resize", () => { if (ready) layout(); });
    new MutationObserver(() => { const now = html.dataset.theme === "dark"; if (now !== dark) { dark = now; sticky = null; aim(); } })
      .observe(html, { attributes: true, attributeFilter: ["data-theme"] });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }).observe(map);
    cv.addEventListener("webglcontextlost", e => { e.preventDefault(); ready = false; map.classList.remove("live-on"); });
  }

  function load() {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => start(img);
    img.src = SRC;
  }
  const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 1200 }) : setTimeout(f, 300);
  if (d.readyState === "complete") idle(load); else addEventListener("load", () => idle(load), { once: true });
})();
