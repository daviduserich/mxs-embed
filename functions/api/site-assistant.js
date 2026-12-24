// FastSite KI-Berater Edge API (Stufe 1A, 100 % VPS-frei auf Cloudflare Pages Functions)
// Canary: DEPLOY-MAP-2026-V1 | LANG-CH-2026-V1

export const SLUG_RE = /^[a-z0-9-]+$/;

export const ALLOWED_SLUGS = Object.freeze({
  'bucher-holzbau': 'preview-bucher-holzbau',
  'berater-demo': 'preview-bucher-holzbau'
});

export const BASE_ALLOWED_ORIGINS = Object.freeze([
  'https://fastsite.ch',
  'https://vorschau.fastsite.ch',
  'https://studio.fastsite.ch',
  'https://vorschau.magnet-xs.ch'
]);

export const ALLOWED_AUDIO_MIMES = Object.freeze([
  'audio/webm',
  'audio/mp4',
  'audio/ogg'
]);

const MAX_AUDIO_BASE64_BYTES = 2_600_000; // ~1.9 MB raw audio
const MAX_MESSAGES = 20;
const MAX_MESSAGE_CHARS = 1000;
const RATE_LIMIT_MAX = 20;
const RATE_LIMIT_WINDOW_SEC = 600;
const TOKEN_TTL_SEC = 7200;

export function resolveSlugFolder(rawSlug) {
  const slug = String(rawSlug || '').trim().toLowerCase();
  if (!slug || !SLUG_RE.test(slug)) return null;
  const folder = ALLOWED_SLUGS[slug];
  return folder ? { slug, folder } : null;
}

export function normalizeAudioMime(rawMime) {
  const base = String(rawMime || '').split(';')[0].trim().toLowerCase();
  if (ALLOWED_AUDIO_MIMES.includes(base)) return base;
  return null;
}

export function sanitizeOriginList(origins) {
  if (!Array.isArray(origins)) return [];
  const out = [];
  for (const item of origins) {
    const s = String(item || '').trim();
    if (!s) continue;
    try {
      const u = new URL(s);
      if (u.protocol === 'https:' && u.origin === s) {
        out.push(u.origin);
      }
    } catch {
      // ignore invalid origin
    }
  }
  return out;
}

export function isOriginAllowed(origin, extraOrigins = []) {
  if (!origin) return false;
  const clean = String(origin).trim();
  if (BASE_ALLOWED_ORIGINS.includes(clean)) return true;
  const extras = sanitizeOriginList(extraOrigins);
  return extras.includes(clean);
}

export function sanitizePhotoUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s || s.startsWith('//')) return null;
  if (s.startsWith('/')) return s;
  if (s.startsWith('https://vorschau.fastsite.ch/') || s.startsWith('https://studio.fastsite.ch/')) return s;
  return null;
}

export function sanitizeLinkUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return null;
  if (s.startsWith('//')) return null;
  if (s.startsWith('/')) return s;
  if (s.startsWith('https://')) return s;
  return null;
}

export function replaceEszett(text) {
  return String(text || '').replace(/\u00df/g, 'ss').replace(/\u1e9e/g, 'SS');
}

export function extractJsonObject(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;
  try {
    return JSON.parse(s);
  } catch {
    // Strip markdown code fences if present
  }
  const fenced = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    return JSON.parse(fenced);
  } catch {
    // Try substring between first { and last }
  }
  const first = s.indexOf('{');
  const last = s.lastIndexOf('}');
  if (first !== -1 && last > first) {
    try {
      return JSON.parse(s.slice(first, last + 1));
    } catch {
      return null;
    }
  }
  return null;
}

export function normalizeAdvisorResponse(parsed, fallbackText = '', knowledge = null) {
  if (!parsed || typeof parsed !== 'object') {
    const cleanFallback = replaceEszett(String(fallbackText || '').trim()) ||
      'Entschuldigung, ich konnte Ihre Anfrage gerade nicht vollständig verarbeiten. Bitte versuchen Sie es noch einmal oder hinterlassen Sie uns kurz Ihre Nummer für einen Rückruf.';
    return {
      ok: true,
      antwort: cleanFallback.slice(0, 1200),
      kontakt: null,
      referenzen: [],
      links: [],
      handoff_trigger: true,
      confidence: 'low'
    };
  }

  const antwort = replaceEszett(String(parsed.antwort || fallbackText || '').trim()).slice(0, 1200) ||
    'Gern helfe ich Ihnen weiter. Möchten Sie dazu einen kurzen Rückruf von unserem Team?';

  let kontakt = null;
  if (parsed.kontakt && typeof parsed.kontakt === 'object' && parsed.kontakt.name) {
    const kName = replaceEszett(String(parsed.kontakt.name || '').trim()).slice(0, 80);
    let kPhoto = sanitizePhotoUrl(parsed.kontakt.photo);
    if (!kPhoto && knowledge && Array.isArray(knowledge.team)) {
      const lowerName = kName.toLowerCase();
      const matched = knowledge.team.find((m) => String(m?.name || '').trim().toLowerCase() === lowerName);
      if (matched && matched.photo) {
        kPhoto = sanitizePhotoUrl(matched.photo);
      }
    }
    kontakt = {
      name: kName,
      role: replaceEszett(String(parsed.kontakt.role || '').trim()).slice(0, 100),
      phone: replaceEszett(String(parsed.kontakt.phone || '').trim()).slice(0, 40),
      email: String(parsed.kontakt.email || '').trim().slice(0, 100),
      photo: kPhoto || null
    };
  }

  const referenzen = Array.isArray(parsed.referenzen)
    ? parsed.referenzen.slice(0, 3).map((r) => ({
        title: replaceEszett(String(r?.title || '').trim()).slice(0, 120),
        detail: replaceEszett(String(r?.detail || '').trim()).slice(0, 220),
        link: sanitizeLinkUrl(r?.link)
      })).filter((r) => r.title)
    : [];

  const links = Array.isArray(parsed.links)
    ? parsed.links.slice(0, 3).map((l) => ({
        label: replaceEszett(String(l?.label || '').trim()).slice(0, 80),
        url: sanitizeLinkUrl(l?.url)
      })).filter((l) => l.label && l.url)
    : [];

  const rawConf = String(parsed.confidence || 'medium').toLowerCase();
  const confidence = ['high', 'medium', 'low'].includes(rawConf) ? rawConf : 'medium';
  const handoff_trigger = Boolean(parsed.handoff_trigger) || confidence === 'low';

  return {
    ok: true,
    antwort,
    kontakt,
    referenzen,
    links,
    handoff_trigger,
    confidence
  };
}

function getHmacSecret(env) {
  return String(
    env?.ADVISOR_HMAC_SECRET ||
    env?.FSSR_FORM_HMAC_SECRET ||
    'fastsite-advisor-v1a-ephemeral-salt'
  ).trim();
}

export async function signAdvisorToken(secret, slug, issuedAtUnix = Math.floor(Date.now() / 1000)) {
  const cleanSecret = String(secret || '').trim();
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const ts = Math.floor(Number(issuedAtUnix));
  if (!cleanSecret || !cleanSlug || !Number.isFinite(ts) || ts <= 0) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(cleanSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(`advisor|${cleanSlug}|${ts}`));
  const hex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${ts}.${hex}`;
}

export async function verifyAdvisorToken(secret, slug, token, nowUnix = Math.floor(Date.now() / 1000)) {
  const s = String(token || '').trim();
  const dot = s.indexOf('.');
  if (dot <= 0) return false;
  const ts = Number(s.slice(0, dot));
  if (!Number.isFinite(ts) || ts <= 0) return false;
  if (nowUnix - ts > TOKEN_TTL_SEC || ts - nowUnix > 60) return false;
  const expected = await signAdvisorToken(secret, slug, ts);
  if (!expected || expected.length !== s.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i += 1) {
    diff |= expected.charCodeAt(i) ^ s.charCodeAt(i);
  }
  return diff === 0;
}

function applyCorsHeaders(headers, reqOrigin, extraOrigins = []) {
  if (reqOrigin && isOriginAllowed(reqOrigin, extraOrigins)) {
    headers.set('Access-Control-Allow-Origin', reqOrigin);
    headers.set('Vary', 'Origin');
  }
  headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type, X-Advisor-Token');
  headers.set('Access-Control-Max-Age', '600');
}

function jsonResponse(payload, status = 200, reqOrigin = '', extraOrigins = []) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  applyCorsHeaders(headers, reqOrigin, extraOrigins);
  return new Response(JSON.stringify(payload), { status, headers });
}

export async function loadSiteKnowledge(env, urlOrigin, folder) {
  if (!env?.ASSETS || typeof env.ASSETS.fetch !== 'function') return null;
  const assetUrl = new URL(`/${folder}/site-knowledge.json`, urlOrigin);
  const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET' }));
  if (!res || !res.ok) return null;
  return await res.json();
}

async function checkRateLimit(request) {
  if (typeof caches === 'undefined' || !caches.default) {
    return { allowed: true };
  }
  try {
    const ip = (request.headers.get('CF-Connecting-IP') || 'unknown').replace(/[^a-zA-Z0-9:.-]/g, '');
    const bucket = Math.floor(Date.now() / 1000 / RATE_LIMIT_WINDOW_SEC);
    const cacheKey = new Request(`https://vorschau.fastsite.ch/__internal/rl/${ip}/${bucket}`, { method: 'GET' });
    const existing = await caches.default.match(cacheKey);
    let count = 0;
    if (existing) {
      const raw = await existing.text();
      count = Number.parseInt(raw, 10) || 0;
    }
    if (count >= RATE_LIMIT_MAX) {
      return { allowed: false, count };
    }
    const nextCount = count + 1;
    await caches.default.put(
      cacheKey,
      new Response(String(nextCount), {
        headers: { 'Cache-Control': `public, max-age=${RATE_LIMIT_WINDOW_SEC}` }
      })
    );
    return { allowed: true, count: nextCount };
  } catch {
    return { allowed: true };
  }
}

async function checkLeadIdempotency(slug, idempotencyKey) {
  if (typeof caches === 'undefined' || !caches.default || !idempotencyKey) {
    return { duplicate: false };
  }
  try {
    const cleanKey = String(idempotencyKey).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
    if (!cleanKey) return { duplicate: false };
    const cacheKey = new Request(`https://vorschau.fastsite.ch/__internal/idemp/${slug}/${cleanKey}`, { method: 'GET' });
    const existing = await caches.default.match(cacheKey);
    if (existing) {
      return { duplicate: true };
    }
    await caches.default.put(
      cacheKey,
      new Response('1', { headers: { 'Cache-Control': 'public, max-age=600' } })
    );
    return { duplicate: false };
  } catch {
    return { duplicate: false };
  }
}

function buildSystemInstruction(knowledge) {
  return [
    `Du bist der digitale Fachberater von "${knowledge.display_name}" (${knowledge.subtitle || ''}).`,
    'WICHTIGE REGELN:',
    '1. Antworte immer auf natürlichem Schweizer Hochdeutsch mit 100 % "ss" (NIEMALS das deutsche Eszett).',
    '2. Stütze dich ausschliesslich auf die untenstehende Wissensbasis. Erfinde keine Preise, Fristen, Personen oder Referenzen.',
    '3. Wenn eine Frage nicht in der Wissensbasis steht oder ein konkretes Projekt/Offerte gewünscht wird, antworte ehrlich und setze handoff_trigger=true sowie confidence="low" (bei Wissenslücke) oder "high" (bei Projektinteresse).',
    '4. Bleibe kurz, konkret und hilfreich (maximal 3 bis 4 Sätze in "antwort").',
    '5. Gib ausschliesslich ein gültiges JSON-Objekt mit genau diesem Schema zurück:',
    '{"antwort":"string","kontakt":{"name":"string","role":"string","phone":"string","email":"string"}|null,"referenzen":[{"title":"string","detail":"string","link":"string"}],"links":[{"label":"string","url":"string"}],"handoff_trigger":boolean,"confidence":"high"|"medium"|"low"}',
    '',
    'WISSENSBASIS (JSON):',
    JSON.stringify({
      display_name: knowledge.display_name,
      region: knowledge.region,
      address: knowledge.address,
      team: knowledge.team,
      services: knowledge.services,
      references: knowledge.references,
      facts: knowledge.facts,
      links: knowledge.links
    })
  ].join('\n');
}

async function callGeminiProvider({ env, model, payload, timeoutMs }) {
  const provider = String(env?.LLM_PROVIDER || 'gemini_api').trim().toLowerCase();
  if (provider === 'vertex_ch' || provider === 'infomaniak_ch') {
    return {
      ok: false,
      status: 503,
      code: 'PROVIDER_NOT_CONFIGURED',
      message: `Provider ${provider} ist in Stufe 1A noch nicht aktiviert.`
    };
  }

  const apiKey = String(env?.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      code: 'PROVIDER_NOT_CONFIGURED',
      message: 'KI-Berater ist im Demo-System noch nicht mit einem API-Schlüssel verbunden.'
    };
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!res.ok) {
      return {
        ok: false,
        status: 503,
        code: 'UPSTREAM_ERROR',
        upstream_status: res.status,
        message: 'Der KI-Dienst ist momentan nicht erreichbar.'
      };
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts
      ?.map((p) => (typeof p?.text === 'string' ? p.text : ''))
      .join('')
      .trim() || '';
    return { ok: true, text };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return {
        ok: false,
        status: 504,
        code: 'UPSTREAM_TIMEOUT',
        message: 'Die Antwort hat zu lange gedauert. Bitte versuchen Sie es noch einmal.'
      };
    }
    return {
      ok: false,
      status: 502,
      code: 'UPSTREAM_FETCH_FAILED',
      message: 'Verbindung zum KI-Dienst fehlgeschlagen.'
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function onRequest(context) {
  try {
    return await handleSiteAssistantRequest(context);
  } catch (err) {
    const reqOrigin = context?.request?.headers?.get('Origin') || '';
    return jsonResponse({
      ok: false,
      code: 'INTERNAL_ERROR',
      message: 'Unerwarteter Fehler im KI-Berater.'
    }, 500, reqOrigin);
  }
}

async function handleSiteAssistantRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const hostname = url.hostname.toLowerCase();

  // Defense-in-Depth: fastsite.ch never serves /api/site-assistant
  if (hostname === 'fastsite.ch') {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const reqOrigin = request.headers.get('Origin') || '';
  const querySlug = url.searchParams.get('slug') || '';
  let extraOrigins = [];
  if (querySlug) {
    const resolvedQ = resolveSlugFolder(querySlug);
    if (resolvedQ) {
      const kbQ = await loadSiteKnowledge(env, url.origin, resolvedQ.folder);
      if (kbQ?.allowed_embed_origins) {
        extraOrigins = kbQ.allowed_embed_origins;
      }
    }
  }

  // CORS Preflight (not counted in rate limit)
  if (request.method === 'OPTIONS') {
    const headers = new Headers({ 'Cache-Control': 'no-store' });
    applyCorsHeaders(headers, reqOrigin, extraOrigins);
    return new Response(null, { status: 204, headers });
  }

  // GET ?mode=init&slug=... -> returns public config + short-lived HMAC token
  if (request.method === 'GET') {
    const mode = (url.searchParams.get('mode') || 'init').toLowerCase();
    if (mode !== 'init') {
      return jsonResponse({ ok: false, code: 'INVALID_MODE' }, 400, reqOrigin, extraOrigins);
    }
    const resolved = resolveSlugFolder(querySlug);
    if (!resolved) {
      return jsonResponse({ ok: false, code: 'UNKNOWN_SLUG' }, 404, reqOrigin, extraOrigins);
    }
    const knowledge = await loadSiteKnowledge(env, url.origin, resolved.folder);
    if (!knowledge) {
      return jsonResponse({ ok: false, code: 'KNOWLEDGE_NOT_FOUND' }, 404, reqOrigin, extraOrigins);
    }
    extraOrigins = knowledge.allowed_embed_origins || extraOrigins;
    if (reqOrigin && !isOriginAllowed(reqOrigin, extraOrigins)) {
      return jsonResponse({ ok: false, code: 'ORIGIN_NOT_ALLOWED' }, 403, reqOrigin, extraOrigins);
    }
    const token = await signAdvisorToken(getHmacSecret(env), resolved.slug);
    return jsonResponse({
      ok: true,
      slug: resolved.slug,
      display_name: knowledge.display_name,
      subtitle: knowledge.subtitle || '',
      welcome_text: knowledge.welcome_text || '',
      starter_chips: Array.isArray(knowledge.starter_chips) ? knowledge.starter_chips.slice(0, 4) : [],
      is_demo: Boolean(knowledge.is_demo),
      token
    }, 200, reqOrigin, extraOrigins);
  }

  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, code: 'METHOD_NOT_ALLOWED' }, 405, reqOrigin, extraOrigins);
  }

  // Parse JSON body with size guard
  const contentLength = Number(request.headers.get('Content-Length') || 0);
  if (contentLength > 3_200_000) {
    return jsonResponse({ ok: false, code: 'PAYLOAD_TOO_LARGE' }, 413, reqOrigin, extraOrigins);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, code: 'INVALID_JSON' }, 400, reqOrigin, extraOrigins);
  }
  if (!body || typeof body !== 'object') {
    return jsonResponse({ ok: false, code: 'INVALID_BODY' }, 400, reqOrigin, extraOrigins);
  }

  const resolved = resolveSlugFolder(body.slug || querySlug);
  if (!resolved) {
    return jsonResponse({ ok: false, code: 'UNKNOWN_SLUG' }, 404, reqOrigin, extraOrigins);
  }

  const knowledge = await loadSiteKnowledge(env, url.origin, resolved.folder);
  if (!knowledge) {
    return jsonResponse({ ok: false, code: 'KNOWLEDGE_NOT_FOUND' }, 404, reqOrigin, extraOrigins);
  }
  extraOrigins = knowledge.allowed_embed_origins || extraOrigins;

  // Strict Origin Check
  if (!reqOrigin || !isOriginAllowed(reqOrigin, extraOrigins)) {
    return jsonResponse({ ok: false, code: 'ORIGIN_NOT_ALLOWED' }, 403, reqOrigin, extraOrigins);
  }

  // HMAC Token Verification
  const token = request.headers.get('X-Advisor-Token') || body.token || '';
  const validToken = await verifyAdvisorToken(getHmacSecret(env), resolved.slug, token);
  if (!validToken) {
    return jsonResponse({ ok: false, code: 'INVALID_OR_EXPIRED_TOKEN' }, 403, reqOrigin, extraOrigins);
  }

  // Rate Limit
  const rl = await checkRateLimit(request);
  if (!rl.allowed) {
    return jsonResponse({
      ok: false,
      code: 'RATE_LIMITED',
      message: 'Sie haben in kurzer Zeit viele Anfragen gestellt. Bitte warten Sie einige Minuten.'
    }, 429, reqOrigin, extraOrigins);
  }

  const mode = String(body.mode || '').trim().toLowerCase();

  // MODE: LEAD
  if (mode === 'lead') {
    if (String(body.website_hp || '').trim() !== '') {
      // Honeypot triggered -> silent success
      return jsonResponse({ ok: true, demo_mode: true, message: 'Vielen Dank für Ihre Anfrage.' }, 200, reqOrigin, extraOrigins);
    }
    const name = replaceEszett(String(body.name || '').trim()).slice(0, 100);
    const contact = String(body.contact || '').trim().slice(0, 120);
    if (name.length < 2 || contact.length < 5) {
      return jsonResponse({
        ok: false,
        code: 'INVALID_LEAD_INPUT',
        message: 'Bitte geben Sie Ihren Namen und eine Telefonnummer oder E-Mail-Adresse an.'
      }, 400, reqOrigin, extraOrigins);
    }
    const summaryPoints = Array.isArray(body.summary_points)
      ? body.summary_points.slice(0, 5).map((p) => replaceEszett(String(p || '').trim()).slice(0, 240)).filter(Boolean)
      : [];
    const idemp = await checkLeadIdempotency(resolved.slug, body.idempotency_key);
    if (idemp.duplicate) {
      return jsonResponse({
        ok: true,
        duplicate: true,
        demo_mode: Boolean(knowledge.preview_safe_mode),
        summary_points: summaryPoints,
        message: 'Ihre Rückruf-Anfrage wurde bereits entgegengenommen.'
      }, 200, reqOrigin, extraOrigins);
    }
    return jsonResponse({
      ok: true,
      demo_mode: Boolean(knowledge.preview_safe_mode),
      summary_points: summaryPoints,
      message: knowledge.preview_safe_mode
        ? 'Demo-Bestätigung: Im Live-Betrieb wird diese Rückruf-Anfrage samt Gesprächszusammenfassung direkt an das Büro des Betriebs zugestellt.'
        : 'Vielen Dank! Wir melden uns zeitnah bei Ihnen.'
    }, 200, reqOrigin, extraOrigins);
  }

  // MODE: TRANSCRIBE (Gemini Native Audio, 100 % ss)
  if (mode === 'transcribe') {
    const audioBase64 = String(body.audio_base64 || '').trim();
    const mimeType = normalizeAudioMime(body.mime_type);
    if (!audioBase64 || !mimeType) {
      return jsonResponse({ ok: false, code: 'INVALID_AUDIO' }, 400, reqOrigin, extraOrigins);
    }
    if (audioBase64.length > MAX_AUDIO_BASE64_BYTES) {
      return jsonResponse({
        ok: false,
        code: 'AUDIO_TOO_LARGE',
        message: 'Die Sprachaufnahme ist zu lang (maximal 45 Sekunden).'
      }, 413, reqOrigin, extraOrigins);
    }
    const model = String(env?.GEMINI_MODEL || 'gemini-3.6-flash').trim();
    const res = await callGeminiProvider({
      env,
      model,
      timeoutMs: 18000,
      payload: {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Transkribiere diese Sprachnachricht (kann Schweizerdeutsch oder Hochdeutsch sein) wörtlich und natürlich in klares Schweizer Hochdeutsch mit 100 % "ss" (niemals Eszett). Gib ausschliesslich den transkribierten Text ohne Erklärungen oder Anführungszeichen zurück.'
              },
              {
                inlineData: {
                  mimeType,
                  data: audioBase64
                }
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 400,
          thinkingConfig: { thinkingBudget: 0 }
        }
      }
    });
    if (!res.ok) {
      return jsonResponse({ ok: false, code: res.code, upstream_status: res.upstream_status || null, message: res.message }, res.status, reqOrigin, extraOrigins);
    }
    return jsonResponse({
      ok: true,
      transcript: replaceEszett(res.text).slice(0, MAX_MESSAGE_CHARS)
    }, 200, reqOrigin, extraOrigins);
  }

  // MODE: CHAT
  if (mode === 'chat') {
    const rawMessages = Array.isArray(body.messages) ? body.messages : [];
    if (rawMessages.length === 0 || rawMessages.length > MAX_MESSAGES) {
      return jsonResponse({ ok: false, code: 'INVALID_MESSAGES' }, 400, reqOrigin, extraOrigins);
    }
    const contents = [];
    for (const m of rawMessages) {
      const role = m?.role === 'model' ? 'model' : (m?.role === 'user' ? 'user' : null);
      const text = String(m?.text || '').trim().slice(0, MAX_MESSAGE_CHARS);
      if (!role || !text) {
        return jsonResponse({ ok: false, code: 'INVALID_MESSAGE_ITEM' }, 400, reqOrigin, extraOrigins);
      }
      contents.push({ role, parts: [{ text }] });
    }
    if (contents[contents.length - 1].role !== 'user') {
      return jsonResponse({ ok: false, code: 'LAST_MESSAGE_MUST_BE_USER' }, 400, reqOrigin, extraOrigins);
    }

    const model = String(env?.GEMINI_MODEL || 'gemini-3.6-flash').trim();
    const res = await callGeminiProvider({
      env,
      model,
      timeoutMs: 14000,
      payload: {
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(knowledge) }]
        },
        contents,
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1200,
          responseMimeType: 'application/json',
          thinkingConfig: { thinkingBudget: 0 }
        }
      }
    });
    if (!res.ok) {
      return jsonResponse({ ok: false, code: res.code, upstream_status: res.upstream_status || null, message: res.message }, res.status, reqOrigin, extraOrigins);
    }
    const parsed = extractJsonObject(res.text);
    const normalized = normalizeAdvisorResponse(parsed, res.text, knowledge);
    return jsonResponse(normalized, 200, reqOrigin, extraOrigins);
  }

  return jsonResponse({ ok: false, code: 'UNKNOWN_MODE' }, 400, reqOrigin, extraOrigins);
}
