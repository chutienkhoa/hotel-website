'use client'

// Hộp xác nhận hủy (S08). Chỉ mở từ nút "Hủy đặt phòng" hoặc "Gửi lại yêu cầu hủy". Hiện đúng đặt phòng sẽ hủy, điều
// khoản đã chấp nhận và cảnh báo chuyển khoản (BE-20 Q-1); không phí, hoàn tiền hay hạn hủy. Đang gửi thì không đóng
// được. `<dialog>` gốc giữ focus bên trong và trả focus về nút đã mở.

import { BedDouble, CalendarDays, Coins, Info, Ticket, Trash2, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { LegalFallbackNotice } from '@/features/localization/LegalFallbackNotice'
import { Button } from '@/components/ui/Button'
import type { ManageBookingView } from '@/features/manage-booking/model'

function Fact({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Ticket
  label: string
  children: ReactNode
}) {
  return (
    <div className="grid grid-cols-[1.25rem_minmax(0,1fr)] items-start gap-x-3 py-2 min-[22.5rem]:grid-cols-[1.25rem_minmax(0,6.5rem)_minmax(0,1fr)] sm:grid-cols-[1.25rem_minmax(0,8rem)_minmax(0,1fr)]">
      <Icon aria-hidden className="mt-0.5 size-5 text-primary" strokeWidth={1.6} />
      <dt className="text-[15px] text-muted">{label}</dt>
      <dd className="col-start-2 min-w-0 font-semibold [overflow-wrap:anywhere] min-[22.5rem]:col-start-3">
        {children}
      </dd>
    </div>
  )
}

export function CancelDialog({
  open,
  busy,
  reference,
  booking,
  onKeep,
  onConfirm,
}: {
  open: boolean
  busy: boolean
  reference: string
  /** Vắng khi gửi lại mà không đọc được chi tiết: chỉ còn mã đặt phòng. */
  booking?: ManageBookingView
  onKeep: () => void
  onConfirm: () => void
}) {
  const t = useTranslations('manageBooking.cancel')
  const ui = useTranslations('ui')
  const ref = useRef<HTMLDialogElement>(null)
  const keep = useRef<HTMLButtonElement>(null)
  const title = useId()
  const question = useId()
  const policyTitle = useId()

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
      // Mặc định ở lựa chọn giữ đặt phòng.
      keep.current?.focus()
    }
    if (!open && dialog.open) dialog.close()
  }, [open])

  const policy = booking?.cancellation.policy

  return (
    <dialog
      ref={ref}
      aria-labelledby={title}
      aria-describedby={question}
      onClose={() => {
        // Trình duyệt vẫn có thể đóng hộp khi bấm Escape lần hai: đang gửi thì mở lại.
        if (open && busy) ref.current?.showModal()
        else onKeep()
      }}
      onCancel={(event) => {
        if (busy) event.preventDefault()
      }}
      onKeyDown={(event) => {
        if (busy && event.key === 'Escape') event.preventDefault()
      }}
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[min(39rem,calc(100%-1.5rem))] flex-col overflow-hidden rounded-card bg-surface-card text-text shadow-panel backdrop:bg-footer/50 open:flex"
    >
      {/* Nội dung chỉ dựng khi hộp mở. */}
      {open ? (
        <>
          {/* Phần đọc cuộn riêng; hai nút luôn nhìn thấy, nên focus mặc định không cuộn mất tiêu đề. */}
          <div className="min-h-0 overflow-y-auto px-4 pt-4 md:px-8 md:pt-8">
            <div className="relative flex flex-col items-center text-center">
              <button
                type="button"
                disabled={busy}
                onClick={onKeep}
                aria-label={ui('close')}
                className="absolute -top-1 -right-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-control disabled:cursor-default disabled:text-muted"
              >
                <X aria-hidden className="size-5" />
              </button>
              <span className="flex size-12 items-center justify-center rounded-full bg-error-bg text-danger-strong md:size-16">
                <Trash2 aria-hidden className="size-6 md:size-8" strokeWidth={1.6} />
              </span>
              <h2 id={title} className="mt-3 text-2xl text-balance md:text-[1.75rem]">
                {t('title')}
              </h2>
              <p id={question} className="mt-1 text-balance">
                {t('question')}
              </p>
            </div>
            <dl className="mt-4 divide-y divide-border-soft rounded-panel bg-note-bg px-4 py-1">
              <Fact icon={Ticket} label={t('reference')}>
                {reference}
              </Fact>
              {booking ? (
                <>
                  <Fact icon={BedDouble} label={t('room')}>
                    <ul>
                      {booking.rooms.map((room, index) => (
                        <li key={index}>
                          {room.quantity > 1 ? `${room.name} × ${room.quantity}` : room.name}
                        </li>
                      ))}
                    </ul>
                  </Fact>
                  <Fact icon={CalendarDays} label={t('stay')}>
                    {t('stayValue', {
                      checkIn: booking.stay.checkInText,
                      checkOut: booking.stay.checkOutText,
                      nights: booking.stay.nights,
                    })}
                  </Fact>
                  <Fact icon={Coins} label={t('total')}>
                    <span className="text-lg">{booking.total}</span>
                  </Fact>
                </>
              ) : null}
            </dl>
            <section className="mt-3 flex gap-3 rounded-panel bg-warning-bg p-4 text-warning-fg">
              <Info aria-hidden className="mt-0.5 size-6 shrink-0" strokeWidth={1.6} />
              <div className="min-w-0">
                <h3 className="font-body text-base leading-normal font-semibold">
                  {t('warningTitle')}
                </h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-[15px] leading-normal">
                  <li>{t('policyApplies')}</li>
                  <li>{t('transferWarning')}</li>
                  <li>{t('irreversible')}</li>
                </ul>
              </div>
            </section>
            <section className="mt-3 pb-1">
              <h3 id={policyTitle} className="font-body text-base leading-normal font-semibold">
                {t('policyTitle')}
              </h3>
              <LegalFallbackNotice lang={policy?.lang} />
              {policy ? (
                // Điều khoản dài cuộn trong khung riêng; khung nhận focus để cuộn được bằng bàn phím.
                <div
                  role="region"
                  aria-labelledby={policyTitle}
                  tabIndex={0}
                  className="mt-1 max-h-32 overflow-y-auto rounded-control border border-border-soft p-3 text-[15px] leading-normal [overflow-wrap:anywhere] whitespace-pre-line"
                >
                  <p lang={policy.lang}>{policy.text}</p>
                </div>
              ) : (
                <p className="mt-1 text-[15px]">{t('policyNone')}</p>
              )}
            </section>
          </div>
          <div className="grid gap-3 px-4 pt-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:px-8">
            <button
              ref={keep}
              type="button"
              disabled={busy}
              onClick={onKeep}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-control border border-primary px-6 py-2.5 text-base font-semibold text-primary hover:bg-note-bg disabled:cursor-not-allowed disabled:border-neutral-bg disabled:bg-neutral-bg disabled:text-muted"
            >
              {t('back')}
            </button>
            <Button variant="danger" size="lg" busy={busy} onClick={onConfirm}>
              <Trash2 aria-hidden className="size-5" />
              {t('confirm')}
            </Button>
          </div>
          <p
            role="status"
            className="px-4 pt-2 pb-4 text-center text-[15px] empty:pt-4 empty:pb-0 md:px-8 md:empty:pt-7"
          >
            {busy ? t('busy') : ''}
          </p>
        </>
      ) : null}
    </dialog>
  )
}
