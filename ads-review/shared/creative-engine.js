/**
 * mXs Ads Studio – Shared Creative Engine (1:1 Browser Studio <-> Headless Chromium PNG)
 * Canary: UI-LAYOUT-2026-V1 | LANG-CH-2026-V1
 * - Kundenneutrales CI-Farbbalken & Bänder System (4:5, 1:1, 9:16)
 * - Scroll-Stopp-Hierarchie (Hook-Kicker oben links, Logo oben rechts, grosser Berufstitel im CI-Balken)
 * - 9:16 Vollbild-Foto mit konfigurierbarem Safe-Zone-Schleier (kein Letterboxing)
 * - WCAG-Kontrast-Automatik (#ffffff / #111111)
 * - Skalen-unabhaengiges Auto-Fit (scrollHeight/clientWidth, NIEMALS getBoundingClientRect)
 * - 100 % textContent (0 innerHTML mit Nutzerdaten)
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

export const CI_BAND_FORMATS = {
  '4x5': {
    key: '4x5',
    label: '4:5 Feed (1080×1350)',
    shortLabel: '4:5 Feed',
    width: 1080,
    height: 1350,
    bottomBandHeight: 256,
    bottomOffset: 0,
    safeTop: 64,
    safeBottom: 0,
    safeSide: 64,
    headlineMaxPx: 72,
    headlineMinPx: 40,
    headlineMaxHeightPx: 84
  },
  '1x1': {
    key: '1x1',
    label: '1:1 Quadrat (1080×1080)',
    shortLabel: '1:1 Quadrat',
    width: 1080,
    height: 1080,
    bottomBandHeight: 240,
    bottomOffset: 0,
    safeTop: 52,
    safeBottom: 0,
    safeSide: 60,
    headlineMaxPx: 72,
    headlineMinPx: 40,
    headlineMaxHeightPx: 84
  },
  '9x16': {
    key: '9x16',
    label: '9:16 Story / Reel (1080×1920)',
    shortLabel: '9:16 Story',
    width: 1080,
    height: 1920,
    bottomBandHeight: 260,
    bottomOffset: 460,
    safeTop: 240,
    safeBottom: 460,
    safeSide: 64,
    headlineMaxPx: 72,
    headlineMinPx: 40,
    headlineMaxHeightPx: 84
  }
};

export const SLOT_LIMITS = {
  kicker_ribbon: { label: 'Hook / Kicker-Ribbon (Oben Links)', min: 10, ideal: 28, max: 44, maxWidthPct: 72 },
  job_title: { label: 'Berufstitel (CI-Balken Gross)', min: 6, ideal: 24, max: 38 },
  job_badge: { label: 'Titel-Zusatz (z. B. (EFZ))', min: 0, ideal: 6, max: 14 },
  location_line: { label: 'Einsatzgebiet / Orte (Zeile 2)', min: 6, ideal: 45, max: 65 },
  fact_pills: { label: 'Fakten-Punkte (max. 3)', maxCount: 3, maxTotalChars: 65 },
  // Optionale Legacy-Metadaten fuer Abwaertskompatibilitaet
  sub_headline: { label: 'Sub-Headline (Legacy)', min: 0, ideal: 26, max: 36 },
  main_headline: { label: 'Main-Headline (Legacy)', min: 0, ideal: 40, max: 62 },
  bottom_cta: { label: 'CI-Band-Botschaft (Legacy)', min: 0, ideal: 28, max: 40 }
};

export const HERO_STYLE_PRESETS = {
  'swiss-bau': {
    id: 'swiss-bau',
    name: 'Swiss Bau · Kräftiger CI-Balken',
    description: 'Klares Vollbild-Motiv, Hook-Kicker oben links, massiver CI-Balken unten',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.40) 0%, rgba(11,14,20,0.02) 26%, rgba(11,14,20,0.00) 70%, rgba(11,14,20,0.28) 100%)',
    bandMode: 'solid-ci',
    kickerMode: 'dark-glass'
  },
  'split-editorial': {
    id: 'split-editorial',
    name: 'Editorial · Klartext & Kontrast',
    description: 'Dunkler Balken mit CI-Akzentkante oben und CI-Hook oben links',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.44) 0%, rgba(11,14,20,0.04) 28%, rgba(11,14,20,0.00) 72%, rgba(11,14,20,0.34) 100%)',
    bandMode: 'obsidian-accent-line',
    kickerMode: 'ci-solid'
  },
  'zitat-klartext': {
    id: 'zitat-klartext',
    name: 'Haltung · Kontrast & Logo-Fokus',
    description: 'Kräftiger CI-Balken mit dezenter Kopf-Vignette für ruhige Team-Motive',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.48) 0%, rgba(11,14,20,0.06) 30%, rgba(11,14,20,0.00) 70%, rgba(11,14,20,0.34) 100%)',
    bandMode: 'solid-ci',
    kickerMode: 'dark-glass'
  },
  'deal-kontrast': {
    id: 'deal-kontrast',
    name: 'Ehrlicher Deal · Fakten-Fokus',
    description: 'Obsidian-Balken mit CI-Linie und markanter CI-Dachzeile oben links',
    scrimGradient: 'linear-gradient(180deg, rgba(11,14,20,0.42) 0%, rgba(11,14,20,0.05) 28%, rgba(11,14,20,0.00) 72%, rgba(11,14,20,0.32) 100%)',
    bandMode: 'obsidian-accent-line',
    kickerMode: 'ci-solid'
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

export function normalizeBgFocus(slots = {}) {
  const safeSlots = slots && typeof slots === 'object' ? slots : {};
  const hasX = safeSlots.bg_pos_x !== '' && safeSlots.bg_pos_x !== null && safeSlots.bg_pos_x !== undefined && typeof safeSlots.bg_pos_x !== 'boolean';
  const hasY = safeSlots.bg_pos_y !== '' && safeSlots.bg_pos_y !== null && safeSlots.bg_pos_y !== undefined && typeof safeSlots.bg_pos_y !== 'boolean';
  const hasCustom = hasX || hasY;
  const parsedX = Number(safeSlots.bg_pos_x);
  const parsedY = Number(safeSlots.bg_pos_y);
  return {
    hasCustom,
    x: Math.max(0, Math.min(100, hasX && Number.isFinite(parsedX) ? parsedX : 50)),
    y: Math.max(0, Math.min(100, hasY && Number.isFinite(parsedY) ? parsedY : 35))
  };
}

function hexToRgbTuple(hex) {
  const norm = normalizeHexColor(hex);
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16)
  ];
}

function hexToRgba(hex, alpha) {
  const [r, g, b] = hexToRgbTuple(hex);
  const a = Math.max(0, Math.min(1, Number(alpha)));
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(2))})`;
}

function linearizeChannel(c255) {
  const s = c255 / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hexColor) {
  const [r, g, b] = hexToRgbTuple(hexColor);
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
  const darkRatio = contrastRatio(clean, '#111111');
  const useWhite = whiteRatio >= darkRatio;
  const ratio = Number((useWhite ? whiteRatio : darkRatio).toFixed(2));
  return {
    bgHex: clean,
    textColor: useWhite ? '#ffffff' : '#111111',
    mutedColor: useWhite ? 'rgba(255,255,255,0.92)' : 'rgba(17,17,17,0.85)',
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
  const jobTitle = String(slots.job_title ?? slots.main_headline ?? '').trim();
  const jobBadge = String(slots.job_badge || '').trim();
  const locationLine = String(slots.location_line ?? slots.bottom_cta ?? '').trim();
  const pills = Array.isArray(slots.fact_pills)
    ? slots.fact_pills.map((p) => String(p || '').trim()).filter(Boolean)
    : [];

  if (kicker.length > SLOT_LIMITS.kicker_ribbon.max) {
    warnings.push(`Hook / Kicker zu lang (${kicker.length}/${SLOT_LIMITS.kicker_ribbon.max})`);
  }
  if (jobTitle.length > SLOT_LIMITS.job_title.max) {
    warnings.push(`Berufstitel zu lang (${jobTitle.length}/${SLOT_LIMITS.job_title.max})`);
  }
  if (jobBadge.length > SLOT_LIMITS.job_badge.max) {
    warnings.push(`Titel-Zusatz zu lang (${jobBadge.length}/${SLOT_LIMITS.job_badge.max})`);
  }
  if (locationLine.length > SLOT_LIMITS.location_line.max) {
    warnings.push(`Einsatzgebiet zu lang (${locationLine.length}/${SLOT_LIMITS.location_line.max})`);
  }
  if (pills.length > SLOT_LIMITS.fact_pills.maxCount) {
    warnings.push(`Maximal ${SLOT_LIMITS.fact_pills.maxCount} Fakten-Punkte erlaubt`);
  }
  const pillsChars = pills.slice(0, SLOT_LIMITS.fact_pills.maxCount).join('').length;
  if (pillsChars > SLOT_LIMITS.fact_pills.maxTotalChars) {
    warnings.push(`Fakten-Punkte gesamt zu lang (${pillsChars}/${SLOT_LIMITS.fact_pills.maxTotalChars})`);
  }
  return {
    warnings,
    counts: {
      kicker_ribbon: kicker.length,
      job_title: jobTitle.length,
      job_badge: jobBadge.length,
      location_line: locationLine.length,
      fact_pills_count: pills.length,
      fact_pills_chars: pillsChars
    }
  };
}

/**
 * Skalen-unabhaengiges Auto-Fit (strikt scrollHeight / clientWidth, NIEMALS getBoundingClientRect).
 */
export function fitHeadlineInElement(el, options = {}) {
  if (!el) return 0;
  const maxFontPx = Number(options.maxFontPx || 72);
  const minFontPx = Number(options.minFontPx || 40);
  const maxHeightPx = Number(options.maxHeightPx || 140);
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

function createMapPinSvg() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', '22');
  svg.setAttribute('height', '22');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2.2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('class', 'mxs-creative-pin-svg');

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z');
  svg.appendChild(path);

  const circle = document.createElementNS(SVG_NS, 'circle');
  circle.setAttribute('cx', '12');
  circle.setAttribute('cy', '10');
  circle.setAttribute('r', '3');
  svg.appendChild(circle);

  return svg;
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
  z-index: 1;
}
.mxs-creative-veil-top {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 240px;
  z-index: 2;
  pointer-events: none;
}
.mxs-creative-veil-bottom {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 460px;
  z-index: 2;
  pointer-events: none;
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
  padding: 15px 26px;
  border-radius: 6px;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  font-weight: 800;
  font-size: 25px;
  line-height: 1.2;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);
}
.mxs-creative-logo-box {
  flex: 0 0 auto;
  background: rgba(255, 255, 255, 0.96);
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
.mxs-creative-band {
  position: absolute;
  left: 0;
  right: 0;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 10px;
}
.mxs-creative-band-title-row {
  width: 100%;
  font-family: 'Plus Jakarta Sans', 'Inter', sans-serif;
  font-weight: 800;
  line-height: 1.06;
  letter-spacing: -0.02em;
  text-transform: uppercase;
  text-align: center;
  word-wrap: break-word;
  overflow-wrap: break-word;
}
.mxs-creative-band-job-title {
  display: inline;
  font-weight: 800;
}
.mxs-creative-band-job-badge {
  display: inline-block;
  font-size: 0.56em;
  font-weight: 700;
  letter-spacing: 0.02em;
  vertical-align: baseline;
  margin-left: 14px;
  opacity: 0.94;
}
.mxs-creative-band-location {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  width: 100%;
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 23px;
  line-height: 1.25;
  letter-spacing: 0.01em;
}
.mxs-creative-pin-svg {
  flex: 0 0 auto;
}
.mxs-creative-band-facts {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 12px;
  width: 100%;
  font-family: 'Inter', sans-serif;
  font-weight: 700;
  font-size: 21px;
  line-height: 1.25;
}
.mxs-creative-band-dot {
  opacity: 0.72;
}
.mxs-creative-safezone-overlay {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 9;
}
.mxs-safezone-blocked {
  position: absolute;
  background: repeating-linear-gradient(
    -45deg,
    rgba(236, 72, 153, 0.26) 0 18px,
    rgba(11, 14, 20, 0.36) 18px 36px
  );
  border: 4px dashed #f472b6;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}
.mxs-safezone-top {
  top: 0;
  left: 0;
  right: 0;
  border-top: none;
  border-left: none;
  border-right: none;
}
.mxs-safezone-bottom {
  bottom: 0;
  left: 0;
  right: 0;
  border-bottom: none;
  border-left: none;
  border-right: none;
}
.mxs-safezone-right {
  top: 240px;
  bottom: 460px;
  right: 0;
  width: 120px;
  border-right: none;
  border-top: none;
  border-bottom: none;
}
.mxs-safezone-pill {
  background: rgba(11, 14, 20, 0.92);
  color: #ffffff;
  border: 2px solid #f472b6;
  border-radius: 8px;
  padding: 10px 22px;
  font-family: 'Inter', sans-serif;
  font-weight: 800;
  font-size: 22px;
  line-height: 1.2;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  white-space: nowrap;
}
.mxs-safezone-pill-vertical {
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  font-size: 19px;
  padding: 18px 10px;
}
.mxs-safezone-feed-guide {
  position: absolute;
  inset: 32px;
  border: 4px dashed rgba(34, 197, 94, 0.90);
  border-radius: 8px;
  box-sizing: border-box;
}
.mxs-safezone-pill-ok {
  position: absolute;
  top: 150px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(11, 14, 20, 0.92);
  color: #bbf7d0;
  border: 2px solid #22c55e;
  border-radius: 8px;
  padding: 10px 22px;
  font-family: 'Inter', sans-serif;
  font-weight: 800;
  font-size: 20px;
  line-height: 1.25;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  white-space: nowrap;
}
`;
}

/**
 * Rendert ein vollstaendiges Creative-DOM in containerEl (strikt ueber textContent).
 */
export function renderCreativeIntoContainer(containerEl, config = {}) {
  if (!containerEl) {
    throw new Error('renderCreativeIntoContainer requires containerEl');
  }
  const formatKey = CI_BAND_FORMATS[config.format] ? config.format : '4x5';
  const fmt = CI_BAND_FORMATS[formatKey];
  const preset = HERO_STYLE_PRESETS[config.heroStyle] || HERO_STYLE_PRESETS['swiss-bau'];
  const ciHex = normalizeHexColor(config.brandColor || '#e30613');
  const contrast = computeContrastText(ciHex);
  const slots = config.slots || {};
  const slotValidation = validateSlotCounts(slots);

  const rawBandOp = slots.band_opacity;
  const parsedBandOp = (rawBandOp === '' || rawBandOp === null || rawBandOp === undefined) ? 96 : Number(rawBandOp);
  const bandOpacityPct = Math.max(40, Math.min(100, Number.isFinite(parsedBandOp) ? parsedBandOp : 96));
  const bandAlpha = bandOpacityPct / 100;

  const veilOpacityPctRaw = Number(slots.bg_veil_opacity ?? 30);
  const veilOpacityPct = Math.max(0, Math.min(80, Number.isFinite(veilOpacityPctRaw) ? veilOpacityPctRaw : 30));
  const veilAlpha = veilOpacityPct / 100;
  const veilTone = slots.bg_veil_tone === 'dark' ? 'dark' : 'light';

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

  // 1. Vollbild-Foto (auch in 9:16 100 % Full-Bleed ohne schwarze Balken)
  const bgFocus = normalizeBgFocus(slots);
  if (config.imageSrc) {
    const img = document.createElement('img');
    img.className = 'mxs-creative-bg';
    img.src = config.imageSrc;
    img.alt = String(config.imageAlt || config.brandName || 'Recruiting Ad');
    if (bgFocus.hasCustom) {
      img.style.objectPosition = `${bgFocus.x}% ${bgFocus.y}%`;
    } else if (config.objectPosition) {
      img.style.objectPosition = config.objectPosition;
    }
    stage.appendChild(img);
  }

  // 2. Scrim overlay (sanft, damit Motiv im Zentrum strahlt)
  const scrim = document.createElement('div');
  scrim.className = 'mxs-creative-scrim';
  scrim.style.background = preset.scrimGradient;
  stage.appendChild(scrim);

  // 3. 9:16 Konfigurierbarer Safe-Zone-Schleier (Top 240px & Bottom 460px)
  if (formatKey === '9x16' && veilAlpha > 0) {
    const veilRgba = veilTone === 'dark'
      ? `rgba(11, 14, 20, ${Number(veilAlpha.toFixed(2))})`
      : `rgba(255, 255, 255, ${Number(veilAlpha.toFixed(2))})`;

    const veilTop = document.createElement('div');
    veilTop.className = 'mxs-creative-veil-top';
    veilTop.style.background = veilRgba;
    stage.appendChild(veilTop);

    const veilBottom = document.createElement('div');
    veilBottom.className = 'mxs-creative-veil-bottom';
    veilBottom.style.background = veilRgba;
    stage.appendChild(veilBottom);
  }

  // 4. Top row: Hook Kicker-Ribbon (Top-Left <= 72%) + Logo-Pill (Top-Right)
  const topRow = document.createElement('div');
  topRow.className = 'mxs-creative-top-row';
  topRow.style.top = `${formatKey === '9x16' ? fmt.safeTop + 6 : fmt.safeTop}px`;
  topRow.style.paddingLeft = `${fmt.safeSide}px`;
  topRow.style.paddingRight = `${fmt.safeSide}px`;

  const kickerText = String(slots.kicker_ribbon || '').trim();
  const kickerEl = document.createElement('div');
  kickerEl.className = 'mxs-creative-kicker';
  if (preset.kickerMode === 'ci-solid') {
    kickerEl.style.background = ciHex;
    kickerEl.style.color = contrast.textColor;
  } else {
    kickerEl.style.background = 'rgba(11, 14, 20, 0.86)';
    kickerEl.style.color = '#ffffff';
    kickerEl.style.border = '1px solid rgba(255,255,255,0.24)';
  }
  kickerEl.textContent = kickerText || String(config.roleTitle || '').trim() || 'Direkt vom Arbeitgeber';
  topRow.appendChild(kickerEl);

  const showLogo = slots.show_logo !== false;
  const logoRendered = Boolean(showLogo && config.logoSrc);
  if (logoRendered) {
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

  // 5. CI-Hauptbalken unten (Scroll-Stopp-Hierarchie: Zeile 1 Berufstitel + Zusatz, Zeile 2 Orte + Pin, Zeile 3 Fakten)
  const band = document.createElement('div');
  band.className = 'mxs-creative-band';
  band.style.height = `${fmt.bottomBandHeight}px`;
  band.style.bottom = `${fmt.bottomOffset ?? fmt.safeBottom ?? 0}px`;
  band.style.padding = `18px ${fmt.safeSide}px`;

  const isObsidianAccent = preset.bandMode === 'obsidian-accent-line';
  if (isObsidianAccent) {
    band.style.background = hexToRgba('#0f172a', bandAlpha);
    band.style.color = '#ffffff';
    band.style.borderTop = `8px solid ${ciHex}`;
  } else {
    band.style.background = hexToRgba(ciHex, bandAlpha);
    band.style.color = contrast.textColor;
  }

  // Zeile 1: GROSS job_title + Inline-Zusatz job_badge
  const resolvedJobTitle = String(slots.job_title ?? slots.main_headline ?? '').trim() || String(config.roleTitle || config.brandName || 'OFFENE STELLE').trim().toUpperCase();
  const resolvedJobBadge = String(slots.job_badge || '').trim();

  const titleRow = document.createElement('div');
  titleRow.className = 'mxs-creative-band-title-row';
  const titleSpan = document.createElement('span');
  titleSpan.className = 'mxs-creative-band-job-title';
  titleSpan.textContent = resolvedJobTitle;
  titleRow.appendChild(titleSpan);

  if (resolvedJobBadge) {
    const badgeSpan = document.createElement('span');
    badgeSpan.className = 'mxs-creative-band-job-badge';
    badgeSpan.textContent = resolvedJobBadge;
    titleRow.appendChild(badgeSpan);
  }
  band.appendChild(titleRow);

  // Zeile 2: Zentrierte location_line mit Lucide MapPin
  const resolvedLocation = String(slots.location_line ?? config.bandMetaText ?? slots.bottom_cta ?? '').trim();
  let locRow = null;
  if (resolvedLocation) {
    locRow = document.createElement('div');
    locRow.className = 'mxs-creative-band-location';
    locRow.style.color = isObsidianAccent ? 'rgba(255,255,255,0.92)' : contrast.mutedColor;
    locRow.appendChild(createMapPinSvg());
    const locSpan = document.createElement('span');
    locSpan.textContent = resolvedLocation;
    locRow.appendChild(locSpan);
    band.appendChild(locRow);
  }

  // Zeile 3: Zentrierte fact_pills (max 3 Stichpunkte mit •)
  const pills = Array.isArray(slots.fact_pills)
    ? slots.fact_pills.map((p) => String(p || '').trim()).filter(Boolean).slice(0, SLOT_LIMITS.fact_pills.maxCount)
    : [];
  let pillsRow = null;
  if (pills.length > 0) {
    pillsRow = document.createElement('div');
    pillsRow.className = 'mxs-creative-band-facts';
    pillsRow.style.color = isObsidianAccent ? 'rgba(255,255,255,0.88)' : contrast.mutedColor;
    pills.forEach((pillText, idx) => {
      if (idx > 0) {
        const dot = document.createElement('span');
        dot.className = 'mxs-creative-band-dot';
        dot.textContent = '•';
        dot.setAttribute('aria-hidden', 'true');
        pillsRow.appendChild(dot);
      }
      const item = document.createElement('span');
      item.textContent = pillText;
      pillsRow.appendChild(item);
    });
    band.appendChild(pillsRow);
  }

  stage.appendChild(band);

  // 6. Optional Safe-Zone Visual Guide Overlay (Studio Tab 2 Toggle)
  if (config.showSafeZones) {
    const sz = document.createElement('div');
    sz.className = 'mxs-creative-safezone-overlay';
    if (formatKey === '9x16') {
      const topZone = document.createElement('div');
      topZone.className = 'mxs-safezone-blocked mxs-safezone-top';
      topZone.style.height = `${fmt.safeTop}px`;
      const topPill = document.createElement('span');
      topPill.className = 'mxs-safezone-pill';
      topPill.textContent = `META SPERRZONE OBEN · ${fmt.safeTop} PX`;
      topZone.appendChild(topPill);
      sz.appendChild(topZone);

      const rightZone = document.createElement('div');
      rightZone.className = 'mxs-safezone-blocked mxs-safezone-right';
      const rightPill = document.createElement('span');
      rightPill.className = 'mxs-safezone-pill mxs-safezone-pill-vertical';
      rightPill.textContent = 'REELS-ICONS · 120 PX';
      rightZone.appendChild(rightPill);
      sz.appendChild(rightZone);

      const bottomZone = document.createElement('div');
      bottomZone.className = 'mxs-safezone-blocked mxs-safezone-bottom';
      bottomZone.style.height = `${fmt.safeBottom}px`;
      const bottomPill = document.createElement('span');
      bottomPill.className = 'mxs-safezone-pill';
      bottomPill.textContent = `META SPERRZONE UNTEN · ${fmt.safeBottom} PX (TEXT & CTA)`;
      bottomZone.appendChild(bottomPill);
      sz.appendChild(bottomZone);
    } else {
      const feedGuide = document.createElement('div');
      feedGuide.className = 'mxs-safezone-feed-guide';
      const okPill = document.createElement('span');
      okPill.className = 'mxs-safezone-pill-ok';
      okPill.textContent = 'FEED-FORMAT: KEIN META-OVERLAY UNTEN · BALKEN 100 % SICHTBAR';
      feedGuide.appendChild(okPill);
      sz.appendChild(feedGuide);
    }
    stage.appendChild(sz);
  }

  containerEl.appendChild(stage);

  // 7. Scale-independent auto-fit gegen echtes Netto-Innenmass des CI-Balkens (nach DOM-Insert)
  const borderTopPx = isObsidianAccent ? 8 : 0;
  const bandVertPadPx = 36 + borderTopPx;
  const locH = locRow ? locRow.scrollHeight : 0;
  const pillsH = pillsRow ? pillsRow.scrollHeight : 0;
  const gapCount = (locRow ? 1 : 0) + (pillsRow ? 1 : 0);
  const nettoTitleMaxH = Math.max(44, fmt.bottomBandHeight - bandVertPadPx - locH - pillsH - gapCount * 10);

  const fittedFontPx = fitHeadlineInElement(titleRow, {
    maxFontPx: fmt.headlineMaxPx,
    minFontPx: fmt.headlineMinPx,
    maxHeightPx: Math.min(fmt.headlineMaxHeightPx, nettoTitleMaxH)
  });

  return {
    width: fmt.width,
    height: fmt.height,
    fittedFontPx,
    contrast,
    slotValidation,
    logoRendered,
    bgFocus
  };
}
