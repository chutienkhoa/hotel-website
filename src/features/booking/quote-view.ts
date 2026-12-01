// Báo giá của PMS → view model. Giá, tổng, cọc và điều khoản lấy nguyên từ PMS (BR6-01).

import type { QuoteResponse, RoomTypeListLocalized, SiteConfigLocalized } from '@/lib/pms'
import { nightRates } from './availability-view'
import { formatMoney } from './money'
import type { QuoteLine, QuoteView } from './view-model'

type Listed = RoomTypeListLocalized['roomTypes'][number]

/**
 * Chính sách hủy theo ngôn ngữ trang. Báo giá của PMS trả bản tiếng Việt; trang tiếng Anh dùng chữ của
 * `site-config` đọc theo `en` KHI cùng phiên bản và đã có bản dịch, không thì giữ bản Việt kèm `lang`.
 */
function cancellationView(
  policy: QuoteResponse['quote']['cancellationPolicy'],
  locale: 'vi' | 'en',
  english: SiteConfigLocalized | undefined,
): QuoteView['cancellation'] {
  const { revision } = policy
  if (locale === 'vi') return { revision, text: policy.text }
  const translated = english?.cancellationPolicy
  if (
    english &&
    translated &&
    translated.revision === revision &&
    translated.text.trim() !== '' &&
    !(english.localization.fallbackFields as readonly string[]).includes('cancellationPolicy.text')
  ) {
    return { revision, text: translated.text }
  }
  return { revision, text: policy.text, lang: 'vi' }
}

export function toQuoteView({
  response,
  listed,
  locale,
  english,
  now = Date.now(),
}: {
  response: QuoteResponse
  listed: readonly Listed[]
  locale: 'vi' | 'en'
  /** `site-config` đọc theo `en`; chỉ cần ở trang tiếng Anh. */
  english?: SiteConfigLocalized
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
    cancellation: cancellationView(quote.cancellationPolicy, locale, english),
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
      lang: locale === 'en' && deposit.text.trim() !== '' ? 'vi' : undefined,
    },
  }
}
