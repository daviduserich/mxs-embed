#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Deterministischer Dual-Showcase Generator fuer:
Familiengeschichten · Yvonne Theiler-Amsler (5306 Tegerfelden, Kanton Aargau)
Auftrag: job_familiengeschichten_20261216_195027 (Partnerin: Jenny Ettle / JE-MI)
Quell-URL: https://familiengeschichten.ch/

Erzeugt beide Versionen nach dem 3-Stufen «Source Visual DNA & Design-Sommelier»-Standard (#UI-16):
- Vollversion:  /home/brainuser/workspaces/mxs-embed/preview-familiengeschichten
                Live-URL: https://vorschau.magnet-xs.ch/familiengeschichten-vollversion/ (5 Seiten + Studio Cockpit + Light)
- Zeigeversion: /home/brainuser/workspaces/mxs-embed/preview-familiengeschichten-v2
                Live-URL: https://vorschau.magnet-xs.ch/familiengeschichten-v2/ (Startseite + 3-Schritte Buchbestellung & Nachricht + #wpBlueprintModal)

Regel-Konformitaet:
- UI-LAYOUT-RULES.md (Canary: UI-LAYOUT-2026-V1, #UI-01, #UI-02, #UI-10, #UI-13, #UI-14, #UI-16, #UI-22, #UI-23, #UI-24, #UI-25)
- LANG-KODEX-CH.md (Canary: LANG-CH-2026-V1, 0 Eszett, 0 Satz-Geviertstriche, 0 nackte Ziffer 1, 0 erfundene Telefonnummern/Strassen #LANG-06)
"""

import json
import shutil
from pathlib import Path

BASE_DIR = Path("/home/brainuser/workspaces/mxs-embed")
V1_DIR = BASE_DIR / "preview-familiengeschichten"
V2_DIR = BASE_DIR / "preview-familiengeschichten-v2"
DNA_SRC = BASE_DIR / "visual-dna" / "familiengeschichten" / "source_visual_dna.json"

V1_DIR.mkdir(parents=True, exist_ok=True)
V2_DIR.mkdir(parents=True, exist_ok=True)

if DNA_SRC.exists():
    shutil.copy2(DNA_SRC, V1_DIR / "source_visual_dna.json")
    shutil.copy2(DNA_SRC, V2_DIR / "source_visual_dna.json")

BEFORE_INVENTORY = {
    "source_url": "https://familiengeschichten.ch/",
    "crawled_at": "2026-12-16",
    "company_name": "Familiengeschichten",
    "legal_entity": "Familiengeschichten · Yvonne Theiler-Amsler (Autorin, Tegerfelden)",
    "uid": "",
    "claim": "Es ist nie zu spät, seinem Herzen zu folgen. Geschichten aus dem Leben. Gedanken, die bewegen.",
    "subline": "Persönliche Bücher, Gedankenwelten und Einblicke aus zwölf Jahren sozialpädagogischer Familienbegleitung in den Niederlanden von Yvonne Theiler-Amsler aus Tegerfelden.",
    "address": {
        "street": "",
        "zip": "5306",
        "city": "Tegerfelden",
        "canton": "AG",
        "country": "Schweiz",
    },
    "contact": {
        "email": "yvonne@familiengeschichten.ch",
        "phone_primary": "",
        "phone_display": "",
        "instagram": "https://www.instagram.com/familiengeschichten.story/",
        "linkedin": "https://www.linkedin.com/in/yvonne-theiler-amsler-a245052b1/",
        "bod_shop": "https://buchshop.bod.ch/eintauchen-in-andere-lebenswelten-yvonne-theiler-amsler-9783696331917",
        "book_1": "Eintauchen in andere Lebenswelten (Taschenbuch, 308 Seiten, ISBN 978-3-696-39585-8, CHF 24.— inkl. Versandkosten & E-Book)",
    },
    "team": [
        {
            "name": "Yvonne Theiler-Amsler",
            "role": "Autorin · Sozialpädagogin BSc ZHAW & Erwachsenenbildnerin",
            "phone": "",
            "phone_href": "",
            "image": "images/yvonne-theiler-portrait.jpg",
            "qualification": "Bachelor Soziale Arbeit (ZHAW) · Erwachsenenbildnerin & Gordon-Trainerin · 12 Jahre Familienbegleitung (SPF) in Zeeland",
            "bio": "Yvonne Theiler-Amsler (Jahrgang 1960) ist Mutter von drei erwachsenen Kindern, Sozialpädagogin und Autorin. Nach dreizehn Jahren in der Provinz Zeeland (Niederlande) und vier Jahren in einem Schweizer Jugendheim entdeckte sie nach ihrer Pensionierung 2024 ihre Leidenschaft für das Schreiben.",
        }
    ],
}

(V1_DIR / "before.json").write_text(json.dumps(BEFORE_INVENTORY, indent=2, ensure_ascii=False), encoding="utf-8")
(V2_DIR / "before.json").write_text(json.dumps(BEFORE_INVENTORY, indent=2, ensure_ascii=False), encoding="utf-8")

for target_dir, slug_val, pub_slug, is_v2 in [
    (V1_DIR, "preview-familiengeschichten", "familiengeschichten-vollversion", False),
    (V2_DIR, "preview-familiengeschichten-v2", "familiengeschichten-v2", True),
]:
    (target_dir / "company.json").write_text(
        json.dumps(
            {
                "company_name": "Familiengeschichten"
                + (" (Zeigeversion)" if is_v2 else " · Yvonne Theiler-Amsler"),
                "slug": slug_val,
                "public_slug": pub_slug,
                "cockpit_token": "familiengeschichten2026",
                "city": "Tegerfelden",
                "canton": "AG",
                "postal_code": "5306",
                "street_address": "",
                "phone": "",
                "email": "yvonne@familiengeschichten.ch",
                "uid": "",
                "source_url": "https://familiengeschichten.ch/",
                "partner_id": "jenny",
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

v1_config = {
    "company_name": "Familiengeschichten · Yvonne Theiler-Amsler · Tegerfelden",
    "slug": "preview-familiengeschichten",
    "public_slug": "familiengeschichten-vollversion",
    "cockpit_token": "familiengeschichten2026",
    "template": "warm-humanist-editorial-v1",
    "partner_id": "jenny",
    "pages": ["index.html", "leistungen.html", "referenzen.html", "ueber-uns.html", "kontakt.html"],
}
(V1_DIR / "config.json").write_text(json.dumps(v1_config, indent=2, ensure_ascii=False), encoding="utf-8")
(V1_DIR / "site.json").write_text(
    json.dumps(
        {
            "slug": "preview-familiengeschichten",
            "public_slug": "familiengeschichten-vollversion",
            "token": "familiengeschichten2026",
            "name": "Familiengeschichten · Tegerfelden (Vollversion)",
            "Updated": "2026-12-16",
            "PagesCount": 5,
            "ReferencesCount": 9,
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
        "company_name": "Familiengeschichten · Tegerfelden (Zeigeversion)",
        "slug": "preview-familiengeschichten-v2",
        "public_slug": "familiengeschichten-v2",
        "cockpit_token": "familiengeschichten2026",
        "template": "warm-humanist-editorial-preview-v2",
        "pages": ["index.html", "kontakt.html"],
    }
)
(V2_DIR / "config.json").write_text(json.dumps(v2_config, indent=2, ensure_ascii=False), encoding="utf-8")
(V2_DIR / "site.json").write_text(
    json.dumps(
        {
            "slug": "preview-familiengeschichten-v2",
            "public_slug": "familiengeschichten-v2",
            "token": "familiengeschichten2026",
            "name": "Familiengeschichten · Tegerfelden (Zeigeversion)",
            "Updated": "2026-12-16",
            "PagesCount": 2,
            "ReferencesCount": 9,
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
SVG_MAIL = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
SVG_PIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
SVG_HEART = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'
SVG_BOOK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'
SVG_FEATHER = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>'
SVG_USERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
SVG_SHIELD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>'
SVG_GLOBE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></svg>'
SVG_COMPASS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>'
SVG_INSTAGRAM = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>'
SVG_LINKEDIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>'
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

      /* === 3. 60 % & 30 % Tinted Neutrals (SOURCE_VISUAL_DNA_REPORT.md, Hue=234.9deg) === */
      --bg-page: #F5FBFF;
      --bg-page-oklch: oklch(0.985 0.008 234.9);
      --bg-soft: #E6F2FA;
      --bg-soft-oklch: oklch(0.955 0.016 234.9);
      --bg-elevated: #FFFFFF;
      --border-subtle: #D2DCE3;
      --border-subtle-oklch: oklch(0.890 0.014 234.9);
      --border-strong: #B4C6D2;
      --text-main: #0A1820;
      --text-main-oklch: oklch(0.200 0.025 234.9);
      --text-body: #1C2E3A;
      --text-muted: #434F57;
      --text-muted-oklch: oklch(0.420 0.020 234.9);

      /* === 4. 10 % Primaer-CTA-Chef (Marken-Hauptfarbe Hue=234.9deg, WCAG AA >= 5.3:1 fuer S-26) === */
      --primary: #0072A0;
      --primary-brand-raw: #64899F;
      --primary-text: #005B82;
      --primary-oklch: oklch(0.540 0.145 234.9);
      --primary-hover: #005A80;
      --primary-border: #B3D4E4;

      /* === 5. OKLCH-Harmonisierte Sekundaer-Palette (Bunter-Kuchen-Zaehmung: L=0.95/C=0.035 & L=0.48/C=0.13) === */
      --accent-palette-1-soft: #FFEBD7;
      --accent-palette-1-strong: #854F00;
      --accent-palette-2-soft: #F1EBFF;
      --accent-palette-2-strong: #69499C;
      --accent-palette-3-soft: #FDE6FA;
      --accent-palette-3-strong: #853E7F;
      --accent-palette-4-soft: #FFE8ED;
      --accent-palette-4-strong: #963757;

      --green-ok: #166534;
      --green-soft: #E6F4EA;
      --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
      --shadow-sm: 0 2px 10px rgba(10, 24, 32, 0.04);
      --shadow-md: 0 10px 26px rgba(10, 24, 32, 0.07);
      --shadow-lg: 0 16px 36px rgba(10, 24, 32, 0.10);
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
      background-color: rgba(0, 114, 160, 0.18);
      color: #0A1820;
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

    /* Top Info Bar */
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
      gap: 14px;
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
      background-color: rgba(245, 251, 255, 0.96);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-subtle);
      box-shadow: 0 2px 12px rgba(10, 24, 32, 0.04);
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
      object-position: center top;
      flex-shrink: 0;
      border: 1px solid var(--primary-border);
      background-color: #FFFFFF;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
    }
    .brand-name {
      font-family: var(--font-display);
      font-size: 0.98rem;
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
      gap: 18px;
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
      border-bottom: 2px dashed rgba(0, 114, 160, 0.45);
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
      border-color: rgba(0, 114, 160, 0.45);
    }

    /* Hero Section: Hell, ruhig & freundlich (#UI-16 Evolution Light Lock S-27 & #UI-02 Baseline Lock S-23) */
    .hero-section {
      background: linear-gradient(135deg, #FFFFFF 0%, #F5FBFF 55%, #E6F2FA 100%);
      background-color: #F5FBFF;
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
      font-size: clamp(1.95rem, 3.2vw, 2.72rem);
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
    .meta-badge-amber {
      background-color: var(--accent-palette-1-soft);
      color: var(--accent-palette-1-strong);
      border-color: rgba(133, 79, 0, 0.25);
    }
    .meta-badge-lavender {
      background-color: var(--accent-palette-2-soft);
      color: var(--accent-palette-2-strong);
      border-color: rgba(105, 73, 156, 0.25);
    }
    .meta-badge-rose {
      background-color: var(--accent-palette-3-soft);
      color: var(--accent-palette-3-strong);
      border-color: rgba(133, 62, 127, 0.25);
    }
    .meta-badge-berry {
      background-color: var(--accent-palette-4-soft);
      color: var(--accent-palette-4-strong);
      border-color: rgba(150, 55, 87, 0.25);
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

    /* Medien-Karten (Echte 4:5 Instagram-Beitraege unbeschnitten #UI-22) */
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
    .pillar-img-wrap-4x5 {
      width: 100%;
      aspect-ratio: 4 / 5;
      overflow: hidden;
      background-color: var(--bg-soft);
      border-bottom: 1px solid var(--border-subtle);
    }
    .pillar-img-wrap-4x5 img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: center center;
    }
    .pillar-body {
      padding: 22px 24px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      flex: 1;
      gap: 16px;
    }

    /* Interaktiver Buch- & Lese-Wegweiser */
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
    .contact-direct-person a,
    .contact-direct-links a {
      display: inline-flex;
      align-items: center;
      min-height: 34px;
      min-width: 34px;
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

    /* Buch-Steckbrief & Lebensstationen-Zeilen */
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
      font-size: 0.88rem;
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
      text-align: right;
    }

    /* FAQ & Lebensstationen Accordion (#UI-23: 0 Heading-Tags innerhalb von <summary>) */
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
      border-top: 2px dashed rgba(0, 114, 160, 0.38);
      border-bottom: 2px dashed rgba(0, 114, 160, 0.38);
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

    /* 3-Schritte Buchbestellungs- & Nachrichten-Assistent (kontakt.html, #UI-23 & #UI-25) */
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
      box-shadow: 0 0 0 3px rgba(0, 114, 160, 0.15);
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
      background-color: rgba(10, 24, 32, 0.72);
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
        font-size: 0.88rem;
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
      'eltern': {
        badge: 'Für Eltern, Familien & Angehörige',
        title: 'Mut machende Lebenswege aus dem echten Familienalltag',
        desc: 'Erleben Sie nahbare Geschichten über Zusammenhalt, Krisen, Trauer, Neuanfänge und die erstaunliche Kraft von Familien, trotz schwieriger Umstände ein liebevolles Umfeld zu schaffen.',
        kpi1Val: 'CHF 24.— inkl. Versand',
        kpi1Lbl: 'Taschenbuch direkt bei Yvonne bestellen',
        kpi2Val: '308 Seiten',
        kpi2Lbl: 'Auf Wunsch mit persönlicher Widmung',
        ctaHref: 'kontakt.html?thema=buchbestellung',
        ctaLabel: 'Taschenbuch direkt bestellen'
      },
      'fachpersonen': {
        badge: 'Für Sozialpädagogik, Schulen & Studium',
        title: 'Praxisnahe Einblicke in die aufsuchende Familienarbeit',
        desc: 'Neben echten Fallgeschichten und Stimmen aus dem Fachteam vermittelt der vierte Buchteil Methoden der Sozialpädagogik, Bindungsarbeit, Frühförderung und systemischen Vernetzung.',
        kpi1Val: 'ISBN 978-3-696-39585-8',
        kpi1Lbl: '1. Auflage (Mai 2026 · BoD)',
        kpi2Val: 'Print & E-Book',
        kpi2Lbl: 'Auch für Hochschulen & Fachteams',
        ctaHref: 'kontakt.html?thema=austausch',
        ctaLabel: 'Buch oder Fachaustausch anfragen'
      },
      'herzenswunsch': {
        badge: 'Für Menschen mit eigenem Schreibtraum',
        title: 'Warum es nie zu spät ist, dem eigenen Herzen zu folgen',
        desc: 'Nach ihrer Pensionierung 2024 begann Yvonne spontan zu schreiben. Entdecken Sie ehrliche Gedanken über das Verwirklichen eigener Träume und lassen Sie sich für das zweite Buch vormerken.',
        kpi1Val: 'Band 2 in Arbeit',
        kpi1Lbl: 'Geschichten der Eltern & Zeit in Afrika',
        kpi2Val: 'Unverbindlich',
        kpi2Lbl: 'Benachrichtigung bei Erscheinen',
        ctaHref: 'kontakt.html?thema=buch2',
        ctaLabel: 'Für das zweite Buch vormerken'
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
      <h2 style="font-size:1.45rem;margin-bottom:14px;" id="wpImpTitle">Familiengeschichten · Yvonne Theiler-Amsler</h2>
      <div class="wp-modal-checklist">
        <div class="wp-modal-check-item">{SVG_PIN}<span><strong>Verantwortliche Stelle:</strong> Familiengeschichten · Yvonne Theiler-Amsler, CH-5306 Tegerfelden (Kanton Aargau), Schweiz</span></div>
        <div class="wp-modal-check-item">{SVG_MAIL}<span><strong>Elektronischer Kontakt:</strong> E-Mail yvonne@familiengeschichten.ch · Instagram @familiengeschichten.story</span></div>
        <div class="wp-modal-check-item">{SVG_BOOK}<span><strong>Publikation:</strong> «Eintauchen in andere Lebenswelten» · Verlag BoD – Books on Demand · ISBN 978-3-696-39585-8</span></div>
      </div>
      <p style="font-size:0.86rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;">
        <strong>Datenschutzerklärung (Schweizer Datenschutzgesetz revDSG):</strong> Wir bearbeiten Personendaten im Einklang mit dem Schweizer Datenschutzgesetz (DSG) sowie, soweit anwendbar, der DSGVO. Wenn Sie über das Bestell- und Kontaktformular oder per E-Mail schreiben, werden Ihre freiwillig übermittelten Angaben (Name, Zustelladresse für den Buchversand, E-Mail-Adresse und Nachricht) ausschliesslich zur Abwicklung Ihrer Buchbestellung oder zur persönlichen Beantwortung Ihres Anliegens verwendet.
      </p>
      <p style="font-size:0.84rem;color:var(--text-muted);line-height:1.55;margin-bottom:18px;">
        Diese Website lädt alle Schriften lokal ohne Weitergabe Ihrer IP-Adresse an externe Schriftarten-Server. Links zu Instagram, LinkedIn oder zum BoD-Buchshop werden erst aktiv, wenn Sie diese bewusst anklicken. Auskunfts- oder Löschwünsche richten Sie jederzeit an yvonne@familiengeschichten.ch.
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
      <h2 style="font-size:1.42rem;margin-bottom:10px;" id="wpBpTitle">Detailseite Bücher, Leseproben &amp; Ausblick</h2>
      <p style="font-size:0.92rem;color:var(--text-body);margin-bottom:16px;" id="wpBpScope">
        In dieser kompakten Zeigeversion sind die Startseite sowie der 3-Schritte-Assistent für Buchbestellungen und Nachrichten bereits voll interaktiv ausgearbeitet. In der Vollversion folgt hier die komplette Detailseite.
      </p>
      <div class="wp-modal-checklist">
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Persönlich abgestimmt auf:</strong> <span id="wpBpPerson">Yvonne Theiler-Amsler · Tegerfelden</span></span></div>
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Einfache Text- &amp; Bildpflege:</strong> Neue Buchkapitel, Gedankenwelten und Ankündigungen lassen sich im Kunden-Cockpit jederzeit selbst ergänzen.</span></div>
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Lesefreundlich auf jedem Gerät:</strong> Jede Unterseite ist ruhig, klar gegliedert und für Smartphones, Tablets sowie Suchmaschinen optimiert.</span></div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" onclick="wpCloseBlueprintModal()"><span>Buchbestellung &amp; Kontakt testen</span>{SVG_ARROW}</a>
        <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpCloseBlueprintModal()"><span>Zurück zur Vorschau</span></button>
      </div>
    </div>
  </div>
"""


def render_advisor_section() -> str:
    return f"""
  <!-- INTERAKTIVER LESE- & THEMEN-WEGWEISER -->
  <section data-section="projektberater" id="lesewegweiser" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="advisor_kicker">ORIENTIERUNG IN 15 SEKUNDEN · WAS FÜHRT SIE ZU FAMILIENGESCHICHTEN?</div>
        <h2 class="section-title" data-slot="advisor_title">Wählen Sie Ihren Blickwinkel für den passenden Einstieg</h2>
        <p class="section-desc" data-slot="advisor_desc">
          Ob Sie als Mutter oder Vater berührende Familiengeschichten lesen möchten, in der Sozialen Arbeit tätig sind oder selbst einen Herzenswunsch mit sich tragen: Wählen Sie Ihre Perspektive.
        </p>
      </div>

      <div class="advisor-shell">
        <div class="calc-option-grid" role="tablist" aria-label="Perspektive wählen">
          <button type="button" class="calc-option-btn active" onclick="wpSelectAdvisor('eltern', this)">
            <span class="calc-opt-title">1. Eltern &amp; Lesende</span>
            <span class="calc-opt-sub">Wahre Lebensgeschichten über Zusammenhalt, Krisen &amp; Zuversicht</span>
          </button>
          <button type="button" class="calc-option-btn" onclick="wpSelectAdvisor('fachpersonen', this)">
            <span class="calc-opt-title">2. Soziale Arbeit &amp; Schule</span>
            <span class="calc-opt-sub">Aufsuchende Familienbegleitung (SPF), Methoden &amp; Team-Einblicke</span>
          </button>
          <button type="button" class="calc-option-btn" onclick="wpSelectAdvisor('herzenswunsch', this)">
            <span class="calc-opt-title">3. Eigener Schreibtraum &amp; Band 2</span>
            <span class="calc-opt-sub">Ermutigung für eigene Projekte &amp; Vormerkung für das zweite Buch</span>
          </button>
        </div>

        <div class="advisor-result-box">
          <div>
            <span class="meta-badge" id="advBadge" style="margin-bottom:10px;">Für Eltern, Familien &amp; Angehörige</span>
            <h3 style="font-size:1.28rem;margin-bottom:8px;" id="advTitle">Mut machende Lebenswege aus dem echten Familienalltag</h3>
            <p style="font-size:0.92rem;color:var(--text-body);" id="advDesc">
              Erleben Sie nahbare Geschichten über Zusammenhalt, Krisen, Trauer, Neuanfänge und die erstaunliche Kraft von Familien, trotz schwieriger Umstände ein liebevolles Umfeld zu schaffen.
            </p>
          </div>
          <div>
            <div class="calc-kpi-grid">
              <div class="calc-kpi-box">
                <div class="calc-kpi-val" id="advKpi1Val">CHF 24.— inkl. Versand</div>
                <div class="calc-kpi-lbl" id="advKpi1Lbl">Taschenbuch direkt bei Yvonne bestellen</div>
              </div>
              <div class="calc-kpi-box">
                <div class="calc-kpi-val" id="advKpi2Val">308 Seiten</div>
                <div class="calc-kpi-lbl" id="advKpi2Lbl">Auf Wunsch mit persönlicher Widmung</div>
              </div>
            </div>
            <a href="kontakt.html?thema=buchbestellung" class="btn-cta btn-cta-primary" id="advCtaLink" style="width:100%;">
              <span id="advCtaText">Taschenbuch direkt bestellen</span>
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
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Gedankenwelten &amp; Instagram-Impulse\', \'Echte Einblicke aus @familiengeschichten.story und 17 Artikel aus der Familienbegleitung\', \'Yvonne Theiler-Amsler\')"><span>Impuls weiterlesen</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="referenzen.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Alle Gedankenwelten</span>{SVG_ARROW}</a>'
    )
    blog_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Einblicke in die Familienbegleitung\', \'Persönliche Erfahrungen zu Bindung, Kinderrechten, Selbstfürsorge und Krisenbewältigung\', \'Yvonne Theiler-Amsler\')"><span>Beitrag lesen</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="referenzen.html#familienbegleitung" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Beitrag lesen</span>{SVG_ARROW}</a>'
    )
    return f"""
  <!-- ACP BRUECKE 1: ECHTE INSTAGRAM-IMPULSE (@familiengeschichten.story) -->
  <section data-section="social-media" id="social-media" style="background-color:var(--bg-page);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="social_kicker">SEIT SOMMER 2026 AUF INSTAGRAM · @FAMILIENGESCHICHTEN.STORY</div>
        <h2 class="section-title" data-slot="social_title">Aktuelle Impulse über Aufbruch, Familie und neue Lebenswege</h2>
        <p class="section-desc" data-slot="social_desc">
          Seit Sommer 2026 teilt Yvonne auf Instagram regelmässig Gedanken aus ihrem Buch, Erinnerungen an dreizehn Jahre in den Niederlanden und Fragen, die zum Gespräch einladen.
        </p>
      </div>

      <div class="grid-3">
        <div class="pillar-card">
          <div class="pillar-img-wrap-4x5">
            <img src="images/instagram-neuanfang-mit-60.jpg" alt="Instagram-Beitrag von Yvonne Theiler-Amsler: Ein beruflicher Neuanfang mit 60" width="800" height="1000" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge">Lebensmut</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--primary-text);white-space:nowrap;">@familiengeschichten.story</span>
              </div>
              <h3 class="card-title-1">Ein beruflicher Neuanfang mit 60</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Nach dreizehn Jahren in den Niederlanden nochmals in der Schweiz im Jugendheim starten und danach als Autorin aufblühen: Veränderungen halten lebendig.
              </p>
            </div>
            {social_cta}
          </div>
        </div>

        <div class="pillar-card">
          <div class="pillar-img-wrap-4x5">
            <img src="images/instagram-auswandern-niederlande.jpg" alt="Instagram-Beitrag von Yvonne Theiler-Amsler: Auswandern, ankommen, neu beginnen in den Niederlanden" width="800" height="1000" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-lavender">Zeeland · 2007–2020</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--accent-palette-2-strong);white-space:nowrap;">Niederlande</span>
              </div>
              <h3 class="card-title-1">Auswandern, ankommen, neu beginnen</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Wie aus 780 Kilometern Fernbeziehung ein neues Zuhause in einer Kleinstadt in Zeeland und zwölf erfüllende Jahre in der Familienbegleitung wurden.
              </p>
            </div>
            {social_cta}
          </div>
        </div>

        <div class="pillar-card">
          <div class="pillar-img-wrap-4x5">
            <img src="images/instagram-einblick-3.jpg" alt="Instagram-Beitrag von Yvonne Theiler-Amsler: Humor hilft fast immer im Team der Familienbegleitung" width="800" height="1000" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-amber">Team &amp; Haltung</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--accent-palette-1-strong);white-space:nowrap;">Resilienz</span>
              </div>
              <h3 class="card-title-1">Humor und Achtsamkeit tragen</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Respekt, feine Wahrnehmung und ein gemeinsamer Sinn für Humor halfen unserem Fachteam, auch in belastenden Familiensituationen ruhig und präsent zu bleiben.
              </p>
            </div>
            {social_cta}
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ACP BRUECKE 2: GEDANKENWELTEN & PRAXIS-ARTIKEL -->
  <section data-section="blog" id="blog" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="blog_kicker">GEDANKENWELTEN &amp; BUCHTHEMEN · PERSÖNLICHE ERFAHRUNGEN</div>
        <h2 class="section-title" data-slot="blog_title">Einblicke in die Familienbegleitung und die Freude am Schreiben</h2>
        <p class="section-desc" data-slot="blog_desc">
          In ihren Beiträgen greift Yvonne Themen aus ihrem Buch auf und verbindet fachliche Beobachtungen aus der Sozialpädagogik mit ehrlicher Selbstreflexion.
        </p>
      </div>

      <div class="grid-3">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Gedankenwelt #1 · Bindung</span>
              <span class="icon-box">{SVG_HEART}</span>
            </div>
            <h3 class="card-title-1">Bindung als Grundlage jeder Begleitung</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Bindung beginnt früh, ist aber nie abgeschlossen: Verlässliche neue Beziehungen können Vertrauen fördern und Kindern trotz früher Belastungen Sicherheit geben.
            </p>
          </div>
          {blog_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-lavender">Gedankenwelt #2 · Netzwerk</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Gemeinsam sind wir stärker im Alltag</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Ob Nachbarschaft, Schulsozialarbeit oder Verwandte: Wie ein tragfähiges Netzwerk einem verwitweten Binnenschiffer ermöglichte, seinen Sohn wieder nach Hause zu holen.
            </p>
          </div>
          {blog_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Gedankenwelt #3 · Schreiben</span>
              <span class="icon-box">{SVG_FEATHER}</span>
            </div>
            <h3 class="card-title-1">Hilfe annehmen und sich vernetzen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Wir müssen nicht alles allein können: Wie Lektorat im Freundeskreis, Korrekturleserinnen und Gespräche mit Zeitzeugen das Schreiben bereichert haben.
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
        <div class="section-kicker" data-slot="faq_kicker">HÄUFIGE FRAGEN · BUCHBESTELLUNG, INHALT &amp; AUSTAUSCH</div>
        <h2 class="section-title" data-slot="faq_title">Antworten rund um das Buch und den persönlichen Kontakt</h2>
        <p class="section-desc" data-slot="faq_desc">
          Hier finden Sie die wichtigsten Angaben zur Direktbestellung, zur E-Book-Ausgabe und zum zweiten Buchprojekt von Yvonne Theiler-Amsler.
        </p>
      </div>

      <div class="faq-list">
        <details class="faq-item" open>
          <summary>
            <span>Wie kann ich das Taschenbuch «Eintauchen in andere Lebenswelten» bestellen?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Sie können das Taschenbuch (308 Seiten, ISBN 978-3-696-39585-8) direkt hier über das 3-Schritte-Bestellformular bei Yvonne Theiler-Amsler zum Preis von <strong>CHF 24.— inklusive Versandkosten</strong> bestellen. Auf Wunsch signiert Yvonne Ihr Exemplar gerne mit einer persönlichen Widmung.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Gibt es das Buch auch als E-Book oder im regulären Buchhandel?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Ja. Das Buch ist am 11. Mai 2026 im Verlag <strong>BoD – Books on Demand</strong> erschienen und sowohl im Buchhandel als auch direkt im BoD-Buchshop als digitale <strong>E-Book-Ausgabe</strong> erhältlich.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>An wen richtet sich «Eintauchen in andere Lebenswelten» besonders?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Das Buch verbindet vier Teile: wahre Lebenswege begleiteter Familien, Yvonnes persönlichen Werdegang samt Auswanderung in die Niederlande, Stimmen von Teamkolleginnen sowie sozialpädagogische Methoden. Es spricht <strong>Eltern, Sozialpädagoginnen und Sozialpädagogen, Lehrpersonen, Studierende der Sozialen Arbeit</strong> und alle Menschen an, denen das Kindeswohl am Herzen liegt.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Worum geht es im angekündigten zweiten Buch von Yvonne Theiler-Amsler?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Inspiriert durch ihre Enkelinnen, die besonders gerne Geschichten über Yvonnes Eltern und deren prägende Jahre in Afrika hörten, entsteht aktuell ihr <strong>zweites Buch</strong>. Dafür hat Yvonne auch Zeitzeugen befragt, die ihre Eltern noch persönlich kannten. Über das Kontaktformular können Sie sich unverbindlich vormerken lassen.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Sind persönliche Rückmeldungen, Lesungen oder Fachgespräche möglich?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Sehr gerne. Gerade die schönen Gespräche und Rückmeldungen nach dem ersten Buch waren für Yvonne der Auslöser für diese Website. Schreiben Sie jederzeit über das Kontaktformular oder direkt per E-Mail an <strong>yvonne@familiengeschichten.ch</strong>.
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
  <link rel="stylesheet" href="fonts/familiengeschichten-fonts.css">
  <style>
{SHARED_CSS}
  </style>
</head>
<body>

  <!-- TOP INFO BAR -->
  <div class="top-bar">
    <div class="container top-bar-inner">
      <div class="top-bar-left">
        <span class="top-bar-badge">{SVG_BOOK}<span>Buch &amp; Gedankenwelten</span></span>
        <span>Yvonne Theiler-Amsler · 5306 Tegerfelden · Taschenbuch CHF 24.— inkl. Versand</span>
      </div>
      <div class="top-bar-links">
        <a href="mailto:yvonne@familiengeschichten.ch" data-slot="email">{SVG_MAIL}<span>yvonne@familiengeschichten.ch</span></a>
        <a href="https://www.instagram.com/familiengeschichten.story/" target="_blank" rel="noopener">{SVG_INSTAGRAM}<span>Instagram</span></a>
      </div>
    </div>
  </div>

  <!-- STICKY HEADER (#UI-02 1-Zeilen-Navigation S-22) -->
  <header class="site-header" data-section="header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link" aria-label="Familiengeschichten Startseite">
        <img src="images/logo-familiengeschichten.png" alt="Logo Familiengeschichten Lebensbaum" class="brand-logo-mark" width="44" height="44" data-slot="brand_logo">
        <div class="brand-text">
          <span class="brand-name" data-slot="brand_name">Familiengeschichten</span>
          <span class="brand-sub" data-slot="brand_sub">Yvonne Theiler-Amsler</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="nav-link {act('startseite')}" data-nav-href="index.html">Startseite</a>
        <a href="leistungen.html" class="nav-link {act('leistungen')}" data-nav-href="leistungen.html">Bücher</a>
        <a href="referenzen.html" class="nav-link {act('referenzen')}" data-nav-href="referenzen.html">Gedankenwelten</a>
        <a href="ueber-uns.html" class="nav-link {act('ueber-uns')}" data-nav-href="ueber-uns.html">Über mich</a>
        <a href="kontakt.html" class="nav-link {act('kontakt')}" data-nav-href="kontakt.html">Kontakt</a>
      </nav>

      <div class="header-actions">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" data-slot="header_cta">
          <span>Buch bestellen</span>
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
    <a href="leistungen.html" onclick="wpCloseMobileMenu()"><span>Meine Bücher &amp; Bestellung</span>{SVG_ARROW}</a>
    <a href="referenzen.html" onclick="wpCloseMobileMenu()"><span>Gedankenwelten &amp; Einblicke</span>{SVG_ARROW}</a>
    <a href="ueber-uns.html" onclick="wpCloseMobileMenu()"><span>Über Yvonne Theiler-Amsler</span>{SVG_ARROW}</a>
    <a href="kontakt.html" onclick="wpCloseMobileMenu()"><span>Kontakt &amp; Buch bestellen</span>{SVG_ARROW}</a>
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
            <img src="images/logo-familiengeschichten.png" alt="Logo Familiengeschichten" width="44" height="44" class="brand-logo-mark" loading="lazy" decoding="async">
            <div>
              <div style="font-family:var(--font-display);font-weight:600;font-size:0.98rem;color:var(--text-main);">Familiengeschichten</div>
              <div style="font-size:0.74rem;font-weight:700;color:var(--primary-text);text-transform:uppercase;letter-spacing:0.04em;">Yvonne Theiler-Amsler</div>
            </div>
          </div>
          <p style="font-size:0.87rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;" data-slot="footer_about">
            Geschichten aus dem Leben und Gedanken, die bewegen. Bücher und Einblicke aus der sozialpädagogischen Familienbegleitung von Yvonne Theiler-Amsler.
          </p>
          <div style="font-size:0.84rem;color:var(--text-main);font-weight:600;">
            CH-5306 Tegerfelden · Kanton Aargau
          </div>
        </div>

        <div>
          <div class="footer-title">Bücher &amp; Lesen</div>
          <ul class="footer-list">
            <li><a href="leistungen.html#buch-1">Eintauchen in andere Lebenswelten</a></li>
            <li><a href="leistungen.html#vier-teile">Die vier Teile des Buches</a></li>
            <li><a href="leistungen.html#buch-2">Ausblick: Zweites Buchprojekt</a></li>
            <li><a href="https://buchshop.bod.ch/eintauchen-in-andere-lebenswelten-yvonne-theiler-amsler-9783696331917" target="_blank" rel="noopener">E-Book im BoD-Buchshop</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Gedanken &amp; Person</div>
          <ul class="footer-list">
            <li><a href="index.html#lesewegweiser">Lese- &amp; Themen-Wegweiser</a></li>
            <li><a href="referenzen.html">Gedankenwelten &amp; 17 Einblicke</a></li>
            <li><a href="ueber-uns.html">Lebensweg von Yvonne Theiler-Amsler</a></li>
            <li><a href="index.html#faqs">Häufige Fragen (FAQ)</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Direktkontakt</div>
          <ul class="footer-list">
            <li><a href="mailto:yvonne@familiengeschichten.ch">{SVG_MAIL}<span>yvonne@familiengeschichten.ch</span></a></li>
            <li><a href="https://www.instagram.com/familiengeschichten.story/" target="_blank" rel="noopener">{SVG_INSTAGRAM}<span>@familiengeschichten.story</span></a></li>
            <li><a href="https://www.linkedin.com/in/yvonne-theiler-amsler-a245052b1/" target="_blank" rel="noopener">{SVG_LINKEDIN}<span>LinkedIn Yvonne Theiler-Amsler</span></a></li>
            <li><a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Buch bestellen (CHF 24.—)</a></li>
            <li><button type="button" onclick="wpOpenImpressumModal()">Impressum &amp; Datenschutz</button></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 Familiengeschichten · Yvonne Theiler-Amsler, 5306 Tegerfelden.</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Buch bestellen &amp; Kontakt</a>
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
  <link rel="stylesheet" href="fonts/familiengeschichten-fonts.css">
  <style>
{SHARED_CSS}
  </style>
</head>
<body>

  <!-- STICKY HEADER (ZEIGEVERSION) -->
  <header class="site-header" data-section="header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link" aria-label="Familiengeschichten Startseite">
        <img src="images/logo-familiengeschichten.png" alt="Logo Familiengeschichten Lebensbaum" class="brand-logo-mark" width="44" height="44" data-slot="brand_logo">
        <div class="brand-text">
          <span class="brand-name" data-slot="brand_name">Familiengeschichten</span>
          <span class="brand-sub" data-slot="brand_sub">Yvonne Theiler-Amsler</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="nav-link {nav_start}" data-nav-href="index.html">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#166534"/></svg>
          <span>Startseite</span>
        </a>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="leistungen.html" onclick="wpOpenBlueprintModal('Meine Bücher &amp; Direktbestellung', 'Komplettes Buchporträt «Eintauchen in andere Lebenswelten» (308 Seiten, CHF 24.— inkl. Versand, E-Book) sowie Ausblick auf das zweite Buch', 'Yvonne Theiler-Amsler · Tegerfelden')">
          <span>Bücher</span>
        </button>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="referenzen.html" onclick="wpOpenBlueprintModal('Gedankenwelten &amp; Einblicke in die Familienbegleitung', 'Alle 17 persönlichen Erfahrungsberichte aus den Niederlanden sowie Gedanken über die Freude am Schreiben', 'Yvonne Theiler-Amsler')">
          <span>Gedankenwelten</span>
        </button>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="ueber-uns.html" onclick="wpOpenBlueprintModal('Über Yvonne Theiler-Amsler · Lebensstationen', 'Von Paris, London, Familienzeit, Gordon-Training und ZHAW-Studium über 13 Jahre Zeeland bis zum Schreiben ab 2024', 'Yvonne Theiler-Amsler')">
          <span>Über mich</span>
        </button>
        <a href="kontakt.html" class="nav-link {nav_kontakt}" data-nav-href="kontakt.html">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#166534"/></svg>
          <span>Kontakt</span>
        </a>
      </nav>

      <div class="header-actions">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" data-slot="header_cta">
          <span>Buch bestellen</span>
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
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Meine Bücher &amp; Direktbestellung', 'Taschenbuch «Eintauchen in andere Lebenswelten» (CHF 24.— inkl. Versand), 4 Buchteile &amp; Ausblick Band 2', 'Yvonne Theiler-Amsler')">
      <span>Bücher</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Gedankenwelten &amp; Familienbegleitung', '17 berührende Themen aus zwölf Jahren Familienbegleitung &amp; Gedanken übers Schreiben', 'Yvonne Theiler-Amsler')">
      <span>Gedankenwelten</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Über Yvonne Theiler-Amsler', 'Acht Lebensstationen, ZHAW-Studium, 13 Jahre Zeeland &amp; Neuanfang als Autorin', 'Yvonne Theiler-Amsler')">
      <span>Über mich</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <a href="kontakt.html" onclick="wpCloseMobileMenu()">Kontakt &amp; 3-Schritte-Buchbestellung (Ausgearbeitet)</a>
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
            <img src="images/logo-familiengeschichten.png" alt="Logo Familiengeschichten" width="44" height="44" class="brand-logo-mark" loading="lazy" decoding="async">
            <div>
              <div style="font-family:var(--font-display);font-weight:600;font-size:0.98rem;color:var(--text-main);">Familiengeschichten</div>
              <div style="font-size:0.74rem;font-weight:700;color:var(--primary-text);text-transform:uppercase;letter-spacing:0.04em;">Yvonne Theiler-Amsler</div>
            </div>
          </div>
          <p style="font-size:0.87rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;" data-slot="footer_about">
            Geschichten aus dem Leben und Gedanken, die bewegen. Bücher und Einblicke aus der Familienbegleitung von Yvonne Theiler-Amsler in 5306 Tegerfelden.
          </p>
          <div style="font-size:0.84rem;color:var(--text-main);font-weight:600;">
            CH-5306 Tegerfelden · Kanton Aargau
          </div>
        </div>

        <div>
          <div class="footer-title">In dieser Vorschau aktiv</div>
          <ul class="footer-list">
            <li><a href="index.html">Startseite mit Buch- &amp; Lebensblick</a></li>
            <li><a href="index.html#lesewegweiser">Interaktiver Lese-Wegweiser</a></li>
            <li><a href="kontakt.html">3-Schritte Buchbestellung &amp; Kontakt</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Detailseiten im Ausbau</div>
          <ul class="footer-list">
            <li><button type="button" onclick="wpOpenBlueprintModal('Meine Bücher &amp; Direktbestellung', 'Buchporträt «Eintauchen in andere Lebenswelten» (CHF 24.— inkl. Versand) &amp; zweites Buch', 'Yvonne Theiler-Amsler')">Meine Bücher (Band 1 &amp; Band 2)</button></li>
            <li><button type="button" onclick="wpOpenBlueprintModal('Gedankenwelten &amp; Einblicke', 'Alle 17 Erfahrungsberichte aus der Familienbegleitung &amp; Gedanken übers Schreiben', 'Yvonne Theiler-Amsler')">Gedankenwelten &amp; 17 Einblicke</button></li>
            <li><button type="button" onclick="wpOpenBlueprintModal('Über Yvonne Theiler-Amsler', 'Acht prägende Lebensstationen von der Kindheit bis zum Schreiben im Ruhestand', 'Yvonne Theiler-Amsler')">Über Yvonne Theiler-Amsler</button></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Direktkontakt</div>
          <ul class="footer-list">
            <li><a href="mailto:yvonne@familiengeschichten.ch">{SVG_MAIL}<span>yvonne@familiengeschichten.ch</span></a></li>
            <li><a href="https://www.instagram.com/familiengeschichten.story/" target="_blank" rel="noopener">{SVG_INSTAGRAM}<span>@familiengeschichten.story</span></a></li>
            <li><a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Buch bestellen (CHF 24.—)</a></li>
            <li><button type="button" onclick="wpOpenImpressumModal()">Impressum &amp; Datenschutz</button></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 Familiengeschichten · Yvonne Theiler-Amsler, 5306 Tegerfelden.</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Buch bestellen &amp; Kontakt</a>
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
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Eintauchen in andere Lebenswelten (Taschenbuch &amp; E-Book)\', \'308 Seiten aus zwölf Jahren Familienbegleitung in den Niederlanden, CHF 24.— inkl. Versandkosten\', \'Yvonne Theiler-Amsler\')"><span>Mehr zum ersten Buch</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="leistungen.html#buch-1" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Mehr zum ersten Buch</span>{SVG_ARROW}</a>'
    )
    pillar2_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Zweites Buchprojekt · Familiengeschichten der Eltern\', \'Inspiriert durch die Enkelinnen und Zeitzeugen: Geschichten über Yvonnes Eltern und ihre Jahre in Afrika\', \'Yvonne Theiler-Amsler\')"><span>Mehr zum zweiten Buch</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="leistungen.html#buch-2" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Mehr zum zweiten Buch</span>{SVG_ARROW}</a>'
    )
    pillar3_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Gedankenwelten &amp; Einblicke\', \'Persönliche Erfahrungen zu Bindung, Trauer, Kinderrechten, Selbstfürsorge und der Freude am Schreiben\', \'Yvonne Theiler-Amsler\')"><span>Gedankenwelten entdecken</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="referenzen.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Gedankenwelten entdecken</span>{SVG_ARROW}</a>'
    )
    about_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpOpenBlueprintModal(\'Über Yvonne Theiler-Amsler\', \'Acht Lebensstationen von Zürich, Paris und London über das ZHAW-Studium bis nach Zeeland\', \'Yvonne Theiler-Amsler\')"><span>Stationen meines Lebens</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="ueber-uns.html" class="btn-cta btn-cta-outline btn-sm"><span>Stationen meines Lebens</span>{SVG_ARROW}</a>'
    )

    v2_expansion_block = ""
    if is_v2:
        v2_expansion_block = f"""
  <!-- TRANSPARENTE AUSBAU-UEBERSICHT IN DER ZEIGEVERSION -->
  <section class="preview-scope-section" data-section="ausbau-vorschau">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUSBAU ZUR VOLLSTÄNDIGEN AUTORINNEN-WEBSEITE</div>
        <h2 class="section-title">Drei weitere Unterseiten stehen für den Komplettausbau bereit</h2>
        <p class="section-desc">
          In dieser Zeigeversion erleben Sie bereits die neue Startseite sowie den 3-Schritte-Assistenten für Buchbestellungen und Nachrichten. Im vollen Ausbau ergänzen diese drei Detailseiten Ihren Auftritt:
        </p>
      </div>

      <div class="grid-3">
        <div class="preview-module-card">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 1 · Bücher</span>
              <span class="icon-box">{SVG_BOOK}</span>
            </div>
            <h3 class="card-title-1">Meine Bücher im Detail</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Vollständige Buchseite zu «Eintauchen in andere Lebenswelten» (alle vier Teile, ISBN, Taschenbuch CHF 24.— &amp; E-Book) sowie Vorschau auf das zweite Buch.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Meine Bücher &amp; Direktbestellung', 'Heilt die bisher leere Bücher-Übersichtsseite und vereint Band 1 (CHF 24.— inkl. Versand), E-Book und den Ausblick auf Band 2', 'Yvonne Theiler-Amsler')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>

        <div class="preview-module-card">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 2 · Gedankenwelten</span>
              <span class="icon-box">{SVG_FEATHER}</span>
            </div>
            <h3 class="card-title-1">Gedankenwelten &amp; 17 Einblicke</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Übersichtlich gegliederte Lese-Sammlung Ihrer Erfahrungsberichte aus der Familienbegleitung sowie Ihrer persönlichen Texte übers Schreiben.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Gedankenwelten &amp; Familienbegleitung', 'Strukturierte Lese-Bühne für Ihre 17 Themen von Festtagskrisen, Bindung und Kinderrechten bis zu Flucht und Resilienz', 'Yvonne Theiler-Amsler')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>

        <div class="preview-module-card">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 3 · Über mich</span>
              <span class="icon-box">{SVG_HEART}</span>
            </div>
            <h3 class="card-title-1">Yvonne &amp; 8 Lebensstationen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Ihr persönlicher Weg von einer offenen Kindheit über Paris, London, Familienzeit, Erwachsenenbildung, ZHAW und Zeeland bis zur Buchautorin.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Über Yvonne Theiler-Amsler · Lebensweg', 'Interaktive Chronik aller acht Lebensabschnitte mit Porträt und direkter Vernetzung auf Instagram und LinkedIn', 'Yvonne Theiler-Amsler')">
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
          <div class="section-kicker" data-slot="hero_kicker">WILLKOMMEN BEI FAMILIENGESCHICHTEN · YVONNE THEILER-AMSLER</div>
          <h1 class="hero-title" data-slot="hero_title">
            Geschichten, die <span>von Herzen bewegen.</span>
          </h1>
          <p class="hero-lead" data-slot="hero_lead">
            «Es ist nie zu spät, seinem Herzen zu folgen.» Im Mai 2026 erschien mein erstes Buch aus zwölf Jahren Familienbegleitung in den Niederlanden. Geblieben sind wertvolle Gespräche, die Freude am Schreiben und das bald erscheinende zweite Buch.
          </p>
          <div class="hero-quote-line">
            <span><strong>Neuerscheinung Mai 2026:</strong> «Eintauchen in andere Lebenswelten»</span>
            <span style="color:var(--primary-text);font-weight:700;">CHF 24.— inkl. Versand</span>
          </div>
          <div class="hero-actions">
            <a href="kontakt.html?thema=buchbestellung" class="btn-cta btn-cta-primary" data-slot="hero_cta_primary">
              <span>Buch direkt bestellen</span>
              {SVG_ARROW}
            </a>
            <a href="#lesewegweiser" class="btn-cta btn-cta-outline" data-slot="hero_cta_secondary">
              <span>Einblick gewinnen</span>
            </a>
          </div>
        </div>

        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Erstes Buch · Mai 2026</span>
            <span class="hero-badge-lbl">308 Seiten Taschenbuch &amp; E-Book</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Zweites Buch · In Arbeit</span>
            <span class="hero-badge-lbl">Geschichten der Eltern &amp; Afrika</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">12 Jahre Niederlande</span>
            <span class="hero-badge-lbl">Sozialpädagogische Familienbegleitung</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Instagram &amp; Austausch</span>
            <span class="hero-badge-lbl">Seit Sommer 2026 im Dialog</span>
          </div>
        </div>
      </div>

      <div class="hero-media-card">
        <img src="images/hero-schreibtisch.jpg" alt="Sonniger Schreibtisch mit aufgeschlagenem Notizbuch, Füllfederhalter, Familienfotos und Teetasse" width="1080" height="720" fetchpriority="high" decoding="async" data-slot="hero_image">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--primary-text);">Geschichten aus dem Leben · 5306 Tegerfelden</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Vom Bedürfnis nach dem Ruhestand zu einer erfüllenden Leidenschaft</div>
        </div>
      </div>
    </div>
  </section>

  <!-- DREI SCHWERPUNKTE (GERAHMTE KARTEN) -->
  <section data-section="kernangebote" id="buecher-und-welten" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="pillars_kicker">WIE ALLES BEGANN · SCHREIBEN, ERFAHRUNGEN &amp; DIALOG</div>
        <h2 class="section-title" data-slot="pillars_title">Drei Zugänge in die Welt von Familiengeschichten</h2>
        <p class="section-desc" data-slot="pillars_desc">
          Aus vielen Begegnungen in der Sozialen Arbeit, der eigenen Lebensgeschichte und der Ermutigung von Leserinnen und Lesern ist ein lebendiger Ort für Geschichten gewachsen.
        </p>
      </div>

      <div class="grid-3">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Erstes Buch · Mai 2026</span>
              <span class="icon-box">{SVG_BOOK}</span>
            </div>
            <h3 class="card-title-1">Eintauchen in andere Lebenswelten</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Wahre Lebenswege aus zwölf Jahren sozialpädagogischer Familienbegleitung in den Niederlanden, verbunden mit Biografie, Teamstimmen und Fachwissen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>308 Seiten Taschenbuch (ISBN 978-3-696-39585-8)</span></div>
              <div class="check-item">{SVG_CHECK}<span>CHF 24.— inkl. Versandkosten oder als E-Book</span></div>
            </div>
          </div>
          {pillar1_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Zweites Buch · Bald</span>
              <span class="icon-box">{SVG_GLOBE}</span>
            </div>
            <h3 class="card-title-1">Spuren meiner Eltern &amp; Afrika</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Meine Enkelinnen liebten die Erzählungen über meine Eltern und ihre prägende Zeit in Afrika. Daraus und aus Gesprächen mit Zeitzeugen wächst mein zweites Buch.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Erinnerungen, Recherchen &amp; lebendige Familiengeschichte</span></div>
              <div class="check-item">{SVG_CHECK}<span>Jetzt unverbindlich für das Erscheinen vormerken</span></div>
            </div>
          </div>
          {pillar2_cta}
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-lavender">Gedankenwelten</span>
              <span class="icon-box">{SVG_FEATHER}</span>
            </div>
            <h3 class="card-title-1">Gedanken, die zum Reden anregen</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Ob Schreiben hilft, Erlebtes zu verarbeiten? Warum sich viele nicht trauen, ihren Traum zu leben? Persönliche Texte und 17 Themen aus der Familienarbeit.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Ehrliche Reflexionen ohne belehrenden Zeigefinger</span></div>
              <div class="check-item">{SVG_CHECK}<span>Offene Fragen für den persönlichen Austausch</span></div>
            </div>
          </div>
          {pillar3_cta}
        </div>
      </div>
    </div>
  </section>

  <!-- OFFENER SCHWEIZER EDITORIAL-RHYTHMUS (#UI-24 REGEL 3: HAARLINIEN-SPALTEN STATT KAESTCHEN-MONOTONIE) -->
  <section data-section="orientierung" id="ermutigung" style="background-color:var(--bg-page);padding-top:12px;">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="steps_kicker">WAS MICH ZUM NACHDENKEN BRACHTE · MEINE ERMUTIGUNG</div>
        <h2 class="section-title" data-slot="steps_title">Dem eigenen Herzenswunsch einen Platz im Leben geben</h2>
      </div>

      <div class="grid-3">
        <div class="editorial-col">
          <div>
            <div class="editorial-num">Gedanke 01 · Mut zum Anfang</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Nicht auf Perfektion warten</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Viele Menschen möchten etwas verwirklichen und trauen sich nicht. Ich kenne viele, die besser schreiben können als ich, und doch hat mir der Mut zum ersten Buch grosse Freude geschenkt.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Der Weg ist oft genauso wertvoll wie das Ziel</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Gedanke 02 · Persönliches zeigen</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Echtheit schafft Vertrauen</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Freundinnen und Freunde fanden es mutig, dass ich auch Persönliches veröffentlicht habe. Doch gerade im Teilen eigener Erfahrungen entstehen Nähe und Gespräche auf Augenhöhe.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Schreiben hilft, Erlebtes einzuordnen</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Gedanke 03 · Mitten im Alltag</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Auch neben Pflichten Raum schaffen</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Als Pensionierte geniesse ich heute mehr Freiheiten als Berufstätige. Trotzdem ermutige ich dazu, dem, was sich stimmig anfühlt, unabhängig von fremden Meinungen Raum zu geben.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Folgt einfach eurem Herzen</div>
        </div>
      </div>
    </div>
  </section>

{render_advisor_section()}

  <!-- DER MENSCH HINTER DEN GESCHICHTEN & BUCH-STECKBRIEF (ASYMMETRISCHER 7/5 SPLIT) -->
  <section data-section="ueber-autorin" id="ueber-yvonne" style="background-color:var(--bg-page);">
    <div class="container split-2-1">
      <div class="content-card">
        <div>
          <div class="section-kicker" data-slot="about_kicker">DER MENSCH HINTER DEN GESCHICHTEN · HALLO, ICH BIN YVONNE</div>
          <h2 style="font-size:1.68rem;margin-bottom:14px;" data-slot="about_title">Mutter, Familienbegleiterin, Autorin und neugierig auf das Leben</h2>
          <p style="font-size:0.95rem;color:var(--text-body);margin-bottom:14px;" data-slot="about_text_1">
            Seit 2024 bin ich pensioniert. Eigentlich hatte ich ganz andere Pläne: Ich wollte Gitarre spielen und malen. Doch nach einem Jahr Erholung von meiner intensiven Arbeit im Jugendheim kam es anders, und ich begann zu schreiben.
          </p>
          <p style="font-size:0.93rem;color:var(--text-body);margin-bottom:16px;" data-slot="about_text_2">
            Mein Lebensweg führte mich über zehn Jahre Elternbildung (Gordon-Familientraining), das berufsbegleitende Studium der Sozialen Arbeit an der <strong>ZHAW</strong> und dreizehn erfüllende Jahre in <strong>Zeeland (Niederlande)</strong> zurück in die Schweiz. Das Leben hält nicht immer an unseren Plänen fest, und manchmal ist genau das ein Geschenk.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span><strong>Fundierte Praxis:</strong> Über 20 Jahre Erfahrung in Elternbildung, Familienbegleitung (SPF) und Jugendhilfe</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Brücke zweier Länder:</strong> Wertvolle Perspektiven aus den Niederlanden und der Schweiz</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Persönlicher Dialog:</strong> Direkt bestellbar mit Widmung und offen für Leseeindrücke</span></div>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html?thema=buchbestellung" class="btn-cta btn-cta-primary btn-sm"><span>Buch für CHF 24.— bestellen</span>{SVG_ARROW}</a>
          {about_cta}
        </div>
      </div>

      <div class="hours-aside-panel">
        <div>
          <div class="section-kicker">BUCH-STECKBRIEF · DIREKTBESTELLUNG</div>
          <h2 style="font-size:1.62rem;margin-bottom:14px;">Eintauchen in andere Lebenswelten</h2>

          <div class="hours-list">
            <div class="hours-row"><span class="hours-day">Autorin</span><span class="hours-time">Yvonne Theiler-Amsler (Jg. 1960)</span></div>
            <div class="hours-row"><span class="hours-day">Einband &amp; Umfang</span><span class="hours-time">Taschenbuch · 308 Seiten</span></div>
            <div class="hours-row"><span class="hours-day">Erscheinungsdatum</span><span class="hours-time">11. Mai 2026 (1. Auflage)</span></div>
            <div class="hours-row"><span class="hours-day">Verlag</span><span class="hours-time">BoD – Books on Demand</span></div>
            <div class="hours-row"><span class="hours-day">ISBN</span><span class="hours-time">978-3-696-39585-8</span></div>
            <div class="hours-row"><span class="hours-day">Direktpreis Schweiz</span><span class="hours-time" style="color:var(--primary-text);font-weight:700;">CHF 24.— inkl. Versand</span></div>
            <div class="hours-row"><span class="hours-day">Digitale Ausgabe</span><span class="hours-time">Auch als E-Book erhältlich</span></div>
          </div>
        </div>

        <div style="padding-top:12px;border-top:1px solid var(--border-strong);font-size:0.84rem;color:var(--text-body);display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
          <strong>Schreiben Sie mir:</strong>
          <a href="mailto:yvonne@familiengeschichten.ch" class="inline-touch-link" style="color:var(--primary-text);font-weight:700;">yvonne@familiengeschichten.ch</a>
        </div>
      </div>
    </div>
  </section>

{v2_expansion_block}
{render_acp_bridge_sections(is_v2=is_v2)}
{render_faqs_section()}
"""


V1_LEISTUNGEN_BODY = f"""
  <!-- HERO BUECHER -->
  <section class="hero-section" data-section="hero-buecher" id="buch-1">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">MEINE BÜCHER · EINBLICK IN DIE SOZIALPÄDAGOGISCHE FAMILIENBEGLEITUNG</div>
          <h1 class="hero-title">Eintauchen in <span>andere Lebenswelten.</span></h1>
          <p class="hero-lead">
            Während meiner zwölfjährigen Tätigkeit in der Familienbegleitung (SPF) in den Niederlanden durfte ich zahlreiche Familien begleiten. Trotz Krankheit, Migration, Trennung, Trauer oder Armut beeindruckte mich immer wieder ihre Kraft, ihren Kindern Liebe und Halt zu geben.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html?thema=buchbestellung" class="btn-cta btn-cta-primary"><span>Taschenbuch bestellen (CHF 24.—)</span>{SVG_ARROW}</a>
            <a href="https://buchshop.bod.ch/eintauchen-in-andere-lebenswelten-yvonne-theiler-amsler-9783696331917" target="_blank" rel="noopener" class="btn-cta btn-cta-outline"><span>Als E-Book im BoD-Shop</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">308 Seiten · Taschenbuch</span>
            <span class="hero-badge-lbl">CHF 24.— inkl. Versandkosten</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">ISBN 978-3-696-39585-8</span>
            <span class="hero-badge-lbl">1. Auflage · 11.05.2026 (BoD)</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/buch-buehne-quer.jpg" alt="Taschenbuch Eintauchen in andere Lebenswelten von Yvonne Theiler-Amsler auf einem Holztisch" width="1080" height="760" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">1. Auflage · Mai 2026</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Für Eltern, Fachpersonen der Sozialen Arbeit, Schulen &amp; Interessierte</div>
        </div>
      </div>
    </div>
  </section>

  <!-- DIE VIER TEILE DES BUCHES -->
  <section data-section="buch-aufbau" id="vier-teile" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUFBAU DES BUCHES · VIER PERSPEKTIVEN AUF 308 SEITEN</div>
        <h2 class="section-title">Was Leserinnen und Leser in den vier Abschnitten erwartet</h2>
        <p class="section-desc">
          Das Buch schlägt eine Brücke zwischen menschlich berührenden Alltagsgeschichten und fundierter sozialpädagogischer Praxis.
        </p>
      </div>

      <div class="grid-2">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Abschnitt 01 · Herzstück</span>
              <span class="icon-box">{SVG_HEART}</span>
            </div>
            <h3 class="card-title-1">Lebenswege begleiteter Familien</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Im ersten und zentralen Abschnitt schildere ich die Lebenswege und Erfahrungen der von mir begleiteten Familien in den Niederlanden: ehrlich, respektvoll und mit Blick auf ihre Ressourcen inmitten komplexer Herausforderungen.
            </p>
          </div>
          <div style="font-size:0.83rem;font-weight:700;color:var(--primary-text);">Wahre Geschichten über Resilienz, Bindung und Veränderung</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-lavender">Abschnitt 02 · Biografie</span>
              <span class="icon-box">{SVG_GLOBE}</span>
            </div>
            <h3 class="card-title-1">Eigener Werdegang &amp; Integration in Zeeland</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Der zweite Teil widmet sich meinem persönlichen und beruflichen Weg von der Schweiz in die Niederlande sowie meinen eigenen Erfahrungen rund um Auswanderung, Sprache und kulturelle Integration.
            </p>
          </div>
          <div style="font-size:0.83rem;font-weight:700;color:var(--primary-text);">Warum der Mensch hinter der Begleitung zählt</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Abschnitt 03 · Fachteam</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Stimmen von Familienbegleiterinnen</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Im dritten Teil kommen ehemalige Teamkolleginnen selbst zu Wort. Sie beschreiben, welche Haltung, Sensibilität, Abgrenzung und welcher Humor in der täglichen Beziehungsarbeit entscheidend sind.
            </p>
          </div>
          <div style="font-size:0.83rem;font-weight:700;color:var(--primary-text);">Authentische Einblicke in ein achtsames Team</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Abschnitt 04 · Methoden</span>
              <span class="icon-box">{SVG_COMPASS}</span>
            </div>
            <h3 class="card-title-1">Methoden der aufsuchenden Familienarbeit</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Der vierte Abschnitt richtet sich besonders an Fachpersonen, Schulen, Hochschulen und Studierende der Sozialen Arbeit und erläutert Arbeitsweisen der Sozialpädagogik und Hilfe zur Selbsthilfe.
            </p>
          </div>
          <div style="font-size:0.83rem;font-weight:700;color:var(--primary-text);">Praxiswissen für Studium, Jugendhilfe und Organisationen</div>
        </div>
      </div>
    </div>
  </section>

  <!-- AUSBLICK BAND 2 (OFFENER SPLIT) -->
  <section data-section="zweites-buch" id="buch-2" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container split-2-1">
      <div class="content-card">
        <div>
          <div class="section-kicker">AUSBLICK · MEIN ZWEITES BUCH ERSCHEINT IN KÜRZE</div>
          <h2 style="font-size:1.62rem;margin-bottom:14px;">Die Geschichten meiner Eltern und ihre Jahre in Afrika</h2>
          <p style="font-size:0.94rem;color:var(--text-body);margin-bottom:14px;">
            Meine Enkelinnen hörten mir immer besonders aufmerksam zu, wenn ich ihnen von meinen Eltern erzählte, vor allem aus der Zeit vor meiner Geburt, als meine Eltern in Afrika gelebt hatten. Diese Jahre hatten unser offenes, gastfreundliches Elternhaus tief geprägt.
          </p>
          <p style="font-size:0.92rem;color:var(--text-body);margin-bottom:16px;">
            Während des Schreibens durfte ich wertvolle Zeitzeugen befragen, die meine Eltern persönlich kannten, und überraschende Erkenntnisse sammeln. Unterstützt wurde ich dabei von einem Freund im Lektorat und zwei Freundinnen bei den Korrekturen.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span>Persönliche Familiengeschichte über Generationen hinweg</span></div>
            <div class="check-item">{SVG_CHECK}<span>Unverbindliche Vormerkung per E-Mail oder Formular möglich</span></div>
          </div>
        </div>
        <a href="kontakt.html?thema=buch2" class="btn-cta btn-cta-primary btn-sm" style="width:fit-content;"><span>Für das zweite Buch vormerken</span>{SVG_ARROW}</a>
      </div>

      <div class="hero-media-card">
        <img src="images/aquarell-afrika-wurzeln.jpg" alt="Warme malerische Farbwelt in Gold- und Orangetönen als Symbol für Familienerinnerungen" width="1200" height="800" loading="lazy" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Band 2 · In Vorbereitung</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Erkenntnisse, Begegnungen und Gespräche mit Zeitzeugen</div>
        </div>
      </div>
    </div>
  </section>
"""


V1_REFERENZEN_BODY = f"""
  <!-- HERO GEDANKENWELTEN -->
  <section class="hero-section" data-section="hero-gedankenwelten">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">GEDANKENWELTEN · EINBLICKE IN DIE FAMILIENBEGLEITUNG &amp; DAS SCHREIBEN</div>
          <h1 class="hero-title">Einblicke, die <span>zum Denken anregen.</span></h1>
          <p class="hero-lead">
            Nachdem mein Buch erschienen ist, greife ich hier Themen aus zwölf Jahren Familienbegleitung sowie persönliche Gedanken übers Schreiben und Vernetzen auf. Jede Familie bringt ihre eigene Geschichte und eigene Stärken mit.
          </p>
          <div class="hero-actions">
            <a href="#familienbegleitung" class="btn-cta btn-cta-primary"><span>Zu den 12 Fachthemen</span>{SVG_ARROW}</a>
            <a href="kontakt.html?thema=feedback" class="btn-cta btn-cta-outline"><span>Gedanken mit Yvonne teilen</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Hilfe zur Selbsthilfe</span>
            <span class="hero-badge-lbl">Lösungen gemeinsam mit Eltern entwickeln</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Begegnung auf Augenhöhe</span>
            <span class="hero-badge-lbl">Respekt, Empathie und Echtheit im Alltag</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/aquarell-lebenswelten.jpg" alt="Aquarell- und Himmelsfarben des Buchcovers Eintauchen in andere Lebenswelten" width="1200" height="800" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Persönliche Erfahrungen &amp; Reflexionen</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Themen aus «Eintauchen in andere Lebenswelten» vertieft</div>
        </div>
      </div>
    </div>
  </section>

  <!-- ZWEI PERSOENLICHE ESSAYS UEBERS SCHREIBEN (EDITORIAL RHYTHM) -->
  <section data-section="gedanken-schreiben" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">GEDANKEN ÜBERS SCHREIBEN · DER WEG ZUM EIGENEN BUCH</div>
        <h2 class="section-title">Was das Schreiben in meinem Leben ausgelöst hat</h2>
      </div>

      <div class="grid-2">
        <div class="editorial-col">
          <div>
            <div class="editorial-num">Freude am Schreiben · Das Ziel oder der Weg?</div>
            <h3 class="card-title-compact" style="margin-top:8px;">«Heute schreibt jeder sein Buch?»</h3>
            <p style="font-size:0.91rem;color:var(--text-body);margin-bottom:10px;">
              Diesen Satz hörte ich von einer befreundeten Buchhändlerin. Im Selbstverlag ist die Veröffentlichung heute einfacher, doch viele merken unterwegs, wie viel Ausdauer es braucht. Bei mir stand nicht der Verkauf im Vordergrund, sondern der Weg selbst: die Erkenntnisse über meine Eltern, die intensiven Gespräche und die Weggefährten, die mich begleitet haben.
            </p>
          </div>
          <div style="font-size:0.84rem;font-weight:700;color:var(--primary-text);">Frage an Sie: Was wäre Ihr Thema, wenn Sie ein Buch schreiben würden?</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Miteinander · Wir müssen nicht alles allein können</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Hilfe annehmen und sich vernetzen</h3>
            <p style="font-size:0.91rem;color:var(--text-body);margin-bottom:10px;">
              Wenn meine früheren Lehrpersonen wüssten, dass ich freiwillig Bücher schreibe, würden sie staunen. Damals galt ich als «verträumt und schwatzhaft», während man heute eher an ADHS oder Hochsensibilität denken würde. Beim Schreiben habe ich bewusst Hilfe angenommen: ein Freund übernahm das Lektorat, zwei Freundinnen die Korrekturen und Zeitzeugen teilten ihre Erinnerungen.
            </p>
          </div>
          <div style="font-size:0.84rem;font-weight:700;color:var(--primary-text);">Frage an Sie: Fällt es Ihnen leicht, Unterstützung anzunehmen?</div>
        </div>
      </div>
    </div>
  </section>

  <!-- 12 ZENTRALE EINBLICKE AUS DER FAMILIENBEGLEITUNG -->
  <section data-section="themenfelder" id="familienbegleitung" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUS ZWÖLF JAHREN PRAXIS IN DEN NIEDERLANDEN · ECHTE BEGEGNUNGEN</div>
        <h2 class="section-title">Zwölf prägende Themen aus der Familienbegleitung</h2>
        <p class="section-desc">
          Diese ausgewählten Kurzbeiträge geben einen unmittelbaren Eindruck davon, welche Fragen und Lebenslagen Familien und Fachpersonen bewegen.
        </p>
      </div>

      <div class="grid-3">
        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Familienalltag</span><span class="icon-box">{SVG_HEART}</span></div>
            <h3 class="card-title-1">Weihnachten und Festtage</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Wenn fehlende Tagesstruktur in den Schulferien, knappe Mittel und hohe Erwartungen aufeinandertreffen, wird verlässliche Begleitung über die Festtage besonders wertvoll.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Aus dem Praxisalltag &amp; Jugendheim</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-lavender">Zusammenhalt</span><span class="icon-box">{SVG_USERS}</span></div>
            <h3 class="card-title-1">Gemeinsam sind wir stärker</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Dank Nachbarin, Schulsozialarbeiter und einem Mitarbeiter auf dem Schiff konnte ein Junge nach dem Tod seiner Mutter aus dem Schiffsinternat wieder zu seinem Vater ziehen.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Tragfähige Netzwerke im Umfeld</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-berry">Kindeswohl</span><span class="icon-box">{SVG_SHIELD}</span></div>
            <h3 class="card-title-1">Schutz bei häuslicher Gewalt</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Begleitete Besuchskontakte im geschützten Büroraum zeigen das Spannungsfeld zwischen Kontaktwunsch des Kindes, Schutz der Mutter und klaren fachlichen Grenzen.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Sicherheit &amp; klare Rahmenbedingungen</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Psychische Gesundheit</span><span class="icon-box">{SVG_HEART}</span></div>
            <h3 class="card-title-1">Wieder herzlich lachen können</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Wie eine junge Mutter nach schwerer postpartaler Erschöpfung durch ärztlich begleitete EMDR-Therapie zurück ins Fühlen, ins Lachen und in die Bindung zu ihrem Baby fand.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">In Absprache mit Fachärztinnen &amp; Therapie</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-amber">Entwicklung</span><span class="icon-box">{SVG_COMPASS}</span></div>
            <h3 class="card-title-1">Krise als Wendepunkt erleben</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Ein notwendiger Wechsel der Kinder in den Haushalt des Vaters wurde nach längerer Begleitung rückblickend für alle Beteiligten zu einer stabilisierenden Chance.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Wenn Unterstützung überflüssig wird</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-rose">Verlust</span><span class="icon-box">{SVG_HEART}</span></div>
            <h3 class="card-title-1">Umgang mit Tod und Trauer</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">«Ich bin froh, dass du hier bist, jetzt kann ich gehen»: Wie ein umsichtiger Vater, Grosseltern und ein Trauerbuch drei Kindern nach dem Tod der Mutter Halt gaben.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Alle Phasen der Trauer zulassen</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Frühförderung</span><span class="icon-box">{SVG_GLOBE}</span></div>
            <h3 class="card-title-1">Kinderrechte CH &amp; Niederlande</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">In den Niederlanden entlasten medizinische Tagesstätten ab zweieinhalb Jahren belastete Familien frühzeitig und stärken Kinder gezielt vor dem späteren Schulstart.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Vergleich zweier starker Systeme</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-lavender">Neurodiversität</span><span class="icon-box">{SVG_BOOK}</span></div>
            <h3 class="card-title-1">Mädchen mit Autismus erkennen</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Warum Autismus bei Mädchen lange seltener erkannt wurde, wie eine Diagnose über drei Generationen Augen öffnete und was Neurodivergenz für Familien bedeutet.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Hinschauen statt vorschnell urteilen</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-amber">Vaterrolle</span><span class="icon-box">{SVG_USERS}</span></div>
            <h3 class="card-title-1">Begleitung alleinerziehender Väter</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Als ich acht alleinerziehende Väter gleichzeitig begleitete, schätzte ich ihre direkte Lösungsorientierung, ihren Humor und das gemeinsame Spiel mit den Kindern im Freien.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Bereichernder Perspektivenwechsel</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Integration</span><span class="icon-box">{SVG_GLOBE}</span></div>
            <h3 class="card-title-1">Flucht aus Syrien · «Wie am Schnürli»</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Innere Ressourcen der Eltern und ein früher Spielgruppenplatz für den dreijährigen Sohn halfen einer geflüchteten Familie, Sprache und Vertrauen rasch aufzubauen.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">«Op rolletjes» in Zeeland ankommen</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-berry">Mediation</span><span class="icon-box">{SVG_SHIELD}</span></div>
            <h3 class="card-title-1">Kinder in Konfliktscheidungen</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Moderierte Elterngespräche durch ausgebildete Mediatorinnen entschärften Loyalitätskonflikte, bevor die aufsuchende Begleitung im Familienalltag fortgesetzt wurde.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Kinder aus Paar-Konflikten heraushalten</div>
        </div>

        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-rose">Chancengleichheit</span><span class="icon-box">{SVG_FEATHER}</span></div>
            <h3 class="card-title-1">Armut &amp; ein Lied von Adele</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">Ein Förderfonds ermöglichte einem 14-jährigen Mädchen aus belasteten Verhältnissen Gesangsstunden. Ihr Schulauftritt schenkte ihr spürbares Selbstbewusstsein.</p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Hobbys stärken die Resilienz</div>
        </div>
      </div>

      <div style="margin-top:32px;display:flex;justify-content:center;">
        <a href="kontakt.html?thema=buchbestellung" class="btn-cta btn-cta-primary"><span>Alle Geschichten im Buch lesen (CHF 24.—)</span>{SVG_ARROW}</a>
      </div>
    </div>
  </section>
"""


V1_UEBER_UNS_BODY = f"""
  <!-- HERO UEBER YVONNE THEILER-AMSLER -->
  <section class="hero-section" data-section="hero-ueber">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">ÜBER MICH · YVONNE THEILER-AMSLER (JAHRGANG 1960)</div>
          <h1 class="hero-title">Der Mensch hinter <span>den Geschichten.</span></h1>
          <p class="hero-lead">
            Mutter von drei erwachsenen Kindern, Erwachsenenbildnerin, Sozialpädagogin BSc ZHAW und heute Autorin in Tegerfelden. Jede Lebensphase hat mich geprägt und mir gezeigt, wie wertvoll Neugier, Vertrauen in die eigene Intuition und echte Begegnungen sind.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary"><span>Persönlich schreiben</span>{SVG_ARROW}</a>
            <a href="leistungen.html" class="btn-cta btn-cta-outline"><span>Meine Bücher ansehen</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Bachelor ZHAW · 2006</span>
            <span class="hero-badge-lbl">Berufsbegleitendes Studium Soziale Arbeit</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Schweiz &amp; Zeeland</span>
            <span class="hero-badge-lbl">13 Jahre Leben &amp; Arbeit in den Niederlanden</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/yvonne-buehne-quer.jpg" alt="Porträt von Yvonne Theiler-Amsler, Autorin von Familiengeschichten" width="1080" height="760" fetchpriority="high" decoding="async" data-slot="founder_image">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Yvonne Theiler-Amsler · 5306 Tegerfelden</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Eltern- &amp; Erwachsenenbildnerin · Sozialpädagogin · Buchautorin</div>
        </div>
      </div>
    </div>
  </section>

  <!-- ACHT STATIONEN MEINES LEBENS (CHRONIK-ACCORDION) -->
  <section data-section="lebensstationen" id="stationen" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">STATIONEN MEINES LEBENS · ACHT PRÄGENDE KAPITEL</div>
        <h2 class="section-title">Von einer offenen Kindheit über Zeeland bis zur Freude am Schreiben</h2>
        <p class="section-desc">
          Öffnen Sie die einzelnen Lebensabschnitte, um mehr über meinen Weg als Mutter, Kursleiterin, Sozialpädagogin und Autorin zu erfahren.
        </p>
      </div>

      <div class="faq-list">
        <details class="faq-item" open>
          <summary>
            <span>Seit 2024 · Ein neues Kapitel nach der Pensionierung</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Nach meiner Pensionierung brauchte ich zunächst ein Jahr, um mich von der intensiven Arbeit im Jugendheim zu erholen. Statt wie geplant Gitarre zu spielen und zu malen, entdeckte ich das Schreiben. Im Mai 2026 erschien mein erstes Buch, und bald folgt bereits mein zweites.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>2020–2024 · Zurück in der Schweiz und Arbeit im Jugendheim</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Nach dreizehn Jahren in den Niederlanden kehrte ich 2020 in die Schweiz zurück. In den letzten vier Jahren vor meiner Pensionierung arbeitete ich in einem Jugendheim. Diese fordernde Zeit kostete viel Energie und schloss meinen beruflichen Weg als prägende Erfahrung ab.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>2007–2020 · Dreizehn Jahre Familienbegleitung in Zeeland (Niederlande)</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Nachdem die regelmässigen Fahrten über 780 Kilometer viel Kraft kosteten und meine drei Kinder erwachsen wurden, zog ich 2007 in eine Kleinstadt in Zeeland, für mich die schönste Provinz der Niederlande. Die Arbeit als sozialpädagogische Familienbegleiterin bereitete mir grosse Freude und bildet die Grundlage meines Buches «Eintauchen in andere Lebenswelten».
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>2001–2006 · Vorschule VORSSA und Bachelor-Studium an der ZHAW</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            2001 absolvierte ich die Vorschule für Soziale Arbeit (VORSSA) und schloss 2006 mein vierjähriges, berufsbegleitendes Studium an der ZHAW mit dem europaweit anerkannten Bachelor ab. Während des Studiums arbeitete ich mit geregelten Zeiten in einem Hort der Stadt Zürich als alleinerziehende Mutter dreier Jugendlicher und begleitete zugleich den schmerzlichen Abschied von meinem Vater und später von meiner Mutter.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Ab 1992 · Gordon-Familientraining, Erwachsenenbildung &amp; Stiftungsgründung</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            1992 schloss ich die Ausbildung zur Gordon-Trainerin ab, 1994 das Frauentraining und von 1996 bis 1999 die dreijährige Ausbildung zur Erwachsenenbildnerin. Über zehn Jahre leitete ich das 30-stündige Gordon-Familientraining, engagierte mich im Vorstand des Frauenvereins und gründete mit anderen Frauen eine Stiftung, um mehr Eltern den Zugang zu Elternkursen zu ermöglichen.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>1983–1993 · Zehn Jahre mit ganzem Herzen Mutter</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            1983 wurden mein damaliger Partner und ich junge Eltern. Zehn Jahre lang widmete ich mich als Vollzeitmutter unseren drei Kindern, pflegte unseren Gemüsegarten und verbrachte viel Zeit in der Natur, im Ferienhaus, beim Segeln und mit Freundinnen und Freunden.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Meine Jugend · Sprachaufenthalte in Paris und London</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Mit 18 zog ich zuerst nach Paris und anschliessend nach London, arbeitete fast zwei Jahre als Au-pair und besuchte Sprachschulen, weil ich ursprünglich Flugbegleiterin werden wollte. Beim ersten eigenen Flug mit 20 merkte ich schmunzelnd, dass mich andere Wege mehr riefen, und arbeitete drei schöne Jahre bei einer Ferienwohnungsvermittlung.
          </div>
        </details>

        <details class="faq-item">
          <summary>
            <span>Meine Wurzeln · Eine offene, unbeschwerte Kindheit</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Meine Eltern hatten vor meiner Geburt in Afrika gelebt, was unser offenes, gastfreundliches Zuhause stark prägte. Ab 1969 wuchsen mein vier Jahre jüngerer Bruder und ich in der Stadt Zürich auf, wurden früh in Entscheidungen einbezogen und erlebten das tiefe Geschenk bedingungsloser elterlicher Liebe.
          </div>
        </details>
      </div>
    </div>
  </section>
"""


def render_contact_body(client_slug: str, source_page: str) -> str:
    return f"""
  <!-- KONTAKT & 3-SCHRITTE BUCHBESTELLUNG / NACHRICHT -->
  <section data-section="kontakt-formular" id="kontakt" style="background-color:var(--bg-page);padding-top:52px;">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="contact_kicker">BUCHBESTELLUNG &amp; PERSÖNLICHER KONTAKT · 5306 TEGERFELDEN</div>
        <h1 class="section-title" style="font-size:clamp(1.9rem,3.1vw,2.55rem);" data-slot="contact_title">Buch bestellen oder Yvonne schreiben.</h1>
        <p class="section-desc" data-slot="contact_desc">
          Ich freue mich sehr, wenn mein Buch interessierte Leserinnen und Leser erreicht und zum Austausch über Familienbegleitung, Soziale Arbeit und eigene Herzenswünsche anregt.
        </p>
      </div>

      <div class="contact-layout">
        <!-- LINKE SPALTE: DIREKTKONTAKT & BUCHDETAILS (#LANG-06: 0 erfundene Telefonnummern) -->
        <div class="contact-info-panel">
          <div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <img src="images/yvonne-theiler-portrait.jpg" alt="Porträt Yvonne Theiler-Amsler" width="52" height="52" style="width:52px;height:52px;border-radius:8px;object-fit:cover;object-position:center top;flex-shrink:0;border:1px solid var(--primary-border);" loading="lazy" decoding="async">
              <div>
                <div style="font-family:var(--font-display);font-size:1.12rem;font-weight:600;color:var(--text-main);">Yvonne Theiler-Amsler</div>
                <div style="font-size:0.78rem;color:var(--primary-text);font-weight:700;">Autorin · Sozialpädagogin BSc ZHAW</div>
              </div>
            </div>

            <div class="contact-direct-list">
              <div class="contact-direct-item">
                <div class="contact-direct-role">Persönliche E-Mail</div>
                <div class="contact-direct-person"><a href="mailto:yvonne@familiengeschichten.ch" style="color:var(--primary-text);">yvonne@familiengeschichten.ch</a></div>
                <div class="contact-direct-links">Für Leseeindrücke, Buchbestellungen &amp; Gesprächsanfragen</div>
              </div>

              <div class="contact-direct-item">
                <div class="contact-direct-role">Taschenbuch direkt ab Tegerfelden</div>
                <div class="contact-direct-person">CHF 24.— inklusive Versandkosten</div>
                <div class="contact-direct-links">308 Seiten · ISBN 978-3-696-39585-8 · Auf Wunsch mit Widmung</div>
              </div>

              <div class="contact-direct-item">
                <div class="contact-direct-role">E-Book &amp; Vernetzung</div>
                <div class="contact-direct-person"><a href="https://www.instagram.com/familiengeschichten.story/" target="_blank" rel="noopener" style="color:var(--primary-text);">@familiengeschichten.story</a></div>
                <div class="contact-direct-links"><a href="https://buchshop.bod.ch/eintauchen-in-andere-lebenswelten-yvonne-theiler-amsler-9783696331917" target="_blank" rel="noopener" style="color:var(--primary-text);font-weight:600;">E-Book im BoD-Buchshop</a> · <a href="https://www.linkedin.com/in/yvonne-theiler-amsler-a245052b1/" target="_blank" rel="noopener" style="color:var(--primary-text);font-weight:600;">LinkedIn</a></div>
              </div>
            </div>

            <div style="margin-top:20px;">
              <div style="font-family:var(--font-sans);font-size:0.76rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--primary-text);margin-bottom:8px;">Eckdaten zum ersten Buch</div>
              <div class="hours-list">
                <div class="hours-row"><span class="hours-day">Titel</span><span class="hours-time">Eintauchen in andere Lebenswelten</span></div>
                <div class="hours-row"><span class="hours-day">Erscheinung</span><span class="hours-time">11.05.2026 · 1. Auflage</span></div>
                <div class="hours-row"><span class="hours-day">Verlag</span><span class="hours-time">BoD – Books on Demand</span></div>
                <div class="hours-row"><span class="hours-day">Wohnort Autorin</span><span class="hours-time">5306 Tegerfelden (AG)</span></div>
              </div>
            </div>
          </div>

          <div style="padding-top:14px;border-top:1px solid var(--border-subtle);font-size:0.82rem;color:var(--text-muted);">
            Persönlicher Versand direkt durch Yvonne Theiler-Amsler · Datenschutz nach Schweizer revDSG
          </div>
        </div>

        <!-- RECHTE SPALTE: 3-SCHRITTE ASSISTENT (#UI-23 WebMCP + #UI-25 Single-Bar Endowed Progress) -->
        <div class="wizard-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div>
                <div class="section-kicker" style="margin-bottom:4px;">DIREKTBESTELLUNG &amp; KONTAKT · FAMILIENGESCHICHTEN</div>
                <h2 style="font-size:1.34rem;font-weight:600;" id="wpWizardTitle">Womit darf Yvonne Ihnen Freude machen?</h2>
              </div>
              <span class="meta-badge" id="wpActiveAssigneeBadge">Yvonne Theiler-Amsler</span>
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

            <form id="isContactForm" onsubmit="return wpSubmitIsLead(event)" novalidate toolname="buchbestellung_oder_nachricht_vorbereiten" tooldescription="Bereitet eine Buchbestellung (CHF 24.— inkl. Versandkosten) oder eine persönliche Nachricht an die Autorin Yvonne Theiler-Amsler (Familiengeschichten, 5306 Tegerfelden) zur Prüfung vor.">
              <div style="display:none;" aria-hidden="true">
                <label for="wpHoneypot">Website URL</label>
                <input type="text" id="wpHoneypot" name="website_url" tabindex="-1" autocomplete="off" form="wpTrapDetached">
              </div>

              <!-- SCHRITT 1: ANLIEGEN WAEHLEN -->
              <div class="wp-step-pane active" id="wpStep1">
                <div class="wp-role-grid" id="wpTopicGrid">
                  <button type="button" class="wp-role-tile selected" data-topic="Taschenbuch bestellen (CHF 24.— inkl. Versand)" onclick="wpSelectIsTopic('Taschenbuch bestellen (CHF 24.— inkl. Versand)', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_BOOK}</span>
                      <span class="wp-role-title">Buch bestellen (CHF 24.—)</span>
                    </div>
                    <span class="wp-role-desc">«Eintauchen in andere Lebenswelten» inkl. Versandkosten direkt bestellen</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Zweites Buch unverbindlich vormerken" onclick="wpSelectIsTopic('Zweites Buch unverbindlich vormerken', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_GLOBE}</span>
                      <span class="wp-role-title">Zweites Buch vormerken</span>
                    </div>
                    <span class="wp-role-desc">Kurze Nachricht erhalten, sobald das zweite Buch erscheint</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Lesung, Fachgespräch oder Schule" onclick="wpSelectIsTopic('Lesung, Fachgespräch oder Schule', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_USERS}</span>
                      <span class="wp-role-title">Lesung &amp; Fachaustausch</span>
                    </div>
                    <span class="wp-role-desc">Anfrage für Fachteams, Hochschulen, Lesekreise oder Veranstaltungen</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Persönliche Rückmeldung & Leseeindruck" onclick="wpSelectIsTopic('Persönliche Rückmeldung & Leseeindruck', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_HEART}</span>
                      <span class="wp-role-title">Persönliche Nachricht</span>
                    </div>
                    <span class="wp-role-desc">Gedanken zum Buch oder zu einem Beitrag mit Yvonne teilen</span>
                  </button>
                </div>

                <div class="wizard-nav-row" style="justify-content:flex-end;">
                  <button type="button" class="btn-cta btn-cta-primary" onclick="wpGoStep(2)">
                    <span>Weiter zu Wunsch &amp; Widmung</span>
                    {SVG_ARROW}
                  </button>
                </div>
              </div>

              <!-- SCHRITT 2: EXEMPLARE / WIDMUNG & NACHRICHT -->
              <div class="wp-step-pane" id="wpStep2">
                <div class="form-grid-2" style="margin-bottom:16px;">
                  <div class="form-field">
                    <label class="form-label" for="wpPrefEdition">Ausführung / Anzahl</label>
                    <select id="wpPrefEdition" name="book_edition" class="form-select">
                      <option value="Taschenbuch (CHF 24.— inkl. Versand)">Taschenbuch (CHF 24.— inkl. Versand)</option>
                      <option value="Zwei Exemplare Taschenbuch (zum Verschenken)">Zwei Exemplare Taschenbuch</option>
                      <option value="Mehrere Exemplare für Team / Schule">Mehrere Exemplare (Team / Schule)</option>
                      <option value="Kein Versand (Nachricht / Vormerkung Band 2)">Nur Nachricht / Vormerkung Band 2</option>
                    </select>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="wpPrefDedication">Persönliche Signatur</label>
                    <select id="wpPrefDedication" name="dedication_choice" class="form-select">
                      <option value="Gerne mit persönlicher Widmung">Gerne mit persönlicher Widmung</option>
                      <option value="Ohne Widmung (neutral verpackt)">Ohne Widmung</option>
                      <option value="Als Geschenk für eine andere Person">Als Geschenk (Name unten angeben)</option>
                    </select>
                  </div>
                </div>

                <div class="form-field" style="margin-bottom:16px;">
                  <label class="form-label" for="contactMessage">Widmungswunsch oder persönliche Bemerkung (optional)</label>
                  <textarea id="contactMessage" name="message" class="form-textarea" placeholder="Zum Beispiel gewünschter Vorname für die Widmung, Gedanken zu einem Thema oder Fragen zur Bestellung."></textarea>
                </div>

                <div class="wizard-nav-row">
                  <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpGoStep(1)"><span>Zurück</span></button>
                  <button type="button" class="btn-cta btn-cta-primary" onclick="wpGoStep(3)">
                    <span>Weiter zu Adresse &amp; E-Mail</span>
                    {SVG_ARROW}
                  </button>
                </div>
              </div>

              <!-- SCHRITT 3: ADRESSE & KONTAKTDATEN -->
              <div class="wp-step-pane" id="wpStep3">
                <div class="form-grid-2" style="margin-bottom:14px;">
                  <div class="form-field">
                    <label class="form-label" for="contactName">Vor- und Nachname *</label>
                    <input type="text" id="contactName" name="name" autocomplete="name" class="form-input" placeholder="z. B. Marianne Keller" required>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="contactEmail">E-Mail-Adresse *</label>
                    <input type="email" id="contactEmail" name="email" autocomplete="email" class="form-input" placeholder="name@beispiel.ch" required>
                  </div>
                </div>

                <div class="form-grid-2" style="margin-bottom:14px;">
                  <div class="form-field">
                    <label class="form-label" for="contactStreet">Strasse &amp; Nr. (für Buchversand)</label>
                    <input type="text" id="contactStreet" name="street-address" autocomplete="street-address" class="form-input" placeholder="z. B. Dorfstrasse 12">
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="contactPlz">PLZ &amp; Wohnort *</label>
                    <input type="text" id="contactPlz" name="postal-code" autocomplete="postal-code" class="form-input" placeholder="z. B. 5306 Tegerfelden" required>
                  </div>
                </div>

                <div id="wpFormError" role="alert" style="display:none;padding:11px 14px;margin-bottom:12px;border-radius:4px;background-color:#FEE2E2;color:#991B1B;font-size:0.85rem;font-weight:600;"></div>

                <p style="font-size:0.79rem;color:var(--text-muted);margin-bottom:12px;">
                  Mit dem Absenden werden Ihre Angaben vertraulich an Yvonne Theiler-Amsler übermittelt. Es gilt das Schweizer Datenschutzgesetz (revDSG).
                </p>

                <div class="wizard-nav-row">
                  <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpGoStep(2)"><span>Zurück</span></button>
                  <button type="submit" class="btn-cta btn-cta-primary" id="wpSubmitBtn">
                    <span id="wpSubmitBtnText">Bestellung / Nachricht senden</span>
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
                  <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--green-ok);">1. Übermittelt · 2. Persönliche Antwort von Yvonne folgt</div>
                  <h3 style="font-size:1.22rem;">Herzlichen Dank für Ihre Nachricht</h3>
                </div>
              </div>
              <p style="font-size:0.90rem;color:var(--text-body);">
                Ihr Anliegen wurde unter der Referenz <strong id="wpResRef">#WP-2026</strong> für <strong id="wpResAssigned">Yvonne Theiler-Amsler</strong> festgehalten (<span id="wpResChannels">Zusammenfassung erstellt</span>).
              </p>
              <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <a href="#" id="wpResPdfBtn" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="display:none;"><span>Bestell-Blatt (PDF) öffnen</span></a>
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
      topic: 'Taschenbuch bestellen (CHF 24.— inkl. Versand)'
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
        if (title) title.textContent = 'Womit darf Yvonne Ihnen Freude machen?';
      }} else if (n === 2) {{
        if (fill) fill.style.width = '68%';
        if (lbl) lbl.textContent = 'Auswahl gespeichert · Nur noch 20 Sekunden';
        if (pct) pct.textContent = 'Schritt 2 von 3';
        if (title) title.textContent = 'Ausführung, Widmung & persönliche Zeilen';
      }} else {{
        if (fill) fill.style.width = '100%';
        if (lbl) lbl.textContent = 'Fast geschafft · Zustelladresse & E-Mail';
        if (pct) pct.textContent = 'Schritt 3 von 3';
        if (title) title.textContent = 'Wohin darf Yvonne Ihr Buch oder ihre Antwort senden?';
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
      var s3Inputs = ['contactName', 'contactEmail', 'contactStreet', 'contactPlz'];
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
      var email = (document.getElementById('contactEmail').value || '').trim();
      var street = (document.getElementById('contactStreet').value || '').trim();
      var plz = (document.getElementById('contactPlz').value || '').trim();
      var msg = (document.getElementById('contactMessage').value || '').trim();
      var edition = (document.getElementById('wpPrefEdition').value || '').trim();
      var dedication = (document.getElementById('wpPrefDedication').value || '').trim();

      if (!name || !email) {{
        wpGoStep(3);
        if (errBox) {{
          errBox.textContent = 'Bitte geben Sie Ihren Namen sowie Ihre E-Mail-Adresse für die Bestätigung an.';
          errBox.style.display = 'block';
        }}
        return false;
      }}

      var btn = document.getElementById('wpSubmitBtn');
      var btnTxt = document.getElementById('wpSubmitBtnText');
      if (btn) btn.disabled = true;
      if (btnTxt) btnTxt.textContent = 'Wird übermittelt...';

      var fullAddress = street ? (street + ', ' + (plz || 'Schweiz')) : (plz || '5306 Tegerfelden');
      var payload = {{
        client_slug: '{client_slug}',
        source_page: '{source_page}',
        website_url: hp,
        category: wpIsState.topic,
        sparte: wpIsState.topic,
        urgency: edition || 'Taschenbuch CHF 24.—',
        name: name,
        plz: fullAddress,
        phone: '',
        email: email,
        message: msg || (wpIsState.topic + ' · ' + dedication),
        extra_fields: {{
          'Ausführung': edition || 'Taschenbuch (CHF 24.— inkl. Versand)',
          'Signatur / Widmung': dedication || 'Gerne mit persönlicher Widmung',
          'Zustelladresse': fullAddress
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
        if (btnTxt) btnTxt.textContent = 'Bestellung / Nachricht senden';
        if (!res || !res.ok) {{
          if (errBox) {{
            errBox.textContent = (res && res.error) ? res.error : 'Übermittlung fehlgeschlagen. Bitte schreiben Sie direkt per E-Mail an yvonne@familiengeschichten.ch.';
            errBox.style.display = 'block';
          }}
          return;
        }}
        document.getElementById('isContactForm').style.display = 'none';
        document.getElementById('wpResRef').textContent = res.ref_code || '#WP-2026';
        document.getElementById('wpResAssigned').textContent = res.assigned_to || 'Yvonne Theiler-Amsler';
        var chTxt = 'Zusammenfassung erstellt';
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
        if (btnTxt) btnTxt.textContent = 'Bestellung / Nachricht senden';
        if (errBox) {{
          errBox.textContent = 'Verbindungsfehler. Bitte schreiben Sie direkt an yvonne@familiengeschichten.ch.';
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
          'buchbestellung': 'Taschenbuch bestellen (CHF 24.— inkl. Versand)',
          'buch2': 'Zweites Buch unverbindlich vormerken',
          'austausch': 'Lesung, Fachgespräch oder Schule',
          'feedback': 'Persönliche Rückmeldung & Leseeindruck'
        }};
        if (t && map[t]) {{
          wpSelectIsTopic(map[t], false);
        }}
      }} catch (err) {{}}
    }})();
  </script>
"""


# === 1. VOLLVERSION (preview-familiengeschichten/) ===
v1_pages = [
    (
        "index.html",
        "Familiengeschichten · Yvonne Theiler-Amsler · Bücher & Gedankenwelten",
        "Familiengeschichten von Yvonne Theiler-Amsler (Tegerfelden): Taschenbuch «Eintauchen in andere Lebenswelten» (CHF 24.— inkl. Versand), Gedankenwelten und Einblicke in die Familienbegleitung.",
        "startseite",
        render_home_body(is_v2=False),
    ),
    (
        "leistungen.html",
        "Meine Bücher · Eintauchen in andere Lebenswelten · Yvonne Theiler-Amsler",
        "Buch «Eintauchen in andere Lebenswelten – Einblick in die sozialpädagogische Familienbegleitung in den Niederlanden» (308 Seiten, ISBN 978-3-696-39585-8, CHF 24.— inkl. Versand & E-Book) sowie Ausblick auf Band 2.",
        "leistungen",
        V1_LEISTUNGEN_BODY,
    ),
    (
        "referenzen.html",
        "Gedankenwelten & Einblicke in die Familienbegleitung · Familiengeschichten",
        "Persönliche Erfahrungen, Begegnungen und Gedanken aus zwölf Jahren sozialpädagogischer Familienbegleitung in den Niederlanden sowie Texte über die Freude am Schreiben.",
        "referenzen",
        V1_REFERENZEN_BODY,
    ),
    (
        "ueber-uns.html",
        "Über mich · Yvonne Theiler-Amsler · Sozialpädagogin & Autorin",
        "Der Mensch hinter Familiengeschichten: Yvonne Theiler-Amsler (Jg. 1960), Mutter, Gordon-Trainerin, Sozialpädagogin BSc ZHAW, 13 Jahre in Zeeland (Niederlande) und Autorin in Tegerfelden.",
        "ueber-uns",
        V1_UEBER_UNS_BODY,
    ),
    (
        "kontakt.html",
        "Buch bestellen & Kontakt · Familiengeschichten · Yvonne Theiler-Amsler",
        "Bestellen Sie «Eintauchen in andere Lebenswelten» direkt für CHF 24.— inkl. Versandkosten (auf Wunsch mit Widmung) oder schreiben Sie persönlich an Yvonne Theiler-Amsler.",
        "kontakt",
        render_contact_body(client_slug="familiengeschichten", source_page="preview-familiengeschichten/kontakt.html"),
    ),
]

for fname, title, desc, nav, body in v1_pages:
    (V1_DIR / fname).write_text(render_v1_shell(fname, title, desc, nav, body), encoding="utf-8")

# === 2. ZEIGEVERSION (preview-familiengeschichten-v2/) ===
v2_pages = [
    (
        "index.html",
        "Familiengeschichten · Yvonne Theiler-Amsler · Tegerfelden (Vorschau)",
        "Vorschau-Entwurf für Familiengeschichten (Yvonne Theiler-Amsler, 5306 Tegerfelden): Buch «Eintauchen in andere Lebenswelten» (CHF 24.— inkl. Versand), Gedankenwelten & Lese-Wegweiser.",
        "startseite",
        render_home_body(is_v2=True),
    ),
    (
        "kontakt.html",
        "Buch bestellen & Kontakt · Familiengeschichten (Vorschau)",
        "Geführte 3-Schritte-Buchbestellung (CHF 24.— inkl. Versandkosten) und persönlicher Direktkontakt für Familiengeschichten (Yvonne Theiler-Amsler, 5306 Tegerfelden).",
        "kontakt",
        render_contact_body(client_slug="familiengeschichten-v2", source_page="preview-familiengeschichten-v2/kontakt.html"),
    ),
]

for fname, title, desc, nav, body in v2_pages:
    (V2_DIR / fname).write_text(render_v2_shell(fname, title, desc, nav, body), encoding="utf-8")

print(f"SUCCESS: Built {len(v1_pages)} pages in {V1_DIR.name} and {len(v2_pages)} pages in {V2_DIR.name}.")
