import 'server-only'

// Giới hạn lời nhắn website chuyển cho PMS (ADR 030): tối đa 5 mỗi phút cho cả instance, giữ trong bộ nhớ. Chưa
// theo từng khách vì website chưa có địa chỉ khách tin cậy (OPS-2, FE-09). Bảo vệ bộ đếm 60 lời gọi/phút mà
// mọi trang đang dùng chung; PMS còn giới hạn 20 lời nhắn mỗi giờ.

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

/** Chỉ dùng trong test. */
export function resetSendSlotsForTests(): void {
  sent = []
}
