// Đối chiếu `Host` và `X-Forwarded-Host` với `ALLOWED_HOSTS` (FE-09 M2). Hàm thuần, chạy được ở `proxy.ts`.
// Chỉ để từ chối: website không dùng các header này để dựng địa chỉ (URL tuyệt đối lấy từ canonical origin).

export type HostHeaders = { host: string | null; forwardedHost: string | null }

/**
 * `true` nếu có header nêu host ngoài danh sách. Cả hai header khớp đúng nguyên giá trị (gồm cổng), không phân biệt
 * hoa thường. Header vắng thì bỏ qua (kiểm tra sức khỏe của Docker là yêu cầu HTTP/1.0 không có `Host`).
 * `X-Forwarded-Host` có thể là danh sách phân cách dấu phẩy: mọi mục đều phải thuộc danh sách. Lời gọi lại nội bộ
 * của bộ tối ưu ảnh do `proxy.ts` nhận diện, không nới quy tắc ở đây (STG-WEB-BUG-05).
 */
export function hostRejected(headers: HostHeaders, allowedHosts: readonly string[]): boolean {
  const allowed = new Set(allowedHosts)
  const normalize = (value: string) => value.trim().toLowerCase()
  const hostBad = headers.host !== null && !allowed.has(normalize(headers.host))
  const forwardedBad = (headers.forwardedHost?.split(',') ?? []).some(
    (value) => !allowed.has(normalize(value)),
  )
  return hostBad || forwardedBad
}
