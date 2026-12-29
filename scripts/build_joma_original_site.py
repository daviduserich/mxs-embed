#!/usr/bin/env python3
"""
build_joma_original_site.py
Kanonischer Generator & Syncer fuer preview-joma-original (14 Seiten, 1:1 Original-Uebernahme).
One obvious writer fuer:
  - 1-Zeilen-Desktop-Header mit 2-Spalten-Mega-Dropdowns (Privatkunden / Geschaeftskunden)
  - Scrollbarer Mobile-Drawer (#UI-13)
  - Footer mit direkten .html-Links
  - Bereinigtes Logo-alt ("JOMA Solar GmbH Wettingen – Offizielles Logo")
  - Einheitliches /api/lead-submit Formular-JS (r.ok check, submitting-Lock, 0 Auto-Retry, finally-Unlock,
    preview_safe_mode: true, skip_whatsapp_live: true)
  - Click-to-Play Vimeo-Facade (1189667227?dnt=1&autoplay=1, 0 Initial-Requests)
  - 6 neue flache Unterseiten + 4 ausgebaute Seiten (privatkunden, gewerbekunden, jobs, datenschutz)
  - Chirurgisches Patching von index.html, referenzen.html, team.html, impressum.html
"""
import html as htmllib
import json
import re
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
SITE_DIR = BASE_DIR / "preview-joma-original"

LOGO_ALT = "JOMA Solar GmbH Wettingen – Offizielles Logo"

EXTRA_CSS = """/* joma-1to1-ext-css-start */
.nav-item {
  position: relative;
  display: inline-flex;
  align-items: center;
}
.nav-trigger {
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 500;
  color: #F4F4F5;
  background: transparent;
  border: 0;
  border-bottom: 2px solid transparent;
  white-space: nowrap;
  padding: 8px 10px;
  min-height: 40px;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  border-radius: 4px 4px 0 0;
  transition: color 0.16s ease, background-color 0.16s ease, border-color 0.16s ease;
}
.nav-trigger:hover,
.nav-trigger.active,
.nav-item.is-open .nav-trigger {
  color: #FFFFFF;
  border-bottom-color: var(--accent);
}
.nav-item.is-open .nav-trigger {
  background: rgba(255, 255, 255, 0.08);
  border-radius: 4px;
}
.nav-trigger svg {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
  transition: transform 0.18s ease;
}
.nav-item:hover .nav-trigger svg,
.nav-item:focus-within .nav-trigger svg,
.nav-item.is-open .nav-trigger svg {
  transform: rotate(180deg);
}
.nav-mega {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 950;
  width: 560px;
  max-width: min(560px, calc(100vw - 48px));
  padding-top: 10px;
}
.nav-mega--right {
  left: auto;
  right: 0;
}
.nav-mega-panel {
  background: #242420;
  color: #FFFFFF;
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 8px;
  box-shadow: 0 24px 52px rgba(0, 0, 0, 0.45);
  padding: 24px 26px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
  white-space: normal;
}
.nav-item:hover .nav-mega,
.nav-item:focus-within .nav-mega,
.nav-item.is-open .nav-mega {
  display: block;
}
.nav-mega-col-title {
  display: block;
  font-family: var(--font-head);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #A8A8A0;
  margin-bottom: 14px;
}
.nav-mega-link {
  display: block;
  padding: 10px 10px;
  margin: 0 -10px 6px -10px;
  border-radius: 4px;
  white-space: normal;
  transition: background-color 0.14s ease;
}
.nav-mega-link:last-child {
  margin-bottom: 0;
}
.nav-mega-link:hover,
.nav-mega-link.active {
  background: rgba(245, 121, 59, 0.14);
}
.nav-mega-link strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #FFFFFF;
  line-height: 1.3;
  margin-bottom: 3px;
}
.nav-mega-link span {
  display: block;
  font-size: 13px;
  color: #D4D4CE;
  line-height: 1.4;
}
.nav-mega-link.active strong {
  color: #FF945E;
}
.mobile-drawer {
  max-height: calc(100dvh - 68px);
  overflow-y: auto;
  -webkit-overflow-scrolling: touch;
  padding-bottom: 32px;
}
.mob-group-label {
  display: block;
  font-family: var(--font-head);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #A1A1AA;
  padding: 14px 4px 6px 4px;
}
.mob-sublink {
  padding-left: 14px !important;
  font-size: 15px !important;
  color: #E4E4E7 !important;
}
.desktop-nav {
  gap: 16px;
}
/* Click-to-Play Vimeo Facade */
.wp-video-facade {
  position: relative;
  display: block;
  width: 100%;
  aspect-ratio: 16 / 9;
  border-radius: 8px;
  overflow: hidden;
  background: #0F1012;
  border: 1px solid rgba(255, 255, 255, 0.14);
}
.wp-video-facade > img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.wp-video-facade-btn {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: rgba(12, 13, 16, 0.34);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #FFFFFF;
  font-family: var(--font-body);
  transition: background-color 0.18s ease;
}
.wp-video-facade-btn:hover {
  background: rgba(12, 13, 16, 0.5);
}
.wp-video-play-circle {
  width: 68px;
  height: 68px;
  border-radius: 8px;
  background: var(--accent);
  color: #121212;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35);
}
.wp-video-facade-label {
  font-size: 13px;
  font-weight: 600;
  background: rgba(12, 13, 16, 0.78);
  padding: 5px 10px;
  border-radius: 4px;
}
.wp-video-facade iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
}
/* Ref video banner inside referenzen.html */
.ref-video-showcase {
  margin-top: 40px;
  background: #1B1B1B;
  color: #FFFFFF;
  border-radius: 8px;
  padding: 28px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
  gap: 28px;
  align-items: center;
}
.ref-video-showcase h3 {
  font-family: var(--font-head);
  font-size: 24px;
  font-weight: 700;
  line-height: 1.25;
  margin: 8px 0 12px;
  color: #FFFFFF;
}
.ref-video-showcase p {
  color: #D4D4D8;
  font-size: 15px;
  line-height: 1.6;
}
/* Subpage utility layout blocks */
.feature-card-grid-2 {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 22px;
}
.feature-card-grid-3 {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 22px;
}
.feature-card-box {
  background: #FFFFFF;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.feature-card-box--dark {
  background: #1B1B1B;
  border-color: rgba(255, 255, 255, 0.14);
  color: #FFFFFF;
}
.feature-card-box h3 {
  font-family: var(--font-head);
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  color: #121212;
}
.feature-card-box--dark h3 {
  color: #FFFFFF;
}
.feature-card-box p {
  font-size: 15px;
  line-height: 1.6;
  color: #4B5563;
}
.feature-card-box--dark p {
  color: #D4D4D8;
}
.more-solutions-card {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 12px;
  background: #FFFFFF;
  border: 1px solid #E5E7EB;
  border-radius: 8px;
  padding: 24px;
  transition: border-color 0.16s ease, box-shadow 0.16s ease;
}
.more-solutions-card:hover {
  border-color: var(--accent);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.06);
}
.more-solutions-card h3 {
  font-family: var(--font-head);
  font-size: 19px;
  font-weight: 700;
  color: #121212;
  margin-bottom: 6px;
}
.more-solutions-card p {
  font-size: 15px;
  color: #4B5563;
  line-height: 1.55;
}
.more-solutions-cta {
  font-size: 14px;
  font-weight: 700;
  color: #B84910;
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.sub-bullet-list {
  list-style: none;
  display: grid;
  gap: 12px;
  margin-top: 14px;
}
.sub-bullet-list li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 15px;
  color: #374151;
  background: #F9FAFB;
  border: 1px solid #E5E7EB;
  border-radius: 4px;
  padding: 12px 14px;
}
.sub-bullet-list svg {
  width: 18px;
  height: 18px;
  color: var(--accent);
  flex-shrink: 0;
  margin-top: 3px;
}
.jobs-upload-note {
  background: #F4F4F5;
  border: 1px solid #E5E7EB;
  border-left: 3px solid var(--accent);
  border-radius: 4px;
  padding: 14px 16px;
  font-size: 14px;
  line-height: 1.55;
  color: #374151;
}
.jobs-upload-note a {
  color: #B84910;
  font-weight: 600;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.jobs-contact-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.3fr);
  gap: 32px;
  align-items: start;
}
.jobs-info-card {
  background: #121212;
  color: #FFFFFF;
  border-radius: 8px;
  padding: 28px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.jobs-info-card h3 {
  font-family: var(--font-head);
  font-size: 20px;
  font-weight: 700;
  color: #FFFFFF;
}
.jobs-info-card p, .jobs-info-card a {
  color: #E4E4E7;
  font-size: 15px;
  line-height: 1.6;
}
.jobs-info-card a:hover {
  color: #FFFFFF;
  text-decoration: underline;
}
.legal-article {
  max-width: 820px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}
.legal-article h2 {
  font-family: var(--font-head);
  font-size: 22px;
  font-weight: 700;
  color: #121212;
  margin-bottom: 6px;
}
.legal-article p, .legal-article li {
  font-size: 15px;
  line-height: 1.7;
  color: #374151;
}
.legal-article ul {
  padding-left: 20px;
  display: grid;
  gap: 6px;
  margin-top: 8px;
}
@media (min-width: 901px) {
  .split-grid {
    align-items: stretch;
  }
  .split-content {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }
  .split-media {
    height: 100%;
    display: flex;
    flex-direction: column;
  }
  .split-media > img {
    width: 100%;
    height: 100%;
    flex: 1 1 auto;
    object-fit: cover;
  }
  .sub-bullet-list {
    margin-top: auto;
    padding-top: 14px;
    gap: 12px;
  }
}
.jobs-info-card a {
  display: inline-flex;
  align-items: center;
  min-height: 36px;
  padding: 4px 0;
}
.jobs-upload-note a,
.legal-article a {
  display: inline-block;
  padding: 6px 2px;
  min-height: 32px;
  line-height: 1.4;
}
@media (max-width: 1024px) {
  .desktop-nav {
    gap: 10px;
  }
  .nav-trigger, .nav-link {
    font-size: 14px;
    padding-left: 6px;
    padding-right: 6px;
  }
  .nav-mega {
    width: 480px;
    max-width: calc(100vw - 32px);
  }
}
@media (max-width: 900px) {
  .ref-video-showcase,
  .jobs-contact-grid,
  .feature-card-grid-3,
  .feature-card-grid-2 {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 767px) {
  .ref-video-showcase {
    padding: 20px;
  }
  .jobs-info-card {
    padding: 22px;
  }
}
/* === JOMA Neue Farbwelt (Jenny: #121212 / #3B3B36 / #F5793B / #FFFFFF) === */
:root {
  --bg-dark: #121212;
  --bg-dark-card: #2A2A26;
  --surface-card: #3B3B36;
  --bg-light: #FFFFFF;
  --bg-alt: #F5F4F0;
  --accent: #F5793B;
  --accent-hover: #E06224;
  --accent-ink: #121212;
  --accent-link: #B84910;
  --accent-on-dark: #FF945E;
}
::selection {
  background: var(--accent);
  color: var(--accent-ink);
}
.btn-primary {
  background: var(--accent);
  color: var(--accent-ink);
}
.btn-primary:hover {
  background: var(--accent-hover);
  color: #FFFFFF;
}
.hero-h1 {
  text-shadow: 3px 3px 0 #F5793B;
}
.section-dark .section-kicker,
.page-hero .section-kicker,
.hero-section .section-kicker,
.footer-links a:hover,
.social-btn:hover {
  color: #FF945E;
}
.nav-mega {
  white-space: normal;
}
/* Harmonized #3B3B36 content/reference/feature/solution cards */
.card:not(.logo-tile):not(.contact-panel):not(.faq-item),
.feature-card-box:not(.feature-card-box--dark),
.more-solutions-card {
  background: var(--surface-card);
  border: 1px solid rgba(255, 255, 255, 0.14);
  color: #FFFFFF;
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) h3,
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) h4,
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) .card-meta-val,
.feature-card-box h3,
.more-solutions-card h3 {
  color: #FFFFFF;
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) p,
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) li,
.feature-card-box p,
.more-solutions-card p {
  color: #E4E4DF;
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) .card-meta-grid {
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.16);
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) .card-meta-lbl {
  color: #C8C8C0;
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) .section-kicker,
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) a:not(.btn):not(.btn-primary):not(.btn-outline-light),
.feature-card-box .section-kicker,
.feature-card-box a:not(.btn):not(.btn-primary):not(.btn-outline-light),
.more-solutions-card .section-kicker,
.bento-card .section-kicker,
.card-dark .section-kicker,
.jobs-info-card .section-kicker,
.ref-video-showcase .section-kicker,
.more-solutions-cta {
  color: #FF945E;
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) .btn-outline-light,
.feature-card-box .btn-outline-light,
.page-hero .btn-outline-light,
.hero-section .btn-outline-light,
.section-dark .btn-outline-light {
  background: transparent;
  color: #FFFFFF;
  border-color: rgba(255, 255, 255, 0.36);
}
.card:not(.logo-tile):not(.contact-panel):not(.faq-item) .btn-outline-light:hover,
.feature-card-box .btn-outline-light:hover,
.page-hero .btn-outline-light:hover,
.hero-section .btn-outline-light:hover,
.section-dark .btn-outline-light:hover {
  background: rgba(255, 255, 255, 0.10);
  border-color: #FFFFFF;
}
.more-solutions-card:hover {
  border-color: #F5793B;
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.22);
}
/* Dark-section cards harmonized to #2A2A26 */
.bento-card,
.card-dark,
.feature-card-box--dark,
.ref-video-showcase,
.jobs-info-card {
  background: var(--bg-dark-card);
  border-color: rgba(255, 255, 255, 0.14);
}
.bento-card h3,
.bento-card h4,
.card-dark h3,
.card-dark h4,
.feature-card-box--dark h3,
.ref-video-showcase h3,
.jobs-info-card h3 {
  color: #FFFFFF;
}
.bento-card p,
.bento-card li,
.card-dark p,
.feature-card-box--dark p,
.ref-video-showcase p,
.jobs-info-card p {
  color: #E4E4DF;
}
/* Keep bright functional surfaces clean */
.logo-tile,
.contact-panel,
.faq-item {
  background: #FFFFFF;
  color: #121212;
  border-color: #E5E7EB;
}
.contact-panel h2,
.contact-panel h3,
.contact-panel label,
.faq-item summary {
  color: #121212;
}
.contact-panel p,
.faq-item p {
  color: #4B5563;
}
/* Google Reviews widget token harmony (referenzen.html) */
.wp-gr-column {
  --wp-gr-accent-on-light: #B84910;
  --wp-gr-accent-on-light-hover: #96390A;
  --wp-gr-star-on-dark: #F5793B;
}
/* joma-1to1-ext-css-end */"""

PRIVAT_PAGES = {"privatkunden.html", "batteriespeicher.html", "vorgehen.html", "serviceversprechen.html"}
GEWERBE_PAGES = {"gewerbekunden.html", "gewerbe-speicher.html", "grossanlagen.html", "contracting.html"}

CHECK_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>'
ARROW_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
CHEVRON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'
PLAY_SVG = '<svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'


def build_header(active_page: str) -> str:
    def cls(target: str) -> str:
        return "nav-link active" if active_page == target else "nav-link"

    def mcls(target: str) -> str:
        return "nav-mega-link active" if active_page == target else "nav-mega-link"

    priv_active = " active" if active_page in PRIVAT_PAGES else ""
    gew_active = " active" if active_page in GEWERBE_PAGES else ""

    return f"""<header class="site-header">
    <div class="header-inner">
      <a href="index.html" class="brand-link" aria-label="JOMA Solar GmbH Startseite">
        <img src="images/logo.svg" alt="{LOGO_ALT}" class="brand-logo" data-slot="brand_logo" decoding="async">
      </a>
      <nav class="desktop-nav" aria-label="Hauptnavigation">
        <div class="nav-item" data-mega-item="privat">
          <button type="button" class="nav-trigger{priv_active}" aria-expanded="false" aria-haspopup="true" aria-controls="megaPrivat">
            <span>Privatkunden</span>{CHEVRON_SVG}
          </button>
          <div class="nav-mega" id="megaPrivat" role="region" aria-label="Unterseiten Privatkunden">
            <div class="nav-mega-panel">
              <div>
                <span class="nav-mega-col-title">Lösungen</span>
                <a href="privatkunden.html" class="{mcls('privatkunden.html')}">
                  <strong>Solaranlage für EFH / MFH</strong>
                  <span>Individuell geplant. Hochwertig umgesetzt.</span>
                </a>
                <a href="batteriespeicher.html" class="{mcls('batteriespeicher.html')}">
                  <strong>Batteriespeicher</strong>
                  <span>Mehr Eigenverbrauch. Mehr Unabhängigkeit.</span>
                </a>
              </div>
              <div>
                <span class="nav-mega-col-title">Ablauf &amp; Qualität</span>
                <a href="vorgehen.html" class="{mcls('vorgehen.html')}">
                  <strong>Unser Vorgehen</strong>
                  <span>So begleiten wir Ihr Projekt.</span>
                </a>
                <a href="serviceversprechen.html" class="{mcls('serviceversprechen.html')}">
                  <strong>Qualität &amp; Serviceversprechen</strong>
                  <span>Qualität, auf die Sie zählen können.</span>
                </a>
              </div>
            </div>
          </div>
        </div>
        <div class="nav-item" data-mega-item="gewerbe">
          <button type="button" class="nav-trigger{gew_active}" aria-expanded="false" aria-haspopup="true" aria-controls="megaGewerbe">
            <span>Geschäftskunden</span>{CHEVRON_SVG}
          </button>
          <div class="nav-mega nav-mega--right" id="megaGewerbe" role="region" aria-label="Unterseiten Geschäftskunden">
            <div class="nav-mega-panel">
              <div>
                <span class="nav-mega-col-title">Gewerbelösungen</span>
                <a href="gewerbekunden.html" class="{mcls('gewerbekunden.html')}">
                  <strong>Solarlösungen für Gewerbe</strong>
                  <span>Effiziente Lösungen für Unternehmen.</span>
                </a>
                <a href="gewerbe-speicher.html" class="{mcls('gewerbe-speicher.html')}">
                  <strong>Batteriespeicher &amp; Eigenverbrauch</strong>
                  <span>Strom optimal selbst nutzen.</span>
                </a>
                <a href="grossanlagen.html" class="{mcls('grossanlagen.html')}">
                  <strong>Grossanlagen</strong>
                  <span>Strukturiert geplant. Zuverlässig umgesetzt.</span>
                </a>
              </div>
              <div>
                <span class="nav-mega-col-title">Energielösungen</span>
                <a href="contracting.html" class="{mcls('contracting.html')}">
                  <strong>Contracting Modell</strong>
                  <span>Individuelle Modelle für Ihr Unternehmen</span>
                </a>
              </div>
            </div>
          </div>
        </div>
        <a href="referenzen.html" class="{cls('referenzen.html')}">Referenzen</a>
        <a href="team.html" class="{cls('team.html')}">Team</a>
        <a href="jobs.html" class="{cls('jobs.html')}">Jobs</a>
        <a href="index.html#kontakt" class="nav-link">Kontakt</a>
      </nav>
      <div class="header-actions">
        <a href="index.html#kontakt" class="btn btn-primary">Beratung anfordern</a>
      </div>
      <button type="button" class="nav-burger" id="navBurger" aria-label="Menü öffnen" aria-expanded="false" aria-controls="mobileDrawer">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>
      </button>
    </div>
  </header>"""


def build_drawer() -> str:
    return """<div class="mobile-drawer" id="mobileDrawer">
    <span class="mob-group-label">Privatkunden</span>
    <a href="privatkunden.html" class="mob-link mob-sublink">Solaranlage für EFH / MFH</a>
    <a href="batteriespeicher.html" class="mob-link mob-sublink">Batteriespeicher</a>
    <a href="vorgehen.html" class="mob-link mob-sublink">Unser Vorgehen</a>
    <a href="serviceversprechen.html" class="mob-link mob-sublink">Qualität &amp; Serviceversprechen</a>
    <span class="mob-group-label">Geschäftskunden</span>
    <a href="gewerbekunden.html" class="mob-link mob-sublink">Solarlösungen für Gewerbe</a>
    <a href="gewerbe-speicher.html" class="mob-link mob-sublink">Batteriespeicher &amp; Eigenverbrauch</a>
    <a href="grossanlagen.html" class="mob-link mob-sublink">Grossanlagen</a>
    <a href="contracting.html" class="mob-link mob-sublink">Contracting Modell</a>
    <a href="referenzen.html" class="mob-link">Referenzen</a>
    <a href="team.html" class="mob-link">Team</a>
    <a href="jobs.html" class="mob-link">Jobs</a>
    <a href="index.html#kontakt" class="mob-link">Kontakt</a>
    <a href="index.html#kontakt" class="btn btn-primary mob-cta">Beratung anfordern</a>
  </div>"""


def build_footer() -> str:
    return f"""<footer class="site-footer">
    <div class="wrap">
      <div class="footer-grid">
        <div class="footer-col">
          <h4>Privatkunden</h4>
          <div class="footer-links">
            <a href="privatkunden.html">Solaranlage für EFH / MFH</a>
            <a href="batteriespeicher.html">Batteriespeicher</a>
            <a href="vorgehen.html">Unser Vorgehen</a>
            <a href="serviceversprechen.html">Qualität &amp; Serviceversprechen</a>
            <a href="referenzen.html">Referenzen</a>
          </div>
        </div>
        <div class="footer-col">
          <h4>Geschäftskunden</h4>
          <div class="footer-links">
            <a href="gewerbekunden.html">Gewerbeanlagen</a>
            <a href="gewerbe-speicher.html">Speicher &amp; Eigenverbrauch</a>
            <a href="grossanlagen.html">Grossanlagen</a>
            <a href="contracting.html">Contracting Modell</a>
          </div>
        </div>
        <div class="footer-col">
          <h4>Unternehmen</h4>
          <div class="footer-links">
            <a href="team.html">Team</a>
            <a href="jobs.html">Jobs</a>
            <a href="index.html#kontakt">Kontakt</a>
          </div>
        </div>
        <div class="footer-brand-box">
          <img src="images/logo.svg" alt="{LOGO_ALT}" class="brand-logo" style="align-self:flex-start;" loading="lazy" decoding="async">
          <div data-slot="footer_company"><strong>JOMA Solar GmbH</strong><br>Tägerhardstrasse 90<br>5430 Wettingen</div>
          <a href="tel:+41565589867" data-slot="phone">+41 56 558 98 67</a>
          <a href="mailto:info@joma-solar.ch" data-slot="email">info@joma-solar.ch</a>
        </div>
      </div>
      <div class="footer-bottom">
        <div class="footer-legal">
          <span data-slot="footer_copyright">© 2026 JOMA Solar GmbH</span>
          <a href="datenschutz.html">Datenschutzerklärung</a>
          <a href="impressum.html">Impressum</a>
        </div>
        <div class="footer-socials">
          <a href="https://www.facebook.com/profile.php?id=61557713833298" target="_blank" rel="noopener noreferrer" class="social-btn" aria-label="JOMA Solar auf Facebook"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a>
          <a href="https://www.instagram.com/joma_solar/" target="_blank" rel="noopener noreferrer" class="social-btn" aria-label="JOMA Solar auf Instagram"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg></a>
          <a href="https://www.linkedin.com/company/joma-solar-gmbh/posts/?feedView=all" target="_blank" rel="noopener noreferrer" class="social-btn" aria-label="JOMA Solar auf LinkedIn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg></a>
        </div>
      </div>
    </div>
  </footer>"""


SHARED_JS = """<script id="joma-site-js">
    (function() {
      var burger = document.getElementById('navBurger');
      var drawer = document.getElementById('mobileDrawer');
      function closeDrawer() {
        if (drawer) drawer.classList.remove('open');
        if (burger) burger.setAttribute('aria-expanded', 'false');
      }
      if (burger && drawer) {
        burger.addEventListener('click', function() {
          var open = drawer.classList.toggle('open');
          burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        drawer.querySelectorAll('a').forEach(function(a) {
          a.addEventListener('click', closeDrawer);
        });
      }

      var megaItems = Array.prototype.slice.call(document.querySelectorAll('[data-mega-item]'));
      function closeAllMegas(except) {
        megaItems.forEach(function(item) {
          if (item === except) return;
          item.classList.remove('is-open');
          var t = item.querySelector('.nav-trigger');
          if (t) t.setAttribute('aria-expanded', 'false');
        });
      }
      megaItems.forEach(function(item) {
        var trigger = item.querySelector('.nav-trigger');
        if (!trigger) return;
        trigger.addEventListener('click', function(ev) {
          ev.preventDefault();
          ev.stopPropagation();
          var willOpen = !item.classList.contains('is-open');
          closeAllMegas(item);
          item.classList.toggle('is-open', willOpen);
          trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        });
      });
      document.addEventListener('click', function(ev) {
        var insideMega = ev.target && ev.target.closest && ev.target.closest('[data-mega-item]');
        if (!insideMega) closeAllMegas(null);
      });
      document.addEventListener('keydown', function(ev) {
        if (ev.key === 'Escape') {
          closeAllMegas(null);
          closeDrawer();
          if (document.activeElement && document.activeElement.blur) {
            var inMega = document.activeElement.closest && document.activeElement.closest('[data-mega-item]');
            if (inMega) document.activeElement.blur();
          }
        }
      });

      /* Click-to-Play Vimeo Facade (0 Drittdomain-Requests beim Laden) */
      document.querySelectorAll('[data-vimeo-facade]').forEach(function(box) {
        var btn = box.querySelector('.wp-video-facade-btn');
        var vid = box.getAttribute('data-vimeo-facade');
        var title = box.getAttribute('data-vimeo-title') || 'Video abspielen';
        if (!btn || !vid) return;
        btn.addEventListener('click', function() {
          if (box.getAttribute('data-vimeo-loaded') === '1') return;
          box.setAttribute('data-vimeo-loaded', '1');
          var ifr = document.createElement('iframe');
          ifr.src = 'https://player.vimeo.com/video/' + encodeURIComponent(vid) + '?dnt=1&autoplay=1&title=0&byline=0&portrait=0';
          ifr.title = title;
          ifr.allow = 'autoplay; fullscreen; picture-in-picture';
          ifr.setAttribute('allowfullscreen', '');
          ifr.loading = 'eager';
          box.innerHTML = '';
          box.appendChild(ifr);
        });
      });

      if (window.location.search.indexOf('embed=true') !== -1) {
        document.body.classList.remove('has-sticky-bar');
      }
    })();

    function wpSelectTopic(topic, btn) {
      var inp = document.getElementById('wpSelectedTopic');
      if (inp) inp.value = topic;
      var btns = document.querySelectorAll('.topic-btn');
      for (var i = 0; i < btns.length; i++) {
        btns[i].classList.remove('selected');
      }
      if (btn) btn.classList.add('selected');
    }

    function wpGoStep(step) {
      var panes = document.querySelectorAll('.wp-step-pane');
      var pills = document.querySelectorAll('.wp-step-pill');
      for (var i = 0; i < panes.length; i++) {
        panes[i].classList.toggle('active', panes[i].getAttribute('data-step') === String(step));
      }
      for (var j = 0; j < pills.length; j++) {
        pills[j].classList.toggle('active', pills[j].getAttribute('data-step-btn') === String(step));
      }
    }

    function wpUpdatePlzBadge() {
      var locEl = document.getElementById('contactLoc');
      var badge = document.getElementById('wpPlzBadge');
      if (!locEl || !badge) return;
      var val = (locEl.value || '').trim();
      var m = val.match(/^(\\d{4})/);
      if (m) {
        var p = m[1].charAt(0);
        if (['4','5','6','8'].indexOf(p) !== -1) {
          badge.textContent = 'Direkt im JOMA Einsatzgebiet (Aargau & Umgebung)';
          badge.classList.add('visible');
          return;
        }
      }
      badge.classList.remove('visible');
    }

    (function() {
      var nameEl = document.getElementById('contactName');
      if (nameEl) {
        var contactForm = nameEl.closest('form');
        var locEl = document.getElementById('contactLoc');
        if (locEl) locEl.addEventListener('input', wpUpdatePlzBadge);
        var contactSubmitting = false;
        window.wpSubmitContactForm = function(ev) {
          if (ev && ev.preventDefault) ev.preventDefault();
          if (contactSubmitting) return false;
          var errBox = document.getElementById('wpFormErr');
          var okBox = document.getElementById('wpFormOk');
          if (errBox) { errBox.className = 'form-feedback'; errBox.textContent = ''; }
          if (okBox) { okBox.className = 'form-feedback'; okBox.textContent = ''; }

          var name = ((document.getElementById('contactName') || {}).value || '').trim();
          var email = ((document.getElementById('contactEmail') || {}).value || '').trim();
          var phone = ((document.getElementById('contactPhone') || {}).value || '').trim();
          var street = ((document.getElementById('contactStreet') || {}).value || '').trim();
          var loc = ((document.getElementById('contactLoc') || {}).value || '').trim();
          var msg = ((document.getElementById('contactMessage') || {}).value || '').trim();
          var topic = ((document.getElementById('wpSelectedTopic') || {}).value || 'Solaranlage & Batteriespeicher (EFH)');
          var consent = document.getElementById('contactConsent');

          if (!name || !email || (consent && !consent.checked)) {
            if (document.getElementById('wpStep3')) wpGoStep(3);
            if (errBox) {
              errBox.textContent = 'Bitte füllen Sie Name, E-Mail-Adresse und die Datenschutz-Bestätigung aus.';
              errBox.className = 'form-feedback err';
            }
            return false;
          }

          var btn = document.getElementById('wpSubmitBtn');
          contactSubmitting = true;
          if (btn) btn.disabled = true;

          fetch('/api/lead-submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              client_slug: 'joma-original',
              preview_safe_mode: true,
              skip_whatsapp_live: true,
              name: name,
              email: email,
              phone: phone,
              street: street,
              location: loc,
              topic: topic,
              sparte: topic,
              message: msg
            })
          })
          .then(function(r) {
            return r.json().catch(function() { return {}; }).then(function(data) {
              if (!r.ok || (data && data.ok === false)) {
                throw new Error((data && (data.error || data.message)) || ('HTTP ' + r.status));
              }
              return data;
            });
          })
          .then(function() {
            if (okBox) {
              okBox.textContent = 'Vielen Dank. Ihre unverbindliche Anfrage wurde sicher im Vorschau-Modus erfasst.';
              okBox.className = 'form-feedback ok';
            }
            if (contactForm && contactForm.reset) contactForm.reset();
            wpUpdatePlzBadge();
          })
          .catch(function() {
            if (errBox) {
              errBox.textContent = 'Der Versand konnte gerade nicht abgeschlossen werden. Bitte versuchen Sie es in einem Moment erneut oder schreiben Sie an info@joma-solar.ch.';
              errBox.className = 'form-feedback err';
            }
          })
          .finally(function() {
            contactSubmitting = false;
            if (btn) btn.disabled = false;
          });
          return false;
        };
        if (contactForm) {
          contactForm.addEventListener('submit', window.wpSubmitContactForm);
        }
      }

      /* Spontanbewerbungs-Formular auf jobs.html */
      var jobForm = document.getElementById('jomaJobForm');
      if (jobForm) {
        var jobSubmitting = false;
        jobForm.addEventListener('submit', function(ev) {
          ev.preventDefault();
          if (jobSubmitting) return;
          var errBox = document.getElementById('jobFormErr');
          var okBox = document.getElementById('jobFormOk');
          if (errBox) { errBox.className = 'form-feedback'; errBox.textContent = ''; }
          if (okBox) { okBox.className = 'form-feedback'; okBox.textContent = ''; }

          var role = ((document.getElementById('jobRole') || {}).value || 'Spontanbewerbung').trim();
          var first = ((document.getElementById('jobFirstName') || {}).value || '').trim();
          var last = ((document.getElementById('jobLastName') || {}).value || '').trim();
          var email = ((document.getElementById('jobEmail') || {}).value || '').trim();
          var phone = ((document.getElementById('jobPhone') || {}).value || '').trim();
          var city = ((document.getElementById('jobCity') || {}).value || '').trim();
          var workload = ((document.getElementById('jobWorkload') || {}).value || '').trim();
          var startDate = ((document.getElementById('jobStart') || {}).value || '').trim();
          var license = ((document.getElementById('jobLicense') || {}).value || '').trim();
          var msg = ((document.getElementById('jobMessage') || {}).value || '').trim();
          var consent = document.getElementById('jobConsent');
          var fullName = (first + ' ' + last).trim();

          if (!first || !last || !email || !phone || (consent && !consent.checked)) {
            if (errBox) {
              errBox.textContent = 'Bitte fülle Vorname, Nachname, E-Mail, Telefon und die Datenschutz-Bestätigung aus.';
              errBox.className = 'form-feedback err';
            }
            return;
          }

          var btn = document.getElementById('jobSubmitBtn');
          jobSubmitting = true;
          if (btn) btn.disabled = true;

          fetch('/api/lead-submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              client_slug: 'joma-original',
              category: 'Bewerbung',
              sparte: role,
              preview_safe_mode: true,
              skip_whatsapp_live: true,
              name: fullName,
              email: email,
              phone: phone,
              city: city,
              location: city,
              message: msg,
              extra_fields: {
                bewerbung_als: role,
                pensum: workload,
                eintritt: startDate,
                fuehrerausweis: license
              }
            })
          })
          .then(function(r) {
            return r.json().catch(function() { return {}; }).then(function(data) {
              if (!r.ok || (data && data.ok === false)) {
                throw new Error((data && (data.error || data.message)) || ('HTTP ' + r.status));
              }
              return data;
            });
          })
          .then(function() {
            if (okBox) {
              okBox.textContent = 'Vielen Dank für deine Bewerbung. Wir haben deine Angaben erhalten (Vorschau-Modus) und melden uns persönlich bei dir. Bitte sende Lebenslauf und Zeugnisse direkt per E-Mail an info@joma-solar.ch.';
              okBox.className = 'form-feedback ok';
            }
            jobForm.reset();
          })
          .catch(function() {
            if (errBox) {
              errBox.textContent = 'Es ist ein Fehler aufgetreten. Bitte prüfe deine Angaben und versuche es nochmals oder sende deine Bewerbung direkt an info@joma-solar.ch.';
              errBox.className = 'form-feedback err';
            }
          })
          .finally(function() {
            jobSubmitting = false;
            if (btn) btn.disabled = false;
          });
        });
      }
    })();
  </script>"""


def apply_joma_palette(html: str) -> str:
    """Entfernt alte wp-custom-design-vibe Bloecke & harmonisiert Alt-Orange auf Jennys neue Farbwelt."""
    html = re.sub(
        r'\s*<style[^>]*id=["\']wp-custom-design-vibe["\'][^>]*>.*?</style>\s*',
        '\n',
        html,
        flags=re.S | re.I,
    )
    for old_h, new_h in (
        ("#FF4D00", "#F5793B"),
        ("#E04300", "#E06224"),
        ("#C83A00", "#B84910"),
        ("#FF783D", "#FF945E"),
    ):
        html = re.sub(re.escape(old_h), new_h, html, flags=re.I)
    html = html.replace("--bg-dark-card: #1B1B1B;", "--bg-dark-card: #2A2A26;")
    html = html.replace("--bg-alt: #FFFFFF;", "--bg-alt: #F5F4F0;")
    return html


def inject_ext_css(html: str) -> str:
    # Remove previous ext css block if present (idempotent)
    html = re.sub(r'\s*/\* joma-1to1-ext-css-start \*/.*?/\* joma-1to1-ext-css-end \*/', '', html, flags=re.S)
    # Also ensure nav-trigger active/dropdown CSS sits at end of main <style>
    return html.replace("</style>", "\n" + EXTRA_CSS + "\n  </style>", 1)


def replace_chrome(html: str, filename: str) -> str:
    html = apply_joma_palette(html)
    html = inject_ext_css(html)
    html = re.sub(r'<header class="site-header">.*?</header>', lambda _: build_header(filename), html, count=1, flags=re.S)
    html = re.sub(r'<div class="mobile-drawer" id="mobileDrawer">.*?</div>', lambda _: build_drawer(), html, count=1, flags=re.S)
    html = re.sub(r'<footer class="site-footer">.*?</footer>', lambda _: build_footer(), html, count=1, flags=re.S)
    # Replace old inline script (id="joma-site-js" or original burger script)
    if 'id="joma-site-js"' in html:
        html = re.sub(r'<script id="joma-site-js">.*?</script>', lambda _: SHARED_JS, html, count=1, flags=re.S)
    else:
        html = re.sub(r'<script>\s*\(function\(\)\s*\{\s*var burger = document\.getElementById\(\'navBurger\'\);.*?</script>', lambda _: SHARED_JS, html, count=1, flags=re.S)
    # Ensure logo alt clean even if outside header/footer
    html = re.sub(
        r'(<img[^>]*src=["\']images/logo\.svg["\'][^>]*alt=["\'])([^"\']*)(["\'])',
        lambda m: m.group(1) + LOGO_ALT + m.group(3),
        html,
    )
    # Remap old anchor links pointing to newly created standalone subpages
    remap = {
        'privatkunden.html#batteriespeicher': 'batteriespeicher.html',
        'privatkunden.html#vorgehen': 'vorgehen.html',
        'privatkunden.html#serviceversprechen': 'serviceversprechen.html',
        'gewerbekunden.html#speicher': 'gewerbe-speicher.html',
        'gewerbekunden.html#grossanlagen': 'grossanlagen.html',
        'gewerbekunden.html#contracting': 'contracting.html',
    }
    for old_href, new_href in remap.items():
        html = html.replace(f'href="{old_href}"', f'href="{new_href}"')
    return html


def build_video_facade() -> str:
    return f"""<div class="wp-video-facade" data-vimeo-facade="1189667227" data-vimeo-title="JOMA Solar - Testimonial Wein &amp; Gemüse Umbricht">
              <img src="images/umbricht-video-poster.jpg" alt="Referenzprojekt Wein &amp; Gemüse Umbricht in Untersiggenthal" data-slot="umbricht_img" width="1280" height="720" loading="lazy" decoding="async">
              <button type="button" class="wp-video-facade-btn" aria-label="Testimonial-Video Wein &amp; Gemüse Umbricht abspielen">
                <span class="wp-video-play-circle">{PLAY_SVG}</span>
                <span class="wp-video-facade-label">Video abspielen (Vimeo, erst nach Klick)</span>
              </button>
            </div>"""


def render_more_solutions(kicker: str, title: str, subtitle: str, cards: list[tuple[str, str, str]]) -> str:
    card_html = []
    for href, h3, desc in cards:
        card_html.append(f"""          <a href="{href}" class="more-solutions-card">
            <div>
              <h3>{h3}</h3>
              <p>{desc}</p>
            </div>
            <span class="more-solutions-cta">Mehr erfahren {ARROW_SVG}</span>
          </a>""")
    grid_cls = "feature-card-grid-3" if len(cards) == 3 else "feature-card-grid-2"
    return f"""    <section class="section-alt">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">{kicker}</span>
          <h2>{title}</h2>
          <p class="lead-p">{subtitle}</p>
        </div>
        <div class="{grid_cls}">
{chr(10).join(card_html)}
        </div>
      </div>
    </section>"""


def render_cards(items: list[tuple[str, str]], cols: int = 2, dark: bool = False) -> str:
    grid_cls = "feature-card-grid-3" if cols == 3 else "feature-card-grid-2"
    card_cls = "feature-card-box feature-card-box--dark" if dark else "feature-card-box"
    out = []
    for h3, p in items:
        out.append(f"""          <article class="{card_cls}">
            <h3>{h3}</h3>
            <p>{p}</p>
          </article>""")
    return f"""        <div class="{grid_cls}">
{chr(10).join(out)}
        </div>"""


def build_page_shell(
    filename: str,
    title: str,
    desc: str,
    base_css: str,
    seasonal_script: str,
    main_html: str,
    include_lightbox_script: str = "",
) -> str:
    base_css_h = apply_joma_palette(base_css)
    main_html_h = apply_joma_palette(main_html)
    return f"""<!DOCTYPE html>
<html lang="de-CH" data-design-mode="evolution" data-expected-hero-polarity="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-Content-Type-Options" content="nosniff">
  <meta http-equiv="X-XSS-Protection" content="1; mode=block">
  <meta name="referrer" content="no-referrer">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <link rel="icon" type="image/png" href="images/favicon-32x32.png">
  <link rel="apple-touch-icon" href="images/apple-touch-icon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400;500;600;700&amp;family=Lexend:wght@500;600;700;800&amp;family=Plus+Jakarta+Sans:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
  <style>{base_css_h}
{EXTRA_CSS}
  </style>
</head>
<body>
  <a class="skip-link" href="#main" style="position:absolute;left:-9999px;top:auto;width:1px;height:1px;overflow:hidden;">Direkt zum Inhalt</a>
  {build_header(filename)}
  {build_drawer()}
  <main id="main">
{main_html_h}
  </main>
  {build_footer()}
  {SHARED_JS}
  {include_lightbox_script}
  {seasonal_script}
</body>
</html>
"""


def main() -> None:
    idx_raw = (SITE_DIR / "index.html").read_text(encoding="utf-8")
    ref_raw = (SITE_DIR / "referenzen.html").read_text(encoding="utf-8")
    team_raw = (SITE_DIR / "team.html").read_text(encoding="utf-8")
    imp_raw = (SITE_DIR / "impressum.html").read_text(encoding="utf-8")

    # Strip old ext CSS before capturing base_css
    idx_clean_style = re.sub(r'\s*/\* joma-1to1-ext-css-start \*/.*?/\* joma-1to1-ext-css-end \*/', '', idx_raw, flags=re.S)
    base_css = re.search(r'<style>(.*?)</style>', idx_clean_style, re.S).group(1)

    seasonal_m = re.search(r'<script id="wp-seasonal-runtime">.*?</script>', idx_raw, re.S)
    seasonal_script = seasonal_m.group(0) if seasonal_m else ""
    if not seasonal_script:
        raise RuntimeError("wp-seasonal-runtime missing in index.html")

    # Reuse clean kontakt section from privatkunden.html (without hero stoerer overlay)
    pk_raw = (SITE_DIR / "privatkunden.html").read_text(encoding="utf-8")
    kontakt_m = re.search(r'<section class="section-light" id="kontakt">.*?</section>', pk_raw, re.S)
    if not kontakt_m:
        kontakt_m = re.search(r'<section[^>]*id="kontakt"[^>]*>.*?</section>', team_raw, re.S)
    kontakt_html = kontakt_m.group(0)
    # Remove any embedded stoerer anchor if present so subpages stay clean
    kontakt_html = re.sub(r'\s*<a [^>]*id="wpHeroStoerer"[^>]*>.*?</a>', '', kontakt_html, flags=re.S)
    kontakt_html = kontakt_html.replace('class="section-light wp-stoerer-host"', 'class="section-light"')

    # 1. Patch index.html surgically (keep mxs-stage, seasonal-runtime, hero, all content)
    idx_new = replace_chrome(idx_raw, "index.html")
    # Turn static umbricht poster in split-media into click-to-play Vimeo facade
    if 'data-vimeo-facade="1189667227"' not in idx_new:
        idx_new = re.sub(
            r'<img src="images/umbricht-video-poster\.jpg"[^>]*>',
            build_video_facade(),
            idx_new,
            count=1,
        )
    # Also keep hero marquee images eager so off-screen slides never report incomplete
    idx_new = re.sub(
        r'(<figure class="mxs-stage__slide">\s*<img[^>]*?)loading="lazy"',
        r'\1loading="eager"',
        idx_new,
    )
    # Also ensure hero marquee script remains
    assert "mxs-stage" in idx_new, "mxs-stage lost in index.html"
    (SITE_DIR / "index.html").write_text(idx_new, encoding="utf-8")

    # 2. Patch referenzen.html surgically (keep 6 projects, Google Reviews & FAQ untouched; add Umbricht video facade)
    ref_new = replace_chrome(ref_raw, "referenzen.html")
    if 'data-vimeo-facade="1189667227"' not in ref_new:
        video_block = f"""        <div class="ref-video-showcase">
          <div>
            <span class="section-kicker">Video-Kundenstimme</span>
            <h3>Wein &amp; Gemüse Umbricht</h3>
            <p>Erfahren Sie direkt vom Kunden in Untersiggenthal, wie wir die Photovoltaikanlage in der anspruchsvollen Kernzone geplant und umgesetzt haben.</p>
          </div>
          {build_video_facade()}
        </div>"""
        ref_new = re.sub(
            r'(<section class="section-light" id="referenzen">.*?)(\s*</div>\s*</section>)',
            lambda m: m.group(1) + "\n" + video_block + m.group(2),
            ref_new,
            count=1,
            flags=re.S,
        )
    assert 'data-wp-google-reviews="joma-original"' in ref_new, "Google Reviews lost in referenzen.html"
    (SITE_DIR / "referenzen.html").write_text(ref_new, encoding="utf-8")

    # 3. Patch team.html & impressum.html surgically
    (SITE_DIR / "team.html").write_text(replace_chrome(team_raw, "team.html"), encoding="utf-8")
    (SITE_DIR / "impressum.html").write_text(replace_chrome(imp_raw, "impressum.html"), encoding="utf-8")

    # 4. privatkunden.html (1:1 ausgebaut)
    pk_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Privatkunden · EFH &amp; MFH</span>
        <h1 data-slot="pk_h1">Solarlösungen für Ihr Einfamilienhaus: Heute planen und morgen sparen</h1>
        <p data-slot="pk_sub">Eine Photovoltaikanlage auf dem eigenen Dach ist mehr als nur Stromerzeugung. Sie ist das Herzstück Ihrer persönlichen Energiewende. Bei JOMA Solar planen wir nicht einfach nur eine Anlage, sondern ein intelligentes Energieökosystem, das mit Ihren Bedürfnissen mitwächst.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Beratung anfordern</a>
          <a href="batteriespeicher.html" class="btn btn-outline-light">Batteriespeicher entdecken</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Vorteile</span>
            <h2>Vorausschauende Planung statt Standardlösung</h2>
            <p class="lead-p">Die ideale Grösse einer Solaranlage richtet sich nicht nur nach Ihrem aktuellen Stromverbrauch. Wir blicken gemeinsam mit Ihnen in die Zukunft:</p>
            <ul class="sub-bullet-list">
              <li>{CHECK_SVG}<span><strong>E-Mobilität einplanen:</strong> Auch wenn Sie heute noch kein Elektroauto fahren. Wir dimensionieren Ihre Anlage so, dass die spätere Einbindung einer Wallbox problemlos möglich ist und Ihr Auto mit echtem Sonnenstrom lädt.</span></li>
              <li>{CHECK_SVG}<span><strong>Heizungswechsel berücksichtigen:</strong> Planen Sie den Umstieg auf eine Wärmepumpe? Wir berechnen die nötigen Reserven, damit Ihre neue Heizung im Winter effizient durch Ihr eigenes Kraftwerk unterstützt wird.</span></li>
            </ul>
          </div>
          <div class="split-media">
            <img src="images/joma-dach-mgl4037.webp" alt="Photovoltaikanlage auf einem Einfamilienhaus im Aargau durch JOMA Solar" width="800" height="533" fetchpriority="high" decoding="async">
          </div>
        </div>
      </div>
    </section>

    <section class="section-alt">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">Warum JOMA Solar</span>
          <h2>Ihre Vorteile im Überblick</h2>
        </div>
{render_cards([
    ("Individuelle Planung", "Keine Standardlösung: Jedes Projekt wird individuell analysiert und auf Ihr Dach sowie Ihr Verbrauchsprofil abgestimmt."),
    ("Saubere Umsetzung", "Fachgerechte Installation durch unser erfahrenes Team – zuverlässig, terminsicher und sorgfältig."),
    ("Hochwertige Komponenten", "Zuverlässige, abgestimmte Systeme führender Hersteller für langfristige Effizienz."),
    ("Persönlicher Ansprechpartner", "Direkter Kontakt in Wettingen – auch nach Projektabschluss."),
], cols=2)}
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-media">
            <img src="images/efh-pv-integration.webp" alt="Solaranlage und intelligente Integration von Grossverbrauchern am Eigenheim" width="1600" height="900" loading="lazy" decoding="async">
          </div>
          <div class="split-content">
            <span class="section-kicker">Eigenverbrauch &amp; Steuerung</span>
            <h2>Intelligente Integration der Grossverbraucher</h2>
            <p class="lead-p">Ein modernes Haus hat hungrige Abnehmer. Unser Ziel ist es, dass Ihre Wärmepumpe und Ihr Elektroauto zum grössten Teil mit kostenloser Solarenergie betrieben werden.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Durch den Einsatz intelligenter Energiemanagementsysteme steuern wir den Energiefluss so, dass Überschüsse direkt dort landen, wo sie gebraucht werden. So maximieren wir Ihren Eigenverbrauch und minimieren den teuren Zukauf aus dem Stromnetz.</p>
          </div>
        </div>
        <div style="margin-top:34px;">
{render_cards([
    ("Stromkosten reduzieren", "Nutzen Sie selbst erzeugte Energie und machen Sie sich unabhängiger vom Strommarkt."),
    ("Optimierter Eigenverbrauch", "Mit Batteriespeicher und intelligenter Steuerung nutzen Sie Ihren Solarstrom optimal."),
    ("Wertsteigerung Ihrer Immobilie", "Eine moderne Solaranlage steigert Attraktivität und Zukunftsfähigkeit Ihres Hauses."),
    ("Nachhaltige Energie", "Sie produzieren sauberen Strom direkt auf Ihrem eigenen Dach."),
], cols=2)}
        </div>
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr EFH / MFH",
    "Entdecken Sie weitere Möglichkeiten, wie Sie Solarenergie effizient nutzen können.",
    [
        ("batteriespeicher.html", "Batteriespeicher", "Mehr aus Ihrer Photovoltaikanlage herausholen. Speichern Sie überschüssigen Solarstrom für Abend und Nacht."),
        ("vorgehen.html", "Unser Vorgehen", "Strukturiert zum Ziel. Beratung, Planung und Umsetzung Ihrer Solaranlage erfolgen effizient und abgestimmt auf Ihr Zuhause."),
        ("serviceversprechen.html", "Qualität &amp; Serviceversprechen", "Verlässlich betreut. Auch nach der Installation bleiben wir Ihr Ansprechpartner für einen dauerhaft effizienten Betrieb."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "privatkunden.html").write_text(
        build_page_shell(
            "privatkunden.html",
            "Privatkunden · Solaranlage für EFH / MFH | JOMA Solar GmbH",
            "Photovoltaikanlagen für Einfamilien- und Mehrfamilienhäuser im Aargau: individuell geplant, vorausschauend auf E-Mobilität und Wärmepumpe abgestimmt.",
            base_css,
            seasonal_script,
            pk_main,
        ),
        encoding="utf-8",
    )

    # 5. batteriespeicher.html (NEU)
    bat_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Privatkunden · Batteriespeicher</span>
        <h1 data-slot="bat_h1">Batteriespeicher: Ihr persönlicher Stromvorrat für maximale Unabhängigkeit</h1>
        <p data-slot="bat_sub">Eine Photovoltaikanlage produziert den meisten Strom, wenn die Sonne am höchsten steht. Doch oft wird die Energie erst am Abend oder in der Nacht benötigt. Mit einem massgeschneiderten Batteriespeicher von JOMA Solar nutzen Sie Ihren selbst erzeugten Strom genau dann, wenn Sie ihn brauchen.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Speicher-Beratung anfordern</a>
          <a href="privatkunden.html" class="btn btn-outline-light">Zu Solaranlage EFH / MFH</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Wie funktioniert es</span>
            <h2>Dimensionierung nach Ihrem individuellen Bedarf</h2>
            <p class="lead-p">Wir planen die Grösse Ihres Speichers exakt nach Ihren Zielen und Wünschen. Dabei stehen verschiedene Strategien im Fokus:</p>
            <ul class="sub-bullet-list">
              <li>{CHECK_SVG}<span><strong>Wirtschaftlichkeit:</strong> Wir berechnen die Speichergrösse so, dass sich die Investition durch eine hohe Eigenverbrauchsoptimierung rasch amortisiert.</span></li>
              <li>{CHECK_SVG}<span><strong>Hoher Autarkiegrad:</strong> Wir dimensionieren das System grosszügiger, damit Sie so wenig Strom wie möglich vom Netzbetreiber zukaufen müssen.</span></li>
              <li>{CHECK_SVG}<span><strong>Sicherheit bei Netzunterbruch:</strong> Auf Wunsch integrieren wir eine Notstromfunktion. So bleiben Ihre wichtigsten Geräte auch bei einem Stromausfall in Betrieb.</span></li>
            </ul>
          </div>
          <div class="split-media">
            <img src="images/batteriespeicher-heim.jpg" alt="Moderner Batteriespeicher für ein Einfamilienhaus durch JOMA Solar" width="1400" height="788" fetchpriority="high" decoding="async">
          </div>
        </div>
      </div>
    </section>

    <section class="section-alt">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-media">
            <img src="images/elektrotechnik-planung.jpg" alt="Fachkompetenz in der Elektrotechnik bei JOMA Solar Wettingen" width="800" height="533" loading="lazy" decoding="async">
          </div>
          <div class="split-content">
            <span class="section-kicker">Elektrotechnik</span>
            <h2>Fachkompetenz in der Elektrotechnik</h2>
            <p class="lead-p">Die Installation eines Speichersystems ist eine anspruchsvolle elektrotechnische Aufgabe. Als Experten mit grosser Erfahrung in der Umsetzung komplexer Projekte beherrschen wir die gesamte Bandbreite der Installation.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Wir binden den Speicher intelligent in Ihre Hausverteilung ein und sorgen für eine saubere Kommunikation zwischen Wechselrichter, Batterie und Ihren Grossverbrauchern. Selbst bei schwierigen baulichen Voraussetzungen finden wir die passende Lösung für Sie.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">Vorteile</span>
          <h2>Ihre Vorteile mit einem Speicher von JOMA Solar</h2>
          <p class="lead-p">Nutzen Sie Ihre Sonnenenergie rund um die Uhr. Wir zeigen Ihnen gerne, welches Speichersystem am besten zu Ihrem Gebäude passt.</p>
        </div>
{render_cards([
    ("Individuelle Beratung", "Wir gehen auf Ihre spezifischen Wünsche zur Unabhängigkeit und Wirtschaftlichkeit ein."),
    ("Erfahrung in der Umsetzung", "Kompetente Installation auch bei technisch anspruchsvollen Anforderungen in der Hausverteilung."),
    ("Zukunftssichere Technologie", "Wir setzen auf langlebige und sichere Speichersysteme namhafter Hersteller."),
    ("Volle Kontrolle", "Verfolgen Sie Ihren Ladestand und Energiefluss jederzeit bequem per App."),
], cols=2)}
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr EFH / MFH",
    "Entdecken Sie weitere Möglichkeiten, wie Sie Solarenergie effizient nutzen können.",
    [
        ("vorgehen.html", "Unser Vorgehen", "Strukturiert zum Ziel. Beratung, Planung und Umsetzung Ihrer Solaranlage erfolgen effizient und abgestimmt auf Ihr Zuhause."),
        ("serviceversprechen.html", "Qualität &amp; Serviceversprechen", "Verlässlich betreut. Auch nach der Installation bleiben wir Ihr Ansprechpartner für einen dauerhaft effizienten Betrieb."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "batteriespeicher.html").write_text(
        build_page_shell(
            "batteriespeicher.html",
            "Batteriespeicher für Privatkunden | JOMA Solar GmbH",
            "Massgeschneiderte Batteriespeicher für Eigenheime im Aargau: höhere Eigenverbrauchsquote, Autarkie und optionale Notstromfunktion.",
            base_css,
            seasonal_script,
            bat_main,
        ),
        encoding="utf-8",
    )

    # 6. vorgehen.html (NEU)
    vor_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Privatkunden · Ablauf</span>
        <h1 data-slot="vor_h1">Unser Vorgehen</h1>
        <p data-slot="vor_sub">So begleiten wir Ihr Solarprojekt: strukturiert, transparent und persönlich von der ersten Analyse bis zum laufenden Betrieb.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Erstgespräch vereinbaren</a>
          <a href="serviceversprechen.html" class="btn btn-outline-light">Qualität &amp; Serviceversprechen</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Qualität in jedem Schritt</span>
            <h2>Unser Qualitätsversprechen für Ihre Investition</h2>
            <p class="lead-p">Eine Solaranlage ist eine langfristige Investition in Ihre Unabhängigkeit. Deshalb setzen wir bei JOMA Solar auf kompromisslose Qualität bei jedem einzelnen Schritt.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Von der sorgfältigen Planung bis zur präzisen Installation sorgen wir dafür, dass Ihre Anlage über Jahrzehnte hinweg zuverlässig Energie liefert und hocheffizient arbeitet.</p>
          </div>
          <div class="split-media">
            <img src="images/vorgehen-planung.webp" alt="Projektplanung und persönliche Begleitung bei JOMA Solar" width="533" height="800" fetchpriority="high" decoding="async" style="max-height:520px;object-fit:cover;">
          </div>
        </div>
        <div style="margin-top:34px;">
{render_cards([
    ("Schweizer Komponenten", "Wir beziehen unser Installationsmaterial ausschliesslich beim Schweizer Grosshandel. So ist die Produktgarantie über renommierte Schweizer Grosshändler abgesichert und Sie profitieren von schnellen Reaktionszeiten im Servicefall."),
    ("Präzise Installation", "Sorgfältige, wind- und wetterfeste Dachmontage unter Berücksichtigung der Statik, saubere Elektrotechnik nach höchsten Sicherheitsstandards sowie individuelle Konfiguration für maximalen Ertrag."),
    ("Langfristige Partnerschaft", "Unser Versprechen endet nicht mit der Montage. Als regionales Unternehmen aus der Region Baden begleiten wir Sie während der gesamten Lebensdauer Ihrer Anlage persönlich."),
], cols=3)}
        </div>
      </div>
    </section>

    <section class="section-dark">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Projektverlauf</span>
            <h2>Von der ersten Beratung bis zur laufenden Betreuung</h2>
            <p class="lead-p">Wir begleiten Ihr Vorhaben von A bis Z. Unser Anspruch ist erst erfüllt, wenn Sie rundum zufrieden sind und alle Arbeiten fachgerecht abgeschlossen wurden.</p>
            <p style="color:#D4D4D8;font-size:15px;line-height:1.65;margin-top:12px;">Gemeinsam realisieren wir eine Solaranlage, die optimal auf Ihr Zuhause abgestimmt ist und über Jahrzehnte zuverlässig Energie liefert.</p>
          </div>
          <div class="illu-box">
            <img src="images/customer-journey-illu.png" alt="Ablauf Ihres Solarprojekts bei JOMA Solar von der Beratung bis zum Betrieb" width="1066" height="623" loading="lazy" decoding="async">
          </div>
        </div>
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr EFH / MFH",
    "Entdecken Sie weitere Möglichkeiten, wie Sie Solarenergie effizient nutzen können.",
    [
        ("privatkunden.html", "Solaranlage für EFH / MFH", "Individuell geplant. Hochwertig umgesetzt. Abgestimmt auf Gebäude, Nutzung und Energiebedarf."),
        ("batteriespeicher.html", "Batteriespeicher", "Mehr aus Ihrer Photovoltaikanlage herausholen. Speichern Sie überschüssigen Solarstrom für Abend und Nacht."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "vorgehen.html").write_text(
        build_page_shell(
            "vorgehen.html",
            "Unser Vorgehen · Projektverlauf | JOMA Solar GmbH",
            "So begleitet JOMA Solar Ihr Solarprojekt im Aargau: von der persönlichen Analyse über Schweizer Qualitätskomponenten bis zur laufenden Betreuung.",
            base_css,
            seasonal_script,
            vor_main,
        ),
        encoding="utf-8",
    )

    # 7. serviceversprechen.html (NEU)
    srv_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Privatkunden · Qualität</span>
        <h1 data-slot="srv_h1">Qualität, auf die Sie sich verlassen können</h1>
        <p data-slot="srv_sub">Hochwertige Komponenten, präzise Installation und persönliche Betreuung. Von der Planung bis zur langfristigen Begleitung Ihrer Anlage.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Beratung anfordern</a>
          <a href="vorgehen.html" class="btn btn-outline-light">Unser Vorgehen ansehen</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Unser Anspruch</span>
            <h2>Unser Qualitätsversprechen</h2>
            <p class="lead-p">Eine Solaranlage ist eine langfristige Investition. Deshalb setzen wir auf hochwertige Komponenten, sorgfältige Planung und eine präzise Installation.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Jede Anlage wird individuell geplant und fachgerecht umgesetzt, damit sie zuverlässig Energie liefert und langfristig effizient arbeitet.</p>
          </div>
          <div class="split-media">
            <img src="images/joma-mgl3929.webp" alt="Fachgerechte Solarinstallation und Qualitätsanspruch von JOMA Solar" width="800" height="533" fetchpriority="high" decoding="async">
          </div>
        </div>
        <div style="margin-top:34px;">
{render_cards([
    ("Hochwertige Komponenten", "Wir setzen auf geprüfte Module, Wechselrichter und Batteriespeicher führender Hersteller."),
    ("Fachgerechte Installation", "Unsere Monteure arbeiten präzise und sorgen für eine saubere und sichere Umsetzung."),
    ("Individuelle Planung", "Jede Anlage wird auf Ihr Haus, Ihren Energiebedarf und Ihre Zukunftspläne abgestimmt."),
    ("Transparente Projektabwicklung", "Klare Kommunikation und strukturierte Abläufe sorgen für Planungssicherheit."),
], cols=2)}
        </div>
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr EFH / MFH",
    "Entdecken Sie weitere Möglichkeiten, wie Sie Solarenergie effizient nutzen können.",
    [
        ("vorgehen.html", "Unser Vorgehen", "Strukturiert zum Ziel. Beratung, Planung und Umsetzung Ihrer Solaranlage erfolgen effizient und abgestimmt auf Ihr Zuhause."),
        ("batteriespeicher.html", "Batteriespeicher", "Mehr aus Ihrer Photovoltaikanlage herausholen. Speichern Sie überschüssigen Solarstrom für Abend und Nacht."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "serviceversprechen.html").write_text(
        build_page_shell(
            "serviceversprechen.html",
            "Qualität &amp; Serviceversprechen | JOMA Solar GmbH",
            "Das Qualitäts- und Serviceversprechen der JOMA Solar GmbH in Wettingen: geprüfte Komponenten, fachgerechte Montage und persönliche Betreuung.",
            base_css,
            seasonal_script,
            srv_main,
        ),
        encoding="utf-8",
    )

    # 8. gewerbekunden.html (1:1 ausgebaut + Gewerbe-FAQ)
    gew_faqs = [
        ("Gibt es Förderungen für gewerbliche Solaranlagen?", "Förderprogramme und Einmalvergütungen sind möglich und abhängig von Standort und Anlagengrösse. Wir unterstützen Sie bei der Prüfung und Beantragung."),
        ("Ist Solarenergie für Gewerbe wirtschaftlich sinnvoll?", "Für viele Unternehmen ist Photovoltaik eine wirtschaftlich attraktive Lösung. Hoher Tagesverbrauch und grosse Dachflächen ermöglichen eine effiziente Nutzung des erzeugten Stroms."),
        ("Kann eine Anlage auf mehreren Gebäuden verteilt werden?", "Ja, grössere Projekte können standortübergreifend geplant werden. Die technische Umsetzung wird individuell auf die Infrastruktur abgestimmt."),
        ("Kann eine Solaranlage in bestehende Gebäude integriert werden?", "Ja. Anlagen können auf bestehenden Dächern oder Neubauten integriert werden. Eine technische Analyse stellt sicher, dass Statik und Infrastruktur geeignet sind."),
        ("Unterstützt JOMA auch bei Erweiterungen bestehender Anlagen?", "Ja. Bestehende Systeme können analysiert und bei Bedarf erweitert oder modernisiert werden, um Effizienz und Leistung zu steigern."),
        ("Was ist Solar Contracting?", "Beim Contracting übernimmt JOMA Planung, Finanzierung und Betrieb der Anlage. Sie nutzen den Solarstrom ohne hohe Anfangsinvestition und profitieren von kalkulierbaren Energiekosten."),
        ("Welche Wartung benötigen gewerbliche Anlagen?", "Gewerbliche Anlagen profitieren von regelmässigem Monitoring und optionalen Serviceverträgen, um Ertrag und Betriebssicherheit langfristig sicherzustellen."),
        ("Wie lange dauert ein Solarprojekt für ein Unternehmen?", "Je nach Projektumfang dauert die Planung und Umsetzung mehrere Wochen bis wenige Monate. Eine sorgfältige Koordination minimiert Betriebsunterbrüche."),
        ("Wie wird der erzeugte Strom abgerechnet?", "Der erzeugte Strom kann direkt verbraucht oder ins Netz eingespeist werden. Beim Contracting erfolgt die Abrechnung gemäss vertraglich definierter Konditionen."),
        ("Wie wirkt sich eine Solaranlage auf die Energiekosten aus?", "Eigenverbrauch senkt langfristig Stromkosten und reduziert die Abhängigkeit vom Marktpreis. Die genaue Einsparung hängt vom Verbrauchsprofil ab."),
    ]
    faq_html = "\n".join(
        f"""          <details class="faq-item">
            <summary>{q}</summary>
            <p>{a}</p>
          </details>"""
        for q, a in gew_faqs
    )

    gew_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Geschäftskunden · Gewerbe &amp; Industrie</span>
        <h1 data-slot="gew_h1">Photovoltaik für Gewerbe und Industrie</h1>
        <p data-slot="gew_sub">Nutzen Sie ungenutzte Dachflächen zur Energieproduktion, senken Sie langfristig Ihre Stromkosten und machen Sie Ihr Unternehmen unabhängiger vom Strommarkt.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Beratung anfordern</a>
          <a href="contracting.html" class="btn btn-outline-light">Contracting Modell prüfen</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Vorteile</span>
            <h2>Wirtschaftliche Energie für Ihr Unternehmen</h2>
            <p class="lead-p">Unternehmen verfügen häufig über grosse Dachflächen mit idealem Potenzial für Photovoltaik. Eine Solaranlage ermöglicht es, einen grossen Teil des eigenen Strombedarfs direkt vor Ort zu produzieren und langfristig Energiekosten zu senken.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Gleichzeitig stärkt nachhaltige Energieproduktion die ökologische Verantwortung Ihres Unternehmens und unterstützt Ihre Nachhaltigkeitsstrategie.</p>
          </div>
          <div class="split-media">
            <img src="images/gewerbe-pv-himmel.webp" alt="Gewerbliche Photovoltaikanlage unter blauem Himmel" width="1120" height="1600" fetchpriority="high" decoding="async" style="max-height:520px;object-fit:cover;">
          </div>
        </div>
        <div style="margin-top:34px;">
{render_cards([
    ("Stromkosten reduzieren", "Nutzen Sie selbst produzierten Solarstrom und reduzieren Sie langfristig Ihre Energiekosten."),
    ("Eigenverbrauch optimieren", "Produzierter Strom wird direkt im Betrieb genutzt und erhöht die Energieeffizienz."),
    ("Nachhaltigkeit stärken", "Solarenergie verbessert die CO₂-Bilanz Ihres Unternehmens und unterstützt ESG-Ziele."),
    ("Dachflächen sinnvoll nutzen", "Unbenutzte Dachflächen werden zu produktiven Energieflächen."),
], cols=2)}
        </div>
      </div>
    </section>

    <section class="section-alt" id="faq">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">FAQ</span>
          <h2>Ihre Fragen – unsere Antworten</h2>
          <p class="lead-p">Antworten auf häufige Fragen rund um Planung, Installation und Betrieb Ihrer gewerblichen Photovoltaikanlage.</p>
        </div>
        <div class="faq-list">
{faq_html}
        </div>
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr Unternehmen",
    "Entdecken Sie weitere Möglichkeiten, wie Ihr Unternehmen Solarenergie effizient nutzen kann.",
    [
        ("gewerbe-speicher.html", "Energiespeicher &amp; Eigenverbrauch", "Speichern Sie überschüssigen Solarstrom und nutzen Sie ihn dann, wenn Ihr Betrieb Energie benötigt."),
        ("grossanlagen.html", "Photovoltaik-Grossanlagen", "Effiziente Solarlösungen für Industrie, Gewerbe und grosse Dachflächen – strukturiert geplant und umgesetzt."),
        ("contracting.html", "Contracting Modell", "Solarstrom nutzen ohne eigene Investition. Wir planen, finanzieren und betreiben die Anlage."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "gewerbekunden.html").write_text(
        build_page_shell(
            "gewerbekunden.html",
            "Geschäftskunden · Photovoltaik für Gewerbe &amp; Industrie | JOMA Solar GmbH",
            "Wirtschaftliche Solaranlagen für Gewerbe, Industrie und grosse Dachflächen im Aargau inkl. Eigenverbrauch, Speicher und Contracting.",
            base_css,
            seasonal_script,
            gew_main,
        ),
        encoding="utf-8",
    )

    # 9. gewerbe-speicher.html (NEU)
    gs_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Geschäftskunden · Speicher</span>
        <h1 data-slot="gs_h1">Batteriespeicher &amp; Eigenverbrauch für Gewerbe</h1>
        <p data-slot="gs_sub">Maximieren Sie die Rentabilität Ihrer gewerblichen Photovoltaikanlage. Mit einem massgeschneiderten Batteriespeicher nutzen Sie Ihren Solarstrom genau dann, wenn Ihr Unternehmen ihn wirklich braucht. So erhöhen Sie Ihren Eigenverbrauch signifikant und reduzieren laufende Stromkosten.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Beratung anfordern</a>
          <a href="grossanlagen.html" class="btn btn-outline-light">Zu Grossanlagen</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Wie funktioniert es</span>
            <h2>So funktioniert ein Batteriespeicher im Gewerbe</h2>
            <p class="lead-p">Intelligente Lastmanagement-Lösungen und Grossspeicher über 500 kWh erschliessen wirtschaftliche Vorteile für Betriebe mit hohem Energiebedarf:</p>
            <ul class="sub-bullet-list">
              <li>{CHECK_SVG}<span><strong>Intelligente Lastmanagement-Lösungen:</strong> Wir planen Speichersysteme, die Lastspitzen glätten und Ihre Betriebsabläufe optimal unterstützen.</span></li>
              <li>{CHECK_SVG}<span><strong>Erlöse durch Netzentlastung und Regelenergie:</strong> Für Unternehmen mit hohem Energiebedarf bieten wir Lösungen im Megawattbereich. Systeme ab 500 kWh können als aktive Regelenergie genutzt werden und generieren zusätzliche Erlöse.</span></li>
            </ul>
          </div>
          <div class="split-media">
            <img src="images/joma-team-mgl4026.webp" alt="Gewerblicher Batteriespeicher und Lastmanagement durch JOMA Solar" width="800" height="533" fetchpriority="high" decoding="async">
          </div>
        </div>
        <div style="margin-top:34px;">
{render_cards([
    ("Wirtschaftlichkeitsberechnung", "Wir erstellen detaillierte Analysen zur Amortisation und zum Einsparpotenzial."),
    ("Skalierbare Systeme", "Unsere Speicherlösungen wachsen mit Ihrem Unternehmen und Ihren Anforderungen mit."),
    ("Technische Expertise", "Umfassende Erfahrung in der Installation komplexer Grossspeicher und deren Einbindung in die industrielle Elektrotechnik."),
    ("Zukunftssicherheit", "Nutzen Sie modernste Batterietechnologie für eine nachhaltige und renditestarke Energiestrategie."),
], cols=2)}
        </div>
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr Unternehmen",
    "Entdecken Sie weitere Möglichkeiten, wie Ihr Unternehmen Solarenergie effizient nutzen kann.",
    [
        ("grossanlagen.html", "Photovoltaik-Grossanlagen", "Effiziente Solarlösungen für Industrie, Gewerbe und grosse Dachflächen – strukturiert geplant und umgesetzt."),
        ("contracting.html", "Contracting Modell", "Solarstrom nutzen ohne eigene Investition. Wir planen, finanzieren und betreiben die Anlage."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "gewerbe-speicher.html").write_text(
        build_page_shell(
            "gewerbe-speicher.html",
            "Batteriespeicher &amp; Eigenverbrauch für Gewerbe | JOMA Solar GmbH",
            "Gewerbliche Batteriespeicher, Lastspitzenkappung und Regelenergie ab 500 kWh für Unternehmen im Aargau und Umgebung.",
            base_css,
            seasonal_script,
            gs_main,
        ),
        encoding="utf-8",
    )

    # 10. grossanlagen.html (NEU)
    gr_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Geschäftskunden · Grossanlagen</span>
        <h1 data-slot="gr_h1">Photovoltaik-Grossanlagen für Unternehmen</h1>
        <p data-slot="gr_sub">Nutzen Sie grosse Dachflächen oder Areale Ihres Unternehmens zur effizienten Stromproduktion. Photovoltaik-Grossanlagen senken Energiekosten, erhöhen die Versorgungssicherheit und machen Ihr Unternehmen unabhängiger von steigenden Strompreisen.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Grossprojekt anfragen</a>
          <a href="contracting.html" class="btn btn-outline-light">Contracting prüfen</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Energieproduktion</span>
            <h2>Energie da erzeugen, wo sie gebraucht wird</h2>
            <p class="lead-p">Viele Gewerbe- und Industriegebäude verfügen über grosse Dachflächen, die sich ideal für Photovoltaikanlagen eignen. Mit einer professionell geplanten Grossanlage produziert Ihr Unternehmen einen erheblichen Teil des Strombedarfs selbst.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Die erzeugte Energie wird direkt im Betrieb genutzt oder je nach Konzept ins Stromnetz eingespeist. So entstehen langfristige wirtschaftliche Vorteile und eine nachhaltige Energieversorgung.</p>
          </div>
          <div class="split-media">
            <img src="images/grossanlage-gewerbe.jpg" alt="Photovoltaik-Grossanlage auf einem Gewerbedach von JOMA Solar" width="1200" height="800" fetchpriority="high" decoding="async">
          </div>
        </div>
      </div>
    </section>

    <section class="section-alt">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">Unser Vorgehen bei Grossanlagen</span>
          <h2>Strukturierte Planung für grosse Projekte</h2>
          <p class="lead-p">JOMA Solar begleitet Unternehmen von der ersten Analyse über die Projektplanung bis zur fachgerechten Umsetzung. Dabei berücksichtigen wir Dachstatik, Energiebedarf, Netzanschluss sowie wirtschaftliche Faktoren.</p>
        </div>
{render_cards([
    ("Analyse &amp; Beratung", "Wir prüfen Dachflächen, Energiebedarf und wirtschaftliche Möglichkeiten."),
    ("Projektplanung", "Technische Auslegung, Wirtschaftlichkeitsberechnung und Projektkonzept."),
    ("Installation", "Professionelle Montage und Inbetriebnahme der Anlage."),
    ("Monitoring &amp; Betreuung", "Überwachung der Anlage für maximale Leistung und langfristige Sicherheit."),
], cols=2)}
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">Einsatzbereiche</span>
          <h2>Geeignet für viele Branchen</h2>
          <p class="lead-p">Photovoltaik-Grossanlagen eignen sich besonders für Unternehmen mit grossen Dachflächen und hohem Stromverbrauch.</p>
        </div>
        <div class="feature-card-grid-3">
          <article class="feature-card-box"><h3>Industrie- &amp; Produktionsbetriebe</h3><p>Hoher Tagesverbrauch trifft auf grosse Dachflächen.</p></article>
          <article class="feature-card-box"><h3>Logistik- &amp; Lagerhallen</h3><p>Ungenutzte Hallendächer werden zu produktiven Kraftwerken.</p></article>
          <article class="feature-card-box"><h3>Gewerbe- &amp; Bürogebäude</h3><p>Planbare Energiekosten und starke Nachhaltigkeitsbilanz.</p></article>
          <article class="feature-card-box"><h3>Landwirtschaftliche Betriebe</h3><p>Effiziente Eigenproduktion auf Ökonomiegebäuden und Scheunen.</p></article>
          <article class="feature-card-box"><h3>Einkaufszentren &amp; Parkhäuser</h3><p>Optimal kombiniert mit E-Ladeinfrastruktur für Kunden und Flotten.</p></article>
        </div>
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr Unternehmen",
    "Entdecken Sie weitere Möglichkeiten, wie Ihr Unternehmen Solarenergie effizient nutzen kann.",
    [
        ("contracting.html", "Contracting Modell", "Solarstrom nutzen ohne eigene Investition. Wir planen, finanzieren und betreiben die Anlage."),
        ("gewerbe-speicher.html", "Energiespeicher &amp; Eigenverbrauch", "Speichern Sie überschüssigen Solarstrom und nutzen Sie ihn dann, wenn Ihr Betrieb Energie benötigt."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "grossanlagen.html").write_text(
        build_page_shell(
            "grossanlagen.html",
            "Photovoltaik-Grossanlagen für Unternehmen | JOMA Solar GmbH",
            "Strukturiert geplante Photovoltaik-Grossanlagen für Industrie, Logistik, Gewerbe und Landwirtschaft im Aargau.",
            base_css,
            seasonal_script,
            gr_main,
        ),
        encoding="utf-8",
    )

    # 11. contracting.html (NEU)
    con_main = f"""    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Geschäftskunden · Contracting</span>
        <h1 data-slot="con_h1">Solarstrom für Ihr Unternehmen – ohne Investition</h1>
        <p data-slot="con_sub">Viele Unternehmen möchten Solarstrom nutzen, scheuen aber die Investitionskosten einer eigenen Photovoltaikanlage. Mit dem Contracting-Modell von JOMA Solar produzieren Sie nachhaltigen Strom direkt auf Ihrem Gebäude – ohne selbst in die Anlage investieren zu müssen.</p>
        <div class="hero-cta-row">
          <a href="#kontakt" class="btn btn-primary">Contracting-Modell prüfen</a>
          <a href="grossanlagen.html" class="btn btn-outline-light">Grossanlagen entdecken</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="split-grid">
          <div class="split-content">
            <span class="section-kicker">Fakt</span>
            <h2>Viele Dächer bleiben ungenutzt</h2>
            <p class="lead-p">Unternehmen verfügen oft über grosse Dachflächen, die sich ideal für Photovoltaikanlagen eignen. Dennoch werden diese Potenziale häufig nicht genutzt, weil eine eigene Anlage mit Investitionskosten, Planungsaufwand und technischen Verantwortlichkeiten verbunden ist.</p>
            <p style="color:#4B5563;font-size:15px;line-height:1.65;margin-top:12px;">Zusätzlich müssen Betrieb, Wartung und Monitoring langfristig organisiert werden.</p>
          </div>
          <div class="split-media">
            <img src="images/gewerbe-solar-abend.jpg" alt="Solar-Contracting auf einem Unternehmensdach durch JOMA Solar" width="1400" height="800" fetchpriority="high" decoding="async">
          </div>
        </div>
        <div style="margin-top:34px;">
{render_cards([
    ("Hohe Investitionskosten", "Der Bau einer Photovoltaikanlage erfordert eine erhebliche Investition, die zunächst vom Unternehmen finanziert werden muss."),
    ("Unsicherheit bei Planung und Betrieb", "Von der technischen Planung über Bewilligungen bis zur Umsetzung entsteht ein erheblicher organisatorischer Aufwand."),
    ("Technische Verantwortung beim Unternehmen", "Bei einer Eigeninvestition liegt die Verantwortung für Betrieb, Überwachung und Performance der Anlage beim Eigentümer."),
    ("Wartung und Monitoring", "Monitoring, Wartung und allfällige Reparaturen müssen langfristig organisiert und finanziert werden."),
], cols=2)}
        </div>
      </div>
    </section>

    <section class="section-dark">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">Lösung</span>
          <h2>Solarstrom nutzen – ohne eigene Investition</h2>
          <p class="lead-p">Mit dem Contracting-Modell übernimmt JOMA Solar Planung, Finanzierung und Betrieb der Photovoltaikanlage. Ihr Unternehmen stellt die Dachfläche zur Verfügung und nutzt den erzeugten Solarstrom direkt vor Ort.</p>
        </div>
{render_cards([
    ("Keine Investitionskosten", "Die Photovoltaikanlage wird von JOMA Solar finanziert und realisiert. Ihr Unternehmen muss keine eigene Investition tätigen."),
    ("Solarstrom direkt im Betrieb nutzen", "Der erzeugte Strom wird direkt vor Ort verbraucht und reduziert den Bedarf an Netzstrom."),
    ("Planung, Betrieb und Wartung inklusive", "JOMA Solar übernimmt Planung, Installation, Monitoring sowie den langfristigen Betrieb der Anlage."),
    ("Langfristig stabile Energiekosten", "Durch eigenen Solarstrom wird Ihr Unternehmen unabhängiger von steigenden Strompreisen."),
], cols=2, dark=True)}
      </div>
    </section>

{render_more_solutions(
    "Weitere Lösungen",
    "Weitere Lösungen für Ihr Unternehmen",
    "Entdecken Sie weitere Möglichkeiten, wie Ihr Unternehmen Solarenergie effizient nutzen kann.",
    [
        ("gewerbe-speicher.html", "Energiespeicher &amp; Eigenverbrauch", "Speichern Sie überschüssigen Solarstrom und nutzen Sie ihn dann, wenn Ihr Betrieb Energie benötigt."),
        ("grossanlagen.html", "Photovoltaik-Grossanlagen", "Effiziente Solarlösungen für Industrie, Gewerbe und grosse Dachflächen – strukturiert geplant und umgesetzt."),
    ],
)}
    {kontakt_html}"""

    (SITE_DIR / "contracting.html").write_text(
        build_page_shell(
            "contracting.html",
            "Solar-Contracting ohne Investition | JOMA Solar GmbH",
            "Solarstrom für Ihr Unternehmen ohne eigene Investition: JOMA Solar plant, finanziert, baut und betreibt Ihre Photovoltaikanlage.",
            base_css,
            seasonal_script,
            con_main,
        ),
        encoding="utf-8",
    )

    # 12. jobs.html (1:1 mit Spontanbewerbungs-Formular)
    jobs_main = """    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Karriere bei JOMA Solar</span>
        <h1 data-slot="jobs_h1">Spontanbewerbung willkommen</h1>
        <p data-slot="jobs_sub">Aktuell ist bei uns keine Stelle ausgeschrieben. Wir sind aber immer offen für gute Leute, die Solaranlagen sauber montieren und Verantwortung übernehmen wollen.</p>
        <div class="hero-cta-row">
          <a href="#bewerbung" class="btn btn-primary">Spontan bewerben</a>
        </div>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <div class="center-head">
          <span class="section-kicker">Das bieten wir</span>
          <h2>Mehr als ein Job auf dem Dach</h2>
        </div>
        <div class="feature-card-grid-3">
          <article class="feature-card-box">
            <span class="section-kicker">01 · Team</span>
            <h3>Eingespieltes Umfeld</h3>
            <p>Ein junges, motiviertes Team, das dir viel Freiheit und Eigenverantwortung lässt.</p>
          </article>
          <article class="feature-card-box">
            <span class="section-kicker">02 · Verantwortung</span>
            <h3>Entwicklungsspielraum</h3>
            <p>Raum, Verantwortung zu übernehmen und dich beruflich gezielt weiterzuentwickeln.</p>
          </article>
          <article class="feature-card-box">
            <span class="section-kicker">03 · Vergütung</span>
            <h3>Faire Anstellung</h3>
            <p>Ein attraktiver und wettbewerbsfähiger Lohn in einem wachsenden Schweizer Fachbetrieb.</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section-alt" id="bewerbung">
      <div class="wrap">
        <div class="jobs-contact-grid">
          <div class="jobs-info-card">
            <span class="section-kicker">Lieber direkt?</span>
            <h3>Immer offen für gute Leute</h3>
            <p>Wenn du im Solarbereich zuhause bist oder aus einem Handwerksberuf kommst, schick uns trotzdem deine Unterlagen. Wir schauen sie persönlich an und melden uns, sobald etwas passt.</p>
            <div style="border-top:1px solid rgba(255,255,255,0.14);padding-top:14px;display:grid;gap:8px;">
              <div><strong>JOMA Solar GmbH</strong><br>Tägerhardstrasse 90<br>5430 Wettingen</div>
              <a href="tel:+41565584882">Jonathan Muggli: 056 558 48 82</a>
              <a href="mailto:info@joma-solar.ch?subject=Spontanbewerbung%20JOMA%20Solar">info@joma-solar.ch</a>
            </div>
            <p style="font-size:13px;color:#A1A1AA;">Es werden nur persönliche Bewerbungen berücksichtigt.</p>
          </div>
          <div class="contact-panel">
            <span class="section-kicker">Bewerbung</span>
            <h2 style="font-family:var(--font-head);font-size:26px;font-weight:700;margin:6px 0 8px;color:#121212;">Zeig uns, wer du bist</h2>
            <p style="color:#4B5563;font-size:15px;margin-bottom:20px;">Formular ausfüllen, fertig. Wir schauen uns jede Bewerbung persönlich an und melden uns zurück.</p>
            <form id="jomaJobForm" novalidate style="display:grid;gap:14px;">
              <div class="field-group">
                <label class="field-label" for="jobRole">Ich bewerbe mich als *</label>
                <select id="jobRole" name="role" class="field-select" required>
                  <option value="Spontanbewerbung">Spontanbewerbung</option>
                  <option value="Montageleiter Solar (w/m/d)">Montageleiter Solar (w/m/d)</option>
                </select>
              </div>
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="jobFirstName">Vorname *</label>
                  <input id="jobFirstName" name="first_name" type="text" class="field-input" autocomplete="given-name" placeholder="Max" required>
                </div>
                <div class="field-group">
                  <label class="field-label" for="jobLastName">Nachname *</label>
                  <input id="jobLastName" name="last_name" type="text" class="field-input" autocomplete="family-name" placeholder="Muster" required>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="jobEmail">E-Mail *</label>
                  <input id="jobEmail" name="email" type="email" class="field-input" autocomplete="email" placeholder="max.muster@beispiel.ch" required>
                </div>
                <div class="field-group">
                  <label class="field-label" for="jobPhone">Telefon *</label>
                  <input id="jobPhone" name="phone" type="tel" class="field-input" autocomplete="tel" placeholder="079 123 45 67" required>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="jobCity">Wohnort</label>
                  <input id="jobCity" name="city" type="text" class="field-input" autocomplete="address-level2" placeholder="Baden">
                </div>
                <div class="field-group">
                  <label class="field-label" for="jobWorkload">Gewünschtes Pensum</label>
                  <select id="jobWorkload" name="workload" class="field-select">
                    <option value="100 Prozent">100 Prozent</option>
                    <option value="80 Prozent">80 Prozent</option>
                    <option value="60 Prozent">60 Prozent</option>
                    <option value="Nach Absprache">Nach Absprache</option>
                  </select>
                </div>
              </div>
              <div class="form-grid-2">
                <div class="field-group">
                  <label class="field-label" for="jobStart">Frühester Eintritt</label>
                  <input id="jobStart" name="start_date" type="text" class="field-input" placeholder="zum Beispiel nach Vereinbarung">
                </div>
                <div class="field-group">
                  <label class="field-label" for="jobLicense">Führerausweis Kategorie B</label>
                  <select id="jobLicense" name="license" class="field-select">
                    <option value="Ja">Ja</option>
                    <option value="Nein">Nein</option>
                    <option value="In Ausbildung">In Ausbildung</option>
                  </select>
                </div>
              </div>
              <div class="field-group">
                <label class="field-label" for="jobMessage">Deine Nachricht</label>
                <textarea id="jobMessage" name="message" class="field-textarea" placeholder="Was du bisher gemacht hast und warum Solar dich interessiert."></textarea>
              </div>
              <div class="jobs-upload-note">
                <strong>Lebenslauf &amp; Zeugnisse:</strong> Damit deine Unterlagen sicher und direkt bei uns ankommen, sende Lebenslauf und Zeugnisse bitte anschliessend per E-Mail an <a href="mailto:info@joma-solar.ch?subject=Unterlagen%20Spontanbewerbung%20JOMA%20Solar">info@joma-solar.ch</a>.
              </div>
              <label class="check-row" for="jobConsent">
                <input type="checkbox" id="jobConsent" required>
                <span>Ich bin damit einverstanden, dass meine Angaben für den Bewerbungsprozess gemäss <a href="datenschutz.html" style="text-decoration:underline;color:#B84910;">Datenschutzerklärung</a> bearbeitet und gespeichert werden.</span>
              </label>
              <button type="submit" id="jobSubmitBtn" class="btn btn-primary" style="justify-self:start;">Bewerbung senden</button>
              <div id="jobFormErr" class="form-feedback" role="alert"></div>
              <div id="jobFormOk" class="form-feedback" role="status"></div>
            </form>
          </div>
        </div>
      </div>
    </section>"""

    (SITE_DIR / "jobs.html").write_text(
        build_page_shell(
            "jobs.html",
            "Jobs &amp; Karriere · Spontanbewerbung | JOMA Solar GmbH",
            "Arbeiten bei JOMA Solar GmbH in Wettingen: Spontanbewerbung für Solar- und Handwerksprofis im Kanton Aargau.",
            base_css,
            seasonal_script,
            jobs_main,
        ),
        encoding="utf-8",
    )

    # 13. datenschutz.html (vollstaendige CH-revDSG Datenschutzerklaerung auf echte FastSite-Technik abgeglichen)
    ds_main = """    <section class="page-hero">
      <div class="wrap">
        <span class="section-kicker">Datenschutz</span>
        <h1>Datenschutzerklärung</h1>
        <p>Informationen zur Bearbeitung von Personendaten gemäss schweizerischem Datenschutzgesetz (revDSG).</p>
      </div>
    </section>

    <section class="section-light">
      <div class="wrap">
        <article class="legal-article">
          <div>
            <h2>1. Allgemeine Hinweise</h2>
            <p>Der Schutz Ihrer persönlichen Daten ist uns ein wichtiges Anliegen. In dieser Datenschutzerklärung informieren wir Sie darüber, welche personenbezogenen Daten wir im Zusammenhang mit der Nutzung unserer Website erheben und wie wir diese verwenden. Die Verarbeitung personenbezogener Daten erfolgt in Übereinstimmung mit dem revidierten schweizerischen Datenschutzgesetz (revDSG).</p>
          </div>
          <div>
            <h2>2. Verantwortliche Stelle</h2>
            <p>Verantwortlich für die Datenverarbeitung auf dieser Website ist:<br>
            <strong>JOMA Solar GmbH</strong><br>
            Tägerhardstrasse 90<br>
            5430 Wettingen<br>
            Schweiz<br>
            E-Mail: <a href="mailto:info@joma-solar.ch" style="color:#B84910;text-decoration:underline;">info@joma-solar.ch</a><br>
            Website: www.joma-solar.ch</p>
          </div>
          <div>
            <h2>3. Erhebung und Verarbeitung personenbezogener Daten</h2>
            <p>Wir erheben und verarbeiten personenbezogene Daten nur, soweit dies zur Bereitstellung einer funktionsfähigen Website sowie unserer Inhalte und Leistungen erforderlich ist. Zu den verarbeiteten Daten können insbesondere gehören:</p>
            <ul>
              <li>Name und Vorname</li>
              <li>E-Mail-Adresse und Telefonnummer</li>
              <li>Adresse und Wohnort (bei Offerten-, Beratungs- oder Bewerbungsanfragen)</li>
              <li>IP-Adresse, Datum, Uhrzeit sowie technische Browser- und Gerätedaten</li>
              <li>Weitere Angaben, die Sie uns über Kontakt-, Bewerbungsformulare oder per E-Mail übermitteln</li>
            </ul>
            <p style="margin-top:8px;">Diese Daten werden ausschliesslich zur Bearbeitung Ihrer Anfrage, Ihres Bewerbungsverfahrens oder zur Bereitstellung unserer Dienstleistungen verwendet.</p>
          </div>
          <div>
            <h2>4. Kontaktformulare &amp; E-Mail-Zustellung (Resend)</h2>
            <p>Wenn Sie uns über ein Kontaktformular oder per E-Mail kontaktieren, werden die von Ihnen übermittelten Daten zur Bearbeitung Ihrer Anfrage gespeichert und ausschliesslich für die Kommunikation mit Ihnen genutzt. Der technische Versand von Formularanfragen erfolgt über unseren Auftragsbearbeiter <strong>Resend</strong> (E-Mail-Zustelldienst) direkt an unser Postfach. Eine Weitergabe an sonstige Dritte erfolgt nicht ohne Ihre Einwilligung.</p>
          </div>
          <div>
            <h2>5. Bewerbungsformular (Spontanbewerbungen)</h2>
            <p>Angaben aus dem Bewerbungsformular auf unserer Seite «Jobs» sowie per E-Mail nachgereichte Unterlagen (z. B. Lebenslauf und Zeugnisse) werden streng vertraulich und ausschliesslich zur Prüfung Ihrer Bewerbung verwendet. Es haben nur die für die Rekrutierung zuständigen Personen der JOMA Solar GmbH Zugriff.</p>
          </div>
          <div>
            <h2>6. Hosting über Cloudflare Pages</h2>
            <p>Diese Website wird über <strong>Cloudflare Pages</strong> (Cloudflare, Inc.) ausgeliefert. Beim Aufruf der Website können technische Zugriffsdaten wie IP-Adresse, Datum und Uhrzeit des Zugriffs, Browserinformationen und aufgerufene Seiten in Sicherheits- und Betriebsprotokollen verarbeitet werden. Dies ist erforderlich, um eine schnelle, stabile und vor Missbrauch geschützte Bereitstellung der Website zu gewährleisten.</p>
          </div>
          <div>
            <h2>7. Google-Bewertungen (Proxy ohne Besucher-Tracking)</h2>
            <p>Auf unserer Referenzseite zeigen wir echte Kundenbewertungen aus Google. Die Bewertungen werden ausschliesslich serverseitig über unseren eigenen Proxy in Abständen von rund 48 Stunden zwischengespeichert und lokal ausgeliefert. Beim Besuch unserer Website wird <strong>keine</strong> direkte Verbindung zwischen Ihrem Browser und Google aufgebaut und es werden keine Besucher-IP-Adressen an Google übermittelt. Erst wenn Sie aktiv auf den externen Link zu Google Maps klicken, verlassen Sie unsere Website.</p>
          </div>
          <div>
            <h2>8. Eingebettete Videos (Vimeo mit Click-to-Play)</h2>
            <p>Unsere Kundenstimmen-Videos sind datenschutzfreundlich als Zwei-Klick-Vorschaubild (Click-to-Play) eingebunden. Beim normalen Laden der Seite wird ausschliesslich ein lokal gespeichertes Vorschaubild angezeigt und es fliessen keinerlei Daten an Vimeo. Erst wenn Sie aktiv auf «Video abspielen» klicken, wird der Player von Vimeo (<code>player.vimeo.com</code>, mit aktiviertem Do-Not-Track-Parameter <code>dnt=1</code>) geladen.</p>
          </div>
          <div>
            <h2>9. Cookies und technische Daten</h2>
            <p>Diese Website verzichtet beim regulären Besuch auf Werbe- und Analyse-Cookies sowie Tracking-Pixel. Es kommen ausschliesslich technisch notwendige Funktionen zum Einsatz, die für die sichere Darstellung und den Betrieb der Website erforderlich sind. Sie können Cookies in den Einstellungen Ihres Browsers jederzeit deaktivieren oder löschen.</p>
          </div>
          <div>
            <h2>10. Speicherdauer</h2>
            <p>Personenbezogene Daten werden nur so lange gespeichert, wie dies für die jeweiligen Zwecke erforderlich ist oder gesetzliche Aufbewahrungspflichten bestehen. Nicht weiterverfolgte Bewerbungsunterlagen werden nach Abschluss des Auswahlverfahrens gelöscht, sofern keine ausdrückliche Einwilligung zur längeren Aufbewahrung vorliegt.</p>
          </div>
          <div>
            <h2>11. Ihre Rechte</h2>
            <p>Sie haben im Rahmen des geltenden schweizerischen Datenschutzrechts jederzeit folgende Rechte:</p>
            <ul>
              <li>Auskunft über Ihre gespeicherten personenbezogenen Daten</li>
              <li>Berichtigung unrichtiger Daten</li>
              <li>Löschung Ihrer Daten</li>
              <li>Einschränkung der Verarbeitung</li>
              <li>Widerspruch gegen die Datenverarbeitung</li>
            </ul>
            <p style="margin-top:8px;">Für entsprechende Anfragen wenden Sie sich jederzeit an <a href="mailto:info@joma-solar.ch" style="color:#B84910;text-decoration:underline;">info@joma-solar.ch</a>.</p>
          </div>
          <div>
            <h2>12. Änderungen der Datenschutzerklärung</h2>
            <p>Wir behalten uns vor, diese Datenschutzerklärung anzupassen, damit sie stets den aktuellen rechtlichen Anforderungen entspricht oder Änderungen unserer Dienstleistungen berücksichtigt.</p>
            <p style="margin-top:10px;color:#6B7280;font-size:14px;"><strong>Stand:</strong> Dezember 2026</p>
          </div>
        </article>
      </div>
    </section>"""

    (SITE_DIR / "datenschutz.html").write_text(
        build_page_shell(
            "datenschutz.html",
            "Datenschutzerklärung | JOMA Solar GmbH",
            "Datenschutzerklärung der JOMA Solar GmbH (Wettingen) gemäss schweizerischem Datenschutzgesetz (revDSG).",
            base_css,
            seasonal_script,
            ds_main,
        ),
        encoding="utf-8",
    )

    # 14. Update site.json & config.json
    all_pages = [
        "index.html",
        "privatkunden.html",
        "batteriespeicher.html",
        "vorgehen.html",
        "serviceversprechen.html",
        "gewerbekunden.html",
        "gewerbe-speicher.html",
        "grossanlagen.html",
        "contracting.html",
        "referenzen.html",
        "team.html",
        "jobs.html",
        "impressum.html",
        "datenschutz.html",
    ]
    site_json_path = SITE_DIR / "site.json"
    site_data = json.loads(site_json_path.read_text(encoding="utf-8"))
    site_data["Updated"] = "2026-12-29"
    site_data["PagesCount"] = len(all_pages)
    site_json_path.write_text(json.dumps(site_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    cfg_path = SITE_DIR / "config.json"
    cfg_data = json.loads(cfg_path.read_text(encoding="utf-8"))
    cfg_data["pages"] = all_pages
    cfg_path.write_text(json.dumps(cfg_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    design_vibe_clean = {
        "updated_at": "2026-12-29 09:30:00",
        "client": "preview-joma-original",
        "preset": "",
        "vibe_prompt": "",
        "colors": {
            "primary": "#f5793b",
            "primaryInk": "#121212",
            "primaryOnLight": "#b84910",
            "heroBg": "#121212",
            "heroText": "#ffffff",
            "bodyBg": "#ffffff",
            "cardBg": "#3b3b36",
            "footerBg": "#121212",
            "footerText": "#ffffff",
        },
        "nav_style": "underline",
        "nav_items": [
            {"index": 0, "href": "punkt-1", "label": "Privatkunden"},
            {"index": 1, "href": "punkt-2", "label": "Geschäftskunden"},
            {"index": 2, "href": "referenzen.html", "label": "Referenzen"},
            {"index": 3, "href": "team.html", "label": "Team"},
            {"index": 4, "href": "jobs.html", "label": "Jobs"},
            {"index": 5, "href": "index.html#kontakt", "label": "Kontakt"},
        ],
        "style_matrix": {
            "archetype": "original",
            "surface": "original",
            "rhythm": "original",
            "heroLayout": "original",
            "typo": "original",
        },
        "css": "",
    }
    (SITE_DIR / "design-vibe.json").write_text(
        json.dumps(design_vibe_clean, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )

    print(f"BUILD_JOMA_ORIGINAL_OK: {len(all_pages)} pages written/patched.")


def fix_logo_alts_only() -> None:
    count = 0
    for p in sorted(SITE_DIR.glob("*.html")):
        if p.name in ("cockpit.html", "404.html"):
            continue
        t = p.read_text(encoding="utf-8")
        nt = re.sub(
            r'(<img[^>]*src=["\']images/logo\.svg["\'][^>]*alt=["\'])([^"\']*)(["\'])',
            lambda m: m.group(1) + LOGO_ALT + m.group(3),
            t,
        )
        if p.name == "index.html":
            nt = re.sub(
                r'(<figure class="mxs-stage__slide">\s*<img[^>]*?)loading="lazy"',
                r'\1loading="eager"',
                nt,
            )
        if nt != t:
            p.write_text(nt, encoding="utf-8")
            count += 1
    print(f"LOGO_ALT_NORMALIZED: {count} files")


if __name__ == "__main__":
    import sys
    if "--fix-logo-alt" in sys.argv:
        fix_logo_alts_only()
    else:
        main()
