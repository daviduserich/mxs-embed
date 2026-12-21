import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire('/home/brainuser/workspaces/ACP-Authentic-Content-Pilot-Pro0396/acp-app/package.json');
const { chromium } = require('playwright-core');

const ROOT = '/home/brainuser/workspaces/mxs-embed';
const LOGIN_HTML_PATH = path.join(ROOT, 'login/index.html');
const LOGIN_HTML = fs.readFileSync(LOGIN_HTML_PATH, 'utf8');
const CHROMIUM_EXEC = '/home/brainuser/.cache/ms-playwright/chromium-1217/chrome-linux64/chrome';
const ORIGIN = 'https://vorschau.fastsite.ch';
const TEST_EMAIL = 'david.huegli+team-je-mi-agentur-inh.zugang@magnet-xs.com';

// Static Swiss-German checks
assert.equal(LOGIN_HTML.includes('\u00df'), false, 'Eszett in login/index.html verboten');
assert.equal(LOGIN_HTML.includes('\u2014'), false, 'Em-Dash in login/index.html verboten');
assert.equal(LOGIN_HTML.includes('Anderes Konto'), false, 'Veraltetes Label "Anderes Konto" darf nicht mehr vorkommen');
assert.equal((LOGIN_HTML.match(/Zurück zur Anmeldung/g) || []).length >= 5, true, 'Mindestens 5 "Zurück zur Anmeldung"-Buttons erwartet');

async function openMockedLogin(browser, viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') {
      const t = m.text();
      // Ignore expected mocked 401 resource messages
      if (!t.includes('status of 401')) errors.push('CONSOLE: ' + t);
    }
  });

  if (opts.initClock) {
    await page.addInitScript(() => {
      window.__nowOffset = 0;
      const origNow = Date.now.bind(Date);
      Date.now = () => origNow() + window.__nowOffset;
    });
  }

  if (opts.fakeWebAuthn) {
    await page.addInitScript((mode) => {
      window.PublicKeyCredential = function () {};
      window.__pkMode = mode;
      window.__pkCalls = 0;
      window.__pkAborted = false;
      Object.defineProperty(navigator, 'credentials', {
        configurable: true,
        value: {
          get: ({ signal }) => new Promise((resolve, reject) => {
            window.__pkCalls += 1;
            const onAbort = () => {
              window.__pkAborted = true;
              const err = new DOMException('NotAllowed', window.__pkMode === 'safari-abort' ? 'NotAllowedError' : 'AbortError');
              reject(err);
            };
            if (signal) {
              if (signal.aborted) return onAbort();
              signal.addEventListener('abort', onAbort, { once: true });
            }
            if (window.__pkMode === 'hang') {
              // Stay pending until aborted or resolved externally
              window.__resolvePk = () => resolve({
                id: 'cred-1',
                rawId: new Uint8Array([1, 2, 3]).buffer,
                type: 'public-key',
                response: {
                  authenticatorData: new Uint8Array([1]).buffer,
                  clientDataJSON: new Uint8Array([2]).buffer,
                  signature: new Uint8Array([3]).buffer,
                  userHandle: null
                }
              });
              return;
            }
            if (window.__pkMode === 'ok') {
              resolve({
                id: 'cred-1',
                rawId: new Uint8Array([1, 2, 3]).buffer,
                type: 'public-key',
                response: {
                  authenticatorData: new Uint8Array([1]).buffer,
                  clientDataJSON: new Uint8Array([2]).buffer,
                  signature: new Uint8Array([3]).buffer,
                  userHandle: null
                }
              });
            }
          }),
          create: () => Promise.reject(new DOMException('Cancelled', 'AbortError'))
        }
      });
    }, opts.fakeWebAuthn);
  }

  const handler = opts.handler || (() => ({ status: 200, body: { ok: true } }));

  await page.route(`${ORIGIN}/**`, async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/login/' || url.pathname === '/login') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: LOGIN_HTML });
    }
    if (url.pathname === '/partner/' || url.pathname === '/partner') {
      return route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: '<!doctype html><html><body>PARTNER_OK</body></html>' });
    }
    if (url.pathname === '/api/auth/me') {
      return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ authenticated: false }) });
    }
    if (url.pathname.startsWith('/api/auth/')) {
      let postData = {};
      try { postData = JSON.parse(req.postData() || '{}'); } catch (_) {}
      const out = await handler(url.pathname, postData, route);
      if (out === null) return; // delayed/handled inside handler
      return route.fulfill({
        status: out.status || 200,
        contentType: 'application/json',
        body: JSON.stringify(out.body || {})
      });
    }
    return route.fulfill({ status: 200, contentType: 'text/plain', body: '' });
  });

  await page.goto(`${ORIGIN}/login/`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#view-login.active');
  return { ctx, page, errors };
}

async function activeViewId(page) {
  return page.evaluate(() => {
    const el = document.querySelector('.view.active');
    return el ? el.id : '';
  });
}

async function bannerState(page) {
  return page.evaluate(() => {
    const el = document.getElementById('statusBanner');
    return { text: (el?.textContent || '').trim(), shown: !!el?.classList.contains('show'), cls: el?.className || '' };
  });
}

async function doLogin(page, email = TEST_EMAIL, pw = 'supersecret123') {
  await page.fill('#loginEmail', email);
  await page.fill('#loginPassword', pw);
  await page.click('#btnLogin');
}

async function runSuiteForViewport(browser, vpLabel, viewport) {
  const tag = `[${vpLabel}]`;

  // M1: view-passkey-verify 401 unauthenticated -> auto-return to view-login, email prefilled, pw empty, buttons unlocked
  {
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      fakeWebAuthn: 'ok',
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'passkey_verify', mfa_method: 'totp', email: TEST_EMAIL, has_passkey: true, passkey_host_allowed: true, pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/passkey/login/options') {
          return { status: 401, body: { ok: false, error: 'Bitte zuerst mit E-Mail und Passwort anmelden.', code: 'unauthenticated' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-passkey-verify.active');
    await page.click('#btnVerifyPendingPasskey');
    await page.waitForSelector('#view-login.active');
    assert.equal(await page.inputValue('#loginEmail'), TEST_EMAIL, `${tag} M1 email prefilled`);
    assert.equal(await page.inputValue('#loginPassword'), '', `${tag} M1 password cleared`);
    const b = await bannerState(page);
    assert.equal(b.shown, true, `${tag} M1 banner shown`);
    assert.equal(b.text.includes('abgelaufen'), true, `${tag} M1 banner mentions expired`);
    assert.equal(await page.isDisabled('#btnVerifyPendingPasskey'), false, `${tag} M1 passkey btn unlocked`);
    assert.equal(await page.isDisabled('#btnLogin'), false, `${tag} M1 login btn unlocked`);
    assert.equal(await page.isDisabled('#btnPasskeyLogin'), false, `${tag} M1 direct passkey btn unlocked`);
    assert.deepEqual(errors, [], `${tag} M1 errors`);
    await ctx.close();
  }

  // M2: view-passkey-verify 401 pending_expired (options & verify) -> auto-return
  {
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      fakeWebAuthn: 'ok',
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'passkey_verify', mfa_method: 'totp', email: TEST_EMAIL, has_passkey: true, passkey_host_allowed: true, pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/passkey/login/options') {
          return { status: 200, body: { ok: true, challenge_id: 'ch-1', rp_id: 'fastsite.ch', options: { challenge: 'AAAA', timeout: 60000, rpId: 'fastsite.ch', userVerification: 'required' } } };
        }
        if (p === '/api/auth/passkey/login/verify') {
          return { status: 401, body: { ok: false, error: '2FA-Sitzung abgelaufen. Bitte erneut anmelden.', code: 'pending_expired' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-passkey-verify.active');
    await page.click('#btnVerifyPendingPasskey');
    await page.waitForSelector('#view-login.active');
    assert.equal(await page.inputValue('#loginEmail'), TEST_EMAIL, `${tag} M2 email prefilled`);
    assert.deepEqual(errors, [], `${tag} M2 errors`);
    await ctx.close();
  }

  // M3: view-totp-verify wrong code (401 without reauth code) stays on view; pending_expired returns to login
  {
    let step = 0;
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'totp_verify', mfa_method: 'totp', email: TEST_EMAIL, factors: [{ id: 'fac-1', friendly_name: 'Auth' }], pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/totp/verify') {
          step += 1;
          if (step === 1) return { status: 401, body: { ok: false, error: 'Ungültiger 6-stelliger Authenticator-Code.' } };
          return { status: 401, body: { ok: false, error: '2FA-Sitzung abgelaufen.', code: 'pending_expired' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-totp-verify.active');
    await page.fill('#totpCodeInput', '111111');
    await page.click('#btnTotpVerify');
    await page.waitForTimeout(150);
    assert.equal(await activeViewId(page), 'view-totp-verify', `${tag} M3 wrong TOTP stays`);
    const b1 = await bannerState(page);
    assert.equal(b1.text.includes('Ungültiger'), true, `${tag} M3 wrong code msg`);
    await page.click('#btnTotpVerify');
    await page.waitForSelector('#view-login.active');
    assert.equal(await page.inputValue('#loginEmail'), TEST_EMAIL, `${tag} M3 email prefilled`);
    assert.deepEqual(errors, [], `${tag} M3 errors`);
    await ctx.close();
  }

  // M4: view-totp-enroll & view-mfa-enroll 401 pending_expired -> auto-return
  {
    let enrollCall = 0;
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      fakeWebAuthn: 'ok',
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'mfa_enroll', mfa_method: 'totp', email: TEST_EMAIL, allow_mfa_enroll: true, passkey_enroll_allowed: true, pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/passkey/enroll/options') {
          return { status: 401, body: { ok: false, error: '2FA-Sitzung abgelaufen.', code: 'pending_expired' } };
        }
        if (p === '/api/auth/totp/enroll') {
          enrollCall += 1;
          return { status: 401, body: { ok: false, error: '2FA-Sitzung abgelaufen.', code: 'pending_expired' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    // mfa-enroll passkey options 401
    await doLogin(page);
    await page.waitForSelector('#view-mfa-enroll.active');
    await page.click('#btnEnrollPasskey');
    await page.waitForSelector('#view-login.active');
    // mfa-enroll -> switch to totp-enroll -> 401
    await doLogin(page);
    await page.waitForSelector('#view-mfa-enroll.active');
    await page.click('#btnSwitchToTotpEnroll');
    await page.waitForSelector('#view-login.active');
    assert.equal(enrollCall, 1, `${tag} M4 totp/enroll called once`);
    assert.equal(await page.isDisabled('#btnSwitchToTotpEnroll'), false, `${tag} M4 switch btn unlocked`);
    assert.deepEqual(errors, [], `${tag} M4 errors`);
    await ctx.close();
  }

  // M5: view-recovery-input & view-email-otp wrong code stays; unauthenticated returns to login
  {
    let otpStep = 0;
    let recStep = 0;
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'email_otp', mfa_method: 'email_otp', email: TEST_EMAIL, pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/email-otp/send') {
          return { status: 200, body: { ok: true, message: 'Code gesendet.' } };
        }
        if (p === '/api/auth/email-otp/verify') {
          otpStep += 1;
          if (otpStep === 1) return { status: 401, body: { ok: false, error: 'Ungültiger oder abgelaufener E-Mail-Code.' } };
          return { status: 401, body: { ok: false, error: 'Bitte zuerst anmelden.', code: 'unauthenticated' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-email-otp.active');
    await page.fill('#emailOtpInput', '123456');
    await page.click('#btnEmailOtpVerify');
    await page.waitForTimeout(150);
    assert.equal(await activeViewId(page), 'view-email-otp', `${tag} M5 wrong OTP stays`);
    await page.click('#btnEmailOtpVerify');
    await page.waitForSelector('#view-login.active');
    assert.deepEqual(errors, [], `${tag} M5a errors`);
    await ctx.close();

    const { ctx: ctx2, page: page2, errors: err2 } = await openMockedLogin(browser, viewport, {
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'totp_verify', mfa_method: 'totp', email: TEST_EMAIL, factors: [{ id: 'fac-1' }], pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/recovery/verify') {
          recStep += 1;
          if (recStep === 1) return { status: 401, body: { ok: false, error: 'Recovery-Code ungültig.' } };
          return { status: 401, body: { ok: false, error: 'Bitte zuerst anmelden.', code: 'unauthenticated' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page2);
    await page2.waitForSelector('#view-totp-verify.active');
    await page2.click('#btnToRecoveryInput');
    await page2.waitForSelector('#view-recovery-input.active');
    await page2.fill('#recoveryCodeInput', 'BAD1-BAD2');
    await page2.click('#btnRecoveryVerify');
    await page2.waitForTimeout(150);
    assert.equal(await activeViewId(page2), 'view-recovery-input', `${tag} M5 wrong recovery stays`);
    await page2.click('#btnRecoveryVerify');
    await page2.waitForSelector('#view-login.active');
    assert.deepEqual(err2, [], `${tag} M5b errors`);
    await ctx2.close();
  }

  // M6: Proactive expiry via visibilitychange + overlapping foreground timer follow-up (re-scheduling!)
  {
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      initClock: true,
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'totp_verify', mfa_method: 'totp', email: TEST_EMAIL, factors: [{ id: 'fac-1' }], pending_ttl_seconds: 900 } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-totp-verify.active');
    // Jump time past 15 minutes and trigger visibilitychange
    await page.evaluate(() => {
      window.__nowOffset = 905 * 1000;
      Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForSelector('#view-login.active');
    assert.equal(await page.inputValue('#loginEmail'), TEST_EMAIL, `${tag} M6 email prefilled`);
    assert.deepEqual(errors, [], `${tag} M6 errors`);
    await ctx.close();
  }

  // M6b: Overlapping timer re-scheduling test (timer fires during hanging request, then resolves 401 non-reauth -> follow-up timer catches expiry!)
  {
    let releaseTotp = null;
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      initClock: true,
      handler: (p, _body, route) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'totp_verify', mfa_method: 'totp', email: TEST_EMAIL, factors: [{ id: 'fac-1' }], pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/totp/verify') {
          releaseTotp = () => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ ok: false, error: 'Ungültiger Code.' }) });
          return null;
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-totp-verify.active');
    await page.fill('#totpCodeInput', '123456');
    await page.click('#btnTotpVerify');
    await page.waitForTimeout(100);
    // Advance clock past expiry while totp/verify is in flight, trigger check (should defer, NOT abort)
    await page.evaluate(() => {
      window.__nowOffset = 905 * 1000;
      window.dispatchEvent(new Event('focus'));
    });
    await page.waitForTimeout(100);
    assert.equal(await activeViewId(page), 'view-totp-verify', `${tag} M6b deferred while request active`);
    // Release request with non-reauth 401 -> follow-up 1000ms timer must return to view-login!
    releaseTotp();
    await page.waitForSelector('#view-login.active', { timeout: 3000 });
    assert.deepEqual(errors, [], `${tag} M6b errors`);
    await ctx.close();
  }

  // M7: view-recovery-show (AAL2) MUST NOT be kicked back after expiry
  {
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      initClock: true,
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'totp_enroll', mfa_method: 'totp', email: TEST_EMAIL, allow_mfa_enroll: true, pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/totp/enroll') {
          return { status: 200, body: { ok: true, factor_id: 'fac-new', secret: 'JBSWY3DPEHPK3PXP', qr_code: '' } };
        }
        if (p === '/api/auth/totp/verify') {
          return { status: 200, body: { ok: true, aal: 'aal2', email: TEST_EMAIL, highest_role: 'agency_owner', recovery_codes: ['A1-1','A2-2','A3-3','A4-4','A5-5','A6-6','A7-7','A8-8'] } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-totp-enroll.active');
    await page.fill('#enrollCodeInput', '123456');
    await page.click('#btnEnrollVerify');
    await page.waitForSelector('#view-recovery-show.active');
    await page.evaluate(() => {
      window.__nowOffset = 3600 * 1000;
      window.dispatchEvent(new Event('focus'));
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await page.waitForTimeout(150);
    assert.equal(await activeViewId(page), 'view-recovery-show', `${tag} M7 recovery-show stays active`);
    assert.deepEqual(errors, [], `${tag} M7 errors`);
    await ctx.close();
  }

  // M8: WebAuthn focus protection + Safari NotAllowedError abort does NOT leak error banner on view-login
  {
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      initClock: true,
      fakeWebAuthn: 'hang',
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'passkey_verify', mfa_method: 'totp', email: TEST_EMAIL, has_passkey: true, passkey_host_allowed: true, pending_ttl_seconds: 900 } };
        }
        if (p === '/api/auth/passkey/login/options') {
          return { status: 200, body: { ok: true, challenge_id: 'ch-hang', rp_id: 'fastsite.ch', options: { challenge: 'AAAA', timeout: 60000, rpId: 'fastsite.ch', userVerification: 'required' } } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-passkey-verify.active');
    await page.click('#btnVerifyPendingPasskey');
    await page.waitForFunction(() => window.__pkCalls === 1);
    // Simulate OS WebAuthn dialog closing at minute 15:02 -> window.focus must NOT abort it
    await page.evaluate(() => {
      window.__nowOffset = 905 * 1000;
      window.dispatchEvent(new Event('focus'));
    });
    await page.waitForTimeout(100);
    assert.equal(await activeViewId(page), 'view-passkey-verify', `${tag} M8 focus does not interrupt WebAuthn`);
    assert.equal(await page.evaluate(() => window.__pkAborted), false, `${tag} M8 pk not aborted by focus`);
    // Now click "Zurück zur Anmeldung" -> wait, btnPasskeyVerifyBack is disabled during active WebAuthn!
    // Check Safari NotAllowedError abort when reset happens via pageshow bfcache
    await page.evaluate(() => {
      window.__pkMode = 'safari-abort';
      const ev = new PageTransitionEvent('pageshow', { persisted: true });
      window.dispatchEvent(ev);
    });
    await page.waitForSelector('#view-login.active');
    await page.waitForTimeout(120);
    const b = await bannerState(page);
    // Banner must be the clean expiry message, NOT "Passkey-Bestätigung abgebrochen..."
    assert.equal(b.text.includes('Passkey-Bestätigung abgebrochen'), false, `${tag} M8 no aborted WebAuthn banner leak`);
    assert.equal(b.text.includes('abgelaufen'), true, `${tag} M8 expiry banner preserved`);
    assert.deepEqual(errors, [], `${tag} M8 errors`);
    await ctx.close();
  }

  // M9 & M10: Internal transition after expiry + #btnRecoveryToLogin + manual reset clears inputs + bfcache pageshow
  {
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      initClock: true,
      handler: (p) => {
        if (p === '/api/auth/login') {
          return { status: 200, body: { ok: true, next_step: 'totp_verify', mfa_method: 'totp', email: TEST_EMAIL, factors: [{ id: 'fac-1' }], pending_ttl_seconds: 900 } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-totp-verify.active');
    await page.click('#btnToRecoveryInput');
    await page.waitForSelector('#view-recovery-input.active');
    await page.fill('#recoveryCodeInput', 'TEMP-1234');
    await page.click('#btnRecoveryToLogin');
    await page.waitForSelector('#view-login.active');
    assert.equal(await page.inputValue('#loginPassword'), '', `${tag} M9 password cleared`);
    assert.equal(await page.inputValue('#recoveryCodeInput'), '', `${tag} M9 recovery cleared`);
    // Expired internal switch recovery-input -> btnBackToTotp -> login
    await doLogin(page);
    await page.waitForSelector('#view-totp-verify.active');
    await page.click('#btnToRecoveryInput');
    await page.waitForSelector('#view-recovery-input.active');
    await page.evaluate(() => { window.__nowOffset = 905 * 1000; });
    await page.click('#btnBackToTotp');
    await page.waitForSelector('#view-login.active');
    assert.deepEqual(errors, [], `${tag} M9/M10 errors`);
    await ctx.close();
  }

  // M11: In-Place Recovery without F5 (both E-Mail+PW and Direct Passkey succeed immediately after auto-return) + NaN TTL safety
  {
    let attempt = 0;
    const { ctx, page, errors } = await openMockedLogin(browser, viewport, {
      fakeWebAuthn: 'ok',
      handler: (p) => {
        if (p === '/api/auth/login') {
          attempt += 1;
          if (attempt === 1) {
            // Deliberately omit pending_ttl_seconds to test NaN fallback (900s)
            return { status: 200, body: { ok: true, next_step: 'passkey_verify', mfa_method: 'totp', email: TEST_EMAIL, has_passkey: true, passkey_host_allowed: true } };
          }
          return { status: 200, body: { ok: true, next_step: 'done', aal: 'aal2', email: TEST_EMAIL, highest_role: 'agency_owner', sites: [] } };
        }
        if (p === '/api/auth/passkey/login/options') {
          return { status: 401, body: { ok: false, error: 'Bitte zuerst mit E-Mail und Passwort anmelden.', code: 'unauthenticated' } };
        }
        return { status: 400, body: { ok: false } };
      }
    });
    await doLogin(page);
    await page.waitForSelector('#view-passkey-verify.active');
    await page.click('#btnVerifyPendingPasskey');
    await page.waitForSelector('#view-login.active');
    // Immediately log in again in the same tab (no reload!)
    await page.fill('#loginPassword', 'newpass123');
    await Promise.all([
      page.waitForURL(`${ORIGIN}/partner/`),
      page.click('#btnLogin')
    ]);
    assert.equal(await page.textContent('body'), 'PARTNER_OK', `${tag} M11 in-place recovery login`);
    assert.deepEqual(errors, [], `${tag} M11 errors`);
    await ctx.close();
  }

  console.log(`PASS viewport=${vpLabel}`);
}

const browser = await chromium.launch({
  executablePath: CHROMIUM_EXEC,
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
});
try {
  await runSuiteForViewport(browser, 'desktop-1440x900', { width: 1440, height: 900 });
  await runSuiteForViewport(browser, 'mobile-375x667', { width: 375, height: 667 });
  console.log('TEST_LOGIN_PENDING_REAUTH_ALL_PASS');
} finally {
  await browser.close();
}
