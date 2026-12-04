'use client'

// Các khối của trang chi tiết (S04–S07): phòng và kỳ lưu trú, đặt cọc, thông tin đặt phòng. Dữ liệu đặt phòng chỉ
// gồm trường PMS trả (FE-08/07 mục 3): không giờ nhận phòng, email, điện thoại hay giá từng đêm. Ảnh, sức chứa và
// diện tích là nội dung loại phòng đang công bố; không hiện mô tả. Website không tính tiền hay hạn.

import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  ChevronDown,
  Coins,
  FileText,
  Landmark,
  Scan,
  User,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, useState, type ReactNode } from 'react'
import { classNames } from '@/components/ui/class-names'
import { ImageFrame } from '@/components/ui/ImageFrame'
import { BookingStatusBadge } from '@/features/booking/BookingStatusBadge'
import type {
  HotelTime,
  ManageBookingView,
  ManageDeposit,
  ManageRoom,
} from '@/features/manage-booking/model'
import { Link } from '@/i18n/navigation'
import { CopyButton } from '../booking/checkout/CopyButton'
import { renderableQr } from '@/features/payment/qr-input'
import { BankName } from '../payment/BankName'
import { ColumnHeading, DepositColumns } from '../payment/DepositColumns'
import { VietQrCode, VietQrNotes } from '../payment/VietQrCode'
import { TEXT_LINK } from './shared'

export const CARD = 'rounded-panel border border-border-soft bg-surface-card p-4'
export const CARD_TITLE = 'flex items-center gap-3 font-body text-lg leading-normal font-semibold'

export function Title({
  icon: Icon,
  id,
  children,
}: {
  icon: typeof BedDouble
  id?: string
  children: ReactNode
}) {
  return (
    <h2 id={id} className={CARD_TITLE}>
      <Icon aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.6} />
      <span className="min-w-0 break-words">{children}</span>
    </h2>
  )
}

export function Row({
  label,
  children,
  strong = false,
}: {
  label: string
  children: ReactNode
  strong?: boolean
}) {
  return (
    <div
      className={classNames(
        'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2',
        strong && 'rounded-control bg-success-bg/60 px-3 text-success-fg',
      )}
    >
      <dt className={strong ? 'font-semibold' : 'text-[15px] text-muted'}>{label}</dt>
      <dd
        className={classNames(
          'min-w-0 text-right font-semibold [overflow-wrap:anywhere]',
          strong && 'text-2xl',
        )}
      >
        {children}
      </dd>
    </div>
  )
}

function StayRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(0,7.5rem)_minmax(0,1fr)] gap-x-3 border-t border-border-soft py-2">
      <dt className="text-[15px] text-muted">{label}</dt>
      <dd className="min-w-0 font-semibold break-words">{children}</dd>
    </div>
  )
}

export function Guests({ adults, childCount }: { adults: number; childCount: number }) {
  const t = useTranslations('manageBooking.detail')
  const parts = [
    t('adults', { count: adults }),
    ...(childCount > 0 ? [t('children', { count: childCount })] : []),
  ]
  return <>{parts.join(', ')}</>
}

function RoomFact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2">
      <Icon aria-hidden className="size-5 shrink-0 text-heading" strokeWidth={1.6} />
      {children}
    </li>
  )
}

/**
 * Một loại phòng (mockup S04): ảnh bên trái, thông tin bên phải; dưới 768 px ảnh ở trên. Không nhận ra loại phòng
 * thì còn ảnh thay thế, tên và số lượng của đặt phòng.
 */
function RoomItem({ room }: { room: ManageRoom }) {
  const t = useTranslations('manageBooking.detail')
  const capacity = useTranslations('booking.results')
  const area = useTranslations('rooms')
  const name = useId()
  return (
    <li className="flex flex-col gap-3 md:flex-row md:gap-5">
      <ImageFrame
        src={room.image?.src}
        alt={room.image?.alt ?? ''}
        sizes="(min-width: 48rem) 240px, 100vw"
        className="aspect-[4/3] w-full shrink-0 rounded-image md:w-60 md:self-start"
      />
      <div className="min-w-0 flex-1">
        <h3
          id={name}
          className="font-body text-xl leading-snug font-semibold [overflow-wrap:anywhere]"
        >
          {room.name}
        </h3>
        <ul className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1">
          <RoomFact icon={BedDouble}>{t('roomCount', { count: room.quantity })}</RoomFact>
          {room.capacity ? (
            <RoomFact icon={User}>{capacity('capacity', { count: room.capacity })}</RoomFact>
          ) : null}
          {room.area ? <RoomFact icon={Scan}>{area('area', { area: room.area })}</RoomFact> : null}
        </ul>
        {room.slug ? (
          // Nhiều loại phòng cho nhiều liên kết cùng chữ: tên phòng là mô tả của liên kết.
          <Link
            href={`/rooms/${room.slug}`}
            aria-describedby={name}
            className={`${TEXT_LINK} mt-1 gap-2`}
          >
            {t('viewRoom')}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        ) : null}
      </div>
    </li>
  )
}

/**
 * Loại phòng và kỳ lưu trú. `collapsible` (đặt phòng có khối cọc, mockup S05 mobile): dưới 768 px kỳ lưu trú gập
 * được; từ 768 px luôn mở.
 */
export function StayCard({
  booking,
  collapsible,
}: {
  booking: ManageBookingView
  collapsible: boolean
}) {
  const t = useTranslations('manageBooking.detail')
  const [open, setOpen] = useState(false)
  const content = useId()
  const rooms = useId()
  const { stay } = booking
  const title = (
    <>
      <CalendarDays aria-hidden className="size-6 shrink-0 text-primary" strokeWidth={1.6} />
      <span className="min-w-0 flex-1 text-left">{t('stayTitle')}</span>
    </>
  )
  return (
    <section aria-labelledby={rooms} className={CARD}>
      <h2 id={rooms} className="sr-only">
        {t('rooms')}
      </h2>
      <ul className="space-y-4">
        {booking.rooms.map((room, index) => (
          <RoomItem key={index} room={room} />
        ))}
      </ul>
      <div className="mt-3 border-t border-border-soft pt-3">
        {collapsible ? (
          <h3 className="md:hidden">
            <button
              type="button"
              aria-expanded={open}
              aria-controls={content}
              onClick={() => setOpen(!open)}
              className={`${CARD_TITLE} min-h-11 w-full cursor-pointer`}
            >
              {title}
              <ChevronDown
                aria-hidden
                className={classNames('size-5 shrink-0', open && 'rotate-180')}
              />
            </button>
          </h3>
        ) : null}
        <h3 className={classNames(CARD_TITLE, collapsible && 'max-md:hidden')}>{title}</h3>
        <dl
          id={content}
          className={classNames(
            'mt-2 grid md:grid-cols-2 md:gap-x-6',
            collapsible && !open && 'max-md:hidden',
          )}
        >
          <StayRow label={t('checkIn')}>
            <time dateTime={stay.checkIn}>{stay.checkInText}</time>
          </StayRow>
          <StayRow label={t('checkOut')}>
            <time dateTime={stay.checkOut}>{stay.checkOutText}</time>
          </StayRow>
          <StayRow label={t('nights')}>{t('nightCount', { count: stay.nights })}</StayRow>
          <StayRow label={t('guests')}>
            <Guests adults={stay.adults} childCount={stay.children} />
          </StayRow>
        </dl>
      </div>
    </section>
  )
}

/** Người liên hệ (khi PMS trả), nhãn trạng thái của PMS và các hạn theo giờ khách sạn (PMS-WEB-08, khi PMS nêu múi giờ). */
export function InfoCard({ booking, title }: { booking: ManageBookingView; title: string }) {
  const t = useTranslations('manageBooking.detail')
  const heading = useId()
  const { deadlines } = booking
  const rows = (
    [
      ['freeCancellationUntil', deadlines?.freeCancellation],
      ['requestExpires', deadlines?.requestExpires],
      ['requestDecided', deadlines?.requestDecided],
    ] as const
  ).flatMap(([key, time]) => (time ? [{ key, time }] : []))
  return (
    <section aria-labelledby={heading} className={CARD}>
      <Title icon={FileText} id={heading}>
        {title}
      </Title>
      <dl className="mt-2">
        {booking.guestName ? (
          <StayRow label={t('guestName')}>
            <span className="[overflow-wrap:anywhere]">{booking.guestName}</span>
          </StayRow>
        ) : null}
        <StayRow label={t('status')}>
          <BookingStatusBadge status={booking.status} />
        </StayRow>
        {rows.map(({ key, time }) => (
          <StayRow key={key} label={t(key)}>
            {t('time', { time: time.text, zone: time.zone })}
          </StayRow>
        ))}
      </dl>
    </section>
  )
}

export type OpenDeposit = Extract<ManageDeposit, { state: 'awaiting' | 'grace' | 'cancel-pending' }>

export const isOpenDeposit = (deposit: ManageDeposit): deposit is OpenDeposit =>
  deposit.state === 'awaiting' || deposit.state === 'grace' || deposit.state === 'cancel-pending'

/**
 * Khối cọc chỉ hiện khi còn đúng với trạng thái đặt phòng: đang mở thì chỉ cho đặt phòng đã xác nhận; đã nhận cọc
 * cho đã xác nhận hoặc đã đến ngày ở; hủy do thiếu cọc cho đặt phòng đã hủy.
 */
export function depositShown(booking: ManageBookingView): ManageDeposit | undefined {
  const { deposit, status } = booking
  if (!deposit) return undefined
  if (isOpenDeposit(deposit)) return status === 'CONFIRMED' ? deposit : undefined
  if (deposit.state === 'paid') {
    return status === 'CONFIRMED' ||
      status === 'CHECKED_IN' ||
      status === 'CHECKED_OUT' ||
      status === 'NO_SHOW'
      ? deposit
      : undefined
  }
  return status === 'CANCELLED' ? deposit : undefined
}

type BannerKey = 'awaiting' | 'grace' | 'cancelPending' | 'paid' | 'cancelled'

const BANNER: Record<ManageDeposit['state'], { key: BannerKey; box: string }> = {
  awaiting: { key: 'awaiting', box: 'bg-warning-bg/70 text-warning-fg' },
  grace: { key: 'grace', box: 'bg-warning-bg text-warning-fg' },
  'cancel-pending': { key: 'cancelPending', box: 'bg-error-bg text-error-fg' },
  paid: { key: 'paid', box: 'bg-success-bg/60 text-success-fg' },
  'cancelled-timeout': { key: 'cancelled', box: 'bg-neutral-bg text-neutral-fg' },
}

function Copyable({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex flex-wrap items-center justify-end gap-x-1">
      <span className="min-w-0 [overflow-wrap:anywhere]">{value}</span>
      <CopyButton value={value} label={label} />
    </span>
  )
}

function Deadlines({ deposit }: { deposit: OpenDeposit }) {
  const t = useTranslations('manageBooking.deposit')
  const time = (value: HotelTime) => t('time', { time: value.text, zone: value.zone })
  if (!deposit.deadline) return <p className="mt-2">{t('noDeadline')}</p>
  return (
    <dl className="divide-y divide-border-soft">
      <Row label={t('deadline')}>{time(deposit.deadline)}</Row>
      {deposit.graceEnds && deposit.graceEnds.text !== deposit.deadline.text ? (
        <Row label={t('graceEnds')}>{time(deposit.graceEnds)}</Row>
      ) : null}
    </dl>
  )
}

function Transfer({ deposit }: { deposit: Extract<OpenDeposit, { state: 'awaiting' | 'grace' }> }) {
  const t = useTranslations('manageBooking.deposit')
  const { transfer } = deposit
  if (!transfer) {
    return <p className="rounded-control bg-note-bg p-3">{t('noTransfer')}</p>
  }
  return (
    <>
      <ColumnHeading icon={Landmark}>{t('transferTitle')}</ColumnHeading>
      <dl className="mt-1 divide-y divide-border-soft">
        <Row label={t('bank')}>
          <BankName name={transfer.bankName} code={transfer.bankCode} />
        </Row>
        <Row label={t('accountNumber')}>
          <Copyable label={t('accountNumber')} value={transfer.accountNumber} />
        </Row>
        <Row label={t('accountHolder')}>{transfer.accountHolder}</Row>
        {transfer.branch ? <Row label={t('branch')}>{transfer.branch}</Row> : null}
        <Row label={t('transferReference')}>
          <Copyable label={t('transferReference')} value={transfer.reference} />
        </Row>
      </dl>
    </>
  )
}

/** "Thông tin thanh toán" (S05): đúng số tiền, hạn và tài khoản PMS đang trả. */
export function DepositCard({
  deposit,
  total,
  status,
}: {
  deposit: ManageDeposit
  total: string
  /** Dòng tự kiểm tra cọc (PMS-SEPAY M6), dưới dải trạng thái cọc; chỉ khi cọc đang thu. */
  status?: ReactNode
}) {
  const t = useTranslations('manageBooking.deposit')
  const heading = useId()
  const { key, box } = BANNER[deposit.state]
  const open = isOpenDeposit(deposit)
  const payable = open && deposit.state !== 'cancel-pending' ? deposit : undefined
  const amounts = (
    <dl className="mt-1 divide-y divide-border-soft">
      <Row label={t('bookingTotal')}>{total}</Row>
      <Row label={t('required')}>{deposit.required}</Row>
      <Row label={t('received')}>{deposit.received}</Row>
      {open ? (
        <Row label={t('outstanding')} strong>
          {deposit.outstanding}
        </Row>
      ) : null}
    </dl>
  )
  // Mã chỉ có khi có hướng dẫn chuyển khoản bằng chữ và có số còn thiếu (cùng điều kiện với `VietQrCode`).
  const qr = payable?.transfer
    ? renderableQr({ payload: payable.transfer.qrPayload, amount: payable.outstanding })
    : undefined
  return (
    <section aria-labelledby={heading} className={CARD}>
      <Title icon={Coins} id={heading}>
        {t('title')}
      </Title>
      <div className={classNames('mt-3 rounded-control p-3', box)}>
        <p className="text-lg font-semibold">{t(`${key}.title`)}</p>
        <p className="text-[15px]">{t(`${key}.text`)}</p>
        {deposit.state === 'cancelled-timeout' && deposit.refund ? (
          <p className="mt-1 text-[15px] font-semibold">
            {t(deposit.refund.status === 'completed' ? 'refundCompleted' : 'refundPending', {
              amount: deposit.refund.amount,
            })}
          </p>
        ) : null}
      </div>
      {payable ? status : null}
      {payable ? (
        <>
          <div className="mt-3">
            <DepositColumns
              details={
                <>
                  <ColumnHeading icon={Wallet}>{t('detailsTitle')}</ColumnHeading>
                  {amounts}
                  <Deadlines deposit={payable} />
                </>
              }
              transfer={<Transfer deposit={payable} />}
              qr={
                qr ? (
                  <VietQrCode variant="column" payload={qr.payload} amount={qr.amount} />
                ) : undefined
              }
            />
          </div>
          {/* Chân thẻ, rộng hết bề ngang: lưu ý tự hủy; lưu ý về mã khi có mã. */}
          <div className="mt-4 space-y-2 border-t border-border-soft pt-3 text-[15px]">
            <p className="rounded-control bg-warning-bg px-3 py-2 text-warning-fg">
              {t('autoCancel')}
            </p>
            {qr ? (
              <div className="space-y-1 text-sm text-muted">
                <VietQrNotes />
              </div>
            ) : null}
          </div>
        </>
      ) : (
        amounts
      )}
    </section>
  )
}
