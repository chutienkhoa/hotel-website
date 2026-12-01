# FE-06 — Nhóm việc và độ sẵn sàng

**Ngày:** 2026-11-30 · **Trạng thái:** **06.1 hoàn thành, PO nghiệm thu 2026-12-01** (Local); **Design Gate 4 APPROVED**; **FE-06 PO ACCEPTED** (2026-12-01, [bản nghiệm thu](10-fe-06-acceptance-record.md)) · [Đặc tả](01-business-spec.md)

## 1. Độ sẵn sàng

06.1 đã triển khai và được nghiệm thu ([bản nghiệm thu](09-fe-06-1-acceptance-record.md)). Ngày 2026-12-01 PO duyệt Cổng 4 và yêu cầu triển khai liên tục toàn bộ nhóm còn lại; đã triển khai và **được nghiệm thu** cùng ngày ([mục 7](#7-bàn-giao-và-nghiệm-thu-fe-06)).

| Hạng mục | Kết quả |
| --- | --- |
| API, hợp đồng, mã PMS | đủ, không đổi; đã gọi thử trên Local ([03 mục 8](03-api-integration.md#8-đã-kiểm-trên-api-local-2026-11-30)) |
| Thiết kế Cổng 4 | [bản nháp](07-gate4-design-draft.html), [đặc tả mục 5–8](01-business-spec.md#5-màn-hình): **PO APPROVED 2026-12-01** |
| Bộ chọn ngày | `react-day-picker` v10 đã chấp nhận và thử đạt ([02 mục 6](02-technical-design.md#6-bộ-chọn-ngày)) |
| Địa chỉ khách, giới hạn | [phương án 08](08-client-ip-and-rate-limit.md): **đã duyệt** (P-1…P-4), **đã triển khai, đã nghiệm thu** ([kết quả](04-test-plan.md#6-kết-quả-fe-061-2026-11-30)) |
| Quy tắc lưu trú | giữ hợp đồng |
| Dữ liệu Local | tìm và báo giá chạy được; thiếu khoảng ngày hết phòng |
| Working tree | FE-05 (tài liệu đóng), FE-06 và Public Pages (phiên khác) cùng chưa commit trên `develop`; repo PMS có tài liệu và hai tệp mẫu chưa commit trên `develop-v2` ([mục 7](#7-bàn-giao-và-nghiệm-thu-fe-06)) |

| # | Điều kiện | Chủ | Chặn |
| --- | --- | --- | --- |
| C-1 | Chấp nhận Cổng 4 (ADR 019 R-1, R-3) | PO | **đã đạt** |
| C-2 | Duyệt phương án 08 | PO | **đã đạt** |
| C-3 | Chỉ thị triển khai | PO | **đã đạt**: 06.2–06.8 |
| C-4 | Cho phép sửa tài liệu và cấu hình triển khai repo PMS | PO | **đã đạt**; áp lên máy chủ thuộc FE-11 |
| C-5 | Commit tài liệu | chủ repo | không chặn kỹ thuật |
| C-6 | Dữ liệu hết phòng trên Local qua PMS Admin (đã đồng ý ở Q6-18) | PO | chưa có; chuyển F7-F6-5 |

**Chặn phát hành** (không chặn triển khai): cấu hình Staging và RL-09 (FE-11); hardening còn lại của OPS-2 (FE-09); chỉ phát hành production cùng FE-07, trước đó đóng đặt phòng.

## 2. Nhóm việc 06.0–06.8

Một phiên sửa repo tại một thời điểm; mỗi nhóm kết thúc với lint, typecheck, test liên quan đạt. 06.1 đã hoàn thành. Từ 06.2 bắt đầu sau khi PO duyệt Cổng 4. 06.7 có thể làm trước 06.5, 06.6 nếu PO muốn thấy sớm.

| Nhóm | Nội dung | Phụ thuộc | Tiêu chí xong |
| --- | --- | --- | --- |
| **06.0** Duyệt (**xong**) | Cổng 4 và phương án 08; ghi bản chấp nhận; ADR 033 (giao diện booking, thư viện lịch, tìm tại chỗ; địa chỉ khách đã ghi ở ADR 032); sửa đặc tả theo ý kiến | M0 | đủ trường mục 4; đặc tả khớp quyết định |
| **06.1** Địa chỉ khách tin cậy và giới hạn (**hoàn thành**, PO nghiệm thu 2026-12-01) | [08 mục 7](08-client-ip-and-rate-limit.md#7-phạm-vi-đã-thay-đổi): đọc địa chỉ, truyền vào mọi lời gọi, bộ đếm, cấu hình, tài liệu hai repo, công cụ kiểm nhiều khách | 06.0 (phương án 08) | AC-F6-20…22, 24…27; AC-F6-23 phần bộ đếm (phần route chuyển 06.4, 06.6); RL-01…07; không đổi giao diện |
| **06.2** Nền booking (**xong**) | tiêu chí, lựa chọn trên URL; ngày; view model; lỗi; định dạng; PMS giả lập; **spike** history và router; thêm `react-day-picker` | 06.0 | TP6-01…05, 08; kết quả spike, không đạt thì dừng và báo |
| **06.3** Chọn ngày, khách, thanh tìm (**xong**) | bộ chọn ngày và khách; biểu mẫu ở trang chủ, danh mục; đóng đặt phòng; nút header | 06.2, Cổng 4 | AC-F6-02, 11, 17; AC-F6-01 phần trang chủ, danh mục; TP6-09, 24, 27 |
| **06.4** Kết quả (**xong**) | `/rooms` có tiêu chí: dựng server, tìm tại chỗ, `POST availability` kèm giới hạn, hàng phòng, trạng thái G5, `noindex`, `no-store`, responsive | 06.1, 06.3 | AC-F6-03, 04, 05, 12, 14, 18, 19 (phần kết quả); **AC-F6-23 trên route Search thật** (chuyển từ 06.1: `429` kèm giây chờ, 0 lời gọi PMS) và RL-08 phần tìm; TP6-26, 14, 15 |
| **06.5** Lựa chọn nhiều phòng (**xong**) | bộ đếm, panel, thanh dính đáy, URL | 06.4 | AC-F6-06; TP6-02, 10; đổi số lượng 0 lời gọi |
| **06.6** Báo giá (**xong**) | `POST quote` kèm giới hạn, panel G3, G4, đếm ngược, hết hạn, lỗi và quy tắc lưu trú, giá đổi, điều khoản, tấm trượt, bàn giao | 06.5 | AC-F6-07…10, 12, 14, 15, 19; **AC-F6-23 trên route Quote thật** (chuyển từ 06.1) và RL-08 phần báo giá; TP6-06, 07, 11, 16, 18, 23, 25 |
| **06.7** Chi tiết phòng (**xong**) | khối "Kiểm tra kỳ lưu trú" (G7), "Chọn phòng này" | 06.3, 06.4 | AC-F6-01, 05 ở S7; TP6-12, 13 |
| **06.8** Closeout (**xong**) | E2E đủ ca, so thiết kế 1440, 768, 390, đo lời gọi, kiểm Local, tài liệu, `/review-frontend`, bàn giao | 06.1…06.7 | AC-F6-13, 16, 18; mọi AC có bằng chứng hoặc ghi rõ chưa kiểm; **READY FOR PO ACCEPTANCE** |

## 3. Ước lượng và rủi ro

Cỡ **L**. Phần lớn nhất: 06.3 (lịch, accessibility), 06.4, 06.6; 06.1 chạm nhiều loader. Rủi ro: [02 mục 11](02-technical-design.md#11-rủi-ro-kỹ-thuật).

## 4. Bản chấp nhận Cổng 4

**PO APPROVED 2026-12-01.** Đủ trường ở [GOV-05/11](../GOV-05/11-gate-4-acceptance-record.md): người duyệt, chỉ thị nguyên văn, sai khác V6-01…V6-12, SHA-256 mockup, bản thiết kế và đặc tả. Quyết định: [ADR 033](../../decisions/033-booking-search-and-quote.md).

## 5. Bàn giao khi triển khai

Phạm vi và AC-F6-01…27; base và diff; tệp chính; lệnh và kết quả; màn, trạng thái, viewport, trình duyệt; hợp đồng đối chiếu; phần chỉ kiểm bằng mock; số lời gọi đo được; số báo giá tạo khi kiểm. Không commit, push, deploy, đóng Issue khi chưa có chỉ thị.

## 6. Bàn giao và nghiệm thu 06.1

Bàn giao 2026-11-30; **PO ACCEPTED / COMPLETED 2026-12-01** ở phạm vi Local ([bản nghiệm thu](09-fe-06-1-acceptance-record.md)).

| Tiêu chí | Kết quả |
| --- | --- |
| AC-F6-20, 21, 25, 26 | đạt: unit, E2E, chuỗi cô lập |
| AC-F6-22, 24, 27 | đạt trên chuỗi cô lập; số liệu ở [04 mục 6](04-test-plan.md#6-kết-quả-fe-061-2026-11-30) |
| AC-F6-23 | bộ đếm đạt unit test; phần trên route **chuyển 06.4, 06.6** |
| Điều kiện phát hành | F11-IP-1…6 ([lộ trình mục 29](../frontend/01-implementation-roadmap.md#29-nghiệm-thu-fe-061-2026-12-01)) chưa thực hiện |

Chạy cục bộ không đổi: `.env.local` hiện có (loopback) không cần biến mới.

Commit của 06.1 gộp vào commit FE-06 ở mục 7: hai phần chung nhiều tệp.

## 7. Bàn giao và nghiệm thu FE-06

Bàn giao và **PO ACCEPTED** 2026-12-01. Checklist AC-F6-01…27, điều chỉnh khi nghiệm thu, sai khác được chấp nhận, việc chuyển FE-07, FE-09…FE-11: [bản nghiệm thu](10-fe-06-acceptance-record.md). Kết quả kiểm: [04 mục 7](04-test-plan.md#7-kết-quả-fe-062068-2026-12-01). Hợp đồng PMS không đổi; dependency mới duy nhất `react-day-picker` 10.0.2.

### Git: tách ba phạm vi

**Chưa stage, commit, push.** Chờ phiên "Public Pages UI/UX Enhancement" (About, Gallery) hoàn thành rồi mới xử lý Git. Không dùng `git add .`, `-A` hay cả thư mục `src`, `e2e`, `messages`, `docs`; không `reset`, `revert`, `stash`. Danh sách theo trạng thái lúc 11:30 ngày 2026-12-01: chạy lại `git status` và so trước khi stage.

**Của phiên Public Pages, không đưa vào hai commit dưới:** `src/templates/modern-tropical/about/`, `.../gallery/`, `.../editorial.ts`, `.../fonts.ts`, `.../fonts/` (gồm phông mới nếu có), `src/app/globals.css`, `e2e/about.spec.ts`, `e2e/gallery.spec.ts`, `docs/designs/README.md`, `docs/designs/mockups/about-v2-approved.png`, `docs/decisions/028-pms-managed-about-page.md`, `docs/specs/FE-05/11-pms-section-intro-proposal.md`, cùng các đoạn nêu ở cột "không chọn".

**Tệp chung, chọn từng đoạn bằng `git add -p`:**

| Tệp | Chọn | Không chọn (Public Pages) | Commit |
| --- | --- | --- | --- |
| `docs/specs/frontend/01-implementation-roadmap.md` | mọi đoạn trước tiêu đề `## 31.` (đoạn cuối phải sửa bằng `e` để cắt) | từ `## 31.` trở đi | 1 |
| `docs/decisions/026-pms-managed-hotel-gallery.md` | đoạn dòng "Trạng thái" | "Sửa đổi 2026-12-01 — phần mở đầu Thư viện ảnh" | 1 |
| `messages/vi.json`, `messages/en.json` | đoạn `booking` và đoạn `search` ở cuối tệp | đoạn `gallery`, `about` | 2 |
| `src/templates/modern-tropical/theme.css` | đoạn `data-booking-bar` ở cuối | biến `--ds-about-*`, `--ds-gallery-*`, việc bỏ `.mt-about-features` | 2 |
| `e2e/support/mock-pms/demo-data.mjs` | đoạn `demoAvailability`, `demoQuote` ở cuối | các đoạn `ABOUT`, thư viện | 2 |

**Commit 1, tài liệu đóng FE-05** (thay lệnh ở [FE-05/10 mục 10](../FE-05/10-final-report.md#10-bộ-đóng-issue-6); lộ trình và hướng dẫn triển khai mang cả chữ của FE-06):

```bash
git add docs/specs/GOV-05/10-gate-3-acceptance-record.md \
  docs/specs/GOV-05/05-approval-and-fe03-readiness.md \
  docs/decisions/019-website-visual-baseline-and-staged-mockup-gates.md \
  docs/decisions/030-pms-managed-contact-page.md \
  docs/deployment/deployment-guide.md \
  docs/specs/FE-05/04-test-plan.md \
  docs/specs/FE-05/05-tasks-and-readiness.md \
  docs/specs/FE-05/10-final-report.md
git add -p docs/specs/frontend/01-implementation-roadmap.md \
  docs/decisions/026-pms-managed-hotel-gallery.md
git commit -m "docs: record FE-05 UI acceptance, Gate 3 and closure conditions

Refs #6"
```

**Commit 2, FE-06** (gồm 06.1):

```bash
git --literal-pathspecs add .env.example eslint.config.mjs playwright.config.ts \
  package.json pnpm-lock.yaml \
  e2e/boundary-check.mjs e2e/booking.spec.ts e2e/client-ip.spec.ts e2e/config-failure.spec.ts \
  e2e/home.spec.ts e2e/navigation.spec.ts e2e/rooms.spec.ts e2e/shell.spec.ts \
  e2e/support/env.ts e2e/support/mock-control.ts e2e/support/mock-pms/server.mjs \
  e2e/support/pms-harness.ts \
  'src/app/[locale]' src/app/api/booking src/app/sitemap.ts \
  src/features src/i18n/navigation.ts src/instrumentation-node.test.ts \
  src/lib/config src/lib/request \
  src/templates/types.ts src/templates/modern-tropical/booking \
  src/templates/modern-tropical/home/HomeView.tsx \
  src/templates/modern-tropical/home/SearchBar.tsx \
  src/templates/modern-tropical/home/home.test.tsx \
  src/templates/modern-tropical/rooms \
  src/templates/modern-tropical/shell.test.tsx \
  docs/decisions/032-trusted-client-ip-and-booking-limits.md \
  docs/decisions/033-booking-search-and-quote.md \
  docs/development/environment-variables.md docs/security/README.md \
  docs/specs/GOV-05/11-gate-4-acceptance-record.md docs/specs/FE-06
git add -p messages/vi.json messages/en.json \
  src/templates/modern-tropical/theme.css e2e/support/mock-pms/demo-data.mjs
git diff --cached --stat
git commit -m "feat: add room search, multi-room selection and quotes with booking rate limits (FE-06)

Refs #7"
```

Trước khi push: nếu `git status` cho thấy phiên Public Pages đã sửa thêm tệp trong `src/features`, `src/app/[locale]` hay `rooms`, tách riêng chúng. Cây **chỉ gồm commit 2** chưa được kiểm riêng; nên chạy lint, typecheck, test trên một bản sao đúng commit đó.

Repo PMS (`develop-v2`, 7 tài liệu và 2 tệp mẫu, không lẫn phạm vi khác lúc 11:30): `docs/deployment`, `docs/operations`, `docs/release`, `docs/specs/BE-22`, `scripts/deploy/caddy/website.Caddyfile.example`, `scripts/deploy/compose.website.example.yaml`.

## 8. Điều chỉnh thẻ phòng ở kết quả tìm (2026-12-01)

Chỉ thị "FE-06 — Room Search Results UI Improvement". Trạng thái: **chờ PO nghiệm thu**; chưa commit.

| Hạng mục | Ở đâu |
| --- | --- |
| "Giá trung bình / đêm", "Cho 1 phòng"; phép chia chỉ để hiển thị | `money.ts`, `availability-view.ts`, `view-model.ts`, `ResultRow` |
| Bỏ "Giá từng đêm" ở thẻ phòng, dọn thuộc tính không còn dùng | `ResultRow`, `NightlyRates` |
| Chuỗi VI, EN | `messages/*.json` → `booking.results.averagePrice`, `averageUnit` |
| Ca thử | [04 mục 8](04-test-plan.md#8-thẻ-phòng-giá-trung-bình-đêm-2026-12-01) |

Quy tắc và sai khác: [01 BR6-07, BR6-12](01-business-spec.md#4-quy-tắc-nghiệp-vụ), [06 V6-13](06-reconciliation-and-open-questions.md#v6-13--thẻ-phòng-hiện-giá-trung-bình-đêm-po-2026-12-01-fe-06--room-search-results-ui-improvement).
