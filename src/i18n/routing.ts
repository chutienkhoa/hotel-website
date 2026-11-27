import { defineRouting } from 'next-intl/routing'

// Q-01: VI và EN, mặc định `vi`. Locale mặc định không có tiền tố URL, `/en/...` cho tiếng Anh.
// `localeDetection: false` tắt cả cookie và header `accept-language`, để một URL luôn cho một ngôn ngữ
// (URL ổn định cho khách và crawler). Khách đổi ngôn ngữ bằng liên kết tường minh.
export const routing = defineRouting({
  locales: ['vi', 'en'],
  defaultLocale: 'vi',
  localePrefix: 'as-needed',
  localeDetection: false,
})
