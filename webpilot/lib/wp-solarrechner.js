/* ==========================================================================
   FastSite Solarrechner (FSSR V1) – Frontend-Engine
   Offizielle Schweizer Bundesdaten (sonnendach.ch + Swissimage + ElCom)
   100 % ss, 0 Emojis, 0 innerHTML mit Fremd-/Nutzerdaten, AbortController,
   stabiler Idempotency-Key (Rotation nur bei fachlicher Aenderung).
   ========================================================================== */
(function () {
  "use strict";

  var DEFAULT_CONFIG = {
    strompreis_fallback: 0.29,
    ruecklief_chf: 0.12,
    eiv_bis30_angebaut: 360,
    eiv_bis30_integriert: 400,
    eiv_ab30_angebaut: 300,
    eiv_ab30_integriert: 340,
    speicher_pro_kwh_chf: 850,
    wallbox_chf: 2400,
    wp_chf: 38000,
    wp_foerderung_chf: 6000,
    pv_marge_faktor: 1.0,
    min_kwp: 4,
    start_kwp: 10,
    brand_primary: "#C81E1E",
    brand_dark: "#111318",
    send_visitor_pdf: false
  };

  var CONST = {
    mwst: 0.081,
    evqOhne: 0.30,
    evqSpeicher: 0.60,
    evqWallbox: 0.05,
    evqWp: 0.10,
    evqMax: 0.85,
    betriebProKwp: 30,
    degradation: 0.005,
    wrErsatz: 2000,
    jahre: 20,
    spanne: 0.10,
    kwpProM2: 0.20,
    grundBasis: 4048,
    grundJePerson: 593.5,
    kwhProKm: 0.20
  };

  var APPLIANCES = [
    { key: "wpheizung", title: "Wärmepumpenheizung", desc: "rund 5'000 kWh im Jahr", kwh: 5000 },
    { key: "eheizung", title: "Elektroheizung", desc: "rund 14'000 kWh im Jahr", kwh: 14000 },
    { key: "boiler", title: "Elektroboiler", desc: "rund 900 kWh je Person", kwh: 0 },
    { key: "eauto", title: "Elektroauto", desc: "nach Ihrer Jahresfahrleistung (nach Auswahl einstellbar)", kwh: 0 },
    { key: "whirl", title: "Whirlpool im Freien", desc: "rund 4'000 kWh im Jahr", kwh: 4000 },
    { key: "sauna", title: "Sauna", desc: "rund 500 kWh im Jahr", kwh: 500 }
  ];

  var BFE_MONTH_RAW = [0.032, 0.052, 0.090, 0.115, 0.132, 0.140, 0.142, 0.125, 0.095, 0.058, 0.031, 0.024];
  var BFE_MONTH_SUM = BFE_MONTH_RAW.reduce(function (a, b) { return a + b; }, 0);
  var BFE_MONTH_WEIGHTS = BFE_MONTH_RAW.map(function (w) { return w / BFE_MONTH_SUM; });
  var MONTH_LABELS = ["Jan", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
  var SCENARIOS = [
    { rate: 0, label: "Stabil (0 %/J.)" },
    { rate: 0.02, label: "Realistisch (+2 %/J.)" },
    { rate: 0.04, label: "Preissprung (+4 %/J.)" }
  ];
  var TIMELINES = ["Bald (0\u20133 Mt.)", "In 3\u201312 Monaten", "Erst informieren"];

  var CANTON_NAMES = {
    AG: "Aargau",
    AI: "Appenzell Innerrhoden",
    AR: "Appenzell Ausserrhoden",
    BE: "Bern",
    BL: "Basel-Landschaft",
    BS: "Basel-Stadt",
    FR: "Freiburg",
    GE: "Genf",
    GL: "Glarus",
    GR: "Graubünden",
    JU: "Jura",
    LU: "Luzern",
    NE: "Neuenburg",
    NW: "Nidwalden",
    OW: "Obwalden",
    SG: "St. Gallen",
    SH: "Schaffhausen",
    SO: "Solothurn",
    SZ: "Schwyz",
    TG: "Thurgau",
    TI: "Tessin",
    UR: "Uri",
    VD: "Waadt",
    VS: "Wallis",
    ZG: "Zug",
    ZH: "Zürich"
  };
  var CANTON_LOW_TAX = { ZG: true, SZ: true, NW: true, OW: true, AI: true, AR: true };
  var CANTON_HIGH_TAX = { BS: true, GE: true, VD: true, NE: true, JU: true };

  function getCantonTaxBand(code) {
    var c = String(code || "").trim().toUpperCase();
    var name = CANTON_NAMES[c] || "";
    if (CANTON_LOW_TAX[c]) return { name: name, low: 0.10, high: 0.18, label: "10 bis 18 %" };
    if (CANTON_HIGH_TAX[c]) return { name: name, low: 0.20, high: 0.30, label: "20 bis 30 %" };
    return { name: name, low: 0.15, high: 0.25, label: "15 bis 25 %" };
  }

  var CLASS_COLORS = {
    1: "#DC2626",
    2: "#EA580C",
    3: "#EAB308",
    4: "#65A30D",
    5: "#15803D"
  };

  var CLASS_LABELS = {
    1: "geringe Eignung",
    2: "mittlere Eignung",
    3: "gute Eignung",
    4: "sehr gute Eignung",
    5: "hervorragende Eignung"
  };

  function clamp(val, min, max, fallback) {
    var n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function fmtInt(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) v = 0;
    return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'");
  }

  function fmtDec1(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) v = 0;
    return (Math.round(v * 10) / 10).toFixed(1);
  }

  function fmtRp(chf) {
    var v = Number(chf);
    if (!Number.isFinite(v)) v = 0;
    return (v * 100).toFixed(2);
  }

  function fmtRp1(chf) {
    var v = Number(chf);
    if (!Number.isFinite(v)) v = 0;
    return (v * 100).toFixed(1);
  }

  function extractSwissPlz(text) {
    var m = String(text || "").match(/\b([1-9]\d{3})\b/);
    return m ? m[1] : "";
  }

  function round100(v) {
    var n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n / 100) * 100;
  }

  function formatRange(v) {
    var lo = round100(v * (1 - CONST.spanne));
    var hi = round100(v * (1 + CONST.spanne));
    return "CHF " + fmtInt(lo) + " – " + fmtInt(hi);
  }

  function directionLabel(deg) {
    var g = Number(deg) || 0;
    if (g <= -157.5 || g >= 157.5) return "Nord";
    if (g < -112.5) return "Nordost";
    if (g < -67.5) return "Ost";
    if (g < -22.5) return "Südost";
    if (g <= 22.5) return "Süd";
    if (g <= 67.5) return "Südwest";
    if (g <= 112.5) return "West";
    return "Nordwest";
  }

  function pointInRing(x, y, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var xi = ring[i][0], yi = ring[i][1];
      var xj = ring[j][0], yj = ring[j][1];
      if (((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)) {
        inside = !inside;
      }
    }
    return inside;
  }

  function randomIdemKey() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return "fssr-" + window.crypto.randomUUID();
    }
    var buf = new Uint8Array(12);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(buf);
    } else {
      for (var i = 0; i < buf.length; i++) buf[i] = Math.floor(Math.random() * 256);
    }
    var hex = "";
    for (var j = 0; j < buf.length; j++) hex += buf[j].toString(16).padStart(2, "0");
    return "fssr-" + hex;
  }

  function collectAttribution() {
    var params = new URLSearchParams(window.location.search || "");
    var keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];
    var out = {};
    for (var i = 0; i < keys.length; i++) {
      var v = params.get(keys[i]);
      if (v && v.trim()) out[keys[i]] = v.trim().slice(0, 120);
    }
    return out;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createSvgIcon(paths, size) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.75");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "fssr-svg");
    if (size) {
      svg.style.width = size + "px";
      svg.style.height = size + "px";
    }
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(ns, paths[i].tag || "path");
      var attrs = paths[i].attrs || {};
      var keys = Object.keys(attrs);
      for (var k = 0; k < keys.length; k++) p.setAttribute(keys[k], attrs[keys[k]]);
      svg.appendChild(p);
    }
    return svg;
  }

  function iconCheck() {
    return createSvgIcon([{ tag: "polyline", attrs: { points: "20 6 9 17 4 12" } }], 12);
  }

  function iconMapPin() {
    return createSvgIcon([
      { tag: "path", attrs: { d: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" } },
      { tag: "circle", attrs: { cx: "12", cy: "10", r: "3" } }
    ], 15);
  }

  function iconShare() {
    return createSvgIcon([
      { tag: "circle", attrs: { cx: "18", cy: "5", r: "3" } },
      { tag: "circle", attrs: { cx: "6", cy: "12", r: "3" } },
      { tag: "circle", attrs: { cx: "18", cy: "19", r: "3" } },
      { tag: "line", attrs: { x1: "8.59", y1: "13.51", x2: "15.42", y2: "17.49" } },
      { tag: "line", attrs: { x1: "15.41", y1: "6.51", x2: "8.59", y2: "10.49" } }
    ], 15);
  }

  function iconChevron() {
    return createSvgIcon([
      { tag: "polyline", attrs: { points: "6 9 12 15 18 9" } }
    ], 14);
  }

  function svgEl(tag, attrs, text) {
    var n = document.createElementNS("http://www.w3.org/2000/svg", tag);
    if (attrs) {
      var ks = Object.keys(attrs);
      for (var i = 0; i < ks.length; i++) n.setAttribute(ks[i], String(attrs[ks[i]]));
    }
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function iconClose() {
    return createSvgIcon([
      { tag: "line", attrs: { x1: "18", y1: "6", x2: "6", y2: "18" } },
      { tag: "line", attrs: { x1: "6", y1: "6", x2: "18", y2: "18" } }
    ], 15);
  }

  function mergeConfig(raw) {
    var out = {};
    var keys = Object.keys(DEFAULT_CONFIG);
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      out[k] = raw && raw[k] !== undefined && raw[k] !== null ? raw[k] : DEFAULT_CONFIG[k];
    }
    out.strompreis_fallback = clamp(out.strompreis_fallback, 0.05, 1.50, DEFAULT_CONFIG.strompreis_fallback);
    out.ruecklief_chf = clamp(out.ruecklief_chf, 0.0, 0.80, DEFAULT_CONFIG.ruecklief_chf);
    out.eiv_bis30_angebaut = clamp(out.eiv_bis30_angebaut, 0, 1000, DEFAULT_CONFIG.eiv_bis30_angebaut);
    out.eiv_bis30_integriert = clamp(out.eiv_bis30_integriert, 0, 1000, DEFAULT_CONFIG.eiv_bis30_integriert);
    out.eiv_ab30_angebaut = clamp(out.eiv_ab30_angebaut, 0, 1000, DEFAULT_CONFIG.eiv_ab30_angebaut);
    out.eiv_ab30_integriert = clamp(out.eiv_ab30_integriert, 0, 1000, DEFAULT_CONFIG.eiv_ab30_integriert);
    out.speicher_pro_kwh_chf = clamp(out.speicher_pro_kwh_chf, 100, 2000, DEFAULT_CONFIG.speicher_pro_kwh_chf);
    out.wallbox_chf = clamp(out.wallbox_chf, 500, 15000, DEFAULT_CONFIG.wallbox_chf);
    out.wp_chf = clamp(out.wp_chf, 5000, 150000, DEFAULT_CONFIG.wp_chf);
    out.wp_foerderung_chf = clamp(out.wp_foerderung_chf, 0, 30000, DEFAULT_CONFIG.wp_foerderung_chf);
    out.pv_marge_faktor = clamp(out.pv_marge_faktor, 0.70, 1.50, DEFAULT_CONFIG.pv_marge_faktor);
    out.min_kwp = clamp(out.min_kwp, 2, 30, DEFAULT_CONFIG.min_kwp);
    out.start_kwp = clamp(out.start_kwp, 3, 50, DEFAULT_CONFIG.start_kwp);
    if (!/^#[0-9a-fA-F]{6}$/.test(String(out.brand_primary || ""))) out.brand_primary = DEFAULT_CONFIG.brand_primary;
    if (!/^#[0-9a-fA-F]{6}$/.test(String(out.brand_dark || ""))) out.brand_dark = DEFAULT_CONFIG.brand_dark;
    out.send_visitor_pdf = (raw && typeof raw.send_visitor_pdf === "boolean") ? raw.send_visitor_pdf : DEFAULT_CONFIG.send_visitor_pdf;
    return out;
  }

  function calculateSolar(cfg, st) {
    var kwp = clamp(st.kwp, 1, 500, cfg.start_kwp);
    var spezErtrag = clamp(st.spezErtrag, 600, 1500, 950);
    var verbrauch = clamp(st.verbrauch, 500, 100000, 3500);
    var strompreis = clamp(st.strompreisChf, 0.05, 1.50, cfg.strompreis_fallback);
    var bauart = st.bauart === "integriert" ? "integriert" : "angebaut";
    var speicherKwh = st.speicher ? clamp(st.speicherKwh, 1, 100, 10) : 0;

    var produktion = kwp * spezErtrag;
    var pvBaseExkl = Math.min(1628 * kwp + 5278, 681 * kwp + 76265) * cfg.pv_marge_faktor;
    if (bauart === "integriert") pvBaseExkl *= 1.15;
    var invPv = pvBaseExkl * (1 + CONST.mwst);
    var invSp = st.speicher ? speicherKwh * cfg.speicher_pro_kwh_chf : 0;
    var invWb = st.wallbox ? cfg.wallbox_chf : 0;
    var invWp = st.wp ? cfg.wp_chf : 0;
    var brutto = invPv + invSp + invWb + invWp;

    var eivK = Math.min(kwp, 99.9);
    var rateBis30 = bauart === "integriert" ? cfg.eiv_bis30_integriert : cfg.eiv_bis30_angebaut;
    var rateAb30 = bauart === "integriert" ? cfg.eiv_ab30_integriert : cfg.eiv_ab30_angebaut;
    var foerderPv = Math.min(eivK, 30) * rateBis30 + Math.max(0, eivK - 30) * rateAb30;
    var foerderWp = st.wp ? cfg.wp_foerderung_chf : 0;
    var netto = Math.max(0, brutto - foerderPv - foerderWp);

    var evq = st.speicher ? CONST.evqSpeicher : CONST.evqOhne;
    if (st.wallbox) evq += CONST.evqWallbox;
    if (st.wp) evq += CONST.evqWp;
    evq = Math.min(evq, CONST.evqMax);

    var eigen = produktion * evq;
    var einsp = produktion - eigen;
    var ersparnisEigen = eigen * strompreis;
    var verguetungEinsp = einsp * cfg.ruecklief_chf;
    var betrieb = kwp * CONST.betriebProKwp;
    var nettoJahr = ersparnisEigen + verguetungEinsp - betrieb;

    var szenario = clamp(st.szenario !== undefined ? st.szenario : 0.02, 0, 0.08, 0.02);
    var cumSeries = [-netto];
    var cum = -netto;
    var prod20 = 0;
    var breakEvenYear = null;
    for (var j = 0; j < CONST.jahre; j++) {
      var degFactor = Math.pow(1 - CONST.degradation, j);
      prod20 += produktion * degFactor;
      var priceFactor = Math.pow(1 + szenario, j);
      var yearCf = (eigen * degFactor * strompreis * priceFactor + einsp * degFactor * cfg.ruecklief_chf) - betrieb;
      if (j === 14) yearCf -= CONST.wrErsatz;
      var prevCum = cum;
      cum += yearCf;
      cumSeries.push(cum);
      if (breakEvenYear === null && prevCum < 0 && cum >= 0) {
        var frac = yearCf > 0 ? (-prevCum / yearCf) : 0;
        breakEvenYear = j + frac;
      }
    }
    var vorteil20 = cum;
    var amort = breakEvenYear !== null ? breakEvenYear : (nettoJahr > 0 ? netto / nettoJahr : null);
    var pvNetto = Math.max(0, invPv - foerderPv);
    var solarPreisChf = prod20 > 0 ? (pvNetto + CONST.jahre * betrieb + CONST.wrErsatz) / prod20 : 0;
    var ratio = verbrauch > 0 ? produktion / verbrauch : 1;
    var autBase = 0.38 * (1 - Math.exp(-1.15 * ratio));
    var autSpBoost = st.speicher
      ? 0.32 * (1 - Math.exp(-0.22 * speicherKwh)) * (1 - Math.exp(-0.9 * ratio))
      : 0;
    var autExtra = (st.wallbox ? 0.03 : 0) + (st.wp ? 0.02 : 0);
    var autarkie = Math.min(0.85, Math.max(0.05, autBase + autSpBoost + autExtra));

    return {
      kwp: kwp,
      spezErtrag: spezErtrag,
      verbrauch: verbrauch,
      strompreis: strompreis,
      produktion: produktion,
      invPv: invPv,
      invSp: invSp,
      invWb: invWb,
      invWp: invWp,
      brutto: brutto,
      foerderPv: foerderPv,
      foerderWp: foerderWp,
      netto: netto,
      solarPreisChf: solarPreisChf,
      autarkie: autarkie,
      evq: evq,
      eigen: eigen,
      einsp: einsp,
      ersparnisEigen: ersparnisEigen,
      verguetungEinsp: verguetungEinsp,
      betrieb: betrieb,
      nettoJahr: nettoJahr,
      vorteil20: vorteil20,
      amort: amort,
      szenario: szenario,
      cumSeries: cumSeries,
      breakEvenYear: breakEvenYear
    };
  }

  function initFssrWidget(rootEl, bootstrap) {
    var slug = String(bootstrap.slug || rootEl.getAttribute("data-fssr-slug") || "").trim().toLowerCase();
    var displayName = String(bootstrap.display_name || "FastSite Solarrechner").trim();
    var cfg = mergeConfig(bootstrap.fssr_config || {});
    var isEmbed = Boolean(
      bootstrap.embed ||
      rootEl.getAttribute("data-fssr-embed") === "1" ||
      window.self !== window.top
    );
    var isStandalone = document.body && document.body.classList.contains("fssr-mode-standalone");
    var apiBase = String(rootEl.getAttribute("data-fssr-api-base") || "").replace(/\/+$/, "");

    rootEl.classList.add("fssr-root");
    rootEl.style.setProperty("--fssr-primary", cfg.brand_primary);
    rootEl.style.setProperty("--fssr-dark", cfg.brand_dark);

    var state = {
      slug: slug,
      displayName: displayName,
      formToken: String(bootstrap.form_token || ""),
      adresse: "",
      lat: null,
      lon: null,
      facets: [],
      selectedIds: [],
      manualMode: false,
      kwpMax: Math.max(cfg.min_kwp, cfg.start_kwp),
      spezErtrag: 950,
      kwp: Math.max(cfg.min_kwp, cfg.start_kwp),
      variante: "voll",
      bauart: "angebaut",
      verbrauchModus: "rechnen",
      personen: 3,
      geraete: {},
      km: 12500,
      verbrauch: 3450,
      speicher: false,
      speicherKwh: 10,
      wallbox: false,
      wp: false,
      szenario: 0.02,
      strompreisChf: cfg.strompreis_fallback,
      tarifManualOverride: false,
      tarifInfo: {
        source: "fallback",
        operator: "",
        municipality: "",
        canton: "",
        year: null,
        strompreis_chf: cfg.strompreis_fallback,
        multiple_operators: false
      },
      name: "",
      email: "",
      phone: "",
      zeitrahmen: "",
      message: "",
      honeypot: "",
      submitting: false,
      submitted: false,
      submittedVisitorPdf: false,
      submittedRef: "",
      submittedSummary: "",
      submitError: "",
      submitNotice: "",
      idempotencyKey: randomIdemKey(),
      idempotencyFp: ""
    };

    var map = null;
    var mapLayers = [];
    var searchTimer = null;
    var searchAbort = null;
    var searchGen = 0;
    var roofAbort = null;
    var tarifAbort = null;
    var loadGen = 0;

    function computeFingerprint() {
      return JSON.stringify([
        state.slug,
        state.adresse,
        Math.round(state.kwp * 10),
        Math.round(state.spezErtrag),
        state.bauart,
        Math.round(state.verbrauch),
        state.speicher,
        state.speicherKwh,
        state.wallbox,
        state.wp,
        Math.round(state.strompreisChf * 10000),
        state.name.trim(),
        state.email.trim().toLowerCase(),
        state.phone.trim(),
        state.zeitrahmen,
        state.message.trim()
      ]);
    }

    function markFactChanged() {
      var nextFp = computeFingerprint();
      if (state.idempotencyFp && nextFp !== state.idempotencyFp) {
        state.idempotencyKey = randomIdemKey();
      }
      state.idempotencyFp = nextFp;
      rootEl.setAttribute("data-fssr-idempotency-key", state.idempotencyKey);
    }

    // Build static skeleton cleanly without innerHTML
    while (rootEl.firstChild) rootEl.removeChild(rootEl.firstChild);

    // Header
    var header = el("div", "fssr-head");
    header.appendChild(el("span", "fssr-kicker", "SOLARRECHNER · OFFIZIELLE BUNDESDATEN"));
    var headingTag = isStandalone && !isEmbed ? "h1" : "h2";
    header.appendChild(el(headingTag, "fssr-title", "Solaranlage für Ihr Dach berechnen"));
    var subtitleEl = el(
      "p",
      "fssr-subtitle",
      "Prüfen Sie Ihr Dachpotenzial mit offiziellen Geodaten des Bundes, aktuellem ElCom-Gemeindetarif und " +
        "unverbindlicher Erst-Einschätzung von " +
        displayName +
        "."
    );
    header.appendChild(subtitleEl);
    rootEl.appendChild(header);

    // 12-Col Grid
    var grid = el("div", "fssr-grid");
    var colMain = el("div", "fssr-col-main");
    var colSide = el("div", "fssr-col-side");
    grid.appendChild(colMain);
    grid.appendChild(colSide);
    rootEl.appendChild(grid);

    var bottomGrid = el("div", "fssr-bottom-grid");
    rootEl.appendChild(bottomGrid);

    // ---------------- SCHRITT 1: Adresse & Dachkarte ----------------
    var cardStep1 = el("section", "fssr-card");
    cardStep1.setAttribute("data-fssr-step", "1");
    var head1 = el("div", "fssr-step-head");
    var head1Left = el("div");
    head1Left.appendChild(el("span", "fssr-step-num", "Schritt 1 von 4"));
    head1Left.appendChild(el("h3", "fssr-step-title", "Adresse eingeben & Dachflächen wählen"));
    head1.appendChild(head1Left);
    cardStep1.appendChild(head1);

    var searchWrap = el("div", "fssr-search-wrap");
    var addrLabel = el("label", "fssr-label", "Schweizer Gebäudeadresse");
    addrLabel.setAttribute("for", "fssr-addr-input");
    searchWrap.appendChild(addrLabel);

    var inputRow = el("div", "fssr-input-row");
    var addrInput = el("input", "fssr-input fssr-input-search");
    addrInput.id = "fssr-addr-input";
    addrInput.type = "text";
    addrInput.autocomplete = "off";
    addrInput.placeholder = "z. B. Bahnhofstrasse 10, 5000 Aarau";
    addrInput.setAttribute("aria-label", "Schweizer Gebäudeadresse");
    inputRow.appendChild(addrInput);

    var clearBtn = el("button", "fssr-clear-btn");
    clearBtn.type = "button";
    clearBtn.id = "fssr-addr-clear";
    clearBtn.setAttribute("aria-label", "Adresse leeren");
    clearBtn.hidden = true;
    clearBtn.appendChild(iconClose());
    inputRow.appendChild(clearBtn);
    searchWrap.appendChild(inputRow);

    var sugBox = el("div", "fssr-suggestions");
    sugBox.id = "fssr-suggestions";
    sugBox.hidden = true;
    searchWrap.appendChild(sugBox);
    cardStep1.appendChild(searchWrap);

    var inlineActions = el("div", "fssr-inline-actions");
    var manualStartBtn = el("button", "fssr-btn-link", "Ohne Adresse mit Richtwerten rechnen");
    manualStartBtn.type = "button";
    manualStartBtn.id = "fssr-manual-btn";
    inlineActions.appendChild(manualStartBtn);
    inlineActions.appendChild(el("span", "fssr-hint", "Datenquelle: swisstopo / sonnendach.ch"));
    cardStep1.appendChild(inlineActions);

    var mapPanel = el("div", "fssr-map-panel");
    mapPanel.id = "fssr-map-panel";
    mapPanel.hidden = true;

    var mapBar = el("div", "fssr-map-bar");
    var mapAddrEl = el("div", "fssr-map-addr");
    mapAddrEl.id = "fssr-map-addr";
    mapBar.appendChild(mapAddrEl);

    var mapControls = el("div", "fssr-map-controls");
    var btnSelectGood = el("button", "fssr-btn fssr-btn-sm", "Alle geeigneten Flächen");
    btnSelectGood.type = "button";
    btnSelectGood.id = "fssr-select-good";
    var btnClearFacets = el("button", "fssr-btn fssr-btn-sm", "Auswahl leeren");
    btnClearFacets.type = "button";
    btnClearFacets.id = "fssr-clear-facets";
    mapControls.appendChild(btnSelectGood);
    mapControls.appendChild(btnClearFacets);
    mapBar.appendChild(mapControls);
    mapPanel.appendChild(mapBar);

    var mapBox = el("div", "fssr-map-box");
    mapBox.id = "fssr-map";
    mapPanel.appendChild(mapBox);

    var mapLegend = el("div", "fssr-map-legend");
    var legendDefs = [
      { color: "#15803D", text: "Hervorragend" },
      { color: "#65A30D", text: "Sehr gut" },
      { color: "#EAB308", text: "Gut" },
      { color: "#EA580C", text: "Mittel" },
      { color: "#DC2626", text: "Gering" }
    ];
    for (var li = 0; li < legendDefs.length; li++) {
      var item = el("span", "fssr-legend-item");
      var sw = el("span", "fssr-swatch");
      sw.style.backgroundColor = legendDefs[li].color;
      item.appendChild(sw);
      item.appendChild(document.createTextNode(legendDefs[li].text));
      mapLegend.appendChild(item);
    }
    var mapLegendHead = el(
      "div",
      "fssr-hint",
      "Sonneneignung pro Dachfläche (je grüner, desto mehr Sonne trifft im Jahr aufs Dach):"
    );
    mapLegendHead.style.marginTop = "10px";
    mapLegendHead.style.marginBottom = "4px";
    mapLegendHead.style.color = "var(--fssr-dark)";
    mapLegendHead.style.fontWeight = "600";
    mapPanel.appendChild(mapLegendHead);
    mapLegend.style.marginTop = "2px";
    mapPanel.appendChild(mapLegend);
    var mapLegendTip = el(
      "div",
      "fssr-hint",
      "Tipp: Klicken Sie auf eine Dachfläche in der Karte, um sie ein- oder abzuwählen."
    );
    mapLegendTip.style.marginTop = "6px";
    mapPanel.appendChild(mapLegendTip);

    var roofStatusBox = el("div");
    roofStatusBox.id = "fssr-roof-status";
    mapPanel.appendChild(roofStatusBox);

    cardStep1.appendChild(mapPanel);
    colMain.appendChild(cardStep1);

    // ---------------- SCHRITT 2: Lokaler ElCom-Stromtarif ----------------
    var cardStep2 = el("section", "fssr-card");
    cardStep2.setAttribute("data-fssr-step", "2");
    var head2 = el("div", "fssr-step-head");
    var head2Left = el("div");
    head2Left.appendChild(el("span", "fssr-step-num", "Schritt 2 von 4"));
    head2Left.appendChild(el("h3", "fssr-step-title", "Lokaler Stromtarif (ElCom)"));
    head2.appendChild(head2Left);
    cardStep2.appendChild(head2);

    var tarifRow = el("div", "fssr-tarif-row");
    var tarifMeta = el("div", "fssr-tarif-meta");
    var tarifBadge = el("span", "fssr-badge");
    tarifBadge.id = "fssr-tarif-badge";
    tarifMeta.appendChild(tarifBadge);
    var tarifSub = el("div", "fssr-hint");
    tarifSub.id = "fssr-tarif-sub";
    tarifMeta.appendChild(tarifSub);
    tarifRow.appendChild(tarifMeta);

    var tarifEdit = el("div", "fssr-tarif-edit");
    var tarifLbl = el("label", "fssr-label", "Strompreis (CHF/kWh)");
    tarifLbl.setAttribute("for", "fssr-tarif-input");
    tarifEdit.appendChild(tarifLbl);
    var tarifInput = el("input", "fssr-input fssr-num");
    tarifInput.id = "fssr-tarif-input";
    tarifInput.type = "number";
    tarifInput.step = "0.01";
    tarifInput.min = "0.05";
    tarifInput.max = "1.50";
    tarifInput.value = state.strompreisChf.toFixed(2);
    tarifEdit.appendChild(tarifInput);
    tarifRow.appendChild(tarifEdit);
    cardStep2.appendChild(tarifRow);

    var tarifResetBtn = el("button", "fssr-btn-link", "Wieder offiziellen ElCom-Tarif übernehmen");
    tarifResetBtn.type = "button";
    tarifResetBtn.id = "fssr-tarif-reset";
    tarifResetBtn.hidden = true;
    cardStep2.appendChild(tarifResetBtn);

    var tarifMultiNotice = el("div", "fssr-notice fssr-notice-warn");
    tarifMultiNotice.id = "fssr-tarif-multi";
    tarifMultiNotice.hidden = true;
    cardStep2.appendChild(tarifMultiNotice);

    colMain.appendChild(cardStep2);

    // ---------------- SCHRITT 3: Verbrauch, Anlagengrösse & Komponenten ----------------
    var cardStep3 = el("section", "fssr-card");
    cardStep3.setAttribute("data-fssr-step", "3");
    var head3 = el("div", "fssr-step-head");
    var head3Left = el("div");
    head3Left.appendChild(el("span", "fssr-step-num", "Schritt 3 von 4"));
    head3Left.appendChild(el("h3", "fssr-step-title", "Verbrauch, Anlagengrösse & Komponenten"));
    head3.appendChild(head3Left);
    cardStep3.appendChild(head3);

    // 3A: Stromverbrauch
    var consWrap = el("div");
    consWrap.appendChild(el("div", "fssr-label", "Jährlicher Stromverbrauch"));
    var consTabs = el("div", "fssr-tabs");
    var tabCalc = el("button", "fssr-tab is-active", "Haushalt abschätzen");
    tabCalc.type = "button";
    tabCalc.setAttribute("data-fssr-tab", "rechnen");
    var tabManual = el("button", "fssr-tab", "kWh direkt eingeben");
    tabManual.type = "button";
    tabManual.setAttribute("data-fssr-tab", "hand");
    consTabs.appendChild(tabCalc);
    consTabs.appendChild(tabManual);
    consWrap.appendChild(consTabs);

    var paneCalc = el("div");
    paneCalc.id = "fssr-pane-calc";
    var persRow = el("div", "fssr-slider-head");
    var persLeft = el("div");
    persLeft.appendChild(el("span", "fssr-label", "Personen im Haushalt"));
    var consDisplay = el("div", "fssr-hint fssr-num");
    consDisplay.id = "fssr-cons-display";
    persLeft.appendChild(consDisplay);
    persRow.appendChild(persLeft);

    var stepper = el("div", "fssr-stepper");
    var btnPersMinus = el("button", "fssr-stepper-btn", "−");
    btnPersMinus.type = "button";
    btnPersMinus.id = "fssr-pers-minus";
    btnPersMinus.setAttribute("aria-label", "Eine Person weniger");
    var persVal = el("span", "fssr-stepper-val fssr-num", String(state.personen));
    persVal.id = "fssr-pers-val";
    var btnPersPlus = el("button", "fssr-stepper-btn", "+");
    btnPersPlus.type = "button";
    btnPersPlus.id = "fssr-pers-plus";
    btnPersPlus.setAttribute("aria-label", "Eine Person mehr");
    stepper.appendChild(btnPersMinus);
    stepper.appendChild(persVal);
    stepper.appendChild(btnPersPlus);
    persRow.appendChild(stepper);
    paneCalc.appendChild(persRow);

    var appHead = el("div", "fssr-label", "Welche grossen Stromverbraucher haben Sie heute schon? (optional)");
    appHead.style.marginTop = "14px";
    paneCalc.appendChild(appHead);
    var appSub = el(
      "div",
      "fssr-hint",
      "Für eine genauere Schätzung Ihres heutigen Jahresverbrauchs \u2013 verursacht hier noch keine Kosten."
    );
    appSub.style.marginTop = "2px";
    appSub.style.marginBottom = "8px";
    paneCalc.appendChild(appSub);

    var appGrid = el("div", "fssr-appliance-grid");
    appGrid.id = "fssr-appliances";
    paneCalc.appendChild(appGrid);

    var kmRow = el("div", "fssr-field-group");
    kmRow.id = "fssr-km-row";
    kmRow.hidden = true;
    var kmLbl = el("label", "fssr-label", "Fahrleistung Elektroauto (km pro Jahr)");
    kmLbl.setAttribute("for", "fssr-km-input");
    kmRow.appendChild(kmLbl);
    var kmInput = el("input", "fssr-input fssr-num");
    kmInput.id = "fssr-km-input";
    kmInput.type = "number";
    kmInput.min = "0";
    kmInput.max = "100000";
    kmInput.step = "500";
    kmInput.value = String(state.km);
    kmRow.appendChild(kmInput);
    paneCalc.appendChild(kmRow);
    consWrap.appendChild(paneCalc);

    var paneManual = el("div");
    paneManual.id = "fssr-pane-manual";
    paneManual.hidden = true;
    var manLbl = el("label", "fssr-label", "Ihr Jahresverbrauch laut Stromrechnung (kWh)");
    manLbl.setAttribute("for", "fssr-cons-manual");
    paneManual.appendChild(manLbl);
    var manInput = el("input", "fssr-input fssr-num");
    manInput.id = "fssr-cons-manual";
    manInput.type = "number";
    manInput.min = "500";
    manInput.max = "100000";
    manInput.step = "100";
    manInput.value = String(state.verbrauch);
    paneManual.appendChild(manInput);
    consWrap.appendChild(paneManual);

    cardStep3.appendChild(consWrap);

    // 3B: Anlagengrösse & Bauart
    var sizeWrap = el("div", "fssr-field-group");
    sizeWrap.appendChild(el("div", "fssr-label", "Wie gross soll Ihre Solaranlage sein?"));
    var sizeOptGrid = el("div", "fssr-opt-grid");
    sizeOptGrid.id = "fssr-size-opts";
    sizeWrap.appendChild(sizeOptGrid);

    var kwpHint = el("div", "fssr-hint fssr-num");
    kwpHint.id = "fssr-kwp-hint";
    kwpHint.style.marginTop = "8px";
    sizeWrap.appendChild(kwpHint);

    var bauartGroup = el("div", "fssr-field-group");
    bauartGroup.appendChild(el("div", "fssr-label", "Bauart auf dem Dach"));
    var bauartGrid = el("div", "fssr-opt-grid");
    bauartGrid.id = "fssr-bauart-opts";
    bauartGroup.appendChild(bauartGrid);
    sizeWrap.appendChild(bauartGroup);
    cardStep3.appendChild(sizeWrap);

    // 3C: Optionale Komponenten
    var compWrap = el("div", "fssr-field-group");
    compWrap.appendChild(el("div", "fssr-label", "Neu zusammen mit der Solaranlage dazukaufen? (optional)"));
    var compSubHint = el(
      "div",
      "fssr-hint",
      "Wählen Sie, was gleich mitofferiert werden soll \u2013 fliesst in den Richtpreis ein."
    );
    compSubHint.style.marginTop = "2px";
    compSubHint.style.marginBottom = "8px";
    compWrap.appendChild(compSubHint);
    var compGrid = el("div", "fssr-comp-grid");
    compGrid.id = "fssr-comp-opts";
    compWrap.appendChild(compGrid);

    var spRow = el("div", "fssr-field-group");
    spRow.id = "fssr-speicher-row";
    spRow.hidden = true;
    var spHead = el("div", "fssr-slider-head");
    var spLbl = el("label", "fssr-label", "Speicherkapazität (kWh)");
    spLbl.setAttribute("for", "fssr-speicher-range");
    spHead.appendChild(spLbl);
    var spValBadge = el("span", "fssr-badge fssr-num", state.speicherKwh + " kWh");
    spValBadge.id = "fssr-speicher-val";
    spHead.appendChild(spValBadge);
    spRow.appendChild(spHead);
    var spRange = el("input", "fssr-range");
    spRange.id = "fssr-speicher-range";
    spRange.type = "range";
    spRange.min = "5";
    spRange.max = "30";
    spRange.step = "1";
    spRange.value = String(state.speicherKwh);
    spRow.appendChild(spRange);
    var spMarks = el("div", "fssr-range-marks fssr-num");
    spMarks.appendChild(el("span", "", "5 kWh"));
    spMarks.appendChild(el("span", "", "15 kWh"));
    spMarks.appendChild(el("span", "", "30 kWh"));
    spRow.appendChild(spMarks);
    compWrap.appendChild(spRow);

    cardStep3.appendChild(compWrap);
    colMain.appendChild(cardStep3);

    // ---------------- SCHRITT 4 (RECHTE SPALTE): Ergebnis & Smart-Anfrage ----------------
    var cardResult = el("section", "fssr-card");
    cardResult.setAttribute("data-fssr-step", "4");

    var heroMetric = el("div", "fssr-hero-metric");
    heroMetric.appendChild(el("div", "fssr-hero-kicker", "Richtpreis Nettoinvestition (±10 %)"));
    var heroPrice = el("div", "fssr-hero-price fssr-num");
    heroPrice.id = "fssr-hero-price";
    heroMetric.appendChild(heroPrice);
    var heroSub = el("div", "fssr-hero-sub fssr-num");
    heroSub.id = "fssr-hero-sub";
    heroMetric.appendChild(heroSub);
    cardResult.appendChild(heroMetric);

    var kpiRow = el("div", "fssr-kpi-row");
    var kpiAmortBox = el("div", "fssr-kpi-box");
    kpiAmortBox.appendChild(el("span", "fssr-kpi-lbl", "Amortisation"));
    var kpiAmortVal = el("span", "fssr-kpi-val fssr-num");
    kpiAmortVal.id = "fssr-kpi-amort";
    kpiAmortBox.appendChild(kpiAmortVal);

    var kpi20Box = el("div", "fssr-kpi-box");
    kpi20Box.appendChild(el("span", "fssr-kpi-lbl", "Vorteil über 20 Jahre"));
    var kpi20Val = el("span", "fssr-kpi-val fssr-num");
    kpi20Val.id = "fssr-kpi-vorteil";
    kpi20Box.appendChild(kpi20Val);

    kpiRow.appendChild(kpiAmortBox);
    kpiRow.appendChild(kpi20Box);
    cardResult.appendChild(kpiRow);

    var investSec = el("div", "fssr-table-sec");
    investSec.id = "fssr-invest-sec";
    cardResult.appendChild(investSec);

    var yieldSec = el("div", "fssr-table-sec");
    yieldSec.id = "fssr-yield-sec";
    cardResult.appendChild(yieldSec);

    var assumpDetails = el("details", "fssr-details");
    assumpDetails.appendChild(el("summary", "", "Berechnungsgrundlagen & Annahmen"));
    var assumpTable = el("table", "fssr-assump-table fssr-num");
    assumpTable.id = "fssr-assump-table";
    assumpDetails.appendChild(assumpTable);
    var assumpNote = el(
      "p",
      "fssr-hint",
      "Richtwerte für Solaranlage, Haushaltsverbrauch und Zusatz-Optionen basieren auf Schweizer Branchen-Referenzwerten (EnergieSchweiz, Swissolar, BFE) und dienen als unverbindliche Erstorientierung. Ihr Fachbetrieb erstellt daraus Ihre verbindliche Offerte."
    );
    assumpNote.style.marginTop = "10px";
    assumpDetails.appendChild(assumpNote);
    // Hebel 1: Interaktive 20-Jahres-Amortisationskurve + Szenario-Pills
    var curveSec = el("div", "fssr-chart-card");
    curveSec.id = "fssr-curve-card";
    var curveHead = el("div", "fssr-chart-head");
    curveHead.appendChild(el("h4", "fssr-table-title", "20-Jahres-Amortisationskurve"));
    var breakEvenBadge = el("span", "fssr-badge fssr-badge-ok fssr-num");
    breakEvenBadge.id = "fssr-breakeven-badge";
    curveHead.appendChild(breakEvenBadge);
    curveSec.appendChild(curveHead);

    var scenBar = el("div", "fssr-scenario-bar");
    scenBar.id = "fssr-scenario-bar";
    curveSec.appendChild(scenBar);

    var curveBox = el("div");
    curveBox.id = "fssr-curve-svg-wrap";
    curveSec.appendChild(curveBox);
    cardResult.appendChild(curveSec);

    // Hebel 2: 12-Monats-Ertrags- & Eigenverbrauchsprofil (BFE-Gewichte)
    var monthSec = el("div", "fssr-chart-card");
    monthSec.id = "fssr-month-card";
    var monthHead = el("div", "fssr-chart-head");
    monthHead.appendChild(el("h4", "fssr-table-title", "12-Monats-Ertrags- & Eigenverbrauchsprofil"));
    monthSec.appendChild(monthHead);
    var monthBox = el("div");
    monthBox.id = "fssr-month-svg-wrap";
    monthSec.appendChild(monthBox);
    var monthLegend = el("div", "fssr-chart-legend");
    var mlLeft = el("div", "fssr-map-legend");
    mlLeft.style.marginTop = "0";
    var legEig = el("span", "fssr-legend-item");
    var swEig = el("span", "fssr-swatch");
    swEig.style.backgroundColor = "var(--fssr-primary)";
    legEig.appendChild(swEig);
    legEig.appendChild(document.createTextNode("Eigenverbrauch"));
    var legEinsp = el("span", "fssr-legend-item");
    var swEinsp = el("span", "fssr-swatch");
    swEinsp.style.backgroundColor = "#B8B5AA";
    legEinsp.appendChild(swEinsp);
    legEinsp.appendChild(document.createTextNode("Einspeisung"));
    mlLeft.appendChild(legEig);
    mlLeft.appendChild(legEinsp);
    monthLegend.appendChild(mlLeft);
    monthLegend.appendChild(el("span", "", "Schweizer BFE-Monatsprofil"));
    monthSec.appendChild(monthLegend);
    cardResult.appendChild(monthSec);

    // Hebel 4: Konfiguration teilen (URL-Share-Link ohne PII)
    var shareBar = el("div", "fssr-share-bar");
    shareBar.appendChild(el("span", "fssr-hint", "Ohne persönliche Daten teilbar"));
    var shareBtn = el("button", "fssr-btn fssr-btn-sm");
    shareBtn.type = "button";
    shareBtn.id = "fssr-share-btn";
    shareBtn.appendChild(iconShare());
    var shareBtnTxt = el("span", "", "Konfiguration teilen");
    shareBtn.appendChild(shareBtnTxt);
    shareBar.appendChild(shareBtn);
    cardResult.appendChild(shareBar);

    cardResult.appendChild(assumpDetails);
    colSide.appendChild(cardResult);

    // Hebel 3: Kontext-bewusste Kluge Folgefragen (4 Chips, 100 % deterministisch)
    var cardFaq = el("section", "fssr-card");
    cardFaq.id = "fssr-smart-faq-card";
    cardFaq.appendChild(el("span", "fssr-step-num", "Kluge Folgefragen zu Ihrem Dach"));
    cardFaq.appendChild(el("h3", "fssr-step-title", "Antworten mit Ihren Live-Zahlen"));
    var faqList = el("div", "fssr-faq-list");
    faqList.id = "fssr-faq-list";
    cardFaq.appendChild(faqList);
    bottomGrid.appendChild(cardFaq);

    // Smart-Anfrage Form Card
    var cardLead = el("section", "fssr-card");
    cardLead.id = "fssr-lead-card";
    var leadHead = el("div", "fssr-step-head");
    var leadHeadLeft = el("div");
    leadHeadLeft.appendChild(el("span", "fssr-step-num", "Schritt 4 von 4"));
    var leadTitleEl = el(
      "h3",
      "fssr-step-title",
      cfg.send_visitor_pdf ? "PDF mit Ansprechpartner & allgemeinen Informationen anfordern" : "Kontaktdaten & allgemeine Informationen anfordern"
    );
    leadHeadLeft.appendChild(leadTitleEl);
    leadHead.appendChild(leadHeadLeft);
    cardLead.appendChild(leadHead);
    function getLeadIntroText() {
      return cfg.send_visitor_pdf
        ? "Sie erhalten ein unverbindliches 1-Seiten-Informations-PDF direkt per E-Mail – mit allgemeinen Eckdaten und Ihrem direkten Ansprechpartner (keine Offerte)."
        : "Unverbindliche Kontaktanfrage ohne automatisches PDF – wir melden uns persönlich bei Ihnen und besprechen Ihr Projekt im Detail.";
    }
    var leadIntroNote = el("p", "fssr-hint", getLeadIntroText());
    leadIntroNote.id = "fssr-lead-intro";
    leadIntroNote.style.margin = "-4px 0 12px";
    cardLead.appendChild(leadIntroNote);

    var leadFormWrap = el("div");
    leadFormWrap.id = "fssr-lead-body";
    cardLead.appendChild(leadFormWrap);
    bottomGrid.appendChild(cardLead);

    // ---------------- Render Helpers ----------------
    function renderTarifUI() {
      var ti = state.tarifInfo;
      if (ti.source === "elcom_lindas" && ti.operator) {
        tarifBadge.className = "fssr-badge fssr-badge-ok fssr-num";
        var parts = [ti.operator, fmtRp(state.strompreisChf) + " Rp./kWh"];
        if (ti.year) parts.push("ElCom " + ti.year);
        tarifBadge.textContent = parts.join(" · ");
        tarifSub.textContent = ti.municipality
          ? "Gemeinde " + ti.municipality + (state.tarifManualOverride ? " (manuell angepasst)" : " · Standardtarif H4")
          : (state.tarifManualOverride ? "Manuell angepasst" : "Offizieller ElCom-Standardtarif H4");
      } else {
        tarifBadge.className = "fssr-badge fssr-num";
        tarifBadge.textContent = "Richtwert · " + fmtRp(state.strompreisChf) + " Rp./kWh";
        tarifSub.textContent = state.adresse
          ? "ElCom-Gemeindetarif aktuell nicht verfügbar. Es gilt der konfigurierte Richtwert."
          : "Wählen Sie oben Ihre Adresse, um den offiziellen ElCom-Gemeindetarif zu laden.";
      }
      if (document.activeElement !== tarifInput) {
        tarifInput.value = state.strompreisChf.toFixed(2);
      }
      tarifResetBtn.hidden = !(state.tarifManualOverride && ti.source === "elcom_lindas");
      if (ti.source === "elcom_lindas" && ti.multiple_operators) {
        tarifMultiNotice.hidden = false;
        tarifMultiNotice.textContent =
          "Hinweis: In dieser Gemeinde sind mehrere Stromversorger tätig. Angezeigt wird der tiefste Standardtarif (H4). Sie können Ihren persönlichen Tarif oben direkt überschreiben.";
      } else {
        tarifMultiNotice.hidden = true;
      }
    }

    function computeConsumption() {
      if (state.verbrauchModus === "hand") {
        state.verbrauch = clamp(manInput.value, 500, 100000, 3500);
      } else {
        var base = CONST.grundBasis + (state.personen - 4) * CONST.grundJePerson;
        var sum = Math.round(base / 50) * 50;
        for (var i = 0; i < APPLIANCES.length; i++) {
          var a = APPLIANCES[i];
          if (!state.geraete[a.key]) continue;
          if (a.key === "boiler") sum += 900 * state.personen;
          else if (a.key === "eauto") sum += Math.round(clamp(state.km, 0, 100000, 12500) * CONST.kwhProKm);
          else sum += a.kwh;
        }
        state.verbrauch = clamp(sum, 500, 100000, 3500);
      }
      consDisplay.textContent = "Geschätzter Verbrauch: " + fmtInt(state.verbrauch) + " kWh pro Jahr";
      persVal.textContent = String(state.personen);
      kmRow.hidden = !state.geraete.eauto;
    }

    function renderAppliances() {
      while (appGrid.firstChild) appGrid.removeChild(appGrid.firstChild);
      for (var i = 0; i < APPLIANCES.length; i++) {
        (function (a) {
          var active = Boolean(state.geraete[a.key]);
          var lbl = el("label", "fssr-appliance" + (active ? " is-active" : ""));
          var cb = document.createElement("input");
          cb.type = "checkbox";
          cb.checked = active;
          cb.addEventListener("change", function () {
            state.geraete[a.key] = cb.checked;
            lbl.classList.toggle("is-active", cb.checked);
            computeConsumption();
            if (state.variante === "passend") {
              state.kwp = recommendedKwp();
            }
            markFactChanged();
            renderAllDynamic();
          });
          var txt = el("span");
          txt.appendChild(el("span", "fssr-appliance-title", a.title));
          txt.appendChild(el("span", "fssr-appliance-desc", a.desc));
          lbl.appendChild(cb);
          lbl.appendChild(txt);
          appGrid.appendChild(lbl);
        })(APPLIANCES[i]);
      }
    }

    function recommendedKwp() {
      var raw = Math.round(((state.verbrauch * 1.5) / state.spezErtrag) * 10) / 10;
      return clamp(raw, cfg.min_kwp, Math.max(state.kwpMax, cfg.min_kwp), cfg.start_kwp);
    }

    function makeOptionCard(title, desc, price, active, onClick) {
      var btn = el("button", "fssr-opt" + (active ? " is-active" : ""));
      btn.type = "button";
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      var top = el("span", "fssr-opt-title");
      top.appendChild(el("span", "", title));
      var chk = el("span", "fssr-opt-check");
      if (active) chk.appendChild(iconCheck());
      top.appendChild(chk);
      btn.appendChild(top);
      if (desc) btn.appendChild(el("span", "fssr-opt-desc", desc));
      if (price) btn.appendChild(el("span", "fssr-opt-price fssr-num", price));
      btn.addEventListener("click", onClick);
      return btn;
    }

    function renderSizeAndBauart() {
      var approxModules = Math.max(1, Math.round(state.kwp / 0.435));
      var approxM2 = Math.max(1, Math.round(state.kwp / CONST.kwpProM2));
      kwpHint.textContent =
        "Aktuell gewählt: " +
        fmtDec1(state.kwp) +
        " kWp ≈ ca. " +
        fmtInt(approxModules) +
        " Solarmodule · ca. " +
        fmtInt(approxM2) +
        " m² Dachfläche · rund " +
        fmtInt(state.kwp * state.spezErtrag) +
        " kWh/Jahr";

      while (sizeOptGrid.firstChild) sizeOptGrid.removeChild(sizeOptGrid.firstChild);
      var passKwp = recommendedKwp();
      var vollKwp = clamp(state.kwpMax, cfg.min_kwp, 500, cfg.start_kwp);

      sizeOptGrid.appendChild(
        makeOptionCard(
          "Passend für Ihren Haushalt berechnen",
          "Orientiert sich an Ihrem Stromverbrauch, kleinere Investition",
          fmtDec1(passKwp) + " kWp · " + fmtInt(passKwp * state.spezErtrag) + " kWh/Jahr",
          state.variante === "passend",
          function () {
            state.variante = "passend";
            state.kwp = passKwp;
            markFactChanged();
            renderAllDynamic();
          }
        )
      );
      sizeOptGrid.appendChild(
        makeOptionCard(
          "Ganzes Dach nutzen \u2013 maximale Leistung (Empfohlen)",
          "Holt das Maximum aus Ihrem Dach, bester Preis pro kWp und höchster Gewinn über 20 Jahre",
          fmtDec1(vollKwp) + " kWp · " + fmtInt(vollKwp * state.spezErtrag) + " kWh/Jahr",
          state.variante === "voll",
          function () {
            state.variante = "voll";
            state.kwp = vollKwp;
            markFactChanged();
            renderAllDynamic();
          }
        )
      );

      while (bauartGrid.firstChild) bauartGrid.removeChild(bauartGrid.firstChild);
      bauartGrid.appendChild(
        makeOptionCard(
          "Auf das bestehende Dach (Aufdach)",
          "Günstigste Lösung auf bestehender Eindeckung",
          "Bundesförderung CHF " + fmtInt(cfg.eiv_bis30_angebaut) + ".– pro kWp",
          state.bauart === "angebaut",
          function () {
            state.bauart = "angebaut";
            markFactChanged();
            renderAllDynamic();
          }
        )
      );
      bauartGrid.appendChild(
        makeOptionCard(
          "In die Dachhaut integriert (Indach)",
          "Bündige Optik bei Dachsanierung oder Neubau",
          "Bundesförderung CHF " + fmtInt(cfg.eiv_bis30_integriert) + ".– pro kWp",
          state.bauart === "integriert",
          function () {
            state.bauart = "integriert";
            markFactChanged();
            renderAllDynamic();
          }
        )
      );
    }

    function renderComponents() {
      while (compGrid.firstChild) compGrid.removeChild(compGrid.firstChild);
      compGrid.appendChild(
        makeOptionCard(
          "Stromspeicher",
          "Solarstrom auch am Abend nutzen",
          "+ CHF " + fmtInt(state.speicherKwh * cfg.speicher_pro_kwh_chf) + ".– (" + state.speicherKwh + " kWh)",
          state.speicher,
          function () {
            state.speicher = !state.speicher;
            markFactChanged();
            renderAllDynamic();
          }
        )
      );
      compGrid.appendChild(
        makeOptionCard(
          "Wallbox 11 kW",
          "E-Auto-Ladestation für eigenen Strom",
          "+ CHF " + fmtInt(cfg.wallbox_chf) + ".–",
          state.wallbox,
          function () {
            state.wallbox = !state.wallbox;
            markFactChanged();
            renderAllDynamic();
          }
        )
      );
      compGrid.appendChild(
        makeOptionCard(
          "Wärmepumpe",
          "Heizen mit eigenem Solarstrom",
          "+ CHF " + fmtInt(cfg.wp_chf) + ".–",
          state.wp,
          function () {
            state.wp = !state.wp;
            markFactChanged();
            renderAllDynamic();
          }
        )
      );
      spRow.hidden = !state.speicher;
      spValBadge.textContent = state.speicherKwh + " kWh";
    }

    function makeLine(label, value, extraCls) {
      var row = el("div", "fssr-line fssr-num" + (extraCls ? " " + extraCls : ""));
      row.appendChild(el("span", "", label));
      row.appendChild(el("strong", "", value));
      return row;
    }

    function renderResults() {
      var r = calculateSolar(cfg, state);
      heroPrice.textContent = formatRange(r.netto);
      heroSub.textContent =
        "Mittelwert CHF " +
        fmtInt(r.netto) +
        " · " +
        fmtDec1(r.kwp) +
        " kWp · " +
        fmtInt(r.produktion) +
        " kWh/Jahr";

      kpiAmortVal.textContent =
        r.amort && r.amort < 40 ? "ca. " + fmtDec1(r.amort) + " Jahre" : "über 40 Jahre";
      kpi20Val.textContent = (r.vorteil20 >= 0 ? "+ " : "− ") + "CHF " + fmtInt(Math.abs(r.vorteil20));
      kpi20Val.classList.toggle("is-good", r.vorteil20 >= 0);

      while (investSec.firstChild) investSec.removeChild(investSec.firstChild);
      investSec.appendChild(el("h4", "fssr-table-title", "Investition & Förderung"));
      investSec.appendChild(makeLine("Solaranlage (" + fmtDec1(r.kwp) + " kWp)", "CHF " + fmtInt(r.invPv)));
      if (state.speicher) {
        investSec.appendChild(makeLine("Stromspeicher (" + state.speicherKwh + " kWh)", "CHF " + fmtInt(r.invSp)));
      }
      if (state.wallbox) {
        investSec.appendChild(makeLine("Ladestation 11 kW", "CHF " + fmtInt(r.invWb)));
      }
      if (state.wp) {
        investSec.appendChild(makeLine("Wärmepumpe (Richtwert)", "CHF " + fmtInt(r.invWp)));
      }
      investSec.appendChild(makeLine("Investition brutto (inkl. MWST)", "CHF " + fmtInt(r.brutto)));
      investSec.appendChild(makeLine("Einmalvergütung Bund (Pronovo)", "− CHF " + fmtInt(r.foerderPv), "fssr-line-good"));
      if (state.wp && r.foerderWp > 0) {
        investSec.appendChild(makeLine("Förderung Wärmepumpe (Richtwert)", "− CHF " + fmtInt(r.foerderWp), "fssr-line-good"));
      }
      investSec.appendChild(makeLine("Nettoinvestition Mittelwert", "CHF " + fmtInt(r.netto), "fssr-line-sum"));

      var resTaxBand = getCantonTaxBand(state.tarifInfo && state.tarifInfo.canton);
      var resTaxLow = round100(r.netto * resTaxBand.low);
      var resTaxHigh = round100(r.netto * resTaxBand.high);
      var resEffLow = Math.max(0, round100(r.netto - resTaxHigh));
      var taxHint = el(
        "div",
        "fssr-hint fssr-num",
        (resTaxBand.name ? "Steuerabzug Kanton " + resTaxBand.name : "Steuerabzug Schweiz") +
          " (Richtspanne " +
          resTaxBand.label +
          "): ca. \u2212 CHF " +
          fmtInt(resTaxLow) +
          " bis " +
          fmtInt(resTaxHigh) +
          " · effektiv ab ca. CHF " +
          fmtInt(resEffLow)
      );
      taxHint.id = "fssr-tax-hint";
      taxHint.style.marginTop = "6px";
      investSec.appendChild(taxHint);

      var plz = extractSwissPlz(state.adresse);
      var efLink = el(
        "a",
        "fssr-btn-link",
        plz
          ? "Kantonale & Gemeinde-Förderung für PLZ " + plz + " auf energiefranken.ch prüfen"
          : "Kantonale & Gemeinde-Förderung auf energiefranken.ch prüfen"
      );
      efLink.id = "fssr-ef-link";
      efLink.href = plz
        ? "https://www.energiefranken.ch/de/" + plz + "/building/personal"
        : "https://www.energiefranken.ch/";
      efLink.target = "_blank";
      efLink.rel = "noopener noreferrer";
      efLink.style.display = "inline-block";
      efLink.style.marginTop = "4px";
      investSec.appendChild(efLink);

      while (yieldSec.firstChild) yieldSec.removeChild(yieldSec.firstChild);
      yieldSec.appendChild(el("h4", "fssr-table-title", "Wirtschaftlichkeit"));
      yieldSec.appendChild(
        makeLine(
          "Ihr Solarstrom vs. Netzstrom",
          "ca. " + fmtRp1(r.solarPreisChf) + " Rp. statt " + fmtRp1(r.strompreis) + " Rp./kWh",
          "fssr-line-good"
        )
      );
      yieldSec.appendChild(makeLine("Unabhängigkeit vom Stromnetz", Math.round(r.autarkie * 100) + " % Autarkiegrad"));
      yieldSec.appendChild(makeLine("Eigenverbrauch", Math.round(r.evq * 100) + " % · " + fmtInt(r.eigen) + " kWh"));
      yieldSec.appendChild(makeLine("Ersparnis Strombezug", "CHF " + fmtInt(r.ersparnisEigen) + " / Jahr"));
      yieldSec.appendChild(makeLine("Einspeisevergütung", "CHF " + fmtInt(r.verguetungEinsp) + " / Jahr"));
      yieldSec.appendChild(makeLine("Betrieb & Versicherung", "− CHF " + fmtInt(r.betrieb) + " / Jahr"));
      yieldSec.appendChild(makeLine("Netto-Ertrag im ersten Jahr", "CHF " + fmtInt(r.nettoJahr) + " / Jahr", "fssr-line-sum"));

      while (assumpTable.firstChild) assumpTable.removeChild(assumpTable.firstChild);
      var rows = [
        ["Strompreis Haushalt", fmtRp(r.strompreis) + " Rp./kWh"],
        ["Rückliefervergütung", fmtRp(cfg.ruecklief_chf) + " Rp./kWh"],
        ["Spezifischer Jahresertrag", fmtInt(r.spezErtrag) + " kWh/kWp"],
        ["Eigenverbrauch ohne / mit Speicher", "30 % / 60 %"],
        ["Betrieb & Versicherung", fmtInt(CONST.betriebProKwp) + " CHF/kWp/Jahr"],
        ["Solarstromkosten (20 J. inkl. Unterhalt)", "ca. " + fmtRp1(r.solarPreisChf) + " Rp./kWh"],
        ["Modul-Degradation / WR-Ersatz", "0.5 %/Jahr · CHF 2'000"],
        ["Betrachtungszeitraum", "20 Jahre"]
      ];
      for (var i = 0; i < rows.length; i++) {
        var tr = document.createElement("tr");
        tr.appendChild(el("td", "", rows[i][0]));
        tr.appendChild(el("td", "", rows[i][1]));
        assumpTable.appendChild(tr);
      }

      renderScenarioAndCurve(r);
      renderMonthlyProfile(r);
      renderSmartFollowups(r);
    }

    function renderScenarioAndCurve(r) {
      while (scenBar.firstChild) scenBar.removeChild(scenBar.firstChild);
      for (var si = 0; si < SCENARIOS.length; si++) {
        (function (sc) {
          var active = Math.abs(state.szenario - sc.rate) < 0.001;
          var b = el("button", "fssr-scenario-btn" + (active ? " is-active" : ""), sc.label);
          b.type = "button";
          b.setAttribute("data-fssr-scenario", String(sc.rate));
          b.setAttribute("aria-pressed", active ? "true" : "false");
          b.addEventListener("click", function () {
            state.szenario = sc.rate;
            renderResults();
            notifyEmbedHeight();
          });
          scenBar.appendChild(b);
        })(SCENARIOS[si]);
      }

      if (r.breakEvenYear !== null && r.breakEvenYear <= 20) {
        breakEvenBadge.className = "fssr-badge fssr-badge-ok fssr-num";
        breakEvenBadge.textContent = "Ab Jahr " + fmtDec1(r.breakEvenYear) + " im Plus";
      } else {
        breakEvenBadge.className = "fssr-badge fssr-num";
        breakEvenBadge.textContent = "Amortisation über 20 Jahre";
      }

      while (curveBox.firstChild) curveBox.removeChild(curveBox.firstChild);
      var W = 520, H = 190, padL = 54, padR = 16, padT = 18, padB = 28;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var series = r.cumSeries || [-r.netto];
      var minV = Math.min.apply(null, series.concat([-1000]));
      var maxV = Math.max.apply(null, series.concat([2000]));
      var span = Math.max(maxV - minV, 1);

      function xOf(yr) { return padL + (yr / 20) * plotW; }
      function yOf(val) { return padT + plotH - ((val - minV) / span) * plotH; }

      var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, class: "fssr-svg-chart", role: "img", "aria-label": "20-Jahres-Amortisationskurve" });

      // Grid + Y labels
      var yTicks = [maxV, 0, minV];
      for (var yi = 0; yi < yTicks.length; yi++) {
        var tv = yTicks[yi];
        var ty = yOf(tv);
        svg.appendChild(svgEl("line", {
          x1: padL, y1: ty.toFixed(1), x2: W - padR, y2: ty.toFixed(1),
          stroke: tv === 0 ? "#111318" : "#DCDAD3",
          "stroke-width": tv === 0 ? "1.4" : "1",
          "stroke-dasharray": tv === 0 ? "" : "3 3"
        }));
        var kVal = Math.round(tv / 1000);
        svg.appendChild(svgEl("text", {
          x: padL - 6, y: (ty + 3.5).toFixed(1),
          "text-anchor": "end", fill: "#4B5160", "font-size": "10", "font-family": "system-ui, sans-serif"
        }, (kVal > 0 ? "+" : "") + kVal + "k"));
      }

      // X labels
      var xTicks = [0, 5, 10, 15, 20];
      for (var xi = 0; xi < xTicks.length; xi++) {
        svg.appendChild(svgEl("text", {
          x: xOf(xTicks[xi]).toFixed(1), y: H - 8,
          "text-anchor": "middle", fill: "#4B5160", "font-size": "10", "font-family": "system-ui, sans-serif"
        }, "J" + xTicks[xi]));
      }

      // Polyline
      var pts = [];
      for (var i = 0; i < series.length; i++) {
        pts.push(xOf(i).toFixed(1) + "," + yOf(series[i]).toFixed(1));
      }
      var zeroY = yOf(0);
      var areaPts = pts.slice();
      areaPts.push(xOf(20).toFixed(1) + "," + zeroY.toFixed(1));
      areaPts.push(xOf(0).toFixed(1) + "," + zeroY.toFixed(1));
      svg.appendChild(svgEl("polygon", {
        points: areaPts.join(" "),
        fill: r.vorteil20 >= 0 ? "#15803D" : cfg.brand_primary,
        opacity: "0.10"
      }));
      svg.appendChild(svgEl("polyline", {
        points: pts.join(" "),
        fill: "none",
        stroke: cfg.brand_primary,
        "stroke-width": "2.4",
        "stroke-linejoin": "round"
      }));

      // Break-even marker
      if (r.breakEvenYear !== null && r.breakEvenYear <= 20) {
        var bx = xOf(r.breakEvenYear);
        svg.appendChild(svgEl("circle", {
          cx: bx.toFixed(1), cy: zeroY.toFixed(1), r: "5",
          fill: "#15803D", stroke: "#FFFFFF", "stroke-width": "2"
        }));
      }

      curveBox.appendChild(svg);
    }

    function renderMonthlyProfile(r) {
      while (monthBox.firstChild) monthBox.removeChild(monthBox.firstChild);
      var W = 520, H = 170, padL = 44, padR = 12, padT = 14, padB = 26;
      var plotW = W - padL - padR, plotH = H - padT - padB;
      var monthly = BFE_MONTH_WEIGHTS.map(function (w) { return r.produktion * w; });
      var maxM = Math.max.apply(null, monthly.concat([100]));

      var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, class: "fssr-svg-chart", role: "img", "aria-label": "12-Monats-Ertrags- und Eigenverbrauchsprofil" });
      svg.appendChild(svgEl("line", { x1: padL, y1: padT + plotH, x2: W - padR, y2: padT + plotH, stroke: "#C2BFB6", "stroke-width": "1" }));
      svg.appendChild(svgEl("text", { x: padL - 6, y: padT + 8, "text-anchor": "end", fill: "#4B5160", "font-size": "9.5", "font-family": "system-ui, sans-serif" }, fmtInt(maxM)));
      svg.appendChild(svgEl("text", { x: padL - 6, y: padT + plotH, "text-anchor": "end", fill: "#4B5160", "font-size": "9.5", "font-family": "system-ui, sans-serif" }, "0"));

      var step = plotW / 12;
      var barW = Math.max(14, step * 0.62);
      for (var m = 0; m < 12; m++) {
        var tot = monthly[m];
        var eig = tot * r.evq;
        var totH = (tot / maxM) * plotH;
        var eigH = (eig / maxM) * plotH;
        var einspH = Math.max(0, totH - eigH);
        var x = padL + m * step + (step - barW) / 2;
        var yEinsp = padT + plotH - totH;
        var yEig = padT + plotH - eigH;

        if (einspH > 0.5) {
          svg.appendChild(svgEl("rect", { x: x.toFixed(1), y: yEinsp.toFixed(1), width: barW.toFixed(1), height: einspH.toFixed(1), fill: "#B8B5AA", rx: "2" }));
        }
        if (eigH > 0.5) {
          svg.appendChild(svgEl("rect", { x: x.toFixed(1), y: yEig.toFixed(1), width: barW.toFixed(1), height: eigH.toFixed(1), fill: cfg.brand_primary, rx: "2" }));
        }
        svg.appendChild(svgEl("text", {
          x: (x + barW / 2).toFixed(1), y: H - 8,
          "text-anchor": "middle", fill: "#4B5160", "font-size": "9.5", "font-family": "system-ui, sans-serif"
        }, MONTH_LABELS[m]));
      }
      monthBox.appendChild(svg);
    }

    function renderSmartFollowups(r) {
      // Preserve open state across live re-renders
      var openMap = {};
      var existing = faqList.querySelectorAll("details[data-faq-id]");
      for (var ei = 0; ei < existing.length; ei++) {
        if (existing[ei].open) openMap[existing[ei].getAttribute("data-faq-id")] = true;
      }

      var rNoSp = calculateSolar(cfg, Object.assign({}, state, { speicher: false }));
      var rWithSp = calculateSolar(cfg, Object.assign({}, state, { speicher: true }));
      var spExtraInv = Math.max(0, rWithSp.netto - rNoSp.netto);
      var spExtraJahr = Math.max(0, rWithSp.nettoJahr - rNoSp.nettoJahr);
      var spAmort = spExtraJahr > 0 ? fmtDec1(spExtraInv / spExtraJahr) + " Jahre" : "über 20 Jahre";

      var taxBand = getCantonTaxBand(state.tarifInfo && state.tarifInfo.canton);
      var taxLow = round100(r.netto * taxBand.low);
      var taxHigh = round100(r.netto * taxBand.high);

      var operatorName = (state.tarifInfo && state.tarifInfo.operator) ? state.tarifInfo.operator : "mein Netzbetreiber";
      var dropImpact = Math.round(r.einsp * 0.02);

      var bauartAnswer = state.bauart === "integriert"
        ? "Bei einer Indach-Anlage (integriert) genügt auf den meisten Schweizer Dächern ausserhalb von Ortsbild- und Denkmalschutzzonen das vereinfachte Meldeverfahren nach Raumplanungsgesetz (RPG Art. 18a), da die Module sauber bündig in die Dachhaut integriert sind."
        : "Bei einer sorgfältig angepassten Aufdach-Anlage (angebaut) gilt in der Schweiz nach RPG Art. 18a in der Regel die bewilligungsfreie Meldepflicht bei der Gemeinde (ausgenommen geschützte Kultur- und Naturdenkmäler).";

      var chips = [
        {
          id: "speicher",
          q: "Lohnt sich ein Speicher bei meinen " + fmtDec1(r.kwp) + " kWp?",
          a: "Ein " + state.speicherKwh + "-kWh-Speicher kostet rund CHF " + fmtInt(spExtraInv) + " zusätzlich, steigert Ihren Eigenverbrauch auf ca. " + Math.round(rWithSp.evq * 100) + " % und Ihre Unabhängigkeit vom Stromnetz von ca. " + Math.round(rNoSp.autarkie * 100) + " % auf ca. " + Math.round(rWithSp.autarkie * 100) + " %. Das bringt rund CHF " + fmtInt(spExtraJahr) + " zusätzliche Ersparnis pro Jahr (rechnerische Speicher-Amortisation ca. " + spAmort + ")."
        },
        {
          id: "steuern",
          q: taxBand.name
            ? "Wie viel Steuern kann ich im Kanton " + taxBand.name + " abziehen?"
            : "Wie viel Steuern kann ich in der Schweiz abziehen?",
          a: (taxBand.name
            ? "Im Kanton " + taxBand.name + " können Solaranlagen auf bestehenden Liegenschaften"
            : "In allen Schweizer Kantonen können Solaranlagen auf bestehenden Liegenschaften") +
            " als Energiespar- und Unterhaltsinvestition vom steuerbaren Einkommen abgezogen werden. Als grobe Richtspanne (" +
            taxBand.label +
            " je nach persönlichem Grenzsteuersatz und Einkommen) entspricht dies bei CHF " +
            fmtInt(r.netto) +
            " Nettoinvestition rund CHF " +
            fmtInt(taxLow) +
            " bis CHF " +
            fmtInt(taxHigh) +
            " Steuerersparnis."
        },
        {
          id: "bewilligung",
          q: "Brauche ich für mein Dach eine Baubewilligung?",
          a: bauartAnswer
        },
        {
          id: "verguetung",
          q: "Was, wenn " + operatorName + " die Vergütung senkt?",
          a: "Sinkt die Rückspeisevergütung um 2 Rp./kWh, reduziert sich Ihr Jahresertrag bei " + fmtInt(r.einsp) + " kWh Einspeisung um lediglich CHF " + fmtInt(dropImpact) + " pro Jahr. Ihr hoher Eigenverbrauch (" + Math.round(r.evq * 100) + " %) schützt die Rendite, da selbst genutzter Strom den deutlich höheren Bezugstarif von " + fmtRp(r.strompreis) + " Rp./kWh ersetzt."
        },
        {
          id: "leg",
          q: "Kann ich überschüssigen Strom mit Nachbarn teilen (LEG / vZEV)?",
          a: "Ja. Mit dem neuen Schweizer Stromgesetz können Sie Ihre rund " + fmtInt(r.einsp) + " kWh Überschuss-Strom pro Jahr in einem virtuellen Zusammenschluss (vZEV) mit Nachbargrundstücken oder in einer Lokalen Elektrizitätsgemeinschaft (LEG, 40 % Rabatt auf die Netznutzung innerhalb der Gemeinde) teilen und so oft mehr erlösen als über die reguläre Rückliefervergütung. Wichtig bei Fördergeldern: Kantonale und kommunale Beiträge (siehe energiefranken.ch) immer vor Baubeginn beantragen."
        },
        {
          id: "offerte",
          q: "Sie haben bereits eine Offerte auf dem Tisch?",
          a: "Gerne prüfen oder vergleichen wir eine bestehende Offerte unverbindlich für Sie \u2013 oder berechnen jede gewünschte Zwischengrösse (z. B. Teilbelegung oder fixes Budget) individuell für Ihr Dach. Tragen Sie sich einfach unten ein und notieren Sie kurz Ihre Eckdaten im Bemerkungsfeld."
        }
      ];

      while (faqList.firstChild) faqList.removeChild(faqList.firstChild);
      for (var ci = 0; ci < chips.length; ci++) {
        var d = el("details", "fssr-faq-chip");
        d.setAttribute("data-faq-id", chips[ci].id);
        if (openMap[chips[ci].id]) d.open = true;
        var sum = document.createElement("summary");
        sum.appendChild(el("span", "", chips[ci].q));
        sum.appendChild(iconChevron());
        d.appendChild(sum);
        d.appendChild(el("p", "fssr-faq-answer", chips[ci].a));
        d.addEventListener("toggle", function () { notifyEmbedHeight(); });
        faqList.appendChild(d);
      }
    }

    function renderLeadForm() {
      while (leadFormWrap.firstChild) leadFormWrap.removeChild(leadFormWrap.firstChild);
      if (state.submitted) {
        var okBox = el("div", "fssr-notice fssr-notice-ok");
        okBox.id = "fssr-submit-success";
        var okTitle = el("strong", "", "Vielen Dank! Ihre Solar-Anfrage ist eingegangen.");
        okBox.appendChild(okTitle);
        okBox.appendChild(document.createElement("br"));
        okBox.appendChild(
          document.createTextNode(
            "Referenz: " +
              (state.submittedRef || "erfasst") +
              (state.submittedVisitorPdf
                ? ". Sie erhalten Ihr 1-Seiten-Informations-PDF mit direktem Ansprechpartner per E-Mail. Wir melden uns gerne persönlich bei Ihnen."
                : ". Wir haben Ihre Anfrage erhalten und melden uns persönlich mit allen Informationen bei Ihnen.")
          )
        );
        if (state.submittedVisitorPdf && state.submittedSummary) {
          okBox.appendChild(document.createElement("br"));
          okBox.appendChild(el("span", "fssr-hint", state.submittedSummary));
        }
        leadFormWrap.appendChild(okBox);

        var againBtn = el("button", "fssr-btn fssr-btn-sm", "Neue Berechnung anfragen");
        againBtn.type = "button";
        againBtn.style.marginTop = "12px";
        againBtn.addEventListener("click", function () {
          state.submitted = false;
          state.submittedVisitorPdf = false;
          state.submittedRef = "";
          state.submittedSummary = "";
          state.submitError = "";
          state.submitNotice = "";
          state.idempotencyKey = randomIdemKey();
          state.idempotencyFp = computeFingerprint();
          rootEl.setAttribute("data-fssr-idempotency-key", state.idempotencyKey);
          renderLeadForm();
        });
        leadFormWrap.appendChild(againBtn);
        return;
      }

      var form = document.createElement("form");
      form.id = "fssr-lead-form";
      form.noValidate = true;

      var fGrid = el("div", "fssr-form-grid");

      function addField(id, labelText, type, value, placeholder, required, full) {
        var wrap = el("div", full ? "fssr-form-full" : "");
        var lbl = el("label", "fssr-label", labelText);
        lbl.setAttribute("for", id);
        wrap.appendChild(lbl);
        var inp = type === "textarea" ? el("textarea", "fssr-textarea") : el("input", "fssr-input");
        inp.id = id;
        if (type !== "textarea") inp.type = type;
        else inp.maxLength = 2000;
        inp.value = value;
        inp.placeholder = placeholder;
        if (required) inp.required = true;
        wrap.appendChild(inp);
        fGrid.appendChild(wrap);
        return inp;
      }

      var inpName = addField("fssr-f-name", "Vor- und Nachname *", "text", state.name, "Max Muster", true, false);
      var inpMail = addField("fssr-f-email", "E-Mail *", "email", state.email, "name@beispiel.ch", true, false);
      var inpPhone = addField("fssr-f-phone", "Telefon", "tel", state.phone, "079 000 00 00", false, true);

      var tlWrap = el("div", "fssr-form-full");
      tlWrap.appendChild(el("div", "fssr-label", "Wann planen Sie das Projekt? (optional)"));
      var tlBar = el("div", "fssr-scenario-bar");
      tlBar.id = "fssr-timeline-bar";
      tlBar.style.marginTop = "4px";
      tlBar.style.marginBottom = "0";
      var tlBtns = [];
      for (var ti = 0; ti < TIMELINES.length; ti++) {
        (function (tLabel) {
          var active = state.zeitrahmen === tLabel;
          var tb = el("button", "fssr-scenario-btn" + (active ? " is-active" : ""), tLabel);
          tb.type = "button";
          tb.setAttribute("aria-pressed", active ? "true" : "false");
          tb.addEventListener("click", function () {
            state.zeitrahmen = state.zeitrahmen === tLabel ? "" : tLabel;
            for (var bi = 0; bi < tlBtns.length; bi++) {
              var isOn = state.zeitrahmen === tlBtns[bi].label;
              tlBtns[bi].btn.classList.toggle("is-active", isOn);
              tlBtns[bi].btn.setAttribute("aria-pressed", isOn ? "true" : "false");
            }
            markFactChanged();
          });
          tlBtns.push({ label: tLabel, btn: tb });
          tlBar.appendChild(tb);
        })(TIMELINES[ti]);
      }
      tlWrap.appendChild(tlBar);
      fGrid.appendChild(tlWrap);

      var inpMsg = addField("fssr-f-message", "Bemerkung / Wunschtermin", "textarea", state.message, "z. B. Dachsanierung geplant im Herbst", false, true);

      // Honeypot
      var hpWrap = el("div", "fssr-hp");
      hpWrap.setAttribute("aria-hidden", "true");
      var hpInp = document.createElement("input");
      hpInp.type = "text";
      hpInp.id = "fssr-f-website";
      hpInp.name = "website_url";
      hpInp.tabIndex = -1;
      hpInp.autocomplete = "off";
      hpInp.value = state.honeypot;
      hpWrap.appendChild(hpInp);
      form.appendChild(hpWrap);

      form.appendChild(fGrid);

      if (state.submitNotice) {
        var infoBox = el("div", "fssr-notice fssr-notice-warn", state.submitNotice);
        infoBox.id = "fssr-submit-notice";
        form.appendChild(infoBox);
      }

      if (state.submitError) {
        var errBox = el("div", "fssr-notice fssr-notice-err", state.submitError);
        errBox.id = "fssr-submit-error";
        form.appendChild(errBox);
      }

      var submitLabel = cfg.send_visitor_pdf ? "PDF mit Infos & Ansprechpartner anfordern" : "Kontaktdaten & Infos anfordern";
      var submitBtn = el("button", "fssr-btn fssr-btn-primary", state.submitting ? "Wird gesendet …" : submitLabel);
      submitBtn.type = "submit";
      submitBtn.id = "fssr-submit-btn";
      submitBtn.style.marginTop = "14px";
      submitBtn.disabled = state.submitting;
      form.appendChild(submitBtn);

      form.appendChild(
        el(
          "p",
          "fssr-hint",
          "Unverbindlich und kostenlos. Ihre Daten werden vertraulich nach Schweizer Datenschutzgesetz (revDSG) behandelt."
        )
      );

      function syncInputs() {
        state.name = inpName.value;
        state.email = inpMail.value;
        state.phone = inpPhone.value;
        state.message = inpMsg.value;
        state.honeypot = hpInp.value;
        markFactChanged();
      }

      inpName.addEventListener("input", syncInputs);
      inpMail.addEventListener("input", syncInputs);
      inpPhone.addEventListener("input", syncInputs);
      inpMsg.addEventListener("input", syncInputs);
      hpInp.addEventListener("input", syncInputs);

      form.addEventListener("submit", function (ev) {
        ev.preventDefault();
        syncInputs();
        if (state.submitting) return;
        if (state.name.trim().length < 2) {
          state.submitError = "Bitte geben Sie Ihren Vor- und Nachnamen an.";
          renderLeadForm();
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim())) {
          state.submitError = "Bitte geben Sie eine gültige E-Mail-Adresse an.";
          renderLeadForm();
          return;
        }
        submitLead();
      });

      leadFormWrap.appendChild(form);
    }

    function submitLead() {
      state.submitting = true;
      state.submitError = "";
      state.submitNotice = "";
      renderLeadForm();

      var selectedFacets = state.facets.filter(function (f) {
        return state.selectedIds.indexOf(f.id) >= 0;
      });
      var roofArea = selectedFacets.reduce(function (acc, f) {
        return acc + (Number(f.attrs.flaeche) || 0);
      }, 0);
      var activeApps = APPLIANCES.filter(function (a) {
        return Boolean(state.geraete[a.key]);
      }).map(function (a) {
        return a.title;
      });
      var userMsg = state.message.trim();
      var finalMsg = state.zeitrahmen
        ? "[Zeitrahmen: " + state.zeitrahmen + "]" + (userMsg ? " " + userMsg : "")
        : userMsg;

      var payload = {
        client_slug: state.slug,
        category_key: "fssr_solarrechner",
        category: "Solarrechner Informations-Anfrage",
        sparte: "Photovoltaik & Solar",
        source_page: window.location.pathname || "/fssr/" + state.slug,
        form_token: state.formToken,
        idempotency_key: state.idempotencyKey,
        website_url: state.honeypot,
        name: state.name.trim(),
        email: state.email.trim(),
        phone: state.phone.trim(),
        street: state.adresse.trim(),
        message: finalMsg.slice(0, 2000),
        fssr_input: {
          adresse: state.adresse.trim(),
          lat: state.lat,
          lon: state.lon,
          flaechen_anzahl: selectedFacets.length,
          dachflaeche_m2: Math.round(roofArea),
          kwp: Math.round(state.kwp * 10) / 10,
          spez_ertrag: Math.round(state.spezErtrag),
          bauart: state.bauart,
          verbrauch_kwh: Math.round(state.verbrauch),
          verbrauch_modus: state.verbrauchModus,
          personen: state.personen,
          geraete: activeApps,
          km_jahr: state.geraete.eauto ? Math.round(state.km) : 0,
          speicher: state.speicher,
          speicher_kwh: state.speicher ? state.speicherKwh : 0,
          wallbox: state.wallbox,
          wp: state.wp,
          strompreis_chf: Number(state.strompreisChf.toFixed(4)),
          tarif_quelle: state.tarifManualOverride ? "manual" : state.tarifInfo.source,
          tarif_versorger: state.tarifInfo.operator || "",
          tarif_gemeinde: state.tarifInfo.municipality || "",
          tarif_jahr: state.tarifInfo.year || null,
          multiple_operators: Boolean(state.tarifInfo.multiple_operators),
          zeitrahmen: state.zeitrahmen
        },
        extra_fields: {
          idempotency_key: state.idempotencyKey,
          zeitrahmen: state.zeitrahmen,
          attribution: collectAttribution()
        }
      };

      fetch(apiBase + "/api/lead-submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () {
              return { ok: false, error: "Unerwartete Server-Antwort." };
            })
            .then(function (body) {
              return { status: res.status, body: body || {} };
            });
        })
        .then(function (result) {
          state.submitting = false;
          if (result.status === 202 && result.body.processing) {
            state.submitNotice = "Ihre Anfrage wird gerade verarbeitet. Bitte warten Sie einen Moment.";
            renderLeadForm();
            return;
          }
          if (result.status >= 200 && result.status < 300 && result.body.ok) {
            var visPdf = result.body.visitor_pdf_sent === true;
            state.submitted = true;
            state.submittedVisitorPdf = visPdf;
            state.submittedRef = result.body.ref_code || "";
            state.submittedSummary =
              visPdf && result.body.fssr_calc && result.body.fssr_calc.netto_spanne
                ? "Berechnete Nettoinvestition: " + result.body.fssr_calc.netto_spanne + "."
                : "";
            renderLeadForm();
            return;
          }
          // Error -> keep idempotencyKey stable for safe retry!
          state.submitError =
            result.body.error ||
            "Die Anfrage konnte gerade nicht übermittelt werden. Bitte versuchen Sie es erneut.";
          renderLeadForm();
        })
        .catch(function () {
          state.submitting = false;
          // Network failure -> keep idempotencyKey stable!
          state.submitError =
            "Verbindungsfehler beim Senden. Bitte prüfen Sie Ihre Internetverbindung und versuchen Sie es erneut.";
          renderLeadForm();
        });
    }

    function renderAllDynamic() {
      renderTarifUI();
      renderSizeAndBauart();
      renderComponents();
      renderResults();
      notifyEmbedHeight();
    }

    // ---------------- Map & Roof Facets ----------------
    function facetStyle(facet, selected) {
      var col = CLASS_COLORS[facet.attrs.klasse || 1] || "#DC2626";
      return selected
        ? { color: cfg.brand_primary, weight: 3, fillColor: col, fillOpacity: 0.82 }
        : { color: "#FFFFFF", weight: 1.2, fillColor: col, fillOpacity: 0.48 };
    }

    function renderRoofStatus() {
      while (roofStatusBox.firstChild) roofStatusBox.removeChild(roofStatusBox.firstChild);
      var selected = state.facets.filter(function (f) {
        return state.selectedIds.indexOf(f.id) >= 0;
      });
      rootEl.setAttribute("data-fssr-selected-facets", String(selected.length));

      if (!state.facets.length) {
        roofStatusBox.appendChild(
          el(
            "div",
            "fssr-notice fssr-notice-warn",
            "Für diese Adresse liegen keine auswertbaren Dachflächen vor. Sie können unten mit unseren Richtwerten weiterrechnen."
          )
        );
        return;
      }

      if (!selected.length) {
        state.manualMode = true;
        state.kwpMax = 30;
        state.spezErtrag = 950;
        roofStatusBox.appendChild(
          el(
            "div",
            "fssr-notice fssr-notice-warn",
            "Keine Dachfläche gewählt. Klicken Sie eine Fläche in der Karte an oder wählen Sie unten direkt eine Anlagengrösse."
          )
        );
        return;
      }

      state.manualMode = false;
      var totalArea = selected.reduce(function (a, f) {
        return a + (Number(f.attrs.flaeche) || 0);
      }, 0);
      var totalYield = selected.reduce(function (a, f) {
        return a + (Number(f.attrs.stromertrag) || 0);
      }, 0);
      var kwpMax = Math.max(1, Math.round(totalArea * CONST.kwpProM2 * 10) / 10);
      var spez = totalYield > 0 && kwpMax > 0 ? clamp(totalYield / kwpMax, 600, 1500, 950) : 950;
      state.kwpMax = kwpMax;
      state.spezErtrag = spez;

      var statGrid = el("div", "fssr-stat-grid fssr-num");
      var stats = [
        [String(selected.length), "Dachflächen"],
        [fmtInt(totalArea) + " m²", "Fläche"],
        [fmtDec1(kwpMax) + " kWp", "Maximal möglich"],
        [fmtInt(totalYield) + " kWh", "Ertrag / Jahr"]
      ];
      for (var i = 0; i < stats.length; i++) {
        var box = el("div", "fssr-stat");
        box.appendChild(el("span", "fssr-stat-val", stats[i][0]));
        box.appendChild(el("span", "fssr-stat-lbl", stats[i][1]));
        statGrid.appendChild(box);
      }
      roofStatusBox.appendChild(statGrid);

      var largest = selected.slice().sort(function (a, b) {
        return (Number(b.attrs.flaeche) || 0) - (Number(a.attrs.flaeche) || 0);
      })[0].attrs;
      var isFlat = Math.round(Number(largest.neigung) || 0) < 5;
      roofStatusBox.appendChild(
        el(
          "div",
          "fssr-hint",
          "Grösste Fläche: " +
            fmtInt(largest.flaeche) +
            " m², " +
            (isFlat
              ? "Flachdach"
              : "Ausrichtung " + directionLabel(largest.ausrichtung) + ", Neigung " + Math.round(Number(largest.neigung) || 0) + "°") +
            ", spezifischer Ertrag rund " +
            fmtInt(spez) +
            " kWh/kWp. Klicken Sie auf eine Fläche in der Karte, um sie ein- oder auszuschalten."
        )
      );

      if (kwpMax < cfg.min_kwp) {
        roofStatusBox.appendChild(
          el(
            "div",
            "fssr-notice fssr-notice-warn",
            "Die gewählten Flächen tragen weniger als " +
              cfg.min_kwp +
              " kWp. Wählen Sie weitere Dachflächen oder rechnen Sie mit mindestens " +
              cfg.min_kwp +
              " kWp."
          )
        );
      } else if (kwpMax >= 100) {
        roofStatusBox.appendChild(
          el(
            "div",
            "fssr-notice fssr-notice-warn",
            "Die gewählten Flächen tragen über 100 kWp. Die Einmalvergütung wird hier konservativ bis 99.9 kWp gerechnet."
          )
        );
      }
    }

    function updateMapStyles() {
      for (var i = 0; i < state.facets.length; i++) {
        if (mapLayers[i]) {
          var isSel = state.selectedIds.indexOf(state.facets[i].id) >= 0;
          mapLayers[i].setStyle(facetStyle(state.facets[i], isSel));
        }
      }
    }

    function toggleFacet(facetId) {
      var idx = state.selectedIds.indexOf(facetId);
      if (idx >= 0) state.selectedIds.splice(idx, 1);
      else state.selectedIds.push(facetId);
      updateMapStyles();
      renderRoofStatus();
      if (state.selectedIds.length > 0) {
        if (state.variante === "voll") state.kwp = clamp(state.kwpMax, cfg.min_kwp, 500, cfg.start_kwp);
        else if (state.variante === "passend") state.kwp = recommendedKwp();
        else if (state.kwp > state.kwpMax) state.kwp = clamp(state.kwpMax, cfg.min_kwp, 500, cfg.min_kwp);
      }
      markFactChanged();
      renderAllDynamic();
    }

    function renderLeafletMap() {
      if (typeof window.L === "undefined") {
        mapBox.hidden = true;
        return;
      }
      mapBox.hidden = false;
      if (map) {
        map.remove();
        map = null;
      }
      map = window.L.map(mapBox, { scrollWheelZoom: false, fadeAnimation: false }).setView([state.lat, state.lon], 19);
      window.L.tileLayer(
        "https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage-product/default/current/3857/{z}/{x}/{y}.jpeg",
        { maxZoom: 20, maxNativeZoom: 20, attribution: "Luftbild & Dachdaten © swisstopo, BFE" }
      ).addTo(map);
      window.L.circleMarker([state.lat, state.lon], {
        radius: 6,
        color: "#FFFFFF",
        weight: 2,
        fillColor: cfg.brand_dark,
        fillOpacity: 1
      }).addTo(map);

      mapLayers = [];
      for (var i = 0; i < state.facets.length; i++) {
        (function (f) {
          var pts = f.ring.map(function (p) {
            return [p[1], p[0]];
          });
          var poly = window.L.polygon(pts, facetStyle(f, false)).addTo(map);
          poly.on("click", function () {
            toggleFacet(f.id);
          });
          var tipText =
            fmtInt(f.attrs.flaeche) +
            " m² · " +
            (CLASS_LABELS[f.attrs.klasse] || "Dachfläche") +
            " · " +
            fmtInt(f.attrs.stromertrag) +
            " kWh/Jahr";
          poly.bindTooltip(tipText);
          mapLayers.push(poly);
        })(state.facets[i]);
      }

      if (mapLayers.length) {
        try {
          var grp = window.L.featureGroup(mapLayers);
          map.fitBounds(grp.getBounds().pad(0.15), { maxZoom: 20 });
        } catch (e) {}
      }
      setTimeout(function () {
        if (!map) return;
        map.invalidateSize();
        try {
          var selLayers = mapLayers.filter(function (_l, idx) {
            return state.selectedIds.indexOf(state.facets[idx].id) >= 0;
          });
          if (selLayers.length) {
            map.fitBounds(window.L.featureGroup(selLayers).getBounds().pad(0.75), { maxZoom: 19 });
          }
        } catch (e) {}
      }, 280);
    }

    function autoSelectBuilding() {
      var nearest = null;
      var minDist = 1e12;
      for (var i = 0; i < state.facets.length; i++) {
        var f = state.facets[i];
        for (var j = 0; j < f.ring.length; j++) {
          var dx = (f.ring[j][0] - state.lon) * 0.75;
          var dy = f.ring[j][1] - state.lat;
          var d = dx * dx + dy * dy;
          if (d < minDist) {
            minDist = d;
            nearest = f;
          }
        }
      }
      var containing = state.facets.filter(function (f) {
        return pointInRing(state.lon, state.lat, f.ring);
      });
      if (containing.length) nearest = containing[0];

      // Primary grouping via building_id, fallback via gwr_egid
      var basis = [];
      if (nearest && nearest.buildingId !== null && nearest.buildingId !== undefined && String(nearest.buildingId).trim() !== "") {
        var bid = String(nearest.buildingId);
        basis = state.facets.filter(function (f) {
          return String(f.buildingId) === bid;
        });
      } else if (nearest && nearest.egid !== null && nearest.egid !== undefined && String(nearest.egid).trim() !== "") {
        var egid = String(nearest.egid);
        basis = state.facets.filter(function (f) {
          return String(f.egid) === egid;
        });
      } else if (containing.length) {
        basis = containing;
      } else if (nearest) {
        basis = [nearest];
      }

      var good = basis.filter(function (f) {
        return (Number(f.attrs.klasse) || 0) >= 3;
      });
      state.selectedIds = (good.length ? good : nearest ? [nearest] : []).map(function (f) {
        return f.id;
      });
    }

    function loadAddressData(lon, lat, label) {
      if (roofAbort) roofAbort.abort();
      if (tarifAbort) tarifAbort.abort();
      loadGen += 1;
      var myGen = loadGen;
      roofAbort = new AbortController();
      tarifAbort = new AbortController();

      state.adresse = label;
      state.lon = lon;
      state.lat = lat;
      state.facets = [];
      state.selectedIds = [];
      state.tarifManualOverride = false;
      state.tarifInfo = {
        source: "fallback",
        operator: "",
        municipality: "",
        canton: "",
        year: null,
        strompreis_chf: cfg.strompreis_fallback,
        multiple_operators: false
      };
      state.strompreisChf = cfg.strompreis_fallback;

      mapPanel.hidden = false;
      mapAddrEl.textContent = label;
      while (roofStatusBox.firstChild) roofStatusBox.removeChild(roofStatusBox.firstChild);
      roofStatusBox.appendChild(el("div", "fssr-notice", "Dachdaten und lokaler ElCom-Tarif werden geladen …"));
      renderTarifUI();

      // 1) Parallel ElCom Tarif
      fetch(
        apiBase + "/api/fssr-tarif?lon=" + encodeURIComponent(lon) + "&lat=" + encodeURIComponent(lat),
        { signal: tarifAbort.signal }
      )
        .then(function (r) {
          return r.json();
        })
        .then(function (j) {
          if (myGen !== loadGen) return;
          if (j && j.ok && j.source === "elcom_lindas" && Number.isFinite(Number(j.strompreis_chf))) {
            state.tarifInfo = {
              source: "elcom_lindas",
              operator: String(j.operator || ""),
              municipality: String(j.municipality || ""),
              canton: String(j.canton || "").trim().toUpperCase(),
              year: j.period || j.year || null,
              strompreis_chf: clamp(j.strompreis_chf, 0.05, 1.50, cfg.strompreis_fallback),
              multiple_operators: Boolean(j.multiple_operators)
            };
            if (!state.tarifManualOverride) {
              state.strompreisChf = state.tarifInfo.strompreis_chf;
            }
          } else if (j && j.canton) {
            state.tarifInfo.canton = String(j.canton || "").trim().toUpperCase();
          }
          markFactChanged();
          renderAllDynamic();
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") return;
          if (myGen !== loadGen) return;
          renderTarifUI();
        });

      // 2) Parallel sonnendach.ch Roof Facets
      var d = 0.0012;
      var identifyUrl =
        "https://api3.geo.admin.ch/rest/services/all/MapServer/identify?geometry=" +
        encodeURIComponent(lon + "," + lat) +
        "&geometryType=esriGeometryPoint&layers=all:ch.bfe.solarenergie-eignung-daecher" +
        "&mapExtent=" +
        encodeURIComponent((lon - d) + "," + (lat - d) + "," + (lon + d) + "," + (lat + d)) +
        "&imageDisplay=100,100,96&tolerance=40&sr=4326&returnGeometry=true&lang=de";

      fetch(identifyUrl, { signal: roofAbort.signal })
        .then(function (r) {
          return r.json();
        })
        .then(function (j) {
          if (myGen !== loadGen) return;
          var valid = (j.results || []).filter(function (f) {
            return f && f.geometry && Array.isArray(f.geometry.rings) && f.geometry.rings[0] && f.attributes && Number(f.attributes.flaeche) >= 5;
          });
          state.facets = valid.map(function (f, idx) {
            return {
              id: idx,
              attrs: f.attributes,
              ring: f.geometry.rings[0],
              buildingId: f.attributes.building_id !== undefined ? f.attributes.building_id : null,
              egid: f.attributes.gwr_egid !== undefined ? f.attributes.gwr_egid : null
            };
          });
          if (!state.facets.length) {
            state.manualMode = true;
            state.kwpMax = Math.max(cfg.min_kwp, cfg.start_kwp);
            state.spezErtrag = 950;
            state.kwp = state.variante === "passend" ? recommendedKwp() : state.kwpMax;
            renderLeafletMap();
            renderRoofStatus();
            markFactChanged();
            renderAllDynamic();
            return;
          }
          autoSelectBuilding();
          renderLeafletMap();
          updateMapStyles();
          renderRoofStatus();
          if (state.variante === "voll") state.kwp = clamp(state.kwpMax, cfg.min_kwp, 500, cfg.start_kwp);
          else if (state.variante === "passend") state.kwp = recommendedKwp();
          else state.kwp = clamp(cfg.start_kwp, cfg.min_kwp, Math.max(state.kwpMax, cfg.min_kwp), cfg.start_kwp);
          markFactChanged();
          renderAllDynamic();
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") return;
          if (myGen !== loadGen) return;
          state.manualMode = true;
          state.kwpMax = Math.max(cfg.min_kwp, cfg.start_kwp);
          state.spezErtrag = 950;
          state.kwp = state.variante === "passend" ? recommendedKwp() : state.kwpMax;
          while (roofStatusBox.firstChild) roofStatusBox.removeChild(roofStatusBox.firstChild);
          roofStatusBox.appendChild(
            el(
              "div",
              "fssr-notice fssr-notice-warn",
              "Die Dachdaten des Bundes sind momentan nicht erreichbar. Sie können unten mit unseren Richtwerten weiterrechnen."
            )
          );
          markFactChanged();
          renderAllDynamic();
        });
    }

    // ---------------- Address Autocomplete ----------------
    function closeSuggestions() {
      while (sugBox.firstChild) sugBox.removeChild(sugBox.firstChild);
      sugBox.hidden = true;
    }

    function runAddressSearch(q) {
      if (searchAbort) searchAbort.abort();
      searchGen += 1;
      var myGen = searchGen;
      searchAbort = new AbortController();

      fetch(
        "https://api3.geo.admin.ch/rest/services/api/SearchServer?type=locations&origins=address&limit=6&searchText=" +
          encodeURIComponent(q),
        { signal: searchAbort.signal }
      )
        .then(function (r) {
          return r.json();
        })
        .then(function (j) {
          if (myGen !== searchGen) return;
          closeSuggestions();
          var results = j && Array.isArray(j.results) ? j.results : [];
          if (!results.length) return;
          for (var i = 0; i < results.length; i++) {
            (function (item) {
              var attrs = item && item.attrs ? item.attrs : {};
              var cleanLabel = String(attrs.label || "").replace(/<[^>]+>/g, "").trim();
              if (!cleanLabel || !Number.isFinite(Number(attrs.lon)) || !Number.isFinite(Number(attrs.lat))) return;
              var btn = el("button", "fssr-suggestion-btn");
              btn.type = "button";
              btn.appendChild(iconMapPin());
              btn.appendChild(el("span", "", cleanLabel));
              btn.addEventListener("click", function () {
                addrInput.value = cleanLabel;
                clearBtn.hidden = false;
                closeSuggestions();
                loadAddressData(Number(attrs.lon), Number(attrs.lat), cleanLabel);
              });
              sugBox.appendChild(btn);
            })(results[i]);
          }
          if (sugBox.childNodes.length > 0) sugBox.hidden = false;
        })
        .catch(function (err) {
          if (err && err.name === "AbortError") return;
          closeSuggestions();
        });
    }

    addrInput.addEventListener("input", function () {
      var q = addrInput.value.trim();
      clearBtn.hidden = q.length === 0;
      clearTimeout(searchTimer);
      if (q.length < 3) {
        if (searchAbort) searchAbort.abort();
        closeSuggestions();
        return;
      }
      searchTimer = setTimeout(function () {
        runAddressSearch(q);
      }, 300);
    });

    clearBtn.addEventListener("click", function () {
      clearTimeout(searchTimer);
      if (searchAbort) searchAbort.abort();
      if (roofAbort) roofAbort.abort();
      if (tarifAbort) tarifAbort.abort();
      loadGen += 1;
      addrInput.value = "";
      clearBtn.hidden = true;
      closeSuggestions();
      state.adresse = "";
      state.lat = null;
      state.lon = null;
      state.facets = [];
      state.selectedIds = [];
      mapPanel.hidden = true;
      state.manualMode = true;
      state.kwpMax = Math.max(cfg.min_kwp, cfg.start_kwp);
      state.spezErtrag = 950;
      state.kwp = state.variante === "passend" ? recommendedKwp() : state.kwpMax;
      state.tarifManualOverride = false;
      state.tarifInfo = {
        source: "fallback",
        operator: "",
        municipality: "",
        canton: "",
        year: null,
        strompreis_chf: cfg.strompreis_fallback,
        multiple_operators: false
      };
      state.strompreisChf = cfg.strompreis_fallback;
      markFactChanged();
      renderAllDynamic();
      addrInput.focus();
    });

    manualStartBtn.addEventListener("click", function () {
      closeSuggestions();
      state.manualMode = true;
      cardStep3.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    btnSelectGood.addEventListener("click", function () {
      state.selectedIds = state.facets
        .filter(function (f) {
          return (Number(f.attrs.klasse) || 0) >= 3;
        })
        .map(function (f) {
          return f.id;
        });
      updateMapStyles();
      renderRoofStatus();
      markFactChanged();
      renderAllDynamic();
    });

    btnClearFacets.addEventListener("click", function () {
      state.selectedIds = [];
      updateMapStyles();
      renderRoofStatus();
      markFactChanged();
      renderAllDynamic();
    });

    // Tarif manual override
    tarifInput.addEventListener("input", function () {
      var v = parseFloat(String(tarifInput.value).replace(",", "."));
      if (!Number.isFinite(v)) return;
      state.strompreisChf = clamp(v, 0.05, 1.50, cfg.strompreis_fallback);
      state.tarifManualOverride = true;
      markFactChanged();
      renderAllDynamic();
    });

    tarifResetBtn.addEventListener("click", function () {
      if (state.tarifInfo.source === "elcom_lindas") {
        state.tarifManualOverride = false;
        state.strompreisChf = state.tarifInfo.strompreis_chf;
        tarifInput.value = state.strompreisChf.toFixed(2);
        markFactChanged();
        renderAllDynamic();
      }
    });

    // Consumption tabs & controls
    tabCalc.addEventListener("click", function () {
      state.verbrauchModus = "rechnen";
      tabCalc.classList.add("is-active");
      tabManual.classList.remove("is-active");
      paneCalc.hidden = false;
      paneManual.hidden = true;
      computeConsumption();
      if (state.variante === "passend") state.kwp = recommendedKwp();
      markFactChanged();
      renderAllDynamic();
    });

    tabManual.addEventListener("click", function () {
      state.verbrauchModus = "hand";
      tabManual.classList.add("is-active");
      tabCalc.classList.remove("is-active");
      paneManual.hidden = false;
      paneCalc.hidden = true;
      manInput.value = String(Math.round(state.verbrauch));
      computeConsumption();
      if (state.variante === "passend") state.kwp = recommendedKwp();
      markFactChanged();
      renderAllDynamic();
    });

    btnPersMinus.addEventListener("click", function () {
      state.personen = clamp(state.personen - 1, 1, 8, 3);
      computeConsumption();
      if (state.variante === "passend") state.kwp = recommendedKwp();
      markFactChanged();
      renderAllDynamic();
    });

    btnPersPlus.addEventListener("click", function () {
      state.personen = clamp(state.personen + 1, 1, 8, 3);
      computeConsumption();
      if (state.variante === "passend") state.kwp = recommendedKwp();
      markFactChanged();
      renderAllDynamic();
    });

    kmInput.addEventListener("input", function () {
      state.km = clamp(kmInput.value, 0, 100000, 12500);
      computeConsumption();
      if (state.variante === "passend") state.kwp = recommendedKwp();
      markFactChanged();
      renderAllDynamic();
    });

    manInput.addEventListener("input", function () {
      computeConsumption();
      if (state.variante === "passend") state.kwp = recommendedKwp();
      markFactChanged();
      renderAllDynamic();
    });

    spRange.addEventListener("input", function () {
      state.speicherKwh = clamp(spRange.value, 5, 30, 10);
      markFactChanged();
      renderAllDynamic();
    });

    // Close suggestions on outside click
    document.addEventListener("click", function (ev) {
      if (!searchWrap.contains(ev.target)) closeSuggestions();
    });

    // Embed ResizeObserver Protocol
    var lastPostedHeight = 0;
    var resizeThrottleTimer = null;
    function notifyEmbedHeight() {
      if (!isEmbed || !window.parent || window.parent === window) return;
      if (resizeThrottleTimer) return;
      resizeThrottleTimer = setTimeout(function () {
        resizeThrottleTimer = null;
        var h = Math.ceil(document.documentElement.scrollHeight || rootEl.getBoundingClientRect().height || 0);
        if (h > 0 && Math.abs(h - lastPostedHeight) >= 2) {
          lastPostedHeight = h;
          try {
            window.parent.postMessage({ type: "fastsite:fssr:resize", height: h }, "*");
          } catch (e) {}
        }
      }, 120);
    }

    if (isEmbed && typeof window.ResizeObserver === "function") {
      var ro = new window.ResizeObserver(function () {
        notifyEmbedHeight();
      });
      ro.observe(rootEl);
    }

    window.addEventListener("resize", function () {
      if (map) map.invalidateSize();
      notifyEmbedHeight();
    });

    // Hebel 4: Share-URL bauen (strikt ohne PII!) & kopieren
    function buildShareUrl() {
      var u = new URL(window.location.href);
      var p = u.searchParams;
      p.set("s_kwp", fmtDec1(state.kwp));
      p.set("s_bau", state.bauart);
      p.set("s_sp", state.speicher ? "1" : "0");
      p.set("s_kwh", String(state.speicherKwh));
      p.set("s_wb", state.wallbox ? "1" : "0");
      p.set("s_wp", state.wp ? "1" : "0");
      p.set("s_ver", String(Math.round(state.verbrauch)));
      p.set("s_sz", String(state.szenario));
      if (Number.isFinite(state.lat) && Number.isFinite(state.lon)) {
        p.set("s_lat", state.lat.toFixed(5));
        p.set("s_lon", state.lon.toFixed(5));
        if (state.adresse) p.set("s_adr", state.adresse.slice(0, 120));
      } else {
        p.delete("s_lat"); p.delete("s_lon"); p.delete("s_adr");
      }
      return u.toString();
    }

    var shareResetTimer = null;
    shareBtn.addEventListener("click", function () {
      var urlStr = buildShareUrl();
      shareBtn.setAttribute("data-fssr-last-share-url", urlStr);
      function markCopied() {
        shareBtnTxt.textContent = "Link kopiert";
        clearTimeout(shareResetTimer);
        shareResetTimer = setTimeout(function () { shareBtnTxt.textContent = "Konfiguration teilen"; }, 2500);
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(urlStr).then(markCopied).catch(function () {
          try {
            var ta = document.createElement("textarea");
            ta.value = urlStr;
            ta.style.position = "fixed";
            ta.style.opacity = "0";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            document.body.removeChild(ta);
          } catch (e) {}
          markCopied();
        });
      } else {
        try {
          var ta2 = document.createElement("textarea");
          ta2.value = urlStr;
          ta2.style.position = "fixed";
          ta2.style.opacity = "0";
          document.body.appendChild(ta2);
          ta2.select();
          document.execCommand("copy");
          document.body.removeChild(ta2);
        } catch (e) {}
        markCopied();
      }
    });

    // URL-Konfiguration wiederherstellen (falls via Share-Link geoeffnet)
    function restoreFromUrlParams() {
      var sp = new URLSearchParams(window.location.search || "");
      if (sp.has("s_kwp")) {
        state.kwp = clamp(sp.get("s_kwp"), cfg.min_kwp, 500, cfg.start_kwp);
        state.variante = "eigen";
      }
      if (sp.get("s_bau") === "integriert" || sp.get("s_bau") === "angebaut") {
        state.bauart = sp.get("s_bau");
      }
      if (sp.has("s_sp")) state.speicher = sp.get("s_sp") === "1";
      if (sp.has("s_kwh")) state.speicherKwh = clamp(sp.get("s_kwh"), 5, 30, 10);
      if (sp.has("s_wb")) state.wallbox = sp.get("s_wb") === "1";
      if (sp.has("s_wp")) state.wp = sp.get("s_wp") === "1";
      if (sp.has("s_ver")) {
        state.verbrauchModus = "hand";
        state.verbrauch = clamp(sp.get("s_ver"), 500, 100000, 3500);
        manInput.value = String(Math.round(state.verbrauch));
        tabManual.classList.add("is-active");
        tabCalc.classList.remove("is-active");
        paneManual.hidden = false;
        paneCalc.hidden = true;
      }
      if (sp.has("s_sz")) {
        var sv = Number(sp.get("s_sz"));
        if (sv === 0 || sv === 0.02 || sv === 0.04) state.szenario = sv;
      }
      var sLat = Number(sp.get("s_lat"));
      var sLon = Number(sp.get("s_lon"));
      var sAdr = String(sp.get("s_adr") || "").trim().slice(0, 120);
      if (Number.isFinite(sLat) && Number.isFinite(sLon) && sLat >= 45.8 && sLat <= 47.9 && sLon >= 5.9 && sLon <= 10.6) {
        addrInput.value = sAdr || (sLat.toFixed(4) + ", " + sLon.toFixed(4));
        clearBtn.hidden = false;
        loadAddressData(sLon, sLat, addrInput.value);
      }
    }

    // Initial render
    renderAppliances();
    computeConsumption();
    restoreFromUrlParams();
    markFactChanged();
    renderAllDynamic();
    renderLeadForm();

    if (bootstrap && bootstrap.demo_cockpit === true) {
      window.__FSSR_DEMO_API__ = {
        getConfig: function () {
          return {
            display_name: displayName,
            fssr_config: Object.assign({}, cfg)
          };
        },
        applyConfig: function (patchCfg, nextDisplayName) {
          var merged = mergeConfig(Object.assign({}, cfg, patchCfg || {}));
          Object.keys(merged).forEach(function (k) { cfg[k] = merged[k]; });
          if (typeof nextDisplayName === "string") {
            var trimmedName = nextDisplayName.trim().slice(0, 60);
            displayName = trimmedName || "FastSite Solarrechner";
          }
          rootEl.style.setProperty("--fssr-primary", cfg.brand_primary);
          rootEl.style.setProperty("--fssr-dark", cfg.brand_dark);
          document.documentElement.style.setProperty("--fssr-primary", cfg.brand_primary);
          document.documentElement.style.setProperty("--fssr-dark", cfg.brand_dark);
          subtitleEl.textContent =
            "Prüfen Sie Ihr Dachpotenzial mit offiziellen Geodaten des Bundes, aktuellem ElCom-Gemeindetarif und " +
            "unverbindlicher Erst-Einschätzung von " +
            displayName +
            ".";
          leadTitleEl.textContent = cfg.send_visitor_pdf
            ? "PDF mit Ansprechpartner & allgemeinen Informationen anfordern"
            : "Kontaktdaten & allgemeine Informationen anfordern";
          leadIntroNote.textContent = getLeadIntroText();
          if (!state.tarifManualOverride && state.tarifInfo.source !== "elcom_lindas") {
            state.strompreisChf = cfg.strompreis_fallback;
            if (tarifInput) tarifInput.value = state.strompreisChf.toFixed(2);
          }
          if (typeof updateMapStyles === "function") updateMapStyles();
          renderAllDynamic();
          renderLeadForm();
        }
      };
      try {
        window.dispatchEvent(new CustomEvent("fssr:demo-api-ready"));
      } catch (e) {}
    }

    rootEl.setAttribute("data-fssr-ready", "1");
    notifyEmbedHeight();
  }

  function bootAll() {
    var bootstrapData = null;
    var bsEl = document.getElementById("fssr-bootstrap");
    if (bsEl && bsEl.textContent) {
      try {
        bootstrapData = JSON.parse(bsEl.textContent);
      } catch (e) {
        bootstrapData = null;
      }
    }

    var targets = document.querySelectorAll("[data-fssr-slug]");
    for (var i = 0; i < targets.length; i++) {
      (function (container) {
        var slug = String(container.getAttribute("data-fssr-slug") || "").trim().toLowerCase();
        if (!slug) return;
        if (bootstrapData && String(bootstrapData.slug || "").toLowerCase() === slug) {
          initFssrWidget(container, bootstrapData);
          return;
        }
        var apiBase = String(container.getAttribute("data-fssr-api-base") || "").replace(/\/+$/, "");
        fetch(apiBase + "/api/fssr-config?slug=" + encodeURIComponent(slug))
          .then(function (res) {
            if (!res.ok) throw new Error("fssr_unavailable");
            return res.json();
          })
          .then(function (data) {
            if (!data || !data.ok) {
              container.hidden = true;
              return;
            }
            initFssrWidget(container, data);
          })
          .catch(function () {
            container.hidden = true;
          });
      })(targets[i]);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootAll);
  } else {
    bootAll();
  }
})();
