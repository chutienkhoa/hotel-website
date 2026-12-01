import 'server-only'
import { clientIpOf } from '@/lib/request/pms-context'

// Giới hạn đặt phòng phía website (FE-06.1, ADR 032, FE-06/08 mục 5): theo khách, rồi trần cho cả website. Giữ trong
// bộ nhớ của MỘT instance; chạy nhiều instance thì mỗi instance đếm riêng. Không thay giới hạn nào của PMS.
// Route tìm phòng (FE-06.4), báo giá (FE-06.6) và ba cửa đặt phòng (FE-07) gọi `takeBookingSlot` trước khi gọi PMS.

export type BookingOperation = 'availability' | 'quote' | 'attempt' | 'submit' | 'status'

type Rule = { limit: number; windowMs: number }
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
 * Cả website: tối đa 100 × 2 + 30 × 3 = 290 lời gọi PMS mỗi phút cho tìm và báo giá, thêm 30 + 15 + 60 = 105 cho
 * đặt phòng (mỗi lượt nhiều nhất một lời gọi): 395, chừa lại hơn một phần ba trần 600 cho việc xem trang.
 */
export const SYSTEM_RULES: Record<BookingOperation, readonly Rule[]> = {
  availability: [{ limit: 100, windowMs: MINUTE }],
  quote: [{ limit: 30, windowMs: MINUTE }],
  attempt: [{ limit: 30, windowMs: MINUTE }],
  submit: [{ limit: 15, windowMs: MINUTE }],
  status: [{ limit: 60, windowMs: MINUTE }],
}

/**
 * Trần số khóa theo khách (mỗi khách một khóa cho mỗi thao tác). Chỉ lượt được nhận mới tạo khóa nên trần chung đã giữ
 * bộ nhớ nhỏ hơn nhiều (khoảng 2.000 khóa); trần này là chốt chặn nếu các mức được nâng lên.
 */
export const MAX_CLIENT_KEYS = 10_000
const SWEEP_MS = MINUTE

/** Khách không xác định được (chưa cấu hình proxy hoặc proxy không gửi) dùng chung một bộ đếm. */
export const UNKNOWN_CLIENT = 'unknown'
const OVERFLOW_CLIENT = 'overflow'

/** Một cửa sổ cố định. */
type Window = { start: number; count: number }
type Entry = { windows: Window[]; expiresAt: number }

function current(rules: readonly Rule[], stored: Window[] | undefined, now: number): Window[] {
  return rules.map((rule, index) => {
    const window = stored?.[index]
    return window && now < window.start + rule.windowMs ? window : { start: now, count: 0 }
  })
}

/** Số giây phải chờ vì các cửa sổ đã đầy; 0 nếu còn chỗ. */
function wait(rules: readonly Rule[], windows: Window[], now: number): number {
  return Math.max(
    0,
    ...rules.map((rule, index) => {
      const window = windows[index]
      if (!window || window.count < rule.limit) return 0
      return Math.max(1, Math.ceil((window.start + rule.windowMs - now) / 1000))
    }),
  )
}

const counted = (windows: Window[]) =>
  windows.map(({ start, count }) => ({ start, count: count + 1 }))

export type BookingSlot = { allowed: true } | { allowed: false; retryAfterSeconds: number }

type Limits = {
  systemRules?: Record<BookingOperation, readonly Rule[]>
  maxClients?: number
}

/** Một bộ đếm độc lập. Ứng dụng dùng một bộ duy nhất (`takeSlot`); tham số chỉ để kiểm trần bộ nhớ. */
export function createBookingLimiter({
  systemRules = SYSTEM_RULES,
  maxClients = MAX_CLIENT_KEYS,
}: Limits = {}) {
  const clients = new Map<string, Entry>()
  const system = new Map<BookingOperation, Window[]>()
  let nextSweep = 0

  /** Bỏ các khách mà mọi cửa sổ đã hết hạn. */
  function sweep(now: number): void {
    for (const [key, entry] of clients) if (now >= entry.expiresAt) clients.delete(key)
    nextSweep = now + SWEEP_MS
  }

  function entryKey(operation: BookingOperation, client: string, now: number): string {
    const key = `${operation}|${client}`
    if (clients.has(key) || clients.size < maxClients) return key
    sweep(now)
    // Bộ nhớ đầy khách còn hạn: khách mới dùng chung một khóa tràn thay vì làm bộ nhớ tăng vô hạn.
    return clients.size < maxClients ? key : `${operation}|${OVERFLOW_CLIENT}`
  }

  /**
   * Lấy một lượt cho một khách. Bị từ chối thì không bộ đếm nào tăng (kể cả trần chung): khách vượt mức không làm
   * mất lượt của khách khác.
   */
  function take(operation: BookingOperation, client: string, now = Date.now()): BookingSlot {
    if (now >= nextSweep) sweep(now)
    const key = entryKey(operation, client, now)
    const clientRules = CLIENT_RULES[operation]
    const shared = systemRules[operation]
    const mine = current(clientRules, clients.get(key)?.windows, now)
    const total = current(shared, system.get(operation), now)
    const retryAfterSeconds = Math.max(wait(clientRules, mine, now), wait(shared, total, now))
    if (retryAfterSeconds > 0) return { allowed: false, retryAfterSeconds }

    const windows = counted(mine)
    const expiresAt = Math.max(
      ...windows.map((window, index) => window.start + (clientRules[index]?.windowMs ?? 0)),
    )
    clients.set(key, { windows, expiresAt })
    system.set(operation, counted(total))
    return { allowed: true }
  }

  /** `size`: số khóa đang giữ trong bộ nhớ. */
  return { take, size: () => clients.size }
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
