// Địa chỉ khách do reverse proxy tin cậy đặt (FE-06.1, ADR 032). Module thuần: không đọc cấu hình, không ghi
// log. Chỉ đọc ĐÚNG header được cấu hình; không bao giờ đọc `X-Forwarded-For`, `Forwarded` hay header khác.
import { isIP } from 'node:net'

export type ClientIp =
  /** Chưa cấu hình header: website không đọc địa chỉ nào. */
  | { state: 'off' }
  /** Đã cấu hình nhưng request không mang header. */
  | { state: 'missing' }
  /** Header không phải đúng một địa chỉ IP (nhiều giá trị, có cổng, tên miền, zone). */
  | { state: 'invalid' }
  /** `ip`: giá trị gửi tới PMS. `limitKey`: khóa giới hạn của website (IPv6 gộp theo `/64`). */
  | { state: 'known'; ip: string; limitKey: string }

/** Tám nhóm của một địa chỉ IPv6 hợp lệ; bộ phân tích URL đưa mọi cách viết (kể cả đuôi IPv4) về nhóm hex. */
function ipv6Groups(canonical: string): number[] {
  const [head = '', tail] = canonical.split('::')
  const parse = (part: string) =>
    part === '' ? [] : part.split(':').map((group) => Number.parseInt(group, 16))
  const left = parse(head)
  if (tail === undefined) return left
  const right = parse(tail)
  return [...left, ...Array<number>(8 - left.length - right.length).fill(0), ...right]
}

function knownIpv4(ip: string): ClientIp {
  return { state: 'known', ip, limitKey: `4:${ip}` }
}

export function readClientIp(
  headers: Pick<Headers, 'get'>,
  headerName: string | undefined,
): ClientIp {
  if (headerName === undefined) return { state: 'off' }
  const value = headers.get(headerName)
  if (value === null) return { state: 'missing' }
  const family = value.includes('%') ? 0 : isIP(value)
  if (family === 4) return knownIpv4(value)
  if (family !== 6) return { state: 'invalid' }

  const canonical = new URL(`http://[${value}]/`).hostname.slice(1, -1)
  const groups = ipv6Groups(canonical)
  // `::ffff:a.b.c.d` là chính khách IPv4 đó: một khách không được có hai bộ đếm.
  if (groups.slice(0, 5).every((group) => group === 0) && groups[5] === 0xffff) {
    const [high = 0, low = 0] = groups.slice(6)
    return knownIpv4([high >> 8, high & 0xff, low >> 8, low & 0xff].join('.'))
  }
  const network = groups.slice(0, 4).map((group) => group.toString(16))
  return { state: 'known', ip: canonical, limitKey: `6:${network.join(':')}/64` }
}
