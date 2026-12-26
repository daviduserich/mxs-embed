import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { createRequire } from 'node:module';

const require = createRequire('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json');
const { chromium } = require('playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const SHOT_DIR = '/tmp/fastsite_multi_upload_shots';
fs.mkdirSync(SHOT_DIR, { recursive: true });

// 1. Static checks on templates
const templateJs = fs.readFileSync(path.join(ROOT, 'templates/cockpit-script-template.js'), 'utf8');
const templateHtml = fs.readFileSync(path.join(ROOT, 'templates/cockpit-app.html'), 'utf8');
assert.equal(templateJs.includes('(?<='), false, 'Safari lookbehind (?<=) verboten');
assert.equal(templateJs.includes('(?<!'), false, 'Safari lookbehind (?<!) verboten');
assert.equal(templateJs.includes('\u00df'), false, 'Eszett in JS verboten');
assert.equal(templateJs.includes('\u2014'), false, 'Em-Dash in JS verboten');
assert.equal(templateHtml.includes('\u00df'), false, 'Eszett in HTML verboten');
assert.equal(templateHtml.includes('\u2014'), false, 'Em-Dash in HTML verboten');
assert.match(templateHtml, /id="acp-image-file-input"[^>]*\bmultiple\b/, 'multiple-Attribut auf #acp-image-file-input fehlt');

// Minimal valid 1x1 PNG bytes
const ONE_PX_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const cockpitPath = path.join(ROOT, 'preview-spielwiese/cockpit.html');
const cockpitHtml = fs.readFileSync(cockpitPath, 'utf8');

let uploadCalls = [];
let deleteCalls = [];
let mockDelayMs = 0;
let currentBilder = [
  {
    filename: 'existing-hero.png',
    rel_path: 'images/existing-hero.png',
    category: 'Hero & Header',
    dimensions: '1600×900',
    size_kb: 240,
    is_used: true,
    used_in: [{ datei: 'index.html' }],
    mtime: 1700000000,
    mtime_str: '20.12.2026',
  },
];

function parseMultipartFilenames(bodyBuf, contentType) {
  const m = /boundary=([^;]+)/i.exec(contentType || '');
  if (!m) return [];
  const raw = bodyBuf.toString('latin1');
  const names = [];
  const re = /filename="([^"]*)"/g;
  let match;
  while ((match = re.exec(raw)) !== null) {
    names.push(Buffer.from(match[1], 'latin1').toString('utf8'));
  }
  return names;
}

const server = http.createServer((req, res) => {
  const url = (req.url || '').split('?')[0];
  if (url === '/preview-spielwiese/cockpit.html' || url === '/cockpit.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(cockpitHtml);
    return;
  }
  if (url === '/preview-spielwiese/bilder.json') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(currentBilder));
    return;
  }
  if (url.endsWith('.png') || url.endsWith('.jpg') || url.endsWith('.webp')) {
    res.writeHead(200, { 'Content-Type': 'image/png' });
    res.end(ONE_PX_PNG);
    return;
  }
  if (url === '/api/publish-career/upload-image' && req.method === 'POST') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks);
      const filenames = parseMultipartFilenames(body, req.headers['content-type']);
      uploadCalls.push({ filenames, ts: Date.now() });
      const respond = () => {
        const uploaded = [];
        const rejected = [];
        let mtimeNow = Math.floor(Date.now() / 1000);
        filenames.forEach((orig, idx) => {
          if (orig.toLowerCase().endsWith('.txt')) {
            rejected.push({ client_index: idx, original_name: orig, filename: orig, error: 'Nicht unterstütztes Dateiformat' });
            return;
          }
          const clean = `upload-${uploadCalls.length}-${idx}-${orig.replace(/[^a-zA-Z0-9._-]/g, '-').replace(/-+/g, '-')}`;
          const rel = `images/${clean}`;
          uploaded.push({ filename: clean, rel_path: rel, size_kb: 12.4, original_name: orig, client_index: idx });
          currentBilder.unshift({
            filename: clean,
            rel_path: rel,
            category: 'Team & Porträt',
            dimensions: '1200×800',
            size_kb: 12.4,
            is_used: false,
            used_in: [],
            mtime: mtimeNow + idx,
            mtime_str: '26.12.2026',
          });
        });
        if (uploaded.length === 0) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: 'Keine gültigen Bilder', uploaded: [], rejected, uploaded_count: 0, rejected_count: rejected.length }));
          return;
        }
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({
          ok: true,
          message: 'OK',
          filename: uploaded[0].filename,
          rel_path: uploaded[0].rel_path,
          size_kb: uploaded[0].size_kb,
          total_size_kb: Math.round(uploaded.length * 12.4 * 10) / 10,
          uploaded,
          rejected,
          uploaded_count: uploaded.length,
          rejected_count: rejected.length,
          bilder: currentBilder,
        }));
      };
      if (mockDelayMs > 0) setTimeout(respond, mockDelayMs);
      else respond();
    });
    return;
  }
  if (url === '/api/publish-career/delete-image' && req.method === 'POST') {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      deleteCalls.push(parsed);
      currentBilder = currentBilder.filter((b) => b.rel_path !== parsed.rel_path);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, bilder: currentBilder }));
    });
    return;
  }
  if (url.startsWith('/api/publish-career/auth/session') || url.startsWith('/api/publish-career/auth/')) {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, authenticated: true, role: 'platform_owner', mode: 'full', user: { email: 'test@fastsite.ch' } }));
    return;
  }
  if (url === '/preview-spielwiese/index.html' || url === '/preview-spielwiese/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end('<!doctype html><html><body><h1>Demo</h1></body></html>');
    return;
  }
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ ok: true, data: [] }));
});

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const baseUrl = `http://127.0.0.1:${port}/preview-spielwiese/cockpit.html`;

const browser = await chromium.launch({
  executablePath: '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox'],
});

try {
  // ===== DESKTOP 1440x900 =====
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const pageErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));
  page.on('dialog', (d) => d.accept());

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(400);
  await page.evaluate(() => {
    window.WP_SERVER_ENFORCED_MODE = 'full';
    window.ACP_COCKPIT_LIGHT_MODE = false;
    window.acpResolveActiveClientSlug = () => 'preview-spielwiese';
    if (typeof acpOpenImagesModal === 'function') acpOpenImagesModal();
    else {
      const m = document.getElementById('acp-images-modal');
      if (m) m.classList.add('is-open');
      acpImagesModalOpen = true;
      acpRenderImagesGrid();
    }
  });
  await page.waitForSelector('#acp-images-modal.is-open');
  await page.waitForSelector('#acp-image-file-input', { state: 'attached' });

  // T1: Multi-select 3 images -> exactly 1 POST, 3 NEU HOCHGELADEN badges
  uploadCalls = [];
  const fileInput = page.locator('#acp-image-file-input');
  await fileInput.setInputFiles([
    { name: 'bild-eins.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
    { name: 'bild-zwei.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
    { name: 'bild-drei.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
  ]);
  await page.waitForTimeout(400);
  assert.equal(uploadCalls.length, 1, `Erwartet 1 POST bei 3 Bildern, erhalten: ${uploadCalls.length}`);
  assert.equal(uploadCalls[0].filenames.length, 3, 'Erwartet 3 Dateinamen im selben POST');
  const badgeCount = await page.locator('.acp-card-new-badge').count();
  assert.equal(badgeCount, 3, `Erwartet 3 NEU HOCHGELADEN Badges, erhalten: ${badgeCount}`);

  // Screenshot Desktop 1440x900
  await page.screenshot({ path: path.join(SHOT_DIR, 'desktop_1440.png') });

  // T2: Drag & Drop 2 images -> exactly 1 POST
  uploadCalls = [];
  await page.evaluate(() => {
    const zone = document.getElementById('acp-upload-zone');
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13])], 'drag-a.png', { type: 'image/png' }));
    dt.items.add(new File([new Uint8Array([137,80,78,71,13,10,26,10,0,0,0,13])], 'drag-b.png', { type: 'image/png' }));
    zone.dispatchEvent(new DragEvent('drop', { dataTransfer: dt, bubbles: true, cancelable: true }));
  });
  await page.waitForTimeout(400);
  assert.equal(uploadCalls.length, 1, 'Drag&Drop muss 1 POST senden');
  assert.equal(uploadCalls[0].filenames.length, 2, 'Drag&Drop muss 2 Dateien senden');

  // T3: Mixed selection + XSS filename in upload & delete toast
  uploadCalls = [];
  await fileInput.setInputFiles([
    { name: '<img src=x onerror="window.__xss=1">.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
    { name: 'notiz.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') },
  ]);
  await page.waitForTimeout(400);
  const xssAfterUpload = await page.evaluate(() => window.__xss);
  assert.equal(xssAfterUpload, undefined, 'XSS-Payload im Upload-Dateinamen wurde ausgefuehrt!');
  const toastHtmlUpload = await page.locator('#acp-toast').innerHTML();
  assert.equal(toastHtmlUpload.includes('<img src=x'), false, 'Toast hat rohes HTML statt escaped ausgegeben');

  // Trigger delete on the XSS-named image
  const xssRel = currentBilder[0].rel_path;
  const xssName = currentBilder[0].filename;
  await page.evaluate(({ r, n }) => acpDeleteImage(r, n, false), { r: xssRel, n: xssName });
  await page.waitForTimeout(300);
  assert.equal(await page.evaluate(() => window.__xss), undefined, 'XSS im Delete-Toast ausgefuehrt!');
  assert.equal(deleteCalls.length, 1);

  // T4: > 30 files rejected with 0 POSTs
  uploadCalls = [];
  const tooMany = Array.from({ length: 31 }, (_, i) => ({
    name: `foto-${i}.png`,
    mimeType: 'image/png',
    buffer: ONE_PX_PNG,
  }));
  await fileInput.setInputFiles(tooMany);
  await page.waitForTimeout(250);
  assert.equal(uploadCalls.length, 0, '>30 Dateien darf 0 POSTs senden');
  const toastOverLimit = await page.locator('#acp-toast').textContent();
  assert.match(toastOverLimit || '', /30/);

  // T5: Auto-Chunking (maxFiles: 2, 5 images -> 3 sequential POSTs: 2, 2, 1)
  uploadCalls = [];
  await page.evaluate(() => {
    window.__ACP_IMAGE_BATCH_OPTS = { maxFiles: 2, maxBytes: 16 * 1024 * 1024 };
  });
  const fiveFiles = Array.from({ length: 5 }, (_, i) => ({
    name: `chunk-${i}.png`,
    mimeType: 'image/png',
    buffer: ONE_PX_PNG,
  }));
  await fileInput.setInputFiles(fiveFiles);
  await page.waitForTimeout(600);
  assert.equal(uploadCalls.length, 3, `Erwartet 3 Pakete (2,2,1), erhalten: ${uploadCalls.length}`);
  assert.deepEqual(uploadCalls.map((c) => c.filenames.length), [2, 2, 1]);

  // T6: Abort mid-batch + In-Place Recovery without F5
  uploadCalls = [];
  mockDelayMs = 800;
  await fileInput.setInputFiles(fiveFiles);
  await page.waitForSelector('#acp-upload-status.is-active');
  await page.waitForSelector('#acp-upload-cancel-btn');
  await page.click('#acp-upload-cancel-btn');
  await page.waitForTimeout(1100);
  assert.equal(uploadCalls.length, 1, `Nach Abbruch darf Paket 2 nicht starten (calls=${uploadCalls.length})`);
  const inFlightAfterAbort = await page.evaluate(() => acpImageUploadInFlight);
  assert.equal(inFlightAfterAbort, false, 'Lock muss nach Abbruch freigegeben sein');

  // Direct follow-up valid upload without F5 (In-Place Recovery)
  mockDelayMs = 0;
  uploadCalls = [];
  await page.evaluate(() => { delete window.__ACP_IMAGE_BATCH_OPTS; });
  await fileInput.setInputFiles([{ name: 'recovery.png', mimeType: 'image/png', buffer: ONE_PX_PNG }]);
  await page.waitForTimeout(350);
  assert.equal(uploadCalls.length, 1, 'In-Place Recovery nach Abbruch fehlgeschlagen');

  assert.deepEqual(pageErrors, [], `Desktop pageErrors: ${pageErrors.join(' | ')}`);
  await ctx.close();

  // ===== MOBILE 375x667 =====
  const mCtx = await browser.newContext({ viewport: { width: 375, height: 667 } });
  const mPage = await mCtx.newPage();
  const mErrors = [];
  mPage.on('pageerror', (err) => mErrors.push(err.message));

  await mPage.goto(baseUrl, { waitUntil: 'domcontentloaded' });
  await mPage.waitForTimeout(400);
  await mPage.evaluate(() => {
    window.WP_SERVER_ENFORCED_MODE = 'full';
    window.ACP_COCKPIT_LIGHT_MODE = false;
    window.acpResolveActiveClientSlug = () => 'preview-spielwiese';
    const m = document.getElementById('acp-images-modal');
    if (m) m.classList.add('is-open');
    acpImagesModalOpen = true;
    acpRenderImagesGrid();
  });
  await mPage.waitForSelector('#acp-images-modal.is-open');
  await mPage.evaluate(() => {
    const t = document.getElementById('acp-toast');
    if (t) { t.classList.remove('is-visible', 'show'); }
    const zone = document.getElementById('acp-upload-zone');
    if (zone && zone.scrollIntoView) zone.scrollIntoView({ block: 'center' });
  });
  await mPage.waitForTimeout(150);
  await mPage.screenshot({ path: path.join(SHOT_DIR, 'mobile_375.png') });

  // Active uploading status bar screenshot + overflow check on 375px
  mockDelayMs = 1500;
  await mPage.evaluate(() => {
    window.__ACP_IMAGE_BATCH_OPTS = { maxFiles: 2, maxBytes: 16 * 1024 * 1024 };
  });
  const mInput = mPage.locator('#acp-image-file-input');
  await mInput.setInputFiles([
    { name: 'm1.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
    { name: 'm2.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
    { name: 'm3.png', mimeType: 'image/png', buffer: ONE_PX_PNG },
  ]);
  await mPage.waitForSelector('#acp-upload-status.is-active');
  await mPage.waitForTimeout(150);

  const overflowInfo = await mPage.evaluate(() => {
    const status = document.getElementById('acp-upload-status');
    const btn = document.getElementById('acp-upload-cancel-btn');
    const sr = status ? status.getBoundingClientRect() : null;
    const br = btn ? btn.getBoundingClientRect() : null;
    return {
      docOverflow: document.documentElement.scrollWidth - window.innerWidth,
      statusRight: sr ? Math.round(sr.right) : 0,
      btnRight: br ? Math.round(br.right) : 0,
      btnInsideStatus: !!(sr && br && br.right <= sr.right + 1 && br.left >= sr.left - 1),
    };
  });
  await mPage.screenshot({ path: path.join(SHOT_DIR, 'uploading_status_375.png') });

  assert.ok(overflowInfo.docOverflow <= 1, `Mobile horizontal overflow: ${JSON.stringify(overflowInfo)}`);
  assert.ok(overflowInfo.btnInsideStatus, `Abbrechen-Button ragt ueber Status-Box: ${JSON.stringify(overflowInfo)}`);

  // Test tab switch aborts image upload
  uploadCalls = [];
  await mPage.evaluate(() => acpSwitchMediaTab('pdfs'));
  await mPage.waitForTimeout(100);
  const inFlightAfterTab = await mPage.evaluate(() => acpImageUploadInFlight);
  // Wait for abort promise cleanup
  await mPage.waitForTimeout(250);
  assert.equal(await mPage.evaluate(() => acpImageUploadInFlight), false, 'Tab-Wechsel hat Upload-Lock nicht geloest');
  assert.deepEqual(mErrors, [], `Mobile pageErrors: ${mErrors.join(' | ')}`);
  await mCtx.close();

  console.log('MULTI_IMAGE_UPLOAD_PLAYWRIGHT_PASS', JSON.stringify(overflowInfo));
} finally {
  await browser.close();
  server.close();
}
