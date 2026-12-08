// @vitest-environment node
// Ba cửa đặt phòng chạy thật tới mock PMS (FE-07/04: TP7-03…TP7-12; AC-F7-09…13, 16).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as attemptRoute } from '@/app/api/booking/attempt/route'
import { POST as quoteRoute } from '@/app/api/booking/quote/route'
import { POST as statusRoute } from '@/app/api/booking/status/route'
import { POST as submitRoute } from '@/app/api/booking/submit/route'
import { resetServerConfigForTests } from '@/lib/config/server'
import { resetClientIpReportsForTests } from '@/lib/request/pms-context'
import { startMockPms, type MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import {
  captureLogs,
  pointWebsiteAt,
  shortenTimeouts,
  TEST_SERVICE_KEY,
} from '../../../e2e/support/pms-harness'
import { fakeToken, installTurnstileFake } from '../../../e2e/support/turnstile-fake.mjs'
import { ATTEMPT_COOKIE } from './attempt-cookie'
import { createCheckout } from './client/checkout'
import { addDays, earliestCheckIn } from './dates'
import { createFlowStore } from './flow/store'
import { toHandoff } from './handoff'
import { resetBookingLedgerForTests } from './ledger'
import { resetBookingLimitsForTests } from './limit'
import { sealQuote, type QuotePayload } from './quote-token'

const SECRET = 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET'
const ORIGIN = 'http://localhost:3000'
const MINUTE = 60_000
const HOUR = 3_600_000

const checkIn = addDays(earliestCheckIn(), 20)
const checkOut = addDays(checkIn, 3)

const guest = {
  fullName: 'Khách Thử Nghiệm',
  email: 'guest.probe@example.com',
  phone: '+84 905 123 456',
  notes: 'Phòng yên tĩnh',
}

let mock: MockPms
let provider: ReturnType<typeof installTurnstileFake>
let quotes = 0
const token = (kind = 'pass', action = 'booking_submit') => fakeToken(kind, action)

function payload(over: Partial<QuotePayload> = {}): QuotePayload {
  quotes += 1
  return {
    quoteId: `b7e1c2d3-0000-4000-8000-${String(quotes).padStart(12, '0')}`,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 15 * MINUTE,
    stay: { checkIn, checkOut, adults: 2, children: 0 },
    rooms: [{ slug: 'double-room', code: 'DBL-SEA', quantity: 1 }],
    mode: 'INSTANT',
    cancellationRevision: 3,
    depositRevision: 9,
    ...over,
  }
}

const tokenFor = (quote: QuotePayload) => sealQuote(quote)!

type Route = (request: Request) => Promise<Response>
type Options = { headers?: Record<string, string>; raw?: string; cookie?: string }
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
    const cookie = options.cookie ?? jar.cookie
    const response = await route(
      new Request(`${ORIGIN}/api/booking/x`, {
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
    if (setCookie) jar.cookie = setCookie.split(';')[0]
    const text = await response.text()
    return {
      http: response.status,
      body: JSON.parse(text) as Record<string, unknown>,
      text,
      setCookie,
      headers: response.headers,
    }
  }
  const attempt = (quote: QuotePayload, extra: object = {}) =>
    post(attemptRoute, { token: tokenFor(quote), ...extra })
  const submit = (attemptId: unknown, over: object = {}, options?: Options) =>
    post(
      submitRoute,
      { attemptId, locale: 'vi', guest, consent: true, turnstileToken: token(), ...over },
      options,
    )
  const status = (body: object = {}, options?: Options) =>
    post(statusRoute, { locale: 'vi', ...body }, options)
  /** Mở lần đặt rồi gửi. */
  async function book(quote: QuotePayload) {
    const opened = await attempt(quote)
    return { id: opened.body.attemptId as string, sent: await submit(opened.body.attemptId) }
  }
  return { jar, post, attempt, submit, status, book }
}

const calls = (operation: string) => mock.requests.filter((item) => item.operation === operation)
const submits = () => calls('submitBooking')
const keys = () => submits().map((item) => item.headers['idempotency-key'])
const answerWith = (operation: string, fixture: string) =>
  mock.enqueue(operation, { kind: 'fixture', fixture })

/** Đẩy đồng hồ của website. */
function later(milliseconds: number): void {
  const target = Date.now() + milliseconds
  vi.spyOn(Date, 'now').mockImplementation(() => target)
}

const nextWindow = () => resetBookingLimitsForTests()
const pause = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

beforeEach(async () => {
  mock = await startMockPms({ serviceKey: TEST_SERVICE_KEY, demo: true })
  provider = installTurnstileFake()
  pointWebsiteAt(mock.origin)
  vi.stubEnv('BOOKING_ATTEMPT_SECRET', SECRET)
  resetServerConfigForTests()
  resetBookingLimitsForTests()
  resetBookingLedgerForTests()
  resetClientIpReportsForTests()
})

afterEach(async () => {
  provider.restore()
  await mock.close()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
  resetBookingLedgerForTests()
})

describe('biên của ba cửa', () => {
  const routes: [string, Route][] = [
    ['attempt', attemptRoute],
    ['submit', submitRoute],
    ['status', statusRoute],
  ]
  const boundaries: [string, Options, number][] = [
    ['Origin lạ', { headers: { origin: 'http://evil.example' } }, 403],
    ['không phải JSON', { headers: { 'content-type': 'text/plain' } }, 415],
    ['quá 16 KB', { raw: JSON.stringify({ pad: 'x'.repeat(17_000) }) }, 413],
    ['JSON hỏng', { raw: '{' }, 400],
    ['trường lạ', { raw: JSON.stringify({ locale: 'vi', price: '1' }) }, 400],
  ]

  it.each(routes)('%s: từ chối trước khi gọi PMS, no-store, noindex', async (_name, route) => {
    for (const [label, options, expected] of boundaries) {
      const answer = await browser().post(route, {}, options)
      expect(answer.http, label).toBe(expected)
      expect(answer.headers.get('cache-control')).toBe('no-store')
      expect(answer.headers.get('x-robots-tag')).toContain('noindex')
    }
    expect(mock.requests).toHaveLength(0)
  })

  it('chưa cấu hình bí mật: ba cửa đóng, báo giá không kèm bản niêm phong', async () => {
    vi.stubEnv('BOOKING_ATTEMPT_SECRET', '')
    resetServerConfigForTests()
    for (const [, route] of routes) {
      const answer = await browser().post(route, { locale: 'vi' })
      expect(answer.http).toBe(503)
      expect(answer.body).toEqual({ status: 'unavailable' })
    }
    expect(mock.requests).toHaveLength(0)
    const quoted = await browser().post(quoteRoute, {
      locale: 'vi',
      checkIn,
      checkOut,
      adults: 2,
      children: 0,
      rooms: [{ slug: 'double-room', quantity: 1 }],
    })
    expect(quoted.body.status).toBe('ok')
    expect(quoted.body.quote).not.toHaveProperty('token')
  })

  it('thông tin khách sai: lỗi theo ô, không dùng lượt, không gọi PMS', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    for (let index = 0; index < 8; index += 1) {
      const answer = await tab.submit(opened.body.attemptId, {
        guest: { fullName: ' ', email: 'a@b', phone: '12', notes: 'n'.repeat(1001) },
      })
      expect(answer.http).toBe(400)
      expect(answer.body).toEqual({
        status: 'invalid',
        fields: { fullName: 'required', email: 'invalid', phone: 'invalid', notes: 'tooLong' },
      })
    }
    expect((await tab.submit(opened.body.attemptId, { consent: false })).http).toBe(400)
    expect(mock.requests).toHaveLength(0)
    expect((await tab.submit(opened.body.attemptId)).body.status).toBe('booked')
  })

  it.each([
    ['fullName', 'n'.repeat(101), 'tooLong'],
    ['fullName', '   ', 'required'],
    ['email', `${'a'.repeat(64)}@${'b'.repeat(32)}.com`, 'tooLong'],
    ['email', 'a b@example.com', 'invalid'],
    ['phone', '123123123123aaa', 'invalid'],
    ['phone', '++84912345678', 'invalid'],
    ['phone', '0912+345678', 'invalid'],
    ['phone', '0912--345678', 'invalid'],
    ['phone', '123456789012345', 'invalid'],
  ])('gọi thẳng, bỏ qua biểu mẫu: %s=%j bị từ chối trước PMS', async (field, value, error) => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    const answer = await tab.submit(opened.body.attemptId, {
      guest: { ...guest, [field]: value },
    })
    expect(answer.http).toBe(400)
    expect(answer.body).toEqual({ status: 'invalid', fields: { [field]: error } })
    expect(mock.requests).toHaveLength(0)
  })

  it('giá trị sát giới hạn được gửi nguyên vẹn, đã cắt khoảng trắng và chuẩn hóa', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    const fullName = 'ễ'.repeat(100)
    const email = `${'a'.repeat(64)}@${'b'.repeat(31)}.com`
    const answer = await tab.submit(opened.body.attemptId, {
      guest: { fullName: ` ${fullName} `, email: ` ${email} `, phone: ' +81 90-1234-5678 ' },
    })
    expect(answer.body.status).toBe('booked')
    expect(JSON.parse(submits()[0]!.body).guest).toEqual({
      fullName,
      email,
      phone: '+819012345678',
    })
  })
})

describe('bàn giao báo giá và cookie', () => {
  it('báo giá thật → mở lần đặt → gửi đúng nội dung báo giá', async () => {
    const tab = browser()
    const quoted = await tab.post(quoteRoute, {
      locale: 'vi',
      checkIn,
      checkOut,
      adults: 2,
      children: 1,
      rooms: [{ slug: 'double-room', quantity: 2 }],
    })
    const quote = quoted.body.quote as { token: string; quoteId: string }
    expect(quote.token).toMatch(/^[A-Za-z0-9_-]+$/)
    expect(quoted.text).not.toContain('"DBL"')

    const opened = await tab.post(attemptRoute, { token: quote.token })
    expect(opened.body).toEqual({ status: 'ready', attemptId: expect.any(String) })
    // Mở lần đặt không gọi PMS.
    expect(calls('reconcileBooking')).toHaveLength(0)

    const sent = await tab.submit(opened.body.attemptId)
    expect(sent.body.status).toBe('booked')
    expect(JSON.parse(submits()[0]!.body)).toEqual({
      quoteId: quote.quoteId,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      adults: 2,
      children: 1,
      bookingMode: 'INSTANT',
      rooms: [{ roomTypeCode: 'DBL', quantity: 2 }],
      acceptedCancellationPolicyRevision: expect.any(Number),
      acceptedDepositPolicyRevision: 1,
      guest: { ...guest, phone: '+84905123456' },
    })
  })

  it('cookie: HttpOnly, Strict, đúng đường dẫn, mã hóa; không dữ liệu khách, không khóa', async () => {
    const tab = browser()
    const logs = captureLogs()
    const quote = payload()
    const opened = await tab.attempt(quote)
    expect(opened.setCookie).toMatch(
      new RegExp(
        `^${ATTEMPT_COOKIE}=[A-Za-z0-9_-]+; Path=/api/booking; Max-Age=86400; HttpOnly; SameSite=Strict$`,
      ),
    )
    const sent = await tab.submit(opened.body.attemptId)
    expect(sent.setCookie).toContain('Max-Age=1800')
    const key = keys()[0] as string
    expect(key).toMatch(/^[A-Za-z0-9_-]{43}$/)
    const checked = await tab.status()
    for (const text of [opened.text, sent.text, checked.text, opened.setCookie!, sent.setCookie!]) {
      expect(text).not.toContain(key)
      for (const secret of [quote.quoteId, 'DBL-SEA', 'guest.probe', '905123456', 'Khách Thử']) {
        expect(text).not.toContain(secret)
      }
    }
    const written = logs.map((line) => line.text).join('\n')
    for (const secret of [key, SECRET, 'guest.probe', '905123456', 'Khách Thử', 'yên tĩnh']) {
      expect(written).not.toContain(secret)
    }
    // Khóa không nằm trên URL của lời gọi gửi.
    expect(submits()[0]!.url).not.toContain(key)
  })

  it('website chạy HTTPS: cookie có Secure', async () => {
    vi.stubEnv('CANONICAL_ORIGIN', 'https://hotel.example')
    vi.stubEnv('ALLOWED_HOSTS', 'hotel.example')
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    resetServerConfigForTests()
    const opened = await browser().post(
      attemptRoute,
      { token: tokenFor(payload()) },
      { headers: { origin: 'https://hotel.example', 'x-client-ip': '203.0.113.9' } },
    )
    expect(opened.setCookie).toMatch(/; Secure$/)
  })

  it('bản niêm phong bị sửa hoặc của bí mật khác: từ chối; hết hạn: đòi báo giá mới', async () => {
    const tab = browser()
    const token = tokenFor(payload())
    const broken = token.slice(0, -2) + (token.endsWith('AA') ? 'BB' : 'AA')
    expect((await tab.post(attemptRoute, { token: broken })).body).toEqual({ status: 'invalid' })
    vi.stubEnv('BOOKING_ATTEMPT_SECRET', `${SECRET}-rotated`)
    resetServerConfigForTests()
    expect((await tab.post(attemptRoute, { token })).body).toEqual({ status: 'invalid' })
    const expired = await tab.attempt(payload({ expiresAt: Date.now() - 1 }))
    expect(expired.body).toEqual({ status: 'new-quote', reason: 'expired' })
    expect(expired.setCookie).toBeNull()
    expect(mock.requests).toHaveLength(0)
  })

  it('giỏ nhiều dòng: cookie vẫn trong trần của trình duyệt và gửi đủ phòng', async () => {
    const rooms = Array.from({ length: 20 }, (_, index) => ({
      slug: `${'phong-rat-dai-'.repeat(6)}${index}`,
      code: `${'C'.repeat(60)}${index}`,
      quantity: 20,
    }))
    const tab = browser()
    const opened = await tab.attempt(payload({ rooms }))
    expect(opened.setCookie!.length).toBeLessThanOrEqual(4096)
    await tab.submit(opened.body.attemptId)
    expect(JSON.parse(submits()[0]!.body).rooms).toHaveLength(20)
  })

  it('không cookie, cookie bị sửa, sai mã lần đặt: không gọi PMS', async () => {
    const tab = browser()
    const id = 'A'.repeat(22)
    expect((await tab.submit(id)).body).toEqual({ status: 'none' })
    expect((await tab.status()).body).toEqual({ status: 'none' })
    await tab.attempt(payload())
    expect((await tab.submit(id)).body).toEqual({ status: 'superseded' })
    expect((await tab.status({ attemptId: id })).body).toEqual({ status: 'superseded' })
    tab.jar.cookie = `${tab.jar.cookie!.slice(0, -4)}AAAA`
    expect((await tab.status()).body).toEqual({ status: 'none' })
    expect(mock.requests).toHaveLength(0)
  })
})

describe('gửi trùng và đồng thời (AC-F7-09)', () => {
  it('cùng báo giá: cùng lần đặt, cùng khóa, kể cả khi mất cookie', async () => {
    const tab = browser()
    const quote = payload()
    const first = await tab.attempt(quote)
    expect((await tab.attempt(quote)).body).toEqual(first.body)
    await tab.submit(first.body.attemptId)

    const other = browser()
    const again = await other.book(quote)
    expect(again.sent.body.status).toBe('booked')
    // PMS nhận hai lời gọi cùng khóa, cùng nội dung: trả lại đúng một kết quả.
    expect(keys()).toHaveLength(2)
    expect(keys()[1]).toBe(keys()[0])
    expect(submits()[1]!.body).toBe(submits()[0]!.body)
    expect(again.sent.body).toEqual((await tab.status()).body)
  })

  it('báo giá khác: khóa khác', async () => {
    const tab = browser()
    await tab.book(payload())
    nextWindow()
    await tab.post(attemptRoute, { token: tokenFor(payload()), acknowledge: true })
    const next = await tab.attempt(payload(), { acknowledge: true })
    await tab.submit(next.body.attemptId)
    expect(new Set(keys()).size).toBe(2)
  })

  it('hai lượt gửi chồng nhau: đúng một lời gọi PMS; lượt kia và lượt kiểm chỉ báo đang xử lý', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'delay', ms: 300 })
    const first = tab.submit(opened.body.attemptId)
    await pause(60)
    const [second, checked, other] = await Promise.all([
      tab.submit(opened.body.attemptId),
      tab.status(),
      tab.attempt(payload()),
    ])
    expect(second.body).toEqual({ status: 'pending' })
    expect(checked.body).toEqual({ status: 'pending', attemptId: opened.body.attemptId })
    expect(other.body).toEqual({ status: 'pending' })
    expect(other.setCookie).toBeNull()
    expect((await first).body.status).toBe('booked')
    expect(submits()).toHaveLength(1)
    expect(calls('reconcileBooking')).toHaveLength(0)
  })

  it('đã đặt xong: không gửi lại; muốn đặt thêm phải xác nhận', async () => {
    const tab = browser()
    const quote = payload()
    const { id } = await tab.book(quote)
    expect((await tab.submit(id)).body).toEqual({ status: 'previous-booked' })
    expect((await tab.attempt(quote)).body).toEqual({ status: 'previous-booked' })
    expect((await tab.attempt(quote, { acknowledge: true })).body).toEqual({
      status: 'new-quote',
      reason: 'used',
    })
    const next = payload()
    expect((await tab.attempt(next)).body).toEqual({ status: 'previous-booked' })
    expect((await tab.attempt(next, { acknowledge: true })).body.status).toBe('ready')
    expect(submits()).toHaveLength(1)
  })
})

describe('mất phản hồi và khôi phục (AC-F7-13)', () => {
  it('PMS đã tạo đặt phòng nhưng mất phản hồi: chưa rõ → đối soát ra kết quả, một lần gửi', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    const sent = await tab.submit(opened.body.attemptId)
    expect(sent.body).toEqual({ status: 'unknown' })
    expect(sent.setCookie).toBeNull()
    // Sau khi tải lại trang: chỉ còn cookie.
    const checked = await tab.status()
    expect(checked.body).toMatchObject({
      status: 'booked',
      result: { kind: 'confirmed', reference: expect.any(String), deposit: { state: 'none' } },
    })
    expect(checked.setCookie).toContain('Max-Age=1800')
    expect(submits()).toHaveLength(1)
    expect(calls('reconcileBooking')[0]!.query.idempotencyKey).toBe(keys()[0])
  })

  it('quá hạn chờ ở website trong khi PMS vẫn chạy xong: không báo thất bại, không khóa mới', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    shortenTimeouts(80)
    mock.enqueue('submitBooking', { kind: 'delay', ms: 200 })
    expect((await tab.submit(opened.body.attemptId)).body).toEqual({ status: 'unknown' })
    vi.mocked(AbortSignal.timeout).mockRestore()
    await pause(250)
    expect((await tab.attempt(payload())).body).toEqual({ status: 'previous-booked' })
    expect((await tab.status()).body.status).toBe('booked')
    expect(submits()).toHaveLength(1)
  })

  it('chưa rõ, báo giá mới: PMS đang xử lý hoặc không trả lời → chặn, giữ cookie cũ', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await tab.submit(opened.body.attemptId)
    const cookie = tab.jar.cookie
    for (const scenario of [
      { kind: 'fixture', fixture: 'reconcile.processing' },
      { kind: 'fixture', fixture: 'reconcile.failed-retryable' },
      { kind: 'disconnect' },
      { kind: 'fixture', fixture: 'error.rate-limited' },
    ] as const) {
      mock.enqueue('reconcileBooking', scenario)
      expect((await tab.attempt(payload())).body).toEqual({ status: 'pending' })
    }
    // "Không thấy" khi báo giá còn hạn cũng chưa đủ.
    expect((await tab.attempt(payload())).body).toEqual({ status: 'pending' })
    expect(tab.jar.cookie).toBe(cookie)
    expect(submits()).toHaveLength(1)
  })

  it('"không thấy" sau 2 phút kể từ lúc gửi KHÔNG đủ; chỉ kết luận sau hạn báo giá cộng biên', async () => {
    const tab = browser()
    const quote = payload()
    const opened = await tab.attempt(quote)
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await tab.submit(opened.body.attemptId)
    const retryable = { status: 'retryable', attemptId: opened.body.attemptId }

    later(3 * MINUTE)
    expect((await tab.status()).body).toEqual(retryable)
    expect((await tab.attempt(payload())).body).toEqual({ status: 'pending' })

    // Vừa quá hạn báo giá, còn trong biên lệch đồng hồ.
    vi.spyOn(Date, 'now').mockImplementation(() => quote.expiresAt + MINUTE)
    expect((await tab.status()).body).toEqual(retryable)

    vi.spyOn(Date, 'now').mockImplementation(() => quote.expiresAt + 3 * MINUTE)
    const final = await tab.status()
    expect(final.body).toEqual({ status: 'not-booked' })
    expect(final.setCookie).toContain('Max-Age=1800')
    // Đã kết luận: không hỏi PMS nữa, báo giá mới mở được lần mới.
    const asked = calls('reconcileBooking').length
    expect((await tab.status()).body).toEqual({ status: 'not-booked' })
    expect(calls('reconcileBooking')).toHaveLength(asked)
    expect((await tab.attempt(payload())).body.status).toBe('ready')
  })

  it('"không thấy" sau thời gian PMS giữ khóa: không còn kết luận được', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await tab.submit(opened.body.attemptId)
    later(48 * HOUR)
    expect((await tab.status()).body.status).toBe('retryable')
    expect((await tab.attempt(payload())).body).toEqual({ status: 'pending' })
  })

  it('gửi lại: cùng khóa, cùng nội dung; tối đa 3 lần gửi lại', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'disconnect' }, 4)
    for (let index = 0; index < 4; index += 1) {
      nextWindow()
      expect((await tab.submit(opened.body.attemptId)).body).toEqual({ status: 'unknown' })
    }
    expect((await tab.submit(opened.body.attemptId)).body).toEqual({ status: 'exhausted' })
    expect((await tab.status()).body).toEqual({
      status: 'exhausted',
      attemptId: opened.body.attemptId,
    })
    expect(submits()).toHaveLength(4)
    expect(new Set(keys()).size).toBe(1)
    expect(new Set(submits().map((item) => item.body)).size).toBe(1)
  })

  it('PMS báo "chạy lại được": gửi lại cùng khóa thành công', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    answerWith('submitBooking', 'error.booking-unavailable')
    const first = await tab.submit(opened.body.attemptId)
    expect(first.http).toBe(503)
    expect(first.body).toEqual({ status: 'closed' })
    expect(first.text).not.toContain('SOURCE_NOT_CONFIGURED')
    expect((await tab.submit(opened.body.attemptId)).body.status).toBe('booked')
    expect(keys()[1]).toBe(keys()[0])
  })

  it('đổi nội dung sau khi PMS đã nhận khóa: chưa rõ, không đổi khóa', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    await tab.submit(opened.body.attemptId)
    const changed = await tab.submit(opened.body.attemptId, {
      guest: { ...guest, email: 'other@example.com' },
    })
    expect(changed.body).toEqual({ status: 'unknown' })
    expect(keys()[1]).toBe(keys()[0])
    expect((await tab.status()).body.status).toBe('booked')
  })

  it('sau một lần chưa rõ, lỗi "chưa xử lý" không được báo như chưa có gì xảy ra', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await tab.submit(opened.body.attemptId)
    for (const fixture of ['error.rate-limited', 'error.booking-unavailable']) {
      answerWith('submitBooking', fixture)
      expect((await tab.submit(opened.body.attemptId)).body, fixture).toEqual({ status: 'unknown' })
    }
  })

  it('lần cũ chắc chắn chưa gửi gì: tạo lần mới không cần PMS; request cũ tới muộn bị chặn', async () => {
    const tab = browser()
    const old = await tab.attempt(payload())
    const oldCookie = tab.jar.cookie
    expect((await tab.attempt(payload())).body.status).toBe('ready')
    expect(mock.requests).toHaveLength(0)
    const late = await tab.submit(old.body.attemptId, {}, { cookie: oldCookie })
    expect(late.body).toEqual({ status: 'superseded' })
    expect(mock.requests).toHaveLength(0)
  })

  it('tải lại khi chắc chắn chưa đặt được: kết luận ngay, không gọi PMS; request cũ bị chặn', async () => {
    const tab = browser()
    const quote = payload()
    const opened = await tab.attempt(quote)
    const oldCookie = tab.jar.cookie
    // Trang còn nội dung (gửi `attemptId`): hỏi PMS, được gửi lại.
    expect((await tab.status({ attemptId: opened.body.attemptId })).body.status).toBe('retryable')
    expect(calls('reconcileBooking')).toHaveLength(1)

    const reloaded = await tab.status()
    expect(reloaded.body).toEqual({ status: 'not-booked' })
    expect(calls('reconcileBooking')).toHaveLength(1)
    const late = await tab.submit(opened.body.attemptId, {}, { cookie: oldCookie })
    expect(late.body).toEqual({ status: 'superseded' })
    expect(submits()).toHaveLength(0)
    expect((await tab.attempt(quote)).body).toEqual({ status: 'new-quote', reason: 'used' })
  })

  it('tải lại sau khi PMS báo "chạy lại được": chưa đặt được, không gọi đối soát', async () => {
    const tab = browser()
    answerWith('submitBooking', 'error.booking-unavailable')
    await tab.book(payload())
    expect((await tab.status()).body).toEqual({ status: 'not-booked' })
    expect(calls('reconcileBooking')).toHaveLength(0)
  })

  it('website khởi động lại: sổ không đủ nên phải hỏi PMS và chờ hết hạn', async () => {
    const tab = browser()
    const quote = payload()
    await tab.attempt(quote)
    resetBookingLedgerForTests(Date.now() + 1)
    expect((await tab.attempt(payload())).body).toEqual({ status: 'pending' })
    expect(calls('reconcileBooking')).toHaveLength(1)
    vi.spyOn(Date, 'now').mockImplementation(() => quote.expiresAt + 3 * MINUTE)
    expect((await tab.attempt(payload())).body.status).toBe('ready')
  })

  it('lần cũ bị PMS từ chối (đối soát): được tạo lần mới', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await tab.submit(opened.body.attemptId)
    answerWith('reconcileBooking', 'reconcile.rejected.price-changed')
    expect((await tab.attempt(payload())).body.status).toBe('ready')
  })
})

describe('kết quả và lỗi (AC-F7-10, 11, 12)', () => {
  it.each([
    ['error.sold-out', { reason: 'sold-out', slug: 'double-room' }],
    ['error.price-changed', { reason: 'price-changed', newTotal: expect.any(String) }],
    ['error.quote-expired', { reason: 'quote-expired' }],
    ['error.quote-invalid', { reason: 'quote-invalid' }],
    ['error.mode-changed', { reason: 'mode-changed', mode: expect.any(String) }],
    ['error.policy-changed', { reason: 'policy-changed' }],
    ['error.deposit-policy-changed', { reason: 'deposit-changed' }],
    ['error.capacity-exceeded', { reason: 'capacity' }],
    [
      'error.stay-rule-violation',
      { reason: 'stay-rule', rule: expect.any(String), limit: expect.any(Number) },
    ],
    ['error.room-type-not-published', expect.objectContaining({ reason: 'not-published' })],
  ])('%s: từ chối xác định, cần báo giá mới', async (fixture, refusal) => {
    const tab = browser()
    answerWith('submitBooking', fixture)
    const { id, sent } = await tab.book(payload())
    expect(sent.body).toEqual({ status: 'refused', refusal })
    expect(sent.text).not.toMatch(/requestId|message|DBL-SEA/)
    expect((await tab.submit(id)).body).toEqual({ status: 'new-quote', reason: 'used' })
    expect((await tab.status()).body).toEqual({ status: 'refused', refusal })
    expect((await tab.attempt(payload())).body.status).toBe('ready')
    expect(submits()).toHaveLength(1)
  })

  it('đặt cọc: số tiền của PMS; thiếu khối cọc là "chưa rõ", không phải "không cọc"', async () => {
    const tab = browser()
    answerWith('submitBooking', 'booking-submit.confirmed.deposit-awaiting')
    const { sent } = await tab.book(payload())
    expect(sent.body).toMatchObject({
      status: 'booked',
      result: {
        kind: 'confirmed',
        reference: '7K3M9Q2XDA',
        total: expect.stringContaining('3.300.000'),
        deposit: {
          state: 'required',
          status: 'AWAITING_DEPOSIT',
          amount: expect.stringContaining('990.000'),
          timeZone: 'Asia/Ho_Chi_Minh',
          transferReference: '7K3M9Q2XDA4B',
        },
      },
    })
    expect(sent.text).not.toContain('AUTO_CANCEL')
    nextWindow()
    answerWith('submitBooking', 'booking-submit.confirmed')
    const other = browser()
    expect((await other.book(payload())).sent.body).toMatchObject({
      result: { deposit: { state: 'unknown' } },
    })
  })

  it('chế độ yêu cầu: đã tiếp nhận, không phải đã xác nhận', async () => {
    const { sent } = await browser().book(payload({ mode: 'REQUEST' }))
    expect(sent.body).toEqual({
      status: 'booked',
      result: {
        kind: 'request-received',
        reference: expect.any(String),
        expiresAt: expect.any(String),
      },
    })
  })

  it('lỗi ở lần gửi đầu: giới hạn, ngày đã qua, đang xử lý, khóa trùng, lỗi PMS', async () => {
    const send = async (fixture: string) => {
      nextWindow()
      answerWith('submitBooking', fixture)
      return (await browser().book(payload())).sent
    }
    const limited = await send('error.rate-limited')
    expect(limited.http).toBe(429)
    expect(limited.body).toEqual({ status: 'limited', retryAfterSeconds: 2 })
    expect((await send('error.invalid-input')).body).toEqual({
      status: 'invalid',
      fields: {},
      stay: 'past',
    })
    expect((await send('error.request-in-progress')).body).toEqual({ status: 'pending' })
    expect((await send('error.idempotency-key-reused')).body).toEqual({ status: 'unknown' })
    expect((await send('error.internal-error')).body).toEqual({ status: 'unknown' })
    expect((await send('error.unauthenticated')).body).toEqual({ status: 'unavailable' })
  })
})

describe('giới hạn của website', () => {
  it('gửi: lượt thứ 6 trong phút bị chặn, không gọi PMS', async () => {
    const tab = browser()
    const id = 'A'.repeat(22)
    for (let index = 0; index < 5; index += 1) await tab.submit(id)
    const sixth = await tab.submit(id)
    expect(sixth.http).toBe(429)
    expect(sixth.headers.get('retry-after')).toMatch(/^\d+$/)
    expect(mock.requests).toHaveLength(0)
  })

  it('mở lần đặt 10 lượt, kiểm trạng thái 30 lượt mỗi phút', async () => {
    const tab = browser()
    const quote = payload()
    for (let index = 0; index < 10; index += 1) {
      expect((await tab.attempt(quote)).http).toBe(200)
    }
    expect((await tab.attempt(quote)).http).toBe(429)
    for (let index = 0; index < 30; index += 1) expect((await tab.status()).http).toBe(200)
    expect((await tab.status()).http).toBe(429)
  })
})

describe('bộ điều khiển của trình duyệt chạy cùng ba cửa', () => {
  function wired() {
    const tab = browser()
    const routes: Record<string, Route> = {
      '/api/booking/attempt': attemptRoute,
      '/api/booking/submit': submitRoute,
      '/api/booking/status': statusRoute,
    }
    const store = createFlowStore()
    const checkout = createCheckout({
      store,
      sleep: async () => {},
      exclusive: (task) => task(),
      fetcher: async (input, init) => {
        const answer = await tab.post(routes[String(input)]!, undefined, {
          raw: init!.body as string,
        })
        return Response.json(answer.body, { status: answer.http })
      },
    })
    const quote = payload()
    store.dispatch({ type: 'locale/entered', locale: 'vi' })
    store.dispatch({
      type: 'quote/received',
      locale: 'vi',
      quote: toHandoff(
        quote.stay,
        {
          quoteId: quote.quoteId,
          token: tokenFor(quote),
          secondsLeft: 900,
          bookingMode: 'INSTANT',
          lines: [],
          total: '1 ₫',
          cancellation: { revision: 3, text: 'x' },
          originals: [],
          deposit: { policyRevision: 9, required: false, none: true, deadlineHours: 24, text: '' },
        },
        { monotonic: 0, wall: 0 },
      ),
    })
    for (const [field, value] of Object.entries(guest)) {
      store.dispatch({
        type: 'guest/changed',
        field: field as keyof typeof guest,
        value,
      })
    }
    store.dispatch({ type: 'guest/continued' })
    store.dispatch({ type: 'consent/changed', accepted: true })
    return { store, checkout }
  }

  it('mất phản hồi: tự hỏi lại và kết thúc ở kết quả đã đặt, một lần gửi', async () => {
    const { store, checkout } = wired()
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    await Promise.all([checkout.submit('vi', token()), checkout.submit('vi', token())])
    expect(store.get()).toMatchObject({ phase: 'done', result: { kind: 'confirmed' } })
    expect(store.get().guest.email).toBe('')
    expect(submits()).toHaveLength(1)
  })

  it('gián đoạn khi gửi rồi gửi lại: cùng khóa, cùng nội dung, ra kết quả', async () => {
    const { store, checkout } = wired()
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await checkout.submit('vi', token())
    expect(store.get()).toMatchObject({ phase: 'unresolved', unresolved: 'retryable' })
    await checkout.submit('vi', token())
    expect(store.get().phase).toBe('done')
    expect(new Set(keys()).size).toBe(1)
    expect(submits()[1]!.body).toBe(submits()[0]!.body)
  })
})

// PMS-SEPAY D8, M6: lần tự kiểm tra cọc của trang kết quả đi qua đúng cửa `status`, chỉ đọc.
describe('tự kiểm tra cọc: `watch` (PMS-SEPAY M6)', () => {
  it('đặt phòng đã ghi nhận: một lời gọi đọc trạng thái, không ghi lại cookie (không gia hạn phiên xem)', async () => {
    const tab = browser()
    const { sent } = await tab.book(payload())
    expect(sent.body.status).toBe('booked')
    const before = calls('getBookingStatus').length
    const watched = await tab.status({ watch: true })
    expect(watched.http).toBe(200)
    expect(watched.body).toMatchObject({ status: 'booked', result: { kind: 'confirmed' } })
    expect(watched.setCookie).toBeNull()
    expect(watched.headers.get('cache-control')).toBe('no-store')
    expect(calls('getBookingStatus')).toHaveLength(before + 1)
    expect(calls('reconcileBooking')).toHaveLength(0)
    expect(submits()).toHaveLength(1)
    // Đọc thường (tải lại, đổi ngôn ngữ) vẫn như cũ.
    expect((await tab.status()).setCookie).toContain('Max-Age=1800')
  })

  it('lần đặt chưa rõ kết quả: không đối soát, không đọc PMS', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    expect((await tab.submit(opened.body.attemptId)).body).toEqual({ status: 'unknown' })
    const watched = await tab.status({ watch: true })
    expect(watched.body).toEqual({ status: 'superseded' })
    expect(watched.setCookie).toBeNull()
    expect(calls('reconcileBooking')).toHaveLength(0)
    expect(calls('getBookingStatus')).toHaveLength(0)
  })

  it('không còn cookie (hết hạn xem kết quả): không gọi PMS', async () => {
    const tab = browser()
    expect((await tab.status({ watch: true })).body).toEqual({ status: 'none' })
    expect(mock.requests).toHaveLength(0)
  })

  it('PMS không đọc được: "chưa xác minh", không cookie', async () => {
    const tab = browser()
    await tab.book(payload())
    mock.enqueue('getBookingStatus', { kind: 'disconnect' })
    const watched = await tab.status({ watch: true })
    expect(watched.body).toMatchObject({ status: 'booked', result: { kind: 'unverified' } })
    expect(watched.setCookie).toBeNull()
  })

  it('`watch` khác `true` bị từ chối như đầu vào sai', async () => {
    const tab = browser()
    expect((await tab.status({ watch: false })).body).toEqual({ status: 'invalid' })
    expect((await tab.status({ watch: 'yes' })).body).toEqual({ status: 'invalid' })
  })
})

describe('chống bot ở cửa gửi đặt phòng (FE-09 M4)', () => {
  const refused: [string, () => string | undefined, number, string][] = [
    ['thiếu token', () => undefined, 403, 'failed'],
    ['token không hợp lệ', () => token('bogus'), 403, 'failed'],
    ['token hết hạn', () => token('expired'), 403, 'failed'],
    ['sai hostname', () => token('host'), 403, 'failed'],
    ['token của biểu mẫu liên hệ', () => token('pass', 'contact_inquiry'), 403, 'failed'],
    ['nhà cung cấp 503', () => token('down'), 503, 'unavailable'],
    ['mất kết nối tới nhà cung cấp', () => token('network'), 503, 'unavailable'],
  ]

  it.each(refused)(
    '%s: không gọi PMS, không đổi cookie; lần đặt đó vẫn gửi được sau',
    async (_name, make, http, reason) => {
      const tab = browser()
      const quote = payload()
      const opened = await tab.attempt(quote)
      const cookie = tab.jar.cookie
      const answer = await tab.submit(opened.body.attemptId, { turnstileToken: make() })
      expect(answer.http).toBe(http)
      expect(answer.body).toEqual({ status: 'challenge', reason })
      expect(answer.setCookie).toBeNull()
      expect(answer.headers.get('cache-control')).toBe('no-store')
      expect(mock.requests).toHaveLength(0)
      expect(tab.jar.cookie).toBe(cookie)
      // Cùng báo giá: cùng lần đặt, không tạo lần mới.
      expect((await tab.attempt(quote)).body.attemptId).toBe(opened.body.attemptId)
      expect((await tab.submit(opened.body.attemptId)).body.status).toBe('booked')
      expect(submits()).toHaveLength(1)
    },
  )

  it('quá hạn chờ nhà cung cấp: unavailable, không gọi PMS', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    shortenTimeouts(20)
    const answer = await tab.submit(opened.body.attemptId, { turnstileToken: token('hang') })
    expect(answer.body).toEqual({ status: 'challenge', reason: 'unavailable' })
    expect(mock.requests).toHaveLength(0)
  })

  it('token đã dùng cho một lần đặt không dùng được cho lần khác', async () => {
    const tab = browser()
    const used = token()
    const first = await tab.attempt(payload())
    await tab.submit(first.body.attemptId, { turnstileToken: used })
    const second = await tab.attempt(payload(), { acknowledge: true })
    const answer = await tab.submit(second.body.attemptId, { turnstileToken: used })
    expect(answer.body).toEqual({ status: 'challenge', reason: 'failed' })
    expect(submits()).toHaveLength(1)
  })

  it('sau lần gửi chưa rõ kết quả: báo có thể đã đặt, đối soát và khóa chống trùng giữ nguyên', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    expect((await tab.submit(opened.body.attemptId)).body).toEqual({ status: 'unknown' })
    const blocked = await tab.submit(opened.body.attemptId, { turnstileToken: token('down') })
    expect(blocked.body).toEqual({
      status: 'challenge',
      reason: 'unavailable',
      mayHaveBooked: true,
    })
    expect(submits()).toHaveLength(1)
    // Kiểm tra trạng thái không cần token và không gọi nhà cung cấp.
    const asked = provider.calls.length
    const status = await tab.status({ attemptId: opened.body.attemptId })
    expect(status.body.status).toBe('retryable')
    expect(provider.calls).toHaveLength(asked)
    expect((await tab.submit(opened.body.attemptId)).body.status).toBe('booked')
    expect(new Set(keys()).size).toBe(1)
  })

  it('cửa mở lần đặt và kiểm trạng thái (kể cả tự kiểm cọc) không xác minh', async () => {
    const tab = browser()
    const { id } = await tab.book(payload())
    const asked = provider.calls.length
    await tab.status({ attemptId: id })
    await tab.status({ watch: true })
    await tab.attempt(payload())
    expect(provider.calls).toHaveLength(asked)
  })

  it('giới hạn tần suất vẫn đứng trước: token hỏng dồn dập bị 429, không gọi thêm nhà cung cấp', async () => {
    const tab = browser()
    const opened = await tab.attempt(payload())
    const answers = []
    for (let index = 0; index < 7; index += 1) {
      answers.push(await tab.submit(opened.body.attemptId, { turnstileToken: token('bogus') }))
    }
    expect(answers.map((answer) => answer.http)).toEqual([403, 403, 403, 403, 403, 429, 429])
    expect(provider.calls).toHaveLength(5)
    expect(mock.requests).toHaveLength(0)
  })

  it('trình duyệt: gửi lại bị từ chối thì vẫn ở trạng thái gửi lại được; xác minh lại thì đặt được', async () => {
    const tab = browser()
    const store = createFlowStore()
    const checkout = createCheckout({
      store,
      sleep: async () => {},
      exclusive: (task) => task(),
      fetcher: async (input, init) => {
        const route = String(input).endsWith('submit')
          ? submitRoute
          : String(input).endsWith('status')
            ? statusRoute
            : attemptRoute
        const answer = await tab.post(route, undefined, { raw: init!.body as string })
        return Response.json(answer.body, { status: answer.http })
      },
    })
    const quote = payload()
    store.dispatch({ type: 'locale/entered', locale: 'vi' })
    store.dispatch({
      type: 'quote/received',
      locale: 'vi',
      quote: toHandoff(
        quote.stay,
        {
          quoteId: quote.quoteId,
          token: tokenFor(quote),
          secondsLeft: 900,
          bookingMode: 'INSTANT',
          lines: [],
          total: '1 ₫',
          cancellation: { revision: 3, text: 'x' },
          originals: [],
          deposit: { policyRevision: 9, required: false, none: true, deadlineHours: 24, text: '' },
        },
        { monotonic: 0, wall: 0 },
      ),
    })
    for (const [field, value] of Object.entries(guest)) {
      store.dispatch({ type: 'guest/changed', field: field as keyof typeof guest, value })
    }
    store.dispatch({ type: 'guest/continued' })
    store.dispatch({ type: 'consent/changed', accepted: true })

    await checkout.submit('vi', token('bogus'))
    expect(store.get()).toMatchObject({
      phase: 'review',
      consent: true,
      sent: undefined,
      notice: { kind: 'challenge', reason: 'failed' },
    })
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    await checkout.submit('vi', token())
    expect(store.get()).toMatchObject({ phase: 'unresolved', unresolved: 'retryable' })
    await checkout.submit('vi', token('down'))
    expect(store.get()).toMatchObject({
      phase: 'unresolved',
      unresolved: 'retryable',
      notice: { kind: 'challenge', reason: 'unavailable' },
    })
    await checkout.submit('vi', token())
    expect(store.get().phase).toBe('done')
    expect(new Set(keys()).size).toBe(1)
    expect(submits()).toHaveLength(2)
  })
})
