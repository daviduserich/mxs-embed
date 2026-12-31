/**
 * Zentrale Single Source of Truth fuer Meta Pixel & First-Party CAPI (Cloudflare Pages Edge)
 * Wird gemeinsam von functions/_middleware.js, functions/api/meta-capi-gate.js
 * und functions/api/meta-capi.js importiert.
 */

export const ALLOWED_HOSTS = ['embed.magnet-xs.ch', 'www.unsere-stellen.ch'];

export const GATE_COOKIE_NAME = 'mxs_capi_gate';
export const GATE_TTL_SECONDS = 14400; // 4 Stunden

export const ALLOWED_EVENT_NAMES = new Set([
  'PageView',
  'ViewContent',
  'VideoPlay',
  'Stage3_Alltag',
  'Stage4_QuizOpen',
  'CustomizeProduct',
  'AddToWishlist',
  'InitiateCheckout',
  'Lead',
  'Contact'
]);

export const TENANT_REGISTRY = {
  'hochuli-zimmermann': {
    tenant: 'hochuli-zimmermann',
    pixelId: '1140761922131157',
    tokenEnvKey: 'META_CAPI_TOKEN_HOCHULI',
    pathPrefixes: ['/hochuli-zimmermann/', '/hochuli/zimmermann/']
  },
  'raba-immobilienbewirtschaftung': {
    tenant: 'raba-immobilienbewirtschaftung',
    pixelId: '',
    tokenEnvKey: '',
    trackingEnabled: false,
    pathPrefixes: ['/raba-immobilienbewirtschaftung/', '/raba/immobilienbewirtschaftung/']
  }
};

const TEXT_ENCODER = new TextEncoder();

export function isAllowedHost(hostname) {
  const clean = String(hostname || '').trim().toLowerCase();
  return ALLOWED_HOSTS.includes(clean);
}

export function resolveTenantFromPathname(pathname) {
  const raw = String(pathname || '').trim();
  if (!raw) return null;
  const normalized = raw.startsWith('/') ? raw : `/${raw}`;
  for (const cfg of Object.values(TENANT_REGISTRY)) {
    if (cfg.trackingEnabled === false || !cfg.pixelId || !cfg.tokenEnvKey) continue;
    for (const prefix of cfg.pathPrefixes) {
      if (normalized.startsWith(prefix)) {
        return cfg;
      }
    }
  }
  return null;
}

export function extractClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const xff = request.headers.get('X-Forwarded-For');
  if (xff && xff.trim()) return xff.split(',')[0].trim();
  return '';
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
  return full.map((g) => g.padStart(4, '0'));
}

export function maskIpPrefix(ip) {
  const clean = String(ip || '').trim();
  if (!clean) return 'unknown';
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(clean)) {
    const parts = clean.split('.');
    return `${parts[0]}.${parts[1]}.${parts[2]}.0/24`;
  }
  if (clean.includes(':')) {
    const groups = expandIpv6Groups(clean);
    if (groups && groups.length >= 3) {
      return `${groups[0]}:${groups[1]}:${groups[2]}::/48`;
    }
  }
  return 'unknown';
}

export function normalizeUserAgent(ua) {
  return String(ua || '').trim().slice(0, 120);
}

const BOT_WORD_RE = /\b(?:facebookexternalhit|facebot|twitterbot|linkedinbot|slackbot|discordbot|telegrambot|applebot|googlebot|bingbot|yandexbot|baiduspider|duckduckbot|petalbot|semrushbot|ahrefsbot|mj12bot|dotbot|bytespider|gptbot|claudebot|ccbot|crawler|spider|headlesschrome|phantomjs|puppeteer|playwright|curl|wget|python-requests|httpx|aiohttp|go-http-client|libwww-perl|okhttp|axios)\b/i;

export function detectBotUserAgent(ua) {
  const raw = String(ua || '').trim();
  if (!raw) {
    return { isBot: true, reason: 'empty_ua' };
  }
  if (/whatsapp\//i.test(raw) && !/mozilla\/5\.0/i.test(raw)) {
    return { isBot: true, reason: 'whatsapp_preview' };
  }
  const match = raw.match(BOT_WORD_RE);
  if (match) {
    return { isBot: true, reason: match[0].toLowerCase() };
  }
  return { isBot: false, reason: null };
}

function bytesToHex(buffer) {
  const bytes = new Uint8Array(buffer);
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function sha256Hex(input) {
  const digest = await crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(String(input)));
  return bytesToHex(digest);
}

export async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    TEXT_ENCODER.encode(String(secret)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, TEXT_ENCODER.encode(String(message)));
  return bytesToHex(sig);
}

export function constantTimeEqual(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  const bytesA = TEXT_ENCODER.encode(strA);
  const bytesB = TEXT_ENCODER.encode(strB);
  const maxLen = Math.max(bytesA.length, bytesB.length);
  let diff = bytesA.length ^ bytesB.length;
  for (let i = 0; i < maxLen; i++) {
    const ba = i < bytesA.length ? bytesA[i] : 0;
    const bb = i < bytesB.length ? bytesB[i] : 0;
    diff |= ba ^ bb;
  }
  return diff === 0;
}

export function generateRandomHex(byteLength = 16) {
  const arr = new Uint8Array(byteLength);
  crypto.getRandomValues(arr);
  return bytesToHex(arr);
}

export function parseCookieValue(cookieHeader, name) {
  const raw = String(cookieHeader || '');
  if (!raw) return '';
  const parts = raw.split(';');
  for (const part of parts) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return part.slice(idx + 1).trim();
    }
  }
  return '';
}

export async function signGateCookie({ secret, ip, ua, tenant, nowSeconds }) {
  if (!secret || !tenant) {
    throw new Error('signGateCookie requires secret and tenant');
  }
  const ts = Math.floor(typeof nowSeconds === 'number' ? nowSeconds : Date.now() / 1000);
  const jti = generateRandomHex(16);
  const ipPrefixHash = (await hmacSha256Hex(secret, `ip:${maskIpPrefix(ip)}`)).slice(0, 16);
  const uaHash = (await hmacSha256Hex(secret, `ua:${normalizeUserAgent(ua)}`)).slice(0, 16);
  const payload = `${ts}.${jti}.${ipPrefixHash}.${uaHash}.${tenant}`;
  const sig = await hmacSha256Hex(secret, payload);
  return {
    token: `${payload}.${sig}`,
    jti,
    ts
  };
}

export async function verifyGateCookie(cookieHeader, {
  secret,
  ip,
  ua,
  expectedTenant,
  nowSeconds,
  maxAgeSeconds = GATE_TTL_SECONDS
}) {
  if (!secret) {
    return { valid: false, reason: 'missing_secret' };
  }
  const rawToken = parseCookieValue(cookieHeader, GATE_COOKIE_NAME);
  if (!rawToken) {
    return { valid: false, reason: 'missing_cookie' };
  }
  const parts = rawToken.split('.');
  if (parts.length !== 6) {
    return { valid: false, reason: 'malformed_cookie' };
  }
  const [tsStr, jti, ipPrefixHash, uaHash, tenant, sig] = parts;
  if (!/^\d{10,12}$/.test(tsStr) || !/^[0-9a-f]{16,64}$/i.test(jti) || !/^[0-9a-f]{64}$/i.test(sig)) {
    return { valid: false, reason: 'malformed_cookie' };
  }
  const ts = Number(tsStr);
  const now = Math.floor(typeof nowSeconds === 'number' ? nowSeconds : Date.now() / 1000);
  if (!Number.isFinite(ts) || now - ts > maxAgeSeconds || ts - now > 60) {
    return { valid: false, reason: 'expired_cookie' };
  }
  if (expectedTenant && tenant !== expectedTenant) {
    return { valid: false, reason: 'tenant_mismatch' };
  }
  const payload = `${tsStr}.${jti}.${ipPrefixHash}.${uaHash}.${tenant}`;
  const expectedSig = await hmacSha256Hex(secret, payload);
  if (!constantTimeEqual(sig, expectedSig)) {
    return { valid: false, reason: 'invalid_signature' };
  }
  const expectedIpPrefixHash = (await hmacSha256Hex(secret, `ip:${maskIpPrefix(ip)}`)).slice(0, 16);
  const expectedUaHash = (await hmacSha256Hex(secret, `ua:${normalizeUserAgent(ua)}`)).slice(0, 16);
  if (!constantTimeEqual(ipPrefixHash, expectedIpPrefixHash) || !constantTimeEqual(uaHash, expectedUaHash)) {
    return { valid: false, reason: 'binding_mismatch' };
  }
  return { valid: true, jti, tenant, ts };
}

export function buildGateSetCookieHeader(token, maxAgeSeconds = GATE_TTL_SECONDS) {
  return `${GATE_COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly; Secure; SameSite=Lax`;
}
