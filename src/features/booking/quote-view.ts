// Báo giá của PMS → view model. Giá, tổng, cọc và điều khoản lấy nguyên từ PMS (BR6-01).

import type { QuoteResponse, RoomTypeListLocalized } from '@/lib/pms'
import { nightRates } from './availability-view'
import { formatMoney } from './money'
import type { LegalDocument, QuoteLine, QuoteView } from './view-model'
import { originalLang } from '@/features/localization/content'
import type { AppLocale } from '@/i18n/locales'

type Listed = RoomTypeListLocalized['roomTypes'][number]

type Quote = QuoteResponse['quote']

/**
 * Văn bản khách phải đồng ý mà trang này chỉ có bản gốc tiếng Việt (PO-4): chính sách hủy, điều kiện cọc khi phải cọc,
 * và điều khoản, quyền riêng tư mở qua liên kết. `documents` vắng (hợp đồng cũ) thì hai văn bản liên kết là bản gốc;
 * `textLocale: null` là chưa công bố, không liệt kê.
 */
function originalsOf(
  { cancellationPolicy, deposit, documents }: Quote,
  depositRequired: boolean,
  locale: AppLocale,
): LegalDocument[] {
  const shown: [LegalDocument, boolean, AppLocale | null | undefined][] = [
    ['cancellation', cancellationPolicy.text.trim() !== '', cancellationPolicy.textLocale],
    ['deposit', depositRequired && deposit.text.trim() !== '', deposit.textLocale],
    ['terms', documents?.terms.textLocale !== null, documents?.terms.textLocale],
    ['privacy', documents?.privacy.textLocale !== null, documents?.privacy.textLocale],
  ]
  return shown
    .filter(([, exists, textLocale]) => exists && originalLang(textLocale, locale) !== undefined)
    .map(([name]) => name)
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
  const { deposit, cancellationPolicy } = quote
  // Chế độ yêu cầu không trình bày cọc như khoản phải trả (BR6-11).
  const required = quote.bookingMode === 'INSTANT' && deposit.required
  const depositText = deposit.text.trim()
  return {
    quoteId: quote.quoteId,
    secondsLeft: Math.max(0, Math.floor((Date.parse(quote.expiresAt) - now) / 1000)),
    bookingMode: quote.bookingMode,
    lines,
    total: formatMoney(quote.total, quote.currency, locale),
    cancellation: {
      revision: cancellationPolicy.revision,
      text: cancellationPolicy.text,
      ...(originalLang(cancellationPolicy.textLocale, locale) ? { lang: 'vi' as const } : {}),
    },
    originals: originalsOf(quote, required, locale),
    deposit: {
      policyRevision: deposit.policyRevision,
      required,
      none: deposit.type === 'NONE',
      amount: required ? formatMoney(deposit.requiredAmount, deposit.currency, locale) : undefined,
      deadlineHours: deposit.depositDeadlineHours,
      text: depositText,
      lang: depositText ? originalLang(deposit.textLocale, locale) : undefined,
    },
  }
}
