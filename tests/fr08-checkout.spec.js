/**
 * Stage 2: Data-Driven Playwright Script for FR-08 (Checkout)
 * Student ID: 23120312
 *
 * Improvements over Stage 1 (v1_ai_draft.spec.js):
 *   - Externalizes all test scenarios to data/fr08_checkout.json (zero inline data arrays).
 *   - Adds >= 3 distinct assertion patterns (toHaveURL, toBeVisible, toContainText,
 *     toHaveCount, not.toBeEditable, toHaveValue, API status assertions).
 *   - Adds Run by: 23120312 & ISO timestamp annotations.
 *
 * Remaining gaps fixed in Stage 3 (v3_human_reviewed.spec.js):
 *   - Uses getByLabel('Username') on Login.jsx even though <label> lacks htmlFor.
 *   - Single click on ProductDetail.jsx "Thêm vào giỏ hàng" misses clickCount === 0 quirk.
 *   - Uses page.goto('/checkout') after add-to-cart, wiping in-memory CartContext.
 *   - Missing pre-click dialog listener on guest cart checkout & arbitrary waitForTimeout.
 */
const fs = require('fs');
const path = require('path');
const { test, expect } = require('@playwright/test');

const DATA_CANDIDATES = [
  path.resolve(process.cwd(), 'data', 'fr08_checkout.json'),
  path.resolve(__dirname, '../../data/fr08_checkout.json'),
  path.resolve(__dirname, '../data/fr08_checkout.json'),
];
const DATA_FILE = DATA_CANDIDATES.find((p) => fs.existsSync(p));
if (!DATA_FILE) {
  throw new Error(`External test data file not found: ${DATA_CANDIDATES.join(', ')}`);
}
const rawData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const testCases = Array.isArray(rawData) ? rawData : rawData.cases;

const WEB_URL = process.env.BASE_URL || 'http://localhost:5173';
const API_URL = process.env.API_URL || 'http://localhost:3000';
const STUDENT_ID = '23120312';

async function registerUser(request, browserName, caseId) {
  const email = `stage2_${caseId.toLowerCase()}_${browserName}_${Date.now()}@eshop.com`;
  const password = 'ValidUser123!';
  const res = await request.post(`${API_URL}/api/register`, {
    data: { name: `Stage2 ${caseId}`, email, password },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  return { id: body.id, email, password };
}

async function stage2Login(page, email, password) {
  await page.goto(`${WEB_URL}/login`);
  // Stage 2 gap: assumes <label> is linked via htmlFor (fails on Login.jsx)
  await page.getByLabel('Username').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function stage2AddItems(page, items) {
  for (const item of items) {
    await page.goto(`${WEB_URL}/product/${item.product_id}`);
    if (item.quantity > 1) {
      await page.locator('input[type="number"]').fill(String(item.quantity));
    }
    // Stage 2 gap: clicks only once (ProductDetail.jsx ignores first click)
    await page.getByRole('button', { name: 'Thêm vào giỏ hàng' }).click();
    await page.waitForTimeout(400);
  }
}

test.describe('FR-08 Data-Driven Checkout Suite (Stage 2)', () => {
  for (const tc of testCases) {
    test(`${tc.case_id} [${tc.category}]: ${tc.title}`, async ({ page, request, browserName }) => {
      test.info().annotations.push(
        { type: 'Run by', description: STUDENT_ID },
        { type: 'Timestamp', description: new Date().toISOString() },
        { type: 'Feature', description: tc.feature_id },
        { type: 'Case ID', description: tc.case_id }
      );

      let user = null;
      if (tc.use_ephemeral_user) {
        user = await registerUser(request, browserName, tc.case_id);
      }

      if (tc.expected_outcome === 'unauth_cart_redirect') {
        await stage2AddItems(page, tc.items);
        await page.goto(`${WEB_URL}/cart`);
        await page.getByRole('button', { name: 'Tiến hành thanh toán' }).click();
        await expect(page).toHaveURL(/\/login$/);
        return;
      }

      if (tc.expected_outcome === 'unauth_direct_guard') {
        await page.goto(`${WEB_URL}/checkout`);
        await expect(page).toHaveURL(/\/login$/);
        return;
      }

      if (tc.expected_outcome === 'backend_ignores_tampered_total') {
        const loginRes = await request.post(`${API_URL}/api/login`, {
          data: { email: user.email, password: user.password },
        });
        const { token } = await loginRes.json();
        const checkoutRes = await request.post(`${API_URL}/api/checkout`, {
          headers: { Authorization: `Bearer ${token}` },
          data: { items: tc.items, total_amount: tc.tamper_total },
        });
        const checkoutData = await checkoutRes.json();
        const ordersRes = await request.get(`${API_URL}/api/orders/my-orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const orders = await ordersRes.json();
        const order = orders.find((o) => o.id === checkoutData.orderId);
        const expectedTotal = tc.items.reduce((s, i) => s + i.price * i.quantity, 0);
        expect(order.total_amount).toBe(expectedTotal);
        return;
      }

      if (tc.expected_outcome === 'coupon_min_threshold_bva') {
        const belowRes = await request.post(`${API_URL}/api/apply-coupon`, {
          data: { code: tc.coupon_code, total_amount: tc.below_min_amount, user_id: user.id },
        });
        expect(belowRes.status()).toBe(400);
        const exactRes = await request.post(`${API_URL}/api/apply-coupon`, {
          data: { code: tc.coupon_code, total_amount: tc.exact_min_amount, user_id: user.id },
        });
        expect(exactRes.status()).toBe(200);
        return;
      }

      await stage2Login(page, user.email, user.password);
      if (tc.items.length > 0) {
        await stage2AddItems(page, tc.items);
      }
      // Stage 2 gap: page.goto('/checkout') clears in-memory React CartContext
      await page.goto(`${WEB_URL}/checkout`);
      await expect(page).toHaveURL(/\/checkout$/);

      if (tc.expected_outcome === 'total_readonly_check') {
        const totalInput = page.locator('input[type="number"]').first();
        await expect(totalInput).toHaveValue(tc.expected_text);
        await expect(totalInput).not.toBeEditable();
      } else if (tc.expected_outcome === 'ui_h1_and_currency') {
        await expect(page.locator('main')).toContainText(tc.expected_text);
        await expect(page.locator('h1')).toHaveCount(1);
      } else if (tc.expected_outcome === 'ui_breadcrumb') {
        await expect(page.locator('nav[aria-label="breadcrumb"]')).toBeVisible();
      } else if (tc.expected_outcome === 'ui_blue_positive_button') {
        const submitBtn = page.getByRole('button', { name: tc.expected_text });
        await expect(submitBtn).toBeVisible();
        await expect(submitBtn).toHaveAttribute('class', /bg-blue-/);
      } else if (tc.expected_outcome === 'empty_cart_guard') {
        await expect(page.getByRole('button', { name: 'Xác Nhận Thanh Toán' })).toBeDisabled();
      } else if (tc.coupon_code) {
        await page.getByPlaceholder('Nhập mã giảm giá...').fill(tc.coupon_code);
        await page.getByRole('button', { name: 'Áp dụng' }).click();
        await expect(page.locator('main')).toContainText(tc.expected_text);
      } else {
        await expect(page.locator('main ul li')).toHaveCount(tc.items.length);
        await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
        await expect(page.getByText(tc.expected_text)).toBeVisible();
      }
    });
  }
});
