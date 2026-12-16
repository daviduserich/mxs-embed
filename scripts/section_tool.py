#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FastSite Section Surgery Engine (section_tool.py)
=================================================
Chirurgisches Werkzeug zur isolierten Verwaltung, Bearbeitung und Erweiterung
von FastSite-Sektionen, ohne den Rest der HTML-Seite zu berühren.

Doktrin:
- Jede Sektion trägt das Attribut data-section="<id>"
- Kein schweres WordPress-CMS, sondern deterministische Build-Time-Chirurgie
- Ein-Klick Prompt-Generierung für LLMs
- Airbag-Schutz: Prüfung auf Tag-Balancierung vor jedem Schreibvorgang

Befehle:
  python3 section_tool.py --site hiltbrand --page index.html --list
  python3 section_tool.py --site hiltbrand --page index.html --export ratgeber [--prompt]
  python3 section_tool.py --site hiltbrand --page index.html --replace ratgeber --file neu.html [--git-push]
  python3 section_tool.py --site hiltbrand --page index.html --insert-after services --file faq.html [--git-push]
  python3 section_tool.py --site hiltbrand --page index.html --insert-before contact --file partner.html [--git-push]
  python3 section_tool.py --site hiltbrand --page index.html --remove ratgeber [--git-push]
"""

import os
import sys
import re
import argparse
import subprocess
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent


def find_tag_span(html: str, start_pos: int, tag_name: str) -> tuple[int, int]:
    """Findet den exakten Start- und End-Index eines HTML-Tags unter Berücksichtigung von Nesting."""
    gt_pos = html.find(">", start_pos)
    if gt_pos == -1:
        return -1, -1

    depth = 1
    curr = gt_pos + 1
    combined_regex = re.compile(rf"(<{tag_name}\b[^>]*>)|(</{tag_name}>)", re.IGNORECASE)

    for m in combined_regex.finditer(html, curr):
        if m.group(1):
            depth += 1
        elif m.group(2):
            depth -= 1
            if depth == 0:
                return start_pos, m.end()

    return -1, -1


def parse_sections(html: str) -> list[dict]:
    """Findet alle Top-Level-Sektionen (data-section oder id auf section, header, footer)."""
    sections = []
    seen_ids = set()
    captured_spans: list[tuple[int, int]] = []
    pattern = re.compile(r"<(section|div|header|footer)\b([^>]*)>", re.I)
    for m in pattern.finditer(html):
        start_idx = m.start()
        if any(s <= start_idx < e for s, e in captured_spans):
            continue
        tag = m.group(1).lower()
        attrs = m.group(2)
        if "acp-cockpit" in attrs or "acp-cockpit" in tag:
            continue
        sec_id = None
        ds_match = re.search(r"""data-section=["']([a-zA-Z0-9_-]+)""", attrs, re.I)
        if ds_match:
            sec_id = ds_match.group(1)
        elif tag in ("section", "header", "footer"):
            id_match = re.search(r"""id=["']([a-zA-Z0-9_-]+)""", attrs, re.I)
            if id_match:
                sec_id = id_match.group(1)
            elif "hero" in attrs.lower():
                sec_id = "hero"
            elif tag == "header":
                sec_id = "header"
            elif tag == "footer":
                sec_id = "footer"
        if not sec_id or sec_id in seen_ids:
            continue
        s_pos, e_pos = find_tag_span(html, start_idx, tag)
        if s_pos != -1 and e_pos != -1:
            captured_spans.append((s_pos, e_pos))
            seen_ids.add(sec_id)
            content = html[s_pos:e_pos]
            start_line = html.count("\n", 0, s_pos) + 1
            end_line = html.count("\n", 0, e_pos) + 1
            h_match = re.search(r"<h[1-4][^>]*>(.*?)</h[1-4]>", content, re.S | re.I)
            title = ""
            if h_match:
                title = re.sub(r"<[^>]+>", "", h_match.group(1)).strip()
            k_match = re.search(r"""class=["'][^"']*(?:section|hero)-kicker[^"']*["'][^>]*>(.*?)<""", content, re.I)
            kicker = k_match.group(1).strip() if k_match else ""
            sections.append({
                "id": sec_id,
                "tag": tag,
                "start": s_pos,
                "end": e_pos,
                "start_line": start_line,
                "end_line": end_line,
                "lines": end_line - start_line + 1,
                "title": title,
                "kicker": kicker,
                "raw": content,
            })
    return sections


def validate_airbag(html_chunk: str) -> tuple[bool, str]:
    """Prüft die syntaktische Unversehrtheit des HTML-Chunks (Airbag)."""
    tags_to_check = ["div", "section", "p", "span", "a", "h1", "h2", "h3", "h4", "ul", "ol", "li", "form"]
    for t in tags_to_check:
        opens = len(re.findall(rf'<{t}\b[^>]*>', html_chunk, re.IGNORECASE))
        closes = len(re.findall(rf'</{t}>', html_chunk, re.IGNORECASE))
        if opens != closes:
            return False, f"Airbag-Fehler: Ungleiche Anzahl von <{t}> ({opens}) und </{t}> ({closes})."

    return True, "OK"


FIXED_SECTION_IDS = {
    "top-strip",
    "pikett-bar",
    "trust-strip",
    "top-bar",
    "header",
    "site-header",
    "footer",
    "site-footer",
}

PRE_HEADER_FIXED_IDS = {"top-strip", "pikett-bar", "trust-strip"}
HEADER_SECTION_IDS = {"top-bar", "header", "site-header"}
FOOTER_SECTION_IDS = {"footer", "site-footer"}


def _count_raw_section_id_occurrences(html: str, anchor_id: str) -> int:
    """Zaehlt alle Top-Level-Sektions-/Landmark-Tags im HTML, die exakt anchor_id tragen (auch bei Duplikaten)."""
    count = 0
    captured_spans: list[tuple[int, int]] = []
    pattern = re.compile(r"<(section|div|header|footer)\b([^>]*)>", re.I)
    for m in pattern.finditer(html):
        start_idx = m.start()
        if any(s <= start_idx < e for s, e in captured_spans):
            continue
        tag = m.group(1).lower()
        attrs = m.group(2)
        if "acp-cockpit" in attrs or "acp-cockpit" in tag:
            continue
        sec_id = None
        ds_match = re.search(r"""data-section=["']([a-zA-Z0-9_-]+)["']""", attrs, re.I)
        if ds_match:
            sec_id = ds_match.group(1)
        elif tag in ("section", "header", "footer"):
            id_match = re.search(r"""id=["']([a-zA-Z0-9_-]+)["']""", attrs, re.I)
            if id_match:
                sec_id = id_match.group(1)
            elif "hero" in attrs.lower():
                sec_id = "hero"
            elif tag == "header":
                sec_id = "header"
            elif tag == "footer":
                sec_id = "footer"
        if sec_id:
            s_pos, e_pos = find_tag_span(html, start_idx, tag)
            if s_pos != -1 and e_pos != -1:
                captured_spans.append((s_pos, e_pos))
        if sec_id == anchor_id:
            count += 1
    return count


def validate_insert_after_anchor(html: str, anchor_id: str) -> tuple[bool, str, str]:
    """Prueft, ob nach anchor_id eine neue Inhalts-Sektion eingefuegt werden darf (niemals vor Header oder ab Footer)."""
    aid = str(anchor_id or "").strip()
    if not aid:
        return False, "Anker-Sektion fuer insert_after fehlt.", "INVALID_INSERT_ANCHOR"

    sections = sorted(parse_sections(html), key=lambda s: s["start"])
    matches = [i for i, s in enumerate(sections) if s["id"] == aid]
    if not matches:
        return False, f"Anker-Sektion '{aid}' nicht gefunden.", "ANCHOR_NOT_FOUND"
    if len(matches) > 1 or _count_raw_section_id_occurrences(html, aid) > 1:
        return False, f"Anker-Sektion '{aid}' ist im HTML mehrfach vorhanden.", "INVALID_INSERT_ANCHOR"
    anchor_idx = matches[0]

    anchor_sec = sections[anchor_idx]
    aid_low = aid.lower()
    tag_low = str(anchor_sec.get("tag") or "").lower()

    header_indices = [
        i for i, s in enumerate(sections)
        if str(s.get("tag") or "").lower() == "header" or str(s.get("id") or "").lower() in HEADER_SECTION_IDS
    ]
    header_idx = max(header_indices) if header_indices else None

    footer_indices = [
        i for i, s in enumerate(sections)
        if str(s.get("tag") or "").lower() == "footer" or str(s.get("id") or "").lower() in FOOTER_SECTION_IDS
    ]
    footer_idx = min(footer_indices) if footer_indices else None

    if aid_low in PRE_HEADER_FIXED_IDS:
        return False, f"Neue Sektionen duerfen nicht nach '{aid}' oberhalb der Hauptnavigation eingefuegt werden.", "INVALID_INSERT_ANCHOR"
    if aid_low in FOOTER_SECTION_IDS or tag_low == "footer":
        return False, f"Neue Sektionen duerfen nicht nach der Fusszeile '{aid}' eingefuegt werden.", "INVALID_INSERT_ANCHOR"
    if header_idx is not None and anchor_idx < header_idx:
        return False, f"Neue Sektionen duerfen nicht oberhalb der Hauptnavigation (nach '{aid}') eingefuegt werden.", "INVALID_INSERT_ANCHOR"
    if footer_idx is not None and anchor_idx >= footer_idx:
        return False, f"Neue Sektionen duerfen nicht innerhalb oder nach der Fusszeile (nach '{aid}') eingefuegt werden.", "INVALID_INSERT_ANCHOR"

    return True, "OK", "OK"


def get_movable_sections(html: str) -> list[dict]:
    """Liefert alle nicht-verschachtelten beweglichen Top-Level-Sektionen (section oder div[data-section])."""
    sections = sorted(parse_sections(html), key=lambda s: s["start"])
    movable = []
    outer_end = -1
    for s in sections:
        if s["start"] < outer_end:
            continue
        outer_end = s["end"]
        sec_id_low = str(s.get("id") or "").strip().lower()
        if not sec_id_low or sec_id_low in FIXED_SECTION_IDS:
            continue
        tag = str(s.get("tag") or "").lower()
        is_explicit_div_sec = (
            tag == "div"
            and bool(re.match(r"<div\b[^>]*\bdata-section\s*=", s.get("raw") or "", re.I))
        )
        if tag == "section" or is_explicit_div_sec:
            movable.append(s)
    return movable


_GROUP_BREAK_TAG_RE = re.compile(
    r"<(?:main|header|footer|script)\b|</(?:main|header|footer)\b|<section\b",
    re.IGNORECASE,
)
_GROUP_WRAPPER_TAG_RE = re.compile(
    r"<(/?)(div|article|aside|form|main|section|header|footer)\b([^>]*)>",
    re.IGNORECASE,
)


def _between_breaks_section_group(between: str) -> bool:
    """Prueft, ob zwischen zwei benachbarten beweglichen Sektionen eine feste Container-/Landmark-Grenze liegt."""
    cleaned = re.sub(r"<!--([\s\S]*?)-->", "", between or "")
    if _GROUP_BREAK_TAG_RE.search(cleaned):
        return True
    depth = 0
    for m in _GROUP_WRAPPER_TAG_RE.finditer(cleaned):
        is_close = bool(m.group(1))
        attrs = m.group(3) or ""
        if not is_close and attrs.rstrip().endswith("/"):
            continue
        depth += (-1 if is_close else 1)
        if depth < 0:
            return True
    return depth != 0


def get_movable_section_groups(html: str) -> list[list[dict]]:
    """Gruppiert alle beweglichen Sektionen nach Container- und Landmark-Grenzen (Single Source of Truth)."""
    movable = get_movable_sections(html)
    if not movable:
        return []
    groups = [[movable[0]]]
    for sec in movable[1:]:
        prev = groups[-1][-1]
        between = html[prev["end"]:sec["start"]]
        if _between_breaks_section_group(between):
            groups.append([sec])
        else:
            groups[-1].append(sec)
    return groups


def reorder_sections_order_in_html(html: str, new_order: list[str]) -> tuple[bool, str, str]:
    """Ordnet bewegliche Sektionen verlustfrei gemaess expliziter Ziel-Reihenfolge (pro Gruppe) neu an."""
    if not isinstance(new_order, list) or len(new_order) < 1 or len(new_order) > 50:
        return False, "Ungueltige Reihenfolge (Liste mit 1..50 Sektions-IDs erforderlich).", "INVALID_ORDER"

    clean_order = []
    seen = set()
    for raw_id in new_order:
        sid = str(raw_id or "").strip()
        if not sid or sid in seen:
            return False, "Doppelte oder leere Sektions-ID in neuer Reihenfolge.", "INVALID_ORDER"
        if sid.lower() in FIXED_SECTION_IDS:
            return False, f"Sektion [{sid}] ist fest verankert und kann nicht verschoben werden.", "FIXED_SECTION"
        seen.add(sid)
        clean_order.append(sid)

    movable = get_movable_sections(html)
    orig_ids = [s["id"] for s in movable]
    if len(clean_order) != len(orig_ids) or set(clean_order) != set(orig_ids):
        return False, "Neue Reihenfolge stimmt nicht exakt mit den beweglichen Sektionen ueberein.", "ORDER_MISMATCH"
    if clean_order == orig_ids:
        return False, "Reihenfolge ist unveraendert.", "NO_OP"

    groups = get_movable_section_groups(html)
    offset = 0
    for grp in groups:
        grp_len = len(grp)
        grp_orig_ids = {s["id"] for s in grp}
        slice_new_ids = set(clean_order[offset:offset + grp_len])
        if slice_new_ids != grp_orig_ids:
            return False, "Verschieben blockiert: Zwischen den Sektionen liegt eine Container-, <main>- oder <script>-Grenze.", "BOUNDARY_CONTAINER"
        offset += grp_len

    by_id = {s["id"]: s for s in movable}
    parts = []
    cursor = 0
    for orig_slot, target_id in zip(movable, clean_order):
        parts.append(html[cursor:orig_slot["start"]])
        parts.append(by_id[target_id]["raw"])
        cursor = orig_slot["end"]
    parts.append(html[cursor:])
    new_html = "".join(parts)

    if len(new_html) != len(html):
        return False, "Interner Laengen-Fehler beim Sektions-Zusammenbau.", "LENGTH_MISMATCH"
    return True, new_html, "OK"


def reorder_section_in_html(html: str, section_id: str, direction: str) -> tuple[bool, str, str]:
    """Tauscht zwei benachbarte bewegliche Sektionen deterministisch im HTML (ohne feste/Grenz-Container zu brechen)."""
    sec_id = str(section_id or "").strip()
    dir_clean = str(direction or "").strip().lower()
    if dir_clean not in ("up", "down"):
        return False, "Ungueltige Richtung (nur 'up' oder 'down' erlaubt).", "INVALID_DIRECTION"
    if not sec_id:
        return False, "section_id fehlt.", "MISSING_SECTION_ID"
    if sec_id.lower() in FIXED_SECTION_IDS:
        return False, f"Sektion [{sec_id}] ist fest verankert und kann nicht verschoben werden.", "FIXED_SECTION"

    movable = get_movable_sections(html)
    idx = next((i for i, s in enumerate(movable) if s["id"] == sec_id), -1)
    if idx == -1:
        return False, f"Bewegliche Sektion [{sec_id}] nicht gefunden.", "SECTION_NOT_FOUND"
    if dir_clean == "up" and idx == 0:
        return False, f"Sektion [{sec_id}] steht bereits an erster Stelle.", "BOUNDARY_TOP"
    if dir_clean == "down" and idx == len(movable) - 1:
        return False, f"Sektion [{sec_id}] steht bereits an letzter Stelle.", "BOUNDARY_BOTTOM"

    first = movable[idx - 1] if dir_clean == "up" else movable[idx]
    second = movable[idx] if dir_clean == "up" else movable[idx + 1]
    between = html[first["end"]:second["start"]]
    if _between_breaks_section_group(between):
        return False, "Verschieben blockiert: Zwischen den Sektionen liegt eine Container-, <main>- oder <script>-Grenze.", "BOUNDARY_CONTAINER"

    new_html = html[:first["start"]] + second["raw"] + between + first["raw"] + html[second["end"]:]
    return True, new_html, "OK"


_NON_LAYOUT_FRAGMENT_RE = re.compile(
    r"<!--[\s\S]*?-->|<script\b[\s\S]*?</script>|<style\b[\s\S]*?</style>",
    re.IGNORECASE,
)


def _strip_non_layout_fragments(html_text: str) -> str:
    """Entfernt HTML-Kommentare sowie <script>- und <style>-Bloecke fuer exakte Layout-Tag-Pruefung."""
    return _NON_LAYOUT_FRAGMENT_RE.sub("", html_text or "")


def _tag_balance_map(cleaned_html: str) -> dict[str, int]:
    """Berechnet (opens - closes) pro Struktur-Tag auf bereinigtem HTML."""
    balances: dict[str, int] = {}
    for t in ("div", "section", "main", "form", "header", "footer"):
        bal = 0
        for m in re.finditer(rf"<(/?){t}\b([^>]*)>", cleaned_html, re.IGNORECASE):
            is_close = bool(m.group(1))
            attrs = m.group(2) or ""
            if not is_close and attrs.rstrip().endswith("/"):
                continue
            bal += (-1 if is_close else 1)
        balances[t] = bal
    return balances


def remove_section_in_html(html: str, section_id: str) -> tuple[bool, str, str]:
    """Entfernt eine bewegliche Top-Level-Sektion verlust- & airbag-sicher (nie FIXED oder letzte Inhalts-Sektion)."""
    sec_id = str(section_id or "").strip()
    if not sec_id:
        return False, "section_id fehlt.", "MISSING_SECTION_ID"
    if sec_id.lower() in FIXED_SECTION_IDS:
        return False, f"Sektion [{sec_id}] ist fest verankert und kann nicht entfernt werden.", "FIXED_SECTION"

    movable = get_movable_sections(html)
    sec = next((s for s in movable if s["id"] == sec_id), None)
    if sec is None:
        return False, f"Bewegliche Sektion [{sec_id}] nicht gefunden.", "SECTION_NOT_FOUND"
    if len(movable) <= 1:
        return False, f"Sektion [{sec_id}] ist die letzte verbleibende Inhalts-Sektion und kann nicht entfernt werden.", "LAST_SECTION"

    ok_block, err_block = validate_airbag(_strip_non_layout_fragments(sec["raw"]))
    if not ok_block:
        return False, f"Sektion [{sec_id}] ist strukturell unbalanciert: {err_block}", "AIRBAG_ERROR"

    bal_before = _tag_balance_map(_strip_non_layout_fragments(html))
    cut_pos = sec["start"]
    new_html = html[:sec["start"]] + html[sec["end"]:]
    w_start = max(0, cut_pos - 16)
    w_end = min(len(new_html), cut_pos + 16)
    seam = re.sub(r"\n[ \t]*\n[ \t]*\n+", "\n\n", new_html[w_start:w_end])
    new_html = new_html[:w_start] + seam + new_html[w_end:]

    bal_after = _tag_balance_map(_strip_non_layout_fragments(new_html))
    if bal_before != bal_after:
        return False, "Tag-Balance nach Entfernen der Sektion veraendert.", "BALANCE_ERROR"
    if any(s["id"] == sec_id for s in get_movable_sections(new_html)):
        return False, f"Sektion [{sec_id}] blieb nach dem Entfernen weiterhin im HTML.", "BALANCE_ERROR"
    return True, new_html, "OK"


def git_commit_push(site_name: str, message: str):
    """Führt einen deterministischen Git Commit und Push aus."""
    print("Führe automatischen Git-Push nach Cloudflare Pages aus...")
    try:
        subprocess.run(["git", "add", site_name], cwd=str(BASE_DIR), check=True)
        subprocess.run(["git", "commit", "-m", message], cwd=str(BASE_DIR), check=True)
        subprocess.run(["git", "push", "origin", "main"], cwd=str(BASE_DIR), check=True)
        print("Git Push erfolgreich abgeschlossen!")
    except Exception as e:
        print(f"Git Push Warnung / Fehler: {e}")


def main():
    parser = argparse.ArgumentParser(
        description="FastSite Section Surgery Engine",
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument("--site", required=True, help="Site-Ordner (z.B. preview-hiltbrand, webpilot)")
    parser.add_argument("--page", default="index.html", help="HTML-Datei (Standard: index.html)")
    parser.add_argument("--list", action="store_true", help="Listet alle Sektionen der Seite auf")
    parser.add_argument("--export", help="Exportiert eine bestimmte Sektion (ID)")
    parser.add_argument("--prompt", action="store_true", help="Generiert zusammen mit --export einen KI-Prompt")
    parser.add_argument("--replace", help="Ersetzt eine Sektion (ID)")
    parser.add_argument("--insert-after", help="Fügt eine neue Sektion NACH dieser Sektion ein")
    parser.add_argument("--insert-before", help="Fügt eine neue Sektion VOR dieser Sektion ein")
    parser.add_argument("--remove", help="Entfernt eine Sektion (ID)")
    parser.add_argument("--file", help="Datei mit dem neuen Sektions-HTML")
    parser.add_argument("--content", help="Direkter HTML-String für replace/insert")
    parser.add_argument("--out", help="Zieldatei für den Export")
    parser.add_argument("--git-push", action="store_true", help="Automatisch committen & pushen")

    args = parser.parse_args()

    # Pfade auflösen
    site_dir = BASE_DIR / args.site
    if not site_dir.is_dir():
        site_dir = Path(args.site).resolve()
    if not site_dir.is_dir():
        print(f"Fehler: Site '{args.site}' nicht gefunden.")
        sys.exit(1)

    page_file = site_dir / args.page
    if not page_file.is_file():
        print(f"Fehler: Seite '{page_file}' nicht gefunden.")
        sys.exit(1)

    with open(page_file, "r", encoding="utf-8") as f:
        html = f.read()

    sections = parse_sections(html)

    # 1. LIST
    if args.list:
        print(f"\nSektionen in {args.site}/{args.page} ({len(sections)} gefunden):")
        print("-" * 75)
        for i, s in enumerate(sections, 1):
            title_disp = f" - \"{s['title']}\"" if s["title"] else ""
            kicker_disp = f" [{s['kicker']}]" if s["kicker"] else ""
            print(f"{i:2d}. [{s['id']:<18}] <{s['tag']}> {s['lines']:3d} Zeilen (Z.{s['start_line']}–{s['end_line']}){kicker_disp}{title_disp}")
        print("-" * 75)
        return

    # 2. EXPORT
    if args.export:
        sec = next((s for s in sections if s["id"] == args.export), None)
        if not sec:
            print(f"Fehler: Sektion '{args.export}' nicht gefunden.")
            sys.exit(1)

        raw = sec["raw"]
        if args.prompt:
            prompt_text = f"""Du bist Web-Designer für Schweizer KMUs und Handwerksbetriebe.
Hier ist der isolierte HTML-Code der Sektion '{args.export}' von {args.site}:

```html
{raw}
```

Aufgabe:
[Deine Anweisungen hier eingeben]

WICHTIGE REGELN:
1. Behalte alle CSS-Klassen und Attribute (insbesondere data-section="{args.export}") exakt bei.
2. Schliesse alle Tags sauber ab (keine offenen divs).
3. Antworte AUSSCHLIESSLICH mit dem vollständigen, fertigen HTML-Codeblock für <{sec['tag']} data-section="{args.export}">...</{sec['tag']}> ohne einleitendes Geplänkel.
"""
            raw = prompt_text

        if args.out:
            with open(args.out, "w", encoding="utf-8") as out_f:
                out_f.write(raw)
            print(f"Sektion '{args.export}' erfolgreich nach '{args.out}' exportiert.")
        else:
            print(f"\n--- Sektion: {args.export} ({sec['lines']} Zeilen) ---\n")
            print(raw)
        return

    # HTML-Chunk für Insertion/Replacement laden
    new_chunk = None
    if args.file:
        with open(args.file, "r", encoding="utf-8") as in_f:
            new_chunk = in_f.read().strip()
    elif args.content:
        new_chunk = args.content.strip()

    # 3. REPLACE
    if args.replace:
        if not new_chunk:
            print("Fehler: Für --replace wird --file oder --content benötigt.")
            sys.exit(1)

        sec = next((s for s in sections if s["id"] == args.replace), None)
        if not sec:
            print(f"Fehler: Sektion '{args.replace}' nicht gefunden.")
            sys.exit(1)

        # Airbag-Prüfung
        valid, err = validate_airbag(new_chunk)
        if not valid:
            print(f"AIRBAG ABBRUCH: {err}")
            sys.exit(1)

        # Ersetzen
        new_html = html[:sec["start"]] + new_chunk + html[sec["end"]:]
        with open(page_file, "w", encoding="utf-8") as f:
            f.write(new_html)

        print(f"Sektion '{args.replace}' erfolgreich ausgetauscht ({sec['lines']} Zeilen ersetzt).")

        if args.git_push:
            git_commit_push(site_dir.name, f"feat(section): update section '{args.replace}' in {args.page}")
        return

    # 4. INSERT AFTER
    if args.insert_after:
        if not new_chunk:
            print("Fehler: Für --insert-after wird --file oder --content benötigt.")
            sys.exit(1)

        insert_after_clean = str(args.insert_after or "").strip()
        ok_anchor, anchor_err, _ = validate_insert_after_anchor(html, insert_after_clean)
        if not ok_anchor:
            print(f"ANKER ABBRUCH: {anchor_err}")
            sys.exit(1)

        sec = next((s for s in sections if s["id"] == insert_after_clean), None)
        if not sec:
            print(f"Fehler: Bezugs-Sektion '{insert_after_clean}' nicht gefunden.")
            sys.exit(1)

        valid, err = validate_airbag(new_chunk)
        if not valid:
            print(f"AIRBAG ABBRUCH: {err}")
            sys.exit(1)

        insert_pos = sec["end"]
        new_html = html[:insert_pos] + "\n\n  " + new_chunk + html[insert_pos:]
        with open(page_file, "w", encoding="utf-8") as f:
            f.write(new_html)

        print(f"Neue Sektion erfolgreich NACH '{args.insert_after}' eingefügt.")
        if args.git_push:
            git_commit_push(site_dir.name, f"feat(section): insert section after '{args.insert_after}' in {args.page}")
        return

    # 5. INSERT BEFORE
    if args.insert_before:
        if not new_chunk:
            print("Fehler: Für --insert-before wird --file oder --content benötigt.")
            sys.exit(1)

        sec = next((s for s in sections if s["id"] == args.insert_before), None)
        if not sec:
            print(f"Fehler: Bezugs-Sektion '{args.insert_before}' nicht gefunden.")
            sys.exit(1)

        valid, err = validate_airbag(new_chunk)
        if not valid:
            print(f"AIRBAG ABBRUCH: {err}")
            sys.exit(1)

        insert_pos = sec["start"]
        new_html = html[:insert_pos] + new_chunk + "\n\n  " + html[insert_pos:]
        with open(page_file, "w", encoding="utf-8") as f:
            f.write(new_html)

        print(f"Neue Sektion erfolgreich VOR '{args.insert_before}' eingefügt.")
        if args.git_push:
            git_commit_push(site_dir.name, f"feat(section): insert section before '{args.insert_before}' in {args.page}")
        return

    # 6. REMOVE
    if args.remove:
        ok_rm, res_rm, code_rm = remove_section_in_html(html, args.remove)
        if not ok_rm:
            print(f"Fehler ({code_rm}): {res_rm}")
            sys.exit(1)

        with open(page_file, "w", encoding="utf-8") as f:
            f.write(res_rm)

        print(f"Sektion '{args.remove}' erfolgreich entfernt.")
        if args.git_push:
            git_commit_push(site_dir.name, f"feat(section): remove section '{args.remove}' from {args.page}")
        return

    parser.print_help()


if __name__ == "__main__":
    main()