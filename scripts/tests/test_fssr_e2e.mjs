#!/usr/bin/env node
/**
 * FSSR V1 – Playwright E2E Verification across all 5 non-linear lifecycle paths (#SYS-01)
 * Desktop (1440x900) & Mobile (375x667) against https://vorschau.fastsite.ch/fssr/fssr-demo
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/node_modules/playwright-core');

const TARGET_URL = process.env.FSSR_E2E_URL || 'https://vorschau.fastsite.ch/fssr/fssr-demo';
const SHOT_DIR = process.env.FSSR_SHOT_DIR || '/tmp/fssr_e2e_shots';
const CHROME_BIN = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';

fs.mkdirSync(SHOT_DIR, { recursive: true });

function assert(cond, msg) {
  if (!cond) throw new Error(`ASSERT_FAIL: ${msg}`);
}

const ALLOWED_HOSTS = new Set([
  'vorschau.fastsite.ch',
  'api3.geo.admin.ch',
  'wmts.geo.admin.ch',
  'wmts0.geo.admin.ch',
  'wmts1.geo.admin.ch',
  'wmts2.geo.admin.ch',
  'wmts3.geo.admin.ch',
  'wmts4.geo.admin.ch'
]);

async function runViewport(browser, name, viewport) {
  const context = await browser.newContext({ viewport, locale: 'de-CH' });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const forbiddenHosts = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error' && !msg.text().includes('status of 502')) consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(String(err));
  });
  page.on('request', (req) => {
    try {
      const u = new URL(req.url());
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        if (!ALLOWED_HOSTS.has(u.hostname)) {
          forbiddenHosts.push(`${u.hostname}${u.pathname}`);
        }
      }
    } catch {}
  });

  // Intercept /api/lead-submit to verify Path 4 & 5 deterministically without spamming mail
  const leadCalls = [];
  await page.route('**/api/lead-submit', async (route) => {
    const postData = JSON.parse(route.request().postData() || '{}');
    leadCalls.push(postData);
    if (leadCalls.length === 1) {
      await route.fulfill({
        status: 502,
        contentType: 'application/json',
        body: JSON.stringify({ ok: false, error: 'Temporärer Versandfehler (E2E-Test).' })
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          lead_id: 'fssr_e2e_001',
          ref_code: '#FSSR-2026-E2E1',
          pdf_url: null,
          preview_safe_mode: true,
          visitor_pdf_sent: true,
          fssr_calc: { netto_spanne: "CHF 25'000 – 30'500" }
        })
      });
    }
  });

  await page.goto(TARGET_URL, { waitUntil: 'networkidle', timeout: 30000 });
  await page.waitForSelector('#fastsite-solarrechner[data-fssr-ready="1"]', { timeout: 15000 });

  // Overflow check initial
  const initOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(initOverflow <= 0, `[${name}] Initial horizontal overflow: ${initOverflow}px`);

  // PATH 1 & 3: Rapid typing (AbortController) -> Select Address A (Aarau)
  const addrInput = page.locator('#fssr-addr-input');
  await addrInput.fill('Zürich Bahnhof');
  await page.waitForTimeout(80);
  await addrInput.fill('Bahnhofstrasse 10, 5000 Aarau');
  await page.waitForSelector('#fssr-suggestions .fssr-suggestion-btn', { timeout: 12000 });
  await page.locator('#fssr-suggestions .fssr-suggestion-btn').first().click();

  await page.waitForSelector('#fssr-map-panel:not([hidden])', { timeout: 15000 });
  await page.waitForFunction(
    () => {
      const root = document.getElementById('fastsite-solarrechner');
      const sel = Number(root?.getAttribute('data-fssr-selected-facets') || '0');
      const badge = document.getElementById('fssr-tarif-badge')?.textContent || '';
      return sel > 0 && badge.includes('Rp./kWh');
    },
    { timeout: 15000 }
  );
  // Let Swissimage tiles settle for crisp #UI-22 screenshot
  await page.waitForTimeout(1500);

  // Screenshot with loaded roof map + ElCom badge
  await page.screenshot({
    path: path.join(SHOT_DIR, `fssr_${name}_map.png`),
    fullPage: true
  });

  // PARETO HEBEL 1–4 VERIFICATION (SVG Charts, Szenario-Pills, Kluge Folgefragen, Share-Link ohne PII)
  const curveSvgCount = await page.locator('#fssr-curve-svg-wrap svg polyline').count();
  const monthBarsCount = await page.locator('#fssr-month-svg-wrap svg rect').count();
  assert(curveSvgCount === 1, `[${name}] Expected 20y curve SVG polyline`);
  assert(monthBarsCount >= 12, `[${name}] Expected >= 12 monthly SVG bars, got ${monthBarsCount}`);

  // Scenario pill switch (+4 %/J.) updates 20y advantage live
  const advBefore = await page.locator('#fssr-kpi-vorteil').textContent();
  await page.locator('[data-fssr-scenario="0.04"]').click();
  const advAfter = await page.locator('#fssr-kpi-vorteil').textContent();
  assert(advBefore !== advAfter, `[${name}] Scenario switch did not update 20y advantage`);
  await page.locator('[data-fssr-scenario="0.02"]').click();

  // Open smart follow-up chip #1 (Speicher) & verify live values
  const faqFirst = page.locator('#fssr-faq-list details[data-faq-id="speicher"]');
  await faqFirst.locator('summary').click();
  const faqAnswer = await faqFirst.locator('.fssr-faq-answer').textContent();
  assert(faqAnswer && faqAnswer.includes('CHF') && faqAnswer.includes('%'), `[${name}] Smart FAQ missing live CHF/%`);

  // Share button generates non-PII URL & shows Link kopiert
  await page.locator('#fssr-share-btn').click();
  const shareUrl = await page.locator('#fssr-share-btn').getAttribute('data-fssr-last-share-url');
  assert(shareUrl && shareUrl.includes('s_kwp=') && shareUrl.includes('s_sz='), `[${name}] Share URL missing config params`);
  assert(!shareUrl.includes('beatrice') && !shareUrl.includes('email'), `[${name}] Share URL leaked PII`);

  // Toggle Stromspeicher + Wallbox ON
  await page.locator('#fssr-comp-opts .fssr-opt').nth(0).click();
  await page.locator('#fssr-comp-opts .fssr-opt').nth(1).click();
  const comp0ActiveBefore = await page.locator('#fssr-comp-opts .fssr-opt').nth(0).getAttribute('aria-pressed');
  assert(comp0ActiveBefore === 'true', `[${name}] Storage toggle should be active`);

  // Switch to Address B (Bern) -> verify components preserved, no stale state
  await addrInput.fill('Marktgasse 10, 3011 Bern');
  await page.waitForSelector('#fssr-suggestions .fssr-suggestion-btn', { timeout: 12000 });
  await page.locator('#fssr-suggestions .fssr-suggestion-btn').first().click();
  await page.waitForFunction(
    () => (document.getElementById('fssr-map-addr')?.textContent || '').includes('Bern'),
    { timeout: 15000 }
  );
  await page.waitForTimeout(600);
  const comp0ActiveAfter = await page.locator('#fssr-comp-opts .fssr-opt').nth(0).getAttribute('aria-pressed');
  assert(comp0ActiveAfter === 'true', `[${name}] Storage toggle lost after switching address`);

  // PATH 2: Partial & Complete Deletion (N -> 0) -> no NaN/undefined
  await page.locator('#fssr-clear-facets').click();
  const selZero = await page.locator('#fastsite-solarrechner').getAttribute('data-fssr-selected-facets');
  assert(selZero === '0', `[${name}] Expected 0 selected facets after clear, got ${selZero}`);
  const bodyText = await page.evaluate(() => document.body.innerText);
  assert(!/\bNaN\b|\bundefined\b/.test(bodyText), `[${name}] Found NaN or undefined in UI text`);
  assert(!bodyText.includes('\u00df'), `[${name}] Found Eszett in UI text`);
  assert(!bodyText.includes('\u2014'), `[${name}] Found Em-Dash in UI text`);

  // Restore facets
  await page.locator('#fssr-select-good').click();
  const selRestored = Number(await page.locator('#fastsite-solarrechner').getAttribute('data-fssr-selected-facets'));
  assert(selRestored > 0, `[${name}] Facets not restored`);

  // PATH 4 & 5: Submit fails (502) -> button unlocks without F5 -> retry keeps SAME idempotency_key -> succeeds (200)
  await page.locator('#fssr-f-name').fill('Beatrice Muster');
  await page.locator('#fssr-f-email').fill('beatrice@example.ch');
  await page.locator('#fssr-f-phone').fill('079 123 45 67');
  await page.locator('#fssr-f-message').fill('Bitte Richtofferte mit Speicher.');

  const keyBeforeFirst = await page.locator('#fastsite-solarrechner').getAttribute('data-fssr-idempotency-key');
  await page.locator('#fssr-submit-btn').click();
  await page.waitForSelector('#fssr-submit-error', { timeout: 8000 });
  const btnDisabledAfterErr = await page.locator('#fssr-submit-btn').isDisabled();
  assert(!btnDisabledAfterErr, `[${name}] Submit button stayed locked after 502 error`);

  // Retry without changing inputs -> MUST reuse exact same idempotency_key
  const keyBeforeRetry = await page.locator('#fastsite-solarrechner').getAttribute('data-fssr-idempotency-key');
  assert(keyBeforeFirst === keyBeforeRetry, `[${name}] Idempotency key rotated on error/retry!`);
  await page.locator('#fssr-submit-btn').click();
  await page.waitForSelector('#fssr-submit-success', { timeout: 8000 });
  assert(leadCalls.length === 2, `[${name}] Expected 2 lead calls, got ${leadCalls.length}`);
  assert(
    leadCalls[0].idempotency_key === leadCalls[1].idempotency_key,
    `[${name}] Retry payload used different idempotency_key`
  );
  assert(leadCalls[1].category_key === 'fssr_solarrechner', `[${name}] Wrong category_key`);
  assert(Boolean(leadCalls[1].form_token), `[${name}] Missing form_token in payload`);

  // Path 5b: Start new request & edit field -> idempotency_key MUST rotate
  await page.locator('#fssr-lead-body button').click();
  await page.locator('#fssr-f-message').fill('Geänderte Anfrage mit Wallbox.');
  const keyAfterEdit = await page.locator('#fastsite-solarrechner').getAttribute('data-fssr-idempotency-key');
  assert(keyAfterEdit !== keyBeforeRetry, `[${name}] Idempotency key did not rotate on factual edit`);

  // Final overflow check
  const finalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(finalOverflow <= 0, `[${name}] Final horizontal overflow: ${finalOverflow}px`);
  assert(consoleErrors.length === 0, `[${name}] Console errors: ${consoleErrors.join(' | ')}`);
  assert(pageErrors.length === 0, `[${name}] Page errors: ${pageErrors.join(' | ')}`);
  assert(forbiddenHosts.length === 0, `[${name}] Forbidden 3rd-party requests: ${forbiddenHosts.join(', ')}`);

  await context.close();
  console.log(`PASS [${name}] (${viewport.width}x${viewport.height}) overflow=0px consoleErr=0 pageErr=0 thirdParty=0`);
}

async function main() {
  const browser = await chromium.launch({ executablePath: CHROME_BIN, headless: true });
  try {
    await runViewport(browser, 'desktop', { width: 1440, height: 900 });
    await runViewport(browser, 'mobile', { width: 375, height: 667 });
    console.log('FSSR_E2E_ALL_5_PATHS_PASS');
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
