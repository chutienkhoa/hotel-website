// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture } from '../../../../e2e/support/pms-contract'
import {
  captureLogs,
  pointWebsiteAt,
  shortenTimeouts,
  startMockWebsiteTarget,
  TEST_SERVICE_KEY,
  type CapturedLog,
} from '../../../../e2e/support/pms-harness'
import { MOCK_PREVIEW_TOKEN, type MockPms } from '../../../../e2e/support/mock-pms/server.mjs'
import { TIMEOUT_MS } from '../config'
import {
  cancelManageBooking,
  createQuote,
  exchangeManageToken,
  getBookingStatus,
  getGalleryImage,
  getManageBooking,
  getRoomType,
  getRoomTypeImage,
  getSiteConfig,
  getWebsiteContent,
  getWebsiteContentPreview,
  listRoomTypes,
  reconcileBooking,
  requestManageLink,
  searchAvailability,
  sendContactInquiry,
  submitBooking,
  type PmsRequestContext,
} from '../index'
import { OPERATIONS, type OperationName } from './catalog'
import { getLocalizationReadiness } from './localization-readiness'

// Kiểm kê 17 operation: method, đường dẫn, query, đúng tập header, body, timeout, status (TP-F2-06, 09).

const KEY = 'inventory-idempotency-key-0001'
const SESSION = 'inventory-manage-session-token-0001'
const IMAGE_ID = '6b1f0f8e-3c1a-4b57-9d2a-1f6a0c2b9e11'
const API = '/api/public/v1'

type Expectation = {
  operation: OperationName
  run: (context?: PmsRequestContext) => Promise<unknown>
  method: 'GET' | 'POST'
  path: string
  query?: Record<string, string>
  headers?: Record<string, string>
  accept?: string
  body?: unknown
  timeout: number
  status: number
}

const INVENTORY: Expectation[] = [
  {
    operation: 'getSiteConfig',
    run: (context) => getSiteConfig('vi', context),
    method: 'GET',
    path: '/site-config',
    query: { locale: 'vi' },
    timeout: 5_000,
    status: 200,
  },
  {
    operation: 'getWebsiteContent',
    run: (context) => getWebsiteContent('vi', context),
    method: 'GET',
    path: '/website-content',
    query: { locale: 'vi', include: 'gallery' },
    timeout: 5_000,
    status: 200,
  },
  {
    operation: 'getWebsiteContentPreview',
    run: (context) => getWebsiteContentPreview(MOCK_PREVIEW_TOKEN, 'vi', context),
    method: 'GET',
    path: '/website-content/preview',
    query: { locale: 'vi' },
    headers: { 'x-preview-token': MOCK_PREVIEW_TOKEN },
    timeout: 10_000,
    status: 200,
  },
  {
    operation: 'listRoomTypes',
    run: (context) => listRoomTypes('vi', context),
    method: 'GET',
    path: '/room-types',
    query: { locale: 'vi' },
    timeout: 5_000,
    status: 200,
  },
  {
    operation: 'getRoomType',
    run: (context) => getRoomType('deluxe-room', 'vi', context),
    method: 'GET',
    path: '/room-types/deluxe-room',
    query: { locale: 'vi' },
    timeout: 5_000,
    status: 200,
  },
  {
    operation: 'getLocalizationReadiness',
    run: (context) => getLocalizationReadiness(context),
    method: 'GET',
    path: '/localization-readiness',
    timeout: 5_000,
    status: 200,
  },
  {
    operation: 'getRoomTypeImage',
    run: (context) =>
      getRoomTypeImage({ slug: 'deluxe-room', imageId: IMAGE_ID, variant: 'card' }, context),
    method: 'GET',
    path: `/room-types/deluxe-room/images/${IMAGE_ID}`,
    query: { variant: 'card' },
    accept: 'image/webp',
    timeout: 15_000,
    status: 200,
  },
  {
    operation: 'getGalleryImage',
    run: async (context) => {
      const result = await getGalleryImage({ imageId: IMAGE_ID, variant: 'card' }, context)
      if (result.ok && result.data.status === 200) await result.data.body.cancel()
      return result
    },
    method: 'GET',
    path: `/gallery/images/${IMAGE_ID}`,
    query: { variant: 'card' },
    accept: 'image/webp',
    timeout: 15_000,
    status: 200,
  },
  {
    operation: 'searchAvailability',
    run: (context) => searchAvailability(fixture('availability-search.request'), context),
    method: 'POST',
    path: '/availability/search',
    body: fixture('availability-search.request'),
    timeout: 10_000,
    status: 200,
  },
  {
    operation: 'createQuote',
    run: (context) => createQuote(fixture('quote.request'), context),
    method: 'POST',
    path: '/quotes',
    body: fixture('quote.request'),
    timeout: 10_000,
    status: 201,
  },
  {
    operation: 'submitBooking',
    run: (context) => submitBooking(fixture('booking-submit.request'), KEY, context),
    method: 'POST',
    path: '/bookings',
    headers: { 'idempotency-key': KEY },
    body: fixture('booking-submit.request'),
    timeout: 20_000,
    status: 201,
  },
  {
    operation: 'reconcileBooking',
    run: (context) => reconcileBooking(KEY, context),
    method: 'GET',
    path: '/bookings/reconcile',
    query: { idempotencyKey: KEY },
    timeout: 10_000,
    status: 200,
  },
  {
    operation: 'getBookingStatus',
    run: (context) => getBookingStatus(KEY, context),
    method: 'GET',
    path: '/bookings/status',
    headers: { 'idempotency-key': KEY },
    timeout: 10_000,
    status: 200,
  },
  {
    operation: 'requestManageLink',
    run: (context) => requestManageLink(fixture('manage-lookup.request'), context),
    method: 'POST',
    path: '/manage-booking/lookup',
    body: fixture('manage-lookup.request'),
    timeout: 10_000,
    status: 202,
  },
  {
    operation: 'sendContactInquiry',
    run: (context) => sendContactInquiry(fixture('contact-inquiry.request'), context),
    method: 'POST',
    path: '/contact-inquiries',
    body: fixture('contact-inquiry.request'),
    timeout: 10_000,
    status: 202,
  },
  {
    operation: 'exchangeManageToken',
    run: (context) => exchangeManageToken(fixture('manage-exchange.request').token, context),
    method: 'POST',
    path: '/manage-booking/exchange',
    body: fixture('manage-exchange.request'),
    timeout: 10_000,
    status: 200,
  },
  {
    operation: 'getManageBooking',
    run: (context) => getManageBooking(SESSION, context),
    method: 'GET',
    path: '/manage-booking/detail',
    headers: { 'x-manage-session': SESSION },
    timeout: 10_000,
    status: 200,
  },
  {
    operation: 'cancelManageBooking',
    run: (context) => cancelManageBooking(SESSION, KEY, context),
    method: 'POST',
    path: '/manage-booking/cancel',
    headers: { 'x-manage-session': SESSION, 'idempotency-key': KEY },
    timeout: 20_000,
    status: 200,
  },
]

/** Header do runtime HTTP tự thêm, không phải do adapter đặt. */
const RUNTIME_HEADERS = [
  'host',
  'connection',
  'content-length',
  'user-agent',
  'accept-encoding',
  'accept-language',
  'sec-fetch-mode',
  'cache-control',
  'pragma',
]

let mock: MockPms
let logs: CapturedLog[]

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  vi.restoreAllMocks()
  logs = captureLogs()
  mock.reset()
  pointWebsiteAt(mock.origin)
})

afterAll(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await mock.close()
})

describe('kiểm kê operation', () => {
  it('đúng 18 operation, bằng kiểm kê của hợp đồng', () => {
    expect(Object.keys(OPERATIONS)).toHaveLength(18)
    expect(INVENTORY.map((item) => item.operation).sort()).toEqual(Object.keys(OPERATIONS).sort())
  })

  it('timeout theo PO-3 và thiết kế M0', () => {
    expect(TIMEOUT_MS).toEqual({
      publishedRead: 5_000,
      availabilityAndQuote: 10_000,
      bookingMutation: 20_000,
      preview: 10_000,
      image: 15_000,
      reconcile: 10_000,
      manageBooking: 10_000,
      contactInquiry: 10_000,
    })
  })

  it.each(INVENTORY.map((item) => [item.operation, item]))(
    'TP-F2-06: %s gửi đúng một request với đúng method, đường dẫn, header, body, timeout',
    async (_, expected) => {
      const timeouts = shortenTimeouts(5_000)
      const fetchSpy = vi.spyOn(globalThis, 'fetch')
      await expected.run()

      expect(mock.requests).toHaveLength(1)
      const [request] = mock.requests
      expect(request.operation).toBe(expected.operation)
      expect(request.method).toBe(expected.method)
      expect(request.path).toBe(`${API}${expected.path}`)
      expect(request.query).toEqual(expected.query ?? {})
      expect(timeouts).toEqual([expected.timeout])
      expect(OPERATIONS[expected.operation].successStatus).toBe(expected.status)

      const sent = Object.fromEntries(
        Object.entries(request.headers).filter(([name]) => !RUNTIME_HEADERS.includes(name)),
      )
      expect(sent).toEqual({
        'x-pms-service-key': TEST_SERVICE_KEY,
        'x-request-id': expect.stringMatching(/^[A-Za-z0-9._~-]{1,64}$/),
        accept: expected.accept ?? 'application/json',
        ...(expected.body === undefined ? {} : { 'content-type': 'application/json' }),
        ...expected.headers,
      })
      if (expected.body === undefined) expect(request.body).toBe('')
      else expect(JSON.parse(request.body)).toEqual(expected.body)

      expect(fetchSpy.mock.calls[0]?.[1]).toMatchObject({ redirect: 'error', cache: 'no-store' })

      // Đúng một bản ghi log thành công cho mỗi lời gọi, không URL, header hay thân.
      expect(logs).toHaveLength(1)
      const record = JSON.parse(logs[0].text)
      expect(Object.keys(record).sort()).toEqual(
        ['durationMs', 'event', 'operation', 'outcome', 'requestId', 'status'].sort(),
      )
      expect(record).toMatchObject({
        operation: expected.operation,
        outcome: 'success',
        status: expected.status,
      })
    },
  )

  it.each(INVENTORY.map((item) => [item.operation, item]))(
    'clientIp tin cậy: %s chuyển đúng X-Forwarded-For',
    async (_, expected) => {
      await expected.run({ clientIp: '203.0.113.7' })
      expect(mock.requests[0].headers['x-forwarded-for']).toBe('203.0.113.7')
    },
  )

  it.each(INVENTORY.map((item) => [item.operation, item]))(
    'khóa dịch vụ sai: %s báo lỗi cấu hình ở mức error',
    async (_, expected) => {
      pointWebsiteAt(mock.origin, `${TEST_SERVICE_KEY}-wrong`)
      await expected.run()
      const record = logs.at(-1)
      // Đối soát cũng nhận 401: kết quả của adapter vẫn là `unknown`, log vẫn nêu mã.
      expect(record?.level).toBe('error')
      expect(record?.text).toContain('pms-error:UNAUTHENTICATED')
      expect(record?.text).not.toContain(TEST_SERVICE_KEY)
    },
  )
})

describe('địa chỉ khách', () => {
  it.each(['2001:db8::7', '::ffff:203.0.113.7'])('chấp nhận IPv6 %s', async (clientIp) => {
    await getSiteConfig('vi', { clientIp })
    expect(mock.requests[0].headers['x-forwarded-for']).toBe(clientIp)
  })

  it.each([
    '203.0.113.7, 10.0.0.1',
    '203.0.113.7:443',
    'client.example.invalid',
    'unknown',
    'fe80::1%en0',
    ' 203.0.113.7',
    '203.0.113.7\r\nX-Injected: 1',
    '',
  ])('không chuyển tiếp %j: invalid-request, không gửi', async (clientIp) => {
    const result = await searchAvailability(fixture('availability-search.request'), { clientIp })
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'invalid-request', fields: ['clientIp'] },
    })
    expect(mock.requests).toHaveLength(0)
  })

  it('không có clientIp thì không bịa header', async () => {
    await getSiteConfig('vi', {})
    expect(mock.requests[0].headers).not.toHaveProperty('x-forwarded-for')
  })
})

describe('tham số sai bị chặn trước khi gửi (TP-F2-09)', () => {
  it.each(['..', '.', 'a/b', 'Deluxe', 'a%2Fb', 'a?x=1', ''])('slug %j', async (slug) => {
    expect(await getRoomType(slug, 'vi')).toMatchObject({
      failure: { kind: 'invalid-request', fields: ['slug'] },
    })
    expect(await getRoomTypeImage({ slug, imageId: IMAGE_ID, variant: 'card' })).toMatchObject({
      failure: { kind: 'invalid-request', fields: ['slug'] },
    })
    expect(mock.requests).toHaveLength(0)
  })

  it('imageId và variant sai', async () => {
    const result = await getRoomTypeImage({
      slug: 'deluxe-room',
      imageId: '../secret',
      // Biến thể lạ đến từ URL của route FE-05: kiểm lúc chạy.
      variant: JSON.parse('"original"'),
    })
    expect(result).toMatchObject({
      failure: { kind: 'invalid-request', fields: ['imageId', 'variant'] },
    })
    expect(mock.requests).toHaveLength(0)
  })

  it.each([
    ['getManageBooking', () => getManageBooking('bad session\n'), ['manageSession']],
    ['getManageBooking rỗng', () => getManageBooking(''), ['manageSession']],
    ['getWebsiteContentPreview', () => getWebsiteContentPreview('a\r\nb', 'vi'), ['previewToken']],
    [
      'getRoomTypeImage ifNoneMatch',
      () =>
        getRoomTypeImage({
          slug: 'deluxe-room',
          imageId: IMAGE_ID,
          variant: 'card',
          ifNoneMatch: '"a"\r\nx: 1',
        }),
      ['ifNoneMatch'],
    ],
    ['exchangeManageToken ngắn', () => exchangeManageToken('short'), ['/token']],
  ])('header hoặc body sai: %s', async (_, run, fields) => {
    expect(await run()).toEqual({ ok: false, failure: { kind: 'invalid-request', fields } })
    expect(mock.requests).toHaveLength(0)
    expect(logs.at(-1)?.text).toContain('invalid-request')
  })

  it('giá trị không tuần tự hóa được thành JSON ⇒ invalid-request, không ném lỗi', async () => {
    const circular = fixture('quote.request')
    circular.self = circular
    expect(await createQuote(circular)).toEqual({
      ok: false,
      failure: { kind: 'invalid-request', fields: ['/'] },
    })
    expect(mock.requests).toHaveLength(0)
  })

  it('body gửi đi đúng là bản đã kiểm: trường undefined không được gửi', async () => {
    const request = fixture('booking-submit.request')
    request.guest.notes = undefined
    await submitBooking(request, KEY)
    expect(JSON.parse(mock.requests[0].body).guest).not.toHaveProperty('notes')
  })
})

describe('mã theo dõi', () => {
  it('dùng X-Request-Id PMS trả khi an toàn', async () => {
    mock.enqueue('searchAvailability', {
      kind: 'raw',
      headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'pms-request-42' },
      body: JSON.stringify(fixture('availability-search.ok')),
    })
    expect(await searchAvailability(fixture('availability-search.request'))).toMatchObject({
      ok: true,
      meta: { requestId: 'pms-request-42' },
    })
  })

  it('bỏ giá trị lạ từ upstream, không đưa vào log', async () => {
    mock.enqueue('searchAvailability', {
      kind: 'raw',
      headers: { 'Content-Type': 'application/json', 'X-Request-Id': 'SENTINEL injected "x"' },
      body: JSON.stringify(fixture('availability-search.ok')),
    })
    const result = await searchAvailability(fixture('availability-search.request'))
    expect(result.ok && result.meta.requestId).toMatch(/^[0-9a-f-]{36}$/)
    expect(logs.at(-1)?.text).not.toContain('SENTINEL')
  })
})
