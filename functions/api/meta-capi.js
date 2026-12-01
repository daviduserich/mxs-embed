import {
  ALLOWED_EVENT_NAMES,
  GATE_TTL_SECONDS,
  isAllowedHost,
  resolveTenantFromPathname,
  extractClientIp,
  maskIpPrefix,
  normalizeUserAgent,
  detectBotUserAgent,
  sha256Hex,
  hmacSha256Hex,
  constantTimeEqual,
  generateRandomHex,
  verifyGateCookie
} from '../lib/meta-capi-config.js';

const MAX_BODY_BYTES = 8192;
const MAX_EVENTS_PER_JTI = 10;
const META_GRAPH_VERSION = 'v21.0';
const META_TIMEOUT_MS = 8000;
const SUPABASE_RPC_TIMEOUT_MS = 4000;

const jtiQuotaMap = new Map();
const rejectLogLimiter = new Map();

export function resetEdgeStateForTests() {
  jtiQuotaMap.clear();
  rejectLogLimiter.clear();
}

function jsonRes(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
      ...extraHeaders
    }
  });
}

function tryParseUrl(raw) {
  if (!raw || typeof raw !== 'string') return null;
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

function normalizePhoneCH(rawPhone) {
  const digits = String(rawPhone || '').replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0') && digits.length === 10) {
    return `41${digits.slice(1)}`;
  }
  return digits;
}

function sanitizeCookieParam(val) {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > 255 || /[\r\n\x00-\x1f]/.test(trimmed)) return '';
  return trimmed;
}

function checkAndRecordJtiQuota(jti, eventName, channel, eventId, nowSeconds) {
  if (jtiQuotaMap.size > 4000) {
    for (const [k, entry] of jtiQuotaMap.entries()) {
      if (nowSeconds - entry.ts > GATE_TTL_SECONDS) {
        jtiQuotaMap.delete(k);
      }
    }
    if (jtiQuotaMap.size > 4000) {
      const oldestKey = jtiQuotaMap.keys().next().value;
      if (oldestKey) jtiQuotaMap.delete(oldestKey);
    }
  }

  let entry = jtiQuotaMap.get(jti);
  if (!entry || nowSeconds - entry.ts > GATE_TTL_SECONDS) {
    entry = { ts: nowSeconds, count: 0, keys: new Map() };
  }

  const dedupKey = `${eventName}::${channel || ''}`;
  const prevEventId = entry.keys.get(dedupKey);
  if (prevEventId) {
    if (prevEventId === eventId) {
      return { allowed: true, duplicate: true };
    }
    return { allowed: false, reason: 'jti_channel_quota' };
  }

  if (entry.count >= MAX_EVENTS_PER_JTI) {
    return { allowed: false, reason: 'jti_total_quota' };
  }

  entry.count += 1;
  entry.keys.set(dedupKey, eventId);
  jtiQuotaMap.set(jti, entry);
  return { allowed: true, duplicate: false };
}

function canLogReject(ipKey, nowMs) {
  if (rejectLogLimiter.size > 2000) {
    for (const [k, v] of rejectLogLimiter.entries()) {
      if (nowMs > v.resetAt) rejectLogLimiter.delete(k);
    }
  }
  let entry = rejectLogLimiter.get(ipKey);
  if (!entry || nowMs > entry.resetAt) {
    entry = { count: 0, resetAt: nowMs + 60000 };
  }
  if (entry.count >= 5) {
    return false;
  }
  entry.count += 1;
  rejectLogLimiter.set(ipKey, entry);
  return true;
}

async function computeIpHash(env, clientIp) {
  const salt = env?.META_CAPI_LOG_SALT;
  if (!salt || !clientIp) return null;
  const masked = maskIpPrefix(clientIp);
  return (await hmacSha256Hex(salt, masked)).slice(0, 32);
}

function extractShortMetaError(status, data) {
  const code = data?.error?.code ? ` code=${data.error.code}` : '';
  const subcode = data?.error?.error_subcode ? ` sub=${data.error.error_subcode}` : '';
  const msg = data?.error?.type ? ` ${data.error.type}` : '';
  return `HTTP ${status}${code}${subcode}${msg}`.trim().slice(0, 200);
}

async function logToSupabaseRpc(env, payload) {
  const supabaseUrl = env?.SUPABASE_URL;
  const supabaseAnonKey = env?.SUPABASE_ANON_KEY;
  const ingestKey = env?.META_CAPI_INGEST_KEY;
  if (!supabaseUrl || !supabaseAnonKey || !ingestKey) {
    console.error('[meta-capi] Missing SUPABASE_URL, SUPABASE_ANON_KEY or META_CAPI_INGEST_KEY for RPC log');
    return;
  }
  try {
    const res = await fetch(`${supabaseUrl.replace(/\/+$/, '')}/rest/v1/rpc/log_meta_capi_event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`
      },
      body: JSON.stringify({
        p_ingest_key: ingestKey,
        ...payload
      }),
      signal: AbortSignal.timeout(SUPABASE_RPC_TIMEOUT_MS)
    });
    if (!res.ok) {
      console.error('[meta-capi] Supabase RPC log failed with status:', res.status);
    }
  } catch (err) {
    console.error('[meta-capi] Supabase RPC log exception:', err?.message || String(err));
  }
}

function scheduleWaitUntil(context, promise) {
  if (context && typeof context.waitUntil === 'function') {
    context.waitUntil(promise);
  }
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  // 1. Host-Allowlist (strikt gegen *.pages.dev & fremde Hosts)
  if (!isAllowedHost(url.hostname)) {
    return jsonRes({ ok: false, error: 'forbidden_host' }, 403);
  }

  // 2. Methoden-Guard + OPTIONS Origin-Check
  if (request.method === 'OPTIONS') {
    const originHeader = (request.headers.get('Origin') || '').trim();
    const originUrl = tryParseUrl(originHeader);
    if (!originUrl || originUrl.origin !== url.origin) {
      return jsonRes({ ok: false, error: 'forbidden_origin' }, 403);
    }
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': url.origin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin'
      }
    });
  }

  if (request.method !== 'POST') {
    return jsonRes({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'POST, OPTIONS' });
  }

  // 3. Origin & Referer exakt via new URL(...).origin pruefen
  const originHeader = (request.headers.get('Origin') || '').trim();
  if (originHeader) {
    const originUrl = tryParseUrl(originHeader);
    if (!originUrl || originUrl.origin !== url.origin) {
      return jsonRes({ ok: false, error: 'forbidden_origin' }, 403);
    }
  }

  const refererHeader = (request.headers.get('Referer') || '').trim();
  const refUrl = tryParseUrl(refererHeader);
  if (!refUrl || refUrl.origin !== url.origin) {
    return jsonRes({ ok: false, error: 'forbidden_referer' }, 403);
  }

  // 4. Body-Limit 8192 Bytes & JSON-Parsing (unterstuetzt application/json & text/plain sendBeacon)
  const contentLengthHeader = request.headers.get('Content-Length');
  if (contentLengthHeader !== null && Number(contentLengthHeader) > MAX_BODY_BYTES) {
    return jsonRes({ ok: false, error: 'payload_too_large' }, 413);
  }

  let rawText = '';
  try {
    rawText = await request.text();
  } catch {
    return jsonRes({ ok: false, error: 'invalid_body' }, 400);
  }

  if (new TextEncoder().encode(rawText).byteLength > MAX_BODY_BYTES) {
    return jsonRes({ ok: false, error: 'payload_too_large' }, 413);
  }

  let body;
  try {
    body = JSON.parse(rawText);
  } catch {
    return jsonRes({ ok: false, error: 'invalid_json' }, 400);
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonRes({ ok: false, error: 'invalid_json_object' }, 400);
  }

  // 5. Strikte typeof === 'string' Typchecks
  const requiredStrings = ['event_name', 'event_id', 'event_source_url'];
  for (const field of requiredStrings) {
    if (typeof body[field] !== 'string' || body[field].trim().length === 0) {
      return jsonRes({ ok: false, error: `invalid_${field}` }, 400);
    }
  }

  const optionalStrings = ['channel', 'fbp', 'fbc', 'fn', 'ln', 'ph', 'external_id', 'test_event_code', 'tenant'];
  for (const field of optionalStrings) {
    if (body[field] !== undefined && body[field] !== null && typeof body[field] !== 'string') {
      return jsonRes({ ok: false, error: `invalid_type_${field}` }, 400);
    }
  }

  if (body.is_canary !== undefined && typeof body.is_canary !== 'boolean') {
    return jsonRes({ ok: false, error: 'invalid_type_is_canary' }, 400);
  }

  const eventName = body.event_name.trim();
  const eventId = body.event_id.trim();
  if (!ALLOWED_EVENT_NAMES.has(eventName) || eventId.length > 128) {
    return jsonRes({ ok: false, error: 'invalid_event_params' }, 400);
  }

  // 6. Serverseitige Pfad-Tenant-Ableitung aus event_source_url + Referer
  const srcUrl = tryParseUrl(body.event_source_url.trim());
  if (!srcUrl || srcUrl.origin !== url.origin) {
    return jsonRes({ ok: false, error: 'forbidden_source_url' }, 403);
  }

  const tenantCfg = resolveTenantFromPathname(srcUrl.pathname);
  if (!tenantCfg) {
    return jsonRes({ ok: false, error: 'unknown_tenant' }, 403);
  }

  if (refUrl.pathname && refUrl.pathname !== '/') {
    const refTenant = resolveTenantFromPathname(refUrl.pathname);
    if (!refTenant || refTenant.tenant !== tenantCfg.tenant) {
      return jsonRes({ ok: false, error: 'referer_tenant_mismatch' }, 403);
    }
  }

  if (typeof body.tenant === 'string' && body.tenant.trim() !== '' && body.tenant.trim() !== tenantCfg.tenant) {
    return jsonRes({ ok: false, error: 'tenant_mismatch' }, 403);
  }

  const clientIp = extractClientIp(request);
  const ua = request.headers.get('User-Agent') || '';
  const cleanEventSourceUrl = `${srcUrl.origin}${srcUrl.pathname}`;
  const channel = typeof body.channel === 'string' ? body.channel.trim().slice(0, 64) : null;
  const safeUa = normalizeUserAgent(ua);
  const nowMs = Date.now();
  const nowSeconds = Math.floor(nowMs / 1000);
  const ipHashPromise = computeIpHash(env, clientIp);
  const countryHashPromise = sha256Hex('ch');

  const logRejectAsync = async (reason, statusForLog = null) => {
    const ipLimiterKey = maskIpPrefix(clientIp) || 'unknown';
    if (!canLogReject(ipLimiterKey, nowMs)) return;
    const [ipHash, countryHash] = await Promise.all([ipHashPromise, countryHashPromise]);
    await logToSupabaseRpc(env, {
      p_tenant: tenantCfg.tenant,
      p_pixel_id: tenantCfg.pixelId,
      p_event_name: eventName,
      p_event_id: eventId,
      p_event_source_url: cleanEventSourceUrl,
      p_channel: channel,
      p_jti: null,
      p_has_fbp: false,
      p_has_fbc: false,
      p_has_fn: false,
      p_has_ph: false,
      p_ip_hash: ipHash,
      p_user_agent: safeUa,
      p_country_hash: countryHash,
      p_is_bot: false,
      p_bot_reason: null,
      p_test_mode: false,
      p_is_canary: false,
      p_meta_forwarded: false,
      p_meta_http_status: statusForLog,
      p_meta_error: null,
      p_reject_reason: reason
    });
  };

  // 7. Gate-Secret & HMAC-Cookie-Verifikation
  const gateSecret = env?.META_CAPI_GATE_SECRET;
  if (!gateSecret) {
    console.error('[meta-capi] Missing META_CAPI_GATE_SECRET');
    scheduleWaitUntil(context, logRejectAsync('missing_gate_secret', 500));
    return jsonRes({ ok: false, error: 'server_misconfigured' }, 500);
  }

  const gateResult = await verifyGateCookie(request.headers.get('Cookie') || '', {
    secret: gateSecret,
    ip: clientIp,
    ua,
    expectedTenant: tenantCfg.tenant,
    nowSeconds
  });

  if (!gateResult.valid) {
    scheduleWaitUntil(context, logRejectAsync(`invalid_gate:${gateResult.reason}`, 403));
    return jsonRes({ ok: false, error: 'invalid_gate' }, 403);
  }

  // 8. Bot-Filter (WhatsApp/ nur Bot ohne Mozilla/5.0; In-App-Browser & Cubot passieren)
  const botInfo = detectBotUserAgent(ua);
  const fbp = sanitizeCookieParam(body.fbp);
  const fbc = sanitizeCookieParam(body.fbc);
  const hasFn = typeof body.fn === 'string' && body.fn.trim().length > 0;
  const hasPh = normalizePhoneCH(body.ph || '').length >= 8;

  if (botInfo.isBot) {
    scheduleWaitUntil(
      context,
      (async () => {
        const [ipHash, countryHash] = await Promise.all([ipHashPromise, countryHashPromise]);
        await logToSupabaseRpc(env, {
          p_tenant: tenantCfg.tenant,
          p_pixel_id: tenantCfg.pixelId,
          p_event_name: eventName,
          p_event_id: eventId,
          p_event_source_url: cleanEventSourceUrl,
          p_channel: channel,
          p_jti: gateResult.jti,
          p_has_fbp: Boolean(fbp),
          p_has_fbc: Boolean(fbc),
          p_has_fn: hasFn,
          p_has_ph: hasPh,
          p_ip_hash: ipHash,
          p_user_agent: safeUa,
          p_country_hash: countryHash,
          p_is_bot: true,
          p_bot_reason: botInfo.reason,
          p_test_mode: false,
          p_is_canary: false,
          p_meta_forwarded: false,
          p_meta_http_status: null,
          p_meta_error: null,
          p_reject_reason: null
        });
      })()
    );
    return jsonRes({ ok: true, forwarded: false, bot: true }, 200);
  }

  // 9. Test-Code- & Canary-Validierung
  const testEventCode = typeof body.test_event_code === 'string' ? body.test_event_code.trim() : '';
  let testMode = false;
  if (testEventCode) {
    const allowedTestCode = env?.META_CAPI_TEST_CODE;
    if (!allowedTestCode || !constantTimeEqual(testEventCode, allowedTestCode)) {
      scheduleWaitUntil(context, logRejectAsync('invalid_test_code', 403));
      return jsonRes({ ok: false, error: 'invalid_test_code' }, 403);
    }
    testMode = true;
  }

  const isCanary = body.is_canary === true;
  if (isCanary && !testMode) {
    scheduleWaitUntil(context, logRejectAsync('forbidden_canary_without_test_code', 403));
    return jsonRes({ ok: false, error: 'forbidden_canary' }, 403);
  }

  // 10. Edge-JTI-Quota-Schutz (fuer Live-Events)
  if (!testMode && !isCanary) {
    const quota = checkAndRecordJtiQuota(gateResult.jti, eventName, channel, eventId, nowSeconds);
    if (!quota.allowed) {
      scheduleWaitUntil(context, logRejectAsync(quota.reason, 403));
      return jsonRes({ ok: false, error: 'quota_exceeded' }, 403);
    }
  }

  // 11. Meta-Token pruefen
  const metaToken = env?.[tenantCfg.tokenEnvKey];
  if (!metaToken) {
    console.error('[meta-capi] Missing Meta token env:', tenantCfg.tokenEnvKey);
    scheduleWaitUntil(context, logRejectAsync('missing_meta_token', 500));
    return jsonRes({ ok: false, error: 'server_misconfigured' }, 500);
  }

  // 12. revDSG SHA-256 PII Hashing fuer Meta
  const [countryHash, ipHash] = await Promise.all([countryHashPromise, ipHashPromise]);
  const userData = {
    country: [countryHash]
  };
  if (clientIp) userData.client_ip_address = clientIp;
  if (ua) userData.client_user_agent = ua;
  if (fbp) userData.fbp = fbp;
  if (fbc) userData.fbc = fbc;

  if (hasFn) {
    userData.fn = [await sha256Hex(body.fn.trim().toLowerCase())];
  }
  if (typeof body.ln === 'string' && body.ln.trim().length > 0) {
    userData.ln = [await sha256Hex(body.ln.trim().toLowerCase())];
  }
  const normPhone = normalizePhoneCH(body.ph || '');
  if (normPhone.length >= 8) {
    userData.ph = [await sha256Hex(normPhone)];
  }
  if (typeof body.external_id === 'string' && body.external_id.trim().length > 0) {
    userData.external_id = [await sha256Hex(body.external_id.trim())];
  }

  const eventEntry = {
    event_name: eventName,
    event_time: nowSeconds,
    action_source: 'website',
    event_id: eventId,
    event_source_url: cleanEventSourceUrl,
    user_data: userData
  };
  if (channel) {
    eventEntry.custom_data = { content_name: channel };
  }

  const metaPayload = {
    data: [eventEntry]
  };
  if (testMode) {
    metaPayload.test_event_code = testEventCode;
  }

  // 13. Meta Graph API v21.0 Call (Authorization: Bearer, 8s Timeout, kein Retry)
  let metaForwarded = false;
  let metaHttpStatus = null;
  let metaError = null;

  try {
    const metaRes = await fetch(
      `https://graph.facebook.com/${META_GRAPH_VERSION}/${tenantCfg.pixelId}/events`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${metaToken}`
        },
        body: JSON.stringify(metaPayload),
        signal: AbortSignal.timeout(META_TIMEOUT_MS)
      }
    );
    metaHttpStatus = metaRes.status;
    let metaJson = null;
    try {
      metaJson = await metaRes.json();
    } catch {
      metaJson = null;
    }

    if (metaRes.ok && metaJson && Number(metaJson.events_received || 0) >= 1) {
      metaForwarded = true;
    } else {
      metaError = extractShortMetaError(metaRes.status, metaJson);
    }
  } catch (err) {
    metaHttpStatus = 0;
    metaError = `fetch_error: ${err?.message || 'timeout'}`.slice(0, 200);
  }

  // 14. Asynchrones Supabase RPC Log via waitUntil (4s Timeout)
  scheduleWaitUntil(
    context,
    logToSupabaseRpc(env, {
      p_tenant: tenantCfg.tenant,
      p_pixel_id: tenantCfg.pixelId,
      p_event_name: eventName,
      p_event_id: eventId,
      p_event_source_url: cleanEventSourceUrl,
      p_channel: channel,
      p_jti: gateResult.jti,
      p_has_fbp: Boolean(fbp),
      p_has_fbc: Boolean(fbc),
      p_has_fn: hasFn,
      p_has_ph: normPhone.length >= 8,
      p_ip_hash: ipHash,
      p_user_agent: safeUa,
      p_country_hash: countryHash,
      p_is_bot: false,
      p_bot_reason: null,
      p_test_mode: testMode,
      p_is_canary: isCanary,
      p_meta_forwarded: metaForwarded,
      p_meta_http_status: metaHttpStatus,
      p_meta_error: metaError,
      p_reject_reason: null
    })
  );

  if (!metaForwarded) {
    return jsonRes({ ok: false, forwarded: false }, 502);
  }

  return jsonRes(
    {
      ok: true,
      forwarded: true,
      event_id: eventId,
      test_mode: testMode
    },
    200
  );
}
