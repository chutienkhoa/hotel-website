// Có lần chuyển trang client-side đang chờ hay không, cho spinner. Chỉ chạy ở trình duyệt, không gọi mạng.
// Bắt đầu: `onRouterTransitionStart` (src/instrumentation-client.ts), gồm cả Back/Forward. Kết thúc: router
// hiển thị URL mới; không còn `loading.tsx` nên lúc đó nội dung trang mới đã sẵn sàng. Chuyển trang bị hủy
// hoặc thay bằng lần khác thì trạng thái đi theo lần mới nhất.

/** Chốt an toàn khi router không bao giờ hiển thị đích (mọi lần đọc PMS đã hết hạn từ lâu trước mốc này). */
export const NAVIGATION_LIMIT_MS = 30_000

let pending = false
/** Đường dẫn router đang hiển thị. */
let shown: string | null = null
/** Đường dẫn đang hiển thị lúc bắt đầu chuyển trang. */
let origin: string | null = null
let limit: ReturnType<typeof setTimeout> | undefined
const listeners = new Set<() => void>()

function publish(next: boolean): void {
  if (next === pending) return
  pending = next
  for (const listener of listeners) listener()
}

/** Bỏ trạng thái chờ: tới nơi, bị hủy, hết hạn, hoặc trang được khôi phục từ bộ nhớ (bfcache). */
export function endNavigation(): void {
  clearTimeout(limit)
  publish(false)
}

export function startNavigation(url: string): void {
  const here = window.location
  const to = new URL(url, here.href)
  // Liên kết ngoài do trình duyệt tự mở.
  if (to.origin !== here.origin) return
  const target = to.pathname + to.search
  // Back/Forward: thanh địa chỉ đã đổi trước khi router chạy, nên so với đường dẫn đang hiển thị.
  const current = shown ?? here.pathname + here.search
  if (target === current) {
    // Bấm lại trang hiện tại hoặc chỉ đổi neo; nếu đang chuyển đi thì đây là lệnh quay lại.
    endNavigation()
    return
  }
  origin = current
  clearTimeout(limit)
  limit = setTimeout(endNavigation, NAVIGATION_LIMIT_MS)
  publish(true)
}

/** Router đã hiển thị `location` (đường dẫn kèm tham số). */
export function reportLocation(location: string): void {
  shown = location
  if (pending && location !== origin) endNavigation()
}

export function subscribeNavigation(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const isNavigationPending = (): boolean => pending
