/* Carga compartida de la cartografía mundial (d3-geo, topojson y el atlas): la usan el globo de «Fuera del mapa» y el mapa de visitas.
   window.GEO() devuelve siempre la misma promesa, así nada se descarga dos veces. */
(function () {
  let p = null;
  // versiones fijas con Subresource Integrity: si el CDN sirve otro archivo, el navegador no lo ejecuta
  const CDN = [
    ["https://cdn.jsdelivr.net/npm/d3-array@3.2.4/dist/d3-array.min.js", "sha384-VpKMdU+TlpggHFip46tJ/xkFUs8NFBwLqUMo3+3uiu411lU6eUQYsHVU+JFpA5ja"],
    ["https://cdn.jsdelivr.net/npm/d3-geo@3.1.1/dist/d3-geo.min.js", "sha384-VNiKRUXp0MmglFfqDwkfuk+Y78C3WTJShdKSaFwOacLR3UmamxHIJLBTD3BadIXD"],
    ["https://cdn.jsdelivr.net/npm/topojson-client@3.1.0/dist/topojson-client.min.js", "sha384-Ukv1p/xTma6P4/2bY5KzWBw+ydSpXmhCMtyciIQVDJ1RmOxtCYNMF1uXT9T63H67"],
  ];
  const ATLAS = "https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-110m.json";
  const ATLAS_SRI = "sha384-yOCJ+8ShBm8UDqtAVtAvxTDDf4gXo5edxl/YG0FmVC5OTmqVLl7utuVGBDEeZWHf";
  const load = ([src, sri]) => new Promise((ok, ko) => { const s = document.createElement("script"); s.src = src; s.integrity = sri; s.crossOrigin = "anonymous"; s.referrerPolicy = "no-referrer"; s.onload = ok; s.onerror = ko; document.head.appendChild(s); });
  window.GEO = function () {
    if (!p) p = (async () => { for (const s of CDN) await load(s); return fetch(ATLAS, { integrity: ATLAS_SRI, referrerPolicy: "no-referrer" }).then(r => r.json()); })().catch(e => { p = null; throw e; });
    return p;
  };
})();
