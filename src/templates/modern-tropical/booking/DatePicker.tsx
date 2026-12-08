'use client'

// Bộ chọn khoảng ngày (S2, G6, M3): bảng nổi hai tháng từ 768, hộp thoại toàn màn hình xếp tháng dọc ở màn hẹp.

import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { lazy, Suspense, useEffect, useId, useRef, useState, type RefObject } from 'react'
import { buttonClass } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import type { StayCriteria } from '@/features/booking/criteria'
import { addDays, earliestCheckIn, formatDate, nightsBetween } from '@/features/booking/dates'
import { pickDate, picksSomething, type DateField } from '@/features/booking/pick'
import { toDate } from './date-value'
import { FROM_TABLET, useDismiss, useMediaQuery } from './hooks'

const Calendar = lazy(() => import('./Calendar'))

/** Số tháng xếp dọc ở màn hẹp, và số tháng nối thêm khi cuộn gần đáy. */
const STACKED_MONTHS = 12
const MORE_MONTHS = 6

type Props = {
  stay: StayCriteria
  active: DateField
  onActiveChange: (field: DateField) => void
  onChange: (patch: Partial<StayCriteria>) => void
  /** `returnFocus`: đưa focus về ô đã mở bộ chọn. */
  onClose: (returnFocus: boolean) => void
  /** Vùng chứa ô đã mở: bấm vào đó không tính là bấm ra ngoài. */
  anchor: RefObject<HTMLElement | null>
  align: 'start' | 'end'
}

/** Xác nhận lựa chọn: nút "Xong" và phím Enter dùng chung. Đóng bộ chọn, focus về ô đã mở; không gửi biểu mẫu. */
const confirmDates = (onClose: Props['onClose']) => onClose(true)

/**
 * Enter khi bộ chọn đang mở làm như nút "Xong". Giữ nguyên Enter trên nút khác (đổi tháng, Xóa, đóng, ô ngày
 * của biểu mẫu) và trên ô ngày còn chọn được điều gì mới.
 */
function useEnterAsDone(
  picker: RefObject<HTMLElement | null>,
  { stay, active, onClose }: Props,
): void {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { key, repeat, altKey, ctrlKey, metaKey, shiftKey, target } = event
      if (key !== 'Enter' || repeat || altKey || ctrlKey || metaKey || shiftKey) return
      const element = target instanceof Element ? target : null
      const day = element && picker.current?.contains(element) && element.closest('[data-day]')
      if (day) {
        const iso = day.getAttribute('data-day') ?? ''
        // Để trình duyệt bấm ô ngày như trước.
        if (picksSomething(stay, active, iso, earliestCheckIn())) return
      } else if (element?.closest('button, a[href], input, select, textarea')) return
      event.preventDefault()
      confirmDates(onClose)
    }
    // Bắt ở pha capture để chặn trước khi nút nhận lần bấm.
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  })
}

function monthOf(iso: string): Date {
  const date = toDate(iso)
  return new Date(date.getFullYear(), date.getMonth(), 1, 12)
}

function Footer({ stay, onChange, onActiveChange, onClose }: Props) {
  const t = useTranslations('search')
  const locale = useLocale()
  const { checkIn, checkOut } = stay
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-t border-border-soft pt-3">
      <p role="status" className="min-w-0 flex-1 basis-full text-sm md:basis-auto">
        {checkIn ? (
          <>
            <b>
              {formatDate(checkIn, locale, 'short')}
              {checkOut ? ` → ${formatDate(checkOut, locale, 'short')}` : ''}
            </b>
            {checkOut ? ` · ${t('nights', { count: nightsBetween(checkIn, checkOut) })}` : null}
          </>
        ) : null}
      </p>
      <button
        type="button"
        className={buttonClass({ variant: 'secondary' }, 'flex-1 md:flex-none')}
        onClick={() => {
          onChange({ checkIn: '', checkOut: '' })
          onActiveChange('checkIn')
        }}
      >
        {t('clear')}
      </button>
      <button
        type="button"
        className={buttonClass({}, 'flex-1 md:flex-none')}
        onClick={() => confirmDates(onClose)}
      >
        {t('done')}
      </button>
    </div>
  )
}

function Panel({ stacked, ...props }: Props & { stacked: boolean }) {
  const t = useTranslations('search')
  const locale = useLocale()
  const { stay, active, onActiveChange, onChange } = props
  const [earliest] = useState(() => earliestCheckIn())
  // Mở ở tháng của hôm nay; ngày hôm qua (còn chọn được ở múi giờ phía tây) vẫn lùi tới được trên bảng nổi.
  const [month, setMonth] = useState(() => {
    const today = addDays(earliest, 1)
    return monthOf(!stacked && stay.checkIn > today ? stay.checkIn : today)
  })
  const [months, setMonths] = useState(STACKED_MONTHS)
  const first = monthOf(earliest)
  const move = (step: number) =>
    setMonth(new Date(month.getFullYear(), month.getMonth() + step, 1, 12))
  const nav =
    'flex size-11 items-center justify-center rounded-control cursor-pointer hover:bg-note-bg disabled:cursor-not-allowed disabled:opacity-40'
  const calendar = (
    <Suspense fallback={<div aria-hidden className="h-80 animate-pulse rounded-control bg-band" />}>
      <Calendar
        locale={locale}
        checkIn={stay.checkIn}
        checkOut={stay.checkOut}
        active={active}
        earliest={earliest}
        month={month}
        onMonthChange={setMonth}
        months={stacked ? months : 2}
        stacked={stacked}
        onPick={(iso) => {
          const next = pickDate(stay, active, iso)
          onChange(next.dates)
          onActiveChange(next.active)
        }}
      />
    </Suspense>
  )
  const hint = active === 'checkIn' ? t('pickHint') : t('checkOut')

  if (stacked) {
    return (
      <>
        <p className="text-center text-[13px] text-muted" aria-live="polite">
          {hint}
        </p>
        <div
          className="min-h-0 flex-1 overflow-y-auto"
          onScroll={(event) => {
            const box = event.currentTarget
            if (box.scrollHeight - box.scrollTop - box.clientHeight < 400) {
              setMonths((count) => (count < 36 ? count + MORE_MONTHS : count))
            }
          }}
        >
          {calendar}
        </div>
        <Footer {...props} />
      </>
    )
  }
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          className={nav}
          aria-label={t('previousMonth')}
          disabled={month <= first}
          onClick={() => move(-1)}
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <p className="text-center text-[13px] text-muted" aria-live="polite">
          {hint}
        </p>
        <button type="button" className={nav} aria-label={t('nextMonth')} onClick={() => move(1)}>
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
      {/* Giữ chỗ cho tháng sáu tuần để chân bảng không nhảy. */}
      <div className="min-h-[19.5rem]">{calendar}</div>
      <Footer {...props} />
    </>
  )
}

export function DatePicker(props: Props) {
  const t = useTranslations('search')
  const ui = useTranslations('ui')
  const wide = useMediaQuery(FROM_TABLET)
  const titleId = useId()
  const popover = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  useDismiss(wide, [popover, props.anchor], props.onClose)
  useEnterAsDone(wide ? popover : dialog, props)

  useEffect(() => {
    const element = dialog.current
    if (element && !element.open) element.showModal()
  }, [wide])

  if (!wide) {
    return (
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onCancel={(event) => {
          event.preventDefault()
          props.onClose(true)
        }}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-surface-card text-text open:flex open:flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-2 px-4 pt-3 pb-4 max-[359px]:px-1.5">
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="font-body text-lg font-semibold">
              {t('pickerTitle')}
            </h2>
            <button
              type="button"
              aria-label={ui('close')}
              className="-mr-2 flex size-11 items-center justify-center rounded-control cursor-pointer"
              onClick={() => props.onClose(true)}
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>
          <Panel {...props} stacked />
        </div>
      </dialog>
    )
  }
  return (
    <div
      ref={popover}
      role="dialog"
      tabIndex={-1}
      aria-label={t('pickerTitle')}
      className={classNames(
        'absolute top-full z-40 mt-2 flex w-[42rem] max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-panel border border-border-soft bg-surface-card p-4 text-left text-text shadow-panel',
        props.align === 'start' ? 'left-0' : 'right-0',
      )}
    >
      <Panel {...props} stacked={false} />
    </div>
  )
}
