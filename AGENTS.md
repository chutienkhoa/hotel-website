# Hotel Website

Repo frontend công khai độc lập, dùng Next.js App Router, TypeScript và Tailwind CSS. V2A dùng một instance cho mỗi khách sạn, chưa có multi-tenant. Modern Tropical là template V2A. Mọi template dùng chung Booking Engine trong feature booking.

## Tài liệu theo phạm vi

- [Mục lục docs](docs/README.md) giải thích trạng thái quyết định và cách dùng tài liệu.
- [Đặc tả client](docs/specs/client-specs.md) quy định phạm vi V2A, hành vi booking và tiêu chí nghiệm thu.
- [Kiến trúc client](docs/coding-rules/client-architecture.md) quy định ranh giới route, feature, template, adapter PMS và cấu hình instance.
- [Quy tắc frontend](docs/coding-rules/frontend.md) hướng dẫn Next.js, TypeScript, Tailwind, SEO, accessibility và kiểm thử.
- [Bảo mật](docs/security/README.md) áp dụng cho API công khai, cache, dữ liệu khách và bí mật.
- [Tư liệu thiết kế](docs/designs/README.md) hướng dẫn chọn mockup đã duyệt, dùng ảnh template và xử lý ảnh kiểm tra tạm.
- [Baseline frontend đã duyệt](docs/specs/frontend/00-approved-baseline.md) và [lộ trình triển khai](docs/specs/frontend/01-implementation-roadmap.md) ghi công nghệ đã duyệt, sai lệch đã xác nhận, mockup, hợp đồng và thứ tự task frontend.

Đọc đặc tả và kiến trúc trước khi triển khai hoặc review tính năng. Đọc các mục liên quan của quy tắc frontend, bảo mật và thiết kế. Giữ các mục “Cần chốt” ở trạng thái chờ quyết định. Nếu thiếu hợp đồng PMS, nêu operation, schema hoặc hành vi cần xác nhận và tách phần đang bị chặn.

## Ranh giới kỹ thuật

- Ưu tiên Server Components và giới hạn Client Components ở phần tương tác. Template nhận view model, theme và các khối UI dùng chung. Booking Engine điều phối luồng chung. Adapter REST tới PMS chạy phía server và kiểm tra schema tại biên.
- PMS Spring Boot là nguồn sự thật cho giá, tồn phòng, chế độ và kết quả booking. Giao diện phân biệt Instant đã xác nhận, Request đã tiếp nhận và kết quả chưa rõ sau timeout. Retry hoặc đối soát chỉ theo cơ chế chống trùng đã chốt với PMS.
- Chỉ công bố các trường cần thiết qua DTO. Giữ bí mật phía server và PII của khách ngoài URL, log, analytics, bộ nhớ lưu bền phía trình duyệt và cache chia sẻ. Dữ liệu giao dịch booking dùng `no-store`. Dùng fixture giả lập hoặc môi trường test khi kiểm tra thao tác ghi.
- SEO dựa trên canonical origin đã cấu hình và nội dung công bố. URL kết quả booking nằm ngoài sitemap và dùng `noindex` nếu có trang riêng. Kiểm tra responsive, label, focus và thao tác bàn phím cho UI bị ảnh hưởng.

## Thiết kế giao diện (bắt buộc)

- Mockup đã phê duyệt (`docs/designs/mockups/*-approved.png`) là nguồn chuẩn duy nhất về thiết kế. Bản nháp và tư liệu tham khảo không thay mockup.
- Ngoại lệ đã duyệt về chữ: một phông của thanh menu cho toàn Modern Tropical, không serif, thay kiểu chữ trên mockup ([ADR 021](docs/decisions/021-single-menu-font.md)); riêng chữ giới thiệu trên banner ảnh và trích dẫn cuối trang Giới thiệu ([ADR 028](docs/decisions/028-pms-managed-about-page.md)) dùng phông viết tay. Banner ảnh của mọi trang theo [ADR 027](docs/decisions/027-photo-banner-standard.md): cỡ chữ, header trên ảnh và chiều cao chung của trang con.
- Không tự thiết kế lại giao diện. Màn hình chưa có mockup được duyệt hoặc thay đổi đáng kể so với mockup thì xin PO duyệt trước.
- Không lưu screenshot, ảnh so sánh hay bằng chứng vào repo. Được chụp tạm ngoài repo để kiểm tra, bằng dữ liệu giả lập, rồi dọn sạch; bản tóm tắt chữ là đủ.
- Giữ nguyên mockup gốc và ảnh production (`public/images/`, bản gốc ở `docs/designs/asset-originals/`): không sửa, ghi đè, đổi tên hay xóa khi chủ repo chưa chỉ thị.

## Kết quả thực tế cho task UI (bắt buộc)

Chỉ thị PO ngày 2026-11-29.

- Ưu tiên kết quả PO nhìn thấy và dùng được. Task UI/UX chỉ được báo **READY FOR PO ACCEPTANCE** khi chức năng yêu cầu đã hiển thị thật trên localhost của PO (website `:3000`, PMS `:8080`), đã kiểm trực tiếp ở cả `/` và `/en`, không lỗi console hay API. Chưa đạt thì báo blocker, không báo hoàn thành.
- Người triển khai chuẩn bị đủ dữ liệu nghiệm thu qua PMS Admin. Đó là dữ liệu demo local: không hardcode vào frontend, không thành mặc định của khách sạn khác. Test tự động và PMS giả lập không thay nghiệm thu thực tế.
- Tài liệu và kiểm thử tương xứng độ phức tạp. Thay đổi UI nhỏ không cần bộ 6 tệp đặc tả, không lặp quy trình M0–M4, chỉ cập nhật tài liệu hiện có khi cần. Test tập trung vào phạm vi thay đổi và regression liên quan; không chạy lại toàn bộ khi không cần. Với thay đổi UI nhỏ, mục này thay mức tài liệu của [quy trình phát triển](docs/development/workflow.md); cổng duyệt mockup và cổng Git giữ nguyên.
- Nghiệp vụ đặt phòng, thanh toán, tồn phòng, migration, bảo mật và toàn vẹn dữ liệu vẫn làm nghiêm ngặt: trước khi migration chạm dữ liệu của PO thì backup, kiểm tra khôi phục được và có phương án phục hồi; không reset hay xóa dữ liệu; không tự khởi động lại ứng dụng PO đang chạy.
- Báo cáo ngắn: kết quả, blocker, vấn đề còn lại.

## Điều hướng giữa các trang (bắt buộc)

Chỉ thị PO ngày 2026-11-29 (nhóm GN của FE-05, [thiết kế và số đo](docs/specs/FE-05/02-technical-design.md#11-điều-hướng-client-side-bổ-sung-theo-yêu-cầu-po-2026-11-29)). Áp dụng cho mọi task frontend.

- Đường dẫn nội bộ dùng `Link` của `src/i18n/navigation.ts`: chuyển trang client-side, đúng locale, **mặc định không tải trước**. Không dùng `<a>` hay `next/link` cho đường dẫn nội bộ. Bật `prefetch` hoặc gọi `router.prefetch` cần PO duyệt, vì PMS giới hạn 60 lời gọi/phút.
- Ngoại lệ duy nhất: bộ đổi ngôn ngữ dùng `next/link` với `localeHref` và `prefetch={false}`. Không dùng `Link locale=…` của next-intl vì tiếng Việt sẽ đi qua `/vi`.
- Giữ `<a>` thường cho "Thử lại" (tải lại có chủ ý), `tel:`, `mailto:`, liên kết ngoài và neo trong trang.
- Header và Footer nằm ở layout `[locale]`. Trang không tự dựng vỏ; không thêm `template.tsx` hay `key` làm chúng dựng lại khi cùng locale.
- Layout không render lại khi chuyển trang client-side. Mỗi trang tự xử lý `loadSite()` và dữ liệu PMS lỗi (gồm `429`) bằng khối gián đoạn trong vỏ; không trả `null`, không để trống nội dung.
- Chuyển trang giữ nguyên trang đang mở và hiện spinner giữa màn hình tới khi trang mới đủ dữ liệu (chỉ thị PO 2026-11-30, [thiết kế](docs/specs/FE-05/02-technical-design.md#12-chuyển-trang-giữ-trang-cũ-và-spinner-yêu-cầu-po-2026-11-30)). Không đặt `loading.tsx`. Khung chờ `<Suspense>` trong trang chỉ dùng khi tải cả tài liệu (`isDocumentLoad`); khi chuyển trang client-side, trang chờ đủ dữ liệu. Trang cần đúng mã HTTP 404 gọi `notFound()` trước mọi `<Suspense>`.
- Kiểm trên trình duyệt: chuyển trang nội bộ không tải tài liệu, không request tải trước, Back/Forward và locale đúng; ghi số lời gọi PMS của trang mới.

## Vai trò và bàn giao

- Claude Code triển khai thay đổi đã được giao, tự kiểm tra và bàn giao diff local. Codex review độc lập, đối chiếu diff hoặc hành vi với đặc tả và bằng chứng tự thu thập. Trong lượt review hoặc xác minh, Codex chỉ đọc mã và chạy kiểm tra an toàn, mọi sửa lỗi quay lại Claude.
- Codex dùng [review-pr](.agents/skills/review-pr/SKILL.md) để review diff của PR hoặc diff local, và [verify-feature](.agents/skills/verify-feature/SKILL.md) để xác minh tiêu chí nghiệm thu bằng kiểm tra thực tế.
- Kiểm tra trạng thái repo trước khi làm việc. Giữ thay đổi của phiên khác và kiểm tra lại tài liệu nếu chúng đang được cập nhật. Chỉ đọc `hotel-system` để đối chiếu hợp đồng và quy ước.
- Bàn giao local. Stage, commit, push, thao tác ghi trên PR và deploy cần chỉ thị riêng của chủ repo cho từng thao tác.
- Chỉ phát triển trên branch `develop`. Không tạo branch khác, không checkout, merge hay rebase, không force push, không reset hoặc xóa thay đổi chưa commit. Nếu branch hiện tại không phải `develop`, dừng thao tác ghi và báo cáo. Codex không đổi branch hay ghi vào repo trong lượt review. Chi tiết ở [quy trình phát triển](docs/development/workflow.md).
- Lấy lệnh lint, typecheck, build và test từ cấu hình thực tế của repo. Ghi lệnh, kết quả và phạm vi đã chạy. Nếu thiếu mã, script, môi trường hoặc hợp đồng, ghi rõ phần chưa xác minh và lý do.
