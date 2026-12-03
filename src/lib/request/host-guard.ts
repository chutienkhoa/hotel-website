// Đối chiếu `Host` và `X-Forwarded-Host` với `ALLOWED_HOSTS` (FE-09 M2). Hàm thuần, chạy được ở `proxy.ts`.
// Chỉ để từ chối: website không dùng các header này để dựng địa chỉ (URL tuyệt đối lấy từ canonical origin).

export type HostHeaders = { host: string | null; forwardedHost: string | null }

const withoutPort = (host: string): string => host.replace(/:\d+$/, '')

/**
 * `true` nếu có header nêu host ngoài danh sách. Header vắng thì bỏ qua (kiểm tra sức khỏe của Docker là yêu cầu
 * HTTP/1.0 không có `Host`). `X-Forwarded-Host` có thể là danh sách phân cách dấu phẩy: mọi mục đều phải thuộc
 * danh sách. Riêng `X-Forwarded-Host` được khớp cả theo tên miền không cổng: bộ tối ưu ảnh của Next.js tự gọi lại
 * `/media` với `X-Forwarded-Host` là tên miền không cổng và không có `Host` (đo ở Next.js 16.4.6).
 */
export function hostRejected(headers: HostHeaders, allowedHosts: readonly string[]): boolean {
  const allowed = new Set(allowedHosts)
  const allowedNames = new Set(allowedHosts.map(withoutPort))
  const normalize = (value: string) => value.trim().toLowerCase()
  const hostBad = headers.host !== null && !allowed.has(normalize(headers.host))
  const forwardedBad = (headers.forwardedHost?.split(',') ?? []).some((value) => {
    const host = normalize(value)
    return !allowed.has(host) && !allowedNames.has(host)
  })
  return hostBad || forwardedBad
}
