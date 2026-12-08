// So sánh báo giá và giờ khách sạn của đặt cọc (FE-07 M4, M5; TP7-22, 23). Chỉ so và định dạng, không tính.
import { describe, expect, it } from 'vitest'
import { formatHotelTime } from './dates'
import { quoteChanges, quoteDiffers } from './quote-compare'
import type { QuoteView } from './view-model'

const quote: QuoteView = {
  quoteId: 'q1',
  secondsLeft: 900,
  bookingMode: 'INSTANT',
  lines: [
    {
      slug: 'double-room',
      name: 'Phòng đôi',
      quantity: 1,
      nights: [{ date: '2027-03-05', rate: '1200000', price: '1.200.000 ₫' }],
    },
  ],
  total: '1.200.000 ₫',
  cancellation: { revision: 3, text: 'Hủy' },
  originals: [],
  deposit: {
    policyRevision: 1,
    required: true,
    none: false,
    amount: '600.000 ₫',
    deadlineHours: 24,
    text: 'Cọc',
  },
}
const none = { price: false, mode: false, cancellation: false, deposit: false }

describe('phần đã đổi giữa hai báo giá', () => {
  it('không đổi gì', () => {
    expect(quoteChanges(quote, { ...quote, quoteId: 'q2' })).toEqual(none)
  })

  it('giá đổi kéo theo số tiền cọc: chỉ là đổi giá', () => {
    const next = {
      ...quote,
      total: '1.400.000 ₫',
      deposit: { ...quote.deposit, amount: '700.000 ₫' },
    }
    expect(quoteDiffers(quote, next)).toBe(true)
    expect(quoteChanges(quote, next)).toEqual({ ...none, price: true })
  })

  it.each([
    ['mode', { bookingMode: 'REQUEST' }],
    ['cancellation', { cancellation: { revision: 4, text: 'Hủy mới' } }],
    ['deposit', { deposit: { ...quote.deposit, policyRevision: 2 } }],
    ['deposit', { deposit: { ...quote.deposit, amount: '100.000 ₫' } }],
  ] as const)('%s đổi riêng', (key, change) => {
    expect(quoteChanges(quote, { ...quote, ...change } as QuoteView)).toEqual({
      ...none,
      [key]: true,
    })
  })
})

describe('giờ khách sạn', () => {
  it('viết theo múi giờ PMS nêu, không theo múi giờ trình duyệt', () => {
    expect(formatHotelTime('2026-09-02T18:30:00Z', 'Asia/Ho_Chi_Minh', 'vi')).toEqual({
      text: '01:30, Th 5, 03/09/2026',
      zone: 'Asia/Ho_Chi_Minh (GMT+7)',
    })
    expect(formatHotelTime('2026-09-02T09:30:00Z', 'Asia/Ho_Chi_Minh', 'en').text).toBe(
      '16:30, Wed, 2 Sep 2026',
    )
  })

  it('múi giờ trình duyệt không biết: giữ nguyên dữ liệu PMS', () => {
    expect(formatHotelTime('2026-09-02T09:30:00Z', 'Mars/Base', 'vi')).toEqual({
      text: '2026-09-02T09:30:00Z',
      zone: 'Mars/Base',
    })
  })
})
