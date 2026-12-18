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
  const { baseUrl, sandboxSlug, otherSlug, sandboxDir, artifactsDir, browser, sessions } = ctx;
  const cockpitUrl = `${baseUrl}/${sandboxSlug}/cockpit.html`;
  const indexPath = path.join(sandboxDir, 'index.html');
  const fullCookie = sessions.full;
  const lightCookie = sessions.light;
  assert.ok(fullCookie && fullCookie.cookie, 'Missing full QA session');
  assert.ok(lightCookie && lightCookie.cookie, 'Missing light QA session');

  // 1. Unauthenticated browser context -> 401 on /api/auth/me & mutation + WP_AUTH_STATE === error
  {
    const { context, page, telemetry } = await createCagedSession(browser, {
      baseUrl,
      cookieName: null,
      cookieValue: null,
      viewport: { width: 1440, height: 900 },
    });
    try {
      await withExpectedHttpStatus(telemetry, [401], async () => {
        await page.goto(cockpitUrl, { waitUntil: 'domcontentloaded' });
        await waitForCockpitReady(page, { expectAuthError: true });

        const meRes = await apiFetchFromBrowser(page, '/api/auth/me');
        assert.equal(meRes.status, 401, `Expected /api/auth/me -> 401, got ${meRes.status}`);

        const mutRes = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            section_id: 'hero',
            content: '<section id="hero" class="hero-section"><h1>Unauth</h1></section>',
          },
        });
        assert.equal(mutRes.status, 401, `Expected unauth replace-section -> 401, got ${mutRes.status}`);
      });
      assertCleanTelemetry(telemetry, 'FS-01 unauth');
    } finally {
      await context.close();
    }
  }

  // 2. Full account -> Desktop 1440x900 + full UI parity + Mobile 375x667 overflow check
  {
    const { context, page, telemetry } = await createCagedSession(browser, {
      baseUrl,
      cookieName: 'wp_session',
      cookieValue: fullCookie.cookie,
      viewport: { width: 1440, height: 900 },
    });
    try {
      await page.goto(cockpitUrl, { waitUntil: 'domcontentloaded' });
      await waitForCockpitReady(page, { expectLight: false });

      await page.waitForSelector('.acp-nav-btn-sections', { state: 'visible' });
      await page.waitForSelector('#acp-btn-toggle-inline-edit', { state: 'visible' });

      await page.click('.acp-nav-btn-sections');
      await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
      const fullActions = await page.evaluate(() => ({
        replaceCount: document.querySelectorAll('#acp-sections-grid [data-acp-action="replace"]').length,
        dupCount: document.querySelectorAll('#acp-sections-grid [data-acp-action="duplicate"]').length,
        removeCount: document.querySelectorAll('#acp-sections-grid [data-acp-action="remove"]').length,
      }));
      assert.ok(fullActions.replaceCount >= 1, 'Full user must see replace section button');
      assert.ok(fullActions.dupCount >= 1, 'Full user must see duplicate section button');
      assert.ok(fullActions.removeCount >= 1, 'Full user must see remove section button');

      await page.click('#acp-sections-modal .acp-btn-close');
      await page.waitForFunction(() => !document.getElementById('acp-sections-modal').classList.contains('is-open'));

      await assertZeroOverflow(page, 'FS-01 full desktop 1440x900');
      await saveScreenshot(page, artifactsDir, 'fs01-full-desktop.png');

      // Cross-tenant 403 check for Full user on sandbox-fastsite-qa-other
      await withExpectedHttpStatus(telemetry, [403], async () => {
        const xtGet = await apiFetchFromBrowser(page, `/api/publish-career/section-hashes?client=${encodeURIComponent(otherSlug)}&file=index.html`);
        assert.equal(xtGet.status, 403, `Full cross-tenant GET expected 403, got ${xtGet.status}`);
        const xtPost = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
          method: 'POST',
          body: {
            client: otherSlug,
            file: 'index.html',
            section_id: 'hero',
            content: '<section id="hero" class="hero-section"><h1>Cross Tenant</h1></section>',
          },
        });
        assert.equal(xtPost.status, 403, `Full cross-tenant POST expected 403, got ${xtPost.status}`);
      });

      // Mobile 375x667 check
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(250);
      await assertZeroOverflow(page, 'FS-01 full mobile 375x667');
      assertCleanTelemetry(telemetry, 'FS-01 full');
    } finally {
      await context.close();
    }
  }

  // 3. Light account (agency_staff light) -> UI parity + Backend 403 checks + Cross-Tenant 403 + Text-Only Live Edit + Mobile
  {
    const { context, page, telemetry } = await createCagedSession(browser, {
      baseUrl,
      cookieName: 'wp_session',
      cookieValue: lightCookie.cookie,
      viewport: { width: 1440, height: 900 },
    });
    try {
      await page.goto(cockpitUrl, { waitUntil: 'domcontentloaded' });
      const frame = await waitForCockpitReady(page, { expectLight: true });

      const uiParity = await page.evaluate(() => {
        const bodyIsLight = document.body.classList.contains('acp-light-mode');
        const inlineBtn = document.getElementById('acp-btn-toggle-inline-edit');
        return {
          bodyIsLight,
          inlineVisible: Boolean(inlineBtn && inlineBtn.offsetParent !== null),
          enforced: window.WP_SERVER_ENFORCED_MODE,
        };
      });
      assert.equal(uiParity.enforced, 'light', 'Light mode must be server-enforced');
      assert.equal(uiParity.inlineVisible, true, 'Light user must be allowed inline text edit button');

      await page.click('.acp-nav-btn-sections');
      await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
      const lightHiddenControls = await page.evaluate(() => {
        const grid = document.getElementById('acp-sections-grid');
        const vis = (el) => Boolean(el && getComputedStyle(el).display !== 'none' && el.offsetParent !== null);
        const replaceVis = Array.from(grid.querySelectorAll('[data-acp-action="replace"]')).filter(vis).length;
        const dupVis = Array.from(grid.querySelectorAll('[data-acp-action="duplicate"]')).filter(vis).length;
        const removeVis = Array.from(grid.querySelectorAll('[data-acp-action="remove"]')).filter(vis).length;
        const moveVis = Array.from(grid.querySelectorAll('[data-acp-action="move-up"], [data-acp-action="move-down"]')).filter(vis).length;
        return { replaceVis, dupVis, removeVis, moveVis };
      });
      assert.equal(lightHiddenControls.replaceVis, 0, 'Light mode must hide replace controls');
      assert.equal(lightHiddenControls.dupVis, 0, 'Light mode must hide duplicate controls');
      assert.equal(lightHiddenControls.removeVis, 0, 'Light mode must hide remove controls');
      assert.equal(lightHiddenControls.moveVis, 0, 'Light mode must hide reorder controls');

      await page.click('#acp-sections-modal .acp-btn-close');
      await page.waitForFunction(() => !document.getElementById('acp-sections-modal').classList.contains('is-open'));
      await saveScreenshot(page, artifactsDir, 'fs01-light-desktop.png');
      await assertZeroOverflow(page, 'FS-01 light desktop 1440x900');

      // Backend 403 RBAC Parity Checks under light cookie
      const heroRaw = await frame.evaluate(() => document.getElementById('hero').outerHTML);
      const leistungenRaw = await frame.evaluate(() => document.getElementById('leistungen').outerHTML);
      const structuralLeistungen = leistungenRaw.replace('data-wp-cols="3"', 'data-wp-cols="4"');

      await withExpectedHttpStatus(telemetry, [403], async () => {
        // 3a. Cross-tenant 403
        const xt = await apiFetchFromBrowser(page, `/api/publish-career/section-hashes?client=${encodeURIComponent(otherSlug)}&file=index.html`);
        assert.equal(xt.status, 403, `Light cross-tenant GET expected 403, got ${xt.status}`);

        // 3b. unit_editor replace-section -> 403
        const rUnit = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            section_id: 'leistungen',
            content: leistungenRaw,
            edit_source: 'unit_editor',
          },
        });
        assert.equal(rUnit.status, 403, `Light replace-section unit_editor expected 403, got ${rUnit.status}`);
        assert.equal(rUnit.json && rUnit.json.code, 'LIGHT_MODE_STRUCTURAL_EDIT_FORBIDDEN');

        // 3c. Structural DOM change in replace-section -> 403
        const rStruct = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            section_id: 'leistungen',
            content: structuralLeistungen,
            edit_source: 'inline_edit',
          },
        });
        assert.equal(rStruct.status, 403, `Light structural replace-section expected 403, got ${rStruct.status}`);
        assert.equal(rStruct.json && rStruct.json.code, 'LIGHT_MODE_STRUCTURAL_EDIT_FORBIDDEN');

        // 3d. insert_after -> 403
        const rInsert = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            section_id: 'hero-sneak',
            insert_after: 'hero',
            content: heroRaw.replace('id="hero"', 'id="hero-sneak"').replace('<h1', '<h2').replace('</h1>', '</h2>'),
            edit_source: 'duplicate_section',
          },
        });
        assert.equal(rInsert.status, 403, `Light insert_after expected 403, got ${rInsert.status}`);

        // 3e. cockpit/draft unit_editor -> 403
        const rDraftUnit = await apiFetchFromBrowser(page, '/api/publish-career/cockpit/draft', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            edit_source: 'unit_editor',
            sections: { leistungen: leistungenRaw },
          },
        });
        assert.equal(rDraftUnit.status, 403, `Light draft unit_editor expected 403, got ${rDraftUnit.status}`);

        // 3f. cockpit/draft structural DOM change -> 403
        const rDraftStruct = await apiFetchFromBrowser(page, '/api/publish-career/cockpit/draft', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            sections: { leistungen: structuralLeistungen },
          },
        });
        assert.equal(rDraftStruct.status, 403, `Light structural draft expected 403, got ${rDraftStruct.status}`);

        // 3g. reorder-section -> 403
        const rReorder = await apiFetchFromBrowser(page, '/api/publish-career/reorder-section', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            order: ['hero', 'leistungen', 'referenzen', 'bausteine', 'editorial', 'kontakt'],
          },
        });
        assert.equal(rReorder.status, 403, `Light reorder-section expected 403, got ${rReorder.status}`);

        // 3h. remove-section -> 403
        const rRemove = await apiFetchFromBrowser(page, '/api/publish-career/remove-section', {
          method: 'POST',
          body: {
            client: sandboxSlug,
            file: 'index.html',
            section_id: 'bausteine',
          },
        });
        assert.equal(rRemove.status, 403, `Light remove-section expected 403, got ${rRemove.status}`);
      });

      // 4. Positive text-only inline edit under Light mode -> Publish 200 -> Reload persists
      const alreadyInline = await page.evaluate(() => typeof window.acpInlineEditActive !== 'undefined' && Boolean(window.acpInlineEditActive));
      if (!alreadyInline) {
        await page.click('#acp-btn-toggle-inline-edit');
      }
      const liveFrame = await getViewportFrame(page);
      await liveFrame.waitForFunction(() => Boolean(document.querySelector('#hero h1[contenteditable="true"]')));

      // Verify Light user does NOT get structural unit toolbar on #dl-card-1
      const lightUnitCount = await liveFrame.evaluate(() => document.querySelectorAll('[data-acp-unit-item="1"]').length);
      assert.equal(lightUnitCount, 0, 'Light mode must not attach structural unit editor items');

      const markerText = 'FastSite QA Light Edit Geprueft';
      await liveFrame.evaluate((newTxt) => {
        const h1 = document.querySelector('#hero h1');
        h1.textContent = newTxt;
        h1.dispatchEvent(new Event('input', { bubbles: true }));
      }, markerText);

      const saveRespPromise = page.waitForResponse(
        (res) => res.url().includes('/api/publish-career/replace-section') && res.request().method() === 'POST'
      );
      await page.click('#acp-btn-save-inline');
      const saveResp = await saveRespPromise;
      assert.equal(saveResp.status(), 200, `Light text-only inline publish expected 200, got ${saveResp.status()}`);
      await page.waitForFunction(() => window.acpDirtySections && window.acpDirtySections.size === 0);

      await page.reload({ waitUntil: 'domcontentloaded' });
      const reloadedFrame = await waitForCockpitReady(page, { expectLight: true });
      const h1After = await reloadedFrame.textContent('#hero h1');
      assert.equal(h1After.trim(), markerText, 'Light text edit must persist after reload');

      const diskHtml = assertSwissGermanAndCleanDiskHtml(indexPath);
      assert.ok(diskHtml.includes(markerText), 'Updated H1 must be written to sandbox index.html');

      // Mobile 375x667 screenshot & overflow check
      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(250);
      await assertZeroOverflow(page, 'FS-01 light mobile 375x667');
      await saveScreenshot(page, artifactsDir, 'fs01-light-mobile.png');

      assertCleanTelemetry(telemetry, 'FS-01 light');
    } finally {
      await context.close();
    }
  }

  return 'FS-01 Auth, Light/Full Parity, 403 RBAC, Cross-Tenant & Light Text Edit PASS';
}
