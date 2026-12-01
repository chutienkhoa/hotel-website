import 'server-only'
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto'
import { getServerConfig } from '@/lib/config/server'

// Mật mã của lần đặt phòng (ADR 034) và của phiên quản lý đặt phòng (ADR 035). Từ `BOOKING_ATTEMPT_SECRET` suy ra
// khóa riêng cho từng việc (HKDF-SHA256): niêm phong báo giá, mã hóa cookie (AES-256-GCM) và suy khóa chống lặp
// (HMAC-SHA256). Chưa cấu hình bí mật thì mọi hàm trả `undefined`: người gọi đóng cửa, không lùi về bản không mã hóa.

export type SealPurpose = 'quote' | 'attempt' | 'manage-session'
type Purpose = SealPurpose | 'idempotency' | 'manage-cancel'

/**
 * Nhãn dẫn xuất khóa: mỗi việc một nhãn, nên khóa của việc này không mở được dữ liệu của việc kia. Đổi nhãn đang
 * dùng làm mất hiệu lực cookie và báo giá đang mở.
 */
const LABEL: Record<Purpose, string> = {
  quote: 'booking:quote:v1',
  attempt: 'booking:attempt:v1',
  idempotency: 'booking:idempotency:v1',
  'manage-session': 'manage-booking:session:v1',
  'manage-cancel': 'manage-booking:cancel-key:v1',
}

const IV_BYTES = 12
const TAG_BYTES = 16
const CIPHER = 'aes-256-gcm'
const TOKEN = /^[A-Za-z0-9_-]+$/

function keyFor(purpose: Purpose): Buffer | undefined {
  const secret = getServerConfig().bookingAttemptSecret
  if (secret === undefined) return undefined
  return Buffer.from(hkdfSync('sha256', secret, 'hotel-website', LABEL[purpose], 32))
}

export const attemptSecretConfigured = (): boolean =>
  getServerConfig().bookingAttemptSecret !== undefined

/** JSON → `iv | dữ liệu mã hóa | thẻ xác thực`, base64url. Mục đích đi vào dữ liệu xác thực kèm (AAD). */
export function seal(purpose: SealPurpose, value: unknown): string | undefined {
  const key = keyFor(purpose)
  if (!key) return undefined
  const iv = randomBytes(IV_BYTES)
  const cipher = createCipheriv(CIPHER, key, iv, { authTagLength: TAG_BYTES })
  cipher.setAAD(Buffer.from(purpose))
  const body = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
  return Buffer.concat([iv, body, cipher.getAuthTag()]).toString('base64url')
}

/** `undefined` khi chuỗi bị sửa, sai mục đích, sai bí mật hoặc không đúng dạng. */
export function unseal(purpose: SealPurpose, token: string): unknown {
  const key = keyFor(purpose)
  if (!key || !TOKEN.test(token)) return undefined
  const bytes = Buffer.from(token, 'base64url')
  if (bytes.length <= IV_BYTES + TAG_BYTES) return undefined
  try {
    const decipher = createDecipheriv(CIPHER, key, bytes.subarray(0, IV_BYTES), {
      authTagLength: TAG_BYTES,
    })
    decipher.setAAD(Buffer.from(purpose))
    decipher.setAuthTag(bytes.subarray(bytes.length - TAG_BYTES))
    const text = Buffer.concat([
      decipher.update(bytes.subarray(IV_BYTES, bytes.length - TAG_BYTES)),
      decipher.final(),
    ]).toString('utf8')
    const value: unknown = JSON.parse(text)
    return value
  } catch {
    return undefined
  }
}

/**
 * Khóa chống đặt trùng của MỘT báo giá: server tự suy, cùng báo giá luôn ra cùng khóa. Nhờ vậy hai tab, cookie bị
 * ghi đè hay website khởi động lại không thể tạo khóa thứ hai cho cùng báo giá (PMS không đánh dấu báo giá đã
 * dùng). Khóa là bí mật: không log, không đưa ra trình duyệt.
 */
export function idempotencyKeyFor(quoteId: string): string | undefined {
  const key = keyFor('idempotency')
  return key && createHmac('sha256', key).update(quoteId.toLowerCase()).digest('base64url')
}

/**
 * Khóa chống lặp của MỘT lần hủy trong phiên quản lý đặt phòng (ADR 035): cùng phiên và cùng `nonce` luôn ra cùng
 * khóa, nên gửi lại khi chưa rõ kết quả được PMS trả lại câu trả lời cũ. Khóa là bí mật.
 */
export function manageCancelKeyFor(sessionToken: string, nonce: string): string | undefined {
  const key = keyFor('manage-cancel')
  return key && createHmac('sha256', key).update(`${nonce}\n${sessionToken}`).digest('base64url')
}
