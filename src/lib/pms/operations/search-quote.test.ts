// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  fixture,
  negativeControls,
  roomTypeCodeCorpus,
  type NegativeControl,
} from '../../../../e2e/support/pms-contract'
import {
  captureLogs,
  pointWebsiteAt,
  shortenTimeouts,
  startMockWebsiteTarget,
} from '../../../../e2e/support/pms-harness'
import {
  MOCK_PREVIEW_TOKEN,
  type MockPms,
  type MockScenario,
} from '../../../../e2e/support/mock-pms/server.mjs'
import { ERROR_CATALOG } from '../errors'
import {
  cancelManageBooking,
  createQuote,
  getManageBooking,
  getRoomType,
  getSiteConfig,
  getWebsiteContent,
  getWebsiteContentPreview,
  listRoomTypes,
  reconcileBooking,
  searchAvailability,
  sendContactInquiry,
  submitBooking,
} from '../index'

// TP-F2-12 (qua adapter), 14…18, 34: tìm phòng, báo giá và phản hồi sai của mọi operation.

const KEY = 'search-quote-idempotency-0001'
const SESSION = 'search-quote-session-000000001'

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

const quote = () => createQuote(fixture('quote.request'))
const search = () => searchAvailability(fixture('availability-search.request'))

describe('TP-F2-34: dữ liệu nguyên văn', () => {
  it('tìm phòng', async () => {
    const result = await search()
    expect(result.ok && result.data).toEqual(fixture('availability-search.ok'))
  })

  it.each(['quote.ok', 'quote.ok.deposit-required', 'quote.ok.mode-request'])(
    '%s: không tính lại tiền',
    async (name) => {
      mock.enqueue('createQuote', { kind: 'fixture', fixture: name })
      const result = await quote()
      expect(result).toMatchObject({ ok: true, meta: { status: 201 } })
      expect(result.ok && result.data).toEqual(fixture(name))
    },
  )

  it.each(['quote.request', 'quote.request.v1-code-compat', 'quote.request.code-boundaries'])(
    '%s được gửi nguyên văn',
    async (name) => {
      expect((await createQuote(fixture(name))).ok).toBe(true)
      expect(JSON.parse(mock.requests[0].body)).toEqual(fixture(name))
    },
  )

  it.each([
    'error.sold-out',
    'error.capacity-exceeded',
    'error.stay-rule-violation',
    'error.room-type-not-published',
    'error.booking-unavailable',
  ])('báo giá lỗi %s', async (name) => {
    mock.enqueue('createQuote', { kind: 'fixture', fixture: name })
    expect(await quote()).toMatchObject({
      ok: false,
      failure: { kind: 'pms-error', code: fixture(name).error.code },
    })
  })

  it('timeout của báo giá là lỗi truyền tải, không phải từ chối nghiệp vụ; không retry', async () => {
    shortenTimeouts(50)
    mock.enqueue('createQuote', { kind: 'delay', ms: 400 })
    expect(await quote()).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
    await new Promise((resolve) => setTimeout(resolve, 450))
    expect(mock.requests).toHaveLength(1)
  })

  it.each<[string, MockScenario]>([
    ['500', { kind: 'fixture', fixture: 'error.internal-error' }],
    ['429', { kind: 'fixture', fixture: 'error.rate-limited' }],
    ['đứt kết nối', { kind: 'disconnect' }],
  ])('không tự retry khi %s', async (_, scenario) => {
    mock.enqueue('searchAvailability', scenario)
    expect((await search()).ok).toBe(false)
    expect(mock.requests).toHaveLength(1)
  })

  it.each(roomTypeCodeCorpus().map((entry) => [entry.id, entry]))(
    'TP-F2-13: corpus %s qua adapter: chỉ mã hợp lệ được gửi, nguyên văn',
    async (_, entry) => {
      const request = fixture('quote.request')
      request.rooms = [{ roomTypeCode: entry.code, quantity: 1 }]
      const result = await createQuote(request)
      expect(result.ok).toBe(entry.publicSchema.valid)
      expect(mock.requests).toHaveLength(entry.publicSchema.valid ? 1 : 0)
      if (entry.publicSchema.valid) {
        expect(JSON.parse(mock.requests[0].body).rooms[0].roomTypeCode).toBe(entry.code)
        expect(mock.requests[0].url).not.toContain(encodeURIComponent(entry.code))
      }
    },
  )
})

describe('TP-F2-14: request sai không được gửi', () => {
  it.each<[string, () => Promise<unknown>]>([
    [
      'thiếu acceptedDepositPolicyRevision',
      () => {
        const request = fixture('booking-submit.request')
        delete request.acceptedDepositPolicyRevision
        return submitBooking(request, KEY)
      },
    ],
    ['trường lạ', () => createQuote({ ...fixture('quote.request'), price: '1' })],
    [
      'sai kiểu',
      () => searchAvailability({ ...fixture('availability-search.request'), adults: '2' }),
    ],
    [
      'NaN',
      () => searchAvailability({ ...fixture('availability-search.request'), adults: Number.NaN }),
    ],
    ['giỏ rỗng', () => createQuote({ ...fixture('quote.request'), rooms: JSON.parse('[]') })],
  ])('%s', async (_, run) => {
    const result = await run()
    expect(JSON.stringify(result)).toContain('invalid-request')
    expect(mock.requests).toHaveLength(0)
  })
})

describe('TP-F2-15…18: phản hồi sai', () => {
  function raw(status: number, body: string, contentType = 'application/json') {
    mock.enqueue('createQuote', {
      kind: 'raw',
      status,
      headers: { 'Content-Type': contentType },
      body,
    })
  }

  it('số thay chuỗi tiền ⇒ invalid-response/schema', async () => {
    const value = fixture('quote.ok')
    value.quote.total = 1
    raw(201, JSON.stringify(value))
    expect(await quote()).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'schema', status: 201 },
    })
  })

  it.each([200, 202, 204, 299])('%i cho operation chờ 201 ⇒ status', async (status) => {
    raw(status, JSON.stringify(fixture('quote.ok')))
    expect(await quote()).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'status', status },
    })
  })

  it.each<[string, number, string, string, string]>([
    ['proxy 502 HTML', 502, '<html></html>', 'text/html', 'content-type'],
    ['201 HTML', 201, '<html></html>', 'text/html', 'content-type'],
    ['JSON hỏng', 201, '{"quote":', 'application/json', 'json'],
    ['thân rỗng', 201, '', 'application/json', 'json'],
    ['502 JSON lạ', 502, '{"message":"bad gateway"}', 'application/json', 'schema'],
    ['lỗi nằm trong thân 201', 201, '', 'application/json', 'schema'],
  ])('%s ⇒ invalid-response/%#', async (name, status, body, contentType, reason) => {
    raw(
      status,
      name === 'lỗi nằm trong thân 201' ? JSON.stringify(fixture('error.sold-out')) : body,
      contentType,
    )
    expect(await quote()).toMatchObject({ failure: { kind: 'invalid-response', reason } })
  })

  it('quá 2 MiB ⇒ too-large', async () => {
    raw(201, JSON.stringify({ quote: 'x'.repeat(2 * 1024 * 1024) }))
    expect(await quote()).toMatchObject({ failure: { reason: 'too-large' } })
  })
})

describe('TP-F2-12: negative control đi qua đúng operation', () => {
  type Run = () => Promise<unknown>

  /** Operation nhận phản hồi của từng schema. */
  const RESPONSES: Record<string, [string, number, Run]> = {
    'availability-search-response': ['searchAvailability', 200, search],
    'quote-response': ['createQuote', 201, quote],
    'contact-inquiry-response': [
      'sendContactInquiry',
      202,
      () => sendContactInquiry(fixture('contact-inquiry.request')),
    ],
    'booking-submit-response': [
      'submitBooking',
      201,
      () => submitBooking(fixture('booking-submit.request'), KEY),
    ],
    'reconcile-response': ['reconcileBooking', 200, () => reconcileBooking(KEY)],
    'website-content-localized-response': ['getWebsiteContent', 200, () => getWebsiteContent('vi')],
    'website-content-localized-preview-response': [
      'getWebsiteContentPreview',
      200,
      () => getWebsiteContentPreview(MOCK_PREVIEW_TOKEN, 'vi'),
    ],
    'manage-detail-response': ['getManageBooking', 200, () => getManageBooking(SESSION)],
    'manage-cancel-response': ['cancelManageBooking', 200, () => cancelManageBooking(SESSION, KEY)],
    'room-type-detail-localized': ['getRoomType', 200, () => getRoomType('deluxe-room', 'vi')],
    'room-type-list-localized': ['listRoomTypes', 200, () => listRoomTypes('vi')],
    'site-config-localized': ['getSiteConfig', 200, () => getSiteConfig('vi')],
  }

  // Hình dạng không `locale` vẫn thuộc hợp đồng (consumer khác) nhưng website không còn gọi: negative control
  // của chúng được kiểm trực tiếp ở validator.test.ts.
  const NOT_CALLED = [
    'site-config',
    'room-type-list',
    'room-type-detail',
    'website-content-response',
    'website-content-preview-response',
  ]

  /** Operation gửi request của từng schema. */
  const REQUESTS: Record<string, (payload: string) => Promise<unknown>> = {
    'booking-submit-request': (payload) => submitBooking(JSON.parse(payload), KEY),
    'quote-request': (payload) => createQuote(JSON.parse(payload)),
    'contact-inquiry-request': (payload) => sendContactInquiry(JSON.parse(payload)),
  }

  function errorStatus(control: NegativeControl): number {
    const payload = JSON.parse(JSON.stringify(control.payload))
    const entry = Object.entries(ERROR_CATALOG).find(([code]) => code === payload.error?.code)
    return entry?.[1].status ?? 409
  }

  it.each(negativeControls().map((control) => [control.id, control]))('%s', async (id, control) => {
    const schema = control.schema.replace(/^schemas\//, '').replace(/\.schema\.json$/, '')
    const send = REQUESTS[schema]
    if (send) {
      const result = await send(JSON.stringify(control.payload))
      expect(JSON.stringify(result)).toContain('invalid-request')
      expect(mock.requests).toHaveLength(0)
      return
    }
    if (schema === 'error-envelope') {
      const status = errorStatus(control)
      mock.enqueue('createQuote', { kind: 'negative', id, status })
      expect(await quote()).toMatchObject({
        ok: false,
        failure: { kind: 'invalid-response', reason: 'schema' },
      })
      return
    }
    if (NOT_CALLED.includes(schema)) return
    const target = RESPONSES[schema]
    expect(target, `chưa ánh xạ schema ${schema}`).toBeDefined()
    const [operation, status, run] = target
    mock.enqueue(operation, { kind: 'negative', id, status })
    const result = JSON.stringify(await run())
    expect(result).toContain('"kind":"invalid-response"')
    expect(result).toContain('"reason":"schema"')
    // Thao tác ghi nhận phản hồi sai thì kết quả là chưa rõ, không phải thành công hay từ chối.
    if (['submitBooking', 'cancelManageBooking', 'reconcileBooking'].includes(operation)) {
      expect(result).toContain('"outcome":"unknown"')
    }
    expect(mock.requests).toHaveLength(1)
  })
})
