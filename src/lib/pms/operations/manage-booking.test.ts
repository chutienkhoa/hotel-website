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

  it('có 16 fixture chi tiết (gồm 3 có mã QR, 3 có mã ngân hàng, 1 ngân hàng khác, 1 mã chuyển khoản 10 ký tự)', () => {
    expect(details).toHaveLength(16)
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

describe('detail: múi giờ của đặt phòng (PMS-WEB-08)', () => {
  const answer = (change: (booking: Record<string, unknown>) => void) => {
    const data = fixture('manage-detail.cancellable')
    change(data.booking)
    mock.enqueue('getManageBooking', {
      kind: 'raw',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return getManageBooking(SESSION)
  }

  it('PMS cũ không có `booking.timeZone`: vẫn nhận, nguyên văn', async () => {
    const result = await answer((booking) => {
      delete booking.timeZone
    })
    expect(result.ok && result.data.booking).not.toHaveProperty('timeZone')
    expect(result.ok).toBe(true)
  })

  it.each(['Asia/Ho_Chi_Minh', 'Asia/Singapore', 'America/Argentina/Buenos_Aires'])(
    'PMS mới, múi giờ %s: nhận, nguyên văn',
    async (zone) => {
      const result = await answer((booking) => {
        booking.timeZone = zone
      })
      expect(result.ok && result.data.booking.timeZone).toBe(zone)
    },
  )

  it.each([null, '', 'UTC', 'Asia Ho_Chi_Minh', 'Asia/', 7, 'A'.repeat(65)])(
    '`booking.timeZone` = %j: ngoài hợp đồng, không nhận',
    async (zone) => {
      expect(
        await answer((booking) => {
          booking.timeZone = zone
        }),
      ).toMatchObject({ ok: false, failure: { kind: 'invalid-response' } })
    },
  )

  it('không nhận trường lạ cạnh múi giờ (không có độ lệch UTC riêng)', async () => {
    expect(
      await answer((booking) => {
        booking.utcOffset = '+07:00'
      }),
    ).toMatchObject({ ok: false, failure: { kind: 'invalid-response' } })
  })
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

describe('detail: mã QR trong hướng dẫn chuyển khoản (PMS-WEB-03)', () => {
  const FROM = 'manage-detail.deposit-awaiting-qr'
  const answer = (change: (instruction: Record<string, unknown>) => void) => {
    const data = fixture(FROM)
    change(data.booking.deposit.instruction)
    mock.enqueue('getManageBooking', {
      kind: 'raw',
      status: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    return getManageBooking(SESSION)
  }

  it('PMS mới có `qr`: nhận nguyên văn', async () => {
    mock.enqueue('getManageBooking', { kind: 'fixture', fixture: FROM })
    const result = await getManageBooking(SESSION)
    expect(result.ok && result.data).toEqual(fixture(FROM))
    expect(result.ok && result.data.booking.deposit?.instruction?.qr?.format).toBe('VIETQR')
  })

  it('PMS cũ không có `qr`: vẫn nhận (PMS tắt cờ, thiếu BIN, hoặc chưa nâng cấp)', async () => {
    const result = await answer((instruction) => {
      delete instruction.qr
    })
    expect(result.ok).toBe(true)
    expect(result.ok && result.data.booking.deposit?.instruction).not.toHaveProperty('qr')
  })

  it.each([
    ['null', null],
    ['format khác', { format: 'EMVCO', payload: '000201010212ABC6304ABCD' }],
    ['thiếu format', { payload: '000201010212ABC6304ABCD' }],
    ['thiếu payload', { format: 'VIETQR' }],
    ['payload rỗng', { format: 'VIETQR', payload: '' }],
    ['payload không bắt đầu đúng', { format: 'VIETQR', payload: '999201010212ABC6304ABCD' }],
    ['CRC chữ thường', { format: 'VIETQR', payload: '000201010212ABC6304abcd' }],
    ['CRC thiếu', { format: 'VIETQR', payload: '000201010212ABC6304AB' }],
    ['có dấu', { format: 'VIETQR', payload: '000201010212Thanh toán6304ABCD' }],
    ['quá 255 ký tự', { format: 'VIETQR', payload: `000201010212${'A'.repeat(250)}6304ABCD` }],
    ['trường lạ', { format: 'VIETQR', payload: '000201010212ABC6304ABCD', amount: '1' }],
  ])('`qr` sai (%s): ngoài hợp đồng, không nhận', async (_name, qr) => {
    expect(
      await answer((instruction) => {
        instruction.qr = qr
      }),
    ).toMatchObject({ ok: false, failure: { kind: 'invalid-response' } })
  })
})
