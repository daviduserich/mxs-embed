/* mxs-stage.js - Eigenstaendiges Zero-Dependency Slider-Framework (window.MXSStage) */
(function (window, document) {
  'use strict';

  var ALLOWED_MODES = new Set(['stage', 'marquee', 'cards', 'stack']);
  var MODE_DEFS = [
    { id: 'stage', num: '1', label: 'Bühne', title: 'Modus 1: Einzelbild-Bühne' },
    { id: 'marquee', num: '2', label: 'Band', title: 'Modus 2: Horizontales Laufband' },
    { id: 'cards', num: '3', label: 'Peek', title: 'Modus 3: Karussell mit Vorschau' },
    { id: 'stack', num: '4', label: 'Stapel', title: 'Modus 4: Fotostapel im Kreis' }
  ];
  var MARQUEE_SPEED_PX_PER_SEC = 42;
  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  var urlSyncOwner = null;

  function clampInterval(val) {
    var parsed = parseInt(val, 10);
    if (!isFinite(parsed)) return 5000;
    return Math.min(15000, Math.max(2000, parsed));
  }

  function createLucideSvg(paths) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < paths.length; i++) {
      var p = document.createElementNS(ns, 'path');
      p.setAttribute('d', paths[i]);
      svg.appendChild(p);
    }
    return svg;
  }

  function safeReadUrlParams() {
    try {
      return new URLSearchParams(window.location.search || '');
    } catch (e) {
      return null;
    }
  }

  function syncModeToUrl(mode) {
    try {
      if (!window.history || typeof window.history.replaceState !== 'function') return;
      var url = new URL(window.location.href);
      url.searchParams.set('stage-mode', mode);
      window.history.replaceState(null, '', url.toString());
    } catch (e) {
      /* URL sync optional */
    }
  }

  function ensureDomStructure(root) {
    var viewport = root.querySelector('.mxs-stage__viewport');
    var track = root.querySelector('.mxs-stage__track');
    var existingSlides = Array.prototype.slice.call(
      root.querySelectorAll('.mxs-stage__slide:not([data-mxs-clone="1"])')
    );

    if (!viewport) {
      viewport = document.createElement('div');
      viewport.className = 'mxs-stage__viewport';
      root.insertBefore(viewport, root.firstChild);
    }
    if (!track) {
      track = document.createElement('div');
      track.className = 'mxs-stage__track';
      viewport.appendChild(track);
    } else if (track.parentNode !== viewport) {
      viewport.appendChild(track);
    }

    for (var i = 0; i < existingSlides.length; i++) {
      if (existingSlides[i].parentNode !== track) {
        track.appendChild(existingSlides[i]);
      }
    }

    return {
      viewport: viewport,
      track: track,
      slides: existingSlides
    };
  }

  function buildControls(state) {
    var root = state.root;
    var slideCount = state.slides.length;

    if (slideCount > 1) {
      var prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'mxs-stage__nav mxs-stage__nav--prev';
      prevBtn.setAttribute('aria-label', 'Vorheriges Bild');
      prevBtn.appendChild(createLucideSvg(['m15 18-6-6 6-6']));
      prevBtn.addEventListener(
        'click',
        function () {
          stepSlide(state, -1);
        },
        { signal: state.rootAbort.signal }
      );
      root.appendChild(prevBtn);

      var nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'mxs-stage__nav mxs-stage__nav--next';
      nextBtn.setAttribute('aria-label', 'Nächstes Bild');
      nextBtn.appendChild(createLucideSvg(['m9 18 6-6-6-6']));
      nextBtn.addEventListener(
        'click',
        function () {
          stepSlide(state, 1);
        },
        { signal: state.rootAbort.signal }
      );
      root.appendChild(nextBtn);

      var dotsWrap = document.createElement('div');
      dotsWrap.className = 'mxs-stage__dots';
      dotsWrap.setAttribute('role', 'tablist');
      dotsWrap.setAttribute('aria-label', 'Bildauswahl');
      var dotButtons = [];
      for (var i = 0; i < slideCount; i++) {
        (function (idx) {
          var dot = document.createElement('button');
          dot.type = 'button';
          dot.className = 'mxs-stage__dot';
          dot.setAttribute('aria-label', 'Bild ' + (idx + 1) + ' von ' + slideCount);
          dot.setAttribute('aria-current', idx === state.activeIndex ? 'true' : 'false');
          dot.addEventListener(
            'click',
            function () {
              goToSlide(state, idx);
            },
            { signal: state.rootAbort.signal }
          );
          dotsWrap.appendChild(dot);
          dotButtons.push(dot);
        })(i);
      }
      root.appendChild(dotsWrap);
      state.prevBtn = prevBtn;
      state.nextBtn = nextBtn;
      state.dotsWrap = dotsWrap;
      state.dotButtons = dotButtons;
    }

    if (state.showSwitcher && slideCount > 1) {
      var switcher = document.createElement('div');
      switcher.className = 'mxs-stage__switcher';
      switcher.setAttribute('role', 'group');
      switcher.setAttribute('aria-label', 'Slider-Modus wählen');

      var modeButtons = [];
      for (var m = 0; m < MODE_DEFS.length; m++) {
        (function (def) {
          var btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'mxs-stage__mode-btn';
          btn.setAttribute('data-mxs-mode-target', def.id);
          btn.setAttribute('aria-label', def.title);
          btn.setAttribute('title', def.title);
          btn.setAttribute('aria-pressed', state.mode === def.id ? 'true' : 'false');

          var numSpan = document.createElement('span');
          numSpan.className = 'mxs-stage__mode-num';
          numSpan.textContent = def.num;

          var labelSpan = document.createElement('span');
          labelSpan.className = 'mxs-stage__mode-label';
          labelSpan.textContent = def.label;

          btn.appendChild(numSpan);
          btn.appendChild(labelSpan);
          btn.addEventListener(
            'click',
            function (e) {
              e.stopPropagation();
              setMode(root, def.id, { syncUrl: state.urlSync });
            },
            { signal: state.rootAbort.signal }
          );
          switcher.appendChild(btn);
          modeButtons.push(btn);
        })(MODE_DEFS[m]);
      }

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'mxs-stage__switcher-close';
      closeBtn.setAttribute('aria-label', 'Modus-Umschalter ausblenden');
      closeBtn.setAttribute('title', 'Umschalter ausblenden');
      var closeIcon = createLucideSvg(['M18 6 6 18', 'm6 6 12 12']);
      closeIcon.setAttribute('width', '14');
      closeIcon.setAttribute('height', '14');
      closeBtn.appendChild(closeIcon);
      closeBtn.addEventListener(
        'click',
        function (e) {
          e.stopPropagation();
          if (switcher.parentNode) {
            switcher.parentNode.removeChild(switcher);
          }
          root.classList.remove('mxs-stage--has-switcher');
          state.switcher = null;
          state.modeButtons = [];
          try {
            root.focus({ preventScroll: true });
          } catch (err) {
            root.focus();
          }
        },
        { signal: state.rootAbort.signal }
      );
      switcher.appendChild(closeBtn);
      root.appendChild(switcher);
      root.classList.add('mxs-stage--has-switcher');

      state.switcher = switcher;
      state.modeButtons = modeButtons;
    }
  }

  function updateDots(state) {
    if (!state.dotButtons) return;
    for (var i = 0; i < state.dotButtons.length; i++) {
      state.dotButtons[i].setAttribute('aria-current', i === state.activeIndex ? 'true' : 'false');
    }
  }

  function updateSwitcherState(state) {
    if (!state.modeButtons) return;
    for (var i = 0; i < state.modeButtons.length; i++) {
      var target = state.modeButtons[i].getAttribute('data-mxs-mode-target');
      state.modeButtons[i].setAttribute('aria-pressed', target === state.mode ? 'true' : 'false');
    }
  }

  function isPaused(state) {
    var rm = Boolean(reducedMotionQuery && reducedMotionQuery.matches);
    return (
      (state.pauseOnHover && state.isHovering) ||
      state.isFocusWithin ||
      document.hidden ||
      !state.isInView ||
      rm
    );
  }

  function teardownMode(state) {
    state.modeGen += 1;
    if (state.modeAbort) {
      state.modeAbort.abort();
      state.modeAbort = null;
    }
    if (state.timer) {
      clearInterval(state.timer);
      state.timer = null;
    }
    if (state.stackLeaveTimer) {
      clearTimeout(state.stackLeaveTimer);
      state.stackLeaveTimer = null;
    }
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    if (state.resizeObserver) {
      state.resizeObserver.disconnect();
      state.resizeObserver = null;
    }

    var clones = state.track.querySelectorAll('[data-mxs-clone="1"]');
    for (var c = 0; c < clones.length; c++) {
      if (clones[c].parentNode) {
        clones[c].parentNode.removeChild(clones[c]);
      }
    }

    state.track.style.transform = '';
    state.track.style.transition = '';

    for (var i = 0; i < state.slides.length; i++) {
      var slide = state.slides[i];
      slide.style.transform = '';
      slide.style.transition = '';
      slide.style.opacity = '';
      slide.style.zIndex = '';
      slide.removeAttribute('data-mxs-active');
      slide.removeAttribute('data-mxs-prev');
      slide.removeAttribute('data-mxs-stack-pos');
      slide.removeAttribute('data-mxs-stack-leaving');
      slide.removeAttribute('aria-hidden');
    }
  }

  function applySlideState(state, prevIndex) {
    var slides = state.slides;
    var count = slides.length;
    if (count === 0) return;

    if (state.mode === 'stage') {
      for (var i = 0; i < count; i++) {
        var isActive = i === state.activeIndex;
        var isPrev = typeof prevIndex === 'number' && i === prevIndex && prevIndex !== state.activeIndex;
        slides[i].setAttribute('data-mxs-active', isActive ? '1' : '0');
        slides[i].setAttribute('aria-hidden', isActive ? 'false' : 'true');
        if (isPrev) {
          slides[i].setAttribute('data-mxs-prev', '1');
        } else {
          slides[i].removeAttribute('data-mxs-prev');
        }
      }
    } else if (state.mode === 'cards') {
      for (var j = 0; j < count; j++) {
        slides[j].setAttribute('data-mxs-active', j === state.activeIndex ? '1' : '0');
        slides[j].removeAttribute('aria-hidden');
      }
      var activeSlide = slides[state.activeIndex];
      var trackStyle = window.getComputedStyle ? window.getComputedStyle(state.track) : null;
      var padLeft = trackStyle ? parseFloat(trackStyle.paddingLeft) || 0 : 14;
      var targetOffset = Math.max(0, activeSlide.offsetLeft - padLeft);
      var maxOffset = Math.max(0, state.track.scrollWidth - state.viewport.clientWidth);
      var clampedOffset = Math.min(targetOffset, maxOffset);
      state.track.style.transform = 'translate3d(' + (-clampedOffset) + 'px, 0, 0)';
    } else if (state.mode === 'stack') {
      if (state.stackLeaveTimer) {
        clearTimeout(state.stackLeaveTimer);
        state.stackLeaveTimer = null;
      }
      var gen = state.modeGen;
      for (var k = 0; k < count; k++) {
        slides[k].removeAttribute('data-mxs-stack-leaving');
        var rel = (k - state.activeIndex + count) % count;
        if (rel <= 2) {
          slides[k].setAttribute('data-mxs-stack-pos', String(rel));
          slides[k].setAttribute('aria-hidden', rel === 0 ? 'false' : 'true');
        } else {
          slides[k].removeAttribute('data-mxs-stack-pos');
          slides[k].setAttribute('aria-hidden', 'true');
        }
      }
      if (typeof prevIndex === 'number' && prevIndex !== state.activeIndex && count > 1) {
        slides[prevIndex].setAttribute('data-mxs-stack-leaving', '1');
        state.stackLeaveTimer = setTimeout(function () {
          if (gen !== state.modeGen) return;
          slides[prevIndex].removeAttribute('data-mxs-stack-leaving');
        }, 420);
      }
    }

    updateDots(state);
  }

  function goToSlide(state, index) {
    var count = state.slides.length;
    if (count < 2 || state.mode === 'marquee') return;
    var prevIndex = state.activeIndex;
    state.activeIndex = ((index % count) + count) % count;
    applySlideState(state, prevIndex);
  }

  function stepSlide(state, delta) {
    goToSlide(state, state.activeIndex + delta);
  }

  function startAutoAdvance(state) {
    if (state.slides.length < 2) return;
    var gen = state.modeGen;
    state.timer = setInterval(function () {
      if (gen !== state.modeGen) return;
      if (isPaused(state)) return;
      stepSlide(state, 1);
    }, state.interval);
  }

  function setupMarquee(state) {
    var slides = state.slides;
    var count = slides.length;
    if (count < 2) return;

    var gen = state.modeGen;
    var frag = document.createDocumentFragment();
    var firstClone = null;

    for (var i = 0; i < count; i++) {
      (function (origSlide) {
        var clone = origSlide.cloneNode(true);
        clone.setAttribute('data-mxs-clone', '1');
        clone.setAttribute('aria-hidden', 'true');
        var origImg = origSlide.querySelector('img');
        var cloneImg = clone.querySelector('img');
        if (cloneImg) {
          cloneImg.removeAttribute('data-slot');
          cloneImg.removeAttribute('fetchpriority');
          cloneImg.setAttribute('loading', 'eager');
          cloneImg.setAttribute('data-no-lightbox', '1');
          cloneImg.addEventListener(
            'click',
            function (e) {
              e.preventDefault();
              e.stopPropagation();
              if (!state.suppressClick && origImg) {
                origImg.click();
              }
            },
            { signal: state.modeAbort.signal }
          );
        }
        if (!firstClone) firstClone = clone;
        frag.appendChild(clone);
      })(slides[i]);
    }
    state.track.appendChild(frag);

    var halfWidth = 0;
    var offset = 0;
    var lastTs = null;

    function measure() {
      var firstOrig = slides[0];
      if (!firstOrig || !firstClone) {
        halfWidth = 0;
        return;
      }
      var delta = firstClone.offsetLeft - firstOrig.offsetLeft;
      halfWidth = delta > 0 ? delta : 0;
      if (halfWidth > 0 && offset === 0 && state.direction === 'right') {
        offset = halfWidth;
      }
    }

    measure();
    if (window.ResizeObserver) {
      state.resizeObserver = new window.ResizeObserver(function () {
        if (gen !== state.modeGen) return;
        measure();
      });
      state.resizeObserver.observe(state.viewport);
      if (slides[0]) state.resizeObserver.observe(slides[0]);
    }

    function tick(ts) {
      if (gen !== state.modeGen) return;
      if (!halfWidth || halfWidth <= 0) {
        measure();
        lastTs = ts;
        state.rafId = requestAnimationFrame(tick);
        return;
      }
      if (isPaused(state)) {
        lastTs = null;
        state.rafId = requestAnimationFrame(tick);
        return;
      }
      if (lastTs === null) {
        lastTs = ts;
      }
      var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
      lastTs = ts;

      if (state.direction === 'right') {
        offset = ((offset - MARQUEE_SPEED_PX_PER_SEC * dt) % halfWidth + halfWidth) % halfWidth;
      } else {
        offset = (offset + MARQUEE_SPEED_PX_PER_SEC * dt) % halfWidth;
      }
      state.track.style.transform = 'translate3d(' + (-offset) + 'px, 0, 0)';
      state.rafId = requestAnimationFrame(tick);
    }

    state.rafId = requestAnimationFrame(tick);
  }

  function activateMode(state) {
    teardownMode(state);
    state.modeAbort = new AbortController();
    state.root.setAttribute('data-mxs-active-mode', state.mode);
    updateSwitcherState(state);

    if (state.slides.length <= 1) {
      if (state.slides[0]) {
        state.slides[0].setAttribute('data-mxs-active', '1');
        state.slides[0].setAttribute('aria-hidden', 'false');
      }
      return;
    }

    if (state.mode === 'marquee') {
      setupMarquee(state);
      return;
    }

    applySlideState(state, null);
    startAutoAdvance(state);

    if (state.mode === 'cards' && window.ResizeObserver) {
      var gen = state.modeGen;
      state.resizeObserver = new window.ResizeObserver(function () {
        if (gen !== state.modeGen) return;
        applySlideState(state, null);
      });
      state.resizeObserver.observe(state.viewport);
    }
  }

  function attachRootListeners(state) {
    var root = state.root;
    var viewport = state.viewport;
    var sig = state.rootAbort.signal;

    viewport.addEventListener(
      'mouseenter',
      function () {
        state.isHovering = true;
      },
      { signal: sig }
    );
    viewport.addEventListener(
      'mouseleave',
      function () {
        state.isHovering = false;
      },
      { signal: sig }
    );
    root.addEventListener(
      'focusin',
      function (e) {
        try {
          state.isFocusWithin = Boolean(e.target && e.target.matches && e.target.matches(':focus-visible'));
        } catch (err) {
          state.isFocusWithin = false;
        }
      },
      { signal: sig }
    );
    root.addEventListener(
      'focusout',
      function (e) {
        if (!e.relatedTarget || !root.contains(e.relatedTarget)) {
          state.isFocusWithin = false;
        }
      },
      { signal: sig }
    );
    root.addEventListener(
      'keydown',
      function (e) {
        if (state.mode === 'marquee' || state.slides.length < 2) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          stepSlide(state, -1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          stepSlide(state, 1);
        }
      },
      { signal: sig }
    );

    if (window.IntersectionObserver) {
      state.intersectionObserver = new window.IntersectionObserver(
        function (entries) {
          if (entries && entries[0]) {
            state.isInView = entries[0].isIntersecting;
          }
        },
        { threshold: 0.05 }
      );
      state.intersectionObserver.observe(root);
    }

    var drag = { active: false, captured: false, startX: 0, startY: 0, pointerId: null };

    viewport.addEventListener(
      'pointerdown',
      function (e) {
        if (e.button && e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest('button')) return;
        drag.active = true;
        drag.captured = false;
        drag.startX = e.clientX;
        drag.startY = e.clientY;
        drag.pointerId = e.pointerId;
      },
      { signal: sig }
    );

    viewport.addEventListener(
      'pointermove',
      function (e) {
        if (!drag.active || e.pointerId !== drag.pointerId) return;
        var dx = e.clientX - drag.startX;
        var dy = e.clientY - drag.startY;
        if (!drag.captured && Math.hypot(dx, dy) > 4 && Math.abs(dx) > Math.abs(dy)) {
          drag.captured = true;
          try {
            viewport.setPointerCapture(e.pointerId);
          } catch (err) {
            /* optional */
          }
        }
      },
      { signal: sig }
    );

    function finishPointer(e) {
      if (!drag.active || e.pointerId !== drag.pointerId) return;
      var dx = e.clientX - drag.startX;
      var dy = e.clientY - drag.startY;
      var dist = Math.hypot(dx, dy);
      var wasCaptured = drag.captured;

      drag.active = false;
      drag.captured = false;
      drag.pointerId = null;

      if (wasCaptured) {
        try {
          viewport.releasePointerCapture(e.pointerId);
        } catch (err) {
          /* optional */
        }
      }

      if (dist > 8) {
        state.suppressClick = true;
        setTimeout(function () {
          state.suppressClick = false;
        }, 0);
      }

      if (e.type === 'pointerup' && state.mode !== 'marquee' && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        stepSlide(state, dx < 0 ? 1 : -1);
      }
    }

    viewport.addEventListener('pointerup', finishPointer, { signal: sig });
    viewport.addEventListener('pointercancel', finishPointer, { signal: sig });

    viewport.addEventListener(
      'click',
      function (e) {
        if (state.suppressClick) {
          e.preventDefault();
          e.stopImmediatePropagation();
          state.suppressClick = false;
        }
      },
      { capture: true, signal: sig }
    );
  }

  function setMode(root, nextMode, opts) {
    if (!root || !root._mxsStage) return false;
    if (!ALLOWED_MODES.has(nextMode)) return false;
    var state = root._mxsStage;
    state.mode = nextMode;
    activateMode(state);
    if (opts && opts.syncUrl) {
      syncModeToUrl(nextMode);
    }
    return true;
  }

  function destroy(root) {
    if (!root || !root._mxsStage) return;
    var state = root._mxsStage;
    teardownMode(state);
    if (state.intersectionObserver) {
      state.intersectionObserver.disconnect();
      state.intersectionObserver = null;
    }
    if (state.rootAbort) {
      state.rootAbort.abort();
      state.rootAbort = null;
    }
    var toRemove = [state.prevBtn, state.nextBtn, state.dotsWrap, state.switcher];
    for (var i = 0; i < toRemove.length; i++) {
      if (toRemove[i] && toRemove[i].parentNode) {
        toRemove[i].parentNode.removeChild(toRemove[i]);
      }
    }
    if (urlSyncOwner === root) urlSyncOwner = null;
    root.classList.remove('mxs-stage--has-switcher');
    root.removeAttribute('data-mxs-active-mode');
    delete root._mxsStage;
  }

  function init(root) {
    if (!root) return null;
    if (root._mxsStage) {
      destroy(root);
    }

    var dom = ensureDomStructure(root);
    if (dom.slides.length === 0) return null;

    var allowUrlSyncAttr = root.getAttribute('data-mxs-url-sync');
    var shouldUseUrl = allowUrlSyncAttr === 'true' || (allowUrlSyncAttr !== 'false' && (!urlSyncOwner || urlSyncOwner === root));
    if (shouldUseUrl && !urlSyncOwner) {
      urlSyncOwner = root;
    }

    var defaultMode = root.getAttribute('data-mxs-stage') || 'stage';
    if (!ALLOWED_MODES.has(defaultMode)) defaultMode = 'stage';

    var showSwitcher = root.getAttribute('data-mxs-switcher') === 'true';
    var params = shouldUseUrl ? safeReadUrlParams() : null;
    if (params) {
      var qMode = params.get('stage-mode');
      if (qMode && ALLOWED_MODES.has(qMode)) {
        defaultMode = qMode;
      }
      var qUi = params.get('stage-ui');
      if (qUi === '1') showSwitcher = true;
      else if (qUi === '0') showSwitcher = false;
    }

    var interval = clampInterval(root.getAttribute('data-mxs-interval'));
    root.style.setProperty('--mxs-stage-interval', interval + 'ms');
    if (!root.hasAttribute('tabindex')) {
      root.setAttribute('tabindex', '-1');
    }

    var state = {
      root: root,
      viewport: dom.viewport,
      track: dom.track,
      slides: dom.slides,
      mode: defaultMode,
      activeIndex: 0,
      interval: interval,
      direction: root.getAttribute('data-mxs-direction') === 'right' ? 'right' : 'left',
      pauseOnHover: root.getAttribute('data-mxs-pause-hover') !== 'false',
      showSwitcher: showSwitcher,
      urlSync: shouldUseUrl,
      isHovering: false,
      isFocusWithin: false,
      isInView: true,
      suppressClick: false,
      modeGen: 0,
      modeAbort: null,
      rootAbort: new AbortController(),
      timer: null,
      stackLeaveTimer: null,
      rafId: null,
      resizeObserver: null,
      intersectionObserver: null,
      prevBtn: null,
      nextBtn: null,
      dotsWrap: null,
      dotButtons: [],
      switcher: null,
      modeButtons: []
    };

    root._mxsStage = state;
    buildControls(state);
    attachRootListeners(state);
    activateMode(state);
    return state;
  }

  function initAll() {
    var nodes = document.querySelectorAll('[data-mxs-stage]');
    for (var i = 0; i < nodes.length; i++) {
      init(nodes[i]);
    }
  }

  window.MXSStage = {
    init: init,
    initAll: initAll,
    setMode: setMode,
    destroy: destroy
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAll);
  } else {
    initAll();
  }
})(window, document);
