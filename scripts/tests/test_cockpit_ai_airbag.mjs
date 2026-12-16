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

console.log('TEST_COCKPIT_AI_AIRBAG_ALL_PASS');
