// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetServerConfigForTests } from '@/lib/config/server'
import { captureLogs, type CapturedLog } from '../../../e2e/support/pms-harness'
import {
  clientIpOf,
  pagePmsContext,
  pmsContextFrom,
  resetClientIpReportsForTests,
} from './pms-context'

const next = vi.hoisted(() => ({ headers: vi.fn() }))
vi.mock('next/headers', () => next)

function configure(header: string) {
  vi.stubEnv('PMS_ORIGIN', 'http://localhost:3999')
  vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0-CTX')
  vi.stubEnv('CANONICAL_ORIGIN', 'http://localhost:3000')
  vi.stubEnv('ALLOWED_HOSTS', 'localhost:3000')
  vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', header)
  resetServerConfigForTests()
}

let logs: CapturedLog[]

beforeEach(() => {
  resetClientIpReportsForTests()
  next.headers.mockReset()
  logs = captureLogs()
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  resetServerConfigForTests()
})

describe('pagePmsContext', () => {
  it('chưa cấu hình: không đọc header của request, không gửi địa chỉ', async () => {
    configure('')
    expect(await pagePmsContext()).toEqual({})
    expect(next.headers).not.toHaveBeenCalled()
  })

  it('đã cấu hình: lấy địa chỉ từ đúng header đó', async () => {
    configure('x-client-ip')
    next.headers.mockResolvedValue(
      new Headers({ 'x-client-ip': '203.0.113.9', 'x-forwarded-for': '198.51.100.1' }),
    )
    expect(await pagePmsContext()).toEqual({ clientIp: '203.0.113.9' })
    expect(logs).toEqual([])
  })

  it('hai request khác khách nhận hai địa chỉ: không giữ lại giá trị cũ', async () => {
    configure('x-client-ip')
    next.headers
      .mockResolvedValueOnce(new Headers({ 'x-client-ip': '203.0.113.1' }))
      .mockResolvedValueOnce(new Headers({ 'x-client-ip': '203.0.113.2' }))
    const both = await Promise.all([pagePmsContext(), pagePmsContext()])
    expect(both).toEqual([{ clientIp: '203.0.113.1' }, { clientIp: '203.0.113.2' }])
  })
})

describe('cảnh báo cấu hình proxy', () => {
  it('thiếu hoặc sai header: không gửi địa chỉ, cảnh báo một lần mỗi loại, không in giá trị (AC-F6-25)', () => {
    configure('x-client-ip')
    for (let index = 0; index < 3; index += 1) {
      expect(pmsContextFrom(new Headers())).toEqual({})
      expect(pmsContextFrom(new Headers({ 'x-client-ip': '203.0.113.9:80' }))).toEqual({})
    }
    expect(logs.map((line) => line.text)).toEqual([
      '{"event":"client_ip_unavailable","reason":"missing"}',
      '{"event":"client_ip_unavailable","reason":"invalid"}',
    ])
  })

  it('nơi vắng header là bình thường (bộ tối ưu ảnh) thì không cảnh báo, giá trị sai vẫn cảnh báo', () => {
    configure('x-client-ip')
    expect(pmsContextFrom(new Headers(), { expected: false })).toEqual({})
    expect(logs).toEqual([])
    clientIpOf(new Headers({ 'x-client-ip': 'a, b' }), { expected: false })
    expect(logs).toHaveLength(1)
  })

  it('địa chỉ hợp lệ không sinh log nào', () => {
    configure('x-client-ip')
    pmsContextFrom(new Headers({ 'x-client-ip': '2001:db8::1' }))
    expect(logs).toEqual([])
  })
})
