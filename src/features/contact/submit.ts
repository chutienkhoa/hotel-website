import 'server-only'
import { CHALLENGE_ACTION } from '@/features/anti-bot/actions'
import { verifyChallenge } from '@/features/anti-bot/verify'
import { sendContactInquiry, type PmsFailure } from '@/lib/pms'
import { isJson, readBody, sameSite } from '@/lib/request/guard'
import { pmsContextFrom } from '@/lib/request/pms-context'
import {
  INQUIRY_FIELDS,
  isContactSubject,
  MIN_FILL_MS,
  normalizeInquiry,
  validateInquiry,
  type InquiryOutcome,
  type InquiryPayload,
} from './inquiry'
import { takeContactSlot, takeContactVerifySlot } from './rate-limit'
import { contentLocale } from '@/i18n/locales'
import { isAppLocale } from '@/i18n/messages'

// `POST /api/contact` (ADR 030): kiểm tại biên, chống spam, rồi chuyển cho PMS. Không ghi thân, tên, email hay
// nội dung vào log; mọi phản hồi `no-store`.

const MAX_BODY_BYTES = 16 * 1024
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const KEYS = ['submissionId', 'locale', 'website', 'elapsedMs', ...INQUIRY_FIELDS]

const STATUS: Record<InquiryOutcome['status'], number> = {
  accepted: 202,
  invalid: 400,
  blocked: 422,
  'challenge-failed': 403,
  'challenge-unavailable': 503,
  limited: 429,
  unavailable: 503,
  conflict: 409,
  unknown: 502,
}

function answer(
  outcome: InquiryOutcome,
  status = STATUS[outcome.status],
  retryAfterSeconds?: number,
): Response {
  return Response.json(outcome, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
      ...(retryAfterSeconds === undefined ? {} : { 'Retry-After': String(retryAfterSeconds) }),
    },
  })
}

const refused = (status: number) => answer({ status: 'blocked' }, status)

/** Đúng hình dạng form gửi: đủ và chỉ các khóa đã biết, đúng kiểu. Không có trường người nhận. */
function parsePayload(text: string): InquiryPayload | undefined {
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return undefined
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return undefined
  const entries = new Map<string, unknown>(Object.entries(value))
  const token = entries.get('turnstileToken')
  const expected = KEYS.length + (entries.has('turnstileToken') ? 1 : 0)
  if (entries.size !== expected || !KEYS.every((key) => entries.has(key))) return undefined
  if (token !== undefined && typeof token !== 'string') return undefined
  const string = (key: string) => {
    const item = entries.get(key)
    return typeof item === 'string' ? item : undefined
  }
  const submissionId = string('submissionId')
  const locale = string('locale')
  const website = string('website')
  const fullName = string('fullName')
  const email = string('email')
  const subject = string('subject')
  const message = string('message')
  const elapsedMs = entries.get('elapsedMs')
  if (
    submissionId === undefined ||
    !UUID.test(submissionId) ||
    !isAppLocale(locale) ||
    website === undefined ||
    fullName === undefined ||
    email === undefined ||
    subject === undefined ||
    message === undefined ||
    typeof elapsedMs !== 'number' ||
    !Number.isFinite(elapsedMs)
  ) {
    return undefined
  }
  return {
    submissionId,
    locale,
    website,
    fullName,
    email,
    subject,
    message,
    elapsedMs,
    ...(token === undefined ? {} : { turnstileToken: token }),
  }
}

function failureOutcome(failure: PmsFailure): InquiryOutcome {
  if (failure.kind === 'invalid-request') return { status: 'invalid', fields: [] }
  if (failure.kind !== 'pms-error') return { status: 'unknown' }
  switch (failure.code) {
    case 'CONTACT_UNAVAILABLE':
      return { status: 'unavailable' }
    case 'RATE_LIMITED':
      return { status: 'limited' }
    case 'IDEMPOTENCY_KEY_REUSED':
      return { status: 'conflict' }
    case 'INVALID_INPUT':
      return {
        status: 'invalid',
        fields: INQUIRY_FIELDS.filter((name) => failure.fields.some((item) => item.field === name)),
      }
    default:
      return { status: 'unknown' }
  }
}

export async function handleContactInquiry(request: Request): Promise<Response> {
  if (!sameSite(request)) return refused(403)
  if (!isJson(request)) return refused(415)
  const body = await readBody(request, MAX_BODY_BYTES)
  if (body === undefined) return refused(413)
  const payload = parsePayload(body)
  if (!payload) return answer({ status: 'invalid', fields: [] })
  // Ô bẫy có chữ hoặc gửi quá nhanh: từ chối rõ ràng, không giả thành công (người thật gửi lại được).
  if (payload.website !== '' || payload.elapsedMs < MIN_FILL_MS)
    return answer({ status: 'blocked' })
  const values = normalizeInquiry(payload)
  const problems = validateInquiry(values)
  const { subject } = values
  if (Object.keys(problems).length > 0 || !isContactSubject(subject)) {
    return answer({ status: 'invalid', fields: INQUIRY_FIELDS.filter((name) => problems[name]) })
  }
  // Xác minh chống bot (FE-09 M4): có giới hạn lượt riêng; chỉ khi đạt mới lấy một lượt gửi.
  const verifying = takeContactVerifySlot(request.headers)
  if (!verifying.allowed) {
    return answer({ status: 'limited' }, STATUS.limited, verifying.retryAfterSeconds)
  }
  const challenge = await verifyChallenge(payload.turnstileToken, CHALLENGE_ACTION.contactInquiry)
  if (challenge !== 'passed') return answer({ status: `challenge-${challenge}` })
  const slot = takeContactSlot(request.headers)
  if (!slot.allowed) return answer({ status: 'limited' }, STATUS.limited, slot.retryAfterSeconds)
  const result = await sendContactInquiry(
    {
      submissionId: payload.submissionId,
      // PMS mới chỉ nhận `vi`, `en`; ngôn ngữ trang thật của ba locale mới được ghi nhận ở M4/M5.
      locale: contentLocale(payload.locale),
      fullName: values.fullName,
      email: values.email,
      subject,
      message: values.message,
    },
    pmsContextFrom(request.headers),
  )
  if (result.ok) return answer({ status: 'accepted' })
  const { failure } = result
  const wait = failure.kind === 'pms-error' ? failure.retryAfterSeconds : undefined
  const outcome = failureOutcome(failure)
  return answer(outcome, STATUS[outcome.status], outcome.status === 'limited' ? wait : undefined)
}
