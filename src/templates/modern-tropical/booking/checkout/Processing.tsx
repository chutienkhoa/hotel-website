'use client'

// Đang gửi đặt phòng, hoặc đang hỏi lại kết quả (Cổng 5: S4). Không phần trăm, không cam kết thời gian, không nút
// gửi lại hay chỉnh sửa; trang không tự gửi lại.

import { LoaderCircle } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Notes, useArrival } from './parts'
import { StepPage, type Checkout } from './shared'

export function Processing({ checkout, checking }: { checkout: Checkout; checking: boolean }) {
  const t = useTranslations('booking.checkout')
  const request = checkout.flow.sent?.quote?.bookingMode === 'REQUEST'
  const heading = useArrival<HTMLHeadingElement>()
  const title = checking
    ? t('processing.checkingTitle')
    : t(request ? 'processing.sendingRequestTitle' : 'processing.sendingTitle')
  return (
    <StepPage
      title={t(checking ? 'pageTitle.result' : 'pageTitle.booking')}
      step="result"
      rooms={checkout.roomsHref}
    >
      <div className="mt-5 flex flex-col items-center rounded-panel border border-border-soft bg-surface-card px-4 py-10 text-center md:px-8 md:py-14">
        <LoaderCircle
          aria-hidden
          className="size-24 text-primary motion-safe:animate-spin"
          strokeWidth={1.2}
        />
        <div role="status">
          <h2 ref={heading} tabIndex={-1} className="mt-6 text-2xl outline-none md:text-3xl">
            {title}
          </h2>
          <p className="mx-auto mt-3 max-w-xl">
            {t(checking ? 'processing.checkingDescription' : 'processing.description')}
          </p>
        </div>
        <p className="mx-auto mt-2 max-w-xl text-balance">
          {t(checking ? 'processing.checkingKeep' : 'processing.keepOpen')}
        </p>
        {checking ? null : (
          <div className="mt-8 w-full max-w-xl">
            <Notes title={t('review.importantTitle')} items={[t('processing.note')]} />
          </div>
        )}
      </div>
    </StepPage>
  )
}
