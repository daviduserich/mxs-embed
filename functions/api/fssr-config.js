const SUPABASE_RPC_TIMEOUT_MS = 4000;
export const FSSR_SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
export const FSSR_EMBED_ORIGIN_RE = /^https:\/\/[a-z0-9.-]+(?::\d{1,5})?$/;
const DEFAULT_ALLOWED_ORIGIN_RE = /^https:\/\/(?:(?:[a-z0-9-]+\.)?(?:magnet-xs\.ch|magnet-xs\.com|pages\.dev|acp-authentic-content-pilot\.com)|(?:(?:vorschau|studio)\.)?fastsite\.ch)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

export const FSSR_DEMO_PRESET = {
  slug: 'fssr-demo',
  display_name: 'FastSite Solarrechner Demo',
  fssr_enabled: true,
  fssr_config: {
    strompreis_fallback: 0.29,
    ruecklief_chf: 0.12,
    eiv_bis30_angebaut: 360,
    eiv_bis30_integriert: 400,
    eiv_ab30_angebaut: 300,
    eiv_ab30_integriert: 340,
    speicher_pro_kwh_chf: 850,
    wallbox_chf: 2400,
    wp_chf: 38000,
    wp_foerderung_chf: 6000,
    pv_marge_faktor: 1.0,
    min_kwp: 4,
    start_kwp: 10,
    brand_primary: '#C81E1E',
    brand_dark: '#111318',
    send_visitor_pdf: true
  },
  fssr_allowed_embed_origins: [],
  fssr_updated_at: null,
  is_demo: true
};

export function sanitizeEmbedOrigins(rawList) {
  if (!Array.isArray(rawList)) return [];
  const out = [];
  const seen = new Set();
  for (const item of rawList) {
    const norm = String(item || '').trim().replace(/\/+$/, '').toLowerCase();
    if (!norm || !FSSR_EMBED_ORIGIN_RE.test(norm) || seen.has(norm)) continue;
    seen.add(norm);
    out.push(norm);
    if (out.length >= 10) break;
  }
  return out;
}

export async function signFssrFormToken(secret, slug, issuedAtUnix = Math.floor(Date.now() / 1000)) {
  const cleanSecret = String(secret || '').trim();
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSecret || !cleanSlug) return null;
  const ts = Math.floor(Number(issuedAtUnix));
  if (!Number.isFinite(ts) || ts <= 0) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(cleanSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`${cleanSlug}|${ts}`));
  const hex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${ts}.${hex}`;
}

export async function fetchFssrSiteConfig(env, rawSlug, fetchImpl = fetch) {
  const slug = String(rawSlug || '').trim().toLowerCase();
  if (!FSSR_SLUG_RE.test(slug)) {
    return { ok: false, status: 400, error: 'invalid_slug' };
  }
  if (slug === 'fssr-demo') {
    return {
      ok: true,
      status: 200,
      site: {
        ...FSSR_DEMO_PRESET,
        fssr_config: { ...FSSR_DEMO_PRESET.fssr_config },
        fssr_allowed_embed_origins: []
      }
    };
  }

  const supaUrl = String(env?.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const supaAnon = String(env?.SUPABASE_ANON_KEY || '').trim();
  const ingestKey = String(env?.FSSR_INGEST_KEY || '').trim();
  if (!supaUrl || !supaAnon || !ingestKey) {
    return { ok: false, status: 503, error: 'fssr_not_configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SUPABASE_RPC_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${supaUrl}/rest/v1/rpc/get_webpilot_fssr_public_config`, {
      method: 'POST',
      headers: {
        apikey: supaAnon,
        Authorization: `Bearer ${supaAnon}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        p_ingest_key: ingestKey,
        p_slug: slug
      }),
      signal: controller.signal
    });
    if (!res.ok) {
      return { ok: false, status: 404, error: 'not_found' };
    }
    const data = await res.json();
    if (!data || typeof data !== 'object' || data.fssr_enabled !== true) {
      return { ok: false, status: 404, error: 'fssr_disabled' };
    }
    return {
      ok: true,
      status: 200,
      site: {
        slug: String(data.slug || slug),
        display_name: String(data.display_name || slug),
        fssr_enabled: true,
        fssr_config: data.fssr_config && typeof data.fssr_config === 'object' ? data.fssr_config : {},
        fssr_allowed_embed_origins: sanitizeEmbedOrigins(data.fssr_allowed_embed_origins),
        fssr_updated_at: data.fssr_updated_at || null,
        is_demo: false
      }
    };
  } catch (err) {
    const isAbort = err && err.name === 'AbortError';
    return { ok: false, status: isAbort ? 504 : 502, error: isAbort ? 'upstream_timeout' : 'upstream_error' };
  } finally {
    clearTimeout(timer);
  }
}

export function applyFssrCorsHeaders(headers, reqOrigin, siteOrigins = []) {
  const cleanOrigin = String(reqOrigin || '').trim().replace(/\/+$/, '');
  const lowerOrigin = cleanOrigin.toLowerCase();
  const validSiteOrigins = sanitizeEmbedOrigins(siteOrigins);
  if (cleanOrigin && (DEFAULT_ALLOWED_ORIGIN_RE.test(cleanOrigin) || validSiteOrigins.includes(lowerOrigin))) {
    headers.set('Access-Control-Allow-Origin', cleanOrigin);
  }
  headers.set('Vary', 'Origin');
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
}

function jsonNoStore(payload, status, reqOrigin, siteOrigins = []) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  applyFssrCorsHeaders(headers, reqOrigin, siteOrigins);
  return new Response(JSON.stringify(payload), { status, headers });
}

export async function onRequest(context) {
  const { request, env } = context;
  const reqOrigin = request.headers.get('Origin') || '';

  if (request.method === 'OPTIONS') {
    const headers = new Headers();
    applyFssrCorsHeaders(headers, reqOrigin, []);
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonNoStore({ ok: false, error: 'method_not_allowed' }, 405, reqOrigin);
  }

  const url = new URL(request.url);
  const rawSlug = url.searchParams.get('slug') || '';
  const result = await fetchFssrSiteConfig(env, rawSlug);
  if (!result.ok) {
    return jsonNoStore({ ok: false, error: result.error }, result.status, reqOrigin);
  }

  const { site } = result;
  const formToken = await signFssrFormToken(env?.FSSR_FORM_HMAC_SECRET, site.slug);

  // Strip fssr_allowed_embed_origins before returning public JSON
  const publicPayload = {
    ok: true,
    slug: site.slug,
    display_name: site.display_name,
    fssr_enabled: true,
    fssr_config: site.fssr_config,
    fssr_updated_at: site.fssr_updated_at,
    is_demo: Boolean(site.is_demo),
    form_token: formToken
  };

  if (request.method === 'HEAD') {
    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    applyFssrCorsHeaders(headers, reqOrigin, site.fssr_allowed_embed_origins);
    return new Response(null, { status: 200, headers });
  }

  return jsonNoStore(publicPayload, 200, reqOrigin, site.fssr_allowed_embed_origins);
}
