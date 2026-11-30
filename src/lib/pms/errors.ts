import 'server-only'
import type { AvailabilitySearchResponse } from './contract/generated/availability-search-response'
import type { ErrorEnvelope } from './contract/generated/error-envelope'
import type { QuoteResponse } from './contract/generated/quote-response'

export type ErrorCode = ErrorEnvelope['error']['code']

/** Nhóm adapter (FE-02/03 mục 3). */
export type ErrorCategory =
  | 'invalid-input'
  | 'configuration'
  | 'not-found'
  | 'unexpected'
  | 'programming'
  | 'refused'
  | 'key-conflict'
  | 'in-progress'
  | 'cancel-refused'
  | 'session-invalid'
  | 'rate-limited'
  | 'unavailable'
  | 'internal'

/** Gợi ý bước tiếp theo cho feature. KHÔNG phải chuỗi hiển thị. */
export type NextStep =
  | 'fix-fields'
  | 'report-operations'
  | 'show-not-found'
  | 'report'
  | 'fix-application'
  | 'choose-again'
  | 'review-price'
  | 'confirm-mode'
  | 'review-cancellation-terms'
  | 'review-deposit-terms'
  | 'new-quote'
  | 'change-rooms-or-guests'
  | 'change-stay'
  | 'keep-key'
  | 'wait-and-reconcile'
  | 'show-by-status'
  | 'contact-hotel'
  | 'request-new-link'
  | 'wait-retry-after'
  | 'booking-paused'
  | 'check-outcome'

export type ErrorSpec = { status: number; category: ErrorCategory; next: NextStep }

/**
 * 26 mã lỗi. `status` theo bảng của PMS (`PublicApiErrorEnvelope`) và `fixtures/manifest.json` (có test
 * đối chiếu). `retryable` không lặp ở đây: schema canonical đã ép giá trị theo mã.
 */
export const ERROR_CATALOG: Record<ErrorCode, ErrorSpec> = {
  INVALID_INPUT: { status: 400, category: 'invalid-input', next: 'fix-fields' },
  UNAUTHENTICATED: { status: 401, category: 'configuration', next: 'report-operations' },
  FORBIDDEN: { status: 403, category: 'configuration', next: 'report-operations' },
  NOT_FOUND: { status: 404, category: 'not-found', next: 'show-not-found' },
  // Có trong enum để tương thích; PMS không sinh mã này.
  BOOKING_NOT_FOUND: { status: 404, category: 'unexpected', next: 'report' },
  PAYLOAD_TOO_LARGE: { status: 413, category: 'programming', next: 'fix-application' },
  SOLD_OUT: { status: 409, category: 'refused', next: 'choose-again' },
  PRICE_CHANGED: { status: 409, category: 'refused', next: 'review-price' },
  MODE_CHANGED: { status: 409, category: 'refused', next: 'confirm-mode' },
  POLICY_CHANGED: { status: 409, category: 'refused', next: 'review-cancellation-terms' },
  DEPOSIT_POLICY_CHANGED: { status: 409, category: 'refused', next: 'review-deposit-terms' },
  QUOTE_EXPIRED: { status: 409, category: 'refused', next: 'new-quote' },
  QUOTE_INVALID: { status: 422, category: 'refused', next: 'new-quote' },
  ROOM_TYPE_NOT_PUBLISHED: { status: 422, category: 'refused', next: 'choose-again' },
  CAPACITY_EXCEEDED: { status: 422, category: 'refused', next: 'change-rooms-or-guests' },
  STAY_RULE_VIOLATION: { status: 422, category: 'refused', next: 'change-stay' },
  IDEMPOTENCY_KEY_REUSED: { status: 409, category: 'key-conflict', next: 'keep-key' },
  REQUEST_IN_PROGRESS: { status: 409, category: 'in-progress', next: 'wait-and-reconcile' },
  RESERVATION_NOT_CANCELLABLE: { status: 409, category: 'cancel-refused', next: 'show-by-status' },
  CANCELLATION_WINDOW_PASSED: { status: 409, category: 'cancel-refused', next: 'contact-hotel' },
  CANCELLATION_NOT_AVAILABLE: { status: 409, category: 'cancel-refused', next: 'contact-hotel' },
  MANAGE_TOKEN_INVALID: { status: 410, category: 'session-invalid', next: 'request-new-link' },
  RATE_LIMITED: { status: 429, category: 'rate-limited', next: 'wait-retry-after' },
  BOOKING_UNAVAILABLE: { status: 503, category: 'unavailable', next: 'booking-paused' },
  CONTACT_UNAVAILABLE: { status: 503, category: 'unavailable', next: 'contact-hotel' },
  INTERNAL_ERROR: { status: 500, category: 'internal', next: 'check-outcome' },
}

export type StayRule = 'MIN_STAY' | 'MAX_STAY' | 'MIN_LEAD_TIME' | 'MAX_ROOMS'
export type UnavailableReason =
  | 'SOURCE_NOT_CONFIGURED'
  | 'BOOKING_DISABLED'
  | 'DEPOSIT_ACCOUNT_NOT_CONFIGURED'
  | 'DEPOSIT_AUTO_CANCEL_NOT_OPERATIONAL'

/** `error.details` có kiểu. Schema ép đúng trường theo mã; kiểu sinh ra không diễn đạt được (`if/then`). */
export type ErrorDetails = {
  roomTypeCode?: string
  newTotal?: string
  currency?: AvailabilitySearchResponse['currency']
  currentMode?: QuoteResponse['quote']['bookingMode']
  currentRevision?: number
  status?: string
  rule?: StayRule
  limit?: number
  reason?: UnavailableReason
}

// Các tập giá trị dưới đây phản chiếu enum của schema; test đối chiếu với tệp canonical.
export const CURRENCY_VALUES: AvailabilitySearchResponse['currency'][] = ['VND', 'USD']
export const BOOKING_MODE_VALUES: QuoteResponse['quote']['bookingMode'][] = ['INSTANT', 'REQUEST']
export const STAY_RULE_VALUES: StayRule[] = ['MIN_STAY', 'MAX_STAY', 'MIN_LEAD_TIME', 'MAX_ROOMS']
export const UNAVAILABLE_REASON_VALUES: UnavailableReason[] = [
  'SOURCE_NOT_CONFIGURED',
  'BOOKING_DISABLED',
  'DEPOSIT_ACCOUNT_NOT_CONFIGURED',
  'DEPOSIT_AUTO_CANCEL_NOT_OPERATIONAL',
]

/** Đọc `details` ĐÃ qua schema bằng type guard (không ép kiểu); chỉ các trường đã biết đi ra ngoài. */
export function readErrorDetails(details: object): ErrorDetails {
  const source = new Map<string, unknown>(Object.entries(details))
  const result: ErrorDetails = {}
  const text = (key: string) => {
    const value = source.get(key)
    return typeof value === 'string' ? value : undefined
  }
  const integer = (key: string) => {
    const value = source.get(key)
    return typeof value === 'number' ? value : undefined
  }
  const roomTypeCode = text('roomTypeCode')
  if (roomTypeCode !== undefined) result.roomTypeCode = roomTypeCode
  const newTotal = text('newTotal')
  if (newTotal !== undefined) result.newTotal = newTotal
  const currency = CURRENCY_VALUES.find((item) => item === source.get('currency'))
  if (currency) result.currency = currency
  const currentMode = BOOKING_MODE_VALUES.find((item) => item === source.get('currentMode'))
  if (currentMode) result.currentMode = currentMode
  const currentRevision = integer('currentRevision')
  if (currentRevision !== undefined) result.currentRevision = currentRevision
  const status = text('status')
  if (status !== undefined) result.status = status
  const rule = STAY_RULE_VALUES.find((item) => item === source.get('rule'))
  if (rule) result.rule = rule
  const limit = integer('limit')
  if (limit !== undefined) result.limit = limit
  const reason = UNAVAILABLE_REASON_VALUES.find((item) => item === source.get('reason'))
  if (reason) result.reason = reason
  return result
}
