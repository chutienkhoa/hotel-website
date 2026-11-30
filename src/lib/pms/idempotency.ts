import 'server-only'
import { randomBytes } from 'node:crypto'

/**
 * Khóa cho MỘT ý định mới của khách: 32 byte ngẫu nhiên, base64url (43 ký tự).
 *
 * Adapter không bao giờ tự gọi hàm này: `submitBooking` và `cancelManageBooking` bắt buộc nhận khóa từ
 * người gọi. Người gọi giữ khóa cùng ý định (FE-07); khi kết quả chưa rõ, đối soát và chỉ gửi lại bằng
 * CÙNG khóa, cùng nội dung. Khóa là bí mật: không log, không đưa ra trình duyệt.
 */
export function newIdempotencyKey(): string {
  return randomBytes(32).toString('base64url')
}
