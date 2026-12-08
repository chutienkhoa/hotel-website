// Header an toàn cho mọi phản hồi (FE-09 M1). Tệp thuần: `next.config.ts` đọc, không đọc biến môi trường.
//
// CSP theo nguồn thực sự dùng (docs/security/README.md):
// - phông đóng gói cục bộ, ảnh cùng origin (ảnh phòng và ảnh thư viện qua route ảnh của website), không script, kiểu
//   hay ảnh bên thứ ba;
// - `data:` và `blob:` cho ảnh: nút "Lưu ảnh QR" và ảnh xem trước dựng cục bộ, không gọi mạng;
// - khung bản đồ Google ở trang Vị trí (ADR 029): `frame-src` cho khung và `connect-src` vì trang tự `fetch` địa chỉ
//   nhúng trước khi gắn khung (đo ở E2E: thiếu thì trình duyệt báo vi phạm `connect-src`). Không cần `script-src`:
//   CSP của trang nhúng không chi phối các request bên trong khung;
// - Cloudflare Turnstile (FE-09 M4): `script-src` cho `api.js` và `frame-src` cho khung xác minh. Áp cho MỌI trang vì
//   chuyển trang client-side giữ CSP của tài liệu tải đầu tiên; script chỉ được nạp ở biểu mẫu cần xác minh;
// - `script-src` và `style-src` còn `'unsafe-inline'`: Next.js chèn script khởi tạo và kiểu nội tuyến. CSP theo
//   `nonce` buộc mọi trang dựng động, mất bộ nhớ nội dung; chưa chọn (quyết định mở FE-09/01).

export type SecurityHeader = { key: string; value: string }

const GOOGLE_MAPS_FRAME = 'https://www.google.com'
const TURNSTILE = 'https://challenges.cloudflare.com'

/** `development`: `next dev` cần `eval` cho bản dựng gỡ lỗi của React và WebSocket cho HMR. */
export function contentSecurityPolicy({ development }: { development: boolean }): string {
  const directives: Array<[string, string[]]> = [
    ['default-src', ["'self'"]],
    [
      'script-src',
      ["'self'", "'unsafe-inline'", TURNSTILE, ...(development ? ["'unsafe-eval'"] : [])],
    ],
    ['style-src', ["'self'", "'unsafe-inline'"]],
    ['img-src', ["'self'", 'data:', 'blob:']],
    ['font-src', ["'self'"]],
    ['connect-src', ["'self'", GOOGLE_MAPS_FRAME, ...(development ? ['ws:', 'wss:'] : [])]],
    ['frame-src', [GOOGLE_MAPS_FRAME, TURNSTILE]],
    ['manifest-src', ["'self'"]],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
    ['frame-ancestors', ["'none'"]],
  ]
  return directives.map(([name, sources]) => `${name} ${sources.join(' ')}`).join('; ')
}

/**
 * Header áp dụng cho mọi đường dẫn. `Referrer-Policy` mặc định `strict-origin-when-cross-origin`; trang quản lý đặt
 * phòng ghi đè bằng `no-referrer` ở `next.config.ts`. HSTS thuộc reverse proxy (FE-11), không đặt ở đây vì
 * website cũng chạy HTTP ở máy phát triển.
 */
export function securityHeaders({ development }: { development: boolean }): SecurityHeader[] {
  return [
    { key: 'Content-Security-Policy', value: contentSecurityPolicy({ development }) },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    // Bổ sung cho `frame-ancestors` ở trình duyệt cũ.
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    {
      key: 'Permissions-Policy',
      value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  ]
}
