import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ConfigError, getServerConfig, resetServerConfigForTests } from './server'

const KEY = 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0'

function stubValidEnv() {
  vi.stubEnv('PMS_ORIGIN', 'https://pms.test.invalid')
  vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', KEY)
  vi.stubEnv('CANONICAL_ORIGIN', 'https://hotel.test.invalid')
  vi.stubEnv('ALLOWED_HOSTS', 'hotel.test.invalid')
  vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
  vi.stubEnv('BOOKING_ATTEMPT_SECRET', 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET')
  vi.stubEnv('TURNSTILE_SITE_KEY', 'unit-turnstile-site-key-01')
  vi.stubEnv('TURNSTILE_SECRET_KEY', 'unit-turnstile-secret-key-7Qm2Vx9Lp4')
}

describe('getServerConfig', () => {
  beforeEach(() => {
    resetServerConfigForTests()
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    resetServerConfigForTests()
  })

  it('đọc từ process.env và trả cấu hình', () => {
    stubValidEnv()
    expect(getServerConfig()).toMatchObject({
      pmsOrigin: 'https://pms.test.invalid',
      canonicalOrigin: 'https://hotel.test.invalid',
      allowedHosts: ['hotel.test.invalid'],
    })
  })

  it('giữ kết quả hợp lệ trong bộ nhớ, không đọc lại môi trường', () => {
    stubValidEnv()
    const first = getServerConfig()
    vi.stubEnv('PMS_ORIGIN', 'not-a-url')
    expect(getServerConfig()).toBe(first)
  })

  it('ném ConfigError nêu tên biến và không chứa giá trị khi cấu hình sai', () => {
    stubValidEnv()
    vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', 'SENTINEL-short-9d2e')
    expect.assertions(4)
    try {
      getServerConfig()
    } catch (error) {
      expect(error).toBeInstanceOf(ConfigError)
      const message = (error as ConfigError).message
      expect(message).toContain('PMS_PUBLIC_SERVICE_KEY')
      expect(message).not.toContain('SENTINEL-short-9d2e')
      expect(JSON.stringify((error as ConfigError).issues)).not.toContain('SENTINEL-short-9d2e')
    }
  })

  it('không giữ kết quả lỗi: sửa môi trường rồi gọi lại thì thành công', () => {
    vi.stubEnv('PMS_ORIGIN', '')
    expect(() => getServerConfig()).toThrow(ConfigError)
    stubValidEnv()
    expect(getServerConfig().pmsOrigin).toBe('https://pms.test.invalid')
  })
})
