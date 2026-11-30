// Chạy ở trình duyệt trước khi React gắn vào trang (quy ước tệp của Next.js).
import { endNavigation, startNavigation } from '@/features/navigation/pending'

/** Next.js gọi khi một lần chuyển trang client-side bắt đầu: liên kết, `router.push`, Back/Forward. */
export function onRouterTransitionStart(url: string): void {
  startNavigation(url)
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) endNavigation()
})
