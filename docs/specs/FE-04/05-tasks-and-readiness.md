# FE-04 — Task, localhost và bàn giao

**Ngày:** 2026-11-29 · **Trạng thái:** **Final Closeout đã làm, chờ PO nghiệm thu.** AC-F4-12 chưa đạt ở chữ header (backlog B-9). Chưa stage, commit, push; chưa sửa GitHub.

## 1. Task

| Task | Nội dung | Trạng thái |
| --- | --- | --- |
| T1 | Ghi bản chấp nhận Cổng 2, cập nhật đặc tả, ADR 020 | Xong |
| T2 | View model, tải dữ liệu, cấu hình gallery và ảnh vị trí | Xong |
| T3 | Route ảnh phòng, `next.config` | Xong |
| T4 | Suspense, ma trận lỗi, khung chờ | Xong |
| T5, T6 | Hero, thanh tìm phòng (trình bày), điểm nổi bật, phòng, giới thiệu, gallery, vị trí | Xong |
| T7 | Metadata, sitemap, robots, `X-Robots-Tag` | Xong |
| T8 | Mock trình diễn, E2E, regression, đo lời gọi PMS | Xong |
| T9 | So trực quan, responsive, tương phản; dọn ảnh tạm | Xong; mục chưa kiểm ở [04 mục 6](04-test-plan.md#7-chưa-kiểm) |
| T10 | Tự rà soát, kiểm PMS cục bộ, tài liệu, localhost | Xong |
| T11 | Closeout: căn hàng điểm nổi bật, hover thẻ phòng, CL-1, CL-2, kiểm lại trên PMS cục bộ | Xong |
| T12 | Một phông theo menu (ADR 021), lớp tối cục bộ của banner, gradient header 14% | Xong |
| T13 | Final Closeout: ranh giới lớp tối, tiêu đề và mô tả dài, backlog B-9, baseline (ADR 022) | Xong, chờ PO nghiệm thu |

## 2. Localhost cho PO

PMS cục bộ (`.env.local` trỏ `http://localhost:8080`): bản build production ở <http://localhost:3100/> và <http://localhost:3100/en> (tiến trình của phiên triển khai), hoặc `pnpm dev` ở <http://localhost:3000/>. Hai máy chủ dùng chung giới hạn 60 lời gọi/phút của PMS.

### 2.1 Dữ liệu demo trên PMS cục bộ (2026-11-29)

Nhập qua PMS Admin (PO tự đăng nhập), xuất bản **phiên bản v3** (2026-11-28 15:39:15 UTC): `tagline`, bốn `highlights`, `aboutText` (thay chuỗi chỉ có tên khách sạn, theo quyết định PO), `mapUrl` theo địa chỉ đang khai, mô tả năm loại phòng. `heroTitle`, `heroCtaLabel` giữ nguyên. Đây là **dữ liệu demo cục bộ, chưa được xác minh**. Đối chiếu băm toàn bộ bảng trước và sau: chỉ `audit_log`, `room_type` (mô tả, phiên bản website), `room_type_amenity` (PMS ghi lại cùng mã), `website_content`, `website_publication`, `website_settings_operation` đổi. Closeout không đổi dữ liệu PMS.

### 2.2 Xem bằng mock (khi cần kiểm trạng thái)

Nếu tiến trình đã dừng, chạy ở gốc repo, mỗi lệnh một terminal (khóa dưới đây là chuỗi giả chỉ dùng cho mock):

```bash
MOCK_PMS_SERVICE_KEY=localdemo-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1 MOCK_PMS_PORT=3998 MOCK_PMS_DEMO=1 \
  bash .vscode/with-node.sh pnpm mock:pms
```

```bash
bash .vscode/with-node.sh pnpm build && \
PMS_ORIGIN=http://127.0.0.1:3998 PMS_PUBLIC_SERVICE_KEY=localdemo-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1 \
CANONICAL_ORIGIN=http://localhost:3100 ALLOWED_HOSTS=localhost:3100 \
  bash .vscode/with-node.sh pnpm start --port 3100 --hostname localhost
```

Ảnh banner, ảnh vị trí và gallery đọc từ `public/instance/` của máy này (không commit): đã thêm slot `home-location` và thư mục `gallery/` bằng liên kết tới ảnh đã tạo.

**Xem trạng thái khác** (tải lại trang sau mỗi lệnh):

```bash
# Nội dung công bố lỗi → gián đoạn trong vỏ. Đổi fixture thành website-content.sparse để xem bản thiếu dữ liệu.
curl -X POST http://127.0.0.1:3998/__mock/scenarios -d '{"operation":"getWebsiteContent","scenario":{"kind":"fixture","fixture":"error.internal-error"},"times":1000}'
# Lỗi danh sách phòng
curl -X POST http://127.0.0.1:3998/__mock/scenarios -d '{"operation":"listRoomTypes","scenario":{"kind":"fixture","fixture":"error.rate-limited"},"times":1000}'
# Trở về dữ liệu trình diễn
curl -X POST http://127.0.0.1:3998/__mock/reset
```

## 3. Bàn giao cho Codex

| Mục | Nội dung |
| --- | --- |
| Phạm vi, tiêu chí | [01](01-business-spec.md), AC-F4-01…15; quyết định ở [06 mục 1](06-reconciliation-and-open-questions.md#1-quyết-định-po-2026-11-28) |
| Base | `develop` `3e9cf9c`, diff local chưa stage (gồm cả tệp mới chưa theo dõi) |
| Không thuộc FE-04 | `Footer.tsx`, `LanguageSwitcher.tsx` và ba đoạn test con trỏ, ngắt chữ footer trong `e2e/shell.spec.ts` (sửa sau FE-03, của PO, giữ nguyên) |
| Mã chính | `src/features/{home,rooms,seo,website-config}`, `src/templates/modern-tropical/home/`, `src/app/{sitemap,robots}.ts`, `src/app/media/`, `src/app/[locale]/`, `next.config.ts` |
| Kiểm tra | [04 mục 1](04-test-plan.md#1-lệnh-và-kết-quả) |
| Hợp đồng, PMS | Không đổi; đối chiếu và kiểm PMS cục bộ ở [03](03-api-integration.md) |
| Giao diện đã xem | Trang chủ: dữ liệu trình diễn, dài, thiếu, lỗi, gián đoạn; 320, 390, 768, 1280, 1440; Chromium (WebKit ở 1440) |
| Closeout | [06 mục 4](06-reconciliation-and-open-questions.md#4-backlog), [04 mục 5](04-test-plan.md#5-closeout-2026-11-29); thêm `src/lib/pms/{operations/execute.ts,transport/log.ts}`, `docs/deployment/deployment-guide.md` |
| Còn mở | [06 mục 4–6](06-reconciliation-and-open-questions.md#4-backlog) |

## 4. Chờ PO

1. Nghiệm thu FE-04 với AC-F4-12 chưa đạt ở chữ header; gán chủ và thời hạn cho backlog B-9.
2. Đặt `bookingEnabled = false` trong PMS Admin của máy (hiện `true` trong khi luồng đặt phòng chưa có).
3. Quyết định commit (gồm ba tệp sửa sau FE-03), push, PR.
