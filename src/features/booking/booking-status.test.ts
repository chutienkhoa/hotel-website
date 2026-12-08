// @vitest-environment node
// Trạng thái hiện tại của đặt phòng (PMS-WEB-04): adapter, ánh xạ trạng thái và cọc, cửa `status` khi tải lại và
// khôi phục. PMS là mock; không chứng minh hành vi của PMS thật.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST as attemptRoute } from '@/app/api/booking/attempt/route'
import { POST as statusRoute } from '@/app/api/booking/status/route'
import { POST as submitRoute } from '@/app/api/booking/submit/route'
import { resetServerConfigForTests } from '@/lib/config/server'
import { getBookingStatus, type CurrentBooking } from '@/lib/pms'
import { resetClientIpReportsForTests } from '@/lib/request/pms-context'
import { startMockPms, type MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { fixture, manifest } from '../../../e2e/support/pms-contract'
import { captureLogs, pointWebsiteAt, TEST_SERVICE_KEY } from '../../../e2e/support/pms-harness'
import { fakeToken, installTurnstileFake } from '../../../e2e/support/turnstile-fake.mjs'
import { readAttempt } from './attempt-cookie'
import { addDays, earliestCheckIn } from './dates'
import { resetBookingLedgerForTests } from './ledger'
import { resetBookingLimitsForTests } from './limit'
import { sealQuote, type QuotePayload } from './quote-token'
import { currentView } from './result-view'

const SECRET = 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET'
const ORIGIN = 'http://localhost:3000'
const KEY = 'status-idempotency-key-0001'
/** Mã đặt phòng của fixture canonical. */
const REFERENCE = '7K3M9Q2XDA'
const guest = { fullName: 'Khách Thử', email: 'guest.probe@example.com', phone: '+84 905 123 456' }

const STATUS_FIXTURES = manifest()
  .map((row) => row.fixture.replace(/^fixtures\//, '').replace(/\.json$/, ''))
  .filter((name) => name.startsWith('booking-status.'))

const booking = (name: string): CurrentBooking => fixture(`booking-status.${name}`).booking

let mock: MockPms
let quotes = 0

function payload(over: Partial<QuotePayload> = {}): QuotePayload {
  quotes += 1
  const checkIn = addDays(earliestCheckIn(), 20)
  return {
    quoteId: `a1b2c3d4-0000-4000-8000-${String(quotes).padStart(12, '0')}`,
    issuedAt: Date.now(),
    expiresAt: Date.now() + 15 * 60_000,
    stay: { checkIn, checkOut: addDays(checkIn, 2), adults: 2, children: 0 },
    rooms: [{ slug: 'double-room', code: 'DBL-SEA', quantity: 1 }],
    mode: 'REQUEST',
    cancellationRevision: 3,
    depositRevision: 9,
    ...over,
  }
}

type Route = (request: Request) => Promise<Response>

/** Một trình duyệt giữ cookie của lần đặt. */
function browser() {
  const jar: { cookie?: string } = {}
  async function post(route: Route, body: unknown) {
    const response = await route(
      new Request(`${ORIGIN}/api/booking/x`, {
        method: 'POST',
        headers: {
          origin: ORIGIN,
          'content-type': 'application/json',
          ...(jar.cookie ? { cookie: jar.cookie } : {}),
        },
        body: JSON.stringify(body),
      }),
    )
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) jar.cookie = setCookie.split(';')[0]
    return { body: (await response.json()) as Record<string, unknown>, setCookie }
  }
  const status = (locale = 'vi') => post(statusRoute, { locale })
  async function open() {
    const opened = await post(attemptRoute, { token: sealQuote(payload())! })
    return opened.body.attemptId as string
  }
  async function submit(attemptId: string) {
    const turnstileToken = fakeToken('pass', 'booking_submit')
    return post(submitRoute, { attemptId, locale: 'vi', guest, consent: true, turnstileToken })
  }
  async function book() {
    return submit(await open())
  }
  /** Đối chiếu cookie như server đọc nó. */
  const attempt = () => readAttempt(new Request(ORIGIN, { headers: { cookie: jar.cookie ?? '' } }))
  return { jar, status, open, submit, book, attempt }
}

const operations = () => mock.requests.map((item) => item.operation)
const forgetCalls = () => (mock.requests.length = 0)
const current = (name: string) =>
  mock.enqueue('getBookingStatus', { kind: 'current', fixture: `booking-status.${name}` })

let provider: ReturnType<typeof installTurnstileFake>

beforeEach(async () => {
  provider = installTurnstileFake()
  captureLogs()
  mock = await startMockPms({ serviceKey: TEST_SERVICE_KEY, demo: true })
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

describe('adapter getBookingStatus', () => {
  it.each(STATUS_FIXTURES)('nhận đúng %s của hợp đồng', async (name) => {
    mock.enqueue('getBookingStatus', { kind: 'fixture', fixture: name })
    expect(await getBookingStatus(KEY)).toMatchObject({ ok: true, data: fixture(name) })
  })

  it('có đủ 24 fixture trạng thái (gồm 5 có mã QR, 4 có mã ngân hàng, 1 ngân hàng khác, 1 mã chuyển khoản 10 ký tự); khóa chỉ ở header', async () => {
    expect(STATUS_FIXTURES).toHaveLength(24)
    await getBookingStatus(KEY)
    const [request] = mock.requests
    expect(request!.url).toBe('/api/public/v1/bookings/status')
    expect(request!.headers['idempotency-key']).toBe(KEY)
    expect(request!.headers['x-pms-service-key']).toBe(TEST_SERVICE_KEY)
  })

  it('khóa sai dạng: không gửi', async () => {
    expect(await getBookingStatus('ngắn')).toMatchObject({
      ok: false,
      failure: { kind: 'invalid-request' },
    })
    expect(mock.requests).toHaveLength(0)
  })

  it.each([
    ['error.booking-status.missing-key', 'INVALID_INPUT'],
    ['error.unauthenticated', 'UNAUTHENTICATED'],
    ['error.rate-limited', 'RATE_LIMITED'],
    ['error.internal-error', 'INTERNAL_ERROR'],
  ])('%s là lỗi, không phải trạng thái', async (name, code) => {
    mock.enqueue('getBookingStatus', { kind: 'fixture', fixture: name })
    expect(await getBookingStatus(KEY)).toMatchObject({
      ok: false,
      failure: { kind: 'pms-error', code },
    })
  })

  it.each([
    ['deposit null', { deposit: null }],
    ['trạng thái lạ', { status: 'DRAFT' }],
    ['trạng thái cọc lạ', { deposit: { state: 'DEPOSIT_SHORTFALL_AFTER_SATISFIED' } }],
    ['trường thừa', { roomNumber: '105' }],
  ])('%s bị từ chối', async (_, change) => {
    const body = fixture('booking-status.confirmed.no-terms')
    Object.assign(body.booking, change)
    mock.enqueue('getBookingStatus', {
      kind: 'raw',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    expect(await getBookingStatus(KEY)).toMatchObject({
      ok: false,
      failure: { kind: 'invalid-response', reason: 'schema' },
    })
  })
})

describe('ánh xạ trạng thái và cọc', () => {
  const view = (name: string) => currentView(booking(name), 'vi')

  it('chờ duyệt: tổng tiền của PMS, không hạn, không cọc', () => {
    expect(view('pending-approval')).toEqual({
      kind: 'request-received',
      reference: REFERENCE,
      total: expect.stringContaining('3.300.000'),
    })
  })

  it('Request đã duyệt (NO_TERMS): đã xác nhận, KHÔNG nói "không yêu cầu đặt cọc"', () => {
    expect(view('confirmed.no-terms')).toMatchObject({
      kind: 'confirmed',
      total: expect.stringContaining('3.300.000'),
      deposit: { state: 'hidden' },
    })
  })

  it.each([
    ['rejected', 'REJECTED', 'hidden'],
    ['expired', 'EXPIRED', 'hidden'],
    ['cancelled.zero-deposit', 'CANCELLED', 'none'],
    ['cancelled.deposit-closed', 'CANCELLED', 'hidden'],
    ['cancelled.deposit-timeout', 'CANCELLED', 'timed-out'],
    ['checked-in', 'CHECKED_IN', 'hidden'],
    ['checked-out', 'CHECKED_OUT', 'none'],
    ['no-show', 'NO_SHOW', 'hidden'],
  ])('%s → %s, cọc %s', (name, status, deposit) => {
    expect(view(name)).toMatchObject({ kind: 'lifecycle', status, deposit: { state: deposit } })
  })

  it('ZERO_DEPOSIT: không yêu cầu đặt cọc', () => {
    expect(view('confirmed.zero-deposit')).toMatchObject({ deposit: { state: 'none' } })
  })

  it.each([
    ['confirmed.deposit-awaiting', 'AWAITING_DEPOSIT'],
    ['confirmed.deposit-grace', 'GRACE'],
  ])('%s: số tiền của PMS và hướng dẫn chuyển khoản', (name, state) => {
    expect(view(name)).toMatchObject({
      kind: 'confirmed',
      deposit: {
        state: 'required',
        status: state,
        amount: expect.stringContaining('990.000'),
        received: expect.any(String),
        outstanding: expect.any(String),
        timeZone: 'Asia/Ho_Chi_Minh',
        transferReference: '7K3M9Q2XDA4B',
        recipient: { accountNumber: '0123456789' },
      },
    })
  })

  it('chờ hủy: không đưa tài khoản chuyển khoản ra trình duyệt', () => {
    const pending = view('confirmed.deposit-cancel-pending')
    expect(pending).toMatchObject({ deposit: { state: 'required', status: 'CANCEL_PENDING' } })
    expect(JSON.stringify(pending)).not.toContain('0123456789')
  })

  it('không có hướng dẫn, hoặc đặt phòng không còn xác nhận: không đưa tài khoản', () => {
    const source = booking('confirmed.deposit-awaiting')
    if (source.deposit.state !== 'AWAITING_DEPOSIT') throw new Error('fixture đổi')
    for (const changed of [
      { ...source, deposit: { ...source.deposit, instruction: null } },
      { ...source, status: 'CANCELLED' as const },
    ]) {
      expect(JSON.stringify(currentView(changed, 'vi'))).not.toContain('0123456789')
    }
  })

  it('DEPOSIT_PAID theo trạng thái, kể cả khi số đã nhận ít hơn số yêu cầu', () => {
    const source = booking('confirmed.deposit-paid')
    if (source.deposit.state !== 'DEPOSIT_PAID') throw new Error('fixture đổi')
    const less = { ...source, deposit: { ...source.deposit, received: '100000' } }
    expect(currentView(less, 'vi')).toMatchObject({
      deposit: { state: 'paid', received: expect.stringContaining('100.000') },
    })
  })

  it('hoàn tiền: đúng số và tình trạng PMS nêu; không có thì không tự tính', () => {
    expect(view('cancelled.deposit-timeout-refund')).toMatchObject({
      deposit: {
        state: 'timed-out',
        refund: { amount: expect.stringContaining('300.000'), status: 'PENDING' },
      },
    })
    const none = view('cancelled.deposit-timeout')
    expect(none.kind === 'lifecycle' && none.deposit).not.toHaveProperty('refund')
  })
})

describe('mã QR trong trạng thái hiện tại (PMS-WEB-03)', () => {
  const view = (name: string) => currentView(booking(name), 'vi')
  const qrOf = (name: string) =>
    fixture(`booking-status.${name}`).booking.deposit.instruction.qr.payload as string

  it.each([
    ['confirmed.deposit-awaiting-qr', 'AWAITING_DEPOSIT'],
    ['confirmed.deposit-grace-qr', 'GRACE'],
  ])('%s: chuỗi QR của PMS nguyên văn, kèm số còn thiếu PMS đã tính', (name, state) => {
    expect(view(name)).toMatchObject({
      kind: 'confirmed',
      deposit: {
        state: 'required',
        status: state,
        outstanding: expect.stringContaining('990.000'),
        transferReference: '7K3M9Q2XDA4B',
        qrPayload: qrOf(name),
      },
    })
  })

  it('PMS cũ, cờ tắt hoặc thiếu BIN (không có `qr`): không mã, hướng dẫn chữ như cũ', () => {
    const shown = view('confirmed.deposit-awaiting')
    expect(JSON.stringify(shown)).not.toContain('qrPayload')
    expect(shown).toMatchObject({ deposit: { recipient: { accountNumber: '0123456789' } } })
  })

  it('không bao giờ đưa mã khi không còn nhận cọc: chờ hủy, không có hướng dẫn, đặt phòng không còn xác nhận', () => {
    const source = booking('confirmed.deposit-awaiting-qr')
    if (source.deposit.state !== 'AWAITING_DEPOSIT') throw new Error('fixture đổi')
    const qr = source.deposit.instruction?.qr
    if (!qr || !source.deposit.instruction) throw new Error('fixture đổi')
    const cancelPending = {
      ...source,
      deposit: { ...source.deposit, state: 'CANCEL_PENDING' as const },
    }
    for (const changed of [
      cancelPending,
      { ...source, deposit: { ...source.deposit, instruction: null } },
      { ...source, status: 'CANCELLED' as const },
    ]) {
      expect(JSON.stringify(currentView(changed as CurrentBooking, 'vi'))).not.toContain(qr.payload)
    }
  })

  it('đã đủ cọc, đã hủy do thiếu cọc: không mã', () => {
    for (const name of ['confirmed.deposit-paid', 'cancelled.deposit-timeout']) {
      expect(JSON.stringify(view(name))).not.toContain('qrPayload')
    }
  })
})

describe('cửa status', () => {
  it('lượt đã đặt: tải lại đọc trạng thái hiện tại bằng đúng một lời gọi, cùng khóa', async () => {
    const tab = browser()
    await tab.book()
    const key = mock.requests.at(-1)!.headers['idempotency-key']
    forgetCalls()
    current('confirmed.no-terms')
    const read = await tab.status('en')
    expect(read.body).toMatchObject({
      status: 'booked',
      result: { kind: 'confirmed', reference: REFERENCE, total: expect.stringContaining('₫') },
    })
    expect(operations()).toEqual(['getBookingStatus'])
    expect(mock.requests[0]!.headers['idempotency-key']).toBe(key)
    expect(read.setCookie).toContain('Max-Age=1800')
    expect(JSON.stringify(read.body)).not.toContain(String(key))
  })

  it('PMS-WEB-03: phản hồi gửi đặt phòng (kể cả phát lại) không có mã; trạng thái hiện tại thì có, và mất khi PMS ngừng phát', async () => {
    const tab = browser()
    mock.enqueue('submitBooking', {
      kind: 'fixture',
      fixture: 'booking-submit.confirmed.deposit-awaiting',
    })
    const sent = await tab.book()
    expect(sent.body).toMatchObject({ status: 'booked', result: { kind: 'confirmed' } })
    expect(JSON.stringify(sent.body)).not.toMatch(/qr/i)
    forgetCalls()
    current('confirmed.deposit-awaiting-qr')
    const withCode = await tab.status('vi')
    expect(operations()).toEqual(['getBookingStatus'])
    expect(withCode.body).toMatchObject({
      status: 'booked',
      result: { deposit: { qrPayload: expect.stringMatching(/^000201010212.*6304[0-9A-F]{4}$/) } },
    })
    // Khoản một phần được ghi / PMS tắt cờ: lần đọc sau không còn mã.
    current('confirmed.deposit-awaiting')
    const without = await tab.status('vi')
    expect(JSON.stringify(without.body)).not.toContain('qrPayload')
  })

  it.each([
    ['NOT_AVAILABLE', { kind: 'fixture', fixture: 'booking-status.not-available' }],
    ['429', { kind: 'fixture', fixture: 'error.rate-limited' }],
    ['500', { kind: 'fixture', fixture: 'error.internal-error' }],
    ['đứt kết nối', { kind: 'disconnect' }],
    ['thân sai', { kind: 'raw', headers: { 'Content-Type': 'application/json' }, body: '{}' }],
  ] as const)(
    'lượt đã đặt, %s: chưa xác minh kèm mã, không gia hạn, không đối soát',
    async (_, scenario) => {
      const tab = browser()
      await tab.book()
      forgetCalls()
      mock.enqueue('getBookingStatus', scenario)
      const read = await tab.status()
      expect(read.body).toEqual({
        status: 'booked',
        result: { kind: 'unverified', reference: REFERENCE },
      })
      expect(read.setCookie).toBeNull()
      expect(operations()).toEqual(['getBookingStatus'])
      expect(tab.attempt()?.resolved).toBe('booked')
    },
  )

  it('Booking Request chưa đổi: vẫn chờ duyệt, không tự suy ra hết hạn', async () => {
    const tab = browser()
    await tab.book()
    // Hạn của phản hồi submit đã qua theo đồng hồ website; PMS vẫn giữ PENDING_APPROVAL.
    vi.spyOn(Date, 'now').mockReturnValue(Date.parse('2030-01-01T00:00:00Z'))
    expect((await tab.status()).body).toEqual({
      status: 'booked',
      result: {
        kind: 'request-received',
        reference: REFERENCE,
        total: expect.stringContaining('3.300.000'),
      },
    })
  })

  it('chưa rõ kết quả: đối soát rồi mới đọc trạng thái, không gửi lại', async () => {
    const tab = browser()
    const id = await tab.open()
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    expect((await tab.submit(id)).body).toEqual({ status: 'unknown' })
    forgetCalls()
    current('rejected')
    const read = await tab.status()
    expect(read.body).toMatchObject({
      status: 'booked',
      result: { kind: 'lifecycle', status: 'REJECTED' },
    })
    expect(operations()).toEqual(['reconcileBooking', 'getBookingStatus'])
    expect(tab.attempt()).toMatchObject({ resolved: 'booked', reference: REFERENCE })
  })

  it('đối soát biết đã đặt nhưng không đọc được trạng thái: chưa xác minh, vẫn ghi nhớ đã đặt', async () => {
    const tab = browser()
    const id = await tab.open()
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    await tab.submit(id)
    mock.enqueue('getBookingStatus', {
      kind: 'fixture',
      fixture: 'booking-status.not-available',
    })
    const read = await tab.status()
    expect(read.body).toEqual({
      status: 'booked',
      result: { kind: 'unverified', reference: REFERENCE },
    })
    expect(read.setCookie).toContain('Max-Age=1800')
    expect(tab.attempt()).toMatchObject({ resolved: 'booked', reference: REFERENCE })
  })

  it('chưa rõ và đối soát chưa trả lời được: không đọc trạng thái', async () => {
    const tab = browser()
    const id = await tab.open()
    mock.enqueue('submitBooking', { kind: 'lost-response' })
    await tab.submit(id)
    forgetCalls()
    mock.enqueue('reconcileBooking', { kind: 'fixture', fixture: 'reconcile.processing' })
    expect((await tab.status()).body).toMatchObject({ status: 'pending' })
    expect(operations()).toEqual(['reconcileBooking'])
  })

  it('không có lượt đặt: không gọi PMS', async () => {
    expect((await browser().status()).body).toEqual({ status: 'none' })
    expect(mock.requests).toHaveLength(0)
  })
})

// Logo ngân hàng (PMS-WEB-03): `recipient.bankCode` của PMS, chuyển tiếp nguyên văn; không suy từ tên hay mã QR.
describe('mã ngân hàng của tài khoản nhận (bản đọc hiện tại)', () => {
  const view = (name: string) => currentView(booking(name), 'vi')

  it.each([
    ['confirmed.deposit-awaiting-qr-bank-code'],
    ['confirmed.deposit-grace-qr-bank-code'],
    ['confirmed.deposit-awaiting-bank-code'],
  ])('%s: có mã thì chuyển tiếp, có hay không có mã QR', (name) => {
    expect(view(name)).toMatchObject({
      deposit: { recipient: { bankName: 'Vietcombank', bankCode: 'VCB' } },
    })
  })

  it.each([
    ['confirmed.deposit-awaiting-other-bank'],
    ['confirmed.deposit-awaiting'],
    ['confirmed.deposit-awaiting-qr'],
  ])('%s (ngân hàng khác, PMS cũ): không có khóa `bankCode`', (name) => {
    expect(JSON.stringify(view(name))).not.toContain('bankCode')
  })
})
