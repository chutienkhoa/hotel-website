// Báo giá của PMS → view model. Giá, tổng, cọc và điều khoản lấy nguyên từ PMS (BR6-01).

import type { QuoteResponse, RoomTypeListLocalized } from '@/lib/pms'
import { nightRates } from './availability-view'
import { formatMoney } from './money'
import type { QuoteLine, QuoteView } from './view-model'
import type { AppLocale } from '@/i18n/locales'

type Listed = RoomTypeListLocalized['roomTypes'][number]

/**
 * Chính sách hủy của bước đặt phòng. Báo giá chưa gửi `locale` cho PMS nên PMS ghi nhận khách xem bản tiếng Việt:
 * trang ngôn ngữ khác hiện đúng bản đó kèm `lang` để cảnh báo (PO-4, PO-5). Bản dịch đã duyệt đi cùng báo giá là việc
 * của M4.
 */
function cancellationView(
  policy: QuoteResponse['quote']['cancellationPolicy'],
  locale: AppLocale,
): QuoteView['cancellation'] {
  const { revision, text } = policy
  return locale === 'vi' ? { revision, text } : { revision, text, lang: 'vi' }
}

export function toQuoteView({
  response,
  listed,
  locale,
  now = Date.now(),
}: {
  response: QuoteResponse
  listed: readonly Listed[]
  locale: AppLocale
  now?: number
}): QuoteView | undefined {
  const { quote } = response
  const byCode = new Map(listed.map((room) => [room.roomTypeCode, room]))
  const lines: QuoteLine[] = []
  for (const line of quote.rooms) {
    const room = byCode.get(line.roomTypeCode)
    // Không nêu được tên phòng thì không hiện một báo giá thiếu dòng.
    if (!room) return undefined
    lines.push({
      slug: room.slug,
      name: room.name,
      quantity: line.quantity,
      nights: nightRates(line.nightlyBreakdown, quote.currency, locale),
    })
  }
  const { deposit } = quote
  return {
    quoteId: quote.quoteId,
    secondsLeft: Math.max(0, Math.floor((Date.parse(quote.expiresAt) - now) / 1000)),
    bookingMode: quote.bookingMode,
    lines,
    total: formatMoney(quote.total, quote.currency, locale),
    cancellation: cancellationView(quote.cancellationPolicy, locale),
    deposit: {
      policyRevision: deposit.policyRevision,
      // Chế độ yêu cầu không trình bày cọc như khoản phải trả (BR6-11).
      required: quote.bookingMode === 'INSTANT' && deposit.required,
      none: deposit.type === 'NONE',
      amount:
        quote.bookingMode === 'INSTANT' && deposit.required
          ? formatMoney(deposit.requiredAmount, deposit.currency, locale)
          : undefined,
      deadlineHours: deposit.depositDeadlineHours,
      text: deposit.text.trim(),
      // PMS trả điều kiện cọc bằng tiếng Việt: mọi ngôn ngữ khác đều phải kèm cảnh báo.
      lang: locale !== 'vi' && deposit.text.trim() !== '' ? 'vi' : undefined,
    },
  }
}
