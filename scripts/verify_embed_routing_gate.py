#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
verify_embed_routing_gate.py – Deterministisches Pre-Push Routing- & Embed-Gate fuer mxs-embed
==============================================================================================
Verhindert vor jedem Git-Push in < 1s, dass ein Direkt-Mandantenordner (Karriere-Widget / Cockpit)
durch einen Fehl-Rewrite in functions/_middleware.js auf einen nicht existierenden preview-* Pfad
umgeleitet wird (stiller HTTP 200 SPA-Fallback 'WebPilot Swiss Edge' mit X-Frame-Options: DENY).

Prueft 5 harte Invarianzen (#BE-12 & #SYS-01):
1. Jeder Top-Level-Mandantenordner ohne 'preview-'-Praefix, der eine stellen.json oder Widget-HTMLs
   besitzt (z. B. hiltbrand, zurbuchen, cotra, muster-holzbau, hochuli-zimmermann + kuenftige Ordner), MUSS in
   functions/_middleware.js in DIRECT_ONLY_FOLDERS oder DUAL_EMBED_AND_PREVIEW_FOLDERS stehen.
2. Jede in stellen.json eines Direkt-Mandantenordners referenzierte "datei" muss physisch im
   jeweiligen Mandanten-Ordner existieren (und auch falls in hiltbrand/stellen.json auf einen
   Nachbarordner wie folder="zurbuchen" verwiesen wird).
3. Keine Widget-HTML-Datei in einem Direkt-Mandantenordner darf <meta http-equiv="X-Frame-Options" content="DENY"
   enthalten.
4. Jede Karriere-Widget-HTML-Datei (Ordner mit stellen.json, ohne cockpit.html) MUSS zwingend den
   iFrame-Resize-Hook 'acp-embed-resize' sowie einen WhatsApp-Hook ('wa.me/' oder 'data-required="whatsapp-cta"')
   im Body enthalten (100 % Paritaet zu watchdog_framework_integrity.py).
5. Synthetischer 4-Proben Negativ-Selbsttest (--self-test): Beweist deterministisch, dass das Gate bei
   Missing Folder, XFO DENY, fehlendem acp-embed-resize oder fehlendem WhatsApp-Hook sofort mit EXIT 1 blockiert.

Canary: BACKEND-DB-2026-V1 | DEPLOY-MAP-2026-V1 | LANG-CH-2026-V1 (100 % ss statt Eszett)
"""

import argparse
import hashlib
import json
import os
import re
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
MIDDLEWARE_PATH = REPO_ROOT / "functions" / "_middleware.js"
TENANT_REDIRECTS_PATH = REPO_ROOT / "functions" / "lib" / "tenant_redirects.js"
META_CAPI_CONFIG_PATH = REPO_ROOT / "functions" / "lib" / "meta-capi-config.js"
LIVE_DOMAINS_MAP_PATH = REPO_ROOT / "functions" / "lib" / "live_domains_map.js"
LIVE_CUSTOM_DOMAIN_FOLDERS = ("webpilot", "mxs-talent", "unsere-stellen")

SYSTEM_AND_RESERVED_FOLDERS = {
    ".git",
    ".github",
    ".wrangler",
    "node_modules",
    "ads-review",
    "artifacts",
    "boardroom",
    "brand-gallery",
    "client-preview",
    "config",
    "functions",
    "leads",
    "mxs-talent",
    "login",
    "partner",
    "partner-jobs",
    "reports",
    "scripts",
    "staging-mxs-talent",
    "team_submissions",
    "templates",
    "unsere-stellen",
    "visual-dna",
    "webpilot",
    "images",
    "css",
    "js",
    "fonts",
    "sandbox-fastsite-qa",
    "sandbox-fastsite-qa-other",
}

XFO_DENY_REGEX = re.compile(
    r'<meta\s+[^>]*http-equiv\s*=\s*["\']X-Frame-Options["\'][^>]*content\s*=\s*["\'](?:DENY|SAMEORIGIN)["\']',
    re.IGNORECASE,
)

SHRINK_LOCK_REGEX = re.compile(r"documentElement\.scrollHeight", re.IGNORECASE)
LEGACY_SHRINK_LOCK_ALLOWLIST = {
    "cotra/Cotra_Autotransport_Fahrer.html",
    "cotra/cotra_Chauffeur_CE.html",
    "cotra/index.html",
    "hiltbrand/Hiltbrand_Dachdecker.html",
    "muster-holzbau/index.html",
    "muster-holzbau/Muster_Holzbau_Zimmermann.html",
}


def parse_middleware_registered_folders(middleware_text: str) -> set[str]:
    registered = set()
    for var_name in ("DIRECT_ONLY_FOLDERS", "DUAL_EMBED_AND_PREVIEW_FOLDERS"):
        m = re.search(rf"const\s+{var_name}\s*=\s*\[([^\]]*)\]", middleware_text)
        if m:
            items = re.findall(r"['\"]([a-zA-Z0-9_-]+)['\"]", m.group(1))
            registered.update(s.lower() for s in items)
    return registered


def parse_redirects_file(redirects_path: Path) -> dict[str, dict]:
    rules: dict[str, dict] = {}
    if not redirects_path.is_file():
        return rules
    for raw_line in redirects_path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split()
        if len(parts) < 2:
            continue
        raw_src, raw_dst = parts[0].strip(), parts[1].strip()
        status = 301
        if len(parts) >= 3:
            try:
                status = int(parts[2].strip())
            except ValueError:
                status = 301
        norm_src = "/" + raw_src.lstrip("/").rstrip("/") if raw_src != "/" else "/"
        if not norm_src:
            norm_src = "/"
        rules[norm_src] = {"to": raw_dst, "status": status}
    return dict(sorted(rules.items(), key=lambda kv: kv[0]))


def collect_repo_redirects(repo_root: Path) -> dict[str, dict]:
    expected: dict[str, dict] = {}
    for redir_file in sorted(repo_root.glob("*/_redirects")):
        folder = redir_file.parent.name
        if folder.startswith("."):
            continue
        parsed = parse_redirects_file(redir_file)
        if parsed:
            expected[folder] = parsed
    return expected


def run_routing_audit(
    middleware_override: str | None = None,
    injected_xfo_html: tuple[str, str] | None = None,
    injected_career_html: tuple[str, str] | None = None,
    root_404_override: str | None = None,
    live_domain_override: dict[tuple[str, str], str] | None = None,
    redirects_js_override: str | None = None,
    meta_capi_config_override: str | None = None,
    live_domains_js_override: str | None = None,
    sandbox_tracked_override: list[str] | None = None,
    quiet: bool = False,
) -> list[str]:
    errors: list[str] = []

    if middleware_override is not None:
        mw_text = middleware_override
    else:
        if not MIDDLEWARE_PATH.is_file():
            return [f"CRITICAL: Middleware-Datei fehlt: {MIDDLEWARE_PATH}"]
        mw_text = MIDDLEWARE_PATH.read_text(encoding="utf-8", errors="ignore")

    registered_folders = parse_middleware_registered_folders(mw_text)
    if not registered_folders:
        errors.append(
            "CRITICAL: Konnte DIRECT_ONLY_FOLDERS / DUAL_EMBED_AND_PREVIEW_FOLDERS in functions/_middleware.js nicht parsen!"
        )

    # Pruefe Enterprise Security- & HSTS-Header in _middleware.js und _headers
    headers_file = REPO_ROOT / "_headers"
    if not headers_file.is_file():
        errors.append("[SECURITY-HEADER-GATE] Statische _headers-Datei im Repo-Root fehlt!")
    else:
        hdr_text = headers_file.read_text(encoding="utf-8", errors="ignore")
        for req_hdr in ("Strict-Transport-Security", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"):
            if req_hdr not in mw_text:
                errors.append(f"[SECURITY-HEADER-GATE] Header '{req_hdr}' fehlt in functions/_middleware.js!")
            if req_hdr not in hdr_text:
                errors.append(f"[SECURITY-HEADER-GATE] Header '{req_hdr}' fehlt in _headers!")
        if "X-Frame-Options: DENY" in hdr_text or "frame-ancestors 'none'" in hdr_text:
            errors.append("[SECURITY-HEADER-GATE] Verbotenes X-Frame-Options: DENY oder frame-ancestors 'none' in _headers gefunden!")

    # Scanne alle Top-Level-Ordner ohne preview-* Praefix
    for entry in sorted(REPO_ROOT.iterdir()):
        if not entry.is_dir():
            continue
        folder_name = entry.name
        if folder_name.startswith(".") or folder_name.startswith("preview-"):
            continue
        if folder_name in SYSTEM_AND_RESERVED_FOLDERS:
            continue

        stellen_file = entry / "stellen.json"
        html_files = [p for p in entry.glob("*.html") if p.name != "cockpit.html"]

        if not stellen_file.is_file() and not html_files:
            continue

        # 1. Muss in Middleware registriert sein
        if folder_name.lower() not in registered_folders:
            errors.append(
                f"[ROUTING-GATE] Direkt-Mandantenordner '{folder_name}' besitzt Widgets/stellen.json, "
                f"fehlt aber in DIRECT_ONLY_FOLDERS / DUAL_EMBED_AND_PREVIEW_FOLDERS in functions/_middleware.js!"
            )

        # 2. Pruefe alle Eintraege in stellen.json auf physische Existenz
        if stellen_file.is_file():
            try:
                stellen_data = json.loads(stellen_file.read_text(encoding="utf-8"))
                if isinstance(stellen_data, list):
                    for item in stellen_data:
                        if not isinstance(item, dict):
                            continue
                        datei = (item.get("datei") or "").strip()
                        item_folder = (item.get("folder") or folder_name).strip()
                        if not datei:
                            continue
                        target_dir = REPO_ROOT / item_folder
                        target_file = target_dir / datei
                        if not target_file.is_file():
                            errors.append(
                                f"[MISSING-WIDGET-FILE] {folder_name}/stellen.json referenziert '{item_folder}/{datei}', "
                                f"aber Datei existiert nicht unter {target_file}!"
                            )
                        if item_folder.lower() not in registered_folders and not item_folder.startswith("preview-"):
                            errors.append(
                                f"[ROUTING-GATE] {folder_name}/stellen.json referenziert Ordner '{item_folder}', "
                                f"der nicht in functions/_middleware.js registriert ist!"
                            )
            except Exception as exc:
                errors.append(f"[INVALID-JSON] Konnte {stellen_file} nicht als JSON lesen: {exc}")

        # 3. Pruefe alle Widget-HTML-Dateien (ohne cockpit.html, s. Zeile 125) auf XFO-DENY & Pflicht-Hooks
        has_stellen = stellen_file.is_file()
        for html_path in html_files:
            if html_path.name == "cockpit.html":
                continue
            html_text = html_path.read_text(encoding="utf-8", errors="ignore")
            if XFO_DENY_REGEX.search(html_text):
                errors.append(
                    f"[XFO-DENY-BLOCKER] Widget-HTML '{folder_name}/{html_path.name}' enthaelt "
                    f"<meta http-equiv=\"X-Frame-Options\" content=\"DENY/SAMEORIGIN\"> (blockiert iFrame-Einbettung)!"
                )
            if has_stellen:
                if "acp-embed-resize" not in html_text:
                    errors.append(
                        f"[MISSING-RESIZE-HOOK] Karriere-Widget '{folder_name}/{html_path.name}' enthaelt keinen "
                        f"'acp-embed-resize' postMessage-Sender (iFrame schneidet Inhalt bei min-height:850px ab)!"
                    )
                if 'data-required="whatsapp-cta"' not in html_text and "wa.me/" not in html_text:
                    errors.append(
                        f"[MISSING-WHATSAPP-HOOK] Karriere-Widget '{folder_name}/{html_path.name}' enthaelt weder "
                        f"'wa.me/' noch 'data-required=\"whatsapp-cta\"'!"
                    )
                rel_key = f"{folder_name}/{html_path.name}"
                if (
                    rel_key not in LEGACY_SHRINK_LOCK_ALLOWLIST
                    and "acp-embed-resize" in html_text
                    and SHRINK_LOCK_REGEX.search(html_text)
                    and "measureContentHeight" not in html_text
                ):
                    errors.append(
                        f"[SHRINK-LOCK-BLOCKER] Karriere-Widget '{rel_key}' nutzt documentElement.scrollHeight im Resize-Sender "
                        f"(verursacht Iframe-Shrink-Lock nach FAQ-/Akkordeon-Klick; bitte measureContentHeight() verwenden)!"
                    )

    if injected_xfo_html is not None:
        virt_name, virt_html = injected_xfo_html
        if XFO_DENY_REGEX.search(virt_html):
            errors.append(
                f"[XFO-DENY-BLOCKER] Virtuelles Test-Widget '{virt_name}' enthaelt X-Frame-Options: DENY!"
            )

    if injected_career_html is not None:
        virt_c_name, virt_c_html = injected_career_html
        if "acp-embed-resize" not in virt_c_html:
            errors.append(
                f"[MISSING-RESIZE-HOOK] Virtuelles Karriere-Widget '{virt_c_name}' enthaelt keinen 'acp-embed-resize' Hook!"
            )
        if 'data-required="whatsapp-cta"' not in virt_c_html and "wa.me/" not in virt_c_html:
            errors.append(
                f"[MISSING-WHATSAPP-HOOK] Virtuelles Karriere-Widget '{virt_c_name}' enthaelt keinen WhatsApp-Hook!"
            )
        if (
            virt_c_name not in LEGACY_SHRINK_LOCK_ALLOWLIST
            and "acp-embed-resize" in virt_c_html
            and SHRINK_LOCK_REGEX.search(virt_c_html)
            and "measureContentHeight" not in virt_c_html
        ):
            errors.append(
                f"[SHRINK-LOCK-BLOCKER] Virtuelles Karriere-Widget '{virt_c_name}' nutzt documentElement.scrollHeight!"
            )

    # 6. Go-Live SEO- & HTTP-404-Gate (Root 404.html + Live-Custom-Domain-Ordner)
    root_404_path = REPO_ROOT / "404.html"
    if root_404_override is not None:
        root_404_txt = root_404_override
        root_404_exists = bool(root_404_txt.strip())
    else:
        root_404_exists = root_404_path.is_file()
        root_404_txt = root_404_path.read_text(encoding="utf-8", errors="ignore") if root_404_exists else ""

    if not root_404_exists or "noindex" not in root_404_txt.lower():
        errors.append("[GO-LIVE-SEO-404-GATE] Root-Datei '404.html' fehlt oder enthaelt kein 'noindex'!")
    elif "\u00df" in root_404_txt or "\u1e9e" in root_404_txt:
        errors.append("[GO-LIVE-SEO-404-GATE] Root-Datei '404.html' enthaelt Eszett!")

    live_overrides = live_domain_override or {}
    for live_folder in LIVE_CUSTOM_DOMAIN_FOLDERS:
        folder_path = REPO_ROOT / live_folder
        if not folder_path.is_dir():
            errors.append(f"[GO-LIVE-SEO-404-GATE] Live-Custom-Domain-Ordner '{live_folder}' fehlt!")
            continue

        def _read_live_file(fname: str) -> str | None:
            if (live_folder, fname) in live_overrides:
                val = live_overrides[(live_folder, fname)]
                return val if val else None
            fp = folder_path / fname
            return fp.read_text(encoding="utf-8", errors="ignore") if fp.is_file() else None

        rob = _read_live_file("robots.txt")
        if rob is None or "Content-Signal:" not in rob:
            errors.append(f"[GO-LIVE-SEO-404-GATE] '{live_folder}/robots.txt' fehlt oder enthaelt kein 'Content-Signal:'!")

        llms = _read_live_file("llms.txt")
        if llms is None or len(llms.strip()) < 100:
            errors.append(f"[GO-LIVE-SEO-404-GATE] '{live_folder}/llms.txt' fehlt oder ist zu kurz!")

        sm = _read_live_file("sitemap.xml")
        if sm is None or len(sm.strip()) < 80:
            errors.append(f"[GO-LIVE-SEO-404-GATE] '{live_folder}/sitemap.xml' fehlt oder ist zu kurz!")

        err404 = _read_live_file("404.html")
        if err404 is None or "noindex" not in err404.lower():
            errors.append(f"[GO-LIVE-SEO-404-GATE] '{live_folder}/404.html' fehlt oder enthaelt kein 'noindex'!")
        elif "\u00df" in err404 or "\u1e9e" in err404:
            errors.append(f"[GO-LIVE-SEO-404-GATE] '{live_folder}/404.html' enthaelt Eszett!")

    # 7. Edge-Redirects-Sync-Gate (1:1 Abgleich <folder>/_redirects <-> functions/lib/tenant_redirects.js)
    expected_redirects = collect_repo_redirects(REPO_ROOT)
    if redirects_js_override is not None:
        js_text = redirects_js_override
        js_exists = bool(js_text.strip())
    else:
        js_exists = TENANT_REDIRECTS_PATH.is_file()
        js_text = TENANT_REDIRECTS_PATH.read_text(encoding="utf-8", errors="ignore") if js_exists else ""

    if not js_exists:
        errors.append("[REDIRECTS-SYNC-GATE] 'functions/lib/tenant_redirects.js' fehlt!")
    else:
        js_m = re.search(r"export\s+const\s+TENANT_REDIRECTS\s*=\s*(\{[\s\S]*\})\s*;?", js_text)
        if not js_m:
            errors.append("[REDIRECTS-SYNC-GATE] Konnte 'TENANT_REDIRECTS' in functions/lib/tenant_redirects.js nicht parsen!")
        else:
            try:
                actual_redirects = json.loads(js_m.group(1))
                if actual_redirects != expected_redirects:
                    errors.append(
                        "[REDIRECTS-SYNC-GATE] Drift zwischen '<folder>/_redirects' und 'functions/lib/tenant_redirects.js'! "
                        "Bitte 'python3 scripts/webpilot_seo_geo_autopilot.py --sync-redirects' ausfuehren."
                    )
            except Exception as exc:
                errors.append(f"[REDIRECTS-SYNC-GATE] Ungueltiges JSON in tenant_redirects.js: {exc}")


    # 8. Ads-Review Guard-First, Origin-Isolation & Anti-Asset-Bypass Gate
    onreq_m = re.search(r"export\s+async\s+function\s+onRequest\s*\([^)]*\)\s*\{([\s\S]*?)\n\}", mw_text)
    if not onreq_m:
        errors.append("[ADS-REVIEW-GUARD-GATE] Konnte onRequest() in functions/_middleware.js nicht finden!")
    else:
        onreq_body = onreq_m.group(1)
        guard_pos = onreq_body.find("enforceAdsReviewGuard")
        first_ret = onreq_body.find("return ")
        if guard_pos == -1:
            errors.append("[ADS-REVIEW-GUARD-GATE] enforceAdsReviewGuard() wird in onRequest() nicht aufgerufen!")
        elif first_ret != -1 and first_ret < guard_pos:
            errors.append("[ADS-REVIEW-GUARD-GATE] Ein return-Statement steht in onRequest() VOR enforceAdsReviewGuard()!")
        if "withAdsSecurityHeaders" not in onreq_body:
            errors.append("[ADS-REVIEW-GUARD-GATE] withAdsSecurityHeaders() fehlt auf der Guard-Antwort in onRequest()!")

    guard_fn_m = re.search(r"async\s+function\s+enforceAdsReviewGuard\s*\([^)]*\)\s*\{([\s\S]*?)\n\}\s*\n\s*export\s+async\s+function\s+onRequest", mw_text)
    if not guard_fn_m:
        errors.append("[ADS-REVIEW-GUARD-GATE] Konnte enforceAdsReviewGuard() Definition nicht parsen!")
    else:
        guard_fn_body = guard_fn_m.group(1)
        if "isAllowedAdsOriginHost" not in guard_fn_body or "404" not in guard_fn_body:
            errors.append("[ADS-REVIEW-GUARD-GATE] Origin-Isolation (isAllowedAdsOriginHost -> 404) fehlt in enforceAdsReviewGuard()!")
        if "STATIC_ASSET_EXT_RE" in guard_fn_body:
            errors.append("[ADS-REVIEW-GUARD-GATE] Verbotener STATIC_ASSET_EXT_RE Asset-Bypass in enforceAdsReviewGuard() gefunden!")

    # 9. Unsere-Stellen Routing-, API-Order- & Positiv-Allowlist-Gate
    core_m = re.search(r"async\s+function\s+handleRequestCore\s*\([^)]*\)\s*\{([\s\S]*)", mw_text)
    if not core_m:
        errors.append("[UNSERE-STELLEN-GATE] Konnte handleRequestCore() in functions/_middleware.js nicht finden!")
    else:
        core_body = core_m.group(1)
        pos_host = core_body.find("www.unsere-stellen.ch")
        pos_contact = core_body.find("'/api/contact'")
        if pos_host == -1:
            errors.append("[UNSERE-STELLEN-GATE] Host-Block fuer 'www.unsere-stellen.ch' fehlt in handleRequestCore()!")
        elif pos_contact == -1 or pos_host > pos_contact:
            errors.append("[UNSERE-STELLEN-GATE] Host-Block fuer 'www.unsere-stellen.ch' muss VOR '/api/contact' in handleRequestCore() stehen!")

    routes_m = re.search(r"const\s+UNSERE_STELLEN_ROUTES\s*=\s*\{([^}]*)\}", mw_text)
    if not routes_m:
        errors.append("[UNSERE-STELLEN-GATE] UNSERE_STELLEN_ROUTES fehlt in functions/_middleware.js!")
        routes_map = {}
    else:
        routes_map = dict(re.findall(r"['\"]([^'\"]+)['\"]\s*:\s*['\"]([^'\"]+)['\"]", routes_m.group(1)))
        if routes_map.get("/hochuli/zimmermann") != "hochuli-zimmermann":
            errors.append("[UNSERE-STELLEN-GATE] UNSERE_STELLEN_ROUTES muss '/hochuli/zimmermann' -> 'hochuli-zimmermann' enthalten!")

    allow_m = re.search(r"const\s+UNSERE_STELLEN_ALLOWED_IMAGES_RE\s*=\s*([^;\n]+);", mw_text)
    if not allow_m:
        errors.append("[UNSERE-STELLEN-GATE] UNSERE_STELLEN_ALLOWED_IMAGES_RE fehlt in functions/_middleware.js!")
    else:
        allow_expr = allow_m.group(1).lower()
        for forbidden_ext in ("svg", "json", "html", "md"):
            if forbidden_ext in allow_expr:
                errors.append(f"[UNSERE-STELLEN-GATE] Verbotene Dateiendung '.{forbidden_ext}' in UNSERE_STELLEN_ALLOWED_IMAGES_RE gefunden!")

    if meta_capi_config_override is not None:
        mc_text = meta_capi_config_override
    else:
        mc_text = META_CAPI_CONFIG_PATH.read_text(encoding="utf-8", errors="ignore") if META_CAPI_CONFIG_PATH.is_file() else ""
    if "'www.unsere-stellen.ch'" not in mc_text and '"www.unsere-stellen.ch"' not in mc_text:
        errors.append("[UNSERE-STELLEN-GATE] 'www.unsere-stellen.ch' fehlt in ALLOWED_HOSTS (meta-capi-config.js)!")
    for r_prefix in routes_map.keys():
        slash_prefix = r_prefix.rstrip("/") + "/"
        if slash_prefix not in mc_text:
            errors.append(f"[UNSERE-STELLEN-GATE] '{slash_prefix}' fehlt in TENANT_REGISTRY pathPrefixes (meta-capi-config.js)!")

    hochuli_html = REPO_ROOT / "hochuli-zimmermann" / "index.html"
    hochuli_efz = REPO_ROOT / "hochuli-zimmermann" / "hochuli_Zimmermann_EFZ.html"
    forbidden_scheme_prefix = "https://" + "mxs-"
    deprecated_us_email = "welcome@" + "unsere-stellen.ch"

    plat_map_m = re.search(r"const\s+UNSERE_STELLEN_PLATFORM_HTML_MAP\s*=\s*\{([^}]*)\}", mw_text)
    if not plat_map_m:
        errors.append("[UNSERE-STELLEN-GATE] UNSERE_STELLEN_PLATFORM_HTML_MAP fehlt in functions/_middleware.js!")
        plat_html_keys: list[str] = []
    else:
        plat_html_keys = [k for k, _ in re.findall(r"['\"]([^'\"]+)['\"]\s*:\s*['\"]([^'\"]+)['\"]", plat_map_m.group(1))]
        for req_route in ("/", "/impressum/", "/datenschutz/", "/beratungstermin_unternehmenskunden/"):
            if req_route not in plat_html_keys:
                errors.append(f"[UNSERE-STELLEN-GATE] Pflicht-Route '{req_route}' fehlt in UNSERE_STELLEN_PLATFORM_HTML_MAP!")

    brand_set_m = re.search(r"const\s+UNSERE_STELLEN_PLATFORM_BRAND_ASSETS\s*=\s*new\s+Set\(\[([^\]]*)\]\)", mw_text)
    if not brand_set_m:
        errors.append("[UNSERE-STELLEN-GATE] UNSERE_STELLEN_PLATFORM_BRAND_ASSETS fehlt in functions/_middleware.js!")

    blocked_roots_m = re.search(r"const\s+BLOCKED_INTERNAL_ROOTS\s*=\s*new\s+Set\(\[([^\]]*)\]\)", mw_text)
    if not blocked_roots_m or ("'unsere-stellen'" not in blocked_roots_m.group(1) and '"unsere-stellen"' not in blocked_roots_m.group(1)):
        errors.append("[UNSERE-STELLEN-GATE] 'unsere-stellen' fehlt in BLOCKED_INTERNAL_ROOTS (functions/_middleware.js)!")

    us_fn_m = re.search(
        r"async\s+function\s+handleUnsereStellenRequest\s*\([^)]*\)\s*\{([\s\S]*?)\n\}\s*\n\s*async\s+function\s+handleRequestCore",
        mw_text,
    )
    if not us_fn_m:
        errors.append("[UNSERE-STELLEN-GATE] Konnte handleUnsereStellenRequest() in functions/_middleware.js nicht parsen!")
    else:
        us_fn_body = us_fn_m.group(1)
        if "UNSERE_STELLEN_PLATFORM_HTML_MAP" not in us_fn_body or "UNSERE_STELLEN_PLATFORM_BRAND_ASSETS" not in us_fn_body:
            errors.append("[UNSERE-STELLEN-GATE] handleUnsereStellenRequest() nutzt UNSERE_STELLEN_PLATFORM_HTML_MAP / BRAND_ASSETS nicht!")
        if forbidden_scheme_prefix in us_fn_body:
            errors.append("[UNSERE-STELLEN-GATE] Verbotener Fremd-Domain-Redirect in handleUnsereStellenRequest() gefunden!")
        pos_capi = us_fn_body.find("'/api/meta-capi'")
        pos_405 = us_fn_body.find("status: 405")
        if pos_capi == -1 or pos_405 == -1 or pos_capi > pos_405:
            errors.append("[UNSERE-STELLEN-GATE] '/api/meta-capi' muss in handleUnsereStellenRequest() zwingend VOR dem status: 405 Methoden-Guard stehen!")

    capi_prefixes = re.findall(r"pathPrefixes\s*:\s*\[([^\]]*)\]", mc_text)
    all_tenant_prefixes: list[str] = []
    for grp in capi_prefixes:
        all_tenant_prefixes.extend(re.findall(r"['\"]([^'\"]+)['\"]", grp))
    for p_key in plat_html_keys:
        for tp in all_tenant_prefixes:
            if tp and p_key.startswith(tp):
                errors.append(
                    f"[UNSERE-STELLEN-GATE] Plattform-Route '{p_key}' ueberlappt mit TENANT_REGISTRY pathPrefix '{tp}' "
                    f"(wuerde mxs_capi_gate Cookie auf Plattformseite setzen)!"
                )

    if hochuli_html.is_file():
        hh_bytes = hochuli_html.read_bytes()
        hh_txt = hh_bytes.decode("utf-8", errors="ignore")
        if "www.unsere-stellen.ch" not in hh_txt:
            errors.append("[UNSERE-STELLEN-GATE] 'www.unsere-stellen.ch' fehlt in ALLOWED_META_HOSTS (hochuli-zimmermann/index.html)!")
        if "; Secure" not in hh_txt:
            errors.append("[UNSERE-STELLEN-GATE] '; Secure' Cookie-Flag fehlt in hochuli-zimmermann/index.html!")
        for req_snippet in (
            "https://www.unsere-stellen.ch/impressum/",
            "https://www.unsere-stellen.ch/datenschutz/",
            "Meta Platforms, Inc.",
        ):
            if req_snippet not in hh_txt:
                errors.append(f"[UNSERE-STELLEN-GATE] '{req_snippet}' fehlt in hochuli-zimmermann/index.html!")
        if forbidden_scheme_prefix in hh_txt:
            errors.append("[UNSERE-STELLEN-GATE] Verbotener Fremd-Domain-Link in hochuli-zimmermann/index.html gefunden!")
        if deprecated_us_email in hh_txt:
            errors.append("[UNSERE-STELLEN-GATE] Veraltete E-Mail-Adresse in hochuli-zimmermann/index.html gefunden!")
        if not hochuli_efz.is_file():
            errors.append("[UNSERE-STELLEN-GATE] Spiegeldatei hochuli-zimmermann/hochuli_Zimmermann_EFZ.html fehlt!")
        else:
            efz_bytes = hochuli_efz.read_bytes()
            if hashlib.sha256(hh_bytes).hexdigest() != hashlib.sha256(efz_bytes).hexdigest():
                errors.append("[UNSERE-STELLEN-GATE] SHA-256 Drift zwischen hochuli-zimmermann/index.html und hochuli_Zimmermann_EFZ.html!")

    # 14. Live-Domains-Map Sync & Schema Gate (LIVE-DOMAINS-SYNC-GATE)
    if live_domains_js_override is not None:
        ld_text = live_domains_js_override
        ld_exists = bool(ld_text.strip())
    else:
        ld_exists = LIVE_DOMAINS_MAP_PATH.is_file()
        ld_text = LIVE_DOMAINS_MAP_PATH.read_text(encoding="utf-8", errors="ignore") if ld_exists else ""

    if not ld_exists:
        errors.append("[LIVE-DOMAINS-SYNC-GATE] 'functions/lib/live_domains_map.js' fehlt!")
    else:
        ld_m = re.search(r"export\s+const\s+LIVE_DOMAINS\s*=\s*(\[[\s\S]*\])\s*;?\s*$", ld_text)
        if not ld_m:
            errors.append("[LIVE-DOMAINS-SYNC-GATE] Konnte 'LIVE_DOMAINS' in functions/lib/live_domains_map.js nicht parsen!")
        else:
            try:
                ld_entries = json.loads(ld_m.group(1))
                if not isinstance(ld_entries, list) or len(ld_entries) == 0:
                    errors.append("[LIVE-DOMAINS-SYNC-GATE] 'LIVE_DOMAINS' muss ein nicht-leeres JSON-Array sein!")
                else:
                    seen_hosts = set()
                    for idx, item in enumerate(ld_entries):
                        if not isinstance(item, dict):
                            errors.append(f"[LIVE-DOMAINS-SYNC-GATE] Eintrag #{idx} ist kein JSON-Objekt!")
                            continue
                        dom = str(item.get("domain") or "").strip().lower()
                        kind = item.get("kind")
                        edge_hosted = item.get("edge_hosted")
                        folder = item.get("folder")
                        allowed_apis = item.get("allowed_api_paths")
                        redirs = item.get("redirects")
                        guards = item.get("guard_404_paths")
                        if not dom or kind not in ("client", "product", "own_site"):
                            errors.append(f"[LIVE-DOMAINS-SYNC-GATE] Eintrag #{idx} hat ungueltige domain/kind ({dom}, {kind})!")
                        if dom in seen_hosts:
                            errors.append(f"[LIVE-DOMAINS-SYNC-GATE] Doppelter Hostname '{dom}' in LIVE_DOMAINS!")
                        seen_hosts.add(dom)
                        if not isinstance(allowed_apis, list) or not isinstance(redirs, list) or not isinstance(guards, list):
                            errors.append(f"[LIVE-DOMAINS-SYNC-GATE] Eintrag '{dom}' braucht Listen fuer allowed_api_paths/redirects/guard_404_paths!")
                        else:
                            for rhost in redirs:
                                rclean = str(rhost or "").strip().lower()
                                if rclean in seen_hosts:
                                    errors.append(f"[LIVE-DOMAINS-SYNC-GATE] Doppelter Redirect-Host '{rclean}' in LIVE_DOMAINS!")
                                seen_hosts.add(rclean)
                        if edge_hosted is True:
                            if not folder or not (REPO_ROOT / str(folder)).is_dir():
                                errors.append(f"[LIVE-DOMAINS-SYNC-GATE] edge_hosted=true Zielordner '{folder}' fuer '{dom}' fehlt!")
            except Exception as exc:
                errors.append(f"[LIVE-DOMAINS-SYNC-GATE] Ungueltiges JSON in functions/lib/live_domains_map.js: {exc}")

    if "live_domains_map.js" not in mw_text or "CLIENT_LIVE_DOMAIN_MAP" not in mw_text:
        errors.append("[LIVE-DOMAINS-SYNC-GATE] functions/_middleware.js importiert oder nutzt LIVE_DOMAINS / CLIENT_LIVE_DOMAIN_MAP nicht!")

    # 15. Lokale QA-Sandboxen duerfen niemals in Git getrackt sein (SANDBOX-GIT-TRACKED-BLOCKER)
    if sandbox_tracked_override is not None:
        tracked_sandbox_files = [s for s in sandbox_tracked_override if str(s).strip()]
    else:
        import subprocess
        git_ls = subprocess.run(
            ["git", "-C", str(REPO_ROOT), "ls-files", "sandbox-fastsite-qa", "sandbox-fastsite-qa-other"],
            capture_output=True,
            text=True,
            timeout=10,
        )
        if git_ls.returncode != 0:
            errors.append(f"[SANDBOX-GIT-TRACKED-BLOCKER] git ls-files fehlgeschlagen: {git_ls.stderr.strip()}")
            tracked_sandbox_files = []
        else:
            tracked_sandbox_files = [ln.strip() for ln in git_ls.stdout.splitlines() if ln.strip()]
    if tracked_sandbox_files:
        errors.append(
            f"[SANDBOX-GIT-TRACKED-BLOCKER] Lokale QA-Sandbox-Dateien duerfen nie in Git getrackt sein: {tracked_sandbox_files[:5]}"
        )

    # Studio-Subdomain-Gate (studio.fastsite.ch)
    if "reqHost === 'studio.fastsite.ch'" not in mw_text:
        errors.append("[STUDIO-GATE] Exakter studio.fastsite.ch Perimeter fehlt in functions/_middleware.js!")
    if "finalizeStudioResponse" not in mw_text or "X-Robots-Tag', 'noindex, nofollow'" not in mw_text:
        errors.append("[STUDIO-GATE] Zentrales finalizeStudio / X-Robots-Tag fehlt in functions/_middleware.js!")
    if "Disallow: /" not in mw_text:
        errors.append("[STUDIO-GATE] robots.txt Disallow: / fuer studio.fastsite.ch fehlt in functions/_middleware.js!")
    catchall_path = REPO_ROOT / "functions" / "api" / "[[catchall]].js"
    if catchall_path.is_file():
        ca_txt = catchall_path.read_text(encoding="utf-8")
        if "vorschau|studio" not in ca_txt:
            errors.append("[STUDIO-GATE] studio.fastsite.ch fehlt in CORS-Regex von functions/api/[[catchall]].js!")

    if not quiet:
        if errors:
            print("=" * 72, file=sys.stderr)
            print("🚨 MXS-EMBED PRE-PUSH ROUTING & WIDGET GATE BLOCKIERT!", file=sys.stderr)
            print("=" * 72, file=sys.stderr)
            for err in errors:
                print(f"  ❌ {err}", file=sys.stderr)
            print("=" * 72, file=sys.stderr)
        else:
            print(
                f"✅ [verify_embed_routing_gate] PASS: Alle Direkt-Mandantenordner ({sorted(registered_folders)}), "
                f"Live-Domain SEO/404-Dateien ({list(LIVE_CUSTOM_DOMAIN_FOLDERS)}) & {len(expected_redirects)} "
                f"Edge-Redirect-Tabellen 100 % verifiziert (0 XFO-Blocker, 0 Drift)."
            )

    # FastSite KI-Berater Routing-, Perimeter- & Embed-Gate (Stufe 1A)
    if "/api/site-assistant" not in mw_text:
        errors.append("[AI-ADVISOR-GATE] /api/site-assistant fehlt in functions/_middleware.js!")
    if "lowerPath === '/berater'" not in mw_text or "lowerPath.startsWith('/berater/')" not in mw_text:
        errors.append("[AI-ADVISOR-GATE] fastsite.ch Perimeter-Sperre fuer /berater/* fehlt in functions/_middleware.js!")
    pam_path = REPO_ROOT / "functions" / "lib" / "preview_access_map.js"
    if pam_path.is_file():
        pam_txt = pam_path.read_text(encoding="utf-8", errors="ignore")
        if "site-knowledge.json" not in pam_txt:
            errors.append("[AI-ADVISOR-GATE] 'site-knowledge.json' fehlt in BLOCKED_PREVIEW_META_FILES!")
    embed_loader = REPO_ROOT / "webpilot" / "lib" / "wp-ai-advisor-embed.js"
    if embed_loader.is_file():
        el_txt = embed_loader.read_text(encoding="utf-8", errors="ignore")
        if "setAttribute('allow', 'microphone')" not in el_txt and 'setAttribute("allow", "microphone")' not in el_txt:
            errors.append("[AI-ADVISOR-GATE] iframe allow='microphone' fehlt in wp-ai-advisor-embed.js!")

    return errors


def run_selftest() -> bool:
    """Prueft deterministisch, dass das Gate bei Fehl-Routing, XFO-DENY, fehlenden Hooks, SEO/404 & Redirect-Drift anschlaegt."""
    mw_text = MIDDLEWARE_PATH.read_text(encoding="utf-8", errors="ignore")
    # Test 1: Entferne 'zurbuchen' aus DIRECT_ONLY_FOLDERS
    broken_mw = mw_text.replace("'zurbuchen',", "").replace("'zurbuchen'", "")
    errs_1 = run_routing_audit(middleware_override=broken_mw, quiet=True)
    cond_1 = any("zurbuchen" in e and "ROUTING-GATE" in e for e in errs_1)

    # Test 2: Injiziere X-Frame-Options: DENY
    errs_2 = run_routing_audit(
        injected_xfo_html=("zurbuchen/test_widget.html", '<meta http-equiv="X-Frame-Options" content="DENY">'),
        quiet=True,
    )
    cond_2 = any("test_widget.html" in e and "XFO-DENY-BLOCKER" in e for e in errs_2)

    # Test 3: Injiziere Karriere-Widget ohne acp-embed-resize
    errs_3 = run_routing_audit(
        injected_career_html=("hochuli-zimmermann/test_no_resize.html", '<html><body><a href="https://wa.me/41790000000">WA</a></body></html>'),
        quiet=True,
    )
    cond_3 = any("test_no_resize.html" in e and "MISSING-RESIZE-HOOK" in e for e in errs_3)

    # Test 4: Injiziere Karriere-Widget ohne WhatsApp-Hook
    errs_4 = run_routing_audit(
        injected_career_html=("hochuli-zimmermann/test_no_wa.html", "<html><body><script>acp-embed-resize</script></body></html>"),
        quiet=True,
    )
    cond_4 = any("test_no_wa.html" in e and "MISSING-WHATSAPP-HOOK" in e for e in errs_4)

    # Test 5: Injiziere Karriere-Widget mit documentElement.scrollHeight Shrink-Lock
    errs_5 = run_routing_audit(
        injected_career_html=(
            "zurbuchen/test_shrink_lock.html",
            '<html><body><a href="https://wa.me/41790000000">WA</a><script>var h=document.documentElement.scrollHeight;parent.postMessage({type:"acp-embed-resize",height:h},"*");</script></body></html>',
        ),
        quiet=True,
    )
    cond_5 = any("test_shrink_lock.html" in e and "SHRINK-LOCK-BLOCKER" in e for e in errs_5)

    # Test 6: Go-Live SEO & 404 Gate (fehlendes Content-Signal in mxs-talent/robots.txt & fehlende Root-404)
    errs_6a = run_routing_audit(
        live_domain_override={("mxs-talent", "robots.txt"): "User-agent: *\nAllow: /\n"},
        quiet=True,
    )
    errs_6b = run_routing_audit(root_404_override="", quiet=True)
    cond_6 = (
        any("mxs-talent/robots.txt" in e and "GO-LIVE-SEO-404-GATE" in e for e in errs_6a)
        and any("Root-Datei '404.html'" in e and "GO-LIVE-SEO-404-GATE" in e for e in errs_6b)
    )

    # Test 7: Edge-Redirects-Sync Gate (Drift in functions/lib/tenant_redirects.js)
    errs_7 = run_routing_audit(
        redirects_js_override='export const TENANT_REDIRECTS = {};\n',
        quiet=True,
    )
    cond_7 = any("REDIRECTS-SYNC-GATE" in e for e in errs_7)

    # Test 8: Guard-First in onRequest() (fruehes return vor enforceAdsReviewGuard)
    early_ret_mw = mw_text.replace(
        "export async function onRequest(context) {",
        "export async function onRequest(context) {\n  return handleRequestCore(context);",
        1,
    )
    errs_8 = run_routing_audit(middleware_override=early_ret_mw, quiet=True)
    cond_8 = any("ADS-REVIEW-GUARD-GATE" in e for e in errs_8)

    # Test 9: Anti-Asset-Bypass in enforceAdsReviewGuard()
    asset_bypass_mw = mw_text.replace(
        "if (!isSharedStudioAssetPath(norm.lowerPath)) {",
        "if (!STATIC_ASSET_EXT_RE.test(norm.lowerPath) && !isSharedStudioAssetPath(norm.lowerPath)) {",
        1,
    )
    errs_9 = run_routing_audit(middleware_override=asset_bypass_mw, quiet=True)
    cond_9 = any("ADS-REVIEW-GUARD-GATE" in e for e in errs_9)

    # Test 10: Host-Block www.unsere-stellen.ch erst NACH /api/contact
    reordered_mw = mw_text.replace(
        "  // -1. Produktiv-Perimeter unsere-stellen.ch / www.unsere-stellen.ch (VOR /api/contact & /api/meta-capi*)\n  if (hostname === 'unsere-stellen.ch' || hostname === 'www.unsere-stellen.ch') {\n    return handleUnsereStellenRequest(context, url, hostname);\n  }",
        "",
        1,
    ).replace(
        "  // 0b. Meta CAPI & Gate-Refresh Edge-Endpunkte direkt durchlassen",
        "  if (hostname === 'unsere-stellen.ch' || hostname === 'www.unsere-stellen.ch') {\n    return handleUnsereStellenRequest(context, url, hostname);\n  }\n  // 0b. Meta CAPI & Gate-Refresh Edge-Endpunkte direkt durchlassen",
        1,
    )
    errs_10 = run_routing_audit(middleware_override=reordered_mw, quiet=True)
    cond_10 = any("UNSERE-STELLEN-GATE" in e for e in errs_10)

    # Test 11: Verbotene .svg-Erweiterung in UNSERE_STELLEN_ALLOWED_IMAGES_RE
    svg_mw = mw_text.replace("(?:jpg|jpeg|png|webp)", "(?:jpg|jpeg|png|webp|svg)", 1)
    errs_11 = run_routing_audit(middleware_override=svg_mw, quiet=True)
    cond_11 = any("UNSERE-STELLEN-GATE" in e and "svg" in e for e in errs_11)

    # Test 12: Fehlender /hochuli/zimmermann/ Prefix in meta-capi-config.js
    mc_raw = META_CAPI_CONFIG_PATH.read_text(encoding="utf-8", errors="ignore")
    broken_mc = mc_raw.replace(", '/hochuli/zimmermann/'", "").replace("'/hochuli/zimmermann/'", "")
    errs_12 = run_routing_audit(meta_capi_config_override=broken_mc, quiet=True)
    cond_12 = any("UNSERE-STELLEN-GATE" in e and "/hochuli/zimmermann/" in e for e in errs_12)

    # Test 13: Unsere-Stellen Plattform-Gate (API-Reihenfolge vor 405, BLOCKED_INTERNAL_ROOTS & CAPI-Prefix-Isolation)
    broken_order_mw = mw_text.replace(
        "if (lowerPath === '/api' || lowerPath.startsWith('/api/')) {\n    if (lowerPath === '/api/meta-capi' || lowerPath === '/api/meta-capi-gate') {\n      return context.next();\n    }\n    return plain404NoStore(isHead);\n  }",
        "",
        1,
    ) + "\n// '/api/meta-capi' verschoben"
    broken_block_mw = mw_text.replace(", 'unsere-stellen'", "").replace("'unsere-stellen',", "")
    overlap_mc = mc_raw.replace("['/hochuli-zimmermann/', '/hochuli/zimmermann/']", "['/hochuli-zimmermann/', '/hochuli/zimmermann/', '/impressum/']", 1)
    errs_13a = run_routing_audit(middleware_override=broken_order_mw, quiet=True)
    errs_13b = run_routing_audit(middleware_override=broken_block_mw, quiet=True)
    errs_13c = run_routing_audit(meta_capi_config_override=overlap_mc, quiet=True)
    cond_13 = (
        any("UNSERE-STELLEN-GATE" in e and "VOR dem status: 405" in e for e in errs_13a)
        and any("UNSERE-STELLEN-GATE" in e and "BLOCKED_INTERNAL_ROOTS" in e for e in errs_13b)
        and any("UNSERE-STELLEN-GATE" in e and "/impressum/" in e for e in errs_13c)
    )

    # Test 14: Live-Domains-Sync-Gate (leeres Array, Trailing Comma & entfernter Import)
    errs_14a = run_routing_audit(live_domains_js_override='export const LIVE_DOMAINS = [];\n', quiet=True)
    errs_14b = run_routing_audit(live_domains_js_override='export const LIVE_DOMAINS = [{"domain": "x.ch",}];\n', quiet=True)
    errs_14c = run_routing_audit(middleware_override=mw_text.replace("CLIENT_LIVE_DOMAIN_MAP", "BROKEN_MAP"), quiet=True)
    cond_14 = (
        any("LIVE-DOMAINS-SYNC-GATE" in e for e in errs_14a)
        and any("LIVE-DOMAINS-SYNC-GATE" in e and "Ungueltiges JSON" in e for e in errs_14b)
        and any("LIVE-DOMAINS-SYNC-GATE" in e for e in errs_14c)
    )

    # Test 15: Getrackte QA-Sandbox-Datei loest SANDBOX-GIT-TRACKED-BLOCKER aus
    errs_15 = run_routing_audit(sandbox_tracked_override=["sandbox-fastsite-qa/index.html"], quiet=True)
    cond_15 = any("SANDBOX-GIT-TRACKED-BLOCKER" in e for e in errs_15)

    if (
        cond_1
        and cond_2
        and cond_3
        and cond_4
        and cond_5
        and cond_6
        and cond_7
        and cond_8
        and cond_9
        and cond_10
        and cond_11
        and cond_12
        and cond_13
        and cond_14
        and cond_15
    ):
        print(
            "🧪 [verify_embed_routing_gate --self-test] PASS: Alle 15 Negativ-Proben "
            "(inkl. Host-Block vor /api/contact, CAPI vor 405-Guard, BLOCKED_INTERNAL_ROOTS & CAPI-Prefix-Isolation) "
            "wurden hart blockiert."
        )
        return True
    print(
        f"🚨 [verify_embed_routing_gate --self-test] FAIL: cond_1={cond_1}, cond_2={cond_2}, cond_3={cond_3}, "
        f"cond_4={cond_4}, cond_5={cond_5}, cond_6={cond_6}, cond_7={cond_7}, cond_8={cond_8}, cond_9={cond_9}, "
        f"cond_10={cond_10}, cond_11={cond_11}, cond_12={cond_12}, cond_13={cond_13}, cond_14={cond_14}",
        file=sys.stderr,
    )
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Pre-Push Routing & Widget Integrity Gate fuer mxs-embed")
    parser.add_argument("--self-test", action="store_true", help="Fuehrt zusätzlich den synthetischen Negativ-Test aus")
    args = parser.parse_args()

    if args.self_test:
        if not run_selftest():
            return 1

    errors = run_routing_audit(quiet=False)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
