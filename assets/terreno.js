/* La hoja sobre la mesa: un mapa impreso que se desdobla, se levanta y recibe la luz de una ventana. WebGL2 directo, sin librerías.
   Unidades: la hoja mide 2 de ancho; x a la derecha, y al norte, z hacia arriba. Lo usan rutas.js (portada) y arma.js (mapas.html). */
(function () {
  "use strict";
  var COMUN = [
    "#version 300 es", "precision highp float; precision highp int; precision highp sampler2D;",
    "uniform mat4 uV; uniform vec4 uM; uniform vec2 uH; uniform float uK, uR, uD, uT; uniform vec3 uO, uS, uC, uA; uniform sampler2D uZ, uL, uP, uB, uG; uniform vec2 uPx;",
    "const int NP = 6;"
  ].join("\n");
  // La hoja se pliega en acordeón: tres pares de paños que se abren uno tras otro. uD = 1 cerrada, 0 abierta (queda un quiebre leve).
  var DOBLA = [
    "float ang(int par) { float t = clamp(uD * 1.7 - float(par) * .35, 0., 1.); return .02 + 1.46 * t * t * (3. - 2. * t); }",
    "vec3 dobla(vec2 p, out vec3 n) { float w = 2. * uH.x / float(NP), u = (p.x + uH.x) / w, tot = 0., x = 0.; int i = int(clamp(floor(u), 0., float(NP - 1))); float f = u - float(i);",
    " for (int k = 0; k < NP; k++) { float c = cos(ang(k / 2)) * w; if (k < i) x += c; tot += c; } float a = ang(i / 2), s = (i % 2 == 0) ? 1. : -1.; x += f * w * cos(a); n = vec3(-s * sin(a), 0., cos(a));",
    " return vec3(x - tot * .5, p.y, (s > 0. ? f : 1. - f) * w * sin(a)); }"
  ].join("\n");
  var ALT = [
    "vec2 aMapa(vec2 p) { return (p - uM.xy) / (uM.zw - uM.xy); }",
    "float alt(vec2 p) { vec2 q = aMapa(p); if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return 0.; q.y = 1. - q.y; return textureLod(uZ, q, 0.).r * uK + textureLod(uB, q, 0.).r * uR; }"
  ].join("\n");
  var LUZ = [
    "float ruido(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }",
    // la ventana: dos hojas con travesaños, borrosa por la distancia
    "float ventana(vec3 p) { vec2 e = normalize(uS.xy), q = p.xy - uS.xy / uS.z * p.z; vec2 v = vec2(dot(q, vec2(-e.y, e.x)), dot(q, e) * uS.z * 1.35) + vec2(.12, .2); vec2 c = vec2(.86, .98), f = abs(fract(v / c) - .5) * c;",
    " float b = .055 + .05 * uT, m = smoothstep(.02, .02 + b * 1.7, c.x * .5 - f.x) * smoothstep(.02, .02 + b * 1.7, c.y * .5 - f.y); float g = texture(uG, q * .13 + .3).r; return mix(.17, 1., m) * mix(.72, 1.08, smoothstep(.3, .62, g)); }",
    "float sombra(vec3 p) { if (uK + uR < .0005) return 1.; float zm = uK + uR * .6, tm = (zm - p.z) / uS.z; if (tm <= 0.) return 1.; vec2 a = p.xy, b = p.xy + uS.xy * tm; if (max(a.x, b.x) < uM.x || min(a.x, b.x) > uM.z || max(a.y, b.y) < uM.y || min(a.y, b.y) > uM.w) return 1.;",
    " float s = 1., j = ruido(gl_FragCoord.xy); for (int i = 0; i < PASOS; i++) { float t = (float(i) + .5 + j * .5) / float(PASOS); t = tm * t * t; float d = p.z + uS.z * t - alt(p.xy + uS.xy * t) + .0022 + t * .02; s = min(s, d / (.0022 + t * .075)); if (s <= 0.) return 0.; } return smoothstep(0., 1., s); }",
    "vec3 tono(vec3 c) { vec2 q = gl_FragCoord.xy * uPx - .5; c *= 1. - .55 * dot(q, q); c = c * (1. + c * .12) / (1. + c * .32) * 1.16; c = pow(max(c, 0.), vec3(1. / 2.2)); return c + (ruido(gl_FragCoord.yx + 7.) - .5) * .012; }",
    "vec3 pinta(vec3 alb, vec3 n, vec3 p, float ao, float s) { float d = max(dot(n, uS), 0.) * s * ventana(p); vec3 rebote = vec3(1.) * .10 * max(-dot(n, normalize(vec3(uS.xy, -.2))), 0.); return alb * (uA * ao * (.72 + .28 * n.z) + uC * d + uC * rebote * ao); }"
  ].join("\n");
  var S = {
    mesa: ["out vec3 P; void main() { vec2 q = vec2((gl_VertexID & 1) * 2 - 1, (gl_VertexID >> 1) * 2 - 1); P = vec3(q * 9., -.004); gl_Position = uV * vec4(P, 1.); }",
      "in vec3 P; out vec4 o; float caja(vec2 p, vec2 b) { vec2 d = abs(p) - b; return length(max(d, 0.)) + min(max(d.x, d.y), 0.); }\nuniform float uAn; void main() { float g = texture(uG, P.xy * .42).r, h = texture(uG, P.xy * 2.9 + .4).g, k = texture(uG, P.xy * 9.1).b; vec3 c = mix(vec3(.030, .030, .033), vec3(.012, .0165, .027), uT) * (.5 + g * .8 + h * .35 + k * .35);" +
      " vec2 sol = uS.xy / uS.z * .016; float d = caja(P.xy + sol, vec2(uAn, uH.y)), alto = .02 + uD * .22; float con = smoothstep(-alto * .2, alto, d) * .85 + .15; float s = min(sombra(vec3(P.xy, .0005)), con); float roce = smoothstep(0., .05 + uD * .1, caja(P.xy, vec2(uAn, uH.y))); vec3 n = normalize(vec3((h - .5) * .25, (k - .5) * .25, 1.)); o = vec4(tono(pinta(c, n, P, mix(.45, 1., roce), s)), 1.); }"],
    hoja: ["out vec3 P, N; out vec2 U; void main() { int c = gl_VertexID / 6, v = gl_VertexID % 6; vec2 q = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5); vec2 p = vec2(mix(-uH.x, uH.x, (float(c) + q.x) / 48.), mix(-uH.y, uH.y, q.y)); vec3 n; P = dobla(p, n); N = n; U = p; gl_Position = uV * vec4(P, 1.); }",
      "in vec3 P, N; in vec2 U; out vec4 o; void main() { vec2 q = aMapa(U); if (q.x > 0. && q.y > 0. && q.x < 1. && q.y < 1.) discard; vec2 t = U / uH * .5 + .5; t.y = 1. - t.y; vec3 a = texture(uP, t).rgb; a *= a; float w = 2. * uH.x / 6., d = abs(fract((U.x + uH.x) / w + .5) - .5) * w; a *= 1. - .10 * smoothstep(.006, 0., d) * step(.01, abs(abs(U.x) - uH.x)); vec3 n = N; if (!gl_FrontFacing) { a = vec3(.8); n = -n; } a *= .965 + .05 * texture(uG, U * 3.1).b; o = vec4(tono(pinta(a, n, P, 1., sombra(P))), 1.); }"],
    // relieve: una tira por fila
    tierra: ["uniform ivec2 uN; out vec3 P; out vec2 U, Q; out float Zr; void main() { ivec2 c = ivec2(gl_VertexID >> 1, gl_InstanceID + (gl_VertexID & 1)); Q = vec2(c) / vec2(uN - 1); U = vec2(mix(uM.x, uM.z, Q.x), mix(uM.w, uM.y, Q.y)); vec3 n; P = dobla(U, n); Zr = textureLod(uZ, Q, 0.).r; P.z += Zr * uK; gl_Position = uV * vec4(P, 1.); }",
      "in vec3 P; in vec2 U, Q; in float Zr; out vec4 o; uniform sampler2D uE; uniform float uI; void main() { vec4 e = texture(uE, Q); vec3 n = normalize(vec3(-e.gb * uK, 1.)); float w = 2. * uH.x / 6., u = (U.x + uH.x) / w; n = normalize(n + vec3((fract(u * .5) < .5 ? -1. : 1.) * .02, 0., 0.));" +
      " vec2 t = U / uH * .5 + .5; t.y = 1. - t.y; vec3 a = texture(uP, t).rgb; a *= a; float k = clamp(uK / max(uKm, 1e-4), 0., 1.); vec3 m = normalize(vec3(-e.gb * uKm, 1.)); float imp = mix(.34, 1.06, clamp(dot(m, normalize(vec3(-.6, .6, .75))) * 1.12, 0., 1.)); a *= mix(mix(1.06, imp, uI), 1., k); a = mix(a, a * vec3(.93, .935, .95), k * (1. - smoothstep(.0, .5, Zr)) * .5);" +
      " float ao = mix(1., e.a, k); o = vec4(tono(pinta(a, n, P, ao, sombra(P + n * .0012))), 1.); }"],
    muro: ["uniform ivec2 uN; out vec3 P, N; void main() { int l = gl_InstanceID, m = l < 2 ? uN.x : uN.y; float f = min(float(gl_VertexID >> 1) / float(m - 1), 1.); vec2 q = l == 0 ? vec2(f, 1.) : l == 1 ? vec2(f, 0.) : l == 2 ? vec2(0., f) : vec2(1., f); N = l == 0 ? vec3(0., -1., 0.) : l == 1 ? vec3(0., 1., 0.) : l == 2 ? vec3(-1., 0., 0.) : vec3(1., 0., 0.); vec3 n; P = dobla(vec2(mix(uM.x, uM.z, q.x), mix(uM.w, uM.y, q.y)), n); P.z += (gl_VertexID & 1) == 1 ? textureLod(uZ, q, 0.).r * uK : 0.; gl_Position = uV * vec4(P, 1.); }",
      "in vec3 P, N; out vec4 o; void main() { o = vec4(tono(pinta(vec3(.74, .735, .725), N, P, .62 + .38 * smoothstep(0., .05, P.z), sombra(P + N * .003))), 1.); }"],
    // rutas: cada tramo es una cinta de pie; su alto es el número de pasadas
    cinta: ["layout(location=0) in vec4 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; layout(location=4) in vec4 aD; uniform vec4 uY, uW; uniform float uX, uF; out vec3 P, N; out float Kn; void main() { int v = gl_VertexID % 6, c = gl_VertexID / 6; vec2 q = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5);" +
      " vec2 a = mix(uM.xw, uM.zy, aP.xy), b = mix(uM.xw, uM.zy, aP.zw), d = b - a; float L = max(length(d), 1e-6); d /= L; a -= d * uX * .5; b += d * uX * .5; vec2 s = vec2(-d.y, d.x); float na = dot(aA * 255., uY) + dot(aB * 255., uW), nb = dot(aC * 255., uY) + dot(aD * 255., uW), k = mix(na, nb, q.x); Kn = k; vec2 p = mix(a, b, q.x); float vis = smoothstep(0., .35, k), w = uX * vis * (.72 + .28 * min(k / 12., 1.)), h = (k / uF) * uR + .0016 * vis;" +
      " vec2 lado = c == 0 ? s * (q.y - .5) * w : s * (c == 1 ? .5 : -.5) * w; vec3 n; P = dobla(p, n); P.xy += lado; float z = textureLod(uZ, mix(aP.xy, aP.zw, q.x), 0.).r * uK; P.z += z + (c == 0 ? h : mix(-uX * .9 * step(.0005, uK), h, q.y)); N = c == 0 ? vec3(0., 0., 1.) : vec3(s * (c == 1 ? 1. : -1.), 0.); gl_Position = uV * vec4(P, 1.); if (vis <= .001) gl_Position = vec4(2., 2., 2., 1.); gl_Position.z -= .00012 * gl_Position.w; }",
      "in vec3 P, N; in float Kn; out vec4 o; uniform float uSel; void main() { vec3 a = mix(vec3(.80, .035, .020), vec3(.60, .010, .008), clamp(Kn / 40., 0., 1.)); float s = sombra(P + vec3(0., 0., .004)); vec3 c = pinta(a, N, P, 1., mix(.35, 1., s)) + a * .20; o = vec4(tono(c), 1.); }"],
    // sombra de las cintas en el plano del mapa
    huella: ["layout(location=0) in vec4 aP; layout(location=1) in vec4 aA; layout(location=2) in vec4 aB; layout(location=3) in vec4 aC; layout(location=4) in vec4 aD; uniform vec4 uY, uW; uniform float uX, uF; out float K; void main() { int v = gl_VertexID % 6; vec2 q = vec2(v == 1 || v == 2 || v == 4, v == 2 || v == 4 || v == 5), t = uM.zw - uM.xy, a = aP.xy * t, b = aP.zw * t, d = b - a; d /= max(length(d), 1e-6); vec2 p = mix(a - d * uX * .5, b + d * uX * .5, q.x) + vec2(-d.y, d.x) * (q.y - .5) * uX * 1.5; K = mix(dot(aA * 255., uY) + dot(aB * 255., uW), dot(aC * 255., uY) + dot(aD * 255., uW), q.x) / uF; gl_Position = vec4(p / t * 2. - 1., 0., 1.); }",
      "in float K; out vec4 o; void main() { o = vec4(K, 0., 0., 1.); }"]
  };

  function mul(a, b) { var o = new Float32Array(16); for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) o[j * 4 + i] = a[i] * b[j * 4] + a[4 + i] * b[j * 4 + 1] + a[8 + i] * b[j * 4 + 2] + a[12 + i] * b[j * 4 + 3]; return o; }
  function norma(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cruz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function mezcla(a, b, t) { return a.map(function (x, i) { return x + (b[i] - x) * t; }); }

  function borroso(z, w, h, r) {                                   // media en caja, dos pasadas, para la luz ambiente
    var o = new Float32Array(z.length), q = new Float32Array(z.length), i, j, s, n = 2 * r + 1;
    for (j = 0; j < h; j++) { s = 0; for (i = -r; i <= r; i++) s += z[j * w + Math.min(w - 1, Math.max(0, i))]; for (i = 0; i < w; i++) { o[j * w + i] = s / n; s += z[j * w + Math.min(w - 1, i + r + 1)] - z[j * w + Math.max(0, i - r)]; } }
    for (i = 0; i < w; i++) { s = 0; for (j = -r; j <= r; j++) s += o[Math.min(h - 1, Math.max(0, j)) * w + i]; for (j = 0; j < h; j++) { q[j * w + i] = s / n; s += o[Math.min(h - 1, j + r + 1) * w + i] - o[Math.max(0, j - r) * w + i]; } }
    return q;
  }

  window.Terreno = function (cv, op) {
    op = op || {}; var gl = cv.getContext("webgl2", { alpha: false, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: !!op.guarda }); if (!gl) return null;
    var chico = op.chico, PR = {}, T = {}, vacio = gl.createVertexArray(), vivo = true, perdido = false;
    var e = { K: 0, Kt: 0, R: 0, Rt: 0, D: op.doblada ? 1 : 0, Dt: op.doblada ? 1 : 0, T: 0, Tt: 0, az: 0, azt: 0, el: 52, elt: 52, ds: 4, dst: 4, c: [0, 0, 0], ct: [0, 0, 0], y: [0, 0, 0, 0, 0, 0, 0, 0], yt: [0, 0, 0, 0, 0, 0, 0, 0] };
    var H = [1, .75], M = [-.9, -.6, .9, .6], KM = 100, Kmax = .15, Rmax = .1, F = 1, N = [2, 2], Z = null, ZW = 0, ZH = 0, red = null, nR = 0, sucia = true, V = null, ojo = [0, 0, 0], camara = null;

    function programa(n) {
      var f = S[n], p = gl.createProgram(), m = "uniform float uKm;\n#define PASOS " + (chico ? 24 : 48) + "\n";
      [[gl.VERTEX_SHADER, COMUN + "\n" + DOBLA + "\n" + f[0]], [gl.FRAGMENT_SHADER, COMUN + "\n" + m + ALT + "\n" + LUZ + "\n" + f[1]]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); gl.attachShader(p, s); if (op.dice && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) op.dice(n + ": " + gl.getShaderInfoLog(s)); gl.deleteShader(s); });
      gl.linkProgram(p); p.u = {}; return p;
    }
    function u(p, n) { return n in p.u ? p.u[n] : (p.u[n] = gl.getUniformLocation(p, n)); }
    function tex(n, unidad, fil, rep) { var t = T[n] || (T[n] = gl.createTexture()); gl.activeTexture(gl.TEXTURE0 + unidad); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fil || gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, rep || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, rep || gl.CLAMP_TO_EDGE); return t; }
    var UN = { uZ: 0, uE: 1, uP: 2, uB: 3, uG: 4 };

    function arma() {
      for (var n in S) PR[n] = programa(n);
      // grano de la mesa y del papel: ruido repetible en tres tamaños
      var n0 = 256, g = new Uint8Array(n0 * n0 * 4), s = 7, al = function () { s = (s * 16807) % 2147483647; return s / 2147483647; };
      [[4, 8, 16, 32], [32, 64, 128], [128, 256]].forEach(function (oct, c) { var a = new Float32Array(n0 * n0), tot = 0; oct.forEach(function (m, k) { var r = new Float32Array(m * m).map(al), p = 1 / (k + 1.3); tot += p; for (var j = 0; j < n0; j++) for (var i = 0; i < n0; i++) { var x = i * m / n0, y = j * m / n0, xi = x | 0, yi = y | 0, fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); var q = function (X, Y) { return r[(Y % m) * m + X % m]; }; a[j * n0 + i] += p * ((q(xi, yi) * (1 - fx) + q(xi + 1, yi) * fx) * (1 - fy) + (q(xi, yi + 1) * (1 - fx) + q(xi + 1, yi + 1) * fx) * fy); } }); for (var k = 0; k < a.length; k++) g[k * 4 + c] = 255 * a[k] / tot; });
      tex("G", 4, gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n0, n0, 0, gl.RGBA, gl.UNSIGNED_BYTE, g); gl.generateMipmap(gl.TEXTURE_2D);
      tex("P", 2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([245, 245, 243, 255]));
      tex("B", 3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.HALF_FLOAT, new Uint16Array(1));
      tex("Z", 0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.HALF_FLOAT, new Uint16Array(1));
      tex("E", 1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      if (Z) alturas.apply(null, Z); if (red) rutas.apply(null, red); if (papel.c) papel(papel.c);
    }

    // alturas en metros (fila 0 al norte); marco = [x0, y0, x1, y1] en la hoja; km = ancho real del marco
    function alturas(z, w, h, km, op2) {
      Z = [z, w, h, km, op2]; ZW = w; ZH = h; op2 = op2 || {}; H = op2.hoja || H; M = op2.marco || M; KM = km; var a = 1e9, b = -1e9, i, j, k; for (i = 0; i < z.length; i++) { if (z[i] < a) a = z[i]; if (z[i] > b) b = z[i]; } if (op2.base != null) a = op2.base;
      var uni = km * 1000 / (M[2] - M[0]), d = Math.max(b - a, 1), q = new Float32Array(z.length), ex = op2.exagera || Math.max(1, Math.min(12, (op2.alto || .16) * uni / d)); Kmax = d / uni * ex; T.ex = ex; T.min = a; T.max = b;
      for (i = 0; i < q.length; i++) q[i] = Math.max(0, (z[i] - a) / d);
      var b1 = borroso(borroso(q, w, h, 3), w, h, 3), b2 = borroso(borroso(q, w, h, 14), w, h, 14), E = new Float32Array(w * h * 4), dx = (M[2] - M[0]) / w, dy = (M[3] - M[1]) / h;
      for (j = 0; j < h; j++) for (i = 0; i < w; i++) { k = j * w + i; E[k * 4] = q[k]; E[k * 4 + 1] = (q[j * w + Math.min(w - 1, i + 1)] - q[j * w + Math.max(0, i - 1)]) / (2 * dx); E[k * 4 + 2] = (q[Math.max(0, j - 1) * w + i] - q[Math.min(h - 1, j + 1) * w + i]) / (2 * dy); E[k * 4 + 3] = Math.max(.3, Math.min(1.08, 1 - 9 * Kmax * (b1[k] - q[k]) / .16 * 1.1 - 3.2 * Kmax / .16 * (b2[k] - q[k]))); }
      tex("Z", 0); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, q);
      var mip = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"); tex("E", 1, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.FLOAT, E); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
      T.q = q; var f = chico ? 300 : 620; N = [Math.min(w, f), Math.min(h, Math.round(f * h / w))]; e.Kt = e.K = Math.min(e.K, Kmax); sucia = true; pide();
    }
    function papel(c) { papel.c = c; tex("P", 2, gl.LINEAR_MIPMAP_LINEAR); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); var x = gl.getExtension("EXT_texture_filter_anisotropic"); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, chico ? 4 : 8); pide(); }
    // tramos: Uint16 x4 (a, b en 0..65535 del marco, y hacia el sur) y Uint8 x16 (pasadas por año en a y en b)
    function rutas(P, C, tope, alto) {
      if (red && red.vao) { gl.deleteVertexArray(red.vao); gl.deleteFramebuffer(red.fb); red.b.forEach(function (x) { gl.deleteBuffer(x); }); }
      red = [P, C, tope, alto]; red.b = [gl.createBuffer(), gl.createBuffer()]; nR = P.length / 4; F = tope; Rmax = alto || .1; var v = red.vao = gl.createVertexArray(); gl.bindVertexArray(v);
      gl.bindBuffer(gl.ARRAY_BUFFER, red.b[0]); gl.bufferData(gl.ARRAY_BUFFER, P, gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, true, 0, 0); gl.vertexAttribDivisor(0, 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, red.b[1]); gl.bufferData(gl.ARRAY_BUFFER, C, gl.STATIC_DRAW); for (var i = 0; i < 4; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.UNSIGNED_BYTE, true, 16, i * 4); gl.vertexAttribDivisor(1 + i, 1); } gl.bindVertexArray(null);
      var w = chico ? 1024 : 2048, h = Math.round(w * (M[3] - M[1]) / (M[2] - M[0])); tex("B", 3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, w, h, 0, gl.RED, gl.UNSIGNED_BYTE, null); red.fb = red.fb || gl.createFramebuffer(); red.t = [w, h]; gl.bindFramebuffer(gl.FRAMEBUFFER, red.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, T.B, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); sucia = true; pide();
    }

    function sol() { var t = e.T, az = (-58 - 14 * t) * Math.PI / 180, el = (50 - 35 * t) * Math.PI / 180; return norma([Math.sin(az) * Math.cos(el), Math.cos(az) * Math.cos(el) * (1 - .55 * t), Math.sin(el)]); }
    function pon(p) {
      gl.useProgram(p); var s = sol(), t = e.T, c = mezcla([1.42, 1.41, 1.38], [3.05, 1.86, .88], t), a = mezcla([.30, .315, .345], [.25, .205, .20], t);
      gl.uniformMatrix4fv(u(p, "uV"), false, V); gl.uniform4fv(u(p, "uM"), M); gl.uniform2fv(u(p, "uH"), H); gl.uniform1f(u(p, "uK"), e.K); gl.uniform1f(u(p, "uKm"), Kmax); gl.uniform1f(u(p, "uR"), e.R); gl.uniform1f(u(p, "uD"), e.D); gl.uniform1f(u(p, "uT"), t); gl.uniform3fv(u(p, "uO"), ojo); gl.uniform3fv(u(p, "uS"), s); gl.uniform3fv(u(p, "uC"), c); gl.uniform3fv(u(p, "uA"), a); gl.uniform2f(u(p, "uPx"), 1 / cv.width, 1 / cv.height); gl.uniform2i(u(p, "uN"), N[0], N[1]); gl.uniform4fv(u(p, "uY"), e.y.slice(0, 4)); gl.uniform4fv(u(p, "uW"), e.y.slice(4)); gl.uniform1f(u(p, "uX"), T.grueso || .006); gl.uniform1f(u(p, "uF"), F); gl.uniform1f(u(p, "uI"), op.plana ? 0 : 1);
      for (var k in UN) gl.uniform1i(u(p, k), UN[k]); return p;
    }
    function ancho() { var w = 2 * H[0] / 6, t = 0; for (var k = 0; k < 6; k++) { var x = Math.max(0, Math.min(1, e.D * 1.7 - (k >> 1) * .35)); t += Math.cos(.02 + 1.46 * x * x * (3 - 2 * x)) * w; } return t / 2; }
    function vista() {
      var as = cv.width / Math.max(1, cv.height), fv = (op.fov || 30) * Math.PI / 180, f = 1 / Math.tan(fv / 2), n = .02, l = 30, P = new Float32Array([f / as, 0, 0, 0, 0, f, 0, 0, 0, 0, (l + n) / (n - l), -1, 0, 0, 2 * l * n / (n - l), 0]), a = e.az * Math.PI / 180, b = e.el * Math.PI / 180, c = e.c, o, m = c;
      if (camara) { o = camara.o; m = camara.m; } else o = [c[0] + Math.sin(a) * Math.cos(b) * e.ds, c[1] - Math.cos(a) * Math.cos(b) * e.ds, c[2] + Math.sin(b) * e.ds];
      var z = norma([o[0] - m[0], o[1] - m[1], o[2] - m[2]]), x = norma(cruz([0, 0, 1], z)), y = cruz(z, x), Q = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -(x[0] * o[0] + x[1] * o[1] + x[2] * o[2]), -(y[0] * o[0] + y[1] * o[1] + y[2] * o[2]), -(z[0] * o[0] + z[1] * o[1] + z[2] * o[2]), 1]);
      ojo = o; T.eje = [x, y, z, f, as]; V = mul(P, Q); if (op.corre) { var dx = op.corre(); V = mul(new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, dx[0], dx[1], 0, 1]), V); }
    }
    function dibuja() {
      vista();
      if (red && (sucia || e.R > 0)) { if (sucia) { gl.bindFramebuffer(gl.FRAMEBUFFER, red.fb); gl.viewport(0, 0, red.t[0], red.t[1]); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, null); pon(PR.huella); gl.bindVertexArray(red.vao); gl.enable(gl.BLEND); gl.blendEquation(gl.MAX); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, nR); gl.disable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.bindFramebuffer(gl.FRAMEBUFFER, null); sucia = false; } }
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.Z); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.E); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, T.P); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, T.B); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, T.G);
      gl.viewport(0, 0, cv.width, cv.height); gl.enable(gl.DEPTH_TEST); gl.clearColor(.03, .03, .03, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.bindVertexArray(vacio);
      gl.uniform1f(u(pon(PR.mesa), "uAn"), ancho()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); pon(PR.hoja); gl.drawArrays(gl.TRIANGLES, 0, 288);
      if (Z) { pon(PR.tierra); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, N[0] * 2, N[1] - 1); if (e.K > .0005) { pon(PR.muro); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, Math.max(N[0], N[1]) * 2, 4); } }
      if (red && e.y.some(function (v) { return v > .001; })) { pon(PR.cinta); gl.bindVertexArray(red.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, 18, nR); } gl.bindVertexArray(null);
    }

    /* ---------- animación: solo se dibuja cuando algo cambia ---------- */
    var cuadro = 0, antes = 0, activo = false, lentos = 0, escala = Math.min(devicePixelRatio || 1, chico ? 1.6 : 1.75);
    function talla() { var w = Math.max(2, Math.round(cv.clientWidth * escala)), h = Math.max(2, Math.round(cv.clientHeight * escala)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
    function hacia(a, b, v, dt) { var d = b - a; return Math.abs(d) < 1e-4 * (1 + Math.abs(b)) ? b : a + d * (1 - Math.exp(-v * dt)); }
    function paso(t) {
      cuadro = 0; if (!vivo || perdido) return; var dt = Math.min(.05, antes ? (t - antes) / 1000 : .016), mv = false, k, v = T.vel || 4.2; antes = t; if (op.quieto && op.quieto()) dt = 9;
      [["K", "Kt", v], ["R", "Rt", v], ["D", "Dt", 2.4], ["T", "Tt", 3], ["az", "azt", 7], ["el", "elt", 7], ["ds", "dst", 4.5]].forEach(function (q) { var a = e[q[0]]; e[q[0]] = hacia(a, e[q[1]], q[2], dt); if (e[q[0]] !== a) mv = true; });
      for (k = 0; k < 3; k++) { var a = e.c[k]; e.c[k] = hacia(a, e.ct[k], 4.5, dt); if (e.c[k] !== a) mv = true; } for (k = 0; k < 8; k++) { var b = e.y[k]; e.y[k] = hacia(b, e.yt[k], 5, dt); if (e.y[k] !== b) { mv = true; sucia = true; } }
      if (op.cada && op.cada(t, dt)) mv = true; talla(); dibuja(); if (op.tras) op.tras();
      if (mv && dt < 1) { if (dt > .034) { if (++lentos > 14 && escala > .8) { escala *= .84; lentos = 0; } } else if (lentos) lentos--; }
      if (mv && activo) pide(); else antes = 0;
    }
    function pide() { if (!cuadro && vivo && activo && !perdido) cuadro = requestAnimationFrame(paso); }
    cv.addEventListener("webglcontextlost", function (x) { x.preventDefault(); perdido = true; }); cv.addEventListener("webglcontextrestored", function () { perdido = false; var q = T.q, g = T.grueso, vv = T.vel; T = { q: q, grueso: g, vel: vv }; vacio = gl.createVertexArray(); if (red) red.fb = null; arma(); pide(); });
    if (window.ResizeObserver) new ResizeObserver(function () { pide(); }).observe(cv);
    arma();

    /* ---------- del plano a la pantalla y de la pantalla al terreno ---------- */
    function altura(x, y) { if (!T.q) return 0; var i = (x - M[0]) / (M[2] - M[0]) * ZW - .5, j = (M[3] - y) / (M[3] - M[1]) * ZH - .5; if (i < -1 || j < -1 || i > ZW || j > ZH) return 0; i = Math.max(0, Math.min(ZW - 1.001, i)); j = Math.max(0, Math.min(ZH - 1.001, j)); var a = i | 0, b = j | 0, f = i - a, g = j - b, q = T.q, w = ZW; return (q[b * w + a] * (1 - f) + q[b * w + a + 1] * f) * (1 - g) + (q[(b + 1) * w + a] * (1 - f) + q[(b + 1) * w + a + 1] * f) * g; }
    function pantalla(x, y, z) { var w = V[3] * x + V[7] * y + V[11] * z + V[15]; return [((V[0] * x + V[4] * y + V[8] * z + V[12]) / w * .5 + .5) * cv.clientWidth, (.5 - (V[1] * x + V[5] * y + V[9] * z + V[13]) / w * .5) * cv.clientHeight, w]; }
    function tapado(x, y, z) { if (e.K < .001) return false; var d = [ojo[0] - x, ojo[1] - y, ojo[2] - z], l = Math.hypot(d[0], d[1], d[2]), n = 40, m = Math.min(1, (e.K * 1.05 - z) / Math.max(1e-4, d[2])); for (var i = 1; i <= n; i++) { var t = m * i / n; if (t * l < .012) continue; if (altura(x + d[0] * t, y + d[1] * t) * e.K > z + d[2] * t + .002) return true; } return false; }

    return {
      e: e, gl: gl, alturas: alturas, papel: papel, rutas: rutas, pide: pide, altura: altura, pantalla: pantalla, tapado: tapado, T: T,
      activo: function (v) { activo = v; if (v) { antes = 0; pide(); } }, relieve: function (v) { e.Kt = Kmax * v; pide(); }, alzaRutas: function (v) { e.Rt = Rmax * v; pide(); }, tarde: function (v) { e.Tt = v; pide(); }, abre: function (v) { e.Dt = 1 - v; pide(); }, anios: function (v) { e.yt = v.slice(); pide(); },
      camara: function (c) { camara = c; pide(); }, exagera: function () { return T.ex; }, tope: function () { return Kmax; }, marco: function () { return M; }, ya: function () { e.K = e.Kt; e.R = e.Rt; e.D = e.Dt; e.T = e.Tt; e.az = e.azt; e.el = e.elt; e.ds = e.dst; e.c = e.ct.slice(); e.y = e.yt.slice(); sucia = true; pide(); },
      suelta: function () { vivo = false; var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
  };
})();
