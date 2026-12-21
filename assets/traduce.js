/* Inglés para una página hecha en español (vivo/energia.html). Solo trabaja si la dirección trae ?lang=en.
   <script src="../assets/traduce.js" data-dic="../assets/en/energia.json"></script> en el <head>, después de demo.js.
   La clave es el texto con los números cambiados por #; en la traducción, # los pone en orden y $1, $2… por posición.
   Si la frase no está, prueba por partes separadas con « · », « / », «, » y «etiqueta: valor».
   Los números pasan de 1.234,5 a 1,234.5. Lo que no está en el diccionario se queda en español y se anota en window.__sinTraducir. */
(function (d, w) {
  var yo = d.currentScript, en = /[?&]lang=en\b/.test(w.location.search); if (!en) return;
  var R = d.documentElement, D = null, falta = w.__sinTraducir = new Set(), hechos = new WeakMap(), SEP = [" · ", " / ", ", "], NUM = /\d+\.\d{4,}|\d{1,3}(?:\.\d{3})+(?!\d)(?:,\d+)?|\d+(?:,\d+)?/g, LETRA = /[a-záéíóúñü]{2}/i, ATR = ["aria-label", "title", "placeholder", "alt"];
  R.lang = "en"; R.classList.add("trad"); var tope = setTimeout(ver, 2500); function ver() { clearTimeout(tope); R.classList.remove("trad"); }
  function num(s) { return /\.\d{4,}$/.test(s) ? s : s.replace(/[.,]/g, function (c) { return c === "." ? "," : "."; }); }
  function prueba(s) {                                   // devuelve la traducción o null
    if (!LETRA.test(s) || /^\s*[A-Z]{2,4}-?\d+\s*$/.test(s)) return /[A-Z]{2}/.test(s) ? s : s.replace(NUM, num);
    var n = [], k = s.replace(NUM, function (x) { n.push(num(x)); return "#"; }).replace(/\s+/g, " ").trim(), v = D[k], a = /^\s/.test(s) ? " " : "", z = /\s$/.test(s) ? " " : "", i = 0, m, x;
    if (v !== undefined) return a + (v === "=" ? k : v).replace(/\$(\d)|#/g, function (m, j) { return j ? n[j - 1] : n[i++]; }) + z;
    for (i = 0; i < SEP.length; i++) if (s.indexOf(SEP[i]) > 0) { x = s.split(SEP[i]).map(prueba); if (x.indexOf(null) < 0) return x.join(SEP[i]); }     // frases armadas por partes
    if ((m = s.match(/^(\s*[→◆·,]\s*)([^]+)$/)) || (m = s.match(/^([^:]{2,70}: ?)([^]+)$/) || 0)) { a = /[a-z]/i.test(m[1]) ? prueba(m[1]) : m[1]; x = prueba(m[2]); if (a !== null && x !== null) return a + x; }
    return null;
  }
  function tr(s) { if (!D || !s) return s; var x = prueba(s); if (x === null) { falta.add(s.replace(NUM, "#").replace(/\s+/g, " ").trim()); return s; } return x; }
  function nodo(t) { var v = t.nodeValue; if (hechos.get(t) === v || !v.trim()) return; var p = t.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return; var x = tr(v); hechos.set(t, x); if (x !== v) t.nodeValue = x; }
  function atr(e) { ATR.forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (!v || e["__" + a] === v) return; var x = tr(v); e["__" + a] = x; if (x !== v) e.setAttribute(a, x); }); }
  function todo(e) { if (e.nodeType === 3) return nodo(e); if (e.nodeType !== 1) return; atr(e); var q = d.createTreeWalker(e, 5), n; while ((n = q.nextNode())) n.nodeType === 3 ? nodo(n) : atr(n); }
  // lo que se escribe en un <canvas>
  var C = w.CanvasRenderingContext2D && w.CanvasRenderingContext2D.prototype; if (C) ["fillText", "strokeText", "measureText"].forEach(function (f) { var o = C[f]; C[f] = function (s) { arguments[0] = tr(String(s)); return o.apply(this, arguments); }; });
  var pide = fetch(yo.getAttribute("data-dic")).then(function (r) { return r.json(); });
  function ya(j) { D = j; d.title = tr(d.title); todo(d.body); w.dispatchEvent(new Event("traducido"));
    new MutationObserver(function (l) { l.forEach(function (m) { if (m.type === "childList") m.addedNodes.forEach(todo); else if (m.type === "characterData") nodo(m.target); else atr(m.target); }); }).observe(d.body, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ATR }); ver(); }
  function listo() { pide.then(ya).catch(ver); }
  d.readyState === "loading" ? d.addEventListener("DOMContentLoaded", listo) : listo();
})(document, window);
