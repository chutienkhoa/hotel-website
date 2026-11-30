import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'

// Next.js 16 đổi tên `middleware` thành `proxy`. FE-09 sẽ bổ sung kiểm tra Host và origin vào cùng tệp này.
export default createMiddleware(routing)

export const config = {
  // Loại trừ `/api`, `/trpc`, `/_next`, `/_vercel`, `/media` (ảnh phòng, FE-04) và đường dẫn có dấu chấm (tệp tĩnh).
  matcher: '/((?!api|trpc|_next|_vercel|media|.*\\..*).*)',
}
