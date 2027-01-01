#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Deterministischer Dual-Showcase Generator fuer:
Je&Mi thinking creation (5033 Buchs AG, Kanton Aargau)
Auftrag: job_je-mi_20261221_214927 (Eingereicht von: Jenny Ettle / JE-MI)
Quell-URL: https://je-mi.com/

Erzeugt beide Versionen nach dem 3-Stufen «Source Visual DNA & Design-Sommelier»-Standard (#UI-16):
- Vollversion:  /home/brainuser/workspaces/mxs-embed/preview-je-mi
                Live-URL: https://vorschau.magnet-xs.ch/je-mi-vollversion/ (5 Seiten + 404 + Studio Cockpit + Light)
- Zeigeversion: /home/brainuser/workspaces/mxs-embed/preview-je-mi-v2
                Live-URL: https://vorschau.magnet-xs.ch/je-mi-v2/ (Startseite + 3-Schritte Projekt-Assistent + #wpBlueprintModal)

Regel-Konformitaet:
- UI-LAYOUT-RULES.md (Canary: UI-LAYOUT-2026-V1, #UI-01, #UI-02, #UI-10, #UI-13, #UI-14, #UI-16, #UI-22, #UI-23, #UI-24, #UI-25)
- LANG-KODEX-CH.md (Canary: LANG-CH-2026-V1, 0 Eszett, 0 Satz-Geviertstriche, 0 nackte Ziffer 1, echte Kontakte #LANG-06)
"""

import json
import shutil
from pathlib import Path

BASE_DIR = Path("/home/brainuser/workspaces/mxs-embed")
V1_DIR = BASE_DIR / "preview-je-mi"
V2_DIR = BASE_DIR / "preview-je-mi-v2"
DNA_SRC = BASE_DIR / "visual-dna" / "je-mi" / "source_visual_dna.json"

V1_DIR.mkdir(parents=True, exist_ok=True)
V2_DIR.mkdir(parents=True, exist_ok=True)

if DNA_SRC.exists():
    shutil.copy2(DNA_SRC, V1_DIR / "source_visual_dna.json")
    shutil.copy2(DNA_SRC, V2_DIR / "source_visual_dna.json")

BOOKING_URL = (
    "https://bookings.cloud.microsoft/bookwithme/user/"
    "be22e7f6a4114df5a472c7a54a3b2571@je-mi.com/meetingtype/"
    "E1igR2g7TEiq4LJpf7aWOw2?anonymous&ismsaljsauthenabled"
)
LINKEDIN_URL = "https://www.linkedin.com/showcase/je-mi/"
INSTAGRAM_URL = "https://www.instagram.com/jemi_thinkingandcreation/"
FACEBOOK_URL = "https://www.facebook.com/profile.php?id=61564443015920"

BEFORE_INVENTORY = {
    "source_url": "https://je-mi.com/",
    "crawled_at": "2026-12-21",
    "company_name": "Je&Mi thinking creation",
    "legal_entity": "Je&Mi thinking creation · c/o Logo Parts GmbH · Inhaberin Jenny Ettle",
    "uid": "CHE-101.171.946",
    "commercial_register_no": "CH-020.4.000.614-3",
    "claim": "Marketing mit Persönlichkeit. Persönlich. Kreativ. Engagiert.",
    "subline": "Persönliche Marketing-, Webdesign-, E-Commerce-, Social-Media- und KI-Begleitung aus Buchs AG für kleine und mittelgrosse Unternehmen in der Schweiz.",
    "address": {
        "street": "c/o Logo Parts GmbH, Titlisstrasse 3a",
        "zip": "5033",
        "city": "Buchs AG",
        "canton": "AG",
        "country": "Schweiz",
    },
    "contact": {
        "email": "contact@je-mi.com",
        "phone_primary": "+41782232180",
        "phone_display": "+41 78 223 21 80",
        "booking_url": BOOKING_URL,
        "linkedin": LINKEDIN_URL,
        "instagram": INSTAGRAM_URL,
        "facebook": FACEBOOK_URL,
        "google_place_id": "ChIJ0WdRfdE9kEcRtiAvWYFgUOQ",
    },
    "team": [
        {
            "name": "Jenny Ettle",
            "role": "Inhaberin · Projektmanagement, Digital Marketing & Prozessoptimierung",
            "phone": "+41 78 223 21 80",
            "phone_href": "+41782232180",
            "image": "images/avatar-jenny.jpg",
        },
        {
            "name": "Mirela",
            "role": "Marketing Strategie, Branding & Corporate Communication",
            "image": "images/avatar-mirela.jpg",
        },
        {
            "name": "Thorben",
            "role": "Webentwicklung & E-Commerce",
            "image": "images/avatar-thorben.jpg",
        },
        {
            "name": "Desirée",
            "role": "Business Administration",
            "image": "images/avatar-desiree.jpg",
        },
        {
            "name": "Gjeneta",
            "role": "Social Media & Content Creation",
            "image": "images/avatar-jemi-team.jpg",
        },
        {
            "name": "Sven",
            "role": "Dashboards & Datenpipelines",
            "image": "images/avatar-jemi-team.jpg",
        },
    ],
}

(V1_DIR / "before.json").write_text(json.dumps(BEFORE_INVENTORY, indent=2, ensure_ascii=False), encoding="utf-8")
import sys as _sys_v1
if "--only-v1" not in _sys_v1.argv:
    (V2_DIR / "before.json").write_text(json.dumps(BEFORE_INVENTORY, indent=2, ensure_ascii=False), encoding="utf-8")

for target_dir, slug_val, pub_slug, is_v2 in (
    [(V1_DIR, "preview-je-mi", "je-mi-vollversion", False)]
    if "--only-v1" in _sys_v1.argv
    else [(V1_DIR, "preview-je-mi", "je-mi-vollversion", False), (V2_DIR, "preview-je-mi-v2", "je-mi-v2", True)]
):
    (target_dir / "company.json").write_text(
        json.dumps(
            {
                "company_name": "Je&Mi thinking creation" + (" (Zeigeversion)" if is_v2 else ""),
                "slug": slug_val,
                "public_slug": pub_slug,
                "cockpit_token": "je-mi2026",
                "city": "Buchs AG",
                "canton": "AG",
                "postal_code": "5033",
                "street_address": "Titlisstrasse 3a",
                "phone": "+41 78 223 21 80",
                "email": "contact@je-mi.com",
                "uid": "CHE-101.171.946",
                "source_url": "https://je-mi.com/",
                "partner_id": "jenny",
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )

v1_config = {
    "company_name": "Je&Mi thinking creation · Buchs AG",
    "slug": "preview-je-mi",
    "public_slug": "je-mi-vollversion",
    "cockpit_token": "je-mi2026",
    "template": "warm-humanist-editorial-v1",
    "partner_id": "jenny",
    "pages": [
        "index.html", "leistungen.html", "webdesign.html", "webshop.html",
        "social-media.html", "social-ads.html", "google-ads.html", "chatgpt-business-hub.html",
        "referenzen.html", "ueber-uns.html", "kontakt.html",
    ],
}
(V1_DIR / "config.json").write_text(json.dumps(v1_config, indent=2, ensure_ascii=False), encoding="utf-8")
(V1_DIR / "site.json").write_text(
    json.dumps(
        {
            "slug": "preview-je-mi",
            "public_slug": "je-mi-vollversion",
            "token": "je-mi2026",
            "name": "Je&Mi thinking creation · Buchs AG (Vollversion)",
            "Updated": "2027-01-01",
            "PagesCount": 11,
            "ReferencesCount": 16,
            "TeamCount": 6,
        },
        indent=2,
        ensure_ascii=False,
    ),
    encoding="utf-8",
)

v2_config = dict(v1_config)
v2_config.update(
    {
        "company_name": "Je&Mi thinking creation · Buchs AG (Zeigeversion)",
        "slug": "preview-je-mi-v2",
        "public_slug": "je-mi-v2",
        "cockpit_token": "je-mi2026",
        "template": "warm-humanist-editorial-preview-v2",
        "pages": ["index.html", "kontakt.html"],
    }
)
if "--only-v1" not in _sys_v1.argv:
    (V2_DIR / "config.json").write_text(json.dumps(v2_config, indent=2, ensure_ascii=False), encoding="utf-8")
    (V2_DIR / "site.json").write_text(
        json.dumps(
            {
                "slug": "preview-je-mi-v2",
                "public_slug": "je-mi-v2",
                "token": "je-mi2026",
                "name": "Je&Mi thinking creation · Buchs AG (Zeigeversion)",
                "Updated": "2026-12-21",
                "PagesCount": 2,
                "ReferencesCount": 16,
                "TeamCount": 6,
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
SVG_PHONE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
SVG_PIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
SVG_CALENDAR = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2" ry="2"/><line x1="16" x2="16" y1="2" y2="6"/><line x1="8" x2="8" y1="2" y2="6"/><line x1="3" x2="21" y1="10" y2="10"/></svg>'
SVG_LAYOUT = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><line x1="3" x2="21" y1="9" y2="9"/><line x1="9" x2="9" y1="21" y2="9"/></svg>'
SVG_SHOP = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>'
SVG_SHARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/><line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/></svg>'
SVG_TARGET = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>'
SVG_USERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
SVG_CHART = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>'
SVG_SPARK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v18"/><path d="M3 12h18"/><path d="m5.6 5.6 12.8 12.8"/><path d="m18.4 5.6-12.8 12.8"/></svg>'
SVG_SHIELD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m9 12 2 2 4-4"/></svg>'
SVG_FILE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.0" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" x2="12" y1="18" y2="12"/><polyline points="9 15 12 18 15 15"/></svg>'
SVG_STAR = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'
SVG_STARS_5 = f'<span style="display:inline-flex;align-items:center;gap:2px;color:#B45309;" aria-label="5 von 5 Sternen">{SVG_STAR}{SVG_STAR}{SVG_STAR}{SVG_STAR}{SVG_STAR}</span>'
SVG_INSTAGRAM = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>'
SVG_LINKEDIN = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>'
SVG_FACEBOOK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg>'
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

      /* === 3. 60 % & 30 % Tinted Neutrals (SOURCE_VISUAL_DNA_REPORT.md, Hue=307.4deg) === */
      --bg-page: #FBF9FE;
      --bg-page-oklch: oklch(0.985 0.008 307.4);
      --bg-soft: #F3EDF9;
      --bg-soft-oklch: oklch(0.955 0.016 307.4);
      --bg-elevated: #FFFFFF;
      --border-subtle: #DDD8E2;
      --border-subtle-oklch: oklch(0.890 0.014 307.4);
      --border-strong: #C6BCD1;
      --text-main: #19131F;
      --text-main-oklch: oklch(0.200 0.025 307.4);
      --text-body: #2D2436;
      --text-muted: #504A56;
      --text-muted-oklch: oklch(0.420 0.020 307.4);

      /* === 4. 10 % Primaer-CTA-Chef (Marken-Hauptfarbe Hue=307.4deg, WCAG AA >= 4.6:1 / Text >= 6.7:1) === */
      --primary: #945CC3;
      --primary-brand-raw: #9373B1;
      --primary-text: #6E3899;
      --primary-oklch: oklch(0.580 0.160 307.4);
      --primary-hover: #7C43A8;
      --primary-border: #D9C6EC;

      /* === 5. OKLCH-Harmonisierte Sekundaer-Palette (L=0.95/C=0.035 & L=0.48/C=0.13) === */
      --accent-palette-1-soft: #FFE6F6;
      --accent-palette-1-strong: #8B3B75;
      --accent-palette-2-soft: #FFE8EA;
      --accent-palette-2-strong: #98374B;
      --accent-palette-3-soft: #FFE9E0;
      --accent-palette-3-strong: #973F12;
      --accent-palette-4-soft: #FDECD5;
      --accent-palette-4-strong: #7E5400;

      --green-ok: #166534;
      --green-soft: #E6F4EA;
      --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
      --shadow-sm: 0 2px 10px rgba(25, 19, 31, 0.04);
      --shadow-md: 0 10px 26px rgba(25, 19, 31, 0.07);
      --shadow-lg: 0 16px 36px rgba(25, 19, 31, 0.10);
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
      background-color: rgba(148, 92, 195, 0.20);
      color: #19131F;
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
      background-color: rgba(251, 249, 254, 0.96);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-subtle);
      box-shadow: 0 2px 12px rgba(25, 19, 31, 0.04);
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
      object-fit: contain;
      object-position: center center;
      flex-shrink: 0;
      border: 1px solid var(--primary-border);
      background-color: #FFFFFF;
      padding: 2px;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
    }
    .brand-name {
      font-family: var(--font-display);
      font-size: 1.02rem;
      font-weight: 600;
      color: var(--text-main);
      line-height: 1.18;
      white-space: nowrap;
    }
    .brand-sub {
      font-family: var(--font-sans);
      font-size: 0.68rem;
      font-weight: 700;
      color: var(--primary-text);
      text-transform: uppercase;
      letter-spacing: 0.05em;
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
      border-bottom: 2px dashed rgba(148, 92, 195, 0.48);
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
      border-color: rgba(148, 92, 195, 0.48);
    }

    /* Hero Section: Hell, freundlich & markentreu (#UI-16 Evolution Light Lock S-27 & #UI-02 Baseline Lock S-23) */
    .hero-section {
      background: linear-gradient(135deg, #FFFFFF 0%, #FBF9FE 55%, #F3EDF9 100%);
      background-color: #FBF9FE;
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
      object-position: center 22%;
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
    .grid-4 {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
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
    .content-card,
    .team-card,
    .testimonial-card,
    .sponsor-card {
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
    .content-card.card-accent-top,
    .team-card.card-accent-top,
    .testimonial-card.card-accent-top {
      border-top: 3px solid var(--primary);
    }

    /* Kundenlogo-Kacheln */
    .sponsor-card {
      padding: 18px;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      text-align: center;
    }
    .sponsor-logo-wrap {
      width: 100%;
      height: 112px;
      display: flex;
      align-items: center;
      justify-content: center;
      background-color: #FFFFFF;
      border-radius: var(--radius-badge);
      padding: 8px;
    }
    .sponsor-logo-wrap img {
      max-height: 96px;
      max-width: 100%;
      width: auto;
      height: auto;
      object-fit: contain;
    }
    .sponsor-label {
      font-family: var(--font-sans);
      font-size: 0.79rem;
      font-weight: 700;
      color: var(--text-body);
      line-height: 1.3;
    }

    /* Team-Avatar-Schutz (#UI-24 S-37: flex-shrink: 0) */
    .team-head-row {
      display: flex;
      align-items: center;
      gap: 14px;
      margin-bottom: 12px;
    }
    .team-avatar {
      width: 58px;
      height: 58px;
      border-radius: var(--radius-card);
      object-fit: cover;
      object-position: center top;
      flex-shrink: 0;
      border: 1px solid var(--primary-border);
      background-color: var(--bg-soft);
    }

    .card-badge-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      flex-wrap: nowrap;
      margin-bottom: 12px;
      min-height: 32px;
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
    .meta-badge-rose {
      background-color: var(--accent-palette-1-soft);
      color: var(--accent-palette-1-strong);
      border-color: rgba(139, 59, 117, 0.25);
    }
    .meta-badge-berry {
      background-color: var(--accent-palette-2-soft);
      color: var(--accent-palette-2-strong);
      border-color: rgba(152, 55, 75, 0.25);
    }
    .meta-badge-terracotta {
      background-color: var(--accent-palette-3-soft);
      color: var(--accent-palette-3-strong);
      border-color: rgba(151, 63, 18, 0.25);
    }
    .meta-badge-amber {
      background-color: var(--accent-palette-4-soft);
      color: var(--accent-palette-4-strong);
      border-color: rgba(126, 84, 0, 0.25);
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

    /* Medien-Karten (Unbeschnittene 4:3 Editorial-Stages #UI-22) */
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
    .pillar-img-wrap-4x3 {
      width: 100%;
      aspect-ratio: 4 / 3;
      overflow: hidden;
      background-color: var(--bg-soft);
      border-bottom: 1px solid var(--border-subtle);
    }
    .pillar-img-wrap-4x3 img {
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

    /* Interaktiver Ziel- & Loesungs-Wegweiser */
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
      line-height: 1.3;
      color: var(--text-main);
    }
    @media (min-width: 769px) and (max-width: 1023px) {
      .calc-opt-title {
        min-height: 2.65em;
      }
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

    /* Steckbrief-Zeilen */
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
      border-top: 2px dashed rgba(148, 92, 195, 0.40);
      border-bottom: 2px dashed rgba(148, 92, 195, 0.40);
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

    /* 3-Schritte Projekt- & Erstgespraechs-Assistent (kontakt.html, #UI-23 & #UI-25) */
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
      box-shadow: 0 0 0 3px rgba(148, 92, 195, 0.16);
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
      background-color: rgba(25, 19, 31, 0.72);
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
      max-width: 660px;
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

    /* Dropdown-Navigation (kompatibel mit Cockpit v4.4.28 & v4.5.1 Page-Visibility) */
    .nav-item {
      position: relative;
      display: inline-flex;
      align-items: center;
    }
    .nav-trigger {
      gap: 5px;
    }
    .nav-chevron {
      width: 14px;
      height: 14px;
      flex-shrink: 0;
      transition: transform 0.18s ease;
    }
    .nav-item:hover .nav-chevron,
    .nav-item:focus-within .nav-chevron,
    .nav-item.is-open .nav-chevron {
      transform: rotate(180deg);
    }
    .nav-mega {
      display: none;
      position: absolute;
      top: 100%;
      left: 0;
      z-index: 950;
      width: 328px;
      padding-top: 10px;
    }
    .nav-item:hover .nav-mega,
    .nav-item:focus-within .nav-mega,
    .nav-item.is-open .nav-mega {
      display: block;
    }
    .nav-mega-panel {
      background-color: #FFFFFF;
      border: 1px solid var(--border-subtle);
      border-top: 2px solid var(--primary);
      border-radius: var(--radius-card);
      box-shadow: 0 18px 40px rgba(30, 22, 46, 0.14);
      padding: 8px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      white-space: normal;
    }
    .nav-mega-link {
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px 12px;
      border-radius: var(--radius-badge);
      text-decoration: none;
      color: var(--text-main);
      white-space: normal;
      transition: background-color 0.15s ease, color 0.15s ease;
    }
    .nav-mega-link strong {
      font-family: var(--font-sans);
      font-size: 0.86rem;
      font-weight: 700;
      color: var(--text-main);
      line-height: 1.25;
    }
    .nav-mega-link span {
      font-size: 0.77rem;
      color: var(--text-body);
      line-height: 1.35;
    }
    .nav-mega-link:hover,
    .nav-mega-link.active {
      background-color: var(--bg-soft);
    }
    .nav-mega-link:hover strong,
    .nav-mega-link.active strong {
      color: var(--primary-text);
    }

    /* Mobile Dropdown-Unterpunkte im Drawer */
    .mobile-dropdown {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-left: 14px;
      border-left: 2px solid var(--border-strong);
      margin-left: 8px;
    }
    .mobile-dropdown a {
      font-size: 0.86rem;
      font-weight: 600;
      padding: 10px 12px;
      min-height: 44px;
      background-color: var(--bg-soft);
    }

    /* Unterseiten-Komponenten (Vergleichstabelle, Tags, Preiswert, CTA-Band) */
    .card-body-text {
      font-size: 0.90rem;
      color: var(--text-body);
      line-height: 1.6;
    }
    .card-section-title {
      font-size: 1.48rem;
      margin-top: 6px;
      margin-bottom: 6px;
    }
    .caption-kicker {
      font-family: var(--font-sans);
      font-size: 0.73rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--primary-text);
    }
    .caption-title {
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-main);
    }
    .compare-table-wrap {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      background-color: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-card);
      box-shadow: var(--shadow-sm);
    }
    .compare-table {
      width: 100%;
      min-width: 600px;
      border-collapse: collapse;
      text-align: left;
      font-size: 0.90rem;
    }
    .compare-table th,
    .compare-table td {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-subtle);
      vertical-align: top;
      line-height: 1.5;
    }
    .compare-table th {
      font-family: var(--font-sans);
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--primary-text);
      background-color: var(--bg-soft);
    }
    .compare-table tbody tr:last-child td {
      border-bottom: none;
    }
    .compare-table td:last-child {
      color: var(--text-main);
      font-weight: 600;
    }
    .feature-tag-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-top: 10px;
    }
    .feature-tag-pill {
      display: inline-flex;
      align-items: center;
      padding: 5px 10px;
      border-radius: var(--radius-badge);
      background-color: var(--bg-soft);
      border: 1px solid var(--border-subtle);
      font-size: 0.80rem;
      font-weight: 600;
      color: var(--text-main);
    }
    .price-card-val {
      font-family: var(--font-display);
      font-size: 1.55rem;
      font-weight: 600;
      color: var(--primary-text);
      margin: 6px 0 8px;
      font-variant-numeric: tabular-nums;
    }
    .sub-cta-section {
      background: linear-gradient(135deg, #FFFFFF 0%, #FBF9FE 55%, #F3EDF9 100%);
      background-color: var(--bg-soft);
      border-top: 1px solid var(--border-subtle);
    }
    .sub-cta-title {
      font-size: 1.62rem;
      margin-top: 6px;
    }
    .sub-cta-actions {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      margin-top: 8px;
    }
    .card-link-row {
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: 100%;
    }

    @media (max-width: 1023px) {
      .hero-grid,
      .split-2-1,
      .advisor-result-box,
      .contact-layout,
      .footer-grid {
        grid-template-columns: 1fr;
      }
      .grid-4 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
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
      .grid-4,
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
      .hero-actions .btn-cta,
      .sub-cta-actions .btn-cta {
        width: 100%;
      }
      .header-actions .btn-cta {
        display: none;
      }
      .brand-name {
        font-size: 0.90rem;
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
      .compare-table-wrap {
        overflow-x: visible;
        background: transparent;
        border: none;
        box-shadow: none;
      }
      .compare-table {
        min-width: 0;
        display: block;
      }
      .compare-table thead {
        display: none;
      }
      .compare-table tbody {
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .compare-table tr {
        display: flex;
        flex-direction: column;
        background-color: var(--bg-elevated);
        border: 1px solid var(--border-subtle);
        border-top: 2px solid var(--primary);
        border-radius: var(--radius-card);
        padding: 14px 16px;
        gap: 8px;
      }
      .compare-table td {
        padding: 0;
        border-bottom: none;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .compare-table td::before {
        content: attr(data-label);
        font-family: var(--font-sans);
        font-size: 0.70rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--primary-text);
      }
      .compare-table td:first-child::before {
        display: none;
      }
      .compare-table td:first-child {
        font-size: 1.00rem;
        padding-bottom: 6px;
        border-bottom: 1px solid var(--border-subtle);
        color: var(--text-main);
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
    function wpCloseDesktopDropdowns() {
      var openItems = document.querySelectorAll('.nav-item.is-open');
      for (var i = 0; i < openItems.length; i++) {
        openItems[i].classList.remove('is-open');
        var tr = openItems[i].querySelector('.nav-trigger');
        if (tr) tr.setAttribute('aria-expanded', 'false');
      }
    }
    document.addEventListener('click', function(e) {
      if (!e.target.closest('.nav-item')) {
        wpCloseDesktopDropdowns();
      }
    });
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape') {
        wpCloseImpressumModal();
        wpCloseBlueprintModal();
        wpCloseMobileMenu();
        wpCloseDesktopDropdowns();
      }
    });

    var wpAdvisorData = {
      'webdesign': {
        badge: 'Webdesign, Redesign & Webshop',
        title: 'Ein moderner Auftritt, der Vertrauen schafft und Anfragen auslöst',
        desc: 'Ob neue Unternehmens-Website, Überarbeitung eines bestehenden Auftritts oder eigener Webshop mit TWINT und Kreditkarten: Wir verbinden klares Design, verständliche Texte und einfache Selbstverwaltung.',
        kpi1Val: '100 % Mobil & SEO',
        kpi1Lbl: 'Smartphone, Tablet & Desktop abgestimmt',
        kpi2Val: '30 Min. kostenlos',
        kpi2Lbl: 'Persönliches Erstgespräch mit Jenny Ettle',
        ctaHref: 'kontakt.html?thema=webdesign',
        ctaLabel: 'Webprojekt unverbindlich besprechen'
      },
      'social': {
        badge: 'Social Media & Authentic Content Pilot',
        title: 'Aus Ihrem echten Arbeitsalltag werden regelmässige Beiträge & Reels',
        desc: 'Schluss mit ungenutzten Smartphone-Fotos: Nutzen Sie den Authentic Content Pilot (ACP) selbst nach unserer Einführung oder übergeben Sie Planung, Redaktion und Veröffentlichung an Je&Mi.',
        kpi1Val: 'Ab CHF 269.—/Mt.',
        kpi1Lbl: 'ACP Software im Jahresabo (ohne Betreuung)',
        kpi2Val: 'Flexibel betreut',
        kpi2Lbl: 'Auf Wunsch mit persönlicher Je&Mi-Redaktion',
        ctaHref: 'kontakt.html?thema=social-media',
        ctaLabel: 'ACP & Social Media kennenlernen'
      },
      'kampagnen': {
        badge: 'Google Ads, Social Ads & KI-Sichtbarkeit',
        title: 'Gezielte Kampagnen für neue Kunden, Mitarbeitende & ChatGPT',
        desc: 'Wir richten Google-Suchanzeigen, Meta- und LinkedIn-Kampagnen (inkl. Mitarbeitergewinnung) sowie Ihr offizielles Unternehmensprofil im ChatGPT Business Hub messbar und transparent ein.',
        kpi1Val: 'CHF 130.— Call',
        kpi1Lbl: 'ChatGPT Business Hub Einrichtung (oder PDF gratis)',
        kpi2Val: 'Klare KPIs',
        kpi2Lbl: 'Verständliche Berichte statt Zahlenflut',
        ctaHref: 'kontakt.html?thema=kampagnen',
        ctaLabel: 'Kampagnen-Potenzial prüfen'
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
  <!-- IMPRESSUM, AGB & DATENSCHUTZ MODAL -->
  <div class="wp-modal-backdrop" id="wpImpressumModal" role="dialog" aria-modal="true" aria-labelledby="wpImpTitle" data-allow-scroll="true" onclick="if(event.target===this)wpCloseImpressumModal()">
    <div class="wp-modal-dialog">
      <button type="button" class="wp-modal-close" aria-label="Fenster schliessen" onclick="wpCloseImpressumModal()">{SVG_CLOSE}</button>
      <div class="section-kicker">IMPRESSUM, AGB &amp; DATENSCHUTZ (SCHWEIZ / REVDSG)</div>
      <h2 style="font-size:1.45rem;margin-bottom:14px;" id="wpImpTitle">Je&amp;Mi thinking creation · Buchs AG</h2>
      <div class="wp-modal-checklist">
        <div class="wp-modal-check-item">{SVG_PIN}<span><strong>Verantwortliche Stelle:</strong> JeMi thinking &amp; creation, c/o Logo Parts GmbH, Titlisstrasse 3a, 5033 Buchs AG (Rechtssitz: Buchs AG, Handelsregisteramt Kanton Aargau)</span></div>
        <div class="wp-modal-check-item">{SVG_SHIELD}<span><strong>Inhaberin &amp; Registerdaten:</strong> Jenny Ettle · Rechtsform: Gesellschaft mit beschränkter Haftung · Handelsregister-Nr.: CH-020.4.000.614-3 · UID/MWST: CHE-101.171.946</span></div>
        <div class="wp-modal-check-item">{SVG_MAIL}<span><strong>Direktkontakt:</strong> E-Mail contact@je-mi.com · Telefon +41 78 223 21 80</span></div>
      </div>
      <p style="font-size:0.86rem;color:var(--text-body);line-height:1.6;margin-bottom:10px;">
        <strong>Allgemeine Geschäftsbedingungen (Eckpunkte):</strong> Das erste Beratungsgespräch, die darauf basierende Offerte (Gültigkeit 10 Tage) sowie die Konzeptübersicht sind unverbindlich und kostenfrei. Zusatzleistungen nach Aufwand werden mit CHF 130.— bis 180.— (exkl. MWST) verrechnet; Fahrtkosten CHF 0.80/km; Anzahlung 50 % bei Auftragserteilung. Nutzungsrechte für das finale Werk gehen nach vollständiger Bezahlung über. Es gilt Schweizer Recht, ausschliesslicher Gerichtsstand ist Aarau.
      </p>
      <p style="font-size:0.86rem;color:var(--text-body);line-height:1.6;margin-bottom:10px;">
        <strong>Datenschutzerklärung (Schweizer Datenschutzgesetz revDSG):</strong> Wir bearbeiten Personendaten im Einklang mit dem Schweizer Datenschutzgesetz (DSG) sowie, soweit anwendbar, der DSGVO. Angaben aus dem Kontakt- und Projektformular oder per E-Mail werden vertraulich ausschliesslich zur Bearbeitung Ihrer Anfrage und Vorbereitung eines Beratungsgesprächs verwendet.
      </p>
      <p style="font-size:0.83rem;color:var(--text-muted);line-height:1.55;margin-bottom:18px;">
        Diese Website lädt alle Schriften lokal ohne Weitergabe Ihrer IP-Adresse an externe Schriftarten-Server. Teile der Inhalte können mithilfe künstlicher Intelligenz unterstützt und vor Veröffentlichung redaktionell durch uns geprüft worden sein. Auskunfts- oder Löschwünsche richten Sie jederzeit an contact@je-mi.com.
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
      <h2 style="font-size:1.42rem;margin-bottom:10px;" id="wpBpTitle">Detailseite Leistungen, Webshop, ACP &amp; KI</h2>
      <p style="font-size:0.92rem;color:var(--text-body);margin-bottom:16px;" id="wpBpScope">
        In dieser kompakten Zeigeversion sind die Startseite sowie der 3-Schritte-Projektassistent bereits voll interaktiv ausgearbeitet. In der Vollversion folgt hier die komplette Detailseite.
      </p>
      <div class="wp-modal-checklist">
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Persönlich abgestimmt auf:</strong> <span id="wpBpPerson">Je&amp;Mi thinking creation · Jenny Ettle, Buchs AG</span></span></div>
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Einfache Text- &amp; Bildpflege:</strong> Neue Kundenprojekte, Teammitglieder und Angebote lassen sich im Studio-Cockpit jederzeit in Echtzeit ergänzen.</span></div>
        <div class="wp-modal-check-item">{SVG_CHECK}<span><strong>Schnell &amp; mobil-perfekt:</strong> Jede Unterseite lädt verzögerungsfrei ohne Google-Fonts und führt Interessenten direkt zum Erstgespräch.</span></div>
      </div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" onclick="wpCloseBlueprintModal()"><span>Projekt-Assistent &amp; Kontakt testen</span>{SVG_ARROW}</a>
        <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpCloseBlueprintModal()"><span>Zurück zur Vorschau</span></button>
      </div>
    </div>
  </div>
"""


def render_advisor_section() -> str:
    return f"""
  <!-- INTERAKTIVER ZIEL- & LOESUNGS-WEGWEISER -->
  <section data-section="projektberater" id="wegweiser" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="advisor_kicker">ORIENTIERUNG IN 15 SEKUNDEN · WAS IST IHR AKTUELLES ZIEL?</div>
        <h2 class="section-title" data-slot="advisor_title">Wählen Sie Ihren Schwerpunkt für die passende Lösung</h2>
        <p class="section-desc" data-wp-desc="true" data-slot="advisor_desc">
          Ob überzeugender Webauftritt, regelmässige Social-Media-Sichtbarkeit ohne Zeitverlust oder messbare Kampagnen für Kunden und Mitarbeitende: Wählen Sie Ihre Ausgangslage.
        </p>
      </div>

      <div class="advisor-shell">
        <div class="calc-option-grid" role="tablist" aria-label="Schwerpunkt wählen">
          <button type="button" class="calc-option-btn active" onclick="wpSelectAdvisor('webdesign', this)">
            <span class="calc-opt-title">1. Website, Redesign &amp; Shop</span>
            <span class="calc-opt-sub">Moderner Webauftritt oder Onlineshop mit TWINT, SEO &amp; klarer Führung</span>
          </button>
          <button type="button" class="calc-option-btn" onclick="wpSelectAdvisor('social', this)">
            <span class="calc-opt-title">2. Social Media &amp; ACP</span>
            <span class="calc-opt-sub">Alltagsfotos &amp; Kurzvideos mit KI und persönlicher Betreuung sichtbar machen</span>
          </button>
          <button type="button" class="calc-option-btn" onclick="wpSelectAdvisor('kampagnen', this)">
            <span class="calc-opt-title">3. Ads, Recruiting &amp; ChatGPT</span>
            <span class="calc-opt-sub">Google Ads, Social Ads für Kunden/Stellen &amp; ChatGPT Business Hub</span>
          </button>
        </div>

        <div class="advisor-result-box">
          <div>
            <span class="meta-badge" id="advBadge" style="margin-bottom:10px;">Webdesign, Redesign &amp; Webshop</span>
            <h3 style="font-size:1.28rem;margin-bottom:8px;" id="advTitle">Ein moderner Auftritt, der Vertrauen schafft und Anfragen auslöst</h3>
            <p style="font-size:0.92rem;color:var(--text-body);" id="advDesc">
              Ob neue Unternehmens-Website, Überarbeitung eines bestehenden Auftritts oder eigener Webshop mit TWINT und Kreditkarten: Wir verbinden klares Design, verständliche Texte und einfache Selbstverwaltung.
            </p>
          </div>
          <div>
            <div class="calc-kpi-grid">
              <div class="calc-kpi-box">
                <div class="calc-kpi-val" id="advKpi1Val">100 % Mobil &amp; SEO</div>
                <div class="calc-kpi-lbl" id="advKpi1Lbl">Smartphone, Tablet &amp; Desktop abgestimmt</div>
              </div>
              <div class="calc-kpi-box">
                <div class="calc-kpi-val" id="advKpi2Val">30 Min. kostenlos</div>
                <div class="calc-kpi-lbl" id="advKpi2Lbl">Persönliches Erstgespräch mit Jenny Ettle</div>
              </div>
            </div>
            <a href="kontakt.html?thema=webdesign" class="btn-cta btn-cta-primary" id="advCtaLink" style="width:100%;">
              <span id="advCtaText">Webprojekt unverbindlich besprechen</span>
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
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Social Media &amp; Authentic Content Pilot (ACP)\', \'Wie aus Smartphone-Fotos und Kurzvideos professionelle Beiträge und Reels entstehen (ACP ab CHF 269.—/Mt. oder persönlich betreut durch Je&amp;Mi)\', \'Jenny Ettle &amp; Team\')"><span>Praxisbeispiel ansehen</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="social-media.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>ACP &amp; Betreuung entdecken</span>{SVG_ARROW}</a>'
    )
    blog1_cta = (
        '<a href="downloads/jemi-chatgpt-business-hub-workbook.pdf" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Workbook (7 S. PDF) laden</span>' + SVG_FILE + "</a>"
    )
    blog_other_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'Marketing- &amp; KI-Praxiswissen\', \'Alle Leistungsdetails zu Google Ads, Social Ads, KPI-Dashboards und dem ChatGPT Business Hub\', \'Je&amp;Mi thinking creation\')"><span>Mehr erfahren</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="google-ads.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Mehr erfahren</span>{SVG_ARROW}</a>'
    )
    return f"""
  <!-- ACP BRUECKE 1: ECHTE SOCIAL-MEDIA- & MARKEN-EINBLICKE -->
  <section data-section="social-media" id="social-media" style="background-color:var(--bg-page);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="social_kicker">SOCIAL MEDIA &amp; ACP IN DER PRAXIS · DU MACHST DEINEN JOB, WIR MACHEN IHN SICHTBAR</div>
        <h2 class="section-title" data-slot="social_title">Echte Geschichten aus Ihrem Alltag statt künstlicher Stockfotos</h2>
        <p class="section-desc" data-wp-desc="true" data-slot="social_desc">
          Ihr Arbeitsalltag steckt voller Geschichten. Mit dem Authentic Content Pilot (ACP) und der persönlichen Begleitung von Je&amp;Mi entstehen aus Schnappschüssen, Kurzvideos und Sprachnotizen stimmige Beiträge für LinkedIn, Instagram, Facebook und Google.
        </p>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="pillar-card" data-wp-item="true">
          <div class="pillar-img-wrap-4x3">
            <img src="images/acp-stage-suncraft.jpg" alt="SunCraft Unternehmensauftritt über Website, Smartphone, Printbroschüre und Kundenversand" width="800" height="600" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge">360-Grad Auftritt</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--primary-text);white-space:nowrap;">SunCraft</span>
              </div>
              <h3 class="card-title-1">Ein Auftritt über alle Kanäle</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Ein überzeugender Auftritt endet nicht bei der Webseite: Für SunCraft verbinden wir Webdesign, Social Media, Printmedien und Kundenversand zu einer klaren Linie.
              </p>
            </div>
            {social_cta}
          </div>
        </div>

        <div class="pillar-card" data-wp-item="true">
          <div class="pillar-img-wrap-4x3">
            <img src="images/acp-stage-fussball.jpg" alt="Smartphone-Vorschau eines dynamischen Vereins- und Event-Beitrags aus dem Authentic Content Pilot" width="800" height="600" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-rose">Reels &amp; Fotoreels</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--accent-palette-1-strong);white-space:nowrap;">In 10 Minuten</span>
              </div>
              <h3 class="card-title-1">Aus Alltags-Clips wird Bewegtbild</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Wenn aus bis zu 15 kurzen Handyvideos oder einem Foto innert Minuten ein geschnittenes Reel mit Firmenfarben, Musik und Text für Feed und Story entsteht, steckt ACP dahinter.
              </p>
            </div>
            {social_cta}
          </div>
        </div>

        <div class="pillar-card" data-wp-item="true">
          <div class="pillar-img-wrap-4x3">
            <img src="images/acp-stage-kintex.jpg" alt="Smartphone-Vorschau einer markengerechten Produkt- und E-Commerce-Anzeige von Je&Mi" width="800" height="600" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-amber">Produkt &amp; Marke</span>
                <span style="font-size:0.75rem;font-weight:700;color:var(--accent-palette-4-strong);white-space:nowrap;">Mit Freigabe</span>
              </div>
              <h3 class="card-title-1">Sichtbarkeit mit voller Kontrolle</h3>
              <p style="font-size:0.89rem;color:var(--text-body);">
                Kein Beitrag geht ungeprüft online: Sie nutzen ACP selbstständig ab CHF 269.— pro Monat oder lassen Planung, Feinschliff und Koordination persönlich durch Je&amp;Mi betreuen.
              </p>
            </div>
            {social_cta}
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ACP BRUECKE 2: WISSEN, CHATGPT BUSINESS HUB & PRAXIS-IMPULSE -->
  <section data-section="blog" id="blog" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="blog_kicker">WISSEN &amp; PRAXIS-IMPULSE · KI, WERBUNG &amp; DIGITALE KLARHEIT</div>
        <h2 class="section-title" data-slot="blog_title">Konkrete Werkzeuge für Schweizer KMU statt Marketing-Fachchinesisch</h2>
        <p class="section-desc" data-wp-desc="true" data-slot="blog_desc">
          Als Mitglied der swissAI-Initiative zeigt Je&amp;Mi praxisnah, wie Sie künstliche Intelligenz, Suchmaschinen und Kennzahlen sinnvoll im Tagesgeschäft einsetzen.
        </p>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Praxis-Impuls #1 · ChatGPT</span>
              <span class="icon-box">{SVG_SPARK}</span>
            </div>
            <h3 class="card-title-1">ChatGPT Business Hub einrichten</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Übernehmen Sie Ihr offizielles Unternehmensprofil in ChatGPT in rund 60 Minuten: kostenlos mit unserem 7-seitigen PDF-Workbook oder gemeinsam im Einrichtungs-Call für CHF 130.—.
            </p>
          </div>
          {blog1_cta}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Praxis-Impuls #2 · KI &amp; Mensch</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">KI kann vieles, aber nicht alles</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Wir automatisieren wiederkehrende Fleissarbeit wie Entwürfe und Schnitt und übernehmen persönlich, was echte Erfahrung braucht: Strategie, Markenführung und Qualitätskontrolle.
            </p>
          </div>
          {blog_other_cta}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Praxis-Impuls #3 · Anfragen</span>
              <span class="icon-box">{SVG_CHART}</span>
            </div>
            <h3 class="card-title-1">Anfragen statt blosser Klickzahlen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Werbebudget wirkt erst, wenn Kampagne und Zielseite zusammenpassen: Warum klare nächste Schritte und individuelle KPI-Dashboards über den Erfolg bei Google und Meta entscheiden.
            </p>
          </div>
          {blog_other_cta}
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
        <div class="section-kicker" data-slot="faq_kicker">GUT ZU WISSEN · HÄUFIGE FRAGEN ZUR ZUSAMMENARBEIT</div>
        <h2 class="section-title" data-slot="faq_title">Klare Antworten vor unserem ersten Gespräch</h2>
        <p class="section-desc" data-wp-desc="true" data-slot="faq_desc">
          Alles Weitere klären wir unkompliziert und auf Augenhöhe in einem kostenlosen 30-minütigen Kennenlerngespräch.
        </p>
      </div>

      <div class="faq-list">
        <details class="faq-item" data-wp-item="true" open>
          <summary>
            <span>Was passiert nach meiner Anfrage bei Je&amp;Mi?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            In einem unverbindlichen und kostenfreien 30-minütigen Erstgespräch (persönlich nach Absprache oder bequem online über Microsoft Teams) lernen wir uns kennen, besprechen Ihre Ziele und prüfen ehrlich, welche Lösungen Ihr Unternehmen wirklich weiterbringen.
          </div>
        </details>

        <details class="faq-item" data-wp-item="true">
          <summary>
            <span>Was kostet eine Zusammenarbeit und wie wird offeriert?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Die Kosten richten sich nach Ihren Zielen und dem gewünschten Umfang. Nach unserem Erstgespräch erhalten Sie eine transparente, individuelle Offerte ohne versteckte Posten. Bei Werbekampagnen (Google Ads / Social Ads) unterscheiden wir sauber zwischen Ihrem Medienbudget und unserer Betreuung.
          </div>
        </details>

        <details class="faq-item" data-wp-item="true">
          <summary>
            <span>Arbeitet ihr auch mit Einzelunternehmen, Vereinen und kleineren KMU?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Ja, sehr gerne. Ob Einzelunternehmen, Praxis, lokaler Handwerksbetrieb, Sportverein, Start-up oder grösseres KMU: Dank unserer Erfahrung aus Konzernen, Mittelstand und Kleinbetrieben entwickeln wir Lösungen, die exakt zu Ihrer Grösse und Ihrem Budget passen.
          </div>
        </details>

        <details class="faq-item" data-wp-item="true">
          <summary>
            <span>Betreut und modernisiert ihr auch bestehende Websites oder Webshops?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Ja. Wir analysieren Ihren bestehenden Webauftritt oder Onlineshop ehrlich auf Benutzerführung, mobile Darstellung, Ladezeit und Suchmaschinen-Sichtbarkeit und begleiten Sie sowohl beim gezielten Redesign als auch in der laufenden Pflege.
          </div>
        </details>

        <details class="faq-item" data-wp-item="true">
          <summary>
            <span>Muss ich mich für den Authentic Content Pilot (ACP) mit KI auskennen?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Überhaupt nicht. Sie reichen einfach Fotos, kurze Handyvideos oder eine Sprachnotiz aus Ihrem Alltag ein. Bei der Einführung richten wir Firmenfarben, Logo und Tonalität für Sie ein. Jeder Beitrag wird erst nach Ihrer Freigabe (oder nach redaktioneller Prüfung durch Je&amp;Mi) veröffentlicht.
          </div>
        </details>

        <details class="faq-item" data-wp-item="true">
          <summary>
            <span>Wie unterstützt ihr uns konkret beim Einsatz von KI und ChatGPT?</span>
            {SVG_CHEVRON}
          </summary>
          <div class="faq-answer">
            Wir zeigen Ihnen praxisnah, wo KI im Arbeitsalltag Zeit spart, und richten beispielsweise Ihr verifiziertes Unternehmensprofil im <strong>ChatGPT Business Hub</strong> gemeinsam inkl. DNS-Eintrag ein (CHF 130.— pauschal oder kostenlos zur Selbsteinrichtung mit unserem 7-Seiten-Workbook).
          </div>
        </details>
      </div>
    </div>
  </section>
"""


LEISTUNGEN_SUBPAGES = [
    ("webdesign", "webdesign.html", "Webdesign", "Moderne Websites &amp; Redesigns"),
    ("webshop", "webshop.html", "Webshop", "E-Commerce mit TWINT, B2C &amp; B2B"),
    ("social-media", "social-media.html", "Social Media", "Authentic Content Pilot (ACP) &amp; Betreuung"),
    ("social-ads", "social-ads.html", "Social Ads", "Meta &amp; LinkedIn für Kunden &amp; Recruiting"),
    ("google-ads", "google-ads.html", "Google Ads", "Suche, Shopping &amp; regionale Kampagnen"),
    ("chatgpt-business-hub", "chatgpt-business-hub.html", "ChatGPT Business Hub", "Unternehmensprofil, Workbook &amp; Einrichtung"),
]
LEISTUNGEN_SLUGS = {s[0] for s in LEISTUNGEN_SUBPAGES} | {"leistungen"}


def render_v1_shell(filename: str, page_title: str, meta_desc: str, active_nav: str, body_html: str) -> str:
    def act(key: str) -> str:
        if key == "leistungen":
            return "active" if active_nav in LEISTUNGEN_SLUGS else ""
        return "active" if active_nav == key else ""

    def sub_act(key: str) -> str:
        return "active" if active_nav == key else ""

    mega_links_html = "\n".join(
        f'              <a href="{href}" class="nav-mega-link {sub_act(slug)}"><strong>{title}</strong><span>{desc}</span></a>'
        for slug, href, title, desc in LEISTUNGEN_SUBPAGES
    )
    mobile_sub_html = "\n".join(
        f'      <a href="{href}" onclick="wpCloseMobileMenu()"><span>{title}</span>{SVG_ARROW}</a>'
        for slug, href, title, desc in LEISTUNGEN_SUBPAGES
    )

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
  <link rel="stylesheet" href="fonts/je-mi-fonts.css">
  <style>
{SHARED_CSS}
  </style>
</head>
<body>

  <!-- TOP INFO BAR -->
  <div class="top-bar">
    <div class="container top-bar-inner">
      <div class="top-bar-left">
        <span class="top-bar-badge">{SVG_SHIELD}<span>swissAI Member · Buchs AG</span></span>
        <span>Webdesign, Webshop, Social Media, Ads &amp; KI · 30 Min. Erstgespräch kostenlos</span>
      </div>
      <div class="top-bar-links">
        <a href="mailto:contact@je-mi.com">{SVG_MAIL}<span data-slot="email">contact@je-mi.com</span></a>
        <a href="tel:+41782232180">{SVG_PHONE}<span data-slot="phone">+41 78 223 21 80</span></a>
      </div>
    </div>
  </div>

  <!-- STICKY HEADER (#UI-02 1-Zeilen-Navigation S-22) -->
  <header class="site-header" data-section="header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link" aria-label="Je&Mi thinking creation Startseite">
        <img src="images/logo-jemi.png" alt="Je&Mi thinking creation · Markenlogo" class="brand-logo-mark" width="44" height="44" data-slot="brand_logo">
        <div class="brand-text">
          <span class="brand-name" data-slot="brand_name">Je&amp;Mi</span>
          <span class="brand-sub" data-slot="brand_sub">thinking creation</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="nav-link {act('startseite')}" data-nav-href="index.html">Startseite</a>
        <div class="nav-item has-dropdown" data-mega-item="leistungen">
          <a href="leistungen.html" class="nav-link nav-trigger {act('leistungen')}" data-nav-href="leistungen.html" aria-haspopup="true" aria-expanded="false" aria-controls="megaLeistungen">
            <span>Leistungen</span>
            <svg class="nav-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </a>
          <div class="nav-mega" id="megaLeistungen" role="region" aria-label="Unterseiten Leistungen">
            <div class="nav-mega-panel">
{mega_links_html}
            </div>
          </div>
        </div>
        <a href="referenzen.html" class="nav-link {act('referenzen')}" data-nav-href="referenzen.html">Projekte</a>
        <a href="ueber-uns.html" class="nav-link {act('ueber-uns')}" data-nav-href="ueber-uns.html">Über uns</a>
        <a href="kontakt.html" class="nav-link {act('kontakt')}" data-nav-href="kontakt.html">Kontakt</a>
      </nav>

      <div class="header-actions">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" data-slot="header_cta">
          <span>Erstgespräch</span>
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
    <a href="leistungen.html" onclick="wpCloseMobileMenu()"><span>Leistungen (Übersicht)</span>{SVG_ARROW}</a>
    <div class="mobile-dropdown" aria-label="Leistungen Unterseiten">
{mobile_sub_html}
    </div>
    <a href="referenzen.html" onclick="wpCloseMobileMenu()"><span>Projekte &amp; Kundenstimmen</span>{SVG_ARROW}</a>
    <a href="ueber-uns.html" onclick="wpCloseMobileMenu()"><span>Über uns &amp; Team</span>{SVG_ARROW}</a>
    <a href="kontakt.html" onclick="wpCloseMobileMenu()"><span>Kontakt &amp; Erstgespräch</span>{SVG_ARROW}</a>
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
            <img src="images/logo-jemi.png" alt="Je&Mi thinking creation · Markenlogo" width="44" height="44" class="brand-logo-mark" loading="lazy" decoding="async">
            <div>
              <div style="font-family:var(--font-display);font-weight:600;font-size:1.02rem;color:var(--text-main);">Je&amp;Mi thinking creation</div>
              <div style="font-size:0.73rem;font-weight:700;color:var(--primary-text);text-transform:uppercase;letter-spacing:0.04em;">Marketing mit Persönlichkeit</div>
            </div>
          </div>
          <p style="font-size:0.87rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;" data-slot="footer_about">
            Gute Markenführung beginnt mit einer klaren Strategie. Kreatives Design erweckt Marken zum Leben. Zielgerichtetes Marketing macht sie sichtbar und erfolgreich.
          </p>
          <div style="display:flex;align-items:center;gap:10px;">
            <img src="images/swiss-ai-siegel.png" alt="swissAI Member Siegel" width="40" height="40" style="width:40px;height:40px;border-radius:4px;object-fit:contain;flex-shrink:0;background:#FFFFFF;border:1px solid var(--border-subtle);padding:2px;" loading="lazy" decoding="async">
            <span style="font-size:0.81rem;color:var(--text-main);font-weight:600;">c/o Logo Parts GmbH · Titlisstrasse 3a · 5033 Buchs AG</span>
          </div>
        </div>

        <div>
          <div class="footer-title">Leistungen</div>
          <ul class="footer-list">
            <li><a href="webdesign.html">Webdesign &amp; Redesign</a></li>
            <li><a href="webshop.html">Webshop &amp; E-Commerce</a></li>
            <li><a href="social-media.html">Social Media &amp; ACP</a></li>
            <li><a href="social-ads.html">Social Ads &amp; Recruiting</a></li>
            <li><a href="google-ads.html">Google Ads &amp; Shopping</a></li>
            <li><a href="chatgpt-business-hub.html">ChatGPT Business Hub</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Agentur &amp; Einblicke</div>
          <ul class="footer-list">
            <li><a href="referenzen.html">Unsere Projekte (SunCraft, Logo Parts, WD)</a></li>
            <li><a href="referenzen.html#kundenstimmen">9 Google-Bewertungen (5.0 Sterne)</a></li>
            <li><a href="ueber-uns.html">Jenny Ettle &amp; das 6-köpfige Team</a></li>
            <li><a href="downloads/jemi-chatgpt-business-hub-workbook.pdf" target="_blank" rel="noopener">ChatGPT Workbook (PDF)</a></li>
            <li><a href="index.html#faqs">Häufige Fragen (FAQ)</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Direktkontakt</div>
          <ul class="footer-list">
            <li><a href="mailto:contact@je-mi.com">{SVG_MAIL}<span>contact@je-mi.com</span></a></li>
            <li><a href="tel:+41782232180">{SVG_PHONE}<span>+41 78 223 21 80</span></a></li>
            <li><a href="{BOOKING_URL}" target="_blank" rel="noopener">{SVG_CALENDAR}<span>30-Min.-Termin online buchen</span></a></li>
            <li><a href="{LINKEDIN_URL}" target="_blank" rel="noopener">{SVG_LINKEDIN}<span>LinkedIn Je&amp;Mi</span></a></li>
            <li><a href="{INSTAGRAM_URL}" target="_blank" rel="noopener">{SVG_INSTAGRAM}<span>@jemi_thinkingandcreation</span></a></li>
            <li><button type="button" onclick="wpOpenImpressumModal()">Impressum, AGB &amp; Datenschutz</button></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 Je&amp;Mi thinking creation · Jenny Ettle, 5033 Buchs AG (CHE-101.171.946).</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Projekt anfragen &amp; Kontakt</a>
          <button type="button" onclick="wpOpenImpressumModal()" style="background:none;border:none;color:var(--text-body);cursor:pointer;font-family:inherit;font-size:0.82rem;min-height:34px;">Impressum &amp; Datenschutz</button>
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
  <link rel="stylesheet" href="fonts/je-mi-fonts.css">
  <style>
{SHARED_CSS}
  </style>
</head>
<body>

  <!-- TOP INFO BAR -->
  <div class="top-bar">
    <div class="container top-bar-inner">
      <div class="top-bar-left">
        <span class="top-bar-badge">{SVG_SHIELD}<span>swissAI Member · Buchs AG</span></span>
        <span>Webdesign, Webshop, Social Media, Ads &amp; KI · 30 Min. Erstgespräch kostenlos</span>
      </div>
      <div class="top-bar-links">
        <a href="mailto:contact@je-mi.com">{SVG_MAIL}<span data-slot="email">contact@je-mi.com</span></a>
        <a href="tel:+41782232180">{SVG_PHONE}<span data-slot="phone">+41 78 223 21 80</span></a>
      </div>
    </div>
  </div>

  <!-- STICKY HEADER (ZEIGEVERSION) -->
  <header class="site-header" data-section="header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link" aria-label="Je&Mi thinking creation Startseite">
        <img src="images/logo-jemi.png" alt="Je&Mi thinking creation · Markenlogo" class="brand-logo-mark" width="44" height="44" data-slot="brand_logo">
        <div class="brand-text">
          <span class="brand-name" data-slot="brand_name">Je&amp;Mi</span>
          <span class="brand-sub" data-slot="brand_sub">thinking creation</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="nav-link {nav_start}" data-nav-href="index.html">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#166534"/></svg>
          <span>Startseite</span>
        </a>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="leistungen.html" onclick="wpOpenBlueprintModal('Unsere Leistungen, ACP &amp; ChatGPT Business Hub', 'Alle Angebote gebündelt: Webdesign, Webshop mit TWINT, Social Media mit ACP (ab CHF 269.—/Mt. oder betreut), Google Ads, Social Ads &amp; ChatGPT Business Hub', 'Je&amp;Mi thinking creation · Buchs AG')">
          <span>Leistungen</span>
        </button>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="referenzen.html" onclick="wpOpenBlueprintModal('Unsere Projekte, 16 Kundenlogos &amp; 9 Google-Stimmen', 'Detaillierte Praxis-Einblicke (SunCraft, Logo Parts, WD Oensingen), 16 Schweizer Kundenlogos und alle 9 echten 5-Sterne Google-Rezensionen', 'Jenny Ettle &amp; Team')">
          <span>Projekte</span>
        </button>
        <button type="button" class="nav-link nav-link-preview" data-nav-href="ueber-uns.html" onclick="wpOpenBlueprintModal('Über Je&amp;Mi &amp; das 6-köpfige Team', 'Jenny Ettle, Mirela, Thorben, Desirée, Gjeneta und Sven: Erfahrung aus Konzernen, Mittelstand und Schweizer KMU', 'Je&amp;Mi thinking creation · Buchs AG')">
          <span>Über uns</span>
        </button>
        <a href="kontakt.html" class="nav-link {nav_kontakt}" data-nav-href="kontakt.html">
          <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true"><circle cx="4" cy="4" r="4" fill="#166534"/></svg>
          <span>Kontakt</span>
        </a>
      </nav>

      <div class="header-actions">
        <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm" data-slot="header_cta">
          <span>Erstgespräch</span>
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
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Leistungen, ACP &amp; ChatGPT Business Hub', 'Webdesign, Webshop, Social Media &amp; ACP, Google/Social Ads, Dashboards &amp; ChatGPT Business Hub', 'Jenny Ettle &amp; Team')">
      <span>Leistungen</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Projekte &amp; 9 Google-Rezensionen', 'SunCraft, Logo Parts, WD Oensingen, 16 Kundenlogos &amp; 9 echte 5.0-Sterne-Bewertungen', 'Je&amp;Mi thinking creation')">
      <span>Projekte</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <button type="button" class="mobile-nav-btn" onclick="wpCloseMobileMenu();wpOpenBlueprintModal('Über uns &amp; 6-köpfiges Team', 'Jenny Ettle, Mirela, Thorben, Desirée, Gjeneta &amp; Sven aus Buchs AG', 'Je&amp;Mi thinking creation')">
      <span>Über uns</span>
      <span class="preview-status-badge">Beim Ausbau</span>
    </button>
    <a href="kontakt.html" onclick="wpCloseMobileMenu()">Kontakt &amp; 3-Schritte Projekt-Assistent (Ausgearbeitet)</a>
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
            <img src="images/logo-jemi.png" alt="Je&Mi thinking creation · Markenlogo" width="44" height="44" class="brand-logo-mark" loading="lazy" decoding="async">
            <div>
              <div style="font-family:var(--font-display);font-weight:600;font-size:1.02rem;color:var(--text-main);">Je&amp;Mi thinking creation</div>
              <div style="font-size:0.73rem;font-weight:700;color:var(--primary-text);text-transform:uppercase;letter-spacing:0.04em;">Marketing mit Persönlichkeit</div>
            </div>
          </div>
          <p style="font-size:0.87rem;color:var(--text-body);line-height:1.6;margin-bottom:12px;" data-slot="footer_about">
            Persönliche Begleitung für Webdesign, E-Commerce, Social Media, Ads und KI aus 5033 Buchs AG.
          </p>
          <div style="font-size:0.83rem;color:var(--text-main);font-weight:600;">
            c/o Logo Parts GmbH · Titlisstrasse 3a · 5033 Buchs AG
          </div>
        </div>

        <div>
          <div class="footer-title">In dieser Vorschau aktiv</div>
          <ul class="footer-list">
            <li><a href="index.html">Startseite mit Leistungs-Übersicht</a></li>
            <li><a href="index.html#wegweiser">15-Sekunden Ziel-Wegweiser</a></li>
            <li><a href="kontakt.html">3-Schritte Projekt-Assistent &amp; Termin</a></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Detailseiten im Ausbau</div>
          <ul class="footer-list">
            <li><button type="button" onclick="wpOpenBlueprintModal('Unsere Leistungen im Detail', 'Webdesign, Webshop, ACP Social Media, Google/Social Ads, Dashboards &amp; ChatGPT Business Hub', 'Je&amp;Mi thinking creation')">Alle Leistungen &amp; ACP-Modelle</button></li>
            <li><button type="button" onclick="wpOpenBlueprintModal('Projekte &amp; Kundenstimmen', 'SunCraft, Logo Parts, WD Oensingen, 16 Kundenlogos &amp; alle 9 Google-Rezensionen', 'Jenny Ettle &amp; Team')">Projekte &amp; 16 Kundenlogos</button></li>
            <li><button type="button" onclick="wpOpenBlueprintModal('Über Je&amp;Mi &amp; Team', 'Jenny Ettle, Mirela, Thorben, Desirée, Gjeneta &amp; Sven persönlich vorgestellt', 'Je&amp;Mi thinking creation')">Über uns &amp; 6-köpfiges Team</button></li>
          </ul>
        </div>

        <div>
          <div class="footer-title">Direktkontakt</div>
          <ul class="footer-list">
            <li><a href="mailto:contact@je-mi.com">{SVG_MAIL}<span>contact@je-mi.com</span></a></li>
            <li><a href="tel:+41782232180">{SVG_PHONE}<span>+41 78 223 21 80</span></a></li>
            <li><a href="{BOOKING_URL}" target="_blank" rel="noopener">{SVG_CALENDAR}<span>30-Min.-Termin online buchen</span></a></li>
            <li><button type="button" onclick="wpOpenImpressumModal()">Impressum, AGB &amp; Datenschutz</button></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 Je&amp;Mi thinking creation · Jenny Ettle, 5033 Buchs AG (CHE-101.171.946).</div>
        <div style="display:flex;gap:16px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" style="color:var(--primary-text);font-weight:700;">Projekt anfragen &amp; Kontakt</a>
          <button type="button" onclick="wpOpenImpressumModal()" style="background:none;border:none;color:var(--text-body);cursor:pointer;font-family:inherit;font-size:0.82rem;min-height:34px;">Impressum &amp; Datenschutz</button>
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
    def service_cta(label: str, anchor: str, bp_title: str, bp_desc: str) -> str:
        if is_v2:
            return f'<button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal(\'{bp_title}\', \'{bp_desc}\', \'Jenny Ettle &amp; Team\')"><span>{label}</span>{SVG_ARROW}</button>'
        return f'<a href="{anchor}" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>{label}</span>{SVG_ARROW}</a>'

    proj_cta = (
        f'<button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpOpenBlueprintModal(\'Unsere Projekte &amp; 16 Schweizer Kunden\', \'SunCraft, Logo Parts, WD Oensingen, 16 Kundenlogos &amp; alle 9 Google-Rezensionen\', \'Je&amp;Mi thinking creation\')"><span>Alle Projekte ansehen</span>{SVG_ARROW}</button>'
        if is_v2
        else f'<a href="referenzen.html" class="btn-cta btn-cta-outline btn-sm"><span>Alle Projekte ansehen</span>{SVG_ARROW}</a>'
    )

    v2_expansion_block = ""
    if is_v2:
        v2_expansion_block = f"""
  <!-- TRANSPARENTE AUSBAU-UEBERSICHT IN DER ZEIGEVERSION -->
  <section class="preview-scope-section" data-section="ausbau-vorschau">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUSBAU ZUR VOLLSTÄNDIGEN AGENTUR-WEBSEITE</div>
        <h2 class="section-title">Drei gebündelte Detailseiten ersetzen dreizehn verstreute Einzelseiten</h2>
        <p class="section-desc" data-wp-desc="true">
          In dieser Zeigeversion erleben Sie bereits die Startseite sowie den 3-Schritte Projekt-Assistenten. In der Vollversion bündeln diese drei klar strukturierten Hauptseiten Ihr gesamtes Leistungs- und Referenz-Portfolio:
        </p>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="preview-module-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 1 · Leistungen</span>
              <span class="icon-box">{SVG_LAYOUT}</span>
            </div>
            <h3 class="card-title-1">Leistungen, ACP &amp; KI-Hub</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Webdesign, Webshop mit TWINT, Social Media mit ACP (ab CHF 269.—/Mt. oder betreut), Google &amp; Social Ads, Dashboards sowie der ChatGPT Business Hub.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Unsere Leistungen, ACP &amp; ChatGPT Business Hub', 'Alle bisherigen Leistungs-Unterseiten übersichtlich vereint inklusive PDF-Workbook und ehrlicher Eignungs-Prüfung für Ads', 'Je&amp;Mi thinking creation')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>

        <div class="preview-module-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 2 · Projekte</span>
              <span class="icon-box">{SVG_TARGET}</span>
            </div>
            <h3 class="card-title-1">Projekte, 16 Logos &amp; 9 Stimmen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Ausführliche Fallbeispiele zu SunCraft, Logo Parts und WD Oensingen, Ihre 16 Kundenlogos sowie alle 9 verifizierten 5-Sterne Google-Bewertungen.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Projekte &amp; Kundenbewertungen', 'Starker Vertrauensbeweis mit echten Zahlen, 16 Schweizer Kundenlogos und allen 9 Google-Rezensionen ohne Drittanbieter-Widget-Tracking', 'Jenny Ettle &amp; Team')">
            <span>Inhalt ansehen</span>
            {SVG_ARROW}
          </button>
        </div>

        <div class="preview-module-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="preview-status-badge">Unterseite 3 · Über uns</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Jenny Ettle &amp; 6-köpfiges Team</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Persönliche Vorstellung aller sechs Fachpersonen (Jenny, Mirela, Thorben, Desirée, Gjeneta &amp; Sven), Ihre vier Grundwerte und echte Workshop-Einblicke.
            </p>
          </div>
          <button type="button" class="btn-cta btn-cta-outline btn-sm" style="width:100%;" onclick="wpOpenBlueprintModal('Über Je&amp;Mi thinking creation', 'Leidenschaft trifft Erfahrung aus Konzernen, Mittelstand und KMU – mit allen 6 Teammitgliedern und swissAI-Mitgliedschaft', 'Jenny Ettle · Buchs AG')">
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
          <div class="section-kicker" data-slot="hero_kicker">PERSÖNLICH · KREATIV · ENGAGIERT · JE&amp;MI THINKING CREATION BUCHS AG</div>
          <h1 class="hero-title" data-slot="hero_title">
            Marketing mit <span>Persönlichkeit.</span>
          </h1>
          <p class="hero-lead" data-slot="hero_lead">
            Hinter Je&amp;Mi stehen Jenny Ettle und ihr sechsköpfiges Team. Gemeinsam verbinden wir kreative Ideen, langjährige Erfahrung und sinnvolle KI-Werkzeuge, um Ihr Unternehmen unkompliziert, individuell und nachhaltig sichtbar zu machen.
          </p>
          <div class="hero-quote-line">
            <span><strong>Kurze Entscheidungswege:</strong> Eine persönliche Ansprechpartnerin auf Augenhöhe</span>
            <span style="color:var(--primary-text);font-weight:700;">30 Min. Kennenlernen kostenlos</span>
          </div>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary" data-slot="hero_cta_primary">
              <span>Erstgespräch vereinbaren</span>
              {SVG_ARROW}
            </a>
            <a href="#wegweiser" class="btn-cta btn-cta-outline" data-slot="hero_cta_secondary">
              <span>Lösung in 15 Sek. finden</span>
            </a>
          </div>
        </div>

        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Webdesign &amp; Webshops</span>
            <span class="hero-badge-lbl">Modern, mobil-optimiert &amp; selbst pflegbar</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Social Media &amp; ACP</span>
            <span class="hero-badge-lbl">Alltagsgeschichten effizient sichtbar machen</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Google &amp; Social Ads</span>
            <span class="hero-badge-lbl">Gezielte Anfragen &amp; Mitarbeitergewinnung</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">9 Google-Rezensionen</span>
            <span class="hero-badge-lbl">5.0 Sterne für Tempo, Ideen &amp; Verlässlichkeit</span>
          </div>
        </div>
      </div>

      <div class="hero-media-card">
        <img src="images/jenny-hero-buehne.jpg" alt="Jenny Ettle, Inhaberin von Je&Mi thinking creation in Buchs AG" width="1080" height="810" fetchpriority="high" decoding="async" data-slot="hero_image">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:var(--primary-text);">Jenny Ettle &amp; Team · 5033 Buchs AG</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Persönlich, individuell und lösungsorientiert an Ihrer Seite</div>
        </div>
      </div>
    </div>
  </section>

  <!-- SECHS KERNLEISTUNGEN (GERAHMTE KARTEN 2x3) -->
  <section data-section="kernangebote" id="leistungen-uebersicht" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="pillars_kicker">UNSERE LEISTUNGEN · IHRE IDEEN, UNSERE LÖSUNGEN</div>
        <h2 class="section-title" data-slot="pillars_title">Von der ersten Idee bis zum messbaren digitalen Auftritt</h2>
        <p class="section-desc" data-wp-desc="true" data-slot="pillars_desc">
          Wir kennen die Herausforderungen von kleinen und mittelgrossen Unternehmen aus eigener Praxis und bündeln Gestaltung, Technik, Inhalte und Kampagnen aus einer Hand.
        </p>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">01 · Webauftritt</span>
              <span class="icon-box">{SVG_LAYOUT}</span>
            </div>
            <h3 class="card-title-1">Webdesign &amp; Redesign</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Moderne Websites, die mehr können als gut aussehen: klare Struktur, verständliche Texte und gezielte Benutzerführung zu neuen Kontaktanfragen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Individuelles Design passend zur Marke</span></div>
              <div class="check-item">{SVG_CHECK}<span>Optimiert für Smartphone, Tablet &amp; Google</span></div>
            </div>
          </div>
          {service_cta("Mehr zu Webdesign", "webdesign.html", "Webdesign &amp; Redesign", "Konzept, Texte, Design, mobile Optimierung, SEO-Grundlagen und persönliche Betreuung nach dem Livegang")}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">02 · E-Commerce</span>
              <span class="icon-box">{SVG_SHOP}</span>
            </div>
            <h3 class="card-title-1">Webshop &amp; Online-Verkauf</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Verkaufen Sie Produkte, Gutscheine oder Dienstleistungen rund um die Uhr über Ihren eigenen Vertriebskanal für Privat- und Geschäftskunden.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>TWINT, Kreditkarten, PayPal &amp; Versandlogik</span></div>
              <div class="check-item">{SVG_CHECK}<span>Produkte &amp; Lager einfach selbst verwalten</span></div>
            </div>
          </div>
          {service_cta("Mehr zu Webshops", "webshop.html", "Webshop &amp; E-Commerce", "Individuelle B2C- und B2B-Onlineshops mit TWINT, Bestellautomatisierung, Schnittstellen und mobiler Verkaufsoptimierung")}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">03 · Sichtbarkeit</span>
              <span class="icon-box">{SVG_SHARE}</span>
            </div>
            <h3 class="card-title-1">Social Media &amp; ACP</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Authentische Inhalte aus Ihrem Betriebsalltag für LinkedIn, Instagram, Facebook und Google, unterstützt durch den Authentic Content Pilot.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>ACP selbst nutzen (ab CHF 269.—/Mt.)</span></div>
              <div class="check-item">{SVG_CHECK}<span>Oder persönlich betreut durch Je&amp;Mi</span></div>
            </div>
          </div>
          {service_cta("Mehr zu Social Media", "social-media.html", "Social Media &amp; Authentic Content Pilot", "Fotos, Videos und Sprachnotizen in fertige Reels und Beiträge verwandeln – selbstständig oder mit Je&amp;Mi-Redaktion")}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">04 · Suchmaschinen</span>
              <span class="icon-box">{SVG_TARGET}</span>
            </div>
            <h3 class="card-title-1">Google Ads &amp; SEO</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Werden Sie genau dann gefunden, wenn potenzielle Kundinnen und Kunden in Ihrer Region aktiv nach Ihren Leistungen oder Produkten suchen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Google Suche, Shopping &amp; regionale Ausrichtung</span></div>
              <div class="check-item">{SVG_CHECK}<span>Klare Anfrage-Messung statt Klick-Zufall</span></div>
            </div>
          </div>
          {service_cta("Mehr zu Google Ads", "google-ads.html", "Google Ads &amp; Suchmaschinenoptimierung", "Durchdachte Kampagnenstruktur, Zielseiten-Prüfung und transparente Berichte auf Basis konkreter Anfragen")}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-berry">05 · Kampagnen</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Social Ads &amp; Recruiting</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Erreichen Sie auf Instagram, Facebook und LinkedIn neue Kunden sowie passende Mitarbeitende, die noch gar nicht aktiv auf Stellensuche sind.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Anzeigenbilder, Kurzvideos &amp; A/B-Tests</span></div>
              <div class="check-item">{SVG_CHECK}<span>Einfache Smartphone-Anfrage &amp; Bewerbung</span></div>
            </div>
          </div>
          {service_cta("Mehr zu Social Ads", "social-ads.html", "Social Media Ads für Kunden &amp; Mitarbeitende", "Zielgruppendefinition, Anzeigenvideos, Smartphone-Formulare und laufende Optimierung auf Meta &amp; LinkedIn")}
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-terracotta">06 · KI &amp; Daten</span>
              <span class="icon-box">{SVG_CHART}</span>
            </div>
            <h3 class="card-title-1">ChatGPT Hub &amp; Dashboards</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Sichern Sie Ihr Unternehmensprofil in ChatGPT und bündeln Sie Ihre wichtigsten Marketing- und Verkaufskennzahlen übersichtlich an einem Ort.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>ChatGPT Business Hub (Workbook oder CHF 130.—)</span></div>
              <div class="check-item">{SVG_CHECK}<span>Individuelle KPI-Dashboards &amp; Strategie</span></div>
            </div>
          </div>
          {service_cta("Mehr zu KI & Dashboards", "chatgpt-business-hub.html", "ChatGPT Business Hub &amp; KPI-Dashboards", "Unternehmensprofil in ChatGPT verifizieren sowie automatisierte Kennzahlen-Dashboards für fundierte Entscheide")}
        </div>
      </div>
    </div>
  </section>

  <!-- OFFENER SCHWEIZER EDITORIAL-RHYTHMUS (#UI-24 REGEL 3: HAARLINIEN-SPALTEN STATT KAESTCHEN-MONOTONIE) -->
  <section data-section="orientierung" id="arbeitsweise" style="background-color:var(--bg-page);padding-top:12px;">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="steps_kicker">SO ARBEITEN WIR · TRANSPARENT, PERSÖNLICH &amp; AUF AUGENHÖHE</div>
        <h2 class="section-title" data-slot="steps_title">Von der ersten Idee bis zum gemeinsamen Erfolg</h2>
      </div>

      <div class="grid-3">
        <div class="editorial-col">
          <div>
            <div class="editorial-num">Schritt 01 · Kennenlernen &amp; Analyse</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Zuhören und die richtigen Fragen stellen</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Wir lernen Ihr Unternehmen, Ihre Region und Ihre Herausforderungen persönlich kennen und definieren gemeinsam klare, realistische Ziele ohne Umwege.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Ehrliche Einschätzung ab dem ersten Gespräch</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Schritt 02 · Strategie &amp; Umsetzung</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Durchdacht planen, zügig realisieren</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Aus Ihren Ideen entsteht ein stimmiges Konzept. Ob Webdesign, Webshop, Social Media, Kampagnen oder Print: Wir setzen mit Sorgfalt, Kreativität und Tempo um.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Direkte Abstimmung ohne Agentur-Bürokratie</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Schritt 03 · Betreuung &amp; Weiterentwicklung</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Verlässlich an Ihrer Seite nach dem Livegang</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Unsere Begleitung endet nicht mit der Veröffentlichung. Wir werten Ergebnisse verständlich aus, optimieren laufend und entwickeln neue Impulse mit Ihnen weiter.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Jederzeit Klarheit über Stand und nächste Schritte</div>
        </div>
      </div>
    </div>
  </section>

{render_advisor_section()}

  <!-- REFERENZ-HIGHLIGHT SUNCRAFT & KUNDENSTIMMEN-STECKBRIEF (ASYMMETRISCHER 7/5 SPLIT) -->
  <section data-section="referenz-highlight" id="suncraft-einblick" style="background-color:var(--bg-page);">
    <div class="container split-2-1">
      <div class="content-card">
        <div>
          <div class="section-kicker" data-slot="about_kicker">AUS UNSEREN PROJEKTEN · SUNCRAFT, LOGO PARTS, WD OENSINGEN &amp; MEHR</div>
          <h2 style="font-size:1.68rem;margin-bottom:14px;" data-slot="about_title">Wenn Website, Social Media und Print aus einem Guss sprechen</h2>
          <p style="font-size:0.95rem;color:var(--text-body);margin-bottom:14px;" data-slot="about_text_1">
            Ein überzeugender Unternehmensauftritt endet nicht bei der Startseite. Für <strong>SunCraft Energiedienstleistungen</strong> verbinden wir Webdesign, Social Media, Printmedien und Kundenversand zu einer einheitlichen Kommunikation.
          </p>
          <p style="font-size:0.93rem;color:var(--text-body);margin-bottom:16px;" data-slot="about_text_2">
            Genauso individuell begleiten wir Onlineshops wie <strong>Logo Parts</strong> (Sport &amp; Gesundheit, Versand innert 48 Stunden), Traditions-Fachgeschäfte wie <strong>WD Oensingen</strong> (Hi-Fi &amp; Heimkino seit 1991), Praxen, Sportvereine und Dienstleister in der Deutschschweiz.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span><strong>Über 16 betreute Marken &amp; KMU:</strong> Von Aargau und Zürich bis Solothurn und Basel</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Sechsköpfiges Kernteam:</strong> Strategie, Web/Shop, Social Media, Daten &amp; Administration</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>swissAI Member:</strong> Geprüfte Qualität beim verantwortungsvollen KI-Einsatz</span></div>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center;">
          <a href="kontakt.html" class="btn-cta btn-cta-primary btn-sm"><span>Eigenes Projekt besprechen</span>{SVG_ARROW}</a>
          {proj_cta}
        </div>
      </div>

      <div class="hours-aside-panel">
        <div>
          <div class="section-kicker">DAS SAGEN UNSERE KUNDEN · GOOGLE</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px;">
            <h2 style="font-size:1.52rem;">9 × 5.0 Sterne</h2>
            {SVG_STARS_5}
          </div>

          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:4px;padding:12px 14px;">
              <p style="font-size:0.84rem;color:var(--text-body);margin-bottom:6px;">«Jenny ist eine Macherin, setzt sehr schnell um, bringt wertvolle Vorschläge und übernimmt Verantwortung für das Endprodukt.»</p>
              <div style="font-size:0.77rem;font-weight:700;color:var(--primary-text);">Melanie Lioi · Google-Rezension</div>
            </div>
            <div style="background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:4px;padding:12px 14px;">
              <p style="font-size:0.84rem;color:var(--text-body);margin-bottom:6px;">«Je&amp;Mi hat für mich einen Webshop erstellt: super professionell, unglaublich schnell, mitdenkend und lösungsorientiert.»</p>
              <div style="font-size:0.77rem;font-weight:700;color:var(--primary-text);">Christine Wüest · Google-Rezension</div>
            </div>
            <div style="background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:4px;padding:12px 14px;">
              <p style="font-size:0.84rem;color:var(--text-body);margin-bottom:6px;">«Alle Arbeiten wurden zu unserer vollsten Zufriedenheit zeitnah und korrekt ausgeführt. Wärmstens weiterzuempfehlen.»</p>
              <div style="font-size:0.77rem;font-weight:700;color:var(--primary-text);">Marco Baschung · Google-Rezension</div>
            </div>
          </div>
        </div>

        <div style="padding-top:12px;border-top:1px solid var(--border-strong);font-size:0.84rem;color:var(--text-body);display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
          <strong>Direktkontakt Buchs AG:</strong>
          <a href="tel:+41782232180" class="inline-touch-link" style="color:var(--primary-text);font-weight:700;">+41 78 223 21 80</a>
        </div>
      </div>
    </div>
  </section>

{v2_expansion_block}
{render_acp_bridge_sections(is_v2=is_v2)}
{render_faqs_section()}
"""


V1_LEISTUNGEN_BODY = f"""
  <!-- HERO LEISTUNGEN -->
  <section class="hero-section" data-section="hero-leistungen">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">UNSERE LEISTUNGEN · JE&amp;MI THINKING CREATION BUCHS AG</div>
          <h1 class="hero-title">Gute Ideen verdienen eine <span>starke Umsetzung.</span></h1>
          <p class="hero-lead">
            Wir verbinden Strategie, Gestaltung, moderne Web-Technologie und KI-gestütztes Marketing, um Ihr Unternehmen sichtbar zu machen. Persönlich, transparent und exakt abgestimmt auf Ihre Ziele und Ihr Budget.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary"><span>Projekt gemeinsam starten</span>{SVG_ARROW}</a>
            <a href="#social-media-acp" class="btn-cta btn-cta-outline"><span>Social Media &amp; ACP</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Web &amp; E-Commerce</span>
            <span class="hero-badge-lbl">Websites, Redesigns &amp; TWINT-Webshops</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Social Media &amp; KI</span>
            <span class="hero-badge-lbl">ACP-System, Ads, ChatGPT Hub &amp; KPIs</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/team-workshop-buehne.jpg" alt="Jenny Ettle und Team bei der gemeinsamen Konzept- und Strategiebesprechung" width="1080" height="810" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">4 klare Phasen · Von Analyse bis Weiterentwicklung</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Sie stehen im Mittelpunkt – wir kümmern uns um die Umsetzung</div>
        </div>
      </div>
    </div>
  </section>

  <!-- WEBDESIGN & WEBSHOP / E-COMMERCE -->
  <section data-section="web-und-shop" id="web-und-shop" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">WEBDESIGN &amp; E-COMMERCE · IHR DIGITALES FUNDAMENT</div>
        <h2 class="section-title">Websites und Webshops, die Besucher in Kunden verwandeln</h2>
        <p class="section-desc" data-wp-desc="true">
          Ein schöner erster Eindruck allein reicht nicht. Entscheidend ist, dass Besucher sofort verstehen, wofür Ihr Unternehmen steht, und ohne Hürden anfragen oder bestellen können.
        </p>
      </div>

      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Webdesign &amp; Redesign</span>
              <span class="icon-box">{SVG_LAYOUT}</span>
            </div>
            <h3 class="card-title-1">Professioneller Webauftritt mit klarer Struktur</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Viele KMU kennen das: Die bestehende Seite wirkt veraltet, Kontaktwege sind unklar oder jede kleine Textänderung ist mühsam. Wir schaffen einen Auftritt, der zu Ihrer Marke passt und auf Wunsch einfach selbst pflegbar bleibt.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span><strong>Konzept &amp; Texte:</strong> Aktive Unterstützung bei Seitenstruktur und verständlicher Sprache</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Alle Geräte &amp; SEO:</strong> Saubere Darstellung auf Smartphone, Tablet und Desktop inkl. Google-Grundlagen</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Kontakt &amp; Terminbuchung:</strong> Klare Formulare und direkte Buchungsmöglichkeiten</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Betreuung nach Livegang:</strong> Wartung, Auswertung und laufende Weiterentwicklung</span></div>
            </div>
          </div>
          <div class="card-link-row">
            <a href="webdesign.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Webdesign ansehen</span>{SVG_ARROW}</a>
            <a href="kontakt.html?thema=webdesign" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Website oder Redesign besprechen</span>{SVG_ARROW}</a>
          </div>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Webshop &amp; E-Commerce</span>
              <span class="icon-box">{SVG_SHOP}</span>
            </div>
            <h3 class="card-title-1">Rund um die Uhr online verkaufen (B2C &amp; B2B)</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Ob Einzelhandel, Hersteller, Dienstleister (Gutscheine &amp; digitale Produkte) oder Grosshandel mit Händlerkonditionen: Wir bauen Ihren unabhängigen Verkaufskanal in fünf strukturierten Schritten auf.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span><strong>Schweizer Zahlungsarten:</strong> TWINT, Kreditkarten, PayPal und Vorkasse nahtlos eingebunden</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Einfache Selbstverwaltung:</strong> Produkte, Varianten, Preise, Rabatte und Lager selbst pflegen</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Wächst mit Ihnen:</strong> Mehrsprachigkeit, Abonnements, Google Shopping &amp; Warenwirtschaft</span></div>
              <div class="check-item">{SVG_CHECK}<span><strong>Verkaufsfokus:</strong> Schnelle Ladezeit und unkomplizierter mobiler Bestellablauf</span></div>
            </div>
          </div>
          <div class="card-link-row">
            <a href="webshop.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Webshop ansehen</span>{SVG_ARROW}</a>
            <a href="kontakt.html?thema=webshop" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Webshop-Offerte anfragen</span>{SVG_ARROW}</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- SOCIAL MEDIA & AUTHENTIC CONTENT PILOT (ACP) -->
  <section data-section="social-media-acp" id="social-media-acp" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">SOCIAL MEDIA · KI · AUTHENTIC CONTENT PILOT (ACP)</div>
        <h2 class="section-title">So viel Unterstützung bei Social Media, wie Sie brauchen</h2>
        <p class="section-desc" data-wp-desc="true">
          Im Tagesgeschäft bleiben Fotos auf dem Smartphone liegen und Beiträge erscheinen unregelmässig. Mit ACP (Software ab CHF 269.— pro Monat im Jahresabo) und Je&amp;Mi wählen Sie zwischen zwei klaren Wegen:
        </p>
      </div>

      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Modell A · Selbstständig</span>
              <span class="icon-box">{SVG_SPARK}</span>
            </div>
            <h3 class="card-title-1">ACP selbst nutzen (mit Je&amp;Mi-Einführung)</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Sie betreuen Ihre Kanäle (LinkedIn, Instagram, Facebook, Google) selbstständig und nutzen ACP, um aus Fotos, Videos und Sprachnotizen fertige Beiträge und Reels zu erstellen.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Einrichtung &amp; persönliche Einführung durch Je&amp;Mi</span></div>
              <div class="check-item">{SVG_CHECK}<span>Exakte Anpassung an Firmenfarben, Logo und Branchenton</span></div>
              <div class="check-item">{SVG_CHECK}<span>KI-Beitragsentwürfe, Bildaufbereitung &amp; automatischer Reels-Schnitt</span></div>
              <div class="check-item">{SVG_CHECK}<span>Redaktionskalender &amp; Veröffentlichung erst nach Ihrer Freigabe</span></div>
            </div>
          </div>
          <div class="card-link-row">
            <a href="social-media.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Social Media &amp; ACP</span>{SVG_ARROW}</a>
            <a href="kontakt.html?thema=social-media" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>ACP-Einführung anfragen</span>{SVG_ARROW}</a>
          </div>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Modell B · Persönlich betreut</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">ACP kombiniert mit Je&amp;Mi-Betreuung</h3>
            <p style="font-size:0.91rem;color:var(--text-body);">
              Die Kombination macht den Unterschied: ACP automatisiert wiederkehrende Produktionsschritte, während Je&amp;Mi Ihre Redaktion, Strategie und Qualitätskontrolle persönlich übernimmt.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Feste persönliche Ansprechperson bei Je&amp;Mi</span></div>
              <div class="check-item">{SVG_CHECK}<span>Laufende Themen- und Inhaltsplanung für Ihr Unternehmen</span></div>
              <div class="check-item">{SVG_CHECK}<span>Redaktionelle Prüfung sowie textliche und gestalterische Veredelung</span></div>
              <div class="check-item">{SVG_CHECK}<span>Koordination der Veröffentlichungen &amp; laufende Marketingberatung</span></div>
            </div>
          </div>
          <div class="card-link-row">
            <a href="social-media.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Social Media &amp; ACP</span>{SVG_ARROW}</a>
            <a href="kontakt.html?thema=social-media" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Individuelle Betreuungs-Offerte</span>{SVG_ARROW}</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- GOOGLE ADS, SOCIAL ADS & RECRUITING -->
  <section data-section="ads-und-ki" id="ads-und-ki" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">GOOGLE ADS &amp; SOCIAL MEDIA ADS · KEINE WERBUNG AUF GUT GLÜCK</div>
        <h2 class="section-title">Kampagnen, die auf konkrete Anfragen und Bewerbungen ausgerichtet sind</h2>
        <p class="section-desc" data-wp-desc="true">
          Nicht jede Werbemassnahme ist für jede Ausgangslage sofort sinnvoll. Wir prüfen ehrlich vorab Ihre Ziele, Ihre Zielseite und Ihr Budget – und behalten Konten sowie Messwerte für Sie transparent.
        </p>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Google Ads &amp; SEO</span>
              <span class="icon-box">{SVG_TARGET}</span>
            </div>
            <h3 class="card-title-1">Aktive Nachfrage in Ihrer Region abholen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Google Suchanzeigen, Google Shopping für Onlineshops und Performance Max – kombiniert mit Suchbegriff-Analyse, Zielseiten-Optimierung und sauberer Anfrage-Messung.
            </p>
          </div>
          <a href="google-ads.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Google Ads</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-berry">Social Ads · Kunden</span>
              <span class="icon-box">{SVG_SHARE}</span>
            </div>
            <h3 class="card-title-1">Sichtbar sein, bevor aktiv gesucht wird</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Aufmerksamkeitsstarke Bild-, Karussell- und Kurzvideo-Anzeigen (auf Wunsch mit Untertiteln) auf Instagram, Facebook und LinkedIn mit klarem Weg zur Anfrage.
            </p>
          </div>
          <a href="social-ads.html" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Social Ads</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Social Recruiting</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Die richtigen Mitarbeitenden gewinnen</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              80 Prozent passender Fachkräfte suchen nicht aktiv auf Jobportalen, sind aber offen für einen Wechsel. Wir zeigen Ihren Arbeitsalltag mit einfacher Smartphone-Bewerbung.
            </p>
          </div>
          <a href="social-ads.html#ziele-social-ads" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Details zu Recruiting-Ads</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>

  <!-- CHATGPT BUSINESS HUB & DASHBOARDS (7/5 SPLIT) -->
  <section data-section="chatgpt-und-dashboards" id="chatgpt-hub" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container split-2-1">
      <div class="content-card">
        <div>
          <div class="section-kicker">CHATGPT BUSINESS HUB · IN 60 MINUTEN VERIFIZIERT</div>
          <h2 style="font-size:1.62rem;margin-bottom:14px;">Ihr Unternehmensprofil in ChatGPT einrichten und pflegen</h2>
          <p style="font-size:0.94rem;color:var(--text-body);margin-bottom:14px;">
            Im offiziellen ChatGPT Business Hub können Sie Ihr Unternehmensprofil übernehmen, Website, Kontaktdaten und Angebot hinterlegen sowie nach der DNS-Verifizierung Statistiken zu Erwähnungen und Website-Klicks einsehen.
          </p>
          <div class="check-list">
            <div class="check-item">{SVG_CHECK}<span><strong>Option 1 – Selbst einrichten (Gratis-Workbook):</strong> Unser 7-seitiges PDF-Workbook führt Sie mit Prompt, Arbeitsfeldern und Checkliste Schritt für Schritt ans Ziel.</span></div>
            <div class="check-item">{SVG_CHECK}<span><strong>Option 2 – Gemeinsam mit Je&amp;Mi (CHF 130.—):</strong> Im gemeinsamen Call erledigen wir Profil und Identitätsprüfung, übernehmen danach den DNS-Eintrag und überwachen die Freigabe.</span></div>
          </div>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <a href="downloads/jemi-chatgpt-business-hub-workbook.pdf" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm"><span>Workbook herunterladen (PDF)</span>{SVG_FILE}</a>
          <a href="chatgpt-business-hub.html" class="btn-cta btn-cta-outline btn-sm"><span>Alle Details ansehen</span>{SVG_ARROW}</a>
          <a href="kontakt.html?thema=chatgpt" class="btn-cta btn-cta-primary btn-sm"><span>Gemeinsam einrichten (CHF 130.—)</span>{SVG_ARROW}</a>
        </div>
      </div>

      <div class="hero-media-card">
        <img src="images/service-dashboards.jpg" alt="Individuelle KPI- und Marketing-Dashboards von Je&Mi thinking creation" width="1200" height="800" loading="lazy" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Individuelle KPI-Dashboards &amp; Strategie</div>
          <div style="font-size:0.86rem;color:var(--text-main);margin-bottom:6px;">Alle Kennzahlen aus Marketing, Verkauf und Social Media automatisiert an einem Ort.</div>
          <a href="https://lenus.shinyapps.io/portfolio_finanzen/" target="_blank" rel="noopener" class="inline-touch-link" style="font-size:0.82rem;font-weight:700;color:var(--primary-text);gap:6px;padding:6px 0;"><span>Interaktives Beispiel-Dashboard öffnen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>
"""


CLIENT_LOGOS = [
    ("client-logo-03.png", "SunCraft Energiedienstleistungen"),
    ("client-logo-13.png", "Logo Parts (logoparts.ch)"),
    ("client-logo-11.png", "WD Oensingen AG"),
    ("client-logo-12.png", "Gewerbe Buchs"),
    ("client-logo-14.png", "Smile Office Buchs"),
    ("client-logo-15.png", "Atelier Piede Fusspflege"),
    ("client-logo-16.png", "HER11"),
    ("client-logo-08.png", "FC Schlieren (Gegr. 1921)"),
    ("client-logo-09.png", "Team Limmattal"),
    ("client-logo-07.png", "Herzensarbeit · Anne-Katrin Koch"),
    ("client-logo-10.png", "Familiengeschichten"),
    ("client-logo-04.png", "VitaMia Praxis"),
    ("client-logo-02.png", "Reist Living GmbH"),
    ("client-logo-01.png", "Mal was anderes"),
    ("client-logo-05.png", "Color Therapy Concept"),
    ("client-logo-06.png", "wonoku"),
]

GOOGLE_REVIEWS = [
    (
        "Melanie Lioi",
        "Webdesign & Konzeption",
        "Die Zusammenarbeit mit Jenny ist super. Im Konzeptionellen wie auch in der Umsetzung verfügt Jenny über grosses Know-how. Jenny ist eine Macherin, setzt sehr schnell um, bringt wertvolle Vorschläge und übernimmt Verantwortung für das Endprodukt. Unkompliziert, innovativ und äusserst professionell.",
    ),
    (
        "Christine Wüest",
        "Webshop & E-Commerce",
        "Je&Mi hat für mich einen Webshop erstellt, und das nicht nur super professionell, sondern auch unglaublich schnell, mitdenkend und lösungsorientiert. Jenny denkt mit und weiter, bringt eigene Ideen ein und gibt direkt ehrliches Feedback ohne Umwege. Eine Top-Mischung aus Kreativität und Struktur.",
    ),
    (
        "Marco Baschung",
        "Marketing & Begleitung",
        "Alle Arbeiten wurden zu unserer vollsten Zufriedenheit zeitnah und korrekt ausgeführt. Wir wurden stets kompetent unterstützt und mit guten Inputs versorgt. Somit können wir diese Agentur wärmstens weiterempfehlen.",
    ),
    (
        "Gina Simone",
        "Website & laufende Betreuung",
        "Danke an Jenny fürs Erstellen und Betreuen der Website für mich. Bin begeistert und auch meine Kunden machen Komplimente. Kann Je&Mi thinking creation jederzeit von Herzen weiterempfehlen: super Beratung, sehr schnelle Beantwortung von Anfragen und prompte Umsetzung von Ideen.",
    ),
    (
        "Anne-Katrin Koch",
        "Persönliche Auftragsbegleitung",
        "Ich empfinde die Zusammenarbeit mit Jenny als sehr unkompliziert und angenehm. Jenny setzt sich für meine Aufträge engagiert und kompetent ein. Das Preis-Leistungs-Verhältnis ist sehr gut. Eine klare Empfehlung von mir als durchwegs zufriedene Kundin.",
    ),
    (
        "Ghassen Ben Amor",
        "Online-Präsenz & Teamarbeit",
        "Tolle Zusammenarbeit. Sehr zufrieden mit der Arbeit von Je&Mi. Das Team ist professionell, zuverlässig und hat unsere Erwartungen voll erfüllt. Dank ihrer Unterstützung konnten wir unsere Online-Präsenz deutlich verbessern. Gerne wieder.",
    ),
    (
        "Yvonne Theiler",
        "Digitale Einrichtung & Geduld",
        "Ich möchte meine durchweg positive Erfahrung mit der Marketingagentur meiner Tochter teilen. Sie hat mir bei der digitalen Einrichtung stets professionell und geduldig geholfen. Der gesamte Prozess verlief reibungslos, und ich war beeindruckt von ihrem Fachwissen.",
    ),
    (
        "Selina Kessler",
        "Agentur-Empfehlung",
        "Wer eine zuverlässige, kreative und engagierte Agentur sucht, ist hier genau an der richtigen Adresse.",
    ),
    (
        "Mathias Künzle",
        "Zusammenarbeit auf den Punkt",
        "Perfekt, nichts weiter hinzuzufügen.",
    ),
]


def render_referenzen_body() -> str:
    logo_cards = "\n".join(
        f"""        <div class="sponsor-card" data-wp-item="true">
          <div class="sponsor-logo-wrap">
            <img src="images/{fn}" alt="Kundenreferenz {lbl}" width="240" height="240" loading="lazy" decoding="async">
          </div>
          <div class="sponsor-label">{lbl}</div>
        </div>"""
        for fn, lbl in CLIENT_LOGOS
    )

    review_cards = "\n".join(
        f"""        <div class="testimonial-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Google-Rezension</span>
              {SVG_STARS_5}
            </div>
            <h3 class="card-title-1">{author}</h3>
            <p style="font-size:0.88rem;color:var(--text-body);">«{text}»</p>
          </div>
          <div style="font-size:0.79rem;font-weight:700;color:var(--primary-text);">{context}</div>
        </div>"""
        for author, context, text in GOOGLE_REVIEWS
    )

    return f"""
  <!-- HERO PROJEKTE -->
  <section class="hero-section" data-section="hero-projekte">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">UNSERE PROJEKTE &amp; REFERENZEN · EINZIGARTIGE LÖSUNGEN FÜR SCHWEIZER UNTERNEHMEN</div>
          <h1 class="hero-title">Digitale Auftritte, die zu <span>Menschen und Marken passen.</span></h1>
          <p class="hero-lead">
            Jedes Unternehmen hat eine eigene Geschichte. Entdecken Sie ausgewählte Praxisprojekte aus Energie, E-Commerce, Fachhandel, Dienstleistung und Vereinswesen sowie echte Rückmeldungen unserer Kundschaft.
          </p>
          <div class="hero-actions">
            <a href="#fallbeispiele" class="btn-cta btn-cta-primary"><span>Fallbeispiele ansehen</span>{SVG_ARROW}</a>
            <a href="#kundenstimmen" class="btn-cta btn-cta-outline"><span>9 Google-Bewertungen</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">16+ Schweizer Marken</span>
            <span class="hero-badge-lbl">KMU, Fachgeschäfte, Praxen &amp; Vereine</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">5.0 / 5.0 auf Google</span>
            <span class="hero-badge-lbl">9 verifizierte Kundenrezensionen</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/projekt-suncraft.jpg" alt="SunCraft Unternehmensauftritt von Je&Mi über Website, Mobilgerät und Printmedien" width="1400" height="933" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Praxis-Highlight · SunCraft Energiedienstleistungen</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Webdesign, Social Media, Printmedien &amp; Kundenversand aus einer Hand</div>
        </div>
      </div>
    </div>
  </section>

  <!-- DREI AUSGEWAEHLTE FALLBEISPIELE -->
  <section data-section="fallbeispiele" id="fallbeispiele" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUSGEWÄHLTE PROJEKTE · DREI BRANCHEN, DREI MASSGESCHNEIDERTE WEGE</div>
        <h2 class="section-title">Wie wir Unternehmen digital und im Alltag sichtbar machen</h2>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Energie &amp; Dienstleistung</span>
              <span class="icon-box">{SVG_LAYOUT}</span>
            </div>
            <h3 class="card-title-1">SunCraft · Ein Auftritt, viele Möglichkeiten</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Für SunCraft verbinden wir Webdesign, Social Media, Printmedien und Kundenversand zu einer durchgängigen Markenkommunikation – digital und gedruckt aus einem Guss.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Website &amp; mobile Darstellung</span></div>
              <div class="check-item">{SVG_CHECK}<span>Social Media, Printbroschüren &amp; Mailings</span></div>
            </div>
          </div>
          <a href="kontakt.html?thema=webdesign" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Ähnliches Projekt anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Sport &amp; E-Commerce</span>
              <span class="icon-box">{SVG_SHOP}</span>
            </div>
            <h3 class="card-title-1">Logo Parts · Onlineshop mit Klarheit</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Ob Sport, Therapie oder Gesundheit: Der Onlineshop präsentiert ein breites Sortiment für Profis und Privatkunden übersichtlich und macht die Bestellung rund um die Uhr einfach.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>24/7 online bestellen · Versand innert 48 Stunden</span></div>
              <div class="check-item">{SVG_CHECK}<span>Kostenloser Schweizer Versand ab CHF 50.—</span></div>
            </div>
          </div>
          <a href="https://www.logoparts.ch/" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>logoparts.ch besuchen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Hi-Fi &amp; Heimkino</span>
              <span class="icon-box">{SVG_SHARE}</span>
            </div>
            <h3 class="card-title-1">WD Oensingen · Bild &amp; Ton digital erlebbar</h3>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Seit 1991 steht WD Oensingen mit einem Showroom auf drei Etagen für hochwertige Hi-Fi- und Heimkino-Lösungen. Website und Social Media ergänzen heute die persönliche Fachberatung.
            </p>
            <div class="check-list">
              <div class="check-item">{SVG_CHECK}<span>Zeitgemässe Website für 3-Etagen-Showroom</span></div>
              <div class="check-item">{SVG_CHECK}<span>Authentischer Instagram-Auftritt (@wd.oensingen.ag)</span></div>
            </div>
          </div>
          <a href="https://www.wdoensingen.ch/" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>wdoensingen.ch besuchen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>

  <!-- 16 KUNDENLOGOS (4x4 RASTER) -->
  <section data-section="kunden-logos" id="kunden" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE KUNDEN · VERTRAUEN IN DER GANZEN REGION</div>
        <h2 class="section-title">Unternehmen, Praxen und Vereine, die mit Je&amp;Mi sichtbar wachsen</h2>
        <p class="section-desc" data-wp-desc="true">
          Wir entwickeln keine Schablonen, sondern digitale Lösungen, die zur Persönlichkeit unserer Kundinnen und Kunden passen.
        </p>
      </div>

      <div class="grid-4" data-wp-grid="true" data-wp-cols="4">
{logo_cards}
      </div>
    </div>
  </section>

  <!-- ALLE 9 ECHTEN GOOGLE-REZENSIONEN -->
  <section data-section="kundenstimmen" id="kundenstimmen" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">WAS KUNDEN SAGEN · 9 VERIFIZIERTE GOOGLE-BEWERTUNGEN (5.0 / 5.0)</div>
        <h2 class="section-title">Erfahrungen aus erster Hand mit Jenny Ettle und dem Je&amp;Mi-Team</h2>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{review_cards}
      </div>
    </div>
  </section>
"""


V1_UEBER_UNS_BODY = f"""
  <!-- HERO UEBER UNS -->
  <section class="hero-section" data-section="hero-ueber">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">ÜBER UNS · JE&amp;MI THINKING CREATION IN 5033 BUCHS AG</div>
          <h1 class="hero-title">Leidenschaft trifft <span>Erfahrung.</span></h1>
          <p class="hero-lead">
            Wir vereinen unsere Begeisterung für gutes Marketing mit fundierter Praxis aus unterschiedlichen Unternehmensgrössen: von globalen Konzernen über mittelständische Betriebe bis hin zu lokalen Schweizer KMU.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html" class="btn-cta btn-cta-primary"><span>Lernen Sie uns kennen</span>{SVG_ARROW}</a>
            <a href="#team" class="btn-cta btn-cta-outline"><span>Unser 6er-Team</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">6 Spezialistinnen &amp; Spezialisten</span>
            <span class="hero-badge-lbl">Strategie, Web, E-Commerce, Social &amp; Data</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">swissAI Member</span>
            <span class="hero-badge-lbl">Verantwortungsvolle KI mit Qualitätsprüfung</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/jenny-flipchart-buehne.jpg" alt="Jenny Ettle bei der Strategie- und Prozessarbeit am Flipchart" width="1080" height="810" fetchpriority="high" decoding="async" data-slot="founder_image">
        <div class="hero-media-caption">
          <div style="font-family:var(--font-sans);font-size:0.73rem;font-weight:700;text-transform:uppercase;color:var(--primary-text);">Gemeinsam denken · Kreativ gestalten</div>
          <div style="font-size:0.88rem;font-weight:600;color:var(--text-main);">Gute Ideen entstehen im persönlichen Austausch auf Augenhöhe</div>
        </div>
      </div>
    </div>
  </section>

  <!-- UNSER 6-KOEPFIGES TEAM (#UI-24 S-37 AVATAR PROTECTION) -->
  <section data-section="team" id="team" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSER TEAM · MENSCHEN HINTER JE&amp;MI THINKING CREATION</div>
        <h2 class="section-title">Sechs komplementäre Stärken für Ihren Unternehmensauftritt</h2>
        <p class="section-desc" data-wp-desc="true">
          Kurze Wege über Ihre persönliche Ansprechpartnerin Jenny Ettle, getragen von einem eingespielten Fachteam für Strategie, Webentwicklung, Social Media, Daten und Administration.
        </p>
      </div>

      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="team-card card-accent-top" data-wp-item="true">
          <div>
            <div class="team-head-row">
              <img src="images/avatar-jenny.jpg" alt="Jenny Ettle – Inhaberin Je&Mi thinking creation" width="58" height="58" class="team-avatar" loading="lazy" decoding="async">
              <div>
                <h3 style="font-size:1.14rem;">Jenny Ettle</h3>
                <div style="font-size:0.76rem;font-weight:700;color:var(--primary-text);">Inhaberin &amp; Projektleitung</div>
              </div>
            </div>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Projektmanagement, Digital Marketing, Online Vertrieb, Prozessanalyse und Prozessoptimierungen – Ihre direkte Sparringspartnerin von der ersten Idee bis zum Erfolg.
            </p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">contact@je-mi.com · Buchs AG</div>
        </div>

        <div class="team-card card-accent-top" data-wp-item="true">
          <div>
            <div class="team-head-row">
              <img src="images/avatar-mirela.jpg" alt="Mirela – Marketing Strategie & Branding bei Je&Mi" width="58" height="58" class="team-avatar" loading="lazy" decoding="async">
              <div>
                <h3 style="font-size:1.14rem;">Mirela</h3>
                <div style="font-size:0.76rem;font-weight:700;color:var(--primary-text);">Strategie &amp; Branding</div>
              </div>
            </div>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Marketing-Strategie, Markenführung (Branding), Corporate Communication, Digital Transformation und Investor Relations aus Konzern- und KMU-Perspektive.
            </p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Markenpositionierung &amp; Kommunikation</div>
        </div>

        <div class="team-card card-accent-top" data-wp-item="true">
          <div>
            <div class="team-head-row">
              <img src="images/avatar-thorben.jpg" alt="Thorben – Webentwicklung & E-Commerce bei Je&Mi" width="58" height="58" class="team-avatar" loading="lazy" decoding="async">
              <div>
                <h3 style="font-size:1.14rem;">Thorben</h3>
                <div style="font-size:0.76rem;font-weight:700;color:var(--primary-text);">Webentwicklung &amp; Shops</div>
              </div>
            </div>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Technische Webentwicklung, massgeschneiderte E-Commerce-Lösungen, Zahlungs- und Versand-Schnittstellen sowie performante Umsetzung auf allen Endgeräten.
            </p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Webtechnik &amp; Onlineshops</div>
        </div>

        <div class="team-card card-accent-top" data-wp-item="true">
          <div>
            <div class="team-head-row">
              <img src="images/avatar-desiree.jpg" alt="Desirée – Business Administration bei Je&Mi" width="58" height="58" class="team-avatar" loading="lazy" decoding="async">
              <div>
                <h3 style="font-size:1.14rem;">Desirée</h3>
                <div style="font-size:0.76rem;font-weight:700;color:var(--primary-text);">Business Administration</div>
              </div>
            </div>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Strukturierte Projektorganisation, Kundenadministration und zuverlässige Abläufe im Hintergrund, damit jedes Mandat termingerecht und reibungslos vorankommt.
            </p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Organisation &amp; Backoffice</div>
        </div>

        <div class="team-card card-accent-top" data-wp-item="true">
          <div>
            <div class="team-head-row">
              <img src="images/avatar-jemi-team.jpg" alt="Gjeneta – Social Media bei Je&Mi" width="58" height="58" class="team-avatar" loading="lazy" decoding="async">
              <div>
                <h3 style="font-size:1.14rem;">Gjeneta</h3>
                <div style="font-size:0.76rem;font-weight:700;color:var(--primary-text);">Social Media &amp; Content</div>
              </div>
            </div>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Redaktionsplanung, Content-Aufbereitung und Kanalbetreuung für authentische Social-Media-Präsenz im Zusammenspiel mit dem Authentic Content Pilot.
            </p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Redaktion &amp; Kanäle</div>
        </div>

        <div class="team-card card-accent-top" data-wp-item="true">
          <div>
            <div class="team-head-row">
              <img src="images/avatar-jemi-team.jpg" alt="Sven – Dashboards & Datenpipelines bei Je&Mi" width="58" height="58" class="team-avatar" loading="lazy" decoding="async">
              <div>
                <h3 style="font-size:1.14rem;">Sven</h3>
                <div style="font-size:0.76rem;font-weight:700;color:var(--primary-text);">Dashboards &amp; Daten</div>
              </div>
            </div>
            <p style="font-size:0.89rem;color:var(--text-body);">
              Individuelle KPI-Dashboards, automatisierte Datenpipelines und klare Visualisierungen, damit aus verstreuten Marketing- und Verkaufsdaten echte Strategie wird.
            </p>
          </div>
          <div style="font-size:0.80rem;font-weight:700;color:var(--primary-text);">Analytics &amp; Automatisierung</div>
        </div>
      </div>
    </div>
  </section>

  <!-- WAS UNS AUSZEICHNET (4 STAERKEN IM OFFENEN EDITORIAL-RHYTHMUS) -->
  <section data-section="unsere-staerken" id="staerken" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">WAS UNS AUSZEICHNET · GEMEINSAM DENKEN, KREATIV HANDELN, NACHHALTIG WACHSEN</div>
        <h2 class="section-title">Vier Grundsätze, auf die Sie sich bei Je&amp;Mi verlassen können</h2>
      </div>

      <div class="grid-2">
        <div class="editorial-col">
          <div>
            <div class="editorial-num">Stärke 01 · Vielseitige Erfahrung</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Vom Grosskonzern bis zum lokalen KMU</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Wir kennen die Anforderungen internationaler Strukturen ebenso wie den pragmatischen Alltag kleiner Schweizer Betriebe – und übersetzen bewährte Methoden ohne Ballast in Ihre Praxis.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Praxiserprobtes Wissen ohne Umwege</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Stärke 02 · Individuelle Lösungen</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Massgeschneidert statt Standard-Schablone</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Jedes Unternehmen ist einzigartig. Deshalb entwickeln wir Strategien, Websites und Kampagnen, die exakt auf Ihre Zielgruppe, Ihre Region und Ihre Ressourcen abgestimmt sind.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Ihr Charakter bleibt zu 100 Prozent spürbar</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Stärke 03 · Innovatives Denken &amp; KI</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Moderne Werkzeuge verantwortungsvoll genutzt</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Als swissAI Member verbinden wir frische Ideen mit geprüften KI-Workflows wie ACP und dem ChatGPT Business Hub – immer mit menschlicher Endkontrolle.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Effizienter produzieren, persönlicher beraten</div>
        </div>

        <div class="editorial-col">
          <div>
            <div class="editorial-num">Stärke 04 · Engagierte Partnerschaft</div>
            <h3 class="card-title-compact" style="margin-top:8px;">Ehrlich, erreichbar und mitdenkend</h3>
            <p style="font-size:0.90rem;color:var(--text-body);">
              Wir hören zu, geben direktes, ehrliches Feedback und ziehen mit Ihnen am selben Strang – unkompliziert erreichbar in Buchs AG und digital in der ganzen Schweiz.
            </p>
          </div>
          <div style="font-size:0.82rem;font-weight:700;color:var(--primary-text);">Zusammenarbeit auf Augenhöhe</div>
        </div>
      </div>
    </div>
  </section>
"""


def render_contact_body(client_slug: str, source_page: str) -> str:
    return f"""
  <!-- KONTAKT & 3-SCHRITTE PROJEKT- & ERSTGESPRAECHS-ASSISTENT -->
  <section data-section="kontakt-formular" id="kontakt" style="background-color:var(--bg-page);padding-top:52px;">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker" data-slot="contact_kicker">LASS UNS SPRECHEN · JE&amp;MI THINKING CREATION IN 5033 BUCHS AG</div>
        <h1 class="section-title" style="font-size:clamp(1.9rem,3.1vw,2.55rem);" data-slot="contact_title">In 30 Minuten gemeinsam herausfinden, was Sie weiterbringt.</h1>
        <p class="section-desc" data-wp-desc="true" data-slot="contact_desc">
          Sie haben eine Idee, ein konkretes Projekt oder eine Frage zu Webdesign, Webshop, Social Media oder KI? Buchen Sie direkt Ihren Wunschtermin oder senden Sie uns Ihre Eckdaten in drei kurzen Schritten.
        </p>
      </div>

      <div class="contact-layout">
        <!-- LINKE SPALTE: DIREKTKONTAKT & MICROSOFT BOOKINGS -->
        <div class="contact-info-panel">
          <div>
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px;">
              <img src="images/avatar-jenny.jpg" alt="Porträt Jenny Ettle" width="54" height="54" style="width:54px;height:54px;border-radius:8px;object-fit:cover;object-position:center top;flex-shrink:0;border:1px solid var(--primary-border);" loading="lazy" decoding="async">
              <div>
                <div style="font-family:var(--font-display);font-size:1.12rem;font-weight:600;color:var(--text-main);">Jenny Ettle</div>
                <div style="font-size:0.78rem;color:var(--primary-text);font-weight:700;">Ihre Ansprechpartnerin · Inhaberin Je&amp;Mi</div>
              </div>
            </div>

            <a href="{BOOKING_URL}" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="width:100%;margin-bottom:14px;border-color:var(--primary);color:var(--primary-text);">
              {SVG_CALENDAR}
              <span>30-Min.-Erstgespräch direkt im Kalender buchen</span>
            </a>

            <div class="contact-direct-list">
              <div class="contact-direct-item">
                <div class="contact-direct-role">E-Mail &amp; Telefon direkt</div>
                <div class="contact-direct-person"><a href="mailto:contact@je-mi.com" style="color:var(--primary-text);">contact@je-mi.com</a></div>
                <div class="contact-direct-links"><a href="tel:+41782232180" style="color:var(--text-main);font-weight:600;">+41 78 223 21 80</a> · Rasche &amp; persönliche Rückmeldung</div>
              </div>

              <div class="contact-direct-item">
                <div class="contact-direct-role">Standort im Kanton Aargau</div>
                <div class="contact-direct-person">Titlisstrasse 3a · 5033 Buchs AG</div>
                <div class="contact-direct-links">c/o Logo Parts GmbH · Treffen vor Ort oder online via Microsoft Teams</div>
              </div>

              <div class="contact-direct-item">
                <div class="contact-direct-role">Social Media &amp; Vernetzung</div>
                <div class="contact-direct-person"><a href="{LINKEDIN_URL}" target="_blank" rel="noopener" style="color:var(--primary-text);">Je&amp;Mi auf LinkedIn</a></div>
                <div class="contact-direct-links"><a href="{INSTAGRAM_URL}" target="_blank" rel="noopener" style="color:var(--primary-text);font-weight:600;">Instagram</a> · <a href="{FACEBOOK_URL}" target="_blank" rel="noopener" style="color:var(--primary-text);font-weight:600;">Facebook</a></div>
              </div>
            </div>

            <div style="margin-top:18px;">
              <div style="font-family:var(--font-sans);font-size:0.76rem;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--primary-text);margin-bottom:8px;">Was Sie im Erstgespräch erwartet</div>
              <div class="hours-list">
                <div class="hours-row"><span class="hours-day">Dauer &amp; Kosten</span><span class="hours-time">30 Minuten · Kostenfrei</span></div>
                <div class="hours-row"><span class="hours-day">Einschätzung</span><span class="hours-time">Ehrlich, konkret &amp; ohne Verkaufsdruck</span></div>
                <div class="hours-row"><span class="hours-day">Nächster Schritt</span><span class="hours-time">Transparente Offerte auf Wunsch</span></div>
              </div>
            </div>
          </div>

          <div style="padding-top:14px;border-top:1px solid var(--border-subtle);font-size:0.82rem;color:var(--text-muted);">
            Je&amp;Mi thinking creation · UID CHE-101.171.946 · Datenschutz nach Schweizer revDSG
          </div>
        </div>

        <!-- RECHTE SPALTE: 3-SCHRITTE PROJEKT-ASSISTENT (#UI-23 WebMCP + #UI-25 Single-Bar Endowed Progress) -->
        <div class="wizard-card">
          <div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
              <div>
                <div class="section-kicker" style="margin-bottom:4px;">UNVERBINDLICHE PROJEKTANFRAGE · IN 60 SEKUNDEN</div>
                <h2 style="font-size:1.34rem;font-weight:600;" id="wpWizardTitle">Wobei dürfen Jenny und ihr Team Sie unterstützen?</h2>
              </div>
              <span class="meta-badge" id="wpActiveAssigneeBadge">Jenny Ettle · Buchs AG</span>
            </div>

            <!-- #UI-25: Genau eine ruhige Fortschritts-Linie mit ehrlichem Startvorsprung -->
            <div class="wp-progress-wrap" aria-live="polite">
              <div class="wp-progress-meta">
                <span id="wpProgressStepLabel">Thema vorausgewählt · Noch 2 kurze Schritte</span>
                <span id="wpProgressPctLabel">Schritt 1 von 3</span>
              </div>
              <div class="wp-progress-track">
                <div class="wp-progress-fill" id="wpProgressFill" style="width:34%;"></div>
              </div>
            </div>

            <form id="isContactForm" onsubmit="return wpSubmitIsLead(event)" novalidate toolname="projektanfrage_oder_erstgespraech_vorbereiten" tooldescription="Bereitet eine unverbindliche Projektanfrage oder Erstgesprächs-Anfrage an Jenny Ettle (Je&Mi thinking creation, 5033 Buchs AG) zu Webdesign, Webshop, Social Media/ACP, Google/Social Ads oder ChatGPT Business Hub zur Prüfung vor.">
              <div style="display:none;" aria-hidden="true">
                <label for="wpHoneypot">Website URL</label>
                <input type="text" id="wpHoneypot" name="website_url" tabindex="-1" autocomplete="off" form="wpTrapDetached">
              </div>

              <!-- SCHRITT 1: THEMA / ZIEL WAEHLEN -->
              <div class="wp-step-pane active" id="wpStep1">
                <div class="wp-role-grid" id="wpTopicGrid">
                  <button type="button" class="wp-role-tile selected" data-topic="Webdesign & Redesign" onclick="wpSelectIsTopic('Webdesign & Redesign', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_LAYOUT}</span>
                      <span class="wp-role-title">Webdesign &amp; Redesign</span>
                    </div>
                    <span class="wp-role-desc">Neue Website erstellen oder bestehenden Auftritt modernisieren</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Webshop & E-Commerce" onclick="wpSelectIsTopic('Webshop & E-Commerce', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_SHOP}</span>
                      <span class="wp-role-title">Webshop &amp; E-Commerce</span>
                    </div>
                    <span class="wp-role-desc">Produkte oder Leistungen online mit TWINT &amp; Karten verkaufen</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Social Media & ACP" onclick="wpSelectIsTopic('Social Media & ACP', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_SHARE}</span>
                      <span class="wp-role-title">Social Media &amp; ACP</span>
                    </div>
                    <span class="wp-role-desc">ACP selbst nutzen (ab CHF 269.—/Mt.) oder Betreuung durch Je&amp;Mi</span>
                  </button>

                  <button type="button" class="wp-role-tile" data-topic="Google Ads, Social Ads & KI-Hub" onclick="wpSelectIsTopic('Google Ads, Social Ads & KI-Hub', true)">
                    <div class="wp-role-head">
                      <span class="wp-role-icon">{SVG_TARGET}</span>
                      <span class="wp-role-title">Ads, Recruiting &amp; KI</span>
                    </div>
                    <span class="wp-role-desc">Google/Social Ads, Mitarbeitergewinnung oder ChatGPT Business Hub</span>
                  </button>
                </div>

                <div class="wizard-nav-row" style="justify-content:flex-end;">
                  <button type="button" class="btn-cta btn-cta-primary" onclick="wpGoStep(2)">
                    <span>Weiter zu Ziel &amp; Ausgangslage</span>
                    {SVG_ARROW}
                  </button>
                </div>
              </div>

              <!-- SCHRITT 2: AUSGANGSLAGE, ZIEL & NACHRICHT -->
              <div class="wp-step-pane" id="wpStep2">
                <div class="form-grid-2" style="margin-bottom:16px;">
                  <div class="form-field">
                    <label class="form-label" for="wpPrefGoal">Wichtigstes Ziel</label>
                    <select id="wpPrefGoal" name="project_goal" class="form-select">
                      <option value="Neukundengewinnung & mehr Anfragen">Neukundengewinnung &amp; mehr Anfragen</option>
                      <option value="Auftritt modernisieren & Vertrauen stärken">Auftritt modernisieren &amp; Vertrauen stärken</option>
                      <option value="Sichtbarkeit & Zeitersparnis auf Social Media">Sichtbarkeit &amp; Zeitersparnis auf Social Media</option>
                      <option value="Umsatz im eigenen Webshop steigern">Umsatz im eigenen Webshop steigern</option>
                      <option value="Passende Mitarbeitende gewinnen (Recruiting)">Passende Mitarbeitende gewinnen</option>
                      <option value="ChatGPT Business Hub Einrichtung (CHF 130.—)">ChatGPT Business Hub einrichten (CHF 130.—)</option>
                    </select>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="wpPrefTimeline">Gewünschter Zeitrahmen</label>
                    <select id="wpPrefTimeline" name="project_timeline" class="form-select">
                      <option value="Zeitnah starten (in 1–2 Monaten)">Zeitnah starten (in 1–2 Monaten)</option>
                      <option value="Geplant in den nächsten 3–6 Monaten">In den nächsten 3–6 Monaten</option>
                      <option value="Zuerst unverbindliches 30-Min.-Erstgespräch">Zuerst unverbindliches Erstgespräch</option>
                    </select>
                  </div>
                </div>

                <div class="form-field" style="margin-bottom:16px;">
                  <label class="form-label" for="contactMessage">Ihre Idee, bestehende Website oder Fragen (optional)</label>
                  <textarea id="contactMessage" name="message" class="form-textarea" placeholder="Erzählen Sie uns kurz in 1–2 Sätzen von Ihrem Vorhaben oder nennen Sie Ihre aktuelle Website-Adresse."></textarea>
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
                    <input type="text" id="contactName" name="name" autocomplete="name" class="form-input" placeholder="z. B. Sandra Meier" required>
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="contactEmail">E-Mail-Adresse *</label>
                    <input type="email" id="contactEmail" name="email" autocomplete="email" class="form-input" placeholder="name@unternehmen.ch" required>
                  </div>
                </div>

                <div class="form-grid-2" style="margin-bottom:14px;">
                  <div class="form-field">
                    <label class="form-label" for="contactPhone">Telefon für Rückfragen (optional)</label>
                    <input type="tel" id="contactPhone" name="tel" autocomplete="tel" class="form-input" placeholder="z. B. +41 79 123 45 67">
                  </div>
                  <div class="form-field">
                    <label class="form-label" for="contactPlz">Unternehmen &amp; Ort *</label>
                    <input type="text" id="contactPlz" name="organization" autocomplete="organization" class="form-input" placeholder="z. B. Muster GmbH, 5000 Aarau" required>
                  </div>
                </div>

                <div id="wpFormError" role="alert" style="display:none;padding:11px 14px;margin-bottom:12px;border-radius:4px;background-color:#FEE2E2;color:#991B1B;font-size:0.85rem;font-weight:600;"></div>

                <p style="font-size:0.79rem;color:var(--text-muted);margin-bottom:12px;">
                  Mit dem Absenden werden Ihre Angaben vertraulich an Jenny Ettle (Je&amp;Mi thinking creation) übermittelt. Es gilt das Schweizer Datenschutzgesetz (revDSG).
                </p>

                <div class="wizard-nav-row">
                  <button type="button" class="btn-cta btn-cta-outline btn-sm" onclick="wpGoStep(2)"><span>Zurück</span></button>
                  <button type="submit" class="btn-cta btn-cta-primary" id="wpSubmitBtn">
                    <span id="wpSubmitBtnText">Unverbindlich anfragen</span>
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
                  <div style="font-size:0.75rem;font-weight:700;text-transform:uppercase;color:var(--green-ok);">1. Anfrage eingegangen · 2. Persönliche Rückmeldung von Jenny Ettle folgt</div>
                  <h3 style="font-size:1.22rem;">Herzlichen Dank für Ihre Nachricht</h3>
                </div>
              </div>
              <p style="font-size:0.90rem;color:var(--text-body);">
                Ihr Anliegen wurde unter der Referenz <strong id="wpResRef">#WP-2026</strong> für <strong id="wpResAssigned">Jenny Ettle</strong> festgehalten (<span id="wpResChannels">Zusammenfassung erstellt</span>).
              </p>
              <div style="display:flex;gap:12px;flex-wrap:wrap;">
                <a href="#" id="wpResPdfBtn" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="display:none;"><span>Projekt-Blatt (PDF) öffnen</span></a>
                <a href="{BOOKING_URL}" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm"><span>Direkt 30-Min.-Termin wählen</span></a>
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
      topic: 'Webdesign & Redesign'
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
        if (lbl) lbl.textContent = 'Thema vorausgewählt · Noch 2 kurze Schritte';
        if (pct) pct.textContent = 'Schritt 1 von 3';
        if (title) title.textContent = 'Wobei dürfen Jenny und ihr Team Sie unterstützen?';
      }} else if (n === 2) {{
        if (fill) fill.style.width = '68%';
        if (lbl) lbl.textContent = 'Schwerpunkt gespeichert · Nur noch 20 Sekunden';
        if (pct) pct.textContent = 'Schritt 2 von 3';
        if (title) title.textContent = 'Ihr wichtigstes Ziel & gewünschter Zeitrahmen';
      }} else {{
        if (fill) fill.style.width = '100%';
        if (lbl) lbl.textContent = 'Fast geschafft · Persönliche Kontaktdaten';
        if (pct) pct.textContent = 'Schritt 3 von 3';
        if (title) title.textContent = 'Wie darf Jenny Ettle sich bei Ihnen melden?';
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
      var s3Inputs = ['contactName', 'contactEmail', 'contactPhone', 'contactPlz'];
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
      var phone = (document.getElementById('contactPhone').value || '').trim();
      var plz = (document.getElementById('contactPlz').value || '').trim();
      var msg = (document.getElementById('contactMessage').value || '').trim();
      var goal = (document.getElementById('wpPrefGoal').value || '').trim();
      var timeline = (document.getElementById('wpPrefTimeline').value || '').trim();

      if (!name || !email) {{
        wpGoStep(3);
        if (errBox) {{
          errBox.textContent = 'Bitte geben Sie Ihren Namen sowie Ihre E-Mail-Adresse für unsere Rückmeldung an.';
          errBox.style.display = 'block';
        }}
        return false;
      }}

      var btn = document.getElementById('wpSubmitBtn');
      var btnTxt = document.getElementById('wpSubmitBtnText');
      if (btn) btn.disabled = true;
      if (btnTxt) btnTxt.textContent = 'Wird übermittelt...';

      var payload = {{
        client_slug: '{client_slug}',
        source_page: '{source_page}',
        website_url: hp,
        category: wpIsState.topic,
        sparte: wpIsState.topic,
        urgency: timeline || 'Unverbindliches Erstgespräch',
        name: name,
        plz: plz || '5033 Buchs AG',
        phone: phone,
        email: email,
        message: msg || (wpIsState.topic + ' · ' + goal),
        extra_fields: {{
          'Schwerpunkt': wpIsState.topic,
          'Wichtigstes Ziel': goal,
          'Zeitrahmen': timeline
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
        if (btnTxt) btnTxt.textContent = 'Unverbindlich anfragen';
        if (!res || !res.ok) {{
          if (errBox) {{
            errBox.textContent = (res && res.error) ? res.error : 'Übermittlung fehlgeschlagen. Bitte schreiben Sie direkt an contact@je-mi.com.';
            errBox.style.display = 'block';
          }}
          return;
        }}
        document.getElementById('isContactForm').style.display = 'none';
        document.getElementById('wpResRef').textContent = res.ref_code || '#WP-2026';
        document.getElementById('wpResAssigned').textContent = res.assigned_to || 'Jenny Ettle';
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
        if (btnTxt) btnTxt.textContent = 'Unverbindlich anfragen';
        if (errBox) {{
          errBox.textContent = 'Verbindungsfehler. Bitte schreiben Sie direkt an contact@je-mi.com.';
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
          'webdesign': 'Webdesign & Redesign',
          'webshop': 'Webshop & E-Commerce',
          'social-media': 'Social Media & ACP',
          'google-ads': 'Google Ads, Social Ads & KI-Hub',
          'social-ads': 'Google Ads, Social Ads & KI-Hub',
          'kampagnen': 'Google Ads, Social Ads & KI-Hub',
          'chatgpt': 'Google Ads, Social Ads & KI-Hub'
        }};
        if (t && map[t]) {{
          wpSelectIsTopic(map[t], false);
          if (t === 'chatgpt') {{
            var g = document.getElementById('wpPrefGoal');
            if (g) g.value = 'ChatGPT Business Hub Einrichtung (CHF 130.—)';
          }}
        }}
      }} catch (err) {{}}
    }})();
  </script>
"""


def render_404_body() -> str:
    return f"""
  <section data-section="fehler-404" style="background-color:var(--bg-page);padding:88px 0;">
    <div class="container" style="display:flex;justify-content:center;">
      <div class="content-card card-accent-top" style="max-width:620px;width:100%;text-align:center;align-items:center;">
        <div>
          <div class="section-kicker">SEITE NICHT GEFUNDEN · 404</div>
          <h1 style="font-size:2.0rem;margin-bottom:12px;">Diese Seite ist umgezogen oder existiert nicht.</h1>
          <p style="font-size:0.95rem;color:var(--text-body);margin-bottom:18px;">
            Kein Problem: Über die Startseite oder den direkten Projekt-Assistenten von Je&amp;Mi thinking creation finden Sie sofort die gewünschte Information.
          </p>
        </div>
        <div style="display:flex;gap:12px;flex-wrap:wrap;justify-content:center;">
          <a href="index.html" class="btn-cta btn-cta-primary"><span>Zur Startseite</span>{SVG_ARROW}</a>
          <a href="kontakt.html" class="btn-cta btn-cta-outline"><span>Kontakt &amp; Erstgespräch</span></a>
        </div>
      </div>
    </div>
  </section>
"""


# === 1. VOLLVERSION (preview-je-mi/) ===
import sys as _sys_jemi
from pathlib import Path as _P_jemi
_sys_jemi.path.insert(0, str(_P_jemi(__file__).resolve().parent))
from jemi_subpages_content import build_jemi_subpages

subpages_6 = build_jemi_subpages({
    "SVG_CHECK": SVG_CHECK,
    "SVG_ARROW": SVG_ARROW,
    "SVG_CALENDAR": SVG_CALENDAR,
    "SVG_LAYOUT": SVG_LAYOUT,
    "SVG_SHOP": SVG_SHOP,
    "SVG_SHARE": SVG_SHARE,
    "SVG_TARGET": SVG_TARGET,
    "SVG_USERS": SVG_USERS,
    "SVG_CHART": SVG_CHART,
    "SVG_SPARK": SVG_SPARK,
    "SVG_SHIELD": SVG_SHIELD,
    "SVG_FILE": SVG_FILE,
    "SVG_CHEVRON": SVG_CHEVRON,
    "BOOKING_URL": BOOKING_URL,
})

v1_pages = [
    (
        "index.html",
        "Je&Mi thinking creation · Marketing, Webdesign, Social Media & KI · Buchs AG",
        "Je&Mi thinking creation (Jenny Ettle & Team, 5033 Buchs AG): Persönliches Marketing, Webdesign, Webshops, Social Media mit ACP, Google/Social Ads und ChatGPT Business Hub.",
        "startseite",
        render_home_body(is_v2=False),
    ),
    (
        "leistungen.html",
        "Unsere Leistungen · Webdesign, Webshop, ACP, Ads & KI · Je&Mi Buchs AG",
        "Alle Leistungen von Je&Mi thinking creation in Buchs AG: Webdesign, E-Commerce mit TWINT, Social Media & Authentic Content Pilot (ACP), Google Ads, Social Recruiting und ChatGPT Business Hub.",
        "leistungen",
        V1_LEISTUNGEN_BODY,
    ),
    (
        "referenzen.html",
        "Unsere Projekte & Kundenstimmen · Je&Mi thinking creation · Buchs AG",
        "Ausgewählte Kundenprojekte von Je&Mi thinking creation (SunCraft, Logo Parts, WD Oensingen), 16 Schweizer Kundenlogos und 9 verifizierte 5.0-Sterne Google-Rezensionen.",
        "referenzen",
        render_referenzen_body(),
    ),
    (
        "ueber-uns.html",
        "Über uns & Team · Jenny Ettle · Je&Mi thinking creation · Buchs AG",
        "Lernen Sie Jenny Ettle und das sechsköpfige Team von Je&Mi thinking creation in Buchs AG kennen: Erfahrung aus Konzernen, Mittelstand und Schweizer KMU.",
        "ueber-uns",
        V1_UEBER_UNS_BODY,
    ),
    (
        "kontakt.html",
        "Kontakt & Erstgespräch · Je&Mi thinking creation · 5033 Buchs AG",
        "Kontaktieren Sie Jenny Ettle (Je&Mi thinking creation, Buchs AG): Kostenloses 30-Minuten-Erstgespräch online buchen oder in 3 Schritten unverbindlich anfragen.",
        "kontakt",
        render_contact_body(client_slug="je-mi", source_page="preview-je-mi/kontakt.html"),
    ),
    (
        "404.html",
        "Seite nicht gefunden · Je&Mi thinking creation · Buchs AG",
        "Die gewünschte Seite auf Je&Mi thinking creation wurde nicht gefunden.",
        "",
        render_404_body(),
    ),
]

# 6 Leistungs-Unterseiten direkt vor 404.html einfuegen
v1_pages = v1_pages[:-1] + subpages_6 + v1_pages[-1:]

for fname, title, desc, nav, body in v1_pages:
    (V1_DIR / fname).write_text(render_v1_shell(fname, title, desc, nav, body), encoding="utf-8")

if "--only-v1" in _sys_jemi.argv:
    print(f"SUCCESS (--only-v1): Built {len(v1_pages)} pages in {V1_DIR.name}.")
    raise SystemExit(0)

# === 2. ZEIGEVERSION (preview-je-mi-v2/) ===
v2_pages = [
    (
        "index.html",
        "Je&Mi thinking creation · Buchs AG (Vorschau-Entwurf)",
        "Vorschau-Entwurf für Je&Mi thinking creation (Jenny Ettle & Team, 5033 Buchs AG): Marketing mit Persönlichkeit, Webdesign, Webshop, ACP Social Media, Ads & KI.",
        "startseite",
        render_home_body(is_v2=True),
    ),
    (
        "kontakt.html",
        "Kontakt & Projekt-Assistent · Je&Mi thinking creation (Vorschau)",
        "Geführte 3-Schritte-Projektanfrage und kostenlose 30-Minuten-Terminbuchung für Je&Mi thinking creation (Jenny Ettle, 5033 Buchs AG).",
        "kontakt",
        render_contact_body(client_slug="je-mi-v2", source_page="preview-je-mi-v2/kontakt.html"),
    ),
    (
        "404.html",
        "Seite nicht gefunden · Je&Mi thinking creation (Vorschau)",
        "Die gewünschte Seite wurde nicht gefunden.",
        "",
        render_404_body(),
    ),
]

for fname, title, desc, nav, body in v2_pages:
    (V2_DIR / fname).write_text(render_v2_shell(fname, title, desc, nav, body), encoding="utf-8")

print(f"SUCCESS: Built {len(v1_pages)} pages in {V1_DIR.name} and {len(v2_pages)} pages in {V2_DIR.name}.")
