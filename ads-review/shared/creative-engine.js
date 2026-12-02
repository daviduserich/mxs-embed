/**
 * mXs Ads Studio – Shared Creative Engine (1:1 Browser Studio <-> Headless Chromium PNG)
 * Canary: UI-LAYOUT-2026-V1 | LANG-CH-2026-V1
 * - 5 gemessene COTRA-Slots
 * - WCAG-Kontrast-Automatik
 * - Skalen-unabhaengiges Auto-Fit (scrollHeight/clientWidth, NIEMALS getBoundingClientRect)
 * - Safe-Zones 4:5 (240px), 1:1 (226px), 9:16 (Top 120px / Bottom 420px)
 * - 100 % textContent (0 innerHTML mit Nutzerdaten)
 */

export const COTRA_FORMATS = {
  '4x5': {
    key: '4x5',
    label: '4:5 Feed (1080×1350)',
    shortLabel: '4:5 Feed',
    width: 1080,
    height: 1350,
    bottomBandHeight: 240,
    safeTop: 64,
    safeBottom: 0,
    safeSide: 64,
    headlineMaxPx: 72,
    headlineMinPx: 40,
    headlineMaxHeightPx: 230
  },
  '1x1': {
    key: '1x1',
    label: '1:1 Quadrat (1080×1080)',
    shortLabel: '1:1 Quadrat',
    width: 1080,
    height: 1080,
    bottomBandHeight: 226,
    safeTop: 52,
    safeBottom: 0,
    safeSide: 60,
    headlineMaxPx: 64,
    headlineMinPx: 36,
    headlineMaxHeightPx: 196
  },
  '9x16': {
    key: '9x16',
    label: '9:16 Story / Reel (1080×1920)',
    shortLabel: '9:16 Story',
    width: 1080,
    height: 1920,
    bottomBandHeight: 240,
    safeTop: 120,
    safeBottom: 420,
    safeSide: 64,
    headlineMaxPx: 78,
    headlineMinPx: 42,
    headlineMaxHeightPx: 280
  }
};

export const SLOT_LIMITS = {
  kicker_ribbon: { label: 'Kicker-Ribbon (Top-Left)', min: 18, ideal: 32, max: 40, maxWidthPct: 72 },
  sub_headline: { label: 'Sub-Headline (Dachzeile)', min: 14, ideal: 26, max: 36 },
  main_headline: { label: 'Main-Headline', min: 25, ideal: 52, max: 62 },
  fact_pills: { label: 'Fakten-Pills (max. 3)', maxCount: 3, maxTotalChars: 65 },
  bottom_cta: { label: 'CI-Band-Botschaft (Unten)', min: 14, ideal: 28, max: 40 }
};

export const HERO_STYLE_PRESETS = {
  'swiss-bau': {
    id: 'swiss-bau',
    name: 'Swiss Bau · Kräftiger CI-Balken',
    description: 'Klarer Foto-Fokus, linksbündiger Kicker, massiver CI-Balken unten',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.42) 0%, rgba(11,14,20,0.08) 32%, rgba(11,14,20,0.72) 66%, rgba(11,14,20,0.92) 100%)',
    bandMode: 'solid-ci',
    kickerMode: 'dark-glass',
    quoteAccentBar: false
  },
  'split-editorial': {
    id: 'split-editorial',
    name: 'Editorial · Klartext & Kontrast',
    description: 'Tiefe Obsidian-Vignette mit feiner CI-Trennlinie im unteren Band',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.48) 0%, rgba(11,14,20,0.14) 34%, rgba(11,14,20,0.84) 68%, rgba(11,14,20,0.96) 100%)',
    bandMode: 'obsidian-accent-line',
    kickerMode: 'ci-solid',
    quoteAccentBar: false
  },
  'zitat-klartext': {
    id: 'zitat-klartext',
    name: 'Zitat-Karte · Persönlicher O-Ton',
    description: 'Starker linker CI-Balken vor der Aussage, ruhiger Foto-Hintergrund',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.52) 0%, rgba(11,14,20,0.28) 38%, rgba(11,14,20,0.88) 70%, rgba(11,14,20,0.97) 100%)',
    bandMode: 'solid-ci',
    kickerMode: 'dark-glass',
    quoteAccentBar: true
  },
  'deal-kontrast': {
    id: 'deal-kontrast',
    name: 'Ehrlicher Deal · Fakten-Fokus',
    description: 'Kontraststarke Fakten-Karten über abgedunkeltem Arbeitsalltag',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.46) 0%, rgba(11,14,20,0.18) 35%, rgba(11,14,20,0.82) 65%, rgba(11,14,20,0.95) 100%)',
    bandMode: 'obsidian-accent-line',
    kickerMode: 'ci-solid',
    quoteAccentBar: true
  }
};

export function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function normalizeHexColor(hex, fallback = '#e30613') {
  const raw = String(hex || '').trim();
  if (/^#[0-9a-fA-F]{6}$/.test(raw)) return raw.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(raw)) {
    const r = raw[1], g = raw[2], b = raw[3];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return fallback;
}

function linearizeChannel(c255) {
  const s = c255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hexColor) {
  const norm = normalizeHexColor(hexColor);
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return 0.2126 * linearizeChannel(r) + 0.7152 * linearizeChannel(g) + 0.0722 * linearizeChannel(b);
}

export function contrastRatio(hexA, hexB) {
  const lumA = relativeLuminance(hexA);
  const lumB = relativeLuminance(hexB);
  const hi = Math.max(lumA, lumB);
  const lo = Math.min(lumA, lumB);
  return (hi + 0.05) / (lo + 0.05);
}

export function computeContrastText(bgHex) {
  const clean = normalizeHexColor(bgHex);
  const whiteRatio = contrastRatio(clean, '#ffffff');
  const darkRatio = contrastRatio(clean, '#0b0e14');
  const useWhite = whiteRatio >= darkRatio;
  const ratio = Number((useWhite ? whiteRatio : darkRatio).toFixed(2));
  return {
    bgHex: clean,
    textColor: useWhite ? '#ffffff' : '#0b0e14',
    mutedColor: useWhite ? 'rgba(255,255,255,0.88)' : 'rgba(11,14,20,0.82)',
    pillBg: useWhite ? 'rgba(11,14,20,0.22)' : 'rgba(255,255,255,0.35)',
    ratio,
    wcagAA: ratio >= 4.5,
    wcagLargeAA: ratio >= 3.0,
    onDark: useWhite
  };
}

export function validateSlotCounts(slots = {}) {
  const warnings = [];
  const kicker = String(slots.kicker_ribbon || '').trim();
  const sub = String(slots.sub_headline || '').trim();
  const main = String(slots.main_headline || '').trim();
  const pills = Array.isArray(slots.fact_pills)
    ? slots.fact_pills.map((p) => String(p || '').trim()).filter(Boolean)
    : [];
  const cta = String(slots.bottom_cta || '').trim();

  if (kicker.length > SLOT_LIMITS.kicker_ribbon.max) {
    warnings.push(`Kicker zu lang (${kicker.length}/${SLOT_LIMITS.kicker_ribbon.max})`);
  }
  if (sub.length > SLOT_LIMITS.sub_headline.max) {
    warnings.push(`Sub-Headline zu lang (${sub.length}/${SLOT_LIMITS.sub_headline.max})`);
  }
  if (main.length > SLOT_LIMITS.main_headline.max) {
    warnings.push(`Main-Headline zu lang (${main.length}/${SLOT_LIMITS.main_headline.max})`);
  }
  if (pills.length > SLOT_LIMITS.fact_pills.maxCount) {
    warnings.push(`Maximal ${SLOT_LIMITS.fact_pills.maxCount} Fakten-Pills erlaubt`);
  }
  const pillsChars = pills.slice(0, SLOT_LIMITS.fact_pills.maxCount).join('').length;
  if (pillsChars > SLOT_LIMITS.fact_pills.maxTotalChars) {
    warnings.push(`Fakten-Pills gesamt zu lang (${pillsChars}/${SLOT_LIMITS.fact_pills.maxTotalChars})`);
  }
  if (cta.length > SLOT_LIMITS.bottom_cta.max) {
    warnings.push(`CI-Band-Botschaft zu lang (${cta.length}/${SLOT_LIMITS.bottom_cta.max})`);
  }
  return {
    warnings,
    counts: {
      kicker_ribbon: kicker.length,
      sub_headline: sub.length,
      main_headline: main.length,
      fact_pills_count: pills.length,
      fact_pills_chars: pillsChars,
      bottom_cta: cta.length
    }
  };
}

/**
 * Skalen-unabhaengiges Auto-Fit (strikt scrollHeight / clientWidth, NIEMALS getBoundingClientRect).
 */
export function fitHeadlineInElement(el, options = {}) {
  if (!el) return 0;
  const maxFontPx = Number(options.maxFontPx || 72);
  const minFontPx = Number(options.minFontPx || 36);
  const maxHeightPx = Number(options.maxHeightPx || 240);
  const stepPx = Number(options.stepPx || 2);

  el.style.maxHeight = 'none';
  let size = maxFontPx;
  while (size > minFontPx) {
    el.style.fontSize = `${size}px`;
    const fitsHeight = el.scrollHeight <= maxHeightPx;
    const fitsWidth = el.scrollWidth <= el.clientWidth + 1;
    if (fitsHeight && fitsWidth) {
      return size;
    }
    size -= stepPx;
  }
  el.style.fontSize = `${minFontPx}px`;
  return minFontPx;
}

export function getCreativeCss(fontBasePath = '/ads-review/shared/fonts') {
  const cleanBase = String(fontBasePath || '/ads-review/shared/fonts').replace(/\/+$/, '');
  return `
@font-face {
  font-family: 'Plus Jakarta Sans';
  src: url('${cleanBase}/PlusJakartaSans-ExtraBold.ttf') format('truetype');
  font-weight: 800;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'Inter';
  src: url('${cleanBase}/Inter-Medium.ttf') format('truetype');
  font-weight: 500;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: 'Inter';
  src: url('${cleanBase}/Inter-Bold.ttf') format('truetype');
  font-weight: 700;
  font-style: normal;
  font-display: block;
}

.mxs-creative-stage {
  position: relative;
  overflow: hidden;
  background: #0b0e14;
  color: #ffffff;
  font-family: 'Inter', sans-serif;
  box-sizing: border-box;
  user-select: none;
}
.mxs-creative-stage *, .mxs-creative-stage *::before, .mxs-creative-stage *::after {
  box-sizing: border-box;
}
.mxs-creative-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center 35%;
}
.mxs-creative-scrim {
  position: absolute;
  inset: 0;
}
.mxs-creative-top-row {
  position: absolute;
  left: 0;
  right: 0;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 24px;
  z-index: 4;
}
.mxs-creative-kicker {
  display: inline-block;
  max-width: 72%;
  padding: 14px 24px;
  border-radius: 4px;
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 24px;
  line-height: 1.2;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
}
.mxs-creative-logo-box {
  flex: 0 0 auto;
  background: rgba(255, 255, 255, 0.95);
  padding: 12px 18px;
  border-radius: 8px;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.32);
  display: flex;
  align-items: center;
  justify-content: center;
}
.mxs-creative-logo-img {
  display: block;
  height: 52px;
  width: auto;
  max-width: 240px;
  object-fit: contain;
}
.mxs-creative-copy-zone {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.mxs-creative-copy-inner {
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.mxs-creative-copy-inner.has-quote-bar {
  border-left: 8px solid var(--ad-ci, #e30613);
  padding-left: 28px;
}
.mxs-creative-sub {
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 26px;
  line-height: 1.25;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.92);
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.65);
}
.mxs-creative-headline {
  margin: 0;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  font-weight: 800;
  line-height: 1.08;
  letter-spacing: -0.02em;
  color: #ffffff;
  text-shadow: 0 4px 20px rgba(0, 0, 0, 0.65);
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.mxs-creative-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 6px;
}
.mxs-creative-pill {
  padding: 11px 20px;
  border-radius: 4px;
  background: rgba(11, 14, 20, 0.78);
  border: 1px solid rgba(255, 255, 255, 0.24);
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 22px;
  line-height: 1.2;
  color: #ffffff;
  backdrop-filter: blur(6px);
}
.mxs-creative-band {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 4;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.mxs-creative-band-cta {
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  font-weight: 800;
  font-size: 36px;
  line-height: 1.15;
  letter-spacing: -0.01em;
}
.mxs-creative-band-meta {
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 22px;
  line-height: 1.3;
  margin-top: 6px;
}
.mxs-creative-band-badge {
  flex: 0 0 auto;
  padding: 18px 28px;
  border-radius: 8px;
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 24px;
  letter-spacing: 0.02em;
  white-space: nowrap;
}
.mxs-creative-story-footer-pad {
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 420px;
  background: linear-gradient(180deg, rgba(11, 14, 20, 0.88) 0%, rgba(11, 14, 20, 0.96) 100%);
  z-index: 3;
}
.mxs-creative-safezone-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 9;
}
.mxs-safezone-top, .mxs-safezone-bottom {
  position: absolute;
  left: 0;
  right: 0;
  background: rgba(240, 133, 45, 0.22);
  border: 2px dashed #f0852d;
  color: #ffe3c4;
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.mxs-safezone-top { top: 0; }
.mxs-safezone-bottom { bottom: 0; }
`;
}

/**
 * Rendert ein vollständiges Creative-DOM in containerEl (strikt ueber textContent).
 */
export function renderCreativeIntoContainer(containerEl, config = {}) {
  if (!containerEl) {
    throw new Error('renderCreativeIntoContainer requires containerEl');
  }
  const formatKey = COTRA_FORMATS[config.format] ? config.format : '4x5';
  const fmt = COTRA_FORMATS[formatKey];
  const preset = HERO_STYLE_PRESETS[config.heroStyle] || HERO_STYLE_PRESETS['swiss-bau'];
  const ciHex = normalizeHexColor(config.brandColor || '#e30613');
  const contrast = computeContrastText(ciHex);
  const slots = config.slots || {};
  const slotValidation = validateSlotCounts(slots);

  while (containerEl.firstChild) {
    containerEl.removeChild(containerEl.firstChild);
  }

  const stage = document.createElement('div');
  stage.className = 'mxs-creative-stage';
  stage.style.width = `${fmt.width}px`;
  stage.style.height = `${fmt.height}px`;
  stage.style.setProperty('--ad-ci', ciHex);
  stage.dataset.format = formatKey;
  stage.dataset.heroStyle = preset.id;

  // 1. Background photo
  if (config.imageSrc) {
    const img = document.createElement('img');
    img.className = 'mxs-creative-bg';
    img.src = config.imageSrc;
    img.alt = String(config.imageAlt || config.brandName || 'Recruiting Ad');
    if (config.objectPosition) {
      img.style.objectPosition = config.objectPosition;
    }
    stage.appendChild(img);
  }

  // 2. Scrim overlay
  const scrim = document.createElement('div');
  scrim.className = 'mxs-creative-scrim';
  scrim.style.background = preset.scrimGradient;
  stage.appendChild(scrim);

  // 3. Top row: Kicker-Ribbon (Top-Left <= 72%) + Logo (Top-Right)
  const topRow = document.createElement('div');
  topRow.className = 'mxs-creative-top-row';
  topRow.style.top = `${fmt.safeTop}px`;
  topRow.style.paddingLeft = `${fmt.safeSide}px`;
  topRow.style.paddingRight = `${fmt.safeSide}px`;

  const kickerText = String(slots.kicker_ribbon || '').trim();
  const kickerEl = document.createElement('div');
  kickerEl.className = 'mxs-creative-kicker';
  if (preset.kickerMode === 'ci-solid') {
    kickerEl.style.background = ciHex;
    kickerEl.style.color = contrast.textColor;
  } else {
    kickerEl.style.background = 'rgba(11, 14, 20, 0.84)';
    kickerEl.style.color = '#ffffff';
    kickerEl.style.border = `1px solid rgba(255,255,255,0.22)`;
  }
  kickerEl.textContent = kickerText || 'REGIONAL · ECHT · FESTANSTELLUNG';
  topRow.appendChild(kickerEl);

  if (config.logoSrc) {
    const logoBox = document.createElement('div');
    logoBox.className = 'mxs-creative-logo-box';
    const logoImg = document.createElement('img');
    logoImg.className = 'mxs-creative-logo-img';
    logoImg.src = config.logoSrc;
    logoImg.alt = String(config.brandName || 'Logo');
    logoBox.appendChild(logoImg);
    topRow.appendChild(logoBox);
  }
  stage.appendChild(topRow);

  // 4. Story/Reel Bottom 420px Safe-Zone Backdrop (bei 9:16)
  if (formatKey === '9x16') {
    const storyPad = document.createElement('div');
    storyPad.className = 'mxs-creative-story-footer-pad';
    stage.appendChild(storyPad);
  }

  // 5. Lower CI Band (4:5 = 240px, 1:1 = 226px, 9:16 = sits directly above 420px bottom safe-zone)
  const band = document.createElement('div');
  band.className = 'mxs-creative-band';
  band.style.height = `${fmt.bottomBandHeight}px`;
  band.style.bottom = `${fmt.safeBottom}px`;
  band.style.padding = `28px ${fmt.safeSide}px`;

  if (preset.bandMode === 'solid-ci') {
    band.style.background = ciHex;
    band.style.color = contrast.textColor;
  } else {
    band.style.background = '#0f172a';
    band.style.color = '#ffffff';
    band.style.borderTop = `8px solid ${ciHex}`;
  }

  const bandTextWrap = document.createElement('div');
  bandTextWrap.style.flex = '1 1 auto';
  bandTextWrap.style.minWidth = '0';

  const bandCta = document.createElement('div');
  bandCta.className = 'mxs-creative-band-cta';
  bandCta.textContent = String(slots.bottom_cta || '60-Sek.-Check ohne Lebenslauf');
  bandTextWrap.appendChild(bandCta);

  if (config.bandMetaText) {
    const bandMeta = document.createElement('div');
    bandMeta.className = 'mxs-creative-band-meta';
    bandMeta.style.color = preset.bandMode === 'solid-ci' ? contrast.mutedColor : 'rgba(255,255,255,0.78)';
    bandMeta.textContent = String(config.bandMetaText);
    bandTextWrap.appendChild(bandMeta);
  }
  band.appendChild(bandTextWrap);

  const badge = document.createElement('div');
  badge.className = 'mxs-creative-band-badge';
  if (preset.bandMode === 'solid-ci') {
    badge.style.background = contrast.onDark ? '#ffffff' : '#0b0e14';
    badge.style.color = contrast.onDark ? '#0b0e14' : '#ffffff';
  } else {
    badge.style.background = ciHex;
    badge.style.color = contrast.textColor;
  }
  badge.textContent = String(config.bandBadgeText || 'Jetzt ansehen');
  band.appendChild(badge);

  stage.appendChild(band);

  // 6. Copy zone directly above CI band
  const copyBottomOffset = fmt.safeBottom + fmt.bottomBandHeight + 44;
  const copyZone = document.createElement('div');
  copyZone.className = 'mxs-creative-copy-zone';
  copyZone.style.bottom = `${copyBottomOffset}px`;
  copyZone.style.paddingLeft = `${fmt.safeSide}px`;
  copyZone.style.paddingRight = `${fmt.safeSide}px`;

  const copyInner = document.createElement('div');
  copyInner.className = preset.quoteAccentBar ? 'mxs-creative-copy-inner has-quote-bar' : 'mxs-creative-copy-inner';

  const subText = String(slots.sub_headline || '').trim();
  if (subText) {
    const subEl = document.createElement('div');
    subEl.className = 'mxs-creative-sub';
    subEl.textContent = subText;
    copyInner.appendChild(subEl);
  }

  const headlineEl = document.createElement('h2');
  headlineEl.className = 'mxs-creative-headline';
  headlineEl.textContent = String(slots.main_headline || '').trim() || 'Echtes Handwerk in der Region.';
  copyInner.appendChild(headlineEl);

  copyZone.appendChild(copyInner);

  const pills = Array.isArray(slots.fact_pills)
    ? slots.fact_pills.map((p) => String(p || '').trim()).filter(Boolean).slice(0, SLOT_LIMITS.fact_pills.maxCount)
    : [];
  if (pills.length > 0) {
    const pillsRow = document.createElement('div');
    pillsRow.className = 'mxs-creative-pills';
    for (const pillText of pills) {
      const pillEl = document.createElement('div');
      pillEl.className = 'mxs-creative-pill';
      pillEl.textContent = pillText;
      pillsRow.appendChild(pillEl);
    }
    copyZone.appendChild(pillsRow);
  }

  stage.appendChild(copyZone);

  // 7. Optional Safe-Zone Visual Guide Overlay (Studio Tab 2 Toggle)
  if (config.showSafeZones) {
    const sz = document.createElement('div');
    sz.className = 'mxs-creative-safezone-overlay';
    if (fmt.safeTop > 0) {
      const topZone = document.createElement('div');
      topZone.className = 'mxs-safezone-top';
      topZone.style.height = `${fmt.safeTop}px`;
      topZone.textContent = `Top Safe-Zone (${fmt.safeTop}px)`;
      sz.appendChild(topZone);
    }
    const bottomSafePx = formatKey === '9x16' ? 420 : fmt.bottomBandHeight;
    const bottomZone = document.createElement('div');
    bottomZone.className = 'mxs-safezone-bottom';
    bottomZone.style.height = `${bottomSafePx}px`;
    bottomZone.textContent = formatKey === '9x16'
      ? 'Meta Story / Reel Safe-Zone (420px frei von Text)'
      : `CI-Band (${bottomSafePx}px)`;
    sz.appendChild(bottomZone);
    stage.appendChild(sz);
  }

  containerEl.appendChild(stage);

  // 8. Scale-independent auto-fit (after DOM insertion)
  const fittedFontPx = fitHeadlineInElement(headlineEl, {
    maxFontPx: fmt.headlineMaxPx,
    minFontPx: fmt.headlineMinPx,
    maxHeightPx: fmt.headlineMaxHeightPx
  });

  return {
    width: fmt.width,
    height: fmt.height,
    fittedFontPx,
    contrast,
    slotValidation
  };
}
