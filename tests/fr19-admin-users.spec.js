/**
 * Stage 2: Data-Driven Refactored Suite for FR-19 (User Management - Admin)
 * Student ID: 23120312
 *
 * Improvements over Stage 1:
 *  - Loads external test cases from data/fr19_admin_users.json (zero inline data arrays)
 *  - Targets Web Admin URL http://localhost:5174 explicitly
 *  - Uses >= 3 distinct assertion patterns (toHaveURL, toBeVisible, toContainText, toHaveCount, toBeDisabled, toHaveAttribute)
 *  - Attaches Run by: 23120312 and ISO-8601 annotations
 *
 * Remaining gaps fixed in Stage 3 (Human Review):
 *  - Still contains waitForTimeout(500) after login/delete instead of waitForResponse
 *  - Uses substring hasText row matching instead of exact email cell matching
 *  - Missing try/finally cleanup for ephemeral temp users and omits soft-assertion breakdown on multi-check UI contract
 */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const DATA_FILE = [
  path.resolve(__dirname, '../../data/fr19_admin_users.json'),
  path.resolve(__dirname, '../data/fr19_admin_users.json'),
  path.resolve(process.cwd(), 'data/fr19_admin_users.json'),
].find((p) => fs.existsSync(p));

if (!DATA_FILE) {
  throw new Error(`Unable to locate data/fr19_admin_users.json from ${__dirname}`);
}

const dataset = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const ADMIN_URL = process.env.ADMIN_URL || dataset.admin_url || 'http://localhost:5174';
const API_URL = process.env.API_URL || dataset.api_url || 'http://localhost:3000';
const STUDENT_ID = dataset.student_id || '23120312';

async function registerUser(request, prefix, name, password) {
  const email = `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}@eshop.com`;
  const res = await request.post(`${API_URL}/api/register`, {
    data: { name, email, password },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  return { id: body.id, name, email, password };
}

async function loginWebAdmin(page, email, password) {
  await page.goto(`${ADMIN_URL}/`);
  await expect(page).toHaveURL(`${ADMIN_URL}/`); // Pattern 1: URL
  await page.getByPlaceholder('Email').fill(email);
  await page.getByPlaceholder('Password').fill(password);
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await page.waitForTimeout(500);
}

test.describe('FR-19 Admin User Management (Stage 2 Data-Driven)', () => {
  for (const tc of dataset.cases) {
    test(`${tc.case_id} [${tc.category}]: ${tc.title}`, async ({ page, request, browserName }) => {
      test.info().annotations.push(
        { type: 'Run by', description: STUDENT_ID },
        { type: 'Timestamp', description: new Date().toISOString() },
        { type: 'Feature', description: tc.feature_id },
        { type: 'Case ID', description: tc.case_id }
      );

      const adminCreds = dataset.seeded_accounts.admin;

      if (tc.action === 'admin_login_dashboard') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await expect(page.locator('h1')).toBeVisible(); // Pattern 2: visibility
        await expect(page.locator('h1')).toContainText(tc.expected_heading); // Pattern 3: content
        await expect(page.locator('h1')).toHaveCount(1); // Pattern 4: count
        return;
      }

      if (tc.action === 'users_tab_navigation') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        const nav = page.locator('ul li', { hasText: tc.nav_label });
        await nav.click();
        await expect(page.getByRole('heading', { name: tc.expected_heading })).toBeVisible();
        await expect(nav).toHaveAttribute('class', new RegExp(tc.expected_active_class)); // Pattern 5: attribute
        return;
      }

      if (tc.action === 'no_sensitive_fields_exposed') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        await expect(page.locator('table thead tr')).not.toContainText(/password|reset_token/i);
        return;
      }

      if (tc.action === 'utf8_user_display') {
        const temp = await registerUser(
          request,
          `${tc.utf8_user_profile.email_prefix}_${browserName}`,
          tc.utf8_user_profile.name,
          tc.utf8_user_profile.password
        );
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        await expect(page.locator('table tbody tr', { hasText: temp.email })).toBeVisible();
        return;
      }

      if (tc.action === 'phone_column_parity') {
        const temp = await registerUser(
          request,
          `fr19_phone_${browserName}`,
          tc.profile_update.name,
          'PhonePass123!'
        );
        const loginRes = await request.post(`${API_URL}/api/login`, {
          data: { email: temp.email, password: temp.password },
        });
        const { token } = await loginRes.json();
        await request.put(`${API_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
          data: tc.profile_update,
        });
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        const row = page.locator('table tbody tr', { hasText: temp.email });
        await expect(row.locator('td').nth(4)).toContainText(tc.profile_update.phone);
        return;
      }

      if (tc.action === 'delete_user_success') {
        const temp = await registerUser(
          request,
          `${tc.target_user_profile.email_prefix}_${browserName}`,
          tc.target_user_profile.name,
          tc.target_user_profile.password
        );
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        const row = page.locator('table tbody tr', { hasText: temp.email });
        await expect(row).toHaveCount(1);
        await row.getByRole('button', { name: 'Xóa', exact: true }).click();
        await page.waitForTimeout(500);
        await expect(row).toHaveCount(0);
        return;
      }

      if (tc.action === 'self_delete_ui_disabled') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        const selfRow = page.locator('table tbody tr', { hasText: adminCreds.email });
        await expect(selfRow.getByRole('button', { name: 'Xóa', exact: true })).toBeDisabled(); // Pattern 6: disabled
        return;
      }

      if (tc.action === 'self_delete_temp_admin_blocked') {
        const temp = await registerUser(
          request,
          `${tc.temp_admin_profile.email_prefix}_${browserName}`,
          tc.temp_admin_profile.name,
          tc.temp_admin_profile.password
        );
        const login1 = await request.post(`${API_URL}/api/login`, {
          data: { email: temp.email, password: temp.password },
        });
        const { token: uToken } = await login1.json();
        await request.put(`${API_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${uToken}` },
          data: { ...tc.temp_admin_profile, role: 'admin' },
        });
        const login2 = await request.post(`${API_URL}/api/login`, {
          data: { email: temp.email, password: temp.password },
        });
        const { token: aToken } = await login2.json();
        const delRes = await request.delete(`${API_URL}/api/admin/users/${temp.id}`, {
          headers: { Authorization: `Bearer ${aToken}` },
        });
        expect(tc.expected_statuses).toContain(delRes.status());
        return;
      }

      if (tc.action === 'non_admin_ui_login_blocked') {
        const temp = await registerUser(
          request,
          `${tc.regular_user_profile.email_prefix}_${browserName}`,
          tc.regular_user_profile.name,
          tc.regular_user_profile.password
        );
        await page.goto(`${ADMIN_URL}/`);
        let dialogMsg = '';
        page.once('dialog', async (d) => {
          dialogMsg = d.message();
          await d.accept();
        });
        await page.getByPlaceholder('Email').fill(temp.email);
        await page.getByPlaceholder('Password').fill(temp.password);
        await page.getByRole('button', { name: 'Login', exact: true }).click();
        await page.waitForTimeout(500);
        expect(dialogMsg).toContain(tc.expected_dialog_text);
        return;
      }

      if (tc.action === 'non_admin_api_rbac') {
        const caller = await registerUser(request, `fr19_caller_${browserName}`, 'Caller', 'Caller123!');
        const loginRes = await request.post(`${API_URL}/api/login`, {
          data: { email: caller.email, password: caller.password },
        });
        const { token } = await loginRes.json();
        const getRes = await request.get(`${API_URL}/api/admin/users`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(tc.expected_statuses).toContain(getRes.status());
        return;
      }

      if (tc.action === 'unauthenticated_access_blocked') {
        const unauthRes = await request.get(`${API_URL}/api/admin/users`);
        expect(unauthRes.status()).toBe(tc.expected_unauth_status);
        await page.goto(`${ADMIN_URL}/`);
        await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
        return;
      }

      if (tc.action === 'delete_requires_confirmation') {
        const temp = await registerUser(
          request,
          `${tc.target_user_profile.email_prefix}_${browserName}`,
          tc.target_user_profile.name,
          tc.target_user_profile.password
        );
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        let confirmShown = false;
        page.once('dialog', async (d) => {
          confirmShown = true;
          await d.dismiss();
        });
        await page.locator('table tbody tr', { hasText: temp.email }).getByRole('button', { name: 'Xóa', exact: true }).click();
        await page.waitForTimeout(500);
        expect(confirmShown).toBe(true);
        return;
      }

      if (tc.action === 'row_checkbox_toggle') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        const cb = page.locator('table tbody tr', { hasText: tc.target_email }).locator('input[type="checkbox"]');
        await expect(cb).toHaveAttribute('type', 'checkbox');
        await cb.check();
        await expect(cb).toBeChecked();
        return;
      }

      if (tc.action === 'header_select_all_checkbox') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        await page.locator('table thead input[type="checkbox"]').check();
        await expect(page.locator('table tbody input[type="checkbox"]').first()).toBeChecked();
        return;
      }

      if (tc.action === 'ui_srs_login_and_error_feedback') {
        await page.goto(`${ADMIN_URL}/`);
        await expect(page.locator('h1')).toHaveCount(tc.expected_h1_count);
        await expect(page.getByPlaceholder('Email')).toHaveAttribute('type', tc.expected_email_type);
        return;
      }

      if (tc.action === 'ui_srs_authenticated_and_logout') {
        await loginWebAdmin(page, adminCreds.email, adminCreds.password);
        await page.locator('ul li', { hasText: tc.nav_label }).click();
        await expect(page.locator('h1')).toHaveCount(tc.expected_h1_count);
        const logoutBtn = page.locator('ul li', { hasText: tc.logout_label });
        await expect(logoutBtn).toContainText(tc.logout_label);
        await logoutBtn.click();
        await expect(page.getByRole('heading', { name: tc.expected_login_heading })).toBeVisible();
      }
    });
  }
});
