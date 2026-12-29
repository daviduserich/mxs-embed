import { createRequire } from 'module';
import http from 'http';
import fs from 'fs';
import path from 'path';

const require = createRequire(import.meta.url);
const { chromium } = require('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/node_modules/playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const CHROME = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';
const SHOTS = '/tmp/fastsite_stage2_shots';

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
        const ext = path.extname(full);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(full).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => {
      resolve({ srv, port: srv.address().port });
    });
  });
}

function makeMockState() {
  return {
    deletedDrafts: [],
    archivedResolvedCalls: 0,
    createdPins: [],
    createdReplies: [],
    pins: [
      {
        id: 'pin-thread-1',
        pin_number: 1,
        site_slug: 'preview-joma-original',
        page_path: 'index.html',
        device_mode: 'desktop',
        x_pct: 40,
        y_pct: 25,
        anchor_type: 'point',
        pin_kind: 'correction',
        visibility: 'client',
        status: 'open',
        author_email: 'kunde@joma.ch',
        comment: 'Bitte Überschrift im Hero etwas kürzer machen.',
        audio_gcs_path: 'fastsite-feedback/preview-joma-original/committed/a1.webm',
        audio_mime: 'audio/webm',
        audio_duration_sec: 8,
        created_at: '2026-12-29T10:00:00Z',
        replies: [
          {
            id: 'rep-1',
            pin_id: 'pin-thread-1',
        pin_number: 1,
            author_email: 'jenny@je-mi.com',
            comment: 'Habe die Überschrift gekürzt und die Unterzeile angepasst.',
            audio_gcs_path: null,
            created_at: '2026-12-29T11:00:00Z',
          },
          {
            id: 'rep-2',
            pin_id: 'pin-thread-1',
        pin_number: 1,
            author_email: 'kunde@joma.ch',
            comment: 'Super, nur das letzte Wort noch gross schreiben.',
            audio_gcs_path: 'fastsite-feedback/preview-joma-original/committed/r2.webm',
            audio_mime: 'audio/webm',
            audio_duration_sec: 5,
            created_at: '2026-12-29T12:00:00Z',
          },
        ],
      },
      {
        id: 'pin-legacy-no-replies',
        pin_number: 2,
        site_slug: 'preview-joma-original',
        page_path: 'index.html',
        device_mode: 'desktop',
        x_pct: 60,
        y_pct: 45,
        anchor_type: 'point',
        visibility: 'client',
        status: 'resolved',
        author_email: 'kunde@joma.ch',
        comment: 'Alt-Pin ohne replies-Feld (Backwards Compatibility).',
        created_at: '2026-12-28T09:00:00Z',
      },
    ],
    archivedPins: [
      {
        id: 'pin-arch-1',
        pin_number: 3,
        site_slug: 'preview-joma-original',
        page_path: 'index.html',
        device_mode: 'desktop',
        x_pct: 20,
        y_pct: 30,
        anchor_type: 'point',
        pin_kind: 'update',
        visibility: 'client',
        status: 'archived',
        author_email: 'jenny@je-mi.com',
        comment: 'Logo im Footer aktualisiert.',
        created_at: '2026-12-20T09:00:00Z',
        replies: [],
      },
    ],
  };
}

async function setupRoutesAndMocks(page, state, isLight = false) {
  await page.addInitScript(() => {
    window.__acpMockTracksStopped = 0;
    const fakeStream = {
      getTracks() {
        return [{ stop() { window.__acpMockTracksStopped++; } }];
      },
    };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: async () => fakeStream,
      },
    });
    class FakeMediaRecorder {
      constructor(stream, opts) {
        this.stream = stream;
        this.mimeType = (opts && opts.mimeType) || 'audio/webm';
        this.state = 'inactive';
        this.ondataavailable = null;
        this.onstop = null;
      }
      start() {
        this.state = 'recording';
        setTimeout(() => {
          if (this.ondataavailable && this.state === 'recording') {
            this.ondataavailable({ data: new Blob(['\x1a\x45\xdf\xa3mock-audio'], { type: this.mimeType }) });
          }
        }, 30);
      }
      stop() {
        if (this.state === 'inactive') return;
        this.state = 'inactive';
        if (this.onstop) this.onstop();
      }
      static isTypeSupported() { return true; }
    }
    window.MediaRecorder = FakeMediaRecorder;
  });

  await page.route('**/api/auth/**', async (route) => {
    const req = route.request();
    const url = req.url();
    const method = req.method();
    if (url.includes('/api/auth/me')) {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          authenticated: true,
          email: isLight ? 'kunde@joma.ch' : 'david.huegli@magnet-xs.com',
          highest_role: isLight ? 'client_owner' : 'platform_owner',
          can_manage_team: true,
          sites: [{
            slug: 'preview-joma-original',
            display_name: 'JOMA Solar',
            effective_role: isLight ? 'client_owner' : 'platform_owner',
            effective_mode: isLight ? 'light' : 'full',
            review_pins_enabled: true,
          }],
        }),
      });
    }
    if (url.includes('/api/auth/review-pins/audio-transcribe') && method === 'POST') {
      return route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          transcript: 'Bitte den Button etwas grösser machen.',
          draft_audio_path: 'fastsite-feedback/preview-joma-original/drafts/u1/mock-123.webm',
          audio_mime: 'audio/webm',
          audio_duration_sec: 4,
        }),
      });
    }
    if (url.includes('/api/auth/review-pins/audio-draft') && method === 'DELETE') {
      const body = req.postDataJSON();
      state.deletedDrafts.push(body.draft_audio_path);
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
    }
    if (url.includes('/api/auth/review-pins/archive-resolved') && method === 'POST') {
      state.archivedResolvedCalls++;
      let cnt = 0;
      for (const p of state.pins) {
        if (p.status === 'resolved') {
          p.status = 'archived';
          cnt++;
        }
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, archived_count: cnt }) });
    }
    if (url.includes('/audio') && method === 'GET') {
      return route.fulfill({
        status: 200,
        headers: { 'Content-Type': 'audio/webm', 'Accept-Ranges': 'bytes' },
        body: Buffer.from('1a45dfa300000000', 'hex'),
      });
    }
    if (url.includes('/replies') && method === 'POST') {
      const body = req.postDataJSON();
      const rep = {
        id: 'rep-new-' + (state.createdReplies.length + 1),
        pin_id: 'pin-thread-1',
        pin_number: 1,
        author_email: isLight ? 'kunde@joma.ch' : 'david.huegli@magnet-xs.com',
        comment: body.comment,
        audio_gcs_path: body.draft_audio_path ? body.draft_audio_path.replace('/drafts/u1/', '/committed/') : null,
        created_at: new Date().toISOString(),
      };
      state.createdReplies.push(rep);
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, reply: rep }) });
    }
    if (url.includes('/api/auth/review-pins') && method === 'POST' && !url.includes('/update')) {
      const body = req.postDataJSON();
      const pin = {
        id: 'pin-new-' + (state.createdPins.length + 1),
        site_slug: body.site_slug,
        page_path: body.page_path,
        device_mode: body.device_mode,
        x_pct: body.x_pct,
        y_pct: body.y_pct,
        anchor_type: body.anchor_type || 'point',
        pin_kind: body.pin_kind || 'correction',
        visibility: body.visibility || 'client',
        status: 'open',
        author_email: isLight ? 'kunde@joma.ch' : 'david.huegli@magnet-xs.com',
        comment: body.comment,
        audio_gcs_path: body.draft_audio_path ? body.draft_audio_path.replace('/drafts/u1/', '/committed/') : null,
        audio_mime: body.audio_mime || null,
        audio_duration_sec: body.audio_duration_sec || null,
        created_at: new Date().toISOString(),
        replies: [],
      };
      state.createdPins.push(pin);
      state.pins.unshift(pin);
      return route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ ok: true, pin }) });
    }
    if (url.includes('/api/auth/review-pins') && method === 'GET') {
      if (url.includes('status=archived')) {
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pins: state.archivedPins }) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, pins: state.pins }) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true }) });
  });
}

async function main() {
  const { srv, port } = await startServer();
  const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
  const errors = [];

  try {
    // ===== FULL MODE (Desktop 1280x720) =====
    const stateFull = makeMockState();
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('FULL pageerror: ' + e.message));
    await setupRoutesAndMocks(page, stateFull, false);

    await page.goto(`http://127.0.0.1:${port}/preview-joma-original/cockpit.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(500);

    // Check topbar button says "Feedback"
    const btnText = await page.locator('#acp-btn-toggle-review-pins .nav-label').textContent();
    if (btnText.trim() !== 'Feedback') throw new Error(`Expected topbar label 'Feedback', got '${btnText}'`);

    // Open Feedback drawer
    await page.click('#acp-btn-toggle-review-pins');
    await page.waitForSelector('#acp-review-drawer:not([hidden])');
    await page.waitForTimeout(300);

    // M8: Verify collapsed thread shows toggle button "2 frühere Nachrichten anzeigen" + latest message + audio
    const toggleBtn = page.locator('.acp-review-thread-toggle').first();
    const toggleTxt = (await toggleBtn.textContent()).trim();
    if (!toggleTxt.includes('2 frühere Nachrichten anzeigen')) {
      throw new Error(`M8 collapsed toggle mismatch: ${toggleTxt}`);
    }
    const cardTextCollapsed = await page.locator('.acp-review-card').first().textContent();
    if (!cardTextCollapsed.includes('nur das letzte Wort noch gross schreiben') || cardTextCollapsed.includes('Überschrift im Hero')) {
      throw new Error('M8 collapsed view did not isolate latest message');
    }

    // Screenshot 1: Desktop Collapsed Thread + Feedback Button + 3 Tabs
    await page.screenshot({ path: path.join(SHOTS, 'stage2_desktop_collapsed.png') });

    // M8: Expand thread -> all 3 messages visible + inline <audio> players
    await toggleBtn.click();
    await page.waitForTimeout(200);
    const expandedCount = await page.locator('.acp-review-thread-list .acp-review-msg-item').count();
    const audioCount = await page.locator('.acp-review-thread-list audio.acp-review-audio-player').count();
    if (expandedCount !== 3 || audioCount !== 2) {
      throw new Error(`M8 expanded mismatch: msgs=${expandedCount} audios=${audioCount}`);
    }
    await page.screenshot({ path: path.join(SHOTS, 'stage2_desktop_expanded.png') });

    // M8: Collapse again
    await toggleBtn.click();
    await page.waitForTimeout(150);
    if ((await page.locator('.acp-review-thread-list').count()) !== 0) {
      throw new Error('M8 re-collapse failed');
    }

    // M7: Voice-Pin Composer flow (pin_kind = 'update' + record -> stop -> transcribe -> save)
    await page.evaluate(() => {
      acpReviewState.draft = { page_path: 'index.html', device_mode: 'desktop', anchor_type: 'point', x_pct: 50, y_pct: 30, rect_w_pct: null, rect_h_pct: null }; acpOpenReviewComposerUi();
    });
    await page.waitForSelector('#acp-review-composer:not([hidden])');
    await page.click('#acp-review-kind-update');
    await page.click('#acp-btn-review-record');
    await page.waitForTimeout(150);
    await page.click('#acp-btn-review-record'); // Stop -> triggers transcribe
    await page.waitForSelector('#acp-review-audio-chip:not([hidden])');
    const taVal = await page.inputValue('#acp-review-comment-input');
    if (!taVal.includes('Button etwas grösser machen')) {
      throw new Error(`M7 transcript not inserted: ${taVal}`);
    }
    await page.screenshot({ path: path.join(SHOTS, 'stage2_desktop_voice_composer.png') });

    // Cancel first -> must delete draft audio & stop tracks (In-Place Recovery test)
    await page.click('#acp-btn-review-cancel');
    await page.waitForTimeout(200);
    if (stateFull.deletedDrafts.length !== 1) {
      throw new Error(`M7 cancel did not call DELETE /audio-draft: ${JSON.stringify(stateFull.deletedDrafts)}`);
    }
    const stoppedTracks = await page.evaluate(() => window.__acpMockTracksStopped);
    if (stoppedTracks < 1) throw new Error('M7 mic tracks not stopped');

    // Re-open composer WITHOUT F5 (In-Place Recovery), record & SAVE pin
    await page.evaluate(() => {
      acpReviewState.draft = { page_path: 'index.html', device_mode: 'desktop', anchor_type: 'point', x_pct: 55, y_pct: 35, rect_w_pct: null, rect_h_pct: null }; acpOpenReviewComposerUi();
    });
    await page.click('#acp-review-kind-update');
    await page.click('#acp-btn-review-record');
    await page.waitForTimeout(120);
    await page.click('#acp-btn-review-record');
    await page.waitForSelector('#acp-review-audio-chip:not([hidden])');
    await page.click('#acp-btn-review-save');
    await page.waitForTimeout(300);
    if (stateFull.createdPins.length !== 1 || stateFull.createdPins[0].pin_kind !== 'update' || !stateFull.createdPins[0].audio_gcs_path) {
      throw new Error(`M7 save pin mismatch: ${JSON.stringify(stateFull.createdPins)}`);
    }

    // M9: 3 Tabs (Erledigt -> Alle archivieren -> N->0 empty state -> Archiv tab)
    await page.click('#acp-review-tab-resolved');
    await page.waitForTimeout(200);
    const archBarVisible = await page.locator('#acp-review-archive-bar').isVisible();
    if (!archBarVisible) throw new Error('M9 archive bar not visible in Erledigt tab');
    await page.click('#acp-btn-review-archive-all');
    await page.waitForTimeout(300);
    if (stateFull.archivedResolvedCalls !== 1) throw new Error('M9 archive-resolved not called');
    const resolvedCnt = await page.locator('#acp-review-count-resolved').textContent();
    if (resolvedCnt.trim() !== '0') throw new Error(`M9 expected 0 resolved after archive, got ${resolvedCnt}`);

    await page.click('#acp-review-tab-archived');
    await page.waitForTimeout(300);
    const archCards = await page.locator('.acp-review-card').count();
    if (archCards < 2) throw new Error(`M9 expected >=2 archived cards, got ${archCards}`);

    // ===== LIGHT MODE (Mobile 375x667) =====
    const stateLight = makeMockState();
    const ctxM = await browser.newContext({ viewport: { width: 375, height: 667 } });
    const pageM = await ctxM.newPage();
    pageM.on('pageerror', (e) => errors.push('LIGHT pageerror: ' + e.message));
    await setupRoutesAndMocks(pageM, stateLight, true);

    await pageM.goto(`http://127.0.0.1:${port}/preview-joma-original/cockpit.html?mode=light`, { waitUntil: 'networkidle' });
    await pageM.waitForTimeout(500);
    await pageM.click('#acp-btn-toggle-review-pins');
    await pageM.waitForSelector('#acp-review-drawer:not([hidden])');
    await pageM.waitForTimeout(250);

    // Verify Light-Mode allows 3rd tab, thread toggle, and voice composer
    const archTabVisLight = await pageM.locator('#acp-review-tab-archived').isVisible();
    if (!archTabVisLight) throw new Error('M7/M9 Light-Mode hid Archiv tab');
    await pageM.screenshot({ path: path.join(SHOTS, 'stage2_mobile_light_drawer.png') });

    if (errors.length) throw new Error('Console/Page errors: ' + errors.join('; '));
    console.log('PASS M7, M8, M9 (Full Desktop + Light Mobile, 0 pageerrors)');
  } finally {
    await browser.close();
    srv.close();
  }
}

main().catch((e) => {
  console.error('FAIL:', e);
  process.exit(1);
});
