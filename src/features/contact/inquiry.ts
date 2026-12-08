// Quy tắc của lời nhắn liên hệ (ADR 030). Tệp thuần: form phía trình duyệt và Route Handler dùng chung; PMS kiểm
// lần cuối với cùng giới hạn.

import type { AppLocale } from '@/i18n/locales'

export const CONTACT_SUBJECTS = [
  'BOOKING',
  'ROOMS',
  'EXISTING_BOOKING',
  'DIRECTIONS',
  'OTHER',
] as const

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number]

export const CONTACT_LIMITS = {
  name: 200,
  email: 254,
  messageMin: 10,
  messageMax: 2000,
} as const

/** Gửi nhanh hơn mức này coi là máy (M0 mục 5.4). */
export const MIN_FILL_MS = 3000

export const INQUIRY_FIELDS = ['fullName', 'email', 'subject', 'message'] as const

export type InquiryField = (typeof INQUIRY_FIELDS)[number]

export type InquiryValues = Record<InquiryField, string>

export type InquiryProblem = 'required' | 'format' | 'length'

export type InquiryProblems = Partial<Record<InquiryField, InquiryProblem>>

/** Thân `POST /api/contact`. `website` là ô bẫy bot, người thật để trống. */
export type InquiryPayload = InquiryValues & {
  submissionId: string
  locale: AppLocale
  website: string
  elapsedMs: number
  /** Token Turnstile dùng một lần (FE-09 M4): mỗi lần gửi một token mới. */
  turnstileToken?: string
}

/**
 * Kết quả cho trình duyệt. `accepted`: PMS đã lưu lời nhắn (chưa phải email đã tới). `conflict`: mã lần gửi đã
 * dùng cho nội dung khác, cần mã mới. `unknown`: không rõ PMS đã nhận hay chưa.
 */
export type InquiryOutcome =
  | { status: 'accepted' }
  | { status: 'invalid'; fields: InquiryField[] }
  | { status: 'blocked' }
  /** Chống bot từ chối hoặc không xác minh được (FE-09 M4): lời nhắn KHÔNG được gửi đi. */
  | { status: 'challenge-failed' }
  | { status: 'challenge-unavailable' }
  | { status: 'limited' }
  | { status: 'unavailable' }
  | { status: 'conflict' }
  | { status: 'unknown' }

export const INQUIRY_ENDPOINT = '/api/contact'

const LOCAL_ATOM = "[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+"
const LABEL = '[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?'
// Cùng quy tắc email của PMS: chỉ ASCII, ít nhất hai nhãn tên miền, nhãn cuối từ hai ký tự và không toàn số.
const EMAIL = new RegExp(
  `^${LOCAL_ATOM}(?:\\.${LOCAL_ATOM})*@(?:${LABEL}\\.)+(?![0-9]+$)(?=[A-Za-z0-9-]{2})${LABEL}$`,
)
// Ký tự điều khiển (ISO), trừ xuống dòng và tab trong nội dung.
const CONTROL = /[\u0000-\u001f\u007f-\u009f]/
const CONTROL_IN_MESSAGE = /[\u0000-\u0008\u000b-\u001f\u007f-\u009f]/

/** Chuẩn hóa như PMS: cắt khoảng trắng đầu cuối, một kiểu xuống dòng. */
export function normalizeInquiry(values: InquiryValues): InquiryValues {
  return {
    fullName: values.fullName.trim(),
    email: values.email.trim(),
    subject: values.subject,
    message: values.message.replace(/\r\n?/g, '\n').trim(),
  }
}

export function isContactSubject(value: string): value is ContactSubject {
  return CONTACT_SUBJECTS.some((subject) => subject === value)
}

/** Lỗi của từng trường sau khi chuẩn hóa; không lỗi thì đối tượng rỗng. */
export function validateInquiry(values: InquiryValues): InquiryProblems {
  const { fullName, email, subject, message } = normalizeInquiry(values)
  const problems: InquiryProblems = {}
  if (!fullName) problems.fullName = 'required'
  else if (fullName.length > CONTACT_LIMITS.name) problems.fullName = 'length'
  else if (CONTROL.test(fullName)) problems.fullName = 'format'
  if (!email) problems.email = 'required'
  else if (email.length > CONTACT_LIMITS.email || !EMAIL.test(email)) problems.email = 'format'
  if (!isContactSubject(subject)) problems.subject = 'required'
  if (!message) problems.message = 'required'
  else if (
    message.length < CONTACT_LIMITS.messageMin ||
    message.length > CONTACT_LIMITS.messageMax
  ) {
    problems.message = 'length'
  } else if (CONTROL_IN_MESSAGE.test(message)) problems.message = 'format'
  return problems
}

/** UUID v4. `crypto.randomUUID` chỉ có ở ngữ cảnh bảo mật, nên dựng từ `getRandomValues`. */
export function newSubmissionId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
}
