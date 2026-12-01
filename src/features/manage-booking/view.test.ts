// @vitest-environment node
// View model của một đặt phòng: mọi trạng thái và biến thể, không trường ngoài hợp đồng (FE-08/01 mục 5; T8-06).
import { describe, expect, it } from 'vitest'
import type { ManageDetailResponse, RoomTypeListLocalized } from '@/lib/pms'
import { fixture, manifest } from '../../../e2e/support/pms-contract'
import type { ManagePresentation } from './model'
import { manageBookingView, type PublishedRoomTypes } from './view'

type Booking = ManageDetailResponse['booking']
type Deposit = NonNullable<Booking['deposit']>

const NOW = Date.parse('2026-09-01T00:00:00Z')
const load = (name: string): ManageDetailResponse => fixture(`manage-detail.${name}`)
const view = (data: ManageDetailResponse, locale: 'vi' | 'en' = 'vi', now = NOW) =>
  manageBookingView(data, locale, now)

const withBooking = (name: string, changes: Partial<Booking>): ManageDetailResponse => ({
  booking: { ...load(name).booking, ...changes },
})
const withDeposit = (changes: Partial<Deposit>, status?: Booking['status']) => {
  const { booking } = load('deposit-awaiting')
  return {
    booking: {
      ...booking,
      ...(status ? { status } : {}),
      deposit: { ...booking.deposit!, ...changes },
    },
  }
}

describe('mọi fixture chi tiết của hợp đồng', () => {
  const expected: Record<string, ManagePresentation> = {
    cancellable: 'confirmed',
    'legacy-no-snapshot': 'confirmed',
    'pending-approval': 'request-waiting',
    expired: 'expired',
    rejected: 'rejected',
    'deposit-awaiting': 'deposit-awaiting',
    'deposit-paid': 'deposit-paid',
    'cancelled-deposit-timeout': 'cancelled-deposit-timeout',
    cancelled: 'cancelled',
    'room-type-code-unavailable': 'confirmed',
  }

  it('bảng này phủ đủ fixture trong manifest', () => {
    const names = manifest()
      .map((row) => /^fixtures\/manage-detail\.(.+)\.json$/.exec(row.fixture)?.[1])
      .filter(Boolean)
    expect([...names].sort()).toEqual(Object.keys(expected).sort())
  })

  it.each(Object.entries(expected))('%s ⇒ %s, giữ nguyên trạng thái PMS', (name, presentation) => {
    const data = load(name)
    // Fixture Request ghi hạn cụ thể: xem trước hạn đó.
    const now = data.booking.request ? Date.parse(data.booking.request.expiresAt) - 1 : NOW
    const result = view(data, 'vi', now)
    expect(result.presentation).toBe(presentation)
    expect(result.status).toBe(data.booking.status)
    expect(result.reference).toBe(data.booking.reference)
    expect(result.cancellation.available).toBe(data.booking.cancellation.available)
  })
})

describe('biến thể không có fixture', () => {
  it.each([
    ['CHECKED_IN', 'checked-in'],
    ['CHECKED_OUT', 'checked-out'],
    ['NO_SHOW', 'no-show'],
  ] as const)('%s ⇒ %s', (status, presentation) => {
    expect(view(withBooking('cancellable', { status })).presentation).toBe(presentation)
  })

  it('Request đúng hoặc quá hạn: vẫn PENDING_APPROVAL, chỉ đổi cách trình bày', () => {
    const data = load('pending-approval')
    const deadline = Date.parse(data.booking.request!.expiresAt)
    expect(view(data, 'vi', deadline - 1).presentation).toBe('request-waiting')
    for (const now of [deadline, deadline + 86_400_000]) {
      expect(view(data, 'vi', now)).toMatchObject({
        status: 'PENDING_APPROVAL',
        presentation: 'request-overdue',
        fromRequest: true,
      })
    }
  })

  it('Request đã duyệt: đã xác nhận, vẫn biết đi theo luồng yêu cầu', () => {
    const data = withBooking('cancellable', {
      request: { expiresAt: '2026-09-02T00:00:00Z', decidedAt: '2026-09-01T00:00:00Z' },
    })
    expect(view(data)).toMatchObject({ presentation: 'confirmed', fromRequest: true })
    expect(view(load('cancellable')).fromRequest).toBe(false)
  })

  it('gia hạn: còn hướng dẫn chuyển khoản; chờ hủy: không còn, dù PMS vẫn gửi', () => {
    const grace = view(withDeposit({ state: 'GRACE' }))
    expect(grace.presentation).toBe('deposit-grace')
    expect(grace.deposit).toMatchObject({ state: 'grace', transfer: { bankName: 'Vietcombank' } })
    const data = withDeposit({ state: 'CANCEL_PENDING' })
    expect(data.booking.deposit!.instruction).not.toBeNull()
    const pending = view(data)
    expect(pending.presentation).toBe('deposit-cancel-pending')
    expect(pending.deposit).toMatchObject({ state: 'cancel-pending' })
    expect(JSON.stringify(pending)).not.toContain('0123456789')
  })

  it('thiếu hướng dẫn: không có khối chuyển khoản', () => {
    const result = view(withDeposit({ instruction: null }))
    expect(result.deposit).toMatchObject({ state: 'awaiting' })
    expect(result.deposit).not.toHaveProperty('transfer')
  })

  it('đặt phòng không còn xác nhận thì không bao giờ mời chuyển khoản', () => {
    const result = view(withDeposit({}, 'CANCELLED'))
    expect(result.presentation).toBe('cancelled')
    expect(result.deposit).not.toHaveProperty('transfer')
  })

  it.each([
    ['PENDING', 'pending'],
    ['COMPLETED', 'completed'],
  ] as const)('hoàn tiền %s', (status, expected) => {
    const { booking } = load('cancelled-deposit-timeout')
    const result = view({
      booking: {
        ...booking,
        deposit: {
          ...booking.deposit!,
          cancellation: {
            reason: 'DEPOSIT_PAYMENT_TIMEOUT',
            refund: { amount: '500000', status },
          },
        },
      },
    })
    expect(result.deposit).toMatchObject({
      state: 'cancelled-timeout',
      refund: { status: expected, amount: expect.stringContaining('500.000') },
    })
  })

  it('không khối cọc: view không có `deposit` và không nói gì về việc cần cọc hay không', () => {
    expect(view(load('deposit-awaiting'))).toHaveProperty('deposit')
    const result = view(withBooking('deposit-awaiting', { deposit: null }))
    expect(result).not.toHaveProperty('deposit')
    expect(result.presentation).toBe('confirmed')
  })
})

describe('thời gian (Q8-2)', () => {
  it('mốc cọc viết theo múi giờ PMS nêu cho khối cọc', () => {
    const deposit = view(withDeposit({})).deposit
    expect(deposit).toMatchObject({
      deadline: { text: '17:00, Th 3, 01/09/2026', zone: 'Asia/Ho_Chi_Minh (GMT+7)' },
      graceEnds: { text: '17:30, Th 3, 01/09/2026' },
    })
  })

  it('múi giờ không nhận ra: không viết giờ, không đoán', () => {
    const result = view(withDeposit({ timeZone: 'Khong/Ton_Tai' }))
    expect(result.deposit).not.toHaveProperty('deadline')
    expect(result.deposit).not.toHaveProperty('graceEnds')
    expect(JSON.stringify(result)).not.toContain('2026-09-01T')
  })

  it('hạn hủy và hạn Request không có múi giờ: không mốc nào đi ra trình duyệt', () => {
    for (const name of ['cancellable', 'pending-approval', 'expired']) {
      const data = withBooking(name, { deposit: null })
      const text = JSON.stringify(view(data))
      expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}T/)
      expect(text).not.toContain('freeUntil')
      expect(text).not.toContain('expiresAt')
      expect(text).not.toContain('decidedAt')
    }
  })

  it('kết quả không phụ thuộc múi giờ của máy chủ', () => {
    const previous = process.env.TZ
    try {
      process.env.TZ = 'Pacific/Kiritimati'
      const east = view(withDeposit({}))
      process.env.TZ = 'America/Adak'
      expect(view(withDeposit({}))).toEqual(east)
    } finally {
      process.env.TZ = previous
    }
  })
})

describe('loại phòng đang công bố (PMS-WEB-05)', () => {
  const published = (locale: 'vi' | 'en' = 'vi'): PublishedRoomTypes =>
    (fixture(`room-types.localized-${locale}`) as RoomTypeListLocalized).roomTypes
  const rooms = (data: ManageDetailResponse, types = published()) =>
    manageBookingView(data, 'vi', NOW, types).rooms
  const lines = (...items: Booking['rooms']) => withBooking('cancellable', { rooms: items })

  it('khớp mã: tên công bố, slug, sức chứa, diện tích và ảnh cùng origin; mã không ra ngoài', () => {
    const [type] = published()
    const result = rooms(lines({ roomTypeCode: 'DBL-SEA', roomTypeName: 'Tên cũ', quantity: 2 }))
    expect(result).toEqual([
      {
        name: type!.name,
        quantity: 2,
        slug: 'deluxe-double',
        capacity: 2,
        area: 32,
        image: {
          src: `/media/room-types/deluxe-double/${type!.coverImage!.imageId}?v=2`,
          alt: type!.coverImage!.altText,
        },
      },
    ])
    expect(JSON.stringify(result)).not.toContain('DBL-SEA')
  })

  it('nhiều loại phòng: mỗi dòng ghép riêng; thiếu ảnh hay diện tích thì vắng đúng trường đó', () => {
    const result = rooms(
      lines(
        { roomTypeCode: 'DBL-SEA', roomTypeName: 'A', quantity: 1 },
        {
          roomTypeCode: 'DELUXE-OCEAN-VIEW-KING-BALCONY-SUITE-001',
          roomTypeName: 'B',
          quantity: 3,
        },
      ),
    )
    expect(result.map((room) => room.slug)).toEqual(['deluxe-double', 'family-suite'])
    expect(result[1]).toEqual({
      name: 'Family Suite',
      quantity: 3,
      slug: 'family-suite',
      capacity: 4,
    })
  })

  it.each([
    ['PMS cũ không gửi mã', { roomTypeName: 'Deluxe Double', quantity: 1 }],
    [
      'loại phòng không còn công bố',
      { roomTypeCode: 'RETIRED', roomTypeName: 'Deluxe Double', quantity: 1 },
    ],
    [
      'mã chỉ khác hoa thường',
      { roomTypeCode: 'dbl-sea', roomTypeName: 'Deluxe Double', quantity: 1 },
    ],
  ])('%s: chỉ tên và số lượng, dù tên trùng một loại đang công bố', (_name, line) => {
    expect(rooms(lines(line))).toEqual([{ name: 'Deluxe Double', quantity: 1 }])
  })

  it('không đọc được danh sách: mọi dòng chỉ còn tên và số lượng của đặt phòng', () => {
    expect(rooms(load('room-type-code-unavailable'), [])).toEqual([
      { name: 'Deluxe Double', quantity: 2 },
      { name: 'Family Suite', quantity: 1 },
    ])
  })

  it('tên công bố rỗng thì giữ tên của đặt phòng', () => {
    const types = published().map((type) => ({ ...type, name: ' ' }))
    expect(rooms(load('cancellable'), types)[0]).toMatchObject({ name: 'Deluxe Double' })
  })
})

describe('chỉ trường công khai được phép', () => {
  it('đúng tập trường, không thêm gì', () => {
    const result = view(load('deposit-awaiting'))
    expect(Object.keys(result).sort()).toEqual(
      [
        'cancellation',
        'deposit',
        'fromRequest',
        'guestName',
        'presentation',
        'reference',
        'rooms',
        'status',
        'stay',
        'total',
      ].sort(),
    )
    expect(Object.keys(result.rooms[0]!)).toEqual(['name', 'quantity'])
  })

  it('tên khách và điều khoản vắng thì không dựng trường; điều khoản gắn tiếng Việt cả ở bản EN', () => {
    const legacy = view(withBooking('legacy-no-snapshot', { guestName: null }), 'en')
    expect(legacy).not.toHaveProperty('guestName')
    expect(legacy.cancellation).toEqual({ available: false })
    expect(view(load('cancellable'), 'en').cancellation.policy).toMatchObject({ lang: 'vi' })
  })

  it('số đêm đếm theo ngày lịch; tiền theo ngôn ngữ, không làm tròn', () => {
    const result = view(load('cancellable'), 'en')
    expect(result.stay).toMatchObject({ nights: 3, adults: 2, children: 0 })
    expect(result.total.replace(/\s/g, ' ')).toContain('3,300,000')
  })
})
