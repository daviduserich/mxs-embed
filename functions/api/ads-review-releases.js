/**
 * mXs Ads Studio – Read-Only Edge API fuer unveraenderliche Meta-Releases (/api/ads-review-releases)
 * Canary: BACKEND-DB-2026-V1 | LANG-CH-2026-V1
 */

import {
  callSupabaseAdsRpc,
  isAllowedAdsOriginHost,
  isAuthConfigured,
  isValidSlug,
  verifySessionCookie,
  withAdsSecurityHeaders
} from '../lib/ads-review-auth.js';

function jsonRes(body, status = 200) {
  return withAdsSecurityHeaders(
    new Response(JSON.stringify(body), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8'
      }
    })
  );
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (!isAllowedAdsOriginHost(url.hostname)) {
    return withAdsSecurityHeaders(new Response('Not Found', { status: 404 }));
  }

  if (!isAuthConfigured(env)) {
    return jsonRes({ ok: false, error: 'Auth configuration incomplete' }, 503);
  }

  if (request.method !== 'GET') {
    return jsonRes({ ok: false, error: 'Method not allowed' }, 405);
  }

  const sess = await verifySessionCookie(request.headers.get('Cookie') || '', {
    env,
    url,
    liveCheck: true
  });
  if (!sess.valid) {
    if (sess.reason === 'session_check_failed') {
      return jsonRes({ ok: false, error: 'Session verification unavailable', reason: sess.reason }, 503);
    }
    return jsonRes({ ok: false, error: 'Unauthorized', reason: sess.reason }, 401);
  }

  const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
  if (!isValidSlug(slug)) {
    return jsonRes({ ok: false, error: 'Invalid slug' }, 400);
  }
  if (sess.scope !== '*' && sess.scope !== `client:${slug}`) {
    return jsonRes({ ok: false, error: 'Forbidden tenant scope' }, 403);
  }

  const rawLimit = Number(url.searchParams.get('limit') || '50');
  const limit = Number.isInteger(rawLimit) ? Math.min(Math.max(rawLimit, 1), 100) : 50;

  try {
    const data = await callSupabaseAdsRpc(env, 'get_ads_releases', {
      p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
      p_client_slug: slug,
      p_limit: limit
    });
    return jsonRes({
      ok: true,
      releases: Array.isArray(data?.releases) ? data.releases : []
    }, 200);
  } catch (err) {
    return jsonRes({ ok: false, error: `Upstream releases error: ${err.message}` }, 502);
  }
}
