import 'server-only'
import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { getServerConfig } from '@/lib/config/server'
import { quotePayload, type QuotePayload } from './quote-token'
import { seal, unseal } from './seal'

// Cookie của lần đặt phòng (ADR 034, FE-07/02 mục 4): nơi duy nhất còn nhớ một lần đặt sau khi trang tải lại.
// Không giữ trạng thái đặt phòng: trạng thái luôn đọc lại từ PMS.
// Mã hóa, `HttpOnly`, `SameSite=Strict`, chỉ gửi tới `/api/booking`; `Secure` khi website chạy HTTPS. Không chứa
// dữ liệu của khách và không chứa khóa chống đặt trùng (khóa được suy lại từ báo giá).

export const ATTEMPT_COOKIE = 'hb_attempt'
export const ATTEMPT_COOKIE_PATH = '/api/booking'
/** Chưa có kết quả cuối: giữ 24 giờ, ngắn hơn thời gian PMS giữ khóa (48 giờ). */
export const UNRESOLVED_SECONDS = 24 * 3600
/** Đã có kết quả cuối: đủ để xem lại màn hình kết quả. */
export const RESOLVED_SECONDS = 30 * 60
/** Chừa chỗ cho tên và thuộc tính trong trần 4096 byte của trình duyệt. */
export const MAX_COOKIE_VALUE = 3800

export type Resolution = 'booked' | 'refused' | 'not-booked'

const attemptSchema = z.strictObject({
  /** Mã ngẫu nhiên của lần đặt; trình duyệt được biết, không cho quyền gì ngoài cookie. */
  id: z.string().regex(/^[A-Za-z0-9_-]{22}$/),
  quote: quotePayload,
  createdAt: z.number().int().positive(),
  resolved: z.enum(['booked', 'refused', 'not-booked']).optional(),
  /** Mã đặt phòng công khai khi đã đặt được: vẫn nêu được mã lúc không đọc được trạng thái. */
  reference: z.string().min(1).max(32).optional(),
})

export type Attempt = z.infer<typeof attemptSchema>

export function newAttempt(quote: QuotePayload, now: number): Attempt {
  return { id: randomBytes(16).toString('base64url'), quote, createdAt: now }
}

function cookieValue(request: Request): string | undefined {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const at = part.indexOf('=')
    if (at > 0 && part.slice(0, at).trim() === ATTEMPT_COOKIE) return part.slice(at + 1).trim()
  }
  return undefined
}

/** Cookie bị sửa, hỏng hoặc niêm phong bằng bí mật khác thì coi như không có. */
export function readAttempt(request: Request): Attempt | undefined {
  const value = cookieValue(request)
  if (!value) return undefined
  const parsed = attemptSchema.safeParse(unseal('attempt', value))
  return parsed.success ? parsed.data : undefined
}

/** Giá trị cookie vừa cỡ: giỏ nhiều dòng thì bỏ slug trước (chỉ mất tên phòng trong thông báo hết phòng). */
function encode(attempt: Attempt): string {
  const full = seal('attempt', attempt)
  if (full !== undefined && full.length <= MAX_COOKIE_VALUE) return full
  const rooms = attempt.quote.rooms.map((room) => ({ ...room, slug: '' }))
  const short = seal('attempt', { ...attempt, quote: { ...attempt.quote, rooms } })
  if (short === undefined || short.length > MAX_COOKIE_VALUE) {
    // Không xảy ra trong giới hạn của schema (20 dòng, mã 64 ký tự); không bao giờ gửi cookie bị cắt.
    throw new Error('Booking attempt cookie unavailable')
  }
  return short
}

/** Giá trị header `Set-Cookie`. */
export function attemptCookie(attempt: Attempt): string {
  const secure = new URL(getServerConfig().canonicalOrigin).protocol === 'https:'
  const maxAge = attempt.resolved ? RESOLVED_SECONDS : UNRESOLVED_SECONDS
  return [
    `${ATTEMPT_COOKIE}=${encode(attempt)}`,
    `Path=${ATTEMPT_COOKIE_PATH}`,
    `Max-Age=${maxAge}`,
    'HttpOnly',
    'SameSite=Strict',
    ...(secure ? ['Secure'] : []),
  ].join('; ')
}
