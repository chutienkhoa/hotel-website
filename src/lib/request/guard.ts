import 'server-only'
import { getServerConfig } from '@/lib/config/server'

// Kiểm tại biên cho các cửa `POST` cùng origin của website (liên hệ, tìm phòng, báo giá).

/**
 * Chỉ nhận lời gọi từ trang của chính website: `Origin` phải là một host đã cấu hình với scheme của canonical
 * origin. Không dùng header `Host` của request.
 */
export function sameSite(request: Request): boolean {
  const { canonicalOrigin, allowedHosts } = getServerConfig()
  const scheme = new URL(canonicalOrigin).protocol
  const origin = request.headers.get('origin')
  return origin !== null && allowedHosts.some((host) => origin === `${scheme}//${host}`)
}

export const isJson = (request: Request): boolean =>
  /^application\/json\s*(;|$)/i.test(request.headers.get('content-type') ?? '')

/** Đọc thân theo luồng và dừng ngay khi quá cỡ: `undefined`. */
export async function readBody(request: Request, maxBytes: number): Promise<string | undefined> {
  const reader = request.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      return undefined
    }
    text += decoder.decode(value, { stream: true })
  }
}
