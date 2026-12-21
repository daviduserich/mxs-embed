import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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


  // =====================================================================
  // Release 2 Tests (M7 - M11): Fresh page load on 1440, 820 & 375
  // =====================================================================
  const page2 = await context.newPage();
  await page2.route('https://**/*', (route) => route.abort());
  await page2.goto(`http://127.0.0.1:${port}/preview-holz-susi-original/cockpit.html`, { waitUntil: 'domcontentloaded' });
  await page2.waitForSelector('#acp-widget-viewport');
  await page2.waitForFunction(() => {
    const f = document.getElementById('acp-widget-viewport');
    return f && f.contentDocument && f.contentDocument.body && f.contentDocument.querySelectorAll('#referenzen .ref-project').length > 0;
  }, { timeout: 15000 });

  // M7 + M9 + M11 (logic & DOM checks in page2)
  const r2 = await page2.evaluate(() => {
    window.acpIsLightMode = () => false;
    window.acpInlineEditActive = true;
    const iframe = document.getElementById('acp-widget-viewport');
    const doc = iframe.contentDocument;

    // Add a <details class="faq-item"> section (Muster C) to verify FAQ protection
    const faqSec = doc.createElement('section');
    faqSec.id = 'faq-test';
    faqSec.setAttribute('data-section', 'faq-test');
    faqSec.innerHTML = '<h2>FAQ</h2><details class="faq-item"><summary>Frage 1?</summary><p>Antwort 1 bleibt geschuetzt.</p></details><details class="faq-item"><summary>Frage 2?</summary><p>Antwort 2.</p></details>';
    doc.body.appendChild(faqSec);

    window.acpApplyInlineEditToIframe(doc);

    // M7: Inner cards +1/-1 on #referenzen (select Ausbau Dachstock by heading, resilient to duplicate entries)
    const refProjs = Array.from(doc.querySelectorAll('#referenzen .ref-project'));
    const dachProj = refProjs.find(el => ((el.querySelector('h3') && el.querySelector('h3').textContent) || '').includes('Ausbau Dachstock')) || refProjs[1];
    window.acpSetActiveUnitForToolbar(doc, dachProj);
    const grid = dachProj.querySelector('.ref-pair-grid');
    const initialCards = grid.querySelectorAll('.ref-card').length;

    const c3 = window.acpAddGridCard(doc, dachProj);
    const c4 = window.acpAddGridCard(doc, dachProj);
    const after4Cards = grid.querySelectorAll('.ref-card').length;
    const colsAfter4 = grid.getAttribute('data-wp-cols');
    const c3Editable = c3 ? c3.querySelectorAll('[contenteditable="true"][data-acp-editable="true"]').length : 0;
    const c3ImgFlag = c3 && c3.querySelector('img') ? c3.querySelector('img').getAttribute('data-acp-image') : null;

    const allSlotsLower = Array.from(doc.querySelectorAll('[data-slot]')).map(el => el.getAttribute('data-slot').toLowerCase());
    const uniqueSlotsCount = new Set(allSlotsLower).size;

    // Auto-shrink on remove: 4 -> 3 -> 2 -> 1, then N->1 guard
    window.acpRemoveGridCard(doc, dachProj);
    const colsAfterShrink3 = grid.getAttribute('data-wp-cols');
    window.acpRemoveGridCard(doc, dachProj);
    const colsAfterShrink2 = grid.getAttribute('data-wp-cols');
    window.acpRemoveGridCard(doc, dachProj);
    const colsAfterShrink1 = grid.getAttribute('data-wp-cols');
    const cardRemDisabledAt1 = doc.getElementById('acp-active-unit-toolbar').querySelector('[data-unit-act="card-remove"]').disabled;
    const remBlockedAt1 = !window.acpRemoveGridCard(doc, dachProj);

    // Cap 12
    while (grid.querySelectorAll('.ref-card').length < 12) {
      if (!window.acpAddGridCard(doc, dachProj)) break;
    }
    const cardsAtCap = grid.querySelectorAll('.ref-card').length;
    const overCapBlocked = (window.acpAddGridCard(doc, dachProj) === null);
    const cardAddDisabledAt12 = doc.getElementById('acp-active-unit-toolbar').querySelector('[data-unit-act="card-add"]').disabled;
    // Reset dachProj back to 2 cards for responsive checks
    while (grid.querySelectorAll('.ref-card').length > 2) window.acpRemoveGridCard(doc, dachProj);
    window.acpSetGridCols(doc, dachProj, 2);

    // Muster C (<details class="faq-item">) checks
    const faqItem = doc.querySelector('#faq-test .faq-item');
    window.acpSetActiveUnitForToolbar(doc, faqItem);
    const tb = doc.getElementById('acp-active-unit-toolbar');
    const faqCardAddVisible = tb.querySelector('[data-unit-act="card-add"]').style.display !== 'none';
    const faqColsVisible = tb.querySelector('[data-unit-cols-wrap="1"]').style.display !== 'none';
    const faqDescVisible = tb.querySelector('[data-unit-act="desc-toggle"]').style.display !== 'none';
    const faqSupportsDesc = window.acpSupportsUnitDescription(faqItem);

    // M9: Description toggle on Ausbau Dachstock (no desc initially)
    window.acpSetActiveUnitForToolbar(doc, dachProj);
    const descNode = window.acpToggleUnitDescription(doc, dachProj);
    const descAlign = descNode ? descNode.getAttribute('data-wp-desc-align') : null;
    const pubUntouchedStrip = window.acpCleanSectionElementForExport(doc.getElementById('referenzen'), 'referenzen');
    const placeholderLeakedOnPublish = pubUntouchedStrip.includes('Kurze Beschreibung hier eintragen ...');

    // Type text, hide, verify Draft preserves vs Publish strips, then re-show restores text
    descNode.textContent = 'Saubere Umbau-Beschreibung';
    window.acpToggleUnitDescription(doc, dachProj); // hide
    const isHiddenAttr = descNode.hasAttribute('hidden') && descNode.getAttribute('data-wp-desc-hidden') === 'true';
    const draftHtml = window.acpCleanSectionElementForExport(doc.getElementById('referenzen'), 'referenzen', { keepHiddenDescriptions: true });
    const draftPreserved = draftHtml.includes('Saubere Umbau-Beschreibung') && draftHtml.includes('data-wp-desc-hidden');
    const publishHtml = window.acpCleanSectionElementForExport(doc.getElementById('referenzen'), 'referenzen');
    const publishStripped = !publishHtml.includes('Saubere Umbau-Beschreibung') && !publishHtml.includes('data-wp-desc-hidden');
    window.acpToggleUnitDescription(doc, dachProj); // re-show
    const restoredVisible = !descNode.hasAttribute('hidden') && descNode.textContent === 'Saubere Umbau-Beschreibung' && descNode.getAttribute('contenteditable') === 'true';

    // M11: Light-mode guard on all R2 mutators
    window.acpIsLightMode = () => true;
    const lightAddBlocked = (window.acpAddGridCard(doc, dachProj) === null);
    const lightRemBlocked = (window.acpRemoveGridCard(doc, dachProj) === false);
    const lightColsBlocked = (window.acpSetGridCols(doc, dachProj, 4) === false);
    const lightDescBlocked = (window.acpToggleUnitDescription(doc, dachProj) === null);
    const lightReorderBlocked = (window.acpReorderUnitInGroup(doc, refProjs[0], refProjs[1], true) === false);
    window.acpIsLightMode = () => false;

    // Cross-group reorder guard
    const dlCard0 = doc.querySelector('#dienstleistungen .dl-card');
    const crossGroupBlocked = (window.acpReorderUnitInGroup(doc, dachProj, dlCard0, true) === false);

    return {
      initialCards, after4Cards, colsAfter4, c3Editable, c3ImgFlag,
      slotsUnique: allSlotsLower.length === uniqueSlotsCount,
      colsAfterShrink3, colsAfterShrink2, colsAfterShrink1, cardRemDisabledAt1, remBlockedAt1,
      cardsAtCap, overCapBlocked, cardAddDisabledAt12,
      faqCardAddVisible, faqColsVisible, faqDescVisible, faqSupportsDesc,
      descAlign, placeholderLeakedOnPublish, isHiddenAttr, draftPreserved, publishStripped, restoredVisible,
      lightAddBlocked, lightRemBlocked, lightColsBlocked, lightDescBlocked, lightReorderBlocked, crossGroupBlocked,
    };
  });

  assert.equal(r2.initialCards, 2);
  assert.equal(r2.after4Cards, 4);
  assert.equal(r2.colsAfter4, '4');
  assert.ok(r2.c3Editable > 0, 'Neue Karte muss sofort editierbar sein');
  assert.equal(r2.c3ImgFlag, 'true', 'Neues Bild muss data-acp-image=true erhalten');
  assert.equal(r2.slotsUnique, true, 'Alle data-slot nach Karten-Klon muessen eindeutig sein');
  assert.equal(r2.colsAfterShrink3, '3');
  assert.equal(r2.colsAfterShrink2, '2');
  assert.equal(r2.colsAfterShrink1, '1');
  assert.equal(r2.cardRemDisabledAt1, true);
  assert.equal(r2.remBlockedAt1, true);
  assert.equal(r2.cardsAtCap, 12);
  assert.equal(r2.overCapBlocked, true);
  assert.equal(r2.cardAddDisabledAt12, true);
  assert.equal(r2.faqCardAddVisible, false);
  assert.equal(r2.faqColsVisible, false);
  assert.equal(r2.faqDescVisible, false);
  assert.equal(r2.faqSupportsDesc, false);
  assert.equal(r2.descAlign, 'center');
  assert.equal(r2.placeholderLeakedOnPublish, false, 'Uneditierter Platzhalter darf nicht publiziert werden');
  assert.equal(r2.isHiddenAttr, true);
  assert.equal(r2.draftPreserved, true, 'Draft muss ausgeblendete Beschreibung bewahren');
  assert.equal(r2.publishStripped, true, 'Publish muss ausgeblendete Beschreibung entfernen');
  assert.equal(r2.restoredVisible, true, 'Wiedereinblenden muss Text & contenteditable wiederherstellen');
  assert.equal(r2.lightAddBlocked && r2.lightRemBlocked && r2.lightColsBlocked && r2.lightDescBlocked && r2.lightReorderBlocked, true, 'Light-Modus muss alle R2-Mutatoren blocken');
  assert.equal(r2.crossGroupBlocked, true, 'Cross-Group-Reorder muss blockiert sein');

  // M8: Responsive CSS verification across 1440x900, 820x900, 375x667 (Muster A & Muster B)
  // Add 2 more cards to dachProj & set cols 1..4 on both .ref-pair-grid & .dl-grid
  await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    const dachProj = Array.from(doc.querySelectorAll('#referenzen .ref-project')).find(el => ((el.querySelector('h3') && el.querySelector('h3').textContent) || '').includes('Ausbau Dachstock')) || doc.querySelectorAll('#referenzen .ref-project')[1];
    window.acpAddGridCard(doc, dachProj);
    window.acpAddGridCard(doc, dachProj);
  });

  const respResults = {};
  for (const vp of [{ w: 1440, h: 900, tag: 'desktop' }, { w: 820, h: 900, tag: 'tablet' }, { w: 375, h: 667, tag: 'mobile' }]) {
    await page2.setViewportSize({ width: vp.w, height: vp.h });
    respResults[vp.tag] = {};
    for (const c of [1, 2, 3, 4]) {
      respResults[vp.tag]['cols_' + c] = await page2.evaluate((colNum) => {
        const iframe = document.getElementById('acp-widget-viewport');
        const doc = iframe.contentDocument;
        const win = doc.defaultView;
        const dachProj = Array.from(doc.querySelectorAll('#referenzen .ref-project')).find(el => ((el.querySelector('h3') && el.querySelector('h3').textContent) || '').includes('Ausbau Dachstock')) || doc.querySelectorAll('#referenzen .ref-project')[1];
        const innerGrid = dachProj.querySelector('.ref-pair-grid');
        const dlCard = doc.querySelector('#dienstleistungen .dl-card');
        const dlGrid = doc.querySelector('#dienstleistungen .dl-grid');
        window.acpSetGridCols(doc, dachProj, colNum);
        window.acpSetGridCols(doc, dlCard, colNum);
        window.acpSetActiveUnitForToolbar(doc, dachProj);

        const innerCs = win.getComputedStyle(innerGrid);
        const dlCs = win.getComputedStyle(dlGrid);
        const innerTracks = innerCs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
        const dlTracks = dlCs.gridTemplateColumns.trim().split(/\s+/).filter(Boolean).length;
        const tb = doc.getElementById('acp-active-unit-toolbar');
        const tbRect = tb.getBoundingClientRect();
        const docEl = doc.documentElement;
        return {
          innerTracks,
          dlTracks,
          innerMaxW: innerCs.maxWidth,
          overflowX: docEl.scrollWidth - docEl.clientWidth,
          tbRightOverflow: tbRect.right - docEl.clientWidth,
          tbLeftUnderflow: tbRect.left,
        };
      }, c);
    }
  }
  for (const c of [1, 2, 3, 4]) {
    assert.equal(respResults.desktop['cols_' + c].innerTracks, c, `Desktop innerGrid cols=${c}`);
    assert.equal(respResults.desktop['cols_' + c].dlTracks, c, `Desktop dlGrid cols=${c}`);
    assert.equal(respResults.mobile['cols_' + c].innerTracks, 1, `Mobile innerGrid cols=${c} muss 1 Spalte sein`);
    assert.equal(respResults.mobile['cols_' + c].dlTracks, 1, `Mobile dlGrid cols=${c} muss 1 Spalte sein`);
    assert.ok(respResults.mobile['cols_' + c].overflowX <= 0, `Mobile overflowX <= 0 bei cols=${c}`);
    assert.ok(respResults.mobile['cols_' + c].tbRightOverflow <= 1, `Mobile Toolbar darf nicht rechts ueberragen bei cols=${c}: ${respResults.mobile['cols_' + c].tbRightOverflow}`);
    assert.ok(respResults.mobile['cols_' + c].tbLeftUnderflow >= -1, `Mobile Toolbar darf nicht links ueberragen bei cols=${c}`);
  }
  assert.equal(respResults.desktop.cols_1.innerMaxW, '760px', 'cols=1 muss max-width 760px zentriert nutzen');
  assert.equal(respResults.tablet.cols_3.innerTracks, 2, 'Tablet 820px cols=3 muss 2 Spalten nutzen');
  assert.equal(respResults.tablet.cols_4.innerTracks, 2, 'Tablet 820px cols=4 muss 2 Spalten nutzen');

  // M10: Guided Pointer Drag-and-Drop (back on 1440x900)
  await page2.setViewportSize({ width: 1440, height: 900 });
  const iframeFrame = page2.frameLocator('#acp-widget-viewport');

  // Helper to dispatch pointer sequence inside iframe document using real coordinates
  async function dragUnitHandle(unitSelector, targetSelector, targetEdge = 'after') {
    const startCoords = await page2.evaluate(({ uSel }) => {
      const iframe = document.getElementById('acp-widget-viewport');
      const doc = iframe.contentDocument;
      const uEl = doc.querySelector(uSel);
      window.acpSetActiveUnitForToolbar(doc, uEl);
      const hb = doc.querySelector('#acp-active-unit-toolbar [data-unit-act="drag"]');
      const hr = hb.getBoundingClientRect();
      const ir = iframe.getBoundingClientRect();
      window.scrollTo({ top: Math.max(0, window.scrollY + ir.top + hr.top - 120), behavior: 'instant' });
      const ir2 = iframe.getBoundingClientRect();
      const hr2 = hb.getBoundingClientRect();
      return {
        startX: ir2.left + hr2.left + hr2.width / 2,
        startY: ir2.top + hr2.top + hr2.height / 2,
      };
    }, { uSel: unitSelector });
    await page2.mouse.move(startCoords.startX, startCoords.startY);
    await page2.mouse.down();
    await page2.mouse.move(startCoords.startX + 12, startCoords.startY + 12, { steps: 3 });
    const endCoords = await page2.evaluate(({ tSel, edge }) => {
      const iframe = document.getElementById('acp-widget-viewport');
      const doc = iframe.contentDocument;
      const tEl = doc.querySelector(tSel);
      const tr = tEl.getBoundingClientRect();
      const ir = iframe.getBoundingClientRect();
      const wantY = ir.top + (edge === 'after' ? tr.top + tr.height * 0.75 : tr.top + tr.height / 2);
      if (wantY > window.innerHeight - 40 || wantY < 40) {
        window.scrollTo({ top: Math.max(0, window.scrollY + wantY - window.innerHeight * 0.6), behavior: 'instant' });
      }
      const tr2 = tEl.getBoundingClientRect();
      const ir2 = iframe.getBoundingClientRect();
      return {
        endX: ir2.left + (edge === 'right' ? tr2.left + tr2.width * 0.8 : tr2.left + tr2.width / 2),
        endY: Math.max(10, Math.min(window.innerHeight - 10, ir2.top + (edge === 'after' ? tr2.top + tr2.height * 0.75 : tr2.top + tr2.height / 2))),
      };
    }, { tSel: targetSelector, edge: targetEdge });
    await page2.mouse.move(endCoords.endX, endCoords.endY, { steps: 6 });
    await page2.mouse.up();
  }

  // (e) < 6px click on drag handle -> no-op
  const beforeNoopIds = await page2.evaluate(() => {
    const iframe = document.getElementById('acp-widget-viewport');
    const doc = iframe.contentDocument;
    window.acpDirtySections.delete('referenzen');
    const u0 = doc.querySelector('#referenzen .ref-project');
    window.acpSetActiveUnitForToolbar(doc, u0);
    const hb = doc.querySelector('#acp-active-unit-toolbar [data-unit-act="drag"]');
    const hr = hb.getBoundingClientRect();
    const ir = iframe.getBoundingClientRect();
    window.scrollTo({ top: Math.max(0, window.scrollY + ir.top + hr.top - 120), behavior: 'instant' });
    const hr2 = hb.getBoundingClientRect();
    const ir2 = iframe.getBoundingClientRect();
    return {
      x: ir2.left + hr2.left + hr2.width / 2,
      y: ir2.top + hr2.top + hr2.height / 2,
      order: Array.from(doc.querySelectorAll('#referenzen .ref-project h3')).map(h => h.textContent.trim()),
    };
  });
  await page2.mouse.move(beforeNoopIds.x, beforeNoopIds.y);
  await page2.mouse.down();
  await page2.mouse.move(beforeNoopIds.x + 2, beforeNoopIds.y + 2);
  await page2.mouse.up();
  const afterNoopState = await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    return {
      dirty: window.acpDirtySections.has('referenzen'),
      order: Array.from(doc.querySelectorAll('#referenzen .ref-project h3')).map(h => h.textContent.trim()),
    };
  });
  assert.equal(afterNoopState.dirty, false, '<6px Klick auf Drag-Griff darf keinen Dirty-State setzen');
  assert.deepEqual(afterNoopState.order, beforeNoopIds.order);

  // (d) Escape abort during drag -> 0 DOM change, 0 leaked indicator/classes
  await page2.mouse.move(beforeNoopIds.x, beforeNoopIds.y);
  await page2.mouse.down();
  await page2.mouse.move(beforeNoopIds.x + 20, beforeNoopIds.y + 80, { steps: 4 });
  await page2.keyboard.press('Escape');
  await page2.mouse.up();
  const afterEscState = await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    return {
      hasInd: !!doc.getElementById('acp-unit-drop-indicator'),
      draggingCount: doc.querySelectorAll('.acp-unit-dragging').length,
      bodyActive: doc.body.classList.contains('acp-unit-drag-active'),
      order: Array.from(doc.querySelectorAll('#referenzen .ref-project h3')).map(h => h.textContent.trim()),
    };
  });
  assert.equal(afterEscState.hasInd, false, 'Escape-Abbruch muss Drop-Indicator entfernen');
  assert.equal(afterEscState.draggingCount, 0);
  assert.equal(afterEscState.bodyActive, false);
  assert.deepEqual(afterEscState.order, beforeNoopIds.order);

  // (a) 1D Vertical pointer drag in #referenzen (project 0 -> after project 2)
  await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    const first = doc.querySelector('#referenzen .ref-project:nth-of-type(1)');
    if (first) first.setAttribute('data-test-drag-src', '1');
  });
  await dragUnitHandle('#referenzen .ref-project:nth-of-type(1)', '#referenzen .ref-project:nth-of-type(2)', 'after');
  const after1dOrder = await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    const firstNow = doc.querySelector('#referenzen .ref-project:nth-of-type(1)');
    const secondNow = doc.querySelector('#referenzen .ref-project:nth-of-type(2)');
    const moved = Boolean(firstNow && firstNow.getAttribute('data-test-drag-src') !== '1' && secondNow && secondNow.getAttribute('data-test-drag-src') === '1');
    if (secondNow) secondNow.removeAttribute('data-test-drag-src');
    return {
      dirty: window.acpDirtySections.has('referenzen'),
      moved,
    };
  });
  assert.equal(after1dOrder.dirty, true);
  assert.equal(after1dOrder.moved, true, '1D Drag-and-Drop muss Reihenfolge aendern');

  // (b) 2D Grid pointer drag in #dienstleistungen (.dl-card 0 -> right half of .dl-card 1)
  const dlBefore2d = await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    const dlCard = doc.querySelector('#dienstleistungen .dl-card');
    window.acpSetGridCols(doc, dlCard, 2);
    return Array.from(doc.querySelectorAll('#dienstleistungen .dl-card h3')).map(h => h.textContent.trim());
  });
  await dragUnitHandle('#dienstleistungen .dl-card:nth-of-type(1)', '#dienstleistungen .dl-card:nth-of-type(2)', 'right');
  const dlAfter2d = await page2.evaluate(() => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    return Array.from(doc.querySelectorAll('#dienstleistungen .dl-card h3')).map(h => h.textContent.trim());
  });
  assert.equal(dlAfter2d[0], dlBefore2d[1], '2D Grid Drag muss Karte 0 und 1 tauschen');
  assert.equal(dlAfter2d[1], dlBefore2d[0], '2D Grid Drag muss Karte 0 und 1 tauschen');

  // M11b: Autopilot temp-run verifying /* wp-unit-grid-v2 */ injection & legacy wp-unit-grid-css cleanup
  const apOut = execFileSync('python3', [
    '-c',
    `
import shutil, tempfile, sys
from pathlib import Path
sys.path.insert(0, "/home/brainuser/workspaces/mxs-embed/scripts")
import webpilot_seo_geo_autopilot as ap
with tempfile.TemporaryDirectory() as tmp:
    sd = Path(tmp) / "preview-holz-susi-original"
    shutil.copytree("/home/brainuser/workspaces/mxs-embed/preview-holz-susi-original", sd)
    idx = sd / "index.html"
    idx.write_text(idx.read_text(encoding="utf-8").replace("</head>", '<style id="wp-unit-grid-css">body{}</style>\\n</head>', 1), encoding="utf-8")
    ap.run_seo_geo_autopilot_for_site(sd, context_action="test")
    out = idx.read_text(encoding="utf-8")
    assert 'id="wp-unit-grid-css"' not in out
    assert ap.WP_UNIT_GRID_CSS_MARKER in out
    print("AUTOPILOT_M11_OK")
`
  ], { encoding: 'utf8' });
  assert.ok(apOut.includes('AUTOPILOT_M11_OK'));

  // Ensure real mouse is away from prior drag handle before M1-M6
  await page2.mouse.move(10, 10);
  await page2.waitForTimeout(80);
  // === STEP 1 (v4.4.20): Extended Card Detection & Flackerfreies Auto-Hide (M1-M6) ===
  const step1Res = await page2.evaluate(async () => {
    const doc = document.getElementById('acp-widget-viewport').contentDocument;
    const win = doc.defaultView;
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const tb = () => doc.getElementById('acp-active-unit-toolbar');
    const scrollParentToEl = (el) => {
      const fr = document.getElementById('acp-widget-viewport').getBoundingClientRect();
      const er = el.getBoundingClientRect();
      window.scrollTo({ top: Math.max(0, window.scrollY + fr.top + er.top - 180), behavior: 'instant' });
    };

    // M2 + M6: Extended classes detected, exclusions & generic .card & <form> respected
    const workCards = doc.querySelectorAll('#susi-at-work .work-card[data-acp-unit-item="1"]').length;
    const netCards = doc.querySelectorAll('#netzwerk .net-card[data-acp-unit-item="1"]').length;
    const kundenCards = doc.querySelectorAll('#kunden .kunden-card[data-acp-unit-item="1"]').length;
    const wertItems = doc.querySelectorAll('#werte .wert-item[data-acp-unit-item="1"]').length;
    const sponsorCards = doc.querySelectorAll('#sponsoring [data-acp-unit-item="1"]').length;
    const heroCards = doc.querySelectorAll('#hero [data-acp-unit-item="1"]').length;
    const outerRefCount = doc.querySelectorAll('#referenzen .ref-project[data-acp-unit-item="1"]').length;
    const innerRefCardMarked = doc.querySelectorAll('#referenzen .ref-card[data-acp-unit-item="1"]').length;

    // Synthetic negative test: 2 generic .card (without data-wp-item) and 2 .content-card containing <form>
    const synthSec = doc.createElement('section');
    synthSec.id = 'synth-neg-sec';
    synthSec.setAttribute('data-section', 'synth-neg-sec');
    synthSec.innerHTML =
      '<div class="synth-wrap">' +
        '<div class="card"><p>Layout A</p></div>' +
        '<div class="card"><p>Layout B</p></div>' +
        '<div class="content-card"><form><input name="x"></form></div>' +
        '<div class="content-card"><form><input name="y"></form></div>' +
      '</div>';
    doc.body.appendChild(synthSec);
    window.acpDiscoverRepeatableUnits(doc);
    const synthMarked = synthSec.querySelectorAll('[data-acp-unit-item="1"]').length;
    synthSec.remove();

    // M1: Hover .work-card -> toolbar visible, + Darueber duplicates, cols 1-4 controls .work-grid
    const firstWork = doc.querySelector('#susi-at-work .work-card');
    scrollParentToEl(firstWork);
    await wait(60);
    const beforeWorkCount = doc.querySelectorAll('#susi-at-work .work-card').length;
    firstWork.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(40);
    const workTbVisible = tb() && tb().style.display !== 'none';
    const beforeBtn = tb().querySelector('[data-unit-act="before"]');
    beforeBtn.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
    await wait(40);
    const afterWorkCount = doc.querySelectorAll('#susi-at-work .work-card').length;
    const col3Btn = tb().querySelector('[data-unit-act="cols"][data-cols="3"]');
    const col3Visible = col3Btn && tb().querySelector('[data-unit-cols-wrap="1"]').style.display !== 'none';
    if (col3Visible) col3Btn.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
    const workGridCols = doc.querySelector('#susi-at-work .work-grid').getAttribute('data-wp-cols');

    // M3: Auto-hide after leaving unit into section without units (#ueber-mich)
    const refProj = doc.querySelector('#referenzen .ref-project');
    scrollParentToEl(refProj);
    await wait(60);
    refProj.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(40);
    const tbShownOnRef = tb().style.display !== 'none';
    const plainTarget = doc.querySelector('#ueber-mich p, #ueber-mich h2, #ueber-mich');
    plainTarget.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(320);
    const tbHiddenAfterLeave = tb().style.display === 'none' && !refProj.classList.contains('acp-unit-hovered') && doc._acpActiveUnitEl === null;

    // M4: 6px gap hover stability (no flicker) + Safari focusout(relatedTarget: null) before click on + Darunter
    refProj.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(40);
    plainTarget.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(70);
    tb().dispatchEvent(new win.MouseEvent('mouseenter', { bubbles: false }));
    await wait(240);
    const tbStayedOpenOnHover = tb().style.display !== 'none';
    tb().dispatchEvent(new win.MouseEvent('mouseleave', { bubbles: false }));
    await wait(60);
    const beforeSafariDup = doc.querySelectorAll('#referenzen .ref-project').length;
    doc.body.dispatchEvent(new win.FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await wait(60);
    tb().dispatchEvent(new win.Event('pointerdown', { bubbles: true }));
    const afterBtn = tb().querySelector('[data-unit-act="after"]');
    afterBtn.dispatchEvent(new win.MouseEvent('click', { bubbles: true, cancelable: true }));
    await wait(60);
    const afterSafariDup = doc.querySelectorAll('#referenzen .ref-project').length;

    // M5a: Escape closes only unit toolbar, keeps inline edit active
    doc.dispatchEvent(new win.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await wait(40);
    const escClosedOnlyToolbar = tb().style.display === 'none' && window.acpInlineEditActive === true && doc._acpActiveUnitEl === null;

    // M5b: Scroll-out hides toolbar (parent cockpit scroll)
    const fr = document.getElementById('acp-widget-viewport').getBoundingClientRect();
    const rr = refProj.getBoundingClientRect();
    window.scrollTo({ top: Math.max(0, window.scrollY + fr.top + rr.top - 200), behavior: 'instant' });
    await wait(40);
    refProj.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(40);
    const shownBeforeScroll = tb().style.display !== 'none';
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
    window.dispatchEvent(new Event('scroll'));
    await wait(40);
    const hiddenAfterScrollOut = tb().style.display === 'none';
    window.scrollTo({ top: Math.max(0, window.scrollY + document.getElementById('acp-widget-viewport').getBoundingClientRect().top + refProj.getBoundingClientRect().top - 200), behavior: 'instant' });

    // M5c: documentElement mouseleave during active drag keeps toolbar & timer cleared on disable
    scrollParentToEl(refProj);
    await wait(40);
    refProj.dispatchEvent(new win.MouseEvent('mouseover', { bubbles: true }));
    await wait(40);
    doc._acpUnitDragState = { active: true, cleanup: () => {} };
    doc.documentElement.dispatchEvent(new win.MouseEvent('mouseleave', { bubbles: false }));
    await wait(260);
    const stayedOpenDuringDrag = tb().style.display !== 'none';
    doc._acpUnitDragState = null;
    window.acpRemoveInlineEditFromIframe(doc);
    const timerClearedOnDisable = !doc._acpUnitHideTimer && doc._acpActiveUnitEl === null;

    return {
      workCards, netCards, kundenCards, wertItems, sponsorCards, heroCards,
      outerRefCount, innerRefCardMarked, synthMarked,
      workTbVisible, beforeWorkCount, afterWorkCount, col3Visible, workGridCols,
      tbShownOnRef, tbHiddenAfterLeave, tbStayedOpenOnHover,
      beforeSafariDup, afterSafariDup, escClosedOnlyToolbar,
      shownBeforeScroll, hiddenAfterScrollOut, stayedOpenDuringDrag, timerClearedOnDisable,
    };
  });

  assert.ok(step1Res.workCards >= 4, `M1: erwartet >=4 .work-card Einheiten, bekam ${step1Res.workCards}`);
  assert.ok(step1Res.netCards >= 2, `M2: erwartet >=2 .net-card Einheiten, bekam ${step1Res.netCards}`);
  assert.ok(step1Res.kundenCards >= 2, `M2: erwartet >=2 .kunden-card Einheiten, bekam ${step1Res.kundenCards}`);
  assert.ok(step1Res.wertItems >= 2, `M2: erwartet >=2 .wert-item Einheiten, bekam ${step1Res.wertItems}`);
  assert.equal(step1Res.sponsorCards, 0, 'M2: #sponsoring muss geschuetzt bleiben');
  assert.equal(step1Res.heroCards, 0, 'M2: #hero muss geschuetzt bleiben');
  assert.equal(step1Res.synthMarked, 0, 'M2: generische .card und <form>-Karten duerfen nicht markiert werden');
  assert.ok(step1Res.outerRefCount >= 2, 'M6: .ref-project muss markiert sein');
  assert.equal(step1Res.innerRefCardMarked, 0, 'M6: innere .ref-card darf nicht als Outer-Unit markiert werden');
  assert.equal(step1Res.workTbVisible, true, 'M1: Toolbar muss auf .work-card sichtbar werden');
  assert.equal(step1Res.afterWorkCount, step1Res.beforeWorkCount + 1, 'M1: + Darueber muss .work-card duplizieren');
  assert.equal(step1Res.col3Visible, true, 'M1: Spalten-Steuerung muss auf .work-grid erscheinen');
  assert.equal(step1Res.workGridCols, '3', 'M1: Spaltenwahl 3 muss data-wp-cols=3 setzen');
  assert.equal(step1Res.tbShownOnRef, true, 'M3: Toolbar muss auf .ref-project sichtbar sein');
  assert.equal(step1Res.tbHiddenAfterLeave, true, 'M3: Toolbar muss nach Verlassen automatisch ausblenden');
  assert.equal(step1Res.tbStayedOpenOnHover, true, 'M4: Toolbar muss beim Ueberqueren der 6px-Luecke offen bleiben');
  assert.equal(step1Res.afterSafariDup, step1Res.beforeSafariDup + 1, 'M4: Safari focusout(null) + Klick auf + Darunter muss klappen');
  assert.equal(step1Res.escClosedOnlyToolbar, true, 'M5: Escape darf nur Toolbar schliessen, nicht Direkt-Editor');
  assert.equal(step1Res.shownBeforeScroll, true, 'M5: Toolbar vor Scroll-Out sichtbar');
  assert.equal(step1Res.hiddenAfterScrollOut, true, 'M5: Toolbar muss nach Scroll-Out versteckt sein');
  assert.equal(step1Res.stayedOpenDuringDrag, true, 'M5: mouseleave waehrend Drag darf Toolbar nicht schliessen');
  assert.equal(step1Res.timerClearedOnDisable, true, 'M5: Cleanup muss Hide-Timer und ActiveUnit leeren');
  console.log('STEP1_UNIT_TOOLBAR_M1_M6_PASS', JSON.stringify(step1Res));

  console.log('TEST_COCKPIT_UNIT_EDITOR_ALL_PASS', JSON.stringify({ r1: res, r2, respDesktopCols4: respResults.desktop.cols_4, respMobileCols4: respResults.mobile.cols_4 }));
} finally {
  if (browser) await browser.close();
  server.close();
}
