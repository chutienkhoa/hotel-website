'use client'

// Các card của trang kết quả đặt phòng (mockup FE-07-S05 v02): card kết quả có trang trí, summary card gộp mã,
// trạng thái, tổng tiền và khách sạn, card "Lưu ý" và card hỗ trợ. Chỉ trình bày giá trị được truyền vào.

import {
  BedDouble,
  CalendarCheck,
  Clock,
  Coins,
  Headphones,
  Info,
  Mail,
  Phone,
  type LucideIcon,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useId, type ReactNode } from 'react'
import { classNames } from '@/components/ui/class-names'
import { mailHref, phoneHref } from '@/features/website-config/view-model'
import type { SupportInfo } from './BookingState'
import { CopyButton } from './CopyButton'
import { Badge, useArrival, type Tone } from './parts'
import { ResultScenery, Sparkles } from './ResultDecoration'

export const RESULT_CARD = 'rounded-card border border-border-soft bg-surface-card shadow-panel'

/**
 * Card kết quả: dấu hiệu trạng thái, tiêu đề, lời giải thích (được đọc lên khi xuất hiện), rồi summary card. Sắc độ
 * quyết định màu trang trí; `celebrate` chỉ dành cho đặt phòng đã xác nhận còn trọn vẹn.
 */
export function ResultHero({
  icon: Icon,
  tone,
  celebrate = false,
  title,
  children,
  summary,
}: {
  icon: LucideIcon
  tone: Tone
  celebrate?: boolean
  title: string
  children: ReactNode
  summary?: ReactNode
}) {
  const heading = useArrival<HTMLHeadingElement>()
  return (
    <div data-tone={tone} className={`mt-result-card overflow-hidden ${RESULT_CARD}`}>
      <div
        role="status"
        className={classNames(
          'relative isolate flex flex-col items-center px-4 pt-7 text-center md:px-8 md:pt-9',
          summary ? 'pb-7' : 'pb-9 md:pb-11',
        )}
      >
        <ResultScenery />
        <span className="relative flex justify-center">
          {celebrate ? <Sparkles /> : null}
          <span className="mt-result-medal flex size-18 items-center justify-center rounded-full md:size-22">
            <Icon aria-hidden className="size-9 md:size-12" strokeWidth={2.75} />
          </span>
        </span>
        <h2
          ref={heading}
          tabIndex={-1}
          className="mt-4 text-2xl text-balance break-words outline-none md:text-4xl"
        >
          {title}
        </h2>
        <div className="mt-2 max-w-xl space-y-1 text-base text-text md:mt-3 md:text-lg">
          {children}
        </div>
      </div>
      {summary ? <div className="relative px-3 pb-3 md:px-7 md:pb-7">{summary}</div> : null}
    </div>
  )
}

/** Một ô của summary card: icon, nhãn và giá trị. Đường chia đổi theo bố cục dọc, 2 × 2 và ngang. */
function Item({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="flex min-w-0 items-center gap-3 border-border-soft py-4 not-first:border-t md:px-5 md:nth-2:border-t-0 md:even:border-l md:max-xl:odd:last:col-span-2 xl:border-t-0! xl:px-5 xl:py-1 xl:not-first:border-l min-[90rem]:px-7">
      <Icon aria-hidden className="mt-result-icon size-7 shrink-0 md:size-8" strokeWidth={1.6} />
      {children}
    </div>
  )
}

const LABEL = 'text-[15px] leading-snug text-muted'
const VALUE = 'mt-1 text-xl leading-snug font-bold [overflow-wrap:anywhere]'

export function ResultSummary({
  reference,
  status,
  total,
  totalNote,
  hotelName,
}: {
  reference: string
  status: { icon: LucideIcon; tone: Tone; label: string }
  /** Vắng khi trạng thái không trình bày tổng tiền. */
  total?: string
  /** Một câu dưới tổng tiền, ví dụ "Không yêu cầu đặt cọc.". */
  totalNote?: string
  hotelName?: string
}) {
  const t = useTranslations('booking.checkout')
  return (
    <dl className="grid rounded-panel border border-border-soft bg-surface-card px-3 text-left shadow-panel md:grid-cols-2 md:px-0 md:py-1 xl:auto-cols-fr xl:grid-flow-col xl:grid-cols-none xl:py-5">
      <Item icon={CalendarCheck}>
        <div className="min-w-0">
          <dt className={LABEL}>{t('result.reference')}</dt>
          <dd className="flex flex-wrap items-center gap-x-1 md:gap-x-2">
            <span className="text-lg leading-snug font-bold tracking-wide [overflow-wrap:anywhere] md:text-xl">
              {reference}
            </span>
            <CopyButton value={reference} label={t('result.reference')} />
          </dd>
        </div>
      </Item>
      <Item icon={status.icon}>
        <div className="min-w-0">
          <dt className={LABEL}>{t('result.status')}</dt>
          <dd className="mt-1.5">
            <Badge tone={status.tone}>{status.label}</Badge>
          </dd>
        </div>
      </Item>
      {total === undefined ? null : (
        <Item icon={Coins}>
          <div className="min-w-0">
            <dt className={LABEL}>{t('summary.total')}</dt>
            <dd className={`${VALUE} text-primary md:text-[22px]`}>{total}</dd>
            {totalNote ? (
              <dd className="mt-1 text-sm leading-snug text-muted">{totalNote}</dd>
            ) : null}
          </div>
        </Item>
      )}
      {hotelName ? (
        <Item icon={BedDouble}>
          {/* Tên đứng trên nhãn như mockup; thứ tự đọc vẫn là nhãn rồi tên. */}
          <div className="flex min-w-0 flex-col-reverse">
            <dt className={`mt-1 ${LABEL}`}>{t('result.hotel')}</dt>
            <dd className="text-lg leading-snug font-bold [overflow-wrap:anywhere]">{hotelName}</dd>
          </div>
        </Item>
      ) : null}
    </dl>
  )
}

const CARD_TITLE = 'font-body text-xl leading-snug font-semibold'

/** "Lưu ý quan trọng" hoặc "Các bước tiếp theo" (`ordered`). */
export function ResultNotes({
  title,
  items,
  ordered = false,
}: {
  title: string
  items: readonly ReactNode[]
  ordered?: boolean
}) {
  const heading = useId()
  const List = ordered ? 'ol' : 'ul'
  return (
    <section aria-labelledby={heading} className={`flex min-w-0 p-2 text-left ${RESULT_CARD}`}>
      <div className="mt-result-note flex flex-1 gap-3 rounded-panel p-4 md:gap-4 md:p-6">
        <Info aria-hidden className="mt-result-icon size-7 shrink-0 md:size-8" strokeWidth={1.6} />
        <div className="min-w-0">
          <h2 id={heading} className={`${CARD_TITLE} text-primary`}>
            {title}
          </h2>
          <List
            className={classNames(
              'mt-3 space-y-1.5 pl-5 text-base leading-normal break-words',
              ordered ? 'list-decimal' : 'list-disc',
            )}
          >
            {items.map((item, index) => (
              <li key={index}>{item}</li>
            ))}
          </List>
        </div>
      </div>
    </section>
  )
}

const ROW =
  'flex min-h-12 items-center gap-3 rounded-control border border-border-soft bg-surface-card px-4 py-2 shadow-xs'

function Contact({
  icon: Icon,
  label,
  value,
  href,
}: {
  icon: LucideIcon
  label: string
  value: string
  href?: string
}) {
  const shown = (
    <>
      <Icon aria-hidden className="mt-result-icon size-5 shrink-0" strokeWidth={1.8} />
      {href ? null : <span className="sr-only">{label}: </span>}
      <span className="min-w-0 [overflow-wrap:anywhere]">{value}</span>
    </>
  )
  return (
    <li>
      {href ? (
        <a href={href} aria-label={`${label}: ${value}`} className={`${ROW} hover:border-primary`}>
          {shown}
        </a>
      ) : (
        <p className={ROW}>{shown}</p>
      )}
    </li>
  )
}

/** Điện thoại, email, giờ lễ tân: chỉ hiện cái khách sạn công bố. Không có gì thì không dựng card. */
export function ResultSupport({ contact, hours }: SupportInfo) {
  const t = useTranslations('booking.checkout.states.support')
  const heading = useId()
  const { phone, email } = contact
  if (!phone && !email && !hours) return null
  return (
    <section aria-labelledby={heading} className={`min-w-0 p-4 text-left md:p-6 ${RESULT_CARD}`}>
      <div className="flex gap-3 md:gap-4">
        <Headphones
          aria-hidden
          className="mt-result-icon size-8 shrink-0 md:size-10"
          strokeWidth={1.6}
        />
        <div className="min-w-0">
          <h2 id={heading} className={CARD_TITLE}>
            {t('title')}
          </h2>
          <p className="mt-1 text-[15px] leading-normal text-muted">{t('description')}</p>
        </div>
      </div>
      <ul className="mt-4 space-y-2 text-base">
        {phone ? (
          <Contact icon={Phone} label={t('phone')} value={phone} href={phoneHref(phone)} />
        ) : null}
        {email ? (
          <Contact icon={Mail} label={t('email')} value={email} href={mailHref(email)} />
        ) : null}
        {hours ? (
          <li className={ROW}>
            <Clock aria-hidden className="mt-result-icon size-5 shrink-0" strokeWidth={1.8} />
            <span className="sr-only">{t('hours')}: </span>
            <span lang={hours.lang} className="min-w-0 break-words whitespace-pre-line">
              {hours.text}
            </span>
          </li>
        ) : null}
      </ul>
    </section>
  )
}
