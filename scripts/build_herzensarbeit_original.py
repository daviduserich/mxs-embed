#!/usr/bin/env python3
"""
FastSite 1:1 Original Builder for Herzensarbeit · Anne-Katrin Koch
Target: ~/workspaces/mxs-embed/preview-herzensarbeit-original/
Faithful 1:1 structure & visual DNA of https://herzensarbeit.ch/
"""
import json
import os
import shutil
from pathlib import Path

ROOT = Path("/home/brainuser/workspaces/mxs-embed")
SRC_IMAGES = ROOT / "preview-herzensarbeit" / "images"
OUT_DIR = ROOT / "preview-herzensarbeit-original"
OUT_IMAGES = OUT_DIR / "images"

SITE_NAME = "Herzensarbeit · Anne-Katrin Koch"
TAGLINE = "Mit offenem Herzen lieben und leben"
PHONE_DISPLAY = "+41 79 103 63 31"
PHONE_HREF = "tel:+41791036331"
EMAIL = "a.koch@herzensarbeit.ch"
ADDRESS = "Usserdorf 24, 4624 Härkingen (SO)"
WORKSHOP_ADDRESS = "Gemeinschaftspraxis Oensingen, Dünnernstrasse 2, 4702 Oensingen (SO)"

SVG_PHONE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
SVG_MAIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
SVG_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
SVG_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
SVG_CHEVRON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
SVG_PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'

CSS = """
@font-face {
  font-family: 'Plus Jakarta Sans';
  font-style: normal;
  font-weight: 400 800;
  font-display: swap;
  src: url('/webpilot/fonts/plus-jakarta-sans-v5.3.1-latin-wght.woff2') format('woff2');
}
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url('/webpilot/fonts/inter-v5.3.1-latin-wght.woff2') format('woff2');
}

:root {
  --bg: #FFFFFF;
  --surface: #FAF8F6;
  --surface-alt: #F3EEEB;
  --ink: #1E1B18;
  --ink-muted: #5C534E;
  --brand: #9A1536;
  --brand-dark: #7C102B;
  --brand-soft: #F9EFF2;
  --sand: #B08060;
  --border: #E8E0DB;
  --radius-sm: 4px;
  --radius-md: 8px;
  --font-head: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  --font-body: 'Inter', system-ui, -apple-system, sans-serif;
  --max-w: 1120px;
}

@view-transition { navigation: auto; }

*, *::before, *::after { box-sizing: border-box; }
html {
  overflow-x: clip;
  scroll-behavior: smooth;
  color: var(--ink);
  background: var(--bg);
  font-family: var(--font-body);
  font-size: 16px;
  line-height: 1.65;
  scrollbar-color: var(--sand) var(--surface);
}
body { margin: 0; background: var(--bg); color: var(--ink); overflow-x: clip; }
::selection { background: var(--brand); color: #FFFFFF; }
:focus-visible { outline: 2px solid var(--brand); outline-offset: 2px; }
img { max-width: 100%; height: auto; display: block; }
a { color: var(--brand); text-underline-offset: 3px; }
a:hover { color: var(--brand-dark); }

.container { max-width: var(--max-w); margin: 0 auto; padding: 0 24px; width: 100%; }

/* Top Utility Bar */
.top-utility {
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  font-size: 13px;
  color: var(--ink-muted);
}
.top-utility-inner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 8px 0;
  flex-wrap: wrap;
}
.top-utility-links { display: flex; align-items: center; gap: 20px; flex-wrap: wrap; }
.top-utility a {
  color: var(--ink-muted);
  text-decoration: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-weight: 500;
}
.top-utility a:hover { color: var(--brand); }

/* Header & Single-Line Desktop Nav */
.site-header {
  position: sticky;
  top: 0;
  z-index: 90;
  background: rgba(255, 255, 255, 0.96);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--border);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  height: 76px;
}
.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  text-decoration: none;
  color: var(--ink);
  flex-shrink: 0;
}
.brand-link img {
  width: 44px;
  height: 44px;
  object-fit: contain;
  border-radius: var(--radius-sm);
}
.brand-text { display: flex; flex-direction: column; line-height: 1.15; }
.brand-title { font-family: var(--font-head); font-weight: 700; font-size: 18px; color: var(--ink); letter-spacing: -0.01em; }
.brand-sub { font-size: 11.5px; color: var(--ink-muted); font-weight: 500; }

.desktop-nav { display: flex; align-items: center; gap: 6px; flex-wrap: nowrap; }
.nav-item { position: relative; }
.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 8px 11px;
  color: var(--ink);
  text-decoration: none;
  font-size: 14.5px;
  font-weight: 500;
  white-space: nowrap;
  border-bottom: 2px solid transparent;
  transition: color 0.15s ease, border-color 0.15s ease;
}
.nav-link:hover, .nav-link.active { color: var(--brand); border-bottom-color: var(--brand); }

.nav-dropdown {
  position: absolute;
  top: 100%;
  left: 0;
  min-width: 230px;
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  box-shadow: 0 12px 30px rgba(30, 27, 24, 0.08);
  padding: 8px;
  display: none;
  z-index: 100;
}
.nav-item:hover .nav-dropdown, .nav-item:focus-within .nav-dropdown { display: block; }
.nav-dropdown a {
  display: block;
  padding: 9px 12px;
  color: var(--ink);
  text-decoration: none;
  font-size: 14px;
  border-radius: var(--radius-sm);
}
.nav-dropdown a:hover, .nav-dropdown a.active { background: var(--brand-soft); color: var(--brand); }

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 11px 20px;
  border-radius: var(--radius-md);
  font-family: var(--font-head);
  font-weight: 600;
  font-size: 14.5px;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid transparent;
  white-space: nowrap;
  transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
}
.btn-primary { background: var(--brand); color: #FFFFFF; }
.btn-primary:hover { background: var(--brand-dark); color: #FFFFFF; }
.btn-secondary { background: #FFFFFF; color: var(--ink); border-color: var(--border); }
.btn-secondary:hover { border-color: var(--brand); color: var(--brand); }
.nav-cta { margin-left: 8px; padding: 9px 16px; font-size: 14px; }

.mobile-menu-btn {
  display: none;
  background: transparent;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 8px 12px;
  color: var(--ink);
  font-family: var(--font-head);
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
}
.mobile-drawer {
  display: none;
  background: #FFFFFF;
  border-bottom: 1px solid var(--border);
  padding: 16px 24px 24px;
}
.mobile-drawer.open { display: block; }
.mobile-drawer a {
  display: block;
  padding: 10px 0;
  color: var(--ink);
  text-decoration: none;
  font-weight: 500;
  border-bottom: 1px solid var(--surface-alt);
}
.mobile-drawer a.sub { padding-left: 16px; font-size: 14px; color: var(--ink-muted); }
.mobile-drawer a:hover { color: var(--brand); }

/* Typography & Kickers (Strict #UI-01: flush-left, NO ::before line) */
.kicker {
  display: block;
  font-family: var(--font-head);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--brand);
  margin: 0 0 12px 0;
  padding: 0;
  background: transparent;
  border: none;
}
h1, h2, h3, h4 {
  font-family: var(--font-head);
  color: var(--ink);
  line-height: 1.22;
  letter-spacing: -0.015em;
  margin-top: 0;
}
h1 { font-size: clamp(2rem, 4vw, 2.85rem); margin-bottom: 18px; }
h2 { font-size: clamp(1.5rem, 2.6vw, 2.1rem); margin-bottom: 14px; }
h3 { font-size: 1.2rem; margin-bottom: 10px; }
p { margin: 0 0 16px 0; color: var(--ink-muted); }
.lead { font-size: 1.1rem; line-height: 1.7; color: var(--ink-muted); }

/* Sections & Grids */
.section { padding: 72px 0; }
.section-alt { background: var(--surface); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
.section-header { max-width: 720px; margin-bottom: 40px; }

.hero { padding: 64px 0 72px; background: linear-gradient(180deg, var(--surface) 0%, #FFFFFF 100%); border-bottom: 1px solid var(--border); }
.hero-grid {
  display: grid;
  grid-template-columns: 1.15fr 0.85fr;
  gap: 48px;
  align-items: stretch;
}
.hero-content { display: flex; flex-direction: column; justify-content: space-between; }
.hero-actions { display: flex; gap: 14px; flex-wrap: wrap; margin: 24px 0 28px; }
.hero-facts {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}
.fact-box {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px;
}
.fact-box strong { display: block; font-family: var(--font-head); font-size: 15px; color: var(--ink); margin-bottom: 4px; }
.fact-box span { font-size: 13.5px; color: var(--ink-muted); }

.hero-media-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  height: 100%;
}
.hero-media-card img { width: 100%; height: 380px; object-fit: cover; object-position: center top; flex: 1 1 auto; }
.hero-media-caption {
  padding: 18px 20px;
  border-top: 1px solid var(--border);
  background: #FFFFFF;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}
.hero-media-caption strong { font-family: var(--font-head); font-size: 15px; color: var(--ink); display: block; }
.hero-media-caption span { font-size: 13px; color: var(--ink-muted); }

.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 28px; }
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }

.card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}
.card-img { width: 100%; height: 210px; object-fit: cover; }
.card-body { padding: 24px; display: flex; flex-direction: column; flex: 1; }
.card-body p { flex: 1; font-size: 15px; }
.card-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-head);
  font-weight: 600;
  font-size: 14.5px;
  color: var(--brand);
  text-decoration: none;
  margin-top: 8px;
}
.card-link:hover { color: var(--brand-dark); }

.badge {
  display: inline-block;
  padding: 3px 9px;
  border-radius: var(--radius-sm);
  background: var(--brand-soft);
  color: var(--brand);
  font-family: var(--font-head);
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 10px;
  align-self: flex-start;
}

.step-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 26px;
}
.step-num {
  font-family: var(--font-head);
  font-weight: 800;
  font-size: 13px;
  color: var(--brand);
  letter-spacing: 0.06em;
  margin-bottom: 10px;
  display: block;
}

.quote-card {
  background: #FFFFFF;
  border: 1px solid var(--border);
  border-left: 3px solid var(--brand);
  border-radius: var(--radius-md);
  padding: 24px;
}
.quote-card blockquote { margin: 0 0 14px 0; font-size: 15.5px; color: var(--ink); font-style: italic; line-height: 1.65; }
.quote-card cite { font-style: normal; font-family: var(--font-head); font-weight: 600; font-size: 13.5px; color: var(--ink-muted); }

.check-list { list-style: none; padding: 0; margin: 0 0 20px 0; display: grid; gap: 10px; }
.check-list li { display: flex; align-items: flex-start; gap: 10px; color: var(--ink); font-size: 15.5px; }
.check-list svg { color: var(--brand); flex-shrink: 0; margin-top: 4px; }

.page-hero {
  padding: 56px 0 48px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}
.page-hero-grid { display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 40px; align-items: center; }
.page-hero-img { width: 100%; height: 320px; object-fit: cover; border-radius: var(--radius-md); border: 1px solid var(--border); }

.cta-band {
  background: var(--brand);
  color: #FFFFFF;
  border-radius: var(--radius-md);
  padding: 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 28px;
  flex-wrap: wrap;
}
.cta-band h2, .cta-band p { color: #FFFFFF; margin-bottom: 8px; }
.cta-band p { opacity: 0.92; margin-bottom: 0; max-width: 600px; }
.cta-band .btn-white { background: #FFFFFF; color: var(--brand); }
.cta-band .btn-white:hover { background: var(--surface); color: var(--brand-dark); }

/* Form */
.contact-form { display: grid; gap: 16px; }
.form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.field label { display: block; font-family: var(--font-head); font-weight: 600; font-size: 14px; color: var(--ink); margin-bottom: 6px; }
.field input, .field select, .field textarea {
  width: 100%;
  padding: 11px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  font-family: var(--font-body);
  font-size: 15px;
  color: var(--ink);
  background: #FFFFFF;
  caret-color: var(--brand);
}
.field input:user-invalid, .field textarea:user-invalid { border-color: #B91C1C; }
.form-status { padding: 12px 14px; border-radius: var(--radius-md); font-size: 14px; display: none; }
.form-status.ok { display: block; background: #ECFDF5; color: #065F46; border: 1px solid #A7F3D0; }

/* Footer */
.site-footer { background: var(--surface); border-top: 1px solid var(--border); padding: 56px 0 32px; color: var(--ink-muted); font-size: 14.5px; }
.footer-grid { display: grid; grid-template-columns: 1.3fr 1fr 1fr 1fr; gap: 32px; margin-bottom: 40px; }
.footer-col h4 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: var(--ink); margin-bottom: 14px; }
.footer-col ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 8px; }
.footer-col a { color: var(--ink-muted); text-decoration: none; }
.footer-col a:hover { color: var(--brand); }
.footer-bottom {
  border-top: 1px solid var(--border);
  padding-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  font-size: 13px;
}

@media (max-width: 1023px) {
  .top-utility a, .card-link, .footer-col a, .check-list a { min-height: 36px; display: inline-flex; align-items: center; }
  .footer-col ul { gap: 2px; }
  .desktop-nav { display: none; }
  .mobile-menu-btn { display: inline-flex; align-items: center; gap: 6px; }
  .hero-grid, .page-hero-grid, .grid-2, .grid-3, .footer-grid { grid-template-columns: 1fr; }
  .hero-media-card img { height: 300px; }
  .form-row { grid-template-columns: 1fr; }
  .cta-band { padding: 28px 22px; }
}
@media (max-width: 640px) {
  .hero-facts { grid-template-columns: 1fr; }
  .section { padding: 52px 0; }
  .top-utility-inner { justify-content: flex-start; }
}
"""

JS_NAV = """
<script>
(function(){
  var btn = document.getElementById('mobileMenuBtn');
  var drawer = document.getElementById('mobileDrawer');
  if (btn && drawer) {
    btn.addEventListener('click', function(){
      var open = drawer.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
  var form = document.getElementById('herzensarbeitContactForm');
  var status = document.getElementById('formStatus');
  if (form && status) {
    form.addEventListener('submit', function(e){
      e.preventDefault();
      status.className = 'form-status ok';
      status.textContent = 'Vielen Dank für Ihre Nachricht. In dieser Vorschau-Version wird keine E-Mail versendet (Vorschau-Schutzmodus aktiv).';
      form.reset();
    });
  }
})();
</script>
"""


def render_page(slug, title, desc, body_html, active_nav=""):
    angebot_slugs = {"paarcoaching", "trennung", "trauerbegleitung", "achtsamkeit", "selbstheilung"}
    ueber_slugs = {"ueber-mich", "methode"}
    def cls(name):
        return "nav-link active" if active_nav == name else "nav-link"
    def subcls(name):
        return "active" if active_nav == name else ""

    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | Herzensarbeit</title>
  <meta name="description" content="{desc}">
  <meta name="robots" content="noindex, nofollow">
  <link rel="icon" type="image/png" href="images/favicon-32x32.png">
  <link rel="apple-touch-icon" href="images/apple-touch-icon.png">
  <style>{CSS}</style>
</head>
<body>
  <div class="top-utility">
    <div class="container top-utility-inner">
      <span>Praxis für Körperzentrierte Herzensarbeit · Härkingen (SO) &amp; Online</span>
      <div class="top-utility-links">
        <a href="{PHONE_HREF}">{SVG_PHONE} {PHONE_DISPLAY}</a>
        <a href="mailto:{EMAIL}">{SVG_MAIL} {EMAIL}</a>
      </div>
    </div>
  </div>

  <header class="site-header">
    <div class="container header-inner">
      <a href="index.html" class="brand-link">
        <img src="images/logo.png" alt="Logo Herzensarbeit" width="44" height="44">
        <span class="brand-text">
          <span class="brand-title">Herzensarbeit</span>
          <span class="brand-sub">Anne-Katrin Koch</span>
        </span>
      </a>

      <nav class="desktop-nav" aria-label="Hauptnavigation">
        <a href="index.html" class="{cls('index')}">Home</a>
        <div class="nav-item">
          <a href="paarcoaching.html" class="{cls('angebot') if active_nav in angebot_slugs else 'nav-link'}">Angebot {SVG_CHEVRON}</a>
          <div class="nav-dropdown">
            <a href="paarcoaching.html" class="{subcls('paarcoaching')}">Paarcoaching &amp; Eheberatung</a>
            <a href="trennung.html" class="{subcls('trennung')}">Trennung verarbeiten</a>
            <a href="trauerbegleitung.html" class="{subcls('trauerbegleitung')}">Trauerbegleitung</a>
            <a href="achtsamkeit.html" class="{subcls('achtsamkeit')}">Achtsamkeit &amp; Selbstliebe</a>
            <a href="selbstheilung.html" class="{subcls('selbstheilung')}">Selbstheilung</a>
          </div>
        </div>
        <a href="workshop.html" class="{cls('workshop')}">Workshop</a>
        <a href="blog.html" class="{cls('blog')}">Blog</a>
        <a href="statements.html" class="{cls('statements')}">Statements</a>
        <div class="nav-item">
          <a href="ueber-mich.html" class="{cls('ueber-mich') if active_nav in ueber_slugs else 'nav-link'}">Über mich {SVG_CHEVRON}</a>
          <div class="nav-dropdown">
            <a href="ueber-mich.html" class="{subcls('ueber-mich')}">Anne-Katrin Koch</a>
            <a href="methode.html" class="{subcls('methode')}">Methode Herzensarbeit</a>
          </div>
        </div>
        <a href="kontakt.html" class="btn btn-primary nav-cta">Kontakt</a>
      </nav>

      <button type="button" id="mobileMenuBtn" class="mobile-menu-btn" aria-expanded="false" aria-controls="mobileDrawer">Menü</button>
    </div>

  </header>

  <div id="mobileDrawer" class="mobile-drawer" aria-label="Mobile Navigation">
    <a href="index.html">Home</a>
    <a href="paarcoaching.html">Angebot: Paarcoaching</a>
    <a href="trennung.html" class="sub">Trennung verarbeiten</a>
    <a href="trauerbegleitung.html" class="sub">Trauerbegleitung</a>
    <a href="achtsamkeit.html" class="sub">Achtsamkeit &amp; Selbstliebe</a>
    <a href="selbstheilung.html" class="sub">Selbstheilung</a>
    <a href="workshop.html">Workshop</a>
    <a href="blog.html">Blog</a>
    <a href="statements.html">Statements</a>
    <a href="ueber-mich.html">Über mich: Anne-Katrin Koch</a>
    <a href="methode.html" class="sub">Methode Herzensarbeit</a>
    <a href="kontakt.html">Kontakt &amp; Online Termin</a>
  </div>

  <main>
    {body_html}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col">
          <h4>Herzensarbeit</h4>
          <p><strong>Anne-Katrin Koch</strong><br>Praxis für Körperzentrierte Herzensarbeit, Paartherapie und Lebensberatung seit 2009.</p>
          <p>{ADDRESS}<br><a href="{PHONE_HREF}">{PHONE_DISPLAY}</a><br><a href="mailto:{EMAIL}">{EMAIL}</a></p>
        </div>
        <div class="footer-col">
          <h4>Angebot</h4>
          <ul>
            <li><a href="paarcoaching.html">Paarcoaching &amp; Eheberatung</a></li>
            <li><a href="trennung.html">Trennung verarbeiten</a></li>
            <li><a href="trauerbegleitung.html">Trauerbegleitung</a></li>
            <li><a href="achtsamkeit.html">Achtsamkeit &amp; Selbstliebe</a></li>
            <li><a href="selbstheilung.html">Selbstheilung</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Praxis &amp; Einblicke</h4>
          <ul>
            <li><a href="workshop.html">Frauen-Workshop</a></li>
            <li><a href="ueber-mich.html">Anne-Katrin Koch</a></li>
            <li><a href="methode.html">Methode Herzensarbeit</a></li>
            <li><a href="statements.html">Kundenmeinungen</a></li>
            <li><a href="blog.html">Blog &amp; Impulse</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h4>Rechtliches &amp; Termin</h4>
          <ul>
            <li><a href="kontakt.html">Kontakt &amp; Online Termin</a></li>
            <li><a href="impressum.html">Impressum</a></li>
            <li><a href="datenschutz.html">Datenschutz</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© 2026 Herzensarbeit · Anne-Katrin Koch · {ADDRESS}</span>
        <span>1:1 Original-Vorschau · FastSite</span>
      </div>
    </div>
  </footer>
  {JS_NAV}
</body>
</html>
"""


def cta_section():
    return f"""
    <section class="section">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2>Online Termin oder unverbindliches Kennenlernen</h2>
            <p>Ob in meiner Praxis in Härkingen (SO) oder flexibel online per Video: Vereinbaren Sie Ihren persönlichen Termin direkt per Telefon, WhatsApp oder Kontaktformular.</p>
          </div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            <a href="kontakt.html" class="btn btn-white">Termin anfragen {SVG_ARROW}</a>
            <a href="{PHONE_HREF}" class="btn btn-secondary">{SVG_PHONE} {PHONE_DISPLAY}</a>
          </div>
        </div>
      </div>
    </section>
    """


def build_pages():
    pages = {}

    # 1. INDEX
    pages["index.html"] = render_page(
        "index",
        "Home",
        "Praxis Herzensarbeit Anne-Katrin Koch in Härkingen (SO) und Online: Paartherapie, Eheberatung, Trennung verarbeiten, Trauerbegleitung, Achtsamkeit und Frauen-Workshops.",
        f"""
        <section class="hero">
          <div class="container hero-grid">
            <div class="hero-content">
              <div>
                <span class="kicker">Praxis für Körperzentrierte Herzensarbeit</span>
                <h1>Anne-Katrin Koch</h1>
                <p class="lead"><strong>Mit offenem Herzen lieben und leben.</strong> Ich begleite Paare und Einzelpersonen in Härkingen (SO) und online dabei, Beziehungskrisen zu klären, Trennungen oder Trauer zu verarbeiten und wieder bei sich selbst anzukommen.</p>
                <div class="hero-actions">
                  <a href="kontakt.html" class="btn btn-primary">Online Termin vereinbaren {SVG_ARROW}</a>
                  <a href="paarcoaching.html" class="btn btn-secondary">Angebote entdecken</a>
                </div>
              </div>
              <div class="hero-facts">
                <div class="fact-box">
                  <strong>Seit 2009 in eigener Praxis</strong>
                  <span>Über 5'000 Stunden Erfahrung in Paartherapie und Lebensberatung.</span>
                </div>
                <div class="fact-box">
                  <strong>Härkingen (SO) &amp; Online</strong>
                  <span>Persönliche Sitzungen vor Ort oder weltweit per Video auf Deutsch und Englisch.</span>
                </div>
              </div>
            </div>
            <div class="hero-media-card">
              <img src="images/portrait-anne-katrin-hero.jpg" alt="Anne-Katrin Koch, Praxis Herzensarbeit" width="600" height="720" fetchpriority="high">
              <div class="hero-media-caption">
                <div>
                  <strong>Anne-Katrin Koch</strong>
                  <span>Paartherapie · Lebensberatung · Frauen-Workshops</span>
                </div>
                <img src="images/provenexpert-siegel.png" alt="ProvenExpert Auszeichnung" width="64" height="64" style="width:52px;height:52px;object-fit:contain;flex:0 0 auto;">
              </div>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="kicker">Mein Angebot</span>
              <h2>Begleitung für Paare, Frauen und Lebensübergänge</h2>
              <p>Jede Lebensphase bringt eigene Fragen mit sich. Gemeinsam schauen wir achtsam und lösungsorientiert auf das, was jetzt gesehen und geheilt werden möchte.</p>
            </div>
            <div class="grid-3">
              <article class="card">
                <img class="card-img" src="images/paarcoaching-hero.jpg" alt="Paarcoaching und Eheberatung" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Paare</span>
                  <h3>Paarcoaching &amp; Eheberatung</h3>
                  <p>Beziehung retten, Streit-Kreisläufe durchbrechen und wieder echte Nähe und Klarheit in der Partnerschaft finden.</p>
                  <a href="paarcoaching.html" class="card-link">Mehr erfahren {SVG_ARROW}</a>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/trennung-beratung.jpg" alt="Trennung verarbeiten" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Neuorientierung</span>
                  <h3>Trennung verarbeiten</h3>
                  <p>Gestärkt und ermutigt aus der Lebenskrise hervorgehen, das eigene Leben neu anpacken und neue Lebensfreude finden.</p>
                  <a href="trennung.html" class="card-link">Mehr erfahren {SVG_ARROW}</a>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/trauerbegleitung-wasser.jpg" alt="Trauerbegleitung" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Abschied</span>
                  <h3>Trauerbegleitung</h3>
                  <p>Einen geschützten Raum für bewusstes Fühlen, Morgenrot und neue Kraft nach einem schmerzlichen Verlust.</p>
                  <a href="trauerbegleitung.html" class="card-link">Mehr erfahren {SVG_ARROW}</a>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/achtsamkeit-selbstliebe.jpg" alt="Achtsamkeit und Selbstliebe" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Innere Stärke</span>
                  <h3>Achtsamkeit &amp; Selbstliebe</h3>
                  <p>In drei klaren Schritten den eigenen Selbstwert stärken, Grenzen setzen und liebevoll mit sich selbst umgehen.</p>
                  <a href="achtsamkeit.html" class="card-link">Mehr erfahren {SVG_ARROW}</a>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/selbstheilung-natur.jpg" alt="Selbstheilung" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Körper &amp; Seele</span>
                  <h3>Selbstheilung</h3>
                  <p>Selbstheilungskräfte anregen und den Zusammenhang zwischen körperlichen Signalen und innerer Balance verstehen.</p>
                  <a href="selbstheilung.html" class="card-link">Mehr erfahren {SVG_ARROW}</a>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/workshop-gruppe.jpg" alt="Frauen-Workshop" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Gruppe</span>
                  <h3>Frauen-Workshop</h3>
                  <p>Zurück zu Kraft, Ruhe und Lebendigkeit in vier aufeinander aufbauenden Modulen in Oensingen (SO).</p>
                  <a href="workshop.html" class="card-link">Zum Workshop {SVG_ARROW}</a>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section class="section section-alt">
          <div class="container">
            <div class="section-header">
              <span class="kicker">Kundenstimmen</span>
              <h2>Was Paare und Klientinnen sagen</h2>
            </div>
            <div class="grid-3">
              <div class="quote-card">
                <blockquote>«Durch die ruhige, klare und herzliche Art von Anne-Katrin haben wir wieder gelernt, einander wirklich zuzuhören und unsere Beziehung auf ein neues Fundament zu stellen.»</blockquote>
                <cite>Michelle und Joshua Moser · Paartherapie</cite>
              </div>
              <div class="quote-card">
                <blockquote>«Nach meiner Trennung wusste ich nicht mehr weiter. Die Begleitung hat mir geholfen, meinen Selbstwert wiederzufinden und mit neuer Zuversicht nach vorne zu blicken.»</blockquote>
                <cite>Sarah · Trennungsbegleitung</cite>
              </div>
              <div class="quote-card">
                <blockquote>«Die Körperzentrierte Herzensarbeit geht tief, bleibt dabei aber immer bodenständig und direkt im Alltag umsetzbar. Eine echte Bereicherung.»</blockquote>
                <cite>Klientin · Achtsamkeit &amp; Selbstliebe</cite>
              </div>
            </div>
            <div style="margin-top:28px;">
              <a href="statements.html" class="btn btn-secondary">Alle Kundenmeinungen lesen {SVG_ARROW}</a>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="index",
    )

    # 2. PAARCOACHING
    pages["paarcoaching.html"] = render_page(
        "paarcoaching",
        "Paartherapie & Paarcoaching",
        "Paartherapie, Eheberatung und Paarcoaching in Härkingen (SO) und Online: Die 3 Etappen zur Klärung Ihrer Beziehungskrise.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Angebot · Paare</span>
              <h1>Paartherapie, Eheberatung, Paarberatung, Paarcoaching</h1>
              <p class="lead">Wenn Gespräche im Kreis drehen, Nähe verloren geht oder das Vertrauen erschüttert ist, biete ich Ihnen einen geschützten Raum für echte Klärung und neue Verbindung.</p>
              <div class="hero-actions">
                <a href="kontakt.html" class="btn btn-primary">Erstgespräch vereinbaren {SVG_ARROW}</a>
              </div>
            </div>
            <img class="page-hero-img" src="images/paar-auf-dem-berg.jpg" alt="Paartherapie und Eheberatung" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="kicker">Mein Vorgehen</span>
              <h2>Die 3 Etappen in meiner Paartherapie</h2>
              <p>Strukturiert, einfühlsam und auf Ihren Alltag abgestimmt gehen wir gemeinsam Schritt für Schritt vor.</p>
            </div>
            <div class="grid-3">
              <div class="step-card">
                <span class="step-num">ETAPPE 01</span>
                <h3>Klärung der Beziehungskrise</h3>
                <p>Wir machen sichtbar, welche Muster und Verletzungen hinter dem aktuellen Konflikt stehen, sodass beide Partner sich verstanden fühlen.</p>
              </div>
              <div class="step-card">
                <span class="step-num">ETAPPE 02</span>
                <h3>Wo will ich hin?</h3>
                <p>Jede Person klärt für sich und gemeinsam als Paar die eigenen Bedürfnisse, Grenzen und Wünsche für die gemeinsame Zukunft.</p>
              </div>
              <div class="step-card">
                <span class="step-num">ETAPPE 03</span>
                <h3>Aufbauende Schritte</h3>
                <p>Konkrete Werkzeuge für wertschätzende Kommunikation, Vertrauen und lebendige Nähe im Alltag verankern den Wandel nachhaltig.</p>
              </div>
            </div>
          </div>
        </section>

        <section class="section section-alt">
          <div class="container grid-2">
            <div class="quote-card">
              <blockquote>«Wir standen kurz vor der Trennung. In den Sitzungen bei Anne-Katrin konnten wir endlich aussprechen, was uns wirklich bewegt, ohne wieder im Streit zu landen.»</blockquote>
              <cite>Michelle und Joshua Moser</cite>
            </div>
            <div class="quote-card">
              <blockquote>«Einfühlsam, klar und ohne Schuldzuweisungen. Wir haben Werkzeuge mitgenommen, die uns heute noch jeden Tag helfen.»</blockquote>
              <cite>Sarah · Paarcoaching</cite>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="paarcoaching",
    )

    # 3. TRENNUNG
    pages["trennung.html"] = render_page(
        "trennung",
        "Trennung verarbeiten",
        "Trennung verarbeiten mit Anne-Katrin Koch: Gestärkt aus der Lebenskrise hervorgehen, Selbstwert stärken und neue Lebensfreude finden.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Angebot · Neuorientierung</span>
              <h1>Trennung verarbeiten</h1>
              <p class="lead">So schmerzlich und ungewollt Ihre Trennung für Sie sein mag: In ihr liegt auch die Chance, sich selbst neu zu begegnen und gestärkt weiterzugehen.</p>
              <div class="hero-actions">
                <a href="kontakt.html" class="btn btn-primary">Begleitung anfragen {SVG_ARROW}</a>
              </div>
            </div>
            <img class="page-hero-img" src="images/trennung-beratung.jpg" alt="Trennung verarbeiten" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="kicker">Was Sie in der Begleitung gewinnen</span>
              <h2>In jeder Lebenskrise liegt ein Schatz verborgen</h2>
            </div>
            <div class="grid-2">
              <div class="step-card">
                <h3>Gestärkt und ermutigt aus der Krise</h3>
                <p>Wir geben Schmerz, Wut und Enttäuschung Raum, ohne darin stecken zu bleiben, damit Sie wieder festen Boden unter den Füssen spüren.</p>
              </div>
              <div class="step-card">
                <h3>Ihr Leben neu anpacken und aufblühen</h3>
                <p>Alte Rollenbilder und Bindungen lösen sich behutsam, sodass wieder Energie für Ihre eigenen Ziele und Wünsche frei wird.</p>
              </div>
              <div class="step-card">
                <h3>Neue Lebensfreude finden</h3>
                <p>Schritt für Schritt verwandelt sich der Abschiedsschmerz in Klarheit, Dankbarkeit für das Erlebte und Offenheit für Neues.</p>
              </div>
              <div class="step-card">
                <h3>Mehr Selbstliebe und Selbstwert</h3>
                <p>Sie erkennen Ihren eigenen Wert unabhängig von der vergangenen Beziehung und stärken Ihr inneres Vertrauen.</p>
              </div>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="trennung",
    )

    # 4. TRAUERBEGLEITUNG
    pages["trauerbegleitung.html"] = render_page(
        "trauerbegleitung",
        "Trauerbegleitung",
        "Einfühlsame Trauerbegleitung in Härkingen (SO) und Online: Bewusst fühlen, Morgenrot und neue Kraft als Herzensweg.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Angebot · Abschied</span>
              <h1>Trauerbegleitung</h1>
              <p class="lead">Ein Verlust verändert das ganze Leben. Ich begleite Sie behutsam durch die Zeit der Trauer, damit Ihre Gefühle Platz haben und Schritt für Schritt neue Kraft wachsen darf.</p>
              <div class="hero-actions">
                <a href="kontakt.html" class="btn btn-primary">Gespräch vereinbaren {SVG_ARROW}</a>
              </div>
            </div>
            <img class="page-hero-img" src="images/trauerbegleitung-wasser.jpg" alt="Trauerbegleitung am Wasser" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="kicker">Unser Herzensweg</span>
              <h2>Die 3 Abschnitte der Trauerbegleitung</h2>
            </div>
            <div class="grid-3">
              <div class="step-card">
                <span class="step-num">ABSCHNITT 01</span>
                <h3>Bewusst fühlen</h3>
                <p>Trauer darf da sein, ohne Zeitdruck und ohne Bewertung. Im geschützten Rahmen lernen Sie, den Schmerz anzunehmen, statt ihn wegzudrücken.</p>
              </div>
              <div class="step-card">
                <span class="step-num">ABSCHNITT 02</span>
                <h3>Morgenrot</h3>
                <p>Erste Lichtblicke tauchen auf. Erinnerungen an den geliebten Menschen finden einen warmen, tragenden Platz in Ihrem Herzen.</p>
              </div>
              <div class="step-card">
                <span class="step-num">ABSCHNITT 03</span>
                <h3>Neue Kraft</h3>
                <p>Sie schöpfen wieder Vertrauen ins Leben und gestalten Ihren Alltag mit neuer innerer Ruhe und Verbundenheit.</p>
              </div>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="trauerbegleitung",
    )

    # 5. ACHTSAMKEIT
    pages["achtsamkeit.html"] = render_page(
        "achtsamkeit",
        "Achtsamkeit und Selbstliebe",
        "Achtsamkeit und Selbstliebe lernen in 3 Schritten: Alltag, innere Klärung und nachhaltige Stärkung des Selbstwerts.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Angebot · Innere Stärke</span>
              <h1>Achtsamkeit und Selbstliebe</h1>
              <p class="lead">Wer liebevoll und klar mit sich selbst umgeht, begegnet auch anderen Menschen auf Augenhöhe. In drei Schritten stärken wir Ihre innere Mitte.</p>
              <div class="hero-actions">
                <a href="kontakt.html" class="btn btn-primary">Termin anfragen {SVG_ARROW}</a>
              </div>
            </div>
            <img class="page-hero-img" src="images/achtsamkeit-selbstliebe.jpg" alt="Achtsamkeit und Selbstliebe" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="kicker">So gehen wir vor</span>
              <h2>3 Schritte zu innerer Stärke</h2>
            </div>
            <div class="grid-3">
              <div class="step-card">
                <span class="step-num">SCHRITT 01</span>
                <h3>Achtsamkeit im Alltag</h3>
                <p>Den eigenen Körper und die eigenen Gefühle wieder bewusst wahrnehmen, bevor Erschöpfung oder Stress überhandnehmen.</p>
              </div>
              <div class="step-card">
                <span class="step-num">SCHRITT 02</span>
                <h3>Klären und ordnen</h3>
                <p>Selbstliebe heisst auch, alte Glaubenssätze zu hinterfragen, gesunde Grenzen zu setzen und liebevoll Nein zu sagen.</p>
              </div>
              <div class="step-card">
                <span class="step-num">SCHRITT 03</span>
                <h3>Selbstwert stärken</h3>
                <p>Schöne, tragende Gefühle im Körper verankern, damit Selbstvertrauen und innere Ruhe dauerhaft Teil Ihres Lebens werden.</p>
              </div>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="achtsamkeit",
    )

    # 6. SELBSTHEILUNG
    pages["selbstheilung.html"] = render_page(
        "selbstheilung",
        "Selbstheilung",
        "Selbstheilungskräfte anregen mit Körperzentrierter Herzensarbeit: Persönliche Erfahrungen und einfühlsame Begleitung.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Angebot · Körper &amp; Seele</span>
              <h1>Selbstheilung</h1>
              <p class="lead">Sie müssen diesen Weg nicht alleine gehen. Unser Körper sendet uns feine Signale, wenn etwas aus dem Gleichgewicht geraten ist.</p>
              <div class="hero-actions">
                <a href="kontakt.html" class="btn btn-primary">Erstgespräch anfragen {SVG_ARROW}</a>
              </div>
            </div>
            <img class="page-hero-img" src="images/selbstheilung-natur.jpg" alt="Selbstheilung in der Natur" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container grid-2">
            <div>
              <span class="kicker">Persönliche Erfahrung</span>
              <h2>Meine Erfahrungen mit körperlichen Krankheiten</h2>
              <p>Ich kenne den Weg durch schwere körperliche Belastungen aus eigener Erfahrung. Durch die bewusste Arbeit mit Gefühlen, Körperwahrnehmung und innerer Klärung konnte ich tiefgreifende Heilungsprozesse bei Neurodermitis, Hashimoto und chronischen Entzündungen erleben.</p>
              <p>Meine Begleitung versteht sich als achtsame Ergänzung zur medizinischen Betreuung und hilft Ihnen, Ihre eigenen Selbstheilungskräfte zu aktivieren.</p>
            </div>
            <div class="step-card">
              <h3>Wobei Sie die Begleitung unterstützt</h3>
              <ul class="check-list">
                <li>{SVG_CHECK} <span>Körpersignale liebevoll verstehen statt bekämpfen</span></li>
                <li>{SVG_CHECK} <span>Emotionale Blockaden und Dauerstress sanft lösen</span></li>
                <li>{SVG_CHECK} <span>Wieder Vertrauen in den eigenen Körper entwickeln</span></li>
                <li>{SVG_CHECK} <span>Mehr Ruhe, Klarheit und Lebensenergie im Alltag</span></li>
              </ul>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="selbstheilung",
    )

    # 7. WORKSHOP
    pages["workshop.html"] = render_page(
        "workshop",
        "Workshop für Frauen",
        "Frauen-Workshop in Oensingen (SO): Zurück zu deiner Kraft, Ruhe und Lebendigkeit in 4 Modulen mit Anne-Katrin Koch.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Frauen-Workshop · Oensingen (SO)</span>
              <h1>Eigentlich ist alles okay… und trotzdem fehlt etwas.</h1>
              <p class="lead">Auf dieser Reise findest du zurück zu deiner Kraft, Ruhe und Lebendigkeit. Du hast gelernt, stark zu sein und für andere da zu sein. Jetzt darfst du wieder bei dir ankommen.</p>
              <div class="hero-actions">
                <a href="kontakt.html" class="btn btn-primary">Infotermin vereinbaren {SVG_ARROW}</a>
              </div>
            </div>
            <img class="page-hero-img" src="images/workshop-gruppe.jpg" alt="Frauen-Workshop mit Anne-Katrin Koch" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container">
            <div class="section-header">
              <span class="kicker">4 Module</span>
              <h2>Aufbau der Workshop-Reihe</h2>
              <p>Durchführungsort: {WORKSHOP_ADDRESS}</p>
            </div>
            <div class="grid-2">
              <article class="card">
                <img class="card-img" src="images/workshop-modul-1.jpg" alt="Workshop Modul 1" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Modul 1</span>
                  <h3>Bei mir ankommen &amp; spüren</h3>
                  <p>Aus dem Funktionsmodus aussteigen, den eigenen Körper wieder wahrnehmen und innere Ruhe spüren.</p>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/workshop-modul-2.jpg" alt="Workshop Modul 2" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Modul 2</span>
                  <h3>Grenzen setzen &amp; Klarheit</h3>
                  <p>Alte Muster liebevoll loslassen und klar spüren, was dir wirklich guttut und was nicht.</p>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/workshop-modul-3.jpg" alt="Workshop Modul 3" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Modul 3</span>
                  <h3>Herzenskraft &amp; Selbstwert</h3>
                  <p>Deine eigene Kraft und Weiblichkeit annehmen und mit Selbstvertrauen im Leben stehen.</p>
                </div>
              </article>
              <article class="card">
                <img class="card-img" src="images/workshop-modul-4.jpg" alt="Workshop Modul 4" width="600" height="400" loading="lazy">
                <div class="card-body">
                  <span class="badge">Modul 4</span>
                  <h3>Lebendigkeit im Alltag leben</h3>
                  <p>Die neuen Erfahrungen nachhaltig in Partnerschaft, Familie und Beruf integrieren.</p>
                </div>
              </article>
            </div>
          </div>
        </section>

        <section class="section section-alt">
          <div class="container">
            <div class="section-header">
              <span class="kicker">Ablauf</span>
              <h2>In 3 einfachen Schritten dabei sein</h2>
            </div>
            <div class="grid-3">
              <div class="step-card">
                <span class="step-num">01</span>
                <h3>Infotermin vereinbaren</h3>
                <p>Wir klären in einem kurzen Gespräch deine Fragen und schauen, ob die Gruppe für dich passt.</p>
              </div>
              <div class="step-card">
                <span class="step-num">02</span>
                <h3>Beste Lösung finden</h3>
                <p>Gemeinsam wählen wir das passende Datum und die ideale Begleitform für deine aktuelle Situation.</p>
              </div>
              <div class="step-card">
                <span class="step-num">03</span>
                <h3>Losgehen &amp; aufblühen</h3>
                <p>In einer kleinen, vertrauensvollen Frauenrunde erlebst du echte Veränderung Schritt für Schritt.</p>
              </div>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="workshop",
    )

    # 8. BLOG
    pages["blog.html"] = render_page(
        "blog",
        "Blog & Impulse",
        "Impulse und Fachartikel von Anne-Katrin Koch zu Paartherapie, Streit-Kreisläufen, Grenzen setzen und lebendiger Beziehung.",
        f"""
        <section class="page-hero">
          <div class="container">
            <span class="kicker">Blog &amp; Impulse</span>
            <h1>Gedanken für Beziehung, Herz und Alltag</h1>
            <p class="lead">Praktische Impulse aus über 15 Jahren Praxiserfahrung in Paartherapie, Trennungsbegleitung und Achtsamkeit.</p>
          </div>
        </section>

        <section class="section">
          <div class="container grid-3">
            <article class="card">
              <img class="card-img" src="images/blog-streit-kreislauf.jpg" alt="Streit-Kreislauf durchbrechen" width="600" height="400" loading="lazy">
              <div class="card-body">
                <span class="badge">Paartherapie</span>
                <h3>Den Streit-Kreislauf durchbrechen</h3>
                <p>Warum Paare oft immer wieder über dieselben Themen streiten und wie ein einziger bewusster Schritt das Muster unterbricht.</p>
                <a href="paarcoaching.html" class="card-link">Zum Paarcoaching {SVG_ARROW}</a>
              </div>
            </article>
            <article class="card">
              <img class="card-img" src="images/blog-schweigen-warnzeichen.jpg" alt="Schweigen als Warnzeichen" width="600" height="400" loading="lazy">
              <div class="card-body">
                <span class="badge">Beziehung</span>
                <h3>Wenn Schweigen zum Warnzeichen wird</h3>
                <p>Rückzug wirkt nach aussen oft ruhig, doch dahinter staut sich oft ungehörter Schmerz. Wie Sie wieder ins Gespräch finden.</p>
                <a href="kontakt.html" class="card-link">Gespräch anfragen {SVG_ARROW}</a>
              </div>
            </article>
            <article class="card">
              <img class="card-img" src="images/blog-grenzen-setzen.png" alt="Liebevoll Grenzen setzen" width="600" height="400" loading="lazy">
              <div class="card-body">
                <span class="badge">Selbstliebe</span>
                <h3>Liebevoll und klar Grenzen setzen</h3>
                <p>Warum ein ehrliches Nein keine Ablehnung ist, sondern die Grundlage für echte Nähe und gegenseitigen Respekt.</p>
                <a href="achtsamkeit.html" class="card-link">Zu Achtsamkeit {SVG_ARROW}</a>
              </div>
            </article>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="blog",
    )

    # 9. STATEMENTS
    pages["statements.html"] = render_page(
        "statements",
        "Statements & Kundenmeinungen",
        "Echte Kundenmeinungen zu Paartherapie, Trennungsverarbeitung, Achtsamkeit, Trauerarbeit und Seminaren bei Anne-Katrin Koch.",
        f"""
        <section class="page-hero">
          <div class="container">
            <span class="kicker">Statements</span>
            <h1>Kundenmeinungen zu den einzelnen Bereichen</h1>
            <p class="lead">Rückmeldungen von Paaren und Einzelpersonen aus meiner Praxis in Härkingen (SO) und Online-Begleitungen.</p>
          </div>
        </section>

        <section class="section">
          <div class="container grid-2">
            <div class="quote-card">
              <span class="badge">Paartherapie</span>
              <blockquote>«Wir sind unendlich dankbar für die Begleitung. Anne-Katrin hat uns geholfen, wieder ehrlich und respektvoll miteinander zu sprechen.»</blockquote>
              <cite>Michelle und Joshua Moser</cite>
            </div>
            <div class="quote-card">
              <span class="badge">Trennungsverarbeitung</span>
              <blockquote>«In einer der schwersten Zeiten meines Lebens fühlte ich mich verstanden, getragen und Schritt für Schritt wieder gestärkt.»</blockquote>
              <cite>Sarah</cite>
            </div>
            <div class="quote-card">
              <span class="badge">Achtsamkeit &amp; Selbstliebe</span>
              <blockquote>«Ich habe gelernt, meine eigenen Grenzen zu spüren und ernst zu nehmen. Das hat meine gesamte Lebensqualität verändert.»</blockquote>
              <cite>Klientin · Einzelbegleitung</cite>
            </div>
            <div class="quote-card">
              <span class="badge">Trauerarbeit &amp; Seminare</span>
              <blockquote>«Die warmherzige Atmosphäre und die Tiefe der Körperzentrierten Herzensarbeit haben mir geholfen, wieder neue Kraft zu schöpfen.»</blockquote>
              <cite>Teilnehmerin · Frauen-Workshop</cite>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="statements",
    )

    # 10. UEBER MICH
    pages["ueber-mich.html"] = render_page(
        "ueber-mich",
        "Anne-Katrin Koch",
        "Über Anne-Katrin Koch: Seit 2009 in eigener Praxis für Körperzentrierte Herzensarbeit, Paartherapie und Lebensberatung in Härkingen (SO).",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Über mich</span>
              <h1>Fühlen lernen, Bewusstheit entwickeln, sich entfalten als Paar und für sich selber</h1>
              <p class="lead">Ich bin Anne-Katrin Koch, Jahrgang 1967, verheiratet mit Mathias und Mutter von zwei erwachsenen Kindern. Seit 2009 begleite ich Menschen in meiner eigenen Praxis in Härkingen (SO).</p>
            </div>
            <img class="page-hero-img" src="images/portrait-anne-katrin-praxis.jpg" alt="Anne-Katrin Koch in der Praxis" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container grid-2">
            <div>
              <span class="kicker">Werdegang &amp; Qualifikationen</span>
              <h2>Über 5'000 Stunden Praxiserfahrung</h2>
              <ul class="check-list">
                <li>{SVG_CHECK} <span>Ausbildung in Körperzentrierter Herzensarbeit bei Safi Nidiaye (2006–2008)</span></li>
                <li>{SVG_CHECK} <span>Eigene Praxis für Paartherapie, Trennungs- und Lebensberatung seit 2009</span></li>
                <li>{SVG_CHECK} <span>Weiterbildungen in Sexological Bodywork &amp; Körperarbeit</span></li>
                <li>{SVG_CHECK} <span>Bewusstseins- und Wahrnehmungstraining am Monroe Institut (USA)</span></li>
                <li>{SVG_CHECK} <span>Patentierte Primarlehrerin (Kanton Bern) &amp; Taketina-Rhythmuspädagogin</span></li>
              </ul>
            </div>
            <div class="card">
              <img class="card-img" src="images/praxis-sessel.jpg" alt="Praxisraum Herzensarbeit in Härkingen" width="600" height="400" loading="lazy">
              <div class="card-body">
                <h3>Meine Praxis in Härkingen (SO)</h3>
                <p>Ein ruhiger, geschützter Ort im Herzen des Mittellands, gut erreichbar aus Olten, Solothurn, Aarau, Bern und Basel – oder bequem online.</p>
                <a href="methode.html" class="card-link">Zur Methode Herzensarbeit {SVG_ARROW}</a>
              </div>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="ueber-mich",
    )

    # 11. METHODE
    pages["methode.html"] = render_page(
        "methode",
        "Methode Herzensarbeit",
        "Körperzentrierte Herzensarbeit nach Safi Nidiaye: Gefühle bewusst im Körper wahrnehmen und nachhaltige Veränderung erleben.",
        f"""
        <section class="page-hero">
          <div class="container page-hero-grid">
            <div>
              <span class="kicker">Methode</span>
              <h1>Körperzentrierte Herzensarbeit nach Safi Nidiaye</h1>
              <p class="lead">Statt Probleme nur im Kopf zu analysieren, beziehen wir die Weisheit des Körpers und des Herzens mit ein. So entstehen nachhaltige Klarheit und innere Befreiung.</p>
            </div>
            <img class="page-hero-img" src="images/haende-gelbe-blume.jpg" alt="Körperzentrierte Herzensarbeit" width="600" height="400" fetchpriority="high">
          </div>
        </section>

        <section class="section">
          <div class="container grid-3">
            <div class="step-card">
              <span class="step-num">PRINZIP 01</span>
              <h3>Spüren statt grübeln</h3>
              <p>Gefühle zeigen sich zuerst im Körper. Durch achtsames Wahrnehmen lösen sich innere Spannungen direkt an der Wurzel.</p>
            </div>
            <div class="step-card">
              <span class="step-num">PRINZIP 02</span>
              <h3>Annehmen ohne Druck</h3>
              <p>Was gesehen und gefühlt werden darf, verliert seine zerstörerische Macht und öffnet den Raum für echte Heilung.</p>
            </div>
            <div class="step-card">
              <span class="step-num">PRINZIP 03</span>
              <h3>Alltagstauglich &amp; klar</h3>
              <p>Sie erhalten einfache, wirksame Übungen, die Sie selbstständig zu Hause und in Ihrer Partnerschaft anwenden können.</p>
            </div>
          </div>
        </section>
        {cta_section()}
        """,
        active_nav="methode",
    )

    # 12. KONTAKT
    pages["kontakt.html"] = render_page(
        "kontakt",
        "Kontakt & Online Termin",
        "Kontakt zur Praxis Herzensarbeit Anne-Katrin Koch in Härkingen (SO): Telefon +41 79 103 63 31, E-Mail und Kontaktformular.",
        f"""
        <section class="page-hero">
          <div class="container">
            <span class="kicker">Kontakt</span>
            <h1>Kontaktformular &amp; Online Termin</h1>
            <p class="lead">Ich freue mich auf Ihre Nachricht oder Ihren Anruf. Sitzungen finden in Härkingen (SO) oder online statt.</p>
          </div>
        </section>

        <section class="section">
          <div class="container grid-2">
            <div>
              <h2>Direkter Kontakt</h2>
              <p><strong>Herzensarbeit · Anne-Katrin Koch</strong><br>{ADDRESS}</p>
              <ul class="check-list">
                <li>{SVG_PHONE} <a href="{PHONE_HREF}">{PHONE_DISPLAY}</a> (Telefon, WhatsApp &amp; SMS)</li>
                <li>{SVG_MAIL} <a href="mailto:{EMAIL}">{EMAIL}</a></li>
                <li>{SVG_PIN} <span>Workshops: {WORKSHOP_ADDRESS}</span></li>
              </ul>
              <img src="images/praxis-sessel.jpg" alt="Praxis Herzensarbeit Härkingen" width="600" height="400" style="border-radius:8px;border:1px solid var(--border);margin-top:16px;" loading="lazy">
            </div>

            <div class="step-card">
              <h2>Nachricht senden</h2>
              <form id="herzensarbeitContactForm" class="contact-form">
                <div class="form-row">
                  <div class="field">
                    <label for="cName">Vorname &amp; Name *</label>
                    <input id="cName" name="name" type="text" required placeholder="Ihr Name">
                  </div>
                  <div class="field">
                    <label for="cEmail">E-Mail *</label>
                    <input id="cEmail" name="email" type="email" required placeholder="name@beispiel.ch">
                  </div>
                </div>
                <div class="form-row">
                  <div class="field">
                    <label for="cPhone">Telefon</label>
                    <input id="cPhone" name="phone" type="tel" placeholder="+41 79 ...">
                  </div>
                  <div class="field">
                    <label for="cTopic">Anliegen</label>
                    <select id="cTopic" name="topic">
                      <option>Paarcoaching / Eheberatung</option>
                      <option>Trennung verarbeiten</option>
                      <option>Trauerbegleitung</option>
                      <option>Achtsamkeit &amp; Selbstliebe</option>
                      <option>Selbstheilung</option>
                      <option>Frauen-Workshop</option>
                      <option>Allgemeine Anfrage</option>
                    </select>
                  </div>
                </div>
                <div class="field">
                  <label for="cMsg">Ihre Nachricht *</label>
                  <textarea id="cMsg" name="message" rows="5" required placeholder="Wie darf ich Sie unterstützen?"></textarea>
                </div>
                <button type="submit" class="btn btn-primary">Anfrage senden {SVG_ARROW}</button>
                <div id="formStatus" class="form-status" role="status" aria-live="polite"></div>
              </form>
            </div>
          </div>
        </section>
        """,
        active_nav="kontakt",
    )

    # 13. IMPRESSUM
    pages["impressum.html"] = render_page(
        "impressum",
        "Impressum",
        "Impressum der Praxis Herzensarbeit Anne-Katrin Koch, Usserdorf 24, 4624 Härkingen (SO).",
        f"""
        <section class="page-hero">
          <div class="container">
            <span class="kicker">Rechtliches</span>
            <h1>Impressum</h1>
          </div>
        </section>
        <section class="section">
          <div class="container" style="max-width:780px;">
            <h2>Verantwortlich für den Inhalt</h2>
            <p><strong>Herzensarbeit · Anne-Katrin Koch Künzle</strong><br>Usserdorf 24<br>4624 Härkingen<br>Schweiz</p>
            <p>Telefon: <a href="{PHONE_HREF}">{PHONE_DISPLAY}</a><br>E-Mail: <a href="mailto:{EMAIL}">{EMAIL}</a><br>Website: https://herzensarbeit.ch</p>
            <h2>Haftungsausschluss</h2>
            <p>Die Inhalte dieser Website werden mit grösster Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte übernehmen wir jedoch keine Gewähr. Die Begleitungen ersetzen keine ärztliche oder psychiatrische Behandlung.</p>
            <h2>Urheberrechte</h2>
            <p>Die Urheber- und alle anderen Rechte an Inhalten, Bildern und Texten auf dieser Website gehören ausschliesslich Herzensarbeit · Anne-Katrin Koch oder den speziell genannten Rechtsinhabern.</p>
          </div>
        </section>
        """,
    )

    # 14. DATENSCHUTZ
    pages["datenschutz.html"] = render_page(
        "datenschutz",
        "Datenschutz",
        "Datenschutzerklärung gemäss Schweizer Datenschutzgesetz (revDSG) für Herzensarbeit · Anne-Katrin Koch.",
        f"""
        <section class="page-hero">
          <div class="container">
            <span class="kicker">Rechtliches</span>
            <h1>Datenschutzerklärung</h1>
          </div>
        </section>
        <section class="section">
          <div class="container" style="max-width:780px;">
            <h2>1. Grundsatz (Schweizer revDSG)</h2>
            <p>Gestützt auf Artikel 13 der schweizerischen Bundesverfassung und die datenschutzrechtlichen Bestimmungen des Bundes (Datenschutzgesetz, revDSG) hat jede Person Anspruch auf Schutz ihrer Privatsphäre sowie auf Schutz vor Missbrauch ihrer persönlichen Daten.</p>
            <h2>2. Verantwortliche Stelle</h2>
            <p>Herzensarbeit · Anne-Katrin Koch Künzle, Usserdorf 24, 4624 Härkingen (SO), E-Mail: <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
            <h2>3. Erhebung und Bearbeitung von Personendaten</h2>
            <p>Wenn Sie uns per Kontaktformular, E-Mail oder Telefon kontaktieren, werden Ihre Angaben ausschliesslich zur Bearbeitung Ihrer Anfrage und zur Terminvereinbarung vertraulich verwendet und nicht an unbefugte Dritte weitergegeben.</p>
            <h2>4. Externe Schriftarten &amp; Tracking</h2>
            <p>Diese Website lädt sämtliche Schriftarten lokal (Self-Hosted) und verzichtet auf unnötige Drittanbieter-Tracker.</p>
          </div>
        </section>
        """,
    )

    # 15. 404
    pages["404.html"] = render_page(
        "404",
        "Seite nicht gefunden",
        "Die gesuchte Seite wurde nicht gefunden.",
        f"""
        <section class="section">
          <div class="container" style="max-width:680px;padding:48px 24px;">
            <span class="kicker">Fehler 404</span>
            <h1>Diese Seite wurde nicht gefunden</h1>
            <p class="lead">Möglicherweise wurde die Adresse geändert oder die Seite existiert nicht mehr. Kehren Sie gerne auf die Startseite zurück.</p>
            <a href="index.html" class="btn btn-primary">Zur Startseite {SVG_ARROW}</a>
          </div>
        </section>
        """,
    )

    return pages


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if OUT_IMAGES.exists():
        shutil.rmtree(OUT_IMAGES)
    shutil.copytree(SRC_IMAGES, OUT_IMAGES)

    pages = build_pages()
    for fname, content in pages.items():
        # Hard CH-language guard
        assert "\u00df" not in content, f"Eszett found in {fname}"
        assert "\u2014" not in content, f"Em-dash found in {fname}"
        (OUT_DIR / fname).write_text(content, encoding="utf-8")

    # Metadata files
    company = {
        "slug": "herzensarbeit-original",
        "name": "Herzensarbeit · Anne-Katrin Koch (1:1 Original)",
        "company_name": "Herzensarbeit · Anne-Katrin Koch (1:1 Original)",
        "legal_name": "Herzensarbeit · Anne-Katrin Koch Künzle",
        "short_name": "Herzensarbeit",
        "claim": TAGLINE,
        "street": "Usserdorf 24",
        "zip": "4624",
        "city": "Härkingen",
        "canton": "SO",
        "country": "Schweiz",
        "email": EMAIL,
        "phone": PHONE_DISPLAY,
        "website": "https://herzensarbeit.ch",
        "industry_id": "coaching_beratung_therapie",
        "studio_title": "FASTSITE STUDIO",
        "is_website_studio": True,
        "host_url": "https://vorschau.fastsite.ch/herzensarbeit-original/cockpit",
        "host_jobs_url": "https://vorschau.fastsite.ch/herzensarbeit-original/",
    }
    (OUT_DIR / "company.json").write_text(json.dumps(company, ensure_ascii=False, indent=2), encoding="utf-8")

    site_meta = {
        "slug": "preview-herzensarbeit-original",
        "public_slug": "herzensarbeit-original",
        "name": "Herzensarbeit · Anne-Katrin Koch (1:1 Original)",
        "Updated": "2026-12-16",
        "PagesCount": len(pages),
    }
    (OUT_DIR / "site.json").write_text(json.dumps(site_meta, ensure_ascii=False, indent=2), encoding="utf-8")

    config = {
        "slug": "preview-herzensarbeit-original",
        "public_slug": "herzensarbeit-original",
        "mode": "original_1to1",
        "preview_safe_mode": True,
    }
    (OUT_DIR / "config.json").write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding="utf-8")

    vibe = {"updated_at": "2026-12-16", "client": "preview-herzensarbeit-original", "preset": "Reset", "vibe_prompt": "", "colors": {}, "css": ""}
    (OUT_DIR / "design-vibe.json").write_text(json.dumps(vibe, ensure_ascii=False, indent=2), encoding="utf-8")

    src_dna = ROOT / "preview-herzensarbeit" / "source_visual_dna.json"
    if src_dna.exists():
        shutil.copy2(src_dna, OUT_DIR / "source_visual_dna.json")

    print(f"BUILT {len(pages)} pages in {OUT_DIR} (0 Eszett, 0 Em-Dash)")


if __name__ == "__main__":
    main()
