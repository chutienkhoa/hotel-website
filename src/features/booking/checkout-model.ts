// Hợp đồng giữa trình duyệt và ba cửa đặt phòng `POST /api/booking/{attempt,submit,status}` (FE-07/03).
// Tệp thuần: không import lớp PMS. Khóa chống trùng, `roomTypeCode`, mã lỗi gốc và `requestId` không có ở đây.

import type { ChallengeRefusal } from '@/features/anti-bot/actions'
import type { GuestDetails, GuestErrors } from './guest'
import type { BookingMode, StayRule } from './view-model'
import type { AppLocale } from '@/i18n/locales'

export type Locale = AppLocale

export type AttemptRequestBody = {
  /** Báo giá đã niêm phong do cửa báo giá trả (`QuoteView.token`). */
  token: string
  /** Khách đã đọc thông báo "vừa đặt phòng" và chủ động đặt thêm. */
  acknowledge?: boolean
}

export type SubmitRequestBody = {
  attemptId: string
  locale: Locale
  guest: GuestDetails
  /** D6: một ô đồng ý bắt buộc. Phiên bản chính sách đã chấp nhận nằm trong lần đặt. */
  consent: true
  /** Token Turnstile dùng một lần (FE-09 M4): mỗi lần gửi, kể cả gửi lại, một token mới. */
  turnstileToken?: string
}

export type StatusRequestBody = {
  /** Vắng sau khi tải lại trang: hỏi lần đặt đang giữ trong cookie. */
  attemptId?: string
  locale: Locale
  /** Tự kiểm tra cọc (PMS-SEPAY D8, M6): chỉ đọc đặt phòng đã ghi nhận, không gia hạn cookie. */
  watch?: true
}

export type DepositView =
  /** PMS nói không yêu cầu đặt cọc. */
  | { state: 'none' }
  /** PMS không gửi thông tin cọc: KHÔNG được hiểu là không cần cọc. */
  | { state: 'unknown' }
  /** Không có điều khoản cọc, hoặc cọc không còn áp dụng: không hiện gì và không kết luận đã trả hay chưa. */
  | { state: 'hidden' }
  | {
      state: 'required'
      status: 'AWAITING_DEPOSIT' | 'GRACE' | 'CANCEL_PENDING'
      amount: string
      /** Chỉ có khi đọc trạng thái hiện tại. */
      received?: string
      outstanding?: string
      deadlineAt: string
      graceEndsAt: string
      timeZone: string
      /** Vắng cả hai: không có hướng dẫn chuyển khoản, khách liên hệ khách sạn. */
      transferReference?: string
      /**
       * Chuỗi QR do PMS cấp, chỉ khi đọc trạng thái HIỆN TẠI của đặt phòng đang nhận cọc (PMS-WEB-03). Chuỗi mờ:
       * website không đọc, không dựng lại. Vắng: không có mã (cờ PMS tắt, thiếu BIN, hoặc không còn phải trả).
       */
      qrPayload?: string
      recipient?: {
        bankName: string
        /** Mã danh mục ngân hàng do PMS gửi (chỉ ở bản đọc hiện tại), để chọn logo. Vắng: biểu tượng chung. */
        bankCode?: string
        accountNumber: string
        accountHolder: string
        branch?: string
      }
    }
  | { state: 'paid'; amount: string; received: string }
  /** Đã hủy vì quá hạn cọc. Vắng `refund`: PMS không nêu khoản phải hoàn. */
  | {
      state: 'timed-out'
      amount: string
      received: string
      refund?: { amount: string; status: 'PENDING' | 'COMPLETED' }
    }

export type LifecycleStatus =
  'REJECTED' | 'EXPIRED' | 'CANCELLED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'NO_SHOW'

export type BookingResultView =
  | { kind: 'confirmed'; reference: string; total: string; deposit: DepositView }
  /**
   * Yêu cầu đặt phòng đang chờ, CHƯA xác nhận, chưa giữ phòng. `expiresAt` chỉ có ở câu trả lời lúc gửi; `total` chỉ
   * có khi đọc trạng thái hiện tại.
   */
  | { kind: 'request-received'; reference: string; total?: string; expiresAt?: string }
  | {
      kind: 'lifecycle'
      status: LifecycleStatus
      reference: string
      total: string
      deposit: DepositView
    }
  /** Đặt phòng đã được ghi nhận nhưng không đọc được trạng thái hiện tại. */
  | { kind: 'unverified'; reference?: string }

/** Từ chối xác định của PMS: không có đặt phòng; đặt lại cần báo giá mới. */
export type RefusalView =
  | {
      reason:
        | 'quote-expired'
        | 'quote-invalid'
        | 'policy-changed'
        | 'deposit-changed'
        | 'capacity'
        | 'other'
    }
  | { reason: 'price-changed'; newTotal?: string }
  | { reason: 'mode-changed'; mode?: BookingMode }
  | { reason: 'sold-out' | 'not-published'; slug?: string }
  | { reason: 'stay-rule'; rule: StayRule; limit: number }

type Limited = { status: 'limited'; retryAfterSeconds: number }
type Unavailable = { status: 'unavailable' }

export type AttemptResponse =
  | { status: 'ready'; attemptId: string }
  /** `expired`: báo giá hết hạn · `used`: báo giá này đã dùng cho một lần đặt đã kết thúc. */
  | { status: 'new-quote'; reason: 'expired' | 'used' }
  /** Lần đặt trước đã thành công; muốn đặt thêm phải gửi `acknowledge`. */
  | { status: 'previous-booked' }
  /** Lần đặt trước chưa rõ kết quả: chưa được tạo lần mới. */
  | { status: 'pending' }
  | { status: 'invalid' }
  | Limited
  | Unavailable

export type SubmitResponse =
  | { status: 'booked'; result: BookingResultView }
  | { status: 'refused'; refusal: RefusalView }
  /** `stay: 'past'`: PMS cho là ngày nhận đã qua; khách tìm lại. */
  | { status: 'invalid'; fields: GuestErrors; stay?: 'past' }
  | { status: 'pending' }
  /** Không biết PMS đã tạo đặt phòng hay chưa. */
  | { status: 'unknown' }
  /** Đã hết lượt gửi lại cho lần đặt này: kiểm trạng thái hoặc liên hệ khách sạn. */
  | { status: 'exhausted' }
  /** Lần đặt trong cookie không còn là lần của trang này. */
  | { status: 'superseded' }
  /** Không còn lần đặt nào trong cookie. */
  | { status: 'none' }
  | { status: 'previous-booked' }
  | { status: 'new-quote'; reason: 'used' }
  /** Khách sạn đang tạm không nhận đặt phòng trực tuyến. */
  | { status: 'closed' }
  /**
   * Chống bot từ chối: lần này KHÔNG gửi tới PMS, lần đặt giữ nguyên. `mayHaveBooked`: một lần gửi trước đó có thể
   * đã đặt được, nên không được hiểu là chưa có gì xảy ra.
   */
  | { status: 'challenge'; reason: ChallengeRefusal; mayHaveBooked?: true }
  | Limited
  | Unavailable

export type StatusResponse =
  | { status: 'booked'; result: BookingResultView }
  | { status: 'refused'; refusal: RefusalView }
  | { status: 'pending'; attemptId: string }
  | { status: 'unknown'; attemptId: string }
  /** PMS chưa ghi nhận kết quả: được gửi lại ĐÚNG nội dung cũ bằng cùng lần đặt. */
  | { status: 'retryable'; attemptId: string }
  | { status: 'exhausted'; attemptId: string }
  /** Chắc chắn không có đặt phòng cho lần này. */
  | { status: 'not-booked' }
  | { status: 'superseded' }
  | { status: 'none' }
  | { status: 'invalid' }
  | Limited
  | Unavailable
