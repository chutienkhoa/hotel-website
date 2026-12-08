import 'server-only'
import { clientIpOf } from '@/lib/request/pms-context'
import { createRateLimiter, UNKNOWN_CLIENT, type Rule, type Slot } from '@/lib/request/rate-limit'

// Giới hạn lời nhắn website chuyển cho PMS (ADR 030, F9-CON-1; PO duyệt 2026-12-07). Dùng chung lõi `createRateLimiter`
// với đặt phòng và quản lý đặt phòng: bộ đếm riêng, trong bộ nhớ của MỘT instance.
//
// - Theo khách (địa chỉ do reverse proxy tin cậy đặt, IPv6 gộp theo /64): 2 mỗi phút và 5 mỗi giờ. Một khách tối đa
//   chiếm 25% hạn mức giờ của PMS.
// - Cả instance: giữ nguyên 5 mỗi phút (giới hạn trước đây).
// - PMS còn giới hạn 20 lời nhắn mỗi giờ cho cả khách sạn (không đổi, không thuộc tệp này).
// - Khách không xác định được (proxy không gửi header hoặc chưa cấu hình) dùng chung một bộ đếm: ADR 032.
// - FE-09 M4: lượt XÁC MINH chống bot đếm riêng (`verify`), nên xác minh hỏng không tốn hạn mức gửi (`send`) mà vẫn
//   bị chặn khi dồn dập: 10 mỗi phút và 60 mỗi giờ mỗi khách, 120 mỗi phút cho cả instance.

export type ContactOperation = 'verify' | 'send'

const MINUTE = 60_000
const HOUR = 3_600_000

export const CONTACT_CLIENT_RULES: Record<ContactOperation, readonly Rule[]> = {
  verify: [
    { limit: 10, windowMs: MINUTE },
    { limit: 60, windowMs: HOUR },
  ],
  send: [
    { limit: 2, windowMs: MINUTE },
    { limit: 5, windowMs: HOUR },
  ],
}

export const CONTACT_SYSTEM_RULES: Record<ContactOperation, readonly Rule[]> = {
  verify: [{ limit: 120, windowMs: MINUTE }],
  send: [{ limit: 5, windowMs: MINUTE }],
}

const createLimiter = () =>
  createRateLimiter<ContactOperation>({
    clientRules: CONTACT_CLIENT_RULES,
    systemRules: CONTACT_SYSTEM_RULES,
  })

let limiter = createLimiter()

/**
 * Lấy một lượt gửi cho request đang xử lý. Bị từ chối thì không bộ đếm nào tăng (kể cả trần chung): khách vượt mức
 * không làm mất lượt của khách khác. `retryAfterSeconds` dùng cho header `Retry-After`.
 */
export function takeContactSlot(requestHeaders: Pick<Headers, 'get'>, now = Date.now()): Slot {
  return take('send', requestHeaders, now)
}

/** Lấy một lượt xác minh chống bot, TRƯỚC khi gọi Turnstile. */
export function takeContactVerifySlot(
  requestHeaders: Pick<Headers, 'get'>,
  now = Date.now(),
): Slot {
  return take('verify', requestHeaders, now)
}

function take(
  operation: ContactOperation,
  requestHeaders: Pick<Headers, 'get'>,
  now: number,
): Slot {
  const client = clientIpOf(requestHeaders)
  return limiter.take(operation, client.state === 'known' ? client.limitKey : UNKNOWN_CLIENT, now)
}

/** Chỉ dùng trong test. */
export function resetContactLimitsForTests(): void {
  limiter = createLimiter()
}
