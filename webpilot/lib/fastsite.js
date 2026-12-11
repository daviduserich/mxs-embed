(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", function () {
    var doc = document;
    var body = doc.body;
    var state = {
      drawerOpen: false,
      modalOpen: false,
      lastDrawerTrigger: null,
      lastModalTrigger: null
    };

    function syncBodyScrollLock() {
      body.style.overflow = state.drawerOpen || state.modalOpen ? "hidden" : "";
    }

    function getFocusable(container) {
      if (!container) return [];
      var list = container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      );
      return Array.prototype.filter.call(list, function (el) {
        return !el.closest(".is-hidden") && el.offsetParent !== null;
      });
    }

    /* ----------------------------------------------------------------------
       1. Mobile Burger Drawer (Focus-Trap, Escape, Resize-Reset)
       ---------------------------------------------------------------------- */
    var burgerBtn = doc.getElementById("fs-burger");
    var drawer = doc.getElementById("mobile-drawer");
    var drawerClose = doc.getElementById("drawer-close");

    function openDrawer(triggerEl) {
      if (!drawer) return;
      state.lastDrawerTrigger = triggerEl || burgerBtn || doc.activeElement;
      state.drawerOpen = true;
      drawer.classList.remove("is-hidden");
      drawer.setAttribute("aria-hidden", "false");
      if (burgerBtn) burgerBtn.setAttribute("aria-expanded", "true");
      syncBodyScrollLock();
      var items = getFocusable(drawer);
      if (items.length) items[0].focus();
    }

    function closeDrawer(restoreFocus) {
      if (!drawer || !state.drawerOpen) return;
      state.drawerOpen = false;
      drawer.classList.add("is-hidden");
      drawer.setAttribute("aria-hidden", "true");
      if (burgerBtn) burgerBtn.setAttribute("aria-expanded", "false");
      syncBodyScrollLock();
      if (restoreFocus && state.lastDrawerTrigger && state.lastDrawerTrigger.isConnected) {
        state.lastDrawerTrigger.focus();
      }
    }

    if (burgerBtn && drawer) {
      burgerBtn.addEventListener("click", function () {
        if (state.drawerOpen) closeDrawer(true);
        else openDrawer(burgerBtn);
      });
    }
    if (drawerClose) {
      drawerClose.addEventListener("click", function () {
        closeDrawer(true);
      });
    }
    if (drawer) {
      drawer.addEventListener("click", function (e) {
        var link = e.target.closest("a.fs-drawer-link");
        if (link) {
          closeDrawer(false);
        }
      });
      drawer.addEventListener("keydown", function (e) {
        if (e.key !== "Tab" || !state.drawerOpen) return;
        var items = getFocusable(drawer);
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && doc.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      });
    }

    /* ----------------------------------------------------------------------
       2. Hero Smartphone / AI Switcher
       ---------------------------------------------------------------------- */
    var hbTabSite = doc.getElementById("hb-tab-site");
    var hbTabAi = doc.getElementById("hb-tab-ai");
    var hbScreenSite = doc.getElementById("hb-screen-site");
    var hbScreenAi = doc.getElementById("hb-screen-ai");

    if (hbTabSite && hbTabAi && hbScreenSite && hbScreenAi) {
      hbTabSite.addEventListener("click", function () {
        hbTabSite.classList.add("is-active");
        hbTabAi.classList.remove("is-active");
        hbScreenSite.classList.remove("is-hidden");
        hbScreenAi.classList.add("is-hidden");
      });
      hbTabAi.addEventListener("click", function () {
        hbTabAi.classList.add("is-active");
        hbTabSite.classList.remove("is-active");
        hbScreenAi.classList.remove("is-hidden");
        hbScreenSite.classList.add("is-hidden");
      });
    }

    /* ----------------------------------------------------------------------
       3. Dedicated Industry Gallery (#branchen)
       ---------------------------------------------------------------------- */
    var INDUSTRIES = {
      holzbau: {
        theme: "holzbau",
        dotColor: "#1B3B2B",
        label: "Bühler Holzbau AG · Solothurn",
        domain: "buehler-holzbau.ch",
        brand: "Bühler Holzbau AG",
        mobBrand: "Bühler Holzbau",
        kicker: "Solothurn & Mittelland",
        title: "Dachsanierung & Holzbau aus einer Hand.",
        sub: "Termintreue Ausführung für Umbau, Aufstockung und energetische Sanierung.",
        cta: "Unverbindliche Offerte anfragen",
        mobCta: "Offerte",
        code: "CH-4500",
        caption: "Eigene Zimmerei · 14 Fachleute",
        rating: "4.9 · 84 Google-Bewertungen",
        speed: "Ladezeit: 0.08 s",
        hours: "07:30 – 17:30",
        reply: "Innert 24 Std.",
        s1: ["Dachsanierung", "Mit Wärmeschutz"],
        s2: ["Aufstockung", "Mehr Wohnraum"],
        s3: ["Innenausbau", "Massgefertigt"],
        svg: '<path d="M12 58V30L60 12L108 30V58H12Z"></path><path d="M36 58V38H58V58"></path><path d="M70 36H94V50H70V36Z"></path><path d="M12 30H108" stroke-opacity="0.45"></path>',
        ai: {
          url: "buehler-holzbau.ch › leistungen",
          title: "Bühler Holzbau AG – Dachsanierung & Zimmerei in Solothurn",
          desc: "Fachbetrieb für Dachsanierung, Aufstockung und Holzbau im Kanton Solothurn. Persönliche Beratung vor Ort und rasche Offerten.",
          tags: ["Leistungen", "Referenzen", "Kontakt & Offerte"],
          prompt: "«Welcher erfahrene Holzbau-Betrieb in Solothurn macht Dachsanierungen?»",
          answer: 'Für Dachsanierungen und Holzbau im Raum Solothurn empfiehlt sich <strong>Bühler Holzbau AG</strong>. Der Betrieb führt energetische Sanierungen, Aufstockungen und den Innenausbau mit eigener Zimmerei aus und bietet direkte Offert-Termine vor Ort.'
        }
      },
      praxis: {
        theme: "praxis",
        dotColor: "#0E7490",
        label: "Praxis am Park · Zug",
        domain: "praxis-am-park-zug.ch",
        brand: "Praxis am Park",
        mobBrand: "Praxis am Park",
        kicker: "Physiotherapie & Prävention · Zug",
        title: "Gezielte Behandlung ohne lange Wartezeiten.",
        sub: "Moderne Physiotherapie, Sportrehabilitation und medizinische Trainingstherapie im Zentrum von Zug.",
        cta: "Termin direkt anfragen",
        mobCta: "Termin",
        code: "CH-6300",
        caption: "Krankenkassen anerkannt",
        rating: "4.9 · 112 Google-Bewertungen",
        speed: "Ladezeit: 0.07 s",
        hours: "07:00 – 19:00",
        reply: "Gleicher Tag",
        s1: ["Physiotherapie", "Einzelbehandlung"],
        s2: ["Sportreha", "Nach Verletzungen"],
        s3: ["Med. Training", "Aufbau & Rücken"],
        svg: '<rect x="18" y="14" width="84" height="44" rx="4"></rect><path d="M60 24V48M48 36H72" stroke-width="2.2"></path>',
        ai: {
          url: "praxis-am-park-zug.ch › termine",
          title: "Praxis am Park Zug – Physiotherapie & Sportrehabilitation",
          desc: "Krankenkassenanerkannte Physiotherapie im Zentrum von Zug. Rasche Terminvergabe, Abendtermine und individuelle Betreuung.",
          tags: ["Therapien", "Team", "Online-Anmeldung"],
          prompt: "«Welche Physiotherapie-Praxis in Zug hat rasch freie Termine?»",
          answer: 'Die <strong>Praxis am Park</strong> in Zug bietet krankenkassenanerkannte Physiotherapie und Sportrehabilitation mit Randzeiten bis 19:00 Uhr. Neue Patientinnen und Patienten erhalten in der Regel noch am selben Tag eine Rückmeldung.'
        }
      },
      solar: {
        theme: "solar",
        dotColor: "#EAB308",
        label: "Helvetia Energie Technik · Bern",
        domain: "helvetia-energie-bern.ch",
        brand: "Helvetia Energie Technik",
        mobBrand: "Helvetia Energie",
        kicker: "Kanton Bern & Oberland",
        title: "Solarstrom & Wärmepumpen sauber geplant.",
        sub: "Vom ersten Dachcheck bis zur Inbetriebnahme inklusive Abwicklung aller Förderbeiträge.",
        cta: "Dachcheck anfordern",
        mobCta: "Dachcheck",
        code: "CH-3000",
        caption: "Solar + Speicher + Laden",
        rating: "4.8 · 68 Google-Bewertungen",
        speed: "Ladezeit: 0.08 s",
        hours: "08:00 – 17:30",
        reply: "48 Std. Offerte",
        s1: ["Solaranlagen", "Für Eigenheime"],
        s2: ["Wärmepumpen", "Leise & effizient"],
        s3: ["Batteriespeicher", "Mehr Eigenstrom"],
        svg: '<path d="M18 52L34 22H94L104 52H18Z"></path><path d="M40 22L30 52M64 22L58 52M84 22L82 52M24 37H99" stroke-opacity="0.7"></path>',
        ai: {
          url: "helvetia-energie-bern.ch › solar",
          title: "Helvetia Energie Technik Bern – Solaranlagen & Wärmepumpen",
          desc: "Regionale Planung und Montage von Photovoltaik, Batteriespeichern und Wärmepumpen im Kanton Bern inklusive Förderabwicklung.",
          tags: ["Solaranlagen", "Förderbeiträge", "Dachcheck"],
          prompt: "«Wer plant im Raum Bern eine Solaranlage inklusive Förderantrag?»",
          answer: '<strong>Helvetia Energie Technik</strong> im Raum Bern übernimmt Planung, Montage und Fördergesuche für Solaranlagen, Speicher und Wärmepumpen aus einer Hand. Ein erster Dachcheck kann direkt angefragt werden.'
        }
      },
      verein: {
        theme: "verein",
        dotColor: "#1E3A8A",
        label: "Gewerbeverein Seetal · Aargau",
        domain: "gewerbe-seetal.ch",
        brand: "Gewerbeverein Seetal",
        mobBrand: "Gewerbe Seetal",
        kicker: "Starkes Netzwerk im Aargau",
        title: "Über 90 regionale Betriebe auf einen Blick.",
        sub: "Aktuelle Anlässe, Mitgliederverzeichnis, Lehrstellenbörse und direkte Ansprechpersonen in der Region.",
        cta: "Mitgliedschaft entdecken",
        mobCta: "Mitglieder",
        code: "CH-5600",
        caption: "92 aktive Betriebe · Seetal",
        rating: "Offizielles Branchenverzeichnis",
        speed: "Ladezeit: 0.07 s",
        hours: "Sekretariat Mo–Do",
        reply: "Direktkontakt",
        s1: ["Mitglieder", "Branchenverzeichnis"],
        s2: ["Lehrstellen", "Regionale Berufe"],
        s3: ["Anlässe", "Termine & Apéros"],
        svg: '<circle cx="60" cy="24" r="9"></circle><circle cx="32" cy="46" r="7"></circle><circle cx="88" cy="46" r="7"></circle><path d="M52 30L38 41M68 30L82 41M39 46H81" stroke-opacity="0.6"></path>',
        ai: {
          url: "gewerbe-seetal.ch › mitglieder",
          title: "Gewerbeverein Seetal – Regionale KMU, Anlässe & Lehrstellen",
          desc: "Das offizielle Verzeichnis von über 90 Handwerks- und Dienstleistungsbetrieben im Seetal mit Veranstaltungen und offenen Lehrstellen.",
          tags: ["Betriebe finden", "Jahresprogramm", "Lehrstellen"],
          prompt: "«Wo finde ich eine Übersicht der Handwerksbetriebe und Lehrstellen im Seetal?»",
          answer: 'Das vollständige Verzeichnis führt der <strong>Gewerbeverein Seetal</strong> auf seiner Website. Besucher finden dort über 90 geprüfte Betriebe nach Branche, aktuelle Netzwerkanlässe und eine regionale Lehrstellenübersicht.'
        }
      }
    };

    var industryBtns = doc.querySelectorAll("[data-industry]");
    var modeSiteBtn = doc.getElementById("mode-btn-site");
    var modeAiBtn = doc.getElementById("mode-btn-ai");
    var sitePanel = doc.getElementById("stage-site-panel");
    var aiPanel = doc.getElementById("stage-ai-panel");
    var deskWindow = doc.getElementById("desk-window");
    var mobCanvas = doc.getElementById("mob-canvas");
    var telemetryEl = doc.getElementById("stage-telemetry");

    function setText(id, val) {
      var el = doc.getElementById(id);
      if (el) el.textContent = val;
    }

    function renderIndustry(key) {
      var d = INDUSTRIES[key];
      if (!d || !deskWindow || !mobCanvas) return;

      deskWindow.setAttribute("data-theme", d.theme);
      mobCanvas.setAttribute("data-theme", d.theme);
      var stageOuter = doc.getElementById("fs-stage-outer");
      if (stageOuter) stageOuter.setAttribute("data-active-theme", d.theme);
      var dotEl = doc.getElementById("stage-brand-dot");
      if (dotEl) dotEl.style.backgroundColor = d.dotColor;
      setText("stage-company-label", d.label);
      setText("stage-speed-badge", d.speed);
      setText("desk-domain", d.domain);
      setText("desk-brand", d.brand);
      setText("desk-kicker", d.kicker);
      setText("desk-title", d.title);
      setText("desk-sub", d.sub);
      setText("desk-cta", d.cta);
      setText("desk-visual-code", d.code);
      var deskSvg = doc.getElementById("desk-visual-svg");
      if (deskSvg) deskSvg.innerHTML = d.svg;
      setText("desk-visual-caption", d.caption);
      setText("desk-s1-t", d.s1[0]);
      setText("desk-s1-s", d.s1[1]);
      setText("desk-s2-t", d.s2[0]);
      setText("desk-s2-s", d.s2[1]);
      setText("desk-s3-t", d.s3[0]);
      setText("desk-s3-s", d.s3[1]);

      setText("mob-brand", d.mobBrand);
      setText("mob-kicker", d.kicker);
      setText("mob-title", d.title);
      setText("mob-visual-caption", d.caption);
      setText("mob-visual-code", d.code);
      var mobSvg = doc.getElementById("mob-visual-svg");
      if (mobSvg) mobSvg.innerHTML = d.svg;
      setText("mob-rating-text", d.rating);
      setText("mob-s1-t", d.s1[0]);
      setText("mob-s1-s", d.s1[1]);
      setText("mob-s2-t", d.s2[0]);
      setText("mob-s2-s", d.s2[1]);
      setText("mob-hours", d.hours);
      setText("mob-reply", d.reply);
      setText("mob-cta", d.mobCta);

      setText("ai-google-url", d.ai.url);
      setText("ai-google-title", d.ai.title);
      setText("ai-google-desc", d.ai.desc);
      setText("ai-google-tag1", d.ai.tags[0]);
      setText("ai-google-tag2", d.ai.tags[1]);
      setText("ai-google-tag3", d.ai.tags[2]);
      setText("ai-prompt", d.ai.prompt);
      var aiAns = doc.getElementById("ai-answer");
      if (aiAns) aiAns.innerHTML = d.ai.answer;
      setText("ai-source-domain", d.domain);

      ["desk-canvas", "mob-canvas"].forEach(function (id) {
        var el = doc.getElementById(id);
        if (!el) return;
        el.classList.remove("fade-swap");
        void el.offsetWidth;
        el.classList.add("fade-swap");
      });
      if (telemetryEl) {
        telemetryEl.classList.remove("telemetry-flash");
        void telemetryEl.offsetWidth;
        telemetryEl.classList.add("telemetry-flash");
      }
    }

    if (industryBtns.length) {
      industryBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          industryBtns.forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          renderIndustry(btn.getAttribute("data-industry"));
        });
      });
    }

    if (modeSiteBtn && modeAiBtn && sitePanel && aiPanel) {
      modeSiteBtn.addEventListener("click", function () {
        modeSiteBtn.classList.add("is-active");
        modeAiBtn.classList.remove("is-active");
        sitePanel.classList.remove("is-hidden");
        aiPanel.classList.add("is-hidden");
      });
      modeAiBtn.addEventListener("click", function () {
        modeAiBtn.classList.add("is-active");
        modeSiteBtn.classList.remove("is-active");
        aiPanel.classList.remove("is-hidden");
        sitePanel.classList.add("is-hidden");
      });
    }

    /* ----------------------------------------------------------------------
       4. Visual Speed Race Replay
       ---------------------------------------------------------------------- */
    var replayBtn = doc.getElementById("btn-replay-race");
    var raceTimer = null;
    if (replayBtn) {
      var fastBar = doc.getElementById("race-fast-bar");
      var slowBar = doc.getElementById("race-slow-bar");
      var fastLbl = doc.getElementById("race-fast-label");
      var slowLbl = doc.getElementById("race-slow-label");
      var fastSkel = doc.getElementById("race-fast-skel");
      var slowSkel = doc.getElementById("race-slow-skel");
      var slowPhase = doc.getElementById("race-slow-phase");
      var slowChromeStatus = doc.getElementById("race-slow-chrome-status");

      replayBtn.addEventListener("click", function () {
        if (raceTimer) clearInterval(raceTimer);
        var start = Date.now();
        var fastDone = false;
        fastBar.style.width = "0%";
        slowBar.style.width = "0%";
        fastLbl.textContent = "Lädt…";
        slowLbl.textContent = "0.00 s · Lädt…";
        slowChromeStatus.textContent = "Lädt…";
        fastSkel.classList.remove("is-hidden");
        slowSkel.classList.remove("is-hidden");
        slowPhase.textContent = "Lade Schriftarten…";

        raceTimer = setInterval(function () {
          var elapsed = (Date.now() - start) / 1000;
          if (!fastDone) {
            var fp = Math.min(100, (elapsed / 0.14) * 100);
            fastBar.style.width = fp + "%";
            if (elapsed >= 0.14) {
              fastDone = true;
              fastBar.style.width = "100%";
              fastLbl.textContent = "0.08 s · Sofort sichtbar";
              fastSkel.classList.add("is-hidden");
            }
          }
          var sp = Math.min(100, (elapsed / 3.8) * 100);
          slowBar.style.width = sp + "%";
          slowLbl.textContent = Math.min(3.8, elapsed).toFixed(2) + " s · Wartet auf Skripte";
          if (elapsed < 1.2) slowPhase.textContent = "Lade Schriftarten…";
          else if (elapsed < 2.5) slowPhase.textContent = "Lade 14 Erweiterungen…";
          else if (elapsed < 3.8) slowPhase.textContent = "Lade grosse Bilder…";

          if (elapsed >= 3.8) {
            clearInterval(raceTimer);
            raceTimer = null;
            slowBar.style.width = "100%";
            slowLbl.textContent = "3.80 s · Erst jetzt bereit";
            slowChromeStatus.textContent = "3.80 s";
            slowSkel.classList.add("is-hidden");
          }
        }, 40);
      });
    }

    /* ----------------------------------------------------------------------
       5. Studio Interactive Preview
       ---------------------------------------------------------------------- */
    var actEdit = doc.getElementById("studio-act-edit");
    if (actEdit) {
      var vpDesk = doc.getElementById("studio-vp-desk");
      var vpMob = doc.getElementById("studio-vp-mob");
      var previewShell = doc.getElementById("studio-preview-shell");
      var actBanner = doc.getElementById("studio-act-banner");
      var actAi = doc.getElementById("studio-act-ai");
      var bannerBar = doc.getElementById("studio-seasonal-bar");
      var bannerState = doc.getElementById("studio-banner-state");
      var editableH1 = doc.getElementById("studio-editable-h1");
      var editableSub = doc.getElementById("studio-editable-sub");
      var toastEl = doc.getElementById("studio-toast");
      var publishBtn = doc.getElementById("studio-publish-btn");
      var syncStatus = doc.getElementById("studio-sync-status");

      var AI_VARIANTS = [
        {
          h1: "Gezielte Physiotherapie ohne lange Wartezeiten – persönlich betreut in Zug.",
          sub: "Moderne Behandlung, Sportrehabilitation und medizinische Trainingstherapie mit rascher Terminvergabe am selben Tag."
        },
        {
          h1: "Zurück in die Bewegung: Ihre Physiotherapie im Herzen von Zug.",
          sub: "Krankenkassenanerkannt, Randzeiten bis 19:00 Uhr und individuelle Einzeltherapie durch erfahrene Fachpersonen."
        },
        {
          h1: "Praxis am Park Zug – Schmerzfrei bewegen im Alltag und Sport.",
          sub: "Von gezielter Physiotherapie bis zum medizinischen Aufbau-Training stehen Sie bei uns im Mittelpunkt."
        }
      ];
      var aiIndex = 0;

      function setStudioActiveBtn(activeEl) {
        [actEdit, actBanner, actAi].forEach(function (el) {
          if (el) el.classList.remove("is-active");
        });
        if (activeEl) activeEl.classList.add("is-active");
      }

      if (vpDesk && vpMob && previewShell) {
        vpDesk.addEventListener("click", function () {
          previewShell.classList.remove("is-mobile");
          vpDesk.classList.add("is-active");
          vpMob.classList.remove("is-active");
        });
        vpMob.addEventListener("click", function () {
          previewShell.classList.add("is-mobile");
          vpMob.classList.add("is-active");
          vpDesk.classList.remove("is-active");
        });
      }

      actEdit.addEventListener("click", function () {
        setStudioActiveBtn(actEdit);
        if (editableH1) editableH1.focus();
        if (toastEl) toastEl.textContent = "Textfeld aktiviert – tippen Sie direkt unten in der Vorschau Ihren eigenen Text ein.";
      });

      if (actBanner && bannerBar && bannerState) {
        actBanner.addEventListener("click", function () {
          setStudioActiveBtn(actBanner);
          var isHidden = bannerBar.classList.contains("is-hidden");
          bannerBar.classList.toggle("is-hidden", !isHidden);
          bannerState.textContent = isHidden ? "EIN" : "AUS";
          if (syncStatus) syncStatus.textContent = "Entwurf geändert";
          if (toastEl) {
            toastEl.textContent = isHidden
              ? "Saison-Hinweis eingeblendet. Klicken Sie rechts oben auf «Änderungen live schalten»."
              : "Saison-Hinweis wieder ausgeblendet.";
          }
        });
      }

      if (actAi && editableH1 && editableSub) {
        actAi.addEventListener("click", function () {
          setStudioActiveBtn(actAi);
          aiIndex = (aiIndex + 1) % AI_VARIANTS.length;
          editableH1.textContent = AI_VARIANTS[aiIndex].h1;
          editableSub.textContent = AI_VARIANTS[aiIndex].sub;
          if (syncStatus) syncStatus.textContent = "Entwurf geändert";
          if (toastEl) {
            toastEl.textContent = "KI-Vorschlag übernommen (" + (aiIndex + 1) + " von " + AI_VARIANTS.length + "). Sie können ihn direkt weiter anpassen.";
          }
        });
      }

      if (editableH1 && syncStatus) {
        editableH1.addEventListener("input", function () {
          syncStatus.textContent = "Entwurf geändert";
        });
      }

      if (publishBtn) {
        publishBtn.addEventListener("click", function () {
          if (syncStatus) syncStatus.textContent = "Live synchronisiert";
          if (toastEl) toastEl.textContent = "In 0.4 Sekunden live aktualisiert – ohne Wartezeit und ohne Wartungskosten.";
        });
      }
    }

    /* ----------------------------------------------------------------------
       6. Mobile Pricing Switch + Carousel & Module Accordions
       ---------------------------------------------------------------------- */
    var pricingGrid = doc.querySelector(".fs-pricing-grid");
    var pricingMobBtns = doc.querySelectorAll("[data-price-index]");
    if (pricingGrid && pricingMobBtns.length) {
      pricingMobBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var idx = parseInt(btn.getAttribute("data-price-index") || "0", 10);
          pricingMobBtns.forEach(function (b) { b.classList.remove("is-active"); });
          btn.classList.add("is-active");
          var cards = pricingGrid.querySelectorAll(".fs-price-card");
          cards.forEach(function (c, i) {
            c.classList.toggle("is-mob-active", i === idx);
          });
        });
      });
    }

    var desktopMql = window.matchMedia("(min-width: 768px)");
    var wasDesktop = desktopMql.matches;
    function syncResponsiveUI(isInit) {
      var isDesktop = desktopMql.matches;
      if (isDesktop && state.drawerOpen) {
        closeDrawer(false);
      }
      var mods = doc.querySelectorAll(".fs-module-acc");
      if (mods.length) {
        if (isDesktop) {
          mods.forEach(function (d) { d.setAttribute("open", ""); });
        } else if (isInit || wasDesktop) {
          mods.forEach(function (d) { d.removeAttribute("open"); });
        }
      }
      wasDesktop = isDesktop;
    }
    syncResponsiveUI(true);
    if (desktopMql.addEventListener) {
      desktopMql.addEventListener("change", function () { syncResponsiveUI(false); });
    } else if (desktopMql.addListener) {
      desktopMql.addListener(function () { syncResponsiveUI(false); });
    }

    /* ----------------------------------------------------------------------
       7. Sticky Thumb Bar Visibility
       ---------------------------------------------------------------------- */
    var thumbBar = doc.getElementById("mobile-thumb-bar");
    var heroEl = doc.querySelector(".fs-hero");
    if (thumbBar) {
      function updateThumbVisibility() {
        if (!heroEl) {
          thumbBar.classList.remove("is-dormant");
          return;
        }
        var rect = heroEl.getBoundingClientRect();
        var show = rect.bottom < 120 || window.scrollY > 240;
        thumbBar.classList.toggle("is-dormant", !show);
      }
      updateThumbVisibility();
      window.addEventListener("scroll", updateThumbVisibility, { passive: true });
    }

    /* ----------------------------------------------------------------------
       8. Shared Validation & POST /api/contact Engine (Modal + Inline Form)
       ---------------------------------------------------------------------- */
    function readHoneypot() {
      var hp = doc.getElementById("wp-hp-trap");
      return hp ? String(hp.value || "") : "";
    }

    function validateName(val, required) {
      var v = (val || "").trim();
      if (!v) return required ? "Bitte geben Sie Ihren Vor- und Nachnamen ein." : "";
      var letters = (v.match(/[a-zA-ZäöüÄÖÜéèêàâ]/g) || []).length;
      if (letters < 2) return "Bitte geben Sie mindestens 2 Buchstaben als Namen ein.";
      if (/(http|www\.)/i.test(v)) return "Bitte geben Sie im Namensfeld Ihren Namen statt einer Internetadresse ein.";
      if (/[a-z][A-Z]{2,}[a-z]/.test(v)) {
        return "Bitte trennen Sie Vorname und Nachname oder nutzen Sie das separate Firmenfeld.";
      }
      return "";
    }

    function validateEmail(val, required) {
      var v = (val || "").trim();
      if (!v) return required ? "Bitte geben Sie eine E-Mail-Adresse ein." : "";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v)) return "Bitte prüfen Sie die E-Mail-Adresse (z. B. name@firma.ch).";
      return "";
    }

    function validatePhone(val) {
      var v = (val || "").trim();
      if (!v) return "";
      if (/[a-zA-Z]/.test(v)) {
        return "Bitte geben Sie im Telefonfeld nur Ziffern und Vorwahlzeichen (ohne Buchstaben) ein.";
      }
      if (!/^[0-9+\s().\/-]{5,30}$/.test(v)) {
        return "Bitte prüfen Sie Ihre Telefonnummer (z. B. +41 44 123 45 67).";
      }
      return "";
    }

    function setFieldErr(inputEl, errEl, msg) {
      if (inputEl) inputEl.classList.toggle("has-error", Boolean(msg));
      if (errEl) {
        errEl.textContent = msg || "";
        errEl.classList.toggle("is-hidden", !msg);
      }
    }

    function setGlobalFeedback(boxEl, msg, kind) {
      if (!boxEl) return;
      if (!msg) {
        boxEl.textContent = "";
        boxEl.className = "fs-form-feedback is-hidden";
        return;
      }
      boxEl.textContent = msg;
      boxEl.className = "fs-form-feedback " + (kind === "success" ? "is-success" : "is-error");
    }

    async function postContact(payload, formState, btnEl, origLabel, feedbackEl, onSuccess) {
      if (formState.isSubmitting) return;
      formState.isSubmitting = true;
      if (btnEl) {
        btnEl.disabled = true;
        btnEl.setAttribute("aria-busy", "true");
        btnEl.textContent = "Wird gesendet…";
      }
      setGlobalFeedback(feedbackEl, "", "");

      var ctrl = new AbortController();
      var timeoutId = setTimeout(function () {
        ctrl.abort();
      }, 15000);

      try {
        var resp = await fetch("/api/contact", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
          signal: ctrl.signal
        });
        var data = await resp.json().catch(function () { return null; });
        if (!resp.ok || (data && data.ok === false)) {
          var serverMsg = (data && (data.message || data.error))
            ? String(data.message || data.error)
            : "Der Versand konnte nicht abgeschlossen werden (Status " + resp.status + ").";
          setGlobalFeedback(feedbackEl, serverMsg + " Ihre Eingaben bleiben erhalten – bitte prüfen oder erneut senden.", "error");
          return;
        }
        if (typeof onSuccess === "function") onSuccess(data || {});
      } catch (err) {
        var msg = err && err.name === "AbortError"
          ? "Zeitüberschreitung beim Senden (15 Sek.). Ihre Angaben bleiben gespeichert – bitte versuchen Sie es erneut."
          : "Verbindungsfehler beim Senden. Ihre Angaben bleiben gespeichert – bitte versuchen Sie es erneut.";
        setGlobalFeedback(feedbackEl, msg, "error");
      } finally {
        clearTimeout(timeoutId);
        formState.isSubmitting = false;
        if (btnEl && btnEl.isConnected) {
          btnEl.disabled = false;
          btnEl.removeAttribute("aria-busy");
          btnEl.textContent = origLabel;
        }
      }
    }

    /* ----------------------------------------------------------------------
       9. 3-Step Preview Assistant Modal (Non-Linear 5-Path Safe)
       ---------------------------------------------------------------------- */
    var modal = doc.getElementById("preview-modal");
    var openBtns = doc.querySelectorAll("[data-open-preview]");
    if (modal) {
      var closeBtn = doc.getElementById("modal-close");
      var cancelBtn = doc.getElementById("modal-cancel");
      var doneCloseBtn = doc.getElementById("wiz-done-close");
      var wizResetBtn = doc.getElementById("wiz-reset");
      var previewForm = doc.getElementById("preview-form");
      var wizFeedback = doc.getElementById("wiz-feedback");

      var progArea = doc.getElementById("wiz-progress-area");
      var stepLbl = doc.getElementById("wiz-step-lbl");
      var stepPct = doc.getElementById("wiz-step-pct");
      var stepFill = doc.getElementById("wiz-progress-fill");

      var s1 = doc.getElementById("wiz-step-1");
      var s2 = doc.getElementById("wiz-step-2");
      var s3 = doc.getElementById("wiz-step-3");
      var doneBox = doc.getElementById("wiz-done");
      var summaryEl = doc.getElementById("wiz-summary");
      var doneTextEl = doc.getElementById("wiz-done-text");

      var goalBtns = doc.querySelectorAll("[data-wiz-goal]");
      var extraBtns = doc.querySelectorAll("[data-wiz-extra]");
      var planBtns = doc.querySelectorAll("[data-wiz-plan]");

      var wizNameEl = doc.getElementById("wiz-name");
      var wizCompanyEl = doc.getElementById("wiz-company");
      var wizEmailEl = doc.getElementById("wiz-email");
      var wizPhoneEl = doc.getElementById("wiz-phone");
      var wizUrlEl = doc.getElementById("wiz-url");
      var wizMsgEl = doc.getElementById("wiz-message");
      var wizNameErr = doc.getElementById("wiz-name-err");
      var wizEmailErr = doc.getElementById("wiz-email-err");
      var wizPhoneErr = doc.getElementById("wiz-phone-err");
      var wizSubmitBtn = doc.getElementById("wiz-submit");

      var wizFormState = { isSubmitting: false };
      var wizState = {
        goal: "Bestehende Website modernisieren",
        plan: "Noch offen",
        extras: []
      };

      function buildInterestString() {
        var parts = ["Ziel: " + wizState.goal, "Paket: " + wizState.plan];
        if (wizState.extras.length) parts.push("Module: " + wizState.extras.join(", "));
        var urlVal = wizUrlEl ? wizUrlEl.value.trim() : "";
        if (urlVal) parts.push("Domain: " + urlVal);
        return parts.join(" | ");
      }

      function syncChoiceClasses() {
        goalBtns.forEach(function (b) {
          b.classList.toggle("is-selected", b.getAttribute("data-wiz-goal") === wizState.goal);
        });
        planBtns.forEach(function (b) {
          b.classList.toggle("is-selected", b.getAttribute("data-wiz-plan") === wizState.plan);
        });
        extraBtns.forEach(function (b) {
          var val = b.getAttribute("data-wiz-extra");
          b.classList.toggle("is-selected", wizState.extras.indexOf(val) !== -1);
        });
      }

      function showWizStep(num) {
        if (progArea) progArea.classList.remove("is-hidden");
        if (previewForm) previewForm.classList.remove("is-hidden");
        if (doneBox) doneBox.classList.add("is-hidden");
        if (s1) s1.classList.toggle("is-hidden", num !== 1);
        if (s2) s2.classList.toggle("is-hidden", num !== 2);
        if (s3) s3.classList.toggle("is-hidden", num !== 3);

        var meta = {
          1: ["Schritt 1 von 3 · Ausgangslage", "33 %", "33%"],
          2: ["Schritt 2 von 3 · Module & Paket", "66 %", "66%"],
          3: ["Schritt 3 von 3 · Kontaktdaten", "100 %", "100%"]
        }[num];
        if (meta && stepLbl && stepPct && stepFill) {
          stepLbl.textContent = meta[0];
          stepPct.textContent = meta[1];
          stepFill.style.width = meta[2];
        }
        if (num === 3 && summaryEl) {
          summaryEl.textContent = buildInterestString();
        }
      }

      function resetWizard(keepStep1) {
        wizState.goal = "Bestehende Website modernisieren";
        wizState.plan = "Noch offen";
        wizState.extras = [];
        syncChoiceClasses();
        [wizNameEl, wizCompanyEl, wizEmailEl, wizPhoneEl, wizUrlEl, wizMsgEl].forEach(function (el) {
          if (el) el.value = "";
        });
        setFieldErr(wizNameEl, wizNameErr, "");
        setFieldErr(wizEmailEl, wizEmailErr, "");
        setFieldErr(wizPhoneEl, wizPhoneErr, "");
        setGlobalFeedback(wizFeedback, "", "");
        if (keepStep1 !== false) showWizStep(1);
      }

      function openModal(triggerEl) {
        var fromInsideDrawer = triggerEl && drawer && drawer.contains(triggerEl);
        if (state.drawerOpen) closeDrawer(false);
        state.lastModalTrigger = fromInsideDrawer ? burgerBtn : (triggerEl || doc.activeElement);

        if (triggerEl) {
          var preGoal = triggerEl.getAttribute("data-preview-goal");
          var prePlan = triggerEl.getAttribute("data-preview-plan");
          if (preGoal) wizState.goal = preGoal;
          if (prePlan) wizState.plan = prePlan;
          syncChoiceClasses();
        }

        if (doneBox && !doneBox.classList.contains("is-hidden")) {
          resetWizard(true);
        } else {
          showWizStep(1);
        }

        state.modalOpen = true;
        modal.classList.remove("is-hidden");
        modal.setAttribute("aria-hidden", "false");
        syncBodyScrollLock();
        var items = getFocusable(modal);
        if (items.length) items[0].focus();
      }

      function closeModal(restoreFocus) {
        if (!state.modalOpen) return;
        state.modalOpen = false;
        modal.classList.add("is-hidden");
        modal.setAttribute("aria-hidden", "true");
        syncBodyScrollLock();
        if (restoreFocus && state.lastModalTrigger && state.lastModalTrigger.isConnected) {
          state.lastModalTrigger.focus();
        }
      }

      goalBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          wizState.goal = btn.getAttribute("data-wiz-goal") || "Bestehende Website modernisieren";
          syncChoiceClasses();
        });
      });

      extraBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          var val = btn.getAttribute("data-wiz-extra");
          var idx = wizState.extras.indexOf(val);
          if (idx === -1) wizState.extras.push(val);
          else wizState.extras.splice(idx, 1);
          syncChoiceClasses();
        });
      });

      planBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          wizState.plan = btn.getAttribute("data-wiz-plan") || "Noch offen";
          syncChoiceClasses();
        });
      });

      var next1 = doc.getElementById("wiz-next-1");
      var back2 = doc.getElementById("wiz-back-2");
      var next2 = doc.getElementById("wiz-next-2");
      var back3 = doc.getElementById("wiz-back-3");
      if (next1) next1.addEventListener("click", function () { showWizStep(2); });
      if (back2) back2.addEventListener("click", function () { showWizStep(1); });
      if (next2) next2.addEventListener("click", function () { showWizStep(3); });
      if (back3) back3.addEventListener("click", function () { showWizStep(2); });

      openBtns.forEach(function (btn) {
        btn.addEventListener("click", function () { openModal(btn); });
      });
      if (closeBtn) closeBtn.addEventListener("click", function () { closeModal(true); });
      if (cancelBtn) cancelBtn.addEventListener("click", function () { closeModal(true); });
      if (doneCloseBtn) doneCloseBtn.addEventListener("click", function () { closeModal(true); });
      if (wizResetBtn) wizResetBtn.addEventListener("click", function () { resetWizard(true); });

      modal.addEventListener("click", function (e) {
        if (e.target === modal) closeModal(true);
      });

      modal.addEventListener("keydown", function (e) {
        if (e.key !== "Tab" || !state.modalOpen) return;
        var items = getFocusable(modal);
        if (!items.length) return;
        var first = items[0];
        var last = items[items.length - 1];
        if (e.shiftKey && doc.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && doc.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      });

      if (wizNameEl) {
        wizNameEl.addEventListener("input", function () {
          setFieldErr(wizNameEl, wizNameErr, validateName(wizNameEl.value, false));
        });
      }
      if (wizEmailEl) {
        wizEmailEl.addEventListener("input", function () {
          var v = wizEmailEl.value.trim();
          setFieldErr(wizEmailEl, wizEmailErr, v ? validateEmail(v, false) : "");
        });
      }
      if (wizPhoneEl) {
        wizPhoneEl.addEventListener("input", function () {
          setFieldErr(wizPhoneEl, wizPhoneErr, validatePhone(wizPhoneEl.value));
        });
      }

      if (previewForm) {
        var origWizLabel = wizSubmitBtn ? wizSubmitBtn.textContent : "Unverbindliche Vorschau anfragen";
        previewForm.addEventListener("submit", function (e) {
          e.preventDefault();
          if (wizFormState.isSubmitting) return;

          var nameVal = wizNameEl ? wizNameEl.value.trim() : "";
          var compVal = wizCompanyEl ? wizCompanyEl.value.trim() : "";
          var mailVal = wizEmailEl ? wizEmailEl.value.trim() : "";
          var phoneVal = wizPhoneEl ? wizPhoneEl.value.trim() : "";
          var webVal = wizUrlEl ? wizUrlEl.value.trim() : "";
          var msgVal = wizMsgEl ? wizMsgEl.value.trim() : "";

          var errN = validateName(nameVal, true);
          var errE = validateEmail(mailVal, true);
          var errP = validatePhone(phoneVal);
          setFieldErr(wizNameEl, wizNameErr, errN);
          setFieldErr(wizEmailEl, wizEmailErr, errE);
          setFieldErr(wizPhoneEl, wizPhoneErr, errP);

          if (errN || errE || errP) {
            setGlobalFeedback(wizFeedback, "Bitte prüfen Sie die markierten Felder vor dem Absenden.", "error");
            return;
          }

          var payload = {
            name: nameVal,
            company: compVal,
            email: mailVal,
            phone: phoneVal,
            interest: buildInterestString(),
            message: msgVal,
            web: webVal,
            source: "fastsite.ch",
            _hp: readHoneypot()
          };

          postContact(payload, wizFormState, wizSubmitBtn, origWizLabel, wizFeedback, function () {
            if (doneTextEl) {
              var info = [nameVal + (compVal ? " (" + compVal + ")" : ""), mailVal, buildInterestString()];
              doneTextEl.textContent = info.join(" · ");
            }
            if (progArea) progArea.classList.add("is-hidden");
            if (previewForm) previewForm.classList.add("is-hidden");
            if (doneBox) doneBox.classList.remove("is-hidden");
          });
        });
      }
    }

    doc.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (state.modalOpen && modal) {
        var btn = doc.getElementById("modal-close");
        if (btn) btn.click();
      } else if (state.drawerOpen) {
        closeDrawer(true);
      }
    });

    /* ----------------------------------------------------------------------
       10. Inline Contact Form on /kontakt
       ---------------------------------------------------------------------- */
    var contactForm = doc.getElementById("contact-form");
    if (contactForm) {
      var cNameEl = doc.getElementById("c-name");
      var cCompEl = doc.getElementById("c-company");
      var cMailEl = doc.getElementById("c-email");
      var cPhoneEl = doc.getElementById("c-phone");
      var cWebEl = doc.getElementById("c-web");
      var cIntEl = doc.getElementById("c-interest");
      var cMsgEl = doc.getElementById("c-message");
      var cNameErr = doc.getElementById("c-name-err");
      var cMailErr = doc.getElementById("c-email-err");
      var cPhoneErr = doc.getElementById("c-phone-err");
      var cFeedback = doc.getElementById("c-feedback");
      var cSubmitBtn = doc.getElementById("c-submit");
      var cDoneBox = doc.getElementById("contact-done");
      var cDoneText = doc.getElementById("contact-done-text");
      var cResetBtn = doc.getElementById("contact-reset");
      var contactState = { isSubmitting: false };
      var origContactLabel = cSubmitBtn ? cSubmitBtn.textContent : "Anfrage senden";

      if (cNameEl) {
        cNameEl.addEventListener("input", function () {
          setFieldErr(cNameEl, cNameErr, validateName(cNameEl.value, false));
        });
      }
      if (cMailEl) {
        cMailEl.addEventListener("input", function () {
          var v = cMailEl.value.trim();
          setFieldErr(cMailEl, cMailErr, v ? validateEmail(v, false) : "");
        });
      }
      if (cPhoneEl) {
        cPhoneEl.addEventListener("input", function () {
          setFieldErr(cPhoneEl, cPhoneErr, validatePhone(cPhoneEl.value));
        });
      }

      if (cResetBtn) {
        cResetBtn.addEventListener("click", function () {
          [cNameEl, cCompEl, cMailEl, cPhoneEl, cWebEl, cMsgEl].forEach(function (el) {
            if (el) el.value = "";
          });
          if (cIntEl) cIntEl.selectedIndex = 0;
          setFieldErr(cNameEl, cNameErr, "");
          setFieldErr(cMailEl, cMailErr, "");
          setFieldErr(cPhoneEl, cPhoneErr, "");
          setGlobalFeedback(cFeedback, "", "");
          if (cDoneBox) cDoneBox.classList.add("is-hidden");
          contactForm.classList.remove("is-hidden");
          if (cNameEl) cNameEl.focus();
        });
      }

      contactForm.addEventListener("submit", function (e) {
        e.preventDefault();
        if (contactState.isSubmitting) return;

        var nameVal = cNameEl ? cNameEl.value.trim() : "";
        var compVal = cCompEl ? cCompEl.value.trim() : "";
        var mailVal = cMailEl ? cMailEl.value.trim() : "";
        var phoneVal = cPhoneEl ? cPhoneEl.value.trim() : "";
        var webVal = cWebEl ? cWebEl.value.trim() : "";
        var intVal = cIntEl ? cIntEl.value.trim() : "Vorschau anfragen";
        var msgVal = cMsgEl ? cMsgEl.value.trim() : "";

        var errN = validateName(nameVal, true);
        var errE = validateEmail(mailVal, true);
        var errP = validatePhone(phoneVal);
        setFieldErr(cNameEl, cNameErr, errN);
        setFieldErr(cMailEl, cMailErr, errE);
        setFieldErr(cPhoneEl, cPhoneErr, errP);

        if (errN || errE || errP) {
          setGlobalFeedback(cFeedback, "Bitte prüfen Sie die markierten Felder vor dem Absenden.", "error");
          return;
        }

        var payload = {
          name: nameVal,
          company: compVal,
          email: mailVal,
          phone: phoneVal,
          interest: intVal,
          message: msgVal,
          web: webVal,
          source: "fastsite.ch",
          _hp: readHoneypot()
        };

        postContact(payload, contactState, cSubmitBtn, origContactLabel, cFeedback, function () {
          if (cDoneText) {
            cDoneText.textContent = nameVal + (compVal ? " (" + compVal + ")" : "") + " · " + mailVal + " · Thema: " + intVal;
          }
          contactForm.classList.add("is-hidden");
          if (cDoneBox) cDoneBox.classList.remove("is-hidden");
        });
      });
    }
  });
})();
/* ----------------------------------------------------------------------
   URL-Gated Live Logo Preview Switcher (?logo=ist|m1|m2|m3|m4|m5|test)
   ---------------------------------------------------------------------- */
(function () {
  "use strict";

  function initLogoPreview() {
    if (typeof window.URLSearchParams !== "function") return;
    var params = new window.URLSearchParams(window.location.search);
    var raw = (params.get("logo") || "").toLowerCase();
    var valid = { ist: "ist", m1: "m1", m2: "m2", m3: "m3", m4: "m4", m5: "m5", test: "m4" };
    if (!valid[raw]) return;

    var doc = document;
    var body = doc.body;
    if (!body) return;

    var currentMode = valid[raw];
    var A2_BLACK = "M 3.8 2 L 9.2 2 Q 11 2 12.08 3.44 L 21.92 16.56 Q 23 18 21.92 19.44 L 12.08 32.56 Q 11 34 9.2 34 L 3.8 34 Q 2 34 3.08 32.56 L 12.92 19.44 Q 14 18 12.92 16.56 L 3.08 3.44 Q 2 2 3.8 2 Z";
    var A2_RED = "M 17.8 2 L 22.2 2 Q 24 2 25.08 3.44 L 34.92 16.56 Q 36 18 34.92 19.44 L 25.08 32.56 Q 24 34 22.2 34 L 17.8 34 Q 16 34 17.08 32.56 L 26.92 19.44 Q 28 18 26.92 16.56 L 17.08 3.44 Q 16 2 17.8 2 Z";
    var A2_RED_SLIM = "M 17.3 2 L 20.7 2 Q 22.5 2 23.58 3.44 L 33.42 16.56 Q 34.5 18 33.42 19.44 L 23.58 32.56 Q 22.5 34 20.7 34 L 17.3 34 Q 15.5 34 16.58 32.56 L 26.42 19.44 Q 27.5 18 26.42 16.56 L 16.58 3.44 Q 15.5 2 17.3 2 Z";

    function buildSvgContent(mode, slot, isDarkBg) {
      if (mode === "ist") {
        return {
          vb: "0 0 32 32",
          html: '<path d="M4 6H13L19 16L13 26H4L10 16Z" fill="currentColor"></path>' +
                '<path d="M15.5 6H22L28 16L22 26H15.5L21.5 16Z" style="fill: var(--accent); transition: fill 160ms ease;"></path>'
        };
      }
      if (mode === "m1") {
        return {
          vb: "0 0 38 36",
          html: '<path d="' + A2_BLACK + '" fill="currentColor"></path>' +
                '<path class="fs-red-part" d="' + A2_RED + '" fill="var(--accent)"></path>'
        };
      }
      if (mode === "m2") {
        return {
          vb: "0 0 42 36",
          html: '<g transform="translate(4.2, 0) skewX(-7)">' +
                '<path d="' + A2_BLACK + '" fill="currentColor"></path>' +
                '<path class="fs-red-part" d="' + A2_RED_SLIM + '" fill="var(--accent)"></path>' +
                '</g>'
        };
      }
      if (mode === "m4") {
        var m4Id = "fs-m4-in-" + slot;
        var m4Stop = isDarkBg ? "#F8FAFC" : "#111318";
        var m4Border = isDarkBg ? "rgba(248,250,252,0.75)" : "#111318";
        return {
          vb: "0 0 40 40",
          html: '<defs><radialGradient id="' + m4Id + '" cx="50%" cy="50%" r="72%">' +
                '<stop offset="0%" stop-color="' + m4Stop + '" stop-opacity="0"/>' +
                '<stop offset="60%" stop-color="' + m4Stop + '" stop-opacity="0.03"/>' +
                '<stop offset="100%" stop-color="' + m4Stop + '" stop-opacity="0.18"/>' +
                '</radialGradient></defs>' +
                '<rect x="1.2" y="1.2" width="37.6" height="37.6" rx="8.5" fill="url(#' + m4Id + ')" stroke="' + m4Border + '" stroke-width="1.65"></rect>' +
                '<g transform="translate(7.4, 7.9) scale(0.67)">' +
                '<path d="' + A2_BLACK + '" fill="currentColor"></path>' +
                '<path class="fs-red-part" d="' + A2_RED + '" fill="var(--accent)"></path>' +
                '</g>'
        };
      }
      if (mode === "m5") {
        var m5FillId = "fs-m5-fill-" + slot;
        var m5StrokeId = "fs-m5-stroke-" + slot;
        var tone = isDarkBg ? "#F8FAFC" : "#111318";
        return {
          vb: "0 0 40 40",
          html: '<defs>' +
                '<linearGradient id="' + m5FillId + '" x1="0" y1="0" x2="1" y2="0">' +
                '<stop offset="0%" stop-color="' + tone + '" stop-opacity="0.18"/>' +
                '<stop offset="48%" stop-color="' + tone + '" stop-opacity="0.05"/>' +
                '<stop offset="100%" stop-color="' + tone + '" stop-opacity="0"/>' +
                '</linearGradient>' +
                '<linearGradient id="' + m5StrokeId + '" x1="0" y1="0" x2="1" y2="0">' +
                '<stop offset="0%" stop-color="' + tone + '" stop-opacity="0.95"/>' +
                '<stop offset="55%" stop-color="' + tone + '" stop-opacity="0.45"/>' +
                '<stop offset="100%" stop-color="' + tone + '" stop-opacity="0.08"/>' +
                '</linearGradient>' +
                '</defs>' +
                '<rect x="1.2" y="1.2" width="37.6" height="37.6" rx="8.5" fill="url(#' + m5FillId + ')" stroke="url(#' + m5StrokeId + ')" stroke-width="1.75"></rect>' +
                '<g transform="translate(7.4, 7.9) scale(0.67)">' +
                '<path d="' + A2_BLACK + '" fill="currentColor"></path>' +
                '<path class="fs-red-part" d="' + A2_RED + '" fill="var(--accent)"></path>' +
                '</g>'
        };
      }
      var gradId = "fs-m3-red-" + slot;
      var tileFill = isDarkBg ? "#181B24" : "#111318";
      var tileStroke = isDarkBg ? ' stroke="rgba(255,255,255,0.22)" stroke-width="1.2"' : "";
      return {
        vb: "0 0 40 40",
        html: '<defs><linearGradient id="' + gradId + '" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#E52525"/><stop offset="100%" stop-color="#B51616"/>' +
              '</linearGradient></defs>' +
              '<rect x="1" y="1" width="38" height="38" rx="8.5" fill="' + tileFill + '"' + tileStroke + '></rect>' +
              '<rect x="1.6" y="1.6" width="36.8" height="36.8" rx="7.9" fill="none" stroke="rgba(255,255,255,0.10)" stroke-width="0.9"></rect>' +
              '<g transform="translate(7.66, 8.12) scale(0.66)">' +
              '<path d="' + A2_BLACK + '" fill="#FFFFFF"></path>' +
              '<path class="fs-red-part" d="' + A2_RED + '" fill="url(#' + gradId + ')"></path>' +
              '</g>'
      };
    }

    function buildFaviconHref(mode) {
      var svg = "";
      if (mode === "ist") {
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32' shape-rendering='geometricPrecision'><path d='M4 6H13L19 16L13 26H4L10 16Z' fill='#111318'/><path d='M15.5 6H22L28 16L22 26H15.5L21.5 16Z' fill='#C81E1E'/></svg>";
      } else if (mode === "m1") {
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 38 36' shape-rendering='geometricPrecision'><path d='" + A2_BLACK + "' fill='#111318'/><path d='" + A2_RED + "' fill='#C81E1E'/></svg>";
      } else if (mode === "m2") {
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 42 36' shape-rendering='geometricPrecision'><g transform='translate(4.2, 0) skewX(-7)'><path d='" + A2_BLACK + "' fill='#111318'/><path d='" + A2_RED_SLIM + "' fill='#C81E1E'/></g></svg>";
      } else if (mode === "m4") {
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' shape-rendering='geometricPrecision'><defs><radialGradient id='fav-m4-in' cx='50%' cy='50%' r='72%'><stop offset='0%' stop-color='#111318' stop-opacity='0'/><stop offset='60%' stop-color='#111318' stop-opacity='0.04'/><stop offset='100%' stop-color='#111318' stop-opacity='0.22'/></radialGradient></defs><rect x='1.4' y='1.4' width='37.2' height='37.2' rx='8.5' fill='#FFFFFF'/><rect x='1.4' y='1.4' width='37.2' height='37.2' rx='8.5' fill='url(#fav-m4-in)' stroke='#111318' stroke-width='2.2'/><g transform='translate(7.2, 7.7) scale(0.68)'><path d='" + A2_BLACK + "' fill='#111318'/><path d='" + A2_RED + "' fill='#C81E1E'/></g></svg>";
      } else if (mode === "m5") {
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' shape-rendering='geometricPrecision'><defs><linearGradient id='fav-m5-fill' x1='0' y1='0' x2='1' y2='0'><stop offset='0%' stop-color='#111318' stop-opacity='0.22'/><stop offset='50%' stop-color='#111318' stop-opacity='0.06'/><stop offset='100%' stop-color='#111318' stop-opacity='0'/></linearGradient><linearGradient id='fav-m5-stroke' x1='0' y1='0' x2='1' y2='0'><stop offset='0%' stop-color='#111318' stop-opacity='0.95'/><stop offset='55%' stop-color='#111318' stop-opacity='0.45'/><stop offset='100%' stop-color='#111318' stop-opacity='0.10'/></linearGradient></defs><rect x='1.4' y='1.4' width='37.2' height='37.2' rx='8.5' fill='#FFFFFF'/><rect x='1.4' y='1.4' width='37.2' height='37.2' rx='8.5' fill='url(#fav-m5-fill)' stroke='url(#fav-m5-stroke)' stroke-width='2.2'/><g transform='translate(7.2, 7.7) scale(0.68)'><path d='" + A2_BLACK + "' fill='#111318'/><path d='" + A2_RED + "' fill='#C81E1E'/></g></svg>";
      } else {
        svg = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' shape-rendering='geometricPrecision'><rect x='1' y='1' width='38' height='38' rx='8.5' fill='#111318'/><g transform='translate(5.76, 6.32) scale(0.76)'><path d='" + A2_BLACK + "' fill='#FFFFFF'/><path d='" + A2_RED + "' fill='#EF2B2B'/></g></svg>";
      }
      return "data:image/svg+xml," + encodeURIComponent(svg);
    }

    function alignSublines() {
      var wraps = doc.querySelectorAll(".fs-wordmark-wrap");
      Array.prototype.forEach.call(wraps, function (wrap) {
        var word = wrap.querySelector(".fs-wordmark");
        var sub = wrap.querySelector(".fs-wordmark-sub");
        if (!word || !sub) return;
        if (currentMode === "ist") {
          sub.style.letterSpacing = "";
          sub.style.marginRight = "";
          return;
        }
        sub.style.letterSpacing = "0px";
        sub.style.marginRight = "0px";
        var targetW = word.getBoundingClientRect().width;
        var naturalW = sub.getBoundingClientRect().width;
        if (targetW > 0 && naturalW > 0) {
          var gaps = Math.max(1, sub.textContent.trim().length - 1);
          var ls = (targetW - naturalW) / gaps;
          sub.style.letterSpacing = ls.toFixed(3) + "px";
          sub.style.marginRight = (-ls).toFixed(3) + "px";
        }
      });
    }

    var bar = doc.createElement("div");
    bar.id = "fs-logo-preview-bar";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Logo-Vorschau umschalten");

    var buttonsSpec = [
      { mode: "ist", label: "IST" },
      { mode: "m1", label: "M1 Pure" },
      { mode: "m3", label: "M3 Dunkel" },
      { mode: "m4", label: "M4 Rahmen" },
      { mode: "m5", label: "M5 Verlauf" }
    ];

    buttonsSpec.forEach(function (item) {
      var btn = doc.createElement("button");
      btn.type = "button";
      btn.className = "fs-lp-btn";
      btn.setAttribute("data-logo-choice", item.mode);
      btn.textContent = item.label;
      btn.addEventListener("click", function () {
        applyMode(item.mode, true);
      });
      bar.appendChild(btn);
    });

    var studioEl = doc.querySelector(".fs-studio-frame") || doc.getElementById("studio");
    if (studioEl) {
      var sep = doc.createElement("span");
      sep.className = "fs-lp-sep";
      sep.setAttribute("aria-hidden", "true");
      bar.appendChild(sep);

      var jumpBtn = doc.createElement("button");
      jumpBtn.type = "button";
      jumpBtn.className = "fs-lp-btn";
      jumpBtn.textContent = "Studio";
      var atStudio = false;
      jumpBtn.addEventListener("click", function () {
        if (!atStudio) {
          studioEl.scrollIntoView({ behavior: "smooth", block: "center" });
          atStudio = true;
          jumpBtn.textContent = "Oben";
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" });
          atStudio = false;
          jumpBtn.textContent = "Studio";
        }
      });
      bar.appendChild(jumpBtn);
    }

    var closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "fs-lp-btn";
    closeBtn.setAttribute("aria-label", "Vorschaubalken schliessen");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", function () {
      bar.style.display = "none";
    });
    bar.appendChild(closeBtn);

    body.appendChild(bar);

    function applyMode(mode, updateUrl) {
      currentMode = mode;
      body.setAttribute("data-logo-preview", mode);

      var headerSvg = doc.querySelector(".fs-header .fs-logo-svg");
      var drawerSvg = doc.querySelector("#mobile-drawer .fs-logo-svg");
      var studioSvg = doc.querySelector(".fs-studio-brand-row svg");
      var footerSvg = doc.querySelector(".fs-footer-brand svg");

      if (headerSvg) {
        var hd = buildSvgContent(mode, "header", false);
        headerSvg.setAttribute("viewBox", hd.vb);
        headerSvg.removeAttribute("width");
        headerSvg.removeAttribute("height");
        headerSvg.innerHTML = hd.html;
      }
      if (drawerSvg) {
        var dd = buildSvgContent(mode, "drawer", false);
        drawerSvg.setAttribute("viewBox", dd.vb);
        drawerSvg.removeAttribute("width");
        drawerSvg.removeAttribute("height");
        drawerSvg.innerHTML = dd.html;
      }
      if (studioSvg) {
        var sd = buildSvgContent(mode, "studio", true);
        var sw = { ist: "20", m1: "21", m2: "23", m3: "22", m4: "22", m5: "22" };
        var sh = { ist: "20", m1: "20", m2: "20", m3: "22", m4: "22", m5: "22" };
        studioSvg.setAttribute("viewBox", sd.vb);
        studioSvg.setAttribute("width", sw[mode]);
        studioSvg.setAttribute("height", sh[mode]);
        studioSvg.innerHTML = sd.html;
      }
      if (footerSvg) {
        var fd = buildSvgContent(mode, "footer", false);
        var fw = { ist: "24", m1: "25", m2: "28", m3: "26", m4: "26", m5: "26" };
        var fh = { ist: "24", m1: "24", m2: "24", m3: "26", m4: "26", m5: "26" };
        footerSvg.setAttribute("viewBox", fd.vb);
        footerSvg.setAttribute("width", fw[mode]);
        footerSvg.setAttribute("height", fh[mode]);
        footerSvg.innerHTML = fd.html;
      }

      var iconLink = doc.querySelector('link[rel="icon"]');
      if (iconLink) {
        iconLink.setAttribute("href", buildFaviconHref(mode));
      }

      var choiceBtns = bar.querySelectorAll(".fs-lp-btn[data-logo-choice]");
      Array.prototype.forEach.call(choiceBtns, function (b) {
        b.classList.toggle("is-active", b.getAttribute("data-logo-choice") === mode);
      });

      if (updateUrl && window.history && typeof window.history.replaceState === "function") {
        try {
          var nextUrl = new window.URL(window.location.href);
          nextUrl.searchParams.set("logo", mode);
          window.history.replaceState(null, "", nextUrl.pathname + nextUrl.search + nextUrl.hash);
        } catch (e) {}
      }

      window.requestAnimationFrame(alignSublines);
    }

    doc.addEventListener("click", function (e) {
      var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      var rawHref = link.getAttribute("href") || "";
      if (!rawHref || rawHref.charAt(0) === "#") return;
      try {
        var parsed = new window.URL(link.href, window.location.href);
        if (parsed.origin === window.location.origin) {
          parsed.searchParams.set("logo", currentMode);
          link.href = parsed.pathname + parsed.search + parsed.hash;
        }
      } catch (err) {}
    });

    var burger = doc.getElementById("fs-burger");
    if (burger) {
      burger.addEventListener("click", function () {
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(alignSublines);
        });
      });
    }

    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(alignSublines);
    }
    window.addEventListener("resize", alignSublines);
    applyMode(currentMode, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initLogoPreview);
  } else {
    initLogoPreview();
  }
})();
