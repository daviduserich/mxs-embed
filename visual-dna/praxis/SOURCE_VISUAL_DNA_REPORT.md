# Source Visual DNA & Design-Sommelier Dossier: `praxis`

- **Mandanten-Slug:** `praxis`
- **Ursprungs-URL:** `https://praxis-fuer-psychologie-und-autogenes-training.digitalone.site/`
- **Design-Modus:** `evolution`
- **Branche / Kontext:** Aus Seiteninhalt ermittelt
- **Gewaehlter Schweizer Meister-Archetyp:** **1. Warm Humanist Editorial (Praxis, Coaching, Therapie, Gesundheit, Paedagogik)**
- **Vorher-Kamera-Beweise:** `visual-dna/praxis/source_desktop.png` (`1440x900`) & `visual-dna/praxis/source_mobile.png` (`375x812`)

---

## 1. Die 3-Spalten-Entscheidungstabelle (Fakten messen -> Sommelier-Veredelung -> Bauplan)

| 1. Gemessener Fakt auf der Ursprungsseite (Stufe 1) | 2. Urteil des Design-Sommeliers – Seele behalten vs. Baufehler heilen (Stufe 2) | 3. Konkrete WebPilot-Bau-Anweisung & Pruef-Schranke (Stufe 3) |
|---|---|---|
| **Licht & Atmosphaere (Auge 2):**<br>• `body_luminance`: **`0.968`**<br>• `hero_luminance`: **`0.63`**<br>• Kamera-Pixel oben/Hero: `0.936` / `0.379`<br>• Gemessene Flaechen: Body `#FFFFFF`, Hero `#FFFFFF` | **Regel 1 (Polaritaets-Entscheid):**<br>LICHT-SPERRE AKTIV (#UI-16): Ursprungsseite ist im Gesamteindruck (body_luminance=0.968) und Hero (hero_luminance=0.63) hell/freundlich. Dunkle Startbuehnen sind strikt verboten (Sensor S-27 ueberwacht >= 0.45)! | • **`target_hero_polarity: "light"`**<br>• **`target_page_polarity: "light"`**<br>• Sensor **`S-27 (P1_EVOLUTION_POLARITY_MISMATCH)`** prueft bei jedem Build automatisch die Hero-Luminanz (`>= 0.45 Pflicht!`). |
| **Hintergrund-Toenung:**<br>• Ursprungs-Hintergrund `#FFFFFF`<br>• Primaer-Farbton `H = 287.5deg` | **Regel 2 (Tinted Neutrals nach *impeccable* & *Refactoring UI*):**<br>Statt kaltem Spital-Weiss (`#FFFFFF`) oder totem Grau erhalten alle Hintergrund- und Textflaechen einen feinen Hauch des Marken-Farbtons (`Chroma 0.008–0.025`). | • `--bg-page: #FAF9FF` (`oklch(0.985 0.008 287.5)`)<br>• `--bg-soft: #EFEFFB` (`oklch(0.955 0.016 287.5)`)<br>• `--text-main: #151421` (Kontrast **`17.38:1`** >= 10:1) |
| **Farb-Vielfalt & Harmonie:**<br>• **`distinct_accent_hues_count = 2`**<br>• Gefundene Akzent-Cluster: `#463290` (`L=0.397, C=0.148, H=287.5deg`, Gewicht 227), `#E4002C` (`L=0.579, C=0.234, H=23.7deg`, Gewicht 22) | **Regel 3 (60-30-10 Marken-Harmonie):**<br>Klare, fokussierte Marken-Farbwelt (2 Haupt-Akzentton erkannt). Wird im 60-30-10-Verhaeltnis mit Tinted Neutrals veredelt. | • **10 % Primaer-CTA (`--primary`):** `#6754BE` (Original: `#463290`)<br>• **Sekundaer-Farben (`--accent-palette-1..4`):** In `OKLCH` auf exakt gleiche optische Ruhe (`L=0.95, C=0.035` Pastell & `L=0.48, C=0.13` Akzent) normalisiert. |
| **Typografie & Geometrie (Auge 3):**<br>• Heading-Font: `Montserrat`<br>• Body-Font: `Open Sans`<br>• Gemessene Radien: `0px, 4px` | **Regel 4 (Schrift- & Archetyp-Veredelung):**<br>Bestehende Schrift-Gattung (Montserrat / Open Sans) wird typografisch im Schweizer Meister-Archetyp veredelt.<br>• Archetyp: **`warm_humanist_editorial`** (Helle, warme Tinted Neutrals, entschleunigte Lesbarkeit, hohe menschliche Naehe und Vertrauenswuerdigkeit ohne sterile Spital-Kaelte.) | • `--font-display: 'Lora', Georgia, serif`<br>• `--font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`<br>• Strikte 2-Radius-Architektur (`4px` Badges, `8px` Cards/Buttons, `1100px` Schweizer Fluchtlinie `#UI-02`). |
| **Bildqualitaet & Aufloesung (Auge 3):**<br>• Inhalts-Bilder: **`2`** (max. Breite: **`801px`**)<br>• Hi-Res (`>=1100px`): `0` | Low-Res (`<900px`): `2`<br>• Hochformat-Anteil: `0 %` | **Regel 5 (Bild-Schutz-Regel):**<br>BILD-SCHUTZ-SPERRE AKTIV: Maximale Originalbild-Breite (801px < 1000px) bzw. Hochformat-Anteil (0 %). Unscharfe Fullscreen-Hintergrundbilder sind verboten -> zwingend "split_framed_card" (links Typografie + Kennzahlen, rechts eingerahmte Bild-Karte mit Unterkanten-Buendigkeit #UI-02) bauen! | • **`recommended_hero_layout: "split_framed_card"`**<br>• `forbid_fullscreen_bg_image: true`<br>• Im 2-Spalten-Hero gilt zwingend **Bottom-Edge Baseline Lock (`#UI-02`, Sensor `S-23`)**. |
| **Sektions-Abfolge der Ursprungsseite:**<br>Standard-Sektionsabfolge (Hero -> Angebot -> Ueber uns -> Kontakt) | **Struktur-Seele bewahren & mit ACP-Bruecken veredeln:**<br>Die vertraute Informations-Reihenfolge des Kunden bleibt erhalten und wird um die zwei verkaufspsychologischen ACP-Sektionen (`social-media` & `blog`) ergaenzt. | • Startseite folgt der gewachsenen Dramaturgie + `data-section="social-media"` + `data-section="blog"`. |

---

## 2. OKLCH Multi-Color Harmonizer Tabelle (`60-30-10` Farb-Architektur)

| Palette-Rolle | Ursprungs-Farbe (Gemessen) | Veredelte Pastell-Kachel (`L=0.95, C=0.035`) | Veredelter Icon-/Badge-Akzent (`L=0.48, C=0.13`) |
|---|---|---|---|
| **Primaer-Markenfarbe (10 % CTA-Chef)** | `#463290` (`H=287.5deg`) | `#EFEFFB` (`oklch(0.955 0.016 287.5)`) | **`#6754BE`** (`oklch(0.520 0.160 287.5)`) |
| Slot 1 (`--accent-palette-1`) | `#E4002C` (`H=23.7deg`) | `#FFE8E6` (`oklch(0.950 0.035 23.7)`) | `#993938` (`oklch(0.480 0.130 23.7)`) |
| Slot 2 (`--accent-palette-2`) | `#B56088` (`H=351.5deg`) | `#FFE7F1` (`oklch(0.950 0.035 351.5)`) | `#923966` (`oklch(0.480 0.130 351.5)`) |
| Slot 3 (`--accent-palette-3`) | `#BD615D` (`H=23.5deg`) | `#FFE8E7` (`oklch(0.950 0.035 23.5)`) | `#993939` (`oklch(0.480 0.130 23.5)`) |
| Slot 4 (`--accent-palette-4`) | `#B66B30` (`H=55.5deg`) | `#FFEADC` (`oklch(0.950 0.035 55.5)`) | `#8F4800` (`oklch(0.480 0.130 55.5)`) |

---

## 3. Verbindlicher CSS `:root` Token-Block fuer `build_praxis_site.py`

```css
/* Google Fonts Import fuer Archetyp "warm_humanist_editorial":
   @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,500;0,600;0,700;1,400&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');
*/
:root {
  /* === 1. Polaritaet & Schweizer Raster (#UI-02, #UI-16, Sensor S-27) === */
  --wp-expected-hero-polarity: "light";
  --wp-archetype: "warm_humanist_editorial";
  --container-max: 1100px;
  --radius-card: 8px;
  --radius-badge: 4px;

  /* === 2. Typografie (warm_humanist_editorial) === */
  --font-display: 'Lora', Georgia, serif;
  --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;

  /* === 3. 60 % & 30 % Tinted Neutrals (impeccable / Refactoring UI, Hue=287.5deg) === */
  --bg-page: #FAF9FF;
  --bg-page-oklch: oklch(0.985 0.008 287.5);
  --bg-soft: #EFEFFB;
  --bg-soft-oklch: oklch(0.955 0.016 287.5);
  --bg-elevated: #FFFFFF;
  --border-subtle: #DAD9E4;
  --border-subtle-oklch: oklch(0.890 0.014 287.5);
  --text-main: #151421;
  --text-main-oklch: oklch(0.200 0.025 287.5);
  --text-muted: #4C4C58;
  --text-muted-oklch: oklch(0.420 0.020 287.5);

  /* === 4. 10 % Primaer-CTA-Chef (Marken-Hauptfarbe) === */
  --primary: #6754BE;
  --primary-brand-raw: #463290;
  --primary-oklch: oklch(0.520 0.160 287.5);
  --primary-hover: #543FA7;

  /* === 5. OKLCH-Harmonisierte Sekundaer-Palette (Bunter-Kuchen-Zaehmung: L=0.95/C=0.035 & L=0.48/C=0.13) === */
  --accent-palette-1-soft: #FFE8E6; /* oklch(0.950 0.035 23.7) */
  --accent-palette-1-strong: #993938; /* oklch(0.480 0.130 23.7) */
  --accent-palette-2-soft: #FFE7F1; /* oklch(0.950 0.035 351.5) */
  --accent-palette-2-strong: #923966; /* oklch(0.480 0.130 351.5) */
  --accent-palette-3-soft: #FFE8E7; /* oklch(0.950 0.035 23.5) */
  --accent-palette-3-strong: #993939; /* oklch(0.480 0.130 23.5) */
  --accent-palette-4-soft: #FFEADC; /* oklch(0.950 0.035 55.5) */
  --accent-palette-4-strong: #8F4800; /* oklch(0.480 0.130 55.5) */
}
```

---

## 4. Anti-Template Direction-Vertrag & 9-Pass Redline-Leitplanke (MKT-045)

- **Slop-Triage-Stufe:** `light_slop` | **Vertrags-Pruefung:** `PASS (0 Verstoesse)`

| Direction-Vertrag (5 Zeilen vor dem ersten Code) | Verbindliche Festlegung fuer `praxis` |
|---|---|
| **1. Product** | Ruhiger Schweizer Praxis- und Begleitungsauftritt fuer ein sicheres Erstgespraech ohne Huerden. |
| **2. Character (Sperrliste aktiv)** | `ruhig`, `vertrauensvoll`, `zugewandt` *(0 Treffer gegen `BANNED_TEMPLATE_ADJECTIVES`)* |
| **3. World & Material** | Warmes Papier, Naturleinen & ruhiges Tageslicht |
| **4. Rich Moments (1–2 Hoehepunkte)** | 1. Eingerahmte Portrait- und Praxis-Buehne mit echtem Schweizer Betriebsfoto mit ruhigem Erstgespraechs-Einstieg<br>2. Strukturierter Ablauf der Begleitung in klaren Schritten ohne aufdringliche Werbe-Floskeln |
| **5. Signature Detail (genau 1)** | Feine Haarlinie in warmer Leinen-Toenung mit direktem Erstgespraechs-Anker auf Blickhoehe |

### Rhythmus-, Typografie- & Motion-Leitplanken
- **Hero-Komposition:** Asymmetrischer Split oder Produkt-Buehne (>= 50 % visuelles Gewicht) statt zentriertem Standard-Stack
- **Sektions-Rhythmus:** Variierte Blockbreiten 2/3 + 1/3 statt wiederholter identischer 3-Spalten-Karten
- **Display-Schnittgewicht:** 400–600 (max. 700, Verbot von 800/900)
- **Motion-Kurve:** `cubic-bezier(0.22, 1, 0.36, 1)` (Verboten: `transition-all`, `hover:scale`, `animate-pulse auf statischen Elementen`)
- **Geschuetzte ACP-Gesetze:** #UI-01 Freistehende Marken-Kicker ohne Vor-Strich & 4px/8px-Basis | #UI-16 Evolution & Luminanz-Treue | #LANG-04 Echte KMU-Fotos statt KI-Hero-Bilder

### Geordnete 9-Pass Redline-Reihenfolge
- 1. Spacing (4px-Raster)
- 2. Color (Tinted Neutrals + 60-30-10)
- 3. Icons (1 Lucide-Set, 0 Emojis)
- 4. Copy (Echte CH-Texte VOR Type & Layout)
- 5. Type (Groessen- & Ruhe-Hierarchie, 400–600 Display statt 800/900)
- 6. Layout (Asymmetrie & Rhythmus-Wechsel statt 3x Einheits-Grid)
- 7. Details (Nested-Radius inner = outer - padding, min 4px & Kontrast)
- 8. Visuals (Echte KMU-Fotos statt KI-Filler)
- 9. Motion (cubic-bezier(0.22, 1, 0.36, 1), 0 hover:scale / animate-pulse)

### Microcopy-Hygiene & Swap-the-Name Gate
- 0 Ausrufezeichen in UI-Oberflaechen
- Keine Begruessungs-Headlines (Willkommen zurueck...)
- Prozentwerte immer mit Vergleichszeitraum (+12 % ggue. Vormonat)
- Keine Schlusspunkte auf Labels, Buttons & Ueberschriften
- Keine unbelegten Vertrauenszahlen (10000+ Kunden)
- **Swap-the-Name Template-Gate:** Wenn Firmenname und Logo getauscht werden: Passt der Hero noch 1:1 auf einen beliebigen Mitbewerber? Wenn JA -> Direction, Copy & Visual nachschaerfen!
