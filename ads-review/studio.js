import {
  COTRA_FORMATS,
  HERO_STYLE_PRESETS,
  SLOT_LIMITS,
  computeContrastText,
  normalizeHexColor,
  renderCreativeIntoContainer,
  validateSlotCounts
} from '/ads-review/shared/creative-engine.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

const LUCIDE_PATHS = {
  upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M17 8l-5-5-5 5', 'M12 3v12'],
  check: ['M20 6L9 17l-5-5'],
  alert: ['M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4', 'M12 17h.01'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  palette: ['M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-.5a2 2 0 0 1 2-2h1.5a4.5 4.5 0 0 0 0-9H17a5 5 0 0 1-5-5z'],
  smartphone: ['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M12 18h.01']
};

function createLucideIcon(name, size = 16) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '1.75');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const paths = LUCIDE_PATHS[name] || LUCIDE_PATHS.check;
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

function el(tag, className, textContent) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (textContent !== undefined && textContent !== null) {
    node.textContent = String(textContent);
  }
  return node;
}

function clearNode(node) {
  while (node && node.firstChild) {
    node.removeChild(node.firstChild);
  }
}

function evaluateImageMinDim(w, h) {
  const minDim = Math.min(Number(w || 0), Number(h || 0));
  if (minDim < 500) {
    return {
      minDim,
      status: 'too_small',
      badgeClass: 'is-danger',
      label: `Zu klein (${w}×${h}, min ${minDim}px < 500px)`
    };
  }
  if (minDim < 800) {
    return {
      minDim,
      status: 'medium',
      badgeClass: 'is-warn',
      label: `Feed-tauglich (${w}×${h}, min ${minDim}px)`
    };
  }
  return {
    minDim,
    status: 'good',
    badgeClass: 'is-ok',
    label: `Stark (${w}×${h}, min ${minDim}px)`
  };
}

function formatDateCh(isoStr) {
  if (!isoStr) return '';
  try {
    return new Date(isoStr).toLocaleString('de-CH', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return String(isoStr);
  }
}

function decisionLabel(decision) {
  if (decision === 'approved') return { text: 'Freigegeben', cls: 'is-ok' };
  if (decision === 'changes_requested') return { text: 'Änderung gewünscht', cls: 'is-warn' };
  if (decision === 'pool_note') return { text: 'Bilderpool-Notiz', cls: '' };
  return { text: 'Offen zur Prüfung', cls: '' };
}

function sanitizeImageForExport(src, poolLookup) {
  const val = String(src || '');
  if (!val.startsWith('blob:')) return val;
  const hit = poolLookup.find((item) => item.src === val);
  const fname = hit ? hit.filename : 'custom-upload.jpg';
  return `pool/${fname.replace(/^.*[\\/]/, '')}`;
}

function attachScaledStage(wrapEl, creativeConfig) {
  clearNode(wrapEl);
  const inner = el('div', 'creative-scale-inner');
  wrapEl.appendChild(inner);
  const result = renderCreativeIntoContainer(inner, creativeConfig);

  const applyScale = () => {
    const availW = wrapEl.clientWidth || 320;
    const scale = Math.min(1, availW / result.width);
    inner.style.transform = `scale(${scale})`;
    wrapEl.style.height = `${Math.max(120, Math.round(result.height * scale))}px`;
  };
  applyScale();

  if (typeof ResizeObserver !== 'undefined') {
    const ro = new ResizeObserver(applyScale);
    ro.observe(wrapEl);
    wrapEl._ro = ro;
  }
  return result;
}

async function fetchJsonStrict(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (data && (data.error || data.message)) || `HTTP ${res.status}`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

function wireLogoutButton() {
  const btn = document.getElementById('btn-logout');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await fetch('/api/ads-review-auth', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      });
    } finally {
      window.location.reload();
    }
  });
}

async function initAdminMode() {
  wireLogoutButton();
  const grid = document.getElementById('admin-clients-grid');
  const scopeBadge = document.getElementById('session-scope-badge');
  try {
    const sess = await fetchJsonStrict('/api/ads-review-auth');
    if (scopeBadge && sess.scope) {
      scopeBadge.textContent = sess.scope === '*' ? 'Admin (Vollzugriff)' : sess.scope;
    }
  } catch {
    // Ignoriere, falls Middleware bereits geregelt hat
  }
  try {
    const data = await fetchJsonStrict('/ads-review/clients.json');
    clearNode(grid);
    for (const c of (data.clients || [])) {
      const card = el('div', 'studio-card');
      card.appendChild(el('span', 'studio-kicker', c.location || 'Mandant'));
      card.appendChild(el('h3', 'studio-section-heading', c.name || c.slug));
      card.appendChild(el('p', 'studio-muted', `${c.role_title || ''} · ${c.ads_count || 0} Anzeigen`));
      const row = el('div', 'studio-pill-row');
      row.style.marginTop = '14px';
      const link = el('a', 'studio-btn studio-btn-primary', 'Studio öffnen');
      link.href = `/ads-review/${encodeURIComponent(c.slug)}/`;
      row.appendChild(link);
      card.appendChild(row);
      grid.appendChild(card);
    }
  } catch (err) {
    clearNode(grid);
    grid.appendChild(el('div', 'studio-status-banner is-err', `Mandantenliste konnte nicht geladen werden: ${err.message}`));
  }
}

async function initClientMode(slug) {
  wireLogoutButton();
  const state = {
    slug,
    sessionScope: `client:${slug}`,
    studioData: null,
    activeTab: 'pool',
    localDroppedPhotos: [],
    designer: {
      brandColor: '#e30613',
      heroStyle: 'swiss-bau',
      format: '4x5',
      showSafeZones: false,
      imageSrc: '',
      slots: {
        kicker_ribbon: '',
        sub_headline: '',
        main_headline: '',
        fact_pills: [],
        bottom_cta: ''
      }
    },
    review: {
      activeAdIndex: 0,
      format: '4x5',
      expandedPrimary: false,
      adStatuses: {},
      events: [],
      isSubmitting: false,
      pendingRequests: new Map(),
      lastMessage: null
    }
  };

  try {
    const sess = await fetchJsonStrict('/api/ads-review-auth');
    if (sess && sess.scope) state.sessionScope = sess.scope;
  } catch {
    // Fallback
  }
  const scopeBadge = document.getElementById('session-scope-badge');
  if (scopeBadge) {
    scopeBadge.textContent = state.sessionScope === '*' ? 'Admin (Alle Mandanten)' : 'Kunden-Freigabe';
  }

  const studioData = await fetchJsonStrict(`/ads-review/${encodeURIComponent(slug)}/studio.json`);
  state.studioData = studioData;

  const titleEl = document.getElementById('client-title');
  const kickerEl = document.getElementById('client-kicker');
  if (titleEl) titleEl.textContent = studioData.client_name || slug;
  if (kickerEl) kickerEl.textContent = `${studioData.role_title || 'Recruiting Ads'} · MXS ADS STUDIO`;

  // Designer-Defaults aus erstem Ad laden
  const firstAd = (studioData.ads || [])[0];
  state.designer.brandColor = normalizeHexColor(studioData.brand_color || '#e30613');
  if (firstAd) {
    state.designer.heroStyle = firstAd.hero_style || 'swiss-bau';
    state.designer.imageSrc = firstAd.image ? `/ads-review/${slug}/${firstAd.image}` : '';
    state.designer.slots = {
      kicker_ribbon: firstAd.slots?.kicker_ribbon || '',
      sub_headline: firstAd.slots?.sub_headline || '',
      main_headline: firstAd.slots?.main_headline || '',
      fact_pills: [...(firstAd.slots?.fact_pills || [])],
      bottom_cta: firstAd.slots?.bottom_cta || ''
    };
  }

  async function refreshFeedback() {
    try {
      const fb = await fetchJsonStrict(`/api/ads-review-feedback?slug=${encodeURIComponent(slug)}`);
      state.review.events = Array.isArray(fb.events) ? fb.events : [];
      state.review.adStatuses = (fb.ad_statuses && typeof fb.ad_statuses === 'object') ? fb.ad_statuses : {};
    } catch (err) {
      state.review.lastMessage = { type: 'err', text: `Feedback-Server nicht erreichbar: ${err.message}` };
    }
  }

  await refreshFeedback();

  function getAllPoolItems() {
    const serverPool = (state.studioData.pool || []).map((item) => ({
      filename: item.filename,
      src: `/ads-review/${slug}/${item.path || `pool/${item.filename}`}`,
      width: item.width,
      height: item.height,
      label: item.label || item.filename,
      mood: item.mood || '',
      source: 'pool'
    }));
    return [...state.localDroppedPhotos, ...serverPool];
  }

  async function submitFeedbackEvent({ adId, decision, comment, selectedConfig }) {
    if (state.review.isSubmitting) return;
    state.review.isSubmitting = true;
    const reqKey = `${adId}::${decision}`;
    let requestId = state.review.pendingRequests.get(reqKey);
    if (!requestId) {
      requestId = crypto.randomUUID();
      state.review.pendingRequests.set(reqKey, requestId);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      await fetchJsonStrict('/api/ads-review-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          client_slug: slug,
          ad_id: adId,
          decision,
          request_id: requestId,
          comment: comment || '',
          selected_config: selectedConfig || null
        })
      });
      state.review.pendingRequests.delete(reqKey);
      state.review.lastMessage = { type: 'ok', text: 'Rückmeldung sicher gespeichert.' };
      await refreshFeedback();
    } catch (err) {
      if (err.name === 'AbortError') {
        // Timeout-GET-Abgleich gegen request_id
        await refreshFeedback();
        const found = state.review.events.some((ev) => ev.request_id === requestId);
        if (found) {
          state.review.pendingRequests.delete(reqKey);
          state.review.lastMessage = { type: 'ok', text: 'Verbindung war langsam – Rückmeldung wurde bereits verbucht.' };
        } else {
          state.review.lastMessage = { type: 'err', text: 'Zeitüberschreitung beim Speichern. Bitte erneut klicken (kein Duplikat).' };
        }
      } else {
        state.review.lastMessage = { type: 'err', text: `Speichern fehlgeschlagen: ${err.message}` };
      }
    } finally {
      clearTimeout(timer);
      state.review.isSubmitting = false;
    }
  }

  function renderPoolTab() {
    const panel = document.getElementById('tab-pool');
    clearNode(panel);

    const dropCard = el('div', 'studio-card');
    dropCard.appendChild(el('span', 'studio-kicker', 'EIGENE FOTOS SOFORT PRÜFEN (LOKAL IM BROWSER)'));
    dropCard.appendChild(el('h2', 'studio-section-heading', 'Bilderpool, Mindestauflösung & Wunsch-Motive'));
    dropCard.appendChild(el('p', 'studio-muted', 'Lokale Bilder werden direkt im Browser auf min(Breite, Höhe) geprüft und in Tab 2 als Vorschau geladen – ohne Server-Upload.'));

    const dz = el('div', 'dropzone-box');
    dz.style.marginTop = '14px';
    const dzLabel = el('label', 'studio-label-row');
    const dzLeft = el('span', '', 'Neues Foto testen (JPG / PNG / WebP)');
    dzLeft.prepend(createLucideIcon('upload', 16));
    dzLabel.appendChild(dzLeft);
    dz.appendChild(dzLabel);

    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/jpeg,image/png,image/webp';
    fileInput.multiple = true;
    fileInput.className = 'studio-input';
    fileInput.id = 'pool-dropzone-input';
    fileInput.addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      for (const file of files) {
        const objectUrl = URL.createObjectURL(file);
        await new Promise((resolve) => {
          const probe = new Image();
          probe.onload = () => {
            state.localDroppedPhotos.unshift({
              filename: file.name,
              src: objectUrl,
              width: probe.naturalWidth,
              height: probe.naturalHeight,
              label: `${file.name} (Lokal-Test)`,
              mood: 'Lokale Sofort-Prüfung per ObjectURL',
              source: 'local-blob'
            });
            resolve();
          };
          probe.onerror = () => resolve();
          probe.src = objectUrl;
        });
      }
      renderPoolTab();
    });
    dz.appendChild(fileInput);
    dropCard.appendChild(dz);

    // Wunsch-Notiz zum Bilderpool (ad_id = "__pool__")
    const noteRow = el('div', 'studio-field');
    const noteLabel = el('label', 'studio-label-row', 'Notiz zu fehlenden Motiven oder Nachlieferung');
    noteRow.appendChild(noteLabel);
    const noteInput = el('textarea', 'studio-textarea');
    noteInput.id = 'pool-note-input';
    noteInput.placeholder = 'z. B. «Foto vom neuen Sprinter folgt bis Freitag per WhatsApp.»';
    noteRow.appendChild(noteInput);
    const noteBtn = el('button', 'studio-btn studio-btn-primary', 'Bilderpool-Notiz speichern');
    noteBtn.type = 'button';
    noteBtn.id = 'btn-save-pool-note';
    noteBtn.prepend(createLucideIcon('check', 16));
    noteBtn.addEventListener('click', async () => {
      const txt = noteInput.value.trim();
      if (!txt) return;
      noteBtn.disabled = true;
      await submitFeedbackEvent({
        adId: '__pool__',
        decision: 'pool_note',
        comment: txt,
        selectedConfig: { source: 'tab1_pool_note' }
      });
      noteInput.value = '';
      renderPoolTab();
    });
    dropCard.appendChild(noteRow);
    dropCard.appendChild(noteBtn);

    if (state.review.lastMessage) {
      dropCard.appendChild(el('div', `studio-status-banner ${state.review.lastMessage.type === 'ok' ? 'is-ok' : 'is-err'}`, state.review.lastMessage.text));
    }
    panel.appendChild(dropCard);

    // Wunsch-Motive
    if (Array.isArray(studioData.requested_motives) && studioData.requested_motives.length > 0) {
      const reqCard = el('div', 'studio-card');
      reqCard.appendChild(el('span', 'studio-kicker', 'EMPFOHLENE NACHLIEFERUNGEN'));
      reqCard.appendChild(el('h3', 'studio-section-heading', 'Gewünschte Original-Motive'));
      const list = el('div', 'matrix-list');
      for (const m of studioData.requested_motives) {
        const item = el('div', 'matrix-item');
        item.appendChild(el('strong', '', `${m.title}: `));
        item.appendChild(document.createTextNode(m.hint || ''));
        list.appendChild(item);
      }
      reqCard.appendChild(list);
      panel.appendChild(reqCard);
    }

    // Pool Grid
    const gridCard = el('div', 'studio-card');
    gridCard.appendChild(el('span', 'studio-kicker', 'VORHANDENER BILDERPOOL'));
    gridCard.appendChild(el('h3', 'studio-section-heading', 'Alle Bilder mit Pixel-Prüfung (min(Breite, Höhe))'));
    const grid = el('div', 'pool-grid');

    for (const item of getAllPoolItems()) {
      const evalRes = evaluateImageMinDim(item.width, item.height);
      const card = el('div', 'pool-card');

      const thumbWrap = el('div', 'pool-thumb-wrap');
      const img = document.createElement('img');
      img.className = 'pool-thumb-img';
      img.src = item.src;
      img.alt = item.label || item.filename;
      img.loading = 'lazy';
      thumbWrap.appendChild(img);
      card.appendChild(thumbWrap);

      const body = el('div', 'pool-card-body');
      body.appendChild(el('div', 'pool-filename', item.filename));

      const badge = el('span', `studio-badge ${evalRes.badgeClass}`, evalRes.label);
      if (evalRes.status === 'too_small') {
        badge.prepend(createLucideIcon('alert', 13));
      } else {
        badge.prepend(createLucideIcon('check', 13));
      }
      body.appendChild(badge);

      if (item.mood) {
        body.appendChild(el('p', 'studio-muted', item.mood));
      }

      const useBtn = el('button', 'studio-btn', 'Im Studio testen');
      useBtn.type = 'button';
      useBtn.prepend(createLucideIcon('palette', 15));
      useBtn.addEventListener('click', () => {
        state.designer.imageSrc = item.src;
        switchTab('designer');
      });
      body.appendChild(useBtn);

      card.appendChild(body);
      grid.appendChild(card);
    }
    gridCard.appendChild(grid);
    panel.appendChild(gridCard);
  }

  function renderDesignerTab() {
    const panel = document.getElementById('tab-designer');
    clearNode(panel);

    const grid = el('div', 'studio-grid-2');

    // Left column: Controls
    const ctrlCard = el('div', 'studio-card');
    ctrlCard.appendChild(el('span', 'studio-kicker', 'COTRA-BÄNDER & CI-FARBE'));
    ctrlCard.appendChild(el('h2', 'studio-section-heading', 'Gestaltung & 5 Text-Slots anpassen'));

    // CI Color + WCAG
    const colorField = el('div', 'studio-field');
    colorField.appendChild(el('div', 'studio-label-row', 'Markenfarbe (CI) & WCAG-Kontrast'));
    const colorRow = el('div', 'studio-color-row');
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.className = 'studio-color-picker';
    picker.value = state.designer.brandColor;
    const hexInput = el('input', 'studio-input');
    hexInput.style.maxWidth = '130px';
    hexInput.value = state.designer.brandColor;
    const wcagBadge = el('span', 'studio-badge');
    const updateWcagBadge = () => {
      const c = computeContrastText(state.designer.brandColor);
      wcagBadge.textContent = `Kontrast ${c.ratio}:1 (${c.wcagAA ? 'AA' : 'Gross-AA'})`;
      wcagBadge.className = `studio-badge ${c.wcagLargeAA ? 'is-ok' : 'is-warn'}`;
    };
    updateWcagBadge();
    colorRow.appendChild(picker);
    colorRow.appendChild(hexInput);
    colorRow.appendChild(wcagBadge);
    colorField.appendChild(colorRow);
    ctrlCard.appendChild(colorField);

    // Format selector + Safe-Zone toggle
    const fmtField = el('div', 'studio-field');
    fmtField.appendChild(el('div', 'studio-label-row', 'Format & Safe-Zones'));
    const fmtRow = el('div', 'studio-pill-row');
    for (const fmtKey of Object.keys(COTRA_FORMATS)) {
      const btn = el('button', `studio-btn ${state.designer.format === fmtKey ? 'studio-btn-primary' : ''}`, COTRA_FORMATS[fmtKey].shortLabel);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        state.designer.format = fmtKey;
        renderDesignerTab();
      });
      fmtRow.appendChild(btn);
    }
    const szBtn = el('button', `studio-btn ${state.designer.showSafeZones ? 'studio-btn-warn' : ''}`, 'Safe-Zones einblenden');
    szBtn.type = 'button';
    szBtn.prepend(createLucideIcon('eye', 15));
    szBtn.addEventListener('click', () => {
      state.designer.showSafeZones = !state.designer.showSafeZones;
      renderDesignerTab();
    });
    fmtRow.appendChild(szBtn);
    fmtField.appendChild(fmtRow);
    ctrlCard.appendChild(fmtField);

    // Hero-Style Presets
    const presetField = el('div', 'studio-field');
    presetField.appendChild(el('div', 'studio-label-row', 'Hero-Style Preset (4 Varianten)'));
    const presetGrid = el('div', 'studio-preset-grid');
    for (const preset of Object.values(HERO_STYLE_PRESETS)) {
      const pBtn = el('button', `studio-preset-btn ${state.designer.heroStyle === preset.id ? 'is-active' : ''}`);
      pBtn.type = 'button';
      pBtn.appendChild(el('strong', '', preset.name));
      pBtn.appendChild(el('span', 'studio-muted', preset.description));
      pBtn.addEventListener('click', () => {
        state.designer.heroStyle = preset.id;
        renderDesignerTab();
      });
      presetGrid.appendChild(pBtn);
    }
    presetField.appendChild(presetGrid);
    ctrlCard.appendChild(presetField);

    // Image selector
    const imgField = el('div', 'studio-field');
    imgField.appendChild(el('div', 'studio-label-row', 'Motiv aus Bilderpool'));
    const imgSelect = el('select', 'studio-select');
    const allPool = getAllPoolItems();
    for (const item of allPool) {
      const opt = document.createElement('option');
      opt.value = item.src;
      opt.textContent = `${item.filename} (${item.width}×${item.height})`;
      if (item.src === state.designer.imageSrc) opt.selected = true;
      imgSelect.appendChild(opt);
    }
    imgSelect.addEventListener('change', () => {
      state.designer.imageSrc = imgSelect.value;
      updateDesignerPreview();
    });
    imgField.appendChild(imgSelect);
    ctrlCard.appendChild(imgField);

    // 5 COTRA Slots
    const slotInputs = {};
    const makeSlotInput = (key, label, maxLen, val) => {
      const f = el('div', 'studio-field');
      const lr = el('div', 'studio-label-row');
      lr.appendChild(el('span', '', label));
      const cnt = el('span', 'studio-badge tabular-nums', `${String(val || '').length}/${maxLen}`);
      lr.appendChild(cnt);
      f.appendChild(lr);
      const inp = el('input', 'studio-input');
      inp.value = val || '';
      inp.addEventListener('input', () => {
        state.designer.slots[key] = inp.value;
        cnt.textContent = `${inp.value.length}/${maxLen}`;
        cnt.className = `studio-badge tabular-nums ${inp.value.length > maxLen ? 'is-warn' : ''}`;
        updateDesignerPreview();
      });
      f.appendChild(inp);
      slotInputs[key] = inp;
      ctrlCard.appendChild(f);
    };

    makeSlotInput('kicker_ribbon', SLOT_LIMITS.kicker_ribbon.label, SLOT_LIMITS.kicker_ribbon.max, state.designer.slots.kicker_ribbon);
    makeSlotInput('sub_headline', SLOT_LIMITS.sub_headline.label, SLOT_LIMITS.sub_headline.max, state.designer.slots.sub_headline);
    makeSlotInput('main_headline', SLOT_LIMITS.main_headline.label, SLOT_LIMITS.main_headline.max, state.designer.slots.main_headline);

    // Fact Pills (comma or 3 inputs)
    const pillsField = el('div', 'studio-field');
    const pillsLr = el('div', 'studio-label-row');
    pillsLr.appendChild(el('span', '', 'Fakten-Pills (max. 3, getrennt mit | )'));
    const pillsVal = (state.designer.slots.fact_pills || []).join(' | ');
    const pillsCnt = el('span', 'studio-badge tabular-nums', `${(state.designer.slots.fact_pills || []).join('').length}/${SLOT_LIMITS.fact_pills.maxTotalChars}`);
    pillsLr.appendChild(pillsCnt);
    pillsField.appendChild(pillsLr);
    const pillsInp = el('input', 'studio-input');
    pillsInp.value = pillsVal;
    pillsInp.addEventListener('input', () => {
      const arr = pillsInp.value.split('|').map((s) => s.trim()).filter(Boolean).slice(0, 3);
      state.designer.slots.fact_pills = arr;
      const total = arr.join('').length;
      pillsCnt.textContent = `${total}/${SLOT_LIMITS.fact_pills.maxTotalChars}`;
      pillsCnt.className = `studio-badge tabular-nums ${total > SLOT_LIMITS.fact_pills.maxTotalChars ? 'is-warn' : ''}`;
      updateDesignerPreview();
    });
    pillsField.appendChild(pillsInp);
    ctrlCard.appendChild(pillsField);

    makeSlotInput('bottom_cta', SLOT_LIMITS.bottom_cta.label, SLOT_LIMITS.bottom_cta.max, state.designer.slots.bottom_cta);

    // JSON Export (rewrites blob: to pool/<filename>)
    const exportBtn = el('button', 'studio-btn studio-btn-primary', 'Konfiguration als JSON exportieren');
    exportBtn.type = 'button';
    exportBtn.id = 'btn-export-designer-json';
    exportBtn.prepend(createLucideIcon('download', 16));
    const exportOutput = document.createElement('pre');
    exportOutput.id = 'designer-export-output';
    exportOutput.className = 'matrix-item';
    exportOutput.style.display = 'none';
    exportOutput.style.marginTop = '12px';
    exportBtn.addEventListener('click', () => {
      const safeImage = sanitizeImageForExport(state.designer.imageSrc, getAllPoolItems());
      const payload = {
        client_slug: slug,
        brand_color: state.designer.brandColor,
        hero_style: state.designer.heroStyle,
        format: state.designer.format,
        image: safeImage,
        slots: state.designer.slots
      };
      exportOutput.textContent = JSON.stringify(payload, null, 2);
      exportOutput.style.display = 'block';
    });
    ctrlCard.appendChild(exportBtn);
    ctrlCard.appendChild(exportOutput);

    // Right column: Live Scaled Preview
    const prevCard = el('div', 'studio-card');
    prevCard.appendChild(el('span', 'studio-kicker', 'LIVE RENDERER-VORSCHAU (1:1 CHROMIUM-ENGINE)'));
    const prevHeader = el('div', 'studio-label-row');
    prevHeader.style.marginBottom = '12px';
    prevHeader.appendChild(el('span', '', COTRA_FORMATS[state.designer.format].label));
    const fitBadge = el('span', 'studio-badge tabular-nums', 'Auto-Fit');
    prevHeader.appendChild(fitBadge);
    prevCard.appendChild(prevHeader);

    const scaleWrap = el('div', 'creative-scale-wrap');
    scaleWrap.id = 'designer-scale-wrap';
    prevCard.appendChild(scaleWrap);

    const slotWarnBox = el('div', 'studio-status-banner is-err');
    slotWarnBox.style.display = 'none';
    prevCard.appendChild(slotWarnBox);

    function updateDesignerPreview() {
      const res = attachScaledStage(scaleWrap, {
        format: state.designer.format,
        heroStyle: state.designer.heroStyle,
        brandColor: state.designer.brandColor,
        brandName: studioData.client_name,
        imageSrc: state.designer.imageSrc,
        logoSrc: studioData.logo ? `/ads-review/${slug}/${studioData.logo}` : '',
        bandMetaText: studioData.band_meta_text || '',
        bandBadgeText: studioData.band_badge_text || '60-Sek.-Check',
        showSafeZones: state.designer.showSafeZones,
        slots: state.designer.slots
      });
      fitBadge.textContent = `Headline: ${res.fittedFontPx}px`;
      const v = validateSlotCounts(state.designer.slots);
      if (v.warnings.length > 0) {
        slotWarnBox.textContent = v.warnings.join(' · ');
        slotWarnBox.style.display = 'block';
      } else {
        slotWarnBox.style.display = 'none';
      }
    }

    picker.addEventListener('input', () => {
      state.designer.brandColor = normalizeHexColor(picker.value);
      hexInput.value = state.designer.brandColor;
      updateWcagBadge();
      updateDesignerPreview();
    });
    hexInput.addEventListener('change', () => {
      state.designer.brandColor = normalizeHexColor(hexInput.value, state.designer.brandColor);
      hexInput.value = state.designer.brandColor;
      picker.value = state.designer.brandColor;
      updateWcagBadge();
      updateDesignerPreview();
    });

    grid.appendChild(ctrlCard);
    grid.appendChild(prevCard);
    panel.appendChild(grid);
    updateDesignerPreview();
  }

  function renderReviewTab() {
    const panel = document.getElementById('tab-review');
    clearNode(panel);

    const ads = studioData.ads || [];
    if (ads.length === 0) {
      panel.appendChild(el('div', 'studio-card', 'Keine Anzeigen konfiguriert.'));
      return;
    }

    // Stepper mit Server-Status (ad_statuses)
    const stepper = el('div', 'review-stepper');
    ads.forEach((ad, idx) => {
      const st = state.review.adStatuses[ad.id];
      const lbl = decisionLabel(st ? st.decision : '');
      const btn = el('button', `review-step-btn ${state.review.activeAdIndex === idx ? 'is-active' : ''}`);
      btn.type = 'button';
      btn.dataset.adId = ad.id;

      const left = el('div');
      left.appendChild(el('span', 'studio-kicker', ad.hook_label || `Anzeige ${idx + 1}`));
      left.appendChild(el('strong', '', ad.title || ad.id));
      btn.appendChild(left);

      btn.appendChild(el('span', `studio-badge ${lbl.cls}`, lbl.text));
      btn.addEventListener('click', () => {
        state.review.activeAdIndex = idx;
        state.review.expandedPrimary = false;
        renderReviewTab();
      });
      stepper.appendChild(btn);
    });
    panel.appendChild(stepper);

    const ad = ads[state.review.activeAdIndex] || ads[0];
    const grid = el('div', 'studio-grid-2');

    // Left: 375px Handy-Mockup
    const phoneCard = el('div', 'studio-card');
    phoneCard.appendChild(el('span', 'studio-kicker', 'ECHTE HANDY-VORSCHAU (375 PX META FEED)'));
    const fmtRow = el('div', 'studio-pill-row');
    fmtRow.style.marginBottom = '14px';
    for (const fk of Object.keys(COTRA_FORMATS)) {
      const fb = el('button', `studio-btn ${state.review.format === fk ? 'studio-btn-primary' : ''}`, COTRA_FORMATS[fk].shortLabel);
      fb.type = 'button';
      fb.addEventListener('click', () => {
        state.review.format = fk;
        renderReviewTab();
      });
      fmtRow.appendChild(fb);
    }
    phoneCard.appendChild(fmtRow);

    const mockup = el('div', 'meta-phone-mockup');
    const phHead = el('div', 'meta-phone-header');
    if (studioData.logo) {
      const av = document.createElement('img');
      av.className = 'meta-phone-avatar';
      av.src = `/ads-review/${slug}/${studioData.logo}`;
      av.alt = studioData.client_name || slug;
      phHead.appendChild(av);
    }
    const phMeta = el('div');
    phMeta.appendChild(el('div', 'meta-phone-page', studioData.meta_page?.page_name || studioData.client_name));
    phMeta.appendChild(el('div', 'meta-phone-sponsored', 'Gesponsert · Aargau / Luzern'));
    phHead.appendChild(phMeta);
    mockup.appendChild(phHead);

    // Primary text with 125-char truncation
    const rawPrimary = String((ad.primary_texts || [])[0] || '');
    const primaryBox = el('div', 'meta-phone-primary');
    if (!state.review.expandedPrimary && rawPrimary.length > 125) {
      primaryBox.appendChild(document.createTextNode(rawPrimary.slice(0, 125).trimEnd() + '… '));
      const moreBtn = el('button', 'meta-more-btn', 'Mehr anzeigen');
      moreBtn.type = 'button';
      moreBtn.addEventListener('click', () => {
        state.review.expandedPrimary = true;
        renderReviewTab();
      });
      primaryBox.appendChild(moreBtn);
    } else {
      primaryBox.appendChild(document.createTextNode(rawPrimary));
      if (rawPrimary.length > 125) {
        primaryBox.appendChild(document.createTextNode(' '));
        const lessBtn = el('button', 'meta-more-btn', 'Weniger');
        lessBtn.type = 'button';
        lessBtn.addEventListener('click', () => {
          state.review.expandedPrimary = false;
          renderReviewTab();
        });
        primaryBox.appendChild(lessBtn);
      }
    }
    mockup.appendChild(primaryBox);

    const phoneStageWrap = el('div', 'creative-scale-wrap');
    phoneStageWrap.style.borderRadius = '0';
    phoneStageWrap.style.borderLeft = 'none';
    phoneStageWrap.style.borderRight = 'none';
    mockup.appendChild(phoneStageWrap);

    const phFooter = el('div', 'meta-phone-footer');
    const phFootTxt = el('div');
    phFootTxt.style.minWidth = '0';
    phFootTxt.appendChild(el('div', 'meta-phone-sponsored', studioData.destination_display || 'hochuli-gruppe.ch'));
    phFootTxt.appendChild(el('div', 'meta-phone-page', (ad.headlines || [])[0] || ad.title));
    phFootTxt.appendChild(el('div', 'meta-phone-sponsored', (ad.descriptions || [])[0] || ''));
    phFooter.appendChild(phFootTxt);
    phFooter.appendChild(el('div', 'meta-phone-cta', ad.cta_label || 'Jetzt bewerben'));
    mockup.appendChild(phFooter);

    phoneCard.appendChild(mockup);
    grid.appendChild(phoneCard);

    // Right: 5x5x5 Matrix + Decision Form + History
    const rightCol = el('div');

    const decisionCard = el('div', 'studio-card');
    decisionCard.appendChild(el('span', 'studio-kicker', 'ABNAHME & RÜCKMELDUNG'));
    decisionCard.appendChild(el('h2', 'studio-section-heading', `${ad.hook_label || ad.id}: ${ad.title}`));

    const commentField = el('div', 'studio-field');
    commentField.appendChild(el('label', 'studio-label-row', 'Anmerkung oder Änderungswunsch (optional)'));
    const commentArea = el('textarea', 'studio-textarea');
    commentArea.id = 'review-comment-input';
    commentArea.maxLength = 2000;
    commentArea.placeholder = 'z. B. «Bild und Text passen – gerne so starten.»';
    commentField.appendChild(commentArea);
    decisionCard.appendChild(commentField);

    const btnRow = el('div', 'studio-pill-row');
    const approveBtn = el('button', 'studio-btn studio-btn-ok', 'Anzeige freigeben');
    approveBtn.type = 'button';
    approveBtn.id = 'btn-approve-ad';
    approveBtn.prepend(createLucideIcon('check', 16));
    const changeBtn = el('button', 'studio-btn studio-btn-warn', 'Änderung wünschen');
    changeBtn.type = 'button';
    changeBtn.id = 'btn-request-changes';
    changeBtn.prepend(createLucideIcon('alert', 16));

    const handleDecision = async (decision) => {
      approveBtn.disabled = true;
      changeBtn.disabled = true;
      await submitFeedbackEvent({
        adId: ad.id,
        decision,
        comment: commentArea.value.trim(),
        selectedConfig: {
          format: state.review.format,
          hero_style: ad.hero_style,
          brand_color: studioData.brand_color
        }
      });
      renderReviewTab();
    };
    approveBtn.addEventListener('click', () => handleDecision('approved'));
    changeBtn.addEventListener('click', () => handleDecision('changes_requested'));
    btnRow.appendChild(approveBtn);
    btnRow.appendChild(changeBtn);
    decisionCard.appendChild(btnRow);

    if (state.review.lastMessage) {
      decisionCard.appendChild(el('div', `studio-status-banner ${state.review.lastMessage.type === 'ok' ? 'is-ok' : 'is-err'}`, state.review.lastMessage.text));
    }

    // Events history (strictly textContent against Stored-XSS!)
    const histTitle = el('div', 'studio-kicker', 'LETZTE RÜCKMELDUNGEN');
    histTitle.style.marginTop = '18px';
    decisionCard.appendChild(histTitle);
    const evList = el('div', 'feedback-events-list');
    evList.id = 'review-events-list';
    if (state.review.events.length === 0) {
      evList.appendChild(el('p', 'studio-muted', 'Noch keine Rückmeldungen erfasst.'));
    } else {
      for (const ev of state.review.events.slice(0, 12)) {
        const row = el('div', 'feedback-event-row');
        const top = el('div', 'studio-label-row');
        const l = decisionLabel(ev.decision);
        top.appendChild(el('span', `studio-badge ${l.cls}`, `${ev.ad_id} · ${l.text}`));
        top.appendChild(el('span', 'studio-muted tabular-nums', formatDateCh(ev.created_at)));
        row.appendChild(top);
        if (ev.comment) {
          row.appendChild(el('div', '', ev.comment));
        }
        evList.appendChild(row);
      }
    }
    decisionCard.appendChild(evList);
    rightCol.appendChild(decisionCard);

    // 5x5x5 Dynamic Creative Matrix
    const matrixCard = el('div', 'studio-card');
    matrixCard.appendChild(el('span', 'studio-kicker', 'META DYNAMIC CREATIVE (5×5×5 VARIANTEN)'));
    matrixCard.appendChild(el('h3', 'studio-section-heading', 'Alle Text-Varianten dieser Anzeige'));

    const renderGroup = (title, items) => {
      matrixCard.appendChild(el('div', 'studio-label-row', title));
      const box = el('div', 'matrix-list');
      box.style.marginTop = '6px';
      (items || []).forEach((txt, i) => {
        box.appendChild(el('div', 'matrix-item', `${i + 1}. ${txt}`));
      });
      matrixCard.appendChild(box);
    };
    renderGroup('Primärtexte (5)', ad.primary_texts);
    renderGroup('Überschriften (5)', ad.headlines);
    renderGroup('Beschreibungen (5)', ad.descriptions);
    rightCol.appendChild(matrixCard);

    grid.appendChild(rightCol);
    panel.appendChild(grid);

    // Render scaled stage inside 375px mockup
    attachScaledStage(phoneStageWrap, {
      format: state.review.format,
      heroStyle: ad.hero_style || 'swiss-bau',
      brandColor: studioData.brand_color || '#e30613',
      brandName: studioData.client_name,
      imageSrc: ad.image ? `/ads-review/${slug}/${ad.image}` : '',
      logoSrc: studioData.logo ? `/ads-review/${slug}/${studioData.logo}` : '',
      bandMetaText: studioData.band_meta_text || '',
      bandBadgeText: studioData.band_badge_text || '60-Sek.-Check',
      showSafeZones: false,
      slots: ad.slots || {}
    });
  }

  function switchTab(tabKey) {
    state.activeTab = tabKey;
    document.querySelectorAll('.studio-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabKey);
    });
    document.querySelectorAll('.studio-tab-panel').forEach((p) => {
      p.classList.toggle('is-active', p.id === `tab-${tabKey}`);
    });
    if (tabKey === 'pool') renderPoolTab();
    if (tabKey === 'designer') renderDesignerTab();
    if (tabKey === 'review') renderReviewTab();
  }

  document.querySelectorAll('.studio-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  switchTab('pool');
}

document.addEventListener('DOMContentLoaded', () => {
  const mode = document.body.dataset.studioMode || 'client';
  if (mode === 'admin') {
    initAdminMode().catch((err) => {
      console.error('[ads-studio] admin init error', err);
    });
  } else {
    const slugMeta = document.querySelector('meta[name="ads-client-slug"]');
    const slug = document.body.dataset.clientSlug || (slugMeta ? slugMeta.content : '');
    if (slug) {
      initClientMode(slug).catch((err) => {
        console.error('[ads-studio] client init error', err);
      });
    }
  }
});
