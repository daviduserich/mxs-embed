/**
 * mXs Ads Studio – Superuser Benutzerverwaltung API (/api/ads-review-users)
 * Canary: BACKEND-DB-2026-V1 | LANG-CH-2026-V1
 */

import {
  UUID_RE,
  callSupabaseAdsRpc,
  hashPasswordPbkdf2,
  invalidateCachedUserSession,
  isAllowedAdsOriginHost,
  isAuthConfigured,
  isOriginAllowed,
  isValidSlug,
  isValidUsername,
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

  if (sess.scope !== '*') {
    return jsonRes({ ok: false, error: 'Forbidden: Superuser access required' }, 403);
  }

  if (request.method === 'GET') {
    try {
      const data = await callSupabaseAdsRpc(env, 'list_ads_review_users', {
        p_ingest_key: env.ADS_REVIEW_INGEST_KEY
      });
      return jsonRes({
        ok: true,
        users: Array.isArray(data?.users) ? data.users : [],
        current_user_id: sess.user?.id || null
      }, 200);
    } catch (err) {
      return jsonRes({ ok: false, error: `Benutzerliste konnte nicht geladen werden: ${err.message}` }, 502);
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

  const action = typeof body?.action === 'string' ? body.action.trim() : '';
  const actorName = sess.user?.username || 'admin';
  const actorUserId = sess.user?.id || null;

  if (action === 'create') {
    if (
      typeof body?.username !== 'string' ||
      typeof body?.display_name !== 'string' ||
      typeof body?.role !== 'string' ||
      typeof body?.password !== 'string'
    ) {
      return jsonRes({ ok: false, error: 'Pflichtfelder fehlen oder sind ungültig.' }, 400);
    }

    const username = body.username.trim().toLowerCase();
    const displayName = body.display_name.trim();
    const role = body.role.trim().toLowerCase();
    const password = body.password;
    const rawSlug = body.client_slug == null
      ? ''
      : (typeof body.client_slug === 'string' ? body.client_slug.trim().toLowerCase() : null);

    if (username === 'admin') {
      return jsonRes({ ok: false, error: 'Der Benutzername «admin» ist für den Notfall-Zugang reserviert.' }, 400);
    }
    if (!isValidUsername(username)) {
      return jsonRes({ ok: false, error: 'Benutzername ungültig (3–80 Zeichen: a–z, 0–9, . _ @ + -).' }, 400);
    }
    if (displayName.length < 2 || displayName.length > 80) {
      return jsonRes({ ok: false, error: 'Anzeigename muss 2–80 Zeichen umfassen.' }, 400);
    }
    if (role !== 'admin' && role !== 'client') {
      return jsonRes({ ok: false, error: 'Rolle muss «client» oder «admin» sein.' }, 400);
    }

    let clientSlug = null;
    if (role === 'client') {
      if (typeof rawSlug !== 'string' || !isValidSlug(rawSlug)) {
        return jsonRes({ ok: false, error: 'Mandanten-Slug ungültig (2–56 Zeichen: a–z, 0–9, -).' }, 400);
      }
      clientSlug = rawSlug;
    } else if (rawSlug !== '') {
      return jsonRes({ ok: false, error: 'Admin-Zugänge dürfen keinem einzelnen Mandanten zugewiesen sein.' }, 400);
    }

    if (password.length < 10 || password.length > 128) {
      return jsonRes({ ok: false, error: 'Passwort muss mindestens 10 Zeichen umfassen (max. 128).' }, 400);
    }

    const passwordHash = await hashPasswordPbkdf2(password);
    try {
      const data = await callSupabaseAdsRpc(env, 'manage_ads_review_user', {
        p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
        p_action: 'create',
        p_actor: actorName,
        p_actor_user_id: actorUserId,
        p_username: username,
        p_display_name: displayName,
        p_role: role,
        p_client_slug: clientSlug,
        p_password_hash: passwordHash,
        p_is_active: true
      });
      if (data && data.ok === false && data.error === 'duplicate_username') {
        return jsonRes({ ok: false, error: 'Dieser Benutzername existiert bereits.' }, 409);
      }
      if (!data || data.ok !== true || !data.user) {
        return jsonRes({ ok: false, error: 'Benutzer konnte nicht angelegt werden.' }, 502);
      }
      return jsonRes({ ok: true, user: data.user }, 200);
    } catch (err) {
      const status = err.status === 400 ? 400 : 502;
      return jsonRes({ ok: false, error: err.message }, status);
    }
  }

  if (action === 'reset_password') {
    if (typeof body?.user_id !== 'string' || !UUID_RE.test(body.user_id.trim())) {
      return jsonRes({ ok: false, error: 'Gültige Benutzer-ID erforderlich.' }, 400);
    }
    if (typeof body?.password !== 'string' || body.password.length < 10 || body.password.length > 128) {
      return jsonRes({ ok: false, error: 'Neues Passwort muss 10–128 Zeichen umfassen.' }, 400);
    }
    const targetUserId = body.user_id.trim().toLowerCase();
    if (actorUserId && actorUserId.toLowerCase() === targetUserId) {
      return jsonRes({ ok: false, error: 'Das eigene Passwort kann hier nicht zurückgesetzt werden.' }, 400);
    }

    const passwordHash = await hashPasswordPbkdf2(body.password);
    try {
      const data = await callSupabaseAdsRpc(env, 'manage_ads_review_user', {
        p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
        p_action: 'reset_password',
        p_actor: actorName,
        p_actor_user_id: actorUserId,
        p_user_id: targetUserId,
        p_password_hash: passwordHash
      });
      if (data && data.ok === false && data.error === 'user_not_found') {
        return jsonRes({ ok: false, error: 'Benutzer nicht gefunden.' }, 404);
      }
      if (!data || data.ok !== true || !data.user) {
        return jsonRes({ ok: false, error: 'Passwort konnte nicht zurückgesetzt werden.' }, 502);
      }
      invalidateCachedUserSession(targetUserId);
      return jsonRes({ ok: true, user: data.user }, 200);
    } catch (err) {
      const status = err.status === 400 ? 400 : 502;
      return jsonRes({ ok: false, error: err.message }, status);
    }
  }

  if (action === 'set_active') {
    if (typeof body?.user_id !== 'string' || !UUID_RE.test(body.user_id.trim())) {
      return jsonRes({ ok: false, error: 'Gültige Benutzer-ID erforderlich.' }, 400);
    }
    if (typeof body?.is_active !== 'boolean') {
      return jsonRes({ ok: false, error: 'is_active muss boolean sein.' }, 400);
    }
    const targetUserId = body.user_id.trim().toLowerCase();
    if (actorUserId && actorUserId.toLowerCase() === targetUserId && body.is_active === false) {
      return jsonRes({ ok: false, error: 'Der eigene Zugang kann nicht gesperrt werden.' }, 400);
    }

    try {
      const data = await callSupabaseAdsRpc(env, 'manage_ads_review_user', {
        p_ingest_key: env.ADS_REVIEW_INGEST_KEY,
        p_action: 'set_active',
        p_actor: actorName,
        p_actor_user_id: actorUserId,
        p_user_id: targetUserId,
        p_is_active: body.is_active
      });
      if (data && data.ok === false && data.error === 'user_not_found') {
        return jsonRes({ ok: false, error: 'Benutzer nicht gefunden.' }, 404);
      }
      if (!data || data.ok !== true || !data.user) {
        return jsonRes({ ok: false, error: 'Status konnte nicht geändert werden.' }, 502);
      }
      invalidateCachedUserSession(targetUserId);
      return jsonRes({ ok: true, user: data.user }, 200);
    } catch (err) {
      const status = err.status === 400 ? 400 : 502;
      return jsonRes({ ok: false, error: err.message }, status);
    }
  }

  return jsonRes({ ok: false, error: 'Ungültige Aktion.' }, 400);
}
