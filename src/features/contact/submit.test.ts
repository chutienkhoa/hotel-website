// @vitest-environment node
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  captureLogs,
  pointWebsiteAt,
  startMockWebsiteTarget,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import type { MockPms } from '../../../e2e/support/mock-pms/server.mjs'
import { fakeToken, installTurnstileFake } from '../../../e2e/support/turnstile-fake.mjs'
import { resetContactLimitsForTests, takeContactSlot } from './rate-limit'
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
  turnstileToken: fakeToken('pass', 'contact_inquiry'),
  ...changes,
})

let mock: MockPms
let origin: string
let logs: CapturedLog[]
let provider: ReturnType<typeof installTurnstileFake>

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

/** Đóng vai reverse proxy tin cậy: website chỉ đọc địa chỉ khách từ header này (ADR 032). */
function trustProxy(): void {
  vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
  resetServerConfigForTests()
}
const from = (ip: string): Record<string, string> => ({ 'x-client-ip': ip })

beforeAll(async () => {
  mock = await startMockWebsiteTarget()
})

beforeEach(() => {
  provider = installTurnstileFake()
  mock.reset()
  resetContactLimitsForTests()
  logs = captureLogs()
  pointWebsiteAt(mock.origin)
  origin = 'http://localhost:3000'
})

afterEach(() => {
  provider.restore()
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
    trustProxy()
    expect((await post(payload(), from('203.0.113.31'))).status).toBe(202)
    expect((await post(payload(), from('203.0.113.32'))).status).toBe(202)
    const other = await post(payload({ message: 'Một nội dung khác hẳn.' }), from('203.0.113.33'))
    expect(await other.json()).toEqual({ status: 'conflict' })
  })
})

// F9-CON-1 (PO duyệt 2026-12-07): 2 mỗi phút và 5 mỗi giờ cho mỗi khách; 5 mỗi phút cho cả instance.
describe('giới hạn theo từng khách', () => {
  const body = (index: number) =>
    payload({ submissionId: `3f0c9b1e-6d2a-4a4e-9b51-2b7f0a6d4c${String(index).padStart(2, '0')}` })

  beforeEach(() => trustProxy())

  it('hai lời nhắn mỗi phút cho một khách; lời thứ ba: 429, Retry-After, không gọi PMS', async () => {
    const guest = from('203.0.113.1')
    expect((await post(body(1), guest)).status).toBe(202)
    expect((await post(body(2), guest)).status).toBe(202)
    const refused = await post(body(3), guest)
    expect(refused.status).toBe(429)
    expect(await refused.json()).toEqual({ status: 'limited' })
    const wait = Number(refused.headers.get('retry-after'))
    expect(wait).toBeGreaterThan(0)
    expect(wait).toBeLessThanOrEqual(60)
    expect(sent()).toHaveLength(2)
  })

  it('khách khác không bị ảnh hưởng khi một khách đã hết lượt', async () => {
    const heavy = from('203.0.113.1')
    for (let index = 1; index <= 3; index += 1) await post(body(index), heavy)
    expect((await post(body(4), from('203.0.113.2'))).status).toBe(202)
    expect(sent()).toHaveLength(3)
  })

  it('X-Forwarded-For, X-Real-IP và Forwarded của trình duyệt không đổi được khách', async () => {
    const guest = (spoof: string) => ({
      ...from('203.0.113.1'),
      'x-forwarded-for': spoof,
      'x-real-ip': spoof,
      forwarded: `for=${spoof}`,
    })
    expect((await post(body(1), guest('198.51.100.1'))).status).toBe(202)
    expect((await post(body(2), guest('198.51.100.2'))).status).toBe(202)
    expect((await post(body(3), guest('198.51.100.3'))).status).toBe(429)
  })

  it('IPv6 cùng /64 là một khách', async () => {
    expect((await post(body(1), from('2001:db8:0:7::1'))).status).toBe(202)
    expect((await post(body(2), from('2001:db8:0:7:ffff::2'))).status).toBe(202)
    expect((await post(body(3), from('2001:db8:0:7::3'))).status).toBe(429)
    expect((await post(body(4), from('2001:db8:0:8::1'))).status).toBe(202)
  })

  it('lời nhắn bị từ chối không làm tăng bộ đếm của khách', async () => {
    const guest = from('203.0.113.1')
    for (let index = 1; index <= 5; index += 1) {
      expect((await post(payload({ elapsedMs: 100 }), guest)).status).toBe(422)
    }
    expect((await post(body(1), guest)).status).toBe(202)
    expect((await post(body(2), guest)).status).toBe(202)
  })

  it('trần cả instance vẫn là 5 mỗi phút, giữa nhiều khách', async () => {
    for (let index = 1; index <= 5; index += 1) {
      expect((await post(body(index), from(`203.0.113.${index}`))).status).toBe(202)
    }
    const refused = await post(body(6), from('203.0.113.6'))
    expect(refused.status).toBe(429)
    expect(await refused.json()).toEqual({ status: 'limited' })
    expect(sent()).toHaveLength(5)
  })

  it('khách không xác định được dùng chung một bộ đếm', async () => {
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    resetServerConfigForTests()
    expect((await post(body(1))).status).toBe(202)
    expect((await post(body(2), { 'x-client-ip': 'khong-phai-dia-chi' })).status).toBe(202)
    expect((await post(body(3))).status).toBe(429)
  })

  it('lượt mở lại sau một phút; trần một giờ là 5 lượt; lượt bị chặn không tốn lượt', () => {
    const headers = new Headers({ 'x-client-ip': '203.0.113.1' })
    const take = (now: number) => takeContactSlot(headers, now)
    expect(take(1_000).allowed).toBe(true)
    expect(take(2_000).allowed).toBe(true)
    expect(take(3_000)).toEqual({ allowed: false, retryAfterSeconds: 58 })
    expect(take(60_999)).toEqual({ allowed: false, retryAfterSeconds: 1 })
    // Hai lượt bị chặn ở trên không tốn lượt: sau một phút còn đủ chỗ cho lượt 3, 4, 5 của giờ.
    expect(take(61_001).allowed).toBe(true)
    expect(take(62_000).allowed).toBe(true)
    expect(take(122_000).allowed).toBe(true)
    // Lượt thứ sáu trong giờ bị chặn dù cửa sổ phút đã mở lại.
    expect(take(183_000)).toEqual({ allowed: false, retryAfterSeconds: 3_418 })
    // Hết giờ thì mở lại.
    expect(take(3_601_001).allowed).toBe(true)
  })
})

describe('chống bot ở cửa liên hệ (FE-09 M4)', () => {
  const token = (kind: string, action = 'contact_inquiry') => fakeToken(kind, action)

  it.each([
    ['thiếu token', undefined, 403, 'challenge-failed'],
    ['token không hợp lệ', 'bogus', 403, 'challenge-failed'],
    ['token hết hạn', 'expired', 403, 'challenge-failed'],
    ['sai hostname', 'host', 403, 'challenge-failed'],
    ['nhà cung cấp 503', 'down', 503, 'challenge-unavailable'],
    ['mất kết nối', 'network', 503, 'challenge-unavailable'],
  ] as const)('%s: không gọi PMS', async (_name, kind, status, outcome) => {
    const response = await post(payload({ turnstileToken: kind && token(kind) }))
    expect(response.status).toBe(status)
    expect(await response.json()).toEqual({ status: outcome })
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(sent()).toHaveLength(0)
  })

  it('token của cửa đặt phòng và token dùng lại bị từ chối', async () => {
    const other = await post(payload({ turnstileToken: token('pass', 'booking_submit') }))
    expect(other.status).toBe(403)
    const used = token('pass')
    expect((await post(payload({ turnstileToken: used }))).status).toBe(202)
    expect((await post(payload({ turnstileToken: used }))).status).toBe(403)
    expect(sent()).toHaveLength(1)
  })

  it('ô bẫy và gửi quá nhanh bị chặn trước, không gọi nhà cung cấp', async () => {
    await post(payload({ website: 'spam' }))
    await post(payload({ elapsedMs: 100 }))
    expect(provider.calls).toHaveLength(0)
  })

  it('xác minh hỏng không tốn hạn mức gửi; dồn dập thì bị chặn trước khi gọi nhà cung cấp', async () => {
    for (let index = 0; index < 8; index += 1) {
      expect((await post(payload({ turnstileToken: token('bogus') }))).status).toBe(403)
    }
    expect((await post(payload())).status).toBe(202)
    expect((await post(payload())).status).toBe(202)
    // Lượt xác minh thứ 11 trong một phút.
    const limited = await post(payload())
    expect(limited.status).toBe(429)
    expect(Number(limited.headers.get('retry-after'))).toBeGreaterThan(0)
    expect(provider.calls).toHaveLength(10)
    expect(sent()).toHaveLength(2)
  })

  it('log không có token', async () => {
    const bad = token('down')
    await post(payload({ turnstileToken: bad }))
    expect(logs.map((line) => line.text).join('\n')).not.toContain(bad)
  })
})

describe('ngôn ngữ trang gửi tới PMS (M4)', () => {
  it.each(['vi', 'en', 'ja', 'zh-CN', 'ko'] as const)(
    '%s: hợp đồng v2 gửi đúng locale',
    async (locale) => {
      vi.stubEnv('PMS_LOCALIZATION_VERSION', '2')
      resetServerConfigForTests()
      expect((await post(payload({ locale }))).status).toBe(202)
      expect(JSON.parse(sent()[0]!.body)).toMatchObject({ locale })
    },
  )

  it('PMS cũ (hợp đồng 1) chỉ nhận vi, en', async () => {
    vi.stubEnv('PMS_LOCALIZATION_VERSION', '1')
    resetServerConfigForTests()
    expect((await post(payload({ locale: 'ko' }))).status).toBe(202)
    expect(JSON.parse(sent()[0]!.body)).toMatchObject({ locale: 'en' })
  })
})
