# FE-04 — Kiểm thử và kết quả

**Ngày:** 2026-11-29 · **Trạng thái:** đã chạy trên mã cuối (Final Closeout; mục 5.1). **AC-F4-12 chưa đạt** (chữ header) · Tiêu chí: [01 mục 7](01-business-spec.md#7-tiêu-chí-nghiệm-thu)

Công cụ đã duyệt: Vitest, React Testing Library, Playwright (Chromium, WebKit) trên bản build production, mock PMS. Không thêm dependency. Không lưu ảnh chụp. Node 24.22.3, pnpm 12.23.0, macOS.

## 1. Lệnh và kết quả

| Lệnh | Kết quả |
| --- | --- |
| `pnpm lint` | Đạt |
| `pnpm typecheck` | Đạt |
| `pnpm format:check` | Đạt |
| `pnpm test` | **1037/1037** đạt, 34 tệp |
| `pnpm build` | Đạt, không cảnh báo (đã sửa một cảnh báo Turbopack gặp trong lúc làm) |
| `pnpm test:boundary` | Đạt (build đối chứng không có cấu hình môi trường cũng đạt) |
| `pnpm test:pms-build` | Đạt |
| `pnpm test:e2e` | **169/169** đạt: Chromium, WebKit, node-checks |
| `pnpm test:pms-live` | **Không chạy** ([03 mục 7](03-api-integration.md#7-kiểm-tích-hợp-với-pms-cục-bộ-2026-11-28)); thay bằng kiểm website với PMS cục bộ |

## 2. Độ phủ theo kế hoạch

| ID | Kiểm | Nơi | AC |
| --- | --- | --- | --- |
| TP4-01…05 | Ánh xạ view model, bản thưa, 0–6 điểm nổi bật, 0–4 phòng, 4 ảnh gallery, tệp gallery sai hoặc thiếu ảnh | `view-model.test.ts`, `load-home.test.ts`, `gallery.test.ts` | 02, 03 |
| TP4-06 | `mapUrl` | `view-model.test.ts` | 03, 06 |
| TP4-07 | Thanh tìm phòng: bốn điều khiển vô hiệu, không form, thông báo gắn `aria-describedby`, không gọi tìm phòng | `home.test.tsx`, `home.spec.ts` | 06 |
| TP4-08, 09 | Văn bản PMS không thành HTML; không chuỗi mockup trong `src/`, `messages/`; không giá | `home.test.tsx`, `theme.test.ts` | 02 |
| TP4-10, 11 | Ma trận lỗi: nội dung (lỗi, chưa công bố, ngắt, sai schema), danh sách, chi tiết, ngừng công bố; không bản cũ | `load-home.test.ts`, `home.spec.ts` | 04 |
| TP4-12, 13 | Route ảnh: `200`, `304`, `HEAD`, tham số và đường dẫn sai, `429`, `502`, đứt luồng, hủy; không lộ khóa; trình tối ưu từ chối URL ngoài | `image-proxy.test.ts`, `home.spec.ts` | 05 |
| TP4-14 | Một render ≤ 6 lời gọi; số đo một lượt trình duyệt ở [03 mục 5](03-api-integration.md#5-ngân-sách-lời-gọi-và-giới-hạn-tần-suất) | `home.spec.ts`, đo tay | 04 |
| TP4-15 | Phòng chậm không chặn banner | `home.spec.ts` | 04 |
| TP4-20, 21 | Thẻ trong `<head>` cho UA trình duyệt và Googlebot; `X-Forwarded-Host` lạ không đổi URL | `home.spec.ts` (thêm: `Host` lạ kiểm tay) | 07 |
| TP4-22, 23 | Description; không ảnh thì không thẻ ảnh | `seo.test.ts` | 07 |
| TP4-24, 25 | Sitemap hai URL, chạy khi PMS lỗi, không gọi PMS; robots | `seo.test.ts`, `home.spec.ts` | 08 |
| TP4-26 | `index` / `noindex`, `X-Robots-Tag` | `home.spec.ts`, `shell.spec.ts`, `routes.test.tsx` | 09 |
| TP4-30…33 | Đủ khóa hai ngôn ngữ; không cuộn ngang và không chồng chữ ở 320, 390, 768, 1440 với dữ liệu dài tối đa; Tab theo thứ tự, focus nhìn thấy; một H1 | `messages.test.ts`, `home.spec.ts`, `shell.spec.ts` | 10–12 |
| TP4-34 | Tương phản (mục 3) | Đo trên trình duyệt, `theme.test.ts` | 12 |
| TP4-35 | Ảnh lỗi: khung thay thế đúng tỉ lệ | `home.spec.ts` | 05 |
| TP4-36 | So M01 (mục 4) | Kiểm tay | 01, 13 |

## 3. Tương phản đo trên bản build (ảnh `hero/home` của máy này, 320–1920)

Đo trước ADR 021 và trước các chỉnh sửa ở mục 5.1; số hiện hành ở mục 5.1.

Phân vị 5 của tỉ lệ giữa màu chữ và điểm ảnh phía sau.

| Chữ | Thấp nhất theo bề rộng | Ngưỡng |
| --- | --- | --- |
| Tiêu đề hero (chữ lớn) | 3,46 (768) | 3 |
| Mô tả hero | 4,66 (768); điểm ảnh đơn lẻ thấp nhất 3,29 | 4,5 |
| Eyebrow "More Than a Stay" trên nền cọ | 4,77 (1280). Trước khi sửa: 3,78 | 4,5 |
| Tiêu đề, đoạn giới thiệu, khối vị trí | ≥ 5,2 | 4,5 |

Chữ trên banner phụ thuộc ảnh của từng instance; ảnh sáng hơn dùng `shade: "strong"` (`DV-14`).

## 4. So với M01 (bản build, mock trình diễn, `en`, 1440, Chromium)

| Mục | Đo được | M01 quy về 1440 |
| --- | --- | --- |
| Hero / điểm nổi bật / phòng / giới thiệu / gallery / vị trí / footer (cao) | 572 / 155 / 480 / 349 / 287 / 209 / 116 | 572 / 155 / 477 / 349 / 280 / 209 / 117 |
| Tổng trang | 2168 | ≈ 2160 |
| Thanh tìm phòng | x 174, đỉnh 448, 1093 × 108 | x 173, đỉnh 451, 1093 × 89 |
| Thẻ phòng | 419 × 330, ảnh 218, mép 72–1368 | 412 × 322, ảnh 215, mép 82–1357 |
| Điểm nổi bật (mép chữ) | 161, 483, 805, 1127 | 169, 491, 818, 1124 |
| Cột giới thiệu; chữ khối vị trí | 395 và 830; 801 | 395 (và lưới 830); 801 |

Sai khác còn lại: [06 mục 5](06-reconciliation-and-open-questions.md#5-sai-khác-so-với-m01). Đã xem thêm 1280, 768, 390, 320 (cả `vi`), trạng thái nội dung dài, thiếu dữ liệu, lỗi từng khối, gián đoạn: không cuộn ngang, không ảnh hỏng, không lỗi console. WebKit ở 1440: cùng chiều cao trang, không lỗi. Ảnh chụp tạm ở ngoài repo, đã xóa.

## 5. Closeout (2026-11-29)

| Hạng mục | Test hồi quy |
| --- | --- |
| Điểm nổi bật thẳng hàng ở 320, 390, 768, 1280, 1440 khi độ dài khác nhau | `home.spec.ts` |
| Hover và con trỏ trên toàn thẻ phòng, không xê dịch, focus bàn phím | `home.spec.ts` (Chromium, WebKit) |
| CL-1: `invalidPaths`; không giá trị, khóa, tên lạ, tên tham số; kết quả adapter không đổi | `schema-log.test.ts`; `secrecy.test.ts` giữ nguyên và đạt |

**Trên PMS cục bộ thật** (`PMS_ORIGIN=http://localhost:8080`, bản công bố v3, bản build production, `vi` và `en`, 320, 390, 768, 1280, 1440, Chromium): đủ năm mục; 4 điểm nổi bật thẳng hàng; 3 thẻ phòng có mô tả; nút chỉ đường trỏ Google Maps, mở tab mới; hover đúng, không xê dịch; không cuộn ngang, ảnh hỏng hay lỗi; log website không có `invalid-response`. Trình kiểm bỏ yêu cầu tải trước để không chạm giới hạn tần suất. Chỉ đọc dữ liệu PMS. Independent Visual Review do PO cho biết đã hoàn thành trên cùng bản công bố.

**Tại thời điểm Closeout chưa đạt (AC-F4-12), đã xử lý ở mục 5.1:** tiêu đề thật "Sunset Nha Trang" trên ảnh banner của máy này có phân vị 5 tương phản **2,5 ở 1280 và 2,1 ở 1440** (ngưỡng chữ lớn 3; khoảng 13–20% vùng chữ dưới ngưỡng, trên mảng trời sáng). Ở 390: 3,9. Số ở mục 3 đo với tiêu đề ngắn của dữ liệu trình diễn.

### 5.1 Chữ, tương phản, mép ảnh, header (2026-11-29, sau Closeout)

| Test hồi quy | Nơi |
| --- | --- |
| Mọi phần tử dùng phông của menu, đủ tiếng Việt và ₫ | `shell.spec.ts` |
| Chữ banner trên ảnh của máy: tiêu đề ≥ 3:1, mô tả ≥ 4,5:1; lớp cục bộ không đổi header và phần phải ảnh | `home.spec.ts`, 320–1440 |
| Trên **ảnh trắng**, mọi dòng của tiêu đề (9–80 ký tự) và mô tả ba dòng đạt ngưỡng; chữ không chạm header, thanh tìm phòng; không cuộn ngang | `home.spec.ts`, 320–1440 |
| Ranh giới dưới header không có bước nhảy độ sáng; dữ liệu ngắn giữ vị trí M01 | `home.spec.ts` |
| Header trên banner: nền trong suốt, gradient ≤ 15% tắt hẳn, không hiệu ứng | `home.spec.ts`, `shell.test.tsx` |
| Ảnh banner, vị trí, thẻ phòng không có mặt nạ; khối vị trí giữ nền dải | `home.spec.ts` |

**PMS cục bộ thật** (`PMS_ORIGIN=http://localhost:8080`, bản build production, `vi` và `en`, 320, 390, 768, 1280, 1440; Chromium và WebKit):

- Không cuộn ngang, chữ chồng hay bị cắt ngoài ý muốn, ảnh hỏng, lỗi trang; một phông; chiều cao các mục và số dòng tiêu đề bằng trước khi đổi phông. Trình duyệt chỉ gọi website. Log website không có `invalid-response`; bộ kiểm liên tiếp có chạm `RATE_LIMITED` (B-4) nên chạy giãn nhịp.
- CLS (Chromium, tải mới): 0 – 0,071, từ một lần khung tải nhường chỗ cho nội dung có header trong suốt; giống nhau khi chặn tệp phông.
- Hover và vòng focus của thẻ phòng giữ nguyên.
- **Banner**, mọi điểm ảnh sau chữ, nội dung đang công bố: tiêu đề thấp nhất **3,52** (1440), 3,89 (1280), 4,23–4,52 (320–768); mô tả thấp nhất **4,95**.
- Tiêu đề 18, 24, 48, 80 ký tự và mô tả 120 ký tự (đổi chữ trong DOM trên ảnh thật): tiêu đề thấp nhất 3,48, mô tả 4,83.
- Với nội dung hiện tại, vị trí các khối của banner giống hệt trước Final Closeout; điểm ảnh chỉ đổi ở dải chuyển dưới header.
- **Header** với gradient 14% (chữ màu `heading`): icon thấp nhất 4,11; lockup và menu thấp nhất 6,96, trừ các mục ở [06 mục 6](06-reconciliation-and-open-questions.md#6-giới-hạn-và-rủi-ro-khác).

| Header | Mục có điểm ảnh dưới 4,5 (trên 72 mục đo) |
| --- | --- |
| Gradient 50% cũ | 0 |
| Không gradient | 7; nhãn ngôn ngữ tới 81% điểm ảnh |
| Gradient 14% (đang dùng) | 6; nhiều nhất 8,9% điểm ảnh |

**Kết luận AC-F4-12: CHƯA ĐẠT** do sáu mục header trên. Chữ banner, bàn phím, focus, một H1, `alt` đạt.

## 6. Test hiện có đã đổi

| Tệp | Đổi |
| --- | --- |
| `e2e/shell.spec.ts` | H1 trang chủ là `heroTitle` (2 chỗ); ca `noindex` chuyển từ `/` sang `/rooms`; ca phông kiểm một phông theo ADR 021 thay hai phông. Ba đoạn sửa chưa commit từ FE-03 giữ nguyên |
| `src/app/[locale]/routes.test.tsx` | Thay ca banner trang chủ bằng ca của FE-04 |
| `load-site.test.ts`, `theme.test.ts`, `mock-pms.test.ts` | Thêm địa chỉ, token màu mới, dữ liệu trình diễn |
| `playwright.config.ts` | Thêm `home.spec.ts` |

Không nới lỏng assertion nào khác.

## 7. Chưa kiểm

- Trình đọc màn hình, axe (chưa có công cụ được duyệt); thiết bị thật.
- So hình thức trên WebKit ở bề rộng khác 1440.
- Hiệu năng (LCP, dung lượng); `pnpm dev`.
- Nền tảng chia sẻ đọc ảnh Open Graph dạng WebP.
- Giới hạn tần suất của PMS thật dưới tải (FE-09, FE-11).
