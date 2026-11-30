import { useTranslations } from 'next-intl'
import { StatusBadge, type BadgeTone } from '@/components/ui/StatusBadge'
import type { ManageDetailResponse } from '@/lib/pms'

export type BookingStatus = ManageDetailResponse['booking']['status']

/**
 * Bảng nhãn cho đủ 8 trạng thái của hợp đồng (K-11, G5-47). Màu theo M05 và M07; hủy dùng xám (DV-13).
 * `Record` làm typecheck thất bại khi hợp đồng thêm trạng thái.
 */
export const BOOKING_STATUS_TONE: Record<BookingStatus, BadgeTone> = {
  PENDING_APPROVAL: 'warning',
  CONFIRMED: 'success',
  REJECTED: 'error',
  CANCELLED: 'neutral',
  EXPIRED: 'info',
  CHECKED_IN: 'success',
  CHECKED_OUT: 'neutral',
  NO_SHOW: 'neutral',
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const t = useTranslations('booking.status')
  return <StatusBadge tone={BOOKING_STATUS_TONE[status]}>{t(status)}</StatusBadge>
}
