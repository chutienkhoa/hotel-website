// Token của liên kết trong email (Q8-4, ADR 035). Liên kết có dạng `/manage-booking#token=…`: phần sau `#` không
// được gửi lên server hay vào `Referer`. Trình duyệt gỡ nó khỏi địa chỉ ngay khi trang mở (`instrumentation-client`,
// trước khi React và bộ định tuyến chạy) và chỉ giữ trong BỘ NHỚ của trang. Mở trang không dùng liên kết: chỉ
// `openLink`, do khách chủ động bấm, mới đổi token lấy phiên. Token không ra khỏi tệp này.

import { LOCALE_CODES } from '../../../i18n/locales'
import type { ExchangeResponse } from '../model'
import { exchangeLink } from './api'

const MANAGE_PATH = new RegExp(
  `^(?:/(?:${LOCALE_CODES.join('|')}))?/manage-booking(?:/booking)?/?$`,
)

type Target = Pick<Window, 'location' | 'history'>

let held: string | undefined
let opening: Promise<LinkResult> | undefined
const listeners = new Set<() => void>()

function hold(token: string | undefined): void {
  if (held === token) return
  held = token
  for (const listener of listeners) listener()
}

/** Gỡ token khỏi địa chỉ rồi giữ trong bộ nhớ. Trả `true` khi địa chỉ có token. Không gọi mạng. */
export function captureLinkToken(target: Target = window): boolean {
  const { pathname, search, hash } = target.location
  if (!MANAGE_PATH.test(pathname) || !hash) return false
  const token = new URLSearchParams(hash.slice(1)).get('token')
  if (token === null) return false
  // Trước mọi việc khác. `null` để bộ định tuyến của Next.js (nếu đã chạy) tự ghi lại trạng thái theo địa chỉ mới.
  target.history.replaceState(null, '', `${pathname}${search}`)
  if (token) hold(token)
  return true
}

export const hasLinkToken = (): boolean => held !== undefined

/** Khách bỏ liên kết đang giữ (xin liên kết mới, đóng phiên): token mất khỏi bộ nhớ, không gửi đi đâu. */
export const discardLinkToken = (): void => hold(undefined)

/** Cho giao diện biết khi có liên kết mới (dùng với `useSyncExternalStore`). */
export function subscribeLinkToken(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export type LinkResult = ExchangeResponse | { status: 'no-token' }

/**
 * Dùng liên kết đang giữ: đúng MỘT lời gọi dù bấm nhiều lần. Chắc chắn chưa dùng (`limited`, `unavailable`) thì giữ
 * token để khách bấm lại; còn lại bỏ token (đã dùng, hỏng, hoặc có thể đã dùng: khách mở lại liên kết trong email
 * hoặc xin liên kết mới).
 */
export function openLink(
  send: (body: { token: string }) => Promise<ExchangeResponse> = exchangeLink,
): Promise<LinkResult> {
  if (opening) return opening
  const token = held
  if (token === undefined) return Promise.resolve({ status: 'no-token' })
  opening = send({ token })
    .then((result): LinkResult => {
      const unused = result.status === 'limited' || result.status === 'unavailable'
      // Trong lúc chờ khách có thể đã mở một liên kết khác: không bỏ nhầm token mới.
      if (!unused && held === token) hold(undefined)
      return result
    })
    .finally(() => {
      opening = undefined
    })
  return opening
}

/** Chỉ dùng trong test. */
export function resetLinkTokenForTests(): void {
  held = undefined
  opening = undefined
  listeners.clear()
}
