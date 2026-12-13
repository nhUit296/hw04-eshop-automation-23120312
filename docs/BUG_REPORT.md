# Consolidated Bug Report — HW04 EShop Automated E2E Testing

- **Student:** Thach Nhu (`23120312`)
- **Target SUT:** EShop (`backend` `:3000`, `frontend-web` `:5173`, `frontend-admin` `:5174`)
- **GitHub Repository:** [https://github.com/nhUit296/hw04-eshop-automation-23120312](https://github.com/nhUit296/hw04-eshop-automation-23120312)
- **GitHub Issues Tracker:** [https://github.com/nhUit296/hw04-eshop-automation-23120312/issues](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues)
- **Total Deduplicated Genuine SUT Bugs:** **25** (8 in `FR-02`, 10 in `FR-08`/`FR-09`, 1 cross-feature `FR-06` blocker discovered during `FR-08`, 6 in `FR-19`)
- **Severity Breakdown:** **3 Critical**, **5 High**, **9 Medium**, **8 Low**
- **Cross-Browser Reproducibility:** **100% consistent** across Chromium, Firefox, and WebKit (`24` failing test cases per browser = `72` failure executions out of `150` total runs; `0` test-script bugs remaining).

---

## 1. Live GitHub Issues Tracker Evidence

All 25 deduplicated defects were filed as real GitHub Issues (`#1`–`#25`) with labels (`bug`, feature tag, severity tag) and embedded raw failure screenshots.

### GitHub Issues List (`25 Open`)
![GitHub Issues List — 25 Verified SUT Bugs](../screenshots/github_issues_list.png)

### Sample Issue Detail (`#14` Critical SAVE10 Bug & `#2` High Plaintext Password Bug)
![GitHub Issue #14 Detail](../screenshots/github_issue_detail_14.png)

![GitHub Issue #2 Detail](../screenshots/github_issue_detail_2.png)

---

## 2. Deduplicated Bug Summary Table

| Bug ID | Issue | Severity | Feature | SRS Ref | Linked Test Cases | Summary |
| :--- | :-: | :-: | :---: | :--- | :--- | :--- |
| `BUG-FR02-01` | [#1](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/1) | **Medium** | `FR-02` | `FR-02, FR-21` | `FR02-TC15` | Login page renders &lt;h2&gt;Đăng Ký&lt;/h2&gt; instead of single &lt;h1&gt;Đăng nhập&lt;/h1&gt; |
| `BUG-FR02-02` | [#2](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/2) | **High** | `FR-02` | `FR-02, FR-21, FR-22` | `FR02-TC06, FR02-TC16` | Login Email/Password inputs use type='text' (plaintext password, no HTML5 email check) and label 'Username' |
| `BUG-FR02-03` | [#3](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/3) | **Low** | `FR-02` | `FR-21` | `FR02-TC15` | Login submit button displays English 'Sign In' instead of Vietnamese 'Đăng nhập' |
| `BUG-FR02-04` | [#4](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/4) | **Medium** | `FR-02` | `FR-22` | `FR02-TC17` | Login error banner renders below submit button instead of above submit button |
| `BUG-FR02-05` | [#5](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/5) | **High** | `FR-02` | `FR-02` | `FR02-TC07, FR02-TC08` | Failed login increments login_attempts by +2, locking account after 2 wrong attempts instead of 3 |
| `BUG-FR02-06` | [#6](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/6) | **Medium** | `FR-02` | `FR-02` | `FR02-TC10` | Account lockout duration is hardcoded to 180s (3 min) instead of 30s demo window |
| `BUG-FR02-07` | [#7](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/7) | **Low** | `FR-02` | `FR-22` | `FR02-TC16` | Login form required labels omit '*' indicator and lack htmlFor input linkage |
| `BUG-FR02-08` | [#8](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/8) | **Low** | `FR-02` | `FR-21` | `FR02-TC17` | Login submit button sets tabIndex={1}, breaking top-to-bottom keyboard Tab order |
| `BUG-FR08-01` | [#9](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/9) | **High** | `FR-08` | `FR-08` | `FR08-TC-02` | Unauthenticated direct navigation to /checkout is not blocked or redirected to /login |
| `BUG-FR08-02` | [#10](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/10) | **High** | `FR-08` | `FR-08` | `FR08-TC-05` | Checkout total payment amount renders as an editable &lt;input type='number'&gt; |
| `BUG-FR08-03` | [#11](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/11) | **Critical** | `FR-08` | `FR-08` | `FR08-TC-06` | POST /api/checkout blindly trusts client-supplied req.body.total_amount (price tampering vulnerability) |
| `BUG-FR08-04` | [#12](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/12) | **Medium** | `FR-08` | `FR-08` | `FR08-TC-07` | Shopping cart is not cleared after successful checkout (clearCart() unused) |
| `BUG-FR08-05` | [#13](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/13) | **Medium** | `FR-08` | `FR-08` | `FR08-TC-08` | Authenticated user with empty cart can submit a 0 VND order on /checkout |
| `BUG-FR08-06` | [#14](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/14) | **Critical** | `FR-08` | `FR-09` | `FR08-TC-09` | Percent coupon calculation computes total * (1 - discount_value), inflating SAVE10 (10%) to 10x charge |
| `BUG-FR08-07` | [#15](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/15) | **Medium** | `FR-08` | `FR-09 C3` | `FR08-TC-13` | Coupon min_order_amount uses strict '&gt;' instead of '&gt;=', rejecting exact 300,000 VND threshold |
| `BUG-FR08-08` | [#16](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/16) | **Low** | `FR-08` | `FR-21` | `FR08-TC-15` | Checkout page uses &lt;h2&gt;Xác Nhận Đơn Hàng&lt;/h2&gt; with zero &lt;h1&gt; elements |
| `BUG-FR08-09` | [#17](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/17) | **Low** | `FR-08` | `FR-23` | `FR08-TC-16` | Checkout subpage omits required breadcrumb navigation |
| `BUG-FR08-10` | [#18](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/18) | **Low** | `FR-08` | `FR-21` | `FR08-TC-17` | Checkout submit CTA 'Xác Nhận Thanh Toán' is styled green (bg-green-600) instead of blue |
| `BUG-FR06-01` | [#19](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/19) | **Medium** | `FR-06` | `FR-06, FR-24` | `Observed in addItemsViaProductDetail helper across FR08-TC-01..17 (tests/fr08-checkout.spec.js:116-125)` | Product Detail 'Thêm vào giỏ hàng' button ignores first click (clickCount === 0) |
| `BUG-FR19-01` | [#20](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/20) | **High** | `FR-19` | `FR-19` | `FR19-TC-07, FR19-TC-08` | Admin can delete own currently logged-in account (missing both UI disable guard & backend check) |
| `BUG-FR19-02` | [#21](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/21) | **Medium** | `FR-19` | `FR-04, FR-19` | `FR19-TC-05` | GET /api/admin/users omits phone column, leaving Admin UI 'Số ĐT' always blank |
| `BUG-FR19-03` | [#22](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/22) | **Critical** | `FR-19` | `FR-12, SEC-03` | `FR19-TC-10` | Admin user endpoints check JWT validity only, omitting role='admin' check (Broken Access Control) |
| `BUG-FR19-04` | [#23](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/23) | **Medium** | `FR-19` | `FR-19, FR-24` | `FR19-TC-12` | Clicking Xóa immediately deletes user without confirmation dialog or modal |
| `BUG-FR19-05` | [#24](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/24) | **Low** | `FR-19` | `FR-19` | `FR19-TC-14` | Users table header select-all checkbox is unwired (no state or onChange handler) |
| `BUG-FR19-06` | [#25](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/25) | **Low** | `FR-19` | `FR-21, FR-22` | `FR19-TC-15` | Web Admin Login violates FR-21 & FR-22 (no &lt;h1&gt;, no type='email', English labels, alert() error) |

---

## 3. Detailed Bug Specifications & Evidence

### [BUG-FR02-01] Login page renders &lt;h2&gt;Đăng Ký&lt;/h2&gt; instead of single &lt;h1&gt;Đăng nhập&lt;/h1&gt;

- **GitHub Issue:** [#1](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/1)
- **Severity:** **Medium**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-02, FR-21`
- **SUT Location:** `frontend-web/src/pages/Login.jsx:24`
- **Linked Test Case(s):** `FR02-TC15 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Navigate to Customer Web login page at `http://localhost:5173/login`.
2. Inspect the main page heading element in DOM (`document.querySelectorAll('main h1')` and `document.querySelector('h2')`).

- **Expected (SRS):** Each page must have exactly one `<h1>` element describing the page content (`<h1>Đăng nhập</h1>`).
- **Actual (SUT):** Page has **0** `<h1>` elements and instead renders `<h2 class="text-2xl font-bold mb-6 text-center">Đăng Ký</h2>` (copy-pasted registration title).
- **AI-Miss & Human Audit Analysis:** Stage 1 AI assumed `page.locator('h1')` had text `'Đăng nhập'`, causing test setup checks to fail before testing login logic. Stage 3 isolated DOM heading validation into `FR02-TC15` with explicit soft assertions so the SRS FR-21 violation fails loudly.

**Evidence — Login page rendering 'Đăng Ký' h2 (Chromium):**
![Login page rendering 'Đăng Ký' h2 (Chromium)](../screenshots/bugs/FR02-TC15_chromium.png)
- Repository Path: [`screenshots/bugs/FR02-TC15_chromium.png`](../screenshots/bugs/FR02-TC15_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC15_chromium.png

---

### [BUG-FR02-02] Login Email/Password inputs use type='text' (plaintext password, no HTML5 email check) and label 'Username'

- **GitHub Issue:** [#2](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/2)
- **Severity:** **High**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-02, FR-21, FR-22`
- **SUT Location:** `frontend-web/src/pages/Login.jsx:28-45`
- **Linked Test Case(s):** `FR02-TC06, FR02-TC16 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Open `http://localhost:5173/login`.
2. Enter malformed email `not-an-email-address` and password `ValidPass123!`.
3. Inspect `<input>` `type` attributes, visible password characters, and label text.

- **Expected (SRS):** Email input must use `type="email"` (triggering HTML5 `validity.typeMismatch`) with Vietnamese label `Email *`; password input must use `type="password"` to mask characters.
- **Actual (SUT):** Both inputs use `type="text"` (`validity.typeMismatch === false`), password characters (`ValidPass123!`) are displayed in plaintext on screen, and email field is labeled English `Username`.
- **AI-Miss & Human Audit Analysis:** Stage 1/2 AI used `getByLabel('Email')` and `input[type="email"]`, breaking positive tests because `<label>` lacks `htmlFor` and inputs use `type="text"`. Stage 3 switched interaction helpers to `form input.nth(0/1)` while isolating strict `type="email"`/`type="password"` assertions in `FR02-TC06` and `FR02-TC16`.

**Evidence — Plaintext password & non-email validation bypass (Chromium):**
![Plaintext password & non-email validation bypass (Chromium)](../screenshots/bugs/FR02-TC06_chromium.png)
- Repository Path: [`screenshots/bugs/FR02-TC06_chromium.png`](../screenshots/bugs/FR02-TC06_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC06_chromium.png

**Evidence — UI contract failure on Login inputs (Firefox):**
![UI contract failure on Login inputs (Firefox)](../screenshots/bugs/FR02-TC16_firefox.png)
- Repository Path: [`screenshots/bugs/FR02-TC16_firefox.png`](../screenshots/bugs/FR02-TC16_firefox.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC16_firefox.png

---

### [BUG-FR02-03] Login submit button displays English 'Sign In' instead of Vietnamese 'Đăng nhập'

- **GitHub Issue:** [#3](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/3)
- **Severity:** **Low**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-21`
- **SUT Location:** `frontend-web/src/pages/Login.jsx:58`
- **Linked Test Case(s):** `FR02-TC15 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Navigate to `http://localhost:5173/login`.
2. Observe the primary form submit button label.

- **Expected (SRS):** SRS FR-21 requires consistent Vietnamese UI text (`Đăng nhập`).
- **Actual (SUT):** Submit button renders English text `Sign In`.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI guessed `getByRole('button', { name: 'Đăng nhập' })`, blocking every login test across FR-02 and FR-08. Stage 3 used `form button[type="submit"]` for interactions and asserted exact `'Đăng nhập'` text inside `FR02-TC15`.

**Evidence — Submit button showing 'Sign In' (WebKit):**
![Submit button showing 'Sign In' (WebKit)](../screenshots/bugs/FR02-TC15_webkit.png)
- Repository Path: [`screenshots/bugs/FR02-TC15_webkit.png`](../screenshots/bugs/FR02-TC15_webkit.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC15_webkit.png

---

### [BUG-FR02-04] Login error banner renders below submit button instead of above submit button

- **GitHub Issue:** [#4](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/4)
- **Severity:** **Medium**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-22`
- **SUT Location:** `frontend-web/src/pages/Login.jsx:66`
- **Linked Test Case(s):** `FR02-TC17 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Open `http://localhost:5173/login`.
2. Submit invalid credentials (`WrongPassword1!`).
3. Compare vertical bounding box position of the red error banner vs the submit button.

- **Expected (SRS):** SRS FR-22 mandates form error messages appear **above** the submit button (`errorBox.y + errorBox.height <= submitBox.y`).
- **Actual (SUT):** Error banner `{error && <div className="bg-red-100 ...">}` is placed outside `</form>` below the submit button and registration link.
- **AI-Miss & Human Audit Analysis:** Stage 1/2 AI only checked `errorBanner.toBeVisible()`, missing layout placement defects. Stage 3 added geometric `boundingBox()` comparison in `FR02-TC17`.

**Evidence — Error banner rendered below Sign In button (Chromium):**
![Error banner rendered below Sign In button (Chromium)](../screenshots/bugs/FR02-TC17_chromium.png)
- Repository Path: [`screenshots/bugs/FR02-TC17_chromium.png`](../screenshots/bugs/FR02-TC17_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC17_chromium.png

---

### [BUG-FR02-05] Failed login increments login_attempts by +2, locking account after 2 wrong attempts instead of 3

- **GitHub Issue:** [#5](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/5)
- **Severity:** **High**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-02`
- **SUT Location:** `backend/server.js:54-56`
- **Linked Test Case(s):** `FR02-TC07, FR02-TC08 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Register a fresh user via `POST /api/register` (`login_attempts = 0`).
2. Submit 1 wrong password via `/login` -> inspect `login_attempts` via `/api/admin/users`.
3. On a second fresh user, submit 2 consecutive wrong passwords, then attempt a 3rd login with the **valid** password.

- **Expected (SRS):** Each wrong password increments `login_attempts` by `+1`. Account locks only at `>= 3` failures, so 2 wrong attempts followed by a valid password on attempt #3 must succeed with HTTP 200.
- **Actual (SUT):** `backend/server.js:54` executes `const newAttempts = user.login_attempts + 2;`. After 1 failure `login_attempts === 2`; after 2 failures `login_attempts === 4 >= 3`, locking the account early and rejecting the 3rd valid login with HTTP 403.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI reused seeded `test@eshop.com` and only checked lockout after 3 attempts, completely missing the `+2` counter bug and poisoning cross-browser tests. Stage 3 introduced ephemeral users per test, BVA for 1/2/3 attempts, and `expect.poll` against `/api/admin/users`.

**Evidence — FR02-TC07 Playwright error: expected login_attempts 1, received 2:**
![FR02-TC07 Playwright error: expected login_attempts 1, received 2](../screenshots/report_FR02-TC07_error.png)
- Repository Path: [`screenshots/report_FR02-TC07_error.png`](../screenshots/report_FR02-TC07_error.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/report_FR02-TC07_error.png

**Evidence — FR02-TC08 lockout triggered after only 2 wrong attempts (Chromium):**
![FR02-TC08 lockout triggered after only 2 wrong attempts (Chromium)](../screenshots/bugs/FR02-TC08_chromium.png)
- Repository Path: [`screenshots/bugs/FR02-TC08_chromium.png`](../screenshots/bugs/FR02-TC08_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC08_chromium.png

---

### [BUG-FR02-06] Account lockout duration is hardcoded to 180s (3 min) instead of 30s demo window

- **GitHub Issue:** [#6](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/6)
- **Severity:** **Medium**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-02`
- **SUT Location:** `backend/server.js:57`
- **Linked Test Case(s):** `FR02-TC10 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Register an ephemeral user via `POST /api/register`.
2. Trigger account lockout via consecutive wrong password logins.
3. Read `locked_until` timestamp from `GET /api/admin/users` and subtract lock initiation time.

- **Expected (SRS):** SRS FR-02 specifies a temporary lockout of **30 seconds** (`30000 ms`) for the demo environment (tested with `20s–45s` tolerance).
- **Actual (SUT):** `backend/server.js:57` computes `new Date(Date.now() + 180000).toISOString()`, locking the account for **180.1 seconds** (3 minutes).
- **AI-Miss & Human Audit Analysis:** Stage 1 AI never measured `locked_until` duration. Stage 3 polled `locked_until` immediately via API without blocking test execution for 180 seconds.

**Evidence — FR02-TC10 Playwright error: actual lockout 180.137s vs &lt;=45s:**
![FR02-TC10 Playwright error: actual lockout 180.137s vs &lt;=45s](../screenshots/report_FR02-TC10_error.png)
- Repository Path: [`screenshots/report_FR02-TC10_error.png`](../screenshots/report_FR02-TC10_error.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/report_FR02-TC10_error.png

**Evidence — FR02-TC10 browser failure state (Chromium):**
![FR02-TC10 browser failure state (Chromium)](../screenshots/bugs/FR02-TC10_chromium.png)
- Repository Path: [`screenshots/bugs/FR02-TC10_chromium.png`](../screenshots/bugs/FR02-TC10_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC10_chromium.png

---

### [BUG-FR02-07] Login form required labels omit '*' indicator and lack htmlFor input linkage

- **GitHub Issue:** [#7](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/7)
- **Severity:** **Low**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-22`
- **SUT Location:** `frontend-web/src/pages/Login.jsx:28, 38`
- **Linked Test Case(s):** `FR02-TC16 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Navigate to `http://localhost:5173/login`.
2. Inspect the `<label>` elements above the Email and Password inputs.

- **Expected (SRS):** SRS FR-22 requires `*` beside all mandatory field labels (`Email *`, `Mật khẩu *`) with accessible `<label for=...>` attributes.
- **Actual (SUT):** Labels render `Username` and `Mật khẩu` with neither `*` nor `htmlFor`.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI assumed accessible `<label for=...>` worked out of the box via `getByLabel()`. Stage 3 documented the unlinked labels and verified `*` markers explicitly in `FR02-TC16`.

**Evidence — Missing * required markers on Login labels (Chromium):**
![Missing * required markers on Login labels (Chromium)](../screenshots/bugs/FR02-TC16_chromium.png)
- Repository Path: [`screenshots/bugs/FR02-TC16_chromium.png`](../screenshots/bugs/FR02-TC16_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC16_chromium.png

---

### [BUG-FR02-08] Login submit button sets tabIndex={1}, breaking top-to-bottom keyboard Tab order

- **GitHub Issue:** [#8](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/8)
- **Severity:** **Low**
- **Feature:** FR-02: Login and Account Lockout
- **SRS Reference:** `FR-21`
- **SUT Location:** `frontend-web/src/pages/Login.jsx:56`
- **Linked Test Case(s):** `FR02-TC17 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Open `http://localhost:5173/login`.
2. Inspect `tabindex` attribute on `<button type="submit">Sign In</button>` and press `Tab`.

- **Expected (SRS):** SRS FR-21 requires Tab focus order from top to bottom, left to right (no positive `tabIndex` overriding form inputs).
- **Actual (SUT):** Submit button defines `tabIndex={1}`, placing it first in Tab focus order ahead of email and password inputs.
- **AI-Miss & Human Audit Analysis:** Stage 1/2 AI completely ignored keyboard accessibility / `tabindex` checks; Stage 3 added explicit attribute audit in `FR02-TC17`.

**Evidence — Login form showing Sign In button with tabIndex=1 defect context (Firefox):**
![Login form showing Sign In button with tabIndex=1 defect context (Firefox)](../screenshots/bugs/FR02-TC17_firefox.png)
- Repository Path: [`screenshots/bugs/FR02-TC17_firefox.png`](../screenshots/bugs/FR02-TC17_firefox.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR02-TC17_firefox.png

---

### [BUG-FR08-01] Unauthenticated direct navigation to /checkout is not blocked or redirected to /login

- **GitHub Issue:** [#9](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/9)
- **Severity:** **High**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-08`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:7-150, frontend-web/src/App.jsx:58`
- **Linked Test Case(s):** `FR08-TC-02 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Open a fresh incognito browser context without logging in.
2. Navigate directly to `http://localhost:5173/checkout`.

- **Expected (SRS):** Only logged-in users may proceed to checkout (`FR-08`); unauthenticated requests to `/checkout` must redirect to `/login`.
- **Actual (SUT):** The `/checkout` route renders `Xác Nhận Đơn Hàng` directly for anonymous visitors with `0 ₫` total and an enabled `Xác Nhận Thanh Toán` button.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI only tested clicking checkout from `/cart` (missing direct URL guard checks). Stage 3 added `FR08-TC-02` to test direct `/checkout` route protection.

**Evidence — Unauthenticated direct access rendering Checkout page (Chromium):**
![Unauthenticated direct access rendering Checkout page (Chromium)](../screenshots/bugs/FR08-TC-02_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-02_chromium.png`](../screenshots/bugs/FR08-TC-02_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-02_chromium.png

---

### [BUG-FR08-02] Checkout total payment amount renders as an editable &lt;input type='number'&gt;

- **GitHub Issue:** [#10](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/10)
- **Severity:** **High**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-08`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:93-102`
- **Linked Test Case(s):** `FR08-TC-05 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Login as a customer, add `Bàn phím cơ Keychron Q1` (`4,000,000 ₫`) to cart, and navigate to `/checkout`.
2. Inspect or type into the `Tổng tiền thanh toán (VND):` field (`4000000`).

- **Expected (SRS):** Total payment amount must be auto-calculated from cart and **not editable directly by the user** (`not.toBeEditable()`).
- **Actual (SUT):** `Checkout.jsx:93` renders an unrestricted `<input type="number" value={editableTotal} onChange={...} />`, allowing users to modify the payable amount (e.g. to `1` VND).
- **AI-Miss & Human Audit Analysis:** Stage 1 AI navigated via `page.goto('/checkout')` (wiping React `CartContext`) and checked `toBeDisabled()` rather than semantic `not.toBeEditable()` after adding real items through SPA navigation.

**Evidence — Editable total_amount input box on Checkout page (Chromium):**
![Editable total_amount input box on Checkout page (Chromium)](../screenshots/bugs/FR08-TC-05_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-05_chromium.png`](../screenshots/bugs/FR08-TC-05_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-05_chromium.png

---

### [BUG-FR08-03] POST /api/checkout blindly trusts client-supplied req.body.total_amount (price tampering vulnerability)

- **GitHub Issue:** [#11](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/11)
- **Severity:** **Critical**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-08`
- **SUT Location:** `backend/server.js:297-309`
- **Linked Test Case(s):** `FR08-TC-06 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Authenticate as a registered user and obtain a JWT token.
2. Send `POST http://localhost:3000/api/checkout` with item price `4,000,000` (`product_id: 5`, `quantity: 1`) but tampered `"total_amount": 1`.
3. Fetch `GET /api/orders/my-orders` and check persisted `total_amount`.

- **Expected (SRS):** Backend must recompute total server-side (`4,000,000`) and reject or ignore client-tampered `total_amount=1`.
- **Actual (SUT):** `backend/server.js:299-303` inserts `req.body.total_amount` directly into SQLite `orders`, persisting a valid `pending` order for `1 ₫` (`HTTP 200`).
- **AI-Miss & Human Audit Analysis:** Stage 1 AI only tested happy-path checkout UI and assumed `201 Created`, omitting API tamper-resistance verification entirely. Stage 3 added `FR08-TC-06` cross-checking `GET /api/orders/my-orders`.

**Evidence — FR08-TC-06 Playwright HTML report error: expected 4000000, received 1:**
![FR08-TC-06 Playwright HTML report error: expected 4000000, received 1](../screenshots/report_FR08-TC-06_api_error.png)
- Repository Path: [`screenshots/report_FR08-TC-06_api_error.png`](../screenshots/report_FR08-TC-06_api_error.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/report_FR08-TC-06_api_error.png

---

### [BUG-FR08-04] Shopping cart is not cleared after successful checkout (clearCart() unused)

- **GitHub Issue:** [#12](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/12)
- **Severity:** **Medium**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-08`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:8, 40-66`
- **Linked Test Case(s):** `FR08-TC-07 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log in, add `Bàn phím cơ Keychron Q1` to cart, and complete checkout (`Xác Nhận Thanh Toán`).
2. Click `Quay lại trang chủ` and click `Giỏ hàng` in the header.

- **Expected (SRS):** After checkout succeeds, the cart must be cleared (`Giỏ hàng của bạn đang trống`, 0 rows).
- **Actual (SUT):** `Checkout.jsx` imports `clearCart` on line 8 but never calls it inside `handleCheckout`; returning to `/cart` still displays the previously purchased item.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI stopped right after submitting checkout and never verified post-checkout state in `/cart`. Stage 3 added full SPA round-trip check in `FR08-TC-07`.

**Evidence — Purchased item still present in /cart after successful checkout (Chromium):**
![Purchased item still present in /cart after successful checkout (Chromium)](../screenshots/bugs/FR08-TC-07_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-07_chromium.png`](../screenshots/bugs/FR08-TC-07_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-07_chromium.png

---

### [BUG-FR08-05] Authenticated user with empty cart can submit a 0 VND order on /checkout

- **GitHub Issue:** [#13](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/13)
- **Severity:** **Medium**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-08`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:78-149`
- **Linked Test Case(s):** `FR08-TC-08 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log in as a customer with 0 items in cart.
2. Navigate to `http://localhost:5173/checkout` and inspect `Xác Nhận Thanh Toán` button.

- **Expected (SRS):** Checkout must guard against empty carts (disable submit button or redirect away from `/checkout`).
- **Actual (SUT):** Page displays `0 ₫` total with an active, enabled `Xác Nhận Thanh Toán` button allowing submission of an empty order.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI assumed empty cart was prevented and never wrote a negative empty-cart checkout guard case. Stage 3 added `FR08-TC-08`.

**Evidence — Enabled checkout button on empty cart (Chromium):**
![Enabled checkout button on empty cart (Chromium)](../screenshots/bugs/FR08-TC-08_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-08_chromium.png`](../screenshots/bugs/FR08-TC-08_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-08_chromium.png

---

### [BUG-FR08-06] Percent coupon calculation computes total * (1 - discount_value), inflating SAVE10 (10%) to 10x charge

- **GitHub Issue:** [#14](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/14)
- **Severity:** **Critical**
- **Feature:** FR-08 / FR-09: Checkout & Coupons
- **SRS Reference:** `FR-09`
- **SUT Location:** `backend/server.js:398-401, 418-421`
- **Linked Test Case(s):** `FR08-TC-09 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log in, add `Bàn phím cơ Keychron Q1` (`4,000,000 ₫`) to cart, and go to `/checkout`.
2. Enter coupon code `SAVE10` (`percent`, `discount_value = 10`) and click `Áp dụng`.

- **Expected (SRS):** SRS FR-09: `discount_amount = 4,000,000 * 10 / 100 = 400,000 ₫`; `final_amount = 3,600,000 ₫`.
- **Actual (SUT):** `backend/server.js:399` executes `Math.floor(total_amount * (1 - coupon.discount_value))`, yielding `Tiết kiệm: -36,000,000 ₫` and `Thành tiền: 40,000,000 ₫`!
- **AI-Miss & Human Audit Analysis:** Stage 1 AI only asserted `'Áp dụng thành công'` text appeared without verifying calculated discount math, completely missing the critical `-36,000,000 ₫` / `40,000,000 ₫` bug! Stage 3 verified exact locale-agnostic regexes for discount & final total.

**Evidence — SAVE10 showing -36,000,000 đ discount and 40,000,000 đ total (Chromium):**
![SAVE10 showing -36,000,000 đ discount and 40,000,000 đ total (Chromium)](../screenshots/bugs/FR08-TC-09_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-09_chromium.png`](../screenshots/bugs/FR08-TC-09_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-09_chromium.png

---

### [BUG-FR08-07] Coupon min_order_amount uses strict '&gt;' instead of '&gt;=', rejecting exact 300,000 VND threshold

- **GitHub Issue:** [#15](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/15)
- **Severity:** **Medium**
- **Feature:** FR-08 / FR-09: Checkout & Coupons
- **SRS Reference:** `FR-09 C3`
- **SUT Location:** `backend/server.js:379`
- **Linked Test Case(s):** `FR08-TC-13 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Send `POST http://localhost:3000/api/apply-coupon` with `{"code": "SAVE10", "total_amount": 299999}` -> expect HTTP 400.
2. Send `POST http://localhost:3000/api/apply-coupon` with `{"code": "SAVE10", "total_amount": 300000}` (`min_order_amount = 300000`).

- **Expected (SRS):** SRS FR-09 C3 specifies `>= min_order_amount`, so `300,000 ₫` must return HTTP 200 (`success: true`).
- **Actual (SUT):** `backend/server.js:379` checks `if (total_amount > coupon.min_order_amount)`, wrongly rejecting `300,000 ₫` with HTTP 400 (`Đơn hàng chưa đủ giá trị tối thiểu 300,000 ₫`).
- **AI-Miss & Human Audit Analysis:** Stage 1 AI omitted Boundary Value Analysis around `min_order_amount`. Stage 3 added exact BVA (`299,999` vs `300,000`) in `FR08-TC-13`.

**Evidence — FR08-TC-13 Playwright HTML report error: expected 200 at 300000, got 400:**
![FR08-TC-13 Playwright HTML report error: expected 200 at 300000, got 400](../screenshots/report_FR08-TC-13_api_error.png)
- Repository Path: [`screenshots/report_FR08-TC-13_api_error.png`](../screenshots/report_FR08-TC-13_api_error.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/report_FR08-TC-13_api_error.png

---

### [BUG-FR08-08] Checkout page uses &lt;h2&gt;Xác Nhận Đơn Hàng&lt;/h2&gt; with zero &lt;h1&gt; elements

- **GitHub Issue:** [#16](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/16)
- **Severity:** **Low**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-21`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:80`
- **Linked Test Case(s):** `FR08-TC-15 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log in, add an item, and navigate to `/checkout`.
2. Count `<h1>` elements on the page.

- **Expected (SRS):** SRS FR-21 requires every page to contain exactly one `<h1>` heading.
- **Actual (SUT):** Checkout page renders `<h2 className="text-2xl font-bold mb-6">Xác Nhận Đơn Hàng</h2>` with 0 `<h1>` tags.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI never audited semantic `<h1>` heading compliance on `/checkout`. Stage 3 added `FR08-TC-15`.

**Evidence — Checkout page missing &lt;h1&gt; heading (Chromium):**
![Checkout page missing &lt;h1&gt; heading (Chromium)](../screenshots/bugs/FR08-TC-15_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-15_chromium.png`](../screenshots/bugs/FR08-TC-15_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-15_chromium.png

---

### [BUG-FR08-09] Checkout subpage omits required breadcrumb navigation

- **GitHub Issue:** [#17](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/17)
- **Severity:** **Low**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-23`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:78-149`
- **Linked Test Case(s):** `FR08-TC-16 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Navigate to `/checkout` with an item in cart.
2. Look for a breadcrumb trail (`nav[aria-label="breadcrumb"]`, `.breadcrumb`, or link trail).

- **Expected (SRS):** SRS FR-23 explicitly mandates breadcrumbs on subpages (`Giỏ hàng, Thanh toán, Chi tiết sản phẩm`).
- **Actual (SUT):** No breadcrumb navigation component exists on `/checkout`.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI skipped SRS FR-23 navigation requirements. Stage 3 added `FR08-TC-16`.

**Evidence — Checkout subpage without breadcrumb navigation (Chromium):**
![Checkout subpage without breadcrumb navigation (Chromium)](../screenshots/bugs/FR08-TC-16_chromium.png)
- Repository Path: [`screenshots/bugs/FR08-TC-16_chromium.png`](../screenshots/bugs/FR08-TC-16_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-16_chromium.png

---

### [BUG-FR08-10] Checkout submit CTA 'Xác Nhận Thanh Toán' is styled green (bg-green-600) instead of blue

- **GitHub Issue:** [#18](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/18)
- **Severity:** **Low**
- **Feature:** FR-08: Checkout (Thanh toán)
- **SRS Reference:** `FR-21`
- **SUT Location:** `frontend-web/src/pages/Checkout.jsx:145`
- **Linked Test Case(s):** `FR08-TC-17 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Navigate to `/checkout` with an item in cart.
2. Inspect computed `background-color` of button `Xác Nhận Thanh Toán`.

- **Expected (SRS):** SRS FR-21 requires positive action buttons (`Submit`, `Mua hàng`) to use blue (`b > g && b > r`).
- **Actual (SUT):** Button uses `bg-green-600` (`rgb(22, 163, 74)`), failing computed color checks across Chromium, Firefox, and WebKit.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI relied on `button.bg-green-600` as a selector rather than asserting the SRS blue-button requirement! Stage 3 switched interaction selector to `getByRole('button', { name: 'Xác Nhận Thanh Toán' })` and asserted RGB blue dominance in `FR08-TC-17`.

**Evidence — Green submit button on Checkout page (Firefox):**
![Green submit button on Checkout page (Firefox)](../screenshots/bugs/FR08-TC-17_firefox.png)
- Repository Path: [`screenshots/bugs/FR08-TC-17_firefox.png`](../screenshots/bugs/FR08-TC-17_firefox.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR08-TC-17_firefox.png

---

### [BUG-FR06-01] Product Detail 'Thêm vào giỏ hàng' button ignores first click (clickCount === 0)

- **GitHub Issue:** [#19](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/19)
- **Severity:** **Medium**
- **Feature:** FR-06: Product Detail (Discovered during FR-08 E2E Automation)
- **SRS Reference:** `FR-06, FR-24`
- **SUT Location:** `frontend-web/src/pages/ProductDetail.jsx:21-25`
- **Linked Test Case(s):** `Observed in addItemsViaProductDetail helper across FR08-TC-01..17 (tests/fr08-checkout.spec.js:116-125)`

**Steps to Reproduce:**
1. Open `http://localhost:5173/product/5` (`Bàn phím cơ Keychron Q1`).
2. Click `Thêm vào giỏ hàng` **once**.

- **Expected (SRS):** First click adds item to cart immediately and shows visual feedback (`Đã thêm`).
- **Actual (SUT):** `ProductDetail.jsx:22-25` runs `if (clickCount === 0) { setClickCount(1); return; }`, silently swallowing the first click and requiring two clicks to add any item.
- **AI-Miss & Human Audit Analysis:** Stage 1/2 AI clicked `Thêm vào giỏ hàng` once and used `page.goto('/checkout')`, failing every downstream checkout test (and even a fast double-click raced on Firefox React state commits). Stage 3 resolved this cleanly with an `expect(...).toPass()` retry loop until `Đã thêm` renders while documenting this as a genuine FR-06 SUT defect.

**Evidence — Product Detail page /product/5 where first click on 'Thêm vào giỏ hàng' is swallowed:**
![Product Detail page /product/5 where first click on 'Thêm vào giỏ hàng' is swallowed](../screenshots/BUG-FR06-01_product_detail.png)
- Repository Path: [`screenshots/BUG-FR06-01_product_detail.png`](../screenshots/BUG-FR06-01_product_detail.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/BUG-FR06-01_product_detail.png

---

### [BUG-FR19-01] Admin can delete own currently logged-in account (missing both UI disable guard & backend check)

- **GitHub Issue:** [#20](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/20)
- **Severity:** **High**
- **Feature:** FR-19: User Management (Admin)
- **SRS Reference:** `FR-19`
- **SUT Location:** `frontend-admin/src/App.jsx:906-911 & backend/server.js:504-508`
- **Linked Test Case(s):** `FR19-TC-07, FR19-TC-08 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log into Web Admin (`http://localhost:5174`) as `admin@eshop.com` and click `Người dùng`.
2. Observe the `Xóa` button on row `id=1 (admin@eshop.com)` (not disabled).
3. Log in as an ephemeral temp admin (`role='admin'`) and click `Xóa` on its own row (`DELETE /api/admin/users/:id`).

- **Expected (SRS):** UI disables/hides `Xóa` on the logged-in admin row, and backend `DELETE /api/admin/users/:id` blocks `req.user.id === Number(req.params.id)` with HTTP 400/403.
- **Actual (SUT):** UI renders an enabled red `Xóa` button on every row including self, and backend executes `DELETE FROM users WHERE id = ?` returning HTTP 200 and deleting the active admin account.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI only checked `toBeDisabled()` on `admin@eshop.com` without testing the backend API guard safely. Stage 3 split UI check (`FR19-TC-07`) from API self-deletion check using a disposable escalated temp admin (`FR19-TC-08`) so `admin@eshop.com` (`id=1`) is never deleted.

**Evidence — Enabled Xóa button on logged-in admin@eshop.com row (Chromium):**
![Enabled Xóa button on logged-in admin@eshop.com row (Chromium)](../screenshots/bugs/FR19-TC-07_chromium.png)
- Repository Path: [`screenshots/bugs/FR19-TC-07_chromium.png`](../screenshots/bugs/FR19-TC-07_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR19-TC-07_chromium.png

**Evidence — Self-deleted ephemeral admin row missing after HTTP 200 self-delete (Chromium):**
![Self-deleted ephemeral admin row missing after HTTP 200 self-delete (Chromium)](../screenshots/bugs/FR19-TC-08_chromium.png)
- Repository Path: [`screenshots/bugs/FR19-TC-08_chromium.png`](../screenshots/bugs/FR19-TC-08_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR19-TC-08_chromium.png

---

### [BUG-FR19-02] GET /api/admin/users omits phone column, leaving Admin UI 'Số ĐT' always blank

- **GitHub Issue:** [#21](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/21)
- **Severity:** **Medium**
- **Feature:** FR-19: User Management (Admin)
- **SRS Reference:** `FR-04, FR-19`
- **SUT Location:** `backend/server.js:494-502 & frontend-admin/src/App.jsx:891, 904`
- **Linked Test Case(s):** `FR19-TC-05 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Register a user and save `phone: "0912345678"` via `PUT /api/users/me` (verified saved via `GET /api/users/me`).
2. Log into Web Admin (`:5174`), open `Người dùng`, and inspect column `Số ĐT` for that user.

- **Expected (SRS):** `Số ĐT` cell displays `0912345678` returned by `GET /api/admin/users`.
- **Actual (SUT):** `backend/server.js:496` runs `SELECT id, name, email, role, login_attempts, locked_until, shipping_address FROM users` without `phone`, leaving every `Số ĐT` table cell blank.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI only looked at basic list/delete flows and skipped data-parity checks between `PUT /api/users/me` and the Admin table's `Số ĐT` column. Stage 3 added `FR19-TC-05`.

**Evidence — Blank Số ĐT column in Web Admin table despite user having saved phone 0912345678 (Chromium):**
![Blank Số ĐT column in Web Admin table despite user having saved phone 0912345678 (Chromium)](../screenshots/bugs/FR19-TC-05_chromium.png)
- Repository Path: [`screenshots/bugs/FR19-TC-05_chromium.png`](../screenshots/bugs/FR19-TC-05_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR19-TC-05_chromium.png

---

### [BUG-FR19-03] Admin user endpoints check JWT validity only, omitting role='admin' check (Broken Access Control)

- **GitHub Issue:** [#22](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/22)
- **Severity:** **Critical**
- **Feature:** FR-19 / FR-12: Admin Access Control
- **SRS Reference:** `FR-12, SEC-03`
- **SUT Location:** `backend/server.js:494-508`
- **Linked Test Case(s):** `FR19-TC-10 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Register and authenticate a regular customer (`role === 'user'`) to obtain `userToken`.
2. Call `GET http://localhost:3000/api/admin/users` and `DELETE http://localhost:3000/api/admin/users/<targetId>` with `Authorization: Bearer <userToken>`.

- **Expected (SRS):** SRS FR-12 & SEC-03: Both admin endpoints must verify `req.user.role === 'admin'` and reject non-admin JWTs with HTTP 403 Forbidden.
- **Actual (SUT):** `GET /api/admin/users` and `DELETE /api/admin/users/:id` only attach `authenticateToken`, returning HTTP 200 to regular users and allowing full user listing and account deletion!
- **AI-Miss & Human Audit Analysis:** Stage 1 AI only tested Web Admin UI login rejection (`alert('Bạn không phải là admin!')`), missing that the backend API completely lacks server-side RBAC enforcement. Stage 3 added `FR19-TC-10` exposing both `GET` and `DELETE` RBAC bypasses.

**Evidence — FR19-TC-10 Playwright HTML report error: non-admin JWT got HTTP 200 on GET and DELETE /api/admin/users:**
![FR19-TC-10 Playwright HTML report error: non-admin JWT got HTTP 200 on GET and DELETE /api/admin/users](../screenshots/report_FR19-TC-10_api_error.png)
- Repository Path: [`screenshots/report_FR19-TC-10_api_error.png`](../screenshots/report_FR19-TC-10_api_error.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/report_FR19-TC-10_api_error.png

---

### [BUG-FR19-04] Clicking Xóa immediately deletes user without confirmation dialog or modal

- **GitHub Issue:** [#23](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/23)
- **Severity:** **Medium**
- **Feature:** FR-19: User Management (Admin)
- **SRS Reference:** `FR-19, FR-24`
- **SUT Location:** `frontend-admin/src/App.jsx:76-83, 906-911`
- **Linked Test Case(s):** `FR19-TC-12 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log into Web Admin (`:5174`) and open `Người dùng`.
2. Register an ephemeral target user and click `Xóa` on that user's row.

- **Expected (SRS):** Destructive deletion must prompt an explicit confirmation dialog (`window.confirm`) or modal before issuing `DELETE /api/admin/users/:id`.
- **Actual (SUT):** `onClick={() => deleteUser(u.id)}` fires `DELETE /api/admin/users/:id` immediately with zero confirmation prompt.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI blindly wrote `await page.getByRole('button', { name: 'Confirm' }).click()`, causing the happy-path delete test to hang forever. Stage 3 separated happy-path deletion (`FR19-TC-06`) from confirmation verification (`FR19-TC-12`) using `Promise.race`.

**Evidence — Web Admin Users table immediately after Xóa without confirmation (Chromium):**
![Web Admin Users table immediately after Xóa without confirmation (Chromium)](../screenshots/bugs/FR19-TC-12_chromium.png)
- Repository Path: [`screenshots/bugs/FR19-TC-12_chromium.png`](../screenshots/bugs/FR19-TC-12_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR19-TC-12_chromium.png

---

### [BUG-FR19-05] Users table header select-all checkbox is unwired (no state or onChange handler)

- **GitHub Issue:** [#24](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/24)
- **Severity:** **Low**
- **Feature:** FR-19: User Management (Admin)
- **SRS Reference:** `FR-19`
- **SUT Location:** `frontend-admin/src/App.jsx:885-900`
- **Linked Test Case(s):** `FR19-TC-14 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Log into Web Admin (`:5174`) and open `Người dùng`.
2. Click the header `<input type="checkbox" />` in the `<thead>` row.

- **Expected (SRS):** Checking the header select-all checkbox checks all user row checkboxes.
- **Actual (SUT):** Both header and row checkboxes are uncontrolled `<input type="checkbox" />` elements without `checked`/`onChange`; toggling the header checkbox leaves all row checkboxes unchecked.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI ignored the table checkboxes completely. Stage 3 tested individual checkbox state (`FR19-TC-13`) and header select-all propagation (`FR19-TC-14`).

**Evidence — Header checkbox checked while all user row checkboxes remain unchecked (Chromium):**
![Header checkbox checked while all user row checkboxes remain unchecked (Chromium)](../screenshots/bugs/FR19-TC-14_chromium.png)
- Repository Path: [`screenshots/bugs/FR19-TC-14_chromium.png`](../screenshots/bugs/FR19-TC-14_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR19-TC-14_chromium.png

---

### [BUG-FR19-06] Web Admin Login violates FR-21 & FR-22 (no &lt;h1&gt;, no type='email', English labels, alert() error)

- **GitHub Issue:** [#25](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/25)
- **Severity:** **Low**
- **Feature:** FR-19: User Management (Admin)
- **SRS Reference:** `FR-21, FR-22`
- **SUT Location:** `frontend-admin/src/App.jsx:61-74, 188-215 (also 883-904)`
- **Linked Test Case(s):** `FR19-TC-15 (Chromium, Firefox, WebKit)`

**Steps to Reproduce:**
1. Open `http://localhost:5174/` while unauthenticated.
2. Inspect `<h1>` count, email input `type`, button label (`Login`), and submit invalid credentials to observe error feedback.

- **Expected (SRS):** Single `<h1>` heading, `type="email"` on email input, Vietnamese UI labels (`Đăng nhập`), and inline error message above submit button. *(Also observed: Users table omits `name` column even though `GET /api/admin/users` returns `name`.)*
- **Actual (SUT):** Renders `<h2>Admin Login</h2>` (0 `<h1>`), `<input>` without `type="email"`, English `'Admin Login'`/`'Password'`/`'Login'` text, and blocking `window.alert('Đăng nhập thất bại')` instead of inline error.
- **AI-Miss & Human Audit Analysis:** Stage 1 AI targeted `http://localhost:5173/admin` with `getByLabel('Email')` instead of `:5174` placeholders. Stage 3 separated functional admin login helpers from strict SRS UI contract checks (`FR19-TC-15`) with tightened soft-assertion timeouts.

**Evidence — Web Admin Login screen showing English labels, no &lt;h1&gt;, and blocking alert flow (Chromium):**
![Web Admin Login screen showing English labels, no &lt;h1&gt;, and blocking alert flow (Chromium)](../screenshots/bugs/FR19-TC-15_chromium.png)
- Repository Path: [`screenshots/bugs/FR19-TC-15_chromium.png`](../screenshots/bugs/FR19-TC-15_chromium.png) | Raw URL: https://raw.githubusercontent.com/nhUit296/hw04-eshop-automation-23120312/main/screenshots/bugs/FR19-TC-15_chromium.png

---
