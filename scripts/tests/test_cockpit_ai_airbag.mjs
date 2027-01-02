import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const rawTemplate = fs.readFileSync('/home/brainuser/workspaces/mxs-embed/templates/cockpit-script-template.js', 'utf8');

function makeSandbox(opts = {}) {
  const cssClasses = opts.cssClasses || [
    '.section-wrap', '.section-surface', '.section-inner', '.section-header',
    '.section-kicker', '.section-title', '.section-desc', '.pillar-cards',
    '.her-card', '.card-title', '.btn-cta', '.top-bar', '.footer',
    '.hero-wrap', '.split-grid', '.split-col-card', '.partner-grid',
    '.foerder-grid', '.testimonials-grid', '.check-grid', '.cta-banner-box'
  ];
  const mediaRule = {
    cssRules: cssClasses.map(c => ({ selectorText: c }))
  };
  const docMock = {
    body: {
      querySelectorAll: () => []
    },
    styleSheets: opts.crossOriginError
      ? [{ get cssRules() { throw new Error('SecurityError: blocked cross-origin'); } }]
      : [{ cssRules: [mediaRule] }],
    querySelectorAll: (sel) => {
      if (sel === 'img[src]') {
        return [{ getAttribute: () => 'images/existing-hero.png?v=1' }];
      }
      if (sel === 'style') return [];
      return [];
    },
    getElementById: () => null,
  };
  const elementsById = {
    'acp-widget-viewport': {
      contentDocument: docMock,
      contentWindow: { document: docMock },
      addEventListener: () => {},
      removeEventListener: () => {},
      getAttribute: () => 'index.html'
    }
  };
  const sandbox = {
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    AbortController,
    ACP_BILDER: opts.bilder !== undefined ? opts.bilder : [
      { rel_path: 'images/her11-logo-master-fresch-mint-letzte.png', filename: 'her11-logo-master-fresch-mint-letzte.png' },
      { rel_path: 'images/partnerschaft-vor-modernem-buero.png', filename: 'partnerschaft-vor-modernem-buero.png' }
    ],
    ACP_STELLEN: [],
    ACP_CLIENT_PROFILE: { company_name: 'HER11', industry_label: 'Frauenfussball Schweiz' },
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: async () => ({ ok: true, json: async () => ({}) }),
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    location: { protocol: 'https:', search: '', hostname: 'vorschau.fastsite.ch', pathname: '/her11/cockpit' },
    window: {
      prompt: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      getAttribute: () => 'index.html',
      location: { protocol: 'https:', search: '', hostname: 'vorschau.fastsite.ch', pathname: '/her11/cockpit' },
      localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    },
    document: {
      readyState: 'complete',
      addEventListener: () => {},
      querySelectorAll: () => [],
      querySelector: () => null,
      body: { classList: { add: () => {}, remove: () => {}, toggle: () => {} } },
      getElementById: (id) => elementsById[id] || null,
      createElement: (tag) => ({
        tagName: tag.toUpperCase(),
        style: {},
        children: [],
        textContent: '',
        innerHTML: '',
        appendChild(ch) { this.children.push(ch); return ch; },
        addEventListener() {}
      })
    }
  };
  sandbox.window.document = sandbox.document;
  const bilderArr = sandbox.ACP_BILDER;
  const compiled = rawTemplate
    .replace(/\/\*\s*__BILDER_JSON__\s*\*\//g, JSON.stringify(bilderArr))
    .replace(/\/\*\s*__CLIENT_PROFILE_JSON__\s*\*\//g, JSON.stringify(sandbox.ACP_CLIENT_PROFILE))
    .replace(/\/\*\s*__[A-Z0-9_]+__\s*\*\//g, 'null');
  vm.createContext(sandbox);
  vm.runInContext(compiled, sandbox);
  return sandbox;
}

// 1. Jenny's Claude failure (leading <style>, <header>, logos/partner-1.svg, .partnerschaften__grid)
{
  const sb = makeSandbox();
  const claudeBad = `<style>.partnerschaften__grid { display: grid; }</style>
<section data-section="partnerschaften" class="partnerschaften" id="partnerschaften">
  <div class="partnerschaften__inner">
    <header class="partnerschaften__header">
      <h2>Unsere Partnerschaften</h2>
    </header>
    <ul class="partnerschaften__grid">
      <li class="partner-card"><img src="logos/partner-1.svg" alt="P1"></li>
    </ul>
  </div>
</section>`;
  const res = sb.acpNormalizeAndValidateSection(claudeBad, 'partnerschaften', { mode: 'new' });
  assert.equal(res.ok, false);
  assert.ok(res.issues.length >= 4, `Expected >= 4 issues, got ${res.issues.length}: ${JSON.stringify(res.issues)}`);
  const joined = res.issues.join(' | ');
  assert.match(joined, /<style>/);
  assert.match(joined, /<header>/);
  assert.match(joined, /logos\/partner-1\.svg/);
  assert.match(joined, /data-slot/);
  assert.match(joined, /partnerschaften__inner|partnerschaften__grid|partner-card/);

  const prompt = sb.acpBuildAirbagCorrectionPrompt(res);
  assert.match(prompt, /images\/her11-logo-master-fresch-mint-letzte\.png/);
  assert.match(prompt, /data-acp-image-placeholder="true"/);
  assert.match(prompt, /\.section-wrap|\.pillar-cards|\.her-card/);
}

// 2. Clean HER11 section passes with zero false positives
{
  const sb = makeSandbox();
  const goodHtml = `<section class="section-wrap section-surface" id="partnerschaften" data-section="partnerschaften">
  <div class="section-inner">
    <div class="section-header">
      <span class="section-kicker">PARTNER</span>
      <h2 class="section-title">UNSERE PARTNERSCHAFTEN</h2>
    </div>
    <div class="pillar-cards">
      <article class="her-card">
        <div data-acp-image-placeholder="true" data-slot="mm_partner_logo_1">Bildplatzhalter</div>
        <h3 class="card-title">Partner 1</h3>
      </article>
    </div>
  </div>
</section>`;
  const res = sb.acpNormalizeAndValidateSection(goodHtml, 'partnerschaften', { mode: 'new' });
  assert.equal(res.ok, true, `Expected clean section to pass, got: ${JSON.stringify(res)}`);
}

// 3. Inline & draft modes allow existing HTML without false-positive CSS/media locks
{
  const sb = makeSandbox();
  const legacyHtml = `<section class="legacy-box" data-section="legacy"><img src="images/old-missing.png" alt="Old"><p>Neuer Text</p></section>`;
  assert.equal(sb.acpNormalizeAndValidateSection(legacyHtml, 'legacy', { mode: 'inline' }).ok, true);
  assert.equal(sb.acpNormalizeAndValidateSection(legacyHtml, 'legacy', { mode: 'draft' }).ok, true);
}

// 4. Multi-section validator (new-page) catches nested header + bad image
{
  const sb = makeSandbox();
  const badPage = `<section class="section-wrap" data-section="intro"><header class="x__h">Hi</header><img src="https://picsum.photos/200" alt="X"></section>`;
  const res = sb.acpNormalizeAndValidateMultiSections(badPage, 'neue-seite');
  assert.equal(res.ok, false);
  assert.ok(res.issues.some(i => i.includes('<header>')));
  assert.ok(res.issues.some(i => i.includes('picsum.photos')));
}

// 5. Small SVG icon with large viewBox="0 0 512 512" passes; large SVG without placeholder fails
{
  const sb = makeSandbox();
  const smallIcon = `<section class="section-wrap" data-section="p"><div class="section-inner"><svg width="24" height="24" viewBox="0 0 512 512"><path d="M0 0"/></svg></div></section>`;
  assert.equal(sb.acpNormalizeAndValidateSection(smallIcon, 'p', { mode: 'new' }).ok, true);

  const bigSvg = `<section class="section-wrap" data-section="p"><div class="section-inner"><svg width="320" height="240" viewBox="0 0 320 240"><rect width="320" height="240"/></svg></div></section>`;
  const resBig = sb.acpNormalizeAndValidateSection(bigSvg, 'p', { mode: 'new' });
  assert.equal(resBig.ok, false);
  assert.equal(resBig.code, 'NON_EDITABLE_MEDIA');

  const stoererSvg = `<section class="section-wrap" data-section="p"><div class="section-inner"><a href="#p" class="wp-stoerer" id="wpHeroStoerer" data-wp-stoerer="seal" data-wp-stoerer-active="false"><svg class="wp-stoerer-seal-ring" viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="56"/></svg></a></div></section>`;
  assert.equal(sb.acpNormalizeAndValidateSection(stoererSvg, 'p', { mode: 'new' }).ok, true);

  const plain120Vb = `<section class="section-wrap" data-section="p"><div class="section-inner"><svg viewBox="0 0 120 120" fill="none" aria-hidden="true"><circle cx="60" cy="60" r="56"/></svg></div></section>`;
  const resPlain120 = sb.acpNormalizeAndValidateSection(plain120Vb, 'p', { mode: 'new' });
  assert.equal(resPlain120.ok, false);
  assert.equal(resPlain120.code, 'NON_EDITABLE_MEDIA');

  const spoofStoerer = `<section class="section-wrap" data-section="p"><div class="section-inner"><svg class="wp-stoerer-seal-ring" aria-hidden="true" width="300" height="200" viewBox="0 0 300 200"><rect width="300" height="200"/></svg></div></section>`;
  const resSpoof = sb.acpNormalizeAndValidateSection(spoofStoerer, 'p', { mode: 'new' });
  assert.equal(resSpoof.ok, false);
  assert.equal(resSpoof.code, 'NON_EDITABLE_MEDIA');
}

// 6. Cross-origin SecurityError degrades fail-safe (available: false, no CSS false positives)
{
  const sb = makeSandbox({ crossOriginError: true });
  const def = sb.acpExtractDefinedCssClassesFromIframe();
  assert.equal(def.available, false);
  const customStyled = `<section class="custom-a" data-section="c"><div class="custom-b"><p>Text</p></div></section>`;
  assert.equal(sb.acpNormalizeAndValidateSection(customStyled, 'c', { mode: 'new' }).ok, true);
}

// 7. Website-Contract helpers (acpGetKnownSitePages, acpGetKnownContactLinks, all prompts + 1-arg compat)
{
  const anchorsList = [
    { getAttribute: () => 'index.html' },
    { getAttribute: () => 'mach-mit.html' },
    { getAttribute: () => 'stellen/job.html?ref=1#top' },
    { getAttribute: () => 'mailto:info@her11.ch' },
    { getAttribute: () => 'tel:+41441234567' },
    { getAttribute: () => 'mailto:info@beispiel.ch' }, // dummy filtered
  ];
  const copied = [];
  const sb = makeSandbox();
  sb.ACP_STELLEN = [
    { id: 'index', datei: 'index.html' },
    { id: 'kontakt', datei: 'kontakt.html' },
    { id: 'cockpit', datei: 'cockpit.html' },
  ];
  sb.navigator.clipboard.writeText = async (txt) => { copied.push(txt); return undefined; };
  const vp = sb.document.getElementById('acp-widget-viewport');
  vp.contentDocument.querySelectorAll = (sel) => {
    if (sel === 'img[src]') return [{ getAttribute: () => 'images/existing-hero.png?v=1' }];
    if (sel.indexOf('mailto:') !== -1) return anchorsList.filter(a => /^(?:mailto:|tel:)/i.test(a.getAttribute()));
    if (sel === 'a[href]') return anchorsList;
    if (sel === 'style') return [];
    return [];
  };
  vp.contentDocument.body.querySelectorAll = (sel) => {
    if (sel === '[class]') return [{ getAttribute: () => 'section-wrap section-inner her-card' }];
    return [];
  };

  const pages = sb.acpGetKnownSitePages();
  assert.equal(pages.hasPool, true);
  assert.ok(pages.list.includes('index.html'));
  assert.ok(pages.list.includes('kontakt.html'));
  assert.ok(pages.list.includes('mach-mit.html'));
  assert.ok(!pages.list.includes('cockpit.html'));
  assert.equal(pages.knownMap['stellen/job.html'], true);

  const contacts = sb.acpGetKnownContactLinks();
  assert.ok(contacts.includes('mailto:info@her11.ch'));
  assert.ok(contacts.includes('tel:+41441234567'));
  assert.ok(!contacts.includes('mailto:info@beispiel.ch'));

  const contract = sb.acpBuildWebsiteContractBlock({ activeFile: 'stellen/job.html', newPageSlug: 'angebot' });
  assert.ok(contract.includes('stellen/job.html') && contract.includes('../'));
  assert.ok(contract.includes('angebot.html'));
  assert.ok(contract.includes('mailto:info@her11.ch'));
  assert.ok(contract.includes('images/her11-logo-master-fresch-mint-letzte.png'));

  // 1-arg backwards compatibility + new-page mode/slug on server-400 validation obj
  const srvObj = sb.acpBuildServerAirbagValidationObj(
    { airbag_code: 'BROKEN_OR_FAKE_LINK', airbag_issues: ['Link existiert nicht'] },
    'Link existiert nicht',
    { mode: 'new-page', newPageSlug: 'angebot' }
  );
  const fixPrompt = sb.acpBuildAirbagCorrectionPrompt(srvObj);
  assert.ok(fixPrompt.includes('ACHTUNG: Der FastSite-Airbag'));
  assert.ok(fixPrompt.includes('angebot.html'));
  assert.ok(fixPrompt.includes('mailto:info@her11.ch'));
  assert.ok(fixPrompt.includes('<section data-section="..." id="...">...</section>-Bloecke'));
}

// 8. Links, dead/external forms, mixed CSS classes, inline grid, normalized external media, Swiss lang & new-page feedback slug
{
  const sb = makeSandbox();
  sb.ACP_STELLEN = [{ id: 'index', datei: 'index.html' }, { id: 'kontakt', datei: 'kontakt.html' }];

  // Mixed CSS classes with knownLayoutCount > 0 still rejected when >= 2 unknown classes
  const mixedCss = `<section class="section-wrap" data-section="x"><div class="erfunden__grid"><div class="erfunden__card"><p>Text</p></div></div></section>`;
  const rCss = sb.acpNormalizeAndValidateSection(mixedCss, 'x', { mode: 'replace' });
  assert.equal(rCss.ok, false);
  assert.equal(rCss.code, 'UNKNOWN_CSS_CLASSES');

  // Fake link vs anchor vs subfolder vs .pdf vs real sponsor vs JS href="#"
  for (const badLinkHtml of [
    '<section class="section-wrap" data-section="x"><a href="leistungen.html">404</a></section>',
    '<section class="section-wrap" data-section="x"><a href="/kontakt.html">Slash</a></section>',
    '<section class="section-wrap" data-section="x"><a href="https://beispiel.ch">Fake</a></section>',
    '<section class="section-wrap" data-section="x"><a href="mailto:info@beispiel.ch">Mail</a></section>',
    '<section class="section-wrap" data-section="x"><a href="#">Empty</a></section>',
  ]) {
    const r = sb.acpNormalizeAndValidateSection(badLinkHtml, 'x', { mode: 'replace' });
    assert.equal(r.ok, false, `Expected reject for ${badLinkHtml}`);
    assert.equal(r.code, 'BROKEN_OR_FAKE_LINK', `Got ${r.code} for ${badLinkHtml}`);
  }

  for (const okLinkHtml of [
    '<section class="section-wrap" data-section="x"><a href="#beispiel-team-detail">Anchor</a></section>',
    '<section class="section-wrap" data-section="x"><a href="stellen/job.html">Subfolder</a></section>',
    '<section class="section-wrap" data-section="x"><a href="downloads/flyer.pdf">PDF</a></section>',
    '<section class="section-wrap" data-section="x"><a href="https://echter-sponsor.ch">Partner</a></section>',
    '<section class="section-wrap" data-section="x"><a href="#" data-bs-toggle="modal">Toggle</a></section>',
  ]) {
    const r = sb.acpNormalizeAndValidateSection(okLinkHtml, 'x', { mode: 'replace' });
    assert.equal(r.ok, true, `Expected pass for ${okLinkHtml}, got ${JSON.stringify(r)}`);
  }

  // Dead & external forms
  for (const badForm of [
    '<section class="section-wrap" data-section="x"><form><input type="text"></form></section>',
    '<section class="section-wrap" data-section="x"><form action="mail.php"></form></section>',
    '<section class="section-wrap" data-section="x"><form action="https://evil.com/steal"></form></section>',
  ]) {
    const r = sb.acpNormalizeAndValidateSection(badForm, 'x', { mode: 'replace' });
    assert.equal(r.ok, false);
    assert.equal(r.code, 'DEAD_FORM');
  }

  // Normalized external / protocol-relative media across srcset, poster, image, css url()
  for (const badImg of [
    '<section class="section-wrap" data-section="x"><img src="HTTPS://EVIL.COM/x.png" data-slot="s1" alt="x"></section>',
    '<section class="section-wrap" data-section="x"><img src="https&#58;//evil.com/x.png" data-slot="s1" alt="x"></section>',
    '<section class="section-wrap" data-section="x"><img src="//tracker.example.com/px.png" data-slot="s1" alt="x"></section>',
    '<section class="section-wrap" data-section="x"><img src="images/existing-hero.png" srcset="images/existing-hero.png 1x, https://evil.com/2x.png 2x" data-slot="s1" alt="x"></section>',
    '<section class="section-wrap" data-section="x"><video poster="https://evil.com/p.jpg"></video></section>',
    '<section class="section-wrap" data-section="x"><svg><image href="https://evil.com/i.png"/></svg></section>',
    '<section class="section-wrap" data-section="x"><div style="background-image:url(https://evil.com/bg.png)">Hi</div></section>',
  ]) {
    const r = sb.acpNormalizeAndValidateSection(badImg, 'x', { mode: 'replace' });
    assert.equal(r.ok, false, `Expected media reject for ${badImg}`);
    assert.equal(r.code, 'BROKEN_OR_FAKE_IMAGE', `Got ${r.code} for ${badImg}`);
  }

  // INLINE_FIXED_GRID rejected on replace (including .service-cards!), preserved on inline/draft
  const gridCardHtml = '<section class="section-wrap" data-section="x"><div class="pillar-cards" style="display:grid; grid-template-columns:repeat(3,1fr)"><p>Card</p></div></section>';
  const rGridRep = sb.acpNormalizeAndValidateSection(gridCardHtml, 'x', { mode: 'replace' });
  assert.equal(rGridRep.ok, false);
  assert.equal(rGridRep.code, 'INLINE_FIXED_GRID');
  assert.equal(sb.acpNormalizeAndValidateSection(gridCardHtml, 'x', { mode: 'inline' }).ok, true);
  assert.equal(sb.acpNormalizeAndValidateSection(gridCardHtml, 'x', { mode: 'draft' }).ok, true);

  // SWISS_LANG_VIOLATION (entities, raw, inline mode) vs CHF 1'400.&mdash; + comment + 5 > 3 attr
  for (const badLang of [
    '<section class="section-wrap" data-section="x"><p>Gro\u00dfe Auswahl</p></section>',
    '<section class="section-wrap" data-section="x"><p>Gro&szlig;e Auswahl</p></section>',
    '<section class="section-wrap" data-section="x"><p>Text \u2014 lang</p></section>',
    '<section class="section-wrap" data-section="x"><p>Text &mdash; lang</p></section>',
  ]) {
    assert.equal(sb.acpNormalizeAndValidateSection(badLang, 'x', { mode: 'inline' }).code, 'SWISS_LANG_VIOLATION');
  }
  const okPrice = '<section class="section-wrap" data-section="x"><!-- intern \u2014 \u00df --><div title="5 > 3"><p>Preis CHF 1\'400.&mdash; netto</p></div></section>';
  assert.equal(sb.acpNormalizeAndValidateSection(okPrice, 'x', { mode: 'replace' }).ok, true);

  // New-page self-link & dynamic slug feedback
  const npSelf = '<section class="section-wrap" data-section="intro"><a href="angebot.html#preise">Preise</a></section>';
  assert.equal(sb.acpNormalizeAndValidateMultiSections(npSelf, 'angebot').ok, true);
  assert.equal(sb.acpNormalizeAndValidateMultiSections(npSelf, 'anderer-slug').ok, false);
}

// 9. End-to-end prompt builders & acpUpdateNewPageCodeFeedback dynamic slug
{
  const copied = [];
  const feedbackEl = { style: {}, textContent: '' };
  const statusEl = { style: {}, innerHTML: '', children: [], appendChild(c) { this.children.push(c); return c; } };
  const titleEl = { value: 'Mein Angebot' };
  const slugEl = { value: 'angebot' };
  const codeEl = { value: '<section class="section-wrap" data-section="angebot"><a href="angebot.html#preise">Preise</a></section>' };
  const sb = makeSandbox();
  sb.ACP_STELLEN = [{ id: 'index', datei: 'index.html' }, { id: 'kontakt', datei: 'kontakt.html' }];
  sb.navigator.clipboard.writeText = async (t) => { copied.push(t); };
  const extraIds = {
    'acp-np-title': titleEl,
    'acp-np-slug': slugEl,
    'acp-np-sections-code': codeEl,
    'acp-np-code-feedback': feedbackEl,
    'acp-np-airbag-status': statusEl,
    'acp-new-sec-topic': { value: 'Partner' },
    'acp-new-sec-after': { value: 'hero' },
  };
  const origGetById = sb.document.getElementById;
  sb.document.getElementById = (id) => extraIds[id] || origGetById(id);
  sb.document.body.querySelectorAll = () => [];
  const vp = origGetById('acp-widget-viewport');
  vp.contentDocument.querySelectorAll = (sel) => {
    if (sel === 'img[src]') return [{ getAttribute: () => 'images/existing-hero.png?v=1' }];
    if (sel.indexOf('mailto:') !== -1) return [{ getAttribute: () => 'mailto:info@her11.ch' }];
    if (sel === 'a[href]') return [{ getAttribute: () => 'index.html' }, { getAttribute: () => 'kontakt.html' }];
    if (sel === 'section') return [{ id: 'hero', getAttribute: () => 'hero', outerHTML: '<section id="hero" data-section="hero"><h2 class="section-title">Hero</h2></section>' }];
    return [];
  };
  vp.contentDocument.getElementById = () => null;
  vp.contentDocument.querySelector = () => null;
  vp.contentDocument.body.querySelectorAll = () => [{ getAttribute: () => 'section-wrap section-inner' }];

  // Prompt 1: acpBuildSectionCoachPrompt
  sb.acpScannedSections = [{ id: 'hero', title: 'Hero', outerHTML: '<section id="hero" data-section="hero">Hero</section>' }];
  const p1 = sb.acpBuildSectionCoachPrompt('hero');
  assert.ok(p1.includes('kontakt.html') && p1.includes('mailto:info@her11.ch'), 'Prompt 1 missing website contract');

  // Prompt 2: acpCopyGeneratedNewSectionPrompt & Prompt 3: acpCopyNewPageCoachPrompt
  sb.acpCopyGeneratedNewSectionPrompt();
  sb.acpCopyNewPageCoachPrompt();
  assert.equal(copied.length, 2);
  assert.ok(copied[0].includes('kontakt.html') && copied[0].includes('mailto:info@her11.ch'), 'Prompt 2 missing website contract');
  assert.ok(copied[1].includes('angebot.html') && copied[1].includes('mailto:info@her11.ch'), 'Prompt 3 missing website contract');

  // Dynamic slug in acpUpdateNewPageCodeFeedback & live refresh on slug change
  sb.acpUpdateNewPageCodeFeedback();
  assert.equal(feedbackEl.style.color, '#10b981', `Expected valid self-link feedback, got ${feedbackEl.textContent}`);
  sb.acpSwitchNewPageMode('ai');
  slugEl.value = 'anderes-ziel';
  sb.acpOnNewPageSlugInput();
  assert.equal(feedbackEl.style.color, '#ef4444', 'Expected stale self-link to reject after slug change');
}


// =========================================================================
// v4.4.14 Matrix Tests (T1..T11): 1-Klick-Auto-Fix & Gruppierte Korrektur-Auftraege
// =========================================================================
{
  const sb = makeSandbox();
  sb.ACP_BILDER = [
    { rel_path: 'images/existing-hero.png', filename: 'existing-hero.png' },
    { rel_path: 'images/hero.jpg', filename: 'hero.jpg' },
  ];
  sb.ACP_STELLEN = [{ id: 'index', datei: 'index.html' }, { id: 'kontakt', datei: 'kontakt.html' }];

  // T1: Jennys realer Fall (8 fehlende images/ref-neu-01..04-{vorher,nachher}.png) -> Auto-Fix -> 0 Restfehler
  const jennyHtml = '<section id="alle-referenzen" data-section="alle-referenzen" class="section-wrap">' +
    [1, 2, 3, 4].map(n =>
      `<div class="her-card"><img src="images/ref-neu-0${n}-vorher.png" alt="Vorher ${n}"><img src="images/ref-neu-0${n}-nachher.png" alt="Nachher ${n}"></div>`
    ).join('') + '</section>';
  const vBefore = sb.acpNormalizeAndValidateSection(jennyHtml, 'alle-referenzen', { mode: 'replace' });
  assert.equal(vBefore.ok, false, 'T1: Jenny payload must fail before auto-fix');
  assert.equal(vBefore.issues.length, 8, 'T1: Expected 8 raw image issues');
  const fixT1 = sb.acpAutoFixAirbagHtml(jennyHtml, { mode: 'replace' });
  assert.equal(fixT1.changed, true);
  assert.equal(fixT1.imgFixes, 8, 'T1: Expected 8 img fixes');
  assert.equal(fixT1.fixCount, 8);
  const vAfterT1 = sb.acpNormalizeAndValidateSection(fixT1.html, 'alle-referenzen', { mode: 'replace' });
  assert.equal(vAfterT1.ok, true, `T1: Expected valid HTML after auto-fix, got: ${vAfterT1.error}`);
  const slotsT1 = [...fixT1.html.matchAll(/data-slot="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(slotsT1).size, 8, 'T1: All 8 data-slot attributes must be unique');

  // T2: Gruppierung + kein 8-Zeilen-Cut (8 fehlende Bilder + DEAD_FORM + SWISS_LANG_VIOLATION)
  const mixedHtml = jennyHtml.replace('</section>', '<form action=""><input type="text"></form><p>Große Straße</p></section>');
  const vMixed = sb.acpNormalizeAndValidateSection(mixedHtml, 'alle-referenzen', { mode: 'replace' });
  assert.equal(vMixed.ok, false);
  const groupedT2 = sb.acpGroupAirbagIssues(vMixed.issues);
  assert.ok(groupedT2.some(g => g.includes('8 nicht existierende Bildpfade')), 'T2: 8 missing images must be grouped into 1 line');
  const corrPrompt = sb.acpBuildAirbagCorrectionPrompt(vMixed);
  assert.ok(corrPrompt.includes('8 nicht existierende Bildpfade'), 'T2: Prompt must include grouped image line');
  assert.ok(corrPrompt.includes('Totes Formular'), 'T2: Prompt must NOT cut off DEAD_FORM after 8 image errors');
  assert.ok(corrPrompt.includes('Eszett'), 'T2: Prompt must NOT cut off SWISS_LANG_VIOLATION after 8 image errors');

  // T3: Echte Pool-Bilder (/images/hero.jpg & images/hero.jpg), CHF 35.—, Entities & //example.com
  const t3Html = '<section id="s3" data-section="s3" class="section-wrap">' +
    '<img src="images/hero.jpg" alt="Echt 1">' +
    '<img src="/images/hero.jpg?v=2" alt="Echt 2">' +
    '<img src="images/fehlt.png" alt="Fehlt">' +
    '<a href="/kontakt.html#top">Kontakt</a>' +
    '<a href="//example.com/a.html">Proto</a>' +
    '<p>CHF 35.\u2014 f&uuml;r Stra\u00dfe &amp; Ma&szlig;e \u2014 super &mdash; klar</p>' +
    '</section>';
  const fixT3 = sb.acpAutoFixAirbagHtml(t3Html, { mode: 'replace' });
  assert.equal(fixT3.imgFixes, 1, 'T3: Only the 1 missing image should be replaced');
  assert.ok(fixT3.html.includes('src="images/hero.jpg"'), 'T3: Real image 1 preserved');
  assert.ok(fixT3.html.includes('src="/images/hero.jpg?v=2"'), 'T3: Real image 2 with leading slash preserved');
  assert.equal(fixT3.linkFixes, 1, 'T3: Only /kontakt.html should be fixed');
  assert.ok(fixT3.html.includes('href="kontakt.html#top"'), 'T3: Leading slash stripped on local .html');
  assert.ok(fixT3.html.includes('href="//example.com/a.html"'), 'T3: Protocol-relative link untouched');
  assert.ok(fixT3.html.includes('CHF 35.\u2014'), 'T3: Swiss Rappenstrich .— preserved');
  assert.ok(!fixT3.html.includes('\u00df') && !fixT3.html.includes('&szlig;'), 'T3: Eszett & entity smoothed');
  assert.ok(!fixT3.html.includes('&mdash;'), 'T3: &mdash; smoothed');

  // T4: Idempotenz & data-slot Truncation-Kollision (identische 60-Zeichen-Dateinamen)
  const longName = 'images/sehr_langer_projektname_holzbau_sanierung_fricktal_vorher_detail_01.jpg';
  const t4Html = `<section id="s4" data-section="s4" class="section-wrap"><img src="${longName}"><img src="${longName}"></section>`;
  const fixT4a = sb.acpAutoFixAirbagHtml(t4Html, { mode: 'replace' });
  assert.equal(fixT4a.imgFixes, 2);
  const slotsT4 = [...fixT4a.html.matchAll(/data-slot="([^"]+)"/g)].map(m => m[1]);
  assert.equal(new Set(slotsT4).size, 2, 'T4: Truncated long slots must stay unique');
  assert.ok(slotsT4.every(s => s.length <= 48), 'T4: Slot lengths <= 48');
  const fixT4b = sb.acpAutoFixAirbagHtml(fixT4a.html, { mode: 'replace' });
  assert.equal(fixT4b.changed, false, 'T4: 2nd run must be idempotent No-Op');
  assert.equal(fixT4b.fixCount, 0);

  // T5: Teil-Fix (2 fehlende Bilder + <form> -> Bilder gefixt, DEAD_FORM bleibt)
  const t5Html = '<section id="s5" data-section="s5" class="section-wrap"><img src="images/a.png"><img src="images/b.png"><form action=""><button>Go</button></form></section>';
  const fixT5 = sb.acpAutoFixAirbagHtml(t5Html, { mode: 'replace' });
  assert.equal(fixT5.imgFixes, 2);
  const vT5 = sb.acpNormalizeAndValidateSection(fixT5.html, 's5', { mode: 'replace' });
  assert.equal(vT5.ok, false);
  assert.equal(vT5.code, 'DEAD_FORM', 'T5: Only DEAD_FORM should remain');
  assert.equal(sb.acpAutoFixAirbagHtml(fixT5.html, { mode: 'replace' }).changed, false, 'T5: No more auto-fixable issues');

  // T6: Mehrzeiliges <img ... /> & alt="Vorher -> Nachher" (> in Quotes!)
  const t6Html = '<section id="s6" data-section="s6" class="section-wrap"><img\n  src="images/multi.png"\n  alt="Vorher -> Nachher"\n/></section>';
  const fixT6 = sb.acpAutoFixAirbagHtml(t6Html, { mode: 'replace' });
  assert.equal(fixT6.imgFixes, 1, 'T6: Quote-safe multiline img replacement');
  assert.ok(!fixT6.html.includes('Nachher"'), 'T6: Must not leave trailing broken attribute text');
  assert.equal(sb.acpNormalizeAndValidateSection(fixT6.html, 's6', { mode: 'replace' }).ok, true);

  // T7: Kommentare, <script> & <style> bleiben geschuetzt
  const t7Html = '<section id="s7" data-section="s7" class="section-wrap"><!-- <img src="images/comment.png"> Straße --><p>Straße</p></section>';
  const fixT7 = sb.acpAutoFixAirbagHtml(t7Html, { mode: 'replace' });
  assert.equal(fixT7.imgFixes, 0, 'T7: Commented img must not be replaced');
  assert.equal(fixT7.langFixes, 1, 'T7: Only visible text smoothed, not comment');
  assert.ok(fixT7.html.includes('<!-- <img src="images/comment.png"> Straße -->'), 'T7: Comment intact');

  // T8: Markdown-Codefence + ChatGPT-Begleittext mit Eszett
  const t8Raw = 'Hier ist dein Code für die Straße — viel Erfolg:\n```html\n<section id="s8" data-section="s8" class="section-wrap"><img src="images/f8.png"><p>Sauber</p></section>\n```\nMelde dich bei Fragen!';
  const fixT8 = sb.acpAutoFixAirbagHtml(t8Raw, { mode: 'replace' });
  assert.equal(fixT8.imgFixes, 1);
  assert.equal(fixT8.langFixes, 0, 'T8: Preamble Eszett/Em-Dash must not be counted');
  assert.ok(!fixT8.html.includes('Hier ist dein Code'), 'T8: Preamble stripped');

  // T9: 8 externe https://unsplash.com/... URLs gruppiert & auto-gefixt
  const extHtml = '<section id="s9" data-section="s9" class="section-wrap">' +
    [1,2,3,4,5,6,7,8].map(n => `<img src="https://unsplash.com/photo-${n}.jpg">`).join('') + '</section>';
  const vExt = sb.acpNormalizeAndValidateSection(extHtml, 's9', { mode: 'replace' });
  const grpExt = sb.acpGroupAirbagIssues(vExt.issues);
  assert.ok(grpExt.some(g => g.includes('8 externe/protokollrelative Bild-URLs')), 'T9: 8 external URLs grouped');
  const fixT9 = sb.acpAutoFixAirbagHtml(extHtml, { mode: 'replace' });
  assert.equal(fixT9.imgFixes, 8);
  assert.equal(sb.acpNormalizeAndValidateSection(fixT9.html, 's9', { mode: 'replace' }).ok, true);

  // T10: new-page mit 3 <section>-Bloecken (alle 3 erhalten + seitenuebergreifende data-slot-Deduplizierung)
  const npRaw = 'Hier sind deine 3 Sektionen:\n```html\n' +
    '<section id="np1" data-section="np1" class="section-wrap"><img src="images/neu.png"><p>Teil 1</p></section>\n' +
    '<section id="np2" data-section="np2" class="section-wrap"><img src="images/neu.png"><p>Teil 2</p></section>\n' +
    '<section id="np3" data-section="np3" class="section-wrap"><img src="images/neu.png"><p>Teil 3</p></section>\n```';
  const fixT10 = sb.acpAutoFixAirbagHtml(npRaw, { mode: 'new-page' });
  assert.equal(fixT10.imgFixes, 3);
  const vT10 = sb.acpNormalizeAndValidateMultiSections(fixT10.html, 'neu');
  assert.equal(vT10.ok, true, `T10: Multi-section new-page must keep all 3 sections, got: ${vT10.error}`);
  assert.equal(vT10.sectionCount, 3, 'T10: Must preserve all 3 sections');

  // T11: Defensiv, 6-Arg-Caller-Kompatibilitaet & textContent-Escaping
  assert.equal(sb.acpAutoFixAirbagHtml('', {}).changed, false);
  assert.equal(sb.acpAutoFixAirbagHtml(undefined, {}).changed, false);
  assert.equal(sb.acpAutoFixAirbagHtml('<section><img src="x.png"', {}).changed, false);
  const statusEl = { style: {}, innerHTML: '', children: [], appendChild(c) { this.children.push(c); return c; } };
  sb.acpRenderAirbagStatusMessage(statusEl, 'error', 'Titel:', 'Text', null, 'Tipp');
  assert.ok(statusEl.children.length >= 2, 'T11: 6-arg call works without throwing');
  const xssVal = { ok: false, code: 'BROKEN_OR_FAKE_IMAGE', issues: ['Bildpfad \'images/a"<b>x</b>.png\' existiert auf dieser Website nicht – nutze ein vorhandenes Bild.'] };
  const statusXss = { style: {}, innerHTML: '', children: [], appendChild(c) { this.children.push(c); return c; } };
  sb.acpRenderAirbagStatusMessage(statusXss, 'error', 'Airbag:', xssVal.issues[0], xssVal);
  const ulNode = statusXss.children.find(c => String(c.tag || c.tagName || '').toLowerCase() === 'ul');
  assert.ok(ulNode && ulNode.children[0].textContent.includes('<b>x</b>'), 'T11: Dangerous filename stored as safe textContent');

  // T12: Holz-Susi Multi-Root-Regression (3 Geschwister-DIVs ohne <section>) -> MULTI_ROOT_FRAGMENT
  const multiDivs = [
    '<div class="her-card"><h3>Projekt 1</h3></div>',
    '<div class="her-card"><h3>Projekt 2</h3></div>',
    '<div class="her-card"><h3>Projekt 3</h3></div>',
  ].join('\n');
  const rT12 = sb.acpNormalizeAndValidateSection(multiDivs, 'referenzen', { mode: 'replace' });
  assert.equal(rT12.ok, false, 'T12: Multi-root divs must be blocked');
  assert.equal(rT12.code, 'MULTI_ROOT_FRAGMENT');
  const pT12 = sb.acpBuildAirbagCorrectionPrompt(rT12);
  assert.ok(pT12.includes('EXAKT EINEN vollständigen <section'), 'T12: Correction prompt enforces single complete section');
  assert.ok(pT12.includes('ALLE bestehenden'), 'T12: Correction prompt forbids truncation');

  // T13: Einzelnes <div> auf bestehende <section id="referenzen"> -> MISSING_SECTION_WRAPPER
  const singleDiv = '<div class="her-card" data-section="referenzen"><h3>Nur Div</h3></div>';
  const rT13 = sb.acpNormalizeAndValidateSection(singleDiv, 'referenzen', { mode: 'replace', expectedRootTag: 'section' });
  assert.equal(rT13.ok, false, 'T13: Single div replacing a section must be blocked');
  assert.equal(rT13.code, 'MISSING_SECTION_WRAPPER');

  // T14: Massiver Inhaltsverlust (existingHtml mit 6 lokalen Bildern -> 0 behalten) -> MASSIVE_CONTENT_LOSS + allowContentLoss Override
  const sb14 = makeSandbox({
    bilder: [1, 2, 3, 4, 5, 6].map(i => ({ rel_path: `images/ref-${i}.jpg`, filename: `ref-${i}.jpg` }))
  });
  const existing6 = '<section id="referenzen" data-section="referenzen" class="section-wrap">' +
    [1, 2, 3, 4, 5, 6].map(i => `<img src="images/ref-${i}.jpg" data-slot="r_${i}">`).join('') +
    '</section>';
  const shortReplacement = '<section id="referenzen" data-section="referenzen" class="section-wrap"><div class="section-inner"><h2 class="section-title">Neu</h2><div data-acp-image-placeholder="true" data-slot="neu_1">Bildplatzhalter</div></div></section>';
  const rT14blk = sb14.acpNormalizeAndValidateSection(shortReplacement, 'referenzen', {
    mode: 'replace',
    expectedRootTag: 'section',
    existingHtml: existing6,
  });
  assert.equal(rT14blk.ok, false, 'T14: Massive content loss must be blocked');
  assert.equal(rT14blk.code, 'MASSIVE_CONTENT_LOSS');
  const rT14ovr = sb14.acpNormalizeAndValidateSection(shortReplacement, 'referenzen', {
    mode: 'replace',
    expectedRootTag: 'section',
    existingHtml: existing6,
    allowContentLoss: true,
  });
  assert.equal(rT14ovr.ok, true, `T14: Override must pass, got: ${rT14ovr.error}`);

  // T15: Vollstaendige <section id="referenzen"> mit bestehenden Bildern + 3 neuen Bildplatzhaltern -> PASS
  const fullWithPlaceholders = '<section id="referenzen" data-section="referenzen" class="section-wrap"><div class="section-inner">' +
    [1, 2, 3, 4, 5, 6].map(i => `<img src="images/ref-${i}.jpg" data-slot="r_${i}">`).join('') +
    [1, 2, 3].map(i => `<div data-acp-image-placeholder="true" data-slot="neu_${i}">Bildplatzhalter</div>`).join('') +
    '</div></section>';
  const rT15 = sb14.acpNormalizeAndValidateSection(fullWithPlaceholders, 'referenzen', {
    mode: 'replace',
    expectedRootTag: 'section',
    existingHtml: existing6,
  });
  assert.equal(rT15.ok, true, `T15: Complete section + new placeholders must pass, got: ${rT15.error}`);

  // T16: Safari-Kompatibilitaet (0 JS-Lookbehinds) & 0 Eszett in templates/cockpit-script-template.js
  assert.ok(!/\(\?<[!<=]/.test(rawTemplate), 'T16: Zero regex lookbehinds allowed in cockpit-script-template.js');
  assert.ok(!rawTemplate.includes('\u00df'), 'T16: Zero Eszett allowed in cockpit-script-template.js');

}

  // === STEP 2 (v4.4.21): Target Section Lock, Auto-Sync & Safe Airbag Hints (M7-M9) ===
  // M7: Frei erfundene KI-ID 'blog' statt 'blog-hero' -> Auto-Sync auf 'blog-hero' (kein fehlender Sicherheits-Hash)
  const sbM = makeSandbox({ bilder: [] });
  const rM7 = sbM.acpNormalizeAndValidateSection(
    '<section id="blog" data-section="blog"><div class="container"><p>Neuer Blog-Text</p></div></section>',
    'blog-hero',
    { mode: 'replace', expectedRootTag: 'section', knownSectionIds: ['blog-hero', 'blog-details', 'blog-kontakt'], origHadMatchingId: true }
  );
  assert.equal(rM7.ok, true, `M7: Auto-Sync sollte ok sein, bekam: ${rM7.error}`);
  assert.equal(rM7.autoSyncedSectionId, 'blog', 'M7: autoSyncedSectionId muss blog sein');
  assert.equal(rM7.detectedSecId, 'blog-hero', 'M7: targetSecId muss auf blog-hero bleiben');
  assert.ok(/data-section="blog-hero"/.test(rM7.html), 'M7: data-section muss auf blog-hero synchronisiert sein');
  assert.ok(/id="blog-hero"/.test(rM7.html), 'M7: id muss auf blog-hero synchronisiert sein');

  // M8a: Fremde existierende Sektion 'dienstleistungen' im Modal fuer 'referenzen' -> WRONG_TARGET_SECTION
  const rM8a = sbM.acpNormalizeAndValidateSection(
    '<section id="dienstleistungen" data-section="dienstleistungen"><div class="container"><p>Falsch</p></div></section>',
    'referenzen',
    { mode: 'replace', expectedRootTag: 'section', knownSectionIds: ['referenzen', 'dienstleistungen', 'kontakt'] }
  );
  assert.equal(rM8a.ok, false, 'M8a: Fremde Sektion muss geblockt werden');
  assert.equal(rM8a.code, 'WRONG_TARGET_SECTION');

  // M8b: Case-insensitive + Root-id Kollision (<section id="Kontakt" data-section="unbekannt"> im Modal fuer 'leistungen')
  const rM8b = sbM.acpNormalizeAndValidateSection(
    '<section id="Kontakt" data-section="unbekannt"><div class="container"><p>Kollision</p></div></section>',
    'leistungen',
    { mode: 'replace', expectedRootTag: 'section', knownSectionIds: ['leistungen', 'kontakt'] }
  );
  assert.equal(rM8b.ok, false, 'M8b: Root-id Kollision muss WRONG_TARGET_SECTION ausloesen');
  assert.equal(rM8b.code, 'WRONG_TARGET_SECTION');

  // M8c: In-Place Recovery mit korrektem Code direkt danach
  const rM8c = sbM.acpNormalizeAndValidateSection(
    '<section id="leistungen" data-section="leistungen"><div class="container"><p>Korrekt</p></div></section>',
    'leistungen',
    { mode: 'replace', expectedRootTag: 'section', knownSectionIds: ['leistungen', 'kontakt'] }
  );
  assert.equal(rM8c.ok, true, `M8c: Recovery muss klappen, bekam: ${rM8c.error}`);

  // M9a: acpGetSafeHeaderDivHint gibt <div> zurueck wenn .section-header fehlt (kein Selbstwiderspruch)
  assert.equal(sbM.acpGetSafeHeaderDivHint({ classes: ['.container', '.card-grid'] }), '<div>', 'M9a: Ohne .section-header muss neutrales <div> kommen');
  assert.equal(sbM.acpGetSafeHeaderDivHint({ classes: ['.container', '.section-head'] }), '<div class="section-head">', 'M9a: Vorhandene .section-head nutzen');

  // M9b: Paariger Auto-Fix konvertiert <header>/<footer> in Inhalts-Sektionen zu <div>
  const afContent = sbM.acpAutoFixAirbagHtml(
    '<section id="blog-hero" data-section="blog-hero"><header class="top-head"><h2>Titel</h2></header><p>Text</p></section>',
    { mode: 'replace', secId: 'blog-hero', expectedRootTag: 'section' }
  );
  assert.equal(afContent.changed, true, 'M9b: Auto-Fix muss <header> in Inhalts-Sektion reparieren');
  assert.equal(afContent.landmarkFixes, 1, 'M9b: genau 1 Paar konvertiert');
  assert.ok(!/<header/i.test(afContent.html) && !/<\/header>/i.test(afContent.html), 'M9b: <header> und </header> beide ersetzt');

  // M9c: Landmark-Schutz fuer globale Header-Sektion (Root-<header> darf NICHT zu <div> werden!)
  const afGlobalHdr = sbM.acpAutoFixAirbagHtml(
    '<header class="site-header" data-section="header"><nav><a href="index.html">Home</a></nav></header>',
    { mode: 'replace', secId: 'header', expectedRootTag: 'header' }
  );
  assert.equal(afGlobalHdr.landmarkFixes, 0, 'M9c: Globaler Header muss geschuetzt bleiben');
  assert.ok(/^<header\b/i.test(afGlobalHdr.html), 'M9c: Root-<header> muss erhalten bleiben');

console.log('TEST_COCKPIT_AI_AIRBAG_ALL_PASS');
