#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Generator fuer die Hochuli Schlossrued AG (https://www.hochuli-gruppe.ch/) FastSite-Varianten:
1. preview-hochuli-original/    -> 1:1 Original-Uebernahme (Olivetaupe #9C9C8C Links-Sidebar + 5 Spartenfarben + weisser Content)
2. preview-hochuli-modern/      -> 1:1 Struktur & Wiedererkennung + Modern-Tweak (Helles 12-Spalten-Swiss-Grid)
3. preview-hochuli-original-v2/ -> 2-Seiten-Zeigeversion (nur ueber 16-Hex-Hash erreichbar)
4. preview-hochuli-modern-v2/   -> 2-Seiten-Zeigeversion (nur ueber 16-Hex-Hash erreichbar)

Verifizierte Fakten direkt ab Live-https://www.hochuli-gruppe.ch/ & /impressum/ (Stand 2026-12-11):
- Hochuli Schlossrued AG, Hauptstrasse 106, 5044 Schlossrued
- Geschaeftsfuehrer: Martin Hochuli | UID: CHE-109.080.810 | Haftpflicht: Schweizerische Mobiliar G1125-7503
- Tel. +41 62 739 00 20 | Fax 062 739 00 29 | E-Mail: mail@hochuli-gruppe.ch | Notfall Heizung|Sanitaer: +41 79 246 49 63
- Regel-Konformitaet: UI-LAYOUT-2026-V1, LANG-CH-2026-V1 (100 % ss, 0 Em-Dash \u2014), BACKEND-DB-2026-V1, DEPLOY-MAP-2026-V1
"""

from __future__ import annotations

import argparse
import html
import json
import re
import shutil
from pathlib import Path
from PIL import Image

BASE_DIR = Path("/home/brainuser/workspaces/mxs-embed")
SOURCE_IMG_DIR = BASE_DIR / "preview-hochuli" / "images"

# --- Lucide Inline SVGs (100 % Lucide SVG Pflicht, 0 Unicode-Emojis) ---
SVG_PHONE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>'
SVG_MAIL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>'
SVG_ARROW = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
SVG_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
SVG_SHIELD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>'
SVG_SUN = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>'
SVG_HOME = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>'
SVG_CLOCK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>'
SVG_MAP_PIN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>'
SVG_MENU = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="18" y2="18"/></svg>'
SVG_CLOSE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
SVG_SEND = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>'
SVG_USERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>'
SVG_AWARD = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526"/><circle cx="12" cy="8" r="6"/></svg>'

SPARTEN = [
    {
        "id": "holzbau",
        "title": "Holzbau+Bedachung",
        "short": "Holzbau",
        "color": "#E30613",
        "href": "holzbaubedachung.html",
        "lead": "Stefan Hofmann (+41 62 739 00 22) & Roger Hofmann (+41 62 739 00 23)",
        "desc": "Holz-Elementbau aus eigener Werkstatt, Umbauarbeiten, Estrichdämmung, Fassaden, Carports, Dachsanierung, Dachfenster und Dachunterhalt.",
        "img": "images/ref-holzbau-hirschthal.jpg",
    },
    {
        "id": "spengler",
        "title": "Spengler+Flachdach",
        "short": "Spengler",
        "color": "#F39200",
        "href": "spenglerflachdach.html",
        "lead": "Alex Kirchhofer & Moses Fricker (+41 62 739 00 25)",
        "desc": "Präzisionsarbeiten an Dachrinnen, Fallrohren, Metalldächern, Kaminen, Lukarnen, PREFA-Blechfassaden sowie langlebigen Flachdächern.",
        "img": "images/ref-spengler-schoeftland.jpg",
    },
    {
        "id": "sanitaer",
        "title": "Sanitär+Heizung",
        "short": "Sanitär",
        "color": "#009FE3",
        "href": "sanitaerheizung.html",
        "lead": "Thomas Bertschi (+41 62 739 11 46) & Roland Wüthrich (+41 62 739 11 65)",
        "desc": "Sanitär- und Heizungsanlagen von A bis Z, Badsanierungen, Wärmepumpen sowie 24h-Pikett ausserh. Öffnungszeiten unter +41 79 246 49 63.",
        "img": "images/ref-heizung-waermepumpe.jpg",
    },
    {
        "id": "planung",
        "title": "Planung",
        "short": "Planung",
        "color": "#009640",
        "href": "planung.html",
        "lead": "Claudia Hauri (+41 62 739 11 41) & Dominik Felber (+41 62 739 11 42)",
        "desc": "Entwurf, Architektur & Visualisierung, Prüfung der Gesetzesgrundlage, Baubewilligung, Offerten, Devisierung und Gesamtbauleitung.",
        "img": "images/ref-planung-architektur.jpg",
    },
    {
        "id": "photovoltaik",
        "title": "Photovoltaik",
        "short": "Solar",
        "color": "#94A300",
        "swatch": "#C8D400",
        "href": "photovoltaik.html",
        "lead": "Michael Zubler (+41 62 739 00 29) & Roger Hofmann (+41 62 739 00 23)",
        "desc": "Eigener Solarstrom vom eigenen Dach: Aufdach- und Indach-Photovoltaikanlagen, Batteriespeicher, Förderabklärung und Dachintegration.",
        "img": "images/ref-pv-luftaufnahme.jpg",
    },
]

AKTUELL_POSTS = [
    {
        "date": "10. Dezember 2026",
        "title": "Weihnachtsferien",
        "text": "Unser Betrieb bleibt vom 21. Dezember 2026 bis und mit 1. Januar 2027 geschlossen. Ab Montag, 4. Januar 2027, sind wir wieder wie gewohnt für Sie da.",
        "img": "images/social-jubilaeum-mario.jpg",
        "href": "kontakt.html",
    },
    {
        "date": "17. November 2026",
        "title": "Ein Tag mit Holz, ein Blick in die Zukunft",
        "text": "Zukunftstag 2026 vom Wald über die Sägerei bis in unsere Werkstatt: Jugendliche erlebten bei der Ruedersäge AG, beim Forstbetrieb Suhrental Ruedertal und in Schlossrued den Weg des Holzes.",
        "img": "images/social-ausbildungstag.jpg",
        "href": "holzbaubedachung.html",
    },
    {
        "date": "24. Oktober 2026",
        "title": "Handwerk hautnah erleben",
        "text": "Am Ausbildungstag in Schöftland erhielten Schülerinnen und Schüler praxisnahe Einblicke in unsere Lehrberufe Zimmermann EFZ, Spengler EFZ und Zeichner EFZ.",
        "img": "images/social-unsere-lernenden.jpg",
        "href": "karriere.html",
    },
    {
        "date": "12. September 2026",
        "title": "Nachwuchs fürs Handwerk begeistern",
        "text": "Am Lehrstellenparcours in Schöftland zeigten unsere Ausbildner und 14 Lernenden die Vielseitigkeit unserer Berufe und luden zu Schnupperlehren in Schlossrued ein.",
        "img": "images/social-lehrstellenparcours.jpg",
        "href": "karriere.html",
    },
]

HISTORY_MILESTONES = [
    ("01. Januar 2025", "Eingliederung der K. Schaffner AG in die Hochuli Gruppe."),
    ("01. September 2024", "Abspaltung der Betriebsimmobilien in die Redama AG."),
    ("19. September 2023", "Kauf der Beteiligung an F. Hubmann GmbH, Kölliken durch Martin Hochuli."),
    ("12. September 2023", "Aufbau der eigenen Sparte Photovoltaik."),
    ("30. April 2021", "Bau der Werk- und Mietobjekte «Workboxes» in Schlossrued."),
    ("29. April 2021", "Aufbau der Sparte Sanitär+Heizung mit eigenem 24h-Pikett."),
    ("28. April 2021", "Änderung des Firmennamens auf «Hochuli Schlossrued AG» inklusive neuem Markenzeichen."),
    ("28. April 2020", "Ausbau der eigenen Sparte «Planung» für Architektur und Bauleitung."),
    ("28. April 2013", "Aufbau der eigenen Spenglerei und Spengler+Flachdach-Kompetenz."),
    ("Seit 1934", "Traditionsreiches Familienunternehmen im Suhrental in 3. Generation."),
]

TEAM_MEMBERS = [
    ("Geschäftsleitung & Administration", "Martin Hochuli", "Inhaber | Geschäftsführer (3. Generation)", "+41 62 739 00 21", "images/martin-hochuli.jpg"),
    ("Geschäftsleitung & Administration", "Jacqueline Kunz", "Leiterin Finanzen | Personal", "+41 62 739 11 40", "images/jacqueline-kunz.jpg"),
    ("Geschäftsleitung & Administration", "Jenny Ettle", "Marketing & Kommunikation", "+41 62 739 00 27", "images/jenny-ettle.jpg"),
    ("Holzbau+Bedachung", "Stefan Hofmann", "Dipl. Holzbau-Bauführer HF · Leiter Holzbau", "+41 62 739 00 22", "images/stefan-hofmann.jpg"),
    ("Holzbau+Bedachung", "Roger Hofmann", "Eidg. dipl. Holzbau-Meister + Energieberater Gebäude · Stv. Leiter Holzbau", "+41 62 739 00 23", "images/roger-hofmann.jpg"),
    ("Holzbau+Bedachung", "Samuel Bühler", "Holzbau-Vorarbeiter eidg. FA · AVOR & Lernende", "+41 62 739 11 48", "images/samuel-buehler.jpg"),
    ("Holzbau+Bedachung", "Christian Hunziker", "Service | Dachfenster & Gebäudehülle", "+41 62 739 00 24", "images/christian-hunziker.jpg"),
    ("Spengler+Flachdach", "Alex Kirchhofer", "Spenglerpolier mit eidg. FA · Leiter Spenglerei", "+41 62 739 00 25", "images/alex-kirchhofer.jpg"),
    ("Spengler+Flachdach", "Moses Fricker", "Spenglerpolier mit eidg. FA · Stv. Leiter Spenglerei", "+41 62 739 00 25", "images/moses-fricker.jpg"),
    ("Sanitär+Heizung", "Thomas Bertschi", "Eidg. dipl. Sanitärmeister · Leiter Sanitär+Heizung", "+41 62 739 11 46", "images/thomas-bertschi.jpg"),
    ("Sanitär+Heizung", "Roland Wüthrich", "Projektleiter Energie & Wärmepumpen", "+41 62 739 11 65", "images/roland-wuethrich.jpg"),
    ("Sanitär+Heizung", "Monika Schaffner", "Technische Administration Sanitär | Heizung", "+41 62 723 72 22", "images/monika-schaffner.jpg"),
    ("Planung", "Claudia Hauri", "Leiterin Planung · Architektur & Baurecht", "+41 62 739 11 41", "images/claudia-hauri.jpg"),
    ("Planung", "Dominik Felber", "Dipl. Holztechniker HF · Planung & Bauleitung", "+41 62 739 11 42", "images/dominik-felber.jpg"),
    ("Planung", "Thomas Ettle", "Dipl. Bauführer SBA · Planung & Bauleitung", "+41 62 739 11 45", "images/thomas-ettle.jpg"),
    ("Photovoltaik", "Michael Zubler", "Projektleiter Photovoltaik & Speicher", "+41 62 739 00 29", "images/michael-zubler.jpg"),
]

REFERENCES = [
    ("Holzbau+Bedachung", "Wiederaufbau Hochstudhaus Hirschthal", "Hirschthal AG", "Traditionelle Zimmermannskunst verbunden mit zeitgemässer Wärmedämmung und Holz-Elementbau.", "images/ref-holzbau-hirschthal.jpg"),
    ("Holzbau+Bedachung", "Modernisierung historisches Webhäuschen", "Schmiedrued AG", "Behutsame Sanierung der historischen Holzstruktur mit minimalen Schnittstellen aus einer Hand.", "images/ref-holzbau-webhaeuschen.jpg"),
    ("Spengler+Flachdach", "Pyramide Schöftland Spenglerarbeit", "Schöftland AG", "Massgefertigte Blechabschlüsse und präzise Spengler-Ausführung aus unserer eigenen Werkstatt.", "images/ref-spengler-schoeftland.jpg"),
    ("Spengler+Flachdach", "PREFA Blechfassade & Dachsanierung", "Suhrental AG", "Wetterfeste Metallverkleidung für langfristige Gebäudesicherheit und klare Architektur.", "images/ref-spengler-prefa.jpg"),
    ("Sanitär+Heizung", "Badumbau komplett aus einer Hand", "Reitnau AG", "Durchgehende Sanitärinstallation und Koordination von der Planung bis zur Übergabe.", "images/ref-sanitaer-badumbau.jpg"),
    ("Sanitär+Heizung", "Heizungs-Ersatz & Wärmepumpe", "Schlossrued AG", "Effiziente Wärmeversorgung auf dem neuesten Stand inklusive pikettbereiter Betreuung.", "images/ref-heizung-waermepumpe.jpg"),
    ("Planung", "Planung & Gesamtsanierung", "Reitnau AG", "Von der ersten Idee über Bewilligung und Devisierung bis zur fertigen Schlüsselübergabe.", "images/ref-planung-architektur.jpg"),
    ("Planung", "Wohnraumerweiterung & Aufstockung", "Gränichen AG", "Durchdachte Holzbau-Aufstockung mit klarem Kosten- und Terminplan.", "images/ref-planung-aufstockung.jpg"),
    ("Photovoltaik", "Indach-Photovoltaikanlage mit Dachsanierung", "Suhrental AG", "Dachhaut und Solarstromproduktion kombiniert in einem Arbeitsgang montiert.", "images/ref-pv-luftaufnahme.jpg"),
    ("Photovoltaik", "Photovoltaik-Anlage mit Batteriespeicher", "Aarau AG", "Optimierter Eigenverbrauch durch präzise dimensionierte Solar- und Speichertechnik.", "images/ref-pv-speicher.jpg"),
]

CAREER_ROLES = [
    ("Zimmermann / Zimmerin EFZ", "Holzbau+Bedachung", "100 % · Schlossrued AG", "Präzise Elementfertigung in unserer Werkstatt sowie vielseitige Aufrichte-, Umbau- und Dachsanierungsprojekte im Suhrental."),
    ("Spengler / Spenglerin EFZ", "Spengler+Flachdach", "100 % · Schlossrued AG", "Anspruchsvolle Spenglerarbeiten, Blechfassaden und Flachdachabdichtungen in enger Zusammenarbeit mit unserem Holzbau-Team."),
    ("Sanitär- / Heizungsinstallateur:in EFZ", "Sanitär+Heizung", "100 % · Schlossrued AG", "Moderne Wärmepumpen, Umbauten und abwechslungsreiche Serviceeinsätze mit starkem Teamrückhalt."),
    ("Lehrstellen 2027 (Zimmermann, Spengler, Sanitär, Zeichner EFZ)", "Ausbildung · 14 Lernende", "Schlossrued AG", "Praxisnahe Berufsbildung in 3. Generation mit persönlicher Begleitung, Schnuppertagen und klaren Perspektiven."),
]

V2_REQUIRED_IMAGES = [
    "hochuli-gruppe-schlossrued-ag.svg",
    "logo.svg",
    "logo.png",
    "hero-poster.jpg",
    "team-hauptfoto.jpg",
    "martin-hochuli.jpg",
    "social-jubilaeum-mario.jpg",
    "social-ausbildungstag.jpg",
    "social-unsere-lernenden.jpg",
    "social-lehrstellenparcours.jpg",
    "ref-holzbau-hirschthal.jpg",
    "ref-spengler-schoeftland.jpg",
    "ref-heizung-waermepumpe.jpg",
    "ref-planung-architektur.jpg",
    "ref-pv-luftaufnahme.jpg",
]

FULL_NAV = [
    ("index.html", "Home", None),
    ("ueber-uns.html", "Über uns", None),
    ("holzbaubedachung.html", "Holzbau+Bedachung", "#E30613"),
    ("spenglerflachdach.html", "Spengler+Flachdach", "#F39200"),
    ("sanitaerheizung.html", "Sanitär+Heizung", "#009FE3"),
    ("planung.html", "Planung", "#009640"),
    ("photovoltaik.html", "Photovoltaik", "#C8D400"),
    ("referenzen.html", "Referenzen", None),
    ("karriere.html", "Karriere", None),
    ("kontakt.html", "Kontakt", None),
]

MODERN_TOP_NAV = [
    ("ueber-uns.html", "Über uns"),
    ("holzbaubedachung.html", "Holzbau"),
    ("spenglerflachdach.html", "Spengler"),
    ("sanitaerheizung.html", "Sanitär"),
    ("planung.html", "Planung"),
    ("photovoltaik.html", "Solar"),
    ("referenzen.html", "Referenzen"),
]

V2_NAV = [
    ("index.html", "Startseite", None),
    ("holzbaubedachung.html", "Holzbau+Bedachung", "#E30613"),
    ("spenglerflachdach.html", "Spengler+Flachdach", "#F39200"),
    ("sanitaerheizung.html", "Sanitär+Heizung", "#009FE3"),
    ("planung.html", "Planung", "#009640"),
    ("photovoltaik.html", "Photovoltaik", "#C8D400"),
    ("referenzen.html", "Referenzen", None),
    ("kontakt.html", "Kontakt", None),
]

IMG_DIMS: dict[str, tuple[int, int]] = {}


def esc(s: str) -> str:
    return html.escape(str(s), quote=True)


def sanitize_ch(text: str) -> str:
    out = str(text or "")
    out = out.replace("\u00df", "ss")
    out = re.sub(r"(?<!\.)\u2014", "\u2013", out)
    return out


def get_img_dims(rel_img: str) -> tuple[int, int]:
    if rel_img in IMG_DIMS:
        return IMG_DIMS[rel_img]
    if rel_img.lower().endswith(".svg"):
        IMG_DIMS[rel_img] = (280, 68)
        return (280, 68)
    p = SOURCE_IMG_DIR / rel_img.replace("images/", "")
    if p.exists():
        try:
            with Image.open(p) as im:
                IMG_DIMS[rel_img] = im.size
                return im.size
        except Exception:
            pass
    return (1200, 720)


def img_tag(rel_img: str, alt: str, cls: str = "", slot: str = "", hero: bool = False) -> str:
    w, h = get_img_dims(rel_img)
    attrs = [f'src="{esc(rel_img)}"', f'alt="{esc(sanitize_ch(alt))}"', f'width="{w}"', f'height="{h}"']
    if cls:
        attrs.append(f'class="{esc(cls)}"')
    if slot:
        attrs.append(f'data-slot="{esc(slot)}"')
    if hero:
        attrs.append('fetchpriority="high"')
    else:
        attrs.append('loading="lazy"')
    return "<img " + " ".join(attrs) + ">"


def load_hochuli_v2_hash_slugs() -> dict[str, str]:
    map_path = BASE_DIR / "functions" / "lib" / "preview_access_map.js"
    txt = map_path.read_text(encoding="utf-8")
    out: dict[str, str] = {}
    for m in re.finditer(r"'(hochuli-(?:original|modern)-v2-[a-f0-9]+)'", txt):
        slug = m.group(1)
        if "-original-v2-" in slug:
            out["original"] = slug
        elif "-modern-v2-" in slug:
            out["modern"] = slug
    if "original" not in out or "modern" not in out:
        raise RuntimeError("Konnte Hochuli -v2 Hash-Slugs nicht aus functions/lib/preview_access_map.js lesen!")
    return out


def self_hosted_fonts_css() -> str:
    return """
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
"""


def build_common_css(mode: str) -> str:
    is_orig = mode == "original"
    return self_hosted_fonts_css() + f"""
    *, *::before, *::after {{ box-sizing: border-box; }}
    html {{
      font-size: 16px;
      scroll-behavior: smooth;
      overflow-x: clip;
      scrollbar-color: #9C9C8C #F5F5F2;
    }}
    :root {{
      --bg-page: {'#FFFFFF' if is_orig else '#FAFAF8'};
      --bg-card: #FFFFFF;
      --bg-soft: {'#F3F4F0' if is_orig else '#F1F0EB'};
      --sidebar-bg: #9C9C8C;
      --ink: #212423;
      --muted: #525754;
      --border: #E2E4DE;
      --accent: #B85D19;
      --accent-dark: #93460F;
      --radius-sm: 4px;
      --radius-md: 8px;
      --font-head: 'Plus Jakarta Sans', sans-serif;
      --font-body: 'Inter', sans-serif;
    }}
    body {{
      margin: 0;
      background: var(--bg-page);
      color: var(--ink);
      font-family: var(--font-body);
      line-height: 1.6;
      caret-color: var(--accent);
      font-variant-numeric: tabular-nums;
      overflow-x: clip;
    }}
    ::selection {{ background: #B85D19; color: #FFFFFF; }}
    a {{ color: inherit; text-underline-offset: 3px; }}
    a:focus-visible, button:focus-visible, input:focus-visible, select:focus-visible, textarea:focus-visible {{
      outline: 2px solid var(--accent);
      outline-offset: 2px;
    }}
    img {{ max-width: 100%; height: auto; display: block; }}
    h1, h2, h3, h4 {{
      font-family: var(--font-head);
      color: #1A1D1B;
      line-height: 1.2;
      margin: 0 0 12px;
      font-weight: 700;
    }}
    h1 {{ font-size: clamp(1.75rem, 2.8vw, 2.5rem); letter-spacing: -0.02em; }}
    h2 {{ font-size: clamp(1.35rem, 2vw, 1.85rem); letter-spacing: -0.01em; }}
    h3 {{ font-size: 1.125rem; }}
    p {{ margin: 0 0 14px; color: var(--muted); }}

    .kicker {{
      display: block;
      font-family: var(--font-head);
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--accent-dark);
      margin-bottom: 8px;
      text-align: left;
    }}
    .sparten-dot {{
      display: inline-block;
      width: 10px;
      height: 10px;
      flex-shrink: 0;
      border-radius: 0px;
    }}
    .container {{
      width: 100%;
      max-width: 1120px;
      margin: 0 auto;
      padding: 0 24px;
    }}
    .btn {{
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
    }}
    .btn-primary {{
      background: #1E2421;
      color: #FFFFFF;
      border-color: #1E2421;
    }}
    .btn-primary:hover {{ background: #B85D19; border-color: #B85D19; }}
    .btn-outline {{
      background: #FFFFFF;
      color: #1E2421;
      border-color: #B8BEB8;
    }}
    .btn-outline:hover {{ background: #F3F4F0; border-color: #1E2421; }}
    .btn:disabled {{ opacity: 0.55; cursor: not-allowed; }}

    /* Top 5-color Sparten Strip */
    .sparten-ribbon {{
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      height: 4px;
      width: 100%;
    }}

    /* Layout Shell */
    .orig-shell {{
      display: grid;
      grid-template-columns: 256px minmax(0, 1fr);
      min-height: 100vh;
    }}
    .orig-sidebar {{
      background: var(--sidebar-bg);
      color: #1E211F;
      padding: 28px 20px;
      display: flex;
      flex-direction: column;
      gap: 24px;
      position: sticky;
      top: 0;
      height: 100vh;
      overflow-y: auto;
    }}
    .orig-sidebar-nav {{
      display: flex;
      flex-direction: column;
      gap: 4px;
    }}
    .orig-nav-link {{
      display: flex;
      align-items: center;
      gap: 9px;
      padding: 7px 10px;
      border-radius: var(--radius-sm);
      font-size: 0.90rem;
      font-weight: 600;
      color: #181A19;
      text-decoration: none;
      transition: background-color 0.14s ease;
    }}
    .orig-nav-link:hover, .orig-nav-link.is-active {{
      background: rgba(255, 255, 255, 0.34);
      color: #111312;
    }}
    .orig-sidebar-box {{
      border-top: 1px solid rgba(24, 26, 25, 0.18);
      padding-top: 14px;
      font-size: 0.83rem;
      line-height: 1.5;
      color: #181A19;
    }}
    .orig-sidebar-box strong {{ display: block; margin-bottom: 4px; color: #111312; }}
    .orig-main {{
      min-width: 0;
      display: flex;
      flex-direction: column;
    }}
    .orig-top-brand {{
      padding: 22px 36px 16px;
      border-bottom: 1px solid var(--border);
      background: #FFFFFF;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 20px;
      flex-wrap: wrap;
    }}
    .orig-sparten-legend {{
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #212423;
    }}
    .orig-sparten-legend a {{
      display: inline-flex;
      align-items: center;
      gap: 6px;
      text-decoration: none;
    }}
    .orig-content {{
      padding: 28px 36px 56px;
      max-width: 1080px;
      width: 100%;
    }}

    /* Modern Header */
    .mod-header {{
      background: #FFFFFF;
      border-bottom: 1px solid var(--border);
      position: sticky;
      top: 0;
      z-index: 40;
    }}
    .mod-header-inner {{
      max-width: 1120px;
      margin: 0 auto;
      padding: 12px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      min-height: 70px;
    }}
    .brand-link {{
      display: inline-flex;
      align-items: center;
      gap: 10px;
      text-decoration: none;
      flex-shrink: 0;
    }}
    .brand-logo-img {{
      height: 44px;
      width: auto;
      max-width: 210px;
      object-fit: contain;
    }}
    .mod-nav {{
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: nowrap;
    }}
    .mod-nav a {{
      font-size: 0.88rem;
      font-weight: 600;
      color: #262B28;
      text-decoration: none;
      white-space: nowrap;
      padding: 6px 2px;
      border-bottom: 2px solid transparent;
    }}
    .mod-nav a:hover, .mod-nav a.is-active {{
      color: #111312;
      border-bottom-color: var(--accent);
    }}
    .mob-menu-btn {{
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
    }}
    .mob-header-bar {{
      display: none;
      background: #FFFFFF;
      border-bottom: 1px solid var(--border);
      padding: 10px 16px;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      position: sticky;
      top: 0;
      z-index: 45;
    }}
    .mob-drawer {{
      display: none;
      background: #F5F5F2;
      border-bottom: 1px solid var(--border);
      padding: 16px;
      flex-direction: column;
      gap: 6px;
    }}
    .mob-drawer.is-open {{ display: flex; }}
    .mob-drawer a {{
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 44px;
      padding: 8px 12px;
      border-radius: var(--radius-md);
      background: #FFFFFF;
      border: 1px solid var(--border);
      font-weight: 600;
      text-decoration: none;
      color: #1E2421;
    }}

    /* Grids & Cards (Strict S-15, S-23, S-34 Alignment) */
    .hero-banner-img {{
      width: 100%;
      aspect-ratio: 16 / 8;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
    }}
    .split-hero {{
      display: grid;
      grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
      gap: 32px;
      align-items: stretch;
      padding: 40px 0;
    }}
    .split-hero-left {{
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 20px;
    }}
    .split-hero-right {{
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 14px;
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 16px;
    }}
    .split-hero-right .hero-banner-img {{
      flex: 1;
      min-height: 280px;
      aspect-ratio: auto;
      object-fit: cover;
    }}
    .hero-metrics {{
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }}
    .metric-tile {{
      background: var(--bg-soft);
      border: 1px solid var(--border);
      border-radius: var(--radius-sm);
      padding: 12px;
    }}
    .metric-val {{
      font-family: var(--font-head);
      font-size: 1.2rem;
      font-weight: 800;
      color: #1A1D1B;
    }}
    .metric-lbl {{
      font-size: 0.78rem;
      color: var(--muted);
    }}

    .cards-grid-3 {{
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
      align-items: stretch;
    }}
    .cards-grid-2 {{
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 20px;
      align-items: stretch;
    }}
    .card {{
      background: var(--bg-card);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      min-width: 0;
    }}
    .card-media {{
      width: 100%;
      aspect-ratio: 16 / 10;
      object-fit: cover;
      border-radius: var(--radius-sm);
      margin-bottom: 4px;
    }}
    .card-cta-wrap {{
      margin-top: auto;
      padding-top: 8px;
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
    }}
    .aktuell-row {{
      display: grid;
      grid-template-columns: 220px minmax(0, 1fr);
      gap: 20px;
      padding: 20px 0;
      border-bottom: 1px solid var(--border);
      align-items: start;
    }}
    .aktuell-img {{
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      border-radius: var(--radius-sm);
      border: 1px solid var(--border);
    }}
    .feedback-bar {{
      background: #F5F5F2;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      margin: 28px 0;
      display: grid;
      grid-template-columns: repeat(6, minmax(0, 1fr));
      gap: 12px;
      text-align: center;
    }}
    .fb-item strong {{
      display: block;
      font-family: var(--font-head);
      font-size: 1.35rem;
      color: #1A1D1B;
    }}
    .fb-item span {{
      font-size: 0.78rem;
      color: var(--muted);
    }}

    /* Footer */
    .site-footer {{
      background: #F0F1EC;
      border-top: 1px solid var(--border);
      padding: 40px 0 28px;
      margin-top: auto;
    }}
    .footer-grid {{
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 28px;
    }}
    .footer-links {{
      display: flex;
      flex-direction: column;
      gap: 6px;
      font-size: 0.9rem;
    }}
    .footer-links a {{
      text-decoration: none;
      color: #252927;
    }}
    .footer-links a:hover {{ text-decoration: underline; }}
    .footer-bottom {{
      margin-top: 28px;
      padding-top: 16px;
      border-top: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 0.83rem;
      color: var(--muted);
    }}

    /* 3-Schritt Smart-Anfrage */
    .wizard-box {{
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 24px;
    }}
    .wizard-steps-bar {{
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
      margin-bottom: 20px;
    }}
    .wizard-step-pill {{
      padding: 8px 10px;
      font-size: 0.82rem;
      font-weight: 600;
      border-radius: var(--radius-sm);
      background: var(--bg-soft);
      color: var(--muted);
      border: 1px solid var(--border);
      text-align: center;
    }}
    .wizard-step-pill.active {{
      background: #1E2421;
      color: #FFFFFF;
      border-color: #1E2421;
    }}
    .wizard-pane {{ display: none; flex-direction: column; gap: 14px; }}
    .wizard-pane.active {{ display: flex; }}
    .field-grid-2 {{
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }}
    .field-label {{
      display: block;
      font-size: 0.84rem;
      font-weight: 600;
      margin-bottom: 5px;
      color: var(--ink);
    }}
    .field-ctrl {{
      width: 100%;
      min-height: 44px;
      padding: 10px 12px;
      border: 1px solid #C5C9C2;
      border-radius: var(--radius-md);
      font-family: var(--font-body);
      font-size: 16px;
      color: var(--ink);
      background: #FFFFFF;
    }}
    .field-ctrl:user-invalid {{ border-color: #B91C1C; }}
    .topic-choices {{
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
    }}
    .topic-choice-btn {{
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 48px;
      padding: 10px 14px;
      border-radius: var(--radius-md);
      border: 1px solid #C5C9C2;
      background: #FFFFFF;
      color: var(--ink);
      font-weight: 600;
      font-size: 0.90rem;
      cursor: pointer;
      text-align: left;
    }}
    .topic-choice-btn.is-selected {{
      border-color: #B85D19;
      background: #FDF4EE;
    }}
    .form-feedback {{
      display: none;
      padding: 12px 14px;
      border-radius: var(--radius-md);
      font-size: 0.9rem;
      font-weight: 600;
    }}
    .form-feedback.ok {{
      display: block;
      background: #ECFDF5;
      color: #065F46;
      border: 1px solid #6EE7B7;
    }}
    .form-feedback.err {{
      display: block;
      background: #FEF2F2;
      color: #991B1B;
      border: 1px solid #FCA5A5;
    }}

    /* v2 Blueprint & Modals */
    .v2-scope-box {{
      background: #F5F5F2;
      border: 1px solid #CFD4CC;
      border-left: 4px solid #B85D19;
      border-radius: var(--radius-md);
      padding: 20px;
      margin: 28px 0;
    }}
    .v2-modal-backdrop {{
      position: fixed;
      inset: 0;
      background: rgba(17, 19, 18, 0.65);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 90;
    }}
    .v2-modal-backdrop.is-open {{ display: flex; }}
    .v2-modal-card {{
      width: 100%;
      max-width: 560px;
      background: #FFFFFF;
      border-radius: var(--radius-md);
      border: 1px solid var(--border);
      padding: 24px;
      max-height: 88vh;
      overflow-y: auto;
    }}
    .team-grid {{
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
      align-items: stretch;
    }}
    .team-avatar {{
      width: 100%;
      aspect-ratio: 1 / 1;
      object-fit: cover;
      border-radius: var(--radius-sm);
    }}
    .partner-bar {{
      margin-top: 20px;
      padding: 12px 16px;
      background: #FFFFFF;
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      font-size: 0.84rem;
      color: var(--muted);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      flex-wrap: wrap;
    }}

    @media (max-width: 1024px) {{
      .split-hero-right .hero-banner-img {{ aspect-ratio: 16 / 9; min-height: 200px; }}
      .orig-shell {{ grid-template-columns: 1fr; }}
      .orig-sidebar, .orig-top-brand {{ display: none; }}
      .mod-nav, .mod-cta-desktop {{ display: none; }}
      .mob-header-bar, .mob-menu-btn {{ display: flex; }}
      .orig-content {{ padding: 20px 16px 40px; }}
      .split-hero {{ grid-template-columns: 1fr; padding: 24px 0; }}
      .cards-grid-3, .team-grid {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
      .feedback-bar {{ grid-template-columns: repeat(3, minmax(0, 1fr)); }}
      .footer-grid {{ grid-template-columns: 1fr; gap: 20px; }}
    }}
    @media (max-width: 768px) {{
      .btn {{ white-space: normal; text-align: center; line-height: 1.3; height: auto; }}
      .footer-links {{ gap: 2px; }}
      .footer-links a {{ display: flex; align-items: center; min-height: 36px; padding: 6px 0; }}
      .footer-grid p a,
      .cards-grid-2 .card p a,
      .footer-bottom a {{
        display: inline-flex;
        align-items: center;
        min-height: 36px;
        min-width: 44px;
        padding: 6px 4px;
      }}
    }}
    @media (max-width: 640px) {{
      .cards-grid-3, .cards-grid-2, .team-grid, .field-grid-2, .topic-choices, .aktuell-row {{
        grid-template-columns: 1fr;
      }}
      .feedback-bar {{ grid-template-columns: repeat(2, minmax(0, 1fr)); }}
      .wizard-steps-bar {{ grid-template-columns: 1fr; }}
    }}
"""


def render_sparten_ribbon() -> str:
    bars = "".join(
        f'<span style="background:{s.get("swatch", s["color"])};display:block;"></span>'
        for s in SPARTEN
    )
    return f'<div class="sparten-ribbon" aria-hidden="true">{bars}</div>'


def _v2_link_attrs(href: str, variant_kind: str) -> str:
    if variant_kind == "v2" and href not in ("index.html", "kontakt.html"):
        return f'href="javascript:void(0)" data-v2-blocked="{esc(href)}" onclick="return wpOpenV2Topic(this)"'
    return f'href="{esc(href)}"'


def render_navigation_chrome(active_page: str, mode: str, variant_kind: str) -> tuple[str, str]:
    nav_items = V2_NAV if variant_kind == "v2" else FULL_NAV
    drawer_links = []
    for href, label, dot_col in nav_items:
        cls = "is-active" if href == active_page else ""
        dot = f'<span class="sparten-dot" style="background:{dot_col};"></span>' if dot_col else ""
        attrs = _v2_link_attrs(href, variant_kind)
        drawer_links.append(f'<a {attrs} class="{cls}">{dot}<span>{esc(label)}</span></a>')
    drawer_html = f'<nav id="wpMobDrawer" class="mob-drawer" aria-label="Mobile Navigation">{"".join(drawer_links)}</nav>'

    if mode == "original":
        sb_links = []
        for href, label, dot_col in nav_items:
            cls = "orig-nav-link is-active" if href == active_page else "orig-nav-link"
            dot = f'<span class="sparten-dot" style="background:{dot_col};"></span>' if dot_col else ""
            attrs = _v2_link_attrs(href, variant_kind)
            sb_links.append(f'<a {attrs} class="{cls}">{dot}<span>{esc(label)}</span></a>')
        sidebar = f"""
        <aside class="orig-sidebar" aria-label="Hochuli Hauptnavigation">
          <nav class="orig-sidebar-nav">
            {''.join(sb_links)}
          </nav>
          <div class="orig-sidebar-box">
            <strong>Notfall Heizung | Sanitär</strong>
            ausserh. Öffnungszeiten:<br>
            <a href="tel:+41792464963">+41 79 246 49 63</a>
          </div>
          <div class="orig-sidebar-box">
            <strong>Kontakt</strong>
            <a href="tel:+41627390020">+41 62 739 00 20</a><br>
            <a href="mailto:mail@hochuli-gruppe.ch">mail@hochuli-gruppe.ch</a>
          </div>
        </aside>"""

        mob_hdr = f"""
        <header class="mob-header-bar">
          <a href="index.html" class="brand-link">
            {img_tag('images/hochuli-gruppe-schlossrued-ag.svg', 'Hochuli Schlossrued AG', cls='brand-logo-img')}
          </a>
          <button type="button" id="wpMobToggle" class="mob-menu-btn" aria-expanded="false" aria-controls="wpMobDrawer" onclick="wpToggleMobileMenu()" aria-label="Menü öffnen">
            {SVG_MENU}
          </button>
        </header>
        {drawer_html}"""

        legend = "".join(
            f'<a {_v2_link_attrs(s["href"], variant_kind)}><span class="sparten-dot" style="background:{s.get("swatch", s["color"])};"></span><span>{esc(s["title"])}</span></a>'
            for s in SPARTEN
        )
        top_brand = f"""
        <div class="orig-top-brand">
          <a href="index.html" class="brand-link">
            {img_tag('images/hochuli-gruppe-schlossrued-ag.svg', 'Hochuli Bauen im Vertrauen', cls='brand-logo-img')}
          </a>
          <div class="orig-sparten-legend">{legend}</div>
        </div>"""
        return sidebar, mob_hdr + top_brand

    # Modern header
    mod_links = []
    m_items = [("index.html", "Home"), *MODERN_TOP_NAV] if variant_kind != "v2" else [("index.html", "Start"), ("holzbaubedachung.html", "Holzbau"), ("spenglerflachdach.html", "Spengler"), ("sanitaerheizung.html", "Sanitär"), ("planung.html", "Planung"), ("photovoltaik.html", "Solar")]
    for href, label in m_items:
        cls = "is-active" if href == active_page else ""
        attrs = _v2_link_attrs(href, variant_kind)
        mod_links.append(f'<a {attrs} class="{cls}">{esc(label)}</a>')
    header = f"""
    {render_sparten_ribbon()}
    <header class="mod-header">
      <div class="mod-header-inner">
        <a href="index.html" class="brand-link">
          {img_tag('images/hochuli-gruppe-schlossrued-ag.svg', 'Hochuli Schlossrued AG', cls='brand-logo-img')}
        </a>
        <nav class="mod-nav" aria-label="Hauptnavigation">
          {''.join(mod_links)}
        </nav>
        <div style="display:flex;align-items:center;gap:10px;">
          <a href="kontakt.html" class="btn btn-primary mod-cta-desktop">Offerte anfragen</a>
          <button type="button" id="wpMobToggle" class="mob-menu-btn" aria-expanded="false" aria-controls="wpMobDrawer" onclick="wpToggleMobileMenu()" aria-label="Menü öffnen">
            {SVG_MENU}
          </button>
        </div>
      </div>
    </header>
    {drawer_html}"""
    return "", header


def render_footer(variant_kind: str) -> str:
    legal_attrs_imp = 'href="javascript:void(0)" onclick="return wpOpenV2Legal(\'impressum\')"' if variant_kind == "v2" else 'href="impressum.html"'
    legal_attrs_dat = 'href="javascript:void(0)" onclick="return wpOpenV2Legal(\'datenschutz\')"' if variant_kind == "v2" else 'href="datenschutz.html"'
    quick_items = V2_NAV if variant_kind == "v2" else FULL_NAV
    q_links = "".join(f'<a {_v2_link_attrs(h, variant_kind)}>{esc(lbl)}</a>' for h, lbl, _ in quick_items)
    return f"""
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <h3>Bauen im Vertrauen</h3>
            <p>Mit rund 60 Fachleuten aus den Berufsfeldern Holzbau+Bedachung, Spengler+Flachdach, Sanitär+Heizung, Planung sowie Photovoltaik bieten wir ein breites Leistungsspektrum an.</p>
            <p>Erfolgreiches Bauen setzt immer ein intaktes Vertrauensverhältnis zwischen den Beteiligten voraus.</p>
          </div>
          <div>
            <h3>Kontakt</h3>
            <p><strong>Hochuli Schlossrued AG</strong><br>Hauptstrasse 106, 5044 Schlossrued</p>
            <p>Notfall Heizung | Sanitär ausserh. Öffnungszeiten:<br><a href="tel:+41792464963">+41 79 246 49 63</a></p>
            <p>Kontakt: <a href="tel:+41627390020">+41 62 739 00 20</a><br>E-Mail: <a href="mailto:mail@hochuli-gruppe.ch">mail@hochuli-gruppe.ch</a></p>
          </div>
          <div>
            <h3>Quicklinks</h3>
            <div class="footer-links">
              {q_links}
            </div>
          </div>
        </div>
        <div class="partner-bar">
          <span><strong>Powered by FastSite</strong> · Beratung &amp; Umsetzung: Jenny Ettle (JE-MI) &amp; David Hügli (Magnet XS)</span>
          <span>Schweizer Edge Hosting (CH) · 0 Drittdomain-Trackers</span>
        </div>
        <div class="footer-bottom">
          <span>© 2026 Hochuli Schlossrued AG · UID CHE-109.080.810 · Bauen im Vertrauen seit 1934.</span>
          <div style="display:flex;gap:16px;">
            <a {legal_attrs_imp}>Impressum</a>
            <a {legal_attrs_dat}>Datenschutz</a>
          </div>
        </div>
      </div>
    </footer>"""


def render_v2_roadmap_section() -> str:
    return """
    <section id="blueprint-scope" class="v2-scope-box" aria-labelledby="bpScopeTitle">
      <span class="kicker">ZEIGEVERSION · VORSCHAU-ENTWURF (2 SEITEN)</span>
      <h2 id="bpScopeTitle">Unverbindlicher Design- und Strukturvorschlag für Hochuli Schlossrued AG</h2>
      <p>Diese Zeigeversion umfasst Startseite und Kontaktseite mit 3-Schritte Smart-Anfrage. In der kompletten Vollversion sind alle weiteren Seiten (Über uns &amp; Geschichte, alle 5 Fachabteilungen, 10 Referenzen, 16 Ansprechpartner, Karriere &amp; Lehrstellen, Impressum &amp; Datenschutz) sowie das FastSite Studio Cockpit ausgearbeitet.</p>
    </section>"""


def render_v2_modals() -> str:
    return f"""
    <div id="wpV2PreviewModal" class="v2-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wpV2ModalTitle">
      <div class="v2-modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
          <h3 id="wpV2ModalTitle" style="margin:0;">Unterseite in der Vollversion</h3>
          <button type="button" class="btn btn-outline" onclick="wpCloseV2Modals()" aria-label="Schliessen">{SVG_CLOSE}</button>
        </div>
        <p id="wpV2ModalBody">Dieser Bereich gehört zur kompletten Vollversion von Hochuli Schlossrued AG. Auf Anfrage stellen wir Ihnen den vollständigen Einblick gerne persönlich vor.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;">
          <a href="kontakt.html" class="btn btn-primary" onclick="wpCloseV2Modals()">Zur Smart-Anfrage</a>
          <button type="button" class="btn btn-outline" onclick="wpCloseV2Modals()">Schliessen</button>
        </div>
      </div>
    </div>
    <div id="wpV2LegalModal" class="v2-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="wpV2LegalTitle">
      <div class="v2-modal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
          <h3 id="wpV2LegalTitle" style="margin:0;">Impressum &amp; Datenschutz</h3>
          <button type="button" class="btn btn-outline" onclick="wpCloseV2Modals()" aria-label="Schliessen">{SVG_CLOSE}</button>
        </div>
        <p><strong>Hochuli Schlossrued AG</strong><br>Hauptstrasse 106, 5044 Schlossrued<br>Tel. +41 62 739 00 20 · mail@hochuli-gruppe.ch<br>Geschäftsführer: Martin Hochuli · UID CHE-109.080.810 (CHE-109-080-810 MWST)<br>Haftpflicht: Schweizerische Mobiliar, Policen-Nr. G1125-7503</p>
        <p style="font-size:0.85rem;">Hinweis: Diese unverbindliche FastSite-Vorschau läuft als <code>noindex</code>-Entwurf ohne externe Tracking-Cookies.</p>
      </div>
    </div>"""


def render_contact_form_section(client_slug: str) -> str:
    choices = [
        ("Holzbau & Bedachung", "#E30613"),
        ("Spengler & Flachdach", "#F39200"),
        ("Sanitär & Heizung", "#009FE3"),
        ("Planung & Bauleitung", "#009640"),
        ("Photovoltaik & Speicher", "#C8D400"),
        ("Notfall / 24h-Pikett (+41 79 246 49 63)", "#B85D19"),
    ]
    btn_html = "".join(
        f'<button type="button" class="topic-choice-btn" data-topic="{esc(lbl)}" onclick="wpSelectTopic(this)">'
        f'<span class="sparten-dot" style="background:{col};"></span><span>{esc(lbl)}</span></button>'
        for lbl, col in choices
    )
    return f"""
    <section id="kontakt" style="margin-top:24px;">
      <div class="wizard-box">
        <span class="kicker">3-SCHRITTE SMART-ANFRAGE</span>
        <h2>Projekt direkt bei der richtigen Fachabteilung platzieren</h2>
        <p>Wählen Sie Ihren Bereich. Ihre Angaben werden für das passende Team in Schlossrued strukturiert.</p>

        <div class="wizard-steps-bar" role="tablist" aria-label="Anfrage-Schritte">
          <div id="wpStepPill1" class="wizard-step-pill active">1. Fachbereich</div>
          <div id="wpStepPill2" class="wizard-step-pill">2. Objekt &amp; Ort</div>
          <div id="wpStepPill3" class="wizard-step-pill">3. Kontaktdaten</div>
        </div>

        <form id="hochuliContactForm" onsubmit="return wpSubmitHochuliLead(event)" novalidate>
          <input type="hidden" id="contactTopic" value="Holzbau & Bedachung">

          <div id="wpStep1" class="wizard-pane active">
            <div class="topic-choices">{btn_html}</div>
            <div style="display:flex;justify-content:flex-end;margin-top:8px;">
              <button type="button" id="wpNext1" class="btn btn-primary" onclick="wpGoStep(2)">Weiter zu Objekt &amp; Ort {SVG_ARROW}</button>
            </div>
          </div>

          <div id="wpStep2" class="wizard-pane">
            <div class="field-grid-2">
              <div>
                <label class="field-label" for="contactStreet">Strasse / Liegenschaft</label>
                <input class="field-ctrl" id="contactStreet" type="text" placeholder="z. B. Hauptstrasse 12">
              </div>
              <div>
                <label class="field-label" for="contactLocation">PLZ / Ort</label>
                <input class="field-ctrl" id="contactLocation" type="text" placeholder="z. B. 5044 Schlossrued">
              </div>
            </div>
            <div>
              <label class="field-label" for="contactMessage">Kurze Projektbeschreibung</label>
              <textarea class="field-ctrl" id="contactMessage" rows="3" placeholder="Worum geht es bei Ihrem Vorhaben?"></textarea>
            </div>
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <button type="button" id="wpBack2" class="btn btn-outline" onclick="wpGoStep(1)">Zurück</button>
              <button type="button" id="wpNext2" class="btn btn-primary" onclick="wpGoStep(3)">Weiter zu Kontaktdaten {SVG_ARROW}</button>
            </div>
          </div>

          <div id="wpStep3" class="wizard-pane">
            <div class="field-grid-2">
              <div>
                <label class="field-label" for="contactName">Vor- und Nachname *</label>
                <input class="field-ctrl" id="contactName" type="text" required placeholder="Ihr Name">
              </div>
              <div>
                <label class="field-label" for="contactPhone">Telefon</label>
                <input class="field-ctrl" id="contactPhone" type="tel" placeholder="+41 79 ...">
              </div>
            </div>
            <div>
              <label class="field-label" for="contactEmail">E-Mail-Adresse *</label>
              <input class="field-ctrl" id="contactEmail" type="email" required placeholder="name@beispiel.ch">
            </div>
            <label style="display:flex;align-items:flex-start;gap:10px;font-size:0.86rem;color:var(--muted);cursor:pointer;">
              <input id="contactConsent" type="checkbox" checked style="width:18px;height:18px;margin-top:2px;">
              <span>Ich stimme der Verarbeitung meiner Angaben zur Kontaktaufnahme gemäss Datenschutz zu.</span>
            </label>
            <div id="wpLeadOk" class="form-feedback" role="status"></div>
            <div id="wpLeadErr" class="form-feedback" role="alert"></div>
            <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
              <button type="button" id="wpBack3" class="btn btn-outline" onclick="wpGoStep(2)">Zurück</button>
              <button type="submit" id="wpSubmitBtn" class="btn btn-primary">{SVG_SEND} <span>Anfrage prüfen &amp; senden</span></button>
            </div>
          </div>
        </form>
      </div>
    </section>"""


def render_common_scripts(client_slug: str, variant_kind: str) -> str:
    return f"""
  <script>
    window.wpLeadState = {{ isSubmitting: false, reqSeq: 0, abortCtrl: null }};

    function wpToggleMobileMenu() {{
      var dr = document.getElementById('wpMobDrawer');
      var btn = document.getElementById('wpMobToggle');
      if (!dr || !btn) return;
      var nextOpen = !dr.classList.contains('is-open');
      dr.classList.toggle('is-open', nextOpen);
      btn.setAttribute('aria-expanded', nextOpen ? 'true' : 'false');
    }}

    function wpSelectTopic(btnEl) {{
      var val = btnEl.getAttribute('data-topic') || 'Holzbau & Bedachung';
      var inp = document.getElementById('contactTopic');
      if (inp) inp.value = val;
      document.querySelectorAll('.topic-choice-btn').forEach(function (b) {{
        b.classList.toggle('is-selected', b === btnEl);
      }});
    }}

    function wpGoStep(stepNo) {{
      if (window.wpLeadState.abortCtrl) {{
        try {{ window.wpLeadState.abortCtrl.abort(); }} catch (_) {{}}
        window.wpLeadState.abortCtrl = null;
      }}
      [1, 2, 3].forEach(function (n) {{
        var pane = document.getElementById('wpStep' + n);
        var pill = document.getElementById('wpStepPill' + n);
        if (pane) pane.classList.toggle('active', n === stepNo);
        if (pill) pill.classList.toggle('active', n === stepNo);
      }});
    }}

    function wpFilterRefs(cat, btnEl) {{
      document.querySelectorAll('[data-ref-filter]').forEach(function (b) {{
        b.classList.toggle('btn-primary', b === btnEl);
        b.classList.toggle('btn-outline', b !== btnEl);
      }});
      document.querySelectorAll('[data-ref-cat]').forEach(function (card) {{
        var c = card.getAttribute('data-ref-cat') || '';
        card.style.display = (cat === 'Alle' || c === cat) ? '' : 'none';
      }});
    }}

    function wpOpenV2Topic(el) {{
      var m = document.getElementById('wpV2PreviewModal');
      if (!m) return false;
      var lbl = (el && el.textContent || 'Bereich').trim();
      var titleEl = document.getElementById('wpV2ModalTitle');
      if (titleEl) titleEl.textContent = lbl + ' · Ausblick Vollversion';
      m.classList.add('is-open');
      return false;
    }}

    function wpOpenV2Legal(kind) {{
      var m = document.getElementById('wpV2LegalModal');
      if (!m) return false;
      var t = document.getElementById('wpV2LegalTitle');
      if (t) t.textContent = kind === 'datenschutz' ? 'Datenschutz (Auszug Zeigeversion)' : 'Impressum · Hochuli Schlossrued AG';
      m.classList.add('is-open');
      return false;
    }}

    function wpCloseV2Modals() {{
      ['wpV2PreviewModal', 'wpV2LegalModal'].forEach(function (id) {{
        var el = document.getElementById(id);
        if (el) el.classList.remove('is-open');
      }});
    }}

    document.addEventListener('keydown', function (ev) {{
      if (ev.key === 'Escape') wpCloseV2Modals();
    }});

    document.querySelectorAll('.v2-modal-backdrop').forEach(function (bg) {{
      bg.addEventListener('click', function (ev) {{
        if (ev.target === bg) wpCloseV2Modals();
      }});
    }});

    function wpSubmitHochuliLead(ev) {{
      if (ev && ev.preventDefault) ev.preventDefault();
      if (window.wpLeadState.isSubmitting) return false;
      var form = document.getElementById('hochuliContactForm');
      var okBox = document.getElementById('wpLeadOk');
      var errBox = document.getElementById('wpLeadErr');
      if (okBox) {{ okBox.className = 'form-feedback'; okBox.textContent = ''; }}
      if (errBox) {{ errBox.className = 'form-feedback'; errBox.textContent = ''; }}

      var name = (document.getElementById('contactName').value || '').trim();
      var email = (document.getElementById('contactEmail').value || '').trim();
      var phone = (document.getElementById('contactPhone').value || '').trim();
      var street = (document.getElementById('contactStreet').value || '').trim();
      var loc = (document.getElementById('contactLocation').value || '').trim();
      var topic = (document.getElementById('contactTopic').value || 'Holzbau & Bedachung').trim();
      var msg = (document.getElementById('contactMessage').value || '').trim();
      var consent = document.getElementById('contactConsent');

      if (!name || !email || (consent && !consent.checked)) {{
        wpGoStep(3);
        if (errBox) {{
          errBox.textContent = 'Bitte füllen Sie Name, E-Mail-Adresse und die Datenschutz-Bestätigung aus.';
          errBox.className = 'form-feedback err';
        }}
        return false;
      }}

      var btn = document.getElementById('wpSubmitBtn');
      window.wpLeadState.isSubmitting = true;
      if (window.wpLeadState.abortCtrl) {{
        try {{ window.wpLeadState.abortCtrl.abort(); }} catch (_) {{}}
      }}
      var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
      window.wpLeadState.abortCtrl = ctrl;
      var mySeq = ++window.wpLeadState.reqSeq;
      if (btn) btn.disabled = true;

      fetch('/api/lead-submit', {{
        method: 'POST',
        signal: ctrl ? ctrl.signal : undefined,
        headers: {{ 'Content-Type': 'application/json' }},
        body: JSON.stringify({{
          client_slug: '{client_slug}',
          preview_safe_mode: true,
          name: name,
          email: email,
          phone: phone,
          street: street,
          location: loc,
          topic: topic,
          message: msg
        }})
      }})
      .then(function (r) {{
        return r.json().catch(function () {{ return {{ ok: false }}; }}).then(function (data) {{
          if (!r.ok || (data && data.ok === false)) {{
            throw new Error((data && data.error) || ('HTTP ' + r.status));
          }}
          return data;
        }});
      }})
      .then(function () {{
        if (mySeq !== window.wpLeadState.reqSeq) return;
        if (okBox) {{
          okBox.textContent = 'Vielen Dank. Ihre Anfrage wurde im geschützten Vorschau-Modus erfolgreich geprüft.';
          okBox.className = 'form-feedback ok';
        }}
      }})
      .catch(function (err) {{
        if (err && err.name === 'AbortError') return;
        if (mySeq !== window.wpLeadState.reqSeq) return;
        if (errBox) {{
          errBox.textContent = 'Anfrage konnte nicht gesendet werden (' + (err && err.message || 'Fehler') + '). Sie erreichen uns jederzeit unter +41 62 739 00 20.';
          errBox.className = 'form-feedback err';
        }}
      }})
      .finally(function () {{
        window.wpLeadState.isSubmitting = false;
        if (window.wpLeadState.abortCtrl === ctrl) window.wpLeadState.abortCtrl = null;
        if (btn) btn.disabled = false;
      }});
      return false;
    }}

    (function () {{
      var firstTopic = document.querySelector('.topic-choice-btn');
      if (firstTopic) firstTopic.classList.add('is-selected');
      var fEl = document.getElementById('hochuliContactForm');
      if (fEl) {{
        fEl.addEventListener('keydown', function (ev) {{
          if (ev.key !== 'Enter') return;
          var tag = (ev.target && ev.target.tagName || '').toUpperCase();
          if (tag === 'TEXTAREA' || tag === 'BUTTON') return;
          var s1 = document.getElementById('wpStep1');
          var s2 = document.getElementById('wpStep2');
          if (s1 && s1.classList.contains('active')) {{ ev.preventDefault(); wpGoStep(2); }}
          else if (s2 && s2.classList.contains('active')) {{ ev.preventDefault(); wpGoStep(3); }}
        }});
      }}
    }})();
  </script>
"""


def build_index(mode: str, variant_kind: str) -> str:
    sparten_cards = "".join(
        f"""
        <article class="card">
          {img_tag(s['img'], s['title'], cls='card-media')}
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="sparten-dot" style="background:{s.get('swatch', s['color'])};"></span>
            <h3 style="margin:0;">{esc(s['title'])}</h3>
          </div>
          <p>{esc(s['desc'])}</p>
          <div class="card-cta-wrap">
            <a {_v2_link_attrs(s['href'], variant_kind)} class="btn btn-outline">Mehr erfahren {SVG_ARROW}</a>
          </div>
        </article>"""
        for s in SPARTEN
    )

    aktuell_rows = "".join(
        f"""
        <article class="aktuell-row">
          {img_tag(p['img'], p['title'], cls='aktuell-img')}
          <div>
            <span class="kicker">{esc(p['date'])}</span>
            <h3>{esc(p['title'])}</h3>
            <p>{esc(p['text'])}</p>
            <a {_v2_link_attrs(p['href'], variant_kind)} class="btn btn-outline">WEITERLESEN {SVG_ARROW}</a>
          </div>
        </article>"""
        for p in AKTUELL_POSTS
    )

    feedback = """
    <section aria-label="Kundenfeedback Hochuli Schlossrued AG">
      <div class="feedback-bar">
        <div class="fb-item"><strong>5.7</strong><span>Gesamtnote (von 6.0)</span></div>
        <div class="fb-item"><strong>5.8</strong><span>Fachliche Beratung</span></div>
        <div class="fb-item"><strong>5.7</strong><span>Kommunikation</span></div>
        <div class="fb-item"><strong>5.8</strong><span>Mitarbeiter</span></div>
        <div class="fb-item"><strong>5.8</strong><span>Qualität</span></div>
        <div class="fb-item"><strong>5.7</strong><span>Ordnung</span></div>
      </div>
    </section>"""

    v2_block = render_v2_roadmap_section() if variant_kind == "v2" else ""

    if mode == "original":
        return f"""
        <section>
          {img_tag('images/hero-poster.jpg', 'Hochuli Schlossrued AG – Bauen im Vertrauen', cls='hero-banner-img', hero=True)}
        </section>
        <section style="margin-top:24px;">
          <h1 style="font-size:1.55rem;" data-slot="hero_title">Sie wollen Umbauen, Anbauen oder Renovieren?</h1>
          <p data-slot="hero_sub">Mit rund 60 Fachleuten aus den Berufsfeldern Holzbau+Bedachung, Spengler+Flachdach, Sanitär+Heizung, Planung sowie Photovoltaik bieten wir ein breites Leistungsspektrum an. Besonders schlagkräftig sind wir, wenn wir diese Leistungen kombiniert anbieten können. Das minimiert Schnittstellen, was sich auf die Qualität und die Umsetzungszeit auswirkt.</p>
          <p>Kontaktieren Sie uns und lassen Sie uns über Ihr Projekt sprechen. Wir schenken Ihnen unsere volle Aufmerksamkeit.</p>
          <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:12px;">
            <a href="kontakt.html" class="btn btn-primary">Projekt anfragen {SVG_ARROW}</a>
            <a {_v2_link_attrs('ueber-uns.html', variant_kind)} class="btn btn-outline">Über Hochuli seit 1934</a>
          </div>
        </section>
        {v2_block}
        <section style="margin-top:34px;">
          <h2>AKTUELL</h2>
          {aktuell_rows}
        </section>
        {feedback}
        <section style="margin-top:28px;">
          <span class="kicker">5 SPARTEN UNTER EINEM DACH</span>
          <h2>Unsere Berufsfelder in Schlossrued</h2>
          <div class="cards-grid-3">{sparten_cards}</div>
        </section>"""

    # Modern-Tweak Startseite
    return f"""
    <div class="container">
      <section class="split-hero">
        <div class="split-hero-left">
          <div>
            <span class="kicker">HOCHULI SCHLOSSRUED AG · SEIT 1934</span>
            <h1 data-slot="hero_title">Sie wollen Umbauen, Anbauen oder Renovieren?</h1>
            <p data-slot="hero_sub" style="font-size:1.05rem;">Mit rund 60 Fachleuten aus Holzbau+Bedachung, Spengler+Flachdach, Sanitär+Heizung, Planung sowie Photovoltaik realisieren wir Bauprojekte aus einer Hand – mit klaren Zuständigkeiten und ohne Reibungsverluste.</p>
            <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:18px;">
              <a href="kontakt.html" class="btn btn-primary">{SVG_SEND} <span>Offerte anfragen</span></a>
              <a href="tel:+41792464963" class="btn btn-outline">{SVG_PHONE} <span>Notfall +41 79 246 49 63</span></a>
            </div>
          </div>
          <div class="hero-metrics">
            <div class="metric-tile"><div class="metric-val">Seit 1934</div><div class="metric-lbl">Familienbetrieb in 3. Generation</div></div>
            <div class="metric-tile"><div class="metric-val">~60 Fachleute</div><div class="metric-lbl">inkl. 14 Lernende im Suhrental</div></div>
            <div class="metric-tile"><div class="metric-val">5 Sparten</div><div class="metric-lbl">von Planung bis Photovoltaik</div></div>
            <div class="metric-tile"><div class="metric-val">5.7 / 6.0</div><div class="metric-lbl">verifiziertes Kundenfeedback</div></div>
          </div>
        </div>
        <div class="split-hero-right">
          {img_tag('images/hero-poster.jpg', 'Hochuli Schlossrued AG Werkstatt & Team', cls='hero-banner-img', hero=True)}
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;font-size:0.86rem;color:var(--muted);">
            <span>{SVG_MAP_PIN} Hauptstrasse 106, 5044 Schlossrued</span>
            <span>{SVG_CLOCK} Mo–Fr · 24h-Pikett Sanitär/Heizung</span>
          </div>
        </div>
      </section>
      {v2_block}
      <section style="padding:20px 0 36px;">
        <span class="kicker">DIE 5 SPARTEN DER HOCHULI GRUPPE</span>
        <h2>Minimale Schnittstellen vom Dach bis zur Heizung</h2>
        <div class="cards-grid-3">{sparten_cards}</div>
      </section>
      {feedback}
      <section style="padding:12px 0 40px;">
        <span class="kicker">AKTUELL AUS SCHLOSSRUED</span>
        <h2>Einblicke, Ausbildung &amp; Betriebszeiten</h2>
        {aktuell_rows}
      </section>
    </div>"""


def build_sparte_page(sparte: dict, mode: str) -> str:
    sp_members = [m for m in TEAM_MEMBERS if m[0] == sparte["title"]]
    sp_refs = [r for r in REFERENCES if r[0] == sparte["title"]]
    team_cards = "".join(
        f'<div class="card">{img_tag(m[4], m[1], cls="team-avatar")}<h3>{esc(m[1])}</h3><p>{esc(m[2])}</p><div class="card-cta-wrap"><a href="tel:{esc(m[3].replace(" ", ""))}" class="btn btn-outline">{SVG_PHONE} {esc(m[3])}</a></div></div>'
        for m in sp_members
    )
    ref_cards = "".join(
        f'<div class="card">{img_tag(r[4], r[1], cls="card-media")}<span class="kicker">{esc(r[2])}</span><h3>{esc(r[1])}</h3><p>{esc(r[3])}</p></div>'
        for r in sp_refs
    )
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker" style="color:{esc(sparte['color'])};">FACHABTEILUNG · HOCHULI SCHLOSSRUED AG</span>
      <h1>{esc(sparte['title'])}</h1>
      <p style="font-size:1.05rem;">{esc(sparte['desc'])}</p>
      <div style="margin:20px 0 28px;">{img_tag(sparte['img'], sparte['title'], cls='hero-banner-img', hero=True)}</div>
      <h2>Ihre direkten Ansprechpartner</h2>
      <div class="cards-grid-3" style="margin-bottom:32px;">{team_cards}</div>
      <h2>Ausgewählte Referenzen</h2>
      <div class="cards-grid-2" style="margin-bottom:28px;">{ref_cards}</div>
      <div><a href="kontakt.html" class="btn btn-primary">{SVG_SEND} Jetzt Offerte für {esc(sparte['title'])} anfragen</a></div>
    {wrap_end}"""


def build_ueber_uns(mode: str) -> str:
    hist = "".join(f'<div class="card"><span class="kicker">{esc(d)}</span><p style="margin:0;color:var(--ink);font-weight:600;">{esc(t)}</p></div>' for d, t in HISTORY_MILESTONES)
    gl = "".join(
        f'<div class="card">{img_tag(m[4], m[1], cls="team-avatar")}<h3>{esc(m[1])}</h3><p>{esc(m[2])}</p><div class="card-cta-wrap"><a href="tel:{esc(m[3].replace(" ", ""))}" class="btn btn-outline">{SVG_PHONE} {esc(m[3])}</a></div></div>'
        for m in TEAM_MEMBERS if "Geschäftsleitung" in m[0]
    )
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker">ÜBER UNS · FAMILIENUNTERNEHMEN IN 3. GENERATION</span>
      <h1>Bauen im Vertrauen seit 1934</h1>
      <p>Als Inhaber in 3. Generation führt Martin Hochuli das Unternehmen in Schlossrued mit Verantwortung für Kunden, rund 60 Fachleute und 14 Lernende. Nachfolgend unsere Zeitreise, Werte und Leitung.</p>
      <div style="margin:18px 0 28px;">{img_tag('images/team-hauptfoto.jpg', 'Gesamtteam Hochuli Schlossrued AG', cls='hero-banner-img', hero=True)}</div>
      <h2>Geschäftsleitung &amp; Stab</h2>
      <div class="cards-grid-3" style="margin-bottom:32px;">{gl}</div>
      <h2>Unsere Zeitreise</h2>
      <div class="cards-grid-2">{hist}</div>
    {wrap_end}"""


def build_referenzen(mode: str) -> str:
    cats = ["Alle"] + [s["title"] for s in SPARTEN]
    filters = "".join(
        f'<button type="button" class="btn {"btn-primary" if c == "Alle" else "btn-outline"}" data-ref-filter="{esc(c)}" onclick="wpFilterRefs(\'{esc(c)}\', this)">{esc(c)}</button>'
        for c in cats
    )
    cards = "".join(
        f'<article class="card" data-ref-cat="{esc(r[0])}">{img_tag(r[4], r[1], cls="card-media")}<span class="kicker">{esc(r[0])} · {esc(r[2])}</span><h3>{esc(r[1])}</h3><p>{esc(r[3])}</p></article>'
        for r in REFERENCES
    )
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker">AUSGEFÜHRTE BAUPROJEKTE IM AARGAU</span>
      <h1>Referenzen über alle 5 Sparten</h1>
      <p>Ein Querschnitt durch realisierte Holzbau-, Spengler-, Sanitär-, Heizungs-, Planungs- und Photovoltaik-Projekte.</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin:18px 0 24px;">{filters}</div>
      <div class="cards-grid-3">{cards}</div>
    {wrap_end}"""


def build_karriere(mode: str) -> str:
    jobs = "".join(
        f'<article class="card"><span class="kicker">{esc(r[1])} · {esc(r[2])}</span><h3>{esc(r[0])}</h3><p>{esc(r[3])}</p><div class="card-cta-wrap"><a href="kontakt.html" class="btn btn-primary">Jetzt bewerben {SVG_ARROW}</a></div></article>'
        for r in CAREER_ROLES
    )
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker">KARRIERE &amp; BERUFSBILDUNG BEI HOCHULI</span>
      <h1>Mitarbeitende, Kultur &amp; 14 Lernende</h1>
      <p>Wir bilden aktiv in mehreren EFZ-Berufen aus und suchen motivierte Berufsleute, die Handwerk mit Qualität und Teamgeist leben.</p>
      <div style="margin:18px 0 28px;">{img_tag('images/team-lernende.jpg', 'Lernende der Hochuli Schlossrued AG', cls='hero-banner-img', hero=True)}</div>
      <div class="cards-grid-2">{jobs}</div>
    {wrap_end}"""


def build_kontakt(client_slug: str, mode: str) -> str:
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker">STANDORT &amp; DIREKTKONTAKT</span>
      <h1>Kontakt · Hochuli Schlossrued AG</h1>
      <div class="cards-grid-2" style="margin-top:16px;">
        <div class="card">
          <h3>Adresse &amp; Öffnungszeiten</h3>
          <p><strong>Hochuli Schlossrued AG</strong><br>Hauptstrasse 106<br>5044 Schlossrued</p>
          <p>Telefon: <a href="tel:+41627390020">+41 62 739 00 20</a><br>E-Mail: <a href="mailto:mail@hochuli-gruppe.ch">mail@hochuli-gruppe.ch</a></p>
          <p><strong>Öffnungszeiten:</strong><br>Montag bis Donnerstag: 07.15–12.00 | 13.15–17.15 Uhr<br>Freitag: 07.15–12.00 | 13.15–16.30 Uhr</p>
        </div>
        <div class="card">
          <h3>24h-Notfall &amp; Pikettdienst</h3>
          <p>Notfall Heizung | Sanitär ausserh. Öffnungszeiten:</p>
          <p style="font-size:1.25rem;font-weight:800;color:#1A1D1B;"><a href="tel:+41792464963">+41 79 246 49 63</a></p>
          <div class="card-cta-wrap">
            <a href="tel:+41792464963" class="btn btn-primary">{SVG_PHONE} Pikett anrufen</a>
          </div>
        </div>
      </div>
      {render_contact_form_section(client_slug)}
    {wrap_end}"""


def build_impressum(mode: str) -> str:
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker">GESETZLICHE ANGABEN</span>
      <h1>Impressum</h1>
      <div class="card">
        <h3>Betreiber der Website</h3>
        <p><strong>Hochuli Schlossrued AG</strong><br>Hauptstrasse 106, 5044 Schlossrued<br>Tel. +41 62 739 00 20 · Fax 062 739 00 29 · mail@hochuli-gruppe.ch</p>
        <p><strong>Geschäftsführer:</strong> Martin Hochuli<br><strong>Firmeneintrag:</strong> Hochuli Schlossrued AG, in Schlossrued, CHE-109.080.810, Aktiengesellschaft<br><strong>MWST-Nummer:</strong> UID CHE-109-080-810 MWST</p>
        <p><strong>Haftpflicht-Versicherung:</strong> Schweizerische Mobiliar, Policen-Nr. G1125-7503 (Versichert bei Todesfall, Körperverletzung, Sachschaden Fr. 10'000'000.- pro Person/Schadenereignis)</p>
        <p><strong>Copyright:</strong> Das Copyright für sämtliche Inhalte dieser Website liegt bei Hochuli Schlossrued AG.</p>
      </div>
    {wrap_end}"""


def build_datenschutz(mode: str) -> str:
    wrap_start = '' if mode == 'original' else '<div class="container" style="padding-top:32px;padding-bottom:44px;">'
    wrap_end = '' if mode == 'original' else '</div>'
    return f"""{wrap_start}
      <span class="kicker">SCHWEIZER DATENSCHUTZGESETZ (REVDSG)</span>
      <h1>Datenschutzerklärung</h1>
      <div class="card">
        <p>Eine Nutzung unserer Internetseite ist grundsätzlich ohne jede Angabe personenbezogener Daten möglich. Sofern eine betroffene Person besondere Services (z. B. unser Kontaktformular) in Anspruch nimmt, werden die angegebenen Daten ausschliesslich zur Bearbeitung Ihres Bau- oder Serviceanliegens bei Hochuli Schlossrued AG verwendet.</p>
        <p>Als Verantwortliche haben wir technische und organisatorische Massnahmen umgesetzt, um einen möglichst lückenlosen Schutz über diese Internetseite verarbeiteter Daten sicherzustellen. Anfragen richten Sie bitte an <a href="mailto:mail@hochuli-gruppe.ch">mail@hochuli-gruppe.ch</a>.</p>
      </div>
    {wrap_end}"""


def build_404(mode: str) -> str:
    return sanitize_ch(f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Seite nicht gefunden (404) · Hochuli Schlossrued AG</title>
  <meta name="robots" content="noindex, nofollow">
  <style>{build_common_css(mode)}</style>
</head>
<body>
  {render_sparten_ribbon()}
  <main class="container" style="padding:72px 24px;max-width:680px;">
    <div class="card">
      <span class="kicker">FEHLER 404</span>
      <h1>Diese Seite wurde nicht gefunden.</h1>
      <p>Der gewünschte Bereich steht unter dieser Adresse nicht zur Verfügung.</p>
      <div class="card-cta-wrap">
        <a href="index.html" class="btn btn-primary">{SVG_HOME} Zur Startseite</a>
        <a href="kontakt.html" class="btn btn-outline">{SVG_PHONE} Kontakt</a>
      </div>
    </div>
  </main>
</body>
</html>
""")


def wrap_page(title: str, desc: str, active_page: str, body_html: str, mode: str, client_slug: str, variant_kind: str = "full") -> str:
    sidebar_html, header_html = render_navigation_chrome(active_page, mode, variant_kind)
    footer_html = render_footer(variant_kind)
    v2_mod = render_v2_modals() if variant_kind == "v2" else ""
    scripts_html = render_common_scripts(client_slug, variant_kind)

    if mode == "original":
        main_shell = f"""
        <div class="orig-shell">
          {sidebar_html}
          <div class="orig-main">
            {header_html}
            <main class="orig-content">
              {body_html}
            </main>
            {footer_html}
          </div>
        </div>"""
    else:
        main_shell = f"""
        {header_html}
        <main>{body_html}</main>
        {footer_html}"""

    raw = f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{esc(sanitize_ch(title))}</title>
  <meta name="description" content="{esc(sanitize_ch(desc))}">
  <meta name="robots" content="noindex, nofollow">
  <meta name="acp-titel" content="{esc(sanitize_ch(title))}">
  <meta name="acp-firma" content="Hochuli Schlossrued AG">
  <style>{build_common_css(mode)}</style>
</head>
<body>
  {main_shell}
  {v2_mod}
  {scripts_html}
</body>
</html>
"""
    return sanitize_ch(raw)


def generate_variant(folder_name: str, public_slug: str, mode: str, display_label: str, variant_kind: str = "full") -> None:
    out_dir = BASE_DIR / folder_name
    out_dir.mkdir(parents=True, exist_ok=True)
    img_out = out_dir / "images"
    img_out.mkdir(parents=True, exist_ok=True)

    if variant_kind == "v2":
        for img_name in V2_REQUIRED_IMAGES:
            src_f = SOURCE_IMG_DIR / img_name
            if not src_f.is_file():
                raise RuntimeError(f"Pflichtbild fehlt: {src_f}")
            shutil.copy2(src_f, img_out / img_name)
    else:
        for src_f in SOURCE_IMG_DIR.iterdir():
            if src_f.is_file() and src_f.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif"}:
                shutil.copy2(src_f, img_out / src_f.name)

    (out_dir / "404.html").write_text(build_404(mode), encoding="utf-8")

    company_json = {
        "company_name": "Hochuli Schlossrued AG",
        "legal_name": "Hochuli Schlossrued AG",
        "short_name": "Hochuli",
        "name": f"Hochuli Schlossrued AG ({display_label})",
        "slug": folder_name,
        "public_slug": public_slug,
        "claim": "Bauen im Vertrauen, seit 1934",
        "street": "Hauptstrasse 106",
        "zip": "5044",
        "city": "Schlossrued",
        "canton": "AG",
        "country": "Schweiz",
        "email": "mail@hochuli-gruppe.ch",
        "phone": "+41 62 739 00 20",
        "pikett_phone": "+41 79 246 49 63",
        "website": "https://www.hochuli-gruppe.ch/",
        "zefix_uid": "CHE-109.080.810",
        "industry": "Holzbau",
        "industry_id": "bedachung_gebaeudehuelle",
        "work_category_label": "Baustelle & Projekte",
        "studio_title": "FASTSITE STUDIO",
        "is_website_studio": True,
        "partner_id": "jenny",
        "design_mode": "original-1to1" if mode == "original" else "modern-tweak-1to1",
        "enabled_sections": {
            "team_page": True,
            "career_page": True,
            "whatsapp_button": False,
            "emergency_pikett": True,
        },
    }
    config_json = {
        "company_name": f"Hochuli Schlossrued AG · {display_label}",
        "slug": folder_name,
        "public_slug": public_slug,
        "cockpit_token": "hochuli2026",
        "template": "original-1to1-v1" if mode == "original" else "modern-tweak-1to1-v1",
        "partner_id": "jenny",
        "pages": ["index.html", "kontakt.html"] if variant_kind == "v2" else [p[0] for p in FULL_NAV] + ["impressum.html", "datenschutz.html"],
    }
    site_json = {
        "slug": folder_name,
        "public_slug": public_slug,
        "token": "hochuli2026",
        "name": f"Hochuli Schlossrued AG · {display_label}",
        "PagesCount": len(config_json["pages"]),
    }
    design_vibe_json = {
        "mode": mode,
        "primary_accent": "#B85D19",
        "sidebar_olive": "#9C9C8C",
        "bg_light": "#FFFFFF",
        "font_heading": "Plus Jakarta Sans",
        "font_body": "Inter",
    }
    visual_dna_json = {
        "schema_version": "1.0.0",
        "slug": public_slug,
        "source_url": "https://www.hochuli-gruppe.ch/",
        "design_mode": "evolution",
        "target_hero_polarity": "light",
        "sommelier_decisions": {"polarity_decision": {"target_hero_polarity": "light"}},
    }

    (out_dir / "company.json").write_text(json.dumps(company_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "config.json").write_text(json.dumps(config_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "site.json").write_text(json.dumps(site_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "design-vibe.json").write_text(json.dumps(design_vibe_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "source_visual_dna.json").write_text(json.dumps(visual_dna_json, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (out_dir / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")

    if variant_kind == "v2":
        pages = {
            "index.html": (
                f"Hochuli Schlossrued AG | {display_label}",
                "Unverbindliche FastSite-Zeigeversion für Hochuli Schlossrued AG (Startseite und Kontakt).",
                build_index(mode, "v2"),
            ),
            "kontakt.html": (
                f"Kontakt · Hochuli Schlossrued AG | {display_label}",
                "Kontakt, Öffnungszeiten, 24h-Notfall +41 79 246 49 63 und Smart-Anfrage.",
                build_kontakt("hochuli-" + mode + "-v2", mode),
            ),
        }
    else:
        pages = {
            "index.html": ("Hochuli Schlossrued AG | Bauen im Vertrauen seit 1934", "Hochuli Schlossrued AG: Holzbau+Bedachung, Spengler+Flachdach, Sanitär+Heizung, Planung und Photovoltaik aus einer Hand.", build_index(mode, "full")),
            "ueber-uns.html": ("Über uns & Geschichte | Hochuli Schlossrued AG", "Familienunternehmen seit 1934 in 3. Generation unter Martin Hochuli.", build_ueber_uns(mode)),
            "referenzen.html": ("Referenzen | Hochuli Schlossrued AG", "Ausgeführte Bauprojekte im Aargau aus allen 5 Sparten.", build_referenzen(mode)),
            "karriere.html": ("Karriere & 14 Lernende | Hochuli Schlossrued AG", "Offene Stellen und Lehrstellen in Schlossrued.", build_karriere(mode)),
            "kontakt.html": ("Kontakt & 24h-Notfall | Hochuli Schlossrued AG", "Hauptstrasse 106, 5044 Schlossrued · +41 62 739 00 20.", build_kontakt("hochuli-" + mode, mode)),
            "impressum.html": ("Impressum | Hochuli Schlossrued AG", "UID CHE-109.080.810 · Martin Hochuli.", build_impressum(mode)),
            "datenschutz.html": ("Datenschutzerklärung | Hochuli Schlossrued AG", "Datenschutz nach revDSG.", build_datenschutz(mode)),
        }
        for sp in SPARTEN:
            pages[sp["href"]] = (f"{sp['title']} | Hochuli Schlossrued AG", sp["desc"], build_sparte_page(sp, mode))

    for fname, (ptitle, pdesc, pbody) in pages.items():
        (out_dir / fname).write_text(
            wrap_page(ptitle, pdesc, fname, pbody, mode, public_slug, variant_kind),
            encoding="utf-8",
        )

    # Sitemap (nur fuer Vollversionen mit noindex-Guard; Hash-v2 blockt /sitemap.xml am Edge)
    if variant_kind == "full":
        urls = "\n".join(f"  <url><loc>https://vorschau.fastsite.ch/{public_slug}/{fn}</loc></url>" for fn in pages)
        (out_dir / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}\n</urlset>\n', encoding="utf-8")

    print(f"Generated {len(pages)} pages in {out_dir}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Hochuli Schlossrued AG Varianten-Generator")
    parser.add_argument("--v2-only", action="store_true")
    args = parser.parse_args()
    if not args.v2_only:
        generate_variant("preview-hochuli-original", "hochuli-original", "original", "1:1 Original-Übernahme", "full")
        generate_variant("preview-hochuli-modern", "hochuli-modern", "modern", "1:1 Modern-Tweak", "full")
    v2_slugs = load_hochuli_v2_hash_slugs()
    generate_variant("preview-hochuli-original-v2", v2_slugs["original"], "original", "1:1 Original (Zeigeversion)", "v2")
    generate_variant("preview-hochuli-modern-v2", v2_slugs["modern"], "modern", "1:1 Modern-Tweak (Zeigeversion)", "v2")
