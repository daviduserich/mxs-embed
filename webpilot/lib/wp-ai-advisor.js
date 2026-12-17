/* FastSite KI-Berater Inline-Widget (Vanilla ES2020, Safari-sicher, 0 Lookbehinds, 100 % ss) */
(function () {
  'use strict';

  var MAX_RECORD_MS = 45000;
  var MAX_AUDIO_BYTES = 1800000;
  var MAX_TEXT_CHARS = 1000;

  function safeSessionGet(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function safeSessionSet(key, val) {
    try {
      window.sessionStorage.setItem(key, val);
    } catch (e) {
      // ignore Safari Private Mode quota/security errors
    }
  }

  function safeSessionRemove(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch (e) {
      // ignore
    }
  }

  function isSafeHref(url) {
    var s = String(url || '').trim();
    if (!s || s.indexOf('//') === 0) return false;
    return s.charAt(0) === '/' || s.indexOf('https://') === 0;
  }

  function createSvgIcon(kind) {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    if (kind === 'mic') {
      var p1 = document.createElementNS(ns, 'path');
      p1.setAttribute('d', 'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z');
      var p2 = document.createElementNS(ns, 'path');
      p2.setAttribute('d', 'M19 10v2a7 7 0 0 1-14 0v-2');
      var p3 = document.createElementNS(ns, 'line');
      p3.setAttribute('x1', '12');
      p3.setAttribute('x2', '12');
      p3.setAttribute('y1', '19');
      p3.setAttribute('y2', '22');
      svg.appendChild(p1);
      svg.appendChild(p2);
      svg.appendChild(p3);
    } else if (kind === 'stop') {
      var r = document.createElementNS(ns, 'rect');
      r.setAttribute('x', '6');
      r.setAttribute('y', '6');
      r.setAttribute('width', '12');
      r.setAttribute('height', '12');
      r.setAttribute('rx', '2');
      svg.appendChild(r);
    } else {
      var ps = document.createElementNS(ns, 'path');
      ps.setAttribute('d', 'M5 12h14');
      var pa = document.createElementNS(ns, 'path');
      pa.setAttribute('d', 'm12 5 7 7-7 7');
      svg.appendChild(ps);
      svg.appendChild(pa);
    }
    return svg;
  }

  function pickAudioMime() {
    if (typeof window.MediaRecorder === 'undefined' || typeof window.MediaRecorder.isTypeSupported !== 'function') {
      return '';
    }
    var candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
    for (var i = 0; i < candidates.length; i += 1) {
      if (window.MediaRecorder.isTypeSupported(candidates[i])) {
        return candidates[i];
      }
    }
    return '';
  }

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onloadend = function () {
        var res = String(reader.result || '');
        var idx = res.indexOf(',');
        resolve(idx >= 0 ? res.slice(idx + 1) : res);
      };
      reader.onerror = function () {
        reject(new Error('READ_FAILED'));
      };
      reader.readAsDataURL(blob);
    });
  }

  function measureContentHeight(rootEl) {
    if (!rootEl) return 420;
    var rect = rootEl.getBoundingClientRect();
    return Math.max(320, Math.ceil(rect.height + 24));
  }

  function initWidget(container) {
    if (!container || container.getAttribute('data-wp-adv-ready') === '1') return;
    container.setAttribute('data-wp-adv-ready', '1');

    var slug = (container.getAttribute('data-wp-ai-advisor') || 'bucher-holzbau').trim().toLowerCase();
    var apiBase = (container.getAttribute('data-wp-ai-api') || 'https://vorschau.fastsite.ch/api/site-assistant').trim();
    var isEmbed = container.getAttribute('data-wp-ai-embed') === '1';
    var storageKey = 'wp_ai_advisor_v1_' + slug;

    var bootstrap = null;
    var bootEl = document.getElementById('wp-ai-advisor-bootstrap');
    if (bootEl) {
      try {
        bootstrap = JSON.parse(bootEl.textContent || '{}');
      } catch (e) {
        bootstrap = null;
      }
    }

    var state = {
      slug: slug,
      displayName: (bootstrap && bootstrap.display_name) || 'Digitaler Fachberater',
      subtitle: (bootstrap && bootstrap.subtitle) || 'Fragen Sie per Text oder Mikrofon (auch Schweizerdeutsch)',
      welcomeText: (bootstrap && bootstrap.welcome_text) || 'Grüezi! Wie kann ich Ihnen heute weiterhelfen?',
      starterChips: (bootstrap && Array.isArray(bootstrap.starter_chips) && bootstrap.starter_chips.length > 0)
        ? bootstrap.starter_chips
        : [
            'Was kostet eine Dachsanierung im Aargau?',
            'Wie läuft eine Holz-Aufstockung ab?',
            'Wer ist zuständig für Photovoltaik & Indach?',
            'Welche Fördergelder gibt es für Wärmedämmung?'
          ],
      token: (bootstrap && bootstrap.token) || '',
      messages: [],
      showLeadBox: false,
      leadSent: false,
      isSending: false,
      isRecording: false,
      isSubmittingLead: false,
      currentGen: 0,
      abortCtrl: null,
      mediaRecorder: null,
      mediaStream: null,
      recordChunks: [],
      recordTimer: null,
      recordClock: null,
      recordStartedAt: 0,
      audioCtx: null,
      meterRaf: null
    };

    // Restore sessionStorage history
    var saved = safeSessionGet(storageKey);
    if (saved) {
      try {
        var parsedSaved = JSON.parse(saved);
        if (Array.isArray(parsedSaved) && parsedSaved.length > 0) {
          state.messages = parsedSaved.slice(-16);
        }
      } catch (e) {
        // ignore corrupt state
      }
    }

    // Build DOM skeleton
    var root = document.createElement('div');
    root.className = 'wp-adv';

    var head = document.createElement('div');
    head.className = 'wp-adv-head';
    var headLeft = document.createElement('div');
    headLeft.className = 'wp-adv-head-left';
    var titleEl = document.createElement('h3');
    titleEl.className = 'wp-adv-title';
    titleEl.textContent = state.displayName + ' – KI-Berater';
    var subEl = document.createElement('p');
    subEl.className = 'wp-adv-sub';
    subEl.textContent = state.subtitle;
    headLeft.appendChild(titleEl);
    headLeft.appendChild(subEl);

    var headActions = document.createElement('div');
    headActions.className = 'wp-adv-head-actions';
    var badgeEl = document.createElement('span');
    badgeEl.className = 'wp-adv-badge';
    badgeEl.textContent = 'Live-Berater';
    var resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'wp-adv-reset-btn';
    resetBtn.textContent = 'Neues Gespräch';
    headActions.appendChild(badgeEl);
    headActions.appendChild(resetBtn);
    head.appendChild(headLeft);
    head.appendChild(headActions);

    var bodyEl = document.createElement('div');
    bodyEl.className = 'wp-adv-body';

    var messagesEl = document.createElement('div');
    messagesEl.className = 'wp-adv-messages';
    messagesEl.setAttribute('aria-live', 'polite');

    var chipsEl = document.createElement('div');
    chipsEl.className = 'wp-adv-chips';

    bodyEl.appendChild(messagesEl);
    bodyEl.appendChild(chipsEl);

    var contextTrayEl = document.createElement('div');
    contextTrayEl.className = 'wp-adv-context-tray';
    contextTrayEl.hidden = true;
    var contextGridEl = document.createElement('div');
    contextGridEl.className = 'wp-adv-context-grid';
    var contextActionsEl = document.createElement('div');
    contextActionsEl.className = 'wp-adv-context-actions';
    var leadSlotEl = document.createElement('div');
    contextTrayEl.appendChild(contextGridEl);
    contextTrayEl.appendChild(contextActionsEl);
    contextTrayEl.appendChild(leadSlotEl);

    var formEl = document.createElement('form');
    formEl.className = 'wp-adv-form';
    formEl.setAttribute('novalidate', 'novalidate');

    var inputEl = document.createElement('textarea');
    inputEl.rows = 1;
    inputEl.className = 'wp-adv-textarea';
    inputEl.maxLength = MAX_TEXT_CHARS;
    inputEl.placeholder = 'Ihre Frage schreiben oder per Mikrofon sprechen...';
    inputEl.setAttribute('aria-label', 'Ihre Frage an den KI-Berater');

    var supportsVoice = Boolean(
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      typeof window.MediaRecorder !== 'undefined'
    );

    var actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = 'wp-adv-btn wp-adv-btn-primary';

    formEl.appendChild(inputEl);
    formEl.appendChild(actionBtn);

    var statusEl = document.createElement('div');
    statusEl.className = 'wp-adv-status';
    statusEl.setAttribute('role', 'status');

    root.appendChild(head);
    root.appendChild(bodyEl);
    root.appendChild(formEl);
    root.appendChild(statusEl);
    root.appendChild(contextTrayEl);
    container.textContent = '';
    container.appendChild(root);

    function notifyResize() {
      if (!isEmbed || window.parent === window) return;
      try {
        window.parent.postMessage({
          type: 'wp-ai-advisor-resize',
          slug: state.slug,
          height: measureContentHeight(root)
        }, '*');
      } catch (e) {
        // ignore
      }
    }

    function autoGrowInput() {
      inputEl.style.height = 'auto';
      var nextH = Math.min(140, Math.max(44, inputEl.scrollHeight));
      inputEl.style.height = nextH + 'px';
      notifyResize();
    }

    function formatElapsed(ms) {
      var secs = Math.max(0, Math.floor(ms / 1000));
      var mins = Math.floor(secs / 60);
      var rem = secs % 60;
      return mins + ':' + (rem < 10 ? '0' + rem : String(rem));
    }

    function setStatus(text, isError, opts) {
      statusEl.textContent = '';
      statusEl.className = isError ? 'wp-adv-status is-error' : 'wp-adv-status';
      if (text) {
        if (opts && opts.pulse) {
          var dot = document.createElement('span');
          dot.className = 'wp-adv-pulse-dot';
          dot.setAttribute('aria-hidden', 'true');
          statusEl.appendChild(dot);
        }
        var span = document.createElement('span');
        span.textContent = text;
        statusEl.appendChild(span);
      }
      notifyResize();
    }

    function updateControls() {
      var hasText = inputEl.value.trim().length > 0;
      inputEl.disabled = state.isSending;
      actionBtn.textContent = '';

      if (state.isRecording) {
        actionBtn.className = 'wp-adv-btn is-recording';
        actionBtn.disabled = state.isSending;
        actionBtn.setAttribute('aria-label', 'Fertig gesprochen? Frage absenden');
        actionBtn.title = 'Fertig gesprochen? Zum Absenden klicken';
        actionBtn.appendChild(createSvgIcon('stop'));
        var stopLbl = document.createElement('span');
        stopLbl.textContent = 'Frage absenden';
        actionBtn.appendChild(stopLbl);
      } else if (hasText) {
        actionBtn.className = 'wp-adv-btn wp-adv-btn-primary';
        actionBtn.disabled = state.isSending;
        actionBtn.setAttribute('aria-label', 'Frage absenden');
        actionBtn.title = 'Frage absenden';
        var askLbl = document.createElement('span');
        askLbl.textContent = 'Fragen';
        actionBtn.appendChild(askLbl);
        actionBtn.appendChild(createSvgIcon('send'));
      } else if (supportsVoice) {
        actionBtn.className = 'wp-adv-btn wp-adv-btn-primary';
        actionBtn.disabled = state.isSending;
        actionBtn.setAttribute('aria-label', 'Per Mikrofon sprechen');
        actionBtn.title = 'Per Mikrofon fragen (auch Schweizerdeutsch)';
        actionBtn.appendChild(createSvgIcon('mic'));
        var speakLbl = document.createElement('span');
        speakLbl.textContent = 'Sprechen';
        actionBtn.appendChild(speakLbl);
      } else {
        actionBtn.className = 'wp-adv-btn wp-adv-btn-primary';
        actionBtn.disabled = true;
        actionBtn.setAttribute('aria-label', 'Frage absenden');
        actionBtn.title = 'Frage eintippen';
        var fallbackLbl = document.createElement('span');
        fallbackLbl.textContent = 'Fragen';
        actionBtn.appendChild(fallbackLbl);
        actionBtn.appendChild(createSvgIcon('send'));
      }
    }

    function saveHistory() {
      safeSessionSet(storageKey, JSON.stringify(state.messages.slice(-16)));
    }

    function renderLeadBox() {
      leadSlotEl.textContent = '';
      if (!state.showLeadBox) return;

      var box = document.createElement('div');
      box.className = 'wp-adv-lead-box';

      var leadHead = document.createElement('div');
      leadHead.className = 'wp-adv-lead-head';
      var h = document.createElement('h4');
      h.className = 'wp-adv-lead-title';
      h.textContent = 'Kurzen Rückruf anfragen';
      var closeLeadBtn = document.createElement('button');
      closeLeadBtn.type = 'button';
      closeLeadBtn.className = 'wp-adv-lead-close';
      closeLeadBtn.textContent = 'Weiterfragen';
      closeLeadBtn.addEventListener('click', function () {
        state.showLeadBox = false;
        renderLeadBox();
        try { inputEl.focus(); } catch (e) {}
      });
      leadHead.appendChild(h);
      leadHead.appendChild(closeLeadBtn);

      var p = document.createElement('p');
      p.className = 'wp-adv-lead-desc';
      p.textContent = 'Hinterlassen Sie kurz Ihren Namen und Ihre Telefonnummer oder E-Mail. Wir senden Ihre bisherigen Gesprächspunkte direkt mit, damit Sie nichts doppelt erklären müssen.';

      box.appendChild(leadHead);
      box.appendChild(p);

      if (state.leadSent) {
        var done = document.createElement('p');
        done.className = 'wp-adv-card-title';
        done.textContent = state.leadSent;
        box.appendChild(done);
        leadSlotEl.appendChild(box);
        notifyResize();
        return;
      }

      var leadForm = document.createElement('form');
      leadForm.style.display = 'flex';
      leadForm.style.flexDirection = 'column';
      leadForm.style.gap = '10px';

      var grid = document.createElement('div');
      grid.className = 'wp-adv-lead-grid';

      var nameInp = document.createElement('input');
      nameInp.type = 'text';
      nameInp.className = 'wp-adv-input';
      nameInp.placeholder = 'Ihr Name';
      nameInp.required = true;
      nameInp.maxLength = 100;

      var contactInp = document.createElement('input');
      contactInp.type = 'text';
      contactInp.className = 'wp-adv-input';
      contactInp.placeholder = 'Telefon oder E-Mail';
      contactInp.required = true;
      contactInp.maxLength = 120;

      var hpInp = document.createElement('input');
      hpInp.type = 'text';
      hpInp.className = 'wp-adv-hp';
      hpInp.tabIndex = -1;
      hpInp.autocomplete = 'off';
      hpInp.setAttribute('aria-hidden', 'true');

      grid.appendChild(nameInp);
      grid.appendChild(contactInp);
      leadForm.appendChild(grid);
      leadForm.appendChild(hpInp);

      var submitLeadBtn = document.createElement('button');
      submitLeadBtn.type = 'submit';
      submitLeadBtn.className = 'wp-adv-btn wp-adv-btn-primary';
      submitLeadBtn.textContent = 'Rückruf mit Zusammenfassung anfragen';
      leadForm.appendChild(submitLeadBtn);

      leadForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (state.isSubmittingLead) return;
        var nm = nameInp.value.trim();
        var ct = contactInp.value.trim();
        if (nm.length < 2 || ct.length < 5) {
          setStatus('Bitte geben Sie Ihren Namen und eine Telefonnummer oder E-Mail-Adresse an.', true);
          return;
        }
        state.isSubmittingLead = true;
        submitLeadBtn.disabled = true;
        setStatus('Rückruf-Anfrage wird übermittelt...', false);

        var summaryPoints = state.messages
          .filter(function (m) { return m.role === 'user'; })
          .slice(-3)
          .map(function (m) { return m.text.slice(0, 200); });

        var idempKey = 'lead_' + state.slug + '_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);

        ensureToken().then(function (tok) {
          return fetch(apiBase + '?slug=' + encodeURIComponent(state.slug), {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Advisor-Token': tok
            },
            body: JSON.stringify({
              mode: 'lead',
              slug: state.slug,
              name: nm,
              contact: ct,
              website_hp: hpInp.value,
              summary_points: summaryPoints,
              idempotency_key: idempKey
            })
          });
        }).then(function (res) {
          return res.json().then(function (data) { return { ok: res.ok, data: data }; });
        }).then(function (out) {
          if (out.ok && out.data && out.data.ok) {
            state.leadSent = out.data.message || 'Vielen Dank! Ihre Rückruf-Anfrage wurde übermittelt.';
            setStatus('', false);
            renderLeadBox();
          } else {
            setStatus((out.data && out.data.message) || 'Übermittlung fehlgeschlagen. Bitte versuchen Sie es noch einmal.', true);
          }
        }).catch(function () {
          setStatus('Verbindungsfehler beim Senden der Rückruf-Anfrage.', true);
        }).finally(function () {
          state.isSubmittingLead = false;
          submitLeadBtn.disabled = false;
        });
      });

      box.appendChild(leadForm);
      leadSlotEl.appendChild(box);
      notifyResize();
    }

    function renderMessages() {
      messagesEl.textContent = '';

      // Welcome message
      var welcomeWrap = document.createElement('div');
      welcomeWrap.className = 'wp-adv-msg wp-adv-msg-model';
      var welcomeBubble = document.createElement('div');
      welcomeBubble.className = 'wp-adv-bubble';
      welcomeBubble.textContent = state.welcomeText;
      welcomeWrap.appendChild(welcomeBubble);
      messagesEl.appendChild(welcomeWrap);

      for (var i = 0; i < state.messages.length; i += 1) {
        var m = state.messages[i];
        var wrap = document.createElement('div');
        wrap.className = 'wp-adv-msg ' + (m.role === 'user' ? 'wp-adv-msg-user' : 'wp-adv-msg-model');

        var bubble = document.createElement('div');
        bubble.className = 'wp-adv-bubble';
        bubble.textContent = m.text;
        wrap.appendChild(bubble);

        messagesEl.appendChild(wrap);
      }

      // Starter chips only when no conversation yet
      chipsEl.textContent = '';
      if (state.messages.length === 0) {
        chipsEl.style.display = 'grid';
        for (var c = 0; c < state.starterChips.length; c += 1) {
          var chipText = state.starterChips[c];
          var cBtn = document.createElement('button');
          cBtn.type = 'button';
          cBtn.className = 'wp-adv-chip';
          cBtn.textContent = chipText;
          cBtn.addEventListener('click', function (q) {
            return function () {
              sendQuestion(q);
            };
          }(chipText));
          chipsEl.appendChild(cBtn);
        }
      } else {
        chipsEl.style.display = 'none';
      }

      var lastModelMsg = null;
      for (var lm = state.messages.length - 1; lm >= 0; lm -= 1) {
        if (state.messages[lm].role === 'model') {
          lastModelMsg = state.messages[lm];
          break;
        }
      }
      inputEl.placeholder = lastModelMsg
        ? 'Nachfrage stellen oder per Mikrofon sprechen…'
        : 'Ihre Frage schreiben oder per Mikrofon sprechen...';

      // Zone 2: Kontext-Leiste unterhalb des Eingabefelds
      contextGridEl.textContent = '';
      contextActionsEl.textContent = '';
      if (!lastModelMsg) {
        contextTrayEl.hidden = true;
      } else {
        contextTrayEl.hidden = false;
        var rich = lastModelMsg.rich || {};
        var cardCount = 0;

        if (rich.kontakt && rich.kontakt.name) {
          var kCard = document.createElement('div');
          kCard.className = 'wp-adv-card';
          var kLbl = document.createElement('div');
          kLbl.className = 'wp-adv-card-label';
          kLbl.textContent = 'Zuständige Fachperson';
          var kTitle = document.createElement('div');
          kTitle.className = 'wp-adv-card-title';
          kTitle.textContent = rich.kontakt.name + (rich.kontakt.role ? ' · ' + rich.kontakt.role : '');
          var kMeta = document.createElement('div');
          kMeta.className = 'wp-adv-card-meta';
          kMeta.textContent = [rich.kontakt.phone, rich.kontakt.email].filter(Boolean).join(' · ');
          if (rich.kontakt.photo && isSafeHref(rich.kontakt.photo)) {
            var kRow = document.createElement('div');
            kRow.className = 'wp-adv-contact-row';
            var kImg = document.createElement('img');
            kImg.className = 'wp-adv-avatar';
            kImg.src = rich.kontakt.photo;
            kImg.width = 52;
            kImg.height = 52;
            kImg.loading = 'lazy';
            kImg.alt = 'Porträt ' + rich.kontakt.name;
            var kTxt = document.createElement('div');
            kTxt.className = 'wp-adv-contact-text';
            kTxt.appendChild(kLbl);
            kTxt.appendChild(kTitle);
            if (kMeta.textContent) kTxt.appendChild(kMeta);
            kRow.appendChild(kImg);
            kRow.appendChild(kTxt);
            kCard.appendChild(kRow);
          } else {
            kCard.appendChild(kLbl);
            kCard.appendChild(kTitle);
            if (kMeta.textContent) kCard.appendChild(kMeta);
          }
          contextGridEl.appendChild(kCard);
          cardCount += 1;
        }

        if (Array.isArray(rich.referenzen) && rich.referenzen.length > 0) {
          var ref = rich.referenzen[0];
          var rCard = document.createElement('div');
          rCard.className = 'wp-adv-card';
          var rLbl = document.createElement('div');
          rLbl.className = 'wp-adv-card-label';
          rLbl.textContent = 'Passende Referenz';
          var rTitle = document.createElement('div');
          rTitle.className = 'wp-adv-card-title';
          rTitle.textContent = ref.title;
          var rDetail = document.createElement('div');
          rDetail.className = 'wp-adv-card-meta';
          rDetail.textContent = ref.detail || '';
          rCard.appendChild(rLbl);
          rCard.appendChild(rTitle);
          if (rDetail.textContent) rCard.appendChild(rDetail);
          contextGridEl.appendChild(rCard);
          cardCount += 1;
        }

        contextGridEl.style.display = cardCount > 0 ? 'grid' : 'none';
        contextGridEl.className = cardCount === 1 ? 'wp-adv-context-grid is-single' : 'wp-adv-context-grid';

        var linksRow = document.createElement('div');
        linksRow.className = 'wp-adv-links';
        if (Array.isArray(rich.links)) {
          for (var l = 0; l < rich.links.length; l += 1) {
            var lnk = rich.links[l];
            if (!isSafeHref(lnk.url)) continue;
            var a = document.createElement('a');
            a.className = 'wp-adv-link';
            a.href = lnk.url;
            a.textContent = lnk.label;
            if (isEmbed) a.target = '_top';
            linksRow.appendChild(a);
          }
        }
        if (linksRow.childNodes.length > 0) {
          contextActionsEl.appendChild(linksRow);
        }

        var fbRow = document.createElement('div');
        fbRow.className = 'wp-adv-feedback';
        var fbGood = document.createElement('button');
        fbGood.type = 'button';
        fbGood.className = 'wp-adv-fb-btn';
        fbGood.textContent = 'Hilfreich';
        fbGood.addEventListener('click', function () {
          fbGood.classList.add('is-active');
          fbGood.textContent = 'Danke für Ihre Rückmeldung';
        });
        var fbCall = document.createElement('button');
        fbCall.type = 'button';
        fbCall.className = 'wp-adv-fb-btn';
        fbCall.textContent = 'Kurz telefonieren';
        fbCall.addEventListener('click', function () {
          state.showLeadBox = true;
          renderLeadBox();
        });
        fbRow.appendChild(fbGood);
        fbRow.appendChild(fbCall);
        contextActionsEl.appendChild(fbRow);
      }

      renderLeadBox();
      messagesEl.scrollTop = messagesEl.scrollHeight;
      notifyResize();
    }

    function ensureToken() {
      if (state.token) return Promise.resolve(state.token);
      return fetch(apiBase + '?mode=init&slug=' + encodeURIComponent(state.slug), {
        method: 'GET'
      }).then(function (res) {
        if (!res.ok) throw new Error('INIT_FAILED');
        return res.json();
      }).then(function (data) {
        if (data && data.ok) {
          state.token = data.token || '';
          if (data.display_name) {
            state.displayName = data.display_name;
            titleEl.textContent = state.displayName + ' – KI-Berater';
          }
          if (data.subtitle) {
            state.subtitle = data.subtitle;
            subEl.textContent = state.subtitle;
          }
          if (data.welcome_text) {
            state.welcomeText = data.welcome_text;
          }
          if (Array.isArray(data.starter_chips) && data.starter_chips.length > 0) {
            state.starterChips = data.starter_chips;
          }
          renderMessages();
        }
        return state.token;
      });
    }

    function sendQuestion(rawText) {
      var text = String(rawText || '').trim().slice(0, MAX_TEXT_CHARS);
      if (!text || state.isSending) return;

      state.isSending = true;
      var myGen = state.currentGen;
      if (state.abortCtrl) {
        try { state.abortCtrl.abort(); } catch (e) {}
      }
      state.abortCtrl = new AbortController();

      state.messages.push({ role: 'user', text: text });
      saveHistory();
      inputEl.value = '';
      autoGrowInput();
      renderMessages();
      updateControls();
      setStatus('Fachberater prüft die Wissensbasis...', false);

      var apiMessages = state.messages.slice(-16).map(function (m) {
        return { role: m.role, text: m.text };
      });

      ensureToken().then(function (tok) {
        return fetch(apiBase + '?slug=' + encodeURIComponent(state.slug), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Advisor-Token': tok
          },
          body: JSON.stringify({
            mode: 'chat',
            slug: state.slug,
            messages: apiMessages
          }),
          signal: state.abortCtrl.signal
        });
      }).then(function (res) {
        return res.json().then(function (data) { return { ok: res.ok, status: res.status, data: data }; });
      }).then(function (out) {
        if (myGen !== state.currentGen) return;
        if (out.ok && out.data && out.data.ok) {
          state.messages.push({
            role: 'model',
            text: out.data.antwort,
            rich: {
              kontakt: out.data.kontakt || null,
              referenzen: out.data.referenzen || [],
              links: out.data.links || []
            }
          });
          var userMsgCount = state.messages.filter(function (m) { return m.role === 'user'; }).length;
          if (out.data.handoff_trigger && userMsgCount >= 2) {
            state.showLeadBox = true;
          }
          saveHistory();
          setStatus('', false);
          renderMessages();
        } else {
          var errMsg = (out.data && out.data.message) || 'Die Antwort konnte leider nicht geladen werden. Bitte versuchen Sie es noch einmal.';
          setStatus(errMsg, true);
        }
      }).catch(function (err) {
        if (myGen !== state.currentGen) return;
        if (err && err.name === 'AbortError') return;
        setStatus('Verbindungsfehler. Bitte versuchen Sie es in einem Moment noch einmal.', true);
      }).finally(function () {
        if (myGen === state.currentGen) {
          state.isSending = false;
          updateControls();
        }
      });
    }

    function stopMediaTracks() {
      if (state.recordTimer) {
        clearTimeout(state.recordTimer);
        state.recordTimer = null;
      }
      if (state.recordClock) {
        clearInterval(state.recordClock);
        state.recordClock = null;
      }
      if (state.meterRaf) {
        cancelAnimationFrame(state.meterRaf);
        state.meterRaf = null;
      }
      if (state.audioCtx) {
        try {
          state.audioCtx.close().catch(function () {});
        } catch (e) {}
        state.audioCtx = null;
      }
      if (state.mediaStream) {
        try {
          var tracks = state.mediaStream.getTracks();
          for (var i = 0; i < tracks.length; i += 1) {
            tracks[i].stop();
          }
        } catch (e) {}
        state.mediaStream = null;
      }
      state.isRecording = false;
      updateControls();
    }

    function startOrStopRecording() {
      if (state.isSending) return;

      if (state.isRecording && state.mediaRecorder) {
        try {
          state.mediaRecorder.stop();
        } catch (e) {
          stopMediaTracks();
        }
        return;
      }

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof window.MediaRecorder === 'undefined') {
        setStatus('Ihr Browser unterstützt leider keine direkte Sprachaufnahme. Bitte tippen Sie Ihre Frage kurz ein.', true);
        return;
      }

      var myGen = state.currentGen;
      var chosenMime = pickAudioMime();
      // Synchronous call inside click handler for iOS Safari
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (myGen !== state.currentGen) {
          stream.getTracks().forEach(function (t) { t.stop(); });
          return;
        }
        state.mediaStream = stream;
        state.recordChunks = [];
        state.recordStartedAt = Date.now();
        var options = chosenMime ? { mimeType: chosenMime } : undefined;
        var recorder = new window.MediaRecorder(stream, options);
        state.mediaRecorder = recorder;
        state.isRecording = true;



        statusEl.textContent = '';
        statusEl.className = 'wp-adv-status';
        var meterEl = document.createElement('span');
        meterEl.className = 'wp-adv-meter';
        meterEl.setAttribute('aria-hidden', 'true');
        var meterBars = [];
        for (var mb = 0; mb < 6; mb += 1) {
          var bar = document.createElement('span');
          bar.className = 'wp-adv-meter-bar';
          meterEl.appendChild(bar);
          meterBars.push(bar);
        }
        var recLabel = document.createElement('span');
        recLabel.textContent = 'Ich höre zu… 0:00 – zum Absenden erneut klicken';
        statusEl.appendChild(meterEl);
        statusEl.appendChild(recLabel);

        state.recordClock = setInterval(function () {
          if (!state.isRecording) return;
          recLabel.textContent = 'Ich höre zu… ' + formatElapsed(Date.now() - state.recordStartedAt) + ' – zum Absenden erneut klicken';
        }, 500);

        try {
          var AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) {
            var ctx = new AudioCtx();
            state.audioCtx = ctx;
            var src = ctx.createMediaStreamSource(stream);
            var analyser = ctx.createAnalyser();
            analyser.fftSize = 64;
            src.connect(analyser);
            var freqData = new Uint8Array(analyser.frequencyBinCount);
            var tickMeter = function () {
              if (!state.isRecording) return;
              analyser.getByteFrequencyData(freqData);
              for (var b = 0; b < meterBars.length; b += 1) {
                var val = freqData[b * 2 + 1] || 0;
                var hPx = Math.max(4, Math.min(18, Math.round(4 + (val / 255) * 14)));
                meterBars[b].style.height = hPx + 'px';
              }
              state.meterRaf = requestAnimationFrame(tickMeter);
            };
            state.meterRaf = requestAnimationFrame(tickMeter);
          } else {
            meterEl.classList.add('is-fallback');
          }
        } catch (e) {
          meterEl.classList.add('is-fallback');
        }
        updateControls();
        notifyResize();

        recorder.ondataavailable = function (ev) {
          if (ev.data && ev.data.size > 0) {
            state.recordChunks.push(ev.data);
          }
        };

        recorder.onstop = function () {
          var durationMs = Date.now() - state.recordStartedAt;
          var mimeOut = recorder.mimeType || chosenMime || 'audio/webm';
          var blob = new Blob(state.recordChunks, { type: mimeOut });
          stopMediaTracks();

          if (myGen !== state.currentGen) return;
          if (durationMs < 500 || blob.size < 400) {
            setStatus('Aufnahme war zu kurz. Bitte sprechen Sie mindestens eine Sekunde.', true);
            return;
          }
          if (blob.size > MAX_AUDIO_BYTES) {
            setStatus('Die Sprachaufnahme ist zu gross (maximal 45 Sekunden).', true);
            return;
          }

          var autoSent = false;
          state.isSending = true;
          updateControls();
          setStatus('Ihre Frage wird ausgewertet…', false, { pulse: true });

          blobToBase64(blob).then(function (b64) {
            return ensureToken().then(function (tok) {
              return fetch(apiBase + '?slug=' + encodeURIComponent(state.slug), {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'X-Advisor-Token': tok
                },
                body: JSON.stringify({
                  mode: 'transcribe',
                  slug: state.slug,
                  mime_type: mimeOut,
                  audio_base64: b64
                })
              });
            });
          }).then(function (res) {
            return res.json().then(function (data) { return { ok: res.ok, data: data }; });
          }).then(function (out) {
            if (myGen !== state.currentGen) return;
            var cleanTranscript = (out.ok && out.data && out.data.ok && out.data.transcript)
              ? String(out.data.transcript).trim()
              : '';
            if (cleanTranscript) {
              autoSent = true;
              state.isSending = false;
              sendQuestion(cleanTranscript);
            } else {
              setStatus('Ich konnte Sie leider nicht verstehen – bitte versuchen Sie es nochmals.', true);
            }
          }).catch(function () {
            if (myGen !== state.currentGen) return;
            setStatus('Ich konnte Sie leider nicht verstehen – bitte versuchen Sie es nochmals.', true);
          }).finally(function () {
            if (!autoSent && myGen === state.currentGen) {
              state.isSending = false;
              updateControls();
            }
          });
        };

        recorder.start();
        state.recordTimer = setTimeout(function () {
          if (state.isRecording && state.mediaRecorder) {
            try { state.mediaRecorder.stop(); } catch (e) {}
          }
        }, MAX_RECORD_MS);
      }).catch(function () {
        stopMediaTracks();
        setStatus('Mikrofon-Zugriff wurde nicht freigegeben. Sie können Ihre Frage jederzeit eintippen.', true);
      });
    }

    inputEl.addEventListener('input', function () {
      autoGrowInput();
      updateControls();
    });
    inputEl.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && !ev.shiftKey) {
        ev.preventDefault();
        if (!state.isSending && !state.isRecording && inputEl.value.trim().length > 0) {
          sendQuestion(inputEl.value);
        }
      }
    });
    actionBtn.addEventListener('click', function () {
      if (state.isSending) return;
      if (state.isRecording) {
        startOrStopRecording();
      } else if (inputEl.value.trim().length > 0) {
        sendQuestion(inputEl.value);
      } else if (supportsVoice) {
        startOrStopRecording();
      }
    });
    formEl.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!state.isSending && !state.isRecording && inputEl.value.trim().length > 0) {
        sendQuestion(inputEl.value);
      }
    });

    resetBtn.addEventListener('click', function () {
      state.currentGen += 1;
      if (state.abortCtrl) {
        try { state.abortCtrl.abort(); } catch (e) {}
        state.abortCtrl = null;
      }
      stopMediaTracks();
      state.isSending = false;
      state.messages = [];
      state.showLeadBox = false;
      state.leadSent = false;
      safeSessionRemove(storageKey);
      inputEl.value = '';
      autoGrowInput();
      setStatus('', false);
      renderMessages();
      updateControls();
    });

    renderMessages();
    updateControls();
    if (!state.token) {
      ensureToken().catch(function () {
        // silent: will retry on first user interaction
      });
    }
  }

  function bootAll() {
    var nodes = document.querySelectorAll('[data-wp-ai-advisor]');
    for (var i = 0; i < nodes.length; i += 1) {
      initWidget(nodes[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAll);
  } else {
    bootAll();
  }
})();
