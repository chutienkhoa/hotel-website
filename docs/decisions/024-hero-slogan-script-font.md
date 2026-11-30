# ADR 024 — Phông viết tay cho Hero Slogan

**Trạng thái** — **Đã chốt**: Product Owner nghiệm thu UI-01 ngày 2026-11-29 (phương án A của ML-D2, ML-D3). **Sửa đổi một phần** [ADR 021](021-single-menu-font.md).

> **Sửa đổi 2026-11-29 ([ADR 027](027-photo-banner-standard.md)):** phông viết tay áp cho toàn bộ chữ giới thiệu trên banner ảnh của mọi trang, không còn chỉ cho Slogan (thay quyết định 2).

## Quyết định

1. Chữ Slogan trên banner trang chủ dùng **Oooh Baby** (OFL, đủ dấu tiếng Việt), đóng gói cục bộ, khai bằng token `--ds-font-script`.
2. Đây là ngoại lệ duy nhất: mọi chữ khác vẫn theo một phông Reddit Sans của ADR 021.
3. Vị trí khối chữ banner giữ [ADR 022](022-homepage-banner-header-and-overlay.md); Eyebrow thấp hơn mockup một khoảng đã ghi ở [UI-01-02/06 ML-C13](../specs/UI-01-02/06-reconciliation-and-open-questions.md#1-đối-chiếu).
