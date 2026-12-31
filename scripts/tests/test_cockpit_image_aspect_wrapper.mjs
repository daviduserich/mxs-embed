import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/node_modules/playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const CHROME = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';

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
      if (p === '/') p = '/preview-her11/index.html';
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

async function waitLoaded(iframe, selector) {
  await iframe.locator(selector).first().evaluate(async (img) => {
    if (!img.complete || img.naturalWidth === 0) {
      await new Promise((res) => { img.addEventListener('load', res, { once: true }); setTimeout(res, 2000); });
    }
  });
}

async function clickImageToOpenToolbar(page, iframe, selector) {
  const el = iframe.locator(selector);
  await el.scrollIntoViewIfNeeded();
  await page.waitForTimeout(80);
  await el.click({ force: true });
  await page.waitForTimeout(160);
  await iframe.locator('#acp-active-image-toolbar').waitFor({ state: 'visible', timeout: 3000 });
}

async function main() {
  const { srv, port } = await startServer();
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const errors = [];

  try {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => { if (!e.message.includes('Transition was aborted')) errors.push('PAGEERROR: ' + e.message); });

    await page.route('**/api/auth/**', (route) => {
      const url = route.request().url();
      if (url.includes('/api/auth/me')) {
        return route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            authenticated: true,
            email: 'david.huegli@magnet-xs.com',
            role: 'platform_owner',
            aal: 'aal2',
            sites: ['preview-her11'],
          }),
        });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    });

    await page.goto(`http://127.0.0.1:${port}/preview-her11/cockpit.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#acp-widget-viewport', { timeout: 15000 });
    await page.waitForTimeout(1200);

    // Inject clean test matrix section into editor iframe & activate inline edit mode
    await page.evaluate(() => {
      window.acpIsLightMode = () => false;
      window.acpInlineEditActive = true;
      const iframe = document.getElementById('acp-widget-viewport');
      const doc = iframe.contentDocument;

      const style = doc.createElement('style');
      style.textContent = `
        .ratio-4-3 { width: 320px; aspect-ratio: 4 / 3; overflow: hidden; display: block; }
        .hero-media { width: 360px; height: 240px; overflow: hidden; display: block; }
      `;
      doc.head.appendChild(style);

      const sec = doc.createElement('section');
      sec.id = 'aspect-wrapper-matrix';
      sec.setAttribute('data-section', 'aspect-wrapper-matrix');
      sec.style.padding = '40px';
      sec.style.background = '#fff';
      sec.innerHTML = `
        <div id="m1a-wrap" style="width: 320px; position: relative; aspect-ratio: 4 / 5; overflow: hidden; border-radius: 4px; margin-bottom: 40px;">
          <img id="m1a-img" src="images/portrait-her11-jenny-ettle.png" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        <div id="m1b-wrap" style="width: 320px; position: relative; aspect-ratio: 4 / 5; overflow: hidden; border-radius: 4px; margin-bottom: 40px;">
          <img id="m1b-img" src="images/portrait-her11-melanie-lioi.png" style="width: 100%; height: auto; object-fit: cover; display: block;" />
        </div>
        <div id="m2-wrap" style="width: 360px; aspect-ratio: 16 / 9; display: flex; align-items: center; justify-content: center; padding: 0; margin-bottom: 40px;">
          <img id="m2-img" src="images/portrait-her11-jenny-ettle.png" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        <figure id="m3-wrap" class="ratio-4-3" style="margin: 0 0 40px 0;">
          <img id="m3-img" src="images/portrait-her11-jenny-ettle.png" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </figure>
        <div id="m3b-no-wrap" style="margin-bottom: 40px;">
          <img id="m3b-img" src="images/portrait-her11-melanie-lioi.png" style="width: 260px; height: auto; display: block;" />
        </div>
        <div id="m4m-wrap" class="hero-media" style="aspect-ratio: 16 / 9; margin-bottom: 40px;">
          <img id="m4m-img" src="images/portrait-her11-jenny-ettle.png" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        <div id="m4a-wrap" style="width: 360px; aspect-ratio: 16 / 9; overflow: hidden; margin-bottom: 40px;">
          <img id="m4a-img" src="images/portrait-her11-melanie-lioi.png" style="width: 100%; height: 100%; object-fit: cover; display: block;" />
        </div>
        <article id="m5-card" style="width: 320px; border: 1px solid #ddd; padding: 12px; margin-bottom: 40px;">
          <img id="m5-img" src="images/portrait-her11-jenny-ettle.png" style="width: 100%; height: auto; display: block;" />
          <h3>Card Title</h3>
          <p>Card Body</p>
        </article>
        <div id="m5b-two" style="width: 320px; aspect-ratio: 4 / 5; overflow: hidden; margin-bottom: 40px;">
          <img id="m5b-img" src="images/portrait-her11-melanie-lioi.png" style="width: 100%; height: auto; display: block;" />
          <span class="badge">Label</span>
        </div>
      `;
      doc.body.prepend(sec);
      window.acpApplyInlineEditToIframe(doc);
    });

    const iframe = page.frameLocator('#acp-widget-viewport');
    for (const id of ['#m1a-img', '#m1b-img', '#m2-img', '#m3-img', '#m3b-img', '#m4m-img', '#m4a-img', '#m5-img', '#m5b-img']) {
      await waitLoaded(iframe, id);
    }

    // --- M1: Inline 4/5 Wrapper (height:100% AND height:auto) ---
    for (const pair of [['#m1a-img', '#m1a-wrap'], ['#m1b-img', '#m1b-wrap']]) {
      const [imgSel, wrapSel] = pair;
      await clickImageToOpenToolbar(page, iframe, imgSel);
      for (const ratio of ['1/1', '16/9', 'orig', '3/4']) {
        await iframe.locator(`#acp-active-image-toolbar button[data-action="ratio"][data-val="${ratio}"]`).click();
        await page.waitForTimeout(90);
        const m = await iframe.locator(wrapSel).evaluate((w, sel) => {
          const i = w.querySelector('img');
          const wr = w.getBoundingClientRect();
          const ir = i.getBoundingClientRect();
          return {
            wH: wr.height, iH: ir.height, diff: Math.abs(wr.height - ir.height),
            wRatio: w.style.aspectRatio, iRatio: i.style.aspectRatio, wMaxH: w.style.maxHeight,
            natRatio: i.naturalWidth + ' / ' + i.naturalHeight,
          };
        }, imgSel);
        assert.ok(m.diff <= 2.5, `M1 (${imgSel} -> ${ratio}): diff=${m.diff.toFixed(1)}px (wH=${m.wH.toFixed(1)}, iH=${m.iH.toFixed(1)})`);
        assert.equal(m.wMaxH, '', `M1 (${imgSel} -> ${ratio}): expected no hardcoded maxHeight override on aspect wrapper, got ${m.wMaxH}`);
        if (ratio === 'orig') assert.equal(m.wRatio, m.natRatio, `M1 orig mismatch`);
        else assert.equal(m.wRatio, ratio.replace('/', ' / '), `M1 ratio mismatch for ${ratio}`);
      }
    }
    console.log('PASS M1: inline 4/5 wrapper (height:100% & height:auto) synced across 1/1, 16/9, orig, 3/4 with no hardcoded maxHeight');

    // --- M2: Replaced 16/9 placeholder flex wrapper ---
    await clickImageToOpenToolbar(page, iframe, '#m2-img');
    await iframe.locator('#acp-active-image-toolbar button[data-action="ratio"][data-val="1/1"]').click();
    await page.waitForTimeout(90);
    const m2 = await iframe.locator('#m2-wrap').evaluate((w) => {
      const wr = w.getBoundingClientRect();
      const ir = w.querySelector('img').getBoundingClientRect();
      return { wW: wr.width, wH: wr.height, iH: ir.height, ratio: w.style.aspectRatio };
    });
    assert.ok(Math.abs(m2.wW - m2.wH) <= 2.5 && Math.abs(m2.wH - m2.iH) <= 2.5, `M2 not square: ${JSON.stringify(m2)}`);
    assert.equal(m2.ratio, '1 / 1');
    console.log('PASS M2: replaced 16/9 placeholder flex wrapper synced to 1/1');

    // --- M3: CSS-class wrapper + img-reset + null-guard on no-wrapper image ---
    await clickImageToOpenToolbar(page, iframe, '#m3-img');
    await iframe.locator('#acp-active-image-toolbar button[data-action="ratio"][data-val="1/1"]').click();
    await page.waitForTimeout(90);
    const m3Mid = await iframe.locator('#m3-wrap').evaluate((w) => ({ inline: w.style.aspectRatio, comp: getComputedStyle(w).aspectRatio }));
    assert.equal(m3Mid.inline, '1 / 1');
    await iframe.locator('#acp-active-image-toolbar button[data-action="img-reset"]').click();
    await page.waitForTimeout(90);
    const m3End = await iframe.locator('#m3-wrap').evaluate((w) => ({ inline: w.style.aspectRatio, comp: getComputedStyle(w).aspectRatio }));
    assert.equal(m3End.inline, '', 'M3 inline ratio should be cleared after reset');
    assert.equal(m3End.comp, '4 / 3', `M3 computed ratio should return to 4 / 3, got ${m3End.comp}`);

    // Null-guard reset on image with NO wrapper
    await clickImageToOpenToolbar(page, iframe, '#m3b-img');
    await iframe.locator('#acp-active-image-toolbar button[data-action="ratio"][data-val="16/9"]').click();
    await page.waitForTimeout(80);
    await iframe.locator('#acp-active-image-toolbar button[data-action="img-reset"]').click();
    await page.waitForTimeout(80);
    const m3bEnd = await iframe.locator('#m3b-img').evaluate((i) => ({ ratio: i.style.aspectRatio, parentRatio: i.parentElement.style.aspectRatio }));
    assert.equal(m3bEnd.ratio, '');
    assert.equal(m3bEnd.parentRatio, '');
    console.log('PASS M3: CSS-class wrapper reset restores computed 4 / 3 + no-wrapper null-guard safe');

    // --- M4: Height, Width, REAL rightHandle drag & REAL cornerHandle drag on BOTH aspect & managed wrappers ---
    for (const [imgSel, wrapSel, kindLabel] of [['#m4a-img', '#m4a-wrap', 'aspect'], ['#m4m-img', '#m4m-wrap', 'managed']]) {
      await clickImageToOpenToolbar(page, iframe, imgSel);

      // Height input -> 280px
      const hIn = iframe.locator('#acp-active-image-toolbar .acp-tb-height-input');
      await hIn.fill('280');
      await hIn.press('Enter');
      await page.waitForTimeout(90);
      const m4h = await iframe.locator(wrapSel).evaluate((w) => ({
        wRatio: w.style.aspectRatio, wH: w.style.height, diff: Math.abs(w.getBoundingClientRect().height - w.querySelector('img').getBoundingClientRect().height)
      }));
      assert.equal(m4h.wRatio, '', `M4 height (${kindLabel}): parent ratio should clear`);
      assert.equal(m4h.wH, '280px', `M4 height (${kindLabel}): parent height should be 280px`);
      assert.ok(m4h.diff <= 2.5, `M4 height (${kindLabel}): diff=${m4h.diff}`);

      // Width input -> 240px (after explicit px height -> should keep height synced to curH)
      const wIn = iframe.locator('#acp-active-image-toolbar .acp-tb-width-input');
      await wIn.fill('240');
      await wIn.press('Enter');
      await page.waitForTimeout(90);
      const m4w = await iframe.locator(wrapSel).evaluate((w) => ({
        wRatio: w.style.aspectRatio, wH: w.style.height, iH: w.querySelector('img').style.height, iW: w.querySelector('img').style.width
      }));
      assert.equal(m4w.wRatio, '', `M4 width (${kindLabel}): parent ratio cleared`);
      assert.equal(m4w.wH, m4w.iH, `M4 width (${kindLabel}): parent height synced with img height (${m4w.wH} vs ${m4w.iH})`);
      assert.equal(m4w.iW, '240px');

      // REAL rightHandle drag (onRMove)
      const rhBox = await iframe.locator('#acp-active-image-handle-right').boundingBox();
      assert.ok(rhBox, `M4 rightHandle missing for ${kindLabel}`);
      await page.mouse.move(rhBox.x + rhBox.width / 2, rhBox.y + rhBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(rhBox.x + rhBox.width / 2 + 40, rhBox.y + rhBox.height / 2, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(90);
      const m4r = await iframe.locator(wrapSel).evaluate((w) => ({
        wRatio: w.style.aspectRatio, diff: Math.abs(w.getBoundingClientRect().height - w.querySelector('img').getBoundingClientRect().height),
        iW: Math.round(w.querySelector('img').getBoundingClientRect().width)
      }));
      assert.equal(m4r.wRatio, '', `M4 rightHandle (${kindLabel}): parent ratio cleared`);
      assert.ok(m4r.diff <= 2.5, `M4 rightHandle (${kindLabel}): height diff=${m4r.diff}`);
      assert.ok(m4r.iW >= 260, `M4 rightHandle (${kindLabel}): expected width increase, got ${m4r.iW}`);

      // REAL cornerHandle drag (onCMove)
      const chBox = await iframe.locator('#acp-active-image-handle-corner').boundingBox();
      assert.ok(chBox, `M4 cornerHandle missing for ${kindLabel}`);
      await page.mouse.move(chBox.x + chBox.width / 2, chBox.y + chBox.height / 2);
      await page.mouse.down();
      await page.mouse.move(chBox.x + chBox.width / 2 - 40, chBox.y + chBox.height / 2 - 30, { steps: 4 });
      await page.mouse.up();
      await page.waitForTimeout(90);
      const m4c = await iframe.locator(wrapSel).evaluate((w) => ({
        wRatio: w.style.aspectRatio, diff: Math.abs(w.getBoundingClientRect().height - w.querySelector('img').getBoundingClientRect().height)
      }));
      assert.equal(m4c.wRatio, '', `M4 cornerHandle (${kindLabel}): parent ratio cleared`);
      assert.ok(m4c.diff <= 2.5, `M4 cornerHandle (${kindLabel}): height diff=${m4c.diff}`);
    }
    console.log('PASS M4: applyHeightPx, applyWidthPx, rightHandle drag & cornerHandle drag synced for BOTH aspect and managed wrappers');

    // --- M5: Guard negative tests (article card & 2-child wrapper MUST stay untouched) ---
    await clickImageToOpenToolbar(page, iframe, '#m5-img');
    await iframe.locator('#acp-active-image-toolbar button[data-action="ratio"][data-val="1/1"]').click();
    await page.waitForTimeout(80);
    const m5a = await iframe.locator('#m5-card').evaluate((c) => ({ r: c.style.aspectRatio, h: c.style.height }));
    assert.equal(m5a.r, '');
    assert.equal(m5a.h, '');

    await clickImageToOpenToolbar(page, iframe, '#m5b-img');
    await iframe.locator('#acp-active-image-toolbar button[data-action="ratio"][data-val="1/1"]').click();
    await page.waitForTimeout(80);
    const m5b = await iframe.locator('#m5b-two').evaluate((c) => ({ r: c.style.aspectRatio, h: c.style.height }));
    assert.equal(m5b.r, '4 / 5', 'M5b 2-child wrapper MUST NOT be touched');
    assert.equal(m5b.h, '');
    console.log('PASS M5: multi-child card & image+text wrapper untouched by guard');

    // Capture screenshot of M1a + toolbar for #UI-22 visual inspection
    await clickImageToOpenToolbar(page, iframe, '#m1a-img');
    await iframe.locator('#acp-active-image-toolbar button[data-action="ratio"][data-val="1/1"]').click();
    await page.waitForTimeout(150);
    await page.screenshot({ path: '/tmp/v452_cockpit_wrapper_m1.png' });

    assert.equal(errors.length, 0, 'Unexpected pageerrors: ' + errors.join('; '));
    console.log('ALL_M1_M5_PASS');
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((err) => {
  console.error('TEST_FAIL:', err);
  process.exit(1);
});
