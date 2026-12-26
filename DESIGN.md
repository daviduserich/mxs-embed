# FastSite DESIGN.md (Repo-Spickzettel)

> **Single Source of Truth:** `_system/rules/UI-LAYOUT-RULES.md` (`#UI-01`, `#UI-02`, `#UI-16`, `#UI-22`–`#UI-26`) & `_system/rules/LANG-KODEX-CH.md` (`#LANG-01`, `#LANG-02`, `#LANG-06`).  
> Diese Datei ist der kompakte 1-Seiten-Spickzettel fuer alle Agenten in `mxs-embed`.

## 1. Farben & Identitaet
- **FastSite Produktseite (`webpilot/`):** Canvas `#FAFAF8` / `#F1F0EB`, Ink `#111318`, Accent `#C81E1E`, Studio `#0B0C10`.
- **Kunden-Webseiten (`preview-*`):** Immer Ursprungs-DNA uebernehmen (`#UI-16`: *Evolution statt Kulturschock* – helle Seite bleibt hell, ausser explizit `design_mode = "new_redesign"`).
- **Webfonts (CH-revDSG):** 100 % Self-Hosted `.woff2`, **0 Requests** an `fonts.googleapis.com` oder fremde CDNs.

## 2. Strikte 4px-Spacing-Skala (Zero Magic Numbers, `#UI-26`)
Verwende ausschliesslich diese 8 Stufen fuer `margin`, `padding` und `gap`:
- `--space-1: 4px` | `--space-2: 8px` (innerhalb einer Komponente: Icon-Text, Label-Input)
- `--space-3: 12px` | `--space-4: 16px` (zwischen zusammengehoerigen Elementen)
- `--space-6: 24px` (Standard-Grid-Gutter auf Desktop, `#UI-24`)
- `--space-8: 32px` (Gruppen-Abstand)
- `--space-12: 48px` | `--space-16: 64px` (Sektions-Abstand auf Webseiten)

## 3. Radien, Raster & Typografie (`#UI-01`, `#UI-02`, `#UI-24`)
- **Radien:** Strikt `0px`, `4px` (Badges/Tags innen) und `8px` (Cards, Buttons, Inputs) – keine `16px`/`24px` Blobs oder `999px` Pill-Buttons.
- **12-Spalten-Raster:** `7fr / 5fr` Hero, `6+6` Zweier, `4+4+4` Dreier, `3+3+3+3` Vierer mit `24px` Gutter und einheitlicher `max-width: 1100px` Fluchtlinie.
- **Kicker (Dachzeilen):** 100 % freistehend, pur linksbuendig (`x = 0`), in echter Kunden-Markenschrift (`700`, uppercase) – **niemals** `JetBrains Mono`, `//` oder `::before`-Vorstrich.
- **Ueberschriften:** `h1–h4 { text-wrap: balance; }`, Fliesstext `60–65ch`, **0 Unicode-Emojis** im UI (nur Lucide-SVGs).
- **Sprache (`#LANG-01`):** 100 % `ss` (kein Eszett), kein Em-Dash (`—`) im Satzbau (nur `.—` nach Frankenbetrag).

## 4. 3 Geraete-Zonen & Breakpoints (`#UI-26`)
- **Compact / Mobile (`< 600px`, Anker `375x667`):** 1-Spalten-Fokus, Burger-Menue, Touch-Ziele `>= 44x44px`.
- **Medium / Tablet (`600–1024px`, Anker `820x1180`):** 2-Spalten-Bento oder sauberes Stacking, kein gequetschtes Desktop-Grid.
- **Expanded / Desktop (`> 1024px`, Anker `1440x900`):** 12-Spalten-Raster, 1-Zeilen-Navigation (`S-22`), Bottom-Edge-Alignment (`S-23`).

## 5. Pflicht-Check vor jedem Push (`#UI-22`)
1. `/home/brainuser/.local/bin/node scripts/audit_webpilot_devices.mjs --screenshots <seiten>` -> **`0 P1 / 0 P2`**
2. `python3 scripts/verify_embed_routing_gate.py` -> **`PASS`**
3. Screenshots per `read_file` visuell pruefen. Nur explizite Allowlist stagen (nie `git add -A`).
