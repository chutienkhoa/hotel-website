import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { validateConfigOnStartup } from './instrumentation-node'
import { ConfigError, resetServerConfigForTests } from './lib/config/server'

const KEY = 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0'

describe('validateConfigOnStartup', () => {
  let exit: ReturnType<typeof vi.spyOn>
  let logError: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    resetServerConfigForTests()
    exit = vi.spyOn(process, 'exit').mockImplementation((() => undefined) as never)
    logError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    resetServerConfigForTests()
  })

  function stubValid() {
    vi.stubEnv('PMS_ORIGIN', 'https://pms.test.invalid')
    vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', KEY)
    vi.stubEnv('CANONICAL_ORIGIN', 'https://hotel.test.invalid')
    vi.stubEnv('ALLOWED_HOSTS', 'hotel.test.invalid')
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', 'x-client-ip')
    vi.stubEnv('BOOKING_ATTEMPT_SECRET', 'Vt6-Hq2Mx8-Ln4Rc9-Dw3Kp7-Zs1Bf5-Ey0-SECRET')
    vi.stubEnv('TURNSTILE_SITE_KEY', 'unit-turnstile-site-key-01')
    vi.stubEnv('TURNSTILE_SECRET_KEY', 'unit-turnstile-secret-key-7Qm2Vx9Lp4')
  }

  it('cấu hình hợp lệ: không thoát, không ghi lỗi', () => {
    stubValid()
    vi.stubEnv('NODE_ENV', 'production')
    expect(() => validateConfigOnStartup()).not.toThrow()
    expect(exit).not.toHaveBeenCalled()
    expect(logError).not.toHaveBeenCalled()
  })

  it('production + cấu hình sai: ghi thông điệp an toàn và thoát mã 1', () => {
    stubValid()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', 'SENTINEL-short-77aa')
    expect(() => validateConfigOnStartup()).toThrow(ConfigError)
    expect(exit).toHaveBeenCalledWith(1)
    const logged = String(logError.mock.calls[0]?.[0])
    expect(logged).toContain('PMS_PUBLIC_SERVICE_KEY')
    expect(logged).not.toContain('SENTINEL-short-77aa')
  })

  it('production sau proxy thiếu TRUSTED_CLIENT_IP_HEADER: nêu tên biến và thoát mã 1 (AC-F6-26)', () => {
    stubValid()
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', '')
    expect(() => validateConfigOnStartup()).toThrow(ConfigError)
    expect(exit).toHaveBeenCalledWith(1)
    expect(String(logError.mock.calls[0]?.[0])).toContain('TRUSTED_CLIENT_IP_HEADER')
  })

  it('ngoài production + cấu hình sai: ném lỗi để Next hiển thị, không thoát tiến trình', () => {
    stubValid()
    vi.stubEnv('NODE_ENV', 'development')
    vi.stubEnv('ALLOWED_HOSTS', 'other.test.invalid')
    expect(() => validateConfigOnStartup()).toThrow(ConfigError)
    expect(exit).not.toHaveBeenCalled()
  })
})
