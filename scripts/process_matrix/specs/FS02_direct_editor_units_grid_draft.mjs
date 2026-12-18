import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import {
  createCagedSession,
  assertCleanTelemetry,
  waitForCockpitReady,
  getViewportFrame,
  assertZeroOverflow,
  assertSwissGermanAndCleanDiskHtml,
  saveScreenshot,
} from '../lib/fastsite_click_helpers.mjs';

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export async function run(ctx) {
  const { baseUrl, sandboxSlug, sandboxDir, draftsDir, artifactsDir, browser, sessions } = ctx;
  const cockpitUrl = `${baseUrl}/${sandboxSlug}/cockpit.html`;
  const indexPath = path.join(sandboxDir, 'index.html');
  const goldenSha = sha256(indexPath);
  const fullCookie = sessions.full;

  const { context, page, telemetry } = await createCagedSession(browser, {
    baseUrl,
    cookieName: 'wp_session',
    cookieValue: fullCookie.cookie,
    viewport: { width: 1440, height: 900 },
  });

  // Handle window.confirm dialogs cleanly (used on discard)
  let acceptDialogs = true;
  page.on('dialog', async (dlg) => {
    if (acceptDialogs) await dlg.accept();
    else await dlg.dismiss();
  });

  try {
    await page.goto(cockpitUrl, { waitUntil: 'domcontentloaded' });
    await waitForCockpitReady(page, { expectLight: false });

    // 1. Enable inline edit & check unit allowlist vs. protected .split-editorial and normal <ul><li>
    await page.click('#acp-btn-toggle-inline-edit');
    let frame = await getViewportFrame(page);
    await frame.waitForFunction(() => document.querySelectorAll('[data-acp-unit-item="1"]').length >= 7);

    const discovery = await frame.evaluate(() => ({
      refUnits: document.querySelectorAll('#referenzen .ref-project[data-acp-unit-item="1"]').length,
      dlUnits: document.querySelectorAll('#leistungen .dl-card[data-acp-unit-item="1"]').length,
      customUnits: document.querySelectorAll('#bausteine [data-wp-item="true"][data-acp-unit-item="1"]').length,
      editorialUnits: document.querySelectorAll('#editorial [data-acp-unit-item="1"]').length,
      editorialListUnits: document.querySelectorAll('#editorial ul li[data-acp-unit-item="1"]').length,
    }));
    assert.equal(discovery.refUnits, 2, 'Expected 2 .ref-project unit items');
    assert.equal(discovery.dlUnits, 3, 'Expected 3 .dl-card unit items');
    assert.equal(discovery.customUnits, 2, 'Expected 2 [data-wp-item="true"] unit items');
    assert.equal(discovery.editorialUnits, 0, '.split-editorial must have 0 unit items');
    assert.equal(discovery.editorialListUnits, 0, 'Normal ul/li must have 0 unit items');

    // 2. Unit toolbar: after (+ Darunter), up/down, remove down to N=1 disabled guard
    await frame.click('#dl-card-1');
    await frame.waitForSelector('#acp-active-unit-toolbar', { state: 'visible' });

    await frame.click('#acp-active-unit-toolbar [data-unit-act="after"]');
    assert.equal(await frame.locator('#leistungen .dl-card').count(), 4, 'After duplicating, expected 4 .dl-card');

    // Re-click card & move down/up
    await frame.click('#leistungen .dl-card >> nth=0');
    await frame.waitForSelector('#acp-active-unit-toolbar', { state: 'visible' });
    const firstTitleBefore = (await frame.locator('#leistungen .dl-card').nth(0).locator('h3').textContent()).trim();
    await frame.click('#acp-active-unit-toolbar [data-unit-act="down"]');
    const secondTitleAfterDown = (await frame.locator('#leistungen .dl-card').nth(1).locator('h3').textContent()).trim();
    assert.equal(secondTitleAfterDown, firstTitleBefore, 'Down button must move unit from index 0 to index 1');
    await frame.click('#acp-active-unit-toolbar [data-unit-act="up"]');
    const firstTitleRestored = (await frame.locator('#leistungen .dl-card').nth(0).locator('h3').textContent()).trim();
    assert.equal(firstTitleRestored, firstTitleBefore, 'Up button must move unit back to index 0');

    // Remove cards down to N=1 and verify remove button is disabled at N=1
    for (let targetCount = 3; targetCount >= 1; targetCount--) {
      await frame.click('#leistungen .dl-card >> nth=0');
      await frame.waitForSelector('#acp-active-unit-toolbar [data-unit-act="remove"]', { state: 'visible' });
      await frame.click('#acp-active-unit-toolbar [data-unit-act="remove"]');
      assert.equal(await frame.locator('#leistungen .dl-card').count(), targetCount, `Expected ${targetCount} .dl-card after remove`);
    }
    await frame.click('#leistungen .dl-card >> nth=0');
    await frame.waitForSelector('#acp-active-unit-toolbar [data-unit-act="remove"]', { state: 'visible' });
    const removeDisabled = await frame.locator('#acp-active-unit-toolbar [data-unit-act="remove"]').isDisabled();
    assert.equal(removeDisabled, true, 'Remove button must be disabled when N === 1');

    // 3. Reload without saving -> 0 ghost changes on disk & in DOM
    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });
    assert.equal(await frame.locator('#leistungen .dl-card').count(), 3, 'Reload without save must discard unsaved card edits');
    assert.equal(sha256(indexPath), goldenSha, 'Disk index.html must remain untouched before save/publish');

    // 4. Re-enable inline edit, test inner .ref-grid columns (+1 / cols) & description toggle on #ref-proj-2
    await page.click('#acp-btn-toggle-inline-edit');
    frame = await getViewportFrame(page);
    await frame.waitForFunction(() => Boolean(document.querySelector('#ref-proj-2[data-acp-unit-item="1"]')));

    // Click #ref-proj-2
    await frame.click('#ref-proj-2 h3');
    await frame.waitForSelector('#acp-active-unit-toolbar', { state: 'visible' });

    // Switch grid cols on #ref-proj-2 inner .ref-grid (2 -> 3)
    const colsBtn3 = frame.locator('#acp-active-unit-toolbar [data-unit-act="cols"][data-cols="3"]');
    if (await colsBtn3.count()) {
      await colsBtn3.click();
    } else {
      throw new Error('Expected data-cols="3" button in #acp-active-unit-toolbar for .ref-grid inside #ref-proj-2');
    }
    const colsAfter = await frame.getAttribute('#ref-proj-2 .ref-grid', 'data-wp-cols');
    assert.equal(colsAfter, '3', 'Grid columns attribute data-wp-cols should update to 3');

    // Card-add inside inner grid (2 -> 3 images) then card-remove back or keep 3
    const imgsBefore = await frame.locator('#ref-proj-2 .ref-grid .ref-card').count();
    assert.equal(imgsBefore, 2, 'Expected 2 image boxes initially in #ref-proj-2 .ref-grid');
    await frame.click('#acp-active-unit-toolbar [data-unit-act="card-add"]');
    assert.equal(await frame.locator('#ref-proj-2 .ref-grid .ref-card').count(), 3, 'card-add must add a 3rd card inside inner grid');

    // Test description toggle on #ref-proj-2 (which had NO <p> originally)
    const pCountBefore = await frame.locator('#ref-proj-2 > p').count();
    assert.equal(pCountBefore, 0, '#ref-proj-2 starts without a <p> description');
    await frame.click('#acp-active-unit-toolbar [data-unit-act="desc-toggle"]');
    assert.equal(await frame.locator('#ref-proj-2 > p').count(), 1, 'desc-toggle must inject a <p> description');
    const isHiddenAfterShow = await frame.locator('#ref-proj-2 > p').getAttribute('data-wp-desc-hidden');
    assert.ok(!isHiddenAfterShow, 'Visible description must not have data-wp-desc-hidden');

    // Edit injected description text, then toggle it hidden (- Beschreibung) to verify draft preserves & publish strips it
    await frame.evaluate(() => {
      const p = document.querySelector('#ref-proj-2 > p');
      p.textContent = 'Temporaere QA Notiz fuer Entwurfstest';
      p.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await frame.click('#acp-active-unit-toolbar [data-unit-act="desc-toggle"]');
    const isHiddenAfterHide = await frame.locator('#ref-proj-2 > p').getAttribute('data-wp-desc-hidden');
    assert.equal(isHiddenAfterHide, 'true', 'Second desc-toggle must hide <p> with data-wp-desc-hidden="true"');

    await saveScreenshot(page, artifactsDir, 'fs02-unit-toolbar-desktop.png');

    // Also make a visible text edit on #leistungen #dl-card-1 p so published HTML definitely carries a visible persisted edit
    await frame.click('#dl-card-1');
    await frame.evaluate(() => {
      const p = document.querySelector('#dl-card-1 p');
      p.textContent = 'Verifizierte Leistung Einheit Eins';
      p.dispatchEvent(new Event('input', { bubbles: true }));
    });

    // 5. Save Draft -> check 200, disk unchanged, draft JSON on disk keeps hidden desc
    const draftPostPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/cockpit/draft') && res.request().method() === 'POST'
    );
    await page.click('#acp-btn-save-draft');
    const draftPostResp = await draftPostPromise;
    assert.equal(draftPostResp.status(), 200, `Save draft expected 200, got ${draftPostResp.status()}`);
    assert.equal(sha256(indexPath), goldenSha, 'Disk index.html must remain untouched after Save Draft');

    const draftFiles = fs.existsSync(draftsDir)
      ? fs.readdirSync(draftsDir).filter((fn) => fn.startsWith(sandboxSlug) && fn.endsWith('.json'))
      : [];
    assert.equal(draftFiles.length, 1, 'Expected 1 draft JSON file after Save Draft');
    const draftData = JSON.parse(fs.readFileSync(path.join(draftsDir, draftFiles[0]), 'utf8'));
    const draftReferenzen = draftData?.files?.['index.html']?.sections?.referenzen || '';
    assert.ok(draftReferenzen.includes('data-wp-desc-hidden="true"'), 'Draft JSON must preserve hidden description state');

    // 6. Reload -> Draft Resume Banner visible -> Resume Draft -> Online stellen -> verify disk + strip + draft deleted
    await page.reload({ waitUntil: 'domcontentloaded' });
    await waitForCockpitReady(page, { expectLight: false });
    await page.waitForSelector('#acp-draft-resume-banner.is-visible', { state: 'visible' });

    await page.click('#acp-draft-resume-banner button[onclick*="acpResumeServerDraft"]');
    frame = await getViewportFrame(page);
    await frame.waitForFunction(() => {
      const g = document.querySelector('#ref-proj-2 .ref-grid');
      return g && g.getAttribute('data-wp-cols') === '3';
    });
    assert.equal(
      await frame.getAttribute('#ref-proj-2 > p', 'data-wp-desc-hidden'),
      'true',
      'Resumed draft must restore hidden description with data-wp-desc-hidden="true"'
    );

    const pubRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/replace-section') && res.request().method() === 'POST'
    );
    await page.click('#acp-btn-save-inline');
    const pubResp = await pubRespPromise;
    assert.equal(pubResp.status(), 200, `Publish online from resumed draft expected 200, got ${pubResp.status()}`);
    await page.waitForFunction(() => window.acpDirtySections && window.acpDirtySections.size === 0);

    // Wait briefly for DELETE /cockpit/draft cleanup call triggered after successful publish
    await page.waitForTimeout(300);
    const draftsAfterPub = fs.existsSync(draftsDir)
      ? fs.readdirSync(draftsDir).filter((fn) => fn.startsWith(sandboxSlug) && fn.endsWith('.json'))
      : [];
    assert.equal(draftsAfterPub.length, 0, 'Server draft must be deleted after publishing online');

    const diskAfterPub = assertSwissGermanAndCleanDiskHtml(indexPath);
    assert.notEqual(sha256(indexPath), goldenSha, 'Disk index.html must change after publishing online');
    assert.ok(diskAfterPub.includes('id="wp-unit-grid-css"'), 'Published HTML must contain #wp-unit-grid-css');
    assert.ok(diskAfterPub.includes('data-wp-cols="3"'), 'Published HTML must persist data-wp-cols="3"');
    assert.ok(diskAfterPub.includes('Verifizierte Leistung Einheit Eins'), 'Published HTML must persist edited card text');
    assert.equal(diskAfterPub.includes('Temporaere QA Notiz fuer Entwurfstest'), false, 'Hidden data-wp-desc-hidden="true" description must be stripped on publish');

    // 7. Reload again -> verify persisted & no draft banner
    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });
    const bannerVisibleAfter = await page.evaluate(() =>
      document.getElementById('acp-draft-resume-banner').classList.contains('is-visible')
    );
    assert.equal(bannerVisibleAfter, false, 'Draft banner must stay hidden after publishing');
    assert.equal(await frame.getAttribute('#ref-proj-2 .ref-grid', 'data-wp-cols'), '3');

    // 8. Discard & in-place recovery without F5
    await page.click('#acp-btn-toggle-inline-edit');
    frame = await getViewportFrame(page);
    const originalH1 = (await frame.textContent('#hero h1')).trim();
    await frame.evaluate(() => {
      const h1 = document.querySelector('#hero h1');
      h1.textContent = 'Temporaer geaendert vor Verwerfen';
      h1.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.click('#acp-btn-discard-inline');
    frame = await getViewportFrame(page);
    await frame.waitForFunction(
      (orig) => {
        const h1 = document.querySelector('#hero h1');
        return h1 && h1.textContent.trim() === orig;
      },
      originalH1
    );
    // In-place recovery: re-enter inline edit without page reload
    await page.click('#acp-btn-toggle-inline-edit');
    frame = await getViewportFrame(page);
    await frame.waitForFunction(() => Boolean(document.querySelector('#hero h1[contenteditable="true"]')));

    // Mobile 375x667 overflow check
    await page.click('#acp-btn-toggle-inline-edit');
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(250);
    await assertZeroOverflow(page, 'FS-02 mobile 375x667');
    await saveScreenshot(page, artifactsDir, 'fs02-mobile.png');

    assertCleanTelemetry(telemetry, 'FS-02');
  } finally {
    await context.close();
  }

  return 'FS-02 Direct Editor, Units Toolbar, Grid Cols, Draft Resume, Publish Strip & Discard PASS';
}
