// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'
import { fixture, schemaDocument } from '../../../../e2e/support/pms-contract'
import {
  captureLogs,
  closedOrigin,
  pointWebsiteAt,
  shortenTimeouts,
  startMockWebsiteTarget,
  TEST_SERVICE_KEY,
} from '../../../../e2e/support/pms-harness'
import type { MockPms, MockScenario } from '../../../../e2e/support/mock-pms/server.mjs'
import { ERROR_CATALOG } from '../errors'
import {
  newIdempotencyKey,
  reconcileBooking,
  submitBooking,
  type BookingOutcome,
  type PmsRequestContext,
} from '../index'

// TP-F2-40…52: submit, đối soát, idempotency.

let mock: MockPms
let counter = 0
const nextKey = () => `booking-test-key-${String((counter += 1)).padStart(8, '0')}`

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  vi.restoreAllMocks()
  captureLogs()
  mock.reset()
  pointWebsiteAt(mock.origin)
})

afterAll(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await mock.close()
})

const request = () => fixture('booking-submit.request')

function submit(
  scenario?: MockScenario,
  key = nextKey(),
  context?: PmsRequestContext,
): Promise<BookingOutcome> {
  if (scenario) mock.enqueue('submitBooking', scenario)
  return submitBooking(request(), key, context)
}

const fromFixture = (name: string) => submit({ kind: 'fixture', fixture: name })

function raw(status: number, body: unknown, contentType = 'application/json'): MockScenario {
  return {
    kind: 'raw',
    status,
    headers: { 'Content-Type': contentType },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }
}

describe('kết quả được tiếp nhận', () => {
  it.each([
    'booking-submit.confirmed.deposit-awaiting',
    'booking-submit.confirmed.deposit-grace',
    // PMS-WEB-03: mã chuyển khoản mới 10 ký tự (bằng mã đặt phòng) và mã cũ 12 ký tự, đi qua nguyên văn.
    'booking-submit.confirmed.deposit-awaiting-public-reference',
    'booking-submit.confirmed.deposit-awaiting-legacy-reference',
  ])('TP-F2-40: %s ⇒ confirmed, cọc required đủ trường', async (name) => {
    const body = fixture(name)
    const { required, ...deposit } = body.deposit
    expect(required).toBe(true)
    expect(await fromFixture(name)).toEqual({
      outcome: 'confirmed',
      reservationReference: body.reservationReference,
      totalAmount: body.totalAmount,
      currency: body.currency,
      deposit: { status: 'required', ...deposit },
      replayed: false,
    })
  })

  it.each([
    ['booking-submit.confirmed.deposit-awaiting-public-reference', '7K3M9Q2XDA'],
    ['booking-submit.confirmed.deposit-awaiting-legacy-reference', '7K3M9Q2XDA4B'],
  ])('PMS-WEB-03: %s phát lại (replay) giữ đúng mã chuyển khoản PMS lưu', async (name, code) => {
    mock.enqueue('submitBooking', {
      kind: 'raw',
      status: 201,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Replayed': 'true' },
      body: JSON.stringify(fixture(name)),
    })
    expect(await submitBooking(request(), nextKey())).toMatchObject({
      outcome: 'confirmed',
      replayed: true,
      deposit: { status: 'required', transferReference: code },
    })
  })

  it('TP-F2-41: deposit-none ⇒ not-required', async () => {
    expect(await fromFixture('booking-submit.confirmed.deposit-none')).toMatchObject({
      outcome: 'confirmed',
      deposit: { status: 'not-required' },
    })
  })

  it('TP-F2-42: CONFIRMED không có khối deposit ⇒ unknown, không bao giờ not-required', async () => {
    expect(fixture('booking-submit.confirmed')).not.toHaveProperty('deposit')
    const result = await fromFixture('booking-submit.confirmed')
    expect(result).toMatchObject({ outcome: 'confirmed', deposit: { status: 'unknown' } })
    expect(result.outcome === 'confirmed' && result.deposit).toEqual({ status: 'unknown' })
  })

  it('TP-F2-42: đối soát cũng giữ unknown khi vắng khối deposit', async () => {
    mock.enqueue('reconcileBooking', { kind: 'fixture', fixture: 'reconcile.succeeded' })
    expect(await reconcileBooking(nextKey())).toMatchObject({
      outcome: 'confirmed',
      deposit: { status: 'unknown' },
    })
  })

  it('TP-F2-43: PENDING_APPROVAL ⇒ request-received, không có trường xác nhận', async () => {
    const body = fixture('booking-submit.pending-approval')
    expect(await fromFixture('booking-submit.pending-approval')).toEqual({
      outcome: 'request-received',
      reservationReference: body.reservationReference,
      expiresAt: body.expiresAt,
      replayed: false,
    })
  })

  it('TP-F2-44: 201 với outcome lạ ⇒ unknown vì phản hồi sai', async () => {
    const body = fixture('booking-submit.confirmed')
    body.outcome = 'MAYBE'
    expect(await submit(raw(201, body))).toMatchObject({
      outcome: 'unknown',
      failure: { kind: 'invalid-response', reason: 'schema' },
    })
  })
})

describe('TP-F2-45: chưa rõ kết quả', () => {
  const other = 'booking-submit.confirmed'
  it.each<[string, MockScenario]>([
    ['đứt sau khi gửi', { kind: 'disconnect' }],
    ['thân bị cắt', { kind: 'truncate', status: 201 }],
    ['500', { kind: 'raw', status: 500, headers: { 'Content-Type': 'application/json' } }],
    ['thân hỏng', raw(201, '{"outcome":')],
    ['HTML 502', raw(502, '<html>', 'text/html')],
    ['redirect', { kind: 'redirect', location: 'http://127.0.0.1:9/elsewhere' }],
    ['200 thay 201', raw(200, fixture(other))],
    ['304', { kind: 'raw', status: 304 }],
    ['403 trang của proxy', raw(403, 'blocked', 'text/plain')],
    ['429 trang của proxy', raw(429, 'slow down', 'text/plain')],
    ['404 NOT_FOUND', raw(404, fixture('error.not-found'))],
    ['410', raw(410, fixture('error.manage-token-invalid'))],
  ])('%s ⇒ unknown, đúng một request', async (_, scenario) => {
    expect(await submit(scenario)).toMatchObject({ outcome: 'unknown' })
    expect(mock.requests).toHaveLength(1)
  })

  it('INTERNAL_ERROR ⇒ unknown', async () => {
    expect(await fromFixture('error.internal-error')).toMatchObject({
      outcome: 'unknown',
      failure: { code: 'INTERNAL_ERROR' },
    })
  })

  it('timeout ⇒ unknown, không retry, không khóa mới', async () => {
    shortenTimeouts(50)
    const key = nextKey()
    expect(await submit({ kind: 'delay', ms: 300 }, key)).toEqual({
      outcome: 'unknown',
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
    await new Promise((resolve) => setTimeout(resolve, 350))
    expect(mock.requests).toHaveLength(1)
    expect(mock.requests[0].headers['idempotency-key']).toBe(key)
  })

  it('người gọi hủy sau khi gửi ⇒ unknown', async () => {
    const controller = new AbortController()
    const pending = submit({ kind: 'delay', ms: 300 }, nextKey(), { signal: controller.signal })
    await vi.waitFor(() => expect(mock.requests).toHaveLength(1))
    controller.abort()
    expect(await pending).toMatchObject({
      outcome: 'unknown',
      failure: { reason: 'aborted', sent: 'unknown' },
    })
  })

  it('mất phản hồi rồi đối soát cùng khóa nhận đúng kết quả', async () => {
    shortenTimeouts(50)
    const key = nextKey()
    expect((await submit({ kind: 'delay', ms: 150 }, key)).outcome).toBe('unknown')
    await new Promise((resolve) => setTimeout(resolve, 250))
    vi.restoreAllMocks()
    captureLogs()
    expect(await reconcileBooking(key)).toMatchObject({
      outcome: 'confirmed',
      deposit: { status: 'not-required' },
    })
  })
})

describe('TP-F2-46: chắc chắn chưa xử lý', () => {
  it('từ chối kết nối', async () => {
    pointWebsiteAt(await closedOrigin())
    expect(await submit()).toEqual({ outcome: 'not-processed', reason: 'not-sent' })
  })

  it('đã hủy trước khi gửi', async () => {
    expect(await submit(undefined, nextKey(), { signal: AbortSignal.abort() })).toEqual({
      outcome: 'not-processed',
      reason: 'not-sent',
    })
    expect(mock.requests).toHaveLength(0)
  })

  it.each([
    ['error.rate-limited', { reason: 'rate-limited', retryAfterSeconds: 2 }],
    ['error.forbidden', { reason: 'configuration' }],
    ['error.payload-too-large', { reason: 'payload-too-large' }],
  ])('%s', async (name, expected) => {
    expect(await fromFixture(name)).toEqual({ outcome: 'not-processed', ...expected })
    expect(mock.requests).toHaveLength(1)
  })

  it('401', async () => {
    pointWebsiteAt(mock.origin, `${TEST_SERVICE_KEY}-wrong`)
    expect(await submit()).toEqual({ outcome: 'not-processed', reason: 'configuration' })
  })
})

describe('từ chối và trạng thái khác', () => {
  const refusals = Object.entries(ERROR_CATALOG)
    .filter(([, spec]) => spec.category === 'refused')
    .map(([code]) => code)

  it('đúng 10 mã từ chối, trùng tập REJECTED của schema đối soát', () => {
    const schema = JSON.stringify(schemaDocument('reconcile-response'))
    const pairs = [...schema.matchAll(/"code":\{"const":"([A-Z_]+)"\}/g)].map((match) => match[1])
    expect(refusals.sort()).toEqual(pairs.sort())
    expect(refusals).toHaveLength(10)
  })

  it.each(refusals)('%s ⇒ refused kèm details và bước tiếp theo', async (code) => {
    const name = `error.${code.toLowerCase().replaceAll('_', '-')}`
    const result = await fromFixture(name)
    expect(result).toMatchObject({
      outcome: 'refused',
      code,
      details: fixture(name).error.details,
      replayed: false,
    })
  })

  it('từ chối được lưu và replay mang cờ replayed', async () => {
    const key = nextKey()
    await submit({ kind: 'fixture', fixture: 'error.price-changed' }, key)
    expect(await submit(undefined, key)).toMatchObject({
      outcome: 'refused',
      code: 'PRICE_CHANGED',
      details: { newTotal: fixture('error.price-changed').error.details.newTotal },
      replayed: true,
    })
  })

  it('invalid-input', async () => {
    expect(await fromFixture('error.invalid-input')).toMatchObject({ outcome: 'invalid-input' })
  })

  it.each([
    'error.booking-unavailable',
    'error.booking-unavailable-deposit-account-not-configured',
    'error.booking-unavailable-deposit-auto-cancel-not-operational',
  ])('%s ⇒ unavailable kèm lý do', async (name) => {
    expect(await fromFixture(name)).toEqual({
      outcome: 'unavailable',
      reason: fixture(name).error.details.reason,
    })
  })

  it('in-progress kèm Retry-After', async () => {
    expect(await fromFixture('error.request-in-progress')).toEqual({
      outcome: 'in-progress',
      retryAfterSeconds: 2,
    })
  })

  it('cùng khóa, nội dung khác ⇒ key-conflict; adapter không tự đổi khóa', async () => {
    const key = nextKey()
    await submit(undefined, key)
    const changed = request()
    changed.adults += 1
    expect(await submitBooking(changed, key)).toEqual({ outcome: 'key-conflict' })
    expect(mock.requests.map((item) => item.headers['idempotency-key'])).toEqual([key, key])
  })
})

describe('TP-F2-47: replay', () => {
  it.each([
    ['INSTANT', 'booking-submit.request', 'confirmed'],
    ['REQUEST', 'booking-submit.request-mode-request', 'request-received'],
  ])('%s: cùng thân, cờ replayed lấy từ header', async (_, name, outcome) => {
    const key = nextKey()
    const first = await submitBooking(fixture(name), key)
    const second = await submitBooking(fixture(name), key)
    expect(first).toMatchObject({ outcome, replayed: false })
    expect(second).toEqual({ ...first, replayed: true })
  })

  it('thân có trường replayed bị từ chối: chỉ header được tin', async () => {
    const body = { ...fixture('booking-submit.confirmed'), replayed: true }
    expect(await submit(raw(201, body))).toMatchObject({ outcome: 'unknown' })
  })

  it('giá trị header khác "true" không tính là replay', async () => {
    mock.enqueue('submitBooking', {
      kind: 'raw',
      status: 201,
      headers: { 'Content-Type': 'application/json', 'Idempotency-Replayed': 'false' },
      body: JSON.stringify(fixture('booking-submit.confirmed')),
    })
    expect(await submitBooking(request(), nextKey())).toMatchObject({ replayed: false })
  })
})

describe('TP-F2-48: đối soát theo state', () => {
  const reconcileWith = (name: string) => {
    mock.enqueue('reconcileBooking', { kind: 'fixture', fixture: name })
    return reconcileBooking(nextKey())
  }

  it.each([
    ['reconcile.succeeded', 'confirmed'],
    ['reconcile.succeeded.pending-approval', 'request-received'],
    ['reconcile.succeeded.deposit', 'confirmed'],
    ['reconcile.succeeded.deposit-public-reference', 'confirmed'],
    ['reconcile.succeeded.deposit-legacy-reference', 'confirmed'],
  ])('%s ⇒ %s', async (name, outcome) => {
    expect(await reconcileWith(name)).toMatchObject({
      outcome,
      reservationReference: fixture(name).response.body.reservationReference,
    })
  })

  it.each([
    'reconcile.succeeded.deposit',
    'reconcile.succeeded.deposit-public-reference',
    'reconcile.succeeded.deposit-legacy-reference',
  ])('%s mang đủ khối cọc', async (name) => {
    const { required, ...deposit } = fixture(name).response.body.deposit
    const result = await reconcileWith(name)
    expect(result).toMatchObject({
      deposit: required ? { status: 'required', ...deposit } : { status: 'not-required' },
    })
  })

  it.each([
    'reconcile.rejected',
    'reconcile.rejected.price-changed',
    'reconcile.rejected.deposit-policy-changed',
  ])('%s ⇒ refused', async (name) => {
    const { error } = fixture(name).response.body
    expect(await reconcileWith(name)).toEqual({
      outcome: 'refused',
      code: error.code,
      details: error.details,
      next: Object.entries(ERROR_CATALOG).find(([code]) => code === error.code)?.[1].next,
      replayed: false,
    })
  })

  it.each([
    ['reconcile.processing', { outcome: 'in-progress' }],
    ['reconcile.failed-retryable', { outcome: 'not-processed', reason: 'failed-retryable' }],
    ['reconcile.not-found', { outcome: 'not-processed', reason: 'not-found' }],
  ])('%s', async (name, expected) => {
    expect(await reconcileWith(name)).toEqual(expected)
  })

  it('đúng một request cho mỗi lần đối soát: adapter không tự lặp', async () => {
    await reconcileWith('reconcile.processing')
    expect(mock.requests).toHaveLength(1)
  })
})

describe('TP-F2-49: đối soát lỗi thì vẫn unknown', () => {
  it.each<[string, MockScenario]>([
    ['429', { kind: 'fixture', fixture: 'error.rate-limited' }],
    ['500', { kind: 'fixture', fixture: 'error.internal-error' }],
    ['401', { kind: 'fixture', fixture: 'error.unauthenticated' }],
    ['400', { kind: 'fixture', fixture: 'error.invalid-input' }],
    ['đứt kết nối', { kind: 'disconnect' }],
    ['phản hồi sai', raw(200, { state: 'DONE' })],
  ])('%s', async (_, scenario) => {
    mock.enqueue('reconcileBooking', scenario)
    expect(await reconcileBooking(nextKey())).toMatchObject({ outcome: 'unknown' })
  })

  it('từ chối kết nối khi đối soát cũng không có nghĩa là booking chưa xử lý', async () => {
    pointWebsiteAt(await closedOrigin())
    expect(await reconcileBooking(nextKey())).toMatchObject({ outcome: 'unknown' })
  })

  it('khóa sai mẫu ⇒ invalid-request, không gửi', async () => {
    expect(await reconcileBooking('short')).toEqual({
      outcome: 'invalid-request',
      fields: ['idempotencyKey'],
    })
    expect(mock.requests).toHaveLength(0)
  })
})

describe('idempotency', () => {
  it('TP-F2-50: gửi lại sau NOT_FOUND dùng cùng khóa và cùng byte thân', async () => {
    shortenTimeouts(50)
    const key = nextKey()
    mock.enqueue('submitBooking', { kind: 'disconnect' })
    expect((await submit(undefined, key)).outcome).toBe('unknown')
    expect(await reconcileBooking(key)).toEqual({ outcome: 'not-processed', reason: 'not-found' })
    expect((await submit(undefined, key)).outcome).toBe('confirmed')
    const sent = mock.requests.filter((item) => item.operation === 'submitBooking')
    expect(sent).toHaveLength(2)
    expect(sent[1].body).toBe(sent[0].body)
    expect(sent[1].headers['idempotency-key']).toBe(sent[0].headers['idempotency-key'])
  })

  it('sau BOOKING_UNAVAILABLE, cùng khóa chạy lại được', async () => {
    const key = nextKey()
    await submit({ kind: 'fixture', fixture: 'error.booking-unavailable' }, key)
    expect(await submit(undefined, key)).toMatchObject({ outcome: 'confirmed', replayed: false })
  })

  it('TP-F2-51: newIdempotencyKey đúng mẫu schema và không trùng', () => {
    const pattern = new RegExp(schemaDocument('common').$defs.idempotencyKey.pattern)
    const keys = Array.from({ length: 1_000 }, () => newIdempotencyKey())
    for (const key of keys) {
      expect(key).toMatch(pattern)
      expect(key).toHaveLength(43)
    }
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('TP-F2-52: khóa là tham số bắt buộc lúc biên dịch', () => {
    expectTypeOf(submitBooking).parameter(1).toEqualTypeOf<string>()
    // @ts-expect-error thiếu khóa idempotency phải là lỗi biên dịch
    const missing = () => submitBooking(request())
    expect(missing).toBeTypeOf('function')
  })

  it.each(['undefined', 'null', '""', '"short"', '"key with spaces 0000000000"'])(
    'TP-F2-52: khóa %s lúc chạy ⇒ invalid-request, không sinh khóa thay',
    async (literal) => {
      const key = literal === 'undefined' ? undefined : JSON.parse(literal)
      expect(await submitBooking(request(), key)).toEqual({
        outcome: 'invalid-request',
        fields: ['idempotencyKey'],
      })
      expect(mock.requests).toHaveLength(0)
    },
  )
})
