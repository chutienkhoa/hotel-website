import type { QuoteView } from './view-model'

/** Báo giá mới khác báo giá cũ ở điều khoản hay giá. Chỉ SO SÁNH, không tính. */
export function quoteDiffers(previous: QuoteView, next: QuoteView): boolean {
  const key = (quote: QuoteView) =>
    JSON.stringify([
      quote.total,
      quote.bookingMode,
      quote.cancellation.revision,
      quote.deposit.policyRevision,
      quote.deposit.amount ?? '',
      quote.lines.map((line) => [line.slug, line.quantity, line.nights.map((night) => night.rate)]),
    ])
  return key(previous) !== key(next)
}

export type QuoteChanges = {
  price: boolean
  mode: boolean
  cancellation: boolean
  deposit: boolean
}

/** Phần nào đã đổi, để nêu đúng tiêu đề và đặt bản cũ cạnh bản mới (S8). Số tiền cọc đi theo giá thì tính là giá. */
export function quoteChanges(previous: QuoteView, next: QuoteView): QuoteChanges {
  const rates = (quote: QuoteView) =>
    JSON.stringify([
      quote.total,
      quote.lines.map((line) => [line.slug, line.quantity, line.nights.map((night) => night.rate)]),
    ])
  const price = rates(previous) !== rates(next)
  const terms =
    previous.deposit.policyRevision !== next.deposit.policyRevision ||
    previous.deposit.required !== next.deposit.required
  return {
    price,
    mode: previous.bookingMode !== next.bookingMode,
    cancellation: previous.cancellation.revision !== next.cancellation.revision,
    deposit: terms || (!price && previous.deposit.amount !== next.deposit.amount),
  }
}
