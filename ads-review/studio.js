import {
  CI_BAND_FORMATS,
  HERO_STYLE_PRESETS,
  SLOT_LIMITS,
  computeContrastText,
  normalizeBgFocus,
  normalizeHexColor,
  renderCreativeIntoContainer,
  validateSlotCounts
} from '/ads-review/shared/creative-engine.js?v=c3.2';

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
  chevronUp: ['M18 15l-6-6-6 6'],
  'chevron-down': ['M6 9l6 6 6-6'],
  'map-pin': ['M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z', 'M12 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  layers: ['M12 2L2 7l10 5 10-5-10-5z', 'M2 17l10 5 10-5', 'M2 12l10 5 10-5'],
  messageSquare: ['M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z'],
  refresh: ['M23 4v6h-6', 'M1 20v-6h6', 'M3.51 9a9 9 0 0 1 14.85-3.36L23 10', 'M1 14l4.64 4.36A9 9 0 0 0 20.49 15'],
  archive: ['M21 8v13H3V8', 'M1 3h22v5H1z', 'M10 12h4'],
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
  users: ['M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M23 21v-2a4 4 0 0 0-3-3.87', 'M16 3.13a4 4 0 0 1 0 7.75'],
  userPlus: ['M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2', 'M12.5 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z', 'M20 8v6', 'M23 11h-6'],
  key: ['M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4'],
  copy: ['M9 9h13v13H9z', 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
  lock: ['M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M7 11V7a5 5 0 0 1 10 0v4']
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

function svgEl(tag, attrs = {}, textContent) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v !== undefined && v !== null) {
      node.setAttribute(k, String(v));
    }
  }
  if (textContent !== undefined && textContent !== null) {
    node.textContent = String(textContent);
  }
  return node;
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const la1 = Number(lat1);
  const lo1 = Number(lon1);
  const la2 = Number(lat2);
  const lo2 = Number(lon2);
  if (!Number.isFinite(la1) || !Number.isFinite(lo1) || !Number.isFinite(la2) || !Number.isFinite(lo2)) {
    return Infinity;
  }
  const R = 6371.0;
  const p1 = (la1 * Math.PI) / 180;
  const p2 = (la2 * Math.PI) / 180;
  const dp = ((la2 - la1) * Math.PI) / 180;
  const dl = ((lo2 - lo1) * Math.PI) / 180;
  const a = Math.sin(dp / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(Math.max(0, a))));
}

function formatChfCompact(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return 'CHF 0.\u2013';
  const rounded = Math.round(num * 100) / 100;
  if (Math.abs(rounded - Math.round(rounded)) < 0.005) {
    return `CHF ${Math.round(rounded)}.\u2013`;
  }
  return `CHF ${rounded.toFixed(2)}`;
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

const REVIEWER_NAME_STORAGE_PREFIX = 'mxs_ads_reviewer_name:';

const FIELD_SINGULAR = {
  primary: 'Primärtext',
  headline: 'Überschrift',
  description: 'Beschreibung'
};

function loadSavedReviewerName(slug) {
  try {
    const raw = window.localStorage.getItem(`${REVIEWER_NAME_STORAGE_PREFIX}${slug}`);
    return raw ? String(raw).slice(0, 80) : '';
  } catch {
    return '';
  }
}

function saveReviewerName(slug, name) {
  try {
    const clean = String(name || '').slice(0, 80);
    if (clean.trim()) {
      window.localStorage.setItem(`${REVIEWER_NAME_STORAGE_PREFIX}${slug}`, clean);
    } else {
      window.localStorage.removeItem(`${REVIEWER_NAME_STORAGE_PREFIX}${slug}`);
    }
  } catch {
    // Ignore storage errors (private mode / quota)
  }
}

function extractEventAuthor(ev) {
  const authName = ev?.selected_config?.authenticated_user?.display_name;
  if (typeof authName === 'string' && authName.trim()) {
    return authName.trim().slice(0, 80);
  }
  const raw = ev?.selected_config?.author_name;
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, 80);
}

function extractCopyNoteMeta(ev) {
  const sc = ev?.selected_config;
  if (!sc || typeof sc !== 'object' || sc.kind !== 'copy_note') return null;
  if (!['primary', 'headline', 'description'].includes(sc.target_field)) return null;
  const rawIdx = sc.target_index;
  if (typeof rawIdx === 'boolean' || rawIdx === null || rawIdx === undefined || rawIdx === '') {
    return null;
  }
  if (typeof rawIdx === 'string' && rawIdx.trim() === '') {
    return null;
  }
  const idx = typeof rawIdx === 'number' ? rawIdx : Number(rawIdx);
  if (!Number.isInteger(idx) || idx < 1 || idx > 5) return null;
  return {
    authorName: extractEventAuthor(ev),
    targetField: sc.target_field,
    targetLabel: FIELD_SINGULAR[sc.target_field],
    targetIndex: idx
  };
}

function extractDesignNoteMeta(ev) {
  const sc = ev?.selected_config;
  if (!sc || typeof sc !== 'object' || sc.kind !== 'design_note') return null;
  if (!['4x5', '1x1', '9x16'].includes(sc.format)) return null;
  return {
    authorName: extractEventAuthor(ev),
    format: sc.format,
    formatLabel: CI_BAND_FORMATS[sc.format].shortLabel
  };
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

function generateSecurePassword(length = 16) {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%&*-_';
  const all = upper + lower + digits + symbols;
  const targetLen = Math.max(12, Number(length) || 16);
  const rand = new Uint32Array(targetLen + 4);
  crypto.getRandomValues(rand);
  const chars = [
    upper[rand[0] % upper.length],
    lower[rand[1] % lower.length],
    digits[rand[2] % digits.length],
    symbols[rand[3] % symbols.length]
  ];
  for (let i = 4; i < targetLen; i++) {
    chars.push(all[rand[i] % all.length]);
  }
  const shuffleRand = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleRand);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = shuffleRand[i] % (i + 1);
    const tmp = chars[i];
    chars[i] = chars[j];
    chars[j] = tmp;
  }
  return chars.join('');
}

function openUsersManagementModal(clientsLoader) {
  const existing = document.getElementById('ads-users-modal');
  if (existing) existing.remove();

  let isSaving = false;
  let usersLoadSeq = 0;
  let getAbortController = null;
  let oneTimeCredentials = null;
  let users = [];
  let currentUserId = null;
  let clientChoices = Array.isArray(clientsLoader) ? clientsLoader : [];

  const backdrop = el('div', 'studio-modal-backdrop');
  backdrop.id = 'ads-users-modal';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'ads-users-modal-title');

  const modal = el('div', 'studio-modal');
  backdrop.appendChild(modal);

  const header = el('div', 'studio-modal-header');
  const titleWrap = el('div');
  titleWrap.appendChild(el('span', 'studio-kicker', 'SUPERUSER-VERWALTUNG'));
  const titleEl = el('h2', 'studio-section-heading', 'Zugänge & Passwörter');
  titleEl.id = 'ads-users-modal-title';
  titleEl.style.marginBottom = '0';
  titleWrap.appendChild(titleEl);
  header.appendChild(titleWrap);

  const closeBtn = el('button', 'studio-btn studio-btn-ghost studio-modal-close', 'Schliessen');
  closeBtn.type = 'button';
  closeBtn.id = 'btn-close-users-modal';
  closeBtn.prepend(createLucideIcon('x', 16));
  header.appendChild(closeBtn);
  modal.appendChild(header);

  // Create form
  const form = el('form', 'users-create-form');
  form.id = 'users-create-form';
  form.appendChild(el('span', 'studio-kicker', 'NEUEN ZUGANG ANLEGEN'));

  const formGrid = el('div', 'users-form-grid');

  const nameField = el('div', 'studio-field');
  const nameLabel = el('label', 'studio-label-row');
  nameLabel.setAttribute('for', 'user-create-display-name');
  nameLabel.appendChild(el('span', '', 'Anzeigename'));
  nameField.appendChild(nameLabel);
  const nameInput = el('input', 'studio-input');
  nameInput.type = 'text';
  nameInput.id = 'user-create-display-name';
  nameInput.maxLength = 80;
  nameInput.required = true;
  nameInput.placeholder = 'z. B. Jenny Ettle';
  nameField.appendChild(nameInput);
  formGrid.appendChild(nameField);

  const userField = el('div', 'studio-field');
  const userLabel = el('label', 'studio-label-row');
  userLabel.setAttribute('for', 'user-create-username');
  userLabel.appendChild(el('span', '', 'Benutzername oder E-Mail'));
  userField.appendChild(userLabel);
  const usernameInput = el('input', 'studio-input');
  usernameInput.type = 'text';
  usernameInput.id = 'user-create-username';
  usernameInput.maxLength = 80;
  usernameInput.required = true;
  usernameInput.autocomplete = 'off';
  usernameInput.placeholder = 'z. B. jenny.ettle oder jenny@je-mi.ch';
  userField.appendChild(usernameInput);
  formGrid.appendChild(userField);

  const roleField = el('div', 'studio-field');
  const roleLabel = el('label', 'studio-label-row');
  roleLabel.setAttribute('for', 'user-create-role');
  roleLabel.appendChild(el('span', '', 'Rolle'));
  roleField.appendChild(roleLabel);
  const roleSelect = el('select', 'studio-select');
  roleSelect.id = 'user-create-role';
  const optClient = el('option', '', 'Kunde (Mandanten-Studio)');
  optClient.value = 'client';
  const optAdmin = el('option', '', 'Alle (Superuser / Admin)');
  optAdmin.value = 'admin';
  roleSelect.appendChild(optClient);
  roleSelect.appendChild(optAdmin);
  roleField.appendChild(roleSelect);
  formGrid.appendChild(roleField);

  const slugField = el('div', 'studio-field');
  const slugLabel = el('label', 'studio-label-row');
  slugLabel.setAttribute('for', 'user-create-slug');
  slugLabel.appendChild(el('span', '', 'Mandant'));
  slugField.appendChild(slugLabel);
  const slugSelect = el('select', 'studio-select');
  slugSelect.id = 'user-create-slug';
  slugField.appendChild(slugSelect);
  formGrid.appendChild(slugField);

  const pwField = el('div', 'studio-field users-form-field-full');
  const pwLabel = el('label', 'studio-label-row');
  pwLabel.setAttribute('for', 'user-create-password');
  pwLabel.appendChild(el('span', '', 'Passwort (mind. 10 Zeichen)'));
  pwField.appendChild(pwLabel);
  const pwRow = el('div', 'users-pw-row');
  const pwInput = el('input', 'studio-input');
  pwInput.type = 'text';
  pwInput.id = 'user-create-password';
  pwInput.maxLength = 128;
  pwInput.required = true;
  pwInput.autocomplete = 'off';
  pwInput.placeholder = 'Mindestens 10 Zeichen oder Zufalls-Passwort erzeugen';
  pwRow.appendChild(pwInput);
  const genPwBtn = el('button', 'studio-btn', 'Zufalls-Passwort');
  genPwBtn.type = 'button';
  genPwBtn.id = 'btn-generate-password';
  genPwBtn.prepend(createLucideIcon('key', 16));
  pwRow.appendChild(genPwBtn);
  pwField.appendChild(pwRow);
  formGrid.appendChild(pwField);

  form.appendChild(formGrid);

  const formActions = el('div', 'users-form-actions');
  formActions.appendChild(el('span', 'studio-muted', 'Der Benutzername «admin» bleibt für den Notfall-Zugang reserviert.'));
  const createBtn = el('button', 'studio-btn studio-btn-primary', 'Benutzer anlegen');
  createBtn.type = 'submit';
  createBtn.id = 'btn-create-user';
  createBtn.prepend(createLucideIcon('userPlus', 16));
  formActions.appendChild(createBtn);
  form.appendChild(formActions);
  modal.appendChild(form);

  const statusBox = el('div', 'studio-status-banner');
  statusBox.id = 'users-modal-status';
  statusBox.style.display = 'none';
  statusBox.style.marginBottom = '14px';
  modal.appendChild(statusBox);

  const credsBox = el('div', 'credentials-copy-box');
  credsBox.id = 'users-credentials-box';
  credsBox.style.display = 'none';
  modal.appendChild(credsBox);

  const listWrap = el('div', 'users-table-wrap');
  listWrap.id = 'users-list-wrap';
  modal.appendChild(listWrap);

  function showStatus(type, text) {
    statusBox.className = `studio-status-banner ${type === 'ok' ? 'is-ok' : 'is-err'}`;
    statusBox.textContent = text;
    statusBox.style.display = 'block';
  }

  function clearStatus() {
    statusBox.style.display = 'none';
    statusBox.textContent = '';
  }

  function populateSlugOptions() {
    const prev = slugSelect.value;
    clearNode(slugSelect);
    const list = clientChoices.length > 0
      ? clientChoices
      : [{ slug: 'hochuli-zimmermann', name: 'Hochuli Schlossrued AG' }];
    for (const c of list) {
      if (!c || !c.slug) continue;
      const opt = el('option', '', `${c.name ? c.name + ' (' + c.slug + ')' : c.slug}`);
      opt.value = c.slug;
      slugSelect.appendChild(opt);
    }
    if (prev && Array.from(slugSelect.options).some((o) => o.value === prev)) {
      slugSelect.value = prev;
    } else if (slugSelect.options.length > 0) {
      slugSelect.value = slugSelect.options[0].value;
    }
  }

  function syncRoleSlugState() {
    if (roleSelect.value === 'admin') {
      slugSelect.value = '';
      slugSelect.disabled = true;
    } else {
      slugSelect.disabled = false;
      if (!slugSelect.value && slugSelect.options.length > 0) {
        slugSelect.value = slugSelect.options[0].value;
      }
    }
  }

  function syncControlsDisabled() {
    closeBtn.disabled = isSaving;
    createBtn.disabled = isSaving;
    genPwBtn.disabled = isSaving;
    modal.querySelectorAll('button[data-user-action]').forEach((b) => {
      if (b.dataset.selfProtected === 'true') {
        b.disabled = true;
      } else {
        b.disabled = isSaving;
      }
    });
  }

  function renderCredentialsBox() {
    clearNode(credsBox);
    if (!oneTimeCredentials) {
      credsBox.style.display = 'none';
      return;
    }
    credsBox.style.display = 'block';
    const top = el('div', 'credentials-copy-header');
    const titlePart = el('div');
    titlePart.appendChild(el('span', 'studio-kicker', 'EINMALIGE ZUGANGSDATEN'));
    titlePart.appendChild(el('strong', '', `${oneTimeCredentials.displayName} (${oneTimeCredentials.actionLabel})`));
    top.appendChild(titlePart);

    const copyBtn = el('button', 'studio-btn studio-btn-ok users-btn-sm', 'Zugangsdaten kopieren');
    copyBtn.type = 'button';
    copyBtn.id = 'btn-copy-credentials';
    copyBtn.prepend(createLucideIcon('copy', 15));
    copyBtn.addEventListener('click', async () => {
      const copyPayload = [
        `mXs Ads Studio – Zugangsdaten für ${oneTimeCredentials.displayName}`,
        `Login-URL: ${oneTimeCredentials.loginUrl}`,
        `Benutzername: ${oneTimeCredentials.username}`,
        `Passwort: ${oneTimeCredentials.password}`
      ].join('\n');
      try {
        await navigator.clipboard.writeText(copyPayload);
        copyBtn.textContent = 'Kopiert';
        copyBtn.prepend(createLucideIcon('check', 15));
      } catch {
        showStatus('ok', 'Zugangsdaten sind oben markiert und bereit zum manuellen Kopieren.');
      }
    });
    top.appendChild(copyBtn);
    credsBox.appendChild(top);

    const grid = el('div', 'credentials-grid');
    grid.appendChild(el('span', 'credentials-label', 'Login-URL'));
    grid.appendChild(el('code', 'credentials-mono', oneTimeCredentials.loginUrl));
    grid.appendChild(el('span', 'credentials-label', 'Benutzername'));
    grid.appendChild(el('code', 'credentials-mono', oneTimeCredentials.username));
    grid.appendChild(el('span', 'credentials-label', 'Passwort'));
    const pwCode = el('code', 'credentials-mono', oneTimeCredentials.password);
    pwCode.id = 'credentials-plain-password';
    grid.appendChild(pwCode);
    credsBox.appendChild(grid);
  }

  function renderUsersTable() {
    clearNode(listWrap);
    if (!Array.isArray(users) || users.length === 0) {
      listWrap.appendChild(el('p', 'studio-muted', 'Noch keine individuellen Benutzer angelegt.'));
      return;
    }
    const table = el('table', 'users-table');
    const thead = el('thead');
    const headRow = el('tr');
    for (const h of ['Name', 'Benutzername', 'Mandant / Rolle', 'Letzter Login', 'Status', 'Aktionen']) {
      headRow.appendChild(el('th', '', h));
    }
    thead.appendChild(headRow);
    table.appendChild(thead);

    const tbody = el('tbody');
    for (const u of users) {
      const isSelf = Boolean(currentUserId && u.id === currentUserId);
      const tr = el('tr');
      tr.dataset.userId = u.id;

      const tdName = el('td', '', u.display_name || '');
      tdName.setAttribute('data-label', 'Name');
      tr.appendChild(tdName);

      const tdUser = el('td', '', u.username || '');
      tdUser.setAttribute('data-label', 'Benutzername');
      tr.appendChild(tdUser);

      const tdScope = el('td', '', u.role === 'admin' ? 'Alle (Admin)' : (u.client_slug || '–'));
      tdScope.setAttribute('data-label', 'Mandant / Rolle');
      tr.appendChild(tdScope);

      const tdLogin = el('td', 'tabular-nums', u.last_login_at ? formatDateCh(u.last_login_at) : 'Noch nie');
      tdLogin.setAttribute('data-label', 'Letzter Login');
      tr.appendChild(tdLogin);

      const tdStatus = el('td');
      tdStatus.setAttribute('data-label', 'Status');
      tdStatus.appendChild(el('span', `studio-badge ${u.is_active ? 'is-ok' : 'is-danger'}`, u.is_active ? 'Aktiv' : 'Gesperrt'));
      tr.appendChild(tdStatus);

      const tdAct = el('td');
      tdAct.setAttribute('data-label', 'Aktionen');
      const actWrap = el('div', 'users-actions-cell');

      const resetBtn = el('button', 'studio-btn users-btn-sm', 'Passwort neu');
      resetBtn.type = 'button';
      resetBtn.dataset.userAction = 'reset-password';
      if (isSelf) resetBtn.dataset.selfProtected = 'true';
      resetBtn.disabled = isSelf || isSaving;
      resetBtn.prepend(createLucideIcon('key', 14));
      resetBtn.addEventListener('click', () => handleResetPassword(u));
      actWrap.appendChild(resetBtn);

      const toggleBtn = el('button', `studio-btn users-btn-sm ${u.is_active ? 'studio-btn-warn' : 'studio-btn-ok'}`, u.is_active ? 'Sperren' : 'Entsperren');
      toggleBtn.type = 'button';
      toggleBtn.dataset.userAction = 'toggle-active';
      if (isSelf) toggleBtn.dataset.selfProtected = 'true';
      toggleBtn.disabled = isSelf || isSaving;
      toggleBtn.prepend(createLucideIcon('lock', 14));
      toggleBtn.addEventListener('click', () => handleToggleActive(u));
      actWrap.appendChild(toggleBtn);

      tdAct.appendChild(actWrap);
      tr.appendChild(tdAct);
      tbody.appendChild(tr);
    }
    table.appendChild(tbody);
    listWrap.appendChild(table);
  }

  async function loadUsers() {
    if (getAbortController) {
      getAbortController.abort();
    }
    const controller = new AbortController();
    getAbortController = controller;
    const seq = ++usersLoadSeq;
    try {
      const data = await fetchJsonStrict('/api/ads-review-users', { signal: controller.signal });
      if (seq !== usersLoadSeq) return;
      users = Array.isArray(data?.users) ? data.users : [];
      currentUserId = data?.current_user_id || null;
      renderUsersTable();
    } catch (err) {
      if (err?.name === 'AbortError' || seq !== usersLoadSeq) return;
      showStatus('err', err.message || 'Benutzerliste konnte nicht geladen werden.');
    } finally {
      if (seq === usersLoadSeq) {
        getAbortController = null;
      }
    }
  }

  async function handleResetPassword(u) {
    if (isSaving) return;
    clearStatus();
    const newPassword = generateSecurePassword(16);
    isSaving = true;
    syncControlsDisabled();
    try {
      const res = await fetchJsonStrict('/api/ads-review-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'reset_password',
          user_id: u.id,
          password: newPassword
        })
      });
      const updated = res.user || u;
      oneTimeCredentials = {
        actionLabel: 'Neues Passwort gesetzt',
        displayName: updated.display_name || u.display_name,
        username: updated.username || u.username,
        loginUrl: `${window.location.origin}/ads-review/${updated.client_slug ? updated.client_slug + '/' : ''}`,
        password: newPassword
      };
      renderCredentialsBox();
      showStatus('ok', `Passwort für «${updated.username}» zurückgesetzt. Bisherige Sitzungen wurden sofort beendet.`);
      await loadUsers();
    } catch (err) {
      showStatus('err', err.message || 'Passwort konnte nicht zurückgesetzt werden.');
    } finally {
      isSaving = false;
      syncControlsDisabled();
    }
  }

  async function handleToggleActive(u) {
    if (isSaving) return;
    clearStatus();
    isSaving = true;
    syncControlsDisabled();
    try {
      const nextActive = !u.is_active;
      await fetchJsonStrict('/api/ads-review-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'set_active',
          user_id: u.id,
          is_active: nextActive
        })
      });
      showStatus('ok', nextActive ? `Zugang «${u.username}» wieder freigeschaltet.` : `Zugang «${u.username}» sofort gesperrt.`);
      await loadUsers();
    } catch (err) {
      showStatus('err', err.message || 'Status konnte nicht geändert werden.');
    } finally {
      isSaving = false;
      syncControlsDisabled();
    }
  }

  function closeModal() {
    if (isSaving) return;
    if (getAbortController) {
      getAbortController.abort();
      getAbortController = null;
    }
    oneTimeCredentials = null;
    clearNode(credsBox);
    pwInput.value = '';
    document.removeEventListener('keydown', onKeyDown);
    backdrop.remove();
  }

  function onKeyDown(e) {
    if (e.key === 'Escape') {
      closeModal();
    }
  }

  closeBtn.addEventListener('click', closeModal);
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeModal();
  });
  document.addEventListener('keydown', onKeyDown);

  roleSelect.addEventListener('change', syncRoleSlugState);
  genPwBtn.addEventListener('click', () => {
    pwInput.value = generateSecurePassword(16);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (isSaving) return;
    clearStatus();
    const displayName = nameInput.value.trim();
    const username = usernameInput.value.trim().toLowerCase();
    const role = roleSelect.value;
    const clientSlug = role === 'client' ? slugSelect.value.trim().toLowerCase() : null;
    const rawPassword = pwInput.value;

    if (displayName.length < 2) {
      showStatus('err', 'Bitte einen Anzeigenamen (mind. 2 Zeichen) eingeben.');
      nameInput.focus();
      return;
    }
    if (username.length < 3 || username === 'admin') {
      showStatus('err', username === 'admin'
        ? 'Der Benutzername «admin» ist für den Notfall-Zugang reserviert.'
        : 'Bitte einen gültigen Benutzernamen (mind. 3 Zeichen) eingeben.');
      usernameInput.focus();
      return;
    }
    if (rawPassword.length < 10) {
      showStatus('err', 'Das Passwort muss mindestens 10 Zeichen umfassen.');
      pwInput.focus();
      return;
    }
    if (role === 'client' && !clientSlug) {
      showStatus('err', 'Bitte einen Mandanten auswählen.');
      slugSelect.focus();
      return;
    }

    isSaving = true;
    syncControlsDisabled();
    try {
      const res = await fetchJsonStrict('/api/ads-review-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          display_name: displayName,
          username,
          role,
          client_slug: clientSlug,
          password: rawPassword
        })
      });
      const created = res.user;
      oneTimeCredentials = {
        actionLabel: 'Neu angelegt',
        displayName: created.display_name,
        username: created.username,
        loginUrl: `${window.location.origin}/ads-review/${created.client_slug ? created.client_slug + '/' : ''}`,
        password: rawPassword
      };
      renderCredentialsBox();
      nameInput.value = '';
      usernameInput.value = '';
      pwInput.value = '';
      showStatus('ok', `Zugang «${created.username}» angelegt. Zugangsdaten einmalig kopieren.`);
      await loadUsers();
    } catch (err) {
      showStatus('err', err.message || 'Benutzer konnte nicht angelegt werden.');
    } finally {
      isSaving = false;
      syncControlsDisabled();
    }
  });

  populateSlugOptions();
  syncRoleSlugState();
  document.body.appendChild(backdrop);

  if (typeof clientsLoader === 'function') {
    Promise.resolve(clientsLoader()).then((list) => {
      if (Array.isArray(list) && list.length > 0) {
        clientChoices = list;
        populateSlugOptions();
        syncRoleSlugState();
      }
    }).catch(() => {});
  }

  loadUsers();
}

function wireManageUsersButton(clientsLoader) {
  const btn = document.getElementById('btn-manage-users');
  if (!btn) return null;
  if (!btn.dataset.wired) {
    btn.dataset.wired = 'true';
    btn.addEventListener('click', () => {
      openUsersManagementModal(clientsLoader);
    });
  }
  return btn;
}

function setManageUsersVisibility(visible, clientsLoader) {
  const btn = wireManageUsersButton(clientsLoader);
  if (!btn) return;
  if (visible) {
    btn.hidden = false;
    if (!btn.querySelector('svg')) {
      btn.prepend(createLucideIcon('users', 16));
    }
  } else {
    btn.hidden = true;
  }
}

async function initAdminMode() {
  wireLogoutButton();
  const grid = document.getElementById('admin-clients-grid');
  const scopeBadge = document.getElementById('session-scope-badge');
  let adminClients = [];
  const loadClientsList = async () => {
    if (adminClients.length > 0) return adminClients;
    const data = await fetchJsonStrict('/ads-review/clients.json');
    adminClients = Array.isArray(data?.clients) ? data.clients : [];
    return adminClients;
  };
  try {
    const sess = await fetchJsonStrict('/api/ads-review-auth');
    if (scopeBadge) {
      const displayName = sess?.user?.display_name ? `${sess.user.display_name} · ` : '';
      scopeBadge.textContent = sess?.scope === '*' ? `${displayName}Admin (Vollzugriff)` : (sess?.scope || 'Admin');
    }
    setManageUsersVisibility(sess?.scope === '*', loadClientsList);
  } catch (err) {
    if (err?.status === 401) {
      window.location.reload();
      return;
    }
  }
  try {
    const clients = await loadClientsList();
    clearNode(grid);
    for (const c of clients) {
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
    sessionUser: null,
    studioData: null,
    activeTab: 'pool',
    localDroppedPhotos: [],
    ui: {
      compassExpanded: typeof window !== 'undefined' ? window.innerWidth >= 960 : true,
      activeCircleIdx: null,
      selectedPlaceName: null
    },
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
        bg_pos_x: 50,
        bg_pos_y: 35,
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
      lastMessage: null,
      reviewerName: loadSavedReviewerName(slug),
      openNoteKey: null,
      drawerNeedsAuthorInput: false,
      itemNoteDrafts: {},
      itemNoteError: null,
      designNoteDrafts: {},
      designNoteGen: {},
      designNoteError: null,
      generalError: null,
      poolNoteDraft: '',
      feedbackLoadSeq: 0
    },
    releases: {
      items: [],
      filter: 'all',
      isLoading: false,
      error: null,
      loadedOnce: false,
      loadSeq: 0,
      abortController: null
    }
  };
  const isAdminSession = () => state.sessionScope === '*';

  try {
    const sess = await fetchJsonStrict('/api/ads-review-auth');
    if (sess && sess.scope) state.sessionScope = sess.scope;
    state.sessionUser = sess?.user || null;
    if (typeof sess?.user?.display_name === 'string' && sess.user.display_name.trim()) {
      state.review.reviewerName = sess.user.display_name.trim().slice(0, 80);
    }
  } catch (err) {
    if (err?.status === 401) {
      window.location.reload();
      return;
    }
  }
  const scopeBadge = document.getElementById('session-scope-badge');
  if (scopeBadge) {
    const displayName = state.sessionUser?.display_name ? `${state.sessionUser.display_name} · ` : '';
    scopeBadge.textContent = isAdminSession()
      ? `${displayName}Admin (Alle Mandanten)`
      : `${displayName}Kunden-Freigabe`;
  }
  setManageUsersVisibility(isAdminSession(), async () => {
    try {
      const data = await fetchJsonStrict('/ads-review/clients.json');
      if (Array.isArray(data?.clients) && data.clients.length > 0) return data.clients;
    } catch {
      // Fallback
    }
    return [{ slug, name: state.studioData?.client_name || slug }];
  });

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
    const normFocus = normalizeBgFocus(rawSlots);
    adItem.slots = {
      ...rawSlots,
      kicker_ribbon: rawSlots.kicker_ribbon || '',
      job_title: rawSlots.job_title ?? rawSlots.main_headline ?? '',
      job_badge: rawSlots.job_badge || '',
      location_line: rawSlots.location_line ?? studioData.band_meta_text ?? '',
      fact_pills: Array.isArray(rawSlots.fact_pills) ? [...rawSlots.fact_pills] : [],
      show_logo: rawSlots.show_logo !== false,
      bg_pos_x: normFocus.x,
      bg_pos_y: normFocus.y,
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
      const normFocus = normalizeBgFocus(ad.slots);
      ad.slots.bg_pos_x = normFocus.x;
      ad.slots.bg_pos_y = normFocus.y;
      state.designer.slots = ad.slots;
    } else {
      const normFocus = normalizeBgFocus(state.designer.slots);
      state.designer.slots.bg_pos_x = normFocus.x;
      state.designer.slots.bg_pos_y = normFocus.y;
    }
  }

  syncDesignerFromActiveAd();

  async function refreshFeedback() {
    const seq = ++state.review.feedbackLoadSeq;
    try {
      const fb = await fetchJsonStrict(`/api/ads-review-feedback?slug=${encodeURIComponent(slug)}`);
      if (seq !== state.review.feedbackLoadSeq) return;
      state.review.events = Array.isArray(fb.events) ? fb.events : [];
      state.review.adStatuses = (fb.ad_statuses && typeof fb.ad_statuses === 'object') ? fb.ad_statuses : {};
    } catch (err) {
      if (seq !== state.review.feedbackLoadSeq) return;
      state.review.lastMessage = { type: 'err', text: `Feedback-Server nicht erreichbar: ${err.message}` };
    }
  }

  async function refreshReleases() {
    if (state.releases.abortController) {
      state.releases.abortController.abort();
    }
    const controller = new AbortController();
    state.releases.abortController = controller;
    const seq = ++state.releases.loadSeq;
    state.releases.isLoading = true;
    state.releases.error = null;
    if (state.activeTab === 'releases') renderReleasesTab();

    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const data = await fetchJsonStrict(
        `/api/ads-review-releases?slug=${encodeURIComponent(slug)}&limit=50`,
        { signal: controller.signal }
      );
      if (seq !== state.releases.loadSeq) return;
      state.releases.items = Array.isArray(data?.releases) ? data.releases : [];
      state.releases.loadedOnce = true;
    } catch (err) {
      if (seq !== state.releases.loadSeq) return;
      state.releases.error = err?.name === 'AbortError'
        ? 'Zeitüberschreitung beim Laden der Meta-Freigaben (8 Sek.). Bitte erneut versuchen.'
        : `Meta-Freigaben konnten nicht geladen werden: ${err.message}`;
    } finally {
      clearTimeout(timer);
      if (seq === state.releases.loadSeq) {
        state.releases.isLoading = false;
        state.releases.abortController = null;
        if (state.activeTab === 'releases') renderReleasesTab();
      }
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

  async function submitFeedbackEvent({ adId, decision, comment, selectedConfig, targetKey }) {
    const allowedAdIds = new Set((studioData.ads || []).map((a) => a.id).concat(['__pool__']));
    if (!allowedAdIds.has(adId)) {
      state.review.lastMessage = { type: 'err', text: 'Ungültige Anzeigen-ID.' };
      return false;
    }
    if (state.review.isSubmitting) return false;
    state.review.isSubmitting = true;
    const reqKey = `${adId}::${decision}::${targetKey || 'general'}`;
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
      return true;
    } catch (err) {
      if (err.name === 'AbortError') {
        await refreshFeedback();
        const found = state.review.events.some((ev) => ev.request_id === requestId);
        if (found) {
          state.review.pendingRequests.delete(reqKey);
          state.review.lastMessage = { type: 'ok', text: 'Verbindung war langsam – Rückmeldung wurde bereits verbucht.' };
          return true;
        }
        state.review.lastMessage = { type: 'err', text: 'Zeitüberschreitung beim Speichern. Bitte erneut klicken (kein Duplikat).' };
        return false;
      }
      state.review.lastMessage = { type: 'err', text: `Speichern fehlgeschlagen: ${err.message}` };
      return false;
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
    const poolIntroText = isAdminSession()
      ? 'Lokale Bilder werden direkt im Browser auf min(Breite, Höhe) geprüft und in Tab 2 als Vorschau geladen – ohne Server-Upload.'
      : 'Lokale Bilder werden direkt im Browser auf min(Breite, Höhe) geprüft – ohne Server-Upload.';
    dropCard.appendChild(el('p', 'studio-muted', poolIntroText));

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
    noteInput.value = state.review.poolNoteDraft || '';
    noteInput.addEventListener('input', () => {
      state.review.poolNoteDraft = noteInput.value;
      state.review.pendingRequests.delete('__pool__::pool_note::general');
    });
    noteRow.appendChild(noteInput);
    const noteBtn = el('button', 'studio-btn studio-btn-primary', 'Bilderpool-Notiz speichern');
    noteBtn.type = 'button';
    noteBtn.id = 'btn-save-pool-note';
    noteBtn.prepend(createLucideIcon('check', 16));
    noteBtn.addEventListener('click', async () => {
      const txt = noteInput.value.trim();
      if (!txt) return;
      noteBtn.disabled = true;
      try {
        const cleanAuthor = state.review.reviewerName.trim();
        const ok = await submitFeedbackEvent({
          adId: '__pool__',
          decision: 'pool_note',
          comment: txt,
          selectedConfig: {
            source: 'tab1_pool_note',
            ...(cleanAuthor ? { author_name: cleanAuthor.slice(0, 80) } : {})
          },
          targetKey: 'general'
        });
        if (ok) {
          state.review.poolNoteDraft = '';
        }
      } finally {
        noteBtn.disabled = false;
        renderPoolTab();
      }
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

      if (isAdminSession()) {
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
      }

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
    if (!activeAd) {
      panel.appendChild(el('div', 'studio-card', 'Keine Anzeigen konfiguriert.'));
      return;
    }
    const adsList = studioData.ads || [];
    const isAdmin = isAdminSession();

    const grid = el('div', 'studio-grid-2');
    const leftCol = el('div');

    // Left column: Controls (Admin) or Read-Only Preview + Design Note Form (Client)
    const ctrlCard = el('div', 'studio-card');
    if (isAdmin) {
      ctrlCard.appendChild(el('span', 'studio-kicker', 'CI-FARBBALKEN & BÄNDER'));
      ctrlCard.appendChild(el('h2', 'studio-section-heading', 'Scroll-Stopp-Hierarchie, Transparenz & Safe-Zones'));
    } else {
      ctrlCard.appendChild(el('span', 'studio-kicker', 'BILD- & DESIGN-VORSCHAU (SCHREIBGESCHÜTZT)'));
      ctrlCard.appendChild(el('h2', 'studio-section-heading', 'Motive, Formate & Design-Anmerkungen'));
    }

    // Right column setup early so Admin sliders can update formatLabelEl + preview without full re-render
    const prevCard = el('div', 'studio-card');
    prevCard.appendChild(el('span', 'studio-kicker', 'LIVE RENDERER-VORSCHAU (1:1 CHROMIUM-ENGINE)'));
    const prevHeader = el('div', 'studio-label-row');
    prevHeader.style.marginBottom = '12px';
    const formatLabelEl = el('span', '', CI_BAND_FORMATS[state.designer.format].label);
    prevHeader.appendChild(formatLabelEl);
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

    // Anzeigen-Umschalter (synchron mit Tab 3)
    if (adsList.length > 0) {
      const adSelField = el('div', 'studio-field');
      const adSelLr = el('div', 'studio-label-row');
      adSelLr.appendChild(el('span', '', 'Aktive Anzeige (synchron mit Tab 3)'));
      adSelLr.appendChild(el('span', 'studio-badge', activeAd.id));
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
          state.review.openNoteKey = null;
          state.review.itemNoteError = null;
          state.review.designNoteError = null;
          state.review.generalError = null;
          state.review.lastMessage = null;
          syncDesignerFromActiveAd();
          renderDesignerTab();
        });
        adSelRow.appendChild(adBtn);
      });
      adSelField.appendChild(adSelRow);
      ctrlCard.appendChild(adSelField);
    }

    // Format selector + Safe-Zone toggle (shared)
    const fmtButtonsMap = new Map();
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
      fmtButtonsMap.set(fmtKey, btn);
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

    if (isAdmin) {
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
    }

    fmtField.appendChild(fmtRow);

    if (isAdmin) {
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

      ctrlCard.appendChild(fmtField);

      // Transparenz & 9:16 Safe-Zone-Schleier Sliders
      const sliderBox = el('div', 'studio-slider-group');

      // Balken-Deckkraft (40..100%, step=1)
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
      bandOpRange.min = '40';
      bandOpRange.max = '100';
      bandOpRange.step = '1';
      bandOpRange.value = String(state.designer.slots.band_opacity);
      bandOpRange.className = 'studio-range';
      bandOpRange.id = 'designer-band-opacity-range';
      const bandOpHint = el(
        'div',
        'designer-slider-hint',
        'Hinweis: Unter 75 % scheint das Foto stark durch – Lesbarkeit prüfen.'
      );
      bandOpHint.id = 'designer-band-opacity-hint';
      bandOpHint.style.display = Number(state.designer.slots.band_opacity) < 75 ? 'block' : 'none';
      bandOpRange.addEventListener('input', () => {
        state.designer.slots.band_opacity = Number(bandOpRange.value);
        bandOpBadge.textContent = `${state.designer.slots.band_opacity} %`;
        bandOpHint.style.display = state.designer.slots.band_opacity < 75 ? 'block' : 'none';
        updateDesignerPreview();
      });
      bandOpField.appendChild(bandOpRange);
      bandOpField.appendChild(bandOpHint);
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

      const ensureStoryFormatForVeil = () => {
        if (state.designer.format !== '9x16') {
          state.designer.format = '9x16';
          for (const [fk, fBtn] of fmtButtonsMap.entries()) {
            fBtn.className = `studio-btn ${fk === '9x16' ? 'studio-btn-primary' : ''}`;
          }
          formatLabelEl.textContent = CI_BAND_FORMATS['9x16'].label;
        }
      };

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
        ensureStoryFormatForVeil();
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
        ensureStoryFormatForVeil();
        updateDesignerPreview();
      });
      btnDark.addEventListener('click', () => {
        state.designer.slots.bg_veil_tone = 'dark';
        btnDark.className = 'studio-btn studio-btn-primary';
        btnLight.className = 'studio-btn';
        ensureStoryFormatForVeil();
        updateDesignerPreview();
      });
      toneRow.appendChild(btnLight);
      toneRow.appendChild(btnDark);
      veilField.appendChild(toneRow);

      const veilHint = el(
        'div',
        'designer-slider-hint',
        'Wirkt im 9:16 Story-Format – Ziehen wechselt automatisch zu 9:16'
      );
      veilHint.id = 'designer-veil-hint';
      veilField.appendChild(veilHint);

      sliderBox.appendChild(veilField);
      ctrlCard.appendChild(sliderBox);

      // Bildfokus-Regler (Horizontal X & Vertikal Y, 0..100%)
      const focusBox = el('div', 'studio-slider-group');
      const curFocus = normalizeBgFocus(state.designer.slots);

      const focusXField = el('div', 'studio-field');
      focusXField.style.marginBottom = '0';
      const focusXRow = el('div', 'studio-label-row');
      focusXRow.appendChild(el('span', '', 'Bildfokus Horizontal (X)'));
      const focusXBadge = el('span', 'studio-badge tabular-nums', `${curFocus.x} %`);
      focusXBadge.id = 'designer-bg-pos-x-badge';
      focusXRow.appendChild(focusXBadge);
      focusXField.appendChild(focusXRow);
      const focusXRange = document.createElement('input');
      focusXRange.type = 'range';
      focusXRange.min = '0';
      focusXRange.max = '100';
      focusXRange.step = '1';
      focusXRange.value = String(curFocus.x);
      focusXRange.className = 'studio-range';
      focusXRange.id = 'designer-bg-pos-x-range';
      focusXRange.addEventListener('input', () => {
        const nextX = Math.max(0, Math.min(100, Number(focusXRange.value)));
        state.designer.slots.bg_pos_x = nextX;
        focusXBadge.textContent = `${nextX} %`;
        updateDesignerPreview();
      });
      focusXField.appendChild(focusXRange);
      focusBox.appendChild(focusXField);

      const focusYField = el('div', 'studio-field');
      focusYField.style.marginBottom = '0';
      const focusYRow = el('div', 'studio-label-row');
      focusYRow.appendChild(el('span', '', 'Bildfokus Vertikal (Y)'));
      const focusYBadge = el('span', 'studio-badge tabular-nums', `${curFocus.y} %`);
      focusYBadge.id = 'designer-bg-pos-y-badge';
      focusYRow.appendChild(focusYBadge);
      focusYField.appendChild(focusYRow);
      const focusYRange = document.createElement('input');
      focusYRange.type = 'range';
      focusYRange.min = '0';
      focusYRange.max = '100';
      focusYRange.step = '1';
      focusYRange.value = String(curFocus.y);
      focusYRange.className = 'studio-range';
      focusYRange.id = 'designer-bg-pos-y-range';
      focusYRange.addEventListener('input', () => {
        const nextY = Math.max(0, Math.min(100, Number(focusYRange.value)));
        state.designer.slots.bg_pos_y = nextY;
        focusYBadge.textContent = `${nextY} %`;
        updateDesignerPreview();
      });
      focusYField.appendChild(focusYRange);
      focusBox.appendChild(focusYField);

      ctrlCard.appendChild(focusBox);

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
          activeAd.hero_style = preset.id;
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
        const chosen = allPool.find((x) => x.src === imgSelect.value);
        if (chosen) {
          activeAd.image = chosen.source === 'pool' ? `pool/${chosen.filename}` : chosen.src;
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

      // JSON Export + Zuruecksetzen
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
          ad_id: activeAd.id,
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

      leftCol.appendChild(ctrlCard);
    } else {
      // Kunden-Modus (strikt Read-Only + Design-Anmerkungen)
      ctrlCard.appendChild(fmtField);

      const roLabel = el('div', 'studio-label-row', 'Aktuelle Bild-Texte & Einstellungen (schreibgeschützt)');
      ctrlCard.appendChild(roLabel);
      const roList = el('div', 'designer-readonly-list');
      const addRoRow = (labelText, valText) => {
        const row = el('div', 'designer-readonly-row');
        row.appendChild(el('span', 'designer-readonly-label', labelText));
        row.appendChild(el('span', 'designer-readonly-val', valText || '–'));
        roList.appendChild(row);
      };
      addRoRow('Kicker', state.designer.slots.kicker_ribbon);
      addRoRow('Berufstitel', state.designer.slots.job_title);
      addRoRow('Titel-Zusatz', state.designer.slots.job_badge);
      addRoRow('Standort', state.designer.slots.location_line);
      addRoRow('Faktenpunkte', (state.designer.slots.fact_pills || []).join(' · '));
      addRoRow('Logo im Bild', state.designer.slots.show_logo !== false ? 'An' : 'Aus');
      const roFocus = normalizeBgFocus(state.designer.slots);
      addRoRow('Bildfokus', `${roFocus.x} % horizontal · ${roFocus.y} % vertikal`);
      ctrlCard.appendChild(roList);
      leftCol.appendChild(ctrlCard);

      // Design-Anmerkungsformular
      const noteCard = el('div', 'studio-card');
      noteCard.appendChild(el('span', 'studio-kicker', 'DESIGN-ANMERKUNG ZU DIESER ANZEIGE'));
      noteCard.appendChild(el('h3', 'studio-section-heading', 'Änderungswunsch zu Motiv oder Format erfassen'));

      const dAuthorField = el('div', 'studio-field');
      const dAuthorLabel = el('label', 'studio-label-row');
      dAuthorLabel.setAttribute('for', 'designer-author-name');
      dAuthorLabel.appendChild(el('span', '', 'Dein Name'));
      dAuthorLabel.appendChild(el('span', 'studio-badge', 'Pflichtfeld'));
      dAuthorField.appendChild(dAuthorLabel);
      const dAuthorInput = el('input', 'studio-input');
      dAuthorInput.type = 'text';
      dAuthorInput.id = 'designer-author-name';
      dAuthorInput.maxLength = 80;
      dAuthorInput.placeholder = 'Dein Name (z. B. Jenny Ettle oder Martin Hochuli)';
      dAuthorInput.value = state.review.reviewerName || '';
      dAuthorField.appendChild(dAuthorInput);
      noteCard.appendChild(dAuthorField);

      const dNoteField = el('div', 'studio-field');
      const dNoteLabel = el('label', 'studio-label-row');
      dNoteLabel.setAttribute('for', 'designer-note-input');
      dNoteLabel.appendChild(el('span', '', `Design-Anmerkung (${CI_BAND_FORMATS[state.designer.format].shortLabel})`));
      dNoteLabel.appendChild(el('span', 'studio-badge', activeAd.id));
      dNoteField.appendChild(dNoteLabel);
      const dNoteInput = el('textarea', 'studio-textarea');
      dNoteInput.id = 'designer-note-input';
      dNoteInput.maxLength = 1000;
      dNoteInput.placeholder = 'z. B. «Bitte Logo oben rechts etwas kleiner oder anderes Baustellen-Foto testen.»';
      dNoteInput.value = state.review.designNoteDrafts[activeAd.id] || '';
      dNoteField.appendChild(dNoteInput);
      noteCard.appendChild(dNoteField);

      const dErrBox = el('div', 'matrix-note-error', state.review.designNoteError || '');
      dErrBox.id = 'designer-note-error';
      dErrBox.style.display = state.review.designNoteError ? 'block' : 'none';
      dErrBox.style.marginBottom = '10px';
      noteCard.appendChild(dErrBox);

      dAuthorInput.addEventListener('input', () => {
        state.review.reviewerName = dAuthorInput.value;
        saveReviewerName(slug, dAuthorInput.value);
        const tab3Author = document.getElementById('review-author-name');
        if (tab3Author && tab3Author.value !== dAuthorInput.value) {
          tab3Author.value = dAuthorInput.value;
        }
        const drawerAuthor = document.getElementById('matrix-note-author-input');
        if (drawerAuthor && drawerAuthor.value !== dAuthorInput.value) {
          drawerAuthor.value = dAuthorInput.value;
        }
        if (state.review.reviewerName.trim().length >= 2) {
          state.review.generalError = null;
          const genErrEl = document.getElementById('review-general-error');
          if (genErrEl) genErrEl.style.display = 'none';
          if (dNoteInput.value.trim().length >= 2) {
            state.review.designNoteError = null;
            dErrBox.style.display = 'none';
          }
        }
      });

      dNoteInput.addEventListener('input', () => {
        state.review.designNoteDrafts[activeAd.id] = dNoteInput.value;
        state.review.designNoteGen[activeAd.id] = (state.review.designNoteGen[activeAd.id] || 0) + 1;
        for (const fk of ['4x5', '1x1', '9x16']) {
          state.review.pendingRequests.delete(`${activeAd.id}::changes_requested::design_note::${fk}`);
        }
        if (dNoteInput.value.trim().length >= 2 && state.review.reviewerName.trim().length >= 2) {
          state.review.designNoteError = null;
          dErrBox.style.display = 'none';
        }
      });

      const dSaveBtn = el('button', 'studio-btn studio-btn-primary', 'Design-Anmerkung speichern');
      dSaveBtn.type = 'button';
      dSaveBtn.id = 'btn-save-design-note';
      dSaveBtn.prepend(createLucideIcon('check', 16));
      dSaveBtn.addEventListener('click', async () => {
        const cleanAuthor = state.review.reviewerName.trim();
        const cleanComment = dNoteInput.value.trim();
        if (cleanAuthor.length < 2) {
          state.review.designNoteError = 'Bitte gib zuerst deinen Namen (mind. 2 Zeichen) ein.';
          renderDesignerTab();
          const inp = document.getElementById('designer-author-name');
          if (inp) inp.focus();
          return;
        }
        if (cleanComment.length < 2) {
          state.review.designNoteError = 'Bitte schreibe eine kurze Design-Anmerkung (mind. 2 Zeichen).';
          renderDesignerTab();
          const inp = document.getElementById('designer-note-input');
          if (inp) inp.focus();
          return;
        }
        state.review.designNoteError = null;
        dSaveBtn.disabled = true;
        const snapshot = {
          adId: activeAd.id,
          format: state.designer.format,
          comment: dNoteInput.value,
          cleanComment: cleanComment.slice(0, 1000),
          author: cleanAuthor.slice(0, 80),
          draftGen: state.review.designNoteGen[activeAd.id] || 0
        };
        try {
          const ok = await submitFeedbackEvent({
            adId: snapshot.adId,
            decision: 'changes_requested',
            comment: snapshot.cleanComment,
            selectedConfig: {
              kind: 'design_note',
              author_name: snapshot.author,
              format: snapshot.format
            },
            targetKey: `design_note::${snapshot.format}`
          });
          if (ok) {
            if (
              (state.review.designNoteGen[snapshot.adId] || 0) === snapshot.draftGen &&
              state.review.designNoteDrafts[snapshot.adId] === snapshot.comment
            ) {
              delete state.review.designNoteDrafts[snapshot.adId];
            }
          } else if (getActiveAd()?.id === snapshot.adId) {
            state.review.designNoteError = state.review.lastMessage?.text || 'Speichern fehlgeschlagen.';
          }
        } finally {
          dSaveBtn.disabled = false;
          if (state.activeTab === 'designer') {
            renderDesignerTab();
          }
        }
      });
      noteCard.appendChild(dSaveBtn);

      if (state.review.lastMessage && state.review.lastMessage.type === 'ok') {
        noteCard.appendChild(el('div', 'studio-status-banner is-ok', state.review.lastMessage.text));
      }

      if (state.review.events.length >= 100) {
        const limitBanner = el(
          'div',
          'studio-status-banner is-warn',
          'Hinweis: Maximal 100 neueste Rückmeldungen geladen – ältere Design-Anmerkungen können ausgeblendet sein.'
        );
        limitBanner.id = 'designer-events-limit-banner';
        limitBanner.style.marginTop = '12px';
        noteCard.appendChild(limitBanner);
      }

      const dNotesTitle = el('div', 'studio-kicker', 'DESIGN-ANMERKUNGEN');
      dNotesTitle.style.marginTop = '18px';
      noteCard.appendChild(dNotesTitle);
      const dNotesList = el('div', 'feedback-events-list');
      dNotesList.id = 'designer-notes-list';
      const adDesignNotes = state.review.events.filter((ev) => {
        if (ev.ad_id !== activeAd.id) return false;
        return Boolean(extractDesignNoteMeta(ev));
      });
      if (adDesignNotes.length === 0) {
        dNotesList.appendChild(el('p', 'studio-muted', 'Noch keine Design-Anmerkungen für diese Anzeige erfasst.'));
      } else {
        for (const ev of adDesignNotes) {
          const meta = extractDesignNoteMeta(ev);
          const row = el('div', 'feedback-event-row');
          const top = el('div', 'studio-label-row');
          const badgeTxt = `${meta.formatLabel}${meta.authorName ? ' · ' + meta.authorName : ''}`;
          top.appendChild(el('span', 'studio-badge is-warn', badgeTxt));
          top.appendChild(el('span', 'studio-muted tabular-nums', formatDateCh(ev.created_at)));
          row.appendChild(top);
          if (ev.comment) {
            row.appendChild(el('div', 'feedback-event-comment', ev.comment));
          }
          dNotesList.appendChild(row);
        }
      }
      noteCard.appendChild(dNotesList);
      leftCol.appendChild(noteCard);
    }

    grid.appendChild(leftCol);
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

  function buildTargetingCompassCard(options = {}) {
    const mode = options.mode === 'compact' ? 'compact' : (options.mode === 'tab' ? 'tab' : 'full');
    const rerenderFn = typeof options.rerenderFn === 'function' ? options.rerenderFn : () => {};
    const adsList = Array.isArray(studioData.ads) ? studioData.ads : [];
    const adsCount = adsList.length;
    const defaults = studioData.meta_defaults && typeof studioData.meta_defaults === 'object'
      ? studioData.meta_defaults
      : {};
    const budgetMode = String(defaults.budget_mode || 'abo').toLowerCase() === 'cbo' ? 'cbo' : 'abo';
    const rawDaily = Number(defaults.daily_budget_chf);
    const dailyBudgetChf = Number.isFinite(rawDaily) && rawDaily > 0 ? rawDaily : 0;
    const totalDailyChf = budgetMode === 'abo' ? Math.max(1, adsCount) * dailyBudgetChf : dailyBudgetChf;

    let budgetBadgeText = 'Budget nach Freigabe';
    if (dailyBudgetChf > 0) {
      if (budgetMode === 'abo' && adsCount > 1) {
        budgetBadgeText = `${adsCount}× ${formatChfCompact(dailyBudgetChf)}/Tag (Total ${formatChfCompact(totalDailyChf)})`;
      } else {
        budgetBadgeText = `${formatChfCompact(dailyBudgetChf)}/Tag (${budgetMode.toUpperCase()})`;
      }
    }

    const rawLocs = defaults?.targeting?.geo_locations?.custom_locations;
    const validLocs = Array.isArray(rawLocs)
      ? rawLocs
          .filter((l) => l && typeof l === 'object')
          .map((l) => ({
            lat: Number(l.latitude),
            lon: Number(l.longitude),
            radius: Number(l.radius)
          }))
          .filter((l) => Number.isFinite(l.lat) && Number.isFinite(l.lon) && Number.isFinite(l.radius) && l.radius > 0)
      : [];

    if (
      state.ui.activeCircleIdx !== null &&
      (!Number.isInteger(state.ui.activeCircleIdx) || state.ui.activeCircleIdx < 0 || state.ui.activeCircleIdx >= validLocs.length)
    ) {
      state.ui.activeCircleIdx = null;
    }

    let radiusBadgeText = 'Regionales Zielgebiet';
    if (validLocs.length > 0) {
      const firstRad = validLocs[0].radius;
      const sameRad = validLocs.every((l) => Math.abs(l.radius - firstRad) < 0.05);
      radiusBadgeText = sameRad
        ? `${validLocs.length}× ${firstRad} km Korridor`
        : `${validLocs.length} Suchkreise`;
    } else {
      const countries = Array.isArray(defaults?.targeting?.geo_locations?.countries)
        ? defaults.targeting.geo_locations.countries.filter(Boolean).join(', ')
        : String(defaults.country || 'CH');
      radiusBadgeText = `Region ${countries || 'CH'}`;
    }

    const destText = String(defaults.destination_url || studioData.destination_display || '').trim();
    const compass = studioData.targeting_compass && typeof studioData.targeting_compass === 'object'
      ? studioData.targeting_compass
      : null;

    // Sauberer Fallback für Mandanten ohne targeting_compass oder ohne custom_locations
    if (!compass || validLocs.length === 0) {
      const fbCard = el('div', 'studio-card compass-card is-fallback');
      fbCard.dataset.compassMode = 'fallback';
      const bar = el('div', 'compass-bar');
      const barLeft = el('div', 'compass-bar-left');
      const titleSpan = el('span', 'compass-title-inline', 'Ausspielungs-Strategie & Zielgebiet');
      titleSpan.prepend(createLucideIcon('map-pin', 16));
      barLeft.appendChild(titleSpan);
      barLeft.appendChild(el('span', 'studio-badge is-ok tabular-nums', budgetBadgeText));
      barLeft.appendChild(el('span', 'studio-badge tabular-nums', radiusBadgeText));
      if (destText) {
        barLeft.appendChild(el('span', 'studio-badge', destText));
      }
      bar.appendChild(barLeft);
      fbCard.appendChild(bar);
      return fbCard;
    }

    const defaultColors = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#38bdf8', '#a855f7'];
    const rawCirclesMeta = Array.isArray(compass.circles_meta) ? compass.circles_meta : [];
    const circles = validLocs.map((loc, idx) => {
      const m = rawCirclesMeta[idx] && typeof rawCirclesMeta[idx] === 'object' ? rawCirclesMeta[idx] : {};
      const code = String(m.code || `K${idx + 1}`).trim();
      return {
        idx,
        code,
        shortLabel: String(m.short_label || code).trim(),
        name: String(m.name || `${code} (${loc.radius} km)`).trim(),
        color: normalizeHexColor(m.color, defaultColors[idx % defaultColors.length]),
        lat: loc.lat,
        lon: loc.lon,
        radius: loc.radius
      };
    });

    const rawPlaces = Array.isArray(compass.places) ? compass.places : [];
    const places = rawPlaces
      .filter((p) => p && typeof p === 'object')
      .map((p) => ({
        name: String(p.name || '').trim(),
        lat: Number(p.lat),
        lon: Number(p.lon),
        type: String(p.type || 'target').toLowerCase(),
        dx: Number.isFinite(Number(p.dx)) ? Number(p.dx) : 0,
        dy: Number.isFinite(Number(p.dy)) ? Number(p.dy) : -9
      }))
      .filter((p) => p.name && Number.isFinite(p.lat) && Number.isFinite(p.lon));

    const evaluatePlace = (pl, circleFilterIdx) => {
      const subset = circleFilterIdx === null ? circles : [circles[circleFilterIdx]].filter(Boolean);
      let bestCircle = subset[0] || circles[0];
      let bestMargin = -Infinity;
      let bestDist = Infinity;
      let coverCount = 0;
      for (const c of subset) {
        const dist = haversineKm(pl.lat, pl.lon, c.lat, c.lon);
        const margin = c.radius - dist;
        if (margin >= 0) coverCount += 1;
        if (margin > bestMargin) {
          bestMargin = margin;
          bestDist = dist;
          bestCircle = c;
        }
      }
      return {
        inside: bestMargin >= 0,
        marginKm: Number.isFinite(bestMargin) ? bestMargin : -99,
        distKm: Number.isFinite(bestDist) ? bestDist : 99,
        bestCircle,
        coverCount
      };
    };

    // Kompakte Zusammenfassung für Tab 4 (4. Bei Meta & Archiv)
    if (mode === 'compact') {
      const compCard = el('div', 'studio-card compass-card is-compact');
      compCard.dataset.compassMode = 'compact';
      const bar = el('div', 'compass-bar');
      const barLeft = el('div', 'compass-bar-left');
      const titleSpan = el('span', 'compass-title-inline', 'Ausspielungs-Strategie & Suchkorridor');
      titleSpan.prepend(createLucideIcon('layers', 16));
      barLeft.appendChild(titleSpan);
      barLeft.appendChild(el('span', 'studio-badge is-ok tabular-nums', budgetBadgeText));
      barLeft.appendChild(el('span', 'studio-badge tabular-nums', radiusBadgeText));
      bar.appendChild(barLeft);

      const jumpBtn = el('button', 'studio-btn compass-toggle-btn', 'Präzisionskarte in Tab 3');
      jumpBtn.type = 'button';
      jumpBtn.dataset.action = 'open-compass-tab3';
      jumpBtn.prepend(createLucideIcon('map-pin', 14));
      jumpBtn.addEventListener('click', () => {
        state.ui.compassExpanded = true;
        switchTab('review');
      });
      bar.appendChild(jumpBtn);
      compCard.appendChild(bar);

      const cGrid = el('div', 'compass-compact-grid');

      const b1 = el('div', 'compass-compact-box');
      b1.appendChild(el('span', 'release-meta-label', 'Kampagnen-Architektur'));
      b1.appendChild(
        el(
          'span',
          'release-meta-value',
          `${compass.strategy_badge || 'ABO-Architektur'} · ${defaults.campaign_name || slug}`
        )
      );
      cGrid.appendChild(b1);

      const b2 = el('div', 'compass-compact-box');
      b2.appendChild(el('span', 'release-meta-label', `${circles.length} Überlappende Suchkreise`));
      b2.appendChild(
        el(
          'span',
          'release-meta-value',
          circles.map((c) => `${c.shortLabel} (${c.radius} km)`).join(' · ')
        )
      );
      cGrid.appendChild(b2);

      const rimHighlights = places
        .filter((p) => p.type === 'target')
        .map((p) => ({ name: p.name, ev: evaluatePlace(p, null) }))
        .filter((x) => x.ev.inside)
        .sort((a, b) => a.ev.marginKm - b.ev.marginKm)
        .slice(0, 4)
        .map((x) => `${x.name} (${x.ev.marginKm.toFixed(1)} km vor Rand)`);
      if (rimHighlights.length > 0) {
        const b3 = el('div', 'compass-compact-box');
        b3.appendChild(el('span', 'release-meta-label', 'Geprüfte Rand-Reserve (Live Haversine)'));
        b3.appendChild(el('span', 'release-meta-value', rimHighlights.join(' · ')));
        cGrid.appendChild(b3);
      }

      if (destText) {
        const b4 = el('div', 'compass-compact-box');
        b4.appendChild(el('span', 'release-meta-label', 'Ziel-Landingpage'));
        b4.appendChild(el('span', 'release-meta-value', destText));
        cGrid.appendChild(b4);
      }

      compCard.appendChild(cGrid);
      return compCard;
    }

    // Vollwertige Schweizer Präzisionskarte (im eigenen Tab 4 immer aufgeklappt)
    const isTabMode = mode === 'tab';
    const isExpanded = isTabMode ? true : Boolean(state.ui.compassExpanded);
    const card = el('div', 'studio-card compass-card');
    card.id = 'review-compass-card';
    card.dataset.compassMode = mode;
    card.dataset.compassExpanded = isExpanded ? 'true' : 'false';

    const bar = el('div', 'compass-bar');
    const barLeft = el('div', 'compass-bar-left');
    const titleSpan = el(
      'span',
      'compass-title-inline',
      isExpanded ? 'Ausspielungs-Strategie & Schweizer Suchkorridor' : 'Suchkorridor & Budget'
    );
    titleSpan.prepend(createLucideIcon('map-pin', 16));
    barLeft.appendChild(titleSpan);
    barLeft.appendChild(el('span', 'studio-badge is-ok tabular-nums', budgetBadgeText));
    barLeft.appendChild(el('span', 'studio-badge tabular-nums', radiusBadgeText));
    if (isExpanded && compass.strategy_badge) {
      barLeft.appendChild(el('span', 'studio-badge', String(compass.strategy_badge)));
    }
    bar.appendChild(barLeft);

    if (!isTabMode) {
      const toggleBtn = el(
        'button',
        'studio-btn compass-toggle-btn',
        isExpanded ? 'Karte ausblenden' : 'Karte anzeigen'
      );
      toggleBtn.type = 'button';
      toggleBtn.id = 'btn-toggle-compass';
      toggleBtn.setAttribute('aria-expanded', isExpanded ? 'true' : 'false');
      toggleBtn.appendChild(createLucideIcon(isExpanded ? 'chevronUp' : 'chevron-down', 15));
      toggleBtn.addEventListener('click', () => {
        state.ui.compassExpanded = !state.ui.compassExpanded;
        rerenderFn();
      });
      bar.appendChild(toggleBtn);
    }
    card.appendChild(bar);

    if (!isExpanded) {
      return card;
    }

    const body = el('div', 'compass-body');

    // Linke Spalte: Massstabsgetreues Inline-SVG (1 km X == 1 km Y)
    const mapWrap = el('div', 'compass-map-wrap');
    const rawBbox = compass.bbox && typeof compass.bbox === 'object' ? compass.bbox : {};
    let minLat = Number(rawBbox.min_lat);
    let maxLat = Number(rawBbox.max_lat);
    let minLon = Number(rawBbox.min_lon);
    let maxLon = Number(rawBbox.max_lon);
    if (
      !Number.isFinite(minLat) ||
      !Number.isFinite(maxLat) ||
      !Number.isFinite(minLon) ||
      !Number.isFinite(maxLon) ||
      maxLon - minLon <= 0.001 ||
      maxLat - minLat <= 0.001
    ) {
      const lats = circles.map((c) => c.lat);
      const lons = circles.map((c) => c.lon);
      minLat = Math.min(...lats) - 0.18;
      maxLat = Math.max(...lats) + 0.18;
      minLon = Math.min(...lons) - 0.28;
      maxLon = Math.max(...lons) + 0.28;
    }

    const centerLat = (minLat + maxLat) / 2;
    const centerLon = (minLon + maxLon) / 2;
    const kmPerDegLat = 111.19;
    const kmPerDegLon = Math.max(10, 111.19 * Math.cos((centerLat * Math.PI) / 180));
    const svgW = 640;
    const svgH = 410;
    const padX = 52;
    const padTop = 30;
    const padBottom = 46;
    const spanLonKm = Math.max(8, (maxLon - minLon) * kmPerDegLon + 8);
    const spanLatKm = Math.max(8, (maxLat - minLat) * kmPerDegLat + 10);
    const pxPerKm = Math.min((svgW - padX * 2) / spanLonKm, (svgH - padTop - padBottom) / spanLatKm);
    const cx = svgW / 2;
    const cy = padTop + (svgH - padTop - padBottom) / 2;

    const projectPt = (lat, lon) => {
      const la = Number(lat);
      const lo = Number(lon);
      if (!Number.isFinite(la) || !Number.isFinite(lo) || !Number.isFinite(pxPerKm) || pxPerKm <= 0) {
        return [cx, cy];
      }
      const x = cx + (lo - centerLon) * kmPerDegLon * pxPerKm;
      const y = cy - (la - centerLat) * kmPerDegLat * pxPerKm;
      return [Number(x.toFixed(1)), Number(y.toFixed(1))];
    };

    const svg = svgEl('svg', {
      viewBox: `0 0 ${svgW} ${svgH}`,
      class: 'compass-svg',
      id: 'review-compass-svg',
      role: 'img',
      'aria-label': 'Schweizer Präzisionskarte der Meta-Suchkreise'
    });

    // Dezentrale 10-km-Rasterlinien
    const step10Px = Math.max(24, 10 * pxPerKm);
    for (let gx = (cx % step10Px); gx < svgW; gx += step10Px) {
      svg.appendChild(
        svgEl('line', {
          x1: gx.toFixed(1),
          y1: '0',
          x2: gx.toFixed(1),
          y2: String(svgH),
          stroke: 'rgba(255,255,255,0.05)',
          'stroke-width': '1'
        })
      );
    }
    for (let gy = (cy % step10Px); gy < svgH - 32; gy += step10Px) {
      svg.appendChild(
        svgEl('line', {
          x1: '0',
          y1: gy.toFixed(1),
          x2: String(svgW),
          y2: gy.toFixed(1),
          stroke: 'rgba(255,255,255,0.05)',
          'stroke-width': '1'
        })
      );
    }

    // Schweizer Seen-Polygone
    const lakes = Array.isArray(compass.lakes) ? compass.lakes : [];
    for (const lk of lakes) {
      if (!lk || !Array.isArray(lk.pts) || lk.pts.length < 3) continue;
      const ptsStr = lk.pts
        .filter((pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1])))
        .map((pt) => projectPt(pt[0], pt[1]).join(','))
        .join(' ');
      if (ptsStr) {
        svg.appendChild(
          svgEl('polygon', {
            points: ptsStr,
            fill: '#38bdf8',
            'fill-opacity': '0.24',
            stroke: '#0284c7',
            'stroke-opacity': '0.50',
            'stroke-width': '1'
          })
        );
      }
    }

    // Autobahnen A1 / A2
    const highways = Array.isArray(compass.highways) ? compass.highways : [];
    for (const hw of highways) {
      if (!hw || !Array.isArray(hw.pts) || hw.pts.length < 2) continue;
      const validPts = hw.pts.filter(
        (pt) => Array.isArray(pt) && pt.length >= 2 && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1]))
      );
      if (validPts.length < 2) continue;
      const d = validPts
        .map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${projectPt(pt[0], pt[1]).join(',')}`)
        .join(' ');
      svg.appendChild(
        svgEl('path', {
          d,
          fill: 'none',
          stroke: '#94a3b8',
          'stroke-opacity': '0.32',
          'stroke-width': '2',
          'stroke-dasharray': '5,4'
        })
      );
      if (hw.name) {
        const [hx, hy] = projectPt(validPts[0][0], validPts[0][1]);
        svg.appendChild(
          svgEl(
            'text',
            {
              x: (hx + 6).toFixed(1),
              y: (hy - 5).toFixed(1),
              'font-size': '10',
              'font-weight': '700',
              fill: '#64748b'
            },
            String(hw.name)
          )
        );
      }
    }

    // 4 überlappende 15-km-Kreise direkt aus meta_defaults.targeting
    const activeCircleIdx = state.ui.activeCircleIdx;
    for (const c of circles) {
      const isShown = activeCircleIdx === null || activeCircleIdx === c.idx;
      const [px, py] = projectPt(c.lat, c.lon);
      const radPx = Math.max(2, c.radius * pxPerKm);
      svg.appendChild(
        svgEl('circle', {
          cx: px.toFixed(1),
          cy: py.toFixed(1),
          r: radPx.toFixed(1),
          fill: c.color,
          'fill-opacity': isShown ? '0.14' : '0.02',
          stroke: c.color,
          'stroke-opacity': isShown ? '0.88' : '0.16',
          'stroke-width': isShown ? '2' : '1'
        })
      );
      if (isShown) {
        svg.appendChild(
          svgEl('circle', {
            cx: px.toFixed(1),
            cy: py.toFixed(1),
            r: '3',
            fill: c.color
          })
        );
      }
    }

    // Live-Auslesezeile vorbereiten
    const readoutEl = el('div', 'compass-readout');
    readoutEl.id = 'compass-live-readout';

    const formatReadoutForPlace = (pl) => {
      const ev = evaluatePlace(pl, activeCircleIdx);
      const scopeLabel = activeCircleIdx === null ? `${ev.coverCount}× gedeckt` : `Kreis ${ev.bestCircle.code}`;
      if (ev.inside) {
        return `${pl.name}: DRIN · ${ev.marginKm.toFixed(1)} km Reserve zum Rand (${ev.distKm.toFixed(1)}/${ev.bestCircle.radius} km zu ${ev.bestCircle.code}, ${scopeLabel})`;
      }
      return `${pl.name}: DRAUSSEN · ${Math.abs(ev.marginKm).toFixed(1)} km ausserhalb von ${ev.bestCircle.code} (Streuverlust vermieden)`;
    };

    const selectedPlaceObj = places.find((p) => p.name === state.ui.selectedPlaceName) || null;
    if (selectedPlaceObj) {
      readoutEl.textContent = formatReadoutForPlace(selectedPlaceObj);
    } else if (activeCircleIdx !== null && circles[activeCircleIdx]) {
      const ac = circles[activeCircleIdx];
      readoutEl.textContent = `${ac.name}: Zentrum ${ac.lat.toFixed(4)}° N, ${ac.lon.toFixed(4)}° E · Radius ${ac.radius} km`;
    } else {
      readoutEl.textContent = `Live aus Meta-Targeting: ${circles.length}× ${circles[0].radius} km Suchkorridor · Ort antippen für exakte Rand-Reserve`;
    }

    // Referenzorte auf der Karte
    for (const pl of places) {
      const [tx, ty] = projectPt(pl.lat, pl.lon);
      const ev = evaluatePlace(pl, activeCircleIdx);
      const isHq = pl.type === 'hq';
      const g = svgEl('g', { style: 'cursor:pointer' });

      let dotColor = '#64748b';
      let dotR = 3.8;
      if (isHq) {
        dotColor = '#ef4444';
        dotR = 5.8;
        g.appendChild(
          svgEl('circle', {
            cx: tx.toFixed(1),
            cy: ty.toFixed(1),
            r: '9.5',
            fill: '#ef4444',
            'fill-opacity': '0.24'
          })
        );
      } else if (ev.inside) {
        dotColor = '#22c55e';
        dotR = 4.6;
      }

      g.appendChild(
        svgEl('circle', {
          cx: tx.toFixed(1),
          cy: ty.toFixed(1),
          r: String(dotR),
          fill: dotColor,
          stroke: '#090d14',
          'stroke-width': '1.4'
        })
      );

      const anchor = pl.dx < -4 ? 'end' : (pl.dx > 4 ? 'start' : 'middle');
      const labelText = isHq ? `${pl.name} (HQ)` : pl.name;
      g.appendChild(
        svgEl(
          'text',
          {
            x: (tx + pl.dx).toFixed(1),
            y: (ty + pl.dy).toFixed(1),
            'text-anchor': anchor,
            'font-family': 'Inter, system-ui, sans-serif',
            'font-size': isHq ? '12' : '11',
            'font-weight': isHq || ev.inside ? '700' : '500',
            fill: isHq ? '#ffffff' : (ev.inside ? '#f1f5f9' : '#64748b')
          },
          labelText
        )
      );

      g.addEventListener('click', () => {
        state.ui.selectedPlaceName = pl.name;
        rerenderFn();
      });
      svg.appendChild(g);
    }

    // Massstabsbalken unten links (15 km Meta Mindest-Radius)
    const refKm = circles[0].radius || 15;
    const barPx = Math.min(180, Math.max(40, refKm * pxPerKm));
    const scaleY = svgH - 16;
    svg.appendChild(svgEl('line', { x1: '16', y1: String(scaleY), x2: (16 + barPx).toFixed(1), y2: String(scaleY), stroke: '#cbd5e1', 'stroke-width': '2' }));
    svg.appendChild(svgEl('line', { x1: '16', y1: String(scaleY - 4), x2: '16', y2: String(scaleY + 4), stroke: '#cbd5e1', 'stroke-width': '2' }));
    svg.appendChild(svgEl('line', { x1: (16 + barPx).toFixed(1), y1: String(scaleY - 4), x2: (16 + barPx).toFixed(1), y2: String(scaleY + 4), stroke: '#cbd5e1', 'stroke-width': '2' }));
    svg.appendChild(
      svgEl(
        'text',
        {
          x: (16 + barPx / 2).toFixed(1),
          y: String(scaleY - 7),
          'text-anchor': 'middle',
          'font-family': 'Inter, system-ui, sans-serif',
          'font-size': '10.5',
          'font-weight': '700',
          fill: '#cbd5e1'
        },
        `${refKm} km (Meta Min.-Radius)`
      )
    );

    // Legende unten rechts
    svg.appendChild(svgEl('circle', { cx: String(svgW - 224), cy: String(scaleY - 1), r: '4.5', fill: '#22c55e' }));
    svg.appendChild(
      svgEl(
        'text',
        {
          x: String(svgW - 215),
          y: String(scaleY + 3),
          'font-family': 'Inter, system-ui, sans-serif',
          'font-size': '10.5',
          fill: '#cbd5e1'
        },
        'Zielort (drin)'
      )
    );
    svg.appendChild(svgEl('circle', { cx: String(svgW - 122), cy: String(scaleY - 1), r: '4', fill: '#64748b' }));
    svg.appendChild(
      svgEl(
        'text',
        {
          x: String(svgW - 113),
          y: String(scaleY + 3),
          'font-family': 'Inter, system-ui, sans-serif',
          'font-size': '10.5',
          fill: '#94a3b8'
        },
        'Grossraum (draussen)'
      )
    );

    mapWrap.appendChild(svg);
    mapWrap.appendChild(readoutEl);
    body.appendChild(mapWrap);

    // Rechte Spalte: Kreis-Filter (Alle + K1..K4) & Live-Orts-Chips
    const side = el('div', 'compass-side');
    side.appendChild(el('span', 'studio-kicker', 'SUCHKREISE FILTERN (META CUSTOM LOCATIONS)'));

    const filterGrid = el('div', 'compass-filter-grid');
    const allBtn = el(
      'button',
      `compass-filter-btn is-span-all ${activeCircleIdx === null ? 'is-active' : ''}`,
      `Alle ${circles.length} Kreise (je ${circles[0].radius} km)`
    );
    allBtn.type = 'button';
    allBtn.dataset.circleFilter = 'all';
    allBtn.setAttribute('aria-pressed', activeCircleIdx === null ? 'true' : 'false');
    allBtn.prepend(createLucideIcon('layers', 14));
    allBtn.addEventListener('click', () => {
      state.ui.activeCircleIdx = null;
      rerenderFn();
    });
    filterGrid.appendChild(allBtn);

    for (const c of circles) {
      const isAct = activeCircleIdx === c.idx;
      const cBtn = el('button', `compass-filter-btn ${isAct ? 'is-active' : ''}`);
      cBtn.type = 'button';
      cBtn.dataset.circleFilter = String(c.idx);
      cBtn.setAttribute('aria-pressed', isAct ? 'true' : 'false');
      const dot = el('span', 'compass-dot');
      dot.style.background = c.color;
      cBtn.appendChild(dot);
      cBtn.appendChild(el('span', '', c.name));
      cBtn.addEventListener('click', () => {
        state.ui.activeCircleIdx = c.idx;
        rerenderFn();
      });
      filterGrid.appendChild(cBtn);
    }
    side.appendChild(filterGrid);

    if (places.length > 0) {
      side.appendChild(el('span', 'studio-kicker', 'RAND-RESERVE PRO ORT (LIVE BERECHNET)'));
      const chipsWrap = el('div', 'compass-places-grid');
      for (const pl of places) {
        const ev = evaluatePlace(pl, activeCircleIdx);
        const isHq = pl.type === 'hq';
        const isSel = state.ui.selectedPlaceName === pl.name;
        const cls = isHq ? 'is-hq' : (ev.inside ? 'is-inside' : 'is-outside');
        const chipTxt = isHq
          ? `${pl.name} · HQ (${ev.marginKm.toFixed(1)} km)`
          : (ev.inside
            ? `${pl.name} · ${ev.marginKm.toFixed(1)} km vor Rand`
            : `${pl.name} · ${Math.abs(ev.marginKm).toFixed(1)} km draussen`);
        const chip = el('button', `compass-place-chip ${cls}${isSel ? ' is-selected' : ''}`, chipTxt);
        chip.type = 'button';
        chip.dataset.placeName = pl.name;
        chip.addEventListener('click', () => {
          state.ui.selectedPlaceName = pl.name;
          rerenderFn();
        });
        chipsWrap.appendChild(chip);
      }
      side.appendChild(chipsWrap);
    }

    body.appendChild(side);
    card.appendChild(body);
    return card;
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
        state.review.openNoteKey = null;
        state.review.itemNoteError = null;
        state.review.designNoteError = null;
        state.review.generalError = null;
        state.review.lastMessage = null;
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
      const storySegCount = Math.max(1, ads.length);
      progTrack.style.gridTemplateColumns = `repeat(${storySegCount}, minmax(0, 1fr))`;
      for (let s = 0; s < storySegCount; s++) {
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

    // Right: Decision Form + History + Read-Only 5x5x5 Matrix with Inline Copy Notes
    const rightCol = el('div');

    const decisionCard = el('div', 'studio-card');
    decisionCard.appendChild(el('span', 'studio-kicker', 'ABNAHME & RÜCKMELDUNG'));
    decisionCard.appendChild(el('h2', 'studio-section-heading', `${ad.hook_label || ad.id}: ${ad.title}`));

    const authorField = el('div', 'studio-field');
    const authorLabelRow = el('label', 'studio-label-row');
    authorLabelRow.setAttribute('for', 'review-author-name');
    authorLabelRow.appendChild(el('span', '', 'Dein Name'));
    authorLabelRow.appendChild(el('span', 'studio-badge', 'Pflichtfeld'));
    authorField.appendChild(authorLabelRow);
    const authorInput = el('input', 'studio-input');
    authorInput.type = 'text';
    authorInput.id = 'review-author-name';
    authorInput.maxLength = 80;
    authorInput.placeholder = 'Dein Name (z. B. Jenny Ettle oder Martin Hochuli)';
    authorInput.value = state.review.reviewerName || '';
    authorInput.addEventListener('input', () => {
      state.review.reviewerName = authorInput.value;
      saveReviewerName(slug, authorInput.value);
      if (state.review.reviewerName.trim().length >= 2) {
        state.review.generalError = null;
        const genErrEl = document.getElementById('review-general-error');
        if (genErrEl) genErrEl.style.display = 'none';
      }
      const drawerAuthorEl = document.getElementById('matrix-note-author-input');
      if (drawerAuthorEl && drawerAuthorEl.value !== authorInput.value) {
        drawerAuthorEl.value = authorInput.value;
      }
    });
    authorField.appendChild(authorInput);
    decisionCard.appendChild(authorField);

    const commentField = el('div', 'studio-field');
    const commentLabel = el('label', 'studio-label-row', 'Anmerkung oder Änderungswunsch (optional)');
    commentLabel.setAttribute('for', 'review-comment-input');
    commentField.appendChild(commentLabel);
    const commentArea = el('textarea', 'studio-textarea');
    commentArea.id = 'review-comment-input';
    commentArea.maxLength = 2000;
    commentArea.placeholder = 'z. B. «Bild und Text passen – gerne so starten.»';
    commentArea.value = state.review.draftComments[ad.id] || '';
    commentArea.addEventListener('input', () => {
      state.review.draftComments[ad.id] = commentArea.value;
      state.review.pendingRequests.delete(`${ad.id}::approved::general`);
      state.review.pendingRequests.delete(`${ad.id}::changes_requested::general`);
    });
    commentField.appendChild(commentArea);
    decisionCard.appendChild(commentField);

    const genErrBox = el('div', 'matrix-note-error', state.review.generalError || '');
    genErrBox.id = 'review-general-error';
    genErrBox.style.display = state.review.generalError ? 'block' : 'none';
    genErrBox.style.marginBottom = '10px';
    decisionCard.appendChild(genErrBox);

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
      const cleanAuthor = state.review.reviewerName.trim();
      if (cleanAuthor.length < 2) {
        state.review.generalError = 'Bitte gib zuerst deinen Namen (mind. 2 Zeichen) ein.';
        renderReviewTab();
        const inp = document.getElementById('review-author-name');
        if (inp) inp.focus();
        return;
      }
      state.review.generalError = null;
      approveBtn.disabled = true;
      changeBtn.disabled = true;
      try {
        const ok = await submitFeedbackEvent({
          adId: ad.id,
          decision,
          comment: commentArea.value.trim(),
          selectedConfig: {
            author_name: cleanAuthor.slice(0, 80),
            format: state.review.format,
            hero_style: ad.hero_style,
            brand_color: studioData.brand_color,
            selected_variants: sel
          },
          targetKey: 'general'
        });
        if (ok) {
          state.review.draftComments[ad.id] = '';
        }
      } finally {
        approveBtn.disabled = false;
        changeBtn.disabled = false;
        renderReviewTab();
      }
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
        const copyMeta = extractCopyNoteMeta(ev);
        const designMeta = extractDesignNoteMeta(ev);
        const author = extractEventAuthor(ev);
        let badgeText;
        if (copyMeta) {
          badgeText = `${ev.ad_id} · ${copyMeta.targetLabel} #${copyMeta.targetIndex}${copyMeta.authorName ? ' · ' + copyMeta.authorName : ''}`;
        } else if (designMeta) {
          badgeText = `${ev.ad_id} · Bild & Design (${designMeta.formatLabel})${designMeta.authorName ? ' · ' + designMeta.authorName : ''}`;
        } else {
          badgeText = `${ev.ad_id} · ${l.text}${author ? ' · ' + author : ''}`;
        }
        top.appendChild(el('span', `studio-badge ${l.cls}`, badgeText));
        top.appendChild(el('span', 'studio-muted tabular-nums', formatDateCh(ev.created_at)));
        row.appendChild(top);
        if (ev.comment) {
          row.appendChild(el('div', 'feedback-event-comment', ev.comment));
        }
        evList.appendChild(row);
      }
    }
    decisionCard.appendChild(evList);
    rightCol.appendChild(decisionCard);

    // Clickable Read-Only 5x5x5 Dynamic Creative Matrix + Inline Copy Notes
    const matrixCard = el('div', 'studio-card');
    matrixCard.appendChild(el('span', 'studio-kicker', 'META DYNAMIC CREATIVE (5×5×5 VARIANTEN · SCHREIBGESCHÜTZT)'));
    matrixCard.appendChild(el('h3', 'studio-section-heading', 'Text-Variante im Handy testen & Anmerkung erfassen'));
    const matrixHint = el('p', 'studio-muted', 'Texte sind schreibgeschützt. Klick auf einen Text lädt die Vorschau; über die Sprechblase rechts kannst du punktgenau eine Anmerkung hinterlassen.');
    matrixHint.style.marginBottom = '12px';
    matrixCard.appendChild(matrixHint);

    if (state.review.events.length >= 100) {
      const limitBanner = el(
        'div',
        'studio-status-banner is-warn',
        'Hinweis: Maximal 100 neueste Rückmeldungen geladen – ältere Baustein-Notizen können ausgeblendet sein.'
      );
      limitBanner.id = 'matrix-events-limit-banner';
      limitBanner.style.marginBottom = '14px';
      matrixCard.appendChild(limitBanner);
    }

    const renderGroup = (title, items, fieldKey) => {
      const lr = el('div', 'studio-label-row');
      lr.appendChild(el('span', '', title));
      lr.appendChild(el('span', 'studio-badge tabular-nums', `Aktiv: #${sel[fieldKey] + 1}`));
      matrixCard.appendChild(lr);

      const box = el('div', 'matrix-list');
      box.style.marginTop = '6px';
      (items || []).forEach((txt, i) => {
        const isSel = sel[fieldKey] === i;
        const noteKey = `${ad.id}::${fieldKey}::${i + 1}`;
        const isDrawerOpen = state.review.openNoteKey === noteKey;
        const itemNotes = state.review.events.filter((ev) => {
          if (ev.ad_id !== ad.id) return false;
          const meta = extractCopyNoteMeta(ev);
          return Boolean(meta && meta.targetField === fieldKey && meta.targetIndex === i + 1);
        });

        const entry = el('div', 'matrix-entry');
        const rowWrap = el('div', 'matrix-item-wrap');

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
        rowWrap.appendChild(itemBtn);

        const noteBtn = el(
          'button',
          `matrix-note-btn${itemNotes.length > 0 ? ' has-notes' : ''}${isDrawerOpen ? ' is-open' : ''}`
        );
        noteBtn.type = 'button';
        noteBtn.dataset.noteKey = noteKey;
        noteBtn.dataset.field = fieldKey;
        noteBtn.dataset.index = String(i + 1);
        noteBtn.setAttribute('aria-expanded', isDrawerOpen ? 'true' : 'false');
        noteBtn.setAttribute('aria-label', `Anmerkung zu ${FIELD_SINGULAR[fieldKey]} #${i + 1}`);
        noteBtn.setAttribute('title', `Anmerkung zu ${FIELD_SINGULAR[fieldKey]} #${i + 1}`);
        noteBtn.appendChild(createLucideIcon('messageSquare', 15));
        if (itemNotes.length > 0) {
          noteBtn.appendChild(el('span', 'tabular-nums', String(itemNotes.length)));
        }
        noteBtn.addEventListener('click', () => {
          if (state.review.openNoteKey === noteKey) {
            state.review.openNoteKey = null;
            state.review.itemNoteError = null;
          } else {
            state.review.openNoteKey = noteKey;
            state.review.itemNoteError = null;
            state.review.drawerNeedsAuthorInput = state.review.reviewerName.trim().length < 2;
          }
          renderReviewTab();
          if (state.review.openNoteKey === noteKey) {
            const focusEl = state.review.drawerNeedsAuthorInput
              ? document.getElementById('matrix-note-author-input')
              : document.querySelector('.matrix-note-drawer .matrix-note-textarea');
            if (focusEl) focusEl.focus();
          }
        });
        rowWrap.appendChild(noteBtn);
        entry.appendChild(rowWrap);

        if (itemNotes.length > 0) {
          const notesList = el('div', 'matrix-inline-notes');
          for (const ev of itemNotes) {
            const meta = extractCopyNoteMeta(ev);
            const noteCard = el('div', 'matrix-inline-note');
            const metaRow = el('div', 'matrix-inline-note-meta');
            metaRow.appendChild(el('strong', '', meta?.authorName || 'Rückmeldung'));
            metaRow.appendChild(el('span', 'studio-muted tabular-nums', formatDateCh(ev.created_at)));
            noteCard.appendChild(metaRow);
            if (ev.comment) {
              noteCard.appendChild(el('div', 'matrix-inline-note-text', ev.comment));
            }
            notesList.appendChild(noteCard);
          }
          entry.appendChild(notesList);
        }

        if (isDrawerOpen) {
          const drawer = el('div', 'matrix-note-drawer');
          drawer.dataset.noteKey = noteKey;
          drawer.appendChild(
            el('div', 'matrix-note-drawer-head', `Anmerkung zu ${FIELD_SINGULAR[fieldKey]} #${i + 1} (Text bleibt unverändert)`)
          );

          if (state.review.drawerNeedsAuthorInput) {
            const drawerAuthorField = el('div', 'studio-field');
            drawerAuthorField.style.marginBottom = '0';
            const drawerAuthorLabel = el('label', 'studio-label-row', 'Dein Name');
            drawerAuthorLabel.setAttribute('for', 'matrix-note-author-input');
            drawerAuthorField.appendChild(drawerAuthorLabel);
            const drawerAuthorInput = el('input', 'studio-input matrix-note-input');
            drawerAuthorInput.type = 'text';
            drawerAuthorInput.id = 'matrix-note-author-input';
            drawerAuthorInput.maxLength = 80;
            drawerAuthorInput.placeholder = 'Dein Name (z. B. Jenny Ettle oder Martin Hochuli)';
            drawerAuthorInput.value = state.review.reviewerName || '';
            drawerAuthorInput.addEventListener('input', () => {
              state.review.reviewerName = drawerAuthorInput.value;
              saveReviewerName(slug, drawerAuthorInput.value);
              const topAuthorEl = document.getElementById('review-author-name');
              if (topAuthorEl && topAuthorEl.value !== drawerAuthorInput.value) {
                topAuthorEl.value = drawerAuthorInput.value;
              }
              if (state.review.reviewerName.trim().length >= 2) {
                state.review.generalError = null;
                const genErrEl = document.getElementById('review-general-error');
                if (genErrEl) genErrEl.style.display = 'none';
                const noteErrEl = drawer.querySelector('.matrix-note-error');
                if (noteErrEl && noteArea.value.trim().length >= 2) {
                  state.review.itemNoteError = null;
                  noteErrEl.style.display = 'none';
                }
              }
            });
            drawerAuthorField.appendChild(drawerAuthorInput);
            drawer.appendChild(drawerAuthorField);
          }

          const noteArea = el('textarea', 'studio-textarea matrix-note-textarea');
          noteArea.maxLength = 1000;
          noteArea.placeholder = 'Was soll an diesem Text angepasst werden?';
          noteArea.value = state.review.itemNoteDrafts[noteKey] || '';
          noteArea.addEventListener('input', () => {
            state.review.itemNoteDrafts[noteKey] = noteArea.value;
            state.review.pendingRequests.delete(`${ad.id}::changes_requested::${noteKey}`);
            if (noteArea.value.trim().length >= 2 && state.review.reviewerName.trim().length >= 2) {
              state.review.itemNoteError = null;
              const noteErrEl = drawer.querySelector('.matrix-note-error');
              if (noteErrEl) noteErrEl.style.display = 'none';
            }
          });
          drawer.appendChild(noteArea);

          if (state.review.itemNoteError) {
            drawer.appendChild(el('div', 'matrix-note-error', state.review.itemNoteError));
          }

          const drawerActions = el('div', 'studio-pill-row');
          const saveNoteBtn = el('button', 'studio-btn studio-btn-primary matrix-note-save-btn', 'Anmerkung speichern');
          saveNoteBtn.type = 'button';
          saveNoteBtn.prepend(createLucideIcon('check', 15));
          const cancelNoteBtn = el('button', 'studio-btn studio-btn-ghost matrix-note-cancel-btn', 'Abbrechen');
          cancelNoteBtn.type = 'button';

          cancelNoteBtn.addEventListener('click', () => {
            state.review.openNoteKey = null;
            state.review.itemNoteError = null;
            renderReviewTab();
          });

          saveNoteBtn.addEventListener('click', async () => {
            const cleanAuthor = state.review.reviewerName.trim();
            const cleanText = noteArea.value.trim();
            if (cleanAuthor.length < 2) {
              state.review.drawerNeedsAuthorInput = true;
              state.review.itemNoteError = 'Bitte gib zuerst deinen Namen (mind. 2 Zeichen) ein.';
              renderReviewTab();
              const inp = document.getElementById('matrix-note-author-input');
              if (inp) inp.focus();
              return;
            }
            if (cleanText.length < 2) {
              state.review.itemNoteError = 'Bitte schreibe eine kurze Anmerkung (mind. 2 Zeichen).';
              renderReviewTab();
              return;
            }
            state.review.itemNoteError = null;
            saveNoteBtn.disabled = true;
            cancelNoteBtn.disabled = true;
            const startedNoteKey = noteKey;
            const startedAdId = ad.id;
            try {
              const ok = await submitFeedbackEvent({
                adId: startedAdId,
                decision: 'changes_requested',
                comment: cleanText.slice(0, 1000),
                selectedConfig: {
                  kind: 'copy_note',
                  author_name: cleanAuthor.slice(0, 80),
                  target_field: fieldKey,
                  target_index: i + 1,
                  target_snapshot: String(txt || '').slice(0, 500),
                  format: state.review.format,
                  selected_variants: sel
                },
                targetKey: startedNoteKey
              });
              if (ok) {
                delete state.review.itemNoteDrafts[startedNoteKey];
                if (state.review.openNoteKey === startedNoteKey && getActiveAd()?.id === startedAdId) {
                  state.review.openNoteKey = null;
                  state.review.itemNoteError = null;
                }
              } else {
                state.review.itemNoteError = state.review.lastMessage?.text || 'Speichern fehlgeschlagen.';
              }
            } finally {
              saveNoteBtn.disabled = false;
              cancelNoteBtn.disabled = false;
              renderReviewTab();
            }
          });

          drawerActions.appendChild(saveNoteBtn);
          drawerActions.appendChild(cancelNoteBtn);
          drawer.appendChild(drawerActions);
          entry.appendChild(drawer);
        }

        box.appendChild(entry);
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

  function releaseStatusMeta(status) {
    if (status === 'live') return { text: 'Studio-Status: Live dokumentiert', cls: 'is-ok' };
    if (status === 'archived') return { text: 'Studio-Status: Archiviert', cls: '' };
    return { text: 'Studio-Status: Pausiert', cls: 'is-warn' };
  }

  function buildReleaseAssetUrl(relPath) {
    if (!relPath || typeof relPath !== 'string') return '';
    const clean = relPath.replace(/^\/+/, '');
    if (!clean) return '';
    const encodedTail = clean.split('/').map((seg) => encodeURIComponent(seg)).join('/');
    return `/ads-review/${encodeURIComponent(slug)}/${encodedTail}`;
  }

  function pickPreviewAsset(frozenAssets) {
    if (!frozenAssets || typeof frozenAssets !== 'object') return null;
    for (const fmt of ['4x5', '1x1', '9x16']) {
      if (frozenAssets[fmt] && typeof frozenAssets[fmt] === 'object') {
        return { fmt, asset: frozenAssets[fmt] };
      }
    }
    const keys = Object.keys(frozenAssets);
    if (keys.length > 0 && frozenAssets[keys[0]] && typeof frozenAssets[keys[0]] === 'object') {
      return { fmt: keys[0], asset: frozenAssets[keys[0]] };
    }
    return null;
  }

  function makeReleaseImgFallback(msg) {
    const fb = el('div', 'release-img-fallback');
    fb.appendChild(createLucideIcon('archive', 22));
    fb.appendChild(el('span', '', msg));
    return fb;
  }

  function renderTargetingTab() {
    const panel = document.getElementById('tab-targeting');
    if (!panel) return;
    clearNode(panel);

    panel.appendChild(buildTargetingCompassCard({ mode: 'tab', rerenderFn: renderTargetingTab }));

    const ads = studioData.ads || [];
    const defaults = studioData.meta_defaults && typeof studioData.meta_defaults === 'object'
      ? studioData.meta_defaults
      : {};
    const rawDaily = Number(defaults.daily_budget_chf);
    const dailyChf = Number.isFinite(rawDaily) && rawDaily > 0 ? rawDaily : 0;
    const budgetMode = String(defaults.budget_mode || 'abo').toLowerCase() === 'cbo' ? 'cbo' : 'abo';

    const adsetsCard = el('div', 'studio-card compass-adsets-card');
    adsetsCard.appendChild(el('span', 'studio-kicker', 'KAMPAGNEN-AUFTEILUNG'));
    adsetsCard.appendChild(el('h3', 'studio-section-heading', 'Aufteilung nach Anzeigengruppen'));
    if (ads.length === 0) {
      adsetsCard.appendChild(el('p', 'studio-muted', 'Keine Anzeigen konfiguriert.'));
    } else {
      const list = el('div', 'compass-adsets-list');
      ads.forEach((ad, idx) => {
        const row = el('div', 'compass-adset-item');
        const left = el('div', 'compass-adset-left');
        left.appendChild(el('span', 'studio-kicker', ad.hook_label || `Anzeige ${idx + 1}`));
        left.appendChild(el('strong', '', ad.title || ad.id));
        row.appendChild(left);

        const right = el('div', 'compass-adset-right');
        const bText = dailyChf > 0
          ? (budgetMode === 'abo' ? `${formatChfCompact(dailyChf)}/Tag` : `CBO (${formatChfCompact(dailyChf)}/Tag gesamt)`)
          : 'Nach Freigabe';
        right.appendChild(el('span', 'studio-badge is-ok tabular-nums', bText));

        const jumpBtn = el('button', 'studio-btn studio-btn-ghost compass-adset-btn', 'In Vorschau öffnen');
        jumpBtn.type = 'button';
        jumpBtn.dataset.adIndex = String(idx);
        jumpBtn.prepend(createLucideIcon('eye', 14));
        jumpBtn.addEventListener('click', () => {
          state.review.activeAdIndex = idx;
          state.review.expandedPrimary = false;
          state.review.openNoteKey = null;
          switchTab('review');
        });
        right.appendChild(jumpBtn);
        row.appendChild(right);
        list.appendChild(row);
      });
      adsetsCard.appendChild(list);
    }
    panel.appendChild(adsetsCard);
  }

  function renderReleasesTab() {
    const panel = document.getElementById('tab-releases');
    if (!panel) return;
    clearNode(panel);

    const allItems = Array.isArray(state.releases.items) ? state.releases.items : [];
    const activePausedCount = allItems.filter((r) => r.status !== 'archived').length;
    const archivedCount = allItems.filter((r) => r.status === 'archived').length;

    const filtered = allItems.filter((r) => {
      if (state.releases.filter === 'active_paused') return r.status !== 'archived';
      if (state.releases.filter === 'archived') return r.status === 'archived';
      return true;
    });

    const headCard = el('div', 'studio-card');
    headCard.appendChild(el('span', 'studio-kicker', 'META ADS HISTORIE (NUR ANSICHT)'));
    headCard.appendChild(el('h2', 'studio-section-heading', '5. Bei Meta & Archiv'));

    const roleHint = isAdminSession()
      ? 'Admin-Ansicht: Steuerung von Live-Schaltung und Archivierung erfolgt über CLI oder Chat durch magnet-Xs (0 Schreibzugriffe aus dem Browser).'
      : 'Kunden-Ansicht (Nur Ansicht): Status-Pflege erfolgt durch magnet-Xs. Alle übergebenen Versionen bleiben unveränderlich dokumentiert.';
    const notice = el('div', 'studio-status-banner', roleHint);
    headCard.appendChild(notice);

    const toolbar = el('div', 'releases-toolbar');
    const filterRow = el('div', 'studio-pill-row');
    const filters = [
      { key: 'all', label: `Alle (${allItems.length})` },
      { key: 'active_paused', label: `Aktiv & Pausiert (${activePausedCount})` },
      { key: 'archived', label: `Archiv (${archivedCount})` }
    ];
    for (const f of filters) {
      const btn = el('button', `studio-btn${state.releases.filter === f.key ? ' is-active' : ''}`, f.label);
      btn.type = 'button';
      btn.dataset.releaseFilter = f.key;
      btn.addEventListener('click', () => {
        state.releases.filter = f.key;
        renderReleasesTab();
      });
      filterRow.appendChild(btn);
    }
    toolbar.appendChild(filterRow);

    const refreshBtn = el('button', 'studio-btn', '');
    refreshBtn.type = 'button';
    refreshBtn.id = 'btn-refresh-releases';
    refreshBtn.disabled = state.releases.isLoading;
    refreshBtn.appendChild(createLucideIcon('refresh', 14));
    refreshBtn.appendChild(el('span', '', state.releases.isLoading ? 'Lädt...' : 'Aktualisieren'));
    refreshBtn.addEventListener('click', () => {
      refreshReleases();
    });
    toolbar.appendChild(refreshBtn);
    headCard.appendChild(toolbar);
    panel.appendChild(headCard);

    if (state.releases.error) {
      panel.appendChild(el('div', 'studio-status-banner is-err', state.releases.error));
    }

    if (state.releases.isLoading && !state.releases.loadedOnce) {
      const loadCard = el('div', 'studio-card');
      loadCard.appendChild(el('p', 'studio-muted', 'Meta-Freigaben werden geladen...'));
      panel.appendChild(loadCard);
      return;
    }

    if (filtered.length === 0) {
      const emptyCard = el('div', 'studio-card');
      const emptyMsg = allItems.length === 0
        ? 'Noch keine Werbeanzeigen an Meta übergeben. Sobald eine Anzeige per CLI übertragen wird, erscheint hier der unveränderliche Nachweis mit Meta-IDs, Budget, UTM-Tags und Bild-Prüfsumme.'
        : 'Keine Einträge in diesem Filter.';
      emptyCard.appendChild(el('p', 'studio-muted', emptyMsg));
      panel.appendChild(emptyCard);
      return;
    }

    const list = el('div', 'releases-list');
    for (const rel of filtered) {
      const card = el('article', 'release-card');
      card.dataset.releaseKey = rel.release_key || '';

      // Left media preview (content-addressed PNG)
      const mediaBox = el('div', 'release-media-box');
      const previewFrame = el('div', 'release-preview-frame');
      const picked = pickPreviewAsset(rel.frozen_assets);
      const imgUrl = picked ? buildReleaseAssetUrl(picked.asset.rel_path) : '';
      if (imgUrl) {
        const img = document.createElement('img');
        img.className = 'release-preview-img';
        img.src = imgUrl;
        img.alt = `${rel.ad_id || 'Anzeige'} v${rel.version || 1} (${picked.fmt})`;
        img.loading = 'lazy';
        img.addEventListener('error', () => {
          clearNode(previewFrame);
          previewFrame.appendChild(makeReleaseImgFallback('Vorschaubild wird nach Deploy sichtbar.'));
        });
        previewFrame.appendChild(img);
      } else {
        previewFrame.appendChild(makeReleaseImgFallback('Bild direkt über Meta Image-Hash referenziert.'));
      }
      mediaBox.appendChild(previewFrame);
      if (picked) {
        const shaShort = picked.asset.sha256 ? `SHA ${String(picked.asset.sha256).slice(0, 12)}` : 'Meta-Hash';
        mediaBox.appendChild(el('div', 'studio-muted tabular-nums', `${picked.fmt} · ${shaShort}`));
      }
      card.appendChild(mediaBox);

      // Right details body
      const body = el('div', 'release-body');
      const head = el('div', 'release-card-head');
      const titleWrap = el('div');
      const payload = rel.frozen_payload && typeof rel.frozen_payload === 'object' ? rel.frozen_payload : {};
      const kickerTxt = payload.hook_label || rel.ad_id || 'Anzeige';
      titleWrap.appendChild(el('span', 'studio-kicker', kickerTxt));
      titleWrap.appendChild(el('h3', 'release-card-title', payload.name || rel.meta_ad_name || rel.ad_id || 'Meta Release'));
      head.appendChild(titleWrap);

      const badges = el('div', 'release-badges');
      badges.appendChild(el('span', 'studio-badge tabular-nums', `v${rel.version || 1}`));
      const stMeta = releaseStatusMeta(rel.status);
      badges.appendChild(el('span', `studio-badge ${stMeta.cls}`.trim(), stMeta.text));
      head.appendChild(badges);
      body.appendChild(head);

      const budgetModeStr = String(rel.budget_mode || 'abo').toUpperCase();
      const budgetChfStr = rel.daily_budget_chf != null
        ? `CHF ${Number(rel.daily_budget_chf).toFixed(2)} / Tag`
        : 'Kampagnen-Laufzeitbudget';
      const metaEntries = [
        { label: 'Release-Key', val: rel.release_key || '-' },
        { label: 'Übergeben am', val: `${formatDateCh(rel.created_at) || '-'} · ${rel.deployed_by || 'cli'}` },
        { label: 'Budget & Gebot', val: `${budgetModeStr} · ${budgetChfStr} · ${rel.bid_strategy || '-'}` },
        { label: 'Region', val: rel.region_summary || '-' },
        { label: 'Meta-Konto', val: rel.meta_account_id || '-' },
        { label: 'Kampagne', val: `${rel.meta_campaign_name || '-'} (ID: ${rel.meta_campaign_id || '-'})` },
        { label: 'AdSet', val: `${rel.meta_adset_name || '-'} (ID: ${rel.meta_adset_id || '-'})` },
        { label: 'Creative / Ad ID', val: `Creative ${rel.meta_creative_id || '-'} / Ad ${rel.meta_ad_id || '-'}` },
        { label: 'Ziel-URL', val: rel.destination_url || '-', wide: true },
        { label: 'UTM-Tags', val: rel.url_tags || '-', wide: true },
        { label: 'Manifest SHA-256', val: rel.manifest_sha256 || '-', wide: true }
      ];

      const metaGrid = el('div', 'release-meta-grid');
      for (const m of metaEntries) {
        const box = el('div', `release-meta-item${m.wide ? ' is-wide' : ''}`);
        box.appendChild(el('span', 'release-meta-label', m.label));
        box.appendChild(el('span', 'release-meta-value', m.val));
        metaGrid.appendChild(box);
      }
      body.appendChild(metaGrid);

      const details = el('details', 'release-details');
      const summary = el('summary', '', '');
      summary.appendChild(el('span', '', 'Eingefrorene 5×5×5-Texte, Slots & Datei-Hashes anzeigen'));
      summary.appendChild(createLucideIcon('shield', 14));
      details.appendChild(summary);

      const dBody = el('div', 'release-details-body');
      const addTextBlock = (title, arr) => {
        if (!Array.isArray(arr) || arr.length === 0) return;
        const blk = el('div');
        blk.appendChild(el('h4', 'release-details-block-title', `${title} (${arr.length})`));
        const ul = el('ol', 'release-details-list');
        for (const item of arr) {
          ul.appendChild(el('li', '', String(item)));
        }
        blk.appendChild(ul);
        dBody.appendChild(blk);
      };

      addTextBlock('Primärtexte', payload.primary_texts);
      addTextBlock('Überschriften', payload.headlines);
      addTextBlock('Beschreibungen', payload.descriptions);

      if (payload.slots && typeof payload.slots === 'object' && Object.keys(payload.slots).length > 0) {
        const slotBlk = el('div');
        slotBlk.appendChild(el('h4', 'release-details-block-title', 'Eingefrorene Creative-Slots'));
        const slotUl = el('ul', 'release-details-list');
        for (const [sk, sv] of Object.entries(payload.slots)) {
          const valStr = Array.isArray(sv) ? sv.join(' · ') : String(sv);
          slotUl.appendChild(el('li', 'tabular-nums', `${sk}: ${valStr}`));
        }
        slotBlk.appendChild(slotUl);
        dBody.appendChild(slotBlk);
      }

      if (rel.frozen_assets && typeof rel.frozen_assets === 'object') {
        const assetBlk = el('div');
        assetBlk.appendChild(el('h4', 'release-details-block-title', 'Eingefrorene Bild-Assets & SHA-256'));
        const assetUl = el('ul', 'release-details-list');
        for (const [fmtKey, aObj] of Object.entries(rel.frozen_assets)) {
          if (!aObj || typeof aObj !== 'object') continue;
          const desc = aObj.rel_path
            ? `${fmtKey}: ${aObj.rel_path} (SHA-256: ${aObj.sha256 || '-'})`
            : `${fmtKey}: Meta Image-Hash ${aObj.meta_image_hash || '-'} (ohne lokales PNG)`;
          assetUl.appendChild(el('li', 'tabular-nums', desc));
        }
        assetBlk.appendChild(assetUl);
        dBody.appendChild(assetBlk);
      }

      details.appendChild(dBody);
      body.appendChild(details);
      card.appendChild(body);
      list.appendChild(card);
    }

    panel.appendChild(list);
  }

  function switchTab(tabKey) {
    state.activeTab = tabKey;
    state.review.lastMessage = null;
    document.querySelectorAll('.studio-tab').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.tab === tabKey);
    });
    document.querySelectorAll('.studio-tab-panel').forEach((p) => {
      p.classList.toggle('is-active', p.id === `tab-${tabKey}`);
    });
    if (tabKey === 'pool') renderPoolTab();
    if (tabKey === 'designer') renderDesignerTab();
    if (tabKey === 'review') renderReviewTab();
    if (tabKey === 'targeting') renderTargetingTab();
    if (tabKey === 'releases') {
      renderReleasesTab();
      if (!state.releases.loadedOnce && !state.releases.isLoading) {
        refreshReleases();
      }
    }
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
