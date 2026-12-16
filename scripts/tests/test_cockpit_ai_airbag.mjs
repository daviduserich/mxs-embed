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

console.log('TEST_COCKPIT_AI_AIRBAG_ALL_PASS');
