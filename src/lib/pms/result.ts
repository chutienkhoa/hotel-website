import 'server-only'
import type { ErrorCategory, ErrorCode, ErrorDetails, NextStep } from './errors'

/** Ngôn ngữ của nội dung công bố (UI-02), trùng với locale của website. */
export type ContentLocale = 'vi' | 'en'

/** Tùy chọn của một lời gọi, giống nhau cho mọi operation. */
export type PmsRequestContext = {
  /**
   * Địa chỉ IP của khách do TẦNG TIN CẬY của website xác định (FE-09). Không bao giờ chép từ header do
   * trình duyệt gửi. Vắng thì không gửi `X-Forwarded-For`.
   */
  clientIp?: string
  /** Tín hiệu hủy của người gọi, gộp với timeout của operation. */
  signal?: AbortSignal
  /**
   * Chỉ cho đọc nội dung công bố: bỏ qua bộ nhớ (bản còn tươi và bản cũ), PMS luôn xác nhận. Dùng khi kết quả đi vào
   * một giao dịch (báo giá). Các operation khác không bao giờ dùng bộ nhớ nên bỏ qua trường này.
   */
  bypassCache?: boolean
}

/** Một trường PMS báo lỗi. `message` của PMS không đi ra khỏi adapter. */
export type FieldProblem = { field: string; code: string }

/** Chưa gửi gì tới PMS. `fields` là đường dẫn hoặc tên tham số, không có giá trị. */
export type InvalidRequestFailure = { kind: 'invalid-request'; fields: string[] }

/** PMS trả phong bì lỗi hợp lệ, mã và HTTP status khớp bảng. */
export type PmsErrorFailure = {
  kind: 'pms-error'
  code: ErrorCode
  status: number
  category: ErrorCategory
  next: NextStep
  retryable: boolean
  fields: FieldProblem[]
  details: ErrorDetails
  retryAfterSeconds?: number
  requestId: string
  /** `true` khi PMS trả lại câu trả lời đã lưu (`Idempotency-Replayed: true`). */
  replayed: boolean
}

export type InvalidResponseFailure = {
  kind: 'invalid-response'
  reason: 'status' | 'content-type' | 'json' | 'schema' | 'too-large' | 'redirect'
  status?: number
  requestId?: string
}

export type TransportFailure = {
  kind: 'transport'
  reason: 'timeout' | 'aborted' | 'connection'
  /** `no`: request chắc chắn chưa rời website. `unknown`: PMS có thể đã nhận và xử lý. */
  sent: 'no' | 'unknown'
}

export type PmsFailure =
  InvalidRequestFailure | PmsErrorFailure | InvalidResponseFailure | TransportFailure

export type PmsMeta = {
  requestId: string
  status: number
  replayed: boolean
  etag?: string
}

export type PmsResult<T> = { ok: true; data: T; meta: PmsMeta } | { ok: false; failure: PmsFailure }
