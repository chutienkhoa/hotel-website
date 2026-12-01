// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  captureLogs,
  pointWebsiteAt,
  startMockWebsiteTarget,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import type { MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import {
  resetSendSlotsForTests,
  sendSlotWaitSeconds,
  SENDS_PER_WINDOW,
  takeSendSlot,
} from './rate-limit'
import { handleContactInquiry } from './submit'
import { resetServerConfigForTests } from '@/lib/config/server'

// `POST /api/contact` chạy với adapter thật và PMS giả lập (ADR 030).

const GUEST = 'lan.tran@guest-domain.example'
const NAME = 'Trần Thị Lan'
const MESSAGE = 'Phòng gia đình có nôi em bé không?'

const payload = (changes: Record<string, unknown> = {}) => ({
  submissionId: '3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c11',
  locale: 'vi',
  fullName: ` ${NAME} `,
  email: GUEST,
  subject: 'ROOMS',
  message: MESSAGE,
  website: '',
  elapsedMs: 8_000,
  ...changes,
})

let mock: MockPms
let origin: string
let logs: CapturedLog[]

function post(body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return handleContactInquiry(
    new Request('http://localhost/api/contact', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }),
  )
}

const sent = () => mock.requests.filter((item) => item.operation === 'sendContactInquiry')

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  mock.reset()
  resetSendSlotsForTests()
  logs = captureLogs()
  pointWebsiteAt(mock.origin)
  origin = 'http://localhost:3000'
})

afterEach(() => {
  vi.restoreAllMocks()
})

afterAll(async () => {
  vi.unstubAllEnvs()
  await mock.close()
})

describe('gửi lời nhắn', () => {
  it('lời nhắn hợp lệ: đúng một lời gọi PMS với dữ liệu đã chuẩn hóa, không có người nhận', async () => {
    const response = await post(payload())
    expect(response.status).toBe(202)
    expect(await response.json()).toEqual({ status: 'accepted' })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(response.headers.get('x-robots-tag')).toContain('noindex')
    expect(sent()).toHaveLength(1)
    expect(JSON.parse(sent()[0].body)).toEqual({
      submissionId: '3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c11',
      locale: 'vi',
      fullName: NAME,
      email: GUEST,
      subject: 'ROOMS',
      message: MESSAGE,
    })
  })

  it('log không chứa tên, email hay nội dung, kể cả khi PMS lỗi', async () => {
    await post(payload())
    mock.enqueue('sendContactInquiry', { kind: 'fixture', fixture: 'error.internal-error' })
    await post(payload({ submissionId: '4f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c11' }))
    await post(payload({ email: `${GUEST}!` }))
    expect(logs.length).toBeGreaterThan(0)
    for (const line of logs) {
      for (const value of [NAME, GUEST, MESSAGE]) expect(line.text).not.toContain(value)
    }
  })

  it.each([
    ['khác origin', { origin: 'https://evil.example' }, 403],
    ['đúng host sai scheme', { origin: 'https://localhost:3000' }, 403],
    ['không phải JSON', { 'content-type': 'application/x-www-form-urlencoded' }, 415],
  ])('%s: từ chối, không gọi PMS', async (_, headers, status) => {
    const response = await post(payload(), headers)
    expect(response.status).toBe(status)
    expect(sent()).toHaveLength(0)
  })

  it('không có header Origin: từ chối', async () => {
    const response = await handleContactInquiry(
      new Request('http://localhost/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload()),
      }),
    )
    expect(response.status).toBe(403)
    expect(sent()).toHaveLength(0)
  })

  it('thân quá 16 KB: từ chối 413', async () => {
    const response = await post(payload({ message: 'a'.repeat(17_000) }))
    expect(response.status).toBe(413)
    expect(sent()).toHaveLength(0)
  })

  it.each([
    ['không phải JSON hợp lệ', '{'],
    ['mảng', '[]'],
    ['có trường người nhận', JSON.stringify(payload({ to: 'someone@example.com' }))],
    ['thiếu trường', JSON.stringify({ ...payload(), message: undefined })],
    ['mã lần gửi sai', JSON.stringify(payload({ submissionId: 'abc' }))],
    ['ngôn ngữ lạ', JSON.stringify(payload({ locale: 'fr' }))],
    ['sai kiểu', JSON.stringify(payload({ elapsedMs: '8000' }))],
  ])('thân %s: 400, không gọi PMS', async (_, body) => {
    const response = await post(body)
    expect(response.status).toBe(400)
    expect(sent()).toHaveLength(0)
  })

  it('trường sai: 400 kèm tên trường, không gọi PMS', async () => {
    const response = await post(payload({ email: 'sai', message: 'ngắn' }))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ status: 'invalid', fields: ['email', 'message'] })
    expect(sent()).toHaveLength(0)
  })

  it.each([
    ['ô bẫy có chữ', { website: 'http://spam.example' }],
    ['gửi dưới 3 giây', { elapsedMs: 2_999 }],
  ])('%s: từ chối rõ ràng, không giả thành công', async (_, changes) => {
    const response = await post(payload(changes))
    expect(response.status).toBe(422)
    expect(await response.json()).toEqual({ status: 'blocked' })
    expect(sent()).toHaveLength(0)
  })

  it(`quá ${SENDS_PER_WINDOW} lời nhắn trong một phút: 429 và không gọi PMS`, async () => {
    for (let index = 0; index < SENDS_PER_WINDOW; index += 1) {
      expect((await post(payload())).status).toBe(202)
    }
    const response = await post(payload())
    expect(response.status).toBe(429)
    expect(await response.json()).toEqual({ status: 'limited' })
    expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(Number(response.headers.get('retry-after'))).toBeLessThanOrEqual(60)
    expect(sent()).toHaveLength(SENDS_PER_WINDOW)
  })

  it('số giây chờ tính theo lượt cũ nhất còn trong phút', () => {
    for (let index = 0; index < SENDS_PER_WINDOW; index += 1) takeSendSlot(1_000 + index * 1_000)
    expect(sendSlotWaitSeconds(31_000)).toBe(30)
    expect(sendSlotWaitSeconds(60_999)).toBe(1)
  })

  it('PMS báo hết lượt: giữ Retry-After của PMS, đúng một lời gọi, không tự gửi lại', async () => {
    mock.enqueue('sendContactInquiry', { kind: 'fixture', fixture: 'error.rate-limited' })
    const response = await post(payload())
    expect(response.status).toBe(429)
    expect(response.headers.get('retry-after')).toBe('2')
    expect(sent()).toHaveLength(1)
  })

  it('lỗi khác không mang Retry-After', async () => {
    mock.enqueue('sendContactInquiry', { kind: 'fixture', fixture: 'error.internal-error' })
    expect((await post(payload())).headers.get('retry-after')).toBeNull()
  })

  it('gửi địa chỉ khách do proxy đặt, bỏ X-Forwarded-For của trình duyệt, không ghi địa chỉ', async () => {
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    resetServerConfigForTests()
    await post(payload(), {
      'x-client-ip': '203.0.113.9',
      'x-forwarded-for': '198.51.100.1',
      'x-real-ip': '198.51.100.2',
    })
    expect(sent()[0].headers['x-forwarded-for']).toBe('203.0.113.9')
    expect(logs.map((line) => line.text).join('\n')).not.toContain('203.0.113.9')
  })

  it('chưa cấu hình proxy: không gửi địa chỉ nào dù trình duyệt tự khai', async () => {
    await post(payload(), { 'x-client-ip': '203.0.113.9', 'x-forwarded-for': '198.51.100.1' })
    expect(sent()[0].headers['x-forwarded-for']).toBeUndefined()
  })

  it('lượt gửi mở lại sau một phút; lời gọi bị chặn không tốn lượt', async () => {
    for (let index = 0; index < SENDS_PER_WINDOW; index += 1) expect(takeSendSlot(1_000)).toBe(true)
    expect(takeSendSlot(60_999)).toBe(false)
    expect(takeSendSlot(61_000)).toBe(true)
  })

  it.each([
    ['error.contact-unavailable', 503, 'unavailable'],
    ['error.rate-limited', 429, 'limited'],
    ['error.idempotency-key-reused', 409, 'conflict'],
    ['error.invalid-input', 400, 'invalid'],
    ['error.internal-error', 502, 'unknown'],
    ['error.unauthenticated', 502, 'unknown'],
  ])('PMS trả %s: %i %s', async (fixture, status, outcome) => {
    mock.enqueue('sendContactInquiry', { kind: 'fixture', fixture })
    const response = await post(payload())
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ status: outcome })
  })

  it.each([
    ['đứt kết nối', { kind: 'disconnect' } as const],
    [
      'phản hồi sai hợp đồng',
      {
        kind: 'raw',
        status: 202,
        headers: { 'Content-Type': 'application/json' },
        body: '{}',
      } as const,
    ],
  ])('%s: chưa rõ, không báo thành công', async (_, scenario) => {
    mock.enqueue('sendContactInquiry', scenario)
    const response = await post(payload())
    expect(await response.json()).toEqual({ status: 'unknown' })
    expect(sent()).toHaveLength(1)
  })

  it('gửi lại cùng mã và nội dung: vẫn tiếp nhận; cùng mã nội dung khác: xung đột', async () => {
    expect((await post(payload())).status).toBe(202)
    expect((await post(payload())).status).toBe(202)
    const other = await post(payload({ message: 'Một nội dung khác hẳn.' }))
    expect(await other.json()).toEqual({ status: 'conflict' })
  })
})
