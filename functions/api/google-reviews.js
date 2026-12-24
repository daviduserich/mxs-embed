const SUPABASE_RPC_TIMEOUT_MS = 4000;
const GOOGLE_PLACES_TIMEOUT_MS = 5000;
const STALE_MAX_AGE_DAYS = 14;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
const PLACE_ID_RE = /^[A-Za-z0-9_-]{10,120}$/;
const ALLOWED_ORIGIN_RE = /^https:\/\/(?:(?:[a-z0-9-]+\.)?(?:magnet-xs\.ch|magnet-xs\.com|pages\.dev|acp-authentic-content-pilot\.com)|(?:(?:vorschau|studio)\.)?fastsite\.ch)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;
const GOOGLE_MAPS_URI_RE = /^https:\/\/(maps\.google\.com|www\.google\.com\/maps|maps\.app\.goo\.gl)\//i;
const GOOGLE_FIELD_MASK = [
  'displayName',
  'rating',
  'userRatingCount',
  'googleMapsUri',
  'reviews.rating',
  'reviews.relativePublishTimeDescription',
  'reviews.publishTime',
  'reviews.text',
  'reviews.originalText',
  'reviews.authorAttribution.displayName'
].join(',');

export function applyCorsHeaders(headers, reqOrigin) {
  if (reqOrigin && ALLOWED_ORIGIN_RE.test(reqOrigin)) {
    headers.set('Access-Control-Allow-Origin', reqOrigin);
    headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
}

function jsonResponse(payload, status, cacheControl, reqOrigin) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  applyCorsHeaders(headers, reqOrigin);
  return new Response(JSON.stringify(payload), { status, headers });
}

export function stripGoogleTranslation(raw) {
  let s = String(raw || '').trim();
  if (!s) return '';
  const origMarker = /\(Original\)\s*\n+/i;
  const origMatch = s.match(origMarker);
  if (origMatch && typeof origMatch.index === 'number') {
    s = s.slice(origMatch.index + origMatch[0].length).trim();
  }
  s = s.replace(/^\(Translated by Google\)\s*/i, '').trim();
  s = s.replace(/\s*\(Translated by Google\)\s*$/i, '').trim();
  return s;
}

export function stripEmojisAndSymbols(raw) {
  let s = String(raw || '');
  if (!s) return '';
  s = s.replace(/[\u200D\uFE0E\uFE0F]/g, '');
  s = s.replace(/\p{Extended_Pictographic}/gu, '');
  s = s.replace(/[★☆✓✔✅❌⭐]/g, '');
  s = s.replace(/[ \t\r\n]+/g, ' ').trim();
  return s;
}

export function computeInitials(name) {
  const clean = stripEmojisAndSymbols(name || '');
  const parts = clean.split(/[\s-]+/).filter(Boolean);
  if (parts.length === 0) return 'GN';
  const letters = [];
  for (const part of parts) {
    const match = part.match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]/);
    if (match) letters.push(match[0].toUpperCase());
    if (letters.length === 2) break;
  }
  if (letters.length === 0) return 'GN';
  if (letters.length === 1 && parts[0].length > 1) {
    const second = parts[0].slice(1).match(/[A-Za-zÀ-ÖØ-öø-ÿ0-9]/);
    if (second) letters.push(second[0].toUpperCase());
  }
  return letters.join('').slice(0, 2);
}

export function sanitizeGoogleMapsUri(uri) {
  const s = String(uri || '').trim();
  if (!s || !GOOGLE_MAPS_URI_RE.test(s)) return null;
  return s;
}

function truncateText(text, maxLen) {
  const s = String(text || '').trim();
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen - 3).trimEnd() + '...';
}

export function sanitizeGooglePlacePayload(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawDisplayName = src.displayName && typeof src.displayName === 'object'
    ? src.displayName.text
    : src.displayName;
  const placeName = truncateText(stripEmojisAndSymbols(rawDisplayName || ''), 120);

  const rawRating = Number(src.rating);
  const rating = Number.isFinite(rawRating) && rawRating > 0 && rawRating <= 5
    ? Math.round(rawRating * 10) / 10
    : null;

  const rawCount = Number(src.userRatingCount);
  const userRatingCount = Number.isFinite(rawCount) && rawCount >= 0
    ? Math.floor(rawCount)
    : 0;

  const googleMapsUri = sanitizeGoogleMapsUri(src.googleMapsUri);

  const rawReviews = Array.isArray(src.reviews) ? src.reviews.slice(0, 5) : [];
  const reviews = rawReviews
    .map((rev) => {
      if (!rev || typeof rev !== 'object') return null;
      const rVal = Number(rev.rating);
      const revRating = Number.isFinite(rVal) ? Math.min(5, Math.max(1, Math.round(rVal))) : null;
      if (!revRating) return null;

      const rawAuthor = rev.authorAttribution && typeof rev.authorAttribution === 'object'
        ? rev.authorAttribution.displayName
        : '';
      const authorClean = truncateText(stripEmojisAndSymbols(rawAuthor || ''), 60) || 'Google-Nutzer';
      const initials = computeInitials(authorClean);

      const rawBody = (rev.text && typeof rev.text === 'object' ? rev.text.text : '')
        || (rev.originalText && typeof rev.originalText === 'object' ? rev.originalText.text : '');
      const textClean = truncateText(stripEmojisAndSymbols(stripGoogleTranslation(rawBody)), 550);

      const relClean = truncateText(stripEmojisAndSymbols(rev.relativePublishTimeDescription || ''), 50);
      const pubTime = typeof rev.publishTime === 'string' && !Number.isNaN(Date.parse(rev.publishTime))
        ? rev.publishTime
        : null;

      return {
        author_name: authorClean,
        initials,
        rating: revRating,
        relative_time: relClean,
        publish_time: pubTime,
        text: textClean
      };
    })
    .filter(Boolean);

  return {
    place_name: placeName,
    rating,
    user_rating_count: userRatingCount,
    google_maps_uri: googleMapsUri,
    reviews
  };
}

export function buildPublicPayload(cache, meta = {}) {
  const c = cache && typeof cache === 'object' ? cache : {};
  const reviews = Array.isArray(c.reviews)
    ? c.reviews.slice(0, 5).map((r) => ({
        author_name: String(r?.author_name || 'Google-Nutzer'),
        initials: String(r?.initials || 'GN').slice(0, 2),
        rating: Number(r?.rating) || 5,
        relative_time: String(r?.relative_time || ''),
        publish_time: typeof r?.publish_time === 'string' ? r.publish_time : null,
        text: String(r?.text || '')
      }))
    : [];

  return {
    ok: true,
    enabled: true,
    cache_status: String(meta.cache_status || 'hit'),
    fetched_at: meta.fetched_at || null,
    place_name: String(c.place_name || ''),
    rating: typeof c.rating === 'number' ? c.rating : null,
    user_rating_count: typeof c.user_rating_count === 'number' ? c.user_rating_count : 0,
    google_maps_uri: sanitizeGoogleMapsUri(c.google_maps_uri),
    reviews
  };
}

async function callSupabaseRpc(env, fnName, payload) {
  const baseUrl = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const anonKey = String(env.SUPABASE_ANON_KEY || '');
  const res = await fetch(`${baseUrl}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': anonKey,
      'Authorization': `Bearer ${anonKey}`
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(SUPABASE_RPC_TIMEOUT_MS)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const errMsg = (data && (data.message || data.error)) || `Supabase RPC ${fnName} HTTP ${res.status}`;
    const err = new Error(errMsg);
    err.status = res.status;
    throw err;
  }
  return data;
}

async function fetchGooglePlaceDetails(placeId, apiKey) {
  const cleanPlaceId = String(placeId || '').trim();
  if (!PLACE_ID_RE.test(cleanPlaceId)) {
    throw new Error('invalid_place_id');
  }
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(cleanPlaceId)}?languageCode=de`;
  const res = await fetch(url, {
    method: 'GET',
    headers: {
      'X-Goog-Api-Key': apiKey,
      'X-Goog-FieldMask': GOOGLE_FIELD_MASK
    },
    signal: AbortSignal.timeout(GOOGLE_PLACES_TIMEOUT_MS)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data || typeof data !== 'object') {
    const detail = data?.error?.status || data?.error?.message || `google_http_${res.status}`;
    throw new Error(String(detail).slice(0, 180));
  }
  return sanitizeGooglePlacePayload(data);
}

export async function onRequest(context) {
  const { request, env } = context;
  const reqOrigin = (request.headers.get('Origin') || '').trim();

  if (request.method === 'OPTIONS') {
    const optHeaders = new Headers({ 'Access-Control-Max-Age': '86400' });
    applyCorsHeaders(optHeaders, reqOrigin);
    return new Response(null, { status: 204, headers: optHeaders });
  }

  if (request.method !== 'GET') {
    return jsonResponse({ ok: false, error: 'Method not allowed' }, 405, 'no-store', reqOrigin);
  }

  const url = new URL(request.url);
  const slug = (url.searchParams.get('slug') || '').trim().toLowerCase();
  if (!SLUG_RE.test(slug)) {
    return jsonResponse({ ok: false, error: 'Invalid slug' }, 400, 'no-store', reqOrigin);
  }

  if (!env?.SUPABASE_URL || !env?.SUPABASE_ANON_KEY || !env?.GOOGLE_REVIEWS_INGEST_KEY) {
    console.error('[google-reviews] Missing SUPABASE_URL, SUPABASE_ANON_KEY or GOOGLE_REVIEWS_INGEST_KEY');
    return jsonResponse({ ok: false, error: 'Service misconfigured' }, 503, 'no-store', reqOrigin);
  }

  let state;
  try {
    state = await callSupabaseRpc(env, 'acquire_webpilot_google_reviews_state', {
      p_ingest_key: env.GOOGLE_REVIEWS_INGEST_KEY,
      p_slug: slug
    });
  } catch (err) {
    console.error('[google-reviews] acquire RPC failed:', err?.message || String(err));
    return jsonResponse({ ok: true, enabled: false, reason: 'state_unavailable' }, 200, 'no-store', reqOrigin);
  }

  if (!state || !state.found || !state.enabled) {
    return jsonResponse({ ok: true, enabled: false }, 200, 'public, max-age=60', reqOrigin);
  }

  const hasValidCache = Boolean(
    state.cache &&
    typeof state.cache === 'object' &&
    (Array.isArray(state.cache.reviews) && (state.cache.reviews.length > 0 || typeof state.cache.rating === 'number'))
  );

  let cacheAgeDays = Infinity;
  if (typeof state.cache_age_days === 'number' && Number.isFinite(state.cache_age_days)) {
    cacheAgeDays = state.cache_age_days;
  } else if (typeof state.fetched_at === 'string' && !Number.isNaN(Date.parse(state.fetched_at))) {
    cacheAgeDays = (Date.now() - Date.parse(state.fetched_at)) / 86400000;
  }
  const staleNotExpired = hasValidCache && cacheAgeDays <= STALE_MAX_AGE_DAYS;

  if (!state.should_refresh) {
    if (state.cache_status === 'hit' && hasValidCache) {
      return jsonResponse(
        buildPublicPayload(state.cache, { cache_status: 'hit', fetched_at: state.fetched_at }),
        200,
        'public, max-age=300, stale-while-revalidate=600',
        reqOrigin
      );
    }
    if (staleNotExpired) {
      return jsonResponse(
        buildPublicPayload(state.cache, { cache_status: state.cache_status || 'stale_busy', fetched_at: state.fetched_at }),
        200,
        'no-store',
        reqOrigin
      );
    }
    return jsonResponse(
      { ok: true, enabled: false, reason: state.cache_status === 'stale_busy' ? 'refreshing' : 'no_cache' },
      200,
      'no-store',
      reqOrigin
    );
  }

  const canonicalSlug = state.canonical_slug || slug;

  const saveCacheResult = async (cacheObj, errMsg) => {
    try {
      const saveRes = await callSupabaseRpc(env, 'save_webpilot_google_reviews_cache', {
        p_ingest_key: env.GOOGLE_REVIEWS_INGEST_KEY,
        p_canonical_slug: canonicalSlug,
        p_place_id: state.place_id,
        p_cache: cacheObj,
        p_error: errMsg ? String(errMsg).slice(0, 240) : null
      });
      if (saveRes && saveRes.updated === false) {
        console.warn('[google-reviews] Cache save skipped (place_id changed or missing):', canonicalSlug);
      }
    } catch (saveErr) {
      console.error('[google-reviews] save RPC failed:', saveErr?.message || String(saveErr));
    }
  };

  const runRefresh = async () => {
    if (!env.GOOGLE_PLACES_API_KEY) {
      console.error('[google-reviews] Missing GOOGLE_PLACES_API_KEY');
      await saveCacheResult(null, 'missing_google_places_api_key');
      return { ok: false, reason: 'not_configured' };
    }
    try {
      const sanitized = await fetchGooglePlaceDetails(state.place_id, env.GOOGLE_PLACES_API_KEY);
      await saveCacheResult(sanitized, null);
      return { ok: true, cache: sanitized, fetched_at: new Date().toISOString() };
    } catch (googleErr) {
      const msg = googleErr?.message || 'google_fetch_failed';
      console.error('[google-reviews] Google Places API failed:', msg);
      await saveCacheResult(null, msg);
      return { ok: false, reason: 'upstream_unavailable' };
    }
  };

  const canBackground = Boolean(context && typeof context.waitUntil === 'function');
  if (canBackground && staleNotExpired) {
    context.waitUntil(runRefresh());
    return jsonResponse(
      buildPublicPayload(state.cache, { cache_status: 'stale_revalidating', fetched_at: state.fetched_at }),
      200,
      'no-store',
      reqOrigin
    );
  }

  const refreshOutcome = await runRefresh();
  if (refreshOutcome.ok) {
    return jsonResponse(
      buildPublicPayload(refreshOutcome.cache, { cache_status: 'refreshed', fetched_at: refreshOutcome.fetched_at }),
      200,
      'public, max-age=300, stale-while-revalidate=600',
      reqOrigin
    );
  }

  if (staleNotExpired) {
    return jsonResponse(
      buildPublicPayload(state.cache, { cache_status: 'stale_fallback', fetched_at: state.fetched_at }),
      200,
      'no-store',
      reqOrigin
    );
  }

  return jsonResponse(
    {
      ok: true,
      enabled: false,
      reason: (hasValidCache && cacheAgeDays > STALE_MAX_AGE_DAYS) ? 'stale_expired' : refreshOutcome.reason
    },
    200,
    'no-store',
    reqOrigin
  );
}
