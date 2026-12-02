import {
  CI_BAND_FORMATS,
  HERO_STYLE_PRESETS,
  SLOT_LIMITS,
  computeContrastText,
  normalizeHexColor,
  renderCreativeIntoContainer,
  validateSlotCounts
} from '/ads-review/shared/creative-engine.js?v=c2.3';

const SVG_NS = 'http://www.w3.org/2000/svg';

const LUCIDE_PATHS = {
  upload: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M17 8l-5-5-5 5', 'M12 3v12'],
  check: ['M20 6L9 17l-5-5'],
  alert: ['M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z', 'M12 9v4', 'M12 17h.01'],
  download: ['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4', 'M7 10l5 5 5-5', 'M12 15V3'],
  logout: ['M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  eye: ['M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  palette: ['M12 2a10 10 0 0 0 0 20 2 2 0 0 0 2-2v-.5a2 2 0 0 1 2-2h1.5a4.5 4.5 0 0 0 0-9H17a5 5 0 0 1-5-5z'],
  smartphone: ['M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z', 'M12 18h.01'],
  chevronUp: ['M18 15l-6-6-6 6']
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

function createPhoneStatusIcons() {
  const wrap = el('span', 'phone-status-icons');
  wrap.setAttribute('aria-hidden', 'true');

  // Signal bars SVG
  const sig = document.createElementNS(SVG_NS, 'svg');
  sig.setAttribute('width', '13');
  sig.setAttribute('height', '10');
  sig.setAttribute('viewBox', '0 0 16 12');
  sig.setAttribute('fill', 'currentColor');
  [
    [1, 8, 2.5, 4],
    [5, 6, 2.5, 6],
    [9, 3.5, 2.5, 8.5],
    [13, 1, 2.5, 11]
  ].forEach(([x, y, w, h]) => {
    const r = document.createElementNS(SVG_NS, 'rect');
    r.setAttribute('x', String(x));
    r.setAttribute('y', String(y));
    r.setAttribute('width', String(w));
    r.setAttribute('height', String(h));
    r.setAttribute('rx', '0.6');
    sig.appendChild(r);
  });
  wrap.appendChild(sig);

  // Battery SVG
  const bat = document.createElementNS(SVG_NS, 'svg');
  bat.setAttribute('width', '18');
  bat.setAttribute('height', '10');
  bat.setAttribute('viewBox', '0 0 22 12');
  bat.setAttribute('fill', 'none');
  const outer = document.createElementNS(SVG_NS, 'rect');
  outer.setAttribute('x', '1');
  outer.setAttribute('y', '1.5');
  outer.setAttribute('width', '17');
  outer.setAttribute('height', '9');
  outer.setAttribute('rx', '2');
  outer.setAttribute('stroke', 'currentColor');
  outer.setAttribute('stroke-width', '1.4');
  bat.appendChild(outer);
  const fill = document.createElementNS(SVG_NS, 'rect');
  fill.setAttribute('x', '3');
  fill.setAttribute('y', '3.5');
  fill.setAttribute('width', '12.5');
  fill.setAttribute('height', '5');
  fill.setAttribute('rx', '1');
  fill.setAttribute('fill', 'currentColor');
  bat.appendChild(fill);
  const tip = document.createElementNS(SVG_NS, 'rect');
  tip.setAttribute('x', '19');
  tip.setAttribute('y', '4');
  tip.setAttribute('width', '2');
  tip.setAttribute('height', '4');
  tip.setAttribute('rx', '0.8');
  tip.setAttribute('fill', 'currentColor');
  bat.appendChild(tip);
  wrap.appendChild(bat);

  return wrap;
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

function sanitizeImageForExport(src, poolLookup, slug = '') {
  const val = String(src || '');
  if (val.startsWith('blob:')) {
    const hit = poolLookup.find((item) => item.src === val);
    const fname = hit ? hit.filename : 'custom-upload.jpg';
    return `pool/${fname.replace(/^.*[\\/]/, '')}`;
  }
  const prefix = slug ? `/ads-review/${encodeURIComponent(slug)}/` : '';
  if (prefix && val.startsWith(prefix)) {
    return val.slice(prefix.length);
  }
  const rawPrefix = slug ? `/ads-review/${slug}/` : '';
  if (rawPrefix && val.startsWith(rawPrefix)) {
    return val.slice(rawPrefix.length);
  }
  return val;
}

function attachScaledStage(wrapEl, creativeConfig, options = {}) {
  if (wrapEl._ro && typeof wrapEl._ro.disconnect === 'function') {
    wrapEl._ro.disconnect();
    wrapEl._ro = null;
  }
  clearNode(wrapEl);
  const inner = el('div', 'creative-scale-inner');
  wrapEl.appendChild(inner);
  const result = renderCreativeIntoContainer(inner, creativeConfig);
  const fitBoth = Boolean(options.fitBoth);

  const applyScale = () => {
    const availW = wrapEl.clientWidth || 320;
    if (fitBoth) {
      const availH = wrapEl.clientHeight || Math.round(availW * (result.height / result.width));
      const scale = Math.min(1, availW / result.width, availH / result.height);
      const scaledW = result.width * scale;
      const scaledH = result.height * scale;
      inner.style.transform = `scale(${scale})`;
      inner.style.left = `${Math.max(0, Math.floor((availW - scaledW) / 2))}px`;
      inner.style.top = `${Math.max(0, Math.floor((availH - scaledH) / 2))}px`;
    } else {
      const scale = Math.min(1, availW / result.width);
      inner.style.transform = `scale(${scale})`;
      inner.style.left = '0px';
      inner.style.top = '0px';
      wrapEl.style.height = `${Math.max(120, Math.round(result.height * scale))}px`;
    }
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
        job_title: '',
        job_badge: '',
        location_line: '',
        fact_pills: [],
        bg_veil_opacity: 30,
        bg_veil_tone: 'light',
        band_opacity: 96
      }
    },
    review: {
      activeAdIndex: 0,
      format: '4x5',
      expandedPrimary: false,
      selectedIndices: {},
      draftComments: {},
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

  function resolveImageSrc(imgVal) {
    const v = String(imgVal || '').trim();
    if (!v) return '';
    if (v.startsWith('blob:') || v.startsWith('http://') || v.startsWith('https://') || v.startsWith('/')) {
      return v;
    }
    return `/ads-review/${slug}/${v}`;
  }

  for (const adItem of (studioData.ads || [])) {
    const rawSlots = adItem.slots || {};
    adItem.slots = {
      ...rawSlots,
      kicker_ribbon: rawSlots.kicker_ribbon || '',
      job_title: rawSlots.job_title ?? rawSlots.main_headline ?? '',
      job_badge: rawSlots.job_badge || '',
      location_line: rawSlots.location_line ?? studioData.band_meta_text ?? '',
      fact_pills: Array.isArray(rawSlots.fact_pills) ? [...rawSlots.fact_pills] : [],
      show_logo: rawSlots.show_logo !== false,
      bg_veil_opacity: Number(rawSlots.bg_veil_opacity ?? 30),
      bg_veil_tone: rawSlots.bg_veil_tone === 'dark' ? 'dark' : 'light',
      band_opacity: Number(rawSlots.band_opacity ?? 96)
    };
  }

  const initialStudioSnapshot = JSON.parse(JSON.stringify({
    brand_color: normalizeHexColor(studioData.brand_color || '#e30613'),
    ads: studioData.ads || []
  }));

  const titleEl = document.getElementById('client-title');
  const kickerEl = document.getElementById('client-kicker');
  if (titleEl) titleEl.textContent = studioData.client_name || slug;
  if (kickerEl) kickerEl.textContent = `${studioData.role_title || 'Recruiting Ads'} · MXS ADS STUDIO`;

  function getActiveAd() {
    const adsList = studioData.ads || [];
    if (adsList.length === 0) return null;
    if (state.review.activeAdIndex < 0 || state.review.activeAdIndex >= adsList.length) {
      state.review.activeAdIndex = 0;
    }
    return adsList[state.review.activeAdIndex];
  }

  function syncDesignerFromActiveAd() {
    const ad = getActiveAd();
    state.designer.brandColor = normalizeHexColor(studioData.brand_color || '#e30613');
    if (ad) {
      state.designer.heroStyle = ad.hero_style || 'swiss-bau';
      state.designer.imageSrc = resolveImageSrc(ad.image);
      state.designer.slots = ad.slots;
    }
  }

  syncDesignerFromActiveAd();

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
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready.catch(() => {});
  }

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
    noteInput.placeholder = 'z. B. «Foto vom neuen Fahrzeug folgt bis Freitag per WhatsApp.»';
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
        const activeAd = getActiveAd();
        if (activeAd) {
          activeAd.image = item.source === 'pool' ? `pool/${item.filename}` : item.src;
        }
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
    syncDesignerFromActiveAd();
    const activeAd = getActiveAd();
    const adsList = studioData.ads || [];

    const grid = el('div', 'studio-grid-2');

    // Left column: Controls
    const ctrlCard = el('div', 'studio-card');
    ctrlCard.appendChild(el('span', 'studio-kicker', 'CI-FARBBALKEN & BÄNDER'));
    ctrlCard.appendChild(el('h2', 'studio-section-heading', 'Scroll-Stopp-Hierarchie, Transparenz & Safe-Zones'));

    // Anzeigen-Umschalter (synchron mit Tab 3)
    if (adsList.length > 0) {
      const adSelField = el('div', 'studio-field');
      const adSelLr = el('div', 'studio-label-row');
      adSelLr.appendChild(el('span', '', 'Aktive Anzeige (synchron mit Tab 3)'));
      if (activeAd) {
        adSelLr.appendChild(el('span', 'studio-badge', activeAd.id));
      }
      adSelField.appendChild(adSelLr);
      const adSelRow = el('div', 'studio-pill-row');
      adsList.forEach((adItem, idx) => {
        const isAct = state.review.activeAdIndex === idx;
        const adBtn = el('button', `studio-btn ${isAct ? 'studio-btn-primary' : ''}`, `Anzeige ${idx + 1}`);
        adBtn.type = 'button';
        adBtn.dataset.designerAdIndex = String(idx);
        adBtn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
        adBtn.addEventListener('click', () => {
          state.review.activeAdIndex = idx;
          state.review.expandedPrimary = false;
          syncDesignerFromActiveAd();
          renderDesignerTab();
        });
        adSelRow.appendChild(adBtn);
      });
      adSelField.appendChild(adSelRow);
      ctrlCard.appendChild(adSelField);
    }

    // CI Color + WCAG
    const colorField = el('div', 'studio-field');
    colorField.appendChild(el('div', 'studio-label-row', 'Markenfarbe (CI) & WCAG-Kontrast'));
    const colorRow = el('div', 'studio-color-row');
    const picker = document.createElement('input');
    picker.type = 'color';
    picker.id = 'designer-brand-color-picker';
    picker.className = 'studio-color-picker';
    picker.value = state.designer.brandColor;
    const hexInput = el('input', 'studio-input');
    hexInput.id = 'designer-brand-color-hex';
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
    for (const fmtKey of Object.keys(CI_BAND_FORMATS)) {
      const btn = el('button', `studio-btn ${state.designer.format === fmtKey ? 'studio-btn-primary' : ''}`, CI_BAND_FORMATS[fmtKey].shortLabel);
      btn.type = 'button';
      btn.dataset.designerFormat = fmtKey;
      btn.addEventListener('click', () => {
        state.designer.format = fmtKey;
        renderDesignerTab();
      });
      fmtRow.appendChild(btn);
    }
    const szBtn = el('button', `studio-btn ${state.designer.showSafeZones ? 'studio-btn-warn' : ''}`, 'Safe-Zones einblenden');
    szBtn.type = 'button';
    szBtn.id = 'btn-toggle-safezones';
    szBtn.prepend(createLucideIcon('eye', 15));
    szBtn.addEventListener('click', () => {
      state.designer.showSafeZones = !state.designer.showSafeZones;
      renderDesignerTab();
    });
    fmtRow.appendChild(szBtn);

    const isLogoOn = state.designer.slots.show_logo !== false;
    const logoBtn = el(
      'button',
      `studio-btn ${isLogoOn ? 'studio-btn-ok' : ''}`,
      `Firmenlogo im Bild: ${isLogoOn ? 'An' : 'Aus'}`
    );
    logoBtn.type = 'button';
    logoBtn.id = 'btn-toggle-show-logo';
    logoBtn.setAttribute('aria-pressed', isLogoOn ? 'true' : 'false');
    logoBtn.addEventListener('click', () => {
      const nextVal = !(state.designer.slots.show_logo !== false);
      state.designer.slots.show_logo = nextVal;
      if (activeAd && activeAd.slots) {
        activeAd.slots.show_logo = nextVal;
      }
      logoBtn.textContent = `Firmenlogo im Bild: ${nextVal ? 'An' : 'Aus'}`;
      logoBtn.className = `studio-btn ${nextVal ? 'studio-btn-ok' : ''}`;
      logoBtn.setAttribute('aria-pressed', nextVal ? 'true' : 'false');
      updateDesignerPreview();
    });
    fmtRow.appendChild(logoBtn);

    fmtField.appendChild(fmtRow);
    ctrlCard.appendChild(fmtField);

    // Transparenz & 9:16 Safe-Zone-Schleier Sliders
    const sliderBox = el('div', 'studio-slider-group');

    // Balken-Deckkraft (80..100%)
    const bandOpField = el('div', 'studio-field');
    bandOpField.style.marginBottom = '0';
    const bandOpRow = el('div', 'studio-label-row');
    bandOpRow.appendChild(el('span', '', 'CI-Balken-Deckkraft'));
    const bandOpBadge = el('span', 'studio-badge tabular-nums', `${state.designer.slots.band_opacity} %`);
    bandOpBadge.id = 'designer-band-opacity-badge';
    bandOpRow.appendChild(bandOpBadge);
    bandOpField.appendChild(bandOpRow);
    const bandOpRange = document.createElement('input');
    bandOpRange.type = 'range';
    bandOpRange.min = '80';
    bandOpRange.max = '100';
    bandOpRange.step = '1';
    bandOpRange.value = String(state.designer.slots.band_opacity);
    bandOpRange.className = 'studio-range';
    bandOpRange.id = 'designer-band-opacity-range';
    bandOpRange.addEventListener('input', () => {
      state.designer.slots.band_opacity = Number(bandOpRange.value);
      bandOpBadge.textContent = `${state.designer.slots.band_opacity} %`;
      updateDesignerPreview();
    });
    bandOpField.appendChild(bandOpRange);
    sliderBox.appendChild(bandOpField);

    // 9:16 Safe-Zone-Schleier (0..80%) + Ton (Hell / Dunkel)
    const veilField = el('div', 'studio-field');
    veilField.style.marginBottom = '0';
    const veilRow = el('div', 'studio-label-row');
    veilRow.appendChild(el('span', '', '9:16 Safe-Zone-Schleier'));
    const veilBadge = el('span', 'studio-badge tabular-nums', `${state.designer.slots.bg_veil_opacity} %`);
    veilBadge.id = 'designer-veil-opacity-badge';
    veilRow.appendChild(veilBadge);
    veilField.appendChild(veilRow);
    const veilRange = document.createElement('input');
    veilRange.type = 'range';
    veilRange.min = '0';
    veilRange.max = '80';
    veilRange.step = '5';
    veilRange.value = String(state.designer.slots.bg_veil_opacity);
    veilRange.className = 'studio-range';
    veilRange.id = 'designer-veil-opacity-range';
    veilRange.addEventListener('input', () => {
      state.designer.slots.bg_veil_opacity = Number(veilRange.value);
      veilBadge.textContent = `${state.designer.slots.bg_veil_opacity} %`;
      updateDesignerPreview();
    });
    veilField.appendChild(veilRange);

    const toneRow = el('div', 'studio-pill-row');
    toneRow.style.marginTop = '6px';
    const btnLight = el('button', `studio-btn ${state.designer.slots.bg_veil_tone === 'light' ? 'studio-btn-primary' : ''}`, 'Hell');
    btnLight.type = 'button';
    btnLight.id = 'designer-veil-tone-light';
    btnLight.style.padding = '5px 12px';
    btnLight.style.fontSize = '12px';
    const btnDark = el('button', `studio-btn ${state.designer.slots.bg_veil_tone === 'dark' ? 'studio-btn-primary' : ''}`, 'Dunkel');
    btnDark.type = 'button';
    btnDark.id = 'designer-veil-tone-dark';
    btnDark.style.padding = '5px 12px';
    btnDark.style.fontSize = '12px';
    btnLight.addEventListener('click', () => {
      state.designer.slots.bg_veil_tone = 'light';
      btnLight.className = 'studio-btn studio-btn-primary';
      btnDark.className = 'studio-btn';
      updateDesignerPreview();
    });
    btnDark.addEventListener('click', () => {
      state.designer.slots.bg_veil_tone = 'dark';
      btnDark.className = 'studio-btn studio-btn-primary';
      btnLight.className = 'studio-btn';
      updateDesignerPreview();
    });
    toneRow.appendChild(btnLight);
    toneRow.appendChild(btnDark);
    veilField.appendChild(toneRow);
    sliderBox.appendChild(veilField);

    ctrlCard.appendChild(sliderBox);

    // Hero-Style Presets
    const presetField = el('div', 'studio-field');
    presetField.appendChild(el('div', 'studio-label-row', 'Stil-Preset (4 Varianten)'));
    const presetGrid = el('div', 'studio-preset-grid');
    for (const preset of Object.values(HERO_STYLE_PRESETS)) {
      const pBtn = el('button', `studio-preset-btn ${state.designer.heroStyle === preset.id ? 'is-active' : ''}`);
      pBtn.type = 'button';
      pBtn.appendChild(el('strong', '', preset.name));
      pBtn.appendChild(el('span', 'studio-muted', preset.description));
      pBtn.addEventListener('click', () => {
        state.designer.heroStyle = preset.id;
        if (activeAd) activeAd.hero_style = preset.id;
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
      if (activeAd) {
        activeAd.image = sanitizeImageForExport(imgSelect.value, getAllPoolItems(), slug);
      }
      updateDesignerPreview();
    });
    imgField.appendChild(imgSelect);
    ctrlCard.appendChild(imgField);

    // Scroll-Stopp-Hierarchie Slots
    const makeSlotInput = (key, label, maxLen, val) => {
      const f = el('div', 'studio-field');
      const lr = el('div', 'studio-label-row');
      lr.appendChild(el('span', '', label));
      const cnt = el('span', 'studio-badge tabular-nums', `${String(val || '').length}/${maxLen}`);
      lr.appendChild(cnt);
      f.appendChild(lr);
      const inp = el('input', 'studio-input');
      inp.id = `slot-input-${key}`;
      inp.value = val || '';
      inp.addEventListener('input', () => {
        state.designer.slots[key] = inp.value;
        cnt.textContent = `${inp.value.length}/${maxLen}`;
        cnt.className = `studio-badge tabular-nums ${inp.value.length > maxLen ? 'is-warn' : ''}`;
        updateDesignerPreview();
      });
      f.appendChild(inp);
      ctrlCard.appendChild(f);
    };

    makeSlotInput('kicker_ribbon', SLOT_LIMITS.kicker_ribbon.label, SLOT_LIMITS.kicker_ribbon.max, state.designer.slots.kicker_ribbon);
    makeSlotInput('job_title', SLOT_LIMITS.job_title.label, SLOT_LIMITS.job_title.max, state.designer.slots.job_title);
    makeSlotInput('job_badge', SLOT_LIMITS.job_badge.label, SLOT_LIMITS.job_badge.max, state.designer.slots.job_badge);
    makeSlotInput('location_line', SLOT_LIMITS.location_line.label, SLOT_LIMITS.location_line.max, state.designer.slots.location_line);

    const pillsField = el('div', 'studio-field');
    const pillsLr = el('div', 'studio-label-row');
    pillsLr.appendChild(el('span', '', 'Fakten-Punkte (max. 3, getrennt mit | )'));
    const pillsVal = (state.designer.slots.fact_pills || []).join(' | ');
    const pillsCnt = el('span', 'studio-badge tabular-nums', `${(state.designer.slots.fact_pills || []).join('').length}/${SLOT_LIMITS.fact_pills.maxTotalChars}`);
    pillsLr.appendChild(pillsCnt);
    pillsField.appendChild(pillsLr);
    const pillsInp = el('input', 'studio-input');
    pillsInp.id = 'slot-input-fact_pills';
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

    // JSON Export (rewrites blob: to pool/<filename>) + Zuruecksetzen
    const actionRow = el('div', 'studio-pill-row');
    const exportBtn = el('button', 'studio-btn studio-btn-primary', 'Konfiguration als JSON exportieren');
    exportBtn.type = 'button';
    exportBtn.id = 'btn-export-designer-json';
    exportBtn.prepend(createLucideIcon('download', 16));
    const resetBtn = el('button', 'studio-btn studio-btn-ghost', 'Zurücksetzen');
    resetBtn.type = 'button';
    resetBtn.id = 'btn-reset-designer-ad';
    resetBtn.addEventListener('click', () => {
      const idx = state.review.activeAdIndex;
      const origAd = (initialStudioSnapshot.ads || [])[idx];
      studioData.brand_color = initialStudioSnapshot.brand_color;
      if (origAd && studioData.ads && studioData.ads[idx]) {
        studioData.ads[idx] = JSON.parse(JSON.stringify(origAd));
      }
      syncDesignerFromActiveAd();
      renderDesignerTab();
    });
    actionRow.appendChild(exportBtn);
    actionRow.appendChild(resetBtn);

    const exportOutput = document.createElement('pre');
    exportOutput.id = 'designer-export-output';
    exportOutput.className = 'matrix-item';
    exportOutput.style.display = 'none';
    exportOutput.style.marginTop = '12px';
    exportBtn.addEventListener('click', () => {
      const safeImage = sanitizeImageForExport(state.designer.imageSrc, getAllPoolItems(), slug);
      const payload = {
        client_slug: slug,
        ad_id: activeAd ? activeAd.id : '',
        brand_color: state.designer.brandColor,
        hero_style: state.designer.heroStyle,
        format: state.designer.format,
        image: safeImage,
        slots: state.designer.slots
      };
      exportOutput.textContent = JSON.stringify(payload, null, 2);
      exportOutput.style.display = 'block';
    });
    ctrlCard.appendChild(actionRow);
    ctrlCard.appendChild(exportOutput);

    // Right column: Live Scaled Preview
    const prevCard = el('div', 'studio-card');
    prevCard.appendChild(el('span', 'studio-kicker', 'LIVE RENDERER-VORSCHAU (1:1 CHROMIUM-ENGINE)'));
    const prevHeader = el('div', 'studio-label-row');
    prevHeader.style.marginBottom = '12px';
    prevHeader.appendChild(el('span', '', CI_BAND_FORMATS[state.designer.format].label));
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
        roleTitle: studioData.role_title || '',
        imageSrc: state.designer.imageSrc,
        logoSrc: studioData.logo ? `/ads-review/${slug}/${studioData.logo}` : '',
        bandMetaText: studioData.band_meta_text || '',
        bandBadgeText: studioData.band_badge_text || '60-Sek.-Check',
        showSafeZones: state.designer.showSafeZones,
        slots: state.designer.slots
      });
      fitBadge.textContent = `Berufstitel: ${res.fittedFontPx}px`;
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
      studioData.brand_color = state.designer.brandColor;
      hexInput.value = state.designer.brandColor;
      updateWcagBadge();
      updateDesignerPreview();
    });
    hexInput.addEventListener('change', () => {
      state.designer.brandColor = normalizeHexColor(hexInput.value, state.designer.brandColor);
      studioData.brand_color = state.designer.brandColor;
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

  function getSelectedForAd(adId) {
    if (!state.review.selectedIndices[adId]) {
      state.review.selectedIndices[adId] = { primary: 0, headline: 0, description: 0 };
    }
    return state.review.selectedIndices[adId];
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
        syncDesignerFromActiveAd();
        renderReviewTab();
      });
      stepper.appendChild(btn);
    });
    panel.appendChild(stepper);

    const ad = ads[state.review.activeAdIndex] || ads[0];
    const sel = getSelectedForAd(ad.id);
    const activePrimary = String((ad.primary_texts || [])[sel.primary] || (ad.primary_texts || [])[0] || '');
    const activeHeadline = String((ad.headlines || [])[sel.headline] || (ad.headlines || [])[0] || ad.title || '');
    const activeDescription = String((ad.descriptions || [])[sel.description] || (ad.descriptions || [])[0] || '');
    const isStoryMode = state.review.format === '9x16';

    const grid = el('div', 'studio-grid-2');

    // Left: Realistisches Smartphone-Gehaeuse (.phone-frame)
    const phoneCard = el('div', 'studio-card');
    phoneCard.appendChild(el('span', 'studio-kicker', isStoryMode ? 'SMARTPHONE-VORSCHAU (9:16 VOLLBILD-STORY)' : 'SMARTPHONE-VORSCHAU (META FEED)'));
    const fmtRow = el('div', 'studio-pill-row');
    fmtRow.style.marginBottom = '14px';
    for (const fk of Object.keys(CI_BAND_FORMATS)) {
      const fb = el('button', `studio-btn ${state.review.format === fk ? 'studio-btn-primary' : ''}`, CI_BAND_FORMATS[fk].shortLabel);
      fb.type = 'button';
      fb.dataset.reviewFormat = fk;
      fb.addEventListener('click', () => {
        state.review.format = fk;
        renderReviewTab();
      });
      fmtRow.appendChild(fb);
    }
    phoneCard.appendChild(fmtRow);

    const phoneFrame = el('div', 'phone-frame');
    phoneFrame.id = 'review-phone-frame';

    // Hardware Statusbar + Dynamic Island
    const statusBar = el('div', 'phone-statusbar');
    statusBar.appendChild(el('span', 'tabular-nums', '09:41'));
    statusBar.appendChild(el('span', 'phone-island'));
    statusBar.appendChild(createPhoneStatusIcons());
    phoneFrame.appendChild(statusBar);

    const phoneScreen = el('div', `phone-screen ${isStoryMode ? 'is-story' : 'is-feed'}`);
    phoneScreen.id = 'review-phone-screen';
    if (!isStoryMode) {
      phoneScreen.tabIndex = 0;
      phoneScreen.setAttribute('aria-label', 'Scrollbare Smartphone-Feed-Vorschau');
    }
    const phoneStageWrap = el('div', 'creative-scale-wrap');
    phoneStageWrap.id = 'review-phone-stage-wrap';

    if (isStoryMode) {
      // 9:16 Vollbild-Story-Screen
      phoneScreen.appendChild(phoneStageWrap);

      // Oberes Story-Overlay (<= 12.5 %)
      const topOverlay = el('div', 'story-overlay-top');
      const progTrack = el('div', 'story-progress-track');
      for (let s = 0; s < 3; s++) {
        progTrack.appendChild(el('div', `story-progress-seg ${s <= state.review.activeAdIndex ? 'is-done' : ''}`));
      }
      topOverlay.appendChild(progTrack);

      const hRow = el('div', 'story-header-row');
      if (studioData.logo) {
        const avMini = document.createElement('img');
        avMini.className = 'story-avatar-mini';
        avMini.src = `/ads-review/${slug}/${studioData.logo}`;
        avMini.alt = studioData.client_name || slug;
        hRow.appendChild(avMini);
      }
      const hTxt = el('div');
      hTxt.appendChild(el('div', 'meta-phone-page', studioData.meta_page?.page_name || studioData.client_name));
      hTxt.appendChild(el('div', 'meta-phone-sponsored', 'Gesponsert'));
      hRow.appendChild(hTxt);
      topOverlay.appendChild(hRow);
      phoneScreen.appendChild(topOverlay);

      // Unteres Text-/CTA-Overlay (<= 23.9 %, innerhalb 460px Safe-Zone)
      const bottomOverlay = el('div', 'story-overlay-bottom');
      bottomOverlay.appendChild(el('div', 'story-overlay-headline', activeHeadline));
      const snippet = activePrimary.split('\n').filter(Boolean)[0] || '';
      if (snippet) {
        bottomOverlay.appendChild(el('div', 'story-overlay-sub', snippet));
      }
      const storyCta = el('div', 'story-overlay-cta', ad.cta_label || 'Jetzt bewerben');
      storyCta.prepend(createLucideIcon('chevronUp', 14));
      bottomOverlay.appendChild(storyCta);
      phoneScreen.appendChild(bottomOverlay);
    } else {
      // Feed-Modus (4:5 / 1:1)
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
      phoneScreen.appendChild(phHead);

      // Primary text with 125-char truncation
      const primaryBox = el('div', 'meta-phone-primary');
      primaryBox.id = 'review-phone-primary-text';
      if (!state.review.expandedPrimary && activePrimary.length > 125) {
        primaryBox.appendChild(document.createTextNode(activePrimary.slice(0, 125).trimEnd() + '… '));
        const moreBtn = el('button', 'meta-more-btn', 'Mehr anzeigen');
        moreBtn.type = 'button';
        moreBtn.addEventListener('click', () => {
          state.review.expandedPrimary = true;
          renderReviewTab();
        });
        primaryBox.appendChild(moreBtn);
      } else {
        primaryBox.appendChild(document.createTextNode(activePrimary));
        if (activePrimary.length > 125) {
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
      phoneScreen.appendChild(primaryBox);

      phoneStageWrap.style.borderRadius = '0';
      phoneStageWrap.style.borderLeft = 'none';
      phoneStageWrap.style.borderRight = 'none';
      phoneScreen.appendChild(phoneStageWrap);

      const phFooter = el('div', 'meta-phone-footer');
      const phFootTxt = el('div', 'meta-phone-footer-text');
      phFootTxt.appendChild(el('div', 'meta-phone-sponsored phone-feed-domain', studioData.destination_display || 'www.unsere-stellen.ch'));
      const hlEl = el('div', 'meta-phone-page', activeHeadline);
      hlEl.id = 'review-phone-headline';
      phFootTxt.appendChild(hlEl);
      const descEl = el('div', 'meta-phone-sponsored', activeDescription);
      descEl.id = 'review-phone-description';
      phFootTxt.appendChild(descEl);
      phFooter.appendChild(phFootTxt);
      phFooter.appendChild(el('div', 'meta-phone-cta', ad.cta_label || 'Jetzt bewerben'));
      phoneScreen.appendChild(phFooter);
    }

    phoneFrame.appendChild(phoneScreen);

    // Home Indicator
    const homeInd = el('div', 'phone-home-indicator');
    homeInd.appendChild(el('div', 'phone-home-pill'));
    phoneFrame.appendChild(homeInd);

    phoneCard.appendChild(phoneFrame);
    grid.appendChild(phoneCard);

    // Right: Decision Form + History + Clickable 5x5x5 Matrix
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
    commentArea.value = state.review.draftComments[ad.id] || '';
    commentArea.addEventListener('input', () => {
      state.review.draftComments[ad.id] = commentArea.value;
    });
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
          brand_color: studioData.brand_color,
          selected_variants: sel
        }
      });
      state.review.draftComments[ad.id] = '';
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

    // Events history (filtered on active ad.id + __pool__, strictly textContent against Stored-XSS!)
    const validAdIds = new Set(ads.map((a) => a.id));
    validAdIds.add('__pool__');
    const visibleEvents = state.review.events.filter((ev) => validAdIds.has(ev.ad_id));

    const histTitle = el('div', 'studio-kicker', 'LETZTE RÜCKMELDUNGEN');
    histTitle.style.marginTop = '18px';
    decisionCard.appendChild(histTitle);
    const evList = el('div', 'feedback-events-list');
    evList.id = 'review-events-list';
    if (visibleEvents.length === 0) {
      evList.appendChild(el('p', 'studio-muted', 'Noch keine Rückmeldungen für die aktuellen Anzeigen erfasst.'));
    } else {
      for (const ev of visibleEvents.slice(0, 12)) {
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

    // Clickable 5x5x5 Dynamic Creative Matrix
    const matrixCard = el('div', 'studio-card');
    matrixCard.appendChild(el('span', 'studio-kicker', 'META DYNAMIC CREATIVE (5×5×5 VARIANTEN · ANKLICKBAR)'));
    matrixCard.appendChild(el('h3', 'studio-section-heading', 'Text-Variante im Handy testen'));

    const renderGroup = (title, items, fieldKey) => {
      const lr = el('div', 'studio-label-row');
      lr.appendChild(el('span', '', title));
      lr.appendChild(el('span', 'studio-badge tabular-nums', `Aktiv: #${sel[fieldKey] + 1}`));
      matrixCard.appendChild(lr);

      const box = el('div', 'matrix-list');
      box.style.marginTop = '6px';
      (items || []).forEach((txt, i) => {
        const isSel = sel[fieldKey] === i;
        const itemBtn = el('button', `matrix-item matrix-item-btn ${isSel ? 'is-selected' : ''}`, `${i + 1}. ${txt}`);
        itemBtn.type = 'button';
        itemBtn.dataset.group = fieldKey;
        itemBtn.dataset.index = String(i);
        itemBtn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
        itemBtn.addEventListener('click', () => {
          sel[fieldKey] = i;
          if (fieldKey === 'primary') {
            state.review.expandedPrimary = false;
          }
          renderReviewTab();
        });
        box.appendChild(itemBtn);
      });
      matrixCard.appendChild(box);
    };
    renderGroup('Primärtexte (5)', ad.primary_texts, 'primary');
    renderGroup('Überschriften (5)', ad.headlines, 'headline');
    renderGroup('Beschreibungen (5)', ad.descriptions, 'description');
    rightCol.appendChild(matrixCard);

    grid.appendChild(rightCol);
    panel.appendChild(grid);

    // Render scaled stage inside phone-frame
    attachScaledStage(
      phoneStageWrap,
      {
        format: state.review.format,
        heroStyle: ad.hero_style || 'swiss-bau',
        brandColor: studioData.brand_color || '#e30613',
        brandName: studioData.client_name,
        roleTitle: studioData.role_title || '',
        imageSrc: resolveImageSrc(ad.image),
        logoSrc: studioData.logo ? `/ads-review/${slug}/${studioData.logo}` : '',
        bandMetaText: studioData.band_meta_text || '',
        bandBadgeText: studioData.band_badge_text || '60-Sek.-Check',
        showSafeZones: false,
        slots: ad.slots || {}
      },
      { fitBoth: isStoryMode }
    );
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
