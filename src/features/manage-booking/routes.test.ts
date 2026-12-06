// @vitest-environment node
// Năm cửa quản lý đặt phòng chạy thật tới mock PMS (FE-08/04: T8-01…T8-08; AC-F8-02, 03, 04, 09, 10, 11).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as cancelModule from '@/app/api/manage-booking/cancel/route'
import * as closeModule from '@/app/api/manage-booking/close/route'
import * as detailModule from '@/app/api/manage-booking/detail/route'
import * as exchangeModule from '@/app/api/manage-booking/exchange/route'
import * as lookupModule from '@/app/api/manage-booking/lookup/route'
import { resetServerConfigForTests } from '@/lib/config/server'
import type { ManageDetailResponse } from '@/lib/pms'
import { resetClientIpReportsForTests } from '@/lib/request/pms-context'
import { startMockPms, type MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { fixture } from '../../../e2e/support/pms-contract'
import {
  captureLogs,
  closedOrigin,
  pointWebsiteAt,
  shortenTimeouts,
  TEST_SERVICE_KEY,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import { resetManageLimitsForTests } from './limit'
import { MANAGE_COOKIE } from './session'

const SECRET = 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET'
const ORIGIN = 'http://localhost:3000'
const MINUTE = 60_000
const REFERENCE = '7K3M9Q2XDA'
const EMAIL = 'guest.probe@example.com'
const LINK_TOKEN = 'link-token-probe-000000000000000000000000000'
const SESSION_TOKEN = 'pms-session-probe-00000000000000000000000000'

let mock: MockPms
let logs: CapturedLog[]

type Route = (request: Request) => Promise<Response>
type Options = { headers?: Record<string, string>; raw?: string; cookie?: string | null }
type Answer = {
  http: number
  body: Record<string, unknown>
  text: string
  setCookie: string | null
  headers: Headers
}

/** Một trình duyệt: các tab dùng chung một hũ cookie. */
function browser() {
  const jar: { cookie?: string } = {}
  async function post(route: Route, body: unknown, options: Options = {}): Promise<Answer> {
    const cookie = options.cookie === undefined ? jar.cookie : (options.cookie ?? undefined)
    const response = await route(
      new Request(`${ORIGIN}/api/manage-booking/x`, {
        method: 'POST',
        headers: {
          origin: ORIGIN,
          'content-type': 'application/json',
          ...(cookie ? { cookie } : {}),
          ...options.headers,
        },
        body: options.raw ?? JSON.stringify(body),
      }),
    )
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) {
      jar.cookie = /Max-Age=0/.test(setCookie) ? undefined : setCookie.split(';')[0]
    }
    const text = await response.text()
    return {
      http: response.status,
      body: JSON.parse(text) as Record<string, unknown>,
      text,
      setCookie,
      headers: response.headers,
    }
  }
  const lookup = (body: object = {}, options?: Options) =>
    post(lookupModule.POST, { reference: REFERENCE, email: EMAIL, ...body }, options)
  const exchange = (token = LINK_TOKEN, options?: Options) =>
    post(exchangeModule.POST, { token }, options)
  const detail = (locale = 'vi', options?: Options) => post(detailModule.POST, { locale }, options)
  /** Lần tự kiểm tra cọc: chỉ trạng thái (PERF-1C). */
  const watchDetail = (locale = 'vi', options?: Options) => post(detailModule.POST, { locale, watch: true }, options)
  const cancel = (viewId: unknown, options?: Options) =>
    post(cancelModule.POST, { viewId, confirm: true }, options)
  const close = (options?: Options) => post(closeModule.POST, {}, options)
  /** Mở liên kết rồi đọc chi tiết. */
  async function open(token = SESSION_TOKEN) {
    sessionAnswer({ token })
    await exchange()
    const shown = await detail()
    return { shown, viewId: shown.body.viewId as string }
  }
  return { jar, post, lookup, exchange, detail, watchDetail, cancel, close, open }
}

const json = { 'Content-Type': 'application/json' }

/** Fixture đổi liên kết ghi mốc cố định trong quá khứ: ca thử cần một phiên còn hạn. */
function sessionAnswer({ token = SESSION_TOKEN, lifetime = 20 * MINUTE } = {}) {
  mock.enqueue('exchangeManageToken', {
    kind: 'raw',
    status: 200,
    headers: json,
    body: JSON.stringify({
      sessionToken: token,
      expiresAt: new Date(Date.now() + lifetime).toISOString().replace(/\.\d{3}Z$/, 'Z'),
    }),
  })
}

const calls = (operation: string) => mock.requests.filter((item) => item.operation === operation)
const cancels = () => calls('cancelManageBooking')
const keys = () => cancels().map((item) => item.headers['idempotency-key'])
const answerWith = (operation: string, fixture: string, times = 1) =>
  mock.enqueue(operation, { kind: 'fixture', fixture }, times)

/** Đẩy đồng hồ của website. */
function later(milliseconds: number): void {
  const target = Date.now() + milliseconds
  vi.spyOn(Date, 'now').mockImplementation(() => target)
}

function configure(overrides: Record<string, string> = {}) {
  pointWebsiteAt(mock.origin)
  vi.stubEnv('BOOKING_ATTEMPT_SECRET', SECRET)
  for (const [name, value] of Object.entries(overrides)) vi.stubEnv(name, value)
  resetServerConfigForTests()
}

beforeEach(async () => {
  logs = captureLogs()
  mock = await startMockPms({ serviceKey: TEST_SERVICE_KEY })
  configure()
  resetManageLimitsForTests()
  resetClientIpReportsForTests()
})

afterEach(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  resetServerConfigForTests()
  await mock.close()
})

const ROUTES = [
  ['lookup', lookupModule, { reference: REFERENCE, email: EMAIL }],
  ['exchange', exchangeModule, { token: LINK_TOKEN }],
  ['detail', detailModule, { locale: 'vi' }],
  ['cancel', cancelModule, { viewId: 'a'.repeat(22), confirm: true }],
  ['close', closeModule, {}],
] as const

describe('biên chung', () => {
  it.each(ROUTES)('%s chỉ nhận POST: GET, HEAD không có handler', (_name, module) => {
    expect(Object.keys(module)).toEqual(['POST'])
  })

  it.each(ROUTES)(
    '%s từ chối khác origin, không JSON, quá cỡ, trường lạ: không gọi PMS, không đụng cookie',
    async (_name, module, body) => {
      const { post } = browser()
      const refused = [
        await post(module.POST, body, { headers: { origin: 'https://evil.example' } }),
        await post(module.POST, body, { headers: { 'content-type': 'text/plain' } }),
        await post(module.POST, body, { raw: JSON.stringify({ pad: 'x'.repeat(5000) }) }),
        await post(module.POST, { ...body, extra: 1 }),
        await post(module.POST, body, { raw: 'không phải json' }),
      ]
      expect(refused.map((answer) => answer.http)).toEqual([
        403,
        415,
        413,
        expect.any(Number),
        expect.any(Number),
      ])
      for (const answer of refused) {
        expect(answer.http).toBeGreaterThanOrEqual(400)
        expect(answer.setCookie).toBeNull()
        expect(answer.headers.get('cache-control')).toBe('no-store')
        expect(answer.headers.get('x-robots-tag')).toBe('noindex, nofollow, noarchive')
        expect(answer.headers.get('referrer-policy')).toBe('no-referrer')
      }
      expect(mock.requests).toHaveLength(0)
    },
  )

  it('thiếu bí mật: đóng cửa trước khi gọi PMS (không gửi thư, không dùng mất liên kết); đóng phiên vẫn được', async () => {
    configure({ BOOKING_ATTEMPT_SECRET: '' })
    const { lookup, exchange, detail, cancel, close } = browser()
    for (const answer of [
      await lookup(),
      await exchange(),
      await detail(),
      await cancel('a'.repeat(22)),
    ]) {
      expect(answer.http).toBe(503)
      expect(answer.body).toEqual({ status: 'unavailable' })
    }
    expect(mock.requests).toHaveLength(0)
    expect((await close()).body).toEqual({ status: 'closed' })
  })
})

describe('tra cứu', () => {
  it('chuẩn hóa mã và email, giữ 202, không trả lại dữ liệu đã gửi', async () => {
    const { lookup } = browser()
    const answer = await lookup({ reference: ' 7k3m9 q2xda ', email: `  ${EMAIL} ` })
    expect(answer.http).toBe(202)
    expect(answer.body).toEqual({ status: 'sent' })
    expect(answer.setCookie).toBeNull()
    const [call] = calls('requestManageLink')
    expect(JSON.parse(call!.body)).toEqual({ reference: REFERENCE, email: EMAIL })
    expect(call!.url).not.toContain(REFERENCE)
    expect(call!.url).not.toContain('example')
  })

  it('mọi đầu vào đúng hình dạng cho cùng một phản hồi, dù đặt phòng có khớp hay không', async () => {
    const { lookup } = browser()
    const first = await lookup()
    const second = await lookup({ reference: 'ZZZZZZZZZZ', email: 'nobody@example.org' })
    expect([second.http, second.text]).toEqual([first.http, first.text])
    expect([...second.headers].filter(([name]) => name !== 'date')).toEqual(
      [...first.headers].filter(([name]) => name !== 'date'),
    )
  })

  it.each([
    [
      { reference: '', email: '' },
      { reference: 'required', email: 'required' },
    ],
    [
      { reference: '7K3M9Q2XD', email: 'a@b' },
      { reference: 'invalid', email: 'invalid' },
    ],
    // Mã nội bộ của PMS không phải mã trực tuyến; chữ I, L, O, U không có trong bảng mã.
    [{ reference: 'R20261201-000002' }, { reference: 'invalid' }],
    [{ reference: 'IIIIIIIIII' }, { reference: 'invalid' }],
    [{ email: `${'a'.repeat(250)}@example.com` }, { email: 'tooLong' }],
  ])('đầu vào sai hình dạng %j: lỗi trên ô, không gọi PMS', async (input, fields) => {
    const { lookup } = browser()
    const answer = await lookup(input)
    expect(answer.http).toBe(400)
    expect(answer.body).toEqual({ status: 'invalid', fields })
    expect(mock.requests).toHaveLength(0)
  })

  it('PMS 429 và 400', async () => {
    const { lookup } = browser()
    answerWith('requestManageLink', 'error.rate-limited')
    const limited = await lookup()
    expect(limited.http).toBe(429)
    expect(limited.body).toEqual({ status: 'limited', retryAfterSeconds: 2 })
    expect(limited.headers.get('retry-after')).toBe('2')
    answerWith('requestManageLink', 'error.invalid-input')
    expect((await lookup()).body.status).toBe('invalid')
  })

  it('giới hạn của website: lượt thứ sáu trong phút không tới PMS', async () => {
    const { lookup } = browser()
    for (let index = 0; index < 5; index += 1) expect((await lookup()).body.status).toBe('sent')
    const refused = await lookup()
    expect(refused.http).toBe(429)
    expect(refused.body.status).toBe('limited')
    expect(calls('requestManageLink')).toHaveLength(5)
    later(MINUTE + 1)
    expect((await lookup()).body.status).toBe('sent')
  })

  it('đầu vào sai không tốn lượt', async () => {
    const { lookup } = browser()
    for (let index = 0; index < 10; index += 1) await lookup({ reference: 'abc' })
    expect((await lookup()).body.status).toBe('sent')
  })

  it.each([
    ['mất kết nối', { kind: 'disconnect' } as const, 'unknown'],
    ['PMS 500', { kind: 'fixture', fixture: 'error.internal-error' } as const, 'unknown'],
    [
      'khóa dịch vụ sai',
      { kind: 'fixture', fixture: 'error.unauthenticated' } as const,
      'unavailable',
    ],
  ])('%s: %o ⇒ %s, đúng một lời gọi', async (_name, scenario, status) => {
    const { lookup } = browser()
    mock.enqueue('requestManageLink', scenario)
    const answer = await lookup()
    expect(answer.body).toEqual({ status })
    expect(answer.http).toBe(502)
    expect(calls('requestManageLink')).toHaveLength(1)
  })

  it('PMS không nghe: chắc chắn chưa gửi', async () => {
    configure({ PMS_ORIGIN: await closedOrigin() })
    expect((await browser().lookup()).body).toEqual({ status: 'unavailable' })
  })
})

describe('đổi liên kết', () => {
  it('thành công: một lời gọi, cookie HttpOnly mã hóa, trình duyệt không nhận token nào', async () => {
    const { exchange } = browser()
    sessionAnswer()
    const answer = await exchange()
    expect(answer.http).toBe(200)
    expect(answer.body).toEqual({ status: 'ok' })
    expect(JSON.parse(calls('exchangeManageToken')[0]!.body)).toEqual({ token: LINK_TOKEN })
    const cookie = answer.setCookie!
    expect(cookie).toMatch(new RegExp(`^${MANAGE_COOKIE}=[A-Za-z0-9_-]+;`))
    expect(cookie).toContain('Path=/api/manage-booking')
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Strict')
    // Canonical là http://localhost; HTTPS mới có `Secure`.
    expect(cookie).not.toContain('Secure')
    expect(cookie).not.toContain('Domain=')
    const maxAge = Number(/Max-Age=(\d+)/.exec(cookie)![1])
    expect(maxAge).toBeGreaterThan(19 * 60)
    expect(maxAge).toBeLessThanOrEqual(20 * 60)
    for (const secret of [SESSION_TOKEN, LINK_TOKEN]) {
      expect(cookie).not.toContain(secret)
      expect(Buffer.from(cookie.split(/[=;]/)[1]!, 'base64url').toString()).not.toContain(secret)
      expect(answer.text).not.toContain(secret)
    }
  })

  it('website chạy HTTPS: cookie có Secure', async () => {
    configure({
      CANONICAL_ORIGIN: 'https://hotel.example',
      ALLOWED_HOSTS: 'hotel.example',
      TRUSTED_CLIENT_IP_HEADER: 'x-client-ip',
    })
    sessionAnswer()
    const answer = await browser().exchange(LINK_TOKEN, {
      headers: { origin: 'https://hotel.example', 'x-client-ip': '203.0.113.7' },
    })
    expect(answer.setCookie).toContain('; Secure')
    expect(calls('exchangeManageToken')[0]!.headers['x-forwarded-for']).toBe('203.0.113.7')
  })

  it.each([
    ['PMS cho phiên 1 giờ: website vẫn dừng ở 20 phút', 60 * MINUTE, 20 * 60],
    ['PMS cho phiên ngắn hơn: theo PMS', 5 * MINUTE, 5 * 60],
  ])('%s', async (_name, lifetime, most) => {
    sessionAnswer({ lifetime })
    const answer = await browser().exchange()
    const maxAge = Number(/Max-Age=(\d+)/.exec(answer.setCookie!)![1])
    expect(maxAge).toBeLessThanOrEqual(most)
    expect(maxAge).toBeGreaterThan(most - 5)
  })

  it('phiên PMS trả về đã hết hạn: không tạo cookie, coi như chưa rõ', async () => {
    sessionAnswer({ lifetime: -MINUTE })
    const answer = await browser().exchange()
    expect(answer.body).toEqual({ status: 'unknown' })
    expect(answer.setCookie).toBeNull()
  })

  it('liên kết dùng lại, hết hạn hay sai: cùng một câu trả lời, không cookie, phiên đang có giữ nguyên', async () => {
    const client = browser()
    const { viewId } = await client.open()
    answerWith('exchangeManageToken', 'error.manage-token-invalid', 2)
    const replayed = await client.exchange()
    const other = await client.exchange('another-token-0000000000000000')
    expect(replayed.body).toEqual({ status: 'link-invalid' })
    expect([other.http, other.text]).toEqual([replayed.http, replayed.text])
    expect(replayed.setCookie).toBeNull()
    expect((await client.detail()).body.viewId).toBe(viewId)
  })

  it.each([
    '',
    'short',
    'has space in the token 000000',
    'a'.repeat(200),
    'ký-tự-lạ-000000000000000',
  ])('token sai hình dạng %j: link-invalid, không gọi PMS', async (token) => {
    const answer = await browser().exchange(token)
    expect(answer.body).toEqual({ status: 'link-invalid' })
    expect(mock.requests).toHaveLength(0)
  })

  it.each([
    ['mất kết nối sau khi gửi', { kind: 'disconnect' } as const, 'unknown'],
    ['PMS 500', { kind: 'fixture', fixture: 'error.internal-error' } as const, 'unknown'],
    ['PMS 429', { kind: 'fixture', fixture: 'error.rate-limited' } as const, 'limited'],
    [
      'khóa dịch vụ sai',
      { kind: 'fixture', fixture: 'error.unauthenticated' } as const,
      'unavailable',
    ],
  ])('%s: đúng MỘT lời gọi, không tự gửi lại', async (_name, scenario, status) => {
    mock.enqueue('exchangeManageToken', scenario)
    const answer = await browser().exchange()
    expect(answer.body.status).toBe(status)
    expect(answer.setCookie).toBeNull()
    expect(calls('exchangeManageToken')).toHaveLength(1)
  })

  it('quá hạn chờ PMS: chưa rõ, một lời gọi', async () => {
    shortenTimeouts(50)
    mock.enqueue('exchangeManageToken', { kind: 'delay', ms: 500 })
    expect((await browser().exchange()).body).toEqual({ status: 'unknown' })
    expect(calls('exchangeManageToken')).toHaveLength(1)
  })

  it('giới hạn của website: lượt thứ mười một không tới PMS', async () => {
    const { exchange } = browser()
    answerWith('exchangeManageToken', 'error.manage-token-invalid', 10)
    for (let index = 0; index < 10; index += 1) await exchange()
    expect((await exchange()).body.status).toBe('limited')
    expect(calls('exchangeManageToken')).toHaveLength(10)
  })
})

describe('chi tiết', () => {
  it('chưa có phiên: none, không gọi PMS, không đặt cookie', async () => {
    const answer = await browser().detail()
    expect(answer.body).toEqual({ status: 'none' })
    expect(answer.setCookie).toBeNull()
    expect(mock.requests).toHaveLength(0)
  })

  it('có phiên: gửi phiên qua header, trả view model, không gia hạn, không lộ phiên', async () => {
    const client = browser()
    const { shown } = await client.open()
    expect(shown.http).toBe(200)
    expect(shown.body).toMatchObject({
      status: 'ok',
      viewId: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
      booking: { reference: REFERENCE, status: 'CONFIRMED', cancellation: { available: true } },
    })
    expect(shown.setCookie).toBeNull()
    expect(shown.headers.get('cache-control')).toBe('no-store')
    expect(shown.text).not.toContain(SESSION_TOKEN)
    const [call] = calls('getManageBooking')
    expect(call!.headers['x-manage-session']).toBe(SESSION_TOKEN)
    expect(call!.url).toBe('/api/public/v1/manage-booking/detail')
  })

  it('tải lại và đổi ngôn ngữ trong hạn phiên: đọc mới mỗi lần, định dạng theo ngôn ngữ', async () => {
    const client = browser()
    const { shown, viewId } = await client.open()
    later(10 * MINUTE)
    const english = await client.detail('en')
    expect(english.body.viewId).toBe(viewId)
    expect(english.body.expiresInSeconds).toBeLessThanOrEqual(10 * 60)
    const stay = (answer: Answer) => (answer.body.booking as { stay: object }).stay
    expect(stay(shown)).toMatchObject({ checkInText: 'Th 4, 30/09/2026' })
    expect(stay(english)).toMatchObject({ checkInText: 'Wed, 30 Sep 2026' })
    expect(calls('getManageBooking')).toHaveLength(2)
  })

  it('ảnh loại phòng: đúng một lời gọi danh sách theo ngôn ngữ cho cả nhiều loại phòng, không mang phiên', async () => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    const data = fixture('manage-detail.cancellable') as ManageDetailResponse
    data.booking.rooms = [
      { roomTypeCode: 'DBL-SEA', roomTypeName: 'Deluxe Double', quantity: 1 },
      {
        roomTypeCode: 'DELUXE-OCEAN-VIEW-KING-BALCONY-SUITE-001',
        roomTypeName: 'Family Suite',
        quantity: 2,
      },
    ]
    mock.enqueue('getManageBooking', {
      kind: 'raw',
      status: 200,
      headers: json,
      body: JSON.stringify(data),
    })
    const answer = await client.detail('en')
    expect(answer.body).toMatchObject({
      booking: {
        rooms: [
          { slug: 'deluxe-double', image: { src: expect.stringContaining('/media/room-types/') } },
          { slug: 'family-suite', quantity: 2 },
        ],
      },
    })
    const lists = calls('listRoomTypes')
    expect(lists).toHaveLength(1)
    expect(lists[0]!.url).toBe('/api/public/v1/room-types?locale=en')
    expect(lists[0]!.headers).not.toHaveProperty('x-manage-session')
    expect(answer.headers.get('cache-control')).toBe('no-store')
    for (const secret of ['DBL-SEA', 'roomTypeCode', TEST_SERVICE_KEY, SESSION_TOKEN]) {
      expect(answer.text).not.toContain(secret)
    }
  })

  it('lần tự kiểm tra cọc (watch) không gọi danh mục loại phòng; lần đọc đầy đủ vẫn gọi (PERF-1C)', async () => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    const data = fixture('manage-detail.cancellable') as ManageDetailResponse
    data.booking.rooms = [{ roomTypeName: 'Deluxe Double', roomTypeCode: 'DBL-SEA', quantity: 1 }]
    for (let times = 0; times < 2; times += 1) {
      mock.enqueue('getManageBooking', { kind: 'raw', status: 200, headers: json, body: JSON.stringify(data) })
    }
    const watched = await client.watchDetail('en')
    expect(watched.body).toMatchObject({ status: 'ok' })
    expect(calls('listRoomTypes')).toHaveLength(0)
    expect(calls('getManageBooking')).toHaveLength(1)
    await client.detail('en')
    expect(calls('listRoomTypes')).toHaveLength(1)
  })

  it('PMS cũ không gửi mã loại phòng: không gọi danh sách, chỉ tên và số lượng', async () => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    const data = fixture('manage-detail.cancellable') as ManageDetailResponse
    data.booking.rooms = [{ roomTypeName: 'Deluxe Double', quantity: 1 }]
    mock.enqueue('getManageBooking', {
      kind: 'raw',
      status: 200,
      headers: json,
      body: JSON.stringify(data),
    })
    const answer = await client.detail()
    expect(answer.body).toMatchObject({
      status: 'ok',
      booking: { rooms: [{ name: 'Deluxe Double', quantity: 1 }] },
    })
    expect(calls('listRoomTypes')).toHaveLength(0)
  })

  it.each([
    ['429', { kind: 'fixture', fixture: 'error.rate-limited' } as const],
    ['500', { kind: 'fixture', fixture: 'error.internal-error' } as const],
    ['mất kết nối', { kind: 'disconnect' } as const],
    ['sai hợp đồng', { kind: 'raw', status: 200, headers: json, body: '{}' } as const],
  ])(
    'danh sách loại phòng lỗi (%s): đặt phòng vẫn hiện, không ảnh hay liên kết',
    async (_n, scenario) => {
      const client = browser()
      sessionAnswer()
      await client.exchange()
      mock.enqueue('listRoomTypes', scenario)
      const answer = await client.detail()
      expect(answer.body).toMatchObject({ status: 'ok', booking: { reference: REFERENCE } })
      expect((answer.body.booking as { rooms: object[] }).rooms).toEqual([
        { name: 'Deluxe Double', quantity: 1 },
      ])
      expect(answer.setCookie).toBeNull()
      expect(calls('listRoomTypes')).toHaveLength(1)
    },
  )

  it('quá hạn phiên: server tự chặn dù trình duyệt còn gửi cookie; không gọi PMS; xóa cookie', async () => {
    const client = browser()
    await client.open()
    const stale = client.jar.cookie!
    later(20 * MINUTE + 1000)
    const answer = await client.detail('vi', { cookie: stale })
    expect(answer.body).toEqual({ status: 'expired' })
    expect(answer.setCookie).toContain('Max-Age=0')
    expect(calls('getManageBooking')).toHaveLength(1)
  })

  it.each([
    ['đổi một ký tự', (value: string) => value.replace(/.$/, (c) => (c === 'A' ? 'B' : 'A'))],
    ['cắt ngắn', (value: string) => value.slice(0, -10)],
    ['không phải cookie của website', () => `${MANAGE_COOKIE}=${'A'.repeat(120)}`],
  ])('cookie %s: none, xóa, không gọi PMS', async (_name, tamper) => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    const answer = await client.detail('vi', { cookie: tamper(client.jar.cookie!) })
    expect(answer.body).toEqual({ status: 'none' })
    expect(answer.setCookie).toContain('Max-Age=0')
    expect(calls('getManageBooking')).toHaveLength(0)
  })

  it('cookie niêm phong bằng bí mật khác: none', async () => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    configure({ BOOKING_ATTEMPT_SECRET: `${SECRET}-rotated` })
    expect((await client.detail()).body).toEqual({ status: 'none' })
    expect(calls('getManageBooking')).toHaveLength(0)
  })

  it('PMS 410: expired và xóa cookie', async () => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    answerWith('getManageBooking', 'error.manage-token-invalid')
    const answer = await client.detail()
    expect(answer.body).toEqual({ status: 'expired' })
    expect(answer.setCookie).toContain('Max-Age=0')
    expect((await client.detail()).body).toEqual({ status: 'none' })
  })

  it.each([
    [{ kind: 'fixture', fixture: 'error.rate-limited' } as const, 'limited'],
    [{ kind: 'fixture', fixture: 'error.internal-error' } as const, 'unavailable'],
    [{ kind: 'disconnect' } as const, 'unavailable'],
    [{ kind: 'raw', status: 200, headers: json, body: '{"booking":{}}' } as const, 'unavailable'],
  ])('PMS %o ⇒ %s, giữ phiên, không dữ liệu đặt phòng', async (scenario, status) => {
    const client = browser()
    sessionAnswer()
    await client.exchange()
    mock.enqueue('getManageBooking', scenario)
    const answer = await client.detail()
    expect(answer.body.status).toBe(status)
    expect(answer.body).not.toHaveProperty('booking')
    expect(answer.setCookie).toBeNull()
    expect((await client.detail()).body.status).toBe('ok')
  })

  it('mở liên kết khác thay phiên: viewId đổi', async () => {
    const client = browser()
    const first = await client.open()
    const second = await client.open(`${SESSION_TOKEN}-2`)
    expect(second.viewId).not.toBe(first.viewId)
    expect(calls('getManageBooking')[1]!.headers['x-manage-session']).toBe(`${SESSION_TOKEN}-2`)
  })
})

describe('đóng phiên', () => {
  it('xóa cookie, không gọi PMS, sau đó không còn xem được', async () => {
    const client = browser()
    await client.open()
    const before = mock.requests.length
    const answer = await client.close()
    expect(answer.body).toEqual({ status: 'closed' })
    expect(answer.setCookie).toMatch(/^hb_manage=; Path=\/api\/manage-booking; Max-Age=0; HttpOnly/)
    expect(mock.requests).toHaveLength(before)
    expect((await client.detail()).body).toEqual({ status: 'none' })
  })

  it('không đụng cookie lần đặt phòng của FE-07', async () => {
    const answer = await browser().close()
    expect(answer.setCookie).not.toContain('hb_attempt')
    expect(answer.setCookie).not.toContain('/api/booking;')
  })
})

describe('hủy', () => {
  async function ready() {
    const client = browser()
    const { viewId } = await client.open()
    mock.requests.length = 0
    return { client, viewId }
  }

  it('đọc chi tiết mới, hủy đúng một lần với phiên và khóa suy ở server', async () => {
    const { client, viewId } = await ready()
    const answer = await client.cancel(viewId)
    expect(answer.body).toEqual({ status: 'cancelled' })
    expect(mock.requests.map((item) => item.operation)).toEqual([
      'getManageBooking',
      'cancelManageBooking',
    ])
    const [call] = cancels()
    expect(call!.body).toBe('')
    expect(call!.headers['x-manage-session']).toBe(SESSION_TOKEN)
    const key = keys()[0] as string
    expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/)
    expect(answer.text + answer.setCookie).not.toContain(key)
    expect(answer.text).not.toContain(SESSION_TOKEN)
  })

  it('thiếu confirm hoặc viewId sai hình dạng: không gọi PMS', async () => {
    const { client, viewId } = await ready()
    for (const body of [{ viewId }, { viewId, confirm: false }, { confirm: true }]) {
      expect((await client.post(cancelModule.POST, body)).http).toBe(400)
    }
    expect(mock.requests).toHaveLength(0)
  })

  it('không phiên: none; hết hạn: expired; đều không gọi PMS', async () => {
    const { client, viewId } = await ready()
    expect((await client.cancel(viewId, { cookie: null })).body).toEqual({ status: 'none' })
    later(21 * MINUTE)
    expect((await client.cancel(viewId)).body).toEqual({ status: 'expired' })
    expect(mock.requests).toHaveLength(0)
  })

  it('tab khác đã mở đặt phòng khác: superseded, không hủy gì', async () => {
    const client = browser()
    const first = await client.open()
    await client.open(`${SESSION_TOKEN}-2`)
    mock.requests.length = 0
    expect((await client.cancel(first.viewId)).body).toEqual({ status: 'superseded' })
    expect(mock.requests).toHaveLength(0)
  })

  it('PMS không báo hủy được: không gửi lệnh hủy', async () => {
    const { client, viewId } = await ready()
    answerWith('getManageBooking', 'manage-detail.pending-approval')
    const answer = await client.cancel(viewId)
    expect(answer.body).toEqual({ status: 'refused', reason: 'not-available' })
    expect(cancels()).toHaveLength(0)
  })

  it.each([
    ['error.reservation-not-cancellable', 'not-cancellable'],
    ['error.cancellation-window-passed', 'window-passed'],
    ['error.cancellation-not-available', 'not-available'],
  ])('PMS từ chối %s ⇒ %s; lần sau là khóa mới', async (fixture, reason) => {
    const { client, viewId } = await ready()
    answerWith('cancelManageBooking', fixture)
    expect((await client.cancel(viewId)).body).toEqual({ status: 'refused', reason })
    await client.cancel(viewId)
    expect(keys()).toHaveLength(2)
    expect(keys()[1]).not.toBe(keys()[0])
  })

  it('mất phản hồi sau khi PMS đã hủy: chưa rõ; bấm lại gửi CÙNG khóa và nhận lại kết quả', async () => {
    const { client, viewId } = await ready()
    mock.enqueue('cancelManageBooking', { kind: 'lost-response' })
    const first = await client.cancel(viewId)
    expect(first.http).toBe(502)
    expect(first.body).toEqual({ status: 'unknown' })
    expect(cancels()).toHaveLength(1)
    // PMS đã hủy: chi tiết không còn báo hủy được, nhưng lần chưa rõ vẫn được gửi lại cùng khóa.
    answerWith('getManageBooking', 'manage-detail.cancelled')
    const second = await client.cancel(viewId)
    expect(second.body).toEqual({ status: 'cancelled' })
    expect(keys()).toHaveLength(2)
    expect(keys()[1]).toBe(keys()[0])
  })

  // Quy tắc gửi lại của ADR 035: chỉ đúng thao tác, đặt phòng và PHIÊN ban đầu.
  it('phiên mới không được gửi lại lệnh hủy chưa rõ của phiên cũ', async () => {
    const { client, viewId } = await ready()
    mock.enqueue('cancelManageBooking', { kind: 'lost-response' })
    expect((await client.cancel(viewId)).body).toEqual({ status: 'unknown' })
    expect((await client.detail()).body).toMatchObject({ viewId, cancelUnresolved: true })

    const next = await client.open(`${SESSION_TOKEN}-2`)
    expect(next.shown.body).toMatchObject({ cancelUnresolved: false })
    mock.requests.length = 0
    // Mã phiên cũ: không gọi PMS.
    expect((await client.cancel(viewId)).body).toEqual({ status: 'superseded' })
    expect(mock.requests).toHaveLength(0)
    // Phiên mới, PMS không còn báo hủy được: không có quyền gửi lại, không lệnh hủy nào đi ra.
    answerWith('getManageBooking', 'manage-detail.cancelled')
    expect((await client.cancel(next.viewId)).body).toEqual({
      status: 'refused',
      reason: 'not-available',
    })
    expect(cancels()).toHaveLength(0)
  })

  it('phiên mới còn hủy được thì là một thao tác mới: khóa khác khóa của phiên cũ', async () => {
    const { client, viewId } = await ready()
    mock.enqueue('cancelManageBooking', { kind: 'lost-response' })
    await client.cancel(viewId)
    const [first] = keys()
    const next = await client.open(`${SESSION_TOKEN}-2`)
    mock.requests.length = 0
    await client.cancel(next.viewId)
    expect(cancels()).toHaveLength(1)
    expect(cancels()[0]!.headers['x-manage-session']).toBe(`${SESSION_TOKEN}-2`)
    expect(keys()[0]).not.toBe(first)
  })

  it('chi tiết cho biết còn lần hủy chưa rõ cho tới khi có câu trả lời xác định', async () => {
    const { client, viewId } = await ready()
    expect((await client.detail()).body).toMatchObject({ cancelUnresolved: false })
    mock.enqueue('cancelManageBooking', { kind: 'disconnect' })
    await client.cancel(viewId)
    expect((await client.detail()).body).toMatchObject({ cancelUnresolved: true })
    await client.cancel(viewId)
    expect((await client.detail()).body).toMatchObject({ cancelUnresolved: false })
  })

  it('ghi lại cookie sau lần hủy không gia hạn phiên', async () => {
    const { client, viewId } = await ready()
    later(15 * MINUTE)
    mock.enqueue('cancelManageBooking', { kind: 'disconnect' })
    const answer = await client.cancel(viewId)
    expect(Number(/Max-Age=(\d+)/.exec(answer.setCookie!)![1])).toBeLessThanOrEqual(5 * 60)
    expect((await client.detail()).body.viewId).toBe(viewId)
  })

  it('PMS còn đang xử lý: pending, giữ khóa', async () => {
    const { client, viewId } = await ready()
    mock.enqueue('cancelManageBooking', {
      kind: 'raw',
      status: 409,
      headers: { ...json, 'Retry-After': '3' },
      body: JSON.stringify({
        error: {
          code: 'REQUEST_IN_PROGRESS',
          message: 'Yêu cầu đang được xử lý.',
          retryable: true,
          fields: [],
          details: {},
        },
        requestId: 'req-in-progress-000001',
      }),
    })
    // `raw` không đi qua kho idempotency của mock: chỉ kiểm câu trả lời và khóa.
    const first = await client.cancel(viewId)
    expect(first.body).toEqual({ status: 'pending', retryAfterSeconds: 3 })
    await client.cancel(viewId)
    expect(keys()[1]).toBe(keys()[0])
  })

  it('hai lần bấm cùng lúc dùng cùng một khóa', async () => {
    const { client, viewId } = await ready()
    const answers = await Promise.all([client.cancel(viewId), client.cancel(viewId)])
    expect(new Set(keys()).size).toBe(1)
    expect(answers.every((answer) => answer.body.status === 'cancelled')).toBe(true)
  })

  it('PMS 410 khi đọc chi tiết hoặc khi hủy: expired, xóa cookie', async () => {
    for (const operation of ['getManageBooking', 'cancelManageBooking']) {
      const { client, viewId } = await ready()
      answerWith(operation, 'error.manage-token-invalid')
      const answer = await client.cancel(viewId)
      expect(answer.body).toEqual({ status: 'expired' })
      expect(answer.setCookie).toContain('Max-Age=0')
    }
  })

  it('không đọc được chi tiết: không gửi lệnh hủy', async () => {
    const { client, viewId } = await ready()
    mock.enqueue('getManageBooking', { kind: 'disconnect' })
    expect((await client.cancel(viewId)).body).toEqual({ status: 'unavailable' })
    expect(cancels()).toHaveLength(0)
  })

  it('đang chưa rõ mà không đọc được chi tiết: vẫn là chưa rõ', async () => {
    const { client, viewId } = await ready()
    mock.enqueue('cancelManageBooking', { kind: 'disconnect' })
    await client.cancel(viewId)
    mock.enqueue('getManageBooking', { kind: 'disconnect' })
    expect((await client.cancel(viewId)).body).toEqual({ status: 'unknown' })
    expect(cancels()).toHaveLength(1)
  })

  it('PMS 429 khi hủy: chưa thực hiện, không tự gửi lại, giữ khóa', async () => {
    const { client, viewId } = await ready()
    // `raw` để mock không lưu câu trả lời theo khóa (PMS cũng không lưu lỗi giới hạn).
    answerWith('cancelManageBooking', 'error.rate-limited')
    const answer = await client.cancel(viewId)
    expect(answer.body.status).toBe('limited')
    expect(answer.setCookie).toBeNull()
    expect(cancels()).toHaveLength(1)
    await client.cancel(viewId)
    expect(keys()[1]).toBe(keys()[0])
  })

  it('giới hạn của website: lượt thứ sáu không tới PMS', async () => {
    const { client, viewId } = await ready()
    answerWith('getManageBooking', 'manage-detail.pending-approval', 5)
    for (let index = 0; index < 5; index += 1) await client.cancel(viewId)
    mock.requests.length = 0
    expect((await client.cancel(viewId)).body.status).toBe('limited')
    expect(mock.requests).toHaveLength(0)
  })
})

describe('riêng tư', () => {
  it('log không chứa token, phiên, email, mã, cookie, khóa hủy hay khóa dịch vụ', async () => {
    const client = browser()
    await client.lookup()
    mock.enqueue('requestManageLink', { kind: 'disconnect' })
    await client.lookup()
    const { viewId } = await client.open()
    mock.enqueue('cancelManageBooking', { kind: 'disconnect' })
    await client.cancel(viewId)
    answerWith('getManageBooking', 'error.manage-token-invalid')
    await client.detail()
    mock.enqueue('exchangeManageToken', {
      kind: 'raw',
      status: 200,
      headers: json,
      body: `{"sessionToken":"${SESSION_TOKEN}"}`,
    })
    await client.exchange()
    const text = logs.map((line) => line.text).join('\n')
    expect(logs.length).toBeGreaterThan(0)
    for (const secret of [
      LINK_TOKEN,
      SESSION_TOKEN,
      EMAIL,
      REFERENCE,
      SECRET,
      TEST_SERVICE_KEY,
      'Nguyễn',
      MANAGE_COOKIE,
      ...keys().map(String),
    ]) {
      expect(text).not.toContain(secret)
    }
  })

  it('phản hồi không bao giờ chứa khóa dịch vụ', async () => {
    const client = browser()
    const answers = [await client.lookup()]
    const { shown, viewId } = await client.open()
    answers.push(shown, await client.cancel(viewId), await client.close())
    for (const answer of answers) {
      expect(answer.text + String(answer.setCookie)).not.toContain(TEST_SERVICE_KEY)
    }
  })
})
