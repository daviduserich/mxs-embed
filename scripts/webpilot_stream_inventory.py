#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
webpilot_stream_inventory.py – Inventar-, Origin-Sync- & Controlling-CLI fuer Cloudflare Stream (Pro0416).
========================================================================================================
Modi:
  --usage                             Gruppierte Nutzung pro Creator/Mandant (Default)
  --client <slug>                     Detailansicht eines einzelnen Mandanten
  --sync-origins --client <slug>      Synchronisiert allowedOrigins aller Videos dieses Mandanten
  --rename-creator <alt> <neu> --confirm
                                      Benennt Creator sicher um (Manifest + Registry-Doppelcheck)
  --cleanup-client <slug> --confirm   Loescht alle Videos eines Mandanten (Manifest + 2. Voll-Scan)
  --janitor                           Bereinigt verwaiste pendingupload-Videos (> 120 Min.)
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import tempfile
import time
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

import requests

EMBED_DIR = Path(__file__).resolve().parents[1]
STREAM_ENV_PATH = Path("/home/brainuser/.config/webpilot-stream.env")
STREAM_CREATORS_PATH = Path("/home/brainuser/.config/webpilot-stream-creators.json")
STREAM_PENDING_PATH = Path("/home/brainuser/.config/webpilot-stream-pending.json")
MANIFEST_DIR = Path("/home/brainuser/.acp-incident-backups/stream-manifests")

CREATOR_RE = re.compile(r"^wp-[a-z0-9_-]+$")
ALLOWED_ORIGIN_HOST_RE = re.compile(r"^[a-z0-9.-]+\.[a-z]{2,}$")
REQUEST_TIMEOUT = (5, 20)
MAX_PAGES = 50
LIST_DEADLINE_SEC = 60.0
JANITOR_MAX_AGE_SEC = 120 * 60


def load_stream_config() -> dict:
    vals = {
        "CLOUDFLARE_ACCOUNT_ID": (os.environ.get("CLOUDFLARE_ACCOUNT_ID") or "").strip(),
        "CLOUDFLARE_STREAM_API_TOKEN": (os.environ.get("CLOUDFLARE_STREAM_API_TOKEN") or "").strip(),
        "CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN": (os.environ.get("CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN") or "").strip(),
    }
    if STREAM_ENV_PATH.is_file():
        for raw_ln in STREAM_ENV_PATH.read_text(encoding="utf-8", errors="ignore").splitlines():
            ln = raw_ln.strip()
            if not ln or ln.startswith("#") or "=" not in ln:
                continue
            k, v = ln.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k in vals and not vals[k]:
                vals[k] = v

    acct = vals["CLOUDFLARE_ACCOUNT_ID"]
    tok = vals["CLOUDFLARE_STREAM_API_TOKEN"]
    sub = vals["CLOUDFLARE_STREAM_CUSTOMER_SUBDOMAIN"].rstrip("/")
    if not acct or not tok or not sub:
        raise RuntimeError("Cloudflare Stream Config fehlt oder ist unvollstaendig.")
    return {"account_id": acct, "api_token": tok, "customer_subdomain": sub}


def cf_request(cfg: dict, method: str, path: str, params: dict = None, json_body: dict = None):
    url = f"https://api.cloudflare.com/client/v4/accounts/{cfg['account_id']}{path}"
    headers = {
        "Authorization": f"Bearer {cfg['api_token']}",
        "Content-Type": "application/json",
    }
    resp = requests.request(
        method=method.upper(),
        url=url,
        headers=headers,
        params=params,
        json=json_body,
        timeout=REQUEST_TIMEOUT,
    )
    if resp.status_code == 404:
        return None
    if resp.status_code == 429 or resp.status_code >= 500:
        raise RuntimeError(f"Cloudflare API HTTP {resp.status_code} bei {method.upper()} {path}")
    if resp.ok and (not resp.text or not resp.text.strip()):
        return None
    data = resp.json()
    if not resp.ok or not data.get("success", False):
        raise RuntimeError(f"Cloudflare API Fehler (HTTP {resp.status_code}) bei {method.upper()} {path}")
    return data.get("result")


def list_all_videos(cfg: dict, creator: str | None = None) -> list[dict]:
    started = time.monotonic()
    page_limit = 100
    cursor_end = None
    seen_uids: set[str] = set()
    videos: list[dict] = []

    for page_idx in range(MAX_PAGES):
        if (time.monotonic() - started) > LIST_DEADLINE_SEC:
            raise RuntimeError("Zeitbudget beim Stream-Listing ueberschritten.")
        params = {"limit": page_limit}
        if creator:
            params["creator"] = creator
        if cursor_end:
            params["end"] = cursor_end
        batch = cf_request(cfg, "GET", "/stream", params=params)
        if not isinstance(batch, list):
            break
        for v in batch:
            if not isinstance(v, dict):
                continue
            uid = str(v.get("uid") or "").strip()
            if not uid or uid in seen_uids:
                continue
            if creator and v.get("creator") != creator:
                continue
            seen_uids.add(uid)
            videos.append(v)
        if len(batch) < page_limit:
            break
        next_end = batch[-1].get("created")
        if not next_end or next_end == cursor_end:
            break
        cursor_end = next_end
        if page_idx == MAX_PAGES - 1:
            raise RuntimeError("Seitenbudget beim Stream-Listing ueberschritten.")
    return videos


def resolve_client_dir(raw_slug: str) -> tuple[Path, str]:
    s = re.sub(r"[^a-z0-9_-]", "", str(raw_slug or "").strip().lower())
    if not s:
        raise RuntimeError("Ungueltiger Mandanten-Slug.")
    for cand in (s, f"preview-{s}"):
        d = EMBED_DIR / cand
        if d.is_dir():
            return d, cand
    return EMBED_DIR / s, s


def load_creator_registry() -> dict[str, str]:
    if not STREAM_CREATORS_PATH.is_file():
        return {}
    reg = json.loads(STREAM_CREATORS_PATH.read_text(encoding="utf-8"))
    if not isinstance(reg, dict):
        raise RuntimeError("Creator-Registry hat ungueltiges Format.")
    return {str(k).strip().lower(): str(v).strip() for k, v in reg.items()}


def creator_for_slug(canonical_slug: str) -> str:
    reg = load_creator_registry()
    creator = reg.get(canonical_slug, f"wp-{canonical_slug}")
    if len(creator) > 64 or not CREATOR_RE.match(creator):
        raise RuntimeError(f"Ungueltiger Creator-Name: {creator}")
    return creator


def allowed_origins_for_client(client_dir: Path) -> list[str]:
    origins = ["vorschau.fastsite.ch", "vorschau.magnet-xs.ch", "embed.magnet-xs.ch"]
    comp_file = client_dir / "company.json"
    if comp_file.is_file():
        try:
            comp = json.loads(comp_file.read_text(encoding="utf-8"))
            raw_web = str((comp or {}).get("website") or "").strip()
            if raw_web:
                if "://" not in raw_web:
                    raw_web = "https://" + raw_web
                host = (urlparse(raw_web).hostname or "").strip().lower().rstrip(".")
                if host and "*" not in host and ALLOWED_ORIGIN_HOST_RE.match(host) and not host.endswith(".pages.dev"):
                    if host.startswith("www."):
                        bare = host[4:]
                        for h in (host, bare):
                            if h and ALLOWED_ORIGIN_HOST_RE.match(h) and h not in origins:
                                origins.append(h)
                    else:
                        for h in (host, f"www.{host}"):
                            if h not in origins:
                                origins.append(h)
        except Exception:
            pass
    return origins


def write_manifest(prefix: str, payload: dict) -> Path:
    MANIFEST_DIR.mkdir(parents=True, exist_ok=True)
    os.chmod(MANIFEST_DIR, 0o700)
    ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    out_path = MANIFEST_DIR / f"{prefix}_{ts}.json"
    fd, tmp_name = tempfile.mkstemp(prefix=".manifest_", dir=str(MANIFEST_DIR))
    os.chmod(tmp_name, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as fh:
        json.dump(payload, fh, indent=2, ensure_ascii=False)
    os.replace(tmp_name, out_path)
    os.chmod(out_path, 0o600)
    return out_path


def parse_iso_ts(val: str) -> float:
    if not val:
        return 0.0
    try:
        return datetime.fromisoformat(str(val).replace("Z", "+00:00")).timestamp()
    except Exception:
        return 0.0


def cmd_usage(cfg: dict) -> int:
    videos = list_all_videos(cfg)
    grouped: dict[str, list[dict]] = defaultdict(list)
    for v in videos:
        key = str(v.get("creator") or "(ohne creator / ACP-MXS Altbestand)")
        grouped[key].append(v)

    summary = []
    for key in sorted(grouped.keys()):
        items = grouped[key]
        total_sec = sum(max(0.0, float(x.get("duration") or 0.0)) for x in items)
        total_mb = sum(int(x.get("size") or 0) for x in items) / (1024 * 1024)
        pending = sum(1 for x in items if str((x.get("status") or {}).get("state") or "").lower() == "pendingupload")
        summary.append({
            "creator": key,
            "count": len(items),
            "pendingupload": pending,
            "minutes": round(total_sec / 60.0, 2),
            "size_mb": round(total_mb, 2),
        })
    print(json.dumps({"ok": True, "total_videos": len(videos), "groups": summary}, indent=2, ensure_ascii=False))
    return 0


def cmd_client(cfg: dict, slug: str) -> int:
    client_dir, canonical_slug = resolve_client_dir(slug)
    creator = creator_for_slug(canonical_slug)
    videos = list_all_videos(cfg, creator=creator)
    rows = []
    for v in videos:
        meta = v.get("meta") if isinstance(v.get("meta"), dict) else {}
        rows.append({
            "uid": v.get("uid"),
            "name": meta.get("name"),
            "state": (v.get("status") or {}).get("state"),
            "duration": v.get("duration"),
            "size_mb": round(int(v.get("size") or 0) / (1024 * 1024), 2),
            "allowedOrigins": v.get("allowedOrigins") or [],
            "created": v.get("created"),
        })
    print(json.dumps({
        "ok": True,
        "client": canonical_slug,
        "creator": creator,
        "expected_origins": allowed_origins_for_client(client_dir),
        "count": len(rows),
        "videos": rows,
    }, indent=2, ensure_ascii=False))
    return 0


def cmd_sync_origins(cfg: dict, slug: str) -> int:
    client_dir, canonical_slug = resolve_client_dir(slug)
    creator = creator_for_slug(canonical_slug)
    origins = allowed_origins_for_client(client_dir)
    videos = list_all_videos(cfg, creator=creator)
    updated = []
    for v in videos:
        uid = v.get("uid")
        if not uid:
            continue
        cur = list(v.get("allowedOrigins") or [])
        if cur != origins:
            cf_request(cfg, "POST", f"/stream/{uid}", json_body={"allowedOrigins": origins})
            updated.append(uid)
    print(json.dumps({
        "ok": True,
        "client": canonical_slug,
        "creator": creator,
        "allowed_origins": origins,
        "checked": len(videos),
        "updated": len(updated),
        "updated_uids": updated,
    }, indent=2, ensure_ascii=False))
    return 0


def cmd_rename_creator(cfg: dict, old_creator: str, new_creator: str, confirm: bool) -> int:
    if not confirm:
        print("Abgebrochen: --rename-creator erfordert zwingend --confirm.", file=sys.stderr)
        return 2
    if not CREATOR_RE.match(old_creator) or not CREATOR_RE.match(new_creator) or len(new_creator) > 64:
        print("Ungueltiger Creator-Name (erwartet ^wp-[a-z0-9_-]+$, max 64 Zeichen).", file=sys.stderr)
        return 2
    reg = load_creator_registry()
    old_holders = [k for k, v in reg.items() if v == old_creator]
    if len(old_holders) > 1:
        print(f"Abgebrochen: Mehrfachzuordnung in Creator-Registry fuer {old_creator}: {old_holders}", file=sys.stderr)
        return 2
    new_holders = [k for k, v in reg.items() if v == new_creator]
    if new_holders and new_holders != old_holders:
        print(f"Abgebrochen: Ziel-Creator {new_creator} bereits belegt durch {new_holders}", file=sys.stderr)
        return 2

    videos = list_all_videos(cfg, creator=old_creator)
    manifest_path = write_manifest(
        f"rename_{old_creator}_to_{new_creator}",
        {"old_creator": old_creator, "new_creator": new_creator, "uids": [v.get("uid") for v in videos]},
    )
    migrated = []
    for v in videos:
        uid = v.get("uid")
        if not uid:
            continue
        cf_request(cfg, "POST", f"/stream/{uid}", json_body={"creator": new_creator})
        migrated.append(uid)
    print(json.dumps({
        "ok": True,
        "old_creator": old_creator,
        "new_creator": new_creator,
        "manifest": str(manifest_path),
        "migrated_count": len(migrated),
    }, indent=2, ensure_ascii=False))
    return 0


def cmd_cleanup_client(cfg: dict, slug: str, confirm: bool) -> int:
    if not confirm:
        print("Abgebrochen: --cleanup-client erfordert zwingend --confirm.", file=sys.stderr)
        return 2
    _, canonical_slug = resolve_client_dir(slug)
    creator = creator_for_slug(canonical_slug)
    videos = list_all_videos(cfg, creator=creator)
    manifest_path = write_manifest(
        f"cleanup_{canonical_slug}",
        {
            "client": canonical_slug,
            "creator": creator,
            "videos": [{"uid": v.get("uid"), "name": (v.get("meta") or {}).get("name"), "created": v.get("created")} for v in videos],
        },
    )
    deleted = []
    for v in videos:
        uid = v.get("uid")
        if not uid:
            continue
        cf_request(cfg, "DELETE", f"/stream/{uid}")
        deleted.append(uid)

    remaining = list_all_videos(cfg, creator=creator)
    print(json.dumps({
        "ok": len(remaining) == 0,
        "client": canonical_slug,
        "creator": creator,
        "manifest": str(manifest_path),
        "deleted_count": len(deleted),
        "verified_remaining": len(remaining),
    }, indent=2, ensure_ascii=False))
    return 0 if len(remaining) == 0 else 1


def cmd_janitor(cfg: dict) -> int:
    now_ts = time.time()
    pending_reg = {}
    if STREAM_PENDING_PATH.is_file():
        try:
            pending_reg = json.loads(STREAM_PENDING_PATH.read_text(encoding="utf-8"))
        except Exception:
            pending_reg = {}

    videos = list_all_videos(cfg)
    deleted = []
    skipped_unscoped = 0
    for v in videos:
        creator = str(v.get("creator") or "")
        if not creator.startswith("wp-"):
            skipped_unscoped += 1
            continue
        state = str((v.get("status") or {}).get("state") or "").lower()
        if state != "pendingupload":
            continue
        uid = str(v.get("uid") or "")
        reg_ts = float(((pending_reg.get(creator) or {}).get(uid) or {}).get("created_at") or 0.0)
        created_ts = reg_ts or parse_iso_ts(v.get("created"))
        if created_ts > 0 and (now_ts - created_ts) > JANITOR_MAX_AGE_SEC:
            cf_request(cfg, "DELETE", f"/stream/{uid}")
            deleted.append({"uid": uid, "creator": creator, "age_min": round((now_ts - created_ts) / 60.0, 1)})
            if creator in pending_reg and isinstance(pending_reg[creator], dict):
                pending_reg[creator].pop(uid, None)
                if not pending_reg[creator]:
                    pending_reg.pop(creator, None)

    if deleted and STREAM_PENDING_PATH.parent.is_dir():
        fd, tmp_name = tempfile.mkstemp(prefix=".pending_", dir=str(STREAM_PENDING_PATH.parent))
        os.chmod(tmp_name, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(pending_reg, fh, indent=2, ensure_ascii=False)
        os.replace(tmp_name, STREAM_PENDING_PATH)
        os.chmod(STREAM_PENDING_PATH, 0o600)

    print(json.dumps({
        "ok": True,
        "deleted_count": len(deleted),
        "deleted": deleted,
        "skipped_non_webpilot": skipped_unscoped,
    }, indent=2, ensure_ascii=False))
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="FastSite Cloudflare Stream Inventar- & Controlling-CLI")
    parser.add_argument("--usage", action="store_true", help="Gruppierte Nutzung pro Creator (Default)")
    parser.add_argument("--client", type=str, help="Mandanten-Slug (z. B. preview-autohauser)")
    parser.add_argument("--sync-origins", action="store_true", help="Synchronisiert allowedOrigins fuer --client")
    parser.add_argument("--rename-creator", nargs=2, metavar=("ALT", "NEU"), help="Creator umbenennen (erfordert --confirm)")
    parser.add_argument("--cleanup-client", type=str, metavar="SLUG", help="Alle Videos eines Mandanten loeschen (erfordert --confirm)")
    parser.add_argument("--janitor", action="store_true", help="Verwaiste pendingupload-Videos (> 120 Min.) bereinigen")
    parser.add_argument("--confirm", action="store_true", help="Sicherheitsbestaetigung fuer destruktive Aktionen")
    args = parser.parse_args()

    cfg = load_stream_config()
    if args.janitor:
        return cmd_janitor(cfg)
    if args.cleanup_client:
        return cmd_cleanup_client(cfg, args.cleanup_client, args.confirm)
    if args.rename_creator:
        return cmd_rename_creator(cfg, args.rename_creator[0], args.rename_creator[1], args.confirm)
    if args.sync_origins:
        if not args.client:
            print("--sync-origins benoetigt --client <slug>.", file=sys.stderr)
            return 2
        return cmd_sync_origins(cfg, args.client)
    if args.client:
        return cmd_client(cfg, args.client)
    return cmd_usage(cfg)


if __name__ == "__main__":
    sys.exit(main())
