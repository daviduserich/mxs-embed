import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json');
const { chromium } = require('playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const SHOT_DIR = '/tmp/fastsite_step3_shots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

const templateJs = fs.readFileSync(path.join(ROOT, 'templates/cockpit-script-template.js'), 'utf8');
const templateHtml = fs.readFileSync(path.join(ROOT, 'templates/cockpit-app.html'), 'utf8');

// Static checks
assert.equal(templateJs.includes('(?<='), false, 'Safari lookbehind (?<=) verboten');
assert.equal(templateJs.includes('(?<!'), false, 'Safari lookbehind (?<!) verboten');
assert.equal(templateJs.includes('\u00df'), false, 'Eszett in JS verboten');
assert.equal(templateJs.includes('\u2014'), false, 'Em-Dash in JS verboten');
assert.equal(templateHtml.includes('\u00df'), false, 'Eszett in HTML verboten');
assert.equal(templateHtml.includes('\u2014'), false, 'Em-Dash in HTML verboten');

const capturedPayloads = [];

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
      '.woff2': 'font/woff2',
    };
    const srv = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      if (cleanUrl === '/api/publish-career/create-page' && req.method === 'POST') {
        let body = '';
        req.on('data', (ch) => { body += ch; });
        req.on('end', () => {
          const parsed = JSON.parse(body || '{}');
          capturedPayloads.push(parsed);
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            ok: true,
            page_template: parsed.page_template || 'ai',
            file: (parsed.slug || 'blog') + '.html',
            slug: parsed.slug || 'blog',
            page: {
              id: parsed.slug || 'blog',
              titel: parsed.title || 'Blog',
              datei: (parsed.slug || 'blog') + '.html',
              folder: parsed.client || 'preview-holz-susi-original',
              edge_url: 'http://127.0.0.1/' + (parsed.slug || 'blog') + '.html',
              live_url: 'http://127.0.0.1/' + (parsed.slug || 'blog') + '.html',
            },
            message: 'OK',
          }));
        });
        return;
      }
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
      const fp = path.join(rootDir, cleanUrl.replace(/^\/+/, ''));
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
const pageErrors = [];

try {
  const execPath = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';
  browser = await chromium.launch({
    headless: true,
    executablePath: fs.existsSync(execPath) ? execPath : undefined,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  // --- PART A: New-Page Modal UI + Tri-State Hint + Payload Tests (1440x900) ---
  const ctx1440 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx1440.newPage();
  page.on('pageerror', (err) => { const s = String(err); if (s.includes('Transition was aborted')) return; pageErrors.push('1440: ' + s); });

  await page.goto(`http://127.0.0.1:${port}/preview-holz-susi-original/cockpit.html`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);

  // Open New-Page Modal
  await page.evaluate(() => {
    window.acpOpenNewPageModal();
  });
  await page.waitForTimeout(200);

  // Verify default template is standard
  const defaultChecked = await page.evaluate(() => ({
    std: document.getElementById('acp-np-tpl-standard')?.getAttribute('aria-checked'),
    blog: document.getElementById('acp-np-tpl-blog')?.getAttribute('aria-checked'),
    hintDisp: getComputedStyle(document.getElementById('acp-np-tpl-hint')).display,
  }));
  assert.equal(defaultChecked.std, 'true', 'Standard muss default aktiv sein');
  assert.equal(defaultChecked.blog, 'false', 'Blog darf default nicht aktiv sein');
  assert.equal(defaultChecked.hintDisp, 'none', 'Hinweis darf bei leerem Titel nicht sichtbar sein');

  // Type blog title -> Tri-State hint must appear WITHOUT auto-overriding selection
  await page.fill('#acp-np-title', 'Blog & Geschichten');
  await page.dispatchEvent('#acp-np-title', 'input');
  await page.waitForTimeout(100);
  const afterBlogTitle = await page.evaluate(() => ({
    std: document.getElementById('acp-np-tpl-standard')?.getAttribute('aria-checked'),
    blog: document.getElementById('acp-np-tpl-blog')?.getAttribute('aria-checked'),
    hintDisp: getComputedStyle(document.getElementById('acp-np-tpl-hint')).display,
  }));
  assert.equal(afterBlogTitle.std, 'true', 'Hint darf Auswahl nicht still umschalten');
  assert.equal(afterBlogTitle.hintDisp, 'flex', 'Blog-Hinweis muss erscheinen');

  // Click Blog template card
  await page.click('#acp-np-tpl-blog');
  await page.waitForTimeout(120);
  const afterSelectBlog = await page.evaluate(() => ({
    std: document.getElementById('acp-np-tpl-standard')?.getAttribute('aria-checked'),
    blog: document.getElementById('acp-np-tpl-blog')?.getAttribute('aria-checked'),
    hintDisp: getComputedStyle(document.getElementById('acp-np-tpl-hint')).display,
    desc: document.getElementById('acp-np-starter-desc')?.textContent || '',
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  assert.equal(afterSelectBlog.std, 'false');
  assert.equal(afterSelectBlog.blog, 'true');
  assert.equal(afterSelectBlog.hintDisp, 'none');
  assert.ok(afterSelectBlog.desc.includes('Blog-Seite'), 'Beschreibung muss auf Blog wechseln');
  assert.ok(afterSelectBlog.overflow <= 0, `Overflow 1440 Modal: ${afterSelectBlog.overflow}px`);

  // Screenshot 1: Modal 1440x900 with Blog selected
  await page.screenshot({ path: path.join(SHOT_DIR, 'step3_new_page_blog_1440.png'), fullPage: false });

  // Submit in Starter mode -> payload must include page_template === 'blog'
  await page.click('#acp-btn-apply-new-page');
  await page.waitForTimeout(300);
  assert.equal(capturedPayloads.length, 1, 'Starter submit muss Request senden');
  assert.equal(capturedPayloads[0].page_template, 'blog', 'Starter payload muss page_template=blog senden');
  assert.equal(capturedPayloads[0].slug, 'blog-geschichten');

  // Switch to AI mode -> payload must OMIT page_template
  await page.evaluate(() => {
    window.acpOpenNewPageModal();
    window.acpSwitchNewPageMode('ai');
    document.getElementById('acp-np-title').value = 'KI Test';
    window.acpOnNewPageTitleInput();
    document.getElementById('acp-np-sections-code').value = '<section class="section-wrap" id="ki-test-hero" data-section="ki-test-hero"><div class="section-inner"><h2>KI Inhalt</h2></div></section>';
    window.acpSubmitNewPage();
  });
  await page.waitForTimeout(300);
  assert.equal(capturedPayloads.length, 2, 'AI submit muss Request senden');
  assert.equal(Object.prototype.hasOwnProperty.call(capturedPayloads[1], 'page_template'), false, 'AI payload darf page_template NICHT enthalten');

  // --- PART B: Mobile Modal (375x667) ---
  await page.setViewportSize({ width: 375, height: 667 });
  await page.evaluate(() => {
    window.acpOpenNewPageModal();
    window.acpSwitchNewPageMode('starter');
    window.acpSelectNewPageTemplate('blog', true);
  });
  await page.waitForTimeout(200);
  const mobileModalOverflow = await page.evaluate(() => {
    const m = document.querySelector('#acp-new-page-modal .acp-modal');
    return {
      docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      modalOverflow: m ? (m.scrollWidth - m.clientWidth) : 0,
    };
  });
  assert.ok(mobileModalOverflow.docOverflow <= 0, `Doc overflow 375 Modal: ${mobileModalOverflow.docOverflow}`);
  assert.ok(mobileModalOverflow.modalOverflow <= 1, `Modal overflow 375: ${mobileModalOverflow.modalOverflow}`);
  // Screenshot 2: Modal 375x667
  await page.screenshot({ path: path.join(SHOT_DIR, 'step3_new_page_blog_375.png'), fullPage: false });

  // --- PART C: Rendered Blog Starter Page inside Cockpit Iframe (1440x900) ---
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.evaluate(() => {
    window.acpCloseNewPageModal();
  });
  await page.evaluate((u) => {
    const iframe = document.getElementById('acp-widget-viewport');
    iframe.src = u;
  }, `http://127.0.0.1:${port}/preview-holz-susi-original/_tmp_step3_blog_preview.html`);

  await page.waitForTimeout(900);
  const iframeHandle = await page.$('#acp-widget-viewport');
  const frame = await iframeHandle.contentFrame();
  await frame.waitForSelector('.wp-blog-card', { timeout: 8000 });
  await page.waitForTimeout(300);

  // Enable inline edit directly on iframe document
  await page.evaluate(() => {
    const iframe = document.getElementById('acp-widget-viewport');
    const doc = iframe.contentDocument || iframe.contentWindow.document;
    window.acpInlineEditActive = true;
    window.acpApplyInlineEditToIframe(doc);
  });
  await page.waitForTimeout(400);

  const initialCards = await frame.evaluate(() => ({
    count: document.querySelectorAll('.wp-blog-card').length,
    cols: document.querySelector('.wp-blog-grid')?.getAttribute('data-wp-cols'),
    hasCss: !!document.getElementById('wp-blog-starter-css'),
    hasUnitGridCss: document.documentElement.innerHTML.includes('wp-unit-grid-v2'),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  assert.equal(initialCards.count, 3, 'Blog starter muss 3 Karten haben');
  assert.equal(initialCards.cols, '3', 'Blog starter muss 3 Spalten haben');
  assert.equal(initialCards.hasCss, true, 'Blog starter CSS muss vorhanden sein');
  assert.equal(initialCards.hasUnitGridCss, true, 'Unit Grid CSS muss vorhanden sein');
  assert.ok(initialCards.overflow <= 0, `Blog rendered 1440 overflow: ${initialCards.overflow}`);

  // Hover first .wp-blog-card -> unit toolbar must appear!
  const cardBox = await frame.locator('.wp-blog-card').first().boundingBox();
  assert.ok(cardBox, 'Erste .wp-blog-card muss boundingBox haben');
  await frame.locator('.wp-blog-card').first().scrollIntoViewIfNeeded();
  await page.waitForTimeout(150);
  await frame.locator('.wp-blog-card').first().hover();
  await page.waitForTimeout(250);

  // Trigger mouseover on card in case synthetic scroll adjusted coordinates
  const tbInfo = await frame.evaluate(() => {
    const card = document.querySelector('.wp-blog-card');
    if (card) {
      card.dispatchEvent(new MouseEvent('mouseover', { bubbles: true, cancelable: true }));
    }
    const tb = document.getElementById('acp-active-unit-toolbar');
    return tb ? { display: getComputedStyle(tb).display, text: tb.textContent, marked: card?.getAttribute('data-acp-unit-item') } : null;
  });
  assert.ok(tbInfo && tbInfo.display !== 'none', `Unit toolbar auf .wp-blog-card muss sichtbar sein: ${JSON.stringify(tbInfo)}`);

  // Scroll card slightly down so floating toolbar above it is visible inside screenshot
  await page.evaluate(() => {
    const iframe = document.getElementById('acp-widget-viewport');
    const doc = iframe.contentDocument || iframe.contentWindow.document;
    const card = doc.querySelector('.wp-blog-card');
    if (card) {
      const r = card.getBoundingClientRect();
      const ir = iframe.getBoundingClientRect();
      window.scrollTo(0, Math.max(0, window.scrollY + ir.top + r.top - 180));
    }
  });
  await page.waitForTimeout(200);
  // Screenshot 3: Rendered Blog 1440x900 with visible unit toolbar
  await page.screenshot({ path: path.join(SHOT_DIR, 'step3_blog_rendered_1440.png'), fullPage: false });

  // Test + Darüber (3 -> 4 cards)
  await frame.evaluate(() => {
    const tb = document.getElementById('acp-active-unit-toolbar');
    const addBtn = tb.querySelector('[data-unit-act="clone-before"]') || Array.from(tb.querySelectorAll('button')).find((b) => (b.textContent || '').includes('Darüber'));
    if (addBtn) addBtn.click();
  });
  await page.waitForTimeout(250);
  const afterDup = await frame.evaluate(() => document.querySelectorAll('.wp-blog-card').length);
  assert.equal(afterDup, 4, `+ Darüber muss von 3 auf 4 Karten duplizieren (ist ${afterDup})`);

  // Test cols 3 -> 2
  await frame.evaluate(() => {
    const tb = document.getElementById('acp-active-unit-toolbar');
    const btns = Array.from(tb.querySelectorAll('button'));
    const col2 = btns.find((b) => (b.textContent || '').trim() === '2');
    if (col2) col2.click();
  });
  await page.waitForTimeout(200);
  const afterCols2 = await frame.evaluate(() => document.querySelector('.wp-blog-grid')?.getAttribute('data-wp-cols'));
  assert.equal(afterCols2, '2', 'Spaltenwechsel 3 -> 2 muss data-wp-cols="2" setzen');

  // --- PART D: Standalone Rendered Blog Page on 375x667 with <details> opened ---
  const ctx375 = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const p375 = await ctx375.newPage();
  p375.on('pageerror', (err) => pageErrors.push('375: ' + String(err)));
  await p375.goto(`http://127.0.0.1:${port}/preview-holz-susi-original/_tmp_step3_blog_preview.html`, { waitUntil: 'networkidle' });
  await p375.locator('.wp-blog-reader > summary').first().scrollIntoViewIfNeeded();
  await p375.locator('.wp-blog-reader > summary').first().click();
  await p375.waitForTimeout(200);
  const check375 = await p375.evaluate(() => ({
    open: document.querySelector('.wp-blog-reader')?.hasAttribute('open'),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  assert.equal(check375.open, true, '<details> muss aufklappen');
  assert.ok(check375.overflow <= 0, `Blog rendered 375 overflow: ${check375.overflow}`);

  // Screenshot 4: Rendered Blog 375x667 with <details> open
  await p375.screenshot({ path: path.join(SHOT_DIR, 'step3_blog_rendered_375.png'), fullPage: false });

  assert.equal(pageErrors.length, 0, `JS-Fehler aufgetreten: ${pageErrors.join(' | ')}`);
  console.log('STEP3_BLOG_TEMPLATE_M13_PASS');
} finally {
  if (browser) await browser.close();
  server.close();
}
