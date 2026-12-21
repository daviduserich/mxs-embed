#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
build_spielwiese_site.py – Interne FastSite Spielwiese (Demo & Blog-Werkstatt)
================================================================================
Erzeugt preview-spielwiese/ (Start, Blog-Beispiel Stufe 0 mit 3 Artikeln,
Bausteine, Kontakt-Test im preview_safe_mode, 404, robots.txt Disallow all).
Canary: UI-LAYOUT-2026-V1 | LANG-CH-2026-V1 (100 % ss, 0 Em-Dash, 0 Drittdomains)
"""

from __future__ import annotations

import json
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = REPO_ROOT / "preview-spielwiese"

SVG_BOOK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/></svg>'
SVG_PLUS_SQUARE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 12h8"/><path d="M12 8v8"/></svg>'
SVG_IMAGE = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>'
SVG_COLUMNS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 3v18"/><path d="M15 3v18"/></svg>'
SVG_LAYERS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/></svg>'
SVG_HISTORY = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l4 2"/></svg>'
SVG_ARROW_LEFT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></svg>'
SVG_LINK = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>'
SVG_CLOSE_SM = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
SVG_ARROW_RIGHT = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>'
SVG_MENU = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>'
SVG_CLOSE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
SVG_CHECK = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'
SVG_SHIELD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/></svg>'
SVG_CHEVRON_DOWN = '<svg class="reader-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>'

COMMON_CSS = """
@font-face {
  font-family: 'Plus Jakarta Sans';
  src: url('/webpilot/fonts/plus-jakarta-sans-v5.3.1-latin-wght.woff2') format('woff2');
  font-weight: 400 800;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Plus Jakarta Sans';
  src: url('/webpilot/fonts/plus-jakarta-sans-v5.3.1-latin-ext-wght.woff2') format('woff2');
  font-weight: 400 800;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF;
}
@font-face {
  font-family: 'Inter';
  src: url('/webpilot/fonts/inter-v5.3.1-latin-wght.woff2') format('woff2');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
}
@font-face {
  font-family: 'Inter';
  src: url('/webpilot/fonts/inter-v5.3.1-latin-ext-wght.woff2') format('woff2');
  font-weight: 400 700;
  font-style: normal;
  font-display: swap;
  unicode-range: U+0100-02AF, U+0304, U+0308, U+0329, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20CF, U+2113, U+2C60-2C7F, U+A720-A7FF;
}

:root {
  --canvas: #FAFAF8;
  --surface: #FFFFFF;
  --tint: #F1F3F2;
  --ink: #111318;
  --muted: #4B5563;
  --accent: #0F766E;
  --accent-hover: #0D5D57;
  --accent-soft: #E6F4F2;
  --border: #E2E5E3;
  --font-head: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --radius-sm: 4px;
  --radius-md: 8px;
  --container-max: 1100px;
}

*, *::before, *::after {
  box-sizing: border-box;
}

html {
  overflow-x: clip;
  scroll-behavior: smooth;
  font-size: 16px;
}

body {
  margin: 0;
  padding: 0;
  overflow-x: clip;
  background-color: var(--canvas);
  color: var(--ink);
  font-family: var(--font-body);
  line-height: 1.65;
  -webkit-font-smoothing: antialiased;
  caret-color: var(--accent);
}

::selection {
  background: var(--accent-soft);
  color: var(--ink);
}

a {
  color: inherit;
  text-underline-offset: 3px;
}

:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}

img {
  max-width: 100%;
  height: auto;
  display: block;
}

h1, h2, h3, h4 {
  font-family: var(--font-head);
  color: var(--ink);
  letter-spacing: -0.02em;
  line-height: 1.18;
  margin: 0;
}

p {
  margin: 0;
  color: var(--muted);
}

.num {
  font-variant-numeric: tabular-nums;
}

.wp-skip-link {
  position: fixed;
  left: 12px;
  top: 12px;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  background: var(--ink);
  color: #FFFFFF;
  z-index: 200;
  font-size: 0.9rem;
  font-weight: 600;
  border-radius: var(--radius-sm);
}

.wp-skip-link:focus {
  width: auto;
  height: auto;
  padding: 10px 16px;
  overflow: visible;
  clip-path: none;
}

.container {
  max-width: var(--container-max);
  margin: 0 auto;
  padding-inline: 24px;
  width: 100%;
}

/* Header & Navigation */
.top-bar {
  position: sticky;
  top: 0;
  z-index: 100;
  background: rgba(250, 250, 248, 0.94);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid var(--border);
}

.top-bar-inner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding: 14px 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.brand-link {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  text-decoration: none;
  white-space: nowrap;
  flex-shrink: 0;
}

.brand-mark {
  width: 32px;
  height: 32px;
  border-radius: var(--radius-md);
  background: var(--accent);
  color: #FFFFFF;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-head);
  font-weight: 800;
  font-size: 0.95rem;
  letter-spacing: -0.02em;
}

.brand-text {
  font-family: var(--font-head);
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--ink);
  letter-spacing: -0.02em;
}

.brand-text span {
  font-weight: 400;
  color: var(--muted);
}

.brand-badge {
  font-family: var(--font-head);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 3px 7px;
  border-radius: var(--radius-sm);
  line-height: 1.1;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: nowrap;
}

.nav-links a {
  text-decoration: none;
  font-size: 0.92rem;
  font-weight: 500;
  color: var(--muted);
  white-space: nowrap;
  padding: 6px 0;
  border-bottom: 2px solid transparent;
  transition: color 0.16s ease, border-color 0.16s ease;
}

.nav-links a:hover {
  color: var(--ink);
}

.nav-links a.active {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--accent);
}

.nav-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--accent);
  color: #FFFFFF !important;
  font-weight: 600 !important;
  padding: 9px 16px !important;
  border-radius: var(--radius-md);
  border-bottom: none !important;
  text-decoration: none;
  white-space: nowrap;
  transition: background-color 0.16s ease;
}

.nav-cta:hover {
  background: var(--accent-hover);
}

.nav-toggle {
  display: none;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  width: 40px;
  height: 40px;
  align-items: center;
  justify-content: center;
  color: var(--ink);
  cursor: pointer;
  padding: 0;
}

.mobile-drawer {
  display: none;
  position: fixed;
  top: 69px;
  left: 0;
  right: 0;
  z-index: 99;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
  box-shadow: 0 12px 28px rgba(17, 19, 24, 0.08);
  padding: 16px 24px 20px;
}

.mobile-drawer.open {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.mobile-drawer a {
  text-decoration: none;
  font-size: 1rem;
  font-weight: 500;
  color: var(--ink);
  padding: 10px 12px;
  border-radius: var(--radius-md);
}

.mobile-drawer a.active {
  background: var(--accent-soft);
  color: var(--accent-hover);
  font-weight: 600;
}

/* Kickers (pure left-aligned, no ::before dash, #UI-01) */
.section-kicker {
  display: block;
  font-family: var(--font-head);
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--accent);
  margin-bottom: 12px;
  background: transparent;
  border: none;
  padding: 0;
}

/* Buttons */
.cta-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-family: var(--font-body);
  font-size: 0.94rem;
  font-weight: 600;
  text-decoration: none;
  padding: 12px 20px;
  border-radius: var(--radius-md);
  border: 1px solid transparent;
  cursor: pointer;
  transition: background-color 0.16s ease, border-color 0.16s ease, color 0.16s ease;
  white-space: nowrap;
}

.btn-primary {
  background: var(--accent);
  color: #FFFFFF;
}

.btn-primary:hover {
  background: var(--accent-hover);
}

.btn-secondary {
  background: var(--surface);
  color: var(--ink);
  border-color: var(--border);
}

.btn-secondary:hover {
  border-color: var(--ink);
}

/* Sections */
.section-wrap {
  padding-block: 72px;
}

.section-tint {
  background: var(--tint);
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.section-header {
  max-width: 720px;
  margin-bottom: 40px;
}

.section-header h2 {
  font-size: clamp(1.7rem, 3vw, 2.25rem);
  font-weight: 700;
  margin-bottom: 12px;
}

.section-header p {
  font-size: 1.02rem;
  line-height: 1.65;
}

/* Hero (Startseite) */
.hero-section {
  padding-block: 64px 72px;
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  gap: 44px;
  align-items: stretch;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 28px;
}

.hero-copy h1 {
  font-size: clamp(2.1rem, 4vw, 3.1rem);
  font-weight: 800;
  line-height: 1.1;
  margin-bottom: 18px;
}

.hero-lead {
  font-size: 1.08rem;
  line-height: 1.65;
  color: var(--muted);
  max-width: 54ch;
}

.hero-facts {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
  padding-top: 8px;
}

.hero-fact-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 16px;
}

.hero-fact-card strong {
  display: block;
  font-family: var(--font-head);
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--ink);
  margin-bottom: 4px;
}

.hero-fact-card span {
  display: block;
  font-size: 0.86rem;
  color: var(--muted);
  line-height: 1.45;
}

.hero-media-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  height: 100%;
}

.hero-media-frame {
  flex: 1 1 auto;
  min-height: 280px;
  background: var(--tint);
  overflow: hidden;
}

.hero-media-frame img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.hero-media-caption {
  padding: 16px 20px;
  border-top: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  background: var(--surface);
}

.hero-media-caption strong {
  font-family: var(--font-head);
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--ink);
}

.hero-media-caption span {
  font-size: 0.82rem;
  color: var(--muted);
}

/* Page Hero (Subpages) */
.page-hero {
  padding-block: 56px 48px;
  background: var(--surface);
  border-bottom: 1px solid var(--border);
}

.page-hero h1 {
  font-size: clamp(1.9rem, 3.6vw, 2.75rem);
  font-weight: 800;
  margin-bottom: 14px;
  max-width: 24ch;
}

.page-hero p {
  font-size: 1.06rem;
  max-width: 64ch;
  line-height: 1.65;
}

.hint-strip {
  margin-top: 28px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.hint-item {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: var(--canvas);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 14px 16px;
  font-size: 0.88rem;
  color: var(--ink);
  line-height: 1.45;
}

.hint-item svg {
  color: var(--accent);
  flex-shrink: 0;
  margin-top: 2px;
}

/* Standard Cards Grid (.dl-grid / .dl-card) */
.dl-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  align-items: stretch;
}

.dl-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.dl-icon {
  width: 38px;
  height: 38px;
  border-radius: var(--radius-md);
  background: var(--accent-soft);
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.dl-step-badge {
  display: inline-block;
  align-self: flex-start;
  font-family: var(--font-head);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 3px 8px;
  border-radius: var(--radius-sm);
}

.dl-card h3 {
  font-size: 1.12rem;
  font-weight: 700;
}

.dl-card p {
  font-size: 0.94rem;
  line-height: 1.6;
}

/* Home Blog Teaser Strip */
.teaser-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.teaser-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 20px;
  text-decoration: none;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 14px;
  transition: border-color 0.16s ease;
}

.teaser-card:hover {
  border-color: var(--accent);
}

.teaser-meta {
  font-size: 0.8rem;
  color: var(--muted);
  display: flex;
  align-items: center;
  gap: 8px;
}

.teaser-cat {
  color: var(--accent);
  font-weight: 600;
}

.teaser-card h3 {
  font-size: 1.04rem;
  font-weight: 700;
  line-height: 1.32;
}

.teaser-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--accent);
}

/* Blog Grid & Expandable Article Cards (Stufe 0) */
.blog-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 24px;
  align-items: stretch;
}

.blog-grid:has(details[open]) {
  align-items: start;
}

.blog-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  transition: border-color 0.16s ease;
}

.blog-card:hover {
  border-color: #BFC9C5;
}

.blog-media {
  aspect-ratio: 16 / 10;
  background: var(--tint);
  overflow: hidden;
}

.blog-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.blog-body {
  padding: 22px;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  gap: 12px;
}

.blog-meta {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  font-size: 0.8rem;
  color: var(--muted);
}

.blog-cat {
  display: inline-block;
  font-family: var(--font-head);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--accent);
  background: var(--accent-soft);
  padding: 3px 8px;
  border-radius: var(--radius-sm);
}

.blog-card h3 {
  font-size: 1.18rem;
  font-weight: 700;
  line-height: 1.28;
}

.blog-teaser {
  font-size: 0.94rem;
  line-height: 1.6;
  color: var(--muted);
}

.blog-reader {
  margin-top: auto;
  border-top: 1px solid var(--border);
  padding-top: 12px;
}

.blog-reader summary {
  list-style: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: var(--font-head);
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--accent);
  padding: 4px 0;
  user-select: none;
}

.blog-reader summary::-webkit-details-marker {
  display: none;
}

.blog-reader summary:hover {
  color: var(--accent-hover);
}

.reader-chevron {
  transition: transform 0.2s ease;
  flex-shrink: 0;
}

.blog-reader[open] .reader-chevron {
  transform: rotate(180deg);
}

.blog-fulltext {
  padding-top: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  font-size: 0.92rem;
  line-height: 1.68;
  color: var(--ink);
}

.blog-fulltext p {
  color: #2B313B;
}

.blog-callout {
  background: var(--canvas);
  border-left: 3px solid var(--accent);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  padding: 12px 14px;
  font-size: 0.88rem;
  color: var(--ink);
}


.blog-media {
  cursor: pointer;
}

.blog-media img {
  transition: transform 0.28s ease;
}

.blog-card:hover .blog-media img {
  transform: scale(1.02);
}

.blog-card h3 {
  cursor: pointer;
  transition: color 0.16s ease;
}

.blog-card:hover h3 {
  color: var(--accent-hover);
}

/* 1-Spalten-Journal-Modus im Cockpit */
@media (min-width: 769px) {
  .blog-grid[data-wp-cols="1"] {
    max-width: 860px;
  }

  .blog-grid[data-wp-cols="1"] .blog-card {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
  }

  .blog-grid[data-wp-cols="1"] .blog-media {
    height: 100%;
    aspect-ratio: auto;
    min-height: 220px;
  }

  .blog-grid[data-wp-cols="1"] .blog-body {
    padding: 26px 28px;
  }
}

/* Ruhiges 740px Magazin-Lesefenster */
.blog-modal {
  width: min(740px, calc(100vw - 24px));
  max-height: min(90vh, 920px);
  margin: auto;
  padding: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--ink);
  box-shadow: 0 24px 64px rgba(17, 19, 24, 0.24);
  overflow: hidden;
}

.blog-modal[open] {
  display: flex;
  flex-direction: column;
}

.blog-modal::backdrop {
  background: rgba(17, 19, 24, 0.56);
  backdrop-filter: blur(4px);
}

.blog-modal-head {
  padding: 14px 24px;
  border-bottom: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--surface);
  flex-shrink: 0;
}

.blog-modal-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 0.84rem;
  color: var(--muted);
  min-width: 0;
}

.blog-modal-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.modal-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 36px;
  padding: 0 12px;
  font-family: var(--font-body);
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--ink);
  background: var(--canvas);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  cursor: pointer;
  white-space: nowrap;
  transition: border-color 0.16s ease, background-color 0.16s ease, color 0.16s ease;
}

.modal-btn:hover:not(:disabled) {
  border-color: var(--ink);
  background: var(--surface);
}

.modal-btn:disabled {
  opacity: 0.42;
  cursor: not-allowed;
}

.modal-btn-close {
  background: var(--ink);
  color: #FFFFFF;
  border-color: var(--ink);
}

.modal-btn-close:hover:not(:disabled) {
  background: #272B35;
  border-color: #272B35;
  color: #FFFFFF;
}

.modal-btn-copied {
  background: var(--accent-soft);
  border-color: #8BC9C2;
  color: var(--accent-hover);
}

.blog-modal-scroll {
  overflow-y: auto;
  padding: 28px 32px 34px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  flex: 1 1 auto;
}

.blog-modal-img {
  width: 100%;
  aspect-ratio: 16 / 10;
  max-height: 360px;
  object-fit: cover;
  border-radius: var(--radius-md);
  background: var(--tint);
}

.blog-modal-title {
  font-family: var(--font-head);
  font-size: clamp(1.5rem, 3vw, 2.05rem);
  line-height: 1.18;
  font-weight: 800;
  color: var(--ink);
  letter-spacing: -0.025em;
}

.blog-modal-teaser {
  font-size: 1.08rem;
  line-height: 1.68;
  color: #374151;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border);
}

.blog-modal-body {
  display: flex;
  flex-direction: column;
  gap: 15px;
  font-size: 1.02rem;
  line-height: 1.8;
  color: #1F2937;
  max-width: 64ch;
}

.blog-modal-body p {
  color: #1F2937;
  margin: 0;
}

.blog-modal-body .blog-callout {
  margin-top: 6px;
  padding: 14px 16px;
  font-size: 0.94rem;
  line-height: 1.6;
}

.blog-modal-foot {
  padding: 14px 24px;
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--canvas);
  flex-shrink: 0;
}

@media (max-width: 640px) {
  .blog-modal {
    width: calc(100vw - 12px);
    max-height: 94vh;
  }

  .blog-modal-head {
    padding: 12px 14px;
    flex-wrap: wrap;
  }

  .blog-modal-scroll {
    padding: 18px 18px 26px;
    gap: 16px;
  }

  .blog-modal-foot {
    padding: 12px 14px;
  }

  .modal-btn {
    padding: 0 10px;
    font-size: 0.82rem;
  }
}

/* FAQ Grid */
.faq-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-items: stretch;
}

.faq-item {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 22px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.faq-item h3 {
  font-size: 1.04rem;
  font-weight: 700;
}

.faq-item p {
  font-size: 0.93rem;
  line-height: 1.6;
}

/* Story Split (Bausteine) */
.split-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 44px;
  align-items: stretch;
}

.split-media {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  overflow: hidden;
  background: var(--tint);
}

.split-media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.split-copy {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 16px;
}

.split-copy h2 {
  font-size: clamp(1.6rem, 2.8vw, 2.1rem);
  font-weight: 700;
}

.check-list {
  list-style: none;
  margin: 4px 0 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.check-list li {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  font-size: 0.95rem;
  color: var(--ink);
}

.check-list svg {
  color: var(--accent);
  flex-shrink: 0;
  margin-top: 4px;
}

/* Contact Page */
.contact-grid {
  display: grid;
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
  gap: 36px;
  align-items: start;
}

.contact-info-card, .contact-form-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 28px;
}

.contact-info-card {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.safe-notice {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  background: var(--accent-soft);
  border: 1px solid #B7DDD8;
  border-radius: var(--radius-md);
  padding: 14px;
  font-size: 0.88rem;
  color: #0B4A45;
  line-height: 1.5;
}

.safe-notice svg {
  flex-shrink: 0;
  margin-top: 2px;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.form-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 16px;
}

.form-field label {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--ink);
}

.form-ctrl {
  font-family: var(--font-body);
  font-size: 0.95rem;
  color: var(--ink);
  background: var(--canvas);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  padding: 11px 14px;
  width: 100%;
  transition: border-color 0.16s ease, background-color 0.16s ease;
}

.form-ctrl:focus {
  outline: none;
  border-color: var(--accent);
  background: var(--surface);
}

.form-ctrl:user-invalid {
  border-color: #B91C1C;
}

.hp-wrap {
  display: none !important;
}

.consent-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
  font-size: 0.88rem;
  color: var(--muted);
  cursor: pointer;
}

.consent-row input[type="checkbox"] {
  width: 34px;
  height: 34px;
  min-width: 34px;
  min-height: 34px;
  flex: 0 0 34px;
  margin: 0;
  padding: 6px;
  accent-color: var(--accent);
  cursor: pointer;
}

.form-feedback {
  display: none;
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  font-size: 0.9rem;
  line-height: 1.5;
}

.form-feedback.ok {
  display: block;
  background: var(--accent-soft);
  border: 1px solid #8BC9C2;
  color: #0B4A45;
}

.form-feedback.err {
  display: block;
  background: #FEF2F2;
  border: 1px solid #FCA5A5;
  color: #991B1B;
}

/* Footer */
.site-footer {
  background: var(--surface);
  border-top: 1px solid var(--border);
  padding-block: 36px;
}

.footer-inner {
  max-width: var(--container-max);
  margin: 0 auto;
  padding-inline: 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.footer-note {
  font-size: 0.86rem;
  color: var(--muted);
}

.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.footer-links a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 36px;
  padding: 6px 10px;
  text-decoration: none;
  font-size: 0.88rem;
  color: var(--muted);
  font-weight: 500;
  border-radius: var(--radius-sm);
}

.footer-links a:hover {
  color: var(--ink);
}

/* Responsive */
@media (max-width: 960px) {
  .hero-grid,
  .split-grid,
  .contact-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 28px;
  }

  .hint-strip,
  .dl-grid,
  .teaser-grid,
  .blog-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .nav-links {
    display: none;
  }

  .nav-toggle {
    display: inline-flex;
  }

  .section-wrap {
    padding-block: 52px;
  }

  .hero-section {
    padding-block: 36px 52px;
  }

  .page-hero {
    padding-block: 40px 36px;
  }

  .hero-facts,
  .hint-strip,
  .dl-grid,
  .teaser-grid,
  .blog-grid,
  .faq-grid,
  .form-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .cta-row .btn {
    width: 100%;
  }

  .hero-media-caption {
    flex-direction: column;
    align-items: flex-start;
  }
}
"""

MOBILE_NAV_JS = """
<script>
(function () {
  var btn = document.getElementById('wpNavToggle');
  var drawer = document.getElementById('wpMobileDrawer');
  if (!btn || !drawer) return;
  btn.addEventListener('click', function () {
    var open = drawer.classList.toggle('open');
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.innerHTML = open
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="4" x2="20" y1="6" y2="6"/><line x1="4" x2="20" y1="12" y2="12"/><line x1="4" x2="20" y1="18" y2="18"/></svg>';
  });
})();
</script>
"""


def render_header(active: str) -> str:
    def cls(name: str) -> str:
        return ' class="active"' if active == name else ""

    return f"""<a class="wp-skip-link" href="#main-content">Direkt zum Inhalt</a>
<header id="top-bar" class="top-bar" data-section="top-bar">
  <div class="top-bar-inner">
    <a href="index.html" class="brand-link" aria-label="FastSite Spielwiese Startseite">
      <span class="brand-mark">FS</span>
      <span class="brand-text">FastSite <span>Spielwiese</span></span>
      <span class="brand-badge">Demo</span>
    </a>
    <nav class="nav-links" aria-label="Hauptnavigation">
      <a href="index.html"{cls("index")}>Start</a>
      <a href="blog.html"{cls("blog")}>Blog-Beispiel</a>
      <a href="ueber-uns.html"{cls("bausteine")}>Bausteine</a>
      <a href="kontakt.html" class="nav-cta">Kontakt-Test</a>
    </nav>
    <button type="button" class="nav-toggle" id="wpNavToggle" aria-label="Menü öffnen" aria-expanded="false" aria-controls="wpMobileDrawer">{SVG_MENU}</button>
  </div>
</header>
<nav id="wpMobileDrawer" class="mobile-drawer" aria-label="Mobile Navigation">
  <a href="index.html"{cls("index")}>Start</a>
  <a href="blog.html"{cls("blog")}>Blog-Beispiel</a>
  <a href="ueber-uns.html"{cls("bausteine")}>Bausteine</a>
  <a href="kontakt.html"{cls("kontakt")}>Kontakt-Test</a>
</nav>"""


def render_footer() -> str:
    return """<footer id="footer" class="site-footer" data-section="footer">
  <div class="footer-inner">
    <p class="footer-note">FastSite Spielwiese · Interne Demo- und Schulungsseite (noindex, keine echten Kundendaten).</p>
    <nav class="footer-links" aria-label="Footer-Navigation">
      <a href="index.html">Start</a>
      <a href="blog.html">Blog-Beispiel</a>
      <a href="ueber-uns.html">Bausteine</a>
      <a href="kontakt.html">Kontakt-Test</a>
    </nav>
  </div>
</footer>"""


def render_page(title: str, description: str, active: str, body_html: str, extra_js: str = "") -> str:
    return f"""<!DOCTYPE html>
<html lang="de-CH">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="robots" content="noindex, nofollow">
  <title>{title}</title>
  <meta name="description" content="{description}">
  <style>
{COMMON_CSS}
  </style>
</head>
<body>
{render_header(active)}
<main id="main-content">
{body_html}
</main>
{render_footer()}
{MOBILE_NAV_JS}
{extra_js}
</body>
</html>
"""


def build_index() -> str:
    body = f"""
<section id="hero" class="hero-section" data-section="hero">
  <div class="container">
    <div class="hero-grid">
      <div class="hero-copy">
        <div>
          <span class="section-kicker">Interne Test- und Demo-Werkstatt</span>
          <h1>Gemeinsam testen, zeigen und einfach bloggen</h1>
          <p class="hero-lead">Diese geschützte Spielwiese ist für interne Tests und kurze Vorführungen gedacht. Hier lassen sich neue Blogbeiträge, Bilder, Texte und Spalten-Layout gefahrlos ausprobieren, ohne eine echte Kundenwebsite zu berühren.</p>
        </div>
        <div>
          <div class="cta-row">
            <a href="blog.html" class="btn btn-primary">Blog-Beispiel ansehen {SVG_ARROW_RIGHT}</a>
            <a href="#blog-prinzip" class="btn btn-secondary">So funktioniert der Blog</a>
          </div>
          <div class="hero-facts">
            <div class="hero-fact-card">
              <strong>Sofort bereit im Cockpit</strong>
              <span>Blog-Karten lassen sich per Klick kopieren, verschieben und bearbeiten.</span>
            </div>
            <div class="hero-fact-card">
              <strong>Sicher zurücksetzbar</strong>
              <span>Mit einem gemerkten Stand ist die Demo in wenigen Sekunden wieder sauber.</span>
            </div>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <div class="hero-media-frame">
          <img src="images/hero-spielwiese.jpg" width="1400" height="875" alt="Heller Schweizer Arbeitsplatz mit offenem Notizbuch, Kaffeetasse und Keramikvase im Tageslicht" fetchpriority="high">
        </div>
        <div class="hero-media-caption">
          <strong>FastSite Blog-Vorlage (Stufe 0)</strong>
          <span>Ohne Datenbank und ohne Wartung</span>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="blog-prinzip" class="section-wrap" data-section="blog-prinzip" style="padding-top: 8px;">
  <div class="container">
    <div class="section-header">
      <span class="section-kicker">So einfach geht ein Blog in FastSite</span>
      <h2>Drei Schritte statt kompliziertem Redaktionssystem</h2>
      <p data-wp-desc="true">Für Betriebe, Praxen oder Autorinnen, die ab und zu eine Geschichte oder einen Rückblick teilen, reicht eine saubere Journal-Seite im Cockpit völlig aus.</p>
    </div>
    <div class="dl-grid" data-wp-grid="true" data-wp-cols="3">
      <div class="dl-card" data-wp-item="true" id="step-card-1">
        <div class="dl-icon">{SVG_PLUS_SQUARE}</div>
        <span class="dl-step-badge">Schritt 1</span>
        <h3>Beitragskarte mit einem Klick kopieren</h3>
        <p>Im Website-Cockpit mit der Maus über eine bestehende Beitragskarte fahren und auf + Darüber klicken. Sofort erscheint ein neuer Platz oben links.</p>
      </div>
      <div class="dl-card" data-wp-item="true" id="step-card-2">
        <div class="dl-icon">{SVG_IMAGE}</div>
        <span class="dl-step-badge">Schritt 2</span>
        <h3>Text, Datum und Foto direkt austauschen</h3>
        <p>Überschrift, Kurztext und den aufgeklappten Artikel direkt in der Vorschau überschreiben. Ein Klick auf das Foto öffnet den Bilder-Pool zum Tauschen.</p>
      </div>
      <div class="dl-card" data-wp-item="true" id="step-card-3">
        <div class="dl-icon">{SVG_COLUMNS}</div>
        <span class="dl-step-badge">Schritt 3</span>
        <h3>Spalten, Reihenfolge und Entwurf steuern</h3>
        <p>Per Drag-and-Drop neu sortieren oder zwischen einer, zwei und drei Spalten wechseln. Erst im Entwurf prüfen und dann ruhig veröffentlichen.</p>
      </div>
    </div>
  </div>
</section>

<section id="blog-vorschau" class="section-wrap section-tint" data-section="blog-vorschau">
  <div class="container">
    <div class="section-header">
      <span class="section-kicker">Direkt ausprobieren</span>
      <h2>Drei fertige Beispiel-Artikel zum Testen</h2>
      <p>Klicken Sie auf einen Beitrag, um direkt das ruhige Lesefenster mit diesem Artikel zu öffnen.</p>
    </div>
    <div class="teaser-grid">
      <a href="blog.html#blog-post-1" class="teaser-card">
        <div>
          <div class="teaser-meta"><span class="teaser-cat">Praxis-Anleitung</span><span class="num">21.12.2026</span></div>
          <h3 style="margin-top:8px;">Neuer Blogbeitrag in 3 Minuten: So duplizieren Sie eine Karte</h3>
        </div>
        <span class="teaser-link">Im Lesefenster öffnen {SVG_ARROW_RIGHT}</span>
      </a>
      <a href="blog.html#blog-post-2" class="teaser-card">
        <div>
          <div class="teaser-meta"><span class="teaser-cat">Geschichten &amp; Alltag</span><span class="num">18.12.2026</span></div>
          <h3 style="margin-top:8px;">Wenn kleine Alltagsmomente zu bleibenden Geschichten werden</h3>
        </div>
        <span class="teaser-link">Im Lesefenster öffnen {SVG_ARROW_RIGHT}</span>
      </a>
      <a href="blog.html#blog-post-3" class="teaser-card">
        <div>
          <div class="teaser-meta"><span class="teaser-cat">Konzept &amp; Strategie</span><span class="num">14.12.2026</span></div>
          <h3 style="margin-top:8px;">Journal-Seite heute, eigene Artikel-Links morgen: Wann welcher Blog passt</h3>
        </div>
        <span class="teaser-link">Im Lesefenster öffnen {SVG_ARROW_RIGHT}</span>
      </a>
    </div>
  </div>
</section>
"""
    return render_page(
        "FastSite Spielwiese – Demo- und Blog-Werkstatt",
        "Interne FastSite Demo-Seite zum gemeinsamen Testen von Cockpit-Funktionen und der einfachen Blog-Vorlage (Stufe 0).",
        "index",
        body,
    )


def build_blog() -> str:
    body = f"""
<section id="blog-hero" class="page-hero" data-section="blog-hero">
  <div class="container">
    <span class="section-kicker">Blog-Vorlage · Stufe 0</span>
    <h1>Einfacher Blog direkt im Website-Cockpit</h1>
    <p>Diese Seite zeigt, wie sich ein ruhiges, übersichtliches Magazin ganz ohne WordPress, Datenbank oder laufende Plugin-Wartung betreiben lässt. Jeder Beitrag öffnet sich in einem angenehmen 740-px-Lesefenster mit eigenem Direkt-Link.</p>
    <div class="hint-strip">
      <div class="hint-item">{SVG_PLUS_SQUARE}<span><strong>Neuer Artikel:</strong> Im Cockpit auf eine Karte fahren und + Darüber wählen.</span></div>
      <div class="hint-item">{SVG_COLUMNS}<span><strong>Layout testen:</strong> 1 Spalte für Autoren-Journal, 2 oder 3 Spalten für Magazin-Raster.</span></div>
      <div class="hint-item">{SVG_HISTORY}<span><strong>Kein Risiko:</strong> Nach dem Testen einfach den gemerkten Stand zurückholen.</span></div>
    </div>
  </div>
</section>

<section id="blog-beitraege" class="section-wrap" data-section="blog-beitraege">
  <div class="container">
    <div class="section-header">
      <span class="section-kicker">Aktuelle Einträge</span>
      <h2>Journal &amp; Beiträge</h2>
      <p data-wp-desc="true">Klicken Sie auf einen Beitrag, um den Artikel im ruhigen 740-px-Lesefenster zu öffnen. Jeder Eintrag hat einen eigenen Direkt-Link zum Teilen auf WhatsApp oder Instagram.</p>
    </div>
    <div class="blog-grid" data-wp-grid="true" data-wp-cols="3">
      <article class="blog-card" data-wp-item="true" id="blog-post-1">
        <div class="blog-media">
          <img src="images/blog-cockpit-workflow.jpg" width="1200" height="750" alt="Minimalistischer Schweizer Schreibtisch mit geordneten Rasterkarten, Bleistift und Lineal" loading="lazy">
        </div>
        <div class="blog-body">
          <div class="blog-meta">
            <span class="blog-cat">Praxis-Anleitung</span>
            <time datetime="2026-12-21" class="num">21. Dezember 2026</time>
          </div>
          <h3>Neuer Blogbeitrag in 3 Minuten: So duplizieren Sie eine Karte</h3>
          <p class="blog-teaser">Ein neuer Eintrag braucht kein leeres Formular und keine Fachkenntnisse. Eine bestehende Karte wird einfach nach oben verdoppelt und direkt in der Ansicht angepasst.</p>
          <details class="blog-reader">
            <summary>Beitrag lesen {SVG_ARROW_RIGHT}</summary>
            <div class="blog-fulltext">
              <p>Sobald Sie im FastSite Cockpit auf den Direkt-Editor wechseln, erkennt das System jede Beitragskarte automatisch als verschiebbare Einheit. Fahren Sie mit der Maus über den obersten Artikel und klicken Sie in der schwebenden Werkzeugleiste auf «+ Darüber».</p>
              <p>Damit entsteht eine identisch gestaltete Kopie am Anfang Ihres Journals. Datum, Kategorie, Überschrift, Kurztext und der ausführliche Text im aufgeklappten Bereich lassen sich direkt überschreiben. Für ein neues Foto genügt ein Klick auf das Bild und die Auswahl aus Ihrem Bilder-Pool.</p>
              <p>Möchten Sie einen älteren Beitrag nach unten schieben oder die Ansicht von drei Spalten auf eine ruhige einspaltige Leseansicht umstellen, passiert das ohne eine einzige Zeile Code direkt über die Raster-Steuerung.</p>
              <div class="blog-callout"><strong>Tipp fürs Ausprobieren:</strong> Speichern Sie Ihre Änderung zuerst nur als Entwurf. So sehen Sie in Ruhe, wie die Karte auf Desktop und Smartphone wirkt, bevor sie live geht.</div>
            </div>
          </details>
        </div>
      </article>

      <article class="blog-card" data-wp-item="true" id="blog-post-2">
        <div class="blog-media">
          <img src="images/blog-geschichten-journal.jpg" width="1200" height="750" alt="Sonniger Morgen am Holztisch mit offenem Journal, Füllfederhalter und Teetasse" loading="lazy">
        </div>
        <div class="blog-body">
          <div class="blog-meta">
            <span class="blog-cat">Geschichten &amp; Alltag</span>
            <time datetime="2026-12-18" class="num">18. Dezember 2026</time>
          </div>
          <h3>Wenn kleine Alltagsmomente zu bleibenden Geschichten werden</h3>
          <p class="blog-teaser">Ein gutes Journal muss nicht laut sein und nicht jede Woche erscheinen. Oft tragen genau die ruhigen Beobachtungen vom Tisch oder aus dem Gespräch am weitesten.</p>
          <details class="blog-reader">
            <summary>Beitrag lesen {SVG_ARROW_RIGHT}</summary>
            <div class="blog-fulltext">
              <p>Viele Menschen schieben das Schreiben auf, weil sie an lange Fachartikel oder feste Redaktionspläne denken. Dabei erinnern sich Leserinnen und Leser fast immer an eine einzige ehrliche Szene: ein Satz aus dem Alltag, eine kleine Wendung, ein Bild im richtigen Licht.</p>
              <p>Für eine Autorin, eine Praxis oder einen Familienbetrieb reicht ein kurzer Rhythmus von ein bis zwei Einträgen pro Monat. Drei ruhige Absätze, ein klares Foto im Querformat und ein passender Titel schaffen mehr Nähe als künstlich gestreckte Texte.</p>
              <p>Durch das ruhige Lesefenster bleibt die Übersichtsseite angenehm ordentlich. Besucher scannen zuerst die Bilder und Titel, öffnen gezielt eine Geschichte in bequemer Buchbreite und teilen sie bei Bedarf per Direkt-Link.</p>
              <div class="blog-callout"><strong>Schreib-Impuls:</strong> Notieren Sie eine echte Frage aus Ihrer letzten Woche und beantworten Sie sie so, wie Sie es bei einem Kaffee erzählen würden.</div>
            </div>
          </details>
        </div>
      </article>

      <article class="blog-card" data-wp-item="true" id="blog-post-3">
        <div class="blog-media">
          <img src="images/blog-strategie-stufen.jpg" width="1200" height="750" alt="Ruhiger Schweizer Arbeitsplatz mit Smartphone, gestapelten Karten und kleinem Olivenzweig" loading="lazy">
        </div>
        <div class="blog-body">
          <div class="blog-meta">
            <span class="blog-cat">Konzept &amp; Strategie</span>
            <time datetime="2026-12-14" class="num">14. Dezember 2026</time>
          </div>
          <h3>Journal-Seite heute, eigene Artikel-Links morgen: Wann welcher Blog passt</h3>
          <p class="blog-teaser">Nicht jedes Projekt braucht sofort eine eigene Blog-Engine. Der Vergleich zeigt nüchtern, wann die schlanke Journal-Seite ausreicht und wann Einzel-URLs sinnvoll sind.</p>
          <details class="blog-reader">
            <summary>Beitrag lesen {SVG_ARROW_RIGHT}</summary>
            <div class="blog-fulltext">
              <p>Die hier gezeigte Stufe 0 ist ideal für rund neunzig Prozent aller KMU-Websites: ein bis zwei Beiträge pro Monat, schnelle Pflege im Cockpit, keine zusätzlichen Serverkosten und keinerlei Sicherheitslücken durch fremde Plugins oder Datenbanken.</p>
              <p>Sobald ein Unternehmen regelmässig Fachratgeber veröffentlicht und jeden Artikel einzeln in Google ranken oder als direkten Link in Newslettern und auf Social Media teilen möchte, lohnt sich Stufe 1: eine kompakte Blog-Engine, die aus jedem Eintrag automatisch eine eigene statische Artikel-Seite erzeugt.</p>
              <p>Der entscheidende Vorteil dieses schrittweisen Weges liegt in der Ruhe: Sie starten sofort mit einer funktionierenden Lösung, sammeln echte Erfahrungen beim Schreiben und erweitern die Technik erst dann, wenn der Bedarf tatsächlich da ist.</p>
              <div class="blog-callout"><strong>Faustregel:</strong> Unter zwölf Artikeln pro Jahr fährt die Journal-Seite (Stufe 0) schneller, günstiger und wartungsfrei.</div>
            </div>
          </details>
        </div>
      </article>
    </div>
  </div>
</section>

<section id="blog-tipps" class="section-wrap section-tint" data-section="blog-tipps">
  <div class="container">
    <div class="section-header">
      <span class="section-kicker">Kurze Antworten für die Praxis</span>
      <h2>Worauf man beim Testen achten kann</h2>
      <p>Vier typische Fragen, die bei der ersten Einführung des Blog-Modells fast immer auftauchen.</p>
    </div>
    <div class="faq-grid" data-wp-grid="true" data-wp-cols="2">
      <div class="faq-item" data-wp-item="true" id="faq-item-1">
        <h3>Welches Bildformat sieht am ruhigsten aus?</h3>
        <p>Querformat im Verhältnis 16:10 (etwa 1200 × 750 px) passt exakt in jede Beitragskarte. Im Bilder-Pool können Fotos vor dem Einsetzen auf das passende Format zugeschnitten werden.</p>
      </div>
      <div class="faq-item" data-wp-item="true" id="faq-item-2">
        <h3>Was passiert, wenn ich mich beim Bearbeiten verklicke?</h3>
        <p>Nichts Schlimmes: Über «Entwurf verwerfen» oder die Zeitreise im Cockpit lässt sich ein früherer gemerkter Stand jederzeit mit einem Klick zurückholen.</p>
      </div>
      <div class="faq-item" data-wp-item="true" id="faq-item-3">
        <h3>Wie ändere ich die Reihenfolge oder Spaltenzahl?</h3>
        <p>Beitragskarten lassen sich per Ziehen innerhalb des Rasters umsortieren. Die Raster-Leiste stellt zwischen einer, zwei, drei und vier Spalten um.</p>
      </div>
      <div class="faq-item" data-wp-item="true" id="faq-item-4">
        <h3>Können Beiträge zuerst ungestört vorbereitet werden?</h3>
        <p>Ja. Alle Änderungen bleiben zunächst im serverseitigen Entwurf. Erst der ausdrückliche Klick auf «Veröffentlichen» macht den neuen Artikel für Besucher sichtbar.</p>
      </div>
    </div>
  </div>
</section>
"""
    dialog_html = f"""
<dialog id="wpBlogReaderDialog" class="blog-modal" aria-labelledby="wpReaderTitle" data-studio-ignore="true">
  <div class="blog-modal-head">
    <div class="blog-modal-meta">
      <span id="wpReaderCat" class="blog-cat"></span>
      <time id="wpReaderDate" class="num"></time>
    </div>
    <div class="blog-modal-actions">
      <button type="button" id="wpReaderCopyBtn" class="modal-btn">{SVG_LINK}<span>Link kopieren</span></button>
      <button type="button" id="wpReaderCloseBtn" class="modal-btn modal-btn-close" aria-label="Lesefenster schliessen">{SVG_CLOSE_SM}<span>Schliessen</span></button>
    </div>
  </div>
  <div class="blog-modal-scroll" id="wpReaderScroll">
    <img id="wpReaderImg" class="blog-modal-img" src="" alt="" width="1200" height="750">
    <h2 id="wpReaderTitle" class="blog-modal-title"></h2>
    <p id="wpReaderTeaser" class="blog-modal-teaser"></p>
    <div id="wpReaderBody" class="blog-modal-body"></div>
  </div>
  <div class="blog-modal-foot">
    <button type="button" id="wpReaderPrevBtn" class="modal-btn">{SVG_ARROW_LEFT}<span>Vorheriger Beitrag</span></button>
    <button type="button" id="wpReaderNextBtn" class="modal-btn"><span>Nächster Beitrag</span>{SVG_ARROW_RIGHT}</button>
  </div>
</dialog>
"""

    reader_js = """
<script>
(function () {
  var section = document.getElementById('blog-beitraege');
  var dialog = document.getElementById('wpBlogReaderDialog');
  if (!section || !dialog) return;

  var elCat = document.getElementById('wpReaderCat');
  var elDate = document.getElementById('wpReaderDate');
  var elImg = document.getElementById('wpReaderImg');
  var elTitle = document.getElementById('wpReaderTitle');
  var elTeaser = document.getElementById('wpReaderTeaser');
  var elBody = document.getElementById('wpReaderBody');
  var elScroll = document.getElementById('wpReaderScroll');
  var btnCopy = document.getElementById('wpReaderCopyBtn');
  var btnClose = document.getElementById('wpReaderCloseBtn');
  var btnPrev = document.getElementById('wpReaderPrevBtn');
  var btnNext = document.getElementById('wpReaderNextBtn');

  var activeCardId = '';
  var copyTimer = null;

  function isCockpitInlineEditing() {
    if (document.documentElement.classList.contains('acp-inline-editing')) return true;
    if (document.body && document.body.classList.contains('acp-inline-editing')) return true;
    if (document.querySelector('[contenteditable="true"]')) return true;
    if (document.getElementById('acp-active-unit-toolbar')) return true;
    return false;
  }

  function getCards() {
    return Array.prototype.slice.call(section.querySelectorAll('article.blog-card'));
  }

  function setCopyLabel(txt, copied) {
    if (!btnCopy) return;
    var span = btnCopy.querySelector('span');
    if (span) span.textContent = txt;
    btnCopy.classList.toggle('modal-btn-copied', !!copied);
  }

  function updateHash(hashValue) {
    if (!window.history || typeof window.history.replaceState !== 'function') return;
    var base = window.location.pathname + window.location.search;
    window.history.replaceState(null, '', hashValue ? (base + '#' + hashValue) : base);
  }

  function openReader(card, shouldUpdateHash) {
    if (!card) return;
    if (typeof dialog.showModal !== 'function') {
      var d = card.querySelector('details.blog-reader');
      if (d) d.open = true;
      return;
    }

    var cards = getCards();
    var idx = cards.indexOf(card);
    activeCardId = card.id || '';

    var cat = card.querySelector('.blog-cat');
    var dt = card.querySelector('time');
    var img = card.querySelector('.blog-media img');
    var title = card.querySelector('h3');
    var teaser = card.querySelector('.blog-teaser');
    var full = card.querySelector('.blog-fulltext');

    if (elCat) elCat.textContent = cat ? cat.textContent.trim() : '';
    if (elDate) {
      elDate.textContent = dt ? dt.textContent.trim() : '';
      if (dt && dt.getAttribute('datetime')) elDate.setAttribute('datetime', dt.getAttribute('datetime'));
    }
    if (elImg) {
      if (img) {
        elImg.src = img.getAttribute('src') || '';
        elImg.alt = img.getAttribute('alt') || '';
        elImg.style.display = 'block';
      } else {
        elImg.style.display = 'none';
      }
    }
    if (elTitle) elTitle.textContent = title ? title.textContent.trim() : '';
    if (elTeaser) elTeaser.textContent = teaser ? teaser.textContent.trim() : '';
    if (elBody) {
      elBody.replaceChildren();
      if (full) {
        var nodes = full.childNodes;
        for (var i = 0; i < nodes.length; i++) {
          elBody.appendChild(nodes[i].cloneNode(true));
        }
      }
    }

    if (btnPrev) {
      btnPrev.disabled = (idx <= 0);
      btnPrev.setAttribute('aria-disabled', idx <= 0 ? 'true' : 'false');
    }
    if (btnNext) {
      btnNext.disabled = (idx < 0 || idx >= cards.length - 1);
      btnNext.setAttribute('aria-disabled', (idx < 0 || idx >= cards.length - 1) ? 'true' : 'false');
    }

    if (copyTimer) clearTimeout(copyTimer);
    setCopyLabel('Link kopieren', false);

    document.documentElement.style.overflow = 'hidden';
    if (!dialog.open) dialog.showModal();
    if (elScroll) elScroll.scrollTop = 0;
    if (shouldUpdateHash && activeCardId) updateHash(activeCardId);
  }

  function closeReader() {
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener('close', function () {
    document.documentElement.style.overflow = '';
    var curHash = (window.location.hash || '').replace(/^#/, '');
    if (curHash && curHash === activeCardId) {
      updateHash('');
    }
  });

  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) closeReader();
  });

  if (btnClose) btnClose.addEventListener('click', closeReader);

  if (btnPrev) {
    btnPrev.addEventListener('click', function () {
      var cards = getCards();
      var idx = cards.findIndex(function (c) { return c.id === activeCardId; });
      if (idx > 0) openReader(cards[idx - 1], true);
    });
  }

  if (btnNext) {
    btnNext.addEventListener('click', function () {
      var cards = getCards();
      var idx = cards.findIndex(function (c) { return c.id === activeCardId; });
      if (idx >= 0 && idx < cards.length - 1) openReader(cards[idx + 1], true);
    });
  }

  if (btnCopy) {
    btnCopy.addEventListener('click', function () {
      var shareUrl = window.location.origin + window.location.pathname + (activeCardId ? ('#' + activeCardId) : '');
      function markDone() {
        setCopyLabel('Link kopiert', true);
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(function () { setCopyLabel('Link kopieren', false); }, 2200);
      }
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(shareUrl).then(markDone).catch(function () {
          window.prompt('Direkt-Link kopieren:', shareUrl);
        });
      } else {
        window.prompt('Direkt-Link kopieren:', shareUrl);
      }
    });
  }

  section.addEventListener('click', function (e) {
    if (isCockpitInlineEditing()) return;
    var trigger = e.target.closest('details.blog-reader summary, .blog-media, article.blog-card h3');
    if (!trigger) return;
    var card = trigger.closest('article.blog-card');
    if (!card) return;
    e.preventDefault();
    openReader(card, true);
  });

  function checkHashOpen() {
    if (isCockpitInlineEditing()) return;
    var h = (window.location.hash || '').replace(/^#/, '');
    if (!h) return;
    var target = document.getElementById(h);
    if (target && target.matches && target.matches('#blog-beitraege article.blog-card')) {
      openReader(target, false);
    }
  }

  window.addEventListener('hashchange', checkHashOpen);
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', checkHashOpen);
  } else {
    checkHashOpen();
  }
})();
</script>
"""

    return render_page(
        "Blog-Beispiel (Stufe 0) – FastSite Spielwiese",
        "Beispielhafte Journal- und Blog-Vorlage (Stufe 0) mit drei Artikeln im ruhigen 740-px-Lesefenster und teilbarem Direkt-Link.",
        "blog",
        body + dialog_html,
        reader_js,
    )


def build_bausteine() -> str:
    body = f"""
<section id="bausteine-hero" class="page-hero" data-section="bausteine-hero">
  <div class="container">
    <span class="section-kicker">Weitere Test-Bereiche</span>
    <h1>Typische Seitenbausteine zum Ausprobieren</h1>
    <p>Neben der Blog-Seite stehen hier ein klassischer Text-Bild-Bereich und drei Leistungskarten bereit, um Direkt-Editor, Bildtausch und Sektions-Fokus gemeinsam durchzugehen.</p>
  </div>
</section>

<section id="story-split" class="section-wrap" data-section="story-split">
  <div class="container">
    <div class="split-grid">
      <div class="split-media">
        <img src="images/blog-geschichten-journal.jpg" width="1200" height="750" alt="Offenes Journal mit Füllfederhalter auf hellem Holztisch im Morgenlicht" loading="lazy">
      </div>
      <div class="split-copy">
        <span class="section-kicker">Text &amp; Bild im Direkt-Editor</span>
        <h2>Ein Bild tauschen und einen Absatz kürzen</h2>
        <p>Diese zweispaltige Sektion eignet sich perfekt, um in einer kurzen Demonstration zu zeigen, wie ruhig das Bearbeiten ohne verschachtelte Backend-Menüs funktioniert.</p>
        <ul class="check-list">
          <li>{SVG_CHECK}<span>Überschrift direkt anklicken und live anpassen</span></li>
          <li>{SVG_CHECK}<span>Bild austauschen und Format auf 16:10, 4:3 oder 1:1 prüfen</span></li>
          <li>{SVG_CHECK}<span>Sektion per Fokus-Modus isoliert betrachten</span></li>
        </ul>
      </div>
    </div>
  </div>
</section>

<section id="modul-karten" class="section-wrap section-tint" data-section="modul-karten">
  <div class="container">
    <div class="section-header">
      <span class="section-kicker">Cockpit-Werkzeuge</span>
      <h2>Was sich in dieser Spielwiese zeigen lässt</h2>
      <p>Alle drei Kernfunktionen sind in der aktuellen Cockpit-Version bereits fest integriert.</p>
    </div>
    <div class="dl-grid" data-wp-grid="true" data-wp-cols="3">
      <div class="dl-card" data-wp-item="true" id="mod-card-1">
        <div class="dl-icon">{SVG_IMAGE}</div>
        <h3>Direkt-Editor &amp; Bildtausch</h3>
        <p>Texte, Links und Fotos direkt auf der sichtbaren Seite tauschen, inklusive Live-Vorschau für Desktop und Smartphone.</p>
      </div>
      <div class="dl-card" data-wp-item="true" id="mod-card-2">
        <div class="dl-icon">{SVG_LAYERS}</div>
        <h3>Sektions-Fokus &amp; Duplizieren</h3>
        <p>Einzelne Abschnitte hervorheben, ganze Sektionen verdoppeln oder einzelne Karten mit der Werkzeugleiste ergänzen.</p>
      </div>
      <div class="dl-card" data-wp-item="true" id="mod-card-3">
        <div class="dl-icon">{SVG_HISTORY}</div>
        <h3>Zeitreise &amp; Light-Modus</h3>
        <p>Gespeicherte Stände vergleichen, Änderungen per Klick zurücknehmen und im Light-Modus die Struktur vor Fehlklicks schützen.</p>
      </div>
    </div>
  </div>
</section>
"""
    return render_page(
        "Bausteine – FastSite Spielwiese",
        "Übersicht über Test-Sektionen und Cockpit-Werkzeuge auf der internen FastSite Spielwiese.",
        "bausteine",
        body,
    )


def build_kontakt() -> str:
    body = f"""
<section id="kontakt-hero" class="page-hero" data-section="kontakt-hero">
  <div class="container">
    <span class="section-kicker">Formular-Test</span>
    <h1>Kontakt-Test im sicheren Vorschaumodus</h1>
    <p>Hier lässt sich der Ablauf eines FastSite Kontaktformulars live vorführen, ohne dass E-Mails an echte Kundenpostfächer gesendet werden.</p>
  </div>
</section>

<section id="kontakt-formular" class="section-wrap" data-section="kontakt-formular">
  <div class="container">
    <div class="contact-grid">
      <div class="contact-info-card">
        <span class="section-kicker">Vorschaumodus aktiv</span>
        <h2 style="font-size:1.5rem;">Sicher testen ohne Risiko</h2>
        <p>Das Formular prüft Eingaben, Pflichtfelder und den technischen Versandweg exakt wie auf einer Live-Seite.</p>
        <div class="safe-notice">
          {SVG_SHIELD}
          <span><strong>preview_safe_mode:</strong> Es werden keine Nachrichten an externe Kundenkonten ausgelöst. Diese Spielwiese bleibt zudem auf <em>noindex</em>.</span>
        </div>
        <div style="padding-top:8px; border-top:1px solid var(--border); font-size:0.9rem; color:var(--muted);">
          <strong style="color:var(--ink); display:block; margin-bottom:4px;">Verwendung</strong>
          Interne Test- und Demo-Webseite für FastSite Schulungen und Blog-Tests.
        </div>
      </div>

      <div class="contact-form-card">
        <form id="spielwieseContactForm" onsubmit="return wpSubmitSpielwieseLead(event);">
          <div class="hp-wrap" aria-hidden="true">
            <label for="wpHoneypot">Bitte leer lassen</label>
            <input type="text" id="wpHoneypot" name="website" tabindex="-1" autocomplete="off">
          </div>
          <div class="form-grid">
            <div class="form-field">
              <label for="contactName">Name *</label>
              <input class="form-ctrl" id="contactName" name="name" type="text" required autocomplete="name" placeholder="Ihr Name">
            </div>
            <div class="form-field">
              <label for="contactEmail">E-Mail-Adresse *</label>
              <input class="form-ctrl" id="contactEmail" name="email" type="email" required autocomplete="email" placeholder="name@beispiel.ch">
            </div>
          </div>
          <div class="form-field">
            <label for="contactTopic">Thema</label>
            <select class="form-ctrl" id="contactTopic" name="topic">
              <option value="Blog-Beispiel testen">Blog-Beispiel testen</option>
              <option value="Allgemeiner Test">Allgemeiner Test</option>
            </select>
          </div>
          <div class="form-field">
            <label for="contactMessage">Kurze Test-Nachricht</label>
            <textarea class="form-ctrl" id="contactMessage" name="message" rows="4" placeholder="Optional: Notiz für den Testlauf"></textarea>
          </div>
          <div class="consent-row">
            <input type="checkbox" id="contactConsent" required>
            <label for="contactConsent">Mir ist bewusst, dass dies eine interne Testseite im geschützten Vorschaumodus ist.</label>
          </div>
          <button type="submit" id="wpSubmitBtn" class="btn btn-primary">Test-Anfrage absenden {SVG_ARROW_RIGHT}</button>
          <div id="wpLeadOk" class="form-feedback" role="status"></div>
          <div id="wpLeadErr" class="form-feedback" role="alert"></div>
        </form>
      </div>
    </div>
  </div>
</section>
"""
    extra_js = """
<script>
window.wpLeadState = { isSubmitting: false, reqSeq: 0 };
function wpSubmitSpielwieseLead(e) {
  if (e && e.preventDefault) e.preventDefault();
  if (window.wpLeadState.isSubmitting) return false;
  var okBox = document.getElementById('wpLeadOk');
  var errBox = document.getElementById('wpLeadErr');
  if (okBox) { okBox.className = 'form-feedback'; okBox.textContent = ''; }
  if (errBox) { errBox.className = 'form-feedback'; errBox.textContent = ''; }
  var hp = document.getElementById('wpHoneypot');
  if (hp && hp.value && hp.value.trim() !== '') {
    if (okBox) {
      okBox.textContent = 'Vielen Dank. Die Test-Anfrage wurde entgegengenommen.';
      okBox.className = 'form-feedback ok';
    }
    return false;
  }
  var name = (document.getElementById('contactName').value || '').trim();
  var email = (document.getElementById('contactEmail').value || '').trim();
  var topic = (document.getElementById('contactTopic').value || 'Blog-Beispiel testen').trim();
  var msg = (document.getElementById('contactMessage').value || '').trim();
  var consent = document.getElementById('contactConsent');
  if (!name || !email || (consent && !consent.checked)) {
    if (errBox) {
      errBox.textContent = 'Bitte füllen Sie Name, E-Mail-Adresse und die Bestätigung aus.';
      errBox.className = 'form-feedback err';
    }
    return false;
  }
  var btn = document.getElementById('wpSubmitBtn');
  window.wpLeadState.isSubmitting = true;
  var mySeq = ++window.wpLeadState.reqSeq;
  if (btn) btn.disabled = true;
  fetch('/api/lead-submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_slug: 'spielwiese',
      preview_safe_mode: true,
      name: name,
      email: email,
      topic: topic,
      message: msg
    })
  })
  .then(function (r) {
    return r.json().catch(function () { return { ok: false }; }).then(function (data) {
      if (!r.ok || (data && data.ok === false)) throw new Error((data && data.error) || ('HTTP ' + r.status));
      return data;
    });
  })
  .then(function () {
    if (mySeq !== window.wpLeadState.reqSeq) return;
    if (okBox) {
      okBox.textContent = 'Test erfolgreich im Vorschaumodus übermittelt (ohne Versand an echte Kundenkonten).';
      okBox.className = 'form-feedback ok';
    }
  })
  .catch(function (err) {
    if (mySeq !== window.wpLeadState.reqSeq) return;
    if (errBox) {
      errBox.textContent = 'Versand im Testmodus fehlgeschlagen (' + ((err && err.message) || 'Fehler') + ').';
      errBox.className = 'form-feedback err';
    }
  })
  .finally(function () {
    window.wpLeadState.isSubmitting = false;
    if (btn) btn.disabled = false;
  });
  return false;
}
</script>
"""
    return render_page(
        "Kontakt-Test – FastSite Spielwiese",
        "Kontaktformular im sicheren Vorschaumodus auf der internen FastSite Spielwiese.",
        "kontakt",
        body,
        extra_js,
    )


def build_404() -> str:
    body = f"""
<section class="section-wrap" style="padding-block: 96px;">
  <div class="container" style="max-width: 640px;">
    <span class="section-kicker">Seite nicht gefunden · 404</span>
    <h1 style="font-size: 2.2rem; margin-bottom: 14px;">Diese Test-Seite gibt es nicht</h1>
    <p style="margin-bottom: 24px;">Der aufgerufene Pfad existiert auf der FastSite Spielwiese nicht oder wurde verschoben.</p>
    <div class="cta-row">
      <a href="index.html" class="btn btn-primary">Zur Startseite {SVG_ARROW_RIGHT}</a>
      <a href="blog.html" class="btn btn-secondary">Zum Blog-Beispiel</a>
    </div>
  </div>
</section>
"""
    return render_page(
        "404 – FastSite Spielwiese",
        "Seite nicht gefunden auf der FastSite Spielwiese.",
        "",
        body,
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    (OUT_DIR / "images").mkdir(parents=True, exist_ok=True)

    (OUT_DIR / "index.html").write_text(build_index(), encoding="utf-8")
    (OUT_DIR / "blog.html").write_text(build_blog(), encoding="utf-8")
    (OUT_DIR / "ueber-uns.html").write_text(build_bausteine(), encoding="utf-8")
    (OUT_DIR / "kontakt.html").write_text(build_kontakt(), encoding="utf-8")
    (OUT_DIR / "404.html").write_text(build_404(), encoding="utf-8")

    (OUT_DIR / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")

    company = {
        "company_name": "FastSite Spielwiese",
        "legal_name": "FastSite Spielwiese (Intern)",
        "short_name": "Spielwiese",
        "name": "FastSite Spielwiese · Demo & Blog-Werkstatt",
        "slug": "preview-spielwiese",
        "public_slug": "spielwiese",
        "claim": "Interne Test- und Demo-Seite für FastSite",
        "street": "",
        "zip": "4800",
        "city": "Zofingen",
        "canton": "AG",
        "country": "Schweiz",
        "email": "demo@fastsite.ch",
        "phone": "+41 62 511 21 05",
        "website": "https://vorschau.fastsite.ch/spielwiese/",
        "industry": "Demo, Schulung & Blog-Vorlage",
        "industry_id": "dienstleistung_beratung",
        "work_category_label": "Beiträge & Beispiele",
        "studio_title": "FASTSITE STUDIO",
        "is_website_studio": True,
        "partner_id": "je-mi",
        "design_mode": "evolution",
        "enabled_sections": {
            "team_page": False,
            "career_page": False,
            "whatsapp_button": False,
            "emergency_pikett": False,
        },
    }
    (OUT_DIR / "company.json").write_text(json.dumps(company, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    config = {
        "company_name": "FastSite Spielwiese · Demo & Blog-Werkstatt",
        "slug": "preview-spielwiese",
        "public_slug": "spielwiese",
        "template": "spielwiese-blog-demo-v1",
        "partner_id": "je-mi",
        "pages": ["index.html", "blog.html", "ueber-uns.html", "kontakt.html"],
    }
    (OUT_DIR / "config.json").write_text(json.dumps(config, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    site = {
        "slug": "preview-spielwiese",
        "public_slug": "spielwiese",
        "name": "FastSite Spielwiese · Demo & Blog-Werkstatt",
        "PagesCount": 4,
    }
    (OUT_DIR / "site.json").write_text(json.dumps(site, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    print("BUILT preview-spielwiese/ successfully!")


if __name__ == "__main__":
    main()
