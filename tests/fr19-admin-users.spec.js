/**
 * Stage 3: Human-Reviewed & Hardened Playwright E2E Suite for FR-19 (User Management - Admin)
 * Student ID: 23120312
 *
 * Human Audit Fixes Applied over Stage 1 & Stage 2:
 *  1. Targets Web Admin explicitly at http://localhost:5174 (playwright.config.js baseURL is :5173).
 *  2. Zero inline test data arrays; loads all 16 cases dynamically from data/fr19_admin_users.json.
 *  3. Zero arbitrary waitForTimeout() calls; synchronizes deterministically via waitForResponse()
 *     for /api/login, /api/admin/users, and DELETE /api/admin/users/:id, plus waitForEvent('dialog').
 *  4. Protects seeded accounts (admin@eshop.com id=1, test@eshop.com id=2) across Chromium/Firefox/WebKit:
 *     all destructive, phone-update, RBAC, and self-delete tests register unique ephemeral users via
 *     POST http://localhost:3000/api/register and clean up in try/finally blocks.
 *  5. Matches exact email cell (td:nth-child(3)) to eliminate substring row collisions.
 *  6. Preserves strict SRS FR-12 / FR-19 / FR-21..24 / SEC-01..03 assertions so genuine SUT defects
 *     fail loudly with clear diagnostic messages and failure screenshots.
 *
 * Assertion Patterns Used (>= 3 required, 8 implemented):
 *  - expect(page).toHaveURL(...)
 *  - expect(locator).toBeVisible()
 *  - expect(locator).toContainText(...) / not.toContainText(...)
 *  - expect(locator).toHaveCount(...)
 *  - expect(locator).toBeDisabled()
 *  - expect(locator).toHaveAttribute(...)
 *  - expect(locator).toBeChecked() / not.toBeChecked()
 *  - expect(status).toBe(...) / expect(statuses).toContain(...)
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

let seqCounter = 0;

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function uniqueEmail(prefix, browserName) {
  seqCounter += 1;
  return `${prefix}_${browserName}_${Date.now()}_${seqCounter}@eshop.com`;
}

async function registerTempUser(request, browserName, prefix, name, password) {
  const email = uniqueEmail(prefix, browserName);
  const res = await request.post(`${API_URL}/api/register`, {
    data: { name, email, password },
  });
  expect(res.status(), `Failed to register temp user ${email}`).toBe(200);
  const body = await res.json();
  expect(body.id).toBeTruthy();
  return { id: body.id, name, email, password };
}

async function apiLogin(request, email, password) {
  const res = await request.post(`${API_URL}/api/login`, {
    data: { email, password },
  });
  expect(res.status(), `API login failed for ${email}`).toBe(200);
  return res.json();
}

async function cleanupUserAsAdmin(request, userId) {
  if (!userId) return;
  try {
    const adminCreds = dataset.seeded_accounts.admin;
    const { token } = await apiLogin(request, adminCreds.email, adminCreds.password);
    await request.delete(`${API_URL}/api/admin/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Best-effort cleanup if user was already deleted during test execution
  }
}

async function loginToWebAdmin(page, email, password) {
  await page.goto(`${ADMIN_URL}/`);
  await expect(page).toHaveURL(`${ADMIN_URL}/`);

  const emailInput = page.getByPlaceholder('Email');
  const passwordInput = page.getByPlaceholder('Password');
  const loginBtn = page.getByRole('button', { name: 'Login', exact: true });

  await expect(emailInput).toBeVisible();
  await expect(passwordInput).toBeVisible();
  await expect(loginBtn).toBeVisible();

  await emailInput.fill(email);
  await passwordInput.fill(password);

  const loginRespPromise = page.waitForResponse(
    (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
  );
  const usersRespPromise = page.waitForResponse(
    (res) => res.url().endsWith('/api/admin/users') && res.request().method() === 'GET'
  );

  await loginBtn.click();

  const loginResp = await loginRespPromise;
  expect(loginResp.status()).toBe(200);
  const loginBody = await loginResp.json();
  const usersResp = await usersRespPromise;
  expect([200, 304]).toContain(usersResp.status());
  let usersList;
  if (usersResp.status() === 200) {
    usersList = await usersResp.json();
  } else {
    const apiUsersRes = await page.request.get(`${API_URL}/api/admin/users`, {
      headers: { Authorization: `Bearer ${loginBody.token}` },
    });
    expect(apiUsersRes.status()).toBe(200);
    usersList = await apiUsersRes.json();
  }
  return {
    loginBody,
    usersList,
  };
}

async function openUsersTab(page, navLabel = 'Người dùng') {
  const usersNav = page.locator('ul li').filter({ hasText: new RegExp(`^${escapeRegExp(navLabel)}$`) });
  await expect(usersNav).toBeVisible();
  await usersNav.click();
  await expect(page.getByRole('heading', { name: 'Quản lý Người dùng' })).toBeVisible();
  await expect(page.locator('table')).toBeVisible();
  return usersNav;
}

function getUserRowByExactEmail(page, email) {
  return page.locator('table tbody tr').filter({
    has: page.locator('td:nth-child(3)', {
      hasText: new RegExp(`^${escapeRegExp(email)}$`),
    }),
  });
}

test.describe('FR-19 Admin User Management Suite (Human-Reviewed)', () => {
  for (const tc of dataset.cases) {
    test(`${tc.case_id} [${tc.category}]: ${tc.title}`, async ({ page, request, browserName }) => {
      test.info().annotations.push(
        { type: 'Run by', description: STUDENT_ID },
        { type: 'Timestamp', description: new Date().toISOString() },
        { type: 'Feature', description: tc.feature_id },
        { type: 'Case ID', description: tc.case_id },
        { type: 'SRS Ref', description: tc.srs_ref }
      );

      const adminCreds = dataset.seeded_accounts.admin;
      const createdIds = [];

      try {
        if (tc.action === 'admin_login_dashboard') {
          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);

          const adminHeading = page.locator('h1');
          await expect(adminHeading).toHaveCount(1);
          await expect(adminHeading).toBeVisible();
          await expect(adminHeading).toContainText(tc.expected_heading);
          await expect(page.getByRole('heading', { name: tc.expected_sub_heading })).toBeVisible();

          const adminToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
          expect(adminToken).toBeTruthy();
          return;
        }

        if (tc.action === 'users_tab_navigation') {
          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          const usersNav = await openUsersTab(page, tc.nav_label);

          await expect(usersNav).toHaveAttribute('class', new RegExp(tc.expected_active_class));
          const headerRow = page.locator('table thead tr');
          await expect(headerRow).toBeVisible();
          for (const colTitle of tc.expected_headers) {
            await expect(headerRow).toContainText(colTitle);
          }
          return;
        }

        if (tc.action === 'no_sensitive_fields_exposed') {
          const { usersList } = await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          expect(Array.isArray(usersList)).toBe(true);
          expect(usersList.length).toBeGreaterThanOrEqual(2);
          for (const userObj of usersList) {
            for (const forbiddenField of tc.forbidden_api_fields) {
              expect(userObj).not.toHaveProperty(forbiddenField);
            }
          }

          const usersTable = page.locator('table');
          await expect(usersTable.locator('thead tr')).not.toContainText(/password|mật khẩu|reset_token/i);
          for (const secret of tc.forbidden_text_patterns) {
            await expect(usersTable).not.toContainText(secret);
          }
          for (const seededEmail of tc.expected_seeded_emails) {
            await expect(getUserRowByExactEmail(page, seededEmail)).toHaveCount(1);
          }
          return;
        }

        if (tc.action === 'utf8_user_display') {
          const tempUser = await registerTempUser(
            request,
            browserName,
            tc.utf8_user_profile.email_prefix,
            tc.utf8_user_profile.name,
            tc.utf8_user_profile.password
          );
          createdIds.push(tempUser.id);

          const { usersList } = await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const apiRecord = usersList.find((u) => u.id === tempUser.id);
          expect(apiRecord).toBeTruthy();
          expect(apiRecord.name).toBe(tc.utf8_user_profile.name);
          expect(apiRecord.email).toBe(tempUser.email);

          const userRow = getUserRowByExactEmail(page, tempUser.email);
          await expect(userRow).toHaveCount(1);
          await expect(userRow).toBeVisible();
          await expect(userRow).toContainText(tempUser.email);
          await expect(userRow).toContainText('user');

          for (const viLabel of tc.expected_ui_labels) {
            await expect(page.locator('body')).toContainText(viLabel);
          }
          return;
        }

        if (tc.action === 'phone_column_parity') {
          const tempUser = await registerTempUser(
            request,
            browserName,
            'fr19_phone',
            tc.profile_update.name,
            'PhoneParity123!'
          );
          createdIds.push(tempUser.id);

          const { token } = await apiLogin(request, tempUser.email, tempUser.password);
          const updateRes = await request.put(`${API_URL}/api/users/me`, {
            headers: { Authorization: `Bearer ${token}` },
            data: tc.profile_update,
          });
          expect(updateRes.status()).toBe(200);

          const meRes = await request.get(`${API_URL}/api/users/me`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          expect(meRes.status()).toBe(200);
          const meBody = await meRes.json();
          expect(meBody.phone).toBe(tc.profile_update.phone);

          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const row = getUserRowByExactEmail(page, tempUser.email);
          await expect(row).toHaveCount(1);
          const phoneCell = row.locator('td').nth(4);
          await expect(phoneCell).toBeVisible();
          // Exposes BUG-FR19-02: backend GET /api/admin/users omits `phone` from SELECT query
          await expect(
            phoneCell,
            'BUG-FR19-02: Expected Số ĐT cell to display saved user phone from GET /api/admin/users'
          ).toContainText(tc.profile_update.phone, { timeout: 2000 });
          return;
        }

        if (tc.action === 'delete_user_success') {
          const tempUser = await registerTempUser(
            request,
            browserName,
            tc.target_user_profile.email_prefix,
            tc.target_user_profile.name,
            tc.target_user_profile.password
          );
          createdIds.push(tempUser.id);

          const { loginBody } = await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const targetRow = getUserRowByExactEmail(page, tempUser.email);
          await expect(targetRow).toHaveCount(1);
          await expect(targetRow).toContainText(String(tempUser.id));

          // Passive guard in case a confirm dialog is introduced in future builds
          page.once('dialog', async (dialog) => {
            await dialog.accept();
          });

          const delRespPromise = page.waitForResponse(
            (res) =>
              res.url().includes(`/api/admin/users/${tempUser.id}`) &&
              res.request().method() === 'DELETE'
          );
          const refreshUsersPromise = page.waitForResponse(
            (res) => res.url().endsWith('/api/admin/users') && res.request().method() === 'GET'
          );

          await targetRow.getByRole('button', { name: 'Xóa', exact: true }).click();

          const delResp = await delRespPromise;
          expect(delResp.status()).toBe(tc.expected_delete_status);
          const refreshResp = await refreshUsersPromise;
          expect([200, 304]).toContain(refreshResp.status());

          await expect(getUserRowByExactEmail(page, tempUser.email)).toHaveCount(0);

          // Reload page and verify DB persistence + seeded accounts preservation
          const reloadUsersPromise = page.waitForResponse(
            (res) => res.url().endsWith('/api/admin/users') && res.request().method() === 'GET'
          );
          await page.reload();
          const reloadUsersResp = await reloadUsersPromise;
          expect([200, 304]).toContain(reloadUsersResp.status());
          const dbCheckRes = await request.get(`${API_URL}/api/admin/users`, {
            headers: { Authorization: `Bearer ${loginBody.token}` },
          });
          expect(dbCheckRes.status()).toBe(200);
          const postReloadUsers = await dbCheckRes.json();
          expect(postReloadUsers.some((u) => u.id === tempUser.id)).toBe(false);

          await openUsersTab(page, tc.nav_label);
          await expect(getUserRowByExactEmail(page, tempUser.email)).toHaveCount(0);
          for (const preservedEmail of tc.preserved_seeded_emails) {
            await expect(getUserRowByExactEmail(page, preservedEmail)).toHaveCount(1);
          }
          return;
        }

        if (tc.action === 'self_delete_ui_disabled') {
          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const selfRow = getUserRowByExactEmail(page, adminCreds.email);
          await expect(selfRow).toHaveCount(1);
          const selfDeleteBtn = selfRow.getByRole('button', { name: 'Xóa', exact: true });
          await expect(selfDeleteBtn).toBeVisible();
          // Exposes BUG-FR19-01: UI renders enabled Xóa button for currently logged-in admin
          await expect(
            selfDeleteBtn,
            'BUG-FR19-01: Xóa button must be disabled for currently logged-in admin account'
          ).toBeDisabled({ timeout: 2000 });
          return;
        }

        if (tc.action === 'self_delete_temp_admin_blocked') {
          const tempUser = await registerTempUser(
            request,
            browserName,
            tc.temp_admin_profile.email_prefix,
            tc.temp_admin_profile.name,
            tc.temp_admin_profile.password
          );
          createdIds.push(tempUser.id);

          const firstLogin = await apiLogin(request, tempUser.email, tempUser.password);
          const escalateRes = await request.put(`${API_URL}/api/users/me`, {
            headers: { Authorization: `Bearer ${firstLogin.token}` },
            data: {
              name: tc.temp_admin_profile.name,
              shipping_address: tc.temp_admin_profile.shipping_address,
              phone: tc.temp_admin_profile.phone,
              role: 'admin',
            },
          });
          expect(escalateRes.status()).toBe(200);

          const escalatedLogin = await apiLogin(request, tempUser.email, tempUser.password);
          expect(escalatedLogin.user.role).toBe('admin');

          await loginToWebAdmin(page, tempUser.email, tempUser.password);
          await openUsersTab(page, tc.nav_label);

          const selfRow = getUserRowByExactEmail(page, tempUser.email);
          await expect(selfRow).toHaveCount(1);

          page.once('dialog', async (dialog) => {
            await dialog.accept();
          });
          const selfDelPromise = page.waitForResponse(
            (res) =>
              res.url().includes(`/api/admin/users/${tempUser.id}`) &&
              res.request().method() === 'DELETE'
          );

          await selfRow.getByRole('button', { name: 'Xóa', exact: true }).click();
          const selfDelResp = await selfDelPromise;

          // Exposes BUG-FR19-01: backend DELETE /api/admin/users/:id allows self-deletion (returns 200)
          expect(
            tc.expected_statuses,
            `BUG-FR19-01: Expected self-deletion of temp admin id=${tempUser.id} to be rejected (400/403), got ${selfDelResp.status()}`
          ).toContain(selfDelResp.status());
          return;
        }

        if (tc.action === 'non_admin_ui_login_blocked') {
          const regularUser = await registerTempUser(
            request,
            browserName,
            tc.regular_user_profile.email_prefix,
            tc.regular_user_profile.name,
            tc.regular_user_profile.password
          );
          createdIds.push(regularUser.id);

          await page.goto(`${ADMIN_URL}/`);
          await expect(page).toHaveURL(`${ADMIN_URL}/`);

          await page.getByPlaceholder('Email').fill(regularUser.email);
          await page.getByPlaceholder('Password').fill(regularUser.password);

          const dialogPromise = page.waitForEvent('dialog');
          const loginRespPromise = page.waitForResponse(
            (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
          );

          await page.getByRole('button', { name: 'Login', exact: true }).click();

          const loginResp = await loginRespPromise;
          expect(loginResp.status()).toBe(200);
          const dialog = await dialogPromise;
          expect(dialog.message()).toContain(tc.expected_dialog_text);
          await dialog.accept();

          await expect(page.getByRole('heading', { name: tc.expected_heading })).toBeVisible();
          const adminToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
          expect(adminToken).toBeNull();
          return;
        }

        if (tc.action === 'non_admin_api_rbac') {
          const caller = await registerTempUser(request, browserName, 'fr19_rbac_caller', 'RBAC Caller', 'RbacCaller123!');
          const target = await registerTempUser(request, browserName, 'fr19_rbac_target', 'RBAC Target', 'RbacTarget123!');
          createdIds.push(caller.id, target.id);

          const { token: userToken, user } = await apiLogin(request, caller.email, caller.password);
          expect(user.role).toBe('user');

          const getUsersRes = await request.get(`${API_URL}/api/admin/users`, {
            headers: { Authorization: `Bearer ${userToken}` },
          });
          // Exposes BUG-FR19-03: backend checks JWT validity only, omitting req.user.role === 'admin'
          expect.soft(
            tc.expected_statuses,
            `BUG-FR19-03 (FR-12/SEC-03): Expected GET /api/admin/users with non-admin JWT to return 403, got ${getUsersRes.status()}`
          ).toContain(getUsersRes.status());

          const delUserRes = await request.delete(`${API_URL}/api/admin/users/${target.id}`, {
            headers: { Authorization: `Bearer ${userToken}` },
          });
          expect.soft(
            tc.expected_statuses,
            `BUG-FR19-03 (FR-12/SEC-03): Expected DELETE /api/admin/users/${target.id} with non-admin JWT to return 403, got ${delUserRes.status()}`
          ).toContain(delUserRes.status());
          return;
        }

        if (tc.action === 'unauthenticated_access_blocked') {
          const noAuthGet = await request.get(`${API_URL}/api/admin/users`);
          expect(noAuthGet.status()).toBe(tc.expected_unauth_status);

          const noAuthDel = await request.delete(`${API_URL}/api/admin/users/999999`);
          expect(noAuthDel.status()).toBe(tc.expected_unauth_status);

          const badJwtGet = await request.get(`${API_URL}/api/admin/users`, {
            headers: { Authorization: `Bearer ${tc.invalid_token}` },
          });
          expect(badJwtGet.status()).toBe(tc.expected_invalid_status);

          await page.goto(`${ADMIN_URL}/`);
          await expect(page).toHaveURL(tc.expected_url);
          await expect(page.getByRole('heading', { name: 'Admin Login' })).toBeVisible();
          await expect(page.locator('table tbody tr')).toHaveCount(0);
          return;
        }

        if (tc.action === 'delete_requires_confirmation') {
          const tempUser = await registerTempUser(
            request,
            browserName,
            tc.target_user_profile.email_prefix,
            tc.target_user_profile.name,
            tc.target_user_profile.password
          );
          createdIds.push(tempUser.id);

          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const targetRow = getUserRowByExactEmail(page, tempUser.email);
          await expect(targetRow).toHaveCount(1);

          let confirmPromptShown = false;
          page.once('dialog', async (dialog) => {
            confirmPromptShown = true;
            await dialog.dismiss();
          });

          const modalLocator = page.locator('[role="dialog"], [aria-modal="true"]').first();
          const delRespPromise = page.waitForResponse(
            (res) =>
              res.url().includes(`/api/admin/users/${tempUser.id}`) &&
              res.request().method() === 'DELETE'
          );

          await targetRow.getByRole('button', { name: 'Xóa', exact: true }).click();
          await Promise.race([
            delRespPromise,
            modalLocator
              .waitFor({ state: 'visible', timeout: 5000 })
              .then(() => {
                confirmPromptShown = true;
              })
              .catch(() => {}),
          ]);

          // Exposes BUG-FR19-04: clicking Xóa immediately deletes without confirmation prompt
          expect(
            confirmPromptShown,
            'BUG-FR19-04: Expected confirmation dialog or modal before destructive user deletion'
          ).toBe(true);
          return;
        }

        if (tc.action === 'row_checkbox_toggle') {
          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const row = getUserRowByExactEmail(page, tc.target_email);
          await expect(row).toHaveCount(1);
          const checkbox = row.locator('td').first().locator('input');
          await expect(checkbox).toBeVisible();
          await expect(checkbox).toHaveAttribute('type', 'checkbox');
          await expect(checkbox).not.toBeChecked();

          await checkbox.check();
          await expect(checkbox).toBeChecked();
          await checkbox.uncheck();
          await expect(checkbox).not.toBeChecked();
          return;
        }

        if (tc.action === 'header_select_all_checkbox') {
          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const selectAll = page.locator('table thead th').first().locator('input');
          await expect(selectAll).toBeVisible();
          await expect(selectAll).toHaveAttribute('type', 'checkbox');
          await selectAll.check();
          await expect(selectAll).toBeChecked();

          const rowCheckboxes = page.locator('table tbody tr td:first-child input[type="checkbox"]');
          const count = await rowCheckboxes.count();
          expect(count).toBeGreaterThanOrEqual(2);
          // Exposes BUG-FR19-05: header select-all checkbox is unwired and does not check row checkboxes
          for (let i = 0; i < count; i += 1) {
            await expect(
              rowCheckboxes.nth(i),
              `BUG-FR19-05: Expected row checkbox #${i} to be checked when header select-all is checked`
            ).toBeChecked({ timeout: 1500 });
          }
          return;
        }

        if (tc.action === 'ui_srs_login_and_error_feedback') {
          await page.goto(`${ADMIN_URL}/`);
          await expect(page).toHaveURL(`${ADMIN_URL}/`);

          // FR-21: Single <h1> per page (Login view renders <h2>Admin Login</h2> and 0 <h1>)
          await expect.soft(
            page.locator('h1'),
            'BUG-FR19-06 (FR-21): Admin Login page must have exactly 1 <h1> heading'
          ).toHaveCount(tc.expected_h1_count, { timeout: 1000 });

          const emailInput = page.getByPlaceholder('Email');
          // FR-22: Email input must have type="email"
          await expect.soft(
            emailInput,
            'BUG-FR19-06 (FR-22): Admin Email input must have type="email"'
          ).toHaveAttribute('type', tc.expected_email_type, { timeout: 1000 });

          // FR-21: Vietnamese consistency on submit button
          const formSubmitBtn = page.locator('form button');
          await expect.soft(
            formSubmitBtn,
            'BUG-FR19-06 (FR-21): Admin Login button should use Vietnamese label instead of "Login"'
          ).toContainText(/đăng nhập/i, { timeout: 1000 });

          // FR-22: Error message must appear inline ABOVE submit button (not alert())
          let alertDialogFired = false;
          page.once('dialog', async (dialog) => {
            alertDialogFired = true;
            await dialog.accept();
          });
          await emailInput.fill(tc.invalid_credentials.email);
          await page.getByPlaceholder('Password').fill(tc.invalid_credentials.password);

          const loginRespPromise = page.waitForResponse(
            (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
          );
          await formSubmitBtn.click();
          const loginResp = await loginRespPromise;
          expect(loginResp.status()).toBe(401);

          const inlineError = page.locator('form [role="alert"], form .text-red-500, form .bg-red-100').first();
          await expect.soft(
            inlineError,
            `BUG-FR19-06 (FR-22): Expected inline error above submit button instead of blocking alert() (alertFired=${alertDialogFired})`
          ).toBeVisible({ timeout: 1500 });
          return;
        }

        if (tc.action === 'ui_srs_authenticated_and_logout') {
          await loginToWebAdmin(page, adminCreds.email, adminCreds.password);
          await openUsersTab(page, tc.nav_label);

          const h1 = page.locator('h1');
          await expect(h1).toHaveCount(tc.expected_h1_count);
          await expect(h1).toContainText(tc.expected_h1_text);

          const logoutControl = page
            .locator('ul li')
            .filter({ hasText: new RegExp(`^${escapeRegExp(tc.logout_label)}$`) });
          await expect(logoutControl).toBeVisible();
          await expect(logoutControl).toContainText(tc.logout_label);

          await logoutControl.click();
          await expect(page.getByRole('heading', { name: tc.expected_login_heading })).toBeVisible();

          const tokenAfterLogout = await page.evaluate(() => window.localStorage.getItem('adminToken'));
          expect(tokenAfterLogout).toBeNull();
          return;
        }

        throw new Error(`Unhandled test case action: ${tc.action}`);
      } finally {
        for (const id of createdIds) {
          await cleanupUserAsAdmin(request, id);
        }
      }
    });
  }
});
