/* Lee una dirección colombiana escrita como sea y dice qué es cada parte: vía, cruce y placa. No consulta nada: todo pasa en el navegador.
   leer("Cll. 11 No. 4 - 14") → { ok, corta: "CL 11 4 14", clave, partes: [{ k, i, j }], ... }. Lo usa vivo/direcciones.js y las pruebas (tools/lab/v55/leer_direccion.mjs), que lo comparan con las direcciones de 25.789 colegios. */
const pares = (k, s) => s.split(" ").map(x => [x, k]);
const TIPO = new Map([
  ...pares("KR", "KR CARRERA CRA CR KRA K KARRERA CARR CRR CARERA CRRA CARRERRA CARREA CAR KRR KRRA KA KAR CARREAR"),   // las 13 primeras son las que aparecen en la lista oficial de colegios
  ...pares("CL", "CL CALLE CLL C CLLE CLE CALL CAL CALLES CALE CAYE"), ...pares("DG", "DG DIAGONAL DIAG DIA DIAGO DGL DIG D"), ...pares("TV", "TV TRANSVERSAL TRANSV TRANS TRV TRANVERSAL TR TRAN TRANV TRANSVERSA TRVS TRASVERSAL TRAV TVS TVL TRSV TRNSV T"),
  ...pares("AV", "AV AVENIDA AVDA AVE AVD AVN AVEN"), ["AC", "AC"], ["AK", "AK"], ...pares("CQ", "CQ CIRCULAR CIR CIRC CRC CQR"), ...pares("AU", "AU AUTOPISTA AUTOP AUT AUTO")]);
const LARGA = { KR: ["Carrera", "Carrera"], CL: ["Calle", "Calle"], DG: ["Diagonal", "Diagonal"], TV: ["Transversal", "Transversal"], AV: ["Avenida", "Avenida"], AC: ["Avenida Calle", "Avenida Calle"], AK: ["Avenida Carrera", "Avenida Carrera"], CQ: ["Circular", "Circular"], AU: ["Autopista", "Autopista"] };
const PARECIDAS = [["CARRERA", "KR", 2], ["TRANSVERSAL", "TV", 3], ["DIAGONAL", "DG", 2], ["AVENIDA", "AV", 2], ["CALLE", "CL", 1], ["CIRCULAR", "CQ", 1], ["AUTOPISTA", "AU", 2]], NOVIA = new Set("CARRETERA VALLE CASA CAMPO CARMEN CANAL CALLEJON VEREDA CABRERA CARRERAS".split(" "));
const MARCA = new Set("# ° º NO N NRO NUM NUMERO NR NUMER NMERO NUNERO NUMERAL CON ESQUINA PLACA".split(" ")), CRUCE = { KR: "CL", AK: "CL", TV: "CL", CL: "KR", AC: "KR", DG: "KR" };
const RUMBO = { SUR: "SUR", S: "SUR", SU: "SUR", NORTE: "NORTE", NTE: "NORTE", ESTE: "ESTE", OESTE: "OESTE", OE: "OESTE", OCCIDENTE: "OESTE", ORIENTE: "ESTE" };
const MES = new Set("ENERO FEBRERO MARZO ABRIL MAYO JUNIO JULIO AGOSTO SEPTIEMBRE OCTUBRE NOVIEMBRE DICIEMBRE".split(" ")), CORTA = new Set("ENTRE BARRIO PISO TORRE BLOQUE LOTE MANZANA CASA LOCAL OFICINA APTO INTERIOR".split(" "));
const RURAL = /\b(VEREDA|VDA|VDA\.|CORREG|CORREGIMIENTO|KM|KILOMETRO|MZ|MANZANA|FINCA|RESGUARDO|INSPECCION|INSP|CASERIO|LOTE|SECTOR|VIA)\b/;

/* ---------- números en palabras: «calle once», «carrera cuarenta y cinco» ---------- */
const UNO = "CERO UNO DOS TRES CUATRO CINCO SEIS SIETE OCHO NUEVE DIEZ ONCE DOCE TRECE CATORCE QUINCE DIECISEIS DIECISIETE DIECIOCHO DIECINUEVE VEINTE VEINTIUNO VEINTIDOS VEINTITRES VEINTICUATRO VEINTICINCO VEINTISEIS VEINTISIETE VEINTIOCHO VEINTINUEVE".split(" "), PAL = new Map(UNO.map((w, i) => [w, i]));
for (const [w, n] of [["UN", 1], ["UNA", 1], ["PRIMERA", 1], ["PRIMERO", 1], ["SEGUNDA", 2], ["TERCERA", 3], ["CUARTA", 4], ["QUINTA", 5], ["SEXTA", 6], ["SEPTIMA", 7], ["OCTAVA", 8], ["NOVENA", 9], ["DECIMA", 10], ["VEINTIUN", 21], ["TREINTA", 30], ["CUARENTA", 40], ["CINCUENTA", 50], ["SESENTA", 60], ["SETENTA", 70], ["OCHENTA", 80], ["NOVENTA", 90], ["CIEN", 100], ["CIENTO", 100], ["DOSCIENTOS", 200]]) PAL.set(w, n);

export const llano = s => [...s].map(c => { const q = c.normalize("NFD")[0].toUpperCase(); return q.length === 1 && c.length === 1 ? q : " ".repeat(c.length); }).join("");   // mayúsculas y sin tildes, del mismo largo: así cada parte se puede señalar en lo que se escribió
function lejos(a, b, tope) {                                       // cuántas letras hay que cambiar para pasar de una palabra a otra
  if (Math.abs(a.length - b.length) > tope) return 99; let p = [], q = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); } p = q; q = r; }
  return q[b.length];
}
function tipoDe(w) { if (TIPO.has(w)) return TIPO.get(w); if (w.length < 5 || NOVIA.has(w)) return null; for (const [x, k, n] of PARECIDAS) if (lejos(w, x, n) <= n) return k; return null; }

function fichas(s) {                                               // palabras, números y signos, con su lugar en el texto; los números en palabras se vuelven uno solo
  const L = llano(s), F = [], re = /[A-ZÑ]+|\d+|[#°º]|[^\sA-Z\d]/g; let m;
  while ((m = re.exec(L))) F.push({ x: m[0], i: m.index, j: m.index + m[0].length, n: /^\d/.test(m[0]) ? parseInt(m[0], 10) : null, w: /^[A-ZÑ]/.test(m[0]) });
  const R = [];
  for (let a = 0; a < F.length; a++) {
    const f = F[a]; let v = f.w ? PAL.get(f.x) : undefined; if (v === undefined || !R.length) { R.push(f); continue; }
    let b = a; const sig = () => { const y = F[b + 1]?.x === "Y" ? 2 : 1, g = F[b + y]; return g?.w && PAL.has(g.x) ? [y, PAL.get(g.x)] : null; };
    for (let g; (g = sig());) { const [y, n] = g; if (v % 100 === 0 && v > 0 && n < 100 && y === 1) v += n; else if (v % 10 === 0 && v % 100 >= 30 && n > 0 && n < 10) v += n; else break; b += y; }
    R.push({ x: String(v), i: f.i, j: F[b].j, n: v, w: false, pal: true }); a = b;
  }
  return R;
}

const nada = (falta, partes = [], q = {}) => ({ ok: false, falta, partes, ...q });
export function leer(s) {
  const F = fichas(s), P = []; if (!F.length) return nada("vacio");
  const signo = k => F[k] && !F[k].w && F[k].n === null && !MARCA.has(F[k].x), pega = k => F[k - 1] && F[k].i === F[k - 1].j, marca = (k, a, b = a) => P.push({ k, i: F[a].i, j: F[b].j });
  /* 1. el tipo de vía: la primera palabra que lo sea y vaya seguida de un número, o de un nombre si es avenida */
  let k = 0, tipo = null, a0 = 0;
  for (; k < F.length; k++) {
    if (!F[k].w) continue; let q = tipoDe(F[k].x); if (!q) continue; let e = k + 1; while (signo(e)) e++;
    if (q === "AV" && F[e]?.w) { const z = tipoDe(F[e].x); if (z === "CL" || z === "KR") { let g = e + 1; while (signo(g)) g++; if (F[g]?.n != null) { tipo = z === "CL" ? "AC" : "AK"; a0 = k; marca("tipo", k, e); k = g; break; } } }
    while (F[e] && MARCA.has(F[e].x) && F[e + 1]?.n != null) e++;
    if (F[e]?.n != null) { tipo = q; a0 = k; marca("tipo", k); k = e; break; }
    if ((q === "AV" || q === "AU") && F[e]?.w && !MARCA.has(F[e].x)) { let g = e; while (F[g]?.w && !MARCA.has(F[g].x) && !(tipoDe(F[g].x) && F[g + 1]?.n != null && F[g].x.length > 1)) g++; if (F[g]?.w && !MARCA.has(F[g].x)) { k = g - 1; continue; } let h = g; while (F[h] && (signo(h) || MARCA.has(F[h].x))) h++; if (F[h]?.n != null) { tipo = q; a0 = k; marca("tipo", k); marca("via", e, g - 1); return cierra({ tipo, via: { nom: F.slice(e, g).map(f => f.x).join(" "), raw: s.slice(F[e].i, F[g - 1].j) } }, h); } }
  }
  if (!tipo) return nada(RURAL.test(llano(s)) ? "rural" : F.some(f => f.w && tipoDe(f.x)) ? "numero" : "tipo");
  if (F[k + 1]?.x === "DE" && MES.has(F[k + 2]?.x)) { const g = k; k += 3; marca("via", g, k - 1); return cierra({ tipo, via: { nom: `${F[g].n} DE ${F[k - 1].x}`, raw: s.slice(F[g].i, F[k - 1].j) } }, k); }   // Avenida 1 de Mayo, Calle 20 de Julio
  const v = tramo("via"); if (F[k]?.w && F[k].x.length > 3 && !NOVIA.has(F[k].x) && !CORTA.has(F[k].x) && !tipoDe(F[k].x) && !MARCA.has(F[k].x) && F[k + 1]?.n != null) k++;   // «KR 20 GIRARDOT 20 68»: el nombre del barrio en la mitad no estorba
  return cierra({ tipo, via: v }, k);

  /* un número de vía con lo que lo acompaña: 45, 45A, 45 BIS B, 45 SUR */
  function tramo(cual) {
    const v = { n: F[k].n, l: "", b: "", l2: "", r: "" }, a = k; let z = k; k++;
    for (;;) {
      let e = k; if (F[e]?.x === "." || F[e]?.x === ",") e++; const f = F[e]; if (!f?.w) break; const pg = e === k && pega(e), sg = F[e + 1];
      const calle = cual === "via" ? "CL AC DG".includes(tipo) : !"CL AC DG".includes(tipo);
      if (f.x === "Y" && !pg) break;
      else if (f.x === "BIS" || f.x === "B1S") v.b = "BIS";
      else if (/^BIS[A-Z]$/.test(f.x)) { v.b = "BIS"; v.l2 = f.x[3]; }
      else if (/^[A-Z]BIS$/.test(f.x)) { v.l = f.x[0]; v.b = "BIS"; }
      else if (f.x === "N" && (sg?.x === "BIS" || cual === "cruce" && !v.l && (pg || sg?.n != null) && "CL AC DG".includes(tipo))) v.l = "N";   // Calle 12 # 2N-59: esa N es de la carrera, no de la calle
      else if (f.x === "N") { if (sg && /^[°º.]$/.test(sg.x) || !(pg || sg && (MARCA.has(sg.x) || cual === "cruce" && sg.n != null))) break; v.r = "NORTE"; }
      else if (f.x === "S" && !calle) { if (v.b ? v.l2 : v.l) break; v[v.b ? "l2" : "l"] = "S"; }
      else if (RUMBO[f.x]) v.r = RUMBO[f.x];
      else if (/^[A-Z](S|SUR)$/.test(f.x) && f.x !== "NS" && !v.l) { v.l = f.x[0]; v.r = "SUR"; }
      else if (f.x === "NO" || TIPO.has(f.x) && f.x.length > 1 && F[e + 1]?.n != null && !pg) break;
      else if (/^([A-Z]|[A-H]{2}|([A-Z])\2)$/.test(f.x)) { if (v.b || v.l) { if (v.l2 || (!v.b && f.x.length > 1)) break; v.l2 = f.x; } else v.l = f.x; }
      else break;
      z = e; k = e + 1;
    }
    marca(cual, a, z); return v;
  }
  function cierra(d, desde) {
    k = desde; while (F[k] && (signo(k) || MARCA.has(F[k].x))) k++;
    if (F[k]?.w && F[k + 1]) { const q = tipoDe(F[k].x); let e = k + 1; while (signo(e) || (F[e] && MARCA.has(F[e].x))) e++; if (q && F[e]?.n != null) { d.tc = q; marca("tipo", k); k = e; } }   // «Calle 11 con Carrera 4»
    if (F[k]?.n == null) return nada("cruce", P, d); d.cruce = tramo("cruce");
    while (F[k] && (signo(k) || MARCA.has(F[k].x))) k++;
    if (F[k]?.n == null) return nada("placa", P, d); d.placa = F[k].n; marca("placa", k); k++;
    let e = k; while (signo(e)) e++; if (F[e]?.w && RUMBO[F[e].x] && F[e].x.length > 1) { d.fin = RUMBO[F[e].x]; marca("rumbo", e); k = e + 1; }
    while (F[k] && signo(k) && F[k].x !== "(") k++;
    if (F[k]) { d.extra = s.slice(F[k].i).trim(); marca("extra", k, F.length - 1); }
    /* el rumbo que va junto a la vía se queda ahí. El que va en la mitad o al final es de la vía que lo puede tener: SUR y NORTE, de la calle; ESTE y OESTE, de la carrera */
    const calle = "CL AC DG".includes(d.tipo) ? d.via : d.cruce, carrera = calle === d.via ? d.cruce : d.via, rs = [d.cruce.r, d.fin].filter(Boolean); d.cruce.r = ""; for (const r of rs) (r === "SUR" || r === "NORTE" ? calle : carrera).r = r; d.via.r ||= "";
    const une = (v, c) => v.nom || [v.n, v.l, v.b, v.l2, c ? "" : v.r].filter(x => x !== "" && x != null).join(" "), fin = d.cruce.r ? " " + d.cruce.r : "";
    const base = { AC: "CL", AK: "KR" }[d.tipo] || d.tipo, junto = v => v.nom || `${v.n}${v.l}${v.b ? " BIS" : ""}${v.l2 ? " " + v.l2 : ""}`;
    return { ...d, ok: true, partes: P, corta: `${d.tipo} ${une(d.via)} ${une(d.cruce, 1)} ${d.placa}${fin}`, clave: `${base} ${une(d.via)}|${une(d.cruce, 1)}|${d.placa}|${d.cruce.r}`, nomVia: junto(d.via) + (d.via.r ? " " + d.via.r : ""), nomCruce: junto(d.cruce) + (d.cruce.r ? " " + d.cruce.r : ""), tipoCruce: CRUCE[d.tipo] || null, desde: a0 };
  }
}
export { LARGA, TIPO };

/* ---------- la misma dirección, como la escribiría cada quien ---------- */
const D10 = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"], enPalabras = n => n < 30 ? UNO[n].toLowerCase().replace("dieciseis", "dieciséis").replace("veintidos", "veintidós").replace("veintitres", "veintitrés").replace("veintiseis", "veintiséis") : n < 100 ? D10[n / 10 | 0] + (n % 10 ? " y " + UNO[n % 10].toLowerCase() : "") : n === 100 ? "cien" : n < 200 ? "ciento " + enPalabras(n - 100) : String(n);
const CORTAS = { KR: ["Cra.", "Kra"], CL: ["Cll.", "Cl"], DG: ["Diag.", "Dg"], TV: ["Transv.", "Tv"], AV: ["Avda.", "Av"], AC: ["Av. Calle", "Ac"], AK: ["Av. Cra.", "Ak"], CQ: ["Circ.", "Cq"], AU: ["Autop.", "Au"] }, bonito = s => s.replace(/BIS/g, "Bis").replace(/SUR/g, "Sur").replace(/NORTE/g, "Norte").replace(/OESTE/g, "Oeste").replace(/\bESTE/g, "Este");
export function maneras(d) {
  const v = d.via.raw || bonito(d.nomVia), c = bonito(d.nomCruce.replace(/ (SUR|NORTE|ESTE|OESTE)$/, "")), f = d.cruce.r ? " " + bonito(d.cruce.r) : "", T = LARGA[d.tipo][0], [a, b] = CORTAS[d.tipo], p = d.placa, w = d.via.nom ? v.toLowerCase() : enPalabras(d.via.n) + v.slice(String(d.via.n).length).replace(/^(?=[A-Z])/, " ").toLowerCase();
  return [`${T} ${v} # ${c}-${p}${f}`, d.corta, `${a} ${v} No. ${c} - ${p}${f}`, `${T.toLowerCase()} ${w} ${c}-${p}${f.toLowerCase()}`, `${b} ${v} N° ${c} ${p}${f}`];
}
