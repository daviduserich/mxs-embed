#!/usr/bin/env python3
"""Build script for preview-weltmaedchenfussballtag (Weltmädchenfussballtag Winterthur)."""
import json
import os
from pathlib import Path

SITE_DIR = Path(__file__).resolve().parent.parent / "preview-weltmaedchenfussballtag"
SITE_DIR.mkdir(parents=True, exist_ok=True)

COMMON_CSS = """
@font-face {
  font-family: 'Plus Jakarta Sans';
  src: url('/webpilot/fonts/plus-jakarta-sans-v5.3.1-latin.woff2') format('woff2');
  font-weight: 400 800;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Inter';
  src: url('/webpilot/fonts/inter-v5.3.1-latin.woff2') format('woff2');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}
:root {
  --bg: #FAF9FD;
  --surface: #FFFFFF;
  --surface-alt: #F2EFFA;
  --brand-deep: #1F044A;
  --brand-violet: #32006D;
  --brand-mid: #5B21B6;
  --brand-lime: #B6F038;
  --brand-lime-soft: #CAFE6D;
  --ink: #141024;
  --ink-muted: #4A445E;
  --border: rgba(31, 4, 74, 0.12);
  --font-head: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --radius-sm: 4px;
  --radius-md: 8px;
  --max-w: 1120px;
}
*, *::before, *::after { box-sizing: border-box; }
html { overflow-x: clip; scroll-behavior: smooth; }
body {
  margin: 0;
  font-family: var(--font-body);
  background: var(--bg);
  color: var(--ink);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
::selection { background: var(--brand-lime-soft); color: var(--brand-deep); }
img { max-width: 100%; height: auto; display: block; }
a { color: var(--brand-violet); text-underline-offset: 3px; }
a:focus-visible, button:focus-visible, input:focus-visible, textarea:focus-visible, select:focus-visible {
  outline: 2px solid var(--brand-mid);
  outline-offset: 2px;
}
.container { max-width: var(--max-w); margin: 0 auto; padding: 0 24px; width: 100%; }

/* Header */
.site-header {
  position: sticky; top: 0; z-index: 100;
  background: rgba(31, 4, 74, 0.96);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255,255,255,0.1);
}
.header-inner {
  max-width: var(--max-w); margin: 0 auto; padding: 0 24px;
  height: 72px; display: flex; align-items: center; justify-content: space-between; gap: 20px;
}
.brand-link {
  display: inline-flex; align-items: center; gap: 10px;
  text-decoration: none; color: #FFFFFF; font-family: var(--font-head);
  font-weight: 800; font-size: 1rem; letter-spacing: -0.01em; white-space: nowrap; flex-shrink: 0;
}
.brand-link img { width: 34px; height: 34px; object-fit: contain; border-radius: var(--radius-sm); }
.nav-links {
  display: flex; align-items: center; gap: 20px;
  list-style: none; margin: 0; padding: 0; flex-wrap: nowrap;
}
.nav-links a {
  color: rgba(255,255,255,0.88); text-decoration: none; font-size: 0.92rem;
  font-weight: 600; white-space: nowrap; padding: 6px 0; border-bottom: 2px solid transparent;
  transition: color .15s ease, border-color .15s ease;
}
.nav-links a:hover, .nav-links a.active {
  color: var(--brand-lime); border-bottom-color: var(--brand-lime);
}
.nav-cta {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  background: var(--brand-lime); color: var(--brand-deep) !important;
  padding: 9px 16px !important; border-radius: var(--radius-md);
  font-weight: 700 !important; border-bottom: none !important; text-decoration: none;
  white-space: nowrap;
}
.nav-cta:hover { background: var(--brand-lime-soft); }
.mobile-toggle {
  display: none; background: transparent; border: 1px solid rgba(255,255,255,0.25);
  color: #FFFFFF; border-radius: var(--radius-md); width: 42px; height: 42px;
  align-items: center; justify-content: center; cursor: pointer;
}

/* Hero */
.hero {
  background: radial-gradient(circle at 80% 20%, #43108A 0%, var(--brand-deep) 65%);
  color: #FFFFFF; padding: 72px 0 80px; border-bottom: 4px solid var(--brand-lime);
}
.hero-grid {
  display: grid; grid-template-columns: 1.15fr 0.85fr; gap: 48px; align-items: stretch;
}
.kicker {
  display: block; font-family: var(--font-head); font-size: 0.78rem; font-weight: 700;
  text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 12px;
  color: var(--brand-violet); background: transparent; border: none; padding: 0;
}
.hero .kicker { color: var(--brand-lime); }
.hero h1 {
  font-family: var(--font-head); font-size: clamp(2.1rem, 4.2vw, 3.3rem);
  line-height: 1.1; margin: 0 0 18px; letter-spacing: -0.02em; font-weight: 800;
}
.hero-lead {
  font-size: 1.08rem; color: rgba(255,255,255,0.9); margin: 0 0 28px; max-width: 58ch;
}
.hero-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 32px; }
.btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 12px 22px; border-radius: var(--radius-md); font-family: var(--font-head);
  font-weight: 700; font-size: 0.95rem; text-decoration: none; cursor: pointer;
  border: 1px solid transparent; transition: transform .12s ease, background .15s ease;
}
.btn-primary { background: var(--brand-lime); color: var(--brand-deep); }
.btn-primary:hover { background: var(--brand-lime-soft); }
.btn-secondary { background: rgba(255,255,255,0.1); color: #FFFFFF; border-color: rgba(255,255,255,0.28); }
.btn-secondary:hover { background: rgba(255,255,255,0.18); }
.btn-dark { background: var(--brand-violet); color: #FFFFFF; }
.btn-dark:hover { background: var(--brand-mid); }

.stats-row {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px;
}
.stat-box {
  background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.14);
  border-radius: var(--radius-md); padding: 14px 16px;
}
.stat-num {
  font-family: var(--font-head); font-size: 1.45rem; font-weight: 800;
  color: var(--brand-lime); font-variant-numeric: tabular-nums; line-height: 1.2;
}
.stat-label { font-size: 0.82rem; color: rgba(255,255,255,0.84); margin-top: 2px; }

.hero-card {
  background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.16);
  border-radius: var(--radius-md); padding: 28px; display: flex; flex-direction: column;
  justify-content: space-between; gap: 20px; height: 100%;
}
.hero-card-top { display: flex; align-items: center; gap: 16px; }
.hero-card-top img { width: 72px; height: 72px; object-fit: contain; flex-shrink: 0; }
.hero-card h2 { font-family: var(--font-head); font-size: 1.35rem; margin: 0 0 6px; color: #FFFFFF; }
.hero-card p { margin: 0; font-size: 0.94rem; color: rgba(255,255,255,0.86); }
.hero-meta-list {
  list-style: none; padding: 16px 0 0; margin: 0; border-top: 1px solid rgba(255,255,255,0.14);
  display: grid; gap: 10px; font-size: 0.9rem; color: rgba(255,255,255,0.92);
}
.hero-meta-list li { display: flex; align-items: center; gap: 10px; }

/* Sections */
.section { padding: 72px 0; }
.section-alt { background: var(--surface-alt); }
.section-header { margin-bottom: 36px; max-width: 68ch; }
.section-header h2 {
  font-family: var(--font-head); font-size: clamp(1.6rem, 3vw, 2.25rem);
  line-height: 1.18; margin: 0 0 12px; color: var(--brand-deep); letter-spacing: -0.02em;
}
.section-header p { margin: 0; color: var(--ink-muted); font-size: 1rem; }

/* Grids & Cards */
.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
.grid-2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 24px; }
.card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-md); overflow: hidden; display: flex; flex-direction: column;
}
.card-img { width: 100%; aspect-ratio: 16/10; object-fit: cover; background: var(--surface-alt); }
.card-body { padding: 22px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
.card-body h3 {
  font-family: var(--font-head); font-size: 1.15rem; margin: 0; color: var(--brand-deep);
}
.card-body p { margin: 0; color: var(--ink-muted); font-size: 0.94rem; flex: 1; }
.card-link {
  display: inline-flex; align-items: center; gap: 6px; font-weight: 700; font-size: 0.9rem;
  color: var(--brand-violet); text-decoration: none; margin-top: 6px; min-height: 38px; padding: 6px 0;
}
.card-link:hover { text-decoration: underline; }
.badge {
  display: inline-block; font-size: 0.74rem; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.05em; padding: 3px 8px; border-radius: var(--radius-sm);
  background: var(--surface-alt); color: var(--brand-violet); width: fit-content;
}

/* Tables / Schedule */
.schedule-table {
  width: 100%; border-collapse: collapse; background: var(--surface);
  border: 1px solid var(--border); border-radius: var(--radius-md); overflow: hidden;
}
.schedule-table th, .schedule-table td {
  text-align: left; padding: 14px 18px; border-bottom: 1px solid var(--border);
  font-size: 0.95rem; vertical-align: top;
}
.schedule-table th {
  background: var(--brand-deep); color: #FFFFFF; font-family: var(--font-head);
  font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.06em;
}
.schedule-table td.time-col {
  font-family: var(--font-head); font-weight: 700; color: var(--brand-violet);
  white-space: nowrap; font-variant-numeric: tabular-nums; width: 160px;
}
.schedule-table tr:last-child td { border-bottom: none; }

/* Page Banner */
.page-hero {
  background: linear-gradient(135deg, var(--brand-deep) 0%, #380A78 100%);
  color: #FFFFFF; padding: 56px 0 60px; border-bottom: 4px solid var(--brand-lime);
}
.page-hero h1 {
  font-family: var(--font-head); font-size: clamp(1.9rem, 3.6vw, 2.75rem);
  margin: 0 0 12px; line-height: 1.15;
}
.page-hero p { margin: 0; max-width: 64ch; color: rgba(255,255,255,0.88); font-size: 1.02rem; }
.page-hero .kicker { color: var(--brand-lime); }

/* Gallery */
.gallery-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.gallery-item {
  border-radius: var(--radius-md); overflow: hidden; border: 1px solid var(--border);
  background: var(--surface); aspect-ratio: 4/3;
}
.gallery-item img { width: 100%; height: 100%; object-fit: cover; }

/* Logo Grid */
.logo-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; }
.logo-tile {
  background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius-md);
  padding: 20px; display: flex; align-items: center; justify-content: center; min-height: 110px;
}
.logo-tile img { max-height: 68px; width: auto; object-fit: contain; }

/* Form */
.form-card {
  background: var(--surface); border: 1px solid var(--border);
  border-radius: var(--radius-md); padding: 32px;
}
.form-group { margin-bottom: 18px; }
.form-group label {
  display: block; font-weight: 600; font-size: 0.9rem; margin-bottom: 6px; color: var(--brand-deep);
}
.form-group input, .form-group textarea, .form-group select {
  width: 100%; padding: 11px 14px; border: 1px solid var(--border);
  border-radius: var(--radius-md); font-family: var(--font-body); font-size: 0.95rem;
  background: #FFFFFF; color: var(--ink);
}
.form-group input:user-invalid, .form-group textarea:user-invalid { border-color: #DC2626; }

/* Footer */
.site-footer {
  background: var(--brand-deep); color: rgba(255,255,255,0.84); padding: 56px 0 32px;
  border-top: 4px solid var(--brand-lime);
}
.footer-grid { display: grid; grid-template-columns: 1.4fr 1fr 1fr; gap: 36px; margin-bottom: 36px; }
.footer-grid h3 { font-family: var(--font-head); color: #FFFFFF; font-size: 1rem; margin: 0 0 12px; }
.footer-grid ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.footer-grid a { display: inline-flex; align-items: center; min-height: 38px; padding: 4px 0; color: rgba(255,255,255,0.84); text-decoration: none; font-size: 0.92rem; }
.card-body a { display: inline-flex; align-items: center; min-height: 38px; }
.footer-grid a:hover { color: var(--brand-lime); }
.footer-bottom {
  border-top: 1px solid rgba(255,255,255,0.14); padding-top: 20px;
  display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px;
  font-size: 0.84rem; color: rgba(255,255,255,0.68);
}

@media (max-width: 960px) {
  .hero-grid, .grid-3, .footer-grid, .gallery-grid { grid-template-columns: 1fr; }
  .grid-2 { grid-template-columns: 1fr; }
  .logo-grid { grid-template-columns: repeat(2, 1fr); }
  .stats-row { grid-template-columns: repeat(3, 1fr); }
  .mobile-toggle { display: inline-flex; }
  .nav-links {
    display: none; position: absolute; top: 72px; left: 0; right: 0;
    background: var(--brand-deep); flex-direction: column; align-items: stretch;
    padding: 16px 24px 24px; gap: 12px; border-bottom: 2px solid var(--brand-lime);
  }
  .nav-links.open { display: flex; }
}
@media (max-width: 520px) {
  .stats-row { grid-template-columns: 1fr; }
}
"""

SVG_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
SVG_MENU = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" y1="6" x2="20" y2="6"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>'
SVG_CAL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B6F038" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="4" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>'
SVG_PIN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B6F038" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
SVG_USERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#B6F038" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'

NAV_ITEMS = [
    ("index.html", "Start"),
    ("programm.html", "Programm"),
    ("turnier.html", "Turnier"),
    ("sessions.html", "Sessions"),
    ("anreise.html", "Anreise"),
    ("partner.html", "Partner"),
    ("fotos.html", "Fotos"),
]

def render_page(filename, title, description, active_file, body_html):
    nav_li = []
    for href, label in NAV_ITEMS:
        cls = ' class="active"' if href == active_file else ""
        nav_li.append(f'<li><a href="{href}"{cls}>{label}</a></li>')
    nav_li.append('<li><a href="kontakt.html" class="nav-cta">Kontakt</a></li>')
    html_doc = f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <link rel="icon" href="images/krone-icon.png" type="image/png">
  <style>{COMMON_CSS}</style>
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a href="index.html" class="brand-link">
        <img src="images/krone-icon.png" alt="Weltmädchenfussballtag Krone" width="34" height="34">
        <span>Weltmädchenfussballtag</span>
      </a>
      <button type="button" class="mobile-toggle" aria-label="Menü öffnen" aria-expanded="false" onclick="var n=document.getElementById('mainNav');var o=n.classList.toggle('open');this.setAttribute('aria-expanded',o);">
        {SVG_MENU}
      </button>
      <nav aria-label="Hauptnavigation">
        <ul class="nav-links" id="mainNav">
          {''.join(nav_li)}
        </ul>
      </nav>
    </div>
  </header>

  <main>
    {body_html}
  </main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <h3>Weltmädchenfussballtag Winterthur</h3>
          <p style="margin:0 0 12px;max-width:42ch;font-size:0.92rem;">Dein Team. Dein Spiel. Der Treffpunkt für Mädchenfussball, Mitmach-Sessions, Role Models und Gleichstellung im Sport im Sportpark Deutweg in Winterthur.</p>
          <p style="margin:0;font-size:0.9rem;"><a href="https://www.instagram.com/hergame_zh/" target="_blank" rel="noopener noreferrer">Instagram: @hergame_zh</a></p>
        </div>
        <div>
          <h3>Navigation</h3>
          <ul>
            <li><a href="programm.html">Programm &amp; Zeitplan</a></li>
            <li><a href="turnier.html">Turnier &amp; Teams</a></li>
            <li><a href="sessions.html">Sessions &amp; Workshops</a></li>
            <li><a href="anreise.html">Anreise &amp; Situationsplan</a></li>
            <li><a href="partner.html">Partner:innen &amp; Team</a></li>
            <li><a href="fotos.html">Fotogalerie</a></li>
          </ul>
        </div>
        <div>
          <h3>Kontakt &amp; Rechtliches</h3>
          <ul>
            <li><a href="kontakt.html">Kontaktformular</a></li>
            <li><a href="kontakt.html#impressum">Impressum</a></li>
            <li><a href="kontakt.html#datenschutz">Datenschutz</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>&copy; 2026 Weltmädchenfussballtag Winterthur</span>
        <span>Sportpark Deutweg / WIN4, 8400 Winterthur</span>
      </div>
    </div>
  </footer>
</body>
</html>
"""
    (SITE_DIR / filename).write_text(html_doc, encoding="utf-8")

# 1. index.html
highlights = [
    ("Turniere", "images/turnier.jpg", "Regionalauswahlen RA-13, C- bis F-Juniorinnen und Inklusionsturnier auf dem Sportpark Deutweg.", "turnier.html", "Zu den Turnieren"),
    ("Fun Village", "images/fun-village.png", "Im Fun Village erwarten euch Spiel, Spass und vielseitige Mitmachangebote für alle Altersstufen.", "programm.html", "Zum Programm"),
    ("Food & Drinks", "images/food-drinks.png", "Im Bistro L'Arena sind alle herzlich willkommen. In der Foodbox der Sporthalle Stratos warten weitere Angebote.", "programm.html", "Zum Programm"),
    ("Sessions & Workshops", "images/sessions.jpg", "Weitere Sportarten entdecken und ausprobieren: Boxen, Unihockey, Handball, Eishockey und Stepptanz.", "sessions.html", "Zu den Sportarten"),
    ("Player Card", "images/player-card.png", "Foto machen, eigene Player Card erstellen lassen und eine persönliche Erinnerung mit nach Hause nehmen.", "programm.html", "Zum Programm"),
    ("Autogrammstunde", "images/autogrammstunde.jpg", "Begegnungen mit AWSL-Spielerinnen, Désirée Blanco und Spieler:innen des FC Winterthur im AXA Zelt.", "programm.html", "Zum Programm"),
    ("Goali-Trainings", "images/goalitraining.png", "Profi Goali-Training mit Kathrin Lehmann (Champions-League-Siegerin) und Ramona Armuzzi (Talentschmiedin).", "sessions.html", "Mehr erfahren"),
    ("Speed-Stacking Challenge", "images/speed-stacking.png", "Bist du schneller als Andrin Stucki? Fordere einen EM-Teilnehmer im ZKS Pavillon heraus.", "programm.html", "Zum Programm"),
    ("Forum Gleichstellung", "images/forum.png", "Das Forum «Gleichstellung im Sport» für geladene Gäste in der Rooftop-Bar des WIN4 Kubus.", "programm.html", "Zum Programm"),
]
cards_html = "\n".join(f"""
  <article class="card" data-wp-item="true">
    <img class="card-img" src="{img}" alt="{title}" width="500" height="312" loading="lazy">
    <div class="card-body">
      <h3>{title}</h3>
      <p>{desc}</p>
      <a class="card-link" href="{href}">{cta} {SVG_ARROW}</a>
    </div>
  </article>""" for title, img, desc, href, cta in highlights)

index_body = f"""
<section class="hero" id="start">
  <div class="container">
    <div class="hero-grid">
      <div>
        <span class="kicker">Weltmädchenfussballtag Winterthur</span>
        <h1>Dein Team. Dein Spiel. Was für ein Tag!</h1>
        <p class="hero-lead">Trotz Dauerregen wurde der Sportpark Deutweg in Winterthur zum Treffpunkt für rund 400 Spielerinnen und insgesamt 1'000 Besuchende. Spannende Fussballspiele, vielseitige Mitmachangebote, Begegnungen mit Vorbildern und das Forum «Gleichstellung im Sport» machten den vierten Weltmädchenfussballtag zu einem besonderen Erlebnis.</p>
        <div class="hero-actions">
          <a href="fotos.html" class="btn btn-primary">Fotogalerie entdecken {SVG_ARROW}</a>
          <a href="programm.html" class="btn btn-secondary">Programm &amp; Zeitplan</a>
        </div>
        <div class="stats-row">
          <div class="stat-box"><div class="stat-num">400+</div><div class="stat-label">Spielerinnen</div></div>
          <div class="stat-box"><div class="stat-num">1'000</div><div class="stat-label">Besuchende</div></div>
          <div class="stat-box"><div class="stat-num">4. Ausgabe</div><div class="stat-label">Winterthur</div></div>
        </div>
      </div>
      <aside class="hero-card">
        <div class="hero-card-top">
          <img src="images/krone-logo.png" alt="Weltmädchenfussballtag Logo" width="72" height="75" fetchpriority="high">
          <div>
            <h2>Herzlichen Dank!</h2>
            <p>Ein grosses Dankeschön an alle Spielerinnen, Teams, Helfenden, Besuchenden und Partner:innen für diesen unvergesslichen Tag.</p>
          </div>
        </div>
        <ul class="hero-meta-list">
          <li>{SVG_PIN}<span>Sportpark Deutweg / WIN4, 8400 Winterthur</span></li>
          <li>{SVG_CAL}<span>Turniere, Sessions &amp; Fun Village (10:00–17:00 Uhr)</span></li>
          <li>{SVG_USERS}<span>RA-13, Juniorinnen C bis F &amp; Inklusionsturnier</span></li>
        </ul>
      </aside>
    </div>
  </div>
</section>

<section class="section" id="highlights">
  <div class="container">
    <div class="section-header">
      <span class="kicker">Rund um den Weltmädchenfussballtag</span>
      <h2>Neun Highlights an einem Ort</h2>
      <p>Vom hochklassigen Regionalauswahl-Turnier über Goali-Trainings mit Champions-League-Erfahrung bis zum Fun Village und dem Forum für Gleichstellung im Sport.</p>
    </div>
    <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
      {cards_html}
    </div>
  </div>
</section>

<section class="section section-alt" id="danke">
  <div class="container">
    <div class="grid-2" style="align-items:center;">
      <div>
        <span class="kicker">Gemeinsam stark</span>
        <h2 style="font-family:var(--font-head);font-size:clamp(1.6rem,3vw,2.2rem);margin:0 0 14px;color:var(--brand-deep);">Ein herzliches Dankeschön an unsere Partner:innen</h2>
        <p style="color:var(--ink-muted);margin:0 0 22px;">Mit ihrer wertvollen Unterstützung, ihrem Engagement und ihren vielfältigen Angeboten haben unsere Sponsor:innen, Vereine, Organisationen und Mitwirkenden den vierten Weltmädchenfussballtag in Winterthur möglich gemacht.</p>
        <div style="display:flex;flex-wrap:wrap;gap:12px;">
          <a href="partner.html" class="btn btn-dark">Alle Partner:innen ansehen {SVG_ARROW}</a>
          <a href="anreise.html" class="btn" style="border-color:var(--brand-violet);color:var(--brand-violet);">Anreise &amp; Plan</a>
        </div>
      </div>
      <div style="border-radius:var(--radius-md);overflow:hidden;border:1px solid var(--border);background:var(--surface);">
        <img src="images/projektteam.png" alt="Projektteam Weltmädchenfussballtag" width="1024" height="768" loading="lazy">
      </div>
    </div>
  </div>
</section>
"""
render_page("index.html", "Weltmädchenfussballtag Winterthur | Dein Team. Dein Spiel.", "Der Weltmädchenfussballtag im Sportpark Deutweg in Winterthur: Turniere, Sessions, Workshops, Fun Village, Fotogalerie und Partner:innen.", "index.html", index_body)

# 2. programm.html
programm_body = """
<section class="page-hero">
  <div class="container">
    <span class="kicker">Tagesprogramm</span>
    <h1>Programm &amp; Zeitplan</h1>
    <p>Alle Zeiten für Turniere, Sessions, Workshops sowie Erlebnisse und Begegnungen auf dem Sportpark Deutweg und im WIN4 Winterthur.</p>
  </div>
</section>

<section class="section">
  <div class="container" style="display:grid;gap:40px;">
    <div>
      <span class="kicker">Fussball auf allen Plätzen</span>
      <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 14px;">Turniere</h2>
      <table class="schedule-table">
        <thead><tr><th>Zeit</th><th>Programm</th></tr></thead>
        <tbody>
          <tr><td class="time-col">10:00–16:30</td><td>RA-13 Regionalauswahl (Top Stars)</td></tr>
          <tr><td class="time-col">10:00–13:00</td><td>Play More Football (F- und E-Juniorinnen)</td></tr>
          <tr><td class="time-col">13:30–16:30</td><td>D7 Juniorinnen (Ambitioners)</td></tr>
          <tr><td class="time-col">13:30–17:00</td><td>C11 Juniorinnen (Ambitioners)</td></tr>
          <tr><td class="time-col">14:00–16:00</td><td>Inklusionsturnier (FC Winterthur Inklusion vs. FC St. Gallen Unified)</td></tr>
        </tbody>
      </table>
      <p style="font-size:0.88rem;color:var(--ink-muted);margin:10px 0 0;">Hinweis zu den Turnierzeiten: Bitte beachtet die jeweiligen Spielpläne. Die dort aufgeführten Zeiten sind verbindlich.</p>
    </div>

    <div>
      <span class="kicker">Ausprobieren &amp; Lernen</span>
      <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 14px;">Sessions &amp; Workshops</h2>
      <table class="schedule-table">
        <thead><tr><th>Zeit</th><th>Programm</th></tr></thead>
        <tbody>
          <tr><td class="time-col">10:00–16:00</td><td>Offene Sportarten-Sessions (Boxen, Unihockey, Handball, Eishockey)</td></tr>
          <tr><td class="time-col">13:00–14:15</td><td>Goali-Training 1 (Wiese, Sportanlage Deutweg)</td></tr>
          <tr><td class="time-col">14:30–15:45</td><td>Goali-Training 2 (Wiese, Sportanlage Deutweg)</td></tr>
          <tr><td class="time-col">14:45</td><td>Stepptanz Workshop im Fun Village (anschliessend Stepptanz-Show)</td></tr>
          <tr><td class="time-col">15:30</td><td>Stepptanz Workshop im Fun Village (anschliessend Stepptanz-Show)</td></tr>
        </tbody>
      </table>
    </div>

    <div>
      <span class="kicker">Begegnungen &amp; Highlights</span>
      <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 14px;">Erlebnis &amp; Begegnungen</h2>
      <table class="schedule-table">
        <thead><tr><th>Zeit</th><th>Programm</th></tr></thead>
        <tbody>
          <tr><td class="time-col">10:00–16:00</td><td>Fun Village &amp; Speed-Stacking Challenge im ZKS Pavillon</td></tr>
          <tr><td class="time-col">11:00–13:00</td><td>Forum «Gleichstellung im Sport» für geladene Gäste (Rooftop-Bar im WIN4 Kubus)</td></tr>
          <tr><td class="time-col">11:00–16:00</td><td>Deine persönliche Playercard im Fun Village</td></tr>
          <tr><td class="time-col">12:00–13:00</td><td>Autogrammstunde mit AWSL-Spielerinnen &amp; Désirée Blanco (ehem. UEFA-Elite-Schiedsrichterin) im AXA Zelt</td></tr>
          <tr><td class="time-col">13:30–14:30</td><td>Autogrammstunde mit Spieler:innen des FC Winterthur</td></tr>
        </tbody>
      </table>
    </div>
  </div>
</section>
"""
render_page("programm.html", "Programm & Zeitplan | Weltmädchenfussballtag Winterthur", "Tagesprogramm und Zeitplan für Turniere, Sessions, Workshops, Fun Village, Autogrammstunden und Forum am Weltmädchenfussballtag.", "programm.html", programm_body)

# 3. turnier.html
turnier_body = """
<section class="page-hero">
  <div class="container">
    <span class="kicker">Spielbetrieb</span>
    <h1>Turniere &amp; Teilnehmende Teams</h1>
    <p>Von den Regionalauswahlen RA-13 der Schweizer Fussballverbände über die Juniorinnen-Teams bis zum Inklusionsturnier auf Augenhöhe.</p>
  </div>
</section>

<section class="section">
  <div class="container" style="display:grid;gap:36px;">
    <div class="card">
      <div class="card-body">
        <span class="badge">Top Stars · RA-13</span>
        <h3>Regionalauswahlen der Schweizer Fussballverbände</h3>
        <p>Die besten Talente der Regionalauswahlen RA-13 treten gegeneinander an:</p>
        <div class="grid-2" style="margin-top:8px;">
          <ul style="margin:0;padding-left:18px;color:var(--ink-muted);">
            <li>AFV – Aargau</li>
            <li>FVBJ – Bern/Jura</li>
            <li>FVNWS – Nordwestschweiz</li>
            <li>IFV – Innerschweiz</li>
          </ul>
          <ul style="margin:0;padding-left:18px;color:var(--ink-muted);">
            <li>OFV – Ostschweiz</li>
            <li>SOFV – Solothurn</li>
            <li>FVRZ – Zürich Team Weiss</li>
            <li>FVRZ – Zürich Team Blau</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-body">
          <span class="badge">Ambitioners · C-Juniorinnen (C11)</span>
          <h3>C-Juniorinnen Teams</h3>
          <ul style="margin:0;padding-left:18px;color:var(--ink-muted);">
            <li>Girls Soccer Promotion</li>
            <li>FC Fehraltorf</li>
            <li>FC Bassersdorf / FC Niederweningen</li>
            <li>FC Blue Stars Frauen / SV Höngg</li>
          </ul>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <span class="badge">Ambitioners · D-Juniorinnen (D7)</span>
          <h3>D-Juniorinnen Teams</h3>
          <ul style="margin:0;padding-left:18px;color:var(--ink-muted);columns:2;gap:16px;">
            <li>FC Effretikon</li>
            <li>FC Albis Süd</li>
            <li>FC Tössfeld</li>
            <li>SC Seengen</li>
            <li>FC Bassersdorf</li>
            <li>FE12 GC / FC Oerlikon/Polizei</li>
            <li>SV Würenlos</li>
            <li>SV Höngg</li>
            <li>FC Wallisellen</li>
            <li>SC Veltheim a &amp; b</li>
            <li>FC Wetzikon</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="grid-2">
      <div class="card">
        <div class="card-body">
          <span class="badge">Play More Football · E- &amp; F-Juniorinnen</span>
          <h3>E- und F-Juniorinnen Teams</h3>
          <p><strong>E-Juniorinnen:</strong> FC Egg, FC Ellikon/Marthalen, FC Unterstrass, FC Zürich-Affoltern, FC Neftenbach, FC Schwamendingen, FC Dübendorf, FC Tössfeld.</p>
          <p><strong>F-Juniorinnen:</strong> FC Buchs-Dällikon, FC Effretikon, FC Dübendorf.</p>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <span class="badge">Inklusion</span>
          <h3>FC Winterthur Inklusion vs. FC St. Gallen Unified</h3>
          <p>Das Inklusionsturnier richtet sich an Menschen mit Beeinträchtigung und schafft Raum für sportliche Begegnungen auf Augenhöhe. Im Mittelpunkt stehen Teamgeist, Freude am Fussball und das gemeinsame Erlebnis, unabhängig von individuellen Voraussetzungen.</p>
        </div>
      </div>
    </div>
  </div>
</section>
"""
render_page("turnier.html", "Turnier & Teams | Weltmädchenfussballtag Winterthur", "Alle Turnierkategorien am Weltmädchenfussballtag: RA-13 Top Stars, C-, D-, E- und F-Juniorinnen sowie das Inklusionsturnier.", "turnier.html", turnier_body)

# 4. sessions.html
sessions_items = [
    ("Boxen für mehr Selbstvertrauen", "Workshops von BeReady2", "Spielerische Box-Übungen für Körpergefühl, Fokus und ein starkes Auftreten auf und neben dem Platz.", "images/sessions.jpg"),
    ("Unihockey Skills-Parcours", "Red Ants Winterthur", "Stocktechnik, Tempo und Präzision im Geschicklichkeits-Parcours der Winterthurer Unihockey-Profis.", "images/fun-village.png"),
    ("Handball Skills-Parcours", "Yellow Winterthur", "Wurf- und Fangübungen sowie koordinative Challenges direkt von Yellow Winterthur.", "images/turnier.jpg"),
    ("Eishockey-Erlebnis", "EHC Winterthur", "Mit dem realen Eishockeystock in der Hand ins Video-Game eintauchen und Zielgenauigkeit testen.", "images/speed-stacking.png"),
    ("Stepptanz Workshop & Show", "DanceStudio", "Von einem Weltmeister lernen, Rhythmus spüren und vom Tanzvirus angesteckt werden.", "images/player-card.png"),
    ("Profi Goali-Training", "Kathrin Lehmann & Ramona Armuzzi", "Spezialtraining für Torhüterinnen mit Champions-League-Siegerin Kathrin Lehmann (ka-camp.com) und Talentschmiedin Ramona Armuzzi.", "images/goalitraining.png"),
]
sessions_cards = "\n".join(f"""
  <article class="card" data-wp-item="true">
    <img class="card-img" src="{img}" alt="{t}" width="500" height="312" loading="lazy">
    <div class="card-body">
      <span class="badge">{org}</span>
      <h3>{t}</h3>
      <p>{desc}</p>
    </div>
  </article>""" for t, org, desc, img in sessions_items)

sessions_body = f"""
<section class="page-hero">
  <div class="container">
    <span class="kicker">Mitmachen &amp; Entdecken</span>
    <h1>Sessions &amp; Workshops</h1>
    <p>Coole Sportarten zum Neu entdecken und Ausprobieren: offen für alle Mädchen zwischen den Spielen oder als eigenes Highlight.</p>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
      {sessions_cards}
    </div>
  </div>
</section>
"""
render_page("sessions.html", "Sessions & Workshops | Weltmädchenfussballtag Winterthur", "Sportarten-Sessions und Workshops am Weltmädchenfussballtag: Boxen, Unihockey, Handball, Eishockey, Stepptanz und Goali-Training.", "sessions.html", sessions_body)

# 5. anreise.html
anreise_body = """
<section class="page-hero">
  <div class="container">
    <span class="kicker">So findest du uns</span>
    <h1>Anreise &amp; Situationsplan</h1>
    <p>Ob mit Zug, Bus oder Auto: Hier findest du alle wichtigen Informationen für deine Anreise zum Sportpark Deutweg / WIN4 in Winterthur.</p>
  </div>
</section>

<section class="section">
  <div class="container" style="display:grid;gap:36px;">
    <div class="grid-3">
      <div class="card">
        <div class="card-body">
          <span class="badge">Empfohlen · Zug</span>
          <h3>Anreise mit der SBB</h3>
          <p>Ab Winterthur Bahnhof mit der <strong>S12 oder S26</strong> bis zur SBB Haltestelle <strong>Grüze</strong>. Von dort sind es nur 8 Gehminuten bis zum Sportpark Deutweg.</p>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <span class="badge">Empfohlen · Bus</span>
          <h3>Anreise mit dem Stadtbus</h3>
          <p>Ab Winterthur Bahnhof mit der <strong>Buslinie 3</strong> direkt bis zur Haltestelle <strong>Scheidegg</strong>. Von dort erreichst du das Areal in wenigen Schritten.</p>
        </div>
      </div>
      <div class="card">
        <div class="card-body">
          <span class="badge">Auto &amp; Teambusse</span>
          <h3>Individualverkehr &amp; Shuttles</h3>
          <p>In der gebührenpflichtigen Tiefgarage stehen nur wenige Parkplätze zur Verfügung. Für Busse und Shuttles der Regionalauswahlen stehen reservierte Parkplätze nahe der Eishalle bereit (<strong>Grüzefeldstrasse 30, 8400 Winterthur</strong>).</p>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-body">
        <span class="kicker">Übersicht Sportareal</span>
        <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 16px;">Situationsplan WIN4 &amp; Sportpark Deutweg</h2>
        <img src="images/situationsplan.png" alt="Situationsplan WIN4 und Sportpark Deutweg Winterthur" width="1024" height="683" loading="lazy" style="border-radius:var(--radius-md);border:1px solid var(--border);">
      </div>
    </div>
  </div>
</section>
"""
render_page("anreise.html", "Anreise & Situationsplan | Weltmädchenfussballtag Winterthur", "Anreise mit ÖV (S12/S26 Grüze, Bus Linie 3 Scheidegg), Parkplätze und Situationsplan für den Sportpark Deutweg / WIN4 Winterthur.", "anreise.html", anreise_body)

# 6. partner.html
partner_body = """
<section class="page-hero">
  <div class="container">
    <span class="kicker">Gemeinsam möglich gemacht</span>
    <h1>Unsere Partner:innen &amp; Projektteam</h1>
    <p>Ein herzliches Dankeschön an alle Sponsor:innen, Verbände, Vereine, Role Models und Mitwirkenden, die den Weltmädchenfussballtag tragen.</p>
  </div>
</section>

<section class="section">
  <div class="container" style="display:grid;gap:48px;">
    <div>
      <span class="kicker">Träger &amp; Hauptsponsor:innen</span>
      <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 20px;">Offizielle Partner-Logos</h2>
      <div class="logo-grid">
        <div class="logo-tile"><img src="images/partner-fvrz.png" alt="FVRZ Logo" width="160" height="80" loading="lazy"></div>
        <div class="logo-tile"><img src="images/partner-zks.png" alt="ZKS Logo" width="160" height="80" loading="lazy"></div>
        <div class="logo-tile"><img src="images/partner-1.png" alt="Partner Logo 1" width="160" height="80" loading="lazy"></div>
        <div class="logo-tile"><img src="images/partner-5.png" alt="Partner Logo 2" width="160" height="80" loading="lazy"></div>
        <div class="logo-tile"><img src="images/partner-11.png" alt="Partner Logo 3" width="160" height="80" loading="lazy"></div>
      </div>
    </div>

    <div class="grid-3">
      <div class="card"><div class="card-body"><span class="badge">Gastronomie &amp; Anlagen</span><h3>Vor Ort</h3><p>WIN4, Bistro L'Arena, El Puck.</p></div></div>
      <div class="card"><div class="card-body"><span class="badge">Role Models &amp; Moderation</span><h3>Auf der Bühne</h3><p>Marisa Wunderlin, DuniFlex, Jasmin Barbiero (Moderation).</p></div></div>
      <div class="card"><div class="card-body"><span class="badge">Kommunikation &amp; Social Media</span><h3>Sichtbarkeit</h3><p>HER GAME, XESS, Je&amp;Mi thinking creation.</p></div></div>
      <div class="card"><div class="card-body"><span class="badge">Workshops &amp; Sessions</span><h3>Sport-Partner</h3><p>KA-CAMP, Rugby Club Winterthur, BeReady2, Red Ants, Yellow Winterthur, EHC Winterthur, DanceStudio.</p></div></div>
      <div class="card"><div class="card-body"><span class="badge">Aussteller:innen</span><h3>Im Fun Village</h3><p>FC Winterthur, Schwimmschule Winterthur, Frau Müller Magazin, Sporttreff Girls Only, IDA.</p></div></div>
    </div>

    <div class="grid-2" style="align-items:center;">
      <div>
        <span class="kicker">Wer sind wir?</span>
        <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 12px;">Unser Projektteam</h2>
        <p style="color:var(--ink-muted);margin:0;">Hinter dem Weltmädchenfussballtag steht ein engagiertes OK aus dem Schweizer Frauen- und Mädchenfussball, das jedes Jahr mit Herzblut ein unvergessliches Erlebnis für Hunderte von Mädchen auf die Beine stellt.</p>
      </div>
      <div style="border-radius:var(--radius-md);overflow:hidden;border:1px solid var(--border);">
        <img src="images/projektteam.png" alt="Projektteam Weltmädchenfussballtag" width="1024" height="768" loading="lazy">
      </div>
    </div>
  </div>
</section>
"""
render_page("partner.html", "Unsere Partner:innen & Team | Weltmädchenfussballtag Winterthur", "Alle Partner:innen, Sponsor:innen, Vereine, Aussteller:innen und das Projektteam hinter dem Weltmädchenfussballtag Winterthur.", "partner.html", partner_body)

# 7. fotos.html
gallery_items = "\n".join(f"""
  <figure class="gallery-item" style="margin:0;">
    <img src="images/moment-{i:02d}.jpg" alt="Impression Weltmädchenfussballtag Winterthur {i}" width="400" height="300" loading="lazy">
  </figure>""" for i in range(1, 10))

fotos_body = f"""
<section class="page-hero">
  <div class="container">
    <span class="kicker">Die schönsten Momente</span>
    <h1>Fotogalerie</h1>
    <p>Trotz Dauerregen wurde der Sportpark Deutweg in Winterthur zum Treffpunkt für rund 400 Spielerinnen und 1'000 Besuchende. Hier sind ausgewählte Eindrücke aus Turnier, Sessions, Fun Village und Forum.</p>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="gallery-grid">
      {gallery_items}
    </div>
  </div>
</section>
"""
render_page("fotos.html", "Fotogalerie | Weltmädchenfussballtag Winterthur", "Die schönsten Momente des vierten Weltmädchenfussballtags im Sportpark Deutweg in Winterthur.", "fotos.html", fotos_body)

# 8. kontakt.html
kontakt_body = """
<section class="page-hero">
  <div class="container">
    <span class="kicker">Kontakt &amp; Infos</span>
    <h1>Kontakt</h1>
    <p>Fragen zum Weltmädchenfussballtag, zu Partnerschaften, Teams oder Medienanfragen? Schreib uns direkt über das Formular.</p>
  </div>
</section>

<section class="section">
  <div class="container">
    <div class="grid-2" style="align-items:start;">
      <div class="form-card">
        <h2 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 18px;">Nachricht senden</h2>
        <form data-wp-lead-form="weltmaedchenfussballtag" action="/api/lead" method="POST">
          <input type="hidden" name="site" value="weltmaedchenfussballtag">
          <div class="form-group">
            <label for="name">Vor- und Nachname</label>
            <input type="text" id="name" name="name" required autocomplete="name" placeholder="Dein Name">
          </div>
          <div class="form-group">
            <label for="email">E-Mail-Adresse</label>
            <input type="email" id="email" name="email" required autocomplete="email" placeholder="name@beispiel.ch">
          </div>
          <div class="form-group">
            <label for="topic">Thema</label>
            <select id="topic" name="topic">
              <option value="Allgemeine Anfrage">Allgemeine Anfrage</option>
              <option value="Team / Turnier">Team / Turnier</option>
              <option value="Partnerschaft / Sponsoring">Partnerschaft / Sponsoring</option>
              <option value="Medien / Fotos">Medien / Fotos</option>
            </select>
          </div>
          <div class="form-group">
            <label for="message">Nachricht</label>
            <textarea id="message" name="message" rows="5" required placeholder="Wie können wir dir weiterhelfen?"></textarea>
          </div>
          <button type="submit" class="btn btn-dark" style="width:100%;">Nachricht absenden</button>
        </form>
      </div>

      <div style="display:grid;gap:24px;">
        <div class="card" id="impressum">
          <div class="card-body">
            <span class="badge">Impressum</span>
            <h3>Veranstaltungsort &amp; Organisation</h3>
            <p>Weltmädchenfussballtag Winterthur<br>Sportpark Deutweg / WIN4<br>Grüzefeldstrasse 30, 8400 Winterthur</p>
            <p>Instagram: <a href="https://www.instagram.com/hergame_zh/" target="_blank" rel="noopener noreferrer">@hergame_zh</a></p>
          </div>
        </div>
        <div class="card" id="datenschutz">
          <div class="card-body">
            <span class="badge">Datenschutz (CH-nDSG)</span>
            <h3>Datenschutzhinweis</h3>
            <p>Diese Website verzichtet auf Tracking-Cookies und externe Schriftarten-Server. Angaben aus dem Kontaktformular werden ausschliesslich zur Bearbeitung deiner Anfrage verwendet.</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</section>
"""
render_page("kontakt.html", "Kontakt & Impressum | Weltmädchenfussballtag Winterthur", "Kontaktformular, Impressum und Datenschutzhinweis zum Weltmädchenfussballtag Winterthur.", "kontakt.html", kontakt_body)

# 9. 404.html
notfound_body = """
<section class="section" style="text-align:center;padding:110px 0;">
  <div class="container">
    <span class="kicker" style="text-align:center;">Fehler 404</span>
    <h1 style="font-family:var(--font-head);color:var(--brand-deep);margin:0 0 12px;">Seite nicht gefunden</h1>
    <p style="color:var(--ink-muted);margin:0 0 24px;">Die gesuchte Seite existiert leider nicht oder wurde verschoben.</p>
    <a href="index.html" class="btn btn-dark">Zurück zur Startseite</a>
  </div>
</section>
"""
render_page("404.html", "Seite nicht gefunden | Weltmädchenfussballtag Winterthur", "404 Seite nicht gefunden.", "", notfound_body)

# company.json
company = {
    "slug": "weltmaedchenfussballtag",
    "company_name": "Weltmädchenfussballtag Winterthur",
    "domain": "weltmaedchenfussballtag.ch",
    "preview_url": "https://vorschau.fastsite.ch/weltmaedchenfussballtag/",
    "city": "Winterthur",
    "country": "CH",
    "language": "de-CH",
    "brand_color": "#32006D",
    "accent_color": "#B6F038",
    "preview_safe_mode": True
}
(SITE_DIR / "company.json").write_text(json.dumps(company, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
print("BUILT preview-weltmaedchenfussballtag (9 HTML pages + company.json)")
