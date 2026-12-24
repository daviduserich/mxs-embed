// FastSite KI-Berater Standalone- & Iframe-Embed-Hülle (/berater/<slug>)
// Canary: DEPLOY-MAP-2026-V1 | UI-LAYOUT-2026-V1 | LANG-CH-2026-V1

import {
  loadSiteKnowledge,
  resolveSlugFolder,
  sanitizeOriginList,
  signAdvisorToken
} from '../api/site-assistant.js';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(obj) {
  return JSON.stringify(obj)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildBeraterCspHeader(allowedEmbedOrigins = []) {
  const validOrigins = sanitizeOriginList(allowedEmbedOrigins);
  const frameAncestors = ["'self'", 'https://vorschau.fastsite.ch', 'https://studio.fastsite.ch', 'https://fastsite.ch', ...validOrigins];
  const uniqueAncestors = Array.from(new Set(frameAncestors)).join(' ');
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://vorschau.fastsite.ch https://studio.fastsite.ch",
    "connect-src 'self' https://vorschau.fastsite.ch https://studio.fastsite.ch",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    `frame-ancestors ${uniqueAncestors}`,
    'upgrade-insecure-requests'
  ].join('; ');
}

function renderBeraterHtml({ slug, knowledge, token, isEmbed }) {
  const title = `${knowledge.display_name} – KI-Berater`;
  const primary = /^#[0-9a-fA-F]{6}$/.test(String(knowledge.brand?.primary || ''))
    ? knowledge.brand.primary
    : '#9A4A1C';
  const dark = /^#[0-9a-fA-F]{6}$/.test(String(knowledge.brand?.dark || ''))
    ? knowledge.brand.dark
    : '#111318';

  const bootstrap = {
    slug,
    display_name: knowledge.display_name,
    subtitle: knowledge.subtitle || '',
    welcome_text: knowledge.welcome_text || '',
    starter_chips: Array.isArray(knowledge.starter_chips) ? knowledge.starter_chips.slice(0, 4) : [],
    is_demo: Boolean(knowledge.is_demo),
    embed: Boolean(isEmbed),
    token
  };

  return `<!doctype html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <meta http-equiv="X-Content-Type-Options" content="nosniff">
  <meta name="referrer" content="no-referrer">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/webpilot/lib/wp-ai-advisor.css">
  <style>
    :root { --akz: ${primary}; --wp-adv-accent: ${primary}; --wp-adv-dark: ${dark}; }
    html, body { margin: 0; padding: 0; background: #FAFAF8; color: #111318; font-family: Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; overflow-x: clip; }
    .berater-shell { max-width: 920px; margin: 0 auto; padding: ${isEmbed ? '8px' : '28px 16px'}; box-sizing: border-box; }
  </style>
</head>
<body class="${isEmbed ? 'berater-embed-mode' : 'berater-standalone-mode'}">
  <main class="berater-shell">
    <section
      data-wp-ai-advisor="${escapeHtml(slug)}"
      data-wp-ai-api="/api/site-assistant"
      data-wp-ai-embed="${isEmbed ? '1' : '0'}"
    ></section>
  </main>
  <script id="wp-ai-advisor-bootstrap" type="application/json">${safeJsonForScript(bootstrap)}</script>
  <script defer src="/webpilot/lib/wp-ai-advisor.js"></script>
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const hostname = url.hostname.toLowerCase();

  // Defense-in-Depth: fastsite.ch never serves /berater/*
  if (hostname === 'fastsite.ch') {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', {
      status: 405,
      headers: { Allow: 'GET, HEAD', 'Cache-Control': 'no-store' }
    });
  }

  const rawParts = Array.isArray(params?.slug) ? params.slug : (params?.slug ? [params.slug] : []);
  if (rawParts.length === 0) {
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${url.origin}/berater/bucher-holzbau${url.search}`,
        'Cache-Control': 'no-store'
      }
    });
  }
  if (rawParts.length > 1) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const resolved = resolveSlugFolder(rawParts[0]);
  if (!resolved) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const knowledge = await loadSiteKnowledge(env, url.origin, resolved.folder);
  if (!knowledge) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const secret = String(
    env?.ADVISOR_HMAC_SECRET ||
    env?.FSSR_FORM_HMAC_SECRET ||
    'fastsite-advisor-v1a-ephemeral-salt'
  ).trim();
  const token = await signAdvisorToken(secret, resolved.slug);
  const isEmbed = url.searchParams.get('embed') === '1';

  const html = renderBeraterHtml({
    slug: resolved.slug,
    knowledge,
    token,
    isEmbed
  });

  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'microphone=(self)',
    'Content-Security-Policy': buildBeraterCspHeader(knowledge.allowed_embed_origins || [])
  });

  return new Response(request.method === 'HEAD' ? null : html, { status: 200, headers });
}
