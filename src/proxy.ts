import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { legacyManageTarget } from './features/manage-booking/legacy-link'
import { routing } from './i18n/routing'
import { getServerConfig } from './lib/config/server'
import { hostRejected } from './lib/request/host-guard'

const localize = createMiddleware(routing)

// Đường dẫn không chạy i18n: API và ảnh. Chúng chỉ qua kiểm tra Host.
const NON_PAGE = /^\/(api|media)(\/|$)/

/** `/api/health` là kiểm tra sức khỏe của Docker: yêu cầu HTTP/1.0 không có `Host`, nên không bị đối chiếu. */
const HOST_EXEMPT = '/api/health'

/** Ảnh cùng origin mà bộ tối ưu ảnh của Next.js tự gọi lại (`images.localPatterns` trong `next.config.ts`). */
const MEDIA = /^\/media\//

/**
 * Lời gọi lại nội bộ của bộ tối ưu ảnh (STG-WEB-BUG-05): Next.js 16.4.6 tạo request **không có `Host`** và tự điền
 * `X-Forwarded-Host` bằng địa chỉ lắng nghe của chính server (`HOSTNAME`, trong Docker là `0.0.0.0`), không phải
 * giá trị của khách. Request từ bên ngoài luôn có `Host`: Caddy luôn gửi, Node.js trả 400 cho HTTP/1.1 thiếu `Host`,
 * và container không mở cổng ra ngoài mạng `hotel-web`. Chỉ áp cho `/media/*`; trang và API vẫn đối chiếu đủ.
 */
const internalImageFetch = (request: NextRequest): boolean =>
  request.headers.get('host') === null && MEDIA.test(request.nextUrl.pathname)

/** Host hoặc `X-Forwarded-Host` ngoài `ALLOWED_HOSTS` (FE-09 M2). Cấu hình lỗi thì để trang cấu hình lỗi xử lý. */
function foreignHost(request: NextRequest): boolean {
  if (request.nextUrl.pathname === HOST_EXEMPT || internalImageFetch(request)) return false
  try {
    return hostRejected(
      { host: request.headers.get('host'), forwardedHost: request.headers.get('x-forwarded-host') },
      getServerConfig().allowedHosts,
    )
  } catch {
    return false
  }
}

// Next.js 16 đổi tên `middleware` thành `proxy`. Origin của thao tác ghi do từng cửa `POST` kiểm (`lib/request/guard`).
export default function proxy(request: NextRequest) {
  if (foreignHost(request)) {
    return new NextResponse(null, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  if (NON_PAGE.test(request.nextUrl.pathname)) return NextResponse.next()
  // Liên kết email theo đường dẫn cũ: chuyển tạm thời sang trang chuẩn, trình duyệt giữ nguyên phần `#token`.
  const target = legacyManageTarget(request.nextUrl.pathname)
  if (target) {
    const url = request.nextUrl.clone()
    url.pathname = target
    const response = NextResponse.redirect(url, 307)
    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('Referrer-Policy', 'no-referrer')
    response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
    return response
  }
  return localize(request)
}

export const config = {
  // Loại trừ `/_next`, `/_vercel`, `/trpc` và đường dẫn có dấu chấm (tệp tĩnh). `/api` và `/media` vào proxy chỉ để
  // đối chiếu Host (không qua i18n).
  matcher: '/((?!trpc|_next|_vercel|.*\\..*).*)',
}
