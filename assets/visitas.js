/* Desde dónde me leen: conteo anónimo de visitas por país.
   - Sin cookies, sin IP y sin geolocalización: el país sale de la zona horaria del navegador (tabla de IANA).
   - Los totales viven en Abacus (abacus.jasoncameron.dev), una API abierta de contadores: solo guarda números, no personas.
       visitas = navegadores distintos · pais-XX = los de cada país · paises = cuántos países hay · lugar-N = código del país que llegó N
   - Cada navegador suma una sola vez (marca en localStorage). No suman los robots, quien pide no ser rastreado (GPC)
     ni Miguel: abrir el sitio con ?soyyo deja ese navegador fuera del conteo.
   - Solo suma en el sitio publicado; en pruebas locales usa otro espacio de nombres.
   - Solo cuentan visitas con país: un navegador que declara UTC o una zona sin país (servidores y robots, casi siempre) no suma.
   - El navegador no dice si quien entra es hombre o mujer, y este sitio no lo pregunta ni lo adivina.
   El mapa se dibuja con d3-geo (assets/geo.js); la posición de cada país está en assets/paises.json y las banderas son de flag-icons (MIT). */
(function (d, w) {
  "use strict";
  var box = d.querySelector("[data-visits]");
  if (!box || !w.fetch || !w.IntersectionObserver) return;
  var API = "https://abacus.jasoncameron.dev/", REAL = location.hostname === "cubillos22.github.io",
      NS = REAL ? "cubillos22.github.io" : "cubillos22-pruebas", MAX = 80, TANDA = 9, RATO = 6e5;
  var ZONAS = ";Africa:AO=Luanda,BF=Ouagadougou,BI=Bujumbura,BJ=Porto-Novo,BW=Gaborone,CD=Kinshasa|Lubumbashi,CF=Bangui,CG=Brazzaville,CI=Abidjan|Timbuktu,CM=Douala,DJ=Djibouti,DZ=Algiers,EG=Cairo,EH=El_Aaiun,ER=Asmara,ES=Ceuta,ET=Addis_Ababa,GA=Libreville,GH=Accra,GM=Banjul,GN=Conakry,GQ=Malabo,GW=Bissau,KE=Asmera|Nairobi,LR=Monrovia,LS=Maseru,LY=Tripoli,MA=Casablanca,ML=Bamako,MR=Nouakchott,MW=Blantyre,MZ=Maputo,NA=Windhoek,NE=Niamey,NG=Lagos,RW=Kigali,SD=Khartoum,SL=Freetown,SN=Dakar,SO=Mogadishu,SS=Juba,ST=Sao_Tome,SZ=Mbabane,TD=Ndjamena,TG=Lome,TN=Tunis,TZ=Dar_es_Salaam,UG=Kampala,ZA=Johannesburg,ZM=Lusaka,ZW=Harare;America:AG=Antigua,AI=Anguilla,AR=Argentina/Buenos_Aires|Argentina/Catamarca|Argentina/ComodRivadavia|Argentina/Cordoba|Argentina/Jujuy|Argentina/La_Rioja|Argentina/Mendoza|Argentina/Rio_Gallegos|Argentina/Salta|Argentina/San_Juan|Argentina/San_Luis|Argentina/Tucuman|Argentina/Ushuaia|Buenos_Aires|Catamarca|Cordoba|Jujuy|Mendoza|Rosario,AW=Aruba,BB=Barbados,BL=St_Barthelemy,BO=La_Paz,BQ=Kralendijk,BR=Araguaina|Bahia|Belem|Boa_Vista|Campo_Grande|Cuiaba|Eirunepe|Fortaleza|Maceio|Manaus|Noronha|Porto_Acre|Porto_Velho|Recife|Rio_Branco|Santarem|Sao_Paulo,BS=Nassau,BZ=Belize,CA=Atikokan|Blanc-Sablon|Cambridge_Bay|Creston|Dawson|Dawson_Creek|Edmonton|Fort_Nelson|Glace_Bay|Goose_Bay|Halifax|Inuvik|Iqaluit|Moncton|Montreal|Nipigon|Pangnirtung|Rainy_River|Rankin_Inlet|Regina|Resolute|St_Johns|Swift_Current|Thunder_Bay|Toronto|Vancouver|Whitehorse|Winnipeg|Yellowknife,CL=Coyhaique|Punta_Arenas|Santiago,CO=Bogota,CR=Costa_Rica,CU=Havana,CW=Curacao,DM=Dominica,DO=Santo_Domingo,EC=Guayaquil,GD=Grenada,GF=Cayenne,GL=Danmarkshavn|Godthab|Nuuk|Scoresbysund|Thule,GP=Guadeloupe,GT=Guatemala,GY=Guyana,HN=Tegucigalpa,HT=Port-au-Prince,JM=Jamaica,KN=St_Kitts,KY=Cayman,LC=St_Lucia,MF=Marigot,MQ=Martinique,MS=Montserrat,MX=Bahia_Banderas|Cancun|Chihuahua|Ciudad_Juarez|Ensenada|Hermosillo|Matamoros|Mazatlan|Merida|Mexico_City|Monterrey|Ojinaga|Santa_Isabel|Tijuana,NI=Managua,PA=Coral_Harbour|Panama,PE=Lima,PM=Miquelon,PR=Puerto_Rico|Virgin,PY=Asuncion,SR=Paramaribo,SV=El_Salvador,SX=Lower_Princes,TC=Grand_Turk,TT=Port_of_Spain,US=Adak|Anchorage|Atka|Boise|Chicago|Denver|Detroit|Fort_Wayne|Indiana/Indianapolis|Indiana/Knox|Indiana/Marengo|Indiana/Petersburg|Indiana/Tell_City|Indiana/Vevay|Indiana/Vincennes|Indiana/Winamac|Indianapolis|Juneau|Kentucky/Louisville|Kentucky/Monticello|Knox_IN|Los_Angeles|Louisville|Menominee|Metlakatla|New_York|Nome|North_Dakota/Beulah|North_Dakota/Center|North_Dakota/New_Salem|Phoenix|Shiprock|Sitka|Yakutat,UY=Montevideo,VC=St_Vincent,VE=Caracas,VG=Tortola,VI=St_Thomas;Antarctica:AQ=Casey|Davis|DumontDUrville|Mawson|McMurdo|Palmer|Rothera|Syowa|Troll|Vostok,AU=Macquarie,NZ=South_Pole;Arctic:SJ=Longyearbyen;Asia:AE=Dubai,AF=Kabul,AM=Yerevan,AZ=Baku,BD=Dacca|Dhaka,BH=Bahrain,BN=Brunei,BT=Thimbu|Thimphu,CN=Chongqing|Chungking|Harbin|Kashgar|Shanghai|Urumqi,CY=Famagusta|Nicosia,GE=Tbilisi,HK=Hong_Kong,ID=Jakarta|Jayapura|Makassar|Pontianak|Ujung_Pandang,IL=Jerusalem|Tel_Aviv,IN=Calcutta|Kolkata,IQ=Baghdad,IR=Tehran,JO=Amman,JP=Tokyo,KG=Bishkek,KH=Phnom_Penh,KP=Pyongyang,KR=Seoul,KW=Kuwait,KZ=Almaty|Aqtau|Aqtobe|Atyrau|Oral|Qostanay|Qyzylorda,LA=Vientiane,LB=Beirut,LK=Colombo,MM=Rangoon|Yangon,MN=Choibalsan|Hovd|Ulaanbaatar|Ulan_Bator,MO=Macao|Macau,MY=Kuala_Lumpur|Kuching,NP=Kathmandu|Katmandu,OM=Muscat,PH=Manila,PK=Karachi,PS=Gaza|Hebron,QA=Qatar,RU=Anadyr|Barnaul|Chita|Irkutsk|Kamchatka|Khandyga|Krasnoyarsk|Magadan|Novokuznetsk|Novosibirsk|Omsk|Sakhalin|Srednekolymsk|Tomsk|Ust-Nera|Vladivostok|Yakutsk|Yekaterinburg,SA=Riyadh,SG=Singapore,SY=Damascus,TH=Bangkok,TJ=Dushanbe,TL=Dili,TM=Ashgabat|Ashkhabad,TR=Istanbul,TW=Taipei,UZ=Samarkand|Tashkent,VN=Ho_Chi_Minh|Saigon,YE=Aden;Atlantic:BM=Bermuda,CV=Cape_Verde,DE=Jan_Mayen,ES=Canary,FK=Stanley,FO=Faeroe|Faroe,GS=South_Georgia,IS=Reykjavik,PT=Azores|Madeira,SH=St_Helena;Australia:AU=ACT|Adelaide|Brisbane|Broken_Hill|Canberra|Currie|Darwin|Eucla|Hobart|LHI|Lindeman|Lord_Howe|Melbourne|NSW|North|Perth|Queensland|South|Sydney|Tasmania|Victoria|West|Yancowinna;Europe:AD=Andorra,AL=Tirane,AT=Vienna,AX=Mariehamn,BA=Sarajevo,BE=Brussels,BG=Sofia,BY=Minsk,CH=Zurich,CY=Nicosia,CZ=Prague,DE=Berlin|Busingen,DK=Copenhagen,EE=Tallinn,ES=Madrid,FI=Helsinki,FR=Paris,GB=Belfast|London,GG=Guernsey,GI=Gibraltar,GR=Athens,HR=Zagreb,HU=Budapest,IE=Dublin,IM=Isle_of_Man,IT=Rome,JE=Jersey,LI=Vaduz,LT=Vilnius,LU=Luxembourg,LV=Riga,MC=Monaco,MD=Chisinau|Tiraspol,ME=Podgorica,MK=Skopje,MT=Malta,NL=Amsterdam,NO=Oslo,PL=Warsaw,PT=Lisbon,RO=Bucharest,RS=Belgrade,RU=Astrakhan|Kaliningrad|Kirov|Moscow|Samara|Saratov|Ulyanovsk|Volgograd,SE=Stockholm,SI=Ljubljana,SK=Bratislava,SM=San_Marino,TR=Istanbul,UA=Kiev|Kyiv|Simferopol|Uzhgorod|Zaporozhye,VA=Vatican;Indian:CC=Cocos,CX=Christmas,IO=Chagos,KM=Comoro,MG=Antananarivo,MU=Mauritius,MV=Maldives,RE=Reunion,SC=Mahe,TF=Kerguelen,YT=Mayotte;Pacific:AS=Pago_Pago|Samoa,CK=Rarotonga,CL=Easter,EC=Galapagos,FJ=Fiji,FM=Chuuk|Kosrae|Pohnpei,GU=Guam,KI=Enderbury|Kanton|Kiritimati|Tarawa,MH=Kwajalein|Majuro,MP=Saipan,NC=Noumea,NF=Norfolk,NR=Nauru,NU=Niue,NZ=Auckland|Chatham,PF=Gambier|Marquesas|Tahiti,PG=Bougainville|Port_Moresby|Truk|Yap,PN=Pitcairn,PW=Palau,SB=Guadalcanal|Ponape,TK=Fakaofo,TO=Tongatapu,TV=Funafuti,UM=Midway|Wake,US=Honolulu|Johnston,VU=Efate,WF=Wallis,WS=Apia";

  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } }
  function pais() {
    var z = "", m;
    try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) { return ""; }
    var i = z.indexOf("/"), region = z.slice(0, i), zona = z.slice(i + 1), r = ZONAS.split(";" + region + ":")[1];
    if (i < 1 || !r) return "";
    r.split(";")[0].split(",").some(function (p) { if (p.slice(3).split("|").indexOf(zona) >= 0) { m = p.slice(0, 2); return true; } });
    return m || "";
  }
  // La API admite 30 consultas cada 10 s por conexión (aquí se usan máximo 23): si se llena el cupo, espera y reintenta.
  // 404 = esa llave no existe todavía (null); cualquier otro fallo rompe la cadena y el bloque no se muestra a medias.
  function pedir(ruta, vez) {
    return fetch(API + ruta, { referrerPolicy: "no-referrer", credentials: "omit", cache: "no-store" }).then(function (r) {
      if (r.status === 429 && (vez || 0) < 3) return new Promise(function (ok) { setTimeout(ok, 10500); }).then(function () { return pedir(ruta, (vez || 0) + 1); });
      if (r.status === 404) return null;
      if (!r.ok) throw new Error("contador " + r.status);
      return r.json().then(function (j) { return typeof j.value === "number" ? j.value : null; });
    });
  }
  var sumar = function (k) { return pedir("hit/" + NS + "/" + k); }, ver = function (k) { return pedir("get/" + NS + "/" + k); };
  var cifrar = function (c) { return c.charCodeAt(0) * 100 + c.charCodeAt(1); };
  var descifrar = function (n) { var c = String.fromCharCode(Math.floor(n / 100), n % 100); return /^[A-Z]{2}$/.test(c) ? c : ""; };

  if (/[?&]soyyo\b/.test(location.search)) guardar("visita", "yo");
  var aqui = pais();

  function contar() {
    if (leer("visita") || !aqui) return Promise.resolve(false);
    if (navigator.webdriver || navigator.globalPrivacyControl || /bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent)) return Promise.resolve(false);
    guardar("visita", "1");
    if (leer("visita") !== "1") return Promise.resolve(false);      // sin memoria no se puede contar una sola vez
    return sumar("visitas").then(function () { return sumar("pais-" + aqui); }).then(function (v) {
      if (v !== 1) return true;                                       // ya había visitas de ese país
      return sumar("paises").then(function (n) { return n ? pedir("create/" + NS + "/lugar-" + n + "?initializer=" + cifrar(aqui)) : null; }).then(function () { return true; });
    });
  }

  // alPaso(lista): se llama cada vez que llega un grupo de países, para que las banderas aparezcan a medida que responden
  function consultar(nuevo, alPaso) {
    var c = null;
    try { c = JSON.parse(sessionStorage.getItem("visitas2")); } catch (e) { c = null; }
    if (c && !nuevo && Date.now() - c.t < RATO) return Promise.resolve(c.l);
    return ver("paises").then(function (n) {
      var sitios = {}, lista = [];
      try { sitios = JSON.parse(leer("visitas-lugares")) || {}; } catch (e) { sitios = {}; }
      n = Math.min(n || 0, MAX);
      function uno(i) {
        return (sitios[i] ? Promise.resolve(sitios[i]) : ver("lugar-" + i).then(function (v) { return v ? descifrar(v) : ""; })).then(function (cc) {
          if (!cc) return; sitios[i] = cc;
          return ver("pais-" + cc).then(function (v) { if (v && !lista.some(function (p) { return p[0] === cc; })) lista.push([cc, v]); });
        });
      }
      function tanda(de) {
        if (de > n) return Promise.resolve();
        var g = []; for (var i = de; i < de + TANDA && i <= n; i++) g.push(uno(i));
        return Promise.all(g).then(function () { alPaso(lista.slice()); return tanda(de + TANDA); });
      }
      return tanda(1).then(function () {                               // el país de quien mira siempre se ve, aunque haya llegado después
        if (lista.some(function (p) { return p[0] === aqui; })) return;
        return aqui ? ver("pais-" + aqui).then(function (v) { if (v) lista.push([aqui, v]); }) : null;
      }).then(function () {
        if (REAL) guardar("visitas-lugares", JSON.stringify(sitios));
        try { sessionStorage.setItem("visitas2", JSON.stringify({ t: Date.now(), l: lista })); } catch (e) { /* nada */ }
        return lista;
      });
    });
  }

  /* ---------- mapa ---------- */
  var SVG = "http://www.w3.org/2000/svg", W = 960, H = 480, CASA = [-74.08, 4.65], html = d.documentElement;
  var mapa = box.querySelector("[data-v-mapa]"), ul = box.querySelector("[data-v-list]"), tu = box.querySelector("[data-v-tu]");
  var datos = [], sel = null, geo = null, svg, gPais, gFlag, gArco, gPin, noche, ficha, todo, vb = [0, 0, W, H], anim = 0;
  var bandera = function (c) { return "https://cdn.jsdelivr.net/npm/flag-icons@7.2.3/flags/4x3/" + c.toLowerCase() + ".svg"; };
  function en() { return html.dataset.lang === "en"; }
  function T(es, i) { return en() ? i : es; }
  function num(n) { return new Intl.NumberFormat(en() ? "en" : "es-CO").format(n); }
  function nombre(c) { try { return new Intl.DisplayNames([en() ? "en" : "es"], { type: "region" }).of(c); } catch (e) { return c; } }
  function el(n, a, padre) { var x = d.createElementNS(SVG, n); for (var k in a) x.setAttribute(k, a[k]); if (padre) padre.appendChild(x); return x; }
  function h(n, cls, txt) { var x = d.createElement(n); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  function suma() { return datos.reduce(function (s, p) { return s + p[1]; }, 0); }
  function visitasDe(c) { var p = datos.filter(function (x) { return x[0] === c; })[0]; return p ? p[1] : 0; }
  function sol() {                                                    // punto de la Tierra con el sol encima, ahora
    var t = new Date(), dia = (Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5, B = 2 * Math.PI * (dia - 81) / 364;
    var ec = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), hh = t.getUTCHours() + t.getUTCMinutes() / 60 + ec / 60;
    return [((12 - hh) * 15 + 540) % 360 - 180, -23.44 * Math.cos(2 * Math.PI / 365 * (dia + 10))];
  }
  function km(c) { return Math.round(w.d3.geoDistance(CASA, geo.sitio[c].slice(1)) * 6371 / 10) * 10; }

  function armar(atlas, sitio) {
    var d3 = w.d3, topo = w.topojson, proy = d3.geoEqualEarth().fitExtent([[6, 8], [W - 6, H - 8]], { type: "Sphere" }), path = d3.geoPath(proy);
    geo = { sitio: sitio, proy: proy, path: path, f: {} };
    var fs = topo.feature(atlas, atlas.objects.countries).features, porId = {}; fs.forEach(function (f) { porId[f.id] = f; });
    for (var c in sitio) if (sitio[c][0]) geo.f[c] = porId[sitio[c][0]];
    svg = el("svg", { viewBox: vb.join(" "), preserveAspectRatio: "xMidYMid slice", role: "group" }); mapa.textContent = ""; mapa.appendChild(svg);
    geo.defs = el("defs", {}, svg);
    el("path", { d: path(d3.geoGraticule10()), "class": "v-ret" }, svg);
    gPais = el("g", {}, svg); fs.forEach(function (f) { el("path", { d: path(f) || "", "class": "v-pais" }, gPais); });
    noche = el("path", { "class": "v-noche" }, svg); gFlag = el("g", {}, svg); gArco = el("g", {}, svg); gPin = el("g", {}, svg);
    var casa = proy(CASA); geo.casa = el("circle", { cx: casa[0], cy: casa[1], r: 4, "class": "v-casa" }, svg);
    anochece(); setInterval(anochece, 6e4);
    todo = h("button", "v-todo"); todo.type = "button"; todo.hidden = true; todo.addEventListener("click", function () { elegir(null); }); mapa.appendChild(todo);
    ficha = h("div", "v-ficha"); ficha.hidden = true; ficha.setAttribute("aria-live", "polite"); mapa.appendChild(ficha);
    vb = inicio(); ver0(); arrastre();
    w.addEventListener("resize", function () { if (!sel) { vb = inicio(); ver0(); } else elegir(sel, true); });
  }
  function anochece() { var s = sol(); noche.setAttribute("d", geo.path(w.d3.geoCircle().center([s[0] + 180, -s[1]]).radius(90)()) || ""); }
  // en pantalla ancha entra el mundo; en teléfono, un cuadro sobre América, Europa y África, que se puede arrastrar
  function razon() { return mapa.clientWidth / Math.max(1, mapa.clientHeight); }
  function inicio() { var a = razon(); return a > 1.7 ? [0, 0, W, H] : [Math.max(0, 415 - H * a / 2), 0, H * a, H]; }
  function ver0() {
    svg.setAttribute("viewBox", vb.map(function (x) { return x.toFixed(2); }).join(" "));
    var u = vb[2] / Math.max(1, mapa.clientWidth); geo.casa.setAttribute("r", 3.6 * u); gArco.style.strokeWidth = 1.8 * u;
    [].forEach.call(gPin.children, function (g) { g.setAttribute("transform", "translate(" + g.dataset.x + " " + g.dataset.y + ") scale(" + u + ")"); g.style.display = +g.dataset.t / u < 30 ? "" : "none"; });
  }
  function mover(a, ya) {
    cancelAnimationFrame(anim); if (ya || html.classList.contains("calm")) { vb = a; return ver0(); }
    var de = vb.slice(), t0 = performance.now();
    (function paso(t) { var k = Math.min(1, Math.max(0, (t - t0) / 800)), e = 1 - Math.pow(1 - k, 3); vb = de.map(function (v, i) { return v + (a[i] - v) * e; }); ver0(); if (k < 1) anim = requestAnimationFrame(paso); })(t0);
  }
  function arrastre() {
    var g = null;
    svg.addEventListener("pointerdown", function (e) { g = { x: e.clientX, y: e.clientY, v: vb.slice(), m: false }; });
    w.addEventListener("pointermove", function (e) {
      if (!g || vb[2] >= W) return; var dx = e.clientX - g.x, dy = e.clientY - g.y; if (!g.m && Math.abs(dx) < 6) return; g.m = true; cancelAnimationFrame(anim);
      var u = vb[2] / mapa.clientWidth; vb = [Math.max(-20, Math.min(W + 20 - vb[2], g.v[0] - dx * u)), Math.max(-20, Math.min(H + 20 - vb[3], g.v[1] - (e.pointerType === "mouse" ? dy * u : 0))), vb[2], vb[3]]; ver0();
    });
    ["pointerup", "pointercancel"].forEach(function (t) { w.addEventListener(t, function () { if (g && g.m) geo.solto = Date.now(); g = null; }); });
  }
  function boton(g, c) {
    g.setAttribute("role", "button"); g.setAttribute("tabindex", "0"); g.dataset.c = c;
    g.addEventListener("click", function () { if (Date.now() - (geo.solto || 0) > 300) elegir(sel === c ? null : c); });
    g.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); elegir(c); } });
  }
  function izar(c) {                                                   // llena el país con su bandera (una por cada polígono grande) y planta un asta si es muy chico
    if (gPin.querySelector('[data-c="' + c + '"]')) return;
    var f = geo.f[c], s = geo.sitio[c], p = geo.proy(s.slice(1)), t = 0, g = null;
    if (f) {
      g = el("g", { "class": "v-flag" }, gFlag); boton(g, c);
      var ps = f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;
      ps = ps.map(function (x) { var q = { type: "Polygon", coordinates: x }; return { q: q, a: geo.path.area(q), b: geo.path.bounds(q) }; }).sort(function (x, y) { return y.a - x.a; });
      ps.forEach(function (x, i) {
        var D = geo.path(x.q), an = x.b[1][0] - x.b[0][0], al = x.b[1][1] - x.b[0][1]; if (!D) return; if (!i) t = Math.max(an, al);
        if (i < 6 && Math.max(an, al) > 1) {
          var id = "vc-" + c + "-" + i; el("path", { d: D }, el("clipPath", { id: id }, geo.defs));
          var ia = Math.max(an, al * 4 / 3) * 1.02, ih = ia * 3 / 4;      // la bandera (4:3) cubre todo el polígono
          el("image", { href: bandera(c), x: (x.b[0][0] + x.b[1][0] - ia) / 2, y: (x.b[0][1] + x.b[1][1] - ih) / 2, width: ia, height: ih, "clip-path": "url(#" + id + ")" }, g);
        }
        el("path", { d: D, "class": "borde" }, g);
      });
    }
    var pin = el("g", { "class": "v-pin" }, gPin); pin.dataset.x = p[0]; pin.dataset.y = p[1]; pin.dataset.t = t; boton(pin, c); if (f) { pin.setAttribute("tabindex", "-1"); pin.setAttribute("aria-hidden", "true"); }
    el("rect", { x: -8, y: -44, width: 44, height: 48, fill: "transparent" }, pin); el("path", { d: "M0 0V-38", "class": "asta" }, pin);
    el("image", { href: bandera(c), x: 0, y: -38, width: 28, height: 21, preserveAspectRatio: "xMidYMid slice" }, pin); el("rect", { x: 0, y: -38, width: 28, height: 21, "class": "marco" }, pin);
    if (c !== "CO") {
      var a = el("path", { d: geo.path({ type: "LineString", coordinates: [CASA, s.slice(1)] }) || "", "class": "v-arco", pathLength: 1 }, gArco); a.dataset.c = c; a.style.opacity = c === aqui ? 1 : .35;
      if (!html.classList.contains("calm") && a.animate) { a.style.strokeDasharray = "1"; a.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1300, easing: "cubic-bezier(.3,.7,.2,1)" }); }
    }
    ver0();
  }
  function elegir(c, ya) {
    sel = c; [].forEach.call(svg.querySelectorAll(".is-sel"), function (x) { x.classList.remove("is-sel"); });
    [].forEach.call(ul.querySelectorAll("button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.c === c)); });
    [].forEach.call(gArco.children, function (a) { a.style.opacity = c ? (a.dataset.c === c ? 1 : .12) : (a.dataset.c === aqui ? 1 : .35); });
    todo.hidden = !c; ficha.hidden = !c; if (!c) return mover(inicio(), ya);
    [].forEach.call(svg.querySelectorAll('[data-c="' + c + '"]'), function (x) { x.classList.add("is-sel"); });
    var a = razon(), p = geo.proy(geo.sitio[c].slice(1)), t = Math.max(24, (gPin.querySelector('[data-c="' + c + '"]') || { dataset: { t: 0 } }).dataset.t), an = Math.min(W, Math.max(150, t * (a > 1.7 ? 3 : 2.2))), al = an / a;
    if (al > H) { al = H; an = al * a; }
    mover([Math.max(-20, Math.min(W + 20 - an, p[0] - an * (a > 1.7 ? .6 : .5))), Math.max(-20, Math.min(H + 20 - al, p[1] - al * (a > 1.7 ? .5 : .32))), an, al], ya); llenar(c);
  }
  function llenar(c) {
    ficha.textContent = ""; var cab = h("header"), im = h("img"), dl = h("dl"), n = visitasDe(c), x = h("button", "v-x", "×"); im.src = bandera(c); im.alt = ""; im.width = 52; im.height = 39;
    cab.appendChild(im); cab.appendChild(h("strong", "", nombre(c))); x.type = "button"; x.setAttribute("aria-label", T("Cerrar", "Close")); x.addEventListener("click", function () { elegir(null); });
    function fila(k, v) { var r = h("div"); r.appendChild(h("dt", "", k)); r.appendChild(h("dd", "", v)); dl.appendChild(r); }
    fila(T("Personas", "People"), n ? num(n) : T("tú, ahora mismo", "you, right now"));
    if (n) fila(T("Del total", "Of the total"), num(Math.round(n / suma() * 100)) + " %");
    var dia = w.d3.geoDistance(sol(), geo.sitio[c].slice(1)) < Math.PI / 2; fila(T("En este momento", "Right now"), dia ? T("es de día", "it is daytime") : T("es de noche", "it is night"));
    fila(T("Desde mi escritorio", "From my desk"), c === "CO" ? T("aquí trabajo", "I work here") : T("unos ", "about ") + num(km(c)) + " km");
    ficha.appendChild(cab); ficha.appendChild(dl); ficha.appendChild(x);
  }

  function pintar() {
    var cs = datos.slice().sort(function (a, b) { return b[1] - a[1]; }), n = cs.length, tot = suma();
    box.querySelector("[data-v-total]").textContent = tot ? num(tot) : ""; box.querySelector("[data-v-txt-total]").textContent = tot ? (tot === 1 ? T("persona", "person") : T("personas", "people")) : "";
    box.querySelector("[data-v-paises]").textContent = n ? num(n) : ""; box.querySelector("[data-v-txt-paises]").textContent = n ? (n === 1 ? T("país", "country") : T("países", "countries")) : "";
    if (aqui && !visitasDe(aqui)) cs.push([aqui, 0]);
    ul.textContent = "";
    cs.forEach(function (p) {
      var li = h("li"), b = h("button"), im = h("img"), nom = nombre(p[0]); b.type = "button"; b.dataset.c = p[0]; b.title = nom; b.setAttribute("aria-pressed", String(sel === p[0]));
      b.setAttribute("aria-label", nom + (p[1] ? ": " + num(p[1]) : "")); im.src = bandera(p[0]); im.alt = ""; im.width = 40; im.height = 30; im.loading = "lazy"; b.appendChild(im); if (p[1]) b.appendChild(d.createTextNode(num(p[1])));
      if (p[0] === aqui) b.appendChild(h("small", "", T("aquí estás tú", "you are here")));
      b.addEventListener("click", function () { if (geo) elegir(sel === p[0] ? null : p[0]); }); li.appendChild(b); ul.appendChild(li);
    });
    if (geo) {
      todo.textContent = T("Ver todo el mundo", "See the whole world"); svg.setAttribute("aria-label", T("Mapa del mundo con la bandera de cada país que ha visitado este sitio", "World map with the flag of every country that has visited this site"));
      cs.forEach(function (p) { if (geo.sitio[p[0]]) izar(p[0]); });
      [].forEach.call(svg.querySelectorAll("[data-c][role=button]"), function (g) { g.setAttribute("aria-label", nombre(g.dataset.c) + ": " + num(visitasDe(g.dataset.c))); });
      tu.textContent = "";
      if (aqui && aqui !== "CO") { tu.appendChild(d.createTextNode(T("Me estás leyendo a unos ", "You are reading me from about "))); tu.appendChild(h("b", "", num(km(aqui)) + " km")); tu.appendChild(d.createTextNode(T(" de mi escritorio en Bogotá.", " away from my desk in Bogotá."))); }
      else if (aqui) tu.textContent = T("Estás en mi mismo país: podemos vernos en persona.", "You are in my own country: we can meet in person.");
      if (sel) llenar(sel);
    }
  }
  d.addEventListener("estudio:lang", pintar);

  var nuevo = false, listo = null;
  // se cuenta cuando la persona lleva unos segundos con la página a la vista, no en una carga de paso
  function empezar() { if (!listo) listo = contar().then(function (v) { nuevo = v; }, function () { /* sin red */ }); return listo; }
  function esperar() { if (d.visibilityState === "visible") setTimeout(empezar, 4000); else d.addEventListener("visibilitychange", esperar, { once: true }); }
  esperar();
  function traer() { return consultar(nuevo, function (l) { datos = l; pintar(); }).then(function (l) { datos = l; pintar(); }); }
  var io = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    io.disconnect(); box.hidden = false; pintar();
    var m = w.GEO ? Promise.all([w.GEO(), fetch("assets/paises.json").then(function (r) { return r.json(); })]).then(function (a) { armar(a[0], a[1]); pintar(); }).catch(function (e) { mapa.hidden = true; if (w.console) console.warn("mapa de visitas:", e && e.message); }) : null;
    Promise.all([m, empezar()]).then(traer).catch(function () { /* queda solo el país de quien mira */ });
    // mientras el mapa está a la vista, cada dos minutos mira si entró alguien más
    setInterval(function () { var r = box.getBoundingClientRect(); if (d.visibilityState !== "visible" || r.bottom < 0 || r.top > innerHeight) return; nuevo = true; traer().catch(function () { /* se reintenta después */ }); }, 12e4);
  }, { rootMargin: "500px" });
  io.observe(box.closest(".contact") || box.parentElement);
})(document, window);
