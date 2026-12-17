import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  resolveSlugFolder,
  normalizeAudioMime,
  isOriginAllowed,
  extractJsonObject,
  normalizeAdvisorResponse,
  signAdvisorToken,
  verifyAdvisorToken,
  sanitizeLinkUrl,
  onRequest
} from '../../functions/api/site-assistant.js';
import { buildBeraterCspHeader } from '../../functions/berater/[[slug]].js';

const REPO = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');

// 1. ALLOWED_SLUGS & Anti-Path-Traversal
assert.deepEqual(resolveSlugFolder('bucher-holzbau'), { slug: 'bucher-holzbau', folder: 'preview-bucher-holzbau' });
assert.deepEqual(resolveSlugFolder('berater-demo'), { slug: 'berater-demo', folder: 'preview-bucher-holzbau' });
assert.equal(resolveSlugFolder('../etc/passwd'), null);
assert.equal(resolveSlugFolder('unknown-client'), null);
assert.equal(resolveSlugFolder(''), null);

// 2. Audio MIME Normalization
assert.equal(normalizeAudioMime('audio/webm;codecs=opus'), 'audio/webm');
assert.equal(normalizeAudioMime('audio/mp4'), 'audio/mp4');
assert.equal(normalizeAudioMime('audio/ogg; codecs=opus'), 'audio/ogg');
assert.equal(normalizeAudioMime('text/html'), null);

// 3. Origin Allowlist
assert.equal(isOriginAllowed('https://fastsite.ch'), true);
assert.equal(isOriginAllowed('https://vorschau.fastsite.ch'), true);
assert.equal(isOriginAllowed('https://evil.example.com'), false);
assert.equal(isOriginAllowed('https://kunde.ch', ['https://kunde.ch']), true);

// 4. Defensive JSON Parser & Fallback
assert.deepEqual(extractJsonObject('```json\n{"antwort":"Hallo"}\n```'), { antwort: 'Hallo' });
assert.deepEqual(extractJsonObject('Prefix {"antwort":"Test","confidence":"high"} Suffix'), { antwort: 'Test', confidence: 'high' });
assert.equal(extractJsonObject('kein json hier'), null);

const fallbackRes = normalizeAdvisorResponse(null, 'Rohtext mit Straße');
assert.equal(fallbackRes.ok, true);
assert.equal(fallbackRes.confidence, 'low');
assert.equal(fallbackRes.handoff_trigger, true);
assert.equal(fallbackRes.antwort.includes('\u00df'), false);
assert.equal(fallbackRes.antwort.includes('Strasse'), true);

// 5. Link Sanitization
assert.equal(sanitizeLinkUrl('/bucher-holzbau/kontakt.html'), '/bucher-holzbau/kontakt.html');
assert.equal(sanitizeLinkUrl('https://fastsite.ch/ki-berater'), 'https://fastsite.ch/ki-berater');
assert.equal(sanitizeLinkUrl('javascript:alert(1)'), null);
assert.equal(sanitizeLinkUrl('//evil.com'), null);

// 6. HMAC Token Roundtrip
const tok = await signAdvisorToken('test-secret-123', 'bucher-holzbau', 1700000000);
assert.equal(await verifyAdvisorToken('test-secret-123', 'bucher-holzbau', tok, 1700000100), true);
assert.equal(await verifyAdvisorToken('test-secret-123', 'other-slug', tok, 1700000100), false);
assert.equal(await verifyAdvisorToken('test-secret-123', 'bucher-holzbau', tok, 1700090000), false);

// 7. CSP frame-ancestors
const csp = buildBeraterCspHeader(['https://kunde.ch']);
assert.ok(csp.includes("frame-ancestors 'self' https://vorschau.fastsite.ch https://fastsite.ch https://kunde.ch"));

// 8. Static Hygiene: 0 Lookbehinds in new JS, 0 Eszett (\u00df) and 0 Em-Dash (\u2014 except .—)
const filesToScan = [
  'functions/api/site-assistant.js',
  'functions/berater/[[slug]].js',
  'webpilot/lib/wp-ai-advisor.js',
  'webpilot/lib/wp-ai-advisor-embed.js',
  'webpilot/lib/wp-ai-advisor.css',
  'webpilot/ki-berater.html',
  'preview-bucher-holzbau/index.html',
  'preview-bucher-holzbau/leistungen.html',
  'preview-bucher-holzbau/kontakt.html',
  'preview-bucher-holzbau/404.html',
  'preview-bucher-holzbau/site-knowledge.json'
];

for (const rel of filesToScan) {
  const txt = fs.readFileSync(path.join(REPO, rel), 'utf8');
  assert.equal(txt.includes('\u00df'), false, `Eszett found in ${rel}`);
  // Check em-dash not preceded by '.'
  for (let i = 0; i < txt.length; i += 1) {
    if (txt[i] === '\u2014' && txt[i - 1] !== '.') {
      assert.fail(`Forbidden Em-Dash found in ${rel} at index ${i}`);
    }
  }
  if (rel.endsWith('.js')) {
    assert.equal(txt.includes('(?<='), false, `Lookbehind (?<= found in ${rel}`);
    assert.equal(txt.includes('(?<!'), false, `Lookbehind (?<! found in ${rel}`);
  }
}


// 9. onRequest mode=chat end-to-end mock test (no crash, structured JSON)
const kbJson = fs.readFileSync(path.join(REPO, 'preview-bucher-holzbau/site-knowledge.json'), 'utf8');
const mockEnv = {
  GEMINI_API_KEY: 'mock-key',
  ADVISOR_HMAC_SECRET: 'mock-hmac-secret',
  ASSETS: {
    async fetch() {
      return new Response(kbJson, { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  }
};
const origFetch = globalThis.fetch;
globalThis.fetch = async () => new Response(JSON.stringify({
  candidates: [{
    content: {
      parts: [{
        text: JSON.stringify({
          antwort: 'Eine Dachsanierung kostet ca. CHF 35000 bis 65000.',
          kontakt: { name: 'Sandra Meier', role: 'Projektleiterin', phone: '+41 62 000 01 20', email: 'dach@bucher-holzbau-muster.ch' },
          referenzen: [],
          links: [{ label: 'Leistungen', url: '/bucher-holzbau/leistungen.html' }],
          handoff_trigger: false,
          confidence: 'high'
        })
      }]
    }
  }]
}), { status: 200, headers: { 'Content-Type': 'application/json' } });

try {
  const validTok = await signAdvisorToken('mock-hmac-secret', 'berater-demo');
  const req = new Request('https://vorschau.fastsite.ch/api/site-assistant?slug=berater-demo', {
    method: 'POST',
    headers: {
      'Origin': 'https://fastsite.ch',
      'Content-Type': 'application/json',
      'X-Advisor-Token': validTok
    },
    body: JSON.stringify({
      mode: 'chat',
      slug: 'berater-demo',
      messages: [{ role: 'user', text: 'Was kostet eine Dachsanierung?' }]
    })
  });
  const res = await onRequest({ request: req, env: mockEnv });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.confidence, 'high');
  assert.equal(data.kontakt.name, 'Sandra Meier');
} finally {
  globalThis.fetch = origFetch;
}

console.log('ALL_AI_ADVISOR_UNIT_TESTS_PASSED');
