#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Deterministischer Dual-Showcase Generator fuer:
Praxis fuer Psychologie und Autogenes Training · Lisa Schoch (Zihlackerstrasse 4, 4153 Reinach BL)
Auftrag: job_praxis_20261216_121810 (Partnerin: Jenny Ettle / JE-MI)
Quell-URL: https://praxis-fuer-psychologie-und-autogenes-training.digitalone.site/

Erzeugt beide Versionen nach dem 3-Stufen «Source Visual DNA & Design-Sommelier»-Standard (#UI-16):
- Vollversion:  /home/brainuser/workspaces/mxs-embed/preview-praxis
                Live-URL: https://vorschau.magnet-xs.ch/praxis-vollversion/ (5 Seiten + Studio Cockpit + Light)
- Zeigeversion: /home/brainuser/workspaces/mxs-embed/preview-praxis-v2
                Live-URL: https://vorschau.magnet-xs.ch/praxis-v2/ (Startseite + 3-Schritte-Terminanfrage + #wpBlueprintModal)

Regel-Konformitaet:
- UI-LAYOUT-RULES.md (Canary: UI-LAYOUT-2026-V1, #UI-01, #UI-02, #UI-10, #UI-13, #UI-14, #UI-16, #UI-22, #UI-23, #UI-24, #UI-25)
- LANG-KODEX-CH.md (Canary: LANG-CH-2026-V1, 0 Eszett, 0 Satz-Geviertstriche, 0 nackte Ziffer 1, 100 % Schweizer Hochdeutsch)
"""

import json
import shutil
from pathlib import Path

BASE_DIR = Path("/home/brainuser/workspaces/mxs-embed")
V1_DIR = BASE_DIR / "preview-praxis"
V2_DIR = BASE_DIR / "preview-praxis-v2"
DNA_SRC = BASE_DIR / "visual-dna" / "praxis" / "source_visual_dna.json"

V1_DIR.mkdir(parents=True, exist_ok=True)
V2_DIR.mkdir(parents=True, exist_ok=True)

if DNA_SRC.exists():
    shutil.copy2(DNA_SRC, V1_DIR / "source_visual_dna.json")
    shutil.copy2(DNA_SRC, V2_DIR / "source_visual_dna.json")

BEFORE_INVENTORY = {
    "source_url": "https://praxis-fuer-psychologie-und-autogenes-training.digitalone.site/",
    "crawled_at": "2026-12-16",
    "company_name": "Praxis für Psychologie und Autogenes Training",
    "legal_entity": "Praxis für Psychologie und Autogenes Training · Lisa Schoch (Einzelpraxis)",
    "uid": "",
    "claim": "Ruhe finden, innere Kraft stärken und herausfordernde Lebensphasen sicher begleiten.",
    "subline": "Persönliche psychologische Beratung (SgPH) und EMR-zertifiziertes Autogenes Training für Erwachsene, Jugendliche und Kinder an der Zihlackerstrasse 4 in 4153 Reinach BL.",
    "address": {
        "street": "Zihlackerstrasse 4",
        "zip": "4153",
        "city": "Reinach BL",
        "canton": "BL",
        "country": "Schweiz",
    },
    "contact": {
        "email": "lisa.schoch@bluewin.ch",
        "phone_primary": "+41 79 773 44 12",
        "phone_display": "079 773 44 12",
        "hours": {
            "Montag": "08:00–19:00 Uhr",
            "Dienstag": "08:00–12:00 Uhr",
            "Mittwoch": "08:00–18:00 Uhr",
            "Donnerstag": "13:00–18:00 Uhr",
            "Freitag": "13:00–18:00 Uhr",
            "Samstag": "09:00–12:00 Uhr",
            "Sonntag": "Geschlossen",
        },
        "languages": ["Deutsch", "Französisch", "Italienisch", "Englisch", "Spanisch"],
        "tariff": "CHF 144.— pro Stunde (Rechnung oder Bar · Autogenes Training EMR-zertifiziert)",
    },
    "team": [
        {
            "name": "Lisa Schoch",
            "role": "Praxisleitung · Dipl. psychologische Beraterin SgPH & Dipl. Lehrerin für Autogenes Training",
            "phone": "079 773 44 12",
            "phone_href": "tel:+41797734412",
            "image": "images/praxis-aquarell-motiv.jpg",
            "qualification": "Dipl. psychologische Beraterin SgPH · Dipl. Lehrerin für Autogenes Training · EMR-zertifiziert (Krankenkassen-Zusatzversicherung)",
            "bio": "Lisa Schoch begleitet an der Zihlackerstrasse 4 in Reinach BL Erwachsene, Jugendliche, Kinder und Familien mit psychologischer Beratung sowie zertifiziertem Autogenem Training – auf Wunsch in fünf Sprachen (Deutsch, Französisch, Italienisch, Englisch und Spanisch).",
        }
    ],
}

(V1_DIR / "before.json").write_text(json.dumps(BEFORE_INVENTORY, indent=2, ensure_ascii=False), encoding="utf-8")
(V2_DIR / "before.json").write_text(json.dumps(BEFORE_INVENTORY, indent=2, ensure_ascii=False), encoding="utf-8")

for target_dir, slug_val, pub_slug, is_v2 in [
    (V1_DIR, "preview-praxis", "praxis-vollversion", False),
    (V2_DIR, "preview-praxis-v2", "praxis-v2", True),
]:
    (target_dir / "company.json").write_text(
        json.dumps(
            {
                "company_name": "Praxis für Psychologie und Autogenes Training"
                + (" (Zeigeversion)" if is_v2 else " · Lisa Schoch"),
                "slug": slug_val,
                "public_slug": pub_slug,
                "cockpit_token": "praxis2026",
                "city": "Reinach BL",
                "canton": "BL",
                "postal_code": "4153",
                "street_address": "Zihlackerstrasse 4",
                "phone": "+41 79 773 44 12",
                "email": "lisa.schoch@bluewin.ch",
                "uid": "",
                "source_url": "https://praxis-fuer-psychologie-und-autogenes-training.digitalone.site/",
                "partner_id": "jenny",
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

v1_config = {
    "company_name": "Praxis für Psychologie und Autogenes Training · Lisa Schoch · Reinach BL",
    "slug": "preview-praxis",
    "public_slug": "praxis-vollversion",
    "cockpit_token": "praxis2026",
    "template": "warm-humanist-editorial-v1",
    "partner_id": "jenny",
    "pages": ["index.html", "leistungen.html", "referenzen.html", "ueber-uns.html", "kontakt.html"],
}
(V1_DIR / "config.json").write_text(json.dumps(v1_config, indent=2, ensure_ascii=False), encoding="utf-8")
(V1_DIR / "site.json").write_text(
    json.dumps(
        {
            "slug": "preview-praxis",
            "public_slug": "praxis-vollversion",
            "token": "praxis2026",
            "name": "Praxis für Psychologie und Autogenes Training · Reinach BL (Vollversion)",
            "Updated": "2026-12-16",
            "PagesCount": 5,
            "ReferencesCount": 6,
            "TeamCount": 1,
        },
        indent=2,
        ensure_ascii=False,
    ),
    encoding="utf-8",
)

v2_config = dict(v1_config)
v2_config.update(
    {
        "company_name": "Praxis für Psychologie und Autogenes Training · Reinach BL (Zeigeversion)",
        "slug": "preview-praxis-v2",
        "public_slug": "praxis-v2",
        "cockpit_token": "praxis2026",
        "template": "warm-humanist-editorial-preview-v2",
        "pages": ["index.html", "kontakt.html"],
    }
)
(V2_DIR / "config.json").write_text(json.dumps(v2_config, indent=2, ensure_ascii=False), encoding="utf-8")
(V2_DIR / "site.json").write_text(
    json.dumps(
        {
            "slug": "preview-praxis-v2",
            "public_slug": "praxis-v2",
            "token": "praxis2026",
            "name": "Praxis für Psychologie und Autogenes Training · Reinach BL (Zeigeversion)",
            "Updated": "2026-12-16",
            "PagesCount": 2,
            "ReferencesCount": 6,
            "TeamCount": 1,
        },
        indent=2,
        ensure_ascii=False,
    ),
    encoding="utf-8",
)

# === LUCIDE VECTOR SVGS (0 UNICODE EMOJIS, #UI-01 & S-11) ===
SVG_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
SVG_ARROW = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>'
SVG_PHONE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
SVG_MAIL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
SVG_PIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
SVG_CLOCK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
SVG_HEART = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'
SVG_WIND = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2"/><path d="M9.6 4.6A2 2 0 1 1 11 8H2"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2"/></svg>'
SVG_USERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
SVG_SHIELD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>'
SVG_BOOK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'
SVG_GLOBE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>'
SVG_CALENDAR = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>'
SVG_COMPASS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
SVG_CHEVRON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>'
SVG_CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'

SHARED_CSS = """
    :root {
      /* === 1. Polaritaet & Schweizer Raster (#UI-02, #UI-16, Sensor S-27) === */
      --wp-expected-hero-polarity: "light";
      --wp-archetype: "warm_humanist_editorial";
      --container-max: 1100px;
      --radius-card: 8px;
      --radius-badge: 4px;

      /* === 2. Typografie (warm_humanist_editorial: Self-Hosted Lora + Plus Jakarta Sans) === */
      --font-display: 'Lora', Georgia, serif;
      --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;

      /* === 3. 60 % & 30 % Tinted Neutrals (impeccable / Refactoring UI, Hue=287.5deg) === */
      --bg-page: #FAF9FF;
      --bg-page-oklch: oklch(0.985 0.008 287.5);
      --bg-soft: #EFEFFB;
      --bg-soft-oklch: oklch(0.955 0.016 287.5);
      --bg-elevated: #FFFFFF;
      --border-subtle: #DAD9E4;
      --border-subtle-oklch: oklch(0.890 0.014 287.5);
      --border-strong: #C2C0D4;
      --text-main: #151421;
      --text-main-oklch: oklch(0.200 0.025 287.5);
      --text-body: #2A283B;
      --text-muted: #4C4C58;
      --text-muted-oklch: oklch(0.420 0.020 287.5);

      /* === 4. 10 % Primaer-CTA-Chef (Marken-Hauptfarbe) === */
      --primary: #6754BE;
      --primary-brand-raw: #463290;
      --primary-text: #463290;
      --primary-oklch: oklch(0.520 0.160 287.5);
      --primary-hover: #543FA7;
      --primary-border: #C9C3EC;

      /* === 5. OKLCH-Harmonisierte Sekundaer-Palette (Bunter-Kuchen-Zaehmung: L=0.95/C=0.035 & L=0.48/C=0.13) === */
      --accent-palette-1-soft: #FFE8E6;
      --accent-palette-1-strong: #993938;
      --accent-palette-2-soft: #FFE7F1;
      --accent-palette-2-strong: #923966;
      --accent-palette-3-soft: #FFE8E7;
      --accent-palette-3-strong: #993939;
      --accent-palette-4-soft: #FFEADC;
      --accent-palette-4-strong: #8F4800;

      --green-ok: #166534;
      --green-soft: #E6F4EA;
      --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
      --shadow-sm: 0 2px 10px rgba(21, 20, 33, 0.04);
      --shadow-md: 0 10px 26px rgba(21, 20, 33, 0.07);
      --shadow-lg: 0 16px 36px rgba(21, 20, 33, 0.10);
    }

    @media (prefers-reduced-motion: no-preference) {
      @view-transition {
        navigation: auto;
      }
    }

    *, *::before, *::after {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    ::selection {
      background-color: rgba(103, 84, 190, 0.18);
      color: #151421;
    }

    html {
      scroll-behavior: smooth;
      font-size: 16px;
      overflow-x: clip;
      interpolate-size: allow-keywords;
    }

    body {
      font-family: var(--font-sans);
      color: var(--text-main);
      background-color: var(--bg-page);
      line-height: 1.64;
      overflow-x: clip;
      -webkit-font-smoothing: antialiased;
      font-variant-numeric: tabular-nums;
      caret-color: var(--primary);
    }

    img {
      max-width: 100%;
      height: auto;
      display: block;
    }

    a {
      color: inherit;
      text-decoration: none;
      text-underline-offset: 3px;
      transition: color 0.2s var(--ease-out), background-color 0.2s var(--ease-out), border-color 0.2s var(--ease-out);
    }

    a:focus-visible,
    button:focus-visible,
    input:focus-visible,
    select:focus-visible,
    textarea:focus-visible,
    summary:focus-visible {
      outline: 2px solid var(--primary);
      outline-offset: 2px;
    }

    ul {
      list-style: none;
    }

    .container {
      width: 100%;
      max-width: var(--container-max);
      margin: 0 auto;
      padding: 0 24px;
    }

    /* Freistehende Marken-Kicker (#UI-01: Plus Jakarta Sans Bold, 0 JetBrains Mono, 0 //, 0 ::before) */
    .section-kicker {
      display: block;
      font-family: var(--font-sans);
      font-size: 0.76rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--primary-text);
      background: transparent !important;
      border: none !important;
      padding: 0 !important;
      box-shadow: none !important;
      margin-bottom: 10px;
    }

    h1, h2, h3, h4 {
      font-family: var(--font-display);
      color: var(--text-main);
      line-height: 1.22;
      letter-spacing: -0.01em;
      text-wrap: balance;
      font-weight: 600;
    }

    /* #UI-24: Freie h2-Breite gegen Witwen-Woerter, nur Fliesstext auf 64ch begrenzt */
    .section-head {
      width: 100%;
      margin-bottom: 38px;
    }
    .section-title {
      font-size: clamp(1.75rem, 2.9vw, 2.35rem);
      font-weight: 600;
      margin-bottom: 12px;
    }
    .section-desc {
      max-width: 64ch;
      font-size: 1.01rem;
      color: var(--text-body);
      line-height: 1.65;
      text-wrap: pretty;
    }

    section {
      padding: 74px 0;
      position: relative;
    }

    /* Top Info Bar (V1) */
    .top-bar {
      background-color: var(--bg-soft);
      color: var(--text-body);
      font-size: 0.79rem;
      padding: 8px 0;
      border-bottom: 1px solid var(--border-subtle);
    }
    .top-bar-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .top-bar-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .top-bar-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background-color: var(--bg-elevated);
      color: var(--primary-text);
      border: 1px solid var(--primary-border);
      font-family: var(--font-sans);
      font-size: 0.71rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      padding: 3px 9px;
      border-radius: var(--radius-badge);
    }
    .top-bar-links {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .top-bar-links a {
      color: var(--text-main);
      font-weight: 600;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      min-height: 32px;
      padding: 4px 6px;
    }
    .top-bar-links a:hover {
      color: var(--primary-text);
    }

    /* Sticky Main Header (#UI-02: 1-Zeilen-Navigations-Gesetz S-22) */
    .site-header {
      position: sticky;
      top: 0;
      z-index: 1000;
      background-color: rgba(250, 249, 255, 0.96);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-subtle);
      box-shadow: 0 2px 12px rgba(21, 20, 33, 0.04);
    }
    .header-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      min-height: 76px;
      padding: 8px 0;
    }
    .brand-link {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      flex-shrink: 0;
      min-height: 46px;
      padding: 3px 0;
    }
    .brand-logo-mark {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-card);
      object-fit: cover;
      flex-shrink: 0;
      border: 1px solid var(--primary-border);
    }
    .brand-text {
      display: flex;
      flex-direction: column;
    }
    .brand-name {
      font-family: var(--font-display);
      font-size: 0.96rem;
      font-weight: 600;
      color: var(--text-main);
      line-height: 1.18;
      white-space: nowrap;
    }
    .brand-sub {
      font-family: var(--font-sans);
      font-size: 0.69rem;
      font-weight: 700;
      color: var(--primary-text);
      text-transform: uppercase;
      letter-spacing: 0.04em;
      margin-top: 2px;
      white-space: nowrap;
    }

    .main-nav {
      display: flex;
      align-items: center;
      gap: 20px;
      flex-wrap: nowrap;
      white-space: nowrap;
    }
    .nav-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-sans);
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-body);
      padding: 6px 2px;
      min-height: 36px;
      border-radius: 0;
      border: none;
      border-bottom: 2px solid transparent;
      background: transparent;
      white-space: nowrap;
      cursor: pointer;
    }
    .nav-link:hover,
    .nav-link.active {
      color: var(--primary-text);
      background: transparent;
      border-bottom-color: var(--primary);
    }
    .nav-link-preview {
      color: var(--text-muted);
      background: transparent;
      border: none;
      border-bottom: 2px dashed rgba(103, 84, 190, 0.45);
      font-size: 0.86rem;
    }
    .nav-link-preview:hover {
      color: var(--primary-text);
      background: transparent;
      border-bottom-color: var(--primary);
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-shrink: 0;
    }

    /* Buttons (#UI-01: 8px radius, crisp WCAG AA contrast) */
    .btn-cta {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      font-family: var(--font-sans);
      font-size: 0.89rem;
      font-weight: 600;
      padding: 12px 18px;
      min-height: 44px;
      border-radius: var(--radius-card);
      border: 1px solid transparent;
      cursor: pointer;
      text-align: center;
      line-height: 1.25;
      white-space: nowrap;
      transition: background-color 0.2s var(--ease-out), border-color 0.2s var(--ease-out), color 0.2s var(--ease-out);
    }
    .btn-cta svg {
      flex-shrink: 0;
    }
    .btn-cta-primary {
      background-color: var(--primary);
      color: #FFFFFF;
      border-color: var(--primary);
    }
    .btn-cta-primary:hover {
      background-color: var(--primary-hover);
      color: #FFFFFF;
      border-color: var(--primary-hover);
    }
    .btn-cta-outline {
      background-color: var(--bg-elevated);
      color: var(--text-main);
      border-color: var(--border-strong);
    }
    .btn-cta-outline:hover {
      border-color: var(--primary);
      color: var(--primary-text);
      background-color: var(--bg-soft);
    }
    .btn-sm {
      font-size: 0.84rem;
      padding: 9px 14px;
      min-height: 40px;
    }

    /* Mobile Burger & Drawer */
    .mobile-toggle {
      display: none;
      width: 44px;
      height: 44px;
      border-radius: var(--radius-card);
      border: 1px solid var(--border-strong);
      background-color: var(--bg-elevated);
      color: var(--text-main);
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .mobile-drawer {
      display: none;
      flex-direction: column;
      gap: 8px;
      padding: 16px 24px 22px;
      background-color: var(--bg-page);
      border-bottom: 1px solid var(--border-subtle);
    }
    .mobile-drawer.open {
      display: flex;
    }
    .mobile-drawer a,
    .mobile-drawer button.mobile-nav-btn {
      font-family: var(--font-sans);
      font-size: 0.92rem;
      font-weight: 600;
      color: var(--text-main);
      padding: 12px 14px;
      min-height: 44px;
      border-radius: var(--radius-badge);
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      text-align: left;
      width: 100%;
      cursor: pointer;
    }
    .mobile-drawer button.mobile-nav-btn {
      color: var(--primary-text);
      border-style: dashed;
      border-color: rgba(103, 84, 190, 0.45);
    }

    /* Hero Section: Hell, ruhig & freundlich (#UI-16 Evolution Light Lock S-27 & #UI-02 Baseline Lock S-23) */
    .hero-section {
      background: linear-gradient(135deg, #FFFFFF 0%, #FAF9FF 55%, #EFEFFB 100%);
      background-color: #FAF9FF;
      color: var(--text-main);
      padding: 64px 0 76px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 24px;
      align-items: stretch;
    }
    .hero-col-left {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 24px;
    }
    .hero-title {
      font-size: clamp(1.95rem, 3.2vw, 2.75rem);
      font-weight: 600;
      color: var(--text-main);
      line-height: 1.17;
      margin-bottom: 16px;
    }
    .hero-title span {
      color: var(--primary-text);
    }
    .hero-lead {
      font-size: 1.01rem;
      color: var(--text-body);
      line-height: 1.65;
      margin-bottom: 20px;
      max-width: 60ch;
      text-wrap: pretty;
    }
    .hero-quote-line {
      border-top: 1px solid var(--border-subtle);
      border-bottom: 1px solid var(--border-subtle);
      padding: 12px 0;
      margin-bottom: 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 0.87rem;
      color: var(--text-body);
    }
    .hero-actions {
      display: flex;
      flex-wrap: nowrap;
      gap: 12px;
      align-items: center;
    }
    .hero-badges {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
    }
    .hero-badge-card {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-left: 3px solid var(--primary);
      border-radius: var(--radius-badge);
      padding: 11px 14px;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      gap: 3px;
      box-shadow: var(--shadow-sm);
    }
    .hero-badge-val {
      font-family: var(--font-sans);
      font-size: 0.87rem;
      font-weight: 700;
      color: var(--primary-text);
    }
    .hero-badge-lbl {
      font-size: 0.77rem;
      color: var(--text-body);
      line-height: 1.38;
    }

    .hero-media-card {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-card);
      overflow: hidden;
      box-shadow: var(--shadow-lg);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .hero-media-card img {
      width: 100%;
      height: 290px;
      min-height: 260px;
      flex: 1 1 auto;
      object-fit: cover;
      object-position: center 48%;
    }
    .hero-media-caption {
      padding: 15px 18px;
      background-color: var(--bg-soft);
      border-top: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    /* 12-Spalten Master-Raster (#UI-24: einheitlich gap: 24px & S-31 Sibling Anatomy Lock) */
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      align-items: stretch;
    }
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 24px;
      align-items: stretch;
    }
    .split-2-1 {
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 24px;
      align-items: stretch;
    }

    /* Offene Schweizer Editorial-Spalten (#UI-24 Regel 3: Rhythmus-Wechsel gegen Kaestchen-Monotonie) */
    .editorial-col {
      border-top: 2px solid var(--primary);
      padding-top: 20px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .editorial-num {
      font-family: var(--font-sans);
      font-size: 0.74rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--primary-text);
    }

    /* Gerahmte Inhalts-Karten */
    .content-card {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 24px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
      height: 100%;
    }
    .content-card.card-accent-top {
      border-top: 3px solid var(--primary);
    }

    .card-badge-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: nowrap;
      margin-bottom: 12px;
      min-height: 30px;
    }
    .meta-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-family: var(--font-sans);
      font-size: 0.70rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      padding: 4px 9px;
      border-radius: var(--radius-badge);
      background-color: var(--bg-soft);
      color: var(--primary-text);
      border: 1px solid var(--primary-border);
      white-space: nowrap;
    }
    .meta-badge-warm {
      background-color: var(--accent-palette-1-soft);
      color: var(--accent-palette-1-strong);
      border-color: rgba(153, 57, 56, 0.25);
    }
    .meta-badge-rose {
      background-color: var(--accent-palette-2-soft);
      color: var(--accent-palette-2-strong);
      border-color: rgba(146, 57, 102, 0.25);
    }
    .meta-badge-amber {
      background-color: var(--accent-palette-4-soft);
      color: var(--accent-palette-4-strong);
      border-color: rgba(143, 72, 0, 0.25);
    }

    .icon-box {
      width: 36px;
      height: 36px;
      border-radius: var(--radius-badge);
      background-color: var(--bg-soft);
      color: var(--primary-text);
      border: 1px solid var(--primary-border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    /* Synchronisierte Karten-Titel fuer S-31 Horizont-Flucht */
    .card-title-1 {
      font-size: 1.15rem;
      font-weight: 600;
      line-height: 1.28;
      min-height: 2.95rem;
      margin-bottom: 8px;
    }
    .card-title-compact {
      font-size: 1.14rem;
      font-weight: 600;
      line-height: 1.28;
      margin-bottom: 8px;
    }

    .check-list {
      display: flex;
      flex-direction: column;
      gap: 9px;
      margin-top: 10px;
    }
    .check-item {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      font-size: 0.89rem;
      color: var(--text-body);
      line-height: 1.48;
    }
    .check-item svg {
      color: var(--primary);
      flex-shrink: 0;
      margin-top: 3px;
    }

    /* Medien-Karten (Social & Einblicke) */
    .pillar-card {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      overflow: hidden;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    .pillar-img-wrap {
      width: 100%;
      height: 204px;
      overflow: hidden;
      background-color: var(--bg-soft);
    }
    .pillar-img-wrap img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center 45%;
    }
    .pillar-body {
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      flex: 1;
      gap: 16px;
    }

    /* Interaktiver Begleitungs-Wegweiser */
    .advisor-shell {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-card);
      padding: 28px;
      box-shadow: var(--shadow-md);
    }
    .calc-option-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      margin-bottom: 22px;
      align-items: stretch;
    }
    .calc-option-btn {
      background-color: var(--bg-page);
      border: 2px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 16px;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      gap: 6px;
      font-family: inherit;
      min-height: 88px;
      transition: border-color 0.18s var(--ease-out), background-color 0.18s var(--ease-out);
    }
    .calc-option-btn:hover {
      border-color: var(--primary);
      background-color: var(--bg-elevated);
    }
    .calc-option-btn.active {
      border-color: var(--primary);
      background-color: var(--bg-soft);
    }
    .calc-opt-title {
      font-family: var(--font-sans);
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-main);
    }
    .calc-opt-sub {
      font-size: 0.79rem;
      color: var(--text-body);
      line-height: 1.4;
    }
    .advisor-result-box {
      background-color: var(--bg-page);
      border: 1px solid var(--border-subtle);
      border-left: 4px solid var(--primary);
      border-radius: var(--radius-card);
      padding: 22px 24px;
      display: grid;
      grid-template-columns: 7fr 5fr;
      gap: 24px;
      align-items: center;
    }
    .advisor-result-box > div {
      min-width: 0;
    }
    .hours-aside-panel {
      background-color: var(--bg-soft);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 24px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
      height: 100%;
    }
    .inline-touch-link,
    .hero-quote-line a,
    .contact-direct-person a {
      display: inline-flex;
      align-items: center;
      min-height: 34px;
      padding: 4px 6px;
      border-radius: var(--radius-badge);
    }
    .calc-kpi-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }
    .calc-kpi-box {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-badge);
      padding: 10px 12px;
    }
    .calc-kpi-val {
      font-family: var(--font-sans);
      font-size: 0.92rem;
      font-weight: 700;
      color: var(--primary-text);
    }
    .calc-kpi-lbl {
      font-size: 0.75rem;
      color: var(--text-muted);
      margin-top: 2px;
    }

    /* Oeffnungszeiten-Tabelle */
    .hours-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .hours-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 8px 0;
      border-bottom: 1px solid var(--border-subtle);
      font-size: 0.89rem;
    }
    .hours-row:last-child {
      border-bottom: none;
    }
    .hours-day {
      font-weight: 600;
      color: var(--text-main);
    }
    .hours-time {
      color: var(--text-body);
      font-weight: 500;
    }

    /* FAQ Accordion (#UI-23: 0 Heading-Tags innerhalb von <summary>) */
    .faq-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .faq-item {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      overflow: hidden;
    }
    .faq-item summary {
      list-style: none;
      cursor: pointer;
      padding: 18px 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      font-family: var(--font-display);
      font-size: 1.03rem;
      font-weight: 600;
      color: var(--text-main);
    }
    .faq-item summary::-webkit-details-marker {
      display: none;
    }
    .faq-item summary svg {
      flex-shrink: 0;
      color: var(--primary-text);
      transition: transform 0.2s var(--ease-out);
    }
    .faq-item[open] summary svg {
      transform: rotate(180deg);
    }
    .faq-answer {
      padding: 0 22px 20px;
      font-size: 0.93rem;
      color: var(--text-body);
      line-height: 1.65;
      border-top: 1px solid var(--border-subtle);
      padding-top: 14px;
    }

    /* V2 Vorschau-Ausbau-Karten */
    .preview-scope-section {
      background-color: var(--bg-soft);
      border-top: 2px dashed rgba(103, 84, 190, 0.38);
      border-bottom: 2px dashed rgba(103, 84, 190, 0.38);
    }
    .preview-module-card {
      background-color: var(--bg-elevated);
      border: 2px dashed var(--primary);
      border-radius: var(--radius-card);
      padding: 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 18px;
      box-shadow: var(--shadow-sm);
      height: 100%;
    }
    .preview-status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background-color: var(--bg-soft);
      border: 1px solid var(--primary-border);
      color: var(--primary-text);
      font-family: var(--font-sans);
      font-size: 0.70rem;
      font-weight: 700;
      padding: 4px 9px;
      border-radius: var(--radius-badge);
      text-transform: uppercase;
      white-space: nowrap;
    }

    /* 3-Schritte Smart-Terminanfrage (kontakt.html, #UI-23 & #UI-25 Endowed Progress Single-Bar) */
    .contact-layout {
      display: grid;
      grid-template-columns: 5fr 7fr;
      gap: 24px;
      align-items: stretch;
    }
    .contact-info-panel {
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 26px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
      height: 100%;
    }
    .contact-direct-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
      margin-top: 14px;
    }
    .contact-direct-item {
      padding: 12px 14px;
      background-color: var(--bg-page);
      border: 1px solid var(--border-subtle);
      border-left: 3px solid var(--primary);
      border-radius: var(--radius-badge);
      font-size: 0.86rem;
    }
    .contact-direct-role {
      font-family: var(--font-sans);
      font-size: 0.71rem;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--primary-text);
      letter-spacing: 0.04em;
    }
    .contact-direct-person {
      font-weight: 700;
      color: var(--text-main);
      margin-top: 2px;
    }
    .contact-direct-links {
      color: var(--text-body);
      font-size: 0.84rem;
      margin-top: 3px;
    }

    .wizard-card {
      background-color: var(--bg-elevated);
      border: 2px solid var(--primary);
      border-radius: var(--radius-card);
      padding: 28px;
      box-shadow: var(--shadow-md);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      height: 100%;
    }
    /* #UI-25 Single-Bar Endowed Progress */
    .wp-progress-wrap {
      margin-bottom: 22px;
    }
    .wp-progress-meta {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-size: 0.80rem;
      font-weight: 600;
      color: var(--primary-text);
      margin-bottom: 8px;
    }
    .wp-progress-track {
      width: 100%;
      height: 6px;
      background-color: var(--bg-soft);
      border-radius: var(--radius-badge);
      overflow: hidden;
    }
    .wp-progress-fill {
      height: 100%;
      width: 34%;
      background-color: var(--primary);
      border-radius: var(--radius-badge);
      transition: width 0.25s var(--ease-out);
    }

    .wp-step-pane {
      display: none;
    }
    .wp-step-pane.active {
      display: block;
    }

    .wp-role-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 20px;
      align-items: stretch;
    }
    .wp-role-tile {
      background-color: var(--bg-page);
      border: 2px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 14px;
      text-align: left;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      gap: 8px;
      font-family: inherit;
      min-height: 94px;
      transition: border-color 0.18s var(--ease-out), background-color 0.18s var(--ease-out);
    }
    .wp-role-tile:hover {
      border-color: var(--primary);
      background-color: var(--bg-elevated);
    }
    .wp-role-tile.selected {
      border-color: var(--primary);
      background-color: var(--bg-soft);
    }
    .wp-role-head {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .wp-role-icon {
      width: 30px;
      height: 30px;
      border-radius: var(--radius-badge);
      background-color: var(--bg-elevated);
      color: var(--primary-text);
      border: 1px solid var(--primary-border);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .wp-role-title {
      font-family: var(--font-sans);
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--text-main);
      line-height: 1.25;
    }
    .wp-role-desc {
      font-size: 0.78rem;
      color: var(--text-body);
      line-height: 1.42;
    }

    .form-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      align-items: stretch;
    }
    .form-field {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 6px;
    }
    .form-label {
      font-family: var(--font-sans);
      font-size: 0.81rem;
      font-weight: 700;
      color: var(--text-main);
      line-height: 1.3;
    }
    .form-input,
    .form-select,
    .form-textarea {
      width: 100%;
      font-family: var(--font-sans);
      font-size: 1rem;
      color: var(--text-main);
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-badge);
      padding: 11px 14px;
      min-height: 44px;
    }
    .form-input:focus,
    .form-select:focus,
    .form-textarea:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(103, 84, 190, 0.15);
    }
    .form-input:user-invalid,
    .form-textarea:user-invalid {
      border-color: #DC2626 !important;
      outline: none;
    }
    .form-textarea {
      min-height: 96px;
      resize: vertical;
    }

    .wizard-nav-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
      margin-top: 18px;
    }

    .wp-success-box {
      display: none;
      flex-direction: column;
      gap: 14px;
      padding: 22px;
      background-color: var(--bg-page);
      border: 2px solid var(--green-ok);
      border-radius: var(--radius-card);
    }
    .wp-success-box.visible {
      display: flex;
    }

    /* Footer */
    .site-footer {
      background-color: var(--bg-soft);
      color: var(--text-main);
      padding: 60px 0 32px;
      border-top: 3px solid var(--primary);
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 3.6fr 2.8fr 2.8fr 2.8fr;
      gap: 24px;
      padding-bottom: 36px;
      border-bottom: 1px solid var(--border-strong);
    }
    .footer-title {
      font-family: var(--font-sans);
      font-size: 0.84rem;
      font-weight: 700;
      color: var(--text-main);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      margin-bottom: 14px;
    }
    .footer-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .footer-list a,
    .footer-list button {
      color: var(--text-body);
      font-size: 0.87rem;
      background: none;
      border: none;
      text-align: left;
      cursor: pointer;
      font-family: inherit;
      padding: 5px 0;
      min-height: 34px;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .footer-list a:hover,
    .footer-list button:hover {
      color: var(--primary-text);
    }
    .footer-bottom {
      padding-top: 22px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      font-size: 0.82rem;
      color: var(--text-body);
    }
    .footer-bottom a {
      display: inline-flex;
      align-items: center;
      min-height: 34px;
      padding: 4px 0;
    }

    /* Modals (#wpBlueprintModal & #wpImpressumModal) */
    .wp-modal-backdrop {
      position: fixed;
      inset: 0;
      background-color: rgba(21, 20, 33, 0.72);
      backdrop-filter: blur(4px);
      z-index: 9998;
      display: none;
      align-items: center;
      justify-content: center;
      padding: 20px;
      overflow-y: auto;
    }
    .wp-modal-backdrop.open {
      display: flex;
    }
    .wp-modal-dialog {
      background-color: var(--bg-elevated);
      color: var(--text-main);
      border: 2px solid var(--primary);
      border-radius: var(--radius-card);
      max-width: 640px;
      width: 100%;
      padding: 28px;
      position: relative;
      box-shadow: var(--shadow-lg);
      max-height: 90vh;
      overflow-y: auto;
    }
    .wp-modal-close {
      position: absolute;
      top: 16px;
      right: 16px;
      width: 38px;
      height: 38px;
      border-radius: var(--radius-badge);
      border: 1px solid var(--border-strong);
      background-color: var(--bg-page);
      color: var(--text-main);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
    }
    .wp-modal-checklist {
      background-color: var(--bg-page);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-bottom: 18px;
    }
    .wp-modal-check-item {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      font-size: 0.87rem;
      color: var(--text-body);
    }
    .wp-modal-check-item svg {
      color: var(--primary);
      flex-shrink: 0;
      margin-top: 2px;
    }

    @media (max-width: 1023px) {
      .hero-grid,
      .split-2-1,
      .advisor-result-box,
      .contact-layout,
      .footer-grid {
        grid-template-columns: 1fr;
      }
      .main-nav {
        display: none;
      }
      .mobile-toggle {
        display: inline-flex;
      }
    }

    @media (max-width: 768px) {
      section {
        padding: 52px 0;
      }
      .container {
        padding: 0 16px;
      }
      .grid-2,
      .grid-3,
      .hero-badges,
      .wp-role-grid,
      .form-grid-2,
      .calc-option-grid,
      .calc-kpi-grid {
        grid-template-columns: 1fr;
      }
      .hero-actions {
        flex-wrap: wrap;
      }
      .hero-actions .btn-cta {
        width: 100%;
      }
      .header-actions .btn-cta {
        display: none;
      }
      .brand-name {
        font-size: 0.86rem;
      }
      .brand-sub {
        font-size: 0.64rem;
      }
      .card-title-1 {
        min-height: 0;
      }
      .wizard-card,
      .contact-info-panel,
      .advisor-shell {
        padding: 18px;
      }
      .advisor-result-box {
        padding: 16px;
      }
      .btn-cta {
        white-space: normal;
      }
    }
"""

COMMON_UI_JS = """
  <script>
    function wpToggleMobileMenu() {
      var d = document.getElementById('mobileDrawer');
      if (d) d.classList.toggle('open');
    }
    function wpCloseMobileMenu() {
      var d = document.getElementById('mobileDrawer');
      if (d) d.classList.remove('open');
    }
    function wpOpenImpressumModal() {
      var m = document.getElementById('wpImpressumModal');
      if (m) m.classList.add('open');
    }
    function wpCloseImpressumModal() {
      var m = document.getElementById('wpImpressumModal');
      if (m) m.classList.remove('open');
    }
    function wpOpenBlueprintModal(title, scope, person) {
      var m = document.getElementById('wpBlueprintModal');
      if (!m) return;
      var t = document.getElementById('wpBpTitle');
      var s = document.getElementById('wpBpScope');
      var p = document.getElementById('wpBpPerson');
      if (t && title) t.textContent = title;
      if (s && scope) s.textContent = scope;
      if (p && person) p.textContent = person;
      m.classList.add('open');
    }
    function wpCloseBlueprintModal() {
      var m = document.getElementById('wpBlueprintModal');
      if (m) m.classList.remove('open');
    }
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        wpCloseImpressumModal();
        wpCloseBlueprintModal();
        wpCloseMobileMenu();
      }
    });

    var wpAdvisorData = {
      'autogenes': {
        badge: 'EMR-zertifiziert · Zusatzversicherung',
        title: 'Autogenes Training erlernen und vertiefen',
        desc: 'Sie erlernen Schritt für Schritt die klassische Tiefenentspannung zur Selbstregulation bei Stress, innerer Unruhe, Schlafschwierigkeiten und psychosomatischer Anspannung.',
        kpi1Val: 'CHF 144.— / Std.',
        kpi1Lbl: 'EMR-zertifiziert (Zusatzversicherung)',
        kpi2Val: 'Einzeln & Alltag',
        kpi2Lbl: 'Übungen direkt zuhause anwendbar',
        ctaHref: 'kontakt.html?thema=autogenes',
        ctaLabel: 'Autogenes Training anfragen'
      },
      'psychologie': {
        badge: 'Psychologische Beratung · SgPH',
        title: 'Persönliche psychologische Beratung und Begleitung',
        desc: 'In einem geschützten, ruhigen Rahmen sortieren wir gemeinsam belastende Situationen, stärken Ihre Ressourcen und erarbeiten tragfähige Schritte für Alltag, Beziehung oder Beruf.',
        kpi1Val: 'CHF 144.— / Std.',
        kpi1Lbl: 'Rechnung oder Barzahlung in der Praxis',
        kpi2Val: '5 Sprachen',
        kpi2Lbl: 'DE · FR · IT · EN · ES möglich',
        ctaHref: 'kontakt.html?thema=psychologie',
        ctaLabel: 'Beratungstermin anfragen'
      },
      'kinder': {
        badge: 'Kinder, Jugendliche & Familien',
        title: 'Einfühlsame Begleitung für junge Menschen',
        desc: 'Altersgerechte Unterstützung und Entspannungsübungen für Babys, Kleinkinder, Schulkinder und Jugendliche bei Prüfungsdruck, Ängsten, Unruhe oder familiären Übergängen.',
        kpi1Val: 'CHF 144.— / Std.',
        kpi1Lbl: 'Behutsames Tempo auf Augenhöhe',
        kpi2Val: 'Mo–Sa Termine',
        kpi2Lbl: 'Auch Mittwoch- & Samstagsfenster',
        ctaHref: 'kontakt.html?thema=kinder',
        ctaLabel: 'Erstgespräch anfragen'
      }
    };

    function wpSelectAdvisor(key, btnEl) {
      var d = wpAdvisorData[key];
      if (!d) return;
      var btns = document.querySelectorAll('.calc-option-btn');
      for (var i = 0; i < btns.length; i++) btns[i].classList.remove('active');
      if (btnEl) btnEl.classList.add('active');
      var b = document.getElementById('advBadge');
      var t = document.getElementById('advTitle');
      var desc = document.getElementById('advDesc');
      var k1v = document.getElementById('advKpi1Val');
      var k1l = document.getElementById('advKpi1Lbl');
      var k2v = document.getElementById('advKpi2Val');
      var k2l = document.getElementById('advKpi2Lbl');
      var cta = document.getElementById('advCtaLink');
      var ctaTxt = document.getElementById('advCtaText');
      if (b) b.textContent = d.badge;
      if (t) t.textContent = d.title;
      if (desc) desc.textContent = d.desc;
      if (k1v) k1v.textContent = d.kpi1Val;
      if (k1l) k1l.textContent = d.kpi1Lbl;
      if (k2v) k2v.textContent = d.kpi2Val;
      if (k2l) k2l.textContent = d.kpi2Lbl;
      if (cta) cta.setAttribute('href', d.ctaHref);
      if (ctaTxt) ctaTxt.textContent = d.ctaLabel;
    }
  </script>
"""


def render_impressum_modal() -> str:
    return f"""
  <!-- IMPRESSUM & DATENSCHUTZ MODAL -->
  <div class="wp-modal-backdrop" id="wpImpressumModal" role="dialog" aria-modal="true" aria-labelledby="wpImpTitle" data-allow-scroll="true" onclick="if(event.target===this)wpCloseImpressumModal()">
    <div class="wp-modal-dialog">
      <button type="button" class="wp-modal-close" aria-label="Fenster schliessen" onclick="wpCloseImpressumModal()">{SVG_CLOSE}</button>
      <div class="section-kicker">IMPRESSUM &amp; DATENSCHUTZ (SCHWEIZ / REVDSG)</div>
      <h2 style="font-size:1.45rem;margin-bottom:14px;" id="wpImpTitle">Praxis für Psychologie und Autogenes Training</h2>
      <div class="wp-modal-checklist">
        <div class="wp-modal-check-item">{SVG_PIN}<span><strong>Verantwortliche Stelle:</strong> Praxis für Psychologie und Autogenes Training · Lisa Schoch, Zihlackerstrasse 4, CH-4153 Reinach BL, Schweiz</span></div>
        <div class="wp-modal-check-item">{SVG_PHONE}<span><strong>Kontakt:</strong> Telefon +41 79 773 44 12 · E-Mail lisa.schoch@bluewin.ch</span></div>
        <div class="wp-modal-check-item">{SVG_SHIELD}<span><strong>Berufsqualifikation &amp; Register:</strong> Dipl. psychologische Beraterin SgPH · Dipl. Lehrerin für Autogenes Training · EMR-zertifiziert (ErfahrungsMedizinisches Register)</span></div>
      </div>
      <p style="font-size:0.86rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;">
        <strong>Datenschutzhinweis (Schweizer Datenschutzgesetz revDSG):</strong> Ihre Angaben aus einer Kontaktaufnahme per Telefon, E-Mail oder Termin-Anfrage werden vertraulich behandelt und ausschliesslich zur persönlichen Beantwortung Ihres Anliegens sowie zur Terminvereinbarung verwendet. Es erfolgt keine Weitergabe an unbefugte Dritte und keine Einbindung externer Schriftarten-Server.
      </p>
      <p style="font-size:0.84rem;color:var(--text-muted);line-height:1.55;margin-bottom:18px;">
        Bitte übermitteln Sie über Webformulare nur die für einen ersten Rückruf nötigen Eckdaten. Vertrauliche Details besprechen wir geschützt im persönlichen Gespräch in der Praxis.
      </p>
      <button type="button" class="btn-cta btn-cta-primary btn-sm" onclick="wpCloseImpressumModal()"><span>Schliessen</span></button>
    </div>
  </div>
"""


def render_blueprint_modal() -> str:
    return f"""
  <!-- VORSCHAU-MODAL FUER GEPLANTE DETAILSEITEN (#wpBlueprintModal) -->
  <div class="wp-modal-backdrop" id="wpBlueprintModal" role="dialog" aria-modal="true" aria-labelledby="wpBpTitle" data-allow-scroll="true" onclick="if(event.target===this)wpCloseBlueprintModal()">
    <div class="wp-modal-dialog">
      <button type="button" class="wp-modal-close" aria-label="Vorschau schliessen" onclick="wpCloseBlueprintModal()">{SVG_CLOSE}</button>
      <div class="section-kicker">AUSBAUSTUFE · GEPLANTE UNTERSEITE</div>
      <h2 style="font-size:1.42rem;margin-bottom:10px;" id="wpBpTitle">Detailseite Angebot, Methoden &amp; Tarif</h2>
      <p style="font-size:0.92rem;color:var(--text-body);margin-bottom:16px;" id="wpBpScope">
        In dieser kompakten Zeigeversion sind die Startseite und die 3-Schritte-Terminanfrage bereits voll interaktiv ausgearbeitet. In der Vollversion folgt hier die komplette Detailseite.
      </p>
      <div class="wp-modal-checklist">
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Fachlich abgestimmt auf:</strong> <span id="wpBpPerson">Lisa Schoch · Reinach BL</span></span></div>
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Freie Text- &amp; Bildpflege:</strong> Alle Texte, Öffnungszeiten und Fotos lassen sich im Kunden-Cockpit jederzeit selbst oder auf Zuruf anpassen.</span></div>
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Suchmaschinen &amp; Mobilgeräte:</strong> Jede Unterseite ist für Smartphones, Google und moderne KI-Suchen in der Region Basel-Landschaft strukturiert.</span></div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" onclick="wpCloseBlueprintModal()"><span>3-Schritte-Terminanfrage testen</span>{SVG_ARROW}</a>
        <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpCloseBlueprintModal()"><span>Zurück zur Vorschau</span></button>
      </div>
    </div>
  </div>
"""


def render_advisor_section() -> str:
    return f"""
  <!-- INTERAKTIVER BEGLEITUNGS-WEGWEISER -->
  <section data-section="projektberater" id="projektberater" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="advisor_kicker">ORIENTIERUNG IN 15 SEKUNDEN · WELCHE BEGLEITUNG PASST ZU IHNEN?</div>
        <h2 class="section-title" data-slot="advisor_title">Wählen Sie Ihr aktuelles Anliegen für eine klare Empfehlung</h2>
        <p class="section-desc" data-slot="advisor_desc">
          Ob tiefe Entspannung durch Autogenes Training, ein klärendes psychologisches Gespräch oder Unterstützung für Ihr Kind: Wählen Sie den passenden Bereich.
        </p>
      </div>

      <div class="advisor-shell">
        <div class="calc-option-grid" role="tablist" aria-label="Anliegen wählen">
          <button type="button" class="calc-option-btn active" onclick="wpSelectAdvisor('autogenes', this)">
            <span class="calc-opt-title">1. Autogenes Training</span>
            <span class="calc-opt-sub">Stressabbau, erholsamer Schlaf &amp; innere Ruhe (EMR-zertifiziert)</span>
          </button>
          <button type="button" class="calc-option-btn" onclick="wpSelectAdvisor('psychologie', this)">
            <span class="calc-opt-title">2. Psychologische Beratung</span>
            <span class="calc-opt-sub">Lebensphasen, Belastung, Entscheidungen &amp; Selbstvertrauen (SgPH)</span>
          </button>
          <button type="button" class="calc-option-btn" onclick="wpSelectAdvisor('kinder', this)">
            <span class="calc-opt-title">3. Kinder &amp; Jugendliche</span>
            <span class="calc-opt-sub">Begleitung für Babys, Kleinkinder, Schulkinder &amp; Jugendliche</span>
          </button>
        </div>

        <div class="advisor-result-box">
          <div>
            <span class="meta-badge" id="advBadge" style="margin-bottom:10px;">EMR-zertifiziert · Zusatzversicherung</span>
            <h3 style="font-size:1.28rem;margin-bottom:8px;" id="advTitle">Autogenes Training erlernen und vertiefen</h3>
            <p style="font-size:0.92rem;color:var(--text-body);" id="advDesc">
              Sie erlernen Schritt für Schritt die klassische Tiefenentspannung zur Selbstregulation bei Stress, innerer Unruhe, Schlafschwierigkeiten und psychosomatischer Anspannung.
            </p>
          </div>
          <div>
            <div class="calc-kpi-grid">
              <div class="calc-kpi-box">
                <div class="calc-kpi-val" id="advKpi1Val">CHF 144.— / Std.</div>
                <div class="calc-kpi-lbl" id="advKpi1Lbl">EMR-zertifiziert (Zusatzversicherung)</div>
              </div>
              <div class="calc-kpi-box">
                <div class="calc-kpi-val" id="advKpi2Val">Einzeln &amp; Alltag</div>
                <div class="calc-kpi-lbl" id="advKpi2Lbl">Übungen direkt zuhause anwendbar</div>
              </div>
            </div>
            <a href="kontakt.html?thema=autogenes" class="btn-cta btn-cta-primary" id="advCtaLink" style="width:100%;">
              <span id="advCtaText">Autogenes Training anfragen</span>
              {SVG_ARROW}
            </a>
          </div>
        </div>
      </div>
    </div>
  </section>
"""


def render_acp_bridge_sections(is_v2: bool = False) -> str:
    social_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Praxis-Impulse &amp; Alltagsthemen\', \'Ruhige Übungen und Gedankenanstösse aus der Praxis in Reinach BL\', \'Lisa Schoch\')"><span>Impuls ansehen</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="referenzen.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Alle Praxis-Einblicke</span>{SVG_ARROW}</a>'
    )
    blog_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Fachwissen &amp; Orientierung\', \'Verständliche Artikel rund um Autogenes Training, Stressregulation und Beratung\', \'Lisa Schoch\')"><span>Beitrag lesen</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="leistungen.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Methoden im Detail</span>{SVG_ARROW}</a>'
    )
    return f"""
  <!-- ACP BRUECKE 1: ALLTAGS-IMPULSE & SOCIAL MEDIA -->
  <section data-section="social-media" id="social-media" style="background-color:var(--bg-page);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="social_kicker">ALLTAGSIMPULSE AUS REINACH BL · RUHE &amp; ORIENTIERUNG</div>
        <h2 class="section-title" data-slot="social_title">Kleine Momente der Entlastung für Ihren Alltag</h2>
        <p class="section-desc" data-slot="social_desc">
          Vertrauen entsteht oft schon vor dem ersten Gespräch. Diese Einblicke zeigen, wie kleine Pausen, bewusste Körperwahrnehmung und klärende Fragen im Alltag wirken.
        </p>
      </div>

      <div class="grid-3">
        <div class="pillar-card">
          <div class="pillar-img-wrap">
            <img src="images/atmosphaere-autogenes-training.jpg" alt="Ruhige Tageslicht-Atmosphäre für Autogenes Training in Reinach BL" width="1200" height="800" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge">Atempause</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--primary-text);white-space:nowrap;">3 Minuten</span>
              </div>
              <h3 class="card-title-1">Schwere- und Wärmeübung am Abend</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Schon wenige Minuten gezielter Selbstentspannung helfen dem Körper, nach einem dichten Arbeitstag vom Alarmmodus in die Erholung umzuschalten.
              </p>
            </div>
            {social_cta}
          </div>
        </div>

        <div class="pillar-card">
          <div class="pillar-img-wrap">
            <img src="images/atmosphaere-psychologische-beratung.jpg" alt="Geschützter Gesprächsplatz für psychologische Beratung bei Lisa Schoch" width="1200" height="800" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-rose">Gesprächsraum</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--accent-palette-2-strong);white-space:nowrap;">Reinach BL</span>
              </div>
              <h3 class="card-title-1">Gedanken ordnen ohne Zeitdruck</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Wenn sich Sorgen im Kreis drehen, schafft ein neutrales Gegenüber Klarheit: Was kostet aktuell Kraft, und welcher kleine Schritt entlastet zuerst?
              </p>
            </div>
            {social_cta}
          </div>
        </div>

        <div class="pillar-card">
          <div class="pillar-img-wrap">
            <img src="images/atmosphaere-kinder-jugendliche.jpg" alt="Helle, freundliche Umgebung für Kinder, Jugendliche und Familien" width="1200" height="800" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-amber">Familie &amp; Schule</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--accent-palette-4-strong);white-space:nowrap;">Altersgerecht</span>
              </div>
              <h3 class="card-title-1">Kinder vor Prüfungen stärken</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Kinder und Jugendliche sprechen besonders gut auf bildhafte Entspannungsübungen an, die Sicherheit geben und Bauchweh vor Prüfungen lindern.
              </p>
            </div>
            {social_cta}
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ACP BRUECKE 2: WISSEN & RATGEBER -->
  <section data-section="blog" id="blog" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="blog_kicker">PRAXISWISSEN &amp; RATGEBER · VERSTÄNDLICH ERKLÄRT</div>
        <h2 class="section-title" data-slot="blog_title">Antworten aus der psychologischen Praxis und Entspannungslehre</h2>
        <p class="section-desc" data-slot="blog_desc">
          Fundiertes Hintergrundwissen hilft Ihnen einzuschätzen, wie Autogenes Training und psychologische Begleitung zusammenwirken.
        </p>
      </div>

      <div class="grid-3">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Wissen #1 · Methode</span>
              <span class="icon-box">{SVG_WIND}</span>
            </div>
            <h3 class="card-title-1">Wie Autogenes Training das Nervensystem beruhigt</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Durch ruhige innere Formeln zu Schwere, Wärme und Atemrhythmus lernt das vegetative Nervensystem, Spannungszustände eigenständig und nachhaltig abzubauen.
            </p>
          </div>
          {blog_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Wissen #2 · Beratung</span>
              <span class="icon-box">{SVG_COMPASS}</span>
            </div>
            <h3 class="card-title-1">Wann psychologische Beratung sinnvoll entlastet</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Sie müssen nicht erst warten, bis nichts mehr geht. Frühzeitige Begleitung bei Umbruch, Überlastung oder Konflikten öffnet neue Handlungsspielräume.
            </p>
          </div>
          {blog_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Wissen #3 · Krankenkasse</span>
              <span class="icon-box">{SVG_SHIELD}</span>
            </div>
            <h3 class="card-title-1">EMR-Anerkennung über die Zusatzversicherung</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Für Autogenes Training besteht die EMR-Zertifizierung. Viele Schweizer Zusatzversicherungen beteiligen sich nach kurzer Vorabklärung an den Sitzungskosten.
            </p>
          </div>
          {blog_cta}
        </div>
      </div>
    </div>
  </section>
"""


def render_faqs_section() -> str:
    return f"""
  <!-- HAEUFIG GESTELLTE FRAGEN (FAQS) -->
  <section data-section="faqs" id="faqs" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="faq_kicker">HÄUFIGE FRAGEN · TRANSPARENZ VOR DEM ERSTEN TERMIN</div>
        <h2 class="section-title" data-slot="faq_title">Wichtige Fragen zu Ablauf, Kosten und Krankenkasse</h2>
        <p class="section-desc" data-slot="faq_desc">
          Hier finden Sie klare Antworten auf die häufigsten Fragen rund um Ihren Besuch an der Zihlackerstrasse 4 in Reinach BL.
        </p>
      </div>

      <div class="faq-list">
        <details class="faq-item" open>
          <summary>
            <span>Übernimmt meine Krankenkasse die Kosten für Autogenes Training?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Lisa Schoch ist für <strong>Autogenes Training EMR-zertifiziert</strong> (ErfahrungsMedizinisches Register). Viele Schweizer Krankenkassen leisten über die Komplementär- oder Zusatzversicherung einen Kostenbeitrag. Da die Deckung je nach Police variiert, empfehlen wir eine kurze vorgängige Abklärung direkt bei Ihrer Zusatzversicherung.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Wie hoch ist der Stundenansatz und wie erfolgt die Abrechnung?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Eine Sitzung à 60 Minuten beträgt <strong>CHF 144.—</strong>. Die Begleichung ist unkompliziert per Rechnung oder in bar möglich. Sollten Sie einen vereinbarten Termin einmal nicht wahrnehmen können, geben Sie bitte frühzeitig telefonisch oder per E-Mail Bescheid.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Begleiten Sie auch Kinder, Jugendliche und Familien?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Ja. Neben Erwachsenen begleitet Lisa Schoch einfühlsam auch <strong>Jugendliche, Schulkinder, Kleinkinder und Babys</strong> gemeinsam mit ihren Eltern – beispielsweise bei Unruhe, Einschlafschwierigkeiten, Prüfungsängsten oder belastenden Veränderungen im Alltag.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>In welchen Sprachen sind Beratungen möglich?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Gespräche und Anleitungen sind auf <strong>Deutsch, Französisch, Italienisch, Englisch und Spanisch</strong> möglich. Gerade in der internationalen Region Basel und im Birseck können Sie sich so in der Sprache ausdrücken, in der Sie sich am sichersten fühlen.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Wann hat die Praxis geöffnet und wie erreiche ich die Zihlackerstrasse 4?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Termine sind von <strong>Montag bis Samstag</strong> nach Vereinbarung möglich (Montag 08:00–19:00 Uhr, Dienstag 08:00–12:00 Uhr, Mittwoch 08:00–18:00 Uhr, Donnerstag und Freitag 13:00–18:00 Uhr, Samstag 09:00–12:00 Uhr). Die Praxis an der Zihlackerstrasse 4 in 4153 Reinach BL verfügt über eigene Parkmöglichkeiten und ist auch mit Tram und Bus bequem erreichbar.
          </div>
        </details>
      </div>
    </div>
  </section>
"""


def render_v1_shell(filename: str, page_title: str, meta_desc: str, active_nav: str, body_html: str) -> str:
    def act(key: str) -> str:
        return "active" if active_nav == key else ""

    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-Content-Type-Options" content="nosniff">
  <meta http-equiv="X-XSS-Protection" content="1; mode=block">
  <meta name="referrer" content="no-referrer">
  <title>{page_title}</title>
  <meta name="description" content="{meta_desc}">
  <link rel="icon" type="image/png" href="images/favicon-32x32.png">
  <link rel="apple-touch-icon" href="images/apple-touch-icon.png">
  <link rel="stylesheet" href="fonts/praxis-fonts.css">
  <style>
{SHARED_CSS}
  </style>
</head>
<body>

  <!-- TOP INFO BAR -->
  <div class="top-bar">
    <div class="container top-bar-inner">
      <div class="top-bar-left">
        <span class="top-bar-badge">{SVG_SHIELD}<span>EMR-zertifiziert · SgPH</span></span>
        <span>Zihlackerstrasse 4 · 4153 Reinach BL · Mo–Sa nach Vereinbarung</span>
      </div>
      <div class="top-bar-links">
        <a href="tel:+41797734412" data-slot="phone">{SVG_PHONE}<span>079 773 44 12</span></a>
        <a href="mailto:lisa.schoch@bluewin.ch" data-slot="email">{SVG_MAIL}<span>lisa.schoch@bluewin.ch</span></a>
      </div>
    </div>
  </div>

  <!-- STICKY HEADER (#UI-02 1-Zeilen-Navigation S-22) -->
  <header class="site-header" data-section="header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link" aria-label="Praxis für Psychologie und Autogenes Training Startseite">
        <img src="images/logo-praxis.png" alt="Emblem Praxis für Psychologie und Autogenes Training Lisa Schoch" class="brand-logo-mark" width="44" height="44" data-slot="brand_logo">
        <div class="brand-text">
          <span class="brand-name" data-slot="brand_name">Praxis für Psychologie</span>
          <span class="brand-sub" data-slot="brand_sub">Autogenes Training · Lisa Schoch</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="nav-link {act('startseite')}" data-nav-href="index.html">Startseite</a>
        <a href="leistungen.html" class="nav-link {act('leistungen')}" data-nav-href="leistungen.html">Angebot</a>
        <a href="referenzen.html" class="nav-link {act('referenzen')}" data-nav-href="referenzen.html">Einblicke</a>
        <a href="ueber-uns.html" class="nav-link {act('ueber-uns')}" data-nav-href="ueber-uns.html">Über mich</a>
        <a href="kontakt.html" class="nav-link {act('kontakt')}" data-nav-href="kontakt.html">Kontakt</a>
      </nav>

      <div class="header-actions">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" data-slot="header_cta">
          <span>Termin anfragen</span>
          {SVG_ARROW}
        </a>
        <button type="button" class="mobile-toggle" id="mobileMenuBtn" aria-label="Menü öffnen" onclick="wpToggleMobileMenu()">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
    </div>
  </header>

  <div class="mobile-drawer" id="mobileDrawer">
    <a href="index.html" onclick="wpCloseMobileMenu()"><span>Startseite</span>{SVG_ARROW}</a>
    <a href="leistungen.html" onclick="wpCloseMobileMenu()"><span>Angebot &amp; Tarif</span>{SVG_ARROW}</a>
    <a href="referenzen.html" onclick="wpCloseMobileMenu()"><span>Einblicke &amp; Themen</span>{SVG_ARROW}</a>
    <a href="ueber-uns.html" onclick="wpCloseMobileMenu()"><span>Über Lisa Schoch</span>{SVG_ARROW}</a>
    <a href="kontakt.html" onclick="wpCloseMobileMenu()"><span>Kontakt &amp; Terminanfrage</span>{SVG_ARROW}</a>
  </div>

  <main>
{body_html}
  </main>

  <!-- FOOTER -->
  <footer class="site-footer" data-section="footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
            <img src="images/logo-praxis.png" alt="Praxis Emblem Lisa Schoch" width="44" height="44" class="brand-logo-mark" loading="lazy" decoding="async">
            <div>
              <div style="font-family:var(--font-display);font-weight:600;font-size:0.98rem;color:var(--text-main);">Praxis für Psychologie</div>
              <div style="font-size:0.74rem;font-weight:700;color:var(--primary-text);text-transform:uppercase;letter-spacing:0.04em;">und Autogenes Training</div>
            </div>
          </div>
          <p style="font-size:0.87rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;" data-slot="footer_about">
            Lisa Schoch · Dipl. psychologische Beraterin SgPH und Dipl. Lehrerin für Autogenes Training (EMR-zertifiziert) in Reinach BL.
          </p>
          <div style="font-size:0.84rem;color:var(--text-main);font-weight:600;">
            Zihlackerstrasse 4 · CH-4153 Reinach BL
          </div>
        </div>

        <div>
          <div class="footer-title">Angebot &amp; Begleitung</div>
          <ul class="footer-list">
            <li><a href="leistungen.html#autogenes-training">Autogenes Training (EMR)</a></li>
            <li><a href="leistungen.html#psychologische-beratung">Psychologische Beratung (SgPH)</a></li>
            <li><a href="leistungen.html#kinder-jugendliche">Kinder, Jugendliche &amp; Babys</a></li>
            <li><a href="leistungen.html#tarif">Tarif &amp; Krankenkasse (CHF 144.—)</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Praxis &amp; Wissen</div>
          <ul class="footer-list">
            <li><a href="index.html#projektberater">Begleitungs-Wegweiser</a></li>
            <li><a href="referenzen.html">Themenfelder &amp; Einblicke</a></li>
            <li><a href="ueber-uns.html">Über Lisa Schoch (5 Sprachen)</a></li>
            <li><a href="index.html#faqs">Häufige Fragen (FAQ)</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Direktkontakt</div>
          <ul class="footer-list">
            <li><a href="tel:+41797734412">{SVG_PHONE}<span>079 773 44 12</span></a></li>
            <li><a href="mailto:lisa.schoch@bluewin.ch">{SVG_MAIL}<span>lisa.schoch@bluewin.ch</span></a></li>
            <li><a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">3-Schritte Terminanfrage</a></li>
            <li><button type="button" onclick="wpOpenImpressumModal()">Impressum &amp; Datenschutz</button></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 Praxis für Psychologie und Autogenes Training · Lisa Schoch, 4153 Reinach BL.</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Termin vereinbaren</a>
          <button type="button" onclick="wpOpenImpressumModal()" style="background:none;border:none;color:var(--text-body);cursor:pointer;font-family:inherit;font-size:0.82rem;min-height:34px;">Datenschutzerklärung</button>
        </div>
      </div>
    </div>
  </footer>

{render_impressum_modal()}
{COMMON_UI_JS}
</body>
</html>"""


def render_v2_shell(filename: str, page_title: str, meta_desc: str, active_nav: str, body_html: str) -> str:
    nav_start = "active" if active_nav == "startseite" else ""
    nav_kontakt = "active" if active_nav == "kontakt" else ""

    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-Content-Type-Options" content="nosniff">
  <meta http-equiv="X-XSS-Protection" content="1; mode=block">
  <meta name="referrer" content="no-referrer">
  <title>{page_title}</title>
  <meta name="description" content="{meta_desc}">
  <link rel="icon" type="image/png" href="images/favicon-32x32.png">
  <link rel="apple-touch-icon" href="images/apple-touch-icon.png">
  <link rel="stylesheet" href="fonts/praxis-fonts.css">
  <style>
{SHARED_CSS}
  </style>
</head>
<body>

  <!-- STICKY HEADER (ZEIGEVERSION) -->
  <header class="site-header" data-section="header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link" aria-label="Praxis für Psychologie und Autogenes Training Startseite">
        <img src="images/logo-praxis.png" alt="Emblem Praxis für Psychologie und Autogenes Training Lisa Schoch" class="brand-logo-mark" width="44" height="44" data-slot="brand_logo">
        <div class="brand-text">
          <span class="brand-name" data-slot="brand_name">Praxis für Psychologie</span>
          <span class="brand-sub" data-slot="brand_sub">Autogenes Training · Lisa Schoch</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="nav-link {nav_start}" data-nav-href="index.html">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#166534"/></svg>
          <span>Startseite</span>
        </a>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="leistungen.html" onclick="wpOpenBlueprintModal('Angebot, Methoden &amp; Tarif im Detail', 'Autogenes Training (EMR-zertifiziert), Psychologische Beratung (SgPH), Kinder &amp; Jugendliche sowie Tarif CHF 144.— / Std.', 'Lisa Schoch · Reinach BL')">
          <span>Angebot</span>
        </button>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="referenzen.html" onclick="wpOpenBlueprintModal('Themenfelder &amp; Praxis-Einblicke', 'Stressregulation, erholsamer Schlaf, Lebensübergänge sowie Unterstützung bei Schul- und Prüfungsdruck', 'Lisa Schoch')">
          <span>Einblicke</span>
        </button>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="ueber-uns.html" onclick="wpOpenBlueprintModal('Über Lisa Schoch, Haltung &amp; 5 Sprachen', 'Dipl. psychologische Beraterin SgPH, Dipl. Lehrerin für Autogenes Training, EMR-Anerkennung &amp; Beratung in DE/FR/IT/EN/ES', 'Lisa Schoch')">
          <span>Über mich</span>
        </button>
        <a href="kontakt.html" class="nav-link {nav_kontakt}" data-nav-href="kontakt.html">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#166534"/></svg>
          <span>Kontakt</span>
        </a>
      </nav>

      <div class="header-actions">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" data-slot="header_cta">
          <span>Termin anfragen</span>
          {SVG_ARROW}
        </a>
        <button type="button" class="mobile-toggle" id="mobileMenuBtn" aria-label="Menü öffnen" onclick="wpToggleMobileMenu()">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
      </div>
    </div>
  </header>

  <div class="mobile-drawer" id="mobileDrawer">
    <a href="index.html" onclick="wpCloseMobileMenu()">Startseite (Ausgearbeitet)</a>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Angebot, Methoden &amp; Tarif im Detail', 'Autogenes Training (EMR), Psychologische Beratung (SgPH), Kinder &amp; Jugendliche', 'Lisa Schoch')">
      <span>Angebot</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Themenfelder &amp; Praxis-Einblicke', 'Typische Anliegen aus Alltag, Beruf, Schlaf &amp; Familie', 'Lisa Schoch')">
      <span>Einblicke</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Über Lisa Schoch, Haltung &amp; 5 Sprachen', 'Qualifikationen SgPH &amp; EMR, Beratung in DE, FR, IT, EN und ES', 'Lisa Schoch')">
      <span>Über mich</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <a href="kontakt.html" onclick="wpCloseMobileMenu()">Kontakt &amp; 3-Schritte-Terminanfrage (Ausgearbeitet)</a>
  </div>

  <main>
{body_html}
  </main>

  <!-- FOOTER (ZEIGEVERSION) -->
  <footer class="site-footer" data-section="footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
            <img src="images/logo-praxis.png" alt="Praxis Emblem Lisa Schoch" width="44" height="44" class="brand-logo-mark" loading="lazy" decoding="async">
            <div>
              <div style="font-family:var(--font-display);font-weight:600;font-size:0.98rem;color:var(--text-main);">Praxis für Psychologie</div>
              <div style="font-size:0.74rem;font-weight:700;color:var(--primary-text);text-transform:uppercase;letter-spacing:0.04em;">und Autogenes Training</div>
            </div>
          </div>
          <p style="font-size:0.87rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;" data-slot="footer_about">
            Lisa Schoch · Dipl. psychologische Beraterin SgPH und Dipl. Lehrerin für Autogenes Training (EMR-zertifiziert) in 4153 Reinach BL.
          </p>
          <div style="font-size:0.84rem;color:var(--text-main);font-weight:600;">
            Zihlackerstrasse 4 · CH-4153 Reinach BL
          </div>
        </div>

        <div>
          <div class="footer-title">In dieser Vorschau aktiv</div>
          <ul class="footer-list">
            <li><a href="index.html">Startseite mit allen 3 Schwerpunkten</a></li>
            <li><a href="index.html#projektberater">Interaktiver Begleitungs-Wegweiser</a></li>
            <li><a href="kontakt.html">3-Schritte Terminanfrage</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Detailseiten im Ausbau</div>
          <ul class="footer-list">
            <li><button type="button" onclick="wpOpenBlueprintModal('Angebot, Methoden &amp; Tarif', 'Autogenes Training (EMR), Psychologische Beratung (SgPH) &amp; Kinder/Jugendliche', 'Lisa Schoch')">Angebot &amp; Tarif (CHF 144.—)</button></li>
            <li><button type="button" onclick="wpOpenBlueprintModal('Themenfelder &amp; Praxis-Einblicke', 'Beispiele aus Stressregulation, Schlaf, Lebensphasen &amp; Familie', 'Lisa Schoch')">Einblicke &amp; Themenfelder</button></li>
            <li><button type="button" onclick="wpOpenBlueprintModal('Über Lisa Schoch', 'Qualifikationen SgPH/EMR, 5 Sprachen &amp; Praxisraum Reinach BL', 'Lisa Schoch')">Über Lisa Schoch</button></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Direktkontakt</div>
          <ul class="footer-list">
            <li><a href="tel:+41797734412">{SVG_PHONE}<span>079 773 44 12</span></a></li>
            <li><a href="mailto:lisa.schoch@bluewin.ch">{SVG_MAIL}<span>lisa.schoch@bluewin.ch</span></a></li>
            <li><a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Termin anfragen</a></li>
            <li><button type="button" onclick="wpOpenImpressumModal()">Impressum &amp; Datenschutz</button></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 Praxis für Psychologie und Autogenes Training · Lisa Schoch, 4153 Reinach BL.</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Termin vereinbaren</a>
          <button type="button" onclick="wpOpenImpressumModal()" style="background:none;border:none;color:var(--text-body);cursor:pointer;font-family:inherit;font-size:0.82rem;min-height:34px;">Datenschutzerklärung</button>
        </div>
      </div>
    </div>
  </footer>

{render_blueprint_modal()}
{render_impressum_modal()}
{COMMON_UI_JS}
</body>
</html>"""


def render_home_body(is_v2: bool = False) -> str:
    pillar1_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Autogenes Training (EMR-zertifiziert)\', \'Aufbau der Grundstufe, Selbstregulation im Alltag &amp; Kostenbeteiligung über Zusatzversicherung\', \'Lisa Schoch\')"><span>Mehr zum Autogenen Training</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="leistungen.html#autogenes-training" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Mehr zum Autogenen Training</span>{SVG_ARROW}</a>'
    )
    pillar2_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Psychologische Beratung &amp; Begleitung (SgPH)\', \'Lösungsorientierte Einzelgespräche bei Belastung, Lebensübergängen und Entscheidungen\', \'Lisa Schoch\')"><span>Mehr zur Beratung</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="leistungen.html#psychologische-beratung" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Mehr zur Beratung</span>{SVG_ARROW}</a>'
    )
    pillar3_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Begleitung für Kinder, Jugendliche &amp; Familien\', \'Einfühlsame Unterstützung für Babys, Kleinkinder, Schulkinder und Jugendliche\', \'Lisa Schoch\')"><span>Angebot für Familien</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="leistungen.html#kinder-jugendliche" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Angebot für Familien</span>{SVG_ARROW}</a>'
    )
    about_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpOpenBlueprintModal(\'Über Lisa Schoch · Reinach BL\', \'Dipl. psychologische Beraterin SgPH, Dipl. Lehrerin für Autogenes Training &amp; 5 Sprachen\', \'Lisa Schoch\')"><span>Mehr über Lisa Schoch</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="ueber-uns.html" class="btn-cta btn-cta-outline btn-sm"><span>Mehr über Lisa Schoch</span>{SVG_ARROW}</a>'
    )

    v2_expansion_block = ""
    if is_v2:
        v2_expansion_block = f"""
  <!-- TRANSPARENTE AUSBAU-UEBERSICHT IN DER ZEIGEVERSION -->
  <section class="preview-scope-section" data-section="ausbau-vorschau">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUSBAU ZUR VOLLSTÄNDIGEN PRAXIS-WEBSEITE</div>
        <h2 class="section-title">Drei weitere Unterseiten stehen für den Komplettausbau bereit</h2>
        <p class="section-desc">
          In dieser Zeigeversion erleben Sie bereits die neue Startseite und die interaktive 3-Schritte-Terminanfrage. Im vollen Ausbau ergänzen diese drei Detailseiten Ihren Auftritt:
        </p>
      </div>

      <div class="grid-3">
        <div class="preview-module-card">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 1 · Angebot</span>
              <span class="icon-box">{SVG_WIND}</span>
            </div>
            <h3 class="card-title-1">Methoden, Ablauf &amp; Tarif</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Ausführliche Vorstellung von Autogenem Training (EMR), psychologischer Beratung (SgPH), Familienbegleitung und Krankenkassen-Infos.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Angebot, Methoden &amp; Tarif', 'Autogenes Training (EMR), Psychologische Beratung (SgPH) &amp; transparente Konditionen (CHF 144.— / Std.)', 'Lisa Schoch')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>

        <div class="preview-module-card">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 2 · Einblicke</span>
              <span class="icon-box">{SVG_HEART}</span>
            </div>
            <h3 class="card-title-1">Themenfelder aus dem Alltag</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Diskrete Orientierung zu typischen Anliegen wie Schlaf, Erschöpfung, innerer Unruhe, Neuorientierung und Schulstress bei Kindern.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Themenfelder &amp; Praxis-Einblicke', 'Sechs praxisnahe Anwendungsbereiche für Erwachsene, Jugendliche und Eltern', 'Lisa Schoch')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>

        <div class="preview-module-card">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 3 · Über mich</span>
              <span class="icon-box">{SVG_GLOBE}</span>
            </div>
            <h3 class="card-title-1">Lisa Schoch &amp; Praxis Reinach</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Persönliche Haltung, Diplome (SgPH &amp; Autogenes Training), EMR-Qualitätslabel, Beratung in 5 Sprachen sowie Anreise an die Zihlackerstrasse 4.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Über Lisa Schoch &amp; Praxis Reinach BL', 'Qualifikationen, 5 Behandlungssprachen (DE/FR/IT/EN/ES) &amp; Ausstattung der Praxisräume', 'Lisa Schoch')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>
      </div>
    </div>
  </section>
"""

    return f"""
  <!-- HERO SECTION (SPLIT FRAMED CARD, LIGHT POLARITY #UI-16 S-27 & BASELINE LOCK #UI-02 S-23) -->
  <section class="hero-section" data-section="hero">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker" data-slot="hero_kicker">PRAXIS IN 4153 REINACH BL · LISA SCHOCH</div>
          <h1 class="hero-title" data-slot="hero_title">
            Raum für Klarheit und <span>innere Ruhe.</span>
          </h1>
          <p class="hero-lead" data-slot="hero_lead">
            Herzlich willkommen in der Praxis für Psychologie und Autogenes Training an der Zihlackerstrasse 4 in Reinach BL. Lisa Schoch begleitet Erwachsene, Jugendliche und Kinder vertraulich, ressourcenorientiert und auf Augenhöhe.
          </p>
          <div class="hero-quote-line">
            <span><strong>Persönlich erreichbar:</strong> Montag bis Samstag nach Vereinbarung</span>
            <a href="tel:+41797734412" style="color:var(--primary-text);font-weight:700;">079 773 44 12</a>
          </div>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary" data-slot="hero_cta_primary">
              <span>Termin vereinbaren</span>
              {SVG_ARROW}
            </a>
            <a href="#projektberater" class="btn-cta btn-cta-outline" data-slot="hero_cta_secondary">
              <span>Passendes Angebot finden</span>
            </a>
          </div>
        </div>

        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Dipl. Beraterin SgPH</span>
            <span class="hero-badge-lbl">Fundierte psychologische Begleitung</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">EMR-zertifiziert</span>
            <span class="hero-badge-lbl">Autogenes Training (Zusatzversicherung)</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">5 Sprachen</span>
            <span class="hero-badge-lbl">DE · FR · IT · EN · ES in Reinach BL</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Erwachsene &amp; Kinder</span>
            <span class="hero-badge-lbl">Auch für Jugendliche, Kinder &amp; Babys</span>
          </div>
        </div>
      </div>

      <div class="hero-media-card">
        <img src="images/hero-praxis-reinach.jpg" alt="Ruhiger, heller Gesprächs- und Entspannungsraum der Praxis in Reinach BL" width="1200" height="900" fetchpriority="high" decoding="async" data-slot="hero_image">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--primary-text);">Zihlackerstrasse 4 · 4153 Reinach BL</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Eigene Praxisräume mit Parkplatz &amp; guter ÖV-Anbindung im Birseck</div>
        </div>
      </div>
    </div>
  </section>

  <!-- 3 KERNANGEBOTE (GERAHMTE KARTEN) -->
  <section data-section="kernangebote" id="angebot" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="pillars_kicker">SCHWERPUNKTE DER PRAXIS · INDIVIDUELL ABGESTIMMT</div>
        <h2 class="section-title" data-slot="pillars_title">Drei Wege zu mehr Gelassenheit, Stabilität und Selbstvertrauen</h2>
        <p class="section-desc" data-slot="pillars_desc">
          Jeder Mensch bringt seine eigene Geschichte mit. Gemeinsam wählen wir den Ansatz, der Ihnen oder Ihrem Kind im aktuellen Lebensabschnitt am meisten Halt gibt.
        </p>
      </div>

      <div class="grid-3">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">EMR-Qualitätslabel</span>
              <span class="icon-box">{SVG_WIND}</span>
            </div>
            <h3 class="card-title-1">Autogenes Training</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Bewährte Methode zur tiefen Selbstentspannung. Sie lernen, körperliche Anspannung, innere Unruhe und Schlafprobleme eigenständig im Alltag zu regulieren.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Krankenkassen-anerkannt (EMR / Zusatzversicherung)</span></div>
              <div class="check-item">{SVG_CHECK}<span>Wirksam bei Stress, Erschöpfung &amp; Schlafstörungen</span></div>
            </div>
          </div>
          {pillar1_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Beratung · SgPH</span>
              <span class="icon-box">{SVG_HEART}</span>
            </div>
            <h3 class="card-title-1">Psychologische Beratung</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Vertrauliche Einzelgespräche in belastenden Lebenssituationen, bei beruflichen oder privaten Umbrüchen, Konflikten und persönlichen Entscheidungsfragen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Dipl. psychologische Beraterin SgPH</span></div>
              <div class="check-item">{SVG_CHECK}<span>Klare, ressourcenorientierte Schritte ohne Druck</span></div>
            </div>
          </div>
          {pillar2_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Junge Menschen</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Kinder, Jugendliche &amp; Babys</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Behutsame, altersgerechte Begleitung für Babys, Kleinkinder, Schulkinder und Jugendliche – gemeinsam mit den Eltern und angepasst an das Tempo Ihres Kindes.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Hilfe bei Schulstress, Prüfungsangst &amp; Unruhe</span></div>
              <div class="check-item">{SVG_CHECK}<span>Spielerische Entspannung &amp; Stärkung im Familienalltag</span></div>
            </div>
          </div>
          {pillar3_cta}
        </div>
      </div>
    </div>
  </section>

  <!-- OFFENER SCHWEIZER EDITORIAL-RHYTHMUS (#UI-24 REGEL 3: HAARLINIEN-SPALTEN STATT KAESTCHEN-MONOTONIE) -->
  <section data-section="orientierung" id="orientierung" style="background-color:var(--bg-page);padding-top:12px;">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="steps_kicker">RUHIGER ABLAUF · OHNE HÜRDEN ZUM ERSTGESPRÄCH</div>
        <h2 class="section-title" data-slot="steps_title">So gestaltet sich Ihr Einstieg in der Praxis in Reinach BL</h2>
      </div>

      <div class="grid-3">
        <div class="editorial-col">
          <div>
            <div class="editorial-num">Schritt 01 · Unverbindlicher Kontakt</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Kurze Kontaktaufnahme</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Sie melden sich telefonisch unter 079 773 44 12, per E-Mail oder über die 3-Schritte-Anfrage. Gemeinsam finden wir zeitnah ein passendes Zeitfenster von Montag bis Samstag.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Antwort persönlich durch Lisa Schoch</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Schritt 02 · Ankommen &amp; Klären</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Geschütztes Erstgespräch</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              In ruhiger Atmosphäre an der Zihlackerstrasse 4 schildern Sie Ihr Anliegen. Wir klären Ihre Ziele und besprechen, ob Beratung, Autogenes Training oder eine Kombination sinnvoll ist.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Transparent CHF 144.— pro Stunde</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Schritt 03 · Nachhaltige Stärkung</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Werkzeuge für Ihren Alltag</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Sie nehmen konkrete Impulse und leicht anwendbare Entspannungsübungen mit nach Hause, damit Ruhe und Selbstwirksamkeit im täglichen Leben spürbar wachsen.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Individueller Rhythmus ohne Vertragsbindung</div>
        </div>
      </div>
    </div>
  </section>

{render_advisor_section()}

  <!-- UEBER LISA SCHOCH & OEFFNUNGSZEITEN (ASYMMETRISCHER 7/5 SPLIT) -->
  <section data-section="ueber-praxis" id="ueber-praxis" style="background-color:var(--bg-page);">
    <div class="container split-2-1">
      <div class="content-card">
        <div>
          <div class="section-kicker" data-slot="about_kicker">PERSÖNLICHE BEGLEITUNG · LISA SCHOCH</div>
          <h2 style="font-size:1.68rem;margin-bottom:14px;" data-slot="about_title">Fachliche Fundierung verbunden mit menschlicher Wärme</h2>
          <p style="font-size:0.95rem;color:var(--text-body);margin-bottom:14px;" data-slot="about_text_1">
            Als <strong>Dipl. psychologische Beraterin SgPH</strong> und <strong>Dipl. Lehrerin für Autogenes Training</strong> bietet Lisa Schoch einen verlässlichen, diskreten Ort in Reinach BL, an dem Sie ohne Leistungsdruck durchatmen und neue Perspektiven entwickeln können.
          </p>
          <p style="font-size:0.93rem;color:var(--text-body);margin-bottom:16px;" data-slot="about_text_2">
            Ein besonderer Schwerpunkt liegt auf der Verbindung von klärendem Gespräch und körperlicher Selbstregulation – auf Wunsch in <strong>Deutsch, Französisch, Italienisch, Englisch oder Spanisch</strong>.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span><strong>EMR-Qualitätslabel:</strong> Anerkannte Methode Autogenes Training über viele Zusatzversicherungen</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Alle Generationen:</strong> Erfahrung mit Erwachsenen, Jugendlichen, Kindern, Kleinkindern und Babys</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Gute Erreichbarkeit:</strong> Eigene Praxisräume an der Zihlackerstrasse 4 mit Parkplatz &amp; ÖV-Nähe</span></div>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm"><span>Persönlichen Termin anfragen</span>{SVG_ARROW}</a>
          {about_cta}
        </div>
      </div>

      <div class="hours-aside-panel">
        <div>
          <div class="section-kicker">UNSERE ÖFFNUNGSZEITEN · MONTAG BIS SAMSTAG</div>
          <h2 style="font-size:1.68rem;margin-bottom:14px;">Termine nach Vereinbarung</h2>

          <div class="hours-list">
            <div class="hours-row"><span class="hours-day">Montag</span><span class="hours-time">08:00–19:00 Uhr</span></div>
            <div class="hours-row"><span class="hours-day">Dienstag</span><span class="hours-time">08:00–12:00 Uhr</span></div>
            <div class="hours-row"><span class="hours-day">Mittwoch</span><span class="hours-time">08:00–18:00 Uhr</span></div>
            <div class="hours-row"><span class="hours-day">Donnerstag</span><span class="hours-time">13:00–18:00 Uhr</span></div>
            <div class="hours-row"><span class="hours-day">Freitag</span><span class="hours-time">13:00–18:00 Uhr</span></div>
            <div class="hours-row"><span class="hours-day">Samstag</span><span class="hours-time">09:00–12:00 Uhr</span></div>
            <div class="hours-row"><span class="hours-day">Sonntag</span><span class="hours-time" style="color:var(--text-muted);">Geschlossen</span></div>
          </div>
        </div>

        <div style="padding-top:12px;border-top:1px solid var(--border-strong);font-size:0.84rem;color:var(--text-body);display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
          <strong>Direkt:</strong>
          <a href="tel:+41797734412" class="inline-touch-link" style="color:var(--primary-text);font-weight:700;">079 773 44 12</a>
          <span>·</span>
          <a href="mailto:lisa.schoch@bluewin.ch" class="inline-touch-link" style="color:var(--primary-text);font-weight:600;">lisa.schoch@bluewin.ch</a>
        </div>
      </div>
    </div>
  </section>

{v2_expansion_block}
{render_acp_bridge_sections(is_v2=is_v2)}
{render_faqs_section()}
"""


V1_LEISTUNGEN_BODY = f"""
  <!-- HERO ANGEBOT -->
  <section class="hero-section" data-section="hero-leistungen">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">ANGEBOT, METHODEN &amp; TARIF · REINACH BL</div>
          <h1 class="hero-title">Psychologische Beratung und <span>Autogenes Training im Einklang.</span></h1>
          <p class="hero-lead">
            Ob Sie eine nachhaltige Entspannungsmethode erlernen möchten, in einer anspruchsvollen Lebenslage Klarheit suchen oder Ihr Kind stärken wollen: Alle Angebote werden individuell auf Ihre Situation abgestimmt.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary"><span>Erstgespräch vereinbaren</span>{SVG_ARROW}</a>
            <a href="#tarif" class="btn-cta btn-cta-outline"><span>Tarif &amp; Krankenkasse</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">CHF 144.— / 60 Min.</span>
            <span class="hero-badge-lbl">Klare Konditionen per Rechnung oder Bar</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">EMR-Anerkennung</span>
            <span class="hero-badge-lbl">Zusatzversicherung bei Autogenem Training</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/atmosphaere-autogenes-training.jpg" alt="Ruhige Atmosphäre für Autogenes Training und Beratung in Reinach BL" width="1200" height="800" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Individuelle Einzelbegleitung</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">In Deutsch, Französisch, Italienisch, Englisch &amp; Spanisch</div>
        </div>
      </div>
    </div>
  </section>

  <!-- DETAIL-ANGEBOTE -->
  <section data-section="leistungen-detail" id="autogenes-training" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">DREI FACHBEREICHE · PERSÖNLICH BEGLEITET DURCH LISA SCHOCH</div>
        <h2 class="section-title">Unsere Begleitungsangebote im Überblick</h2>
      </div>

      <div class="grid-2">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Schwerpunkt 01 · EMR-zertifiziert</span>
              <span class="icon-box">{SVG_WIND}</span>
            </div>
            <h3 class="card-title-1">Autogenes Training (Grund- &amp; Vertiefungsstufe)</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Das von Prof. J. H. Schultz entwickelte Autogene Training gehört zu den bestuntersuchten Entspannungsverfahren Europas. Über innerlich gesprochene Formeln lernen Sie, Ruhe-, Schwere- und Wärmereaktionen gezielt auszulösen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Abbau von chronischem Stress, Nervosität und innerer Anspannung</span></div>
              <div class="check-item">{SVG_CHECK}<span>Förderung von erholsamem Ein- und Durchschlafen</span></div>
              <div class="check-item">{SVG_CHECK}<span>Linderung spannungsbedingter Kopf-, Nacken- oder Magenbeschwerden</span></div>
              <div class="check-item">{SVG_CHECK}<span>Kurze Übungssequenzen (3–5 Minuten), die überall im Alltag funktionieren</span></div>
            </div>
          </div>
          <a href="kontakt.html?thema=autogenes" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Autogenes Training anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" id="psychologische-beratung">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Schwerpunkt 02 · Dipl. SgPH</span>
              <span class="icon-box">{SVG_HEART}</span>
            </div>
            <h3 class="card-title-1">Psychologische Beratung &amp; Lebensbegleitung</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Manchmal reichen Gespräche im privaten Umfeld nicht mehr aus. Die psychologische Beratung bietet Ihnen einen wertfreien, verschwiegenen Raum, um Gedanken zu sortieren und eigene Stärken wieder zugänglich zu machen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Begleitung in persönlichen Krisen, Trennungen oder Verlustsituationen</span></div>
              <div class="check-item">{SVG_CHECK}<span>Berufliche Überlastung, Abgrenzung und gesunde Selbstfürsorge</span></div>
              <div class="check-item">{SVG_CHECK}<span>Stärkung von Selbstwert, Entscheidungsfähigkeit und innerer Klarheit</span></div>
              <div class="check-item">{SVG_CHECK}<span>Gespräche auf Wunsch in DE, FR, IT, EN oder ES</span></div>
            </div>
          </div>
          <a href="kontakt.html?thema=psychologie" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Beratungsgespräch anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" id="kinder-jugendliche">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Schwerpunkt 03 · Familie</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Begleitung für Kinder, Jugendliche, Kleinkinder &amp; Babys</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Junge Menschen drücken Überforderung oft über Unruhe, Rückzug, Bauchschmerzen oder Schlafprobleme aus. Mit altersgerechten Gesprächen und fantasievollen Entspannungsformen finden Kinder zurück in ihre natürliche Sicherheit.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Schul- und Prüfungsangst, Konzentrationsdruck und Selbstvertrauen</span></div>
              <div class="check-item">{SVG_CHECK}<span>Einschlafschwierigkeiten und emotionale Unruhe bei Kindern &amp; Babys</span></div>
              <div class="check-item">{SVG_CHECK}<span>Vertrauensvoller Einbezug der Eltern für spürbare Entlastung zuhause</span></div>
            </div>
          </div>
          <a href="kontakt.html?thema=kinder" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Termin für Kind oder Familie</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" id="tarif">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Konditionen &amp; EMR</span>
              <span class="icon-box">{SVG_SHIELD}</span>
            </div>
            <h3 class="card-title-1">Tarif, Abrechnung &amp; Krankenkassen-Anerkennung</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Klare und nachvollziehbare Rahmenbedingungen schaffen Ruhe von Anfang an. Es besteht keine Mindestanzahl an Sitzungen – Sie bestimmen Tempo und Dauer der Begleitung jederzeit mit.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span><strong>Stundenansatz:</strong> CHF 144.— pro Sitzung (60 Minuten)</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Zahlungsarten:</strong> Bequem per Rechnung oder Barzahlung</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Zusatzversicherung:</strong> EMR-zertifiziert für Autogenes Training (bitte kurz vorab bei Ihrer Kasse klären)</span></div>
            </div>
          </div>
          <a href="kontakt.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Unverbindlich nachfragen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>
"""


V1_REFERENZEN_BODY = f"""
  <!-- HERO EINBLICKE & THEMENFELDER -->
  <section class="hero-section" data-section="hero-referenzen">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">PRAXIS-EINBLICKE &amp; THEMENFELDER · DISKRET &amp; ALLTAGSNAH</div>
          <h1 class="hero-title">Typische Anliegen aus dem <span>Praxisalltag in Reinach BL.</span></h1>
          <p class="hero-lead">
            Schweigepflicht und Diskretion stehen an oberster Stelle. Statt persönlicher Klientendaten zeigen wir Ihnen hier sechs typische Lebenssituationen, in denen psychologische Beratung und Autogenes Training spürbar unterstützen.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary"><span>Eigenes Anliegen besprechen</span>{SVG_ARROW}</a>
            <a href="leistungen.html" class="btn-cta btn-cta-outline"><span>Methoden &amp; Tarif</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">100 % Vertraulich</span>
            <span class="hero-badge-lbl">Geschützter Rahmen ohne Weitergabe</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Alltagstauglich</span>
            <span class="hero-badge-lbl">Übungen für Beruf, Schule &amp; Zuhause</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/atmosphaere-psychologische-beratung.jpg" alt="Ruhiger Gesprächs- und Arbeitsplatz in der Praxis Reinach BL" width="1200" height="800" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Raum für Orientierung</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Zihlackerstrasse 4 · 4153 Reinach BL</div>
        </div>
      </div>
    </div>
  </section>

  <!-- 6 ANWENDUNGSFELDER -->
  <section data-section="themenfelder" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">SECHS TYPISCHE LEBENSSITUATIONEN · ERWACHSENE, JUGENDLICHE &amp; KINDER</div>
        <h2 class="section-title">Wobei Menschen in unserer Praxis Unterstützung finden</h2>
      </div>

      <div class="grid-3">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Themenfeld 01</span><span class="icon-box">{SVG_WIND}</span></div>
            <h3 class="card-title-1">Innere Unruhe &amp; Schlaf</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">Wenn der Kopf am Abend nicht abschaltet: Mit Autogenem Training finden Körper und Gedanken zurück in einen natürlichen Schlafrhythmus.</p>
          </div>
          <a href="kontakt.html?thema=autogenes" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Termin anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-rose">Themenfeld 02</span><span class="icon-box">{SVG_COMPASS}</span></div>
            <h3 class="card-title-1">Berufliche Belastung</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">Hoher Verantwortungsdruck, Erschöpfungssignale und fehlende Pausen frühzeitig erkennen, Grenzen klären und Kraftreserven aufbauen.</p>
          </div>
          <a href="kontakt.html?thema=psychologie" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Termin anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Themenfeld 03</span><span class="icon-box">{SVG_HEART}</span></div>
            <h3 class="card-title-1">Lebensübergänge &amp; Krisen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">Neuorientierung nach Veränderungen in Partnerschaft, Familie oder Lebensplanung mit einem ruhigen, verlässlichen Gegenüber gestalten.</p>
          </div>
          <a href="kontakt.html?thema=psychologie" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Termin anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-amber">Themenfeld 04</span><span class="icon-box">{SVG_BOOK}</span></div>
            <h3 class="card-title-1">Schul- &amp; Prüfungsdruck</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">Kindern und Jugendlichen helfen, Blackouts, Bauchweh und Nervosität vor Prüfungen durch einfache Selbstberuhigung zu überwinden.</p>
          </div>
          <a href="kontakt.html?thema=kinder" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Termin anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-warm">Themenfeld 05</span><span class="icon-box">{SVG_SHIELD}</span></div>
            <h3 class="card-title-1">Psychosomatische Spannung</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">Begleitende Entspannung bei stressbedingten Verspannungen im Nacken, unruhiger Atmung oder nervösen Magen-Darm-Reaktionen.</p>
          </div>
          <a href="kontakt.html?thema=autogenes" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Termin anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Themenfeld 06</span><span class="icon-box">{SVG_GLOBE}</span></div>
            <h3 class="card-title-1">Mehrsprachige Beratung</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">Für mehrsprachige Familien und Expats in der Region Basel: Psychologische Begleitung in Deutsch, Französisch, Italienisch, Englisch oder Spanisch.</p>
          </div>
          <a href="kontakt.html?thema=psychologie" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Termin anfragen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>
"""


V1_UEBER_UNS_BODY = f"""
  <!-- HERO UEBER LISA SCHOCH -->
  <section class="hero-section" data-section="hero-ueber">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">ÜBER LISA SCHOCH · PRAXISLEITUNG IN REINACH BL</div>
          <h1 class="hero-title">Zuhören, stärken und <span>Wege in die eigene Balance öffnen.</span></h1>
          <p class="hero-lead">
            In meiner Praxis an der Zihlackerstrasse 4 in Reinach BL verbinde ich psychologische Beratung (SgPH) mit der tiefen, alltagstauglichen Wirkung des Autogenen Trainings – für Erwachsene ebenso wie für Kinder und Jugendliche.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary"><span>Persönlich Kontakt aufnehmen</span>{SVG_ARROW}</a>
            <a href="tel:+41797734412" class="btn-cta btn-cta-outline">{SVG_PHONE}<span>079 773 44 12</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">SgPH &amp; EMR</span>
            <span class="hero-badge-lbl">Geprüfte Diplome &amp; Qualitätsregister</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">DE · FR · IT · EN · ES</span>
            <span class="hero-badge-lbl">Beratung in fünf Sprachen</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/praxis-aquarell-motiv.jpg" alt="Originales Aquarell-Emblem der Praxis für Psychologie und Autogenes Training Lisa Schoch" width="960" height="720" fetchpriority="high" decoding="async" data-slot="founder_image">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Praxis-Symbol · Mensch in Balance</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Lisa Schoch · Zihlackerstrasse 4, 4153 Reinach BL</div>
        </div>
      </div>
    </div>
  </section>

  <!-- QUALIFIKATIONEN & PRAXISRAUM -->
  <section data-section="qualifikationen" style="background-color:var(--bg-page);">
    <div class="container grid-2">
      <div class="content-card card-accent-top">
        <div>
          <div class="card-badge-row">
            <span class="meta-badge">Ausbildung &amp; Anerkennung</span>
            <span class="icon-box">{SVG_SHIELD}</span>
          </div>
          <h2 style="font-size:1.45rem;margin-bottom:12px;">Qualifikationen &amp; Arbeitsweise</h2>
          <p style="font-size:0.91rem;color:var(--text-body);margin-bottom:12px;">
            Eine vertrauensvolle Beziehung auf Augenhöhe bildet das Fundament jeder Begleitung. Gemeinsam richten wir den Blick nicht nur auf das, was belastet, sondern vor allem auf Ihre vorhandenen Kräfte und Möglichkeiten.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span><strong>Dipl. psychologische Beraterin SgPH</strong> (dipl. psychologische Begleiterin)</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Dipl. Lehrerin für Autogenes Training</strong> mit Einzel- und Alltagsschulung</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>EMR-zertifiziert:</strong> ErfahrungsMedizinisches Register für Autogenes Training</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Fünf Sprachen:</strong> Deutsch, Französisch, Italienisch, Englisch und Spanisch</span></div>
          </div>
        </div>
        <a href="leistungen.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Alle Angebote &amp; Konditionen</span>{SVG_ARROW}</a>
      </div>

      <div class="content-card card-accent-top">
        <div>
          <div class="card-badge-row">
            <span class="meta-badge meta-badge-amber">Standort Reinach BL</span>
            <span class="icon-box">{SVG_PIN}</span>
          </div>
          <h2 style="font-size:1.45rem;margin-bottom:12px;">Praxisräume &amp; Erreichbarkeit</h2>
          <p style="font-size:0.91rem;color:var(--text-body);margin-bottom:12px;">
            Die Praxis befindet sich in einem ruhigen Quartier an der <strong>Zihlackerstrasse 4 in 4153 Reinach BL</strong> und ist aus dem gesamten Birseck (Arlesheim, Münchenstein, Dornach, Aesch, Therwil) sowie aus Basel rasch erreichbar.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span>Eigene, helle Praxisräume mit Patiententoilette</span></div>
            <div class="check-item">{SVG_CHECK}<span>Eigene Parkplätze direkt bei der Praxis vorhanden</span></div>
            <div class="check-item">{SVG_CHECK}<span>Gut erreichbar mit öffentlichem Verkehr (Tram 11 und Buslinien in Reinach)</span></div>
            <div class="check-item">{SVG_CHECK}<span>Flexible Terminfenster von Montagmorgen bis Samstagmittag</span></div>
          </div>
        </div>
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Anfahrt &amp; Terminvereinbarung</span>{SVG_ARROW}</a>
      </div>
    </div>
  </section>
"""


def render_contact_body(client_slug: str, source_page: str) -> str:
    return f"""
  <!-- KONTAKT & 3-SCHRITTE SMART-TERMINANFRAGE -->
  <section data-section="kontakt-formular" id="kontakt" style="background-color:var(--bg-page);padding-top:52px;">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="contact_kicker">KONTAKT &amp; TERMINVEREINBARUNG · 4153 REINACH BL</div>
        <h1 class="section-title" style="font-size:clamp(1.9rem,3.1vw,2.55rem);" data-slot="contact_title">Persönlich für Sie da – telefonisch, schriftlich oder in drei kurzen Schritten</h1>
        <p class="section-desc" data-slot="contact_desc">
          Kontaktieren Sie Lisa Schoch direkt oder nutzen Sie die geführte Terminanfrage. Ihre Angaben werden vertraulich behandelt.
        </p>
      </div>

      <div class="contact-layout">
        <!-- LINKE SPALTE: DIREKTKONTAKT & OEFFNUNGSZEITEN -->
        <div class="contact-info-panel">
          <div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <img src="images/logo-praxis.png" alt="Emblem Praxis Lisa Schoch" width="48" height="48" style="width:48px;height:48px;border-radius:8px;object-fit:cover;flex-shrink:0;border:1px solid var(--primary-border);" loading="lazy" decoding="async">
              <div>
                <div style="font-family:var(--font-display);font-size:1.12rem;font-weight:600;color:var(--text-main);">Lisa Schoch</div>
                <div style="font-size:0.78rem;color:var(--primary-text);font-weight:700;">Dipl. psych. Beraterin SgPH · Autogenes Training</div>
              </div>
            </div>

            <div class="contact-direct-list">
              <div class="contact-direct-item">
                <div class="contact-direct-role">Telefon &amp; Rückruf</div>
                <div class="contact-direct-person"><a href="tel:+41797734412" style="color:var(--primary-text);">+41 79 773 44 12</a></div>
                <div class="contact-direct-links">Während Sitzungen bitte kurz auf die Combox sprechen</div>
              </div>

              <div class="contact-direct-item">
                <div class="contact-direct-role">E-Mail</div>
                <div class="contact-direct-person"><a href="mailto:lisa.schoch@bluewin.ch" style="color:var(--primary-text);">lisa.schoch@bluewin.ch</a></div>
                <div class="contact-direct-links">Persönliche Antwort für Terminvorschläge</div>
              </div>

              <div class="contact-direct-item">
                <div class="contact-direct-role">Praxisadresse &amp; Anreise</div>
                <div class="contact-direct-person">Zihlackerstrasse 4 · 4153 Reinach BL</div>
                <div class="contact-direct-links">Eigene Parkplätze · Tram 11 &amp; Bus in Gehdistanz</div>
              </div>
            </div>

            <div style="margin-top:20px;">
              <div style="font-family:var(--font-sans);font-size:0.76rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--primary-text);margin-bottom:8px;">Öffnungszeiten</div>
              <div class="hours-list">
                <div class="hours-row"><span class="hours-day">Montag</span><span class="hours-time">08:00–19:00 Uhr</span></div>
                <div class="hours-row"><span class="hours-day">Dienstag</span><span class="hours-time">08:00–12:00 Uhr</span></div>
                <div class="hours-row"><span class="hours-day">Mittwoch</span><span class="hours-time">08:00–18:00 Uhr</span></div>
                <div class="hours-row"><span class="hours-day">Donnerstag</span><span class="hours-time">13:00–18:00 Uhr</span></div>
                <div class="hours-row"><span class="hours-day">Freitag</span><span class="hours-time">13:00–18:00 Uhr</span></div>
                <div class="hours-row"><span class="hours-day">Samstag</span><span class="hours-time">09:00–12:00 Uhr</span></div>
                <div class="hours-row"><span class="hours-day">Sonntag</span><span class="hours-time" style="color:var(--text-muted);">Geschlossen</span></div>
              </div>
            </div>
          </div>

          <div style="padding-top:14px;border-top:1px solid var(--border-subtle);font-size:0.82rem;color:var(--text-muted);">
            Stundenansatz CHF 144.— · EMR-zertifiziert für Autogenes Training · Sprachen: DE, FR, IT, EN, ES
          </div>
        </div>

        <!-- RECHTE SPALTE: 3-SCHRITTE SMART-TERMINANFRAGE (#UI-23 WebMCP + #UI-25 Single-Bar Endowed Progress) -->
        <div class="wizard-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div>
                <div class="section-kicker" style="margin-bottom:4px;">GEFÜHRTE TERMINANFRAGE · REINACH BL</div>
                <h2 style="font-size:1.34rem;font-weight:600;" id="wpWizardTitle">Welches Angebot interessiert Sie?</h2>
              </div>
              <span class="meta-badge" id="wpActiveAssigneeBadge">Praxis Lisa Schoch</span>
            </div>

            <!-- #UI-25: Genau eine ruhige Fortschritts-Linie mit ehrlichem Startvorsprung -->
            <div class="wp-progress-wrap" aria-live="polite">
              <div class="wp-progress-meta">
                <span id="wpProgressStepLabel">Anliegen vorausgewählt · Noch 2 kurze Angaben</span>
                <span id="wpProgressPctLabel">Schritt 1 von 3</span>
              </div>
              <div class="wp-progress-track">
                <div class="wp-progress-fill" id="wpProgressFill" style="width:34%;"></div>
              </div>
            </div>

            <form id="isContactForm" onsubmit="return wpSubmitIsLead(event)" novalidate toolname="termin_anfrage_vorbereiten" tooldescription="Bereitet eine vertrauliche Terminanfrage bei der Praxis für Psychologie und Autogenes Training (Lisa Schoch, 4153 Reinach BL) zur Prüfung durch die Besucherin oder den Besucher vor.">
              <div style="display:none;" aria-hidden="true">
                <label for="wpHoneypot">Website URL</label>
                <input type="text" id="wpHoneypot" name="website_url" tabindex="-1" autocomplete="off" form="wpTrapDetached">
              </div>

              <!-- SCHRITT 1: ANLIEGEN WAEHLEN -->
              <div class="wp-step-pane active" id="wpStep1">
                <div class="wp-role-grid" id="wpTopicGrid">
                  <button type="button" class="wp-role-tile selected" data-topic="Autogenes Training (EMR-zertifiziert)" onclick="wpSelectIsTopic('Autogenes Training (EMR-zertifiziert)', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_WIND}</span>
                      <span class="wp-role-title">Autogenes Training</span>
                    </div>
                    <span class="wp-role-desc">Stressregulation, innere Ruhe &amp; erholsamer Schlaf (EMR-zertifiziert)</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Psychologische Beratung & Begleitung (SgPH)" onclick="wpSelectIsTopic('Psychologische Beratung & Begleitung (SgPH)', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_HEART}</span>
                      <span class="wp-role-title">Psychologische Beratung</span>
                    </div>
                    <span class="wp-role-desc">Einzelgespräch bei Belastung, Lebensphasen &amp; Entscheidungen (SgPH)</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Begleitung für Kinder, Jugendliche & Babys" onclick="wpSelectIsTopic('Begleitung für Kinder, Jugendliche & Babys', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_USERS}</span>
                      <span class="wp-role-title">Kinder &amp; Jugendliche</span>
                    </div>
                    <span class="wp-role-desc">Einfühlsame Unterstützung für Babys, Kinder, Jugendliche &amp; Eltern</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Allgemeine Frage & kurzes Kennenlernen" onclick="wpSelectIsTopic('Allgemeine Frage & kurzes Kennenlernen', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_CALENDAR}</span>
                      <span class="wp-role-title">Allgemeine Terminfrage</span>
                    </div>
                    <span class="wp-role-desc">Rückruf zur Klärung von Ablauf, Sprache oder Zusatzversicherung</span>
                  </button>
                </div>

                <div class="wizard-nav-row" style="justify-content:flex-end;">
                  <button type="button" class="btn-cta btn-cta-primary" onclick="wpGoStep(2)">
                    <span>Weiter zu Wunschzeit &amp; Sprache</span>
                    {SVG_ARROW}
                  </button>
                </div>
              </div>

              <!-- SCHRITT 2: ZEITFENSTER & SPRACHE -->
              <div class="wp-step-pane" id="wpStep2">
                <div class="form-grid-2" style="margin-bottom:16px;">
                  <div class="form-field">
                    <label class="form-label" for="wpPrefTime">Bevorzugtes Zeitfenster</label>
                    <select id="wpPrefTime" name="preferred_time" class="form-select">
                      <option value="Flexibel nach Vereinbarung">Flexibel nach Vereinbarung</option>
                      <option value="Vormittag (Mo, Di, Mi oder Sa)">Vormittag (Mo, Di, Mi oder Sa)</option>
                      <option value="Nachmittag (Mo, Mi, Do oder Fr)">Nachmittag (Mo, Mi, Do oder Fr)</option>
                      <option value="Montagabend (bis 19:00 Uhr)">Montagabend (bis 19:00 Uhr)</option>
                      <option value="Samstagvormittag (09:00–12:00 Uhr)">Samstagvormittag (09:00–12:00 Uhr)</option>
                    </select>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="wpPrefLang">Gewünschte Gesprächssprache</label>
                    <select id="wpPrefLang" name="preferred_language" class="form-select">
                      <option value="Deutsch">Deutsch</option>
                      <option value="Französisch">Französisch (Français)</option>
                      <option value="Italienisch">Italienisch (Italiano)</option>
                      <option value="Englisch">Englisch (English)</option>
                      <option value="Spanisch">Spanisch (Español)</option>
                    </select>
                  </div>
                </div>

                <div class="form-field" style="margin-bottom:16px;">
                  <label class="form-label" for="contactMessage">Kurzer Hinweis zu Ihrem Anliegen (optional)</label>
                  <textarea id="contactMessage" name="message" class="form-textarea" placeholder="Zum Beispiel gewünschte Wochentage oder ein kurzer Stichwort-Hinweis (vertrauliche Details besprechen wir persönlich in der Praxis)."></textarea>
                </div>

                <div class="wizard-nav-row">
                  <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpGoStep(1)"><span>Zurück</span></button>
                  <button type="button" class="btn-cta btn-cta-primary" onclick="wpGoStep(3)">
                    <span>Weiter zu Ihren Kontaktdaten</span>
                    {SVG_ARROW}
                  </button>
                </div>
              </div>

              <!-- SCHRITT 3: KONTAKTDATEN -->
              <div class="wp-step-pane" id="wpStep3">
                <div class="form-grid-2" style="margin-bottom:14px;">
                  <div class="form-field">
                    <label class="form-label" for="contactName">Vor- und Nachname *</label>
                    <input type="text" id="contactName" name="name" autocomplete="name" class="form-input" placeholder="z. B. Claudia Meier" required>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="contactPhone">Telefonnummer für Rückruf *</label>
                    <input type="tel" id="contactPhone" name="tel" autocomplete="tel" class="form-input" placeholder="z. B. 079 123 45 67" required>
                  </div>
                </div>

                <div class="form-grid-2" style="margin-bottom:14px;">
                  <div class="form-field">
                    <label class="form-label" for="contactEmail">E-Mail-Adresse *</label>
                    <input type="email" id="contactEmail" name="email" autocomplete="email" class="form-input" placeholder="name@beispiel.ch" required>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="contactPlz">Wohnort / PLZ (optional)</label>
                    <input type="text" id="contactPlz" name="postal-code" autocomplete="postal-code" class="form-input" placeholder="z. B. 4153 Reinach BL">
                  </div>
                </div>

                <div id="wpFormError" role="alert" style="display:none;padding:11px 14px;margin-bottom:12px;border-radius:4px;background-color:#FEE2E2;color:#991B1B;font-size:0.85rem;font-weight:600;"></div>

                <p style="font-size:0.79rem;color:var(--text-muted);margin-bottom:12px;">
                  Mit dem Absenden werden Ihre Angaben vertraulich zur Terminvereinbarung übermittelt. Es gilt das Schweizer Datenschutzgesetz (revDSG).
                </p>

                <div class="wizard-nav-row">
                  <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpGoStep(2)"><span>Zurück</span></button>
                  <button type="submit" class="btn-cta btn-cta-primary" id="wpSubmitBtn">
                    <span id="wpSubmitBtnText">Terminanfrage absenden</span>
                    {SVG_ARROW}
                  </button>
                </div>
              </div>
            </form>

            <!-- ABSCHLUSS / DANKE SCREEN (#UI-25 Regel 5: Nachfolgeschritt vorgefuellt) -->
            <div class="wp-success-box" id="wpSuccessBox" aria-live="polite">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="icon-box" style="background-color:var(--green-soft);color:var(--green-ok);border-color:rgba(22,101,52,0.28);">{SVG_CHECK}</span>
                <div>
                  <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--green-ok);">1. Anfrage übermittelt · 2. Persönliche Rückmeldung folgt</div>
                  <h3 style="font-size:1.22rem;">Herzlichen Dank für Ihre Terminanfrage</h3>
                </div>
              </div>
              <p style="font-size:0.90rem;color:var(--text-body);">
                Ihre Angaben wurden unter der Referenz <strong id="wpResRef">#WP-2026</strong> für <strong id="wpResAssigned">Lisa Schoch</strong> vorbereitet (<span id="wpResChannels">Zusammenfassung erstellt</span>).
              </p>
              <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <a href="#" id="wpResPdfBtn" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="display:none;"><span>Anfrage-Blatt (PDF) öffnen</span></a>
                <a href="index.html" class="btn-cta btn-cta-primary btn-sm"><span>Zurück zur Startseite</span></a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <script>
    var wpIsState = {{
      step: 1,
      topic: 'Autogenes Training (EMR-zertifiziert)'
    }};

    function wpGoStep(n) {{
      wpIsState.step = n;
      for (var i = 1; i <= 3; i++) {{
        var p = document.getElementById('wpStep' + i);
        if (p) p.classList.toggle('active', i === n);
      }}
      var fill = document.getElementById('wpProgressFill');
      var lbl = document.getElementById('wpProgressStepLabel');
      var pct = document.getElementById('wpProgressPctLabel');
      var title = document.getElementById('wpWizardTitle');
      if (n === 1) {{
        if (fill) fill.style.width = '34%';
        if (lbl) lbl.textContent = 'Anliegen vorausgewählt · Noch 2 kurze Angaben';
        if (pct) pct.textContent = 'Schritt 1 von 3';
        if (title) title.textContent = 'Welches Angebot interessiert Sie?';
      }} else if (n === 2) {{
        if (fill) fill.style.width = '68%';
        if (lbl) lbl.textContent = 'Anliegen gewählt · Nur noch 20 Sekunden';
        if (pct) pct.textContent = 'Schritt 2 von 3';
        if (title) title.textContent = 'Wunschzeitfenster & Gesprächssprache';
      }} else {{
        if (fill) fill.style.width = '100%';
        if (lbl) lbl.textContent = 'Fast geschafft · Kontaktdaten für Rückmeldung';
        if (pct) pct.textContent = 'Schritt 3 von 3';
        if (title) title.textContent = 'Wie darf Lisa Schoch Sie kontaktieren?';
      }}
    }}

    function wpSelectIsTopic(topic, autoAdvance) {{
      wpIsState.topic = topic;
      var tiles = document.querySelectorAll('#wpTopicGrid .wp-role-tile');
      for (var i = 0; i < tiles.length; i++) {{
        tiles[i].classList.toggle('selected', tiles[i].getAttribute('data-topic') === topic);
      }}
      if (autoAdvance) {{
        setTimeout(function() {{ wpGoStep(2); }}, 120);
      }}
    }}

    // WebMCP Sichtbarkeits-Weiche: Schaltet auf Schritt 3 um, falls KI-Agent Pflichtfelder vorbefuellt
    (function() {{
      var s3Inputs = ['contactName', 'contactPhone', 'contactEmail'];
      for (var i = 0; i < s3Inputs.length; i++) {{
        var el = document.getElementById(s3Inputs[i]);
        if (el) {{
          el.addEventListener('input', function() {{
            if (wpIsState.step !== 3) wpGoStep(3);
          }});
        }}
      }}
    }})();

    function wpSubmitIsLead(ev) {{
      if (ev) ev.preventDefault();
      var errBox = document.getElementById('wpFormError');
      if (errBox) errBox.style.display = 'none';

      var hpEl = document.getElementById('wpHoneypot');
      var hp = hpEl ? (hpEl.value || '').trim() : '';
      var name = (document.getElementById('contactName').value || '').trim();
      var phone = (document.getElementById('contactPhone').value || '').trim();
      var email = (document.getElementById('contactEmail').value || '').trim();
      var plz = (document.getElementById('contactPlz').value || '').trim();
      var msg = (document.getElementById('contactMessage').value || '').trim();
      var prefTime = (document.getElementById('wpPrefTime').value || '').trim();
      var prefLang = (document.getElementById('wpPrefLang').value || '').trim();

      if (!name || (!phone && !email)) {{
        wpGoStep(3);
        if (errBox) {{
          errBox.textContent = 'Bitte geben Sie Ihren Namen sowie eine Telefonnummer oder E-Mail-Adresse für die Rückmeldung an.';
          errBox.style.display = 'block';
        }}
        return false;
      }}

      var btn = document.getElementById('wpSubmitBtn');
      var btnTxt = document.getElementById('wpSubmitBtnText');
      if (btn) btn.disabled = true;
      if (btnTxt) btnTxt.textContent = 'Anfrage wird übermittelt...';

      var payload = {{
        client_slug: '{client_slug}',
        source_page: '{source_page}',
        website_url: hp,
        category: wpIsState.topic,
        sparte: wpIsState.topic,
        urgency: prefTime || 'Nach Vereinbarung',
        name: name,
        plz: plz || '4153 Reinach BL',
        phone: phone,
        email: email,
        message: msg || ('Terminanfrage zu ' + wpIsState.topic),
        extra_fields: {{
          'Gewünschtes Zeitfenster': prefTime || 'Flexibel nach Vereinbarung',
          'Gesprächssprache': prefLang || 'Deutsch'
        }},
        self_test_mode: true
      }};

      fetch('/api/lead-submit', {{
        method: 'POST',
        headers: {{ 'Content-Type': 'application/json' }},
        body: JSON.stringify(payload)
      }})
      .then(function(r) {{ return r.json(); }})
      .then(function(res) {{
        if (btn) btn.disabled = false;
        if (btnTxt) btnTxt.textContent = 'Terminanfrage absenden';
        if (!res || !res.ok) {{
          if (errBox) {{
            errBox.textContent = (res && res.error) ? res.error : 'Übermittlung fehlgeschlagen. Bitte rufen Sie direkt 079 773 44 12 an oder schreiben Sie an lisa.schoch@bluewin.ch.';
            errBox.style.display = 'block';
          }}
          return;
        }}
        document.getElementById('isContactForm').style.display = 'none';
        document.getElementById('wpResRef').textContent = res.ref_code || '#WP-2026';
        document.getElementById('wpResAssigned').textContent = res.assigned_to || 'Lisa Schoch (Praxis Reinach BL)';
        var chTxt = 'Termin-Zusammenfassung erstellt';
        if (res.email_sent) chTxt += ' · Bestätigung vorbereitet';
        document.getElementById('wpResChannels').textContent = chTxt;
        var pdfBtn = document.getElementById('wpResPdfBtn');
        if (pdfBtn && res.pdf_url) {{
          pdfBtn.href = res.pdf_url;
          pdfBtn.style.display = 'inline-flex';
        }}
        document.getElementById('wpSuccessBox').classList.add('visible');
      }})
      .catch(function() {{
        if (btn) btn.disabled = false;
        if (btnTxt) btnTxt.textContent = 'Terminanfrage absenden';
        if (errBox) {{
          errBox.textContent = 'Verbindungsfehler. Bitte schreiben Sie direkt an lisa.schoch@bluewin.ch oder rufen Sie 079 773 44 12 an.';
          errBox.style.display = 'block';
        }}
      }});
      return false;
    }}

    (function() {{
      try {{
        var params = new URLSearchParams(window.location.search);
        var t = (params.get('thema') || '').toLowerCase();
        var map = {{
          'autogenes': 'Autogenes Training (EMR-zertifiziert)',
          'psychologie': 'Psychologische Beratung & Begleitung (SgPH)',
          'kinder': 'Begleitung für Kinder, Jugendliche & Babys'
        }};
        if (t && map[t]) {{
          wpSelectIsTopic(map[t], false);
        }}
      }} catch (err) {{}}
    }})();
  </script>
"""


# === 1. VOLLVERSION (preview-praxis/) ===
v1_pages = [
    (
        "index.html",
        "Praxis für Psychologie und Autogenes Training · Lisa Schoch · Reinach BL",
        "Praxis für Psychologie und Autogenes Training in 4153 Reinach BL: Lisa Schoch, Dipl. psychologische Beraterin SgPH & Dipl. Lehrerin für Autogenes Training (EMR-zertifiziert). Beratung in 5 Sprachen.",
        "startseite",
        render_home_body(is_v2=False),
    ),
    (
        "leistungen.html",
        "Angebot, Autogenes Training & Tarif · Praxis Lisa Schoch Reinach BL",
        "Autogenes Training (EMR-zertifiziert), psychologische Beratung (SgPH) sowie Begleitung für Kinder und Jugendliche an der Zihlackerstrasse 4 in 4153 Reinach BL. Tarif CHF 144.— / Std.",
        "leistungen",
        V1_LEISTUNGEN_BODY,
    ),
    (
        "referenzen.html",
        "Themenfelder & Praxis-Einblicke · Praxis für Psychologie Reinach BL",
        "Typische Themenfelder aus dem Praxisalltag in Reinach BL: Schlaf & innere Unruhe, Stressregulation, Lebensübergänge, Schulstress bei Kindern und mehrsprachige Beratung.",
        "referenzen",
        V1_REFERENZEN_BODY,
    ),
    (
        "ueber-uns.html",
        "Über Lisa Schoch · Dipl. psychologische Beraterin SgPH · Reinach BL",
        "Über Lisa Schoch: Dipl. psychologische Beraterin SgPH und Dipl. Lehrerin für Autogenes Training (EMR-zertifiziert) an der Zihlackerstrasse 4 in 4153 Reinach BL. Beratung in DE, FR, IT, EN und ES.",
        "ueber-uns",
        V1_UEBER_UNS_BODY,
    ),
    (
        "kontakt.html",
        "Kontakt & Terminvereinbarung · Praxis Lisa Schoch · 4153 Reinach BL",
        "Termin vereinbaren bei Lisa Schoch, Praxis für Psychologie und Autogenes Training, Zihlackerstrasse 4, 4153 Reinach BL. Telefon 079 773 44 12, Öffnungszeiten Mo–Sa & 3-Schritte-Anfrage.",
        "kontakt",
        render_contact_body(client_slug="praxis", source_page="preview-praxis/kontakt.html"),
    ),
]

for fname, title, desc, nav, body in v1_pages:
    (V1_DIR / fname).write_text(render_v1_shell(fname, title, desc, nav, body), encoding="utf-8")

# === 2. ZEIGEVERSION (preview-praxis-v2/) ===
v2_pages = [
    (
        "index.html",
        "Praxis für Psychologie und Autogenes Training · Reinach BL (Vorschau)",
        "Vorschau-Entwurf für die Praxis für Psychologie und Autogenes Training (Lisa Schoch, Zihlackerstrasse 4, 4153 Reinach BL): Autogenes Training (EMR) & psychologische Beratung (SgPH).",
        "startseite",
        render_home_body(is_v2=True),
    ),
    (
        "kontakt.html",
        "Kontakt & Terminanfrage · Praxis Lisa Schoch Reinach BL (Vorschau)",
        "Geführte 3-Schritte-Terminanfrage und Direktkontakt für die Praxis für Psychologie und Autogenes Training (Lisa Schoch, 4153 Reinach BL).",
        "kontakt",
        render_contact_body(client_slug="praxis-v2", source_page="preview-praxis-v2/kontakt.html"),
    ),
]

for fname, title, desc, nav, body in v2_pages:
    (V2_DIR / fname).write_text(render_v2_shell(fname, title, desc, nav, body), encoding="utf-8")

print(f"SUCCESS: Built {len(v1_pages)} pages in {V1_DIR.name} and {len(v2_pages)} pages in {V2_DIR.name}.")
