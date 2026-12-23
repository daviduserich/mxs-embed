(function () {
  "use strict";

  var STORAGE_KEY = "fastsite_fssr_demo_cockpit_v1";
  var SVG_NS = "http://www.w3.org/2000/svg";

  var CUSTOMER_FIELDS = [
    { key: "strompreis_fallback", label: "Strompreis (Fallback)", unit: "CHF/kWh", min: 0.05, max: 1.50, step: 0.01 },
    { key: "ruecklief_chf", label: "Rückliefervergütung", unit: "CHF/kWh", min: 0.00, max: 0.80, step: 0.01 },
    { key: "eiv_bis30_angebaut", label: "EIV bis 30 kWp (angebaut)", unit: "CHF/kWp", min: 0, max: 1000, step: 10 },
    { key: "eiv_bis30_integriert", label: "EIV bis 30 kWp (integriert)", unit: "CHF/kWp", min: 0, max: 1000, step: 10 },
    { key: "eiv_ab30_angebaut", label: "EIV ab 30 kWp (angebaut)", unit: "CHF/kWp", min: 0, max: 1000, step: 10 },
    { key: "eiv_ab30_integriert", label: "EIV ab 30 kWp (integriert)", unit: "CHF/kWp", min: 0, max: 1000, step: 10 },
    { key: "speicher_pro_kwh_chf", label: "Batteriespeicher", unit: "CHF/kWh", min: 100, max: 2000, step: 10 },
    { key: "wallbox_chf", label: "Wallbox (inkl. Montage)", unit: "CHF", min: 500, max: 15000, step: 100 },
    { key: "wp_chf", label: "Wärmepumpe (Richtpreis)", unit: "CHF", min: 5000, max: 150000, step: 500 },
    { key: "pv_marge_faktor", label: "PV-Preisfaktor (Marge)", unit: "Faktor", min: 0.70, max: 1.50, step: 0.05 }
  ];

  var COLOR_PRESETS = [
    { hex: "#C81E1E", name: "FastSite Rot" },
    { hex: "#E8781E", name: "Solar-Orange" },
    { hex: "#1D4ED8", name: "Tiefblau" },
    { hex: "#15803D", name: "Forstgrün" }
  ];

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function makeSlidersIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    var paths = [
      "M4 21v-7", "M4 10V3", "M12 21v-9", "M12 8V3", "M20 21v-5", "M20 12V3",
      "M2 14h4", "M10 8h4", "M18 16h4"
    ];
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(SVG_NS, "path");
      p.setAttribute("d", paths[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function makeCloseIcon() {
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("aria-hidden", "true");
    var p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", "M18 6L6 18M6 6l12 12");
    svg.appendChild(p);
    return svg;
  }

  function injectStyles() {
    if (document.getElementById("fssr-demo-cockpit-style")) return;
    var css = [
      ".fssr-dc-bar{position:sticky;top:0;z-index:900;background:#0B0C10;color:#F8FAFC;border-bottom:1px solid rgba(255,255,255,0.10);padding:10px 20px;box-sizing:border-box;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}",
      ".fssr-dc-bar-inner{max-width:1200px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;}",
      ".fssr-dc-brand{display:flex;flex-direction:column;gap:2px;min-width:0;}",
      ".fssr-dc-wordmark{font-size:14px;font-weight:700;letter-spacing:-0.01em;color:#FFFFFF;}",
      ".fssr-dc-wordmark span{font-weight:400;color:#94A3B8;}",
      ".fssr-dc-note{font-size:11.5px;color:#94A3B8;}",
      ".fssr-dc-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}",
      ".fssr-dc-pill{font-size:11.5px;font-weight:600;padding:4px 9px;border-radius:4px;border:1px solid rgba(255,255,255,0.12);background:rgba(255,255,255,0.06);color:#E2E8F0;white-space:nowrap;}",
      ".fssr-dc-pill.is-on{border-color:rgba(52,211,153,0.40);background:rgba(16,185,129,0.14);color:#6EE7B7;}",
      ".fssr-dc-open-btn{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,#F0852D 0%,#D4651A 100%);color:#FFFFFF;border:none;border-radius:8px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;}",
      ".fssr-dc-open-btn:hover{filter:brightness(1.06);}",
      ".fssr-dc-open-btn:focus-visible,.fssr-dc-btn:focus-visible,.fssr-dc-close:focus-visible,.fssr-dc-input:focus-visible{outline:2px solid #FFA858;outline-offset:2px;}",
      ".fssr-dc-backdrop{position:fixed;inset:0;z-index:1200;background:rgba(5,6,8,0.78);display:none;align-items:flex-start;justify-content:center;padding:14px 16px;overflow-y:auto;-webkit-overflow-scrolling:touch;box-sizing:border-box;font-family:system-ui,-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;}",
      ".fssr-dc-backdrop.is-open{display:flex;}",
      ".fssr-dc-dialog{width:100%;max-width:860px;background:#0F1117;color:#F8FAFC;border:1px solid rgba(255,255,255,0.10);box-shadow:inset 0 1px 0 0 rgba(255,255,255,0.08),0 24px 64px rgba(0,0,0,0.55);border-radius:8px;margin:auto 0;box-sizing:border-box;}",
      ".fssr-dc-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:14px 20px;border-bottom:1px solid rgba(255,255,255,0.08);}",
      ".fssr-dc-kicker{display:block;font-size:10.5px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#FFA858;margin-bottom:4px;}",
      ".fssr-dc-title{margin:0;font-size:19px;font-weight:700;color:#FFFFFF;}",
      ".fssr-dc-sub{margin:4px 0 0;font-size:12.5px;color:#94A3B8;line-height:1.45;}",
      ".fssr-dc-close{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,0.06);color:#E2E8F0;border:1px solid rgba(255,255,255,0.12);border-radius:8px;padding:7px 11px;font-size:12.5px;font-weight:600;cursor:pointer;flex:0 0 auto;}",
      ".fssr-dc-close:hover{background:rgba(255,255,255,0.12);}",
      ".fssr-dc-body{padding:12px 20px;display:flex;flex-direction:column;gap:10px;}",
      ".fssr-dc-section{background:#151821;border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:10px 14px;}",
      ".fssr-dc-sec-title{margin:0 0 7px;font-size:11px;font-weight:700;letter-spacing:0.07em;text-transform:uppercase;color:#CBD5E1;}",
      ".fssr-dc-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 14px;}",
      ".fssr-dc-field{display:flex;flex-direction:column;gap:2px;min-width:0;}",
      ".fssr-dc-label-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12.5px;font-weight:600;color:#E2E8F0;}",
      ".fssr-dc-unit{font-size:11px;font-weight:500;color:#94A3B8;white-space:nowrap;}",
      ".fssr-dc-input{width:100%;box-sizing:border-box;background:#0B0C10;color:#FFFFFF;border:1px solid rgba(255,255,255,0.14);border-radius:8px;padding:6px 10px;font-size:13px;font-variant-numeric:tabular-nums;}",
      ".fssr-dc-hint{font-size:10.5px;color:#94A3B8;line-height:1.25;}",
      ".fssr-dc-color-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;}",
      ".fssr-dc-color-picker{width:42px;height:36px;padding:2px;background:#0B0C10;border:1px solid rgba(255,255,255,0.14);border-radius:8px;cursor:pointer;box-sizing:border-box;}",
      ".fssr-dc-swatch{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,0.05);color:#E2E8F0;border:1px solid rgba(255,255,255,0.12);border-radius:4px;padding:6px 8px;font-size:11.5px;cursor:pointer;}",
      ".fssr-dc-swatch:hover{background:rgba(255,255,255,0.11);}",
      ".fssr-dc-swatch-dot{width:12px;height:12px;border-radius:2px;display:inline-block;border:1px solid rgba(255,255,255,0.25);}",
      ".fssr-dc-toggle-row{display:flex;align-items:flex-start;gap:10px;cursor:pointer;color:#FFFFFF;font-size:13.5px;font-weight:700;line-height:1.35;}",
      ".fssr-dc-toggle-row input{width:17px;height:17px;margin-top:1px;accent-color:#F0852D;cursor:pointer;flex:0 0 auto;}",
      ".fssr-dc-toggle-hint{margin:6px 0 0 27px;font-size:12px;line-height:1.45;color:#CBD5E1;}",
      ".fssr-dc-status{display:none;padding:9px 12px;border-radius:8px;font-size:12.5px;font-weight:600;border:1px solid transparent;}",
      ".fssr-dc-status.is-ok{display:block;background:rgba(16,185,129,0.14);border-color:rgba(52,211,153,0.40);color:#6EE7B7;}",
      ".fssr-dc-status.is-err{display:block;background:rgba(220,38,38,0.16);border-color:rgba(248,113,113,0.45);color:#FCA5A5;}",
      ".fssr-dc-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:12px 20px 14px;border-top:1px solid rgba(255,255,255,0.08);}",
      ".fssr-dc-foot-left{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}",
      ".fssr-dc-btn{border-radius:8px;padding:9px 15px;font-size:13px;font-weight:700;cursor:pointer;border:1px solid rgba(255,255,255,0.14);background:rgba(255,255,255,0.06);color:#F8FAFC;}",
      ".fssr-dc-btn:hover{background:rgba(255,255,255,0.12);}",
      ".fssr-dc-btn-primary{background:linear-gradient(135deg,#F0852D 0%,#D4651A 100%);color:#FFFFFF;border-color:transparent;}",
      ".fssr-dc-btn-primary:hover{filter:brightness(1.06);}",
      "@media (max-width:680px){",
      "  .fssr-dc-bar{padding:10px 14px;}",
      "  .fssr-dc-grid-2{grid-template-columns:1fr;}",
      "  .fssr-dc-head,.fssr-dc-body,.fssr-dc-foot{padding-left:14px;padding-right:14px;}",
      "  .fssr-dc-backdrop{padding:12px 10px;}",
      "  .fssr-dc-open-btn{width:100%;justify-content:center;}",
      "  .fssr-dc-actions{width:100%;justify-content:space-between;}",
      "}"
    ].join("\n");
    var st = document.createElement("style");
    st.id = "fssr-demo-cockpit-style";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function loadSaved() {
    try {
      var raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveState(obj) {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function clearState() {
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
  }

  function mountDemoCockpit() {
    if (document.getElementById("fssr-demo-cockpit-bar")) return;
    var api = window.__FSSR_DEMO_API__;
    if (!api || typeof api.getConfig !== "function" || typeof api.applyConfig !== "function") return;

    injectStyles();

    var baseSnapshot = api.getConfig();
    var defaults = {
      display_name: baseSnapshot.display_name || "FastSite Solarrechner",
      fssr_config: Object.assign({}, baseSnapshot.fssr_config || {})
    };

    var saved = loadSaved();
    if (saved && saved.fssr_config) {
      api.applyConfig(saved.fssr_config, saved.display_name || defaults.display_name);
    }

    // 1) Top studio bar
    var bar = el("div", "fssr-dc-bar");
    bar.id = "fssr-demo-cockpit-bar";
    var barInner = el("div", "fssr-dc-bar-inner");

    var brand = el("div", "fssr-dc-brand");
    var wm = el("div", "fssr-dc-wordmark", "FastSite ");
    wm.appendChild(el("span", "", "Studio · Live-Demo"));
    brand.appendChild(wm);
    brand.appendChild(el("div", "fssr-dc-note", "Ohne Passwort · Änderungen wirken nur lokal in diesem Tab"));
    barInner.appendChild(brand);

    var actions = el("div", "fssr-dc-actions");
    var statusPill = el("span", "fssr-dc-pill");
    statusPill.id = "fssr-demo-cockpit-pill";
    actions.appendChild(statusPill);

    var openBtn = el("button", "fssr-dc-open-btn");
    openBtn.type = "button";
    openBtn.id = "fssr-demo-cockpit-open-btn";
    openBtn.appendChild(makeSlidersIcon());
    openBtn.appendChild(document.createTextNode("Parameter-Cockpit öffnen"));
    actions.appendChild(openBtn);

    barInner.appendChild(actions);
    bar.appendChild(barInner);
    document.body.insertBefore(bar, document.body.firstChild);

    function syncPill() {
      var cur = api.getConfig();
      var on = Boolean(cur.fssr_config && cur.fssr_config.send_visitor_pdf === true);
      statusPill.className = "fssr-dc-pill" + (on ? " is-on" : "");
      statusPill.textContent = on ? "Informations-PDF: EIN" : "Informations-PDF: AUS";
    }
    syncPill();

    // 2) Modal
    var backdrop = el("div", "fssr-dc-backdrop");
    backdrop.id = "fssr-demo-cockpit-modal";
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "fssr-dc-modal-title");

    var dialog = el("div", "fssr-dc-dialog");
    var head = el("div", "fssr-dc-head");
    var headLeft = el("div");
    headLeft.appendChild(el("span", "fssr-dc-kicker", "FASTSITE STUDIO · LIVE-SANDBOX"));
    var titleEl = el("h2", "fssr-dc-title", "Solarrechner-Cockpit (Demo)");
    titleEl.id = "fssr-dc-modal-title";
    headLeft.appendChild(titleEl);
    headLeft.appendChild(
      el(
        "p",
        "fssr-dc-sub",
        "Testen Sie live, wie jeder Solarbetrieb Texte, Markenfarbe, PDF-Versand und Kalkulations-Parameter selbst in 30 Sekunden anpasst. Keine Speicherung auf dem Server."
      )
    );
    head.appendChild(headLeft);

    var closeBtn = el("button", "fssr-dc-close");
    closeBtn.type = "button";
    closeBtn.id = "fssr-demo-cockpit-close-btn";
    closeBtn.appendChild(makeCloseIcon());
    closeBtn.appendChild(document.createTextNode("Schliessen"));
    head.appendChild(closeBtn);
    dialog.appendChild(head);

    var form = document.createElement("form");
    form.noValidate = true;
    var body = el("div", "fssr-dc-body");

    // Block A: Live Branding
    var secBrand = el("div", "fssr-dc-section");
    secBrand.appendChild(el("h3", "fssr-dc-sec-title", "Live-Branding (für Kundentermine)"));
    var brandGrid = el("div", "fssr-dc-grid-2");

    var nameField = el("div", "fssr-dc-field");
    var nameLbl = el("label", "fssr-dc-label-row", "Firmenname (Live-Vorschau)");
    nameLbl.setAttribute("for", "fssr-dc-display-name");
    var nameInput = el("input", "fssr-dc-input");
    nameInput.type = "text";
    nameInput.id = "fssr-dc-display-name";
    nameInput.maxLength = 60;
    nameInput.placeholder = "z. B. Muster Solar AG";
    nameField.appendChild(nameLbl);
    nameField.appendChild(nameInput);
    nameField.appendChild(el("span", "fssr-dc-hint", "Erscheint sofort im Untertitel des Rechners."));
    brandGrid.appendChild(nameField);

    var colField = el("div", "fssr-dc-field");
    var colLbl = el("label", "fssr-dc-label-row", "Markenfarbe");
    colLbl.setAttribute("for", "fssr-dc-brand-primary");
    var colRow = el("div", "fssr-dc-color-row");
    var colorInput = document.createElement("input");
    colorInput.type = "color";
    colorInput.className = "fssr-dc-color-picker";
    colorInput.id = "fssr-dc-brand-primary";
    colorInput.setAttribute("aria-label", "Markenfarbe wählen");
    colRow.appendChild(colorInput);
    COLOR_PRESETS.forEach(function (preset) {
      var sw = el("button", "fssr-dc-swatch");
      sw.type = "button";
      sw.setAttribute("data-color", preset.hex);
      var dot = el("span", "fssr-dc-swatch-dot");
      dot.style.backgroundColor = preset.hex;
      sw.appendChild(dot);
      sw.appendChild(document.createTextNode(preset.name));
      sw.addEventListener("click", function () {
        colorInput.value = preset.hex;
      });
      colRow.appendChild(sw);
    });
    colField.appendChild(colLbl);
    colField.appendChild(colRow);
    brandGrid.appendChild(colField);

    secBrand.appendChild(brandGrid);
    body.appendChild(secBrand);

    // Block B: PDF switch
    var secPdf = el("div", "fssr-dc-section");
    secPdf.appendChild(el("h3", "fssr-dc-sec-title", "Anfrage- & PDF-Modus"));
    var pdfRow = el("label", "fssr-dc-toggle-row");
    pdfRow.setAttribute("for", "fssr-dc-send-visitor-pdf");
    var pdfChk = document.createElement("input");
    pdfChk.type = "checkbox";
    pdfChk.id = "fssr-dc-send-visitor-pdf";
    pdfRow.appendChild(pdfChk);
    pdfRow.appendChild(
      el("span", "", "Informations-PDF (mit Ansprechpartner & Eckdaten) automatisch an Interessenten senden")
    );
    secPdf.appendChild(pdfRow);
    secPdf.appendChild(
      el(
        "p",
        "fssr-dc-toggle-hint",
        "Ein (Empfohlen): Interessent erhält ein unverbindliches 1-Seiten-Informations-PDF mit Ihrem Ansprechpartner (keine Offerte). Aus: Nur neutrale Bestätigung ohne PDF; Sie als Betrieb erhalten intern immer das volle Datenblatt."
      )
    );
    body.appendChild(secPdf);

    // Block C: 10 parameters
    var secParams = el("div", "fssr-dc-section");
    secParams.appendChild(el("h3", "fssr-dc-sec-title", "10 Kalkulations-Parameter"));
    var paramGrid = el("div", "fssr-dc-grid-2");
    var paramInputs = {};
    CUSTOMER_FIELDS.forEach(function (f) {
      var fld = el("div", "fssr-dc-field");
      var lblRow = el("label", "fssr-dc-label-row");
      lblRow.setAttribute("for", "fssr-dc-f-" + f.key);
      lblRow.appendChild(el("span", "", f.label));
      lblRow.appendChild(el("span", "fssr-dc-unit", f.unit));
      var inp = el("input", "fssr-dc-input");
      inp.type = "number";
      inp.id = "fssr-dc-f-" + f.key;
      inp.min = String(f.min);
      inp.max = String(f.max);
      inp.step = String(f.step);
      fld.appendChild(lblRow);
      fld.appendChild(inp);
      fld.appendChild(el("span", "fssr-dc-hint", "Bereich: " + f.min + " bis " + f.max + " " + f.unit));
      paramGrid.appendChild(fld);
      paramInputs[f.key] = inp;
    });
    secParams.appendChild(paramGrid);
    body.appendChild(secParams);

    var statusEl = el("div", "fssr-dc-status");
    statusEl.id = "fssr-demo-cockpit-status";
    body.appendChild(statusEl);
    form.appendChild(body);

    var foot = el("div", "fssr-dc-foot");
    var footLeft = el("div", "fssr-dc-foot-left");
    var applyBtn = el("button", "fssr-dc-btn fssr-dc-btn-primary", "Live übernehmen");
    applyBtn.type = "submit";
    applyBtn.id = "fssr-demo-cockpit-apply-btn";
    var resetBtn = el("button", "fssr-dc-btn", "Standard wiederherstellen");
    resetBtn.type = "button";
    resetBtn.id = "fssr-demo-cockpit-reset-btn";
    footLeft.appendChild(applyBtn);
    footLeft.appendChild(resetBtn);
    foot.appendChild(footLeft);

    var cancelBtn = el("button", "fssr-dc-btn", "Schliessen");
    cancelBtn.type = "button";
    foot.appendChild(cancelBtn);
    form.appendChild(foot);

    dialog.appendChild(form);
    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    function setStatus(msg, isOk) {
      statusEl.textContent = msg || "";
      statusEl.className = "fssr-dc-status" + (msg ? (isOk ? " is-ok" : " is-err") : "");
    }

    function populateFromCurrent() {
      var cur = api.getConfig();
      var cfg = cur.fssr_config || {};
      nameInput.value = cur.display_name || "FastSite Solarrechner";
      colorInput.value = /^#[0-9a-fA-F]{6}$/.test(String(cfg.brand_primary || "")) ? cfg.brand_primary : "#C81E1E";
      pdfChk.checked = (cfg.send_visitor_pdf === true);
      CUSTOMER_FIELDS.forEach(function (f) {
        var val = cfg[f.key];
        paramInputs[f.key].value = (val !== undefined && val !== null) ? String(val) : "";
      });
      setStatus("", true);
    }

    function openModal() {
      populateFromCurrent();
      backdrop.classList.add("is-open");
      try { nameInput.focus({ preventScroll: true }); } catch (e) {}
    }

    function closeModal() {
      backdrop.classList.remove("is-open");
    }

    openBtn.addEventListener("click", openModal);
    closeBtn.addEventListener("click", closeModal);
    cancelBtn.addEventListener("click", closeModal);
    backdrop.addEventListener("click", function (e) {
      if (e.target === backdrop) closeModal();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && backdrop.classList.contains("is-open")) closeModal();
    });

    resetBtn.addEventListener("click", function () {
      clearState();
      api.applyConfig(defaults.fssr_config, defaults.display_name);
      populateFromCurrent();
      syncPill();
      setStatus("Standardwerte wiederhergestellt.", true);
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var nextName = String(nameInput.value || "").trim().slice(0, 60) || "FastSite Solarrechner";
      var nextPrimary = /^#[0-9a-fA-F]{6}$/.test(String(colorInput.value || "")) ? colorInput.value : "#C81E1E";
      var patch = {
        brand_primary: nextPrimary,
        send_visitor_pdf: Boolean(pdfChk.checked)
      };
      for (var i = 0; i < CUSTOMER_FIELDS.length; i++) {
        var f = CUSTOMER_FIELDS[i];
        var raw = String(paramInputs[f.key].value || "").trim().replace(",", ".");
        var num = Number(raw);
        if (!Number.isFinite(num) || num < f.min || num > f.max) {
          setStatus(f.label + " muss zwischen " + f.min + " und " + f.max + " " + f.unit + " liegen.", false);
          try { paramInputs[f.key].focus(); } catch (err) {}
          return;
        }
        patch[f.key] = num;
      }
      saveState({ display_name: nextName, fssr_config: patch });
      api.applyConfig(patch, nextName);
      syncPill();
      setStatus("Übernommen – alle Werte sind sofort live im Solarrechner aktiv.", true);
      window.setTimeout(closeModal, 420);
    });

    try {
      var qs = new URLSearchParams(window.location.search);
      if (qs.get("cockpit") === "1" || qs.get("cockpit") === "true") {
        openModal();
      }
    } catch (e) {}
  }

  function init() {
    if (window.__FSSR_DEMO_API__) {
      mountDemoCockpit();
    } else {
      window.addEventListener("fssr:demo-api-ready", mountDemoCockpit, { once: true });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
