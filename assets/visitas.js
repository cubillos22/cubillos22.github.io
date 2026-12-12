/* Desde dónde me leen: conteo anónimo de visitas por país.
   - Sin cookies, sin IP y sin geolocalización: el país sale de la zona horaria del navegador (tabla de IANA).
   - Los totales viven en Abacus (abacus.jasoncameron.dev), una API abierta de contadores: solo guarda números, no personas.
       visitas = navegadores distintos · pais-XX = los de cada país · paises = cuántos países hay · lugar-N = código del país que llegó N
   - Cada navegador suma una sola vez (marca en localStorage). No suman los robots, quien pide no ser rastreado (GPC)
     ni Miguel: abrir el sitio con ?soyyo deja ese navegador fuera del conteo.
   - Solo suma en el sitio publicado; en pruebas locales usa otro espacio de nombres.
   El país de quien mira se muestra siempre (sale de su propio navegador); los totales se suman cuando la API responde. */
(function (d, w) {
  "use strict";
  var box = d.querySelector("[data-visits]");
  if (!box || !w.fetch || !w.IntersectionObserver) return;
  var API = "https://abacus.jasoncameron.dev/", REAL = location.hostname === "cubillos22.github.io",
      NS = REAL ? "cubillos22.github.io" : "cubillos22-pruebas", MAX = 8, TOP = 5, RATO = 6e5;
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
    if (leer("visita")) return Promise.resolve(false);
    if (navigator.webdriver || navigator.globalPrivacyControl || /bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(navigator.userAgent)) return Promise.resolve(false);
    guardar("visita", "1");
    if (leer("visita") !== "1") return Promise.resolve(false);      // sin memoria no se puede contar una sola vez
    return sumar("visitas").then(function () { return aqui ? sumar("pais-" + aqui) : null; }).then(function (v) {
      if (v !== 1) return true;                                       // ya había visitas de ese país
      return sumar("paises").then(function (n) { return n ? pedir("create/" + NS + "/lugar-" + n + "?initializer=" + cifrar(aqui)) : null; }).then(function () { return true; });
    });
  }

  function consultar(nuevo) {
    var c = null;
    try { c = JSON.parse(sessionStorage.getItem("visitas")); } catch (e) { c = null; }
    if (c && !nuevo && Date.now() - c.t < RATO) return Promise.resolve(c);
    return Promise.all([ver("visitas"), ver("paises")]).then(function (a) {
      var total = a[0], n = a[1] || 0, sitios = {};
      if (!total) return null;
      try { sitios = JSON.parse(leer("visitas-lugares")) || {}; } catch (e) { sitios = {}; }
      var puestos = []; for (var i = 1; i <= Math.min(n, MAX); i++) puestos.push(i);
      return Promise.all(puestos.map(function (i) {
        return (sitios[i] ? Promise.resolve(sitios[i]) : ver("lugar-" + i).then(function (v) { return v ? descifrar(v) : ""; })).then(function (cc) {
          if (!cc) return null;
          sitios[i] = cc;
          return ver("pais-" + cc).then(function (v) { return v ? [cc, v] : null; });
        });
      })).then(function (l) {                                         // el país de quien mira siempre se ve, aunque haya llegado después
        if (!aqui || l.some(function (p) { return p && p[0] === aqui; })) return l;
        return ver("pais-" + aqui).then(function (v) { return v ? l.concat([[aqui, v]]) : l; });
      }).then(function (l) {
        if (REAL) guardar("visitas-lugares", JSON.stringify(sitios));
        var r = { t: Date.now(), total: total, n: n, l: l.filter(Boolean).sort(function (x, y) { return y[1] - x[1]; }) };
        try { sessionStorage.setItem("visitas", JSON.stringify(r)); } catch (e) { /* nada */ }
        return r;
      });
    });
  }

  var datos = { total: 0, n: 0, l: [] };
  function pintar() {
    if (!datos.total && !aqui) return;                               // ni totales ni zona horaria conocida: no hay nada que decir
    box.classList.toggle("is-empty", !datos.total);
    var en = d.documentElement.dataset.lang === "en", loc = en ? "en" : "es-CO", nombre, num = new Intl.NumberFormat(loc);
    try { var dn = new Intl.DisplayNames([en ? "en" : "es"], { type: "region" }); nombre = function (c) { return dn.of(c); }; } catch (e) { nombre = function (c) { return c; }; }
    var una = datos.total === 1, uno = datos.n === 1;
    box.querySelector("[data-v-total]").textContent = num.format(datos.total);
    box.querySelector("[data-v-paises]").textContent = num.format(datos.n);
    box.querySelector("[data-v-txt-total]").textContent = en ? (una ? "person" : "people") : (una ? "persona" : "personas");
    box.querySelector("[data-v-txt-paises]").textContent = en ? (uno ? "country" : "countries") : (uno ? "país" : "países");
    var barra = box.querySelector("[data-v-bar]"), lista = box.querySelector("[data-v-list]"), top = datos.l.slice(0, TOP);
    if (aqui && !top.some(function (p) { return p[0] === aqui; })) top.push(datos.l.filter(function (p) { return p[0] === aqui; })[0] || [aqui, 0]);
    var suma = top.reduce(function (s, p) { return s + p[1]; }, 0), resto = Math.max(0, datos.total - suma);
    barra.textContent = ""; lista.textContent = "";
    top.concat(resto ? [["", resto]] : []).forEach(function (p) {
      var s = d.createElement("i"), li = d.createElement("li"), b = d.createElement("b"), tuyo = p[0] && p[0] === aqui;
      s.style.flexGrow = p[1] || 1; if (p[1] || !datos.total) barra.appendChild(s);
      li.textContent = p[0] ? nombre(p[0]) : (en ? "Other places" : "Otros lugares");
      if (p[1]) { b.textContent = num.format(p[1]); li.appendChild(b); }
      if (tuyo) { s.className = li.className = "is-you"; var u = d.createElement("span"); u.textContent = en ? "you are here" : "aquí estás tú"; li.appendChild(u); }
      lista.appendChild(li);
    });
    box.hidden = false;
  }
  d.addEventListener("estudio:lang", pintar);

  var nuevo = false, listo = null;
  // se cuenta cuando la persona lleva unos segundos con la página a la vista, no en una carga de paso
  function empezar() { if (!listo) listo = contar().then(function (v) { nuevo = v; }, function () { /* sin red */ }); return listo; }
  function esperar() { if (d.visibilityState === "visible") setTimeout(empezar, 4000); else d.addEventListener("visibilitychange", esperar, { once: true }); }
  esperar();
  var ancla = box.parentElement, io = new IntersectionObserver(function (es) {
    if (!es.some(function (e) { return e.isIntersecting; })) return;
    io.disconnect(); pintar();
    empezar().then(function () { return consultar(nuevo); }).then(function (r) { if (r) { datos = r; pintar(); } }).catch(function () { /* queda solo el país de quien mira */ });
  }, { rootMargin: "400px" });
  io.observe(ancla);
})(document, window);
