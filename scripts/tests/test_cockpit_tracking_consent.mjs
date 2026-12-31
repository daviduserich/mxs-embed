import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/node_modules/playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const CHROME = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';
const TRACKER_RE = /(googletagmanager\.com|google-analytics\.com|connect\.facebook\.net|facebook\.com\/tr)/i;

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
      const p = decodeURIComponent(urlObj.pathname);
      const fp = path.join(ROOT, p);
      if (fp.startsWith(ROOT) && fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        const ext = path.extname(fp).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      resolve({ srv, base: `http://127.0.0.1:${port}` });
    });
  });
}

async function main() {
  const { srv, base } = await startServer();
  const browser = await chromium.launch({ executablePath: CHROME, headless: true });

  const fixtureLive = fs.readFileSync('/tmp/wp_tracking_fixture_live.html', 'utf-8');
  const fixtureNoFooter = fs.readFileSync('/tmp/wp_tracking_fixture_nofooter.html', 'utf-8');
  const fixtureSiteA = fs.readFileSync('/tmp/wp_tracking_fixture_site_a.html', 'utf-8');
  const fixtureSiteB = fs.readFileSync('/tmp/wp_tracking_fixture_site_b.html', 'utf-8');

  try {
    // ── M6: Cockpit Full (owner) vs Light vs Staff ─────────────────────────
    const makeAuthMock = (role, mode) => ({
      ok: true,
      user: { email: `${role}@magnet-xs.com`, name: 'Test User' },
      highest_role: role,
      is_platform_owner: role === 'platform_owner',
      sites: [{
        slug: 'preview-her11',
        name: 'HER11',
        agency_name: 'magnet-Xs',
        effective_role: role,
        mode,
        fssr_enabled: false,
        google_reviews_enabled: false,
      }],
    });

    async function runCockpitCase({ role, mode, urlSuffix, expectVisible, captureShots }) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
      await page.route('**/api/auth/me*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(makeAuthMock(role, mode)) }));
      await page.route('**/api/publish-career/tracking-config*', (r) => {
        if (r.request().method() === 'GET') {
          return r.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
              ok: true,
              client: 'preview-her11',
              config: { gsc_token: 'gFP3xC2V2rD-Qh8hvrZtAV7-tGPF9JXbT_X20Lv13Z4', gtm_id: '', ga4_id: '', meta_pixel_id: '', consent_mode: 'off', allow_on_preview: false, privacy_url: 'kontakt.html' },
              pages: ['index.html', 'ausbildung.html', 'kontakt.html'],
              has_active_tracker: false,
            }),
          });
        }
        return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, config: {}, changed_files: [], warnings: [] }) });
      });
      // Silence unrelated backend polling
      await page.route('**/api/publish-career/logs*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      await page.route('**/api/publish-career/cockpit/draft*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
      await page.route('**/api/auth/reviews*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"reviews":[]}' }));
      await page.route('**/api/webpilot/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"pins":[]}' }));
      await page.route('**/api/team-*', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));

      await page.goto(`${base}/preview-her11/cockpit.html${urlSuffix}`, { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(1200);
      await page.evaluate(() => {
        window.WP_AUTH_STATE = 'ok';
        window.WP_AUTH_ME = {
          highest_role: window.__TEST_ROLE,
          sites: [{ slug: 'preview-her11', name: 'HER11', agency_name: 'magnet-Xs', effective_role: window.__TEST_ROLE, mode: window.__TEST_MODE, fssr_enabled: false, google_reviews_enabled: false }],
        };
      });
      await page.evaluate(({ role, mode }) => {
        window.WP_AUTH_STATE = 'ok';
        window.WP_AUTH_ME = {
          highest_role: role,
          sites: [{ slug: 'preview-her11', name: 'HER11', agency_name: 'magnet-Xs', effective_role: role, mode, fssr_enabled: false, google_reviews_enabled: false }],
        };
        if (typeof window.acpOpenModulesModal === 'function') window.acpOpenModulesModal();
      }, { role, mode });
      await page.waitForTimeout(400);
      const count = await page.locator('#acp-tracking-module-card').count();
      assert.equal(count > 0, expectVisible, `M6 ${role}/${mode}${urlSuffix}: expected visible=${expectVisible}, got count=${count}`);

      if (expectVisible && captureShots) {
        await page.locator('#acp-btn-tracking-toggle-editor').click();
        await page.waitForTimeout(150);
        // Paste Jenny's mixed snippet and verify live warning + auto opt-in
        await page.locator('#acp-trk-gtm_id').fill(`<script async src="https://www.googletagmanager.com/gtm.js?id=GTM-TLC867RB"></script> <script>window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date());</script>`);
        await page.waitForTimeout(150);
        const warnText = await page.locator('#acp-trk-prev-gtm_id').textContent();
        assert.match(warnText, /Misch-Snippet.*GTM-TLC867RB/, `Expected mixed snippet warning, got: ${warnText}`);
        const optInChecked = await page.locator('#acp-trk-consent-optin').isChecked();
        assert.equal(optInChecked, true, 'Consent banner should auto-check when tracker added');
        await page.locator('#acp-tracking-module-card').scrollIntoViewIfNeeded();
        await page.screenshot({ path: '/tmp/ui22_cockpit_tracking_desktop.png', fullPage: false });

        await page.setViewportSize({ width: 375, height: 667 });
        await page.waitForTimeout(200);
        await page.locator('#acp-tracking-module-card').scrollIntoViewIfNeeded();
        await page.screenshot({ path: '/tmp/ui22_cockpit_tracking_mobile.png', fullPage: false });
      }
      assert.equal(errors.length, 0, `M6 errors: ${errors.join('; ')}`);
      await ctx.close();
    }

    await runCockpitCase({ role: 'agency_owner', mode: 'full', urlSuffix: '', expectVisible: true, captureShots: true });
    await runCockpitCase({ role: 'agency_owner', mode: 'full', urlSuffix: '?mode=light', expectVisible: false, captureShots: false });
    await runCockpitCase({ role: 'agency_staff', mode: 'full', urlSuffix: '', expectVisible: false, captureShots: false });
    console.log('M6_PASS');

    // ── M7: Pre-Consent Blocking on simulated live host ────────────────────
    {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const trackerReqs = [];
      await page.route('https://her11.ch/**', async (r) => {
        const u = new URL(r.request().url());
        if (u.pathname === '/' || u.pathname === '/index.html') {
          return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fixtureLive });
        }
        const fp = path.join(ROOT, 'preview-her11', u.pathname);
        if (fs.existsSync(fp) && fs.statSync(fp).isFile()) {
          const ext = path.extname(fp).toLowerCase();
          return r.fulfill({ status: 200, contentType: MIME[ext] || 'application/octet-stream', body: fs.readFileSync(fp) });
        }
        return r.fulfill({ status: 404, body: '' });
      });
      await page.route(TRACKER_RE, (r) => {
        trackerReqs.push(r.request().url());
        return r.fulfill({ status: 200, contentType: 'application/javascript', body: '/* stub */' });
      });
      await page.route('https://fonts.googleapis.com/**', (r) => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
      await page.route('https://fonts.gstatic.com/**', (r) => r.fulfill({ status: 200, body: '' }));

      await page.goto('https://her11.ch/', { waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(400);
      assert.equal(trackerReqs.length, 0, `M7 pre-consent MUST have 0 tracker requests, got: ${trackerReqs.join(', ')}`);
      assert.equal(await page.locator('#wp-consent-banner').isVisible(), true, 'Banner should be visible before decision');
      await page.screenshot({ path: '/tmp/ui22_consent_banner_desktop.png', fullPage: false });

      await page.setViewportSize({ width: 375, height: 667 });
      await page.waitForTimeout(200);
      await page.screenshot({ path: '/tmp/ui22_consent_banner_mobile.png', fullPage: false });

      await page.locator('[data-wp-consent-act="accept"]').click();
      await page.waitForTimeout(500);
      assert.equal(await page.locator('#wp-consent-banner').isVisible(), false, 'Banner should hide after accept');
      assert.equal(await page.locator('button[data-wp-consent-link="1"]').isVisible(), true, 'Reopen button should be visible');
      assert.ok(trackerReqs.some((u) => /googletagmanager\.com\/gtm\.js\?id=GTM-TLC867RB/.test(u)), `Expected GTM loader, got ${trackerReqs}`);
      assert.ok(trackerReqs.some((u) => /googletagmanager\.com\/gtag\/js\?id=G-AB12CD34EF/.test(u)), `Expected GA4 loader, got ${trackerReqs}`);
      assert.ok(trackerReqs.some((u) => /connect\.facebook\.net/.test(u)), `Expected Meta loader, got ${trackerReqs}`);
      const dlJson = await page.evaluate(() => JSON.stringify(window.dataLayer || []));
      assert.ok(dlJson.includes('gtm.start') && dlJson.includes('granted'), `Expected gtm.start & granted in dataLayer: ${dlJson}`);
      await ctx.close();
      console.log('M7_PASS', { postConsentReqs: trackerReqs.length });
    }

    // ── M8: Reject, Revocation without Footer, Cross-Tenant & Hostname-Guard
    {
      // 8a: Reject keeps 0 requests & stays closed after reload
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      const page = await ctx.newPage();
      const trackerReqs = [];
      await page.route('https://her11.ch/**', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fixtureNoFooter }));
      await page.route(TRACKER_RE, (r) => { trackerReqs.push(r.request().url()); return r.fulfill({ status: 200, body: '' }); });
      await page.goto('https://her11.ch/', { waitUntil: 'domcontentloaded' });
      await page.locator('[data-wp-consent-act="reject"]').click();
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForTimeout(300);
      assert.equal(trackerReqs.length, 0, 'M8a reject must have 0 requests');
      assert.equal(await page.locator('#wp-consent-banner').isVisible(), false, 'M8a banner must stay hidden after reload');

      // 8b: Revocation WITHOUT footer (accepted -> reopen -> rejected -> reload stays closed!)
      await page.locator('button[data-wp-consent-link="1"]').click();
      await page.locator('[data-wp-consent-act="accept"]').click();
      await page.waitForTimeout(300);
      assert.ok(trackerReqs.length > 0, 'M8b accept should trigger trackers');
      trackerReqs.length = 0;
      await page.locator('button[data-wp-consent-link="1"]').click();
      assert.equal(await page.locator('#wp-consent-banner').isVisible(), true, 'M8b reopen without footer must show banner');
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        page.locator('[data-wp-consent-act="reject"]').click(),
      ]);
      await page.waitForTimeout(300);
      assert.equal(trackerReqs.length, 0, 'M8b post-revocation reload must have 0 requests');
      assert.equal(await page.locator('#wp-consent-banner').isVisible(), false, 'M8b banner must stay closed after revocation reload');
      const lsVal = await page.evaluate(() => localStorage.getItem('wp_consent_v1::her11.ch::preview-her11'));
      assert.equal(lsVal, 'rejected', `M8b localStorage key must be 'rejected', got ${lsVal}`);
      await ctx.close();

      // 8c: Cross-Tenant isolation on same origin
      const ctx2 = await browser.newContext();
      const page2 = await ctx2.newPage();
      const reqs2 = [];
      await page2.route('https://shared-origin.example/site-a/**', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fixtureSiteA }));
      await page2.route('https://shared-origin.example/site-b/**', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fixtureSiteB }));
      await page2.route(TRACKER_RE, (r) => { reqs2.push(r.request().url()); return r.fulfill({ status: 200, body: '' }); });
      await page2.goto('https://shared-origin.example/site-a/', { waitUntil: 'domcontentloaded' });
      await page2.locator('[data-wp-consent-act="accept"]').click();
      await page2.waitForTimeout(300);
      assert.ok(reqs2.length > 0, 'M8c site-a accept must load trackers');
      reqs2.length = 0;
      await page2.goto('https://shared-origin.example/site-b/', { waitUntil: 'domcontentloaded' });
      await page2.waitForTimeout(300);
      assert.equal(reqs2.length, 0, 'M8c site-b MUST NOT load trackers after site-a accept');
      assert.equal(await page2.locator('#wp-consent-banner').isVisible(), true, 'M8c site-b banner MUST stay visible');
      await ctx2.close();

      // 8d: Hostname-Guard on vorschau.fastsite.ch with allow_on_preview: false
      const ctx3 = await browser.newContext();
      const page3 = await ctx3.newPage();
      const reqs3 = [];
      await page3.route('https://vorschau.fastsite.ch/her11/**', (r) => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fixtureNoFooter }));
      await page3.route(TRACKER_RE, (r) => { reqs3.push(r.request().url()); return r.fulfill({ status: 200, body: '' }); });
      await page3.goto('https://vorschau.fastsite.ch/her11/', { waitUntil: 'domcontentloaded' });
      await page3.evaluate(() => localStorage.setItem('wp_consent_v1::vorschau.fastsite.ch::preview-her11', 'accepted'));
      await page3.reload({ waitUntil: 'domcontentloaded' });
      await page3.waitForTimeout(300);
      assert.equal(reqs3.length, 0, 'M8d preview host with allow_on_preview=false MUST have 0 tracker requests');
      await ctx3.close();
      console.log('M8_PASS');
    }

    console.log('ALL_M6_M8_PASS');
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((err) => {
  console.error('TEST_FAIL:', err);
  process.exit(1);
});
