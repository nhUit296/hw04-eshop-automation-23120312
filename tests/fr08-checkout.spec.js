/**
 * Stage 1: Raw AI-Generated Draft for FR-08 (Checkout)
 * Student ID: 23120312
 *
 * Purpose in HW04 audit trail:
 *   Demonstrates naive assumptions made by an unreviewed LLM draft before
 *   externalizing test data (Stage 2) and auditing real Login.jsx,
 *   ProductDetail.jsx, CartContext.jsx, and Checkout.jsx DOM/API behavior (Stage 3):
 *     1. Hardcoded inline credentials & test scenarios instead of external JSON/CSV.
 *     2. Assumes Login.jsx uses input[type="email"], input[type="password"], and button "Đăng nhập".
 *     3. Clicks "Thêm vào giỏ hàng" only once on ProductDetail.jsx (ignores clickCount === 0 bug).
 *     4. Uses page.goto('/checkout') after add-to-cart, wiping React in-memory CartContext.
 *     5. Expects HTTP 201 and redirect to /orders after checkout (SUT returns 200 and stays on /checkout).
 *     6. Uses arbitrary waitForTimeout sleeps and omits pre-click dialog handlers / user isolation.
 */
const { test, expect } = require('@playwright/test');

const BASE_URL = 'http://localhost:5173';

async function naiveLogin(page) {
  await page.goto(`${BASE_URL}/login`);
  // Raw AI mistake: Login.jsx uses type="text" for both inputs and "Sign In" button
  await page.locator('input[type="email"]').fill('test@eshop.com');
  await page.locator('input[type="password"]').fill('Test1234!');
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await page.waitForTimeout(1000);
}

test.describe('FR-08 Checkout (Stage 1 Raw AI Draft)', () => {
  test('Unauthenticated user cannot checkout', async ({ page }) => {
    await page.goto(`${BASE_URL}/cart`);
    // Raw AI mistake: misses synchronous window.alert() dialog listener before click
    await page.getByRole('button', { name: 'Tiến hành thanh toán' }).click();
    await expect(page).toHaveURL(/\/login/);
  });

  test('Single-item checkout happy path', async ({ page }) => {
    await naiveLogin(page);
    await page.goto(`${BASE_URL}/product/5`);
    // Raw AI mistake: single click ignored by ProductDetail.jsx clickCount === 0 quirk
    await page.getByRole('button', { name: 'Thêm vào giỏ hàng' }).click();
    await page.waitForTimeout(500);

    // Raw AI mistake: full reload resets in-memory CartContext to []
    await page.goto(`${BASE_URL}/checkout`);
    const checkoutResponse = page.waitForResponse((r) => r.url().includes('/api/checkout'));
    await page.locator('button.bg-green-600').click();
    const res = await checkoutResponse;

    // Raw AI mistake: assumes 201 Created and redirect to /orders
    expect(res.status()).toBe(201);
    await expect(page).toHaveURL(/\/orders/);
  });

  test('Apply SAVE10 coupon and verify discount', async ({ page }) => {
    await naiveLogin(page);
    await page.goto(`${BASE_URL}/product/5`);
    await page.getByRole('button', { name: 'Thêm vào giỏ hàng' }).click();
    await page.goto(`${BASE_URL}/checkout`);
    await page.getByPlaceholder('Nhập mã giảm giá...').fill('SAVE10');
    await page.getByRole('button', { name: 'Áp dụng' }).click();
    await page.waitForTimeout(1000);
    await expect(page.locator('body')).toContainText('Áp dụng thành công');
  });

  test('Total amount should be read-only', async ({ page }) => {
    await naiveLogin(page);
    await page.goto(`${BASE_URL}/checkout`);
    await expect(page.locator('input[type="number"]')).toBeDisabled();
  });
});
