/**
 * Auto-generated Playwright E2E Suite for FR-02: Đăng nhập & Khóa tài khoản
 * Student ID: 23120312
 * Generated At: 2026-12-13T15:54:54.418844+00:00
 *
 * Assertion Patterns Used (>= 3 required):
 *   1. Navigation URL assertion: expect(page).toHaveURL(...)
 *   2. Visibility & Content assertion: expect(locator).toBeVisible() / toContainText(...)
 *   3. DOM Attribute contract assertion: expect(locator).toHaveAttribute(...)
 *   4. Element Count & Storage assertion: expect(locator).toHaveCount(...) / localStorage token check
 *
 * Human Audit Note:
 *   frontend-web/src/pages/Login.jsx renders <label> without htmlFor and uses
 *   type="text" for both inputs; scoped form input locators avoid brittle XPath
 *   while the ui_contract_audit case explicitly flags the SRS mismatch.
 */
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { test, expect } = require('@playwright/test');

const DATA_FILE = path.resolve(__dirname, './sample_fr02_data.csv');
const testData = parse(fs.readFileSync(DATA_FILE, 'utf-8'), {
  columns: true,
  skip_empty_lines: true,
  trim: true,
});

const WEB_URL = process.env.WEB_URL || 'http://localhost:5173';
const API_URL = process.env.API_URL || 'http://localhost:3000';
const STUDENT_ID = '23120312';

async function registerEphemeralUser(request, browserName, caseId, password) {
  const uniqueEmail = `e2e_${caseId.toLowerCase()}_${browserName}_${Date.now()}@eshop.com`;
  const res = await request.post(`${API_URL}/api/register`, {
    data: {
      name: `E2E ${caseId}`,
      email: uniqueEmail,
      password,
    },
  });
  expect(res.ok()).toBeTruthy();
  return uniqueEmail;
}

test.describe('FR-02 Data-Driven Login & Lockout Suite', () => {
  for (const tc of testData) {
    test(`${tc.case_id} [${tc.category}]: ${tc.title}`, async ({ page, request, browserName }) => {
      test.info().annotations.push(
        { type: 'Run by', description: STUDENT_ID },
        { type: 'Timestamp', description: new Date().toISOString() },
        { type: 'Feature', description: tc.feature_id },
        { type: 'Case ID', description: tc.case_id }
      );

      let targetEmail = tc.email;
      const ephemeralPassword = 'ValidUser123!';
      if (tc.use_ephemeral_user === 'true') {
        targetEmail = await registerEphemeralUser(request, browserName, tc.case_id, ephemeralPassword);
      }

      await page.goto(`${WEB_URL}/login`);
      await expect(page).toHaveURL(/\/login$/); // Pattern 1: URL assertion

      const emailInput = page.locator('form input').nth(0);
      const passwordInput = page.locator('form input').nth(1);
      const submitBtn = page.getByRole('button', { name: 'Sign In' });

      await expect(emailInput).toBeVisible(); // Pattern 2: visibility assertion
      await expect(submitBtn).toBeVisible();

      if (tc.expected_outcome === 'validation_blocked') {
        await expect(emailInput).toHaveAttribute('required', ''); // Pattern 3: attribute assertion
        await expect(passwordInput).toHaveAttribute('required', '');
        await submitBtn.click();
        await expect(page).toHaveURL(/\/login$/);
        return;
      }

      if (tc.expected_outcome === 'ui_contract_audit') {
        // Pattern 3 & 4: SRS FR-02 / FR-21 / FR-22 DOM contract assertions
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(emailInput).toHaveAttribute('type', 'email');
        await expect(passwordInput).toHaveAttribute('type', 'password');
        return;
      }

      const attempts = Number(tc.attempt_count || 1);
      for (let i = 0; i < attempts; i += 1) {
        const attemptPass =
          tc.expected_outcome === 'locked_blocks_valid' ? 'WrongTriggerPass!' : tc.password;
        await emailInput.fill(targetEmail);
        await passwordInput.fill(attemptPass);
        const loginRespPromise = page.waitForResponse(
          (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
        );
        await submitBtn.click();
        await loginRespPromise;
      }

      if (tc.expected_outcome === 'login_success') {
        await expect(page).toHaveURL(`${WEB_URL}/`); // Pattern 1
        await expect(page.locator('header')).toContainText(tc.expected_text); // Pattern 2
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeTruthy(); // Pattern 4
      } else if (tc.expected_outcome === 'account_locked') {
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.locator('div.bg-red-100')).toBeVisible();
        await emailInput.fill(targetEmail);
        await passwordInput.fill(ephemeralPassword);
        const probeRespPromise = page.waitForResponse(
          (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
        );
        await submitBtn.click();
        const probeResp = await probeRespPromise;
        expect(probeResp.status()).toBe(403);
        const probeBody = await probeResp.json();
        expect(probeBody.error || '').toContain(tc.expected_text);
      } else if (tc.expected_outcome === 'locked_blocks_valid') {
        await emailInput.fill(targetEmail);
        await passwordInput.fill(ephemeralPassword);
        const lockedRespPromise = page.waitForResponse(
          (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
        );
        await submitBtn.click();
        const lockedResp = await lockedRespPromise;
        expect(lockedResp.status()).toBe(403);
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.locator('div.bg-red-100')).toBeVisible();
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeNull();
      } else {
        await expect(page).toHaveURL(/\/login$/);
        const errorBanner = page.locator('div.bg-red-100');
        await expect(errorBanner).toBeVisible();
        if (tc.expected_text) {
          await expect(errorBanner).toContainText(tc.expected_text);
        }
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeNull();
      }
    });
  }
});
