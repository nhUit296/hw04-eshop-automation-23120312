/**
 * Stage 3: Human-Reviewed & Fixed Playwright Automation Suite for FR-08 (Checkout)
 * Student ID: 23120312
 *
 * Human Review Fixes over Stage 2:
 *   1. Resilient Login helper matching actual Login.jsx DOM (form.locator('input').nth(0/1) +
 *      button "Sign In" + waitForResponse('/api/login') + header "Chào," readiness).
 *   2. Client-side SPA navigation (Home -> Xem chi tiết -> Cart -> Tiến hành thanh toán)
 *      preserving React in-memory CartContext instead of page.goto() reloads.
 *   3. Handles ProductDetail.jsx first-click quirk (clicks until "Đã thêm" badge appears)
 *      without arbitrary waitForTimeout sleeps.
 *   4. Registers page.once('dialog') BEFORE clicking unauthenticated Cart checkout.
 *   5. Isolates mutating checkout & coupon tests with fresh ephemeral users via /api/register.
 *   6. Preserves strict SRS FR-08, FR-09, FR-21, and FR-23 assertions so genuine SUT bugs
 *      fail loudly with clear diagnostic messages rather than weakening expectations.
 *
 * Distinct Assertion Patterns (>= 3 required, 7 used):
 *   1. Navigation URL: expect(page).toHaveURL(...)
 *   2. Visibility & Text Content: expect(loc).toBeVisible() / toContainText(...)
 *   3. Element Count: expect(loc).toHaveCount(...)
 *   4. Editability & Disabled State: expect(loc).not.toBeEditable() / toBeDisabled()
 *   5. Input Value: expect(loc).toHaveValue(...)
 *   6. Computed CSS Color: expect(rgb.b).toBeGreaterThan(rgb.g)
 *   7. API Status & Persisted Order Integrity: expect(res.status()).toBe(...) / order.total_amount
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
  throw new Error(`External test data file not found. Checked: ${DATA_CANDIDATES.join(', ')}`);
}
const dataset = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
const testCases = Array.isArray(dataset) ? dataset : dataset.cases;

const WEB_URL = process.env.BASE_URL || 'http://localhost:5173';
const API_URL = process.env.API_URL || 'http://localhost:3000';
const STUDENT_ID = '23120312';

function formatVndRegex(amount) {
  const pattern = String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '[.,\\s]');
  return new RegExp(`${pattern}\\s*₫`);
}

async function createEphemeralUser(request, browserName, caseId) {
  const uniqueId = `${caseId.toLowerCase()}_${browserName}_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
  const email = `e2e_${uniqueId}@eshop.com`;
  const password = 'ValidUser123!';
  const res = await request.post(`${API_URL}/api/register`, {
    data: { name: `E2E ${caseId}`, email, password },
  });
  expect(res.status()).toBe(200);
  const body = await res.json();
  return { id: body.id, email, password };
}

async function loginThroughUi(page, email, password) {
  await page.goto(`${WEB_URL}/login`);
  await expect(page).toHaveURL(/\/login$/);

  const form = page.locator('form');
  const usernameInput = form.locator('input').nth(0);
  const passwordInput = form.locator('input').nth(1);
  const signInBtn = page.getByRole('button', { name: 'Sign In' });

  await expect(usernameInput).toBeVisible();
  await expect(passwordInput).toBeVisible();
  await expect(signInBtn).toBeVisible();

  await usernameInput.fill(email);
  await passwordInput.fill(password);

  const loginRespPromise = page.waitForResponse(
    (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
  );
  await signInBtn.click();
  const loginResp = await loginRespPromise;
  expect(loginResp.status()).toBe(200);

  await expect(page).toHaveURL(/\/$/);
  await expect(page.locator('header')).toContainText('Chào,');
}

async function addItemsViaProductDetail(page, items) {
  for (let i = 0; i < items.length; i += 1) {
    const item = items[i];
    if (i > 0 || !/\/$/.test(page.url())) {
      await page.locator('header').getByRole('link', { name: 'EShop' }).click();
      await expect(page).toHaveURL(/\/$/);
    }

    const card = page.locator('main div.border.rounded').filter({ hasText: item.name }).first();
    await expect(card).toBeVisible();

    const detailRespPromise = page.waitForResponse(
      (res) => res.url().includes(`/api/products/${item.product_id}`) && res.request().method() === 'GET'
    );
    await card.getByRole('link', { name: 'Xem chi tiết' }).click();
    await detailRespPromise;

    await expect(page).toHaveURL(new RegExp(`/product/${item.product_id}$`));
    await expect(page.locator('h1')).toContainText(item.name);

    if (item.quantity > 1) {
      const qtyInput = page.locator('main input[type="number"]').first();
      await expect(qtyInput).toBeVisible();
      await qtyInput.fill(String(item.quantity));
    }

    // ProductDetail.jsx swallows the 1st click (clickCount === 0 quirk); retry until "Đã thêm" appears
    const addBtn = page.getByRole('button', { name: 'Thêm vào giỏ hàng' });
    const addedBtn = page.getByRole('button', { name: 'Đã thêm' });
    await expect(addBtn).toBeVisible();
    await expect(async () => {
      if (await addBtn.isVisible().catch(() => false)) {
        await addBtn.click();
      }
      await expect(addedBtn).toBeVisible({ timeout: 600 });
    }).toPass({ timeout: 8000 });
  }
}

async function navigateCartToCheckout(page) {
  await page.locator('header').getByRole('link', { name: 'Giỏ hàng' }).click();
  await expect(page).toHaveURL(/\/cart$/);
  const proceedBtn = page.getByRole('button', { name: 'Tiến hành thanh toán' });
  await expect(proceedBtn).toBeVisible();
  await proceedBtn.click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole('heading', { name: 'Xác Nhận Đơn Hàng' })).toBeVisible();
}

async function applyCouponOnCheckout(page, couponCode) {
  const couponInput = page.getByPlaceholder('Nhập mã giảm giá...');
  const applyBtn = page.getByRole('button', { name: 'Áp dụng' });
  await expect(couponInput).toBeVisible();
  await couponInput.fill(couponCode);

  const couponRespPromise = page.waitForResponse(
    (res) => res.url().includes('/api/apply-coupon') && res.request().method() === 'POST'
  );
  await applyBtn.click();
  return couponRespPromise;
}

test.describe('FR-08 Checkout Data-Driven E2E Suite (Stage 3 Human-Reviewed)', () => {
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
        user = await createEphemeralUser(request, browserName, tc.case_id);
      }

      if (tc.expected_outcome === 'unauth_cart_redirect') {
        await page.goto(`${WEB_URL}/`);
        await addItemsViaProductDetail(page, tc.items);
        await page.locator('header').getByRole('link', { name: 'Giỏ hàng' }).click();
        await expect(page).toHaveURL(/\/cart$/);

        let alertMessage = '';
        page.once('dialog', async (dialog) => {
          alertMessage = dialog.message();
          await dialog.accept();
        });

        await page.getByRole('button', { name: 'Tiến hành thanh toán' }).click();
        await expect(page).toHaveURL(/\/login$/);
        expect(alertMessage).toContain(tc.expected_text);
        return;
      }

      if (tc.expected_outcome === 'unauth_direct_guard') {
        await page.goto(`${WEB_URL}/checkout`);
        await expect(
          page,
          'SRS FR-08: Unauthenticated users accessing /checkout directly must be redirected to /login'
        ).toHaveURL(/\/login$/);
        return;
      }

      if (tc.expected_outcome === 'backend_ignores_tampered_total') {
        const loginRes = await request.post(`${API_URL}/api/login`, {
          data: { email: user.email, password: user.password },
        });
        expect(loginRes.status()).toBe(200);
        const { token } = await loginRes.json();

        const checkoutRes = await request.post(`${API_URL}/api/checkout`, {
          headers: { Authorization: `Bearer ${token}` },
          data: {
            items: tc.items,
            total_amount: tc.tamper_total,
            shipping_address: '123 Le Loi, Q1',
          },
        });

        const expectedTotal = tc.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
        if (checkoutRes.status() === 200) {
          const checkoutBody = await checkoutRes.json();
          const ordersRes = await request.get(`${API_URL}/api/orders/my-orders`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          expect(ordersRes.status()).toBe(200);
          const orders = await ordersRes.json();
          const createdOrder = orders.find((o) => o.id === checkoutBody.orderId);
          expect(createdOrder).toBeTruthy();
          expect(
            createdOrder.total_amount,
            `SRS FR-08: Backend must compute total (${expectedTotal}) server-side and ignore tampered total_amount=${tc.tamper_total}`
          ).toBe(expectedTotal);
        } else {
          expect([400, 422]).toContain(checkoutRes.status());
        }
        return;
      }

      if (tc.expected_outcome === 'coupon_min_threshold_bva') {
        const belowRes = await request.post(`${API_URL}/api/apply-coupon`, {
          data: {
            code: tc.coupon_code,
            total_amount: tc.below_min_amount,
            user_id: user.id,
          },
        });
        expect(belowRes.status()).toBe(400);
        const belowBody = await belowRes.json();
        expect(belowBody.error || '').toContain(tc.expected_text);

        const exactRes = await request.post(`${API_URL}/api/apply-coupon`, {
          data: {
            code: tc.coupon_code,
            total_amount: tc.exact_min_amount,
            user_id: user.id,
          },
        });
        expect(
          exactRes.status(),
          `SRS FR-09 C3: Order total >= min_order_amount (${tc.exact_min_amount} == 300000) must be accepted`
        ).toBe(200);
        const exactBody = await exactRes.json();
        expect(exactBody.success).toBe(true);
        return;
      }

      await loginThroughUi(page, user.email, user.password);

      if (tc.expected_outcome === 'empty_cart_guard') {
        await page.goto(`${WEB_URL}/checkout`);
        await expect(page.locator('header')).toContainText('Chào,');
        await expect(
          page
            .getByRole('heading', { name: 'Xác Nhận Đơn Hàng' })
            .or(page.getByText('Giỏ hàng của bạn đang trống'))
        ).toBeVisible();

        const submitBtn = page.getByRole('button', { name: 'Xác Nhận Thanh Toán' });
        if (/\/checkout$/.test(page.url()) && (await submitBtn.isVisible())) {
          await expect(
            submitBtn,
            'SRS FR-08: Empty cart must disable checkout submission or redirect away from /checkout'
          ).toBeDisabled();
        } else {
          await expect(page).not.toHaveURL(/\/checkout$/);
        }
        return;
      }

      await addItemsViaProductDetail(page, tc.items);
      await navigateCartToCheckout(page);

      const expectedTotal = tc.items.reduce((sum, item) => sum + item.price * item.quantity, 0);

      if (tc.expected_outcome === 'checkout_success' || tc.expected_outcome === 'checkout_multi_success') {
        const itemRows = page.locator('main ul li');
        await expect(itemRows).toHaveCount(tc.items.length);
        for (const item of tc.items) {
          await expect(page.locator('main ul')).toContainText(`${item.name} x ${item.quantity}`);
        }
        await expect(page.locator('main')).toContainText(formatVndRegex(expectedTotal));

        const checkoutPromise = page.waitForResponse(
          (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST'
        );
        await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
        const checkoutResp = await checkoutPromise;
        expect(checkoutResp.status()).toBe(200);
        const checkoutBody = await checkoutResp.json();
        expect(checkoutBody.orderId).toBeTruthy();

        await expect(page.getByText(tc.expected_text)).toBeVisible();

        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        const ordersRes = await request.get(`${API_URL}/api/orders/my-orders`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        expect(ordersRes.status()).toBe(200);
        const orders = await ordersRes.json();
        expect(orders.some((o) => o.id === checkoutBody.orderId && o.status === 'pending')).toBe(true);
        return;
      }

      if (tc.expected_outcome === 'total_readonly_check') {
        await expect(page.getByRole('heading', { name: 'Xác Nhận Đơn Hàng' })).toBeVisible();
        await expect(page.locator('main')).toContainText(formatVndRegex(expectedTotal));
        const totalInput = page.locator('main input[type="number"]').first();
        await expect(totalInput).toBeVisible();
        await expect(totalInput).toHaveValue(tc.expected_text);
        await expect(
          totalInput,
          'SRS FR-08: Total payment amount must be auto-calculated and NOT editable by the user'
        ).not.toBeEditable();
        return;
      }

      if (tc.expected_outcome === 'cart_cleared_after_checkout') {
        const checkoutPromise = page.waitForResponse(
          (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST'
        );
        await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
        const checkoutResp = await checkoutPromise;
        expect(checkoutResp.status()).toBe(200);
        await expect(page.getByText('Thanh toán thành công!')).toBeVisible();

        await page.getByRole('button', { name: 'Quay lại trang chủ' }).click();
        await expect(page).toHaveURL(/\/$/);

        await page.locator('header').getByRole('link', { name: 'Giỏ hàng' }).click();
        await expect(page).toHaveURL(/\/cart$/);
        await expect(
          page.getByText(tc.expected_text),
          'SRS FR-08: Cart must be empty after successful checkout'
        ).toBeVisible();
        await expect(page.locator('main table tbody tr')).toHaveCount(0);
        return;
      }

      if (tc.expected_outcome === 'coupon_percent_accurate') {
        const couponResp = await applyCouponOnCheckout(page, tc.coupon_code);
        expect(couponResp.status()).toBe(200);

        const discountBanner = page.locator('main div.text-green-700');
        await expect(discountBanner).toBeVisible();
        await expect(
          discountBanner,
          'SRS FR-09: Percent coupon SAVE10 (10% of 4,000,000) must discount 400,000 ₫'
        ).toContainText(new RegExp(tc.expected_discount_regex));
        await expect(
          discountBanner,
          'SRS FR-09: Percent coupon SAVE10 final total must equal 3,600,000 ₫'
        ).toContainText(new RegExp(tc.expected_final_regex));
        return;
      }

      if (tc.expected_outcome === 'coupon_fixed_success') {
        const couponResp = await applyCouponOnCheckout(page, tc.coupon_code);
        expect(couponResp.status()).toBe(200);

        const discountBanner = page.locator('main div.text-green-700');
        await expect(discountBanner).toBeVisible();
        await expect(discountBanner).toContainText(new RegExp(tc.expected_discount_regex));
        await expect(discountBanner).toContainText(new RegExp(tc.expected_final_regex));

        const checkoutPromise = page.waitForResponse(
          (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST'
        );
        await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
        const checkoutResp = await checkoutPromise;
        expect(checkoutResp.status()).toBe(200);
        await expect(page.getByText(tc.expected_text)).toBeVisible();
        return;
      }

      if (tc.expected_outcome === 'coupon_rejected') {
        const couponResp = await applyCouponOnCheckout(page, tc.coupon_code);
        expect(couponResp.status()).toBeGreaterThanOrEqual(400);

        const errorMsg = page.locator('main p.text-red-600');
        await expect(errorMsg).toBeVisible();
        await expect(errorMsg).toContainText(tc.expected_text);
        await expect(page.locator('main div.text-green-700')).toHaveCount(0);
        await expect(page.locator('main')).toContainText(formatVndRegex(expectedTotal));
        return;
      }

      if (tc.expected_outcome === 'coupon_usage_limit') {
        const firstApplyResp = await applyCouponOnCheckout(page, tc.coupon_code);
        expect(firstApplyResp.status()).toBe(200);

        const checkoutPromise = page.waitForResponse(
          (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST'
        );
        const usagePromise = page.waitForResponse(
          (res) => res.url().includes('/api/coupon-usage') && res.request().method() === 'POST'
        );
        await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
        expect((await checkoutPromise).status()).toBe(200);
        expect((await usagePromise).status()).toBe(200);
        await expect(page.getByText('Thanh toán thành công!')).toBeVisible();

        await page.getByRole('button', { name: 'Quay lại trang chủ' }).click();
        await expect(page).toHaveURL(/\/$/);

        await addItemsViaProductDetail(page, tc.items);
        await navigateCartToCheckout(page);

        const secondApplyResp = await applyCouponOnCheckout(page, tc.coupon_code);
        expect(secondApplyResp.status()).toBe(400);
        const errorMsg = page.locator('main p.text-red-600');
        await expect(errorMsg).toBeVisible();
        await expect(errorMsg).toContainText(tc.expected_text);
        return;
      }

      if (tc.expected_outcome === 'ui_h1_and_currency') {
        await expect(page.locator('main')).toContainText(formatVndRegex(expectedTotal));
        await expect(
          page.locator('h1'),
          'SRS FR-21: Each page including /checkout must have exactly one <h1> heading'
        ).toHaveCount(1);
        return;
      }

      if (tc.expected_outcome === 'ui_breadcrumb') {
        const breadcrumb = page.locator(
          'nav[aria-label="breadcrumb"], [data-testid="breadcrumb"], .breadcrumb'
        );
        await expect(
          breadcrumb,
          'SRS FR-23: /checkout subpage must render a breadcrumb navigation trail'
        ).toBeVisible();
        return;
      }

      if (tc.expected_outcome === 'ui_blue_positive_button') {
        const submitBtn = page.getByRole('button', { name: tc.expected_text });
        await expect(submitBtn).toBeVisible();
        const rgb = await submitBtn.evaluate((el) => {
          const bg = window.getComputedStyle(el).backgroundColor;
          const match = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
          return match
            ? { raw: bg, r: Number(match[1]), g: Number(match[2]), b: Number(match[3]) }
            : { raw: bg, r: 0, g: 0, b: 0 };
        });
        expect(
          rgb.b,
          `SRS FR-21: Positive CTA button "${tc.expected_text}" must use blue color (observed ${rgb.raw})`
        ).toBeGreaterThan(rgb.g);
        expect(rgb.b).toBeGreaterThan(rgb.r);
      }
    });
  }
});
