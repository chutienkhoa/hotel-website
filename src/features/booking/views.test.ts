import { describe, expect, it } from 'vitest'
import type { PmsFailure, QuoteResponse } from '@/lib/pms'
import { toOfferedRooms } from './availability-view'
import { toProblem } from './errors'
import { averagePerNight, formatMoney } from './money'
import type { AppLocale } from '@/i18n/locales'
import { toQuoteView } from './quote-view'
import { pricesDiffer, pruneSelection } from './client/results'
import { toHandoff } from './handoff'

const listed = [
  {
    roomTypeCode: 'FAM-CODE',
    slug: 'family-room',
    name: 'Phòng gia đình',
    capacity: 4,
    areaSqm: 36,
    coverImage: null,
  },
  {
    roomTypeCode: 'DBL-CODE',
    slug: 'double-room',
    name: 'Phòng đôi',
    capacity: 2,
    areaSqm: null,
    coverImage: { imageId: 7, altText: 'Giường', contentVersion: 2 },
  },
] as unknown as Parameters<typeof toOfferedRooms>[1]

const nights = [
  { date: '2026-12-01', rate: '1000000' },
  { date: '2026-12-02', rate: '1200000' },
]

const offer = (roomTypeCode: string, over: object = {}) => ({
  roomTypeCode,
  soldOut: false,
  availableQuantity: 6,
  maxSelectable: 6,
  nightlyBreakdown: nights,
  // Cố ý khác tổng các đêm: website phải giữ nguyên số của PMS.
  subtotal: '2999999',
  ...over,
})

const plain = (text: string) => text.replace(/\s/g, ' ')

describe('tiền (TP6-04)', () => {
  it('định dạng từ chuỗi, không làm tròn, không mất độ chính xác', () => {
    expect(plain(formatMoney('1000000', 'VND', 'vi'))).toBe('1.000.000 ₫')
    expect(plain(formatMoney('1000000', 'VND', 'en'))).toBe('₫1,000,000')
    expect(formatMoney('1234567890123456789', 'VND', 'en')).toBe('₫1,234,567,890,123,456,789')
    expect(plain(formatMoney('1000.50', 'VND', 'vi'))).toBe('1.000,5 ₫')
    expect(formatMoney('12.5', 'USD', 'en')).toBe('$12.50')
  })
})

describe('giá trung bình một đêm của thẻ phòng (TP6-28)', () => {
  it.each([
    ['một đêm: đúng số của PMS', '1000000', 1, 'VND', '1000000'],
    ['một đêm có phần lẻ: không làm tròn', '1000000.50', 1, 'VND', '1000000.50'],
    ['bảy đêm chia hết', '7000000', 7, 'VND', '1000000'],
    ['giá đổi theo đêm, làm tròn xuống', '3400000', 3, 'VND', '1133333'],
    ['làm tròn lên', '3500000', 3, 'VND', '1166667'],
    ['đúng nửa đồng thì lên', '3000001', 2, 'VND', '1500001'],
    ['tổng nhỏ hơn số đêm', '1', 3, 'VND', '0'],
    ['phần lẻ của PMS tính đủ', '10.000001', 2, 'VND', '5'],
    ['USD hai số lẻ', '100', 3, 'USD', '33.33'],
    ['USD nửa xu thì lên', '0.01', 2, 'USD', '0.01'],
    ['số lớn không mất độ chính xác', '9007199254740993', 3, 'VND', '3002399751580331'],
  ] as const)('%s', (_label, subtotal, count, currency, expected) => {
    expect(averagePerNight(subtotal, count, currency)).toBe(expected)
  })

  it('chia tổng một phòng của PMS cho số đêm; tổng và giá đêm giữ nguyên', () => {
    const week = Array.from({ length: 7 }, (_, index) => ({
      date: `2026-12-0${index + 1}`,
      rate: '1000000',
    }))
    const { rooms } = toOfferedRooms(
      {
        currency: 'VND',
        roomTypes: [
          offer('DBL-CODE', { nightlyBreakdown: week, subtotal: '7000000' }),
          offer('FAM-CODE'),
        ],
      },
      listed,
      'vi',
    )
    expect(rooms.map((room) => [plain(room.averagePrice!), plain(room.price)])).toEqual([
      ['1.000.000 ₫', '7.000.000 ₫'],
      // Tổng của PMS (không phải tổng các đêm) chia hai đêm: 1.499.999,5 làm tròn lên.
      ['1.500.000 ₫', '2.999.999 ₫'],
    ])
    expect(rooms[0]!.nights).toHaveLength(7)
  })

  it('PMS không trả đêm nào: không bịa giá trung bình', () => {
    const { rooms } = toOfferedRooms(
      { currency: 'VND', roomTypes: [offer('DBL-CODE', { nightlyBreakdown: [] })] },
      listed,
      'en',
    )
    expect(rooms[0]!.averagePrice).toBeUndefined()
  })
})

describe('kết quả tìm (TP6-03)', () => {
  it('theo thứ tự PMS, giữ subtotal và giá đêm, không tính lại; mã không ghép được thì bỏ', () => {
    const { rooms, matched, unmatched } = toOfferedRooms(
      {
        currency: 'VND',
        roomTypes: [offer('DBL-CODE'), offer('UNKNOWN'), offer('FAM-CODE')],
      },
      listed,
      'vi',
    )
    expect(rooms.map((room) => room.slug)).toEqual(['double-room', 'family-room'])
    expect(matched.map((room) => room.slug)).toEqual(['double-room', 'family-room'])
    expect(unmatched).toBe(1)
    expect(plain(rooms[0]!.price)).toBe('2.999.999 ₫')
    expect(rooms[0]!.nights.map((night) => night.rate)).toEqual(['1000000', '1200000'])
    expect(rooms[0]!.image).toEqual({
      src: expect.stringMatching(/^\/media\/room-types\/double-room\/7\?/),
      alt: 'Giường',
    })
    expect(rooms[0]!.area).toBeUndefined()
    expect(JSON.stringify(rooms)).not.toContain('CODE')
  })

  it('hết phòng: không chọn được; số chọn được tối đa 20', () => {
    const { rooms } = toOfferedRooms(
      {
        currency: 'VND',
        roomTypes: [
          offer('DBL-CODE', { soldOut: true, maxSelectable: 3 }),
          offer('FAM-CODE', { maxSelectable: 50 }),
        ],
      },
      listed,
      'vi',
    )
    expect(rooms.map((room) => [room.soldOut, room.maxSelectable])).toEqual([
      [true, 0],
      [false, 20],
    ])
  })

  it('lựa chọn bị cắt về giới hạn; phòng hết hoặc lạ bị bỏ', () => {
    const { rooms } = toOfferedRooms(
      {
        currency: 'VND',
        roomTypes: [
          offer('DBL-CODE', { maxSelectable: 2 }),
          offer('FAM-CODE', { soldOut: true, maxSelectable: 0 }),
        ],
      },
      listed,
      'vi',
    )
    expect(
      pruneSelection(
        [
          { slug: 'family-room', quantity: 1 },
          { slug: 'double-room', quantity: 5 },
          { slug: 'gone', quantity: 1 },
        ],
        rooms,
      ),
    ).toEqual({ lines: [{ slug: 'double-room', quantity: 2 }], changed: true })
    expect(pruneSelection([{ slug: 'double-room', quantity: 1 }], rooms).changed).toBe(false)
  })
})

const quote = (over: Partial<QuoteResponse['quote']> = {}): QuoteResponse => ({
  quote: {
    quoteId: '3f1b6d2e-8a4c-4e57-9b0a-2c5d7e1f4a90',
    currency: 'VND',
    total: '4400001',
    bookingMode: 'INSTANT',
    cancellationPolicy: { revision: 3, freeCancellationHours: 24, text: 'Chính sách Việt' },
    deposit: {
      policyRevision: 9,
      type: 'PERCENTAGE',
      percentage: '30',
      required: true,
      requiredAmount: '1320000',
      currency: 'VND',
      depositDeadlineHours: 24,
      graceMinutes: 30,
      text: 'Điều khoản cọc',
    },
    rooms: [{ roomTypeCode: 'DBL-CODE', quantity: 2, nightlyBreakdown: [nights[0]!, nights[1]!] }],
    expiresAt: '2026-12-01T00:15:00Z',
    ...over,
  },
})

const view = (response: QuoteResponse, locale: AppLocale = 'vi') =>
  toQuoteView({ response, listed, locale, now: Date.parse('2026-12-01T00:00:00.500Z') })!

describe('báo giá (TP6-07)', () => {
  it('tổng, cọc, phiên bản và giá đêm đúng PMS; không lộ mã loại phòng', () => {
    const result = view(quote())
    expect(plain(result.total)).toBe('4.400.001 ₫')
    expect(result.secondsLeft).toBe(899)
    expect(result.lines).toMatchObject([{ slug: 'double-room', quantity: 2 }])
    expect(result.deposit).toMatchObject({
      required: true,
      policyRevision: 9,
      deadlineHours: 24,
      text: 'Điều khoản cọc',
    })
    expect(plain(result.deposit.amount!)).toBe('1.320.000 ₫')
    expect(result.cancellation).toEqual({ revision: 3, text: 'Chính sách Việt' })
    expect(JSON.stringify(result)).not.toContain('CODE')
  })

  it('chế độ yêu cầu không trình bày cọc như khoản phải trả', () => {
    const result = view(quote({ bookingMode: 'REQUEST' }))
    expect(result.deposit.required).toBe(false)
    expect(result.deposit.amount).toBeUndefined()
  })

  it('đã hết hạn thì 0 giây', () => {
    expect(view(quote({ expiresAt: '2026-11-30T00:00:00Z' })).secondsLeft).toBe(0)
  })

  it.each(['en', 'ja', 'zh-CN', 'ko'] as const)(
    '%s: chính sách hủy và điều kiện cọc là nguyên bản Việt, đều mang lang để cảnh báo',
    (locale) => {
      const result = view(quote(), locale)
      expect(result.cancellation).toEqual({ revision: 3, text: 'Chính sách Việt', lang: 'vi' })
      expect(result.deposit.lang).toBe('vi')
    },
  )

  const translated = (locale: AppLocale, over: Partial<QuoteResponse['quote']> = {}) => {
    const base = quote().quote
    return quote({
      cancellationPolicy: { ...base.cancellationPolicy, text: '취소', textLocale: locale },
      deposit: { ...base.deposit, text: '예약금', textLocale: locale },
      documents: {
        contentVersion: 1,
        terms: { textLocale: locale },
        privacy: { textLocale: locale },
      },
      ...over,
    })
  }

  it.each(['en', 'ja', 'zh-CN', 'ko'] as const)(
    '%s: có bản dịch đã duyệt thì hiện bản dịch, không cảnh báo (M4-L2, L6)',
    (locale) => {
      const result = view(translated(locale), locale)
      expect(result.cancellation).toEqual({ revision: 3, text: '취소' })
      expect(result.deposit.text).toBe('예약금')
      expect(result.deposit.lang).toBeUndefined()
      expect(result.originals).toEqual([])
    },
  )

  it('lời đồng ý liệt kê đúng văn bản còn là bản gốc; văn bản chưa công bố không liệt kê', () => {
    const response = translated('ko', {
      documents: { contentVersion: 1, terms: { textLocale: 'vi' }, privacy: { textLocale: null } },
    })
    expect(view(response, 'ko').originals).toEqual(['terms'])
    // Hợp đồng cũ: mọi văn bản đều là bản gốc.
    expect(view(quote(), 'ko').originals).toEqual(['cancellation', 'deposit', 'terms', 'privacy'])
    expect(view(quote(), 'vi').originals).toEqual([])
  })

  it('Booking Request: lời đồng ý không gồm điều kiện cọc', () => {
    const response = translated('ko', { bookingMode: 'REQUEST' })
    const result = view(response, 'ko')
    expect(result.deposit).toMatchObject({ required: false, text: '예약금' })
    expect(result.deposit.lang).toBeUndefined()
    expect(view(quote({ bookingMode: 'REQUEST' }), 'ko').originals).not.toContain('deposit')
  })

  it('dòng không ghép được tên phòng thì không dựng báo giá', () => {
    expect(
      toQuoteView({
        response: quote({
          rooms: [{ roomTypeCode: 'UNKNOWN', quantity: 1, nightlyBreakdown: [nights[0]!] }],
        }),
        listed,
        locale: 'vi',
      }),
    ).toBeUndefined()
  })

  it('so giá: chỉ khác khi giá đêm khác; 1000000 và 1000000.00 như nhau', () => {
    const rooms = toOfferedRooms(
      { currency: 'VND', roomTypes: [offer('DBL-CODE')] },
      listed,
      'vi',
    ).rooms
    expect(pricesDiffer(view(quote()), rooms)).toBe(false)
    const same = quote({
      rooms: [
        {
          roomTypeCode: 'DBL-CODE',
          quantity: 1,
          nightlyBreakdown: [{ date: '2026-12-01', rate: '1000000.00' }, nights[1]!],
        },
      ],
    })
    expect(pricesDiffer(view(same), rooms)).toBe(false)
    const dearer = quote({
      rooms: [
        {
          roomTypeCode: 'DBL-CODE',
          quantity: 1,
          nightlyBreakdown: [{ date: '2026-12-01', rate: '1100000' }, nights[1]!],
        },
      ],
    })
    expect(pricesDiffer(view(dearer), rooms)).toBe(true)
  })

  it('bàn giao FE-07 đủ dữ liệu (AC-F6-15)', () => {
    const stay = { checkIn: '2026-12-01', checkOut: '2026-12-03', adults: 2, children: 1 }
    const result = view(quote())
    const expires = { monotonic: 1, wall: 2 }
    expect(toHandoff(stay, result, expires)).toEqual({
      stay,
      rooms: [{ slug: 'double-room', quantity: 2 }],
      quoteId: result.quoteId,
      bookingMode: 'INSTANT',
      expires,
      acceptedCancellationPolicyRevision: 3,
      acceptedDepositPolicyRevision: 9,
      quote: result,
    })
  })
})

describe('lỗi PMS (TP6-05)', () => {
  const failure = (code: string, over: object = {}) =>
    ({
      kind: 'pms-error',
      code,
      fields: [],
      details: {},
      requestId: 'req-secret',
      ...over,
    }) as unknown as PmsFailure

  it('ánh xạ từng mã; không mang message, requestId, roomTypeCode', () => {
    expect(toProblem(failure('BOOKING_UNAVAILABLE'))).toEqual({ status: 'closed' })
    expect(toProblem(failure('CAPACITY_EXCEEDED'))).toEqual({ status: 'capacity' })
    expect(toProblem(failure('ROOM_TYPE_NOT_PUBLISHED'))).toEqual({ status: 'not-published' })
    expect(toProblem(failure('RATE_LIMITED', { retryAfterSeconds: 7 }))).toEqual({
      status: 'limited',
      retryAfterSeconds: 7,
    })
    expect(toProblem(failure('RATE_LIMITED'))).toEqual({
      status: 'limited',
      retryAfterSeconds: 60,
    })
    for (const rule of ['MIN_STAY', 'MAX_STAY', 'MIN_LEAD_TIME', 'MAX_ROOMS']) {
      expect(toProblem(failure('STAY_RULE_VIOLATION', { details: { rule, limit: 4 } }))).toEqual({
        status: 'stay-rule',
        rule,
        limit: 4,
      })
    }
    expect(
      toProblem(failure('SOLD_OUT', { details: { roomTypeCode: 'FAM-CODE' } }), (code) =>
        code === 'FAM-CODE' ? 'family-room' : undefined,
      ),
    ).toEqual({ status: 'sold-out', slug: 'family-room' })
    expect(toProblem(failure('SOLD_OUT', { details: { roomTypeCode: 'FAM-CODE' } }))).toEqual({
      status: 'sold-out',
      slug: undefined,
    })
  })

  it('lỗi trường theo tên của website; quá dài ở ngày trả', () => {
    expect(
      toProblem(
        failure('INVALID_INPUT', {
          fields: [
            { field: 'checkInDate', code: 'PAST_DATE' },
            { field: 'checkOutDate', code: 'OUT_OF_RANGE' },
            { field: 'adults', code: 'OUT_OF_RANGE' },
          ],
        }),
      ),
    ).toEqual({
      status: 'invalid',
      fields: { checkIn: 'past', checkOut: 'tooLong', adults: 'outOfRange' },
    })
    expect(
      toProblem(failure('INVALID_INPUT', { fields: [{ field: 'rooms', code: 'DUPLICATE' }] })),
    ).toEqual({ status: 'unavailable' })
  })

  it.each([
    failure('INTERNAL_ERROR'),
    failure('UNAUTHENTICATED'),
    failure('PAYLOAD_TOO_LARGE'),
    failure('STAY_RULE_VIOLATION'),
    { kind: 'transport', reason: 'timeout', sent: 'unknown' } as PmsFailure,
    { kind: 'invalid-response', reason: 'schema' } as PmsFailure,
    { kind: 'invalid-request', fields: ['rooms'] } as PmsFailure,
  ])('còn lại là gián đoạn: %o', (value) => {
    expect(toProblem(value)).toEqual({ status: 'unavailable' })
  })
})
