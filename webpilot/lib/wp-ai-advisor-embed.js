/* FastSite KI-Berater 1-Zeilen-Embed-Loader (Safari-sicher, 0 Lookbehinds) */
(function () {
  'use strict';

  var currentScriptEl = document.currentScript || null;
  var ALLOWED_ORIGIN = 'https://vorschau.fastsite.ch';

  function findScriptElement() {
    if (currentScriptEl) return currentScriptEl;
    var scripts = document.querySelectorAll('script[src*="wp-ai-advisor-embed.js"]');
    return scripts.length > 0 ? scripts[scripts.length - 1] : null;
  }

  function mountEmbed() {
    var scriptEl = findScriptElement();
    if (!scriptEl) return;
    if (scriptEl.getAttribute('data-wp-adv-mounted') === '1') return;
    scriptEl.setAttribute('data-wp-adv-mounted', '1');

    var slug = (scriptEl.getAttribute('data-slug') || 'bucher-holzbau').trim().toLowerCase();
    if (!/^[a-z0-9-]+$/.test(slug)) slug = 'bucher-holzbau';

    var targetSel = (scriptEl.getAttribute('data-target') || '').trim();
    var targetEl = targetSel ? document.querySelector(targetSel) : null;

    var iframe = document.createElement('iframe');
    iframe.src = ALLOWED_ORIGIN + '/berater/' + encodeURIComponent(slug) + '?embed=1';
    iframe.title = 'FastSite KI-Berater';
    iframe.loading = 'lazy';
    iframe.setAttribute('allow', 'microphone');
    iframe.style.width = '100%';
    iframe.style.minHeight = '480px';
    iframe.style.height = '520px';
    iframe.style.border = '0';
    iframe.style.display = 'block';
    iframe.style.background = 'transparent';

    if (targetEl) {
      targetEl.appendChild(iframe);
    } else if (scriptEl.parentNode && scriptEl.parentNode.nodeName !== 'HEAD') {
      scriptEl.parentNode.insertBefore(iframe, scriptEl.nextSibling);
    } else if (document.body) {
      document.body.appendChild(iframe);
    }

    window.addEventListener('message', function (ev) {
      if (ev.origin !== ALLOWED_ORIGIN) return;
      if (ev.source !== iframe.contentWindow) return;
      var data = ev.data;
      if (!data || data.type !== 'wp-ai-advisor-resize') return;
      var h = Number(data.height);
      if (Number.isFinite(h)) {
        var clamped = Math.max(360, Math.min(1800, Math.ceil(h)));
        iframe.style.height = clamped + 'px';
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountEmbed);
  } else {
    mountEmbed();
  }
})();
