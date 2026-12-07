// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetServerConfigForTests } from '@/lib/config/server'
import {
  captureLogs,
  pointWebsiteAt,
  shortenTimeouts,
  TEST_TURNSTILE_SECRET_KEY,
  type CapturedLog,
} from '../../../e2e/support/pms-harness'
import { fakeToken, installTurnstileFake } from '../../../e2e/support/turnstile-fake.mjs'
import { MAX_TOKEN_LENGTH, verifyChallenge, VERIFY_TIMEOUT_MS } from './verify'

// FE-09 M4: Siteverify được giả lập; không gọi Cloudflare.

let provider: ReturnType<typeof installTurnstileFake>
let logs: CapturedLog[]

beforeEach(() => {
  pointWebsiteAt('http://localhost:1')
  provider = installTurnstileFake()
  logs = captureLogs()
})

afterEach(() => {
  provider.restore()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
})

const verify = (kind: string, action = 'booking_submit') =>
  verifyChallenge(fakeToken(kind, action), 'booking_submit')

describe('verifyChallenge', () => {
  it('đạt: chỉ gửi bí mật và token, không `remoteip`', async () => {
    const token = fakeToken('pass', 'booking_submit')
    expect(await verifyChallenge(token, 'booking_submit')).toBe('passed')
    expect(provider.calls).toEqual([{ secret: TEST_TURNSTILE_SECRET_KEY, response: token }])
  })

  it('token thiếu, rỗng hoặc quá dài: từ chối, không gọi nhà cung cấp', async () => {
    for (const token of [undefined, '', 'x'.repeat(MAX_TOKEN_LENGTH + 1)]) {
      expect(await verifyChallenge(token, 'booking_submit')).toBe('failed')
    }
    expect(provider.calls).toHaveLength(0)
  })

  it.each([
    ['token không hợp lệ', 'bogus'],
    ['token hết hạn', 'expired'],
    ['sai hostname', 'host'],
  ])('%s: failed', async (_name, kind) => {
    expect(await verify(kind)).toBe('failed')
  })

  it('sai action hoặc không có action: failed', async () => {
    expect(await verify('pass', 'contact_inquiry')).toBe('failed')
    expect(await verify('pass', '')).toBe('failed')
  })

  it('dùng lại token: lần hai bị từ chối', async () => {
    const token = fakeToken('pass', 'booking_submit')
    expect(await verifyChallenge(token, 'booking_submit')).toBe('passed')
    expect(await verifyChallenge(token, 'booking_submit')).toBe('failed')
  })

  it.each(['down', 'network', 'garbage', 'badsecret', 'internal'])(
    'nhà cung cấp lỗi (%s): unavailable, không tự gọi lại',
    async (kind) => {
      expect(await verify(kind)).toBe('unavailable')
      expect(provider.calls).toHaveLength(1)
    },
  )

  it('quá hạn chờ: unavailable, có trần thời gian', async () => {
    const requested = shortenTimeouts(20)
    expect(await verify('hang')).toBe('unavailable')
    expect(requested).toEqual([VERIFY_TIMEOUT_MS])
  })

  it('chưa cấu hình: unavailable, không gọi gì', async () => {
    vi.stubEnv('TURNSTILE_SITE_KEY', '')
    vi.stubEnv('TURNSTILE_SECRET_KEY', '')
    resetServerConfigForTests()
    expect(await verify('pass')).toBe('unavailable')
    expect(provider.calls).toHaveLength(0)
  })

  it('khóa thử (chỉ loopback): nhận phản hồi `example.com` không có action, không nhận hostname khác', async () => {
    vi.stubEnv('TURNSTILE_SITE_KEY', '1x00000000000000000000AA')
    vi.stubEnv('TURNSTILE_SECRET_KEY', '1x0000000000000000000000000000000AA')
    resetServerConfigForTests()
    provider.restore()
    provider = installTurnstileFake({ hostname: () => 'example.com' })
    expect(await verify('pass', '')).toBe('passed')
    expect(await verify('host', '')).toBe('failed')
  })

  it('log không có token, bí mật', async () => {
    const tokens = ['down', 'badsecret', 'host'].map((kind) => fakeToken(kind, 'booking_submit'))
    for (const token of tokens) await verifyChallenge(token, 'booking_submit')
    const text = logs.map((line) => line.text).join('\n')
    expect(text).toContain('turnstile_unverified')
    for (const secret of [...tokens, TEST_TURNSTILE_SECRET_KEY]) expect(text).not.toContain(secret)
  })
})
