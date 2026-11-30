# Quy tắc frontend Next.js, TypeScript và Tailwind CSS

Bộ quy tắc **đề xuất** cho lần khởi tạo mã nguồn V2A. Đối chiếu [đặc tả](../specs/client-specs.md), [kiến trúc](client-architecture.md) và [bảo mật](../security/README.md) trước khi thay đổi hành vi.

## Next.js và React

- Dùng App Router. Mặc định dùng Server Components cho trang, layout và phần chỉ hiển thị dữ liệu. Đặt `'use client'` ở component nhỏ nhất cần state, event handler hoặc API trình duyệt, ví dụ bộ chọn ngày. Props qua ranh giới này phải tuần tự hóa được và chỉ chứa dữ liệu cần cho UI.
- Tổ chức mã theo nghiệp vụ như trong [kiến trúc client](client-architecture.md#cấu-trúc-source-dự-kiến). `app/` ghép route, layout và metadata. `features/` giữ UI, state và logic của từng tính năng. `templates/` bố trí nội dung, `components/ui/` chứa UI dùng chung và `lib/pms/` chứa tích hợp PMS. Mọi template dùng cùng luồng trong `features/booking`.
- Server Components gọi trực tiếp adapter PMS trên server. Tương tác từ trình duyệt cần HTTP đi qua Route Handler cùng origin theo hợp đồng trong kiến trúc client.

Tham chiếu [Server và Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components) và [Fetch API của Next.js](https://nextjs.org/docs/app/api-reference/functions/fetch).

## Cấu hình và i18n (từ FE-01)

- Đọc cấu hình ứng dụng chỉ qua `getServerConfig()` (`src/lib/config/server.ts`, `server-only`). Không đọc `process.env` ở nơi khác (ESLint chặn). Không dùng `NEXT_PUBLIC_*` cho giá trị theo môi trường hay bí mật vì Next.js inline chúng lúc build. Thông báo lỗi cấu hình chỉ nêu tên biến và quy tắc. Chi tiết: [biến môi trường](../development/environment-variables.md).
- Chuỗi UI tĩnh luôn lấy từ `messages/{vi,en}.json` qua `next-intl`; khóa có kiểu, hai tệp phải đủ khóa như nhau. Đường dẫn nội bộ dùng `Link` của `src/i18n/navigation.ts`, mặc định không tải trước ([nguyên tắc điều hướng](../../AGENTS.md#điều-hướng-giữa-các-trang-bắt-buộc)). Nội dung khách sạn đọc theo locale từ PMS và hiển thị nguyên văn, không tự dịch; thiếu bản dịch thì theo [ADR 023](../decisions/023-bilingual-published-content.md). Thông báo lỗi PMS ánh xạ theo `code`, không hiển thị `message` thô.
- Locale mặc định `vi` không có tiền tố URL, `en` ở `/en`. Không dò ngôn ngữ từ trình duyệt.
- `cacheComponents` của Next.js không bật (quyết định Q-04). Dữ liệu giao dịch vẫn `no-store`; bật cơ chế cache mới cần ADR riêng.

## TypeScript và schema API

- Bật `strict` và cấm `any` tường minh trong mã ứng dụng, có thể kiểm tra bằng rule `@typescript-eslint/no-explicit-any` khi thiết lập lint. Dùng `unknown` cho dữ liệu chưa kiểm tra rồi thu hẹp kiểu.
- Validate request ở Route Handler và response từ PMS bằng schema runtime, gồm cả payload lỗi mà ứng dụng đọc. Kiểm tra kiểu, trường bắt buộc và ràng buộc theo hợp đồng trước khi ánh xạ sang DTO. Validation ở form giúp khách sửa sớm. Server vẫn kiểm tra lại tại biên.
- Đặt tên rõ nghĩa cho DTO và view model. Dùng union phân biệt các kết quả như xác nhận, nhận yêu cầu, cần báo giá lại và chưa rõ kết quả. Giá trị lạ từ PMS được xử lý như phản hồi không hợp lệ.
- Xử lý dữ liệu thiếu bằng kiểm tra kiểu hoặc nhánh lỗi rõ ràng. Cấm ép kiểu hay dùng `!` để bỏ qua kiểm tra đó. Dùng PascalCase cho React component, kebab-case cho thư mục nghiệp vụ và tên file route theo quy ước App Router.
- Giữ ngày lưu trú dưới dạng ngày lịch theo API, ví dụ `YYYY-MM-DD` nếu hợp đồng chọn định dạng này. Định dạng ngày, giờ và tiền tệ qua hàm dùng chung. Giá hiển thị dùng amount và currency từ PMS, theo đơn vị hợp đồng quy định.

Tham chiếu [TypeScript strict](https://www.typescriptlang.org/tsconfig/strict).

## API client, bảo mật và booking

- Tập trung HTTP client gọi PMS trong `lib/pms/`. Đặt upstream, xác thực, timeout có hủy request và kiểm tra HTTP status ở đây. Adapter theo nghiệp vụ giải mã schema và trả lỗi có kiểu để feature phân biệt dữ liệu sai, lỗi nghiệp vụ, timeout, lỗi kết nối và phản hồi PMS không hợp lệ.
- Đặt chính sách cache theo từng thao tác. Dữ liệu công bố có thể cache theo kiến trúc. Availability, báo giá, gửi và kết quả booking dùng fetch không cache và phản hồi giao dịch dùng `Cache-Control: no-store`. Kiểm tra cả proxy/CDN.
- Đánh dấu adapter PMS và cấu hình chứa bí mật là `server-only`. `NEXT_PUBLIC_*` chỉ dành cho giá trị được phép công khai. Giữ token, API key và thông tin xác thực PMS trong biến môi trường phía server. Loại các trường nội bộ trước khi đưa DTO vào HTML, props hay response công khai.
- Cấm log PII như tên, email, số điện thoại và ghi chú của khách. Áp dụng cho console, log server, giám sát và báo lỗi. Chỉ ghi tên thao tác, mã theo dõi đã lọc, nhóm lỗi và thời gian xử lý. Dùng thông báo an toàn cho khách theo [quy tắc bảo mật](../security/README.md).
- PMS quyết định giá, tình trạng còn phòng và kết quả đặt phòng. Frontend hiển thị dữ liệu PMS trả về, định dạng theo tiền tệ và đơn vị trong hợp đồng. Cấm tự tính tổng giá từ giá cơ sở hoặc suy ra availability từ dữ liệu đã cache.
- Khi gửi booking bị timeout, hiển thị trạng thái chưa rõ kết quả. Chỉ gửi lại với cùng khóa chống trùng và cùng nội dung nếu hợp đồng cho phép, hoặc đối soát qua cơ chế PMS đã thống nhất.

Tham chiếu [biến môi trường](https://nextjs.org/docs/app/guides/environment-variables) và [bảo mật dữ liệu trong Next.js](https://nextjs.org/docs/app/guides/data-security).

## Ảnh, font và SEO

- Dùng `next/image` cho ảnh nội dung khi phù hợp. Khai báo kích thước hoặc khung tỷ lệ và `sizes` theo bố cục responsive. Giới hạn nguồn ảnh từ xa theo [quy tắc bảo mật](../security/README.md).
- Dùng `next/font` ở layout hoặc phạm vi theme cần font. Chỉ tải font và độ đậm thực sự dùng. Kiểm tra ký tự tiếng Việt và fallback của font.
- Đặt tiêu đề, mô tả và canonical cho từng trang công khai được lập chỉ mục. Dùng `metadata` cho nội dung cố định và `generateMetadata` cho trang động. Lấy `metadataBase` từ canonical origin đã cấu hình và đặt canonical của từng trang qua `alternates.canonical`.
- Dùng `app/sitemap.ts` để liệt kê URL canonical công khai và `app/robots.ts` để khai báo chính sách crawl và địa chỉ sitemap production. Giữ URL kết quả đặt phòng ngoài sitemap và áp dụng `noindex` nếu có trang kết quả. Bảo vệ staging và dữ liệu riêng bằng kiểm soát truy cập, độc lập với cấu hình robots.

Tham chiếu [Image](https://nextjs.org/docs/app/api-reference/components/image), [Font](https://nextjs.org/docs/app/getting-started/fonts), [Metadata](https://nextjs.org/docs/app/api-reference/functions/generate-metadata), [sitemap](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/sitemap) và [robots](https://nextjs.org/docs/app/api-reference/file-conventions/metadata/robots).

## Tailwind CSS, responsive và khả năng tiếp cận

- Viết mobile-first, rồi bổ sung biến thể theo các breakpoint dùng chung khi nội dung cần thêm không gian. Dùng grid co giãn hoặc container query khi bố cục phụ thuộc chiều rộng của khối chứa.
- Khai báo token ngữ nghĩa cho nền, chữ, màu nhấn, focus, khoảng cách và typography. Modern Tropical ánh xạ màu và kiểu chữ vào token trong phạm vi theme. Dùng tên class đầy đủ hoặc bảng ánh xạ biến thể tĩnh để Tailwind nhận diện khi build.
- Dùng HTML ngữ nghĩa, label gắn với input, focus nhìn thấy, alt phù hợp, và thông báo trạng thái đọc được bằng công nghệ hỗ trợ. Với menu hoặc dialog, kiểm tra mở/đóng bằng bàn phím và trả focus về nút mở.
- Kiểm tra form ngày, thông báo lỗi, giá dài và nút đặt phòng ở chiều rộng hẹp. Nút cố định phải chừa chỗ cho nội dung và vùng an toàn của thiết bị. Trang không cuộn ngang khi dữ liệu thực tế dài hơn mockup.

Tham chiếu [responsive design](https://tailwindcss.com/docs/responsive-design) và [cách Tailwind nhận diện class](https://tailwindcss.com/docs/detecting-classes-in-source-files).

## Trạng thái giao diện

- Phân biệt loading, empty, error và success. Kết quả tìm kiếm hợp lệ nhưng hết phòng cần gợi ý sửa ngày hoặc tiêu chí. Lỗi kết nối cần thông báo gián đoạn và thao tác thử lại phù hợp. Chỉ hiển thị xác nhận hoặc đã nhận yêu cầu khi PMS trả đúng kết quả tương ứng.
- Không đặt `loading.tsx`: khi chuyển trang, trang đang mở được giữ nguyên kèm spinner (PO 2026-11-30); khung chờ `<Suspense>` trong trang chỉ dùng khi tải cả tài liệu. Dùng `error.tsx` cho ngoại lệ ngoài dự kiến của segment và `not-found.tsx` cho tài nguyên không tồn tại. Xử lý lỗi dự kiến như trường nhập sai, hết phòng hay báo giá thay đổi ngay trong luồng UI tương ứng.
- Giữ một nguồn trạng thái cho tiêu chí tìm phòng hiện hành. Hủy hoặc bỏ qua phản hồi của lượt tìm cũ. Hiển thị lỗi cạnh trường, giữ dữ liệu nhập và chuyển focus tới trường lỗi đầu tiên hoặc phần tóm tắt lỗi khi cần. Thông báo thay đổi trạng thái bằng cơ chế công nghệ hỗ trợ đọc được.

Tham chiếu [tải dữ liệu](https://nextjs.org/docs/app/getting-started/fetching-data) và [xử lý lỗi](https://nextjs.org/docs/app/getting-started/error-handling).

## Kiểm tra khi thay đổi mã

- Chạy lint, kiểm tra kiểu, build và test liên quan bằng các script của repo sau khi chúng được thiết lập.
- **Unit test** kiểm tra schema, ánh xạ lỗi và dữ liệu hiển thị. Với adapter, bao phủ phản hồi hợp lệ, lỗi PMS, payload sai schema và timeout. Dùng fixture cố định, không chứa PII thật.
- **Component test** kiểm tra form và component tương tác qua hành vi người dùng, gồm label, bàn phím, lỗi trường và các trạng thái hiển thị có liên quan.
- **E2E** kiểm tra tìm phòng, xem báo giá và gửi booking qua UI. Bao phủ kết quả Instant và Request, hết phòng hoặc báo giá đổi, cùng nhánh timeout và chống gửi trùng theo hợp đồng. Đối chiếu [tiêu chí nghiệm thu](../specs/client-specs.md#tiêu-chí-nghiệm-thu-đề-xuất) và xác minh luồng với PMS ở môi trường test trước khi bật booking thật.
- Thay đổi UI cần xem trực tiếp ở điện thoại, tablet và desktop. Mốc kiểm tra đề xuất là 320, 390, 768 và 1440 px. Chạy luồng booking trên Chromium và WebKit, đồng thời kiểm tra bàn phím và trường hợp nội dung dài. Với component dùng chung, kiểm tra các màn hình sử dụng component đó.

Tham chiếu [kiểm thử ứng dụng Next.js](https://nextjs.org/docs/app/guides/testing).

## Độ trung thực với mockup (bắt buộc)

**Đã chốt** theo chỉ thị Product Owner ngày 2026-11-27: "Mandatory Mockup Fidelity Policy", "Approved Mockups Only" và "Approved Design Fidelity & Screenshot Policy" (chỉ thị sau thay phần mâu thuẫn của chỉ thị trước). Khác phần còn lại của tài liệu này, mục này không phải đề xuất. Áp dụng cho FE-03…FE-08, PAY-F1, PAY-F2 và mọi task UI sau đó.

### Thiết kế được duyệt

- Chỉ [12 mockup `*-approved.png`](../designs/README.md#thiết-kế-được-duyệt) là chuẩn hình thức có thẩm quyền. **Mở và xem ảnh gốc** trước khi thiết kế hoặc triển khai; không dựa vào tên tệp, token trích sẵn, mô tả chữ hay báo cáo cũ.
- Bản nháp (`PMS-0034-my-booking-detail-draft.png`): không triển khai màn hình tương ứng.
- Chỉ PO duyệt thiết kế mới hoặc sai khác đáng kể. Chấp nhận chung một task hay cổng không duyệt thiết kế mới. Không tự duyệt bản nháp, không tự thiết kế màn hình, không thiết kế lại.
- Màn hình không có mockup được duyệt: xin duyệt trước khi triển khai màn hình đó; hoãn màn đó và làm tiếp phần được phép.
- Không sửa, ghi đè, đổi tên hay xóa mockup gốc. Khi triển khai khác mockup đáng kể, sửa phần triển khai, không sửa mockup.

### Chuẩn hình thức

- Giữ: bố cục, thứ tự mục, header, footer, điều hướng, bố cục banner, màu, phân cấp và kiểu chữ (phông theo gạch đầu dòng dưới), nút, thẻ phòng, vị trí và tỉ lệ ảnh, viền, bóng, bo góc, căn lề, khoảng cách, tỉ lệ, icon, họa tiết trang trí và nhận diện Modern Tropical. Không thay bằng mẫu website khách sạn chung.
- **Phông** ([ADR 021](../decisions/021-single-menu-font.md), thay kiểu chữ trên mockup): một phông của thanh menu cho toàn template, khai ở token chung, không serif, không đặt phông ở từng component. Ngoại lệ: chữ giới thiệu trên banner ảnh.
- **Banner ảnh** ([ADR 027](../decisions/027-photo-banner-standard.md)): chữ viết tay theo bảng cỡ; header nằm trên ảnh như trang chủ; trang con chung chiều cao và vị trí khối chữ. Dùng `HeroBanner`, không khai riêng ở trang. Ngoài banner, phông viết tay chỉ dùng cho trích dẫn cuối trang Giới thiệu ([ADR 028](../decisions/028-pms-managed-about-page.md)).
- Mép ảnh giữ nguyên bản; không tự thêm hiệu ứng làm mềm mép hay chuyển tiếp giữa các mục.
- **Lớp tối và header trên banner** ([ADR 022](../decisions/022-homepage-banner-header-and-overlay.md), [ADR 027](../decisions/027-photo-banner-standard.md)): header phủ trắng 15% và làm mờ 1px đúng trong khung header (PO 2026-11-30, thay gradient kem); trang chủ một lớp tối nhẹ đậm nhất 0,38, không lớp hình hộp sau chữ; không blur, quầng sáng, `text-shadow` hay viền chữ. Không ghi tương phản là đạt khi đo chưa đạt.
- Token và phông là công cụ triển khai, không thay mockup. Nếu chúng tạo diện mạo khác đáng kể, sửa phần triển khai. Giá trị không xác định chính xác dùng xấp xỉ gần nhất và ghi độ không chắc ([GOV-05/03](../specs/GOV-05/03-design-system-baseline.md)).
- Chuẩn hình thức không thay đối chiếu nghiệp vụ và duyệt màn hình ([ADR 012](../decisions/012-mockup-gate.md), [ADR 019](../decisions/019-website-visual-baseline-and-staged-mockup-gates.md)): task UI chỉ bắt đầu khi cổng GOV-05 tương ứng được chấp nhận.
- Trang trưng bày component dựng riêng cho test không phải trang website được duyệt.

### Nghiệp vụ và API

Đặc tả PMS đã duyệt và hợp đồng canonical quyết định hành vi và dữ liệu. Khi mockup có thành phần không được hỗ trợ: nêu đích danh, giải thích giới hạn, giữ thiết kế xung quanh, đề xuất điều chỉnh nhỏ nhất, **xin PO duyệt nếu chưa được duyệt rõ** ([sổ sai khác](../specs/GOV-05/02-business-and-contract-reconciliation.md#9-điều-chỉnh-bảo-toàn-thiết-kế-sổ-sai-khác)). Không bịa trường, endpoint, dữ liệu hay chức năng. Giới hạn của API không phải lý do thiết kế lại cả trang.

### Responsive

Mockup desktop là chuẩn. Thích ứng sang tablet và mobile giữ nguyên nhận diện, không đưa vào thiết kế mobile khác, theo các quy tắc responsive đã duyệt (cổng 1: [GOV-05/06 mục 11](../specs/GOV-05/06-gate-1-design-specification.md#11-responsive-thích-ứng-từ-desktop-không-thiết-kế-mới)). Nơi không có mockup, ghi hành vi responsive trong đặc tả task và được duyệt trước khi làm; đặc tả chữ đã duyệt thay yêu cầu ảnh tablet và mobile (U-9, ADR 019).

### Quy trình cho mỗi task UI

1. Xác định mockup được duyệt tương ứng.
2. Mở và xem nội dung thật của ảnh.
3. Ghi yêu cầu hình thức vào đặc tả task.
4. Nêu sai khác vì nghiệp vụ hoặc accessibility đã được duyệt (mã `DV-xx`); phần chưa duyệt thì xin duyệt.
5. Triển khai bằng công nghệ frontend đã duyệt.
6. Chạy website.
7. Chụp màn hình **tạm** bằng Playwright, ở ngoài repo.
8. So với mockup; kiểm desktop, tablet, mobile, bàn phím và accessibility.
9. Sửa sai khác đáng kể chưa được duyệt.
10. **Xóa ảnh tạm** và ghi tóm tắt chữ trong tài liệu task.

### Kiểm tra trực quan và ảnh tạm

- Chụp trên bản build production. So sánh chính ở bề rộng **1440** (mockup co cùng bề rộng; giả định quy đổi ghi ở GOV-05/03), kiểm thêm 768, 390 và 320 theo yêu cầu responsive. So ở locale `en` vì mockup tiếng Anh; kiểm thêm `vi` về vỡ bố cục và dấu.
- Dùng dữ liệu tổng hợp tương đương mockup, đặt trong fixture, mock hoặc trang thử của bản sao tạm. **Không hardcode dữ liệu mockup vào mã sản phẩm.** Ảnh cắt từ mockup chỉ dùng cục bộ (U-10), nên đưa vào trình duyệt bằng chặn request, không đặt vào mã, repo hay bản build.
- **Không lưu** ảnh chụp, ảnh so sánh, ảnh cắt hay artifact trực quan trong repo (`.gitignore` loại `docs/designs/screenshots/*`, `test-results/`, `playwright-report/`, `blob-report/`). Xóa sau khi kiểm, kể cả ở thư mục tạm. Không xóa mockup gốc, ảnh và phông sản phẩm, fixture hay mã test.
- Tóm tắt chữ đủ để bàn giao: mockup đã đối chiếu, viewport, locale, browser, số đo chính, sai khác đã sửa, sai khác còn lại và trạng thái duyệt. Không cần bảng ảnh hay tài liệu nghiệm thu trực quan riêng.

**Đáng kể** là khác biệt nhìn thấy rõ về bố cục, màu, chữ, thành phần hoặc diện mạo chung. Ngưỡng hỗ trợ đánh giá (PO chấp nhận 2026-11-27 làm **dấu hiệu để xem xét**, không phải yêu cầu khớp từng điểm ảnh, U-3): vị trí hoặc kích thước lệch quá 8 px hoặc 5% ở 1440; màu khác token đã duyệt; khác họ phông; thiếu, thừa hoặc đảo thứ tự mục. Giá trị vượt ngưỡng phải được ghi và giải thích. Không tuyên bố khớp từng điểm ảnh khi không có kiểm chứng tương ứng.

### Điều kiện hoàn thành

Build đạt, tích hợp API chạy, unit test và E2E đạt **chưa đủ**. Giao diện phải khớp sát chuẩn hình thức đã duyệt; sai khác đáng kể chưa được duyệt phải sửa trước khi nghiệm thu.

## Giữ triển khai gọn

- Bắt đầu với tính năng và template trong phạm vi V2A. Giữ state ở component hoặc feature sở hữu nó. Chỉ tách abstraction khi có nơi dùng chung cụ thể hoặc cần một ranh giới rõ ràng như adapter PMS. Tránh lớp trung gian chỉ chuyển tiếp dữ liệu và cấu hình dự phòng cho nhu cầu chưa có.
- Ưu tiên tính năng sẵn có của Next.js, React, Web API và dependency repo đã dùng. Trước khi thêm dependency, ghi rõ nhu cầu, lý do giải pháp hiện có chưa đáp ứng và ảnh hưởng tới bundle client hoặc bảo trì. Dùng chung một công cụ cho cùng mục đích khi đáp ứng được yêu cầu.
