#!/usr/bin/env python3
"""
FastSite – 2-Tab Google Sheets Sync (Link-Zentrale + Kunden & Offerten)
=======================================================================
Synchronisiert beide produktiven FastSite-Tabellen auf das 2-Tab-System:
- Tab «🔗 Link-Zentrale» (8 Spalten A..H, 1 Zeile = exakt 1 Link)
- Tab «📋 Kunden & Offerten» (9 Spalten A..I, kaufmaennische Uebersicht)

1. Jenny Ettle (JE-MI) Partner-Sheet (1O3EqOCqGS5HbE5rWxIBoTk8lLA0a2Pz30F7yKiEbRms):
   - Index 0: 🔗 Link-Zentrale | Index 1: 📋 Kunden & Offerten (nur Jenny-Projekte)
2. David Huegli (Magnet XS) Master-Sheet (1horD2vDfLDnVb9SEoBmXc-tjP8auMAMaqfdrb_g-Sho):
   - Index 0: 🌐 Domain- & Firewall-Matrix (schreibgeschuetzt)
   - Index 1: 🔗 Link-Zentrale
   - Index 2: 📋 Kunden & Offerten
   - Index 3: 🛡️ Widget- & Embed-Waechter (schreibgeschuetzt)

Regel-Konformitaet:
- BACKEND-DB-RULES.md (Canary: BACKEND-DB-2026-V1, #BE-07 Retry & Zero-Silent-Failure)
- LANG-KODEX-CH.md (Canary: LANG-CH-2026-V1, 100 % ss statt Eszett)
- DEPLOY-MAP.md (Canary: DEPLOY-MAP-2026-V1)
"""

from __future__ import annotations

import argparse
import contextlib
import fcntl
import json
import os
import re
import subprocess
import threading
import time
import urllib.parse
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, Iterator, List, Optional, Tuple

import requests
from google.auth.transport.requests import Request
from google.oauth2 import service_account

JENNY_SPREADSHEET_ID = "1O3EqOCqGS5HbE5rWxIBoTk8lLA0a2Pz30F7yKiEbRms"
JENNY_SPREADSHEET_URL = f"https://docs.google.com/spreadsheets/d/{JENNY_SPREADSHEET_ID}/edit"
JENNY_SPREADSHEET_TITLE = "FastSite – Kunden- & URL-Zentrale (Jenny Ettle · JE-MI)"

DAVID_SPREADSHEET_ID = "1horD2vDfLDnVb9SEoBmXc-tjP8auMAMaqfdrb_g-Sho"
DAVID_SPREADSHEET_URL = f"https://docs.google.com/spreadsheets/d/{DAVID_SPREADSHEET_ID}/edit"
DAVID_SPREADSHEET_TITLE = "FastSite – Master-Kunden- & URL-Zentrale (David Hügli · Alle Partner)"

OFFERS_TAB_TITLE = "📋 Kunden & Offerten"
LEGACY_TAB_TITLE = "Kunden & URL-Zentrale"
LINKS_TAB_TITLE = "🔗 Link-Zentrale"
PROTOTYPE_TAB_TITLE = "🧪 Prototyp: Link-Zentrale"
PROTECTED_TAB_IDS = {1649650937, 1295758396}

DEFAULT_SPREADSHEET_ID = JENNY_SPREADSHEET_ID
DEFAULT_SPREADSHEET_URL = JENNY_SPREADSHEET_URL
DEFAULT_TAB_TITLE = OFFERS_TAB_TITLE

MONTHLY_YEAR2_CHF = 35
MONTHLY_SMART_PRO_YEAR2_CHF = 45
MONTHLY_PLAN_LABEL = "CHF 35.— / Mt. (Basis: Hosting, Cockpit, SEO-/KI-Such-Autopilot & einfaches Standard-Kontaktformular) bzw. CHF 45.— / Mt. (Smart-Pro: inkl. geführter Smart-Anfrage, Foto-Upload, Sparten-Routing, 1-Seiten-A4-PDF & WhatsApp-Service, statt CHF 295.—/Mt. bei separaten Formular-Anbietern)"

PARTNER_SHEET_OWNER = "jenny"
REPORTS_DIR = Path("/home/brainuser/workspaces/mxs-embed/reports")
UPSERT_LOCK_PATH = Path("/tmp/webpilot_sheets_sync.lock")
_UPSERT_THREAD_LOCK = threading.Lock()

# Interne Alt-/Referenz-Slugs aus frueheren ACP-Tests (weder in Jennys noch in Davids Agentur-Sheet)
EXCLUDED_INTERNAL_SLUGS = {
    "hiltbrand",
    "birchmeier",
    "hochuli-zimmermann",
    "preview-birchmeier",
    "preview-hiltbrand",
    "preview-hochuli-zimmermann",
    "sandbox-fastsite-qa",
    "sandbox-fastsite-qa-other",
}

# Fuer Jennys Partner-Sheet zusaetzlich alle Nicht-Jenny-Slugs ausschliessen
EXCLUDED_PARTNER_SLUGS = EXCLUDED_INTERNAL_SLUGS | {
    "get-more-sales",
    "preview-get-more-sales",
    "holz-susi",
    "preview-holz-susi",
    "imp-marketing",
    "preview-imp-marketing",
    "autohauser",
    "preview-autohauser",
}

SA_PATHS = [
    "/home/brainuser/.config/gcloud/legacy_credentials/pro-0396-acp-authen-cont-pilot@appspot.gserviceaccount.com/adc.json",
    r"C:\Users\Daviduserich\AppData\Roaming\gcloud\legacy_credentials\pro-0396-acp-authen-cont-pilot@appspot.gserviceaccount.com\adc.json",
]

PARTNER_CONFIG_PATHS = [
    Path("/home/brainuser/vault-plain/10-Projects/WebPilot-Pro0416/03-Fulfillment/partner_config.json"),
    Path("/home/brainuser/workspaces/mxs-embed/config/partner_config.json"),
]

V3_COLUMN_HEADER = "Neu: Werk-Modell v3.2 (Preis & Score)"
OFFERS_HEADERS = [
    "Aktiv",
    "Firma / Verein",
    "Option 1: Einmal-Preis & Score",
    V3_COLUMN_HEADER,
    "Option 2: ODER Monats-Offerte (ohne Einmalzahlung)",
    "Preis-Begründung & Aha-Punkte",
    "Branche & Kontext",
    "Partner",
    "Eingereicht am (Datum & Uhrzeit)",
    "Status & Fertigstellung",
]
DAVID_OFFERS_HEADERS = OFFERS_HEADERS
HEADERS = OFFERS_HEADERS


def _get_offers_headers(is_master: bool = False) -> List[str]:
    return list(OFFERS_HEADERS)

LINKS_HEADERS = [
    "Firma / Verein",
    "Zielgruppe / Schutz",
    "Stufe / Variante",
    "Umfang",
    "Link (1 Klick / 1× Ctrl+C)",
    "Spezial-Parameter / Demo",
    "Partner",
    "Hinweis",
]

LEGACY_19_HEADERS = [
    "Aktiv",
    "Firma / Verein",
    "Option 1: Einmal-Preis & Score",
    "Option 2: ODER Monats-Offerte (ohne Einmalzahlung)",
    "Preis-Begründung & Aha-Punkte",
    "Für Kunden: Zeigeversion (-v2)",
    "Intern: Komplettes Redesign",
    "Intern: Übernahme 1:1 (Original)",
    "Intern: Übernahme Modern",
    "Kunden-Freigabe Vollversion (Hash-Link)",
    "Spezial-Demos & Parameter (?demo=...)",
    "Studio Cockpit v4.0",
    "Kunden-Cockpit Light (Nur Texte)",
    "Vorher/Nachher-Report (PDF)",
    "Ursprungs-Webseite (Original)",
    "Branche & Kontext",
    "Partner",
    "Eingereicht am (Datum & Uhrzeit)",
    "Status & Fertigstellung",
]


def resolve_variant_urls(clean_slug: str) -> Tuple[str, str]:
    """Ermittelt automatisch 1:1 Original- & Modern-Tweak-URLs anhand realer Ordner (#SYS-01)."""
    base_dir = Path("/home/brainuser/workspaces/mxs-embed")
    orig_url = f"https://vorschau.fastsite.ch/{clean_slug}-original/" if (base_dir / f"preview-{clean_slug}-original").is_dir() else ""
    mod_url = f"https://vorschau.fastsite.ch/{clean_slug}-modern/" if (base_dir / f"preview-{clean_slug}-modern").is_dir() else ""
    return orig_url, mod_url


def _resolve_report_url(clean_slug: str, explicit_url: str = "") -> str:
    """Gibt nur existierende PDF-Reports zurueck (kein toter 404-Synthese-Link fuer EWAG)."""
    exp = (explicit_url or "").strip()
    if exp:
        m = re.search(r"/reports/([^/?#]+\.pdf)$", exp)
        if m and REPORTS_DIR.is_dir() and not (REPORTS_DIR / m.group(1)).is_file():
            return ""
        return exp
    if clean_slug:
        cand = REPORTS_DIR / f"{clean_slug}-vorher-nachher-report.pdf"
        if cand.is_file():
            return f"https://vorschau.fastsite.ch/reports/{clean_slug}-vorher-nachher-report.pdf"
    return ""


def _is_missing_local_report_url(url: str, clean_slug: str = "") -> bool:
    u = (url or "").strip()
    m = re.search(r"/reports/([^/?#]+\.pdf)$", u)
    if not m:
        return False
    if REPORTS_DIR.is_dir() and not (REPORTS_DIR / m.group(1)).is_file():
        return True
    return False


def format_ch_datetime(raw_ts: Any, fallback: str = "") -> str:
    s = str(raw_ts or "").strip()
    if not s:
        return fallback
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})[T\s](\d{2}):(\d{2})", s)
    if m:
        yyyy, mm, dd, hh, mi = m.groups()
        return f"{dd}.{mm}.{yyyy} · {hh}:{mi} Uhr"
    if "Uhr" in s:
        return s
    return s


def parse_chf_amount(chf_str: Any, fallback: int = 1800) -> int:
    if isinstance(chf_str, (int, float)):
        return int(chf_str)
    s = str(chf_str or "")
    s_clean = s.split("\n")[0]
    digits = re.sub(r"[^0-9]", "", s_clean)
    return int(digits) if digits else fallback


def format_chf(amount: int) -> str:
    s = f"{int(amount):,}".replace(",", "'")
    return f"CHF {s}.—"


def compute_monthly_pricing(recommended_chf: Any) -> Dict[str, Any]:
    einmalig = parse_chf_amount(recommended_chf, fallback=1800)
    year1 = int(round((einmalig / 12.0 + MONTHLY_YEAR2_CHF) / 5.0) * 5)
    year1_pro = year1 + 10
    year2 = MONTHLY_YEAR2_CHF
    year2_pro = MONTHLY_SMART_PRO_YEAR2_CHF
    return {
        "monthly_year1_chf": year1,
        "monthly_year1_pro_chf": year1_pro,
        "monthly_year2_chf": year2,
        "monthly_year2_pro_chf": year2_pro,
        "monthly_plan_label": MONTHLY_PLAN_LABEL,
        "monthly_display": f"1. Jahr: CHF {year1}.—/Mt. (Smart-Pro: CHF {year1_pro}.—/Mt.) · ab 2. Jahr: CHF 35.— / 45.— Mt.",
        "monthly_sheet_display": (
            f"ODER ohne Einmalzahlung (Aufbau inklusive):\n"
            f"1. Jahr: CHF {year1}.— / Mt. Basis · ab 2. Jahr: CHF 35.— / Mt.\n"
            f"(Hosting, Cockpit, SEO-/KI-Such-Autopilot & einfaches Standard-Kontaktformular)\n"
            f"Optional Smart-Pro (+ CHF 10.— / Mt., d. h. CHF {year1_pro}.— im 1. Jahr / CHF 45.— ab 2. Jahr): geführte Smart-Anfrage, Foto-Upload, Routing, A4-PDF & WhatsApp.\n"
            f"Individuelle Formular-Anpassungen auf Wunsch einmalig nach Aufwand."
        ),
    }


def format_einmal_price_sheet_cell(recommended_chf: str, complexity_score: str, formula_chf: str) -> str:
    rec = (recommended_chf or "CHF 1'800.—").splitlines()[0].replace(" einmalig", "").strip()
    score = (complexity_score or "5.0 / 10.0").strip()
    form = (formula_chf or rec).strip()
    return (
        f"{rec} einmalig\n"
        f"+ CHF 35.— / Mt. Basis (inkl. Standard-Kontaktformular) · Optional Smart-Pro: + CHF 10.— / Mt.\n"
        f"Score: {score} · Formel: {form}"
    )


def split_source_and_context(raw_source_or_context: str, explicit_context: str = "") -> Tuple[str, str]:
    raw = (raw_source_or_context or "").strip()
    ctx = (explicit_context or "").strip()
    url_match = re.search(r"https?://[^\s–]+", raw)
    extracted_url = url_match.group(0).strip() if url_match else ""
    if extracted_url:
        rest = raw.replace(extracted_url, "").strip(" –-·:")
        final_ctx = ctx or rest
        return extracted_url, final_ctx
    return "", (ctx or raw)


# Kanonische Projektliste fuer Dual-Sync:
# - In Davids Master-Sheet erscheinen ALLE 9 Projekte (IMP GmbH an Position 1 + alle 8 Projekte von Jenny Ettle).
# - In Jennys Partner-Sheet erscheinen ausschliesslich die 8 Projekte mit Partner "Jenny Ettle (JE-MI)".
SEED_PROJECTS = [
    {
        "slug": "balance-drive",
        "active": True,
        "company": "Balance Drive AG (Schmitten & Muntelier FR)",
        "pricing_recommended_chf": "CHF 3'800.—",
        "complexity_score": "7.8 / 10.0",
        "pricing_formula_chf": "CHF 3'500.—",
        "pricing_rationale": "Hochspezialisierter Schweizer B2B-Industrieauftritt für Präzisionsgetriebe (11 tiefe Fachseiten über 5 Produktlinien inkl. Kronenrad Royal® & Nabtesco Zykloid-/Wellgetriebe, 51 veredelte Originalbilder, 19 PDF-Kataloge/Fachberichte/AGBs, 2 Standorte Schmitten & Muntelier, 2 Produkt-FAQs, 3-Schritte-Anfrage & Studio Cockpit v4.4.9) als 1:1 Modern-Tweak. Ein einziger qualifizierter Industrie-Auftrag amortisiert den gesamten Aufbau mehrfach.",
        "v2_url": "",
        "vollversion_url": "https://vorschau.fastsite.ch/balance-drive/",
        "original_url": "",
        "modern_url": "https://vorschau.fastsite.ch/balance-drive-modern/",
        "full_share_url": "",
        "special_demos": "",
        "cockpit_url": "https://vorschau.fastsite.ch/balance-drive-modern/cockpit.html?token=balancedrive2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/balance-drive-modern/cockpit.html?token=balancedrive2026&mode=light",
        "audit_report_url": "",
        "source_url": "https://balance-drive.com/",
        "branch_context": "Präzisionsgetriebe, kundenspezifische Antriebe, Kronenrad Royal® & Nabtesco-Partner (UID CHE-394.966.868) in 3185 Schmitten & 3286 Muntelier FR",
        "partner": "David Hügli (Magnet XS)",
        "submitted_at": "15.12.2026 · 18:46 Uhr",
        "status": "🟢 Bereit zum Zeigen (Fertig: 15.12.2026 · 19:05 Uhr · 0 P1/P2)",
    },
    {
        "slug": "weltmaedchenfussballtag",
        "active": True,
        "company": "Weltmädchenfussballtag Winterthur (Sportpark Deutweg / WIN4)",
        "pricing_recommended_chf": "CHF 2'600.—",
        "complexity_score": "5.6 / 10.0",
        "pricing_formula_chf": "CHF 2'550.—",
        "pricing_rationale": "Moderner 8-Seiten-Event-Auftritt (Start, Programm & Zeitplan, Turnier & Teams, Sessions & Workshops, Anreise & Situationsplan, Partner:innen & Projektteam, Fotogalerie, Kontakt + 404) in der originalen Violett-/Lime-Marken-DNA (#1F044A / #B6F038). Löst die schwerfällige WordPress-/Elementor-/SureCookie-Installation (209 KB HTML, Google Fonts, Cookie-Banner) ab durch 0 Drittdomain-Requests, Self-Hosted Fonts, 27 lokale Original-Bilder, 0 P1 / 0 P2 und Studio Cockpit v4.4.19 (Full & Light). Hosting-Empfehlung: FastSite KMU-Sorglos-Betrieb (CHF 35.—/Mt.).",
        "v2_url": "",
        "vollversion_url": "https://vorschau.fastsite.ch/weltmaedchenfussballtag/",
        "cockpit_url": "https://vorschau.fastsite.ch/weltmaedchenfussballtag/cockpit",
        "cockpit_light_url": "https://vorschau.fastsite.ch/weltmaedchenfussballtag/cockpit?mode=light",
        "audit_report_url": "",
        "source_url": "https://weltmaedchenfussballtag.ch/",
        "branch_context": "Schweizer Mädchenfussball-Grossanlass (400+ Spielerinnen, 1'000 Besuchende, RA-13, C–F-Juniorinnen, Inklusionsturnier, Sessions & Forum «Gleichstellung im Sport») im Sportpark Deutweg / WIN4, 8400 Winterthur",
        "partner": "Jenny Ettle (JE-MI)",
        "submitted_at": "21.12.2026 · 20:07 Uhr",
        "status": "🟢 Bereit zum Zeigen (Fertig: 21.12.2026 · 20:15 Uhr · 0 P1/P2)",
    },
    {
        "slug": "spielwiese",
        "active": True,
        "company": "FastSite Spielwiese · Demo & Blog-Werkstatt (Intern)",
        "pricing_recommended_chf": "CHF 0.—",
        "complexity_score": "Intern · Demo",
        "pricing_formula_chf": "CHF 0.—",
        "pricing_rationale": "Interne FastSite Spielwiese für David & Jenny zum gemeinsamen Testen und Demonstrieren (4 Seiten inkl. fertiger Stufe-0-Blog-Demo mit 3 Beispiel-Artikeln, nativem Einheiten-Editor v4.4.19, Spalten-Umschalter 1–3 Spalten, Aufklapp-Lesemodus und Kontakt-Test im preview_safe_mode).",
        "v2_url": "",
        "vollversion_url": "https://vorschau.fastsite.ch/spielwiese/",
        "cockpit_url": "https://vorschau.fastsite.ch/spielwiese/cockpit",
        "cockpit_light_url": "https://vorschau.fastsite.ch/spielwiese/cockpit?mode=light",
        "special_demos": "Blog-Demo (Stufe 0 · 3 Artikel):\nhttps://vorschau.fastsite.ch/spielwiese/blog.html",
        "audit_report_url": "",
        "source_url": "",
        "branch_context": "Interne Test- und Demo-Webseite (David & Jenny) mit Blog-Vorlage (Stufe 0), Einheiten-Editor v4.4.19 & noindex",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Interne Spielwiese (David & Jenny · Blog-Demo)",
    },
    {
        "slug": "atelier-piede",
        "active": True,
        "company": "Atelier Piede – Praxis für Fusspflege (Christina Widmer – von Moos, 5742 Kölliken AG)",
        "pricing_recommended_chf": "CHF 1'200.—",
        "complexity_score": "3.0 / 10.0",
        "pricing_formula_chf": "CHF 1'200.—",
        "pricing_rationale": "Pragmatischer, edler One-Pager «Flyer = Webseite» direkt ab Original-PDF-Flyer (Hero mit Original-Spa-Foto & AP-Monogramm, alle 3 Praxisbehandlungen Small CHF 79.– / Standard CHF 89.– / Premium CHF 115.–, Mobile Fusspflege nach Aufwand, Direktkontakt inkl. WhatsApp & einfaches Standard-Terminformular im CHF 35.—/Mt. Basis-Tarif plus Studio Cockpit v4.0).",
        "v2_url": "",
        "vollversion_url": "",
        "original_url": "https://vorschau.fastsite.ch/atelier-piede/",
        "modern_url": "",
        "full_share_url": "",
        "special_demos": "",
        "cockpit_url": "https://vorschau.fastsite.ch/atelier-piede/cockpit.html?token=atelierpiede2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/atelier-piede/cockpit.html?token=atelierpiede2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/atelier-piede/assets/atelier-piede-flyer.pdf",
        "source_url": "https://www.atelierpiede.ch",
        "branch_context": "One-Pager ab PDF-Flyer · Praxis für Fusspflege & Mobile Fusspflege (5742 Kölliken AG)",
        "partner": "Jenny Ettle (JE-MI)",
        "submitted_at": "27.11.2026 · 15:30 Uhr",
        "status": "🟢 Bereit zum Zeigen (Fertig: 27.11.2026 · 16:00 Uhr · 0 P1/P2)",
    },
    {
        "slug": "ewagsuhr",
        "active": True,
        "company": "EWAG / E. Widmer AG (Suhr AG)",
        "pricing_recommended_chf": "CHF 2'400.—",
        "complexity_score": "5.4 / 10.0",
        "pricing_formula_chf": "CHF 2'350.—",
        "pricing_rationale": "Traditionsreicher Elektro-Fachbetrieb seit 1925 (45 Mitarbeitende, 11 Dienstleistungen, 11 Referenzen EFH/MFH/Gewerbe, Ausstellung & Verkaufsladen, 24h-Pikett, 4 offene EFZ-/Lehrstellen 2027) – komplett als 1:1 Original-Übernahme und 1:1 Modern-Tweak inkl. 3-Schritte Smart-Anfrage & Studio Cockpit v4.0.",
        "v2_url": (
            "1:1 Original (Vorschau):\n"
            "https://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/\n\n"
            "1:1 Modern-Tweak (Vorschau):\n"
            "https://vorschau.fastsite.ch/ewagsuhr-modern-v2-b458d9cb919b9238/"
        ),
        "vollversion_url": "",
        "original_url": "https://vorschau.fastsite.ch/ewagsuhr-original/",
        "modern_url": "https://vorschau.fastsite.ch/ewagsuhr-modern/",
        "full_share_url": (
            "1:1 Original (Vollversion):\n"
            "https://vorschau.fastsite.ch/ewagsuhr-original-f-bf3e65d9aa180800/\n\n"
            "1:1 Modern-Tweak (Vollversion):\n"
            "https://vorschau.fastsite.ch/ewagsuhr-modern-f-de6e94d2e3e21a72/"
        ),
        "special_demos": "",
        "cockpit_url": "https://vorschau.fastsite.ch/ewagsuhr-modern/cockpit.html?token=ewagsuhr2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/ewagsuhr-modern/cockpit.html?token=ewagsuhr2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/ewagsuhr-domain-mail-wechsel-leitfaden.pdf",
        "source_url": "https://www.ewagsuhr.ch/",
        "branch_context": "Elektro-, Telecom- & Netzwerkinstallationen, Gebäudeautomation, PV, e-Mobilität, Haushaltsgeräte, Ausstellung & 24h-Pikett in 5034 Suhr AG",
        "partner": "Jenny Ettle (JE-MI)",
        "submitted_at": "26.11.2026 · 22:00 Uhr",
        "status": "🟢 Bereit zum Zeigen (Fertig: 26.11.2026 · 22:15 Uhr · 0 P1/P2)",
    },
    {
        "slug": "hochuli",
        "active": True,
        "company": "Hochuli Schlossrued AG (Schlossrued AG)",
        "pricing_recommended_chf": "CHF 2'600.—",
        "complexity_score": "6.4 / 10.0",
        "pricing_formula_chf": "CHF 2'550.—",
        "pricing_rationale": "Traditionsreicher Holzbau- & Dachsystem-Fachbetrieb (16 Mitarbeitende, 8 Kernleistungen, 10 Referenzen EFH/MFH/Landwirtschaft, Treppenbau & 24h-Notfall) – komplett als 1:1 Original-Übernahme und 1:1 Modern-Tweak inkl. 3-Schritte Smart-Anfrage & Studio Cockpit v4.1.",
        "v2_url": (
            "1:1 Original (Vorschau):\n"
            "https://vorschau.fastsite.ch/hochuli-original-v2-47008dcaf0970236/\n\n"
            "1:1 Modern-Tweak (Vorschau):\n"
            "https://vorschau.fastsite.ch/hochuli-modern-v2-a43df9925b71374c/"
        ),
        "vollversion_url": "https://vorschau.fastsite.ch/hochuli/",
        "original_url": "https://vorschau.fastsite.ch/hochuli-original/",
        "modern_url": "https://vorschau.fastsite.ch/hochuli-modern/",
        "full_share_url": (
            "1:1 Original (Vollversion):\n"
            "https://vorschau.fastsite.ch/hochuli-original-f-d14e55c6d3f6a80f/\n\n"
            "1:1 Modern-Tweak (Vollversion):\n"
            "https://vorschau.fastsite.ch/hochuli-modern-f-c2c0890bcb08e93c/"
        ),
        "special_demos": "",
        "cockpit_url": "https://vorschau.fastsite.ch/hochuli-modern/cockpit.html?token=hochuli2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/hochuli-modern/cockpit.html?token=hochuli2026&mode=light",
        "audit_report_url": "",
        "source_url": "https://www.hochuli-gruppe.ch/",
        "branch_context": "Holzbau, Bedachung, Innenausbau, Treppenbau, Spenglerei & 24h-Notfall in 5044 Schlossrued AG",
        "partner": "Jenny Ettle (JE-MI)",
        "submitted_at": "11.12.2026 · 22:00 Uhr",
        "status": "🟢 Bereit zum Zeigen (Fertig: 11.12.2026 · 23:00 Uhr · 0 P1/P2)",
    },
    {
        "slug": "autohauser",
        "active": True,
        "company": "Jakob Hauser AG · autohauser® (3 Domains, 4665 Oftringen)",
        "pricing_recommended_chf": "CHF 3'950.—",
        "complexity_score": "8.8 / 10.0",
        "pricing_formula_chf": "CHF 3'900.—",
        "pricing_rationale": "Kompletter 3-Sparten-Webauftritt für alle 3 Domains (autohauser.ch Unfall/Hagel/Glas, autohauser-beschriftung.ch folioCar® & autohauser-classics.ch mit Fahrzeugangeboten & YellowFox®), 26 statischen Ratgeber-Seiten, 72 lokal gehosteten PDFs, 5 nativen 60-Sekunden-Foto-/PDF-Formularen inkl. sicherem Abteilungs-Mail-Routing plus Lazy-Einbindung aller aktiven Spezial-JotForms (behebt 503-Fehler & totes Glas-Formular) sowie Studio Cockpit v4.0 + Stil-Matrix.",
        "v2_url": "https://vorschau.fastsite.ch/autohauser-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/autohauser-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/autohauser-vollversion/cockpit.html?token=autohauser2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/autohauser-vollversion/cockpit.html?token=autohauser2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/autohauser-vorher-nachher-report.pdf",
        "source_url": "https://www.autohauser.ch/",
        "branch_context": "3-Sparten-Carrosseriebetrieb seit 1948 (Unfallreparatur, Autobeschriftung, Classic Cars · CHE-103.749.299) in 4665 Oftringen AG",
        "partner": "David Hügli (Magnet XS)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 18.11.2026 · 19:34 Uhr · 0 P1/P2)",
    },
    {
        "slug": "je-mi",
        "active": True,
        "company": "Je&Mi thinking creation (Buchs AG)",
        "pricing_recommended_chf": "CHF 2'200.—",
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_rationale": "Persönlicher, verkaufsstarker 5-Seiten-Agenturauftritt im Evolution-Modus für Je&Mi thinking creation (helle Tinted-Neutral-Architektur in Lavendel/Amethyst #FBF9FE / #945CC3, 6 Kernleistungen inkl. Webdesign, TWINT-Webshops, Social Media mit ACP ab CHF 269.—/Mt. oder Betreuung, Google/Social Ads, KPI-Dashboards & ChatGPT Business Hub samt lokalem 7-Seiten-Workbook-PDF, 3 Fallbeispiele SunCraft/Logo Parts/WD Oensingen, 16 Kundenlogos, alle 9 echten 5.0-Sterne Google-Rezensionen, 6-köpfiges Team sowie 3-Schritte Projekt-Assistent + Microsoft Bookings) inkl. Studio Cockpit + Light.",
        "v2_url": "https://vorschau.fastsite.ch/je-mi-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/je-mi-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/je-mi-vollversion/cockpit?token=je-mi2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/je-mi-vollversion/cockpit.html?token=je-mi2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/je-mi-vorher-nachher-report.pdf",
        "source_url": "https://je-mi.com/",
        "branch_context": "Marketing-, Webdesign-, E-Commerce-, Social-Media- (ACP) & KI-Agentur (swissAI Member · c/o Logo Parts GmbH · CHE-101.171.946 · 6-köpfiges Team) in 5033 Buchs AG",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 21.12.2026 · 0 P1/P2)",
    },
    {
        "slug": "familiengeschichten",
        "active": True,
        "company": "Familiengeschichten (Tegerfelden) · Yvonne Theiler-Amsler",
        "pricing_recommended_chf": "CHF 2'200.—",
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_rationale": "Ruhiger, lesefreundlicher 5-Seiten-Autorinnen-Auftritt im Evolution-Modus für Yvonne Theiler-Amsler (helle Tinted-Neutral-Architektur in Himmelblau/Papier, vollständige Bücher-Seite für «Eintauchen in andere Lebenswelten» CHF 24.— inkl. Versand & Ausblick Band 2, Gedankenwelten mit Fachthemen aus 12 Jahren Familienbegleitung, 8 Lebensstationen, 15-Sekunden-Lesewegweiser sowie 3-Schritte-Buchbestellungs- & Nachrichten-Assistent) inkl. Studio Cockpit + Light.",
        "v2_url": "https://vorschau.fastsite.ch/familiengeschichten-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/familiengeschichten-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/familiengeschichten-vollversion/cockpit?token=familiengeschichten2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/familiengeschichten-vollversion/cockpit.html?token=familiengeschichten2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/familiengeschichten-vorher-nachher-report.pdf",
        "source_url": "https://familiengeschichten.ch/",
        "branch_context": "Buchautorin & Sozialpädagogin BSc ZHAW («Eintauchen in andere Lebenswelten», ISBN 978-3-696-39585-8, CHF 24.— inkl. Versand, Einblicke aus 12 Jahren Familienbegleitung in den Niederlanden & Ausblick Band 2) in 5306 Tegerfelden",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Live auf familiengeschichten.ch",
    },
    {
        "slug": "praxis",
        "active": True,
        "company": "Praxis für Psychologie und Autogenes Training · Lisa Schoch (4153 Reinach BL)",
        "pricing_recommended_chf": "CHF 1'500.—",
        "complexity_score": "3.6 / 10.0",
        "pricing_formula_chf": "CHF 1'650.—",
        "pricing_rationale": "Ruhiger, vertrauensvoller 5-Seiten-Praxisauftritt im Evolution-Modus für Lisa Schoch (helle Tinted-Neutral-Architektur in Violett/Leinen, Autogenes Training EMR-zertifiziert, Psychologische Beratung SgPH, Kinder & Jugendliche, 5 Sprachen DE/FR/IT/EN/ES, interaktiver 15-Sekunden-Wegweiser sowie diskrete 3-Schritte-Terminanfrage) inkl. Studio Cockpit + Light.",
        "v2_url": "https://vorschau.fastsite.ch/praxis-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/praxis-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/praxis-vollversion/cockpit?token=praxis2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/praxis-vollversion/cockpit.html?token=praxis2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/praxis-vorher-nachher-report.pdf",
        "source_url": "https://praxis-fuer-psychologie-und-autogenes-training.digitalone.site/",
        "branch_context": "Psychologische Beratung (Dipl. SgPH), Autogenes Training (EMR-zertifiziert, CHF 144.—/Std.) & Begleitung für Erwachsene, Kinder & Jugendliche in 5 Sprachen (DE/FR/IT/EN/ES) in 4153 Reinach BL",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 16.12.2026 · 0 P1/P2)",
    },
    {
        "slug": "seit",
        "active": True,
        "company": "Clean Equipe GmbH · Karolina Fabic (5727 Oberkulm AG)",
        "pricing_recommended_chf": "CHF 2'200.—",
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_rationale": "Vertrauensvoller 5-Seiten-Auftritt im Evolution-Modus für die Clean Equipe GmbH (dunkle Marken-Startbühne + helle Tinted-Neutral-Architektur in Blau/Grün, interaktiver Reinigungs-Intervall-Berater, Unterhalts-, Büro-, Fenster- & Baureinigung, echte Google-Bewertungen, Social- & Ratgeber-Einblicke sowie 3-Schritte Smart-Offerte) inkl. Studio Cockpit v4.0 + Light.",
        "v2_url": "https://vorschau.fastsite.ch/seit-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/seit-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/seit-vollversion/cockpit.html?token=seit2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/seit-vollversion/cockpit.html?token=seit2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/seit-vorher-nachher-report.pdf",
        "source_url": "https://clean-equipe.ch/",
        "branch_context": "Reinigungsunternehmen (CHE-115.334.918, seit 20+ Jahren): Unterhaltsreinigung, Büroreinigung, Fenster/Storen, Bügelservice & Baureinigung in 5727 Oberkulm & Kanton Aargau",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 18.11.2026 · 11:30 Uhr · 0 P1/P2)",
    },
    {
        "slug": "die-schule",
        "active": True,
        "company": "Good for Dogs · Hundeschule Martina Sidler (5406 Baden & 5413 Birmenstorf)",
        "pricing_recommended_chf": "CHF 2'200.—",
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_rationale": "Freundlicher, heller 5-Seiten-Auftritt im Evolution-Modus für die Hundeschule Good for Dogs (Startseite mit allen 6 Kursen, interaktivem 15-Sekunden-Kursfinder, Social- & Ratgeber-Sektionen, Angebotsseite, Einblicke Birmenstorf, Über Martina Sidler inkl. Certodog®/FBA sowie 3-Schritte Smart-Kursanmeldung) inkl. Studio Cockpit v4.0 + Light.",
        "v2_url": "https://vorschau.fastsite.ch/die-schule-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/die-schule-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/die-schule-vollversion/cockpit.html?token=die-schule2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/die-schule-vollversion/cockpit.html?token=die-schule2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/die-schule-vorher-nachher-report.pdf",
        "source_url": "https://goodfordogs.ch/index.html",
        "branch_context": "Gewaltfreie Hundeschule (Certodog® & Fairplay mit Hund): Einzeltraining, Welpen, Junghunde, Familienhunde & Schnüffelspass in Baden, Birmenstorf & Region Lenzburg",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 13.11.2026 · 09:25 Uhr · 0 P1/P2)",
    },
    {
        "slug": "get-more-sales",
        "active": True,
        "company": "get.more.sales · Carmen Caselli (Zofingen AG)",
        "pricing_recommended_chf": "CHF 1'900.—",
        "complexity_score": "4.4 / 10.0",
        "pricing_formula_chf": "CHF 1'950.—",
        "pricing_rationale": "Souveräner 5-Seiten-B2B-Auftritt für get.more.sales · Carmen Caselli (Startseite mit interaktivem B2B-Potenzial- & Sparring-Finder, 6 Leistungs-Modulen, Kundenstimmen & Praxis-Resultaten, Über Carmen Caselli inkl. 18 Jahren Finanzpraxis & LinkedIn-Brücke sowie 3-Schritte Smart-Anfrage) inkl. Studio Cockpit v4.0 + Light.",
        "v2_url": "https://vorschau.fastsite.ch/get-more-sales-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/get-more-sales-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/get-more-sales-vollversion/cockpit.html?token=getmoresales2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/get-more-sales-vollversion/cockpit.html?token=getmoresales2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/get-more-sales-vorher-nachher-report.pdf",
        "source_url": "https://get-more-sales.org/",
        "branch_context": "B2B-Verkaufsberatung, Marktforschung, Vertriebstraining & 1:1 Executive Sales-Sparring in Zofingen (AG) & DACH (CHE-471.125.841)",
        "partner": "David Hügli (Magnet XS)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 10.11.2026 · 21:25 Uhr · 0 P1/P2)",
    },
    {
        "slug": "mondocani",
        "active": True,
        "company": "MONDOCANI · Die mobile Hundeschule · Dorette Sieber (Solothurn & Derendingen)",
        "pricing_recommended_chf": "CHF 1'500.—",
        "complexity_score": "3.8 / 10.0",
        "pricing_formula_chf": "CHF 1'700.—",
        "pricing_rationale": "Herzlicher, naturverbundener 5-Seiten-Auftritt für die mobile Hundeschule MONDOCANI (Startseite mit interaktivem Begleitungs-Finder, Angebot & Preise, Kundenstimmen & Blog-Impulse, Über Dorette Sieber & Philosophie sowie 3-Schritte Smart-Anfrage) inkl. Studio Cockpit v4.0 + Light.",
        "v2_url": "https://vorschau.fastsite.ch/mondocani-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/mondocani-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/mondocani-vollversion/cockpit.html?token=mondocani2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/mondocani-vollversion/cockpit.html?token=mondocani2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/mondocani-vorher-nachher-report.pdf",
        "source_url": "https://mondocani.ch/",
        "branch_context": "Mobile Hundeschule, Freitags-Rudeltreffen (4552 Derendingen), Strassenhunde-Begleitung & Hundegestütztes Coaching in Solothurn, Bern & Basel",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (Fertig: 10.11.2026 · 10:15 Uhr · 0 P1/P2)",
    },
    {
        "slug": "holz-susi",
        "active": True,
        "company": "Holz-Susi GmbH · Susanne «Susi» Schmid (Frick AG)",
        "pricing_recommended_chf": "CHF 2'100.—",
        "complexity_score": "4.6 / 10.0",
        "pricing_formula_chf": "CHF 2'050.—",
        "pricing_rationale": "Authentischer 5-Seiten-Holzbau- & Zimmerei-Auftritt (Startbühne, Leistungen, Referenzen mit 8 Vorher/Nachher-Projekten, Über uns & Kontakt) inkl. interaktivem Holzbau- & Dach-Berater, 3-Schritte Smart-Anfrage sowie Studio Cockpit v4.0 + Light.",
        "v2_url": "https://vorschau.fastsite.ch/holz-susi-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/holz-susi-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/holz-susi-original/cockpit",
        "cockpit_light_url": "https://vorschau.fastsite.ch/holz-susi-original/cockpit?mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/holz-susi-vorher-nachher-report.pdf",
        "source_url": "https://holz-susi.ch/",
        "branch_context": "Holzbau & Zimmerei im Fricktal (Dachsanierung, Dachfenster, Innenausbau, Terrassen, Bauleitung & Rückbau) in Frick AG",
        "partner": "David Hügli (Magnet XS)",
        "status": "🟢 Live auf holz-susi.ch (1:1 Original)",
    },
    {
        "slug": "imp-marketing",
        "active": True,
        "company": "IMP GmbH · Matthias Iseli (Schreinerei-Marketing)",
        "pricing_recommended_chf": "CHF 2'400.—",
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_rationale": "Spezialisierter 5-Seiten-B2B-Auftritt für Schreinerei- & Holzbau-Marketing inkl. 16 Prozess-Visuals, interaktivem Schreinerei-Potenzial-Rechner, 6 Fach-FAQs und 3-Schritte Smart-Anfrage. Durch ein einziges gewonnenes Schreinerei-Mandat mehrfach refinanziert.",
        "v2_url": "https://vorschau.fastsite.ch/imp-marketing-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/imp-marketing-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/imp-marketing-vollversion/cockpit.html?token=impmarketing2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/imp-marketing-vollversion/cockpit.html?token=imp-marketing2026&mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/imp-marketing-vorher-nachher-report.pdf",
        "source_url": "https://imp-marketing.ch/",
        "branch_context": "Sichtbarkeits-Systeme & Anfrage-Vorqualifizierung für Schreinereien & Holzbau (1–15 Mitarbeitende) in Obersteckholz BE",
        "partner": "David Hügli (Magnet XS)",
        "status": "🟢 Bereit zum Zeigen (05.11.2026)",
    },
    {
        "slug": "joma",
        "active": True,
        "company": "JOMA Solar GmbH (Wettingen AG)",
        "pricing_recommended_chf": "CHF 2'200.—",
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_rationale": "Umfangreiche 1:1 Solar- & Speicher-Plattform (14 Seiten: Privatkunden, Batteriespeicher, Vorgehen, Serviceversprechen, Gewerbe, Gewerbe-Speicher, Grossanlagen, Contracting, 6 Referenzprojekte inkl. Video-Fallstudie & Google-Reviews, 5er-Team, Jobs-Bewerbungsformular & CH-revDSG-Datenschutz).",
        "v2_url": "https://vorschau.fastsite.ch/joma-original/",
        "vollversion_url": "https://vorschau.fastsite.ch/joma-original/",
        "full_share_url": "",
        "special_demos": (
            "Hero-Slider (?demo=slider):\n"
            "https://vorschau.fastsite.ch/joma-original/?demo=slider"
        ),
        "cockpit_url": "https://studio.fastsite.ch/joma-original/cockpit",
        "cockpit_light_url": "https://studio.fastsite.ch/joma-original/cockpit?mode=light",
        "audit_report_url": "https://vorschau.fastsite.ch/reports/joma-vorher-nachher-report.pdf",
        "source_url": "https://www.joma-solar.ch/",
        "branch_context": "Photovoltaik, Batteriespeicher, Solar Manager, ZEV & Contracting in Wettingen AG",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (05.11.2026)",
    },
    {
        "slug": "herzensarbeit",
        "active": True,
        "company": "Herzensarbeit · Anne-Katrin Koch (Härkingen SO)",
        "pricing_recommended_chf": "CHF 1'500.—",
        "complexity_score": "3.5 / 10.0",
        "pricing_formula_chf": "CHF 1'650.—",
        "pricing_rationale": "Kompakte 5-Seiten-Praxiswebseite (Coaching & Kinesiologie) mit ca. 15 Bildern und Workshop-Sektion. Durch einen einzigen ausgebuchten Workshop (8 Teilnehmende) bereits zu 100 % amortisiert.",
        "v2_url": "https://vorschau.fastsite.ch/herzensarbeit-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/herzensarbeit-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/herzensarbeit-vollversion/cockpit?token=herzensarbeit2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/herzensarbeit-vollversion/cockpit.html?token=herzensarbeit2026&mode=light",
        "source_url": "https://herzensarbeit.ch/",
        "branch_context": "Paartherapie, Trennungsberatung, Trauerbegleitung & Frauen-Workshops in Härkingen SO",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (05.11.2026)",
    },
    {
        "slug": "frees",
        "active": True,
        "company": "Free's Stefan Fritschi (Niederrohrdorf)",
        "pricing_recommended_chf": "CHF 1'500.—",
        "complexity_score": "3.2 / 10.0",
        "pricing_formula_chf": "CHF 1'550.—",
        "pricing_rationale": "Schlanke 5-Seiten-Gewerbeseite (Teamsport & Textildruck) mit 14 extern verlinkten Marken-Katalogen ohne komplexes Daten-Backend. Perfekter Einstiegs-Sweet-Spot für sofortige Zusage.",
        "v2_url": "https://vorschau.fastsite.ch/frees-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/frees-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/frees-vollversion/cockpit?token=frees2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/frees-vollversion/cockpit.html?token=frees2026&mode=light",
        "source_url": "https://www.frees.ch/",
        "branch_context": "Studio für Textildesign, Textildruck, Stickerei, Teamsport & Promowear in Niederrohrdorf AG",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (04.11.2026)",
    },
    {
        "slug": "innere-staerke",
        "active": True,
        "company": "Wüest + Paneduro · Innere Stärke (Sursee)",
        "pricing_recommended_chf": "CHF 2'200.—",
        "complexity_score": "4.2 / 10.0",
        "pricing_formula_chf": "CHF 1'900.—",
        "pricing_rationale": "5-Seiten-Auftritt für 2 Partnerinnen im B2B-Führungskräfte-Coaching inkl. Buch-Integration. Hoher Kundenwert pro B2B-Mandat rechtfertigt CHF 2'200.— mühelos.",
        "v2_url": "https://vorschau.fastsite.ch/innere-staerke-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/innere-staerke-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/innere-staerke-vollversion/cockpit?token=innerestaerke2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/innere-staerke-vollversion/cockpit.html?token=innere-staerke2026&mode=light",
        "source_url": "https://www.innere-staerke.business/",
        "branch_context": "Führungskräfte-Training, Resilienz & Persönlichkeitsentwicklung in Sursee LU",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (04.11.2026)",
    },
    {
        "slug": "fcschlieren",
        "active": True,
        "company": "FC Schlieren (33 Teams)",
        "pricing_recommended_chf": "CHF 4'500.—",
        "complexity_score": "9.4 / 10.0",
        "pricing_formula_chf": "CHF 4'300.—",
        "pricing_rationale": "Grossverein im Raum Zürich (über 20 Teams, hunderte Spieler-/Kaderdaten, Sponsoren-Architektur & Team-Onboarding-Engine). Gegenüber einer klassischen 12'000-Franken-Agenturofferte extrem attraktiv.",
        "v2_url": "https://vorschau.fastsite.ch/fcschlieren-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/fcschlieren-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/fcschlieren-vollversion/cockpit?token=fcschlieren2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/fcschlieren-vollversion/cockpit.html?token=fcschlieren2026&mode=light",
        "source_url": "https://www.fcschlieren.ch/",
        "branch_context": "Fussballclub Schlieren ZH (33 Teams, Sponsoren-Matrix & Team-Hub)",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (04.11.2026)",
    },
    {
        "slug": "scfulenbach",
        "active": True,
        "company": "SC Fulenbach (14 Teams)",
        "pricing_recommended_chf": "CHF 4'200.—",
        "complexity_score": "8.5 / 10.0",
        "pricing_formula_chf": "CHF 3'850.—",
        "pricing_rationale": "Traditionsverein mit breiter Aktiv-/Junioren-Struktur, Sponsoren-Matrix, Vereinschronik und dezentralem Team-Onboarding-Formular.",
        "v2_url": "https://vorschau.fastsite.ch/scfulenbach-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/scfulenbach-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/scfulenbach-vollversion/cockpit?token=scfulenbach2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/scfulenbach-vollversion/cockpit.html?token=scfulenbach2026&mode=light",
        "source_url": "https://www.scfulenbach.ch/",
        "branch_context": "Sportclub Fulenbach SO (14 Teams, Vereinsleben & Sponsoren)",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (04.11.2026)",
    },
    {
        "slug": "fcattiswil",
        "active": True,
        "company": "FC Attiswil (14 Teams)",
        "pricing_recommended_chf": "CHF 3'900.—",
        "complexity_score": "8.2 / 10.0",
        "pricing_formula_chf": "CHF 3'700.—",
        "pricing_rationale": "Fussballverein mit vielen Mannschaften, Junioren, Sponsoren-Präsenz & 5-Blöcke Team-Einreichungs-Engine. Ein einziger neuer Hauptsponsor refinanziert bereits die halbe Webseite.",
        "v2_url": "https://vorschau.fastsite.ch/fcattiswil-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/fcattiswil-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/fcattiswil-vollversion/cockpit?token=fcattiswil2026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/fcattiswil-vollversion/cockpit.html?token=fcattiswil2026&mode=light",
        "source_url": "https://www.fcattiswil.ch/",
        "branch_context": "Fussballclub Attiswil BE (14 Teams, Junioren & Sponsoren)",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (04.11.2026)",
    },
    {
        "slug": "her11",
        "active": True,
        "company": "HER11 (Jenny Ettle)",
        "pricing_recommended_chf": "CHF 2'800.—",
        "complexity_score": "5.8 / 10.0",
        "pricing_formula_chf": "CHF 2'600.—",
        "pricing_rationale": "Gehobene Marken- & Lookbook-Inszenierung mit hoher Bilddichte und laufendem Kollektions-Wechsel über das Studio Cockpit v4.0.",
        "v2_url": "https://vorschau.fastsite.ch/her11-v2/",
        "vollversion_url": "https://vorschau.fastsite.ch/her11-vollversion/",
        "cockpit_url": "https://vorschau.fastsite.ch/her11-vollversion/cockpit?token=her112026",
        "cockpit_light_url": "https://vorschau.fastsite.ch/her11-vollversion/cockpit.html?token=her112026&mode=light",
        "source_url": "https://www.her11.ch/",
        "branch_context": "HER11 Frauenfussball & Sport-Marketing (Jenny Ettle / JE-MI)",
        "partner": "Jenny Ettle (JE-MI)",
        "status": "🟢 Bereit zum Zeigen (30.10.2026)",
    },
]


def _enrich_pricing_dict(base: Dict[str, Any]) -> Dict[str, Any]:
    rec = base["pricing_recommended_chf"]
    score = base["complexity_score"]
    form = base["pricing_formula_chf"]
    m_info = compute_monthly_pricing(rec)
    out = dict(base)
    out.update(m_info)
    out["pricing_display"] = format_einmal_price_sheet_cell(rec, score, form)
    return out


def _find_primary_preview_dir(clean_slug: str) -> Optional[Path]:
    """Findet den aussagekraeftigsten lokalen Vorschau-Ordner fuer die Score-Messung."""
    base_dir = Path("/home/brainuser/workspaces/mxs-embed")
    c_slug = re.sub(r"-(?:vollversion|vv|v1|v2|original|modern)$", "", (clean_slug or "").strip().lower().replace("preview-", ""))
    if not c_slug:
        return None
    for cand in (
        f"preview-{c_slug}-modern",
        f"preview-{c_slug}",
        f"preview-{c_slug}-original",
        f"preview-{c_slug}-v2",
    ):
        d = base_dir / cand
        if d.is_dir():
            return d
    return None


def _parse_chf_amount(val: str) -> int:
    m = re.search(r"(\d[\d']*)", str(val or ""))
    return int(m.group(1).replace("'", "")) if m else 0


def calculate_site_complexity_score(
    slug: str,
    company_name: str = "",
    summary: str = "",
    site_dir: Optional[Path] = None,
) -> Optional[Dict[str, Any]]:
    """
    Deterministisches 2-Saeulen-Werk-Modell (v3.2) ohne Firmen-, Rechtstext- oder Saison-Stoerer-Bias:
    - Saeule 1: Qualitaets-Fundament (CHF 1'400.— inkl. Impressum/Datenschutz/Cockpit)
                + linear CHF 200.— je weitere echte Inhaltsseite (gedeckelt ab 13 Inhaltsseiten bei CHF 3'800.—)
    - Saeule 2: Echte Funktions- & Migrations-Module ohne Doppelzaehlung:
      Smart-Anfrage / Pro, Google-Bewertungen, Interaktive Module (ohne Saison-Stoerer),
      Karriere-Seite, PDF-/301-Migration (gedeckelt), Dezentrale Team-Engine, Extra-Domains.
    """
    c_slug = re.sub(r"-(?:vollversion|vv|v1|v2|original|modern)$", "", (slug or "").strip().lower().replace("preview-", ""))
    d = site_dir or _find_primary_preview_dir(c_slug)
    if not d or not d.is_dir():
        return None

    htmls = [
        f for f in sorted(d.rglob("*.html"))
        if f.name not in ("cockpit.html", "404.html", "onboarding.html") and "demos/" not in str(f)
    ]
    if not htmls:
        return None

    legal_html_names = {"impressum.html", "datenschutz.html", "agb.html", "rechtliches.html"}
    content_htmls = [f for f in htmls if f.name.lower() not in legal_html_names]

    try:
        from bs4 import BeautifulSoup
    except ImportError:
        BeautifulSoup = None  # type: ignore

    forms = 0
    details_cnt = 0
    has_wizard = False
    has_upload = False
    has_google = False
    interactive_types: set[str] = set()
    ext_pdfs: set[str] = set()
    used_imgs: set[str] = set()

    for f in htmls:
        raw = f.read_text(encoding="utf-8", errors="ignore")
        low_raw = raw.lower()
        ext_pdfs.update(re.findall(r'https?://[^"\'\s>]+\.pdf', raw, re.I))
        if any(k in low_raw for k in ("wizard-step", "wpgostep", "data-step=")):
            has_wizard = True
        if 'type="file"' in low_raw or "type='file'" in low_raw:
            has_upload = True
        if any(k in low_raw for k in ("google-reviews", "google_reviews", "reviews.json", "google-bewertungen", "g-review")):
            has_google = True
        if "data-ref-filter" in low_raw or "filter-btn" in low_raw:
            interactive_types.add("filter")
        if "pano-btn" in low_raw:
            interactive_types.add("panorama")
        if 'type="range"' in low_raw or "type='range'" in low_raw:
            interactive_types.add("rechner")

        if BeautifulSoup is not None:
            soup = BeautifulSoup(raw, "html.parser")
            forms += len(soup.find_all("form"))
            details_cnt += len(soup.find_all("details"))
            for img in soup.find_all("img"):
                src = (img.get("src") or "").split("?")[0].strip()
                if src and not src.startswith("data:") and "/og/" not in src:
                    used_imgs.add(src)
        else:
            forms += len(re.findall(r"<form\b", low_raw))
            details_cnt += len(re.findall(r"<details\b", low_raw))
            for src in re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', raw, re.I):
                s_clean = src.split("?")[0].strip()
                if s_clean and not s_clean.startswith("data:") and "/og/" not in s_clean:
                    used_imgs.add(s_clean)

    local_pdfs = list(d.rglob("*.pdf"))
    total_pdfs = len(local_pdfs) + len(ext_pdfs)
    has_team_update = (d / "team-update.html").is_file()
    has_career = any(any(k in f.name.lower() for k in ("karriere", "stellen", "jobs", "offene")) for f in htmls)

    ctx = f"{c_slug} {company_name} {summary}".lower()
    extra_domains = 2 if ("3 domains" in ctx or "multi-domain" in ctx) else 0

    n_pg = max(1, len(content_htmls))
    base_chf = min(3800, 1400 + max(0, n_pg - 1) * 200)
    base_score = round(min(6.8, 2.0 + max(0, n_pg - 1) * 0.4), 1)
    if n_pg == 1:
        tier_label = "One-Pager (Eine Inhaltsseite)"
    elif n_pg >= 13:
        tier_label = f"{n_pg} Inhaltsseiten (gedeckelt)"
    else:
        tier_label = f"{n_pg} Inhaltsseiten"

    mod_chf = 0
    mod_score = 0.0
    modules: List[str] = []

    if has_wizard and (has_upload or extra_domains > 0):
        mod_chf += 650
        mod_score += 1.2
        modules.append("Smart-Anfrage Pro (+650)")
    elif has_wizard:
        mod_chf += 350
        mod_score += 0.6
        modules.append("Smart-Anfrage (+350)")

    if has_google:
        mod_chf += 250
        mod_score += 0.4
        modules.append("Google-Bewertungen (+250)")

    if len(interactive_types) >= 2:
        mod_chf += 450
        mod_score += 0.8
        inter_names = "/".join(sorted(interactive_types))
        modules.append(f"Interaktiv: {inter_names} (+450)")
    elif len(interactive_types) == 1:
        inter_key = next(iter(interactive_types))
        label_map = {
            "filter": "Referenz-Filter (+250)",
            "panorama": "Panorama (+250)",
            "rechner": "Rechner (+250)",
        }
        mod_chf += 250
        mod_score += 0.4
        modules.append(label_map.get(inter_key, f"Interaktiv: {inter_key} (+250)"))

    if has_career:
        mod_chf += 300
        mod_score += 0.5
        modules.append("Karriere (+300)")

    if total_pdfs >= 26:
        mod_chf += 650
        mod_score += 1.2
        modules.append(f"{total_pdfs} PDFs + 301 (+650)")
    elif total_pdfs >= 6:
        mod_chf += 300
        mod_score += 0.4
        modules.append(f"{total_pdfs} PDFs (+300)")

    if has_team_update:
        mod_chf += 1400
        mod_score += 2.4
        modules.append("Team-Engine (+1'400)")

    if extra_domains > 0:
        dom_chf = 700 * extra_domains
        mod_chf += dom_chf
        mod_score += 1.2 * extra_domains
        modules.append(f"+{extra_domains} Domains (+{dom_chf:,})".replace(",", "'"))

    tot_chf = base_chf + mod_chf
    score = round(min(10.0, max(1.5, base_score + mod_score)), 1)
    tot_chf_str = format_chf(tot_chf)
    mod_summary = (" + " + ", ".join(modules)) if modules else ""
    rationale = (
        f"Werk-Modell v3.2 (Score {score:.1f}/10.0): {tier_label} ({format_chf(base_chf)})"
        f"{mod_summary}. FastSite-Bau 50/50; Konzept/Texte separat (100 % Ersteller)."
    )
    out = _enrich_pricing_dict({
        "complexity_score": f"{score:.1f} / 10.0",
        "pricing_formula_chf": tot_chf_str,
        "pricing_recommended_chf": tot_chf_str,
        "pricing_rationale": rationale,
    })
    out["base_chf"] = base_chf
    out["mod_chf"] = mod_chf
    out["modules"] = modules
    out["tier_label"] = tier_label
    out["pages"] = n_pg
    out["pdfs"] = total_pdfs
    out["score_num"] = score
    out["formula_num"] = tot_chf
    out["recommended_num"] = tot_chf
    out["metrics"] = {
        "folder": d.name,
        "pages": n_pg,
        "content_pages": n_pg,
        "total_html_files": len(htmls),
        "used_images": len(used_imgs),
        "pdfs": total_pdfs,
        "forms": forms,
        "faqs": details_cnt,
        "has_team_update": has_team_update,
        "has_career": has_career,
        "has_google": has_google,
        "has_wizard": has_wizard,
        "has_upload": has_upload,
        "interactive_types": sorted(interactive_types),
        "extra_domains": extra_domains,
        "base_chf": base_chf,
        "mod_chf": mod_chf,
        "base_score": base_score,
        "mod_score": round(mod_score, 2),
    }
    return out


def format_v3_comparison_sheet_cell(
    calc: Optional[Dict[str, Any]],
    old_recommended_chf: str,
) -> str:
    if not calc:
        return "v3.2 nicht messbar (Ordner fehlt)\nHinweis: Konzept/Texte separat (100 % Ersteller)"
    old_num = _parse_chf_amount(old_recommended_chf)
    new_num = int(calc["recommended_num"])
    delta = new_num - old_num
    if delta > 0:
        delta_str = f"+ {format_chf(delta)}"
    elif delta < 0:
        delta_str = f"- {format_chf(abs(delta))}"
    else:
        delta_str = "± CHF 0.—"
    m_info = compute_monthly_pricing(new_num)
    mods = calc.get("modules") or []
    mod_part = " + " + ", ".join(mods) if mods else " (Basis ohne Zusatzmodule)"
    page_lbl = "Eine Inhaltsseite" if int(calc["pages"]) == 1 else f"{calc['pages']} Inhaltsseiten"
    return (
        f"{format_chf(new_num)} ({delta_str}) · Score: {calc['complexity_score']}\n"
        f"1. Jahr: CHF {m_info['monthly_year1_chf']}.— / Mt. · ab 2. Jahr: CHF 35.— / Mt.\n"
        f"Basis: {page_lbl} ({format_chf(calc['base_chf'])}){mod_part}\n"
        f"Konzept/Texte separat (100 % Ersteller) · Bau 50/50"
    )


def build_score_comparison_report() -> Dict[str, Any]:
    """Erstellt einen reinen Read-Only-Vorher/Nachher-Vergleich ueber alle SEED_PROJECTS."""
    rows: List[Dict[str, Any]] = []
    for item in SEED_PROJECTS:
        ctx = f"{item.get('company', '')} {item.get('branch_context', '')} {item.get('pricing_rationale', '')}"
        calc = calculate_site_complexity_score(item["slug"], item.get("company", ""), ctx)
        old_rec_str = item.get("pricing_recommended_chf", "")
        old_rec = _parse_chf_amount(old_rec_str)
        old_form = _parse_chf_amount(item.get("pricing_formula_chf", ""))
        new_rec = calc["recommended_num"] if calc else old_rec
        rows.append({
            "slug": item["slug"],
            "company": item.get("company", ""),
            "partner": item.get("partner", ""),
            "old_score": item.get("complexity_score", ""),
            "old_formula_chf": item.get("pricing_formula_chf", ""),
            "old_recommended_chf": old_rec_str,
            "new_score": calc["complexity_score"] if calc else item.get("complexity_score", ""),
            "new_formula_chf": calc["pricing_formula_chf"] if calc else item.get("pricing_formula_chf", ""),
            "new_recommended_chf": calc["pricing_recommended_chf"] if calc else old_rec_str,
            "delta_chf": new_rec - old_rec,
            "old_formula_num": old_form,
            "base_chf": calc["base_chf"] if calc else 0,
            "pages": calc["pages"] if calc else 0,
            "modules": calc["modules"] if calc else [],
            "v3_cell_preview": format_v3_comparison_sheet_cell(calc, old_rec_str),
            "metrics": calc["metrics"] if calc else {},
        })
    return {"ok": True, "count": len(rows), "projects": rows}


def estimate_project_pricing(slug: str, company_name: str = "", summary: str = "") -> Dict[str, Any]:
    """Berechnet 2-stufige Preisempfehlung + 2-Wege-Offerten-Modell (Einmalig vs. 1. Jahr / ab 2. Jahr Monats-Offerte)."""
    clean_slug = re.sub(r"-(?:vollversion|vv|v1|v2|original|modern)$", "", (slug or "").strip().lower().replace("preview-", ""))
    for item in SEED_PROJECTS:
        if item["slug"] == clean_slug:
            return _enrich_pricing_dict({
                "complexity_score": item["complexity_score"],
                "pricing_formula_chf": item["pricing_formula_chf"],
                "pricing_recommended_chf": item["pricing_recommended_chf"],
                "pricing_rationale": item["pricing_rationale"],
            })

    measured = calculate_site_complexity_score(clean_slug, company_name, summary)
    if measured is not None:
        return measured

    text_blob = f"{clean_slug} {company_name} {summary}".lower()
    if any(k in text_blob for k in ("fc ", "sc ", "fussball", "verein", "club", "teams", "junioren")):
        return _enrich_pricing_dict({
            "complexity_score": "8.4 / 10.0",
            "pricing_formula_chf": "CHF 3'800.—",
            "pricing_recommended_chf": "CHF 3'900.—",
            "pricing_rationale": "Vereins-Plattform mit Mannschafts-Struktur, Sponsoren-Bühne und dezentralem Team-Onboarding-Formular. Ein neuer Hauptsponsor refinanziert bereits rund 50 %.",
        })
    if any(k in text_blob for k in ("sparten", "bau", "gruppe", "holding", "industrie", "architektur", "immobilien", "rechner")):
        return _enrich_pricing_dict({
            "complexity_score": "7.4 / 10.0",
            "pricing_formula_chf": "CHF 3'300.—",
            "pricing_recommended_chf": "CHF 3'500.—",
            "pricing_rationale": "Mehrsparten- oder Industrie-Webauftritt mit hoher Leistungs- und Projektdichte, interaktiven Anfrage-Modulen und Studio Cockpit v4.0.",
        })
    if any(k in text_blob for k in ("praxis", "therapie", "coaching", "beratung", "studio", "kmu", "textil", "coiffeur", "gewerbe")):
        return _enrich_pricing_dict({
            "complexity_score": "3.6 / 10.0",
            "pricing_formula_chf": "CHF 1'650.—",
            "pricing_recommended_chf": "CHF 1'500.—",
            "pricing_rationale": "Kompakte 5-Seiten-KMU-/Praxis-Webseite inkl. Smart-Anfrage und Studio Cockpit v4.0. Schneller Entscheidungsweg und rasche Amortisation durch 1–2 Neukunden.",
        })
    return _enrich_pricing_dict({
        "complexity_score": "4.8 / 10.0",
        "pricing_formula_chf": "CHF 2'150.—",
        "pricing_recommended_chf": "CHF 2'200.—",
        "pricing_rationale": "Mehrseitiger Schweizer KMU-Auftritt (5 Seiten) inkl. Smart-Anfrage-Assistent, Zeige- & Vollversion sowie Studio Cockpit v4.0 auf Swiss Edge.",
    })


def get_sheet_config() -> Dict[str, str]:
    for p in PARTNER_CONFIG_PATHS:
        if p.exists():
            try:
                cfg = json.loads(p.read_text(encoding="utf-8"))
                sid = str(cfg.get("google_sheet_id") or JENNY_SPREADSHEET_ID).strip()
                surl = str(cfg.get("google_sheet_url") or f"https://docs.google.com/spreadsheets/d/{sid}/edit").strip()
                did = str(cfg.get("david_google_sheet_id") or DAVID_SPREADSHEET_ID).strip()
                durl = str(cfg.get("david_google_sheet_url") or f"https://docs.google.com/spreadsheets/d/{did}/edit").strip()
                return {
                    "spreadsheet_id": sid,
                    "spreadsheet_url": surl,
                    "david_spreadsheet_id": did,
                    "david_spreadsheet_url": durl,
                }
            except Exception:
                pass
    return {
        "spreadsheet_id": JENNY_SPREADSHEET_ID,
        "spreadsheet_url": JENNY_SPREADSHEET_URL,
        "david_spreadsheet_id": DAVID_SPREADSHEET_ID,
        "david_spreadsheet_url": DAVID_SPREADSHEET_URL,
    }


def _get_auth_headers() -> Dict[str, str]:
    for sa_path in SA_PATHS:
        if os.path.exists(sa_path):
            creds = service_account.Credentials.from_service_account_file(
                sa_path,
                scopes=["https://www.googleapis.com/auth/spreadsheets"],
            )
            creds.refresh(Request())
            return {
                "Authorization": f"Bearer {creds.token}",
                "Content-Type": "application/json",
            }
    raise RuntimeError("Keine Google Service-Account-Credentials (adc.json) gefunden.")


def _request_with_retry(method: str, url: str, **kwargs) -> requests.Response:
    """Adaptive Retry-Schleife gemaess #BE-07."""
    last_exc = None
    for attempt in range(3):
        try:
            headers = _get_auth_headers()
            r = requests.request(method, url, headers=headers, timeout=25, **kwargs)
            if r.status_code < 500 and r.status_code != 429:
                return r
            last_exc = RuntimeError(f"HTTP {r.status_code}: {r.text[:300]}")
        except Exception as exc:
            last_exc = exc
        time.sleep(1.2 * (attempt + 1))
    if last_exc:
        raise last_exc
    raise RuntimeError("Request fehlgeschlagen.")



def _quote_a1_tab(tab_title: str) -> str:
    return "'" + str(tab_title).replace("'", "''") + "'"


@contextlib.contextmanager
def _upsert_lock_ctx() -> Iterator[None]:
    with _UPSERT_THREAD_LOCK:
        UPSERT_LOCK_PATH.parent.mkdir(parents=True, exist_ok=True)
        with open(UPSERT_LOCK_PATH, "a+", encoding="utf-8") as lk:
            fcntl.flock(lk.fileno(), fcntl.LOCK_EX)
            try:
                yield
            finally:
                fcntl.flock(lk.fileno(), fcntl.LOCK_UN)


def _get_spreadsheet_tabs(spreadsheet_id: str) -> Dict[str, Any]:
    url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}"
    r = _request_with_retry(
        "GET",
        url,
        params={"fields": "properties.title,sheets.properties(sheetId,title,index,gridProperties)"},
    )
    r.raise_for_status()
    data = r.json()
    if not (data.get("sheets") or []):
        raise RuntimeError("Keine Tabellenblaetter im Spreadsheet gefunden.")
    return data


def _resolve_offers_tab_meta(spreadsheet_id: str) -> Dict[str, Any]:
    """Loest strikt fail-closed den Offerten-Tab auf (niemals blindes sheets[0]-Fallback!)."""
    data = _get_spreadsheet_tabs(spreadsheet_id)
    sheets = [sh["properties"] for sh in data.get("sheets", []) if sh.get("properties")]
    for title in (OFFERS_TAB_TITLE, LEGACY_TAB_TITLE):
        for p in sheets:
            if p.get("title") == title:
                return p
    for p in sheets:
        if p.get("sheetId") == 0 and p.get("sheetId") not in PROTECTED_TAB_IDS:
            return p
    raise RuntimeError(
        f"Weder {OFFERS_TAB_TITLE!r}, {LEGACY_TAB_TITLE!r} noch sheetId=0 in Spreadsheet {spreadsheet_id} gefunden."
    )


def _get_first_sheet_meta(spreadsheet_id: str) -> Dict[str, Any]:
    """Rueckwaertskompatibler Alias auf fail-closed _resolve_offers_tab_meta."""
    return _resolve_offers_tab_meta(spreadsheet_id)


def _ensure_links_tab_meta(spreadsheet_id: str) -> Dict[str, Any]:
    data = _get_spreadsheet_tabs(spreadsheet_id)
    for sh in data.get("sheets", []):
        p = sh.get("properties") or {}
        if p.get("title") == LINKS_TAB_TITLE:
            return p
    res = _single_shot_request(
        "POST",
        f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}:batchUpdate",
        json={
            "requests": [
                {
                    "addSheet": {
                        "properties": {
                            "title": LINKS_TAB_TITLE,
                            "tabColor": {"red": 0.310, "green": 0.275, "blue": 0.898},
                            "gridProperties": {"rowCount": 250, "columnCount": len(LINKS_HEADERS), "frozenRowCount": 1},
                        }
                    }
                }
            ]
        },
    )
    return res.json()["replies"][0]["addSheet"]["properties"]


def _assert_sheet_write_allowed(slug: str, partner_label: str, owner_filter: Optional[str]) -> None:
    clean = re.sub(r"-(?:vollversion|vv|v1|v2|original|modern)$", "", (slug or "").strip().lower().replace("preview-", ""))
    if clean in EXCLUDED_INTERNAL_SLUGS:
        raise RuntimeError(f"Interner Slug {slug!r} darf nicht in Kunden-Sheets geschrieben werden.")
    if owner_filter == "jenny":
        if PARTNER_SHEET_OWNER not in (partner_label or "").lower() or clean in EXCLUDED_PARTNER_SLUGS:
            raise RuntimeError(
                f"Tenancy-Verletzung blockiert: Slug={slug!r}, Partner={partner_label!r} gehoert nicht in Jennys Sheet."
            )


def _extract_labeled_urls(raw_formula: str, raw_formatted: str = "") -> List[Tuple[str, str]]:
    raw_f = (raw_formula or "").strip()
    raw_v = (raw_formatted or "").strip()
    if not raw_f and not raw_v:
        return []
    m_hl = re.match(r'^=HYPERLINK\(\s*"([^"]+)"\s*[,;]\s*"([^"]*)"\s*\)$', raw_f, re.I)
    if m_hl:
        return [(m_hl.group(2).strip(), m_hl.group(1).strip().replace("\n", "").replace("\r", ""))]
    m_hl2 = re.match(r'^=HYPERLINK\(\s*"([^"]+)"', raw_f, re.I)
    if m_hl2:
        return [(raw_v, m_hl2.group(1).strip().replace("\n", "").replace("\r", ""))]

    text = raw_v or raw_f
    lines = [ln.strip() for ln in text.splitlines() if ln.strip()]
    pairs: List[Tuple[str, str]] = []
    pending_label = ""
    for ln in lines:
        urls_in_line = re.findall(r"https?://[^\s]+", ln)
        if urls_in_line:
            for u in urls_in_line:
                u_clean = u.rstrip(").,;").replace("\n", "").replace("\r", "")
                prefix = ln.split(u, 1)[0].strip(" :-\u2013")
                lbl = prefix or pending_label
                pairs.append((lbl, u_clean))
            pending_label = ""
        else:
            pending_label = ln.rstrip(":").strip()
    return pairs


def _infer_variant_label(label: str, default_val: str) -> str:
    low = (label or "").lower()
    if "modern" in low:
        return "Übernahme Modern"
    if "original" in low and "slider" in low:
        return "Übernahme 1:1 (Original · Hero-Slider)"
    if "original" in low:
        return "Übernahme 1:1 (Original)"
    if "slider" in low:
        return "Hero-Slider"
    return default_val


def _norm_url_key(url: str) -> str:
    return (url or "").strip().rstrip("/")


def _build_link_rows_for_project(
    company: str,
    partner: str,
    v2_url: str = "",
    full_share_url: str = "",
    special_demos: str = "",
    original_1to1_url: str = "",
    modern_1to1_url: str = "",
    vollversion_url: str = "",
    cockpit_light_url: str = "",
    cockpit_url: str = "",
    audit_report_url: str = "",
    source_url: str = "",
    extra_urls: Optional[List[Tuple[str, str]]] = None,
) -> List[List[str]]:
    seen_content_urls = set()
    seen_all_urls = set()
    rows: List[List[str]] = []

    def add_row(b: str, c: str, d: str, url: str, param: str, h: str) -> None:
        u = (url or "").strip().replace("\n", "").replace("\r", "")
        if not u.startswith("http"):
            return
        ukey = _norm_url_key(u)
        if ukey in seen_all_urls:
            return
        seen_all_urls.add(ukey)
        rows.append([company, b, c, d, u, param, partner, h])

    # 1. Zeigeversionen (-v2 / Hash)
    for lbl, url in _extract_labeled_urls(v2_url):
        seen_content_urls.add(_norm_url_key(url))
        is_hash = bool(re.search(r"-v2-[0-9a-f]{16}(?:/|$)", url))
        b = "🟢 Kunden-Vorschau (Hash)" if is_hash else "🟢 Kunden-Vorschau (-v2)"
        c = _infer_variant_label(lbl, "Komplettes Redesign")
        h = "Für Erstkontakt / Akquise (2 Seiten, unerratbarer Hash)" if is_hash else "Für Erstkontakt / Akquise (2 Seiten)"
        add_row(b, c, "Zeigeversion (2 Seiten)", url, "", h)

    # 2. Kunden-Freigabe Vollversion (Hash)
    for lbl, url in _extract_labeled_urls(full_share_url):
        seen_content_urls.add(_norm_url_key(url))
        c = _infer_variant_label(lbl, "Vollversion")
        add_row(
            "🟠 Kunden-Freigabe Vollversion (Hash)",
            c,
            "Vollversion (komplett)",
            url,
            "",
            "Widerrufbarer Hash-Link für warme Leads (ohne Passwort)",
        )

    # 3. Spezial-Demos (?demo=...)
    for lbl, url in _extract_labeled_urls(special_demos):
        seen_content_urls.add(_norm_url_key(url))
        q = urllib.parse.urlparse(url).query
        if "demo=slider" in q or "slider" in url.lower():
            param_txt = f"?{q} (auch ?slider)" if q else "?slider"
        else:
            param_txt = f"?{q}" if q else ""
        c = _infer_variant_label(lbl, "Spezial-Demo")
        if "joma-original" in url and "slider" in url.lower():
            c = "Übernahme 1:1 (Original · Hero-Slider)"
        add_row(
            "🟣 Spezial-Demo",
            c,
            "Spezial-Demo",
            url,
            param_txt,
            "Spezial-Ausführung per URL-Parameter (Kurzform ?slider aktiv)",
        )

    # 4. Interne Vollversionen (Prioritaet 1:1 Original -> 1:1 Modern-Tweak -> Redesign)
    for raw_val, default_var in [
        (original_1to1_url, "Übernahme 1:1 (Original)"),
        (modern_1to1_url, "Übernahme Modern"),
        (vollversion_url, "Komplettes Redesign"),
    ]:
        for _, url in _extract_labeled_urls(raw_val):
            ukey = _norm_url_key(url)
            if ukey in seen_content_urls:
                continue
            seen_content_urls.add(ukey)
            if re.search(r"/(?:ewagsuhr|hochuli)-(original|modern)/?$", url):
                b = "🔒 Intern (Zero-Trust Login)"
                h = "Nur intern mit FastSite-Login (ohne Hash gesperrt)"
            else:
                b = "🔵 Intern (Vollversion)"
                h = "Komplette Website für interne Kontrolle / Gespräch"
            add_row(b, default_var, "Vollversion (komplett)", url, "", h)

    # 5. Cockpit Light (Kunde)
    for _, url in _extract_labeled_urls(cockpit_light_url):
        add_row(
            "⚙️ Cockpit Light (Kunde)",
            "Nur Texte",
            "Werkzeug",
            url,
            "",
            "Eingeschränktes Kunden-Cockpit (nur Text-Edits)",
        )

    # 6. Studio Cockpit (Full)
    for _, url in _extract_labeled_urls(cockpit_url):
        add_row(
            "⚙️ Studio Cockpit (Full)",
            "Vollzugriff",
            "Werkzeug",
            url,
            "",
            "Volles FastSite Studio Cockpit (Partner / Admin)",
        )

    # 7. Report (PDF)
    for _, url in _extract_labeled_urls(audit_report_url):
        add_row(
            "📄 Report (PDF)",
            "Vorher/Nachher",
            "Dokument",
            url,
            "",
            "Verkaufs-Report als PDF",
        )

    # 8. Ursprungs-Website
    for _, url in _extract_labeled_urls(source_url):
        add_row(
            "🌐 Ursprungs-Website",
            "Ist-Zustand",
            "Referenz",
            url,
            "",
            "Aktuelle Kunden-Website vor Redesign",
        )

    # 9. Konservierend uebernommene Live-Extra-URLs (falls bei --init zusaetzlich vorhanden)
    for lbl, url in (extra_urls or []):
        ukey = _norm_url_key(url)
        if ukey in seen_all_urls:
            continue
        low_u = url.lower()
        if "cockpit" in low_u and "mode=light" in low_u:
            add_row("⚙️ Cockpit Light (Kunde)", "Nur Texte", "Werkzeug", url, "", "Aus Live-Bestand übernommen")
        elif "cockpit" in low_u:
            add_row("⚙️ Studio Cockpit (Full)", "Vollzugriff", "Werkzeug", url, "", "Aus Live-Bestand übernommen")
        elif "?demo=" in low_u or "?slider" in low_u:
            add_row("🟣 Spezial-Demo", lbl or "Spezial-Demo", "Spezial-Demo", url, f"?{urllib.parse.urlparse(url).query}", "Aus Live-Bestand übernommen")
        elif re.search(r"-v2-[0-9a-f]{16}(?:/|$)", low_u):
            add_row("🟢 Kunden-Vorschau (Hash)", _infer_variant_label(lbl, "Komplettes Redesign"), "Zeigeversion (2 Seiten)", url, "", "Aus Live-Bestand übernommen")
        elif re.search(r"-f-[0-9a-f]{16}(?:/|$)", low_u):
            add_row("🟠 Kunden-Freigabe Vollversion (Hash)", _infer_variant_label(lbl, "Vollversion"), "Vollversion (komplett)", url, "", "Aus Live-Bestand übernommen")
        else:
            add_row("🔵 Intern (Live-Bestand)", lbl or "Weiterer Link", "Live-Bestand", url, "", "Aus Live-Bestand übernommen")

    return rows


def _compute_firm_start_indices(rows_with_header: List[List[str]]) -> List[int]:
    starts: List[int] = []
    prev_company: Optional[str] = None
    for idx in range(1, len(rows_with_header)):
        comp = str(rows_with_header[idx][0] if rows_with_header[idx] else "").strip()
        if comp and comp != prev_company:
            starts.append(idx)
            prev_company = comp
    return starts


def _merge_company_link_rows(
    existing_rows_with_header: List[List[str]],
    company_name: str,
    new_company_rows: List[List[str]],
    clean_slug: str = "",
) -> Tuple[List[List[str]], List[int]]:
    """
    Ersetzt passende/uebergebene Links einer Firma in LINKS_TAB_TITLE, bewahrt aber
    alle anderen Firmen und alle bestehenden Spezial-/Hash-/Cockpit-Links derselben Firma.
    """
    existing_body = [list(r) + [""] * max(0, len(LINKS_HEADERS) - len(r)) for r in existing_rows_with_header[1:] if any(str(c).strip() for c in r)]
    comp_low = (company_name or "").strip().lower()
    slug_tok = f"/{clean_slug.lower()}" if clean_slug else ""

    def matches_company(r: List[str]) -> bool:
        rc = str(r[0]).strip().lower()
        rlink = str(r[4]).strip().lower()
        if comp_low and (comp_low == rc or comp_low in rc or rc in comp_low):
            return True
        if slug_tok and (slug_tok in rlink or f"/{clean_slug.lower()}-" in rlink):
            return True
        return False

    new_urls = {_norm_url_key(r[4]): r for r in new_company_rows if len(r) > 4}
    new_types = {(r[1], r[2]) for r in new_company_rows if len(r) > 2}

    before_rows: List[List[str]] = []
    merged_company_rows: List[List[str]] = list(new_company_rows)
    after_rows: List[List[str]] = []
    seen_company = False
    canonical_comp = company_name

    for r in existing_body:
        if matches_company(r):
            seen_company = True
            canonical_comp = str(r[0]).strip() or canonical_comp
            ukey = _norm_url_key(r[4])
            # Behalte bestehende Hash-/Spezial-/weitere Links der Firma, sofern nicht ueberschrieben
            if ukey not in new_urls and (r[1], r[2]) not in new_types:
                preserved = list(r[:len(LINKS_HEADERS)])
                preserved[0] = canonical_comp
                merged_company_rows.append(preserved)
        else:
            if not seen_company:
                before_rows.append(r[:len(LINKS_HEADERS)])
            else:
                after_rows.append(r[:len(LINKS_HEADERS)])

    for r in merged_company_rows:
        r[0] = canonical_comp

    final_rows = [list(LINKS_HEADERS)] + before_rows + merged_company_rows + after_rows
    return final_rows, _compute_firm_start_indices(final_rows)


def apply_sheet_formatting(
    spreadsheet_id: str,
    sheet_id: int,
    current_title: str,
    total_rows: int = 100,
    spreadsheet_doc_title: Optional[str] = None,
    target_index: Optional[int] = None,
    is_master: bool = False,
) -> None:
    """Formatiert den 10-Spalten-Offerten-Tab (A..J inkl. Spalte D v3.2) fuer Jenny & David."""
    requests_list: List[Dict[str, Any]] = []
    headers = _get_offers_headers(is_master)
    num_cols = len(headers)  # Einheitlich 10 Spalten (A..J) fuer beide Sheets

    if spreadsheet_doc_title:
        requests_list.append({
            "updateSpreadsheetProperties": {
                "properties": {"title": spreadsheet_doc_title},
                "fields": "title",
            }
        })

    upd_props: Dict[str, Any] = {"sheetId": sheet_id, "gridProperties": {"frozenRowCount": 1}}
    upd_field_parts = ["gridProperties.frozenRowCount"]
    if current_title != OFFERS_TAB_TITLE:
        upd_props["title"] = OFFERS_TAB_TITLE
        upd_field_parts.append("title")
    if target_index is not None:
        upd_props["index"] = target_index
        upd_field_parts.append("index")
    requests_list.append({
        "updateSheetProperties": {
            "properties": upd_props,
            "fields": ",".join(upd_field_parts),
        }
    })

    # Header-Zeile (#0F172A, weiss fett, 38px)
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": 1, "startColumnIndex": 0, "endColumnIndex": num_cols},
            "cell": {
                "userEnteredFormat": {
                    "backgroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165},
                    "textFormat": {"bold": True, "underline": False, "fontSize": 10, "foregroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0}},
                    "horizontalAlignment": "LEFT",
                    "verticalAlignment": "MIDDLE",
                    "wrapStrategy": "WRAP",
                }
            },
            "fields": "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,wrapStrategy)",
        }
    })
    requests_list.append({
        "updateDimensionProperties": {
            "range": {"sheetId": sheet_id, "dimension": "ROWS", "startIndex": 0, "endIndex": 1},
            "properties": {"pixelSize": 38},
            "fields": "pixelSize",
        }
    })

    # Datenzeilen
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 100), "startColumnIndex": 0, "endColumnIndex": num_cols},
            "cell": {
                "userEnteredFormat": {
                    "backgroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0},
                    "verticalAlignment": "MIDDLE",
                    "wrapStrategy": "WRAP",
                    "textFormat": {"fontSize": 10, "bold": False, "underline": False, "foregroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165}},
                }
            },
            "fields": "userEnteredFormat(backgroundColor,verticalAlignment,wrapStrategy,textFormat(fontSize,bold,underline,foregroundColor))",
        }
    })

    # Visuelle Hervorhebung Spalte D (Werk-Modell v3.2) in beiden Sheets
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": 1, "startColumnIndex": 3, "endColumnIndex": 4},
            "cell": {
                "userEnteredFormat": {
                    "backgroundColor": {"red": 0.059, "green": 0.463, "blue": 0.431},
                    "textFormat": {"bold": True, "underline": False, "fontSize": 10, "foregroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0}},
                }
            },
            "fields": "userEnteredFormat(backgroundColor,textFormat)",
        }
    })
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 100), "startColumnIndex": 3, "endColumnIndex": 4},
            "cell": {
                "userEnteredFormat": {
                    "backgroundColor": {"red": 0.941, "green": 0.992, "blue": 0.957},
                    "textFormat": {"bold": True, "underline": False, "fontSize": 10, "foregroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165}},
                }
            },
            "fields": "userEnteredFormat(backgroundColor,textFormat)",
        }
    })

    # Voller Reset rechts (ab num_cols bis Z200)
    reset_end_row = max(total_rows, 200)
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": reset_end_row, "startColumnIndex": num_cols, "endColumnIndex": 26},
            "cell": {
                "dataValidation": None,
                "userEnteredFormat": {
                    "backgroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0},
                    "textFormat": {"fontSize": 10, "bold": False, "underline": False, "foregroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165}},
                },
            },
            "fields": "dataValidation,userEnteredFormat(backgroundColor,textFormat)",
        }
    })
    requests_list.append({
        "updateBorders": {
            "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": reset_end_row, "startColumnIndex": num_cols, "endColumnIndex": 26},
            "top": {"style": "NONE"},
            "bottom": {"style": "NONE"},
            "left": {"style": "NONE"},
            "right": {"style": "NONE"},
            "innerHorizontal": {"style": "NONE"},
            "innerVertical": {"style": "NONE"},
        }
    })

    # Checkboxen Spalte A
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": max(2, total_rows), "endRowIndex": 200, "startColumnIndex": 0, "endColumnIndex": 1},
            "cell": {"dataValidation": None},
            "fields": "dataValidation",
        }
    })
    requests_list.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(2, total_rows), "startColumnIndex": 0, "endColumnIndex": 1},
            "cell": {
                "dataValidation": {"condition": {"type": "BOOLEAN"}, "showCustomUi": True},
                "userEnteredFormat": {"horizontalAlignment": "CENTER", "verticalAlignment": "MIDDLE"},
            },
            "fields": "dataValidation,userEnteredFormat(horizontalAlignment,verticalAlignment)",
        }
    })

    # Firma, Preise & Partner fett
    bold_ranges = ((1, 5), (7, 8))
    for col_start, col_end in bold_ranges:
        requests_list.append({
            "repeatCell": {
                "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 100), "startColumnIndex": col_start, "endColumnIndex": col_end},
                "cell": {"userEnteredFormat": {"textFormat": {"bold": True, "underline": False, "fontSize": 10, "foregroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165}}}},
                "fields": "userEnteredFormat.textFormat(bold,underline,fontSize,foregroundColor)",
            }
        })

    requests_list.append({
        "setBasicFilter": {
            "filter": {"range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": max(total_rows, 100), "startColumnIndex": 0, "endColumnIndex": num_cols}}
        }
    })

    col_widths = [75, 280, 260, 325, 295, 380, 310, 195, 210, 290]
    for ci, px in enumerate(col_widths):
        requests_list.append({
            "updateDimensionProperties": {
                "range": {"sheetId": sheet_id, "dimension": "COLUMNS", "startIndex": ci, "endIndex": ci + 1},
                "properties": {"pixelSize": px},
                "fields": "pixelSize",
            }
        })

    meta_url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}"
    r_cf = _request_with_retry("GET", meta_url, params={"fields": "sheets(properties.sheetId,conditionalFormats)"})
    if r_cf.status_code == 200:
        for sh in r_cf.json().get("sheets", []):
            if sh.get("properties", {}).get("sheetId") == sheet_id:
                for idx in range(len(sh.get("conditionalFormats") or []) - 1, -1, -1):
                    requests_list.append({"deleteConditionalFormatRule": {"sheetId": sheet_id, "index": idx}})

    requests_list.append({
        "addConditionalFormatRule": {
            "rule": {
                "ranges": [{"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 100), "startColumnIndex": 0, "endColumnIndex": num_cols}],
                "booleanRule": {
                    "condition": {"type": "CUSTOM_FORMULA", "values": [{"userEnteredValue": "=$A2=FALSE"}]},
                    "format": {
                        "backgroundColor": {"red": 0.945, "green": 0.961, "blue": 0.976},
                        "textFormat": {"foregroundColor": {"red": 0.580, "green": 0.639, "blue": 0.722}},
                    },
                },
            },
            "index": 0,
        }
    })

    _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}:batchUpdate", json={"requests": requests_list})


def apply_links_sheet_formatting(
    spreadsheet_id: str,
    sheet_id: int,
    total_rows: int,
    firm_start_row_indices: List[int],
    target_index: Optional[int] = None,
) -> None:
    """Formatiert den Arbeits-Tab '🔗 Link-Zentrale' (8 Spalten A..H, 1 Zeile = 1 Link)."""
    num_cols = len(LINKS_HEADERS)
    reqs: List[Dict[str, Any]] = []

    meta_url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}"
    r_meta = _request_with_retry("GET", meta_url, params={"fields": "sheets(properties.sheetId,conditionalFormats,basicFilter)"})
    if r_meta.status_code == 200:
        for sh in r_meta.json().get("sheets", []):
            if sh.get("properties", {}).get("sheetId") == sheet_id:
                if "basicFilter" in sh:
                    reqs.append({"clearBasicFilter": {"sheetId": sheet_id}})
                for idx in range(len(sh.get("conditionalFormats") or []) - 1, -1, -1):
                    reqs.append({"deleteConditionalFormatRule": {"sheetId": sheet_id, "index": idx}})

    upd_props: Dict[str, Any] = {
        "sheetId": sheet_id,
        "tabColor": {"red": 0.310, "green": 0.275, "blue": 0.898},
        "gridProperties": {"rowCount": max(total_rows + 30, 200), "columnCount": num_cols, "frozenRowCount": 1},
    }
    fields = "tabColor,gridProperties(rowCount,columnCount,frozenRowCount)"
    if target_index is not None:
        upd_props["index"] = target_index
        fields += ",index"
    reqs.append({"updateSheetProperties": {"properties": upd_props, "fields": fields}})

    reqs.append({
        "updateBorders": {
            "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": max(total_rows + 20, 200), "startColumnIndex": 0, "endColumnIndex": num_cols},
            "top": {"style": "NONE"},
            "bottom": {"style": "NONE"},
            "left": {"style": "NONE"},
            "right": {"style": "NONE"},
            "innerHorizontal": {"style": "SOLID", "width": 1, "color": {"red": 0.886, "green": 0.910, "blue": 0.941}},
            "innerVertical": {"style": "SOLID", "width": 1, "color": {"red": 0.886, "green": 0.910, "blue": 0.941}},
        }
    })

    for ci, w in enumerate([280, 250, 175, 165, 440, 185, 165, 300]):
        reqs.append({
            "updateDimensionProperties": {
                "range": {"sheetId": sheet_id, "dimension": "COLUMNS", "startIndex": ci, "endIndex": ci + 1},
                "properties": {"pixelSize": w},
                "fields": "pixelSize",
            }
        })
    reqs.append({
        "updateDimensionProperties": {
            "range": {"sheetId": sheet_id, "dimension": "ROWS", "startIndex": 0, "endIndex": 1},
            "properties": {"pixelSize": 38},
            "fields": "pixelSize",
        }
    })
    reqs.append({
        "updateDimensionProperties": {
            "range": {"sheetId": sheet_id, "dimension": "ROWS", "startIndex": 1, "endIndex": max(total_rows, 2)},
            "properties": {"pixelSize": 28},
            "fields": "pixelSize",
        }
    })

    reqs.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": 1, "startColumnIndex": 0, "endColumnIndex": num_cols},
            "cell": {
                "userEnteredFormat": {
                    "backgroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165},
                    "textFormat": {"foregroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0}, "bold": True, "underline": False, "fontSize": 10},
                    "verticalAlignment": "MIDDLE",
                    "wrapStrategy": "WRAP",
                }
            },
            "fields": "userEnteredFormat(backgroundColor,textFormat,verticalAlignment,wrapStrategy)",
        }
    })
    reqs.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows + 20, 200), "startColumnIndex": 0, "endColumnIndex": num_cols},
            "cell": {
                "userEnteredFormat": {
                    "backgroundColor": {"red": 1.0, "green": 1.0, "blue": 1.0},
                    "textFormat": {"foregroundColor": {"red": 0.059, "green": 0.090, "blue": 0.165}, "bold": False, "underline": False, "fontSize": 10},
                    "verticalAlignment": "MIDDLE",
                    "wrapStrategy": "WRAP",
                }
            },
            "fields": "userEnteredFormat(backgroundColor,verticalAlignment,wrapStrategy,textFormat(fontSize,bold,underline,foregroundColor))",
        }
    })
    # Spalten B..G CLIP (damit Spalte E einzeilig fuer Ctrl+C bleibt)
    reqs.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 2), "startColumnIndex": 1, "endColumnIndex": 7},
            "cell": {"userEnteredFormat": {"wrapStrategy": "CLIP"}},
            "fields": "userEnteredFormat.wrapStrategy",
        }
    })
    # Spalte A fett
    reqs.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 2), "startColumnIndex": 0, "endColumnIndex": 1},
            "cell": {"userEnteredFormat": {"textFormat": {"bold": True}}},
            "fields": "userEnteredFormat.textFormat.bold",
        }
    })
    # Spalte E blau & unterstrichen (#1d4ed8)
    reqs.append({
        "repeatCell": {
            "range": {"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 2), "startColumnIndex": 4, "endColumnIndex": 5},
            "cell": {"userEnteredFormat": {"textFormat": {"bold": False, "underline": True, "fontSize": 10, "foregroundColor": {"red": 0.114, "green": 0.306, "blue": 0.847}}}},
            "fields": "userEnteredFormat.textFormat(bold,underline,fontSize,foregroundColor)",
        }
    })

    for start_ri in firm_start_row_indices:
        reqs.append({
            "updateBorders": {
                "range": {"sheetId": sheet_id, "startRowIndex": start_ri, "endRowIndex": start_ri + 1, "startColumnIndex": 0, "endColumnIndex": num_cols},
                "top": {"style": "SOLID_MEDIUM", "width": 2, "color": {"red": 0.392, "green": 0.455, "blue": 0.545}},
            }
        })

    badge_rules = [
        ("🟢", (0.863, 0.988, 0.906), (0.086, 0.396, 0.204)),
        ("🟠", (0.996, 0.953, 0.780), (0.573, 0.251, 0.055)),
        ("🟣", (0.953, 0.910, 1.000), (0.420, 0.129, 0.659)),
        ("🔒", (0.996, 0.886, 0.886), (0.600, 0.106, 0.106)),
        ("🔵", (0.859, 0.918, 0.996), (0.118, 0.251, 0.686)),
        ("⚙️", (0.945, 0.961, 0.976), (0.200, 0.255, 0.333)),
    ]
    for idx, (emoji, bg, fg) in enumerate(badge_rules):
        reqs.append({
            "addConditionalFormatRule": {
                "index": idx,
                "rule": {
                    "ranges": [{"sheetId": sheet_id, "startRowIndex": 1, "endRowIndex": max(total_rows, 2), "startColumnIndex": 1, "endColumnIndex": 2}],
                    "booleanRule": {
                        "condition": {"type": "TEXT_CONTAINS", "values": [{"userEnteredValue": emoji}]},
                        "format": {
                            "backgroundColor": {"red": bg[0], "green": bg[1], "blue": bg[2]},
                            "textFormat": {"foregroundColor": {"red": fg[0], "green": fg[1], "blue": fg[2]}, "bold": True},
                        },
                    },
                },
            }
        })

    reqs.append({
        "setBasicFilter": {
            "filter": {"range": {"sheetId": sheet_id, "startRowIndex": 0, "endRowIndex": max(total_rows, 2), "startColumnIndex": 0, "endColumnIndex": num_cols}}
        }
    })

    _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}:batchUpdate", json={"requests": reqs})


def get_all_rows(spreadsheet_id: str, tab_title: str, value_render: str = "FORMATTED_VALUE") -> List[List[str]]:
    safe_range = urllib.parse.quote(f"{_quote_a1_tab(tab_title)}!A1:Z5000", safe="")
    url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/{safe_range}"
    r = _request_with_retry("GET", url, params={"valueRenderOption": value_render})
    r.raise_for_status()
    return r.json().get("values") or []


def _normalize_partner_label(raw_partner: str, slug: str = "") -> str:
    clean_slug = re.sub(r"-(?:vollversion|vv|v1|v2|original|modern)$", "", (slug or "").strip().lower().replace("preview-", ""))
    if clean_slug in ("imp-marketing", "holz-susi", "autohauser"):
        return "David Hügli (Magnet XS)"
    s = (raw_partner or "").strip()
    low = s.lower()
    if "jenny" in low or "je-mi" in low or "ettle" in low:
        return "Jenny Ettle (JE-MI)"
    if "david" in low or "huegli" in low or "hügli" in low or "magnet" in low:
        return "David Hügli (Magnet XS)"
    return s or "Jenny Ettle (JE-MI)"


def _match_seed_slug_from_row(row_text_low: str, comp_low: str, items: List[Dict[str, Any]]) -> Optional[str]:
    c_in = (comp_low or "").strip()
    if c_in:
        for item in items:
            if c_in == item["company"].lower().strip():
                return item["slug"]
        for item in items:
            c_low = item["company"].lower().strip()
            if c_in in c_low or c_low in c_in:
                return item["slug"]
    for item in items:
        s_low = item["slug"].lower().strip()
        if s_low and re.search(rf"/{re.escape(s_low)}(?:[-/?#]|$)", row_text_low):
            return item["slug"]
    return None


def _seed_single_spreadsheet(
    spreadsheet_id: str,
    spreadsheet_url: str,
    doc_title: str,
    owner_filter: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Initialisiert beide Tabs ('📋 Kunden & Offerten' + '🔗 Link-Zentrale') inklusive
    vollstaendiger Feld-Reconciliation gegen den aktuellen Live-Stand.
    """
    meta = _get_spreadsheet_tabs(spreadsheet_id)
    offers_props = _resolve_offers_tab_meta(spreadsheet_id)
    offers_sheet_id = offers_props["sheetId"]
    current_offers_title = offers_props["title"]

    # Ziel-Projekte exakt filtern & Tenancy pruefen
    target_items: List[Dict[str, Any]] = []
    for item in SEED_PROJECTS:
        slug = item["slug"]
        if slug in EXCLUDED_INTERNAL_SLUGS:
            continue
        partner_label = _normalize_partner_label(item.get("partner", ""), slug=slug)
        if owner_filter and owner_filter.lower() not in partner_label.lower():
            continue
        _assert_sheet_write_allowed(slug, partner_label, owner_filter)
        target_items.append(item)

    # Pre-Write Live-Reconciliation: Live-Werte & Extra-URLs aus aktuellem Stand einlesen
    live_fmt = get_all_rows(spreadsheet_id, current_offers_title, value_render="FORMATTED_VALUE")
    live_frm = get_all_rows(spreadsheet_id, current_offers_title, value_render="FORMULA")
    has_existing_links_tab = any((sh.get("properties") or {}).get("title") == LINKS_TAB_TITLE for sh in meta.get("sheets", []))
    live_links_rows: List[List[str]] = []
    if has_existing_links_tab:
        live_links_rows = get_all_rows(spreadsheet_id, LINKS_TAB_TITLE, value_render="FORMATTED_VALUE")

    is_master = (owner_filter is None)
    target_headers = _get_offers_headers(is_master)
    active_by_slug: Dict[str, bool] = {}
    live_status_by_slug: Dict[str, str] = {}
    live_submitted_by_slug: Dict[str, str] = {}
    live_price_c_by_slug: Dict[str, str] = {}
    live_monthly_by_slug: Dict[str, str] = {}
    live_rationale_by_slug: Dict[str, str] = {}
    extra_urls_by_slug: Dict[str, List[Tuple[str, str]]] = {}

    live_headers = live_fmt[0] if live_fmt else []
    is_legacy_19 = len(live_headers) >= 15
    is_live_10 = (not is_legacy_19) and len(live_headers) >= 10 and "Werk-Modell" in str(live_headers[3])
    c_off = 1 if is_live_10 else 0
    seen_live_slugs: set[str] = set()

    for idx_r in range(1, len(live_fmt)):
        row = live_fmt[idx_r]
        frow = live_frm[idx_r] if idx_r < len(live_frm) else row
        if not any(str(c).strip() for c in row):
            continue
        comp_cell = str(row[1] if len(row) > 1 else "").strip()
        if not comp_cell:
            continue
        row_text_low = " ".join(str(c) for c in row).lower()
        matched_slug = _match_seed_slug_from_row(row_text_low, comp_cell.lower(), target_items)
        if not matched_slug:
            raise RuntimeError(
                f"Live-Reconciliation Abbruch ({doc_title}): Bestehende Live-Firma {comp_cell!r} fehlt im Write-Set!"
            )
        if matched_slug in seen_live_slugs:
            raise RuntimeError(
                f"Live-Reconciliation Kollision ({doc_title}): {comp_cell!r} mappt doppelt auf {matched_slug!r}!"
            )
        seen_live_slugs.add(matched_slug)
        raw_act = str(row[0]).strip().upper()
        active_by_slug[matched_slug] = False if raw_act == "FALSE" else True

        if len(row) > 2 and str(row[2]).strip():
            live_price_c_by_slug[matched_slug] = str(row[2]).strip()
        mon_col = 3 if is_legacy_19 else (3 + c_off)
        rat_col = 4 if is_legacy_19 else (4 + c_off)
        if len(row) > mon_col and str(row[mon_col]).strip():
            live_monthly_by_slug[matched_slug] = str(row[mon_col]).strip()
        if len(row) > rat_col and str(row[rat_col]).strip():
            live_rationale_by_slug[matched_slug] = str(row[rat_col]).strip()

        sub_col = 17 if is_legacy_19 else (7 + c_off)
        stat_col = 18 if is_legacy_19 else (8 + c_off)
        if len(row) > sub_col and str(row[sub_col]).strip():
            live_submitted_by_slug[matched_slug] = str(row[sub_col]).strip()
        if len(row) > stat_col and str(row[stat_col]).strip():
            live_status_by_slug[matched_slug] = str(row[stat_col]).strip()

        if is_legacy_19:
            collected: List[Tuple[str, str]] = []
            for c_i in range(5, min(15, max(len(row), len(frow)))):
                rf = str(frow[c_i] if c_i < len(frow) else "")
                rv = str(row[c_i] if c_i < len(row) else "")
                for lbl, url in _extract_labeled_urls(rf, rv):
                    if _is_missing_local_report_url(url, matched_slug):
                        continue
                    collected.append((lbl, url))
            if collected:
                extra_urls_by_slug[matched_slug] = collected

    for r in live_links_rows[1:]:
        if len(r) >= 5 and str(r[0]).strip():
            comp_low = str(r[0]).strip().lower()
            matched_slug = _match_seed_slug_from_row(str(r[4]).lower(), comp_low, target_items)
            if not matched_slug:
                raise RuntimeError(
                    f"Live-Reconciliation Abbruch (Link-Zentrale {doc_title}): Firma {r[0]!r} fehlt im Write-Set!"
                )
            u = str(r[4]).strip()
            if u.startswith("http") and not _is_missing_local_report_url(u, matched_slug):
                extra_urls_by_slug.setdefault(matched_slug, []).append((str(r[2] if len(r) > 2 else ""), u))

    DEFAULT_SUBMITTED_MAP = {
        "familiengeschichten": ("16.12.2026 · 19:50 Uhr", "🟢 Bereit zum Zeigen (Fertig: 16.12.2026 · 0 P1/P2)"),
        "praxis": ("16.12.2026 · 12:18 Uhr", "🟢 Bereit zum Zeigen (Fertig: 16.12.2026 · 0 P1/P2)"),
        "hochuli": ("11.12.2026 · 22:00 Uhr", "🟢 Bereit zum Zeigen (Fertig: 11.12.2026 · 23:00 Uhr · 0 P1/P2)"),
        "atelier-piede": ("27.11.2026 · 15:30 Uhr", "🟢 Bereit zum Zeigen (Fertig: 27.11.2026 · 16:00 Uhr · 0 P1/P2)"),
        "ewagsuhr": ("26.11.2026 · 22:00 Uhr", "🟢 Bereit zum Zeigen (Fertig: 26.11.2026 · 22:15 Uhr · 0 P1/P2)"),
        "autohauser": ("18.11.2026 · 19:09 Uhr", "🟢 Bereit zum Zeigen (Fertig: 18.11.2026 · 19:34 Uhr · 0 P1/P2)"),
        "die-schule": ("13.11.2026 · 07:36 Uhr", "🟢 Bereit zum Zeigen (Fertig: 13.11.2026 · 09:25 Uhr · 0 P1/P2)"),
        "get-more-sales": ("10.11.2026 · 20:24 Uhr", "🟢 Bereit zum Zeigen (Fertig: 10.11.2026 · 21:25 Uhr · 0 P1/P2)"),
        "mondocani": ("10.11.2026 · 09:35 Uhr", "🟢 Bereit zum Zeigen (Fertig: 10.11.2026 · 10:15 Uhr · 0 P1/P2)"),
        "holz-susi": ("09.11.2026 · 13:44 Uhr", "🟢 Bereit zum Zeigen (Fertig: 09.11.2026 · 15:03 Uhr)"),
        "imp-marketing": ("05.11.2026 · 12:35 Uhr", "🟢 Bereit zum Zeigen (Fertig: 05.11.2026 · 13:55 Uhr)"),
        "joma": ("05.11.2026 · 20:54 Uhr", "🟢 Bereit zum Zeigen (Fertig: 05.11.2026 · 21:54 Uhr)"),
        "herzensarbeit": ("05.11.2026 · 11:00 Uhr", "🟢 Bereit zum Zeigen (Fertig: 05.11.2026 · 11:25 Uhr)"),
        "frees": ("03.11.2026 · 21:30 Uhr", "🟢 Bereit zum Zeigen (Fertig: 04.11.2026 · 07:10 Uhr)"),
        "innere-staerke": ("03.11.2026 · 18:30 Uhr", "🟢 Bereit zum Zeigen (Fertig: 04.11.2026 · 07:08 Uhr)"),
        "fcschlieren": ("02.11.2026 · 17:00 Uhr", "🟢 Bereit zum Zeigen (Fertig: 04.11.2026 · 07:12 Uhr)"),
        "scfulenbach": ("02.11.2026 · 17:20 Uhr", "🟢 Bereit zum Zeigen (Fertig: 04.11.2026 · 07:12 Uhr)"),
        "fcattiswil": ("02.11.2026 · 17:40 Uhr", "🟢 Bereit zum Zeigen (Fertig: 04.11.2026 · 07:12 Uhr)"),
        "her11": ("30.10.2026 · 16:00 Uhr", "🟢 Bereit zum Zeigen (Fertig: 30.10.2026 · 19:58 Uhr)"),
    }

    submitted_by_slug: Dict[str, str] = {}
    status_by_slug: Dict[str, str] = {}
    idx_path = Path("/home/brainuser/workspaces/mxs-embed/partner-jobs/index.json")
    if idx_path.exists():
        try:
            for j in json.loads(idx_path.read_text(encoding="utf-8")):
                jslug = str(j.get("slug") or "").strip().lower()
                if jslug and jslug not in EXCLUDED_INTERNAL_SLUGS:
                    if jslug not in active_by_slug and "is_active" in j:
                        active_by_slug[jslug] = bool(j["is_active"])
                    c_at = format_ch_datetime(j.get("created_at"), "")
                    comp_at = format_ch_datetime(j.get("completed_at"), "")
                    if c_at:
                        submitted_by_slug[jslug] = c_at
                    if j.get("status_label"):
                        status_by_slug[jslug] = str(j["status_label"])
                    elif comp_at and str(j.get("status") or "").lower() == "completed":
                        status_by_slug[jslug] = f"🟢 Bereit zum Zeigen (Fertig: {comp_at})"
                    elif c_at and str(j.get("status") or "").lower() != "completed":
                        status_by_slug[jslug] = f"⏳ In Arbeit (Eingereicht: {c_at})"
        except Exception:
            pass

    offers_matrix: List[List[Any]] = [list(target_headers)]
    links_matrix: List[List[str]] = [list(LINKS_HEADERS)]

    for item in target_items:
        slug = item["slug"]
        partner_label = _normalize_partner_label(item.get("partner", ""), slug=slug)
        _assert_sheet_write_allowed(slug, partner_label, owner_filter)

        is_active = active_by_slug.get(slug, item.get("active", True))
        def_sub, def_stat = DEFAULT_SUBMITTED_MAP.get(slug, ("05.11.2026 · 12:00 Uhr", item["status"]))
        submitted_str = live_submitted_by_slug.get(slug) or submitted_by_slug.get(slug) or item.get("submitted_at") or def_sub
        status_str = live_status_by_slug.get(slug) or status_by_slug.get(slug) or def_stat
        audit_pdf_url = _resolve_report_url(slug, item.get("audit_report_url", ""))
        cockpit_light_url = item.get("cockpit_light_url") or f"https://vorschau.fastsite.ch/{slug}-vollversion/cockpit.html?token={slug}2026&mode=light"
        einmal_cell = live_price_c_by_slug.get(slug) or format_einmal_price_sheet_cell(
            item["pricing_recommended_chf"],
            item["complexity_score"],
            item["pricing_formula_chf"],
        )
        m_info = compute_monthly_pricing(item["pricing_recommended_chf"])
        monthly_cell = live_monthly_by_slug.get(slug) or m_info["monthly_sheet_display"]
        rationale_cell = live_rationale_by_slug.get(slug) or item["pricing_rationale"]
        auto_orig_url, auto_mod_url = resolve_variant_urls(slug)
        orig_url = item.get("original_url") or auto_orig_url
        mod_url = item.get("modern_url") or auto_mod_url

        ctx_blob = f"{item.get('company', '')} {item.get('branch_context', '')} {item.get('pricing_rationale', '')}"
        v3_calc = calculate_site_complexity_score(slug, item["company"], ctx_blob)
        v3_cell = format_v3_comparison_sheet_cell(v3_calc, einmal_cell)
        offers_matrix.append([
            is_active,
            item["company"],
            einmal_cell,
            v3_cell,
            monthly_cell,
            rationale_cell,
            item["branch_context"],
            partner_label,
            submitted_str,
            status_str,
        ])

        links_matrix.extend(
            _build_link_rows_for_project(
                company=item["company"],
                partner=partner_label,
                v2_url=item.get("v2_url", ""),
                full_share_url=item.get("full_share_url", ""),
                special_demos=item.get("special_demos", ""),
                original_1to1_url=orig_url,
                modern_1to1_url=mod_url,
                vollversion_url=item.get("vollversion_url", ""),
                cockpit_light_url=cockpit_light_url,
                cockpit_url=item.get("cockpit_url", ""),
                audit_report_url=audit_pdf_url,
                source_url=item.get("source_url", ""),
                extra_urls=extra_urls_by_slug.get(slug),
            )
        )

    # Phase 1: '📋 Kunden & Offerten' schreiben & formatieren (OHNE target_index-Shift!)
    offers_data_rows = len(offers_matrix)
    pad_offers_rows = max(offers_data_rows, len(live_fmt), 100)
    padded_offers: List[List[Any]] = []
    for r_i in range(pad_offers_rows):
        rw = list(offers_matrix[r_i]) if r_i < offers_data_rows else []
        if len(rw) < 26:
            rw.extend([""] * (26 - len(rw)))
        padded_offers.append(rw)

    if current_offers_title != OFFERS_TAB_TITLE:
        _single_shot_request(
            "POST",
            f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}:batchUpdate",
            json={"requests": [{"updateSheetProperties": {"properties": {"sheetId": offers_sheet_id, "title": OFFERS_TAB_TITLE}, "fields": "title"}}]},
        )

    safe_offers_rng = urllib.parse.quote(f"{_quote_a1_tab(OFFERS_TAB_TITLE)}!A1:Z{pad_offers_rows}", safe="")
    _single_shot_request(
        "PUT",
        f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/{safe_offers_rng}",
        params={"valueInputOption": "USER_ENTERED"},
        json={"values": padded_offers},
    )
    apply_sheet_formatting(
        spreadsheet_id,
        offers_sheet_id,
        OFFERS_TAB_TITLE,
        total_rows=offers_data_rows,
        spreadsheet_doc_title=doc_title,
        target_index=None,
        is_master=is_master,
    )

    # Phase 2: '🔗 Link-Zentrale' sicherstellen, schreiben & formatieren
    links_props = _ensure_links_tab_meta(spreadsheet_id)
    links_sheet_id = links_props["sheetId"]
    links_data_rows = len(links_matrix)
    pad_links_rows = max(links_data_rows, len(live_links_rows), 150)
    padded_links: List[List[Any]] = []
    for r_i in range(pad_links_rows):
        rw = list(links_matrix[r_i]) if r_i < links_data_rows else []
        if len(rw) < len(LINKS_HEADERS):
            rw.extend([""] * (len(LINKS_HEADERS) - len(rw)))
        padded_links.append(rw[:len(LINKS_HEADERS)])

    safe_links_rng = urllib.parse.quote(f"{_quote_a1_tab(LINKS_TAB_TITLE)}!A1:H{pad_links_rows}", safe="")
    _single_shot_request(
        "PUT",
        f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/{safe_links_rng}",
        params={"valueInputOption": "USER_ENTERED"},
        json={"values": padded_links},
    )
    firm_starts = _compute_firm_start_indices(links_matrix)
    apply_links_sheet_formatting(
        spreadsheet_id,
        links_sheet_id,
        total_rows=links_data_rows,
        firm_start_row_indices=firm_starts,
        target_index=None,
    )

    # Phase 3: Erst NACH erfolgreicher Befuellung beider Tabs Reihenfolge setzen & Prototyp-Tab entfernen
    post_meta = _get_spreadsheet_tabs(spreadsheet_id)
    order_reqs: List[Dict[str, Any]] = []
    for sh in post_meta.get("sheets", []):
        p = sh.get("properties") or {}
        if p.get("title") == PROTOTYPE_TAB_TITLE and p.get("sheetId") not in PROTECTED_TAB_IDS:
            order_reqs.append({"deleteSheet": {"sheetId": p["sheetId"]}})

    if owner_filter == "jenny":
        order_reqs.append({"updateSheetProperties": {"properties": {"sheetId": links_sheet_id, "index": 0}, "fields": "index"}})
        order_reqs.append({"updateSheetProperties": {"properties": {"sheetId": offers_sheet_id, "index": 1}, "fields": "index"}})
    else:
        # David: Index 0 🌐 Domain-Matrix (unberuehrt), Index 1 🔗 Link-Zentrale, Index 2 📋 Kunden & Offerten, Index 3 🛡️ Widget-Waechter
        order_reqs.append({"updateSheetProperties": {"properties": {"sheetId": links_sheet_id, "index": 1}, "fields": "index"}})
        order_reqs.append({"updateSheetProperties": {"properties": {"sheetId": offers_sheet_id, "index": 2}, "fields": "index"}})

    if order_reqs:
        _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}:batchUpdate", json={"requests": order_reqs})

    return {
        "ok": True,
        "spreadsheet_id": spreadsheet_id,
        "spreadsheet_url": spreadsheet_url,
        "links_tab_url": f"{spreadsheet_url}#gid={links_sheet_id}",
        "links_sheet_id": links_sheet_id,
        "offers_sheet_id": offers_sheet_id,
        "doc_title": doc_title,
        "offers_tab_title": OFFERS_TAB_TITLE,
        "links_tab_title": LINKS_TAB_TITLE,
        "owner_filter": owner_filter or "all_partners",
        "offers_rows_written": offers_data_rows - 1,
        "links_rows_written": links_data_rows - 1,
        "offers_columns": len(target_headers),
        "links_columns": len(LINKS_HEADERS),
    }


def init_and_seed_sheet() -> Dict[str, Any]:
    """Synchronisiert sowohl Jennys isoliertes Partner-Sheet als auch Davids Master-Sheet."""
    cfg = get_sheet_config()
    jenny_res = _seed_single_spreadsheet(
        spreadsheet_id=cfg["spreadsheet_id"],
        spreadsheet_url=cfg["spreadsheet_url"],
        doc_title=JENNY_SPREADSHEET_TITLE,
        owner_filter="jenny",
    )
    david_res = _seed_single_spreadsheet(
        spreadsheet_id=cfg["david_spreadsheet_id"],
        spreadsheet_url=cfg["david_spreadsheet_url"],
        doc_title=DAVID_SPREADSHEET_TITLE,
        owner_filter=None,
    )
    return {
        "ok": True,
        "jenny_partner_sheet": jenny_res,
        "david_master_sheet": david_res,
    }


def _upsert_into_single_sheet(
    spreadsheet_id: str,
    spreadsheet_url: str,
    clean_slug: str,
    company_name: str,
    v2_url: str,
    vollversion_url: str,
    cockpit_url: str,
    cockpit_light_url: str,
    audit_report_url: str,
    parsed_url: str,
    parsed_ctx: str,
    partner_norm: str,
    submitted_at: str,
    status_text: str,
    active: Optional[bool],
    pricing_display: str,
    monthly_sheet_display: str,
    pricing_rationale: str,
    owner_filter: Optional[str] = None,
    original_url: str = "",
    modern_url: str = "",
    full_share_url: str = "",
    special_demos: str = "",
) -> Dict[str, Any]:
    _assert_sheet_write_allowed(clean_slug, partner_norm, owner_filter)

    with _upsert_lock_ctx():
        meta = _get_spreadsheet_tabs(spreadsheet_id)
        offers_props = _resolve_offers_tab_meta(spreadsheet_id)
        offers_sheet_id = offers_props["sheetId"]
        offers_title = offers_props["title"]
        rows = get_all_rows(spreadsheet_id, offers_title)

        is_master = (owner_filter is None)
        target_headers = _get_offers_headers(is_master)

        links_props = next(
            ((sh.get("properties") or {}) for sh in meta.get("sheets", []) if (sh.get("properties") or {}).get("title") == LINKS_TAB_TITLE),
            None,
        )
        if not rows or rows[0] != target_headers or links_props is None:
            _seed_single_spreadsheet(
                spreadsheet_id=spreadsheet_id,
                spreadsheet_url=spreadsheet_url,
                doc_title=JENNY_SPREADSHEET_TITLE if owner_filter == "jenny" else DAVID_SPREADSHEET_TITLE,
                owner_filter=owner_filter,
            )
            offers_title = OFFERS_TAB_TITLE
            rows = get_all_rows(spreadsheet_id, offers_title)
            meta = _get_spreadsheet_tabs(spreadsheet_id)
            links_props = next(
                (sh.get("properties") or {}) for sh in meta.get("sheets", []) if (sh.get("properties") or {}).get("title") == LINKS_TAB_TITLE
            )

        links_rows_existing = get_all_rows(spreadsheet_id, LINKS_TAB_TITLE)
        target_row_idx: Optional[int] = None
        existing_row: List[str] = []

        # 1. Suche Firma im Offerten-Tab
        for idx, r in enumerate(rows):
            if idx == 0:
                continue
            comp_cell = (r[1] if len(r) > 1 else "").strip().lower()
            if (company_name and company_name.strip().lower() in comp_cell) or (
                comp_cell and company_name and comp_cell in company_name.strip().lower()
            ):
                target_row_idx = idx + 1
                existing_row = r
                break

        # 2. Fallback-Suche ueber /<clean_slug> in '🔗 Link-Zentrale' Spalte E -> Offerten-Tab
        if target_row_idx is None and clean_slug:
            slug_comp_name = ""
            for lr in links_rows_existing[1:]:
                l_url = str(lr[4] if len(lr) > 4 else "").lower()
                if f"/{clean_slug.lower()}/" in l_url or f"/{clean_slug.lower()}-" in l_url:
                    slug_comp_name = str(lr[0] if lr else "").strip().lower()
                    break
            if slug_comp_name:
                for idx, r in enumerate(rows):
                    if idx == 0:
                        continue
                    comp_cell = (r[1] if len(r) > 1 else "").strip().lower()
                    if comp_cell == slug_comp_name or slug_comp_name in comp_cell:
                        target_row_idx = idx + 1
                        existing_row = r
                        break

        # Firmenerhalt bei Bestandszeilen (verhindert Drift bei verkuerzten Toggle-Namen)
        if target_row_idx is not None and len(existing_row) > 1 and existing_row[1].strip():
            canonical_company = existing_row[1].strip()
        else:
            canonical_company = company_name.strip() or clean_slug

        live_headers_up = rows[0] if rows else []
        is_live_10_up = len(live_headers_up) >= 10 and "Werk-Modell" in str(live_headers_up[3])
        c_off_up = 1 if is_live_10_up else 0

        if target_row_idx is not None:
            prev_active = False if (len(existing_row) > 0 and str(existing_row[0]).strip().upper() == "FALSE") else True
            row_active = prev_active if active is None else bool(active)
            final_price = existing_row[2] if len(existing_row) > 2 and existing_row[2].strip() else pricing_display
            final_monthly = existing_row[3 + c_off_up] if len(existing_row) > (3 + c_off_up) and existing_row[3 + c_off_up].strip() else monthly_sheet_display
            final_rationale = existing_row[4 + c_off_up] if len(existing_row) > (4 + c_off_up) and existing_row[4 + c_off_up].strip() else pricing_rationale
            final_branch_ctx = parsed_ctx if parsed_ctx else (existing_row[5 + c_off_up] if len(existing_row) > (5 + c_off_up) else "")
            final_partner = partner_norm if (partner_norm and any(x.strip() for x in (v2_url, vollversion_url, cockpit_url, status_text))) else (
                existing_row[6 + c_off_up] if len(existing_row) > (6 + c_off_up) and existing_row[6 + c_off_up].strip() else partner_norm
            )
            final_submitted = submitted_at.strip() if submitted_at else (existing_row[7 + c_off_up] if len(existing_row) > (7 + c_off_up) else datetime.now().strftime("%d.%m.%Y · %H:%M Uhr"))
            final_status = status_text.strip() if status_text else (existing_row[8 + c_off_up] if len(existing_row) > (8 + c_off_up) else "")
            v3_calc = calculate_site_complexity_score(clean_slug, canonical_company, final_branch_ctx)
            v3_cell = format_v3_comparison_sheet_cell(v3_calc, final_price)
            row_values: List[Any] = [
                row_active,
                canonical_company,
                final_price,
                v3_cell,
                final_monthly,
                final_rationale,
                final_branch_ctx,
                final_partner,
                final_submitted,
                final_status,
            ]
            write_row_idx = target_row_idx
            action = "updated"
        else:
            row_active = True if active is None else bool(active)
            sub_val = submitted_at.strip() or datetime.now().strftime("%d.%m.%Y · %H:%M Uhr")
            v3_calc = calculate_site_complexity_score(clean_slug, canonical_company, parsed_ctx)
            v3_cell = format_v3_comparison_sheet_cell(v3_calc, pricing_display)
            row_values = [
                row_active,
                canonical_company,
                pricing_display.strip(),
                v3_cell,
                monthly_sheet_display.strip(),
                pricing_rationale.strip(),
                parsed_ctx,
                partner_norm,
                sub_val,
                status_text.strip(),
            ]
            write_row_idx = len(rows) + 1
            action = "inserted"

        end_col_letter = _col_to_a1(len(target_headers))
        safe_range = urllib.parse.quote(f"{_quote_a1_tab(offers_title)}!A{write_row_idx}:{end_col_letter}{write_row_idx}", safe="")
        _single_shot_request(
            "PUT",
            f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/{safe_range}",
            params={"valueInputOption": "USER_ENTERED"},
            json={"values": [row_values]},
        )
        if action == "inserted":
            apply_sheet_formatting(spreadsheet_id, offers_sheet_id, offers_title, total_rows=write_row_idx, is_master=is_master)

        # Partial-Toggle-Guard: Ohne explizite URLs wird '🔗 Link-Zentrale' zu 100 % nicht angefasst!
        has_explicit_urls = bool(
            any(
                (u or "").strip()
                for u in (v2_url, vollversion_url, original_url, modern_url, full_share_url, special_demos, cockpit_url, parsed_url)
            )
        )
        if has_explicit_urls:
            auto_orig_url, auto_mod_url = resolve_variant_urls(clean_slug)
            resolved_orig = (original_url or auto_orig_url).strip()
            resolved_mod = (modern_url or auto_mod_url).strip()

            # Synthese-Guard fuer Cockpit Light & Report (PDF)
            comp_low = canonical_company.lower()
            has_existing_light = any(
                (lr[0].strip().lower() == comp_low or (clean_slug and f"/{clean_slug}" in lr[4].lower()))
                and "Cockpit Light" in str(lr[1] if len(lr) > 1 else "")
                for lr in links_rows_existing[1:]
                if len(lr) > 4
            )
            eff_cockpit_light = (cockpit_light_url or "").strip()
            if not eff_cockpit_light and not has_existing_light and (cockpit_url or vollversion_url):
                eff_cockpit_light = f"https://vorschau.fastsite.ch/{clean_slug}-vollversion/cockpit.html?token={clean_slug}2026&mode=light"
            eff_report_url = _resolve_report_url(clean_slug, audit_report_url)

            new_company_links = _build_link_rows_for_project(
                company=canonical_company,
                partner=str(row_values[7]),
                v2_url=v2_url,
                full_share_url=full_share_url,
                special_demos=special_demos,
                original_1to1_url=resolved_orig,
                modern_1to1_url=resolved_mod,
                vollversion_url=vollversion_url,
                cockpit_light_url=eff_cockpit_light,
                cockpit_url=cockpit_url,
                audit_report_url=eff_report_url,
                source_url=parsed_url,
            )
            merged_links, firm_starts = _merge_company_link_rows(
                links_rows_existing,
                canonical_company,
                new_company_links,
                clean_slug=clean_slug,
            )
            pad_links = max(len(merged_links), len(links_rows_existing), 100)
            padded_links: List[List[Any]] = []
            for r_i in range(pad_links):
                rw = list(merged_links[r_i]) if r_i < len(merged_links) else []
                if len(rw) < len(LINKS_HEADERS):
                    rw.extend([""] * (len(LINKS_HEADERS) - len(rw)))
                padded_links.append(rw[:len(LINKS_HEADERS)])
            safe_l_rng = urllib.parse.quote(f"{_quote_a1_tab(LINKS_TAB_TITLE)}!A1:H{pad_links}", safe="")
            _single_shot_request(
                "PUT",
                f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/{safe_l_rng}",
                params={"valueInputOption": "USER_ENTERED"},
                json={"values": padded_links},
            )
            apply_links_sheet_formatting(
                spreadsheet_id,
                links_props["sheetId"],
                total_rows=len(merged_links),
                firm_start_row_indices=firm_starts,
            )

        return {
            "ok": True,
            "action": action,
            "row": write_row_idx,
            "spreadsheet_url": spreadsheet_url,
            "links_updated": has_explicit_urls,
            "values": row_values,
        }


def upsert_webpilot_sheet_row(
    slug: str,
    company_name: str,
    v2_url: str = "",
    vollversion_url: str = "",
    cockpit_url: str = "",
    cockpit_light_url: str = "",
    source_context: str = "",
    source_url: str = "",
    branch_context: str = "",
    partner: str = "Jenny Ettle (JE-MI)",
    submitted_at: str = "",
    status_text: str = "",
    active: Optional[bool] = None,
    pricing_display: str = "",
    monthly_sheet_display: str = "",
    pricing_rationale: str = "",
    audit_report_url: str = "",
    full_share_url: str = "",
    special_demos: str = "",
) -> Dict[str, Any]:
    """
    Synchronisiert eine Firma in beiden Tabs:
    1. IMMER in Davids Master-Sheet (alle Partner).
    2. Wenn Partner == Jenny Ettle (JE-MI), zusaetzlich in Jennys Partner-Sheet.
    """
    clean_slug = (slug or "").strip().lower().replace("preview-", "")
    for suffix in ("-vollversion", "-vv", "-v2", "-v1", "-original", "-modern"):
        if clean_slug.endswith(suffix):
            clean_slug = clean_slug[: -len(suffix)]

    if clean_slug in EXCLUDED_INTERNAL_SLUGS:
        return {"ok": False, "skipped_excluded": clean_slug}

    cfg = get_sheet_config()
    parsed_url, parsed_ctx = split_source_and_context(source_url or source_context, branch_context)

    est = estimate_project_pricing(clean_slug, company_name, parsed_ctx or source_context)
    if not pricing_display:
        pricing_display = est["pricing_display"]
    if not monthly_sheet_display:
        monthly_sheet_display = est["monthly_sheet_display"]
    if not pricing_rationale:
        pricing_rationale = est["pricing_rationale"]

    now_full_str = datetime.now().strftime("%d.%m.%Y · %H:%M Uhr")
    submitted_fmt = format_ch_datetime(submitted_at, "")
    if not submitted_fmt:
        idx_path = Path("/home/brainuser/workspaces/mxs-embed/partner-jobs/index.json")
        if idx_path.exists():
            try:
                for j in json.loads(idx_path.read_text(encoding="utf-8")):
                    if str(j.get("slug") or "").strip().lower() == clean_slug:
                        submitted_fmt = format_ch_datetime(j.get("created_at"), "")
                        break
            except Exception:
                pass
    if not status_text:
        if any((x or "").strip() for x in (v2_url, vollversion_url, cockpit_url)):
            status_text = f"🟢 Bereit zum Zeigen (Fertig: {now_full_str})" if v2_url else f"⏳ In Arbeit (Eingereicht: {submitted_fmt or now_full_str})"

    partner_norm = _normalize_partner_label(partner, slug=clean_slug)
    eff_audit_url = _resolve_report_url(clean_slug, audit_report_url) if (audit_report_url or vollversion_url or cockpit_url) else ""
    eff_cockpit_light = (cockpit_light_url or "").strip()

    david_res = _upsert_into_single_sheet(
        spreadsheet_id=cfg["david_spreadsheet_id"],
        spreadsheet_url=cfg["david_spreadsheet_url"],
        clean_slug=clean_slug,
        company_name=company_name,
        v2_url=v2_url,
        vollversion_url=vollversion_url,
        cockpit_url=cockpit_url,
        cockpit_light_url=eff_cockpit_light,
        audit_report_url=eff_audit_url,
        parsed_url=parsed_url,
        parsed_ctx=parsed_ctx,
        partner_norm=partner_norm,
        submitted_at=submitted_fmt,
        status_text=status_text,
        active=active,
        pricing_display=pricing_display,
        monthly_sheet_display=monthly_sheet_display,
        pricing_rationale=pricing_rationale,
        owner_filter=None,
        full_share_url=full_share_url,
        special_demos=special_demos,
    )

    jenny_res = None
    if PARTNER_SHEET_OWNER in partner_norm.lower() and clean_slug not in EXCLUDED_PARTNER_SLUGS:
        jenny_res = _upsert_into_single_sheet(
            spreadsheet_id=cfg["spreadsheet_id"],
            spreadsheet_url=cfg["spreadsheet_url"],
            clean_slug=clean_slug,
            company_name=company_name,
            v2_url=v2_url,
            vollversion_url=vollversion_url,
            cockpit_url=cockpit_url,
            cockpit_light_url=eff_cockpit_light,
            audit_report_url=eff_audit_url,
            parsed_url=parsed_url,
            parsed_ctx=parsed_ctx,
            partner_norm=partner_norm,
            submitted_at=submitted_fmt,
            status_text=status_text,
            active=active,
            pricing_display=pricing_display,
            monthly_sheet_display=monthly_sheet_display,
            pricing_rationale=pricing_rationale,
            owner_filter="jenny",
            full_share_url=full_share_url,
            special_demos=special_demos,
        )

    primary_res = jenny_res if jenny_res is not None else david_res
    return {
        "ok": True,
        "action": primary_res["action"],
        "row": primary_res["row"],
        "spreadsheet_url": primary_res["spreadsheet_url"],
        "david_master_spreadsheet_url": cfg["david_spreadsheet_url"],
        "synced_to_jenny_sheet": bool(jenny_res is not None),
        "synced_to_david_master_sheet": True,
        "values": primary_res["values"],
    }


def _verify_single_sheet(
    spreadsheet_id: str,
    spreadsheet_url: str,
    is_master: bool = False,
) -> Dict[str, Any]:
    meta_unfiltered = _get_spreadsheet_tabs(spreadsheet_id)
    tab_props = sorted(
        [sh.get("properties") or {} for sh in meta_unfiltered.get("sheets", [])],
        key=lambda x: x.get("index", 999),
    )
    tab_titles_ordered = [p.get("title", "") for p in tab_props]
    expected_order = (
        ["🌐 Domain- & Firewall-Matrix", LINKS_TAB_TITLE, OFFERS_TAB_TITLE, "🛡️ Widget- & Embed-Wächter"]
        if is_master
        else [LINKS_TAB_TITLE, OFFERS_TAB_TITLE]
    )
    prototype_present = PROTOTYPE_TAB_TITLE in tab_titles_ordered
    order_ok = tab_titles_ordered == expected_order and not prototype_present

    url = f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}"
    r = _request_with_retry(
        "GET",
        url,
        params={
            "includeGridData": "true",
            "ranges": [
                f"{_quote_a1_tab(OFFERS_TAB_TITLE)}!A1:Z200",
                f"{_quote_a1_tab(LINKS_TAB_TITLE)}!A1:H500",
            ],
            "fields": "properties.title,sheets(properties(sheetId,title,index,gridProperties.frozenRowCount),basicFilter,conditionalFormats,data.rowData.values(userEnteredValue,effectiveValue,dataValidation,hyperlink,effectiveFormat.textFormat))",
        },
    )
    r.raise_for_status()
    meta = r.json()
    by_title = {(sh.get("properties") or {}).get("title"): sh for sh in (meta.get("sheets") or [])}

    offers_sh = by_title.get(OFFERS_TAB_TITLE) or {}
    links_sh = by_title.get(LINKS_TAB_TITLE) or {}

    def _cell_str(cell_obj: Dict[str, Any]) -> str:
        ue = cell_obj.get("userEnteredValue") or {}
        if "stringValue" in ue:
            return str(ue["stringValue"])
        if "boolValue" in ue:
            return "TRUE" if ue["boolValue"] else "FALSE"
        if "numberValue" in ue:
            return str(ue["numberValue"])
        ev = cell_obj.get("effectiveValue") or {}
        return str(ev.get("stringValue") or "")

    # 1. Offerten-Tab pruefen
    expected_offers_headers = _get_offers_headers(is_master)
    offers_row_data = ((offers_sh.get("data") or [{}])[0]).get("rowData") or []
    offers_headers = [_cell_str(c) for c in ((offers_row_data[0].get("values") or []) if offers_row_data else [])][:len(expected_offers_headers)]
    offers_error_cells = 0
    stale_right_cells = 0
    checkbox_count = 0
    offers_summary = []

    partner_idx = 7
    status_idx = 9

    for r_idx, r_obj in enumerate(offers_row_data[1:], start=2):
        vals = r_obj.get("values") or []
        for c_i, c in enumerate(vals):
            if (c.get("effectiveValue") or {}).get("errorValue"):
                offers_error_cells += 1
            if c_i >= len(expected_offers_headers) and _cell_str(c).strip():
                stale_right_cells += 1
        comp_val = _cell_str(vals[1]).strip() if len(vals) > 1 else ""
        if not comp_val:
            continue
        if vals and (vals[0].get("dataValidation") or {}).get("condition", {}).get("type") == "BOOLEAN":
            checkbox_count += 1
        offers_summary.append({
            "row": r_idx,
            "active": _cell_str(vals[0]),
            "company": comp_val,
            "partner": _cell_str(vals[partner_idx]) if len(vals) > partner_idx else "",
            "status": _cell_str(vals[status_idx]) if len(vals) > status_idx else "",
        })

    # Header-Zeile rechts auf stale Werte pruefen
    if offers_row_data:
        for c in (offers_row_data[0].get("values") or [])[len(expected_offers_headers):]:
            if _cell_str(c).strip():
                stale_right_cells += 1

    # 2. Link-Zentrale pruefen
    links_row_data = ((links_sh.get("data") or [{}])[0]).get("rowData") or []
    links_headers = [_cell_str(c) for c in ((links_row_data[0].get("values") or []) if links_row_data else [])][:len(LINKS_HEADERS)]
    links_error_cells = 0
    links_newline_cells = 0
    links_empty_cells = 0
    links_non_clickable = 0
    links_rows_summary = []

    for r_idx, r_obj in enumerate(links_row_data[1:], start=2):
        vals = r_obj.get("values") or []
        for c in vals:
            if (c.get("effectiveValue") or {}).get("errorValue"):
                links_error_cells += 1
        comp_val = _cell_str(vals[0]).strip() if vals else ""
        if not comp_val:
            continue
        link_cell = vals[4] if len(vals) > 4 else {}
        link_val = _cell_str(link_cell).strip()
        if "\n" in link_val or "\r" in link_val:
            links_newline_cells += 1
        if not link_val.startswith("http"):
            links_empty_cells += 1
        hl = link_cell.get("hyperlink") or ((link_cell.get("effectiveFormat") or {}).get("textFormat") or {}).get("link", {}).get("uri", "")
        if link_val.startswith("http") and not hl:
            links_non_clickable += 1
        links_rows_summary.append({
            "row": r_idx,
            "company": comp_val,
            "audience": _cell_str(vals[1]) if len(vals) > 1 else "",
            "variant": _cell_str(vals[2]) if len(vals) > 2 else "",
            "scope": _cell_str(vals[3]) if len(vals) > 3 else "",
            "url": link_val,
            "param": _cell_str(vals[5]) if len(vals) > 5 else "",
        })

    pub_r = requests.get(spreadsheet_url, timeout=15)
    links_gid = (links_sh.get("properties") or {}).get("sheetId")
    offers_gid = (offers_sh.get("properties") or {}).get("sheetId")

    ok_flag = bool(
        order_ok
        and offers_headers == expected_offers_headers
        and links_headers == LINKS_HEADERS
        and offers_error_cells == 0
        and links_error_cells == 0
        and stale_right_cells == 0
        and links_newline_cells == 0
        and links_empty_cells == 0
        and links_non_clickable == 0
        and len(offers_summary) > 0
        and checkbox_count == len(offers_summary)
        and len(links_rows_summary) > 0
    )

    return {
        "ok": ok_flag,
        "title": meta_unfiltered.get("properties", {}).get("title"),
        "tab_order": tab_titles_ordered,
        "expected_tab_order": expected_order,
        "order_ok": order_ok,
        "prototype_present": prototype_present,
        "offers_sheet_id": offers_gid,
        "links_sheet_id": links_gid,
        "links_tab_url": f"{spreadsheet_url}#gid={links_gid}" if links_gid is not None else spreadsheet_url,
        "offers_headers": offers_headers,
        "links_headers": links_headers,
        "offers_total_rows": len(offers_summary),
        "links_total_rows": len(links_rows_summary),
        "verified_boolean_checkboxes": checkbox_count,
        "stale_right_cells": stale_right_cells,
        "offers_error_cells": offers_error_cells,
        "links_error_cells": links_error_cells,
        "links_newline_cells": links_newline_cells,
        "links_empty_cells": links_empty_cells,
        "links_non_clickable": links_non_clickable,
        "public_http_status": pub_r.status_code,
        "spreadsheet_url": spreadsheet_url,
        "offers_summary": offers_summary,
        "links_summary": links_rows_summary,
    }


def verify_sheet() -> Dict[str, Any]:
    cfg = get_sheet_config()
    jenny_res = _verify_single_sheet(cfg["spreadsheet_id"], cfg["spreadsheet_url"], is_master=False)
    david_res = _verify_single_sheet(cfg["david_spreadsheet_id"], cfg["david_spreadsheet_url"], is_master=True)
    return {
        "ok": bool(jenny_res.get("ok") and david_res.get("ok")),
        "jenny_partner_sheet": jenny_res,
        "david_master_sheet": david_res,
    }


def _col_to_a1(col_idx_1based: int) -> str:
    res = ""
    n = col_idx_1based
    while n > 0:
        n, rem = divmod(n - 1, 26)
        res = chr(65 + rem) + res
    return res


def _single_shot_request(method: str, url: str, **kwargs) -> requests.Response:
    """Einzelner HTTP-Aufruf ohne Blind-Retry fuer schreibende Google-Sheets-Mutationen."""
    headers = _get_auth_headers()
    r = requests.request(method, url, headers=headers, timeout=25, **kwargs)
    r.raise_for_status()
    return r


def _verify_sheets_backup_integrity(backup_dir: Path) -> Dict[str, Path]:
    chk = backup_dir / "checksums.sha256"
    if not chk.is_file():
        raise RuntimeError(f"checksums.sha256 fehlt in {backup_dir}")
    files = {}
    for name in ("sheets_pre_jenny.json", "sheets_pre_david.json"):
        p = backup_dir / name
        if not p.is_file():
            raise RuntimeError(f"Backup fehlt: {p}")
        files[name] = p
    res = subprocess.run(["sha256sum", "-c", "--ignore-missing", "checksums.sha256"], cwd=str(backup_dir), capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Backup-Checksumme fehlgeschlagen: {res.stdout} {res.stderr}")
    return files


def export_sheets_backup(out_dir: str) -> Dict[str, Any]:
    out_path = Path(out_dir)
    out_path.mkdir(parents=True, exist_ok=True)
    os.chmod(out_path, 0o700)
    cfg = get_sheet_config()
    targets = {
        "jenny": cfg["spreadsheet_id"],
        "david": cfg["david_spreadsheet_id"],
    }
    summary = {}
    for name, sid in targets.items():
        meta_r = _single_shot_request(
            "GET",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sid}",
            params={"fields": "properties.title,sheets.properties(sheetId,title,index,gridProperties)"},
        )
        meta = meta_r.json()
        tabs = {}
        row_count = 0
        formula_count = 0
        for sh in meta.get("sheets", []):
            title = sh["properties"]["title"]
            rng = urllib.parse.quote(f"{_quote_a1_tab(title)}!A1:ZZ5000", safe="")
            val_r = _single_shot_request(
                "GET",
                f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values/{rng}",
                params={"valueRenderOption": "FORMULA"},
            )
            vals = val_r.json().get("values", [])
            tabs[title] = vals
            row_count += len(vals)
            for row in vals:
                for cell in row:
                    if isinstance(cell, str) and cell.startswith("="):
                        formula_count += 1
        assert row_count > 0, f"Empty sheet dump for {name}"
        out_f = out_path / f"sheets_pre_{name}.json"
        payload = {
            "spreadsheetId": sid,
            "title": meta.get("properties", {}).get("title"),
            "sheets": meta.get("sheets", []),
            "row_count_before": row_count,
            "formula_count_before": formula_count,
            "tabs": tabs,
        }
        out_f.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
        os.chmod(out_f, 0o600)
        summary[name] = {"file": str(out_f), "rows": row_count, "formulas": formula_count}
    return {"ok": True, "exported": summary}


def migrate_fastsite_urls(backup_dir: str, dry_run: bool = False) -> Dict[str, Any]:
    _verify_sheets_backup_integrity(Path(backup_dir))
    cfg = get_sheet_config()
    targets = [
        ("jenny", cfg["spreadsheet_id"], JENNY_SPREADSHEET_TITLE),
        ("david", cfg["david_spreadsheet_id"], DAVID_SPREADSHEET_TITLE),
    ]
    report: Dict[str, Any] = {"ok": True, "dry_run": bool(dry_run), "sheets": {}}
    for key, sid, target_title in targets:
        meta = _single_shot_request(
            "GET",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sid}",
            params={"fields": "properties.title,sheets.properties(sheetId,title)"},
        ).json()
        current_title = (meta.get("properties") or {}).get("title", "")
        offers_props = _resolve_offers_tab_meta(sid)
        offers_title = offers_props["title"]
        rng = urllib.parse.quote(f"{_quote_a1_tab(offers_title)}!A1:ZZ5000", safe="")
        vals = _single_shot_request(
            "GET",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values/{rng}",
            params={"valueRenderOption": "FORMULA"},
        ).json().get("values", [])
        rows_before = len(vals)
        formulas_before = 0
        formulas_after = 0
        updates: List[Dict[str, Any]] = []
        for r_idx, row in enumerate(vals, start=1):
            for c_idx, cell in enumerate(row, start=1):
                if isinstance(cell, str):
                    if cell.startswith("="):
                        formulas_before += 1
                    new_val = cell.replace("https://vorschau.magnet-xs.ch", "https://vorschau.fastsite.ch").replace("WebPilot", "FastSite")
                    if new_val.startswith("="):
                        formulas_after += 1
                    if new_val != cell:
                        updates.append({"range": f"{_quote_a1_tab(offers_title)}!{_col_to_a1(c_idx)}{r_idx}", "values": [[new_val]]})
        assert len(vals) == rows_before
        assert formulas_after >= formulas_before, f"Formula loss detected on {key}: {formulas_after} < {formulas_before}"
        title_change = current_title != target_title
        if not dry_run:
            if updates:
                _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values:batchUpdate", json={"valueInputOption": "USER_ENTERED", "data": updates})
            if title_change:
                _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{sid}:batchUpdate", json={"requests": [{"updateSpreadsheetProperties": {"properties": {"title": target_title}, "fields": "title"}}]})
        report["sheets"][key] = {
            "spreadsheet_id": sid,
            "tab": offers_title,
            "rows_before": rows_before,
            "rows_after": len(vals),
            "formulas_before": formulas_before,
            "formulas_after": formulas_after,
            "changed_cells": len(updates),
            "title_before": current_title,
            "title_after": target_title if (not dry_run and title_change) else current_title,
            "title_change_planned": title_change,
        }
    return report


def restore_sheet_backup(sheet_key: str, backup_file: str) -> Dict[str, Any]:
    bpath = Path(backup_file)
    if not bpath.is_file():
        raise RuntimeError(f"Backup-Datei nicht gefunden: {bpath}")
    chk = bpath.parent / "checksums.sha256"
    if not chk.is_file():
        raise RuntimeError(f"checksums.sha256 fehlt in {bpath.parent}")
    chk_lines = [ln for ln in chk.read_text(encoding="utf-8").splitlines() if bpath.name in ln]
    if not chk_lines:
        raise RuntimeError(f"{bpath.name} fehlt in checksums.sha256")
    res = subprocess.run(["sha256sum", "-c", "--ignore-missing", "checksums.sha256"], cwd=str(bpath.parent), capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Backup-Checksumme ungueltig: {res.stdout} {res.stderr}")
    payload = json.loads(bpath.read_text(encoding="utf-8"))
    sid = payload["spreadsheetId"]
    orig_title = payload.get("title") or ""
    tabs_map = payload.get("tabs") or {}
    target_tab_name = OFFERS_TAB_TITLE if OFFERS_TAB_TITLE in tabs_map else LEGACY_TAB_TITLE
    rows = tabs_map.get(target_tab_name)
    if not rows:
        raise RuntimeError(f"Weder {OFFERS_TAB_TITLE!r} noch {LEGACY_TAB_TITLE!r} im Backup {bpath}")
    props = _resolve_offers_tab_meta(sid)
    if props["title"] != target_tab_name:
        _single_shot_request(
            "POST",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sid}:batchUpdate",
            json={"requests": [{"updateSheetProperties": {"properties": {"sheetId": props["sheetId"], "title": target_tab_name}, "fields": "title"}}]},
        )
    rng_cur = urllib.parse.quote(f"{_quote_a1_tab(target_tab_name)}!A1:ZZ5000", safe="")
    cur_vals = _single_shot_request("GET", f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values/{rng_cur}", params={"valueRenderOption": "FORMULA"}).json().get("values", [])
    max_rows = max(len(rows), len(cur_vals))
    max_cols = max((len(r) for r in rows + cur_vals), default=1)
    padded_matrix: List[List[Any]] = []
    for r_i in range(max_rows):
        src_r = list(rows[r_i]) if r_i < len(rows) else []
        if len(src_r) < max_cols:
            src_r.extend([""] * (max_cols - len(src_r)))
        padded_matrix.append(src_r)
    end_col = _col_to_a1(max_cols)
    target_rng = f"{_quote_a1_tab(target_tab_name)}!A1:{end_col}{max_rows}"
    _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values:batchUpdate", json={"valueInputOption": "USER_ENTERED", "data": [{"range": target_rng, "values": padded_matrix}]})
    restored_links_rows = 0
    links_rows = tabs_map.get(LINKS_TAB_TITLE)
    if target_tab_name == OFFERS_TAB_TITLE:
        if not links_rows:
            raise RuntimeError(f"{LINKS_TAB_TITLE!r} fehlt oder ist leer im Backup {bpath}")
    if links_rows:
        links_props = _ensure_links_tab_meta(sid)
        rng_links_cur = urllib.parse.quote(f"{_quote_a1_tab(LINKS_TAB_TITLE)}!A1:ZZ5000", safe="")
        cur_links_vals = _single_shot_request(
            "GET",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values/{rng_links_cur}",
            params={"valueRenderOption": "FORMULA"},
        ).json().get("values", [])
        l_max_rows = max(len(links_rows), len(cur_links_vals))
        l_max_cols = max((len(r) for r in links_rows + cur_links_vals), default=len(LINKS_HEADERS))
        links_padded: List[List[Any]] = []
        for r_i in range(l_max_rows):
            src_r = list(links_rows[r_i]) if r_i < len(links_rows) else []
            if len(src_r) < l_max_cols:
                src_r.extend([""] * (l_max_cols - len(src_r)))
            links_padded.append(src_r)
        l_end_col = _col_to_a1(l_max_cols)
        links_rng = f"{_quote_a1_tab(LINKS_TAB_TITLE)}!A1:{l_end_col}{l_max_rows}"
        _single_shot_request(
            "POST",
            f"https://sheets.googleapis.com/v4/spreadsheets/{sid}/values:batchUpdate",
            json={"valueInputOption": "USER_ENTERED", "data": [{"range": links_rng, "values": links_padded}]},
        )
        apply_links_sheet_formatting(
            sid,
            links_props["sheetId"],
            total_rows=len(links_rows),
            firm_start_row_indices=_compute_firm_start_indices(links_rows),
        )
        restored_links_rows = len(links_rows)
    if orig_title:
        _single_shot_request("POST", f"https://sheets.googleapis.com/v4/spreadsheets/{sid}:batchUpdate", json={"requests": [{"updateSpreadsheetProperties": {"properties": {"title": orig_title}, "fields": "title"}}]})
    if len(rows[0]) == len(OFFERS_HEADERS):
        apply_sheet_formatting(
            sid,
            props["sheetId"],
            target_tab_name,
            total_rows=len(rows),
            spreadsheet_doc_title=orig_title or None,
            is_master=(len(rows[0]) == len(OFFERS_HEADERS)),
        )
    return {
        "ok": True,
        "sheet": sheet_key,
        "spreadsheet_id": sid,
        "restored_tab": target_tab_name,
        "restored_rows": len(rows),
        "restored_links_rows": restored_links_rows,
        "restored_title": orig_title,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="FastSite Google Sheets Sync (2-Tab)")
    parser.add_argument("--init", action="store_true", help="Initialisiert & befuellt beide Google Sheets (Jenny + David Master)")
    parser.add_argument("--sync-david-only", action="store_true", help="Synchronisiert ausschliesslich Davids Master-Sheet (10 Spalten inkl. Spalte D v3.2); Jennys Sheet bleibt unberuehrt")
    parser.add_argument("--sync-jenny-only", action="store_true", help="Synchronisiert ausschliesslich Jennys Partner-Sheet (10 Spalten inkl. Spalte D v3.2); Davids Master-Sheet bleibt unberuehrt")
    parser.add_argument("--verify", action="store_true", help="Prueft beide Tabs (Offerten + Link-Zentrale), Tab-Reihenfolge & Public Access")
    parser.add_argument("--score-report", action="store_true", help="Read-Only Vorher/Nachher-Scoring-Vergleich ueber alle SEED_PROJECTS")
    parser.add_argument("--upsert", action="store_true", help="Fuegt eine Zeile ein oder aktualisiert sie")
    parser.add_argument("--export-backup", action="store_true", help="Exportiert vollstaendige JSON-Dumps (FORMULA) in --out-dir")
    parser.add_argument("--out-dir", type=str, default="", help="Zielverzeichnis fuer --export-backup")
    parser.add_argument("--migrate-fastsite-urls", action="store_true", help="Chirurgische In-Place-Migration auf vorschau.fastsite.ch / FastSite")
    parser.add_argument("--dry-run", action="store_true", help="Nur geplante Aenderungen pruefen ohne Schreibzugriff")
    parser.add_argument("--backup-dir", type=str, default="/home/brainuser/.acp-incident-backups/FASTSITE_SHEETS_2TAB_20261211", help="Verifiziertes Backup-Verzeichnis")
    parser.add_argument("--restore-backup", action="store_true", help="Spielt ein Backup atomar per USER_ENTERED zurueck")
    parser.add_argument("--sheet", type=str, choices=["jenny", "david"], default="jenny", help="Ziel-Sheet fuer --restore-backup")
    parser.add_argument("--backup-file", type=str, default="", help="Pfad zur Backup-JSON fuer --restore-backup")
    parser.add_argument("--slug", type=str, default="", help="Mandanten-Slug")
    parser.add_argument("--company", type=str, default="", help="Firma / Verein")
    parser.add_argument("--v2-url", type=str, default="", help="Zeigeversion (-v2) URL")
    parser.add_argument("--voll-url", type=str, default="", help="Vollversion (-vollversion) URL")
    parser.add_argument("--cockpit-url", type=str, default="", help="Studio Cockpit v4.0 URL")
    parser.add_argument("--source", type=str, default="", help="Ursprungs-Webseite & Kontext")
    parser.add_argument("--partner", type=str, default="Jenny Ettle (JE-MI)", help="Partner")
    parser.add_argument("--status", type=str, default="", help="Status & Datum")
    args = parser.parse_args()

    if args.export_backup:
        if not args.out_dir:
            raise SystemExit("--out-dir ist erforderlich fuer --export-backup")
        print(json.dumps(export_sheets_backup(args.out_dir), indent=2, ensure_ascii=False))
    elif args.migrate_fastsite_urls:
        print(json.dumps(migrate_fastsite_urls(args.backup_dir, dry_run=args.dry_run), indent=2, ensure_ascii=False))
    elif args.restore_backup:
        if not args.backup_file:
            raise SystemExit("--backup-file ist erforderlich fuer --restore-backup")
        print(json.dumps(restore_sheet_backup(args.sheet, args.backup_file), indent=2, ensure_ascii=False))
    elif args.init:
        print(json.dumps(init_and_seed_sheet(), indent=2, ensure_ascii=False))
    elif args.sync_david_only:
        cfg = get_sheet_config()
        david_res = _seed_single_spreadsheet(
            spreadsheet_id=cfg["david_spreadsheet_id"],
            spreadsheet_url=cfg["david_spreadsheet_url"],
            doc_title=DAVID_SPREADSHEET_TITLE,
            owner_filter=None,
        )
        print(json.dumps({"ok": True, "david_master_sheet": david_res, "jenny_partner_sheet": "untouched"}, indent=2, ensure_ascii=False))
    elif args.sync_jenny_only:
        cfg = get_sheet_config()
        jenny_res = _seed_single_spreadsheet(
            spreadsheet_id=cfg["spreadsheet_id"],
            spreadsheet_url=cfg["spreadsheet_url"],
            doc_title=JENNY_SPREADSHEET_TITLE,
            owner_filter="jenny",
        )
        print(json.dumps({"ok": True, "jenny_partner_sheet": jenny_res, "david_master_sheet": "untouched"}, indent=2, ensure_ascii=False))
    elif args.score_report:
        print(json.dumps(build_score_comparison_report(), indent=2, ensure_ascii=False))
    elif args.verify:
        res = verify_sheet()
        print(json.dumps(res, indent=2, ensure_ascii=False))
        if not res.get("ok"):
            raise SystemExit(1)
    elif args.upsert:
        print(json.dumps(upsert_webpilot_sheet_row(
            slug=args.slug,
            company_name=args.company,
            v2_url=args.v2_url,
            vollversion_url=args.voll_url,
            cockpit_url=args.cockpit_url,
            source_context=args.source,
            partner=args.partner,
            status_text=args.status,
        ), indent=2, ensure_ascii=False))
    else:
        res = verify_sheet()
        print(json.dumps(res, indent=2, ensure_ascii=False))
        if not res.get("ok"):
            raise SystemExit(1)
