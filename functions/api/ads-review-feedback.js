/**
 * mXs Ads Studio – Edge Feedback & Approval API (/api/ads-review-feedback)
 * Canary: BACKEND-DB-2026-V1 | LANG-CH-2026-V1
 */

import {
  AD_ID_RE,
  UUID_RE,
  callSupabaseAdsRpc,
  computeIpHash,
  deriveSubkeys,
  getClientIp,
  isAllowedAdsOriginHost,
  isAuthConfigured,
  isOriginAllowed,
  isValidSlug,
  verifySessionCookie,
  withAdsSecurityHeaders
} from '../lib/ads-review-auth.js';

const ALLOWED_DECISIONS = new Set(['approved', 'changes_requested', 'pool_note']);
const ALLOWED_COPY_NOTE_FIELDS = new Set(['primary', 'headline', 'description']);
const ALLOWED_DESIGN_FORMATS = new Set(['4x5', '1x1', '9x16']);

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

  if (request.method === 'GET') {
    const slug = String(url.searchParams.get('slug') || '').trim().toLowerCase();
    if (!isValidSlug(slug)) {
      return jsonRes({ ok: false, error: 'Invalid slug' }, 400);
    }
    if (sess.scope !== '*' && sess.scope !== `client:${slug}`) {
      return jsonRes({ ok: false, error: 'Forbidden tenant scope' }, 403);
    }
    try {
      const data = await callSupabaseAdsRpc(env, 'get_ads_review_events', {
        p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
        p_client_slug: slug,
        p_limit: 100
      });
      return jsonRes({
        ok: true,
        events: Array.isArray(data?.events) ? data.events : [],
        ad_statuses: data?.ad_statuses && typeof data.ad_statuses === 'object' ? data.ad_statuses : {}
      }, 200);
    } catch (err) {
      return jsonRes({ ok: false, error: `Upstream feedback error: ${err.message}` }, 502);
    }
  }

  if (request.method !== 'POST') {
    return jsonRes({ ok: false, error: 'Method not allowed' }, 405);
  }

  if (!isOriginAllowed(request, url)) {
    return jsonRes({ ok: false, error: 'Forbidden origin' }, 403);
  }

  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  if (!ct.includes('application/json')) {
    return jsonRes({ ok: false, error: 'Content-Type application/json required' }, 415);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonRes({ ok: false, error: 'Invalid JSON body' }, 400);
  }

  const slug = String(body?.client_slug || '').trim().toLowerCase();
  const adId = String(body?.ad_id || '').trim().toLowerCase();
  const decision = String(body?.decision || '').trim();
  const requestId = String(body?.request_id || '').trim();
  const comment = body?.comment == null ? '' : String(body.comment).slice(0, 2000);
  const rawSelectedConfig = body?.selected_config;

  if (rawSelectedConfig !== undefined && rawSelectedConfig !== null && (typeof rawSelectedConfig !== 'object' || Array.isArray(rawSelectedConfig))) {
    return jsonRes({ ok: false, error: 'selected_config must be an object or null' }, 400);
  }
  const selectedConfig = (rawSelectedConfig && typeof rawSelectedConfig === 'object')
    ? rawSelectedConfig
    : null;

  if (selectedConfig !== null) {
    let scRaw = '';
    try {
      scRaw = JSON.stringify(selectedConfig);
    } catch {
      return jsonRes({ ok: false, error: 'Invalid selected_config' }, 400);
    }
    if (new TextEncoder().encode(scRaw).length > 6144) {
      return jsonRes({ ok: false, error: 'selected_config exceeds 6144 bytes limit' }, 400);
    }
  }

  const enrichedConfig = selectedConfig ? { ...selectedConfig } : {};
  const sessionDisplayName = typeof sess.user?.display_name === 'string'
    ? sess.user.display_name.trim().slice(0, 80)
    : '';

  if (sessionDisplayName) {
    enrichedConfig.author_name = sessionDisplayName;
  } else if (enrichedConfig.author_name !== undefined && enrichedConfig.author_name !== null) {
    if (typeof enrichedConfig.author_name !== 'string' || enrichedConfig.author_name.trim().length > 80) {
      return jsonRes({ ok: false, error: 'Invalid author_name (max 80 chars)' }, 400);
    }
  }

  if (enrichedConfig.kind === 'copy_note') {
    if (decision !== 'changes_requested') {
      return jsonRes({ ok: false, error: 'copy_note requires decision changes_requested' }, 400);
    }
    if (typeof enrichedConfig.author_name !== 'string' || enrichedConfig.author_name.trim().length < 2 || enrichedConfig.author_name.trim().length > 80) {
      return jsonRes({ ok: false, error: 'copy_note requires author_name (2..80 chars)' }, 400);
    }
    if (!ALLOWED_COPY_NOTE_FIELDS.has(enrichedConfig.target_field)) {
      return jsonRes({ ok: false, error: 'Invalid target_field for copy_note' }, 400);
    }
    const rawIdx = enrichedConfig.target_index;
    const idx = typeof rawIdx === 'number'
      ? rawIdx
      : (typeof rawIdx === 'string' && rawIdx.trim() !== '' ? Number(rawIdx.trim()) : NaN);
    if (!Number.isInteger(idx) || idx < 1 || idx > 5) {
      return jsonRes({ ok: false, error: 'Invalid target_index for copy_note (integer 1..5 required)' }, 400);
    }
    if (typeof body?.comment !== 'string' || body.comment.trim().length < 2 || body.comment.trim().length > 1000) {
      return jsonRes({ ok: false, error: 'copy_note requires comment (2..1000 chars)' }, 400);
    }
    if (enrichedConfig.target_snapshot !== undefined && enrichedConfig.target_snapshot !== null) {
      if (typeof enrichedConfig.target_snapshot !== 'string' || enrichedConfig.target_snapshot.length > 500) {
        return jsonRes({ ok: false, error: 'Invalid target_snapshot (max 500 chars)' }, 400);
      }
    }
  } else if (enrichedConfig.kind === 'design_note') {
    if (adId === '__pool__') {
      return jsonRes({ ok: false, error: 'design_note cannot target __pool__' }, 400);
    }
    if (decision !== 'changes_requested') {
      return jsonRes({ ok: false, error: 'design_note requires decision changes_requested' }, 400);
    }
    if (typeof enrichedConfig.author_name !== 'string' || enrichedConfig.author_name.trim().length < 2 || enrichedConfig.author_name.trim().length > 80) {
      return jsonRes({ ok: false, error: 'design_note requires author_name (2..80 chars)' }, 400);
    }
    if (typeof body?.comment !== 'string' || body.comment.trim().length < 2 || body.comment.trim().length > 1000) {
      return jsonRes({ ok: false, error: 'design_note requires comment (2..1000 chars)' }, 400);
    }
    if (!ALLOWED_DESIGN_FORMATS.has(enrichedConfig.format)) {
      return jsonRes({ ok: false, error: 'Invalid format for design_note' }, 400);
    }
  }

  if (!isValidSlug(slug)) {
    return jsonRes({ ok: false, error: 'Invalid client_slug' }, 400);
  }
  if (!AD_ID_RE.test(adId)) {
    return jsonRes({ ok: false, error: 'Invalid ad_id' }, 400);
  }
  if (!ALLOWED_DECISIONS.has(decision)) {
    return jsonRes({ ok: false, error: 'Invalid decision' }, 400);
  }
  if (!UUID_RE.test(requestId)) {
    return jsonRes({ ok: false, error: 'Valid UUID request_id required' }, 400);
  }
  if (sess.scope !== '*' && sess.scope !== `client:${slug}`) {
    return jsonRes({ ok: false, error: 'Forbidden tenant scope' }, 403);
  }

  enrichedConfig.authenticated_user = {
    id: sess.user?.id || null,
    username: sess.user?.username || 'admin',
    display_name: sessionDisplayName || null,
    role: sess.user?.role || 'admin'
  };

  const clientIp = getClientIp(request, url);
  let ipHash = null;
  if (clientIp) {
    const subkeys = await deriveSubkeys(env.ADS_REVIEW_SESSION_SECRET);
    ipHash = await computeIpHash(subkeys.ipHashKey, clientIp);
  }

  try {
    const resData = await callSupabaseAdsRpc(env, 'log_ads_review_event', {
      p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
      p_client_slug: slug,
      p_ad_id: adId,
      p_decision: decision,
      p_request_id: requestId,
      p_comment: comment || null,
      p_reviewer_scope: sess.scope,
      p_selected_config: enrichedConfig,
      p_ip_hash: ipHash
    });
    return jsonRes(resData, 200);
  } catch (err) {
    return jsonRes({ ok: false, error: `Feedback persistence error: ${err.message}` }, 502);
  }
}
