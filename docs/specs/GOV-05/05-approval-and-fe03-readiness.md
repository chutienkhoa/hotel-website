# GOV-05 — Cổng duyệt, quyết định, sửa đổi cần thiết và độ sẵn sàng FE-03

**Ngày:** 2026-11-27 · **Kết luận:** **GATE 1 ACCEPTED** (Product Owner, 2026-11-27, [bản chấp nhận](07-gate-1-acceptance-record.md)). GOV-05 **vẫn mở** cho cổng 2–6. FE-03 được cho phép triển khai theo cùng chỉ thị ([`docs/specs/FE-03/`](../FE-03/01-business-spec.md)).

> Mục 1–4, 6 dưới đây giữ nội dung hồ sơ trước khi duyệt và thêm cột hoặc dòng trạng thái sau duyệt. Đối chiếu mockup (01–03) không làm lại.

**Chính sách đã duyệt** (chỉ thị PO "Mandatory Mockup Fidelity Policy"): 12 mockup `-approved` là chuẩn hình thức có thẩm quyền (M09 là bản nháp; chỉ thị "Approved Mockups Only"); độ trung thực là tiêu chí nghiệm thu bắt buộc của mọi task UI; đối chiếu nghiệp vụ và duyệt màn hình **vẫn áp dụng**. Quy trình đã đưa vào [quy tắc frontend](../../coding-rules/frontend.md#độ-trung-thực-với-mockup-bắt-buộc), [implementation plan mục 7](../../development/issue-30-implementation-plan.md#7-task-website-hotel-website), [chiến lược kiểm thử](../../testing/test-strategy.md) và [designs/README](../../designs/README.md).

Đặc tả Cổng 1 và phiếu duyệt: [06](06-gate-1-design-specification.md).

## 1. Điều kiện của Cổng 1

| # | Điều kiện | Chủ trì | Trạng thái 2026-11-27 |
| --- | --- | --- | --- |
| 1 | Quyết định ảnh hưởng vỏ: D5-02, D5-04, D5-05, D5-07, D5-08, và U-4…U-8 | PO | **Đạt** (U-1…U-10 được chấp nhận kèm điều kiện) |
| 2 | Duyệt sai khác của vỏ `DV-01`…`DV-16` ([02 mục 9](02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)) | PO | **Đạt** (sai khác tối thiểu của vỏ, khi cần cho quy tắc nghiệp vụ và accessibility) |
| 3 | Chốt U-9 (đặc tả responsive bằng chữ thay ảnh 390 và 768 cho vỏ), nếu không thì làm và duyệt 3 ảnh ([06 mục 12](06-gate-1-design-specification.md#12-hình-ảnh-cần-có-cho-fe-03)) | PO, người thiết kế | **Đạt** (đặc tả chữ; không sinh ảnh) |
| 4 | Chấp nhận sửa đổi FE-03 dựa vào: A1…A4; A5 (ảnh hero theo instance, tên khách sạn, trang About, `/manage-booking`); phần route của A6; phần #1 và #4 của A7. PO cập nhật Issue | PO | **Đạt phần cục bộ** (mục 4). Cập nhật Issue trên GitHub **chờ PO**; văn bản soạn ở [08](08-github-issue-amendments.md) |
| 5 | Ghi bản chấp nhận ([06 mục 14](06-gate-1-design-specification.md#14-danh-sách-duyệt-cổng-1-po-điền)): đây là duyệt màn hình cho phần vỏ | PO | **Đạt** ([07](07-gate-1-acceptance-record.md)) |

**Không cần** mockup desktop mới.

## 2. Mô hình duyệt theo đợt (D5-09, đã chấp nhận)

| Cổng | Task (Issue) | Phạm vi hồ sơ | Hiện trạng |
| --- | --- | --- | --- |
| **1** | FE-03 (#4) | Vỏ, token, chữ, component, trạng thái chung | **Chấp nhận 2026-11-27** ([07](07-gate-1-acceptance-record.md)) |
| 2 | FE-04 (#5) | Trang chủ | **Chấp nhận 2026-11-28** ([09](09-gate-2-acceptance-record.md)) |
| 3 | FE-05 (#6) | Danh mục, chi tiết phòng, Gallery, About, Location, Contact, chính sách | **ACCEPTED** 2026-11-30 ([10](10-gate-3-acceptance-record.md)); không gồm điều kiện production |
| 4 | FE-06 (#7) | Tìm phòng, chọn phòng, báo giá | Hồ sơ sẵn sàng, **chờ PO duyệt** ([FE-06/05](../FE-06/05-tasks-and-readiness.md)) |
| 5 | FE-07 (#8), PAY-F1 (#13) | Đặt phòng và đặt cọc | Chưa chuẩn bị |
| 6 | FE-08 (#9), PAY-F2 (#14) | Manage Booking và hủy | Chưa chuẩn bị |

| ID | Quy tắc (đã chốt, [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md)) |
| --- | --- |
| R-1 | Task UI chỉ bắt đầu khi cổng tương ứng được chấp nhận và có chỉ thị triển khai riêng. FE-07 gồm phần cọc nên cần trọn cổng 5 |
| R-2 | Mọi ô màn hình × trạng thái × viewport của cổng phải được phủ, không ô nào bỏ im lặng: **desktop** bằng mockup chuẩn; **tablet, mobile** bằng đặc tả responsive chữ dẫn xuất từ desktop nơi không có mockup (chính sách mục 5; thay yêu cầu ảnh theo U-9, đã chấp nhận); trạng thái component bằng chữ. Màn hoặc trạng thái **chưa có chuẩn desktop** cần mockup hoặc đặc tả được duyệt, không tự suy diễn |
| R-3 | Bản chấp nhận: cổng, người duyệt, ngày, tệp và SHA-256 của ảnh, commit hoặc SHA-256 của đặc tả, danh sách sai khác được duyệt |
| R-4 | Chuẩn hình thức (đã duyệt) khác duyệt màn hình: một mockup chỉ thành màn hình đã duyệt khi có trong bản chấp nhận, kèm sai khác |
| R-5 | Cổng sau được chuẩn bị song song; thứ tự triển khai theo phụ thuộc Issue |
| R-6 | Đổi thành phần thuộc cổng đã chấp nhận ⇒ duyệt bổ sung |
| R-7 | GOV-05 chỉ đóng khi cả sáu cổng được chấp nhận. FE-09…FE-11 không có cổng; trang xem trước ngoài GOV-05 |

Mỗi task UI còn phải qua **kiểm tra trực quan** sau triển khai (đã duyệt, không phụ thuộc D5-09): tóm tắt chữ, không lưu ảnh chụp. **Cập nhật cùng ngày:** chỉ 12 mockup `-approved` được duyệt, M09 là bản nháp; thiết kế mới cần PO duyệt rõ ([ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md), quyết định 7 và 8).

### Đối chiếu với quy tắc hiện hành

| Quy tắc trước đó | Theo mô hình đã chốt | Đã sửa bởi |
| --- | --- | --- |
| [ADR 012](../../decisions/012-mockup-gate.md): không làm UI khi mockup tương ứng chưa duyệt | "Tương ứng" = hồ sơ cổng; thêm đặc tả chữ là hình thức hợp lệ | A1 |
| [mockup-requirements](../../designs/mockup-requirements-issue-30.md): ảnh theo viewport | Desktop là mockup chuẩn; tablet, mobile theo U-9; thêm vỏ, About | A2 |
| [designs/README](../../designs/README.md): trạng thái trong tên tệp | Thêm bản chấp nhận | A3 |
| [Implementation plan](../../development/issue-30-implementation-plan.md): FE-03 sau GOV-05 | FE-03 sau Cổng 1 | A4 |
| Issue #1: mọi màn hình có ảnh đã duyệt | Đóng khi đủ sáu cổng | A7 |
| Issue #4: phụ thuộc GOV-05 | Phụ thuộc Cổng 1; thêm tiêu chí trực quan | A7 |
| Issue #5…#9, #13, #14 | Chờ cổng tương ứng; thêm tiêu chí trực quan | A7 |
| Definition of Ready, CLAUDE.md, workflow: mockup duyệt trước UI | Phù hợp | — |

## 3. Quyết định và ảnh hưởng của chính sách

D5-01…D5-09 được nêu là đề xuất "có hiệu lực khi chủ repo cho phép". Chỉ thị PO 2026-11-27 (Gate 1 Final Acceptance) cho phép D5-02…D5-09 (U-1) kèm điều kiện; sai khác trang `DV-20`…`DV-40` **không** được duyệt theo đó và chờ cổng 2–6.

| ID | Nội dung đề xuất | Ảnh hưởng của chính sách | Trạng thái |
| --- | --- | --- | --- |
| D5-01 | Mockup là tham chiếu hình thức; áp điều chỉnh; không coi là đã duyệt | Chính sách chốt mạnh hơn: mockup là **chuẩn có thẩm quyền**; duyệt màn hình vẫn riêng; điều chỉnh đáng kể phải xin duyệt | Chuẩn hình thức **đã duyệt**; điều chỉnh vỏ `DV-01`…`DV-16` **đã duyệt**; điều chỉnh trang chờ cổng 2–6 |
| D5-02 | Ảnh hero tĩnh theo khách sạn; ảnh phòng và Gallery từ PMS | Không có nguồn ảnh thì không tái hiện được banner | **Chấp nhận** (U-1; `DV-16`). Phần nguồn Gallery đã được thay 2026-11-28 ([ADR 020](../../decisions/020-hotel-gallery-from-instance-config.md)) |
| D5-03 | Bỏ tính năng không hỗ trợ | Không được bỏ cả khối nếu có điều chỉnh giữ thiết kế; điều chỉnh nhỏ nhất ở sổ `DV` | **Chấp nhận nguyên tắc** (U-1); từng sai khác trang chờ cổng của trang |
| D5-04 | Ngừng danh sách đặt phòng; `/manage-booking`; giữ BE-19, BE-20 | M06, M09 vẫn là chuẩn hình thức cho thành phần | **Chấp nhận** (U-1) |
| D5-05 | Menu có "Đặt phòng của tôi", giữ "Đặt phòng", footer có chính sách | Các mockup mâu thuẫn nhau về mục này | **Chấp nhận** (U-4: thêm My Booking, giữ Book Now) |
| D5-06 | Giữ About, Location; FE-05. About không có trong Issue #6 và client-specs 3.1 | Phù hợp yêu cầu giữ cấu trúc điều hướng | **Chấp nhận** (U-1); A5 đã áp dụng, nội dung trang thuộc cổng 3 |
| D5-07 | Nhận diện bằng chữ tên khách sạn | Bỏ biểu tượng cọ là sai khác đáng kể; đề xuất giữ biểu tượng làm trang trí | **Chấp nhận** (U-8: giữ biểu tượng cọ làm trang trí template) |
| D5-08 | Giữ Modern Tropical; chuẩn hóa token, tương phản; đánh giá Playfair Display, Be Vietnam Pro | Token phải trích từ mockup. Đã đánh giá: hai phông **không khớp**; xấp xỉ gần nhất Newsreader và Reddit Sans | **Chấp nhận** token và phông xấp xỉ |
| D5-09 | Duyệt theo đợt | R-2, R-4 đã chỉnh theo chính sách | **Chấp nhận** (ADR 019) |

### Quyết định U-1…U-10 (đã chốt 2026-11-27)

| ID | Câu hỏi | Quyết định của PO |
| --- | --- | --- |
| U-1 | Cho phép D5-02…D5-09? | **Cho phép**; mockup vẫn là chuẩn hình thức; giữ bố cục và nhận diện; duyệt theo đợt |
| U-2 | Chấp nhận A1…A7 và cập nhật Issue? | **Chấp nhận** phần cần cho Cổng 1 và FE-03; sửa đổi Issue soạn cục bộ, không sửa GitHub; phần của cổng sau đi cùng cổng |
| U-3 | Ngưỡng đánh giá "sai khác đáng kể" | Ngưỡng là **dấu hiệu để xem xét**, không phải yêu cầu khớp từng điểm ảnh |
| U-4 | "My Booking" trên menu | **Thêm "My Booking", giữ "Book Now"** |
| U-5 | Nguồn phông | **Đóng gói tệp phông có giấy phép trong repo** (`next/font/local`) |
| U-6 | `bookingEnabled = false` | **Dùng hành động liên hệ được hỗ trợ** |
| U-7 | Favicon | Biểu tượng cọ của template (theo đề xuất, cùng U-8) |
| U-8 | Lockup | **Giữ biểu tượng cọ làm trang trí template**; tên khách sạn bằng chữ |
| U-9 | Ảnh 390 và 768 cho vỏ | **Đặc tả responsive bằng chữ thay ảnh**; không sinh ảnh mới cho Cổng 1 |
| U-10 | Cắt ảnh mockup làm ảnh thử | **Được, chỉ cục bộ**, theo giới hạn quyền ảnh |

Điều kiện chung kèm theo: giữ bố cục và nhận diện hiện có; dùng token đã trích và phông khớp nhất; chấp nhận chỉnh accessibility cần thiết; giữ kiểu header của từng mockup gốc.

Câu hỏi cũ "một header đặc cho mọi trang" không còn: chính sách yêu cầu giữ hình thức header, nên giữ biến thể theo từng màn.

## 4. Sửa đổi cần thiết

**Đã áp dụng** theo chỉ thị chính sách trung thực: mục quy trình trong quy tắc frontend, implementation plan mục 7, chiến lược kiểm thử, designs/README.

**Áp dụng 2026-11-27** (Gate 1 Final Acceptance), nội dung bên dưới giữ nguyên văn bản thảo để truy nguồn:

| Mã | Áp dụng | Nơi |
| --- | --- | --- |
| A1 | Đã áp dụng | [ADR 019](../../decisions/019-website-visual-baseline-and-staged-mockup-gates.md); dẫn chiếu ở ADR 012 |
| A2 | Đã áp dụng | [mockup-requirements](../../designs/mockup-requirements-issue-30.md) |
| A3 | Đã áp dụng | [designs/README](../../designs/README.md) |
| A4 | Đã áp dụng | [implementation plan](../../development/issue-30-implementation-plan.md) |
| A5 | Đã áp dụng cho ảnh hero theo instance, logo và favicon, About, `/manage-booking`, trang riêng. **Giữ chờ** nguồn tiện nghi và gallery cấp khách sạn (`DV-23`, `DV-24`, cổng 2) | [client-specs](../client-specs.md) |
| A6 | Đã áp dụng | [client-architecture](../../coding-rules/client-architecture.md), [ca nghiệm thu](../../requirements/acceptance-criteria.md) |
| A7 | Soạn văn bản; **PO sửa Issue**, Claude không sửa GitHub | [08](08-github-issue-amendments.md) |

### A1 — ADR mới, sửa một phần ADR 012

> **ADR 019 — Chuẩn hình thức và duyệt mockup website theo sáu cổng.** *Trạng thái:* Đề xuất (phần chuẩn hình thức đã được PO chỉ thị 2026-11-27). *Quyết định:* mockup hiện có là chuẩn hình thức; độ trung thực là tiêu chí nghiệm thu; website công khai được duyệt theo sáu cổng (R-1…R-7). "Mockup tương ứng" của một task là hồ sơ cổng, gồm ảnh và đặc tả chữ phủ đủ ô bắt buộc. *Hệ quả:* GOV-05 mở tới khi đủ sáu cổng; PMS Admin (GOV-06) không đổi.

### A2 — `docs/designs/mockup-requirements-issue-30.md` mục 1

Thêm cột "Cổng" ([04 mục 5](04-screen-coverage-and-responsive-requirements.md#5-phân-bổ-theo-cổng-duyệt)); hàng "Vỏ website và nền component" (cổng 1), "Giới thiệu" và trang chính sách (cổng 3); quy tắc R-2; tách Contact và Location.

### A3 — `docs/designs/README.md`

Thêm: "Phê duyệt màn hình chỉ có hiệu lực qua bản chấp nhận (người, ngày, SHA-256, đặc tả, sai khác). Tên tệp `-approved` không tự là phê duyệt."

### A4 — Implementation plan

GOV-05: Acceptance là "sáu cổng được chấp nhận"; "FE-0x sau cổng tương ứng".

### A5 — `docs/specs/client-specs.md` (đặc tả nghiệp vụ đã duyệt, PO phải chấp nhận)

| Mục | Sửa đề xuất |
| --- | --- |
| 1.1 nguyên tắc 3 | "Ảnh hero cấp khách sạn là tài sản tĩnh của từng instance, quản lý khi triển khai, không qua REST" |
| 3.1 mục 1 | "Homepage: tên và tagline, ảnh hero theo instance (tùy chọn), giới thiệu, điểm nổi bật, CTA tìm phòng, room highlights, ảnh từ loại phòng công bố, vị trí/liên hệ" (bỏ logo, tiện nghi và gallery cấp khách sạn) |
| 3.1 mục 6, 7 | Manage Booking ở `/manage-booking`; Gallery (ảnh loại phòng), About, Location, Contact là trang riêng |
| 3.2 | "Mockup là chuẩn hình thức; ảnh hero ngoài mã template, theo quy tắc quyền ảnh" |
| 3.3 General | "Logo và favicon cấu hình từ PMS không thuộc V2A (BE-08); tên khách sạn từ PMS" |

### A6 — Tài liệu kỹ thuật

[`acceptance-criteria`](../../requirements/acceptance-criteria.md) WEB-01 bỏ "logo và favicon". [`client-architecture`](../../coding-rules/client-architecture.md): thêm route `about`, `location`, `contact`, `privacy`, `terms`, `cancellation-policy`, `manage-booking`; bỏ "logo/favicon" ở bảng hợp đồng.

### A7 — GitHub Issues (PO sửa; Claude không sửa)

| Issue | Thay đổi đề xuất |
| --- | --- |
| #4…#9, #13, #14 | Thêm tiêu chí: "Khớp sát mockup được duyệt, đã kiểm trên website chạy thật và ghi tóm tắt chữ; sai khác đáng kể phải được duyệt" |
| #1 | Acceptance: sáu cổng được chấp nhận theo ADR 019 |
| #4 | Dependency thành "Cổng 1 của GOV-05"; tiêu chí AC-F3-01…12 |
| #5 | Chờ Cổng 2; bỏ "favicon và logo từ branding" |
| #6 | (Cổng 3 đã chấp nhận 2026-11-30); thêm About; Location và Contact là hai trang; bỏ "giá tham khảo" khi hợp đồng chưa có giá |
| #7 | (Cổng 4 đã chấp nhận 2026-12-01) |
| #8, #13 | Chờ Cổng 5; #13 dùng tên `deposit`, bỏ chính sách cọc ở trang chính sách |
| #9, #14 | Chờ Cổng 6; `/manage-booking`; #14 dùng `detail.deposit` |

## 5. Yêu cầu hoãn sang cổng 2–6

| Cổng | Màn hình và trạng thái phải phủ | Mockup chuẩn | Chưa có chuẩn desktop | Sai khác |
| --- | --- | --- | --- | --- |
| 2 | Trang chủ; nội dung trống, chưa xuất bản; đặt phòng đóng | M01 | trạng thái | `DV-20`…`DV-25` |
| 3 | Danh mục; chi tiết (đủ, một ảnh, 404); Gallery; About; Location; Contact; chính sách | M03, M10…M13; M02 cho hàng phòng | **danh mục**, một ảnh, chính sách | `DV-27`, `DV-29`, `DV-30`, `DV-37`…`DV-40` |
| 4 | Tìm phòng: loading, kết quả, Sold Out, lỗi; số lượng, giỏ; quy tắc; báo giá; bộ chọn ngày, khách | M02, M03 | loading, Sold Out, lỗi, bộ chọn | `DV-26`…`DV-28` |
| 5 | Guest Info (lỗi); Review; kết quả Instant, Request, chưa rõ; đối soát; hết hạn báo giá; cọc; giữ dữ liệu khi đổi ngôn ngữ | M04, M05 | **Review, Instant, chưa rõ**, cọc | `DV-31`, `DV-32` |
| 6 | Tra cứu và thông báo trung tính; liên kết; 8 trạng thái; hủy; cọc | M07, M08, M06 (thành phần); M09 là nháp, không dùng | **chi tiết**, hủy, liên kết, cọc | `DV-33`…`DV-36` |

Trách nhiệm kỹ thuật hoãn từ FE-02 không đổi ([FE-02/06 mục 4](../FE-02/06-reconciliation-and-open-questions.md#4-giới-hạn-đã-biết-và-việc-hoãn)).

## 6. Độ sẵn sàng FE-03

**SẴN SÀNG, đã được cho phép (2026-11-27).** Theo ADR 019, FE-03 phụ thuộc Cổng 1 (không phải toàn bộ GOV-05). Điều kiện 1…5 ở mục 1 đạt và PO đã chỉ thị triển khai. Bảng dưới là hiện trạng **trước** khi triển khai; kết quả sau triển khai ở [FE-03/05](../FE-03/05-tasks-and-readiness.md).

| Kiểm | Hiện trạng |
| --- | --- |
| FE-01 | Đã nghiệm thu, đã commit |
| FE-02 (vỏ đọc `site-config` qua adapter) | Đã nghiệm thu, **chưa commit**; nên commit trước FE-03 (chủ repo quyết) |
| Lucide | Trước FE-03 đề xuất 1.82.0. FE-03 cài **1.81.0** theo phép của PO ([FE-03/02](../FE-03/02-technical-design.md#5-phụ-thuộc)) |
| Phông | Newsreader, Reddit Sans đã kiểm với `next/font/google`; `next/font/local` chưa chạy thử |
| Ảnh chụp bằng chứng | Thư mục `docs/designs/screenshots/` còn trống; công cụ so sánh chưa viết (thuộc FE-03) |
| OPS-2 | Mỗi lượt render vỏ gọi PMS; giới hạn theo địa chỉ khách vẫn chặn phát hành |

## 7. Tiêu chí Issue `hotel-website#1` (hiện trạng)

| Tiêu chí | Hiện trạng |
| --- | --- |
| Mỗi màn hình trong danh sách có mockup | Chưa đạt: 8/63 ô có ảnh |
| Mỗi mockup ghi "đã duyệt" | Chưa đạt: chuẩn hình thức đã chỉ thị, chưa có bản chấp nhận màn hình |
| Nguồn và quyền ảnh được ghi | Chưa đạt |
| Dữ liệu giả | Đạt một phần: liên hệ khách sạn trong ảnh chưa xác nhận là giả |

## 8. Câu hỏi mở của cổng sau và giới hạn

| Mục | Nội dung |
| --- | --- |
| Cổng 5 | Hợp đồng đòi `acceptedDepositPolicyRevision` cả ở Request dù không thu cọc |
| Cổng 3 | PMS mới có tiện nghi `WIFI`, `AIR_CONDITIONING` |
| Quyền ảnh | Chưa rõ nguồn và quyền của ảnh trong mockup |
| Đo từ ảnh | Giả định co về 1440 chỉ khớp một phần; phông là xấp xỉ; icon chưa so trực quan; bóng không đo được ([03 mục 1](03-design-system-baseline.md#1-cách-đo-và-độ-không-chắc)) |
| Giới hạn | Không triển khai UI, chưa chụp màn hình website nào |
