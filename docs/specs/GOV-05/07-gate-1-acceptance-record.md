# GOV-05 — Bản chấp nhận Cổng 1

**Cổng:** 1 (vỏ website, token, chữ, component, trạng thái chung; task FE-03, `hotel-website#4`) · **Người duyệt:** Product Owner (chủ repo) · **Ngày:** 2026-11-27 · **Người ghi:** Claude Code
**Hiệu lực:** Cổng 1 được chấp nhận và FE-03 được phép triển khai, **kèm thu hẹp ở mục 5** do các chỉ thị sau trong cùng ngày. Cổng 2–6 chưa được chấp nhận; GOV-05 vẫn mở.

Bản ghi này không phải chữ ký trên GitHub: bằng chứng là chỉ thị của Product Owner trong phiên làm việc, trích ở mục 1. Issue GitHub chưa được cập nhật ([văn bản soạn sẵn](08-github-issue-amendments.md)).

## 1. Chỉ thị chấp nhận (nguyên văn)

> I explicitly authorize the latest U-1 through U-10 decisions and FE-03 implementation according to the latest instruction.
> - Use the existing 13 mockups as the authoritative visual baseline.
> - No additional mockup images are required for Gate 1.
> - Accept written responsive specifications for mobile and tablet.
> - Preserve the original header styles.
> - Use Newsreader and Reddit Sans with locally bundled fonts.
> - Keep the palm mark as decorative branding and favicon.
> - Accept the necessary shared-shell business and accessibility corrections.
> - Finalize ADR 019 and the required local governance amendments.
> - Complete Gate 1 acceptance and proceed directly to FE-03 implementation.
> - Capture actual Playwright screenshots and compare them against the original mockups.
>
> Do not request another routine approval round. Ask only if a genuine implementation blocker exists. Do not commit, push, modify GitHub issues or begin FE-04.

Câu "13 mockups" và yêu cầu ảnh chụp đã được các chỉ thị sau thay (mục 5).

## 2. Phạm vi được chấp nhận

| Nội dung | Tham chiếu |
| --- | --- |
| Quyết định U-1…U-10; D5-02…D5-09 | [05 mục 3](05-approval-and-fe03-readiness.md#3-quyết-định-và-ảnh-hưởng-của-chính-sách) |
| Sai khác của vỏ `DV-01`…`DV-16` | [02 mục 9.1](02-business-and-contract-reconciliation.md#91-vỏ-cổng-1) |
| Token, phông Newsreader và Reddit Sans đóng gói cục bộ, kích thước, header theo từng màn | [06 mục 4–8](06-gate-1-design-specification.md#4-token-màu) |
| Đặc tả responsive bằng chữ thay ảnh tablet, mobile | [06 mục 11](06-gate-1-design-specification.md#11-responsive-thích-ứng-từ-desktop-không-thiết-kế-mới) |
| Tiêu chí AC-F3-01…12 | [06 mục 13](06-gate-1-design-specification.md#13-tiêu-chí-nghiệm-thu-fe-03-đã-chấp-nhận-bổ-sung-issue-4) |
| Sửa đổi quản trị cục bộ (ADR 019 và các tài liệu liên quan) | [05 mục 4](05-approval-and-fe03-readiness.md#4-sửa-đổi-cần-thiết) |

`DV-20`…`DV-40` **không** thuộc cổng này.

## 3. Định danh tệp

**Đặc tả Cổng 1** lúc lập bản ghi, trước các sửa đổi bổ sung: `06-gate-1-design-specification.md`, SHA-256 `48eb6fdfb936bb80322f13aaa77943b5decb99cd93fe7cfc1c34872912fa607c`. Sổ sai khác `02-business-and-contract-reconciliation.md`: `abb70929657990b59af533023dc92b594722231319a84c7b6355d34d1fef3a47`. Chưa có commit chứa hai tệp này.

**Mockup** (`docs/designs/mockups/`, tiền tố `PMS-0034-`), kiểm lại khi triển khai FE-03: không đổi.

| Mã | Tệp | SHA-256 |
| --- | --- | --- |
| M01 | `homepage-approved.png` | `f5bfa7a63575e304c86a3f8c3ee0230b49d17c72b74fde9fe45589a76eab8f36` |
| M02 | `room-search-approved.png` | `6398465246cedc91f786ac508925a275fa3d25e59a2f36c1f39bf23dbed5c842` |
| M03 | `room-detail-approved.png` | `7e8583492956fd86c0ddf89b82b8b12ce040f64f21ad6944c88cfc619de5645f` |
| M04 | `booking-information-approved.png` | `a9c7b305c46727e396c80afbd6e41115ea88360f4af7b1fc0d515067a8b9d5ba` |
| M05 | `booking-confirmation-approved.png` | `2f5f835d058563d989d0581fd1e1dc27a0895399c60005457f97f1fd341ad6dc` |
| M06 | `booking-status-approved.png` | `0c7c69eae63fbe47ab7b83b35cacace705b4b5572c0dda9b7d701532ed31473d` |
| M07 | `my-booking-lookup-approved.png` | `651f5cf614e2c4e4bc835384a643f37e4dfaad92390fe0280b38b0787e1fc5b8` |
| M08 | `my-booking-empty-state-approved.png` | `8091b98e681aebab740788f17d2a24a02524e0e283e2a9c6b20c53c1d3fc0514` |
| M10 | `gallery-approved.png` | `e3cb54fff7f6a053b4eb1b4cf461a06e8774c4704f871b15beee605cdd6d697e` |
| M11 | `about-approved.png` | `4f2a4aee3bb78cfa045ebe2a2486c425384f11a1f2543ff07016a7577034b2bf` |
| M12 | `location-approved.png` | `c56b27e0d62029aa6bdbc4d97848d64d2c02bfa7f88ee26f6144bd64cd7d78bd` |
| M13 | `contact-approved.png` | `3f54d57f3253dc397e1f78a46a31fb745f6ae46508755497a118f846b252bbb2` |

M09 (`my-booking-detail-draft.png`, `4f96f27f29632982210b42e1c4251d16dd54155398555c871c6aaf9dd245618f`) là bản nháp, không thuộc chuẩn (mục 5).

## 4. Phụ thuộc

Chỉ thị "FE-03 — Resume as Sole Implementation Owner" (2026-11-27) cho phép `lucide-react` **1.81.0** với điều kiện giấy phép, tương thích, tuổi phát hành và kiểm bảo mật đạt; không nâng lên 1.82.0 chỉ để khớp đề xuất cũ. Kết quả kiểm: [FE-03/02 mục 5](../FE-03/02-technical-design.md#5-phụ-thuộc).

## 5. Thu hẹp bởi chỉ thị sau (cùng ngày)

| Chỉ thị | Thay đổi |
| --- | --- |
| "Screenshot and evidence retention policy" | Ảnh chụp chỉ dùng tạm, xóa sau khi kiểm; không lưu trong repo; tóm tắt chữ là đủ |
| "Mandatory Product Owner Decision — Approved Mockups Only" | Chỉ mockup `*-approved.png` được phép; bản nháp không dùng; không tự duyệt hay tự thiết kế; màn thiếu mockup phải xin duyệt |
| "FE-03 — Final Product Owner Instruction: Approved Design Fidelity & Screenshot Policy" | Đúng 12 tệp được nêu đích danh; thích ứng responsive và điều chỉnh nghiệp vụ, accessibility **cụ thể** đã duyệt vẫn hiệu lực; **chấp nhận chung FE-03 hay GOV-05 không phải phê duyệt thiết kế mới** |

Hệ quả: thiết kế không có mockup và không thuộc điều chỉnh cụ thể đã duyệt (gồm một phần mục "BỔ SUNG" ở [06 mục 10](06-gate-1-design-specification.md#10-component)) **chưa được duyệt**; danh sách ở [FE-03/06 mục 2](../FE-03/06-reconciliation-and-open-questions.md#2-thiết-kế-chờ-po-duyệt).

## 6. Quyết định của PO ngày 2026-11-28 (FE-03 Closeout)

Nguồn: chỉ thị của PO trong phiên làm việc; không phải chữ ký trên GitHub. Không đổi phạm vi cổng 2–6 và không sửa mockup.

| Mục | Quyết định |
| --- | --- |
| V-01 | Đảm bảo độ tương phản theo từng banner khi dựng trang tương ứng |
| V-02 | Chỉnh giãn chữ theo mockup từng trang |
| V-03 | Chấp nhận kích thước chuẩn hóa của component dùng chung |
| V-04 | Chấp nhận footer không gạch chân mục đang chọn |
| V-05 | Chấp nhận chữ nhỏ màu kem |
| V-06…V-09 | Hoãn sang task dựng trang tương ứng |
| V-10 | Bỏ `headerWash` ở trang chủ để sát M01; giữ tương phản bằng giải pháp cục bộ, không đổi đáng kể ảnh nền |
| V-11 | Dời khung ảnh hero trên mobile sang phải để giữ biệt thự; không ảnh hưởng khả năng đọc tiêu đề |
| P-04, P-05 | Chấp nhận phương án hiện tại |
| P-01, P-02, P-03, P-06, P-07 | Chuẩn bị trên localhost để PO nghiệm thu trực quan; **chưa được nghiệm thu** |
| Ảnh template | Tối ưu 48 ảnh (ưu tiên WebP chất lượng cao), không đổi bố cục, tỉ lệ, nội dung; không upscale |
| Chỉ dẫn agent | `AGENTS.md` và skill `build-template`: mockup đã duyệt là chuẩn duy nhất, không tự thiết kế lại, không lưu ảnh kiểm tra vào repo, giữ mockup gốc và ảnh production |

Cách thực hiện: [FE-03/06](../FE-03/06-reconciliation-and-open-questions.md).

## 7. Điều chỉnh V-10 sau khi PO xem giao diện (2026-11-28)

PO **không chấp nhận** hiệu ứng phát sáng quanh chữ trên header và chỉ thị: bỏ mọi viền sáng, `text-shadow` và quầng sáng sau nút ngôn ngữ, nút menu; ưu tiên header trong suốt, chữ sắc nét; nếu cần tương phản thì dùng gradient nền nhẹ, tự nhiên; giữ phông, màu, kích thước, khoảng cách, bố cục. Kết quả: [FE-03/04 mục 9](../FE-03/04-test-plan.md#9-v-10-điều-chỉnh-header-2026-11-28), **chờ PO xem**.

