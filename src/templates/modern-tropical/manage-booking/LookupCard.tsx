'use client'

// Biểu mẫu tra cứu (S01, M07): mã đặt phòng và email. Kiểm hình dạng tại trang; PMS luôn trả lời giống nhau dù có
// đặt phòng khớp hay không, nên trang không bao giờ nói "tìm thấy".

import { ArrowRight, CalendarCheck, Mail, Send, Ticket } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Button, buttonClass } from '@/components/ui/Button'
import { ErrorSummary, type FieldError } from '@/components/ui/ErrorSummary'
import { TextField } from '@/components/ui/TextField'
import { useSecondsLeft } from '@/features/booking/client/countdown'
import type { LookupState } from '@/features/manage-booking/client/controller'
import { manageBooking } from '@/features/manage-booking/client/use-manage'
import type { LookupField } from '@/features/manage-booking/model'
import { Link } from '@/i18n/navigation'
import { Alert } from '../booking/Alert'
import { BOOKING_PATH, ContactRow, type Contact } from './shared'

export const LOOKUP_FIELD: Record<LookupField, string> = {
  reference: 'manage-reference',
  email: 'manage-email',
}
const FIELDS = ['reference', 'email'] as const

export function LookupCard({
  lookup,
  openSession,
  contact,
}: {
  lookup: LookupState
  openSession: boolean
  contact: Contact
}) {
  const t = useTranslations('manageBooking.lookup')
  const actions = useTranslations('manageBooking.actions')
  const { draft, errors, phase, problem } = lookup
  const wait = useSecondsLeft(problem?.kind === 'limited' ? problem.deadline : undefined)
  const message = (field: LookupField) => {
    const error = errors[field]
    return error ? t(`errors.${field}.${error}`) : undefined
  }
  // Tóm tắt lỗi chỉ dựng lại sau một lần gửi, để không giành focus khi khách đang sửa ô.
  const [summary, setSummary] = useState<FieldError[]>([])
  const shown = summary.filter((item) =>
    FIELDS.some((field) => LOOKUP_FIELD[field] === item.fieldId && errors[field]),
  )
  const submit = async () => {
    await manageBooking.submitLookup()
    const found = manageBooking.get().lookup.errors
    setSummary(
      FIELDS.flatMap((field) => {
        const error = found[field]
        return error
          ? [{ fieldId: LOOKUP_FIELD[field], message: t(`errors.${field}.${error}`) }]
          : []
      }),
    )
  }

  return (
    <section
      aria-labelledby="manage-lookup-title"
      className="rounded-card border border-border-soft bg-surface-card px-4 py-6 shadow-panel md:px-10 md:py-8"
    >
      <div aria-hidden className="flex items-center justify-center gap-4 text-primary">
        <span className="h-px w-16 bg-border-soft md:w-36" />
        <CalendarCheck className="size-11" strokeWidth={1.5} />
        <span className="h-px w-16 bg-border-soft md:w-36" />
      </div>
      <div className="mt-2 text-center">
        <h2 id="manage-lookup-title" className="text-2xl md:text-3xl">
          {t('title')}
        </h2>
        <p className="mx-auto mt-1 max-w-xl text-balance">{t('description')}</p>
      </div>
      {summary.length > 0 && shown.length > 0 ? (
        <div className="mt-4">
          <ErrorSummary errors={summary} />
        </div>
      ) : null}
      <form
        // `post` để mã và email không bao giờ lên URL, kể cả khi trình duyệt gửi trước lúc trang gắn sự kiện.
        method="post"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
        className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-start"
      >
        <TextField
          id={LOOKUP_FIELD.reference}
          name="reference"
          label={t('reference')}
          required
          placeholder={t('referencePlaceholder')}
          icon={<Ticket className="size-5" strokeWidth={1.6} />}
          value={draft.reference}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="uppercase placeholder:normal-case"
          error={message('reference')}
          onChange={(event) => manageBooking.setDraft('reference', event.target.value)}
          onBlur={() => manageBooking.tidyReference()}
        />
        <TextField
          id={LOOKUP_FIELD.email}
          name="email"
          type="email"
          label={t('email')}
          required
          placeholder={t('emailPlaceholder')}
          icon={<Mail className="size-5" strokeWidth={1.6} />}
          value={draft.email}
          maxLength={320}
          autoComplete="email"
          spellCheck={false}
          error={message('email')}
          onChange={(event) => manageBooking.setDraft('email', event.target.value)}
        />
        {/* Đệm bằng chiều cao nhãn để nút thẳng hàng với ô nhập, kể cả khi một ô có lỗi. */}
        <div className="lg:pt-[1.8125rem]">
          <Button
            type="submit"
            busy={phase === 'sending'}
            disabled={wait > 0}
            className="w-full lg:w-auto"
          >
            <Send aria-hidden className="size-5" strokeWidth={1.7} />
            {wait > 0 ? actions('retryAfter', { seconds: wait }) : t('submit')}
          </Button>
        </div>
      </form>
      {problem ? (
        <Alert
          tone="warning"
          size="base"
          announce
          title={t(`problems.${problem.kind}`)}
          className="mt-4"
        />
      ) : null}
      <noscript>
        <p className="mt-4 rounded-control bg-warning-bg p-3 text-warning-fg">{t('noscript')}</p>
      </noscript>
      <p className="mt-4 text-center text-[15px] text-muted">{t('referenceHint')}</p>
      <p className="mt-1 text-center text-[15px] text-muted">{t('haveLink')}</p>
      {openSession ? (
        <p className="mt-4 text-center">
          <Link href={BOOKING_PATH} className={buttonClass({ variant: 'secondary' })}>
            {t('resume')}
            <ArrowRight aria-hidden className="size-5" />
          </Link>
        </p>
      ) : null}
      <div className="mt-4 border-t border-border-soft pt-3 text-[15px]">
        <ContactRow contact={contact} intro={t('support')} />
      </div>
    </section>
  )
}
