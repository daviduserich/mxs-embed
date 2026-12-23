import assert from 'node:assert/strict';
import {
  onRequest as configOnRequest,
  fetchFssrSiteConfig,
  signFssrFormToken,
  sanitizeEmbedOrigins
} from '../../functions/api/fssr-config.js';
import {
  validateTarifParams,
  resolveBfsFromCoords,
  resolveElcomTarifByBfs
} from '../../functions/api/fssr-tarif.js';
import {
  onRequest as embedOnRequest,
  buildFssrCspHeader
} from '../../functions/fssr/[[slug]].js';
import { onRequest as solarrechnerAliasOnRequest } from '../../functions/solarrechner.js';

class MemoryCache {
  constructor() {
    this.map = new Map();
  }
  async match(req) {
    const key = typeof req === 'string' ? req : req.url;
    const hit = this.map.get(key);
    return hit ? hit.clone() : undefined;
  }
  async put(req, res) {
    const key = typeof req === 'string' ? req : req.url;
    this.map.set(key, res.clone());
  }
}

async function run() {
  // 1. fssr-config: fssr-demo hardcoded preset + signed form_token + no-store + stripped origins
  {
    const req = new Request('https://vorschau.fastsite.ch/api/fssr-config?slug=fssr-demo', {
      headers: { Origin: 'https://vorschau.fastsite.ch' }
    });
    const res = await configOnRequest({
      request: req,
      env: { FSSR_FORM_HMAC_SECRET: 'test_hmac_secret_0123456789abcdef' }
    });
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('Cache-Control').includes('no-store'));
    assert.equal(res.headers.get('Access-Control-Allow-Origin'), 'https://vorschau.fastsite.ch');
    const body = await res.json();
    assert.equal(body.ok, true);
    assert.equal(body.slug, 'fssr-demo');
    assert.equal(body.is_demo, true);
    assert.equal(body.fssr_config.send_visitor_pdf, true);
    assert.equal('fssr_allowed_embed_origins' in body, false);
    assert.match(body.form_token, /^\d+\.[a-f0-9]{64}$/);
  }

  // 2. fssr-config: missing FSSR_INGEST_KEY -> 503
  {
    const out = await fetchFssrSiteConfig({}, 'preview-joma-original');
    assert.equal(out.ok, false);
    assert.equal(out.status, 503);
  }

  // 3. fssr-config: Supabase check_violation (400) -> 404
  {
    const fakeFetch = async () => new Response('{"message":"unauthorized_or_not_found"}', { status: 400 });
    const out = await fetchFssrSiteConfig(
      { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', FSSR_INGEST_KEY: 'a'.repeat(64) },
      'preview-joma-original',
      fakeFetch
    );
    assert.equal(out.ok, false);
    assert.equal(out.status, 404);
  }

  // 4. fssr-config: disabled site -> 404
  {
    const fakeFetch = async () =>
      new Response(JSON.stringify({ slug: 'preview-joma-original', fssr_enabled: false }), { status: 200 });
    const out = await fetchFssrSiteConfig(
      { SUPABASE_URL: 'https://x.supabase.co', SUPABASE_ANON_KEY: 'anon', FSSR_INGEST_KEY: 'a'.repeat(64) },
      'preview-joma-original',
      fakeFetch
    );
    assert.equal(out.ok, false);
    assert.equal(out.status, 404);
    assert.equal(out.error, 'fssr_disabled');
  }

  // 5. fssr-tarif: param validation
  {
    assert.equal(validateTarifParams(new URLSearchParams('lon=8.0954&lat=47.2912')).lonRounded, '8.095');
    assert.equal(validateTarifParams(new URLSearchParams('lon=1.0&lat=47.0')).ok, false);
    assert.equal(validateTarifParams(new URLSearchParams('bfs=4142')).bfs, 4142);
    assert.equal(validateTarifParams(new URLSearchParams('bfs=0')).ok, false);
    assert.equal(validateTarifParams(new URLSearchParams('bfs=10000')).ok, false);
  }

  // 6. fssr-tarif: 2-stage cache (lon/lat -> bfs -> ElCom) + multi-operator deterministic sort
  {
    const cache = new MemoryCache();
    let geoCalls = 0;
    const fakeGeoFetch = async () => {
      geoCalls += 1;
      return new Response(
        JSON.stringify({
          results: [
            { attributes: { gde_nr: 4142, gemname: 'Schlossrued', kanton: 'AG', jahr: 1850, is_current_jahr: false } },
            { attributes: { gde_nr: 4142, gemname: 'Schlossrued', kanton: 'AG', jahr: 2025, is_current_jahr: true } }
          ]
        }),
        { status: 200 }
      );
    };
    const r1 = await resolveBfsFromCoords('8.095', '47.291', { cache, fetchImpl: fakeGeoFetch });
    const r2 = await resolveBfsFromCoords('8.095', '47.291', { cache, fetchImpl: fakeGeoFetch });
    assert.equal(r1.bfs, 4142);
    assert.equal(r1.bfs_cache, 'miss');
    assert.equal(r2.bfs_cache, 'hit');
    assert.equal(geoCalls, 1);

    let elcomCalls = 0;
    const fakeElcomFetch = async () => {
      elcomCalls += 1;
      return new Response(
        JSON.stringify({
          results: {
            bindings: [
              { period: { value: '2027' }, operatorLabel: { value: 'Zeta Strom AG' }, total: { value: '28.50' } },
              { period: { value: '2027' }, operatorLabel: { value: 'Alpha Strom AG' }, total: { value: '25.356' } }
            ]
          }
        }),
        { status: 200 }
      );
    };
    const t1 = await resolveElcomTarifByBfs(4142, { cache, fetchImpl: fakeElcomFetch });
    const t2 = await resolveElcomTarifByBfs(4142, { cache, fetchImpl: fakeElcomFetch });
    assert.equal(t1.source, 'elcom_lindas');
    assert.equal(t1.operator, 'Alpha Strom AG');
    assert.equal(t1.strompreis_chf, 0.2536);
    assert.equal(t1.multiple_operators, true);
    assert.equal(t1.tarif_cache, 'miss');
    assert.equal(t2.tarif_cache, 'hit');
    assert.equal(elcomCalls, 1);
  }

  // 7. fssr-tarif: 60s circuit-breaker cache on upstream failure
  {
    const cache = new MemoryCache();
    let failCalls = 0;
    const failingFetch = async () => {
      failCalls += 1;
      return new Response('Upstream Down', { status: 503 });
    };
    const f1 = await resolveElcomTarifByBfs(4001, { cache, fetchImpl: failingFetch });
    const f2 = await resolveElcomTarifByBfs(4001, { cache, fetchImpl: failingFetch });
    assert.equal(f1.ok, true);
    assert.equal(f1.source, 'fallback');
    assert.equal(f2.tarif_cache, 'hit');
    assert.equal(failCalls, 1);
  }

  // 8. fssr/[[slug]].js: /fssr/demo -> 302, /fssr/fssr-demo -> 200 + no-store + frame-ancestors + no XFO, fastsite.ch -> 404
  {
    const rDemoRedir = await embedOnRequest({
      request: new Request('https://vorschau.fastsite.ch/fssr/demo?embed=1'),
      env: {},
      params: { slug: ['demo'] }
    });
    assert.equal(rDemoRedir.status, 302);
    assert.equal(rDemoRedir.headers.get('Location'), 'https://vorschau.fastsite.ch/fssr/fssr-demo?embed=1');

    const rDemo = await embedOnRequest({
      request: new Request('https://vorschau.fastsite.ch/fssr/fssr-demo?embed=1'),
      env: { FSSR_FORM_HMAC_SECRET: 'test_hmac_secret_0123456789abcdef' },
      params: { slug: ['fssr-demo'] }
    });
    assert.equal(rDemo.status, 200);
    assert.equal(rDemo.headers.get('Cache-Control'), 'no-store, no-cache, must-revalidate, max-age=0');
    assert.equal(rDemo.headers.get('Vary'), 'Origin');
    assert.equal(rDemo.headers.get('X-Frame-Options'), null);
    assert.ok(rDemo.headers.get('Content-Security-Policy').includes("frame-ancestors 'self' https://vorschau.fastsite.ch"));
    const html = await rDemo.text();
    assert.ok(html.includes('id="fssr-bootstrap"'));

    const rFastsite404 = await embedOnRequest({
      request: new Request('https://fastsite.ch/fssr/fssr-demo'),
      env: {},
      params: { slug: ['fssr-demo'] }
    });
    assert.equal(rFastsite404.status, 404);

    const csp = buildFssrCspHeader(['https://www.kunde.ch/', 'http://evil.com', "https://bad.ch; script-src 'unsafe-eval'"]);
    assert.ok(csp.includes("frame-ancestors 'self' https://vorschau.fastsite.ch https://www.kunde.ch;"));
    assert.equal(csp.includes('evil.com'), false);
    assert.equal(csp.includes('bad.ch'), false);
  }

  // 9. HMAC deterministic sign check
  {
    const tok1 = await signFssrFormToken('secret123', 'fssr-demo', 1765900000);
    const tok2 = await signFssrFormToken('secret123', 'fssr-demo', 1765900000);
    assert.equal(tok1, tok2);
    assert.equal(sanitizeEmbedOrigins(['https://A.CH/', 'https://a.ch']).length, 1);
  }

  // 10. Neutral /solarrechner alias: 200 without redirect, neutral display_name, slug stays fssr-demo, fastsite.ch -> 404
  {
    const rNeutral = await solarrechnerAliasOnRequest({
      request: new Request('https://vorschau.fastsite.ch/solarrechner'),
      env: { FSSR_FORM_HMAC_SECRET: 'test_hmac_secret_0123456789abcdef' },
      params: {}
    });
    assert.equal(rNeutral.status, 200);
    assert.equal(rNeutral.headers.get('Cache-Control'), 'no-store, no-cache, must-revalidate, max-age=0');
    const htmlN = await rNeutral.text();
    assert.ok(htmlN.includes('<title>FastSite Solarrechner – Solarrechner</title>'));
    assert.ok(htmlN.includes('"display_name":"FastSite Solarrechner"'));
    assert.ok(htmlN.includes('"slug":"fssr-demo"'));
    assert.equal(/lehmann/i.test(htmlN), false);
    assert.equal(htmlN.includes('FastSite Solarrechner Demo'), false);
    assert.ok(htmlN.includes('"demo_cockpit":true'));
    assert.ok(htmlN.includes('/webpilot/lib/wp-solarrechner-demo-cockpit.js'));

    const rEmbedNeutral = await solarrechnerAliasOnRequest({
      request: new Request('https://vorschau.fastsite.ch/fssr/solarrechner?embed=1'),
      env: { FSSR_FORM_HMAC_SECRET: 'test_hmac_secret_0123456789abcdef' },
      params: { slug: ['solarrechner'] }
    });
    const htmlEmbed = await rEmbedNeutral.text();
    assert.equal(htmlEmbed.includes('wp-solarrechner-demo-cockpit.js'), false);
    assert.equal(htmlEmbed.includes('"demo_cockpit":true'), false);

    const rRawDemo = await embedOnRequest({
      request: new Request('https://vorschau.fastsite.ch/fssr/fssr-demo'),
      env: { FSSR_FORM_HMAC_SECRET: 'test_hmac_secret_0123456789abcdef' },
      params: { slug: ['fssr-demo'] }
    });
    const htmlRawDemo = await rRawDemo.text();
    assert.equal(htmlRawDemo.includes('wp-solarrechner-demo-cockpit.js'), false);
    assert.equal(htmlRawDemo.includes('"demo_cockpit":true'), false);

    const rFastsiteSol404 = await solarrechnerAliasOnRequest({
      request: new Request('https://fastsite.ch/solarrechner'),
      env: {},
      params: {}
    });
    assert.equal(rFastsiteSol404.status, 404);
  }

  console.log('FSSR_EDGE_TESTS_PASS (10/10)');
}

run().catch((err) => {
  console.error('FSSR_EDGE_TESTS_FAIL:', err);
  process.exit(1);
});
