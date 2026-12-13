// Stage 2: Data-Driven Refactor (FR-02: Login & Lockout)
// Refactored from Stage 1:
// - Loads external data/fr02_login.json (no inline test arrays).
// - Adds >= 3 distinct assertion patterns (toHaveURL, toBeVisible, toContainText, toHaveAttribute, toHaveCount, expect(status).toBe).
// - Still retains unreviewed AI locator/timing assumptions (getByLabel, 'Đăng nhập' button, fixed waitForTimeout, no admin DB polling).

const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const DATA_CANDIDATES = [
  path.resolve(process.cwd(), 'data/fr02_login.json'),
  path.resolve(__dirname, '../data/fr02_login.json'),
  path.resolve(__dirname, '../../data/fr02_login.json'),
];
const DATA_PATH = DATA_CANDIDATES.find((candidate) => fs.existsSync(candidate));
if (!DATA_PATH) {
  throw new Error(`Missing data/fr02_login.json in: ${DATA_CANDIDATES.join(', ')}`);
}
const suiteData = JSON.parse(fs.readFileSync(DATA_PATH, 'utf-8'));

const WEB_URL = process.env.BASE_URL || suiteData.config.webUrl;
const API_URL = process.env.API_URL || suiteData.config.apiUrl;

test.describe('FR-02 Data-Driven Login Suite (v2)', () => {
  for (const tc of suiteData.testCases) {
    test(`${tc.caseId} [${tc.category}]: ${tc.title}`, async ({ page, request, browserName }) => {
      test.info().annotations.push(
        { type: 'Run by', description: suiteData.studentId },
        { type: 'Timestamp', description: new Date().toISOString() },
        { type: 'Feature', description: suiteData.featureId },
        { type: 'Case ID', description: tc.caseId }
      );

      let targetEmail = tc.email || '';
      if (tc.useEphemeralUser) {
        targetEmail = `v2_${tc.caseId.toLowerCase()}_${browserName}_${Date.now()}@eshop.com`;
        const regRes = await request.post(`${API_URL}/api/register`, {
          data: {
            name: tc.registeredName || `User ${tc.caseId}`,
            email: targetEmail,
            password: tc.registeredPassword,
          },
        });
        expect(regRes.status()).toBe(200);
      } else if (tc.dynamicMissingEmailPrefix) {
        targetEmail = `${tc.dynamicMissingEmailPrefix}_${browserName}_${Date.now()}@eshop.com`;
      }

      await page.goto(`${WEB_URL}${suiteData.config.loginPath}`);
      await expect(page).toHaveURL(/\/login$/);

      const emailInput = page.getByLabel(/Email/i);
      const passwordInput = page.getByLabel(/Mật khẩu/i);
      const submitBtn = page.getByRole('button', { name: 'Đăng nhập' });

      if (tc.mode === 'ui_heading_and_button') {
        await expect(page.locator('h1')).toHaveCount(tc.expectedHeadingCount);
        await expect(page.locator('h1')).toContainText(tc.expectedHeadingText);
        await expect(submitBtn).toHaveText(tc.expectedButtonText);
        return;
      }

      if (tc.mode === 'ui_inputs_and_labels') {
        await expect(emailInput).toHaveAttribute('type', tc.expectedEmailType);
        await expect(passwordInput).toHaveAttribute('type', tc.expectedPasswordType);
        return;
      }

      await expect(emailInput).toBeVisible();
      await expect(passwordInput).toBeVisible();

      if (tc.mode === 'required_validation') {
        await expect(emailInput).toHaveAttribute('required', '');
        await expect(passwordInput).toHaveAttribute('required', '');
        await submitBtn.click();
        await expect(page).toHaveURL(/\/login$/);
        return;
      }

      const attempts = tc.wrongAttempts || tc.wrongAttemptsBeforeValid || 1;
      for (let i = 0; i < attempts; i += 1) {
        await emailInput.fill(targetEmail);
        await passwordInput.fill(tc.password || '');
        await submitBtn.click();
        await page.waitForTimeout(800);
      }

      if (tc.mode === 'login_success') {
        await expect(page).toHaveURL(`${WEB_URL}/`);
        await expect(page.locator('header')).toContainText(tc.expectedHeaderText);
      } else {
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.locator('.bg-red-100')).toBeVisible();
      }
    });
  }
});
