# Hướng Dẫn Quay Video Demo (~5 Phút) — HW04 EShop Playwright Automation

- **Sinh viên:** Thạch Như (`23120312`)
- **Mục tiêu:** Quay video màn hình (có giọng thuyết minh tiếng Việt, độ phân giải >= 1080p), upload YouTube chế độ **Unlisted**, sau đó dán link vào `README.md` và nộp lại bản `_100.zip` để đạt trọn vẹn **15/15 điểm Demo Video (Tổng 100/100)**.

---

## 1. Checklist Chuẩn Bị Trước Khi Quay

1. Mở terminal **PowerShell** hoặc **VS Code** tại thư mục dự án:
   ```powershell
   cd c:\Users\Acer\Downloads\HW6\hw04-eshop-automation-23120312
   ```
2. Kiểm tra danh tính máy & phiên bản công cụ (bắt buộc hiển thị rõ trên màn hình ở đoạn mở đầu):
   ```powershell
   whoami
   hostname
   node -v
   npx playwright --version
   ```
3. Đảm bảo không có port nào (`3000`, `5173`, `5174`) đang bị chiếm trước khi demo khởi chạy:
   ```powershell
   netstat -ano | findstr ":3000 :5173 :5174"
   ```
4. Chuẩn bị sẵn các tab trình duyệt / file để chuyển cảnh mượt mà:
   - Tab 1: GitHub Repo `https://github.com/nhUit296/hw04-eshop-automation-23120312`
   - Tab 2: GitHub Issues `https://github.com/nhUit296/hw04-eshop-automation-23120312/issues`
   - VS Code mở sẵn: `tests/fr02-login.spec.js`, `data/fr02_login.json`, `agent-skill/eshop-playwright-testgen/SKILL.md`.

---

## 2. Kịch Bản Thuyết Minh Chi Tiết (5 Phút)

### [0:00 – 0:45] Giới thiệu & Xác minh môi trường (Terminal)
- **Thao tác màn hình:** Chạy lần lượt trên terminal:
  ```powershell
  whoami
  hostname
  git log --oneline -15
  ```
- **Lời thoại mẫu:**
  > *"Xin chào thầy/cô và các bạn, em là Thạch Như, MSSV 23120312. Đây là video demo bài tập HW04: Kiểm thử tự động End-to-End đa trình duyệt cho hệ thống EShop bằng Playwright kết hợp với quy trình AI có sự rà soát của con người. Trước tiên, em xác minh danh tính máy bằng lệnh `whoami`, `hostname`, và lịch sử Git commit log cho thấy quá trình phát triển tuần tự qua 3 giai đoạn Stage 1 AI Draft, Stage 2 Data-Driven Refactor và Stage 3 Human-Reviewed cho 3 tính năng FR-02, FR-08 và FR-19."*

### [0:45 – 1:45] Thiết kế Data-Driven, Assertions & Human Audit (VS Code)
- **Thao tác màn hình:** Mở nhanh `data/fr02_login.json`, `tests/fr02-login.spec.js`, và `tests/fr08-checkout.spec.js`.
- **Lời thoại mẫu:**
  > *"Toàn bộ 50 test case cho 3 tính năng (17 cho FR-02 Đăng nhập, 17 cho FR-08 Thanh toán và Coupon, 16 cho FR-19 Quản lý người dùng Admin) đều được tách hoàn toàn ra file JSON bên ngoài trong thư mục `data/`, không hardcode mảng dữ liệu trong file `.spec.js`. Mỗi suite sử dụng từ 5 đến 8 mẫu assertion của Playwright như `toHaveURL`, `toBeVisible`, `toContainText`, `toHaveAttribute`, `toHaveCount`, `not.toBeEditable`, `toBeDisabled`, kiểm tra màu CSS RGB và kiểm tra API/DB.*
  > *Ở giai đoạn review của con người (Stage 3), em đã sửa các lỗi kinh điển của AI thô như: bỏ `getByLabel` vì `Login.jsx` không có `htmlFor`, chuyển sang điều hướng SPA Link để không làm mất `CartContext` trong bộ nhớ React, đăng ký `page.once('dialog')` trước khi click, dùng user tạm qua `/api/register` để cô lập trạng thái SQLite giữa Chromium, Firefox và WebKit, và giữ nguyên các assertion nghiêm ngặt theo SRS để phơi bày lỗi thật của SUT."*

### [1:45 – 3:00] Chạy Trực Tiếp Playwright Test & Xem Báo Cáo HTML (`Run by: 23120312`)
- **Thao tác màn hình:** Chạy kiểm tra server hoặc chạy trực tiếp một suite đại diện trên terminal (hoặc chạy full matrix nếu muốn minh họa trực tiếp):
  ```powershell
  npm run test:matrix -- --features=fr02-login --browsers=chromium
  ```
  *(Hoặc nếu muốn chạy nhanh 1 lệnh duy nhất cho cả 3 browser của `fr02-login`:)*
  ```powershell
  npm run test:matrix -- --features=fr02-login
  ```
  Sau khi chạy xong, mở báo cáo HTML consolidated đã tạo sẵn để xem toàn bộ 150 lượt chạy:
  ```powershell
  npx playwright show-report reports/consolidated-3browsers-2026-12-13T16-32-23.411Z
  ```
  *(Nhấn `Ctrl+C` trong terminal khi đóng tab `show-report` để giải phóng cổng).*
- **Lời thoại mẫu:**
  > *"Em chạy trực tiếp kịch bản `fr02-login` qua `scripts/run_matrix.mjs` — script này tự động seed lại SQLite, khởi động backend port 3000, frontend web port 5173 và web admin port 5174, sau đó chạy Playwright và xuất báo cáo HTML.*
  > *Khi mở báo cáo tổng hợp 3 trình duyệt `consolidated-3browsers`, ta thấy tiêu đề hiển thị rõ `Run by: 23120312` cùng dấu thời gian ISO-8601. Tổng cộng 50 test case chạy trên 3 trình duyệt Chromium, Firefox và WebKit tạo ra 150 lượt thực thi: 78 Passed và 72 Failed (tương ứng 26 Pass / 24 Fail đồng nhất trên cả 3 trình duyệt). Toàn bộ 72 lượt Fail đều là lỗi thật của SUT, không còn lỗi do script test."*

### [3:00 – 4:15] GitHub Repository, 25 GitHub Issues & Bằng Chứng Lỗi (Trình duyệt)
- **Thao tác màn hình:** Chuyển sang trình duyệt:
  1. Trang repo GitHub (`https://github.com/nhUit296/hw04-eshop-automation-23120312`) -> chỉ vào các thư mục `tests/`, `data/`, `reports/`, `screenshots/bugs/`, `docs/`.
  2. Tab GitHub Issues (`https://github.com/nhUit296/hw04-eshop-automation-23120312/issues`) -> mở Issue `#14` (`BUG-FR08-06`: mã `SAVE10` tính sai thành `-36,000,000 ₫` làm tổng đơn tăng 10 lần lên `40,000,000 ₫`), Issue `#22` (`BUG-FR19-03`: API admin thiếu kiểm tra `role === 'admin'`), và Issue `#2` (`BUG-FR02-02`: ô mật khẩu dùng `type="text"` làm lộ mật khẩu).
- **Lời thoại mẫu:**
  > *"Từ 24 test case fail trên mỗi trình duyệt cộng thêm lỗi `ProductDetail.jsx` nuốt cú click đầu tiên (`BUG-FR06-01`), em đã tổng hợp và loại trùng được **25 lỗi thật của hệ thống** (gồm 3 Critical, 5 High, 9 Medium, 8 Low) và tạo 25 GitHub Issue thực tế từ `#1` đến `#25`, mỗi issue đều đính kèm bước tái hiện, Expected vs Actual, phân tích điểm AI đã bỏ sót và ảnh chụp lỗi thực tế từ `screenshots/bugs/`."*

### [4:15 – 5:00] Agent Skill, Tài Liệu & Tổng Kết
- **Thao tác màn hình:** Mở `agent-skill/eshop-playwright-testgen/SKILL.md` và `docs/MAIN_REPORT.pdf` (hoặc `README.md`).
- **Lời thoại mẫu:**
  > *"Cuối cùng, toàn bộ quy trình 5 bước từ đọc SRS + kiểm tra DOM đến sinh dữ liệu CSV/JSON, biên dịch script `.spec.js`, chạy 3 trình duyệt và checklist human review đã được đóng gói thành Agent Skill tái sử dụng tại `agent-skill/eshop-playwright-testgen/`. Bộ báo cáo đầy đủ gồm `MAIN_REPORT.pdf`, `BUG_REPORT.pdf`, `AI_CRITIQUE_AND_AUDIT_REPORT.pdf` và `git_commit_log.txt` đều đã được cập nhật đầy đủ. Cảm ơn thầy/cô đã theo dõi!"*

---

## 3. Cập Nhật Sau Khi Upload YouTube Unlisted

1. Upload video lên YouTube với chế độ **Unlisted** (Không công khai).
2. Mở `README.md` và `GITHUB_REPO_LINK.txt`, thay thế dòng:
   `[PENDING_USER_RECORDING — see docs/DEMO_VIDEO_GUIDE_VI.md]`
   bằng link YouTube Unlisted thực tế (ví dụ: `https://youtu.be/...`).
3. Trong `README.md`, cập nhật bảng **HW04 Section 15 Self-Assessment Table**:
   - Mục **Demo Video (15 pts)**: đổi `0 (Pending recording)` thành `15`
   - **Total**: đổi `85 / 100` thành `100 / 100`
4. Commit & push lên GitHub `main`, xuất lại `git_commit_log.txt`, và đóng gói lại file zip nộp Moodle với tên:
   `23120312_HW04_AI_Automation_100.zip` (nhớ loại trừ `.git/`, `node_modules/`, `backend/database.sqlite`, `test-results/`, `playwright-report/`).
