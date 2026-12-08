'use client'

// Biểu mẫu tìm phòng (S1, S2) dùng chung cho trang chủ, danh mục, kết quả (`bar`) và chi tiết phòng (`panel`).
// Trước khi gắn vào React (hoặc không có JavaScript) là ô ngày và ô chọn của trình duyệt trong một biểu mẫu GET.

import { ArrowRight, CalendarDays, ChevronDown, LoaderCircle, Search, User } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { buttonClass } from '@/components/ui/Button'
import { classNames } from '@/components/ui/class-names'
import {
  CRITERIA_FIELDS,
  GUEST_LIMITS,
  MAX_NIGHTS,
  type CriteriaErrors,
  type CriteriaField,
  type FieldError,
  type StayCriteria,
} from '@/features/booking/criteria'
import { formatDate } from '@/features/booking/dates'
import type { DateField } from '@/features/booking/pick'
import { DatePicker } from './DatePicker'
import { GuestPicker } from './GuestPicker'
import { useHydrated } from './hooks'

type Variant = 'bar' | 'panel'
type Control = DateField | 'guests'

export type SearchFormProps = {
  variant: Variant
  value: StayCriteria
  errors: CriteriaErrors
  onChange: (patch: Partial<StayCriteria>) => void
  /** Trả ô sai đầu tiên để biểu mẫu đặt focus. */
  onSubmit: () => CriteriaField | undefined
  /** Đường dẫn trang kết quả theo ngôn ngữ, cho trình duyệt không chạy JavaScript. */
  action: string
  /** Đặt phòng đóng: mọi ô vô hiệu. */
  disabled?: boolean
  busy?: boolean
  submitLabel: string
  /** Khối chi tiết thay nút gửi bằng hành động của kết quả (G7). */
  hideSubmit?: boolean
}

type ErrorKey =
  | 'adults'
  | 'children'
  | 'checkInRequired'
  | 'checkInPast'
  | 'checkInInvalid'
  | 'checkOutRequired'
  | 'checkOutOrder'
  | 'checkOutTooLong'
  | 'checkOutInvalid'

function errorKey(field: CriteriaField, error: FieldError): ErrorKey {
  if (field === 'adults' || field === 'children') return field
  if (error === 'required') return field === 'checkIn' ? 'checkInRequired' : 'checkOutRequired'
  if (field === 'checkIn') return error === 'past' ? 'checkInPast' : 'checkInInvalid'
  if (error === 'order') return 'checkOutOrder'
  return error === 'tooLong' ? 'checkOutTooLong' : 'checkOutInvalid'
}

const NATIVE =
  'w-full min-w-0 bg-transparent text-[15px] font-semibold text-text disabled:cursor-not-allowed disabled:text-muted'

export function SearchForm({
  variant,
  value,
  errors,
  onChange,
  onSubmit,
  action,
  disabled = false,
  busy = false,
  submitLabel,
  hideSubmit = false,
}: SearchFormProps) {
  const t = useTranslations('search')
  const locale = useLocale()
  const hydrated = useHydrated()
  const id = useId()
  const [open, setOpen] = useState<Control>()
  const anchor = useRef<HTMLDivElement>(null)
  const checkInButton = useRef<HTMLButtonElement>(null)
  const checkOutButton = useRef<HTMLButtonElement>(null)
  const guestsButton = useRef<HTMLButtonElement>(null)
  const buttons = { checkIn: checkInButton, checkOut: checkOutButton, guests: guestsButton }
  const bar = variant === 'bar'
  const icon = bar ? 'size-[22px]' : 'size-[18px]'
  const messages = CRITERIA_FIELDS.flatMap((field) => {
    const error = errors[field]
    return error ? [{ field, text: errorKey(field, error) }] : []
  })

  // Lỗi trường do PMS trả đến sau khi gửi: đưa focus tới ô sai đầu tiên, trừ khi khách đã sang chỗ khác.
  const awaiting = useRef(false)
  useEffect(() => {
    const wrong = CRITERIA_FIELDS.find((name) => errors[name])
    if (!awaiting.current || !wrong) return
    awaiting.current = false
    // Còn trong biểu mẫu, hoặc ở phần tử tổ tiên (`body`; Safari đưa focus lên `<main>` khi bấm nút).
    const active = document.activeElement
    const form = anchor.current
    if (active && form && !form.contains(active) && !active.contains(form)) return
    const target =
      wrong === 'checkIn' ? checkInButton : wrong === 'checkOut' ? checkOutButton : guestsButton
    target.current?.focus()
  }, [errors])

  const close = (returnFocus: boolean) => {
    const control = open
    // Gỡ hộp thoại trước: khi hộp thoại modal còn mở, trình duyệt không cho focus ra ngoài.
    flushSync(() => setOpen(undefined))
    if (returnFocus && control) buttons[control].current?.focus()
  }

  const box = (invalid: boolean, extra: string) =>
    classNames(
      'flex min-w-0 items-center gap-2.5',
      bar
        ? 'min-h-[54px] px-1.5 py-1.5 md:px-2.5'
        : 'rounded-control border border-border-soft px-2 py-2',
      invalid && 'rounded-control outline-2 outline-danger-strong outline-solid',
      extra,
    )

  const field = (
    control: Control,
    label: string,
    symbol: ReactNode,
    /** `cell`: vị trí trong lưới (gồm thông báo lỗi); `frame`: viền của riêng ô. */
    { cell = '', frame = '' }: { cell?: string; frame?: string },
    shown: ReactNode,
    native: ReactNode,
  ) => {
    // Ô số khách nhận lỗi của cả người lớn và trẻ em.
    const own = messages.filter(({ field: name }) =>
      control === 'guests' ? name === 'adults' || name === 'children' : name === control,
    )
    const invalid = own.length > 0
    const errorId = `${id}-${control}-error`
    const inner = (
      <>
        <span aria-hidden className="shrink-0 text-heading">
          {symbol}
        </span>
        <span className="block min-w-0 flex-1">
          <span
            className={classNames(
              'block leading-snug text-muted',
              bar ? 'text-[13px]' : 'text-xs whitespace-nowrap',
            )}
          >
            {label}
          </span>
          <span
            className={classNames(
              'flex items-center gap-1.5 text-[15px] font-semibold',
              !bar && 'whitespace-nowrap',
            )}
          >
            {shown}
          </span>
        </span>
      </>
    )
    return (
      <div className={classNames('min-w-0', cell)}>
        {hydrated ? (
          <button
            ref={buttons[control]}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={open === control}
            aria-describedby={invalid ? errorId : undefined}
            data-invalid={invalid || undefined}
            onClick={() => setOpen(control)}
            className={classNames(
              box(invalid, frame),
              'w-full cursor-pointer text-left disabled:cursor-not-allowed',
            )}
          >
            {inner}
          </button>
        ) : (
          <div className={box(invalid, frame)}>
            <span aria-hidden className="shrink-0 text-heading">
              {symbol}
            </span>
            <div className="min-w-0 flex-1">{native}</div>
          </div>
        )}
        {/* Luôn có trong trang để trình đọc màn hình báo khi lỗi xuất hiện. */}
        <p
          id={errorId}
          role="alert"
          className={classNames(
            'text-sm font-semibold text-danger-strong',
            invalid && (bar ? 'mt-2 px-1.5 md:px-2.5' : 'mt-2'),
          )}
        >
          {own.map(({ field: name, text }) => (
            <span key={name} className="block">
              {t(`errors.${text}`, { count: MAX_NIGHTS })}
            </span>
          ))}
        </p>
      </div>
    )
  }

  const dateValue = (iso: string) =>
    iso ? (
      bar ? (
        <>
          <span className="md:hidden">{formatDate(iso, locale, 'short')}</span>
          <span className="hidden md:inline">{formatDate(iso, locale, 'full')}</span>
        </>
      ) : (
        <span>{formatDate(iso, locale, 'plain')}</span>
      )
    ) : (
      <span className="text-muted">{t('selectDate')}</span>
    )

  const date = (name: DateField) =>
    field(
      name,
      t(name),
      <CalendarDays className={icon} strokeWidth={1.6} />,
      bar
        ? { cell: 'xl:flex-1', frame: 'md:border-r md:border-border-soft' }
        : // Hai ô cạnh nhau khi khung đủ rộng cho ngày trên một dòng; hẹp hơn thì xếp dọc.
          { cell: 'col-span-2 @min-[22rem]:col-span-1' },
      dateValue(value[name]),
      <label className="block">
        <span className="block text-[13px] leading-snug text-muted">{t(name)}</span>
        <input
          type="date"
          name={name}
          defaultValue={value[name]}
          required
          disabled={disabled}
          className={NATIVE}
        />
      </label>,
    )

  return (
    <div ref={anchor} className="relative min-w-0">
      <form
        className={bar ? undefined : '@container'}
        method="get"
        action={action}
        noValidate={hydrated}
        onSubmit={(event) => {
          event.preventDefault()
          // Đang tìm thì không gửi lần nữa.
          if (busy) return
          setOpen(undefined)
          const wrong = onSubmit()
          awaiting.current = !wrong
          if (!wrong) return
          const control = wrong === 'adults' || wrong === 'children' ? 'guests' : wrong
          buttons[control].current?.focus()
        }}
      >
        <fieldset
          disabled={disabled}
          className={classNames(
            'grid min-w-0 grid-cols-2',
            // Canh theo mép trên: ô có lỗi cao thêm không làm lệch các ô và nút còn lại.
            bar ? 'gap-x-2 gap-y-1 md:grid-cols-3 xl:flex xl:items-start' : 'gap-3',
            disabled && 'opacity-60',
          )}
        >
          <legend className="sr-only">{t('title')}</legend>
          {date('checkIn')}
          {date('checkOut')}
          {field(
            'guests',
            t('guests'),
            <User className={icon} strokeWidth={1.6} />,
            { cell: bar ? 'col-span-2 md:col-span-1 xl:flex-1' : 'col-span-2' },
            <>
              <span className={bar ? 'min-w-0 truncate' : undefined}>
                {t('guestsValue', { adults: value.adults, children: value.children })}
              </span>
              <ChevronDown aria-hidden className="size-4 shrink-0 text-muted" />
            </>,
            <span className="grid grid-cols-2 gap-2">
              {(['adults', 'children'] as const).map((name) => {
                const { min, max } = GUEST_LIMITS[name]
                return (
                  <label key={name} className="block">
                    <span className="block text-[13px] leading-snug text-muted">{t(name)}</span>
                    <select
                      name={name}
                      defaultValue={value[name]}
                      disabled={disabled}
                      className={NATIVE}
                    >
                      {Array.from({ length: max - min + 1 }, (_, index) => (
                        <option key={index} value={min + index}>
                          {min + index}
                        </option>
                      ))}
                    </select>
                  </label>
                )
              })}
            </span>,
          )}
          <button
            type="submit"
            hidden={hideSubmit}
            aria-busy={busy || undefined}
            aria-disabled={busy || undefined}
            className={buttonClass(
              { size: 'lg' },
              classNames(
                'min-h-[52px] cursor-pointer',
                // `mt-px`: nút 52px nằm giữa hàng ô cao 54px.
                bar
                  ? 'col-span-2 md:col-span-3 xl:mt-px xl:w-[218px]'
                  : 'col-span-2 whitespace-nowrap',
              ),
            )}
          >
            {busy ? (
              <>
                <LoaderCircle aria-hidden className="size-5 animate-spin" />
                {t('searching')}
              </>
            ) : bar ? (
              <>
                <Search aria-hidden className="size-5" />
                {submitLabel}
              </>
            ) : (
              <>
                {submitLabel}
                <ArrowRight aria-hidden className="size-5" />
              </>
            )}
          </button>
        </fieldset>
      </form>
      {open === 'checkIn' || open === 'checkOut' ? (
        <DatePicker
          stay={value}
          active={open}
          onActiveChange={setOpen}
          onChange={onChange}
          onClose={close}
          anchor={anchor}
          align={bar ? 'start' : 'end'}
        />
      ) : null}
      {open === 'guests' ? (
        <GuestPicker
          stay={value}
          onChange={onChange}
          onClose={close}
          anchor={anchor}
          // Dưới ô số khách: ở desktop nút gửi (218) nằm bên phải ô.
          className={bar ? 'right-0 xl:right-[234px]' : 'right-0'}
        />
      ) : null}
    </div>
  )
}
