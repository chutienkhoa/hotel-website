// Trình duyệt gọi các cửa quản lý đặt phòng của website (FE-08). Mỗi thao tác của khách là một lời gọi; không tự gọi
// lại. Thân đi bằng `POST`, không có gì trên URL; cookie phiên do trình duyệt tự gửi, JavaScript không đọc được.

import type {
  CancelRequestBody,
  CancelResponse,
  CloseResponse,
  DetailRequestBody,
  DetailResponse,
  ExchangeRequestBody,
  ExchangeResponse,
  LookupRequestBody,
  LookupResponse,
} from '../model'

/** Dài hơn hạn của lời gọi lâu nhất phía server: hủy đọc chi tiết (10 s) rồi hủy (20 s). */
export const MANAGE_CLIENT_TIMEOUT_MS = 40_000
const DEFAULT_WAIT_SECONDS = 60

type Body = { status: string }

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Câu trả lời `ok` của cửa chi tiết phải kèm phiên đang xem và đặt phòng. */
const hasBooking = (value: Record<string, unknown>) =>
  value.status !== 'ok' ||
  (typeof value.viewId === 'string' &&
    isObject(value.booking) &&
    typeof value.expiresInSeconds === 'number')

/** Đủ trường để giao diện dùng; `limited` luôn có số giây chờ dương. */
function read<T extends Body>(
  value: unknown,
  statuses: readonly T['status'][],
  fallback: T,
  retryAfter: string | null,
  complete: (value: Record<string, unknown>) => boolean,
): T {
  if (!isObject(value) || !statuses.includes(value.status as T['status'])) return fallback
  if (value.status === 'limited') {
    const seconds = Number(value.retryAfterSeconds ?? retryAfter)
    return {
      status: 'limited',
      retryAfterSeconds: seconds > 0 ? Math.ceil(seconds) : DEFAULT_WAIT_SECONDS,
    } as Body as T
  }
  if (value.status === 'invalid' && !isObject(value.fields)) return fallback
  return complete(value) ? (value as T) : fallback
}

/** `fallback`: câu trả lời khi mất mạng, quá hạn hoặc phản hồi không phải của website. */
async function post<T extends Body>(
  action: string,
  body: object,
  statuses: readonly T['status'][],
  fallback: T,
  complete: (value: Record<string, unknown>) => boolean = () => true,
): Promise<T> {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), MANAGE_CLIENT_TIMEOUT_MS)
  try {
    const response = await fetch(`/api/manage-booking/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      credentials: 'same-origin',
      signal: controller.signal,
    })
    const retryAfter = response.headers.get('retry-after')
    return read(await response.json(), statuses, fallback, retryAfter, complete)
  } catch {
    return fallback
  } finally {
    clearTimeout(timer)
  }
}

export const requestLink = (body: LookupRequestBody) =>
  post<LookupResponse>('lookup', body, ['sent', 'invalid', 'limited', 'unavailable', 'unknown'], {
    status: 'unknown',
  })

/** Chỉ gọi qua `openLink` (`link-token.ts`), khi khách chủ động bấm. */
export const exchangeLink = (body: ExchangeRequestBody) =>
  post<ExchangeResponse>(
    'exchange',
    body,
    ['ok', 'link-invalid', 'limited', 'unavailable', 'unknown'],
    { status: 'unknown' },
  )

export const readBooking = (body: DetailRequestBody) =>
  post<DetailResponse>(
    'detail',
    body,
    ['ok', 'none', 'expired', 'limited', 'unavailable'],
    { status: 'unavailable' },
    hasBooking,
  )

export const cancelBooking = (body: CancelRequestBody) =>
  post<CancelResponse>(
    'cancel',
    body,
    [
      'cancelled',
      'refused',
      'pending',
      'unknown',
      'superseded',
      'none',
      'expired',
      'limited',
      'unavailable',
    ],
    { status: 'unknown' },
  )

export const closeSession = () =>
  post<CloseResponse>('close', {}, ['closed', 'unavailable'], { status: 'unavailable' })
