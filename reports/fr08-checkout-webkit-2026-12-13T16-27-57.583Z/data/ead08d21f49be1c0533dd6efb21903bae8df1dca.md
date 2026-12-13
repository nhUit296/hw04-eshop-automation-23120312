# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: fr08-checkout.spec.js >> FR-08 Checkout Data-Driven E2E Suite (Stage 3 Human-Reviewed) >> FR08-TC-08 [negative]: Authenticated user with empty cart is guarded from submitting checkout order
- Location: tests\fr08-checkout.spec.js:152:5

# Error details

```
Error: SRS FR-08: Empty cart must disable checkout submission or redirect away from /checkout

expect(locator).toBeDisabled() failed

Locator:  getByRole('button', { name: 'Xác Nhận Thanh Toán' })
Expected: disabled
Received: enabled
Timeout:  10000ms

Call log:
  - SRS FR-08: Empty cart must disable checkout submission or redirect away from /checkout getByRole('button', { name: 'Xác Nhận Thanh Toán' }) with timeout 10000ms
  - waiting for getByRole('button', { name: 'Xác Nhận Thanh Toán' })
    23 × locator resolved to <button class="w-full bg-green-600 text-white py-3 rounded hover:bg-green-700 disabled:opacity-50">Xác Nhận Thanh Toán</button>
       - unexpected value "enabled"

```

```yaml
- button "Xác Nhận Thanh Toán"
```

# Test source

```ts
  172 |         page.once('dialog', async (dialog) => {
  173 |           alertMessage = dialog.message();
  174 |           await dialog.accept();
  175 |         });
  176 | 
  177 |         await page.getByRole('button', { name: 'Tiến hành thanh toán' }).click();
  178 |         await expect(page).toHaveURL(/\/login$/);
  179 |         expect(alertMessage).toContain(tc.expected_text);
  180 |         return;
  181 |       }
  182 | 
  183 |       if (tc.expected_outcome === 'unauth_direct_guard') {
  184 |         await page.goto(`${WEB_URL}/checkout`);
  185 |         await expect(
  186 |           page,
  187 |           'SRS FR-08: Unauthenticated users accessing /checkout directly must be redirected to /login'
  188 |         ).toHaveURL(/\/login$/);
  189 |         return;
  190 |       }
  191 | 
  192 |       if (tc.expected_outcome === 'backend_ignores_tampered_total') {
  193 |         const loginRes = await request.post(`${API_URL}/api/login`, {
  194 |           data: { email: user.email, password: user.password },
  195 |         });
  196 |         expect(loginRes.status()).toBe(200);
  197 |         const { token } = await loginRes.json();
  198 | 
  199 |         const checkoutRes = await request.post(`${API_URL}/api/checkout`, {
  200 |           headers: { Authorization: `Bearer ${token}` },
  201 |           data: {
  202 |             items: tc.items,
  203 |             total_amount: tc.tamper_total,
  204 |             shipping_address: '123 Le Loi, Q1',
  205 |           },
  206 |         });
  207 | 
  208 |         const expectedTotal = tc.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  209 |         if (checkoutRes.status() === 200) {
  210 |           const checkoutBody = await checkoutRes.json();
  211 |           const ordersRes = await request.get(`${API_URL}/api/orders/my-orders`, {
  212 |             headers: { Authorization: `Bearer ${token}` },
  213 |           });
  214 |           expect(ordersRes.status()).toBe(200);
  215 |           const orders = await ordersRes.json();
  216 |           const createdOrder = orders.find((o) => o.id === checkoutBody.orderId);
  217 |           expect(createdOrder).toBeTruthy();
  218 |           expect(
  219 |             createdOrder.total_amount,
  220 |             `SRS FR-08: Backend must compute total (${expectedTotal}) server-side and ignore tampered total_amount=${tc.tamper_total}`
  221 |           ).toBe(expectedTotal);
  222 |         } else {
  223 |           expect([400, 422]).toContain(checkoutRes.status());
  224 |         }
  225 |         return;
  226 |       }
  227 | 
  228 |       if (tc.expected_outcome === 'coupon_min_threshold_bva') {
  229 |         const belowRes = await request.post(`${API_URL}/api/apply-coupon`, {
  230 |           data: {
  231 |             code: tc.coupon_code,
  232 |             total_amount: tc.below_min_amount,
  233 |             user_id: user.id,
  234 |           },
  235 |         });
  236 |         expect(belowRes.status()).toBe(400);
  237 |         const belowBody = await belowRes.json();
  238 |         expect(belowBody.error || '').toContain(tc.expected_text);
  239 | 
  240 |         const exactRes = await request.post(`${API_URL}/api/apply-coupon`, {
  241 |           data: {
  242 |             code: tc.coupon_code,
  243 |             total_amount: tc.exact_min_amount,
  244 |             user_id: user.id,
  245 |           },
  246 |         });
  247 |         expect(
  248 |           exactRes.status(),
  249 |           `SRS FR-09 C3: Order total >= min_order_amount (${tc.exact_min_amount} == 300000) must be accepted`
  250 |         ).toBe(200);
  251 |         const exactBody = await exactRes.json();
  252 |         expect(exactBody.success).toBe(true);
  253 |         return;
  254 |       }
  255 | 
  256 |       await loginThroughUi(page, user.email, user.password);
  257 | 
  258 |       if (tc.expected_outcome === 'empty_cart_guard') {
  259 |         await page.goto(`${WEB_URL}/checkout`);
  260 |         await expect(page.locator('header')).toContainText('Chào,');
  261 |         await expect(
  262 |           page
  263 |             .getByRole('heading', { name: 'Xác Nhận Đơn Hàng' })
  264 |             .or(page.getByText('Giỏ hàng của bạn đang trống'))
  265 |         ).toBeVisible();
  266 | 
  267 |         const submitBtn = page.getByRole('button', { name: 'Xác Nhận Thanh Toán' });
  268 |         if (/\/checkout$/.test(page.url()) && (await submitBtn.isVisible())) {
  269 |           await expect(
  270 |             submitBtn,
  271 |             'SRS FR-08: Empty cart must disable checkout submission or redirect away from /checkout'
> 272 |           ).toBeDisabled();
      |             ^ Error: SRS FR-08: Empty cart must disable checkout submission or redirect away from /checkout
  273 |         } else {
  274 |           await expect(page).not.toHaveURL(/\/checkout$/);
  275 |         }
  276 |         return;
  277 |       }
  278 | 
  279 |       await addItemsViaProductDetail(page, tc.items);
  280 |       await navigateCartToCheckout(page);
  281 | 
  282 |       const expectedTotal = tc.items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  283 | 
  284 |       if (tc.expected_outcome === 'checkout_success' || tc.expected_outcome === 'checkout_multi_success') {
  285 |         const itemRows = page.locator('main ul li');
  286 |         await expect(itemRows).toHaveCount(tc.items.length);
  287 |         for (const item of tc.items) {
  288 |           await expect(page.locator('main ul')).toContainText(`${item.name} x ${item.quantity}`);
  289 |         }
  290 |         await expect(page.locator('main')).toContainText(formatVndRegex(expectedTotal));
  291 | 
  292 |         const checkoutPromise = page.waitForResponse(
  293 |           (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST'
  294 |         );
  295 |         await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
  296 |         const checkoutResp = await checkoutPromise;
  297 |         expect(checkoutResp.status()).toBe(200);
  298 |         const checkoutBody = await checkoutResp.json();
  299 |         expect(checkoutBody.orderId).toBeTruthy();
  300 | 
  301 |         await expect(page.getByText(tc.expected_text)).toBeVisible();
  302 | 
  303 |         const token = await page.evaluate(() => window.localStorage.getItem('token'));
  304 |         const ordersRes = await request.get(`${API_URL}/api/orders/my-orders`, {
  305 |           headers: { Authorization: `Bearer ${token}` },
  306 |         });
  307 |         expect(ordersRes.status()).toBe(200);
  308 |         const orders = await ordersRes.json();
  309 |         expect(orders.some((o) => o.id === checkoutBody.orderId && o.status === 'pending')).toBe(true);
  310 |         return;
  311 |       }
  312 | 
  313 |       if (tc.expected_outcome === 'total_readonly_check') {
  314 |         await expect(page.getByRole('heading', { name: 'Xác Nhận Đơn Hàng' })).toBeVisible();
  315 |         await expect(page.locator('main')).toContainText(formatVndRegex(expectedTotal));
  316 |         const totalInput = page.locator('main input[type="number"]').first();
  317 |         await expect(totalInput).toBeVisible();
  318 |         await expect(totalInput).toHaveValue(tc.expected_text);
  319 |         await expect(
  320 |           totalInput,
  321 |           'SRS FR-08: Total payment amount must be auto-calculated and NOT editable by the user'
  322 |         ).not.toBeEditable();
  323 |         return;
  324 |       }
  325 | 
  326 |       if (tc.expected_outcome === 'cart_cleared_after_checkout') {
  327 |         const checkoutPromise = page.waitForResponse(
  328 |           (res) => res.url().includes('/api/checkout') && res.request().method() === 'POST'
  329 |         );
  330 |         await page.getByRole('button', { name: 'Xác Nhận Thanh Toán' }).click();
  331 |         const checkoutResp = await checkoutPromise;
  332 |         expect(checkoutResp.status()).toBe(200);
  333 |         await expect(page.getByText('Thanh toán thành công!')).toBeVisible();
  334 | 
  335 |         await page.getByRole('button', { name: 'Quay lại trang chủ' }).click();
  336 |         await expect(page).toHaveURL(/\/$/);
  337 | 
  338 |         await page.locator('header').getByRole('link', { name: 'Giỏ hàng' }).click();
  339 |         await expect(page).toHaveURL(/\/cart$/);
  340 |         await expect(
  341 |           page.getByText(tc.expected_text),
  342 |           'SRS FR-08: Cart must be empty after successful checkout'
  343 |         ).toBeVisible();
  344 |         await expect(page.locator('main table tbody tr')).toHaveCount(0);
  345 |         return;
  346 |       }
  347 | 
  348 |       if (tc.expected_outcome === 'coupon_percent_accurate') {
  349 |         const couponResp = await applyCouponOnCheckout(page, tc.coupon_code);
  350 |         expect(couponResp.status()).toBe(200);
  351 | 
  352 |         const discountBanner = page.locator('main div.text-green-700');
  353 |         await expect(discountBanner).toBeVisible();
  354 |         await expect(
  355 |           discountBanner,
  356 |           'SRS FR-09: Percent coupon SAVE10 (10% of 4,000,000) must discount 400,000 ₫'
  357 |         ).toContainText(new RegExp(tc.expected_discount_regex));
  358 |         await expect(
  359 |           discountBanner,
  360 |           'SRS FR-09: Percent coupon SAVE10 final total must equal 3,600,000 ₫'
  361 |         ).toContainText(new RegExp(tc.expected_final_regex));
  362 |         return;
  363 |       }
  364 | 
  365 |       if (tc.expected_outcome === 'coupon_fixed_success') {
  366 |         const couponResp = await applyCouponOnCheckout(page, tc.coupon_code);
  367 |         expect(couponResp.status()).toBe(200);
  368 | 
  369 |         const discountBanner = page.locator('main div.text-green-700');
  370 |         await expect(discountBanner).toBeVisible();
  371 |         await expect(discountBanner).toContainText(new RegExp(tc.expected_discount_regex));
  372 |         await expect(discountBanner).toContainText(new RegExp(tc.expected_final_regex));
```