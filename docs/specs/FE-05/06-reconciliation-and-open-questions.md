# FE-05 — Đối chiếu, sai khác, câu hỏi PO và backlog

**Ngày:** 2026-11-29 · [Đặc tả](01-business-spec.md) · Cập nhật 2026-11-30: backlog hiện hành được phân loại ở [lộ trình mục 27](../frontend/01-implementation-roadmap.md#27-đóng-fe-05-và-phân-loại-backlog-2026-11-30).

## 1. Đối chiếu mâu thuẫn

Chỉ ghi nhận; không tài liệu, Issue, mockup nào ngoài thư mục này bị sửa.

| ID | Mâu thuẫn hoặc điểm lệch | Cách xử lý trong đặc tả |
| --- | --- | --- |
| F5-C01 | Issue #6 và client-specs 3.1 mục 2: "giá tham khảo khi hợp lệ"; `room-types` không có giá, ADR 017 cấm giá trung bình | Không giá (Q5-05) |
| F5-C02 | client-specs 3.1 mục 2 gồm "tìm theo ngày/số khách"; tìm phòng thuộc FE-06 | Thanh tìm phòng trình bày (Q5-03) |
| F5-C03 | Issue #6 gộp "Contact & Location"; client-specs, menu và M12, M13 là hai trang | Hai trang |
| F5-C04 | Issue #6 không nêu About; client-specs 3.1 mục 7 và D5-06 giữ About ở FE-05 | Có About; đề nghị PO sửa Issue (mục 6) |
| F5-C05 | Issue #6 (Round 3) giao route ảnh; đã chuyển sang FE-04 (Q4-11) | Dùng lại, không làm lại |
| F5-C06 | [mockup-requirements](../../designs/mockup-requirements-issue-30.md) đòi trạng thái Sold Out ở danh mục; danh mục không có ngày nên không có tồn phòng | Sold Out thuộc FE-06 (AC-04); catalog vẫn hiện phòng hết chỗ vì PMS vẫn trả |
| F5-C07 | `DV-37` đề xuất chip theo tên loại phòng, soạn trước ADR 020 (gallery khách sạn từ instance; Cổng 3 quyết) | Đề xuất mới ở Q5-07 |
| F5-C08 | M03 có hai đoạn mô tả khác nhau; hợp đồng chỉ có một `description` | Q5-06 |
| F5-C09 | [designs/README](../../designs/README.md) ghép ảnh `rooms/double-alternate` vào dải "A Stay to Remember" của M11, và `gallery.json` cục bộ có một ảnh phòng; ADR 020 quy định ảnh phòng chỉ từ PMS | Ảnh phòng ở About lấy từ PMS (Q5-10). Ảnh phòng trong cấu hình cục bộ chỉ là dữ liệu thử; đề nghị thay khi kiểm |
| F5-C10 | Chỉ thị M0: không thêm gradient mép ảnh; FE-03 V-01 để lại banner chưa đạt tương phản | Phân biệt mép ảnh với lớp tối sau chữ; Q5-16 |
| F5-C11 | [Lộ trình mục 17](../frontend/01-implementation-roadmap.md#17-cổng-2-và-fe-04-2026-11-28) và FE-04/05 ghi FE-04 chờ nghiệm thu, chưa commit; PO đã chấp nhận (chỉ thị M0) và commit `734abea` | Ghi ở đây; cập nhật lộ trình ở G7 |
| F5-C12 | [Kiến trúc client](../../coding-rules/client-architecture.md) vẽ route không có `[locale]` (đã có ghi chú đặt dưới `[locale]`) | Theo ghi chú |
| F5-C13 | M02 là màn kết quả tìm phòng (Cổng 4) nhưng GOV-05 dùng làm chuẩn hàng phòng ở Cổng 3 | Cổng 3 chỉ lấy hàng phòng, banner và vị trí thanh tìm phòng |
| F5-C14 | Mã FE-03 cho đổi ngôn ngữ tải lại tài liệu (chủ ý); yêu cầu PO 2026-11-29 ưu tiên client-side cho đường dẫn nội bộ | Q5-18 đã duyệt và triển khai |
| F5-C15 | [FE-04/02](../FE-04/02-technical-design.md) giữ header, footer tải trước; PO yêu cầu không tải trước hàng loạt | Q5-17 đã duyệt và triển khai; FE-04/02, 03 đã ghi cập nhật |

## 2. Sổ sai khác chờ duyệt

**Chưa dòng nào được duyệt.** "Mức" như [GOV-05/02 mục 9](../GOV-05/02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác). `DV-01`…`DV-25`, ADR 021, 022 đã duyệt, không hỏi lại.

| ID | Ảnh | Sai khác | Gốc | Mức | Câu hỏi |
| --- | --- | --- | --- | --- | --- |
| V5-01 | M02 → P1 | Danh mục không cột lọc, sắp xếp, "Available"; "Xem chi tiết" thay giá và "Select Room"; danh sách 1016 căn giữa; có footer | `DV-26` (phần lọc), `DV-28` | Lớn | Q5-02 |
| V5-02 | M02, M03 | Không m²; chỉ Wi-Fi, Điều hòa | `DV-27` | Nhỏ | Q5-05 |
| V5-03 | M02, M03 | Thanh tìm phòng và khối kỳ lưu trú vô hiệu; không ngày mẫu, giá, "Available"; thêm dòng trạng thái và liên kết liên hệ | tiền lệ Q4-06 | Lớn | Q5-03 |
| V5-04 | M03 | Tab "Room Information" gồm mô tả và sức chứa; bỏ giường, diện tích, hướng nhìn; ảnh rộng lấy từ gallery; mô tả xuất hiện hai chỗ | `DV-29` | Nhỏ | Q5-06 |
| V5-05 | M03 | Phòng khác bỏ m², giá | `DV-20`, `DV-30` | Nhỏ | Q5-05 |
| V5-06 | M10 | Chip theo danh mục của instance (có thể ít hơn hoặc ẩn), không có "Rooms" nếu instance không khai; chữ trung tính | `DV-37` sửa | Nhỏ; Lớn khi ẩn chip | Q5-07 |
| V5-07 (đã thay) | M11 | Đã thay bởi [ADR 028](../../decisions/028-pms-managed-about-page.md); sai khác còn lại ở [04 mục 10](04-test-plan.md#10-kết-quả-trang-giới-thiệu-2026-11-30) | `DV-38` | Nhỏ; Lớn khi dữ liệu ít | Q5-09, 10 |
| V5-08 | M12 | Ảnh bản đồ tĩnh hoặc khung mở bản đồ; bỏ khoảng cách, "How to Get", "Nearby Attractions", câu mô tả; trang ngắn hơn rõ | `DV-39` | **Lớn** | Q5-11 |
| V5-09 | M13 | Thẻ hành động thay form; ẩn dải 4 cam kết | `DV-40` (bản đề xuất mới ẩn dải) | **Lớn** | Q5-12 |
| V5-10 | — | Mẫu trang văn bản cho ba trang chính sách | thiết kế mới | Lớn | Q5-13 |
| V5-11 | M02, M03, M10…M13 | Chữ riêng của khách sạn thay bằng chuỗi trung tính kèm `hotelName` | `DV-03` | Nhỏ | Q5-15 |
| V5-12 | — | Trạng thái rỗng, gián đoạn, khung chờ; hành vi tablet, mobile bằng chữ | thiết kế mới | Nhỏ | Q5-01, 14 |
| V5-13 | M10…M13 | Lớp tối cục bộ hoặc `shade` đậm hơn khi chữ banner dưới ngưỡng | `DV-14`, ADR 022 mở rộng | Nhỏ, tùy ảnh | Q5-16 |

## 3. Câu hỏi cần PO quyết định

Bảng duy nhất. "A" là phương án đề xuất và đã được viết vào đặc tả.

**Đã quyết 2026-11-29:** Q5-17…Q5-20 theo phương án A. Chỉ thị: "PO chấp nhận Q5-17, Q5-18, Q5-19 và Q5-20. Cho phép triển khai nhóm GN (Navigation Foundation) trước các nhóm chức năng khác của FE-05." Trả lời Q5-20: Google Chrome trên macOS, `localhost:3000`, click các mục menu. **Nhóm Rooms:** quyết định và phương án đang áp dụng ghi ở [05 mục 6](05-tasks-and-readiness.md#6-nhóm-rooms-2026-11-29). Q5-07, Q5-08 đã đóng cho Gallery ([05 mục 8](05-tasks-and-readiness.md#8-nghiệm-thu-rooms-nhóm-gallery-2026-11-29)); nguồn ảnh của Q5-07 sau đó chuyển sang PMS ([ADR 026](../../decisions/026-pms-managed-hotel-gallery.md)). **Q5-09, Q5-10** được chọn A rồi **thay bằng nội dung quản lý ở PMS** cùng ngày 2026-11-30 ([ADR 028](../../decisions/028-pms-managed-about-page.md)); B5-3 theo đó đã làm. Q5-11 được **thay bằng nội dung quản lý ở PMS** ngày 2026-11-30 ([ADR 029](../../decisions/029-pms-managed-location-page.md)); B5-4 theo đó đã làm. Q5-12 được **thay bằng form liên hệ và nội dung quản lý ở PMS** ngày 2026-11-30 ([ADR 030](../../decisions/030-pms-managed-contact-page.md); các dòng V5-09 và Q5-12 dưới đây là đề xuất cũ). Q5-13 đã quyết ngày 2026-11-30 ([ADR 031](../../decisions/031-policy-pages.md), [09](09-policies-m0.md)).

| ID | Câu hỏi | Đề xuất (A) | Phương án khác | Chặn |
| --- | --- | --- | --- | --- |
| **Q5-01** | Chấp nhận đặc tả chữ làm chuẩn cho phần không có mockup (danh mục, ba trang chính sách, trạng thái, tablet, mobile)? | **Chấp nhận**, không tạo mockup mới | B: yêu cầu mockup trước ⇒ hoãn G2, G6 | G0 |
| **Q5-02** | Bố cục `/rooms` | **Hàng ngang theo M02**, cột 1016 căn giữa, mọi phòng công bố, không lọc, sắp xếp | B: lưới thẻ 3 cột như trang chủ · C: chờ mockup | G2 |
| **Q5-03** | Trước FE-06, xử lý thanh tìm phòng (`/rooms`) và khối "Check Your Stay" thế nào? | **Giữ cả hai, vô hiệu**, nói rõ chưa khả dụng; khối chi tiết thêm liên kết liên hệ | B: ẩn cả hai · C: thay khối bằng thẻ liên hệ | G2, G3 |
| **Q5-04** | FE-06 mở rộng chính `/rooms` thành trang tìm và chọn phòng? | **Có**: menu "Rooms" của M02 chỉ cùng trang; FE-06 thêm cột lựa chọn và giá | B: FE-06 dùng route riêng, `/rooms` chỉ là danh mục | G2 (thiết kế) |
| **Q5-05** | Giá, m², giường, hướng nhìn, tiện nghi ngoài Wi-Fi và Điều hòa | **Không hiển thị**; "Xem chi tiết" thay giá; chấp nhận điều chỉnh tiêu chí "giá tham khảo" của Issue #6; đưa PMS vào backlog | B: mở rộng PMS và hợp đồng trước ⇒ chặn G2, G3 | G2, G3 |
| **Q5-06** | M03 có hai đoạn mô tả, PMS chỉ có một | **Khối trên 4 dòng, tab hiện đầy đủ** (mô tả ngắn sẽ lặp, đúng bố cục mockup) | B: mô tả chỉ ở tab · C: chỉ ở khối trên | G3 |
| **Q5-07** | Nguồn trang Gallery và chip (ADR 020 giao Cổng 3) | **Chỉ Hotel Gallery**; chip theo danh mục khai trong `gallery.json` (tùy chọn, hai ngôn ngữ); cần sửa định dạng ở ADR 020. Không có ảnh phòng | B: A cộng ảnh phòng PMS dưới chip "Phòng" (gần M10 hơn; thêm 1 + N lời gọi và một lời gọi mỗi ảnh chưa cache) · C: chỉ Hotel Gallery, bỏ chip | G4 |
| **Q5-08** | Xem ảnh lớn ở Gallery? | **Không làm** (M10 không có); backlog | B: hộp thoại xem ảnh, trước/sau (thiết kế mới) | G4 |
| **Q5-09** (đã thay, ADR 028) | Ánh xạ trang About vào ba trường PMS | **Giữ các dải của M11:** câu chuyện = `aboutText`; ba cột = điểm nổi bật 1–3; "A Stay to Remember" = mục 4–6; trích dẫn = `tagline`; thiếu thì ẩn dải. Lưu ý: ở Cổng 2 PO không cho dùng điểm nổi bật dư làm **tiện nghi**; ở đây chúng vẫn được trình bày là điểm nổi bật | B: chỉ câu chuyện, một dải mọi điểm nổi bật, trích dẫn · C: PMS thêm nội dung About có cấu trúc trước | G5 |
| **Q5-10** (đã thay, ADR 028) | Ảnh khối nội dung | **Thêm slot instance** `about-story`, `contact-side`, `location-map`, `location-cta`; ảnh phòng ở About lấy **cover loại phòng đầu từ PMS** | B: thêm slot `about-stay` (chỉ ảnh không phải phòng) · C: không thêm slot, bỏ các ảnh này | G5 |
| **Q5-11** | Trang Location | **Ảnh bản đồ tĩnh** của instance (tùy chọn) mở `mapUrl`; **bỏ** đường đi và điểm tham quan; giữ dải kêu gọi cuối; backlog PMS | B: nội dung hướng dẫn từ cấu hình instance (mở rộng ngoại lệ chỉ-ảnh của client-specs 1.1, cần ADR) · C: nhúng bản đồ bên thứ ba (cần rà CSP, quyền riêng tư, FE-09) | G5 |
| **Q5-12** | Trang Contact | **Thẻ hành động** (gọi, email, chỉ đường) thay form; **ẩn** dải 4 cam kết | B: `DV-40` cũ: giữ dải với câu trung tính do PO duyệt · C: bỏ cả cột phải | G5 |
| **Q5-13** | Thiết kế ba trang chính sách | **Mẫu văn bản**: header đặc, không banner, breadcrumb, H1, nguyên văn, không ngày cập nhật | B: thêm banner ảnh · C: chờ mockup | G6 |
| **Q5-14** | Trang thiếu nội dung công bố | **Vẫn mở**, thông báo trung tính kèm liên hệ, `noindex`, giữ liên kết menu và footer | B: trả 404 và ẩn liên kết | G2, G4, G5, G6 |
| **Q5-15** | [Bảng chuỗi giao diện](01-business-spec.md#10-chuỗi-giao-diện-đề-xuất-q5-15) | **Duyệt bảng** | B: PO sửa chuỗi · C: ẩn mô tả banner và câu dẫn không có nguồn | G1 |
| **Q5-16** | Chữ banner trang con dưới ngưỡng tương phản | **Cho phép** `shade` của instance và lớp tối cục bộ sau chữ như ADR 022, chỉ nơi đo không đạt; mục header còn chưa đạt đưa backlog, không ghi là đạt | B: chỉ dùng `shade: "strong"` sẵn có | G1, G5 |
| **Q5-17** (đã duyệt A) | Giảm áp lực giới hạn tần suất (PO đã yêu cầu 2026-11-29: không tải trước hàng loạt) | **Tắt tải trước mặc định ở mọi liên kết nội bộ** tại `Link` chung, gồm rê chuột và chạm (không đổi hình thức); chấp nhận chờ một vòng server sau click; chấp nhận `/rooms` dùng 2 + N lời gọi; B-4 vẫn chặn phát hành, xử lý ở FE-09 | B: giữ tải trước khi rê chuột, chạm (tốn thêm lời gọi, chưa đo) · C: danh mục không gọi chi tiết (mất mô tả, tiện nghi) | GN, G2 |
| **Q5-18** (đã duyệt A) | Đổi ngôn ngữ không tải lại tài liệu? | **Có** (N-2): không tải lại, Back, Forward không tải lại; Header, Footer vẫn dựng lại theo locale. Đã thử trên bản sao tạm | B: giữ tải lại như hiện nay, ghi là ngoại lệ của S7 | GN |
| **Q5-19** (đã duyệt A) | Trang chủ: header đổi từ đặc sang trong suốt khi khung chờ được thay bằng nội dung | **Cho khung chờ trang chủ khai cùng kiểu header với trang**; đổi hình thức trạng thái chờ của FE-04, header chữ trên nền khung cần kiểm tương phản; **chưa thử** | B: giữ nguyên | GN |
| **Q5-20** (đã duyệt A) | Thời điểm và hiện tượng PO thấy | **Triển khai GN riêng, trước các trang FE-05.** Xin PO cho biết trình duyệt, chế độ chạy (`pnpm dev` hay production) và mục đã click, để đối chiếu với [02 mục 11.5](02-technical-design.md#115-vì-sao-trông-như-tải-lại) | B: làm GN cùng G1 sau Cổng 3 | GN |

## 4. Backlog mới đề xuất

| ID | Việc | Chủ đề xuất |
| --- | --- | --- |
| B5-1 | Diện tích, loại giường, hướng nhìn; mở rộng danh mục tiện nghi và PO duyệt danh sách | PMS, hợp đồng |
| B5-2 | Giá tham khảo ở danh mục (cần quyết định nghiệp vụ, phù hợp ADR 017) | PO, PMS |
| B5-3 (đã làm, ADR 028) | Nội dung About có cấu trúc | PMS, hợp đồng |
| B5-4 (đã làm, ADR 029) | Hướng dẫn đường đi, điểm tham quan | PMS, hợp đồng |
| B5-5 | Gửi yêu cầu liên hệ (API, chống lạm dụng, xử lý PII) | PO, PMS |
| B5-6 | Trình xem ảnh lớn | Website |
| B5-7 | Ngày hiệu lực riêng cho văn bản chính sách | PMS |
| (đang có) | FE-04 B-1…B-9: tiện nghi và gallery khách sạn ở PMS, HTTP 503, **giới hạn tần suất (chặn phát hành)**, route ảnh, dữ liệu công bố, preview, ảnh instance, tương phản header | FE-09, FE-11, PMS |

## 5. Rủi ro và giới hạn

| Rủi ro | Xử lý |
| --- | --- |
| `429` của PMS làm `/rooms`, chi tiết hiện gián đoạn hoặc thiếu ảnh khi lưu lượng nhỏ | Q5-17, đo ở G7; gốc rễ thuộc FE-09, kiểm ở FE-11 |
| Instance ít dữ liệu: About, Location, Contact ngắn hơn mockup nhiều | Quy tắc ẩn khối; nêu để PO nghiệm thu trên dữ liệu thật |
| Tương phản phụ thuộc ảnh từng instance | Đo từng trang; Q5-16 |
| Nội dung khách sạn một ngôn ngữ hiện ở cả `/` và `/en`; thuộc tính `lang` không phản ánh ngôn ngữ nội dung | Giữ FE-01; ghi giới hạn |
| Ảnh instance có khóa mới đưa vào bản build cũ làm mất cả tệp cấu hình | Thứ tự triển khai ở FE-11 |
| Quyền dùng ảnh AI, ảnh đại diện đúng khách sạn | PO xác nhận trước production |
| Vùng nội dung trống khi PMS lỗi lúc chuyển trang về trang chủ (lỗi có ở `734abea`) | Đã sửa ở GN (N-4); trang mới theo cùng nguyên tắc |
| Không tải trước: click chờ server; trang không có khung chờ giữ trang cũ | Ghi ở AC-F5-19; chỉ báo mới cần duyệt UI |
| Chuyển trang client-side giữ Header, Footer theo `site-config` lúc tải tài liệu; Back, Forward dùng cache router | [02 mục 11.8](02-technical-design.md#118-hệ-quả-và-giới-hạn); FE-06, FE-07 đọc lại PMS ở bước giao dịch |

## 6. Văn bản đề xuất cho Issue #6 (PO sửa, Claude không sửa)

- Phụ thuộc thêm "Cổng 3 của GOV-05".
- Phạm vi: thêm About; Location và Contact là hai trang; ba trang chính sách.
- Thay "giá tham khảo khi hợp lệ" bằng "không hiển thị giá cho tới khi hợp đồng có nguồn" (theo Q5-05).
- Route ảnh và `next/image`: "đã làm ở FE-04, FE-05 dùng lại và kiểm hồi quy".
- Thêm "tìm phòng, phòng trống và Sold Out thuộc FE-06".
- Thêm điều hướng client-side, chính sách tải trước và đổi ngôn ngữ.
- Thêm tiêu chí AC-F5-01…21.
