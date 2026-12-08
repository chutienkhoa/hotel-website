import { defineRouting } from 'next-intl/routing'
import { LOCALE_CODES } from './locales'

// Q-01, WEB-I18N-01 PO-1/PO-2: năm locale, mặc định `vi`. Locale mặc định không có tiền tố URL; còn lại `/en`, `/ja`,
// `/zh-CN`, `/ko`.
// `localeDetection: false` bỏ qua cả cookie và header `accept-language`, để một URL luôn cho một ngôn ngữ
// (URL ổn định cho khách và crawler). Khách đổi ngôn ngữ bằng liên kết tường minh.
// `localeCookie: false`: không đặt cookie `NEXT_LOCALE`, vì khi không dò ngôn ngữ thì không gì đọc nó.
// `alternateLinks: false`: header `Link` của next-intl khai `hreflang` cho MỌI locale; chỉ phiên bản đủ điều kiện được
// khai (D11), và metadata cùng sitemap là hai nơi khai duy nhất.
export const routing = defineRouting({
  locales: LOCALE_CODES,
  defaultLocale: 'vi',
  localePrefix: 'as-needed',
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
})
