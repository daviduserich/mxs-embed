#!/usr/bin/env node
/**
 * audit_webpilot_devices.mjs – Playwright 3-Zonen Device-Maschine & Doppel-Systemaugen v2.0 (#UI-01, #UI-06, #UI-13, #UI-14)
 * Nutzt den zentralen Baustein ./lib/system_eyes_core.mjs (18 Mathematisch-Aesthetische Sensoren S-01..S-18)
 * und prueft JEDE anwaehlbare Ansicht, Unterseite, Mobile-Menue & Cockpit-Modal:
 *   - Alle Seiten & Unterseiten in preview-her11/*, preview-hochuli/*, webpilot/*
 *   - Geoeffnetes Mobile-Burger-Menue (375x667) auf allen Kunden- & Marketing-Seiten
 *   - Alle 12 anwaehlbaren Studio-Cockpit-Zustaende (Default, Inline-Edit, Job-Dropdown,
 *     Sections-Modal, Replace-Section-Modal, New-Section-Modal, Images-Modal,
 *     Pages-Directory-Modal, Draft-Panel, Swap-Dock, Log-Modal, Help-Modal) ueber alle 3 Zonen
 */

import fs from 'fs';
import path from 'path';
import http from 'http';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';
import { createRequire } from 'module';
import {
  SYSTEM_EYES_VERSION,
  SYSTEM_EYES_ZONES,
  EMBED_NARROW_ZONE,
  SYSTEM_EYES_SENSORS,
  evaluateSystemEyesInPage
} from './lib/system_eyes_core.mjs';

const require = createRequire('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json');
const { chromium } = require('playwright-core');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TABLET_ZONE = { name: 'tablet_820x1180', width: 820, height: 1180, label: 'Zone 1.5 Tablet (820×1180)' };
const ENABLE_TABLET_ZONE = process.argv.includes('--tablet');

const CHROMIUM_PATHS = [
  '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome',
  '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux/chrome',
  '/home/brainuser/.cache/ms-playwright/chromium_headless_shell-1217/chrome-headless-shell-linux64/chrome-headless-shell'
];

const ALL_PAGES = [
  'preview-her11/index.html',
  'preview-her11/ueber-uns.html',
  'preview-her11/ausbildung.html',
  'preview-her11/lehrbetriebe.html',
  'preview-her11/mach-mit.html',
  'preview-her11/kontakt.html',
  'preview-her11/cockpit.html',
  'preview-fcschlieren/index.html',
  'preview-fcschlieren/herren-1.html',
  'preview-fcschlieren/kontakt.html',
  'preview-fcschlieren/team-update.html',
  'preview-fcschlieren/cockpit.html',
  'preview-fcschlieren-v2/index.html',
  'preview-fcschlieren-v2/herren-1.html',
  'preview-fcschlieren-v2/kontakt.html',
  'preview-fcschlieren-v2/team-update.html',
  'preview-fcschlieren-v2/cockpit.html',
  'preview-fcattiswil/index.html',
  'preview-fcattiswil/herren-1.html',
  'preview-fcattiswil/kontakt.html',
  'preview-fcattiswil/team-update.html',
  'preview-fcattiswil/cockpit.html',
  'preview-scfulenbach/index.html',
  'preview-scfulenbach/herren-1.html',
  'preview-scfulenbach/kontakt.html',
  'preview-scfulenbach/team-update.html',
  'preview-scfulenbach/cockpit.html',
  'preview-hochuli/index.html',
  'preview-hochuli/team.html',
  'preview-hochuli/karriere.html',
  'preview-hochuli/kontakt.html',
  'preview-hochuli/cockpit.html',
  'preview-innere-staerke/index.html',
  'preview-innere-staerke/angebot.html',
  'preview-innere-staerke/ueber-uns.html',
  'preview-innere-staerke/referenzen.html',
  'preview-innere-staerke/kontakt.html',
  'preview-innere-staerke/cockpit.html',
  'preview-innere-staerke-v2/index.html',
  'preview-innere-staerke-v2/kontakt.html',
  'preview-innere-staerke-v2/cockpit.html',
  'preview-frees/index.html',
  'preview-frees/dienstleistungen.html',
  'preview-frees/textilsortiment.html',
  'preview-frees/profil.html',
  'preview-frees/kontakt.html',
  'preview-frees/cockpit.html',
  'preview-frees-v2/index.html',
  'preview-frees-v2/kontakt.html',
  'preview-frees-v2/cockpit.html',
  'preview-herzensarbeit/index.html',
  'preview-herzensarbeit/angebot.html',
  'preview-herzensarbeit/workshops.html',
  'preview-herzensarbeit/ueber-mich.html',
  'preview-herzensarbeit/kontakt.html',
  'preview-herzensarbeit/cockpit.html',
  'preview-herzensarbeit-v2/index.html',
  'preview-herzensarbeit-v2/kontakt.html',
  'preview-herzensarbeit-v2/cockpit.html',
  'preview-imp-marketing/index.html',
  'preview-imp-marketing/leistungen.html',
  'preview-imp-marketing/methode.html',
  'preview-imp-marketing/ueber-uns.html',
  'preview-imp-marketing/kontakt.html',
  'preview-imp-marketing/cockpit.html',
  'preview-imp-marketing-v2/index.html',
  'preview-imp-marketing-v2/leistungen.html',
  'preview-imp-marketing-v2/methode.html',
  'preview-imp-marketing-v2/ueber-uns.html',
  'preview-imp-marketing-v2/kontakt.html',
  'preview-imp-marketing-v2/cockpit.html',
  'preview-joma/index.html',
  'preview-joma/leistungen.html',
  'preview-joma/referenzen.html',
  'preview-joma/ueber-uns.html',
  'preview-joma/kontakt.html',
  'preview-joma/cockpit.html',
  'preview-joma-v2/index.html',
  'preview-joma-v2/kontakt.html',
  'preview-joma-v2/cockpit.html',
  'preview-holz-susi/index.html',
  'preview-holz-susi/leistungen.html',
  'preview-holz-susi/referenzen.html',
  'preview-holz-susi/ueber-uns.html',
  'preview-holz-susi/kontakt.html',
  'preview-holz-susi/cockpit.html',
  'preview-holz-susi-v2/index.html',
  'preview-holz-susi-v2/kontakt.html',
  'preview-holz-susi-v2/cockpit.html',
  'preview-mondocani/index.html',
  'preview-mondocani/leistungen.html',
  'preview-mondocani/referenzen.html',
  'preview-mondocani/ueber-uns.html',
  'preview-mondocani/kontakt.html',
  'preview-mondocani/cockpit.html',
  'preview-mondocani-v2/index.html',
  'preview-mondocani-v2/kontakt.html',
  'preview-mondocani-v2/cockpit.html',
  'preview-die-schule/index.html',
  'preview-die-schule/leistungen.html',
  'preview-die-schule/referenzen.html',
  'preview-die-schule/ueber-uns.html',
  'preview-die-schule/kontakt.html',
  'preview-die-schule/cockpit.html',
  'preview-die-schule-v2/index.html',
  'preview-die-schule-v2/kontakt.html',
  'preview-die-schule-v2/cockpit.html',
  'webpilot/index.html',
  'webpilot/angebot.html',
  'webpilot/ueber-uns.html',
  'webpilot/technologie.html',
  'webpilot/kontakt.html',
  'partner/index.html'
];

const COCKPIT_STATES = [
  {
    id: 'state_archived_banner',
    label: 'archived-variant-banner',
    activeScopeSelector: '#wp-archived-variant-banner',
    open: () => {
      if (typeof window.wpRenderArchivedVariantBanner === 'function') {
        const mockSites = [
          {
            slug: 'preview-joma-v2',
            display_name: 'JOMA Solar GmbH (Zeigeversion)',
            agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
            cockpit_mode: 'full',
            variant_group: 'joma',
            variant_status: 'active_favorite',
            variant_note: 'Mit JOMA am 09.12. besprochen'
          },
          {
            slug: 'preview-joma-original',
            display_name: 'JOMA Solar GmbH (1:1 Original)',
            agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
            cockpit_mode: 'full',
            variant_group: 'joma',
            variant_status: 'archived',
            variant_note: 'Alte 1:1 Original-Fassung'
          }
        ];
        window.wpRenderArchivedVariantBanner(mockSites[1], mockSites, {
          authenticated: true,
          is_partner_portal_allowed: true
        });
      }
    },
    close: () => {
      if (typeof window.wpDismissArchivedBanner === 'function') {
        window.wpDismissArchivedBanner();
      }
    }
  },
  {
    id: 'state_inline_edit',
    label: 'inline-edit-dock',
    activeScopeSelector: '#acp-inline-edit-dock',
    open: () => {
      if (typeof window.acpToggleInlineEdit === 'function') window.acpToggleInlineEdit(true);
    },
    close: () => {
      if (typeof window.acpToggleInlineEdit === 'function') window.acpToggleInlineEdit(false);
    }
  },
  {
    id: 'state_job_dropdown',
    label: 'job-dropdown',
    activeScopeSelector: '#acp-job-dropdown',
    open: () => {
      const dd = document.getElementById('acp-job-dropdown');
      if (dd && !dd.classList.contains('is-open') && typeof window.acpToggleJobDropdown === 'function') {
        window.acpToggleJobDropdown();
      }
    },
    close: () => {
      const dd = document.getElementById('acp-job-dropdown');
      if (dd && dd.classList.contains('is-open') && typeof window.acpToggleJobDropdown === 'function') {
        window.acpToggleJobDropdown();
      }
    }
  },
  {
    id: 'state_sections_modal',
    label: 'sections-modal',
    activeScopeSelector: '#acp-sections-modal',
    open: () => {
      const m = document.getElementById('acp-sections-modal');
      if (m && !m.classList.contains('is-open') && typeof window.acpOpenSectionsModal === 'function') {
        window.acpOpenSectionsModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-sections-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpCloseSectionsModal === 'function') {
        window.acpCloseSectionsModal({ skipConfirm: true });
      }
    }
  },
  {
    id: 'state_sections_modal_stoerer_open',
    label: 'sections-modal-highlighter-open',
    activeScopeSelector: '#acp-sections-modal',
    open: () => {
      const m = document.getElementById('acp-sections-modal');
      if (m && typeof window.acpOpenStoererModal === 'function') {
        window.acpOpenStoererModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-sections-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpCloseSectionsModal === 'function') {
        window.acpCloseSectionsModal({ skipConfirm: true });
      }
    }
  },
  {
    id: 'state_replace_modal',
    label: 'replace-section-modal',
    activeScopeSelector: '#acp-replace-section-modal',
    open: () => {
      if (typeof window.acpOpenReplaceSectionModal === 'function') {
        window.acpOpenReplaceSectionModal('hero');
      }
    },
    close: () => {
      if (typeof window.acpCloseReplaceSectionModal === 'function') {
        window.acpCloseReplaceSectionModal();
      }
    }
  },
  {
    id: 'state_new_section_modal',
    label: 'new-section-modal',
    activeScopeSelector: '#acp-new-section-modal',
    open: () => {
      if (typeof window.acpOpenNewSectionModal === 'function') {
        window.acpOpenNewSectionModal();
      }
    },
    close: () => {
      if (typeof window.acpCloseNewSectionModal === 'function') {
        window.acpCloseNewSectionModal();
      }
    }
  },
  {
    id: 'state_images_modal',
    label: 'images-modal',
    activeScopeSelector: '#acp-images-modal',
    open: () => {
      const m = document.getElementById('acp-images-modal');
      if (m && !m.classList.contains('is-open') && typeof window.acpToggleImagesModal === 'function') {
        window.acpToggleImagesModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-images-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpToggleImagesModal === 'function') {
        window.acpToggleImagesModal();
      }
    }
  },
  {
    id: 'state_directory_modal',
    label: 'directory-modal',
    activeScopeSelector: '#acp-directory-modal',
    open: () => {
      const m = document.getElementById('acp-directory-modal');
      if (m && !m.classList.contains('is-open') && typeof window.acpToggleDirectoryModal === 'function') {
        window.acpToggleDirectoryModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-directory-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpToggleDirectoryModal === 'function') {
        window.acpToggleDirectoryModal();
      }
    }
  },
  {
    id: 'state_draft_panel',
    label: 'draft-panel',
    activeScopeSelector: '#acp-draft-panel',
    shouldAudit: () => {
      const w = document.getElementById('acp-draft-widget');
      return Boolean(w && window.getComputedStyle(w).display !== 'none');
    },
    open: () => {
      const p = document.getElementById('acp-draft-panel');
      if (p && !p.classList.contains('is-open') && typeof window.acpToggleMenu === 'function') {
        window.acpToggleMenu();
      }
    },
    close: () => {
      const p = document.getElementById('acp-draft-panel');
      if (p && p.classList.contains('is-open') && typeof window.acpToggleMenu === 'function') {
        window.acpToggleMenu();
      }
    }
  },
  {
    id: 'state_swap_dock',
    label: 'swap-dock',
    activeScopeSelector: '#acp-swap-dock',
    open: () => {
      if (typeof window.acpSelectSwapImage === 'function' && Array.isArray(window.ACP_BILDER) && window.ACP_BILDER.length > 0) {
        const first = window.ACP_BILDER[0];
        window.acpSelectSwapImage(first.rel_path, first.filename);
      }
    },
    close: () => {
      if (typeof window.acpCancelSwap === 'function') {
        window.acpCancelSwap(true);
      }
    }
  },
  {
    id: 'state_log_modal',
    label: 'log-modal',
    activeScopeSelector: '#acp-log-modal',
    open: () => {
      const m = document.getElementById('acp-log-modal');
      if (m && !m.classList.contains('is-open') && typeof window.acpToggleLogModal === 'function') {
        window.acpToggleLogModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-log-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpToggleLogModal === 'function') {
        window.acpToggleLogModal();
      }
    }
  },
  {
    id: 'state_help_modal',
    label: 'help-modal',
    activeScopeSelector: '#acp-help-modal',
    open: () => {
      const m = document.getElementById('acp-help-modal');
      if (m && !m.classList.contains('is-open') && typeof window.acpToggleHelpModal === 'function') {
        window.acpToggleHelpModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-help-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpToggleHelpModal === 'function') {
        window.acpToggleHelpModal();
      }
    }
  },
  {
    id: 'state_modules_modal',
    label: 'modules-modal',
    activeScopeSelector: '#acp-modules-modal',
    shouldAudit: () => {
      const btn = document.getElementById('acp-btn-open-modules');
      return Boolean(btn && window.getComputedStyle(btn).display !== 'none');
    },
    open: () => {
      const btn = document.getElementById('acp-btn-open-modules');
      const m = document.getElementById('acp-modules-modal');
      if (m && !m.classList.contains('is-open')) {
        if (btn && window.getComputedStyle(btn).display !== 'none') btn.click();
        else if (typeof window.acpOpenModulesModal === 'function') window.acpOpenModulesModal();
      }
    },
    close: () => {
      const m = document.getElementById('acp-modules-modal');
      if (m && m.classList.contains('is-open') && typeof window.acpCloseModulesModal === 'function') {
        window.acpCloseModulesModal();
      }
    }
  },
  {
    id: 'state_design_vibe_modal',
    label: 'design-vibe-modal',
    activeScopeSelector: '#designVibeModal',
    open: () => {
      const m = document.getElementById('designVibeModal');
      if (m && !m.classList.contains('is-open') && typeof window.acpOpenDesignVibeModal === 'function') {
        window.acpOpenDesignVibeModal();
      }
    },
    close: () => {
      const m = document.getElementById('designVibeModal');
      if (m && m.classList.contains('is-open') && typeof window.acpCloseDesignVibeModal === 'function') {
        window.acpCloseDesignVibeModal();
      }
    }
  },
  {
    id: 'state_review_drawer',
    label: 'review-drawer',
    activeScopeSelector: '#acp-review-drawer',
    shouldAudit: () => {
      const b = document.getElementById('acp-btn-toggle-review-pins');
      return Boolean(b && window.getComputedStyle(b).display !== 'none');
    },
    open: () => {
      if (typeof window.acpSetReviewMode === 'function') {
        window.acpSetReviewMode(true);
      }
    },
    close: () => {
      if (typeof window.acpSetReviewMode === 'function') {
        window.acpSetReviewMode(false);
      }
    }
  }
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const parsed = new URL(req.url, 'http://127.0.0.1');
        let pathname = decodeURIComponent(parsed.pathname);
        const safePath = path.normalize(path.join(ROOT_DIR, pathname));
        if (!safePath.startsWith(ROOT_DIR) || !fs.existsSync(safePath) || fs.statSync(safePath).isDirectory()) {
          res.writeHead(404);
          res.end('Not found');
          return;
        }
        const ext = path.extname(safePath).toLowerCase();
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store'
        });
        fs.createReadStream(safePath).pipe(res);
      } catch (e) {
        res.writeHead(500);
        res.end(String(e));
      }
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, baseUrl: `http://127.0.0.1:${server.address().port}` });
    });
    server.on('error', reject);
  });
}

function getChromium() {
  for (const p of CHROMIUM_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('Chromium binary not found');
}

const VISUAL_DNA_CACHE = new Map();

function loadSourceVisualDnaForPage(relPage) {
  const clientPrefix = (relPage || '').split('/')[0];
  if (!clientPrefix || !clientPrefix.startsWith('preview-')) return null;
  if (VISUAL_DNA_CACHE.has(clientPrefix)) return VISUAL_DNA_CACHE.get(clientPrefix);

  const baseSlug = clientPrefix.replace(/^preview-/, '').replace(/-(?:vollversion|vv|v1|v2)$/, '');
  const candidates = [
    path.join(ROOT_DIR, clientPrefix, 'source_visual_dna.json'),
    path.join(ROOT_DIR, 'visual-dna', baseSlug, 'source_visual_dna.json'),
    path.join(ROOT_DIR, 'visual-dna', clientPrefix.replace(/^preview-/, ''), 'source_visual_dna.json')
  ];
  for (const cand of candidates) {
    if (fs.existsSync(cand)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(cand, 'utf-8'));
        VISUAL_DNA_CACHE.set(clientPrefix, parsed);
        return parsed;
      } catch (_) {
        // ignore parse error
      }
    }
  }
  VISUAL_DNA_CACHE.set(clientPrefix, null);
  return null;
}

function resolvePagesFromArgs() {
  const requestedTargets = [];
  for (let i = 2; i < process.argv.length; i++) {
    const arg = process.argv[i];
    if (arg === '--site' && process.argv[i + 1]) {
      requestedTargets.push(process.argv[i + 1]);
      i++;
    } else if (!arg.startsWith('--')) {
      requestedTargets.push(arg);
    }
  }

  if (requestedTargets.length > 0) {
    const collected = [];
    for (const rawTarget of requestedTargets) {
      const cleanRel = rawTarget.replace(/^\/+/, '');
      const directFile = path.join(ROOT_DIR, cleanRel);
      if (cleanRel.endsWith('.html') && fs.existsSync(directFile) && fs.statSync(directFile).isFile()) {
        collected.push(cleanRel);
        continue;
      }
      let siteSlug = path.basename(rawTarget.replace(/\/+$/, ''));
      if (!fs.existsSync(path.join(ROOT_DIR, siteSlug)) && fs.existsSync(path.join(ROOT_DIR, 'preview-' + siteSlug))) {
        siteSlug = 'preview-' + siteSlug;
      }
      const siteDir = path.join(ROOT_DIR, siteSlug);
      if (fs.existsSync(siteDir) && fs.statSync(siteDir).isDirectory()) {
        const htmlFiles = fs.readdirSync(siteDir)
          .filter(f => f.endsWith('.html'))
          .sort()
          .map(f => `${siteSlug}/${f}`);
        collected.push(...htmlFiles);
      }
    }
    if (collected.length > 0) return Array.from(new Set(collected));
  }
  return ALL_PAGES.filter(p => fs.existsSync(path.join(ROOT_DIR, p)));
}

async function auditPageZone(page, relPage, zone, screenshotDir, options = {}) {
  await page.setViewportSize({ width: zone.width, height: zone.height });
  if (options.scrollTargetSelector) {
    await page.evaluate((sel) => {
      const target = document.querySelector(sel);
      if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
      else window.scrollTo(0, 0);
    }, options.scrollTargetSelector);
  } else {
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  await page.waitForTimeout(60);

  const sourceVisualDna = options.sourceVisualDna !== undefined ? options.sourceVisualDna : loadSourceVisualDnaForPage(relPage);
  const mergedOptions = { ...options, sourceVisualDna };

  if (screenshotDir && !mergedOptions.activeScopeSelector && (zone.width === 375 || zone.width === 820 || zone.width === 1440)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
    const slug = relPage.replace(/\//g, '_').replace('.html', '') + '_' + zone.name + '.png';
    await page.screenshot({ path: path.join(screenshotDir, slug), fullPage: false });
  }

  return await page.evaluate(evaluateSystemEyesInPage, { relPage, zone, options: mergedOptions });
}

async function runS27CanarySelfTest() {
  const browser = await chromium.launch({ executablePath: getChromium() });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.setContent(`<!DOCTYPE html>
<html lang="de" data-expected-hero-polarity="light" data-design-mode="evolution">
<head><meta charset="UTF-8"><title>S-27 Canary Dark Hero</title></head>
<body style="margin:0;background:#ffffff;color:#1e293b;font-family:sans-serif;">
  <section class="hero-section" style="background:#18232C;color:#ffffff;padding:80px 40px;">
    <h1>Versehentlich dunkler Hero bei heller Ursprungsseite</h1>
  </section>
</body>
</html>`);
    const findings = await page.evaluate(evaluateSystemEyesInPage, {
      relPage: 'canary-s27/index.html',
      zone: SYSTEM_EYES_ZONES[2],
      options: {
        sourceVisualDna: {
          design_mode: 'evolution',
          sommelier_decisions: {
            polarity_decision: { target_hero_polarity: 'light' }
          }
        }
      }
    });
    const s27Hit = findings.find(f => f.code === 'P1_EVOLUTION_POLARITY_MISMATCH');
    console.log(JSON.stringify({
      ok: Boolean(s27Hit),
      sensor: 'S-27',
      system_eyes_version: SYSTEM_EYES_VERSION,
      triggered_finding: s27Hit || null
    }, null, 2));
    if (!s27Hit) process.exit(1);
  } finally {
    await browser.close();
  }
}

async function main() {
  if (process.argv.includes('--self-test') || process.argv.includes('--self-test-s27')) {
    await runS27CanarySelfTest();
    return;
  }
  const pagesToAudit = resolvePagesFromArgs();
  const { server, baseUrl } = await startServer();
  const browser = await chromium.launch({ executablePath: getChromium() });
  const page = await browser.newPage();
  const allFindings = [];
  const screenshotDir = process.argv.includes('--screenshots') ? '/tmp/webpilot_device_screenshots' : null;
  let totalViewsAudited = 0;

  for (const relPage of pagesToAudit) {
    const isPartnerPage = (relPage === 'partner/index.html');
    const isCockpitPage = relPage.endsWith('cockpit.html');
    const mockAuditAgencies = [
      { id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999', slug: 'je-mi', name: 'Je&Mi Agentur' }
    ];
    const mockAuditSites = [
      {
        slug: 'preview-joma-v2',
        display_name: 'JOMA Solar GmbH (Zeigeversion)',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        variant_group: 'joma',
        variant_status: 'active_favorite',
        variant_note: 'Mit JOMA am 09.12. besprochen',
        review_pins_enabled: true,
        review_pins_open_count: 2,
        review_pins_open_client_count: 1,
        review_pins_open_internal_count: 1,
        review_pins_counts_unavailable: false,
        can_use_review_pins: true,
        can_toggle_review_pins: true
      },
      {
        slug: 'preview-joma',
        display_name: 'JOMA Solar GmbH',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        variant_group: 'joma',
        variant_status: 'alternative',
        variant_note: ''
      },
      {
        slug: 'preview-joma-original',
        display_name: 'JOMA Solar GmbH (1:1 Original)',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        agency_name: 'Magnet-XS',
        agency_slug: 'magnet-xs',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        google_reviews_enabled: true,
        google_place_id: 'ChIJnyPuNjAVkEcR5j5cxVLNnJc',
        google_reviews_fetched_at: '2026-12-13T22:15:00+00:00',
        variant_group: 'joma',
        variant_status: 'archived',
        variant_note: 'Alte 1:1 Original-Fassung'
      },
      {
        slug: 'preview-holz-susi',
        display_name: 'Holz-Susi GmbH',
        agency_id: '11111111-1111-1111-1111-111111111111',
        agency_name: 'Je&Mi Agentur',
        agency_slug: 'je-mi',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        google_reviews_enabled: false,
        google_place_id: null,
        google_reviews_fetched_at: null,
        review_pins_enabled: true,
        review_pins_open_count: 2,
        review_pins_open_client_count: 1,
        review_pins_open_internal_count: 1,
        review_pins_counts_unavailable: false,
        can_use_review_pins: true,
        can_toggle_review_pins: true
      },
      {
        slug: 'preview-her11',
        display_name: 'Hermann Architektur',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        agency_name: 'Magnet-XS',
        agency_slug: 'magnet-xs',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        google_reviews_enabled: false,
        google_place_id: null,
        google_reviews_fetched_at: null,
        variant_group: 'her11',
        variant_status: 'active_favorite',
        review_pins_enabled: false,
        review_pins_open_count: 2,
        review_pins_open_client_count: 1,
        review_pins_open_internal_count: 1,
        review_pins_counts_unavailable: false,
        can_use_review_pins: true,
        can_toggle_review_pins: true,
        can_edit_drive_folder: true,
        drive_folder_url: ''
      },
      {
        slug: 'preview-holz-susi-original',
        display_name: 'Holz-Susi GmbH (1:1 Original)',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        agency_name: 'Magnet-XS',
        agency_slug: 'magnet-xs',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        google_reviews_enabled: false,
        google_place_id: null,
        google_reviews_fetched_at: null,
        variant_group: 'holz-susi',
        variant_status: 'active_favorite',
        variant_note: 'Live unter holz-susi.ch',
        can_edit_drive_folder: true,
        drive_folder_url: 'https://drive.google.com/drive/folders/1AuditMockHolzSusi01',
        live_domain: 'holz-susi.ch',
        live_health: {
          domain: 'holz-susi.ch',
          status: 'live_ok',
          http_status: 200,
          latency_ms: 82,
          checked_at: '2026-12-13T10:00:00Z'
        }
      },
      {
        slug: 'hiltbrand',
        display_name: 'Hiltbrand Gebäudehüllen AG',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        agency_name: 'Magnet-XS',
        agency_slug: 'magnet-xs',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        google_reviews_enabled: false,
        variant_group: 'hiltbrand',
        variant_status: 'alternative',
        live_domain: null,
        live_kind: 'widget',
        live_label: 'Stellen-Widget',
        live_url: 'https://dachdecker-berneroberland.ch/jobs/',
        live_health: null
      },
      {
        slug: 'cotra',
        display_name: 'COTRA Autotransport AG',
        agency_id: '5dd1c1de-4386-4a8c-9a21-c2e58c388999',
        agency_name: 'Magnet-XS',
        agency_slug: 'magnet-xs',
        cockpit_mode: 'full',
        effective_mode: 'full',
        effective_role: 'platform_owner',
        google_reviews_enabled: false,
        variant_group: 'cotra',
        variant_status: 'alternative',
        live_domain: null,
        live_kind: 'landingpage',
        live_label: 'Stellen-Landingpage',
        live_url: 'https://embed.magnet-xs.ch/cotra/',
        live_health: null
      }
    ];
    const mockOwnLiveSites = [
      { domain: 'fastsite.ch', label: 'FastSite Produkt-Website', kind: 'product', live_health: { domain: 'fastsite.ch', status: 'live_ok', http_status: 200, latency_ms: 64, checked_at: '2026-12-15T10:00:00Z' } },
      { domain: 'mxs-talent-solutions.com', label: 'mXs Talent Solutions', kind: 'own_site', live_health: { domain: 'mxs-talent-solutions.com', status: 'live_ok', http_status: 200, latency_ms: 71, checked_at: '2026-12-15T10:00:00Z' } },
      { domain: 'www.unsere-stellen.ch', label: 'Unsere-Stellen Karriere-Portal', kind: 'own_site', live_health: { domain: 'www.unsere-stellen.ch', status: 'live_ok', http_status: 200, latency_ms: 95, checked_at: '2026-12-15T10:00:00Z' } },
      { domain: 'kmu-kalender.ch', label: 'KMU-Kalender', kind: 'product', live_health: { domain: 'kmu-kalender.ch', status: 'live_ok', http_status: 200, latency_ms: 88, checked_at: '2026-12-15T10:00:00Z' } },
      { domain: 'acp-authentic-content-pilot.com', label: 'Authentic Content Pilot (ACP)', kind: 'product', live_health: { domain: 'acp-authentic-content-pilot.com', status: 'live_ok', http_status: 200, latency_ms: 77, checked_at: '2026-12-15T10:00:00Z' } }
    ];
    const mockLiveWidgets = [
      { id: 'career:hiltbrand', kind: 'career', mandant: 'Hiltbrand Gebäudehüllen AG', label: 'Stellen-Widget Dachdecker EFZ', site_slug: 'hiltbrand', status: 'live_ok', latency_ms: 117, checked_at: '2026-12-15T10:00:00Z', embedded_live: true, url: 'https://dachdecker-berneroberland.ch/jobs/' },
      { id: 'career_landing:cotra', kind: 'career_landing', mandant: 'COTRA Autotransport AG', label: 'Stellen-Landingpage Chauffeur Kat. CE', site_slug: 'cotra', status: 'live_ok', latency_ms: 92, checked_at: '2026-12-15T10:00:00Z', embedded_live: true, url: 'https://embed.magnet-xs.ch/cotra/' },
      { id: 'social:je-mi', kind: 'social', mandant: 'JE-MI', label: 'ACP Social-Media-Widget (IG/LI)', site_slug: null, status: 'live_ok', latency_ms: 210, checked_at: '2026-12-15T10:00:00Z', embedded_live: false, url: '' },
      { id: 'podcast:melcos-gmbh', kind: 'podcast', mandant: 'Melcos GmbH (Fabian Spitzli)', label: 'CHEFSACH Podcast-Widget', site_slug: null, status: 'live_ok', latency_ms: 185, checked_at: '2026-12-15T10:00:00Z', embedded_live: true, url: 'https://www.melcos.ch/' },
      { id: 'google_reviews:preview-joma-original', kind: 'google_reviews', mandant: 'JOMA Solar GmbH', label: 'Google-Bewertungen (48h-Cache)', site_slug: 'preview-joma-original', status: 'live_ok', latency_ms: 162, checked_at: '2026-12-15T10:00:00Z', embedded_live: true, url: 'https://vorschau.fastsite.ch/joma-original/referenzen.html' }
    ];
    const mockAuthMeRoute = async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          authenticated: true,
          is_platform: true,
          is_partner_portal_allowed: true,
          can_manage_team: true,
          highest_role: 'platform_owner',
          owned_agency_ids: [],
          partner_id: 'david',
          email: 'audit@magnet-xs.ch',
          sites: mockAuditSites,
          agencies: mockAuditAgencies,
          own_live_sites: mockOwnLiveSites,
          live_widgets: mockLiveWidgets
        })
      });
    };
    const mockPartnerApiRoute = async (route) => {
      const reqUrl = route.request().url();
      if (reqUrl.includes('/lead-email-routing/check-domain')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            domain: 'hochuli-schlossrued.ch',
            is_freemail: false,
            is_synthetic: false,
            is_stage_a_domain: false,
            dkim_found: true,
            dkim_record_host: 'resend._domainkey.hochuli-schlossrued.ch',
            dkim_check_error: false,
            note: 'DKIM-Eintrag unter resend._domainkey gefunden.'
          })
        });
        return;
      }
      if (reqUrl.includes('/lead-email-routing')) {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            file_sha256: '0'.repeat(64),
            stage_a_email: 'anfrage@fastsite-mail.ch',
            stage_a_domain: 'fastsite-mail.ch',
            tenants: [
              {
                base_slug: 'hochuli',
                company_name: 'Hochuli Schlossrued AG',
                default_email: 'info@hochuli-schlossrued.ch',
                partner_id: 'david',
                variant_keys: ['hochuli'],
                variant_count: 1,
                variant_drift: false,
                live_routing_enabled: false,
                live_routing_drift: false,
                route_confirmation_overrides: [],
                sender_mode: 'default',
                alias_local: '',
                sender_email: '',
                sender_display_name: '',
                reply_to: '',
                send_customer_confirmation: 'default'
              },
              {
                base_slug: 'joma',
                company_name: 'JOMA Solar GmbH',
                default_email: 'info@joma-solar.ch',
                partner_id: 'david',
                variant_keys: ['joma', 'joma-v1', 'joma-v2', 'joma-vollversion', 'joma-vv'],
                variant_count: 5,
                variant_drift: false,
                live_routing_enabled: true,
                live_routing_drift: false,
                route_confirmation_overrides: [],
                sender_mode: 'alias',
                alias_local: 'joma',
                sender_email: 'joma@fastsite-mail.ch',
                sender_display_name: 'JOMA Solar GmbH',
                reply_to: 'anfragen@joma-solar.ch',
                send_customer_confirmation: 'on'
              }
            ]
          })
        });
        return;
      }
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, partners: [], jobs: [] })
      });
    };
    const mockReviewPinsStore = [
      {
        id: '11111111-1111-4111-8111-111111111101',
        pin_number: 1,
        site_slug: 'preview-her11',
        page: 'index.html',
        viewport: 'desktop',
        pin_type: 'point',
        css_selector: 'h1',
        section_id: 'sec-hero',
        data_slot: null,
        x_pct: 42.5,
        y_pct: 36.0,
        w_pct: null,
        h_pct: null,
        comment: 'Headline etwas grösser setzen.',
        visibility: 'internal',
        author_role: 'platform_owner',
        author_email: 'audit@magnet-xs.ch',
        status: 'open',
        created_at: '2026-12-14T10:00:00Z'
      },
      {
        id: '11111111-1111-4111-8111-111111111102',
        pin_number: 2,
        site_slug: 'preview-her11',
        page: 'index.html',
        viewport: 'desktop',
        pin_type: 'rect',
        css_selector: 'section',
        section_id: 'sec-hero',
        data_slot: null,
        x_pct: 18.0,
        y_pct: 22.0,
        w_pct: 34.0,
        h_pct: 16.0,
        comment: 'Bildabstand oben prüfen.',
        visibility: 'client',
        author_role: 'client_owner',
        author_email: 'kunde@her11.ch',
        status: 'open',
        created_at: '2026-12-14T10:05:00Z'
      }
    ];
    const mockReviewPinsRoute = async (route) => {
      const req = route.request();
      const method = req.method();
      const urlObj = new URL(req.url());
      if (method === 'GET') {
        const siteSlug = urlObj.searchParams.get('site') || 'preview-her11';
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            site_slug: siteSlug,
            review_pins_enabled: true,
            is_internal_reviewer: true,
            truncated: false,
            next_after_pin: null,
            pins: mockReviewPinsStore
          })
        });
        return;
      }
      if (method === 'POST' && !urlObj.pathname.endsWith('/update')) {
        let payload = {};
        try { payload = req.postDataJSON() || {}; } catch (_) {}
        const created = {
          id: '11111111-1111-4111-8111-111111111' + String(100 + mockReviewPinsStore.length + 1),
          pin_number: mockReviewPinsStore.length + 1,
          site_slug: payload.site_slug || 'preview-her11',
          page: payload.page || 'index.html',
          viewport: payload.viewport || 'desktop',
          pin_type: payload.pin_type || 'point',
          css_selector: payload.css_selector || 'body',
          section_id: payload.section_id || null,
          data_slot: payload.data_slot || null,
          x_pct: typeof payload.x_pct === 'number' ? payload.x_pct : 50,
          y_pct: typeof payload.y_pct === 'number' ? payload.y_pct : 50,
          w_pct: payload.w_pct ?? null,
          h_pct: payload.h_pct ?? null,
          comment: payload.comment || '',
          visibility: payload.visibility || 'internal',
          author_role: 'platform_owner',
          author_email: 'audit@magnet-xs.ch',
          status: 'open',
          created_at: new Date().toISOString()
        };
        mockReviewPinsStore.push(created);
        await route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, pin: created }) });
        return;
      }
      if (method === 'POST' && urlObj.pathname.endsWith('/update')) {
        let payload = {};
        try { payload = req.postDataJSON() || {}; } catch (_) {}
        const parts = urlObj.pathname.split('/');
        const pid = parts[parts.length - 2];
        const found = mockReviewPinsStore.find((x) => x.id === pid) || mockReviewPinsStore[0];
        if (found && payload.status) found.status = payload.status;
        if (found && typeof payload.comment === 'string') found.comment = payload.comment;
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pin: found }) });
        return;
      }
      if (method === 'DELETE') {
        const parts = urlObj.pathname.split('/');
        const pid = parts[parts.length - 1];
        const idx = mockReviewPinsStore.findIndex((x) => x.id === pid);
        if (idx >= 0) mockReviewPinsStore.splice(idx, 1);
        await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
        return;
      }
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    };
    const mockGoogleReviewsRoute = async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          enabled: true,
          cache_status: 'hit',
          fetched_at: '2026-12-09T10:00:00Z',
          place_name: 'JOMA Solar GmbH',
          rating: 4.9,
          user_rating_count: 37,
          google_maps_uri: 'https://maps.google.com/?cid=10924832551476149990',
          reviews: [
            {
              author_name: 'Peter Keller',
              initials: 'PK',
              rating: 5,
              relative_time: 'vor 2 Monaten',
              publish_time: '2026-10-12T09:30:00Z',
              text: 'Von der ersten Dachbegehung bis zur Inbetriebnahme lief alles terminlich sauber, transparent und handwerklich einwandfrei.'
            },
            {
              author_name: 'Sandra Meier',
              initials: 'SM',
              rating: 5,
              relative_time: 'vor 3 Monaten',
              publish_time: '2026-09-05T14:00:00Z',
              text: 'Sehr kompetente Beratung rund um die Indach-Solaranlage und den Batteriespeicher. Besonders die saubere Koordination aller Baueingaben und die freundliche Art des gesamten Montageteams vor Ort in Wettingen haben uns überzeugt. Wir empfehlen das Team gerne jederzeit weiter.'
            },
            {
              author_name: 'Lukas Widmer',
              initials: 'LW',
              rating: 5,
              relative_time: 'vor 4 Monaten',
              publish_time: '2026-08-18T11:15:00Z',
              text: ''
            },
            {
              author_name: 'Martin Huber',
              initials: 'MH',
              rating: 5,
              relative_time: 'vor 5 Monaten',
              publish_time: '2026-07-02T08:45:00Z',
              text: 'Zuverlässiger Partner im Aargau. Klare Offerte ohne versteckte Posten.'
            },
            {
              author_name: 'Beatrice Frei',
              initials: 'BF',
              rating: 4,
              relative_time: 'vor 6 Monaten',
              publish_time: '2026-06-11T16:20:00Z',
              text: 'Sehr gute Arbeit auf unserem Einfamilienhaus, schnelle Rückmeldung auf Fragen.'
            }
          ]
        })
      });
    };
    if (isPartnerPage) {
      await page.route('**/api/auth/me', mockAuthMeRoute);
      await page.route('**/api/partner/**', mockPartnerApiRoute);
      await page.route('**/api/auth/review-pins**', mockReviewPinsRoute);
    } else {
      if (isCockpitPage) {
        await page.route('**/api/auth/me', mockAuthMeRoute);
        await page.route('**/api/auth/review-pins**', mockReviewPinsRoute);
      }
      await page.route('**/api/google-reviews*', mockGoogleReviewsRoute);
    }
    await page.goto(`${baseUrl}/${relPage}`, { waitUntil: 'networkidle' });

    // 1. Standard 3-Zone Audit (+ optional Tablet 820x1180 via --tablet, #UI-26)
    const activeZones = ENABLE_TABLET_ZONE ? [SYSTEM_EYES_ZONES[0], TABLET_ZONE, SYSTEM_EYES_ZONES[1], SYSTEM_EYES_ZONES[2]] : SYSTEM_EYES_ZONES;
    for (const zone of activeZones) {
      const f = await auditPageZone(page, relPage, zone, screenshotDir);
      allFindings.push(...f);
      totalViewsAudited++;

      // 2a. Blueprint Preview Modal (#wpBlueprintModal) on V2 / Zeigeversion pages across all 3 Zones
      const openedBlueprint = await page.evaluate(() => {
        if (typeof window.wpOpenBlueprintModal === 'function') {
          window.wpOpenBlueprintModal('Angebots-Vertiefung & Seminar-Programme', '1:1 Executive-Coaching, 9 Levels Workshops & MentalFitnessCenter', 'Christine Wüest & Nino Paneduro');
          const m = document.getElementById('wpBlueprintModal');
          return (m && m.classList.contains('open')) ? '#wpBlueprintModal' : null;
        }
        if (typeof window.wpOpenBlueprint === 'function') {
          window.wpOpenBlueprint('angebot');
          const m = document.getElementById('wpBlueprintModal');
          return (m && m.classList.contains('open')) ? '#wpBlueprintModal' : null;
        }
        return null;
      });
      if (openedBlueprint) {
        await page.waitForTimeout(80);
        const bpf = await page.evaluate(evaluateSystemEyesInPage, {
          relPage: `${relPage}#blueprint-modal`,
          zone,
          options: { activeScopeSelector: openedBlueprint }
        });
        allFindings.push(...bpf);
        totalViewsAudited++;
        await page.evaluate(() => {
          if (typeof window.wpCloseBlueprintModal === 'function') window.wpCloseBlueprintModal();
          if (typeof window.wpCloseBlueprint === 'function') window.wpCloseBlueprint();
        });
        await page.waitForTimeout(50);
      }

      // 2b. Partner Attribution Modal (#wpPartnerModal) on kontakt.html across all 3 Zones
      if (relPage.endsWith('/kontakt.html')) {
        const openedPartner = await page.evaluate(() => {
          if (typeof window.wpOpenPartnerModal === 'function') {
            window.wpOpenPartnerModal('audit');
            const m = document.getElementById('wpPartnerModal');
            return (m && m.classList.contains('open')) ? '#wpPartnerModal' : null;
          }
          return null;
        });
        if (openedPartner) {
          await page.waitForTimeout(80);
          const pf = await page.evaluate(evaluateSystemEyesInPage, {
            relPage: `${relPage}#partner-modal`,
            zone,
            options: { activeScopeSelector: openedPartner }
          });
          allFindings.push(...pf);
          totalViewsAudited++;
          await page.evaluate(() => {
            if (typeof window.wpClosePartnerModal === 'function') window.wpClosePartnerModal();
          });
          await page.waitForTimeout(50);
        }
      }

      // 2. Customer/Marketing Website Mobile Burger Menu State (W1) on 375x667
      if (!relPage.endsWith('cockpit.html') && zone.width === 375) {
        const openedBurger = await page.evaluate(() => {
          const btn = document.querySelector('.nav-burger, #navBurgerBtn, #mobileMenuBtn, [aria-label*="Menü"]');
          if (!btn) return null;
          btn.click();
          const drawer = document.querySelector('#mobileNavDrawer.open, #mobileDrawer.open, #navDrawer.open, .mobile-drawer.open, .nav-drawer.open');
          return drawer ? '#' + (drawer.id || 'mobile-drawer') : null;
        });
        if (openedBurger) {
          await page.waitForTimeout(120);
          if (screenshotDir && relPage.endsWith('/index.html')) {
            const clientPrefix = relPage.split('/')[0];
            await page.screenshot({
              path: path.join(screenshotDir, `${clientPrefix}_index_burger_open_375x667.png`),
              fullPage: false
            });
          }
          const bf = await page.evaluate(evaluateSystemEyesInPage, {
            relPage: `${relPage}#mobile-burger-menu`,
            zone,
            options: { activeScopeSelector: openedBurger }
          });
          allFindings.push(...bf);
          totalViewsAudited++;

          // Close burger menu again
          await page.evaluate(() => {
            const btn = document.querySelector('.nav-burger, #navBurgerBtn, #mobileMenuBtn, [aria-label*="Menü"]');
            if (btn) btn.click();
          });
          await page.waitForTimeout(60);
        }
      }
    }

    // 2c. Partner Studio Interactive States (Tab 1 List, Tab 1 Cards, Tab 2 Intake, Tab 3 Admin 2FA, Tab 3 Admin Email Custom)
    if (relPage === 'partner/index.html') {
      const unlocked = await page.evaluate(({ sites, agencies, ownLiveSites, liveWidgets }) => {
        if (typeof window.wpUnlockStudioForAudit === 'function') {
          window.wpUnlockStudioForAudit(true, sites, agencies, ownLiveSites, liveWidgets);
          const sv = document.getElementById('studioView');
          return (sv && !sv.classList.contains('hidden')) ? '#studioView' : null;
        }
        return null;
      }, { sites: mockAuditSites, agencies: mockAuditAgencies, ownLiveSites: mockOwnLiveSites, liveWidgets: mockLiveWidgets });
      if (!unlocked) {
        throw new Error('FATAL: partner/index.html failed to unlock #studioView for audit (possible /login redirect).');
      }
      const partnerStates = [
        {
          suffix: '#tab1-list',
          setup: () => {
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('projects');
            const bList = document.getElementById('btnViewList');
            if (bList) bList.click();
          }
        },
        {
          suffix: '#tab1-cards',
          setup: () => {
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('projects');
            const bCards = document.getElementById('btnViewCards');
            if (bCards) bCards.click();
          }
        },
        {
          suffix: '#tab2-intake',
          setup: () => {
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('intake');
          }
        },
        {
          suffix: '#tab3-admin-2fa',
          scrollTargetSelector: '#adminLeadEmailSection',
          setup: () => {
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('admin');
            if (typeof window.wpSeedLeadEmailForAudit === 'function') window.wpSeedLeadEmailForAudit();
          }
        },
        {
          suffix: '#tab3-admin-email-custom',
          scrollTargetSelector: '#leadEmailCustomPanel',
          setup: () => {
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('admin');
            if (typeof window.wpSelectLeadEmailModeForAudit === 'function') window.wpSelectLeadEmailModeForAudit('custom_domain');
          }
        },
        {
          suffix: '#sso-variants-archived',
          scrollTargetSelector: '#wpSsoSitesPanel',
          setup: () => {
            if (typeof window.__wpLeadEmailDiscardDraft === 'function') window.__wpLeadEmailDiscardDraft();
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('projects');
            const archBtn = document.getElementById('wpSsoToggleArchivedBtn');
            if (archBtn && archBtn.getAttribute('aria-pressed') !== 'true') archBtn.click();
          }
        },
        {
          suffix: '#live-filter',
          setup: () => {
            if (typeof window.__wpLeadEmailDiscardDraft === 'function') window.__wpLeadEmailDiscardDraft();
            if (typeof window.wpCloseFocusForAudit === 'function') window.wpCloseFocusForAudit(true);
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('projects');
            const liveFilterBtn = document.getElementById('wpSsoFilterLive');
            if (liveFilterBtn && liveFilterBtn.getAttribute('aria-pressed') !== 'true') liveFilterBtn.click();
          }
        },
        {
          suffix: '#own-live-sites',
          setup: () => {
            if (typeof window.__wpLeadEmailDiscardDraft === 'function') window.__wpLeadEmailDiscardDraft();
            if (typeof window.wpCloseFocusForAudit === 'function') window.wpCloseFocusForAudit(true);
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('own-sites');
          }
        },
        {
          suffix: '#live-widgets',
          setup: () => {
            if (typeof window.__wpLeadEmailDiscardDraft === 'function') window.__wpLeadEmailDiscardDraft();
            if (typeof window.wpCloseFocusForAudit === 'function') window.wpCloseFocusForAudit(true);
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('widgets');
          }
        },
        {
          suffix: '#focus-live',
          setup: () => {
            if (typeof window.__wpLeadEmailDiscardDraft === 'function') window.__wpLeadEmailDiscardDraft();
            if (typeof window.wpSwitchStudioTab === 'function') window.wpSwitchStudioTab('projects');
            if (typeof window.setWpSsoFilterMode === 'function') window.setWpSsoFilterMode('live');
            const trig = document.querySelector('#wpSsoGrid .wp-sso-row-trigger');
            if (trig) trig.click();
          }
        }
      ];
      for (const pState of partnerStates) {
        await page.evaluate(pState.setup);
        await page.waitForTimeout(150);
        for (const zone of SYSTEM_EYES_ZONES) {
          const sf = await auditPageZone(
            page,
            `${relPage}${pState.suffix}`,
            zone,
            screenshotDir,
            pState.scrollTargetSelector ? { scrollTargetSelector: pState.scrollTargetSelector } : {}
          );
          allFindings.push(...sf);
          totalViewsAudited++;
        }
      }
      await page.evaluate(() => {
        if (typeof window.wpCloseFocusForAudit === 'function') window.wpCloseFocusForAudit(true);
        if (typeof window.setWpSsoFilterMode === 'function') window.setWpSsoFilterMode('all');
      });
      await page.unroute('**/api/auth/me', mockAuthMeRoute);
      await page.unroute('**/api/partner/**', mockPartnerApiRoute);
      await page.unroute('**/api/auth/review-pins**', mockReviewPinsRoute);
    }

    if (!isPartnerPage) {
      await page.unroute('**/api/google-reviews*', mockGoogleReviewsRoute);
    }

    // 3. Studio Cockpit Interactive State-Walker (All 11 Additional States x 3 Zones)
    if (relPage.endsWith('cockpit.html')) {
      const clientPrefix = relPage.split('/')[0];
      for (const state of COCKPIT_STATES) {
        if (typeof state.shouldAudit === 'function') {
          const canRun = await page.evaluate(state.shouldAudit);
          if (!canRun) continue;
        }
        for (const zone of SYSTEM_EYES_ZONES) {
          await page.setViewportSize({ width: zone.width, height: zone.height });
          await page.evaluate(state.open);
          if (state.id === 'state_images_modal') {
            await page.evaluate(async () => {
              const imgs = Array.from(document.querySelectorAll('#acp-images-modal img'));
              for (const im of imgs) { im.loading = 'eager'; }
              await Promise.all(imgs.map(im => im.complete ? Promise.resolve() : new Promise(r => { im.onload = r; im.onerror = r; setTimeout(r, 800); })));
            });
          }
          await page.waitForTimeout((state.id === 'state_sections_modal' || state.id === 'state_review_drawer') ? 280 : 120);

          if (screenshotDir && (zone.width === 1440 || zone.width === 375)) {
            fs.mkdirSync(screenshotDir, { recursive: true });
            const shotName = `${clientPrefix}_cockpit_${state.id}_${zone.width}x${zone.height}.png`;
            await page.screenshot({ path: path.join(screenshotDir, shotName), fullPage: false });
          }

          const sf = await page.evaluate(evaluateSystemEyesInPage, {
            relPage: `${relPage}#${state.label}`,
            zone,
            options: { activeScopeSelector: state.activeScopeSelector }
          });
          allFindings.push(...sf);
          totalViewsAudited++;

          await page.evaluate(state.close);
          await page.waitForTimeout(60);
        }
      }
      await page.unroute('**/api/auth/me', mockAuthMeRoute);
      await page.unroute('**/api/auth/review-pins**', mockReviewPinsRoute);
    }

    // 4. 300px Embed-Schlauch Check (?embed=true) fuer Live-Karriere-Widgets
    if ((relPage.startsWith('zurbuchen/') || relPage.startsWith('hiltbrand/') || relPage.startsWith('hochuli-zimmermann/')) &&
        !relPage.endsWith('cockpit.html') &&
        relPage !== 'hiltbrand/Hiltbrand_Dachdecker.html') {
      await page.goto(`${baseUrl}/${relPage}?embed=true`, { waitUntil: 'networkidle' });
      const ef = await auditPageZone(page, `${relPage}?embed=true`, EMBED_NARROW_ZONE, screenshotDir);
      allFindings.push(...ef);
      totalViewsAudited++;
    }
  }

  await browser.close();
  server.close();

  if (screenshotDir) {
    try {
      execFileSync('python3', [path.join(__dirname, 'build_system_eyes_filmstrips.py')], { stdio: 'inherit' });
    } catch (e) {
      console.error('[WARN] Filmstrip build failed:', e.message);
    }
  }

  const p1 = allFindings.filter(f => f.severity === 'P1');
  const p2 = allFindings.filter(f => f.severity === 'P2');
  console.log(`=== DOPPEL-SYSTEMAUGEN v${SYSTEM_EYES_VERSION} AUDIT: ${pagesToAudit.length} Pages | ${totalViewsAudited} Interactive & Device Views | ${SYSTEM_EYES_SENSORS.length} Sensors ===`);
  console.log(`P1 Findings: ${p1.length} | P2 Findings: ${p2.length}`);
  for (const f of allFindings) {
    console.log(`[${f.severity}] [${f.code}] ${f.page} (${f.zone}) :: ${f.selector} ("${f.element}") -> ${f.details}`);
  }
  if (p1.length > 0 || p2.length > 0) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
