'use client'

import { Send } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { ErrorSummary, type FieldError } from '@/components/ui/ErrorSummary'
import { Notice } from '@/components/ui/Notice'
import { SelectField } from '@/components/ui/SelectField'
import { TextareaField } from '@/components/ui/TextareaField'
import { TextField } from '@/components/ui/TextField'
import { CHALLENGE_ACTION } from '@/features/anti-bot/actions'
import { useTurnstile } from '@/features/anti-bot/client/use-turnstile'
import {
  CONTACT_LIMITS,
  CONTACT_SUBJECTS,
  INQUIRY_ENDPOINT,
  INQUIRY_FIELDS,
  newSubmissionId,
  normalizeInquiry,
  validateInquiry,
  type InquiryField,
  type InquiryOutcome,
  type InquiryProblem,
  type InquiryProblems,
  type InquiryValues,
} from '@/features/contact/inquiry'
import { Link } from '@/i18n/navigation'
import { TurnstileField } from '../TurnstileField'
import type { ContactLink } from './DirectContact'
import { CARD, CARD_TITLE } from './card'

const EMPTY: InquiryValues = { fullName: '', email: '', subject: '', message: '' }
// Quá thời gian này trình duyệt coi là chưa rõ kết quả; gửi lại dùng cùng mã nên không tạo lời nhắn thứ hai.
const SEND_TIMEOUT_MS = 20_000
const FIELD_ID: Record<InquiryField, string> = {
  fullName: 'contact-name',
  email: 'contact-email',
  subject: 'contact-subject',
  message: 'contact-message',
}
const STATUSES: InquiryOutcome['status'][] = [
  'accepted',
  'invalid',
  'blocked',
  'challenge-failed',
  'challenge-unavailable',
  'limited',
  'unavailable',
  'conflict',
  'unknown',
]

const subscribe = () => () => {}

/** Đọc phản hồi của `/api/contact`; hình dạng lạ hay không phải JSON đều là chưa rõ kết quả. */
async function readOutcome(response: Response): Promise<InquiryOutcome> {
  const body: unknown = await response.json()
  if (typeof body !== 'object' || body === null || !('status' in body)) return { status: 'unknown' }
  const status = STATUSES.find((item) => item === body.status)
  if (!status) return { status: 'unknown' }
  if (status !== 'invalid') return { status }
  const names: unknown[] = 'fields' in body && Array.isArray(body.fields) ? body.fields : []
  return { status, fields: INQUIRY_FIELDS.filter((name) => names.includes(name)) }
}

/**
 * Biểu mẫu "Gửi lời nhắn" (M13). Chỉ báo đã tiếp nhận khi PMS đã lưu lời nhắn; không nói email đã gửi. Dữ liệu
 * khách chỉ nằm trong state của trang: không vào URL, bộ nhớ trình duyệt hay analytics. Nút gửi chỉ bật khi
 * JavaScript đã sẵn sàng nên trình duyệt không bao giờ tự gửi form.
 */
export function ContactForm({
  contacts,
  privacyPublished,
  turnstileSiteKey,
}: {
  contacts: ContactLink[]
  privacyPublished: boolean
  /** Khóa công khai Turnstile (FE-09 M4); vắng khi website chưa cấu hình. */
  turnstileSiteKey?: string
}) {
  const t = useTranslations('contact')
  const locale = useLocale()
  const ready = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const [values, setValues] = useState(EMPTY)
  const [problems, setProblems] = useState<InquiryProblems>({})
  const [summary, setSummary] = useState<FieldError[]>([])
  const [outcome, setOutcome] = useState<InquiryOutcome>()
  const [sending, setSending] = useState(false)
  const [website, setWebsite] = useState('')
  // Chặn bấm đúp trước khi state kịp cập nhật.
  const inFlight = useRef(false)
  const startedAt = useRef(0)
  // Mã của một lời nhắn: gửi lại cùng nội dung giữ mã, đổi nội dung thì mã mới.
  const submission = useRef<{ id: string; content: string }>(undefined)
  const done = useRef<HTMLDivElement>(null)
  const verifyHint = useId()
  const challenge = useTurnstile({
    siteKey: turnstileSiteKey,
    action: CHALLENGE_ACTION.contactInquiry,
    language: locale,
  })

  useEffect(() => {
    startedAt.current = performance.now()
  }, [])
  useEffect(() => {
    if (outcome?.status === 'accepted') done.current?.focus()
  }, [outcome])

  const message = (field: InquiryField, problem: InquiryProblem) =>
    t(`errors.${field}.${problem}`, {
      min: CONTACT_LIMITS.messageMin,
      max: field === 'fullName' ? CONTACT_LIMITS.name : CONTACT_LIMITS.messageMax,
    })

  function showProblems(found: InquiryProblems) {
    setProblems(found)
    setSummary(
      INQUIRY_FIELDS.flatMap((field) => {
        const problem = found[field]
        return problem ? [{ fieldId: FIELD_ID[field], message: message(field, problem) }] : []
      }),
    )
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Chưa xác minh xong thì không gửi, kể cả khi khách bấm Enter trong một ô.
    const { token } = challenge
    if (inFlight.current || token === undefined) return
    const found = validateInquiry(values)
    showProblems(found)
    setOutcome(undefined)
    if (Object.keys(found).length > 0) return
    const normalized = normalizeInquiry(values)
    const content = JSON.stringify([locale, ...INQUIRY_FIELDS.map((field) => normalized[field])])
    if (submission.current?.content !== content) {
      submission.current = { id: newSubmissionId(), content }
    }
    inFlight.current = true
    setSending(true)
    let result: InquiryOutcome
    try {
      const response = await fetch(INQUIRY_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: submission.current.id,
          locale,
          ...normalized,
          website,
          elapsedMs: Math.round(performance.now() - startedAt.current),
          turnstileToken: token,
        }),
        cache: 'no-store',
        signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
      })
      result = await readOutcome(response)
    } catch {
      result = { status: 'unknown' }
    }
    inFlight.current = false
    setSending(false)
    // Token dùng một lần: xin token mới cho lần gửi sau.
    challenge.reset()
    if (result.status === 'conflict') submission.current = undefined
    if (result.status === 'invalid' && result.fields.length > 0) {
      showProblems(Object.fromEntries(result.fields.map((field) => [field, 'format'])))
    }
    if (result.status === 'accepted') {
      submission.current = undefined
      setValues(EMPTY)
    }
    setOutcome(result)
  }

  const set = (field: InquiryField) => (event: { target: { value: string } }) => {
    const { value } = event.target
    setValues((current) => ({ ...current, [field]: value }))
  }
  const error = (field: InquiryField) => {
    const problem = problems[field]
    return problem ? message(field, problem) : undefined
  }

  if (outcome?.status === 'accepted') {
    return (
      <div className={CARD}>
        <h2 id="contact-form" className={CARD_TITLE}>
          {t('form.title')}
        </h2>
        <div ref={done} tabIndex={-1} className="mt-6">
          <Notice tone="success" title={t('result.accepted.title')} announce>
            <p>{t('result.accepted.description')}</p>
          </Notice>
        </div>
        <Button
          variant="secondary"
          size="lg"
          className="mt-5 w-full"
          onClick={() => {
            startedAt.current = performance.now()
            setOutcome(undefined)
          }}
        >
          {t('result.accepted.again')}
        </Button>
      </div>
    )
  }

  return (
    <div className={CARD}>
      <h2 id="contact-form" className={CARD_TITLE}>
        {t('form.title')}
      </h2>
      <p className="mt-2 text-[15px] leading-[1.6]">{t('form.description')}</p>
      <form
        method="post"
        noValidate
        onSubmit={send}
        aria-labelledby="contact-form"
        className="mt-6 xl:mt-8"
      >
        <ErrorSummary errors={summary} />
        <div className={`grid gap-5 md:grid-cols-2 md:gap-x-7 ${summary.length > 0 ? 'mt-5' : ''}`}>
          <TextField
            id={FIELD_ID.fullName}
            name="fullName"
            label={t('form.fullName')}
            placeholder={t('form.fullNamePlaceholder')}
            autoComplete="name"
            required
            readOnly={sending}
            value={values.fullName}
            onChange={set('fullName')}
            error={error('fullName')}
          />
          <TextField
            id={FIELD_ID.email}
            name="email"
            type="email"
            label={t('form.email')}
            placeholder={t('form.emailPlaceholder')}
            autoComplete="email"
            required
            readOnly={sending}
            value={values.email}
            onChange={set('email')}
            error={error('email')}
          />
          <div className="md:col-span-2">
            <SelectField
              id={FIELD_ID.subject}
              name="subject"
              label={t('form.subject')}
              required
              disabled={sending}
              value={values.subject}
              onChange={set('subject')}
              error={error('subject')}
              options={[
                { value: '', label: t('form.subjectPlaceholder') },
                ...CONTACT_SUBJECTS.map((subject) => ({
                  value: subject,
                  label: t(`subjects.${subject}`),
                })),
              ]}
            />
          </div>
          <div className="md:col-span-2">
            <TextareaField
              id={FIELD_ID.message}
              name="message"
              label={t('form.message')}
              placeholder={t('form.messagePlaceholder')}
              rows={6}
              required
              readOnly={sending}
              value={values.message}
              onChange={set('message')}
              error={error('message')}
            />
          </div>
        </div>
        {/* Ô bẫy bot: ngoài màn hình, ngoài thứ tự Tab và cây trợ năng; người thật để trống. */}
        <div aria-hidden className="absolute -left-[9999px] size-px overflow-hidden">
          <label>
            Website
            <input
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
            />
          </label>
        </div>
        {outcome && !(outcome.status === 'invalid' && outcome.fields.length > 0) ? (
          <div className="mt-5">
            <Notice
              tone={outcome.status === 'unknown' ? 'warning' : 'error'}
              title={t(`result.${outcome.status}.title`)}
              announce
            >
              <p>{t(`result.${outcome.status}.description`)}</p>
              {contacts.length > 0 ? (
                <p className="mt-1 flex flex-wrap gap-x-4">
                  {contacts.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      className="inline-flex min-h-11 items-center font-semibold break-all underline underline-offset-4"
                    >
                      {item.value}
                    </a>
                  ))}
                </p>
              ) : null}
            </Notice>
          </div>
        ) : null}
        <div className={challenge.occupied ? 'mt-6' : undefined}>
          <TurnstileField challenge={challenge} statusId={verifyHint} contacts={contacts} />
        </div>
        <Button
          type="submit"
          size="lg"
          className={challenge.occupied ? 'mt-2 w-full' : 'mt-6 w-full'}
          busy={sending}
          disabled={!ready || challenge.token === undefined}
          aria-describedby={challenge.token === undefined ? verifyHint : undefined}
        >
          <Send aria-hidden className="size-5" strokeWidth={1.7} />
          {t('form.submit')}
        </Button>
        <p className="mt-3 text-center text-[13px] leading-[1.5] text-muted">{t('form.privacy')}</p>
        {privacyPublished ? (
          <p className="text-center text-[13px] leading-[1.5]">
            {/* Mở tab mới có chủ ý (ADR 031): chuyển trang cùng tab sẽ mất lời nhắn đang gõ. */}
            <Link
              href="/privacy"
              target="_blank"
              rel="noopener"
              className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            >
              {t('form.privacyLink')}
            </Link>
          </p>
        ) : null}
        <noscript>
          <p className="mt-3 text-center text-[15px]">{t('form.noscript')}</p>
        </noscript>
      </form>
    </div>
  )
}
