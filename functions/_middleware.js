import { TENANT_REDIRECTS } from './lib/tenant_redirects.js';
import { LIVE_DOMAINS } from './lib/live_domains_map.js';

const CLIENT_HOST_REDIRECT_MAP = new Map();
const CLIENT_LIVE_DOMAIN_MAP = new Map();
for (const entry of LIVE_DOMAINS) {
  if (!entry || entry.kind !== 'client' || entry.edge_hosted !== true || !entry.domain || !entry.folder) {
    continue;
  }
  const canonicalHost = String(entry.domain).trim().toLowerCase();
  const folder = String(entry.folder).trim().replace(/^\/+|\/+$/g, '');
  const allowedApiSet = new Set(
    Array.isArray(entry.allowed_api_paths)
      ? entry.allowed_api_paths.map((p) => String(p || '').trim().toLowerCase()).filter(Boolean)
      : []
  );
  const legacyRedirects = {};
  if (entry.legacy_redirects && typeof entry.legacy_redirects === 'object') {
    for (const [srcPath, dstPath] of Object.entries(entry.legacy_redirects)) {
      legacyRedirects[String(srcPath).toLowerCase()] = String(dstPath);
    }
  }
  CLIENT_LIVE_DOMAIN_MAP.set(canonicalHost, {
    domain: canonicalHost,
    folder,
    allowedApiSet,
    legacyRedirects
  });
  for (const redirHost of Array.isArray(entry.redirects) ? entry.redirects : []) {
    const cleanRedir = String(redirHost || '').trim().toLowerCase();
    if (cleanRedir && cleanRedir !== canonicalHost) {
      CLIENT_HOST_REDIRECT_MAP.set(cleanRedir, canonicalHost);
    }
  }
}
import {
  HASH_PREVIEW_ROUTES,
  PROTECTED_PREVIEW_FOLDERS,
  BLOCKED_PREVIEW_META_FILES
} from './lib/preview_access_map.js';
import {
  isAllowedHost,
  resolveTenantFromPathname,
  extractClientIp,
  detectBotUserAgent,
  signGateCookie,
  buildGateSetCookieHeader
} from './lib/meta-capi-config.js';
import {
  isAllowedAdsOriginHost,
  isAuthConfigured,
  isSharedStudioAssetPath,
  isValidSlug,
  normalizeAndValidateAdsPath,
  renderLoginHtml,
  verifySessionCookie,
  withAdsSecurityHeaders
} from './lib/ads-review-auth.js';

const VORSCHAU_SLUG_TO_FOLDER = {
  // Je&Mi thinking creation · Jenny Ettle (5033 Buchs AG): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-je-mi-v2 | Vollversion (-vollversion, -vv) -> preview-je-mi
  'je-mi': 'preview-je-mi-v2',
  'je-mi-v1': 'preview-je-mi-v2',
  'je-mi-v2': 'preview-je-mi-v2',
  'je-mi-vollversion': 'preview-je-mi',
  'je-mi-vv': 'preview-je-mi',

  // Familiengeschichten · Yvonne Theiler-Amsler (5306 Tegerfelden): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-familiengeschichten-v2 | Vollversion (-vollversion, -vv) -> preview-familiengeschichten
  'familiengeschichten': 'preview-familiengeschichten-v2',
  'familiengeschichten-v1': 'preview-familiengeschichten-v2',
  'familiengeschichten-v2': 'preview-familiengeschichten-v2',
  'familiengeschichten-vollversion': 'preview-familiengeschichten',
  'familiengeschichten-vv': 'preview-familiengeschichten',

  // Praxis für Psychologie und Autogenes Training · Lisa Schoch (4153 Reinach BL): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-praxis-v2 | Vollversion (-vollversion, -vv) -> preview-praxis
  'praxis': 'preview-praxis-v2',
  'praxis-v1': 'preview-praxis-v2',
  'praxis-v2': 'preview-praxis-v2',
  'praxis-vollversion': 'preview-praxis',
  'praxis-vv': 'preview-praxis',

  // Clean Equipe GmbH · Karolina Fabic (5727 Oberkulm): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-seit-v2 | Vollversion (-vollversion, -vv) -> preview-seit
  'seit': 'preview-seit-v2',
  'seit-v1': 'preview-seit-v2',
  'seit-v2': 'preview-seit-v2',
  'seit-vollversion': 'preview-seit',
  'seit-vv': 'preview-seit',
  'clean-equipe': 'preview-seit-v2',
  'clean-equipe-v2': 'preview-seit-v2',
  'clean-equipe-vollversion': 'preview-seit',

  // Good for Dogs · Martina Sidler (Baden & Birmenstorf): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-die-schule-v2 | Vollversion (-vollversion, -vv) -> preview-die-schule
  'die-schule': 'preview-die-schule-v2',
  'die-schule-v1': 'preview-die-schule-v2',
  'die-schule-v2': 'preview-die-schule-v2',
  'die-schule-vollversion': 'preview-die-schule',
  'die-schule-vv': 'preview-die-schule',
  'good-for-dogs': 'preview-die-schule-v2',
  'good-for-dogs-v2': 'preview-die-schule-v2',
  'good-for-dogs-vollversion': 'preview-die-schule',

  // get.more.sales · Carmen Caselli (Zofingen): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-get-more-sales-v2 | Vollversion (-vollversion, -vv) -> preview-get-more-sales
  'get-more-sales': 'preview-get-more-sales-v2',
  'get-more-sales-v1': 'preview-get-more-sales-v2',
  'get-more-sales-v2': 'preview-get-more-sales-v2',
  'get-more-sales-vollversion': 'preview-get-more-sales',
  'get-more-sales-vv': 'preview-get-more-sales',

  // MONDOCANI · Die mobile Hundeschule (Dorette Sieber, Solothurn): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-mondocani-v2 | Vollversion (-vollversion, -vv) -> preview-mondocani
  'mondocani': 'preview-mondocani-v2',
  'mondocani-v1': 'preview-mondocani-v2',
  'mondocani-v2': 'preview-mondocani-v2',
  'mondocani-vollversion': 'preview-mondocani',
  'mondocani-vv': 'preview-mondocani',

  // Holz-Susi GmbH (Frick AG): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-holz-susi-v2 | Vollversion (-vollversion, -vv) -> preview-holz-susi
  'holz-susi': 'preview-holz-susi-v2',
  'holz-susi-v1': 'preview-holz-susi-v2',
  'holz-susi-v2': 'preview-holz-susi-v2',
  'holz-susi-vollversion': 'preview-holz-susi',
  'holz-susi-vv': 'preview-holz-susi',
  'holz-susi-original': 'preview-holz-susi-original',

  // JOMA Solar GmbH (Wettingen): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-joma-v2 | Vollversion (-vollversion, -vv) -> preview-joma
  'joma': 'preview-joma-v2',
  'joma-v1': 'preview-joma-v2',
  'joma-v2': 'preview-joma-v2',
  'joma-vollversion': 'preview-joma',
  'joma-vv': 'preview-joma',
  'joma-original': 'preview-joma-original',
  'joma-modern': 'preview-joma-modern',
  'joma-original-slider': 'preview-joma-original',

  // Atelier Piede – Praxis fuer Fusspflege (Koelliken AG): Pragmatischer One-Pager ab Flyer
  'atelier-piede': 'preview-atelier-piede',
  'atelier-piede-v2': 'preview-atelier-piede',
  'atelier-piede-vollversion': 'preview-atelier-piede',
  'piede': 'preview-atelier-piede',

  // EWAG / E. Widmer AG (Suhr AG): 1:1 Original-Uebernahme & 1:1 Modern-Tweak
  'ewagsuhr': 'preview-ewagsuhr-modern',
  'ewagsuhr-original': 'preview-ewagsuhr-original',
  'ewagsuhr-modern': 'preview-ewagsuhr-modern',
  'ewagsuhr-original-v2': 'preview-ewagsuhr-original-v2',
  'ewagsuhr-modern-v2': 'preview-ewagsuhr-modern-v2',

  // Hochuli Schlossrued AG (hochuli-gruppe.ch): 1:1 Original-Uebernahme & 1:1 Modern-Tweak (v2 nur ueber Hashes)
  'hochuli-original': 'preview-hochuli-original',
  'hochuli-modern': 'preview-hochuli-modern',

  // Balance Drive AG (balance-drive.com): 1:1 Modern-Tweak
  'balance-drive': 'preview-balance-drive-modern',
  'balance-drive-modern': 'preview-balance-drive-modern',

  // LEHMANN 2000 AG (Zofingen AG): Schlanke Test-Vorschau mit Solarrechner-Einbauzone
  'lehmann2000': 'preview-lehmann2000',
  'lehmann-2000': 'preview-lehmann2000',

  // Weltmädchenfussballtag Winterthur (Sportpark Deutweg / WIN4): Vorschau für David & Jenny
  'weltmaedchenfussballtag': 'preview-weltmaedchenfussballtag',
  'weltmaedchenfussballtag-vollversion': 'preview-weltmaedchenfussballtag',
  'weltmaedchenfussballtag-vv': 'preview-weltmaedchenfussballtag',

  // FastSite Spielwiese (Intern · David & Jenny): Demo- und Blog-Werkstatt (noindex)
  'spielwiese': 'preview-spielwiese',
  'spielwiese-vollversion': 'preview-spielwiese',
  'spielwiese-vv': 'preview-spielwiese',

  // IMP GmbH · Matthias Iseli (Schreinerei- & Holzbau-Marketing): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-imp-marketing-v2 | Vollversion (-vollversion, -vv) -> preview-imp-marketing
  'imp-marketing': 'preview-imp-marketing-v2',
  'imp-marketing-v1': 'preview-imp-marketing-v2',
  'imp-marketing-v2': 'preview-imp-marketing-v2',
  'imp-marketing-vollversion': 'preview-imp-marketing',
  'imp-marketing-vv': 'preview-imp-marketing',

  // Herzensarbeit (Anne-Katrin Koch): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-herzensarbeit-v2 | Vollversion (-vollversion, -vv) -> preview-herzensarbeit
  'herzensarbeit': 'preview-herzensarbeit-v2',
  'herzensarbeit-v1': 'preview-herzensarbeit-v2',
  'herzensarbeit-v2': 'preview-herzensarbeit-v2',
  'herzensarbeit-vollversion': 'preview-herzensarbeit',
  'herzensarbeit-vv': 'preview-herzensarbeit',
  'herzensarbeit-original': 'preview-herzensarbeit-original',

  // Free's: Zeigeversion (-v2, -v1, ohne Suffix) -> preview-frees-v2 | Vollversion (-vollversion, -vv) -> preview-frees
  'frees': 'preview-frees-v2',
  'frees-v1': 'preview-frees-v2',
  'frees-v2': 'preview-frees-v2',
  'frees-vollversion': 'preview-frees',
  'frees-vv': 'preview-frees',

  // Innere Stärke (Wüest + Paneduro): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-innere-staerke-v2 | Vollversion (-vollversion, -vv) -> preview-innere-staerke
  'innere-staerke': 'preview-innere-staerke-v2',
  'innere-staerke-v1': 'preview-innere-staerke-v2',
  'innere-staerke-v2': 'preview-innere-staerke-v2',
  'innere-staerke-vollversion': 'preview-innere-staerke',
  'innere-staerke-vv': 'preview-innere-staerke',

  // FC Schlieren: Zeigeversion (-v2, -v1, ohne Suffix) -> preview-fcschlieren-v2 | Vollversion (-vollversion, -vv) -> preview-fcschlieren
  'fcschlieren': 'preview-fcschlieren-v2',
  'fcschlieren-v1': 'preview-fcschlieren-v2',
  'fcschlieren-v2': 'preview-fcschlieren-v2',
  'fcschlieren-vollversion': 'preview-fcschlieren',
  'fcschlieren-vv': 'preview-fcschlieren',

  // SC Fulenbach: Zeigeversion (-v2, -v1, ohne Suffix) -> preview-scfulenbach
  'scfulenbach': 'preview-scfulenbach',
  'scfulenbach-v1': 'preview-scfulenbach',
  'scfulenbach-v2': 'preview-scfulenbach',
  'scfulenbach-vollversion': 'preview-scfulenbach',
  'scfulenbach-vv': 'preview-scfulenbach',

  // FC Attiswil: Zeigeversion (-v2, -v1, ohne Suffix) -> preview-fcattiswil
  'fcattiswil': 'preview-fcattiswil',
  'fcattiswil-v1': 'preview-fcattiswil',
  'fcattiswil-v2': 'preview-fcattiswil',
  'fcattiswil-vollversion': 'preview-fcattiswil',
  'fcattiswil-vv': 'preview-fcattiswil',

  // Autohauser AG (Oftringen): Zeigeversion (-v2, -v1, ohne Suffix) -> preview-autohauser-v2 | Vollversion (-vollversion, -vv) -> preview-autohauser
  'autohauser': 'preview-autohauser-v2',
  'autohauser-v1': 'preview-autohauser-v2',
  'autohauser-v2': 'preview-autohauser-v2',
  'autohauser-vollversion': 'preview-autohauser',
  'autohauser-vv': 'preview-autohauser',

  // Weitere Mandanten-Aliase
  'hochuli-v2': 'preview-hochuli',
  'hochuli-vollversion': 'preview-hochuli',
  'hochuli-vv': 'preview-hochuli',
  'her11-v2': 'preview-her11',
  'her11-vollversion': 'preview-her11',
  'her11-vv': 'preview-her11',
  'hiltbrand-v2': 'preview-hiltbrand',
  'hiltbrand-vollversion': 'preview-hiltbrand',
  'hiltbrand-vv': 'preview-hiltbrand',
  'birchmeier-v2': 'preview-birchmeier',
  'birchmeier-vollversion': 'preview-birchmeier',
  'birchmeier-vv': 'preview-birchmeier'
};


const ENTERPRISE_SECURITY_HEADERS = {
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self), microphone=(self), geolocation=(self)'
};

function applyEnterpriseSecurityHeaders(response) {
  if (!response) return response;
  const headers = new Headers(response.headers);
  for (const [headerName, headerValue] of Object.entries(ENTERPRISE_SECURITY_HEADERS)) {
    if (!headers.has(headerName)) {
      headers.set(headerName, headerValue);
    }
  }
  // WICHTIGE INVARIANZ: Niemals X-Frame-Options: DENY oder frame-ancestors 'none' setzen,
  // da embed.magnet-xs.ch, Kunden-Previews und Studio-Cockpits in Iframes eingebettet werden!
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

const STATIC_ASSET_EXT_RE = /\.(?:png|jpe?g|webp|gif|svg|ico|css|js|mjs|woff2?|ttf|eot|map|json|xml|txt|pdf|mp4|webm)$/i;

function wantsMarkdownNegotiation(request) {
  const accept = (request.headers.get('Accept') || '').toLowerCase();
  if (!accept.includes('text/markdown')) return false;
  const mdIdx = accept.indexOf('text/markdown');
  const htmlIdx = accept.indexOf('text/html');
  return htmlIdx === -1 || mdIdx < htmlIdx;
}

function resolveTenantRedirect(folder, relPath, url, externalPrefix = '') {
  const rules = folder && TENANT_REDIRECTS ? TENANT_REDIRECTS[folder] : null;
  if (!rules) return null;
  let normRel = (relPath || '/').replace(/\/+$/, '');
  if (!normRel) normRel = '/';
  const rule = rules[normRel] || rules[normRel.toLowerCase()];
  if (!rule || !rule.to) return null;

  let dest = rule.to;
  let targetUrl;
  if (/^https?:\/\//i.test(dest)) {
    targetUrl = new URL(dest);
  } else {
    if (!dest.startsWith('/')) dest = `/${dest}`;
    targetUrl = new URL(`${externalPrefix}${dest}`, url.origin);
  }
  if (url.search && !targetUrl.search) {
    targetUrl.search = url.search;
  }
  return new Response(null, {
    status: rule.status || 301,
    headers: {
      'Location': targetUrl.toString(),
      'Cache-Control': 'public, max-age=3600'
    }
  });
}

async function serveMarkdownTwin(context, folder, url) {
  if (!folder) return null;
  const method = context.request.method === 'HEAD' ? 'HEAD' : 'GET';
  const mdUrl = new URL(`/${folder}/llms.txt`, url.origin);
  const mdRes = await context.env.ASSETS.fetch(new Request(mdUrl, { method }));
  if (mdRes.status === 200) {
    const headers = new Headers(mdRes.headers);
    headers.set('Content-Type', 'text/markdown; charset=utf-8');
    headers.set('Vary', 'Accept');
    headers.set('Cache-Control', 'public, max-age=300');
    return new Response(method === 'HEAD' ? null : mdRes.body, {
      status: 200,
      headers
    });
  }
  return null;
}

function appendDiscoveryLinkHeader(headers, prefix = '') {
  const cleanPrefix = prefix ? `/${prefix.replace(/^\/+|\/+$/g, '')}` : '';
  headers.append(
    'Link',
    `<${cleanPrefix}/llms.txt>; rel="describedby"; type="text/markdown", <${cleanPrefix}/sitemap.xml>; rel="sitemap"; type="application/xml"`
  );
}

async function serveTenant404(context, folder, url, baseHref = '/') {
  if (STATIC_ASSET_EXT_RE.test(url.pathname)) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }
  const isHead = context.request.method === 'HEAD';
  let usedTenant = false;
  let errRes = null;
  if (folder) {
    const tenantErrUrl = new URL(`/${folder}/404.html`, url.origin);
    const cand = await context.env.ASSETS.fetch(new Request(tenantErrUrl, { method: 'GET' }));
    if (cand.status === 200) {
      errRes = cand;
      usedTenant = true;
    }
  }
  if (!errRes) {
    const rootErrUrl = new URL('/404.html', url.origin);
    errRes = await context.env.ASSETS.fetch(new Request(rootErrUrl, { method: 'GET' }));
  }
  if (!errRes || errRes.status !== 200) {
    return new Response('404 Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }
  let html = await errRes.text();
  if (usedTenant && baseHref && !/<base\b/i.test(html)) {
    html = html.replace(/<head\b([^>]*)>/i, `<head$1>\n  <base href="${baseHref}">`);
  }
  return new Response(isHead ? null : html, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}


function normalizeHiddenPageFilename(pathname, folder) {
  if (!pathname) return '';
  let p = String(pathname).split('?')[0].split('#')[0].trim();
  const folderPrefix = folder ? `/${folder.toLowerCase()}/` : '';
  if (folderPrefix && p.toLowerCase().startsWith(folderPrefix)) {
    p = p.slice(folderPrefix.length);
  }
  p = p.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase();
  if (!p || p === 'index.html' || p === 'index') return 'index.html';
  if (p.includes('/')) return '';
  if (!p.endsWith('.html') && !p.includes('.')) p = `${p}.html`;
  return p;
}

async function resolveHiddenPageGate(context, response, targetFolder, resolvedAssetPath, url, baseHref, allowStudioAuth, isHead) {
  if (!response || response.status !== 200 || !targetFolder) {
    return response;
  }
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (!ct.includes('text/html')) {
    return response;
  }
  const pageFile = normalizeHiddenPageFilename(resolvedAssetPath, targetFolder);
  if (!pageFile || pageFile === 'index.html' || pageFile === 'cockpit.html' || pageFile === '404.html') {
    if (isHead) {
      return new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    return response;
  }

  let hiddenByJson = false;
  try {
    const hpUrl = new URL(`/${targetFolder}/hidden-pages.json`, url.origin);
    const hpRes = await context.env.ASSETS.fetch(new Request(hpUrl, { method: 'GET' }));
    if (hpRes && hpRes.status === 200) {
      const hpRaw = await hpRes.text();
      let hpData = null;
      try {
        hpData = JSON.parse(hpRaw);
      } catch {
        // Fail-closed: corrupt hidden-pages.json blocks non-index pages
        hiddenByJson = true;
      }
      if (!hiddenByJson && hpData) {
        const list = Array.isArray(hpData)
          ? hpData
          : (Array.isArray(hpData.hidden_pages) ? hpData.hidden_pages : []);
        const hiddenSet = new Set(list.map(x => String(x || '').trim().toLowerCase()).filter(Boolean));
        if (hiddenSet.has(pageFile)) {
          hiddenByJson = true;
        }
      }
    }
  } catch {
    // Asset fetch unavailable -> keep meta check active
  }

  const bodyText = await response.text();
  const headSlice = bodyText.slice(0, 8192);
  const hiddenByMeta = /<meta\b[^>]*\bname\s*=\s*["']wp-page-hidden["'][^>]*\bcontent\s*=\s*["']true["'][^>]*>/i.test(headSlice)
    || /<meta\b[^>]*\bcontent\s*=\s*["']true["'][^>]*\bname\s*=\s*["']wp-page-hidden["'][^>]*>/i.test(headSlice);

  const isHidden = hiddenByJson || hiddenByMeta;
  if (!isHidden) {
    const outHeaders = new Headers(response.headers);
    return new Response(isHead ? null : bodyText, {
      status: response.status,
      statusText: response.statusText,
      headers: outHeaders
    });
  }

  if (!allowStudioAuth) {
    const denied = await serveTenant404(context, targetFolder, url, '/');
    const dHdrs = new Headers(denied.headers);
    dHdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    dHdrs.set('CDN-Cache-Control', 'no-store');
    dHdrs.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(isHead ? null : denied.body, { status: 404, headers: dHdrs });
  }

  const denyAuth = await enforceWebPilotEdgeAuth(context, url, 'cockpit', targetFolder);
  if (denyAuth !== null) {
    const denied = await serveTenant404(context, targetFolder, url, baseHref || `/${targetFolder}/`);
    const dHdrs = new Headers(denied.headers);
    dHdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    dHdrs.set('CDN-Cache-Control', 'no-store');
    dHdrs.set('X-Robots-Tag', 'noindex, nofollow');
    return new Response(isHead ? null : denied.body, { status: 404, headers: dHdrs });
  }

  const okHeaders = new Headers(response.headers);
  okHeaders.set('X-Robots-Tag', 'noindex, nofollow');
  okHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  okHeaders.set('CDN-Cache-Control', 'no-store');
  okHeaders.delete('ETag');
  return new Response(isHead ? null : bodyText, {
    status: 200,
    statusText: 'OK',
    headers: okHeaders
  });
}

const WEBPILOT_EDGE_CHECK_URL = 'https://acp-plausible-tracking.acp-authentic-content-pilot.com/api/publish-career/auth/edge-check';

async function enforceWebPilotEdgeAuth(context, url, scope, siteSlug = '') {
  const checkUrl = `${WEBPILOT_EDGE_CHECK_URL}?scope=${encodeURIComponent(scope)}&site=${encodeURIComponent(siteSlug)}`;
  try {
    const authRes = await fetch(checkUrl, {
      method: 'GET',
      headers: {
        'Cookie': context.request.headers.get('Cookie') || '',
        'X-Forwarded-Host': url.hostname
      }
    });
    if (authRes.status === 200) {
      return null;
    }
    if (authRes.status === 403) {
      const escHtml = (v) => String(v || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      const rawEmail = (authRes.headers.get('X-WebPilot-Email') || '').trim();
      const safeEmail = escHtml(rawEmail);
      const emailBadge = safeEmail
        ? `<div class="acct">Angemeldet als: <strong>${safeEmail}</strong></div>`
        : '';
      const switchHref = escHtml(`/login?switch=1&next=${encodeURIComponent(`${url.pathname}${url.search}`)}`);
      const html = `<!doctype html><html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Kein Zugriff</title><link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2040%2040%27%20shape-rendering%3D%27geometricPrecision%27%3E%3Cdefs%3E%3ClinearGradient%20id%3D%27fav-m5-fill%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%270%27%3E%3Cstop%20offset%3D%270%25%27%20stop-color%3D%27%23111318%27%20stop-opacity%3D%270.22%27%2F%3E%3Cstop%20offset%3D%2750%25%27%20stop-color%3D%27%23111318%27%20stop-opacity%3D%270.06%27%2F%3E%3Cstop%20offset%3D%27100%25%27%20stop-color%3D%27%23111318%27%20stop-opacity%3D%270%27%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%27fav-m5-stroke%27%20x1%3D%270%27%20y1%3D%270%27%20x2%3D%271%27%20y2%3D%270%27%3E%3Cstop%20offset%3D%270%25%27%20stop-color%3D%27%23111318%27%20stop-opacity%3D%270.95%27%2F%3E%3Cstop%20offset%3D%2755%25%27%20stop-color%3D%27%23111318%27%20stop-opacity%3D%270.45%27%2F%3E%3Cstop%20offset%3D%27100%25%27%20stop-color%3D%27%23111318%27%20stop-opacity%3D%270.10%27%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Crect%20x%3D%271%27%20y%3D%271%27%20width%3D%2738%27%20height%3D%2738%27%20rx%3D%278.5%27%20fill%3D%27%23FFFFFF%27%2F%3E%3Crect%20x%3D%271%27%20y%3D%271%27%20width%3D%2738%27%20height%3D%2738%27%20rx%3D%278.5%27%20fill%3D%27url%28%23fav-m5-fill%29%27%20stroke%3D%27url%28%23fav-m5-stroke%29%27%20stroke-width%3D%272.1%27%2F%3E%3Cg%20transform%3D%27translate%286.52%2C%207.04%29%20scale%280.72%29%27%3E%3Cpath%20d%3D%27M%203.8%202%20L%209.2%202%20Q%2011%202%2012.08%203.44%20L%2021.92%2016.56%20Q%2023%2018%2021.92%2019.44%20L%2012.08%2032.56%20Q%2011%2034%209.2%2034%20L%203.8%2034%20Q%202%2034%203.08%2032.56%20L%2012.92%2019.44%20Q%2014%2018%2012.92%2016.56%20L%203.08%203.44%20Q%202%202%203.8%202%20Z%27%20fill%3D%27%23111318%27%2F%3E%3Cpath%20d%3D%27M%2017.8%202%20L%2022.2%202%20Q%2024%202%2025.08%203.44%20L%2034.92%2016.56%20Q%2036%2018%2034.92%2019.44%20L%2025.08%2032.56%20Q%2024%2034%2022.2%2034%20L%2017.8%2034%20Q%2016%2034%2017.08%2032.56%20L%2026.92%2019.44%20Q%2028%2018%2026.92%2016.56%20L%2017.08%203.44%20Q%2016%202%2017.8%202%20Z%27%20fill%3D%27%23C81E1E%27%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E"><style>body{font-family:system-ui,sans-serif;background:#0b0f17;color:#f1f5f9;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px}.card{max-width:480px;width:100%;background:#131a26;border:1px solid #263145;border-radius:8px;padding:28px}.acct{margin:14px 0 6px;padding:10px 12px;background:#0f172a;border:1px solid #263145;border-radius:8px;font-size:13px;color:#cbd5e1;word-break:break-all}.acct strong{color:#fff}.btn{display:inline-block;margin-top:16px;margin-right:10px;padding:10px 16px;border-radius:8px;background:#f97316;color:#fff;text-decoration:none;font-weight:600}.btn-sec{background:#1e293b;color:#cbd5e1}</style></head><body><div class="card"><h2>Kein Zugriff auf diesen Bereich</h2><p>Dein Konto ist angemeldet, besitzt aber keine Berechtigung für diese Website oder das Partner-Portal.</p>${emailBadge}<a class="btn" href="/partner/">Zum Dashboard</a><a class="btn btn-sec" href="${switchHref}">Konto wechseln</a></div></body></html>`;
      return new Response(html, {
        status: 403,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
        }
      });
    }
  } catch (err) {
    // Fail-Closed bei Netzwerk- oder Backend-Fehler
  }
  const nextTarget = `${url.pathname}${url.search}`;
  const loginUrl = `${url.origin}/login?next=${encodeURIComponent(nextTarget)}`;
  return new Response(null, {
    status: 302,
    headers: {
      'Location': loginUrl,
      'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
    }
  });
}

async function maybeAttachMetaGateCookie(context, response) {
  if (!response || (response.status !== 200 && response.status !== 304)) return response;
  if (context.request.method !== 'GET') return response;

  const url = new URL(context.request.url);
  if (!isAllowedHost(url.hostname)) return response;
  if (url.pathname.startsWith('/api/')) return response;

  const isCockpitRoute = url.pathname.includes('/cockpit') || url.pathname.endsWith('/cockpit.html') || url.searchParams.get('studio') === 'true';
  if (isCockpitRoute) return response;

  const tenantCfg = resolveTenantFromPathname(url.pathname);
  if (!tenantCfg) return response;

  const ct = (response.headers.get('content-type') || '').toLowerCase();
  const isAsset = STATIC_ASSET_EXT_RE.test(url.pathname);
  const looksHtml = ct.includes('text/html') || (response.status === 304 && !isAsset);
  if (!looksHtml) return response;

  const ua = context.request.headers.get('User-Agent') || '';
  if (detectBotUserAgent(ua).isBot) return response;

  const gateSecret = context.env?.META_CAPI_GATE_SECRET;
  if (!gateSecret) {
    console.error('[middleware] META_CAPI_GATE_SECRET missing on allowed host:', url.hostname);
    return response;
  }

  const { token } = await signGateCookie({
    secret: gateSecret,
    ip: extractClientIp(context.request),
    ua,
    tenant: tenantCfg.tenant
  });

  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', buildGateSetCookieHeader(token));
  headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
  return new Response(response.status === 304 ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

function finalizeStudioResponse(isStudioReqHost, res) {
  if (!isStudioReqHost || !res) return res;
  const h = new Headers(res.headers);
  h.set('X-Robots-Tag', 'noindex, nofollow');
  h.delete('Link');
  const ct = (h.get('content-type') || '').toLowerCase();
  if (ct.includes('text/html') || [301, 302, 307, 308].includes(res.status)) {
    h.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    h.set('CDN-Cache-Control', 'no-store');
    h.delete('ETag');
  }
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: h
  });
}

const FASTSITE_FAVICON_SVG = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40' shape-rendering='geometricPrecision'><defs><linearGradient id='fav-m5-fill' x1='0' y1='0' x2='1' y2='0'><stop offset='0%' stop-color='#111318' stop-opacity='0.22'/><stop offset='50%' stop-color='#111318' stop-opacity='0.06'/><stop offset='100%' stop-color='#111318' stop-opacity='0'/></linearGradient><linearGradient id='fav-m5-stroke' x1='0' y1='0' x2='1' y2='0'><stop offset='0%' stop-color='#111318' stop-opacity='0.95'/><stop offset='55%' stop-color='#111318' stop-opacity='0.45'/><stop offset='100%' stop-color='#111318' stop-opacity='0.10'/></linearGradient></defs><rect x='1' y='1' width='38' height='38' rx='8.5' fill='#FFFFFF'/><rect x='1' y='1' width='38' height='38' rx='8.5' fill='url(#fav-m5-fill)' stroke='url(#fav-m5-stroke)' stroke-width='2.1'/><g transform='translate(6.52, 7.04) scale(0.72)'><path d='M 3.8 2 L 9.2 2 Q 11 2 12.08 3.44 L 21.92 16.56 Q 23 18 21.92 19.44 L 12.08 32.56 Q 11 34 9.2 34 L 3.8 34 Q 2 34 3.08 32.56 L 12.92 19.44 Q 14 18 12.92 16.56 L 3.08 3.44 Q 2 2 3.8 2 Z' fill='#111318'/><path d='M 17.8 2 L 22.2 2 Q 24 2 25.08 3.44 L 34.92 16.56 Q 36 18 34.92 19.44 L 25.08 32.56 Q 24 34 22.2 34 L 17.8 34 Q 16 34 17.08 32.56 L 26.92 19.44 Q 28 18 26.92 16.56 L 17.08 3.44 Q 16 2 17.8 2 Z' fill='#C81E1E'/></g></svg>";

function serveFastSiteFavicon(context) {
  return new Response(context.request.method === 'HEAD' ? null : FASTSITE_FAVICON_SVG, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=86400'
    }
  });
}

function handleStudioEarlyPerimeter(context, reqUrl) {
  const reqPath = reqUrl.pathname.toLowerCase();
  if (reqPath === '/favicon.ico' && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
    return serveFastSiteFavicon(context);
  }
  if (reqPath === '/robots.txt') {
    return new Response(
      context.request.method === 'HEAD' ? null : 'User-agent: *\nDisallow: /\n',
      { status: 200, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
  if (reqPath === '/' || reqPath === '') {
    return new Response(null, {
      status: 302,
      headers: { 'Location': 'https://studio.fastsite.ch/login/' }
    });
  }
  if (
    reqPath === '/ads-review' || reqPath.startsWith('/ads-review/') ||
    reqPath === '/webpilot' || reqPath.startsWith('/webpilot/') ||
    reqPath === '/mxs-talent' || reqPath.startsWith('/mxs-talent/') ||
    reqPath === '/partner-jobs' || reqPath.startsWith('/partner-jobs/')
  ) {
    return new Response(
      context.request.method === 'HEAD' ? null : 'Not Found',
      { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
    );
  }
  return null;
}

async function enforceAdsReviewGuard(context) {
  try {
    const url = new URL(context.request.url);
    const hostname = url.hostname.toLowerCase();
    const isHead = context.request.method === 'HEAD';
    const norm = normalizeAndValidateAdsPath(url.pathname);
    if (!norm.ok) {
      if (url.pathname.toLowerCase().includes('ads-review') || hostname === 'ads.magnet-xs.ch') {
        return new Response(isHead ? null : 'Bad Request', {
          status: 400,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
      return null;
    }

    const isAdsPath = norm.lowerSegments[0] === 'ads-review' || norm.lowerPath.startsWith('/api/ads-review');

    if (hostname === 'ads.magnet-xs.ch') {
      if (norm.lowerSegments.length === 0) {
        return new Response(null, {
          status: 302,
          headers: { 'Location': `${url.origin}/ads-review/` }
        });
      }
      if (!isAdsPath) {
        return new Response(isHead ? null : 'Not Found', {
          status: 404,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
    }

    if (!isAdsPath) {
      return null;
    }

    if (!isAllowedAdsOriginHost(hostname)) {
      return new Response(isHead ? null : 'Not Found', {
        status: 404,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    if (norm.lowerPath.startsWith('/api/ads-review')) {
      return await context.next();
    }

    const accept = (context.request.headers.get('Accept') || '').toLowerCase();
    const looksLikePage = (
      norm.lowerPath === '/ads-review' ||
      norm.lowerPath === '/ads-review/' ||
      norm.lowerPath.endsWith('/') ||
      norm.lowerPath.endsWith('.html') ||
      (norm.lowerSegments.length === 2 && !norm.lowerSegments[1].includes('.')) ||
      accept.includes('text/html')
    ) && !isSharedStudioAssetPath(norm.lowerPath) && !norm.lowerPath.endsWith('.json') && !/\.(?:png|jpe?g|webp|gif|svg|css|js|ttf|woff2?)$/i.test(norm.lowerPath);

    if (!isAuthConfigured(context.env)) {
      if (looksLikePage) {
        return new Response(isHead ? null : renderLoginHtml('admin', url.pathname, true), {
          status: 503,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }
      return new Response(isHead ? null : 'Service Unavailable', {
        status: 503,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    const useAssetCache = (
      !looksLikePage
      && !norm.lowerPath.endsWith('.json')
      && /\.(?:png|jpe?g|webp|gif|svg|css|js|ttf|woff2?)$/i.test(norm.lowerPath)
    );
    const sess = await verifySessionCookie(context.request.headers.get('Cookie') || '', {
      env: context.env,
      url,
      liveCheck: useAssetCache ? 'asset-cache' : true
    });

    if (!sess.valid) {
      if (sess.reason === 'session_check_failed') {
        return new Response(isHead ? null : 'Service Unavailable', {
          status: 503,
          headers: { 'Content-Type': 'text/plain; charset=utf-8' }
        });
      }
      const slugHint = (norm.lowerSegments.length >= 2 && isValidSlug(norm.lowerSegments[1]))
        ? norm.lowerSegments[1]
        : 'admin';
      if (looksLikePage) {
        return new Response(isHead ? null : renderLoginHtml(slugHint, `${url.pathname}${url.search}`, false), {
          status: 401,
          headers: { 'Content-Type': 'text/html; charset=utf-8' }
        });
      }
      return new Response(isHead ? null : 'Unauthorized', {
        status: 401,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' }
      });
    }

    // 3-Zonen-Freigabe ohne Asset-Bypass:
    // Zone 1: Shared Assets (/ads-review/shared/*, studio.css, studio.js) -> jede gueltige Session
    if (!isSharedStudioAssetPath(norm.lowerPath)) {
      const isAdminZone = (
        norm.lowerPath === '/ads-review' ||
        norm.lowerPath === '/ads-review/' ||
        norm.lowerPath === '/ads-review/index.html' ||
        norm.lowerPath === '/ads-review/clients.json'
      );
      if (isAdminZone) {
        if (sess.scope !== '*') {
          if (
            sess.scope.startsWith('client:')
            && (
              norm.lowerPath === '/ads-review'
              || norm.lowerPath === '/ads-review/'
              || norm.lowerPath === '/ads-review/index.html'
            )
          ) {
            return new Response(null, {
              status: 302,
              headers: { 'Location': `${url.origin}/ads-review/${sess.scope.slice(7)}/${url.search}` }
            });
          }
          return new Response(isHead ? null : 'Forbidden', {
            status: 403,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
      } else {
        const targetSlug = norm.lowerSegments[1] || '';
        if (!isValidSlug(targetSlug)) {
          return new Response(isHead ? null : 'Not Found', {
            status: 404,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
        if (sess.scope !== '*' && sess.scope !== `client:${targetSlug}`) {
          return new Response(isHead ? null : 'Forbidden', {
            status: 403,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        }
      }
    }

    if ((norm.lowerSegments.length === 1 || (norm.lowerSegments.length === 2 && !norm.lowerSegments[1].includes('.'))) && !norm.lowerPath.endsWith('/')) {
      return new Response(null, {
        status: 302,
        headers: { 'Location': `${url.origin}/${norm.lowerSegments.join('/')}/${url.search}` }
      });
    }

    const tailSegments = norm.rawSegments.slice(2);
    const rebuiltParts = ['ads-review'];
    if (norm.lowerSegments[1]) {
      rebuiltParts.push(norm.lowerSegments[1]);
    }
    for (const seg of tailSegments) rebuiltParts.push(seg);
    let assetPath = '/' + rebuiltParts.join('/');
    if (norm.lowerPath.endsWith('/')) {
      assetPath += '/index.html';
    }

    const cleanHeaders = new Headers(context.request.headers);
    cleanHeaders.delete('if-none-match');
    cleanHeaders.delete('if-modified-since');

    const assetUrl = new URL(assetPath, url.origin);
    let assetRes = await context.env.ASSETS.fetch(new Request(assetUrl, {
      method: isHead ? 'HEAD' : 'GET',
      headers: cleanHeaders
    }));

    if (assetRes.status === 301 || assetRes.status === 302) {
      const loc = assetRes.headers.get('location');
      if (loc) {
        assetRes = await context.env.ASSETS.fetch(new Request(new URL(loc, url.origin), {
          method: isHead ? 'HEAD' : 'GET',
          headers: cleanHeaders
        }));
      }
    }

    return new Response(isHead ? null : assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers: assetRes.headers
    });
  } catch (err) {
    return new Response('Service Unavailable', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

export async function onRequest(context) {
  const reqUrl = new URL(context.request.url);
  const reqHost = reqUrl.hostname.toLowerCase();
  const isStudioReqHost = reqHost === 'studio.fastsite.ch';
  const earlyStudio = isStudioReqHost ? handleStudioEarlyPerimeter(context, reqUrl) : null;
  const adsGuardResponse = earlyStudio || (await enforceAdsReviewGuard(context));
  if (adsGuardResponse) {
    const wrapped = earlyStudio ? adsGuardResponse : withAdsSecurityHeaders(adsGuardResponse);
    return finalizeStudioResponse(isStudioReqHost, applyEnterpriseSecurityHeaders(wrapped));
  }
  const rawResponse = await handleRequestCore(context);
  const gatedResponse = await maybeAttachMetaGateCookie(context, rawResponse);
  return finalizeStudioResponse(isStudioReqHost, applyEnterpriseSecurityHeaders(gatedResponse));
}

const UNSERE_STELLEN_ROUTES = {
  '/hochuli/zimmermann': 'hochuli-zimmermann',
  '/raba/immobilienbewirtschaftung': 'raba-immobilienbewirtschaftung'
};
const UNSERE_STELLEN_NOINDEX_FOLDERS = new Set(['raba-immobilienbewirtschaftung']);
const UNSERE_STELLEN_ALLOWED_IMAGES_RE = /^\/images\/[a-zA-Z0-9._-]+\.(?:jpg|jpeg|png|webp)$/;

const UNSERE_STELLEN_PLATFORM_HTML_MAP = {
  '/': '/unsere-stellen/',
  '/impressum/': '/unsere-stellen/impressum/',
  '/datenschutz/': '/unsere-stellen/datenschutz/',
  '/beratungstermin_unternehmenskunden/': '/unsere-stellen/beratungstermin_unternehmenskunden/'
};
const UNSERE_STELLEN_PLATFORM_SLASH_REDIRECTS = new Set([
  '/impressum',
  '/datenschutz',
  '/beratungstermin_unternehmenskunden'
]);
const UNSERE_STELLEN_PLATFORM_ROOT_FILES = new Set([
  '/robots.txt',
  '/sitemap.xml',
  '/llms.txt'
]);
const UNSERE_STELLEN_PLATFORM_BRAND_ASSETS = new Set([
  '/brand/mjs-logo-120.png',
  '/brand/unsere-stelle-deine-story-hero.webp'
]);
const UNSERE_STELLEN_PLATFORM_FONTS = new Set([
  '/fonts/inter-v5.3.1-latin-wght.woff2',
  '/fonts/inter-v5.3.1-latin-ext-wght.woff2',
  '/fonts/plus-jakarta-sans-v5.3.1-latin-wght.woff2',
  '/fonts/plus-jakarta-sans-v5.3.1-latin-ext-wght.woff2'
]);

function plain404NoStore(isHead) {
  return new Response(isHead ? null : 'Not Found', {
    status: 404,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

async function serveUnsereStellen404(context, url, isHead) {
  const cleanReqHeaders = new Headers();
  let errRes = await context.env.ASSETS.fetch(new Request(new URL('/unsere-stellen/404.html', url.origin), {
    method: 'GET',
    headers: cleanReqHeaders
  }));
  for (let hop = 0; hop < 2 && [301, 302, 307, 308].includes(errRes.status); hop++) {
    const loc = errRes.headers.get('location');
    if (!loc) break;
    errRes = await context.env.ASSETS.fetch(new Request(new URL(loc, url.origin), {
      method: 'GET',
      headers: cleanReqHeaders
    }));
  }
  const bodyText = errRes && errRes.status === 200 ? await errRes.text() : '404 Not Found';
  return new Response(isHead ? null : bodyText, {
    status: 404,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Frame-Options': 'DENY'
    }
  });
}

async function fetchUnsereStellenAsset(context, url, assetPath, isHead, { frameDeny = false } = {}) {
  const cleanReqHeaders = new Headers(context.request.headers);
  cleanReqHeaders.delete('if-none-match');
  cleanReqHeaders.delete('if-modified-since');

  let assetRes = await context.env.ASSETS.fetch(new Request(new URL(assetPath, url.origin), {
    method: isHead ? 'HEAD' : 'GET',
    headers: cleanReqHeaders
  }));
  for (let hop = 0; hop < 2 && [301, 302, 307, 308].includes(assetRes.status); hop++) {
    const loc = assetRes.headers.get('location');
    if (!loc) break;
    const nextUrl = new URL(loc, url.origin);
    assetRes = await context.env.ASSETS.fetch(new Request(nextUrl, {
      method: isHead ? 'HEAD' : 'GET',
      headers: cleanReqHeaders
    }));
  }
  if (assetRes.status === 404) {
    return frameDeny ? serveUnsereStellen404(context, url, isHead) : plain404NoStore(isHead);
  }
  const headers = new Headers(assetRes.headers);
  if (frameDeny) {
    headers.set('X-Frame-Options', 'DENY');
  }
  return new Response(isHead ? null : assetRes.body, {
    status: assetRes.status,
    statusText: assetRes.statusText,
    headers
  });
}

async function handleUnsereStellenRequest(context, url, hostname) {
  const isHead = context.request.method === 'HEAD';
  let decoded;
  try {
    decoded = decodeURIComponent(url.pathname || '/');
  } catch {
    return new Response(isHead ? null : 'Bad Request', {
      status: 400,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }
  if (decoded.includes('\x00') || decoded.includes('\\') || decoded.includes('//')) {
    return new Response(isHead ? null : 'Bad Request', {
      status: 400,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }
  const segs = decoded.split('/').filter(Boolean);
  for (const seg of segs) {
    if (seg === '.' || seg === '..') {
      return new Response(isHead ? null : 'Bad Request', {
        status: 400,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      });
    }
  }

  if (hostname === 'unsere-stellen.ch') {
    return Response.redirect(`https://www.unsere-stellen.ch${url.pathname}${url.search}`, 301);
  }

  const lowerPath = decoded.toLowerCase();

  // Striktes API-Perimeter VOR dem Methoden-Guard: nur /api/meta-capi und /api/meta-capi-gate erlaubt
  if (lowerPath === '/api' || lowerPath.startsWith('/api/')) {
    if (lowerPath === '/api/meta-capi' || lowerPath === '/api/meta-capi-gate') {
      return context.next();
    }
    return plain404NoStore(isHead);
  }

  // Methoden-Guard fuer alle statischen Plattform- & Mandanten-Routen auf www.unsere-stellen.ch
  if (context.request.method !== 'GET' && context.request.method !== 'HEAD') {
    return new Response(null, {
      status: 405,
      headers: {
        'Allow': 'GET, HEAD',
        'Cache-Control': 'no-store'
      }
    });
  }

  // Kanonische 301-Normalisierung (erhaelt url.search vollstaendig)
  if (lowerPath === '/index.html') {
    return Response.redirect(`${url.origin}/${url.search}`, 301);
  }
  if (UNSERE_STELLEN_PLATFORM_SLASH_REDIRECTS.has(lowerPath)) {
    return Response.redirect(`${url.origin}${lowerPath}/${url.search}`, 301);
  }
  if (lowerPath.endsWith('/index.html')) {
    const parentSlash = lowerPath.slice(0, -'index.html'.length);
    if (Object.prototype.hasOwnProperty.call(UNSERE_STELLEN_PLATFORM_HTML_MAP, parentSlash)) {
      return Response.redirect(`${url.origin}${parentSlash}${url.search}`, 301);
    }
  }

  // Auslieferung statische Plattform-HTMLs (X-Frame-Options: DENY) & Root-/Brand-Assets
  if (Object.prototype.hasOwnProperty.call(UNSERE_STELLEN_PLATFORM_HTML_MAP, lowerPath)) {
    return fetchUnsereStellenAsset(context, url, UNSERE_STELLEN_PLATFORM_HTML_MAP[lowerPath], isHead, { frameDeny: true });
  }
  if (UNSERE_STELLEN_PLATFORM_ROOT_FILES.has(lowerPath) || UNSERE_STELLEN_PLATFORM_BRAND_ASSETS.has(lowerPath)) {
    return fetchUnsereStellenAsset(context, url, `/unsere-stellen${lowerPath}`, isHead, { frameDeny: false });
  }
  if (UNSERE_STELLEN_PLATFORM_FONTS.has(lowerPath)) {
    const fontRes = await fetchUnsereStellenAsset(context, url, `/webpilot${lowerPath}`, isHead, { frameDeny: false });
    if (fontRes.status === 200) {
      const fontHdrs = new Headers(fontRes.headers);
      fontHdrs.set('Cache-Control', 'public, max-age=31536000, immutable');
      return new Response(isHead ? null : fontRes.body, {
        status: fontRes.status,
        statusText: fontRes.statusText,
        headers: fontHdrs
      });
    }
    return fontRes;
  }

  let matchedPrefix = '';
  let targetFolder = '';
  for (const [prefix, folder] of Object.entries(UNSERE_STELLEN_ROUTES)) {
    if (lowerPath === prefix || lowerPath.startsWith(`${prefix}/`)) {
      matchedPrefix = prefix;
      targetFolder = folder;
      break;
    }
  }
  if (!matchedPrefix || !targetFolder) {
    return serveUnsereStellen404(context, url, isHead);
  }

  const rest = decoded.slice(matchedPrefix.length);
  const lowerRest = rest.toLowerCase();

  if (lowerRest === '' || lowerRest === '/index.html') {
    const redirHdrs = new Headers({ Location: `${url.origin}${matchedPrefix}/${url.search}` });
    if (UNSERE_STELLEN_NOINDEX_FOLDERS.has(targetFolder)) {
      redirHdrs.set('X-Frame-Options', 'DENY');
      redirHdrs.set('X-Robots-Tag', 'noindex, nofollow');
      redirHdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }
    return new Response(null, { status: 302, headers: redirHdrs });
  }

  const cleanReqHeaders = new Headers(context.request.headers);
  cleanReqHeaders.delete('if-none-match');
  cleanReqHeaders.delete('if-modified-since');

  if (lowerRest === '/') {
    let assetRes = await context.env.ASSETS.fetch(new Request(new URL(`/${targetFolder}/`, url.origin), {
      method: context.request.method,
      headers: cleanReqHeaders
    }));
    for (let hop = 0; hop < 2 && [301, 302, 307, 308].includes(assetRes.status); hop++) {
      const loc = assetRes.headers.get('location');
      if (!loc) break;
      const nextUrl = new URL(loc, url.origin);
      nextUrl.search = url.search;
      assetRes = await context.env.ASSETS.fetch(new Request(nextUrl, {
        method: context.request.method,
        headers: cleanReqHeaders
      }));
    }
    if (assetRes.status === 404) {
      return serveUnsereStellen404(context, url, isHead);
    }
    const outHdrs = new Headers(assetRes.headers);
    if (UNSERE_STELLEN_NOINDEX_FOLDERS.has(targetFolder)) {
      outHdrs.set('X-Frame-Options', 'DENY');
      outHdrs.set('X-Robots-Tag', 'noindex, nofollow');
      outHdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      outHdrs.set('CDN-Cache-Control', 'no-store');
      outHdrs.delete('ETag');
    }
    return new Response(isHead ? null : assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers: outHdrs
    });
  }

  if (UNSERE_STELLEN_ALLOWED_IMAGES_RE.test(lowerRest)) {
    const assetRes = await context.env.ASSETS.fetch(new Request(new URL(`/${targetFolder}${rest}`, url.origin), {
      method: context.request.method,
      headers: cleanReqHeaders
    }));
    if (assetRes.status === 404) {
      return plain404NoStore(isHead);
    }
    return new Response(isHead ? null : assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers: assetRes.headers
    });
  }

  return serveUnsereStellen404(context, url, isHead);
}

async function handleRequestCore(context) {
  const url = new URL(context.request.url);
  const hostname = url.hostname.toLowerCase();

  // -1. Produktiv-Perimeter unsere-stellen.ch / www.unsere-stellen.ch (VOR /api/contact & /api/meta-capi*)
  if (hostname === 'unsere-stellen.ch' || hostname === 'www.unsere-stellen.ch') {
    return handleUnsereStellenRequest(context, url, hostname);
  }

  // -0.5. Kanonische 301-Schutz-Weiterleitung aller FastSite Alias- & Schutz-Hosts -> https://fastsite.ch
  const FASTSITE_REDIRECT_HOSTS = new Set([
    'www.fastsite.ch',
    'fastsites.ch',
    'www.fastsites.ch',
    'magnetweb.ch',
    'www.magnetweb.ch',
    'webmagnet.ch',
    'www.webmagnet.ch'
  ]);
  if (FASTSITE_REDIRECT_HOSTS.has(hostname)) {
    return Response.redirect(`https://fastsite.ch${url.pathname}${url.search}`, 301);
  }

  // -0.4. Generische kanonische 301-Weiterleitung fuer Client-Live-Domain-Aliases
  const clientRedirectTarget = CLIENT_HOST_REDIRECT_MAP.get(hostname);
  if (clientRedirectTarget) {
    return Response.redirect(`https://${clientRedirectTarget}${url.pathname}${url.search}`, 301);
  }

  // -0.3. Fail-Closed API-Schutz VOR Block 0/0b fuer Client-Live-Domains (exakter Pfadabgleich, 0 /api/contact-Fallthrough)
  const clientLiveEntryPre = CLIENT_LIVE_DOMAIN_MAP.get(hostname);
  if (clientLiveEntryPre) {
    let decodedApiPath = url.pathname || '/';
    try {
      decodedApiPath = decodeURIComponent(decodedApiPath);
    } catch {
      return serveTenant404(context, clientLiveEntryPre.folder, url, '/');
    }
    const lowerApiPath = (decodedApiPath.replace(/\/{2,}/g, '/') || '/').toLowerCase();
    if (lowerApiPath === '/api' || lowerApiPath.startsWith('/api/')) {
      if (lowerApiPath === '/api/contact' || !clientLiveEntryPre.allowedApiSet.has(lowerApiPath)) {
        return serveTenant404(context, clientLiveEntryPre.folder, url, '/');
      }
      return context.next();
    }
  }

  // 0. Kontaktformular-Edge-Relay (/api/contact -> GCF_contact_form)
  if (url.pathname === '/api/contact') {
    if (context.request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        }
      });
    }
    if (context.request.method === 'POST') {
      try {
        const bodyText = await context.request.text();
        const gcfRes = await fetch('https://contact-form-5pzvo6eena-oa.a.run.app', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Origin': 'https://acp-authentic-content-pilot.com',
            'Referer': 'https://acp-authentic-content-pilot.com/'
          },
          body: bodyText
        });
        const resBody = await gcfRes.text();
        return new Response(resBody, {
          status: gcfRes.status,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        });
      } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
          status: 502,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          }
        });
      }
    }
  }

  // 0b. Meta CAPI & Gate-Refresh Edge-Endpunkte direkt durchlassen
  if (
    url.pathname === '/api/meta-capi' ||
    url.pathname === '/api/meta-capi-gate' ||
    url.pathname === '/api/google-reviews' ||
    (hostname !== 'fastsite.ch' && (url.pathname === '/api/fssr-config' || url.pathname === '/api/fssr-tarif' || url.pathname === '/api/site-assistant'))
  ) {
    return context.next();
  }

  // 1a. Hostname: mxs-talent-solutions.com (Custom Domain Routing -> /mxs-talent/)
  if (hostname.includes('mxs-talent-solutions.com')) {
    if (url.pathname.includes('/cockpit')) {
      return Response.redirect(`https://embed.magnet-xs.ch/mxs-talent/cockpit${url.search}`, 302);
    }
    const relPath = url.pathname.startsWith('/mxs-talent/')
      ? (url.pathname.slice('/mxs-talent'.length) || '/')
      : (url.pathname === '/mxs-talent' ? '/' : (url.pathname || '/'));

    const tenantRedir = resolveTenantRedirect('mxs-talent', relPath, url, '');
    if (tenantRedir) {
      return tenantRedir;
    }

    const isRootHtmlRoute = (relPath === '/' || relPath === '/index.html');
    if (isRootHtmlRoute && wantsMarkdownNegotiation(context.request)) {
      const mdRes = await serveMarkdownTwin(context, 'mxs-talent', url);
      if (mdRes) return mdRes;
    }

    let targetPath = url.pathname;
    if (targetPath === '/' || targetPath === '') {
      targetPath = '/mxs-talent/';
    } else if (!targetPath.startsWith('/mxs-talent')) {
      targetPath = `/mxs-talent${targetPath}`;
    }

    const rewriteUrl = new URL(targetPath, url.origin);
    rewriteUrl.search = url.search;
    const response = await context.env.ASSETS.fetch(new Request(rewriteUrl, context.request));

    if (response.status === 404) {
      return serveTenant404(context, 'mxs-talent', url, '/');
    }

    if ([301, 302, 307, 308].includes(response.status)) {
      const loc = response.headers.get('location');
      if (loc && loc.startsWith('/mxs-talent')) {
        const cleanLoc = loc.replace(/^\/mxs-talent/, '') || '/';
        const newHeaders = new Headers(response.headers);
        newHeaders.set('location', cleanLoc);
        return new Response(response.body, {
          status: response.status,
          headers: newHeaders
        });
      }
    }

    if (response.status === 200 && url.pathname !== '/404.html' && !url.pathname.endsWith('/404.html')) {
      const ct = (response.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) {
        const newHeaders = new Headers(response.headers);
        appendDiscoveryLinkHeader(newHeaders, '');
        if (isRootHtmlRoute) {
          newHeaders.append('Vary', 'Accept');
        }
        return new Response(response.body, {
          status: response.status,
          headers: newHeaders
        });
      }
    }
    return response;
  }

  // 1b-pre. Hostname: fastsite.ch (Fail-Closed Marketing-Perimeter -> nur /webpilot/* ohne Cockpit/Previews/API)
  if (hostname === 'fastsite.ch') {
    let decodedPath = url.pathname || '/';
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch {
      return serveTenant404(context, 'webpilot', url, '/');
    }
    if (decodedPath.includes('\x00') || decodedPath.includes('\\')) {
      return serveTenant404(context, 'webpilot', url, '/');
    }
    const rawSegments = decodedPath.split('/').filter(Boolean);
    if (rawSegments.some((seg) => seg === '.' || seg === '..')) {
      return serveTenant404(context, 'webpilot', url, '/');
    }
    const normPath = decodedPath.replace(/\/{2,}/g, '/') || '/';
    const lowerPath = normPath.toLowerCase();

    if (lowerPath === '/favicon.ico' && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
      return serveFastSiteFavicon(context);
    }

    if (
      lowerPath === '/api' ||
      lowerPath.startsWith('/api/') ||
      lowerPath === '/fssr' ||
      lowerPath.startsWith('/fssr/') ||
      lowerPath === '/solarrechner' ||
      lowerPath.startsWith('/solarrechner/') ||
      lowerPath === '/berater' ||
      lowerPath.startsWith('/berater/') ||
      lowerPath.startsWith('/preview-') ||
      lowerPath.startsWith('/sites/preview-') ||
      lowerPath === '/webpilot' ||
      lowerPath.startsWith('/webpilot/') ||
      lowerPath === '/login' ||
      lowerPath.startsWith('/login/') ||
      lowerPath.startsWith('/login.') ||
      lowerPath.includes('cockpit')
    ) {
      return serveTenant404(context, 'webpilot', url, '/');
    }

    const relPath = normPath === '' ? '/' : normPath;
    const fsRedir = resolveTenantRedirect('webpilot', relPath, url, '');
    if (fsRedir) return fsRedir;

    if ((relPath === '/' || relPath === '/index.html') && wantsMarkdownNegotiation(context.request)) {
      const mdRes = await serveMarkdownTwin(context, 'webpilot', url);
      if (mdRes) return mdRes;
    }

    const targetPath = relPath === '/' ? '/webpilot/' : `/webpilot${relPath.startsWith('/') ? relPath : `/${relPath}`}`;
    const rewriteUrl = new URL(targetPath, url.origin);
    rewriteUrl.search = url.search;
    const resolvedAssetPath = rewriteUrl.pathname;

    if (
      rewriteUrl.origin !== url.origin ||
      !resolvedAssetPath.startsWith('/webpilot/') ||
      resolvedAssetPath.toLowerCase().includes('cockpit')
    ) {
      return serveTenant404(context, 'webpilot', url, '/');
    }

    const response = await context.env.ASSETS.fetch(new Request(rewriteUrl, context.request));

    if (response.status === 404) {
      return serveTenant404(context, 'webpilot', url, '/');
    }

    if ([301, 302, 307, 308].includes(response.status)) {
      const loc = response.headers.get('location');
      if (loc) {
        try {
          const innerTarget = new URL(loc, url.origin);
          if (innerTarget.origin === url.origin && innerTarget.pathname.startsWith(folderPrefix)) {
            const innerRes = await context.env.ASSETS.fetch(new Request(innerTarget, {
              method: clientIsHead ? 'GET' : context.request.method,
              headers: clientFetchHeaders
            }));
            if (innerRes.status === 200) {
              const gatedInner = await resolveHiddenPageGate(
                context, innerRes, folder, innerTarget.pathname, url, '/', false, clientIsHead
              );
              if (gatedInner.status === 404) return gatedInner;
            }
          }
        } catch {}
        let cleanLoc = loc;
        if (cleanLoc.startsWith('/webpilot')) {
          cleanLoc = cleanLoc.replace(/^\/webpilot/, '') || '/';
        } else {
          try {
            const locUrl = new URL(cleanLoc, url.origin);
            if (locUrl.origin === url.origin && locUrl.pathname.startsWith('/webpilot')) {
              locUrl.pathname = locUrl.pathname.replace(/^\/webpilot/, '') || '/';
              cleanLoc = locUrl.toString();
            }
          } catch {}
        }
        if (cleanLoc !== loc) {
          const newHeaders = new Headers(response.headers);
          newHeaders.set('location', cleanLoc);
          return new Response(response.body, {
            status: response.status,
            headers: newHeaders
          });
        }
      }
    }

    if (response.status === 200 && url.pathname !== '/404.html' && !url.pathname.endsWith('/404.html')) {
      const ct = (response.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) {
        const newHeaders = new Headers(response.headers);
        appendDiscoveryLinkHeader(newHeaders, '');
        if (relPath === '/' || relPath === '/index.html') {
          newHeaders.append('Vary', 'Accept');
        }
        return new Response(response.body, {
          status: response.status,
          headers: newHeaders
        });
      }
    }
    return response;
  }

  // 1b-client. Generischer Fail-Closed Client-Live-Domain-Perimeter aus live_domains_map.js
  const clientLiveEntry = CLIENT_LIVE_DOMAIN_MAP.get(hostname);
  if (clientLiveEntry) {
    const folder = clientLiveEntry.folder;
    const folderPrefix = `/${folder}/`;
    const bareFolderPrefix = `/${folder}`;
    let decodedPath = url.pathname || '/';
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch {
      return serveTenant404(context, folder, url, '/');
    }
    if (decodedPath.includes('\x00') || decodedPath.includes('\\')) {
      return serveTenant404(context, folder, url, '/');
    }
    const rawSegments = decodedPath.split('/').filter(Boolean);
    if (rawSegments.some((seg) => seg === '.' || seg === '..')) {
      return serveTenant404(context, folder, url, '/');
    }
    const normPath = decodedPath.replace(/\/{2,}/g, '/') || '/';
    const lowerPath = normPath.toLowerCase();

    if (
      lowerPath === '/api' ||
      lowerPath.startsWith('/api/') ||
      lowerPath.startsWith('/preview-') ||
      lowerPath === '/sites' ||
      lowerPath.startsWith('/sites/') ||
      lowerPath === '/webpilot' ||
      lowerPath.startsWith('/webpilot/') ||
      lowerPath === '/login' ||
      lowerPath.startsWith('/login/') ||
      lowerPath.startsWith('/login.') ||
      lowerPath === '/partner' ||
      lowerPath.startsWith('/partner/') ||
      lowerPath.includes('cockpit') ||
      lowerPath.endsWith('.json') ||
      lowerPath === '/bilder_verzeichnis.md'
    ) {
      return serveTenant404(context, folder, url, '/');
    }

    const legacyTarget = clientLiveEntry.legacyRedirects[lowerPath];
    if (legacyTarget) {
      return Response.redirect(`https://${clientLiveEntry.domain}${legacyTarget}`, 301);
    }

    const relPath = normPath === '' ? '/' : normPath;
    const targetPath = relPath === '/' ? folderPrefix : `${bareFolderPrefix}${relPath.startsWith('/') ? relPath : `/${relPath}`}`;
    const rewriteUrl = new URL(targetPath, url.origin);
    rewriteUrl.search = url.search;
    const resolvedAssetPath = rewriteUrl.pathname;

    if (
      rewriteUrl.origin !== url.origin ||
      !resolvedAssetPath.startsWith(folderPrefix) ||
      resolvedAssetPath.toLowerCase().includes('cockpit') ||
      resolvedAssetPath.toLowerCase().endsWith('.json')
    ) {
      return serveTenant404(context, folder, url, '/');
    }

    const clientIsHead = context.request.method === 'HEAD';
    const clientFetchHeaders = new Headers(context.request.headers);
    clientFetchHeaders.delete('if-none-match');
    clientFetchHeaders.delete('if-modified-since');
    let response = await context.env.ASSETS.fetch(new Request(rewriteUrl, {
      method: clientIsHead ? 'GET' : context.request.method,
      headers: clientFetchHeaders
    }));
    if (response.status === 404) {
      return serveTenant404(context, folder, url, '/');
    }

    if ([301, 302, 307, 308].includes(response.status)) {
      const loc = response.headers.get('location');
      if (loc) {
        let cleanLoc = loc;
        const folderStripRe = new RegExp(`^/${folder}`);
        if (cleanLoc.startsWith(bareFolderPrefix)) {
          cleanLoc = cleanLoc.replace(folderStripRe, '') || '/';
        } else {
          try {
            const locUrl = new URL(cleanLoc, url.origin);
            if (locUrl.origin === url.origin && locUrl.pathname.startsWith(bareFolderPrefix)) {
              locUrl.pathname = locUrl.pathname.replace(folderStripRe, '') || '/';
              cleanLoc = locUrl.toString();
            }
          } catch {}
        }
        if (cleanLoc !== loc) {
          const newHeaders = new Headers(response.headers);
          newHeaders.set('location', cleanLoc);
          return new Response(response.body, { status: response.status, headers: newHeaders });
        }
      }
    }

    if (response.status === 200 && url.pathname !== '/404.html' && !url.pathname.endsWith('/404.html')) {
      const ct = (response.headers.get('content-type') || '').toLowerCase();
      if (ct.includes('text/html')) {
        response = await resolveHiddenPageGate(
          context, response, folder, resolvedAssetPath, url, '/', false, clientIsHead
        );
        if (response.status === 404) return response;
        const newHeaders = new Headers(response.headers);
        newHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        newHeaders.delete('ETag');
        appendDiscoveryLinkHeader(newHeaders, '');
        return new Response(clientIsHead ? null : response.body, { status: response.status, headers: newHeaders });
      }
    }
    return clientIsHead ? new Response(null, { status: response.status, headers: response.headers }) : response;
  }

  const BLOCKED_INTERNAL_ROOTS = new Set([
    'scripts', 'templates', 'config', 'artifacts', 'leads',
    'team_submissions', 'visual-dna', 'partner-jobs', 'staging-mxs-talent', 'unsere-stellen',
    'functions', 'version', 'version.json', '_headers', 'bilder.json', 'stellen.json'
  ]);
  const BLOCKED_INTERNAL_EXT_RE = /\.(?:md|log|py|sh|bak|sql|env|toml|yaml|yml|pem|key)$/i;
  const BLOCKED_TENANT_META_FILES = new Set([
    'company.json', 'config.json', 'bilder.json', 'stellen.json',
    'announcements.json', 'cockpit_log.md', 'bilder_verzeichnis.md', 'hidden-pages.json', 'tracking-config.json'
  ]);

  // 1b. Hostname: webpilot.magnet-xs.ch
  // Operative Pfade (/api/*, /login*, exakte Cockpits, /sites/preview-*, /preview-*) bleiben erreichbar;
  // alle Marketing-Pfade werden per HTTP 301 kanonisch auf https://fastsite.ch/ weitergeleitet.
  if (hostname.startsWith('webpilot.')) {
    let decodedPath = url.pathname || '/';
    try {
      decodedPath = decodeURIComponent(decodedPath);
    } catch {
      return serveTenant404(context, 'webpilot', url, '/');
    }
    if (decodedPath.includes('\x00') || decodedPath.includes('\\')) {
      return serveTenant404(context, 'webpilot', url, '/');
    }
    const rawSegments = decodedPath.split('/').filter(Boolean);
    if (rawSegments.some((seg) => seg === '.' || seg === '..')) {
      return serveTenant404(context, 'webpilot', url, '/');
    }
    const normPath = decodedPath.replace(/\/{2,}/g, '/') || '/';
    const lowerPath = normPath.toLowerCase();
    const firstSeg = (normPath.split('/').filter(Boolean)[0] || '').toLowerCase();

    // 1. Interne Repo-/Systempfade fail-closed blocken (gemeinsame Blocklist)
    if (BLOCKED_INTERNAL_EXT_RE.test(lowerPath) || BLOCKED_INTERNAL_ROOTS.has(firstSeg)) {
      return new Response('Not Found', {
        status: 404,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store'
        }
      });
    }

    // 2. API-Endpunkte zwingend durchlassen (fuer /login/ und Cockpits auf webpilot.magnet-xs.ch)
    if (lowerPath === '/api' || lowerPath.startsWith('/api/')) {
      return context.next();
    }

    // 3. Zentrales Login-Portal mit Clickjacking- & No-Store-Schutz erhalten
    if (lowerPath === '/login' || lowerPath.startsWith('/login/')) {
      const loginRes = await context.next();
      const hdrs = new Headers(loginRes.headers);
      hdrs.set('X-Frame-Options', 'DENY');
      hdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
      return new Response(loginRes.body, {
        status: loginRes.status,
        statusText: loginRes.statusText,
        headers: hdrs
      });
    }

    // 4. Partner-Portal-Fallback -> kanonisches Partner-Studio
    if (lowerPath === '/partner' || lowerPath.startsWith('/partner/')) {
      return Response.redirect(`https://vorschau.fastsite.ch/partner/${url.search}`, 302);
    }

    // 5. Operative Cockpits & Previews erhalten (exaktes Cockpit-Matching, kanonischer lowercase-Slug)
    const isCockpitApp = (
      lowerPath === '/cockpit-app.html' ||
      lowerPath === '/webpilot/cockpit-app.html'
    );
    const isCockpitPath = (
      lowerPath.endsWith('/cockpit') ||
      lowerPath.endsWith('/cockpit/') ||
      lowerPath.endsWith('/cockpit.html')
    );
    const isCockpitSpecial = isCockpitApp || isCockpitPath;
    const isPreviewPath = (
      lowerPath.startsWith('/sites/preview-') ||
      lowerPath.startsWith('/preview-')
    );

    if (isCockpitSpecial || isPreviewPath) {
      const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
      let targetPath = normPath;
      let boundSlug = '';

      if (isCockpitApp) {
        const canonicalSite = (url.searchParams.get('site') || url.searchParams.get('client') || 'preview-holz-susi')
          .replace(/^sites\//i, '').trim().toLowerCase();
        if (!SLUG_RE.test(canonicalSite)) {
          return serveTenant404(context, 'webpilot', url, '/');
        }
        const denyRes = await enforceWebPilotEdgeAuth(context, url, 'cockpit', canonicalSite);
        if (denyRes) return denyRes;
        targetPath = `/${canonicalSite}/cockpit.html`;
        boundSlug = canonicalSite;
      } else if (isCockpitPath) {
        const strippedPath = normPath.replace(/^\/sites\//i, '/');
        const pathParts = strippedPath.split('/').filter(Boolean);
        if (pathParts.length < 2) {
          return serveTenant404(context, 'webpilot', url, '/');
        }
        const pathSlug = (pathParts[0] || '').toLowerCase();
        if (!SLUG_RE.test(pathSlug)) {
          return serveTenant404(context, 'webpilot', url, '/');
        }
        const denyRes = await enforceWebPilotEdgeAuth(context, url, 'cockpit', pathSlug);
        if (denyRes) return denyRes;
        targetPath = `/${pathSlug}/cockpit.html`;
        boundSlug = pathSlug;
      } else {
        if (lowerPath.startsWith('/sites/preview-')) {
          targetPath = normPath.replace(/^\/sites\//i, '/');
        }
        const tParts = targetPath.split('/').filter(Boolean);
        boundSlug = (tParts[0] || '').toLowerCase();
        const lastSeg = (tParts[tParts.length - 1] || '').toLowerCase();
        if (BLOCKED_TENANT_META_FILES.has(lastSeg) || BLOCKED_PREVIEW_META_FILES.has(lastSeg) || ((PROTECTED_PREVIEW_FOLDERS.has(boundSlug) || boundSlug.startsWith('preview-')) && lastSeg.endsWith('.json'))) {
          return new Response('Not Found', {
            status: 404,
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              'Cache-Control': 'no-store'
            }
          });
        }
        if (PROTECTED_PREVIEW_FOLDERS.has(boundSlug)) {
          const denyProtected = await enforceWebPilotEdgeAuth(context, url, 'cockpit', boundSlug);
          if (denyProtected) return denyProtected;
        }
      }

      const wpIsHead = context.request.method === 'HEAD';
      const wpFetchHeaders = new Headers(context.request.headers);
      wpFetchHeaders.delete('if-none-match');
      wpFetchHeaders.delete('if-modified-since');
      let wpResolvedPath = targetPath;
      const fetchAssetFollowClean = async (assetPath, allowedSlug) => {
        const curUrl = new URL(assetPath, url.origin);
        let res = await context.env.ASSETS.fetch(new Request(curUrl, {
          method: wpIsHead ? 'GET' : context.request.method,
          headers: wpFetchHeaders
        }));
        if ([301, 302, 307, 308].includes(res.status)) {
          const loc = res.headers.get('location');
          if (loc) {
            try {
              const nextUrl = new URL(loc, url.origin);
              const nextLowerPath = nextUrl.pathname.toLowerCase();
              const nextParts = nextLowerPath.split('/').filter(Boolean);
              const nextLastSeg = nextParts.length > 0 ? nextParts[nextParts.length - 1] : '';
              if (
                nextUrl.origin === url.origin &&
                allowedSlug &&
                nextLowerPath.startsWith(`/${allowedSlug}/`) &&
                !BLOCKED_INTERNAL_EXT_RE.test(nextLowerPath) &&
                !BLOCKED_TENANT_META_FILES.has(nextLastSeg) &&
                !BLOCKED_PREVIEW_META_FILES.has(nextLastSeg)
              ) {
                wpResolvedPath = nextUrl.pathname;
                res = await context.env.ASSETS.fetch(new Request(nextUrl, {
                  method: wpIsHead ? 'GET' : context.request.method,
                  headers: wpFetchHeaders
                }));
              }
            } catch {}
          }
        }
        return res;
      };

      let response = await fetchAssetFollowClean(targetPath, boundSlug);
      if (response.status === 404) {
        if (targetPath.toLowerCase().startsWith('/preview-')) {
          const pFolder = targetPath.split('/').filter(Boolean)[0] || '';
          return serveTenant404(context, pFolder, url, pFolder ? `/${pFolder}/` : '/');
        }
        return serveTenant404(context, 'webpilot', url, '/');
      }
      if (!isCockpitSpecial && boundSlug && response.status === 200) {
        response = await resolveHiddenPageGate(
          context, response, boundSlug, wpResolvedPath, url, `/${boundSlug}/`, true, wpIsHead
        );
        if (response.status === 404) return response;
      }
      if (isCockpitSpecial || PROTECTED_PREVIEW_FOLDERS.has(boundSlug)) {
        const cHdrs = new Headers(response.headers);
        cHdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        cHdrs.set('CDN-Cache-Control', 'no-store');
        cHdrs.set('X-Robots-Tag', 'noindex, nofollow');
        cHdrs.delete('ETag');
        return new Response(wpIsHead ? null : response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: cHdrs
        });
      }
      return wpIsHead ? new Response(null, { status: response.status, headers: response.headers }) : response;
    }

    // 6. Alle Marketing-Pfade kanonisch per 301 -> https://fastsite.ch/ (Boundary-sicherer /webpilot-Strip)
    let redirectPath = normPath;
    if (lowerPath === '/webpilot' || lowerPath.startsWith('/webpilot/')) {
      redirectPath = redirectPath.replace(/^\/webpilot(?=\/|$)/i, '') || '/';
    }
    if (redirectPath.toLowerCase() === '/index.html') {
      redirectPath = '/';
    } else if (redirectPath.toLowerCase().endsWith('/index.html')) {
      redirectPath = redirectPath.slice(0, -'index.html'.length);
    }
    return Response.redirect(`https://fastsite.ch${redirectPath}${url.search}`, 301);
  }

  // Pfad-Analyse für Mandanten
  const pathParts = url.pathname.split('/').filter(Boolean);
  const rootSegment = pathParts[0] || '';

  // API-Routen direkt durchlassen
  if (rootSegment === 'api') {
    return context.next();
  }

  // Zentrale Login-Seite mit Clickjacking-Schutz (nur auf /login!)
  if (rootSegment === 'login') {
    const loginRes = await context.next();
    const hdrs = new Headers(loginRes.headers);
    hdrs.set('X-Frame-Options', 'DENY');
    hdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    return new Response(loginRes.body, {
      status: loginRes.status,
      statusText: loginRes.statusText,
      headers: hdrs
    });
  }

  // Default-Deny für interne Repo-/Systemdateien (Markdown, Logs, Python, Configs, Templates, Scripts)
  const lowerRoot = rootSegment.toLowerCase();
  if (
    BLOCKED_INTERNAL_EXT_RE.test(url.pathname) ||
    BLOCKED_INTERNAL_ROOTS.has(lowerRoot)
  ) {
    return new Response('Not Found', {
      status: 404,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store'
      }
    });
  }

  // Zero-Trust Edge Auth Guards für interne Side-Door-Tools
  if (rootSegment === 'boardroom' && !STATIC_ASSET_EXT_RE.test(url.pathname)) {
    const denyBoardroom = await enforceWebPilotEdgeAuth(context, url, 'platform', '');
    if (denyBoardroom) return denyBoardroom;
  }
  if ((rootSegment === 'brand-gallery' || rootSegment === 'client-preview') && !STATIC_ASSET_EXT_RE.test(url.pathname)) {
    const denyTool = await enforceWebPilotEdgeAuth(context, url, 'partner', '');
    if (denyTool) return denyTool;
  }

  // Zero-Trust Partner-Portal Guard (nur HTML-Dokumente)
  if (rootSegment === 'partner' && !STATIC_ASSET_EXT_RE.test(url.pathname)) {
    const denyPartner = await enforceWebPilotEdgeAuth(context, url, 'partner', '');
    if (denyPartner) return denyPartner;
  }

  // Zero-Trust /cockpit-app.html Guard auf allen Hosts
  if (url.pathname === '/cockpit-app.html') {
    const siteParam = (url.searchParams.get('site') || url.searchParams.get('client') || '').replace(/^sites\//, '').trim();
    const denyApp = await enforceWebPilotEdgeAuth(context, url, 'cockpit', siteParam);
    if (denyApp) return denyApp;
  }

  const isReservedRoot = ['api', 'ads-review', 'login', 'webpilot', 'boardroom', 'brand-gallery', 'client-preview', 'partner', 'partner-jobs', 'reports', 'images', 'css', 'js', 'fonts', 'favicon.ico', 'robots.txt'].includes(rootSegment);

  // 2. Zero-Trust Edge Auth Guard fuer alle Cockpits (statische Read-Only-Vorschauen bleiben lesbar)
  if (rootSegment && (!isReservedRoot || rootSegment === 'webpilot')) {
    const lowerRootSeg = rootSegment.toLowerCase();
    const lowerPathAll = url.pathname.toLowerCase();
    const isCockpit = lowerPathAll.includes('/cockpit') || lowerPathAll.endsWith('/cockpit.html');
    if (isCockpit) {
      const hashEntryEarly = Object.prototype.hasOwnProperty.call(HASH_PREVIEW_ROUTES, lowerRootSeg)
        ? HASH_PREVIEW_ROUTES[lowerRootSeg]
        : null;
      if (hashEntryEarly) {
        return serveTenant404(context, hashEntryEarly.folder, url, `/${lowerRootSeg}/`);
      }
      let edgeSite = (rootSegment === 'webpilot')
        ? (url.searchParams.get('site') || url.searchParams.get('client') || 'webpilot').trim()
        : rootSegment;
      if (rootSegment !== 'webpilot' && !(hostname.startsWith('embed.') || hostname.endsWith('.pages.dev'))) {
        const fullFolderEarly = VORSCHAU_SLUG_TO_FOLDER[`${lowerRootSeg}-vollversion`];
        const defFolderEarly = VORSCHAU_SLUG_TO_FOLDER[lowerRootSeg];
        if (fullFolderEarly && fullFolderEarly !== defFolderEarly) {
          edgeSite = fullFolderEarly;
        }
      }
      const denyCockpit = await enforceWebPilotEdgeAuth(context, url, 'cockpit', edgeSite);
      if (denyCockpit) return denyCockpit;
    }
  }

  // 3. Hostname: vorschau.magnet-xs.ch (Dynamisches & Rate-sicheres Mandanten-Routing)
  if (hostname.startsWith('vorschau.') || hostname === 'studio.fastsite.ch' || hostname.startsWith('embed.') || hostname.endsWith('.pages.dev')) {
    if (hostname === 'vorschau.fastsite.ch' && url.pathname.toLowerCase() === '/favicon.ico' && (context.request.method === 'GET' || context.request.method === 'HEAD')) {
      return serveFastSiteFavicon(context);
    }
    if (url.pathname === '/' || url.pathname === '') {
      return Response.redirect(hostname.startsWith('vorschau.') ? 'https://fastsite.ch/' : 'https://magnet-xs.com', 302);
    }

    // FastSite Solarrechner Dual-Modus-Embed (/fssr/<slug> & neutrales /solarrechner) direkt an Pages Function delegieren
    if (
      url.pathname === '/fssr' ||
      url.pathname.startsWith('/fssr/') ||
      url.pathname === '/solarrechner' ||
      url.pathname === '/solarrechner/'
    ) {
      return context.next();
    }

    // FastSite KI-Berater Dual-Modus-Embed (/berater/<slug>) direkt an Pages Function delegieren
    const lowerVorschauPath = url.pathname.toLowerCase();
    if (lowerVorschauPath === '/berater' || lowerVorschauPath.startsWith('/berater/')) {
      return context.next();
    }

    // Direkte /preview-[slug] Aufrufe auf saubere /[slug] URL umleiten
    if (url.pathname.toLowerCase().startsWith('/preview-')) {
      const cleanPath = url.pathname.replace(/^\/preview-/i, '/');
      const redirectUrl = new URL(cleanPath, url.origin);
      redirectUrl.search = url.search;
      return Response.redirect(redirectUrl.toString(), 302);
    }

    let targetPath = url.pathname;
    let isClientPath = false;
    let activeClientSlug = '';
    let targetFolder = '';
    let isPublicClientHtml = false;
    let activeHashRoute = null;
    let isProtectedPreview = false;
    let isDemoVariant = false;
    let preFetchedDemoResponse = null;
    const DEMO_NAME_RE = /^[a-z0-9][a-z0-9-]{0,31}$/;
    const RESERVED_DEMO_QUERY_KEYS = new Set([
      'token', 'mode', 'site', 'client', 'next', 'studio', 'embed',
      'dev', 'cb', 'v', 'utm_source', 'utm_medium', 'utm_campaign',
      'utm_content', 'utm_term', 'fbclid', 'gclid', 'thema'
    ]);

    const DIRECT_ONLY_FOLDERS = ['zurbuchen', 'cotra', 'muster-holzbau', 'hochuli-zimmermann', 'raba-immobilienbewirtschaftung'];
    const DUAL_EMBED_AND_PREVIEW_FOLDERS = ['hiltbrand'];
    const match = url.pathname.match(/^\/([a-zA-Z0-9_-]+)(\/.*)?$/);
    if (match && !['api', 'ads-review', 'fssr', 'solarrechner', 'berater', 'login', 'webpilot', 'boardroom', 'brand-gallery', 'client-preview', 'partner', 'partner-jobs', 'reports', 'mxs-talent', 'images', 'css', 'js', 'fonts'].includes(match[1].toLowerCase())) {
      isClientPath = true;
      activeClientSlug = match[1].toLowerCase();
      const rest = match[2];

      // Erzwinge Trailing Slash auf dem Root-Pfad eines Mandanten, damit relative Links (images/..., kontakt.html) immer stimmen
      if (!rest) {
        const slashUrl = new URL(`/${activeClientSlug}/${url.search}`, url.origin);
        const slashHdrs = new Headers({ Location: slashUrl.toString() });
        if (UNSERE_STELLEN_NOINDEX_FOLDERS.has(activeClientSlug)) {
          slashHdrs.set('X-Frame-Options', 'DENY');
          slashHdrs.set('X-Robots-Tag', 'noindex, nofollow');
          slashHdrs.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        }
        return new Response(null, { status: 302, headers: slashHdrs });
      }

      const lowerRest = rest.toLowerCase();
      const lastSeg = (rest.split('/').filter(Boolean).pop() || '').toLowerCase();
      if (lastSeg === 'site-knowledge.json') {
        return new Response(context.request.method === 'HEAD' ? null : 'Not Found', {
          status: 404,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }
      if (activeClientSlug === 'hiltbrand' && (lowerRest === '/zurbuchen_holzbauer_november.html' || lowerRest === '/zurbuchen_holzbauer.html')) {
        const redirectUrl = new URL(`/zurbuchen/${url.search}`, url.origin);
        return Response.redirect(redirectUrl.toString(), 302);
      }

      activeHashRoute = Object.prototype.hasOwnProperty.call(HASH_PREVIEW_ROUTES, activeClientSlug)
        ? HASH_PREVIEW_ROUTES[activeClientSlug]
        : null;
      const isDirectEmbedHost = hostname.startsWith('embed.') || hostname.endsWith('.pages.dev');
      const baseSlugFolder = activeClientSlug.replace(/-(?:vollversion|vv|v1|v2)$/, '');
      const isCockpitRoute = (lowerRest === '/cockpit' || lowerRest === '/cockpit/' || lowerRest.startsWith('/cockpit/') || lowerRest === '/cockpit.html');
      const fullVersionFolder = VORSCHAU_SLUG_TO_FOLDER[`${baseSlugFolder}-vollversion`];
      const defaultSlugFolder = VORSCHAU_SLUG_TO_FOLDER[activeClientSlug];

      if (activeHashRoute) {
        targetFolder = activeHashRoute.folder;
        if (
          isCockpitRoute ||
          lowerRest === '/onboarding' || lowerRest.startsWith('/onboarding/') || lowerRest === '/onboarding.html' ||
          lowerRest === '/sitemap.xml' || lowerRest === '/llms.txt' || lowerRest === '/robots.txt'
        ) {
          return serveTenant404(context, targetFolder, url, `/${activeClientSlug}/`);
        }
        if (BLOCKED_PREVIEW_META_FILES.has(lastSeg) || lastSeg.endsWith('.json')) {
          return new Response(context.request.method === 'HEAD' ? null : 'Not Found', {
            status: 404,
            headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
          });
        }
      } else {
        // Standard-Routing für Cockpits: Auf vorschau.* öffnet /<slug>/cockpit bei Dual-Varianten-Projekten
        // automatisch /<slug>-vollversion/cockpit (Besucher auf /<slug>/ sehen dort die 2-Seiten-Zeigeversion).
        // Auf studio.fastsite.ch hingegen ist /<slug>/cockpit (ohne -vollversion) die saubere Haupt-URL.
        if (!isDirectEmbedHost && hostname !== 'studio.fastsite.ch' && isCockpitRoute && activeClientSlug === baseSlugFolder && fullVersionFolder && fullVersionFolder !== defaultSlugFolder) {
          const redirectUrl = new URL(`/${baseSlugFolder}-vollversion/cockpit${url.search}`, url.origin);
          const redirectHeaders = new Headers({
            'Location': redirectUrl.toString(),
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
          });
          return new Response(null, { status: 302, headers: redirectHeaders });
        }
        if (hostname === 'studio.fastsite.ch' && isCockpitRoute && (activeClientSlug.endsWith('-vollversion') || activeClientSlug.endsWith('-vv'))) {
          const cleanStudioCockpitUrl = new URL(`/${baseSlugFolder}/cockpit${url.search}`, url.origin);
          const redirectHeaders = new Headers({
            'Location': cleanStudioCockpitUrl.toString(),
            'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0'
          });
          return new Response(null, { status: 302, headers: redirectHeaders });
        }

        if (DIRECT_ONLY_FOLDERS.includes(activeClientSlug) || (isDirectEmbedHost && DUAL_EMBED_AND_PREVIEW_FOLDERS.includes(activeClientSlug))) {
          targetFolder = activeClientSlug;
        } else if (hostname === 'studio.fastsite.ch' && activeClientSlug === baseSlugFolder && fullVersionFolder && fullVersionFolder !== defaultSlugFolder) {
          targetFolder = fullVersionFolder;
        } else {
          targetFolder = VORSCHAU_SLUG_TO_FOLDER[activeClientSlug] || ((activeClientSlug.endsWith('-vollversion') || activeClientSlug.endsWith('-vv')) ? `preview-${baseSlugFolder}` : `preview-${activeClientSlug}`);
        }

        if (PROTECTED_PREVIEW_FOLDERS.has(targetFolder)) {
          isProtectedPreview = true;
          if (BLOCKED_PREVIEW_META_FILES.has(lastSeg) || lastSeg.endsWith('.json')) {
            return new Response(context.request.method === 'HEAD' ? null : 'Not Found', {
              status: 404,
              headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
            });
          }
          if (!isCockpitRoute) {
            const denyProtected = await enforceWebPilotEdgeAuth(context, url, 'cockpit', targetFolder);
            if (denyProtected) return denyProtected;
          }
        }
      }

      if (BLOCKED_PREVIEW_META_FILES.has(lastSeg) || BLOCKED_TENANT_META_FILES.has(lastSeg)) {
        return new Response(context.request.method === 'HEAD' ? null : 'Not Found', {
          status: 404,
          headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }

      if (hostname === 'studio.fastsite.ch') {
        if (
          BLOCKED_PREVIEW_META_FILES.has(lastSeg) ||
          lastSeg.endsWith('.json') ||
          lowerRest === '/sitemap.xml' ||
          lowerRest === '/llms.txt' ||
          lowerRest === '/robots.txt'
        ) {
          return new Response(context.request.method === 'HEAD' ? null : 'Not Found', {
            status: 404,
            headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }
          });
        }
        if (!isCockpitRoute) {
          const denyStudioAsset = await enforceWebPilotEdgeAuth(context, url, 'cockpit', targetFolder);
          if (denyStudioAsset) return denyStudioAsset;
        }
      }

      if (lowerRest === '/onboarding' || lowerRest === '/onboarding.html') {
        targetPath = `/${targetFolder}/onboarding`;
      } else if (lowerRest === '/cockpit/') {
        const cleanCockpitUrl = new URL(`/${activeClientSlug}/cockpit${url.search}`, url.origin);
        return Response.redirect(cleanCockpitUrl.toString(), 302);
      } else if (lowerRest === '/cockpit' || lowerRest === '/cockpit.html') {
        targetPath = `/${targetFolder}/cockpit.html`;
      } else {
        const clientRedir = resolveTenantRedirect(targetFolder, rest, url, `/${activeClientSlug}`);
        if (clientRedir) {
          return clientRedir;
        }
        if (activeClientSlug === 'joma-original-slider') {
          if (lowerRest === '/sitemap.xml' || lowerRest === '/llms.txt' || lowerRest === '/robots.txt') {
            return new Response('Not Found', {
              status: 404,
              headers: { 'X-Robots-Tag': 'noindex, nofollow' }
            });
          }
          if (rest === '/' || rest === '' || lowerRest === '/index.html' || lowerRest === '/slider.html') {
            targetPath = '/preview-joma-original/demos/slider.html';
          } else {
            targetPath = `/${targetFolder}${rest}`;
          }
          isPublicClientHtml = false;
        } else if (activeClientSlug === 'zurbuchen' && (lowerRest === '/zurbuchen_holzbauer_november.html' || lowerRest === '/zurbuchen_holzbauer.html')) {
          targetPath = '/zurbuchen/index.html';
          if (!DIRECT_ONLY_FOLDERS.includes(activeClientSlug) && !activeHashRoute && !isProtectedPreview) {
            isPublicClientHtml = true;
          }
        } else {
          const isRootDoc = (rest === '/' || rest === '' || lowerRest === '/index.html');
          const explicitDemoRaw = isRootDoc ? url.searchParams.get('demo') : null;
          if (explicitDemoRaw !== null) {
            const demoName = explicitDemoRaw.trim().toLowerCase();
            if (!DEMO_NAME_RE.test(demoName)) {
              return serveTenant404(context, targetFolder, url, `/${activeClientSlug}/`);
            }
            targetPath = `/${targetFolder}/demos/${demoName}.html`;
            isDemoVariant = true;
            isPublicClientHtml = false;
          } else {
            let matchedShorthand = false;
            if (isRootDoc) {
              const probeHdrs = new Headers(context.request.headers);
              probeHdrs.delete('if-none-match');
              probeHdrs.delete('if-modified-since');
              for (const [qk, qv] of url.searchParams.entries()) {
                const qLower = (qk || '').trim().toLowerCase();
                const vLower = (qv || '').trim().toLowerCase();
                if ((vLower === '' || vLower === '1' || vLower === 'true') && !RESERVED_DEMO_QUERY_KEYS.has(qLower) && DEMO_NAME_RE.test(qLower)) {
                  const candPath = `/${targetFolder}/demos/${qLower}.html`;
                  const candUrl = new URL(candPath, url.origin);
                  const candRes = await context.env.ASSETS.fetch(new Request(candUrl, { method: context.request.method, headers: probeHdrs }));
                  if (candRes.status === 200) {
                    preFetchedDemoResponse = candRes;
                    targetPath = candPath;
                    isDemoVariant = true;
                    matchedShorthand = true;
                    break;
                  }
                }
              }
            }
            if (!matchedShorthand) {
              targetPath = `/${targetFolder}${rest}`;
              if (!DIRECT_ONLY_FOLDERS.includes(activeClientSlug) && !activeHashRoute && !isProtectedPreview) {
                isPublicClientHtml = true;
              }
            }
          }
        }
      }
    } else if (url.pathname.startsWith('/mxs-talent/')) {
      const mxsRel = url.pathname.slice('/mxs-talent'.length) || '/';
      const mxsRedir = resolveTenantRedirect('mxs-talent', mxsRel, url, '/mxs-talent');
      if (mxsRedir) return mxsRedir;
    }

    const rewriteUrl = new URL(targetPath, url.origin);
    rewriteUrl.search = url.search;
    const cleanReqHeaders = new Headers(context.request.headers);
    if (isClientPath) {
      cleanReqHeaders.delete('if-none-match');
      cleanReqHeaders.delete('if-modified-since');
    }
    const h3IsHead = context.request.method === 'HEAD';
    let h3ResolvedPath = rewriteUrl.pathname;
    let response = preFetchedDemoResponse || await context.env.ASSETS.fetch(new Request(rewriteUrl, {
      method: (isClientPath && h3IsHead) ? 'GET' : context.request.method,
      headers: cleanReqHeaders
    }));

    // Falls Cloudflare Pages intern (z.B. wegen Pretty-URLs .html -> ohne .html) einen Redirect auslöst,
    // folgen wir ihm intern auf dem targetFolder, damit die äussere URL (z.B. /frees-vollversion/...) stabil bleibt.
    if (isClientPath && [301, 302, 307, 308].includes(response.status)) {
      const loc = response.headers.get('location');
      if (loc) {
        const directUrl = new URL(loc, url.origin);
        directUrl.search = url.search;
        h3ResolvedPath = directUrl.pathname;
        response = await context.env.ASSETS.fetch(new Request(directUrl, {
          method: h3IsHead ? 'GET' : context.request.method,
          headers: cleanReqHeaders
        }));
      }
    }

    if (response.status === 404) {
      if (isClientPath) {
        return serveTenant404(context, targetFolder, url, `/${activeClientSlug}/`);
      }
      if (url.pathname.startsWith('/webpilot')) {
        return serveTenant404(context, 'webpilot', url, '/webpilot/');
      }
      if (url.pathname.startsWith('/mxs-talent')) {
        return serveTenant404(context, 'mxs-talent', url, '/mxs-talent/');
      }
      return serveTenant404(context, '', url, '/');
    }

    if (isClientPath && targetFolder && response.status === 200 && !String(h3ResolvedPath || '').toLowerCase().endsWith('/cockpit.html')) {
      response = await resolveHiddenPageGate(
        context, response, targetFolder, h3ResolvedPath, url, `/${activeClientSlug}/`, true, h3IsHead
      );
      if (response.status === 404) return response;
    }

    let newHeaders = new Headers(response.headers);
    const ct = (newHeaders.get('content-type') || '').toLowerCase();
    if (isClientPath) {
      if (ct.includes('text/html')) {
        newHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        newHeaders.delete('ETag');
        if (response.status === 200 && isPublicClientHtml && !url.pathname.endsWith('/404.html')) {
          appendDiscoveryLinkHeader(newHeaders, activeClientSlug);
        }
      }
      if (activeClientSlug === 'joma-original-slider' || isDemoVariant) {
        newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
      }
      if (UNSERE_STELLEN_NOINDEX_FOLDERS.has(targetFolder)) {
        newHeaders.set('X-Frame-Options', 'DENY');
        newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
        newHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        newHeaders.set('CDN-Cache-Control', 'no-store');
        newHeaders.delete('ETag');
      }
      if (activeHashRoute) {
        newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
        newHeaders.set('Referrer-Policy', 'no-referrer');
        newHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        newHeaders.set('CDN-Cache-Control', 'no-store');
        newHeaders.delete('ETag');
      } else if (isProtectedPreview) {
        newHeaders.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
        newHeaders.set('CDN-Cache-Control', 'no-store');
        newHeaders.set('X-Robots-Tag', 'noindex, nofollow');
        newHeaders.delete('ETag');
      }

    } else if (response.status === 200 && ct.includes('text/html') && url.pathname !== '/404.html' && !url.pathname.endsWith('/404.html')) {
      if (url.pathname.startsWith('/webpilot') && !url.pathname.includes('/cockpit')) {
        appendDiscoveryLinkHeader(newHeaders, 'webpilot');
      } else if (url.pathname.startsWith('/mxs-talent') && !url.pathname.includes('/cockpit')) {
        appendDiscoveryLinkHeader(newHeaders, 'mxs-talent');
      }
    }

    return new Response(h3IsHead ? null : response.body, {
      status: response.status,
      headers: newHeaders
    });
  }

  return context.next();
}
