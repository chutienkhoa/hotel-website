import 'server-only'
import type { z } from 'zod'
import { attemptSecretConfigured } from '@/features/booking/seal'
import type { PmsFailure } from '@/lib/pms'
import { isJson, readBody, sameSite } from '@/lib/request/guard'
import { takeManageSlot, type ManageOperation } from './limit'
import type {
  CancelResponse,
  CloseResponse,
  DetailResponse,
  ExchangeResponse,
  LookupResponse,
} from './model'

// Biên chung của các cửa `POST /api/manage-booking/*` (FE-08/02 mục 3): cùng origin, JSON, cỡ thân, bí mật đã cấu
// hình, schema chặt, rồi giới hạn tần suất — tất cả TRƯỚC khi gọi PMS. Không ghi thân, cookie hay dữ liệu đặt phòng
// vào log; mọi phản hồi `no-store`, `noindex`, `no-referrer`.

export const MAX_MANAGE_BODY_BYTES = 4 * 1024
const DEFAULT_WAIT_SECONDS = 60

type ManageBody =
  LookupResponse | ExchangeResponse | DetailResponse | CancelResponse | CloseResponse

const STATUS: Partial<Record<ManageBody['status'], number>> = {
  invalid: 400,
  limited: 429,
  unavailable: 502,
}

export function reply(
  body: ManageBody,
  { cookie, status }: { cookie?: string; status?: number } = {},
): Response {
  return Response.json(body, {
    status: status ?? STATUS[body.status] ?? 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      'Referrer-Policy': 'no-referrer',
      ...(body.status === 'limited' ? { 'Retry-After': String(body.retryAfterSeconds) } : {}),
      ...(cookie === undefined ? {} : { 'Set-Cookie': cookie }),
    },
  })
}

type Accepted<T> = { data: T } | { refusal: Response }

type Options = {
  /** Trả lời khi thân không đúng hình dạng. */
  invalid?: () => Response
  /** Đóng phiên không cần bí mật: xóa cookie luôn phải làm được. */
  secretRequired?: boolean
}

export async function acceptManage<T>(
  request: Request,
  schema: z.ZodType<T>,
  {
    invalid = () => reply({ status: 'unavailable' }, { status: 400 }),
    secretRequired = true,
  }: Options = {},
): Promise<Accepted<T>> {
  const refused = (status: number) => ({ refusal: reply({ status: 'unavailable' }, { status }) })
  if (!sameSite(request)) return refused(403)
  if (!isJson(request)) return refused(415)
  const text = await readBody(request, MAX_MANAGE_BODY_BYTES)
  if (text === undefined) return refused(413)
  // Chưa cấu hình bí mật: đóng cửa TRƯỚC khi gọi PMS, để không gửi thư hay dùng mất liên kết mà không giữ được phiên.
  if (secretRequired && !attemptSecretConfigured()) return refused(503)
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    value = undefined
  }
  const parsed = schema.safeParse(value)
  return parsed.success ? { data: parsed.data } : { refusal: invalid() }
}

/** Phản hồi `429` của website khi khách hết lượt; vắng khi còn lượt. */
export function limitRefusal(operation: ManageOperation, request: Request): Response | undefined {
  const slot = takeManageSlot(operation, request.headers)
  return slot.allowed
    ? undefined
    : reply({ status: 'limited', retryAfterSeconds: slot.retryAfterSeconds })
}

/**
 * Một lời gọi PMS không thành công nghĩa là gì với thao tác vừa gửi: bị giới hạn (chưa xử lý), chắc chắn chưa xử
 * lý, hay không biết.
 */
export type Delivery =
  { kind: 'limited'; retryAfterSeconds: number } | { kind: 'not-processed' } | { kind: 'unknown' }

export function deliveryOf(failure: PmsFailure): Delivery {
  if (failure.kind === 'invalid-request') return { kind: 'not-processed' }
  if (failure.kind === 'transport') {
    return { kind: failure.sent === 'no' ? 'not-processed' : 'unknown' }
  }
  if (failure.kind === 'invalid-response') return { kind: 'unknown' }
  switch (failure.category) {
    case 'rate-limited':
      return {
        kind: 'limited',
        retryAfterSeconds: failure.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS,
      }
    case 'configuration':
    case 'programming':
    case 'invalid-input':
    case 'not-found':
      return { kind: 'not-processed' }
    default:
      return { kind: 'unknown' }
  }
}
