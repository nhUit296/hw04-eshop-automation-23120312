/**
 * Stage 1: Initial AI-Generated Draft for FR-19 (User Management - Admin)
 * Student ID: 23120312
 *
 * NOTE: Intentionally captures realistic raw AI mistakes before data-driven refactoring
 * and human review:
 *  - Assumes baseURL :5173 or /admin route instead of explicit Web Admin http://localhost:5174
 *  - Uses unverified getByLabel('Email') / getByRole('link', { name: 'Users' }) locators
 *  - Uses arbitrary waitForTimeout sleeps
 *  - Assumes confirmation modal exists when clicking Delete and deletes seeded test@eshop.com directly
 *  - Hardcodes inline scenario steps instead of loading external JSON test data
 */
const { test, expect } = require('@playwright/test');

test.describe('FR-19 Admin User Management (Stage 1 Raw AI Draft)', () => {
  test('Admin can view and delete user from Users page', async ({ page }) => {
    // Raw AI mistake: uses default baseURL (:5173) with /admin instead of http://localhost:5174
    await page.goto('/admin');

    // Raw AI mistake: Admin Login inputs have no <label for=...>, only placeholders
    await page.getByLabel('Email').fill('admin@eshop.com');
    await page.getByLabel('Password').fill('Admin123!');
    await page.getByRole('button', { name: 'Login' }).click();

    await page.waitForTimeout(1500);

    // Raw AI mistake: sidebar uses <li>Người dùng</li>, not a link named 'Users'
    await page.getByRole('link', { name: 'Users' }).click();
    await expect(page.locator('h1')).toContainText('Quản lý Người dùng');

    // Raw AI mistake: targets seeded test@eshop.com directly and assumes confirmation dialog exists
    const userRow = page.locator('tr', { hasText: 'test@eshop.com' });
    await expect(userRow).toBeVisible();
    await userRow.getByRole('button', { name: 'Xóa' }).click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await page.waitForTimeout(1000);
    await expect(userRow).toHaveCount(0);
  });

  test('Non-admin user receives 403 page on /admin', async ({ page }) => {
    await page.goto('/admin');
    await page.getByLabel('Email').fill('test@eshop.com');
    await page.getByLabel('Password').fill('Test1234!');
    await page.getByRole('button', { name: 'Login' }).click();

    // Raw AI mistake: expects inline 403 banner instead of registering dialog listener for alert()
    await expect(page.getByText('403 Forbidden')).toBeVisible();
  });

  test('Admin cannot delete own account', async ({ page }) => {
    await page.goto('/admin');
    await page.getByLabel('Email').fill('admin@eshop.com');
    await page.getByLabel('Password').fill('Admin123!');
    await page.getByRole('button', { name: 'Login' }).click();
    await page.getByRole('link', { name: 'Users' }).click();

    const selfRow = page.locator('tr', { hasText: 'admin@eshop.com' });
    await expect(selfRow.getByRole('button', { name: 'Xóa' })).toBeDisabled();
  });
});
