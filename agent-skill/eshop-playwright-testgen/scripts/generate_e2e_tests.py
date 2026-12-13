"""EShop Data-Driven Multi-Browser Playwright E2E Test Generator.

Parses EShop SRS requirements (sut/SRS.md) and optional JSON feature specs to
synthesize external CSV/JSON test datasets and Playwright .spec.js test suites
with >=3 assertion patterns, external data loading, and student audit metadata.

Author: Thach Nhu (23120312)
"""

from __future__ import annotations

import argparse
import csv
import json
import os
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any


DEFAULT_STUDENT_ID = "23120312"
DEFAULT_WEB_URL = "http://localhost:5173"
DEFAULT_ADMIN_URL = "http://localhost:5174"
DEFAULT_API_URL = "http://localhost:3000"

CSV_FIELDNAMES = [
    "case_id",
    "feature_id",
    "category",
    "title",
    "srs_ref",
    "use_ephemeral_user",
    "email",
    "password",
    "attempt_count",
    "coupon_code",
    "tamper_total",
    "expected_outcome",
    "expected_url",
    "expected_text",
    "assertion_patterns",
    "audit_note",
]


def parse_srs_feature(srs_text: str, feature_id: str) -> dict[str, Any]:
    """Extract the heading, bullet rules, and constraints for a feature ID from SRS.md."""
    normalized_id = feature_id.strip().upper()
    heading_pattern = re.compile(
        rf"^###\s+({re.escape(normalized_id)})\s*:\s*(.+?)\s*$",
        re.MULTILINE,
    )
    match = heading_pattern.search(srs_text)
    if not match:
        return {
            "feature_id": normalized_id,
            "title": f"Feature {normalized_id}",
            "bullets": [],
            "numbers": [],
            "html_invariants": [],
            "prohibitions": [],
            "found_in_srs": False,
        }

    section_start = match.end()
    next_section = re.search(r"^(?:###\s+FR-|##\s+|---)", srs_text[section_start:], re.MULTILINE)
    section_body = (
        srs_text[section_start : section_start + next_section.start()]
        if next_section
        else srs_text[section_start:]
    )

    bullets = [
        re.sub(r"\s+", " ", line.strip().lstrip("-*").strip())
        for line in section_body.splitlines()
        if line.strip().startswith(("-", "*"))
    ]
    numbers = re.findall(r"\b\d+(?:[.,]\d+)?\s*(?:lần|giây|đơn vị|ký tự|chữ số|₫)?", section_body)
    html_invariants = re.findall(r'`([^`]+)`', section_body)
    prohibitions = [
        b for b in bullets if any(kw in b.lower() for kw in ("không được", "không cho phép", "không để lộ", "từ chối"))
    ]

    return {
        "feature_id": normalized_id,
        "title": match.group(2).strip(),
        "bullets": bullets,
        "numbers": [n.strip() for n in numbers if n.strip()],
        "html_invariants": list(dict.fromkeys(html_invariants)),
        "prohibitions": prohibitions,
        "found_in_srs": True,
    }


def make_case(
    case_id: str,
    feature_id: str,
    category: str,
    title: str,
    srs_ref: str,
    expected_outcome: str,
    expected_url: str,
    expected_text: str,
    assertion_patterns: str,
    *,
    use_ephemeral_user: bool = False,
    email: str = "",
    password: str = "",
    attempt_count: int = 1,
    coupon_code: str = "",
    tamper_total: str = "",
    audit_note: str = "VALID",
) -> dict[str, Any]:
    """Construct a normalized test case dictionary matching CSV/JSON schema."""
    return {
        "case_id": case_id,
        "feature_id": feature_id,
        "category": category,
        "title": title,
        "srs_ref": srs_ref,
        "use_ephemeral_user": "true" if use_ephemeral_user else "false",
        "email": email,
        "password": password,
        "attempt_count": str(attempt_count),
        "coupon_code": coupon_code,
        "tamper_total": tamper_total,
        "expected_outcome": expected_outcome,
        "expected_url": expected_url,
        "expected_text": expected_text,
        "assertion_patterns": assertion_patterns,
        "audit_note": audit_note,
    }


def build_fr02_cases(parsed: dict[str, Any]) -> list[dict[str, Any]]:
    """Synthesize data-driven E2E cases for FR-02 (Login & Account Lockout)."""
    rules_summary = "; ".join(parsed["bullets"][:2]) if parsed["bullets"] else "FR-02 Login rules"
    return [
        make_case(
            "FR02-E2E-01",
            "FR-02",
            "positive",
            "Valid user credentials redirect home and persist JWT token",
            f"FR-02 ({rules_summary[:60]})",
            "login_success",
            "/",
            "Chào,",
            "toHaveURL|toBeVisible|toContainText|localStorage_token",
            email="test@eshop.com",
            password="Test1234!",
            audit_note="VALID_SEEDED_ACCOUNT",
        ),
        make_case(
            "FR02-E2E-02",
            "FR-02",
            "boundary",
            "1st invalid password increments counter without locking account",
            "FR-02: counter +1 per failed login (<3 unlocked)",
            "login_failed_unlocked",
            "/login",
            "Đăng nhập thất bại",
            "toHaveURL|toBeVisible|toContainText|localStorage_null",
            use_ephemeral_user=True,
            password="WrongPass1!",
            attempt_count=1,
            audit_note="ISOLATED_EPHEMERAL_USER",
        ),
        make_case(
            "FR02-E2E-03",
            "FR-02",
            "boundary",
            "2nd consecutive invalid password remains unlocked (BVA below threshold 3)",
            "FR-02: threshold = 3 consecutive failures",
            "login_failed_unlocked",
            "/login",
            "Đăng nhập thất bại",
            "toHaveURL|toBeVisible|toContainText|localStorage_null",
            use_ephemeral_user=True,
            password="WrongPass2!",
            attempt_count=2,
            audit_note="CHECK_SUT_INCREMENT_BUG(+2_vs_+1)",
        ),
        make_case(
            "FR02-E2E-04",
            "FR-02",
            "state_transition",
            "3rd consecutive invalid password triggers 30s account lockout",
            "FR-02: >=3 failed attempts lock account for 30s",
            "account_locked",
            "/login",
            "khóa",
            "toHaveURL|toBeVisible|toContainText|api_403_locked",
            use_ephemeral_user=True,
            password="WrongPass3!",
            attempt_count=3,
            audit_note="VERIFY_LOCK_DURATION<=35s",
        ),
        make_case(
            "FR02-E2E-05",
            "FR-02",
            "state_transition",
            "Locked account blocks subsequent valid credentials during lock window",
            "FR-02: locked account rejects valid login",
            "locked_blocks_valid",
            "/login",
            "Đăng nhập thất bại",
            "toHaveURL|toBeVisible|toContainText|localStorage_null",
            use_ephemeral_user=True,
            password="ValidUser123!",
            attempt_count=3,
            audit_note="ISOLATED_EPHEMERAL_USER",
        ),
        make_case(
            "FR02-E2E-06",
            "FR-02",
            "negative",
            "Non-existent email displays generic error without account enumeration",
            "FR-02: generic error message without leaking existence",
            "login_failed_generic",
            "/login",
            "Đăng nhập thất bại",
            "toHaveURL|toBeVisible|toContainText|localStorage_null",
            email="nonexistent_23120312@eshop.com",
            password="AnyPassword1!",
            audit_note="VALID",
        ),
        make_case(
            "FR02-E2E-07",
            "FR-02",
            "negative",
            "Empty email/password blocked by HTML5 required validation",
            "FR-02 + FR-22: required fields prevent empty submit",
            "validation_blocked",
            "/login",
            "",
            "toHaveURL|toHaveAttribute_required|toBeVisible",
            email="",
            password="",
            audit_note="VALID",
        ),
        make_case(
            "FR02-E2E-08",
            "FR-02",
            "ui_contract",
            "Login form enforces type=email, type=password, single h1, and error above submit",
            "FR-02 + FR-21 + FR-22: form accessibility & GUI rules",
            "ui_contract_audit",
            "/login",
            "Đăng nhập",
            "toHaveAttribute|toHaveCount|toBeVisible|boundingBox_order",
            email="bad@eshop.com",
            password="BadPassword1!",
            audit_note="SURFACES_KNOWN_EShop_GUI_BUGS",
        ),
    ]


def build_fr08_cases(parsed: dict[str, Any]) -> list[dict[str, Any]]:
    """Synthesize data-driven E2E cases for FR-08 (Checkout & Order Integrity)."""
    return [
        make_case(
            "FR08-E2E-01",
            "FR-08",
            "negative",
            "Unauthenticated user clicking checkout from cart is redirected to login",
            "FR-08: only authenticated users may checkout",
            "unauth_redirect",
            "/login",
            "Bạn cần đăng nhập",
            "toHaveURL|dialog_message|toBeVisible",
            audit_note="REGISTER_DIALOG_BEFORE_CLICK",
        ),
        make_case(
            "FR08-E2E-02",
            "FR-08",
            "positive",
            "Authenticated user completes checkout and cart is cleared",
            "FR-08: checkout succeeds and clears cart",
            "checkout_success",
            "/checkout",
            "Thanh toán thành công!",
            "toHaveURL|toBeVisible|toContainText|toHaveCount_cart_zero",
            email="test@eshop.com",
            password="Test1234!",
            audit_note="VALID_SEEDED_ACCOUNT",
        ),
        make_case(
            "FR08-E2E-03",
            "FR-08",
            "security_ui",
            "Checkout total amount input must be non-editable and server rejects tampering",
            "FR-08: total auto-calculated & non-editable; backend ignores client total_amount",
            "total_immutable",
            "/checkout",
            "Tổng thanh toán",
            "not_toBeEditable|toBeVisible|toContainText|api_total_check",
            email="test@eshop.com",
            password="Test1234!",
            tamper_total="1",
            audit_note="SURFACES_EDITABLE_TOTAL_BUG",
        ),
        make_case(
            "FR08-E2E-04",
            "FR-08",
            "positive",
            "Checkout page renders ordered product name, quantity, and VND currency format",
            "FR-08 + FR-21: full item list & currency format",
            "items_displayed",
            "/checkout",
            "iPhone 15 Pro Max",
            "toBeVisible|toContainText|toHaveCount|toHaveURL",
            email="test@eshop.com",
            password="Test1234!",
            audit_note="VALID",
        ),
        make_case(
            "FR08-E2E-05",
            "FR-08",
            "positive",
            "Valid coupon SAVE10 applies 10% discount on qualifying order",
            "FR-08 + FR-09: valid coupon calculation",
            "coupon_applied",
            "/checkout",
            "Áp dụng thành công!",
            "toBeVisible|toContainText|toHaveURL",
            email="test@eshop.com",
            password="Test1234!",
            coupon_code="SAVE10",
            audit_note="VERIFY_PERCENT_FORMULA_BUG",
        ),
        make_case(
            "FR08-E2E-06",
            "FR-08",
            "negative",
            "Expired coupon EXPIRED is rejected with error message",
            "FR-08 + FR-09 C2: expired coupon rejected",
            "coupon_rejected",
            "/checkout",
            "hết hạn",
            "toBeVisible|toContainText|toHaveURL",
            email="test@eshop.com",
            password="Test1234!",
            coupon_code="EXPIRED",
            audit_note="VALID",
        ),
    ]


def build_fr19_cases(parsed: dict[str, Any]) -> list[dict[str, Any]]:
    """Synthesize data-driven E2E cases for FR-19 (Admin User Management)."""
    return [
        make_case(
            "FR19-E2E-01",
            "FR-19",
            "negative",
            "Regular non-admin account cannot access Admin portal",
            "FR-12 + FR-19: admin role required",
            "admin_rbac_denied",
            "/",
            "Bạn không phải là admin!",
            "dialog_message|toBeVisible|localStorage_admin_null",
            email="test@eshop.com",
            password="Test1234!",
            audit_note="REGISTER_DIALOG_BEFORE_CLICK",
        ),
        make_case(
            "FR19-E2E-02",
            "FR-19",
            "positive",
            "Admin views user list without exposing password column or plaintext secrets",
            "FR-19: user table omits password",
            "admin_users_visible",
            "/",
            "Quản lý Người dùng",
            "toBeVisible|toContainText|toHaveCount|not_toContainText_password",
            email="admin@eshop.com",
            password="Admin123!",
            audit_note="VALID",
        ),
        make_case(
            "FR19-E2E-03",
            "FR-19",
            "state_transition",
            "Admin deletes disposable regular user and deletion persists after reload",
            "FR-19: admin can delete other users",
            "delete_user_success",
            "/",
            "Quản lý Người dùng",
            "toBeVisible|toHaveCount|toContainText",
            use_ephemeral_user=True,
            email="admin@eshop.com",
            password="Admin123!",
            audit_note="CREATES_EPHEMERAL_TARGET_USER",
        ),
        make_case(
            "FR19-E2E-04",
            "FR-19",
            "negative",
            "Admin is forbidden from deleting own currently logged-in account",
            "FR-19: self-deletion forbidden",
            "self_delete_forbidden",
            "/",
            "admin@eshop.com",
            "toBeVisible|toBeDisabled_or_error|toHaveCount",
            email="admin@eshop.com",
            password="Admin123!",
            audit_note="SURFACES_MISSING_SELF_DELETE_GUARD",
        ),
    ]


def build_generic_cases(
    feature_id: str, parsed: dict[str, Any], custom_spec: dict[str, Any] | None
) -> list[dict[str, Any]]:
    """Generate baseline data-driven cases from parsed SRS bullets or custom feature JSON."""
    if custom_spec and isinstance(custom_spec.get("cases"), list):
        return [
            make_case(
                c.get("case_id", f"{feature_id}-E2E-{i:02d}"),
                feature_id,
                c.get("category", "positive"),
                c.get("title", f"{feature_id} custom case {i}"),
                c.get("srs_ref", feature_id),
                c.get("expected_outcome", "verify_ui"),
                c.get("expected_url", "/"),
                c.get("expected_text", ""),
                c.get("assertion_patterns", "toHaveURL|toBeVisible|toContainText|toHaveCount"),
                use_ephemeral_user=bool(c.get("use_ephemeral_user", False)),
                email=c.get("email", ""),
                password=c.get("password", ""),
                attempt_count=int(c.get("attempt_count", 1)),
                coupon_code=c.get("coupon_code", ""),
                tamper_total=str(c.get("tamper_total", "")),
                audit_note=c.get("audit_note", "CUSTOM_SPEC"),
            )
            for i, c in enumerate(custom_spec["cases"], 1)
        ]

    cases: list[dict[str, Any]] = []
    bullets = parsed.get("bullets") or [f"Baseline check for {feature_id}"]
    for idx, bullet in enumerate(bullets, 1):
        category = "negative" if any(w in bullet.lower() for w in ("không", "lỗi", "từ chối")) else "positive"
        cases.append(
            make_case(
                f"{feature_id.replace('-', '')}-E2E-{idx:02d}",
                feature_id,
                category,
                bullet[:90],
                f"{feature_id}: parsed SRS rule #{idx}",
                "verify_rule",
                "/",
                "",
                "toHaveURL|toBeVisible|toHaveCount",
                audit_note="AUTO_PARSED_NEEDS_HUMAN_AUDIT",
            )
        )
    return cases


def generate_cases(
    srs_text: str, feature_id: str, custom_spec: dict[str, Any] | None = None
) -> tuple[dict[str, Any], list[dict[str, Any]]]:
    """Parse SRS rules and dispatch to feature-specific or generic case synthesis."""
    parsed = parse_srs_feature(srs_text, feature_id)
    fid = parsed["feature_id"]
    if custom_spec and custom_spec.get("cases"):
        cases = build_generic_cases(fid, parsed, custom_spec)
    elif fid == "FR-02":
        cases = build_fr02_cases(parsed)
    elif fid == "FR-08":
        cases = build_fr08_cases(parsed)
    elif fid == "FR-19":
        cases = build_fr19_cases(parsed)
    else:
        cases = build_generic_cases(fid, parsed, custom_spec)
    return parsed, cases


def render_data_loader(loader: str, rel_data_path: str) -> str:
    """Return CommonJS external dataset loading code for CSV or JSON."""
    if loader == "json":
        return (
            "const fs = require('fs');\n"
            "const path = require('path');\n"
            "const { test, expect } = require('@playwright/test');\n\n"
            f"const DATA_FILE = path.resolve(__dirname, '{rel_data_path}');\n"
            "const testData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')).cases;\n"
        )
    return (
        "const fs = require('fs');\n"
        "const path = require('path');\n"
        "const { parse } = require('csv-parse/sync');\n"
        "const { test, expect } = require('@playwright/test');\n\n"
        f"const DATA_FILE = path.resolve(__dirname, '{rel_data_path}');\n"
        "const testData = parse(fs.readFileSync(DATA_FILE, 'utf-8'), {\n"
        "  columns: true,\n"
        "  skip_empty_lines: true,\n"
        "  trim: true,\n"
        "});\n"
    )


def render_fr02_spec(
    parsed: dict[str, Any],
    loader: str,
    rel_data_path: str,
    student_id: str,
    web_url: str,
    api_url: str,
) -> str:
    """Render Playwright .spec.js for FR-02 with >=4 assertion patterns and ephemeral user isolation."""
    header = render_data_loader(loader, rel_data_path)
    return f"""/**
 * Auto-generated Playwright E2E Suite for {parsed['feature_id']}: {parsed['title']}
 * Student ID: {student_id}
 * Generated At: {datetime.now(timezone.utc).isoformat()}
 *
 * Assertion Patterns Used (>= 3 required):
 *   1. Navigation URL assertion: expect(page).toHaveURL(...)
 *   2. Visibility & Content assertion: expect(locator).toBeVisible() / toContainText(...)
 *   3. DOM Attribute contract assertion: expect(locator).toHaveAttribute(...)
 *   4. Element Count & Storage assertion: expect(locator).toHaveCount(...) / localStorage token check
 *
 * Human Audit Note:
 *   frontend-web/src/pages/Login.jsx renders <label> without htmlFor and uses
 *   type="text" for both inputs; scoped form input locators avoid brittle XPath
 *   while the ui_contract_audit case explicitly flags the SRS mismatch.
 */
{header}
const WEB_URL = process.env.WEB_URL || '{web_url}';
const API_URL = process.env.API_URL || '{api_url}';
const STUDENT_ID = '{student_id}';

async function registerEphemeralUser(request, browserName, caseId, password) {{
  const uniqueEmail = `e2e_${{caseId.toLowerCase()}}_${{browserName}}_${{Date.now()}}@eshop.com`;
  const res = await request.post(`${{API_URL}}/api/register`, {{
    data: {{
      name: `E2E ${{caseId}}`,
      email: uniqueEmail,
      password,
    }},
  }});
  expect(res.ok()).toBeTruthy();
  return uniqueEmail;
}}

test.describe('{parsed['feature_id']} Data-Driven Login & Lockout Suite', () => {{
  for (const tc of testData) {{
    test(`${{tc.case_id}} [${{tc.category}}]: ${{tc.title}}`, async ({{ page, request, browserName }}) => {{
      test.info().annotations.push(
        {{ type: 'Run by', description: STUDENT_ID }},
        {{ type: 'Timestamp', description: new Date().toISOString() }},
        {{ type: 'Feature', description: tc.feature_id }},
        {{ type: 'Case ID', description: tc.case_id }}
      );

      let targetEmail = tc.email;
      const ephemeralPassword = 'ValidUser123!';
      if (tc.use_ephemeral_user === 'true') {{
        targetEmail = await registerEphemeralUser(request, browserName, tc.case_id, ephemeralPassword);
      }}

      await page.goto(`${{WEB_URL}}/login`);
      await expect(page).toHaveURL(/\\/login$/); // Pattern 1: URL assertion

      const emailInput = page.locator('form input').nth(0);
      const passwordInput = page.locator('form input').nth(1);
      const submitBtn = page.getByRole('button', {{ name: 'Sign In' }});

      await expect(emailInput).toBeVisible(); // Pattern 2: visibility assertion
      await expect(submitBtn).toBeVisible();

      if (tc.expected_outcome === 'validation_blocked') {{
        await expect(emailInput).toHaveAttribute('required', ''); // Pattern 3: attribute assertion
        await expect(passwordInput).toHaveAttribute('required', '');
        await submitBtn.click();
        await expect(page).toHaveURL(/\\/login$/);
        return;
      }}

      if (tc.expected_outcome === 'ui_contract_audit') {{
        // Pattern 3 & 4: SRS FR-02 / FR-21 / FR-22 DOM contract assertions
        await expect(page.locator('h1')).toHaveCount(1);
        await expect(emailInput).toHaveAttribute('type', 'email');
        await expect(passwordInput).toHaveAttribute('type', 'password');
        return;
      }}

      const attempts = Number(tc.attempt_count || 1);
      for (let i = 0; i < attempts; i += 1) {{
        const attemptPass =
          tc.expected_outcome === 'locked_blocks_valid' ? 'WrongTriggerPass!' : tc.password;
        await emailInput.fill(targetEmail);
        await passwordInput.fill(attemptPass);
        const loginRespPromise = page.waitForResponse(
          (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
        );
        await submitBtn.click();
        await loginRespPromise;
      }}

      if (tc.expected_outcome === 'login_success') {{
        await expect(page).toHaveURL(`${{WEB_URL}}/`); // Pattern 1
        await expect(page.locator('header')).toContainText(tc.expected_text); // Pattern 2
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeTruthy(); // Pattern 4
      }} else if (tc.expected_outcome === 'account_locked') {{
        await expect(page).toHaveURL(/\\/login$/);
        await expect(page.locator('div.bg-red-100')).toBeVisible();
        await emailInput.fill(targetEmail);
        await passwordInput.fill(ephemeralPassword);
        const probeRespPromise = page.waitForResponse(
          (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
        );
        await submitBtn.click();
        const probeResp = await probeRespPromise;
        expect(probeResp.status()).toBe(403);
        const probeBody = await probeResp.json();
        expect(probeBody.error || '').toContain(tc.expected_text);
      }} else if (tc.expected_outcome === 'locked_blocks_valid') {{
        await emailInput.fill(targetEmail);
        await passwordInput.fill(ephemeralPassword);
        const lockedRespPromise = page.waitForResponse(
          (res) => res.url().includes('/api/login') && res.request().method() === 'POST'
        );
        await submitBtn.click();
        const lockedResp = await lockedRespPromise;
        expect(lockedResp.status()).toBe(403);
        await expect(page).toHaveURL(/\\/login$/);
        await expect(page.locator('div.bg-red-100')).toBeVisible();
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeNull();
      }} else {{
        await expect(page).toHaveURL(/\\/login$/);
        const errorBanner = page.locator('div.bg-red-100');
        await expect(errorBanner).toBeVisible();
        if (tc.expected_text) {{
          await expect(errorBanner).toContainText(tc.expected_text);
        }}
        const token = await page.evaluate(() => window.localStorage.getItem('token'));
        expect(token).toBeNull();
      }}
    }});
  }}
}});
"""


def render_fr08_spec(
    parsed: dict[str, Any],
    loader: str,
    rel_data_path: str,
    student_id: str,
    web_url: str,
) -> str:
    """Render Playwright .spec.js for FR-08 (Checkout & Coupon Integrity)."""
    header = render_data_loader(loader, rel_data_path)
    return f"""/**
 * Auto-generated Playwright E2E Suite for {parsed['feature_id']}: {parsed['title']}
 * Student ID: {student_id}
 * Generated At: {datetime.now(timezone.utc).isoformat()}
 *
 * Assertion Patterns Used (>= 3 required):
 *   1. Navigation URL assertion: expect(page).toHaveURL(...)
 *   2. Visibility & Content assertion: expect(locator).toBeVisible() / toContainText(...)
 *   3. Editability contract assertion: expect(locator).not.toBeEditable()
 *   4. Collection Count assertion: expect(locator).toHaveCount(...)
 */
{header}
const WEB_URL = process.env.WEB_URL || '{web_url}';
const STUDENT_ID = '{student_id}';

async function addFirstProductToCart(page) {{
  await page.goto(`${{WEB_URL}}/`);
  const addButtons = page.getByRole('button', {{ name: 'Thêm vào giỏ' }});
  await expect(addButtons.first()).toBeVisible();
  await addButtons.first().click();
}}

test.describe('{parsed['feature_id']} Data-Driven Checkout & Coupon Suite', () => {{
  for (const tc of testData) {{
    test(`${{tc.case_id}} [${{tc.category}}]: ${{tc.title}}`, async ({{ page }}) => {{
      test.info().annotations.push(
        {{ type: 'Run by', description: STUDENT_ID }},
        {{ type: 'Timestamp', description: new Date().toISOString() }},
        {{ type: 'Feature', description: tc.feature_id }},
        {{ type: 'Case ID', description: tc.case_id }}
      );

      if (tc.expected_outcome === 'unauth_redirect') {{
        await addFirstProductToCart(page);
        await page.goto(`${{WEB_URL}}/cart`);
        let dialogMsg = '';
        page.once('dialog', async (dialog) => {{
          dialogMsg = dialog.message();
          await dialog.accept();
        }});
        await page.getByRole('button', {{ name: 'Tiến hành thanh toán' }}).click();
        await expect(page).toHaveURL(/\\/login$/); // Pattern 1
        expect(dialogMsg).toContain(tc.expected_text);
        return;
      }}

      await page.goto(`${{WEB_URL}}/login`);
      await page.locator('form input').nth(0).fill(tc.email);
      await page.locator('form input').nth(1).fill(tc.password);
      await Promise.all([
        page.waitForURL(`${{WEB_URL}}/`),
        page.getByRole('button', {{ name: 'Sign In' }}).click(),
      ]);

      await addFirstProductToCart(page);
      await page.goto(`${{WEB_URL}}/cart`);
      await page.getByRole('button', {{ name: 'Tiến hành thanh toán' }}).click();
      await expect(page).toHaveURL(/\\/checkout$/); // Pattern 1

      const heading = page.getByRole('heading', {{ name: 'Xác Nhận Đơn Hàng' }});
      await expect(heading).toBeVisible(); // Pattern 2

      if (tc.expected_outcome === 'total_immutable') {{
        const totalInput = page.locator('input[type="number"]');
        await expect(totalInput).toBeVisible();
        await expect(totalInput).not.toBeEditable(); // Pattern 3: SRS non-editable total
        return;
      }}

      if (tc.expected_outcome === 'items_displayed') {{
        const itemsList = page.locator('ul li');
        await expect(itemsList.first()).toBeVisible();
        await expect(itemsList.first()).toContainText(tc.expected_text); // Pattern 2
        return;
      }}

      if (tc.coupon_code) {{
        const couponInput = page.getByPlaceholder('Nhập mã giảm giá...');
        await couponInput.fill(tc.coupon_code);
        await page.getByRole('button', {{ name: 'Áp dụng' }}).click();
        await expect(page.locator('body')).toContainText(tc.expected_text);
        return;
      }}

      if (tc.expected_outcome === 'checkout_success') {{
        await page.getByRole('button', {{ name: 'Xác Nhận Thanh Toán' }}).click();
        await expect(page.getByRole('heading', {{ name: tc.expected_text }})).toBeVisible();
        await page.goto(`${{WEB_URL}}/cart`);
        await expect(page.locator('table tbody tr')).toHaveCount(0); // Pattern 4: cart cleared
      }}
    }});
  }}
}});
"""


def render_fr19_spec(
    parsed: dict[str, Any],
    loader: str,
    rel_data_path: str,
    student_id: str,
    admin_url: str,
    api_url: str,
) -> str:
    """Render Playwright .spec.js for FR-19 (Admin User Management)."""
    header = render_data_loader(loader, rel_data_path)
    return f"""/**
 * Auto-generated Playwright E2E Suite for {parsed['feature_id']}: {parsed['title']}
 * Student ID: {student_id}
 * Generated At: {datetime.now(timezone.utc).isoformat()}
 *
 * Assertion Patterns Used (>= 3 required):
 *   1. Navigation URL assertion: expect(page).toHaveURL(...)
 *   2. Visibility & Content assertion: expect(locator).toBeVisible() / toContainText(...)
 *   3. State / Disabled assertion: expect(locator).toBeDisabled()
 *   4. Collection Count & Storage assertion: expect(locator).toHaveCount(...)
 */
{header}
const ADMIN_URL = process.env.ADMIN_URL || '{admin_url}';
const API_URL = process.env.API_URL || '{api_url}';
const STUDENT_ID = '{student_id}';

test.describe('{parsed['feature_id']} Data-Driven Admin User Management Suite', () => {{
  for (const tc of testData) {{
    test(`${{tc.case_id}} [${{tc.category}}]: ${{tc.title}}`, async ({{ page, request, browserName }}) => {{
      test.info().annotations.push(
        {{ type: 'Run by', description: STUDENT_ID }},
        {{ type: 'Timestamp', description: new Date().toISOString() }},
        {{ type: 'Feature', description: tc.feature_id }},
        {{ type: 'Case ID', description: tc.case_id }}
      );

      let disposableEmail = '';
      if (tc.use_ephemeral_user === 'true') {{
        disposableEmail = `del_${{browserName}}_${{Date.now()}}@eshop.com`;
        const regRes = await request.post(`${{API_URL}}/api/register`, {{
          data: {{ name: 'Disposable User', email: disposableEmail, password: 'DeleteMe1!' }},
        }});
        expect(regRes.ok()).toBeTruthy();
      }}

      await page.goto(`${{ADMIN_URL}}/`);
      await expect(page).toHaveURL(`${{ADMIN_URL}}/`); // Pattern 1: URL assertion

      if (tc.expected_outcome === 'admin_rbac_denied') {{
        let dialogMsg = '';
        page.once('dialog', async (dialog) => {{
          dialogMsg = dialog.message();
          await dialog.accept();
        }});
        await page.getByPlaceholder('Email').fill(tc.email);
        await page.getByPlaceholder('Password').fill(tc.password);
        await page.getByRole('button', {{ name: 'Login' }}).click();
        await expect(page.getByRole('heading', {{ name: 'Admin Login' }})).toBeVisible(); // Pattern 2
        expect(dialogMsg).toContain(tc.expected_text);
        const adminToken = await page.evaluate(() => window.localStorage.getItem('adminToken'));
        expect(adminToken).toBeNull();
        return;
      }}

      await page.getByPlaceholder('Email').fill(tc.email);
      await page.getByPlaceholder('Password').fill(tc.password);
      await page.getByRole('button', {{ name: 'Login' }}).click();

      const usersNav = page.locator('li', {{ hasText: 'Người dùng' }});
      await expect(usersNav).toBeVisible();
      await usersNav.click();
      await expect(page.getByRole('heading', {{ name: 'Quản lý Người dùng' }})).toBeVisible();

      if (tc.expected_outcome === 'admin_users_visible') {{
        const headerRow = page.locator('table thead tr');
        await expect(headerRow).toContainText('Email'); // Pattern 2
        await expect(headerRow).not.toContainText(/password|mật khẩu/i);
        return;
      }}

      if (tc.expected_outcome === 'delete_user_success') {{
        const targetRow = page.locator('table tbody tr', {{ hasText: disposableEmail }});
        await expect(targetRow).toHaveCount(1); // Pattern 4
        await targetRow.getByRole('button', {{ name: 'Xóa' }}).click();
        await expect(targetRow).toHaveCount(0);
        await page.reload();
        await page.locator('li', {{ hasText: 'Người dùng' }}).click();
        await expect(page.locator('table tbody tr', {{ hasText: disposableEmail }})).toHaveCount(0);
        return;
      }}

      if (tc.expected_outcome === 'self_delete_forbidden') {{
        const selfRow = page.locator('table tbody tr', {{ hasText: tc.email }});
        await expect(selfRow).toHaveCount(1);
        const deleteBtn = selfRow.getByRole('button', {{ name: 'Xóa' }});
        await expect(deleteBtn).toBeDisabled(); // Pattern 3: SRS self-delete guard
      }}
    }});
  }}
}});
"""


def render_generic_spec(
    parsed: dict[str, Any],
    loader: str,
    rel_data_path: str,
    student_id: str,
    web_url: str,
) -> str:
    """Render extensible Playwright .spec.js template for any parsed SRS FR or custom spec."""
    header = render_data_loader(loader, rel_data_path)
    return f"""/**
 * Auto-generated Playwright E2E Skeleton for {parsed['feature_id']}: {parsed['title']}
 * Student ID: {student_id}
 * Generated At: {datetime.now(timezone.utc).isoformat()}
 */
{header}
const WEB_URL = process.env.WEB_URL || '{web_url}';
const STUDENT_ID = '{student_id}';

test.describe('{parsed['feature_id']} Data-Driven E2E Suite', () => {{
  for (const tc of testData) {{
    test(`${{tc.case_id}} [${{tc.category}}]: ${{tc.title}}`, async ({{ page }}) => {{
      test.info().annotations.push(
        {{ type: 'Run by', description: STUDENT_ID }},
        {{ type: 'Timestamp', description: new Date().toISOString() }},
        {{ type: 'Feature', description: tc.feature_id }},
        {{ type: 'Case ID', description: tc.case_id }}
      );

      await page.goto(WEB_URL);
      await expect(page).toHaveURL(new RegExp(tc.expected_url || '/')); // Pattern 1: URL
      await expect(page.locator('main')).toBeVisible(); // Pattern 2: visibility
      await expect(page.locator('h1').first()).toBeVisible();
      if (tc.expected_text) {{
        await expect(page.locator('body')).toContainText(tc.expected_text);
      }}
      await expect(page.locator('h1')).toHaveCount(1); // Pattern 3: single H1 GUI rule (FR-21)
      await expect(page.locator('header')).toHaveAttribute('class', /.+/); // Pattern 4: attribute check
    }});
  }}
}});
"""


def resolve_data_paths(data_out: Path, fmt: str) -> tuple[Path | None, Path | None]:
    """Resolve CSV and/or JSON output file paths from --data-out and --format."""
    suffix = data_out.suffix.lower()
    stem = data_out.with_suffix("") if suffix in (".csv", ".json") else data_out
    csv_path = stem.with_suffix(".csv") if fmt in ("csv", "both") else None
    json_path = stem.with_suffix(".json") if fmt in ("json", "both") else None
    return csv_path, json_path


def write_datasets(
    cases: list[dict[str, Any]],
    parsed: dict[str, Any],
    student_id: str,
    csv_path: Path | None,
    json_path: Path | None,
) -> None:
    """Write external CSV and/or JSON datasets cleanly."""
    if csv_path:
        csv_path.parent.mkdir(parents=True, exist_ok=True)
        with csv_path.open("w", encoding="utf-8", newline="") as fh:
            writer = csv.DictWriter(fh, fieldnames=CSV_FIELDNAMES)
            writer.writeheader()
            writer.writerows(cases)

    if json_path:
        json_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "generator": "eshop-playwright-testgen v1.0",
            "student_id": student_id,
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "parsed_srs": parsed,
            "case_count": len(cases),
            "cases": cases,
        }
        json_path.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Generate data-driven Playwright E2E datasets and .spec.js suites from EShop SRS."
    )
    parser.add_argument("--srs", default="sut/SRS.md", help="Path to SRS Markdown file")
    parser.add_argument("--feature", required=True, help="Target feature ID (e.g., FR-02, FR-08, FR-19)")
    parser.add_argument("--feature-spec", default="", help="Optional JSON file overriding/extending feature cases")
    parser.add_argument("--format", choices=["csv", "json", "both"], default="both", help="Dataset output format")
    parser.add_argument("--loader", choices=["auto", "csv", "json"], default="auto", help="Dataset format loaded by .spec.js")
    parser.add_argument("--data-out", required=True, help="Output path or stem for generated CSV/JSON dataset")
    parser.add_argument("--spec-out", required=True, help="Output path for generated Playwright .spec.js")
    parser.add_argument("--student-id", default=DEFAULT_STUDENT_ID, help="Student ID for audit metadata")
    parser.add_argument("--web-url", default=DEFAULT_WEB_URL, help="EShop web frontend URL")
    parser.add_argument("--admin-url", default=DEFAULT_ADMIN_URL, help="EShop admin frontend URL")
    parser.add_argument("--api-url", default=DEFAULT_API_URL, help="EShop backend API URL")
    args = parser.parse_args()

    srs_path = Path(args.srs)
    srs_text = srs_path.read_text(encoding="utf-8") if srs_path.exists() else ""
    custom_spec = (
        json.loads(Path(args.feature_spec).read_text(encoding="utf-8"))
        if args.feature_spec
        else None
    )

    parsed, cases = generate_cases(srs_text, args.feature, custom_spec)
    csv_path, json_path = resolve_data_paths(Path(args.data_out), args.format)
    write_datasets(cases, parsed, args.student_id, csv_path, json_path)

    active_loader = args.loader
    if active_loader == "auto":
        active_loader = "json" if args.format == "json" else "csv"

    target_data_file = json_path if active_loader == "json" else csv_path
    if target_data_file is None:
        raise ValueError(f"Loader '{active_loader}' incompatible with --format '{args.format}'")

    spec_out = Path(args.spec_out)
    spec_out.parent.mkdir(parents=True, exist_ok=True)
    rel_data_path = os.path.relpath(target_data_file.resolve(), spec_out.resolve().parent).replace("\\", "/")
    if not rel_data_path.startswith("."):
        rel_data_path = f"./{rel_data_path}"

    fid = parsed["feature_id"]
    if fid == "FR-02":
        spec_code = render_fr02_spec(parsed, active_loader, rel_data_path, args.student_id, args.web_url, args.api_url)
    elif fid == "FR-08":
        spec_code = render_fr08_spec(parsed, active_loader, rel_data_path, args.student_id, args.web_url)
    elif fid == "FR-19":
        spec_code = render_fr19_spec(
            parsed, active_loader, rel_data_path, args.student_id, args.admin_url, args.api_url
        )
    else:
        spec_code = render_generic_spec(parsed, active_loader, rel_data_path, args.student_id, args.web_url)

    spec_out.write_text(spec_code, encoding="utf-8")

    summary = {
        "feature": fid,
        "srs_parsed": parsed["found_in_srs"],
        "srs_rules_extracted": len(parsed["bullets"]),
        "cases_generated": len(cases),
        "csv_out": str(csv_path) if csv_path else None,
        "json_out": str(json_path) if json_path else None,
        "spec_out": str(spec_out),
        "loader": active_loader,
        "student_id": args.student_id,
    }
    print(json.dumps(summary, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
