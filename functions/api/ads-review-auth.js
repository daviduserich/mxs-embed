/**
 * mXs Ads Studio – Edge Auth API (/api/ads-review-auth)
 * Canary: BACKEND-DB-2026-V1
 */

import { constantTimeEqual } from '../lib/meta-capi-config.js';
import {
  SUPABASE_RPC_TIMEOUT_MS,
  buildSessionClearCookieHeader,
  buildSessionSetCookieHeader,
  computeIpHash,
  deriveSubkeys,
  getClientIp,
  isAllowedAdsOriginHost,
  isAuthConfigured,
  isOriginAllowed,
  isValidSlug,
  parseClientPasswords,
  signSessionToken,
  verifySessionCookie,
  withAdsSecurityHeaders
} from '../lib/ads-review-auth.js';

const LOGIN_JS_BODY = `
(function () {
  var root = document.getElementById('ads-login-root');
  var form = document.getElementById('ads-login-form');
  var pwInput = document.getElementById('ads-pw-input');
  var btn = document.getElementById('ads-login-btn');
  var errBox = document.getElementById('ads-login-err');
  if (!root || !form || !pwInput || !btn || !errBox) return;

  var slug = root.getAttribute('data-slug') || 'admin';
  var redirectTarget = root.getAttribute('data-redirect') || '/ads-review/';

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    errBox.style.display = 'none';
    errBox.textContent = '';
    btn.disabled = true;
    try {
      var res = await fetch('/api/ads-review-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: slug, password: pwInput.value || '' })
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok || !data || !data.ok) {
        errBox.textContent = (data && data.error) || ('Anmeldung fehlgeschlagen (' + res.status + ')');
        errBox.style.display = 'block';
        btn.disabled = false;
        return;
      }
      window.location.assign(redirectTarget);
    } catch (err) {
      errBox.textContent = 'Netzwerkfehler bei der Anmeldung.';
      errBox.style.display = 'block';
      btn.disabled = false;
    }
  });
})();
`.trim();

function jsonRes(body, status = 200, extraHeaders = {}) {
  return withAdsSecurityHeaders(
    new Response(JSON.stringify(body), {
      status,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        ...extraHeaders
      }
    })
  );
}

async function callAuthRateRpc(env, { ipHash, slug, action }) {
  const rpcUrl = `${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/check_and_record_ads_review_auth`;
  const res = await fetch(rpcUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': env.SUPABASE_ANON_KEY,
      'Authorization': `Bearer ${env.SUPABASE_ANON_KEY}`
    },
    body: JSON.stringify({
      p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
      p_ip_hash: ipHash,
      p_slug: slug,
      p_action: action
    }),
    signal: AbortSignal.timeout(SUPABASE_RPC_TIMEOUT_MS)
  });
  if (!res.ok) {
    throw new Error(`RPC HTTP ${res.status}`);
  }
  return await res.json();
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  if (!isAllowedAdsOriginHost(url.hostname)) {
    return withAdsSecurityHeaders(new Response('Not Found', { status: 404 }));
  }

  if (request.method === 'GET' && url.searchParams.get('view') === 'login-js') {
    return withAdsSecurityHeaders(
      new Response(LOGIN_JS_BODY, {
        status: 200,
        headers: {
          'Content-Type': 'application/javascript; charset=utf-8'
        }
      })
    );
  }

  if (request.method === 'GET') {
    if (!isAuthConfigured(env)) {
      return jsonRes({ ok: false, error: 'Auth configuration incomplete' }, 503);
    }
    const sess = await verifySessionCookie(request.headers.get('Cookie') || '', { env, url });
    if (!sess.valid) {
      return jsonRes({ ok: false, authenticated: false, reason: sess.reason }, 401);
    }
    return jsonRes({ ok: true, authenticated: true, scope: sess.scope }, 200);
  }

  if (request.method === 'DELETE') {
    if (!isOriginAllowed(request, url)) {
      return jsonRes({ ok: false, error: 'Forbidden origin' }, 403);
    }
    return jsonRes(
      { ok: true, logged_out: true },
      200,
      { 'Set-Cookie': buildSessionClearCookieHeader(url) }
    );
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

  if (!isAuthConfigured(env)) {
    return jsonRes({ ok: false, error: 'Auth configuration incomplete' }, 503);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonRes({ ok: false, error: 'Invalid JSON body' }, 400);
  }

  const rawSlug = String(body?.slug || 'admin').trim().toLowerCase();
  const password = typeof body?.password === 'string' ? body.password : '';
  if (!password) {
    return jsonRes({ ok: false, error: 'Passwort erforderlich.' }, 400);
  }

  const clientIp = getClientIp(request, url);
  if (!clientIp) {
    return jsonRes({ ok: false, error: 'Client IP unavailable' }, 503);
  }

  const parsedPasswords = parseClientPasswords(env);
  if (!parsedPasswords.ok) {
    return jsonRes({ ok: false, error: 'Auth configuration invalid' }, 503);
  }

  let rateSlug = '_unknown';
  if (rawSlug === 'admin') {
    rateSlug = '_admin';
  } else if (isValidSlug(rawSlug) && Object.prototype.hasOwnProperty.call(parsedPasswords.map, rawSlug)) {
    rateSlug = rawSlug;
  }

  const subkeys = await deriveSubkeys(env.ADS_REVIEW_SESSION_SECRET);
  const ipHash = await computeIpHash(subkeys.ipHashKey, clientIp);

  // Atomarer Rate-Limit-Check VOR jedem Passwortvergleich (fail-closed 503)
  let rateResult;
  try {
    rateResult = await callAuthRateRpc(env, { ipHash, slug: rateSlug, action: 'attempt' });
  } catch (err) {
    return jsonRes({ ok: false, error: 'Rate-Limit-Dienst nicht erreichbar' }, 503);
  }

  if (!rateResult || rateResult.allowed !== true) {
    return jsonRes(
      { ok: false, error: 'Zu viele Anmeldeversuche. Bitte in 15 Minuten erneut versuchen.' },
      429,
      { 'Retry-After': '900' }
    );
  }

  let matchedScope = null;
  if (constantTimeEqual(password, env.ADS_REVIEW_MASTER_PASSWORD)) {
    matchedScope = '*';
  } else if (isValidSlug(rawSlug) && Object.prototype.hasOwnProperty.call(parsedPasswords.map, rawSlug)) {
    if (constantTimeEqual(password, parsedPasswords.map[rawSlug])) {
      matchedScope = `client:${rawSlug}`;
    }
  } else {
    // Konstanter Dummy-Vergleich fuer unbekannte Slugs
    constantTimeEqual(password, 'dummy_constant_time_parity_secret_value');
  }

  if (!matchedScope) {
    return jsonRes({ ok: false, error: 'Passwort ungültig.' }, 401);
  }

  try {
    await callAuthRateRpc(env, { ipHash, slug: rateSlug, action: 'reset' });
  } catch {
    return jsonRes({ ok: false, error: 'Rate-Limit-Reset fehlgeschlagen' }, 503);
  }

  const signed = await signSessionToken({ env, scope: matchedScope });
  return jsonRes(
    { ok: true, scope: matchedScope },
    200,
    { 'Set-Cookie': buildSessionSetCookieHeader(url, signed.token, signed.maxAgeSeconds) }
  );
}
