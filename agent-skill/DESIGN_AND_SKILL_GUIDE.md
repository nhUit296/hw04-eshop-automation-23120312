# EShop Data-Driven Playwright Agent Skill — Design & Skill Guide

- **Author:** Thach Nhu (`23120312`)
- **Course / Lab:** HW04 — EShop Automated E2E Testing (Section 7: Reusable Agent Skill)
- **Skill Entrypoint:** [`eshop-playwright-testgen/SKILL.md`](eshop-playwright-testgen/SKILL.md)
- **Generator Script:** [`eshop-playwright-testgen/scripts/generate_e2e_tests.py`](eshop-playwright-testgen/scripts/generate_e2e_tests.py)
- **Sample Output:** [`sample_fr02_generated.spec.js`](sample_fr02_generated.spec.js) & [`sample_fr02_data.csv`](sample_fr02_data.csv) / [`sample_fr02_data.json`](sample_fr02_data.json)

---

## 1. Architecture Overview & 5-Phase Workflow

Raw LLM-generated Playwright scripts frequently break on real applications because they guess selectors (assuming `<label for="...">` exists when it does not), rely on flaky `waitForTimeout()` sleeps, omit external data-driven parameterization, or collide on shared database state when run in parallel across Chromium, Firefox, and WebKit.

To solve this, the `eshop-playwright-testgen` skill enforces a structured five-phase pipeline separating **Spec & UI Inspection**, **External Data Synthesis**, **Assertion-Rich Spec Compilation**, **Multi-Browser Execution**, and **Mandatory Human Selector/Wait Audit**:

```mermaid
flowchart TD
    P1["Phase 1: Spec & Live UI Inspection<br/>(sut/SRS.md + frontend-web / frontend-admin JSX)"]
    P2["Phase 2: External Test Data Generation<br/>(generate_e2e_tests.py -> .csv / .json)"]
    P3["Phase 3: Playwright .spec.js Synthesis<br/>(External loader + >=3 assertion patterns + Run by: 23120312)"]
    P4["Phase 4: Multi-Browser Execution<br/>(Chromium, Firefox, WebKit + HTML Report Metadata)"]
    P5["Phase 5: Human Review & Selector/Wait Audit<br/>(Semantic locators, auto-waiting, DB isolation, bug triage)"]

    P1 --> P2 --> P3 --> P4 --> P5
    P5 -- "Fix brittle locator / wait" --> P3
    P5 -- "Missing BVA / negative row" --> P2
```

### Design Pillars

1. **SRS + DOM Grounding (Phase 1)**: Parses `FR-*`, GUI rules (`FR-21..24`), and security constraints (`SEC-01..07`) from `sut/SRS.md`, paired with live React/DOM inspection on `:5173` (Web) and `:5174` (Admin).
2. **External Data-Driven Separation (Phase 2)**: Emits standalone `.csv` and `.json` datasets (`test-data/*.csv`, `test-data/*.json`) covering Equivalence Partitioning, Boundary Value Analysis (e.g., 1/2/3 failed login threshold), State Transitions, and UI contracts.
3. **>= 3 Distinct Playwright Assertion Patterns (Phase 3)**: Every generated `.spec.js` enforces at least 4 distinct web-first assertion patterns:
   - **URL / Navigation**: `await expect(page).toHaveURL(...)`
   - **Visibility & Text**: `await expect(locator).toBeVisible()`, `await expect(locator).toContainText(...)`
   - **DOM Attributes & State**: `await expect(locator).toHaveAttribute(...)`, `await expect(locator).not.toBeEditable()`, `await expect(locator).toBeDisabled()`
   - **Collection Counts & Client Storage**: `await expect(locator).toHaveCount(...)`, `expect(localStorageToken).toBeTruthy()`
4. **Cross-Browser State Isolation & HTML Report Auditability (Phase 4)**:
   - State-mutating cases (`FR-02` lockout, `FR-19` user deletion) provision unique ephemeral users via `POST /api/register` tagged with `browserName` + timestamp so Chromium, Firefox, and WebKit never contaminate each other.
   - Every test attaches `test.info().annotations` (`Run by: 23120312`, ISO-8601 `Timestamp`, `Feature`, `Case ID`), paired with `playwright.config.js` HTML reporter metadata.
5. **Mandatory Human Audit Gate (Phase 5)**: Human engineer audits selectors, removes arbitrary sleeps, verifies dialog listener timing (`page.once('dialog')` registered before `.click()`), and triages real SUT defects vs. locator issues.

---

## 2. Formal Pseudocode

```text
ALGORITHM GenerateAndAuditE2ETests(srsMd, uiComponents, featureId, studentId)
  INPUT:
    srsMd         // System Requirements Spec (sut/SRS.md)
    uiComponents  // Inspected React pages / live DOM routes (:5173, :5174)
    featureId     // Target feature, e.g., "FR-02", "FR-08", "FR-19"
    studentId     // "23120312"
  OUTPUT:
    dataBundle    // External CSV + JSON test data rows
    specFile      // Data-driven Playwright .spec.js suite
    htmlReports   // Chromium, Firefox, WebKit HTML reports ("Run by: 23120312" + ISO timestamp)

  BEGIN
    // Phase 1: Spec & Live UI Inspection
    parsedRules <- ParseSRSFeature(srsMd, featureId)
    domContracts <- InspectLiveDOM(uiComponents, featureId)

    // Phase 2: External Dataset Generation (EP, BVA, State, UI Contract)
    rawCases <- SynthesizeCases(parsedRules, domContracts)
    FOR EACH tc IN rawCases DO
      IF MutatesSharedUserState(tc) THEN
        tc.use_ephemeral_user <- TRUE
      END IF
    END FOR
    dataBundle <- WriteCSVAndJSON(rawCases)

    // Phase 3: Playwright .spec.js Compilation
    specFile <- EmitPlaywrightSpec(
      feature       = featureId,
      dataLoader    = "csv-parse/sync (CSV) or fs.readFileSync (JSON)",
      assertions    = [toHaveURL, toBeVisible/toContainText, toHaveAttribute/toBeDisabled, toHaveCount],
      annotations   = {RunBy: studentId, Timestamp: ISO8601_NOW()}
    )

    // Phase 4: Multi-Browser Execution
    FOR EACH browser IN ["chromium", "firefox", "webkit"] DO
      report <- RunPlaywright(specFile, project=browser, metadata={"Run by": studentId})
      APPEND report TO htmlReports
    END FOR

    // Phase 5: Mandatory Human Review & Selector/Wait Audit
    FOR EACH testCase IN specFile DO
      AuditSelectors(testCase)      // Prefer getByRole/getByPlaceholder/scoped inputs; ban brittle XPath
      AuditWaits(testCase)          // Ban waitForTimeout(); require web-first assertions & pre-click dialogs
      TriageFailures(htmlReports)   // Separate genuine SUT bugs from script defects
    END FOR

    RETURN dataBundle, specFile, htmlReports
  END
```

---

## 3. Assertion Pattern Matrix

| Pattern Category | Playwright API | Example EShop Application (`FR-02`, `FR-08`, `FR-19`) |
| :--- | :--- | :--- |
| **1. URL / Navigation** | `expect(page).toHaveURL(...)` | Valid `FR-02` login redirects to `/`; unauth `FR-08` redirects to `/login` |
| **2. Visibility & Content** | `expect(loc).toBeVisible()`, `toContainText(...)` | Error banner `Đăng nhập thất bại`, `Thanh toán thành công!`, Admin user table headers |
| **3. DOM Attribute & State** | `toHaveAttribute(...)`, `not.toBeEditable()`, `toBeDisabled()` | Email `type="email"`, password `type="password"`, non-editable total, disabled self-delete |
| **4. Counts & Storage** | `expect(loc).toHaveCount(...)`, `expect(token).toBeTruthy()` | Single `<h1>` (`toHaveCount(1)`), empty cart rows (`toHaveCount(0)`), deleted user row absent (`0`) |

---

## 4. Sample Run Commands

### A. Generate External Test Data & Playwright `.spec.js`

Generate `FR-02` sample output inside `agent-skill/` (safe verification without touching `tests/`):

```bash
python agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py \
  --srs sut/SRS.md \
  --feature FR-02 \
  --format both \
  --data-out agent-skill/sample_fr02_data \
  --spec-out agent-skill/sample_fr02_generated.spec.js \
  --student-id 23120312
```

Generate production suites for `FR-02`, `FR-08`, and `FR-19`:

```bash
python agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py --srs sut/SRS.md --feature FR-02 --format both --data-out test-data/fr02_login --spec-out tests/fr02_login.spec.js --student-id 23120312
python agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py --srs sut/SRS.md --feature FR-08 --format both --data-out test-data/fr08_checkout --spec-out tests/fr08_checkout.spec.js --student-id 23120312
python agent-skill/eshop-playwright-testgen/scripts/generate_e2e_tests.py --srs sut/SRS.md --feature FR-19 --format both --data-out test-data/fr19_admin_users --spec-out tests/fr19_admin_users.spec.js --student-id 23120312
```

### B. Execute Across Chromium, Firefox, and WebKit

```bash
npx playwright test tests/fr02_login.spec.js --project=chromium
npx playwright test tests/fr02_login.spec.js --project=firefox
npx playwright test tests/fr02_login.spec.js --project=webkit
```

---

## 5. Human Audit Findings on EShop SUT (Reference Baseline)

Inspecting `frontend-web/src/pages/*.jsx` and `frontend-admin/src/App.jsx` reveals real SRS violations that the skill intentionally preserves as explicit assertion checks rather than weakening test expectations:

1. **`FR-02` (`Login.jsx`)**: Form heading renders `Đăng Ký` instead of `Đăng nhập`, `<label>` elements lack `htmlFor`, both inputs render `type="text"` instead of `type="email"`/`type="password"`, and backend increments `login_attempts` by `+2` instead of `+1` with `180s` lockout instead of `30s`.
2. **`FR-08` (`Checkout.jsx`)**: Total input `<input type="number">` is editable instead of read-only/auto-calculated, and `percent` coupon formula computes `1 - discount_value` instead of `discount_value / 100`.
3. **`FR-19` (`frontend-admin/src/App.jsx`)**: Admin user table enables the `Xóa` button on the currently logged-in `admin@eshop.com` row and lacks a self-deletion guard in `DELETE /api/admin/users/:id`.
