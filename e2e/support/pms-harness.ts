// Dụng cụ cho test Vitest của `lib/pms`: mock PMS, cấu hình giả, bắt log, server loopback tùy ý.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { vi } from 'vitest'
import { resetServerConfigForTests } from '@/lib/config/server'
import { resetEtagStoreForTests } from '@/lib/pms/etag-store'
import { startMockPms, type MockPms } from './mock-pms/server.mjs'

/** Khóa tổng hợp; đóng vai chuỗi dò khi kiểm rò rỉ. Không phải khóa thật. */
export const TEST_SERVICE_KEY = 'kqzv7-Wm3Xn9-Rt5Hp2-Ub8Ld4-Fy6Gc1-Sj0-PMS'

export const TEST_TURNSTILE_SITE_KEY = 'unit-turnstile-site-key-01'
export const TEST_TURNSTILE_SECRET_KEY = 'unit-turnstile-secret-key-7Qm2Vx9Lp4'

export function pointWebsiteAt(pmsOrigin: string, serviceKey = TEST_SERVICE_KEY): void {
  vi.stubEnv('PMS_ORIGIN', pmsOrigin)
  vi.stubEnv('PMS_PUBLIC_SERVICE_KEY', serviceKey)
  vi.stubEnv('CANONICAL_ORIGIN', 'http://localhost:3000')
  vi.stubEnv('ALLOWED_HOSTS', 'localhost:3000')
  vi.stubEnv('TRUSTED_CLIENT_IP_HEADER', '')
  vi.stubEnv('BOOKING_ATTEMPT_SECRET', '')
  // Cặp khóa tổng hợp (không phải khóa thử): Siteverify do test giả lập, kiểm đủ hostname và action.
  vi.stubEnv('TURNSTILE_SITE_KEY', TEST_TURNSTILE_SITE_KEY)
  vi.stubEnv('TURNSTILE_SECRET_KEY', TEST_TURNSTILE_SECRET_KEY)
  resetServerConfigForTests()
  resetEtagStoreForTests()
}

export async function startMockWebsiteTarget(): Promise<MockPms> {
  const mock = await startMockPms({ serviceKey: TEST_SERVICE_KEY })
  pointWebsiteAt(mock.origin)
  return mock
}

export type CapturedLog = { level: string; text: string }

/** Chặn và ghi lại mọi đầu ra console trong test. */
export function captureLogs(): CapturedLog[] {
  const lines: CapturedLog[] = []
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] satisfies (keyof Console)[]) {
    vi.spyOn(console, level).mockImplementation((...values: unknown[]) => {
      lines.push({ level, text: values.map(String).join(' ') })
    })
  }
  return lines
}

/** Rút ngắn mọi timeout của adapter để test timeout chạy nhanh; trả về các giá trị adapter đã yêu cầu. */
export function shortenTimeouts(milliseconds: number): number[] {
  const requested: number[] = []
  const original = AbortSignal.timeout.bind(AbortSignal)
  vi.spyOn(AbortSignal, 'timeout').mockImplementation((value: number) => {
    requested.push(value)
    return original(milliseconds)
  })
  return requested
}

export type Loopback = {
  origin: string
  received: IncomingMessage[]
  close(): Promise<unknown>
}

export async function startLoopback(
  handler: (request: IncomingMessage, response: ServerResponse) => void,
): Promise<Loopback> {
  const received: IncomingMessage[] = []
  const server = createServer((request, response) => {
    received.push(request)
    handler(request, response)
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  if (address === null || typeof address === 'string') throw new Error('Không lấy được cổng')
  return {
    origin: `http://127.0.0.1:${address.port}`,
    received,
    close() {
      server.closeAllConnections()
      return new Promise((resolve) => server.close(resolve))
    },
  }
}

/** Origin loopback chắc chắn không có ai nghe: mở rồi đóng ngay. */
export async function closedOrigin(): Promise<string> {
  const server = await startLoopback(() => undefined)
  await server.close()
  return server.origin
}
