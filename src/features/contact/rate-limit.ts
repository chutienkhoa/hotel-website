import 'server-only'

// Giới hạn lời nhắn website chuyển cho PMS (ADR 030): tối đa 5 mỗi phút cho cả instance, giữ trong bộ nhớ. Chưa
// theo từng khách (F9-CON-1, FE-09); chống spam này giữ nguyên khi FE-06.1 thêm địa chỉ khách. PMS còn giới hạn
// 20 lời nhắn mỗi giờ.

export const SENDS_PER_WINDOW = 5
const WINDOW_MS = 60_000

let sent: number[] = []

/** Lấy một lượt gửi; `false` khi đã hết lượt trong phút gần nhất. */
export function takeSendSlot(now = Date.now()): boolean {
  sent = sent.filter((time) => now - time < WINDOW_MS)
  if (sent.length >= SENDS_PER_WINDOW) return false
  sent.push(now)
  return true
}

/** Số giây (tối thiểu 1) tới khi có lượt gửi mới, cho header `Retry-After`. */
export function sendSlotWaitSeconds(now = Date.now()): number {
  const oldest = sent[0]
  if (oldest === undefined) return 1
  return Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000))
}

/** Chỉ dùng trong test. */
export function resetSendSlotsForTests(): void {
  sent = []
}
