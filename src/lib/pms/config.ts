import 'server-only'
import { getServerConfig } from '@/lib/config/server'

/** Phần đầu đường dẫn cố định của hợp đồng công khai (không phải biến môi trường). */
export const PUBLIC_API_BASE_PATH = '/api/public/v1'

/** Trần kích thước thân JSON đọc từ PMS (FE-02/02 mục 3). Ảnh được truyền theo luồng, không đọc vào bộ nhớ. */
export const MAX_JSON_RESPONSE_BYTES = 2 * 1024 * 1024

/**
 * Timeout website → PMS, tính cả lúc đọc thân phản hồi.
 * `publishedRead`, `availabilityAndQuote`, `bookingMutation`: PO-3 (2026-11-27).
 * Các giá trị còn lại: thiết kế M0 đã nghiệm thu (FE-02/03 mục 5), cho operation PO-3 không nêu hạng mục.
 */
export const TIMEOUT_MS = {
  publishedRead: 5_000,
  availabilityAndQuote: 10_000,
  bookingMutation: 20_000,
  preview: 10_000,
  image: 15_000,
  reconcile: 10_000,
  manageBooking: 10_000,
  contactInquiry: 10_000,
}

/** Kết nối tới PMS. Nơi duy nhất của `lib/pms` đọc cấu hình; khóa dịch vụ không rời lớp transport. */
export function getPmsConnection(): { origin: string; serviceKey: string } {
  const config = getServerConfig()
  return { origin: config.pmsOrigin, serviceKey: config.pmsServiceKey }
}

/** Hợp đồng nội dung đa ngôn ngữ đang dùng (WEB-I18N-01). */
export function getLocalizationVersion(): 1 | 2 {
  return getServerConfig().pmsLocalizationVersion
}
