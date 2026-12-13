# HW04 Main Automation Report — EShop Multi-Browser E2E Testing

- **Student:** Thach Nhu (`23120312`)
- **Course / Lab:** Software Testing — HW04: AI-Assisted Automated E2E Testing (Playwright)
- **GitHub Repository:** [https://github.com/nhUit296/hw04-eshop-automation-23120312](https://github.com/nhUit296/hw04-eshop-automation-23120312)
- **GitHub Issues (25 Verified SUT Bugs):** [https://github.com/nhUit296/hw04-eshop-automation-23120312/issues](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues)
- **Demo Video Link:** Not submitted (Student opted out of Task 2 Demo Video — 0 / 15 self-assessed points)
- **Self-Assessed Grade:** **85 / 100** (`25 + 25 + 25 + 0 + 10 = 85`; submission archive: `23120312_HW04_AI_Automation_085.zip`)

---

## 1. Executive Summary

This project applies an AI-assisted, human-audited Playwright End-to-End (E2E) automation workflow to verify three core functional modules of the EShop e-commerce system (`sut/SRS.md` & `sut/api_specification.md`) across **Chromium**, **Firefox**, and **WebKit**:

1. **Feature A (`FR-02`):** Login and Account Lockout (`tests/fr02-login.spec.js` + `data/fr02_login.json` — **17** test cases).
2. **Feature B (`FR-08`):** Checkout & Coupon Processing (`tests/fr08-checkout.spec.js` + `data/fr08_checkout.json` — **17** test cases).
3. **Feature C (`FR-19`):** Admin User Management (`tests/fr19-admin-users.spec.js` + `data/fr19_admin_users.json` — **16** test cases).

Across all **50** automated test cases executed on **3** browser engines (**150** total test executions in the consolidated suite plus **9** isolated `feature x browser` runs = **10** HTML reports archived under `reports/`), the final suites achieved **78 Passed** and **72 Failed** (**26 Pass / 24 Fail** consistently on every browser engine, **0** flaky, **0** skipped). Every single one of the **72** failures reflects a **genuine System Under Test (SUT) defect**, with **0** remaining test-script defects.

Consolidation and deduplication yielded **25 genuine SUT defects** (**3 Critical**, **5 High**, **9 Medium**, **8 Low**), including **8** defects in `FR-02`, **10** in `FR-08`/`FR-09`, **1** cross-feature blocker in `FR-06` (`ProductDetail.jsx` first-click swallow), and **6** in `FR-19`. All **25** bugs are filed on GitHub Issues (`#1`–`#25`) with reproducible steps and screenshot evidence.

---

## 2. System Topology & Test Engineering Architecture

### 2.1 Multi-Application SUT Architecture

EShop consists of three decoupled local servers orchestrated deterministically by [`scripts/run_matrix.mjs`](../scripts/run_matrix.mjs):

| Component | Stack | Default URL | Role in Automation |
| :--- | :--- | :--- | :--- |
| **Backend API** | Node.js + Express + SQLite (`backend/server.js`, `backend/database.js`) | `http://localhost:3000` | Auth (`/api/login`, `/api/register`), Checkout/Coupons (`/api/checkout`, `/api/apply-coupon`), Admin APIs (`/api/admin/users`) |
| **Customer Web App** | React + Vite + Tailwind (`frontend-web/`) | `http://localhost:5173` | Target for `FR-02` (`/login`) and `FR-08` (`/`, `/product/:id`, `/cart`, `/checkout`) |
| **Web Admin App** | React + Vite + Tailwind (`frontend-admin/`) | `http://localhost:5174` | Separate Vite SPA targeted explicitly by `FR-19` (`ADMIN_URL=http://localhost:5174`) |

### 2.2 External Data-Driven Design (Zero Inline Test Arrays)

Every test suite separates logic from test data cleanly:
- [`tests/fr02-login.spec.js`](../tests/fr02-login.spec.js) dynamically reads **17** cases from [`data/fr02_login.json`](../data/fr02_login.json).
- [`tests/fr08-checkout.spec.js`](../tests/fr08-checkout.spec.js) dynamically reads **17** cases from [`data/fr08_checkout.json`](../data/fr08_checkout.json).
- [`tests/fr19-admin-users.spec.js`](../tests/fr19-admin-users.spec.js) dynamically reads **16** cases from [`data/fr19_admin_users.json`](../data/fr19_admin_users.json).

All three suites resolve dataset paths dynamically from both `tests/` and `stages/` directories and attach per-test `test.info().annotations` (`Run by: 23120312`, ISO-8601 `Timestamp`, `Feature`, `Case ID`, `SRS Ref`).

### 2.3 Playwright Assertion Patterns Implemented (`>= 3` Required)

Each suite uses **5 to 8** distinct Playwright assertion patterns, exceeding the minimum requirement of 3:

| Assertion Pattern | Playwright API Examples | Usage Across Suites |
| :--- | :--- | :--- |
| **1. URL / Navigation** | `expect(page).toHaveURL(...)`, `not.toHaveURL(...)` | Login redirect to `/`, guest checkout redirect to `/login`, Admin login & logout routing |
| **2. Visibility & Text Content** | `expect(loc).toBeVisible()`, `toContainText(...)`, `toHaveText(...)`, `not.toContainText(...)` | Error banners, `"Thanh toán thành công!"`, coupon discount math regexes, UTF-8 Vietnamese labels |
| **3. DOM Attributes & Values** | `toHaveAttribute('type', 'email')`, `toHaveAttribute('required', '')`, `toHaveValue(...)` | HTML5 input type & required contracts, active nav class `text-blue-400`, editable total value |
| **4. Editability, Disabled & Checked State** | `not.toBeEditable()`, `toBeDisabled()`, `toBeChecked()`, `not.toBeChecked()` | Checkout non-editable total check, empty-cart guard, self-delete button guard, user table checkboxes |
| **5. Element Counts & Layout Geometry** | `toHaveCount(1)`, `toHaveCount(0)`, `boundingBox()` comparison (`errorBottom <= submitTop`) | Single `<h1>` rule (`FR-21`), empty cart rows, deleted user row removal, error banner above submit button (`FR-22`) |
| **6. Computed CSS Color** | `getComputedStyle(el).backgroundColor` RGB dominance (`rgb.b > rgb.g`) | Positive checkout CTA blue vs green (`FR08-TC-17`, `FR-21`) |
| **7. API Status, JWT & DB State** | `expect(res.status()).toBe(...)`, `toMatch(JWT_REGEX)`, `expect.poll(...)` | `POST /api/checkout` tamper integrity, `login_attempts` increment, `locked_until` delta, RBAC `403`, `/api/users/me` Bearer check |

---

## 3. Multi-Browser Execution Results (`3 x 3` Matrix + Consolidated)

All 10 HTML reports were generated via [`scripts/run_matrix.mjs`](../scripts/run_matrix.mjs) and verified programmatically via [`scripts/collect_results.mjs`](../scripts/collect_results.mjs) (`hasRunBy = true`, `hasIso = true` on all 10 reports).

| # | Feature | Browser | Total | Passed | Failed | Skipped | Report Link |
| :-: | :--- | :--- | :-: | :-: | :-: | :-: | :--- |
| 1 | `fr02-login` | `chromium` | 17 | 10 | 7 | 0 | [`reports/fr02-login-chromium-2026-12-13T16-08-55.196Z/index.html`](../reports/fr02-login-chromium-2026-12-13T16-08-55.196Z/index.html) |
| 2 | `fr02-login` | `firefox` | 17 | 10 | 7 | 0 | [`reports/fr02-login-firefox-2026-12-13T16-09-24.741Z/index.html`](../reports/fr02-login-firefox-2026-12-13T16-09-24.741Z/index.html) |
| 3 | `fr02-login` | `webkit` | 17 | 10 | 7 | 0 | [`reports/fr02-login-webkit-2026-12-13T16-11-02.855Z/index.html`](../reports/fr02-login-webkit-2026-12-13T16-11-02.855Z/index.html) |
| 4 | `fr08-checkout` | `chromium` | 17 | 7 | 10 | 0 | [`reports/fr08-checkout-chromium-2026-12-13T16-23-19.835Z/index.html`](../reports/fr08-checkout-chromium-2026-12-13T16-23-19.835Z/index.html) |
| 5 | `fr08-checkout` | `firefox` | 17 | 7 | 10 | 0 | [`reports/fr08-checkout-firefox-2026-12-13T16-46-14.139Z/index.html`](../reports/fr08-checkout-firefox-2026-12-13T16-46-14.139Z/index.html) |
| 6 | `fr08-checkout` | `webkit` | 17 | 7 | 10 | 0 | [`reports/fr08-checkout-webkit-2026-12-13T16-27-57.583Z/index.html`](../reports/fr08-checkout-webkit-2026-12-13T16-27-57.583Z/index.html) |
| 7 | `fr19-admin-users` | `chromium` | 16 | 9 | 7 | 0 | [`reports/fr19-admin-users-chromium-2026-12-13T16-29-45.355Z/index.html`](../reports/fr19-admin-users-chromium-2026-12-13T16-29-45.355Z/index.html) |
| 8 | `fr19-admin-users` | `firefox` | 16 | 9 | 7 | 0 | [`reports/fr19-admin-users-firefox-2026-12-13T16-30-13.029Z/index.html`](../reports/fr19-admin-users-firefox-2026-12-13T16-30-13.029Z/index.html) |
| 9 | `fr19-admin-users` | `webkit` | 16 | 9 | 7 | 0 | [`reports/fr19-admin-users-webkit-2026-12-13T16-31-42.393Z/index.html`](../reports/fr19-admin-users-webkit-2026-12-13T16-31-42.393Z/index.html) |
| **10** | **Consolidated (3x3)** | **All 3** | **150** | **78** | **72** | **0** | [`reports/consolidated-3browsers-2026-12-13T16-32-23.411Z/index.html`](../reports/consolidated-3browsers-2026-12-13T16-32-23.411Z/index.html) |

### Sample Playwright HTML Report Screenshots (`Run by: 23120312` + ISO Timestamp)

![Consolidated 3-Browser Playwright HTML Report](../screenshots/playwright_html_report_consolidated.png)

![FR-02 Chromium Playwright HTML Report](../screenshots/playwright_html_report_fr02_chromium.png)

---

## 4. Stage 1 -> Stage 2 -> Stage 3 AI Gap & Human Review Analysis

Git history documents **12 commits** modifying `tests/*.spec.js` across sequential Stage 1 (`feat`: raw AI draft), Stage 2 (`refactor`: external data-driven + assertion patterns), and Stage 3 (`fix`: human audit against live JSX/Express code and multi-browser verification):

- **FR-02 Commits:** `b988e57` (Stage 1) -> `ca00cd3` (Stage 2) -> `818a3d5` (Stage 3)
- **FR-08 Commits:** `1b816a8` (Stage 1) -> `62cb944` (Stage 2) -> `f78dfcc` (Stage 3) -> `c0e8b0f` (heading wait fix) -> `3558601` (Firefox add-to-cart click retry fix)
- **FR-19 Commits:** `257d4c1` (Stage 1) -> `5db953c` (Stage 2) -> `25755b8` (Stage 3) -> `a141bef` (HTTP 304 reload + soft-assert timeouts)

### 4.1 FR-02 (Login & Account Lockout) — What AI Got Wrong/Missed & Why

| Gap ID | What AI Missed / Got Wrong | Root Cause Category | Human Engineering Fix (Stage 3) |
| :--- | :--- | :--- | :--- |
| `GAP-01` | Inline array of 5 trivial scenarios inside `.spec.js`. | **Prompt Quality** (no external dataset or matrix coverage requirement in Stage 1). | Extracted **17** structured scenarios (EP, BVA, State, SQLi/XSS, UI contracts) into `data/fr02_login.json`. |
| `GAP-02` | Used `getByLabel('Email')` and `getByRole('button', { name: 'Đăng nhập' })`, breaking even positive login tests. | **Model Limitation + Missing DOM Context** (`Login.jsx` has unlinked `<label>Username</label>` without `htmlFor`, `type="text"`, and button `"Sign In"`). | Switched interaction helpers to `form input.nth(0/1)` & `form button[type="submit"]`; isolated SRS DOM rules into `FR02-TC15`/`TC16`. |
| `GAP-03` | Targeted seeded `test@eshop.com` in lockout tests, locking subsequent Chromium/Firefox/WebKit tests. | **Feature Characteristic** (persistent SQLite `login_attempts` / `locked_until` mutation across runs). | Provisioned unique ephemeral users via `POST /api/register` per lockout/wrong-password test with `finally` cleanup. |
| `GAP-04` | Used `waitForTimeout(1500)` and risked exceeding 30s timeout across multiple failing soft assertions. | **Feature Characteristic + Model Limitation** (`server.js` returns 401 before awaiting SQLite `UPDATE` callback). | Replaced sleeps with `waitForResponse('/api/login')`, `waitForRequest('/api/users/me')`, `expect.poll(...)`, and `{ timeout: 1000 }` soft UI assertions. |
| `GAP-05` | Expected UI error div to display backend 403 `"Tài khoản đã bị khóa"` text verbatim. | **Model Limitation + Missing DOM Context** (`Login.jsx:18` overwrites `err.response.data.error` with static `"Đăng nhập thất bại..."`). | Split API 403 lockout message check from UI error banner check in `FR02-TC09`. |

### 4.2 FR-08 (Checkout & Coupons) — What AI Got Wrong/Missed & Why

| Fix ID | What AI Missed / Got Wrong | Root Cause Category | Human Engineering Fix (Stage 3) |
| :--- | :--- | :--- | :--- |
| `FIX-01` | Used `input[type="email"]`, `getByLabel('Username')`, and `'Đăng nhập'` button in login helper. | **Model Limitation + Feature Characteristic** (`Login.jsx` unlinked labels, `type="text"`, `"Sign In"`). | Scoped `form.locator('input').nth(0/1)`, `'Sign In'`, `waitForResponse('/api/login')`, and header `"Chào,"` readiness. |
| `FIX-02` | Called `page.goto('/checkout')` after adding items to cart. | **Feature Characteristic + Model Limitation** (`CartContext.jsx` stores cart in volatile React `useState([])` with no `localStorage`). | Navigated purely via SPA React Router links (`EShop` -> `Xem chi tiết` -> `Giỏ hàng` -> `Tiến hành thanh toán`). |
| `FIX-03` | Clicked `"Thêm vào giỏ hàng"` once + `waitForTimeout(500)`; later a fast double-click raced Firefox React commits. | **Prompt Quality + Feature Characteristic** (`ProductDetail.jsx:22-25` swallows `clickCount === 0` first click). | Implemented `expect(...).toPass({ timeout: 8000 })` retry loop until `"Đã thêm"` renders (`3558601`). |
| `FIX-04` | Asserted HTTP `201` + `/orders` redirect and used raw `button.bg-green-600` CSS selector. | **Model Limitation** (hallucinated REST defaults instead of reading `Checkout.jsx` & `server.js`, and used buggy green class as selector). | Asserted `200`, `"Thanh toán thành công!"`, `/api/orders/my-orders`, accessible role selector, and explicit RGB blue check (`FR08-TC-17`). |
| `FIX-05` | Omitted `page.once('dialog')` before unauthenticated `"Tiến hành thanh toán"` click. | **Feature Characteristic** (`Cart.jsx:13` triggers synchronous `window.alert()` before `navigate('/login')`). | Registered `page.once('dialog')` pre-click (`FR08-TC-01`). |
| `FIX-06` | Reused `test@eshop.com` on `SAVE10` (`max_uses_per_user=1`) and hardcoded locale formatting. | **Prompt Quality** (no cross-browser coupon isolation or external JSON separation in Stage 1). | Externalized **17** cases to `data/fr08_checkout.json`, created ephemeral users per case, used locale-agnostic VND regexes, and waited for Checkout heading (`c0e8b0f`). |

### 4.3 FR-19 (Admin User Management) — What AI Got Wrong/Missed & Why

| Fix ID | What AI Missed / Got Wrong | Root Cause Category | Human Engineering Fix (Stage 3) |
| :--- | :--- | :--- | :--- |
| `FIX-01` | Navigated to `/admin` on default `baseURL` (`:5173`). | **Prompt Quality + Multi-App Architecture** (Web Admin is a separate Vite server on `http://localhost:5174`). | Explicitly configured `ADMIN_URL = http://localhost:5174` in `data/fr19_admin_users.json` while keeping `API_URL = :3000`. |
| `FIX-02` | Used `getByLabel('Email')` and `getByRole('link', { name: 'Users' })`. | **Model Limitation / Missing DOM Grounding** (`frontend-admin/src/App.jsx` uses placeholders and Vietnamese sidebar `<li>` items). | Switched to `getByPlaceholder`, exact `'Login'` button, and exact `<li>` regex (`Người dùng`, `Đăng xuất`). |
| `FIX-03` | Assumed confirmation modal `'Confirm'` button on delete and `'403 Forbidden'` HTML banner for non-admin login. | **Model Limitation vs Actual SUT** (`App.jsx` shows `window.alert('Bạn không phải là admin!')` and deletes immediately without modal). | Separated `FR19-TC-06` from `FR19-TC-12` (`Promise.race` over DELETE vs dialog/modal) and captured native alert in `FR19-TC-09`. |
| `FIX-04` | Deleted seeded `test@eshop.com` and lacked safe self-delete test strategy. | **Feature Characteristic** (destructive SQLite deletes poison subsequent tests and other browsers). | Registered ephemeral users + escalated temporary admin for `FR19-TC-08` with `try/finally` cleanup, keeping `id=1,2` intact. |
| `FIX-05` | Used `waitForTimeout(500..1500)`, substring `tr:has-text`, and broke on HTTP `304` ETag reload cache in Firefox/WebKit. | **Model Habit + Browser Cache Difference** (`304 Not Modified` on reload; `tr:has-text` partial email collisions). | Used `waitForResponse`, exact `td:nth-child(3)` regex, `[200, 304]` acceptance + Bearer API verification (`a141bef`), and tightened soft timeouts (`FR19-TC-15`). |

---

## 5. Summary of 25 Genuine SUT Bugs Discovered

All **25** deduplicated genuine defects have been verified across browsers and logged on GitHub Issues (`#1`–`#25`). Full steps, expected vs. actual results, and failure PNGs are documented in [`docs/BUG_REPORT.md`](BUG_REPORT.md) ([PDF](BUG_REPORT.pdf)).

| Feature | Bug IDs | Count | Highlights (Critical / High Defects) |
| :--- | :--- | :-: | :--- |
| **FR-02** | `BUG-FR02-01` .. `BUG-FR02-08` | **8** | `BUG-FR02-02` (**High**: plaintext `type="text"` password & no email validation), `BUG-FR02-05` (**High**: `+2` attempts locks at 2 failures instead of 3), `BUG-FR02-06` (**Medium**: `180s` lockout vs `30s`), plus `5` UI/FR-21/FR-22 violations |
| **FR-08 / FR-06** | `BUG-FR08-01` .. `BUG-FR08-10`, `BUG-FR06-01` | **11** | `BUG-FR08-03` (**Critical**: `POST /api/checkout` accepts client `total_amount=1`), `BUG-FR08-06` (**Critical**: `SAVE10` computes `1 - discount_value`, charging `40,000,000 ₫` on `4,000,000 ₫`!), `BUG-FR08-01` (**High**: `/checkout` accessible unauthenticated), `BUG-FR08-02` (**High**: editable total input), `BUG-FR06-01` (**Medium**: first add-to-cart click ignored) |
| **FR-19** | `BUG-FR19-01` .. `BUG-FR19-06` | **6** | `BUG-FR19-03` (**Critical**: `/api/admin/users` lacks `role === 'admin'` RBAC check!), `BUG-FR19-01` (**High**: admin can delete own active account in UI & API), `BUG-FR19-02` (**Medium**: missing `phone` in SQL SELECT), `BUG-FR19-04` (**Medium**: no delete confirmation) |
| **Total** | **`#1` – `#25`** | **25** | **3 Critical, 5 High, 9 Medium, 8 Low** |

---

## 6. Reusable Agent Skill (`eshop-playwright-testgen`)

The entire 5-phase methodology (SRS & JSX Inspection -> External CSV/JSON Generation -> Assertion-Rich Spec Compilation -> Multi-Browser Execution -> Human Selector/Wait Audit) is packaged as a reusable Agent Skill:
- **Skill Specification:** [`agent-skill/eshop-playwright-testgen/SKILL.md`](../agent-skill/eshop-playwright-testgen/SKILL.md)
- **Design & Pseudocode Guide:** [`agent-skill/DESIGN_AND_SKILL_GUIDE.md`](../agent-skill/DESIGN_AND_SKILL_GUIDE.md)
- **CLI Generator Script:** [`agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py`](../agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py)
- **Sample Generated Artifacts:** [`agent-skill/sample_fr02_data.csv`](../agent-skill/sample_fr02_data.csv), [`agent-skill/sample_fr02_data.json`](../agent-skill/sample_fr02_data.json), [`agent-skill/sample_fr02_generated.spec.js`](../agent-skill/sample_fr02_generated.spec.js)

---

## Appendix A: AI Critique

Using AI assistants for automated Playwright E2E testing on EShop accelerated initial scaffolding and test-case expansion, but exposed clear reliability boundaries that required systematic human engineering oversight. On the positive side, AI rapidly transformed SRS requirements for FR-02, FR-08, and FR-19 into 50 structured scenarios across equivalence partitioning, boundary value analysis, state transitions, security checks, and UI contracts, cleanly separating test inputs into external JSON datasets and generating a reusable Agent Skill pipeline.

However, unreviewed Stage 1 and Stage 2 AI outputs consistently failed on real application mechanics. First, the LLM assumed idealized accessible HTML from the SRS rather than inspecting React components, causing brittle selectors such as getByLabel on unlinked labels, type="email" on plain text inputs, Vietnamese button names where Login.jsx renders "Sign In", and a nonexistent /admin route on port 5173 instead of port 5174. Second, AI overlooked subtle stateful and timing characteristics: relying on arbitrary waitForTimeout sleeps, omitting pre-click window.alert dialog listeners, resetting in-memory CartContext with full-page page.goto reloads, missing ProductDetail.jsx swallowing the first add-to-cart click, and mutating shared seeded accounts like test@eshop.com across Chromium, Firefox, and WebKit. Third, initial drafts asserted HTTP 201 and /orders redirects from convention instead of verifying actual server responses and persisted SQLite state.

Consequently, human review was indispensable to replace fragile sleeps with network and dialog synchronization, enforce ephemeral user isolation per browser, distinguish script defects from 25 genuine SUT bugs, and keep strict SRS assertions intact rather than weakening tests to pass.

---

## Appendix B: AI Audit Report

I use AI tools for the following tasks, spanning test-suite scaffolding, external data-driven refactoring, Agent Skill authoring, human-guided debugging, multi-browser test execution, and bug consolidation/reporting. Full standalone detail is also provided in [`docs/AI_CRITIQUE_AND_AUDIT_REPORT.md`](AI_CRITIQUE_AND_AUDIT_REPORT.md) ([PDF](AI_CRITIQUE_AND_AUDIT_REPORT.pdf)).

| Step | Name of AI Tool | Date and Time (`+0700`) | Your Prompt | The AI Output & Human Verification |
| :--- | :--- | :--- | :--- | :--- |
| **1. Baseline & Agent Skill** | Antigravity AI Coding Agent | `2026-12-13 23:00–23:02` (`ea1ef92`, `5fdf0af`) | Bootstrap SUT + Playwright config + matrix runner + `eshop-playwright-testgen` skill | `playwright.config.js`, `scripts/run_matrix.mjs`, `agent-skill/` bundle |
| **2. FR-02 (v1 -> v2 -> v3)** | Antigravity AI + Human Audit | `2026-12-13 23:08:40–42` (`b988e57`, `ca00cd3`, `818a3d5`) | Stage 1 draft -> Stage 2 external JSON (`17` cases) -> Stage 3 `Login.jsx`/`server.js` audit | Scoped inputs, ephemeral users, `expect.poll`, 1s soft timeouts (`10` pass / `7` SUT fail) |
| **3. FR-08 (v1 -> v2 -> v3)** | Antigravity AI + Human Audit | `2026-12-13 23:08:40`–`23:46:11` (`1b816a8`, `62cb944`, `f78dfcc`, `c0e8b0f`, `3558601`) | Stage 1 draft -> Stage 2 JSON (`17` cases) -> Stage 3 SPA cart, dialog, Firefox retry audit | SPA navigation, pre-click dialog, `toPass()` add-to-cart retry (`7` pass / `10` SUT fail) |
| **4. FR-19 (v1 -> v2 -> v3)** | Antigravity AI + Human Audit | `2026-12-13 23:08:40`–`23:22:42` (`257d4c1`, `5db953c`, `25755b8`, `a141bef`) | Stage 1 draft -> Stage 2 JSON (`16` cases) -> Stage 3 `:5174` DOM, RBAC, ETag 304 audit | `:5174` target, exact email cell match, temp admin self-delete, `[200, 304]` reload (`9` pass / `7` SUT fail) |
| **5. Execution, Issues & Docs** | Antigravity AI + Human Verification | `2026-12-13 23:43–23:59` (`f6fac88`, `b867459`, `67c8238`, final docs) | Run 9+1 matrix (`150` tests), collect `72` PNGs, file **25** GitHub Issues, generate PDFs & zip | 10 verified HTML reports (`Run by: 23120312`), Issues `#1`–`#25`, `MAIN_REPORT.pdf`, `BUG_REPORT.pdf`, `AI_CRITIQUE_AND_AUDIT_REPORT.pdf` |

---

## Appendix C: 50-Case Traceability Matrix (Consistent Across Chromium, Firefox, WebKit)

### FR-02: Login and Account Lockout (`17` Cases: `10` Pass / `7` Fail)
| Case ID | Category | SRS Ref | Chromium / Firefox / WebKit Result | Linked SUT Bug(s) |
| :--- | :--- | :--- | :---: | :--- |
| `FR02-TC01` | positive | `FR-02` | PASS | — |
| `FR02-TC02` | positive | `FR-02` | PASS | — |
| `FR02-TC03` | negative | `FR-02` | PASS | — |
| `FR02-TC04` | negative | `FR-02` | PASS | — |
| `FR02-TC05` | boundary | `FR-02 / FR-22` | PASS | — |
| `FR02-TC06` | boundary | `FR-02 / FR-22` | **FAIL** | `BUG-FR02-02` ([#2](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/2)) |
| `FR02-TC07` | state_transition | `FR-02` | **FAIL** | `BUG-FR02-05` ([#5](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/5)) |
| `FR02-TC08` | boundary | `FR-02` | **FAIL** | `BUG-FR02-05` ([#5](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/5)) |
| `FR02-TC09` | state_transition | `FR-02` | PASS | — |
| `FR02-TC10` | boundary | `FR-02` | **FAIL** | `BUG-FR02-06` ([#6](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/6)) |
| `FR02-TC11` | state_transition | `FR-02` | PASS | — |
| `FR02-TC12` | security | `SEC-05 / FR-02` | PASS | — |
| `FR02-TC13` | security | `SEC-05 / FR-02` | PASS | — |
| `FR02-TC14` | security | `SEC-04 / FR-02` | PASS | — |
| `FR02-TC15` | ui_contract | `FR-21 / FR-02` | **FAIL** | `BUG-FR02-01` ([#1](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/1)), `BUG-FR02-03` ([#3](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/3)) |
| `FR02-TC16` | ui_contract | `FR-22 / FR-21 / FR-02` | **FAIL** | `BUG-FR02-02` ([#2](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/2)), `BUG-FR02-07` ([#7](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/7)) |
| `FR02-TC17` | ui_contract | `FR-22 / FR-21` | **FAIL** | `BUG-FR02-04` ([#4](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/4)), `BUG-FR02-08` ([#8](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/8)) |

### FR-08: Checkout & Coupons (`17` Cases: `7` Pass / `10` Fail)
| Case ID | Category | SRS Ref | Chromium / Firefox / WebKit Result | Linked SUT Bug(s) |
| :--- | :--- | :--- | :---: | :--- |
| `FR08-TC-01` | negative | `FR-08` | PASS | *(Helper mitigates `BUG-FR06-01` [#19](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/19))* |
| `FR08-TC-02` | negative | `FR-08` | **FAIL** | `BUG-FR08-01` ([#9](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/9)) |
| `FR08-TC-03` | positive | `FR-08` | PASS | — |
| `FR08-TC-04` | positive | `FR-08` | PASS | — |
| `FR08-TC-05` | security_ui | `FR-08` | **FAIL** | `BUG-FR08-02` ([#10](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/10)) |
| `FR08-TC-06` | security_api | `FR-08` | **FAIL** | `BUG-FR08-03` ([#11](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/11)) |
| `FR08-TC-07` | state_transition | `FR-08` | **FAIL** | `BUG-FR08-04` ([#12](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/12)) |
| `FR08-TC-08` | negative | `FR-08` | **FAIL** | `BUG-FR08-05` ([#13](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/13)) |
| `FR08-TC-09` | positive | `FR-08 / FR-09` | **FAIL** | `BUG-FR08-06` ([#14](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/14)) |
| `FR08-TC-10` | positive | `FR-08 / FR-09` | PASS | — |
| `FR08-TC-11` | negative | `FR-09 C2` | PASS | — |
| `FR08-TC-12` | negative | `FR-09 C1` | PASS | — |
| `FR08-TC-13` | boundary | `FR-09 C3` | **FAIL** | `BUG-FR08-07` ([#15](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/15)) |
| `FR08-TC-14` | state_transition | `FR-09 C5` | PASS | — |
| `FR08-TC-15` | ui_contract | `FR-21` | **FAIL** | `BUG-FR08-08` ([#16](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/16)) |
| `FR08-TC-16` | ui_contract | `FR-23` | **FAIL** | `BUG-FR08-09` ([#17](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/17)) |
| `FR08-TC-17` | ui_contract | `FR-21` | **FAIL** | `BUG-FR08-10` ([#18](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/18)) |

### FR-19: Admin User Management (`16` Cases: `9` Pass / `7` Fail)
| Case ID | Category | SRS Ref | Chromium / Firefox / WebKit Result | Linked SUT Bug(s) |
| :--- | :--- | :--- | :---: | :--- |
| `FR19-TC-01` | positive | `FR-12, FR-19` | PASS | — |
| `FR19-TC-02` | positive | `FR-19, FR-23` | PASS | — |
| `FR19-TC-03` | security | `FR-19, SEC-01` | PASS | — |
| `FR19-TC-04` | positive | `FR-19, FR-21` | PASS | — |
| `FR19-TC-05` | negative | `FR-04, FR-19` | **FAIL** | `BUG-FR19-02` ([#21](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/21)) |
| `FR19-TC-06` | state_transition | `FR-19` | PASS | — |
| `FR19-TC-07` | negative | `FR-19` | **FAIL** | `BUG-FR19-01` ([#20](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/20)) |
| `FR19-TC-08` | negative | `FR-19, SEC-06` | **FAIL** | `BUG-FR19-01` ([#20](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/20)) |
| `FR19-TC-09` | security | `FR-12, FR-19` | PASS | — |
| `FR19-TC-10` | security | `FR-12, SEC-03, FR-19` | **FAIL** | `BUG-FR19-03` ([#22](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/22)) |
| `FR19-TC-11` | security | `FR-12, SEC-02` | PASS | — |
| `FR19-TC-12` | negative | `FR-19, FR-24` | **FAIL** | `BUG-FR19-04` ([#23](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/23)) |
| `FR19-TC-13` | positive | `FR-19` | PASS | — |
| `FR19-TC-14` | negative | `FR-19` | **FAIL** | `BUG-FR19-05` ([#24](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/24)) |
| `FR19-TC-15` | ui_contract | `FR-21, FR-22` | **FAIL** | `BUG-FR19-06` ([#25](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues/25)) |
| `FR19-TC-16` | ui_contract | `FR-21, FR-23` | PASS | — |
