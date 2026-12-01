// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture, manifest } from '../../../../e2e/support/pms-contract'
import {
  captureLogs,
  closedOrigin,
  pointWebsiteAt,
  shortenTimeouts,
  startMockWebsiteTarget,
} from '../../../../e2e/support/pms-harness'
import type { MockPms, MockScenario } from '../../../../e2e/support/mock-pms/server.mjs'
import {
  cancelManageBooking,
  exchangeManageToken,
  getManageBooking,
  newIdempotencyKey,
  requestManageLink,
  type CancellationOutcome,
} from '../index'

// TP-F2-72, 73: tra cứu liên kết, đổi token, chi tiết và tự hủy.

const SESSION = 'manage-session-token-000000000001'

let mock: MockPms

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

describe('lookup', () => {
  it('202 ⇒ ACCEPTED, không thêm thông tin', async () => {
    const result = await requestManageLink(fixture('manage-lookup.request'))
    expect(result).toMatchObject({
      ok: true,
      data: { status: 'ACCEPTED' },
      meta: { status: 202 },
    })
    expect(result.ok && result.data).toEqual(fixture('manage-lookup.accepted'))
  })

  it('mã tham chiếu hoặc email sai mẫu không được gửi', async () => {
    expect(await requestManageLink({ reference: 'abc', email: 'no-at' })).toMatchObject({
      failure: { kind: 'invalid-request' },
    })
    expect(mock.requests).toHaveLength(0)
  })

  it('timeout không tự gửi lại (gửi email là thao tác ghi)', async () => {
    shortenTimeouts(50)
    mock.enqueue('requestManageLink', { kind: 'delay', ms: 200 })
    expect(await requestManageLink(fixture('manage-lookup.request'))).toMatchObject({
      failure: { kind: 'transport', sent: 'unknown' },
    })
    await new Promise((resolve) => setTimeout(resolve, 250))
    expect(mock.requests).toHaveLength(1)
  })
})

describe('exchange', () => {
  const token = () => fixture('manage-exchange.request').token

  it('200 trả phiên và hạn', async () => {
    const result = await exchangeManageToken(token())
    expect(result.ok && result.data).toEqual(fixture('manage-exchange.ok'))
  })

  it('410 ⇒ session-invalid', async () => {
    mock.enqueue('exchangeManageToken', {
      kind: 'fixture',
      fixture: 'error.manage-token-invalid',
    })
    expect(await exchangeManageToken(token())).toMatchObject({
      failure: {
        code: 'MANAGE_TOKEN_INVALID',
        category: 'session-invalid',
        next: 'request-new-link',
      },
    })
  })

  it('mất phản hồi: đúng một request, token dùng một lần không được gửi lại', async () => {
    mock.enqueue('exchangeManageToken', { kind: 'disconnect' })
    expect(await exchangeManageToken(token())).toMatchObject({
      failure: { kind: 'transport', sent: 'unknown' },
    })
    expect(mock.requests).toHaveLength(1)
  })
})

describe('detail', () => {
  const details = manifest()
    .filter((row) => row.schema === 'schemas/manage-detail-response.schema.json')
    .map((row) => row.fixture.replace(/^fixtures\//, '').replace(/\.json$/, ''))

  it('có 10 fixture chi tiết', () => {
    expect(details).toHaveLength(10)
  })

  it.each(details)('%s đi qua nguyên văn', async (name) => {
    mock.enqueue('getManageBooking', { kind: 'fixture', fixture: name })
    const result = await getManageBooking(SESSION)
    expect(result.ok && result.data).toEqual(fixture(name))
  })

  it('phiên hết hạn ⇒ session-invalid', async () => {
    mock.enqueue('getManageBooking', { kind: 'fixture', fixture: 'error.manage-token-invalid' })
    expect(await getManageBooking(SESSION)).toMatchObject({
      failure: { category: 'session-invalid' },
    })
  })

  const withRoomLine = (extra: Record<string, unknown>) => {
    const data = fixture('manage-detail.cancellable')
    data.booking.rooms = [{ roomTypeName: 'Deluxe Double', quantity: 1, ...extra }]
    mock.enqueue('getManageBooking', {
      kind: 'raw',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return getManageBooking(SESSION)
  }

  it('roomTypeCode tùy chọn (PMS-WEB-05): phản hồi của PMS cũ không có trường này vẫn nhận', async () => {
    expect((await withRoomLine({})).ok).toBe(true)
  })

  it.each([null, '', 1, 'CO KHOANG TRANG'])(
    'roomTypeCode = %j: ngoài hợp đồng, không nhận',
    async (code) => {
      expect(await withRoomLine({ roomTypeCode: code })).toMatchObject({
        ok: false,
        failure: { kind: 'invalid-response' },
      })
    },
  )
})

describe('cancel', () => {
  const cancel = (scenario?: MockScenario, key = newIdempotencyKey()) => {
    if (scenario) mock.enqueue('cancelManageBooking', scenario)
    return cancelManageBooking(SESSION, key)
  }
  const fromFixture = (name: string) => cancel({ kind: 'fixture', fixture: name })

  it('200 ⇒ cancelled; gửi không có body', async () => {
    expect(await cancel()).toEqual({ outcome: 'cancelled', replayed: false })
    expect(mock.requests[0].body).toBe('')
    expect(mock.requests[0].headers).not.toHaveProperty('content-type')
  })

  it('cùng khóa ⇒ replay từ header', async () => {
    const key = newIdempotencyKey()
    await cancel(undefined, key)
    expect(await cancel(undefined, key)).toEqual({ outcome: 'cancelled', replayed: true })
  })

  it.each([
    'error.reservation-not-cancellable',
    'error.reservation-not-cancellable-pending-approval',
    'error.cancellation-window-passed',
    'error.cancellation-not-available',
  ])('%s ⇒ refused', async (name) => {
    expect(await fromFixture(name)).toMatchObject({
      outcome: 'refused',
      code: fixture(name).error.code,
      details: fixture(name).error.details,
    })
  })

  it.each<[string, Partial<CancellationOutcome>]>([
    ['error.manage-token-invalid', { outcome: 'session-invalid' }],
    ['error.request-in-progress', { outcome: 'in-progress' }],
    ['error.idempotency-key-reused', { outcome: 'key-conflict' }],
    ['error.invalid-input', { outcome: 'invalid-input' }],
    ['error.rate-limited', { outcome: 'not-processed' }],
    ['error.unauthenticated', { outcome: 'not-processed' }],
    ['error.payload-too-large', { outcome: 'not-processed' }],
    ['error.internal-error', { outcome: 'unknown' }],
    // Mã không thuộc cancel: không khẳng định gì.
    ['error.booking-unavailable', { outcome: 'unknown' }],
    ['error.sold-out', { outcome: 'unknown' }],
  ])('%s', async (name, expected) => {
    expect(await fromFixture(name)).toMatchObject(expected)
    expect(mock.requests).toHaveLength(1)
  })

  it('từ chối kết nối ⇒ not-processed', async () => {
    pointWebsiteAt(await closedOrigin())
    expect(await cancel()).toEqual({ outcome: 'not-processed', reason: 'not-sent' })
  })

  it.each<[string, MockScenario]>([
    ['đứt kết nối', { kind: 'disconnect' }],
    ['thân sai', { kind: 'raw', headers: { 'Content-Type': 'application/json' }, body: '{}' }],
    ['redirect', { kind: 'redirect', location: 'http://127.0.0.1:9/x' }],
  ])('%s ⇒ unknown', async (_, scenario) => {
    expect(await cancel(scenario)).toMatchObject({ outcome: 'unknown' })
    expect(mock.requests).toHaveLength(1)
  })

  it('TP-F2-73: timeout ⇒ unknown; gửi lại cùng khóa nhận replay', async () => {
    shortenTimeouts(50)
    const key = newIdempotencyKey()
    expect(await cancel({ kind: 'delay', ms: 150 }, key)).toMatchObject({
      outcome: 'unknown',
      failure: { reason: 'timeout', sent: 'unknown' },
    })
    await new Promise((resolve) => setTimeout(resolve, 250))
    expect(mock.requests).toHaveLength(1)
    vi.restoreAllMocks()
    captureLogs()
    expect(await cancel(undefined, key)).toEqual({ outcome: 'cancelled', replayed: true })
  })

  it('thiếu khóa hoặc phiên ⇒ invalid-request, không gửi, không sinh khóa thay', async () => {
    expect(await cancelManageBooking(SESSION, JSON.parse('""'))).toEqual({
      outcome: 'invalid-request',
      fields: ['idempotencyKey'],
    })
    expect(await cancelManageBooking('', newIdempotencyKey())).toEqual({
      outcome: 'invalid-request',
      fields: ['manageSession'],
    })
    expect(mock.requests).toHaveLength(0)
  })
})
