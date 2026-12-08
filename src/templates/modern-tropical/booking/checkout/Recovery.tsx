'use client'

// Chưa biết PMS đã tạo đặt phòng hay chưa (Cổng 5: S10; ADR 034). Không nói thành công hay thất bại, không mã giả,
// không lối đặt mới. "Kiểm tra lại" hỏi đúng một lần; "Gửi lại" chỉ khi server cho phép và trang còn đúng nội dung
// đã gửi. Trang không tự gửi lại.

import { CloudCog, Headset, RefreshCw, Send, TriangleAlert } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useId } from 'react'
import { buttonClass, Button } from '@/components/ui/Button'
import { CHALLENGE_ACTION } from '@/features/anti-bot/actions'
import { useTurnstile } from '@/features/anti-bot/client/use-turnstile'
import { bookingCheckout } from '@/features/booking/client/instance'
import { directContacts } from '../../contact/DirectContact'
import { TurnstileField } from '../../TurnstileField'
import { Alert } from '../Alert'
import { HotelLink } from '../HotelLink'
import { Support } from './BookingState'
import { Badge, Medallion, Notes, useArrival } from './parts'
import { BackLink, StepPage, type Checkout } from './shared'
import { StaySummary } from './StaySummary'
import { useNoticeWait } from './use-notice-wait'

export function Recovery({ checkout }: { checkout: Checkout }) {
  const t = useTranslations('booking.checkout')
  const locale = useLocale()
  const heading = useArrival<HTMLHeadingElement>()
  const { phase, unresolved, sent, notice, facts } = checkout.flow
  const wait = useNoticeWait(notice)
  const verifyHint = useId()
  // Gửi lại là một thao tác ghi mới nên cần token mới (FE-09 M4). Kiểm tra trạng thái thì không.
  const challenge = useTurnstile({
    siteKey: checkout.turnstileSiteKey,
    action: CHALLENGE_ACTION.bookingSubmit,
    language: locale,
  })
  if (!unresolved) return null

  const checking = phase === 'checking'
  const lost = unresolved === 'lost'
  const resend = unresolved === 'retryable' && sent?.guest !== undefined
  const reason = unresolved === 'retryable' && !resend ? 'retryableAfterReload' : unresolved
  // Chỉ khi trang còn nhớ báo giá đã gửi, đúng ngôn ngữ; giá ghi rõ là của báo giá trước đó.
  const stay = sent?.locale === locale ? sent.quote : undefined
  const next = lost
    ? [t('recovery.nextContact'), t('recovery.nextNew')]
    : [t('recovery.nextCheck'), t('recovery.nextContact'), t('recovery.nextNew')]
  const waiting = (label: string) => (wait > 0 ? t('actions.retryAfter', { seconds: wait }) : label)

  return (
    <StepPage title={t('pageTitle.result')} step="result" rooms={checkout.roomsHref}>
      <div className="mt-5 space-y-5">
        <div className="flex flex-col items-center rounded-panel border border-border-soft bg-surface-card px-4 py-8 text-center md:px-8">
          <Medallion icon={CloudCog} tone="warning" />
          <div role="status">
            <h2 ref={heading} tabIndex={-1} className="mt-4 text-2xl outline-none md:text-3xl">
              {t('recovery.title')}
            </h2>
            {checking ? (
              <p className="mt-3">
                <Badge tone="warning">{t('recovery.badgeChecking')}</Badge>
              </p>
            ) : null}
            <p className="mx-auto mt-3 max-w-xl">{t(`recovery.reasons.${reason}`)}</p>
          </div>
        </div>
        <Alert tone="error" icon={TriangleAlert} title={t('recovery.doNotRebookTitle')} size="base">
          <p>{t(lost ? 'recovery.doNotRebookLost' : 'recovery.doNotRebook')}</p>
        </Alert>
        <div className={stay ? 'grid gap-5 xl:grid-cols-2 xl:items-start' : 'space-y-5'}>
          {stay ? (
            <StaySummary
              quote={stay}
              facts={facts}
              totalLabel={t('summary.previousTotal')}
              total={stay.quote.total}
            />
          ) : null}
          <div className="space-y-5">
            <Notes title={t('recovery.nextTitle')} items={next} ordered />
            <Support {...checkout.support} flush />
          </div>
        </div>
        {notice?.kind === 'limited' ? (
          <Alert tone="warning" title={t('states.limited.title')} announce size="base">
            <p>{t('states.limited.description')}</p>
          </Alert>
        ) : null}
        {notice?.kind === 'unavailable' ? (
          <Alert tone="warning" title={t('states.outage.title')} announce size="base">
            <p>{t('states.outage.description')}</p>
          </Alert>
        ) : null}
        {notice?.kind === 'closed' ? (
          <Alert tone="warning" title={t('states.closed.title')} announce size="base">
            <p>{t('states.closed.description')}</p>
          </Alert>
        ) : null}
        {notice?.kind === 'challenge' ? (
          <Alert
            tone="warning"
            title={t(`notices.challenge.${notice.reason}.title`)}
            announce
            size="base"
          >
            <p>{t(`notices.challenge.${notice.reason}.description`)}</p>
          </Alert>
        ) : null}
        {resend ? (
          <div className="md:ml-auto md:max-w-sm">
            <TurnstileField
              challenge={challenge}
              statusId={verifyHint}
              contacts={directContacts(checkout.support.contact)}
            />
          </div>
        ) : null}
        <div className="flex flex-col-reverse gap-3 md:flex-row md:items-center md:justify-between">
          <BackLink href="/" label={t('actions.home')} className="self-center md:self-auto" />
          <div className="flex flex-col-reverse gap-3 md:flex-row md:flex-wrap md:justify-end">
            <HotelLink
              contact={checkout.link}
              className={buttonClass({ variant: lost ? 'primary' : 'secondary', size: 'lg' })}
            >
              <Headset aria-hidden className="size-5" />
              {t('actions.contact')}
            </HotelLink>
            {resend ? (
              <Button
                size="lg"
                variant="secondary"
                disabled={checking || wait > 0 || challenge.token === undefined}
                aria-describedby={challenge.token === undefined ? verifyHint : undefined}
                onClick={() => void bookingCheckout.submit(locale, challenge.token)}
              >
                <Send aria-hidden className="size-5" />
                {waiting(t('actions.resend'))}
              </Button>
            ) : null}
            {lost ? null : (
              <Button
                size="lg"
                busy={checking}
                disabled={wait > 0}
                onClick={() => void bookingCheckout.check(locale)}
              >
                <RefreshCw aria-hidden className="size-5" />
                {waiting(t('actions.check'))}
              </Button>
            )}
          </div>
        </div>
      </div>
    </StepPage>
  )
}
