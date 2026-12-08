import 'server-only'
import type { BookingOutcome } from '@/lib/pms'
import type { Attempt } from './attempt-cookie'
import type { LedgerView, SendEffect } from './ledger'

// Quy tắc khôi phục (ADR 034, FE-07/02 mục 7). Hàm thuần. Nguyên tắc: khi chưa chắc PMS có tạo đặt phòng hay
// không thì không được tạo khóa mới.

/** Chừa cho độ lệch đồng hồ giữa website và PMS sau `expiresAt` của báo giá. */
export const EXPIRY_MARGIN_MS = 2 * 60_000
/** Ngắn hơn thời gian PMS giữ khóa (48 giờ): sau đó "không thấy" có thể chỉ là bản ghi đã bị dọn. */
export const DEFINITIVE_WINDOW_MS = 47 * 3_600_000

/** Sổ của tiến trình đủ để khẳng định chưa lần gửi nào có thể đã tạo đặt phòng: không cần hỏi PMS. */
export const ledgerRulesOutBooking = (view: LedgerView): boolean =>
  view.complete && !view.inflight && !view.possiblyBooked

/** Một lần gửi trước đó có thể đã tạo đặt phòng (hoặc sổ không biết). */
export const earlierSendMayHaveBooked = (view: LedgerView): boolean =>
  view.possiblyBooked || !view.complete

/**
 * Khi PMS đối soát trả `NOT_FOUND` hoặc `FAILED_RETRYABLE`, hai câu trả lời đó RIÊNG CHÚNG chưa chứng minh được
 * gì. Chỉ kết luận "không có đặt phòng" khi thêm: báo giá đã hết hạn đủ lâu (mọi lần chạy bắt đầu sau đó đều bị
 * PMS từ chối `QUOTE_EXPIRED`, lần đang chạy dở thì PMS trả `PROCESSING`) và PMS còn giữ khóa.
 */
export function surelyNotBooked(
  attempt: Pick<Attempt, 'quote' | 'createdAt'>,
  now: number,
): boolean {
  return (
    now > attempt.quote.expiresAt + EXPIRY_MARGIN_MS &&
    now < attempt.createdAt + DEFINITIVE_WINDOW_MS
  )
}

/** Kết quả không rõ, hoặc gửi bị lỗi bất thường: giả định xấu nhất. */
export const UNCLEAR_EFFECT: SendEffect = { consumed: true, possiblyBooked: true }

/** Một lần gửi đã để lại điều gì ở PMS. */
export function sendEffect(outcome: BookingOutcome): SendEffect {
  switch (outcome.outcome) {
    case 'confirmed':
    case 'request-received':
    case 'unknown':
      return UNCLEAR_EFFECT
    // PMS từ chối trước khi chạy: khóa đang được giữ bởi lần khác.
    case 'in-progress':
    case 'key-conflict':
      return { consumed: false, possiblyBooked: true }
    // Từ chối xác định và "chạy lại được": đã dùng một lượt, không có đặt phòng.
    case 'refused':
    case 'unavailable':
      return { consumed: true, possiblyBooked: false }
    // Chưa tới nghiệp vụ.
    case 'invalid-request':
    case 'invalid-input':
    case 'not-processed':
      return { consumed: false, possiblyBooked: false }
  }
}
