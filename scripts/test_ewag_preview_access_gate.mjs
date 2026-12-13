import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LIVE_DOMAINS } from '../functions/lib/live_domains_map.js';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/_middleware.js';
import { HASH_PREVIEW_ROUTES } from '../functions/lib/preview_access_map.js';

const MOCK_EXISTING_ASSETS = new Set([
  '/404.html',
  '/preview-ewagsuhr-original-v2/index.html',
  '/preview-ewagsuhr-original-v2/kontakt.html',
  '/preview-ewagsuhr-original-v2/404.html',
  '/preview-ewagsuhr-original-v2/images/logo.png',
  '/preview-ewagsuhr-original-v2/config.json',
  '/preview-ewagsuhr-original-v2/site.json',
  '/preview-ewagsuhr-modern-v2/index.html',
  '/preview-ewagsuhr-modern-v2/kontakt.html',
  '/preview-ewagsuhr-modern-v2/404.html',
  '/preview-ewagsuhr-modern-v2/images/logo.png',
  '/preview-ewagsuhr-original/index.html',
  '/preview-ewagsuhr-original/referenzen.html',
  '/preview-ewagsuhr-original/404.html',
  '/preview-ewagsuhr-original/images/logo.png',
  '/preview-ewagsuhr-original/demos/slider.html',
  '/preview-ewagsuhr-modern/index.html',
  '/preview-ewagsuhr-modern/referenzen.html',
  '/preview-ewagsuhr-modern/404.html',
  '/preview-ewagsuhr-modern/images/logo.png',
  '/preview-joma-original/index.html',
  '/preview-joma-original/demos/slider.html',
  '/preview-joma-original/404.html',
  '/preview-joma-v2/index.html',
  '/preview-her11/index.html',
  '/mxs-talent/index.html',
  '/webpilot/index.html',
  '/webpilot/404.html',
  '/preview-hochuli-original-v2/index.html',
  '/preview-hochuli-original-v2/kontakt.html',
  '/preview-hochuli-original-v2/404.html',
  '/preview-hochuli-original-v2/images/logo.png',
  '/preview-hochuli-original-v2/config.json',
  '/preview-hochuli-original-v2/site-config.json',
  '/preview-hochuli-modern-v2/index.html',
  '/preview-hochuli-modern-v2/kontakt.html',
  '/preview-hochuli-modern-v2/404.html',
  '/preview-hochuli-modern-v2/images/logo.png',
  '/preview-hochuli-original/index.html',
  '/preview-hochuli-original/holzbaubedachung.html',
  '/preview-hochuli-original/kontakt.html',
  '/preview-hochuli-original/404.html',
  '/preview-hochuli-original/images/logo.png',
  '/preview-hochuli-modern/index.html',
  '/preview-hochuli-modern/holzbaubedachung.html',
  '/preview-hochuli-modern/kontakt.html',
  '/preview-hochuli-modern/404.html',
  '/preview-hochuli-modern/images/logo.png',
  '/preview-hochuli/index.html',
  '/hochuli-zimmermann/index.html',
  '/preview-holz-susi-original/index.html',
  '/preview-holz-susi-original/impressum.html',
  '/preview-holz-susi-original/datenschutz.html',
  '/preview-holz-susi-original/404.html',
  '/preview-holz-susi-original/robots.txt',
  '/preview-holz-susi-original/sitemap.xml',
  '/preview-holz-susi-original/fonts/comfortaa.css',
  '/preview-her11/index.html',
  '/preview-her11/kontakt.html',
  '/preview-her11/lehrbetriebe.html',
  '/preview-her11/404.html',
  '/preview-her11/fonts/her11-fonts.css',
]);

function makeMockAssets() {
  return {
    async fetch(req) {
      const u = new URL(req.url);
      let p = u.pathname;
      if (p.endsWith('/')) p += 'index.html';
      if (!MOCK_EXISTING_ASSETS.has(p)) {
        return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      let ct = 'text/html; charset=utf-8';
      if (p.endsWith('.png')) ct = 'image/png';
      else if (p.endsWith('.json')) ct = 'application/json';
      return new Response(req.method === 'HEAD' ? null : `ASSET:${p}`, {
        status: 200,
        headers: {
          'Content-Type': ct,
          'ETag': '"mock-etag-123"',
          'Cache-Control': 'public, max-age=3600',
        },
      });
    },
  };
}

const origFetch = globalThis.fetch;
globalThis.fetch = async (url, init = {}) => {
  const s = String(url);
  if (s.includes('/api/publish-career/auth/edge-check')) {
    const hdrs = init.headers || {};
    const cookie = hdrs.Cookie || hdrs.cookie || '';
    if (cookie.includes('session=valid_jenny')) {
      return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    if (cookie.includes('session=foreign_agency')) {
      return new Response(JSON.stringify({ ok: false }), { status: 403, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ ok: false }), { status: 401, headers: { 'Content-Type': 'application/json' } });
  }
  return origFetch(url, init);
};

async function runReq(urlStr, { method = 'GET', cookie = '' } = {}) {
  const headers = new Headers();
  if (cookie) headers.set('Cookie', cookie);
  const req = new Request(urlStr, { method, headers });
  return await onRequest({
    request: req,
    env: { ASSETS: makeMockAssets() },
    async next() {
      return new Response('NEXT', { status: 200 });
    },
  });
}

const origV2Hash = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('ewagsuhr-original-v2-'));
const modV2Hash = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('ewagsuhr-modern-v2-'));
const origFullHash = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('ewagsuhr-original-f-'));
const modFullHash = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('ewagsuhr-modern-f-'));
assert(origV2Hash && modV2Hash && origFullHash && modFullHash, 'All 4 EWAG hashes present');

let passed = 0;
function ok(cond, msg) {
  assert(cond, msg);
  passed++;
}

// 1. Hash-v2 positive + UPPERCASE + HEAD + headers
for (const slug of [origV2Hash, modV2Hash, origV2Hash.toUpperCase()]) {
  const res = await runReq(`https://vorschau.fastsite.ch/${slug}/`);
  ok(res.status === 200, `Hash-v2 ${slug} -> 200 (got ${res.status})`);
  ok(res.headers.get('X-Robots-Tag') === 'noindex, nofollow', `${slug} noindex`);
  ok(res.headers.get('Referrer-Policy') === 'no-referrer', `${slug} no-referrer (got ${res.headers.get('Referrer-Policy')})`);
  ok((res.headers.get('Cache-Control') || '').includes('no-store'), `${slug} no-store`);
  ok(res.headers.get('CDN-Cache-Control') === 'no-store', `${slug} CDN-Cache-Control no-store`);
  ok(!res.headers.get('Link'), `${slug} no discovery Link header`);
}
const headRes = await runReq(`https://vorschau.fastsite.ch/${origV2Hash}/`, { method: 'HEAD' });
ok(headRes.status === 200, `HEAD Hash-v2 -> 200`);

// 2. Hash-v2 without trailing slash -> 302
const noSlash = await runReq(`https://vorschau.fastsite.ch/${origV2Hash}`);
ok(noSlash.status === 302 && (noSlash.headers.get('Location') || '').endsWith(`/${origV2Hash}/`), `No trailing slash -> 302`);

// 3. Blocked subpaths on Hash-v2
for (const badSub of ['/Cockpit.html', '/cockpit', '/cockpit/foo', '/onboarding', '/sitemap.xml', '/llms.txt', '/robots.txt', '/config.json', '/site.json']) {
  const r = await runReq(`https://vorschau.fastsite.ch/${origV2Hash}${badSub}`);
  ok(r.status === 404, `Hash-v2 ${badSub} -> 404 (got ${r.status})`);
}

// 4. Hash full_share + subpages + assets + blocked meta
for (const fullSlug of [origFullHash, modFullHash]) {
  for (const sub of ['/', '/referenzen.html', '/images/logo.png']) {
    const r = await runReq(`https://vorschau.fastsite.ch/${fullSlug}${sub}`);
    ok(r.status === 200, `Hash full ${fullSlug}${sub} -> 200`);
    ok(r.headers.get('Referrer-Policy') === 'no-referrer', `Hash full ${sub} no-referrer`);
    ok(r.headers.get('CDN-Cache-Control') === 'no-store', `Hash full ${sub} CDN no-store`);
  }
  for (const badSub of ['/cockpit', '/config.json']) {
    const r = await runReq(`https://vorschau.fastsite.ch/${fullSlug}${badSub}`);
    ok(r.status === 404, `Hash full ${fullSlug}${badSub} -> 404`);
  }
}

// 5. Naked Zero-Trust folders (all-asset protection, no static-ext bypass)
for (const prot of [
  '/ewagsuhr-original/',
  '/ewagsuhr-original/index.html',
  '/ewagsuhr-original/referenzen.html',
  '/ewagsuhr-original/images/logo.png',
  '/ewagsuhr-modern/',
  '/ewagsuhr/',
  '/ewagsuhr-original-v2/',
  '/ewagsuhr-modern-v2/',
  '/ewagsuhr-modern-v2/images/logo.png',
]) {
  const unauth = await runReq(`https://vorschau.fastsite.ch${prot}`);
  ok(unauth.status === 302 && (unauth.headers.get('Location') || '').includes('/login?next='), `Unauth ${prot} -> 302 /login (got ${unauth.status})`);
  const foreign = await runReq(`https://vorschau.fastsite.ch${prot}`, { cookie: 'session=foreign_agency' });
  ok(foreign.status === 403, `Foreign ${prot} -> 403`);
  const auth = await runReq(`https://vorschau.fastsite.ch${prot}`, { cookie: 'session=valid_jenny' });
  ok(auth.status === 200, `Auth Jenny ${prot} -> 200`);
  ok((auth.headers.get('Cache-Control') || '').includes('no-store'), `Auth Jenny ${prot} no-store`);
  ok(auth.headers.get('CDN-Cache-Control') === 'no-store', `Auth Jenny ${prot} CDN no-store`);
  ok(auth.headers.get('X-Robots-Tag') === 'noindex, nofollow', `Auth Jenny ${prot} noindex`);
}

// 6. Side-doors (webpilot.magnet-xs.ch + preview_access_map.js + fastsite.ch)
for (const side of [
  'https://webpilot.magnet-xs.ch/preview-ewagsuhr-original/',
  'https://webpilot.magnet-xs.ch/preview-ewagsuhr-original/referenzen.html',
  'https://webpilot.magnet-xs.ch/preview-ewagsuhr-original/images/logo.png',
  'https://webpilot.magnet-xs.ch/sites/preview-ewagsuhr-modern/',
]) {
  const unauth = await runReq(side);
  ok(unauth.status === 302 && (unauth.headers.get('Location') || '').includes('/login'), `Side-door unauth ${side} -> 302`);
  const auth = await runReq(side, { cookie: 'session=valid_jenny' });
  ok(auth.status === 200 && (auth.headers.get('Cache-Control') || '').includes('no-store'), `Side-door auth ${side} -> 200 no-store`);
}
for (const leakUrl of [
  'https://vorschau.fastsite.ch/functions/lib/preview_access_map.js',
  'https://fastsite.ch/functions/lib/preview_access_map.js',
  'https://webpilot.magnet-xs.ch/functions/lib/preview_access_map.js',
  'https://fastsite.ch/preview-ewagsuhr-original/',
  'https://fastsite.ch/ewagsuhr-original/',
]) {
  const r = await runReq(leakUrl);
  ok(r.status === 404, `Leak/Marketing perimeter ${leakUrl} -> 404 (got ${r.status})`);
}

// 7. Generic ?demo=<name> & shorthand ?slider
const demoQuery = await runReq('https://vorschau.fastsite.ch/joma-original/?demo=slider');
ok(demoQuery.status === 200 && (await demoQuery.text()).includes('demos/slider.html'), `?demo=slider -> slider.html`);
ok(demoQuery.headers.get('X-Robots-Tag') === 'noindex, nofollow', `?demo=slider noindex`);

const demoShort = await runReq('https://vorschau.fastsite.ch/joma-original/?slider');
ok(demoShort.status === 200 && (await demoShort.text()).includes('demos/slider.html'), `Shorthand ?slider -> slider.html`);
ok(demoShort.headers.get('X-Robots-Tag') === 'noindex, nofollow', `Shorthand ?slider noindex`);

const demoTraversal = await runReq('https://vorschau.fastsite.ch/joma-original/?demo=../etc');
ok(demoTraversal.status === 404, `?demo=../etc -> 404`);

const demoMissing = await runReq('https://vorschau.fastsite.ch/joma-original/?demo=nonexistent');
ok(demoMissing.status === 404, `?demo=nonexistent -> 404`);

const demoMarketing = await runReq('https://vorschau.fastsite.ch/joma-original/?fbclid=1');
ok(demoMarketing.status === 200 && (await demoMarketing.text()).includes('preview-joma-original/index.html'), `?fbclid=1 -> normal index.html`);

const demoProtectedUnauth = await runReq('https://vorschau.fastsite.ch/ewagsuhr-original/?demo=slider');
ok(demoProtectedUnauth.status === 302, `Protected ?demo=slider unauth -> 302 /login`);

const demoProtectedAuth = await runReq('https://vorschau.fastsite.ch/ewagsuhr-original/?demo=slider', { cookie: 'session=valid_jenny' });
ok(demoProtectedAuth.status === 200 && (await demoProtectedAuth.text()).includes('demos/slider.html'), `Protected ?demo=slider auth -> 200`);

const legacyAlias = await runReq('https://vorschau.fastsite.ch/joma-original-slider/');
ok(legacyAlias.status === 200 && (await legacyAlias.text()).includes('demos/slider.html'), `Legacy joma-original-slider -> 200`);

// 8. Regression checks
for (const reg of [
  'https://vorschau.fastsite.ch/joma-v2/',
  'https://vorschau.fastsite.ch/her11/',
  'https://mxs-talent-solutions.com/',
]) {
  const r = await runReq(reg);
  ok(r.status === 200, `Regression ${reg} -> 200`);
}

// 9. Hochuli Schlossrued AG Hybrid-Set (4 Hashes + Zero-Trust + Regression /hochuli/zimmermann & /hochuli/)
const hOrigV2 = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('hochuli-original-v2-'));
const hModV2 = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('hochuli-modern-v2-'));
const hOrigFull = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('hochuli-original-f-'));
const hModFull = Object.keys(HASH_PREVIEW_ROUTES).find((k) => k.startsWith('hochuli-modern-f-'));
ok(hOrigV2 && hModV2 && hOrigFull && hModFull, 'All 4 Hochuli hashes present');

for (const slug of [hOrigV2, hModV2, hOrigFull, hModFull]) {
  const res = await runReq(`https://vorschau.fastsite.ch/${slug}/`);
  ok(res.status === 200, `Hochuli hash ${slug} -> 200 (got ${res.status})`);
  ok((res.headers.get('Cache-Control') || '').includes('no-store'), `Hochuli hash ${slug} no-store`);
  ok(res.headers.get('CDN-Cache-Control') === 'no-store', `Hochuli hash ${slug} CDN-Cache-Control no-store`);
  ok(res.headers.get('X-Robots-Tag') === 'noindex, nofollow', `Hochuli hash ${slug} noindex`);
  ok(res.headers.get('Referrer-Policy') === 'no-referrer', `Hochuli hash ${slug} no-referrer`);
  for (const badSub of ['/cockpit.html', '/cockpit', '/company.json', '/site-config.json']) {
    const r = await runReq(`https://vorschau.fastsite.ch/${slug}${badSub}`);
    ok(r.status === 404, `Hochuli hash ${slug}${badSub} -> 404 (got ${r.status})`);
  }
}

for (const nakedV2Host of ['vorschau.fastsite.ch', 'webpilot.magnet-xs.ch', 'fastsite.ch']) {
  for (const nakedV2 of ['/hochuli-original-v2/', '/hochuli-modern-v2/', '/preview-hochuli-original-v2/', '/preview-hochuli-modern-v2/']) {
    const r = await runReq(`https://${nakedV2Host}${nakedV2}`);
    if (nakedV2Host === 'webpilot.magnet-xs.ch' && r.status === 301) {
      ok(r.headers.get('Location') === `https://fastsite.ch${nakedV2}`, `Naked Hochuli v2 ${nakedV2Host}${nakedV2} 301 canonical -> fastsite.ch (which returns 404)`);
    } else {
      ok(r.status === 302 || r.status === 404, `Naked Hochuli v2 ${nakedV2Host}${nakedV2} -> 302/404 (got ${r.status})`);
    }
  }
}

for (const prot of [
  '/hochuli-original/',
  '/hochuli-original/index.html',
  '/hochuli-original/holzbaubedachung.html',
  '/hochuli-original/images/logo.png',
  '/hochuli-modern/',
  '/hochuli-modern/kontakt.html',
  '/hochuli-modern/images/logo.png',
]) {
  const unauth = await runReq(`https://vorschau.fastsite.ch${prot}`);
  ok(unauth.status === 302 && (unauth.headers.get('Location') || '').includes('/login?next='), `Hochuli unauth ${prot} -> 302 /login`);
  const foreign = await runReq(`https://vorschau.fastsite.ch${prot}`, { cookie: 'session=foreign_agency' });
  ok(foreign.status === 403, `Hochuli foreign ${prot} -> 403`);
  const auth = await runReq(`https://vorschau.fastsite.ch${prot}`, { cookie: 'session=valid_jenny' });
  ok(auth.status === 200, `Hochuli auth Jenny ${prot} -> 200`);
  const sideUnauth = await runReq(`https://webpilot.magnet-xs.ch${prot}`);
  ok(sideUnauth.status === 301 && (sideUnauth.headers.get('Location') || '').startsWith('https://fastsite.ch/'), `Hochuli side-door unauth ${prot} -> 301 fastsite.ch`);
  const sideDirectUnauth = await runReq(`https://webpilot.magnet-xs.ch/preview-${prot.slice(1)}`);
  ok(sideDirectUnauth.status === 302, `Hochuli direct side-door /preview-${prot.slice(1)} -> 302`);
  const mkt = await runReq(`https://fastsite.ch${prot}`);
  ok(mkt.status === 404, `Hochuli fastsite.ch ${prot} -> 404`);
}

for (const regH of [
  'https://vorschau.fastsite.ch/hochuli/',
  'https://vorschau.fastsite.ch/hochuli-zimmermann/',
  'https://www.unsere-stellen.ch/hochuli/zimmermann/',
]) {
  const r = await runReq(regH);
  ok(r.status === 200, `Hochuli Regression ${regH} -> 200 (got ${r.status})`);
}

// 10. Live-Domain Perimeter holz-susi.ch (1:1 Original)
const susiWww = await runReq('https://www.holz-susi.ch/impressum.html?utm=1');
ok(susiWww.status === 301 && susiWww.headers.get('Location') === 'https://holz-susi.ch/impressum.html?utm=1', 'www.holz-susi.ch -> 301 apex');
const susiNoDash = await runReq('https://holzsusi.ch/');
ok(susiNoDash.status === 301 && susiNoDash.headers.get('Location') === 'https://holz-susi.ch/', 'holzsusi.ch -> 301 holz-susi.ch');
const susiWwwNoDash = await runReq('https://www.holzsusi.ch/impressum.html');
ok(susiWwwNoDash.status === 301 && susiWwwNoDash.headers.get('Location') === 'https://holz-susi.ch/impressum.html', 'www.holzsusi.ch -> 301 holz-susi.ch');
for (const p of ['/', '/impressum.html', '/datenschutz.html', '/robots.txt', '/sitemap.xml', '/fonts/comfortaa.css']) {
  const r = await runReq(`https://holz-susi.ch${p}`);
  ok(r.status === 200, `holz-susi.ch${p} -> 200 (got ${r.status})`);
}
for (const [oldPath, target] of [
  ['/main', 'https://holz-susi.ch/'],
  ['/main/', 'https://holz-susi.ch/'],
  ['/hello-world/', 'https://holz-susi.ch/'],
  ['/category/uncategorized/', 'https://holz-susi.ch/'],
  ['/wp-sitemap.xml', 'https://holz-susi.ch/sitemap.xml'],
]) {
  const r = await runReq(`https://holz-susi.ch${oldPath}`);
  ok(r.status === 301 && r.headers.get('Location') === target, `holz-susi.ch${oldPath} -> 301 ${target}`);
}
for (const blk of ['/cockpit.html', '/cockpit', '/company.json', '/config.json', '/bilder.json', '/login', '/partner/', '/preview-holz-susi-original/', '/api/contact', '/../etc/passwd']) {
  const r = await runReq(`https://holz-susi.ch${blk}`);
  ok(r.status === 404, `holz-susi.ch${blk} -> 404 (got ${r.status})`);
}


// 11. Client-Live-Domain Exakt-API-Block (POST/OPTIONS/Prefix) & live_domains_map.js Konsistenz
for (const apiPath of ['/api/contact', '/api/contact/', '/api/contactx', '/api/contact/malicious']) {
  for (const method of ['GET', 'POST', 'OPTIONS']) {
    const r = await runReq(`https://holz-susi.ch${apiPath}`, { method });
    ok(r.status === 404, `${method} https://holz-susi.ch${apiPath} -> 404 (got ${r.status})`);
  }
}
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const rawLiveMap = fs.readFileSync(path.join(repoRoot, 'functions', 'lib', 'live_domains_map.js'), 'utf8');
ok(Array.isArray(LIVE_DOMAINS) && LIVE_DOMAINS.length >= 7, 'LIVE_DOMAINS ESM import has >= 7 entries');
const matchLiveMap = rawLiveMap.match(/export\s+const\s+LIVE_DOMAINS\s*=\s*(\[[\s\S]*\])\s*;?\s*$/);
ok(Boolean(matchLiveMap), 'live_domains_map.js export const LIVE_DOMAINS = [...] parseable');
const parsedLiveMap = JSON.parse(matchLiveMap[1]);
ok(Array.isArray(parsedLiveMap) && parsedLiveMap.length >= 6, 'live_domains_map.js contains >= 6 domains');
ok(parsedLiveMap.some((e) => e.domain === 'holz-susi.ch' && e.kind === 'client' && e.site_slug === 'preview-holz-susi-original'), 'holz-susi.ch present in live_domains_map.js');
ok(parsedLiveMap.some((e) => e.domain === 'her11.ch' && e.kind === 'client' && e.site_slug === 'preview-her11'), 'her11.ch present in live_domains_map.js');

// 12. Live-Domain Perimeter her11.ch (Client-Live-Domain + /api/lead-submit Freigabe)
const herWww = await runReq('https://www.her11.ch/lehrbetriebe.html?utm=1');
ok(herWww.status === 301 && herWww.headers.get('Location') === 'https://her11.ch/lehrbetriebe.html?utm=1', 'www.her11.ch -> 301 apex');
for (const p of ['/', '/kontakt.html', '/lehrbetriebe.html', '/fonts/her11-fonts.css']) {
  const r = await runReq(`https://her11.ch${p}`);
  ok(r.status === 200, `her11.ch${p} -> 200 (got ${r.status})`);
}
for (const [oldP, tgt] of [
  ['/begleitung', 'https://her11.ch/lehrbetriebe.html'],
  ['/begleitung.html', 'https://her11.ch/lehrbetriebe.html'],
]) {
  const r = await runReq(`https://her11.ch${oldP}`);
  ok(r.status === 301 && r.headers.get('Location') === tgt, `her11.ch${oldP} -> 301 ${tgt}`);
}
for (const blk of ['/cockpit.html', '/company.json', '/api/contact', '/api/auth/me', '/login']) {
  const r = await runReq(`https://her11.ch${blk}`);
  ok(r.status === 404, `her11.ch${blk} -> 404 (got ${r.status})`);
}
const herLead = await runReq('https://her11.ch/api/lead-submit', { method: 'POST', body: '{}' });
ok(herLead.status === 200 && (await herLead.text()) === 'NEXT', 'POST https://her11.ch/api/lead-submit -> context.next()');

console.log(`ALL_MIDDLEWARE_GATE_TESTS_PASS: ${passed} assertions passed.`);
