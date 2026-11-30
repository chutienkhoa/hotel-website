import 'server-only'
import { isIP } from 'node:net'

/** Header riêng của từng operation (FE-02/03 mục 2). Mọi giá trị đã được kiểm trước khi tới đây. */
export type OperationHeaders = {
  idempotencyKey?: string
  manageSession?: string
  previewToken?: string
  ifNoneMatch?: string
}

export type RequestHeadersInput = OperationHeaders & {
  serviceKey: string
  requestId: string
  accept: 'application/json' | 'image/webp'
  hasJsonBody: boolean
  clientIp?: string
}

/** Đúng mẫu PMS chấp nhận cho `X-Request-Id` (`PublicApiRequestIdFilter`). */
const REQUEST_ID = /^[A-Za-z0-9._~-]{1,64}$/

export function isSafeRequestId(value: string): boolean {
  return REQUEST_ID.test(value)
}

/** Token bí mật gửi bằng header: chỉ ASCII nhìn thấy được. Chặn trước để `fetch` không ném lỗi chứa giá trị. */
export function isHeaderToken(value: unknown): value is string {
  return typeof value === 'string' && /^[\x21-\x7E]+$/.test(value)
}

/** Giá trị `If-None-Match` (có thể gồm nhiều ETag): ASCII in được, không xuống dòng. */
export function isHeaderValue(value: unknown): value is string {
  return typeof value === 'string' && /^[\x20-\x7E]+$/.test(value)
}

/**
 * Địa chỉ khách chỉ được chuyển tiếp khi là ĐÚNG MỘT địa chỉ IP: không phải chuỗi `X-Forwarded-For` do
 * trình duyệt gửi, không tên miền, không cổng, không zone.
 */
export function isForwardableClientIp(value: unknown): value is string {
  return typeof value === 'string' && !value.includes('%') && isIP(value) !== 0
}

export function buildRequestHeaders(input: RequestHeadersInput): Record<string, string> {
  const headers: Record<string, string> = {
    'X-PMS-Service-Key': input.serviceKey,
    'X-Request-Id': input.requestId,
    Accept: input.accept,
  }
  if (input.hasJsonBody) headers['Content-Type'] = 'application/json'
  // PMS chỉ tin header này khi máy chủ website nằm trong `LOGIN_THROTTLE_TRUSTED_PROXIES`
  // (`ClientIpResolver`). Không có địa chỉ tin cậy thì không gửi, không bịa.
  if (input.clientIp !== undefined) headers['X-Forwarded-For'] = input.clientIp
  if (input.idempotencyKey !== undefined) headers['Idempotency-Key'] = input.idempotencyKey
  if (input.manageSession !== undefined) headers['X-Manage-Session'] = input.manageSession
  if (input.previewToken !== undefined) headers['X-Preview-Token'] = input.previewToken
  if (input.ifNoneMatch !== undefined) headers['If-None-Match'] = input.ifNoneMatch
  return headers
}
