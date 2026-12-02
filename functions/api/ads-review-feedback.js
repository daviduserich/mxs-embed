/**
 * mXs Ads Studio – Edge Feedback & Approval API (/api/ads-review-feedback)
 * Canary: BACKEND-DB-2026-V1
 */

import {
  AD_ID_RE,
  SUPABASE_RPC_TIMEOUT_MS,
  UUID_RE,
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

async function callSupabaseRpc(env, fnName, payload) {
  const rpcUrl = `${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/${fnName}`;
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': env.SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${env.SUPABASE_ANON_KEY}`
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(SUPABASE_RPC_TIMEOUT_MS)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error((data && (data.message || data.error)) || `Supabase RPC HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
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

  const sess = await verifySessionCookie(request.headers.get('Cookie') || '', { env, url });
  if (!sess.valid) {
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
      const data = await callSupabaseRpc(env, 'get_ads_review_events', {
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
    if (new TextEncoder().encode(scRaw).length > 8192) {
      return jsonRes({ ok: false, error: 'selected_config exceeds 8192 bytes limit' }, 400);
    }
    if (selectedConfig.author_name !== undefined && selectedConfig.author_name !== null) {
      if (typeof selectedConfig.author_name !== 'string' || selectedConfig.author_name.trim().length > 80) {
        return jsonRes({ ok: false, error: 'Invalid author_name (max 80 chars)' }, 400);
      }
    }
    if (selectedConfig.kind === 'copy_note') {
      if (decision !== 'changes_requested') {
        return jsonRes({ ok: false, error: 'copy_note requires decision changes_requested' }, 400);
      }
      if (typeof selectedConfig.author_name !== 'string' || selectedConfig.author_name.trim().length < 2 || selectedConfig.author_name.trim().length > 80) {
        return jsonRes({ ok: false, error: 'copy_note requires author_name (2..80 chars)' }, 400);
      }
      if (!ALLOWED_COPY_NOTE_FIELDS.has(selectedConfig.target_field)) {
        return jsonRes({ ok: false, error: 'Invalid target_field for copy_note' }, 400);
      }
      const rawIdx = selectedConfig.target_index;
      const idx = typeof rawIdx === 'number'
        ? rawIdx
        : (typeof rawIdx === 'string' && rawIdx.trim() !== '' ? Number(rawIdx.trim()) : NaN);
      if (!Number.isInteger(idx) || idx < 1 || idx > 5) {
        return jsonRes({ ok: false, error: 'Invalid target_index for copy_note (integer 1..5 required)' }, 400);
      }
      if (typeof body?.comment !== 'string' || body.comment.trim().length < 2 || body.comment.trim().length > 1000) {
        return jsonRes({ ok: false, error: 'copy_note requires comment (2..1000 chars)' }, 400);
      }
      if (selectedConfig.target_snapshot !== undefined && selectedConfig.target_snapshot !== null) {
        if (typeof selectedConfig.target_snapshot !== 'string' || selectedConfig.target_snapshot.length > 500) {
          return jsonRes({ ok: false, error: 'Invalid target_snapshot (max 500 chars)' }, 400);
        }
      }
    } else if (selectedConfig.kind === 'design_note') {
      if (adId === '__pool__') {
        return jsonRes({ ok: false, error: 'design_note cannot target __pool__' }, 400);
      }
      if (decision !== 'changes_requested') {
        return jsonRes({ ok: false, error: 'design_note requires decision changes_requested' }, 400);
      }
      if (typeof selectedConfig.author_name !== 'string' || selectedConfig.author_name.trim().length < 2 || selectedConfig.author_name.trim().length > 80) {
        return jsonRes({ ok: false, error: 'design_note requires author_name (2..80 chars)' }, 400);
      }
      if (typeof body?.comment !== 'string' || body.comment.trim().length < 2 || body.comment.trim().length > 1000) {
        return jsonRes({ ok: false, error: 'design_note requires comment (2..1000 chars)' }, 400);
      }
      if (!ALLOWED_DESIGN_FORMATS.has(selectedConfig.format)) {
        return jsonRes({ ok: false, error: 'Invalid format for design_note' }, 400);
      }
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

  const clientIp = getClientIp(request, url);
  let ipHash = null;
  if (clientIp) {
    const subkeys = await deriveSubkeys(env.ADS_REVIEW_SESSION_SECRET);
    ipHash = await computeIpHash(subkeys.ipHashKey, clientIp);
  }

  try {
    const resData = await callSupabaseRpc(env, 'log_ads_review_event', {
      p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
      p_client_slug: slug,
      p_ad_id: adId,
      p_decision: decision,
      p_request_id: requestId,
      p_comment: comment || null,
      p_reviewer_scope: sess.scope,
      p_selected_config: selectedConfig,
      p_ip_hash: ipHash
    });
    return jsonRes(resData, 200);
  } catch (err) {
    return jsonRes({ ok: false, error: `Feedback persistence error: ${err.message}` }, 502);
  }
}
