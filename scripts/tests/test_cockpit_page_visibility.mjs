import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/node_modules/playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const CHROME = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';
const SHOTS = '/tmp/fastsite_pvis_shots';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const urlObj = new URL(req.url, 'http://127.0.0.1');
      let p = decodeURIComponent(urlObj.pathname);
      if (p === '/') p = '/index.html';
      const full = path.join(ROOT, p);
      if (fs.existsSync(full) && fs.statSync(full).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(full)] || 'application/octet-stream' });
        fs.createReadStream(full).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ srv, port: srv.address().port }));
  });
}

async function main() {
  const { srv, port } = await startServer();
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const errors = [];

  try {
    // 1. Cockpit UI Test (Desktop 1280x800)
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { if (!e.message.includes('Transition was aborted')) errors.push('PAGEERROR: ' + e.message); });

    const calls = [];
    await page.route('**/api/auth/**', (route) => {
      const url = route.request().url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            authenticated: true,
            email: 'david.huegli@magnet-xs.com',
            highest_role: 'platform_owner',
            can_manage_team: true,
            sites: [{ slug: 'preview-her11', display_name: 'HER11', effective_role: 'platform_owner', effective_mode: 'full', review_pins_enabled: true }],
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pins: [] }) });
    });

    await page.route('**/api/publish-career/toggle-page-visibility', async (route) => {
      const body = route.request().postDataJSON();
      calls.push(body);
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          client: body.client,
          file: body.file,
          is_hidden: body.hidden,
          redirect_target: body.hidden ? (body.redirect_target || '') : '',
          body_links_redirected: body.hidden ? 4 : 0,
          body_links_warning: [],
        }),
      });
    });

    await page.goto(`http://127.0.0.1:${port}/preview-her11/cockpit.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);

    // Since mach-mit.html is currently hidden in preview-her11, test full cycle:
    // First open directory modal and capture screenshot showing AUSGEBLENDET badge + Eye-Off button!
    await page.click('.acp-nav-btn-directory');
    await page.waitForSelector('#acp-directory-modal.is-open');
    await page.waitForTimeout(250);

    // index.html must NOT have an eye button
    assert.equal(await page.locator('[data-page-vis-file="index.html"]').count(), 0, 'index.html must not have eye button');
    // mach-mit.html MUST have an eye button & AUSGEBLENDET badge
    assert.equal(await page.locator('[data-page-vis-file="mach-mit.html"]').count(), 1, 'mach-mit.html must have eye button');
    const modalHtml = await page.locator('#acp-directory-tbody').textContent();
    assert.ok(modalHtml.includes('AUSGEBLENDET'), 'Expected AUSGEBLENDET badge on mach-mit.html');

    await page.screenshot({ path: path.join(SHOTS, 'cockpit_pages_modal.png') });

    // Click eye button on mach-mit.html to UNHIDE (direct 1-click, no redirect modal)
    await page.click('[data-page-vis-file="mach-mit.html"]');
    await page.waitForTimeout(250);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].hidden, false);

    // Now click eye button on mach-mit.html to HIDE -> MUST open #acp-hide-page-modal with kontakt.html pre-selected!
    await page.click('[data-page-vis-file="mach-mit.html"]');
    await page.waitForSelector('#acp-hide-page-modal.is-open');
    await page.waitForTimeout(200);
    const selectedTarget = await page.inputValue('#acp-hide-page-redirect-select');
    assert.equal(selectedTarget, 'kontakt.html', `Expected kontakt.html pre-selected, got ${selectedTarget}`);

    await page.screenshot({ path: path.join(SHOTS, 'cockpit_redirect_dialog.png') });

    // Confirm hide & redirect
    await page.click('#acp-btn-confirm-hide-page');
    await page.waitForTimeout(300);
    assert.equal(calls.length, 2);
    assert.equal(calls[1].hidden, true);
    assert.equal(calls[1].redirect_target, 'kontakt.html');

    // Switch simulator to mach-mit.html -> verify #acp-hidden-page-banner appears and 1-click Unhide works WITHOUT F5
    await page.evaluate(() => {
      acpToggleDirectoryModal();
      acpSwitchJob('mach-mit');
    });
    await page.waitForTimeout(300);
    assert.equal(await page.locator('#acp-hidden-page-banner').isVisible(), true, 'Banner must appear on hidden page');
    await page.click('#acp-btn-unhide-banner');
    await page.waitForTimeout(300);
    assert.equal(calls.length, 3);
    assert.equal(calls[2].hidden, false);
    assert.equal(await page.locator('#acp-hidden-page-banner').isVisible(), false, 'Banner must hide after unhide without F5');

    // 2. Capture preview-her11/index.html Desktop (1280x720) & Mobile (375x667) for #UI-22 VISUAL_EYE_CHECK
    const pD = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage();
    await pD.goto(`http://127.0.0.1:${port}/preview-her11/index.html`, { waitUntil: 'networkidle' });
    await pD.waitForTimeout(400);
    const navVisibleText = await pD.locator('header').innerText();
    assert.ok(!navVisibleText.includes('Partnerschaft'), 'Hidden Partnerschaft still visible in header!');
    assert.ok(!navVisibleText.includes('starte mit uns'), 'Hidden header CTA still visible in header!');
    await pD.screenshot({ path: path.join(SHOTS, 'her11_desktop.png') });

    const pM = await (await browser.newContext({ viewport: { width: 375, height: 667 } })).newPage();
    await pM.goto(`http://127.0.0.1:${port}/preview-her11/index.html`, { waitUntil: 'networkidle' });
    await pM.waitForTimeout(400);
    const thumbVis = await pM.locator('.mobile-thumb-bar').textContent();
    assert.ok(thumbVis.includes('Ausbildung') && thumbVis.includes('Kontakt'), 'Remaining thumb buttons missing');
    const machThumbHidden = await pM.locator('.mobile-thumb-bar a[href="mach-mit.html"]').isVisible();
    assert.equal(machThumbHidden, false, 'Hidden thumb button still visible on mobile!');
    await pM.screenshot({ path: path.join(SHOTS, 'her11_mobile.png') });

    assert.equal(errors.length, 0, 'Page errors: ' + errors.join('; '));
    console.log('M7_PLAYWRIGHT_PAGE_VISIBILITY_ALL_PASS');
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((e) => {
  console.error('FAIL:', e);
  process.exit(1);
});
