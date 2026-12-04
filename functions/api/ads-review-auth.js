/**
 * mXs Ads Studio – Edge Auth API (/api/ads-review-auth)
 * Canary: BACKEND-DB-2026-V1 | LANG-CH-2026-V1
 */

import { constantTimeEqual, hmacSha256Hex } from '../lib/meta-capi-config.js';
import {
  buildSessionClearCookieHeader,
  buildSessionSetCookieHeader,
  callSupabaseAdsRpc,
  computeIpHash,
  deriveSubkeys,
  getClientIp,
  isAllowedAdsOriginHost,
  isAuthConfigured,
  isOriginAllowed,
  isValidSlug,
  runDummyPbkdf2Verify,
  signSessionToken,
  verifyPasswordPbkdf2,
  verifySessionCookie,
  withAdsSecurityHeaders
} from '../lib/ads-review-auth.js';

const LOGIN_JS_BODY = `
(function () {
  var root = document.getElementById('ads-login-root');
  var form = document.getElementById('ads-login-form');
  var userInput = document.getElementById('ads-user-input');
  var pwInput = document.getElementById('ads-pw-input');
  var btn = document.getElementById('ads-login-btn');
  var errBox = document.getElementById('ads-login-err');
  if (!root || !form || !userInput || !pwInput || !btn || !errBox) return;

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
        body: JSON.stringify({
          slug: slug,
          username: (userInput.value || '').trim(),
          password: pwInput.value || ''
        })
      });
      var data = await res.json().catch(function () { return null; });
      if (!res.ok || !data || !data.ok) {
        errBox.textContent = (data && data.error) || ('Anmeldung fehlgeschlagen (' + res.status + ')');
        errBox.style.display = 'block';
        btn.disabled = false;
        return;
      }
      var nextUrl = redirectTarget;
      if (data && typeof data.redirect === 'string' && data.redirect.indexOf('/ads-review/') === 0 && data.redirect.indexOf('//') !== 0) {
        nextUrl = data.redirect;
      }
      window.location.assign(nextUrl);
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
  return await callSupabaseAdsRpc(env, 'check_and_record_ads_review_auth', {
    p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
    p_ip_hash: ipHash,
    p_slug: slug,
    p_action: action
  });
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
    const sess = await verifySessionCookie(request.headers.get('Cookie') || '', {
      env,
      url,
      liveCheck: true
    });
    if (!sess.valid) {
      if (sess.reason === 'session_check_failed') {
        return jsonRes({ ok: false, authenticated: false, reason: sess.reason }, 503);
      }
      return jsonRes({ ok: false, authenticated: false, reason: sess.reason }, 401);
    }
    return jsonRes({
      ok: true,
      authenticated: true,
      scope: sess.scope,
      auth_mode: sess.authMode,
      user: sess.user
    }, 200);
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

  if (typeof body?.username !== 'string' || typeof body?.password !== 'string') {
    return jsonRes({ ok: false, error: 'Benutzername und Passwort erforderlich.' }, 400);
  }

  const username = body.username.trim().toLowerCase();
  const password = body.password;
  if (username.length < 1 || username.length > 80 || password.length < 1 || password.length > 256) {
    return jsonRes({ ok: false, error: 'Benutzername und Passwort erforderlich.' }, 400);
  }

  const rawSlug = typeof body?.slug === 'string'
    ? body.slug.trim().toLowerCase()
    : 'admin';

  const clientIp = getClientIp(request, url);
  if (!clientIp) {
    return jsonRes({ ok: false, error: 'Client IP unavailable' }, 503);
  }

  const subkeys = await deriveSubkeys(env.ADS_REVIEW_SESSION_SECRET);
  const ipHash = await computeIpHash(subkeys.ipHashKey, clientIp);
  const rateSlug = username === 'admin'
    ? '_admin'
    : 'u_' + (await hmacSha256Hex(subkeys.ipHashKey, `user:${username}`)).slice(0, 28);

  // Atomarer Rate-Limit-Check VOR jedem Passwortvergleich (fail-closed 503)
  let rateResult;
  try {
    rateResult = await callAuthRateRpc(env, { ipHash, slug: rateSlug, action: 'attempt' });
  } catch {
    return jsonRes({ ok: false, error: 'Rate-Limit-Dienst nicht erreichbar' }, 503);
  }

  if (!rateResult || rateResult.allowed !== true) {
    return jsonRes(
      { ok: false, error: 'Zu viele Anmeldeversuche. Bitte in 15 Minuten erneut versuchen.' },
      429,
      { 'Retry-After': '900' }
    );
  }

  if (username === 'admin') {
    const masterOk = constantTimeEqual(password, env.ADS_REVIEW_MASTER_PASSWORD);
    if (!masterOk) {
      await runDummyPbkdf2Verify(password);
      return jsonRes({ ok: false, error: 'Benutzername oder Passwort ungültig.' }, 401);
    }

    try {
      await callAuthRateRpc(env, { ipHash, slug: rateSlug, action: 'reset' });
    } catch {
      return jsonRes({ ok: false, error: 'Rate-Limit-Reset fehlgeschlagen' }, 503);
    }

    const signed = await signSessionToken({ env, scope: '*' });
    const redirect = (rawSlug !== 'admin' && isValidSlug(rawSlug))
      ? `/ads-review/${rawSlug}/`
      : '/ads-review/';

    return jsonRes(
      {
        ok: true,
        scope: '*',
        auth_mode: 'master_fallback',
        user: {
          id: null,
          username: 'admin',
          display_name: 'David Hügli (Admin)',
          role: 'admin',
          client_slug: null
        },
        redirect
      },
      200,
      { 'Set-Cookie': buildSessionSetCookieHeader(url, signed.token, signed.maxAgeSeconds) }
    );
  }

  let lookup;
  try {
    lookup = await callSupabaseAdsRpc(env, 'get_ads_review_user_for_login', {
      p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
      p_username: username
    });
  } catch {
    return jsonRes({ ok: false, error: 'Anmelde-Dienst nicht erreichbar' }, 503);
  }

  const dbUser = lookup && lookup.found && lookup.user ? lookup.user : null;
  if (!dbUser || dbUser.is_active !== true) {
    await runDummyPbkdf2Verify(password);
    return jsonRes({ ok: false, error: 'Benutzername oder Passwort ungültig.' }, 401);
  }

  const pwOk = await verifyPasswordPbkdf2(password, dbUser.password_hash);
  if (!pwOk) {
    return jsonRes({ ok: false, error: 'Benutzername oder Passwort ungültig.' }, 401);
  }

  // Zero-Oracle Tenant-Gate: falscher Mandanten-Slug liefert identisches generisches 401
  if (dbUser.role === 'client' && rawSlug !== 'admin' && rawSlug !== dbUser.client_slug) {
    return jsonRes({ ok: false, error: 'Benutzername oder Passwort ungültig.' }, 401);
  }

  if (dbUser.role === 'client' && !isValidSlug(dbUser.client_slug)) {
    return jsonRes({ ok: false, error: 'Benutzerkonfiguration ungültig.' }, 503);
  }

  const matchedScope = dbUser.role === 'admin' ? '*' : `client:${dbUser.client_slug}`;

  let recRes;
  try {
    recRes = await callSupabaseAdsRpc(env, 'record_ads_review_user_login', {
      p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
      p_user_id: dbUser.id
    });
  } catch {
    return jsonRes({ ok: false, error: 'Anmelde-Dienst nicht erreichbar' }, 503);
  }

  if (!recRes || recRes.recorded !== true) {
    return jsonRes({ ok: false, error: 'Benutzername oder Passwort ungültig.' }, 401);
  }

  try {
    await callAuthRateRpc(env, { ipHash, slug: rateSlug, action: 'reset' });
  } catch {
    return jsonRes({ ok: false, error: 'Rate-Limit-Reset fehlgeschlagen' }, 503);
  }

  const signed = await signSessionToken({
    env,
    scope: matchedScope,
    userId: dbUser.id,
    sessionEpoch: dbUser.session_epoch
  });

  const redirect = dbUser.role === 'client'
    ? `/ads-review/${dbUser.client_slug}/`
    : ((rawSlug !== 'admin' && isValidSlug(rawSlug)) ? `/ads-review/${rawSlug}/` : '/ads-review/');

  return jsonRes(
    {
      ok: true,
      scope: matchedScope,
      auth_mode: 'db_user',
      user: {
        id: dbUser.id,
        username: dbUser.username,
        display_name: dbUser.display_name,
        role: dbUser.role,
        client_slug: dbUser.client_slug
      },
      redirect
    },
    200,
    { 'Set-Cookie': buildSessionSetCookieHeader(url, signed.token, signed.maxAgeSeconds) }
  );
}
