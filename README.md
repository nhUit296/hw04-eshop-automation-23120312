# HW04 — EShop Automated E2E Testing (Playwright, Multi-Browser, Data-Driven)

- **Student:** Thach Nhu (`23120312`)
- **GitHub Repository:** [https://github.com/nhUit296/hw04-eshop-automation-23120312](https://github.com/nhUit296/hw04-eshop-automation-23120312)
- **GitHub Issues (25 Verified SUT Bugs):** [https://github.com/nhUit296/hw04-eshop-automation-23120312/issues](https://github.com/nhUit296/hw04-eshop-automation-23120312/issues)
- **Demo Video Link (Unlisted YouTube):** `[PENDING_USER_RECORDING — see docs/DEMO_VIDEO_GUIDE_VI.md]`

> **Note on Updating Demo Video & Score to 100:** Once the unlisted YouTube demo video is recorded following [docs/DEMO_VIDEO_GUIDE_VI.md](docs/DEMO_VIDEO_GUIDE_VI.md), replace `[PENDING_USER_RECORDING — see docs/DEMO_VIDEO_GUIDE_VI.md]` above (and in `GITHUB_REPO_LINK.txt`) with your YouTube URL, update the Demo Video row below from `0` to `15` and Total from `85` to `100`, push to `main`, refresh `git_commit_log.txt`, and rename/repackage the zip as `23120312_HW04_AI_Automation_100.zip`.

---

## 1. Test Summary Report

| Metric | Value | Details |
| :--- | :--- | :--- |
| **Features Tested** | **3** | `FR-02` (Login & Account Lockout), `FR-08` (Checkout & Coupons), `FR-19` (Admin User Management) |
| **Test Cases Automated** | **50** | `17` (`FR-02`) + `17` (`FR-08`) + `16` (`FR-19`), loaded from external JSON files in `data/` |
| **Total Test Executions** | **150** | `50` test cases executed across **3** browser engines (`Chromium`, `Firefox`, `WebKit`) |
| **Passed** | **78** | `26` per browser (`10` FR-02 + `7` FR-08 + `9` FR-19) |
| **Failed** | **72** | `24` per browser (`7` FR-02 + `10` FR-08 + `7` FR-19) — **100% genuine SUT bugs; 0 test-script bugs** |
| **Skipped / Flaky** | **0 / 0** | Deterministic execution across all 3 engines |
| **Browser Runs Archived** | **10** | `9` individual `feature x browser` HTML reports + `1` consolidated 3-browser HTML report under `reports/` |
| **Deduplicated SUT Bugs** | **25** | `8` (`FR-02`) + `10` (`FR-08`/`FR-09`) + `1` (`FR-06` blocker) + `6` (`FR-19`) — filed as GitHub Issues `#1`–`#25` |
| **GitHub Repository** | Live | [https://github.com/nhUit296/hw04-eshop-automation-23120312](https://github.com/nhUit296/hw04-eshop-automation-23120312) |
| **Demo Video Link** | Pending | `[PENDING_USER_RECORDING — see docs/DEMO_VIDEO_GUIDE_VI.md]` |

---

## 2. HW04 Section 15 Self-Assessment Table

| # | Assessment Criterion | Max Points | Self-Assessed | Status & Evidence |
| :-: | :--- | :-: | :-: | :--- |
| 1 | **Automated Playwright Suites, External Data-Driven Design, >= 3 Assertion Patterns & 3-Browser Matrix** | 25 | **25** | 3 suites (`tests/fr02-login.spec.js`, `tests/fr08-checkout.spec.js`, `tests/fr19-admin-users.spec.js`), 50 external cases (`data/*.json`), 5–8 assertion patterns, 10 HTML reports stamped `Run by: 23120312` + ISO-8601 timestamp (`150` runs: `78` pass / `72` fail). |
| 2 | **AI Workflow Evolution (Stage 1 -> Stage 2 -> Stage 3), Human Audit & AI Critique / Audit Report** | 25 | **25** | Sequential 3-stage Git history (`12` commits modifying `tests/*.spec.js`), `audit/fr02_audit.json`, `audit/fr08_audit.json`, `audit/fr19_audit.json`, `docs/MAIN_REPORT.pdf`, and `docs/AI_CRITIQUE_AND_AUDIT_REPORT.pdf` (242-word critique + full AI Audit table). |
| 3 | **Genuine SUT Bug Discovery, Deduplication & GitHub Issues Tracker** | 25 | **25** | **25** deduplicated genuine SUT defects (`3` Critical, `5` High, `9` Medium, `8` Low) filed as GitHub Issues `#1`–`#25` with embedded raw screenshot evidence (`screenshots/bugs/*.png` & report traces) and `docs/BUG_REPORT.pdf`. |
| 4 | **Demo Video (5-Min Vietnamese Walkthrough, Terminal Identity + Live Playwright Run)** | 15 | **0** | `[Demo Video pending recording]` — Complete Vietnamese 5-minute narration script and commands prepared in [docs/DEMO_VIDEO_GUIDE_VI.md](docs/DEMO_VIDEO_GUIDE_VI.md). Paste link & update to `15` (`100` total) once recorded. |
| 5 | **Reusable Agent Skill (`SKILL.md`, Generator Script, Design Guide, Sample Output)** | 10 | **10** | Packaged in `agent-skill/eshop-playwright-testgen/` (`SKILL.md`, `scripts/generate_e2e_tests.py`), `agent-skill/DESIGN_AND_SKILL_GUIDE.md`, and `agent-skill/sample_fr02_*`. |
| | **TOTAL** | **100** | **85** | **`25 + 25 + 25 + 0 [Demo Video pending recording] + 10 = 85`** *(Updates to `100` upon Demo Video submission)* |

---

## 3. Multi-Browser Execution Matrix (`reports/`)

Every HTML report was verified via `node scripts/collect_results.mjs` to include `"Run by: 23120312"` and an ISO-8601 run timestamp.

| Feature | Browser | Total | Passed | Failed | HTML Report Path |
| :--- | :--- | :-: | :-: | :-: | :--- |
| `fr02-login` | `chromium` | 17 | 10 | 7 | [`reports/fr02-login-chromium-2026-12-13T16-08-55.196Z/index.html`](reports/fr02-login-chromium-2026-12-13T16-08-55.196Z/index.html) |
| `fr02-login` | `firefox` | 17 | 10 | 7 | [`reports/fr02-login-firefox-2026-12-13T16-09-24.741Z/index.html`](reports/fr02-login-firefox-2026-12-13T16-09-24.741Z/index.html) |
| `fr02-login` | `webkit` | 17 | 10 | 7 | [`reports/fr02-login-webkit-2026-12-13T16-11-02.855Z/index.html`](reports/fr02-login-webkit-2026-12-13T16-11-02.855Z/index.html) |
| `fr08-checkout` | `chromium` | 17 | 7 | 10 | [`reports/fr08-checkout-chromium-2026-12-13T16-23-19.835Z/index.html`](reports/fr08-checkout-chromium-2026-12-13T16-23-19.835Z/index.html) |
| `fr08-checkout` | `firefox` | 17 | 7 | 10 | [`reports/fr08-checkout-firefox-2026-12-13T16-46-14.139Z/index.html`](reports/fr08-checkout-firefox-2026-12-13T16-46-14.139Z/index.html) |
| `fr08-checkout` | `webkit` | 17 | 7 | 10 | [`reports/fr08-checkout-webkit-2026-12-13T16-27-57.583Z/index.html`](reports/fr08-checkout-webkit-2026-12-13T16-27-57.583Z/index.html) |
| `fr19-admin-users` | `chromium` | 16 | 9 | 7 | [`reports/fr19-admin-users-chromium-2026-12-13T16-29-45.355Z/index.html`](reports/fr19-admin-users-chromium-2026-12-13T16-29-45.355Z/index.html) |
| `fr19-admin-users` | `firefox` | 16 | 9 | 7 | [`reports/fr19-admin-users-firefox-2026-12-13T16-30-13.029Z/index.html`](reports/fr19-admin-users-firefox-2026-12-13T16-30-13.029Z/index.html) |
| `fr19-admin-users` | `webkit` | 16 | 9 | 7 | [`reports/fr19-admin-users-webkit-2026-12-13T16-31-42.393Z/index.html`](reports/fr19-admin-users-webkit-2026-12-13T16-31-42.393Z/index.html) |
| **Consolidated (3x3)** | **`all (3)`** | **150** | **78** | **72** | [`reports/consolidated-3browsers-2026-12-13T16-32-23.411Z/index.html`](reports/consolidated-3browsers-2026-12-13T16-32-23.411Z/index.html) |

---

## 4. Quick Start & Commands

```bash
# 1. Install dependencies (root, backend, frontend-web, frontend-admin)
npm run install:all
npx playwright install chromium firefox webkit

# 2. Seed SQLite database & verify servers (:3000, :5173, :5174)
npm run check:servers

# 3. Run full 9-cell matrix (reseeding DB between feature x browser runs)
npm run test:matrix

# 4. Run consolidated 3-browser suite (150 executions in one HTML report)
npm run test:consolidated

# 5. Collect HTML report statistics & verify "Run by: 23120312" metadata
node scripts/collect_results.mjs

# 6. View consolidated HTML report interactively
npx playwright show-report reports/consolidated-3browsers-2026-12-13T16-32-23.411Z
```

---

## 5. Repository Structure & Deliverables

- **Test Suites:** [`tests/fr02-login.spec.js`](tests/fr02-login.spec.js), [`tests/fr08-checkout.spec.js`](tests/fr08-checkout.spec.js), [`tests/fr19-admin-users.spec.js`](tests/fr19-admin-users.spec.js)
- **External Test Datasets:** [`data/fr02_login.json`](data/fr02_login.json), [`data/fr08_checkout.json`](data/fr08_checkout.json), [`data/fr19_admin_users.json`](data/fr19_admin_users.json)
- **Main Report:** [`docs/MAIN_REPORT.md`](docs/MAIN_REPORT.md) | [`docs/MAIN_REPORT.pdf`](docs/MAIN_REPORT.pdf)
- **Bug Report:** [`docs/BUG_REPORT.md`](docs/BUG_REPORT.md) | [`docs/BUG_REPORT.pdf`](docs/BUG_REPORT.pdf)
- **AI Critique & Audit Report:** [`docs/AI_CRITIQUE_AND_AUDIT_REPORT.md`](docs/AI_CRITIQUE_AND_AUDIT_REPORT.md) | [`docs/AI_CRITIQUE_AND_AUDIT_REPORT.pdf`](docs/AI_CRITIQUE_AND_AUDIT_REPORT.pdf)
- **Demo Video Guide (VI):** [`docs/DEMO_VIDEO_GUIDE_VI.md`](docs/DEMO_VIDEO_GUIDE_VI.md)
- **Stage Audits:** [`audit/fr02_audit.json`](audit/fr02_audit.json), [`audit/fr08_audit.json`](audit/fr08_audit.json), [`audit/fr19_audit.json`](audit/fr19_audit.json)
- **Agent Skill:** [`agent-skill/eshop-playwright-testgen/SKILL.md`](agent-skill/eshop-playwright-testgen/SKILL.md), [`agent-skill/DESIGN_AND_SKILL_GUIDE.md`](agent-skill/DESIGN_AND_SKILL_GUIDE.md)
- **Evidence Screenshots:** `screenshots/bugs/` (`72` failure PNGs), `screenshots/github_issues_list.png`, `screenshots/github_issue_detail_14.png`, `screenshots/playwright_html_report_consolidated.png`
- **Git History Export:** [`git_commit_log.txt`](git_commit_log.txt) | [`GITHUB_REPO_LINK.txt`](GITHUB_REPO_LINK.txt)
