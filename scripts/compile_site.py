#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
WebPilot Unified Compiler (compile_site.py)
===========================================
Führt das ACP-Standard-Paradigma (data-i18n für UI-Strings, data-slot für Mandanten-Daten)
in einem einzigen deterministischen Edge-Compiler zusammen.

Doktrin:
1. UI-Texte, Navigation, Buttons & Formulare: 'data-i18n="section.key"' -> aus 'templates/i18n/{lang}.json'
2. Mandanten-Stammdaten & Inhalts-Slots: 'data-slot="key"' -> aus '{site}/company.json'
3. Übersetzungs- & Slot-Integrität: 100% verifizierbar vor dem Git-Push.
4. Auto-SEO & GEO Hintergrund-Autopilot: Schema.org JSON-LD, OpenGraph, Local-SEO Alt-Tags, llms.txt & sitemap.xml.
"""

import os
import sys
import re
import json
import time
import argparse
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
TEMPLATES_DIR = BASE_DIR / "templates"
I18N_DIR = TEMPLATES_DIR / "i18n"


def get_nested_val(data: dict, key_path: str):
    """Liest verschachtelte Keys wie 'nav.home' oder 'contact.form_title'."""
    parts = key_path.split(".")
    curr = data
    for p in parts:
        if isinstance(curr, dict) and p in curr:
            curr = curr[p]
        else:
            return None
    return curr


def load_i18n(lang: str = "de") -> dict:
    """Lädt das Sprachwörterbuch."""
    lang_file = I18N_DIR / f"{lang}.json"
    if not lang_file.exists():
        lang_file = I18N_DIR / "de.json"
    if not lang_file.exists():
        return {}
    with open(lang_file, "r", encoding="utf-8") as f:
        return json.load(f)


def load_company(site_dir: Path) -> dict:
    """Lädt company.json des Mandanten."""
    comp_file = site_dir / "company.json"
    if not comp_file.exists():
        return {}
    with open(comp_file, "r", encoding="utf-8") as f:
        return json.load(f)


def compile_html(html: str, i18n_data: dict, slot_data: dict) -> tuple[str, dict]:
    """
    Kompiliert HTML-Dateien durch Auflösung von:
    1. data-i18n="key.path"
    2. data-i18n-placeholder="key.path"
    3. data-slot="key"
    """
    stats = {"i18n_updated": 0, "slots_updated": 0, "placeholders_updated": 0, "missing_keys": []}

    # 1. data-i18n
    def i18n_replacer(match):
        tag = match.group("tag")
        attrs = match.group("attrs")
        key = match.group("key")
        old_val = match.group("content")

        val = get_nested_val(i18n_data, key)
        if val is None:
            stats["missing_keys"].append(f"i18n:{key}")
            return match.group(0)

        val_str = str(val)
        if old_val.strip() != val_str.strip():
            stats["i18n_updated"] += 1
            return f"<{tag}{attrs}>{val_str}</{tag}>"
        return match.group(0)

    p_i18n = re.compile(
        r'<(?P<tag>[a-zA-Z0-9]+)(?P<attrs>[^>]*?\bdata-i18n=["\'](?P<key>[a-zA-Z0-9_.-]+)["\'][^>]*)>(?P<content>.*?)</(?P=tag)>',
        re.DOTALL | re.IGNORECASE,
    )
    html = p_i18n.sub(i18n_replacer, html)

    # 2. data-i18n-placeholder
    def placeholder_replacer(match):
        pre = match.group("pre")
        key = match.group("key")
        post = match.group("post")

        val = get_nested_val(i18n_data, key)
        if val is None:
            stats["missing_keys"].append(f"placeholder:{key}")
            return match.group(0)

        val_str = str(val)
        full = match.group(0)
        if 'placeholder="' in full or "placeholder='" in full:
            new_full = re.sub(r'placeholder=["\'][^"\']*["\']', f'placeholder="{val_str}"', full)
            if new_full != full:
                stats["placeholders_updated"] += 1
            return new_full
        else:
            stats["placeholders_updated"] += 1
            return f'{pre}data-i18n-placeholder="{key}" placeholder="{val_str}"{post}'

    p_plh = re.compile(
        r'(?P<pre><[a-zA-Z0-9]+\b[^>]*?\b)data-i18n-placeholder=["\'](?P<key>[a-zA-Z0-9_.-]+)["\'](?P<post>[^>]*>)',
        re.IGNORECASE,
    )
    html = p_plh.sub(placeholder_replacer, html)

    # 3. data-slot
    def slot_replacer(match):
        tag = match.group("tag")
        attrs = match.group("attrs")
        slot = match.group("slot")
        old_val = match.group("content")

        if slot not in slot_data:
            return match.group(0)

        val_str = str(slot_data[slot])
        new_attrs = attrs

        if tag.lower() == "a":
            if slot in ("email", "email_link"):
                new_attrs = re.sub(r'href=["\']mailto:[^"\']*["\']', f'href="mailto:{val_str}"', new_attrs)
            elif slot in ("phone", "phone_link") and "phone_clean" in slot_data:
                new_attrs = re.sub(r'href=["\']tel:[^"\']*["\']', f'href="tel:{slot_data["phone_clean"]}"', new_attrs)
            elif slot in ("whatsapp", "whatsapp_link") and "whatsapp_clean" in slot_data:
                new_attrs = re.sub(r'href=["\']https://wa\.me/[^"\']*["\']', f'href="https://wa.me/{slot_data["whatsapp_clean"]}"', new_attrs)

        if old_val.strip() != val_str.strip() or new_attrs != attrs:
            stats["slots_updated"] += 1
            return f"<{tag}{new_attrs}>{val_str}</{tag}>"
        return match.group(0)

    p_slot = re.compile(
        r'<(?P<tag>[a-zA-Z0-9]+)(?P<attrs>[^>]*?\bdata-slot=["\'](?P<slot>[a-zA-Z0-9_-]+)["\'][^>]*)>(?P<content>.*?)</(?P=tag)>',
        re.DOTALL | re.IGNORECASE,
    )
    html = p_slot.sub(slot_replacer, html)

    # 4. Swiss Lexicon Guard (§ Helvetische Doktrin): Erzwingt Schweizer Vokabular & Eszett-Verbot
    try:
        from swiss_lexicon_guard import enforce_swiss_standards
        html, swiss_fixes = enforce_swiss_standards(html)
        stats["swiss_fixes"] = len(swiss_fixes)
        stats["swiss_details"] = [f["description"] for f in swiss_fixes]
    except ImportError:
        stats["swiss_fixes"] = 0
        stats["swiss_details"] = []

    # 4b. Hard Anti-Em-Dash (#LANG-01) & Anti-Kicker-Before (#UI-01/#UI-02) Sanitizer
    RE_FORBIDDEN_EM_DASH = re.compile(r"(?<!\.)\u2014")
    RE_KICKER_BEFORE_RULE = re.compile(r"[ 	]*\.[a-zA-Z0-9_.\-\s]*?(?:kicker|eyebrow|section-tag)[a-zA-Z0-9_.\-]*::before\s*\{[^}]*\}\n?")
    if RE_KICKER_BEFORE_RULE.search(html):
        html = RE_KICKER_BEFORE_RULE.sub("", html)
        stats["swiss_fixes"] = stats.get("swiss_fixes", 0) + 1
    if RE_FORBIDDEN_EM_DASH.search(html):
        html = re.sub(r"([a-zäöü0-9»)])\s+\u2014\s+([a-zäöü])", r", ", html)
        html = re.sub(r"\s+\u2014\s+", " – ", html)
        html = RE_FORBIDDEN_EM_DASH.sub("–", html)
        stats["swiss_fixes"] = stats.get("swiss_fixes", 0) + 1

    return html, stats


def compile_site_dir(site_dir: Path, lang: str = "de", dry_run: bool = False) -> dict:
    """Kompiliert eine vollständige Website-Instanz."""
    i18n_dict = load_i18n(lang)
    company_dict = load_company(site_dir)

    from sync_company_slots import compute_derived_fields
    slot_data = compute_derived_fields(company_dict)

    skip_names = {"cockpit.html", "onboarding.html", "cockpit-app.html"}
    html_files = sorted(hf for hf in site_dir.glob("*.html") if hf.name not in skip_names)
    total_stats = {
        "site": site_dir.name,
        "lang": lang,
        "files_checked": len(html_files),
        "files_modified": 0,
        "i18n_updated": 0,
        "slots_updated": 0,
        "placeholders_updated": 0,
        "swiss_fixes": 0,
        "missing_keys": set(),
    }

    for hf in html_files:
        with open(hf, "r", encoding="utf-8") as f:
            content = f.read()

        new_content, f_stats = compile_html(content, i18n_dict, slot_data)
        mod = (f_stats["i18n_updated"] + f_stats["slots_updated"] + f_stats["placeholders_updated"] + f_stats.get("swiss_fixes", 0)) > 0
        if mod:
            total_stats["files_modified"] += 1
            total_stats["i18n_updated"] += f_stats["i18n_updated"]
            total_stats["slots_updated"] += f_stats["slots_updated"]
            total_stats["placeholders_updated"] += f_stats["placeholders_updated"]
            total_stats["swiss_fixes"] += f_stats.get("swiss_fixes", 0)
            if not dry_run:
                with open(hf, "w", encoding="utf-8") as f:
                    f.write(new_content)

        for m in f_stats["missing_keys"]:
            total_stats["missing_keys"].add(m)

    # 4b. Partner Attribution & Modal Guard
    if not dry_run:
        try:
            import inject_partner_attribution as ipa
            if site_dir.name in ipa.SHOWCASE_CONFIGS:
                r_data = json.loads(ipa.LEAD_ROUTING_FILE.read_text(encoding="utf-8"))
                cfg = ipa.SHOWCASE_CONFIGS[site_dir.name]
                partner = ipa.load_partner_for_showcase(r_data, cfg["routing_slug"])
                for hf in sorted(p for p in site_dir.glob("*.html") if p.name not in skip_names):
                    if ipa.process_html_file(hf, partner, cfg):
                        total_stats["files_modified"] += 1
        except Exception:
            pass

    # 5. Multi-Page CSS & Layout Parity Guard (verhindert Cross-Page CSS Drift & Klammer-Brüche)
    try:
        from css_layout_guard import enforce_site_css_parity
        css_rep = enforce_site_css_parity(site_dir, auto_fix=not dry_run)
        total_stats["css_fixed"] = css_rep.get("missing_classes_fixed", [])
        total_stats["css_brace_errors"] = css_rep.get("brace_errors", [])
        if total_stats["css_fixed"]:
            total_stats["files_modified"] += 1
    except ImportError:
        total_stats["css_fixed"] = []
        total_stats["css_brace_errors"] = []

    # 6. Auto-SEO & GEO Hintergrund-Autopilot (Schema.org JSON-LD, OpenGraph, Local-SEO Alt-Tags, llms.txt, sitemap.xml & robots.txt)
    if not dry_run and (site_dir.name.startswith("preview-") or site_dir.name == "webpilot"):
        try:
            from webpilot_seo_geo_autopilot import run_seo_geo_autopilot_for_site
            seo_rep = run_seo_geo_autopilot_for_site(site_dir, context_action="compile_site")
            total_stats["seo_geo_autopilot"] = seo_rep
            if seo_rep.get("html_files_modified", 0) > 0:
                total_stats["files_modified"] += seo_rep["html_files_modified"]
        except Exception as seo_ex:
            total_stats["seo_geo_error"] = str(seo_ex)

    # 7. WebPilot Bilder- & Cloudflare-Asset-Katalog (BILDER_VERZEICHNIS.md, bilder.json & Master-Katalog)
    if not dry_run:
        try:
            from webpilot_asset_catalog import update_asset_catalog
            cat_rep = update_asset_catalog(site_dir=site_dir, update_master=True)
            total_stats["asset_catalog"] = cat_rep
        except Exception as cat_ex:
            total_stats["asset_catalog_error"] = str(cat_ex)

    total_stats["missing_keys"] = list(total_stats["missing_keys"])
    return total_stats


def main():
    parser = argparse.ArgumentParser(description="WebPilot i18n & Slot Unified Compiler")
    parser.add_argument("--site", "--slug", dest="site", help="Site-Ordner oder Slug (z.B. hochuli, preview-hochuli, her11)")
    parser.add_argument("--lang", default="de", help="Sprache (de, fr, en)")
    parser.add_argument("--all", action="store_true", help="Alle Mandanten kompilieren")
    parser.add_argument("--dry-run", action="store_true", help="Änderungen nur anzeigen")
    parser.add_argument("--git-push", action="store_true", help="Automatisch committen & pushen")
    parser.add_argument("--skip-device-audit", action="store_true", help="Überspringt das Playwright 3-Zonen Doppel-Systemaugen Gate")

    args = parser.parse_args()
    start_time = time.time()

    if not args.site and not args.all:
        parser.print_help()
        sys.exit(1)

    target_dirs = []
    if args.site:
        p = BASE_DIR / args.site
        if not p.is_dir() and (BASE_DIR / f"preview-{args.site}").is_dir():
            p = BASE_DIR / f"preview-{args.site}"
        if not p.is_dir():
            p = Path(args.site).resolve()
        if not p.is_dir():
            print(f"Fehler: {args.site} nicht gefunden.")
            sys.exit(1)
        target_dirs.append(p)
    elif args.all:
        for item in BASE_DIR.iterdir():
            if item.is_dir() and (item / "company.json").exists():
                target_dirs.append(item)

    any_changes = False
    for td in target_dirs:
        res = compile_site_dir(td, lang=args.lang, dry_run=args.dry_run)
        print(f"Site: {res['site']} [Lang: {res['lang']}]")
        print(f"  Files: {res['files_checked']} geprüft, {res['files_modified']} modifiziert")
        print(f"  Slots synchronisiert: {res['slots_updated']}")
        print(f"  i18n-Strings synchronisiert: {res['i18n_updated']}")
        print(f"  Placeholders synchronisiert: {res['placeholders_updated']}")
        print(f"  Swiss Lexicon Anpassungen: {res['swiss_fixes']}")
        if res.get("css_fixed"):
            print(f"  CSS-Parität synchronisiert: {', '.join(res['css_fixed'])}")
        if res.get("css_brace_errors"):
            print(f"  🚨 CSS-Klammer-Fehler: {', '.join(res['css_brace_errors'])}")
        if res.get("seo_geo_autopilot"):
            sg = res["seo_geo_autopilot"]
            print(f"  🔍 Auto-SEO & GEO Autopilot: Schema.org ({sg.get('schema_type')}), OG, Alt-Tags (+{sg.get('imgs_alt_upgraded')}), llms.txt & sitemap.xml ({sg.get('elapsed_ms')} ms)")
        if res["missing_keys"]:
            print(f"  WARNUNG: Fehlende Keys im Wörterbuch: {', '.join(res['missing_keys'])}")
        if res["files_modified"] > 0:
            any_changes = True

    if not args.dry_run and not args.skip_device_audit:
        node_bin = "/home/brainuser/node-v22/bin/node"
        if not os.path.exists(node_bin):
            node_bin = "node"
        audit_script = BASE_DIR / "scripts" / "audit_webpilot_devices.mjs"
        if audit_script.exists():
            for td in target_dirs:
                print(f"\n[Doppel-Systemaugen Gate] Prüfe {td.name} über alle 3 Geräte-Zonen & Interaktions-Ansichten...")
                proc = subprocess.run([node_bin, str(audit_script), "--site", td.name], cwd=str(BASE_DIR))
                if proc.returncode != 0:
                    print(f"🚨 DOPPEL-SYSTEMAUGEN GATE BLOCKIERT: P1/P2 Befunde in {td.name} entdeckt! Bitte vor dem Release beheben.")
                    sys.exit(1)

    if args.git_push and any_changes and not args.dry_run:
        print("\nFühre Git Push aus...")
        try:
            for td in target_dirs:
                subprocess.run(["git", "add", td.name], cwd=str(BASE_DIR), check=True)
            subprocess.run(["git", "add", "templates/i18n/"], cwd=str(BASE_DIR), check=True)
            commit_msg = f"fix(i18n): compile site framework ({args.site or 'all'}) [{args.lang}]"
            subprocess.run(["git", "commit", "-m", commit_msg], cwd=str(BASE_DIR), check=True)
            subprocess.run(["git", "push", "origin", "main"], cwd=str(BASE_DIR), check=True)
            print("Git Push erfolgreich!")
        except Exception as e:
            print(f"Git Push Fehler: {e}")

    elapsed = time.time() - start_time
    print(f"\nKompiliert in {elapsed:.3f} Sekunden.")


if __name__ == "__main__":
    main()
