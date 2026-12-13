---
name: eshop-playwright-testgen
description: >-
  Reusable step-by-step Agent Skill for generating, auditing, and executing
  data-driven, multi-browser Playwright E2E tests against the EShop web (:5173),
  admin (:5174), and backend (:3000) SUT from SRS rules and live UI inspection.
  Use when designing or synthesizing Playwright .spec.js suites, external
  .csv/.json datasets, and multi-browser HTML reports for EShop features.
---

# EShop Data-Driven Multi-Browser Playwright E2E Skill

Use this skill to convert EShop SRS functional/UI requirements (`sut/SRS.md`),
API contracts (`sut/api_specification.md`), and live DOM inspection into
data-driven Playwright Test suites executed across **Chromium**, **Firefox**,
and **WebKit** with student audit metadata (`Run by: 23120312` + ISO-8601
timestamp).

## Prerequisites

- EShop SUT running locally:
  - Backend API: `http://localhost:3000`
  - Customer Web App: `http://localhost:5173`
  - Admin Web App: `http://localhost:5174`
- Root workspace packages installed: `@playwright/test`, `csv-parse`, and
  Playwright browsers (`npx playwright install chromium firefox webkit`).
- Python 3.10+ (standard library only) to run the generator script.

---

## Step-by-Step Workflow

### Phase 1 — Spec & Live UI Inspection

1. **Read Requirements (`sut/SRS.md` & `sut/api_specification.md`)**:
   - Locate the target `FR-XX` section (e.g., `FR-02` Login & Lockout,
     `FR-08` Checkout, `FR-19` Admin User Management), associated GUI rules
     (`FR-21`..`FR-24`), and security invariants (`SEC-01`..`SEC-07`).
   - Record concrete boundaries, state transitions, and negative constraints
     (e.g., `>= 3` wrong logins lock for `30s`; total amount non-editable;
     admin self-deletion forbidden).
2. **Inspect Frontend Components & Live DOM**:
   - Check `frontend-web/src/pages/*.jsx` and `frontend-admin/src/App.jsx`
     (or run `npx playwright codegen` / DOM snapshot) before writing locators.
   - Verify semantic accessibility attributes (`<label for=...>`, `type="email"`,
     `type="password"`, `role`, `placeholder`, `<h1>` count, `alert()` dialogs)
     and client storage keys (`localStorage.token`, `localStorage.adminToken`).
   - Log any SRS-vs-UI mismatches (for example, unlinked `<label>` tags or
     `type="text"` inputs on `/login`) so selectors stay resilient while contract
     assertions still catch real SUT defects.

### Phase 2 — External Test Data Generation (`.csv` / `.json`)

Run [generate_e2e_tests.py](./scripts/generate_e2e_tests.py) to parse the SRS
feature section (and optional custom feature JSON spec) and synthesize
external data-driven test rows covering Equivalence Partitioning, Boundary
Value Analysis, State Transitions, and UI/DOM contracts:

```bash
python agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py \
  --srs sut/SRS.md \
  --feature FR-02 \
  --format both \
  --data-out test-data/fr02_login \
  --spec-out tests/fr02_login.spec.js \
  --student-id 23120312
```

Verify the generated `.csv` and `.json` files contain:
- Unique `case_id`, `category` (`positive`, `negative`, `boundary`, `state_transition`, `ui_contract`), and `srs_ref`.
- Explicit input columns (`email`, `password`, `coupon_code`, etc.) and expected outcome columns (`expected_url`, `expected_text`, `expected_outcome`, `expected_attr`).
- `use_ephemeral_user` / isolation flags for state-mutating cases (lockout, checkout, delete) so multi-browser runs do not pollute shared seeded rows.

### Phase 3 — Playwright `.spec.js` Synthesis

Confirm the generated `.spec.js` enforces these non-negotiable engineering rules:
1. **External Data Loading**: Loads rows at runtime from the external `.csv`
   (via `csv-parse/sync`) or `.json` file (`fs.readFileSync`) and iterates
   dynamically with `for (const tc of testData)`.
2. **At Least 3 Distinct Assertion Patterns** (4 used by default):
   - **Navigation / URL**: `await expect(page).toHaveURL(...)`
   - **Visibility & Text**: `await expect(locator).toBeVisible()`, `await expect(locator).toContainText(...)`
   - **DOM Attributes & Editability**: `await expect(locator).toHaveAttribute(...)`, `await expect(locator).not.toBeEditable()`
   - **Counts & Storage/API State**: `await expect(locator).toHaveCount(...)`, `expect(token).toBeTruthy()`
3. **Audit Metadata Annotations**: Every test attaches `test.info().annotations`
   containing `Run by: <student_id>`, ISO-8601 `Timestamp`, `Feature`, and `Case ID`.

### Phase 4 — Multi-Browser Execution & HTML Report Verification

1. Start `:3000`, `:5173`, and `:5174` with a freshly seeded database.
2. Execute the suite across all three browser engines (`chromium`, `firefox`, `webkit`), writing HTML reports with `"Run by: 23120312"` and an ISO timestamp:

```bash
npx playwright test tests/fr02_login.spec.js --project=chromium
npx playwright test tests/fr02_login.spec.js --project=firefox
npx playwright test tests/fr02_login.spec.js --project=webkit
```

3. Verify the generated `playwright-report/` / `reports/` HTML output visibly displays `Run by: 23120312` and the ISO-8601 run timestamp, and confirm all 3 projects ran cleanly.

### Phase 5 — Human Review & Selector / Wait Audit

Before accepting any AI-generated Playwright script into `tests/`, a human
engineer must audit every case against this checklist:

| Audit Area | Pass Criteria | Reject / Fix If Found |
| :--- | :--- | :--- |
| **Selector Resilience** | Uses `getByRole`, `getByPlaceholder`, or scoped DOM container when `<label>` lacks `for` | Brittle positional XPath, Tailwind utility-class chains (`.mt-4 > div:nth-child(2)`), or unverified `getByLabel` |
| **Auto-Waiting & Sync** | Uses web-first assertions (`expect(loc).toBeVisible()`), `waitForURL`, `waitForResponse`, and `page.once('dialog')` *before* clicks | Arbitrary `page.waitForTimeout(3000)` sleeps or post-click dialog listeners |
| **Cross-Browser Isolation** | State-mutating scenarios create ephemeral users via `/api/register` or reset DB between browser projects | Chromium locks `test@eshop.com` or deletes seeded users, causing Firefox/WebKit false failures |
| **Bug vs. Script Triage** | Real SUT defects (e.g., `Login.jsx` `type="text"`, `Checkout.jsx` editable total) fail an explicit SRS assertion and are logged as bugs | Assertions weakened (`toBeTruthy()` on wrong heading) to mask genuine SUT bugs |

---

## Reference Documentation

- Architecture, pseudocode, and sample audit notes: [DESIGN_AND_SKILL_GUIDE.md](../DESIGN_AND_SKILL_GUIDE.md)
- Generator implementation: [generate_e2e_tests.py](./scripts/generate_e2e_tests.py)
