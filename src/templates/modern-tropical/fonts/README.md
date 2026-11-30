# Phông của Modern Tropical (đóng gói cục bộ, U-5)

Giấy phép SIL Open Font License 1.1: [Newsreader](OFL-newsreader.txt), [Reddit Sans](OFL-redditsans.txt). Tệp do Google Fonts phát hành,
tải ngày 2026-11-27, không chỉnh sửa. Newsreader là bản tĩnh ở `opsz` 36, trọng lượng 500. Reddit Sans là bản biến thiên 400–700.
`unicode-range` của từng tệp khai báo trong [`../fonts.ts`](../fonts.ts).

**Từ 2026-11-29 template chỉ dùng Reddit Sans** cho mọi chữ ([ADR 021](../../../../docs/decisions/021-single-menu-font.md)).
Ba tệp Newsreader không còn được nạp nên không vào bản build; giữ trong repo cho tới khi chủ repo quyết định xóa.

| Tệp | Trọng lượng | Byte | SHA-256 | Nguồn |
| --- | --- | --- | --- | --- |
| `newsreader-500-vietnamese.woff2` | 500 | 5540 | `013915c7b7d77a136f79dc785615cace5619fd15a1a295a7c7d9e2c63a0b7953` | https://fonts.gstatic.com/s/newsreader/v26/cY9qfjOCX1hbuyalUrK49dLac06G1ZGsZBv4ByzBDXXD9JVF438wSo_wBOZFHDWwgUii5SY.woff2 |
| `newsreader-500-latin-ext.woff2` | 500 | 14640 | `acd253b50d6819e61648798562af4d5505e8d990504ffcf2c7e59e45a21d072e` | https://fonts.gstatic.com/s/newsreader/v26/cY9qfjOCX1hbuyalUrK49dLac06G1ZGsZBv4ByzBDXXD9JVF438wSo_wBeZFHDWwgUii5SY.woff2 |
| `newsreader-500-latin.woff2` | 500 | 23820 | `a19ee10f72e93726beac079e4a3a1dd2af26c2a252e41b8d8b1dff0809338d2d` | https://fonts.gstatic.com/s/newsreader/v26/cY9qfjOCX1hbuyalUrK49dLac06G1ZGsZBv4ByzBDXXD9JVF438wSo_wC-ZFHDWwgUii.woff2 |
| `reddit-sans-vietnamese.woff2` | 400 700 | 11576 | `3e03851e3be6f5dfa6b2501022cfe94ed250e389be6eb27729fa56567d75aed8` | https://fonts.gstatic.com/s/redditsans/v6/EYq3maFOxq1T_-ETdN7EKQNke5a92XNFepo.woff2 |
| `reddit-sans-latin-ext.woff2` | 400 700 | 34192 | `991445f84434a9dc0a77a29fdfe2febf77b2297e03afca6128daa709d28a23de` | https://fonts.gstatic.com/s/redditsans/v6/EYq3maFOxq1T_-ETdN7EKQNle5a92XNFepo.woff2 |
| `reddit-sans-latin.woff2` | 400 700 | 41744 | `fc15ffcd4a73f7b956056db4dd21f3d7fe8b9f783f8a28c5074d656359db09f3` | https://fonts.gstatic.com/s/redditsans/v6/EYq3maFOxq1T_-ETdN7EKQNre5a92XNF.woff2 |

## Chữ viết tay trên banner ảnh (UI-01 và ADR 027, 2026-11-29)

[Oooh Baby](OFL-ooohbaby.txt) 400 (Robert Leuschke, SIL OFL 1.1), Google Fonts, tải ngày 2026-11-29, không chỉnh sửa. **Chỉ** khối chữ giới thiệu trên banner (`mt-hero-copy`) và trích dẫn cuối trang Giới thiệu (`mt-quote-text`, [ADR 028](../../../../docs/decisions/028-pms-managed-about-page.md)) dùng (token `--ds-font-script`); mọi chữ khác vẫn là Reddit Sans (ADR 021). Subset `vietnamese` và `latin` được preload ([ADR 027](../../../../docs/decisions/027-photo-banner-standard.md)). Chọn theo độ giống vùng chữ trên mockup trang chủ trong số các phông viết tay có bộ chữ tiếng Việt; Caveat không có bộ chữ này ([UI-01-02/02 mục 5.3](../../../../docs/specs/UI-01-02/02-technical-design.md#53-phông-slogan-ml-d2)).

| Tệp | Byte | SHA-256 | Nguồn |
| --- | --- | --- | --- |
| `oooh-baby-vietnamese.woff2` | 5936 | `771f8dc8c624d6882c85363068098b895a34f8aaa2667998d2e59444b8f4b516` | https://fonts.gstatic.com/s/ooohbaby/v4/2sDcZGJWgJTT2Jf76xQzZ2W5Kb8VZBHR.woff2 |
| `oooh-baby-latin-ext.woff2` | 17676 | `d94acd341c0cec64b9bf87b0a9568d4bfa51db5737b9c7df38df4189aec74d4c` | https://fonts.gstatic.com/s/ooohbaby/v4/2sDcZGJWgJTT2Jf76xQzZmW5Kb8VZBHR.woff2 |
| `oooh-baby-latin.woff2` | 20448 | `33d0f50e7aea3630856a571687c5a99576d56eca9c9a2118c4889b8d2614ca20` | https://fonts.gstatic.com/s/ooohbaby/v4/2sDcZGJWgJTT2Jf76xQzaGW5Kb8VZA.woff2 |
