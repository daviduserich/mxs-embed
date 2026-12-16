# Source Visual DNA & Design-Sommelier Dossier: `familiengeschichten`

- **Mandanten-Slug:** `familiengeschichten`
- **Ursprungs-URL:** `https://familiengeschichten.ch/`
- **Design-Modus:** `evolution`
- **Branche / Kontext:** Aus Seiteninhalt ermittelt
- **Gewaehlter Schweizer Meister-Archetyp:** **1. Warm Humanist Editorial (Praxis, Coaching, Therapie, Gesundheit, Paedagogik)**
- **Vorher-Kamera-Beweise:** `visual-dna/familiengeschichten/source_desktop.png` (`1440x900`) & `visual-dna/familiengeschichten/source_mobile.png` (`375x812`)

---

## 1. Die 3-Spalten-Entscheidungstabelle (Fakten messen -> Sommelier-Veredelung -> Bauplan)

| 1. Gemessener Fakt auf der Ursprungsseite (Stufe 1) | 2. Urteil des Design-Sommeliers – Seele behalten vs. Baufehler heilen (Stufe 2) | 3. Konkrete WebPilot-Bau-Anweisung & Pruef-Schranke (Stufe 3) |
|---|---|---|
| **Licht & Atmosphaere (Auge 2):**<br>• `body_luminance`: **`0.976`**<br>• `hero_luminance`: **`0.85`**<br>• Kamera-Pixel oben/Hero: `0.951` / `0.767`<br>• Gemessene Flaechen: Body `#FFFFFF`, Hero `#FFFFFF` | **Regel 1 (Polaritaets-Entscheid):**<br>LICHT-SPERRE AKTIV (#UI-16): Ursprungsseite ist im Gesamteindruck (body_luminance=0.976) und Hero (hero_luminance=0.85) hell/freundlich. Dunkle Startbuehnen sind strikt verboten (Sensor S-27 ueberwacht >= 0.45)! | • **`target_hero_polarity: "light"`**<br>• **`target_page_polarity: "light"`**<br>• Sensor **`S-27 (P1_EVOLUTION_POLARITY_MISMATCH)`** prueft bei jedem Build automatisch die Hero-Luminanz (`>= 0.45 Pflicht!`). |
| **Hintergrund-Toenung:**<br>• Ursprungs-Hintergrund `#FFFFFF`<br>• Primaer-Farbton `H = 234.9deg` | **Regel 2 (Tinted Neutrals nach *impeccable* & *Refactoring UI*):**<br>Statt kaltem Spital-Weiss (`#FFFFFF`) oder totem Grau erhalten alle Hintergrund- und Textflaechen einen feinen Hauch des Marken-Farbtons (`Chroma 0.008–0.025`). | • `--bg-page: #F5FBFF` (`oklch(0.985 0.008 234.9)`)<br>• `--bg-soft: #E6F2FA` (`oklch(0.955 0.016 234.9)`)<br>• `--text-main: #0A1820` (Kontrast **`17.29:1`** >= 10:1) |
| **Farb-Vielfalt & Harmonie:**<br>• **`distinct_accent_hues_count = 2`**<br>• Gefundene Akzent-Cluster: `#64899F` (`L=0.611, C=0.053, H=234.9deg`, Gewicht 559), `#C0A080` (`L=0.726, C=0.058, H=66.7deg`, Gewicht 79) | **Regel 3 (60-30-10 Marken-Harmonie):**<br>Klare, fokussierte Marken-Farbwelt (2 Haupt-Akzentton erkannt). Wird im 60-30-10-Verhaeltnis mit Tinted Neutrals veredelt. | • **10 % Primaer-CTA (`--primary`):** `#0084B8` (Original: `#64899F`)<br>• **Sekundaer-Farben (`--accent-palette-1..4`):** In `OKLCH` auf exakt gleiche optische Ruhe (`L=0.95, C=0.035` Pastell & `L=0.48, C=0.13` Akzent) normalisiert. |
| **Typografie & Geometrie (Auge 3):**<br>• Heading-Font: `Montserrat`<br>• Body-Font: `Montserrat`<br>• Gemessene Radien: `0px, 6px, 22px, 30px` | **Regel 4 (Schrift- & Archetyp-Veredelung):**<br>Bestehende Schrift-Gattung (Montserrat / Montserrat) wird typografisch im Schweizer Meister-Archetyp veredelt.<br>• Archetyp: **`warm_humanist_editorial`** (Helle, warme Tinted Neutrals, entschleunigte Lesbarkeit, hohe menschliche Naehe und Vertrauenswuerdigkeit ohne sterile Spital-Kaelte.) | • `--font-display: 'Lora', Georgia, serif`<br>• `--font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif`<br>• Strikte 2-Radius-Architektur (`4px` Badges, `8px` Cards/Buttons, `1100px` Schweizer Fluchtlinie `#UI-02`). |
| **Bildqualitaet & Aufloesung (Auge 3):**<br>• Inhalts-Bilder: **`3`** (max. Breite: **`1080px`**)<br>• Hi-Res (`>=1100px`): `0` | Low-Res (`<900px`): `0`<br>• Hochformat-Anteil: `33 %` | **Regel 5 (Bild-Schutz-Regel):**<br>Hochaufloesendes Bildmaterial vorhanden (max. 1080px Breite). Sowohl "split_framed_card" (#UI-02) als auch architektonische Buehne ohne Verpixelung moeglich. | • **`recommended_hero_layout: "split_framed_card_or_architectural_stage"`**<br>• `forbid_fullscreen_bg_image: false`<br>• Im 2-Spalten-Hero gilt zwingend **Bottom-Edge Baseline Lock (`#UI-02`, Sensor `S-23`)**. |
| **Sektions-Abfolge der Ursprungsseite:**<br>1. `hero_stage` (hero_stage) -> 2. `content_section` (content_section) -> 3. `content_section` (content_section) -> 4. `content_section` (content_section) -> 5. `content_section` (content_section) -> 6. `content_section` (content_section) -> 7. `content_section` (content_section) -> 8. `content_section` (content_section) -> 9. `content_section` (content_section) -> 10. `content_section` (content_section) | **Struktur-Seele bewahren & mit ACP-Bruecken veredeln:**<br>Die vertraute Informations-Reihenfolge des Kunden bleibt erhalten und wird um die zwei verkaufspsychologischen ACP-Sektionen (`social-media` & `blog`) ergaenzt. | • Startseite folgt der gewachsenen Dramaturgie + `data-section="social-media"` + `data-section="blog"`. |

---

## 2. OKLCH Multi-Color Harmonizer Tabelle (`60-30-10` Farb-Architektur)

| Palette-Rolle | Ursprungs-Farbe (Gemessen) | Veredelte Pastell-Kachel (`L=0.95, C=0.035`) | Veredelter Icon-/Badge-Akzent (`L=0.48, C=0.13`) |
|---|---|---|---|
| **Primaer-Markenfarbe (10 % CTA-Chef)** | `#64899F` (`H=234.9deg`) | `#E6F2FA` (`oklch(0.955 0.016 234.9)`) | **`#0084B8`** (`oklch(0.580 0.160 234.9)`) |
| Slot 1 (`--accent-palette-1`) | `#C0A080` (`H=66.7deg`) | `#FFEBD7` (`oklch(0.950 0.035 66.7)`) | `#854F00` (`oklch(0.480 0.130 66.7)`) |
| Slot 2 (`--accent-palette-2`) | `#8A6FBE` (`H=298.9deg`) | `#F1EBFF` (`oklch(0.950 0.035 298.9)`) | `#69499C` (`oklch(0.480 0.130 298.9)`) |
| Slot 3 (`--accent-palette-3`) | `#A864A1` (`H=330.9deg`) | `#FDE6FA` (`oklch(0.950 0.035 330.9)`) | `#853E7F` (`oklch(0.480 0.130 330.9)`) |
| Slot 4 (`--accent-palette-4`) | `#BA5F79` (`H=2.9deg`) | `#FFE8ED` (`oklch(0.950 0.035 2.9)`) | `#963757` (`oklch(0.480 0.130 2.9)`) |

---

## 3. Verbindlicher CSS `:root` Token-Block fuer `build_familiengeschichten_site.py`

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

  /* === 3. 60 % & 30 % Tinted Neutrals (impeccable / Refactoring UI, Hue=234.9deg) === */
  --bg-page: #F5FBFF;
  --bg-page-oklch: oklch(0.985 0.008 234.9);
  --bg-soft: #E6F2FA;
  --bg-soft-oklch: oklch(0.955 0.016 234.9);
  --bg-elevated: #FFFFFF;
  --border-subtle: #D2DCE3;
  --border-subtle-oklch: oklch(0.890 0.014 234.9);
  --text-main: #0A1820;
  --text-main-oklch: oklch(0.200 0.025 234.9);
  --text-muted: #434F57;
  --text-muted-oklch: oklch(0.420 0.020 234.9);

  /* === 4. 10 % Primaer-CTA-Chef (Marken-Hauptfarbe) === */
  --primary: #0084B8;
  --primary-brand-raw: #64899F;
  --primary-oklch: oklch(0.580 0.160 234.9);
  --primary-hover: #006C97;

  /* === 5. OKLCH-Harmonisierte Sekundaer-Palette (Bunter-Kuchen-Zaehmung: L=0.95/C=0.035 & L=0.48/C=0.13) === */
  --accent-palette-1-soft: #FFEBD7; /* oklch(0.950 0.035 66.7) */
  --accent-palette-1-strong: #854F00; /* oklch(0.480 0.130 66.7) */
  --accent-palette-2-soft: #F1EBFF; /* oklch(0.950 0.035 298.9) */
  --accent-palette-2-strong: #69499C; /* oklch(0.480 0.130 298.9) */
  --accent-palette-3-soft: #FDE6FA; /* oklch(0.950 0.035 330.9) */
  --accent-palette-3-strong: #853E7F; /* oklch(0.480 0.130 330.9) */
  --accent-palette-4-soft: #FFE8ED; /* oklch(0.950 0.035 2.9) */
  --accent-palette-4-strong: #963757; /* oklch(0.480 0.130 2.9) */
}
```

---

## 4. Anti-Template Direction-Vertrag & 9-Pass Redline-Leitplanke (MKT-045)

- **Slop-Triage-Stufe:** `no_slop` | **Vertrags-Pruefung:** `PASS (0 Verstoesse)`

| Direction-Vertrag (5 Zeilen vor dem ersten Code) | Verbindliche Festlegung fuer `familiengeschichten` |
|---|---|
| **1. Product** | Ruhiger Schweizer Praxis- und Begleitungsauftritt fuer ein sicheres Erstgespraech ohne Huerden. |
| **2. Character (Sperrliste aktiv)** | `ruhig`, `vertrauensvoll`, `zugewandt` *(0 Treffer gegen `BANNED_TEMPLATE_ADJECTIVES`)* |
| **3. World & Material** | Warmes Papier, Naturleinen & ruhiges Tageslicht |
| **4. Rich Moments (1–2 Hoehepunkte)** | 1. Eingerahmte Portrait- und Praxis-Buehne mit echtem Schweizer Betriebsfoto mit ruhigem Erstgespraechs-Einstieg<br>2. Strukturierter Ablauf in klaren Schritten ohne aufdringliche Werbe-Floskeln |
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
