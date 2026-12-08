'use client'

// Cột phải của trang chi tiết (S04–S06): mã, tổng tiền, chính sách hủy và hành động. Nút hủy chỉ theo PMS.

import {
  ArrowRight,
  CircleCheck,
  CircleX,
  ClipboardList,
  CreditCard,
  LogOut,
  ShieldCheck,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, useState } from 'react'
import { LegalFallbackNotice } from '@/features/localization/LegalFallbackNotice'
import { Button, buttonClass } from '@/components/ui/Button'
import type { ManageBookingView } from '@/features/manage-booking/model'
import { Link } from '@/i18n/navigation'
import { Alert } from '../booking/Alert'
import { CopyButton } from '../booking/checkout/CopyButton'
import { CARD, Row, Title } from './blocks'

export function CodeCard({ reference, request }: { reference: string; request: boolean }) {
  const t = useTranslations('manageBooking.detail')
  const heading = useId()
  const label = t(request ? 'requestReference' : 'reference')
  return (
    <section aria-labelledby={heading} className={CARD}>
      <Title icon={ClipboardList} id={heading}>
        {label}
      </Title>
      <p className="mt-2 flex items-center justify-between gap-2 rounded-control bg-note-bg py-1 pr-1 pl-4">
        <span className="min-w-0 text-xl font-semibold tracking-wide text-heading [overflow-wrap:anywhere]">
          {reference}
        </span>
        <CopyButton value={reference} label={label} />
      </p>
    </section>
  )
}

export function TotalCard({ total, request }: { total: string; request: boolean }) {
  const t = useTranslations('manageBooking.detail')
  const heading = useId()
  return (
    <section aria-labelledby={heading} className={CARD}>
      <Title icon={CreditCard} id={heading}>
        {t(request ? 'requestTotalTitle' : 'totalTitle')}
      </Title>
      <dl className="mt-2">
        <Row label={t('total')} strong>
          {total}
        </Row>
      </dl>
    </section>
  )
}

/**
 * Điều khoản hủy khách đã chấp nhận (bản tiếng Việt của PMS). `eligibility`: câu về khả năng hủy trực tuyến; vắng
 * với Booking Request đang chờ (không có thao tác rút yêu cầu) và khi đang có lần hủy chưa rõ.
 */
export function PolicyCard({
  booking,
  eligibility,
}: {
  booking: ManageBookingView
  eligibility?: 'available' | 'unavailable'
}) {
  const t = useTranslations('manageBooking.policy')
  const [open, setOpen] = useState(false)
  const heading = useId()
  const content = useId()
  const { policy } = booking.cancellation
  return (
    <section aria-labelledby={heading} className={CARD}>
      <Title icon={ShieldCheck} id={heading}>
        {t('title')}
      </Title>
      {eligibility === 'available' ? (
        <>
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-success-bg px-3 py-1 text-sm font-semibold text-success-fg">
            <CircleCheck aria-hidden className="size-4" />
            {t('available')}
          </p>
          <p className="mt-2 text-[15px]">{t('availableText')}</p>
        </>
      ) : null}
      {eligibility === 'unavailable' ? (
        <p className="mt-2 text-[15px]">{t('unavailable')}</p>
      ) : null}
      {policy ? (
        <>
          <button
            type="button"
            aria-expanded={open}
            aria-controls={content}
            onClick={() => setOpen(!open)}
            className={buttonClass({ variant: 'secondary' }, 'mt-3 w-full cursor-pointer')}
          >
            {t(open ? 'hide' : 'show')}
          </button>
          <div id={content} hidden={!open} className="mt-3 text-[15px]">
            <LegalFallbackNotice lang={policy.lang} />
            <p lang={policy.lang} className="[overflow-wrap:anywhere] whitespace-pre-line">
              {policy.text}
            </p>
          </div>
        </>
      ) : (
        <p className="mt-2 text-[15px]">{t('none')}</p>
      )}
    </section>
  )
}

export function Actions({
  canCancel,
  cancelWait,
  onCancel,
  viewRooms,
  closing,
  closeDisabled,
  closeFailed,
  onClose,
}: {
  canCancel: boolean
  /** Giây còn phải chờ sau khi bị giới hạn. */
  cancelWait: number
  onCancel: () => void
  viewRooms: boolean
  closing: boolean
  closeDisabled: boolean
  closeFailed: boolean
  onClose: () => void
}) {
  const t = useTranslations('manageBooking.actions')
  return (
    <div className={`${CARD} space-y-3`}>
      {canCancel ? (
        <Button size="lg" className="w-full" disabled={cancelWait > 0} onClick={onCancel}>
          <CircleX aria-hidden className="size-5" />
          {cancelWait > 0 ? t('retryAfter', { seconds: cancelWait }) : t('cancel')}
        </Button>
      ) : null}
      {viewRooms ? (
        <Link href="/rooms" className={buttonClass({ size: 'lg' }, 'w-full')}>
          {t('viewRooms')}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      ) : null}
      <CloseButton closing={closing} disabled={closeDisabled} onClose={onClose} />
      <p className="text-center text-sm text-muted">{t('closeNote')}</p>
      {closeFailed ? <Alert tone="warning" size="base" announce title={t('closeFailed')} /> : null}
    </div>
  )
}

export function CloseButton({
  closing,
  disabled,
  onClose,
  className = 'w-full',
}: {
  closing: boolean
  disabled: boolean
  onClose: () => void
  className?: string
}) {
  const t = useTranslations('manageBooking.actions')
  return (
    <Button
      variant="secondary"
      size="lg"
      busy={closing}
      disabled={disabled}
      className={className}
      onClick={onClose}
    >
      <LogOut aria-hidden className="size-5" />
      {t('close')}
    </Button>
  )
}
