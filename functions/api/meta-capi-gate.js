import {
  isAllowedHost,
  resolveTenantFromPathname,
  extractClientIp,
  detectBotUserAgent,
  signGateCookie,
  buildGateSetCookieHeader
} from '../lib/meta-capi-config.js';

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

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'GET') {
    return jsonRes({ ok: false, error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  }

  const url = new URL(request.url);
  if (!isAllowedHost(url.hostname)) {
    return jsonRes({ ok: false, error: 'forbidden_host' }, 403);
  }

  const secFetchSite = (request.headers.get('Sec-Fetch-Site') || '').trim().toLowerCase();
  if (secFetchSite === 'cross-site') {
    return jsonRes({ ok: false, error: 'forbidden_fetch_site' }, 403);
  }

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

  if (refUrl.pathname.includes('/cockpit') || refUrl.searchParams.get('studio') === 'true') {
    return jsonRes({ ok: false, error: 'forbidden_studio_context' }, 403);
  }

  let tenantCfg = resolveTenantFromPathname(refUrl.pathname);
  if (!tenantCfg && (refUrl.pathname === '/' || refUrl.pathname === '')) {
    const pathParam = (url.searchParams.get('path') || '').trim();
    if (pathParam && !pathParam.includes('/cockpit')) {
      tenantCfg = resolveTenantFromPathname(pathParam);
    }
  }
  if (!tenantCfg) {
    return jsonRes({ ok: false, error: 'forbidden_tenant' }, 403);
  }

  const ua = request.headers.get('User-Agent') || '';
  const botInfo = detectBotUserAgent(ua);
  if (botInfo.isBot) {
    return jsonRes({ ok: false, error: 'forbidden_bot' }, 403);
  }

  const gateSecret = env?.META_CAPI_GATE_SECRET;
  if (!gateSecret) {
    console.error('[meta-capi-gate] Missing META_CAPI_GATE_SECRET');
    return jsonRes({ ok: false, error: 'server_misconfigured' }, 500);
  }

  const ip = extractClientIp(request);
  const { token } = await signGateCookie({
    secret: gateSecret,
    ip,
    ua,
    tenant: tenantCfg.tenant
  });

  return jsonRes(
    { ok: true, tenant: tenantCfg.tenant },
    200,
    { 'Set-Cookie': buildGateSetCookieHeader(token) }
  );
}
