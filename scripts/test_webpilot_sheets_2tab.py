#!/usr/bin/env python3
"""Offline-Unit-, Tenancy-, Fail-Closed-, Reconciliation- & Rollback-Tests fuer webpilot_sheets_sync.py (2-Tab)."""
import importlib.util
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

SYNC_PATH = os.environ.get(
    "WEBPILOT_SHEETS_SYNC_PATH",
    "/home/brainuser/workspaces/mxs-embed/scripts/webpilot_sheets_sync.py",
)

spec = importlib.util.spec_from_file_location("webpilot_sheets_sync", SYNC_PATH)
assert spec and spec.loader
mod = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mod)


class _DummyResp:
    def __init__(self, status_code: int, payload: dict):
        self.status_code = status_code
        self._payload = payload
        self.text = json.dumps(payload)

    def raise_for_status(self) -> None:
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")

    def json(self) -> dict:
        return self._payload


class TestWebpilotSheets2Tab(unittest.TestCase):
    def test_01_extract_labeled_urls_zero_newlines(self):
        ewag_v2 = (
            "1:1 Original (Vorschau):\nhttps://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/\n\n"
            "1:1 Modern-Tweak (Vorschau):\nhttps://vorschau.fastsite.ch/ewagsuhr-modern-v2-b458d9cb919b9238/"
        )
        pairs = mod._extract_labeled_urls(ewag_v2)
        self.assertEqual(len(pairs), 2)
        self.assertEqual(pairs[0][0], "1:1 Original (Vorschau)")
        self.assertEqual(pairs[0][1], "https://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/")
        self.assertEqual(pairs[1][1], "https://vorschau.fastsite.ch/ewagsuhr-modern-v2-b458d9cb919b9238/")
        for _, u in pairs:
            self.assertNotIn("\n", u)
            self.assertNotIn("\r", u)

        joma_demo = "Hero-Slider (?demo=slider):\nhttps://vorschau.fastsite.ch/joma-original/?demo=slider"
        jp = mod._extract_labeled_urls(joma_demo)
        self.assertEqual(jp, [("Hero-Slider (?demo=slider)", "https://vorschau.fastsite.ch/joma-original/?demo=slider")])

        hl = '=HYPERLINK("https://www.ewagsuhr.ch/", "www.ewagsuhr.ch")'
        hp = mod._extract_labeled_urls(hl)
        self.assertEqual(hp, [("www.ewagsuhr.ch", "https://www.ewagsuhr.ch/")])
        self.assertEqual(mod._extract_labeled_urls(""), [])

    def test_02_build_link_rows_ewag_joma_piede_and_no_dead_report(self):
        # EWAG: 9 echte Zeilen (kein toter 404 PDF-Report!)
        ewag_rows = mod._build_link_rows_for_project(
            company="EWAG / E. Widmer AG (Suhr AG)",
            partner="Jenny Ettle (JE-MI)",
            v2_url=(
                "1:1 Original (Vorschau):\nhttps://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/\n\n"
                "1:1 Modern-Tweak (Vorschau):\nhttps://vorschau.fastsite.ch/ewagsuhr-modern-v2-b458d9cb919b9238/"
            ),
            full_share_url=(
                "1:1 Original (Vollversion):\nhttps://vorschau.fastsite.ch/ewagsuhr-original-f-bf3e65d9aa180800/\n\n"
                "1:1 Modern-Tweak (Vollversion):\nhttps://vorschau.fastsite.ch/ewagsuhr-modern-f-de6e94d2e3e21a72/"
            ),
            original_1to1_url="https://vorschau.fastsite.ch/ewagsuhr-original/",
            modern_1to1_url="https://vorschau.fastsite.ch/ewagsuhr-modern/",
            cockpit_light_url="https://vorschau.fastsite.ch/ewagsuhr-modern/cockpit.html?token=ewagsuhr2026&mode=light",
            cockpit_url="https://vorschau.fastsite.ch/ewagsuhr-modern/cockpit.html?token=ewagsuhr2026",
            audit_report_url=mod._resolve_report_url("ewagsuhr", ""),
            source_url="https://www.ewagsuhr.ch/",
        )
        self.assertEqual(len(ewag_rows), 9)
        self.assertEqual(ewag_rows[0][1], "🟢 Kunden-Vorschau (Hash)")
        self.assertEqual(ewag_rows[2][1], "🟠 Kunden-Freigabe Vollversion (Hash)")
        self.assertEqual(ewag_rows[4][1], "🔒 Intern (Zero-Trust Login)")
        self.assertEqual(ewag_rows[6][1], "⚙️ Cockpit Light (Kunde)")
        self.assertEqual(ewag_rows[8][1], "🌐 Ursprungs-Website")
        for r in ewag_rows:
            self.assertEqual(len(r), 8)
            self.assertNotIn("\n", r[4])

        # JOMA: Spezial-Demo ?demo=slider
        joma_rows = mod._build_link_rows_for_project(
            company="JOMA Solar GmbH (Wettingen AG)",
            partner="Jenny Ettle (JE-MI)",
            v2_url="https://vorschau.fastsite.ch/joma-v2/",
            special_demos="Hero-Slider (?demo=slider):\nhttps://vorschau.fastsite.ch/joma-original/?demo=slider",
            original_1to1_url="https://vorschau.fastsite.ch/joma-original/",
            vollversion_url="https://vorschau.fastsite.ch/joma-vollversion/",
        )
        demos = [r for r in joma_rows if r[1] == "🟣 Spezial-Demo"]
        self.assertEqual(len(demos), 1)
        self.assertEqual(demos[0][4], "https://vorschau.fastsite.ch/joma-original/?demo=slider")
        self.assertIn("?demo=slider", demos[0][5])

        # Atelier Piede Deduplizierung
        piede_rows = mod._build_link_rows_for_project(
            company="Atelier Piede",
            partner="Jenny Ettle (JE-MI)",
            original_1to1_url="https://vorschau.fastsite.ch/atelier-piede/",
            vollversion_url="https://vorschau.fastsite.ch/atelier-piede/",
        )
        self.assertEqual(len(piede_rows), 1)
        self.assertEqual(piede_rows[0][2], "Übernahme 1:1 (Original)")

    def test_03_merge_company_link_rows_preserves_hashes_and_other_firms(self):
        existing = [
            list(mod.LINKS_HEADERS),
            ["Firma A", "🟢 Kunden-Vorschau (-v2)", "Redesign", "Zeigeversion (2 Seiten)", "https://vorschau.fastsite.ch/a-v2/", "", "Jenny", ""],
            ["EWAG / E. Widmer AG (Suhr AG)", "🟠 Kunden-Freigabe Vollversion (Hash)", "1:1 Original", "Vollversion (komplett)", "https://vorschau.fastsite.ch/ewagsuhr-original-f-bf3e65d9aa180800/", "", "Jenny", "Hash"],
            ["EWAG / E. Widmer AG (Suhr AG)", "🟢 Kunden-Vorschau (Hash)", "1:1 Original", "Zeigeversion (2 Seiten)", "https://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/", "", "Jenny", "Old"],
            ["Firma Z", "🔵 Intern (Vollversion)", "Redesign", "Vollversion (komplett)", "https://vorschau.fastsite.ch/z-vollversion/", "", "David", ""],
        ]
        new_ewag = [
            ["EWAG kurz", "🟢 Kunden-Vorschau (Hash)", "1:1 Original", "Zeigeversion (2 Seiten)", "https://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/", "", "Jenny", "Neu"],
            ["EWAG kurz", "🟣 Spezial-Demo", "1:1 Modern", "Spezial-Demo", "https://vorschau.fastsite.ch/ewagsuhr-modern/?demo=x", "?demo=x", "Jenny", "Neu"],
        ]
        merged, starts = mod._merge_company_link_rows(existing, "EWAG", new_ewag, clean_slug="ewagsuhr")
        urls = [r[4] for r in merged[1:]]
        self.assertIn("https://vorschau.fastsite.ch/a-v2/", urls)
        self.assertIn("https://vorschau.fastsite.ch/z-vollversion/", urls)
        self.assertIn("https://vorschau.fastsite.ch/ewagsuhr-original-f-bf3e65d9aa180800/", urls)
        self.assertIn("https://vorschau.fastsite.ch/ewagsuhr-modern/?demo=x", urls)
        # Kanonischer Name der Bestandszeile bleibt erhalten
        ewag_comps = {r[0] for r in merged[1:] if "ewag" in r[4]}
        self.assertEqual(ewag_comps, {"EWAG / E. Widmer AG (Suhr AG)"})
        self.assertEqual(starts, [1, 2, 5])

    def test_04_resolve_offers_tab_fail_closed_and_quoting(self):
        self.assertEqual(mod._quote_a1_tab("🧪 Prototyp: Link-Zentrale"), "'🧪 Prototyp: Link-Zentrale'")
        self.assertEqual(mod._quote_a1_tab("Free's Test"), "'Free''s Test'")

        # Wenn weder Offerten-Tab noch sheetId=0 existieren -> niemals sheets[0] (Domain-Matrix)!
        fake_tabs = {
            "properties": {"title": "Master"},
            "sheets": [{"properties": {"sheetId": 1649650937, "title": "🌐 Domain- & Firewall-Matrix", "index": 0}}],
        }
        with mock.patch.object(mod, "_get_spreadsheet_tabs", return_value=fake_tabs):
            with self.assertRaises(RuntimeError):
                mod._resolve_offers_tab_meta("SID_TEST")

    def test_05_jenny_tenancy_guard_blocks_david_slug(self):
        with self.assertRaises(RuntimeError):
            mod._assert_sheet_write_allowed("autohauser", "David Hügli (Magnet XS)", "jenny")
        with self.assertRaises(RuntimeError):
            mod._assert_sheet_write_allowed("holz-susi", "Jenny Ettle (JE-MI)", "jenny")
        with self.assertRaises(RuntimeError):
            mod._assert_sheet_write_allowed("hiltbrand", "Jenny Ettle (JE-MI)", None)
        # Gueltiger Jenny-Fall passiert
        mod._assert_sheet_write_allowed("ewagsuhr", "Jenny Ettle (JE-MI)", "jenny")

    def test_06_verify_sheet_fail_closed_on_corrupt_header_or_newline_or_prototype(self):
        def fake_verify_env(prototype_exists=False, bad_link_newline=False, bad_header=False):
            tab_list = [
                {"properties": {"sheetId": 111, "title": mod.LINKS_TAB_TITLE, "index": 0}},
                {"properties": {"sheetId": 0, "title": mod.OFFERS_TAB_TITLE, "index": 1}},
            ]
            if prototype_exists:
                tab_list.append({"properties": {"sheetId": 1289221044, "title": mod.PROTOTYPE_TAB_TITLE, "index": 2}})
            offers_hdr = list(mod.OFFERS_HEADERS)
            if bad_header:
                offers_hdr[0] = "KAPUTT"
            link_url = "https://a\nhttps://b" if bad_link_newline else "https://vorschau.fastsite.ch/ewagsuhr-v2/"

            def _cell(v, hl=False):
                d = {"userEnteredValue": {"stringValue": v} if not isinstance(v, bool) else {"boolValue": v}}
                if hl:
                    d["hyperlink"] = v
                return d

            offers_rows = [
                {"values": [_cell(h) for h in offers_hdr]},
                {"values": [{"userEnteredValue": {"boolValue": True}, "dataValidation": {"condition": {"type": "BOOLEAN"}}}, _cell("EWAG"), _cell("CHF"), _cell("CHF v3.2"), _cell("M"), _cell("R"), _cell("B"), _cell("Jenny"), _cell("D"), _cell("S")]},
            ]
            links_rows = [
                {"values": [_cell(h) for h in mod.LINKS_HEADERS]},
                {"values": [_cell("EWAG"), _cell("🟢"), _cell("Orig"), _cell("2S"), _cell(link_url, hl=True), _cell(""), _cell("Jenny"), _cell("H")]},
            ]

            def fake_retry(method, url, **kwargs):
                params = kwargs.get("params") or {}
                if "ranges" in params:
                    return _DummyResp(200, {
                        "properties": {"title": "Test"},
                        "sheets": [
                            {"properties": {"sheetId": 0, "title": mod.OFFERS_TAB_TITLE}, "data": [{"rowData": offers_rows}]},
                            {"properties": {"sheetId": 111, "title": mod.LINKS_TAB_TITLE}, "data": [{"rowData": links_rows}]},
                        ],
                    })
                return _DummyResp(200, {"properties": {"title": "Test"}, "sheets": tab_list})

            return fake_retry

        # Happy path Jenny (mit is_master=False)
        with mock.patch.object(mod, "_request_with_retry", side_effect=fake_verify_env()), \
             mock.patch.object(mod.requests, "get", return_value=_DummyResp(200, {})):
            res_ok = mod._verify_single_sheet("S_J", "https://example.com", is_master=False)
            self.assertTrue(res_ok["ok"])

        # Negativ 1: Prototyp-Tab noch da -> ok == False
        with mock.patch.object(mod, "_request_with_retry", side_effect=fake_verify_env(prototype_exists=True)), \
             mock.patch.object(mod.requests, "get", return_value=_DummyResp(200, {})):
            res_p = mod._verify_single_sheet("S_J", "https://example.com", is_master=False)
            self.assertFalse(res_p["ok"])

        # Negativ 2: Newline in Link-Spalte E -> verify_sheet()["ok"] == False
        with mock.patch.object(mod, "_verify_single_sheet", side_effect=[{"ok": True}, {"ok": False}]):
            top = mod.verify_sheet()
            self.assertFalse(top["ok"])

        with mock.patch.object(mod, "_request_with_retry", side_effect=fake_verify_env(bad_link_newline=True)), \
             mock.patch.object(mod.requests, "get", return_value=_DummyResp(200, {})):
            res_nl = mod._verify_single_sheet("S_J", "https://example.com", is_master=False)
            self.assertFalse(res_nl["ok"])

        # Negativ 3: Defekter Header -> ok == False
        with mock.patch.object(mod, "_request_with_retry", side_effect=fake_verify_env(bad_header=True)), \
             mock.patch.object(mod.requests, "get", return_value=_DummyResp(200, {})):
            res_hd = mod._verify_single_sheet("S_J", "https://example.com", is_master=False)
            self.assertFalse(res_hd["ok"])

    def test_07_upsert_3_caller_patterns_and_active_toggle_guard(self):
        offers_state = [
            list(mod.OFFERS_HEADERS),
            [True, "EWAG / E. Widmer AG (Suhr AG)", "CHF 2'400.—", "CHF 3'250.—", "ODER...", "Begr", "Metall", "Jenny Ettle (JE-MI)", "26.11.2026 · 22:00 Uhr", "🟢 Bereit"],
        ]
        links_state = [
            list(mod.LINKS_HEADERS),
            ["EWAG / E. Widmer AG (Suhr AG)", "🟢 Kunden-Vorschau (Hash)", "1:1 Original", "Zeigeversion (2 Seiten)", "https://vorschau.fastsite.ch/ewagsuhr-original-v2-04d543b9f2622700/", "", "Jenny Ettle (JE-MI)", ""],
        ]
        puts = []

        def fake_single_shot(method, url, **kwargs):
            puts.append((method, url, kwargs.get("json")))
            return _DummyResp(200, {"replies": []})

        fake_tabs = {
            "properties": {"title": "Test"},
            "sheets": [
                {"properties": {"sheetId": 111, "title": mod.LINKS_TAB_TITLE, "index": 0}},
                {"properties": {"sheetId": 0, "title": mod.OFFERS_TAB_TITLE, "index": 1}},
            ],
        }

        def fake_get_all(sid, title, value_render="FORMATTED_VALUE"):
            return links_state if title == mod.LINKS_TAB_TITLE else offers_state

        # Pattern 1: active toggle only (publish_service.py:3991) -> 0 PUTs auf Link-Zentrale & Firma erhalten
        with mock.patch.object(mod, "_get_spreadsheet_tabs", return_value=fake_tabs), \
             mock.patch.object(mod, "get_all_rows", side_effect=fake_get_all), \
             mock.patch.object(mod, "_single_shot_request", side_effect=fake_single_shot), \
             mock.patch.object(mod, "apply_sheet_formatting"), \
             mock.patch.object(mod, "apply_links_sheet_formatting"):
            res = mod._upsert_into_single_sheet(
                spreadsheet_id="S1",
                spreadsheet_url="https://x",
                clean_slug="ewagsuhr",
                company_name="EWAG",
                v2_url="",
                vollversion_url="",
                cockpit_url="",
                cockpit_light_url="",
                audit_report_url="",
                parsed_url="",
                parsed_ctx="",
                partner_norm="Jenny Ettle (JE-MI)",
                submitted_at="",
                status_text="",
                active=False,
                pricing_display="CHF 1",
                monthly_sheet_display="M",
                pricing_rationale="R",
                owner_filter="jenny",
            )
            self.assertFalse(res["links_updated"])
            self.assertEqual(res["values"][0], False)
            self.assertEqual(res["values"][1], "EWAG / E. Widmer AG (Suhr AG)")
            self.assertEqual(len(puts), 1)  # Nur Offerten-Tab PUT, nicht Link-Zentrale!

        # Pattern 2 & 3: complete job mit URLs -> aktualisiert Link-Zentrale per Merge
        puts.clear()
        with mock.patch.object(mod, "_get_spreadsheet_tabs", return_value=fake_tabs), \
             mock.patch.object(mod, "get_all_rows", side_effect=fake_get_all), \
             mock.patch.object(mod, "_single_shot_request", side_effect=fake_single_shot), \
             mock.patch.object(mod, "apply_sheet_formatting"), \
             mock.patch.object(mod, "apply_links_sheet_formatting"):
            res2 = mod._upsert_into_single_sheet(
                spreadsheet_id="S1",
                spreadsheet_url="https://x",
                clean_slug="ewagsuhr",
                company_name="EWAG",
                v2_url="https://vorschau.fastsite.ch/ewagsuhr-modern-v2-b458d9cb919b9238/",
                vollversion_url="",
                cockpit_url="https://vorschau.fastsite.ch/ewagsuhr-modern/cockpit.html?token=ewagsuhr2026",
                cockpit_light_url="",
                audit_report_url="",
                parsed_url="https://www.ewagsuhr.ch/",
                parsed_ctx="Metall",
                partner_norm="Jenny Ettle (JE-MI)",
                submitted_at="",
                status_text="🟢 Bereit",
                active=True,
                pricing_display="CHF 1",
                monthly_sheet_display="M",
                pricing_rationale="R",
                owner_filter="jenny",
            )
            self.assertTrue(res2["links_updated"])
            self.assertEqual(len(puts), 2)

    def test_08_reconciliation_rejects_unknown_live_company(self):
        fake_tabs = {
            "properties": {"title": "Jenny"},
            "sheets": [{"properties": {"sheetId": 0, "title": mod.LEGACY_TAB_TITLE, "index": 0}}],
        }
        unknown_live = [list(mod.LEGACY_19_HEADERS), ["TRUE", "Unbekannte Geisterfirma GmbH", "CHF 100"]]
        with mock.patch.object(mod, "_get_spreadsheet_tabs", return_value=fake_tabs), \
             mock.patch.object(mod, "get_all_rows", return_value=unknown_live):
            with self.assertRaises(RuntimeError):
                mod._seed_single_spreadsheet("S_J", "https://x", "Jenny", owner_filter="jenny")


    def test_09_hochuli_links_and_full_2tab_restore(self):
        hochuli_item = next((x for x in mod.SEED_PROJECTS if x["slug"] == "hochuli"), None)
        self.assertIsNotNone(hochuli_item)
        rows = mod._build_link_rows_for_project(
            company=hochuli_item["company"],
            partner=mod._normalize_partner_label(hochuli_item["partner"], slug="hochuli"),
            v2_url=hochuli_item["v2_url"],
            full_share_url=hochuli_item["full_share_url"],
            special_demos=hochuli_item["special_demos"],
            original_1to1_url=hochuli_item["original_url"],
            modern_1to1_url=hochuli_item["modern_url"],
            vollversion_url=hochuli_item["vollversion_url"],
            cockpit_light_url=hochuli_item["cockpit_light_url"],
            cockpit_url=hochuli_item["cockpit_url"],
            audit_report_url=hochuli_item["audit_report_url"],
            source_url=hochuli_item["source_url"],
        )
        self.assertEqual(len(rows), 10)
        for r in rows:
            self.assertNotIn("\n", r[4])
            self.assertNotIn("\r", r[4])
        badges = [r[1] for r in rows]
        self.assertEqual(badges.count("🟢 Kunden-Vorschau (Hash)"), 2)
        self.assertEqual(badges.count("🟠 Kunden-Freigabe Vollversion (Hash)"), 2)
        self.assertEqual(badges.count("🔒 Intern (Zero-Trust Login)"), 2)
        self.assertEqual(badges.count("🔵 Intern (Vollversion)"), 1)
        self.assertEqual(badges.count("⚙️ Cockpit Light (Kunde)"), 1)
        self.assertEqual(badges.count("⚙️ Studio Cockpit (Full)"), 1)
        self.assertEqual(badges.count("🌐 Ursprungs-Website"), 1)

        # Erlaubte Slugs fuer Jenny & David
        for allowed in ("hochuli", "hochuli-original", "hochuli-modern", "preview-hochuli-original", "preview-hochuli-modern"):
            mod._assert_sheet_write_allowed(allowed, "Jenny Ettle (JE-MI)", "jenny")
            mod._assert_sheet_write_allowed(allowed, "Jenny Ettle (JE-MI)", None)

        # Blockierte interne Slugs / Partner-Tenancy
        for blocked in ("hochuli-zimmermann", "preview-hochuli-zimmermann", "hiltbrand"):
            with self.assertRaises(RuntimeError):
                mod._assert_sheet_write_allowed(blocked, "Jenny Ettle (JE-MI)", None)
        with self.assertRaises(RuntimeError):
            mod._assert_sheet_write_allowed("autohauser", "David Hügli (Magnet XS)", "jenny")

        # 2-Tab Restore Test (Offerten + Link-Zentrale) & Fail-Closed bei fehlendem Link-Zentrale Backup
        import tempfile, json, hashlib
        with tempfile.TemporaryDirectory() as td:
            td_p = Path(td)
            good_bak = td_p / "bak_good.json"
            bad_bak = td_p / "bak_bad.json"
            offers_sample = [list(mod.OFFERS_HEADERS), ["TRUE", "Hochuli Schlossrued AG (Schlossrued AG)", "CHF 2'600.—", "CHF 4'100.—", "M", "R", "B", "Jenny Ettle (JE-MI)", "D", "S"]]
            links_sample = [list(mod.LINKS_HEADERS)] + rows
            good_bak.write_text(json.dumps({"spreadsheetId": "SID_1", "title": "Jenny", "tabs": {mod.OFFERS_TAB_TITLE: offers_sample, mod.LINKS_TAB_TITLE: links_sample}}), encoding="utf-8")
            bad_bak.write_text(json.dumps({"spreadsheetId": "SID_1", "title": "Jenny", "tabs": {mod.OFFERS_TAB_TITLE: offers_sample}}), encoding="utf-8")
            sums = []
            for p in (good_bak, bad_bak):
                h = hashlib.sha256(p.read_bytes()).hexdigest()
                sums.append(f"{h}  {p.name}")
            (td_p / "checksums.sha256").write_text("\n".join(sums) + "\n", encoding="utf-8")

            calls = []
            def fake_single_shot(method, url, **kwargs):
                calls.append((method, url, kwargs.get("json")))
                return _DummyResp(200, {"values": []})

            with mock.patch.object(mod, "_resolve_offers_tab_meta", return_value={"sheetId": 0, "title": mod.OFFERS_TAB_TITLE}), \
                 mock.patch.object(mod, "_ensure_links_tab_meta", return_value={"sheetId": 111, "title": mod.LINKS_TAB_TITLE}), \
                 mock.patch.object(mod, "_single_shot_request", side_effect=fake_single_shot), \
                 mock.patch.object(mod, "apply_sheet_formatting") as m_fmt_o, \
                 mock.patch.object(mod, "apply_links_sheet_formatting") as m_fmt_l:
                res_bak = mod.restore_sheet_backup("jenny", str(good_bak))
                self.assertTrue(res_bak["ok"])
                self.assertEqual(res_bak["restored_rows"], 2)
                self.assertEqual(res_bak["restored_links_rows"], 11)
                self.assertTrue(m_fmt_o.called)
                self.assertTrue(m_fmt_l.called)
                with self.assertRaises(RuntimeError):
                    mod.restore_sheet_backup("jenny", str(bad_bak))


    def test_10_v3_1_werk_modell_and_david_master_10col(self):
        # 1. Header-Struktur: Einheitlich 10 Spalten fuer Jenny & David mit Spalte D = V3_COLUMN_HEADER
        self.assertEqual(len(mod.OFFERS_HEADERS), 10)
        self.assertEqual(len(mod.DAVID_OFFERS_HEADERS), 10)
        self.assertEqual(mod.OFFERS_HEADERS[3], mod.V3_COLUMN_HEADER)
        self.assertEqual(mod._get_offers_headers(False), mod.OFFERS_HEADERS)
        self.assertEqual(mod._get_offers_headers(True), mod.OFFERS_HEADERS)
        # Tenancy: David-Slugs bleiben fuer Jennys Sheet strikt blockiert
        for david_slug, partner_lbl in (
            ("balance-drive", "David Hügli (Magnet XS)"),
            ("autohauser", "David Hügli (Magnet XS)"),
            ("holz-susi", "Jenny Ettle (JE-MI)"),
            ("imp-marketing", "Jenny Ettle (JE-MI)"),
            ("get-more-sales", "Jenny Ettle (JE-MI)"),
        ):
            with self.assertRaises(RuntimeError):
                mod._assert_sheet_write_allowed(david_slug, partner_lbl, "jenny")

        # 2. v3.2 Werk-Modell: Rechtstexte (impressum/datenschutz) & seasonal-stoerer.json & stellen.json treiben keinen Aufpreis!
        with tempfile.TemporaryDirectory() as td:
            d_mini = Path(td) / "preview-mini"
            d_mini.mkdir()
            for fn in ("index.html", "impressum.html", "datenschutz.html"):
                (d_mini / fn).write_text("<html><body><h1>Mini</h1><form><input name='a'></form></body></html>", encoding="utf-8")
            (d_mini / "stellen.json").write_text('[{"id":"hero","text":"Nur Cockpit-Stellen"}]', encoding="utf-8")
            (d_mini / "seasonal-stoerer.json").write_text('{"stoerer":{"active":true}}', encoding="utf-8")
            calc_mini = mod.calculate_site_complexity_score("mini", "Mini GmbH", "Praxis", site_dir=d_mini)
            self.assertIsNotNone(calc_mini)
            self.assertEqual(calc_mini["pages"], 1)
            self.assertEqual(calc_mini["recommended_num"], 1400)
            self.assertEqual(calc_mini["score_num"], 2.0)
            self.assertEqual(calc_mini["modules"], [])
            self.assertNotIn("Karriere", " ".join(calc_mini["modules"]))
            mini_cell = mod.format_v3_comparison_sheet_cell(calc_mini, "CHF 1'200.—")
            self.assertIn("Basis: Eine Inhaltsseite (CHF 1'400.—)", mini_cell)

            # 6 echte Inhaltsseiten (+ impressum) + Smart-Anfrage + Google Reviews + echtes jobs.html
            d_kmu = Path(td) / "preview-kmu"
            d_kmu.mkdir()
            for fn in ("index.html", "leistungen.html", "team.html", "referenzen.html", "jobs.html", "kontakt.html", "impressum.html"):
                body = "<div class='wizard-step'><button onclick='wpGoStep(2)'>Weiter</button></div><div class='google-reviews'></div>"
                (d_kmu / fn).write_text(f"<html><body>{body}</body></html>", encoding="utf-8")
            calc_kmu = mod.calculate_site_complexity_score("kmu", "KMU AG", "", site_dir=d_kmu)
            self.assertIsNotNone(calc_kmu)
            self.assertEqual(calc_kmu["pages"], 6)
            # 2400 (1400 + 5*200) + 350 (Smart-Anfrage) + 250 (Google) + 300 (Karriere) = 3300
            self.assertEqual(calc_kmu["recommended_num"], 3300)
            self.assertGreater(calc_kmu["score_num"], calc_mini["score_num"])

            cell_txt = mod.format_v3_comparison_sheet_cell(calc_kmu, "CHF 2'400.—")
            self.assertIn("CHF 3'300.— (+ CHF 900.—)", cell_txt)
            self.assertIn("Konzept/Texte separat (100 % Ersteller)", cell_txt)
            self.assertNotIn("\u00df", cell_txt)

        # 3. _verify_single_sheet mit 10 Spalten (Master) vs 9 Spalten (Jenny)
        def fake_verify_master(is_master=True):
            hdrs = mod._get_offers_headers(is_master)
            tab_list = (
                [
                    {"properties": {"sheetId": 1, "title": "🌐 Domain- & Firewall-Matrix", "index": 0}},
                    {"properties": {"sheetId": 111, "title": mod.LINKS_TAB_TITLE, "index": 1}},
                    {"properties": {"sheetId": 0, "title": mod.OFFERS_TAB_TITLE, "index": 2}},
                    {"properties": {"sheetId": 2, "title": "🛡️ Widget- & Embed-Wächter", "index": 3}},
                ]
                if is_master
                else [
                    {"properties": {"sheetId": 111, "title": mod.LINKS_TAB_TITLE, "index": 0}},
                    {"properties": {"sheetId": 0, "title": mod.OFFERS_TAB_TITLE, "index": 1}},
                ]
            )
            def _cell(v, hl=False):
                d = {"userEnteredValue": {"stringValue": v} if not isinstance(v, bool) else {"boolValue": v}}
                if hl:
                    d["hyperlink"] = v
                return d
            row_vals = [
                {"userEnteredValue": {"boolValue": True}, "dataValidation": {"condition": {"type": "BOOLEAN"}}},
                _cell("EWAG / E. Widmer AG (Suhr AG)"),
                _cell("CHF 2'400.—"),
                _cell("CHF 3'250.— (+ CHF 850.—)"),
                _cell("M"),
                _cell("R"),
                _cell("B"),
                _cell("Jenny Ettle (JE-MI)"),
                _cell("D"),
                _cell("S"),
            ]
            offers_rows = [{"values": [_cell(h) for h in hdrs]}, {"values": row_vals}]
            links_rows = [
                {"values": [_cell(h) for h in mod.LINKS_HEADERS]},
                {"values": [_cell("EWAG"), _cell("🟢"), _cell("Orig"), _cell("2S"), _cell("https://vorschau.fastsite.ch/ewagsuhr-v2/", hl=True), _cell(""), _cell("Jenny"), _cell("H")]},
            ]
            def fake_retry(method, url, **kwargs):
                params = kwargs.get("params") or {}
                if "ranges" in params:
                    return _DummyResp(200, {
                        "properties": {"title": "Test"},
                        "sheets": [
                            {"properties": {"sheetId": 0, "title": mod.OFFERS_TAB_TITLE}, "data": [{"rowData": offers_rows}]},
                            {"properties": {"sheetId": 111, "title": mod.LINKS_TAB_TITLE}, "data": [{"rowData": links_rows}]},
                        ],
                    })
                return _DummyResp(200, {"properties": {"title": "Test"}, "sheets": tab_list})
            return fake_retry

        with mock.patch.object(mod, "_request_with_retry", side_effect=fake_verify_master(True)),              mock.patch.object(mod.requests, "get", return_value=_DummyResp(200, {})):
            res_m = mod._verify_single_sheet("S_D", "https://example.com", is_master=True)
            self.assertTrue(res_m["ok"])
            self.assertEqual(len(res_m["offers_headers"]), 10)
            self.assertEqual(res_m["offers_summary"][0]["partner"], "Jenny Ettle (JE-MI)")
            self.assertEqual(res_m["offers_summary"][0]["status"], "S")

        with mock.patch.object(mod, "_request_with_retry", side_effect=fake_verify_master(False)),              mock.patch.object(mod.requests, "get", return_value=_DummyResp(200, {})):
            res_j = mod._verify_single_sheet("S_J", "https://example.com", is_master=False)
            self.assertTrue(res_j["ok"])
            self.assertEqual(len(res_j["offers_headers"]), 10)
            self.assertEqual(res_j["offers_summary"][0]["partner"], "Jenny Ettle (JE-MI)")
            self.assertEqual(res_j["offers_summary"][0]["status"], "S")


    def test_11_match_seed_slug_ignores_seit_in_webseite(self):
        for item in mod.SEED_PROJECTS:
            comp_low = item["company"].lower()
            matched = mod._match_seed_slug_from_row(f"webseite {comp_low} preis", comp_low, mod.SEED_PROJECTS)
            self.assertEqual(matched, item["slug"])
        self.assertEqual(
            mod._match_seed_slug_from_row("https://vorschau.fastsite.ch/seit-vollversion/", "", mod.SEED_PROJECTS),
            "seit",
        )
        self.assertIsNone(mod._match_seed_slug_from_row("webseite ohne url", "", mod.SEED_PROJECTS))

if __name__ == "__main__":
    unittest.main(verbosity=2)
