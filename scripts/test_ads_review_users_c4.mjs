#!/usr/bin/env node
/**
 * Paket C4 – Automatisierte Node-WebCrypto Test-Suite (Gate M2)
 * Testet die echten Cloudflare Edge Worker Module mit deterministischer In-Memory Supabase-RPC-Simulation.
 */

import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import {
  clearSessionVerifyCache,
  hashPasswordPbkdf2,
  hexToBytes,
  isAuthConfigured,
  isValidSlug,
  renderLoginHtml,
  signSessionToken,
  verifyPasswordPbkdf2,
  verifySessionCookie
} from '../functions/lib/ads-review-auth.js';
import { onRequest as authOnRequest } from '../functions/api/ads-review-auth.js';
import { onRequest as usersOnRequest } from '../functions/api/ads-review-users.js';
import { onRequest as feedbackOnRequest } from '../functions/api/ads-review-feedback.js';
import { onRequest as releasesOnRequest } from '../functions/api/ads-review-releases.js';
import { onRequest as middlewareOnRequest } from '../functions/_middleware.js';

const ENV = {
  ADS_REVIEW_SESSION_SECRET: 'test-session-secret-at-least-32-characters-long-001',
  ADS_REVIEW_INGEST_KEY: 'test-ingest-key-at-least-32-characters-long-001',
  ADS_REVIEW_MASTER_PASSWORD: 'TestMasterPassword!2026Secure',
  SUPABASE_URL: 'https://mock-supabase.local',
  SUPABASE_ANON_KEY: 'test-anon-key-at-least-20-characters-long',
  ASSETS: {
    fetch: async (req) => {
      const u = new URL(req.url);
      const isJson = u.pathname.endsWith('.json');
      const isCss = u.pathname.endsWith('.css');
      return new Response(isJson ? '{"ok":true}' : isCss ? 'body{}' : '<html>ok</html>', {
        status: 200,
        headers: {
          'Content-Type': isJson
            ? 'application/json'
            : isCss
              ? 'text/css'
              : 'text/html; charset=utf-8'
        }
      });
    }
  }
};

function makeFakeDb() {
  const users = new Map();
  const rateCalls = [];
  const feedbackLogs = [];
  let verifyRpcCallCount = 0;
  let forceVerify503 = false;

  const newEpoch = () => crypto.randomBytes(12).toString('hex');

  const handleRpc = (fnName, payload) => {
    assert.equal(payload.p_ingest_key, ENV.ADS_REVIEW_INGEST_KEY, `Wrong ingest key for ${fnName}`);

    if (fnName === 'check_and_record_ads_review_auth') {
      assert.match(payload.p_slug, /^[a-z0-9_-]{1,64}$/, `Invalid rate-limit p_slug: ${payload.p_slug}`);
      rateCalls.push({ slug: payload.p_slug, action: payload.p_action });
      return { status: 200, body: { ok: true, allowed: true, action: payload.p_action } };
    }

    if (fnName === 'get_ads_review_user_for_login') {
      const uname = String(payload.p_username || '').trim().toLowerCase();
      for (const u of users.values()) {
        if (u.username === uname) {
          return { status: 200, body: { ok: true, found: true, user: { ...u } } };
        }
      }
      return { status: 200, body: { ok: true, found: false } };
    }

    if (fnName === 'verify_ads_review_user_session') {
      verifyRpcCallCount++;
      if (forceVerify503) {
        return { status: 503, body: { message: 'Upstream timeout simulated' } };
      }
      if (!payload.p_user_id || !/^[0-9a-f]{24}$/i.test(payload.p_session_epoch || '')) {
        return { status: 400, body: { code: '23514', message: 'Invalid session input' } };
      }
      const u = users.get(payload.p_user_id);
      if (!u || !u.is_active || u.session_epoch !== payload.p_session_epoch) {
        return { status: 200, body: { ok: true, valid: false, reason: 'session_revoked' } };
      }
      return {
        status: 200,
        body: {
          ok: true,
          valid: true,
          user: {
            id: u.id,
            username: u.username,
            display_name: u.display_name,
            role: u.role,
            client_slug: u.client_slug
          }
        }
      };
    }

    if (fnName === 'record_ads_review_user_login') {
      const u = users.get(payload.p_user_id);
      if (!u || !u.is_active) {
        return { status: 200, body: { ok: true, recorded: false, last_login_at: null } };
      }
      u.last_login_at = new Date().toISOString();
      return { status: 200, body: { ok: true, recorded: true, last_login_at: u.last_login_at } };
    }

    if (fnName === 'list_ads_review_users') {
      const list = Array.from(users.values()).map((u) => ({
        id: u.id,
        username: u.username,
        display_name: u.display_name,
        role: u.role,
        client_slug: u.client_slug,
        is_active: u.is_active,
        last_login_at: u.last_login_at,
        created_by: u.created_by,
        created_at: u.created_at,
        updated_at: u.updated_at
      }));
      return { status: 200, body: { ok: true, users: list } };
    }

    if (fnName === 'manage_ads_review_user') {
      const act = payload.p_action;
      if (act === 'create') {
        const uname = String(payload.p_username || '').trim().toLowerCase();
        if (uname === 'admin') {
          return { status: 400, body: { code: '23514', message: 'Username reserved' } };
        }
        for (const u of users.values()) {
          if (u.username === uname) {
            return { status: 200, body: { ok: false, error: 'duplicate_username' } };
          }
        }
        if (payload.p_role === 'client' && (!payload.p_client_slug || payload.p_client_slug.length > 56)) {
          return { status: 400, body: { code: '23514', message: 'Invalid client_slug for role' } };
        }
        const id = crypto.randomUUID();
        const nowIso = new Date().toISOString();
        const row = {
          id,
          username: uname,
          display_name: payload.p_display_name,
          role: payload.p_role,
          client_slug: payload.p_client_slug || null,
          password_hash: payload.p_password_hash,
          session_epoch: newEpoch(),
          is_active: true,
          last_login_at: null,
          created_by: payload.p_actor,
          created_at: nowIso,
          updated_at: nowIso
        };
        users.set(id, row);
        const { password_hash: _ph, session_epoch: _se, ...safeUser } = row;
        return { status: 200, body: { ok: true, user: safeUser } };
      }

      if (act === 'reset_password') {
        if (payload.p_actor_user_id && payload.p_actor_user_id === payload.p_user_id) {
          return { status: 400, body: { code: '23514', message: 'Self password reset forbidden' } };
        }
        const u = users.get(payload.p_user_id);
        if (!u) return { status: 200, body: { ok: false, error: 'user_not_found' } };
        u.password_hash = payload.p_password_hash;
        u.session_epoch = newEpoch();
        u.updated_at = new Date().toISOString();
        const { password_hash: _ph, session_epoch: _se, ...safeUser } = u;
        return { status: 200, body: { ok: true, user: safeUser } };
      }

      if (act === 'set_active') {
        if (payload.p_actor_user_id && payload.p_actor_user_id === payload.p_user_id && payload.p_is_active === false) {
          return { status: 400, body: { code: '23514', message: 'Self deactivation forbidden' } };
        }
        const u = users.get(payload.p_user_id);
        if (!u) return { status: 200, body: { ok: false, error: 'user_not_found' } };
        u.is_active = payload.p_is_active;
        if (payload.p_is_active === false) {
          u.session_epoch = newEpoch();
        }
        u.updated_at = new Date().toISOString();
        const { password_hash: _ph, session_epoch: _se, ...safeUser } = u;
        return { status: 200, body: { ok: true, user: safeUser } };
      }
    }

    if (fnName === 'log_ads_review_event') {
      assert.ok(
        payload.p_reviewer_scope && payload.p_reviewer_scope.length >= 1 && payload.p_reviewer_scope.length <= 64,
        `p_reviewer_scope exceeds 64 chars: ${payload.p_reviewer_scope?.length}`
      );
      feedbackLogs.push(payload);
      return { status: 200, body: { ok: true, inserted: true, id: crypto.randomUUID() } };
    }

    if (fnName === 'get_ads_review_events') {
      return { status: 200, body: { ok: true, events: [], ad_statuses: {} } };
    }

    if (fnName === 'get_ads_releases') {
      return { status: 200, body: { ok: true, releases: [] } };
    }

    throw new Error(`Unexpected RPC: ${fnName}`);
  };

  return {
    users,
    rateCalls,
    feedbackLogs,
    getVerifyRpcCallCount: () => verifyRpcCallCount,
    resetVerifyRpcCallCount: () => { verifyRpcCallCount = 0; },
    setForceVerify503: (val) => { forceVerify503 = val; },
    installFetchMock: () => {
      const origFetch = globalThis.fetch;
      globalThis.fetch = async (input, init = {}) => {
        const urlStr = typeof input === 'string' ? input : input.url;
        if (urlStr.startsWith(`${ENV.SUPABASE_URL}/rest/v1/rpc/`)) {
          const fnName = urlStr.split('/rest/v1/rpc/')[1];
          const payload = JSON.parse(init.body || '{}');
          const res = handleRpc(fnName, payload);
          return new Response(JSON.stringify(res.body), {
            status: res.status,
            headers: { 'Content-Type': 'application/json' }
          });
        }
        return origFetch(input, init);
      };
      return () => { globalThis.fetch = origFetch; };
    }
  };
}

function makeRequest(path, { method = 'GET', cookie = '', body = null, origin = 'https://ads.magnet-xs.ch', accept = 'application/json' } = {}) {
  const headers = new Headers();
  if (cookie) headers.set('Cookie', cookie);
  if (origin) headers.set('Origin', origin);
  if (accept) headers.set('Accept', accept);
  headers.set('CF-Connecting-IP', '2001:db8:1234:5678::42');
  const init = { method, headers };
  if (body !== null) {
    headers.set('Content-Type', 'application/json');
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
  }
  return new Request(`https://ads.magnet-xs.ch${path}`, init);
}

function extractCookiePair(setCookieHeader) {
  assert.ok(setCookieHeader, 'Set-Cookie header missing');
  return setCookieHeader.split(';')[0];
}

async function runTests() {
  const db = makeFakeDb();
  const restoreFetch = db.installFetchMock();
  clearSessionVerifyCache();

  try {
    // 0. Lib Basics: hexToBytes, PBKDF2, isAuthConfigured without ADS_REVIEW_PASSWORDS_JSON, 56-char limit
    assert.deepEqual(hexToBytes('00ff10'), new Uint8Array([0, 255, 16]));
    assert.throws(() => hexToBytes('xyz'));
    assert.throws(() => hexToBytes('abc'));
    assert.equal(isAuthConfigured(ENV), true, 'isAuthConfigured must not require ADS_REVIEW_PASSWORDS_JSON');
    assert.equal(isValidSlug('a'.repeat(56)), true);
    assert.equal(isValidSlug('a'.repeat(57)), false);

    const pwHash = await hashPasswordPbkdf2('SicheresPasswort!2026');
    assert.match(pwHash, /^pbkdf2_sha256\$100000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    assert.equal(await verifyPasswordPbkdf2('SicheresPasswort!2026', pwHash), true);
    assert.equal(await verifyPasswordPbkdf2('Falsch!', pwHash), false);

    const loginHtml = renderLoginHtml('hochuli-zimmermann', '/ads-review/hochuli-zimmermann/');
    assert.ok(loginHtml.includes('id="ads-user-input"'));
    assert.ok(loginHtml.includes('id="ads-pw-input"'));
    assert.equal(loginHtml.includes('\u00df'), false);
    assert.equal(loginHtml.includes('\u2014'), false);

    // (g) Notfall-Master-Airbag Login (username='admin')
    const masterLoginRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'admin', username: 'admin', password: ENV.ADS_REVIEW_MASTER_PASSWORD }
      }),
      env: ENV
    });
    assert.equal(masterLoginRes.status, 200);
    const masterSetCookie = masterLoginRes.headers.get('Set-Cookie');
    assert.ok(masterSetCookie.startsWith('__Host-mxs_ads_review_session='));
    assert.ok(masterSetCookie.includes('HttpOnly'));
    assert.ok(masterSetCookie.includes('Secure'));
    assert.ok(masterSetCookie.includes('SameSite=Lax'));
    assert.ok(masterSetCookie.includes('Path=/'));
    const masterCookie = extractCookiePair(masterSetCookie);
    const masterData = await masterLoginRes.json();
    assert.equal(masterData.scope, '*');
    assert.equal(masterData.auth_mode, 'master_fallback');
    assert.equal(masterCookie.split('=')[1].split('.').length, 6);

    // (d) ads-review-users.js create client user (E-Mail login jenny@je-mi.ch) & 56-char slug user & admin DB user
    const createJennyRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'jenny@je-mi.ch',
          display_name: 'Jenny Ettle',
          role: 'client',
          client_slug: 'hochuli-zimmermann',
          password: 'JennySecurePassword!2026'
        }
      }),
      env: ENV
    });
    assert.equal(createJennyRes.status, 200);
    const jennyCreated = (await createJennyRes.json()).user;
    assert.equal(jennyCreated.username, 'jenny@je-mi.ch');
    assert.equal(jennyCreated.password_hash, undefined);
    assert.equal(jennyCreated.session_epoch, undefined);

    const slug56 = 'c'.repeat(56);
    const createSlug56Res = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'longslug.user',
          display_name: 'Long Slug User',
          role: 'client',
          client_slug: slug56,
          password: 'LongSlugPassword!2026'
        }
      }),
      env: ENV
    });
    assert.equal(createSlug56Res.status, 200);
    const longSlugUser = (await createSlug56Res.json()).user;

    const createAdmin2Res = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'david.admin',
          display_name: 'David Hügli',
          role: 'admin',
          client_slug: null,
          password: 'DavidAdminPassword!2026'
        }
      }),
      env: ENV
    });
    assert.equal(createAdmin2Res.status, 200);

    // Error branches on ads-review-users.js
    const dupRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'JENNY@JE-MI.CH',
          display_name: 'Dup Jenny',
          role: 'client',
          client_slug: 'hochuli-zimmermann',
          password: 'JennySecurePassword!2026'
        }
      }),
      env: ENV
    });
    assert.equal(dupRes.status, 409);

    const reservedAdminRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'admin',
          display_name: 'Fake Admin',
          role: 'admin',
          password: 'FakeAdminPassword!2026'
        }
      }),
      env: ENV
    });
    assert.equal(reservedAdminRes.status, 400);

    const shortPwRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'shortpw',
          display_name: 'Short PW',
          role: 'client',
          client_slug: 'hochuli-zimmermann',
          password: 'short'
        }
      }),
      env: ENV
    });
    assert.equal(shortPwRes.status, 400);

    const slug57Res = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'create',
          username: 'slug57user',
          display_name: 'Slug 57',
          role: 'client',
          client_slug: 'a'.repeat(57),
          password: 'ValidPassword1234'
        }
      }),
      env: ENV
    });
    assert.equal(slug57Res.status, 400);

    const notFoundRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: {
          action: 'set_active',
          user_id: '11111111-1111-4111-8111-111111111111',
          is_active: false
        }
      }),
      env: ENV
    });
    assert.equal(notFoundRes.status, 404);

    // Log in as DB Admin david.admin and test Self-Lockout & Self-Reset -> 400
    const admin2LoginRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'admin', username: 'david.admin', password: 'DavidAdminPassword!2026' }
      }),
      env: ENV
    });
    assert.equal(admin2LoginRes.status, 200);
    const admin2Cookie = extractCookiePair(admin2LoginRes.headers.get('Set-Cookie'));
    const admin2User = (await admin2LoginRes.json()).user;

    const selfLockRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: admin2Cookie,
        body: { action: 'set_active', user_id: admin2User.id, is_active: false }
      }),
      env: ENV
    });
    assert.equal(selfLockRes.status, 400);

    const selfResetRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: admin2Cookie,
        body: { action: 'reset_password', user_id: admin2User.id, password: 'NewSelfPassword!2026' }
      }),
      env: ENV
    });
    assert.equal(selfResetRes.status, 400);

    // (a) E-Mail Login jenny@je-mi.ch
    const jennyLoginRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'admin', username: '  JENNY@JE-MI.CH ', password: 'JennySecurePassword!2026' }
      }),
      env: ENV
    });
    assert.equal(jennyLoginRes.status, 200);
    const jennySetCookie = jennyLoginRes.headers.get('Set-Cookie');
    assert.ok(jennySetCookie.startsWith('__Host-mxs_ads_review_session='));
    assert.ok(jennySetCookie.includes('HttpOnly'));
    assert.ok(jennySetCookie.includes('Secure'));
    assert.ok(jennySetCookie.includes('SameSite=Lax'));
    assert.ok(jennySetCookie.includes('Path=/'));
    const jennyCookie = extractCookiePair(jennySetCookie);
    const jennyToken = jennyCookie.split('=')[1];
    assert.equal(jennyToken.split('.').length, 6);
    const jennyLoginData = await jennyLoginRes.json();
    assert.equal(jennyLoginData.scope, 'client:hochuli-zimmermann');
    assert.equal(jennyLoginData.redirect, '/ads-review/hochuli-zimmermann/');

    // Verify rateSlug used u_<28hex> without @
    assert.ok(db.rateCalls.some((c) => /^u_[0-9a-f]{28}$/.test(c.slug) && c.action === 'attempt'));

    // (b) Wrong password, unknown user, client-slug mismatch -> ALL generic 401 (NO 403 oracle!)
    const badPwRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'hochuli-zimmermann', username: 'jenny@je-mi.ch', password: 'WrongPassword!' }
      }),
      env: ENV
    });
    assert.equal(badPwRes.status, 401);
    const badPwJson = await badPwRes.json();

    const unknownRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'hochuli-zimmermann', username: 'nonexistent@example.ch', password: 'WrongPassword!' }
      }),
      env: ENV
    });
    assert.equal(unknownRes.status, 401);
    const unknownJson = await unknownRes.json();
    assert.equal(unknownJson.error, badPwJson.error);

    const mismatchRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'other-client', username: 'jenny@je-mi.ch', password: 'JennySecurePassword!2026' }
      }),
      env: ENV
    });
    assert.equal(mismatchRes.status, 401, 'Client slug mismatch must return generic 401 (no 403 oracle)');
    assert.equal((await mismatchRes.json()).error, badPwJson.error);

    // Manipulated v2 cookie, expired v2 cookie, legacy 5-part v1 cookie -> 401
    const parts = jennyToken.split('.');
    const tamperedCookie = `__Host-mxs_ads_review_session=${parts[0]}.${parts[1]}.*.${parts[3]}.${parts[4]}.${parts[5]}`;
    const tamperedVerify = await verifySessionCookie(tamperedCookie, { env: ENV, url: new URL('https://ads.magnet-xs.ch/') });
    assert.equal(tamperedVerify.valid, false);
    assert.equal(tamperedVerify.reason, 'invalid_signature');

    const expiredVerify = await verifySessionCookie(jennyCookie, {
      env: ENV,
      url: new URL('https://ads.magnet-xs.ch/'),
      nowSeconds: Number(parts[0]) + 43205
    });
    assert.equal(expiredVerify.valid, false);
    assert.equal(expiredVerify.reason, 'expired_cookie');

    const v1Cookie = `__Host-mxs_ads_review_session=${parts[0]}.${parts[1]}.client:hochuli-zimmermann.${parts[4]}.${parts[5]}`;
    const v1Verify = await verifySessionCookie(v1Cookie, { env: ENV, url: new URL('https://ads.magnet-xs.ch/') });
    assert.equal(v1Verify.valid, false);
    assert.equal(v1Verify.reason, 'legacy_token_revoked');

    // (c) Root-Redirect for Client (302) & clients.json (403) & Client on users API (403)
    const rootRedirectRes = await middlewareOnRequest({
      request: makeRequest('/ads-review/', { cookie: jennyCookie, accept: 'text/html' }),
      env: ENV,
      next: async () => new Response('next')
    });
    assert.equal(rootRedirectRes.status, 302);
    assert.equal(rootRedirectRes.headers.get('Location'), 'https://ads.magnet-xs.ch/ads-review/hochuli-zimmermann/');

    const clientsJsonRes = await middlewareOnRequest({
      request: makeRequest('/ads-review/clients.json', { cookie: jennyCookie, accept: 'application/json' }),
      env: ENV,
      next: async () => new Response('next')
    });
    assert.equal(clientsJsonRes.status, 403);

    const clientUsersApiRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', { method: 'GET', cookie: jennyCookie }),
      env: ENV
    });
    assert.equal(clientUsersApiRes.status, 403);

    // (e) ads-review-feedback.js Spoofing-Schutz & selected_config: null & 56-char slug
    const spoofFbRes = await feedbackOnRequest({
      request: makeRequest('/api/ads-review-feedback', {
        method: 'POST',
        cookie: jennyCookie,
        body: {
          client_slug: 'hochuli-zimmermann',
          ad_id: 'ad_01',
          decision: 'changes_requested',
          request_id: crypto.randomUUID(),
          comment: 'Bitte Text leicht kürzen.',
          selected_config: {
            kind: 'copy_note',
            author_name: 'Gefälschter Fremdname',
            authenticated_user: { id: 'fake', username: 'hacker', display_name: 'Fake Admin', role: 'admin' },
            target_field: 'headline',
            target_index: 1
          }
        }
      }),
      env: ENV
    });
    assert.equal(spoofFbRes.status, 200);
    const logged1 = db.feedbackLogs[db.feedbackLogs.length - 1];
    assert.equal(logged1.p_selected_config.author_name, 'Jenny Ettle');
    assert.equal(logged1.p_selected_config.authenticated_user.username, 'jenny@je-mi.ch');
    assert.equal(logged1.p_selected_config.authenticated_user.display_name, 'Jenny Ettle');
    assert.equal(logged1.p_selected_config.authenticated_user.role, 'client');

    const nullScRes = await feedbackOnRequest({
      request: makeRequest('/api/ads-review-feedback', {
        method: 'POST',
        cookie: jennyCookie,
        body: {
          client_slug: 'hochuli-zimmermann',
          ad_id: 'ad_02',
          decision: 'approved',
          request_id: crypto.randomUUID(),
          comment: 'Passt!',
          selected_config: null
        }
      }),
      env: ENV
    });
    assert.equal(nullScRes.status, 200);
    const logged2 = db.feedbackLogs[db.feedbackLogs.length - 1];
    assert.equal(logged2.p_selected_config.author_name, 'Jenny Ettle');
    assert.equal(logged2.p_selected_config.authenticated_user.username, 'jenny@je-mi.ch');

    // 56-char slug feedback
    const longSlugLoginRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: slug56, username: 'longslug.user', password: 'LongSlugPassword!2026' }
      }),
      env: ENV
    });
    assert.equal(longSlugLoginRes.status, 200);
    const longSlugCookie = extractCookiePair(longSlugLoginRes.headers.get('Set-Cookie'));
    const longSlugFbRes = await feedbackOnRequest({
      request: makeRequest('/api/ads-review-feedback', {
        method: 'POST',
        cookie: longSlugCookie,
        body: {
          client_slug: slug56,
          ad_id: 'ad_01',
          decision: 'approved',
          request_id: crypto.randomUUID(),
          comment: '56-Zeichen-Test'
        }
      }),
      env: ENV
    });
    assert.equal(longSlugFbRes.status, 200);
    assert.equal(db.feedbackLogs[db.feedbackLogs.length - 1].p_reviewer_scope, `client:${slug56}`);
    assert.equal(db.feedbackLogs[db.feedbackLogs.length - 1].p_reviewer_scope.length, 63);

    // (f) 30s Asset Cache via nowSeconds & Immediate Revocation
    clearSessionVerifyCache();
    db.resetVerifyRpcCallCount();
    const baseNow = Math.floor(Date.now() / 1000);
    const assetCheck1 = await verifySessionCookie(jennyCookie, {
      env: ENV,
      url: new URL('https://ads.magnet-xs.ch/ads-review/hochuli-zimmermann/pool/img.jpg'),
      nowSeconds: baseNow,
      liveCheck: 'asset-cache'
    });
    assert.equal(assetCheck1.valid, true);
    assert.equal(db.getVerifyRpcCallCount(), 1);

    const assetCheck2 = await verifySessionCookie(jennyCookie, {
      env: ENV,
      url: new URL('https://ads.magnet-xs.ch/ads-review/hochuli-zimmermann/pool/img.jpg'),
      nowSeconds: baseNow + 15,
      liveCheck: 'asset-cache'
    });
    assert.equal(assetCheck2.valid, true);
    assert.equal(db.getVerifyRpcCallCount(), 1, 'Asset check within 30s must hit cache');

    // Deactivate Jenny -> immediate 401 on liveCheck: true APIs & HTML
    const deactRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: { action: 'set_active', user_id: jennyCreated.id, is_active: false }
      }),
      env: ENV
    });
    assert.equal(deactRes.status, 200);

    // Even if asset cache weren't invalidated, liveCheck: true endpoints immediately return 401
    assert.equal((await feedbackOnRequest({
      request: makeRequest('/api/ads-review-feedback?slug=hochuli-zimmermann', { cookie: jennyCookie }),
      env: ENV
    })).status, 401);
    assert.equal((await releasesOnRequest({
      request: makeRequest('/api/ads-review-releases?slug=hochuli-zimmermann', { cookie: jennyCookie }),
      env: ENV
    })).status, 401);
    assert.equal((await authOnRequest({
      request: makeRequest('/api/ads-review-auth', { cookie: jennyCookie }),
      env: ENV
    })).status, 401);
    assert.equal((await middlewareOnRequest({
      request: makeRequest('/ads-review/hochuli-zimmermann/', { cookie: jennyCookie, accept: 'text/html' }),
      env: ENV,
      next: async () => new Response('next')
    })).status, 401);

    // Asset cache after 31s also fails with 401
    const assetCheckExpired = await verifySessionCookie(jennyCookie, {
      env: ENV,
      url: new URL('https://ads.magnet-xs.ch/ads-review/hochuli-zimmermann/pool/img.jpg'),
      nowSeconds: baseNow + 31,
      liveCheck: 'asset-cache'
    });
    assert.equal(assetCheckExpired.valid, false);
    assert.equal(assetCheckExpired.reason, 'session_revoked');

    // Reactivate Jenny, re-login, then reset_password -> old v2 cookie immediately 401
    await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: { action: 'set_active', user_id: jennyCreated.id, is_active: true }
      }),
      env: ENV
    });
    const jennyLogin2 = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', {
        method: 'POST',
        body: { slug: 'hochuli-zimmermann', username: 'jenny@je-mi.ch', password: 'JennySecurePassword!2026' }
      }),
      env: ENV
    });
    assert.equal(jennyLogin2.status, 200);
    const jennyCookie2 = extractCookiePair(jennyLogin2.headers.get('Set-Cookie'));

    const resetRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', {
        method: 'POST',
        cookie: masterCookie,
        body: { action: 'reset_password', user_id: jennyCreated.id, password: 'JennyRotatedPassword!2026' }
      }),
      env: ENV
    });
    assert.equal(resetRes.status, 200);
    assert.equal((await authOnRequest({
      request: makeRequest('/api/ads-review-auth', { cookie: jennyCookie2 }),
      env: ENV
    })).status, 401);

    // Upstream 5xx during live check -> 503 (session_check_failed), NOT 401
    db.setForceVerify503(true);
    clearSessionVerifyCache();
    const outRes = await authOnRequest({
      request: makeRequest('/api/ads-review-auth', { cookie: admin2Cookie }),
      env: ENV
    });
    assert.equal(outRes.status, 503);
    db.setForceVerify503(false);

    // Verify list_ads_review_users has 0 password_hash / session_epoch
    const listRes = await usersOnRequest({
      request: makeRequest('/api/ads-review-users', { cookie: masterCookie }),
      env: ENV
    });
    assert.equal(listRes.status, 200);
    const listText = await listRes.text();
    assert.equal(listText.includes('password_hash'), false);
    assert.equal(listText.includes('session_epoch'), false);

    console.log('M2_TEST_SUITE_PASS: Alle Auth-, PBKDF2-, Cookie-v2-, Zero-Oracle-, Spoof-, Cache-, Revocation- & Error-Branch-Checks bestanden.');
  } finally {
    restoreFetch();
  }
}

runTests().catch((err) => {
  console.error('M2_TEST_SUITE_FAIL:', err);
  process.exit(1);
});
