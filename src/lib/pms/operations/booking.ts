import 'server-only'
import type { BookingStatusResponse } from '../contract/generated/booking-status-response'
import type { BookingSubmitRequest } from '../contract/generated/booking-submit-request'
import type { BookingSubmitResponse } from '../contract/generated/booking-submit-response'
import { isIdempotencyKey } from '../contract/validator'
import {
  ERROR_CATALOG,
  readErrorDetails,
  type ErrorCode,
  type ErrorDetails,
  type NextStep,
  type UnavailableReason,
} from '../errors'
import type { FieldProblem, PmsFailure, PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'

type Confirmed = Extract<BookingSubmitResponse, { outcome: 'CONFIRMED' }>
type RequiredDeposit = Extract<NonNullable<Confirmed['deposit']>, { required: true }>

/**
 * Trạng thái cọc của đặt phòng đã xác nhận. `unknown` khi PMS KHÔNG gửi khối `deposit`: tuyệt đối không
 * hiểu là "không cần cọc" (quyết định PO khi nghiệm thu GOV-04).
 */
export type DepositStatus =
  | { status: 'not-required' }
  | ({ status: 'required' } & Omit<RequiredDeposit, 'required'>)
  | { status: 'unknown' }

/**
 * Vì sao lời gọi này không để lại kết quả; gửi lại phải dùng CÙNG khóa và cùng nội dung.
 * Với submit (`rate-limited`, `configuration`, `payload-too-large`, `not-sent`): chính lần gửi đó không tới được
 * nghiệp vụ; nó không nói gì về các lần gửi trước của cùng khóa.
 * Với đối soát (`failed-retryable`, `not-found`): KHÔNG đủ để kết luận không có booking (khóa còn chạy lại được,
 * hoặc đã bị dọn). Feature quyết định theo hạn báo giá và thời gian PMS giữ khóa (ADR 034).
 */
export type NotProcessedReason =
  | 'rate-limited'
  | 'configuration'
  | 'payload-too-large'
  | 'not-sent'
  | 'failed-retryable'
  | 'not-found'

/** Kết quả của submit và của đối soát. Phân nhánh theo `outcome`, không theo HTTP status. */
export type BookingOutcome =
  | {
      outcome: 'confirmed'
      reservationReference: string
      totalAmount: string
      currency: Confirmed['currency']
      deposit: DepositStatus
      replayed: boolean
    }
  /** Booking Request đã được tiếp nhận, CHƯA được xác nhận. */
  | {
      outcome: 'request-received'
      reservationReference: string
      expiresAt: string
      replayed: boolean
    }
  /** Từ chối nghiệp vụ xác định. Ý định mới cần báo giá mới và khóa mới. */
  | {
      outcome: 'refused'
      code: ErrorCode
      details: ErrorDetails
      next: NextStep
      replayed: boolean
    }
  /** Đầu vào sai schema hoặc tên tham số: chưa gửi gì. */
  | { outcome: 'invalid-request'; fields: string[] }
  /** PMS trả `400 INVALID_INPUT`. */
  | { outcome: 'invalid-input'; fields: FieldProblem[] }
  | { outcome: 'not-processed'; reason: NotProcessedReason; retryAfterSeconds?: number }
  /** `503`: PMS ghi có thể thử lại; cùng khóa, cùng nội dung chạy lại được. */
  | { outcome: 'unavailable'; reason?: UnavailableReason; retryAfterSeconds?: number }
  /** Chờ `retryAfterSeconds` rồi đối soát. */
  | { outcome: 'in-progress'; retryAfterSeconds?: number }
  /** Khóa đã dùng cho nội dung khác: lỗi lập trình, không tự đổi khóa. */
  | { outcome: 'key-conflict' }
  /** Không biết PMS đã tạo booking hay chưa: đối soát CÙNG khóa; không báo thất bại, không khóa mới. */
  | { outcome: 'unknown'; failure: PmsFailure }

function depositStatus(deposit: Confirmed['deposit']): DepositStatus {
  if (deposit === undefined) return { status: 'unknown' }
  if (!deposit.required) return { status: 'not-required' }
  return {
    status: 'required',
    state: deposit.state,
    requiredAmount: deposit.requiredAmount,
    depositDeadlineAt: deposit.depositDeadlineAt,
    graceEndsAt: deposit.graceEndsAt,
    timeZone: deposit.timeZone,
    transferReference: deposit.transferReference,
    recipient: deposit.recipient,
    consequence: deposit.consequence,
  }
}

function accepted(body: BookingSubmitResponse, replayed: boolean): BookingOutcome {
  if (body.outcome === 'PENDING_APPROVAL') {
    return {
      outcome: 'request-received',
      reservationReference: body.reservationReference,
      expiresAt: body.expiresAt,
      replayed,
    }
  }
  return {
    outcome: 'confirmed',
    reservationReference: body.reservationReference,
    totalAmount: body.totalAmount,
    currency: body.currency,
    deposit: depositStatus(body.deposit),
    replayed,
  }
}

function wait(seconds: number | undefined): { retryAfterSeconds?: number } {
  return seconds === undefined ? {} : { retryAfterSeconds: seconds }
}

function submitFailure(failure: PmsFailure): BookingOutcome {
  if (failure.kind === 'invalid-request') {
    return { outcome: 'invalid-request', fields: failure.fields }
  }
  if (failure.kind === 'transport') {
    return failure.sent === 'no'
      ? { outcome: 'not-processed', reason: 'not-sent' }
      : { outcome: 'unknown', failure }
  }
  if (failure.kind === 'invalid-response') return { outcome: 'unknown', failure }

  const { category, retryAfterSeconds } = failure
  switch (category) {
    case 'refused':
      return {
        outcome: 'refused',
        code: failure.code,
        details: failure.details,
        next: failure.next,
        replayed: failure.replayed,
      }
    case 'invalid-input':
      return { outcome: 'invalid-input', fields: failure.fields }
    case 'rate-limited':
      return { outcome: 'not-processed', reason: 'rate-limited', ...wait(retryAfterSeconds) }
    case 'configuration':
      return { outcome: 'not-processed', reason: 'configuration' }
    // Chỉ `PAYLOAD_TOO_LARGE`: bị chặn trước nghiệp vụ.
    case 'programming':
      return { outcome: 'not-processed', reason: 'payload-too-large' }
    case 'unavailable':
      return {
        outcome: 'unavailable',
        ...(failure.details.reason === undefined ? {} : { reason: failure.details.reason }),
        ...wait(retryAfterSeconds),
      }
    case 'in-progress':
      return { outcome: 'in-progress', ...wait(retryAfterSeconds) }
    case 'key-conflict':
      return { outcome: 'key-conflict' }
    // `INTERNAL_ERROR` và mọi mã không thuộc submit: không khẳng định được điều gì.
    default:
      return { outcome: 'unknown', failure }
  }
}

/**
 * `POST /bookings` (`201` cho cả `CONFIRMED` lẫn `PENDING_APPROVAL`). Đúng MỘT request; không retry, không
 * sinh khóa. `idempotencyKey` do người gọi giữ cùng ý định đặt phòng (FE-07).
 */
export async function submitBooking(
  request: BookingSubmitRequest,
  idempotencyKey: string,
  context: PmsRequestContext = {},
): Promise<BookingOutcome> {
  const outcome = await callJson(
    {
      operation: 'submitBooking',
      headers: { idempotencyKey },
      body: { contract: 'booking-submit-request', value: request },
    },
    context,
    'booking-submit-response',
  )
  if (outcome.kind === 'success') return accepted(outcome.data, outcome.meta.replayed)
  if (outcome.kind === 'failure') return submitFailure(outcome.failure)
  // `304` không được chấp nhận cho operation này nên không xảy ra; vẫn an toàn nếu xảy ra.
  return {
    outcome: 'unknown',
    failure: { kind: 'invalid-response', reason: 'status', status: outcome.meta.status },
  }
}

/** Đặt phòng HIỆN TẠI của một lần gửi. */
export type CurrentBooking = Extract<BookingStatusResponse, { state: 'AVAILABLE' }>['booking']

/**
 * `GET /bookings/status` (PMS-WEB-04): đặt phòng hiện tại của lần gửi mang khóa này; khóa chỉ đi trong header.
 * Đúng một request, chỉ đọc. `NOT_AVAILABLE` KHÔNG có nghĩa là không có đặt phòng.
 */
export async function getBookingStatus(
  idempotencyKey: string,
  context: PmsRequestContext = {},
): Promise<PmsResult<BookingStatusResponse>> {
  return toResult(
    await callJson(
      { operation: 'getBookingStatus', headers: { idempotencyKey } },
      context,
      'booking-status-response',
    ),
  )
}

/**
 * `GET /bookings/reconcile`: hỏi số phận của một lần submit bằng chính khóa của nó. Đúng một request;
 * người gọi quyết định hỏi lại (gợi ý M0: cách 2 giây, tối đa 5 lần khi `in-progress`). Đối soát lỗi thì
 * kết quả vẫn là `unknown`.
 */
export async function reconcileBooking(
  idempotencyKey: string,
  context: PmsRequestContext = {},
): Promise<BookingOutcome> {
  const outcome = await callJson(
    {
      operation: 'reconcileBooking',
      query: { idempotencyKey },
      invalidFields: isIdempotencyKey(idempotencyKey) ? [] : ['idempotencyKey'],
    },
    context,
    'reconcile-response',
  )
  if (outcome.kind !== 'success') {
    if (outcome.kind === 'failure') {
      const { failure } = outcome
      return failure.kind === 'invalid-request'
        ? { outcome: 'invalid-request', fields: failure.fields }
        : { outcome: 'unknown', failure }
    }
    return {
      outcome: 'unknown',
      failure: { kind: 'invalid-response', reason: 'status', status: outcome.meta.status },
    }
  }
  const result = outcome.data
  switch (result.state) {
    case 'SUCCEEDED':
      return accepted(result.response.body, false)
    case 'REJECTED': {
      const { code, details } = result.response.body.error
      return {
        outcome: 'refused',
        code,
        details: readErrorDetails(details),
        next: ERROR_CATALOG[code].next,
        replayed: false,
      }
    }
    case 'PROCESSING':
      return { outcome: 'in-progress' }
    case 'FAILED_RETRYABLE':
      return { outcome: 'not-processed', reason: 'failed-retryable' }
    case 'NOT_FOUND':
      return { outcome: 'not-processed', reason: 'not-found' }
  }
}
