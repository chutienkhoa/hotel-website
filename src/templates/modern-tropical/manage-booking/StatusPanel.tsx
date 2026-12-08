'use client'

// Dải trạng thái đầu cột chính (S04–S07, S09). Câu chữ theo cách trình bày suy từ dữ liệu PMS; nhãn trạng thái của
// PMS nằm ở khối thông tin đặt phòng. Không lý do từ chối, người hủy hay hạn xử lý.

import { Ban, CalendarX, Check, CircleX, Clock, TriangleAlert, type LucideIcon } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { classNames } from '@/components/ui/class-names'
import type { ManagePresentation } from '@/features/manage-booking/model'
import { useArrival } from '../booking/checkout/parts'

type Tone = 'success' | 'warning' | 'error' | 'neutral' | 'info'

const TONES: Record<Tone, { box: string; mark: string; title: string }> = {
  success: { box: 'bg-success-bg/60', mark: 'bg-success-fg', title: 'text-success-fg' },
  warning: { box: 'bg-warning-bg/70', mark: 'bg-warning-fg', title: 'text-warning-fg' },
  error: { box: 'bg-error-bg/60', mark: 'bg-error-fg', title: 'text-error-fg' },
  neutral: { box: 'bg-neutral-bg', mark: 'bg-neutral-fg', title: 'text-neutral-fg' },
  info: { box: 'bg-info-bg', mark: 'bg-info-fg', title: 'text-info-fg' },
}

const LOOK: Record<ManagePresentation | 'cancel-success', { tone: Tone; icon: LucideIcon }> = {
  'request-waiting': { tone: 'warning', icon: Clock },
  'request-overdue': { tone: 'warning', icon: TriangleAlert },
  confirmed: { tone: 'success', icon: Check },
  'deposit-awaiting': { tone: 'success', icon: Check },
  'deposit-grace': { tone: 'warning', icon: TriangleAlert },
  'deposit-cancel-pending': { tone: 'warning', icon: TriangleAlert },
  'deposit-paid': { tone: 'success', icon: Check },
  rejected: { tone: 'error', icon: CircleX },
  expired: { tone: 'info', icon: CalendarX },
  cancelled: { tone: 'neutral', icon: Ban },
  'cancelled-deposit-timeout': { tone: 'neutral', icon: Ban },
  'checked-in': { tone: 'success', icon: Check },
  'checked-out': { tone: 'neutral', icon: Check },
  'no-show': { tone: 'neutral', icon: Ban },
  'cancel-success': { tone: 'success', icon: Check },
}

export function StatusPanel({
  view,
  hotelName,
}: {
  view: ManagePresentation | 'cancel-success'
  hotelName: string
}) {
  const t = useTranslations('manageBooking.status')
  const { tone, icon: Icon } = LOOK[view]
  const style = TONES[tone]
  return (
    <div className={classNames('flex gap-4 rounded-panel p-4', style.box)}>
      <span
        className={classNames(
          'flex size-9 shrink-0 items-center justify-center rounded-full text-surface-card',
          style.mark,
        )}
      >
        <Icon aria-hidden className="size-5" strokeWidth={2.4} />
      </span>
      <div className="min-w-0">
        <h2 className={classNames('text-xl text-balance break-words', style.title)}>
          {t(`${view}.title`)}
        </h2>
        <p className="text-[15px] break-words">{t(`${view}.text`, { hotel: hotelName })}</p>
      </div>
    </div>
  )
}

/** Hủy thành công vừa xuất hiện thay hộp xác nhận: được đọc lên và nhận focus. */
export function CancelSuccess({ hotelName }: { hotelName: string }) {
  const region = useArrival<HTMLDivElement>()
  return (
    <div ref={region} tabIndex={-1} role="status" className="rounded-panel outline-none">
      <StatusPanel view="cancel-success" hotelName={hotelName} />
    </div>
  )
}
