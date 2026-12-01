import 'server-only'
import { clientIpOf } from '@/lib/request/pms-context'
import { createRateLimiter, UNKNOWN_CLIENT, type Rule, type Slot } from '@/lib/request/rate-limit'

// Giới hạn của các cửa quản lý đặt phòng (FE-08/02 mục 10): bộ đếm riêng, không dùng chung lượt với đặt phòng. Theo
// khách không cao hơn mức của PMS (tra cứu 5, đổi liên kết 10, hủy 10 mỗi phút). Không thay giới hạn nào của PMS.

export type ManageOperation = 'lookup' | 'exchange' | 'detail' | 'cancel'

const MINUTE = 60_000
const HOUR = 3_600_000

export const MANAGE_CLIENT_RULES: Record<ManageOperation, readonly Rule[]> = {
  lookup: [
    { limit: 5, windowMs: MINUTE },
    { limit: 20, windowMs: HOUR },
  ],
  exchange: [{ limit: 10, windowMs: MINUTE }],
  detail: [{ limit: 20, windowMs: MINUTE }],
  cancel: [{ limit: 5, windowMs: MINUTE }],
}

/**
 * Cả website: tối đa 30 + 30 + 30 + 15 × 2 (đọc chi tiết rồi hủy) = 120 lời gọi PMS mỗi phút. Cộng 395 của đặt phòng
 * là 515, dưới trần 600 của khóa dịch vụ; còn 85 cho việc xem trang.
 */
export const MANAGE_SYSTEM_RULES: Record<ManageOperation, readonly Rule[]> = {
  lookup: [{ limit: 30, windowMs: MINUTE }],
  exchange: [{ limit: 30, windowMs: MINUTE }],
  detail: [{ limit: 30, windowMs: MINUTE }],
  cancel: [{ limit: 15, windowMs: MINUTE }],
}

const createLimiter = () =>
  createRateLimiter<ManageOperation>({
    clientRules: MANAGE_CLIENT_RULES,
    systemRules: MANAGE_SYSTEM_RULES,
  })

let limiter = createLimiter()

/** Lấy lượt cho request đang xử lý, theo địa chỉ khách do proxy tin cậy đặt. */
export function takeManageSlot(
  operation: ManageOperation,
  requestHeaders: Pick<Headers, 'get'>,
): Slot {
  const client = clientIpOf(requestHeaders)
  return limiter.take(operation, client.state === 'known' ? client.limitKey : UNKNOWN_CLIENT)
}

/** Chỉ dùng trong test. */
export function resetManageLimitsForTests(): void {
  limiter = createLimiter()
}
