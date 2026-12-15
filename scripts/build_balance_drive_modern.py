#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generator fuer die Balance Drive AG (https://balance-drive.com/) FastSite 1:1 Modern-Tweak Aufbereitung:
- Zielordner: ~/workspaces/mxs-embed/preview-balance-drive-modern/
- Public Slug: balance-drive-modern (Alias: balance-drive)
- Design-DNA (#UI-16 Evolution statt Kulturschock):
  Helles, praezises Schweizer Raster (#FFFFFF / #F6F8F5 / #EEF7EA),
  Marken-Gruen #4E9D2F (dekorativ) & WCAG-AA-Gruen #32701B (Akzent/Buttons/Links),
  Self-Hosted Plus Jakarta Sans + Inter, 100 % ss, 0 Em-Dash, 0 Emojis, 0 Drittdomain-Requests.
"""

from __future__ import annotations

import html
import json
import re
from pathlib import Path
from PIL import Image

BASE_DIR = Path("/home/brainuser/workspaces/mxs-embed")
SITE_DIR = BASE_DIR / "preview-balance-drive-modern"
IMG_DIR = SITE_DIR / "images"

# --- Lucide Inline SVGs (100 % Lucide SVG Pflicht, 0 Unicode-Emojis) ---
SVG_PHONE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
SVG_MAIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
SVG_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
SVG_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
SVG_MAP_PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
SVG_MENU = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>'
SVG_CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
SVG_SEND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>'
SVG_COG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z"/><path d="M12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/><path d="M12 2v2"/><path d="M12 22v-2"/><path d="m17 20.66-1-1.73"/><path d="M11 10.27 7 3.34"/><path d="m20.66 17-1.73-1"/><path d="m3.34 7 1.73 1"/><path d="M14 12h8"/><path d="M2 12h2"/><path d="m20.66 7-1.73 1"/><path d="m3.34 17 1.73-1"/><path d="m17 3.34-1 1.73"/><path d="m11 13.73-4 6.93"/></svg>'
SVG_DOWNLOAD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>'
SVG_SHIELD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>'
SVG_GAUGE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/></svg>'
SVG_LAYERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>'
SVG_USERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
SVG_EXTERNAL = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>'
SVG_LINKEDIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>'


def sanitize_ch(text: str) -> str:
    """Erzwingt 100 % Schweizer Rechtschreibung (ss statt Eszett, kein Em-Dash)."""
    t = text.replace("\u00df", "ss").replace("\u2014", "\u2013")
    return t


def img_dims(rel_path: str) -> tuple[int, int]:
    """Liest echte Pixeldimensionen aus lokalem Bild via Pillow."""
    p = SITE_DIR / rel_path
    with Image.open(p) as im:
        return im.size


def img_tag(rel_path: str, alt: str, cls: str = "", eager: bool = False, extra: str = "") -> str:
    w, h = img_dims(rel_path)
    loading = 'fetchpriority="high" decoding="async"' if eager else 'loading="lazy" decoding="async"'
    cls_attr = f' class="{cls}"' if cls else ""
    ex_attr = f" {extra}" if extra else ""
    return f'<img src="{rel_path}" alt="{html.escape(sanitize_ch(alt))}" width="{w}" height="{h}"{cls_attr} {loading}{ex_attr}>'


NAV_ITEMS = [
    ("index.html", "Start"),
    ("kundenspezifische-antriebe.html", "Produkte"),
    ("ueber-uns.html", "Unternehmen"),
    ("downloads.html", "Downloads"),
    ("kontakt.html", "Kontakt"),
]

PRODUCT_SUBNAV = [
    ("kundenspezifische-antriebe.html", "Kundenspezifische Antriebe", "Entwicklung, Verzahnung, Prototypen & Serie"),
    ("zykloidgetriebe.html", "Spielfreie Zykloidgetriebe", "Nabtesco Präzisionsgetriebe (50–28'000 Nm)"),
    ("wellgetriebe.html", "Spielfreie Wellgetriebe", "Kompakte Untersetzung & digitale Sensorik"),
    ("kronenrad-royal.html", "Kronenrad Royal®", "Winkelgetriebe mit Wirkungsgrad > 95 %"),
    ("standardgetriebe.html", "Standardgetriebe & Motoren", "Kataloggetriebe, Elektromotoren & Service"),
]

TEAM = [
    {
        "name": "Jürg Fürst",
        "role": "Geschäftsleitung & Verwaltungsrat",
        "img": "images/team-juerg-fuerst.jpg",
        "bio": "Nach dem Maschinenbaustudium sammelte Jürg Fürst bei BMW Motorsport F1 Erfahrung in der Mechanikentwicklung am Formel-1-Antrieb. Ab 2011 entwickelte er bei Porsche Motorsport als Entwicklungsingenieur den dreifachen Le-Mans-Sieger Porsche 919 Hybrid mit.",
        "phone": "+41 26 497 92 92",
        "mobile": "+41 79 305 52 44",
        "email": "juerg.fuerst@balance-drive.ch",
    },
    {
        "name": "Stefan Schoen",
        "role": "Unternehmer & Antriebsexperte",
        "img": "images/team-stefan-schoen.jpg",
        "bio": "Mit der ASS AG gründete Stefan Schoen im Jahr 1979 einen international tätigen Getriebehersteller und führte diesen erfolgreich bis 2013. Sein umfassendes Branchenwissen und seinen unternehmerischen Einsatz stellt er in den Dienst der Balance Drive AG.",
        "phone": "+41 26 497 92 92",
        "mobile": "+41 79 230 69 32",
        "email": "stefan.schoen@balance-drive.ch",
    },
    {
        "name": "Dr. Franz J. Joachim",
        "role": "Experte für Verzahnungstechnik",
        "img": "images/team-franz-joachim.jpg",
        "bio": "Der promovierte Ingenieur Dr. Franz J. Joachim baute seine langjährige Expertise als Leiter der Verzahnungsentwicklung bei ZF Friedrichshafen auf und verstärkt das Engineering-Team der Balance Drive AG in der Berechnung und Auslegung anspruchsvoller Verzahnungen.",
        "phone": "+41 26 497 92 92",
        "mobile": "+49 151 672 113 15",
        "email": "franz.joachim@balance-drive.ch",
    },
]


COMMON_CSS = """
    @font-face {
      font-family: 'Inter';
      src: url('/webpilot/fonts/inter-v5.3.1-latin-wght.woff2') format('woff2');
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: 'Plus Jakarta Sans';
      src: url('/webpilot/fonts/plus-jakarta-sans-v5.3.1-latin-wght.woff2') format('woff2');
      font-weight: 200 800;
      font-style: normal;
      font-display: swap;
    }

    *, *::before, *::after { box-sizing: border-box; }
    html {
      font-size: 16px;
      scroll-behavior: smooth;
      overflow-x: clip;
      scrollbar-color: #4E9D2F #F2F5F0;
    }
    :root {
      --bg-page: #FFFFFF;
      --bg-soft: #F6F8F5;
      --bg-mint: #EEF7EA;
      --bg-footer: #E8F5E3;
      --ink: #18201B;
      --muted: #49544D;
      --border: #DCE3DA;
      --brand-green: #4E9D2F;
      --accent: #32701B;
      --accent-dark: #255613;
      --radius-sm: 4px;
      --radius-md: 8px;
      --font-head: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      --font-body: 'Inter', system-ui, -apple-system, sans-serif;
    }
    body {
      margin: 0;
      background: var(--bg-page);
      color: var(--ink);
      font-family: var(--font-body);
      line-height: 1.62;
      caret-color: var(--accent);
      font-variant-numeric: tabular-nums;
      overflow-x: clip;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }
    ::selection { background: var(--accent); color: #FFFFFF; }
    a { color: inherit; text-underline-offset: 3px; }
    a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }
    img { max-width: 100%; height: auto; display: block; }
    h1, h2, h3, h4 {
      font-family: var(--font-head);
      color: var(--ink);
      line-height: 1.2;
      margin: 0 0 12px;
      font-weight: 700;
      text-wrap: balance;
    }
    h1 { font-size: clamp(1.85rem, 3vw, 2.65rem); letter-spacing: -0.025em; }
    h2 { font-size: clamp(1.38rem, 2.1vw, 1.9rem); letter-spacing: -0.015em; }
    h3 { font-size: 1.125rem; }
    p { margin: 0 0 14px; color: var(--muted); text-wrap: pretty; }

    .container {
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 24px;
    }

    .kicker {
      display: block;
      font-family: var(--font-head);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent);
      margin-bottom: 8px;
      text-align: left;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 44px;
      padding: 10px 18px;
      font-family: var(--font-body);
      font-size: 0.92rem;
      font-weight: 600;
      text-decoration: none;
      border-radius: var(--radius-md);
      border: 1px solid transparent;
      cursor: pointer;
      max-width: 100%;
      white-space: nowrap;
      transition: background-color 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .btn-primary {
      background: var(--accent);
      color: #FFFFFF;
      border-color: var(--accent);
    }
    .btn-primary:hover { background: var(--accent-dark); border-color: var(--accent-dark); }
    .btn-outline {
      background: #FFFFFF;
      color: var(--ink);
      border-color: #BCC5BA;
    }
    .btn-outline:hover { background: var(--bg-soft); border-color: var(--ink); }
    .btn:disabled { opacity: 0.55; cursor: not-allowed; }

    /* Top Accent Strip & Sticky Single-Line Header */
    .brand-strip {
      height: 3px;
      width: 100%;
      background: var(--brand-green);
    }
    .site-header {
      background: rgba(255, 255, 255, 0.98);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .header-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      min-height: 74px;
    }
    .brand-link {
      display: inline-flex;
      align-items: center;
      text-decoration: none;
      flex-shrink: 0;
    }
    .brand-logo {
      height: 40px;
      width: auto;
      max-width: 196px;
      object-fit: contain;
    }
    .mod-nav {
      display: flex;
      align-items: center;
      gap: 22px;
      flex-wrap: nowrap;
    }
    .mod-nav-item {
      position: relative;
      display: inline-flex;
      align-items: center;
    }
    .mod-nav a.nav-link {
      font-size: 0.90rem;
      font-weight: 600;
      color: #2A332D;
      text-decoration: none;
      white-space: nowrap;
      padding: 6px 2px;
      border-bottom: 2px solid transparent;
      transition: color 0.15s ease, border-color 0.15s ease;
    }
    .mod-nav a.nav-link:hover,
    .mod-nav a.nav-link.is-active {
      color: var(--accent);
      border-bottom-color: var(--accent);
    }
    .nav-dropdown {
      position: absolute;
      top: 100%;
      left: 0;
      min-width: 280px;
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      box-shadow: 0 12px 28px rgba(24, 32, 27, 0.08);
      padding: 8px;
      display: none;
      flex-direction: column;
      gap: 2px;
      z-index: 60;
    }
    .mod-nav-item:hover .nav-dropdown,
    .mod-nav-item:focus-within .nav-dropdown {
      display: flex;
    }
    .nav-dropdown a {
      display: block;
      padding: 8px 10px;
      border-radius: var(--radius-sm);
      text-decoration: none;
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--ink);
    }
    .nav-dropdown a span {
      display: block;
      font-size: 0.76rem;
      font-weight: 400;
      color: var(--muted);
    }
    .nav-dropdown a:hover,
    .nav-dropdown a.is-active {
      background: var(--bg-mint);
      color: var(--accent-dark);
    }
    .header-actions {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-shrink: 0;
    }
    .header-phone {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.86rem;
      font-weight: 600;
      color: var(--ink);
      text-decoration: none;
      white-space: nowrap;
    }
    .header-phone:hover { color: var(--accent); }
    .mob-menu-btn {
      display: none;
      min-width: 44px;
      min-height: 44px;
      align-items: center;
      justify-content: center;
      border: 1px solid var(--border);
      background: #FFFFFF;
      color: var(--ink);
      border-radius: var(--radius-md);
      cursor: pointer;
    }
    .mob-drawer {
      display: none;
      background: var(--bg-soft);
      border-bottom: 1px solid var(--border);
      padding: 14px 20px 20px;
      flex-direction: column;
      gap: 8px;
    }
    .mob-drawer.is-open { display: flex; }
    .mob-drawer a {
      display: flex;
      align-items: center;
      justify-content: space-between;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: var(--radius-md);
      background: #FFFFFF;
      border: 1px solid var(--border);
      font-weight: 600;
      font-size: 0.92rem;
      text-decoration: none;
      color: var(--ink);
    }
    .mob-drawer a.is-sub {
      padding-left: 22px;
      font-size: 0.86rem;
      background: #FAFBF9;
    }

    /* Sections & Rhythms (#UI-24 Swiss 12-Col Grid, 24px Gutter) */
    main { flex: 1; }
    .sec { padding: 56px 0; }
    .sec-soft { background: var(--bg-soft); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
    .sec-mint { background: var(--bg-mint); border-top: 1px solid #CEE0C8; border-bottom: 1px solid #CEE0C8; }
    .sec-head { margin-bottom: 32px; }
    .sec-head p { max-width: 64ch; }

    /* Sub-nav pill bar on product pages */
    .product-subbar {
      background: var(--bg-soft);
      border-bottom: 1px solid var(--border);
      padding: 10px 0;
    }
    .product-subbar-inner {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      align-items: center;
    }
    .subbar-link {
      display: inline-flex;
      align-items: center;
      min-height: 36px;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: #FFFFFF;
      font-size: 0.83rem;
      font-weight: 600;
      color: var(--ink);
      text-decoration: none;
      white-space: nowrap;
    }
    .subbar-link:hover { border-color: var(--accent); color: var(--accent); }
    .subbar-link.is-active {
      background: var(--accent);
      border-color: var(--accent);
      color: #FFFFFF;
    }

    /* Split Hero with Bottom-Edge Baseline Lock (S-23) */
    .split-hero {
      display: grid;
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      gap: 24px;
      align-items: stretch;
      padding: 44px 0 36px;
    }
    .split-hero-left {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
    }
    .cta-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .split-hero-right {
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 18px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
    }
    .hero-stage-box {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex: 1;
      min-height: 210px;
    }
    .hero-stage-box img {
      max-height: 230px;
      width: auto;
      object-fit: contain;
    }
    .hero-metrics {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .metric-tile {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 10px 12px;
    }
    .metric-val {
      font-family: var(--font-head);
      font-size: 1.05rem;
      font-weight: 800;
      color: var(--ink);
    }
    .metric-lbl {
      font-size: 0.78rem;
      color: var(--muted);
    }

    /* Original 1810x633 Panorama Stage */
    .panorama-wrap {
      margin-top: 8px;
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      overflow: hidden;
    }
    .panorama-viewport {
      position: relative;
      width: 100%;
      aspect-ratio: 1810 / 633;
      background: #EEF2EC;
    }
    .panorama-slide {
      display: none;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .panorama-slide.is-active { display: block; }
    .panorama-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 10px 16px;
      border-top: 1px solid var(--border);
      background: var(--bg-soft);
      flex-wrap: wrap;
    }
    .panorama-caption {
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--ink);
    }
    .panorama-tabs {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .pano-btn {
      min-height: 36px;
      padding: 6px 12px;
      font-family: var(--font-body);
      font-size: 0.80rem;
      font-weight: 600;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: #FFFFFF;
      color: var(--ink);
      cursor: pointer;
    }
    .pano-btn.is-active {
      background: var(--accent);
      border-color: var(--accent);
      color: #FFFFFF;
    }

    /* Grids (24px Gutter #UI-24) */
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

    /* Open Editorial Hairline Grid (No box monotony #UI-24) */
    .editorial-item {
      border-top: 2px solid var(--brand-green);
      padding-top: 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }
    .editorial-num {
      font-family: var(--font-head);
      font-size: 0.78rem;
      font-weight: 700;
      color: var(--accent);
      letter-spacing: 0.06em;
    }

    /* Framed Cards */
    .card {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }
    .card-media {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: #FFFFFF;
    }
    .card-media-contain {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: contain;
      padding: 10px;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
      background: #FFFFFF;
    }
    .tag-badge {
      display: inline-flex;
      align-items: center;
      align-self: flex-start;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      background: var(--bg-mint);
      color: var(--accent-dark);
      font-size: 0.76rem;
      font-weight: 700;
    }
    .card-cta {
      margin-top: auto;
      padding-top: 8px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }
    .text-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.90rem;
      font-weight: 600;
      color: var(--accent);
      text-decoration: none;
    }
    .text-link:hover { text-decoration: underline; }

    /* Clean Checklists */
    .check-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .check-list li {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      color: var(--muted);
    }
    .check-ico {
      color: var(--accent);
      flex-shrink: 0;
      margin-top: 3px;
    }

    /* Team Cards with S-37 Flex Avatar Protection */
    .team-card {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .team-head {
      display: flex;
      align-items: center;
      gap: 14px;
    }
    .team-avatar {
      width: 76px;
      height: 76px;
      flex-shrink: 0;
      border-radius: var(--radius-md);
      object-fit: cover;
      object-position: center top;
      border: 1px solid var(--border);
    }
    .team-meta {
      margin-top: auto;
      padding-top: 12px;
      border-top: 1px solid var(--border);
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.85rem;
    }
    .team-meta a {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: var(--accent);
      text-decoration: none;
      font-weight: 600;
    }
    .team-meta a:hover { text-decoration: underline; }

    /* Logo Strip */
    .logo-grid {
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 14px;
    }
    .logo-cell {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: 76px;
    }
    .logo-cell img {
      max-height: 46px;
      width: auto;
      object-fit: contain;
    }

    /* FAQ Details (#UI-23 compliant: no h1..h6 inside summary!) */
    .faq-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .faq-item {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 0;
    }
    .faq-item summary {
      list-style: none;
      cursor: pointer;
      padding: 16px 20px;
      font-family: var(--font-head);
      font-weight: 700;
      font-size: 1rem;
      color: var(--ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .faq-item summary::-webkit-details-marker { display: none; }
    .faq-item summary::after {
      content: "+";
      font-size: 1.2rem;
      color: var(--accent);
      flex-shrink: 0;
    }
    .faq-item[open] summary::after { content: "–"; }
    .faq-body {
      padding: 0 20px 16px;
      color: var(--muted);
      border-top: 1px solid var(--border);
      padding-top: 12px;
    }

    /* Quote Block */
    .quote-card {
      background: var(--bg-mint);
      border: 1px solid #C8DFC0;
      border-left: 4px solid var(--brand-green);
      border-radius: var(--radius-md);
      padding: 24px;
    }
    .quote-text {
      font-size: 1.05rem;
      color: var(--ink);
      font-style: italic;
      margin-bottom: 10px;
    }
    .quote-author {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--accent-dark);
    }

    /* Contact Form (#UI-23 :user-invalid, zero height jump) */
    .wizard-box {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 24px;
    }
    .wizard-steps-bar {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 20px;
    }
    .wizard-step-pill {
      padding: 8px 10px;
      font-size: 0.82rem;
      font-weight: 600;
      border-radius: var(--radius-sm);
      background: var(--bg-soft);
      color: var(--muted);
      border: 1px solid var(--border);
      text-align: center;
    }
    .wizard-step-pill.active {
      background: var(--accent);
      color: #FFFFFF;
      border-color: var(--accent);
    }
    .wizard-pane { display: none; flex-direction: column; gap: 14px; }
    .wizard-pane.active { display: flex; }
    .field-grid-2 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    .field-label {
      display: block;
      font-size: 0.84rem;
      font-weight: 600;
      margin-bottom: 5px;
      color: var(--ink);
    }
    .field-ctrl {
      width: 100%;
      min-height: 44px;
      padding: 10px 12px;
      border: 1px solid #BCC5BA;
      border-radius: var(--radius-md);
      font-family: var(--font-body);
      font-size: 16px;
      color: var(--ink);
      background: #FFFFFF;
    }
    .field-ctrl:user-invalid { border-color: #DC2626 !important; outline: none; }
    .topic-choices {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }
    .topic-choice-btn {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 48px;
      padding: 10px 14px;
      border-radius: var(--radius-md);
      border: 1px solid #BCC5BA;
      background: #FFFFFF;
      color: var(--ink);
      font-weight: 600;
      font-size: 0.90rem;
      cursor: pointer;
      text-align: left;
    }
    .topic-choice-btn.is-selected {
      border-color: var(--accent);
      background: var(--bg-mint);
      color: var(--accent-dark);
    }
    .form-feedback {
      display: none;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      font-size: 0.90rem;
      font-weight: 600;
    }
    .form-feedback.ok {
      display: block;
      background: #ECFDF5;
      color: #065F46;
      border: 1px solid #6EE7B7;
    }
    .form-feedback.err {
      display: block;
      background: #FEF2F2;
      color: #991B1B;
      border: 1px solid #FCA5A5;
    }

    /* Footer (Balanced Mint matching balance-drive.com DNA) */
    .site-footer {
      background: var(--bg-footer);
      border-top: 1px solid #C6DEC0;
      padding: 44px 0 28px;
      margin-top: auto;
    }
    .footer-grid {
      display: grid;
      grid-template-columns: 1.3fr 1fr 1fr;
      gap: 28px;
    }
    .footer-links {
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.90rem;
    }
    .footer-links a {
      text-decoration: none;
      color: var(--ink);
      font-weight: 500;
    }
    .footer-links a:hover { color: var(--accent); text-decoration: underline; }
    .footer-bottom {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid #C6DEC0;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 0.84rem;
      color: var(--muted);
    }

    @media (max-width: 1024px) {
      .mod-nav, .header-actions { display: none; }
      .mob-menu-btn { display: inline-flex; }
      .split-hero { grid-template-columns: 1fr; padding: 28px 0; }
      .grid-3, .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .logo-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .footer-grid { grid-template-columns: 1fr; gap: 20px; }
    }
    @media (max-width: 768px) {
      .btn { white-space: normal; text-align: center; line-height: 1.3; height: auto; }
      .text-link, .team-meta a, .footer-links a {
        display: inline-flex;
        align-items: center;
        min-height: 36px;
        min-width: 44px;
        padding: 6px 0;
      }
      .footer-links { gap: 2px; }
    }
    @media (max-width: 640px) {
      .container { padding: 0 16px; }
      .header-inner { padding: 10px 16px; }
      .grid-2, .grid-3, .grid-4, .field-grid-2, .topic-choices { grid-template-columns: 1fr; }
      .logo-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .wizard-steps-bar { grid-template-columns: 1fr; }
    }
"""


def render_header(active_page: str) -> str:
    nav_html = []
    for href, label in NAV_ITEMS:
        is_prod_active = active_page in {p[0] for p in PRODUCT_SUBNAV} and href == "kundenspezifische-antriebe.html"
        cls = "nav-link is-active" if (active_page == href or is_prod_active) else "nav-link"
        if href == "kundenspezifische-antriebe.html":
            sub_links = "".join(
                f'<a href="{sh}" class="{"is-active" if active_page == sh else ""}">{html.escape(st)}<span>{html.escape(sd)}</span></a>'
                for sh, st, sd in PRODUCT_SUBNAV
            )
            nav_html.append(
                f'<div class="mod-nav-item"><a href="{href}" class="{cls}">{html.escape(label)}</a>'
                f'<div class="nav-dropdown" aria-label="Produktlinien">{sub_links}</div></div>'
            )
        else:
            nav_html.append(f'<div class="mod-nav-item"><a href="{href}" class="{cls}">{html.escape(label)}</a></div>')

    mob_links = []
    for href, label in NAV_ITEMS:
        mob_links.append(f'<a href="{href}">{html.escape(label)}</a>')
        if href == "kundenspezifische-antriebe.html":
            for sh, st, _ in PRODUCT_SUBNAV:
                mob_links.append(f'<a href="{sh}" class="is-sub">{html.escape(st)}</a>')

    logo = img_tag("images/logo-balance-drive.png", "Balance Drive AG – Swiss Motion", cls="brand-logo", eager=True)
    return f"""
  <div class="brand-strip" aria-hidden="true"></div>
  <header class="site-header">
    <div class="header-inner">
      <a href="index.html" class="brand-link" aria-label="Balance Drive AG Startseite">{logo}</a>
      <nav class="mod-nav" aria-label="Hauptnavigation">
        {"".join(nav_html)}
      </nav>
      <div class="header-actions">
        <a href="tel:+41264979292" class="header-phone">{SVG_PHONE} +41 26 497 92 92</a>
        <a href="kontakt.html" class="btn btn-primary">Projekt anfragen</a>
      </div>
      <button type="button" class="mob-menu-btn" id="mobMenuToggle" aria-expanded="false" aria-controls="mobDrawer" aria-label="Menü öffnen">
        {SVG_MENU}
      </button>
    </div>
  </header>
  <nav class="mob-drawer" id="mobDrawer" aria-label="Mobile Navigation">
    {"".join(mob_links)}
    <a href="tel:+41264979292">{SVG_PHONE} +41 26 497 92 92</a>
  </nav>
"""


def render_product_subbar(active_page: str) -> str:
    links = "".join(
        f'<a href="{h}" class="subbar-link{" is-active" if active_page == h else ""}">{html.escape(t)}</a>'
        for h, t, _ in PRODUCT_SUBNAV
    )
    return f"""
  <div class="product-subbar">
    <div class="container product-subbar-inner" role="navigation" aria-label="Produktbereiche">
      {links}
    </div>
  </div>
"""


def render_footer() -> str:
    return f"""
  <footer class="site-footer" data-section="footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <span class="kicker">Balance Drive AG · Swiss Motion</span>
          <p data-slot="footer_desc">Entwicklung und Fertigung hochwertiger Präzisionsgetriebe und individueller Antriebssysteme für Industrie, Robotik, Maschinenbau, Luft- und Raumfahrt sowie Automotive.</p>
          <p style="margin-bottom:0;">
            <a href="https://www.linkedin.com/company/balance-drive-ag" target="_blank" rel="noopener noreferrer" class="text-link">
              {SVG_LINKEDIN} LinkedIn Balance Drive AG {SVG_EXTERNAL}
            </a>
          </p>
        </div>
        <div>
          <h3>Standorte</h3>
          <div class="footer-links">
            <span><strong>Entwicklung / Administration:</strong><br>Bodenmattstrasse 5, CH-3185 Schmitten</span>
            <span style="margin-top:6px;"><strong>Montage / Lager:</strong><br>Hauptstrasse 154, CH-3286 Muntelier</span>
            <a href="tel:+41264979292" style="margin-top:6px;">+41 26 497 92 92</a>
            <a href="mailto:info@balance-drive.ch">info@balance-drive.ch</a>
          </div>
        </div>
        <div>
          <h3>Navigation & Rechtliches</h3>
          <div class="footer-links">
            <a href="kundenspezifische-antriebe.html">Kundenspezifische Antriebe</a>
            <a href="zykloidgetriebe.html">Spielfreie Zykloidgetriebe</a>
            <a href="wellgetriebe.html">Spielfreie Wellgetriebe</a>
            <a href="kronenrad-royal.html">Kronenrad Royal®</a>
            <a href="standardgetriebe.html">Standardgetriebe & Elektromotoren</a>
            <a href="ueber-uns.html">Über uns & Karriere</a>
            <a href="downloads.html">Downloads & News</a>
            <a href="impressum.html">Impressum</a>
            <a href="datenschutz.html">Datenschutz</a>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Balance Drive AG · UID CHE-394.966.868 · Schmitten & Muntelier</span>
        <span>Entwicklung & Präzision aus der Schweiz</span>
      </div>
    </div>
  </footer>
"""


COMMON_JS = """
  <script>
    (function () {
      var btn = document.getElementById('mobMenuToggle');
      var drawer = document.getElementById('mobDrawer');
      if (btn && drawer) {
        btn.addEventListener('click', function () {
          var open = drawer.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
      }
      var panoBtns = document.querySelectorAll('[data-pano-idx]');
      if (panoBtns.length) {
        var slides = document.querySelectorAll('.panorama-slide');
        var cap = document.getElementById('panoCaption');
        var captions = [
          'Stirnrad-Auslegung & Verzahnungstechnik nach Norm und unter Last',
          'Mehrstufige Industriegetriebe und kundenspezifische Verzahnungen',
          'Präzisionsverzahnungen für Robotik, Maschinenbau und Spezialantriebe'
        ];
        panoBtns.forEach(function (b) {
          b.addEventListener('click', function () {
            var idx = parseInt(b.getAttribute('data-pano-idx'), 10) || 0;
            panoBtns.forEach(function (x) { x.classList.toggle('is-active', x === b); });
            slides.forEach(function (s, i) { s.classList.toggle('is-active', i === idx); });
            if (cap && captions[idx]) cap.textContent = captions[idx];
          });
        });
      }
    })();
  </script>
"""


def wrap_page(filename: str, title: str, desc: str, body_html: str, extra_js: str = "") -> str:
    return sanitize_ch(f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc)}">
  <meta name="robots" content="noindex, nofollow">
  <meta name="acp-titel" content="{html.escape(title)}">
  <meta name="acp-firma" content="Balance Drive AG">
  <meta http-equiv="X-Content-Type-Options" content="nosniff">
  <meta http-equiv="X-XSS-Protection" content="1; mode=block">
  <meta name="referrer" content="no-referrer">
  <style>{COMMON_CSS}</style>
</head>
<body>
  {render_header(filename)}
  <main id="site-content">
    {body_html}
  </main>
  {render_footer()}
  {COMMON_JS}
  {extra_js}
</body>
</html>
""")


def page_index() -> str:
    hero_img = img_tag("images/kronenrad-welle.png", "Balance Drive Kronenrad Royal Präzisionsverzahnung", eager=True)
    pano_1 = img_tag("images/slideshow-1.jpg", "Balance Drive Stirnrad Auslegung und Verzahnung", cls="panorama-slide is-active")
    pano_2 = img_tag("images/slideshow-2.jpg", "Balance Drive mehrstufiges Präzisionsgetriebe", cls="panorama-slide")
    pano_3 = img_tag("images/slideshow-4.jpg", "Balance Drive Verzahnung Detailansicht", cls="panorama-slide")

    services_editorial = [
        ("01", "Individuelle Getriebelösungen", "Entwicklung und Fertigung von Getrieben nach Kundenspezifikation – für höchste Genauigkeit und Leistung.", "kundenspezifische-antriebe.html"),
        ("02", "Standardgetriebe und Getriebemotoren", "Wir führen ein grosses Sortiment an Katalog-Getrieben, Getriebemotoren und Elektromotoren bis 2 MW.", "standardgetriebe.html"),
        ("03", "Engineering & Antriebstechnik", "Ganzheitliche Lösungen von der Konzeptphase bis zur Serienproduktion im Bereich Antriebstechnik.", "kundenspezifische-antriebe.html"),
        ("04", "Optimierung, Wartung und Reparatur", "Analyse, Verbesserung und Service bestehender Systeme zur Steigerung von Effizienz und Lebensdauer.", "standardgetriebe.html"),
    ]
    editorial_html = "".join(
        f'''<div class="editorial-item">
          <span class="editorial-num">{num}</span>
          <h3>{html.escape(t)}</h3>
          <p>{html.escape(d)}</p>
          <a href="{h}" class="text-link">Mehr erfahren {SVG_ARROW}</a>
        </div>'''
        for num, t, d, h in services_editorial
    )

    product_cards = [
        ("Engineering", "Kundenspezifische Antriebe", "Berechnung, Konstruktion, Zahnradauslegung, Prototypenbau und Serienfertigung aus einer Hand.", "images/fertigung-2.jpg", "kundenspezifische-antriebe.html"),
        ("Nabtesco Partner", "Spielfreie Zykloidgetriebe", "Nenndrehmomente von 50 Nm bis 28'000 Nm, Hystereseverlust < 1 arcmin, 5-fache Schockbelastbarkeit.", "images/zykloid-funktionsprinzip.png", "zykloidgetriebe.html"),
        ("Kompakt & Digital", "Spielfreie Wellgetriebe", "Spielfreie Bewegungen und hohe Untersetzungen auf kleinstem Bauraum – inklusive digitaler Sensorik.", "images/wellgetriebe-kompakt.jpg", "wellgetriebe.html"),
        ("Eigenentwicklung", "Kronenrad Royal®", "Winkelgetriebe mit Wirkungsgrad > 95 %, beliebigen Achswinkeln von 0…180° und einfacher Montage.", "images/kronenrad-3-ritzel.png", "kronenrad-royal.html"),
        ("Industrie-Sortiment", "Standardgetriebe & Motoren", "Schnecken-, Kegelrad-, Stirnrad- und Industriegetriebe bis 2 MW sowie über 60'000 Elektromotoren.", "images/std-sortiment.jpg", "standardgetriebe.html"),
        ("Über uns", "Zahnräder sind unsere Passion", "Jahrzehntelange Erfahrung aus F1-Antriebsentwicklung, Industriegetriebebau und Verzahnungstechnik.", "images/bild111.png", "ueber-uns.html"),
    ]
    cards_html = "".join(
        f'''<article class="card">
          {img_tag(im, t, cls="card-media")}
          <span class="tag-badge">{html.escape(badge)}</span>
          <h3>{html.escape(t)}</h3>
          <p>{html.escape(d)}</p>
          <div class="card-cta">
            <a href="{h}" class="text-link">Details ansehen {SVG_ARROW}</a>
          </div>
        </article>'''
        for badge, t, d, im, h in product_cards
    )

    team_html = "".join(
        f'''<article class="team-card">
          <div class="team-head">
            {img_tag(m["img"], m["name"], cls="team-avatar")}
            <div>
              <h3>{html.escape(m["name"])}</h3>
              <p style="margin:0; font-size:0.86rem; font-weight:600; color:var(--accent);">{html.escape(m["role"])}</p>
            </div>
          </div>
          <p style="font-size:0.90rem; margin:0;">{html.escape(m["bio"])}</p>
          <div class="team-meta">
            <a href="tel:{m["mobile"].replace(" ", "")}">{SVG_PHONE} {html.escape(m["mobile"])}</a>
            <a href="mailto:{html.escape(m["email"])}">{SVG_MAIL} {html.escape(m["email"])}</a>
          </div>
        </article>'''
        for m in TEAM
    )

    partners = [
        ("images/partner-nabtesco.jpg", "Nabtesco"),
        ("images/partner-benzlers.png", "Benzlers"),
        ("images/partner-cavex.jpg", "Cavex"),
        ("images/partner-santasalo.jpg", "Santasalo"),
        ("images/partner-zg-hypoid.png", "ZG Hypoid"),
        ("images/partner-lammers.png", "Lammers Elektromotoren"),
    ]
    partners_html = "".join(f'<div class="logo-cell">{img_tag(p, alt)}</div>' for p, alt in partners)

    return f"""
    <section class="sec" id="hero" data-section="hero" style="padding-top: 20px; padding-bottom: 32px;">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker" data-slot="hero_kicker">Balance Drive AG · Swiss Motion · Schmitten & Muntelier</span>
              <h1 data-slot="hero_title">Ihr Partner für innovative Getriebe und Antriebe</h1>
              <p data-slot="hero_lead" style="font-size:1.05rem;">Die Balance Drive AG entwickelt und produziert hochwertige Präzisionsgetriebe und individuelle Antriebssysteme für Industrie, Maschinenbau, Luft- und Raumfahrt, Automotive und Spezialanwendungen. Unser Fokus liegt auf maximaler Effizienz, Langlebigkeit und technischer Perfektion.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Jetzt Projekt anfragen</a>
              <a href="kundenspezifische-antriebe.html" class="btn btn-outline">Lösungen entdecken {SVG_ARROW}</a>
            </div>
          </div>
          <div class="split-hero-right">
            <div class="hero-stage-box">
              {hero_img}
            </div>
            <div class="hero-metrics">
              <div class="metric-tile">
                <div class="metric-val">50–28'000 Nm</div>
                <div class="metric-lbl">Zykloid-Drehmomentbereich</div>
              </div>
              <div class="metric-tile">
                <div class="metric-val">&gt; 95 %</div>
                <div class="metric-lbl">Wirkungsgrad Kronenrad Royal®</div>
              </div>
              <div class="metric-tile">
                <div class="metric-val">0…180°</div>
                <div class="metric-lbl">Beliebige Achswinkel</div>
              </div>
              <div class="metric-tile">
                <div class="metric-val">2 Standorte FR</div>
                <div class="metric-lbl">Schmitten & Muntelier</div>
              </div>
            </div>
          </div>
        </div>

        <div class="panorama-wrap" aria-label="Einblicke in Verzahnung und Getriebetechnik">
          <div class="panorama-viewport">
            {pano_1}
            {pano_2}
            {pano_3}
          </div>
          <div class="panorama-bar">
            <span class="panorama-caption" id="panoCaption">Stirnrad-Auslegung & Verzahnungstechnik nach Norm und unter Last</span>
            <div class="panorama-tabs">
              <button type="button" class="pano-btn is-active" data-pano-idx="0">Verzahnung</button>
              <button type="button" class="pano-btn" data-pano-idx="1">Industriegetriebe</button>
              <button type="button" class="pano-btn" data-pano-idx="2">Präzision</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="leistungen" data-section="leistungen">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Getriebelösungen für höchste Ansprüche</span>
          <h2>Als erfahrener Getriebespezialist bieten wir abgestimmte Lösungen</h2>
          <p>Von der ersten Auslegung über Prototypen bis zur serienreifen Fertigung oder Modernisierung bestehender Antriebe.</p>
        </div>
        <div class="grid-2">
          {editorial_html}
        </div>
      </div>
    </section>

    <section class="sec" id="produkte" data-section="produkte">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Produktportfolio & Kompetenzen</span>
          <h2>Präzisionsgetriebe, Winkelgetriebe und Standardantriebe</h2>
          <p>Technologieoffen und unabhängig: Wir kombinieren eigene Entwicklungen wie Kronenrad Royal® mit weltweit führenden Präzisionsgetrieben.</p>
        </div>
        <div class="grid-3">
          {cards_html}
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="branchen" data-section="branchen">
      <div class="container">
        <div class="grid-2">
          <div class="editorial-item">
            <span class="kicker">Einsatzfelder</span>
            <h2>Anwendungen unserer Getriebetechnik</h2>
            <p>Unsere Getriebe und Antriebssysteme bewähren sich überall dort, wo höchste Leistungsdichte, Laufruhe und Zuverlässigkeit gefordert sind.</p>
            <ul class="check-list">
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Maschinenbau</strong> – hochpräzise Achsen, Werkzeugmaschinen und Sonderanlagen</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Robotik</strong> – spielfreie Positionier- und Gelenkantriebe</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Automation</strong> – dynamische Handhabung, Takt- und Drehtische</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Fahrzeugtechnik</strong> – Spezialantriebe, Prüfstände und E-Mobility</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Energie- und Umwelttechnik</strong> – langlebige Lösungen inklusive Kleinwasserkraft</span></li>
            </ul>
          </div>
          <div class="editorial-item">
            <span class="kicker">Unsere Stärken</span>
            <h2>Warum Balance Drive AG als Getriebespezialist?</h2>
            <p>Mit unserer langjährigen Erfahrung unterstützen wir Unternehmen dabei, ihre Maschinen und Anlagen effizienter und leistungsfähiger zu machen.</p>
            <ul class="check-list">
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Individuelle Lösungen:</strong> Keine Standardprodukte, sondern massgeschneiderte Getriebe</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Schweizer Qualität:</strong> Zuverlässigkeit und Langlebigkeit</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Kompetente Beratung:</strong> Persönlich, effizient und lösungsorientiert</span></li>
              <li><span class="check-ico">{SVG_CHECK}</span><span><strong>Höchste Präzision:</strong> Modernste Fertigungs- und Messtechnologien</span></li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="team" data-section="team">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Ihr Partner für Antriebstechnik</span>
          <h2>Persönliche Beratung durch ausgewiesene Experten</h2>
          <p>Balance Drive AG steht für Innovation, Präzision und nachhaltige Techniklösungen – direkt betreut durch unsere erfahrenen Ingenieure.</p>
        </div>
        <div class="grid-3">
          {team_html}
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="partner" data-section="partner">
      <div class="container">
        <div class="sec-head" style="margin-bottom:20px;">
          <span class="kicker">Partnerschaften</span>
          <h2>Starke Technologiepartner</h2>
        </div>
        <div class="logo-grid">
          {partners_html}
        </div>
      </div>
    </section>

    <section class="sec sec-mint" id="cta" data-section="cta">
      <div class="container">
        <div class="grid-2" style="align-items:center;">
          <div>
            <span class="kicker">Jetzt Projekt anfragen</span>
            <h2>Sie suchen einen zuverlässigen Getriebespezialisten?</h2>
            <p style="margin-bottom:0;">Gemeinsam finden wir die optimale Lösung für Ihre Anwendung – vom Prototyp bis zur Serie.</p>
          </div>
          <div class="cta-row" style="justify-content:flex-end;">
            <a href="tel:+41264979292" class="btn btn-outline">{SVG_PHONE} +41 26 497 92 92</a>
            <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Jetzt Kontakt aufnehmen</a>
          </div>
        </div>
      </div>
    </section>
"""


def page_kundenspezifisch() -> str:
    strengths = [
        "Entwicklung & Konstruktion kundenspezifischer Getriebe",
        "Präzise Zahnradauslegung und Belastungsberechnung",
        "Eigene Fertigung und Montage – schnell & flexibel",
        "Prototypenbau mit kurzen Durchlaufzeiten",
        "Serienüberleitung und Produktion in geprüfter Qualität",
        "Energieeffiziente und ressourcenschonende Antriebslösungen",
        "Zukunftsfähige Technik – Industrie 4.0 ready",
    ]
    strengths_html = "".join(f'<li><span class="check-ico">{SVG_CHECK}</span><span>{html.escape(s)}</span></li>' for s in strengths)
    tools = [
        ("Lehren & manuelle Messgeräte", "Laufende Fertigungsprüfung direkt während der Bearbeitung und vor der Montage."),
        ("Klingelnberg Verzahnungsmessmaschine", "Hochpräzise Verzahnungsanalyse für Profil, Flankenlinie, Teilung und Rundlauf."),
        ("Hexagon 3D Messmaschine", "Räumliche Koordinatenmessung komplexer Gehäuse, Wellen und Verzahnungsteile."),
        ("Gleason Verzahnungsprüfmaschine", "Lauf- und Tragbildprüfung für optimale Laufruhe und hohe Lebensdauer."),
    ]
    tools_html = "".join(
        f'<div class="editorial-item"><span class="editorial-num">PRÜFTECHNIK</span><h3>{html.escape(t)}</h3><p>{html.escape(d)}</p></div>'
        for t, d in tools
    )
    return render_product_subbar("kundenspezifische-antriebe.html") + f"""
    <section class="sec" id="antriebe-hero" data-section="hero">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker">Getriebe Entwicklung · Engineering</span>
              <h1>Kundenspezifische Antriebe</h1>
              <p>Als unabhängiger Getriebehersteller mit einzigartigem Know-how entwickeln und realisieren wir massgeschneiderte Getriebelösungen auf höchstem technischen Niveau. Unsere Leistungen umfassen die vollständige Berechnung, Konstruktion, Zahnradauslegung, Fertigung und Montage individueller Getriebe – exakt abgestimmt auf Ihre Anforderungen.</p>
              <p>Durch unsere schlanken Strukturen und flexible Organisation setzen wir Prototypen schnell und effizient um. Vom ersten Konzept über funktionsfähige Muster bis hin zur Serienfertigung bieten wir Ihnen alles aus einer Hand – präzise, zuverlässig und termintreu.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Projekt besprechen</a>
              <a href="kronenrad-royal.html" class="btn btn-outline">Kronenrad Royal® ansehen</a>
            </div>
          </div>
          <div class="split-hero-right">
            {img_tag("images/fertigung-2.jpg", "Kundenspezifische Antriebe Fertigung und Engineering", cls="card-media", eager=True)}
            <p style="font-size:0.88rem; margin:0;">Optimierte Zahngeometrien, langlebige Komponenten und energieeffiziente Auslegung sorgen für eine verbesserte Umweltbilanz und niedrige Betriebskosten.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="staerken" data-section="staerken">
      <div class="container">
        <div class="grid-2">
          <div class="card">
            <span class="kicker">Kompetenzen</span>
            <h2>Unsere Stärken</h2>
            <ul class="check-list">
              {strengths_html}
            </ul>
            <p style="margin-top:12px; margin-bottom:0; font-weight:600; color:var(--ink);">Innovation trifft Verantwortung – wir liefern Getriebe, die nicht nur technisch überzeugen, sondern auch nachhaltig funktionieren.</p>
          </div>
          <div class="card">
            <span class="kicker">Qualitätssicherung</span>
            <h2>Mess- und Prüfmöglichkeiten</h2>
            <p>Sämtliche Teile werden vor der Montage geprüft. Auf Wunsch liefern wir mit unseren Bauteilen Materialprüfzeugnisse und/oder Messprotokolle.</p>
            <div class="grid-2" style="gap:12px; margin-top:auto;">
              {img_tag("images/klingelnberg.png", "Klingelnberg Verzahnungsmessmaschine", cls="card-media-contain")}
              {img_tag("images/gleason.png", "Gleason Verzahnungsprüfmaschine", cls="card-media-contain")}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="messtechnik" data-section="messtechnik">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Dokumentierte Präzision</span>
          <h2>Prüfmittel und Verzahnungsmesstechnik</h2>
        </div>
        <div class="grid-2">
          {tools_html}
        </div>
      </div>
    </section>
"""


def page_zykloid() -> str:
    vorteile = [
        "Hohes Nenndrehmoment von 50 Nm bis zu 28'000 Nm",
        "Geringer Platzbedarf aufgrund der kompakten Bauweise",
        "Grosse Schockbelastbarkeit (5-faches Nenndrehmoment)",
        "Hohe Steifigkeit und äusserst hohe Präzision (Hystereseverlust < 1 arcmin)",
        "Spielarme Getriebe mit geringem Massenträgheitsmoment",
        "Unempfindlich gegen Vibrationen, verschleissarm und hohe Lebensdauer",
        "Das ideale Getriebe für den Servomotor – kompakte Alternative zum Direct Drive",
    ]
    v_html = "".join(f'<li><span class="check-ico">{SVG_CHECK}</span><span>{html.escape(v)}</span></li>' for v in vorteile)
    cases = [
        ("6-Achs-Roboter & Kinematik", "Getriebe sind eine Kerntechnologie bei der Konstruktion von Robotern. Mehr als 12 Mio. Nabtesco-Getriebe sind weltweit im Einsatz – in über 60 % aller Industrieroboter."),
        ("Werkzeugmaschinenbau", "Mikrometergenaue Positionierung in einer Aufspannung, deutlich genauer und kompakter als Planetengetriebe – vergleichbar mit Torquemotoren bei geringerem Aufwand."),
        ("Lebensmittel & Pharma", "Die RF-P- und RH-N-Serien bieten hygienisches Design, glatte Oberflächen, optimierte Dichtungen sowie auf Wunsch Speziallackierungen und H1-Schmierstoffe."),
    ]
    c_html = "".join(f'<div class="editorial-item"><span class="editorial-num">ANWENDUNG</span><h3>{html.escape(t)}</h3><p>{html.escape(d)}</p></div>' for t, d in cases)
    return render_product_subbar("zykloidgetriebe.html") + f"""
    <section class="sec" id="zykloid-hero" data-section="hero">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker">Nabtesco Präzisionsgetriebe</span>
              <h1>Spielfreie Zykloidgetriebe</h1>
              <p>Die Nabtesco Precision Europe GmbH ist der weltweit grösste und anerkannteste Hersteller von Zykloidgetrieben. Hohe Positioniergenauigkeit, Präzision, Zuverlässigkeit, minimales Spiel und hohe Schockbelastbarkeit machen sie ideal für Anwendungen in vielen Hightech-Bereichen.</p>
              <p>Kompakt, präzise und robust: Mehr als 12 Mio. Getriebe von Nabtesco sind weltweit im Einsatz. Gerne beraten wir Sie für Ihre Anwendung in der Schweiz und darüber hinaus.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Anwendung beraten lassen</a>
              <a href="https://balance-drive.com/wp-content/uploads/2020/08/Nabtesco-Artikel-die-Neco-Serie-1.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-outline">{SVG_DOWNLOAD} Flyer Neco®-Serie (PDF)</a>
            </div>
          </div>
          <div class="split-hero-right">
            {img_tag("images/zykloid-funktionsprinzip.png", "Funktionsprinzip der Nabtesco Zykloidgetriebe", cls="card-media-contain", eager=True)}
            <div class="hero-metrics">
              <div class="metric-tile"><div class="metric-val">50–28'000 Nm</div><div class="metric-lbl">Nenndrehmoment</div></div>
              <div class="metric-tile"><div class="metric-val">&lt; 1 arcmin</div><div class="metric-lbl">Hystereseverlust</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="zykloid-vorteile" data-section="vorteile">
      <div class="container">
        <div class="grid-2">
          <div class="card">
            <span class="kicker">Leistungsdaten</span>
            <h2>Vorteile der Nabtesco Zykloidgetriebe</h2>
            <ul class="check-list">{v_html}</ul>
          </div>
          <div class="card">
            {img_tag("images/neco-varianten.png", "Neco-Serie Varianten von Nabtesco", cls="card-media-contain")}
            <span class="tag-badge">Neco®- & RV-N-Serie</span>
            <h3>Geschlossene Servogetriebe mit Vollwelle</h3>
            <p>Die Neco®-Serie bietet höchste Flexibilität in der Antriebs- und Abtriebsadaption und eignet sich dank hygienischem Design ideal für Lebensmittel-, Pharma- und Medizintechnik. Die RV-N-Serie kombiniert ein integriertes Hauptlager mit verstärkter Exzenterwelle für höchste Leistungsdichte.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="zykloid-anwendungen" data-section="anwendungen">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Praxis</span>
          <h2>Anwendungsbeispiele für Zykloidgetriebe</h2>
        </div>
        <div class="grid-3">
          {c_html}
        </div>
      </div>
    </section>
"""


def page_wellgetriebe() -> str:
    vorteile = [
        ("Spielfreiheit", "Gewährleistet präzise Bewegungsabläufe und hohe Positioniergenauigkeit."),
        ("Übertragungs- & Wiederholgenauigkeit", "Sichert konstante Präzision bei wiederkehrenden Bewegungen."),
        ("Kleine Abmessungen & geringes Gewicht", "Spart Bauraum, reduziert bewegte Massen und erleichtert kompakte Konstruktionen."),
        ("Hohe Drehmomentkapazität", "Bietet hohe Leistungsdichte für kompakte und leistungsfähige Antriebskonzepte."),
        ("Hohe Untersetzungen in einer Stufe", "Reduziert den Konstruktionsaufwand deutlich."),
        ("Hohe Wirkungsgrade & Torsionssteifigkeit", "Minimiert elastische Verformungen und senkt Energieverluste."),
        ("Zentrale Hohlwelle möglich", "Vereinfacht die Integration von Kabeln, Medienführungen oder Wellen durch den Antrieb."),
    ]
    v_html = "".join(f'<li><span class="check-ico">{SVG_CHECK}</span><span><strong>{html.escape(a)}:</strong> {html.escape(b)}</span></li>' for a, b in vorteile)
    portfolio = [
        ("Getriebe-Sets", "Kompakte Ausführung für die flexible Integration in unterschiedliche Anwendungen."),
        ("Getriebe-Sets-Plus", "Mit integrierter Abtriebslagerung für höhere Steifigkeit und vereinfachte Integration."),
        ("Getriebe-Units", "Einbaufertige Lösung mit Ab- und Antriebslagerung sowie integriertem Dichtungssystem."),
        ("Digitales Getriebe", "Bauraumneutrale Lösung mit integrierter Sensorik für intelligente Zustandsüberwachung."),
        ("Aktuatoren", "Perfekt abgestimmtes Antriebssystem aus Motor, Getriebe, Encoder, Bremse und Sensorik."),
        ("Shortgetriebe", "Wellgetriebe in Kurzbauweise mit 120 % Drehmoment und 140 % Lebensdauer bei gleicher Baugrösse."),
    ]
    p_html = "".join(f'<div class="card"><span class="tag-badge">Portfolio</span><h3>{html.escape(t)}</h3><p style="margin:0;">{html.escape(d)}</p></div>' for t, d in portfolio)
    faqs = [
        ("Was ist ein Wellgetriebe?", "Ein Wellgetriebe ist ein hochpräzises Untersetzungsgetriebe. Es überträgt Drehbewegungen und Drehmomente spielfrei und ermöglicht kompakte Antriebslösungen mit hoher Leistungsdichte und Präzision."),
        ("Welche Vorteile bieten Wellgetriebe in der Robotik?", "In der Robotik bieten Wellgetriebe hohe Präzision, kompakte Bauweise und hohe Leistungsdichte. Sie ermöglichen spielfreie Positionierungen und hohe Übersetzungen auf engem Bauraum."),
        ("Für welche Anwendungen sind Wellgetriebe besonders geeignet?", "Überall dort, wo Bewegungen exakt positioniert werden müssen und wenig Bauraum zur Verfügung steht – etwa in Robotik, Automatisierungstechnik, Medizintechnik sowie Positionier- und Aktuatorsystemen."),
        ("Welche Vorteile bietet die Kombination aus Wellgetriebe und Winkelstufe?", "Die Kombination mit einer Winkelstufe auf Basis des Kronenrad Royal® ermöglicht besonders kompakte, leistungsdichte Antriebslösungen bei limitiertem Bauraum."),
        ("Wie wartungsintensiv sind Wellgetriebe?", "Sie arbeiten mit wenigen beweglichen Komponenten und sind für eine lange Lebensdauer ausgelegt, weshalb der Wartungsaufwand meist gering bleibt."),
    ]
    faq_html = "".join(f'<details class="faq-item"><summary>{html.escape(q)}</summary><div class="faq-body">{html.escape(a)}</div></details>' for q, a in faqs)
    return render_product_subbar("wellgetriebe.html") + f"""
    <section class="sec" id="well-hero" data-section="hero">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker">Offizieller Schweizer Händler · Nabtesco / Ovalo</span>
              <h1>Spielfreie Wellgetriebe für kundenspezifische Antriebe</h1>
              <p>Wellgetriebe ermöglichen spielfreie Bewegungen sowie hohe Untersetzungen bei geringem Bauraum und sind ein zentraler Baustein für hochpräzise Positionier- und Antriebssysteme. Wir entwickeln und realisieren kundenspezifische Antriebe für Robotik, Maschinenbau, Medizintechnik und weitere Branchen – von der technischen Auslegung bis zur Integration.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Lösung auslegen lassen</a>
              <a href="https://balance-drive.com/wp-content/uploads/2026/11/20260415_BalanceDrive_Wellgetriebe_Nabtesco_DE.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-outline">{SVG_DOWNLOAD} Flyer Wellgetriebe (PDF)</a>
            </div>
          </div>
          <div class="split-hero-right">
            {img_tag("images/wellgetriebe-kompakt.jpg", "Spielfreies Wellgetriebe für kompakte Antriebe", cls="card-media", eager=True)}
            <p style="font-size:0.88rem; margin:0;">Aufbau aus drei Elementen: Hohlrad (Circular Spline), Flextopf (Flexspline) und Wellgenerator (Wave Generator). Entwicklung und Fertigung am Standort Limburg an der Lahn (Ovalo GmbH).</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="well-vorteile" data-section="vorteile">
      <div class="container">
        <div class="grid-2">
          <div class="editorial-item">
            <span class="kicker">Technologie & Präzision</span>
            <h2>Produktvorteile im Überblick</h2>
            <ul class="check-list">{v_html}</ul>
          </div>
          <div class="editorial-item">
            <span class="kicker">Industrie 4.0 & Anpassung</span>
            <h2>Digitale Wellgetriebe & Integration</h2>
            {img_tag("images/wellgetriebe-explosion.jpg", "Digitales Wellgetriebe Explosionsdarstellung", cls="card-media")}
            <p style="margin-top:12px;">Mit dem digitalen Getriebe lassen sich Sensorik und Prozessor bauraumneutral integrieren. Zustände und Belastungen werden kontinuierlich überwacht – für planbare Wartung und hohe Anlagenverfügbarkeit.</p>
            <p style="margin-bottom:0;">Zusätzlich passen wir Eingangsschnittstellen (direkte Motorwelle ohne Kupplung), Flansche, Circular-Spline-Gehäuseintegration oder Winkelstufen mit Kronenrad Royal® direkt auf Ihre Konstruktion an.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="well-portfolio" data-section="portfolio">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Produktportfolio</span>
          <h2>Unsere Wellgetriebe-Lösungen</h2>
        </div>
        <div class="grid-3">
          {p_html}
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="well-faq" data-section="faq">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Häufige Fragen</span>
          <h2>FAQ zu spielfreien Wellgetrieben</h2>
        </div>
        <div class="faq-list">
          {faq_html}
        </div>
      </div>
    </section>
"""


def page_kronenrad() -> str:
    vorteile = [
        "Wirkungsgrad > 95 %",
        "Einfache Montage und Einstellung",
        "Grosser Übersetzungsbereich (1:1 bis unendlich)",
        "Axiale Freiheit vom Ritzel",
        "Problemloser mehrfacher An- und Abtrieb",
        "Einfache Ritzel-Lagerung & kostengünstige Montage",
        "Kompakte Bauweise bei beliebigen Achswinkeln (0…180°)",
        "Geringe Wärmeempfindlichkeit & keine Paarung von Ritzel/Kronenrad nötig",
    ]
    v_html = "".join(f'<li><span class="check-ico">{SVG_CHECK}</span><span>{html.escape(v)}</span></li>' for v in vorteile)
    apps = [
        "Angetriebene Werkzeuge in Werkzeugmaschinen",
        "Türantriebe für Aufzugs-, Schiebe- und Zugtüren",
        "Drehtische und Aktuatoren für Maschinen",
        "Steller in Verpackungsmaschinen",
        "Rollenantriebe als Ersatz für Ketten",
        "Antriebe für Drohnenhelikopter, Textil-, Mischer- & Landwirtschaftsmaschinen",
    ]
    a_html = "".join(f'<li><span class="check-ico">{SVG_CHECK}</span><span>{html.escape(a)}</span></li>' for a in apps)
    faqs = [
        ("Was ist ein Kronenradgetriebe?", "Kronenradgetriebe sind Winkelgetriebe, bei denen An- und Abtriebswelle im Winkel zueinander stehen. Die Kraftübertragung erfolgt über eine Kombination aus Kronenrad und Stirnrad (Ritzel)."),
        ("Wo werden Kronenradgetriebe eingesetzt?", "Sie übertragen Drehbewegungen von 0 bis 180 Grad und eignen sich ideal bei beengten Einbauverhältnissen in Robotik, Automobilbau, Maschinenbau, Logistik sowie Luft- und Raumfahrt."),
        ("Welche Vorteile bieten Kronenräder gegenüber Kegelrädern?", "Kronenradgetriebe erreichen höhere Wirkungsgrade, arbeiten präziser, ermöglichen eine kompaktere Bauweise und lassen sich einfacher montieren."),
        ("Was ist der Unterschied zwischen Kronenrad und Kegelrad?", "Kronenräder besitzen senkrecht zur Achse stehende Zähne, während Kegelräder schräge Zahnflanken haben."),
        ("Gibt es wartungsfreie Ausführungen?", "Ja. Viele Kronenradgetriebe sind wartungsfrei ausgelegt und mit lebensdauergeschmierten Lagern ausgestattet."),
    ]
    faq_html = "".join(f'<details class="faq-item"><summary>{html.escape(q)}</summary><div class="faq-body">{html.escape(a)}</div></details>' for q, a in faqs)
    return render_product_subbar("kronenrad-royal.html") + f"""
    <section class="sec" id="kr-hero" data-section="hero">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker">Eigenentwicklung · Winkelgetriebe</span>
              <h1>Kronenrad Royal®: Das Winkelgetriebe mit hohem Wirkungsgrad</h1>
              <p>Winkelgetriebe sind essenzielle Komponenten in der Industrie, wenn es um effiziente Kraftübertragung unter einem bestimmten Winkel geht. Ein Kronenrad Royal® Getriebe ist in klassischer Bauweise ein Winkelgetriebe ähnlich einem Kegelradgetriebe – das Ritzel ist dabei ein herkömmliches Stirnrad.</p>
              <p>Durch die gleichzeitige Berechnung der benötigten Werkzeuggeometrie und Tragbildanalyse entstehen anwendungsoptimierte Verzahnungen mit hoher Laufruhe und Lebensdauer.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Technischen Support anfragen</a>
              <a href="https://balance-drive.com/wp-content/uploads/2026/11/20260414_BalanceDrive_Kronenrad_DE.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-outline">{SVG_DOWNLOAD} Flyer Kronenrad Royal® (PDF)</a>
            </div>
          </div>
          <div class="split-hero-right">
            {img_tag("images/kronenrad-3-ritzel.png", "Kronenrad Royal mit mehreren Ritzeln", cls="card-media-contain", eager=True)}
            <div class="hero-metrics">
              <div class="metric-tile"><div class="metric-val">&gt; 95 %</div><div class="metric-lbl">Wirkungsgrad</div></div>
              <div class="metric-tile"><div class="metric-val">0…180°</div><div class="metric-lbl">Frei wählbarer Achswinkel</div></div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="kr-details" data-section="details">
      <div class="container">
        <div class="grid-2">
          <div class="card">
            <span class="kicker">Konstruktive Vorzüge</span>
            <h2>Vorteile unserer Winkelgetriebe</h2>
            <ul class="check-list">{v_html}</ul>
          </div>
          <div class="card">
            <span class="kicker">Branchen & Einsatz</span>
            <h2>Anwendungsbereiche</h2>
            <ul class="check-list">{a_html}</ul>
            <div class="grid-2" style="gap:12px; margin-top:auto;">
              {img_tag("images/drohnengetriebe.png", "Kronenrad Royal Drohnengetriebe", cls="card-media-contain")}
              {img_tag("images/kronenrad-mehrstufig.jpg", "Mehrstufige Kronenradgetriebe-Einheit", cls="card-media-contain")}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="kr-fertigung" data-section="fertigung">
      <div class="container">
        <div class="grid-2">
          <div class="editorial-item">
            <span class="kicker">Funktionsweise & Fertigung</span>
            <h2>Weich- und Hartbearbeitung nach Stückzahl</h2>
            <p>Ein Kronenrad Royal® Radsatz besteht aus einem Kronenrad und einem geradverzahnten Stirnradritzel. Abhängig von Einsatz, Stückzahl und Modul setzen wir 5-Achs-Fräsen (Prototypen), Wälzstossen (mittlere Stückzahlen), Abwälzfräsen und Wälzschälen (hohe Qualität und Serie) ein – auch nach der Wärmebehandlung.</p>
          </div>
          <div class="quote-card">
            <p class="quote-text">«Kegelradgetriebe sind populär, bewährt und leicht verfügbar, aber nicht für jede Applikation die beste Wahl. Insbesondere wenn Kriterien wie Bauraum, Wirkungsgrad und Montageaufwand im Fokus stehen, sind Kronenradgetriebe eine effiziente, kostengünstige und zuverlässige Option.»</p>
            <div class="quote-author">Jürg Fürst · Geschäftsführer, Balance Drive AG</div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="kr-faq" data-section="faq">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Häufige Fragen</span>
          <h2>FAQ zu Kronenradgetrieben</h2>
        </div>
        <div class="faq-list">{faq_html}</div>
      </div>
    </section>
"""


def page_standard() -> str:
    sortiment = [
        ("Schneckengetriebe", "images/std-serie-k.jpg"),
        ("Kegelradgetriebe", "images/std-serie-c.jpg"),
        ("Stirnradgetriebe", "images/std-serie-j.jpg"),
        ("Planeten- & Spindelhubgetriebe", "images/std-planeten.jpg"),
        ("Industriegetriebe bis 2 MW", "images/std-serie-bd.jpg"),
        ("Kupplungen & Komplettantriebe", "images/std-kupplung.jpg"),
    ]
    s_html = "".join(
        f'<div class="card">{img_tag(im, t, cls="card-media-contain")}<h3 style="margin:0;">{html.escape(t)}</h3></div>'
        for t, im in sortiment
    )
    return render_product_subbar("standardgetriebe.html") + f"""
    <section class="sec" id="std-hero" data-section="hero">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker">Kataloggetriebe & Antriebe</span>
              <h1>Standardgetriebe und Elektromotoren</h1>
              <p>Unser umfangreiches Produktprogramm setzt sich aus allen Arten von Standardgetrieben, Kupplungen und Elektromotoren zusammen – von kompakten Schnecken- und Stirnradgetrieben bis hin zu Industriegetrieben bis 2 MW und kundenspezifisch angepassten Kleinserien (inklusive ATEX).</p>
              <p>Bei einem Lager von über 60'000 elektrischen Antrieben liefern wir Nieder-, Mittel- und Hochspannungsmotoren (IE1 bis IE4) sowie passende Frequenzumrichter kurzfristig.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Antrieb anfragen</a>
              <a href="downloads.html" class="btn btn-outline">Kataloge & Service-Flyer</a>
            </div>
          </div>
          <div class="split-hero-right">
            {img_tag("images/std-sortiment.jpg", "Standardgetriebe Sortiment Balance Drive AG", cls="card-media", eager=True)}
            <p style="font-size:0.88rem; margin:0;">Mit «Made for your application»-Lösungen sichern wir Ersatzteilversorgung, 1:1-Ersatzgetriebe sowie schnelle Reparaturen und Wartung.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="std-sortiment" data-section="sortiment">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Produktprogramm</span>
          <h2>Getriebesortiment & Kupplungen</h2>
        </div>
        <div class="grid-3">{s_html}</div>
      </div>
    </section>

    <section class="sec" id="std-service" data-section="service">
      <div class="container">
        <div class="grid-2">
          <div class="card">
            {img_tag("images/std-pruefstand.jpg", "Prüfstand für Elektromotoren und Getriebe", cls="card-media")}
            <span class="kicker">Lokale Fertigung</span>
            <h3>Sonderantriebe & Elektromotoren</h3>
            <p style="margin:0;">Sämtliche elektrischen und mechanischen Arbeitsschritte zur Herstellung der Lammers-Motoren erfolgen unter einem Dach im Werk Rheine (DE) inklusive vollständiger Prüfung und Abnahme.</p>
          </div>
          <div class="card">
            {img_tag("images/std-reparatur.jpg", "Service, Diagnostik und Getriebereparatur", cls="card-media")}
            <span class="kicker">Service & Diagnostik</span>
            <h3>Instandhaltung & 1:1-Ersatz</h3>
            <p style="margin:0;">Mit modernster Messtechnik und zuverlässigen Analysen beurteilen wir den Zustand Ihrer Motoren und Getriebe und führen gezielte Servicearbeiten, Revisionen oder 1:1-Nachbauten durch.</p>
          </div>
        </div>
      </div>
    </section>
"""


def page_ueber_uns() -> str:
    team_html = "".join(
        f'''<article class="team-card">
          <div class="team-head">
            {img_tag(m["img"], m["name"], cls="team-avatar")}
            <div>
              <h3>{html.escape(m["name"])}</h3>
              <p style="margin:0; font-size:0.86rem; font-weight:600; color:var(--accent);">{html.escape(m["role"])}</p>
            </div>
          </div>
          <p style="font-size:0.90rem; margin:0;">{html.escape(m["bio"])}</p>
          <div class="team-meta">
            <a href="tel:{m["phone"].replace(" ", "")}">{SVG_PHONE} {html.escape(m["phone"])}</a>
            <a href="tel:{m["mobile"].replace(" ", "")}">{SVG_PHONE} {html.escape(m["mobile"])}</a>
            <a href="mailto:{html.escape(m["email"])}">{SVG_MAIL} {html.escape(m["email"])}</a>
          </div>
        </article>'''
        for m in TEAM
    )
    values = [
        ("Kundenorientiert", "Der Kunde steht im Vordergrund unseres Handelns – wir verstehen den Bedarf und schaffen messbaren Mehrwert."),
        ("Innovation", "Durch kontinuierliche Forschung und Entwicklung bleiben wir an der Spitze technologischer Fortschritte."),
        ("Qualität", "Präzise Verarbeitung und kontinuierliche Verbesserung unserer Prozesse garantieren höchste Zuverlässigkeit."),
        ("Integrität", "Transparentes, ethisches und verantwortungsbewusstes Handeln als Basis jeder Kundenbeziehung."),
        ("Zusammenarbeit", "Offene Kommunikation und enge Zusammenarbeit intern sowie mit unseren Kunden und Partnern."),
        ("Nachhaltigkeit", "Wirtschaftliche und ökologische Verantwortung für langfristigen Nutzen."),
    ]
    val_html = "".join(f'<div class="editorial-item"><span class="editorial-num">LEITBILD</span><h3>{html.escape(k)}</h3><p>{html.escape(v)}</p></div>' for k, v in values)

    members = [
        ("images/member-swissmem.jpg", "Swissmem"),
        ("images/member-vnl.png", "VNL Schweiz"),
        ("images/member-swissmedtech.png", "Swiss Medtech"),
        ("images/member-ils.jpg", "ILS Schweiz"),
        ("images/member-bern.jpg", "Handelskammer Bern"),
        ("images/member-ima.png", "IMA"),
    ]
    mem_html = "".join(f'<div class="logo-cell">{img_tag(p, a)}</div>' for p, a in members)
    return f"""
    <section class="sec" id="about-hero" data-section="hero">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div>
              <span class="kicker">Unternehmen · Balance Drive AG</span>
              <h1>Zahnräder sind unsere Passion</h1>
              <p>Spezialisiert auf Berechnung und Auslegung von Verzahnungen sowie Entwicklung und Konstruktion von Antriebslösungen. Wir entwickeln und fertigen kundenspezifische Antriebe für Sie – von der ersten Idee bis zum serienreifen Produkt.</p>
              <p>Durch ein umfangreiches Portfolio an Standardgetrieben und Elektromotoren bieten wir stets die technisch und wirtschaftlich beste Lösung ohne Festlegung auf eine einzelne Technologie.</p>
            </div>
            <div class="cta-row">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Gespräch vereinbaren</a>
              <a href="#karriere" class="btn btn-outline">Offene Stellen</a>
            </div>
          </div>
          <div class="split-hero-right">
            <div class="grid-2" style="gap:10px;">
              {img_tag("images/bild111.png", "Verzahnungstechnik Beispiel 1", cls="card-media-contain", eager=True)}
              {img_tag("images/bild112.png", "Verzahnungstechnik Beispiel 2", cls="card-media-contain")}
              {img_tag("images/bild113.png", "Verzahnungstechnik Beispiel 3", cls="card-media-contain")}
              {img_tag("images/bild114.png", "Verzahnungstechnik Beispiel 4", cls="card-media-contain")}
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="team-full" data-section="team">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Führung & Engineering</span>
          <h2>Profitieren Sie von jahrzehntelanger Erfahrung in der Getriebeentwicklung</h2>
        </div>
        <div class="grid-3">{team_html}</div>
      </div>
    </section>

    <section class="sec" id="leitbild" data-section="leitbild">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Werte & Prinzipien</span>
          <h2>Unser Leitbild</h2>
          <p>Wir streben danach, als führendes Unternehmen für Antriebslösungen anerkannt zu werden – indem wir Erwartungen übertreffen und Umwelt-, Energie- sowie Arbeitssicherheitsgesetze konsequent einhalten.</p>
        </div>
        <div class="grid-3">{val_html}</div>
      </div>
    </section>

    <section class="sec sec-soft" id="karriere" data-section="karriere">
      <div class="container">
        <div class="card">
          <span class="kicker">Offene Stellen</span>
          <h2>Vertriebsingenieur / Vertriebsingenieurin Antriebstechnik</h2>
          <p>Als Spezialist in der Antriebs- und Getriebetechnik möchten wir unseren Vertrieb verstärken und suchen eine Mitarbeiterin oder einen Mitarbeiter als Vertriebsingenieur.</p>
          <div class="card-cta">
            <a href="https://balance-drive.com/wp-content/uploads/2020/01/Stellenausschreibung_Vertriebsingenieur.pdf" target="_blank" rel="noopener noreferrer" class="btn btn-primary">{SVG_DOWNLOAD} Stellenausschreibung (PDF)</a>
            <a href="kontakt.html" class="btn btn-outline">Direkt Kontakt aufnehmen</a>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="mitgliedschaften" data-section="mitgliedschaften">
      <div class="container">
        <div class="sec-head" style="margin-bottom:20px;">
          <span class="kicker">Netzwerk</span>
          <h2>Mitgliedschaften & Verbände</h2>
        </div>
        <div class="logo-grid">{mem_html}</div>
      </div>
    </section>
"""


def page_downloads() -> str:
    catalogs = [
        ("Flyer Kronenrad Royal® (DE)", "https://balance-drive.com/wp-content/uploads/2026/11/20260414_BalanceDrive_Kronenrad_DE.pdf"),
        ("Balance Drive Getriebeservice", "https://balance-drive.com/wp-content/uploads/2026/11/Balance-Drive-Getriebesservice.pdf"),
        ("Performance Actuator BD250", "https://balance-drive.com/wp-content/uploads/2026/11/Performance-Actuator-BD250.pdf"),
        ("Wellgetriebe Nabtesco (DE)", "https://balance-drive.com/wp-content/uploads/2026/11/20260415_BalanceDrive_Wellgetriebe_Nabtesco_DE.pdf"),
        ("Digitales Getriebe (DE / EN)", "https://balance-drive.com/wp-content/uploads/2026/11/Digitales_Getriebe_DE_EN_web.pdf"),
        ("Nabtesco Neco®-Serie (DE)", "https://balance-drive.com/wp-content/uploads/2020/08/Nabtesco-Artikel-die-Neco-Serie-1.pdf"),
        ("Neco Réducteurs de précision (FR)", "https://balance-drive.com/wp-content/uploads/2021/07/Neco-Reducteurs-de-precision-fr.pdf"),
        ("Hydro Power Folder (DE)", "https://balance-drive.com/wp-content/uploads/2026/11/Hydro-Power-Folder-DE.pdf"),
    ]
    articles = [
        ("Kronenräder für Werkzeugmaschinen", "https://balance-drive.com/wp-content/uploads/2025/09/Kronenraeder-fuer-Werkzeugmaschinen.pdf"),
        ("Zykloidgetriebe für Prüfmaschinen", "https://balance-drive.com/wp-content/uploads/2025/09/Zykloidgetriebe-fuer-Pruefmaschinen.pdf"),
        ("Wirtschaftliche Grossserienfertigung von Kronenrädern", "https://balance-drive.com/wp-content/uploads/2025/09/Wirtschaftliche-Grossserienfertigung-von-Kronenraedern.pdf"),
        ("Getriebeservice vom Experten", "https://balance-drive.com/wp-content/uploads/2025/09/Getriebeservice-vom-Experten.pdf"),
        ("Portfolio-Erweiterung (2024)", "https://balance-drive.com/wp-content/uploads/2025/09/2024_07_12_Portfolio-Erweiterung.pdf"),
        ("Smarter Antrieb in der Logistik", "https://balance-drive.com/wp-content/uploads/2025/09/2022_01_22_smarte-Antrieb-der-Logistik.pdf"),
    ]
    agbs = [
        ("Lieferbedingungen Deutsch", "https://balance-drive.com/wp-content/uploads/2019/08/Lieferbedingungen-de.pdf"),
        ("Conditions de livraison (FR)", "https://balance-drive.com/wp-content/uploads/2020/08/Lieferbedingungen-fr_MD_Kopf_Fuss_2_spaltig.pdf"),
        ("Condizioni di fornitura (IT)", "https://balance-drive.com/wp-content/uploads/2020/08/Lieferbedingungen-i_MD_Kopf_Fuss_2_spaltig.pdf"),
        ("Terms of Delivery (EN)", "https://balance-drive.com/wp-content/uploads/2020/08/Lieferbedingungen-eng_MD_Kopf_Fuss_2_spaltig.pdf"),
        ("Condiciones de entrega (ES)", "https://balance-drive.com/wp-content/uploads/2020/08/Lieferbedingungen-esp_MD_Kopf_Fuss_2_spaltig.pdf"),
    ]
    news = [
        ("Juli 2026", "Gear Technology Magazin: Auslegung und Tragfähigkeit von Kronenrädern im Vergleich zu Kegelrädern (ZG Hypoid & Balance Drive).", "https://balance-drive.com/news-juli-2026/"),
        ("Mai 2026", "Fachtagung Kleinwasserkraft Thun: Hocheffiziente Getriebe und 1:1-Ersatzgetriebe sowie Modernisierung bestehender Anlagen.", "https://balance-drive.com/news-mai-2026/"),
        ("April 2026", "SIAMS Moutier: Kompakte Aktuatoren, spielfreie Nabtesco Wellgetriebe und Kronenrad Royal® Winkelgetriebe.", "https://balance-drive.com/news-april-2026-2/"),
        ("März 2026", "Renexpo Salzburg: Kronenrad Royal® für hochbelastete Wasserkraftantriebe gemeinsam mit Partner Benzlers.", "https://balance-drive.com/news-maerz-2026/"),
    ]

    def dl_list(items: list[tuple[str, str]], tag: str) -> str:
        return "".join(
            f'<div class="card"><span class="tag-badge">{tag}</span><h3>{html.escape(t)}</h3><div class="card-cta"><a href="{u}" target="_blank" rel="noopener noreferrer" class="text-link">{SVG_DOWNLOAD} PDF öffnen {SVG_EXTERNAL}</a></div></div>'
            for t, u in items
        )

    news_html = "".join(
        f'<div class="editorial-item"><span class="editorial-num">{html.escape(dt)}</span><h3>{html.escape(dt)}</h3><p>{html.escape(txt)}</p><a href="{u}" target="_blank" rel="noopener noreferrer" class="text-link">Meldung lesen {SVG_EXTERNAL}</a></div>'
        for dt, txt, u in news
    )
    return f"""
    <section class="sec" id="dl-hero" data-section="hero">
      <div class="container">
        <span class="kicker">Dokumentation & Publikationen</span>
        <h1>Downloads, Kataloge und News</h1>
        <p style="max-width:64ch;">Alle technischen Flyer, Fachartikel, Lieferbedingungen sowie aktuelle Messe- und Projektmeldungen der Balance Drive AG im direkten Zugriff.</p>
      </div>
    </section>

    <section class="sec sec-soft" id="kataloge" data-section="kataloge">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Technische Unterlagen</span>
          <h2>Kataloge und Flyer</h2>
        </div>
        <div class="grid-4">{dl_list(catalogs, "Flyer / Katalog")}</div>
      </div>
    </section>

    <section class="sec" id="veroeffentlichungen" data-section="veroeffentlichungen">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Fachpresse</span>
          <h2>Veröffentlichungen</h2>
        </div>
        <div class="grid-3">{dl_list(articles, "Fachbericht")}</div>
      </div>
    </section>

    <section class="sec sec-soft" id="news" data-section="news">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Aktuelles</span>
          <h2>News & Fachmessen</h2>
        </div>
        <div class="grid-2">{news_html}</div>
      </div>
    </section>

    <section class="sec" id="agb" data-section="agb">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Rechtliches</span>
          <h2>Geschäfts- und Lieferbedingungen</h2>
        </div>
        <div class="grid-3">{dl_list(agbs, "Lieferbedingungen")}</div>
      </div>
    </section>
"""


def page_kontakt() -> str:
    topics = [
        "Kundenspezifische Antriebe",
        "Spielfreie Zykloidgetriebe",
        "Spielfreie Wellgetriebe",
        "Kronenrad Royal® Winkelgetriebe",
        "Standardgetriebe & Elektromotoren",
        "Service, Diagnose & Ersatzgetriebe",
    ]
    topic_btns = "".join(
        f'<button type="button" class="topic-choice-btn" data-topic="{html.escape(t)}" onclick="wpSelectTopic(this)">{SVG_COG}<span>{html.escape(t)}</span></button>'
        for t in topics
    )
    extra_js = """
  <script>
    window.wpLeadState = { isSubmitting: false, reqSeq: 0, abortCtrl: null };
    function wpSelectTopic(btn) {
      document.querySelectorAll('.topic-choice-btn').forEach(function (b) {
        b.classList.toggle('is-selected', b === btn);
      });
      var inp = document.getElementById('contactTopic');
      if (inp) inp.value = btn.getAttribute('data-topic') || '';
    }
    function wpGoStep(stepNo) {
      [1, 2, 3].forEach(function (n) {
        var pane = document.getElementById('wpStep' + n);
        var pill = document.getElementById('wpStepPill' + n);
        if (pane) pane.classList.toggle('active', n === stepNo);
        if (pill) pill.classList.toggle('active', n === stepNo);
      });
    }
    function wpSubmitBalanceLead(ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      if (window.wpLeadState.isSubmitting) return false;
      var okBox = document.getElementById('wpLeadOk');
      var errBox = document.getElementById('wpLeadErr');
      if (okBox) { okBox.className = 'form-feedback'; okBox.textContent = ''; }
      if (errBox) { errBox.className = 'form-feedback'; errBox.textContent = ''; }

      var name = (document.getElementById('contactName').value || '').trim();
      var email = (document.getElementById('contactEmail').value || '').trim();
      var phone = (document.getElementById('contactPhone').value || '').trim();
      var company = (document.getElementById('contactCompany').value || '').trim();
      var loc = (document.getElementById('contactLocation').value || '').trim();
      var topic = (document.getElementById('contactTopic').value || 'Kundenspezifische Antriebe').trim();
      var msg = (document.getElementById('contactMessage').value || '').trim();
      var consent = document.getElementById('contactConsent');

      if (!name || !email || (consent && !consent.checked)) {
        wpGoStep(3);
        if (errBox) {
          errBox.textContent = 'Bitte füllen Sie Name, E-Mail-Adresse und die Datenschutz-Bestätigung aus.';
          errBox.className = 'form-feedback err';
        }
        return false;
      }
      var btn = document.getElementById('wpSubmitBtn');
      window.wpLeadState.isSubmitting = true;
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      window.wpLeadState.abortCtrl = ctrl;
      var mySeq = ++window.wpLeadState.reqSeq;
      if (btn) btn.disabled = true;

      fetch('/api/lead-submit', {
        method: 'POST',
        signal: ctrl ? ctrl.signal : undefined,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_slug: 'balance-drive-modern',
          preview_safe_mode: true,
          name: name,
          email: email,
          phone: phone,
          street: company,
          location: loc,
          topic: topic,
          message: msg
        })
      })
      .then(function (r) {
        return r.json().catch(function () { return { ok: false }; }).then(function (data) {
          if (!r.ok || (data && data.ok === false)) throw new Error((data && data.error) || ('HTTP ' + r.status));
          return data;
        });
      })
      .then(function () {
        if (mySeq !== window.wpLeadState.reqSeq) return;
        if (okBox) {
          okBox.textContent = 'Vielen Dank. Ihre Projektanfrage wurde im geschützten Vorschau-Modus erfolgreich geprüft.';
          okBox.className = 'form-feedback ok';
        }
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (mySeq !== window.wpLeadState.reqSeq) return;
        if (errBox) {
          errBox.textContent = 'Anfrage konnte nicht gesendet werden (' + (err && err.message || 'Fehler') + '). Sie erreichen uns jederzeit unter +41 26 497 92 92.';
          errBox.className = 'form-feedback err';
        }
      })
      .finally(function () {
        window.wpLeadState.isSubmitting = false;
        if (btn) btn.disabled = false;
      });
      return false;
    }
    (function () {
      var firstTopic = document.querySelector('.topic-choice-btn');
      if (firstTopic) firstTopic.classList.add('is-selected');
    })();
  </script>
"""
    return f"""
    <section class="sec" id="kontakt-hero" data-section="hero">
      <div class="container">
        <span class="kicker">Kontakt & Standorte</span>
        <h1>Direkter Draht zu Ihrem Getriebespezialisten</h1>
        <p style="max-width:64ch;">Ob individuelle Auslegung, Standardgetriebe, Ersatzlösung oder technischer Support – wir beraten Sie persönlich in Schmitten und Muntelier.</p>
        <div class="grid-2" style="margin-top:24px;">
          <div class="card">
            <span class="tag-badge">Entwicklung / Administration</span>
            <h3>Balance Drive AG</h3>
            <p>{SVG_MAP_PIN} Bodenmattstrasse 5, CH-3185 Schmitten</p>
            <div class="card-cta">
              <a href="tel:+41264979292" class="text-link">{SVG_PHONE} +41 26 497 92 92</a>
              <a href="mailto:info@balance-drive.ch" class="text-link">{SVG_MAIL} info@balance-drive.ch</a>
            </div>
          </div>
          <div class="card">
            <span class="tag-badge">Montage / Lager</span>
            <h3>Balance Drive AG</h3>
            <p>{SVG_MAP_PIN} Hauptstrasse 154, CH-3286 Muntelier</p>
            <div class="card-cta">
              <a href="tel:+41264979292" class="text-link">{SVG_PHONE} +41 26 497 92 92</a>
              <a href="mailto:info@balance-drive.ch" class="text-link">{SVG_MAIL} info@balance-drive.ch</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="anfrage" data-section="anfrage">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Unverbindliche Projektanfrage</span>
          <h2>In drei Schritten zur passenden Antriebslösung</h2>
        </div>
        <div class="wizard-box">
          <div class="wizard-steps-bar">
            <div class="wizard-step-pill active" id="wpStepPill1">1. Bereich wählen</div>
            <div class="wizard-step-pill" id="wpStepPill2">2. Eckdaten</div>
            <div class="wizard-step-pill" id="wpStepPill3">3. Kontakt & senden</div>
          </div>
          <form id="balanceContactForm" onsubmit="return wpSubmitBalanceLead(event);" toolname="balance_drive_inquiry" tooldescription="Unverbindliche Getriebe- und Antriebsanfrage an die Balance Drive AG senden">
            <input type="hidden" id="contactTopic" name="topic" value="Kundenspezifische Antriebe">
            <div class="wizard-pane active" id="wpStep1">
              <p style="margin:0; font-weight:600; color:var(--ink);">Welcher Bereich interessiert Sie?</p>
              <div class="topic-choices">{topic_btns}</div>
              <div class="cta-row" style="justify-content:flex-end;">
                <button type="button" class="btn btn-primary" onclick="wpGoStep(2)">Weiter zu den Eckdaten {SVG_ARROW}</button>
              </div>
            </div>
            <div class="wizard-pane" id="wpStep2">
              <div class="field-grid-2">
                <div>
                  <label class="field-label" for="contactCompany">Unternehmen</label>
                  <input class="field-ctrl" id="contactCompany" name="organization" autocomplete="organization" type="text" placeholder="Firma AG">
                </div>
                <div>
                  <label class="field-label" for="contactLocation">PLZ / Ort</label>
                  <input class="field-ctrl" id="contactLocation" name="postal-code" autocomplete="postal-code" type="text" placeholder="3185 Schmitten">
                </div>
              </div>
              <div>
                <label class="field-label" for="contactMessage">Anwendung, Drehmoment, Übersetzung oder Frage</label>
                <textarea class="field-ctrl" id="contactMessage" name="message" rows="4" placeholder="Kurze Beschreibung Ihrer Anforderung..."></textarea>
              </div>
              <div class="cta-row" style="justify-content:space-between;">
                <button type="button" class="btn btn-outline" onclick="wpGoStep(1)">Zurück</button>
                <button type="button" class="btn btn-primary" onclick="wpGoStep(3)">Weiter zu den Kontaktdaten {SVG_ARROW}</button>
              </div>
            </div>
            <div class="wizard-pane" id="wpStep3">
              <div class="field-grid-2">
                <div>
                  <label class="field-label" for="contactName">Ihr Name *</label>
                  <input class="field-ctrl" id="contactName" name="name" autocomplete="name" required type="text" placeholder="Vorname Nachname">
                </div>
                <div>
                  <label class="field-label" for="contactEmail">E-Mail-Adresse *</label>
                  <input class="field-ctrl" id="contactEmail" name="email" autocomplete="email" required type="email" placeholder="name@firma.ch">
                </div>
              </div>
              <div>
                <label class="field-label" for="contactPhone">Telefonnummer (optional)</label>
                <input class="field-ctrl" id="contactPhone" name="tel" autocomplete="tel" type="tel" placeholder="+41 ...">
              </div>
              <label style="display:flex; align-items:flex-start; gap:10px; font-size:0.86rem; color:var(--muted); cursor:pointer;">
                <input type="checkbox" id="contactConsent" required style="margin-top:4px; min-width:18px; min-height:18px;">
                <span>Ich bestätige, dass ich den <a href="datenschutz.html" style="color:var(--accent); font-weight:600;">Datenschutzhinweis</a> gelesen und akzeptiert habe.</span>
              </label>
              <div id="wpLeadOk" class="form-feedback" role="status"></div>
              <div id="wpLeadErr" class="form-feedback" role="alert"></div>
              <div class="cta-row" style="justify-content:space-between;">
                <button type="button" class="btn btn-outline" onclick="wpGoStep(2)">Zurück</button>
                <button type="submit" id="wpSubmitBtn" class="btn btn-primary">{SVG_SEND} Anfrage absenden</button>
              </div>
            </div>
          </form>
          <input type="text" id="wpHoneypot" name="website_url" form="wpTrapDetached" tabindex="-1" autocomplete="off" aria-hidden="true" hidden style="display:none;">
        </div>
      </div>
    </section>
""", extra_js


def page_impressum() -> str:
    return """
    <section class="sec" id="impressum" data-section="impressum">
      <div class="container" style="max-width:820px;">
        <span class="kicker">Rechtliche Angaben</span>
        <h1>Impressum</h1>
        <div class="card">
          <h3>Balance Drive AG</h3>
          <p><strong>Entwicklung / Administration:</strong><br>Bodenmattstrasse 5<br>CH-3185 Schmitten<br>Schweiz</p>
          <p><strong>Montage / Lager:</strong><br>Hauptstrasse 154<br>CH-3286 Muntelier<br>Schweiz</p>
          <p><strong>Kontakt:</strong><br>Telefon: +41 26 497 92 92<br>E-Mail: info@balance-drive.ch</p>
          <p style="margin-bottom:0;"><strong>Handelsregister & MWST:</strong><br>Die Balance Drive AG ist im Handelsregister des Kantons Freiburg eingetragen (UID CHE-394.966.868) und wird vertreten durch Jürg Fürst, Verwaltungsratsmitglied. Die schweizerische Mehrwertsteuer-Nummer lautet CHE-394.966.868 MWST.</p>
        </div>
      </div>
    </section>
"""


def page_datenschutz() -> str:
    return """
    <section class="sec" id="datenschutz" data-section="datenschutz">
      <div class="container" style="max-width:820px;">
        <span class="kicker">Schweizer Datenschutzgesetz (DSG)</span>
        <h1>Datenschutzerklärung</h1>
        <div class="card">
          <p>Die Website der Balance Drive AG unterliegt schweizerischem Datenschutzrecht, insbesondere gemäss dem Bundesgesetz über den Datenschutz (DSG), sowie allenfalls anwendbarem ausländischem Datenschutzrecht wie der Datenschutz-Grundverordnung (DSGVO) der Europäischen Union.</p>
          <h3>1. Transportverschlüsselung & Server-Logdateien</h3>
          <p>Der Zugriff auf unsere Website erfolgt mittels Transportverschlüsselung (SSL / TLS). Für jeden Zugriff werden standardmässige Webserver-Logdateien (IP-Adresse, Datum und Uhrzeit, Browser-Anfrage, Referrer, Betriebssystem und übertragene Datenmenge) zur Sicherstellung der Betriebssicherheit erstellt.</p>
          <h3>2. Kontaktformular & Anfragen</h3>
          <p>Wenn Sie unser Kontaktformular nutzen oder uns per E-Mail kontaktieren, bearbeiten wir die von Ihnen erfassten Angaben ausschliesslich zur Beantwortung Ihrer Anfrage sowie zur Anbahnung oder Abwicklung von Aufträgen.</p>
          <h3>3. Rechte betroffener Personen</h3>
          <p>Sie haben das Recht auf Auskunft über Ihre bei uns bearbeiteten Personendaten, auf Berichtigung, Löschung, Einschränkung oder Widerspruch sowie das Beschwerderecht beim Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB).</p>
          <h3>4. Verantwortliche Stelle</h3>
          <p style="margin-bottom:0;">Balance Drive AG · Bodenmattstrasse 5 · CH-3185 Schmitten · E-Mail: info@balance-drive.ch · Telefon: +41 26 497 92 92</p>
        </div>
      </div>
    </section>
"""


def write_configs(pages: list[str]) -> None:
    company = {
        "company_name": "Balance Drive AG",
        "legal_name": "Balance Drive AG",
        "short_name": "Balance Drive",
        "name": "Balance Drive AG (1:1 Modern-Tweak)",
        "slug": "preview-balance-drive-modern",
        "public_slug": "balance-drive-modern",
        "claim": "SWISS MOTION",
        "street": "Bodenmattstrasse 5",
        "zip": "3185",
        "city": "Schmitten",
        "canton": "FR",
        "country": "Schweiz",
        "email": "info@balance-drive.ch",
        "phone": "+41 26 497 92 92",
        "website": "https://balance-drive.com/",
        "zefix_uid": "CHE-394.966.868",
        "industry": "Antriebstechnik & Getriebebau",
        "industry_id": "maschinenbau_antriebstechnik",
        "work_category_label": "Getriebe & Projekte",
        "studio_title": "FASTSITE STUDIO",
        "is_website_studio": True,
        "partner_id": "david",
        "design_mode": "modern-tweak-1to1",
        "enabled_sections": {
            "team_page": True,
            "career_page": True,
            "whatsapp_button": False,
            "emergency_pikett": False,
        },
    }
    config = {
        "company_name": "Balance Drive AG · 1:1 Modern-Tweak",
        "slug": "preview-balance-drive-modern",
        "public_slug": "balance-drive-modern",
        "cockpit_token": "balancedrive2026",
        "template": "modern-tweak-1to1-v1",
        "partner_id": "david",
        "pages": pages,
    }
    site = {
        "slug": "preview-balance-drive-modern",
        "public_slug": "balance-drive-modern",
        "token": "balancedrive2026",
        "name": "Balance Drive AG · 1:1 Modern-Tweak",
        "PagesCount": len(pages),
    }
    vibe = {
        "mode": "modern",
        "primary_accent": "#32701B",
        "brand_green": "#4E9D2F",
        "bg_light": "#FFFFFF",
        "bg_mint": "#EEF7EA",
        "font_heading": "Plus Jakarta Sans",
        "font_body": "Inter",
    }
    dna = {
        "schema_version": "1.0.0",
        "slug": "balance-drive-modern",
        "source_url": "https://balance-drive.com/",
        "design_mode": "evolution",
        "target_hero_polarity": "light",
        "sommelier_decisions": {
            "polarity_decision": {"target_hero_polarity": "light"}
        },
    }
    (SITE_DIR / "company.json").write_text(json.dumps(company, ensure_ascii=False, indent=2), encoding="utf-8")
    (SITE_DIR / "config.json").write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8")
    (SITE_DIR / "site.json").write_text(json.dumps(site, ensure_ascii=False, indent=2), encoding="utf-8")
    (SITE_DIR / "design-vibe.json").write_text(json.dumps(vibe, ensure_ascii=False, indent=2), encoding="utf-8")
    (SITE_DIR / "source_visual_dna.json").write_text(json.dumps(dna, ensure_ascii=False, indent=2), encoding="utf-8")
    (SITE_DIR / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")


def main() -> None:
    SITE_DIR.mkdir(parents=True, exist_ok=True)
    pages_spec = [
        ("index.html", "Balance Drive AG | Präzisionsgetriebe & Antriebe (1:1 Modern-Tweak)", "Balance Drive AG entwickelt und produziert hochwertige Präzisionsgetriebe und individuelle Antriebssysteme in Schmitten und Muntelier.", page_index(), ""),
        ("kundenspezifische-antriebe.html", "Kundenspezifische Antriebe | Balance Drive AG", "Entwicklung, Zahnradauslegung, Prototypenbau, Serienfertigung und Verzahnungsmesstechnik aus einer Hand.", page_kundenspezifisch(), ""),
        ("zykloidgetriebe.html", "Spielfreie Zykloidgetriebe | Balance Drive AG", "Nabtesco Zykloidgetriebe von 50 Nm bis 28'000 Nm mit minimalem Spiel und hoher Schockbelastbarkeit.", page_zykloid(), ""),
        ("wellgetriebe.html", "Spielfreie Wellgetriebe | Balance Drive AG", "Spielfreie Wellgetriebe und digitale Antriebslösungen für Robotik, Medizintechnik und Maschinenbau.", page_wellgetriebe(), ""),
        ("kronenrad-royal.html", "Kronenrad Royal® Winkelgetriebe | Balance Drive AG", "Winkelgetriebe mit Wirkungsgrad über 95 %, beliebigen Achswinkeln und einfacher Montage.", page_kronenrad(), ""),
        ("standardgetriebe.html", "Standardgetriebe & Elektromotoren | Balance Drive AG", "Schnecken-, Kegelrad-, Stirnrad- und Industriegetriebe bis 2 MW sowie über 60'000 Elektromotoren.", page_standard(), ""),
        ("ueber-uns.html", "Über uns & Team | Balance Drive AG", "Zahnräder sind unsere Passion: Das Engineering-Team, das Leitbild und offene Stellen der Balance Drive AG.", page_ueber_uns(), ""),
        ("downloads.html", "Downloads, Kataloge & News | Balance Drive AG", "Flyer, Fachartikel, Lieferbedingungen und aktuelle News der Balance Drive AG.", page_downloads(), ""),
    ]
    k_html, k_js = page_kontakt()
    pages_spec.extend([
        ("kontakt.html", "Kontakt & Standorte | Balance Drive AG", "Standorte in Schmitten und Muntelier sowie direkte Projektanfrage an die Balance Drive AG.", k_html, k_js),
        ("impressum.html", "Impressum | Balance Drive AG", "Impressum und Handelsregisterangaben der Balance Drive AG, Schmitten.", page_impressum(), ""),
        ("datenschutz.html", "Datenschutz | Balance Drive AG", "Datenschutzerklärung gemäss Schweizer DSG für die Balance Drive AG.", page_datenschutz(), ""),
    ])

    for fname, title, desc, body, ejs in pages_spec:
        rendered = wrap_page(fname, title, desc, body, ejs)
        assert "\u00df" not in rendered, f"Eszett found in {fname}"
        assert "\u2014" not in rendered, f"Em-dash found in {fname}"
        (SITE_DIR / fname).write_text(rendered, encoding="utf-8")
        print(f"BUILT {fname}")

    write_configs([p[0] for p in pages_spec])
    print("ALL CONFIGS WRITTEN ->", SITE_DIR)


if __name__ == "__main__":
    main()
