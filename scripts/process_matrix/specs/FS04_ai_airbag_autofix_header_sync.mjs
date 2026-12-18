import assert from 'node:assert/strict';
import crypto from 'node:crypto';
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

function sha256(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export async function run(ctx) {
  const { baseUrl, sandboxSlug, sandboxDir, artifactsDir, browser, sessions } = ctx;
  const cockpitUrl = `${baseUrl}/${sandboxSlug}/cockpit.html`;
  const indexPath = path.join(sandboxDir, 'index.html');
  const subpagePath = path.join(sandboxDir, 'ueber-uns.html');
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

    // 1. Client AI Airbag + 1-Click Auto-Fix on #bausteine
    await page.click('.acp-nav-btn-sections');
    await page.waitForSelector('#acp-sections-modal.is-open', { state: 'visible' });
    await page.click('#acp-sections-grid [data-section-id="bausteine"] [data-acp-action="replace"]');
    await page.waitForSelector('#acp-replace-section-modal.is-open', { state: 'visible' });

    const eszett = String.fromCharCode(0x00df);
    const emDash = String.fromCharCode(0x2014);
    const dirtyBausteine = [
      '```html',
      '<section id="bausteine" class="section-wrap" data-section="bausteine">',
      '  <div class="section-inner">',
      '    <h2 class="section-title">Modular ' + emDash + ' Gepruefte Bausteine</h2>',
      '    <div class="qa-custom-grid" data-wp-cols="2">',
      '      <div class="qa-custom-item" data-wp-item="true" id="wp-item-1">',
      '        <img src="images/nicht-vorhanden-qa.png" alt="Platzhalter" style="width:100%;height:auto;" />',
      '        <h3>Gro' + eszett + 'es Modul AutoFix</h3>',
      '        <p><a href="/ueber-uns.html">Mehr erfahren</a></p>',
      '      </div>',
      '      <div class="qa-custom-item" data-wp-item="true" id="wp-item-2">',
      '        <h3>Zweiter Baustein</h3>',
      '        <p>Sauberer Schweizer Text ohne Fehler.</p>',
      '      </div>',
      '    </div>',
      '  </div>',
      '</section>',
      '```',
    ].join('\n');

    await page.fill('#acp-replace-code-input', dirtyBausteine);
    await page.click('#acp-btn-apply-replace');

    // Airbag must block & render Auto-Fix button
    await page.waitForSelector('#acp-replace-airbag-status [data-acp-airbag-autofix="true"]', { state: 'visible' });
    const modalStillOpen = await page.evaluate(() =>
      document.getElementById('acp-replace-section-modal').classList.contains('is-open')
    );
    assert.equal(modalStillOpen, true, 'Client airbag must prevent invalid submission and keep modal open');
    await saveScreenshot(page, artifactsDir, 'fs04-airbag-autofix-desktop.png');

    // Click 1-Klick Auto-Fix -> clean HTML -> submit 200 -> reload verifies persistence
    await page.click('#acp-replace-airbag-status [data-acp-airbag-autofix="true"]');
    const fixedText = await page.inputValue('#acp-replace-code-input');
    assert.equal(fixedText.includes(eszett), false, 'Auto-Fix must replace Eszett with ss');
    assert.equal(fixedText.includes(emDash), false, 'Auto-Fix must replace Em-Dash');
    assert.equal(fixedText.includes('href="/ueber-uns.html"'), false, 'Auto-Fix must strip leading slash from root-relative link');
    assert.equal(fixedText.includes('nicht-vorhanden-qa.png'), false, 'Auto-Fix must repair invalid image path');
    assert.ok(fixedText.includes('Grosses Modul AutoFix'), 'Expected repaired Swiss-German heading');

    const applyRespPromise = page.waitForResponse(
      (res) => res.url().includes('/api/publish-career/replace-section') && res.request().method() === 'POST'
    );
    await page.click('#acp-btn-apply-replace');
    const applyResp = await applyRespPromise;
    assert.equal(applyResp.status(), 200, `Auto-fixed replace-section expected 200, got ${applyResp.status()}`);
    await page.waitForFunction(() => !document.getElementById('acp-replace-section-modal').classList.contains('is-open'));

    await page.reload({ waitUntil: 'domcontentloaded' });
    frame = await waitForCockpitReady(page, { expectLight: false });
    const bausteineText = await frame.textContent('#bausteine');
    assert.ok(bausteineText.includes('Grosses Modul AutoFix'), 'Auto-fixed #bausteine must persist after reload');
    assertSwissGermanAndCleanDiskHtml(indexPath);

    // 2. Backend Airbag 400 Parity (<script>, MULTI_ROOT_FRAGMENT, DEAD_FORM, SWISS_LANG_VIOLATION)
    await withExpectedHttpStatus(telemetry, [400], async () => {
      // 2a. <script>
      const rScript = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'bausteine',
          content: '<section id="bausteine" class="section-wrap"><h2>XSS</h2><script>alert(1)</script></section>',
          edit_source: 'replace_modal',
        },
      });
      assert.equal(rScript.status, 400, `Backend script injection expected 400, got ${rScript.status}`);

      // 2b. MULTI_ROOT_FRAGMENT
      const rMulti = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'bausteine',
          content: '<section id="bausteine"><h2>A</h2></section><section id="extra"><h2>B</h2></section>',
          edit_source: 'replace_modal',
        },
      });
      assert.equal(rMulti.status, 400, `Backend MULTI_ROOT_FRAGMENT expected 400, got ${rMulti.status}`);

      // 2c. DEAD_FORM
      const rDeadForm = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'kontakt',
          content: '<section id="kontakt" class="section-wrap"><h2>Kontakt</h2><form><input type="text" name="x"><button type="submit">Senden</button></form></section>',
          edit_source: 'replace_modal',
        },
      });
      assert.equal(rDeadForm.status, 400, `Backend DEAD_FORM expected 400, got ${rDeadForm.status}`);

      // 2d. SWISS_LANG_VIOLATION (Eszett)
      const rEszett = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'bausteine',
          content: '<section id="bausteine" class="section-wrap"><h2>Stra' + eszett + 'e</h2><p>Inhalt</p></section>',
          edit_source: 'replace_modal',
        },
      });
      assert.equal(rEszett.status, 400, `Backend SWISS_LANG_VIOLATION expected 400, got ${rEszett.status}`);
    });

    // 3. Multi-Page Header Sync (#top-bar + #mobileNavDrawer -> index.html & ueber-uns.html + per-page active class)
    const syncedHeaderHtml = [
      '<header id="top-bar" class="top-bar" data-section="top-bar">',
      '  <div class="top-bar-inner">',
      '    <a href="index.html" class="brand">QA Studio Sync</a>',
      '    <nav class="main-nav" aria-label="Hauptnavigation">',
      '      <a href="index.html" class="active">Startseite QA</a>',
      '      <a href="ueber-uns.html">Ueber uns</a>',
      '      <a href="index.html#kontakt">Kontakt</a>',
      '    </nav>',
      '  </div>',
      '  <div id="mobileNavDrawer" class="mobile-drawer">',
      '    <a href="index.html" class="active">Startseite QA</a>',
      '    <a href="ueber-uns.html">Ueber uns</a>',
      '  </div>',
      '</header>',
    ].join('\n');

    const hdrSyncRes = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
      method: 'POST',
      body: {
        client: sandboxSlug,
        file: 'index.html',
        section_id: 'top-bar',
        content: syncedHeaderHtml,
        edit_source: 'replace_modal',
      },
    });
    assert.equal(hdrSyncRes.status, 200, `Header sync replace-section expected 200, got ${hdrSyncRes.status}`);

    const idxDisk = assertSwissGermanAndCleanDiskHtml(indexPath);
    const subDisk = assertSwissGermanAndCleanDiskHtml(subpagePath);
    assert.ok(idxDisk.includes('QA Studio Sync') && idxDisk.includes('Startseite QA'), 'index.html header must update');
    assert.ok(subDisk.includes('QA Studio Sync') && subDisk.includes('Startseite QA'), 'ueber-uns.html header must sync');
    assert.ok(
      subDisk.includes('href="ueber-uns.html" class="active"') || subDisk.includes('class="active" href="ueber-uns.html"'),
      'ueber-uns.html must keep active class on ueber-uns.html link (not index.html)'
    );

    // 4. Negative Header-Sync Atomic Rollback (400 on broken header missing <nav> -> SHA-256 unchanged on both files)
    const idxShaBefore = sha256(indexPath);
    const subShaBefore = sha256(subpagePath);
    await withExpectedHttpStatus(telemetry, [400], async () => {
      const brokenHdrRes = await apiFetchFromBrowser(page, '/api/publish-career/replace-section', {
        method: 'POST',
        body: {
          client: sandboxSlug,
          file: 'index.html',
          section_id: 'top-bar',
          content: '<header id="top-bar" class="top-bar"><div class="top-bar-inner"><span>Kaputt ohne Nav</span></div></header>',
          edit_source: 'replace_modal',
        },
      });
      assert.equal(brokenHdrRes.status, 400, `Broken header without <nav> expected 400, got ${brokenHdrRes.status}`);
    });
    assert.equal(sha256(indexPath), idxShaBefore, 'index.html must remain atomically unchanged after failed header sync');
    assert.equal(sha256(subpagePath), subShaBefore, 'ueber-uns.html must remain atomically unchanged after failed header sync');

    // 5. Verify synced subpage renders cleanly in browser + Mobile 375x667 overflow check
    await page.goto(`${baseUrl}/${sandboxSlug}/ueber-uns.html`, { waitUntil: 'domcontentloaded' });
    const subHeaderText = await page.textContent('#top-bar');
    assert.ok(subHeaderText.includes('QA Studio Sync') && subHeaderText.includes('Startseite QA'));
    const subActiveHref = await page.getAttribute('#top-bar nav a.active', 'href');
    assert.equal(subActiveHref, 'ueber-uns.html', 'Live ueber-uns.html must highlight ueber-uns.html as active');

    await page.goto(cockpitUrl, { waitUntil: 'domcontentloaded' });
    await waitForCockpitReady(page, { expectLight: false });
    await page.setViewportSize({ width: 375, height: 667 });
    await page.waitForTimeout(250);
    await assertZeroOverflow(page, 'FS-04 mobile 375x667');
    await saveScreenshot(page, artifactsDir, 'fs04-mobile.png');

    assertCleanTelemetry(telemetry, 'FS-04');
  } finally {
    await context.close();
  }

  return 'FS-04 AI Airbag, 1-Click Auto-Fix, Backend 400 Parity & Multi-Page Header Sync PASS';
}
