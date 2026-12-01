import createMiddleware from 'next-intl/middleware'
import { NextResponse, type NextRequest } from 'next/server'
import { legacyManageTarget } from './features/manage-booking/legacy-link'
import { routing } from './i18n/routing'

const localize = createMiddleware(routing)

// Next.js 16 đổi tên `middleware` thành `proxy`. FE-09 sẽ bổ sung kiểm tra Host và origin vào cùng tệp này.
export default function proxy(request: NextRequest) {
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
  // Loại trừ `/api`, `/trpc`, `/_next`, `/_vercel`, `/media` (ảnh phòng, FE-04) và đường dẫn có dấu chấm (tệp tĩnh).
  matcher: '/((?!api|trpc|_next|_vercel|media|.*\\..*).*)',
}
