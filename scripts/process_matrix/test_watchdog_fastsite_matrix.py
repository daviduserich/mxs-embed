#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Unit-Tests (T1-T9) fuer watchdog_fastsite_matrix.py (#BE-12).
Prueft alle Zustandszweige (M1-M5, M7) isoliert per unittest.mock ohne Live-Browser/Live-Telegram.
"""

from __future__ import annotations

import json
import sys
import unittest
from pathlib import Path
from unittest import mock

SCRIPT_DIR = Path(__file__).resolve().parent
if str(SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPT_DIR))

import watchdog_fastsite_matrix as wd


def _ok_canary_payload():
    return {
        "timestamp": "2026-12-23T05:15:00.000Z",
        "canary_triggered": True,
        "passed": 4,
        "total": 4,
        "checks": [
            {"id": "ST-01", "passed": True},
            {"id": "ST-02", "passed": True},
            {"id": "ST-03", "passed": True},
            {"id": "ST-04", "passed": True},
        ],
    }


def _ok_matrix_payload():
    return {
        "timestamp": "2026-12-23T05:15:50.000Z",
        "ok": True,
        "durationMs": 49123,
        "results": [
            {"id": "FS-01", "status": "PASS", "durationMs": 10000},
            {"id": "FS-02", "status": "PASS", "durationMs": 12000},
            {"id": "FS-03", "status": "PASS", "durationMs": 13000},
            {"id": "FS-04", "status": "PASS", "durationMs": 14000},
        ],
        "gitInvariant": True,
        "openQaSessions": 0,
        "leftoverDrafts": 0,
        "headSha": "deadbeef12345678",
    }


def _extract_json_out(cmd):
    idx = cmd.index("--json-out")
    return Path(cmd[idx + 1])


class TestWatchdogFastsiteMatrix(unittest.TestCase):
    def setUp(self):
        self.env_patch = mock.patch.multiple(
            wd,
            SUPABASE_URL="https://example.supabase.co",
            SUPABASE_KEY="test-service-key",
        )
        self.env_patch.start()
        self.addCleanup(self.env_patch.stop)

    def test_t1_happy_path(self):
        def fake_run(cmd, timeout_sec):
            out_path = _extract_json_out(cmd)
            if "--self-test" in cmd:
                out_path.write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            out_path.write_text(json.dumps(_ok_matrix_payload()), encoding="utf-8")
            return 0, "ok", "", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run) as m_run, \
             mock.patch.object(wd, "record_audit_log", return_value=True) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert, \
             mock.patch.object(wd, "resolve_incidents_by_source") as m_resolve:
            rc = wd.main([])

        self.assertEqual(rc, 0)
        self.assertEqual(m_run.call_count, 2)
        m_hb.assert_called_once()
        self.assertEqual(m_hb.call_args.kwargs["status"], "ok")
        self.assertTrue(m_hb.call_args.kwargs["details"]["canary_triggered"])
        m_alert.assert_not_called()
        m_resolve.assert_called_once_with(
            wd.SRC_KEY,
            by="fastsite_process_matrix_watchdog_ok",
            send_recovery_telegram=True,
        )

    def test_t2_canary_fail_fast(self):
        def fake_run(cmd, timeout_sec):
            out_path = _extract_json_out(cmd)
            bad = _ok_canary_payload()
            bad["canary_triggered"] = False
            bad["passed"] = 3
            out_path.write_text(json.dumps(bad), encoding="utf-8")
            return 1, "fail", "", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run) as m_run, \
             mock.patch.object(wd, "record_audit_log", return_value=True) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert, \
             mock.patch.object(wd, "resolve_incidents_by_source") as m_resolve:
            rc = wd.main([])

        self.assertEqual(rc, 1)
        # Fail-Fast: Hauptlauf darf NICHT gestartet werden!
        self.assertEqual(m_run.call_count, 1)
        self.assertEqual(m_hb.call_args.kwargs["status"], "canary_failed")
        self.assertFalse(m_hb.call_args.kwargs["details"]["canary_triggered"])
        m_alert.assert_called_once()
        self.assertEqual(m_alert.call_args.kwargs["severity"], "critical")
        self.assertEqual(
            m_alert.call_args.kwargs["raw_signature"],
            "fastsite_process_matrix_watchdog:canary_failed:infra",
        )
        m_resolve.assert_not_called()

    def test_t3_spec_fail_fs02(self):
        def fake_run(cmd, timeout_sec):
            out_path = _extract_json_out(cmd)
            if "--self-test" in cmd:
                out_path.write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            rep = _ok_matrix_payload()
            rep["ok"] = False
            rep["results"][1] = {"id": "FS-02", "status": "FAIL", "durationMs": 5000, "error": "Draft mismatch"}
            out_path.write_text(json.dumps(rep), encoding="utf-8")
            return 1, "fail", "", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run), \
             mock.patch.object(wd, "record_audit_log", return_value=True) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert:
            rc = wd.main([])

        self.assertEqual(rc, 1)
        self.assertEqual(m_hb.call_args.kwargs["status"], "error")
        self.assertTrue(m_hb.call_args.kwargs["details"]["canary_triggered"])
        m_alert.assert_called_once()
        self.assertIn("FS-02", m_alert.call_args.kwargs["message_html"])
        self.assertEqual(
            m_alert.call_args.kwargs["raw_signature"],
            "fastsite_process_matrix_watchdog:error:FS-02",
        )

    def test_t4_runner_timeout(self):
        def fake_run(cmd, timeout_sec):
            if "--self-test" in cmd:
                _extract_json_out(cmd).write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            return 124, "", "hung", True

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run), \
             mock.patch.object(wd, "record_audit_log", return_value=True) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert:
            rc = wd.main([])

        self.assertEqual(rc, 1)
        self.assertEqual(m_hb.call_args.kwargs["status"], "error")
        m_alert.assert_called_once()
        self.assertIn("Timeout", m_alert.call_args.kwargs["message_html"])

    def test_t5_invariance_violation_open_qa_sessions(self):
        def fake_run(cmd, timeout_sec):
            out_path = _extract_json_out(cmd)
            if "--self-test" in cmd:
                out_path.write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            rep = _ok_matrix_payload()
            rep["openQaSessions"] = 1
            rep["ok"] = False
            out_path.write_text(json.dumps(rep), encoding="utf-8")
            return 1, "fail", "", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run), \
             mock.patch.object(wd, "record_audit_log", return_value=True) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert:
            rc = wd.main([])

        self.assertEqual(rc, 1)
        self.assertEqual(m_hb.call_args.kwargs["status"], "error")
        m_alert.assert_called_once()
        self.assertIn("openQaSessions=1", m_alert.call_args.kwargs["message_html"])

    def test_t6_watchdog_lock_busy(self):
        with mock.patch.object(wd, "acquire_lock", return_value=False), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup") as m_run, \
             mock.patch.object(wd, "record_audit_log") as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert:
            rc = wd.main([])

        self.assertEqual(rc, 0)
        m_run.assert_not_called()
        m_hb.assert_not_called()
        m_alert.assert_not_called()

    def test_t7_runner_lock_conflict_rc75(self):
        def fake_run(cmd, timeout_sec):
            if "--self-test" in cmd:
                _extract_json_out(cmd).write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            # Kein report.json geschrieben, rc=75
            return 75, "", "[LOCK_ERROR] lock busy", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run), \
             mock.patch.object(wd, "record_audit_log", return_value=True) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert:
            rc = wd.main([])

        self.assertEqual(rc, 1)
        self.assertEqual(m_hb.call_args.kwargs["status"], "error")
        infra_err = m_hb.call_args.kwargs["details"]["infra_error"]
        self.assertIn("rc=75", infra_err)
        self.assertNotIn("JSON", infra_err)
        m_alert.assert_called_once()
        self.assertIn("rc=75", m_alert.call_args.kwargs["message_html"])

    def test_t8_dry_run_flags_no_heartbeat_no_telegram(self):
        def fake_run(cmd, timeout_sec):
            out_path = _extract_json_out(cmd)
            if "--self-test" in cmd:
                out_path.write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            rep = _ok_matrix_payload()
            rep["ok"] = False
            rep["results"][0]["status"] = "FAIL"
            out_path.write_text(json.dumps(rep), encoding="utf-8")
            return 1, "fail", "", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run), \
             mock.patch.object(wd, "record_audit_log") as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert:
            rc = wd.main(["--no-heartbeat", "--no-telegram"])

        self.assertEqual(rc, 1)
        m_hb.assert_not_called()
        m_alert.assert_not_called()

    def test_t9_heartbeat_fail_on_green_run_returns_exit_1(self):
        def fake_run(cmd, timeout_sec):
            out_path = _extract_json_out(cmd)
            if "--self-test" in cmd:
                out_path.write_text(json.dumps(_ok_canary_payload()), encoding="utf-8")
                return 0, "ok", "", False
            out_path.write_text(json.dumps(_ok_matrix_payload()), encoding="utf-8")
            return 0, "ok", "", False

        with mock.patch.object(wd, "acquire_lock", return_value=True), \
             mock.patch.object(wd, "release_lock"), \
             mock.patch.object(wd, "run_subprocess_with_pg_cleanup", side_effect=fake_run), \
             mock.patch.object(wd, "record_audit_log", return_value=False) as m_hb, \
             mock.patch.object(wd, "send_watchdog_incident_alert") as m_alert, \
             mock.patch.object(wd, "resolve_incidents_by_source") as m_resolve:
            rc = wd.main([])

        self.assertEqual(rc, 1)
        m_hb.assert_called_once()
        m_alert.assert_not_called()
        m_resolve.assert_called_once()


if __name__ == "__main__":
    unittest.main()
