// Xác minh adapter với PMS thật chạy cục bộ, dữ liệu giả lập (PO-6). Mọi phản hồi đi qua chính adapter,
// nên đã được kiểm bằng schema canonical. Phạm vi: nội dung công bố, loại phòng, ảnh, preview, tìm phòng,
// báo giá (tạo bản ghi tạm 15 phút). KHÔNG gửi đặt phòng, đối soát, Manage Booking hay hủy.
//
//   PMS_LIVE_ORIGIN       origin loopback của PMS test
//   PMS_LIVE_SERVICE_KEY  khóa dịch vụ của môi trường test đó
//   PMS_LIVE_PHASE        unpublished | published | request-mode | deposit-required |
//                         client-ip-untrusted | client-ip-trusted
//   PMS_LIVE_PREVIEW_TOKEN  (published) token do PMS Admin phát cho bản nháp đã lưu
//   PMS_LIVE_UNPUBLISHED_CODE  (published) mã loại phòng KHÔNG được bán trên website
import { appendFileSync } from 'node:fs'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { resetServerConfigForTests } from '@/lib/config/server'
import {
  createQuote,
  getRoomType,
  getRoomTypeImage,
  getSiteConfig,
  getWebsiteContent,
  getWebsiteContentPreview,
  listRoomTypes,
  searchAvailability,
  IMAGE_VARIANTS,
  type PmsResult,
  type QuoteRequest,
} from '@/lib/pms'

const LOOPBACK = ['localhost', '127.0.0.1', '[::1]']
const origin = process.env.PMS_LIVE_ORIGIN
const serviceKey = process.env.PMS_LIVE_SERVICE_KEY
const phase = process.env.PMS_LIVE_PHASE
const report = process.env.PMS_LIVE_REPORT

if (!origin || !serviceKey || !phase) {
  throw new Error('Cần PMS_LIVE_ORIGIN, PMS_LIVE_SERVICE_KEY và PMS_LIVE_PHASE. Chưa xác minh gì.')
}
if (!LOOPBACK.includes(new URL(origin).hostname)) {
  throw new Error('Chỉ xác minh với PMS cục bộ (loopback). Không bao giờ chạy với production.')
}

function connectWith(key: string) {
  vi.stubEnv('PMS_ORIGIN', origin)
  vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', key)
  vi.stubEnv('CANONICAL_ORIGIN', 'http://localhost:3000')
  vi.stubEnv('ALLOWED_HOSTS', 'localhost:3000')
  resetServerConfigForTests()
}

beforeAll(() => {
  connectWith(serviceKey)
  // Bằng chứng: chép bản ghi log an toàn của adapter (không có URL, header, thân hay bí mật).
  for (const level of ['info', 'warn', 'error'] satisfies (keyof Console)[]) {
    vi.spyOn(console, level).mockImplementation((line: unknown) => {
      if (report) appendFileSync(report, `${phase} ${level} ${String(line)}\n`)
    })
  }
})

function note(text: string) {
  if (report) appendFileSync(report, `${phase} note ${text}\n`)
}

function data<T>(result: PmsResult<T>): T {
  if (!result.ok) throw new Error(`PMS trả lỗi: ${JSON.stringify(result.failure)}`)
  return result.data
}

function day(offset: number): string {
  const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
  return formatter.format(new Date(Date.now() + offset * 86_400_000))
}

const stay = () => ({ checkInDate: day(10), checkOutDate: day(13), adults: 1, children: 0 })

async function sellable() {
  const search = data(await searchAvailability(stay()))
  const room = search.roomTypes.find((item) => !item.soldOut && item.maxSelectable > 0)
  if (!room) throw new Error('Không có loại phòng còn bán cho khoảng ngày thử')
  return { search, room }
}

const quoteFor = (roomTypeCode: string, quantity = 1, adults = 1): QuoteRequest => ({
  ...stay(),
  adults,
  rooms: [{ roomTypeCode, quantity }],
})

describe.runIf(phase === 'unpublished')('trước khi xuất bản, chưa mở đặt phòng', () => {
  it('site-config và website-content chưa công bố ⇒ NOT_FOUND', async () => {
    for (const result of [await getSiteConfig('vi'), await getWebsiteContent('vi')]) {
      expect(result).toMatchObject({ ok: false, failure: { code: 'NOT_FOUND', status: 404 } })
    }
  })

  it('chưa loại phòng nào được bán ⇒ danh sách rỗng', async () => {
    expect(data(await listRoomTypes('vi')).roomTypes).toEqual([])
  })

  it('preview với token giả ⇒ NOT_FOUND', async () => {
    expect(await getWebsiteContentPreview('forged-token', 'vi')).toMatchObject({
      failure: { code: 'NOT_FOUND' },
    })
  })

  it('tìm phòng ⇒ BOOKING_UNAVAILABLE với lý do hợp lệ', async () => {
    const result = await searchAvailability(stay())
    expect(result).toMatchObject({
      failure: { code: 'BOOKING_UNAVAILABLE', status: 503, retryable: true },
    })
    if (!result.ok && result.failure.kind === 'pms-error') {
      note(`booking_unavailable reason=${result.failure.details.reason}`)
      expect(result.failure.details.reason).toBeDefined()
    }
  })
})

describe.runIf(phase === 'published')('TP-F2-90…93: sau khi xuất bản', () => {
  it('site-config: 200 rồi 304 qua ETag', async () => {
    const first = await getSiteConfig('vi')
    const site = data(first)
    const second = await getSiteConfig('vi')
    expect(first).toMatchObject({ meta: { status: 200 } })
    expect(second).toMatchObject({ meta: { status: 304 } })
    expect(data(second)).toEqual(site)
    expect(site.bookingEnabled).toBe(true)
    note(
      `site-config etag=${first.ok && first.meta.etag?.slice(0, 18)} contentVersion=${site.contentVersion} mode=${site.bookingMode}`,
    )
  })

  it('website-content: 200 rồi 304; có trường null; cùng contentVersion', async () => {
    const first = await getWebsiteContent('vi')
    const content = data(first)
    const second = await getWebsiteContent('vi')
    expect(second).toMatchObject({ meta: { status: 304 } })
    expect(data(second)).toEqual(content)
    expect(content.contentVersion).toBe(data(await getSiteConfig('vi')).contentVersion)
    const nulls = Object.entries(content.content).filter(([, value]) => value === null)
    expect(nulls.length).toBeGreaterThan(0)
    note(
      `website-content etag=${first.ok && first.meta.etag} nullFields=${nulls.map(([key]) => key).join(',')}`,
    )
  })

  it('preview: token do PMS phát trả bản nháp; token sai ⇒ NOT_FOUND', async () => {
    const token = process.env.PMS_LIVE_PREVIEW_TOKEN
    if (!token) throw new Error('Cần PMS_LIVE_PREVIEW_TOKEN')
    const preview = data(await getWebsiteContentPreview(token, 'vi'))
    const published = data(await getWebsiteContent('vi'))
    expect(preview.preview).toBe(true)
    expect(preview.content.heroTitle).not.toBe(published.content.heroTitle)
    expect(await getWebsiteContentPreview(`${token}x`, 'vi')).toMatchObject({
      failure: { code: 'NOT_FOUND' },
    })
    note(`preview draftVersion=${preview.draftVersion}`)
  })

  it('loại phòng: danh sách, chi tiết 200 rồi 304, slug lạ ⇒ NOT_FOUND', async () => {
    const { roomTypes } = data(await listRoomTypes('vi'))
    expect(roomTypes.length).toBeGreaterThanOrEqual(2)
    expect(await listRoomTypes('vi')).toMatchObject({ meta: { status: 304 } })
    for (const item of roomTypes) {
      const detail = data(await getRoomType(item.slug, 'vi')).roomType
      expect(detail.roomTypeCode).toBe(item.roomTypeCode)
      expect(await getRoomType(item.slug, 'vi')).toMatchObject({ meta: { status: 304 } })
    }
    expect(await getRoomType('khong-ton-tai', 'vi')).toMatchObject({
      failure: { code: 'NOT_FOUND' },
    })
    note(
      `room-types count=${roomTypes.length} withCover=${roomTypes.filter((r) => r.coverImage).length}`,
    )
  })

  it('ảnh: WebP thật cho ba biến thể, 304 theo ETag, ảnh lạ ⇒ NOT_FOUND', async () => {
    const { roomTypes } = data(await listRoomTypes('vi'))
    const withCover = roomTypes.find((item) => item.coverImage)
    if (!withCover?.coverImage) throw new Error('Cần ít nhất một loại phòng có ảnh')
    const target = { slug: withCover.slug, imageId: withCover.coverImage.imageId }
    for (const variant of IMAGE_VARIANTS) {
      const image = data(await getRoomTypeImage({ ...target, variant }))
      if (image.status !== 200) throw new Error('phải là 200')
      const bytes = Buffer.from(await new Response(image.body).arrayBuffer())
      expect(bytes.subarray(0, 4).toString()).toBe('RIFF')
      expect(bytes.subarray(8, 12).toString()).toBe('WEBP')
      expect(image.etag).toBeTruthy()
      const again = data(await getRoomTypeImage({ ...target, variant, ifNoneMatch: image.etag }))
      expect(again.status).toBe(304)
      note(`image variant=${variant} bytes=${bytes.length} then 304`)
    }
    expect(
      await getRoomTypeImage({
        ...target,
        imageId: '00000000-0000-0000-0000-000000000000',
        variant: 'card',
      }),
    ).toMatchObject({ failure: { code: 'NOT_FOUND' } })
  })

  it('tìm phòng: giá theo từng đêm, chỉ loại phòng đang bán', async () => {
    const { search } = await sellable()
    const { roomTypes } = data(await listRoomTypes('vi'))
    const published = new Set(roomTypes.map((item) => item.roomTypeCode))
    for (const room of search.roomTypes) {
      expect(published.has(room.roomTypeCode)).toBe(true)
      expect(room.nightlyBreakdown).toHaveLength(3)
    }
    note(`availability currency=${search.currency} roomTypes=${search.roomTypes.length}`)
  })

  it('báo giá: 201 hợp lệ với khối deposit', async () => {
    const { room } = await sellable()
    const result = await createQuote(quoteFor(room.roomTypeCode))
    expect(result).toMatchObject({ ok: true, meta: { status: 201 } })
    const { quote } = data(result)
    expect(quote.rooms[0].nightlyBreakdown).toHaveLength(3)
    expect(Date.parse(quote.expiresAt)).toBeGreaterThan(Date.now())
    note(
      `quote total=${quote.total} mode=${quote.bookingMode} deposit=${quote.deposit.type} required=${quote.deposit.required} policyRevision=${quote.cancellationPolicy.revision}`,
    )
  })

  it('lỗi thật của PMS khớp phong bì canonical', async () => {
    const { room } = await sellable()
    const unpublished = process.env.PMS_LIVE_UNPUBLISHED_CODE
    if (!unpublished) throw new Error('Cần PMS_LIVE_UNPUBLISHED_CODE')
    const cases: [string, Promise<PmsResult<unknown>>][] = [
      ['ROOM_TYPE_NOT_PUBLISHED', createQuote(quoteFor(unpublished))],
      ['SOLD_OUT', createQuote(quoteFor(room.roomTypeCode, room.availableQuantity + 1, 1))],
      ['CAPACITY_EXCEEDED', createQuote(quoteFor(room.roomTypeCode, 1, 20))],
      ['INVALID_INPUT', searchAvailability({ ...stay(), checkInDate: day(-3) })],
    ]
    for (const [code, pending] of cases) {
      const result = await pending
      expect(result).toMatchObject({ ok: false, failure: { kind: 'pms-error', code } })
      if (!result.ok && result.failure.kind === 'pms-error') {
        note(
          `error ${code} status=${result.failure.status} details=${JSON.stringify(result.failure.details)} fields=${JSON.stringify(result.failure.fields)}`,
        )
      }
    }
  })

  it('khóa dịch vụ sai ⇒ UNAUTHENTICATED', async () => {
    connectWith(`wrong-${serviceKey}`)
    try {
      expect(await listRoomTypes('vi')).toMatchObject({
        failure: { code: 'UNAUTHENTICATED', status: 401, category: 'configuration' },
      })
    } finally {
      connectWith(serviceKey)
    }
  })
})

describe.runIf(phase === 'request-mode')('chế độ Request', () => {
  it('báo giá: required = false, requiredAmount = "0"', async () => {
    const { room } = await sellable()
    const { quote } = data(await createQuote(quoteFor(room.roomTypeCode)))
    expect(quote.bookingMode).toBe('REQUEST')
    expect(quote.deposit).toMatchObject({ required: false, requiredAmount: '0' })
    note(`quote mode=REQUEST deposit=${quote.deposit.type} required=${quote.deposit.required}`)
  })
})

describe.runIf(phase === 'deposit-required')('cọc bắt buộc', () => {
  it('báo giá mang chính sách PERCENTAGE và số tiền cọc', async () => {
    const { room } = await sellable()
    const { quote } = data(await createQuote(quoteFor(room.roomTypeCode)))
    expect(quote.deposit).toMatchObject({ type: 'PERCENTAGE', required: true })
    expect(quote.deposit.requiredAmount).toMatch(/^[1-9][0-9]*$/)
    note(
      `quote deposit=PERCENTAGE percentage=${quote.deposit.percentage} requiredAmount=${quote.deposit.requiredAmount} total=${quote.total}`,
    )
  })
})

// Hợp đồng proxy tin cậy (PO-2). Mỗi pha cần một PMS vừa khởi động (bộ đếm 60/phút còn trống).
describe.runIf(phase === 'client-ip-untrusted')('PMS KHÔNG tin proxy', () => {
  it('X-Forwarded-For bị bỏ qua: nhiều địa chỉ khách vẫn chung một bộ đếm', async () => {
    let limited = 0
    for (let index = 1; index <= 65; index += 1) {
      const result = await listRoomTypes('vi', { clientIp: `203.0.113.${index}` })
      if (!result.ok && result.failure.kind === 'pms-error') {
        expect(result.failure.code).toBe('RATE_LIMITED')
        expect(result.failure.retryAfterSeconds).toBeGreaterThan(0)
        limited += 1
      }
    }
    note(`untrusted proxy: 65 distinct client IPs, rate limited=${limited}`)
    expect(limited).toBeGreaterThan(0)
  })
})

describe.runIf(phase === 'client-ip-trusted')('PMS tin máy chủ website', () => {
  it('mỗi X-Forwarded-For có bộ đếm riêng', async () => {
    let limited = 0
    for (let index = 0; index < 62; index += 1) {
      const result = await listRoomTypes('vi', { clientIp: '203.0.113.1' })
      if (!result.ok) {
        expect(result.failure).toMatchObject({ code: 'RATE_LIMITED' })
        limited += 1
      }
    }
    const other = await listRoomTypes('vi', { clientIp: '203.0.113.2' })
    note(`trusted proxy: first IP limited=${limited}/62, second IP ok=${other.ok}`)
    expect(limited).toBe(2)
    expect(other.ok).toBe(true)
  })
})
