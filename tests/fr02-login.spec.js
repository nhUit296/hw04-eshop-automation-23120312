// Stage 1: Initial AI-Generated Draft (FR-02: Login & Lockout)
// Known naive AI assumptions kept intentionally for Stage 1 -> Stage 3 evolution audit:
// 1. Hardcoded inline test cases instead of external data-driven JSON/CSV.
// 2. Fragile getByLabel('Email') / getByRole('button', { name: 'Đăng nhập' }) assuming SRS DOM without inspecting Login.jsx.
// 3. Uses seeded test@eshop.com directly for 3-attempt lockout (would poison other tests/browsers).
// 4. Arbitrary waitForTimeout sleep and assumes UI displays backend 403 lockout text verbatim.

const { test, expect } = require('@playwright/test');

const INLINE_CASES = [
  { name: 'valid user login', email: 'test@eshop.com', password: 'Test1234!', shouldPass: true },
  { name: 'valid admin login', email: 'admin@eshop.com', password: 'Admin123!', shouldPass: true },
  { name: 'wrong password', email: 'test@eshop.com', password: 'WrongPassword!', shouldPass: false },
  { name: 'unknown email', email: 'nobody@eshop.com', password: 'WrongPassword!', shouldPass: false },
];

test.describe('FR-02 Login AI Draft v1', () => {
  for (const item of INLINE_CASES) {
    test(`v1 draft: ${item.name}`, async ({ page }) => {
      await page.goto('/login');
      await expect(page.locator('h1')).toHaveText('Đăng nhập');

      await page.getByLabel('Email').fill(item.email);
      await page.getByLabel('Mật khẩu').fill(item.password);
      await page.getByRole('button', { name: 'Đăng nhập' }).click();
      await page.waitForTimeout(1500);

      if (item.shouldPass) {
        await expect(page).toHaveURL('http://localhost:5173/');
      } else {
        await expect(page.getByText('Invalid email or password')).toBeVisible();
      }
    });
  }

  test('v1 draft: lockout after 3 wrong attempts on seeded user', async ({ page }) => {
    await page.goto('/login');
    for (let i = 0; i < 3; i += 1) {
      await page.getByLabel('Email').fill('test@eshop.com');
      await page.getByLabel('Mật khẩu').fill('BadPass123!');
      await page.getByRole('button', { name: 'Đăng nhập' }).click();
      await page.waitForTimeout(1000);
    }
    await expect(page.getByText('Tài khoản đã bị khóa')).toBeVisible();
  });
});
