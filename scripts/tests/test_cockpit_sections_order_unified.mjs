import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync('/home/brainuser/workspaces/mxs-embed/templates/cockpit-script-template.js', 'utf8');
const htmlSrc = fs.readFileSync('/home/brainuser/workspaces/mxs-embed/templates/cockpit-app.html', 'utf8');

// Static guard: legacy #acp-sections-order-bar removed from template
assert.equal(htmlSrc.includes('id="acp-sections-order-bar"'), false, 'Legacy #acp-sections-order-bar must be removed from cockpit-app.html');
assert.equal(htmlSrc.includes('id="acp-btn-commit-order"'), false, 'Legacy #acp-btn-commit-order must be removed from cockpit-app.html');

// Extract real helper functions from cockpit-script-template.js to run in a VM sandbox
function extractFn(name) {
  const idx = src.indexOf(`function ${name}(`);
  assert.ok(idx !== -1, `Function ${name} not found`);
  let depth = 0;
  let started = false;
  for (let i = idx; i < src.length; i++) {
    if (src[i] === '{') { depth++; started = true; }
    else if (src[i] === '}') {
      depth--;
      if (started && depth === 0) return src.slice(idx, i + 1);
    }
  }
  throw new Error(`Could not extract ${name}`);
}

const neededFns = [
  'acpSerializeStoererComparable',
  'acpNormalizeDraftOrder',
  'acpIsOrderDiffFromLive',
  'acpIsStoererDiffFromLive',
  'acpIsAnySectionsDiffFromLive',
  'acpIsStoererDraftSavedClean',
  'acpIsSectionsDraftSavedClean',
  'acpHasUnsavedStoererChanges',
  'acpHasUnsavedSectionsChanges',
  'acpBuildSectionsChangeSummaryLabel',
  'acpBuildStoererPayload',
  'acpUpdateStoererHeaderStatus',
  'acpIsStoererMutating',
  'acpSaveSeasonalStoerer',
  'acpReloadIframeAfterSectionsPublish',
  'acpDiscardStoererEdits',
  'acpResetStoererOnPageSwitch',
];

function makeDom() {
  const els = {};
  const ids = [
    'acp-stoerer-header-badge', 'acp-stoerer-header-pill', 'acp-stoerer-save-status',
    'acp-btn-save-stoerer', 'acp-btn-save-stoerer-lbl', 'acp-btn-save-stoerer-sub',
    'acp-btn-draft-stoerer', 'acp-btn-draft-stoerer-lbl',
    'acp-btn-discard-stoerer', 'acp-btn-discard-stoerer-sub',
    'acp-btn-close-sections', 'acp-widget-viewport', 'acp-sections-modal',
  ];
  for (const id of ids) {
    const classes = new Set();
    const listeners = {};
    els[id] = {
      id,
      textContent: '',
      disabled: false,
      style: {},
      src: 'https://example.local/index.html',
      classList: {
        add: (...cs) => cs.forEach(c => classes.add(c)),
        remove: (...cs) => cs.forEach(c => classes.delete(c)),
        toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
        contains: (c) => classes.has(c),
      },
      getAttribute: (a) => (a === 'src' ? els[id].src : null),
      addEventListener: (ev, fn) => { (listeners[ev] ||= []).push(fn); },
      removeEventListener: (ev, fn) => { listeners[ev] = (listeners[ev] || []).filter(f => f !== fn); },
      _fire: (ev) => { (listeners[ev] || []).slice().forEach(fn => fn()); },
    };
  }
  return {
    els,
    document: { getElementById: (id) => els[id] || null },
  };
}

function makeSandbox(opts = {}) {
  const dom = makeDom();
  const fetchCalls = [];
  const toasts = [];
  const baseState = {
    sections: [
      { id: 'hero', hidden: false, visible_from: '', visible_until: '' },
      { id: 'leistungen', hidden: false, visible_from: '', visible_until: '' },
      { id: 'referenzen', hidden: false, visible_from: '', visible_until: '' },
    ],
    active: false, style: 'seal', theme: 'brand', host_section: 'hero',
    line1: 'A', line2: 'B', line3: 'C', target: '#hero', visible_from: '', visible_until: '',
  };
  const sandbox = {
    console, JSON, Array, Object, Boolean, String, Date, Math, Set, Promise,
    document: dom.document,
    window: { confirm: () => true },
    AbortController: globalThis.AbortController,
    acpIsLightMode: () => Boolean(opts.lightMode),
    acpStoererState: JSON.parse(JSON.stringify(baseState)),
    acpStoererLiveSnapshot: JSON.parse(JSON.stringify(baseState)),
    acpStoererSavedDraft: null,
    acpStoererSaving: false,
    acpStoererDraftSaving: false,
    acpStoererDraftDeleting: false,
    acpStoererDraftLoading: Boolean(opts.draftLoading),
    acpStoererDraftLoadError: false,
    acpStoererJustPublishedAtCh: '',
    acpStoererUserEditedSinceOpen: false,
    acpStoererPausedForPeek: false,
    acpStoererPanelExpanded: false,
    acpStoererDatesDrawerOpen: false,
    acpStoererApiMessage: '',
    acpStoererApiIsError: false,
    acpStoererReqGen: 1,
    acpStoererActiveSaveGen: 0,
    acpStoererHydrateTimer: null,
    acpStoererDraftAbortCtrl: null,
    acpStoererMutateAbortCtrl: null,
    acpReorderAbortCtrl: null,
    acpSectionReordering: false,
    acpSectionsModalOpen: true,
    acpCurrentPageLoadGen: 1,
    acpCommittedMovableOrder: ['hero', 'referenzen', 'leistungen'],
    acpPendingSectionOrder: null,
    acpMovableGroupById: { hero: 0, referenzen: 0, leistungen: 0 },
    acpDirtySections: new Set(),
    acpDraftSavedClean: false,
    acpLastPublishedCh: '02.01., 09:00 Uhr',
    acpPageBaseHashes: { 'index.html': 'a'.repeat(64) },
    acpSectionBaseHashes: {},
    acpGetActualIframeFile: () => 'index.html',
    acpResolveActiveClientSlug: () => 'preview-testsite',
    acpUpdateStoererLivePreview: () => {},
    acpApplyStoererStateToIframe: () => {},
    acpApplyMovableGroupsForFile: () => {},
    acpTakeStoererSnapshot: function() { sandbox.acpStoererLiveSnapshot = JSON.parse(JSON.stringify(sandbox.acpStoererState)); },
    acpRestoreStoererSnapshot: function() { sandbox.acpStoererState = JSON.parse(JSON.stringify(sandbox.acpStoererLiveSnapshot)); },
    acpResetPendingSectionOrder: function() { sandbox.acpPendingSectionOrder = null; },
    acpScanAndRenderSections: () => {},
    acpSyncDomOrderMetadata: () => {},
    acpFetchSectionHashes: async () => ({}),
    acpFormatNowCh: () => '02.01., 10:30 Uhr',
    acpEscapeHtml: (s) => String(s),
    acpShowToast: (m) => toasts.push(m),
    acpUpdateBodyModalClass: () => {},
    fetch: async (url, init) => {
      const body = init && init.body ? JSON.parse(init.body) : null;
      fetchCalls.push({ url, method: (init && init.method) || 'GET', body });
      if (opts.fetchHandler) return opts.fetchHandler(url, init, body);
      return { ok: true, status: 200, json: async () => ({ ok: true, page_sha256: 'b'.repeat(64), movable_order: body?.order || ['hero', 'leistungen', 'referenzen'] }) };
    },
  };
  vm.createContext(sandbox);
  vm.runInContext(neededFns.map(extractFn).join('\n\n'), sandbox);
  return { sb: sandbox, els: dom.els, fetchCalls, toasts };
}

// M4: Order change enables all 3 buttons; pure order draft payload uses sections=[], stoerer=null
{
  const { sb, els } = makeSandbox();
  sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  sb.acpUpdateStoererHeaderStatus();
  assert.equal(els['acp-stoerer-header-pill'].textContent, 'ENTWURF · UNGESPEICHERT');
  assert.equal(els['acp-btn-save-stoerer'].disabled, false);
  assert.equal(els['acp-btn-draft-stoerer'].disabled, false);
  assert.equal(els['acp-btn-discard-stoerer'].disabled, false);

  const p = sb.acpBuildStoererPayload('preview-testsite', 'index.html', { forDraft: true });
  assert.deepEqual(JSON.parse(JSON.stringify(p.sections)), []);
  assert.equal(p.stoerer, null);
  assert.deepEqual(JSON.parse(JSON.stringify(p.order)), ['hero', 'leistungen', 'referenzen']);

  // Once saved as draft -> ENTWURF GESPEICHERT, no unsaved changes warning needed
  sb.acpStoererSavedDraft = {
    client: 'preview-testsite', file: 'index.html', saved_at: '2027-01-02T09:00:00Z', saved_at_ch: '02.01., 10:00 Uhr',
    state: JSON.parse(JSON.stringify(sb.acpStoererLiveSnapshot)),
    order: ['hero', 'leistungen', 'referenzen'],
  };
  assert.equal(sb.acpHasUnsavedSectionsChanges(), false);
  sb.acpUpdateStoererHeaderStatus();
  assert.equal(els['acp-stoerer-header-pill'].textContent, 'ENTWURF GESPEICHERT');
  assert.equal(els['acp-btn-save-stoerer'].disabled, false);
  assert.equal(els['acp-btn-draft-stoerer'].disabled, true);
  assert.equal(els['acp-btn-discard-stoerer'].disabled, false);
}

// M5: acpNormalizeDraftOrder rejects stale / duplicate / cross-group order
{
  const { sb } = makeSandbox();
  assert.deepEqual(
    JSON.parse(JSON.stringify(sb.acpNormalizeDraftOrder(['hero', 'leistungen', 'referenzen'], ['hero', 'referenzen', 'leistungen']))),
    ['hero', 'leistungen', 'referenzen']
  );
  assert.equal(sb.acpNormalizeDraftOrder(['hero', 'leistungen'], ['hero', 'referenzen', 'leistungen']), null);
  assert.equal(sb.acpNormalizeDraftOrder(['hero', 'hero', 'leistungen'], ['hero', 'referenzen', 'leistungen']), null);
  sb.acpMovableGroupById = { hero: 0, referenzen: 1, leistungen: 1 };
  assert.equal(sb.acpNormalizeDraftOrder(['referenzen', 'hero', 'leistungen'], ['hero', 'referenzen', 'leistungen']), null);
}

// M6: Hard-lock during draft load + combined publish + step-2 failure recovery + Light-Mode guard
{
  const { sb, els } = makeSandbox({ draftLoading: true });
  sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  sb.acpUpdateStoererHeaderStatus();
  assert.equal(els['acp-stoerer-header-pill'].textContent, 'LADE ENTWURF');
  assert.equal(els['acp-btn-save-stoerer'].disabled, true);
  assert.equal(els['acp-btn-draft-stoerer'].disabled, true);
  assert.equal(els['acp-btn-discard-stoerer'].disabled, true);

  // Light-mode never treats pending order as diff
  const light = makeSandbox({ lightMode: true });
  light.sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  assert.equal(light.sb.acpIsOrderDiffFromLive(), false);

  // Combined publish where step 2 fails -> step 1 committed with strip_order, lock released
  const comb = makeSandbox({
    fetchHandler: async (url) => {
      if (url.includes('update-seasonal-stoerer')) {
        return { ok: false, status: 500, json: async () => ({ ok: false, error: 'Testfehler Schritt 2' }) };
      }
      return { ok: true, status: 200, json: async () => ({ ok: true, page_sha256: 'c'.repeat(64), movable_order: ['hero', 'leistungen', 'referenzen'] }) };
    },
  });
  comb.sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  comb.sb.acpStoererState.sections[1].hidden = true;
  comb.sb.acpStoererSavedDraft = { saved_at: '2027-01-02T09:00:00Z', state: JSON.parse(JSON.stringify(comb.sb.acpStoererState)), order: ['hero', 'leistungen', 'referenzen'] };
  comb.sb.acpSaveSeasonalStoerer();
  await new Promise(r => setTimeout(r, 30));
  assert.equal(comb.fetchCalls.length, 2);
  assert.equal(comb.fetchCalls[0].url, '/api/publish-career/reorder-section');
  assert.equal(comb.fetchCalls[0].body.stoerer_draft_action, 'strip_order');
  assert.equal(comb.fetchCalls[1].url, '/api/publish-career/update-seasonal-stoerer');
  assert.equal(comb.sb.acpPendingSectionOrder, null);
  assert.equal(comb.sb.acpStoererSaving, false);
  assert.equal(comb.sb.acpSectionReordering, false);
  assert.equal(comb.sb.acpStoererState.sections[1].hidden, true);
  assert.equal(comb.els['acp-btn-save-stoerer'].disabled, false);

  // Step 1 409 conflict -> keeps pending order & unlocks buttons
  const conf = makeSandbox({
    fetchHandler: async () => ({ ok: false, status: 409, json: async () => ({ ok: false, error: 'PAGE_CONFLICT' }) }),
  });
  conf.sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  conf.sb.acpSaveSeasonalStoerer();
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(JSON.parse(JSON.stringify(conf.sb.acpPendingSectionOrder)), ['hero', 'leistungen', 'referenzen']);
  assert.equal(conf.sb.acpSectionReordering, false);
  assert.equal(conf.sb.acpStoererSaving, false);
  assert.equal(conf.els['acp-btn-save-stoerer'].disabled, false);

  // Self-triggered reload checks expectedGen = acpCurrentPageLoadGen + 1
  let scanCount = 0;
  const rel = makeSandbox();
  rel.sb.acpScanAndRenderSections = () => { scanCount++; };
  rel.sb.acpReloadIframeAfterSectionsPublish(rel.els['acp-widget-viewport'], 'index.html');
  rel.sb.acpCurrentPageLoadGen++;
  rel.els['acp-widget-viewport']._fire('load');
  assert.equal(scanCount, 1);

  // Page switch aborts reorder & clears pending order
  const sw = makeSandbox();
  sw.sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  sw.sb.acpSectionReordering = true;
  let aborted = false;
  sw.sb.acpReorderAbortCtrl = { abort: () => { aborted = true; } };
  sw.sb.acpResetStoererOnPageSwitch();
  assert.equal(aborted, true);
  assert.equal(sw.sb.acpPendingSectionOrder, null);
  assert.equal(sw.sb.acpSectionReordering, false);
}

// M7: Discard clears both order + stoerer and DELETEs server draft
{
  const { sb, fetchCalls } = makeSandbox();
  sb.acpPendingSectionOrder = ['hero', 'leistungen', 'referenzen'];
  sb.acpStoererState.sections[0].hidden = true;
  sb.acpStoererSavedDraft = { client: 'preview-testsite', file: 'index.html', state: JSON.parse(JSON.stringify(sb.acpStoererState)), order: ['hero', 'leistungen', 'referenzen'] };
  sb.acpDiscardStoererEdits();
  await new Promise(r => setTimeout(r, 30));
  assert.equal(fetchCalls.length, 1);
  assert.equal(fetchCalls[0].method, 'DELETE');
  assert.equal(sb.acpPendingSectionOrder, null);
  assert.equal(sb.acpStoererState.sections[0].hidden, false);
  assert.equal(sb.acpStoererSavedDraft, null);
}

console.log('TEST_COCKPIT_SECTIONS_ORDER_UNIFIED_ALL_PASS');
