'use client'

// Kỳ nghỉ đã gửi, trên trang kết quả và trang khôi phục (S5, S6, S10): chỉ khi trang còn nhớ báo giá đã gửi, đúng
// ngôn ngữ. Mọi chữ và số tiền lấy từ báo giá hoặc kết quả của PMS. Không có thông tin của khách.

import { useTranslations } from 'next-intl'
import { useId } from 'react'
import type { BookingHandoff } from '@/features/booking/handoff'
import type { RoomFacts } from '@/features/booking/view-model'
import { RoomLines, StayFacts } from './BookingSummary'
import { PANEL, PANEL_TITLE } from './parts'

export function TotalRow({ label, total }: { label: string; total: string }) {
  return (
    <p className="flex flex-wrap items-baseline justify-between gap-2 rounded-control bg-note-bg px-3.5 py-3 font-semibold text-primary">
      <span>{label}</span>
      <b className="text-[22px] break-all">{total}</b>
    </p>
  )
}

export function StaySummary({
  quote,
  facts,
  totalLabel,
  total,
  note,
}: {
  quote: BookingHandoff
  facts: Record<string, RoomFacts>
  totalLabel: string
  total: string
  /** Một câu dưới tổng tiền, ví dụ "Không yêu cầu đặt cọc.". */
  note?: string
}) {
  const t = useTranslations('booking.checkout.summary')
  const heading = useId()
  return (
    <section aria-labelledby={heading} className={`${PANEL} text-left text-base leading-normal`}>
      <h2 id={heading} className={PANEL_TITLE}>
        {t('title')}
      </h2>
      <div className="mt-2">
        <RoomLines handoff={quote} facts={facts} compact />
        <StayFacts stay={quote.stay} review />
        <TotalRow label={totalLabel} total={total} />
        {note ? <p className="mt-3">{note}</p> : null}
      </div>
    </section>
  )
}
