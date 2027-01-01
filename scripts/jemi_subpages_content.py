#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Die sechs dedizierten Leistungs-Unterseiten fuer Je&Mi thinking creation (preview-je-mi/):
1. webdesign.html
2. webshop.html
3. social-media.html
4. social-ads.html
5. google-ads.html
6. chatgpt-business-hub.html

Quellbasis: Live-Seiten von https://je-mi.com/ (Stand 2027-01-01),
vereinheitlicht auf Schweizer Sie-Form, 100 % ss (#LANG-01), 0 Em-Dash (#LANG-01),
0 Emojis (#UI-01), Schweizer 12-Spalten-Raster (#UI-02, #UI-24) und Light-Amethyst-DNA (#UI-16).
"""


def _render_faqs(items: list[tuple[str, str]], chevron_svg: str) -> str:
    parts = []
    for q, a in items:
        parts.append(
            f"""        <details class="faq-item" data-wp-item="true">
          <summary><span>{q}</span>{chevron_svg}</summary>
          <div class="faq-answer">{a}</div>
        </details>"""
        )
    return "\n".join(parts)


def _render_cards_3(cards: list[tuple[str, str, str, str]], badge_cls: str = "meta-badge") -> str:
    """cards: list of (badge, icon_svg, title, body)"""
    out = []
    for badge, icon, title, body in cards:
        out.append(
            f"""        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="{badge_cls}">{badge}</span>
              <span class="icon-box">{icon}</span>
            </div>
            <h3 class="card-title-1">{title}</h3>
            <p class="card-body-text">{body}</p>
          </div>
        </div>"""
        )
    return "\n".join(out)


def _render_checklist(items: list[str], check_svg: str) -> str:
    return "\n".join(
        f'              <div class="check-item">{check_svg}<span>{it}</span></div>'
        for it in items
    )


def _render_steps(steps: list[tuple[str, str, str, str]]) -> str:
    """steps: (num_label, phase, title, desc_or_result)"""
    out = []
    for num, phase, title, desc in steps:
        out.append(
            f"""        <div class="editorial-col" data-wp-item="true">
          <div>
            <div class="editorial-num">{num} · {phase}</div>
            <h3 class="card-title-1" style="margin-top:8px;">{title}</h3>
            <p class="card-body-text">{desc}</p>
          </div>
        </div>"""
        )
    return "\n".join(out)


def _render_cta_band(
    kicker: str,
    title: str,
    desc: str,
    primary_href: str,
    primary_label: str,
    booking_url: str,
    arrow_svg: str,
    calendar_svg: str,
    bullets: list[str] | None = None,
    check_svg: str = "",
) -> str:
    if bullets:
        bullet_html = _render_checklist(bullets, check_svg)
        right = f"""        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">30 Min. · Unverbindlich · Online</span>
              <span class="icon-box">{calendar_svg}</span>
            </div>
            <h3 class="card-title-1">Das besprechen wir gemeinsam</h3>
            <div class="check-list">
{bullet_html}
            </div>
          </div>
        </div>"""
    else:
        right = f"""        <div class="content-card card-accent-top">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Persönlich · Unverbindlich · Buchs AG</span>
              <span class="icon-box">{calendar_svg}</span>
            </div>
            <h3 class="card-title-1">30 Minuten Erstgespräch kostenlos</h3>
            <p class="card-body-text">
              Besprechen Sie Ihr Vorhaben direkt mit Jenny Ettle. Klar, verständlich und ohne Verpflichtung.
            </p>
          </div>
          <a href="{booking_url}" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="width:100%;">
            {calendar_svg}<span>Termin direkt online buchen</span>
          </a>
        </div>"""

    return f"""
  <section data-section="abschluss-cta" class="sub-cta-section">
    <div class="container split-2-1">
      <div class="content-card">
        <div>
          <div class="section-kicker">{kicker}</div>
          <h2 class="sub-cta-title">{title}</h2>
          <p class="card-body-text" style="font-size:0.95rem;margin-top:10px;">{desc}</p>
        </div>
        <div class="sub-cta-actions">
          <a href="{primary_href}" class="btn-cta btn-cta-primary"><span>{primary_label}</span>{arrow_svg}</a>
          <a href="{booking_url}" target="_blank" rel="noopener" class="btn-cta btn-cta-outline">{calendar_svg}<span>Erstgespräch buchen</span></a>
        </div>
      </div>
{right}
    </div>
  </section>"""


def _render_crosslinks(links: list[tuple[str, str, str, str]], arrow_svg: str, bg: str = "var(--bg-soft)") -> str:
    """links: (kicker_badge, title, desc, href)"""
    cards = []
    for badge, title, desc, href in links:
        cards.append(
            f"""        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">{badge}</span>
            </div>
            <h3 class="card-title-1">{title}</h3>
            <p class="card-body-text">{desc}</p>
          </div>
          <a href="{href}" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Mehr erfahren</span>{arrow_svg}</a>
        </div>"""
        )
    joined = "\n".join(cards)
    return f"""
  <section data-section="weitere-leistungen" style="background-color:{bg};border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">WEITERE LEISTUNGEN</div>
        <h2 class="section-title">Das passt sinnvoll dazu</h2>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{joined}
      </div>
    </div>
  </section>"""


def build_jemi_subpages(ctx: dict) -> list[tuple[str, str, str, str, str]]:
    """
    Erzeugt die 6 Unterseiten-Tupel: (filename, page_title, meta_desc, active_nav, body_html)
    ctx enthält SVGs und gemeinsame URLs aus build_je-mi_site.py.
    """
    SVG_CHECK = ctx["SVG_CHECK"]
    SVG_ARROW = ctx["SVG_ARROW"]
    SVG_CALENDAR = ctx["SVG_CALENDAR"]
    SVG_LAYOUT = ctx["SVG_LAYOUT"]
    SVG_SHOP = ctx["SVG_SHOP"]
    SVG_SHARE = ctx["SVG_SHARE"]
    SVG_TARGET = ctx["SVG_TARGET"]
    SVG_USERS = ctx["SVG_USERS"]
    SVG_CHART = ctx["SVG_CHART"]
    SVG_SPARK = ctx["SVG_SPARK"]
    SVG_SHIELD = ctx["SVG_SHIELD"]
    SVG_FILE = ctx["SVG_FILE"]
    SVG_CHEVRON = ctx["SVG_CHEVRON"]
    BOOKING_URL = ctx["BOOKING_URL"]

    # ------------------------------------------------------------------
    # 1. WEBDESIGN (webdesign.html)
    # ------------------------------------------------------------------
    webdesign_body = f"""
  <section class="hero-section" data-section="hero-webdesign">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">WEBDESIGN VON JE&amp;MI · BUCHS AG</div>
          <h1 class="hero-title">Webdesign, das mehr kann als <span>gut aussehen.</span></h1>
          <p class="hero-lead">
            Ihre Website soll nicht nur einen guten ersten Eindruck hinterlassen. Sie soll zeigen, was Ihr Unternehmen ausmacht, Vertrauen schaffen und Besucher dazu bewegen, mit Ihnen Kontakt aufzunehmen.
          </p>
          <p class="card-body-text" style="margin-bottom:24px;">
            Wir entwickeln moderne Websites mit durchdachter Struktur, überzeugenden Inhalten und einem Design, das exakt zu Ihrem Unternehmen passt.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html?thema=webdesign" class="btn-cta btn-cta-primary"><span>Kostenloses Erstgespräch buchen</span>{SVG_ARROW}</a>
            <a href="#ablauf" class="btn-cta btn-cta-outline"><span>So arbeiten wir</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Individuelles Design</span>
            <span class="hero-badge-lbl">Für Smartphones &amp; Desktop optimiert</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Persönliche Betreuung</span>
            <span class="hero-badge-lbl">Von der Idee bis nach dem Livegang</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/projekt-suncraft.jpg" alt="SunCraft Webdesign-Projekt umgesetzt von Je&Mi thinking creation" width="1200" height="800" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div class="caption-kicker">Struktur · Texte · Umsetzung</div>
          <div class="caption-title">Ein stimmiger Webauftritt, der Vertrauen schafft und Anfragen fördert</div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="herausforderungen" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">KENNEN SIE DAS?</div>
        <h2 class="section-title">Eine schöne Website allein reicht nicht.</h2>
        <p class="section-desc" data-wp-desc="true">
          Eine Website muss verständlich, benutzerfreundlich und klar auf Ihre Ziele ausgerichtet sein.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Erster Eindruck", SVG_TARGET, "Besucher springen ab", "Die Website wirkt veraltet, lädt langsam oder erklärt nicht auf Anhieb, welche Leistungen Sie anbieten."),
    ("02 · Conversion", SVG_CHART, "Zu wenige Anfragen", "Ihre Website wird besucht, aber der nächste Schritt ist unklar. Kontaktmöglichkeiten sind schwer zu finden."),
    ("03 · Pflege", SVG_LAYOUT, "Änderungen sind aufwendig", "Für jede kleine Anpassung sind Sie auf externe Hilfe angewiesen. Das kostet Zeit und erschwert die Aktualisierung."),
])}
      </div>
    </div>
  </section>

  <section data-section="leistungen-webdesign" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE LEISTUNGEN</div>
        <h2 class="section-title">Alles für Ihren professionellen Webauftritt.</h2>
        <p class="section-desc" data-wp-desc="true">
          Von der ersten Idee bis zur fertigen Website begleiten wir Sie persönlich und kümmern uns um jeden einzelnen Schritt.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Konzept", SVG_LAYOUT, "Konzept &amp; Struktur", "Wir planen einen übersichtlichen Seitenaufbau, der Ihre Leistungen verständlich erklärt und Besucher gezielt führt."),
    ("02 · Inhalt", SVG_FILE, "Texte &amp; Inhalte", "Wir unterstützen Sie bei der Erstellung und Überarbeitung von Texten, damit Ihre Botschaft klar ankommt."),
    ("03 · Marke", SVG_SPARK, "Individuelles Design", "Farben, Schriften und Gestaltung stimmen wir auf Ihr Unternehmen und Ihren bestehenden Markenauftritt ab."),
    ("04 · Responsive", SVG_LAYOUT, "Optimiert für alle Geräte", "Ihre Website wird für Smartphone, Tablet und Computer gestaltet und auf unterschiedlichen Bildschirmgrössen geprüft."),
    ("05 · Sichtbarkeit", SVG_TARGET, "Suchmaschinenoptimierung", "Wir berücksichtigen wichtige Grundlagen wie Seitenstruktur, Überschriften, Seitentitel und verständliche Inhalte."),
    ("06 · Anfragen", SVG_CALENDAR, "Kontakt &amp; Anfragen", "Kontaktformulare, Schaltflächen und Terminbuchungen erleichtern Ihren Interessenten die Kontaktaufnahme."),
    ("07 · Selbstpflege", SVG_SHIELD, "Einfach selbst pflegbar", "Wir setzen Ihre Website auf einem modernen System um, in dem Sie Texte und Bilder später einfach selbst anpassen können."),
    ("08 · Service", SVG_USERS, "Wartung &amp; Betreuung", "Auch nach der Veröffentlichung unterstützen wir Sie bei Anpassungen, Aktualisierungen und der Weiterentwicklung."),
    ("09 · Analyse", SVG_CHART, "Auswertung &amp; Verbesserung", "Auf Wunsch richten wir geeignete Auswertungen ein und prüfen, wie Besucher Ihre Website nutzen."),
])}
      </div>
    </div>
  </section>

  <section data-section="ablauf" id="ablauf" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">SO ARBEITEN WIR</div>
        <h2 class="section-title">Schritt für Schritt zu Ihrer Website.</h2>
        <p class="section-desc" data-wp-desc="true">
          Eine gute Zusammenarbeit beginnt mit einem klaren Plan. Wir besprechen Ihre Ziele, entwickeln ein passendes Konzept und setzen Ihre Website gemeinsam mit Ihnen um.
        </p>
      </div>
      <div class="grid-4" data-wp-grid="true" data-wp-cols="4">
{_render_steps([
    ("01", "Kennenlernen", "Erstgespräch &amp; Analyse", "Wir lernen Ihr Unternehmen kennen und besprechen Ihre Ziele, Wünsche und Anforderungen."),
    ("02", "Planung", "Konzept &amp; Design", "Wir entwickeln die Seitenstruktur und gestalten einen ersten Entwurf, den wir gemeinsam abstimmen."),
    ("03", "Realisierung", "Technische Umsetzung", "Wir erstellen die Website, integrieren Inhalte und Formulare und prüfen die Darstellung auf allen Geräten."),
    ("04", "Veröffentlichung", "Livegang &amp; Betreuung", "Nach Ihrer Freigabe veröffentlichen wir die Website und unterstützen Sie bei der weiteren Betreuung."),
])}
      </div>
    </div>
  </section>

  <section data-section="vorteile-vergleich" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">IHRE VORTEILE</div>
        <h2 class="section-title">Mehr als einfach eine neue Website.</h2>
        <p class="section-desc" data-wp-desc="true">
          Wir verbinden Gestaltung, Inhalte und Marketing zu einem stimmigen Gesamtauftritt.
        </p>
      </div>
      <div class="compare-table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Bereich</th>
              <th>Häufige Herausforderung</th>
              <th>Unser Ansatz bei Je&amp;Mi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="Bereich"><strong>Texte</strong></td>
              <td data-label="Häufige Herausforderung">Inhalte müssen vollständig vorbereitet werden</td>
              <td data-label="Unser Ansatz bei Je&amp;Mi">Wir unterstützen bei der Texterstellung</td>
            </tr>
            <tr>
              <td data-label="Bereich"><strong>Design</strong></td>
              <td data-label="Häufige Herausforderung">Standardvorlagen ohne klare Markenidentität</td>
              <td data-label="Unser Ansatz bei Je&amp;Mi">Gestaltung passend zu Ihrem Unternehmen</td>
            </tr>
            <tr>
              <td data-label="Bereich"><strong>Zusammenarbeit</strong></td>
              <td data-label="Häufige Herausforderung">Unterschiedliche Kontaktpersonen</td>
              <td data-label="Unser Ansatz bei Je&amp;Mi">Persönliche und direkte Abstimmung</td>
            </tr>
            <tr>
              <td data-label="Bereich"><strong>Weiterentwicklung</strong></td>
              <td data-label="Häufige Herausforderung">Die Betreuung endet mit der Veröffentlichung</td>
              <td data-label="Unser Ansatz bei Je&amp;Mi">Unterstützung auch nach dem Livegang</td>
            </tr>
            <tr>
              <td data-label="Bereich"><strong>Zielsetzung</strong></td>
              <td data-label="Häufige Herausforderung">Der Fokus liegt nur auf dem Aussehen</td>
              <td data-label="Unser Ansatz bei Je&amp;Mi">Design, Benutzerführung und Anfragen im Blick</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>
{_render_crosslinks([
    ("Referenzen", "Unsere Projekte ansehen", "Jedes Unternehmen ist anders. Entdecken Sie ausgewählte Websites, Markenauftritte und Kundenstimmen.", "referenzen.html"),
    ("E-Commerce", "Webshop &amp; E-Commerce", "Professionelle Onlineshops mit TWINT, Kreditkarten und einfacher Produktverwaltung.", "webshop.html"),
    ("Sichtbarkeit", "Google Ads", "Gezielte Such- und Shopping-Kampagnen, die qualifizierte Anfragen auf Ihre Website bringen.", "google-ads.html"),
], SVG_ARROW, bg="var(--bg-page)")}
{_render_cta_band(
    "NÄCHSTER SCHRITT",
    "Bereit für eine Website, die zu Ihrem Unternehmen passt?",
    "Im kostenlosen 30-Minuten-Erstgespräch besprechen wir Ihre aktuelle Seite, Ihre Ziele und den sinnvollsten Weg zur neuen Website.",
    "kontakt.html?thema=webdesign",
    "Projekt besprechen",
    BOOKING_URL,
    SVG_ARROW,
    SVG_CALENDAR,
)}
"""

    # ------------------------------------------------------------------
    # 2. WEBSHOP (webshop.html)
    # ------------------------------------------------------------------
    webshop_features = [
        "Mehrsprachigkeit", "Mehrere Währungen", "Rabattaktionen", "Gutscheine",
        "Kundenkonten", "Produktkonfiguratoren", "Abonnements", "Händlerbereiche",
        "Staffelpreise", "Newsletter", "Google Shopping", "Warenwirtschaft",
        "Verkaufsstatistiken", "Digitale Produkte",
    ]
    webshop_feature_tags = "\n".join(
        f'        <span class="feature-tag-pill">{tag}</span>' for tag in webshop_features
    )
    webshop_faqs = [
        ("Was kostet es, einen Webshop erstellen zu lassen?", "Die Kosten richten sich nach dem Umfang, der Anzahl der Produkte, dem Design und den benötigten Funktionen. Nach einem Beratungsgespräch erstellen wir Ihnen eine individuelle Offerte."),
        ("Wie lange dauert die Erstellung eines Webshops?", "Die Entwicklungsdauer hängt von der Komplexität und dem Funktionsumfang ab. Kleinere Webshops können je nach Anforderungen innerhalb weniger Wochen umgesetzt werden."),
        ("Kann ich meine Produkte selbst verwalten?", "Ja. Ihr Webshop wird so eingerichtet, dass Sie Produkte, Preise, Beschreibungen und weitere Inhalte selbst verwalten können."),
        ("Welche Zahlungsmethoden sind möglich?", "Je nach Shopsystem und Zahlungsanbieter können TWINT, PayPal, Kreditkarten, Vorkasse und weitere Zahlungsmethoden integriert werden."),
        ("Ist mein Webshop für Smartphones optimiert?", "Ja. Ihr Webshop wird so gestaltet, dass er auf Smartphones, Tablets und Desktop-Geräten komfortabel nutzbar ist."),
        ("Kann mein bestehender Webshop überarbeitet werden?", "Ja. Wir analysieren Ihren bestehenden Webshop und prüfen, welche gestalterischen und technischen Verbesserungen sinnvoll sind."),
        ("Wird mein Webshop für Google optimiert?", "Wir berücksichtigen wichtige technische und strukturelle Grundlagen für Suchmaschinen. Weiterführende SEO-Massnahmen können individuell ergänzt werden."),
        ("Kann meine Warenwirtschaft angebunden werden?", "Abhängig vom eingesetzten System und den verfügbaren Schnittstellen ist eine Integration möglich."),
        ("Unterstützen Sie mich auch nach der Veröffentlichung?", "Auf Wunsch bieten wir laufende Betreuung, technische Wartung und funktionale Weiterentwicklungen an."),
    ]
    webshop_body = f"""
  <section class="hero-section" data-section="hero-webshop">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">WEBSHOP &amp; E-COMMERCE · BUCHS AG</div>
          <h1 class="hero-title">Ihr Webshop. Ihr <span>digitaler Erfolg.</span></h1>
          <p class="hero-lead">
            Wir erstellen professionelle Webshops, die Ihre Produkte optimal präsentieren, Ihre Kunden begeistern und Ihren digitalen Verkauf unterstützen. Individuell, modern und auf Ihr Unternehmen abgestimmt.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html?thema=webshop" class="btn-cta btn-cta-primary"><span>Jetzt Webshop erstellen lassen</span>{SVG_ARROW}</a>
            <a href="#ablauf-webshop" class="btn-cta btn-cta-outline"><span>In 5 Schritten zum Shop</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Sichere Zahlungen</span>
            <span class="hero-badge-lbl">TWINT, PayPal, Kreditkarten &amp; Vorkasse</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Einfache Verwaltung</span>
            <span class="hero-badge-lbl">Individuelles Design &amp; mobil optimiert</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/studio-workshop-beratung.jpg" alt="Beratung und Konzeption für E-Commerce- und Webshop-Projekte bei Je&Mi" width="1200" height="900" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div class="caption-kicker">B2C &amp; B2B · Skalierbar</div>
          <div class="caption-title">Von der ersten Idee bis zum verkaufsstarken Onlineshop</div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="digital-verkaufen" style="background-color:var(--bg-page);">
    <div class="container grid-2" data-wp-grid="true" data-wp-cols="2">
      <div class="content-card card-accent-top" data-wp-item="true">
        <div>
          <div class="section-kicker">DIGITAL VERKAUFEN</div>
          <h2 class="card-section-title">Mehr als nur ein Onlineshop.</h2>
          <p class="card-body-text" style="margin-top:10px;">
            Ein erfolgreicher Webshop ist weit mehr als eine digitale Produktübersicht. Er ist ein wichtiger Bestandteil Ihres Unternehmens, der Kunden gewinnt, Vertrauen schafft und Verkäufe ermöglicht.
          </p>
          <p class="card-body-text" style="margin-top:10px;">
            Wir entwickeln Ihren Webshop passend zu Ihrer Marke, Ihrer Zielgruppe und Ihren geschäftlichen Anforderungen. Von der ersten Idee bis zum fertigen Onlineshop.
          </p>
        </div>
        <a href="kontakt.html?thema=webshop" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Projekt besprechen</span>{SVG_ARROW}</a>
      </div>

      <div class="content-card" data-wp-item="true">
        <div>
          <div class="section-kicker">VERKAUFSOPTIMIERUNG</div>
          <h2 class="card-section-title">Aus Besuchern werden Kunden.</h2>
          <p class="card-body-text" style="margin-top:10px;">
            Wir verbinden modernes Design mit durchdachter Benutzerführung und klarem Fokus auf den Verkauf:
          </p>
          <div class="check-list">
{_render_checklist([
    "24 Stunden am Tag online verkaufen",
    "Neue Kunden und Märkte regional &amp; international erreichen",
    "Bestellprozesse automatisieren und Abläufe vereinfachen",
    "Klare Navigation, Suche, Filter und transparente Versandkosten",
    "Produkte, Varianten und Lagerbestände eigenständig verwalten",
    "Professionell, unabhängig und nachhaltig wachsen",
], SVG_CHECK)}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="vorteile-webshop" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">IHRE VORTEILE</div>
        <h2 class="section-title">Warum ein eigener Webshop?</h2>
        <p class="section-desc" data-wp-desc="true">
          Nutzen Sie die Möglichkeiten des digitalen Handels und erschliessen Sie neue Verkaufskanäle für Ihr Unternehmen.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Verfügbarkeit", SVG_SHOP, "Rund um die Uhr verkaufen", "Ihre Kunden können jederzeit und unabhängig von Öffnungszeiten bequem bei Ihnen einkaufen."),
    ("02 · Reichweite", SVG_TARGET, "Neue Kunden gewinnen", "Erweitern Sie Ihre Reichweite und erschliessen Sie neue Zielgruppen, regional und international."),
    ("03 · Effizienz", SVG_CHART, "Prozesse automatisieren", "Vereinfachen Sie Ihre Abläufe durch digitale Bestellungen und automatisierte Prozesse."),
    ("04 · Vertrauen", SVG_SHIELD, "Vertrauen schaffen", "Ein professioneller Auftritt und sichere Zahlungsmöglichkeiten stärken das Vertrauen Ihrer Kunden."),
    ("05 · Kontrolle", SVG_LAYOUT, "Unabhängig bleiben", "Bauen Sie Ihren eigenen Vertriebskanal auf und reduzieren Sie die Abhängigkeit von externen Plattformen."),
    ("06 · Wachstum", SVG_SPARK, "Nachhaltig wachsen", "Erweitern Sie Ihren Webshop flexibel um neue Produkte, Funktionen und Verkaufsmöglichkeiten."),
], badge_cls="meta-badge meta-badge-rose")}
      </div>
    </div>
  </section>

  <section data-section="leistungen-webshop" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE LEISTUNGEN</div>
        <h2 class="section-title">Alles, was Ihr Webshop braucht.</h2>
        <p class="section-desc" data-wp-desc="true">
          Von der Konzeption bis zur technischen Umsetzung erhalten Sie eine individuelle Webshop-Lösung aus einer Hand.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01", SVG_SPARK, "Webshop-Design", "Individuelles und hochwertiges Design, passend zu Ihrer Marke und Zielgruppe."),
    ("02", SVG_LAYOUT, "Mobile Optimierung", "Benutzerfreundliche Darstellung auf Smartphones, Tablets, Laptops und Desktop-Geräten."),
    ("03", SVG_SHOP, "Produktverwaltung", "Verwalten Sie Produkte, Kategorien, Preise, Varianten und Lagerbestände einfach selbst."),
    ("04", SVG_SHIELD, "Zahlungsmöglichkeiten", "Integration geeigneter Zahlungsanbieter wie TWINT, PayPal oder Kreditkarten."),
    ("05", SVG_TARGET, "Versand &amp; Lieferung", "Individuelle Versandoptionen, Liefergebiete und Versandkosten, abgestimmt auf Ihr Unternehmen."),
    ("06", SVG_CHECK, "Warenkorb &amp; Bestellprozess", "Ein verständlicher Bestellprozess, der Ihren Kunden den Einkauf erleichtert."),
    ("07", SVG_TARGET, "Suchmaschinenoptimierung", "Suchmaschinenfreundliche Strukturen als Grundlage für Ihre Sichtbarkeit bei Google."),
    ("08", SVG_CHART, "Ladegeschwindigkeit", "Optimierte Ladezeiten und eine leistungsfähige technische Umsetzung."),
    ("09", SVG_LAYOUT, "Schnittstellen", "Anbindung kompatibler Systeme für Warenwirtschaft, Buchhaltung und Marketing."),
    ("10", SVG_SHIELD, "Sicherheit", "Technische Sicherheitsmassnahmen und datenschutzrelevante Funktionen."),
    ("11", SVG_USERS, "B2B &amp; B2C", "Individuelle Shop-Lösungen für Privatkunden, Händler und Geschäftskunden."),
    ("12", SVG_CALENDAR, "Betreuung &amp; Wartung", "Auf Wunsch laufende Betreuung, technische Updates und Weiterentwicklung Ihres Webshops."),
])}
      </div>
    </div>
  </section>

  <section data-section="geschaeftsmodelle" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">FÜR JEDES GESCHÄFTSMODELL</div>
        <h2 class="section-title">Ihr Unternehmen. Ihre Shop-Lösung.</h2>
        <p class="section-desc" data-wp-desc="true">
          Individuelle Webshop-Lösungen für unterschiedliche Branchen und Unternehmensgrössen.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("Stationär + Online", SVG_SHOP, "Einzelhandel", "Ergänzen Sie Ihr stationäres Geschäft durch einen digitalen Verkaufskanal."),
    ("Direktvertrieb", SVG_SPARK, "Hersteller &amp; Marken", "Verkaufen Sie direkt an Ihre Kunden und stärken Sie Ihre Markenidentität."),
    ("Händler &amp; Firmen", SVG_USERS, "Grosshandel &amp; B2B", "Digitale Bestellungen mit individuellen Preisen und Händlerkonditionen."),
    ("Neugründung", SVG_TARGET, "Start-ups &amp; Gründer", "Starten Sie mit einem professionellen und erweiterbaren Webshop."),
    ("Gutscheine &amp; Digital", SVG_FILE, "Dienstleister", "Verkaufen Sie Dienstleistungen, Gutscheine oder digitale Produkte online."),
    ("Relaunch", SVG_LAYOUT, "Bestehende Webshops", "Modernisieren Sie Ihren Shop und verbessern Sie Design, Funktionen und Bedienung."),
])}
      </div>
    </div>
  </section>

  <section data-section="ablauf-webshop" id="ablauf-webshop" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSER VORGEHEN</div>
        <h2 class="section-title">In 5 Schritten zu Ihrem Webshop.</h2>
        <p class="section-desc" data-wp-desc="true">
          Strukturiert, transparent und persönlich begleiten wir Sie durch das gesamte Projekt.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_steps([
    ("01", "Analyse", "Beratung &amp; Analyse", "Wir besprechen Ihre Ziele, Produkte, Zielgruppen und Anforderungen."),
    ("02", "Strategie", "Konzept &amp; Strategie", "Wir definieren die Shop-Struktur, Funktionen und technischen Grundlagen."),
    ("03", "Gestaltung", "Design &amp; Gestaltung", "Ihr Webshop erhält ein individuelles Erscheinungsbild, passend zu Ihrer Marke."),
    ("04", "Technik", "Entwicklung &amp; Integration", "Wir setzen Ihren Shop technisch um, integrieren Funktionen und testen alle Bestellabläufe."),
    ("05", "Livegang", "Veröffentlichung &amp; Betreuung", "Ihr Webshop geht online. Auf Wunsch begleiten wir Sie auch danach bei Pflege und Ausbau."),
])}
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-berry">Flexibel erweiterbar</span>
            </div>
            <h3 class="card-title-1">Ein Webshop, der mit Ihnen wächst</h3>
            <div class="feature-tag-list">
{webshop_feature_tags}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="faq-webshop" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">GUT ZU WISSEN</div>
        <h2 class="section-title">Häufig gestellte Fragen rund um Webshops</h2>
      </div>
      <div class="faq-list" data-wp-grid="true" data-wp-cols="1">
{_render_faqs(webshop_faqs, SVG_CHEVRON)}
      </div>
    </div>
  </section>
{_render_crosslinks([
    ("Webauftritt", "Webdesign &amp; Redesign", "Klare Struktur, moderne Gestaltung und einfache Pflege für Ihre Unternehmens-Website.", "webdesign.html"),
    ("Sichtbarkeit", "Google Ads &amp; Shopping", "Bringen Sie Ihre Produkte direkt mit Bild und Preis in die Google-Suchergebnisse.", "google-ads.html"),
    ("Referenzen", "Unsere Projekte", "Erfahren Sie, wie wir Schweizer KMU bei Webauftritten und E-Commerce begleiten.", "referenzen.html"),
], SVG_ARROW, bg="var(--bg-page)")}
{_render_cta_band(
    "LASSEN SIE UNS GEMEINSAM STARTEN",
    "Bereit für Ihren eigenen Webshop?",
    "Ob neuer Webshop oder die Weiterentwicklung Ihres bestehenden Onlineshops: Gemeinsam finden wir die passende Lösung für Ihr Unternehmen.",
    "kontakt.html?thema=webshop",
    "Unverbindlichen Termin anfragen",
    BOOKING_URL,
    SVG_ARROW,
    SVG_CALENDAR,
)}
"""

    # ------------------------------------------------------------------
    # 3. SOCIAL MEDIA & ACP (social-media.html)
    # ------------------------------------------------------------------
    social_faqs = [
        ("Muss ich mich mit KI auskennen?", "Nein. Wir zeigen Ihnen die Anwendung verständlich bei der persönlichen Einführung."),
        ("Brauche ich professionelle Fotos?", "Nein. Sie können Material direkt mit Ihrem Smartphone aus Ihrem Arbeitsalltag aufnehmen."),
        ("Werden Beiträge ohne Freigabe veröffentlicht?", "Nein. Alle Beiträge stehen zunächst zur Prüfung und Freigabe bereit."),
        ("Kann Je&Mi meine Beiträge betreuen?", "Ja. Den gewünschten Umfang für Redaktion, Planung und Beratung vereinbaren wir individuell."),
        ("Sind Werbekampagnen enthalten?", "Bezahlte Werbung sowie die Betreuung von Kommentaren und Nachrichten sind keine Standardfunktionen von ACP und können separat über unsere Social Ads ergänzt werden."),
        ("Wie werden meine Daten verarbeitet?", "Wir besprechen die Datenschutzbestimmungen des Anbieters und die konkreten Anforderungen transparent vor der Einrichtung."),
        ("Was kostet die Betreuung?", "Wir erstellen eine individuelle Offerte passend zum gewählten ACP-Paket und Ihrem Betreuungsumfang."),
    ]
    social_media_body = f"""
  <section class="hero-section" data-section="hero-social-media">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">SOCIAL MEDIA · KI · MARKETING</div>
          <h1 class="hero-title">Sie machen Ihren Job. Wir machen ihn <span>sichtbar.</span></h1>
          <p class="hero-lead">
            Authentische Inhalte. Weniger Aufwand. Persönliche Betreuung. Ihr Arbeitsalltag steckt voller Geschichten. Mit dem Authentic Content Pilot (ACP) und Je&amp;Mi machen Sie daraus professionelle Social-Media-Beiträge, passend zu Ihrem Unternehmen.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html?thema=social-media" class="btn-cta btn-cta-primary"><span>Jetzt ACP kennenlernen</span>{SVG_ARROW}</a>
            <a href="#acp-angebote" class="btn-cta btn-cta-outline"><span>Angebote entdecken</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Ab CHF 269.—/Mt.</span>
            <span class="hero-badge-lbl">ACP Software im Jahresabo (ohne Betreuung)</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">4 Plattformen</span>
            <span class="hero-badge-lbl">LinkedIn, Instagram, Facebook &amp; Google</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/jenny-hero-buehne.jpg" alt="Jenny Ettle bei der Social-Media- und ACP-Beratung" width="1080" height="810" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div class="caption-kicker">Authentic Content Pilot + Je&amp;Mi</div>
          <div class="caption-title">Echte Einblicke aus Ihrem Alltag statt künstlicher Stockfotos</div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="acp-praxis" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">ACP IN DER PRAXIS</div>
        <h2 class="section-title">Echte Einblicke. Professionelle Inhalte.</h2>
        <p class="section-desc" data-wp-desc="true">
          Ob Sportverein, Dienstleistungsunternehmen oder Produktwerbung: Aus Ihrem Alltag entstehen individuelle Social-Media-Beiträge, exakt abgestimmt auf Ihren Firmenauftritt.
        </p>
      </div>
      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="pillar-card" data-wp-item="true">
          <div class="pillar-img-wrap-4x3">
            <img src="images/acp-stage-fussball.jpg" alt="Beispiel ACP Kurzvideo-Reel aus dem Vereinsalltag" width="800" height="600" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge">Reel · Video-Praxis</span>
              </div>
              <h3 class="card-title-1">Reel aus echten Kurzvideos</h3>
              <p class="card-body-text">
                Wenn aus 15 Kurzvideos innert zehn Minuten ein fertiges Reel mit professionellem Schnitt, passender Musik und abgestimmten Texten entsteht, dann steckt ACP dahinter.
              </p>
            </div>
          </div>
        </div>

        <div class="pillar-card" data-wp-item="true">
          <div class="pillar-img-wrap-4x3">
            <img src="images/acp-stage-kintex.jpg" alt="Beispiel ACP Fotoreel für eine Produktkampagne" width="800" height="600" loading="lazy" decoding="async">
          </div>
          <div class="pillar-body">
            <div>
              <div class="card-badge-row">
                <span class="meta-badge meta-badge-berry">Fotoreel · Produkt</span>
              </div>
              <h3 class="card-title-1">Dynamisches Fotoreel</h3>
              <p class="card-body-text">
                Wenn aus einem einfachen Foto ein dynamisches Reel mit Zoom-Effekten, Musik und passenden Texten entsteht, das sowohl im Feed als auch in der Story veröffentlicht werden kann, dann steckt ACP dahinter.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="herausforderungen-social" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">KENNEN SIE DAS?</div>
        <h2 class="section-title">Social Media bleibt im Arbeitsalltag oft liegen.</h2>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01", SVG_CALENDAR, "Zu wenig Zeit", "Texte, Bilder und Veröffentlichungen bleiben im Tagesgeschäft regelmässig liegen."),
    ("02", SVG_SPARK, "Fehlende Ideen", "Sie wissen oft nicht, welche Themen Sie regelmässig veröffentlichen sollen."),
    ("03", SVG_LAYOUT, "Ungenutzte Fotos", "Wertvolles Material aus dem Betriebsalltag bleibt auf dem Smartphone liegen."),
    ("04", SVG_SHARE, "Unregelmässige Beiträge", "Ihre Kanäle werden nur sporadisch gepflegt und verlieren an Sichtbarkeit."),
    ("05", SVG_TARGET, "Uneinheitlicher Auftritt", "Texte und Bilder passen nicht immer sauber zu Ihrer Marke und Bildsprache."),
    ("06", SVG_CHART, "Begrenztes Budget", "Sie möchten sichtbar sein, ohne eine eigene Marketingstelle aufzubauen."),
])}
      </div>
    </div>
  </section>

  <section data-section="so-funktioniert-acp" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">AUTHENTIC CONTENT PILOT · SO FUNKTIONIERT ACP</div>
        <h2 class="section-title">Vom Arbeitsalltag zum fertigen Beitrag.</h2>
        <p class="section-desc" data-wp-desc="true">
          ACP bereitet Ihre Fotos, Videos und Sprachnachrichten mithilfe von KI für LinkedIn, Instagram, Facebook und Google auf.
        </p>
      </div>
      <div class="grid-4" data-wp-grid="true" data-wp-cols="4">
{_render_steps([
    ("01", "Eingabe", "Aufnehmen", "Foto, Video oder Sprachnachricht direkt aus dem Alltag einreichen."),
    ("02", "KI-System", "Aufbereiten", "ACP erstellt passende Beitragsentwürfe, Bildaufbereitung und Reels."),
    ("03", "Kontrolle", "Freigeben", "Sie oder Je&amp;Mi prüfen die Inhalte nach Vereinbarung vor dem Versand."),
    ("04", "Sichtbarkeit", "Veröffentlichen", "Freigegebene Beiträge werden auf allen gewählten Kanälen eingeplant."),
])}
      </div>
      <div class="content-card" style="margin-top:24px;">
        <div class="grid-2" style="align-items:center;">
          <div>
            <div class="section-kicker">EIN INHALT · MEHRERE KANÄLE</div>
            <h3 class="card-title-1" style="margin-top:6px;">Was ACP für Ihre Marke übernimmt</h3>
            <p class="card-body-text">Die verfügbaren Kanäle (LinkedIn, Instagram, Facebook, Google) richten sich nach Ihrem ACP-Paket.</p>
          </div>
          <div class="check-list" style="margin-top:0;">
{_render_checklist([
    "Texte passend zu Ihrer Branche und Sprache",
    "Professionelle Bildaufbereitung, Logo &amp; Firmenfarben",
    "Kurzvideos, Reels &amp; automatische Untertitel",
    "Redaktionsplanung &amp; Veröffentlichung erst nach Freigabe",
], SVG_CHECK)}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="acp-angebote" id="acp-angebote" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE ANGEBOTE</div>
        <h2 class="section-title">So viel Unterstützung, wie Sie brauchen.</h2>
      </div>
      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Selbstständig</span>
              <span class="icon-box">{SVG_SPARK}</span>
            </div>
            <h3 class="card-title-1">ACP selbst nutzen</h3>
            <p class="card-body-text">Sie betreuen Ihre Kanäle selbst und nutzen ACP für die effiziente Inhaltserstellung.</p>
            <div class="check-list">
{_render_checklist([
    "Einrichtung und Einführung durch Je&amp;Mi",
    "Anpassung an Ihren Firmenauftritt",
    "KI-gestützte Beitragserstellung",
    "Bild- und Videoaufbereitung",
    "Redaktionsplan und Freigabe",
    "Selbstständige Verwaltung",
], SVG_CHECK)}
            </div>
          </div>
          <a href="kontakt.html?thema=social-media" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Angebot anfragen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Persönlich betreut</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">ACP mit Je&amp;Mi Betreuung</h3>
            <p class="card-body-text">Wir unterstützen Sie bei Ihrem Marketing. Den Umfang vereinbaren wir individuell.</p>
            <div class="check-list">
{_render_checklist([
    "Funktionen des gewählten ACP-Pakets",
    "Persönliche Ansprechperson",
    "Themen- und Inhaltsplanung",
    "Redaktionelle Prüfung",
    "Textliche und gestalterische Optimierung",
    "Koordination der Veröffentlichungen &amp; Marketingberatung",
], SVG_CHECK)}
            </div>
          </div>
          <a href="kontakt.html?thema=social-media" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Betreuung anfragen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>

  <section data-section="kosten-nutzen" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">KOSTEN UND NUTZEN</div>
        <h2 class="section-title">Was kostet Social Media im Vergleich?</h2>
        <p class="section-desc" data-wp-desc="true">
          Die folgenden Richtwerte stammen aus dem ACP-Ratgeber und betreffen unterschiedliche Leistungsumfänge.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Richtwert</span></div>
            <h3 class="card-title-1">Freelancer</h3>
            <div class="price-card-val">CHF 500–2&#39;500</div>
            <p class="card-body-text">pro Monat, abhängig von Aufwand, Formaten und Kanälen.</p>
          </div>
        </div>
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Richtwert</span></div>
            <h3 class="card-title-1">Klassische KMU-Agentur</h3>
            <div class="price-card-val">CHF 1&#39;500–5&#39;000</div>
            <p class="card-body-text">pro Monat für laufende Betreuung und Content-Produktion.</p>
          </div>
        </div>
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-amber">ACP Software</span></div>
            <h3 class="card-title-1">Authentic Content Pilot</h3>
            <div class="price-card-val">Ab CHF 269.—</div>
            <p class="card-body-text">pro Monat im Jahresabo (ohne zusätzliche Je&amp;Mi-Betreuung).</p>
          </div>
          <a href="https://acp-authentic-content-pilot.com/ratgeber" target="_blank" rel="noopener" class="inline-touch-link" style="font-size:0.82rem;font-weight:700;color:var(--primary-text);"><span>Quelle: ACP-Ratgeber öffnen</span>{SVG_ARROW}</a>
        </div>
      </div>

      <div class="grid-2" style="margin-top:24px;" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Technologie</span></div>
            <h3 class="card-title-1">Das übernimmt ACP</h3>
            <div class="check-list">
{_render_checklist([
    "Beitragsentwürfe passend zu Ihrer Marke",
    "Bildaufbereitung in den richtigen Formaten",
    "Videoschnitt &amp; Untertitel für Reels",
    "Planung und Veröffentlichung nach Freigabe",
], SVG_CHECK)}
            </div>
          </div>
        </div>
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-berry">Menschliche Expertise</span></div>
            <h3 class="card-title-1">Das übernimmt Je&amp;Mi</h3>
            <div class="check-list">
{_render_checklist([
    "Persönliche Beratung auf Augenhöhe",
    "Strategie und kreative Themen-Ideen",
    "Qualitätskontrolle vor dem Veröffentlichen",
    "Individuelle Betreuung nach Vereinbarung",
], SVG_CHECK)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="faq-social-media" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">GUT ZU WISSEN</div>
        <h2 class="section-title">Häufige Fragen zu ACP &amp; Social Media</h2>
      </div>
      <div class="faq-list" data-wp-grid="true" data-wp-cols="1">
{_render_faqs(social_faqs, SVG_CHEVRON)}
      </div>
    </div>
  </section>
{_render_crosslinks([
    ("Paid Social", "Social Ads", "Gezielte Anzeigen auf Meta und LinkedIn für neue Kunden und passende Mitarbeitende.", "social-ads.html"),
    ("Suchanzeigen", "Google Ads", "Erreichen Sie Menschen, die bereits aktiv nach Ihren Leistungen suchen.", "google-ads.html"),
    ("KI-Profil", "ChatGPT Business Hub", "Ihr Unternehmensprofil in ChatGPT verifizieren und aktuell halten.", "chatgpt-business-hub.html"),
], SVG_ARROW, bg="var(--bg-page)")}
{_render_cta_band(
    "IHR MARKETING · UNSERE UNTERSTÜTZUNG",
    "Mehr Zeit für Ihr Kerngeschäft. Mehr Sichtbarkeit für Ihr Unternehmen.",
    "In einem persönlichen Gespräch zeigen wir Ihnen ACP und finden gemeinsam heraus, welche Lösung zu Ihrem Unternehmen passt.",
    "kontakt.html?thema=social-media",
    "Individuelle Offerte erhalten",
    BOOKING_URL,
    SVG_ARROW,
    SVG_CALENDAR,
)}
"""

    # ------------------------------------------------------------------
    # 4. SOCIAL ADS (social-ads.html)
    # ------------------------------------------------------------------
    social_ads_faqs = [
        ("Welches Werbebudget ist sinnvoll?", "Das hängt von Ihrer Branche, Ihrer Zielgruppe, Ihrer Region und Ihren Zielen ab. Im Erstgespräch besprechen wir, welches Budget sinnvoll ist. Die Werbekosten und unsere Betreuungskosten werden separat betrachtet."),
        ("Eignet sich Social Media für die Mitarbeitergewinnung?", "Ja. Social-Media-Kampagnen erreichen gezielt Menschen, die offen für eine Veränderung sind. Wir entwickeln passende Anzeigen und einen möglichst einfachen Bewerbungsprozess unter Berücksichtigung der Plattformvorgaben für Stellenanzeigen."),
        ("Brauche ich bereits ein Facebook- oder Instagram-Profil?", "Welche Konten und Profile benötigt werden, hängt von der gewählten Plattform und Kampagnenart ab. Wir prüfen Ihre bestehende Infrastruktur und unterstützen Sie bei der notwendigen Einrichtung."),
        ("Wer erstellt die Bilder und Videos?", "Wir können bestehendes Bild- und Videomaterial verwenden oder gemeinsam neue Inhalte erstellen. Der konkrete Umfang wird vor dem Projektstart vereinbart."),
        ("Wem gehört das Werbekonto?", "Unser Ziel ist eine transparente Zusammenarbeit, bei der Sie die volle Kontrolle über Ihre Konten behalten. Die notwendigen Zugriffsrechte stimmen wir gemeinsam ab."),
        ("Wie schnell erhalte ich erste Anfragen?", "Das hängt unter anderem von Ihrem Angebot, dem Werbebudget, der Zielgruppe und dem Wettbewerb ab. Die erste Phase nutzen wir zum Testen und Optimieren. Eine bestimmte Anzahl Anfragen können wir seriöserweise nicht garantieren."),
        ("Was kostet die Betreuung?", "Die Betreuungskosten richten sich nach dem Umfang der Kampagnen, der Anzahl Plattformen und den benötigten Inhalten. Sie erhalten eine individuelle Offerte, abgestimmt auf Ihre Ziele."),
    ]
    social_ads_body = f"""
  <section class="hero-section" data-section="hero-social-ads">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">SOCIAL MEDIA ADS · JE&amp;MI THINKING CREATION</div>
          <h1 class="hero-title">Anzeigen, die Kunden und <span>Mitarbeitende erreichen.</span></h1>
          <p class="hero-lead">
            Erreichen Sie Ihre Zielgruppe, bevor sie aktiv nach Ihrem Unternehmen sucht. Wir entwickeln Social-Media-Kampagnen, die Aufmerksamkeit schaffen und auf konkrete Anfragen oder Bewerbungen ausgerichtet sind.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html?thema=social-ads" class="btn-cta btn-cta-primary"><span>Erstgespräch buchen</span>{SVG_ARROW}</a>
            <a href="#ablauf-social-ads" class="btn-cta btn-cta-outline"><span>So arbeiten wir</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Meta &amp; LinkedIn</span>
            <span class="hero-badge-lbl">Kundengewinnung &amp; Mitarbeitergewinnung</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Messbare Ergebnisse</span>
            <span class="hero-badge-lbl">30 Min. kostenlos · persönlich · transparent</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/studio-team-planung.jpg" alt="Kampagnenplanung für Social Media Ads bei Je&Mi thinking creation" width="1200" height="900" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div class="caption-kicker">Facebook · Instagram · LinkedIn</div>
          <div class="caption-title">Gezielte Werbung statt zufälliger Reichweite</div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="herausforderungen-social-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">KENNEN SIE DAS?</div>
        <h2 class="section-title">Beitrag beworben. Budget ausgegeben. Keine Anfragen?</h2>
        <p class="section-desc" data-wp-desc="true">
          Reichweite allein reicht nicht. Entscheidend ist, ob Ihre Werbung die richtigen Menschen erreicht und sie zu einer Handlung bewegt.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Zielgruppe", SVG_TARGET, "Die falsche Zielgruppe", "Ihre Anzeigen werden vielen Menschen angezeigt, aber nur wenige interessieren sich tatsächlich für Ihr Angebot."),
    ("02 · Führung", SVG_LAYOUT, "Kein klarer nächster Schritt", "Interessierte klicken auf Ihre Anzeige, wissen danach aber nicht, wie sie Kontakt aufnehmen oder sich bewerben können."),
    ("03 · Messung", SVG_CHART, "Fehlende Auswertung", "Sie investieren regelmässig in Werbung, wissen aber nicht, welche Kampagnen tatsächlich zu Anfragen führen."),
])}
      </div>
    </div>
  </section>

  <section data-section="ziele-social-ads" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">IHRE ZIELE</div>
        <h2 class="section-title">Zwei Ziele. Eine durchdachte Strategie.</h2>
        <p class="section-desc" data-wp-desc="true">
          Ob Sie neue Kunden gewinnen oder offene Stellen besetzen möchten: Wir richten Ihre Kampagnen auf Ihr konkretes Unternehmensziel aus.
        </p>
      </div>
      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-berry">Kundengewinnung</span>
              <span class="icon-box">{SVG_TARGET}</span>
            </div>
            <h3 class="card-title-1">Mehr passende Kundenanfragen</h3>
            <p class="card-body-text">Wir präsentieren Ihre Produkte und Dienstleistungen dort, wo sich Ihre potenziellen Kunden aufhalten.</p>
            <div class="check-list">
{_render_checklist([
    "Neue Kunden auf Ihr Angebot aufmerksam machen",
    "Produkte und Dienstleistungen gezielt präsentieren",
    "Konkrete Angebote und Aktionen bewerben",
    "Kontaktanfragen direkt entgegennehmen",
    "Interessierte gezielt erneut ansprechen",
], SVG_CHECK)}
            </div>
          </div>
          <a href="kontakt.html?thema=social-ads" class="btn-cta btn-cta-outline btn-sm" style="width:100%;"><span>Kunden-Kampagne besprechen</span>{SVG_ARROW}</a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-rose">Mitarbeitergewinnung</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Die richtigen Mitarbeitenden finden</h3>
            <p class="card-body-text">Erreichen Sie auch Menschen, die nicht aktiv nach einer neuen Stelle suchen, aber offen für eine berufliche Veränderung sind.</p>
            <div class="check-list">
{_render_checklist([
    "Offene Stellen gezielt bewerben",
    "Ihr Unternehmen als Arbeitgeber präsentieren",
    "Authentische Einblicke in den Arbeitsalltag vermitteln",
    "Einfache Bewerbung über das Smartphone",
    "Bewerbungen direkt an Ihr Unternehmen",
], SVG_CHECK)}
            </div>
          </div>
          <a href="kontakt.html?thema=social-ads" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Recruiting-Kampagne besprechen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>

  <section data-section="leistungen-social-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE LEISTUNGEN</div>
        <h2 class="section-title">Was in unserer Betreuung steckt.</h2>
        <p class="section-desc" data-wp-desc="true">
          Von der ersten Idee über die Gestaltung bis zur laufenden Optimierung Ihrer Anzeigen.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Planung", SVG_TARGET, "Strategie &amp; Zielgruppen", "Wir definieren gemeinsam, wen Sie erreichen möchten, welche Botschaft relevant ist und welche Plattform sich eignet."),
    ("02 · Creative", SVG_SPARK, "Anzeigengestaltung", "Wir gestalten passende Anzeigen mit Bildern, Texten und Karussell-Serien im Erscheinungsbild Ihres Unternehmens."),
    ("03 · Video", SVG_SHARE, "Anzeigenvideos", "Kurze, aufmerksamkeitsstarke Videos für Instagram, Facebook und weitere Plattformen, auf Wunsch mit Untertiteln."),
    ("04 · Funnel", SVG_LAYOUT, "Formulare &amp; Zielseiten", "Ein einfacher Weg von der Anzeige zur Anfrage oder Bewerbung, direkt auf der Plattform oder über eine passende Zielseite."),
    ("05 · Testing", SVG_CHART, "Tests &amp; Optimierung", "Wir vergleichen Anzeigen, Botschaften und Zielgruppen und passen Ihre Kampagnen anhand der Ergebnisse laufend an."),
    ("06 · Tracking", SVG_SHIELD, "Messung &amp; Auswertung", "Wir richten die vereinbarte Messung unter Berücksichtigung der Datenschutz-Voraussetzungen ein und werten sie aus."),
])}
      </div>
    </div>
  </section>

  <section data-section="ablauf-social-ads" id="ablauf-social-ads" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE ZUSAMMENARBEIT</div>
        <h2 class="section-title">So läuft Social Media Ads bei Je&amp;Mi ab.</h2>
        <p class="section-desc" data-wp-desc="true">
          Sie wissen jederzeit, wo wir stehen und was als Nächstes passiert.
        </p>
      </div>
      <div class="grid-4" data-wp-grid="true" data-wp-cols="4">
{_render_steps([
    ("Schritt 1", "Start", "Ziel &amp; Strategie", "Ziele, Zielgruppe, Angebot und Werbebudget abstimmen. Ergebnis: Kampagnenplan."),
    ("Schritt 2", "Umsetzung", "Gestaltung", "Texte, Bilder, Videos sowie Formulare oder Zielseiten erstellen. Ergebnis: Anzeigenfreigabe."),
    ("Schritt 3", "Livegang", "Start &amp; Test", "Kampagnen starten und Varianten sowie Zielgruppen vergleichen. Ergebnis: Aktive Kampagnen."),
    ("Schritt 4", "Betreuung", "Optimierung", "Ergebnisse prüfen, Anzeigen und Budgets anpassen. Ergebnis: Auswertung &amp; Massnahmen."),
])}
      </div>
    </div>
  </section>

  <section data-section="passt-social-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">EHRLICH VORAB</div>
        <h2 class="section-title">Passt Social Media Werbung zu Ihnen?</h2>
        <p class="section-desc" data-wp-desc="true">
          Nicht jede Werbemassnahme ist für jedes Unternehmen sofort sinnvoll. Deshalb besprechen wir zuerst Ihre Ausgangslage.
        </p>
      </div>
      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Gute Passung</span></div>
            <h3 class="card-title-1">Passt besonders gut, wenn Sie …</h3>
            <div class="check-list">
{_render_checklist([
    "ein KMU oder lokales Unternehmen führen",
    "neue Kunden oder Mitarbeitende gewinnen möchten",
    "Ihre Bekanntheit gezielt steigern wollen",
    "ein klares Angebot oder offene Stellen haben",
    "Ihre Werbeausgaben nachvollziehen möchten",
    "bereit sind, gemeinsam an den Ergebnissen zu arbeiten",
], SVG_CHECK)}
            </div>
          </div>
        </div>
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-terracotta">Ehrlicher Check</span></div>
            <h3 class="card-title-1">Wir schauen zuerst genauer hin, wenn …</h3>
            <div class="check-list">
{_render_checklist([
    "Ihr Angebot noch nicht klar definiert ist",
    "Sie sofort garantierte Ergebnisse erwarten",
    "keine Zeit für die Bearbeitung von Anfragen besteht",
    "das Werbebudget nicht zu Ihren Zielen passt",
    "wichtige Inhalte und Informationen noch fehlen",
], SVG_CHECK)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="faq-social-ads" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">HÄUFIGE FRAGEN</div>
        <h2 class="section-title">Fragen zu Social Media Ads</h2>
      </div>
      <div class="faq-list" data-wp-grid="true" data-wp-cols="1">
{_render_faqs(social_ads_faqs, SVG_CHEVRON)}
      </div>
    </div>
  </section>
{_render_crosslinks([
    ("Sichtbarkeit", "Social Media &amp; ACP", "Regelmässige und professionelle Inhalte für Instagram, Facebook und LinkedIn.", "social-media.html"),
    ("Gefunden werden", "Google Ads", "Erreichen Sie Menschen, die bereits aktiv nach Ihren Produkten oder Leistungen suchen.", "google-ads.html"),
    ("Webauftritt", "Webdesign", "Konversionsstarke Zielseiten und Websites für Ihre laufenden Kampagnen.", "webdesign.html"),
], SVG_ARROW, bg="var(--bg-page)")}
{_render_cta_band(
    "IHR NÄCHSTER SCHRITT",
    "Bereit für Social Media Werbung mit einem klaren Ziel?",
    "Ob neue Kunden, neue Mitarbeitende oder mehr Bekanntheit: Gemeinsam finden wir heraus, wie Sie Social Media Werbung sinnvoll einsetzen.",
    "kontakt.html?thema=social-ads",
    "Kostenloses Erstgespräch buchen",
    BOOKING_URL,
    SVG_ARROW,
    SVG_CALENDAR,
    bullets=[
        "Ihr Unternehmen und Ihre Ziele",
        "Ihre bisherigen Werbemassnahmen",
        "Passende Plattformen und Zielgruppen",
        "Möglichkeiten zur Kundengewinnung",
        "Möglichkeiten zur Mitarbeitergewinnung",
        "Budget und nächste Schritte",
    ],
    check_svg=SVG_CHECK,
)}
"""

    # ------------------------------------------------------------------
    # 5. GOOGLE ADS (google-ads.html)
    # ------------------------------------------------------------------
    google_ads_faqs = [
        ("Welches Budget benötige ich für Google Ads?", "Das hängt von Ihrer Branche, der Region und Ihren Zielen ab. Wir prüfen gemeinsam, welches Budget sinnvoll ist. Das Werbebudget wird separat direkt an Google bezahlt."),
        ("Wie schnell kann ich mit Anfragen rechnen?", "Erste Ergebnisse können rasch nach dem Kampagnenstart sichtbar werden. Wie viele passende Anfragen entstehen, hängt von Nachfrage, Wettbewerb und Ihrer Website ab. Eine bestimmte Anzahl können wir nicht garantieren."),
        ("Können Sie bestehende Google-Ads-Kampagnen prüfen?", "Ja. Wir analysieren bestehende Kampagnen und zeigen Ihnen konkret, wo Verbesserungsmöglichkeiten bestehen."),
        ("Kann ich die Ergebnisse selbst einsehen?", "Ja. Wir setzen auf nachvollziehbare Auswertungen und besprechen mit Ihnen, welche Ergebnisse gemessen werden können."),
        ("Wie lange dauert die Einrichtung?", "Das hängt von der Anzahl Kampagnen, der Website und der vorhandenen Messung ab. Den konkreten Zeitplan vereinbaren wir vor Projektbeginn."),
        ("Was kostet die Betreuung?", "Der Preis richtet sich nach dem vereinbarten Leistungsumfang. Wir unterscheiden klar zwischen dem Werbebudget für Google und den Kosten für unsere Arbeit."),
    ]
    google_ads_body = f"""
  <section class="hero-section" data-section="hero-google-ads">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">GOOGLE ADS AGENTUR · JE&amp;MI BUCHS AG</div>
          <h1 class="hero-title">Google Ads, die <span>Anfragen bringen.</span></h1>
          <p class="hero-lead">
            Mehr Sichtbarkeit ist gut. Neue Kunden sind besser. Wir erstellen und betreuen Google-Ads-Kampagnen, die auf konkrete Anfragen und messbare Ergebnisse ausgerichtet sind.
          </p>
          <div class="hero-actions">
            <a href="kontakt.html?thema=google-ads" class="btn-cta btn-cta-primary"><span>Erstgespräch vereinbaren</span>{SVG_ARROW}</a>
            <a href="#ablauf-google-ads" class="btn-cta btn-cta-outline"><span>So arbeiten wir</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">Suche &amp; Shopping</span>
            <span class="hero-badge-lbl">Suchanzeigen, Shopping &amp; Performance Max</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">Klare Messung</span>
            <span class="hero-badge-lbl">Persönlich · transparent · zielorientiert</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/projekt-dashboards.jpg" alt="Auswertung und Kennzahlen-Dashboard für Google-Ads-Kampagnen" width="1200" height="800" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div class="caption-kicker">Strategie · Messbarkeit · Transparenz</div>
          <div class="caption-title">Verständliche Auswertungen statt unübersichtlicher Zahlenflut</div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="fokus-google-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSER FOKUS</div>
        <h2 class="section-title">Was Sie von uns bekommen</h2>
      </div>
      <div class="grid-4" data-wp-grid="true" data-wp-cols="4">
{_render_cards_3([
    ("01", SVG_TARGET, "Strategie", "Kampagnen exakt passend zu Ihrem Unternehmen und Ihrer Region."),
    ("02", SVG_CHART, "Messbarkeit", "Anfragen und Kampagnenkosten jederzeit nachvollziehen."),
    ("03", SVG_SPARK, "Optimierung", "Regelmässige Prüfung und gezielte Verbesserung Ihrer Anzeigen."),
    ("04", SVG_SHIELD, "Transparenz", "Verständliche Auswertungen statt unübersichtlicher Zahlenflut."),
])}
      </div>
    </div>
  </section>

  <section data-section="herausforderungen-google-ads" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">KENNEN SIE DAS?</div>
        <h2 class="section-title">Werbebudget eingesetzt. Aber wo bleiben die Anfragen?</h2>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Relevanz", SVG_TARGET, "Viele Klicks, wenig Kunden", "Ihre Anzeigen werden angeklickt, aber es entstehen kaum konkrete Anfragen."),
    ("02 · Transparenz", SVG_CHART, "Keine klare Auswertung", "Sie wissen nicht, welche Anzeigen zu Anfragen führen und wofür Ihr Budget eingesetzt wird."),
    ("03 · Pflege", SVG_LAYOUT, "Kaum Optimierung", "Die Kampagnen laufen weiter, ohne dass Suchbegriffe, Anzeigen und Ergebnisse regelmässig geprüft werden."),
])}
      </div>
    </div>
  </section>

  <section data-section="leistungen-google-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSERE LEISTUNGEN</div>
        <h2 class="section-title">Was in unserer Google-Ads-Betreuung steckt.</h2>
        <p class="section-desc" data-wp-desc="true">
          Von der ersten Analyse bis zur laufenden Verbesserung begleiten wir Ihre Werbekampagnen.
        </p>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01", SVG_TARGET, "Google Suchanzeigen", "Wir erreichen Menschen, die bei Google gezielt nach Ihren Produkten oder Dienstleistungen suchen."),
    ("02", SVG_SHOP, "Google Shopping", "Für Onlineshops: Produkte mit Bild und Preis direkt in den Google-Suchergebnissen präsentieren."),
    ("03", SVG_SPARK, "Performance Max", "Wir prüfen, ob sich automatisierte Kampagnen über verschiedene Google-Kanäle für Ihre Ziele eignen."),
    ("04", SVG_LAYOUT, "Regionale Werbung", "Ihre Anzeigen werden gezielt auf die Regionen ausgerichtet, in denen Sie Kunden gewinnen möchten."),
    ("05", SVG_FILE, "Zielseiten", "Wir prüfen und optimieren die Seiten, auf denen Besucher nach dem Klick landen."),
    ("06", SVG_CHART, "Messung &amp; Auswertung", "Wir richten die Messung vereinbarter Aktionen ein und werten Kampagnen regelmässig aus."),
])}
      </div>

      <div class="content-card" style="margin-top:24px;">
        <div class="grid-2" style="align-items:center;">
          <div>
            <div class="section-kicker">DAS BEKOMMEN SIE</div>
            <h3 class="card-title-1" style="margin-top:6px;">Keine Werbung auf gut Glück.</h3>
            <p class="card-body-text">Wir verbinden Ihre Unternehmensziele mit einer durchdachten Kampagnenstruktur und einer nachvollziehbaren Auswertung.</p>
          </div>
          <div class="check-list" style="margin-top:0;">
{_render_checklist([
    "Analyse Ihrer Ausgangslage &amp; relevanter Suchbegriffe",
    "Kampagnenstruktur nach Angeboten und Regionen",
    "Erstellung überzeugender Anzeigentexte",
    "Einrichtung der Anfrage-Messung &amp; regelmässige Optimierung",
    "Verständliche Berichte mit konkreten Erkenntnissen",
], SVG_CHECK)}
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="ablauf-google-ads" id="ablauf-google-ads" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">ZUSAMMENARBEIT</div>
        <h2 class="section-title">So läuft Google Ads bei Je&amp;Mi ab.</h2>
        <p class="section-desc" data-wp-desc="true">
          Vier Schritte und ein gemeinsames Ziel: Ihr Werbebudget möglichst sinnvoll einsetzen.
        </p>
      </div>
      <div class="grid-4" data-wp-grid="true" data-wp-cols="4">
{_render_steps([
    ("Schritt 1", "Start", "Analyse", "Website, Angebot, Zielgruppe und bestehende Kampagnen prüfen. Ergebnis: Ausgangslage &amp; Empfehlung."),
    ("Schritt 2", "Aufbau", "Einrichtung", "Kampagnen erstellen, Suchbegriffe definieren und Messung einrichten. Ergebnis: Kampagnenstart."),
    ("Schritt 3", "Steuerung", "Optimierung", "Suchanfragen, Kosten und Ergebnisse laufend analysieren. Ergebnis: Gezielte Anpassungen."),
    ("Schritt 4", "Reporting", "Auswertung", "Verständliche Übersicht über Kennzahlen und nächste Schritte. Ergebnis: Transparenter Bericht."),
])}
      </div>
    </div>
  </section>

  <section data-section="vergleich-google-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">UNSER ANSATZ</div>
        <h2 class="section-title">Woran wir unsere Arbeit ausrichten.</h2>
      </div>
      <div class="compare-table-wrap">
        <table class="compare-table">
          <thead>
            <tr>
              <th>Bereich</th>
              <th>Nur Anzeigen schalten</th>
              <th>Je&amp;Mi Betreuung</th>
            </tr>
          </thead>
          <tbody>
            <tr><td data-label="Bereich"><strong>Ziel</strong></td><td data-label="Nur Anzeigen schalten">Klicks und Reichweite</td><td data-label="Je&amp;Mi Betreuung">Qualifizierte Anfragen</td></tr>
            <tr><td data-label="Bereich"><strong>Messung</strong></td><td data-label="Nur Anzeigen schalten">Besuche auf der Website</td><td data-label="Je&amp;Mi Betreuung">Vereinbarte Anfragen und Aktionen</td></tr>
            <tr><td data-label="Bereich"><strong>Optimierung</strong></td><td data-label="Nur Anzeigen schalten">Anzeigen laufen lassen</td><td data-label="Je&amp;Mi Betreuung">Regelmässig prüfen und anpassen</td></tr>
            <tr><td data-label="Bereich"><strong>Auswertung</strong></td><td data-label="Nur Anzeigen schalten">Klickzahlen</td><td data-label="Je&amp;Mi Betreuung">Kosten und Anfrageentwicklung</td></tr>
            <tr><td data-label="Bereich"><strong>Zusammenarbeit</strong></td><td data-label="Nur Anzeigen schalten">Wenig Austausch</td><td data-label="Je&amp;Mi Betreuung">Persönliche Abstimmung</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <section data-section="passt-google-ads" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">FÜR WEN EIGNET SICH GOOGLE ADS?</div>
        <h2 class="section-title">Passt Google Ads zu Ihrem Unternehmen?</h2>
      </div>
      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge">Gute Passung</span></div>
            <h3 class="card-title-1">Besonders interessant, wenn Sie …</h3>
            <div class="check-list">
{_render_checklist([
    "gezielt neue Kunden gewinnen möchten",
    "Produkte oder Dienstleistungen mit bestehender Nachfrage anbieten",
    "Ihr Werbebudget klar nachvollziehen möchten",
    "eine Website mit klaren Kontaktmöglichkeiten haben",
    "bereit sind, Kampagnen laufend zu verbessern",
], SVG_CHECK)}
            </div>
          </div>
        </div>
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row"><span class="meta-badge meta-badge-terracotta">Ehrlicher Check</span></div>
            <h3 class="card-title-1">Wann wir zuerst genauer hinschauen</h3>
            <div class="check-list">
{_render_checklist([
    "Wenn Ihr Angebot noch nicht klar definiert ist",
    "Wenn Ihre Website wichtige Informationen vermissen lässt",
    "Wenn Sie sofort garantierte Anfragen erwarten",
    "Wenn Ihr Werbebudget sehr begrenzt ist",
    "Wenn noch keine Anfragebearbeitung organisiert ist",
], SVG_CHECK)}
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="faq-google-ads" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">HÄUFIGE FRAGEN</div>
        <h2 class="section-title">Fragen zu Google Ads</h2>
      </div>
      <div class="faq-list" data-wp-grid="true" data-wp-cols="1">
{_render_faqs(google_ads_faqs, SVG_CHEVRON)}
      </div>
    </div>
  </section>
{_render_crosslinks([
    ("Online überzeugen", "Webdesign", "Eine verständliche und benutzerfreundliche Website unterstützt die Gewinnung neuer Anfragen.", "webdesign.html"),
    ("Sichtbarkeit aufbauen", "Social Media &amp; ACP", "Erreichen Sie Ihre Zielgruppe auch regelmässig über soziale Netzwerke.", "social-media.html"),
    ("Paid Social", "Social Ads", "Ergänzen Sie Suchanzeigen mit gezielten Kampagnen auf Meta und LinkedIn.", "social-ads.html"),
], SVG_ARROW, bg="var(--bg-soft)")}
{_render_cta_band(
    "JETZT KONTAKT AUFNEHMEN",
    "Bereit für Google Ads mit klarem Ziel?",
    "Wir schauen uns Ihre Ausgangslage an und besprechen, wie Sie Google Ads für Ihr Unternehmen sinnvoll einsetzen können. Persönlich, verständlich und ohne Umwege.",
    "kontakt.html?thema=google-ads",
    "Erstgespräch vereinbaren",
    BOOKING_URL,
    SVG_ARROW,
    SVG_CALENDAR,
    bullets=[
        "Ihre Ziele und Zielgruppe",
        "Ihre aktuelle Website",
        "Mögliche Google-Ads-Kampagnen",
        "Budget und Zusammenarbeit",
        "Die nächsten sinnvollen Schritte",
    ],
    check_svg=SVG_CHECK,
)}
"""

    # ------------------------------------------------------------------
    # 6. CHATGPT BUSINESS HUB (chatgpt-business-hub.html)
    # ------------------------------------------------------------------
    chatgpt_body = f"""
  <section class="hero-section" data-section="hero-chatgpt">
    <div class="container hero-grid">
      <div class="hero-col-left">
        <div>
          <div class="section-kicker">CHATGPT BUSINESS HUB · JE&amp;MI THINKING CREATION</div>
          <h1 class="hero-title">Ihr Unternehmensprofil in ChatGPT <span>einrichten und aktuell halten.</span></h1>
          <p class="hero-lead">
            Im ChatGPT Business Hub können Sie Ihr Unternehmensprofil übernehmen und Website, Kontaktdaten und Angebot pflegen. Nach der Verifizierung sehen Sie verfügbare Statistiken zu Erwähnungen und Website-Klicks ein.
          </p>
          <div class="hero-actions">
            <a href="downloads/jemi-chatgpt-business-hub-workbook.pdf" target="_blank" rel="noopener" class="btn-cta btn-cta-primary">{SVG_FILE}<span>Workbook herunterladen (PDF)</span></a>
            <a href="kontakt.html?thema=chatgpt" class="btn-cta btn-cta-outline"><span>Gemeinsam einrichten (CHF 130.—)</span></a>
          </div>
        </div>
        <div class="hero-badges">
          <div class="hero-badge-card">
            <span class="hero-badge-val">60 Minuten</span>
            <span class="hero-badge-lbl">Zeitaufwand für die Ersteinrichtung</span>
          </div>
          <div class="hero-badge-card">
            <span class="hero-badge-val">7 Seiten PDF</span>
            <span class="hero-badge-lbl">Gratis-Workbook mit Prompt &amp; Checkliste</span>
          </div>
        </div>
      </div>
      <div class="hero-media-card">
        <img src="images/jenny-flipchart-buehne.jpg" alt="Jenny Ettle erklärt den ChatGPT Business Hub für Schweizer KMU" width="1080" height="810" fetchpriority="high" decoding="async">
        <div class="hero-media-caption">
          <div class="caption-kicker">KI-Sichtbarkeit · Verifiziert</div>
          <div class="caption-title">Halten Sie Zugänge und Profildaten bereit. Die DNS-Prüfung erfolgt danach.</div>
        </div>
      </div>
    </div>
  </section>

  <section data-section="chatgpt-wege" style="background-color:var(--bg-page);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">ZWEI WEGE ZUR EINRICHTUNG</div>
        <h2 class="section-title">Selbst einrichten oder gemeinsam mit Je&amp;Mi</h2>
        <p class="section-desc" data-wp-desc="true">
          Rechnen Sie für die Einrichtung mit rund 60 Minuten. Die DNS-Prüfung und Freigabe können danach weitere Zeit in Anspruch nehmen.
        </p>
      </div>
      <div class="grid-2" data-wp-grid="true" data-wp-cols="2">
        <div class="content-card" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge">Selbst einrichten</span>
              <span class="icon-box">{SVG_FILE}</span>
            </div>
            <h3 class="card-title-1">Mit Workbook</h3>
            <div class="price-card-val">Kostenlos</div>
            <p class="card-body-text">
              Das Je&amp;Mi-Workbook führt Sie Schritt für Schritt durch die Profildaten, den Beschreibungstext und die Verifizierung.
            </p>
            <div class="check-list">
{_render_checklist([
    "7 Seiten übersichtlich als PDF",
    "Inklusive fertigem Prompt für Ihren Beschreibungstext",
    "Strukturierte Arbeitsfelder für alle Profildaten",
    "Abschlusscheckliste für die Verifizierung",
], SVG_CHECK)}
            </div>
          </div>
          <a href="downloads/jemi-chatgpt-business-hub-workbook.pdf" target="_blank" rel="noopener" class="btn-cta btn-cta-outline btn-sm" style="width:100%;">{SVG_FILE}<span>Workbook herunterladen</span></a>
        </div>

        <div class="content-card card-accent-top" data-wp-item="true">
          <div>
            <div class="card-badge-row">
              <span class="meta-badge meta-badge-amber">Gemeinsam einrichten</span>
              <span class="icon-box">{SVG_USERS}</span>
            </div>
            <h3 class="card-title-1">Durch Je&amp;Mi</h3>
            <div class="price-card-val">CHF 130.—</div>
            <p class="card-body-text">
              In einem persönlichen Call richten wir die ersten Schritte für Ihr Unternehmensprofil gemeinsam ein.
            </p>
            <div class="check-list">
{_render_checklist([
    "Persönliche Einrichtung im gemeinsamen Call",
    "Wir übernehmen anschliessend den DNS-Eintrag",
    "Wir behalten den Freigabestatus für Sie im Blick",
    "Persönliche Identitätsprüfung direkt im Call erledigt",
], SVG_CHECK)}
            </div>
          </div>
          <a href="kontakt.html?thema=chatgpt" class="btn-cta btn-cta-primary btn-sm" style="width:100%;"><span>Einrichtungs-Call buchen</span>{SVG_ARROW}</a>
        </div>
      </div>
    </div>
  </section>

  <section data-section="chatgpt-ablauf" style="background-color:var(--bg-soft);border-top:1px solid var(--border-subtle);border-bottom:1px solid var(--border-subtle);">
    <div class="container">
      <div class="section-head">
        <div class="section-kicker">SO BEREITEN SIE SICH VOR</div>
        <h2 class="section-title">In drei klaren Schritten zum verifizierten Profil</h2>
      </div>
      <div class="grid-3" data-wp-grid="true" data-wp-cols="3">
{_render_cards_3([
    ("01 · Vorbereitung", SVG_FILE, "Zugänge &amp; Profildaten", "Halten Sie Website-Adresse, Kontaktdaten, Angebotsbeschreibung und Ihren Domain-Zugang bereit."),
    ("02 · Prüfung", SVG_SHIELD, "Identitäts- &amp; DNS-Prüfung", "Nach der persönlichen Identitätsprüfung wird die Inhaberschaft Ihrer Domain per DNS bestätigt."),
    ("03 · Auswertung", SVG_CHART, "Erwähnungen &amp; Klicks", "Nach der Freigabe sehen Sie im Business Hub verfügbare Statistiken zu Erwähnungen und Website-Klicks."),
])}
      </div>
      <div style="margin-top:28px;display:flex;justify-content:center;">
        <a href="https://chatgpt.com/business-hub" target="_blank" rel="noopener" class="btn-cta btn-cta-outline">
          <span>Direkt zum ChatGPT Business Hub</span>{SVG_ARROW}
        </a>
      </div>
    </div>
  </section>
{_render_crosslinks([
    ("Webauftritt", "Webdesign &amp; Redesign", "Eine klar strukturierte Website hilft sowohl Google als auch modernen KI-Suchen.", "webdesign.html"),
    ("Sichtbarkeit", "Google Ads", "Zusätzliche Reichweite für Angebote mit aktiver Nachfrage in Ihrer Region.", "google-ads.html"),
    ("Social Media", "Social Media &amp; ACP", "Aus echten Alltagsgeschichten entstehen regelmässige Beiträge und Reels.", "social-media.html"),
], SVG_ARROW, bg="var(--bg-page)")}
{_render_cta_band(
    "PERSÖNLICHE UNTERSTÜTZUNG",
    "Sollen wir Ihr Profil gemeinsam einrichten?",
    "Buchen Sie Ihren Einrichtungs-Call (CHF 130.—) oder laden Sie zuerst das kostenlose 7-Seiten-Workbook herunter.",
    "kontakt.html?thema=chatgpt",
    "Einrichtung anfragen",
    BOOKING_URL,
    SVG_ARROW,
    SVG_CALENDAR,
)}
"""

    return [
        (
            "webdesign.html",
            "Webdesign & Redesign · Je&Mi thinking creation · Buchs AG",
            "Professionelles Webdesign von Je&Mi thinking creation in Buchs AG: Konzept, Texte, individuelles Design, mobile Optimierung, SEO-Grundlagen und persönliche Betreuung.",
            "webdesign",
            webdesign_body,
        ),
        (
            "webshop.html",
            "Webshop & E-Commerce · TWINT, B2C & B2B · Je&Mi Buchs AG",
            "Professionelle Webshops von Je&Mi thinking creation: TWINT, Kreditkarten, einfache Produktverwaltung, mobile Verkaufsoptimierung, B2B & B2C und laufende Betreuung.",
            "webshop",
            webshop_body,
        ),
        (
            "social-media.html",
            "Social Media & Authentic Content Pilot (ACP) · Je&Mi Buchs AG",
            "Social Media mit dem Authentic Content Pilot (ACP) und Je&Mi thinking creation: Selbst nutzen ab CHF 269.—/Mt. oder persönlich betreut für LinkedIn, Instagram, Facebook und Google.",
            "social-media",
            social_media_body,
        ),
        (
            "social-ads.html",
            "Social Media Ads · Kunden- & Mitarbeitergewinnung · Je&Mi Buchs AG",
            "Meta- und LinkedIn-Anzeigen von Je&Mi thinking creation: Kundengewinnung, Social Recruiting, Anzeigenvideos, Smartphone-Formulare und transparente Auswertung.",
            "social-ads",
            social_ads_body,
        ),
        (
            "google-ads.html",
            "Google Ads Agentur · Suche, Shopping & Performance Max · Je&Mi Buchs AG",
            "Google Ads von Je&Mi thinking creation: Suchanzeigen, Google Shopping, regionale Kampagnen, Zielseiten-Prüfung und transparente Anfrage-Messung.",
            "google-ads",
            google_ads_body,
        ),
        (
            "chatgpt-business-hub.html",
            "ChatGPT Business Hub · Einrichtung & Workbook · Je&Mi Buchs AG",
            "Unternehmensprofil im ChatGPT Business Hub einrichten: Gratis-Workbook (7 Seiten PDF) oder persönliche Einrichtung inkl. DNS-Prüfung durch Je&Mi für CHF 130.—.",
            "chatgpt-business-hub",
            chatgpt_body,
        ),
    ]
