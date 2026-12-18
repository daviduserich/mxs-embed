#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
qa_auth_session.py - Least-Privilege QA Provisioning & Ephemeral Session Helper
===============================================================================
Verwaltet ausschliesslich die zwei fest einprogrammierten QA-Sandbox-Konten und
die beiden lokalen Sandbox-Slugs ('sandbox-fastsite-qa', 'sandbox-fastsite-qa-other').
Kein Klartext-Secret wird geloggt; jede Session hat <= 15 Min. TTL und wird per
POST /api/auth/logout + DB-Delete sofort mit 401-Verifikation widerrufen.
"""

from __future__ import annotations

import argparse
import json
import os
import secrets
import shutil
import sys
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

MAGNET_XS_AGENCY_ID = "9fd883a8-49ff-4d39-9697-1d6bdd0771c2"
ALLOWED_QA_SITE = "sandbox-fastsite-qa"
OTHER_SANDBOX_SITE = "sandbox-fastsite-qa-other"
ALLOWED_SANDBOX_SITES = (ALLOWED_QA_SITE, OTHER_SANDBOX_SITE)
QA_FULL_EMAIL = "qa-fastsite-full@magnet-xs.ch"
QA_LIGHT_EMAIL = "qa-fastsite-light@magnet-xs.ch"
ALLOWED_QA_EMAILS = frozenset({QA_FULL_EMAIL, QA_LIGHT_EMAIL})
QA_ACCOUNT_SPECS = (
    {"key": "full", "email": QA_FULL_EMAIL, "cockpit_mode_lock": "full"},
    {"key": "light", "email": QA_LIGHT_EMAIL, "cockpit_mode_lock": "light"},
)
PUBLISHER_BASE = os.environ.get("FASTSITE_PUBLISHER_BASE", "http://127.0.0.1:5056").rstrip("/")
HTTP_TIMEOUT_SEC = 5
SESSION_TTL_MINUTES = 15

AUTH_SCRIPTS_DIR = Path("/home/brainuser/workspaces/Marketing-Hiltbrand-Pro0409/scripts")
ACP_ENV_PATH = Path("/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/.env")
FASTSITE_ENV_PATH = Path("/home/brainuser/.config/acp/fastsite.env")


def _load_env_file(path: Path) -> None:
    if not path.is_file():
        return
    for raw in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        ln = raw.strip()
        if not ln or ln.startswith("#") or "=" not in ln:
            continue
        k, v = ln.split("=", 1)
        k = k.strip()
        v = v.strip().strip('"').strip("'")
        if k and k not in os.environ:
            os.environ[k] = v


_load_env_file(FASTSITE_ENV_PATH)
_load_env_file(ACP_ENV_PATH)

if str(AUTH_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(AUTH_SCRIPTS_DIR))

import webpilot_auth  # noqa: E402

SUPABASE_URL = webpilot_auth.SUPABASE_URL.rstrip("/")
SUPABASE_SERVICE_KEY = webpilot_auth.SUPABASE_SERVICE_KEY


def _sb_headers(prefer: str | None = None) -> dict[str, str]:
    h = {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
        "Content-Type": "application/json",
    }
    if prefer:
        h["Prefer"] = prefer
    return h


def _assert_allowed_email(email: str) -> str:
    norm = str(email or "").strip().lower()
    if norm not in ALLOWED_QA_EMAILS:
        raise RuntimeError(f"QA_ALLOWLIST_BLOCKED: E-Mail '{norm}' ist nicht in ALLOWED_QA_EMAILS.")
    return norm


def _find_auth_user_by_email(email: str) -> dict | None:
    norm = _assert_allowed_email(email)
    page = 1
    while page <= 10:
        r = requests.get(
            f"{SUPABASE_URL}/auth/v1/admin/users",
            headers=_sb_headers(),
            params={"page": page, "per_page": 200},
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r.ok:
            raise RuntimeError(f"Auth admin user lookup HTTP {r.status_code}: {r.text[:200]}")
        payload = r.json()
        users = payload.get("users") if isinstance(payload, dict) else payload
        if not users:
            return None
        for u in users:
            if str(u.get("email") or "").strip().lower() == norm:
                return u
        if len(users) < 200:
            return None
        page += 1
    return None


def _ensure_auth_user(email: str) -> str:
    norm = _assert_allowed_email(email)
    existing = _find_auth_user_by_email(norm)
    if existing and existing.get("id"):
        return str(existing["id"])
    rand_pw = secrets.token_urlsafe(48)
    r = requests.post(
        f"{SUPABASE_URL}/auth/v1/admin/users",
        headers=_sb_headers(),
        json={
            "email": norm,
            "password": rand_pw,
            "email_confirm": True,
            "user_metadata": {"fastsite_qa_internal": True},
        },
        timeout=HTTP_TIMEOUT_SEC,
    )
    if not r.ok:
        raise RuntimeError(f"Auth admin user create HTTP {r.status_code} fuer {norm}: {r.text[:200]}")
    created = r.json()
    uid = created.get("id") or (created.get("user") or {}).get("id")
    if not uid:
        raise RuntimeError(f"Auth admin user create lieferte keine ID fuer {norm}")
    return str(uid)


def _ensure_sandbox_sites() -> None:
    for slug, disp in (
        (ALLOWED_QA_SITE, "FastSite QA Sandbox"),
        (OTHER_SANDBOX_SITE, "FastSite QA Sandbox (Cross-Tenant Guard)"),
    ):
        r_get = requests.get(
            f"{SUPABASE_URL}/rest/v1/webpilot_sites",
            headers=_sb_headers(),
            params={"slug": f"eq.{slug}", "select": "slug,agency_id,cockpit_mode,is_active,google_reviews_enabled"},
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_get.ok:
            raise RuntimeError(f"webpilot_sites lookup HTTP {r_get.status_code}: {r_get.text[:200]}")
        rows = r_get.json() or []
        if rows:
            existing = rows[0]
            if str(existing.get("agency_id") or "") != MAGNET_XS_AGENCY_ID:
                raise RuntimeError(
                    f"SITE_OWNERSHIP_CONFLICT: '{slug}' gehoert bereits zu fremder agency_id {existing.get('agency_id')}"
                )
            r_patch = requests.patch(
                f"{SUPABASE_URL}/rest/v1/webpilot_sites",
                headers=_sb_headers("return=minimal"),
                params={"slug": f"eq.{slug}"},
                json={
                    "display_name": disp,
                    "cockpit_mode": "full",
                    "is_active": True,
                    "variant_group": slug,
                    "variant_status": "active_favorite",
                    "staff_visible": True,
                    "google_reviews_enabled": False,
                },
                timeout=HTTP_TIMEOUT_SEC,
            )
            if not r_patch.ok:
                raise RuntimeError(f"webpilot_sites patch HTTP {r_patch.status_code}: {r_patch.text[:200]}")
        else:
            r_ins = requests.post(
                f"{SUPABASE_URL}/rest/v1/webpilot_sites",
                headers=_sb_headers("return=minimal"),
                json={
                    "slug": slug,
                    "display_name": disp,
                    "agency_id": MAGNET_XS_AGENCY_ID,
                    "cockpit_mode": "full",
                    "is_active": True,
                    "variant_group": slug,
                    "variant_status": "active_favorite",
                    "staff_visible": True,
                    "google_reviews_enabled": False,
                },
                timeout=HTTP_TIMEOUT_SEC,
            )
            if not r_ins.ok:
                raise RuntimeError(f"webpilot_sites insert HTTP {r_ins.status_code}: {r_ins.text[:200]}")


def _ensure_membership_and_site_grant(user_id: str, email: str, cockpit_mode_lock: str) -> str:
    norm = _assert_allowed_email(email)
    r_m = requests.get(
        f"{SUPABASE_URL}/rest/v1/webpilot_memberships",
        headers=_sb_headers(),
        params={
            "user_id": f"eq.{user_id}",
            "select": "id,role,agency_id,site_slug,site_access_scope,cockpit_mode_lock,can_create_jobs,is_active",
        },
        timeout=HTTP_TIMEOUT_SEC,
    )
    if not r_m.ok:
        raise RuntimeError(f"webpilot_memberships lookup HTTP {r_m.status_code}: {r_m.text[:200]}")
    m_rows = r_m.json() or []
    if len(m_rows) > 1:
        raise RuntimeError(f"QA_MEMBERSHIP_ANOMALY: {norm} hat {len(m_rows)} Memberships statt max 1.")
    if m_rows:
        row = m_rows[0]
        if str(row.get("agency_id") or "") != MAGNET_XS_AGENCY_ID or row.get("role") != "agency_staff":
            raise RuntimeError(f"QA_MEMBERSHIP_CONFLICT: {norm} hat unerwartete Rolle/Agency: {row}")
        mem_id = str(row["id"])
        r_upd = requests.patch(
            f"{SUPABASE_URL}/rest/v1/webpilot_memberships",
            headers=_sb_headers("return=minimal"),
            params={"id": f"eq.{mem_id}"},
            json={
                "user_email": norm,
                "site_access_scope": "selected",
                "can_create_jobs": False,
                "cockpit_mode_lock": cockpit_mode_lock,
                "is_active": True,
                "revoked_at": None,
            },
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_upd.ok:
            raise RuntimeError(f"webpilot_memberships patch HTTP {r_upd.status_code}: {r_upd.text[:200]}")
    else:
        r_ins = requests.post(
            f"{SUPABASE_URL}/rest/v1/webpilot_memberships",
            headers=_sb_headers("return=representation"),
            json={
                "user_id": user_id,
                "user_email": norm,
                "role": "agency_staff",
                "agency_id": MAGNET_XS_AGENCY_ID,
                "site_slug": None,
                "is_active": True,
                "can_create_jobs": False,
                "site_access_scope": "selected",
                "cockpit_mode_lock": cockpit_mode_lock,
            },
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_ins.ok:
            raise RuntimeError(f"webpilot_memberships insert HTTP {r_ins.status_code}: {r_ins.text[:200]}")
        mem_id = str((r_ins.json() or [{}])[0].get("id") or "")
        if not mem_id:
            raise RuntimeError(f"webpilot_memberships insert lieferte keine ID fuer {norm}")

    r_ms = requests.get(
        f"{SUPABASE_URL}/rest/v1/webpilot_membership_sites",
        headers=_sb_headers(),
        params={"membership_id": f"eq.{mem_id}", "select": "site_slug"},
        timeout=HTTP_TIMEOUT_SEC,
    )
    if not r_ms.ok:
        raise RuntimeError(f"webpilot_membership_sites lookup HTTP {r_ms.status_code}: {r_ms.text[:200]}")
    existing_slugs = {str(x.get("site_slug") or "") for x in (r_ms.json() or [])}
    extra_slugs = existing_slugs - {ALLOWED_QA_SITE}
    if extra_slugs:
        raise RuntimeError(f"QA_TENANCY_BREACH: {norm} hat unerlaubte Site-Grants: {sorted(extra_slugs)}")
    if ALLOWED_QA_SITE not in existing_slugs:
        r_grant = requests.post(
            f"{SUPABASE_URL}/rest/v1/webpilot_membership_sites",
            headers=_sb_headers("return=minimal"),
            json={"membership_id": mem_id, "site_slug": ALLOWED_QA_SITE},
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_grant.ok:
            raise RuntimeError(f"webpilot_membership_sites insert HTTP {r_grant.status_code}: {r_grant.text[:200]}")
    return mem_id


def cmd_ensure_accounts() -> dict:
    _ensure_sandbox_sites()
    accounts = {}
    for spec in QA_ACCOUNT_SPECS:
        uid = _ensure_auth_user(spec["email"])
        mem_id = _ensure_membership_and_site_grant(uid, spec["email"], spec["cockpit_mode_lock"])
        accounts[spec["key"]] = {
            "email": spec["email"],
            "user_id": uid,
            "membership_id": mem_id,
            "cockpit_mode_lock": spec["cockpit_mode_lock"],
            "site_slug": ALLOWED_QA_SITE,
        }
    return {"ok": True, "sites": list(ALLOWED_SANDBOX_SITES), "accounts": accounts}


def _verify_live_qa_scope(email: str, expected_mode_lock: str) -> dict:
    norm = _assert_allowed_email(email)
    r_m = requests.get(
        f"{SUPABASE_URL}/rest/v1/webpilot_memberships",
        headers=_sb_headers(),
        params={
            "user_email": f"eq.{norm}",
            "is_active": "eq.true",
            "select": "id,user_id,user_email,role,agency_id,site_access_scope,cockpit_mode_lock,can_create_jobs",
        },
        timeout=HTTP_TIMEOUT_SEC,
    )
    if not r_m.ok:
        raise RuntimeError(f"Scope check HTTP {r_m.status_code}: {r_m.text[:200]}")
    rows = r_m.json() or []
    if len(rows) != 1:
        raise RuntimeError(f"QA_SCOPE_FAIL: erwartet genau 1 aktive Membership fuer {norm}, fand {len(rows)}")
    mem = rows[0]
    if (
        mem.get("role") != "agency_staff"
        or str(mem.get("agency_id") or "") != MAGNET_XS_AGENCY_ID
        or mem.get("site_access_scope") != "selected"
        or mem.get("cockpit_mode_lock") != expected_mode_lock
        or mem.get("can_create_jobs") is not False
    ):
        raise RuntimeError(f"QA_SCOPE_MISMATCH fuer {norm}: {mem}")

    r_ms = requests.get(
        f"{SUPABASE_URL}/rest/v1/webpilot_membership_sites",
        headers=_sb_headers(),
        params={"membership_id": f"eq.{mem['id']}", "select": "site_slug"},
        timeout=HTTP_TIMEOUT_SEC,
    )
    if not r_ms.ok:
        raise RuntimeError(f"Site-Grant check HTTP {r_ms.status_code}")
    slugs = {str(x.get("site_slug") or "") for x in (r_ms.json() or [])}
    if slugs != {ALLOWED_QA_SITE}:
        raise RuntimeError(f"QA_SITE_GRANT_MISMATCH fuer {norm}: {sorted(slugs)}")
    return mem


def cmd_purge_qa_sessions() -> dict:
    deleted_counts = {}
    for email in sorted(ALLOWED_QA_EMAILS):
        r = requests.delete(
            f"{SUPABASE_URL}/rest/v1/webpilot_sessions",
            headers=_sb_headers("return=representation"),
            params={"user_email": f"eq.{email}"},
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r.ok:
            raise RuntimeError(f"Purge sessions HTTP {r.status_code} fuer {email}: {r.text[:200]}")
        deleted_counts[email] = len(r.json() or [])
    return {"ok": True, "purged": deleted_counts}


def cmd_mint(out_path: str | None = None) -> dict:
    cmd_purge_qa_sessions()
    result = {}
    now_dt = datetime.now(timezone.utc)
    exp_dt = now_dt + timedelta(minutes=SESSION_TTL_MINUTES)
    now_ts = int(now_dt.timestamp())
    exp_ts = int(exp_dt.timestamp())
    assert 60 <= (exp_ts - now_ts) <= 960, f"Ungueltige TTL: {exp_ts - now_ts}s"

    for spec in QA_ACCOUNT_SPECS:
        mem = _verify_live_qa_scope(spec["email"], spec["cockpit_mode_lock"])
        sess_id = str(webpilot_auth.uuid.uuid4())
        row = {
            "id": sess_id,
            "user_id": str(mem["user_id"]),
            "user_email": spec["email"],
            "auth_method": "totp",
            "ttl_days": 0,
            "user_agent": "FastSite-QA-Matrix/1.0",
            "device_label": "FastSite QA Matrix",
            "last_seen_at": now_dt.isoformat(),
            "expires_at": exp_dt.isoformat(),
        }
        r_ins = requests.post(
            f"{SUPABASE_URL}/rest/v1/webpilot_sessions",
            headers=_sb_headers("return=representation"),
            json=row,
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_ins.ok:
            raise RuntimeError(f"webpilot_sessions insert HTTP {r_ins.status_code}: {r_ins.text[:200]}")

        tok_payload = {
            "sub": str(mem["user_id"]),
            "email": spec["email"],
            "aal": "aal2",
            "jti": sess_id,
            "am": "totp",
            "ttl_days": 0,
            "iat": now_ts,
            "exp": exp_ts,
        }
        cookie_val = webpilot_auth.sign_session_token(tok_payload)
        result[spec["key"]] = {
            "session_id": sess_id,
            "user_id": str(mem["user_id"]),
            "email": spec["email"],
            "mode_lock": spec["cockpit_mode_lock"],
            "expires_at": exp_dt.isoformat(),
            "cookie": cookie_val,
        }

    payload = {"ok": True, "sessions": result}
    if out_path:
        out_p = Path(out_path)
        out_p.parent.mkdir(parents=True, exist_ok=True)
        out_p.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        os.chmod(out_p, 0o600)
    return payload


def cmd_revoke(sessions_file: str) -> dict:
    sf = Path(sessions_file)
    if not sf.is_file():
        return {"ok": True, "skipped": "no_sessions_file"}
    data = json.loads(sf.read_text(encoding="utf-8"))
    sessions = data.get("sessions") or {}
    verified = {}
    for key, info in sessions.items():
        email = _assert_allowed_email(str(info.get("email") or ""))
        sid = str(info.get("session_id") or "").strip()
        cookie_val = str(info.get("cookie") or "").strip()
        if cookie_val:
            r_lo = requests.post(
                f"{PUBLISHER_BASE}/api/auth/logout",
                headers={"Cookie": f"wp_session={cookie_val}"},
                timeout=HTTP_TIMEOUT_SEC,
            )
            if r_lo.status_code != 200:
                raise RuntimeError(f"Logout fehlgeschlagen ({key}): HTTP {r_lo.status_code}")
        if sid:
            r_del = requests.delete(
                f"{SUPABASE_URL}/rest/v1/webpilot_sessions",
                headers=_sb_headers("return=minimal"),
                params={"id": f"eq.{sid}", "user_email": f"eq.{email}"},
                timeout=HTTP_TIMEOUT_SEC,
            )
            if not r_del.ok:
                raise RuntimeError(f"Session delete HTTP {r_del.status_code} ({key}): {r_del.text[:200]}")
        if cookie_val:
            r_me = requests.get(
                f"{PUBLISHER_BASE}/api/auth/me",
                headers={"Cookie": f"wp_session={cookie_val}"},
                timeout=HTTP_TIMEOUT_SEC,
            )
            if r_me.status_code != 401:
                raise RuntimeError(f"REVOKE_VERIFICATION_FAILED ({key}): erwartete HTTP 401, erhielt {r_me.status_code}")
        verified[key] = {"revoked": True, "me_status_after_revoke": 401}
    return {"ok": True, "verified": verified}


def cmd_teardown_accounts(confirm_flag: bool) -> dict:
    if not confirm_flag:
        raise RuntimeError("TEARDOWN_BLOCKED: --confirm-teardown-qa-only erforderlich.")
    log_actions = []
    cmd_purge_qa_sessions()
    log_actions.append("purged_qa_sessions")

    for email in sorted(ALLOWED_QA_EMAILS):
        _assert_allowed_email(email)
        r_m = requests.get(
            f"{SUPABASE_URL}/rest/v1/webpilot_memberships",
            headers=_sb_headers(),
            params={"user_email": f"eq.{email}", "select": "id,user_id,role,agency_id"},
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_m.ok:
            raise RuntimeError(f"Teardown lookup HTTP {r_m.status_code}")
        for mem in (r_m.json() or []):
            if str(mem.get("agency_id") or "") != MAGNET_XS_AGENCY_ID or mem.get("role") != "agency_staff":
                raise RuntimeError(f"TEARDOWN_ABORT: Unerwartete Membership fuer {email}: {mem}")
            r_ms = requests.get(
                f"{SUPABASE_URL}/rest/v1/webpilot_membership_sites",
                headers=_sb_headers(),
                params={"membership_id": f"eq.{mem['id']}", "select": "site_slug"},
                timeout=HTTP_TIMEOUT_SEC,
            )
            if not r_ms.ok:
                raise RuntimeError(f"Teardown site-grant lookup HTTP {r_ms.status_code}")
            grants = {str(x.get("site_slug") or "") for x in (r_ms.json() or [])}
            non_sb = grants - set(ALLOWED_SANDBOX_SITES)
            if non_sb:
                raise RuntimeError(f"TEARDOWN_ABORT: {email} hat Nicht-Sandbox-Grants: {sorted(non_sb)}")
            requests.delete(
                f"{SUPABASE_URL}/rest/v1/webpilot_membership_sites",
                headers=_sb_headers("return=minimal"),
                params={"membership_id": f"eq.{mem['id']}"},
                timeout=HTTP_TIMEOUT_SEC,
            )
            requests.delete(
                f"{SUPABASE_URL}/rest/v1/webpilot_memberships",
                headers=_sb_headers("return=minimal"),
                params={"id": f"eq.{mem['id']}"},
                timeout=HTTP_TIMEOUT_SEC,
            )
            log_actions.append(f"deleted_membership:{email}")

        u = _find_auth_user_by_email(email)
        if u and u.get("id"):
            r_du = requests.delete(
                f"{SUPABASE_URL}/auth/v1/admin/users/{u['id']}",
                headers=_sb_headers(),
                timeout=HTTP_TIMEOUT_SEC,
            )
            if not r_du.ok:
                raise RuntimeError(f"Auth user delete HTTP {r_du.status_code} fuer {email}: {r_du.text[:200]}")
            log_actions.append(f"deleted_auth_user:{email}")

    for slug in ALLOWED_SANDBOX_SITES:
        r_ds = requests.delete(
            f"{SUPABASE_URL}/rest/v1/webpilot_sites",
            headers=_sb_headers("return=minimal"),
            params={"slug": f"eq.{slug}", "agency_id": f"eq.{MAGNET_XS_AGENCY_ID}"},
            timeout=HTTP_TIMEOUT_SEC,
        )
        if not r_ds.ok:
            raise RuntimeError(f"Site delete HTTP {r_ds.status_code} fuer {slug}")
        log_actions.append(f"deleted_site:{slug}")

    return {"ok": True, "actions": log_actions}


def main() -> int:
    parser = argparse.ArgumentParser(description="FastSite QA Auth & Provisioning Helper")
    parser.add_argument("--ensure-accounts", action="store_true")
    parser.add_argument("--purge-qa-sessions", action="store_true")
    parser.add_argument("--mint", action="store_true")
    parser.add_argument("--out", help="Optionaler JSON-Ausgabepfad (chmod 0600) fuer --mint")
    parser.add_argument("--revoke", action="store_true")
    parser.add_argument("--sessions-file", help="Pfad zur JSON-Datei aus --mint --out")
    parser.add_argument("--teardown-accounts", action="store_true")
    parser.add_argument("--confirm-teardown-qa-only", action="store_true")
    args = parser.parse_args()

    if args.ensure_accounts:
        print(json.dumps(cmd_ensure_accounts(), ensure_ascii=False))
        return 0
    if args.purge_qa_sessions:
        print(json.dumps(cmd_purge_qa_sessions(), ensure_ascii=False))
        return 0
    if args.mint:
        res = cmd_mint(out_path=args.out)
        if args.out:
            # Niemals Cookie-Werte ins Stdout/Log drucken wenn --out gesetzt ist
            safe_summary = {
                "ok": True,
                "out": args.out,
                "keys": {k: {"session_id": v["session_id"], "email": v["email"], "mode_lock": v["mode_lock"]} for k, v in res["sessions"].items()},
            }
            print(json.dumps(safe_summary, ensure_ascii=False))
        else:
            print(json.dumps(res, ensure_ascii=False))
        return 0
    if args.revoke:
        if not args.sessions_file:
            print("ERROR: --sessions-file erforderlich", file=sys.stderr)
            return 2
        print(json.dumps(cmd_revoke(args.sessions_file), ensure_ascii=False))
        return 0
    if args.teardown_accounts:
        print(json.dumps(cmd_teardown_accounts(args.confirm_teardown_qa_only), ensure_ascii=False))
        return 0
    parser.print_help()
    return 2


if __name__ == "__main__":
    sys.exit(main())
