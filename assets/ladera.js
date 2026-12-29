/* Mapa de amenaza por deslizamiento de Bogotá (IDIGER, 2016), por zonas: vivo/data/ladera/. Lo escribe tools/cuadra/ladera.py; no se edita a mano.
   LADERA(x0, y0, x1, y1, pide) devuelve los polígonos que tocan ese rectángulo, de la clase más baja a la más alta: {c: 1 baja, 2 media, 3 alta; R: anillos en grados}.
   Al sur de los 4,40 grados no hay zonas guardadas: ahí le pregunta a la ciudad con la función pide de la página. */
(() => {
"use strict";
const Z = {"x":-74.46,"y":4.86,"p":0.02,"s":4.4,"o":-73.98,"z":["12_21","12_22","13_13","13_16","13_17","13_18","13_19","13_20","13_21","13_22","14_13","14_14","14_15","14_16","14_17","14_18","14_19","14_20","14_21","14_22","15_13","15_14","15_15","15_16","15_17","15_18","15_19","15_20","15_21","15_22","16_14","16_15","16_16","16_17","16_18","16_19","16_20","16_21","16_22","17_14","17_15","17_16","17_17","17_18","17_19","17_20","17_21","17_22","18_13","18_14","18_15","18_16","18_17","18_18","18_19","18_20","18_5","18_6","18_7","19_10","19_11","19_12","19_13","19_14","19_15","19_16","19_17","19_18","19_19","19_3","19_4","19_5","19_6","19_7","20_10","20_11","20_12","20_13","20_14","20_15","20_16","20_17","20_18","20_8","20_9","21_1","21_10","21_11","21_12","21_13","21_14","21_15","21_16","21_2","21_3","21_4","21_5","21_6","21_7","21_8","21_9","22_1","22_10","22_11","22_12","22_13","22_14","22_15","22_2","22_3","22_4","22_5","22_6","22_7","22_8","22_9","23_11","23_12","23_13"]}, HAY = new Set(Z.z), M = {}, D = new URL("../vivo/data/ladera/", document.currentScript.src).href;
const zona = k => M[k] || (M[k] = !HAY.has(k) ? Promise.resolve([]) : fetch(D + k + ".json").then(r => { if (!r.ok) throw Error("ladera"); return r.json(); }).then(L => { const [a, b] = k.split("_"), ox = Z.x + a * Z.p, oy = Z.y - b * Z.p; return L.map(([c, ...S]) => ({ c, R: S.map(d => { const r = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; r.push([ox + x / 1e6, oy - y / 1e6]); } r.push(r[0]); return r; }) })); }).catch(e => { delete M[k]; throw e; }));
window.LADERA = async (x0, y0, x1, y1, pide) => {
  let H; if (y0 < Z.s || x0 < Z.x || x1 > Z.o || y1 > Z.y) {
    const q = { geometry: JSON.stringify({ xmin: x0, ymin: y0, xmax: x1, ymax: y1, spatialReference: { wkid: 4326 } }), geometryType: "esriGeometryEnvelope", inSR: 4326, outSR: 4326, spatialRel: "esriSpatialRelIntersects", returnGeometry: "true", geometryPrecision: 6, maxAllowableOffset: .000004, outFields: "AMENAZA" }, A = "emergencias/gestionriesgos/MapServer/", cl = t => /Alta/i.test(t) ? 3 : /Media/i.test(t) ? 2 : /Baja/i.test(t) ? 1 : 0;
    H = (await Promise.all([pide(A + 2, q), pide(A + "0", q), pide(A + 1, q)])).flat().filter(h => h.g).map(h => ({ c: cl(h.AMENAZA), R: h.g.rings }));
  } else {
    const c = x => Math.floor((x - Z.x) / Z.p), f = y => Math.floor((Z.y - y) / Z.p), P = []; for (let a = c(x0); a <= c(x1); a++) for (let b = f(y1); b <= f(y0); b++) P.push(zona(a + "_" + b));
    H = (await Promise.all(P)).flat().filter(h => { const r = h.R[0]; let a = 1 / 0, b = -1 / 0, d = 1 / 0, e = -1 / 0; for (const [x, y] of r) { if (x < a) a = x; if (x > b) b = x; if (y < d) d = y; if (y > e) e = y; } return a <= x1 && b >= x0 && d <= y1 && e >= y0; });
  }
  return H.sort((a, b) => a.c - b.c);
};
})();
