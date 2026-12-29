import assert from 'node:assert/strict';
import { onRequest } from '../../functions/_middleware.js';

function makeEnv(assetsMap) {
  return {
    ASSETS: {
      fetch: async (req) => {
        const u = new URL(req.url);
        const key = u.pathname;
        const entry = assetsMap[key];
        if (!entry) return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain' } });
        if (entry.redirect) {
          return new Response(null, { status: entry.status || 308, headers: { location: entry.redirect } });
        }
        return new Response(req.method === 'HEAD' ? null : entry.body, {
          status: entry.status || 200,
          headers: { 'Content-Type': entry.ct || 'text/html; charset=utf-8' }
        });
      }
    }
  };
}

const origFetch = globalThis.fetch;
let authMode = 'deny';
globalThis.fetch = async (url, opts) => {
  const s = String(url);
  if (s.includes('/auth/edge-check')) {
    if (authMode === 'allow') {
      return new Response(JSON.stringify({ ok: true, allowed: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ ok: false }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  return origFetch(url, opts);
};

const baseAssets = {
  '/preview-her11/index.html': { body: '<html><head><title>HER11</title></head><body>OK</body></html>' },
  '/preview-her11/': { body: '<html><head><title>HER11</title></head><body>OK</body></html>' },
  '/preview-her11/mach-mit.html': { body: '<html><head><meta name="wp-page-hidden" content="true"><title>Hidden</title></head><body>Secret</body></html>' },
  '/preview-her11/mach-mit': { redirect: '/preview-her11/mach-mit.html', status: 308 },
  '/preview-her11/hidden-pages.json': { body: JSON.stringify({ hidden_pages: ['mach-mit.html'] }), ct: 'application/json' },
  '/preview-her11/only-json.html': { body: '<html><head><title>OnlyJson</title></head><body>JSON hidden</body></html>' },
  '/preview-her11/404.html': { body: '<html><head><title>404</title></head><body>Not found</body></html>' },
  '/404.html': { body: '<html><head><title>404</title></head><body>Root 404</body></html>' },
  '/cotra/index.html': { body: '<html><head><title>Cotra</title></head><body>OK</body></html>' },
  '/cotra/hidden-pages.json': { body: JSON.stringify({ hidden_pages: ['secret.html'] }), ct: 'application/json' },
  '/cotra/secret.html': { body: '<html><head><meta name="wp-page-hidden" content="true"><title>Hidden</title></head><body>No</body></html>' },
  '/cotra/404.html': { body: '<html><head><title>404</title></head><body>Cotra 404</body></html>' },
};

async function call(urlStr, method = 'GET', assets = baseAssets, cookie = '') {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  const req = new Request(urlStr, { method, headers });
  return onRequest({ request: req, env: makeEnv(assets), next: async () => new Response('next', { status: 200 }) });
}

try {
  // 1. vorschau.fastsite.ch handler: anon GET & HEAD -> 404
  authMode = 'deny';
  assert.equal((await call('https://vorschau.fastsite.ch/her11/mach-mit.html', 'GET')).status, 404);
  assert.equal((await call('https://vorschau.fastsite.ch/her11/mach-mit.html', 'HEAD')).status, 404);
  assert.equal((await call('https://vorschau.fastsite.ch/her11/mach-mit', 'GET')).status, 404);
  assert.equal((await call('https://vorschau.fastsite.ch/her11/hidden-pages.json', 'GET')).status, 404);
  assert.equal((await call('https://vorschau.fastsite.ch/her11/index.html', 'GET')).status, 200);

  // 2. vorschau.fastsite.ch handler: authenticated FastSite session -> 200 + noindex + no-store
  authMode = 'allow';
  const authRes = await call('https://vorschau.fastsite.ch/her11/mach-mit.html', 'GET', baseAssets, 'wp_session=fake');
  assert.equal(authRes.status, 200);
  assert.match(authRes.headers.get('x-robots-tag') || '', /noindex/i);
  assert.match(authRes.headers.get('cache-control') || '', /no-store/i);

  // 3. webpilot.magnet-xs.ch handler: anon -> 404, hidden-pages.json -> 404, auth -> 200 noindex
  authMode = 'deny';
  assert.equal((await call('https://webpilot.magnet-xs.ch/preview-her11/mach-mit.html', 'GET')).status, 404);
  assert.equal((await call('https://webpilot.magnet-xs.ch/preview-her11/mach-mit.html', 'HEAD')).status, 404);
  assert.equal((await call('https://webpilot.magnet-xs.ch/preview-her11/hidden-pages.json', 'GET')).status, 404);
  authMode = 'allow';
  const wpAuth = await call('https://webpilot.magnet-xs.ch/preview-her11/mach-mit.html', 'GET', baseAssets, 'wp_session=fake');
  assert.equal(wpAuth.status, 200);
  assert.match(wpAuth.headers.get('x-robots-tag') || '', /noindex/i);

  // 4. Fail-closed on corrupt hidden-pages.json (even when HTML has no meta!)
  authMode = 'deny';
  const corruptAssets = {
    ...baseAssets,
    '/preview-her11/hidden-pages.json': { body: '{BROKEN JSON', ct: 'application/json' },
  };
  assert.equal((await call('https://vorschau.fastsite.ch/her11/only-json.html', 'GET', corruptAssets)).status, 404);

  // 5. Hidden only via hidden-pages.json (without meta tag) -> 404
  const jsonOnlyAssets = {
    ...baseAssets,
    '/preview-her11/hidden-pages.json': { body: JSON.stringify({ hidden_pages: ['only-json.html'] }), ct: 'application/json' },
  };
  assert.equal((await call('https://vorschau.fastsite.ch/her11/only-json.html', 'GET', jsonOnlyAssets)).status, 404);

  // 6. Custom live domain (1b-client): even WITH valid session cookie, hidden page returns 404!
  authMode = 'allow';
  assert.equal((await call('https://her11.ch/mach-mit.html', 'GET', baseAssets, 'wp_session=fake')).status, 404);
  assert.equal((await call('https://her11.ch/mach-mit.html', 'HEAD', baseAssets, 'wp_session=fake')).status, 404);
  assert.equal((await call('https://her11.ch/hidden-pages.json', 'GET', baseAssets)).status, 404);
  assert.equal((await call('https://her11.ch/', 'GET', baseAssets)).status, 200);

  console.log('M6_MIDDLEWARE_HIDDEN_PAGES_ALL_PASS');
} finally {
  globalThis.fetch = origFetch;
}
