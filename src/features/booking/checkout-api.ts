import 'server-only'
import { z } from 'zod'
import { isJson, readBody, sameSite } from '@/lib/request/guard'
import type { AttemptResponse, StatusResponse, SubmitResponse } from './checkout-model'
import { checkGuest, type GuestDetails } from './guest'
import { bookingLimitedResponse, takeBookingSlot, type BookingOperation } from './limit'
import { attemptSecretConfigured } from './seal'
import { LOCALE_CODES, type AppLocale } from '@/i18n/locales'

// Biên chung của `POST /api/booking/{attempt,submit,status}` (FE-07/02 mục 5): cùng origin, JSON, cỡ thân, bí mật
// đã cấu hình, schema chặt, thông tin khách, rồi giới hạn tần suất — tất cả TRƯỚC khi gọi PMS. Không ghi thân vào
// log; mọi phản hồi `no-store`.

export const MAX_CHECKOUT_BODY_BYTES = 16 * 1024

type CheckoutBody = AttemptResponse | SubmitResponse | StatusResponse

const STATUS: Partial<Record<CheckoutBody['status'], number>> = {
  invalid: 400,
  closed: 503,
  unavailable: 502,
  challenge: 403,
}

export function reply(
  body: CheckoutBody,
  { cookie, status }: { cookie?: string; status?: number } = {},
): Response {
  if (body.status === 'limited') return bookingLimitedResponse(body.retryAfterSeconds)
  return Response.json(body, {
    status: status ?? STATUS[body.status] ?? 200,
    headers: {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      ...(cookie === undefined ? {} : { 'Set-Cookie': cookie }),
    },
  })
}

export type Parsed<T> = { data: T } | { refusal: Response }

const refused = (status: number) => ({ refusal: reply({ status: 'unavailable' }, { status }) })

export async function acceptCheckout<T>(
  request: Request,
  operation: BookingOperation,
  parse: (value: unknown) => Parsed<T>,
): Promise<Parsed<T>> {
  if (!sameSite(request)) return refused(403)
  if (!isJson(request)) return refused(415)
  const text = await readBody(request, MAX_CHECKOUT_BODY_BYTES)
  if (text === undefined) return refused(413)
  // Chưa cấu hình bí mật đặt phòng: đóng cửa, không lùi về cách kém an toàn.
  if (!attemptSecretConfigured()) return refused(503)
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    // Để `parse` trả đúng dạng "đầu vào sai" của cửa đó.
    value = undefined
  }
  const parsed = parse(value)
  if ('refusal' in parsed) return parsed
  const slot = takeBookingSlot(operation, request.headers)
  return slot.allowed ? parsed : { refusal: bookingLimitedResponse(slot.retryAfterSeconds) }
}

const locale = z.enum(LOCALE_CODES)
const attemptId = z.string().regex(/^[A-Za-z0-9_-]{22}$/)

const attemptBody = z.strictObject({
  token: z.string().min(1).max(12_000),
  acknowledge: z.boolean().optional(),
})

/**
 * `watch`: lần TỰ kiểm tra cọc của trang kết quả (PMS-SEPAY D8, M6). Chỉ đọc trạng thái đặt phòng đã được ghi nhận,
 * không đối soát lần đặt chưa rõ và không gia hạn cookie.
 */
const statusBody = z.strictObject({
  attemptId: attemptId.optional(),
  locale,
  watch: z.literal(true).optional(),
})

// Trần rộng hơn quy tắc để lỗi độ dài hiện đúng ô thay vì thành lỗi chung.
const submitBody = z.strictObject({
  attemptId,
  locale,
  guest: z.strictObject({
    fullName: z.string().max(2000),
    email: z.string().max(2000),
    phone: z.string().max(200),
    notes: z.string().max(8000).optional(),
  }),
  consent: z.literal(true),
  // Thiếu hoặc quá cỡ là việc của bước xác minh, không phải lỗi hình dạng.
  turnstileToken: z.string().max(4096).optional(),
})

function strict<T>(schema: z.ZodType<T>, invalid: () => Response) {
  return (value: unknown): Parsed<T> => {
    const parsed = schema.safeParse(value)
    return parsed.success ? { data: parsed.data } : { refusal: invalid() }
  }
}

export const parseAttempt = strict(attemptBody, () => reply({ status: 'invalid' }))
export const parseStatus = strict(statusBody, () => reply({ status: 'invalid' }))

export type CheckedSubmit = {
  attemptId: string
  locale: AppLocale
  guest: GuestDetails
  turnstileToken?: string
}

export function parseSubmit(value: unknown): Parsed<CheckedSubmit> {
  const parsed = submitBody.safeParse(value)
  if (!parsed.success) return { refusal: reply({ status: 'invalid', fields: {} }) }
  const { guest, attemptId: id, locale: language, turnstileToken } = parsed.data
  const checked = checkGuest({ ...guest, notes: guest.notes ?? '' })
  if (!checked.ok) return { refusal: reply({ status: 'invalid', fields: checked.errors }) }
  return { data: { attemptId: id, locale: language, guest: checked.guest, turnstileToken } }
}
