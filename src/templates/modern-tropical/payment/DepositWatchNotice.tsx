'use client'

// Dòng trạng thái của việc tự kiểm tra cọc (PMS-SEPAY D8, M6), dùng chung cho thẻ cọc của Kết quả đặt phòng và Quản lý
// đặt phòng. Gọn, nằm trong thẻ cọc sẵn có: không đổi bố cục thẻ. Không bao giờ nói đã nhận tiền hay thanh toán thất
// bại; chỉ PMS nói điều đó qua trạng thái cọc. Khi đã dừng thì nhắc không chuyển khoản lại và giữ nút kiểm tra.

import { RefreshCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import type { WatchView } from '@/features/payment/client/deposit-watch'

function CheckButton({
  busy,
  wait,
  onCheck,
}: {
  busy: boolean
  wait: number
  onCheck: () => void
}) {
  const t = useTranslations('payment.depositWatch')
  return (
    <Button
      variant="text"
      // Ô bấm cao 45 px như mọi nút; lề âm để dòng không cao thêm và chữ thẳng mép phải.
      className="-my-2 -mr-3 shrink-0"
      busy={busy}
      disabled={wait > 0}
      onClick={onCheck}
    >
      <RefreshCw aria-hidden className="size-4" />
      {wait > 0 ? t('retryAfter', { seconds: wait }) : t('check')}
    </Button>
  )
}

export function DepositWatchNotice({
  view,
  busy,
  onCheck,
}: {
  view: WatchView
  /** Đang có lần kiểm tra do khách bấm. */
  busy: boolean
  onCheck: () => void
}) {
  const t = useTranslations('payment.depositWatch')
  const wait = useSecondsLeft(view.state === 'stopped' ? view.retry : undefined)
  if (view.state === 'off') return null

  const active = view.state === 'checking' || view.state === 'elsewhere'
  const stopped = view.state === 'stopped' && view.reason !== 'unsupported' ? view : undefined
  const message =
    view.state === 'stopped'
      ? view.reason === 'unsupported'
        ? t('manual')
        : view.reason === 'ended'
          ? t('ended')
          : t('failed')
      : t(view.state)

  return (
    <div
      role="status"
      data-testid="deposit-watch"
      data-state={view.state === 'stopped' ? `stopped-${view.reason}` : view.state}
      className={classNames(
        'mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-control px-3 py-2 text-[15px]',
        stopped ? 'bg-note-bg' : 'bg-neutral-bg/60 text-muted',
      )}
    >
      <div className="flex min-w-0 items-start gap-2">
        {active ? (
          <span aria-hidden className="relative mt-[7px] flex size-2.5 shrink-0">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/50 motion-reduce:animate-none" />
            <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
          </span>
        ) : null}
        <p className="min-w-0">
          {stopped ? <strong className="block font-semibold">{message}</strong> : message}
          {stopped ? <span className="block">{t('noDuplicate')}</span> : null}
        </p>
      </div>
      <CheckButton busy={busy} wait={wait} onCheck={onCheck} />
    </div>
  )
}
