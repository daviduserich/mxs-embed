import assert from 'node:assert/strict';
import { onRequest } from '../../functions/_middleware.js';

const origFetch = globalThis.fetch;
const edgeCheckCalls = [];

globalThis.fetch = async (input, init) => {
  const urlStr = typeof input === 'string' ? input : input.url;
  if (urlStr.includes('/api/publish-career/auth/edge-check')) {
    const u = new URL(urlStr);
    edgeCheckCalls.push({
      scope: u.searchParams.get('scope'),
      site: u.searchParams.get('site'),
      xfh: init?.headers?.['X-Forwarded-Host'] || '',
      cookie: init?.headers?.['Cookie'] || ''
    });
    if ((init?.headers?.['Cookie'] || '').includes('wp_session=valid_aal2')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if ((init?.headers?.['Cookie'] || '').includes('wp_session=forbidden_aal2')) {
      return new Response(JSON.stringify({ ok: false, email: 'test+je-mi@example.com' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', 'X-WebPilot-Email': 'test+je-mi@example.com', 'X-WebPilot-Role': 'agency_owner' }
      });
    }
    return new Response(JSON.stringify({ ok: false }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  return new Response('unexpected fetch ' + urlStr, { status: 500 });
};

function makeCtx(urlStr, opts = {}) {
  const req = new Request(urlStr, {
    method: opts.method || 'GET',
    headers: opts.headers || {}
  });
  return {
    request: req,
    env: {
      ASSETS: {
        fetch: async (assetReq) => {
          const au = new URL(assetReq.url || assetReq);
          const p = au.pathname;
          if (p.endsWith('.json') || p.endsWith('.png')) {
            return new Response('asset:' + p, { status: 200, headers: { 'Content-Type': p.endsWith('.png') ? 'image/png' : 'application/json' } });
          }
          if (p === '/login/' || p === '/login/index.html') {
            return new Response('<html>login</html>', { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          }
          if (p.includes('/404.html')) {
            return new Response('<html>404</html>', { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
          }
          return new Response('<html>ok:' + p + '</html>', {
            status: 200,
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
              'ETag': '"abc123"',
              'Link': '<https://example.com/llms.txt>; rel="describedby"'
            }
          });
        }
      }
    },
    next: async () => new Response('next', { status: 200 }),
    waitUntil: () => {}
  };
}

try {
  // 1. studio.fastsite.ch/ -> 302 /login/ + noindex
  let r = await onRequest(makeCtx('https://studio.fastsite.ch/'));
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), 'https://studio.fastsite.ch/login/');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(r.headers.get('cache-control') || '', /no-store/);

  // 2. /robots.txt -> 200 Disallow: /
  r = await onRequest(makeCtx('https://studio.fastsite.ch/robots.txt'));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(await r.text(), /Disallow:\s*\//);

  // 3. /login/ -> 200 (no redirect loop!) + noindex + no-store
  r = await onRequest(makeCtx('https://studio.fastsite.ch/login/'));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(r.headers.get('cache-control') || '', /no-store/);
  assert.equal(r.headers.get('link'), null);

  // 4. Blocked root tools -> 404 BEFORE ads-review guard
  for (const bp of ['/ads-review', '/ads-review/', '/ads-review/foo', '/webpilot/', '/mxs-talent/', '/partner-jobs/']) {
    r = await onRequest(makeCtx('https://studio.fastsite.ch' + bp));
    assert.equal(r.status, 404, 'Expected 404 for ' + bp);
    assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow', 'Missing noindex on ' + bp);
  }

  // 5. Dual-variant cockpit auth checks preview-autohauser!
  edgeCheckCalls.length = 0;
  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser/cockpit'));
  assert.equal(r.status, 302);
  assert.match(r.headers.get('location') || '', /^https:\/\/studio\.fastsite\.ch\/login\?next=/);
  assert.equal(edgeCheckCalls[0]?.site, 'preview-autohauser', 'Expected dual-variant auth against preview-autohauser');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');

  // 6. Unauth client page & client static asset -> 302 /login (NO asset exemption!)
  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser-vollversion/'));
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');

  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser-vollversion/assets/logo.png'));
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');

  // 7. Meta / SEO files under client slug -> 404
  for (const mp of ['/autohauser-vollversion/company.json', '/autohauser-vollversion/sitemap.xml', '/autohauser-vollversion/llms.txt', '/autohauser-vollversion/robots.txt']) {
    r = await onRequest(makeCtx('https://studio.fastsite.ch' + mp));
    assert.equal(r.status, 404, 'Expected 404 for ' + mp);
    assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  }

  // 8. Authenticated studio request -> clean URL (no -vollversion redirect!), serves preview-autohauser
  const authHdr = { Cookie: 'wp_session=valid_aal2' };
  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser/cockpit', { headers: authHdr }));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /ok:\/preview-autohauser\/cockpit\.html/);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(r.headers.get('link'), null);
  assert.equal(r.headers.get('etag'), null);

  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser/', { headers: authHdr }));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /ok:\/preview-autohauser\//);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(r.headers.get('link'), null);

  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser-v2/cockpit', { headers: authHdr }));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /ok:\/preview-autohauser-v2\/cockpit\.html/);

  // 8b. Old -vollversion cockpit link -> 302 to clean /autohauser/cockpit (after auth!)
  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser-vollversion/cockpit'));
  assert.equal(r.status, 302);
  assert.match(r.headers.get('location') || '', /^https:\/\/studio\.fastsite\.ch\/login\?next=/);

  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser-vollversion/cockpit', { headers: authHdr }));
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), 'https://studio.fastsite.ch/autohauser/cockpit');
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');

  // 8c. 403 card shows X-WebPilot-Email, proper 'für', and ?switch=1&next=
  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser/cockpit', { headers: { Cookie: 'wp_session=forbidden_aal2' } }));
  assert.equal(r.status, 403);
  const body403 = await r.text();
  assert.match(body403, /test\+je-mi@example\.com/);
  assert.match(body403, /für diese Website/);
  assert.doesNotMatch(body403, /fuer diese Website/);
  assert.match(body403, /\/login\?switch=1&amp;next=%2Fautohauser%2Fcockpit/);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');

  // 9. Exact host match: evil-studio.fastsite.ch does NOT trigger studio.fastsite.ch Disallow block
  r = await onRequest(makeCtx('https://evil-studio.fastsite.ch/robots.txt'));
  assert.equal(r.headers.get('x-robots-tag'), null);

  // 10. Regression: fastsite.ch/login -> 404; vorschau.fastsite.ch/autohauser-v2/ -> 200
  r = await onRequest(makeCtx('https://fastsite.ch/login'));
  assert.equal(r.status, 404);
  r = await onRequest(makeCtx('https://vorschau.fastsite.ch/autohauser-v2/'));
  assert.equal(r.status, 200);
  // Regression: vorschau.fastsite.ch/autohauser/ stays preview-autohauser-v2 and /cockpit redirects to -vollversion
  r = await onRequest(makeCtx('https://vorschau.fastsite.ch/autohauser/'));
  assert.equal(r.status, 200);
  assert.match(await r.text(), /ok:\/preview-autohauser-v2\//);
  r = await onRequest(makeCtx('https://vorschau.fastsite.ch/autohauser/cockpit', { headers: authHdr }));
  assert.equal(r.status, 302);
  assert.equal(r.headers.get('location'), 'https://vorschau.fastsite.ch/autohauser-vollversion/cockpit');

  // 11. FastSite /favicon.ico returns 200 SVG on studio/vorschau/fastsite.ch (HEAD empty)
  r = await onRequest(makeCtx('https://studio.fastsite.ch/favicon.ico'));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type') || '', /image\/svg\+xml/);
  assert.equal(r.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.match(await r.text(), /^<svg/);

  r = await onRequest(makeCtx('https://studio.fastsite.ch/favicon.ico', { method: 'HEAD' }));
  assert.equal(r.status, 200);
  assert.equal(await r.text(), '');

  r = await onRequest(makeCtx('https://vorschau.fastsite.ch/favicon.ico'));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type') || '', /image\/svg\+xml/);

  r = await onRequest(makeCtx('https://fastsite.ch/favicon.ico'));
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type') || '', /image\/svg\+xml/);

  // 403 HTML includes inline FastSite favicon
  r = await onRequest(makeCtx('https://studio.fastsite.ch/autohauser/cockpit', { headers: { Cookie: 'wp_session=forbidden_aal2' } }));
  assert.match(await r.text(), /<link rel="icon" type="image\/svg\+xml"/);

  console.log('TEST_STUDIO_EDGE_ROUTING_ALL_PASS');
} finally {
  globalThis.fetch = origFetch;
}
