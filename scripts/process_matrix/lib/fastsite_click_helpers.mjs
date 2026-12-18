import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ACP_APP_PKG = '/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json';
const require = createRequire(ACP_APP_PKG);
export const { chromium } = require('playwright-core');

export function findChromiumExecutable() {
  const candidates = [];
  const pwCache = '/home/brainuser/.cache/ms-playwright';
  if (fs.existsSync(pwCache)) {
    const dirs = fs.readdirSync(pwCache).sort().reverse();
    for (const d of dirs) {
      candidates.push(path.join(pwCache, d, 'chrome-linux64/chrome'));
      candidates.push(path.join(pwCache, d, 'chrome-linux/chrome'));
      candidates.push(path.join(pwCache, d, 'chrome-headless-shell-linux64/chrome-headless-shell'));
    }
  }
  candidates.push('/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome');
  return candidates.find((p) => fs.existsSync(p)) || null;
}

export function readMintedSessions(sessionsFile) {
  const raw = fs.readFileSync(sessionsFile, 'utf8');
  return JSON.parse(raw);
}

export async function createCagedSession(browser, { baseUrl, cookieName, cookieValue, viewport = { width: 1440, height: 900 } }) {
  const baseOrigin = new URL(baseUrl).origin;
  const context = await browser.newContext({ viewport });

  if (cookieName && cookieValue) {
    await context.addCookies([{
      name: cookieName,
      value: cookieValue,
      url: baseUrl,
      httpOnly: true,
      sameSite: 'Lax',
    }]);
  }

  const telemetry = {
    consoleErrors: [],
    pageErrors: [],
    unexpectedHttpErrors: [],
    networkViolations: [],
    expectedStatuses: new Set(),
  };

  await context.route('**/*', async (route) => {
    const reqUrlStr = route.request().url();
    if (reqUrlStr.startsWith('data:') || reqUrlStr.startsWith('blob:') || reqUrlStr.startsWith('about:')) {
      await route.continue();
      return;
    }
    let parsed;
    try {
      parsed = new URL(reqUrlStr);
    } catch {
      telemetry.networkViolations.push(`INVALID_URL: ${reqUrlStr}`);
      await route.abort('blockedbyclient');
      return;
    }
    if (parsed.origin !== baseOrigin) {
      // Static font CDN links in cockpit-app.html shell are fulfilled offline with empty local stub
      if (parsed.hostname === 'fonts.googleapis.com') {
        await route.fulfill({ status: 200, contentType: 'text/css; charset=utf-8', body: '/* offline qa stub */' });
        return;
      }
      if (parsed.hostname === 'fonts.gstatic.com') {
        await route.fulfill({ status: 200, contentType: 'font/woff2', body: '' });
        return;
      }
      telemetry.networkViolations.push(`EXTERNAL_ORIGIN_BLOCKED: ${reqUrlStr}`);
      await route.abort('blockedbyclient');
      return;
    }
    await route.continue();
  });

  const page = await context.newPage();

  page.on('pageerror', (err) => {
    telemetry.pageErrors.push(String(err && err.stack ? err.stack : err));
  });

  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    const txt = msg.text() || '';
    if (telemetry.expectedStatuses.size > 0) {
      for (const st of telemetry.expectedStatuses) {
        if (txt.includes(`status of ${st}`)) {
          return;
        }
      }
    }
    telemetry.consoleErrors.push(txt);
  });

  page.on('response', (res) => {
    const st = res.status();
    if (st >= 400) {
      if (telemetry.expectedStatuses.has(st)) {
        return;
      }
      telemetry.unexpectedHttpErrors.push({ status: st, url: res.url() });
    }
  });

  return { context, page, telemetry };
}

export async function withExpectedHttpStatus(telemetry, statuses, fn) {
  const prev = new Set(telemetry.expectedStatuses);
  for (const s of statuses) telemetry.expectedStatuses.add(s);
  try {
    return await fn();
  } finally {
    telemetry.expectedStatuses = prev;
  }
}

export function assertCleanTelemetry(telemetry, label) {
  assert.equal(
    telemetry.networkViolations.length,
    0,
    `${label}: network violations detected: ${JSON.stringify(telemetry.networkViolations)}`
  );
  assert.equal(
    telemetry.pageErrors.length,
    0,
    `${label}: uncaught pageErrors detected: ${JSON.stringify(telemetry.pageErrors)}`
  );
  assert.equal(
    telemetry.unexpectedHttpErrors.length,
    0,
    `${label}: unexpected HTTP >=400 responses: ${JSON.stringify(telemetry.unexpectedHttpErrors)}`
  );
  assert.equal(
    telemetry.consoleErrors.length,
    0,
    `${label}: console.error detected: ${JSON.stringify(telemetry.consoleErrors)}`
  );
}

export async function getViewportFrame(page, timeoutMs = 20000) {
  const iframeEl = await page.waitForSelector('#acp-widget-viewport', { state: 'attached', timeout: timeoutMs });
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const frame = await iframeEl.contentFrame();
    if (frame) {
      try {
        const ready = await frame.evaluate(() => {
          return Boolean(
            document &&
            document.readyState === 'complete' &&
            document.body &&
            document.querySelectorAll('header, section, footer').length >= 2
          );
        });
        if (ready) return frame;
      } catch {
        // Frame navigating
      }
    }
    await page.waitForTimeout(100);
  }
  throw new Error('Viewport iframe #acp-widget-viewport did not become ready within timeout');
}

export async function waitForCockpitReady(page, { expectLight = false, expectAuthError = false, timeoutMs = 25000 } = {}) {
  if (expectAuthError) {
    await page.waitForFunction(() => window.WP_AUTH_STATE === 'error', null, { timeout: timeoutMs });
    const me = await page.evaluate(() => window.WP_AUTH_ME || null);
    assert.equal(me, null, 'Unauthenticated browser must keep WP_AUTH_ME unset/null');
    return null;
  }

  await page.waitForFunction(() => window.WP_AUTH_STATE === 'ok', null, { timeout: timeoutMs });
  const frame = await getViewportFrame(page, timeoutMs);

  const authCheck = await page.evaluate(() => ({
    authState: window.WP_AUTH_STATE,
    enforcedMode: window.WP_SERVER_ENFORCED_MODE || null,
    isLight: typeof window.acpIsLightMode === 'function' ? window.acpIsLightMode() : null,
  }));
  assert.equal(authCheck.authState, 'ok', 'WP_AUTH_STATE must be ok');
  if (expectLight) {
    assert.equal(authCheck.enforcedMode, 'light', 'Light user must have WP_SERVER_ENFORCED_MODE === light');
    assert.equal(authCheck.isLight, true, 'Light user must have acpIsLightMode() === true');
  } else {
    assert.equal(authCheck.isLight, false, 'Full user must have acpIsLightMode() === false');
  }
  return frame;
}

export async function assertZeroOverflow(page, label, { checkIframe = true } = {}) {
  const outer = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    innerWidth: window.innerWidth,
  }));
  assert.ok(
    outer.scrollWidth <= outer.clientWidth + 1,
    `${label} (outer ${outer.innerWidth}px): horizontal overflow scrollWidth=${outer.scrollWidth} > clientWidth=${outer.clientWidth}`
  );

  if (checkIframe) {
    const frame = await getViewportFrame(page);
    const inner = await frame.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      innerWidth: window.innerWidth,
    }));
    assert.ok(
      inner.scrollWidth <= inner.clientWidth + 1,
      `${label} (iframe ${inner.innerWidth}px): horizontal overflow scrollWidth=${inner.scrollWidth} > clientWidth=${inner.clientWidth}`
    );
  }
}

export function assertSwissGermanAndCleanDiskHtml(filePath, { requireNoEditorArtifacts = true } = {}) {
  const html = fs.readFileSync(filePath, 'utf8');
  assert.equal(html.includes('\u00df'), false, `${path.basename(filePath)}: Eszett verboten`);
  assert.equal(html.includes('\u2014'), false, `${path.basename(filePath)}: Em-Dash verboten`);
  if (requireNoEditorArtifacts) {
    const forbidden = [
      'acp-inline-dirty-section',
      'acp-unit-selected',
      'acp-active-unit-toolbar',
      'data-acp-unit-item=',
      'contenteditable="true"',
      'contenteditable=\'true\'',
    ];
    for (const marker of forbidden) {
      assert.equal(html.includes(marker), false, `${path.basename(filePath)}: leaked editor artifact ${marker}`);
    }
  }
  return html;
}

export async function saveScreenshot(page, artifactsDir, filename) {
  fs.mkdirSync(artifactsDir, { recursive: true });
  const outPath = path.join(artifactsDir, filename);
  await page.screenshot({ path: outPath, fullPage: false });
  return outPath;
}

export async function apiFetchFromBrowser(page, urlPath, { method = 'GET', body = undefined } = {}) {
  return page.evaluate(async ({ u, m, b }) => {
    const opts = { method: m, credentials: 'same-origin', headers: {} };
    if (b !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = typeof b === 'string' ? b : JSON.stringify(b);
    }
    const resp = await fetch(u, opts);
    const text = await resp.text();
    let json = null;
    try { json = JSON.parse(text); } catch {}
    return { status: resp.status, ok: resp.ok, json, text };
  }, { u: urlPath, m: method, b: body });
}
