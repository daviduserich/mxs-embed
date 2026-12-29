#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FastSite Client Cockpit Compiler (v4.1.0)
========================================
Generiert aus den Vorlagen templates/cockpit-app.html und templates/cockpit-script-template.js
ein vollständiges, voll funktionsfähiges FastSite Studio Cockpit v{fw_version} für jeden Mandanten:
- Vollständige obere Studio-Leiste mit Magnet-XS Signet & Device Simulator (Desktop/Smartphone)
- Vollständiges Bilder-Pool Modal mit Drag & Drop Upload, dynamischer Sortierung und Löschfunktion
- Vollständiger 1-Klick Bildtausch Modus mit Spotlight & ESC-Abbruch
- Vollständige Einbettungscodes & CNAME-Anleitungen
- 100% autark und Cloudflare Edge-kompatibel
- Dynamisches Branchen- & Fachbegriffs-Profil (swiss_industry_catalog.json)
"""

import os
import sys
import re
import json
import shutil
import argparse
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo

BASE_DIR = Path(__file__).resolve().parent.parent  # mxs-embed
TEMPLATES_DIR = BASE_DIR / "templates"
SCRIPTS_DIR = BASE_DIR / "scripts"

if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

try:
    import industry_resolver
except ImportError:
    industry_resolver = None

def get_image_info(path):
    """Liest Bilddimensionen und Dateigrösse aus."""
    import struct
    size_bytes = os.path.getsize(path)
    size_kb = round(size_bytes / 1024, 1)
    w, h = 0, 0
    try:
        with open(path, "rb") as f:
            data = f.read(64)
            if data[:8] == b"\x89PNG\r\n\x1a\n":
                w, h = struct.unpack(">II", data[16:24])
            elif data[:2] == b"\xff\xd8":
                f.seek(0)
                full = f.read()
                for i in range(len(full) - 9):
                    if full[i] == 0xFF and full[i+1] in (0xC0, 0xC2):
                        h, w = struct.unpack(">HH", full[i+5:i+9])
                        break
            elif data[:4] == b"RIFF" and data[8:12] == b"WEBP":
                f.seek(12)
                chunk = f.read(18)
                if chunk[:4] == b"VP8X":
                    w = int.from_bytes(chunk[12:15], "little") + 1
                    h = int.from_bytes(chunk[15:18], "little") + 1
    except Exception:
        pass
    dim = f"{w}x{h}" if (w and h) else "Unbekannt"
    return size_kb, dim

def get_client_profile(slug: str, client_dir: Path, name: str) -> dict:
    """Ermittelt das dynamische Branchen- und Mandantenprofil inkl. Fachtermini."""
    clean_slug = slug.replace("preview-", "")
    cfg_data = {}
    for cfg_candidate in [
        client_dir / "company.json",
        client_dir / "config.json",
        client_dir / "01-Company-Specs" / "company.json"
    ]:
        if cfg_candidate.exists():
            try:
                cfg_data = json.loads(cfg_candidate.read_text(encoding="utf-8"))
                break
            except Exception:
                pass

    industry_query = cfg_data.get("industry") or cfg_data.get("branche") or name
    if "hiltbrand" in clean_slug.lower():
        industry_query = "Bedachung"
    elif "birchmeier" in clean_slug.lower():
        industry_query = "Sanitär"

    industry_info = None
    if industry_resolver:
        try:
            industry_info = industry_resolver.resolve_industry(industry_query)
        except Exception:
            pass

    if industry_info:
        ind_id = industry_info.get("id", "generic")
        ind_name = industry_info.get("name", "Schweizer Unternehmen")
        fachvok = industry_info.get("fachvokabular", {})
        use_terms = fachvok.get("verwende", [])[:8]
        avoid_terms = fachvok.get("vermeide", [])[:8]
        efz_jobs = industry_info.get("berufsbezeichnungen_efz", [])[:4]
        verband = industry_info.get("verband_normen", {}).get("verband", "")

        if ind_id in ["bedachung_gebaeudehuelle", "schreinerei_innenausbau", "photovoltaik_solartechnik", "elektro_gebaeudetechnik", "sanitaer_heizung_haustechnik"]:
            work_label = "Baustelle & Projekte"
            industry_label = f"Schweizer {ind_name}-Meisterbetrieb"
        elif ind_id in ["treuhand_finanzen_kmu", "b2b_fuehrung_beratung"]:
            work_label = "Mandate & Einblicke"
            industry_label = f"Schweizer {ind_name}-Kanzlei"
        elif ind_id in ["architektur_bauingenieur"]:
            work_label = "Projekte & Bauwerke"
            industry_label = f"Schweizer {ind_name}-Büro"
        else:
            work_label = "Praxis & Projekte"
            industry_label = f"Schweizer {ind_name}"

        if cfg_data.get("work_category_label"):
            work_label = cfg_data.get("work_category_label")
        elif "hiltbrand" in clean_slug.lower():
            work_label = "Baustelle & Benefit"

        rules = []
        if verband:
            rules.append(f"- Branchen-Standard: {verband}.")
        if use_terms:
            rules.append(f"- Schweizer Fachvokabular (aktiv nutzen): {', '.join(use_terms)}.")
        if avoid_terms:
            rules.append(f"- Verbotenes Fremdvokabular (nie verwenden!): {', '.join(avoid_terms)}.")
        if efz_jobs:
            rules.append(f"- Offizielle Berufsbezeichnungen: {', '.join(efz_jobs)}.")
        rules.append("- Grunddoktrin: Verbindlich 'Leistungen', 'Offerte', 'Ferien', 'Lernende', 'Handwerker EFZ', '24h-Pikett' verwenden. Verbot von scharfem S (nur 'ss').")
    else:
        ind_id = "universal_swiss_kmu"
        ind_name = "Schweizer KMU"
        industry_label = "Schweizer Unternehmens-Website"
        work_label = cfg_data.get("work_category_label") or ("Baustelle & Benefit" if "hiltbrand" in clean_slug.lower() else "Projekte & Einblicke")
        rules = [
            "- Sprache: Authentisches Schweizer Hochdeutsch (Verbot von scharfem S / Eszett, immer 'ss' verwenden).",
            "- Schweizer Geschäftsbegriffe: Verbindlich 'Leistungen', 'Fachspezialisten EFZ', 'Lernende', 'Offerte', 'Ferien', '24h-Pikett' verwenden."
        ]

    short_name = cfg_data.get("short_name") or (name.split()[0] if name else "Unternehmen")
    is_local_sandbox = slug.startswith("sandbox-") or bool(cfg_data.get("local_only_sandbox"))
    host_url = cfg_data.get("host_url") or (f"/{slug}/cockpit.html" if is_local_sandbox else f"https://embed.magnet-xs.ch/{slug}/cockpit")
    host_jobs_url = cfg_data.get("host_jobs_url") or (f"/{slug}/" if is_local_sandbox else f"https://embed.magnet-xs.ch/{slug}/")
    if clean_slug == "hiltbrand":
        host_jobs_url = "https://dachdecker-berneroberland.ch/jobs/"

    is_website_studio = slug.startswith("preview-") or cfg_data.get("is_website_studio", False)
    default_title = "FASTSITE STUDIO" if is_website_studio else "KARRIERE-STUDIO"
    brand_title = cfg_data.get("studio_title") or default_title
    if isinstance(brand_title, str):
        brand_title = re.sub(r"WEBPILOT STUDIO", "FASTSITE STUDIO", brand_title)

    live_embeds = cfg_data.get("live_embeds", {})
    if not live_embeds and clean_slug == "hiltbrand":
        live_embeds = {
            "Hiltbrand_Dachdecker_Pragmatisch.html": {
                "url": "https://dachdecker-berneroberland.ch/jobs/",
                "label": "dachdecker-berneroberland.ch/jobs/"
            }
        }

    return {
        "slug": slug,
        "clean_slug": clean_slug,
        "name": name,
        "short_name": short_name,
        "industry_id": ind_id,
        "industry_name": ind_name,
        "industry_label": industry_label,
        "work_category_label": work_label,
        "brand_title": brand_title,
        "studio_title": brand_title,
        "is_website_studio": is_website_studio,
        "is_local_sandbox": is_local_sandbox,
        "prompt_rules": rules,
        "host_url": host_url,
        "host_jobs_url": host_jobs_url,
        "live_embeds": live_embeds
    }

def scan_images(client_dir: Path, slug: str, default_category: str = "Baustelle & Benefit"):
    """Scannt images/ Ordner und erzeugt bilder.json sowie BILDER_VERZEICHNIS.md via webpilot_asset_catalog."""
    try:
        from webpilot_asset_catalog import scan_site_assets
        rep = scan_site_assets(client_dir)
        return rep.get("assets", [])
    except Exception as _cat_err:
        print(f"[WARN] webpilot_asset_catalog Fallback in scan_images ({slug}): {_cat_err}")
    images_dir = client_dir / "images"
    bilder = []
    if not images_dir.exists():
        return bilder

    html_files = list(client_dir.glob("*.html"))
    html_contents = {f.name: f.read_text(encoding="utf-8", errors="ignore") for f in html_files if f.name != "cockpit.html"}

    for p in sorted(images_dir.glob("*")):
        if p.name.startswith(".") or p.is_dir():
            continue
        ext = p.suffix.lower()
        if ext not in [".jpg", ".jpeg", ".png", ".webp", ".svg", ".gif"]:
            continue
        
        size_kb, dim = get_image_info(p)
        mtime = int(p.stat().st_mtime)
        mtime_str = datetime.fromtimestamp(mtime).strftime("%d.%m.%Y %H:%M")
        
        rel_path = f"images/{p.name}"
        cdn_url = f"/{slug}/{rel_path}" if (profile and profile.get("is_local_sandbox")) else f"https://embed.magnet-xs.ch/{slug}/{rel_path}"
        
        category = default_category
        if "hero" in p.name.lower():
            category = "Hero & Header"
        elif "logo" in p.name.lower():
            category = "Logo & Icon"
        elif any(k in p.name.lower() for k in ["team", "michael", "stefan", "stephanie", "markus", "jonas", "samuel", "levin", "beat", "alain"]):
            category = "Team & Porträt"

        used_in = []
        for doc_name, content in html_contents.items():
            if rel_path in content or p.name in content:
                is_hero = ("hero" in p.name.lower() or "hero" in doc_name.lower())
                used_in.append({"datei": doc_name, "slot": "image", "is_hero": is_hero})
                
        img_id = re.sub(r'[^a-zA-Z0-9_]', '_', f"images_{p.name}")
        bilder.append({
            "id": img_id,
            "filename": p.name,
            "rel_path": rel_path,
            "folder": slug,
            "category": category,
            "dimensions": dim,
            "size_kb": size_kb,
            "mtime": mtime,
            "mtime_str": mtime_str,
            "cdn_url": cdn_url,
            "is_used": len(used_in) > 0,
            "used_in": used_in
        })

    with open(client_dir / "bilder.json", "w", encoding="utf-8") as f:
        json.dump(bilder, f, indent=2, ensure_ascii=False)
    return bilder

def scan_stellen(client_dir: Path, slug: str, name: str, profile: dict = None):
    """Scannt HTML-Dateien und erzeugt stellen.json mit genauer Live-Widget vs. Entwurf Erkennung."""
    clean_slug = slug.replace("preview-", "")
    live_embeds = {}
    if profile and isinstance(profile.get("live_embeds"), dict):
        live_embeds = profile["live_embeds"]
    elif clean_slug == "hiltbrand":
        live_embeds = {
            "Hiltbrand_Dachdecker_Pragmatisch.html": {
                "url": "https://dachdecker-berneroberland.ch/jobs/",
                "label": "dachdecker-berneroberland.ch/jobs/"
            }
        }

    import html as _html
    def _page_sort_key(p):
        n = p.name.lower()
        order_map = {
            "index.html": 0,
            "leistungen.html": 1,
            "methode.html": 2,
            "ueber-uns.html": 3 if (client_dir / "leistungen.html").exists() else 1,
        "herren-1.html": 1,
            "angebot.html": 1,
            "dienstleistungen.html": 1,
            "textilsortiment.html": 2,
            "profil.html": 3,
            "workshops.html": 2,
            "ueber-mich.html": 3,
            "strategie-kennen-lernen.html": 1,
            "strategie.html": 1,
            "ausbildung.html": 2,
            "team.html": 2,
            "begleitung.html": 3,
            "karriere.html": 3,
            "referenzen.html": 3,
            "mach-mit.html": 4,
            "technologie.html": 4,
            "kontakt.html": 5,
            "impressum.html": 9,
            "datenschutz.html": 9,
        }
        return (order_map.get(n, 6), n)
    # Load hidden-pages.json & count inbound body links (for Cockpit Eye-Button & redirect modal)
    hidden_pages_set = set()
    page_redirects = {}
    hp_file = client_dir / "hidden-pages.json"
    if hp_file.is_file() and not hp_file.is_symlink():
        try:
            hp_data = json.loads(hp_file.read_text(encoding="utf-8"))
            if isinstance(hp_data, list):
                hidden_pages_set = {str(x).strip().lower() for x in hp_data if x}
            elif isinstance(hp_data, dict):
                hidden_pages_set = {str(x).strip().lower() for x in (hp_data.get("hidden_pages") or []) if x}
                raw_r = hp_data.get("redirects") if isinstance(hp_data.get("redirects"), dict) else {}
                page_redirects = {str(k).strip().lower(): str(v).strip().lower() for k, v in raw_r.items() if k and v}
        except Exception:
            pass

    inbound_body_map = {}
    try:
        _pv_dir = str(Path("/home/brainuser/workspaces/Marketing-Hiltbrand-Pro0409/scripts"))
        import sys as _sys
        if _pv_dir not in _sys.path:
            _sys.path.insert(0, _pv_dir)
        import fastsite_page_visibility as _pv_mod
        inbound_body_map = _pv_mod.count_inbound_body_links_for_site(client_dir, slug)
    except Exception:
        inbound_body_map = {}

    html_files = sorted([f for f in client_dir.glob("*.html") if f.name not in ("cockpit.html", "onboarding.html", "404.html", "team-update.html")], key=_page_sort_key)
    stellen = []
    
    for f in html_files:
        content = f.read_text(encoding="utf-8", errors="ignore")
        title_m = re.search(r'<title>(.*?)</title>', content, re.IGNORECASE)
        raw_title = _html.unescape(title_m.group(1)) if title_m else f.stem
        meta_titel_m = re.search(r'<meta\s+name=["\']acp-titel["\']\s+content=["\']([^"\']+)["\']', content, re.IGNORECASE)
        meta_firma_m = re.search(r'<meta\s+name=["\'](?:acp-firma|firma)["\']\s+content=["\']([^"\']+)["\']', content, re.IGNORECASE)
        meta_icon_m = re.search(r'<meta\s+name=["\']acp-icon["\']\s+content=["\']([^"\']+)["\']', content, re.IGNORECASE)
        meta_host_m = re.search(r'<meta\s+name=["\'](?:acp-host|host-website)["\']\s+content=["\']([^"\']+)["\']', content, re.IGNORECASE)
        meta_akzent_m = re.search(r'<meta\s+name=["\'](?:acp-akzent|brand-color)["\']\s+content=["\']([^"\']+)["\']', content, re.IGNORECASE)

        if meta_titel_m:
            title = _html.unescape(meta_titel_m.group(1)).strip()
        else:
            title = raw_title.split("·")[0].split("|")[0].split("\u2014")[0].strip() if title_m else f.stem
        if f.name == "index.html" and title == name:
            title = f"{name} (Hauptseite)" 
        
        job_firma = _html.unescape(meta_firma_m.group(1)).strip() if meta_firma_m else ("Zurbuchen Holzbau AG" if "zurbuchen" in f.name.lower() else name)
        job_icon = _html.unescape(meta_icon_m.group(1)).strip() if meta_icon_m else ("🌲" if "zurbuchen" in f.name.lower() else "")
        job_akzent = _html.unescape(meta_akzent_m.group(1)).strip() if meta_akzent_m else "#d97706"
        job_host = _html.unescape(meta_host_m.group(1)).strip() if meta_host_m else ""

        edge_url = f"/{slug}/{f.name}" if (profile and profile.get("is_local_sandbox")) else f"https://embed.magnet-xs.ch/{slug}/{f.name}"
        widget_code = (
            f'<iframe src="{edge_url}?embed=true" '
            f'style="width:1px; min-width:100%; max-width:100%; display:block; border:none; min-height:600px;" scrolling="no" id="acp-job-widget"></iframe>\n'
            f'<script>window.addEventListener("message",function(e){{'
            f'if(e.data&&e.data.type==="acp-embed-resize"){{'
            f'var el=document.getElementById("acp-job-widget");'
            f'if(el)el.style.height=e.data.height+"px";'
            f'}}'
            f'}});</script>'
        )
        
        is_live = False
        embedded_url = None
        embedded_label = "Nicht eingebaut"
        status = "Entwurf im Studio"
        status_badge = "ENTWURF"
        
        if f.name in live_embeds:
            info = live_embeds[f.name]
            is_live = True
            embedded_url = info.get("url", "")
            embedded_label = info.get("label") or embedded_url.replace("https://", "").replace("http://", "").rstrip("/")
            status = f"Live als Widget eingebaut auf {embedded_label}"
            status_badge = "LIVE WIDGET"
        
        stellen.append({
            "id": f.stem.lower(),
            "titel": title,
            "firma": job_firma,
            "icon": job_icon,
            "datei": f.name,
            "folder": slug,
            "edge_url": edge_url,
            "host_webseite": embedded_url or job_host or (profile.get("host_jobs_url") if profile else (f"/{slug}/" if slug.startswith("sandbox-") else f"https://embed.magnet-xs.ch/{slug}/")),
            "host_label": embedded_label,
            "farb_akzent": job_akzent,
            "widget_code": widget_code,
            "is_live": is_live,
            "is_live_embedded": is_live,
            "live_url": embedded_url or edge_url,
            "embedded_page_url": embedded_url,
            "embedded_page_label": embedded_label,
            "status": status,
            "status_badge": status_badge,
            "is_hidden": (f.name.lower() in hidden_pages_set),
            "redirect_target": page_redirects.get(f.name.lower(), ""),
            "inbound_body_links": inbound_body_map.get(f.name.lower(), {"count": 0, "files": []})
        })

    with open(client_dir / "stellen.json", "w", encoding="utf-8") as f:
        json.dump(stellen, f, indent=2, ensure_ascii=False)
    return stellen

def get_framework_version() -> str:
    v_file = BASE_DIR / "VERSION"
    if v_file.exists():
        return v_file.read_text(encoding="utf-8").strip()
    return "3.4.1"

def build_cockpit(slug: str):
    """Kompiliert das vollwertige FastSite Cockpit für den Mandanten."""
    client_dir = BASE_DIR / slug
    if not client_dir.exists():
        print(f"❌ Mandant {slug} nicht gefunden in {client_dir}")
        return False

    name = slug.replace("preview-", "").replace("-", " ").title()
    for candidate_name in ("config.json", "company.json"):
        cfg_file = client_dir / candidate_name
        if cfg_file.exists():
            try:
                cfg = json.loads(cfg_file.read_text(encoding="utf-8"))
                name = cfg.get("name") or cfg.get("company_name") or name
                break
            except Exception:
                pass

    clean_slug = slug.replace("preview-", "")
    profile = get_client_profile(slug, client_dir, name)
    name = profile["name"]
    short_name = profile["short_name"]
    host_url = profile["host_url"]
    host_jobs_url = profile["host_jobs_url"]
    clean_host_url = host_url.replace("https://", "").replace("http://", "")
    clean_jobs_domain = host_jobs_url.replace("https://", "").replace("http://", "")
    brand_title = profile["brand_title"]
    work_category_label = profile["work_category_label"]

    # 1. Bilder & Stellen scannen
    bilder = scan_images(client_dir, slug, default_category=work_category_label)
    stellen = scan_stellen(client_dir, slug, name, profile=profile)

    # 2. Viewport- und Dateivorgaben ermitteln
    default_viewport_file = "index.html"
    default_viewport_src = "index.html?embed=true"
    initial_job_title = "Aktive Stelle"

    if clean_slug == "hiltbrand" and (client_dir / "Hiltbrand_Dachdecker_Pragmatisch.html").exists():
        default_viewport_file = "Hiltbrand_Dachdecker_Pragmatisch.html"
        default_viewport_src = "Hiltbrand_Dachdecker_Pragmatisch.html?embed=true"
        initial_job_title = "Dachdecker EFZ (80–100%)"
    elif stellen:
        default_viewport_file = stellen[0].get("datei", "index.html")
        default_viewport_src = f"{default_viewport_file}?embed=true"
        initial_job_title = stellen[0].get("titel", "Aktive Stelle")

    sync_folder_name = "Hiltbrand-Karriere" if "hiltbrand" in clean_slug else f"{clean_slug}-web"

    # 3. Template einlesen
    cockpit_app_file = TEMPLATES_DIR / "cockpit-app.html"
    js_template_file = TEMPLATES_DIR / "cockpit-script-template.js"
    
    content = cockpit_app_file.read_text(encoding="utf-8")
    js_template_code = js_template_file.read_text(encoding="utf-8")

    # 4. Branding & Pfade anpassen
    fw_version = get_framework_version()
    now_build = datetime.now(ZoneInfo("Europe/Zurich")).strftime("%Y-%m-%d %H:%M")

    # Platzhalter ersetzen
    replacements = {
        "__CLIENT_NAME__": name,
        "__CLIENT_SHORT_NAME__": short_name,
        "__CLIENT_SLUG__": slug,
        "__CLIENT_STUDIO_TITLE__": brand_title,
        "__FRAMEWORK_VERSION__": fw_version,
        "__HOST_URL__": host_url,
        "__HOST_URL_CLEAN__": clean_host_url,
        "__HOST_JOBS_URL__": host_jobs_url,
        "__HOST_JOBS_DOMAIN__": clean_jobs_domain,
        "__WORK_CATEGORY_LABEL__": work_category_label,
        "__DEFAULT_VIEWPORT_SRC__": default_viewport_src,
        "__DEFAULT_VIEWPORT_FILE__": default_viewport_file,
        "__INITIAL_JOB_TITLE__": initial_job_title,
        "__SYNC_FOLDER_NAME__": sync_folder_name
    }
    for placeholder, val in replacements.items():
        content = content.replace(placeholder, str(val))

    # Regex-Absicherungen für Alt-Templates / Fallbacks
    content = re.sub(r'<title>.*?</title>', f'<title>{name} · FastSite Studio · v{fw_version}</title>', content, flags=re.IGNORECASE)
    content = re.sub(r'<span class="acp-version-badge"[^>]*>.*?</span>', f'<span class="acp-version-badge" id="acp-version-badge" title="FastSite Framework v{fw_version}">v{fw_version}</span>', content)
    content = content.replace('<span class="acp-brand-text" id="acp-brand-label">KARRIERE-STUDIO</span>', f'<span class="acp-brand-text" id="acp-brand-label">{brand_title}</span>')
    content = content.replace('Hiltbrand & Zurbuchen Karriere-Studio', f'{name} FastSite Studio')
    content = content.replace('id="picker-current-firm">Hiltbrand<', f'id="picker-current-firm">{name}<')
    content = content.replace('id="acp-stage-client-pill">Hiltbrand Gebäudehüllen AG<', f'id="acp-stage-client-pill">{name}<')
    is_sb_build = bool(profile.get("is_local_sandbox"))
    content = content.replace('https://embed.magnet-xs.ch/hiltbrand/cockpit', f'/{slug}/cockpit.html' if is_sb_build else f'https://embed.magnet-xs.ch/{slug}/cockpit')
    content = content.replace('https://dachdecker-berneroberland.ch/jobs/', host_jobs_url if clean_slug == 'hiltbrand' else (f'/{slug}/' if is_sb_build else f'https://embed.magnet-xs.ch/{slug}/'))
    content = content.replace('Hiltbrand-Karriere\\images\\', f'{sync_folder_name}\\images\\')

    if profile.get("is_website_studio", False):
        content = content.replace('<span class="nav-label">Stellen</span>', '<span class="nav-label">Seiten</span>')
        content = content.replace('title="Stellen-Zentrale: Mandanten &amp; Inserate"', 'title="Seiten-Zentrale: Navigation &amp; Entwürfe"')
        content = content.replace('<span>Stelle auswählen (<span id="dropdown-count">3</span>)</span>', f'<span>Seite auswählen (<span id="dropdown-count">{len(stellen)}</span>)</span>')
        content = content.replace('FASTSITE STUDIO · STELLEN-ZENTRALE &amp; INSERATE', 'FASTSITE STUDIO · SEITEN-ZENTRALE &amp; NAVIGATION')
        content = content.replace('Stellen-Zentrale &amp; Inserate-Manager', 'Seiten-Zentrale &amp; Entwurfs-Manager')
        content = content.replace('Zentrale Verwaltung aller Stelleninserate. Ändere Inhalte lokal oder kopiere den fertigen Einbettungscode für den Webmaster.', 'Zentrale Übersicht aller Seiten und Entwürfe deiner Website auf Schweizer Edge-Infrastruktur.')
        content = content.replace('Jede Stelle ist eine eigenständige, responsive Web-Komponente auf Schweizer Edge-Infrastruktur.', 'Jede Unterseite ist eine eigenständige, responsive Web-Komponente auf Schweizer Edge-Infrastruktur.')
        content = content.replace('placeholder="Datei oder Stelle suchen..."', 'placeholder="Unterseite suchen..."')
        content = content.replace('<th>Stelle &amp; Mandant</th>', '<th>Seite &amp; Bereich</th>')
        content = content.replace('So funktioniert dein Karriere-Cockpit', 'So funktioniert dein FastSite Studio')
        content = content.replace('Perfekt für deine Karriereseite: Lade hier gezielt Fotos für Stellenanzeigen, Team-Porträts und Baustellen hoch.', 'Perfekt für deine Firmen-Website: Lade hier gezielt Fotos für Team-Porträts, Referenzen und Baustellen hoch.')
        content = content.replace('Stellen-Katalog (MD) ↗', 'Seiten-Übersicht ↗')

    # 5. JS Template füllen
    for s in stellen:
        if "widget_code" in s:
            s["widget_code"] = s["widget_code"].replace("</script>", "<\\/script>")

    stellen_json_str = json.dumps(stellen, ensure_ascii=False)
    bilder_json_str = json.dumps(bilder, ensure_ascii=False)
    profile_json_str = json.dumps(profile, indent=2, ensure_ascii=False)
    for _bad_w in ("Gewerke", "Gewerk", "Gesellen", "Geselle", "Azubis", "Azubi", "Kostenvoranschlag", "Notdienst", "Urlaub"):
        if _bad_w in profile_json_str:
            _esc_w = _bad_w[0] + f"\\u{ord(_bad_w[1]):04x}" + _bad_w[2:]
            profile_json_str = profile_json_str.replace(_bad_w, _esc_w)

    compiled_js = re.sub(r'var ACP_COCKPIT_VERSION = ".*?";', f'var ACP_COCKPIT_VERSION = "v{fw_version}";', js_template_code)
    compiled_js = re.sub(r'var ACP_COCKPIT_BUILD = ".*?";', f'var ACP_COCKPIT_BUILD = "{now_build}";', compiled_js)
    compiled_js = compiled_js.replace('Magnet-XS Karriere-Cockpit', f'{name} FastSite Studio')
    compiled_js = compiled_js.replace("/* __BILDER_JSON__ */", bilder_json_str)
    compiled_js = compiled_js.replace("/* __STELLEN_JSON__ */", stellen_json_str)
    compiled_js = compiled_js.replace("/* __CLIENT_PROFILE_JSON__ */", profile_json_str)
    
    # Pfad-Ersetzungen im JS
    compiled_js = compiled_js.replace("https://embed.magnet-xs.ch/hiltbrand/", f"/{slug}/" if is_sb_build else f"https://embed.magnet-xs.ch/{slug}/")
    compiled_js = compiled_js.replace("'hiltbrand'", f"'{slug}'")
    compiled_js = compiled_js.replace('"hiltbrand"', f'"{slug}"')

    # Node.js Syntaxprüfung des kompilierten JS vor der Injektion
    node_bin = shutil.which("node") or "/home/brainuser/node-v22/bin/node"
    if os.path.exists(node_bin):
        import tempfile
        import subprocess
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tmp:
            tmp.write(compiled_js)
            tmp_path = tmp.name
        try:
            res = subprocess.run([node_bin, "-c", tmp_path], capture_output=True, text=True)
            if res.returncode != 0:
                print(f"❌ [SyntaxError] Node.js Syntaxprüfung für {slug} fehlgeschlagen:\n{res.stderr}")
                raise SyntaxError(f"JavaScript-Syntaxfehler in Cockpit-Engine ({slug}): {res.stderr}")
        finally:
            if os.path.exists(tmp_path):
                os.remove(tmp_path)

    # Script-Tag ersetzen
    new_script_tag = f'<script id="acp-studio-main-engine">\n{compiled_js}\n</script>'
    if '<script id="acp-studio-main-engine">' in content:
        content = re.sub(r'<script id="acp-studio-main-engine">.*?</script>', lambda m: new_script_tag, content, flags=re.DOTALL)
    else:
        last_idx = content.rfind("<script")
        if last_idx != -1:
            end_idx = content.find("</script>", last_idx) + len("</script>")
            content = content[:last_idx] + new_script_tag + content[end_idx:]

    target_cockpit = client_dir / "cockpit.html"
    target_cockpit.write_text(content, encoding="utf-8")
    print(f"✨ Vollwertiges FastSite Studio Cockpit v{fw_version} für {name} ({slug}) generiert: {len(content)} Bytes")
    return True

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Build Client Cockpit v3.4.1")
    parser.add_argument("--slug", required=True, help="Mandanten-Slug (z. B. muster-holzbau)")
    args = parser.parse_args()
    build_cockpit(args.slug)
