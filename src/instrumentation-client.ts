// Chạy ở trình duyệt trước khi React gắn vào trang (quy ước tệp của Next.js).
import { captureLinkToken } from '@/features/manage-booking/client/link-token'
import { endNavigation, startNavigation } from '@/features/navigation/pending'

// Liên kết quản lý đặt phòng (FE-08): gỡ token khỏi địa chỉ trước khi trang và bộ định tuyến đọc nó. `hashchange`
// bắt trường hợp liên kết được mở ngay trong tab đang ở trang đó (không tải lại tài liệu). Không gọi mạng.
captureLinkToken()
window.addEventListener('hashchange', () => captureLinkToken())

/** Next.js gọi khi một lần chuyển trang client-side bắt đầu: liên kết, `router.push`, Back/Forward. */
export function onRouterTransitionStart(url: string): void {
  startNavigation(url)
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) endNavigation()
})
