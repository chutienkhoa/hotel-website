// Mock server của Public API v1, dựng từ fixture canonical (FE-02, T10a). Chỉ dùng cho dev, test, E2E;
// nằm ngoài `src/` nên không vào bản build. Kết quả mock KHÔNG chứng minh hành vi ghi của PMS thật.
//
// Chạy độc lập:  MOCK_PMS_SERVICE_KEY=<khóa> pnpm mock:pms      (cổng MOCK_PMS_PORT, mặc định 3999)
// rồi đặt PMS_ORIGIN=http://127.0.0.1:3999 và PMS_PUBLIC_SERVICE_KEY=<cùng khóa> cho website.
// Thêm MOCK_PMS_DEMO=1 để các operation đọc trả dữ liệu trình diễn theo M01 (demo-data.mjs).
//
// Điều khiển kịch bản (không thêm header ngoài hợp đồng vào lời gọi của adapter):
//   POST /__mock/scenarios  { "operation": "submitBooking", "scenario": { "kind": "fixture", "fixture": "error.sold-out" }, "times": 1 }
//   GET  /__mock/requests   request đã nhận
//   POST /__mock/reset
import { createHash, randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { Ajv2020 } from 'ajv/dist/2020.js'
import { demoAvailability, demoBody, demoGalleryImage, demoImage, demoQuote } from './demo-data.mjs'

const CONTRACT_DIR = resolve(
  import.meta.dirname,
  '../../../docs/development/contracts/public-api-v1',
)
const SCHEMA_BASE = 'https://schemas.hotel.invalid/pms/public/v1/'
const BASE_PATH = '/api/public/v1'
const MAX_BODY_BYTES = 65_536
const INCLUDES = [
  'gallery',
  'about',
  'gallery,about',
  'location',
  'gallery,about,location',
  'contact',
]
export const MOCK_PREVIEW_TOKEN = 'mock-preview-token-0000000000'
/** Byte tối thiểu có chữ ký RIFF/WEBP; không phải ảnh hiển thị được. */
export const MOCK_IMAGE_BYTES = Buffer.from(
  '524946461a000000574542505650384c0d0000002f00000000',
  'hex',
)

const ROUTES = [
  { operation: 'getSiteConfig', method: 'GET', path: /^\/site-config$/ },
  { operation: 'getLocalizationReadiness', method: 'GET', path: /^\/localization-readiness$/ },
  { operation: 'getWebsiteContentPreview', method: 'GET', path: /^\/website-content\/preview$/ },
  { operation: 'getWebsiteContent', method: 'GET', path: /^\/website-content$/ },
  {
    operation: 'getRoomTypeImage',
    method: 'GET',
    path: /^\/room-types\/([^/]+)\/images\/([^/]+)$/,
  },
  { operation: 'getGalleryImage', method: 'GET', path: /^\/gallery\/images\/([^/]+)$/ },
  { operation: 'getRoomType', method: 'GET', path: /^\/room-types\/([^/]+)$/ },
  { operation: 'listRoomTypes', method: 'GET', path: /^\/room-types$/ },
  { operation: 'searchAvailability', method: 'POST', path: /^\/availability\/search$/ },
  { operation: 'createQuote', method: 'POST', path: /^\/quotes$/ },
  { operation: 'reconcileBooking', method: 'GET', path: /^\/bookings\/reconcile$/ },
  { operation: 'getBookingStatus', method: 'GET', path: /^\/bookings\/status$/ },
  { operation: 'submitBooking', method: 'POST', path: /^\/bookings$/ },
  { operation: 'requestManageLink', method: 'POST', path: /^\/manage-booking\/lookup$/ },
  { operation: 'exchangeManageToken', method: 'POST', path: /^\/manage-booking\/exchange$/ },
  { operation: 'getManageBooking', method: 'GET', path: /^\/manage-booking\/detail$/ },
  { operation: 'cancelManageBooking', method: 'POST', path: /^\/manage-booking\/cancel$/ },
  { operation: 'sendContactInquiry', method: 'POST', path: /^\/contact-inquiries$/ },
]

const REQUEST_SCHEMAS = {
  searchAvailability: 'availability-search-request',
  createQuote: 'quote-request',
  submitBooking: 'booking-submit-request',
  requestManageLink: 'manage-lookup-request',
  exchangeManageToken: 'manage-exchange-request',
  sendContactInquiry: 'contact-inquiry-request',
}

const DEFAULT_FIXTURES = {
  getLocalizationReadiness: 'localization-readiness.ok',
  getSiteConfig: 'site-config.ok',
  getWebsiteContent: 'website-content.ok',
  getWebsiteContentPreview: 'website-content.preview',
  listRoomTypes: 'room-types.ok',
  getRoomType: 'room-type-detail.ok',
  searchAvailability: 'availability-search.ok',
  createQuote: 'quote.ok',
  requestManageLink: 'manage-lookup.accepted',
  exchangeManageToken: 'manage-exchange.ok',
  getManageBooking: 'manage-detail.cancellable',
  cancelManageBooking: 'manage-cancel.ok',
  sendContactInquiry: 'contact-inquiry.accepted',
}

/** Fixture mặc định của các đọc nội dung khi website hỏi theo ngôn ngữ (`?locale=`, UI-02). */
const LOCALIZED_FIXTURES = {
  getSiteConfig: (locale) => `site-config.localized-${locale}`,
  getWebsiteContent: (locale) => `website-content.localized-${locale}`,
  getWebsiteContentPreview: () => 'website-content.localized-preview',
  listRoomTypes: (locale) => `room-types.localized-${locale}`,
  getRoomType: (locale) => `room-type-detail.localized-${locale}`,
}

const APP_LOCALES = ['vi', 'en', 'ja', 'zh-CN', 'ko']
/** Khóa chữ trình bày được "dịch" ở hợp đồng v2 của mock (không gồm tên khách sạn và văn bản pháp lý). */
const TRANSLATED_KEYS = new Set([
  'tagline',
  'aboutText',
  'heroTitle',
  'heroEyebrow',
  'heroSlogan',
  'heroCtaLabel',
  'receptionHours',
  'name',
  'description',
  'detailDescription',
  'bedType',
  'view',
  'altText',
  'title',
  'body',
  'origin',
  'highlights',
  'commitments',
])

function translate(value, locale, key) {
  if (typeof value === 'string') {
    return TRANSLATED_KEYS.has(key) && value.trim() !== '' ? `[${locale}] ${value}` : value
  }
  if (Array.isArray(value)) return value.map((item) => translate(item, locale, key))
  if (value === null || typeof value !== 'object') return value
  return Object.fromEntries(
    Object.entries(value).map(([name, item]) => [name, translate(item, locale, name)]),
  )
}

/**
 * Hợp đồng v2 của mock (`localizationVersion=2`), dựng từ thân theo ngôn ngữ của hợp đồng cũ: locale khác `vi`, `en`
 * lấy thân `en` rồi gắn tiền tố `[locale]` vào chữ trình bày. Không có bản dịch pháp lý nào được duyệt: mọi văn bản
 * pháp lý là bản `vi`.
 */
function versionTwo(operation, content, original, locale) {
  const parsed = JSON.parse(content)
  const body = ['vi', 'en'].includes(locale) ? parsed : translate(parsed, locale)
  const vietnamese = JSON.parse(original)
  const fieldLocales = Object.fromEntries(
    (parsed.localization.fallbackFields ?? []).map((field) => [field, 'vi']),
  )
  if (operation === 'getSiteConfig' && body.cancellationPolicy) {
    body.hotelName = parsed.hotelName
    body.cancellationPolicy = { ...vietnamese.cancellationPolicy, textLocale: 'vi' }
    fieldLocales['cancellationPolicy.text'] = 'vi'
  }
  if (operation === 'getWebsiteContent') {
    for (const field of ['privacyText', 'termsText']) {
      body.content[field] = vietnamese.content[field]
      if (vietnamese.content[field]?.trim()) {
        body.content[`${field}Locale`] = 'vi'
        fieldLocales[field] = 'vi'
      }
    }
  }
  body.localization = { locale, fallbackFields: Object.keys(fieldLocales), fieldLocales }
  return JSON.stringify(body)
}

/**
 * Văn bản pháp lý của giao dịch ở hợp đồng v2: mock coi `ko` đã có bản dịch được duyệt (chữ mang tiền tố `[ko]`),
 * mọi locale khác nhận bản `vi`.
 */
function servedLegal(text, locale) {
  if (!text?.trim()) return { text, textLocale: null }
  return locale === 'ko' ? { text: `[ko] ${text}`, textLocale: 'ko' } : { text, textLocale: 'vi' }
}

function quoteVersionTwo(content, locale) {
  const { quote } = JSON.parse(content)
  Object.assign(quote.cancellationPolicy, servedLegal(quote.cancellationPolicy.text, locale))
  Object.assign(quote.deposit, servedLegal(quote.deposit.text, locale))
  if (quote.deposit.textLocale === null) delete quote.deposit.textLocale
  const document = { textLocale: locale === 'ko' ? 'ko' : 'vi' }
  quote.documents = { contentVersion: 1, terms: document, privacy: document }
  return JSON.stringify({ quote })
}

function detailVersionTwo(content, locale) {
  const parsed = JSON.parse(content)
  const { cancellation } = parsed.booking
  const served = servedLegal(cancellation.policyText, locale)
  cancellation.policyText = served.text
  cancellation.policyTextLocale = served.textLocale
  return JSON.stringify(parsed)
}

/** Từ chối xác định mà PMS lưu cùng khóa (10 mã của submit, 3 mã của cancel). */
const STORED_REFUSALS = [
  'QUOTE_INVALID',
  'QUOTE_EXPIRED',
  'MODE_CHANGED',
  'POLICY_CHANGED',
  'DEPOSIT_POLICY_CHANGED',
  'PRICE_CHANGED',
  'SOLD_OUT',
  'CAPACITY_EXCEEDED',
  'ROOM_TYPE_NOT_PUBLISHED',
  'STAY_RULE_VIOLATION',
  'RESERVATION_NOT_CANCELLABLE',
  'CANCELLATION_WINDOW_PASSED',
  'CANCELLATION_NOT_AVAILABLE',
]
const CONDITIONAL = [
  'getSiteConfig',
  'getWebsiteContent',
  'listRoomTypes',
  'getRoomType',
  'getLocalizationReadiness',
]
const NOINDEX_PREFIXES = ['/website-content/preview', '/manage-booking', '/contact-inquiries']

function readJson(...segments) {
  return JSON.parse(readFileSync(join(CONTRACT_DIR, ...segments), 'utf8'))
}

function loadContract() {
  const manifest = readJson('fixtures', 'manifest.json')
  const rows = new Map()
  const replayHeaders = new Map()
  for (const row of manifest) {
    const name = row.fixture.replace(/^fixtures\//, '').replace(/\.json$/, '')
    if (row.scenario === 'REPLAY') replayHeaders.set(name, row.responseHeaders)
    else rows.set(name, { status: row.httpStatus, file: row.fixture })
  }
  const negative = new Map(
    readJson('negative', 'negative-controls.json').map((item) => [item.id, item]),
  )
  const ajv = new Ajv2020({ strict: true, strictTypes: false, strictRequired: false })
  const schemaNames = new Set(manifest.map((row) => row.schema))
  schemaNames.add('schemas/common.schema.json')
  for (const name of schemaNames) ajv.addSchema(readJson(name))
  return { rows, replayHeaders, negative, ajv }
}

function etagOf(body) {
  return `"${createHash('sha256').update(body).digest('hex')}"`
}

export async function startMockPms({ serviceKey, port = 0, demo = false } = {}) {
  if (!serviceKey) throw new Error('Mock PMS cần serviceKey')
  const contract = loadContract()
  const requests = []
  let queued = new Map()
  let idempotency = new Map()
  let inquiries = new Map()
  let demoMode = demo
  // Dữ liệu trình diễn mặc định đóng đặt phòng (Q4-07); ca thử đặt phòng mở rõ ràng.
  let bookingOpen = false
  const openTimers = new Set()

  function reset() {
    requests.length = 0
    queued = new Map()
    idempotency = new Map()
    inquiries = new Map()
    demoMode = demo
    bookingOpen = false
  }

  /** Áp kịch bản cho `times` request kế tiếp của một operation. */
  function enqueue(operation, scenario, times = 1) {
    if (!ROUTES.some((route) => route.operation === operation)) {
      throw new Error(`Operation lạ: ${operation}`)
    }
    const list = queued.get(operation) ?? []
    for (let index = 0; index < times; index += 1) list.push(scenario)
    queued.set(operation, list)
  }

  function fixture(name) {
    const row = contract.rows.get(name)
    if (!row) throw new Error(`Fixture không có trong manifest: ${name}`)
    return { status: row.status, body: readFileSync(join(CONTRACT_DIR, row.file), 'utf8') }
  }

  /** Fixture theo ngôn ngữ kèm các phần được xin: mỗi phần lấy từ fixture riêng của nó. */
  function included(name, include) {
    const parts = include.map((part) => [part, JSON.parse(fixture(`${name}.${part}`).body)])
    const [, first] = parts[0]
    const body = Object.fromEntries(parts.map(([part, value]) => [part, value[part]]))
    // `fallbackFields` của mọi phần đi cùng một phản hồi.
    const fallbackFields = [
      ...new Set(parts.flatMap(([, value]) => value.localization.fallbackFields)),
    ]
    return {
      status: 200,
      body: JSON.stringify({
        ...first,
        ...body,
        localization: { ...first.localization, fallbackFields },
      }),
    }
  }

  function send(response, status, body, headers = {}) {
    const all = {
      'Cache-Control': 'no-store',
      'X-Request-Id': response.mockRequestId,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    }
    response.writeHead(status, all)
    response.end(body)
  }

  function sendFixture(response, name, headers = {}) {
    const { status, body } = fixture(name)
    const retry =
      name === 'error.rate-limited' || name === 'error.request-in-progress'
        ? { 'Retry-After': '2' }
        : {}
    send(response, status, body, { ...retry, ...headers })
  }

  /**
   * `GET /bookings/status` (PMS-WEB-04) khi không có kịch bản: dựng "hiện tại" từ phản hồi submit đã lưu cùng khóa,
   * như một PMS chưa ai đụng tới đặt phòng. Muốn trạng thái khác thì xếp kịch bản `current`.
   */
  function submittedBooking(key) {
    const stored = idempotency.get(`submitBooking:${key}`)
    if (!stored) return undefined
    const original = fixture(stored.name)
    return original.status < 300 ? JSON.parse(original.body) : undefined
  }

  function currentDeposit(submitted) {
    const { deposit } = submitted
    if (deposit === undefined) return { state: 'NO_TERMS' }
    if (!deposit.required) return { state: 'ZERO_DEPOSIT' }
    return {
      state: deposit.state,
      total: submitted.totalAmount,
      required: deposit.requiredAmount,
      received: '0',
      outstanding: deposit.requiredAmount,
      depositDeadlineAt: deposit.depositDeadlineAt,
      graceEndsAt: deposit.graceEndsAt,
      timeZone: deposit.timeZone,
      instruction: {
        transferReference: deposit.transferReference,
        recipient: deposit.recipient,
      },
      cancellation: null,
    }
  }

  /** `name`: fixture trạng thái cần trả, giữ mã đặt phòng của lần gửi. */
  function sendCurrent(context, name) {
    const { request, response } = context
    const key = request.headers['idempotency-key']
    if (key === undefined) return sendFixture(response, 'error.booking-status.missing-key')
    if (!/^[A-Za-z0-9._~-]{16,64}$/.test(key)) {
      return sendFixture(response, 'error.booking-status.malformed-key')
    }
    const submitted = submittedBooking(key)
    if (!submitted) return sendFixture(response, 'booking-status.not-available')
    let body
    if (name !== undefined) {
      body = JSON.parse(fixture(name).body)
      if (body.booking) body.booking.reservationReference = submitted.reservationReference
    } else if (submitted.outcome === 'PENDING_APPROVAL') {
      body = JSON.parse(fixture('booking-status.pending-approval').body)
      body.booking.reservationReference = submitted.reservationReference
    } else {
      body = {
        state: 'AVAILABLE',
        booking: {
          reservationReference: submitted.reservationReference,
          status: 'CONFIRMED',
          totalAmount: submitted.totalAmount,
          currency: submitted.currency,
          deposit: currentDeposit(submitted),
        },
      }
    }
    return send(response, 200, JSON.stringify(body))
  }

  /** Trả `true` khi kịch bản đã tự trả lời (hoặc cố ý phá kết nối). */
  function runScenario(scenario, context) {
    const { response, request } = context
    switch (scenario.kind) {
      case 'fixture':
        sendFixture(response, scenario.fixture, scenario.headers)
        return true
      case 'negative': {
        const item = contract.negative.get(scenario.id)
        if (!item) throw new Error(`Negative control lạ: ${scenario.id}`)
        send(response, scenario.status ?? 200, JSON.stringify(item.payload), scenario.headers)
        return true
      }
      case 'raw':
        response.writeHead(scenario.status ?? 200, {
          'X-Request-Id': response.mockRequestId,
          ...scenario.headers,
        })
        response.end(
          scenario.bodyBase64 === undefined
            ? scenario.body
            : Buffer.from(scenario.bodyBase64, 'base64'),
        )
        return true
      case 'disconnect':
        request.socket.destroy()
        return true
      case 'current':
        sendCurrent(context, scenario.fixture)
        return true
      case 'truncate':
        response.writeHead(scenario.status ?? 200, {
          'Content-Type': scenario.contentType ?? 'application/json',
          'Content-Length': '4096',
        })
        response.write('{"partial":')
        setImmediate(() => response.socket?.destroy())
        return true
      case 'delay': {
        const timer = setTimeout(() => {
          openTimers.delete(timer)
          context.respondNormally()
        }, scenario.ms)
        openTimers.add(timer)
        return true
      }
      case 'stall-body': {
        response.writeHead(scenario.status ?? 200, {
          'Content-Type': scenario.contentType ?? 'application/json',
        })
        response.write('{')
        const timer = setTimeout(() => {
          openTimers.delete(timer)
          response.end('}')
        }, scenario.ms)
        openTimers.add(timer)
        return true
      }
      case 'redirect':
        response.writeHead(scenario.status ?? 302, { Location: scenario.location })
        response.end()
        return true
      default:
        throw new Error(`Kịch bản lạ: ${scenario.kind}`)
    }
  }

  function answerIdempotent(context, defaultName) {
    const { operation, request, response, body, scenario } = context
    const key = request.headers['idempotency-key']
    if (typeof key !== 'string' || !/^[A-Za-z0-9._~-]{16,64}$/.test(key)) {
      return sendFixture(response, 'error.invalid-input')
    }
    const slot = `${operation}:${key}`
    const fingerprint = createHash('sha256')
      .update(operation === 'cancelManageBooking' ? request.headers['x-manage-session'] : body)
      .digest('hex')
    // `lost-response`: PMS xử lý và lưu như thường, rồi mất kết nối trước khi trả lời.
    const lost = scenario?.kind === 'lost-response'
    const reply = (name, headers) =>
      lost ? request.socket.destroy() : sendFixture(response, name, headers)
    const stored = idempotency.get(slot)
    if (stored) {
      if (stored.fingerprint !== fingerprint) {
        return reply('error.idempotency-key-reused')
      }
      const replay = contract.replayHeaders.get(stored.name) ?? { 'Idempotency-Replayed': 'true' }
      return reply(stored.name, replay)
    }
    const name = scenario?.fixture ?? defaultName
    const answer = fixture(name)
    // Như PMS: kết quả cuối (thành công hoặc từ chối xác định) được lưu; lỗi hạ tầng thì không.
    const final =
      answer.status < 300 || STORED_REFUSALS.includes(JSON.parse(answer.body).error.code)
    if (final) idempotency.set(slot, { fingerprint, name })
    return reply(name, scenario?.headers)
  }

  function answer(context) {
    const { operation, request, response, url, body } = context

    if (operation === 'submitBooking') {
      const mode = JSON.parse(body).bookingMode
      return answerIdempotent(
        context,
        mode === 'REQUEST'
          ? 'booking-submit.pending-approval'
          : 'booking-submit.confirmed.deposit-none',
      )
    }
    if (operation === 'cancelManageBooking') {
      if (!request.headers['x-manage-session']) {
        return sendFixture(response, 'error.manage-token-invalid')
      }
      return answerIdempotent(context, 'manage-cancel.ok')
    }
    // Như PMS: cùng `submissionId` và cùng nội dung chỉ là một lời nhắn; cùng `submissionId` với nội dung khác bị từ chối.
    if (operation === 'sendContactInquiry') {
      const { submissionId } = JSON.parse(body)
      const stored = inquiries.get(submissionId)
      if (stored !== undefined && stored !== body) {
        return sendFixture(response, 'error.idempotency-key-reused')
      }
      inquiries.set(submissionId, body)
      return sendFixture(response, 'contact-inquiry.accepted')
    }
    if (operation === 'getManageBooking' && !request.headers['x-manage-session']) {
      return sendFixture(response, 'error.manage-token-invalid')
    }
    if (
      operation === 'getWebsiteContentPreview' &&
      request.headers['x-preview-token'] !== MOCK_PREVIEW_TOKEN
    ) {
      return sendFixture(response, 'error.not-found')
    }
    if (operation === 'getBookingStatus') return sendCurrent(context)
    if (operation === 'reconcileBooking') {
      const key = url.searchParams.get('idempotencyKey') ?? ''
      if (!/^[A-Za-z0-9._~-]{16,64}$/.test(key)) {
        return sendFixture(response, 'error.invalid-input')
      }
      const stored = idempotency.get(`submitBooking:${key}`)
      if (!stored) return sendFixture(response, 'reconcile.not-found')
      const original = fixture(stored.name)
      const state = original.status < 300 ? 'SUCCEEDED' : 'REJECTED'
      return send(
        response,
        200,
        JSON.stringify({
          state,
          response: { httpStatus: original.status, body: JSON.parse(original.body) },
        }),
      )
    }
    if (operation === 'getRoomTypeImage' || operation === 'getGalleryImage') {
      const variant = url.searchParams.get('variant')
      if (!['card', 'detail', 'hero'].includes(variant)) {
        return sendFixture(response, 'error.invalid-input')
      }
      const room = operation === 'getRoomTypeImage'
      const imageId = context.match[room ? 2 : 1]
      const etag = `"${room ? 'rti' : 'wgi'}-${imageId}-${variant}-c1-v1"`
      const headers = { 'Cache-Control': 'private, no-cache', ETag: etag }
      if (request.headers['if-none-match'] === etag) return send(response, 304, undefined, headers)
      const demo = room
        ? () => demoImage(context.match[1], imageId)
        : () => demoGalleryImage(imageId)
      const bytes = demoMode ? demo() : MOCK_IMAGE_BYTES
      if (!bytes) return sendFixture(response, 'error.not-found')
      return send(response, 200, bytes, {
        ...headers,
        'Content-Type': 'image/webp',
        'X-Content-Type-Options': 'nosniff',
      })
    }

    if (demoMode && operation === 'searchAvailability') {
      return send(response, 200, JSON.stringify(demoAvailability(JSON.parse(body))))
    }
    if (operation === 'createQuote') {
      const asked = JSON.parse(body)
      const demo = demoMode ? demoQuote(asked) : undefined
      if (demoMode && !demo) return sendFixture(response, 'error.capacity-exceeded')
      if (asked.localizationVersion === 2) {
        const content = demo ? JSON.stringify(demo) : fixture(DEFAULT_FIXTURES.createQuote).body
        return send(response, 201, quoteVersionTwo(content, asked.locale))
      }
      if (demo) return send(response, 201, JSON.stringify(demo))
    }
    if (operation === 'getManageBooking' && url.searchParams.get('localizationVersion') === '2') {
      const { status, body: legacy } = fixture(DEFAULT_FIXTURES.getManageBooking)
      return send(response, status, detailVersionTwo(legacy, url.searchParams.get('locale')))
    }

    // Như PMS: không có `locale` thì trả hình dạng cũ; giá trị khác `vi`/`en` hoặc lặp lại là đầu vào sai. Có
    // `localizationVersion=2` thì nhận năm locale.
    let locale
    let requested
    const versions = url.searchParams.getAll('localizationVersion')
    if (LOCALIZED_FIXTURES[operation] && (url.searchParams.has('locale') || versions.length > 0)) {
      const values = url.searchParams.getAll('locale')
      const v2 = versions.length === 1 && versions[0] === '2'
      const accepted = v2 ? APP_LOCALES : ['vi', 'en']
      if (values.length !== 1 || !accepted.includes(values[0]) || (versions.length > 0 && !v2)) {
        return sendFixture(response, 'error.invalid-input')
      }
      if (v2) requested = values[0]
      locale = values[0] === 'vi' ? 'vi' : 'en'
    }
    let name = locale ? LOCALIZED_FIXTURES[operation](locale) : DEFAULT_FIXTURES[operation]
    // Như PMS: `include` chỉ có ở nội dung theo ngôn ngữ và thêm khối `gallery`, `about`, `location`, `contact`
    // (ADR 026, 028, 029, 030).
    let include = []
    if (operation === 'getWebsiteContent' && url.searchParams.has('include')) {
      const values = url.searchParams.getAll('include')
      if (values.length !== 1 || !INCLUDES.includes(values[0]) || !locale) {
        return sendFixture(response, 'error.invalid-input')
      }
      include = values[0].split(',')
    }
    if (CONDITIONAL.includes(operation)) {
      const demo = demoMode && operation !== 'getLocalizationReadiness'
      const demoContent = demo ? demoBody(operation, context.match[1], locale, include) : undefined
      if (demo && demoContent === undefined) return sendFixture(response, 'error.not-found')
      const { status, body: legacy } = demo
        ? {
            status: 200,
            body:
              bookingOpen && operation === 'getSiteConfig'
                ? JSON.stringify({ ...JSON.parse(demoContent), bookingEnabled: true })
                : demoContent,
          }
        : include.length > 0
          ? included(name, include)
          : fixture(name)
      let content = legacy
      if (requested) {
        const original = demo
          ? demoBody(operation, context.match[1], 'vi', include)
          : include.length > 0
            ? included(LOCALIZED_FIXTURES[operation]('vi'), include).body
            : fixture(LOCALIZED_FIXTURES[operation]('vi')).body
        content = versionTwo(operation, legacy, original, requested)
      }
      const etag = etagOf(content)
      const headers = { 'Cache-Control': 'private, no-cache', ETag: etag }
      if (request.headers['if-none-match'] === etag) return send(response, 304, undefined, headers)
      return send(response, status, content, headers)
    }
    return sendFixture(response, name)
  }

  function handlePublic(request, response, url, body) {
    const path = url.pathname.slice(BASE_PATH.length)
    const route = ROUTES.find((item) => item.method === request.method && item.path.test(path))
    const robots = NOINDEX_PREFIXES.some((prefix) => path.startsWith(prefix))
    if (robots) response.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive')
    requests.push({
      operation: route?.operation,
      method: request.method,
      path: url.pathname,
      query: Object.fromEntries(url.searchParams),
      url: request.url,
      headers: request.headers,
      body,
    })

    if (request.headers['x-pms-service-key'] !== serviceKey) {
      return sendFixture(response, 'error.unauthenticated')
    }
    if (Buffer.byteLength(body) > MAX_BODY_BYTES) {
      return sendFixture(response, 'error.payload-too-large')
    }
    if (!route) return sendFixture(response, 'error.not-found')

    const scenario = queued.get(route.operation)?.shift()
    const context = {
      operation: route.operation,
      match: route.path.exec(path),
      request,
      response,
      url,
      body,
      scenario,
    }
    context.respondNormally = () => answer({ ...context, scenario: undefined })

    // Kịch bản `fixture` và `lost-response` của submit/cancel đi qua kho idempotency để replay được.
    const idempotent = ['submitBooking', 'cancelManageBooking'].includes(route.operation)
    if (scenario && !(idempotent && ['fixture', 'lost-response'].includes(scenario.kind))) {
      return runScenario(scenario, context)
    }

    const schema = REQUEST_SCHEMAS[route.operation]
    if (schema) {
      let parsed
      try {
        parsed = JSON.parse(body)
      } catch {
        return sendFixture(response, 'error.invalid-input')
      }
      const isJson = String(request.headers['content-type']).startsWith('application/json')
      if (!isJson || !contract.ajv.validate(`${SCHEMA_BASE}${schema}.schema.json`, parsed)) {
        return sendFixture(response, 'error.invalid-input')
      }
    }
    return answer(context)
  }

  function handleControl(request, response, url, body) {
    if (request.method === 'GET' && url.pathname === '/__mock/requests') {
      return send(response, 200, JSON.stringify(requests))
    }
    if (request.method === 'POST' && url.pathname === '/__mock/reset') {
      reset()
      return send(response, 204)
    }
    if (request.method === 'POST' && url.pathname === '/__mock/demo') {
      demoMode = true
      bookingOpen = url.searchParams.get('booking') === 'open'
      return send(response, 204)
    }
    // Bỏ kịch bản đang chờ, giữ nguyên kho idempotency (như PMS trả lời lại được).
    if (request.method === 'POST' && url.pathname === '/__mock/scenarios/clear') {
      queued = new Map()
      return send(response, 204)
    }
    if (request.method === 'POST' && url.pathname === '/__mock/scenarios') {
      try {
        const { operation, scenario, times } = JSON.parse(body)
        enqueue(operation, scenario, times)
        return send(response, 204)
      } catch {
        return send(response, 400, JSON.stringify({ error: 'kịch bản không hợp lệ' }))
      }
    }
    return send(response, 404, JSON.stringify({ error: 'không có' }))
  }

  const server = createServer((request, response) => {
    const chunks = []
    request.on('data', (chunk) => chunks.push(chunk))
    request.on('end', () => {
      const incoming = request.headers['x-request-id']
      response.mockRequestId = typeof incoming === 'string' ? incoming : randomUUID()
      const url = new URL(request.url, 'http://mock.invalid')
      const body = Buffer.concat(chunks).toString('utf8')
      try {
        if (url.pathname.startsWith('/__mock/')) handleControl(request, response, url, body)
        else if (url.pathname.startsWith(`${BASE_PATH}/`))
          handlePublic(request, response, url, body)
        else sendFixture(response, 'error.not-found')
      } catch (error) {
        console.error(`mock-pms: ${error.message}`)
        if (!response.headersSent) sendFixture(response, 'error.internal-error')
      }
    })
  })

  // Chỉ loopback: endpoint điều khiển không có xác thực.
  await new Promise((resolveListen, reject) => {
    server.once('error', reject)
    server.listen(port, '127.0.0.1', resolveListen)
  })
  const address = server.address()

  return {
    origin: `http://127.0.0.1:${address.port}`,
    requests,
    enqueue,
    reset,
    close() {
      for (const timer of openTimers) clearTimeout(timer)
      openTimers.clear()
      server.closeAllConnections()
      return new Promise((resolveClose) => server.close(resolveClose))
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const serviceKey = process.env.MOCK_PMS_SERVICE_KEY
  if (!serviceKey) {
    console.error('Đặt MOCK_PMS_SERVICE_KEY (cùng giá trị PMS_PUBLIC_SERVICE_KEY của website).')
    process.exit(1)
  }
  const mock = await startMockPms({
    serviceKey,
    port: Number(process.env.MOCK_PMS_PORT ?? 3999),
    demo: process.env.MOCK_PMS_DEMO === '1',
  })
  console.log(`Mock PMS đang chạy tại ${mock.origin}`)
}
