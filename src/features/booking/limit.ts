import 'server-only'
import { clientIpOf } from '@/lib/request/pms-context'
import {
  createRateLimiter,
  MAX_CLIENT_KEYS,
  UNKNOWN_CLIENT,
  type Rule,
  type Slot,
} from '@/lib/request/rate-limit'

// Giới hạn đặt phòng phía website (FE-06.1, ADR 032, FE-06/08 mục 5): theo khách, rồi trần cho cả website. Giữ trong
// bộ nhớ của MỘT instance; chạy nhiều instance thì mỗi instance đếm riêng. Không thay giới hạn nào của PMS.
// Route tìm phòng (FE-06.4), báo giá (FE-06.6) và ba cửa đặt phòng (FE-07) gọi `takeBookingSlot` trước khi gọi PMS.

export { MAX_CLIENT_KEYS, UNKNOWN_CLIENT }

export type BookingOperation = 'availability' | 'quote' | 'attempt' | 'submit' | 'status'

const MINUTE = 60_000
const HOUR = 3_600_000

export const CLIENT_RULES: Record<BookingOperation, readonly Rule[]> = {
  availability: [{ limit: 20, windowMs: MINUTE }],
  quote: [
    { limit: 6, windowMs: MINUTE },
    { limit: 30, windowMs: HOUR },
  ],
  attempt: [{ limit: 10, windowMs: MINUTE }],
  submit: [
    { limit: 5, windowMs: MINUTE },
    { limit: 20, windowMs: HOUR },
  ],
  status: [{ limit: 30, windowMs: MINUTE }],
}

/**
 * Cả website: tối đa 100 × 2 + 30 × 3 = 290 lời gọi PMS mỗi phút cho tìm và báo giá, thêm 30 + 15 + 60 × 2 = 165
 * cho đặt phòng (mỗi lượt nhiều nhất một lời gọi; kiểm trạng thái của lượt chưa rõ nhiều nhất hai: đối soát rồi đọc
 * trạng thái): 455, vẫn chừa gần một phần tư trần 600 cho việc xem trang.
 */
export const SYSTEM_RULES: Record<BookingOperation, readonly Rule[]> = {
  availability: [{ limit: 100, windowMs: MINUTE }],
  quote: [{ limit: 30, windowMs: MINUTE }],
  attempt: [{ limit: 30, windowMs: MINUTE }],
  submit: [{ limit: 15, windowMs: MINUTE }],
  status: [{ limit: 60, windowMs: MINUTE }],
}

export type BookingSlot = Slot

type Limits = {
  systemRules?: Record<BookingOperation, readonly Rule[]>
  maxClients?: number
}

/** Một bộ đếm độc lập. Ứng dụng dùng một bộ duy nhất (`takeSlot`); tham số chỉ để kiểm trần bộ nhớ. */
export function createBookingLimiter({ systemRules = SYSTEM_RULES, maxClients }: Limits = {}) {
  return createRateLimiter<BookingOperation>({
    clientRules: CLIENT_RULES,
    systemRules,
    maxClients,
  })
}

let limiter = createBookingLimiter()

export function takeSlot(operation: BookingOperation, client: string, now?: number): BookingSlot {
  return limiter.take(operation, client, now)
}

/** Lấy lượt cho request đang xử lý, theo địa chỉ khách do proxy tin cậy đặt. */
export function takeBookingSlot(
  operation: BookingOperation,
  requestHeaders: Pick<Headers, 'get'>,
): BookingSlot {
  const client = clientIpOf(requestHeaders)
  return takeSlot(operation, client.state === 'known' ? client.limitKey : UNKNOWN_CLIENT)
}

/** `429` của website cho route đặt phòng. Không gọi PMS, trình duyệt không tự gửi lại. */
export function bookingLimitedResponse(retryAfterSeconds: number): Response {
  return Response.json(
    { status: 'limited', retryAfterSeconds },
    {
      status: 429,
      headers: {
        'Retry-After': String(retryAfterSeconds),
        'Cache-Control': 'no-store',
        'X-Robots-Tag': 'noindex, nofollow, noarchive',
      },
    },
  )
}

/** Chỉ dùng trong test. */
export function resetBookingLimitsForTests(): void {
  limiter = createBookingLimiter()
}
