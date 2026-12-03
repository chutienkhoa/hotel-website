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
    'time-zone-other': 'confirmed',
    'deposit-awaiting-qr': 'deposit-awaiting',
    'deposit-awaiting-bank-code': 'deposit-awaiting',
    'deposit-awaiting-qr-bank-code': 'deposit-awaiting',
    'deposit-awaiting-other-bank': 'deposit-awaiting',
    'deposit-awaiting-qr-public-reference': 'deposit-awaiting',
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

  describe('mã QR của PMS (PMS-WEB-03)', () => {
    const qrData = (changes: Partial<Deposit> = {}, status?: Booking['status']) => {
      const base = load('deposit-awaiting-qr').booking
      return {
        booking: {
          ...base,
          ...(status ? { status } : {}),
          deposit: { ...base.deposit!, ...changes },
        },
      }
    }
    const payload = load('deposit-awaiting-qr').booking.deposit!.instruction!.qr!.payload

    it.each([['AWAITING_DEPOSIT'], ['GRACE']] as const)(
      '%s: chuỗi QR nguyên văn, số còn thiếu của PMS',
      (state) => {
        const result = view(qrData({ state }))
        expect(result.deposit).toMatchObject({
          outstanding: expect.stringContaining('990.000'),
          transfer: { reference: '7K3M9Q2XDA4B', qrPayload: payload },
        })
      },
    )

    it('PMS cũ, cờ tắt, thiếu BIN (không có `qr`): không mã, vẫn có chuyển khoản bằng chữ', () => {
      const result = view(withDeposit({}))
      expect(result.deposit).toMatchObject({ transfer: { bankName: 'Vietcombank' } })
      expect(JSON.stringify(result)).not.toContain('qrPayload')
    })

    it('chờ hủy, thiếu hướng dẫn, đặt phòng không còn xác nhận: không mã dù PMS gửi', () => {
      expect(JSON.stringify(view(qrData({ state: 'CANCEL_PENDING' })))).not.toContain(payload)
      expect(JSON.stringify(view(qrData({ instruction: null })))).not.toContain(payload)
      expect(JSON.stringify(view(qrData({}, 'CANCELLED')))).not.toContain(payload)
    })

    it('đã đủ cọc, đã hủy do thiếu cọc: không mã', () => {
      for (const name of ['deposit-paid', 'cancelled-deposit-timeout']) {
        expect(JSON.stringify(view(load(name)))).not.toContain('qrPayload')
      }
    })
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

  it('PMS cũ không có `booking.timeZone`: hạn hủy và hạn Request không đi ra trình duyệt', () => {
    for (const name of ['cancellable', 'pending-approval', 'expired', 'rejected']) {
      const data = withBooking(name, { deposit: null, timeZone: undefined })
      const result = view(data)
      expect(result).not.toHaveProperty('deadlines')
      const text = JSON.stringify(result)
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

describe('hạn theo giờ khách sạn (PMS-WEB-08)', () => {
  const HCM = 'Asia/Ho_Chi_Minh (GMT+7)'

  it('đã xác nhận, còn quyền hủy: hạn hủy miễn phí theo múi giờ PMS, đủ ngày, giờ và tên múi giờ', () => {
    const result = view(load('cancellable'))
    expect(result.deadlines).toEqual({
      freeCancellation: { text: '14:00, Th 3, 29/09/2026', zone: HCM },
    })
  })

  it('cùng mốc UTC, múi giờ khác thì giờ khác: Asia/Singapore', () => {
    const result = view(load('time-zone-other'))
    expect(result.deadlines).toEqual({
      freeCancellation: { text: '14:00, Th 3, 29/09/2026', zone: 'Asia/Singapore (GMT+8)' },
    })
    // 06:00Z ở Singapore và 07:00Z ở Hồ Chí Minh cùng là 14:00 giờ địa phương: giờ đi theo múi giờ của PMS.
    const sameInstant = withBooking('time-zone-other', {})
    sameInstant.booking.cancellation.freeUntil = '2026-09-29T07:00:00Z'
    expect(view(sameInstant).deadlines?.freeCancellation?.text).toBe('15:00, Th 3, 29/09/2026')
  })

  it('bản EN: cùng giờ, ngày theo ngôn ngữ, vẫn kèm tên múi giờ', () => {
    const result = view(load('cancellable'), 'en')
    expect(result.deadlines?.freeCancellation?.zone).toBe(HCM)
    expect(result.deadlines?.freeCancellation?.text).toBe('14:00, Tue, 29 Sep 2026')
    expect(view(load('pending-approval'), 'en').deadlines?.requestExpires?.text).toBe(
      '17:00, Wed, 2 Sep 2026',
    )
  })

  it('Request đang chờ: hạn xử lý; không có hạn hủy dù PMS ghi `freeUntil` cho snapshot', () => {
    const waiting = view(load('pending-approval'))
    expect(waiting.deadlines).toEqual({
      requestExpires: { text: '17:00, Th 4, 02/09/2026', zone: HCM },
    })
    const overdue = view(load('pending-approval'), 'vi', Date.parse('2026-09-03T00:00:00Z'))
    expect(overdue.presentation).toBe('request-overdue')
    expect(overdue.deadlines?.requestExpires?.text).toBe('17:00, Th 4, 02/09/2026')
  })

  it('Request đã xử lý: lúc xử lý theo giờ khách sạn, không còn hạn xử lý', () => {
    expect(view(load('rejected')).deadlines).toEqual({
      requestDecided: { text: '22:30, Th 3, 01/09/2026', zone: HCM },
    })
    expect(view(load('expired')).deadlines).toEqual({
      requestDecided: { text: '17:00, Th 4, 02/09/2026', zone: HCM },
    })
  })

  it('Request đã duyệt: lúc xử lý; hạn hủy chỉ khi PMS còn cho hủy', () => {
    const approved = withBooking('pending-approval', {
      status: 'CONFIRMED',
      request: { expiresAt: '2026-09-02T10:00:00Z', decidedAt: '2026-09-01T15:30:00Z' },
    })
    expect(view(approved).deadlines).toEqual({
      requestDecided: { text: '22:30, Th 3, 01/09/2026', zone: HCM },
    })
    approved.booking.cancellation.available = true
    expect(view(approved).deadlines).toEqual({
      freeCancellation: { text: '14:00, Th 3, 29/09/2026', zone: HCM },
      requestDecided: { text: '22:30, Th 3, 01/09/2026', zone: HCM },
    })
  })

  it('không còn quyền hủy hoặc đã hủy: không viết hạn hủy; website không tự xét quyền hủy', () => {
    const noRight = withBooking('cancellable', {})
    noRight.booking.cancellation.available = false
    expect(view(noRight)).not.toHaveProperty('deadlines')
    expect(view(load('cancelled'))).not.toHaveProperty('deadlines')
    for (const status of ['CHECKED_IN', 'CHECKED_OUT', 'NO_SHOW'] as const) {
      expect(view(withBooking('cancellable', { status }))).not.toHaveProperty('deadlines')
    }
  })

  it('múi giờ không nhận ra: không viết hạn nào, không đoán; phần còn lại vẫn đủ', () => {
    for (const name of ['cancellable', 'pending-approval', 'rejected']) {
      const result = view(withBooking(name, { timeZone: 'Khong/Ton_Tai' }))
      expect(result).not.toHaveProperty('deadlines')
      expect(JSON.stringify(result)).not.toMatch(/\d{4}-\d{2}-\d{2}T/)
      expect(result.reference).toBe(load(name).booking.reference)
    }
  })

  it('không đụng khối cọc: cọc vẫn theo `deposit.timeZone` dù `booking.timeZone` khác', () => {
    const data = withDeposit({})
    const only = view(data)
    data.booking.timeZone = 'Asia/Singapore'
    const other = view(data)
    expect(other.deposit).toEqual(only.deposit)
    expect(other.deposit).toMatchObject({ deadline: { zone: HCM } })
    expect(other.deadlines?.freeCancellation?.zone).toBe('Asia/Singapore (GMT+8)')
  })

  it('múi giờ của trình duyệt hay máy chủ khác múi giờ khách sạn: kết quả không đổi', () => {
    const previous = process.env.TZ
    try {
      process.env.TZ = 'Pacific/Kiritimati'
      const east = view(load('cancellable'))
      process.env.TZ = 'America/Adak'
      const west = view(load('cancellable'))
      expect(west).toEqual(east)
      expect(west.deadlines?.freeCancellation?.text).toBe('14:00, Th 3, 29/09/2026')
    } finally {
      process.env.TZ = previous
    }
  })

  it('múi giờ không đi ra ngoài hạn: không có trường `timeZone` hay mốc UTC trong view', () => {
    const text = JSON.stringify(view(load('pending-approval')))
    expect(text).not.toContain('timeZone')
    expect(text).not.toMatch(/\d{4}-\d{2}-\d{2}T/)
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
  const BASE_KEYS = [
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
  ]

  it('đúng tập trường, không thêm gì (PMS cũ không có múi giờ của đặt phòng)', () => {
    const result = view(withBooking('deposit-awaiting', { timeZone: undefined }))
    expect(Object.keys(result).sort()).toEqual(BASE_KEYS.sort())
    expect(Object.keys(result.rooms[0]!)).toEqual(['name', 'quantity'])
  })

  it('PMS có múi giờ của đặt phòng: thêm đúng một trường `deadlines`', () => {
    const result = view(load('deposit-awaiting'))
    expect(Object.keys(result).sort()).toEqual([...BASE_KEYS, 'deadlines'].sort())
    expect(Object.keys(result.deadlines!)).toEqual(['freeCancellation'])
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

// Logo ngân hàng (PMS-WEB-03): `recipient.bankCode` của PMS, chuyển tiếp nguyên văn; không suy từ tên hay mã QR.
describe('mã ngân hàng của tài khoản nhận', () => {
  it.each([['deposit-awaiting-qr-bank-code'], ['deposit-awaiting-bank-code']])(
    '%s: có mã thì chuyển tiếp, có hay không có mã QR',
    (name) => {
      expect(view(load(name)).deposit).toMatchObject({
        transfer: { bankName: 'Vietcombank', bankCode: 'VCB' },
      })
    },
  )

  it.each([['deposit-awaiting-other-bank'], ['deposit-awaiting'], ['deposit-awaiting-qr']])(
    '%s (ngân hàng khác, PMS cũ): không có khóa `bankCode`, tên ngân hàng của PMS giữ nguyên',
    (name) => {
      const data = load(name)
      const result = view(data)
      expect(result.deposit).toMatchObject({
        transfer: { bankName: data.booking.deposit!.instruction!.recipient.bankName },
      })
      expect(JSON.stringify(result)).not.toContain('bankCode')
    },
  )

  it('chờ hủy: không có tài khoản nhận nên không có mã', () => {
    const data = load('deposit-awaiting-bank-code')
    data.booking.deposit!.state = 'CANCEL_PENDING'
    expect(JSON.stringify(view(data))).not.toContain('bankCode')
  })
})
