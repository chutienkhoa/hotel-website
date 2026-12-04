'use client'

// `/manage-booking/booking` (S04–S10). Server không dựng dữ liệu đặt phòng: trang hỏi cửa `detail` mỗi lần mở, đổi
// ngôn ngữ, "Cập nhật" hay hiện lại từ bộ nhớ trình duyệt. Không có phiên, hết phiên hoặc đã đóng thì không còn dữ
// liệu nào trên trang. Chỉ báo đã hủy khi PMS xác nhận.

import {
  ArrowLeftRight,
  Check,
  Clock,
  CloudOff,
  Hourglass,
  LoaderCircle,
  LockKeyhole,
  LogOut,
  RefreshCw,
  type LucideIcon,
} from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Breadcrumb } from '@/components/ui/Breadcrumb'
import { Button, buttonClass } from '@/components/ui/Button'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import {
  depositWatchKey,
  type CancelState,
  type SessionState,
} from '@/features/manage-booking/client/controller'
import { hasLinkToken } from '@/features/manage-booking/client/link-token'
import { manageBooking, useLinkToken, useManage } from '@/features/manage-booking/client/use-manage'
import type { Locale, ManageBookingView } from '@/features/manage-booking/model'
import { checkDeposit, useDepositWatch } from '@/features/payment/client/use-deposit-watch'
import { Link, useRouter } from '@/i18n/navigation'
import { Alert } from '../booking/Alert'
import { BookingState, Support } from '../booking/checkout/BookingState'
import { Medallion, Notes, useArrival } from '../booking/checkout/parts'
import { CONTAINER } from '../home/layout'
import { DepositPaidAnnouncement } from '../payment/DepositPaidAnnouncement'
import { DepositWatchNotice } from '../payment/DepositWatchNotice'
import { DepositCard, InfoCard, StayCard, depositShown, isOpenDeposit } from './blocks'
import { CancelDialog } from './CancelDialog'
import { LOOKUP_PATH, Leaves, type Contact } from './shared'
import { Actions, CloseButton, CodeCard, PolicyCard, TotalCard } from './side'
import { CancelSuccess, StatusPanel } from './StatusPanel'

export type BookingViewProps = { hotelName: string; contact: Contact }

const PAGE = `${CONTAINER} pt-4 pb-12`
const SECONDARY = buttonClass({ variant: 'secondary', size: 'lg' })

/**
 * Đường dẫn của trang chi tiết, như các trang phòng và đặt phòng. Địa chỉ cố định, không mang gì của phiên; rời
 * trang bằng đường dẫn không đóng phiên. Canh trái: mục đầu không canh giữa vùng chạm 44 px của nó.
 */
function Crumbs() {
  const t = useTranslations('manageBooking.detail')
  const nav = useTranslations('shell.nav')
  return (
    <div className="[&_li:first-child>a]:justify-start">
      <Breadcrumb
        items={[
          { label: nav('home'), href: '/' },
          { label: nav('manageBooking'), href: LOOKUP_PATH },
          { label: t('crumb') },
        ]}
      />
    </div>
  )
}

/** Trạng thái đứng riêng, không có dữ liệu đặt phòng (S10). */
function Standalone({
  icon,
  state,
  actions,
  contact,
}: {
  icon: LucideIcon
  state: 'unverified' | 'expired' | 'closed' | 'limited' | 'detailUnavailable' | 'superseded'
  actions: ReactNode
  contact: Contact
}) {
  const t = useTranslations('manageBooking.states')
  return (
    <div className={PAGE}>
      <div className="mt-4">
        <BookingState
          announce
          icon={icon}
          badge={t(`${state}.badge`)}
          title={t(`${state}.title`)}
          description={t(`${state}.description`)}
          actions={actions}
          support={{ contact }}
        />
      </div>
    </div>
  )
}

/** Hủy đã được PMS xác nhận nhưng không đọc lại được chi tiết: chỉ mã đang hiển thị, không dựng thêm dữ liệu. */
function SuccessOnly({
  reference,
  sessionEnded,
  contact,
  actions,
}: {
  reference?: string
  sessionEnded: boolean
  contact: Contact
  actions: ReactNode
}) {
  const t = useTranslations('manageBooking.outcome.success')
  const heading = useArrival<HTMLHeadingElement>()
  return (
    <div className={PAGE}>
      <div className="mx-auto mt-4 flex max-w-2xl flex-col items-center rounded-panel border border-border-soft bg-surface-card px-4 py-8 text-center md:px-8">
        <Medallion icon={Check} tone="success" />
        <div role="status">
          <h1 ref={heading} tabIndex={-1} className="mt-4 text-2xl outline-none md:text-3xl">
            {t('title')}
          </h1>
          <p className="mx-auto mt-2 max-w-md">{t('text')}</p>
          {sessionEnded ? <p className="mx-auto mt-1 max-w-md">{t('sessionEnded')}</p> : null}
        </div>
        {reference ? (
          <div className="mt-4 w-full max-w-md text-left">
            <CodeCard reference={reference} request={false} />
          </div>
        ) : null}
        <div className="mt-5 flex flex-wrap justify-center gap-3">{actions}</div>
        <Support contact={contact} />
      </div>
    </div>
  )
}

/** Yêu cầu hủy chưa có kết quả cuối: kiểm tra lại, hoặc khách tự gửi lại đúng yêu cầu đó (ADR 035). */
function Unresolved({
  open,
  busy,
  checkWait = 0,
  resendWait = 0,
  onCheck,
  onResend,
}: {
  open: 'pending' | 'unknown'
  busy: boolean
  /** Giây còn phải chờ sau khi bị giới hạn, của từng thao tác. */
  checkWait?: number
  resendWait?: number
  onCheck: () => void
  onResend: () => void
}) {
  const t = useTranslations('manageBooking')
  return (
    <Alert tone="warning" size="base" announce title={t(`outcome.${open}.title`)}>
      <p>{t(`outcome.${open}.text`)}</p>
      <div className="mt-3 flex flex-wrap gap-3">
        <Button busy={busy} disabled={checkWait > 0} onClick={onCheck}>
          <RefreshCw aria-hidden className="size-5" />
          {checkWait > 0 ? t('actions.retryAfter', { seconds: checkWait }) : t('actions.check')}
        </Button>
        {open === 'unknown' ? (
          <Button variant="secondary" disabled={busy || resendWait > 0} onClick={onResend}>
            {resendWait > 0
              ? t('actions.retryAfter', { seconds: resendWait })
              : t('actions.resend')}
          </Button>
        ) : null}
      </div>
    </Alert>
  )
}

/** Thông báo của lần hủy vừa gửi (bị từ chối, quá giới hạn, gián đoạn). */
function CancelNotice({ cancel, wait }: { cancel: CancelState; wait: number }) {
  const t = useTranslations('manageBooking.outcome')
  const { result } = cancel
  if (result?.kind === 'refused') {
    return (
      <Alert tone="warning" size="base" announce title={t('refused.title')}>
        <p>
          {t(result.reason === 'window-passed' ? 'refused.windowPassed' : 'refused.notAvailable')}
        </p>
      </Alert>
    )
  }
  if (result?.kind === 'limited') {
    return (
      <Alert tone="warning" size="base" announce title={t('limited.title')}>
        <p>{t('limited.text')}</p>
        {wait > 0 ? <p aria-hidden>{t('limited.wait', { seconds: wait })}</p> : null}
      </Alert>
    )
  }
  if (result?.kind === 'unavailable') {
    return (
      <Alert tone="warning" size="base" announce title={t('unavailable.title')}>
        <p>{t('unavailable.text')}</p>
      </Alert>
    )
  }
  return null
}

function Detail({
  booking,
  session,
  cancel,
  hotelName,
  contact,
  onRefresh,
  onAskCancel,
}: {
  booking: ManageBookingView
  session: SessionState
  cancel: CancelState
  hotelName: string
  contact: Contact
  onRefresh: () => void
  onAskCancel: () => void
}) {
  const t = useTranslations('manageBooking')
  const locale: Locale = useLocale() === 'en' ? 'en' : 'vi'
  const wait = useSecondsLeft(
    cancel.result?.kind === 'limited' ? cancel.result.deadline : undefined,
  )
  // Tự kiểm tra cọc đang thu (PMS-SEPAY D8, M6). "Cập nhật" và nút trong thẻ cọc dùng chung lần tự đọc đang chạy.
  const watchKey = depositWatchKey({ session, cancel })
  const watch = useDepositWatch(watchKey, () => manageBooking.poll(locale))
  const check = () => void checkDeposit(watchKey, () => manageBooking.load(locale))
  const watchNotice = <DepositWatchNotice view={watch} busy={session.refreshing} onCheck={check} />
  const { presentation, status } = booking
  const request = presentation === 'request-waiting' || presentation === 'request-overdue'
  const success = cancel.result?.kind === 'cancelled'
  const deposit = success && status === 'CONFIRMED' ? undefined : depositShown(booking)
  // Cọc đang thu được (đang chờ hoặc gia hạn; không gồm chờ hủy): thẻ rộng hết bề ngang, đứng trên lưới chính cùng
  // dải trạng thái, để ba cột có đủ chỗ. Các trạng thái còn lại giữ vị trí cũ.
  const wideDeposit =
    deposit && isOpenDeposit(deposit) && deposit.state !== 'cancel-pending' ? deposit : undefined
  const openDeposit = deposit && isOpenDeposit(deposit) && !wideDeposit ? deposit : undefined
  const policyShown = !success && (status === 'CONFIRMED' || status === 'PENDING_APPROVAL')
  const eligibility =
    status !== 'CONFIRMED' || cancel.open
      ? undefined
      : booking.cancellation.available
        ? 'available'
        : 'unavailable'
  const canCancel = !success && eligibility === 'available' && !session.closing
  const code = <CodeCard reference={booking.reference} request={request} />
  const statusBlock = success ? (
    <CancelSuccess hotelName={hotelName} />
  ) : (
    <StatusPanel view={presentation} hotelName={hotelName} />
  )

  return (
    <div className="relative isolate overflow-hidden">
      <Leaves corner="top" />
      <div className={PAGE}>
        <Crumbs />
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
          <div className="min-w-0 basis-full md:basis-0 md:grow">
            <h1 className="text-3xl md:text-4xl">
              {t(request ? 'detail.requestTitle' : 'detail.title')}
            </h1>
            <p className="text-muted">
              {t(request ? 'detail.requestSubtitle' : 'detail.subtitle')}
            </p>
          </div>
          <Button
            variant="text"
            // Bên phải ở mọi bề rộng; chữ thẳng mép phải của nội dung.
            className="-mr-4 ml-auto md:-mr-5"
            busy={session.refreshing}
            disabled={cancel.sending || session.closing}
            onClick={check}
          >
            <RefreshCw aria-hidden className="size-5" />
            {t('actions.refresh')}
          </Button>
        </div>
        <div className="mt-3 space-y-3 empty:mt-0">
          {session.switched ? (
            <Alert tone="info" size="base" announce title={t('detail.switched')} />
          ) : null}
          {cancel.open && !cancel.sending ? (
            <Unresolved
              open={cancel.open}
              busy={session.refreshing}
              resendWait={wait}
              onCheck={onRefresh}
              onResend={onAskCancel}
            />
          ) : null}
          <CancelNotice cancel={cancel} wait={wait} />
        </div>
        <DepositPaidAnnouncement
          awaiting={wideDeposit !== undefined}
          paid={deposit?.state === 'paid'}
        />
        {wideDeposit ? (
          <div className="mt-4 space-y-4">
            {statusBlock}
            <DepositCard deposit={wideDeposit} total={booking.total} status={watchNotice} />
          </div>
        ) : null}
        {/* Thứ tự trong trang là thứ tự mobile; từ 1280 chia hai cột. */}
        <div className="mt-4 grid items-start gap-4 xl:grid-cols-[minmax(0,1.9fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4 xl:rounded-panel xl:border xl:border-border-soft xl:bg-surface-card xl:p-4">
            {wideDeposit ? null : statusBlock}
            <div className="xl:hidden">{code}</div>
            {openDeposit ? <DepositCard deposit={openDeposit} total={booking.total} /> : null}
            <StayCard booking={booking} collapsible={deposit !== undefined} />
            {deposit && !openDeposit && !wideDeposit ? (
              <DepositCard deposit={deposit} total={booking.total} />
            ) : null}
            <InfoCard
              booking={booking}
              title={t(request ? 'detail.requestInfoTitle' : 'detail.infoTitle')}
            />
          </div>
          <div className="min-w-0 space-y-4">
            <div className="max-xl:hidden">{code}</div>
            {deposit ? null : <TotalCard total={booking.total} request={request} />}
            {policyShown ? <PolicyCard booking={booking} eligibility={eligibility} /> : null}
            {request ? (
              <Notes
                title={t('detail.notesTitle')}
                items={[t('detail.requestNote'), t('detail.requestChange')]}
              />
            ) : null}
            <Actions
              canCancel={canCancel}
              cancelWait={wait}
              onCancel={onAskCancel}
              viewRooms={success || presentation === 'rejected' || presentation === 'expired'}
              closing={session.closing}
              closeDisabled={cancel.sending}
              closeFailed={session.closeFailed}
              onClose={() => void manageBooking.close()}
            />
            <Support contact={contact} flush />
          </div>
        </div>
      </div>
    </div>
  )
}

export function BookingView({ hotelName, contact }: BookingViewProps) {
  const t = useTranslations('manageBooking')
  const locale: Locale = useLocale() === 'en' ? 'en' : 'vi'
  const router = useRouter()
  const { session, cancel } = useManage()
  const holding = useLinkToken()
  const [confirming, setConfirming] = useState<{ sent: boolean }>()
  const wait = useSecondsLeft(session.wait)

  useEffect(() => manageBooking.mount('booking'), [])
  // Liên kết mới được mở ở đây: xác nhận nó ở trang quản lý đặt phòng.
  useEffect(() => {
    // Hỏi thẳng bộ giữ liên kết vì lượt gắn trang đầu tiên còn dùng giá trị của server.
    if (holding || hasLinkToken()) router.replace(LOOKUP_PATH)
    else void manageBooking.load(locale)
  }, [holding, locale, router])
  useEffect(() => {
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) void manageBooking.restore(locale)
    }
    const visible = () => {
      if (document.visibilityState === 'visible') manageBooking.checkExpiry()
    }
    window.addEventListener('pageshow', restored)
    document.addEventListener('visibilitychange', visible)
    return () => {
      window.removeEventListener('pageshow', restored)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [locale])

  const refresh = useCallback(() => void manageBooking.load(locale), [locale])
  const ask = () => setConfirming({ sent: false })
  const { booking, phase, viewId, reference } = session
  const success = cancel.result?.kind === 'cancelled'
  // Hộp đóng khi lệnh hủy đã có câu trả lời, hoặc khi không còn phiên để gửi.
  const dialog =
    confirming !== undefined &&
    viewId !== undefined &&
    reference !== undefined &&
    (!confirming.sent || cancel.sending)

  const toLookup = (
    <Link href={LOOKUP_PATH} className={buttonClass({ size: 'lg' })}>
      {t('actions.requestLink')}
    </Link>
  )
  const retry = (
    <Button size="lg" disabled={wait > 0} onClick={refresh}>
      {wait > 0 ? t('actions.retryAfter', { seconds: wait }) : t('actions.retry')}
    </Button>
  )
  const close = (
    <CloseButton
      className=""
      closing={session.closing}
      disabled={cancel.sending}
      onClose={() => void manageBooking.close()}
    />
  )
  const rooms = (
    <Link href="/rooms" className={SECONDARY}>
      {t('actions.viewRooms')}
    </Link>
  )

  const body = (() => {
    if (cancel.result?.kind === 'superseded') {
      return (
        <Standalone
          icon={ArrowLeftRight}
          state="superseded"
          contact={contact}
          actions={
            <Button size="lg" onClick={refresh}>
              {t('actions.loadOpen')}
            </Button>
          }
        />
      )
    }
    if (phase === 'none' || phase === 'expired' || phase === 'closed') {
      if (success) {
        return (
          <SuccessOnly
            sessionEnded
            contact={contact}
            actions={
              <>
                {toLookup}
                {rooms}
              </>
            }
          />
        )
      }
      return (
        <Standalone
          icon={phase === 'closed' ? LogOut : phase === 'expired' ? Clock : LockKeyhole}
          state={phase === 'none' ? 'unverified' : phase}
          contact={contact}
          actions={toLookup}
        />
      )
    }
    if (booking) {
      return (
        <Detail
          key={viewId}
          booking={booking}
          session={session}
          cancel={cancel}
          hotelName={hotelName}
          contact={contact}
          onRefresh={refresh}
          onAskCancel={ask}
        />
      )
    }
    if (phase === 'limited' || phase === 'unavailable') {
      if (success) {
        return (
          <SuccessOnly
            reference={reference}
            sessionEnded={false}
            contact={contact}
            actions={
              <>
                {rooms}
                {close}
              </>
            }
          />
        )
      }
      return (
        <>
          {cancel.open ? (
            <div className={`${CONTAINER} pt-4`}>
              <div className="mx-auto max-w-2xl">
                <Unresolved
                  open={cancel.open}
                  busy={false}
                  checkWait={wait}
                  onCheck={refresh}
                  onResend={ask}
                />
              </div>
            </div>
          ) : null}
          <Standalone
            icon={phase === 'limited' ? Hourglass : CloudOff}
            state={phase === 'limited' ? 'limited' : 'detailUnavailable'}
            contact={contact}
            actions={
              <>
                {retry}
                {close}
                {session.closeFailed ? (
                  <Alert tone="warning" announce title={t('actions.closeFailed')} />
                ) : null}
              </>
            }
          />
        </>
      )
    }
    return (
      <div className={`${PAGE} flex min-h-[40vh] items-center justify-center`}>
        <p role="status" className="flex items-center gap-3 text-lg">
          <LoaderCircle aria-hidden className="size-6 animate-spin text-primary" />
          {t('states.loading')}
        </p>
      </div>
    )
  })()

  return (
    <>
      {/* Đứng trước nội dung: hộp đóng xong thì nội dung mới (báo hủy thành công) mới nhận focus được. */}
      {viewId !== undefined && reference !== undefined ? (
        <CancelDialog
          open={dialog}
          busy={cancel.sending}
          reference={reference}
          booking={booking}
          onKeep={() => setConfirming(undefined)}
          onConfirm={() => {
            void manageBooking.cancel(locale)
            setConfirming({ sent: true })
          }}
        />
      ) : null}
      {body}
    </>
  )
}
