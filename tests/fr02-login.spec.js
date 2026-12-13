/**
 * Stage 3: Human-Reviewed & Fixed Playwright Automation Suite (FR-02: Login & Account Lockout)
 * Student ID: 23120312
 *
 * External Data Source: data/fr02_login.json (no inline test data arrays)
 * Distinct Assertion Patterns Used (>= 3 required):
 *   1. URL Navigation: expect(page).toHaveURL(...)
 *   2. Visibility & Text Content: expect(locator).toBeVisible(), expect(locator).toContainText(...), expect(locator).toHaveText(...)
 *   3. DOM Attributes & Values: expect(locator).toHaveAttribute(...), expect(locator).toHaveValue(...)
 *   4. Element Counts & Layout Geometry: expect(locator).toHaveCount(...), expect(errorBottom).toBeLessThanOrEqual(...)
 *   5. API / Token / State Assertions: expect(response.status()).toBe(...), expect(token).toMatch(...), expect.poll(...)
 *
 * Human Review Fixes Applied over Stage 1 & 2:
 *   - Scoped resilient form locators (form input.nth(0/1), form button[type="submit"]) so tests don't break on missing
 *     <label for>, wrong label text ("Username"), type="text" inputs, or "Sign In" button text while dedicated SRS
 *     contract tests still expose those genuine SUT bugs loudly.
 *   - Explicit waitForResponse / waitForRequest / expect.poll synchronization instead of arbitrary waitForTimeout sleeps.
 *   - Isolated ephemeral users via POST /api/register (with admin DELETE cleanup) so seeded test@eshop.com stays unlocked
 *     across all 3 browsers (Chromium, Firefox, WebKit).
 *   - Short per-assertion timeouts (1s) on soft SRS UI audits to stay well under the 30s Playwright test timeout.
 */

const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const JWT_REGEX = /^[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+\.[A-Za-z0-9-_]+$/;

function loadSuiteData() {
  const candidates = [
    path.resolve(process.cwd(), 'data/fr02_login.json'),
    path.resolve(__dirname, '../data/fr02_login.json'),
    path.resolve(__dirname, '../../data/fr02_login.json'),
  ];
  const resolved = candidates.find((candidate) => fs.existsSync(candidate));
  if (!resolved) {
    throw new Error(`Could not locate data/fr02_login.json in: ${candidates.join(', ')}`);
  }
  return JSON.parse(fs.readFileSync(resolved, 'utf-8'));
}

const SUITE_DATA = loadSuiteData();
const WEB_URL = process.env.BASE_URL || SUITE_DATA.config.webUrl;
const API_URL = process.env.API_URL || SUITE_DATA.config.apiUrl;

function getLoginLocators(page) {
  const loginForm = page.locator('form');
  return {
    loginForm,
    emailInput: loginForm.locator('input').nth(0),
    passwordInput: loginForm.locator('input').nth(1),
    emailLabel: loginForm.locator('label').nth(0),
    passwordLabel: loginForm.locator('label').nth(1),
    submitButton: loginForm.locator('button[type="submit"]'),
    errorBanner: page.locator('main [role="alert"], main div.bg-red-100').first(),
  };
}

async function registerEphemeralUser(request, browserName, tc) {
  const uniqueSuffix = `${browserName}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const email = `fr02_${tc.caseId.toLowerCase()}_${uniqueSuffix}@eshop.com`;
  const res = await request.post(`${API_URL}/api/register`, {
    data: {
      name: tc.registeredName,
      email,
      password: tc.registeredPassword,
    },
  });
  expect(res.status(), `Failed to register ephemeral user for ${tc.caseId}`).toBe(200);
  const body = await res.json();
  return { id: body.id, email, password: tc.registeredPassword };
}

async function getAdminToken(request) {
  const res = await request.post(`${API_URL}/api/login`, {
    data: {
      email: SUITE_DATA.config.seededAdminEmail,
      password: SUITE_DATA.config.seededAdminPassword,
    },
  });
  expect(res.status(), 'Admin login via API must succeed for audit inspection').toBe(200);
  const body = await res.json();
  return body.token;
}

async function fetchUserByEmail(request, adminToken, email) {
  const res = await request.get(`${API_URL}/api/admin/users`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  expect(res.status()).toBe(200);
  const users = await res.json();
  return users.find((u) => u.email === email) || null;
}

async function cleanupEphemeralUser(request, userId) {
  if (!userId || userId <= 2) return;
  try {
    const adminToken = await getAdminToken(request);
    await request.delete(`${API_URL}/api/admin/users/${userId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
  } catch {
    // Best-effort cleanup so primary test result/failure is never masked.
  }
}

async function submitLoginAndAwaitApi(page, locators, email, password) {
  await locators.emailInput.fill(email);
  await locators.passwordInput.fill(password);
  const responsePromise = page.waitForResponse(
    (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
  );
  await locators.submitButton.click();
  return responsePromise;
}

async function getStoredToken(page) {
  return page.evaluate(() => window.localStorage.getItem('token'));
}

test.describe(SUITE_DATA.suite, () => {
  for (const tc of SUITE_DATA.testCases) {
    test(`${tc.caseId} [${tc.category}] (${tc.srsRef}): ${tc.title}`, async ({ page, request, browserName }) => {
      test.info().annotations.push(
        { type: 'Run by', description: SUITE_DATA.studentId },
        { type: 'Timestamp', description: new Date().toISOString() },
        { type: 'Feature', description: SUITE_DATA.featureId },
        { type: 'Case ID', description: tc.caseId },
        { type: 'SRS Ref', description: tc.srsRef }
      );

      let ephemeralUser = null;
      try {
        let targetEmail = tc.email || '';
        if (tc.useEphemeralUser) {
          ephemeralUser = await registerEphemeralUser(request, browserName, tc);
          targetEmail = ephemeralUser.email;
        } else if (tc.dynamicMissingEmailPrefix) {
          targetEmail = `${tc.dynamicMissingEmailPrefix}_${browserName}_${Date.now()}@eshop.com`;
        }

        await page.goto(`${WEB_URL}${SUITE_DATA.config.loginPath}`);
        await expect(page).toHaveURL(new RegExp(`${SUITE_DATA.config.loginPath}$`));

        const locators = getLoginLocators(page);
        await expect(locators.loginForm).toBeVisible();
        await expect(locators.emailInput).toBeVisible();
        await expect(locators.passwordInput).toBeVisible();
        await expect(locators.submitButton).toBeVisible();

        if (tc.mode === 'login_success') {
          const response = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
          expect(response.status()).toBe(tc.expectedStatus);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          await expect(page.locator('header')).toContainText(tc.expectedHeaderText);
          const token = await getStoredToken(page);
          expect(token).toMatch(JWT_REGEX);
          return;
        }

        if (tc.mode === 'invalid_credentials' || tc.mode === 'sqli_password_input') {
          const response = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
          expect(response.status()).toBe(tc.expectedStatus);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          await expect(locators.errorBanner).toBeVisible();
          await expect(locators.errorBanner).toContainText(tc.expectedErrorText);
          const errorTextLower = ((await locators.errorBanner.textContent()) || '').toLowerCase();
          for (const forbidden of tc.forbiddenErrorSubstrings || []) {
            expect(errorTextLower).not.toContain(forbidden);
          }
          expect(await getStoredToken(page)).toBeNull();
          return;
        }

        if (tc.mode === 'required_validation') {
          await expect(locators.emailInput).toHaveAttribute('required', '');
          await expect(locators.passwordInput).toHaveAttribute('required', '');
          let apiCalls = 0;
          page.on('request', (req) => {
            if (req.url().includes('/api/login') && req.method() === 'POST') apiCalls += 1;
          });
          await locators.submitButton.click();
          const emailMissing = await locators.emailInput.evaluate((el) => el.validity.valueMissing);
          const passMissing = await locators.passwordInput.evaluate((el) => el.validity.valueMissing);
          expect(emailMissing).toBe(true);
          expect(passMissing).toBe(true);
          expect(apiCalls).toBe(tc.expectedApiCalls);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          return;
        }

        if (tc.mode === 'invalid_email_html5') {
          await locators.emailInput.fill(targetEmail);
          await locators.passwordInput.fill(tc.password);
          await expect(locators.emailInput).toHaveValue(targetEmail);
          const typeMismatch = await locators.emailInput.evaluate((el) => el.validity.typeMismatch);
          expect(
            typeMismatch,
            'SRS FR-02/FR-22 violation: Email field must use type="email" and trigger HTML5 typeMismatch on malformed email'
          ).toBe(tc.expectedTypeMismatch);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          return;
        }

        if (tc.mode === 'lockout_counter_increment') {
          const response = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
          expect(response.status()).toBe(tc.expectedStatus);
          const adminToken = await getAdminToken(request);
          await expect
            .poll(async () => {
              const user = await fetchUserByEmail(request, adminToken, targetEmail);
              return user ? user.login_attempts : 0;
            }, { timeout: 3000 })
            .toBeGreaterThan(0);
          const userRecord = await fetchUserByEmail(request, adminToken, targetEmail);
          expect(
            userRecord.login_attempts,
            `SRS FR-02 violation: 1 wrong password must increment login_attempts by +1 (expected ${tc.expectedLoginAttempts}, got ${userRecord.login_attempts})`
          ).toBe(tc.expectedLoginAttempts);
          return;
        }

        if (tc.mode === 'lockout_threshold_two_vs_three') {
          for (let i = 0; i < tc.wrongAttemptsBeforeValid; i += 1) {
            const wrongResp = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
            expect(wrongResp.status()).toBe(tc.expectedWrongStatus);
          }
          const validResp = await submitLoginAndAwaitApi(
            page,
            locators,
            targetEmail,
            ephemeralUser.password
          );
          expect(
            validResp.status(),
            `SRS FR-02 violation: Account must lock only after >= 3 wrong attempts, so 3rd attempt with valid password after ${tc.wrongAttemptsBeforeValid} failures must return HTTP ${tc.expectedFinalStatus}`
          ).toBe(tc.expectedFinalStatus);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          expect(await getStoredToken(page)).toMatch(JWT_REGEX);
          return;
        }

        if (tc.mode === 'lockout_blocks_valid') {
          for (let i = 0; i < tc.wrongAttemptsBeforeValid; i += 1) {
            const wrongResp = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
            expect([401, 403]).toContain(wrongResp.status());
          }
          const lockedResp = await submitLoginAndAwaitApi(
            page,
            locators,
            targetEmail,
            ephemeralUser.password
          );
          expect(lockedResp.status()).toBe(tc.expectedLockedStatus);
          const lockedBody = await lockedResp.json();
          expect(lockedBody.error || '').toContain(tc.expectedApiLockText);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          await expect(locators.errorBanner).toBeVisible();
          await expect(locators.errorBanner).toContainText(tc.expectedErrorText);
          expect(await getStoredToken(page)).toBeNull();
          return;
        }

        if (tc.mode === 'lockout_duration_check') {
          const lockWindowStartMs = Date.now();
          for (let i = 0; i < tc.wrongAttempts; i += 1) {
            const attemptResp = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
            expect([401, 403]).toContain(attemptResp.status());
          }
          const adminToken = await getAdminToken(request);
          await expect
            .poll(async () => {
              const user = await fetchUserByEmail(request, adminToken, targetEmail);
              return user && user.locked_until ? user.locked_until : null;
            }, { timeout: 3000 })
            .not.toBeNull();
          const lockedUser = await fetchUserByEmail(request, adminToken, targetEmail);
          const actualLockSec = (new Date(lockedUser.locked_until).getTime() - lockWindowStartMs) / 1000;
          expect(
            actualLockSec,
            `SRS FR-02 violation: Demo lockout must be ~${tc.expectedDurationSec}s (got ${actualLockSec.toFixed(1)}s)`
          ).toBeGreaterThanOrEqual(tc.minDurationSec);
          expect(
            actualLockSec,
            `SRS FR-02 violation: Demo lockout must be ~${tc.expectedDurationSec}s, not 180s (got ${actualLockSec.toFixed(1)}s)`
          ).toBeLessThanOrEqual(tc.maxDurationSec);
          return;
        }

        if (tc.mode === 'jwt_and_recovery_flow') {
          for (let i = 0; i < tc.wrongAttemptsBeforeValid; i += 1) {
            const wrongResp = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
            expect(wrongResp.status()).toBe(401);
          }
          const meReqPromise = page.waitForRequest(
            (req) => req.url().includes('/api/users/me') && req.method() === 'GET'
          );
          const validResp = await submitLoginAndAwaitApi(
            page,
            locators,
            targetEmail,
            ephemeralUser.password
          );
          expect(validResp.status()).toBe(tc.expectedStatus);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          const token = await getStoredToken(page);
          expect(token).toMatch(JWT_REGEX);
          const meReq = await meReqPromise;
          expect(meReq.headers().authorization).toBe(`Bearer ${token}`);

          const adminToken = await getAdminToken(request);
          await expect
            .poll(async () => {
              const user = await fetchUserByEmail(request, adminToken, targetEmail);
              return user ? user.login_attempts : -1;
            }, { timeout: 3000 })
            .toBe(tc.expectedResetAttempts);

          const logoutButton = page.locator('header button');
          await expect(logoutButton).toBeVisible();
          await logoutButton.click();
          expect(await getStoredToken(page)).toBeNull();
          await expect(page.locator('header a[href="/login"]')).toBeVisible();
          return;
        }

        if (tc.mode === 'sqli_input' || tc.mode === 'xss_input') {
          let dialogSeen = false;
          page.on('dialog', async (dialog) => {
            dialogSeen = true;
            await dialog.dismiss();
          });
          await locators.emailInput.fill(targetEmail);
          await locators.passwordInput.fill(tc.password);
          await expect(locators.emailInput).toHaveValue(targetEmail);

          const loginRespPromise = page
            .waitForResponse(
              (res) => res.url().includes('/api/login') && res.request().method() === 'POST',
              { timeout: 2000 }
            )
            .catch(() => null);
          await locators.submitButton.click();
          const loginResp = await loginRespPromise;

          if (loginResp) {
            expect(loginResp.status()).toBe(401);
            await expect(locators.errorBanner).toBeVisible();
          } else {
            const typeMismatch = await locators.emailInput.evaluate((el) => el.validity.typeMismatch);
            expect(typeMismatch).toBe(true);
          }

          const xssTriggered = await page.evaluate(() => Boolean(window.__fr02Xss));
          expect(xssTriggered).toBe(false);
          expect(dialogSeen).toBe(false);
          await expect(page).toHaveURL(new RegExp(tc.expectedUrlRegex));
          expect(await getStoredToken(page)).toBeNull();
          return;
        }

        if (tc.mode === 'ui_heading_and_button') {
          const h1Locator = page.locator('main h1');
          await expect
            .soft(h1Locator, 'SRS FR-21 violation: Login page must have exactly 1 <h1> element')
            .toHaveCount(tc.expectedHeadingCount, { timeout: 1000 });
          await expect
            .soft(h1Locator, `SRS FR-02/FR-21 violation: <h1> must contain "${tc.expectedHeadingText}" (not <h2>Đăng Ký</h2>)`)
            .toContainText(tc.expectedHeadingText, { timeout: 1000 });
          await expect
            .soft(locators.submitButton, `SRS FR-21 violation: Submit button must use Vietnamese text "${tc.expectedButtonText}" (not "Sign In")`)
            .toHaveText(tc.expectedButtonText, { timeout: 1000 });
          return;
        }

        if (tc.mode === 'ui_inputs_and_labels') {
          await expect
            .soft(locators.emailInput, 'SRS FR-02/FR-22 violation: Email input must have type="email"')
            .toHaveAttribute('type', tc.expectedEmailType, { timeout: 1000 });
          await expect
            .soft(locators.passwordInput, 'SRS FR-22 violation: Password input must have type="password" for masking')
            .toHaveAttribute('type', tc.expectedPasswordType, { timeout: 1000 });
          await expect
            .soft(locators.emailLabel, `SRS FR-21/FR-22 violation: Email label must say "${tc.expectedEmailLabelText}" (not "Username")`)
            .toContainText(tc.expectedEmailLabelText, { timeout: 1000 });
          await expect
            .soft(locators.emailLabel, 'SRS FR-22 violation: Required Email label must include "*"')
            .toContainText(tc.expectedRequiredMarker, { timeout: 1000 });
          await expect
            .soft(locators.passwordLabel, 'SRS FR-22 violation: Required Password label must include "*"')
            .toContainText(tc.expectedRequiredMarker, { timeout: 1000 });
          return;
        }

        if (tc.mode === 'ui_error_position_and_tab_order') {
          const response = await submitLoginAndAwaitApi(page, locators, targetEmail, tc.password);
          expect(response.status()).toBe(401);
          await expect(locators.errorBanner).toBeVisible();
          await expect(locators.errorBanner).toContainText(tc.expectedErrorText);

          const errorBox = await locators.errorBanner.boundingBox();
          const submitBox = await locators.submitButton.boundingBox();
          expect(errorBox).not.toBeNull();
          expect(submitBox).not.toBeNull();
          expect
            .soft(
              errorBox.y + errorBox.height,
              `SRS FR-22 violation: Error banner must appear ABOVE submit button (error bottom=${errorBox.y + errorBox.height}px, submit top=${submitBox.y}px)`
            )
            .toBeLessThanOrEqual(submitBox.y);

          const submitTabIndex = await locators.submitButton.getAttribute('tabindex');
          expect
            .soft(
              submitTabIndex === null || Number(submitTabIndex) <= 0,
              `SRS FR-21 violation: Submit button must not set positive tabIndex=${submitTabIndex} ahead of inputs`
            )
            .toBe(true);
          return;
        }

        throw new Error(`Unsupported test case mode "${tc.mode}" in ${tc.caseId}`);
      } finally {
        if (ephemeralUser) {
          await cleanupEphemeralUser(request, ephemeralUser.id);
        }
      }
    });
  }
});
