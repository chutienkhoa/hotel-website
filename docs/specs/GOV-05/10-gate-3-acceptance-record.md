# GOV-05 — Bản chấp nhận Cổng 3

**Cổng:** 3 (danh mục, chi tiết phòng, Thư viện ảnh, Giới thiệu, Vị trí, Liên hệ, ba trang chính sách; task FE-05, `hotel-website#6`) · **Người duyệt:** Product Owner (chủ repo) · **Kết quả: ACCEPTED** (2026-11-30) · **Người ghi:** Claude Code, theo chỉ thị "FE-05 Closure & FE-06 M0 Refinement" và "FE-05 Closure & FE-06 Final M0 Decisions"
**Hiệu lực:** Cổng 3 và **nghiệm thu giao diện** của 9 trang. **Không phải** xác nhận sẵn sàng production (mục 4). Cổng 4–6 chưa được chấp nhận; GOV-05 vẫn mở.

Bản ghi lập **sau** khi các trang đã triển khai theo chỉ thị từng phần của PO, không phải trước như R-1 của ADR 019. Đây không phải chữ ký trên GitHub: bằng chứng là chỉ thị của PO trong phiên làm việc. Bản ghi chưa commit; Issue chưa được cập nhật.

## 1. Chỉ thị (nguyên văn)

| Ngày | Nguồn | Trích |
| --- | --- | --- |
| 2026-11-30 | "FE-05 – Privacy Policy, Terms and Conditions & Cancellation Policy" | "PO xác nhận kết thúc các task UI bổ sung trước đó. Tiếp tục triển khai nhóm task cuối cùng của FE-05." |
| 2026-11-30 | "FE-05 Final Acceptance & FE-06 M0" | "PO đã kiểm tra trực tiếp trên localhost và chấp nhận cả ba trang Privacy Policy, Terms and Conditions và Cancellation Policy." |
| 2026-11-30 | "FE-05 Closure & FE-06 M0 Refinement" | "Đề xuất ghi nhận Gallery và Contact đã được PO nghiệm thu giao diện theo các xác nhận trước đó." · "Hoàn thiện bản chấp nhận Design Gate 3, phân biệt rõ nghiệm thu UI và các điều kiện production còn thiếu." |
| 2026-11-30 | "FE-05 Closure & FE-06 Final M0 Decisions" | "Gallery và Contact: PO ACCEPTED về giao diện." · "Design Gate 3: ACCEPTED." · "Giữ nguyên các điều kiện production còn thiếu trong backlog." · "Không cần review hoặc kiểm thử lại FE-05." · "Không thay đổi Staging." |

Nghiệm thu Rooms, Giới thiệu, Vị trí và chuẩn banner đã ghi trong tài liệu ở thời điểm đó (cột "Căn cứ" dưới đây).

## 2. Nghiệm thu giao diện

| Trang | Kết quả | Ngày | Căn cứ |
| --- | --- | --- | --- |
| Điều hướng chung | chấp nhận | 2026-11-29 | [lộ trình mục 19](../frontend/01-implementation-roadmap.md#19-nghiệm-thu-ui-01ui-03-nhóm-rooms-của-fe-05-2026-11-29) |
| `/rooms`, `/rooms/{slug}` | PO nghiệm thu | 2026-11-29 | [FE-05/05 mục 8](../FE-05/05-tasks-and-readiness.md#8-nghiệm-thu-rooms-nhóm-gallery-2026-11-29) |
| Chuẩn banner ảnh | PO nghiệm thu | 2026-11-30 | [ADR 027](../../decisions/027-photo-banner-standard.md) |
| `/gallery` | **PO ACCEPTED** (giao diện) | 2026-11-30 | chỉ thị Final M0 Decisions |
| `/about` | PO nghiệm thu | 2026-11-30 | [lộ trình mục 23](../frontend/01-implementation-roadmap.md#23-trang-giới-thiệu-của-fe-05-và-about-management-2026-11-30) |
| `/location` | PO nghiệm thu | 2026-11-30 | [FE-05/05 mục 14](../FE-05/05-tasks-and-readiness.md#14-nghiệm-thu-vị-trí-và-đồng-bộ-staging-2026-11-30) |
| `/contact` | **PO ACCEPTED** (giao diện) | 2026-11-30 | chỉ thị Final M0 Decisions |
| `/privacy`, `/terms`, `/cancellation-policy` | PO nghiệm thu | 2026-11-30 | chỉ thị Final Acceptance |

## 3. Sai khác được chấp nhận

Được chấp nhận **cùng với kết quả đã triển khai** của từng trang, không phải ký riêng từng dòng.

| Sai khác | Nội dung hiện hành |
| --- | --- |
| Phông, banner, header | [ADR 021](../../decisions/021-single-menu-font.md), [022](../../decisions/022-homepage-banner-header-and-overlay.md), [027](../../decisions/027-photo-banner-standard.md) |
| V5-01, 02, 04, 05 (danh mục, chi tiết) | lưới thẻ thay hàng ngang M02, không giá; thông tin phòng từ `V100` ([FE-05/05 mục 6, 7](../FE-05/05-tasks-and-readiness.md#6-nhóm-rooms-2026-11-29)) |
| V5-03 | thanh tìm phòng và "Check Your Stay" vô hiệu — **tạm thời tới FE-06** |
| V5-06 | thư viện và danh mục ảnh từ PMS ([ADR 026](../../decisions/026-pms-managed-hotel-gallery.md)) |
| V5-07 (thay) | [ADR 028](../../decisions/028-pms-managed-about-page.md) và khác biệt ở [FE-05/04 mục 10](../FE-05/04-test-plan.md#10-kết-quả-trang-giới-thiệu-2026-11-30) |
| V5-08 (thay) | [ADR 029](../../decisions/029-pms-managed-location-page.md) |
| V5-09 (thay) | [ADR 030](../../decisions/030-pms-managed-contact-page.md) |
| V5-10 | [ADR 031](../../decisions/031-policy-pages.md) |
| V5-11, 12 | chuỗi trung tính; trạng thái và responsive theo đặc tả chữ |
| V5-13 | không thêm lớp tối; chỗ chưa đạt tương phản chuyển FE-10, **không ghi là đạt** |

## 4. Điều kiện production còn thiếu (ngoài nghiệm thu giao diện)

| Phạm vi | Còn thiếu | Chủ |
| --- | --- | --- |
| Mọi trang | giới hạn tần suất theo khách (B-4, **chặn phát hành**) | FE-09, FE-11 |
| Mọi trang | tương phản, trình đọc màn hình, Firefox, thiết bị thật (F10-01…10); một lượt regression đầy đủ (F10-12) | FE-10 |
| Mọi trang | dữ liệu, ảnh instance và quyền dùng ảnh của khách sạn thật (B-6, B-8) | PO, FE-11 |
| Liên hệ | giờ lễ tân chưa nhập; **chưa gửi thư thật** (F10-11); cấu hình mail production (F11-CON-2) | PO, FE-10, FE-11 |
| Vị trí | địa chỉ và `mapUrl` thật (F11-LOC-5); quyền riêng tư của bản đồ nhúng (F9-MAP-2) | PO, FE-09 |
| Chính sách | văn bản chính thức VI, EN; Staging giữ trống tới khi có (F11-POL-1) | PO, khách sạn |
| Đặt phòng | đóng trên môi trường phát hành khi FE-07 chưa xong (F11-STG-1) | PO |

## 5. Định danh tệp

| Mockup (`docs/designs/mockups/PMS-0034-…`, không đổi) | SHA-256 |
| --- | --- |
| M02 `room-search-approved.png` (Cổng 3 chỉ lấy hàng phòng, banner; màn tìm phòng thuộc Cổng 4) | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` |
| M03 `room-detail-approved.png` | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` |
| M10 `gallery-approved.png` | `e3cb54fff7f6a053b4eb1b4cf461a06e8774c4704f871b15beee605cdd6d697e` |
| M11 `about-approved.png` | `4f2a4aee3bb78cfa045ebe2a2486c425384f11a1f2543ff07016a7577034b2bf` |
| M12 `location-approved.png` | `c56b27e0d62029aa6bdbc4d97848d64d2c02bfa7f88ee26f6144bd64cd7d78bd` |
| M13 `contact-approved.png` | `3f54d57f3253dc397e1f78a46a31fb745f6ae46508755497a118f846b252bbb2` |

| Đặc tả tại commit `abcda33` | SHA-256 |
| --- | --- |
| `docs/specs/FE-05/01-business-spec.md` | `9403b9b42a86de91cb52fdd32f4eb5083506f5973a9bda465f20a49910a08a3c` |
| `docs/specs/FE-05/04-test-plan.md` | `5b25832d95cef143671951095087bcc0fef541e27498a9a952c8731097220f09` |
| `docs/specs/FE-05/06-reconciliation-and-open-questions.md` | `1760701eaf0db5e8d10fff0417624f151492459305167fc612a4bad817606a2d` |

Mã SHA-256 của mockup đã tính lại ngày 2026-11-30 và trùng [FE-05/05 mục 4](../FE-05/05-tasks-and-readiness.md#4-hồ-sơ-design-gate-3). PO chưa xem riêng bản băm của đặc tả.
