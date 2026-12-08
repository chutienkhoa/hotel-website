# WEB-I18N-01 — M3A: nền đa ngôn ngữ của Website

Ngày: 2026-12-08. Trạng thái: **triển khai local trên `develop`, chưa commit, chờ PO review**. Căn cứ: yêu cầu M3A của PO, [đặc tả M1](01-m1-architecture-and-spec.md), [quyết định](02-milestone-plan-and-po-decisions.md). Chưa tích hợp `localizationVersion=2` của [M2](03-m2-implementation-and-api-contract.md).

## 1. Hành vi

| Phần | Nội dung |
| --- | --- |
| Locale | `vi` (`/`), `en`, `ja`, `zh-CN`, `ko`; registry ở `src/i18n/locales.ts` |
| Chữ giao diện | 828 khóa mỗi ngôn ngữ; `catalogues.test.ts` đọc tệp gốc nên thiếu khóa không được che bằng dự phòng |
| Nội dung PMS ở ba locale mới | Đọc bằng `locale=en` (PMS tự rơi về VI) |
| Văn bản pháp lý ở ba locale mới | Nguyên bản VI kèm cảnh báo bằng ngôn ngữ trang; không qua EN. `en` giữ hành vi cũ |
| Công bố locale | `PUBLISHED_LOCALES`, mặc định `vi,en`. Locale chưa công bố vẫn mở được bằng địa chỉ |
| Phông | Ba locale mới: chữ Latin là Reddit Sans, ký tự CJK là Noto Sans JP/SC/KR tự phục vụ; chỗ chữ viết tay dùng cùng phông |
| SEO | Chỉ `vi`, `en` được lập chỉ mục, vào sitemap và `hreflang`. Ba locale mới `noindex`, canonical của chính nó. Tắt header `Link` hreflang của next-intl |
| Turnstile | Chỉ ánh xạ mã ngôn ngữ (`zh-CN` → `zh-cn`) |

Không đổi request submit, fingerprint, cookie, khóa chống trùng, nghiệp vụ cọc/hủy/VietQR. Các cửa `/api` của Website nhận thêm ba mã locale.

## 2. Dependency

### M3B (nội dung động)

- Đọc `localizationVersion=2` cho năm locale; dùng `fieldLocales` để gắn `lang` (hiện chữ EN trên trang CJK chưa được đánh dấu `lang="en"`).
- Dùng `textLocale` và bản dịch pháp lý đã duyệt; khi đó `/en` không còn hiện bản EN chưa duyệt; bỏ lời gọi `site-config?locale=vi` phụ của ba locale mới.
- Điều kiện index theo `/localization-readiness`, thay danh sách cố định `INDEXABLE_LOCALES`.
- Schema chuẩn và fixture hợp đồng v2.

### M4 (booking) — chặn công bố `ja`, `zh-CN`, `ko`

- Cảnh báo pháp lý cạnh ô đồng ý (D10). Hiện cảnh báo nằm trong tóm tắt, thu gọn được dưới `xl`.
- Gửi `locale` khi tạo quote để PMS lưu `guest_locale` và bằng chứng; hiện booking từ trang CJK không có locale.
- Contact inquiry từ trang CJK gửi `locale=en` cho PMS, nên nhân viên thấy ngôn ngữ trang là EN.
- Lời chữ `POLICY_CHANGED` đang nói riêng về chính sách hủy, trong khi PMS M2 còn trả mã này khi điều khoản hoặc quyền riêng tư đổi (ảnh hưởng cả `vi`, `en`).

### M5 (email)

- Email vẫn gửi tiếng Việt; chữ giao diện đang nói đúng như vậy.

## 3. Chữ cần người bản ngữ xem

Bản `ja`, `zh-CN`, `ko` do Claude dịch, chưa có người bản ngữ duyệt. Ưu tiên xem:

- Tiền cọc: 予約金 / 预付款 / 예약금 (tránh từ mang nghĩa bảo đảm hoặc phạt cọc).
- `ko` nội dung chuyển khoản: "이체 내용(받는 분 통장 표시)".
- `ja` câu đồng ý dùng 予約規約, chân trang dùng 利用規約 cho cùng một trang.
- Nguồn VI/EN không nhất quán sẵn: màn kết quả nói "khách sạn chưa nhận được cọc", Manage Booking nói "chưa xác nhận đã nhận". Bản dịch giữ đúng từng nguồn.

## 4. PO kiểm trên LOCAL

Máy PO chạy `:3000` bằng bản production, nên cần build lại và khởi động lại website:

```bash
pnpm build && pnpm start --port 3000
```

`.env.local` đã có `PUBLISHED_LOCALES=vi,en,ja,zh-CN,ko`. Bỏ dòng đó thì bộ chọn chỉ còn VI/EN.

1. `/` và `/en`: như trước; bộ chọn ở header có năm ngôn ngữ, chân trang liệt kê tên đầy đủ.
2. `/ja`, `/zh-CN`, `/ko`: menu, tìm phòng, báo giá, bước đặt phòng, quản lý đặt phòng bằng ngôn ngữ tương ứng. Tên phòng và nội dung khách sạn còn tiếng Anh.
3. `/ja/privacy`, `/zh-CN/terms`, `/ko/cancellation-policy`: cảnh báo đúng ngôn ngữ, văn bản tiếng Việt.
4. Đổi ngôn ngữ giữa lúc đang đặt phòng: giữ phòng đã chọn và thông tin khách; phải xem lại báo giá và đồng ý lại.
