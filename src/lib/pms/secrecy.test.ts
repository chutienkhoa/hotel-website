// @vitest-environment node
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { fixture } from '../../../e2e/support/pms-contract'
import { disableContentCacheForTests } from './etag-store'
import {
  captureLogs,
  closedOrigin,
  pointWebsiteAt,
  shortenTimeouts,
  startMockWebsiteTarget,
  TEST_SERVICE_KEY,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import {
  MOCK_PREVIEW_TOKEN,
  type MockPms,
  type MockRequest,
  type MockScenario,
} from '../../../e2e/support/mock-pms/server.mjs'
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
} from './index'

// TP-F2-70, 71: chạy mọi operation (thành công và mọi kiểu lỗi) với giá trị đánh dấu; không giá trị nào
// được xuất hiện trong log, trong lỗi trả về, hay ở URL (trừ khóa idempotency ở query đối soát).

const MARKERS = {
  serviceKey: TEST_SERVICE_KEY,
  idempotencyKey: 'SENTINEL-IDEMPOTENCY-KEY-0001',
  session: 'SENTINEL-MANAGE-SESSION-000001',
  linkToken: 'SENTINEL-MANAGE-LINK-TOKEN-0001',
  previewToken: MOCK_PREVIEW_TOKEN,
  fullName: 'SENTINEL Guest Name',
  email: 'sentinel.guest@pii.invalid',
  phone: '+84900SENTINEL',
  notes: 'SENTINEL private note',
  responseBody: 'SENTINEL-UPSTREAM-BODY',
}

function booking() {
  const request = fixture('booking-submit.request')
  request.guest = {
    fullName: MARKERS.fullName,
    email: MARKERS.email,
    phone: MARKERS.phone,
    notes: MARKERS.notes,
  }
  return request
}

const OPERATIONS: [string, () => Promise<unknown>][] = [
  ['getSiteConfig', () => getSiteConfig('vi')],
  ['getWebsiteContent', () => getWebsiteContent('vi')],
  ['getWebsiteContentPreview', () => getWebsiteContentPreview(MARKERS.previewToken, 'vi')],
  ['listRoomTypes', () => listRoomTypes('vi')],
  ['getRoomType', () => getRoomType('deluxe-room', 'vi')],
  [
    'getRoomTypeImage',
    async () => {
      const result = await getRoomTypeImage({
        slug: 'deluxe-room',
        imageId: '6b1f0f8e-3c1a-4b57-9d2a-1f6a0c2b9e11',
        variant: 'card',
      })
      if (result.ok && result.data.status === 200) await result.data.body.cancel()
      return result.ok ? 'ok' : result
    },
  ],
  [
    'getGalleryImage',
    async () => {
      const result = await getGalleryImage({
        imageId: '6b1f0f8e-3c1a-4b57-9d2a-1f6a0c2b9e11',
        variant: 'card',
      })
      if (result.ok && result.data.status === 200) await result.data.body.cancel()
      return result.ok ? 'ok' : result
    },
  ],
  ['searchAvailability', () => searchAvailability(fixture('availability-search.request'))],
  ['createQuote', () => createQuote(fixture('quote.request'))],
  ['submitBooking', () => submitBooking(booking(), MARKERS.idempotencyKey)],
  ['reconcileBooking', () => reconcileBooking(MARKERS.idempotencyKey)],
  ['getBookingStatus', () => getBookingStatus(MARKERS.idempotencyKey)],
  ['requestManageLink', () => requestManageLink({ reference: '7K3M9Q2XDA', email: MARKERS.email })],
  ['exchangeManageToken', () => exchangeManageToken(MARKERS.linkToken)],
  ['getManageBooking', () => getManageBooking(MARKERS.session)],
  ['cancelManageBooking', () => cancelManageBooking(MARKERS.session, MARKERS.idempotencyKey)],
  [
    'sendContactInquiry',
    () =>
      sendContactInquiry({
        submissionId: '3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c11',
        locale: 'vi',
        fullName: MARKERS.fullName,
        email: MARKERS.email,
        subject: 'OTHER',
        message: MARKERS.notes,
      }),
  ],
]

const SCENARIOS: [string, MockScenario | undefined][] = [
  ['thành công', undefined],
  ['lỗi PMS', { kind: 'fixture', fixture: 'error.internal-error' }],
  [
    'thân sai chứa dữ liệu',
    {
      kind: 'raw',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ leak: MARKERS.responseBody }),
    },
  ],
  [
    'JSON hỏng',
    {
      kind: 'raw',
      headers: { 'Content-Type': 'application/json' },
      body: `{"${MARKERS.responseBody}`,
    },
  ],
  ['đứt kết nối', { kind: 'disconnect' }],
  ['redirect', { kind: 'redirect', location: `http://127.0.0.1:9/${MARKERS.responseBody}` }],
  ['timeout', { kind: 'delay', ms: 100 }],
]

let mock: MockPms
let logs: CapturedLog[] = []
const outputs: string[] = []
const sent: MockRequest[] = []

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
  // Mỗi kịch bản phải tới PMS: bộ nhớ nội dung được kiểm ở `content-cache.test.ts`.
  disableContentCacheForTests()
  logs = captureLogs()
  shortenTimeouts(60)
  for (const [, scenario] of SCENARIOS) {
    for (const [operation, run] of OPERATIONS) {
      mock.reset()
      if (scenario) mock.enqueue(operation, scenario)
      const result = JSON.stringify(await run()) ?? ''
      // Dữ liệu thành công được phép chứa phiên (exchange); chỉ xét kết quả lỗi.
      if (scenario) outputs.push(result)
      sent.push(...mock.requests)
    }
  }
  // Đầu vào sai chứa giá trị nhạy cảm, và PMS không kết nối được.
  mock.reset()
  const invalid = booking()
  invalid.guest.email = MARKERS.fullName
  outputs.push(JSON.stringify(await submitBooking(invalid, MARKERS.idempotencyKey)))
  outputs.push(JSON.stringify(await getManageBooking(`${MARKERS.session}\n`)))
  outputs.push(JSON.stringify(await submitBooking(booking(), `${MARKERS.idempotencyKey} x`)))
  pointWebsiteAt(await closedOrigin())
  disableContentCacheForTests()
  for (const [, run] of OPERATIONS) outputs.push(JSON.stringify(await run()))
}, 60_000)

afterAll(async () => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  await mock.close()
})

describe('TP-F2-70: log và lỗi', () => {
  const values = Object.entries(MARKERS)

  it('đã chạy đủ 17 operation qua mọi kịch bản và có log cho từng lời gọi', () => {
    expect(OPERATIONS).toHaveLength(17)
    expect(sent.length).toBeGreaterThanOrEqual(OPERATIONS.length * (SCENARIOS.length - 1))
    expect(logs.length).toBeGreaterThanOrEqual(OPERATIONS.length * (SCENARIOS.length + 1))
  })

  it.each(values)('log không chứa %s', (_, value) => {
    for (const line of logs) expect(line.text).not.toContain(value)
  })

  it.each(values)('kết quả lỗi không chứa %s', (_, value) => {
    for (const output of outputs) expect(output).not.toContain(value)
  })

  it('log không chứa URL, đường dẫn API hay tên header bí mật', () => {
    for (const line of logs) {
      expect(line.text).not.toMatch(/https?:|\/api\/public|127\.0\.0\.1|X-PMS|Idempotency/i)
    }
  })
})

describe('TP-F2-71: URL', () => {
  it('khóa dịch vụ, phiên, token, PII không bao giờ ở URL', () => {
    for (const request of sent) {
      for (const [name, value] of Object.entries(MARKERS)) {
        if (name === 'idempotencyKey' && request.operation === 'reconcileBooking') continue
        expect(decodeURIComponent(request.url), `${request.operation} ${name}`).not.toContain(value)
      }
    }
  })

  it('khóa idempotency chỉ ở query của đối soát, đúng hợp đồng', () => {
    const withKey = sent.filter((item) => item.url.includes(MARKERS.idempotencyKey))
    expect(withKey.length).toBeGreaterThan(0)
    expect(new Set(withKey.map((item) => item.operation))).toEqual(new Set(['reconcileBooking']))
  })

  it('khóa dịch vụ chỉ đi trong header của nó', () => {
    for (const request of sent) {
      const others = Object.entries(request.headers).filter(
        ([name]) => name !== 'x-pms-service-key',
      )
      expect(JSON.stringify([others, request.body, request.url])).not.toContain(TEST_SERVICE_KEY)
    }
  })
})
