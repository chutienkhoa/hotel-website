import 'server-only'
import { getServerConfig } from '@/lib/config/server'
import { sendContactInquiry, type PmsFailure } from '@/lib/pms'
import {
  INQUIRY_FIELDS,
  isContactSubject,
  MIN_FILL_MS,
  normalizeInquiry,
  validateInquiry,
  type InquiryOutcome,
  type InquiryPayload,
} from './inquiry'
import { takeSendSlot } from './rate-limit'

// `POST /api/contact` (ADR 030): kiểm tại biên, chống spam, rồi chuyển cho PMS. Không ghi thân, tên, email hay
// nội dung vào log; mọi phản hồi `no-store`.

const MAX_BODY_BYTES = 16 * 1024
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const KEYS = ['submissionId', 'locale', 'website', 'elapsedMs', ...INQUIRY_FIELDS]

const STATUS: Record<InquiryOutcome['status'], number> = {
  accepted: 202,
  invalid: 400,
  blocked: 422,
  limited: 429,
  unavailable: 503,
  conflict: 409,
  unknown: 502,
}

function answer(outcome: InquiryOutcome, status = STATUS[outcome.status]): Response {
  return Response.json(outcome, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow, noarchive',
    },
  })
}

const refused = (status: number) => answer({ status: 'blocked' }, status)

/**
 * Chỉ nhận lời gọi từ trang của chính website: `Origin` phải là một host đã cấu hình với scheme của canonical
 * origin. Không dùng header `Host` của request.
 */
function sameSite(request: Request): boolean {
  const { canonicalOrigin, allowedHosts } = getServerConfig()
  const scheme = new URL(canonicalOrigin).protocol
  const origin = request.headers.get('origin')
  return origin !== null && allowedHosts.some((host) => origin === `${scheme}//${host}`)
}

/** Đọc thân theo luồng và dừng ngay khi quá cỡ. */
async function readBody(request: Request): Promise<string | undefined> {
  const reader = request.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let size = 0
  let text = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return text + decoder.decode()
    size += value.byteLength
    if (size > MAX_BODY_BYTES) {
      await reader.cancel()
      return undefined
    }
    text += decoder.decode(value, { stream: true })
  }
}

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
  if (entries.size !== KEYS.length || !KEYS.every((key) => entries.has(key))) return undefined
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
    (locale !== 'vi' && locale !== 'en') ||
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
  return { submissionId, locale, website, fullName, email, subject, message, elapsedMs }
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
  if (!/^application\/json\s*(;|$)/i.test(request.headers.get('content-type') ?? '')) {
    return refused(415)
  }
  const body = await readBody(request)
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
  if (!takeSendSlot()) return answer({ status: 'limited' })
  const result = await sendContactInquiry({
    submissionId: payload.submissionId,
    locale: payload.locale,
    fullName: values.fullName,
    email: values.email,
    subject,
    message: values.message,
  })
  return answer(result.ok ? { status: 'accepted' } : failureOutcome(result.failure))
}
