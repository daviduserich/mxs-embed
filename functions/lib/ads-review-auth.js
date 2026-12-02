/**
 * mXs Ads Studio – Origin-Isolation, Subkey Session Signing, IPv6-/64 & CSRF Guard
 * Canary: BACKEND-DB-2026-V1 | UI-LAYOUT-2026-V1
 */

import {
  constantTimeEqual,
  generateRandomHex,
  hmacSha256Hex,
  parseCookieValue
} from './meta-capi-config.js';

export const ALLOWED_ADS_HOSTS = new Set(['ads.magnet-xs.ch', '127.0.0.1']);
export const SLUG_RE = /^[a-z0-9-]{2,64}$/;
export const AD_ID_RE = /^[a-z0-9_-]{2,64}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const MASTER_TTL_SECONDS = 7200;   // 2h fuer Admin (*)
export const CLIENT_TTL_SECONDS = 43200;  // 12h fuer Mandant
export const SUPABASE_RPC_TIMEOUT_MS = 4000;

export function isValidSlug(slug) {
  return typeof slug === 'string' && SLUG_RE.test(slug);
}

export function isAllowedAdsOriginHost(hostname) {
  const clean = String(hostname || '').trim().toLowerCase();
  return ALLOWED_ADS_HOSTS.has(clean);
}

export function normalizeAndValidateAdsPath(rawPathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(String(rawPathname || '/'));
  } catch {
    return { ok: false, status: 400, reason: 'invalid_uri_encoding' };
  }
  if (decoded.includes('\x00') || decoded.includes('\\')) {
    return { ok: false, status: 400, reason: 'unsafe_chars' };
  }
  const collapsed = decoded.replace(/\/+/g, '/');
  const rawSegments = collapsed.split('/').filter(Boolean);
  for (const seg of rawSegments) {
    if (seg === '.' || seg === '..') {
      return { ok: false, status: 400, reason: 'path_traversal' };
    }
  }
  const lowerSegments = rawSegments.map((s) => s.toLowerCase());
  const lowerPath = '/' + lowerSegments.join('/') + (collapsed.endsWith('/') && lowerSegments.length > 0 ? '/' : '');
  return {
    ok: true,
    decoded,
    collapsed,
    rawSegments,
    lowerSegments,
    lowerPath
  };
}

export function isSharedStudioAssetPath(lowerPath) {
  if (lowerPath === '/ads-review/studio.css' || lowerPath === '/ads-review/studio.js') {
    return true;
  }
  if (lowerPath.startsWith('/ads-review/shared/')) {
    return true;
  }
  return false;
}

export function isOriginAllowed(request, url) {
  const origin = request.headers.get('Origin');
  if (origin) {
    return origin.toLowerCase() === url.origin.toLowerCase();
  }
  const referer = request.headers.get('Referer');
  if (referer) {
    try {
      const refUrl = new URL(referer);
      return refUrl.origin.toLowerCase() === url.origin.toLowerCase();
    } catch {
      return false;
    }
  }
  return false;
}

export function parseClientPasswords(env) {
  const raw = env?.ADS_REVIEW_PASSWORDS_JSON;
  if (!raw || typeof raw !== 'string') return { ok: false, map: {} };
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, map: {} };
    }
    const map = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!isValidSlug(k)) return { ok: false, map: {} };
      if (typeof v !== 'string' || v.length < 12) return { ok: false, map: {} };
      map[k] = v;
    }
    return { ok: true, map };
  } catch {
    return { ok: false, map: {} };
  }
}

export function isAuthConfigured(env) {
  if (!env || typeof env !== 'object') return false;
  if (typeof env.ADS_REVIEW_SESSION_SECRET !== 'string' || env.ADS_REVIEW_SESSION_SECRET.length < 32) return false;
  if (typeof env.ADS_REVIEW_INGEST_KEY !== 'string' || env.ADS_REVIEW_INGEST_KEY.length < 32) return false;
  if (typeof env.ADS_REVIEW_MASTER_PASSWORD !== 'string' || env.ADS_REVIEW_MASTER_PASSWORD.length < 20) return false;
  if (typeof env.SUPABASE_URL !== 'string' || !env.SUPABASE_URL.startsWith('https://')) return false;
  if (typeof env.SUPABASE_ANON_KEY !== 'string' || env.SUPABASE_ANON_KEY.length < 20) return false;
  const parsedPw = parseClientPasswords(env);
  if (!parsedPw.ok) return false;
  return true;
}

export async function deriveSubkeys(masterSecret) {
  const [sessionKey, ipHashKey, pwFpKey] = await Promise.all([
    hmacSha256Hex(masterSecret, 'session-v1'),
    hmacSha256Hex(masterSecret, 'ip-hash-v1'),
    hmacSha256Hex(masterSecret, 'pw-fp-v1')
  ]);
  return { sessionKey, ipHashKey, pwFpKey };
}

function expandIpv6Groups(ip) {
  const clean = ip.split('%')[0].toLowerCase();
  const halves = clean.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':').filter(Boolean) : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':').filter(Boolean) : [];
  const missing = 8 - (left.length + right.length);
  if (halves.length === 1 && left.length !== 8) return null;
  if (halves.length === 2 && missing < 0) return null;
  const full = halves.length === 2
    ? [...left, ...Array(missing).fill('0'), ...right]
    : left;
  if (full.length !== 8) return null;
  return full.map((g) => g.padStart(4, '0'));
}

export function normalizeIpForRateLimit(ip) {
  const clean = String(ip || '').trim();
  if (!clean) return '';
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(clean)) {
    return clean;
  }
  if (clean.includes(':')) {
    const groups = expandIpv6Groups(clean);
    if (groups && groups.length >= 4) {
      return `${groups[0]}:${groups[1]}:${groups[2]}:${groups[3]}::/64`;
    }
  }
  return clean;
}

export function getClientIp(request, url) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  if (url && url.hostname === '127.0.0.1') {
    return '127.0.0.1';
  }
  return '';
}

export async function computeIpHash(ipHashKey, ip) {
  const norm = normalizeIpForRateLimit(ip);
  if (!norm) return '';
  return (await hmacSha256Hex(ipHashKey, `ip:${norm}`)).slice(0, 32);
}

export async function computePasswordFingerprint(pwFpKey, scope, env) {
  if (scope === '*') {
    if (typeof env?.ADS_REVIEW_MASTER_PASSWORD !== 'string' || env.ADS_REVIEW_MASTER_PASSWORD.length < 20) {
      return null;
    }
    return (await hmacSha256Hex(pwFpKey, `master:${env.ADS_REVIEW_MASTER_PASSWORD}`)).slice(0, 24);
  }
  if (typeof scope === 'string' && scope.startsWith('client:')) {
    const slug = scope.slice(7);
    const parsed = parseClientPasswords(env);
    if (!parsed.ok || !parsed.map[slug]) return null;
    return (await hmacSha256Hex(pwFpKey, `client:${slug}:${parsed.map[slug]}`)).slice(0, 24);
  }
  return null;
}

export function getCookieName(url) {
  return url && url.protocol === 'https:'
    ? '__Host-mxs_ads_review_session'
    : 'mxs_ads_review_session';
}

export function buildSessionSetCookieHeader(url, token, maxAgeSeconds) {
  const name = getCookieName(url);
  const securePart = url && url.protocol === 'https:' ? '; Secure' : '';
  return `${name}=${token}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly${securePart}; SameSite=Lax`;
}

export function buildSessionClearCookieHeader(url) {
  return buildSessionSetCookieHeader(url, '', 0);
}

export async function signSessionToken({ env, scope, nowSeconds }) {
  const subkeys = await deriveSubkeys(env.ADS_REVIEW_SESSION_SECRET);
  const pwFp = await computePasswordFingerprint(subkeys.pwFpKey, scope, env);
  if (!pwFp) {
    throw new Error('Cannot compute pwFp for scope');
  }
  const ts = Math.floor(typeof nowSeconds === 'number' ? nowSeconds : Date.now() / 1000);
  const jti = generateRandomHex(16);
  const payload = `${ts}.${jti}.${scope}.${pwFp}`;
  const sig = await hmacSha256Hex(subkeys.sessionKey, payload);
  return {
    token: `${payload}.${sig}`,
    maxAgeSeconds: scope === '*' ? MASTER_TTL_SECONDS : CLIENT_TTL_SECONDS,
    ts,
    jti
  };
}

export async function verifySessionCookie(cookieHeader, { env, url, nowSeconds }) {
  if (!isAuthConfigured(env)) {
    return { valid: false, reason: 'auth_unconfigured' };
  }
  const cookieName = getCookieName(url);
  const rawToken = parseCookieValue(cookieHeader, cookieName);
  if (!rawToken) {
    return { valid: false, reason: 'missing_cookie' };
  }
  const parts = rawToken.split('.');
  if (parts.length !== 5) {
    return { valid: false, reason: 'malformed_cookie' };
  }
  const [tsStr, jti, scope, pwFp, sig] = parts;
  if (!/^\d{10,12}$/.test(tsStr) || !/^[0-9a-f]{16,64}$/i.test(jti) || !/^[0-9a-f]{24}$/i.test(pwFp) || !/^[0-9a-f]{64}$/i.test(sig)) {
    return { valid: false, reason: 'malformed_cookie' };
  }
  if (scope !== '*' && !(scope.startsWith('client:') && isValidSlug(scope.slice(7)))) {
    return { valid: false, reason: 'invalid_scope' };
  }

  const maxAge = scope === '*' ? MASTER_TTL_SECONDS : CLIENT_TTL_SECONDS;
  const ts = Number(tsStr);
  const now = Math.floor(typeof nowSeconds === 'number' ? nowSeconds : Date.now() / 1000);
  if (!Number.isFinite(ts) || now - ts > maxAge || ts - now > 60) {
    return { valid: false, reason: 'expired_cookie' };
  }

  const subkeys = await deriveSubkeys(env.ADS_REVIEW_SESSION_SECRET);
  const payload = `${tsStr}.${jti}.${scope}.${pwFp}`;
  const expectedSig = await hmacSha256Hex(subkeys.sessionKey, payload);
  if (!constantTimeEqual(sig, expectedSig)) {
    return { valid: false, reason: 'invalid_signature' };
  }

  const expectedPwFp = await computePasswordFingerprint(subkeys.pwFpKey, scope, env);
  if (!expectedPwFp || !constantTimeEqual(pwFp, expectedPwFp)) {
    return { valid: false, reason: 'password_revoked' };
  }

  return { valid: true, scope, ts, jti };
}

export function withAdsSecurityHeaders(response) {
  if (!response) return response;
  const headers = new Headers(response.headers);
  headers.set('Cache-Control', 'no-store, private');
  headers.set('CDN-Cache-Control', 'no-store');
  headers.set('Vary', 'Cookie');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Referrer-Policy', 'no-referrer');
  headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'"
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function escapeHtmlAttr(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderLoginHtml(slug, redirectPath, configMissing = false) {
  const safeSlug = isValidSlug(slug) ? slug : 'admin';
  const safeRedirect = escapeHtmlAttr(redirectPath || '/ads-review/');
  const heading = safeSlug === 'admin'
    ? 'mXs Ads Studio – Admin-Anmeldung'
    : 'mXs Ads Studio – Kunden-Zugang';

  if (configMissing) {
    return `<!doctype html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${heading}</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%230b0e14%22%2F%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2218%22%20fill%3D%22%23e30613%22%2F%3E%3C%2Fsvg%3E">
  <style>
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0e14;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;padding:20px}
    .card{max-width:440px;width:100%;background:#131822;border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:28px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.08)}
    .kicker{font-size:11px;font-weight:800;letter-spacing:0.08em;color:#ffa858;text-transform:uppercase;margin-bottom:6px}
    h1{font-size:20px;margin:0 0 10px;color:#fff}
    p{font-size:14px;color:#94a3b8;margin:0;line-height:1.5}
  </style>
</head>
<body>
  <main class="card">
    <div class="kicker">SYSTEM-SCHUTZ</div>
    <h1>Studio noch nicht freigeschaltet</h1>
    <p>Die serverseitigen Zugangsdaten für diese Domain sind noch nicht vollständig konfiguriert (HTTP 503).</p>
  </main>
</body>
</html>`;
  }

  return `<!doctype html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${heading}</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2064%2064%22%3E%3Crect%20width%3D%2264%22%20height%3D%2264%22%20rx%3D%2214%22%20fill%3D%22%230b0e14%22%2F%3E%3Ccircle%20cx%3D%2232%22%20cy%3D%2232%22%20r%3D%2218%22%20fill%3D%22%23e30613%22%2F%3E%3C%2Fsvg%3E">
  <style>
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#0b0e14;color:#f1f5f9;font-family:system-ui,-apple-system,sans-serif;padding:20px}
    .card{max-width:420px;width:100%;background:#131822;border:1px solid rgba(255,255,255,0.08);border-radius:8px;padding:28px;box-shadow:inset 0 1px 0 rgba(255,255,255,0.08)}
    .kicker{font-size:11px;font-weight:800;letter-spacing:0.08em;color:#ffa858;text-transform:uppercase;margin-bottom:6px}
    h1{font-size:21px;margin:0 0 8px;color:#fff}
    p{font-size:14px;color:#94a3b8;margin:0 0 18px;line-height:1.5}
    label{display:block;font-size:13px;font-weight:700;margin-bottom:6px}
    input{width:100%;padding:11px 12px;border-radius:8px;border:1px solid rgba(255,255,255,0.16);background:#0b0e14;color:#fff;font-size:15px;margin-bottom:14px}
    input:focus{outline:2px solid #f0852d;outline-offset:1px}
    button{width:100%;padding:12px 16px;border-radius:8px;border:none;background:linear-gradient(135deg,#f0852d 0%,#d4651a 100%);color:#fff;font-size:15px;font-weight:700;cursor:pointer}
    button:disabled{opacity:0.55;cursor:not-allowed}
    .err{margin-top:12px;padding:10px 12px;border-radius:8px;background:rgba(239,68,68,0.15);border:1px solid rgba(239,68,68,0.38);color:#fca5a5;font-size:13px;display:none}
  </style>
</head>
<body>
  <main class="card" id="ads-login-root" data-slug="${escapeHtmlAttr(safeSlug)}" data-redirect="${safeRedirect}">
    <div class="kicker">MAGNET-XS ADS STUDIO</div>
    <h1>${heading}</h1>
    <p>Bitte Passwort eingeben, um die Werbeanzeigen und den Bilderpool zu prüfen.</p>
    <form id="ads-login-form">
      <label for="ads-pw-input">Zugangs-Passwort</label>
      <input id="ads-pw-input" name="password" type="password" autocomplete="current-password" required autofocus>
      <button id="ads-login-btn" type="submit">Studio öffnen</button>
    </form>
    <div id="ads-login-err" class="err" role="alert"></div>
  </main>
  <script src="/api/ads-review-auth?view=login-js"></script>
</body>
</html>`;
}
