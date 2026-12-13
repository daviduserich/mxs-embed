#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FastSite Backfill: Seasonal CSS & Runtime JS
=============================================
Ergaenzt fehlende oder veraltete Seasonal-/Highlighter-Laufzeitelemente auf allen
preview-*/*.html Inhaltsseiten idempotent (exkl. cockpit.html, onboarding.html, cockpit-app.html).
Fasst data-wp-hidden-Attribute oder bestehende Custom-.wp-stoerer-Stile NIEMALS an.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent  # mxs-embed
LIB_DIR = Path(__file__).resolve().parent / "lib"
if str(LIB_DIR) not in sys.path:
    sys.path.insert(0, str(LIB_DIR))

import seasonal_engine  # noqa: E402

SKIP_FILES = {"cockpit.html", "onboarding.html", "cockpit-app.html"}


def iter_preview_content_files(root_dir: Path) -> list[tuple[str, Path]]:
    targets: list[tuple[str, Path]] = []
    for sub in sorted(root_dir.iterdir()):
        if not sub.is_dir() or not sub.name.startswith("preview-"):
            continue
        for html_file in sorted(sub.glob("*.html")):
            if html_file.name.lower() in SKIP_FILES:
                continue
            targets.append((sub.name, html_file))
    return targets


def run_backfill(apply: bool = False, root_dir: Path = BASE_DIR) -> dict:
    files = iter_preview_content_files(root_dir)
    already_complete = 0
    needs_update = 0
    updated = 0
    errors: list[str] = []
    latent_impacts: list[dict] = []

    for slug, html_file in files:
        rel_path = f"{slug}/{html_file.name}"
        try:
            raw_html = html_file.read_text(encoding="utf-8")
            impacts = seasonal_engine.scan_latent_hidden_sections(raw_html)
            for imp in impacts:
                latent_impacts.append({"file": rel_path, **imp})

            patched_html = seasonal_engine.ensure_seasonal_runtime_assets(raw_html)
            if patched_html == raw_html:
                already_complete += 1
                continue

            needs_update += 1
            if apply:
                with seasonal_engine.client_file_lock(slug, timeout_sec=5.0):
                    # Re-read unter Lock fuer sichere Atomaritaet
                    fresh_raw = html_file.read_text(encoding="utf-8")
                    fresh_patched = seasonal_engine.ensure_seasonal_runtime_assets(fresh_raw)
                    if fresh_patched != fresh_raw:
                        seasonal_engine.atomic_write_text(html_file, fresh_patched, encoding="utf-8")
                        updated += 1
        except Exception as exc:
            errors.append(f"{rel_path}: {exc}")

    return {
        "total_scanned": len(files),
        "already_complete": already_complete,
        "needs_update": needs_update,
        "updated": updated,
        "latent_impacts": latent_impacts,
        "errors": errors,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Backfill Seasonal CSS & Runtime JS auf preview-*/*.html")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="Nur pruefen und Impact-Liste ausgeben (Standard)")
    mode.add_argument("--apply", action="store_true", help="Fehlende/veraltete Runtime-Bloecke atomar schreiben")
    args = parser.parse_args()

    res = run_backfill(apply=bool(args.apply))
    mode_lbl = "APPLY" if args.apply else "DRY-RUN"
    print(f"[{mode_lbl}] total={res['total_scanned']} already_complete={res['already_complete']} needs_update={res['needs_update']} updated={res['updated']} errors={len(res['errors'])}")

    print("=== LATENT-HIDDEN IMPACT LIST ===")
    if not res["latent_impacts"]:
        print("(none - 0 latent hidden or expired sections detected)")
    else:
        for item in res["latent_impacts"]:
            print(
                f"  - {item['file']} | section={item['id']} | reason={item['reason']} | "
                f"data-wp-hidden={item['data_wp_hidden']} | from={item['visible_from']} | until={item['visible_until']}"
            )

    if res["errors"]:
        print("=== ERRORS ===")
        for err in res["errors"]:
            print("  !", err)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
