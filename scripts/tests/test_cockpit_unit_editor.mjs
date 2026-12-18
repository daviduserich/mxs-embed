import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json');
const { chromium } = require('playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const templateJs = fs.readFileSync(path.join(ROOT, 'templates/cockpit-script-template.js'), 'utf8');
const templateHtml = fs.readFileSync(path.join(ROOT, 'templates/cockpit-app.html'), 'utf8');

// 0. Static Safari & Swiss-German checks
assert.equal(templateJs.includes('(?<='), false, 'Safari lookbehind (?<=) verboten');
assert.equal(templateJs.includes('(?<!'), false, 'Safari lookbehind (?<!) verboten');
assert.equal(templateJs.includes('\u00df'), false, 'Eszett in JS verboten');
assert.equal(templateJs.includes('\u2014'), false, 'Em-Dash in JS verboten');
assert.equal(templateHtml.includes('\u00df'), false, 'Eszett in HTML verboten');
assert.equal(templateHtml.includes('\u2014'), false, 'Em-Dash in HTML verboten');

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const mime = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.json': 'application/json',
    };
    const srv = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      if (cleanUrl.startsWith('/api/publish-career/section-hashes')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true, hashes: {}, movable_groups: [] }));
        return;
      }
      if (cleanUrl.startsWith('/api/publish-career/')) {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      let fp = path.join(rootDir, cleanUrl.replace(/^\/+/, ''));
      if (!fs.existsSync(fp) || fs.statSync(fp).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(fp).toLowerCase();
      res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
      fs.createReadStream(fp).pipe(res);
    });
    srv.listen(0, '127.0.0.1', () => {
      resolve({ server: srv, port: srv.address().port });
    });
  });
}

const { server, port } = await startStaticServer(ROOT);
let browser;
try {
  const pwCache = '/home/brainuser/.cache/ms-playwright';
  const candidates = [
    '/usr/bin/chromium',
    '/usr/bin/google-chrome',
  ];
  if (fs.existsSync(pwCache)) {
    for (const d of fs.readdirSync(pwCache).sort().reverse()) {
      candidates.unshift(path.join(pwCache, d, 'chrome-headless-shell-linux64/chrome-headless-shell'));
      candidates.unshift(path.join(pwCache, d, 'chrome-linux/chrome'));
    }
  }
  const executablePath = candidates.find(c => fs.existsSync(c));
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  // Stub auth / Supabase calls in test offline run
  await page.route('https://**/*', (route) => route.abort());

  await page.goto(`http://127.0.0.1:${port}/preview-holz-susi-original/cockpit.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#acp-widget-viewport');
  await page.waitForFunction(() => {
    const f = document.getElementById('acp-widget-viewport');
    return f && f.contentDocument && f.contentDocument.body && f.contentDocument.querySelectorAll('section').length > 0;
  }, { timeout: 15000 });

  // Override Light-Mode Auth check to Full Mode for M3-M6 unit run
  const res = await page.evaluate(() => {
    window.acpIsLightMode = () => false;
    window.acpInlineEditActive = true;
    const iframe = document.getElementById('acp-widget-viewport');
    const doc = iframe.contentDocument;

    // Add an anchor/for/aria test inside first .ref-project and a hidden section + a movable ul/li test section
    const listSec = doc.createElement('section');
    listSec.id = 'liste-negativ-test';
    listSec.setAttribute('data-section', 'liste-negativ-test');
    listSec.innerHTML = '<h2>Liste</h2><ul><li class="row-item">Eins</li><li class="row-item">Zwei</li></ul><div id="box-src"><label for="inp-src">L</label><input id="inp-src"><a href="#box-src">Link</a></div>';
    doc.body.appendChild(listSec);

    const hiddenSleep = doc.querySelector('section[data-section]:not(#referenzen)');
    if (hiddenSleep) hiddenSleep.setAttribute('data-wp-hidden', 'true');

    // Run Inline Edit (discovers repeatable units + binds toolbar + editables)
    window.acpApplyInlineEditToIframe(doc);

    // M3: Holz-Susi Unit Discovery & Split/List Exclusions
    const refProjects = doc.querySelectorAll('#referenzen .ref-project[data-acp-unit-item="1"]');
    const dlCards = doc.querySelectorAll('#dienstleistungen .dl-card[data-acp-unit-item="1"]');
    const splitHits = doc.querySelectorAll('.split-editorial [data-acp-unit-item="1"], .split-editorial[data-acp-unit-item="1"], .ref-pair-grid[data-acp-unit-item="1"], #top-bar [data-acp-unit-item="1"], #footer [data-acp-unit-item="1"]');
    const liNegHits = doc.querySelectorAll('#liste-negativ-test li[data-acp-unit-item="1"]');

    // M3 Light-Mode guard check
    window.acpIsLightMode = () => true;
    const lightFound = window.acpDiscoverRepeatableUnits(doc);
    window.acpIsLightMode = () => false;
    window.acpDiscoverRepeatableUnits(doc);

    // M4: Duplicate Unit (after & before) + unique slot/id/for/#anchor + no tab reset
    const origCount = doc.querySelectorAll('#referenzen .ref-project').length;
    const firstProj = doc.querySelector('#referenzen .ref-project');
    firstProj.setAttribute('id', 'proj-eins');
    const firstImg = firstProj.querySelector('img');
    if (firstImg && !firstImg.getAttribute('data-slot')) firstImg.setAttribute('data-slot', 'proj-img-one');
    const lbl = doc.createElement('label');
    lbl.setAttribute('for', 'proj-eins');
    const anch = doc.createElement('a');
    anch.setAttribute('href', '#proj-eins');
    firstProj.appendChild(lbl);
    firstProj.appendChild(anch);

    const dupAfter = window.acpDuplicateUnit(doc, firstProj, 'after');
    const dupBefore = window.acpDuplicateUnit(doc, firstProj, 'before');
    const afterCount = doc.querySelectorAll('#referenzen .ref-project').length;

    const allSlotsLower = Array.from(doc.querySelectorAll('[data-slot]')).map(el => el.getAttribute('data-slot').toLowerCase());
    const uniqueSlotsLower = new Set(allSlotsLower);
    const allIdsLower = Array.from(doc.querySelectorAll('[id]')).map(el => el.getAttribute('id').toLowerCase());
    const uniqueIdsLower = new Set(allIdsLower);

    const dupAfterId = dupAfter.getAttribute('id');
    const dupAfterFor = dupAfter.querySelector('label').getAttribute('for');
    const dupAfterHref = dupAfter.querySelector('a[href^="#"]').getAttribute('href');
    const dupAfterEditableCount = dupAfter.querySelectorAll('[contenteditable="true"][data-acp-editable="true"]').length;
    const dirtyContainsRef = window.acpDirtySections.has('referenzen');
    const unitEditedContainsRef = window.acpUnitEditedSections.has('referenzen');

    // M4b: acpMakeCloneUniqueAttributes on hero-like clone: assigns missing <img> data-slot & downgrades <h1> -> <h2>
    const secCloneTest = doc.createElement('section');
    secCloneTest.innerHTML = '<h1 class="big-title">Titel</h1><img src="images/no-slot.jpg" alt="Ohne Slot">';
    const used = window.acpCollectUsedDocIdentifiers(doc);
    window.acpMakeCloneUniqueAttributes(secCloneTest, used.slots, used.ids, { assignMissingImgSlots: true, downgradeH1: true, slotPrefix: 'hero-kopie' });
    const h1Remain = secCloneTest.querySelectorAll('h1').length;
    const h2Now = secCloneTest.querySelectorAll('h2.big-title').length;
    const assignedImgSlot = secCloneTest.querySelector('img').getAttribute('data-slot');

    // M5: Move up/down & N -> 1 remove guard
    const dlListBeforeMove = Array.from(doc.querySelectorAll('#dienstleistungen .dl-card')).map(el => (el.textContent || '').trim().slice(0, 20));
    const dlFirst = doc.querySelector('#dienstleistungen .dl-card');
    const dlFirstText = (dlFirst.textContent || '').trim().slice(0, 20);
    window.acpMoveUnit(doc, dlFirst, 'down');
    const dlAfterDown = Array.from(doc.querySelectorAll('#dienstleistungen .dl-card')).map(el => (el.textContent || '').trim().slice(0, 20));
    window.acpMoveUnit(doc, dlFirst, 'up');
    const dlAfterUp = Array.from(doc.querySelectorAll('#dienstleistungen .dl-card')).map(el => (el.textContent || '').trim().slice(0, 20));

    // Reduce .dl-card siblings down to 1 and verify N -> 1 guard
    while (doc.querySelectorAll('#dienstleistungen .dl-card').length > 1) {
      const rmOk = window.acpRemoveUnit(doc, doc.querySelectorAll('#dienstleistungen .dl-card')[0]);
      if (!rmOk) break;
    }
    const dlRemainingBeforeLast = doc.querySelectorAll('#dienstleistungen .dl-card').length;
    const lastRemoveBlocked = !window.acpRemoveUnit(doc, doc.querySelector('#dienstleistungen .dl-card'));
    const dlRemainingAfterLast = doc.querySelectorAll('#dienstleistungen .dl-card').length;
    const tbRemoveDisabled = doc.getElementById('acp-active-unit-toolbar').querySelector('[data-unit-act="remove"]').disabled;

    // M6: Focus Mode, acpScanAndRenderSections live-DOM safety, export artifact strip, acpDisableInlineEdit preserves Focus
    window.acpScanAndRenderSections({ forceReset: true });
    const liveStillEditableAfterScan = doc.querySelectorAll('#referenzen [contenteditable="true"]').length;

    const exportedHtml = window.acpCleanSectionElementForExport(doc.getElementById('referenzen'), 'referenzen');
    const hasExportToolbar = exportedHtml.includes('acp-active-unit-toolbar') || exportedHtml.includes('data-acp-unit-item') || exportedHtml.includes('contenteditable') || exportedHtml.includes('acp-unit-hovered');

    window.acpFocusSectionInViewport('referenzen');
    const bannerVisible = document.getElementById('acp-section-focus-banner').style.display !== 'none';
    const refHiddenAttr = doc.getElementById('referenzen').getAttribute('data-acp-focus-hidden');
    const hdrHiddenAttr = doc.querySelector('header, footer').getAttribute('data-acp-focus-hidden');

    // Disable inline edit -> unit toolbar & unit attrs removed, Focus Mode stays INTACT!
    window.acpRemoveInlineEditFromIframe(doc);
    const unitTbAfterDisable = doc.getElementById('acp-active-unit-toolbar');
    const unitMarksAfterDisable = doc.querySelectorAll('[data-acp-unit-item]').length;
    const focusStyleAfterDisable = !!doc.getElementById('acp-focus-mode-styles');
    const focusAttrAfterDisable = doc.querySelector('header, footer').getAttribute('data-acp-focus-hidden');

    window.acpClearSectionFocus();
    const bannerHiddenAfterClear = document.getElementById('acp-section-focus-banner').style.display === 'none';
    const focusAttrAfterClear = doc.querySelectorAll('[data-acp-focus-hidden="1"]').length;
    const wpHiddenStillIntact = hiddenSleep ? hiddenSleep.getAttribute('data-wp-hidden') : 'true';

    return {
      refProjectsCount: refProjects.length,
      dlCardsCount: dlCards.length,
      splitHitsCount: splitHits.length,
      liNegCount: liNegHits.length,
      lightFoundCount: lightFound.length,
      origCount,
      afterCount,
      allSlotsTotal: allSlotsLower.length,
      uniqueSlotsTotal: uniqueSlotsLower.size,
      allIdsTotal: allIdsLower.length,
      uniqueIdsTotal: uniqueIdsLower.size,
      dupAfterId,
      dupAfterFor,
      dupAfterHref,
      dupAfterEditableCount,
      dirtyContainsRef,
      unitEditedContainsRef,
      h1Remain,
      h2Now,
      assignedImgSlot,
      dlMovedDownFirst: dlAfterDown[1] === dlFirstText,
      dlMovedUpBack: dlAfterUp[0] === dlFirstText && dlAfterUp[0] === dlListBeforeMove[0],
      dlRemainingBeforeLast,
      lastRemoveBlocked,
      dlRemainingAfterLast,
      tbRemoveDisabled,
      liveStillEditableAfterScan,
      hasExportToolbar,
      bannerVisible,
      refHiddenAttr,
      hdrHiddenAttr,
      unitTbAfterDisable: !!unitTbAfterDisable,
      unitMarksAfterDisable,
      focusStyleAfterDisable,
      focusAttrAfterDisable,
      bannerHiddenAfterClear,
      focusAttrAfterClear,
      wpHiddenStillIntact,
    };
  });

  // Assertions M3
  assert.ok(res.refProjectsCount >= 2, `Erwartet >=2 .ref-project, fand ${res.refProjectsCount}`);
  assert.ok(res.dlCardsCount >= 2, `Erwartet >=2 .dl-card, fand ${res.dlCardsCount}`);
  assert.equal(res.splitHitsCount, 0, 'Split/Hero/Header/Footer duerfen nie Unit-Marker tragen');
  assert.equal(res.liNegCount, 0, 'Beliebige <li> ohne data-wp-item="true" duerfen nie markiert werden');
  assert.equal(res.lightFoundCount, 0, 'Light-Modus muss 0 Einheiten erkennen');

  // Assertions M4
  assert.equal(res.afterCount, res.origCount + 2, 'Einheit-Duplikat before + after muss genau +2 ergeben');
  assert.equal(res.allSlotsTotal, res.uniqueSlotsTotal, 'Alle data-slot Attribute muessen case-insensitiv eindeutig sein');
  assert.equal(res.allIdsTotal, res.uniqueIdsTotal, 'Alle IDs muessen case-insensitiv eindeutig sein');
  assert.notEqual(res.dupAfterId, 'proj-eins');
  assert.equal(res.dupAfterFor, res.dupAfterId, 'for= Referenz muss im Klon mit umgeschrieben werden');
  assert.equal(res.dupAfterHref, '#' + res.dupAfterId, '#Anker-href muss im Klon mit umgeschrieben werden');
  assert.ok(res.dupAfterEditableCount > 0, 'Geklonte Einheit muss sofort contenteditable sein');
  assert.equal(res.dirtyContainsRef, true);
  assert.equal(res.unitEditedContainsRef, true);
  assert.equal(res.h1Remain, 0, '<h1> im Sektions-Klon muss zu <h2> herabgestuft werden');
  assert.equal(res.h2Now, 1);
  assert.ok(res.assignedImgSlot && res.assignedImgSlot.startsWith('hero-kopie-img-'), 'Fehlender <img> data-slot muss bei Sektions-Klon vergeben werden');

  // Assertions M5
  assert.equal(res.dlMovedDownFirst, true, 'Move down muss DOM-Reihenfolge tauschen');
  assert.equal(res.dlMovedUpBack, true, 'Move up muss DOM-Reihenfolge wiederherstellen');
  assert.equal(res.dlRemainingBeforeLast, 1);
  assert.equal(res.lastRemoveBlocked, true, 'Letzte verbleibende Einheit darf nicht geloescht werden');
  assert.equal(res.dlRemainingAfterLast, 1);
  assert.equal(res.tbRemoveDisabled, true, 'Loeschen-Button muss bei N=1 disabled sein');

  // Assertions M6
  assert.ok(res.liveStillEditableAfterScan > 0, 'acpScanAndRenderSections darf Live-DOM contenteditable nicht entfernen');
  assert.equal(res.hasExportToolbar, false, 'Export-HTML darf 0 Editor-/Unit-Artefakte enthalten');
  assert.equal(res.bannerVisible, true);
  assert.equal(res.refHiddenAttr, null);
  assert.equal(res.hdrHiddenAttr, '1');
  assert.equal(res.unitTbAfterDisable, false);
  assert.equal(res.unitMarksAfterDisable, 0);
  assert.equal(res.focusStyleAfterDisable, true, 'acpDisableInlineEdit muss Fokus-Stylesheet intakt lassen');
  assert.equal(res.focusAttrAfterDisable, '1', 'acpDisableInlineEdit muss aktiven Sektions-Fokus intakt lassen');
  assert.equal(res.bannerHiddenAfterClear, true);
  assert.equal(res.focusAttrAfterClear, 0);
  assert.equal(res.wpHiddenStillIntact, 'true', 'acpClearSectionFocus darf data-wp-hidden nicht anfassen');

  console.log('TEST_COCKPIT_UNIT_EDITOR_ALL_PASS', JSON.stringify(res));
} finally {
  if (browser) await browser.close();
  server.close();
}
