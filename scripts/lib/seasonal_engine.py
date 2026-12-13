#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FastSite Seasonal & Aktions-Highlighter Engine (Pure Stdlib)
============================================================
Seiteneffektfreie Shared-Bibliothek fuer publish_service.py, backfill_seasonal_runtime.py
und Backend-Unit-Tests (kein Flask, kein Netzwerk, keine DB-Imports).
"""

from __future__ import annotations

import contextlib
import errno
import fcntl
import html as html_lib
import os
import re
import tempfile
import time
from datetime import datetime
from pathlib import Path
from typing import Optional

WP_SEASONAL_CORE_STYLE_ID = "wp-seasonal-core-style"
WP_SEASONAL_STYLE_ID = "wp-seasonal-style"
WP_SEASONAL_RUNTIME_ID = "wp-seasonal-runtime"

STOERER_ID_RE = re.compile(r"^[a-zA-Z0-9_-]{1,80}$")
STOERER_DATE_RE = re.compile(r"^(?:\d{4}-\d{2}-\d{2})?$")

WP_SEASONAL_CORE_RULES = """    section[data-wp-hidden="true"]:not(.wp-cockpit-peek),
    section[data-wp-date-hidden="true"]:not(.wp-cockpit-peek),
    section.wp-seasonal-hidden-section:not(.wp-cockpit-peek),
    .wp-seasonal-hidden-link,
    [data-wp-stoerer][data-wp-stoerer-active="false"],
    [data-wp-stoerer].wp-seasonal-hidden-stoerer {
      display: none !important;
    }
    .wp-stoerer-host {
      position: relative !important;
    }
    section.wp-cockpit-peek {
      display: block !important;
      outline: 2px dashed #D97706 !important;
      outline-offset: -4px;
      position: relative;
    }
    .wp-cockpit-peek-banner {
      background: #FEF3C7;
      color: #92400E;
      border-bottom: 1px solid #F59E0B;
      padding: 8px 14px;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      font-family: system-ui, -apple-system, sans-serif;
    }"""

WP_SEASONAL_CORE_CSS = f"""<style id="{WP_SEASONAL_CORE_STYLE_ID}">
{WP_SEASONAL_CORE_RULES}
  </style>"""

WP_SEASONAL_STOERER_CSS = """    .wp-stoerer {
      font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
      text-decoration: none !important;
      color: #FFFFFF !important;
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      cursor: pointer;
      box-sizing: border-box;
    }
    .wp-stoerer:hover {
      transform: translateY(-2px);
    }
    .wp-stoerer[data-wp-stoerer-theme="brand"] {
      background-color: #78350F;
      background-image: linear-gradient(135deg, #92400E 0%, #451A03 100%);
      border-color: #F59E0B;
      color: #FFFFFF !important;
    }
    .wp-stoerer[data-wp-stoerer-theme="nature"] {
      background-color: #14532D;
      background-image: linear-gradient(135deg, #166534 0%, #052E16 100%);
      border-color: #4ADE80;
      color: #FFFFFF !important;
    }
    .wp-stoerer[data-wp-stoerer-theme="gold"] {
      background-color: #713F12;
      background-image: linear-gradient(135deg, #854D0E 0%, #422006 100%);
      border-color: #FACC15;
      color: #FFFFFF !important;
    }
    .wp-stoerer[data-wp-stoerer-theme="obsidian"] {
      background-color: #1E293B;
      background-image: linear-gradient(135deg, #1E293B 0%, #0F172A 100%);
      border-color: #F59E0B;
      color: #FFFFFF !important;
    }
    @media (min-width: 1024px) {
      .wp-stoerer[data-wp-stoerer="seal"] {
        position: absolute;
        top: 14px;
        right: 14px;
        width: 144px;
        height: 144px;
        border-radius: 999px;
        border: 2px solid #F59E0B;
        box-shadow: 0 14px 30px rgba(20, 14, 8, 0.38), inset 0 0 0 3px rgba(255, 255, 255, 0.22);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 12px;
        z-index: 25;
      }
      .wp-stoerer[data-wp-stoerer="seal"]:hover {
        transform: scale(1.03);
      }
      .wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-seal-ring {
        position: absolute;
        inset: 5px;
        width: calc(100% - 10px);
        height: calc(100% - 10px);
        pointer-events: none;
        opacity: 0.55;
      }
      .wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-mobile-icon {
        display: none;
      }
      .wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-seal-content {
        transform: rotate(-8deg);
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
        z-index: 2;
        max-width: 128px;
      }
    }
    @media (max-width: 1023px) {
      .wp-stoerer[data-wp-stoerer="seal"] {
        position: relative;
        width: 100%;
        border-radius: 8px;
        border: 1.5px solid #F59E0B;
        padding: 10px 12px;
        margin: 8px 0 8px 0;
        display: flex;
        flex-direction: row;
        align-items: center;
        justify-content: flex-start;
        gap: 10px;
        box-shadow: 0 6px 18px rgba(20, 14, 8, 0.16);
      }
      .wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-seal-ring {
        display: none;
      }
      .wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-mobile-icon {
        width: 38px;
        height: 38px;
        min-width: 38px;
        border-radius: 999px;
        background-color: rgba(255, 255, 255, 0.14);
        border: 1.5px dashed rgba(254, 243, 199, 0.75);
        display: inline-flex;
        align-items: center;
        justify-content: center;
        transform: rotate(-8deg);
        color: #FDE68A;
      }
      .wp-stoerer[data-wp-stoerer="seal"] .wp-stoerer-seal-content {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        justify-content: center;
        text-align: left;
        gap: 1px;
      }
    }
    .wp-stoerer[data-wp-stoerer="ribbon"] {
      position: relative;
      width: 100%;
      border-radius: 8px;
      border: 1.5px solid #F59E0B;
      padding: 10px 14px;
      margin: 8px 0 10px 0;
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      box-shadow: 0 8px 20px rgba(20, 14, 8, 0.2);
      z-index: 15;
    }
    .wp-stoerer[data-wp-stoerer="ribbon"] .wp-stoerer-seal-ring {
      display: none;
    }
    .wp-stoerer[data-wp-stoerer="ribbon"] .wp-stoerer-mobile-icon {
      width: 34px;
      height: 34px;
      min-width: 34px;
      border-radius: 4px;
      background-color: rgba(255, 255, 255, 0.14);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transform: rotate(-6deg);
      color: #FDE68A;
    }
    .wp-stoerer[data-wp-stoerer="ribbon"] .wp-stoerer-seal-content {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 1px;
      flex: 1;
    }
    .wp-stoerer[data-wp-stoerer="bar"] {
      position: relative;
      width: 100%;
      border-radius: 8px;
      border: 1px solid #F59E0B;
      padding: 8px 14px;
      margin: 8px auto 8px auto;
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      z-index: 15;
    }
    .wp-stoerer[data-wp-stoerer="bar"] .wp-stoerer-seal-ring,
    .wp-stoerer[data-wp-stoerer="bar"] .wp-stoerer-mobile-icon {
      display: none;
    }
    .wp-stoerer[data-wp-stoerer="bar"] .wp-stoerer-seal-content {
      display: flex;
      flex-direction: row;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 8px;
      width: 100%;
      justify-content: space-between;
    }
    .wp-stoerer-line1 {
      font-size: 0.56rem;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #FDE68A !important;
      line-height: 1.15;
      white-space: nowrap;
    }
    .wp-stoerer-line2 {
      font-size: 0.90rem;
      font-weight: 800;
      color: #FFFFFF !important;
      line-height: 1.14;
    }
    .wp-stoerer-line3 {
      font-size: 0.66rem;
      font-weight: 700;
      color: #FEF3C7 !important;
      line-height: 1.15;
    }
    @media (max-width: 1023px) {
      .wp-stoerer-line1 { font-size: 0.65rem; }
      .wp-stoerer-line2 { font-size: 0.94rem; }
      .wp-stoerer-line3 { font-size: 0.76rem; }
    }"""

WP_SEASONAL_STYLE_HTML = f"""<style id="{WP_SEASONAL_STYLE_ID}">
{WP_SEASONAL_CORE_RULES}
{WP_SEASONAL_STOERER_CSS}
  </style>"""

WP_SEASONAL_RUNTIME_HTML = f"""<script id="{WP_SEASONAL_RUNTIME_ID}">
(function() {{
  function wpLocalTodayIso() {{
    var now = new Date();
    var y = now.getFullYear();
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }}
  function wpSyncSeasonalVisibility() {{
    var todayIso = wpLocalTodayIso();
    var sections = document.querySelectorAll('section[id], section[data-section]');
    var seenSecs = [];
    var hiddenIds = {{}};
    for (var i = 0; i < sections.length; i++) {{
      var sec = sections[i];
      if (seenSecs.indexOf(sec) !== -1) continue;
      seenSecs.push(sec);
      sec.classList.remove('wp-stoerer-host');
      var secId = sec.getAttribute('id') || sec.getAttribute('data-section') || '';
      var isPeek = sec.classList.contains('wp-cockpit-peek');
      var hiddenAttr = sec.getAttribute('data-wp-hidden');
      var visFrom = sec.getAttribute('data-wp-visible-from') || '';
      var visUntil = sec.getAttribute('data-wp-visible-until') || '';
      var isHidden = false;
      var isDateHidden = false;
      if (isPeek) {{
        sec.removeAttribute('data-wp-date-hidden');
        isHidden = false;
      }} else if (hiddenAttr === 'true') {{
        sec.removeAttribute('data-wp-date-hidden');
        isHidden = true;
      }} else {{
        if ((visFrom && todayIso < visFrom) || (visUntil && todayIso > visUntil)) {{
          isDateHidden = true;
          isHidden = true;
          sec.setAttribute('data-wp-date-hidden', 'true');
        }} else {{
          sec.removeAttribute('data-wp-date-hidden');
        }}
      }}
      if (isHidden) {{
        if (secId) hiddenIds['#' + secId] = true;
        sec.classList.add('wp-seasonal-hidden-section');
      }} else {{
        sec.classList.remove('wp-seasonal-hidden-section');
      }}
      var rawHidden = hiddenAttr === 'true' || isDateHidden;
      var existingBanner = sec.querySelector('.wp-cockpit-peek-banner');
      if (isPeek && rawHidden) {{
        if (!existingBanner) {{
          var b = document.createElement('div');
          b.className = 'wp-cockpit-peek-banner';
          b.textContent = 'COCKPIT-VORSCHAU: Dieser Abschnitt ist aktuell oeffentlich ausgeblendet (nur fuer dich sichtbar).';
          sec.insertBefore(b, sec.firstChild);
        }}
      }} else if (existingBanner) {{
        existingBanner.remove();
      }}
    }}
    var navLinks = document.querySelectorAll('header nav a[href*="#"], .mobile-drawer a[href*="#"], nav a[href*="#"]');
    for (var j = 0; j < navLinks.length; j++) {{
      var a = navLinks[j];
      var href = a.getAttribute('href') || '';
      var hashIdx = href.indexOf('#');
      if (hashIdx === -1) continue;
      var hash = href.slice(hashIdx);
      var li = a.closest('li');
      if (hiddenIds[hash]) {{
        a.classList.add('wp-seasonal-hidden-link');
        if (li) li.classList.add('wp-seasonal-hidden-link');
      }} else {{
        a.classList.remove('wp-seasonal-hidden-link');
        if (li) li.classList.remove('wp-seasonal-hidden-link');
      }}
    }}
    var stoerers = document.querySelectorAll('[data-wp-stoerer]');
    for (var k = 0; k < stoerers.length; k++) {{
      var st = stoerers[k];
      var target = st.getAttribute('data-wp-stoerer-target') || st.getAttribute('href') || '';
      var stActive = st.getAttribute('data-wp-stoerer-active');
      var stStyle = (st.getAttribute('data-wp-stoerer') || 'seal').toLowerCase();
      var stVisFrom = st.getAttribute('data-wp-visible-from') || '';
      var stVisUntil = st.getAttribute('data-wp-visible-until') || '';
      var stDateHidden = Boolean((stVisFrom && todayIso < stVisFrom) || (stVisUntil && todayIso > stVisUntil));
      var targetHashIdx = target.indexOf('#');
      var targetHash = targetHashIdx !== -1 ? target.slice(targetHashIdx) : target;
      if (stActive === 'false' || stDateHidden || (targetHash && hiddenIds[targetHash])) {{
        st.classList.add('wp-seasonal-hidden-stoerer');
      }} else {{
        st.classList.remove('wp-seasonal-hidden-stoerer');
        if (stStyle !== 'bar') {{
          var hostSec = st.closest('section');
          if (hostSec) hostSec.classList.add('wp-stoerer-host');
        }}
      }}
    }}
  }}
  window.wpSyncSeasonalVisibility = wpSyncSeasonalVisibility;
  if (document.readyState === 'loading') {{
    document.addEventListener('DOMContentLoaded', wpSyncSeasonalVisibility);
  }} else {{
    wpSyncSeasonalVisibility();
  }}
}})();
</script>"""


class HostSectionMissingError(Exception):
    """Wird geworfen, wenn eine explizit angeforderte Host-Sektion im HTML fehlt."""


class LockTimeoutError(Exception):
    """Wird geworfen, wenn ein mandantenbezogener Datei-Lock ablaeuft."""


_STYLE_BLOCK_RE = re.compile(
    rf'<style\b[^>]*\bid\s*=\s*["\']{re.escape(WP_SEASONAL_STYLE_ID)}["\'][^>]*>.*?</style>',
    flags=re.DOTALL | re.IGNORECASE,
)
_CORE_STYLE_BLOCK_RE = re.compile(
    rf'<style\b[^>]*\bid\s*=\s*["\']{re.escape(WP_SEASONAL_CORE_STYLE_ID)}["\'][^>]*>.*?</style>',
    flags=re.DOTALL | re.IGNORECASE,
)
_RUNTIME_BLOCK_RE = re.compile(
    rf'<script\b[^>]*\bid\s*=\s*["\']{re.escape(WP_SEASONAL_RUNTIME_ID)}["\'][^>]*>.*?</script>',
    flags=re.DOTALL | re.IGNORECASE,
)
_CUSTOM_STOERER_CSS_RE = re.compile(r'\.wp-stoerer\[data-wp-stoerer=', re.IGNORECASE)
_STOERER_ANCHOR_RE = re.compile(
    r'[ \t]*<a\b[^>]*\bdata-wp-stoerer\b[^>]*>.*?</a>[ \t]*\r?\n?',
    flags=re.DOTALL | re.IGNORECASE,
)
_SECTION_TAG_RE = re.compile(r'<section\b[^>]*>', flags=re.IGNORECASE)
_CLASS_ATTR_RE = re.compile(r'(\bclass\s*=\s*)(["\'])(.*?)\2', flags=re.IGNORECASE | re.DOTALL)
_ID_ATTR_RE = re.compile(r'\bid\s*=\s*(["\'])(.*?)\1', flags=re.IGNORECASE)
_DATA_SECTION_ATTR_RE = re.compile(r'\bdata-section\s*=\s*(["\'])(.*?)\1', flags=re.IGNORECASE)
_HERO_MEDIA_CARD_RE = re.compile(r'<div\b[^>]*\bclass\s*=\s*["\'][^"\']*\bhero-media-card\b[^"\']*["\'][^>]*>', flags=re.IGNORECASE)
_CLOSING_SECTION_RE = re.compile(r'</section\s*>', flags=re.IGNORECASE)


@contextlib.contextmanager
def client_file_lock(slug: str, timeout_sec: float = 5.0):
    """Exklusiver File-Lock pro Mandant mittels fcntl.flock."""
    clean_slug = re.sub(r"[^a-zA-Z0-9_.-]+", "_", str(slug or "default")).strip("_") or "default"
    lock_path = Path(f"/tmp/fastsite-seasonal-{clean_slug}.lock")
    fd = os.open(str(lock_path), os.O_CREAT | os.O_RDWR, 0o600)
    deadline = time.monotonic() + max(0.1, float(timeout_sec))
    acquired = False
    try:
        while True:
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                acquired = True
                break
            except OSError as exc:
                if exc.errno not in (errno.EACCES, errno.EAGAIN):
                    raise
                if time.monotonic() >= deadline:
                    raise LockTimeoutError(f"Datei-Sperre fuer '{clean_slug}' nach {timeout_sec}s belegt.")
                time.sleep(0.05)
        yield
    finally:
        if acquired:
            try:
                fcntl.flock(fd, fcntl.LOCK_UN)
            except OSError:
                pass
        try:
            os.close(fd)
        except OSError:
            pass


def atomic_write_text(path: Path, content: str, encoding: str = "utf-8") -> None:
    """Atomares Schreiben via Temp-Datei im Zielordner + fsync + os.replace."""
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=f".{path.name}.", suffix=".tmp", dir=str(path.parent))
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", encoding=encoding) as fh:
            fh.write(content)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(str(tmp_path), str(path))
    except Exception:
        try:
            if tmp_path.exists():
                tmp_path.unlink()
        except OSError:
            pass
        raise


def _has_custom_stoerer_css_outside_seasonal(html_text: str) -> bool:
    stripped = _STYLE_BLOCK_RE.sub("", html_text)
    stripped = _CORE_STYLE_BLOCK_RE.sub("", stripped)
    return bool(_CUSTOM_STOERER_CSS_RE.search(stripped))


def _insert_before_tag(html_text: str, tag_name: str, snippet: str, fallback_start: bool = False) -> str:
    m = re.search(rf"</{re.escape(tag_name)}\s*>", html_text, flags=re.IGNORECASE)
    if m:
        return html_text[:m.start()] + "  " + snippet + "\n" + html_text[m.start():]
    if fallback_start:
        return snippet + "\n" + html_text
    return html_text + "\n" + snippet


_SEO_AUTOPILOT_BLOCK_RE = re.compile(
    r"<!-- WP-SEO-(?:GEO-)?AUTOPILOT-START -->[\s\S]*?<!-- WP-SEO-(?:GEO-)?AUTOPILOT-END -->",
    flags=re.IGNORECASE,
)


def _strip_seasonal_styles_inside_seo_autopilot(html_text: str) -> str:
    """Entfernt versehentlich innerhalb der SEO-Autopilot-Marker platzierte Seasonal-Styles zur Neuplatzierung vor </head>."""
    def _clean_block(m: re.Match) -> str:
        blk = _STYLE_BLOCK_RE.sub("", m.group(0))
        blk = _CORE_STYLE_BLOCK_RE.sub("", blk)
        return blk
    return _SEO_AUTOPILOT_BLOCK_RE.sub(_clean_block, html_text)


def ensure_seasonal_runtime_assets(html_text: str) -> str:
    """Injiziert/aktualisiert Seasonal CSS & Runtime JS idempotent ohne Custom-Stile zu zerstoeren."""
    working = _strip_seasonal_styles_inside_seo_autopilot(html_text)
    has_custom_stoerer = _has_custom_stoerer_css_outside_seasonal(working)

    if has_custom_stoerer:
        m_core = _CORE_STYLE_BLOCK_RE.search(working)
        if m_core:
            if ".wp-stoerer-host" not in m_core.group(0) or "data-wp-date-hidden" not in m_core.group(0):
                working = working[:m_core.start()] + WP_SEASONAL_CORE_CSS + working[m_core.end():]
        else:
            m_style = _STYLE_BLOCK_RE.search(working)
            if m_style and ".wp-stoerer[" not in m_style.group(0):
                working = working[:m_style.start()] + WP_SEASONAL_CORE_CSS + working[m_style.end():]
            elif not m_style:
                working = _insert_before_tag(working, "head", WP_SEASONAL_CORE_CSS, fallback_start=True)
    else:
        m_style = _STYLE_BLOCK_RE.search(working)
        if m_style:
            block = m_style.group(0)
            if ".wp-stoerer[" not in block or ".wp-stoerer-host" not in block or "data-wp-date-hidden" not in block:
                working = working[:m_style.start()] + WP_SEASONAL_STYLE_HTML + working[m_style.end():]
        else:
            working = _insert_before_tag(working, "head", WP_SEASONAL_STYLE_HTML, fallback_start=True)
        # Entferne evtl. doppeltes Core-Style-Tag wenn das volle wp-seasonal-style aktiv ist
        working = _CORE_STYLE_BLOCK_RE.sub("", working)

    m_rt = _RUNTIME_BLOCK_RE.search(working)
    if m_rt:
        rt_block = m_rt.group(0)
        if "section[data-section]" not in rt_block or "data-wp-date-hidden" not in rt_block or "wp-stoerer-host" not in rt_block or "stVisFrom" not in rt_block:
            working = working[:m_rt.start()] + WP_SEASONAL_RUNTIME_HTML + working[m_rt.end():]
    elif "wpSyncSeasonalVisibility" not in working:
        working = _insert_before_tag(working, "body", WP_SEASONAL_RUNTIME_HTML, fallback_start=False)

    return working


def set_or_update_html_attr(tag_html: str, attr_name: str, attr_val: str) -> str:
    pattern = re.compile(rf'(\b{re.escape(attr_name)}\s*=\s*)(["\'])(.*?)\2', re.IGNORECASE)
    if pattern.search(tag_html):
        if attr_val == "" and attr_name in ("data-wp-visible-from", "data-wp-visible-until"):
            return re.sub(rf'\s*\b{re.escape(attr_name)}\s*=\s*(["\']).*?\1', "", tag_html, count=1)
        m = pattern.search(tag_html)
        return tag_html[:m.start()] + f'{m.group(1)}"{attr_val}"' + tag_html[m.end():]
    if attr_val == "" and attr_name in ("data-wp-visible-from", "data-wp-visible-until"):
        return tag_html
    return tag_html[:-1] + f' {attr_name}="{attr_val}">'


def _add_class_to_opening_tag(tag_html: str, class_name: str) -> str:
    m = _CLASS_ATTR_RE.search(tag_html)
    if m:
        classes = m.group(3).split()
        if class_name in classes:
            return tag_html
        classes.append(class_name)
        new_cls = f'{m.group(1)}{m.group(2)}{" ".join(classes)}{m.group(2)}'
        return tag_html[:m.start()] + new_cls + tag_html[m.end():]
    return tag_html[:-1] + f' class="{class_name}">'


def _remove_class_from_opening_tag(tag_html: str, class_name: str) -> str:
    m = _CLASS_ATTR_RE.search(tag_html)
    if not m:
        return tag_html
    classes = [c for c in m.group(3).split() if c != class_name]
    if len(classes) == len(m.group(3).split()):
        return tag_html
    if classes:
        new_cls = f'{m.group(1)}{m.group(2)}{" ".join(classes)}{m.group(2)}'
        return tag_html[:m.start()] + new_cls + tag_html[m.end():]
    return re.sub(r'\s*\bclass\s*=\s*(["\']).*?\1', "", tag_html, count=1)


def _strip_stoerer_host_classes(html_text: str) -> str:
    return _SECTION_TAG_RE.sub(lambda m: _remove_class_from_opening_tag(m.group(0), "wp-stoerer-host"), html_text)


def patch_section_visibility_tags(html_text: str, sections: list[dict]) -> str:
    working = html_text
    for sec in sections:
        if not isinstance(sec, dict):
            continue
        sec_id = str(sec.get("id") or "").strip()
        if not sec_id:
            continue
        hidden_str = "true" if sec.get("hidden") else "false"
        vis_from = html_lib.escape(str(sec.get("visible_from") or "").strip(), quote=True)
        vis_until = html_lib.escape(str(sec.get("visible_until") or "").strip(), quote=True)

        sec_tag_re = re.compile(
            rf'<section\b[^>]*(?:\bid\s*=\s*["\']{re.escape(sec_id)}["\']|\bdata-section\s*=\s*["\']{re.escape(sec_id)}["\'])[^>]*>',
            flags=re.IGNORECASE,
        )

        def _patch(m):
            tag = m.group(0)
            tag = set_or_update_html_attr(tag, "data-wp-hidden", hidden_str)
            tag = set_or_update_html_attr(tag, "data-wp-visible-from", vis_from)
            tag = set_or_update_html_attr(tag, "data-wp-visible-until", vis_until)
            if not _ID_ATTR_RE.search(tag):
                tag = set_or_update_html_attr(tag, "id", html_lib.escape(sec_id, quote=True))
            return tag

        working = sec_tag_re.sub(_patch, working)
    return working


def build_stoerer_anchor_html(stoerer: dict) -> str:
    active_str = "true" if stoerer.get("active", True) else "false"
    style = str(stoerer.get("style") or "seal").strip().lower()
    if style not in ("seal", "ribbon", "bar"):
        style = "seal"
    theme = str(stoerer.get("theme") or "brand").strip().lower()
    if theme not in ("brand", "nature", "gold", "obsidian"):
        theme = "brand"
    raw_host = str(stoerer.get("host_section") or "").strip()
    host_section = "" if (style == "bar" or not STOERER_ID_RE.match(raw_host)) else raw_host

    def _clean_line(val: Optional[str], default: str) -> str:
        s = (default if val is None else str(val)).replace("\u00df", "ss").strip()
        return s if s != "" else default

    line1_raw = str(stoerer.get("line1") if stoerer.get("line1") is not None else "AKTUELL").replace("\u00df", "ss").strip() or "AKTUELL"
    line2_raw = str(stoerer.get("line2") if stoerer.get("line2") is not None else "Hinweis").replace("\u00df", "ss").strip() or "Hinweis"
    line3_raw = str(stoerer.get("line3") if stoerer.get("line3") is not None else "Mehr erfahren").replace("\u00df", "ss").strip() or "Mehr erfahren"
    target_raw = str(stoerer.get("target") or "").strip()
    if re.match(r"^(?:javascript|vbscript|data)\s*:", target_raw, re.I):
        target_raw = ""
    elif target_raw and not target_raw.startswith("#") and not target_raw.startswith("http") and not target_raw.endswith(".html") and ".html#" not in target_raw:
        target_raw = "#" + target_raw

    esc_active = html_lib.escape(active_str, quote=True)
    esc_style = html_lib.escape(style, quote=True)
    esc_theme = html_lib.escape(theme, quote=True)
    esc_host = html_lib.escape(host_section, quote=True)
    esc_line1 = html_lib.escape(line1_raw, quote=True)
    esc_line2 = html_lib.escape(line2_raw, quote=True)
    esc_line3 = html_lib.escape(line3_raw, quote=True)
    esc_target = html_lib.escape(target_raw or "#", quote=True)
    vis_from = str(stoerer.get("visible_from") or "").strip()
    vis_until = str(stoerer.get("visible_until") or "").strip()
    if not STOERER_DATE_RE.match(vis_from):
        vis_from = ""
    if not STOERER_DATE_RE.match(vis_until):
        vis_until = ""
    vis_from_attr = f' data-wp-visible-from="{html_lib.escape(vis_from, quote=True)}"' if vis_from else ""
    vis_until_attr = f' data-wp-visible-until="{html_lib.escape(vis_until, quote=True)}"' if vis_until else ""

    return (
        f'<a href="{esc_target}" class="wp-stoerer" id="wpHeroStoerer" '
        f'data-wp-stoerer="{esc_style}" data-wp-stoerer-active="{esc_active}" '
        f'data-wp-stoerer-theme="{esc_theme}" data-wp-stoerer-host="{esc_host}" '
        f'data-wp-stoerer-target="{html_lib.escape(target_raw, quote=True)}"'
        f'{vis_from_attr}{vis_until_attr} '
        f'aria-label="{esc_line1}: {esc_line2}">\n'
        f'          <svg class="wp-stoerer-seal-ring" viewBox="0 0 120 120" fill="none" aria-hidden="true">\n'
        f'            <circle cx="60" cy="60" r="56" stroke="#FDE68A" stroke-width="1.5" stroke-dasharray="4 3"/>\n'
        f'            <circle cx="60" cy="60" r="50" stroke="#FEF3C7" stroke-width="0.9" stroke-opacity="0.6"/>\n'
        f'          </svg>\n'
        f'          <span class="wp-stoerer-mobile-icon" aria-hidden="true">\n'
        f'            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>\n'
        f'          </span>\n'
        f'          <span class="wp-stoerer-seal-content">\n'
        f'            <span class="wp-stoerer-line1" data-wp-stoerer-line="1">{esc_line1}</span>\n'
        f'            <span class="wp-stoerer-line2" data-wp-stoerer-line="2">{esc_line2}</span>\n'
        f'            <span class="wp-stoerer-line3" data-wp-stoerer-line="3">{esc_line3}</span>\n'
        f'          </span>\n'
        f'        </a>'
    )


def inject_stoerer_into_html(
    html_text: str,
    stoerer_html: str,
    style: str = "seal",
    host_section: str = "",
    fallback_to_first: bool = False,
) -> tuple[str, str]:
    """Entfernt alte Highlighter-Elemente und injiziert den neuen sauber an die gewuenschte Stelle."""
    working = _STOERER_ANCHOR_RE.sub("", html_text)
    working = _strip_stoerer_host_classes(working)
    clean_style = str(style or "seal").strip().lower()

    if clean_style == "bar":
        for pat in (r"<main\b[^>]*>", r"</header\s*>", r"<body\b[^>]*>"):
            m = re.search(pat, working, flags=re.IGNORECASE)
            if m:
                new_html = working[:m.end()] + "\n  " + stoerer_html + "\n" + working[m.end():]
                return new_html, ""
        raise HostSectionMissingError("main/body")

    clean_host = str(host_section or "").strip()
    m_sec = None
    if clean_host:
        host_re = re.compile(
            rf'<section\b[^>]*(?:\bid\s*=\s*["\']{re.escape(clean_host)}["\']|\bdata-section\s*=\s*["\']{re.escape(clean_host)}["\'])[^>]*>',
            flags=re.IGNORECASE,
        )
        m_sec = host_re.search(working)
        if not m_sec and not fallback_to_first:
            raise HostSectionMissingError(clean_host)

    if not m_sec:
        m_sec = _SECTION_TAG_RE.search(working)
        if not m_sec:
            raise HostSectionMissingError(clean_host or "<first-section>")

    sec_tag = m_sec.group(0)
    m_id = _ID_ATTR_RE.search(sec_tag)
    m_ds = _DATA_SECTION_ATTR_RE.search(sec_tag)
    resolved_host = (
        (m_id.group(2).strip() if m_id else "")
        or (m_ds.group(2).strip() if m_ds else "")
        or clean_host
        or "hero"
    )

    # Aktualisiere data-wp-stoerer-host falls abweichend (z.B. bei fallback_to_first)
    updated_stoerer = re.sub(
        r'\bdata-wp-stoerer-host="[^"]*"',
        lambda _m: f'data-wp-stoerer-host="{html_lib.escape(resolved_host, quote=True)}"',
        stoerer_html,
        count=1,
    )

    patched_sec_tag = _add_class_to_opening_tag(sec_tag, "wp-stoerer-host")
    if not m_id and STOERER_ID_RE.match(resolved_host):
        patched_sec_tag = set_or_update_html_attr(patched_sec_tag, "id", html_lib.escape(resolved_host, quote=True))

    # Bestandsschutz: hero + seal behaelt .hero-media-card-Anker falls innerhalb der Hero-Sektion vorhanden
    if resolved_host.lower() == "hero" and clean_style == "seal":
        close_m = _CLOSING_SECTION_RE.search(working, m_sec.end())
        sec_end = close_m.start() if close_m else len(working)
        inner_slice = working[m_sec.end():sec_end]
        hmc = _HERO_MEDIA_CARD_RE.search(inner_slice)
        if hmc:
            abs_pos = m_sec.end() + hmc.end()
            new_html = (
                working[:m_sec.start()]
                + patched_sec_tag
                + working[m_sec.end():abs_pos]
                + "\n        "
                + updated_stoerer
                + working[abs_pos:]
            )
            return new_html, resolved_host

    new_html = (
        working[:m_sec.start()]
        + patched_sec_tag
        + "\n  "
        + updated_stoerer
        + working[m_sec.end():]
    )
    return new_html, resolved_host


def scan_latent_hidden_sections(html_text: str, today_iso: Optional[str] = None) -> list[dict]:
    """Findet Sektionen, die durch Aktivieren von Seasonal-CSS neu ausgeblendet werden."""
    if WP_SEASONAL_STYLE_ID in html_text or WP_SEASONAL_CORE_STYLE_ID in html_text:
        return []
    today = today_iso or datetime.now().strftime("%Y-%m-%d")
    findings = []
    for m in _SECTION_TAG_RE.finditer(html_text):
        tag = m.group(0)
        m_hidden = re.search(r'\bdata-wp-hidden\s*=\s*(["\'])(.*?)\1', tag, flags=re.IGNORECASE)
        m_from = re.search(r'\bdata-wp-visible-from\s*=\s*(["\'])(.*?)\1', tag, flags=re.IGNORECASE)
        m_until = re.search(r'\bdata-wp-visible-until\s*=\s*(["\'])(.*?)\1', tag, flags=re.IGNORECASE)
        hidden_val = m_hidden.group(2).strip().lower() if m_hidden else ""
        vis_from = m_from.group(2).strip() if m_from else ""
        vis_until = m_until.group(2).strip() if m_until else ""
        date_hidden = bool((vis_from and today < vis_from) or (vis_until and today > vis_until))
        if hidden_val == "true" or (hidden_val != "true" and date_hidden):
            m_id = _ID_ATTR_RE.search(tag)
            m_ds = _DATA_SECTION_ATTR_RE.search(tag)
            sec_id = (m_id.group(2) if m_id else "") or (m_ds.group(2) if m_ds else "") or "<ohne-id>"
            findings.append({
                "id": sec_id,
                "data_wp_hidden": hidden_val or None,
                "visible_from": vis_from,
                "visible_until": vis_until,
                "reason": "data-wp-hidden=true" if hidden_val == "true" else "date-range",
            })
    return findings
