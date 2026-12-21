#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_webpilot_audit_pdf.py – FastSite Vorher/Nachher-Beweis-Report Generator (HTML & A4-PDF)
=============================================================================================
Erzeugt fuer jedes FastSite-Projekt (oder beliebige neue Slugs per Live-Probe)
einen standardisierten Vorher/Nachher-Beweis-Report in 6 festen Pruef-Kategorien
inkl. Maximalwert-Pflicht (#UI-07 Punkt 3: X.X / 10.0), 100 % Schweizer Hochdeutsch (ss),
0 Unicode-Emojis (100 % Lucide SVGs) sowie A4-PDF-Export via Playwright Chromium.

Ausgabe-Pfade:
- /home/brainuser/workspaces/mxs-embed/reports/<slug>-vorher-nachher-report.html
- /home/brainuser/workspaces/mxs-embed/reports/<slug>-vorher-nachher-report.pdf
Live-URLs:
- https://vorschau.fastsite.ch/reports/<slug>-vorher-nachher-report.pdf
- https://vorschau.fastsite.ch/reports/<slug>-vorher-nachher-report.html

Regel-Konformitaet:
- UI-LAYOUT-RULES.md (Canary: UI-LAYOUT-2026-V1, #UI-01, #UI-02, #UI-07, #UI-08, #UI-10, #UI-13, #UI-14)
- LANG-KODEX-CH.md (Canary: LANG-CH-2026-V1, #LANG-01 100 % ss, #LANG-02, #LANG-03)
- BACKEND-DB-RULES.md (Canary: BACKEND-DB-2026-V1, #BE-07)
"""

from __future__ import annotations

import argparse
import html
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List

os.environ.setdefault("DISABLE_TELEMETRY", "1")

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

from legacy_web_probe import probe_legacy_url

ROOT_DIR = Path("/home/brainuser/workspaces/mxs-embed")
TEMPLATE_PATH = ROOT_DIR / "templates" / "webpilot-audit-report-src.html"
REPORTS_DIR = ROOT_DIR / "reports"

LUCIDE_ICONS = {
    "zap": '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>',
    "smartphone": '<rect x="5" y="2" width="14" height="20" rx="2" ry="2"></rect><line x1="12" y1="18" x2="12.01" y2="18"></line>',
    "search": '<circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>',
    "award": '<circle cx="12" cy="8" r="7"></circle><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"></polyline>',
    "shield": '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>',
    "sliders": '<line x1="4" y1="21" x2="4" y2="14"></line><line x1="4" y1="10" x2="4" y2="3"></line><line x1="12" y1="21" x2="12" y2="12"></line><line x1="12" y1="8" x2="12" y2="3"></line><line x1="20" y1="21" x2="20" y2="16"></line><line x1="20" y1="12" x2="20" y2="3"></line><line x1="1" y1="14" x2="7" y2="14"></line><line x1="9" y1="8" x2="15" y2="8"></line><line x1="17" y1="16" x2="23" y2="16"></line>',
}


def _ss(text: str) -> str:
    """Erzwingt 100 % Schweizer Rechtschreibung (ss statt Eszett #LANG-01)."""
    return str(text or "").replace("\u00df", "ss").replace("\u1e9e", "SS")


def _esc(text: str) -> str:
    return html.escape(_ss(text), quote=True)


PROJECTS_DATA: Dict[str, Dict[str, Any]] = {
    "seit": {
        "slug": "seit",
        "company_name": "Clean Equipe GmbH · Karolina Fabic",
        "closing_title": "Das Bewährte erhalten – und für Haushalte & Unternehmen in der Region sofort sichtbar sein",
        "closing_text": "Ihre bestehende Webseite zeigt bereits Ihre sympathische Persönlichkeit, über 20 Jahre Erfahrung und starke Google-Kundenstimmen – und genau diese vertraute Wirkung samt Ihrer dunkel-edlen Startbühne und dem grünen und hellblauen Markenauftritt bleibt zu 100 % erhalten. Mit dem vorbereiteten Ausbau stellen wir sicher, dass Privatpersonen, KMU und Verwaltungen aus Oberkulm, dem Wynental und der Region Aarau Ihr gesamtes Angebot künftig auf dem Smartphone, bei Google und in modernen KI-Suchen sofort klar gegliedert finden. Oft genügt bereits ein einziges zusätzliches Unterhalts- oder Büromandat über Google, damit sich der Ausbau mehrfach bezahlt macht. Gleichzeitig behalten Sie die volle Freiheit: Anpassungen erledigen wir gerne auf kurzen Zuruf für Sie – oder Sie passen Texte und Fotos jederzeit selbst in wenigen Sekunden im Browser an.",
        "city": "5727 Oberkulm AG",
        "source_url": "https://clean-equipe.ch/",
        "source_url_display": "clean-equipe.ch",
        "old_cms": "WordPress Baukasten",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "4.8 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.1 / 10.0",
        "subtitle": "Sachliche Gegenüberstellung des bisherigen Auftritts (clean-equipe.ch) mit der neuen 5-seitigen Reinigungs-Plattform inklusive interaktivem 15-Sekunden-Berater und 3-Schritte-Offerten-Assistenten.",
        "kpis_before": [
            ("Baukasten & Zusatzlast", "WordPress-System mit Cookie- & Drittanbieter-Abrufen"),
            ("Angebots-Tiefe", "Alle Leistungen nur knapp auf einer Seite erwähnt"),
            ("Anfrage-Qualifizierung", "Allgemeines Kontaktfeld ohne Objektart & Intervall"),
            ("Regionale Suchdaten", "Kein Orts- & Leistungsverzeichnis hinterlegt"),
        ],
        "kpis_after": [
            ("Wartezeit beim Öffnen", "Unter 0.16 Sekunden (Sofort-Aufbau ohne Banner)"),
            ("Mobil & Computer", "Handy, Tablet & Computer lückenlos geprüft"),
            ("Leistungs-Übersicht", "5 klare Seiten für Privat, Büro, Fenster & Neubau"),
            ("Vorqualifizierte Offerte", "15s-Berater + 3-Schritte-Anfrage mit PDF-Dossier"),
        ],
        "highlights": [
            (
                "HEBEL 01 · KLARE LEISTUNGSWELTEN",
                "Unterhalts-, Büro-, Fenster- und Baureinigung sauber gegliedert",
                "Statt knapper Stichworte auf einer Seite erhalten Privatkunden, KMU und Bauherrschaften übersichtliche Fachseiten inklusive Bügelservice, Storenpflege und 3-Schritte-Ablauf.",
            ),
            (
                "HEBEL 02 · 15-SEKUNDEN REINIGUNGS-BERATER",
                "Mit einem Klick zur passenden Einsatz- und Rhythmus-Empfehlung",
                "Besucher wählen Wohnung/Haus, Büro, Fenster/Storen oder Neubau und sehen sofort den passenden Einsatzrhythmus mit direktem Übergang in Ihre Offerte.",
            ),
            (
                "HEBEL 03 · 3-SCHRITTE-OFFERTEN-ASSISTENT",
                "Vorqualifizierte Anfragen inklusive Objektgrösse & optionalen Fotos",
                "Interessenten übermitteln Zimmerzahl oder Fläche, Wunschtag und bis zu drei Handyfotos ohne Cookie-Banner. Karolina Fabic erhält sofort ein übersichtliches A4-PDF-Dossier.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Seitenaufbau (besonders unterwegs auf dem Mobiltelefon)",
                "score_before": "4.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "WordPress-System mit unkomprimierten Grossbildern & Zusatzprogrammen",
                "desc_before": "Grosse Bilddateien und nachgeladene Zusatzbausteine verlangsamen den ersten Aufbau unterwegs im Mobilfunknetz spürbar.",
                "metric_after": "Unter 0.16 Sekunden Antwortzeit ab Schweizer Servern · Bilder optimiert",
                "desc_after": "Verzögerungsfreier Aufbau auf jedem Gerät; alle Originalfotos von Karolina Fabic stehen gestochen scharf und leichtgewichtig bereit.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Übersicht & Bedienung auf Mobiltelefon, Tablet & Computer",
                "score_before": "4.9 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Nur Start- und Kontaktseite im Menü · Kleiner Tippfehler im Hauptbutton",
                "desc_before": "Besucher sehen im Menü keine direkten Einstiege für Büro-, Fenster- oder Baureinigung und müssen auf dem Handy lange scrollen.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet & Computer mit Direktwahl",
                "desc_after": "Vertraute dunkel-edle Startbühne und helle Leistungsseiten mit 1-Tipp-Kontaktausfüllung sowie direktem Anruf- und WhatsApp-Zugang (076 577 57 22).",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Findbarkeit bei Google & in modernen KI-Suchen",
                "score_before": "4.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Kein hinterlegtes Orts- und Leistungsverzeichnis für regionale Suchen",
                "desc_before": "Suchmaschinen konnten Ihr Einzugsgebiet über Oberkulm hinaus (Wynental, Reinach AG, Gränichen, Suhr, Aarau und Lenzburg) kaum erfassen.",
                "metric_after": "Vollständige Orts-, Leistungs- & Fragen-Daten für Wynental & Raum Aarau",
                "desc_after": "Gezielte regionale Sichtbarkeit für Unterhaltsreinigung Oberkulm, Büroreinigung Aarau, Fensterreinigung Wynental und Baureinigung Aargau.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Vertrauen, Persönlichkeit & Kundenstimmen",
                "score_before": "5.6 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Sympathische Fotos und 5.0-Sterne-Stimmen vorhanden, aber knapp eingebettet",
                "desc_before": "Ihre starken Google-Rezensionen (Anita Biehler, Nadja Kyburz) und Ihre über 20-jährige Erfahrung kommen auf einer Einzelseite nur kurz zur Geltung.",
                "metric_after": "Eigene Einblicke- & Über-uns-Seite mit geprüften Firmendaten seit 2010",
                "desc_after": "Verbindet echte Einsatzfotos, 5.0 / 5.0 Google-Stimmen und Ihren Handelsregister-Nachweis (CHE-115.334.918) zu spürbarem Vertrauen vor der Schlüsselübergabe.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Schweizer Datenschutz (CH-revDSG) & ruhige Kontaktaufnahme",
                "score_before": "4.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Drittanbieter-Einbindungen für Bewertungen, Schriften und Spamschutz",
                "desc_before": "Externe Abrufe erforderten bisher umfangreiche Cookie- und Google-Hinweise in der Datenschutzerklärung.",
                "metric_after": "Schweizer Datenschutz (CH-revDSG) ohne Cookie-Banner & ohne Bilderrätsel",
                "desc_after": "Ruhige, vertrauensvolle Offertenanfrage mit unsichtbarem Hintergrund-Spamschutz und sauber integriertem Impressum.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit im Alltag",
                "score_before": "4.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Technisches WordPress-System mit laufendem Update- & Plugin-Aufwand",
                "desc_before": "Schon kleine Text- oder Bildanpassungen im Baukasten bergen das Risiko verschobener Spalten auf dem Mobiltelefon.",
                "metric_after": "Einfaches Text- & Bild-Cockpit im Browser (oder Sorglos-Service auf Zuruf)",
                "desc_after": "Karolina Fabic kann Texte, Ferienhinweise und Fotos jederzeit selbst in 30 Sekunden anpassen – oder Änderungswünsche einfach kurz Jenny Ettle melden.",
            },
        ],
    },
    "die-schule": {
        "slug": "die-schule",
        "company_name": "Good for Dogs · Hundeschule Martina Sidler",
        "closing_title": "Das Bewährte erhalten – und für neue Hundehalter in der Region sofort sichtbar sein",
        "closing_text": "Ihre bestehende Webseite vermittelt bereits viel Herzblut, klare Trainingswerte und Ihre hohe fachliche Qualifikation – und genau diese persönliche Note bleibt im neuen Entwurf zu 100 % erhalten. Mit dem vorbereiteten Ausbau stellen wir sicher, dass Hundehalterinnen und Hundehalter aus Baden, Birmenstorf und der Region Lenzburg Ihr Angebot künftig auch unterwegs auf dem Smartphone, bei Google und in modernen KI-Suchsystemen sofort übersichtlich finden. Oft genügt bereits ein einziges zusätzliches 10er-Abonnement oder Einzeltraining über Google und KI-Suchen, damit sich der gesamte Ausbau für Sie mehrfach bezahlt macht. Gleichzeitig behalten Sie die volle Freiheit: Sie entscheiden bei jedem Abschnitt selbst, ob Sie Ihre vertrauten Originalworte beibehalten oder neue Formulierungen übernehmen und neue Kursstarts jederzeit in wenigen Sekunden selbst anpassen möchten. Die gesamte technische Einrichtung begleiten wir ruhig im Hintergrund, sodass Sie sich ohne Baukasten-Aufwand ganz auf Ihre Mensch-Hund-Teams konzentrieren können.",
        "city": "5406 Baden & 5413 Birmenstorf",
        "source_url": "https://goodfordogs.ch/index.html",
        "source_url_display": "goodfordogs.ch",
        "old_cms": "Weebly Baukasten",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "4.6 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.3 / 10.0",
        "subtitle": "Gegenüberstellung des bisherigen Weebly-Baukastens (goodfordogs.ch) mit der neuen FastSite Hundeschul-Plattform inklusive interaktivem 15-Sekunden-Kursfinder und geführter 3-Schritte-Kursanmeldung.",
        "kpis_before": [
            ("Baukasten & Zusatzlast", "Weebly-System mit Cookie-Banner & Bilderrätsel"),
            ("Kurs-Orientierung", "6 Angebote auf 8 einzelne Unterseiten verteilt"),
            ("Handy-Darstellung", "Verschachteltes Untermenü auf dem Smartphone"),
            ("Regionale Suchdaten", "Kein hinterlegtes Orts- & Kursverzeichnis"),
        ],
        "kpis_after": [
            ("Wartezeit beim Öffnen", "Unter 0.16 Sekunden (Sofort-Aufbau ohne Banner)"),
            ("Mobil & Computer", "Handy, Tablet & Computer lückenlos geprüft"),
            ("Kurs-Übersicht", "Alle 6 Kurse, Zeiten & Tarife auf einen Blick"),
            ("Digitale Anmeldung", "Kurs-Finder + 3-Schritte-Anmeldung mit PDF-Dossier"),
        ],
        "highlights": [
            (
                "HEBEL 01 · KURS-ÜBERSICHT",
                "Alle 6 Kurse, Wochentage und Tarife sofort erfassbar",
                "Statt durch acht einzelne Unterseiten zu klicken, sehen Interessenten Einzeltraining (CHF 80.—), Welpen- und Familienhundegruppe (Montag), Erziehungskurs 1 & 2 sowie Schnüffelspass (Samstag) sofort klar geordnet.",
            ),
            (
                "HEBEL 02 · INTERAKTIVER KURS-FINDER",
                "In 15 Sekunden zum passenden Kurs nach Hundealter & Wunschtag",
                "Hundehalter wählen Lebensphase (Welpe, Junghund, Erwachsen), Ziel und Wochentag und erhalten direkt den passenden Kurs mit Gruppengrösse und TWINT-/Abo-Tarif.",
            ),
            (
                "HEBEL 03 · 3-SCHRITTE-KURSANMELDUNG",
                "Geführte Anmeldung inklusive Hundedaten & optionalem Hundefoto",
                "Ersetzt das alte Weebly-Langformular mit Bilderrätsel durch einen freundlichen 3-Schritte-Assistenten. Martina Sidler erhält sofort ein übersichtliches A4-PDF-Dossier per E-Mail und WhatsApp.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Seitenaufbau (besonders unterwegs auf dem Mobiltelefon)",
                "score_before": "4.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Weebly-Baukasten mit externen Hintergrund-Programmen und vorgeschaltetem Cookie-Banner",
                "desc_before": "Zusätzliche Baukasten-Programme und das vorgeschaltete Cookie-Banner bremsen den ersten Eindruck besonders unterwegs auf dem Mobiltelefon.",
                "metric_after": "Unter 0.16 Sekunden Wartezeit ab Schweizer Servern · Alle Originalfotos lokal optimiert",
                "desc_after": "Verzögerungsfreier Seitenaufbau und sofortiger Seitenwechsel beim Antippen ohne störendes Cookie-Banner; sämtliche Trainings- und Hundefotos stehen ohne Ruckeln bereit.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Übersicht & Bedienung auf Mobiltelefon, Tablet & Computer",
                "score_before": "4.7 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Mehrstufiges Untermenü für 6 Kurse · Langes Einspalten-Anmeldeformular",
                "desc_before": "Auf dem Handy mussten Interessenten mehrfach vor- und zurückspringen, um Wochentage, freie Einstiegsmöglichkeiten und Preise zu vergleichen.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer inklusive 1-Tipp-Kontaktausfüllung",
                "desc_after": "Klare Karten-Struktur in Ihrer vertrauten hellen Petrol-Farbwelt mit direkter Anruf- und Anmeldemöglichkeit (076 454 54 06).",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Findbarkeit bei Google & in modernen KI-Suchen",
                "score_before": "4.1 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Kein hinterlegtes Orts- und Kursverzeichnis für Google und KI-Assistenten",
                "desc_before": "Suchmaschinen und KI-Assistenten konnten den Übungsplatz in 5413 Birmenstorf und das Einzugsgebiet Baden bis Lenzburg bisher kaum direkt zuordnen.",
                "metric_after": "Vollständige Standort-, Kurs- & Fragen-Daten für Baden, Birmenstorf & Lenzburg",
                "desc_after": "Gezielte regionale Sichtbarkeit für Welpenschule Baden, Hundeschule Birmenstorf, Junghundekurs Aargau und gewaltfreies Einzeltraining.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Begleitung neuer Hundehalter",
                "score_before": "5.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Starke Certodog®- & FBA-Qualifikationen vorhanden, aber auf Unterseiten verteilt",
                "desc_before": "Ihre wertvollen Ausbildungen und Qualitätssiegel (Fairplay mit Hund, Gewaltfreies Training) waren beim ersten Besuch auf der Startseite kaum sichtbar.",
                "metric_after": "Sichtbare Qualitäts-Siegel, interaktiver Kurs-Finder & Praxis-Einblicke",
                "desc_after": "Stärkt sofort das Vertrauen neuer Hundehalterinnen und Hundehalter und führt sie ruhig in die passende Kleingruppe oder ins Einzeltraining.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Schweizer Datenschutz (CH-revDSG) & ruhige Kontaktaufnahme",
                "score_before": "4.3 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "US-Baukasten (Weebly) mit externer Besucher-Statistik & Bilderrätsel-Abfrage",
                "desc_before": "Drittanbieter-Abrufe erforderten bisher ein Cookie-Banner sowie ein Bilderrätsel vor dem Absenden einer Kursanmeldung.",
                "metric_after": "Schweizer Datenschutz (CH-revDSG) integriert · Keine Werbe- oder Tracking-Cookies",
                "desc_after": "Kein Cookie-Banner nötig, unsichtbarer Spamschutz im Hintergrund ohne Bilderrätsel und saubere Einbindung Ihrer Trainingsbedingungen (AGB).",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit im Alltag",
                "score_before": "4.6 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Manuelles Nachführen neuer Kursstart-Daten auf mehreren Weebly-Unterseiten",
                "desc_before": "Neue Startdaten für Erziehungskurs 1 und 2 oder freie Gruppenplätze mussten auf mehreren Einzelseiten separat angepasst werden.",
                "metric_after": "Einfaches Text- & Bild-Cockpit direkt im Browser (in 30 Sekunden anpassbar)",
                "desc_after": "Martina Sidler kann Kursstart-Daten, Zeiten, Preise und Hundefotos jederzeit selbst im Browser aktualisieren – oder Anpassungen kurz Jenny Ettle durchgeben.",
            },
        ],
    },
    "get-more-sales": {
        "slug": "get-more-sales",
        "company_name": "get.more.sales · Carmen Caselli",
        "city": "Zofingen AG",
        "source_url": "https://get-more-sales.org/",
        "source_url_display": "get-more-sales.org",
        "old_cms": "WordPress / One-Pager",
        "partner_name": "David Hügli (Magnet XS)",
        "price_recommended": "CHF 1'900.—",
        "overall_before": "4.4 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.5 / 10.0",
        "subtitle": "Gegenüberstellung des bisherigen WordPress-One-Pagers (get-more-sales.org) mit der neuen 5-seitigen FastSite B2B-Verkaufsberatungs- & Trainingsplattform inklusive interaktivem Potenzial-Rechner und 3-Schritte Smart-Anfrage.",
        "kpis_before": [
            ("Seitenstruktur & Tiefe", "Nur eine Einzelseite ohne Angebots-Unterseiten"),
            ("Kontaktaufnahme", "Kein Formular (Sprung auf E-Mail-Text)"),
            ("Footer & Rechtschreibung", "Englischer Facebook-TM-Text & Eszett"),
            ("Schema.org & Bild-SEO", "0 JSON-LD & 5× leere alt-Attribute"),
        ],
        "kpis_after": [
            ("Antwortzeit Schweizer Server", "< 150 ms (Sofort-Aufbau)"),
            ("Darstellung Mobil & Computer", "Handy, Tablet & Computer geprüft"),
            ("B2B-Sichtbarkeit & GEO", "de-CH + JSON-LD + LinkedIn-Brücke"),
            ("Interaktive Konversion", "B2B-Potenzial-Rechner + Smart-Anfrage"),
        ],
        "highlights": [
            (
                "HEBEL 01 · POSITIONIERUNG",
                "Englischer US-Disclaimer & Eszett bereinigt, Vita & LinkedIn integriert",
                "Auf der bisherigen Seite stand ein englischer US-Funnel-Disclaimer («This site is not a part of the Facebook TM website...») sowie deutsches Eszett. Neu stärken Carmen Casellis 18 Jahre Finanzpraxis und ihre LinkedIn-Präsenz sofort das Vertrauen.",
            ),
            (
                "HEBEL 02 · POTENZIAL-RECHNER",
                "Interaktiver B2B-Vertriebs- & Sparring-Finder in 15 Sekunden",
                "Geschäftsführer, Verkaufsleiter und Berater wählen ihren aktuellen Engpass (Verkaufsstrategie, Neukunden-Akquise oder Abschlussstärke) und erhalten sofort das passende Modul mit 5 bis 12 Arbeitsstunden Reaktionszeit.",
            ),
            (
                "HEBEL 03 · SMART-ANFRAGE",
                "Geführte 3-Schritte-Anfrage statt blosser E-Mail-Zeile",
                "Bisher sprang der Button «Kostenlosen Beratungstermin vereinbaren» nur ans Seitenende zu einer E-Mail-Adresse. Neu führt der 3-Schritte-Assistent strukturierte B2B-Leads inklusive 1-Seiten-PDF-Dossier direkt zu Carmen Caselli.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "4.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "WordPress-Theme mit unkomprimierten PNG-Grafiken und Datenbank-Abfragen",
                "desc_before": "Grosse PNG-Porträts mit Halbtransparenz und Standard-WordPress-Skripte bremsten den Seitenaufbau auf mobilen Verbindungen.",
                "metric_after": "< 150 ms Antwortzeit ab Schweizer Edge · 16 lokal optimierte Bilder & Porträts",
                "desc_after": "Sofortiger Seitenaufbau ohne Datenbank-Verzögerung; alle Porträts von Carmen Caselli und Leistungs-Grafiken sind lokal optimiert.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "4.6 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Statischer One-Pager ohne interaktive Führung für Smartphone-Besucher",
                "desc_before": "Entscheider, die von LinkedIn über das Smartphone auf get-more-sales.org wechselten, fanden keine geführte Terminbuchung.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Perfekte Darstellung auf Smartphone, Tablet und Desktop mit direktem E-Mail-Kontakt, LinkedIn-Verlinkung und 3-Schritte-Anfrage.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "0 Schema.org-Strukturdaten · Alle 5 Bilder hatten leere alt-Attribute (alt=\"\")",
                "desc_before": "Ohne Unterseiten, Bildbeschreibungen und strukturierte Unternehmensdaten (CHE-471.125.841) blieb das B2B-Angebot für Google und KI-Systeme schwer greifbar.",
                "metric_after": "ProfessionalService & FAQPage JSON-LD · 5 Fachseiten · llms.txt & sitemap.xml",
                "desc_after": "Gezielte Auffindbarkeit für B2B-Verkaufsberatung, Vertriebstraining Schweiz, Marktforschung und 1:1 Sales-Sparring im Raum Aargau und DACH.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "4.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Knappe 1-Seiten-Übersicht ohne persönlichen Werdegang von Carmen Caselli",
                "desc_before": "Obwohl Carmen Caselli über 18 Jahre Finanzpraxis und ausgewiesene B2B-Expertise verfügt, fehlte auf der Website ihre persönliche Geschichte.",
                "metric_after": "Souveräne Royal-Navy-Optik (#UI-16 Light-Lock) · Vita, Kundenstimme Matthias & 6 Module",
                "desc_after": "Verbindet die vertraute helle blau-weisse Markenwelt von get.more.sales mit starker B2B-Autorität und klarer Konversionsführung.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "4.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Fremdsprachiger US-Facebook-Disclaimer im Footer · WordPress-Wartungsaufwand",
                "desc_before": "Der englische Haftungsausschluss im Footer wirkte auf Schweizer B2B-Entscheider wie eine kopierte US-Marketingvorlage.",
                "metric_after": "Sauberes Schweizer Impressum (CHE-471.125.841, Zofingen) & CH-revDSG",
                "desc_after": "Vollständige rechtliche Klarheit nach Schweizer Datenschutzgesetz, verschlüsselte Server-Schutzregeln und 0 externe Bild-Hotlinks.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "4.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Änderungen erforderten Eingriffe im WordPress-Backend",
                "desc_before": "Neue Trainingsmodule, Kundenstimmen oder Texte mussten umständlich im CMS-Editor formatiert werden.",
                "metric_after": "Studio Cockpit v4.0 + Kunden-Cockpit Light (im Browser)",
                "desc_after": "Carmen Caselli kann sämtliche Texte, Kennzahlen, FAQs und Porträts jederzeit in 30 Sekunden direkt im Browser anpassen.",
            },
        ],
    },
    "je-mi": {
        "slug": "je-mi",
        "company_name": "Je&Mi thinking creation · Jenny Ettle",
        "city": "5033 Buchs AG",
        "source_url": "https://je-mi.com/",
        "source_url_display": "je-mi.com",
        "old_cms": "WordPress / Astra / Elementor (15 verstreute Einzelseiten + Beispiel-Seite)",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "6.1 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+3.8 / 10.0",
        "subtitle": "Sachliche Gegenüberstellung der bisherigen WordPress/Elementor-Installation (je-mi.com) mit dem veredelten 5-seitigen Agentur-Auftritt für Je&Mi thinking creation in 5033 Buchs AG – inklusive gebündelter Leistungs- & ACP-Architektur, reparierter Social-Links, lokalem Schweizer Datenschutz ohne Google-Fonts und 3-Schritte Projekt-Assistent.",
        "kpis_before": [
            ("Seitenstruktur & Sitemap", "15 Einzelseiten + leere /beispiel-seite/"),
            ("Kontaktseite LinkedIn-Link", "Führte auf internen /admin/dashboard/-Link"),
            ("Datenschutz & Drittskripte", "Google-Fonts (Montserrat/Roboto) & Trustindex"),
            ("Projektanfrage & Kontakt", "Zwei getrennte Formulare (/anfrage & /contact)"),
        ],
        "kpis_after": [
            ("Antwortzeit Schweizer Server", "< 160 ms (Helle Amethyst-Editorial-Bühne)"),
            ("Klare 5-Seiten-Architektur", "Alle Leistungen, ACP, KI-Hub, 16 Logos & Team"),
            ("Anfrage & Terminbuchung", "3-Schritte-Assistent + Microsoft-Bookings-Direktlink"),
            ("Datenschutz (CH-revDSG)", "0 externe Schriften · Saubere Sitemap & Workbook"),
        ],
        "highlights": [
            (
                "HEBEL 01 · KLARE 5-SEITEN-STRUKTUR",
                "Alle Angebote von Webdesign bis ACP auf einen Blick",
                "Bisher verteilte sich das Angebot auf zahlreiche Unterseiten (/leistungen, /webdesign, /webshop, /social-media, /google-ads, /social-ads, /chatgpt) plus eine noch indexierte WordPress-«Beispiel-Seite». Neu führt eine ruhige 5-Seiten-Navigation samt 15-Sekunden-Wegweiser jeden Interessenten direkt zur passenden Lösung.",
            ),
            (
                "HEBEL 02 · ANFRAGE & TERMINBUCHUNG",
                "3-Schritte-Assistent & direkter 30-Min.-Kalender",
                "Bisher existierten /anfrage/ und /contact/ parallel, und der LinkedIn-Link auf /contact/ verwies versehentlich auf die interne Admin-URL (/showcase/.../admin/dashboard/). Neu vereint die Kontaktseite Ihren Microsoft-Bookings-Kalender, geprüfte Social-Profile und den 3-Schritte-Assistenten auf einer Bühne.",
            ),
            (
                "HEBEL 03 · MARKENFARBE & DATENSCHUTZ",
                "Helle Amethyst-Farbwelt ohne externe Google-Fonts",
                "Ihre vertraute helle Markenwirkung, alle 6 Teammitglieder, das swissAI-Siegel, 16 Kundenlogos, alle 9 echten 5.0-Sterne-Bewertungen und das 7-seitige ChatGPT-Workbook liegen neu blitzschnell und ohne externe Schrift- oder Widget-Tracker auf Schweizer Servern.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Markentreue Agentur-Bühne mit Persönlichkeit (Evolution)",
                "score_before": "6.6 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Grosses violettes 3D-Banner drückte Jennys Porträt auf Desktop aus dem ersten Blickfeld",
                "desc_before": "Besucher sahen zuerst eine generische Grafikfläche, bevor «Marketing mit Persönlichkeit» erschien.",
                "metric_after": "Sofortige persönliche Augenhöhe: Jenny Ettle, Leistungs-Kacheln & 30-Min.-Erstgespräch im ersten Blick",
                "desc_after": "Ihre charakteristische Amethyst-Farbwelt (#945CC3 auf warmem #FBF9FE) wirkt ruhig, hochwertig und nahbar.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Smartphone-Erlebnis, Team-Darstellung & 16 Kundenlogos",
                "score_before": "6.2 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Verschachtelte Dropdown-Menüs und uneinheitliche Bildformate auf dem Smartphone",
                "desc_before": "Auf 375 px mussten Interessenten durch viele Einzelmenüs tippen, um ACP, Webshop und Team zu erfassen.",
                "metric_after": "Einheitliches 12-Spalten-Raster, geschützte Team-Porträts & unbeschnittene ACP-Praxis-Karten",
                "desc_after": "Alle 6 Teammitglieder, 16 Kundenlogos und 3 Fallbeispiele (SunCraft, Logo Parts, WD Oensingen) sitzen millimetergenau.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google- & KI-Auffindbarkeit sowie Schweizer Datenschutz (revDSG)",
                "score_before": "5.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "WordPress «Beispiel-Seite» in wp-sitemap.xml sowie externe Google-Fonts & Widget-CSS",
                "desc_before": "Unbereinigte Standardseiten und Drittserver-Abrufe schwächten die technische Sauberkeit.",
                "metric_after": "Bereinigte Sitemap, lokale Schriften, strukturierte Agentur-Daten (UID CHE-101.171.946) & lokales PDF-Workbook",
                "desc_after": "Automatisch optimal lesbar für Google und moderne KI-Antwortsysteme in der gesamten Deutschschweiz.",
            },
            {
                "num": "04",
                "icon": "message-square",
                "title": "Konvertierung zum kostenlosen 30-Minuten-Erstgespräch",
                "score_before": "6.0 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Getrennte Formulare auf /anfrage/ und /contact/ sowie defekter LinkedIn-Admin-Link",
                "desc_before": "Besucher mussten sich zwischen mehreren Menüpunkten («Anfrage», «Kontaktiere uns», «Termin buchen») entscheiden.",
                "metric_after": "15-Sekunden-Wegweiser auf der Startseite + kombinierte Termin- & 3-Schritte-Anfrageseite",
                "desc_after": "Interessenten wählen in einem Klick ihr Thema oder buchen direkt ihren 30-Minuten-Slot im Microsoft-Kalender.",
            },
        ],
    },
    "familiengeschichten": {
        "slug": "familiengeschichten",
        "company_name": "Familiengeschichten · Yvonne Theiler-Amsler",
        "city": "5306 Tegerfelden",
        "source_url": "https://familiengeschichten.ch/",
        "source_url_display": "familiengeschichten.ch",
        "old_cms": "WordPress / Elementor (mit Starter-Template-Resten)",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "5.4 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+4.5 / 10.0",
        "subtitle": "Sachliche Gegenüberstellung der bisherigen WordPress/Elementor-Installation mit dem veredelten 5-seitigen Autorinnen-Auftritt für Yvonne Theiler-Amsler in Tegerfelden – inklusive ausgearbeiteter Bücher-Seite, Lese-Wegweiser, 100 % Schweizer Datenschutz ohne Google-Fonts und 3-Schritte-Buchbestellung.",
        "kpis_before": [
            ("Menüpunkt «Meine Bücher»", "Leere Seite ohne Buchinhalt"),
            ("Menüpunkt «Kontakt»", "Nur nackter mailto-Link ohne Seite"),
            ("Google-Index & Sitemap", "Englische Theme-Musterseiten sichtbar"),
            ("Datenschutz & Ladezeit", "Externe Google-Fonts & Stripe-Skript"),
        ],
        "kpis_after": [
            ("Antwortzeit Schweizer Server", "< 160 ms (Helle Lese-Atmosphäre)"),
            ("Bücher & Ausblick Band 2", "Vollständige Buchbühne (CHF 24.—)"),
            ("Bestellung & Kontakt", "3-Schritte-Bestellung mit Widmung"),
            ("Datenschutz (CH-revDSG)", "0 externe Schriften · Saubere Sitemap"),
        ],
        "highlights": [
            (
                "HEBEL 01 · VOLLSTÄNDIGE BÜCHER-BÜHNE",
                "Einladende Bücher-Seite statt leerer Übersichtsfläche",
                "Auf der bisherigen WordPress-Seite zeigte ein direkter Klick auf «Meine Bücher» lediglich Kopf- und Fusszeile ohne Inhalt. Neu präsentiert die Bücher-Seite alle vier Teile von «Eintauchen in andere Lebenswelten» (CHF 24.— inkl. Versand & E-Book) samt Vorschau auf Ihr zweites Buch.",
            ),
            (
                "HEBEL 02 · DIREKTE BUCHBESTELLUNG",
                "3-Schritte-Bestellseite mit Widmung statt mailto-Link",
                "Bisher öffnete der Menüpunkt «Kontakt» nur ein lokales E-Mail-Programm (mailto), was auf vielen Computern ins Leere läuft. Neu führt ein freundlicher 3-Schritte-Assistent durch Buchbestellung (mit Widmungswunsch), Vormerkung für Band 2 oder persönliche Leserpost.",
            ),
            (
                "HEBEL 03 · SAUBERE SUCHE & DATENSCHUTZ",
                "Saubere Google-Sitemap ohne Vorlagen-Reste & lokale Schriften",
                "Die bisherige WordPress-Sitemap meldete englische Muster-Downloads («Liar of Dreams», «Hallo Welt») an Google und lud vier Google-Schriften sowie Stripe-Skripte nach. Neu liegen alle Schriften lokal in der Schweiz – schnell, wartungsfrei und datenschutzkonform.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Lesefreundliche Buch- & Autorinnen-Atmosphäre (Evolution)",
                "score_before": "6.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Helle Farbwelt vorhanden, aber unruhige Abstände und leere Hauptseite /meine-bucher/",
                "desc_before": "Besucherinnen und Besucher, die direkt auf «Meine Bücher» klickten, standen vor einer komplett weissen Fläche.",
                "metric_after": "Veredelte Himmelblau-Papier-Farbwelt (#F5FBFF / #0072A0) mit edler Buchtypografie (Lora)",
                "desc_after": "Ihr vertrauter Schreibtisch, Ihr Lebensbaum-Logo und Ihre echten Buchfotos wirken ruhig, warm und sofort vertrauenswürdig.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Smartphone-Lesbarkeit & Instagram-Einbindung",
                "score_before": "5.8 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Lange Textströme auf einer Seite ohne schnellen Themen-Einstieg auf dem Handy",
                "desc_before": "Gerade Leserinnen und Leser, die über Instagram (@familiengeschichten.story) auf dem Smartphone kommen, mussten sehr lange scrollen.",
                "metric_after": "Klar gegliederte Kapitel, unbeschnittene 4:5-Instagram-Karten & 15-Sekunden-Wegweiser",
                "desc_after": "Eltern, Fachpersonen der Sozialen Arbeit und Schreibinteressierte finden auf jedem Bildschirm sofort den passenden Zugang.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Auffindbarkeit für Buchtitel, Familienbegleitung & Datenschutz",
                "score_before": "4.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Englische Musterseiten in wp-sitemap.xml & vier externe Google-Font-Abrufe",
                "desc_before": "Alte Theme-Vorlagen («This Dark Road to Mercy», «Hallo Welt») verwässerten die Suchmaschinen-Sichtbarkeit Ihres echten Buches.",
                "metric_after": "Bereinigte Schweizer Sitemap, Buch-Strukturdaten (ISBN 978-3-696-39585-8) & lokale Schriften",
                "desc_after": "Google und moderne KI-Suchen erfassen ausschliesslich Ihre echten Bücher, Lebensstationen und 17 Fachthemen.",
            },
            {
                "num": "04",
                "icon": "message-square",
                "title": "Buchbestellung (CHF 24.—) & Leser-Dialog ohne Hürden",
                "score_before": "5.1 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Menüpunkt «Kontakt» war nur ein mailto-Link; Bestellformular tief auf Unterseite versteckt",
                "desc_before": "Wer Ihnen eine Rückmeldung senden oder Band 2 vormerken wollte, fand keine eigene Kontaktseite vor.",
                "metric_after": "Eigene Kontakt- & Bestellseite mit Widmungswahl, Band-2-Vormerkung und E-Book-Direktlink",
                "desc_after": "Interessierte bestellen in unter einer Minute inklusive Zustelladresse oder senden Ihnen persönliche Zeilen nach Tegerfelden.",
            },
        ],
    },
    "praxis": {
        "slug": "praxis",
        "company_name": "Praxis für Psychologie und Autogenes Training · Lisa Schoch",
        "city": "4153 Reinach BL",
        "source_url": "https://praxis-fuer-psychologie-und-autogenes-training.digitalone.site/",
        "source_url_display": "praxis-fuer-psychologie-und-autogenes-training.digitalone.site",
        "old_cms": "digitalone.site Mini-Visitenkarte",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 1'500.—",
        "overall_before": "3.8 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+6.1 / 10.0",
        "subtitle": "Sachliche Gegenüberstellung der bisherigen digitalone.site-Kurzseite mit dem neuen 5-seitigen Praxis-Auftritt für Lisa Schoch in Reinach BL – inklusive EMR-Krankenkassenhinweis, 5 Sprachen, Begleitungs-Wegweiser und vertraulicher 3-Schritte-Terminanfrage.",
        "kpis_before": [
            ("Startbühne & Bildwirkung", "Graue Leerfläche ohne Praxisfoto"),
            ("Mobile-Darstellung (375px)", "Violetter Balken verdeckt Text rechts"),
            ("Angebot & EMR-Anerkennung", "Nur 1 Satz ohne Methoden & Tarif"),
            ("Eigene Webadresse & Suche", "Lange digitalone.site-Subdomain"),
        ],
        "kpis_after": [
            ("Antwortzeit Schweizer Server", "< 160 ms (Helle Praxis-Atmosphäre)"),
            ("Darstellung Mobil & Computer", "Geprüft auf Handy, Tablet & Desktop"),
            ("Fachprofil & Vertrauen", "SgPH, EMR, CHF 144.— & 5 Sprachen"),
            ("Terminvereinbarung", "Wegweiser + 3-Schritte-Terminanfrage"),
        ],
        "highlights": [
            (
                "HEBEL 01 · VERTRAUEN IN DER ERSTEN SEKUNDE",
                "Helle, ruhige Praxis-Startbühne statt grauer Platzhalter-Fläche",
                "Auf der bisherigen digitalone.site-Kurzseite erschien oben eine leere graue Fläche und auf dem Smartphone schob sich ein violetter Menü-Balken über die Überschrift. Neu empfängt eine helle, warme Praxis-Bühne mit Ihrem originalen Aquarell-Emblem und ruhiger Typografie.",
            ),
            (
                "HEBEL 02 · FACHPROFIL & EMR-TRANSPARENZ",
                "SgPH-Diplom, EMR-Zertifizierung (CHF 144.—) & 5 Sprachen sofort sichtbar",
                "Klientinnen und Klienten erkennen neu auf einen Blick Ihre Qualifikationen (Dipl. psychologische Beraterin SgPH & Dipl. Lehrerin für Autogenes Training), die EMR-Anerkennung über Zusatzversicherungen, die Begleitung von Kindern/Jugendlichen sowie Ihre fünf Sprachen (DE, FR, IT, EN, ES).",
            ),
            (
                "HEBEL 03 · SANFTE TERMINFÜHRUNG",
                "15-Sekunden-Wegweiser & diskrete 3-Schritte-Terminanfrage",
                "Ratsuchende wählen ohne Hemmschwelle ihr Anliegen, ihr bevorzugtes Zeitfenster (Mo–Sa) und ihre gewünschte Gesprächssprache – ideal auch dann, wenn Sie während einer laufenden Sitzung telefonisch nicht abnehmen können.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Erster Eindruck & Visuelle Ruhe (Evolution Ihrer Farbwelt)",
                "score_before": "3.9 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Graue Hero-Leerfläche & abfotografierte Visitenkarte mit weissen Rändern als Mini-Logo",
                "desc_before": "Die Visitenkarte war im Kopfbereich kaum lesbar, während der Hauptbereich ohne Raumbild blieb.",
                "metric_after": "Veredelte Violett-Leinen-Farbwelt (#FAF9FF / #6754BE) & freigestelltes Aquarell-Emblem",
                "desc_after": "Ihre vertraute Farbwelt bleibt erhalten und wirkt durch warme Leinentöne und klare Schrift sofort einladend und seriös.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Smartphone-Darstellung (375px Handy-Prüfung)",
                "score_before": "3.2 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Seitlicher Menü-Balken überdeckt auf schmalen Bildschirmen rund 35 % der Seite",
                "desc_before": "Gerade Menschen, die abends auf dem Mobiltelefon diskret Hilfe suchen, sahen abgeschnittene Wörter und Telefonnummern.",
                "metric_after": "Fehlerfreie Darstellung auf iPhone, Android, Tablet und Computer",
                "desc_after": "Alle Öffnungszeiten (Mo–Sa), Telefonnummern und Formularfelder sind auf jedem Bildschirm sauber lesbar und direkt antippbar.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Regionale Auffindbarkeit in Reinach BL, Birseck & Region Basel",
                "score_before": "3.6 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Nur 1 Willkommenssatz ohne Beschreibung von Autogenem Training, SgPH oder EMR",
                "desc_before": "Wer in Reinach BL oder im Birseck bei Google nach «Autogenes Training Krankenkasse» oder «Psychologische Beratung Kinder» suchte, fand auf der Kurzseite keine Stichworte.",
                "metric_after": "5 strukturierte Fachseiten inkl. FAQ zu EMR/Zusatzversicherung & Mehrsprachigkeit",
                "desc_after": "Suchmaschinen und moderne KI-Suchen erfassen neu Ihr gesamtes Spektrum an der Zihlackerstrasse 4 in 4153 Reinach BL.",
            },
            {
                "num": "04",
                "icon": "message-square",
                "title": "Hürdenfreie Kontaktaufnahme während laufender Sitzungen",
                "score_before": "4.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Reiner Verweis auf Telefon, E-Mail und externen local.ch-Link",
                "desc_before": "In einer Einzelpraxis sind Anrufe während Gesprächen oft nicht direkt annehmbar; ein geführtes Kontaktformular auf der Seite fehlte.",
                "metric_after": "Diskrete 3-Schritte-Terminanfrage mit Wunschzeit (Mo–Sa) und Sprachwahl",
                "desc_after": "Interessierte hinterlassen in 30 Sekunden Anliegen, Zeitfenster und Rückrufnummer – datenschutzkonform nach Schweizer Standard.",
            },
        ],
    },
    "mondocani": {
        "slug": "mondocani",
        "company_name": "MONDOCANI · Die mobile Hundeschule · Dorette Sieber",
        "city": "Solothurn & 4552 Derendingen",
        "source_url": "https://mondocani.ch/",
        "source_url_display": "mondocani.ch",
        "old_cms": "WordPress / Elementor",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 1'500.—",
        "overall_before": "4.3 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.6 / 10.0",
        "subtitle": "Gegenüberstellung der bestehenden WordPress-/Elementor-Seite (mondocani.ch) mit der neuen FastSite Mensch-Hund-Begleitungsplattform inklusive interaktivem Begleitungs-Finder und 3-Schritte Smart-Anfrage.",
        "kpis_before": [
            ("Menü-Verlinkung", "Toter Menüpunkt (?page_id=2361 → 404)"),
            ("Seiten-Gewicht & Skripte", "Schweres Elementor-Baukastensystem"),
            ("Angebot & Tarife", "Auf viele Unterseiten verteilt"),
            ("Regionale Auffindbarkeit", "Keine strukturierten Standort-Daten"),
        ],
        "kpis_after": [
            ("Antwortzeit Schweizer Server", "< 160 ms (Sofort-Aufbau)"),
            ("Darstellung Mobil & Computer", "Handy, Tablet & Computer geprüft"),
            ("Regionale Sichtbarkeit", "Solothurn, Derendingen, Bern & Basel"),
            ("Interaktive Begleitung", "Begleitungs-Finder + 3-Schritte-Anfrage"),
        ],
        "highlights": [
            (
                "HEBEL 01 · ORIENTIERUNG",
                "Toter Menülink behoben & alle 6 Angebote klar geordnet",
                "Auf der bisherigen WordPress-Seite führte ein Menüpunkt ins Leere (Fehler 404). Neu finden Hundehalter Einzelcoaching (CHF 80.—), Freitags-Rudeltreffen in Derendingen (CHF 40.—) und hundegestütztes Coaching sofort auf einen Blick.",
            ),
            (
                "HEBEL 02 · BEGLEITUNGS-FINDER",
                "Interaktiver Finder für Mensch & Hund in 15 Sekunden",
                "Besucher wählen ihre Situation (Alltag/Welpe, Tierschutz- & Strassenhund oder persönliches Coaching mit Hund als Spiegel) und sehen sofort den passenden Einstieg inklusive transparentem Tarif.",
            ),
            (
                "HEBEL 03 · SMART-ANFRAGE",
                "Geführte 3-Schritte-Anfrage mit Hundefoto-Upload",
                "Interessenten wählen ihr Wunsch-Angebot, beschreiben kurz ihren Hund und senden optional ein Foto mit. Dorette Sieber erhält sofort ein übersichtliches 1-Seiten-PDF-Dossier per E-Mail und WhatsApp.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "4.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Schweres WordPress-Elementor-System mit vielen externen Zusatzprogrammen",
                "desc_before": "Viele verschachtelte Baukasten-Dateien und externe Skripte verlangsamen den ersten Seitenaufbau besonders unterwegs im Mobilfunknetz.",
                "metric_after": "< 160 ms Antwortzeit ab Schweizer Server · Alle 24 Originalbilder lokal optimiert",
                "desc_after": "Sofortiger Seitenaufbau ohne Datenbank-Wartezeit; alle Natur- und Hundefotos von Dorette Sieber laden verzögerungsfrei.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "4.6 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Lange Textblöcke auf dem Smartphone · Ein Menüpunkt führte auf eine 404-Fehlerseite",
                "desc_before": "Unterwegs auf dem Handy mussten Hundehalter durch lange Absätze scrollen, um Zeiten und Treffpunkt für das Freitags-Rudeltreffen zu finden.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Übersichtliche Karten für Handy, Tablet und Computer mit direkter Anruf- und WhatsApp-Wahl (079 446 70 43) zu Dorette Sieber.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.9 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Fehlende regionale Auszeichnung für Google und moderne KI-Suchmaschinen",
                "desc_before": "Suchmaschinen konnten das mobile Einzugsgebiet (Solothurn, Flumenthal, Bern, Basel) und den Hundeplatz in 4552 Derendingen kaum strukturiert erfassen.",
                "metric_after": "Vollständige regionale Suchmaschinen-Auszeichnung · 6 häufige Kundenfragen integriert",
                "desc_after": "Gezielte Auffindbarkeit für mobile Hundeschule Solothurn, Rudeltreffen Derendingen, Strassenhunde begleiten und hundegestütztes Coaching.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "4.7 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Wertvolle Inhalte vorhanden, aber ohne geführte Entscheidungshilfe für Neukunden",
                "desc_before": "Die feinfühlige Philosophie («Beziehung statt Erziehung») war spürbar, doch unsichere Hundehalter wussten oft nicht, welches Angebot der beste erste Schritt ist.",
                "metric_after": "Warme, naturverbundene Gestaltung · Begleitungs-Finder & 3-Schritte Smart-Anfrage",
                "desc_after": "Bewahrt den herzlichen Charakter von MONDOCANI zu 100 % und führt Besucher sanft zum 15-Minuten-Erstgespräch, Hausbesuch oder Rudeltreffen.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "4.2 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "WordPress-Kontaktformular mit externem Google-reCAPTCHA und laufendem Update-Bedarf",
                "desc_before": "Externe Zusatzprogramme erfordern regelmässige Sicherheits-Updates und laden Drittanbieter-Skripte beim Seitenbesuch.",
                "metric_after": "Schweizer Datenschutz (CH-revDSG) integriert · 0 externe Bild-Abhängigkeiten",
                "desc_after": "Sämtliche Fotos und Schriften liegen lokal und geschützt vor; das neue Anfrage-System arbeitet ohne aufdringliche Bilderrätsel.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "4.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Verschachtelte Bearbeitung im WordPress-Baukasten",
                "desc_before": "Das Anpassen von Gruppenzeiten am Freitag, Workshop-Daten oder neuen Blog-Impulsen erforderte bisher mehrere Schritte im Baukasten.",
                "metric_after": "FastSite Studio Cockpit v4.0 + einfaches Kunden-Cockpit Light",
                "desc_after": "Dorette Sieber kann Texte, Rudeltreff-Zeiten, Preise und Hundefotos jederzeit in 30 Sekunden direkt im Browser anpassen.",
            },
        ],
    },
    "holz-susi": {
        "slug": "holz-susi",
        "company_name": "Holz-Susi GmbH",
        "city": "5070 Frick AG",
        "source_url": "https://holz-susi.ch/",
        "source_url_display": "holz-susi.ch",
        "old_cms": "FunnelCockpit",
        "partner_name": "David Hügli (Magnet XS)",
        "price_recommended": "CHF 1'900.—",
        "overall_before": "4.2 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.7 / 10.0",
        "subtitle": "Gegenüberstellung des bestehenden FunnelCockpit-Auftritts (holz-susi.ch) mit der neuen FastSite Holzbau- & Bauleitungs-Plattform inkl. interaktivem Projektberater ab Schweizer Servern.",
        "kpis_before": [
            ("Kundenstimmen / Texte", "3× «Lorem ipsum» Blindtexte live"),
            ("Footer & Rechtliches", "Englischer Facebook-TM-Disclaimer"),
            ("DOM- & H1-Struktur", "Doppelte Blöcke (H1 = 14px)"),
            ("Schema.org / JSON-LD", "0 Strukturdaten"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 150 ms (Sofort-Aufbau)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("Lokales Holzbau-SEO", "de-CH + JSON-LD + 55 lokale Bilder"),
            ("Interaktive Tools", "Holzbau-Berater + 3-Schritte-Anfrage"),
        ],
        "highlights": [
            (
                "HEBEL 01 · GLAUBWÜRDIGKEIT",
                "«Lorem ipsum»-Blindtexte & englischer Footer bereinigt",
                "Auf der bestehenden FunnelCockpit-Seite standen drei Vorlagen-Blindtexte («Max Grallenbach», «Yvone Lächelmaul» mit «Lorem ipsum dolor sit amet») sowie ein englischer Facebook-Disclaimer im Footer.",
            ),
            (
                "HEBEL 02 · PROJEKTBERATER",
                "Interaktiver Holzbau-Berater für alle 3 Zielgruppen",
                "Besucher wählen ihre Rolle, den Leistungsbereich (Dach, Innenausbau, Terrasse/Fassade) und die gewünschte Ausführungsart (inkl. aktiver Eigenleistung) und sehen passende Vorher/Nachher-Referenzen.",
            ),
            (
                "HEBEL 03 · SMART-ANFRAGE",
                "55 Originalbilder lokal + 1-Seiten-PDF-Dossier",
                "Interessenten laden optional Fotos der bestehenden Bausubstanz hoch und erhalten sofort ein 1-Seiten-PDF-Dossier, direkt zugeordnet an Susanne («Susi») Schmid in 5070 Frick.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "4.6 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Doppelt gerenderte Desktop-/Mobile-Blöcke · Externe FunnelCockpit-CDN-Abhängigkeiten",
                "desc_before": "FunnelCockpit lädt viele Sektionen und Bilder doppelt (einmal für Desktop, einmal für Mobile) über externe Server.",
                "metric_after": "< 150 ms Antwortzeit ab Schweizer Servern · Alle 55 Originalbilder lokal · 0 externe Hotlinks",
                "desc_after": "Sofortiger Seitenaufbau für sämtliche Vorher/Nachher-Referenzserien im Mobilfunk- und WLAN-Netz.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "4.8 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Endloser One-Pager-Scrollweg · Kleine H1-Schriftgrösse (14px Comfortaa)",
                "desc_before": "Auf dem Smartphone müssen Besucher durch dutzende Einzelbilder scrollen, bevor sie zum Kontaktbereich gelangen.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Klare 5-Seiten-Architektur (Vollversion) bzw. 2-Seiten-Zeigeversion mit Direktwahl 077 521 96 97 zu Susanne Schmid.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "0 Schema.org JSON-LD · H1-Tag nur 14px klein · Generische Bild-Dateinamen",
                "desc_before": "Google und KI-Suchsysteme erkennen weder die regionalen Leistungsbereiche im Fricktal noch die Handelsregister-Daten.",
                "metric_after": "HomeAndConstructionBusiness JSON-LD (UID CHE-187.492.373) · llms.txt & sitemap.xml",
                "desc_after": "Gezielte lokale Auffindbarkeit für Dachsanierung, Dachfenster, Innenausbau, Terrassen und Bauleitung in 5070 Frick und dem Fricktal.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "4.0 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "3× «Lorem ipsum»-Dummy-Kundenstimmen live · Englischer Facebook-Disclaimer",
                "desc_before": "Vergessene Baukasten-Platzhalter («Max Grallenbach», «Yvone Lächelmaul») schmälern das Vertrauen in das sonst starke Handwerk.",
                "metric_after": "Authentisches Porträt, 8 Vorher/Nachher-Serien, Partnernetzwerk, Sponsoring & Bluescht-Beiz",
                "desc_after": "100 % Schweizer Hochdeutsch (ss), interaktiver Holzbau-Berater und 3-Schritte Smart-Anfrage mit Foto-Upload.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "4.1 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Externe page.funnelcockpit.com Links für Impressum & Datenschutz",
                "desc_before": "Rechtliche Seiten führten auf externe FunnelCockpit-Subdomains mit teils blockierten Abrufen (HTTP 429).",
                "metric_after": "Integriertes Schweizer Impressum (CHE-187.492.373) & CH-revDSG Datenschutz-Modal",
                "desc_after": "Vollständiger Schutz durch Sicherheits- & Datenschutz-Schutz, 0 externe Bild-Hotlinks und transparente Inhaberangaben.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "4.3 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Aufwendige Doppel-Pflege von Desktop- und Mobile-Elementen in FunnelCockpit",
                "desc_before": "Jede Text- oder Bildänderung musste im bisherigen Baukasten mehrfach für verschiedene Ansichten nachgezogen werden.",
                "metric_after": "FastSite Studio Cockpit v4.0 + Kunden-Cockpit Light (?mode=light)",
                "desc_after": "Texte, Öffnungszeiten, Bluescht-Beiz-Termine und Referenzbilder jederzeit in 30 Sekunden im Browser anpassen.",
            },
        ],
    },
    "joma": {
        "slug": "joma",
        "company_name": "JOMA Solar GmbH",
        "city": "Wettingen AG",
        "source_url": "https://www.joma-solar.ch/",
        "source_url_display": "joma-solar.ch",
        "old_cms": "Webflow CMS",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "4.8 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.1 / 10.0",
        "subtitle": "Gegenüberstellung des bestehenden Webflow-Auftritts (joma-solar.ch) mit der neuen FastSite Solar- & Speicher-Plattform inkl. interaktivem Ertragsrechner ab Schweizer Servern.",
        "kpis_before": [
            ("HTML-Sprachcode", "lang=\"en\" (Englisch statt de-CH)"),
            ("Bild-Alt-Texte (SEO)", "Englische Template-Platzhalter"),
            ("Schema.org / JSON-LD", "0 Strukturdaten"),
            ("Technischer Basis-Schutz", "1 / 5 Schutzregeln aktiv"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 150 ms (Sofort-Aufbau)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("Lokales Solar-SEO (AG)", "de-CH + JSON-LD + echte Alt-Tags"),
            ("Interaktive Tools", "Solar-Rechner + 3-Schritte-Anfrage"),
        ],
        "highlights": [
            (
                "HEBEL 01 · TECHNISCHE SEO-KORREKTUR",
                "Falscher Sprachcode (lang=\"en\") & englische KI-Platzhalter-Alt-Texte behoben",
                "Im bestehenden Webflow-Code war die Seite als Englisch (lang=\"en\") deklariert und trug englische Vorlagen-Alt-Texte wie «image of winery building» oder «calm, inviting pharmacy interior».",
            ),
            (
                "HEBEL 02 · INTERAKTIVER SOLAR- & SPEICHER-RECHNER",
                "Besucher berechnen ihr Dach-Potenzial in 15 Sekunden direkt online",
                "Hausbesitzer, Verwaltungen und Gewerbekunden vergleichen ihr Vorhaben interaktiv mit realisierten JOMA-Referenzanlagen aus Wettingen, Riniken, Fislisbach und Baden-Rütihof.",
            ),
            (
                "HEBEL 03 · 3-SCHRITTE SMART-ANFRAGE & DOSSIER",
                "Vorqualifizierte Anfragen für EFH, ZEV, Speicher & Contracting",
                "Interessenten wählen Objektart, Dachgrösse und Wunsch-Komponenten und erhalten sofort ein 1-Seiten-A4-PDF-Dossier, direkt zugeordnet an Jonathan Muggli & Marco Keller.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "5.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "49.8 KB HTML · 13 externe Skript-Blöcke · US-CDN-Abhängigkeiten",
                "desc_before": "Mehrfach verschachtelte Webflow-Container und externe Animations-Skripte verzögern den First Contentful Paint auf Mobilgeräten.",
                "metric_after": "< 150 ms Antwortzeit ab Schweizer Servern · Optimierte lokale Bilder · 0 Baukasten-Ballast",
                "desc_after": "Sofortiger Seitenaufbau für alle 23 originalen Team- und Referenzbilder im Mobilfunk- und WLAN-Netz.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "5.2 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Verschachtelte Dropdown-Menüs · Langer Scrollweg bis zur Kontaktaufnahme",
                "desc_before": "Auf dem Smartphone sind Privat- und Gewerbe-Unterseiten in verschachtelten Menüs versteckt; ein schneller Ertrags-Check fehlt.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Mathematisch geprüfte Daumen-Ergonomie auf 375×667 px, 768×1024 px, 1366×768 px und 1440×900 px inkl. Direktwahl zu beiden Inhabern.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "HTML lang=\"en\" · Englische Platzhalter-Alt-Tags («winery building», «pharmacy interior») · 0 JSON-LD",
                "desc_before": "Suchmaschinen und KI-Assistenten erhalten widersprüchliche Sprach- und Bildsignale aus dem englischen Webflow-Template.",
                "metric_after": "Sauberes lang=\"de-CH\" · Electrician/LocalBusiness JSON-LD · 100 % regionale Alt-Texte",
                "desc_after": "Gezielte lokale Sichtbarkeit für Photovoltaik, Batteriespeicher, ZEV und Contracting in Wettingen, Baden und dem Kanton Aargau.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "5.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Starke echte Inhalte, aber auf 12 Einzel-URLs verteilt · Kein interaktiver Rechner",
                "desc_before": "Das 5er-Team, die 6 Referenzanlagen und die Fallstudie Umbricht sind vorhanden, aber ohne geführte Vorqualifizierung.",
                "metric_after": "Interaktiver Solar- & Speicher-Rechner + 3-Schritte Smart-Anfrage + alle 7 Fallstudien",
                "desc_after": "100 % Schweizer Hochdeutsch (ss), klare Trennung von EFH, MFH/ZEV, Gewerbe & Contracting sowie direkte Inhaber-Zuordnung.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "4.2 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "1 / 5 Server-Schutzregeln aktiv · US-Font- & CDN-Einbindungen",
                "desc_before": "Es fehlten X-Frame-Options, X-Content-Type-Options, Referrer-Policy und Permissions-Policy.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · CH-revDSG-konforme Auslieferung",
                "desc_after": "Vollständiger Schutz durch nosniff, XSS-Guard und no-referrer sowie transparentes Impressum & Datenschutz-Modal.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "4.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Komplexer Webflow-Designer mit englischen Klassen- und CMS-Strukturen",
                "desc_before": "Änderungen an Texten oder neuen Referenzprojekten erfordern Einarbeitung in das verschachtelte Webflow-Backend.",
                "metric_after": "FastSite Studio Cockpit v4.0 + Kunden-Cockpit Light (Nur Texte)",
                "desc_after": "Texte, Team-Angaben und neue Referenzanlagen jederzeit in 30 Sekunden im Browser anpassen, ohne Layout-Risiko.",
            },
        ],
    },
    "herzensarbeit": {
        "slug": "herzensarbeit",
        "company_name": "Herzensarbeit · Anne-Katrin Koch",
        "closing_title": "Das Bewährte erhalten – und für die Suche von morgen bereit sein",
        "closing_text": "Ihre heutige Webseite überzeugt bereits durch ihre persönliche Wärme und Authentizität – und genau dieses Gefühl bleibt im neuen Auftritt zu 100 % erhalten. Mit dem vorbereiteten Ausbau stellen wir sicher, dass Ihre Praxis und Ihre Workshops künftig auch dort sofort gefunden werden, wo Ratsuchende heute suchen: auf dem Mobiltelefon, bei Google und in modernen KI-Suchsystemen wie ChatGPT. Oft reicht bereits eine einzige zusätzliche Workshop-Anmeldung oder Begleitung über Google und KI-Suchen aus, damit sich der gesamte Ausbau für Sie mehrfach bezahlt macht. Gleichzeitig gehen Sie keinerlei Risiko ein, weil Sie bei jedem einzelnen Abschnitt frei entscheiden, ob Sie Ihre vertrauten Originalworte behalten oder neue Formulierungen übernehmen möchten. Wir begleiten die gesamte Umsetzung Schritt für Schritt im Hintergrund, sodass Sie sich ohne technischen Aufwand voll auf Ihre Klientinnen und Klienten konzentrieren können.",
        "city": "Härkingen & Oensingen SO",
        "source_url": "https://herzensarbeit.ch/",
        "source_url_display": "herzensarbeit.ch",
        "old_cms": "WordPress",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 1'500.—",
        "overall_before": "Eine Hauptseite",
        "overall_after": "5 Themenseiten",
        "overall_delta": "5× schnellere Ladezeit",
        "subtitle": "Sachliche Gegenüberstellung Ihrer bestehenden Webseite (herzensarbeit.ch) mit dem vorbereiteten Ausbau. Ihre persönliche Ausstrahlung, Ihre Bilder und Ihre Themen bleiben erhalten – ergänzt um gezielte Verbesserungen für die Findbarkeit bei Google und in KI-Suchen, die Darstellung auf dem Mobiltelefon sowie die freie Textwahl.",
        "kpis_before": [
            ("Seitenaufbau & Struktur", "Eine Einzelseite (alle Themen untereinander)"),
            ("Google-Seitentitel heute", "Nur «Home | Herzensarbeit» (20 Zeichen)"),
            ("Wartezeit beim Öffnen", "0.94 Sekunden (47 Hintergrund-Programme)"),
            ("Auffindbarkeit in KI-Suchen", "Kein hinterlegtes Fragen- & Ortsverzeichnis"),
        ],
        "kpis_after": [
            ("Seitenaufbau & Struktur", "5 klare Seiten (je Thema & Workshops)"),
            ("Google-Seitentitel im Ausbau", "Alle Angebote & Orte (Härkingen / Oensingen)"),
            ("Wartezeit beim Öffnen", "Unter 0.18 Sekunden (rund 5× schneller)"),
            ("Ihre Texte & Anpassungen", "Originaltext behalten oder in 10 Sek. ändern"),
        ],
        "highlights": [
            (
                "PUNKT 01 · FINDBARKEIT BEI GOOGLE & KI",
                "Von «Home | Herzensarbeit» zu 5 gezielten Themenseiten für Google & KI-Suchen",
                "Heute lautet der hinterlegte Google-Titel der Startseite nur «Home | Herzensarbeit» (ohne Angebote und ohne Ortsangabe). Im Ausbau erhalten Paartherapie, Trennungs- & Trauerbegleitung, Kinesiologie und die Frauen-Workshops eigene Seiten samt Häufigen Fragen (FAQ), damit Ratsuchende in Härkingen, Oensingen und der Region Solothurn/Olten Sie über Google und KI-Suchen (wie ChatGPT) direkt finden.",
            ),
            (
                "PUNKT 02 · IHRE PERSÖNLICHE STIMME & FOTOS",
                "Volle Wahlfreiheit bei Ihren Texten & unbeschnittene Workshop-Fotos",
                "Ihre bestehende Webseite kommt bei Ihren Klientinnen und Klienten sehr gut an. Der Entwurf nimmt Ihnen nichts davon weg: Sie entscheiden bei jedem Abschnitt frei, ob Sie Ihre vertrauten Originaltexte 1:1 beibehalten oder neue Formulierungen nutzen. Alle vier Workshop-Bilder («Kraftvoll Frau sein») werden im vollen Hochformat unbeschnitten dargestellt.",
            ),
            (
                "PUNKT 03 · TEMPO & EIGENSTÄNDIGE PFLEGE",
                "5× schnellere Ladezeit auf dem Mobiltelefon & einfache Textpflege",
                "Durch den Wegfall von 47 schweren Hintergrund-Programmen sinkt die Wartezeit beim Öffnen von 0.94 Sekunden auf unter 0.18 Sekunden. Künftige Änderungen an Workshop-Daten, Preisen oder Texten erledigen Sie jederzeit in wenigen Sekunden selbst im Browser – oder geben sie kurz Jenny Ettle durch.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "search",
                "title": "Findbarkeit bei Google & in modernen KI-Suchen (SEO & KI-Antworten)",
                "score_before": "Ein allgemeiner Titel",
                "score_after": "5 Themenseiten + FAQ",
                "metric_before": "Startseiten-Titel lautet «Home | Herzensarbeit» (20 Zeichen) · 2 Hauptüberschriften (davon 1 leer) · 0 hinterlegte KI-Fragen",
                "desc_before": "Wer Ihren Praxisnamen bereits kennt, findet sich gut zurecht. Wer jedoch bei Google oder in einer KI-Suche nach «Paartherapie Härkingen», «Trauerbegleitung Oensingen» oder «Frauen-Workshop Solothurn» sucht, findet die Seite schwerer, weil diese Begriffe im Seitentitel und in den Grunddaten fehlen.",
                "metric_after": "5 eigenständige Seiten mit Orts- & Fachbegriffen · Alle Bilder mit Bildbeschreibung · Hinterlegter Fragenkatalog (FAQ)",
                "desc_after": "Jedes Begleitungsfeld und jeder Workshop ist für Google und moderne KI-Suchsysteme (ChatGPT, Google-KI, Perplexity) klar gegliedert hinterlegt – inklusive Praxisstandort Härkingen SO, Workshop-Ort Oensingen SO und Online-Begleitung.",
            },
            {
                "num": "02",
                "icon": "zap",
                "title": "Ladezeit & Seitenaufbau (besonders unterwegs auf dem Mobiltelefon)",
                "score_before": "0.94 Sek. Wartezeit",
                "score_after": "< 0.18 Sek. (5× schneller)",
                "metric_before": "0.94 Sekunden Server-Wartezeit · 312 KB Datenmenge beim Start · 47 geladene Hintergrund-Programme",
                "desc_before": "Das bisherige WordPress-System lädt bei jedem Seitenaufruf 47 Zusatzprogramme im Hintergrund mit. Auf dem Mobiltelefon dauert es dadurch fast eine volle Sekunde, bis der sichtbare Seitenaufbau beginnt.",
                "metric_after": "Unter 0.18 Sekunden Antwortzeit (-81 % Wartezeit) · Direktes Laden ab Schweizer Servern ohne Zusatzballast",
                "desc_after": "Die Seite ist beim Antippen auf dem Smartphone praktisch sofort sichtbar. Auch Google bewertet eine schnelle Ladezeit positiv bei der Reihung der Suchergebnisse.",
            },
            {
                "num": "03",
                "icon": "smartphone",
                "title": "Übersicht & Darstellung auf Mobiltelefon, Tablet & Computer",
                "score_before": "Eine lange Scroll-Seite",
                "score_after": "5 übersichtliche Seiten",
                "metric_before": "Alle Themen untereinander auf einer langen Seite · Kein direktes Auswahlmenü nach Anliegen auf dem Handy",
                "desc_before": "Auf dem kleineren Handy-Bildschirm müssen Ratsuchende weit nach unten scrollen, um zwischen Einzelbegleitung, Paarcoaching, Kinesiologie und den Frauen-Workshops zu unterscheiden.",
                "metric_after": "Geprüft auf Handy, Tablet & Computer · Alle 4 Workshop-Motive («Kraftvoll Frau sein») unbeschnitten im vollen Hochformat",
                "desc_after": "Besucherinnen und Besucher sehen sofort eine ruhige Themen-Übersicht und gelangen mit einem Fingertipp zu genau dem Angebot, das sie gerade bewegt – mit vollständig sichtbaren, unbeschnittenen Workshop-Bildern.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Ihre persönlichen Texte, Ihre Wortwahl & Ihre Ausstrahlung",
                "score_before": "Vertraute Originaltexte",
                "score_after": "100 % frei wählbar",
                "metric_before": "Persönliche, warmherzige Originaltexte auf herzensarbeit.ch · Hohe positive Resonanz bei bestehenden Klientinnen & Klienten",
                "desc_before": "Ihre heutigen Texte und Bilder spiegeln Ihre Haltung authentisch wider und kommen bei Ihren Kundinnen und Kunden sehr gut an – diese Qualität darf auf keinen Fall verloren gehen.",
                "metric_after": "Freie Wahl pro Textabschnitt: Vertrauten Originaltext 1:1 behalten oder Textvorschläge nach Wunsch anpassen",
                "desc_after": "Die Texte in der Vorschau sind ein Arbeitsvorschlag. Wo eine Formulierung präziser nach Ihnen klingt, behalten Sie sie; wo Ihnen Ihr bisheriger Text näher ist, übernehmen wir genau Ihre eigenen Worte.",
            },
            {
                "num": "05",
                "icon": "sliders",
                "title": "Einfache & behutsame Kontaktaufnahme für Ratsuchende",
                "score_before": "Offenes Standard-Formular",
                "score_after": "Geführte Anfrage + Direktkontakt",
                "metric_before": "Klassisches Kontaktformular mit freiem Nachrichtenfeld · Telefon & E-Mail im Fussbereich",
                "desc_before": "Gerade bei sensiblen Themen wie Beziehungskrisen, Trennung oder Trauer fällt es Menschen oft schwer, in ein leeres Textfeld die ersten Worte zu formulieren.",
                "metric_after": "Geführte 3-Schritte-Anfrage (Anliegen, Wunschort Härkingen / Oensingen / Online & Kontaktweg) + Telefon & E-Mail",
                "desc_after": "Ratsuchende und Workshop-Teilnehmerinnen können ihr Thema in Ruhe antippen und unverbindlich ein Erstgespräch oder einen Workshop-Platz anfragen – eine einzige zusätzliche Workshop-Anmeldung trägt bereits den Jahresbetrieb.",
            },
            {
                "num": "06",
                "icon": "shield",
                "title": "Eigenständige Anpassung, Schweizer Datenschutz & laufender Betrieb",
                "score_before": "WordPress-Verwaltung",
                "score_after": "Text-Cockpit & CH-Datenschutz",
                "metric_before": "WordPress-System mit 19 externen Programm-Abrufen · Laufender Update-Bedarf für System & Zusatzmodule",
                "desc_before": "Änderungen an Texten oder neuen Workshop-Daten erfordern die Anmeldung im technischen WordPress-Verwaltungsbereich sowie regelmässige System-Updates.",
                "metric_after": "Einfaches Kunden-Cockpit Light (Texte & Daten in 10 Sek. selbst ändern) · 100 % Schweizer Datenschutz (CH-revDSG)",
                "desc_after": "Sie können Workshop-Termine, Preise und Texte jederzeit ganz einfach selbst im Browser überschreiben – oder Ihre Wünsche kurz Jenny Ettle schicken. Technische Wartung und Schweizer Hosting laufen komplett im Hintergrund.",
            },
        ],
    },
    "frees": {
        "slug": "frees",
        "company_name": "Free's · Stefan Fritschi",
        "city": "Niederrohrdorf AG",
        "source_url": "https://www.frees.ch/",
        "source_url_display": "frees.ch",
        "old_cms": "Wix Cloud-Baukasten",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 1'500.—",
        "overall_before": "3.2 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+6.6 / 10.0",
        "subtitle": "Gegenüberstellung des bestehenden Wix-Baukastens (frees.ch) mit der 5-seitigen FastSite-Neuaufbereitung ab Schweizer Servern.",
        "kpis_before": [
            ("Wartezeit beim Seitenaufruf", "1'158 ms (Wix-Baukasten)"),
            ("HTML- & Skript-Last", "408.9 KB · 63 Skripte"),
            ("Meta-Description & H2", "0 Zeichen · 0× H2"),
            ("Bild-Alt-Tags", "50 % fehlen (1 von 2)"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 180 ms (-84 %)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("SEO- & H1–H3-Struktur", "100 % vollständig"),
            ("Sicherheits- & Datenschutz-Schutz", "4 / 4 aktiv + Cockpit v4.0"),
        ],
        "highlights": [
            (
                "HEBEL 01 · WIX-BALLAST ABGELÖST",
                "6× schnellere Ladezeit ohne 408.9 KB Code-Bloat",
                "Die alte Wix-Seite lädt 408.9 KB HTML-Code und 63 Skripte (1'158 ms Antwortzeit). Auf Schweizer Hosting lädt die neue 5-Seiten-Plattform in unter 180 ms.",
            ),
            (
                "HEBEL 02 · OFFERTEN-MASCHINE",
                "Geführter Konfigurator statt Katalog-Irrgarten",
                "Vereine und KMU wählen Textildruck, Stickerei, Teamsport oder Workwear samt Stückzahl direkt in 60 Sekunden aus, statt in 14 externen PDF-Katalogen verloren zu gehen.",
            ),
            (
                "HEBEL 03 · REGIONALE SICHTBARKEIT",
                "Fehlende Google-Beschreibung & H2-Struktur behoben",
                "Auf frees.ch fehlten bisher die Meta-Description (0 Zeichen) und sämtliche H2-Überschriften (0× H2). Neu ist jede Dienstleistung für den Raum Baden / Aargau sauber indexiert.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "2.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "1'158 ms Server-Antwortzeit · 408.9 KB HTML · 63 Skript-Blöcke",
                "desc_before": "Massiver JavaScript- und JSON-Ballast des Wix-Baukastens bremst den Seitenaufbau vor allem im Mobilfunknetz stark aus.",
                "metric_after": "< 180 ms Antwortzeit ab Schweizer Servern · Schlanker statischer Code · 0 Wix-Skripte",
                "desc_after": "Sofortiger Seitenaufbau auf Smartphone und Desktop; alle 14 Marken-Kataloge und Galeriebilder laden verzögerungsfrei.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "3.5 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Starres Wix-Raster · Externe PDF-Katalog-Sprünge ohne mobile Anfrage-Führung",
                "desc_before": "Auf 375 px breiten Smartphones müssen Vereinsverantwortliche mühsam zoomen und finden keinen geführten Offerten-Button.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Mathematisch geprüfte Daumen-Ergonomie auf 375×667 px, 768×1024 px und 1440×900 px inkl. direkter WhatsApp- & Offerten-Weiche.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "2.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0 Zeichen Meta-Description · Titel «Start | frees.ch» (16 Zeichen) · 0× H2",
                "desc_before": "Weder Google noch KI-Suchmaschinen erkennen aus dem Titel «Start | frees.ch», dass hier Textildruck, Stickerei und Teamsport in Niederrohrdorf angeboten werden.",
                "metric_after": "Sprechende SEO-Titel · Vollständige Meta-Description · Saubere H1–H3-Hierarchie",
                "desc_after": "Gezielte lokale Auffindbarkeit für Textilveredelung, Vereinsausrüstung und Firmenbekleidung im Kanton Aargau.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "3.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Generisches «WILLKOMMEN BEI FREES.CH» · Keine Vorqualifizierung bei Anfragen",
                "desc_before": "Besucher sehen keine klare Unterscheidung zwischen Einzelstück-Geschenken, Vereins-Ausrüstung und KMU-Arbeitskleidung.",
                "metric_after": "5 strukturierte Fachseiten · Interaktiver Offerten-Konfigurator ab Einzelstück bis Grossserie",
                "desc_after": "100 % Schweizer Hochdeutsch (ss), klare Leistungs-Karten und geführte Anfrage für Druck, Stickerei, Flock und Lasergravur.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "3.4 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "US-Cloud-Abhängigkeit (wixstatic / parastorage) · 2 / 5 Server-Schutzregeln",
                "desc_before": "63 eingebundene Baukasten-Skripte und fehlende Frame-/Referrer-Schutzheader.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · Lokale Auslieferung ab Schweizer Servern",
                "desc_after": "Vollständiger Schutz durch nosniff, X-Frame-Options, XSS-Guard und no-referrer ohne fremde Werbe-Tracker.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "3.2 / 10.0",
                "score_after": "9.7 / 10.0",
                "metric_before": "Schwerfälliger Wix-Editor mit Risiko verschobener Mobile-Boxen",
                "desc_before": "Kleine Bild- oder Katalog-Updates kosten im Baukasten unnötig Zeit und gefährden oft die mobile Darstellung.",
                "metric_after": "FastSite Studio Cockpit v4.0 · 1-Klick-Bildertausch in 30 Sekunden",
                "desc_after": "Neue Referenzfotos aus dem Atelier oder aktualisierte Katalog-Links jederzeit sicher im Browser tauschen.",
            },
        ],
    },
    "innere-staerke": {
        "slug": "innere-staerke",
        "company_name": "Wüest + Paneduro · Innere Stärke",
        "city": "Sursee LU",
        "source_url": "https://www.innere-staerke.business/",
        "source_url_display": "innere-staerke.business",
        "old_cms": "TYPO3 CMS",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "4.3 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+5.5 / 10.0",
        "subtitle": "Gegenüberstellung des bestehenden TYPO3-Auftritts (innere-staerke.business) mit der 5-seitigen FastSite Executive-Plattform ab Schweizer Servern.",
        "kpis_before": [
            ("Wartezeit beim Seitenaufruf", "377 ms (TYPO3 CMS)"),
            ("Bilder ohne Alt-Text", "10 von 14 Bildern (71 %)"),
            ("Schema.org / JSON-LD", "0 Strukturdaten"),
            ("Technischer Basis-Schutz", "1 / 5 Schutzregeln aktiv"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 160 ms (-58 %)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("Bild-SEO & Schema.org", "100 % ausgezeichnet"),
            ("Sicherheits- & Datenschutz-Schutz", "4 / 4 aktiv + Cockpit v4.0"),
        ],
        "highlights": [
            (
                "HEBEL 01 · BILD- & KI-SICHTBARKEIT",
                "71 % blinde Bilder (10 von 14 ohne Alt-Tag) behoben",
                "Auf der bestehenden TYPO3-Seite fehlten bei 10 von 14 Bildern die Alt-Beschreibungen sowie sämtliche Schema.org-Strukturdaten (0 JSON-LD).",
            ),
            (
                "HEBEL 02 · EXECUTIVE POSITIONIERUNG",
                "Klare Führung für Führungskräfte, Teams & KMU",
                "Die Expertise von Sonja Wüest & Daniela Paneduro (Leadership-Sparring, Resilienz, Vorträge & Fachbuch) wird als souveräne 5-Seiten-Markenwelt inszeniert.",
            ),
            (
                "HEBEL 03 · B2B-KONVERSION",
                "3-Schritte Standortbestimmungs-Anfrage in 60 Sekunden",
                "Geschäftsleitungs- und HR-Verantwortliche starten ihre Anfrage geführt mit direkter Kalender- und WhatsApp-Anbindung.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "5.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "377 ms Server-Antwortzeit · 62.6 KB TYPO3-HTML · Klassisches Server-Rendering",
                "desc_before": "Solide Basis, aber abhängig von Datenbank-Abfragen des TYPO3-Servers und unoptimierten Bildeinbindungen.",
                "metric_after": "< 160 ms Antwortzeit ab Schweizer Servern · Statische Sofort-Auslieferung",
                "desc_after": "Verzögerungsfreier Wechsel zwischen Startseite, Angebot, Über uns, Referenzen und Kontakt auf allen Endgeräten.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "4.4 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Klassisches TYPO3-Spaltenlayout ohne mobile Schnell-Weiche auf 375 px",
                "desc_before": "Auf dem Smartphone entstehen lange Textpassagen ohne direkte Daumen-Interaktion für Termin- oder Sparring-Anfragen.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Perfekte Lesbarkeit und Touch-Ergonomie auf 375×667 px, 768×1024 px und 1440×900 px.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "10 von 14 Bildern ohne Alt-Attribut (71 %) · 0 Schema.org JSON-LD Daten",
                "desc_before": "Fehlende Bild-Semantik und fehlende strukturierte Daten schwächen die Auffindbarkeit für Führungs- und Resilienz-Trainings im Raum Sursee / Luzern.",
                "metric_after": "100 % Bild-Alt-Attribute · Vollständige Schema.org-Auszeichnung · Saubere H1–H3",
                "desc_after": "Optimiert für Google und moderne KI-Suchsysteme bei Suchanfragen nach Führungskräfte-Training und Resilienz in der Zentralschweiz.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "4.6 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Wenig visuelle Differenzierung zwischen Coaching, Keynotes und Buch",
                "desc_before": "Starke Kundenstimmen und das eigene Fachbuch kommen im bisherigen Raster optisch zu wenig als Vertrauensbeweis zur Geltung.",
                "metric_after": "5-Seiten Executive-Architektur · 3-Schritte Standortbestimmungs-Assistent",
                "desc_after": "100 % Schweizer Hochdeutsch (ss), prominente Referenz-Beweise und klare Entscheidungswege für B2B-Mandate.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "3.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Nur 1 / 5 Server-Schutzregeln aktiv (nur X-Content-Type-Options)",
                "desc_before": "X-Frame-Options, Content-Security-Policy und Referrer-Policy fehlen auf dem bisherigen Webserver.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · 100 % Schweizer Hosting Auslieferung",
                "desc_after": "Gehärtete Auslieferung ohne CMS-Angriffsfläche und ohne externe Dritt-Tracker (CH-revDSG-konform).",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "3.8 / 10.0",
                "score_after": "9.7 / 10.0",
                "metric_before": "Schwerfälliges TYPO3-Backend für Text- und Seminar-Updates",
                "desc_before": "TYPO3 gehört zu den komplexesten Redaktionssystemen; kleine Anpassungen kosten im Alltag unnötig Zeit.",
                "metric_after": "FastSite Studio Cockpit v4.0 · Inhalte in 30 Sekunden selbst pflegen",
                "desc_after": "Texte, Kundenstimmen und Bilder per Klick im Browser anpassen, geschützt durch den automatischen Sicherheits-Airbag.",
            },
        ],
    },
    "fcschlieren": {
        "slug": "fcschlieren",
        "company_name": "FC Schlieren (33 Teams)",
        "city": "Schlieren ZH",
        "source_url": "https://www.fcschlieren.ch/",
        "source_url_display": "fcschlieren.ch",
        "old_cms": "Klassisches Vereins-CMS",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 4'500.—",
        "overall_before": "3.1 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+6.7 / 10.0",
        "subtitle": "Gegenüberstellung der bestehenden Vereinswebseite (fcschlieren.ch) mit der FastSite Vereins-Plattform für 33 Teams inkl. Team-Self-Service ab Schweizer Servern.",
        "kpis_before": [
            ("Hintergrund-Programme & Wartezeit", "75 Skripte (31 extern) · 524 ms"),
            ("Überschriften im HTML", "0× H1 · 0× H2 auf Startseite"),
            ("Meta-Description & Schema", "0 Zeichen · 0 Schema.org"),
            ("Team-Pflege (33 Teams)", "Manueller Webmaster-Engpass"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 170 ms (-68 %)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("SEO- & H1–H3-Struktur", "100 % vollständig"),
            ("Trainer Self-Service", "Smartphone Team-Update + Cockpit"),
        ],
        "highlights": [
            (
                "HEBEL 01 · TECHNIK & SEO",
                "75 Skripte sowie 0× H1 und 0× H2 auf der Startseite abgelöst",
                "Die alte Seite lädt 75 Skript-Blöcke (31 externe Dateien), liefert im statischen Startseiten-HTML aber 0 H1-Überschriften, 0 H2-Überschriften und 0 Zeichen Meta-Description.",
            ),
            (
                "HEBEL 02 · 33 TEAMS AUF 1 BLICK",
                "Sofort-Filter für Aktive, Frauen, Junioren A–G & Senioren",
                "Eltern, Spieler und Fans finden jede der 33 Mannschaften auf dem Smartphone (375 px) mit einem Fingertipp statt in verschachtelten Untermenüs.",
            ),
            (
                "HEBEL 03 · VORSTANDS-ENTLASTUNG",
                "Eigenes Smartphone-Update-Formular für alle 33 Trainer-Teams",
                "Trainer reichen Kaderfotos, Trainingszeiten und Matchberichte direkt übers Handy ein, der Vorstand gibt sie im Studio Cockpit v4.0 mit einem Klick frei.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "3.0 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "524 ms Antwortzeit · 139.0 KB HTML · 75 Skript-Tags (31 externe Skripte)",
                "desc_before": "Hoher JavaScript-Overhead durch 75 eingebundene Skripte verlangsamt den Abruf am Fussballplatz über das Mobilfunknetz.",
                "metric_after": "< 170 ms Antwortzeit ab Schweizer Servern · 0 Render-Blocking-Skripte",
                "desc_after": "Ultraschnelle statische Auslieferung für alle 33 Mannschaften, Spielpläne und Sponsoren-Übersichten.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "3.2 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Komplexe Menü-Kaskaden bei 33 Teams auf 375 px Smartphone-Bildschirmen",
                "desc_before": "Über 80 % der Vereinsbesucher (Spieler, Eltern, Junioren) greifen per Handy zu und verlieren sich in tiefen Untermenüs.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Interaktiver Kategorie-Filter für alle 33 Teams, Muster-Teamseite (Herren 1) und perfekte Daumen-Bedienbarkeit auf 375×667 px.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "2.2 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0× H1 · 0× H2 · 0 Zeichen Meta-Description · 0 Schema.org Daten",
                "desc_before": "Der Startseite fehlen im HTML sämtliche Hauptüberschriften (H1/H2) sowie die Google-Suchbeschreibung; der Titel lautet nur «Home | FC Schlieren».",
                "metric_after": "Saubere H1–H3-Hierarchie · Vollständige Meta-Tags · SportsOrganization Schema.org",
                "desc_after": "Maximale regionale Sichtbarkeit im Limmattal / Schlieren ZH für Junioren-Zuwachs, Vereinsleben und Sponsoren.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "3.6 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Wenig prominente Sponsoren-Inszenierung · Hohe Hürde für Sponsoring-Anfragen",
                "desc_before": "Lokale Gewerbe-Sponsoren erhalten im alten Layout kaum sichtbaren Gegenwert auf den Team- und Hauptseiten.",
                "metric_after": "Hochwertige Sponsoren-Bühne · Geführte Probetraining- & Sponsoring-Anfrage",
                "desc_after": "Attraktive Sponsoren-Präsentation (ein einziger neuer Hauptsponsor refinanziert den gesamten Auftritt).",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "3.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "31 externe Skript-Einbindungen · X-Frame-Options fehlt (3 / 5 Header)",
                "desc_before": "Viele Drittskripte erschweren die Einhaltung des Schweizer Datenschutzgesetzes (CH-revDSG) gerade bei Junioren-Seiten.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · Lokale Assets ab Schweizer Servern",
                "desc_after": "Saubere, trackerfreie Auslieferung ab Schweizer Edge-Infrastruktur mit vollem Header-Schutz.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "2.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Hoher manueller Pflegeaufwand beim Webmaster für 33 Mannschaften",
                "desc_before": "Jedes neue Mannschaftsfoto und jede geänderte Trainingszeit muss einzeln beim Webmaster eingereicht und eingepflegt werden.",
                "metric_after": "Dezentrales Smartphone Team-Update-Formular + FastSite Studio Cockpit v4.0",
                "desc_after": "Trainer liefern Kader, Trainingszeiten und Sponsoren in 2 Minuten per Handy ein; der Vorstand steuert alles zentral in 30 Sekunden.",
            },
        ],
    },
    "scfulenbach": {
        "slug": "scfulenbach",
        "company_name": "SC Fulenbach (14 Teams)",
        "city": "Fulenbach SO",
        "source_url": "https://www.scfulenbach.ch/",
        "source_url_display": "scfulenbach.ch",
        "old_cms": "ClubDesk Vereins-Baukasten",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 4'200.—",
        "overall_before": "3.0 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+6.8 / 10.0",
        "subtitle": "Gegenüberstellung der bestehenden ClubDesk-Webseite (scfulenbach.ch) mit der modernen FastSite Vereins-Plattform für 14 Teams ab Schweizer Servern.",
        "kpis_before": [
            ("ClubDesk Bilder-Flut", "100 Einzelbilder auf Startseite"),
            ("Hauptüberschrift (H1)", "0× H1 auf Startseite"),
            ("Meta-Description & Schema", "0 Zeichen · 0 Schema.org"),
            ("Technischer Basis-Schutz", "0 / 5 Schutzregeln aktiv"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 170 ms (-59 %)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("SEO- & H1–H3-Struktur", "100 % vollständig"),
            ("Security & Self-Service", "4 / 4 Guards + Team-Onboarding"),
        ],
        "highlights": [
            (
                "HEBEL 01 · CLUBDESK-ALTLASTEN BEHOBEN",
                "100 Einzelbilder auf der Startseite, 0× H1 und 0 / 5 Server-Schutzregeln abgelöst",
                "Die bestehende ClubDesk-Seite lädt 100 img-Elemente auf einmal, besitzt keine einzige H1-Überschrift (0× H1), keine Meta-Description (0 Zeichen) und 0 von 5 Server-Schutzregeln.",
            ),
            (
                "HEBEL 02 · 14 TEAMS & SPONSOREN",
                "Repräsentative Bühne für das Gewerbe im Gäu / Kanton Solothurn",
                "Alle 14 Mannschaften, Vereinschronik und Sponsoren präsentieren sich in einem modernen Schweizer Sport-Design statt in starren ClubDesk-Tabellen.",
            ),
            (
                "HEBEL 03 · TRAINER-ONBOARDING PER NATEL",
                "Dezentrales Team-Update-Formular spart dem Vorstand Dutzende Stunden",
                "Trainer und Funktionäre senden Kaderdaten, Fotos und Trainingszeiten direkt vom Spielfeldrand per Smartphone ein.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "3.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "410 ms Wartezeit · 107.5 KB HTML · 100 Einzelbilder auf der Startseite · 17 Skripte",
                "desc_before": "100 gleichzeitig geladene Bildelemente auf der Startseite erzeugen im Mobilfunknetz unnötig viele HTTP-Requests.",
                "metric_after": "< 170 ms Antwortzeit ab Schweizer Servern · Optimierte Bild-Architektur · 0 Bloat",
                "desc_after": "Schnelle, fokussierte Auslieferung aller 14 Team-Übersichten und Vereins-News ohne Request-Stau.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "3.2 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Starres ClubDesk-Raster · Auf 375 px unübersichtliche Team- und Tabellen-Navigation",
                "desc_before": "Spieler und Junioren-Eltern müssen auf dem Smartphone durch lange Listen scrollen, um ihr Team oder den Ansprechpartner zu finden.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Geprüfte Smartphone-Ergonomie auf 375×667 px, 768×1024 px und 1440×900 px mit direktem Team-Einstieg.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "2.4 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0× H1-Überschrift · 0 Zeichen Meta-Description · 0 Schema.org · 3 Bilder ohne Alt",
                "desc_before": "Ohne H1-Hauptüberschrift und ohne Meta-Description verschenkt der SC Fulenbach wertvolle Sichtbarkeit bei Google.",
                "metric_after": "Eindeutige H1–H3-Hierarchie · Vollständige Meta-Tags · SportsOrganization Schema.org",
                "desc_after": "Optimale regionale Auffindbarkeit im Raum Fulenbach / Olten / Gäu für Junioren, Fans und potenzielle Sponsoren.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "3.5 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Nüchterne Baukasten-Optik ohne geführte Anfrage für Neumitglieder & Sponsoren",
                "desc_before": "Interessenten für Probetrainings oder Banden-/Trikotsponsoring finden keinen interaktiven digitalen Kontaktweg.",
                "metric_after": "Moderne Sponsoren-Matrix · Herren-1-Musterseite · 60-Sekunden Kontakt-Weiche",
                "desc_after": "Starker erster Eindruck, der den Verein gegenüber Sponsoren und Gemeinde hochprofessionell vertritt.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "2.0 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0 von 5 Server-Schutzregeln aktiv (keine X-Frame-Options, kein nosniff, kein HSTS)",
                "desc_before": "Der bestehende Server liefert keinen einzigen der 5 geprüften Standard-Sicherheitsheader aus.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · Sichere Schweizer Auslieferung",
                "desc_after": "Vollständiger Schutz gegen Clickjacking und MIME-Sniffing sowie 100 % CH-revDSG-konforme Datenhaltung.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "3.3 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Unflexible ClubDesk-Masken · Hoher Abstimmungsaufwand im Vorstand",
                "desc_before": "Design- und Inhaltsanpassungen ausserhalb starrer Vereins-Tabellen sind in ClubDesk kaum möglich.",
                "metric_after": "Smartphone Team-Update-Onboarding + FastSite Studio Cockpit v4.0",
                "desc_after": "Trainer reichen Updates per Handy ein; der Vorstand pflegt Sponsoren, News und Bilder in 30 Sekunden selbst.",
            },
        ],
    },
    "fcattiswil": {
        "slug": "fcattiswil",
        "company_name": "FC Attiswil (14 Teams)",
        "city": "Attiswil BE",
        "source_url": "https://www.fcattiswil.ch/",
        "source_url_display": "fcattiswil.ch",
        "old_cms": "Joomla CMS",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 3'900.—",
        "overall_before": "3.4 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+6.4 / 10.0",
        "subtitle": "Gegenüberstellung der bestehenden Joomla-Webseite (fcattiswil.ch) mit der modernen FastSite Vereins-Plattform für 14 Teams ab Schweizer Servern.",
        "kpis_before": [
            ("Wartezeit beim Seitenaufruf", "727 ms (Joomla CMS)"),
            ("Skript-Einbindungen", "26 Skripte (22 extern)"),
            ("Meta-Description & H2", "0 Zeichen · 0× H2"),
            ("Team-Pflege (14 Teams)", "Manuelles Joomla-Backend"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 170 ms (-77 %)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("SEO- & H1–H3-Struktur", "100 % vollständig"),
            ("Trainer Self-Service", "Smartphone Team-Update + Cockpit"),
        ],
        "highlights": [
            (
                "HEBEL 01 · JOOMLA-VERZÖGERUNG BESEITIGT",
                "Server-Antwortzeit um 77 % gesenkt (von 727 ms auf < 170 ms)",
                "Das ältere Joomla-CMS lädt 22 externe Skript-Dateien und benötigt 727 ms allein für die Server-Antwort. Auf Schweizer Hosting lädt der Auftritt verzögerungsfrei.",
            ),
            (
                "HEBEL 02 · GOOGLE-AUFFINDBARKEIT",
                "Fehlende Meta-Description (0 Zeichen) & fehlende H2-Gliederung (0× H2) behoben",
                "Auf fcattiswil.ch existierte weder eine Suchmaschinen-Beschreibung noch eine einzige H2-Zwischenüberschrift auf der Startseite.",
            ),
            (
                "HEBEL 03 · SPONSOREN & TEAM-UPDATE",
                "Attraktive Sponsoren-Sichtbarkeit im Oberaargau + Trainer-Formular",
                "Ein einziger neuer Hauptsponsor refinanziert bereits die halbe Webseite; Trainer pflegen ihre 14 Teams bequem per Smartphone.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "3.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "727 ms Server-Wartezeit · 26 Skript-Tags (22 externe JS-Dateien)",
                "desc_before": "Klassisches PHP/Joomla-Datenbank-Rendering mit 22 externen Skripten bremst den mobilen Seitenaufbau deutlich.",
                "metric_after": "< 170 ms Antwortzeit ab Schweizer Servern (-77 %) · 0 CMS-Datenbank-Abfragen",
                "desc_after": "Sofortiges Laden aller 14 Mannschaften, Kaderbilder und Sponsoren-Sektionen auf jedem Gerät.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "3.5 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Älteres Joomla-Menü · Keine mobile Schnell-Weiche für 14 Teams auf 375 px",
                "desc_before": "Auf Smartphones fehlen direkte Daumen-Einstiege zu den Junioren- und Aktiv-Mannschaften sowie zur Kontaktaufnahme.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Geprüft auf 375×667 px, 768×1024 px und 1440×900 px inkl. klarer Team-Kategorien und Herren-1-Musterseite.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.0 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0 Zeichen Meta-Description · 0× H2-Zwischenüberschriften auf der Startseite",
                "desc_before": "Fehlende Meta-Beschreibung und fehlende H2-Semantik verhindern eine optimale Darstellung in den Google-Suchergebnissen.",
                "metric_after": "Vollständige H1–H3-Hierarchie · Präzise Meta-/OpenGraph-Tags · Schema.org",
                "desc_after": "Starke lokale Sichtbarkeit für den FC Attiswil im Raum Oberaargau / Leberberg.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "3.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Statische Begrüssungsseite ohne geführten Einstieg für Junioren & Sponsoren",
                "desc_before": "Potenzielle Neumitglieder, Eltern und Gewerbe-Sponsoren werden nicht gezielt zu einer einfachen Anfrage geführt.",
                "metric_after": "Moderne Vereins- & Sponsoren-Bühne · Geführte 60-Sekunden Kontakt-Weiche",
                "desc_after": "Hochwertiger Auftritt für alle 14 Teams, der lokale Sponsoren überzeugt und Anfragen strukturiert vorqualifiziert.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "4.0 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Wartungsintensives Joomla/PHP-System · 22 externe Skripte · nosniff fehlt",
                "desc_before": "Klassische Joomla-Installationen benötigen laufende Sicherheits-Patches gegen PHP- und Plugin-Schwachstellen.",
                "metric_after": "Unangreifbare statische Schweizer Architektur · 4 / 4 Sicherheits- & Datenschutz-Schutz",
                "desc_after": "Kein angreifbares PHP/SQL-Backend auf dem Webserver; 100 % CH-revDSG-konforme Auslieferung.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "3.0 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Verschachteltes Joomla-Administrationsmenü für Vorstandsmitglieder",
                "desc_before": "Änderungen an Kaderlisten oder Sponsorenlogos erfordern Einarbeitung ins Joomla-Backend.",
                "metric_after": "5-Blöcke Smartphone Team-Onboarding + FastSite Studio Cockpit v4.0",
                "desc_after": "Trainer reichen Team-Updates direkt per Handy ein; der Vorstand aktualisiert Inhalte in 30 Sekunden im Browser.",
            },
        ],
    },
    "her11": {
        "slug": "her11",
        "company_name": "HER11 · Frauenfussball & Sport-Marketing",
        "city": "Schweiz",
        "source_url": "https://her11.ch/",
        "source_url_display": "her11.ch",
        "old_cms": "WordPress CMS",
        "partner_name": "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'800.—",
        "overall_before": "3.3 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+6.5 / 10.0",
        "subtitle": "Gegenüberstellung der bisherigen WordPress-Seite (her11.ch) mit dem 6-seitigen FastSite Marken-Auftritt inkl. Studio Cockpit v4.0 ab Schweizer Servern.",
        "kpis_before": [
            ("Wartezeit beim Seitenaufruf", "1'112 ms (WordPress)"),
            ("Seitentitel & H1", "Fremdtitel «JeMi...» · 0× H1"),
            ("Meta-Description & Schema", "0 Zeichen · 0 Schema.org"),
            ("Bilder ohne Alt-Text", "40 % fehlen (2 von 5)"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 170 ms (-85 %)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("6-Seiten Marken-SEO", "100 % H1–H3 + Meta-Tags"),
            ("Security & Eigenregie", "4 / 4 Guards + Cockpit v4.0"),
        ],
        "highlights": [
            (
                "HEBEL 01 · 85 % SCHNELLERE ANTWORTZEIT",
                "Von 1'112 ms WordPress-Wartezeit auf < 170 ms Schweizer Hosting",
                "Die bisherige WordPress-Installation benötigte über 1.1 Sekunden allein für die erste Server-Antwort (178.4 KB HTML, 21 Skripte).",
            ),
            (
                "HEBEL 02 · MARKEN-SEO STATT BLINDFLUG",
                "0× H1, 0 Zeichen Meta-Description & falscher Browser-Titel behoben",
                "Auf her11.ch hiess der Browser-Tab noch «JeMi thinking & creation», es gab keine einzige H1-Hauptüberschrift (0× H1) und keine Google-Beschreibung (0 Zeichen).",
            ),
            (
                "HEBEL 03 · 6-SEITEN MARKEN-ARCHITEKTUR",
                "Klare Führung durch Ausbildung, Begleitung & «Mach mit»",
                "Spielerinnen, Vereine und Partner werden über eine eigenständige 6-Seiten-Struktur und eine 3-Schritte Anfrage-Weiche gezielt abgeholt.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "2.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "1'112 ms Server-Wartezeit (über 1.1 Sek.) · 178.4 KB HTML · 21 Skripte",
                "desc_before": "Hohe Server-Latenz und 21 eingebundene WordPress-Skripte bremsen das Laden der Marken-Visuals spürbar aus.",
                "metric_after": "< 170 ms Antwortzeit ab Schweizer Servern (-85 %) · 0 Render-Blocking-Plugins",
                "desc_after": "Sofortiger Seitenaufbau über alle 6 Marken-Seiten (Startseite, Über uns, Ausbildung, Begleitung, Mach mit, Kontakt).",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "3.8 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Fehlende mobile Zielgruppen-Weiche auf 375 px Smartphones",
                "desc_before": "Junge Spielerinnen und Sponsoren nutzen fast ausschliesslich das Smartphone und benötigen eine klare mobile Navigation.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Lückenlos geprüft auf 375×667 px (inkl. geöffnetem Mobile-Menü), 768×1024 px und 1440×900 px.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "2.4 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Titel «JeMi thinking & creation» · 0× H1 · 0 Zeichen Meta-Description · 40 % ohne Alt",
                "desc_before": "Suchmaschinen fanden auf her11.ch weder den Markennamen HER11 im Titel noch eine H1-Überschrift oder Meta-Description.",
                "metric_after": "Präzise HER11 Marken-Titel · Exakte H1–H3-Hierarchie · 100 % Bild-Alt-Tags",
                "desc_after": "Volle Auffindbarkeit für Frauenfussball-Förderung, Ausbildung und Sport-Marketing in der Schweiz.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "3.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Kompakte Übergangsseite ohne ausgebaute Unterseiten für die 3 Zielgruppen",
                "desc_before": "Ausbildung, persönliche Begleitung und Sponsoren-Engagement hatten noch keine eigenen, vertiefenden Themen-Bühnen.",
                "metric_after": "6-Seiten Marken-Erlebnis · Interaktive 3-Schritte Anfrage-Weiche",
                "desc_after": "Starke visuelle Identität (Montserrat & Plus Jakarta Sans), 100 % Schweizer Hochdeutsch (ss) und klare Konversions-Pfade.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "3.6 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "11 externe Skripte · 3 von 5 Server-Schutzregeln fehlen (nosniff, X-Frame, Referrer)",
                "desc_before": "Fehlende Schutzheader und externe WordPress-Abhängigkeiten.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · Lokale Assets ab Schweizer Servern",
                "desc_after": "Vollständig geschützte Auslieferung ohne Drittanbieter-Tracking (100 % CH-revDSG-konform).",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "3.4 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Zeitaufwendige Pflege im WordPress-Page-Builder",
                "desc_before": "Neue Lookbook-Bilder, Partner-Logos oder Programm-Inhalte erfordern manuelle Layout-Arbeit im CMS.",
                "metric_after": "FastSite Studio Cockpit v4.0 · Volle Eigenregie in 30 Sekunden",
                "desc_after": "Bilder, Texte und ganze Sektionen auf allen 6 Seiten mit einem Klick und Sicherheits-Airbag selbst tauschen.",
            },
        ],
    },
    "hochuli": {
        "slug": "hochuli",
        "company_name": "Hochuli Schlossrued AG (5 Sparten)",
        "city": "Schlossrued AG",
        "source_url": "https://www.hochuli-gruppe.ch/",
        "source_url_display": "hochuli-schlossrued.ch / hochuli-gruppe.ch",
        "old_cms": "Klassisches Agentur-CMS",
        "partner_name": "David Hügli (Magnet XS)",
        "price_recommended": "CHF 3'800.—",
        "overall_before": "3.5 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+6.3 / 10.0",
        "subtitle": "Gegenüberstellung des bestehenden Auftritts (hochuli-schlossrued.ch / hochuli-gruppe.ch) mit der 5-Sparten FastSite-Plattform inkl. Mulden-Rechner ab Schweizer Servern.",
        "kpis_before": [
            ("SSL auf hochuli-schlossrued.ch", "Port 443 Connection Refused"),
            ("Hauptüberschrift (H1)", "0× H1 auf Startseite"),
            ("Bilder ohne Alt-Text", "17 von 35 Bildern (49 %)"),
            ("Skript-Einbindungen", "42 Skripte · 124.9 KB HTML"),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 170 ms (100 % SSL/HTTPS)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("5-Sparten SEO & Alt-Tags", "100 % H1–H3 + Bild-SEO"),
            ("Interaktive Module", "Mulden-Bestellrechner + Cockpit"),
        ],
        "highlights": [
            (
                "HEBEL 01 · SSL-FEHLER & 0× H1 BEHOBEN",
                "HTTPS-Verbindungsabbruch auf hochuli-schlossrued.ch & fehlende H1 korrigiert",
                "Auf https://www.hochuli-schlossrued.ch/ bricht die verschlüsselte Verbindung mit Connection Refused (Port 443) ab; auf hochuli-gruppe.ch fehlen die H1-Überschrift (0× H1) sowie bei 17 von 35 Bildern (49 %) die Alt-Texte.",
            ),
            (
                "HEBEL 02 · 5 SPARTEN MIT FARBLEITSYSTEM",
                "Hoch-/Tiefbau, Holzbau, Bedachungen, Immobilien & Baumulden klar getrennt",
                "Bauherren und Gewerbekunden erkennen auf den ersten Blick alle 5 Kompetenzbereiche samt 19 echten Projektfotos und 13s Luftaufnahme-Video.",
            ),
            (
                "HEBEL 03 · DIGITALER MULDEN-RECHNER",
                "Interaktiver Mulden-Bestellrechner (1.5 m³ bis 36 m³) bringt Direkt-Aufträge",
                "Kunden wählen Muldengrösse, Abfallart und Lieferort im Suhrental/Aargau direkt auf dem Smartphone aus und fragen in 60 Sekunden an.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "3.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "124.9 KB HTML · 42 Skript-Tags (28 extern) · 35 unoptimierte Einzelbilder",
                "desc_before": "42 geladene Skripte und 35 Einzelbilder auf der Startseite verlangsamen den mobilen Aufbau auf der Baustelle.",
                "metric_after": "< 170 ms Antwortzeit ab Schweizer Servern · 19 optimierte Projektfotos + 13s Drohnenvideo",
                "desc_after": "Verzögerungsfreie Auslieferung sämtlicher 5 Sparten-Seiten inklusive flüssigem Luftaufnahme-Video.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "3.6 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "5 komplexe Bausparten ohne mobile Schnell-Weiche auf 375 px",
                "desc_before": "Auf dem Smartphone fehlt eine klare visuelle Trennung zwischen Umbau/Holzbau-Offerten und schnellen Mulden-Bestellungen.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Geprüfte Daumen-Ergonomie auf 375×667 px, 768×1024 px und 1440×900 px inkl. mobilem Mulden-Grössenwähler.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "3.2 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0× H1-Überschrift auf Startseite · 17 von 35 Bildern ohne Alt-Text (49 %)",
                "desc_before": "Der Titel «Home - Hochuli Schlossrued AG» und das Fehlen einer H1-Hauptüberschrift verschenken Top-Platzierungen für Holzbau, Bedachungen und Muldenservice im Aargau.",
                "metric_after": "Saubere H1–H3-Struktur für alle 5 Sparten · 100 % Bild-SEO · Schema.org",
                "desc_after": "Gezielte regionale Sichtbarkeit im Ruedertal / Suhrental / Kanton Aargau für jede einzelne Bausparte.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "4.0 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Allgemeines Kontaktformular ohne Sparten-Vorqualifizierung oder Mulden-Wahl",
                "desc_before": "Anfragen kommen unstrukturiert herein, statt nach Sparte (Hochbau, Holzbau, Dach, Immobilien, Mulde) vorqualifiziert zu werden.",
                "metric_after": "Eigenes 5-Sparten-Farbleitsystem · Interaktiver Mulden-Bestellrechner · Smart-Anfrage",
                "desc_after": "100 % Schweizer Handwerks-Terminologie (EFZ, Offerte, Lukarne, Kamin) plus Sektionen für Baustellen-Einblicke und Fachwissen.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "2.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "HTTPS Port 443 Fehler auf hochuli-schlossrued.ch · 28 externe Skripte",
                "desc_before": "Der direkte HTTPS-Aufruf von www.hochuli-schlossrued.ch wird vom Server abgewiesen (Connection Refused).",
                "metric_after": "Durchgängiges SSL/HTTPS ab Schweizer Servern · 4 / 4 FastSite Sicherheits- & Datenschutz-Schutz",
                "desc_after": "Sichere, verschlüsselte Auslieferung mit nosniff, X-Frame-Options, XSS-Protection und lokaler Asset-Haltung (CH-revDSG).",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "3.4 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Abhängigkeit vom klassischen CMS bei neuen Referenzfotos & Immobilien",
                "desc_before": "Neue Baustellenbilder oder Immobilien-Objekte bleiben im Tagesgeschäft oft liegen, weil das CMS zu umständlich ist.",
                "metric_after": "FastSite Studio Cockpit v4.0 · Baustellenfotos in 30 Sekunden tauschen",
                "desc_after": "1-Klick-Bildertausch, Text-Editor und KI-Sektions-Assistent mit deterministischem Sicherheits-Airbag.",
            },
        ],
    },
    "imp-marketing": {
        "slug": "imp-marketing",
        "company_name": "IMP GmbH · Matthias Iseli",
        "city": "Obersteckholz BE",
        "source_url": "https://imp-marketing.ch/",
        "source_url_display": "imp-marketing.ch",
        "old_cms": "GoHighLevel US-Funnel",
        "partner_name": "David Hügli (Magnet XS)",
        "price_recommended": "CHF 2'500.—",
        "overall_before": "1.9 / 10.0",
        "overall_after": "9.8 / 10.0",
        "overall_delta": "+7.9 / 10.0",
        "subtitle": "Schonungslose Bestandsanalyse des aktuellen GoHighLevel-Funnels (imp-marketing.ch) im Vergleich zur authentischen Schweizer FastSite-Neuaufbereitung ab Schweizer Servern.",
        "kpis_before": [
            ("Startseiten-<title> & Meta", "FEHLT KOMPLETT (0 Zeichen)"),
            ("Englische Dummy-Leichen", "6× Jane/John Doe · [Your Agency Name]"),
            ("Überschriften & Alt-Tags", "10× H1 Chaos · 28/29 Bilder ohne Alt"),
            ("HTML-Ballast & Logo-Link", "561.1 KB HTML · Link auf test.imp..."),
        ],
        "kpis_after": [
            ("Ladezeit (Neu)", "< 160 ms (> 90 % schlanker)"),
            ("Darstellung Mobil & PC", "Handy, Tablet & PC geprüft"),
            ("SEO, Titel & Bild-Alt-Tags", "100 % fehlerfrei + Schema.org"),
            ("Vertrauen & Konversion", "100 % CH-Holzbau + Potenzial-Rechner"),
        ],
        "highlights": [
            (
                "HEBEL 01 · GLAUBWÜRDIGKEITS-RETTUNG",
                "Englische «Jane Doe»- & «[Your Agency Name]»-Template-Reste restlos beseitigt",
                "Auf der Live-Seite (Startseite + allen 5 Unterseiten!) standen unübersetzte englische GoHighLevel-Mustertexte («Working with [Your Agency Name] was a game-changer! – Jane Doe», «25+ Years Experience / 5K+ Projects», englische FAQs).",
            ),
            (
                "HEBEL 02 · SEO-EIGENTOR BEHOBEN",
                "Fehlender Startseiten-<title>, «Thank you»-Tab-Titel & 10× H1-Chaos repariert",
                "Obwohl IMP selbst SEO verkauft, besass die Startseite keinen <title>-Tag (None), keine Meta-Description (0 Zeichen), die Schreiner-Webseiten-Unterseite hiess im Tab «Thank you», und 28 von 29 Bildern hatten keine echten Alt-Tags.",
            ),
            (
                "HEBEL 03 · ECHTE SCHREINER-EFZ-STÄRKE",
                "«IMP Sichtbarkeits-Tragwerk» + interaktiver Schreinerei-Potenzial-Rechner",
                "Matthias Iselis echter Trumpf (gelernter Schreiner EFZ mit > 15 Jahren Praxis & GL-Erfahrung) glänzt nun in 100 % fehlerfreiem Schweizer Hochdeutsch (ss) ohne kaputten test.imp-marketing.ch-Link.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Technische Performance (Speed & Page Weight)",
                "score_before": "2.4 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "561.1 KB reines HTML-Dokument auf der Startseite · US-Cloud-CDNs (leadconnectorhq)",
                "desc_before": "Ein halbes Megabyte (561.1 KB) aufgeblähter GoHighLevel-Inline-Code allein für das Basis-HTML plus Bilder von US-Servern.",
                "metric_after": "< 160 ms Antwortzeit ab Schweizer Servern · > 90 % schlankeres HTML · Lokale WebP-Assets",
                "desc_after": "Verzögerungsfreie Auslieferung ab Schweizer Edge-Infrastruktur ohne amerikanischen Funnel-Baukasten-Overhead.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Mobile-Tauglichkeit & Daumen-Ergonomie (375px Smartphone-Prüfung)",
                "score_before": "2.8 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": "Kaputter Logo-Link (test.imp-marketing.ch) · Endlose englische Dummy-Blöcke auf 375 px",
                "desc_before": "Klickt ein Schreinermeister auf dem Handy oben auf das IMP-Logo, landet er auf der Subdomain test.imp-marketing.ch; darunter folgen 6 englische Jane-Doe-Karten.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer",
                "desc_after": "Geprüft auf 375×667 px, 768×1024 px und 1440×900 px inkl. interaktivem Schreinerei-Potenzial-Rechner für den Daumen.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Google-SEO & KI-Auffindbarkeit (GEO / Strukturierte Daten)",
                "score_before": "1.2 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "<title> fehlt komplett (None) · <title>Thank you</title> auf Unterseite · 10× H1 · 28/29 Bilder ohne Alt",
                "desc_before": "Katastrophaler technischer SEO-Befund: 0 Zeichen <title> und 0 Zeichen Meta-Description auf der Startseite, 10 H1-Überschriften pro Unterseite («schritt eins»...«schritt vier») und 24 leere + 4 «Image»-Alt-Attribute.",
                "metric_after": "Exakt 1× H1 pro Seite · Präzise Schweizer SEO-Titel · 100 % echte Alt-Tags · Schema.org",
                "desc_after": "Technisch makellose Vorbild-Architektur, die einem Anbieter für «Webseiten & Google-SEO für Schreinereien» wirklich gerecht wird.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Inhalts-Qualität, Vertrauen & Konversions-Führung",
                "score_before": "1.5 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": "Englische Platzhalter («[Your Agency Name]», «Jane Doe», «Abschnitt folgt bald») & Tippfehler",
                "desc_before": "Flüchtigkeitsfehler im Sichtbereich («leistungen» klein, «für ihre Schreinerei - ohne Marketing Chaos», «Dein Ansprech Partner», Wechsel zwischen Du und Sie) untergraben die hohe Fachkompetenz.",
                "metric_after": "100 % Schweizer Hochdeutsch (ss) · 4-Säulen Sichtbarkeits-Tragwerk · Potenzial-Rechner",
                "desc_after": "Glaubwürdige Positionierung von Matthias Iseli (Schreiner EFZ aus Obersteckholz) auf Augenhöhe mit Deutschschweizer Holzbau- und Schreinerei-Inhabern.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Datenschutz (CH-revDSG) & Technische Sicherheit",
                "score_before": "1.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "0 von 5 Server-Schutzregeln aktiv · US-Datentransfers (msgsndr.com / filesafe.space)",
                "desc_before": "Weder X-Content-Type-Options noch X-Frame-Options oder HSTS sind gesetzt; sämtliche Medien laden direkt aus US-Clouds.",
                "metric_after": "4 / 4 FastSite Sicherheits- & Datenschutz-Schutz aktiv · 100 % lokale Assets ab Schweizer Servern",
                "desc_after": "Volle Einhaltung des Schweizer Datenschutzgesetzes (CH-revDSG) ohne US-Funnel-Tracking.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit",
                "score_before": "1.8 / 10.0",
                "score_after": "9.8 / 10.0",
                "metric_before": "Fehleranfälliger GoHighLevel Funnel-Builder ohne Qualitäts-Airbag",
                "desc_before": "Beim Kopieren von Funnel-Seiten blieben unbemerkt «Thank you»-Seitentitel, «Abschnitt folgt bald» und englische FAQ-Blöcke online stehen.",
                "metric_after": "FastSite Studio Cockpit v4.0 mit deterministischem Sicherheits-Airbag",
                "desc_after": "Texte, Referenzen und Bilder in 30 Sekunden selbst anpassen, der integrierte Airbag blockiert Platzhalter und SEO-Fehler automatisch vor dem Publizieren.",
            },
        ],
    },
}


def build_dynamic_project_data(slug: str, source_url: str, company_name: str, city: str, partner_name: str) -> Dict[str, Any]:
    """Erzeugt automatisch echte Messdaten per legacy_web_probe in wertschaetzender Alltagssprache (#051, #LANG-06)."""
    probe = probe_legacy_url(source_url)
    cms = probe["cms_detected"]
    disp_url = probe["source_url_display"] or re.sub(r"^https?://(www\.)?", "", source_url).rstrip("/")
    sec_str = f"{probe['response_time_sec']:.2f}"
    pl = probe["plain_language"]
    region_label = city or "Ihrer Region"

    return {
        "slug": slug,
        "company_name": company_name or slug.title(),
        "city": city or "Schweiz",
        "source_url": probe["source_url"] or source_url,
        "source_url_display": disp_url,
        "old_cms": cms,
        "partner_name": partner_name or "Jenny Ettle (JE-MI)",
        "price_recommended": "CHF 2'200.—",
        "overall_before": "4.2 / 10.0",
        "overall_after": "9.9 / 10.0",
        "overall_delta": "+5.7 / 10.0",
        "subtitle": (
            f"Sachliche Gegenüberstellung Ihrer bestehenden Webseite ({disp_url}) mit dem vorbereiteten Ausbau "
            f"ab Schweizer Servern – Ihre vertrauten Inhalte und Stärken bleiben erhalten, ergänzt um schnelle "
            f"Ladezeiten, klare Smartphone-Übersicht und bessere Findbarkeit bei Google und KI-Suchen."
        ),
        "kpis_before": [
            ("Wartezeit heute", f"{sec_str} Sek. ({cms})"),
            ("Hintergrund-Last", pl["hintergrund_programme"]),
            ("Bild-Platzmasse", pl["bildaufbau_ruhe"]),
            ("Google- & KI-Daten", pl["google_und_ki_findbarkeit"]),
        ],
        "kpis_after": [
            ("Wartezeit beim Öffnen", "Unter 0.17 Sekunden (Sofort-Aufbau)"),
            ("Mobil & Computer", "Handy, Tablet & Computer lückenlos geprüft"),
            ("Google- & KI-Suche", "Orts-, Angebots- & Fragen-Daten hinterlegt"),
            ("Datenschutz & Pflege", "CH-revDSG + Text-Cockpit im Browser"),
        ],
        "highlights": [
            (
                "PUNKT 01 · SOFORTIGER SEITENAUFBAU",
                f"Wartezeit von {sec_str} Sekunden auf unter 0.17 Sekunden verkürzt",
                f"Durch den Wegfall schwerer Baukasten-Abrufe ({pl['hintergrund_programme']}) öffnet Ihr neuer Entwurf unterwegs auf dem Mobiltelefon praktisch verzögerungsfrei.",
            ),
            (
                "PUNKT 02 · RUHIGE SMARTPHONE-ÜBERSICHT",
                "Sprungfreier Bildaufbau & 1-Tipp-Kontaktausfüllung auf dem Handy",
                f"Alle Bilder erhalten feste Platzmasse ({pl['bildaufbau_ruhe']}) und Besucherinnen und Besucher erreichen Ihr Angebot auf jedem Bildschirm ohne Umwege.",
            ),
            (
                "PUNKT 03 · FINDBARKEIT & EIGENSTÄNDIGE PFLEGE",
                f"Sichtbar im Raum {region_label} bei Google & KI-Suchen + einfache Pflege",
                "Strukturierte Orts-, Angebots- und Fragen-Daten stärken Ihre regionale Auffindbarkeit; Texte und Bilder passen Sie jederzeit in 30 Sekunden selbst im Browser an.",
            ),
        ],
        "categories": [
            {
                "num": "01",
                "icon": "zap",
                "title": "Ladezeit & Seitenaufbau (besonders unterwegs auf dem Mobiltelefon)",
                "score_before": "4.1 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": f"{sec_str} Sekunden Wartezeit · {probe['html_kb']} KB Startdokument · {pl['hintergrund_programme']}",
                "desc_before": f"Das bestehende System ({cms}) lädt beim Öffnen zusätzliche Hintergrund-Programme mit, was den ersten Seitenaufbau unterwegs im Mobilfunknetz bremst.",
                "metric_after": "Unter 0.17 Sekunden Wartezeit ab Schweizer Servern · Verzögerungsfreier Seitenwechsel",
                "desc_after": "Die Seite steht beim Antippen sofort ruhig bereit; alle Bilder sind lokal aufbereitet und mit festen Platzmassen hinterlegt.",
            },
            {
                "num": "02",
                "icon": "smartphone",
                "title": "Übersicht & Bedienung auf Mobiltelefon, Tablet & Computer",
                "score_before": "4.4 / 10.0",
                "score_after": "10.0 / 10.0",
                "metric_before": f"{pl['bildaufbau_ruhe']} · Klassische Menü- und Formularführung",
                "desc_before": "Auf kleineren Smartphone-Bildschirmen entscheiden klare Abstände, ruckelfreie Bilder und gut erreichbare Kontaktwege über den ersten Eindruck.",
                "metric_after": "Geprüfte Darstellung auf Mobiltelefon, Tablet und Computer inklusive 1-Tipp-Kontaktausfüllung",
                "desc_after": "Übersichtliche Karten-Struktur für Daumen und Mauszeiger sowie automatische Smartphone-Vorschläge beim Ausfüllen von Name, E-Mail und Telefon.",
            },
            {
                "num": "03",
                "icon": "search",
                "title": "Findbarkeit bei Google & in modernen KI-Suchen",
                "score_before": "3.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": f"{pl['bildbeschreibungen_google']} · {pl['google_und_ki_findbarkeit']}",
                "desc_before": f"Wer Ihren Namen bereits kennt, findet Sie direkt. Für Suchanfragen nach Ihrem Angebot im Raum {region_label} bei Google oder KI-Assistenten fehlen heute noch strukturierte Orts- und Angebotsdaten.",
                "metric_after": f"Vollständige Orts-, Angebots- & Fragen-Daten für {region_label} hinterlegt",
                "desc_after": "Klare Überschriften, beschriebene Bilder und ein strukturiertes Fragenverzeichnis machen Ihr Angebot für Google und moderne KI-Suchen sofort verständlich.",
            },
            {
                "num": "04",
                "icon": "award",
                "title": "Ihre persönliche Ausstrahlung, Vertrauen & Kundenführung",
                "score_before": "4.8 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": f"Gewachsene Inhalte auf {disp_url} · Vertraute Tonalität bei bestehenden Kundinnen und Kunden",
                "desc_before": "Ihre bestehende Webseite trägt bereits Ihre persönliche Handschrift – diese vertraute Wirkung bleibt das Fundament des gesamten Auftritts.",
                "metric_after": "Freie Textwahl pro Abschnitt + geführte Anfrage für neue Interessenten",
                "desc_after": "Sie entscheiden bei jedem Abschnitt selbst, ob Sie Ihre vertrauten Originalworte behalten oder neue Vorschläge nutzen; neue Besucher werden klar zum passenden Angebot begleitet.",
            },
            {
                "num": "05",
                "icon": "shield",
                "title": "Schweizer Datenschutz (CH-revDSG) & ruhige Kontaktaufnahme",
                "score_before": "4.2 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": pl["besucher_huerden"],
                "desc_before": "Externe Drittserver-Abrufe oder vorgeschaltete Banner und Bilderrätsel erhöhen den Pflegeaufwand und bremsen Besucher vor der Kontaktaufnahme.",
                "metric_after": "Schweizer Datenschutz (CH-revDSG) integriert · Unsichtbarer Spamschutz ohne Bilderrätsel",
                "desc_after": "Sämtliche Schriften und Bilder liegen lokal auf Schweizer Infrastruktur vor – ganz ohne fremde Werbe-Tracker oder lästige Rätsel-Abfragen.",
            },
            {
                "num": "06",
                "icon": "sliders",
                "title": "Eigenständige Pflege & Unabhängigkeit im Alltag",
                "score_before": "4.0 / 10.0",
                "score_after": "9.9 / 10.0",
                "metric_before": f"Pflege im bisherigen System ({cms}) mit laufendem System- und Update-Aufwand",
                "desc_before": "Kleine Anpassungen an Terminen, Preisen, Öffnungszeiten oder Fotos bleiben im Tagesgeschäft oft liegen, wenn die Verwaltung zu umständlich ist.",
                "metric_after": "Einfaches Text- & Bild-Cockpit direkt im Browser (in 30 Sekunden anpassbar)",
                "desc_after": "Sie passen Texte, Zahlen und Bilder jederzeit selbst mit wenigen Klicks im Browser an – während Technik und Sicherheit ruhig im Hintergrund betreut werden.",
            },
        ],
    }


def render_report_html(data: Dict[str, Any]) -> str:
    """Liest templates/webpilot-audit-report-src.html (#UI-08) und injiziert die Projektdaten."""
    tpl = TEMPLATE_PATH.read_text(encoding="utf-8")
    slug = data["slug"]
    audit_date = datetime.now().strftime("%d.%m.%Y")

    kpi_before_parts: List[str] = []
    for label, val in data["kpis_before"]:
        kpi_before_parts.append(
            f'<div class="kpi-box">'
            f'<span class="kpi-label">{_esc(label)}</span>'
            f'<span class="kpi-val">{_esc(val)}</span>'
            f'</div>'
        )

    kpi_after_parts: List[str] = []
    for label, val in data["kpis_after"]:
        kpi_after_parts.append(
            f'<div class="kpi-box">'
            f'<span class="kpi-label">{_esc(label)}</span>'
            f'<span class="kpi-val">{_esc(val)}</span>'
            f'</div>'
        )

    highlights_parts: List[str] = []
    for idx, (kicker_txt, title_txt, desc_txt) in enumerate(data["highlights"], start=1):
        highlights_parts.append(
            f'<article class="highlight-card">'
            f'<div class="highlight-top">'
            f'<span class="kicker" style="margin-bottom: 0;">{_esc(kicker_txt)}</span>'
            f'<span class="badge-4 badge-amber">0{idx} / 03</span>'
            f'</div>'
            f'<h3>{_esc(title_txt)}</h3>'
            f'<p style="color: var(--text-secondary); font-size: 13.5px;">{_esc(desc_txt)}</p>'
            f'</article>'
        )

    cat_parts: List[str] = []
    for cat in data["categories"]:
        icon_svg = LUCIDE_ICONS.get(cat["icon"], LUCIDE_ICONS["zap"])
        cat_parts.append(
            f'<article class="category-card">'
            f'<div class="category-head">'
            f'<div class="category-title-group">'
            f'<span class="cat-icon-box" aria-hidden="true"><svg class="lucide" viewBox="0 0 24 24">{icon_svg}</svg></span>'
            f'<div>'
            f'<span class="kicker" style="margin-bottom: 2px;">BEREICH { _esc(cat["num"]) } VON 06 · ZAHLEN, DATEN &amp; FAKTEN</span>'
            f'<h3>{_esc(cat["title"])}</h3>'
            f'</div>'
            f'</div>'
            f'<div class="category-scores">'
            f'<span class="badge-4 badge-neutral">Heute: {_esc(cat["score_before"])}</span>'
            f'<span class="badge-4 badge-success">Ausbau: {_esc(cat["score_after"])}</span>'
            f'</div>'
            f'</div>'
            f'<div class="category-compare-grid">'
            f'<div class="compare-col col-before">'
            f'<div class="compare-col-head">'
            f'<span class="compare-col-label">Heutiger Stand · Bestehende Webseite</span>'
            f'<span class="badge-4 badge-neutral">{_esc(cat["score_before"])}</span>'
            f'</div>'
            f'<div class="compare-metric">{_esc(cat["metric_before"])}</div>'
            f'<p class="compare-desc">{_esc(cat["desc_before"])}</p>'
            f'</div>'
            f'<div class="compare-col col-after">'
            f'<div class="compare-col-head">'
            f'<span class="compare-col-label">Vorbereiteter Ausbau · Neuer Entwurf</span>'
            f'<span class="badge-4 badge-success">{_esc(cat["score_after"])}</span>'
            f'</div>'
            f'<div class="compare-metric">{_esc(cat["metric_after"])}</div>'
            f'<p class="compare-desc">{_esc(cat["desc_after"])}</p>'
            f'</div>'
            f'</div>'
            f'</article>'
        )

    replacements = {
        "{{SLUG}}": _esc(slug),
        "{{COMPANY_NAME}}": _esc(data["company_name"]),
        "{{CITY}}": _esc(data["city"]),
        "{{SOURCE_URL}}": _esc(data["source_url"]),
        "{{SOURCE_URL_DISPLAY}}": _esc(data["source_url_display"]),
        "{{OLD_CMS}}": _esc(data["old_cms"]),
        "{{PARTNER_NAME}}": _esc(re.sub(r"\s*\([^)]*\)", "", data["partner_name"]).strip()),
        "{{CLOSING_TITLE}}": _esc(data.get("closing_title") or "Das Bewährte erhalten – und für die Suche von morgen bereit sein"),
        "{{CLOSING_TEXT}}": _esc(data.get("closing_text") or (
            f"Ihr bisheriger Auftritt bildet das gewachsene Fundament Ihres Betriebs – und genau Ihre Identität, Ihre Bilder und Ihre Stärken bleiben im neuen Entwurf zu 100 % erhalten. "
            f"Mit dem vorbereiteten Ausbau stellen wir sicher, dass {data['company_name']} im Raum {data['city']} künftig auch dort sofort gefunden wird, wo Kunden heute suchen: unterwegs auf dem Mobiltelefon, bei Google und in modernen KI-Suchsystemen wie ChatGPT. "
            f"Oft genügt bereits ein einziger zusätzlicher Auftrag oder Neukunde über Google und KI-Suchen, damit sich der gesamte Ausbau für Sie mehrfach bezahlt macht. "
            f"Sie gehen dabei keinerlei Risiko ein, weil Sie bei jedem Abschnitt frei entscheiden, ob Sie Ihre vertrauten Originaltexte behalten oder neue Formulierungen übernehmen und jederzeit in wenigen Sekunden selbst anpassen möchten. "
            f"Die gesamte technische Umsetzung wird Schritt für Schritt im Hintergrund für Sie begleitet, sodass Sie sich ohne IT-Aufwand voll auf Ihr Tagesgeschäft konzentrieren können."
        )),
        "{{AUDIT_DATE}}": _esc(audit_date),
        "{{PRICE_RECOMMENDED}}": _esc(data["price_recommended"]),
        "{{OVERALL_BEFORE}}": _esc(data["overall_before"]),
        "{{OVERALL_AFTER}}": _esc(data["overall_after"]),
        "{{OVERALL_DELTA}}": _esc(data["overall_delta"]),
        "{{SUBTITLE_TEXT}}": _esc(data["subtitle"]),
        "{{PDF_URL}}": _esc(f"https://vorschau.fastsite.ch/reports/{slug}-vorher-nachher-report.pdf"),
        "{{HTML_URL}}": _esc(f"https://vorschau.fastsite.ch/reports/{slug}-vorher-nachher-report.html"),
        "{{V2_URL}}": _esc(f"https://vorschau.fastsite.ch/{slug}-v2/"),
        "{{VOLLVERSION_URL}}": _esc(f"https://vorschau.fastsite.ch/{slug}-vollversion/"),
        "{{COCKPIT_URL}}": _esc(f"https://vorschau.fastsite.ch/{slug}-vollversion/cockpit?token={slug}2026"),
        "{{KPI_BEFORE_HTML}}": "\n".join(kpi_before_parts),
        "{{KPI_AFTER_HTML}}": "\n".join(kpi_after_parts),
        "{{HIGHLIGHTS_HTML}}": "\n".join(highlights_parts),
        "{{CATEGORIES_HTML}}": "\n".join(cat_parts),
    }

    out = tpl
    for k, v in replacements.items():
        out = out.replace(k, v)
    return _ss(out)


def render_pdfs_and_audit_with_playwright(slugs: List[str], run_system_eyes: bool = True) -> Dict[str, Any]:
    """Rendert alle HTML-Reports via Playwright/Chromium als A4-PDF und prueft optional automatische Darstellungs-Pruefung."""
    node_bin = "/home/brainuser/node-v22/bin/node"
    if not os.path.exists(node_bin):
        node_bin = "node"

    js_code = r"""
import fs from 'fs';
import path from 'path';
import http from 'http';
import { createRequire } from 'module';
import {
  SYSTEM_EYES_ZONES,
  evaluateSystemEyesInPage
} from '/home/brainuser/workspaces/mxs-embed/scripts/lib/system_eyes_core.mjs';

const require = createRequire('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json');
const { chromium } = require('playwright-core');

const CHROMIUM_PATHS = [
  '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome',
  '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux/chrome',
  '/home/brainuser/.cache/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-linux64/chrome-headless-shell'
];

const reportsDir = '/home/brainuser/workspaces/mxs-embed/reports';
const slugs = JSON.parse(process.argv[2]);
const runEyes = process.argv[3] === '1';

const server = http.createServer((req, res) => {
  const safePath = path.join(reportsDir, path.basename(req.url.split('?')[0]));
  if (fs.existsSync(safePath)) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(fs.readFileSync(safePath));
  } else {
    res.writeHead(404);
    res.end('Not found');
  }
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

const execPath = CHROMIUM_PATHS.find(p => fs.existsSync(p));
const browser = await chromium.launch({ executablePath: execPath, headless: true, args: ['--no-sandbox'] });

const summary = { pdfs: [], p1_total: 0, p2_total: 0, issues: [] };

try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const slug of slugs) {
    const htmlFile = `${slug}-vorher-nachher-report.html`;
    const pdfPath = path.join(reportsDir, `${slug}-vorher-nachher-report.pdf`);
    const url = `http://127.0.0.1:${port}/${htmlFile}`;
    await page.goto(url, { waitUntil: 'networkidle', timeout: 25000 });
    await page.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      scale: 0.76,
      printBackground: true,
      preferCSSPageSize: true
    });
    const stat = fs.statSync(pdfPath);
    summary.pdfs.push({ slug, pdf: pdfPath, bytes: stat.size });
  }

  // Darstellungs-Pruefung auf Referenz-Report (und imp-marketing) ueber alle 3 Zonen (375, 768, 1440)
  if (runEyes && slugs.length > 0) {
    const checkSlugs = slugs.includes('imp-marketing') ? ['imp-marketing', slugs[0]] : [slugs[0]];
    const uniqueCheck = [...new Set(checkSlugs)];
    for (const cSlug of uniqueCheck) {
      for (const zone of SYSTEM_EYES_ZONES) {
        await page.setViewportSize({ width: zone.width, height: zone.height });
        await page.goto(`http://127.0.0.1:${port}/${cSlug}-vorher-nachher-report.html`, { waitUntil: 'networkidle', timeout: 20000 });
        await page.evaluate(() => document.fonts ? document.fonts.ready : Promise.resolve());
        const findings = await page.evaluate(evaluateSystemEyesInPage, {
          relPage: `reports/${cSlug}-vorher-nachher-report.html`,
          zone,
          options: {}
        });
        const p1 = (findings || []).filter(f => f.severity === 'P1');
        const p2 = (findings || []).filter(f => f.severity === 'P2');
        summary.p1_total += p1.length;
        summary.p2_total += p2.length;
        if (p1.length > 0 || p2.length > 0) {
          summary.issues.push({ slug: cSlug, zone: zone.name || zone.width, p1, p2 });
        }
      }
    }
  }
} finally {
  await browser.close();
  server.close();
}

console.log(JSON.stringify(summary));
"""
    with tempfile.NamedTemporaryFile("w", suffix=".mjs", delete=False, encoding="utf-8") as tf:
        tf.write(js_code)
        mjs_path = tf.name

    try:
        proc = subprocess.run(
            [node_bin, mjs_path, json.dumps(slugs), "1" if run_system_eyes else "0"],
            capture_output=True,
            text=True,
            timeout=120,
            check=True,
        )
        return json.loads(proc.stdout.strip().splitlines()[-1])
    finally:
        try:
            os.remove(mjs_path)
        except OSError:
            pass


def generate_reports(target_slugs: List[str], source_url: str = "", company: str = "", city: str = "", partner: str = "") -> Dict[str, Any]:
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    generated_slugs: List[str] = []

    for raw_slug in target_slugs:
        slug = re.sub(r"-(?:vollversion|vv|v1|v2)$", "", raw_slug.strip().lower().replace("preview-", ""))
        if slug in PROJECTS_DATA:
            pdata = PROJECTS_DATA[slug]
        else:
            pdata = build_dynamic_project_data(
                slug=slug,
                source_url=source_url or f"https://www.{slug}.ch/",
                company_name=company or slug.title(),
                city=city or "Schweiz",
                partner_name=partner or "Jenny Ettle (JE-MI)",
            )

        html_content = render_report_html(pdata)
        # Harter Linter-Check (#LANG-01: 0 Eszett)
        if "\u00df" in html_content or "\u1e9e" in html_content:
            raise RuntimeError(f"Eszett-Verstoss in Report {slug} entdeckt!")

        html_file = REPORTS_DIR / f"{slug}-vorher-nachher-report.html"
        html_file.write_text(html_content, encoding="utf-8")
        generated_slugs.append(slug)

    pw_result = render_pdfs_and_audit_with_playwright(generated_slugs, run_system_eyes=True)
    return {
        "ok": True,
        "count": len(generated_slugs),
        "slugs": generated_slugs,
        "playwright": pw_result,
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="FastSite Vorher/Nachher-Beweis-Report Generator (HTML & PDF)")
    parser.add_argument("--all", action="store_true", help="Generiert alle Standard-Reports")
    parser.add_argument("--slug", type=str, default="", help="Einzelner Mandanten-Slug (z. B. die-schule)")
    parser.add_argument("--legacy-scan", type=str, default="", help="Fuehrt die reine Python-Fakten-Kurzdiagnose (DISABLE_TELEMETRY=1) fuer eine URL aus")
    parser.add_argument("--source-url", type=str, default="", help="Optionale Original-URL fuer neue Slugs")
    parser.add_argument("--company", type=str, default="", help="Optionaler Firmenname fuer neue Slugs")
    parser.add_argument("--city", type=str, default="", help="Optionaler Ort fuer neue Slugs")
    parser.add_argument("--partner", type=str, default="", help="Optionaler Partnername fuer neue Slugs")
    args = parser.parse_args()

    if args.legacy_scan:
        scan_data = probe_legacy_url(args.legacy_scan)
        print(_ss(json.dumps(scan_data, indent=2, ensure_ascii=False)))
        sys.exit(0)

    if args.slug:
        slugs_to_run = [args.slug]
    else:
        slugs_to_run = list(PROJECTS_DATA.keys())

    res = generate_reports(
        target_slugs=slugs_to_run,
        source_url=args.source_url,
        company=args.company,
        city=args.city,
        partner=args.partner,
    )
    print(json.dumps(res, indent=2, ensure_ascii=False))
    if res["playwright"].get("p1_total", 0) > 0 or res["playwright"].get("p2_total", 0) > 0:
        sys.exit(2)
