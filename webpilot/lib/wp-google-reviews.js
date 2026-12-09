(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var SLUG_RE = /^[a-z0-9][a-z0-9-]{0,79}$/;
  var GOOGLE_MAPS_RE = /^https:\/\/(maps\.google\.com|www\.google\.com\/maps|maps\.app\.goo\.gl)\//i;
  var SAFE_CTA_RE = /^(#[a-zA-Z0-9_-]+|\/[a-zA-Z0-9/_#.-]*|https:\/\/[^\s"'<>]+)$/;

  function stripEmojis(str) {
    var s = String(str || '');
    try {
      s = s.replace(/[\u200D\uFE0E\uFE0F]/g, '').replace(/\p{Extended_Pictographic}/gu, '');
    } catch (_) {
      // Fallback ohne Unicode-Property-Escapes
    }
    return s.replace(/[★☆✓✔✅❌⭐]/g, '').replace(/[ \t\r\n]+/g, ' ').trim();
  }

  function sanitizeMapsUrl(raw) {
    var s = String(raw || '').trim();
    return (s && GOOGLE_MAPS_RE.test(s)) ? s : '';
  }

  function sanitizeCtaHref(raw) {
    var s = String(raw || '').trim();
    if (!s || !SAFE_CTA_RE.test(s)) return '#kontakt';
    return s;
  }

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    for (var k in attrs) {
      if (Object.prototype.hasOwnProperty.call(attrs, k)) {
        el.setAttribute(k, attrs[k]);
      }
    }
    return el;
  }

  function createStarSvg(filled, size) {
    var svg = createSvgEl('svg', {
      width: String(size),
      height: String(size),
      viewBox: '0 0 24 24',
      fill: filled ? 'currentColor' : 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('polygon', {
      points: '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2'
    }));
    return svg;
  }

  function createStarsRow(rating, size) {
    var rounded = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)));
    var wrap = document.createElement('span');
    wrap.className = 'wp-gr-stars';
    wrap.setAttribute('aria-label', rounded + ' von 5 Sternen');
    for (var i = 1; i <= 5; i++) {
      wrap.appendChild(createStarSvg(i <= rounded, size));
    }
    return wrap;
  }

  function createGoogleMarkSvg() {
    var svg = createSvgEl('svg', {
      width: '16',
      height: '16',
      viewBox: '0 0 24 24',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('path', {
      fill: '#4285F4',
      d: 'M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z'
    }));
    svg.appendChild(createSvgEl('path', {
      fill: '#34A853',
      d: 'M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z'
    }));
    svg.appendChild(createSvgEl('path', {
      fill: '#FBBC05',
      d: 'M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z'
    }));
    svg.appendChild(createSvgEl('path', {
      fill: '#EA4335',
      d: 'M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z'
    }));
    return svg;
  }

  function createExternalLinkSvg() {
    var svg = createSvgEl('svg', {
      width: '14',
      height: '14',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('path', { d: 'M15 3h6v6' }));
    svg.appendChild(createSvgEl('path', { d: 'M10 14 21 3' }));
    svg.appendChild(createSvgEl('path', { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' }));
    return svg;
  }

  function createArrowRightSvg() {
    var svg = createSvgEl('svg', {
      width: '16',
      height: '16',
      viewBox: '0 0 24 24',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': '2',
      'stroke-linecap': 'round',
      'stroke-linejoin': 'round',
      'aria-hidden': 'true'
    });
    svg.appendChild(createSvgEl('path', { d: 'M5 12h14' }));
    svg.appendChild(createSvgEl('path', { d: 'm12 5 7 7-7 7' }));
    return svg;
  }

  function formatRelativeTime(publishTime, fallbackText) {
    if (publishTime) {
      var ts = Date.parse(publishTime);
      if (!isNaN(ts) && typeof Intl !== 'undefined' && typeof Intl.RelativeTimeFormat === 'function') {
        var diffSec = Math.round((ts - Date.now()) / 1000);
        var absSec = Math.abs(diffSec);
        try {
          var rtf = new Intl.RelativeTimeFormat('de-CH', { numeric: 'auto' });
          if (absSec < 86400) return 'heute';
          var days = Math.round(diffSec / 86400);
          if (Math.abs(days) < 30) return rtf.format(days, 'day');
          var months = Math.round(diffSec / (86400 * 30.4375));
          if (Math.abs(months) < 12) return rtf.format(months, 'month');
          var years = Math.round(diffSec / (86400 * 365.25));
          return rtf.format(years, 'year');
        } catch (_) {
          // Fallback auf übergebene Zeitangabe
        }
      }
    }
    return stripEmojis(fallbackText || '') || 'Verifizierte Bewertung';
  }

  function renderReviewsWidget(container, data) {
    var reviews = Array.isArray(data.reviews) ? data.reviews.slice(0, 5) : [];
    var hasRating = typeof data.rating === 'number' && data.rating > 0;
    if (!hasRating && reviews.length === 0) return;

    var mapsUrl = sanitizeMapsUrl(data.google_maps_uri) || sanitizeMapsUrl(container.getAttribute('data-wp-google-maps-url'));
    var ctaHref = sanitizeCtaHref(container.getAttribute('data-wp-cta-href'));
    var ctaLabel = stripEmojis(container.getAttribute('data-wp-cta-label') || '') || 'Unverbindliche Beratung anfragen';

    container.textContent = '';

    // 1. Dunkle Summary-Box (kein <header>-Tag!)
    var summary = document.createElement('div');
    summary.className = 'wp-gr-summary';

    var kicker = document.createElement('span');
    kicker.className = 'wp-gr-kicker';
    kicker.textContent = 'Kundenstimmen auf Google';
    summary.appendChild(kicker);

    if (hasRating) {
      var scoreRow = document.createElement('div');
      scoreRow.className = 'wp-gr-score-row';

      var scoreLeft = document.createElement('div');
      scoreLeft.className = 'wp-gr-score-left';

      var scoreVal = document.createElement('span');
      scoreVal.className = 'wp-gr-score-val';
      scoreVal.textContent = data.rating.toFixed(1) + ' / 5.0';

      scoreLeft.appendChild(scoreVal);
      scoreLeft.appendChild(createStarsRow(data.rating, 18));
      scoreRow.appendChild(scoreLeft);
      summary.appendChild(scoreRow);
    }

    var countRow = document.createElement('div');
    countRow.className = 'wp-gr-count-row';

    var gMeta = document.createElement('span');
    gMeta.className = 'wp-gr-google-meta';
    gMeta.appendChild(createGoogleMarkSvg());
    var countVal = Number(data.user_rating_count) || reviews.length;
    gMeta.appendChild(document.createTextNode('Basierend auf ' + countVal + ' Google-Bewertungen'));
    countRow.appendChild(gMeta);

    if (mapsUrl) {
      var topMapsLink = document.createElement('a');
      topMapsLink.className = 'wp-gr-maps-link';
      topMapsLink.href = mapsUrl;
      topMapsLink.target = '_blank';
      topMapsLink.rel = 'noopener noreferrer';
      topMapsLink.appendChild(document.createTextNode('Google-Profil'));
      topMapsLink.appendChild(createExternalLinkSvg());
      countRow.appendChild(topMapsLink);
    }

    summary.appendChild(countRow);
    container.appendChild(summary);

    // 2. Bewertungskarten (keine <header>, keine <h3> fuer Kundennamen)
    if (reviews.length > 0) {
      var list = document.createElement('div');
      list.className = 'wp-gr-list';

      reviews.forEach(function (rev) {
        var card = document.createElement('article');
        card.className = 'wp-gr-card';

        var cardTop = document.createElement('div');
        cardTop.className = 'wp-gr-card-top';

        var authorWrap = document.createElement('div');
        authorWrap.className = 'wp-gr-author-wrap';

        var avatar = document.createElement('div');
        avatar.className = 'wp-gr-avatar';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.textContent = stripEmojis(rev.initials || '').slice(0, 2) || 'GN';

        var meta = document.createElement('div');
        meta.className = 'wp-gr-meta';

        var authorName = document.createElement('span');
        authorName.className = 'wp-gr-author';
        authorName.textContent = stripEmojis(rev.author_name || '') || 'Google-Nutzer';

        var timeSpan = document.createElement('span');
        timeSpan.className = 'wp-gr-time';
        timeSpan.textContent = formatRelativeTime(rev.publish_time, rev.relative_time);

        meta.appendChild(authorName);
        meta.appendChild(timeSpan);
        authorWrap.appendChild(avatar);
        authorWrap.appendChild(meta);
        cardTop.appendChild(authorWrap);
        cardTop.appendChild(createStarsRow(rev.rating || 5, 15));
        card.appendChild(cardTop);

        var bodyText = stripEmojis(rev.text || '');
        var p = document.createElement('p');
        if (!bodyText) {
          p.className = 'wp-gr-text wp-gr-text-muted';
          p.textContent = 'Bewertung ohne Kommentar auf Google abgegeben.';
          card.appendChild(p);
        } else if (bodyText.length > 260) {
          var shortText = bodyText.slice(0, 248).trimEnd() + '...';
          var expanded = false;
          p.className = 'wp-gr-text';
          p.textContent = shortText;
          card.appendChild(p);

          var expBtn = document.createElement('button');
          expBtn.type = 'button';
          expBtn.className = 'wp-gr-expand-btn';
          expBtn.setAttribute('aria-expanded', 'false');
          expBtn.textContent = 'Mehr lesen';
          expBtn.addEventListener('click', function () {
            expanded = !expanded;
            p.textContent = expanded ? bodyText : shortText;
            expBtn.textContent = expanded ? 'Weniger anzeigen' : 'Mehr lesen';
            expBtn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
          });
          card.appendChild(expBtn);
        } else {
          p.className = 'wp-gr-text';
          p.textContent = bodyText;
          card.appendChild(p);
        }

        list.appendChild(card);
      });

      container.appendChild(list);
    }

    // 3. CTA-Leiste
    var actions = document.createElement('div');
    actions.className = 'wp-gr-actions';

    var cta = document.createElement('a');
    cta.className = 'wp-gr-cta-btn';
    cta.href = ctaHref;
    cta.appendChild(document.createTextNode(ctaLabel));
    cta.appendChild(createArrowRightSvg());
    actions.appendChild(cta);

    if (mapsUrl) {
      var allMaps = document.createElement('a');
      allMaps.className = 'wp-gr-secondary-link';
      allMaps.href = mapsUrl;
      allMaps.target = '_blank';
      allMaps.rel = 'noopener noreferrer';
      allMaps.appendChild(document.createTextNode('Alle Bewertungen auf Google'));
      allMaps.appendChild(createExternalLinkSvg());
      actions.appendChild(allMaps);
    }

    container.appendChild(actions);

    container.hidden = false;
    var layout = container.closest('[data-wp-reviews-layout]');
    if (layout) {
      layout.classList.add('is-reviews-active');
    }
  }

  function initContainer(container) {
    var slug = String(container.getAttribute('data-wp-google-reviews') || '').trim().toLowerCase();
    if (!SLUG_RE.test(slug)) return;

    var controller = typeof AbortController === 'function' ? new AbortController() : null;
    var timerId = controller ? setTimeout(function () { controller.abort(); }, 7000) : null;

    var fetchOpts = { method: 'GET', credentials: 'same-origin' };
    if (controller) fetchOpts.signal = controller.signal;

    fetch('/api/google-reviews?slug=' + encodeURIComponent(slug), fetchOpts)
      .then(function (res) {
        if (!res.ok) return null;
        return res.json().catch(function () { return null; });
      })
      .then(function (data) {
        if (!data || !data.ok || !data.enabled) return;
        renderReviewsWidget(container, data);
      })
      .catch(function () {
        // Stille Degradation: FAQ-Layout bleibt sauber zentriert
      })
      .finally(function () {
        if (timerId) clearTimeout(timerId);
      });
  }

  function boot() {
    var nodes = document.querySelectorAll('[data-wp-google-reviews]');
    for (var i = 0; i < nodes.length; i++) {
      initContainer(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
