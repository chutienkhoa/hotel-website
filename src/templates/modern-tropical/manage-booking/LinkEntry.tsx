'use client'

// Mở liên kết từ email (S03). Trang KHÔNG tự đổi liên kết: chỉ nút "Xác nhận truy cập" mới dùng nó (Q8-4). Không hiện
// token, mã, email hay dữ liệu đặt phòng. 20 phút là thời hạn phiên sau khi xác minh, không phải hạn của liên kết.

import {
  ArrowRight,
  CloudOff,
  Clock,
  Hourglass,
  Info,
  Link2Off,
  LockKeyhole,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { Button } from '@/components/ui/Button'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import type { LinkState } from '@/features/manage-booking/client/controller'
import { manageBooking } from '@/features/manage-booking/client/use-manage'
import { Link } from '@/i18n/navigation'
import { BookingState } from '../booking/checkout/BookingState'
import { useArrival } from '../booking/checkout/parts'
import { CenteredPage, ContactRow, TEXT_LINK, type Contact } from './shared'

type Failure = Extract<LinkState['phase'], 'invalid' | 'unknown' | 'limited' | 'unavailable'>

const FAILURE_ICON: Record<Failure, LucideIcon> = {
  invalid: Link2Off,
  unknown: Link2Off,
  limited: Hourglass,
  unavailable: CloudOff,
}

function NewLink({ disabled }: { disabled: boolean }) {
  const t = useTranslations('manageBooking.actions')
  return (
    <button
      type="button"
      disabled={disabled}
      className={`${TEXT_LINK} disabled:cursor-default disabled:text-muted`}
      onClick={() => manageBooking.requestNewLink()}
    >
      {t('newLink')}
    </button>
  )
}

/** Liên kết không dùng được, chưa rõ, quá giới hạn hoặc gián đoạn (S10). */
function LinkProblem({ phase, wait, contact }: { phase: Failure; wait: number; contact: Contact }) {
  const t = useTranslations('manageBooking')
  // Chắc chắn liên kết chưa bị dùng thì còn bấm lại được; còn lại chỉ xin liên kết mới.
  const retry = phase === 'limited' || phase === 'unavailable'
  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-8 pb-14 md:px-8">
      <BookingState
        announce
        icon={FAILURE_ICON[phase]}
        badge={t(`states.${phase}.badge`)}
        title={t(`states.${phase}.title`)}
        description={t(`states.${phase}.description`)}
        actions={
          retry ? (
            <>
              <Button
                size="lg"
                disabled={wait > 0}
                onClick={() => void manageBooking.confirmLink()}
              >
                {wait > 0 ? t('actions.retryAfter', { seconds: wait }) : t('actions.retry')}
              </Button>
              <Button variant="secondary" size="lg" onClick={() => manageBooking.requestNewLink()}>
                {t('actions.newLink')}
              </Button>
            </>
          ) : (
            <Button size="lg" onClick={() => manageBooking.requestNewLink()}>
              {t('actions.newLink')}
            </Button>
          )
        }
        support={{ contact }}
      />
    </div>
  )
}

function Ready({
  hotelName,
  contact,
  busy,
}: {
  hotelName: string
  contact: Contact
  busy: boolean
}) {
  const t = useTranslations('manageBooking.link')
  const heading = useArrival<HTMLHeadingElement>()
  const facts = [
    { icon: ShieldCheck, title: t('safeTitle'), text: t('safeText') },
    { icon: Clock, title: t('sessionTitle'), text: t('sessionText') },
    { icon: Info, title: t('ignoreTitle'), text: t('ignoreText') },
  ]
  return (
    <CenteredPage>
      <span className="flex h-24 w-44 items-center justify-center rounded-[50%] bg-note-bg text-primary">
        <LockKeyhole aria-hidden className="size-14" strokeWidth={1.4} />
      </span>
      <h1
        ref={heading}
        tabIndex={-1}
        className="mt-5 text-3xl text-balance outline-none md:text-[2.5rem]"
      >
        {t('title')}
      </h1>
      <p className="mx-auto mt-3 max-w-2xl text-lg text-balance break-words md:text-xl">
        {t('description', { hotel: hotelName })}
      </p>
      <ul className="mt-6 w-full max-w-2xl space-y-4 rounded-panel bg-note-bg p-5 text-left">
        {facts.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-4">
            <Icon aria-hidden className="mt-0.5 size-7 shrink-0 text-primary" strokeWidth={1.6} />
            <div className="min-w-0">
              <p className="font-semibold text-heading">{title}</p>
              <p className="text-[15px]">{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <Button
        size="lg"
        busy={busy}
        className="mt-6 min-h-14 w-full max-w-md"
        onClick={() => void manageBooking.confirmLink()}
      >
        {t('confirm')}
        <ArrowRight aria-hidden className="size-5" />
      </Button>
      <p role="status" className="sr-only">
        {busy ? t('opening') : ''}
      </p>
      <p className="mt-3 flex flex-wrap items-center justify-center gap-x-6">
        <Link href="/" className={TEXT_LINK}>
          {t('home')}
        </Link>
        <NewLink disabled={busy} />
      </p>
      <div className="mt-3 text-[15px]">
        <ContactRow contact={contact} intro={t('support')} />
      </div>
    </CenteredPage>
  )
}

export function LinkEntry({
  hotelName,
  contact,
  link,
}: {
  hotelName: string
  contact: Contact
  link: LinkState
}) {
  const wait = useSecondsLeft(link.phase === 'limited' ? link.deadline : undefined)
  const { phase } = link
  if (
    phase === 'invalid' ||
    phase === 'unknown' ||
    phase === 'limited' ||
    phase === 'unavailable'
  ) {
    return <LinkProblem phase={phase} wait={wait} contact={contact} />
  }
  // `opened`: đang chuyển sang chi tiết, giữ nút ở trạng thái đang mở.
  return <Ready hotelName={hotelName} contact={contact} busy={phase !== 'idle'} />
}
