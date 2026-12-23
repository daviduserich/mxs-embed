#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
webpilot_lead_engine.py – FastSite Smart-Anfrage & Dual-Delivery Engine
=======================================================================
Verarbeitet eingehende 3-Schritte Smart-Anfragen (preview-hochuli, preview-her11, etc.),
erzeugt das 1-seitige A4-Auftrags-PDF («Monika-&-Monteur-Blatt») via lead_pdf_generator.py
und loest die Dual-Delivery (HTML-E-Mail + PDF-Anhang & WhatsApp-Sofortmeldung) aus.
"""

import os
import re
import time
import json
import base64
import uuid
import secrets
import hmac
import hashlib
import threading
import smtplib
import urllib.parse
from pathlib import Path
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo
from email.message import EmailMessage
import requests

from lead_pdf_generator import generate_lead_pdf, generate_fssr_expose_pdf, _normalize_e164

EMBED_DIR = Path("/home/brainuser/workspaces/mxs-embed")
LEADS_DIR = EMBED_DIR / "leads"
LEAD_ROUTING_FILE = EMBED_DIR / "config" / "lead_routing.json"

def _load_supabase_creds() -> tuple[str, str]:
    url = os.environ.get("SUPABASE_URL", "https://odxbrrtpwlxxnchnoubn.supabase.co")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_KEY") or ""
    if not key:
        env_path = Path("/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/.env")
        try:
            if env_path.exists():
                vals = {}
                for line in env_path.read_text(encoding="utf-8").splitlines():
                    line = line.strip()
                    if line and not line.startswith("#") and "=" in line:
                        ek, ev = line.split("=", 1)
                        vals[ek.strip()] = ev.strip().strip("\"").strip("'")
                url = vals.get("SUPABASE_URL") or url
                key = vals.get("SUPABASE_SERVICE_ROLE_KEY") or vals.get("SUPABASE_KEY") or ""
        except Exception:
            pass
    return url, key

SUPABASE_URL, SUPABASE_KEY = _load_supabase_creds()

DEFAULT_STAGE_A_FROM = "anfrage@fastsite-mail.ch"
MAX_RESEND_PDF_BYTES = 4 * 1024 * 1024
_SYNTHETIC_DOMAINS = (
    "example.com",
    "example.ch",
    "example.org",
    "test.ch",
    "test.local",
    "invalid",
    "localhost",
)

_lead_rate_limits = {}
_smtp_cfg_cache = {"data": None, "ts": 0}
_last_401_invalidate_ts = 0.0


def get_smtp_config() -> dict:
    """Laedt SMTP- & Resend-E-Mail-Konfiguration inkl. Backup-SMTP aus Supabase system_config (300s Cache)."""
    now_ts = time.time()
    if _smtp_cfg_cache["data"] and (now_ts - _smtp_cfg_cache["ts"] < 300):
        return _smtp_cfg_cache["data"]
    try:
        keys = (
            "smtp_host,smtp_port,smtp_user,smtp_pass,smtp_from,"
            "smtp_backup_host,smtp_backup_port,smtp_backup_user,smtp_backup_pass,smtp_backup_from,"
            "notify_email,resend_api_key,webpilot_form_from"
        )
        url = f"{SUPABASE_URL}/rest/v1/system_config?key=in.({keys})&select=key,value"
        headers = {"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}"}
        res = requests.get(url, headers=headers, timeout=6)
        if res.status_code == 200:
            cfg = {row["key"]: str(row["value"]).strip() for row in res.json() if row.get("value") is not None}
            _smtp_cfg_cache["data"] = cfg
            _smtp_cfg_cache["ts"] = now_ts
            return cfg
    except Exception:
        pass
    return _smtp_cfg_cache["data"] or {}


def _sanitize_header_text(val: str, fallback: str = "FastSite") -> str:
    """Bereinigt Display-Namen strikt gegen RFC-5322-Header-Injection und Umlaut-Altlasten."""
    s = str(val or "").replace("\u00df", "ss")
    s = re.sub(r'[\r\n\x00<>",;:@\\]+', " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s or fallback


def _is_valid_email(addr: str) -> bool:
    """Prueft eine einzelne E-Mail-Adresse strikt ohne Whitespace, Steuerzeichen oder Mehrfach-Adressen."""
    if not isinstance(addr, str):
        return False
    s = addr.strip()
    if not s or len(s) > 254:
        return False
    if any(ord(ch) < 33 or ord(ch) == 127 for ch in s):
        return False
    if s.count("@") != 1:
        return False
    local, domain = s.split("@", 1)
    if not local or not domain or len(local) > 64:
        return False
    if "." not in domain or domain.startswith(".") or domain.endswith(".") or ".." in domain:
        return False
    if not re.match(r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+$", local):
        return False
    if not re.match(r"^[A-Za-z0-9.-]+$", domain):
        return False
    return True


def _resolve_sender_config(brand_cfg: dict, smtp_cfg: dict, suffix: str = "") -> tuple[str, str, str]:
    """Ermittelt Stufe-B-Absender (optional), Stufe-A-Absender und bereinigten Display-Namen."""
    raw_stage_a = str(
        (smtp_cfg or {}).get("webpilot_form_from")
        or os.environ.get("WEBPILOT_FORM_FROM")
        or DEFAULT_STAGE_A_FROM
    ).strip()
    stage_a_email = raw_stage_a if _is_valid_email(raw_stage_a) else DEFAULT_STAGE_A_FROM

    raw_stage_b = str((brand_cfg or {}).get("sender_email") or "").strip()
    stage_b_email = raw_stage_b if _is_valid_email(raw_stage_b) else ""

    base_display = _sanitize_header_text(
        (brand_cfg or {}).get("sender_display_name")
        or (brand_cfg or {}).get("company_name")
        or "FastSite",
        fallback="FastSite",
    )
    clean_suffix = _sanitize_header_text(suffix, fallback="") if suffix else ""
    display_name = f"{base_display} {clean_suffix}".strip() if clean_suffix else base_display
    return stage_b_email, stage_a_email, display_name


def _resolve_customer_confirmation_policy(
    brand_cfg: dict,
    selected_route: dict,
    live_routing_enabled: bool,
    preview_safe_mode: bool,
) -> tuple[bool, str]:
    """Tri-State-Steuerung fuer Kunden-Eingangsbestaetigungen (fail-closed wenn nicht live)."""
    if not live_routing_enabled:
        return False, ("skipped_preview_mode" if preview_safe_mode else "skipped_not_live")

    raw_flag = None
    if (
        isinstance(selected_route, dict)
        and "send_customer_confirmation" in selected_route
        and selected_route.get("send_customer_confirmation") is not None
    ):
        raw_flag = selected_route.get("send_customer_confirmation")
    else:
        raw_flag = (brand_cfg or {}).get("send_customer_confirmation")

    if (
        raw_flag is False
        or raw_flag == 0
        or (isinstance(raw_flag, str) and raw_flag.strip().lower() in ("false", "0", "no", "off"))
    ):
        return False, "skipped_opt_out"
    return True, "enabled"


def load_lead_routing() -> dict:
    if LEAD_ROUTING_FILE.exists():
        try:
            return json.loads(LEAD_ROUTING_FILE.read_text(encoding="utf-8"))
        except Exception:
            pass
    return {}


def compute_callback_window(urgency: str, callback_pref: str = "") -> str:
    """Berechnet ein uhrzeitabhaengiges, verbindliches Rueckruf-Versprechen (Europe/Zurich)."""
    now_ch = datetime.now(ZoneInfo("Europe/Zurich"))
    u = (urgency or "").lower()
    if "notfall" in u or "sofort" in u or "pikett" in u:
        return "Sofort-Rückruf innert 15–30 Minuten (24h-Pikett Bereitschaft)"

    weekday = now_ch.weekday()  # 0=Mo .. 6=So
    hour = now_ch.hour + now_ch.minute / 60.0

    if weekday <= 4 and 7.0 <= hour < 16.0:
        target = now_ch + timedelta(hours=2)
        mins = ((target.minute // 15) + 1) * 15
        if mins >= 60:
            target = target.replace(minute=0) + timedelta(hours=1)
        else:
            target = target.replace(minute=mins)
        return f"Heute verbindlich bis {target.strftime('%H:%M')} Uhr"

    if weekday <= 4 and 16.0 <= hour < 20.0 and ("heute" in u or "dringend" in u):
        return "Heute Abend noch bis 20:30 Uhr (Dringend-Priorität)"

    if weekday == 4 and hour >= 16.0:
        day_label = "Am Montagvormittag"
    elif weekday in (5, 6):
        day_label = "Am Montagvormittag"
    elif hour < 7.0:
        day_label = "Heute Vormittag"
    else:
        day_label = "Morgen Vormittag"

    if callback_pref and "nachmittag" in callback_pref.lower():
        return f"{day_label.replace('Vormittag', 'Nachmittag').replace('vormittag', 'nachmittag')} zwischen 13:30 und 16:00 Uhr"
    return f"{day_label} zwischen 07:30 und 10:00 Uhr"


def resolve_lead_routing_for_request(slug: str, category: str, sparte: str, urgency: str, plz: str) -> tuple[dict, dict, bool]:
    """Ermittelt Mandanten-Brand-Config, den zustaendigen Ansprechpartner und den PLZ-Einzugsgebiets-Status."""
    all_routing = load_lead_routing()
    clean_slug = re.sub(r"^preview-", "", (slug or "hochuli").strip().lower())
    base_slug = re.sub(r"-(?:vollversion|vv|v1|v2)$", "", clean_slug)
    client_cfg = all_routing.get(clean_slug) or all_routing.get(base_slug) or all_routing.get("hochuli") or {}

    routes = client_cfg.get("routes") or {}
    default_assignee = client_cfg.get("default_assignee") or {
        "name": "Zentrale Projektleitung",
        "role": "Kundenberatung",
        "department": sparte or category or "Allgemein",
        "phone": client_cfg.get("default_phone", ""),
        "email": client_cfg.get("default_email", ""),
    }

    u_low = (urgency or "").lower()
    c_low = (category or "").lower()
    selected = None

    if clean_slug == "hochuli" and ("notfall" in u_low or "sofort" in u_low or "notfall" in c_low or "pikett" in c_low):
        pikett_route = routes.get("Notfall / Pikett") or default_assignee
        sparte_route = routes.get(sparte)
        if sparte_route and sparte != "Notfall / Pikett":
            selected = {
                "name": f"{pikett_route.get('name')} & {sparte_route.get('name')}",
                "role": f"24h-Pikett & {sparte_route.get('role')}",
                "department": f"Notfall / {sparte}",
                "phone": pikett_route.get("phone") or "062 726 11 46",
                "email": sparte_route.get("email") or client_cfg.get("default_email", ""),
            }
        else:
            selected = dict(pikett_route)
    else:
        for key_candidate in [sparte, category]:
            if key_candidate and key_candidate in routes:
                selected = dict(routes[key_candidate])
                break
        if not selected:
            for rk, rv in routes.items():
                if (sparte and rk.lower() in sparte.lower()) or (category and rk.lower() in category.lower()):
                    selected = dict(rv)
                    break
        if not selected:
            selected = dict(default_assignee)

    plz_clean = re.sub(r"\D", "", str(plz or ""))[:4]
    prefixes = client_cfg.get("service_area_plz_prefixes") or []
    if not plz_clean or not prefixes:
        in_area = True
    else:
        in_area = any(plz_clean.startswith(pref) for pref in prefixes)

    return client_cfg, selected, in_area


def _smtp_deliver_message(host: str, port: int, user: str, password: str, msg: EmailMessage, to_addrs: list[str] | None = None) -> None:
    """Versendet EmailMessage mit Dual-TLS-Weiche: Port 465 = Implicit TLS (SMTP_SSL), sonst STARTTLS."""
    port_int = int(port or 587)
    if port_int == 465:
        with smtplib.SMTP_SSL(host, port_int, timeout=15) as server:
            server.ehlo()
            server.login(user, password)
            server.send_message(msg, to_addrs=to_addrs)
    else:
        with smtplib.SMTP(host, port_int, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(user, password)
            server.send_message(msg, to_addrs=to_addrs)


def _send_via_resend(
    api_key: str,
    from_header: str,
    to_emails: list[str],
    subject: str,
    html_body: str,
    text_body: str,
    idempotency_key: str,
    reply_to: str = "",
    cc_emails: list[str] | None = None,
    pdf_path: Path | None = None,
    pdf_filename: str = "",
    pdf_bytes: bytes | None = None,
    log_fn=None,
) -> tuple[bool, int, str]:
    """Sendet eine E-Mail ueber die Resend REST-API (timeout=12, PDF <= 4 MB, max. 1 Retry bei 429)."""
    global _last_401_invalidate_ts
    payload = {
        "from": from_header,
        "to": list(to_emails),
        "subject": subject,
        "html": html_body,
        "text": text_body,
    }
    if cc_emails:
        payload["cc"] = list(cc_emails)
    if reply_to and _is_valid_email(reply_to):
        payload["reply_to"] = reply_to.strip()

    raw_pdf = pdf_bytes if pdf_bytes is not None else (Path(pdf_path).read_bytes() if (pdf_path and Path(pdf_path).exists()) else None)
    if raw_pdf:
        if len(raw_pdf) <= MAX_RESEND_PDF_BYTES:
            pdf_bytes = raw_pdf
            payload["attachments"] = [
                {
                    "filename": pdf_filename or Path(pdf_path).name,
                    "content": base64.b64encode(pdf_bytes).decode("ascii"),
                }
            ]
        elif log_fn:
            log_fn(
                "webpilot-lead",
                "RESEND_PDF_SKIP",
                "WARN",
                f"pdf_size={len(pdf_bytes)} exceeds limit={MAX_RESEND_PDF_BYTES}, sending_without_attachment",
            )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "Idempotency-Key": idempotency_key,
    }

    for attempt in range(2):
        try:
            resp = requests.post(
                "https://api.resend.com/emails",
                headers=headers,
                json=payload,
                timeout=12,
            )
            status_code = int(getattr(resp, "status_code", 0) or 0)
            if 200 <= status_code < 300:
                return True, status_code, ""
            if status_code == 429 and attempt == 0:
                time.sleep(1.0)
                continue
            if status_code == 401:
                now_ts = time.time()
                if now_ts - _last_401_invalidate_ts >= 60.0:
                    _smtp_cfg_cache["data"] = None
                    _smtp_cfg_cache["ts"] = 0
                    _last_401_invalidate_ts = now_ts
            err_body = str(getattr(resp, "text", "") or "")[:240].replace("\r", " ").replace("\n", " ")
            return False, status_code, f"resend_http_{status_code}: {err_body}"
        except Exception as ex:
            return False, 0, f"resend_exc: {type(ex).__name__}: {str(ex)[:200]}"
    return False, 429, "resend_http_429_exhausted"


def _deliver_email(
    to_emails: list[str],
    subject: str,
    html_body: str,
    text_body: str,
    brand_cfg: dict | None = None,
    reply_to: str = "",
    cc_emails: list[str] | None = None,
    pdf_path: Path | None = None,
    pdf_filename: str = "",
    pdf_bytes: bytes | None = None,
    idem_prefix: str = "",
    sender_suffix: str = "",
    log_fn=None,
) -> tuple[bool, str]:
    """Zentraler 3-Stufen-E-Mail-Dispatcher: Resend Stufe B -> Resend Stufe A -> Kasserver-SMTP Failover."""
    valid_to = [e.strip() for e in (to_emails or []) if _is_valid_email(str(e or ""))]
    if not valid_to:
        return False, "no_valid_recipients"

    valid_cc = []
    for ce in (cc_emails or []):
        ce_s = str(ce or "").strip()
        if _is_valid_email(ce_s) and ce_s not in valid_cc and ce_s not in valid_to:
            valid_cc.append(ce_s)

    valid_reply_to = str(reply_to or "").strip() if _is_valid_email(str(reply_to or "")) else ""
    safe_idem_prefix = (
        str(idem_prefix).strip()
        if idem_prefix and str(idem_prefix).strip()
        else f"wp-anon-{uuid.uuid4().hex[:12]}"
    )

    smtp_cfg = get_smtp_config()
    resend_api_key = str(smtp_cfg.get("resend_api_key") or os.environ.get("RESEND_API_KEY") or "").strip()
    stage_b_email, stage_a_email, display_name = _resolve_sender_config(brand_cfg or {}, smtp_cfg, suffix=sender_suffix)

    clean_subject = str(subject or "").replace("\r", " ").replace("\n", " ").replace("\u00df", "ss").strip()
    clean_text = str(text_body or "").replace("\u00df", "ss")
    clean_html = str(html_body or "").replace("\u00df", "ss")

    last_err = ""
    stage_b_tried = False

    # Versuch 1: Resend Stufe B (verifizierte Kundendomain)
    if resend_api_key and stage_b_email:
        stage_b_tried = True
        ok_b, code_b, err_b = _send_via_resend(
            api_key=resend_api_key,
            from_header=f"{display_name} <{stage_b_email}>",
            to_emails=valid_to,
            subject=clean_subject,
            html_body=clean_html,
            text_body=clean_text,
            idempotency_key=f"{safe_idem_prefix}-b",
            reply_to=valid_reply_to,
            cc_emails=valid_cc,
            pdf_path=pdf_path,
            pdf_filename=pdf_filename,
            pdf_bytes=pdf_bytes,
            log_fn=log_fn,
        )
        if ok_b:
            if log_fn:
                log_fn("webpilot-lead", "EMAIL_OK", "SENT", f"via=resend_stage_b from={stage_b_email} to={valid_to} cc={valid_cc}")
            return True, "sent_resend_stage_b"
        last_err = err_b
        if log_fn:
            log_fn("webpilot-lead", "EMAIL_STAGE_B_FALLBACK", "WARN", f"from={stage_b_email} code={code_b} err={err_b}")

    # Versuch 2: Resend Stufe A (Standard anfrage@fastsite-mail.ch)
    if resend_api_key:
        ok_a, code_a, err_a = _send_via_resend(
            api_key=resend_api_key,
            from_header=f"{display_name} <{stage_a_email}>",
            to_emails=valid_to,
            subject=clean_subject,
            html_body=clean_html,
            text_body=clean_text,
            idempotency_key=f"{safe_idem_prefix}-a",
            reply_to=valid_reply_to,
            cc_emails=valid_cc,
            pdf_path=pdf_path,
            pdf_filename=pdf_filename,
            pdf_bytes=pdf_bytes,
            log_fn=log_fn,
        )
        if ok_a:
            status_a = "sent_resend_stage_a_fallback" if stage_b_tried else "sent_resend_stage_a"
            if log_fn:
                log_fn("webpilot-lead", "EMAIL_OK", "SENT", f"via={status_a} from={stage_a_email} to={valid_to} cc={valid_cc}")
            return True, status_a
        last_err = f"{last_err} | {err_a}".strip(" |")
        if log_fn:
            log_fn("webpilot-lead", "EMAIL_RESEND_FALLBACK", "WARN", f"from={stage_a_email} code={code_a} err={err_a}")

    # Versuch 3: Failover Kasserver-SMTP (#BE-07 — ausschliesslich Kasserver-berechtigte Absender)
    smtp_host = smtp_cfg.get("smtp_host") or os.environ.get("SMTP_HOST") or "w01b7af4.kasserver.com"
    smtp_port = int(smtp_cfg.get("smtp_port") or os.environ.get("SMTP_PORT") or 587)
    smtp_user = smtp_cfg.get("smtp_user") or os.environ.get("SMTP_USER") or ""
    smtp_pass = smtp_cfg.get("smtp_pass") or os.environ.get("SMTP_PASS") or ""
    smtp_from = smtp_cfg.get("smtp_from") or os.environ.get("SMTP_FROM") or smtp_user

    backup_host = smtp_cfg.get("smtp_backup_host") or os.environ.get("SMTP_BACKUP_HOST") or "w01b7af4.kasserver.com"
    backup_port = int(smtp_cfg.get("smtp_backup_port") or os.environ.get("SMTP_BACKUP_PORT") or 587)
    backup_user = smtp_cfg.get("smtp_backup_user") or os.environ.get("SMTP_BACKUP_USER") or "m07d99e5"
    backup_pass = smtp_cfg.get("smtp_backup_pass") or os.environ.get("SMTP_BACKUP_PASS") or ""
    backup_from = smtp_cfg.get("smtp_backup_from") or os.environ.get("SMTP_BACKUP_FROM") or smtp_from or backup_user

    if (not smtp_user or not smtp_pass) and (not backup_user or not backup_pass):
        err_out = last_err or "missing_smtp_credentials"
        if log_fn:
            log_fn("webpilot-lead", "EMAIL_ERR", "FAIL", f"to={valid_to} err={err_out}")
        return False, err_out

    envelope_recipients = list(valid_to) + [ce for ce in valid_cc if ce not in valid_to]
    msg = EmailMessage()
    msg["Subject"] = clean_subject
    msg["From"] = f"{display_name} <{smtp_from}>"
    msg["To"] = ", ".join(valid_to)
    if valid_cc:
        msg["Cc"] = ", ".join(valid_cc)
    if valid_reply_to:
        msg["Reply-To"] = valid_reply_to

    msg.set_content(clean_text)
    msg.add_alternative(clean_html, subtype="html")

    smtp_pdf = pdf_bytes if pdf_bytes is not None else (Path(pdf_path).read_bytes() if (pdf_path and Path(pdf_path).exists()) else None)
    if smtp_pdf:
        pdf_bytes = smtp_pdf
        msg.add_attachment(
            pdf_bytes,
            maintype="application",
            subtype="pdf",
            filename=pdf_filename or Path(pdf_path).name,
        )

    if smtp_user and smtp_pass:
        for attempt in range(2):
            try:
                _smtp_deliver_message(smtp_host, smtp_port, smtp_user, smtp_pass, msg, to_addrs=envelope_recipients)
                smtp_status = "sent_smtp_fallback" if resend_api_key else "sent_smtp"
                if log_fn:
                    log_fn(
                        "webpilot-lead",
                        "EMAIL_FALLBACK_OK" if resend_api_key else "EMAIL_OK",
                        "WARN" if resend_api_key else "SENT",
                        f"via={smtp_host}:{smtp_port} from={smtp_from} to={valid_to} cc={valid_cc}",
                    )
                return True, smtp_status
            except Exception as ex:
                last_err = f"{last_err} | smtp({smtp_host}:{smtp_port}): {ex}".strip(" |")
                time.sleep(1.0 * (attempt + 1))

    if backup_host and backup_user and backup_pass and (backup_host != smtp_host or backup_port != smtp_port or backup_user != smtp_user):
        try:
            msg.replace_header("From", f"{display_name} <{backup_from}>")
            _smtp_deliver_message(backup_host, backup_port, backup_user, backup_pass, msg, to_addrs=envelope_recipients)
            if log_fn:
                log_fn(
                    "webpilot-lead",
                    "EMAIL_FALLBACK_OK",
                    "WARN",
                    f"fallback={backup_host}:{backup_port} from={backup_from} to={valid_to} cc={valid_cc}",
                )
            return True, "sent_smtp_fallback"
        except Exception as fb_ex:
            last_err = f"{last_err} | backup_smtp({backup_host}:{backup_port}): {fb_ex}".strip(" |")

    if log_fn:
        log_fn("webpilot-lead", "EMAIL_ERR", "FAIL", f"to={valid_to} err={last_err}")
    return False, last_err


def send_lead_email_with_pdf(
    to_emails: list[str],
    reply_to: str,
    subject: str,
    html_body: str,
    text_body: str,
    pdf_path: Path,
    pdf_filename: str,
    log_fn=None,
    company_name: str = "FastSite",
    cc_email: str = "",
    brand_cfg: dict | None = None,
    lead_id: str = "",
) -> tuple[bool, str]:
    """Versendet die strukturierte HTML-E-Mail samt 1-Seiten-PDF ueber die 3-Stufen-Kaskade."""
    smtp_cfg = get_smtp_config()
    fallback_notify = smtp_cfg.get("notify_email") or "david.huegli@magnet-xs.com"

    real_recipients = []
    for em in (to_emails or []):
        em_clean = str(em or "").strip()
        if not _is_valid_email(em_clean):
            continue
        dom = em_clean.split("@", 1)[1].lower()
        if dom in _SYNTHETIC_DOMAINS:
            if fallback_notify not in real_recipients:
                real_recipients.append(fallback_notify)
        else:
            if em_clean not in real_recipients:
                real_recipients.append(em_clean)

    if not real_recipients:
        real_recipients = [fallback_notify]

    cc_recipients = []
    if cc_email:
        raw_ccs = cc_email if isinstance(cc_email, list) else str(cc_email).split(",")
        for ce in raw_ccs:
            ce_clean = str(ce or "").strip()
            if not _is_valid_email(ce_clean):
                continue
            dom = ce_clean.split("@", 1)[1].lower()
            if dom not in _SYNTHETIC_DOMAINS and ce_clean not in cc_recipients:
                cc_recipients.append(ce_clean)

    effective_brand_cfg = dict(brand_cfg or {})
    if not effective_brand_cfg.get("company_name"):
        effective_brand_cfg["company_name"] = company_name or "FastSite"

    clean_lead_id = str(lead_id or "").strip()
    idem_prefix = f"wp-lead-{clean_lead_id}" if clean_lead_id else ""

    return _deliver_email(
        to_emails=real_recipients,
        subject=subject,
        html_body=html_body,
        text_body=text_body,
        brand_cfg=effective_brand_cfg,
        reply_to=reply_to if _is_valid_email(str(reply_to or "")) else "",
        cc_emails=cc_recipients,
        pdf_path=pdf_path,
        pdf_filename=pdf_filename,
        idem_prefix=idem_prefix,
        sender_suffix="– Smart-Anfrage",
        log_fn=log_fn,
    )

def format_lead_whatsapp_message(lead_data: dict, brand_cfg: dict) -> str:
    """Erstellt den praegnanten WhatsApp-Sofortmeldungs-Text inkl. Direktlink zum 1-Seiten-PDF & wa.me Antwortlink."""
    company_name = brand_cfg.get("company_name") or "FastSite"
    ref_code = lead_data.get("ref_code") or "#WP-2026"
    urgency = lead_data.get("urgency") or "Planbar"
    sparte = lead_data.get("sparte") or lead_data.get("category") or "Allgemein"
    category = lead_data.get("category") or "Anfrage"
    assigned_to = lead_data.get("assigned_to") or "Projektleitung"
    visitor_name = lead_data.get("name") or "Kunde"
    visitor_company = lead_data.get("company") or ""
    visitor_phone = lead_data.get("phone") or ""
    plz_city = f"{lead_data.get('plz', '')} {lead_data.get('city', '')}".strip() or "Schweiz"
    in_area = lead_data.get("in_service_area", True)
    area_txt = "Im Einzugsgebiet" if in_area else "Standort prüfen"
    callback_window = lead_data.get("callback_window") or "Zeitnah"
    msg_short = re.sub(r"\s+", " ", str(lead_data.get("message") or "Keine Zusatznotiz")).strip()
    if len(msg_short) > 160:
        msg_short = msg_short[:157] + "..."
    photo_count = int(lead_data.get("photo_count") or 0)
    pdf_url = lead_data.get("pdf_url") or ""

    e164_digits = re.sub(r"\D", "", _normalize_e164(visitor_phone))
    reply_prefill = urllib.parse.quote(
        f"Guten Tag {visitor_name}, vielen Dank für Ihre Anfrage ({ref_code}) bei {company_name}. Wir haben Ihr Auftragsblatt erhalten und melden uns wie versprochen ({callback_window})."
    )
    wa_reply_url = f"https://wa.me/{e164_digits}?text={reply_prefill}"

    lines = [
        f"🔔 *NEUE SMART-ANFRAGE ({ref_code})*",
        f"🏢 *Mandant:* {company_name}",
        f"⚡ *Dringlichkeit:* {urgency}",
        f"📍 *Ort:* {plz_city} ({area_txt})",
        f"🧭 *Zuständig:* {assigned_to}",
        f"🔧 *Bereich:* {sparte} ({category})",
        "━━━━━━━━━━━━━━━━━━━━",
        f"👤 *Kunde:* {visitor_name}" + (f" ({visitor_company})" if visitor_company else ""),
        f"📞 *Telefon:* {visitor_phone}",
        f"🕒 *Rückruf-Garantie:* {callback_window}",
        f"📷 *Fotos im PDF:* {photo_count} Aufnahme(n) eingebettet",
        f"💬 *Nachricht:* «{msg_short}»",
        "━━━━━━━━━━━━━━━━━━━━",
        f"📄 *1-Seiten-Auftrags-PDF (mit QR-Codes & Fotos) öffnen:*",
        f"{pdf_url}",
        "",
        f"👉 *1-Klick WhatsApp-Antwort an Kunde:*",
        f"{wa_reply_url}",
    ]
    return "\n".join(lines).replace("\u00df", "ss")


def build_lead_email_html(lead_data: dict, brand_cfg: dict) -> tuple[str, str]:
    """Erzeugt HTML- & Plaintext-Body fuer die Auftrags-E-Mail."""
    company_name = brand_cfg.get("company_name") or "FastSite"
    primary_rgb = brand_cfg.get("primary_color") or [227, 6, 19]
    dark_rgb = brand_cfg.get("dark_color") or [15, 23, 42]
    primary_hex = "#{:02x}{:02x}{:02x}".format(*primary_rgb)
    dark_hex = "#{:02x}{:02x}{:02x}".format(*dark_rgb)

    ref_code = lead_data.get("ref_code")
    assigned_to = lead_data.get("assigned_to")
    sparte = lead_data.get("sparte") or lead_data.get("category")
    category = lead_data.get("category")
    urgency = lead_data.get("urgency")
    callback_window = lead_data.get("callback_window")
    name = lead_data.get("name")
    company = lead_data.get("company") or "–"
    phone = lead_data.get("phone")
    email = lead_data.get("email") or "–"
    street = lead_data.get("street") or "–"
    plz_city = f"{lead_data.get('plz', '')} {lead_data.get('city', '')}".strip() or "–"
    msg_txt = lead_data.get("message") or "–"
    pdf_url = lead_data.get("pdf_url")
    photo_count = int(lead_data.get("photo_count") or 0)

    extra_rows_html = ""
    extra_fields = lead_data.get("extra_fields") or {}
    if isinstance(extra_fields, dict):
        for ek, ev in extra_fields.items():
            if ev and str(ev).strip():
                extra_rows_html += (
                    f'<tr><td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;width:38%;">{ek}</td>'
                    f'<td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">{ev}</td></tr>'
                )

    html_body = f"""<!DOCTYPE html>
<html lang="de-CH">
<body style="margin:0;padding:20px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <div style="max-width:640px;margin:0 auto;background:#ffffff;border-radius:8px;overflow:hidden;border:1px solid #cbd5e1;">
    <div style="background:{dark_hex};color:#ffffff;padding:20px 24px;border-bottom:4px solid {primary_hex};">
      <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#cbd5e1;font-weight:700;">STRUKTURIERTES AUFTRAGS- &amp; ANFRAGE-DOSSIER · {ref_code}</div>
      <h1 style="margin:6px 0 4px 0;font-size:20px;color:#ffffff;">{company_name}</h1>
      <div style="font-size:13px;color:#e2e8f0;">Zuständig: <strong>{assigned_to}</strong> ({sparte})</div>
    </div>
    <div style="padding:20px 24px;">
      <div style="margin-bottom:16px;">
        <span style="display:inline-block;background:{primary_hex};color:#ffffff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:700;margin-right:6px;">Dringlichkeit: {urgency}</span>
        <span style="display:inline-block;background:#059669;color:#ffffff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:700;margin-right:6px;">PLZ/Ort: {plz_city}</span>
        <span style="display:inline-block;background:#0f172a;color:#ffffff;padding:4px 10px;border-radius:4px;font-size:12px;font-weight:700;">Fotos im PDF: {photo_count}</span>
      </div>
      <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#334155;">
        Das druckfertige <strong>1-Seiten-Auftrags-PDF («Monika-&amp;-Monteur-Blatt»)</strong> inklusive eingebetteter Kundenfotos und 2 scannbaren Praxis-QR-Codes (Direkt-Anruf &amp; Google Maps Route) befindet sich direkt im Anhang dieser E-Mail.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:13.5px;margin-bottom:18px;border:1px solid #e2e8f0;">
        <tr style="background:#f8fafc;">
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;width:38%;">Kontaktperson</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">{name}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">Firma / Verein</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">{company}</td>
        </tr>
        <tr style="background:#f8fafc;">
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">Telefon / Mobil</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;"><a href="tel:{_normalize_e164(phone)}" style="color:{primary_hex};text-decoration:none;">{phone}</a></td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">E-Mail-Adresse</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">{email}</td>
        </tr>
        <tr style="background:#f8fafc;">
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">Objekt-Adresse</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;">{street}, {plz_city}</td>
        </tr>
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">Anliegen &amp; Bereich</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">{category} · {sparte}</td>
        </tr>
        <tr style="background:#f8fafc;">
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#475569;font-weight:600;">Rückruf-Versprechen</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e2e8f0;color:#059669;font-weight:700;">{callback_window}</td>
        </tr>
        {extra_rows_html}
      </table>
      <div style="background:#f8fafc;border-left:4px solid {primary_hex};padding:12px 14px;border-radius:4px;margin-bottom:18px;">
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#475569;margin-bottom:4px;">Kundennachricht / Beschreibung</div>
        <div style="font-size:13.5px;color:#0f172a;white-space:pre-line;">{msg_txt}</div>
      </div>
      <div style="text-align:center;margin:20px 0 8px 0;">
        <a href="{pdf_url}" style="display:inline-block;background:{primary_hex};color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 22px;border-radius:8px;">1-Seiten-Auftrags-PDF direkt öffnen</a>
      </div>
    </div>
  </div>
</body>
</html>"""

    text_body = (
        f"STRUKTURIERTES AUFTRAGS- & ANFRAGE-BLATT ({ref_code})\n"
        f"Mandant: {company_name}\n"
        f"Zuständig: {assigned_to} ({sparte})\n"
        f"Dringlichkeit: {urgency}\n"
        f"Kunde: {name} ({company})\n"
        f"Telefon: {phone} | E-Mail: {email}\n"
        f"Adresse: {street}, {plz_city}\n"
        f"Rückruf-Versprechen: {callback_window}\n\n"
        f"Nachricht:\n{msg_txt}\n\n"
        f"Direktlink zum 1-Seiten-PDF:\n{pdf_url}\n"
    )
    return html_body, text_body




def send_customer_confirmation_email(to_email: str, lead_data: dict, brand_cfg: dict, log_fn=None) -> tuple[bool, str]:
    """Sendet eine freundliche Eingangsbestaetigung an den Endkunden (nur bei live_routing_enabled=True)."""
    to_clean = str(to_email or "").strip()
    if not _is_valid_email(to_clean):
        return False, "no_customer_email"
    dom = to_clean.split("@", 1)[1].lower()
    if dom in _SYNTHETIC_DOMAINS:
        return False, "skipped_synthetic_domain"

    company_name = (brand_cfg or {}).get("company_name") or "Ihr Ansprechpartner"
    primary_rgb = (brand_cfg or {}).get("primary_color") or [0, 103, 178]
    primary_hex = "#{:02x}{:02x}{:02x}".format(*primary_rgb)
    ref_code = (lead_data or {}).get("ref_code") or "#WP-2026"
    name = (lead_data or {}).get("name") or "Kundin / Kunde"
    sparte = (lead_data or {}).get("sparte") or (lead_data or {}).get("category") or "Ihre Anfrage"
    assigned_to = (lead_data or {}).get("assigned_to") or "Unser Team"
    callback_window = (lead_data or {}).get("callback_window") or "Zeitnah"
    default_phone = str((brand_cfg or {}).get("default_phone") or "").strip()

    phone_html = (
        f"<p>Bei dringenden Anliegen erreichen Sie uns direkt telefonisch unter <strong>{default_phone}</strong>.</p>"
        if default_phone
        else ""
    )
    phone_text = f"Telefon: {default_phone}\n" if default_phone else ""

    html_body = f"""<!DOCTYPE html>
<html lang="de-CH"><body style="margin:0;padding:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
  <div style="max-width:600px;margin:24px auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #cbd5e1;">
    <div style="background:{primary_hex};color:#ffffff;padding:20px 24px;">
      <div style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">Eingangsbestätigung · {ref_code}</div>
      <div style="font-size:20px;font-weight:800;margin-top:4px;">Vielen Dank für Ihre Anfrage bei {company_name}</div>
    </div>
    <div style="padding:22px 24px;color:#0f172a;font-size:14px;line-height:1.6;">
      <p>Guten Tag {name},</p>
      <p>wir haben Ihre Meldung im Bereich <strong>{sparte}</strong> unter der Referenz <strong>{ref_code}</strong> erhalten.</p>
      <p><strong>Zuständige Ansprechperson:</strong> {assigned_to}<br>
         <strong>Geplante Rückmeldung:</strong> {callback_window}</p>
      {phone_html}
      <p style="margin-top:18px;color:#475569;font-size:13px;">Freundliche Grüsse<br><strong>{company_name}</strong></p>
    </div>
  </div>
</body></html>"""
    text_body = (
        f"Guten Tag {name},\n\n"
        f"vielen Dank für Ihre Anfrage ({ref_code}) bei {company_name} im Bereich {sparte}.\n"
        f"Zuständig: {assigned_to}\n"
        f"Geplante Rückmeldung: {callback_window}\n"
        f"{phone_text}\n"
        f"Freundliche Grüsse\n{company_name}\n"
    )

    reply_to_cand = str((brand_cfg or {}).get("reply_to") or (brand_cfg or {}).get("default_email") or "").strip()
    reply_to = reply_to_cand if _is_valid_email(reply_to_cand) else ""
    lead_id = str((lead_data or {}).get("lead_id") or "").strip()
    idem_prefix = f"wp-confirm-{lead_id}" if lead_id else ""

    return _deliver_email(
        to_emails=[to_clean],
        subject=f"Eingangsbestätigung {ref_code} · {company_name}",
        html_body=html_body,
        text_body=text_body,
        brand_cfg=brand_cfg or {},
        reply_to=reply_to,
        idem_prefix=idem_prefix,
        sender_suffix="",
        log_fn=log_fn,
    )



# ==============================================================================
# FSSR V1 – Smart-Lead-Pipeline (Fail-Closed Gates, Clamping, State-Machine, PDF)
# ==============================================================================
FSSR_SLUG_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
FSSR_FORM_MIN_AGE_SEC = 3
FSSR_FORM_MAX_AGE_SEC = 7200
FSSR_IP_WINDOW_SEC = 900
FSSR_IP_MAX_SUBMITS = 5
FSSR_EMAIL_WINDOW_SEC = 86400
FSSR_EMAIL_MAX_EXPOSES = 2
FSSR_PENDING_STALE_SEC = 60

FSSR_DEMO_PRESET_CONFIG = {
    "strompreis_fallback": 0.29,
    "ruecklief_chf": 0.12,
    "eiv_bis30_angebaut": 360.0,
    "eiv_bis30_integriert": 400.0,
    "eiv_ab30_angebaut": 300.0,
    "eiv_ab30_integriert": 340.0,
    "speicher_pro_kwh_chf": 850.0,
    "wallbox_chf": 2400.0,
    "wp_chf": 38000.0,
    "wp_foerderung_chf": 6000.0,
    "pv_marge_faktor": 1.0,
    "min_kwp": 4.0,
    "start_kwp": 10.0,
    "brand_primary": "#C81E1E",
    "brand_dark": "#111318",
    "send_visitor_pdf": True,
}

_fssr_rate_lock = threading.Lock()
_fssr_ip_rate_limits: dict[str, list[float]] = {}
_fssr_email_rate_limits: dict[str, list[float]] = {}


def _load_fssr_hmac_secret() -> str:
    sec = str(os.environ.get("FSSR_FORM_HMAC_SECRET") or "").strip()
    if sec:
        return sec
    env_file = Path("/home/brainuser/.config/acp/fastsite.env")
    if env_file.exists():
        try:
            for line in env_file.read_text(encoding="utf-8").splitlines():
                line = line.strip()
                if line.startswith("FSSR_FORM_HMAC_SECRET="):
                    return line.split("=", 1)[1].strip().strip('"').strip("'")
        except Exception:
            pass
    return ""


def verify_fssr_form_token(token: str, slug: str, now_unix: float | None = None, secret: str | None = None) -> tuple[bool, str]:
    """Prueft HMAC-SHA256(FSSR_FORM_HMAC_SECRET, f"{slug}|{issued_at_unix}") mit 3s <= age <= 7200s."""
    sec = (secret if secret is not None else _load_fssr_hmac_secret()).strip()
    if not sec:
        return False, "fssr_secret_not_configured"
    raw = str(token or "").strip()
    clean_slug = str(slug or "").strip().lower()
    if not raw or "." not in raw or not clean_slug:
        return False, "missing_or_malformed_token"
    ts_part, sig_part = raw.split(".", 1)
    if not ts_part.isdigit() or len(sig_part) != 64:
        return False, "malformed_token"
    issued_at = int(ts_part)
    now_s = float(time.time() if now_unix is None else now_unix)
    age = now_s - issued_at
    if age < FSSR_FORM_MIN_AGE_SEC:
        return False, "token_too_fresh"
    if age > FSSR_FORM_MAX_AGE_SEC:
        return False, "token_expired"
    expected = hmac.new(sec.encode("utf-8"), f"{clean_slug}|{issued_at}".encode("utf-8"), hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, sig_part.lower()):
        return False, "invalid_signature"
    return True, "ok"


def _fssr_clamp(val, lo: float, hi: float, default: float) -> float:
    try:
        n = float(val)
    except (TypeError, ValueError):
        return float(default)
    if n != n or n in (float("inf"), float("-inf")):
        return float(default)
    if n < lo:
        return float(lo)
    if n > hi:
        return float(hi)
    return n


def calculate_fssr_server_side(fssr_config: dict | None, fssr_input: dict | None) -> dict:
    """
    100 % serverseitige Neuberechnung aller Finanzkennzahlen aus fssr_config + hart geklemmten Eingaben.
    Client-seitig uebermittelte Betraege/Amortisationen werden strikt ignoriert.
    """
    raw_cfg = dict(FSSR_DEMO_PRESET_CONFIG)
    if isinstance(fssr_config, dict):
        for k, v in fssr_config.items():
            if v is not None:
                raw_cfg[k] = v

    strompreis_fb = _fssr_clamp(raw_cfg.get("strompreis_fallback"), 0.05, 1.50, 0.29)
    ruecklief = _fssr_clamp(raw_cfg.get("ruecklief_chf"), 0.0, 0.80, 0.12)
    eiv_b30_a = _fssr_clamp(raw_cfg.get("eiv_bis30_angebaut"), 0.0, 1000.0, 360.0)
    eiv_b30_i = _fssr_clamp(raw_cfg.get("eiv_bis30_integriert"), 0.0, 1000.0, 400.0)
    eiv_a30_a = _fssr_clamp(raw_cfg.get("eiv_ab30_angebaut"), 0.0, 1000.0, 300.0)
    eiv_a30_i = _fssr_clamp(raw_cfg.get("eiv_ab30_integriert"), 0.0, 1000.0, 340.0)
    sp_pro_kwh = _fssr_clamp(raw_cfg.get("speicher_pro_kwh_chf"), 100.0, 2000.0, 850.0)
    wb_chf = _fssr_clamp(raw_cfg.get("wallbox_chf"), 500.0, 15000.0, 2400.0)
    wp_chf = _fssr_clamp(raw_cfg.get("wp_chf"), 5000.0, 150000.0, 38000.0)
    wp_foerd = _fssr_clamp(raw_cfg.get("wp_foerderung_chf"), 0.0, 30000.0, 6000.0)
    marge = _fssr_clamp(raw_cfg.get("pv_marge_faktor"), 0.70, 1.50, 1.0)
    start_kwp = _fssr_clamp(raw_cfg.get("start_kwp"), 3.0, 50.0, 10.0)

    inp = fssr_input if isinstance(fssr_input, dict) else {}
    kwp = _fssr_clamp(inp.get("kwp"), 1.0, 500.0, start_kwp)
    spez_ertrag = _fssr_clamp(inp.get("spez_ertrag"), 600.0, 1500.0, 950.0)
    verbrauch_kwh = _fssr_clamp(inp.get("verbrauch_kwh"), 500.0, 100000.0, 3500.0)

    raw_sp = inp.get("strompreis_chf")
    try:
        sp_f = float(raw_sp)
        strompreis_chf = sp_f if (0.05 <= sp_f <= 1.50) else strompreis_fb
    except (TypeError, ValueError):
        strompreis_chf = strompreis_fb

    bauart = "integriert" if str(inp.get("bauart") or "").strip().lower() == "integriert" else "angebaut"
    speicher = bool(inp.get("speicher"))
    speicher_kwh = _fssr_clamp(inp.get("speicher_kwh"), 1.0, 100.0, 10.0) if speicher else 0.0
    wallbox = bool(inp.get("wallbox"))
    wp = bool(inp.get("wp"))

    mwst = 0.081
    produktion_kwh = kwp * spez_ertrag
    pv_base_exkl = min(1628.0 * kwp + 5278.0, 681.0 * kwp + 76265.0) * marge
    if bauart == "integriert":
        pv_base_exkl *= 1.15
    inv_pv = pv_base_exkl * (1.0 + mwst)
    inv_speicher = speicher_kwh * sp_pro_kwh if speicher else 0.0
    inv_wallbox = wb_chf if wallbox else 0.0
    inv_wp = wp_chf if wp else 0.0
    investition_brutto = inv_pv + inv_speicher + inv_wallbox + inv_wp

    eiv_k = min(kwp, 99.9)
    r_b30 = eiv_b30_i if bauart == "integriert" else eiv_b30_a
    r_a30 = eiv_a30_i if bauart == "integriert" else eiv_a30_a
    foerderung_eiv = min(eiv_k, 30.0) * r_b30 + max(0.0, eiv_k - 30.0) * r_a30
    foerderung_wp = wp_foerd if wp else 0.0
    investition_netto = max(0.0, investition_brutto - foerderung_eiv - foerderung_wp)

    netto_min = round((investition_netto * 0.90) / 100.0) * 100.0
    netto_max = round((investition_netto * 1.10) / 100.0) * 100.0

    evq = 0.60 if speicher else 0.30
    if wallbox:
        evq += 0.05
    if wp:
        evq += 0.10
    evq = min(evq, 0.85)

    eigenverbrauch_kwh = produktion_kwh * evq
    einspeisung_kwh = produktion_kwh - eigenverbrauch_kwh
    ersparnis_eigen_jahr = eigenverbrauch_kwh * strompreis_chf
    verguetung_einsp_jahr = einspeisung_kwh * ruecklief
    betrieb_jahr = kwp * 30.0
    netto_ertrag_jahr = ersparnis_eigen_jahr + verguetung_einsp_jahr - betrieb_jahr

    summe_20j = 0.0
    for j in range(20):
        f = (1.0 - 0.005) ** j
        summe_20j += (eigenverbrauch_kwh * f * strompreis_chf + einspeisung_kwh * f * ruecklief) - betrieb_jahr
    summe_20j -= 2000.0
    vorteil_20j = summe_20j - investition_netto
    amortisation_jahre = (investition_netto / netto_ertrag_jahr) if netto_ertrag_jahr > 0 else None

    def _fmt(v: float) -> str:
        return f"{int(round(v)):,}".replace(",", "'")

    return {
        "kwp": round(kwp, 1),
        "spez_ertrag": round(spez_ertrag, 1),
        "verbrauch_kwh": round(verbrauch_kwh, 0),
        "strompreis_chf": round(strompreis_chf, 4),
        "produktion_kwh": round(produktion_kwh, 0),
        "inv_pv": round(inv_pv, 2),
        "inv_speicher": round(inv_speicher, 2),
        "inv_wallbox": round(inv_wallbox, 2),
        "inv_wp": round(inv_wp, 2),
        "investition_brutto": round(investition_brutto, 2),
        "foerderung_eiv": round(foerderung_eiv, 2),
        "foerderung_wp": round(foerderung_wp, 2),
        "investition_netto": round(investition_netto, 2),
        "netto_min": netto_min,
        "netto_max": netto_max,
        "netto_spanne": f"CHF {_fmt(netto_min)} – {_fmt(netto_max)}",
        "evq": round(evq, 4),
        "eigenverbrauch_kwh": round(eigenverbrauch_kwh, 0),
        "einspeisung_kwh": round(einspeisung_kwh, 0),
        "ersparnis_eigen_jahr": round(ersparnis_eigen_jahr, 2),
        "verguetung_einsp_jahr": round(verguetung_einsp_jahr, 2),
        "betrieb_jahr": round(betrieb_jahr, 2),
        "netto_ertrag_jahr": round(netto_ertrag_jahr, 2),
        "vorteil_20j": round(vorteil_20j, 2),
        "amortisation_jahre": round(amortisation_jahre, 1) if amortisation_jahre is not None else None,
        "fssr_config": raw_cfg,
        "inputs": {
            "adresse": str(inp.get("adresse") or "").strip()[:200],
            "bauart": bauart,
            "speicher": speicher,
            "speicher_kwh": speicher_kwh,
            "wallbox": wallbox,
            "wp": wp,
            "tarif_quelle": str(inp.get("tarif_quelle") or "fallback").strip()[:40],
            "tarif_versorger": str(inp.get("tarif_versorger") or "").strip()[:80],
            "tarif_gemeinde": str(inp.get("tarif_gemeinde") or "").strip()[:80],
            "tarif_jahr": inp.get("tarif_jahr"),
        },
    }


def _fetch_fssr_site_for_lead(slug: str) -> dict | None:
    """Liest webpilot_sites per service_role fuer Fail-Closed Mandantenpruefung."""
    if not SUPABASE_KEY:
        return None
    try:
        url = (
            f"{SUPABASE_URL}/rest/v1/webpilot_sites"
            f"?slug=eq.{urllib.parse.quote(slug, safe='')}"
            f"&is_active=eq.true"
            f"&select=slug,display_name,is_active,fssr_enabled,fssr_config"
            f"&limit=1"
        )
        res = requests.get(
            url,
            headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}"},
            timeout=5,
        )
        if res.status_code == 200:
            rows = res.json()
            if isinstance(rows, list) and rows:
                return rows[0]
    except Exception:
        pass
    return None


def _fssr_claim_lead_row(sb_payload: dict, slug: str, idempotency_key: str) -> tuple[str, dict | None]:
    """
    Atomarer Claim + State-Machine (R-03) ueber idx_webpilot_leads_fssr_idempotency.
    Rueckgabe:
      ("claimed", row)        -> Frischer Claim (email_delivery_status='pending'), jetzt senden
      ("deduplicated", row)   -> Bereits 'sent' -> 200 { ok: True, deduplicated: True }
      ("processing", row)     -> Frisches 'pending' (< 60s) -> 202 { ok: True, processing: True }
      ("db_error", None)      -> DB nicht erreichbar -> Fail-Closed 503
    """
    headers = {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "resolution=ignore-duplicates,return=representation",
    }
    try:
        ins = requests.post(
            f"{SUPABASE_URL}/rest/v1/webpilot_leads",
            headers=headers,
            json=sb_payload,
            timeout=6,
        )
    except Exception:
        return "db_error", None

    if ins.status_code in (200, 201):
        rows = ins.json() if ins.content else []
        if isinstance(rows, list) and rows:
            return "claimed", rows[0]
    elif ins.status_code != 409:
        return "db_error", None

    # Konflikt (leere Repraesentation oder 409 unique_violation) -> bestehenden Datensatz pruefen
    try:
        q_url = (
            f"{SUPABASE_URL}/rest/v1/webpilot_leads"
            f"?client_slug=eq.{urllib.parse.quote(slug, safe='')}"
            f"&category_key=eq.fssr_solarrechner"
            f"&extra_fields->>idempotency_key=eq.{urllib.parse.quote(idempotency_key, safe='')}"
            f"&select=id,lead_id,lead_ref,email_delivery_status,created_at,extra_fields"
            f"&limit=1"
        )
        ex_res = requests.get(
            q_url,
            headers={"apikey": SUPABASE_KEY, "Authorization": f"Bearer {SUPABASE_KEY}"},
            timeout=5,
        )
        if ex_res.status_code != 200:
            return "db_error", None
        ex_rows = ex_res.json() or []
        if not ex_rows:
            return "db_error", None
        existing = ex_rows[0]
    except Exception:
        return "db_error", None

    st = str(existing.get("email_delivery_status") or "").strip().lower()
    if st == "sent":
        return "deduplicated", existing

    if st == "pending":
        age_sec = 0.0
        try:
            ts_raw = (existing.get("extra_fields") or {}).get("claimed_at_unix")
            if ts_raw is not None:
                age_sec = time.time() - float(ts_raw)
            else:
                dt = datetime.fromisoformat(str(existing.get("created_at") or "").replace("Z", "+00:00"))
                age_sec = time.time() - dt.timestamp()
        except Exception:
            age_sec = 0.0
        if age_sec < FSSR_PENDING_STALE_SEC:
            return "processing", existing

    # Re-Claim bei 'failed' oder abgelaufenem 'pending' (>= 60s)
    row_id = existing.get("id")
    old_status = existing.get("email_delivery_status") or "failed"
    new_extra = dict(existing.get("extra_fields") or {})
    new_extra["claimed_at_unix"] = int(time.time())
    incoming_extra = sb_payload.get("extra_fields") if isinstance(sb_payload.get("extra_fields"), dict) else {}
    for sync_key in ("send_visitor_pdf", "visitor_pdf_sent", "fssr_calc"):
        if sync_key in incoming_extra:
            new_extra[sync_key] = incoming_extra[sync_key]
    try:
        patch_res = requests.patch(
            f"{SUPABASE_URL}/rest/v1/webpilot_leads?id=eq.{urllib.parse.quote(str(row_id), safe='')}&email_delivery_status=eq.{urllib.parse.quote(str(old_status), safe='')}",
            headers={
                "apikey": SUPABASE_KEY,
                "Authorization": f"Bearer {SUPABASE_KEY}",
                "Content-Type": "application/json",
                "Prefer": "return=representation",
            },
            json={"email_delivery_status": "pending", "extra_fields": new_extra},
            timeout=5,
        )
        if patch_res.status_code in (200, 204):
            p_rows = patch_res.json() if patch_res.content else []
            if isinstance(p_rows, list) and p_rows:
                return "claimed", p_rows[0]
            return "processing", existing
    except Exception:
        pass
    return "db_error", None


def _fssr_update_delivery_status(row_id: str | None, lead_id: str, new_status: str) -> None:
    if not SUPABASE_KEY:
        return
    try:
        if row_id:
            url = f"{SUPABASE_URL}/rest/v1/webpilot_leads?id=eq.{urllib.parse.quote(str(row_id), safe='')}"
        else:
            url = f"{SUPABASE_URL}/rest/v1/webpilot_leads?lead_id=eq.{urllib.parse.quote(str(lead_id), safe='')}"
        requests.patch(
            url,
            headers={
                "apikey": SUPABASE_KEY,
                "Authorization": f"Bearer {SUPABASE_KEY}",
                "Content-Type": "application/json",
            },
            json={"email_delivery_status": new_status, "pdf_url": None},
            timeout=5,
        )
    except Exception:
        pass


def _build_fssr_email_bodies(lead_record: dict, calc: dict, brand_cfg: dict, is_visitor: bool = False) -> tuple[str, str]:
    from xml.sax.saxutils import escape as xml_escape

    company = xml_escape(str(brand_cfg.get("company_name") or "FastSite Solarrechner").replace("\u00df", "ss"))
    ref_code = xml_escape(str(lead_record.get("ref_code") or ""))
    visitor_name = xml_escape(str(lead_record.get("name") or ""))
    addr = xml_escape(str((calc.get("inputs") or {}).get("adresse") or "Manuelle Eingabe"))
    netto_spanne = xml_escape(str(calc.get("netto_spanne") or ""))
    kwp = calc.get("kwp")
    prod = f"{int(round(float(calc.get('produktion_kwh') or 0))):,}".replace(",", "'")
    intro = (
        f"vielen Dank für Ihr Interesse an einer Solaranlage bei {company}. Im Anhang erhalten Sie Ihr unverbindliches 1-Seiten-Informationsblatt (PDF) mit allgemeinen Eckdaten und Ihrem direkten Ansprechpartner."
        if is_visitor
        else f"über den FastSite Solarrechner ist eine neue Informations-Anfrage eingegangen. Das 1-Seiten-Informationsblatt (PDF) befindet sich direkt im Anhang."
    )
    html_body = f"""<!DOCTYPE html>
<html lang="de-CH"><body style="margin:0;padding:20px;background:#f3f2ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111318;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #dcdad3;border-radius:8px;overflow:hidden;">
    <div style="background:#111318;color:#ffffff;padding:18px 22px;border-bottom:4px solid #c81e1e;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#d4d7df;">SOLAR-INFORMATIONSBLATT · {ref_code}</div>
      <div style="font-size:19px;font-weight:800;margin-top:4px;">{company}</div>
    </div>
    <div style="padding:20px 22px;font-size:14px;line-height:1.55;">
      <p>Guten Tag {visitor_name},</p>
      <p>{intro}</p>
      <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:13.5px;border:1px solid #dcdad3;">
        <tr style="background:#fafaf8;"><td style="padding:8px 10px;font-weight:700;border-bottom:1px solid #dcdad3;">Adresse</td><td style="padding:8px 10px;border-bottom:1px solid #dcdad3;">{addr}</td></tr>
        <tr><td style="padding:8px 10px;font-weight:700;border-bottom:1px solid #dcdad3;">Anlagenleistung</td><td style="padding:8px 10px;border-bottom:1px solid #dcdad3;">{kwp} kWp · ca. {prod} kWh/Jahr</td></tr>
        <tr style="background:#fafaf8;"><td style="padding:8px 10px;font-weight:700;">Nettoinvestition (±10 %)</td><td style="padding:8px 10px;font-weight:800;">{netto_spanne}</td></tr>
      </table>
      <p style="font-size:12px;color:#4b5160;">Hinweis: Dies ist keine Offerte, sondern eine unverbindliche Erst-Orientierung nach Schweizer Bundesdaten (swisstopo / ElCom). Ihr Ansprechpartner meldet sich gerne persönlich für ein Gespräch. Ihre Daten werden nach CH-revDSG vertraulich behandelt.</p>
    </div>
  </div>
</body></html>"""
    text_body = (
        f"Solar-Informationsblatt {ref_code} - {company}\n\n"
        f"Guten Tag {lead_record.get('name')},\n"
        f"Adresse: {(calc.get('inputs') or {}).get('adresse') or 'Manuelle Eingabe'}\n"
        f"Leistung: {kwp} kWp ({prod} kWh/Jahr)\n"
        f"Nettoinvestition (+/- 10 %): {calc.get('netto_spanne')}\n\n"
        f"Das unverbindliche 1-Seiten-Informationsblatt (PDF) mit Ihrem Ansprechpartner befindet sich im Anhang dieser E-Mail."
    ).replace("\u00df", "ss")
    return html_body, text_body


def _build_fssr_visitor_neutral_confirmation(lead_record: dict, brand_cfg: dict) -> tuple[str, str]:
    """Neutrale Eingangsbestaetigung ohne PDF und ohne gerechnete Richtwerte."""
    from xml.sax.saxutils import escape as xml_escape

    raw_company = str(brand_cfg.get("company_name") or "FastSite Solarrechner").replace("\u00df", "ss")
    raw_ref = str(lead_record.get("ref_code") or "").replace("\u00df", "ss")
    raw_name = str(lead_record.get("name") or "").replace("\u00df", "ss")

    company_html = xml_escape(raw_company)
    ref_html = xml_escape(raw_ref)
    name_html = xml_escape(raw_name)

    html_body = f"""<!DOCTYPE html>
<html lang="de-CH"><body style="margin:0;padding:20px;background:#f3f2ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;color:#111318;">
  <div style="max-width:620px;margin:0 auto;background:#ffffff;border:1px solid #dcdad3;border-radius:8px;overflow:hidden;">
    <div style="background:#111318;color:#ffffff;padding:18px 22px;border-bottom:4px solid #c81e1e;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#d4d7df;">SOLAR-ANFRAGE · {ref_html}</div>
      <div style="font-size:19px;font-weight:800;margin-top:4px;">{company_html}</div>
    </div>
    <div style="padding:20px 22px;font-size:14px;line-height:1.55;">
      <p>Guten Tag {name_html},</p>
      <p>vielen Dank für Ihre unverbindliche Anfrage bei {company_html}.</p>
      <p>Wir haben Ihre Angaben erhalten, prüfen Ihr Dach sorgfältig und melden uns persönlich bei Ihnen für eine Beratung.</p>
      <p style="margin:14px 0;padding:10px 12px;background:#fafaf8;border:1px solid #dcdad3;border-radius:6px;font-size:13.5px;"><strong>Ihre Referenz:</strong> {ref_html}</p>
      <p style="font-size:12px;color:#4b5160;">Ihre Angaben werden gemäss Schweizer Datenschutzgesetz (revDSG) vertraulich behandelt.</p>
    </div>
  </div>
</body></html>"""
    text_body = (
        f"Solar-Anfrage {raw_ref} - {raw_company}\n\n"
        f"Guten Tag {raw_name},\n\n"
        f"vielen Dank für Ihre unverbindliche Anfrage bei {raw_company}.\n"
        f"Wir haben Ihre Angaben erhalten, prüfen Ihr Dach sorgfältig und melden uns persönlich bei Ihnen für eine Beratung.\n\n"
        f"Ihre Referenz: {raw_ref}\n"
        f"Ihre Angaben werden gemäss Schweizer Datenschutzgesetz (revDSG) vertraulich behandelt."
    ).replace("\u00df", "ss")
    assert "\u00df" not in html_body and "\u00df" not in text_body
    assert "\u2014" not in html_body and "\u2014" not in text_body
    return html_body, text_body


def _process_fssr_lead_submission(data: dict, client_ip: str, referer: str, log_fn=None) -> tuple[dict, int]:
    """Fail-Closed Controller fuer category_key == 'fssr_solarrechner' (WP-4)."""
    # 1) Honeypot
    if str(data.get("website_url") or data.get("_hp") or "").strip():
        return {"ok": True, "spam_ignored": True}, 200

    # 2) Slug-Normalisierung & Mandanten-Check (R-04, R-08)
    raw_slug = str(data.get("client_slug") or data.get("client") or data.get("slug") or "").strip().lower()
    if not FSSR_SLUG_RE.match(raw_slug):
        return {"ok": False, "error": "Ungültiger Mandant."}, 400

    is_canonical_demo = (raw_slug == "fssr-demo")
    if is_canonical_demo:
        site_row = {
            "slug": "fssr-demo",
            "display_name": "FastSite Solarrechner Demo",
            "is_active": True,
            "fssr_enabled": True,
            "fssr_config": dict(FSSR_DEMO_PRESET_CONFIG),
        }
    else:
        site_row = _fetch_fssr_site_for_lead(raw_slug)
        if not site_row or not site_row.get("is_active") or not site_row.get("fssr_enabled"):
            return {"ok": False, "error": "Solarrechner für diesen Mandanten nicht freigeschaltet."}, 403

    fssr_config = site_row.get("fssr_config") if isinstance(site_row.get("fssr_config"), dict) else {}
    send_visitor_pdf = (fssr_config.get("send_visitor_pdf") is True)

    # 3) Signiertes form_token pruefen (HMAC-SHA256, 3s <= age <= 7200s)
    tok_ok, tok_reason = verify_fssr_form_token(str(data.get("form_token") or ""), raw_slug)
    if not tok_ok:
        return {"ok": False, "error": f"Sicherheits-Token ungültig oder abgelaufen ({tok_reason}). Bitte Seite neu laden."}, 403

    # 4) Kontaktfelder pruefen
    cust = data.get("customer") if isinstance(data.get("customer"), dict) else {}
    name = str(data.get("name") or cust.get("name") or "").strip()[:120]
    email = str(data.get("email") or cust.get("email") or "").strip()[:254]
    phone = str(data.get("phone") or cust.get("phone") or "").strip()[:40]
    message = str(data.get("message") or data.get("description") or "").strip()[:2000]
    if len(name) < 2 or not _is_valid_email(email):
        return {"ok": False, "error": "Bitte geben Sie Ihren Namen und eine gültige E-Mail-Adresse an."}, 400

    # 5) Dual-Rate-Limit: 5/IP/15 Min. + 2/Email/24 h
    now_ts = time.time()
    email_key = email.lower()
    with _fssr_rate_lock:
        ip_hist = [t for t in _fssr_ip_rate_limits.get(client_ip, []) if now_ts - t < FSSR_IP_WINDOW_SEC]
        if len(ip_hist) >= FSSR_IP_MAX_SUBMITS:
            return {"ok": False, "error": "Zu viele Solarrechner-Anfragen von dieser Verbindung. Bitte warten Sie 15 Minuten."}, 429
        em_hist = [t for t in _fssr_email_rate_limits.get(email_key, []) if now_ts - t < FSSR_EMAIL_WINDOW_SEC]
        if len(em_hist) >= FSSR_EMAIL_MAX_EXPOSES:
            rate_msg = (
                "Für diese E-Mail-Adresse wurden heute bereits 2 Solar-Exposés erstellt."
                if send_visitor_pdf
                else "Für diese E-Mail-Adresse wurden heute bereits 2 Solar-Anfragen übermittelt."
            )
            return {"ok": False, "error": rate_msg}, 429
        ip_hist.append(now_ts)
        _fssr_ip_rate_limits[client_ip] = ip_hist

    # 6) Serverseitige Neuberechnung mit hartem Input-Clamping
    fssr_input = data.get("fssr_input") if isinstance(data.get("fssr_input"), dict) else {}
    calc = calculate_fssr_server_side(fssr_config, fssr_input)

    # 7) Routing & serverseitiger preview_safe_mode (Client-Flag wird immer ignoriert!)
    clean_route_slug = re.sub(r"^preview-", "", raw_slug)
    brand_cfg, route_target, in_area = resolve_lead_routing_for_request(
        clean_route_slug, "Solarrechner Informations-Anfrage", "Photovoltaik & Solar", "Planbar / Beratung", ""
    )
    brand_cfg = dict(brand_cfg or {})
    if site_row.get("display_name"):
        brand_cfg["company_name"] = site_row["display_name"]
    if is_canonical_demo:
        preview_safe_mode = True
        live_routing_enabled = False
    else:
        live_routing_enabled = bool(brand_cfg.get("live_routing_enabled", False))
        preview_safe_mode = True if not live_routing_enabled else bool(brand_cfg.get("preview_safe_mode", False))

    visitor_pdf_will_send = bool(send_visitor_pdf and (not preview_safe_mode or is_canonical_demo))

    # 8) Atomarer Claim + State-Machine (pending -> sent | failed)
    raw_extra = data.get("extra_fields") if isinstance(data.get("extra_fields"), dict) else {}
    idem_key = str(data.get("idempotency_key") or raw_extra.get("idempotency_key") or "").strip()[:120]
    if not idem_key:
        idem_key = f"fssr-{uuid.uuid4().hex[:20]}"

    now_ch = datetime.now(ZoneInfo("Europe/Zurich"))
    rand_num = secrets.randbelow(9000) + 1000
    ref_code = f"#FSSR-2026-{rand_num}"
    lead_id = f"fssr_{raw_slug}_{now_ch.strftime('%Y%m%d_%H%M%S')}_{rand_num}"

    extra_fields = {
        "idempotency_key": idem_key,
        "claimed_at_unix": int(now_ts),
        "attribution": raw_extra.get("attribution") if isinstance(raw_extra.get("attribution"), dict) else {},
        "fssr_calc": {
            "kwp": calc["kwp"],
            "produktion_kwh": calc["produktion_kwh"],
            "investition_brutto": calc["investition_brutto"],
            "foerderung_eiv": calc["foerderung_eiv"],
            "investition_netto": calc["investition_netto"],
            "netto_spanne": calc["netto_spanne"],
            "amortisation_jahre": calc["amortisation_jahre"],
            "vorteil_20j": calc["vorteil_20j"],
            "strompreis_chf": calc["strompreis_chf"],
        },
        "send_visitor_pdf": bool(send_visitor_pdf),
        "visitor_pdf_sent": visitor_pdf_will_send,
        "fssr_input": calc["inputs"],
    }

    sb_payload = {
        "lead_id": lead_id,
        "lead_ref": ref_code,
        "client_slug": raw_slug,
        "source_page": str(data.get("source_page") or f"/fssr/{raw_slug}")[:200],
        "category_key": "fssr_solarrechner",
        "category_label": "Solarrechner Informations-Anfrage",
        "sparte_label": "Photovoltaik & Solar",
        "urgency": "Planbar / Offerte",
        "assigned_person": str(route_target.get("name") or "Projektleitung Solar"),
        "visitor_name": name,
        "visitor_company": "",
        "visitor_phone": phone or "-",
        "visitor_email": email,
        "visitor_street": str(calc["inputs"].get("adresse") or data.get("street") or "")[:200],
        "in_service_area": in_area,
        "description": message,
        "extra_fields": extra_fields,
        "photo_count": 0,
        "pdf_url": None,
        "email_delivery_status": "pending",
        "whatsapp_delivery_status": "skipped_fssr",
        "is_preview_test": bool(preview_safe_mode),
    }

    claim_state, claimed_row = _fssr_claim_lead_row(sb_payload, raw_slug, idem_key)
    if claim_state == "deduplicated":
        orig_extra = (claimed_row or {}).get("extra_fields")
        if not isinstance(orig_extra, dict):
            orig_extra = {}
        orig_vis_pdf = orig_extra.get("visitor_pdf_sent") is True
        orig_fssr_calc = orig_extra.get("fssr_calc") if orig_vis_pdf else None
        return {
            "ok": True,
            "deduplicated": True,
            "lead_id": (claimed_row or {}).get("lead_id") or lead_id,
            "ref_code": (claimed_row or {}).get("lead_ref") or ref_code,
            "pdf_url": None,
            "preview_safe_mode": preview_safe_mode,
            "visitor_pdf_sent": orig_vis_pdf,
            "fssr_calc": orig_fssr_calc,
        }, 200
    if claim_state == "processing":
        return {
            "ok": True,
            "processing": True,
            "lead_id": (claimed_row or {}).get("lead_id") or lead_id,
            "ref_code": (claimed_row or {}).get("lead_ref") or ref_code,
            "pdf_url": None,
        }, 202
    if claim_state != "claimed":
        return {"ok": False, "error": "Datenbank vorübergehend nicht erreichbar. Bitte versuchen Sie es erneut."}, 503

    row_id = (claimed_row or {}).get("id")
    eff_lead_id = (claimed_row or {}).get("lead_id") or lead_id
    eff_ref_code = (claimed_row or {}).get("lead_ref") or ref_code

    lead_record = {
        "lead_id": eff_lead_id,
        "ref_code": eff_ref_code,
        "display_name": brand_cfg.get("company_name") or raw_slug,
        "created_at_display": now_ch.strftime("%d.%m.%Y, %H:%M Uhr"),
        "name": name,
        "email": email,
        "phone": phone,
        "street": calc["inputs"].get("adresse") or "",
        "message": message,
        "preview_safe_mode": preview_safe_mode,
        "pdf_url": None,
    }

    # 9) 1-Seiten-A4-PDF im Speicher erzeugen & als Anhang versenden (pdf_url = NULL)
    try:
        pdf_bytes = generate_fssr_expose_pdf(lead_record, calc, brand_cfg)
        pdf_filename = f"Solar_Informationsblatt_{eff_ref_code.lstrip('#')}_{raw_slug.upper()}.pdf"

        if preview_safe_mode:
            # Sicherer Vorschau-/Demo-Modus: niemals an fremde Kundenpostfaecher!
            safe_target = str(brand_cfg.get("default_email") or "david.huegli@magnet-xs.ch").strip()
            html_b, text_b = _build_fssr_email_bodies(lead_record, calc, brand_cfg, is_visitor=False)
            sent_ok, mail_status = _deliver_email(
                to_emails=[safe_target],
                subject=f"[DEMO] Solar-Informationsblatt {eff_ref_code} · {brand_cfg.get('company_name', raw_slug)} ({calc['kwp']} kWp)",
                html_body=html_b,
                text_body=text_b,
                brand_cfg=brand_cfg,
                reply_to=email if is_canonical_demo else "",
                pdf_bytes=pdf_bytes,
                pdf_filename=pdf_filename,
                idem_prefix=f"fssr-demo-{eff_lead_id}",
                sender_suffix="– Solarrechner",
                log_fn=log_fn,
            )
            if not sent_ok:
                raise RuntimeError(f"mail_delivery_failed:{mail_status}")
            if is_canonical_demo and email.lower() != safe_target.lower():
                if send_visitor_pdf:
                    html_vis, text_vis = _build_fssr_email_bodies(lead_record, calc, brand_cfg, is_visitor=True)
                    vis_subj = f"Ihr Demo-Solar-Informationsblatt {eff_ref_code} · FastSite Solarrechner"
                    vis_pdf = pdf_bytes
                    vis_fname = pdf_filename
                else:
                    html_vis, text_vis = _build_fssr_visitor_neutral_confirmation(lead_record, brand_cfg)
                    vis_subj = f"Ihre Demo-Solar-Anfrage {eff_ref_code} · FastSite Solarrechner"
                    vis_pdf = None
                    vis_fname = ""
                vis_ok, vis_st = _deliver_email(
                    to_emails=[email],
                    subject=vis_subj,
                    html_body=html_vis,
                    text_body=text_vis,
                    brand_cfg=brand_cfg,
                    reply_to=safe_target,
                    pdf_bytes=vis_pdf,
                    pdf_filename=vis_fname,
                    idem_prefix=f"fssr-demovis-{eff_lead_id}",
                    sender_suffix="– Solarrechner",
                    log_fn=log_fn,
                )
                if not vis_ok and log_fn:
                    log_fn(raw_slug, "FSSR_DEMO_VISITOR_MAIL_WARN", "WARN", f"ref={eff_ref_code} st={vis_st}")
        else:
            biz_target = str(route_target.get("email") or brand_cfg.get("default_email") or "").strip()
            html_biz, text_biz = _build_fssr_email_bodies(lead_record, calc, brand_cfg, is_visitor=False)
            sent_biz, st_biz = _deliver_email(
                to_emails=[biz_target],
                subject=f"Neue Solar-Anfrage {eff_ref_code} · {calc['kwp']} kWp ({calc['netto_spanne']})",
                html_body=html_biz,
                text_body=text_biz,
                brand_cfg=brand_cfg,
                reply_to=email,
                pdf_bytes=pdf_bytes,
                pdf_filename=pdf_filename,
                idem_prefix=f"fssr-biz-{eff_lead_id}",
                sender_suffix="– Solarrechner",
                log_fn=log_fn,
            )
            if not sent_biz:
                raise RuntimeError(f"biz_mail_failed:{st_biz}")

            if send_visitor_pdf:
                html_vis, text_vis = _build_fssr_email_bodies(lead_record, calc, brand_cfg, is_visitor=True)
                vis_subj = f"Ihr Solar-Informationsblatt {eff_ref_code} · {brand_cfg.get('company_name', raw_slug)}"
                vis_pdf = pdf_bytes
                vis_fname = pdf_filename
            else:
                html_vis, text_vis = _build_fssr_visitor_neutral_confirmation(lead_record, brand_cfg)
                vis_subj = f"Ihre Solar-Anfrage {eff_ref_code} · {brand_cfg.get('company_name', raw_slug)}"
                vis_pdf = None
                vis_fname = ""
            _deliver_email(
                to_emails=[email],
                subject=vis_subj,
                html_body=html_vis,
                text_body=text_vis,
                brand_cfg=brand_cfg,
                reply_to=biz_target,
                pdf_bytes=vis_pdf,
                pdf_filename=vis_fname,
                idem_prefix=f"fssr-vis-{eff_lead_id}",
                sender_suffix="– Solarrechner",
                log_fn=log_fn,
            )

        _fssr_update_delivery_status(row_id, eff_lead_id, "sent")
        with _fssr_rate_lock:
            em_list = [t for t in _fssr_email_rate_limits.get(email_key, []) if now_ts - t < FSSR_EMAIL_WINDOW_SEC]
            em_list.append(now_ts)
            _fssr_email_rate_limits[email_key] = em_list

        if log_fn:
            log_fn(raw_slug, "FSSR_LEAD_OK", "OK", f"ref={eff_ref_code} kwp={calc['kwp']} safe={preview_safe_mode} vpdf={visitor_pdf_will_send}")

        return {
            "ok": True,
            "lead_id": eff_lead_id,
            "ref_code": eff_ref_code,
            "pdf_url": None,
            "pdf_generated": len(pdf_bytes) > 1000,
            "email_sent": True,
            "preview_safe_mode": preview_safe_mode,
            "visitor_pdf_sent": visitor_pdf_will_send,
            "fssr_calc": extra_fields["fssr_calc"] if visitor_pdf_will_send else None,
        }, 200
    except Exception as ex:
        _fssr_update_delivery_status(row_id, eff_lead_id, "failed")
        if log_fn:
            log_fn(raw_slug, "FSSR_LEAD_FAIL", "ERR", f"ref={eff_ref_code} err={ex}")
        err_msg = (
            "Der E-Mail-Versand Ihres Informationsblatts ist momentan gestört. Bitte versuchen Sie es gleich erneut."
            if send_visitor_pdf
            else "Der Versand Ihrer Anfrage ist momentan gestört. Bitte versuchen Sie es gleich erneut."
        )
        return {
            "ok": False,
            "error": err_msg,
            "lead_id": eff_lead_id,
            "pdf_url": None,
        }, 502


def process_lead_submission(data: dict, client_ip: str, referer: str, resolve_client_dir_fn, send_partner_whatsapp_fn, log_fn) -> tuple[dict, int]:
    """Haupt-Controller fuer POST /api/lead-submit."""
    if str(data.get("category_key") or "").strip().lower() == "fssr_solarrechner":
        return _process_fssr_lead_submission(data=data, client_ip=client_ip, referer=referer, log_fn=log_fn)

    if str(data.get("website_url") or data.get("_hp") or "").strip():
        return {"ok": True, "spam_ignored": True}, 200

    now_ts = time.time()
    ip_hist = [t for t in _lead_rate_limits.get(client_ip, []) if now_ts - t < 900]
    if len(ip_hist) >= 25:
        return {"ok": False, "error": "Zu viele Anfragen in kurzer Zeit. Bitte kurz warten."}, 429
    ip_hist.append(now_ts)
    _lead_rate_limits[client_ip] = ip_hist

    raw_slug = str(data.get("client") or data.get("client_slug") or data.get("slug") or "").strip().lower()
    if not raw_slug:
        _, raw_slug, _ = resolve_client_dir_fn(None, referer)
    clean_slug = re.sub(r"^preview-", "", raw_slug or "hochuli")

    cust = data.get("customer") if isinstance(data.get("customer"), dict) else {}
    category = str(data.get("category") or data.get("role") or data.get("type") or "Anfrage").strip()
    sparte = str(data.get("sparte") or data.get("department") or data.get("topic") or category).strip()
    urgency = str(data.get("urgency") or "Planbar / Nach Absprache").strip()
    name = str(data.get("name") or cust.get("name") or "").strip()
    company = str(data.get("company") or cust.get("company") or "").strip()
    street = str(data.get("street") or cust.get("street") or "").strip()
    plz = str(data.get("plz") or cust.get("plz") or cust.get("plz_city") or "").strip()
    city = str(data.get("city") or cust.get("city") or "").strip()
    if plz and not city and " " in plz:
        parts = plz.split(None, 1)
        if re.match(r"^\d{4,5}$", parts[0]):
            plz, city = parts[0], parts[1]
    email = str(data.get("email") or cust.get("email") or "").strip()
    phone = str(data.get("phone") or cust.get("phone") or "").strip()
    callback_pref = str(data.get("callback_pref") or cust.get("callback_pref") or "").strip()
    message = str(data.get("message") or data.get("description") or "").strip()
    raw_extra = data.get("extra_fields") if isinstance(data.get("extra_fields"), dict) else (data.get("details") if isinstance(data.get("details"), dict) else {})
    extra_fields = dict(raw_extra)
    raw_photos = data.get("photos") if isinstance(data.get("photos"), list) else (data.get("photos_base64") if isinstance(data.get("photos_base64"), list) else [])
    photos = list(raw_photos)

    if not name or (not phone and not email):
        return {"ok": False, "error": "Bitte Name sowie Telefonnummer oder E-Mail-Adresse angeben."}, 400

    brand_cfg, route_target, in_service_area = resolve_lead_routing_for_request(
        clean_slug, category, sparte, urgency, plz
    )
    assigned_person = route_target.get("name") or "Zentrale Disposition"
    assigned_role = route_target.get("role") or ""
    assigned_full = f"{assigned_person} – {assigned_role}" if assigned_role else assigned_person
    callback_window = compute_callback_window(urgency, callback_pref)

    now_ch = datetime.now(ZoneInfo("Europe/Zurich"))
    rand_num = secrets.randbelow(9000) + 1000
    ref_code = f"#WP-2026-{rand_num}"
    lead_id = f"lead_{clean_slug}_{now_ch.strftime('%Y%m%d_%H%M%S')}_{rand_num}"
    sec_token = secrets.token_hex(8)

    public_origin = "https://vorschau.fastsite.ch"
    pdf_url = f"{public_origin}/api/lead-pdf/{lead_id}.pdf?t={sec_token}"

    lead_record = {
        "lead_id": lead_id,
        "ref_code": ref_code,
        "token": sec_token,
        "client_slug": clean_slug,
        "created_at": now_ch.isoformat(),
        "created_at_display": now_ch.strftime("%d.%m.%Y, %H:%M Uhr"),
        "category": category,
        "sparte": sparte,
        "urgency": urgency,
        "assigned_to": assigned_person,
        "assigned_role": assigned_role,
        "assigned_full": assigned_full,
        "name": name,
        "company": company,
        "street": street,
        "plz": plz,
        "city": city,
        "in_service_area": in_service_area,
        "email": email,
        "phone": phone,
        "callback_pref": callback_pref,
        "callback_window": callback_window,
        "message": message,
        "extra_fields": extra_fields,
        "photo_count": min(len(photos), 3),
        "pdf_url": pdf_url,
    }

    LEADS_DIR.mkdir(parents=True, exist_ok=True)
    pdf_path = LEADS_DIR / f"{lead_id}.pdf"
    meta_path = LEADS_DIR / f"{lead_id}.json"

    pdf_input = dict(lead_record)
    pdf_input["photos"] = photos[:3]
    generate_lead_pdf(pdf_input, brand_cfg, pdf_path)
    meta_path.write_text(json.dumps(lead_record, indent=2, ensure_ascii=False), encoding="utf-8")

    whatsapp_preview_text = format_lead_whatsapp_message(lead_record, brand_cfg)

    route_email = str(route_target.get("email") or "").strip()
    cc_email = str(route_target.get("cc_email") or data.get("cc_email") or "").strip()
    lead_record["assigned_email"] = route_email
    lead_record["cc_email"] = cc_email
    meta_path.write_text(json.dumps(lead_record, indent=2, ensure_ascii=False), encoding="utf-8")

    preview_safe_mode = bool(brand_cfg.get("preview_safe_mode", False))
    live_routing_enabled = bool(brand_cfg.get("live_routing_enabled", False))
    effective_cc = cc_email

    target_emails = []
    if preview_safe_mode and not live_routing_enabled:
        # Strikt sicherer Vorschau-Modus: niemals an Kunden-Mitarbeitende senden, nur an eingetragene Test-Adresse
        effective_cc = ""
        if email and "@" in email:
            target_emails.append(email)
    elif live_routing_enabled:
        internal_target = route_email or str(brand_cfg.get("default_email") or "").strip()
        if internal_target and "@" in internal_target:
            target_emails.append(internal_target)
    else:
        if clean_slug == "webpilot_partner" and route_email and "@" in route_email:
            if data.get("self_test_mode"):
                target_emails.append(cc_email or "david.huegli@magnet-xs.ch")
            else:
                target_emails.append(route_email)
        if email and "@" in email and email not in target_emails:
            target_emails.append(email)

    html_body, text_body = build_lead_email_html(lead_record, brand_cfg)
    is_career_lead = ("bewerb" in category.lower()) or ("bewerb" in sparte.lower()) or ("karriere" in sparte.lower())
    if is_career_lead:
        pdf_filename = f"Bewerbung_{ref_code.lstrip('#')}_{clean_slug.upper()}.pdf"
        subj = f"Neue Kurzbewerbung {ref_code} · {brand_cfg.get('company_name', clean_slug)} ({sparte})"
    else:
        pdf_filename = f"Auftrag_{ref_code.lstrip('#')}_{clean_slug.upper()}.pdf"
        subj = f"[{urgency.upper()}] Neue Smart-Anfrage {ref_code} · {brand_cfg.get('company_name', clean_slug)} ({sparte})"
    email_sent, email_status = send_lead_email_with_pdf(
        to_emails=target_emails,
        reply_to=email or ("" if (preview_safe_mode and not live_routing_enabled) else route_email),
        subject=subj,
        html_body=html_body,
        text_body=text_body,
        pdf_path=pdf_path,
        pdf_filename=pdf_filename,
        log_fn=log_fn,
        company_name=brand_cfg.get("company_name") or clean_slug.upper(),
        cc_email=effective_cc,
        brand_cfg=brand_cfg,
        lead_id=lead_id,
    )

    confirm_allowed, customer_confirm_status = _resolve_customer_confirmation_policy(
        brand_cfg, route_target, live_routing_enabled, preview_safe_mode
    )
    customer_confirm_sent = False
    if confirm_allowed:
        if email and _is_valid_email(email) and email.lower() not in [t.lower() for t in target_emails]:
            customer_confirm_sent, customer_confirm_status = send_customer_confirmation_email(
                email, lead_record, brand_cfg, log_fn=log_fn
            )
        elif not email or not _is_valid_email(email):
            customer_confirm_status = "no_customer_email"
        else:
            customer_confirm_status = "skipped_same_as_target"

    whatsapp_sent = False
    whatsapp_status = "skipped_no_mobile"
    digits_only = re.sub(r"\D", "", _normalize_e164(phone))
    is_synthetic_phone = any(pat in digits_only for pat in ("00000", "123456", "999999", "111111"))
    is_swiss_mobile = digits_only.startswith(("4175", "4176", "4177", "4178", "4179")) and len(digits_only) == 11
    is_intl_mobile = len(digits_only) >= 10 and not digits_only.startswith("4162") and not is_synthetic_phone

    if (is_swiss_mobile or is_intl_mobile) and not is_synthetic_phone and not data.get("skip_whatsapp_live"):
        wa_res = send_partner_whatsapp_fn([phone], whatsapp_preview_text)
        whatsapp_sent = bool(wa_res.get("whatsapp_delivered") or wa_res.get("ok"))
        whatsapp_status = "sent_evolution" if whatsapp_sent else str(wa_res.get("error") or "failed")
    elif is_synthetic_phone:
        whatsapp_status = "simulated_test_number"

    try:
        sb_payload = {
            "lead_id": lead_id,
            "lead_ref": ref_code,
            "client_slug": clean_slug,
            "source_page": str(data.get("source_page") or "kontakt.html"),
            "category_key": re.sub(r"[^a-z0-9_]+", "_", category.lower()).strip("_") or "anfrage",
            "category_label": category,
            "sparte_label": sparte,
            "urgency": urgency,
            "assigned_person": assigned_full,
            "visitor_name": name,
            "visitor_company": company,
            "visitor_phone": phone,
            "visitor_email": email,
            "visitor_plz": plz,
            "visitor_city": city,
            "visitor_street": street,
            "in_service_area": in_service_area,
            "callback_window_pref": callback_pref,
            "promised_callback_text": callback_window,
            "description": message,
            "extra_fields": extra_fields,
            "photo_count": min(len(photos), 3),
            "pdf_url": pdf_url,
            "email_delivery_status": email_status,
            "whatsapp_delivery_status": whatsapp_status,
            "is_preview_test": True,
        }
        requests.post(
            f"{SUPABASE_URL}/rest/v1/webpilot_leads",
            headers={
                "apikey": SUPABASE_KEY,
                "Authorization": f"Bearer {SUPABASE_KEY}",
                "Content-Type": "application/json",
            },
            json=sb_payload,
            timeout=5,
        )
    except Exception as ex:
        if log_fn:
            log_fn(clean_slug, "LEAD_DB_WARN", "WARN", str(ex))

    if log_fn:
        log_fn(clean_slug, "LEAD_SUBMIT", "OK", f"ref={ref_code} to={assigned_person} email={email_sent} wa={whatsapp_sent}")

    return {
        "ok": True,
        "lead_id": lead_id,
        "ref_code": ref_code,
        "pdf_url": pdf_url,
        "assigned_to": assigned_full,
        "assigned_person": assigned_person,
        "assigned_role": assigned_role,
        "assigned_email": route_email,
        "cc_email": cc_email,
        "in_service_area": in_service_area,
        "callback_window": callback_window,
        "email_sent": email_sent,
        "email_status": email_status,
        "pdf_generated": pdf_path.exists() and pdf_path.stat().st_size > 100,
        "preview_safe_mode": preview_safe_mode,
        "live_routing_enabled": live_routing_enabled,
        "delivered_to": target_emails,
        "customer_confirm_sent": customer_confirm_sent,
        "customer_confirm_status": customer_confirm_status,
        "whatsapp_sent": whatsapp_sent,
        "whatsapp_status": whatsapp_status,
        "whatsapp_preview_text": whatsapp_preview_text,
    }, 200


TEAM_SUBMISSIONS_DIR = EMBED_DIR / "team_submissions"


def _slugify_filename_part(val: str) -> str:
    s = str(val or "").strip().lower()
    for k, v in [("ä", "ae"), ("ö", "oe"), ("ü", "ue"), ("é", "e"), ("è", "e"), ("ê", "e"), ("à", "a"), ("á", "a"), ("ç", "c")]:
        s = s.replace(k, v)
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return s or "unbekannt"


def process_team_submission(
    data: dict,
    client_ip: str = "unknown",
    referer: str = "",
    log_fn=None,
) -> tuple[dict, int]:
    """
    Verarbeitet eine Mannschafts-Daten & Kader-Einreichung (POST /api/team-submit).
    Speichert zeitgestempelte JSON-Datei + latest_<site_id>_<team_slug>.json unter team_submissions/.
    """
    if not isinstance(data, dict):
        return {"ok": False, "error": "Ungueltiges JSON-Payload."}, 400

    rights_confirmed = bool(data.get("rights_confirmed"))
    if not rights_confirmed:
        return {
            "ok": False,
            "error": "Bitte bestaetigen Sie die Nutzungsrechte und das Einverstaendnis der abgebildeten Personen.",
        }, 400

    raw_site = str(data.get("site_id") or data.get("client_slug") or "scfulenbach").strip().lower()
    site_id = re.sub(r"^preview-", "", raw_site)
    site_id = re.sub(r"[^a-z0-9_-]", "", site_id) or "scfulenbach"

    club_name = str(data.get("club_name") or site_id.upper()).strip()
    raw_team_slug = str(data.get("team_slug") or data.get("team_name") or "1-mannschaft").strip()
    team_slug = _slugify_filename_part(raw_team_slug)
    team_name = str(data.get("team_name") or team_slug).strip()
    league = str(data.get("league") or "").strip()
    sfv_link = str(data.get("sfv_link") or "").strip()
    team_motto = str(data.get("team_motto") or "").strip()
    training_times = str(data.get("training_times") or "").strip()
    pitch_location = str(data.get("pitch_location") or "").strip()
    winter_note = str(data.get("winter_note") or "").strip()
    team_sponsor = str(data.get("team_sponsor") or "").strip()
    submitter_name = str(data.get("submitter_name") or "").strip()
    submitter_contact = str(data.get("submitter_email_or_phone") or data.get("submitter_contact") or "").strip()

    team_photo_meta = data.get("team_photo_meta") if isinstance(data.get("team_photo_meta"), dict) else {}
    target_team_photo = str(
        team_photo_meta.get("target_filename")
        or f"{site_id}_{team_slug}_teamfoto.webp"
    ).strip()
    team_photo_meta["target_filename"] = target_team_photo

    raw_staff = data.get("staff") if isinstance(data.get("staff"), list) else []
    clean_staff = []
    auto_renamed_files = []

    if team_photo_meta.get("has_new_upload") or team_photo_meta.get("original_filename") or team_photo_meta.get("preview_src"):
        auto_renamed_files.append(target_team_photo)

    for idx, st in enumerate(raw_staff[:12]):
        if not isinstance(st, dict):
            continue
        role = str(st.get("role") or "Trainer").strip()
        name = str(st.get("name") or "").strip()
        if not name:
            continue
        phone = str(st.get("phone") or "").strip()
        email = str(st.get("email") or "").strip()
        orig_fn = str(st.get("original_filename") or "").strip()
        role_slug = _slugify_filename_part(role)
        name_slug = _slugify_filename_part(name)
        target_fn = str(st.get("target_filename") or f"{site_id}_{team_slug}_{role_slug}_{name_slug}.webp").strip()
        has_photo = bool(st.get("has_photo") or orig_fn or st.get("photo"))
        if has_photo and target_fn not in auto_renamed_files:
            auto_renamed_files.append(target_fn)
        clean_staff.append({
            "role": role,
            "name": name,
            "phone": phone,
            "email": email,
            "has_photo": has_photo,
            "original_filename": orig_fn,
            "target_filename": target_fn,
        })

    raw_players = data.get("players") if isinstance(data.get("players"), list) else []
    clean_players = []
    for idx, pl in enumerate(raw_players[:60]):
        if not isinstance(pl, dict):
            continue
        num_raw = str(pl.get("number") or "").strip()
        name = str(pl.get("name") or "").strip()
        if not name and not num_raw:
            continue
        pos = str(pl.get("position") or "").strip()
        orig_fn = str(pl.get("original_filename") or "").strip()
        num_slug = num_raw.zfill(2) if num_raw.isdigit() else (_slugify_filename_part(num_raw) if num_raw else f"{idx+1:02d}")
        name_slug = _slugify_filename_part(name or f"spieler-{num_slug}")
        target_fn = str(pl.get("target_filename") or f"{site_id}_{team_slug}_{num_slug}_{name_slug}.webp").strip()
        has_photo = bool(pl.get("has_photo") or orig_fn)
        if (has_photo or idx < 5) and target_fn not in auto_renamed_files:
            auto_renamed_files.append(target_fn)
        clean_players.append({
            "number": num_raw,
            "name": name,
            "position": pos,
            "has_photo": has_photo,
            "parsed_from_filename": bool(pl.get("parsed_from_filename")),
            "original_filename": orig_fn,
            "target_filename": target_fn,
        })

    now_ch = datetime.now(ZoneInfo("Europe/Zurich"))
    ts_str = now_ch.strftime("%Y%m%d_%H%M%S")
    submission_id = f"TEAM-{ts_str}-{secrets.token_hex(2).upper()}"

    TEAM_SUBMISSIONS_DIR.mkdir(parents=True, exist_ok=True)
    ts_filename = f"{site_id}_{team_slug}_{ts_str}.json"
    latest_filename = f"latest_{site_id}_{team_slug}.json"
    ts_path = TEAM_SUBMISSIONS_DIR / ts_filename
    latest_path = TEAM_SUBMISSIONS_DIR / latest_filename

    record = {
        "submission_id": submission_id,
        "timestamp": now_ch.isoformat(),
        "site_id": site_id,
        "club_name": club_name,
        "team_slug": team_slug,
        "team_name": team_name,
        "league": league,
        "sfv_link": sfv_link,
        "team_motto": team_motto,
        "training_times": training_times,
        "pitch_location": pitch_location,
        "winter_note": winter_note,
        "team_photo_meta": team_photo_meta,
        "staff": clean_staff,
        "staff_count": len(clean_staff),
        "players": clean_players,
        "player_count": len(clean_players),
        "team_sponsor": team_sponsor,
        "submitter_name": submitter_name,
        "submitter_email_or_phone": submitter_contact,
        "rights_confirmed": True,
        "auto_renamed_files": auto_renamed_files,
        "partner_name": "Jenny Ettle (JE-MI)",
        "client_ip": client_ip,
        "referer": referer,
    }

    payload_json = json.dumps(record, indent=2, ensure_ascii=False)
    ts_path.write_text(payload_json, encoding="utf-8")
    latest_path.write_text(payload_json, encoding="utf-8")

    if log_fn:
        log_fn(
            site_id,
            "TEAM_SUBMIT",
            "OK",
            f"id={submission_id} team={team_slug} staff={len(clean_staff)} players={len(clean_players)}",
        )

    return {
        "ok": True,
        "submission_id": submission_id,
        "site_id": site_id,
        "club_name": club_name,
        "team_slug": team_slug,
        "team_name": team_name,
        "staff_count": len(clean_staff),
        "player_count": len(clean_players),
        "auto_renamed_files": auto_renamed_files,
        "saved_file": f"team_submissions/{ts_filename}",
        "latest_file": f"team_submissions/{latest_filename}",
        "partner_name": "Jenny Ettle (JE-MI)",
        "timestamp": now_ch.isoformat(),
    }, 200
