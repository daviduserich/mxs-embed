import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  createCagedSession,
  withExpectedHttpStatus,
  assertCleanTelemetry,
  waitForCockpitReady,
  getViewportFrame,
  assertZeroOverflow,
  assertSwissGermanAndCleanDiskHtml,
  saveScreenshot,
  apiFetchFromBrowser,
} from '../lib/fastsite_click_helpers.mjs';

export async function run(ctx) {
  const { baseUrl, sandboxSlug, sandboxDir, artifactsDir, browser, sessions } = ctx;
  const cockpitUrl = `${baseUrl}/${sandboxSlug}/cockpit.html`;
  const indexPath = path.join(sandboxDir, 'index.html');
  const fullCookie = sessions.full;

  const { context, page, telemetry } = await createCagedSession(browser, {
    baseUrl,
    cookieName: 'wp_session',
    cookieValue: fullCookie.cookie,
    viewport: { width: 1440, height: 900 },
  });

  try {
    await page.goto(cockpitUrl, { waitUntil: 'domcontentloaded' });
    let frame = await waitForCockpitReady(page, { expectLight: false });

    // 1. Focus mode on #referenzen: banner visible, other sections hidden for focus, survives acpDisableInlineEdit, clears cleanly
    await page.click('.acp-nav-btn-sections');
    await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
    await page.click('#acp-sections-grid [data-section-id="referenzen"] [data-acp-action="focus"]');

    await page.waitForFunction(() => {
      const b = document.getElementById('acp-section-focus-banner');
      return b && getComputedStyle(b).display !== 'none';
    });

    const focusState = await frame.evaluate(() => {
      const refVis = getComputedStyle(document.getElementById('referenzen')).display !== 'none';
      const leistHidden = getComputedStyle(document.getElementById('leistungen')).display === 'none';
      return { refVis, leistHidden };
    });
    assert.equal(focusState.refVis, true, 'Focused section #referenzen must remain visible');
    assert.equal(focusState.leistHidden, true, 'Non-focused section #leistungen must be hidden during focus');

    // Toggle inline edit ON then OFF while focus is active -> focus banner & focus must survive
    await page.click('#acp-btn-toggle-inline-edit');
    await page.waitForTimeout(150);
    await page.click('#acp-btn-toggle-inline-edit');
    await page.waitForTimeout(150);
    const focusStillActive = await page.evaluate(() => {
      const b = document.getElementById('acp-section-focus-banner');
      return Boolean(b && getComputedStyle(b).display !== 'none');
    });
    assert.equal(focusStillActive, true, 'Focus mode must survive acpDisableInlineEdit');
    await saveScreenshot(page, artifactsDir, 'fs03-focus-desktop.png');

    // Clear focus
    await page.click('#acp-section-focus-banner .acp-btn-clear-focus');
    await page.waitForFunction(() => {
      const b = document.getElementById('acp-section-focus-banner');
      return !b || getComputedStyle(b).display === 'none';
    });
    const afterClear = await frame.evaluate(() => getComputedStyle(document.getElementById('leistungen')).display !== 'none');
    assert.equal(afterClear, true, 'Clearing focus must restore #leistungen visibility');

    // 2. 1-Click Duplicate #hero + Double-Click Guard -> 200 -> Reload -> <h1> downgraded to <h2> & unique data-slot
    let dupPostCount = 0;
    const onReq = (req) => {
      if (req.url().includes('/api/publish-career/replace-section') && req.method() === 'POST') {
        dupPostCount += 1;
      }
    };
    page.on('request', onReq);

    await page.click('.acp-nav-btn-sections');
    await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });

    const dupRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/replace-section') && res.request().method() === 'POST'
    );
    // Double click in fast succession via DOM click inside page to test in-flight guard without Playwright failing if modal closes
    await page.evaluate(() => {
      const btn = document.querySelector('#acp-sections-grid [data-section-id="hero"] [data-acp-action="duplicate"]');
      btn.click();
      btn.click();
    });
    const dupResp = await dupRespPromise;
    await page.waitForTimeout(300);
    page.off('request', onReq);

    assert.equal(dupResp.status(), 200, `Duplicate section expected 200, got ${dupResp.status()}`);
    assert.equal(dupPostCount, 1, `Double-click guard must allow only 1 replace-section POST, got ${dupPostCount}`);

    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });

    const dupCheck = await frame.evaluate(() => {
      const copy = document.getElementById('hero-kopie');
      const heroH1 = document.querySelectorAll('#hero h1').length;
      const copyH1 = copy ? copy.querySelectorAll('h1').length : -1;
      const copyH2 = copy ? copy.querySelectorAll('h2').length : -1;
      const slots = Array.from(document.querySelectorAll('[data-slot]')).map((el) => el.getAttribute('data-slot'));
      const uniqueSlots = new Set(slots);
      return {
        hasCopy: Boolean(copy),
        heroH1,
        copyH1,
        copyH2,
        totalSlots: slots.length,
        uniqueSlotsCount: uniqueSlots.size,
      };
    });
    assert.equal(dupCheck.hasCopy, true, '#hero-kopie must exist after reload');
    assert.equal(dupCheck.heroH1, 1, 'Original #hero must keep its <h1>');
    assert.equal(dupCheck.copyH1, 0, 'Duplicated #hero-kopie must have 0 <h1>');
    assert.ok(dupCheck.copyH2 >= 1, 'Duplicated #hero-kopie must downgrade <h1> to <h2>');
    assert.equal(dupCheck.totalSlots, dupCheck.uniqueSlotsCount, 'data-slot attributes across page must remain unique');

    const diskAfterDup = assertSwissGermanAndCleanDiskHtml(indexPath);
    assert.ok(diskAfterDup.includes('id="hero-kopie"'), 'Disk index.html must contain #hero-kopie');

    // 3. 409 Guards: SECTION_ALREADY_EXISTS + SECTION_CONFLICT (stale base_hash)
    const heroRaw = await frame.evaluate(() => document.getElementById('hero').outerHTML);
    const leistungenRaw = await frame.evaluate(() => document.getElementById('leistungen').outerHTML);
    await withExpectedHttpStatus(telemetry, [409], async () => {
      const resExists = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'hero-kopie',
          insert_after: 'hero',
          content: heroRaw.replace('id="hero"', 'id="hero-kopie"').replace('<h1', '<h2').replace('</h1>', '</h2>'),
          edit_source: 'duplicate_section',
        },
      });
      assert.equal(resExists.status, 409, `Duplicate existing section_id expected 409, got ${resExists.status}`);
      assert.equal(resExists.json && resExists.json.code, 'SECTION_ALREADY_EXISTS');

      const resConflict = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'leistungen',
          expected_section_sha256: '0'.repeat(64),
          content: leistungenRaw,
          edit_source: 'replace_modal',
        },
      });
      assert.equal(resConflict.status, 409, `Stale base_hash expected 409, got ${resConflict.status}`);
      assert.equal(resConflict.json && resConflict.json.code, 'SECTION_CONFLICT');
    });

    // 4. Reorder (Option A+): unified draft & live bar (#acp-sections-order-bar removed)
    const initHydratePromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/cockpit/stoerer-draft') && res.request().method() === 'GET'
    );
    await page.click('.acp-nav-btn-sections');
    await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
    await initHydratePromise;
    assert.equal(await page.locator('#acp-sections-order-bar').count(), 0, 'Legacy #acp-sections-order-bar must be removed');
    await page.waitForFunction(() => {
      const btn = document.querySelector('#acp-sections-grid [data-section-id="leistungen"] [data-acp-action="move-up"]');
      return btn && !btn.disabled;
    });
    await page.click('#acp-sections-grid [data-section-id="leistungen"] [data-acp-action="move-up"]');
    await page.waitForFunction(() => {
      const pill = document.getElementById('acp-stoerer-header-pill');
      return pill && pill.textContent.includes('UNGESPEICHERT');
    });

    // Save as private draft first -> live HTML MUST remain unchanged!
    const draftRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/cockpit/stoerer-draft') && res.request().method() === 'POST'
    );
    await page.click('#acp-btn-draft-stoerer');
    const draftResp = await draftRespPromise;
    assert.equal(draftResp.status(), 200, `Save order draft expected 200, got ${draftResp.status()}`);
    await page.waitForFunction(() => {
      const pill = document.getElementById('acp-stoerer-header-pill');
      return pill && pill.textContent.includes('ENTWURF GESPEICHERT');
    });

    // Close without confirm dialog & reload -> disk HTML still original order
    await page.click('#acp-sections-modal .acp-btn-close');
    await page.waitForFunction(() => !document.getElementById('acp-sections-modal').classList.contains('is-open'));
    const diskWhileDraft = assertSwissGermanAndCleanDiskHtml(indexPath);
    assert.ok(
      diskWhileDraft.indexOf('id="referenzen"') < diskWhileDraft.indexOf('id="leistungen"'),
      'Disk HTML MUST remain unchanged while order is only saved as draft'
    );

    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });

    // Reopen -> draft order is hydrated -> publish live via unified #acp-btn-save-stoerer
    const hydratePromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/cockpit/stoerer-draft') && res.request().method() === 'GET'
    );
    await page.click('.acp-nav-btn-sections');
    await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
    await hydratePromise;
    await page.waitForFunction(() => {
      const pill = document.getElementById('acp-stoerer-header-pill');
      return pill && pill.textContent.includes('ENTWURF GESPEICHERT');
    });
    const gridOrderHydrated = await page.evaluate(() =>
      Array.from(document.querySelectorAll('#acp-sections-grid .acp-section-card[data-movable="1"]')).map((el) => el.getAttribute('data-section-id'))
    );
    assert.ok(
      gridOrderHydrated.indexOf('leistungen') < gridOrderHydrated.indexOf('referenzen'),
      `Hydrated draft order must put leistungen before referenzen, got ${JSON.stringify(gridOrderHydrated)}`
    );

    const reorderRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/reorder-section') && res.request().method() === 'POST'
    );
    await page.click('#acp-btn-save-stoerer');
    const reorderResp = await reorderRespPromise;
    assert.equal(reorderResp.status(), 200, `Reorder section expected 200, got ${reorderResp.status()}`);
    await page.waitForFunction(() => {
      const pill = document.getElementById('acp-stoerer-header-pill');
      return pill && (pill.textContent.includes('ONLINE GESTELLT') || pill.textContent.includes('ÖFFENTLICH ONLINE'));
    });

    await page.click('#acp-sections-modal .acp-btn-close');
    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });

    const orderIds = await frame.evaluate(() =>
      Array.from(document.querySelectorAll('section[id]')).map((s) => s.id)
    );
    const idxLeist = orderIds.indexOf('leistungen');
    const idxRef = orderIds.indexOf('referenzen');
    assert.ok(idxLeist !== -1 && idxRef !== -1 && idxLeist < idxRef, `Expected #leistungen before #referenzen, got ${JSON.stringify(orderIds)}`);

    const diskAfterReorder = assertSwissGermanAndCleanDiskHtml(indexPath);
    assert.ok(
      diskAfterReorder.indexOf('id="leistungen"') < diskAfterReorder.indexOf('id="referenzen"'),
      'Disk HTML must show #leistungen before #referenzen'
    );

    // 5. Remove #hero-kopie: Cancel + in-place recovery -> Confirm 200 -> Reload verifies removal
    await page.click('.acp-nav-btn-sections');
    await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
    await page.click('#acp-sections-grid [data-section-id="hero-kopie"] [data-acp-action="remove"]');
    await page.waitForSelector('#acp-remove-section-modal.is-open', { state: 'visible' });

    // Cancel first -> modal closes & #hero-kopie stays intact
    await page.click('#acp-btn-cancel-remove-sec');
    await page.waitForFunction(() => !document.getElementById('acp-remove-section-modal').classList.contains('is-open'));
    assert.equal(await frame.locator('#hero-kopie').count(), 1, '#hero-kopie must remain after cancel');

    // Confirm removal
    await page.click('#acp-sections-grid [data-section-id="hero-kopie"] [data-acp-action="remove"]');
    await page.waitForSelector('#acp-remove-section-modal.is-open', { state: 'visible' });

    const removeRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/remove-section') && res.request().method() === 'POST'
    );
    await page.click('#acp-btn-confirm-remove-sec');
    const removeResp = await removeRespPromise;
    assert.equal(removeResp.status(), 200, `Remove section expected 200, got ${removeResp.status()}`);
    await page.waitForFunction(() => !document.getElementById('acp-remove-section-modal').classList.contains('is-open'));

    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });
    assert.equal(await frame.locator('#hero-kopie').count(), 0, '#hero-kopie must be absent after reload');

    const diskAfterRemove = assertSwissGermanAndCleanDiskHtml(indexPath);
    assert.equal(diskAfterRemove.includes('id="hero-kopie"'), false, '#hero-kopie must be removed from disk HTML');

    // Mobile 375x667 overflow check
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(250);
    await assertZeroOverflow(page, 'FS-03 mobile 375x667');
    await saveScreenshot(page, artifactsDir, 'fs03-mobile.png');

    assertCleanTelemetry(telemetry, 'FS-03');
  } finally {
    await context.close();
  }

  return 'FS-03 Section Focus, 1-Click Duplicate, 409 Guards, Reorder & Remove PASS';
}
