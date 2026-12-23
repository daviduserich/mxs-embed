#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
watchdog_fastsite_matrix.py - Taeglicher #BE-12 Nachtwaechter der FastSite E2E-Prozess-Matrix (05:15 UTC)
=========================================================================================================
1. Stufe 1: Synthetischer 4-Fallen Canary-Selbsttest (run_fastsite_matrix.mjs --self-test --json-out)
2. Hauptlauf: run_fastsite_matrix.mjs --all --strict --json-out (FS-01..FS-04 gegen publish_service.py)
3. Stufe 2: DB-Heartbeat audit_type='fastsite_process_matrix_watchdog' in public.system_audit_logs
            inkl. details.canary_triggered & next_expected_by=NOW()+26h
4. Telegram-Incident-Alarm bei Canary-Blindness, Spec-Fehler, Invarianz-Drift oder Runner-Fehler (#BE-07)
   inkl. Auto-Resolve & gruener Entwarnung bei Heilung.
"""

from __future__ import annotations

import argparse
import fcntl
import html
import json
import os
import signal
import socket
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

import requests
import urllib3.util.connection as urllib_util


# IPv4 auf Hetzner VPS erzwingen
def allowed_gai_family():
    return socket.AF_INET


urllib_util.allowed_gai_family = allowed_gai_family

ACP_ROOT = Path("/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396")
ACP_SCRIPTS_DIR = ACP_ROOT / "acp-core" / "scripts"
if str(ACP_SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(ACP_SCRIPTS_DIR))

try:
    from dotenv import load_dotenv

    _env_path = ACP_ROOT / ".env"
    if _env_path.exists():
        load_dotenv(str(_env_path))
except Exception:
    pass  # ALLOW_SILENT: fallback if env vars are already exported

SUPABASE_URL = os.environ.get("SUPABASE_URL", "").strip().rstrip("/")
SUPABASE_KEY = (
    os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
    or os.environ.get("SUPABASE_KEY")
    or ""
).strip()

from lib.incident_reporter import resolve_incidents_by_source, send_watchdog_incident_alert

NODE_BIN = "/home/brainuser/.local/bin/node"
RUNNER_PATH = Path(__file__).resolve().parent / "run_fastsite_matrix.mjs"
LOCKFILE = Path("/home/brainuser/.locks/watchdog-fastsite-matrix.lock")
_LOCK_FH: Optional[Any] = None

CANARY_TIMEOUT_SEC = 60
MAIN_TIMEOUT_SEC = 300
EXPECTED_CANARY_CHECKS = 4
EXPECTED_SPECS_COUNT = 4
AUDIT_TYPE = "fastsite_process_matrix_watchdog"
SRC_KEY = "Hetzner VPS -> system_audit_logs (fastsite_process_matrix_watchdog)"


def log(msg: str) -> None:
    print(f"[{datetime.now().strftime('%H:%M:%S')}][FastSiteMatrixWatchdog] {msg}", flush=True)


def _supabase_headers() -> Dict[str, str]:
    return {
        "apikey": SUPABASE_KEY,
        "Authorization": f"Bearer {SUPABASE_KEY}",
        "Content-Type": "application/json",
    }


def acquire_lock() -> bool:
    global _LOCK_FH
    LOCKFILE.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(LOCKFILE.parent, 0o700)
    fd = os.open(str(LOCKFILE), os.O_CREAT | os.O_RDWR, 0o600)
    try:
        os.set_inheritable(fd, False)
        fh = os.fdopen(fd, "r+", encoding="utf-8")
    except Exception:
        os.close(fd)
        raise

    try:
        fcntl.flock(fh.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError:
        try:
            holder = LOCKFILE.read_text(encoding="utf-8", errors="replace").strip() or "unbekannt"
        except OSError as exc:
            log(f"Hinweis beim Lesen von {LOCKFILE}: {exc}")
            holder = "unbekannt"
        log(f"Laeuft bereits (Halter: {holder}). Sauberer Abbruch ohne Alarm.")
        try:
            fh.close()
        except OSError as exc:
            log(f"Hinweis beim Schliessen von {LOCKFILE}: {exc}")
        return False

    fh.seek(0)
    fh.write(str(os.getpid()))
    fh.truncate()
    fh.flush()
    os.fsync(fh.fileno())
    _LOCK_FH = fh
    return True


def release_lock() -> None:
    global _LOCK_FH
    if _LOCK_FH is not None:
        try:
            fcntl.flock(_LOCK_FH.fileno(), fcntl.LOCK_UN)
        except OSError as exc:
            log(f"Hinweis beim Freigeben des Lockfiles: {exc}")
        try:
            _LOCK_FH.close()
        except OSError as exc:
            log(f"Hinweis beim Schliessen des Lockfiles: {exc}")
        _LOCK_FH = None


def run_subprocess_with_pg_cleanup(cmd: List[str], timeout_sec: int) -> Tuple[int, str, str, bool]:
    proc = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        start_new_session=True,
    )
    timed_out = False
    try:
        stdout, stderr = proc.communicate(timeout=timeout_sec)
        rc = proc.returncode if proc.returncode is not None else 1
    except subprocess.TimeoutExpired:
        timed_out = True
        try:
            pgid = os.getpgid(proc.pid)
        except (ProcessLookupError, OSError):
            pgid = None
        if pgid is not None:
            try:
                os.killpg(pgid, signal.SIGTERM)
            except (ProcessLookupError, OSError) as exc:
                log(f"Hinweis killpg SIGTERM: {exc}")
        try:
            stdout, stderr = proc.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            if pgid is not None:
                try:
                    os.killpg(pgid, signal.SIGKILL)
                except (ProcessLookupError, OSError) as exc:
                    log(f"Hinweis killpg SIGKILL: {exc}")
            try:
                stdout, stderr = proc.communicate(timeout=5)
            except subprocess.TimeoutExpired:
                stdout, stderr = "", ""
        rc = 124
    return rc, stdout or "", stderr or "", timed_out


def _read_json_file(path: Path) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    if not path.exists():
        return None, f"JSON-Report nicht gefunden: {path.name}"
    try:
        raw = path.read_text(encoding="utf-8")
        data = json.loads(raw)
        if not isinstance(data, dict):
            return None, f"JSON-Report ist kein Objekt: {path.name}"
        return data, None
    except (OSError, json.JSONDecodeError) as exc:
        return None, f"JSON-Report ungueltig ({path.name}): {exc}"


def record_audit_log(
    status: str,
    details: Dict[str, Any],
    duration_ms: int,
    endpoints_checked: int,
    catches_checked: int,
) -> bool:
    next_expected = (datetime.now(timezone.utc) + timedelta(hours=26)).isoformat()
    failed_specs = details.get("failed_specs") or []
    passed_specs = details.get("passed_specs") or []
    payload = {
        "audit_type": AUDIT_TYPE,
        "status": status,
        "server": "hetzner_vps",
        "duration_ms": duration_ms,
        "tier1_count": 1 if status in ("canary_failed", "error") else 0,
        "tier2_count": len(failed_specs),
        "tier3_count": len(passed_specs),
        "endpoints_checked": endpoints_checked,
        "catches_checked": catches_checked,
        "details": details,
        "next_expected_by": next_expected,
    }
    try:
        res = requests.post(
            f"{SUPABASE_URL}/rest/v1/system_audit_logs",
            headers=_supabase_headers(),
            json=payload,
            timeout=(5, 10),
        )
    except requests.RequestException as exc:
        print(f"[ERROR][FastSiteMatrixWatchdog] Netzwerkfehler beim Heartbeat: {exc}", file=sys.stderr, flush=True)
        return False

    if res.status_code in (200, 201):
        log(f"Heartbeat in public.system_audit_logs gespeichert (status={status}).")
        return True

    print(
        f"[ERROR][FastSiteMatrixWatchdog] Heartbeat fehlgeschlagen: HTTP {res.status_code} {res.text[:200]}",
        file=sys.stderr,
        flush=True,
    )
    return False


def parse_args(argv: Optional[List[str]] = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="FastSite E2E-Prozess-Matrix Telegram-Waechter (#BE-12)"
    )
    parser.add_argument(
        "--no-telegram",
        action="store_true",
        help="Unterdrueckt Telegram-Alarme und Recovery-Nachrichten (Dry-Run/Test).",
    )
    parser.add_argument(
        "--no-heartbeat",
        action="store_true",
        help="Schreibt keinen DB-Heartbeat nach public.system_audit_logs (nur fuer isolierte Tests).",
    )
    return parser.parse_args(argv)


def main(argv: Optional[List[str]] = None) -> int:
    args = parse_args(argv)

    # Fail-Closed Env-Guard zwingend VOR Node-Start
    if not SUPABASE_URL or not SUPABASE_KEY:
        print(
            "[FATAL][FastSiteMatrixWatchdog] SUPABASE_URL oder SUPABASE_SERVICE_ROLE_KEY fehlt nach .env-Load. Abbruch vor Node-Start.",
            file=sys.stderr,
            flush=True,
        )
        return 1

    if not acquire_lock():
        return 0

    t0 = time.monotonic()
    canary_ok = False
    canary_data: Dict[str, Any] = {}
    matrix_data: Dict[str, Any] = {}
    infra_error = ""

    try:
        with tempfile.TemporaryDirectory(prefix="fs_matrix_wd_") as tmpdir:
            tmp_path = Path(tmpdir)
            canary_json = tmp_path / "canary.json"
            report_json = tmp_path / "report.json"

            # Stufe 1: Synthetischer 4-Fallen Canary-Selbsttest
            can_rc, can_stdout, can_stderr, can_timed_out = run_subprocess_with_pg_cleanup(
                [NODE_BIN, str(RUNNER_PATH), "--self-test", "--json-out", str(canary_json)],
                CANARY_TIMEOUT_SEC,
            )
            if can_timed_out:
                canary_data = {
                    "error": f"Canary-Timeout nach {CANARY_TIMEOUT_SEC}s",
                    "stderr": can_stderr[:300],
                }
                canary_ok = False
            else:
                parsed_can, parse_err = _read_json_file(canary_json)
                if parsed_can is None:
                    canary_data = {
                        "error": parse_err,
                        "rc": can_rc,
                        "stdout": can_stdout[:300],
                        "stderr": can_stderr[:300],
                    }
                    canary_ok = False
                else:
                    canary_data = parsed_can
                    canary_ok = bool(
                        can_rc == 0
                        and canary_data.get("canary_triggered") is True
                        and canary_data.get("passed") == EXPECTED_CANARY_CHECKS
                        and canary_data.get("total") == EXPECTED_CANARY_CHECKS
                    )

            log(
                f"Canary-Selbsttest: ok={canary_ok} "
                f"(passed={canary_data.get('passed')}/{canary_data.get('total')})"
            )

            if not canary_ok:
                # Fail-Fast: Bei blindem Canary keinen Playwright-Volllauf starten
                infra_error = str(
                    canary_data.get("error")
                    or f"FastSite Canary-Selbsttest fehlgeschlagen (rc={can_rc}, passed={canary_data.get('passed')}/{canary_data.get('total')})"
                )
            else:
                # Stufe 2: Hauptlauf (--all --strict)
                run_rc, run_stdout, run_stderr, run_timed_out = run_subprocess_with_pg_cleanup(
                    [NODE_BIN, str(RUNNER_PATH), "--all", "--strict", "--json-out", str(report_json)],
                    MAIN_TIMEOUT_SEC,
                )
                if run_timed_out:
                    infra_error = (
                        f"FastSite Matrix Timeout nach {MAIN_TIMEOUT_SEC}s (PGID bereinigt): "
                        f"{run_stderr[:240]}"
                    )
                elif run_rc == 75:
                    # Explizite rc==75-Weiche VOR JSON-Parsing (M5)
                    infra_error = "FastSite Matrix Startbahn-Lock belegt (rc=75)"
                else:
                    parsed_rep, rep_err = _read_json_file(report_json)
                    if parsed_rep is None:
                        infra_error = (
                            f"FastSite Matrix Runner rc={run_rc} ohne gueltigen Report ({rep_err}): "
                            f"{run_stderr[:240]}"
                        )
                    else:
                        matrix_data = parsed_rep
                        if run_rc != 0 and matrix_data.get("ok") is True:
                            infra_error = f"FastSite Matrix Runner rc={run_rc} trotz report.ok=true: {run_stderr[:240]}"

        results = matrix_data.get("results") or []
        if not isinstance(results, list):
            results = []
        passed_specs = [str(r.get("id")) for r in results if isinstance(r, dict) and r.get("status") == "PASS"]
        failed_specs = [str(r.get("id")) for r in results if isinstance(r, dict) and r.get("status") != "PASS"]
        failed_errors = {
            str(r.get("id")): str(r.get("error") or "FAIL")[:220]
            for r in results
            if isinstance(r, dict) and r.get("status") != "PASS"
        }

        git_invariant = bool(matrix_data.get("gitInvariant", False))
        open_qa_sessions = matrix_data.get("openQaSessions", -1)
        leftover_drafts = matrix_data.get("leftoverDrafts", -1)
        report_ok = bool(matrix_data.get("ok", False))

        invariance_errors: List[str] = []
        if canary_ok and not infra_error:
            if len(results) != EXPECTED_SPECS_COUNT:
                invariance_errors.append(f"Erwartet {EXPECTED_SPECS_COUNT} Specs, erhalten {len(results)}")
            if not git_invariant:
                invariance_errors.append("gitInvariant=false")
            if open_qa_sessions != 0:
                invariance_errors.append(f"openQaSessions={open_qa_sessions}")
            if leftover_drafts != 0:
                invariance_errors.append(f"leftoverDrafts={leftover_drafts}")
            if not report_ok and not failed_specs and not invariance_errors:
                invariance_errors.append("report.ok=false")

        if not canary_ok:
            status = "canary_failed"
        elif infra_error or failed_specs or invariance_errors or not report_ok:
            status = "error"
        else:
            status = "ok"

        error_parts: List[str] = []
        if infra_error:
            error_parts.append(infra_error)
        if failed_specs:
            error_parts.append(
                "Specs FAIL: "
                + "; ".join(f"{sid} ({failed_errors.get(sid, 'FAIL')})" for sid in failed_specs)
            )
        if invariance_errors:
            error_parts.append("Invarianz: " + ", ".join(invariance_errors))
        combined_error = " | ".join(error_parts)

        details: Dict[str, Any] = {
            "canary_triggered": canary_ok,
            "canary_details": canary_data,
            "specs_checked": len(results),
            "passed_specs": passed_specs,
            "failed_specs": failed_specs,
            "failed_errors": failed_errors,
            "git_invariant": git_invariant,
            "open_qa_sessions": open_qa_sessions,
            "leftover_drafts": leftover_drafts,
            "head_sha": matrix_data.get("headSha"),
            "infra_error": infra_error or None,
            "invariance_errors": invariance_errors,
            "summary": (
                f"{len(results)} FastSite-Specs geprueft (PASS={len(passed_specs)}, FAIL={len(failed_specs)}, "
                f"Canary={'OK' if canary_ok else 'FAIL'}, Git={'OK' if git_invariant else 'DRIFT'}, "
                f"Sessions={open_qa_sessions}, Drafts={leftover_drafts})"
            ),
        }

        duration_ms = int((time.monotonic() - t0) * 1000)

        hb_ok = True
        if not args.no_heartbeat:
            hb_ok = record_audit_log(
                status=status,
                details=details,
                duration_ms=duration_ms,
                endpoints_checked=len(results),
                catches_checked=EXPECTED_CANARY_CHECKS,
            )

        raw_signature = f"fastsite_process_matrix_watchdog:{status}:{','.join(sorted(failed_specs)) or 'infra'}"

        if status != "ok":
            if not args.no_telegram:
                send_watchdog_incident_alert(
                    source=SRC_KEY,
                    title="FastSite E2E-Prozess-Matrix Nachtwaechter Alarm (#BE-12)",
                    message_html=(
                        f"<b>Status:</b> <code>{html.escape(status)}</code><br>"
                        f"<b>Canary (ST-01..ST-04):</b> <code>{canary_ok}</code><br>"
                        f"<b>Fehlgeschlagene Specs:</b> <code>{html.escape(', '.join(failed_specs) or 'keine')}</code><br>"
                        f"<b>Git-Invarianz:</b> <code>{git_invariant}</code> | "
                        f"<b>Offene QA-Sessions:</b> <code>{open_qa_sessions}</code> | "
                        f"<b>Rest-Entwuerfe:</b> <code>{leftover_drafts}</code><br>"
                        f"<b>Fehler:</b> <code>{html.escape(combined_error[:500] or 'Unbekannter Fehler')}</code>"
                    ),
                    severity="critical",
                    raw_signature=raw_signature,
                    details=details,
                )
            else:
                log("Telegram-Alarm unterdrueckt (--no-telegram).")
            return 1

        resolve_incidents_by_source(
            SRC_KEY,
            by="fastsite_process_matrix_watchdog_ok",
            send_recovery_telegram=not args.no_telegram,
        )

        if not hb_ok:
            print(
                "[ERROR][FastSiteMatrixWatchdog] Lauf war gruen, aber DB-Heartbeat ist fehlgeschlagen -> Exit 1.",
                file=sys.stderr,
                flush=True,
            )
            return 1

        return 0
    finally:
        release_lock()


if __name__ == "__main__":
    sys.exit(main())
