import 'server-only'
import { z } from 'zod'
import { isRoomSlug, MAX_LINES, MAX_QUANTITY } from './criteria'
import { isIsoDate } from './dates'
import { seal, unseal } from './seal'

// Báo giá niêm phong (FE-07/02 mục 3). Cửa báo giá đóng gói đúng những gì lần gửi đặt phòng cần, kể cả
// `roomTypeCode` (không bao giờ ra trình duyệt dạng đọc được). Trình duyệt chỉ giữ và trả lại chuỗi này: không
// sửa được tiêu chí, phòng, chế độ hay phiên bản chính sách đã báo giá. Không chứa dữ liệu của khách.

const date = z.string().refine(isIsoDate)
const count = z.number().int().min(0).max(1000)
const instant = z.number().int().positive()

export const quoteRoom = z.strictObject({
  /** Rỗng khi bị bỏ để cookie vừa cỡ; chỉ dùng để nêu tên loại phòng hết chỗ. */
  slug: z.string().refine((value) => value === '' || isRoomSlug(value)),
  code: z.string().min(1).max(64),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
})

export const quotePayload = z.strictObject({
  quoteId: z.string().min(1).max(64),
  /** Lúc website niêm phong (đồng hồ của website). */
  issuedAt: instant,
  /** `expiresAt` của PMS. */
  expiresAt: instant,
  stay: z.strictObject({ checkIn: date, checkOut: date, adults: count, children: count }),
  rooms: z.array(quoteRoom).min(1).max(MAX_LINES),
  mode: z.enum(['INSTANT', 'REQUEST']),
  cancellationRevision: count,
  depositRevision: count,
})

export type QuotePayload = z.infer<typeof quotePayload>

/** `undefined` khi chưa cấu hình bí mật đặt phòng. */
export const sealQuote = (payload: QuotePayload): string | undefined => seal('quote', payload)

export function openQuote(token: string): QuotePayload | undefined {
  const parsed = quotePayload.safeParse(unseal('quote', token))
  return parsed.success ? parsed.data : undefined
}
