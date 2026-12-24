import {
  FSSR_SLUG_RE,
  fetchFssrSiteConfig,
  sanitizeEmbedOrigins,
  signFssrFormToken
} from '../api/fssr-config.js';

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

export function buildFssrCspHeader(allowedEmbedOrigins = []) {
  const validOrigins = sanitizeEmbedOrigins(allowedEmbedOrigins);
  const frameAncestors = ["'self'", 'https://vorschau.fastsite.ch', 'https://studio.fastsite.ch', ...validOrigins].join(' ');
  return [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https://wmts.geo.admin.ch https://wmts0.geo.admin.ch https://wmts1.geo.admin.ch https://wmts2.geo.admin.ch https://wmts3.geo.admin.ch https://wmts4.geo.admin.ch https://api3.geo.admin.ch",
    "connect-src 'self' https://api3.geo.admin.ch https://vorschau.fastsite.ch https://studio.fastsite.ch",
    "font-src 'self' data:",
    `frame-ancestors ${frameAncestors}`,
    'upgrade-insecure-requests'
  ].join('; ');
}

function renderFssrHtml({ site, formToken, isEmbed, demoCockpit = false }) {
  const title = `${site.display_name} – Solarrechner`;
  const primary = /^#[0-9a-fA-F]{6}$/.test(String(site.fssr_config?.brand_primary || ''))
    ? site.fssr_config.brand_primary
    : '#C81E1E';
  const dark = /^#[0-9a-fA-F]{6}$/.test(String(site.fssr_config?.brand_dark || ''))
    ? site.fssr_config.brand_dark
    : '#111318';

  const bootstrap = {
    slug: site.slug,
    display_name: site.display_name,
    fssr_config: site.fssr_config,
    fssr_updated_at: site.fssr_updated_at || null,
    is_demo: Boolean(site.is_demo),
    embed: Boolean(isEmbed),
    demo_cockpit: Boolean(demoCockpit),
    form_token: formToken
  };

  return `<!doctype html>
<html lang="de-CH">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex, nofollow">
  <title>${escapeHtml(title)}</title>
  <link rel="stylesheet" href="/webpilot/lib/vendor/leaflet.min.css">
  <link rel="stylesheet" href="/webpilot/lib/wp-solarrechner.css">
  <style>
    :root { --fssr-primary: ${primary}; --fssr-dark: ${dark}; }
    html, body { margin: 0; padding: 0; background: #FAFAF8; color: #111318; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; overflow-x: clip; }
    .fssr-standalone-shell { max-width: 1200px; margin: 0 auto; padding: ${isEmbed ? '12px' : '32px 20px'}; }
  </style>
</head>
<body class="${isEmbed ? 'fssr-mode-embed' : 'fssr-mode-standalone'}">
  <main class="fssr-standalone-shell">
    <div id="fastsite-solarrechner" data-fssr-slug="${escapeHtml(site.slug)}" data-fssr-embed="${isEmbed ? '1' : '0'}"></div>
  </main>
  <script id="fssr-bootstrap" type="application/json">${safeJsonForScript(bootstrap)}</script>
  <script defer src="/webpilot/lib/vendor/leaflet.min.js"></script>
  <script defer src="/webpilot/lib/wp-solarrechner.js"></script>${demoCockpit ? '\n  <script defer src="/webpilot/lib/wp-solarrechner-demo-cockpit.js"></script>' : ''}
</body>
</html>`;
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const hostname = url.hostname.toLowerCase();

  // Defense-in-depth: fastsite.ch never serves /fssr/*
  if (hostname === 'fastsite.ch') {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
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
        Location: `${url.origin}/fssr/fssr-demo${url.search}`,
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

  const slug = String(rawParts[0] || '').trim().toLowerCase();
  if (slug === 'demo') {
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${url.origin}/fssr/fssr-demo${url.search}`,
        'Cache-Control': 'no-store'
      }
    });
  }

  if (!FSSR_SLUG_RE.test(slug)) {
    return new Response('Not Found', {
      status: 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const isNeutralAlias = slug === 'solarrechner';
  const lookupSlug = isNeutralAlias ? 'fssr-demo' : slug;
  const result = await fetchFssrSiteConfig(env, lookupSlug);
  if (!result.ok) {
    return new Response('Not Found', {
      status: result.status === 503 ? 503 : 404,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
    });
  }

  const site = isNeutralAlias
    ? { ...result.site, display_name: 'FastSite Solarrechner' }
    : result.site;
  const formToken = await signFssrFormToken(env?.FSSR_FORM_HMAC_SECRET, site.slug);
  const isEmbed = url.searchParams.get('embed') === '1' || url.searchParams.get('embed') === 'true';

  const headers = new Headers({
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    Vary: 'Origin',
    'Content-Security-Policy': buildFssrCspHeader(site.fssr_allowed_embed_origins),
    'X-Robots-Tag': 'noindex, nofollow',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  // Explicitly ensure no X-Frame-Options header is present (CSP frame-ancestors governs framing)
  headers.delete('X-Frame-Options');

  if (request.method === 'HEAD') {
    return new Response(null, { status: 200, headers });
  }

  const html = renderFssrHtml({ site, formToken, isEmbed, demoCockpit: isNeutralAlias && !isEmbed });
  return new Response(html, { status: 200, headers });
}
