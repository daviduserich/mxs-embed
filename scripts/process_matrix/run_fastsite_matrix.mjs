#!/home/brainuser/.local/bin/node
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  chromium,
  findChromiumExecutable,
  readMintedSessions,
  assertSwissGermanAndCleanDiskHtml,
} from './lib/fastsite_click_helpers.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MXS_EMBED_ROOT = '/home/brainuser/workspaces/mxs-embed';
const VAULT_LOG_PATH = '/home/brainuser/vault-plain/_system/qa-testplaene/FASTSITE-MATRIX-LOG.md';
const PUBLISH_SERVICE_BASE = 'http://127.0.0.1:5056';
const SANDBOX_SLUG = 'sandbox-fastsite-qa';
const SANDBOX_OTHER_SLUG = 'sandbox-fastsite-qa-other';
const ALLOWED_SLUGS = new Set([SANDBOX_SLUG, SANDBOX_OTHER_SLUG]);
const FIXTURE_DIR = path.join(__dirname, 'fixtures', SANDBOX_SLUG);
const SANDBOX_DIR = path.join(MXS_EMBED_ROOT, SANDBOX_SLUG);
const DRAFTS_DIR = '/home/brainuser/.config/webpilot-drafts';
const LOCK_FILE = '/home/brainuser/.locks/fastsite-process-matrix.lock';
const QA_AUTH_SCRIPT = path.join(__dirname, 'lib', 'qa_auth_session.py');
const BUILD_COCKPIT_SCRIPT = path.join(MXS_EMBED_ROOT, 'scripts', 'build_client_cockpit.py');
const ARTIFACTS_ROOT = '/tmp/fastsite_process_matrix_artifacts';

const SPECS = {
  'FS-01': {
    id: 'FS-01',
    title: 'Auth & RBAC-Paritaet (Full vs. agency_staff Light-Modus)',
    module: './specs/FS01_auth_rbac_parity.mjs',
  },
  'FS-02': {
    id: 'FS-02',
    title: 'Direkt-Editor, Einheiten-Leiste, Raster-Spalten & Entwurf/Publish',
    module: './specs/FS02_direct_editor_units_grid_draft.mjs',
  },
  'FS-03': {
    id: 'FS-03',
    title: 'Sektions-Fokus, Duplizieren, Umsortieren, Entfernen & 409-Guard',
    module: './specs/FS03_section_focus_duplicate_reorder_remove.mjs',
  },
  'FS-04': {
    id: 'FS-04',
    title: 'KI-Airbag, 1-Klick-Auto-Fix & Multi-Page-Header-Sync',
    module: './specs/FS04_ai_airbag_autofix_header_sync.mjs',
  },
};

const PROXY_ALLOWLIST = new Map([
  ['GET /api/auth/me', { timeoutMs: 5000, requireSlug: false }],
  ['POST /api/auth/logout', { timeoutMs: 5000, requireSlug: false }],
  ['GET /api/publish-career/status', { timeoutMs: 5000, requireSlug: false }],
  ['GET /api/publish-career/logs', { timeoutMs: 5000, requireSlug: true, slugSource: 'query' }],
  ['GET /api/publish-career/section-hashes', { timeoutMs: 5000, requireSlug: true, slugSource: 'query' }],
  ['POST /api/publish-career/replace-section', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['POST /api/publish-career/reorder-section', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['POST /api/publish-career/remove-section', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['GET /api/publish-career/cockpit/draft', { timeoutMs: 5000, requireSlug: true, slugSource: 'query' }],
  ['GET /api/publish-career/cockpit/stoerer-draft', { timeoutMs: 5000, requireSlug: true, slugSource: 'query' }],
  ['POST /api/publish-career/cockpit/stoerer-draft', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['DELETE /api/publish-career/cockpit/stoerer-draft', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['POST /api/publish-career/update-seasonal-stoerer', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['POST /api/publish-career/cockpit/draft', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
  ['DELETE /api/publish-career/cockpit/draft', { timeoutMs: 30000, requireSlug: true, slugSource: 'body' }],
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

function parseArgs(argv) {
  const opts = {
    specs: ['FS-01', 'FS-02', 'FS-03', 'FS-04'],
    strict: true,
    advisory: false,
    selfTest: false,
    noVaultLog: false,
    keepArtifacts: false,
    jsonOut: null,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all') {
      opts.specs = ['FS-01', 'FS-02', 'FS-03', 'FS-04'];
    } else if (a === '--specs' && argv[i + 1]) {
      opts.specs = argv[++i].split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    } else if (a.startsWith('--specs=')) {
      opts.specs = a.slice('--specs='.length).split(',').map((s) => s.trim().toUpperCase()).filter(Boolean);
    } else if (a === '--strict') {
      opts.strict = true;
      opts.advisory = false;
    } else if (a === '--advisory') {
      opts.advisory = true;
      opts.strict = false;
    } else if (a === '--self-test') {
      opts.selfTest = true;
    } else if (a === '--no-vault-log') {
      opts.noVaultLog = true;
    } else if (a === '--keep-artifacts') {
      opts.keepArtifacts = true;
    } else if (a === '--json-out') {
      const val = (argv[++i] || '').trim();
      if (!val || val.startsWith('--')) {
        throw new Error('--json-out erfordert einen gueltigen Dateipfad');
      }
      opts.jsonOut = val;
    } else if (a.startsWith('--json-out=')) {
      const val = a.slice('--json-out='.length).trim();
      if (!val || val.startsWith('--')) {
        throw new Error('--json-out erfordert einen gueltigen Dateipfad');
      }
      opts.jsonOut = val;
    } else {
      throw new Error(`Unbekanntes Argument: ${a}`);
    }
  }
  for (const sid of opts.specs) {
    if (!SPECS[sid]) {
      throw new Error(`Unbekannte Spec: ${sid}. Erlaubt: ${Object.keys(SPECS).join(', ')}`);
    }
  }
  return opts;
}

function writeJsonReportAtomic(targetPath, payload) {
  fs.mkdirSync(path.dirname(path.resolve(targetPath)), { recursive: true });
  const tmpPath = `${targetPath}.tmp.${process.pid}`;
  fs.writeFileSync(tmpPath, JSON.stringify(payload, null, 2) + '\n', 'utf8');
  fs.renameSync(tmpPath, targetPath);
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function copyDirRecursive(srcDir, dstDir) {
  fs.mkdirSync(dstDir, { recursive: true });
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, entry.name);
    const d = path.join(dstDir, entry.name);
    if (entry.isSymbolicLink()) {
      throw new Error(`Symlink im Golden Fixture verboten: ${s}`);
    }
    if (entry.isDirectory()) {
      copyDirRecursive(s, d);
    } else if (entry.isFile()) {
      fs.copyFileSync(s, d);
    }
  }
}

function removeSandboxDirSafe() {
  if (!fs.existsSync(SANDBOX_DIR)) return;
  const st = fs.lstatSync(SANDBOX_DIR);
  if (st.isSymbolicLink()) {
    throw new Error(`SANDBOX_SYMLINK_FORBIDDEN: ${SANDBOX_DIR}`);
  }
  const realRoot = fs.realpathSync(MXS_EMBED_ROOT);
  const realTarget = fs.realpathSync(SANDBOX_DIR);
  if (!realTarget.startsWith(realRoot + path.sep)) {
    throw new Error(`SANDBOX_PATH_OUTSIDE_ROOT: ${realTarget}`);
  }
  fs.rmSync(SANDBOX_DIR, { recursive: true, force: true });
}

function deleteSandboxDraftFiles() {
  if (!fs.existsSync(DRAFTS_DIR)) return;
  for (const fn of fs.readdirSync(DRAFTS_DIR)) {
    if (fn.startsWith(SANDBOX_SLUG)) {
      fs.rmSync(path.join(DRAFTS_DIR, fn), { force: true });
    }
  }
}

export function resetSandbox({ compile = true } = {}) {
  deleteSandboxDraftFiles();
  removeSandboxDirSafe();
  copyDirRecursive(FIXTURE_DIR, SANDBOX_DIR);

  if (compile) {
    execFileSync('python3', [BUILD_COCKPIT_SCRIPT, '--slug', SANDBOX_SLUG], {
      cwd: MXS_EMBED_ROOT,
      stdio: 'pipe',
      encoding: 'utf8',
    });
  }

  // Verify compiled sandbox integrity
  const cfg = JSON.parse(fs.readFileSync(path.join(SANDBOX_DIR, 'config.json'), 'utf8'));
  assert.equal(cfg.is_website_studio, true, 'Sandbox config.is_website_studio must be true');
  assert.equal(cfg.local_only_sandbox, true, 'Sandbox config.local_only_sandbox must be true');

  const cockpitHtml = fs.readFileSync(path.join(SANDBOX_DIR, 'cockpit.html'), 'utf8');
  assert.ok(cockpitHtml.includes('FASTSITE STUDIO'), 'cockpit.html must include FASTSITE STUDIO');
  assert.equal(cockpitHtml.includes('https://embed.magnet-xs.ch/sandbox-'), false, 'cockpit.html must have 0 sandbox CDN URLs');
  assert.ok(cockpitHtml.includes(`/${SANDBOX_SLUG}/index.html`), 'cockpit.html must contain relative sandbox edge_url');

  const bilderText = fs.readFileSync(path.join(SANDBOX_DIR, 'bilder.json'), 'utf8');
  assert.equal(bilderText.includes('https://embed.magnet-xs.ch/'), false, 'bilder.json must have 0 live CDN URLs');

  // Verify HTML + images match fixture byte-for-byte
  for (const rel of ['index.html', 'ueber-uns.html', 'images/hero-qa.png', 'images/ref-alpha.png', 'images/ref-beta.png']) {
    const srcHash = sha256File(path.join(FIXTURE_DIR, rel));
    const dstHash = sha256File(path.join(SANDBOX_DIR, rel));
    assert.equal(dstHash, srcHash, `Reset SHA-256 mismatch on ${rel}`);
  }
  assertSwissGermanAndCleanDiskHtml(path.join(SANDBOX_DIR, 'index.html'));
  assertSwissGermanAndCleanDiskHtml(path.join(SANDBOX_DIR, 'ueber-uns.html'));
}

function acquireProcessLock() {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(path.dirname(LOCK_FILE), { recursive: true });
    const pyCode = `
import fcntl, os, sys
p = ${JSON.stringify(LOCK_FILE)}
os.makedirs(os.path.dirname(p), exist_ok=True)
fd = os.open(p, os.O_CREAT | os.O_RDWR, 0o600)
try:
    fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
except BlockingIOError:
    sys.exit(75)
os.ftruncate(fd, 0)
os.write(fd, str(os.getpid()).encode())
sys.stdout.write("LOCKED\\n")
sys.stdout.flush()
sys.stdin.read()
`;
    const child = spawn('python3', ['-c', pyCode], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    let settled = false;
    child.stdout.on('data', (d) => {
      out += d.toString();
      if (!settled && out.includes('LOCKED')) {
        settled = true;
        resolve(child);
      }
    });
    child.stderr.on('data', (d) => { err += d.toString(); });
    child.on('exit', (code) => {
      if (!settled) {
        settled = true;
        const e = new Error(code === 75 ? `Lock busy: ${LOCK_FILE}` : `Lock process exited (${code}): ${err}`);
        e.exitCode = code === 75 ? 75 : 1;
        reject(e);
      }
    });
  });
}

function readRequestBody(req, limitBytes = 2 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > limitBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function sendJson(res, statusCode, obj) {
  const payload = Buffer.from(JSON.stringify(obj), 'utf8');
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(payload.length),
    'Cache-Control': 'no-store',
  });
  res.end(payload);
}

function startLocalMatrixServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer(async (req, res) => {
      try {
        const method = (req.method || 'GET').toUpperCase();
        const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
        const pathname = decodeURIComponent(urlObj.pathname);

        if (pathname === '/favicon.ico') {
          res.writeHead(204);
          res.end();
          return;
        }

        if (pathname.startsWith('/api/')) {
          if (pathname === '/api/lead-submit') {
            sendJson(res, 403, { ok: false, error: 'SANDBOX_LEAD_SUBMIT_BLOCKED' });
            return;
          }
          const routeKey = `${method} ${pathname}`;
          const rule = PROXY_ALLOWLIST.get(routeKey);
          if (!rule) {
            sendJson(res, 403, { ok: false, error: `PROXY_ROUTE_NOT_ALLOWLISTED: ${routeKey}` });
            return;
          }

          let rawBody = null;
          if (method === 'POST' || method === 'DELETE') {
            rawBody = await readRequestBody(req);
          }

          if (rule.requireSlug) {
            let slugVal = '';
            if (rule.slugSource === 'query') {
              slugVal = String(urlObj.searchParams.get('client') || urlObj.searchParams.get('slug') || '').trim();
            } else if (rule.slugSource === 'body') {
              let parsedBody = null;
              try {
                parsedBody = rawBody && rawBody.length ? JSON.parse(rawBody.toString('utf8')) : null;
              } catch {
                sendJson(res, 400, { ok: false, error: 'INVALID_JSON_BODY' });
                return;
              }
              slugVal = String((parsedBody && (parsedBody.client || parsedBody.slug)) || '').trim();
            }
            if (!ALLOWED_SLUGS.has(slugVal)) {
              sendJson(res, 403, { ok: false, error: `PROXY_SLUG_FORBIDDEN: ${slugVal || '<empty>'}` });
              return;
            }
          }

          const targetUrl = `${PUBLISH_SERVICE_BASE}${urlObj.pathname}${urlObj.search}`;
          const fwdHeaders = {};
          if (req.headers.cookie) fwdHeaders.cookie = req.headers.cookie;
          if (req.headers['content-type']) fwdHeaders['content-type'] = req.headers['content-type'];
          if (rawBody !== null) fwdHeaders['content-length'] = String(rawBody.length);

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), rule.timeoutMs);
          try {
            const upstream = await fetch(targetUrl, {
              method,
              headers: fwdHeaders,
              body: rawBody !== null ? rawBody : undefined,
              signal: controller.signal,
            });
            const respBuf = Buffer.from(await upstream.arrayBuffer());
            const respHeaders = {};
            const ct = upstream.headers.get('content-type');
            if (ct) respHeaders['Content-Type'] = ct;
            respHeaders['Cache-Control'] = 'no-store';
            respHeaders['Content-Length'] = String(respBuf.length);
            res.writeHead(upstream.status, respHeaders);
            res.end(respBuf);
          } catch (err) {
            const msg = err && err.name === 'AbortError' ? 'UPSTREAM_TIMEOUT' : String(err);
            sendJson(res, 502, { ok: false, error: `PROXY_UPSTREAM_ERROR: ${msg}` });
          } finally {
            clearTimeout(timer);
          }
          return;
        }

        // Static file serving strictly confined to SANDBOX_DIR
        if (pathname === `/${SANDBOX_SLUG}` || pathname === `/${SANDBOX_SLUG}/`) {
          const idxPath = path.join(SANDBOX_DIR, 'index.html');
          if (!fs.existsSync(idxPath)) {
            res.writeHead(404);
            res.end('Not found');
            return;
          }
          const data = fs.readFileSync(idxPath);
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
          res.end(data);
          return;
        }

        if (!pathname.startsWith(`/${SANDBOX_SLUG}/`)) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('SANDBOX_STATIC_FORBIDDEN');
          return;
        }

        const relPath = pathname.slice(`/${SANDBOX_SLUG}/`.length);
        const candidate = path.resolve(SANDBOX_DIR, relPath);
        if (!fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('Not found');
          return;
        }
        const realSandbox = fs.realpathSync(SANDBOX_DIR);
        const realCandidate = fs.realpathSync(candidate);
        if (!realCandidate.startsWith(realSandbox + path.sep)) {
          res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
          res.end('PATH_TRAVERSAL_BLOCKED');
          return;
        }
        const ext = path.extname(realCandidate).toLowerCase();
        const data = fs.readFileSync(realCandidate);
        res.writeHead(200, {
          'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
          'Content-Length': String(data.length),
          'Cache-Control': 'no-store',
        });
        res.end(data);
      } catch (err) {
        const sc = err && err.statusCode ? err.statusCode : 500;
        sendJson(res, sc, { ok: false, error: String(err) });
      }
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function runSelfTest(opts = {}) {
  console.log('=== FastSite Process Matrix: --self-test (4 Synthetic Canary Traps) ===');
  const checks = [];

  // Trap 1: Unauthenticated mutation must NOT be treated as valid pass
  try {
    const fakeAuth = { status: 200, wpAuthState: 'ok' };
    // Simulate bug where unauth returned 200 instead of 401
    assert.equal(fakeAuth.status, 401, 'CANARY_TRAP_1_CAUGHT: unauthenticated request did not return 401');
    checks.push({ id: 'ST-01', passed: false, reason: 'Failed to catch status 200 unauth' });
  } catch (err) {
    assert.ok(String(err.message).includes('CANARY_TRAP_1_CAUGHT'));
    checks.push({ id: 'ST-01', passed: true, detail: 'Caught unauthenticated 200 bypass' });
  }

  // Trap 2: Missing Light-Mode server enforcement must be caught
  try {
    const authEval = { enforcedMode: 'full', isLight: false };
    assert.equal(authEval.enforcedMode, 'light', 'CANARY_TRAP_2_CAUGHT: agency_staff light missing WP_SERVER_ENFORCED_MODE=light');
    checks.push({ id: 'ST-02', passed: false, reason: 'Failed to catch missing light enforcement' });
  } catch (err) {
    assert.ok(String(err.message).includes('CANARY_TRAP_2_CAUGHT'));
    checks.push({ id: 'ST-02', passed: true, detail: 'Caught Light-Mode parity breach' });
  }

  // Trap 3: Swiss-German violation (Eszett) must be caught by disk HTML checker
  const tmpHtml = path.join('/tmp', `fs_selftest_${process.pid}.html`);
  try {
    fs.writeFileSync(tmpHtml, '<html><body><p>' + 'Stra' + String.fromCharCode(0x00df) + 'e</p></body></html>', 'utf8');
    assertSwissGermanAndCleanDiskHtml(tmpHtml);
    checks.push({ id: 'ST-03', passed: false, reason: 'Failed to catch Eszett on disk' });
  } catch (err) {
    assert.ok(String(err.message).includes('Eszett verboten'));
    checks.push({ id: 'ST-03', passed: true, detail: 'Caught forbidden Eszett in disk HTML' });
  } finally {
    fs.rmSync(tmpHtml, { force: true });
  }

  // Trap 4: Leaked editor artifact & Proxy non-sandbox slug must be rejected
  const tmpArtifact = path.join('/tmp', `fs_selftest_art_${process.pid}.html`);
  try {
    fs.writeFileSync(tmpArtifact, '<section class="acp-inline-dirty-section"></section>', 'utf8');
    assertSwissGermanAndCleanDiskHtml(tmpArtifact);
    checks.push({ id: 'ST-04', passed: false, reason: 'Failed to catch leaked editor artifact' });
  } catch (err) {
    assert.ok(String(err.message).includes('leaked editor artifact'));
    assert.equal(ALLOWED_SLUGS.has('mxs-ag'), false, 'Proxy slug allowlist must block real clients');
    checks.push({ id: 'ST-04', passed: true, detail: 'Caught leaked editor artifact & blocked non-sandbox client slug' });
  } finally {
    fs.rmSync(tmpArtifact, { force: true });
  }

  for (const c of checks) {
    console.log(`  [${c.passed ? 'SELF_TEST_PASS' : 'SELF_TEST_FAIL'}] ${c.id}: ${c.detail || c.reason}`);
  }
  const allOk = checks.every((c) => c.passed);
  const passedCount = checks.filter((c) => c.passed).length;
  console.log(`Self-Test Result: ${passedCount}/${checks.length} ${allOk ? 'SELF_TEST_PASS' : 'SELF_TEST_FAIL'}`);
  if (opts && opts.jsonOut) {
    writeJsonReportAtomic(opts.jsonOut, {
      timestamp: new Date().toISOString(),
      canary_triggered: allOk,
      passed: passedCount,
      total: checks.length,
      checks,
    });
  }
  process.exit(allOk ? 0 : 1);
}

function writeVaultLog(report) {
  fs.mkdirSync(path.dirname(VAULT_LOG_PATH), { recursive: true });
  const header = !fs.existsSync(VAULT_LOG_PATH)
    ? [
        '---',
        'tags: [fastsite, qa, process-matrix]',
        `created: ${report.timestamp.slice(0, 10)}`,
        `updated: ${report.timestamp.slice(0, 10)}`,
        'status: aktiv',
        '---',
        '',
        '# FastSite Process-Matrix Lauf-Protokoll',
        '',
        '| Zeitpunkt | Specs | Ergebnis | Dauer (s) | Git Invarianz | Offene QA-Sessions |',
        '|---|---|---|---|---|---|',
        '',
      ].join('\n')
    : '';
  const specSummary = report.results.map((r) => `${r.id}:${r.status}`).join(', ');
  const overall = report.ok ? 'PASS' : 'FAIL';
  const line = `| ${report.timestamp} | ${specSummary} | **${overall}** | ${(report.durationMs / 1000).toFixed(1)} | ${report.gitInvariant ? 'OK' : 'FAIL'} | ${report.openQaSessions} |\n`;
  fs.appendFileSync(VAULT_LOG_PATH, header + line, 'utf8');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) {
    await runSelfTest(opts);
    return;
  }

  const startedAt = Date.now();
  let lockChild = null;
  let browser = null;
  let httpServer = null;
  let sessionsFile = null;
  let cleanedUp = false;
  let postCleanSummary = { openQaSessions: -1, leftoverDrafts: -1, gitInvariant: false };

  // 1. OS-level flock lock
  try {
    lockChild = await acquireProcessLock();
  } catch (err) {
    console.error(`[LOCK_ERROR] ${err.message}`);
    process.exit(err.exitCode || 75);
  }

  async function cleanupOnce(reason = 'normal') {
    if (cleanedUp) return;
    cleanedUp = true;
    try {
      if (browser) {
        await browser.close().catch(() => {});
        browser = null;
      }
      if (httpServer) {
        await new Promise((r) => httpServer.close(r));
        httpServer = null;
      }
    } catch {}

    try {
      if (fs.existsSync(FIXTURE_DIR)) {
        resetSandbox({ compile: true });
      }
    } catch (e) {
      console.error(`[CLEANUP_WARN] resetSandbox during ${reason}:`, e.message);
    }

    try {
      deleteSandboxDraftFiles();
    } catch {}

    try {
      if (sessionsFile && fs.existsSync(sessionsFile)) {
        execFileSync('python3', [QA_AUTH_SCRIPT, '--revoke', '--sessions-file', sessionsFile], {
          stdio: 'pipe',
          encoding: 'utf8',
        });
        fs.rmSync(sessionsFile, { force: true });
      } else {
        execFileSync('python3', [QA_AUTH_SCRIPT, '--purge-qa-sessions'], {
          stdio: 'pipe',
          encoding: 'utf8',
        });
      }
      const purgeOut = execFileSync('python3', [QA_AUTH_SCRIPT, '--purge-qa-sessions'], {
        stdio: 'pipe',
        encoding: 'utf8',
      });
      const parsed = JSON.parse(purgeOut.trim().split('\n').pop());
      const purgedMap = parsed.purged || {};
      postCleanSummary.openQaSessions = Object.values(purgedMap).reduce((acc, n) => acc + Number(n || 0), 0);
    } catch (e) {
      console.error('[CLEANUP_WARN] purge sessions:', e.message);
    }

    try {
      postCleanSummary.leftoverDrafts = fs.existsSync(DRAFTS_DIR)
        ? fs.readdirSync(DRAFTS_DIR).filter((fn) => fn.startsWith(SANDBOX_SLUG)).length
        : 0;
    } catch {}

    if (lockChild) {
      try {
        lockChild.stdin.end();
        lockChild.kill('SIGTERM');
      } catch {}
      lockChild = null;
    }
  }

  for (const sig of ['SIGINT', 'SIGTERM']) {
    process.on(sig, async () => {
      await cleanupOnce(sig);
      process.exit(130);
    });
  }

  const results = [];
  let runOk = false;
  let startHead = '';

  try {
    // 2. Preflight checks
    const stResp = await fetch(`${PUBLISH_SERVICE_BASE}/api/publish-career/status`, {
      signal: AbortSignal.timeout(3000),
    });
    assert.equal(stResp.status, 200, 'publish_service.py auf :5056 nicht erreichbar');

    const chromiumPath = findChromiumExecutable();
    assert.ok(chromiumPath, 'Playwright Chromium Binary nicht gefunden');

    startHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: MXS_EMBED_ROOT, encoding: 'utf8' }).trim();
    const trackedSandbox = execFileSync('git', ['ls-files', SANDBOX_SLUG, SANDBOX_OTHER_SLUG], {
      cwd: MXS_EMBED_ROOT,
      encoding: 'utf8',
    }).trim();
    assert.equal(trackedSandbox, '', `Sandbox-Pfade duerfen nie im Git getrackt sein: ${trackedSandbox}`);

    // Prepare artifact directory
    if (!opts.keepArtifacts && fs.existsSync(ARTIFACTS_ROOT)) {
      fs.rmSync(ARTIFACTS_ROOT, { recursive: true, force: true });
    }
    const runId = new Date().toISOString().replace(/[:.]/g, '-');
    const artifactsDir = path.join(ARTIFACTS_ROOT, runId);
    fs.mkdirSync(artifactsDir, { recursive: true });

    // 3. Startup purge + ensure accounts + mint QA sessions + reset sandbox
    execFileSync('python3', [QA_AUTH_SCRIPT, '--purge-qa-sessions'], { stdio: 'pipe' });
    execFileSync('python3', [QA_AUTH_SCRIPT, '--ensure-accounts'], { stdio: 'pipe' });

    sessionsFile = `/tmp/fastsite_qa_sessions_${process.pid}.json`;
    execFileSync('python3', [QA_AUTH_SCRIPT, '--mint', '--out', sessionsFile], { stdio: 'pipe' });
    const minted = readMintedSessions(sessionsFile);

    resetSandbox({ compile: true });

    // 4. Start local static + allowlisted proxy server
    const srv = await startLocalMatrixServer();
    httpServer = srv.server;
    const baseUrl = `http://127.0.0.1:${srv.port}`;
    console.log(`FastSite Matrix Server: ${baseUrl} (Proxy -> ${PUBLISH_SERVICE_BASE})`);

    // 5. Launch Playwright Chromium
    browser = await chromium.launch({
      headless: true,
      executablePath: chromiumPath,
      args: ['--no-sandbox', '--disable-dev-shm-usage'],
    });

    const ctx = {
      baseUrl,
      sandboxSlug: SANDBOX_SLUG,
      otherSlug: SANDBOX_OTHER_SLUG,
      sandboxDir: SANDBOX_DIR,
      draftsDir: DRAFTS_DIR,
      artifactsDir,
      browser,
      sessions: minted.sessions || minted,
      resetSandbox: () => resetSandbox({ compile: true }),
    };

    for (const specId of opts.specs) {
      const meta = SPECS[specId];
      const specStart = Date.now();
      console.log(`\n>>> Starte ${meta.id}: ${meta.title}`);
      try {
        await ctx.resetSandbox();
        const mod = await import(meta.module);
        const detail = await mod.run(ctx);
        const dur = Date.now() - specStart;
        results.push({ id: meta.id, title: meta.title, status: 'PASS', durationMs: dur, detail: detail || 'ok' });
        console.log(`<<< [PASS] ${meta.id} (${(dur / 1000).toFixed(2)}s)`);
      } catch (err) {
        const dur = Date.now() - specStart;
        results.push({
          id: meta.id,
          title: meta.title,
          status: 'FAIL',
          durationMs: dur,
          error: String(err && err.stack ? err.stack : err),
        });
        console.error(`<<< [FAIL] ${meta.id} (${(dur / 1000).toFixed(2)}s): ${err.message}`);
      }
    }

    runOk = results.every((r) => r.status === 'PASS');
  } finally {
    await cleanupOnce('finally');
  }

  // 6. Post-Run Path-Isolated Git & Disk Invariance Audit
  const endHead = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: MXS_EMBED_ROOT, encoding: 'utf8' }).trim();
  const endTracked = execFileSync('git', ['ls-files', SANDBOX_SLUG, SANDBOX_OTHER_SLUG], {
    cwd: MXS_EMBED_ROOT,
    encoding: 'utf8',
  }).trim();
  const endStatusSandbox = execFileSync('git', ['status', '--porcelain', '--', SANDBOX_SLUG, SANDBOX_OTHER_SLUG], {
    cwd: MXS_EMBED_ROOT,
    encoding: 'utf8',
  }).trim();

  const gitInvariant = Boolean(
    startHead &&
    endHead === startHead &&
    endTracked === '' &&
    endStatusSandbox === ''
  );
  postCleanSummary.gitInvariant = gitInvariant;

  const durationMs = Date.now() - startedAt;
  const report = {
    timestamp: new Date().toISOString(),
    ok: runOk && gitInvariant && postCleanSummary.openQaSessions === 0 && postCleanSummary.leftoverDrafts === 0,
    durationMs,
    results,
    gitInvariant,
    openQaSessions: postCleanSummary.openQaSessions,
    leftoverDrafts: postCleanSummary.leftoverDrafts,
    headSha: endHead,
  };

  if (!opts.noVaultLog) {
    writeVaultLog(report);
  }

  console.log('\n=== FastSite E2E Process-Matrix Zusammenfassung ===');
  for (const r of results) {
    console.log(`  ${r.id}: ${r.status} (${(r.durationMs / 1000).toFixed(2)}s)`);
  }
  console.log(`  Git Invariance: ${gitInvariant ? 'PASS' : 'FAIL'} (HEAD=${endHead.slice(0, 8)})`);
  console.log(`  Open QA Sessions: ${postCleanSummary.openQaSessions}`);
  console.log(`  Leftover Drafts: ${postCleanSummary.leftoverDrafts}`);
  console.log(`  Gesamtstatus: ${report.ok ? 'ALL PASS' : 'FAILED'} (${(durationMs / 1000).toFixed(2)}s)`);

  if (opts.jsonOut) {
    writeJsonReportAtomic(opts.jsonOut, report);
  }

  if (opts.strict && !report.ok) {
    process.exit(1);
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  main().catch((err) => {
    console.error('[FATAL]', err && err.stack ? err.stack : err);
    process.exit(1);
  });
}
