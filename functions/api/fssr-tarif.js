const BFS_TIMEOUT_MS = 3000;
const ELCOM_TIMEOUT_MS = 4000;
const CACHE_TTL_SEC = 86400; // 24h
const CIRCUIT_BREAKER_TTL_SEC = 60; // 60s
const CH_LON_MIN = 5.9;
const CH_LON_MAX = 10.6;
const CH_LAT_MIN = 45.8;
const CH_LAT_MAX = 47.9;
const ALLOWED_ORIGIN_RE = /^https:\/\/(?:(?:[a-z0-9-]+\.)?(?:magnet-xs\.ch|magnet-xs\.com|pages\.dev|acp-authentic-content-pilot\.com)|(?:(?:vorschau|studio)\.)?fastsite\.ch)$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

function applyCors(headers, reqOrigin) {
  if (reqOrigin && ALLOWED_ORIGIN_RE.test(reqOrigin)) {
    headers.set('Access-Control-Allow-Origin', reqOrigin);
  }
  headers.set('Vary', 'Origin');
  headers.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
  headers.set('Access-Control-Allow-Headers', 'Content-Type');
}

function jsonResponse(payload, status, cacheControl, reqOrigin) {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer'
  });
  applyCors(headers, reqOrigin);
  return new Response(JSON.stringify(payload), { status, headers });
}

export function validateTarifParams(searchParams) {
  const rawBfs = searchParams.get('bfs');
  if (rawBfs !== null && String(rawBfs).trim() !== '') {
    const s = String(rawBfs).trim();
    if (!/^\d{1,4}$/.test(s)) {
      return { ok: false, error: 'invalid_bfs' };
    }
    const bfsInt = parseInt(s, 10);
    if (!Number.isInteger(bfsInt) || bfsInt < 1 || bfsInt > 9999) {
      return { ok: false, error: 'invalid_bfs' };
    }
    return { ok: true, mode: 'bfs', bfs: bfsInt };
  }

  const rawLon = searchParams.get('lon');
  const rawLat = searchParams.get('lat');
  if (rawLon === null || rawLat === null) {
    return { ok: false, error: 'missing_coordinates' };
  }
  const lon = Number(rawLon);
  const lat = Number(rawLat);
  if (
    !Number.isFinite(lon) ||
    !Number.isFinite(lat) ||
    lon < CH_LON_MIN ||
    lon > CH_LON_MAX ||
    lat < CH_LAT_MIN ||
    lat > CH_LAT_MAX
  ) {
    return { ok: false, error: 'coordinates_out_of_switzerland' };
  }
  return {
    ok: true,
    mode: 'coords',
    lonRounded: lon.toFixed(3),
    latRounded: lat.toFixed(3)
  };
}

async function fetchWithTimeout(url, options, timeoutMs, fetchImpl = fetch) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchImpl(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function resolveBfsFromCoords(lonRounded, latRounded, { cache, fetchImpl = fetch } = {}) {
  const cacheKey = new Request(`https://fssr-cache.internal/bfs/v1/${lonRounded}/${latRounded}`, { method: 'GET' });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const data = await cached.json();
      return { ...data, bfs_cache: 'hit' };
    }
  }

  const identifyUrl =
    `https://api3.geo.admin.ch/rest/services/api/MapServer/identify` +
    `?geometry=${encodeURIComponent(`${lonRounded},${latRounded}`)}` +
    `&geometryType=esriGeometryPoint&sr=4326` +
    `&layers=all:ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill` +
    `&tolerance=0&returnGeometry=false` +
    `&mapExtent=5.9,45.8,10.6,47.9&imageDisplay=500,500,96`;

  try {
    const res = await fetchWithTimeout(identifyUrl, { method: 'GET' }, BFS_TIMEOUT_MS, fetchImpl);
    if (!res.ok) {
      return { ok: false, reason: `geo_admin_http_${res.status}` };
    }
    const body = await res.json();
    const results = Array.isArray(body?.results) ? body.results : [];
    if (results.length === 0) {
      return { ok: false, reason: 'municipality_not_found' };
    }
    // Prefer current year political municipality (is_current_jahr === true, else highest jahr)
    const sorted = [...results].sort((a, b) => {
      const aa = a?.attributes || {};
      const ba = b?.attributes || {};
      const curA = aa.is_current_jahr === true ? 1 : 0;
      const curB = ba.is_current_jahr === true ? 1 : 0;
      if (curA !== curB) return curB - curA;
      return (Number(ba.jahr) || 0) - (Number(aa.jahr) || 0);
    });
    const attrs = sorted[0]?.attributes || {};
    const bfsInt = parseInt(String(attrs.gde_nr ?? attrs.bfs_nummer ?? ''), 10);
    if (!Number.isInteger(bfsInt) || bfsInt < 1 || bfsInt > 9999) {
      return { ok: false, reason: 'bfs_parse_failed' };
    }
    const payload = {
      ok: true,
      bfs: bfsInt,
      municipality: String(attrs.gemname || attrs.name || '').trim() || null,
      canton: String(attrs.kanton || '').trim() || null
    };
    if (cache) {
      await cache.put(
        cacheKey,
        new Response(JSON.stringify(payload), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=${CACHE_TTL_SEC}`
          }
        })
      );
    }
    return { ...payload, bfs_cache: 'miss' };
  } catch (err) {
    return { ok: false, reason: err?.name === 'AbortError' ? 'bfs_timeout' : 'bfs_fetch_error' };
  }
}

export function buildElcomSparqlQuery(bfsInt) {
  return [
    'PREFIX cube: <https://cube.link/>',
    'PREFIX schema: <http://schema.org/>',
    'PREFIX elcom: <https://energy.ld.admin.ch/elcom/electricityprice/dimension/>',
    'SELECT ?period ?operatorLabel ?total ?energy ?gridusage ?aidfee ?charge WHERE {',
    '  GRAPH <https://lindas.admin.ch/elcom/electricityprice> {',
    '    ?obs a cube:Observation ;',
    `         elcom:municipality <https://ld.admin.ch/municipality/${bfsInt}> ;`,
    '         elcom:category <https://energy.ld.admin.ch/elcom/electricityprice/category/H4> ;',
    '         elcom:product <https://energy.ld.admin.ch/elcom/electricityprice/product/standard> ;',
    '         elcom:period ?period ;',
    '         elcom:operator ?op ;',
    '         elcom:total ?total .',
    '    OPTIONAL { ?obs elcom:energy ?energy . }',
    '    OPTIONAL { ?obs elcom:gridusage ?gridusage . }',
    '    OPTIONAL { ?obs elcom:aidfee ?aidfee . }',
    '    OPTIONAL { ?obs elcom:charge ?charge . }',
    '    OPTIONAL { ?op schema:name ?operatorLabel . }',
    '  }',
    '}',
    'ORDER BY DESC(?period) ASC(?total) ASC(?operatorLabel)',
    'LIMIT 10'
  ].join('\n');
}

export async function resolveElcomTarifByBfs(bfsInt, { cache, fetchImpl = fetch } = {}) {
  const cacheKey = new Request(`https://fssr-cache.internal/elcom/bfs/${bfsInt}`, { method: 'GET' });
  if (cache) {
    const cached = await cache.match(cacheKey);
    if (cached) {
      const data = await cached.json();
      return { ...data, tarif_cache: 'hit' };
    }
  }

  const putCache = async (obj, ttlSec) => {
    if (!cache) return;
    await cache.put(
      cacheKey,
      new Response(JSON.stringify(obj), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': `public, max-age=${ttlSec}`
        }
      })
    );
  };

  try {
    const body = new URLSearchParams({ query: buildElcomSparqlQuery(bfsInt) });
    const res = await fetchWithTimeout(
      'https://lindas.admin.ch/query',
      {
        method: 'POST',
        headers: {
          Accept: 'application/sparql-results+json',
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      },
      ELCOM_TIMEOUT_MS,
      fetchImpl
    );
    if (!res.ok) {
      const fb = { ok: true, source: 'fallback', bfs: bfsInt, reason: `elcom_http_${res.status}` };
      await putCache(fb, CIRCUIT_BREAKER_TTL_SEC);
      return { ...fb, tarif_cache: 'miss' };
    }
    const json = await res.json();
    const bindings = Array.isArray(json?.results?.bindings) ? json.results.bindings : [];
    if (bindings.length === 0) {
      const fb = { ok: true, source: 'fallback', bfs: bfsInt, reason: 'elcom_no_bindings' };
      await putCache(fb, CIRCUIT_BREAKER_TTL_SEC);
      return { ...fb, tarif_cache: 'miss' };
    }

    const latestPeriod = String(bindings[0]?.period?.value || '').trim();
    const latestRows = bindings
      .filter((b) => String(b?.period?.value || '').trim() === latestPeriod)
      .map((b) => ({
        operator: String(b?.operatorLabel?.value || 'Lokaler Netzbetreiber').trim(),
        total_rp: Number(b?.total?.value),
        energy_rp: b?.energy?.value !== undefined ? Number(b.energy.value) : null,
        gridusage_rp: b?.gridusage?.value !== undefined ? Number(b.gridusage.value) : null
      }))
      .filter((r) => Number.isFinite(r.total_rp) && r.total_rp > 0)
      .sort((a, b) => (a.total_rp - b.total_rp) || a.operator.localeCompare(b.operator, 'de-CH'));

    if (latestRows.length === 0) {
      const fb = { ok: true, source: 'fallback', bfs: bfsInt, reason: 'elcom_invalid_total' };
      await putCache(fb, CIRCUIT_BREAKER_TTL_SEC);
      return { ...fb, tarif_cache: 'miss' };
    }

    const best = latestRows[0];
    const tarifPayload = {
      ok: true,
      source: 'elcom_lindas',
      bfs: bfsInt,
      period: latestPeriod,
      category: 'H4',
      product: 'standard',
      operator: best.operator,
      strompreis_rp: Number(best.total_rp.toFixed(2)),
      strompreis_chf: Number((best.total_rp / 100).toFixed(4)),
      multiple_operators: latestRows.length > 1,
      operators_count: latestRows.length
    };
    await putCache(tarifPayload, CACHE_TTL_SEC);
    return { ...tarifPayload, tarif_cache: 'miss' };
  } catch (err) {
    const fb = {
      ok: true,
      source: 'fallback',
      bfs: bfsInt,
      reason: err?.name === 'AbortError' ? 'elcom_timeout' : 'elcom_fetch_error'
    };
    await putCache(fb, CIRCUIT_BREAKER_TTL_SEC);
    return { ...fb, tarif_cache: 'miss' };
  }
}

export async function onRequest(context) {
  const { request } = context;
  const reqOrigin = request.headers.get('Origin') || '';

  if (request.method === 'OPTIONS') {
    const headers = new Headers();
    applyCors(headers, reqOrigin);
    return new Response(null, { status: 204, headers });
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405, 'no-store', reqOrigin);
  }

  const url = new URL(request.url);
  const parsed = validateTarifParams(url.searchParams);
  if (!parsed.ok) {
    return jsonResponse({ ok: false, error: parsed.error }, 400, 'no-store', reqOrigin);
  }

  const edgeCache = typeof caches !== 'undefined' && caches?.default ? caches.default : null;

  let bfsInt = parsed.bfs || null;
  let municipality = null;
  let canton = null;
  let bfsCache = 'direct';

  if (parsed.mode === 'coords') {
    const bfsRes = await resolveBfsFromCoords(parsed.lonRounded, parsed.latRounded, { cache: edgeCache });
    if (!bfsRes.ok) {
      return jsonResponse(
        { ok: true, source: 'fallback', reason: bfsRes.reason },
        200,
        `public, max-age=${CIRCUIT_BREAKER_TTL_SEC}`,
        reqOrigin
      );
    }
    bfsInt = bfsRes.bfs;
    municipality = bfsRes.municipality;
    canton = bfsRes.canton;
    bfsCache = bfsRes.bfs_cache;
  }

  const elcomRes = await resolveElcomTarifByBfs(bfsInt, { cache: edgeCache });
  const payload = {
    ...elcomRes,
    municipality,
    canton,
    bfs_cache: bfsCache
  };
  const outTtl = payload.source === 'elcom_lindas' ? 3600 : CIRCUIT_BREAKER_TTL_SEC;
  if (request.method === 'HEAD') {
    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': `public, max-age=${outTtl}`,
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    });
    applyCors(headers, reqOrigin);
    return new Response(null, { status: 200, headers });
  }
  return jsonResponse(payload, 200, `public, max-age=${outTtl}`, reqOrigin);
}
