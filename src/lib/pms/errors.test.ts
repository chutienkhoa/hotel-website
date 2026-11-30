// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { fixture, manifest, schemaDocument } from '../../../e2e/support/pms-contract'
import {
  captureLogs,
  pointWebsiteAt,
  startMockWebsiteTarget,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import type { MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { ERROR_CATALOG, readErrorDetails, type ErrorCode } from './errors'
import { createQuote } from './index'

// TP-F2-30…33: 26 mã lỗi, ánh xạ nhóm và bước tiếp theo.

const EXPECTED: [ErrorCode, number, string, string][] = [
  ['INVALID_INPUT', 400, 'invalid-input', 'fix-fields'],
  ['UNAUTHENTICATED', 401, 'configuration', 'report-operations'],
  ['FORBIDDEN', 403, 'configuration', 'report-operations'],
  ['NOT_FOUND', 404, 'not-found', 'show-not-found'],
  ['BOOKING_NOT_FOUND', 404, 'unexpected', 'report'],
  ['PAYLOAD_TOO_LARGE', 413, 'programming', 'fix-application'],
  ['SOLD_OUT', 409, 'refused', 'choose-again'],
  ['PRICE_CHANGED', 409, 'refused', 'review-price'],
  ['MODE_CHANGED', 409, 'refused', 'confirm-mode'],
  ['POLICY_CHANGED', 409, 'refused', 'review-cancellation-terms'],
  ['DEPOSIT_POLICY_CHANGED', 409, 'refused', 'review-deposit-terms'],
  ['QUOTE_EXPIRED', 409, 'refused', 'new-quote'],
  ['QUOTE_INVALID', 422, 'refused', 'new-quote'],
  ['ROOM_TYPE_NOT_PUBLISHED', 422, 'refused', 'choose-again'],
  ['CAPACITY_EXCEEDED', 422, 'refused', 'change-rooms-or-guests'],
  ['STAY_RULE_VIOLATION', 422, 'refused', 'change-stay'],
  ['IDEMPOTENCY_KEY_REUSED', 409, 'key-conflict', 'keep-key'],
  ['REQUEST_IN_PROGRESS', 409, 'in-progress', 'wait-and-reconcile'],
  ['RESERVATION_NOT_CANCELLABLE', 409, 'cancel-refused', 'show-by-status'],
  ['CANCELLATION_WINDOW_PASSED', 409, 'cancel-refused', 'contact-hotel'],
  ['CANCELLATION_NOT_AVAILABLE', 409, 'cancel-refused', 'contact-hotel'],
  ['MANAGE_TOKEN_INVALID', 410, 'session-invalid', 'request-new-link'],
  ['RATE_LIMITED', 429, 'rate-limited', 'wait-retry-after'],
  ['BOOKING_UNAVAILABLE', 503, 'unavailable', 'booking-paused'],
  ['CONTACT_UNAVAILABLE', 503, 'unavailable', 'contact-hotel'],
  ['INTERNAL_ERROR', 500, 'internal', 'check-outcome'],
]

const errorFixtures = manifest()
  .filter((row) => row.schema === 'schemas/error-envelope.schema.json')
  .map((row) => ({
    name: row.fixture.replace(/^fixtures\//, '').replace(/\.json$/, ''),
    status: row.httpStatus,
  }))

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

const call = () => createQuote(fixture('quote.request'))

describe('bảng mã lỗi', () => {
  it('đúng 26 mã của enum canonical', () => {
    const codes = schemaDocument('error-envelope').properties.error.properties.code.enum
    expect(codes).toHaveLength(26)
    expect(Object.keys(ERROR_CATALOG).sort()).toEqual([...codes].sort())
    expect(EXPECTED.map(([code]) => code).sort()).toEqual([...codes].sort())
  })

  it('mỗi mã có fixture và status khớp manifest', () => {
    const covered = new Set<string>()
    for (const { name, status } of errorFixtures) {
      const code: ErrorCode = fixture(name).error.code
      covered.add(code)
      expect(ERROR_CATALOG[code].status, name).toBe(status)
    }
    expect(covered.size).toBe(26)
  })

  it.each(EXPECTED)('TP-F2-30: %s ⇒ %i, %s, %s', (code, status, category, next) => {
    expect(ERROR_CATALOG[code]).toEqual({ status, category, next })
  })

  it.each(errorFixtures.map((item) => [item.name, item]))(
    'TP-F2-30: %s qua adapter cho đúng nhóm, mã, details',
    async (name) => {
      mock.enqueue('createQuote', { kind: 'fixture', fixture: name })
      const result = await call()
      const { error, requestId } = fixture(name)
      const code: ErrorCode = error.code
      const spec = ERROR_CATALOG[code]
      expect(result).toEqual({
        ok: false,
        failure: {
          kind: 'pms-error',
          code: error.code,
          status: spec.status,
          category: spec.category,
          next: spec.next,
          retryable: error.retryable,
          fields: error.fields.map((item: { field: string; code: string }) => ({
            field: item.field,
            code: item.code,
          })),
          details: error.details,
          requestId,
          replayed: false,
          ...(['error.rate-limited', 'error.request-in-progress'].includes(name)
            ? { retryAfterSeconds: 2 }
            : {}),
        },
      })
    },
  )

  it('thông điệp của PMS không đi ra khỏi adapter và không vào log', async () => {
    const envelope = fixture('error.invalid-input')
    envelope.error.message = 'SENTINEL-MESSAGE'
    envelope.error.fields = [{ field: 'adults', code: 'MIN', message: 'SENTINEL-FIELD-MESSAGE' }]
    mock.enqueue('createQuote', {
      kind: 'raw',
      status: 400,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope),
    })
    const result = await call()
    expect(JSON.stringify(result)).not.toContain('SENTINEL')
    expect(logs.map((line) => line.text).join('\n')).not.toContain('SENTINEL')
    expect(result).toMatchObject({ failure: { fields: [{ field: 'adults', code: 'MIN' }] } })
  })
})

function respond(status: number, body: unknown, headers: Record<string, string> = {}) {
  mock.enqueue('createQuote', {
    kind: 'raw',
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
}

describe('phản hồi lỗi sai', () => {
  it('TP-F2-31: mã ngoài enum ⇒ invalid-response', async () => {
    const envelope = fixture('error.not-found')
    envelope.error.code = 'SOMETHING_NEW'
    respond(404, envelope)
    expect(await call()).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'schema', status: 404 },
    })
  })

  it.each([
    ['error.sold-out', 422],
    ['error.rate-limited', 503],
    ['error.internal-error', 409],
    ['error.not-found', 400],
  ])('TP-F2-32: %s với status %i ⇒ invalid-response', async (name, status) => {
    respond(status, fixture(name))
    expect(await call()).toMatchObject({
      failure: { kind: 'invalid-response', reason: 'status', status },
    })
  })

  it('retryable trái bảng bị schema từ chối', async () => {
    const envelope = fixture('error.sold-out')
    envelope.error.retryable = true
    respond(409, envelope)
    expect(await call()).toMatchObject({ failure: { reason: 'schema' } })
  })

  it.each([undefined, 'soon', '-1', 'Wed, 21 Oct 2026 07:28:00 GMT'])(
    'TP-F2-33: Retry-After %j thì không bịa giá trị',
    async (value) => {
      respond(
        429,
        fixture('error.rate-limited'),
        value === undefined ? {} : { 'Retry-After': value },
      )
      const result = await call()
      expect(result).toMatchObject({ failure: { code: 'RATE_LIMITED' } })
      expect(result.ok ? undefined : result.failure).not.toHaveProperty('retryAfterSeconds')
    },
  )

  it('TP-F2-33: Retry-After là số giây thì đọc đúng', async () => {
    respond(409, fixture('error.request-in-progress'), { 'Retry-After': '7' })
    expect(await call()).toMatchObject({ failure: { retryAfterSeconds: 7 } })
  })

  it('details chỉ gồm trường đã biết, đúng kiểu', () => {
    expect(
      readErrorDetails({ newTotal: '10', currency: 'XXX', limit: '3', extra: 'SENTINEL' }),
    ).toEqual({ newTotal: '10' })
  })
})
