# FE-03 — Task, kết luận và bàn giao

**Ngày:** 2026-11-28 · **Kết luận:** **FE-03 READY WITH CONDITIONS** · Chưa stage, chưa commit. FE-04 **chưa bắt đầu**.

## 1. Task

| Task | Nội dung | Trạng thái |
| --- | --- | --- |
| T1 | Bản chấp nhận Cổng 1, bộ đặc tả, quản trị | Xong |
| T2 | Registry, view model, đọc cấu hình, fallback | Xong |
| T3 | Token, phông cục bộ, `lucide-react` | Xong |
| T4 | Header, menu, footer, chuyển ngôn ngữ, banner, ảnh instance | Xong |
| T5 | Component dùng chung và nền thẻ phòng | Xong |
| T6 | Loading, không tìm thấy, lỗi, gián đoạn, đặt phòng đóng | Đã triển khai; P-04, P-05 PO chấp nhận; P-01…P-03 chờ nghiệm thu trực quan |
| T7 | Bản dịch `vi`, `en` | Xong |
| T8 | Test unit, component, E2E; chỉnh harness FE-02 | Xong |
| T9 | Kiểm tra trực quan, responsive, accessibility; dọn ảnh tạm | Xong |
| T10 | Tài liệu | Xong |
| T11 | Lắp ảnh tái tạo, `focusY`, cỡ banner `rooms` | Xong |
| T12 | Closeout theo quyết định PO: V-02, V-10, V-11, ảnh WebP, chỉ dẫn agent | Xong |

## 2. Tiêu chí nghiệm thu

| ID | Trạng thái | Ghi chú |
| --- | --- | --- |
| AC-F3-01 | Đạt | Sai khác còn lại đã được PO chấp nhận hoặc hoãn ([06 mục 3](06-reconciliation-and-open-questions.md#3-sai-khác-còn-lại-so-với-mockup)) |
| AC-F3-02 | Đạt | Tóm tắt ở [04 mục 4](04-test-plan.md#4-kiểm-tra-trực-quan); ảnh đã xóa |
| AC-F3-03 | Đạt | Không cuộn ngang 320…1440, `vi` và `en`, tên dài |
| AC-F3-04…09 | Đạt | |
| AC-F3-10 | Đạt về hành vi | Hình thức P-01…P-03 chờ PO nghiệm thu trực quan |
| AC-F3-11, 12 | Đạt | [04 mục 8](04-test-plan.md#8-fe-03-closeout-2026-11-28) |
| AC-F3-13 | Đạt | Không dùng M09; 13 tệp mockup không đổi (SHA-256 khớp [GOV-05/01](../GOV-05/01-mockup-inventory.md)) |

## 3. Điều kiện để nghiệm thu

1. PO nghiệm thu trực quan [P-01, P-02, P-03, P-06, P-07](06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt) và header trang chủ đã chỉnh (V-10).
2. Review độc lập của Codex.

Việc hoãn (V-01, V-06…V-09) và việc trước production (V-12, quyền ảnh, OPS-2) không chặn nghiệm thu FE-03.

## 4. Bàn giao cho Codex

| Mục | Nội dung |
| --- | --- |
| Phạm vi | FE-03, tiêu chí AC-F3-01…13 |
| Base | `develop` `a58fc63`; diff cục bộ chưa stage, **chung cây làm việc với FE-02, GOV-04, GOV-05 chưa commit** |
| Mã chính | `src/templates/`, `src/components/ui/`, `src/features/`, `src/app/[locale]/`, `src/app/globals.css`, `src/i18n/navigation.ts`, `src/test/`, `messages/`, `package.json`, `pnpm-lock.yaml` |
| Test và harness | `e2e/shell.spec.ts`, `e2e/secret-leak.spec.ts`, `e2e/pms-build-check.mjs`, `e2e/support/{env,mock-control}.ts`, `playwright.config.ts` |
| Kết quả | [04](04-test-plan.md), lần chạy mới nhất ở [mục 9](04-test-plan.md#9-v-10-điều-chỉnh-header-2026-11-28) |
| UI đã xem | Màn hình, trạng thái, viewport, browser ở [04 mục 4–5](04-test-plan.md#4-kiểm-tra-trực-quan) |
| PMS | Chỉ mock; hợp đồng không đổi ([03](03-api-integration.md)) |
| Còn mở | Mục 3; [06 mục 5](06-reconciliation-and-open-questions.md#5-giới-hạn-và-việc-hoãn) |
| Lưu ý | Ảnh banner của máy phát triển ở `public/instance/hero/` (liên kết tượng trưng tới WebP, `.gitignore` loại). Bản PNG gốc ở `docs/designs/asset-originals/` (`.gitignore` loại). Nghiệm thu trực quan trong lượt này dùng mock |
