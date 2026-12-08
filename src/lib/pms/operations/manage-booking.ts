import 'server-only'
import type { AppLocale } from '@/i18n/locales'
import { getLocalizationVersion } from '../config'
import { checkLegal } from '../localization'
import type { ManageDetailResponse } from '../contract/generated/manage-detail-response'
import type { ManageExchangeResponse } from '../contract/generated/manage-exchange-response'
import type { ManageLookupRequest } from '../contract/generated/manage-lookup-request'
import type { ManageLookupResponse } from '../contract/generated/manage-lookup-response'
import type { ErrorCode, ErrorDetails, NextStep } from '../errors'
import type { FieldProblem, PmsFailure, PmsRequestContext, PmsResult } from '../result'
import { callJson, toResult } from './execute'

// Manage Booking. Token liên kết và phiên là bí mật: chỉ đi qua body hoặc header, không bao giờ ở URL hay
// log. Mọi lỗi token là `410 MANAGE_TOKEN_INVALID` (`category: 'session-invalid'`). Route phía website tự
// đặt `no-store`, `noindex` và cookie phiên (FE-08).

/**
 * `POST /manage-booking/lookup`: xin liên kết qua email. `202` luôn giống nhau dù booking có khớp hay
 * không; không được suy ra gì thêm. Gửi email là thao tác ghi: không tự retry.
 */
export async function requestManageLink(
  request: ManageLookupRequest,
  context: PmsRequestContext = {},
): Promise<PmsResult<ManageLookupResponse>> {
  return toResult(
    await callJson(
      {
        operation: 'requestManageLink',
        body: { contract: 'manage-lookup-request', value: request },
      },
      context,
      'manage-lookup-response',
    ),
  )
}

/**
 * `POST /manage-booking/exchange`: đổi token liên kết (dùng một lần) lấy phiên. Mất phản hồi thì token có
 * thể đã bị tiêu: không gửi lại, khách xin liên kết mới.
 */
export async function exchangeManageToken(
  token: string,
  context: PmsRequestContext = {},
): Promise<PmsResult<ManageExchangeResponse>> {
  return toResult(
    await callJson(
      {
        operation: 'exchangeManageToken',
        body: { contract: 'manage-exchange-request', value: { token } },
      },
      context,
      'manage-exchange-response',
    ),
  )
}

/**
 * `GET /manage-booking/detail` bằng `X-Manage-Session`. Dữ liệu trả nguyên văn; `deposit: null` không
 * được hiểu là "không cần cọc". `page` (hợp đồng v2): chính sách hủy theo bản đã duyệt của ngôn ngữ đó, đúng
 * revision của đặt phòng; bằng chứng chấp thuận ở PMS không đổi.
 */
export async function getManageBooking(
  session: string,
  context: PmsRequestContext = {},
  page?: AppLocale,
): Promise<PmsResult<ManageDetailResponse>> {
  const localized = page !== undefined && getLocalizationVersion() === 2
  const result = toResult(
    await callJson(
      {
        operation: 'getManageBooking',
        headers: { manageSession: session },
        ...(localized ? { query: { locale: page, localizationVersion: '2' } } : {}),
      },
      context,
      'manage-detail-response',
    ),
  )
  if (!localized) return result
  return checkLegal(result, page, ({ booking: { cancellation } }) => [
    {
      field: 'cancellation.policyText',
      text: cancellation.policyText,
      textLocale: cancellation.policyTextLocale,
    },
  ])
}

export type CancellationOutcome =
  | { outcome: 'cancelled'; replayed: boolean }
  | {
      outcome: 'refused'
      code: ErrorCode
      details: ErrorDetails
      next: NextStep
      replayed: boolean
    }
  /** Phiên hết hạn hoặc sai: xin liên kết mới rồi xem lại `detail` trước khi thử hủy. */
  | { outcome: 'session-invalid' }
  | { outcome: 'in-progress'; retryAfterSeconds?: number }
  | { outcome: 'key-conflict' }
  | { outcome: 'invalid-request'; fields: string[] }
  | { outcome: 'invalid-input'; fields: FieldProblem[] }
  /** Chắc chắn chưa hủy. */
  | {
      outcome: 'not-processed'
      reason: 'rate-limited' | 'configuration' | 'payload-too-large' | 'not-sent'
      retryAfterSeconds?: number
    }
  /** Không biết đã hủy hay chưa: gửi lại CÙNG khóa (PMS replay an toàn). Không có đối soát cho hủy. */
  | { outcome: 'unknown'; failure: PmsFailure }

function wait(seconds: number | undefined): { retryAfterSeconds?: number } {
  return seconds === undefined ? {} : { retryAfterSeconds: seconds }
}

function cancelFailure(failure: PmsFailure): CancellationOutcome {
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
    case 'cancel-refused':
      return {
        outcome: 'refused',
        code: failure.code,
        details: failure.details,
        next: failure.next,
        replayed: failure.replayed,
      }
    case 'session-invalid':
      return { outcome: 'session-invalid' }
    case 'in-progress':
      return { outcome: 'in-progress', ...wait(retryAfterSeconds) }
    case 'key-conflict':
      return { outcome: 'key-conflict' }
    case 'invalid-input':
      return { outcome: 'invalid-input', fields: failure.fields }
    case 'rate-limited':
      return { outcome: 'not-processed', reason: 'rate-limited', ...wait(retryAfterSeconds) }
    case 'configuration':
      return { outcome: 'not-processed', reason: 'configuration' }
    case 'programming':
      return { outcome: 'not-processed', reason: 'payload-too-large' }
    default:
      return { outcome: 'unknown', failure }
  }
}

/**
 * `POST /manage-booking/cancel`, không có body. Đúng MỘT request; `idempotencyKey` do người gọi giữ.
 */
export async function cancelManageBooking(
  session: string,
  idempotencyKey: string,
  context: PmsRequestContext = {},
): Promise<CancellationOutcome> {
  const outcome = await callJson(
    { operation: 'cancelManageBooking', headers: { manageSession: session, idempotencyKey } },
    context,
    'manage-cancel-response',
  )
  if (outcome.kind === 'success') return { outcome: 'cancelled', replayed: outcome.meta.replayed }
  if (outcome.kind === 'failure') return cancelFailure(outcome.failure)
  return {
    outcome: 'unknown',
    failure: { kind: 'invalid-response', reason: 'status', status: outcome.meta.status },
  }
}
