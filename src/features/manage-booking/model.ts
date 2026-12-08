// Hợp đồng giữa trình duyệt và các cửa quản lý đặt phòng của website (FE-08/02 mục 3), và view model của một đặt
// phòng. Tệp thuần: chỉ có kiểu, dùng được ở client và server. Không trường nào ngoài dữ liệu công khai của PMS.

import type { ManageDetailResponse } from '@/lib/pms'
import type { AppLocale } from '@/i18n/locales'

export type Locale = AppLocale

export type ManageStatus = ManageDetailResponse['booking']['status']

/**
 * Cách trình bày suy từ trường PMS trả (FE-08/01 mục 5). KHÔNG phải trạng thái nghiệp vụ mới: nhãn trạng thái vẫn là
 * `status` của PMS.
 */
export type ManagePresentation =
  | 'request-waiting'
  /** Vẫn `PENDING_APPROVAL` nhưng đã tới hạn xử lý mà PMS chưa chốt. */
  | 'request-overdue'
  | 'confirmed'
  | 'deposit-awaiting'
  | 'deposit-grace'
  | 'deposit-cancel-pending'
  | 'deposit-paid'
  | 'rejected'
  | 'expired'
  | 'cancelled'
  | 'cancelled-deposit-timeout'
  | 'checked-in'
  | 'checked-out'
  | 'no-show'

/** Mốc thời gian viết theo múi giờ PMS nêu cho đúng mốc đó. Không có múi giờ thì không có trường này. */
export type HotelTime = { text: string; zone: string }

/**
 * Các hạn của đặt phòng viết theo giờ khách sạn (PMS-WEB-08), theo `booking.timeZone` của PMS. Chỉ có khi PMS nêu múi giờ
 * dùng được; mốc nào không áp dụng cho trạng thái đặt phòng thì vắng. Website chỉ định dạng, không tính hạn.
 */
export type ManageDeadlines = {
  /** Hạn hủy miễn phí: đặt phòng đã xác nhận mà PMS cho phép hủy. */
  freeCancellation?: HotelTime
  /** Hạn khách sạn xử lý yêu cầu: yêu cầu còn chờ. */
  requestExpires?: HotelTime
  /** Lúc khách sạn xử lý yêu cầu: đã từ chối, hết hạn hoặc đã duyệt. */
  requestDecided?: HotelTime
}

export type ManageTransfer = {
  reference: string
  bankName: string
  /** Mã danh mục ngân hàng do PMS gửi, để chọn logo. Vắng: biểu tượng chung. */
  bankCode?: string
  accountNumber: string
  accountHolder: string
  branch?: string
  /** Chuỗi QR do PMS cấp trong phản hồi hiện tại (PMS-WEB-03); chuỗi mờ, vắng khi PMS không phát mã. */
  qrPayload?: string
}

type Amounts = { total: string; required: string; received: string }
type Open = Amounts & { outstanding: string; deadline?: HotelTime; graceEnds?: HotelTime }

/** Trạng thái cọc HIỆN TẠI do PMS trả. Vắng KHÔNG có nghĩa là không cần đặt cọc. */
export type ManageDeposit =
  /** `transfer` vắng: liên hệ khách sạn để nhận hướng dẫn chuyển khoản. */
  | (Open & { state: 'awaiting' | 'grace'; transfer?: ManageTransfer })
  /** Đã hết thời gian nhận cọc: không mời chuyển khoản nữa. */
  | (Open & { state: 'cancel-pending' })
  | (Amounts & { state: 'paid' })
  | (Amounts & {
      state: 'cancelled-timeout'
      refund?: { amount: string; status: 'pending' | 'completed' }
    })

/**
 * Một loại phòng của đặt phòng. `name` và `quantity` luôn có. Các trường còn lại lấy từ danh sách loại phòng đang công
 * bố; không nhận ra loại phòng thì vắng hết.
 */
export type ManageRoom = {
  name: string
  quantity: number
  /** Có slug thì mới có liên kết xem chi tiết phòng. */
  slug?: string
  /** Sức chứa tối đa của một phòng. */
  capacity?: number
  /** Diện tích, m². */
  area?: number
  image?: { src: string; alt: string }
}

export type ManageBookingView = {
  reference: string
  status: ManageStatus
  presentation: ManagePresentation
  guestName?: string
  stay: {
    checkIn: string
    checkOut: string
    checkInText: string
    checkOutText: string
    nights: number
    adults: number
    children: number
  }
  rooms: ManageRoom[]
  total: string
  cancellation: {
    /** Đúng cờ của PMS; website không tự xét điều kiện hủy. */
    available: boolean
    /** Điều khoản khách đã chấp nhận; PMS chỉ có bản tiếng Việt. */
    /** `lang`: chữ đang là bản gốc tiếng Việt trên trang ngôn ngữ khác. */
    policy?: { text: string; lang?: 'vi' }
  }
  /** Đi theo luồng Booking Request (kể cả sau khi đã được duyệt). */
  fromRequest: boolean
  /** Vắng khi PMS không nêu múi giờ dùng được hoặc không có hạn nào áp dụng. */
  deadlines?: ManageDeadlines
  deposit?: ManageDeposit
}

export type Limited = { status: 'limited'; retryAfterSeconds: number }

export type LookupField = 'reference' | 'email'
export type LookupError = 'required' | 'invalid' | 'tooLong'
export type LookupErrors = Partial<Record<LookupField, LookupError>>

export type LookupRequestBody = { reference: string; email: string }
export type LookupResponse =
  /** PMS đã nhận yêu cầu. KHÔNG cho biết có đặt phòng khớp hay có thư được gửi. */
  | { status: 'sent' }
  | { status: 'invalid'; fields: LookupErrors }
  | Limited
  /** Chắc chắn chưa gửi yêu cầu. */
  | { status: 'unavailable' }
  /** Không biết PMS đã nhận hay chưa; không tự gửi lại. */
  | { status: 'unknown' }

export type ExchangeRequestBody = { token: string }
export type ExchangeResponse =
  | { status: 'ok' }
  /** Sai, hết hạn hoặc đã dùng: một câu trả lời, không phân biệt. */
  | { status: 'link-invalid' }
  | Limited
  /** Chắc chắn liên kết chưa bị dùng. */
  | { status: 'unavailable' }
  /** Liên kết có thể đã bị dùng; không tự gửi lại. */
  | { status: 'unknown' }

/** `watch: true`: lần tự kiểm tra cọc (chỉ trạng thái); máy chủ bỏ phần danh mục loại phòng, màn giữ phần đó từ lần đọc đầy đủ. */
export type DetailRequestBody = { locale: Locale; watch?: boolean }
export type DetailResponse =
  | {
      status: 'ok'
      /** Mã của phiên đang xem (không bí mật, không phải dữ liệu đặt phòng); thao tác hủy phải gửi lại. */
      viewId: string
      expiresInSeconds: number
      booking: ManageBookingView
      /** Phiên này đã gửi yêu cầu hủy mà chưa biết kết quả: khách được kiểm tra lại hoặc gửi lại đúng yêu cầu đó. */
      cancelUnresolved: boolean
    }
  /** Chưa xác minh trên trình duyệt này. */
  | { status: 'none' }
  | { status: 'expired' }
  | Limited
  | { status: 'unavailable' }

export type CancelRequestBody = { viewId: string; confirm: true }
export type CancelRefusal = 'not-cancellable' | 'not-available' | 'window-passed'
export type CancelResponse =
  /** CHỈ khi PMS xác nhận đã hủy. */
  | { status: 'cancelled' }
  | { status: 'refused'; reason: CancelRefusal }
  | { status: 'pending'; retryAfterSeconds?: number }
  /** Chưa biết đã hủy hay chưa: đọc lại chi tiết; gửi lại thì server dùng lại cùng khóa. */
  | { status: 'unknown' }
  /** Phiên trên trình duyệt đã đổi sang đặt phòng khác: không hủy gì, đọc lại chi tiết. */
  | { status: 'superseded' }
  | { status: 'none' }
  | { status: 'expired' }
  | Limited
  /** Chắc chắn yêu cầu này chưa được thực hiện. */
  | { status: 'unavailable' }

export type CloseResponse = { status: 'closed' } | { status: 'unavailable' }
