import 'server-only'
import { headers } from 'next/headers'
import { getServerConfig } from '@/lib/config/server'
import type { PmsRequestContext } from '@/lib/pms'
import { readClientIp, type ClientIp } from './client-ip'

// Ngữ cảnh PMS của request đang xử lý (FE-06.1, ADR 032). Địa chỉ khách chỉ dùng để PMS và website đếm theo
// khách; không ghi vào log, phản hồi hay URL.

const reported = new Set<ClientIp['state']>()

/** Cảnh báo lỗi cấu hình proxy, mỗi loại một lần cho mỗi bản nạp module của server; không kèm giá trị nào. */
function report(state: 'missing' | 'invalid'): void {
  if (reported.has(state)) return
  reported.add(state)
  console.warn(JSON.stringify({ event: 'client_ip_unavailable', reason: state }))
}

/**
 * Địa chỉ khách của một request. `expected: false` cho nơi request có thể đến hợp lệ mà không qua proxy (bộ tối ưu
 * ảnh của Next.js gọi route ảnh không kèm header của khách), nên vắng header không phải lỗi cấu hình.
 */
export function clientIpOf(
  requestHeaders: Pick<Headers, 'get'>,
  { expected = true }: { expected?: boolean } = {},
): ClientIp {
  const client = readClientIp(requestHeaders, getServerConfig().trustedClientIpHeader)
  if (client.state === 'invalid' || (client.state === 'missing' && expected)) report(client.state)
  return client
}

/** Ngữ cảnh PMS cho Route Handler. Không xác định được khách thì không gửi địa chỉ nào. */
export function pmsContextFrom(
  requestHeaders: Pick<Headers, 'get'>,
  options?: { expected?: boolean },
): PmsRequestContext {
  const client = clientIpOf(requestHeaders, options)
  return client.state === 'known' ? { clientIp: client.ip } : {}
}

/** Ngữ cảnh PMS khi dựng trang (Server Component, metadata, sitemap). */
export async function pagePmsContext(): Promise<PmsRequestContext> {
  if (getServerConfig().trustedClientIpHeader === undefined) return {}
  return pmsContextFrom(await headers())
}

/** Chỉ dùng trong test. */
export function resetClientIpReportsForTests(): void {
  reported.clear()
}
