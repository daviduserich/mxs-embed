#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_lehmann2000_site.py – Schlanke FastSite Test-Website für LEHMANN 2000 AG
================================================================================
Erzeugt preview-lehmann2000/ (Startseite, Solarsysteme mit Solarrechner-Einbauzone,
Leistungen, Kontakt im preview_safe_mode, Impressum, Datenschutz) im hellen
Schweizer 12-Spalten-Raster mit lokalen Originalbildern & Self-Hosted Webfonts.
Canary: UI-LAYOUT-2026-V1 | LANG-CH-2026-V1 (100 % ss statt Eszett)
"""

from __future__ import annotations

import html
import json
import os
import urllib.request
from pathlib import Path

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = REPO_ROOT / "preview-lehmann2000"
IMG_DIR = OUT_DIR / "images"

ASSETS = {
    "logo-lehmann-dark.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/65fc10710d9b942a3c9bcd4d_logo-nav.webp",
    "logo-lehmann-white.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/65fc115d612a6f271c7a90e3_logo-nav-white.webp",
    "favicon.png": "https://cdn.prod.website-files.com/65a52ac50b5d8f8effdde2a7/65de0d07aa7609b30f93bb9c_Favicon.png",
    "hero-baustelle.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/661cd02cbdb721bda3a272dd_Lehmann_Hubschrauberbaustelle_web-1019.webp",
    "solar-hero.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/65fc0aebfb3628bd86847ddc_solar.webp",
    "heizung-boiler.jpeg": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/65fc0aebfb3628bd86847de4_boiler.jpeg",
    "thermische-netze.jpg": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/65fc0aebfb3628bd86847eda_Blog_ThermischeNetze-2-1345x630.jpg",
    "beratung-planung.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/661cd5a05307cd24eea2ba06_female-planning-environment-projects.webp",
    "speicher-energy.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d3a/65fc0aebfb3628bd86847ec2_business-concept-with-graphic-holography-copy.webp",
    "news-rothrist.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d59/6ae9d7e457c175be48397055_6ae9d616ea5b0b93ee7ee113_standort-rothrist.webp",
    "news-weichen.webp": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d59/666168062c53675622cf1702_6600829ae3b61b1d72f17608_2023-07-MM-Lehmann2000-Inhaber.webp",
    "projekt-planisy.jpg": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d59/65fc0aebfb3628bd8684800e_FmBn4RQXkAEQ-ij.jpg",
    "projekt-seminarstrasse.jpg": "https://cdn.prod.website-files.com/65fc0aebfb3628bd86847d59/66220fe73cc945b04f8d8363_WhatsApp%20Bild%202023-12-18%20um%2007.59.58_7bc91609.jpg",
}


def download_assets() -> dict[str, tuple[int, int]]:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    dims: dict[str, tuple[int, int]] = {}
    for fname, url in ASSETS.items():
        dest = IMG_DIR / fname
        if not dest.exists() or dest.stat().st_size == 0:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            data = urllib.request.urlopen(req, timeout=25).read()
            if not data:
                raise RuntimeError(f"Empty download for {fname} ({url})")
            dest.write_bytes(data)
        with Image.open(dest) as im:
            dims[fname] = (int(im.width), int(im.height))
    return dims


def img_tag(
    dims: dict[str, tuple[int, int]],
    fname: str,
    alt: str,
    cls: str = "",
    high_priority: bool = False,
) -> str:
    w, h = dims[fname]
    pri = 'fetchpriority="high"' if high_priority else 'loading="lazy"'
    cls_attr = f' class="{html.escape(cls)}"' if cls else ""
    return (
        f'<img src="images/{html.escape(fname)}" alt="{html.escape(alt)}" '
        f'width="{w}" height="{h}"{cls_attr} {pri} decoding="async">'
    )


ICONS = {
    "sun": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>',
    "flame": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>',
    "network": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"/><path d="M12 12V8"/></svg>',
    "compass": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/></svg>',
    "battery": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="10" x="2" y="7" rx="2"/><line x1="22" x2="22" y1="11" y2="13"/><path d="M10 10v4"/><path d="M7 12h6"/></svg>',
    "check": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>',
    "arrow": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>',
    "phone": '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    "mail": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>',
    "map": '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
    "calc": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></svg>',
    "briefcase": '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>',
}


SHARED_CSS = """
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
      scrollbar-color: #E30613 #F1F3F5;
    }
    :root {
      --bg-page: #FFFFFF;
      --bg-soft: #F6F7F8;
      --bg-tint: #FDF2F3;
      --bg-footer: #F3F4F6;
      --ink: #111318;
      --muted: #4A525D;
      --border: #E4E6EA;
      --accent: #E30613;
      --accent-dark: #B80510;
      --font-head: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
      --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
      --radius-sm: 4px;
      --radius-md: 8px;
      --max-w: 1120px;
    }
    body {
      margin: 0;
      background: var(--bg-page);
      color: var(--ink);
      font-family: var(--font-body);
      font-size: 1rem;
      line-height: 1.65;
      -webkit-font-smoothing: antialiased;
      display: flex;
      flex-direction: column;
      min-height: 100vh;
    }
    ::selection {
      background: #FDE2E4;
      color: #111318;
    }
    img { max-width: 100%; display: block; }
    a { color: inherit; }
    h1, h2, h3, h4 {
      font-family: var(--font-head);
      color: var(--ink);
      margin: 0;
      line-height: 1.18;
      letter-spacing: -0.02em;
      text-wrap: balance;
    }
    h1 { font-size: clamp(2.05rem, 3.8vw, 2.85rem); font-weight: 800; }
    h2 { font-size: clamp(1.55rem, 2.6vw, 2.1rem); font-weight: 800; }
    h3 { font-size: 1.16rem; font-weight: 700; }
    p { margin: 0; color: var(--muted); text-wrap: pretty; }
    .num { font-variant-numeric: tabular-nums; }

    .container {
      max-width: var(--max-w);
      margin: 0 auto;
      padding: 0 24px;
      width: 100%;
    }

    /* Pur linksbündiger Kicker ohne Vorstrich (#UI-01) */
    .kicker {
      display: block;
      text-align: left;
      font-family: var(--font-head);
      font-size: 0.78rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--accent-dark);
      margin-bottom: 10px;
      background: transparent;
      border: none;
      padding: 0;
    }

    /* Buttons (#UI-01: strikt 8px Radius) */
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 44px;
      padding: 10px 18px;
      border-radius: var(--radius-md);
      font-family: var(--font-head);
      font-size: 0.92rem;
      font-weight: 700;
      text-decoration: none;
      cursor: pointer;
      border: 1px solid transparent;
      white-space: nowrap;
      transition: background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease;
    }
    .btn-primary {
      background: var(--accent);
      color: #FFFFFF;
      border-color: var(--accent);
    }
    .btn-primary:hover {
      background: var(--accent-dark);
      border-color: var(--accent-dark);
    }
    .btn-secondary {
      background: #FFFFFF;
      color: var(--ink);
      border-color: #C9CFD6;
    }
    .btn-secondary:hover {
      border-color: var(--ink);
      background: var(--bg-soft);
    }
    .btn:disabled { opacity: 0.6; cursor: not-allowed; }

    /* Brand Top Strip & Single-Line Header (#UI-02 S-22) */
    .brand-strip {
      height: 3px;
      width: 100%;
      background: var(--accent);
    }
    .site-header {
      background: rgba(255, 255, 255, 0.98);
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 50;
    }
    .header-inner {
      max-width: var(--max-w);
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
      height: 34px;
      width: auto;
      max-width: 196px;
      object-fit: contain;
    }
    .mod-nav {
      display: flex;
      align-items: center;
      gap: 24px;
      flex-wrap: nowrap;
    }
    .mod-nav a.nav-link {
      font-size: 0.92rem;
      font-weight: 600;
      color: #242933;
      text-decoration: none;
      white-space: nowrap;
      padding: 6px 2px;
      border-bottom: 2px solid transparent;
      transition: color 0.15s ease, border-color 0.15s ease;
    }
    .mod-nav a.nav-link:hover,
    .mod-nav a.nav-link.is-active {
      color: var(--accent-dark);
      border-bottom-color: var(--accent);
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
    .header-phone:hover { color: var(--accent-dark); }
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
      padding: 8px 14px;
      border-radius: var(--radius-md);
      background: #FFFFFF;
      border: 1px solid var(--border);
      font-weight: 600;
      font-size: 0.92rem;
      text-decoration: none;
      color: var(--ink);
    }
    .mob-drawer a.is-active {
      border-color: var(--accent);
      color: var(--accent-dark);
    }

    /* Sections (#UI-24 12-Col Master Grid, 24px Gutter) */
    main { flex: 1; }
    .sec { padding: 56px 0; }
    .sec-soft {
      background: var(--bg-soft);
      border-top: 1px solid var(--border);
      border-bottom: 1px solid var(--border);
    }
    .sec-head { margin-bottom: 28px; width: 100%; }
    .sec-head p { max-width: 64ch; margin-top: 8px; }

    /* Split Hero with Bottom-Edge Baseline Lock (S-23) */
    .split-hero {
      display: grid;
      grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
      gap: 24px;
      align-items: stretch;
      padding: 36px 0 32px;
    }
    .split-hero-left {
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 22px;
      min-width: 0;
    }
    .hero-top {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .hero-lead {
      font-size: 1.05rem;
      color: var(--muted);
      max-width: 58ch;
    }
    .cta-row {
      display: flex;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .hero-stats {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 16px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
    }
    .hero-stat-val {
      font-family: var(--font-head);
      font-size: 1.38rem;
      font-weight: 800;
      color: var(--accent-dark);
      line-height: 1.15;
    }
    .hero-stat-lbl {
      font-size: 0.83rem;
      color: var(--muted);
      margin-top: 2px;
    }
    .split-hero-right {
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      height: 100%;
      min-width: 0;
    }
    .hero-media {
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
    }
    .hero-caption-box {
      display: flex;
      flex-direction: column;
      gap: 4px;
      padding-top: 10px;
      border-top: 1px solid var(--border);
    }
    .hero-caption-title {
      font-family: var(--font-head);
      font-size: 0.94rem;
      font-weight: 700;
      color: var(--ink);
    }
    .hero-caption-sub {
      font-size: 0.84rem;
      color: var(--muted);
    }

    /* Grids (24px Gutter) */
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
    .split-6-6 {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      align-items: center;
    }
    .kontakt-split {
      display: grid;
      grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
      gap: 24px;
      align-items: start;
    }
    #aktuelles .card h3 {
      min-height: 2.4em;
    }

    /* Open Editorial Hairline Blocks (#UI-24 Anti-Box-Monotony) */
    .editorial-item {
      border-top: 2px solid var(--accent);
      padding-top: 16px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      min-width: 0;
    }
    .editorial-head {
      display: flex;
      align-items: center;
      gap: 10px;
      color: var(--accent-dark);
    }
    .editorial-media {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
      margin-bottom: 6px;
    }

    /* Framed Cards (Consistent Anatomy S-31) */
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
    .tag-badge {
      display: inline-flex;
      align-items: center;
      align-self: flex-start;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      background: var(--bg-tint);
      color: var(--accent-dark);
      font-size: 0.76rem;
      font-weight: 700;
    }
    .card-cta {
      margin-top: auto;
      padding-top: 8px;
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      align-items: center;
    }
    .text-link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 0.90rem;
      font-weight: 700;
      color: var(--accent-dark);
      text-decoration: none;
    }
    .text-link:hover { text-decoration: underline; }

    /* Solarrechner Einbauzone */
    .embed-stage {
      background: #FFFFFF;
      border: 1px solid #D5DAE0;
      border-top: 3px solid var(--accent);
      border-radius: var(--radius-md);
      padding: 28px;
      display: flex;
      flex-direction: column;
      gap: 22px;
    }
    .embed-stage-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
      padding-bottom: 18px;
      border-bottom: 1px solid var(--border);
    }
    .embed-stage-header > div:first-child {
      flex: 1 1 520px;
      min-width: 0;
    }
    .embed-slot-box {
      background: var(--bg-soft);
      border: 1px dashed #B8C0CC;
      border-radius: var(--radius-md);
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }
    .embed-kpi {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .embed-kpi-val {
      font-family: var(--font-head);
      font-size: 1.3rem;
      font-weight: 800;
      color: var(--ink);
    }
    .embed-kpi-lbl {
      font-size: 0.82rem;
      color: var(--muted);
    }
    .embed-tech-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
      padding-top: 14px;
      border-top: 1px solid var(--border);
      font-size: 0.86rem;
      color: var(--muted);
    }

    /* Checklists */
    .check-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .check-list li {
      display: flex;
      align-items: flex-start;
      gap: 9px;
      color: var(--muted);
      font-size: 0.94rem;
    }
    .check-ico {
      color: var(--accent-dark);
      flex-shrink: 0;
      margin-top: 4px;
    }

    /* Spontaneous Application Bar */
    .callout-bar {
      margin-top: 24px;
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-left: 4px solid var(--accent);
      border-radius: var(--radius-md);
      padding: 20px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 18px;
      flex-wrap: wrap;
    }

    /* Contact Wizard (#UI-25 Single-Bar + #UI-23 :user-invalid) */
    .wizard-box {
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 24px;
    }
    .wizard-progress-wrap {
      margin-bottom: 18px;
    }
    .wizard-progress-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--muted);
      margin-bottom: 8px;
    }
    .wizard-progress-track {
      width: 100%;
      height: 6px;
      background: var(--bg-soft);
      border-radius: var(--radius-sm);
      overflow: hidden;
      border: 1px solid var(--border);
    }
    .wizard-progress-fill {
      height: 100%;
      background: var(--accent);
      width: 33%;
      transition: width 0.2s ease;
    }
    .wizard-pane { display: none; flex-direction: column; gap: 16px; }
    .wizard-pane.active { display: flex; }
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
      border: 1px solid #C8CFD8;
      background: #FFFFFF;
      color: var(--ink);
      font-weight: 600;
      font-size: 0.90rem;
      cursor: pointer;
      text-align: left;
    }
    .topic-choice-btn.is-selected {
      border-color: var(--accent);
      background: var(--bg-tint);
      color: var(--accent-dark);
    }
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
      border: 1px solid #C4CBD4;
      border-radius: var(--radius-md);
      font-family: var(--font-body);
      font-size: 16px;
      color: var(--ink);
      background: #FFFFFF;
    }
    .field-ctrl:user-invalid { border-color: #DC2626 !important; outline: none; }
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

    /* Footer */
    .site-footer {
      background: var(--bg-footer);
      border-top: 1px solid var(--border);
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
    .footer-links a:hover { color: var(--accent-dark); text-decoration: underline; }
    .footer-bottom {
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid #D7DBE2;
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
      .split-hero, .split-6-6 { grid-template-columns: 1fr; padding: 28px 0; }
      .kontakt-split { grid-template-columns: 1fr; }
      #aktuelles .card h3 { min-height: 0; }
      .grid-3, .grid-4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .footer-grid { grid-template-columns: 1fr; gap: 20px; }
    }
    @media (max-width: 768px) {
      .btn { white-space: normal; text-align: center; line-height: 1.3; height: auto; }
      .text-link, .footer-links a {
        display: inline-flex;
        align-items: center;
        min-height: 36px;
        min-width: 44px;
        padding: 4px 0;
      }
    }
    @media (max-width: 640px) {
      .container { padding: 0 16px; }
      .header-inner { padding: 10px 16px; }
      .sec { padding: 40px 0; }
      .grid-2, .grid-3, .grid-4, .field-grid-2, .topic-choices, .hero-stats { grid-template-columns: 1fr; }
      .embed-stage, .embed-slot-box { padding: 18px; }
    }
"""


def render_shell(
    dims: dict[str, tuple[int, int]],
    active_page: str,
    title: str,
    description: str,
    body_html: str,
    extra_script: str = "",
) -> str:
    nav_items = [
        ("index.html", "Startseite", "index"),
        ("solarsysteme.html", "Solarsysteme", "solarsysteme"),
        ("leistungen.html", "Leistungen", "leistungen"),
        ("kontakt.html", "Kontakt", "kontakt"),
    ]
    nav_links = "".join(
        f'<a href="{href}" class="nav-link{" is-active" if active_page == key else ""}">{label}</a>'
        for href, label, key in nav_items
    )
    mob_links = "".join(
        f'<a href="{href}" class="{"is-active" if active_page == key else ""}">{label}</a>'
        for href, label, key in nav_items
    )
    logo_html = img_tag(dims, "logo-lehmann-dark.webp", "LEHMANN 2000 AG", "brand-logo", high_priority=True)

    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(description)}">
  <meta name="acp-titel" content="{html.escape(title)}">
  <meta name="acp-firma" content="LEHMANN 2000 AG">
  <meta http-equiv="X-Content-Type-Options" content="nosniff">
  <meta http-equiv="X-XSS-Protection" content="1; mode=block">
  <meta name="referrer" content="no-referrer">
  <link rel="icon" type="image/png" href="images/favicon.png">
  <link rel="apple-touch-icon" href="images/favicon.png">
  <style>{SHARED_CSS}
  </style>
</head>
<body>
  <a class="wp-skip-link" href="#site-content">Direkt zum Inhalt</a>
  <div class="brand-strip" aria-hidden="true"></div>
  <header class="site-header">
    <div class="header-inner">
      <a href="index.html" class="brand-link" aria-label="LEHMANN 2000 AG Startseite">{logo_html}</a>
      <nav class="mod-nav" aria-label="Hauptnavigation">
        {nav_links}
      </nav>
      <div class="header-actions">
        <a href="tel:+41627453030" class="header-phone">{ICONS["phone"]} <span class="num">+41 62 745 30 30</span></a>
        <a href="solarsysteme.html#solarrechner" class="btn btn-primary">{ICONS["calc"]} Solarrechner</a>
      </div>
      <button type="button" class="mob-menu-btn" id="mobMenuToggle" aria-expanded="false" aria-controls="mobDrawer" aria-label="Menü öffnen">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
      </button>
    </div>
  </header>
  <nav class="mob-drawer" id="mobDrawer" aria-label="Mobile Navigation">
    {mob_links}
    <a href="solarsysteme.html#solarrechner">Solarrechner-Bühne</a>
    <a href="tel:+41627453030">{ICONS["phone"]} <span class="num">+41 62 745 30 30</span></a>
  </nav>

  <main id="site-content">
    {body_html}
  </main>

  <footer class="site-footer" data-section="footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <a href="index.html" class="brand-link" aria-label="LEHMANN 2000 AG">{logo_html}</a>
          <p data-slot="footer_desc" style="margin-top:12px; max-width:38ch;">Seit 1995 Ihr Partner für Wärmetechnik, erneuerbare Heizsysteme, Solarsysteme und thermische Netze in Zofingen und der ganzen Deutschschweiz.</p>
        </div>
        <div>
          <h3 style="margin-bottom:10px;">Standort &amp; Kontakt</h3>
          <div class="footer-links">
            <span><strong>LEHMANN 2000 AG</strong><br>Müllerweg 5, 4800 Zofingen</span>
            <a href="tel:+41627453030" class="num" style="margin-top:4px;">+41 62 745 30 30</a>
            <a href="mailto:info@lehmann2000.ch">info@lehmann2000.ch</a>
          </div>
        </div>
        <div>
          <h3 style="margin-bottom:10px;">Seiten &amp; Rechtliches</h3>
          <div class="footer-links">
            <a href="index.html">Startseite</a>
            <a href="solarsysteme.html#solarrechner">Solarsysteme &amp; Solarrechner</a>
            <a href="leistungen.html">Heizung, Fernwärme &amp; Speicher</a>
            <a href="kontakt.html">Kontakt &amp; Offertanfrage</a>
            <a href="impressum.html">Impressum</a>
            <a href="datenschutz.html">Datenschutz</a>
          </div>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 LEHMANN 2000 AG · Müllerweg 5, 4800 Zofingen · FastSite Test-Vorschau</span>
        <span>Wärmetechnik &amp; Solarsysteme aus der Region</span>
      </div>
    </div>
  </footer>

  <script>
    (function () {{
      var btn = document.getElementById('mobMenuToggle');
      var drawer = document.getElementById('mobDrawer');
      if (btn && drawer) {{
        btn.addEventListener('click', function () {{
          var open = drawer.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        }});
      }}
    }})();
  </script>
  {extra_script}
</body>
</html>
"""


def build_index(dims: dict[str, tuple[int, int]]) -> str:
    hero_img = img_tag(
        dims,
        "hero-baustelle.webp",
        "LEHMANN 2000 AG bei der Montage moderner Energietechnik",
        "hero-media",
        high_priority=True,
    )
    news_rothrist = img_tag(
        dims,
        "news-rothrist.webp",
        "Bündelung der Kompetenzen am Standort Rothrist",
        "card-media",
    )
    news_weichen = img_tag(
        dims,
        "news-weichen.webp",
        "LEHMANN 2000 AG stellt die Weichen für die Zukunft",
        "card-media",
    )
    proj_planisy = img_tag(
        dims,
        "projekt-planisy.jpg",
        "Digitale Ressourcen- und Projektplanung bei LEHMANN 2000 AG",
        "editorial-media",
    )
    proj_sem = img_tag(
        dims,
        "projekt-seminarstrasse.jpg",
        "Sekundärnetz Seminarstrasse Zürich",
        "editorial-media",
    )

    body = f"""
    <section class="sec" id="hero" data-section="hero" style="padding-top: 20px; padding-bottom: 32px;">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div class="hero-top">
              <span class="kicker" data-slot="hero_kicker">Seit 1995 · Zofingen &amp; Deutschschweiz</span>
              <h1 data-slot="hero_title">Wärmetechnik und Solarenergie für die Zukunft</h1>
              <p class="hero-lead" data-slot="hero_lead">Die LEHMANN 2000 AG denkt, plant und baut nachhaltige Heizsysteme, Photovoltaik-Anlagen und thermische Netze für private Liegenschaften, Gewerbe und Gemeinden.</p>
              <div class="cta-row">
                <a href="solarsysteme.html#solarrechner" class="btn btn-primary">{ICONS["calc"]} Solarrechner starten</a>
                <a href="leistungen.html" class="btn btn-secondary">Unsere Leistungen {ICONS["arrow"]}</a>
              </div>
            </div>
            <div class="hero-stats" aria-label="Kennzahlen LEHMANN 2000 AG">
              <div>
                <div class="hero-stat-val num">80</div>
                <div class="hero-stat-lbl">Mitarbeitende</div>
              </div>
              <div>
                <div class="hero-stat-val num">5&#x27;000+</div>
                <div class="hero-stat-lbl">Zufriedene Kunden</div>
              </div>
              <div>
                <div class="hero-stat-val num">1&#x27;500+</div>
                <div class="hero-stat-lbl">Angeschlossene Haushalte</div>
              </div>
            </div>
          </div>
          <div class="split-hero-right">
            {hero_img}
            <div class="hero-caption-box">
              <div class="hero-caption-title" data-slot="hero_card_title">«Mi Heiziger us minere Region» – 360°-Beratung ab Zofingen</div>
              <div class="hero-caption-sub" data-slot="hero_card_sub">Von der ersten Potenzial-Einschätzung über die Fördergelder bis zur laufenden Anlage.</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="solarrechner-teaser" data-section="solarrechner_teaser">
      <div class="container">
        <!-- SOLARRECHNER-EMBED-START -->
        <div id="wp-solarrechner-slot-home" class="embed-stage" data-solarrechner-slot="teaser" data-client="lehmann2000">
          <div class="embed-stage-header">
            <div>
              <span class="kicker" data-slot="solar_teaser_kicker">Solarrechner · Einbauzone Startseite</span>
              <h2 data-slot="solar_teaser_title">In zwei Minuten zum Solarpotenzial Ihres Gebäudes</h2>
              <p style="margin-top:8px; max-width:62ch;">Vorbereiteter Integrationsplatz für den interaktiven Schweizer Solarrechner: Dachfläche prüfen, Eigenverbrauch abschätzen und Schweizer Fördergelder direkt einordnen.</p>
            </div>
            <a href="solarsysteme.html#solarrechner" class="btn btn-primary">{ICONS["sun"]} Zur Solarrechner-Bühne</a>
          </div>
          <div class="grid-3">
            <div class="embed-kpi">
              <span class="tag-badge">Schritt 1</span>
              <div class="embed-kpi-val" style="margin-top:6px;">Dach &amp; Standort</div>
              <div class="embed-kpi-lbl">Ausrichtung, Neigung und nutzbare Dachfläche in Zofingen oder Ihrer Gemeinde erfassen.</div>
            </div>
            <div class="embed-kpi">
              <span class="tag-badge">Schritt 2</span>
              <div class="embed-kpi-val" style="margin-top:6px;">Ertrag &amp; Speicher</div>
              <div class="embed-kpi-lbl">Realistischer Jahresertrag in kWh sowie Kombination mit Stromspeicher und Wärmepumpe.</div>
            </div>
            <div class="embed-kpi">
              <span class="tag-badge">Schritt 3</span>
              <div class="embed-kpi-val" style="margin-top:6px;">Fördergelder &amp; Offerte</div>
              <div class="embed-kpi-lbl">Einmalvergütung einrechnen und unverbindliche Beratung bei LEHMANN 2000 AG anfragen.</div>
            </div>
          </div>
          <div class="embed-tech-bar">
            <span>Einbau-Anker: <code>#wp-solarrechner-slot-home</code> (Teaser) · Hauptbühne: <code>solarsysteme.html#wp-solarrechner-slot</code></span>
            <a href="solarsysteme.html#solarrechner" class="text-link">Direkt zur Einbau-Bühne {ICONS["arrow"]}</a>
          </div>
        </div>
        <!-- SOLARRECHNER-EMBED-END -->
      </div>
    </section>

    <section class="sec" id="leistungen" data-section="leistungen">
      <div class="container">
        <div class="sec-head">
          <span class="kicker" data-slot="services_kicker">Leistungen aus einer Hand</span>
          <h2 data-slot="services_title">Erneuerbare Wärme, Solarstrom und thermische Netze</h2>
          <p data-slot="services_lead">Wir verbinden jahrzehntelange Erfahrung in der Wärmetechnik mit modernen Photovoltaik- und Speicherlösungen für Wohn-, Gewerbe- und öffentliche Bauten.</p>
        </div>
        <div class="grid-2">
          <article class="editorial-item">
            <div class="editorial-head">{ICONS["flame"]} <h3>Heizungssysteme</h3></div>
            <p>Heizungssanierungen auf Basis erneuerbarer Energien – von Luft-, Wasser- und Erdsonden-Wärmepumpen bis zu modernen Holzpellet-Anlagen.</p>
            <div style="margin-top:6px;"><a href="leistungen.html#heizung" class="text-link">Mehr zu Heizsystemen {ICONS["arrow"]}</a></div>
          </article>
          <article class="editorial-item">
            <div class="editorial-head">{ICONS["sun"]} <h3>Solarsysteme &amp; Stromspeicher</h3></div>
            <p>Photovoltaik für Flach- und Schrägdächer, thermische Solaranlagen für Warmwasser sowie abgestimmte Speicher- und Ladestationen.</p>
            <div style="margin-top:6px;"><a href="solarsysteme.html" class="text-link">Solarsysteme &amp; Rechner {ICONS["arrow"]}</a></div>
          </article>
          <article class="editorial-item">
            <div class="editorial-head">{ICONS["network"]} <h3>Thermische Netze &amp; Fernwärme</h3></div>
            <p>Planung und Bau von Fernwärmenetzen in der ganzen Deutschschweiz – vom Hauptnetz bis zur Übergabestation und Heizzentrale.</p>
            <div style="margin-top:6px;"><a href="leistungen.html#fernwaerme" class="text-link">Mehr zu thermischen Netzen {ICONS["arrow"]}</a></div>
          </article>
          <article class="editorial-item">
            <div class="editorial-head">{ICONS["compass"]} <h3>360°-Beratung &amp; Fördergelder</h3></div>
            <p>Ganzheitliche Bestandsaufnahme, Abstimmung mit bestehenden Elektroanlagen, Begleitung bei Fördergeldern und langfristiger Service.</p>
            <div style="margin-top:6px;"><a href="leistungen.html#beratung" class="text-link">Unsere Beratung {ICONS["arrow"]}</a></div>
          </article>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="aktuelles" data-section="aktuelles">
      <div class="container">
        <div class="sec-head">
          <span class="kicker" data-slot="news_kicker">Aus aktuellem Anlass</span>
          <h2 data-slot="news_title">Neuigkeiten und Meilensteine bei LEHMANN 2000</h2>
          <p>Ausgewählte Einblicke in unsere Standortentwicklung und die langfristige Ausrichtung für unsere Kundschaft.</p>
        </div>
        <div class="grid-2">
          <article class="card">
            {news_rothrist}
            <span class="tag-badge">Standortentwicklung</span>
            <h3>Gemeinsam stärker am Standort Rothrist</h3>
            <p>Lehmann 2000, Fischer Rohrleitungsbau, Climartis, Climartis Services und Soleco bündeln ab 2027 schrittweise Werkstatt, Lager und Infrastruktur in Rothrist für noch kürzere Wege.</p>
            <div class="card-cta">
              <a href="kontakt.html?anliegen=360-Grad-Beratung#anfrage" class="text-link">Kontakt aufnehmen {ICONS["arrow"]}</a>
            </div>
          </article>
          <article class="card">
            {news_weichen}
            <span class="tag-badge">Unternehmen</span>
            <h3>LEHMANN 2000 AG stellt die Weichen für die Zukunft</h3>
            <p>Kontinuität in Zofingen und Ausbau der Kompetenzen rund um erneuerbare Heizsysteme, thermische Netze und moderne Energietechnik.</p>
            <div class="card-cta">
              <a href="leistungen.html" class="text-link">Unsere Kompetenzen {ICONS["arrow"]}</a>
            </div>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="projekte" data-section="projekte">
      <div class="container">
        <div class="sec-head">
          <span class="kicker" data-slot="projects_kicker">Einblicke in unsere Projekte</span>
          <h2 data-slot="projects_title">Praxis aus Planung und Ausführung</h2>
          <p>Zwei reale Beispiele dafür, wie wir digitale Projektsteuerung und anspruchsvolle Netzanschlüsse verbinden.</p>
        </div>
        <div class="grid-2">
          <article class="editorial-item">
            {proj_planisy}
            <span class="tag-badge">Digitalisierung</span>
            <h3>Digitale Ressourcen- und Projektplanung mit Planisy</h3>
            <p>Klare Einsatzplanung für unsere Fachmonteure und Projektleitung – damit Termine auf der Baustelle und bei Sanierungen verlässlich sitzen.</p>
          </article>
          <article class="editorial-item">
            {proj_sem}
            <span class="tag-badge">Thermische Netze</span>
            <h3>Sekundärnetz Seminarstrasse Zürich</h3>
            <p>Anschluss vom Hauptnetz bis zur Übergabestation in bestehender Liegenschaft inklusive sauberem Rückbau der alten Feuerung.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="karriere" data-section="karriere">
      <div class="container">
        <div class="sec-head">
          <span class="kicker" data-slot="career_kicker">Karriere bei LEHMANN 2000</span>
          <h2 data-slot="career_title">Offene Stellen in Zofingen und der Region</h2>
          <p>Vom Lernenden bis zur Projektleitung: Werden Sie Teil eines eingespielten Teams für nachhaltige Gebäudetechnik.</p>
        </div>
        <div class="grid-2">
          <article class="card">
            <span class="tag-badge">80–100 % · Zofingen</span>
            <h3>Projektleiter:in Fernwärme (LMZ)</h3>
            <p>Selbstständige Abwicklung von Fernwärme- und Energieprojekten vom Konzept bis zur Übergabe.</p>
            <ul class="check-list">
              <li><span class="check-ico">{ICONS["check"]}</span><span>Grundausbildung als Heizungsmonteur:in EFZ oder Sanitärinstallateur:in EFZ</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Erfahrung in der Projektleitung und Freude an direktem Kundenkontakt</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Gute Deutschkenntnisse sowie Führerausweis Kat. B</span></li>
            </ul>
            <div class="card-cta">
              <a href="kontakt.html?anliegen=Karriere#anfrage" class="btn btn-primary">Jetzt bewerben</a>
            </div>
          </article>
          <article class="card">
            <span class="tag-badge">80–100 % · Region Aargau</span>
            <h3>Heizungsinstallateur:in EFZ</h3>
            <p>Ausführung und Koordination anspruchsvoller Heizungsinstallationen bei Neubauten und Sanierungen.</p>
            <ul class="check-list">
              <li><span class="check-ico">{ICONS["check"]}</span><span>Abgeschlossene Lehre als Heizungsinstallateur:in mit eidg. Fähigkeitszeugnis (EFZ)</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Selbstständige, exakte Arbeitsweise auf der Baustelle</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Dienstleistungsorientiertes Auftreten im Team und bei Kundschaft</span></li>
            </ul>
            <div class="card-cta">
              <a href="kontakt.html?anliegen=Karriere#anfrage" class="btn btn-primary">Jetzt bewerben</a>
            </div>
          </article>
        </div>
        <div class="callout-bar">
          <div>
            <h3>Spontanbewerbung oder Lehrstelle</h3>
            <p style="margin-top:4px;">Sie möchten die Energiewende aktiv mitgestalten? Senden Sie uns eine kurze Nachricht – wir freuen uns auf das Gespräch.</p>
          </div>
          <a href="kontakt.html?anliegen=Karriere#anfrage" class="btn btn-secondary">{ICONS["briefcase"]} Spontan bewerben</a>
        </div>
      </div>
    </section>
    """
    return render_shell(
        dims,
        "index",
        "LEHMANN 2000 AG | Wärmetechnik, Solarsysteme & Thermische Netze",
        "Seit 1995 Ihr Partner für Heizsysteme, Solarsysteme, Stromspeicher und thermische Netze in Zofingen und der Deutschschweiz.",
        body,
    )


def build_solarsysteme(dims: dict[str, tuple[int, int]]) -> str:
    hero_img = img_tag(
        dims,
        "solar-hero.webp",
        "Photovoltaikanlage auf Schweizer Gebäudedach",
        "hero-media",
        high_priority=True,
    )
    body = f"""
    <section class="sec" id="solar-hero" data-section="solar_hero" style="padding-top: 20px; padding-bottom: 32px;">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div class="hero-top">
              <span class="kicker" data-slot="solar_hero_kicker">Solarsysteme · Photovoltaik &amp; Solarthermie</span>
              <h1 data-slot="solar_hero_title">Die Kraft der Sonne optimal für Ihr Gebäude nutzen</h1>
              <p class="hero-lead" data-slot="solar_hero_lead">Die Sonne liefert saubere Energie direkt vor Ort und lässt sich ideal mit einer Wärmepumpe sowie einem Stromspeicher kombinieren.</p>
              <div class="cta-row">
                <a href="#solarrechner" class="btn btn-primary">{ICONS["calc"]} Direkt zum Solarrechner</a>
                <a href="kontakt.html?anliegen=Solarsysteme#anfrage" class="btn btn-secondary">Beratung anfragen {ICONS["arrow"]}</a>
              </div>
            </div>
            <div class="hero-stats" aria-label="Solarkennzahlen Schweiz">
              <div>
                <div class="hero-stat-val num">3 %</div>
                <div class="hero-stat-lbl">heutiger Strombedarf via PV</div>
              </div>
              <div>
                <div class="hero-stat-val num">20 %</div>
                <div class="hero-stat-lbl">Ziel Energiestrategie 2050</div>
              </div>
              <div>
                <div class="hero-stat-val num">360°</div>
                <div class="hero-stat-lbl">Begleitung inkl. Fördergelder</div>
              </div>
            </div>
          </div>
          <div class="split-hero-right">
            {hero_img}
            <div class="hero-caption-box">
              <div class="hero-caption-title">Photovoltaik &amp; thermische Solaranlagen</div>
              <div class="hero-caption-sub">Massgeschneiderte Auslegung für Einfamilienhäuser, Mehrfamilienhäuser und Gewerbebauten.</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="solarrechner" data-section="solarrechner_stage">
      <div class="container">
        <!-- SOLARRECHNER-EMBED-START -->
        <div id="wp-solarrechner-slot" class="embed-stage" data-solarrechner-slot="main" data-client="lehmann2000" data-embed-ready="true">
          <div class="embed-stage-header">
            <div>
              <span class="kicker">Interaktive Test-Bühne · Solarrechner</span>
              <h2>Hier wird der Solarrechner eingebettet</h2>
              <p style="margin-top:8px; max-width:66ch;">Dieser Container (<code>#wp-solarrechner-slot</code>) stellt die volle Breite von 1120 px für das echte Solarrechner-Widget oder einen iFrame bereit. Alle Parameter und das Ergebnis werden direkt im Kontext von LEHMANN 2000 AG sichtbar.</p>
            </div>
            <span class="tag-badge">Einbau-Status: Bereit für Widget / Script</span>
          </div>

          <div class="embed-slot-box">
            <div class="grid-3">
              <div class="editorial-item">
                <div class="editorial-head">{ICONS["map"]} <h3>1. Adresse &amp; Dachfläche</h3></div>
                <p>Gebäudestandort, Dachform (Flachdach oder Schrägdach) und verfügbare Modulfläche erfassen.</p>
              </div>
              <div class="editorial-item">
                <div class="editorial-head">{ICONS["battery"]} <h3>2. Verbrauch &amp; Speicher</h3></div>
                <p>Haushaltsstrom, Wärmepumpe und Elektroauto für eine realistische Eigenverbrauchs-Quote berücksichtigen.</p>
              </div>
              <div class="editorial-item">
                <div class="editorial-head">{ICONS["check"]} <h3>3. Fördergelder &amp; Offerte</h3></div>
                <p>Schweizer Einmalvergütung (Pronovo) einrechnen und direkte Rückmeldung durch Zofingen anfordern.</p>
              </div>
            </div>

            <div class="grid-4" aria-label="Vorschau-Kennzahlen des Solarrechners">
              <div class="embed-kpi">
                <div class="embed-kpi-lbl">Beispiel-Anlagengrösse</div>
                <div class="embed-kpi-val num">12.4 kWp</div>
              </div>
              <div class="embed-kpi">
                <div class="embed-kpi-lbl">Erwarteter Jahresertrag</div>
                <div class="embed-kpi-val num">12&#x27;800 kWh</div>
              </div>
              <div class="embed-kpi">
                <div class="embed-kpi-lbl">Eigenverbrauch mit Speicher</div>
                <div class="embed-kpi-val num">bis 68 %</div>
              </div>
              <div class="embed-kpi">
                <div class="embed-kpi-lbl">Einmalvergütung (Richtwert)</div>
                <div class="embed-kpi-val num">CHF 4&#x27;200.—</div>
              </div>
            </div>

            <div class="embed-tech-bar">
              <span>Technischer Mount-Punkt: <code>&lt;div id=&quot;wp-solarrechner-slot&quot; data-client=&quot;lehmann2000&quot;&gt;</code></span>
              <a href="kontakt.html?anliegen=Solarsysteme#anfrage" class="btn btn-primary">Persönliche Solarberatung anfragen</a>
            </div>
          </div>
        </div>
        <!-- SOLARRECHNER-EMBED-END -->
      </div>
    </section>

    <section class="sec" id="solar-fakten" data-section="solar_fakten">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Technologie &amp; Anwendung</span>
          <h2>Photovoltaik und thermische Solaranlagen</h2>
          <p>Mit dem Ja zur Energiestrategie 2050 gewinnen Strom und Wärme von der Sonne in der Schweiz zentral an Bedeutung – nach der Wasserkraft als zweitwichtigste Energiequelle.</p>
        </div>
        <div class="grid-2">
          <article class="editorial-item">
            <div class="editorial-head">{ICONS["sun"]} <h3>Photovoltaik (Solarstrom)</h3></div>
            <p>Solarzellen wandeln Sonnenlicht direkt in elektrischen Strom um. Der erzeugte Strom wird im eigenen Gebäude genutzt, in Batterien zwischengespeichert oder ins öffentliche Netz eingespeist.</p>
          </article>
          <article class="editorial-item">
            <div class="editorial-head">{ICONS["flame"]} <h3>Thermische Solaranlagen (Warmwasser &amp; Heizung)</h3></div>
            <p>Für Warmwasser in einem Vier-Personen-Haushalt genügen 4–6 m² Kollektoren mit einem 400–500 l Wassererwärmer. Mit Heizungsunterstützung empfiehlt sich bei einem Einfamilienhaus rund 10–15 m² Kollektorfläche samt 1&#x27;500–2&#x27;000 l Solarspeicher.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="montage" data-section="solar_montage">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Montagekonstruktionen</span>
          <h2>Passende Befestigung für jedes Dach</h2>
          <p>Wir stimmen das Montagesystem exakt auf Dachform, Statik und gewünschte Tagesverteilung des Stromertrags ab.</p>
        </div>
        <div class="grid-3">
          <article class="card">
            <span class="tag-badge">Flachdach</span>
            <h3>Ost/West-Ausrichtung</h3>
            <p>Verteilt die Stromproduktion gleichmässiger über den ganzen Tag, reduziert Montagezeiten und kommt ohne Dachdurchdringung aus.</p>
          </article>
          <article class="card">
            <span class="tag-badge">Flachdach</span>
            <h3>Süd-Ausrichtung</h3>
            <p>Maximiert die Stromproduktion pro Modul über die Mittagsstunden bei ebenso durchdringungsfreier Montage auf dem Flachdach.</p>
          </article>
          <article class="card">
            <span class="tag-badge">Schrägdach</span>
            <h3>Ziegel-, Trapez- &amp; Eternitdächer</h3>
            <p>Das Montagesystem wird sicher auf der Dachunterkonstruktion verankert; Module werden in Profilschienen eingelegt oder geklemmt.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="sec" id="foerderung" data-section="solar_foerderung">
      <div class="container">
        <div class="sec-head">
          <span class="kicker">Finanzierung &amp; Förderung</span>
          <h2>Schweizer Fördergelder optimal ausschöpfen</h2>
          <p>Investitionen in Solarenergie werden in der Schweiz mehrfach unterstützt. Wir begleiten Sie durch alle Formulare bis zur Auszahlung.</p>
        </div>
        <div class="grid-3">
          <article class="editorial-item">
            <h3>Einmalvergütung (Pronovo)</h3>
            <p>Für Photovoltaikanlagen richtet der Bund eine einmalige Vergütung aus, die einen spürbaren Teil der Investitionskosten nach Inbetriebnahme deckt.</p>
          </article>
          <article class="editorial-item">
            <h3>Kantonale Förderprogramme</h3>
            <p>Je nach Kanton stehen ergänzende Fördergelder für Solaranlagen, Speicher oder den gleichzeitigen Ersatz fossiler Heizungen bereit.</p>
          </article>
          <article class="editorial-item">
            <h3>Steuerabzug &amp; 360°-Service</h3>
            <p>Energiesparende Investitionen an bestehenden Liegenschaften sind steuerlich abzugsfähig – wir liefern die komplette Projektdokumentation.</p>
          </article>
        </div>
      </div>
    </section>
    """
    return render_shell(
        dims,
        "solarsysteme",
        "Solarsysteme & Solarrechner | LEHMANN 2000 AG",
        "Photovoltaik, thermische Solaranlagen, Montagekonstruktionen und die vorbereitete Solarrechner-Einbauzone bei LEHMANN 2000 AG.",
        body,
    )


def build_leistungen(dims: dict[str, tuple[int, int]]) -> str:
    img_heizung = img_tag(dims, "heizung-boiler.jpeg", "Moderne Heizzentrale von LEHMANN 2000 AG", "card-media", high_priority=True)
    img_netz = img_tag(dims, "thermische-netze.jpg", "Bau eines thermischen Netzes", "card-media")
    img_speicher = img_tag(dims, "speicher-energy.webp", "Stromspeichersysteme und intelligentes Energiemanagement", "card-media")
    img_beratung = img_tag(dims, "beratung-planung.webp", "360°-Energieberatung und Planung", "card-media")

    body = f"""
    <section class="sec" id="leistungen-hero" data-section="leistungen_hero" style="padding-top: 20px; padding-bottom: 32px;">
      <div class="container">
        <div class="split-hero">
          <div class="split-hero-left">
            <div class="hero-top">
              <span class="kicker">Kompetenzen · Zofingen &amp; Deutschschweiz</span>
              <h1>Heizungssysteme, Fernwärme, Speicher und 360°-Beratung</h1>
              <p class="hero-lead">Von der einzelnen Heizungssanierung mit erneuerbaren Energien bis zum komplexen Wärmeverbund planen und realisieren wir nachhaltige Gesamtlösungen.</p>
              <div class="cta-row">
                <a href="solarsysteme.html#solarrechner" class="btn btn-primary">{ICONS["calc"]} Solarrechner öffnen</a>
                <a href="kontakt.html#anfrage" class="btn btn-secondary">Offerte anfragen {ICONS["arrow"]}</a>
              </div>
            </div>
            <div class="hero-stats">
              <div>
                <div class="hero-stat-val num">1995</div>
                <div class="hero-stat-lbl">Gründung in Zofingen</div>
              </div>
              <div>
                <div class="hero-stat-val">EFZ</div>
                <div class="hero-stat-lbl">Ausgebildete Fachmonteure</div>
              </div>
              <div>
                <div class="hero-stat-val">CH</div>
                <div class="hero-stat-lbl">Netze in der Deutschschweiz</div>
              </div>
            </div>
          </div>
          <div class="split-hero-right">
            {img_heizung}
            <div class="hero-caption-box">
              <div class="hero-caption-title">Sauber geplante Heizzentralen</div>
              <div class="hero-caption-sub">Wärmepumpen, Holzpellet-Systeme und Übergabestationen für private und institutionelle Bauten.</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="heizung" data-section="leistungen_heizung">
      <div class="container">
        <div class="split-6-6">
          <div>
            <span class="kicker">01 · Heizungssysteme</span>
            <h2>Heizungssanierungen mit erneuerbaren Energien</h2>
            <p style="margin-top:10px;">In Zofingen und Umgebung sind wir der bevorzugte Partner für private, öffentliche und institutionelle Liegenschaftsbesitzer. Wir ersetzen alte Öl- und Gasheizungen durch effiziente Wärmepumpen (Luft, Wasser, Erde) oder Holzpellet-Anlagen.</p>
            <ul class="check-list" style="margin-top:14px;">
              <li><span class="check-ico">{ICONS["check"]}</span><span>Luft-Wasser-, Sole-Wasser- (Erdsonde) und Wasser-Wärmepumpen</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Holzpellet-Heizsysteme für Ein- und Mehrfamilienhäuser</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Kombination mit Photovoltaik und Warmwasseraufbereitung</span></li>
            </ul>
          </div>
          <div class="card">
            {img_heizung}
            <span class="tag-badge">Neubau &amp; Sanierung</span>
            <h3>Durchdachte Heizzentralen</h3>
            <p>Saubere Hydraulik, hohe Jahresarbeitszahl und ruhige Montage durch unsere eigenen Fachkräfte.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="fernwaerme" data-section="leistungen_fernwaerme">
      <div class="container">
        <div class="split-6-6">
          <div class="card">
            {img_netz}
            <span class="tag-badge">Deutschschweiz</span>
            <h3>Vom Hauptnetz bis zur Übergabestation</h3>
            <p>Kompletter Wechsel von Öl oder Gas auf ein modernes Fernwärmesystem inklusive Rückbau der alten Anlage.</p>
          </div>
          <div>
            <span class="kicker">02 · Thermische Netze</span>
            <h2>Führend im Bau von thermischen Netzen</h2>
            <p style="margin-top:10px;">Wir bauen in der gesamten Deutschschweiz thermische Netze und realisieren je nach Gegebenheit den kompletten Hausanschluss bis und mit Übergabestation.</p>
            <ul class="check-list" style="margin-top:14px;">
              <li><span class="check-ico">{ICONS["check"]}</span><span>Planung und Bau von Haupt- und Sekundärnetzen</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Nahtloser Umbau bestehender Heizzentralen</span></li>
              <li><span class="check-ico">{ICONS["check"]}</span><span>Hohe Versorgungssicherheit ohne lokalen Brennstofftank</span></li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="sec sec-soft" id="speicher" data-section="leistungen_speicher">
      <div class="container">
        <div class="split-6-6">
          <div>
            <span class="kicker">03 · Stromspeicher &amp; E-Mobilität</span>
            <h2>Eigenverbrauch steigern mit Speicher und Ladestation</h2>
            <p style="margin-top:10px;">Wer Solarstrom selbst produziert, nutzt ihn am besten auch abends und für die eigene Mobilität. Wir stimmen Batteriespeicher und Wallboxen exakt auf Ihr Lastprofil ab.</p>
            <div style="margin-top:16px;"><a href="solarsysteme.html#solarrechner" class="btn btn-primary">{ICONS["calc"]} Potenzial im Solarrechner prüfen</a></div>
          </div>
          <div class="card">
            {img_speicher}
            <span class="tag-badge">Energiemanagement</span>
            <h3>Intelligente Kopplung von PV, Speicher und Wärmepumpe</h3>
            <p>Mehr Unabhängigkeit vom öffentlichen Stromnetz durch aufeinander abgestimmte Komponenten.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="sec" id="beratung" data-section="leistungen_beratung">
      <div class="container">
        <div class="split-6-6">
          <div class="card">
            {img_beratung}
            <span class="tag-badge">360°-Beratung</span>
            <h3>Von der Analyse bis zum Service</h3>
            <p>Wir bleiben an Ihrer Seite, bis alle Fördergelder ausbezahlt sind und Ihre neue Anlage zuverlässig läuft.</p>
          </div>
          <div>
            <span class="kicker">04 · 360°-Beratung</span>
            <h2>Ganzheitliche Begleitung ohne Behördenstress</h2>
            <p style="margin-top:10px;">Unter Berücksichtigung Ihres aktuellen Heizsystems und der elektrischen Anlagen entwerfen wir ein massgeschneidertes Wärme- und Energiesystem. Wir übernehmen die Fördergesuche und stehen auch nach der Inbetriebnahme mit unserem Serviceteam bereit.</p>
            <div style="margin-top:16px;"><a href="kontakt.html?anliegen=360-Grad-Beratung#anfrage" class="btn btn-secondary">Beratungsgespräch vereinbaren {ICONS["arrow"]}</a></div>
          </div>
        </div>
      </div>
    </section>
    """
    return render_shell(
        dims,
        "leistungen",
        "Leistungen | Heizung, Fernwärme, Speicher & 360°-Beratung · LEHMANN 2000 AG",
        "Heizungssanierungen, thermische Netze, Stromspeichersysteme und 360°-Beratung durch die LEHMANN 2000 AG in Zofingen.",
        body,
    )


def build_kontakt(dims: dict[str, tuple[int, int]]) -> str:
    extra_script = """
  <script>
    window.wpLeadState = { reqSeq: 0, isSubmitting: false, abortCtrl: null };
    function wpSetTopic(btn) {
      var topic = btn.getAttribute('data-topic') || 'Solarsysteme & Solarrechner';
      document.getElementById('contactTopic').value = topic;
      document.querySelectorAll('.topic-choice-btn').forEach(function (b) {
        b.classList.toggle('is-selected', b === btn);
      });
    }
    function wpGoStep(step) {
      for (var i = 1; i <= 3; i++) {
        var pane = document.getElementById('wpStep' + i);
        if (pane) pane.classList.toggle('active', i === step);
      }
      var fill = document.getElementById('wpProgressFill');
      var label = document.getElementById('wpProgressLabel');
      var topic = document.getElementById('contactTopic').value || 'Anliegen';
      if (step === 1) {
        if (fill) fill.style.width = '33%';
        if (label) label.textContent = 'Schritt 1 von 3 · Anliegen wählen';
      } else if (step === 2) {
        if (fill) fill.style.width = '68%';
        if (label) label.textContent = 'Noch 2 kurze Schritte · ' + topic;
      } else {
        if (fill) fill.style.width = '100%';
        if (label) label.textContent = 'Letzter Schritt · Ihre Kontaktdaten';
      }
    }
    function wpResetLeadForm() {
      var form = document.getElementById('lehmannContactForm');
      if (form) form.reset();
      var okBox = document.getElementById('wpLeadOk');
      var errBox = document.getElementById('wpLeadErr');
      if (okBox) { okBox.className = 'form-feedback'; okBox.textContent = ''; }
      if (errBox) { errBox.className = 'form-feedback'; errBox.textContent = ''; }
      var firstBtn = document.querySelector('.topic-choice-btn');
      if (firstBtn) wpSetTopic(firstBtn);
      wpGoStep(1);
    }
    function wpSubmitLehmannLead(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (window.wpLeadState.isSubmitting) return false;
      var okBox = document.getElementById('wpLeadOk');
      var errBox = document.getElementById('wpLeadErr');
      if (okBox) { okBox.className = 'form-feedback'; okBox.textContent = ''; }
      if (errBox) { errBox.className = 'form-feedback'; errBox.textContent = ''; }

      var hp = document.getElementById('wpHoneypot');
      if (hp && hp.value && hp.value.trim() !== '') {
        if (okBox) {
          okBox.textContent = 'Vielen Dank. Ihre Anfrage wurde entgegengenommen.';
          okBox.className = 'form-feedback ok';
        }
        return false;
      }

      var name = (document.getElementById('contactName').value || '').trim();
      var email = (document.getElementById('contactEmail').value || '').trim();
      var phone = (document.getElementById('contactPhone').value || '').trim();
      var loc = (document.getElementById('contactLocation').value || '').trim();
      var building = (document.getElementById('contactBuilding').value || '').trim();
      var topic = (document.getElementById('contactTopic').value || 'Solarsysteme & Solarrechner').trim();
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
          client_slug: 'lehmann2000',
          preview_safe_mode: true,
          name: name,
          email: email,
          phone: phone,
          street: building,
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
          okBox.textContent = '1. Gesendet · 2. Persönliche Rückmeldung folgt (im geschützten Test-Modus ohne E-Mail-Versand an den Kunden).';
          okBox.className = 'form-feedback ok';
        }
      })
      .catch(function (err) {
        if (err && err.name === 'AbortError') return;
        if (mySeq !== window.wpLeadState.reqSeq) return;
        if (errBox) {
          errBox.textContent = 'Anfrage konnte nicht gesendet werden (' + ((err && err.message) || 'Fehler') + '). Telefonisch erreichen Sie uns unter +41 62 745 30 30.';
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
      var params = new URLSearchParams(window.location.search || '');
      var req = (params.get('anliegen') || '').toLowerCase();
      var buttons = document.querySelectorAll('.topic-choice-btn');
      var matched = null;
      buttons.forEach(function (b) {
        var t = (b.getAttribute('data-topic') || '').toLowerCase();
        if (req && t.indexOf(req) !== -1) matched = b;
      });
      wpSetTopic(matched || buttons[0]);
    })();
  </script>
"""
    body = f"""
    <section class="sec" id="kontakt-hero" data-section="kontakt_hero" style="padding-top: 24px; padding-bottom: 24px;">
      <div class="container">
        <span class="kicker">Kontakt · Standort Zofingen</span>
        <h1>Wir freuen uns auf Ihre Anfrage</h1>
        <p style="margin-top:10px; max-width:64ch;">Ob Solaranlage, Heizungssanierung, Fernwärme-Anschluss oder Bewerbung – wählen Sie Ihr Anliegen in drei kurzen Schritten.</p>
      </div>
    </section>

    <section class="sec sec-soft" id="anfrage" data-section="kontakt_form">
      <div class="container">
        <div class="kontakt-split">
          <div class="card">
            <span class="kicker">Direktkontakt</span>
            <h3>LEHMANN 2000 AG</h3>
            <p>Müllerweg 5<br>4800 Zofingen<br>Schweiz</p>
            <div style="display:flex; flex-direction:column; gap:10px; margin-top:8px;">
              <a href="tel:+41627453030" class="text-link num">{ICONS["phone"]} +41 62 745 30 30</a>
              <a href="mailto:info@lehmann2000.ch" class="text-link">{ICONS["mail"]} info@lehmann2000.ch</a>
            </div>
            <div style="margin-top:12px; padding-top:14px; border-top:1px solid var(--border);">
              <span class="tag-badge">Geschützter Test-Modus</span>
              <p style="font-size:0.86rem; margin-top:8px;">Diese Test-Vorschau läuft im sicheren Vorschaumodus: Formulareinträge lösen keine ungewollten Live-Mails an LEHMANN 2000 AG aus.</p>
            </div>
          </div>

          <div class="wizard-box">
            <div class="wizard-progress-wrap">
              <div class="wizard-progress-meta">
                <span id="wpProgressLabel">Schritt 1 von 3 · Anliegen wählen</span>
                <span>Dauer: ca. 30 Sek.</span>
              </div>
              <div class="wizard-progress-track">
                <div class="wizard-progress-fill" id="wpProgressFill"></div>
              </div>
            </div>

            <form id="lehmannContactForm" onsubmit="return wpSubmitLehmannLead(event);" toolname="lehmann2000_inquiry" tooldescription="Unverbindliche Solar-, Heizungs- oder Karriere-Anfrage an LEHMANN 2000 AG erfassen">
              <input type="hidden" id="contactTopic" name="topic" value="Solarsysteme &amp; Solarrechner">

              <div class="wizard-pane active" id="wpStep1">
                <p style="font-weight:600; color:var(--ink);">Wobei dürfen wir Sie unterstützen?</p>
                <div class="topic-choices">
                  <button type="button" class="topic-choice-btn" data-topic="Solarsysteme &amp; Solarrechner" onclick="wpSetTopic(this); wpGoStep(2);">{ICONS["sun"]}<span>Solarsysteme &amp; Solarrechner</span></button>
                  <button type="button" class="topic-choice-btn" data-topic="Heizungssanierung" onclick="wpSetTopic(this); wpGoStep(2);">{ICONS["flame"]}<span>Heizungssanierung</span></button>
                  <button type="button" class="topic-choice-btn" data-topic="Thermische Netze / Fernwärme" onclick="wpSetTopic(this); wpGoStep(2);">{ICONS["network"]}<span>Thermische Netze / Fernwärme</span></button>
                  <button type="button" class="topic-choice-btn" data-topic="Stromspeicher &amp; E-Mobilität" onclick="wpSetTopic(this); wpGoStep(2);">{ICONS["battery"]}<span>Stromspeicher &amp; E-Mobilität</span></button>
                  <button type="button" class="topic-choice-btn" data-topic="360-Grad-Beratung" onclick="wpSetTopic(this); wpGoStep(2);">{ICONS["compass"]}<span>360°-Beratung &amp; Fördergelder</span></button>
                  <button type="button" class="topic-choice-btn" data-topic="Karriere &amp; Bewerbung" onclick="wpSetTopic(this); wpGoStep(2);">{ICONS["briefcase"]}<span>Karriere &amp; Bewerbung</span></button>
                </div>
                <div class="cta-row" style="justify-content:flex-end;">
                  <button type="button" class="btn btn-primary" onclick="wpGoStep(2)">Weiter zu den Objektdaten {ICONS["arrow"]}</button>
                </div>
              </div>

              <div class="wizard-pane" id="wpStep2">
                <div class="field-grid-2">
                  <div>
                    <label class="field-label" for="contactLocation">PLZ / Ort des Gebäudes</label>
                    <input class="field-ctrl" id="contactLocation" name="location" type="text" autocomplete="postal-code" placeholder="z. B. 4800 Zofingen">
                  </div>
                  <div>
                    <label class="field-label" for="contactBuilding">Gebäudeart / Projekt</label>
                    <input class="field-ctrl" id="contactBuilding" name="building" type="text" placeholder="z. B. Einfamilienhaus, Neubau">
                  </div>
                </div>
                <div>
                  <label class="field-label" for="contactMessage">Kurze Beschreibung (optional)</label>
                  <textarea class="field-ctrl" id="contactMessage" name="message" rows="3" placeholder="Aktuelle Heizung, Dachfläche oder gewünschter Zeitrahmen"></textarea>
                </div>
                <div class="cta-row" style="justify-content:space-between;">
                  <button type="button" class="btn btn-secondary" onclick="wpGoStep(1)">Zurück</button>
                  <button type="button" class="btn btn-primary" onclick="wpGoStep(3)">Weiter zu den Kontaktdaten {ICONS["arrow"]}</button>
                </div>
              </div>

              <div class="wizard-pane" id="wpStep3">
                <div class="field-grid-2">
                  <div>
                    <label class="field-label" for="contactName">Vorname &amp; Nachname *</label>
                    <input class="field-ctrl" id="contactName" name="name" type="text" required autocomplete="name" placeholder="Ihr Name">
                  </div>
                  <div>
                    <label class="field-label" for="contactEmail">E-Mail-Adresse *</label>
                    <input class="field-ctrl" id="contactEmail" name="email" type="email" required autocomplete="email" placeholder="name@beispiel.ch">
                  </div>
                </div>
                <div>
                  <label class="field-label" for="contactPhone">Telefonnummer (optional)</label>
                  <input class="field-ctrl" id="contactPhone" name="phone" type="tel" autocomplete="tel" placeholder="+41 62 ...">
                </div>
                <label style="display:flex; align-items:flex-start; gap:10px; font-size:0.86rem; color:var(--muted); cursor:pointer;">
                  <input type="checkbox" id="contactConsent" required style="margin-top:3px; width:18px; height:18px; accent-color:#E30613;">
                  <span>Ich bin damit einverstanden, dass meine Angaben zur Bearbeitung der Test-Anfrage verarbeitet werden (<a href="datenschutz.html" style="color:var(--accent-dark); font-weight:600;">Datenschutz</a>).</span>
                </label>
                <div id="wpLeadOk" class="form-feedback" role="status"></div>
                <div id="wpLeadErr" class="form-feedback" role="alert"></div>
                <div class="cta-row" style="justify-content:space-between;">
                  <button type="button" class="btn btn-secondary" onclick="wpGoStep(2)">Zurück</button>
                  <div style="display:flex; gap:10px; flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary" onclick="wpResetLeadForm()">Neu starten</button>
                    <button type="submit" id="wpSubmitBtn" class="btn btn-primary">Anfrage absenden</button>
                  </div>
                </div>
              </div>
            </form>
            <input type="text" id="wpHoneypot" name="website_url" form="wpTrapDetached" tabindex="-1" autocomplete="off" aria-hidden="true" hidden style="display:none;">
          </div>
        </div>
      </div>
    </section>
    """
    return render_shell(
        dims,
        "kontakt",
        "Kontakt & Anfrage | LEHMANN 2000 AG Zofingen",
        "Kontaktieren Sie die LEHMANN 2000 AG am Müllerweg 5 in 4800 Zofingen oder senden Sie eine Anfrage im geschützten Test-Modus.",
        body,
        extra_script=extra_script,
    )


def build_impressum(dims: dict[str, tuple[int, int]]) -> str:
    body = """
    <section class="sec">
      <div class="container" style="max-width:800px;">
        <span class="kicker">Rechtliche Angaben</span>
        <h1>Impressum</h1>
        <div class="card" style="margin-top:24px;">
          <h3>Unternehmensangaben</h3>
          <p><strong>LEHMANN 2000 AG</strong><br>Müllerweg 5<br>4800 Zofingen<br>Schweiz</p>
          <div style="display:flex; flex-direction:column; gap:8px;"><a href="tel:+41627453030" class="text-link num">Telefon: +41 62 745 30 30</a><a href="mailto:info@lehmann2000.ch" class="text-link">E-Mail: info@lehmann2000.ch</a></div>
          <p style="font-size:0.88rem; margin-top:8px;">Hinweis: Diese Website dient als FastSite-Testvorschau zum Testen der Solarrechner-Einbindung auf Basis öffentlicher Unternehmensinformationen der LEHMANN 2000 AG.</p>
        </div>
      </div>
    </section>
    """
    return render_shell(
        dims,
        "impressum",
        "Impressum | LEHMANN 2000 AG",
        "Impressum der LEHMANN 2000 AG, Müllerweg 5, 4800 Zofingen.",
        body,
    )


def build_datenschutz(dims: dict[str, tuple[int, int]]) -> str:
    body = """
    <section class="sec">
      <div class="container" style="max-width:800px;">
        <span class="kicker">Datenschutz (revDSG Schweiz)</span>
        <h1>Datenschutzerklärung</h1>
        <div class="card" style="margin-top:24px;">
          <h3>1. Grundsatz</h3>
          <p>Diese Test-Vorschau verarbeitet Personendaten ausschliesslich gemäss dem Schweizer Datenschutzgesetz (revDSG). Es werden keine Tracking-Cookies und keine externen Schriftarten-Server (wie Google Fonts) zur Laufzeit geladen.</p>
          <h3 style="margin-top:10px;">2. Kontaktformular im Vorschaumodus</h3>
          <p>Eingaben im Anfrageformular auf der Kontaktseite laufen im geschützten Test-Modus und lösen keinen produktiven Mailversand an die LEHMANN 2000 AG aus.</p>
          <h3 style="margin-top:10px;">3. Kontaktstelle</h3>
          <p>LEHMANN 2000 AG, Müllerweg 5, 4800 Zofingen, E-Mail: info@lehmann2000.ch, Telefon: +41 62 745 30 30.</p>
        </div>
      </div>
    </section>
    """
    return render_shell(
        dims,
        "datenschutz",
        "Datenschutz | LEHMANN 2000 AG",
        "Datenschutzerklärung gemäss Schweizer revDSG für die Test-Website der LEHMANN 2000 AG.",
        body,
    )


def write_metadata() -> None:
    (OUT_DIR / "company.json").write_text(
        json.dumps(
            {
                "company_name": "LEHMANN 2000 AG",
                "legal_name": "LEHMANN 2000 AG",
                "short_name": "LEHMANN 2000",
                "name": "LEHMANN 2000 AG · Solarrechner-Test",
                "slug": "preview-lehmann2000",
                "public_slug": "lehmann2000",
                "claim": "Seit 1995 Ihr Partner für Wärmetechnik",
                "street": "Müllerweg 5",
                "zip": "4800",
                "city": "Zofingen",
                "canton": "AG",
                "country": "Schweiz",
                "email": "info@lehmann2000.ch",
                "phone": "+41 62 745 30 30",
                "website": "https://lehmann2000.ch/",
                "industry": "Heizung, Solarsysteme & Thermische Netze",
                "industry_id": "sanitaer_heizung_haustechnik",
                "work_category_label": "Projekte & Energie",
                "studio_title": "FASTSITE STUDIO",
                "is_website_studio": True,
                "partner_id": "je-mi",
                "design_mode": "modern-tweak-1to1",
                "enabled_sections": {
                    "team_page": False,
                    "career_page": True,
                    "whatsapp_button": False,
                    "emergency_pikett": False,
                },
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (OUT_DIR / "config.json").write_text(
        json.dumps(
            {
                "company_name": "LEHMANN 2000 AG · Solarrechner-Test",
                "slug": "preview-lehmann2000",
                "public_slug": "lehmann2000",
                "cockpit_token": "lehmann2000test2026",
                "template": "modern-tweak-1to1-v1",
                "partner_id": "je-mi",
                "pages": [
                    "index.html",
                    "solarsysteme.html",
                    "leistungen.html",
                    "kontakt.html",
                    "impressum.html",
                    "datenschutz.html",
                ],
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (OUT_DIR / "design-vibe.json").write_text(
        json.dumps(
            {
                "mode": "modern",
                "primary_accent": "#E30613",
                "accent_dark": "#B80510",
                "bg_light": "#FFFFFF",
                "bg_soft": "#F6F7F8",
                "font_heading": "Plus Jakarta Sans",
                "font_body": "Inter",
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (OUT_DIR / "site.json").write_text(
        json.dumps(
            {
                "slug": "preview-lehmann2000",
                "public_slug": "lehmann2000",
                "token": "lehmann2000test2026",
                "name": "LEHMANN 2000 AG · Solarrechner-Test",
                "PagesCount": 6,
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    fonts_dir = OUT_DIR / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    (fonts_dir / "lehmann-fonts.css").write_text(
        """@font-face {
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
""",
        encoding="utf-8",
    )
    (OUT_DIR / "source_visual_dna.json").write_text(
        json.dumps(
            {
                "schema_version": "1.0.0",
                "slug": "lehmann2000",
                "source_url": "https://lehmann2000.ch/",
                "design_mode": "evolution",
                "target_hero_polarity": "light",
                "sommelier_decisions": {
                    "polarity_decision": {"target_hero_polarity": "light"}
                },
            },
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    dims = download_assets()
    write_metadata()

    pages = {
        "index.html": build_index(dims),
        "solarsysteme.html": build_solarsysteme(dims),
        "leistungen.html": build_leistungen(dims),
        "kontakt.html": build_kontakt(dims),
        "impressum.html": build_impressum(dims),
        "datenschutz.html": build_datenschutz(dims),
    }
    for fname, content in pages.items():
        (OUT_DIR / fname).write_text(content, encoding="utf-8")
    print(f"BUILT {len(pages)} pages and {len(dims)} images in {OUT_DIR}")


if __name__ == "__main__":
    main()
