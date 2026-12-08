// @vitest-environment node
// Hai cửa `POST /api/booking/*` chạy thật tới mock PMS (TP6-06, 08, 23; AC-F6-02, 12, 14, 18, 23).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as availabilityRoute } from '@/app/api/booking/availability/route'
import { POST as quoteRoute } from '@/app/api/booking/quote/route'
import { resetServerConfigForTests } from '@/lib/config/server'
import { resetClientIpReportsForTests } from '@/lib/request/pms-context'
import { startMockPms, type MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { captureLogs, pointWebsiteAt, TEST_SERVICE_KEY } from '../../../e2e/support/pms-harness'
import { addDays, earliestCheckIn } from './dates'
import { resetBookingLimitsForTests } from './limit'

let mock: MockPms

const checkIn = addDays(earliestCheckIn(), 20)
const checkOut = addDays(checkIn, 3)
const stay = { locale: 'vi', checkIn, checkOut, adults: 2, children: 0 }
const basket = { ...stay, rooms: [{ slug: 'double-room', quantity: 1 }] }

type Options = { headers?: Record<string, string>; raw?: string }

function request(body: unknown, { headers, raw }: Options = {}): Request {
  return new Request('http://localhost:3000/api/booking/x', {
    method: 'POST',
    headers: {
      origin: 'http://localhost:3000',
      'content-type': 'application/json',
      ...headers,
    },
    body: raw ?? JSON.stringify(body),
  })
}

const search = (body: unknown = stay, options?: Options) =>
  availabilityRoute(request(body, options))
const quote = (body: unknown = basket, options?: Options) => quoteRoute(request(body, options))

const operations = () => mock.requests.map((item) => item.operation)
const fail = (operation: string, fixture: string, headers?: Record<string, string>) =>
  mock.enqueue(operation, { kind: 'fixture', fixture, headers })

beforeEach(async () => {
  mock = await startMockPms({ serviceKey: TEST_SERVICE_KEY, demo: true })
  pointWebsiteAt(mock.origin)
  resetBookingLimitsForTests()
  resetClientIpReportsForTests()
})

afterEach(async () => {
  await mock.close()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('biên của hai cửa', () => {
  it.each([
    ['Origin lạ', { headers: { origin: 'http://evil.example' } }, 403],
    ['không phải JSON', { headers: { 'content-type': 'text/plain' } }, 415],
    ['quá 8 KB', { raw: JSON.stringify({ ...stay, pad: 'x'.repeat(8200) }) }, 413],
    ['JSON hỏng', { raw: '{' }, 400],
    ['thừa trường', { raw: JSON.stringify({ ...stay, price: '1' }) }, 400],
    ['sai kiểu', { raw: JSON.stringify({ ...stay, adults: '2' }) }, 400],
  ])('%s: từ chối, 0 lời gọi PMS', async (_name, options, status) => {
    const response = await search(stay, options)
    expect(response.status).toBe(status)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(mock.requests).toEqual([])
  })

  it.each([
    [{ checkOut: checkIn }, { checkOut: 'order' }],
    [{ checkIn: '2020-01-01', checkOut: '2020-01-02' }, { checkIn: 'past' }],
    [{ adults: 0 }, { adults: 'outOfRange' }],
    [{ checkOut: addDays(checkIn, 367) }, { checkOut: 'tooLong' }],
  ])('tiêu chí sai %o: 400 kèm lỗi trường, 0 lời gọi PMS', async (change, fields) => {
    for (const call of [search, quote]) {
      const body = call === search ? { ...stay, ...change } : { ...basket, ...change }
      const response = await call(body)
      expect(response.status).toBe(400)
      expect(await response.json()).toEqual({ status: 'invalid', fields })
    }
    expect(mock.requests).toEqual([])
  })

  it.each([
    [[]],
    [[{ slug: 'double-room', quantity: 0 }]],
    [[{ slug: 'double-room', quantity: 21 }]],
    [[{ slug: 'Double', quantity: 1 }]],
    [
      [
        { slug: 'double-room', quantity: 1 },
        { slug: 'double-room', quantity: 2 },
      ],
    ],
  ])('giỏ sai %o: 400, 0 lời gọi PMS', async (rooms) => {
    expect((await quote({ ...basket, rooms })).status).toBe(400)
    expect(mock.requests).toEqual([])
  })
})

describe('tìm phòng', () => {
  it('đúng hai lời gọi PMS; trả view model theo slug, no-store, noindex, không mã loại phòng', async () => {
    const response = await search()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-robots-tag')).toContain('noindex')
    const text = await response.text()
    expect(text).not.toMatch(/roomTypeCode|"SGL"|"DBL"|"FAM"|127\.0\.0\.1/)
    expect(text).not.toContain(TEST_SERVICE_KEY)
    const body = JSON.parse(text)
    expect(body.status).toBe('ok')
    expect(body.result.stay).toEqual({ checkIn, checkOut, adults: 2, children: 0 })
    expect(body.result.rooms.map((room: { slug: string }) => room.slug)).toEqual([
      'single-room',
      'double-room',
      'family-room',
    ])
    expect(operations().sort()).toEqual(['listRoomTypes', 'searchAvailability'])
    const sent = mock.requests.find((item) => item.operation === 'searchAvailability')!
    expect(JSON.parse(sent.body)).toEqual({
      checkInDate: checkIn,
      checkOutDate: checkOut,
      adults: 2,
      children: 0,
    })
  })

  it('không cache: mỗi lượt hỏi lại PMS', async () => {
    await search()
    await search()
    expect(operations().filter((name) => name === 'searchAvailability')).toHaveLength(2)
  })

  it.each([
    ['error.booking-unavailable', 503, { status: 'closed' }],
    ['error.rate-limited', 429, { status: 'limited' }],
    ['error.invalid-input', 400, { status: 'invalid' }],
  ])('PMS trả %s', async (fixture, status, body) => {
    fail('searchAvailability', fixture, { 'Retry-After': '11' })
    const response = await search()
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject(body)
    if (status === 429) expect(response.headers.get('retry-after')).toBe('11')
  })

  it('PMS ngắt kết nối hoặc sai dữ liệu: gián đoạn, không tự gọi lại', async () => {
    mock.enqueue('searchAvailability', { kind: 'disconnect' })
    const response = await search()
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ status: 'unavailable' })
    mock.enqueue('searchAvailability', { kind: 'raw', status: 200, body: '{}' })
    expect((await search()).status).toBe(502)
    expect(operations().filter((name) => name === 'searchAvailability')).toHaveLength(2)
  })
})

describe('báo giá', () => {
  it('tiếng Việt: hai lời gọi, đổi slug sang mã ở server, trả tổng của PMS', async () => {
    const response = await quote()
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('no-store')
    const text = await response.text()
    expect(text).not.toMatch(/roomTypeCode|"DBL"/)
    const body = JSON.parse(text)
    expect(body.quote.lines).toMatchObject([{ slug: 'double-room', quantity: 1 }])
    expect(body.quote.secondsLeft).toBeGreaterThan(890)
    expect(operations().sort()).toEqual(['createQuote', 'listRoomTypes'])
    const sent = mock.requests.find((item) => item.operation === 'createQuote')!
    expect(JSON.parse(sent.body).rooms).toEqual([{ roomTypeCode: 'DBL', quantity: 1 }])
  })

  it.each(['en', 'ja'])(
    '%s: cùng hai lời gọi; không lấy bản dịch chính sách chưa duyệt',
    async (locale) => {
      const response = await quote({ ...basket, locale })
      expect(response.status).toBe(200)
      expect(operations().sort()).toEqual(['createQuote', 'listRoomTypes'])
    },
  )

  it('slug không còn công bố: không tạo báo giá', async () => {
    const response = await quote({ ...basket, rooms: [{ slug: 'gone', quantity: 1 }] })
    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({ status: 'not-published' })
    expect(operations()).toEqual(['listRoomTypes'])
  })

  it('quá sức chứa', async () => {
    const response = await quote({ ...basket, adults: 5 })
    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({ status: 'capacity' })
  })

  it.each([
    ['error.stay-rule-violation', 422, 'stay-rule'],
    ['error.room-type-not-published', 422, 'not-published'],
    ['error.sold-out', 409, 'sold-out'],
    ['error.booking-unavailable', 503, 'closed'],
    ['error.internal-error', 502, 'unavailable'],
  ])('PMS trả %s', async (fixture, status, problem) => {
    fail('createQuote', fixture)
    const response = await quote()
    expect(response.status).toBe(status)
    const text = await response.text()
    expect(JSON.parse(text).status).toBe(problem)
    expect(text).not.toMatch(/requestId|message|roomTypeCode/)
    expect(operations().filter((name) => name === 'createQuote')).toHaveLength(1)
  })

  it('hết phòng: đổi mã của PMS sang slug', async () => {
    mock.enqueue('createQuote', {
      kind: 'raw',
      status: 409,
      headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'req-sold' },
      body: JSON.stringify({
        error: {
          code: 'SOLD_OUT',
          message: 'Sold out',
          retryable: false,
          fields: [],
          details: { roomTypeCode: 'DBL' },
        },
        requestId: 'req-sold',
      }),
    })
    expect(await (await quote()).json()).toEqual({ status: 'sold-out', slug: 'double-room' })
  })
})

describe('giới hạn trên route thật (AC-F6-23, RL-08)', () => {
  const from = (ip: string) => ({ headers: { 'x-client-ip': ip } })

  beforeEach(() => {
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    resetServerConfigForTests()
  })

  it('tìm: 20 lượt mỗi khách mỗi phút, lượt 21 trả 429 kèm giây chờ và 0 lời gọi PMS', async () => {
    for (let index = 0; index < 20; index += 1) {
      expect((await search(stay, from('198.51.100.1'))).status).toBe(200)
    }
    const before = mock.requests.length
    const refused = await search(stay, from('198.51.100.1'))
    expect(refused.status).toBe(429)
    const wait = Number(refused.headers.get('retry-after'))
    expect(wait).toBeGreaterThan(0)
    expect(wait).toBeLessThanOrEqual(60)
    expect(await refused.json()).toEqual({ status: 'limited', retryAfterSeconds: wait })
    expect(mock.requests).toHaveLength(before)
    // Khách khác không bị ảnh hưởng.
    expect((await search(stay, from('198.51.100.2'))).status).toBe(200)
  })

  it('báo giá: 6 lượt mỗi phút; số lời gọi tạo báo giá bằng số lượt được nhận', async () => {
    const statuses: number[] = []
    for (let index = 0; index < 8; index += 1) {
      statuses.push((await quote(basket, from('2001:db8:1:2::9'))).status)
    }
    expect(statuses).toEqual([200, 200, 200, 200, 200, 200, 429, 429])
    expect(operations().filter((name) => name === 'createQuote')).toHaveLength(6)
    // Cùng /64 chung mức; /64 khác thì không.
    expect((await quote(basket, from('2001:db8:1:2:ffff::1'))).status).toBe(429)
    expect((await quote(basket, from('2001:db8:1:3::1'))).status).toBe(200)
    // Tìm phòng có bộ đếm riêng.
    expect((await search(stay, from('2001:db8:1:2::9'))).status).toBe(200)
  })

  it('trần cả website cho báo giá: 30 lượt mỗi phút', async () => {
    let admitted = 0
    for (let index = 0; index < 32; index += 1) {
      const response = await quote(basket, from(`203.0.113.${index + 1}`))
      if (response.status === 200) admitted += 1
      else expect(response.status).toBe(429)
    }
    expect(admitted).toBe(30)
  })

  it('yêu cầu sai không dùng lượt của khách', async () => {
    for (let index = 0; index < 30; index += 1) {
      await search({ ...stay, adults: 0 }, from('198.51.100.7'))
    }
    expect((await search(stay, from('198.51.100.7'))).status).toBe(200)
  })

  it('PMS nhận đúng địa chỉ khách; log không chứa địa chỉ hay thân yêu cầu', async () => {
    const logs = captureLogs()
    await quote(basket, from('198.51.100.9'))
    for (const item of mock.requests) {
      expect(item.headers['x-forwarded-for']).toBe('198.51.100.9')
    }
    const written = logs.map((line) => line.text).join('\n')
    expect(written).not.toMatch(/198\.51\.100\.9|double-room|checkIn/)
    expect(written).not.toContain(checkIn)
  })
})
