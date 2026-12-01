// Thông tin khách của lần đặt phòng (FE-07; quyết định D1, D2). Cùng quy tắc với PMS (`GuestContactRules`,
// `PublicBookingService`) để lỗi hiện đúng ô trước khi gửi; PMS vẫn kiểm lại và là bên quyết định.
// Tệp thuần, dùng ở client và server.

export const NAME_MAX = 200
export const EMAIL_MAX = 254
export const NOTES_MAX = 1000

export type GuestDraft = { fullName: string; email: string; phone: string; notes: string }
export type GuestField = keyof GuestDraft
export type GuestError = 'required' | 'invalid' | 'tooLong'
export type GuestErrors = Partial<Record<GuestField, GuestError>>
/** Dữ liệu đã chuẩn hóa, đúng những gì gửi tới PMS. */
export type GuestDetails = { fullName: string; email: string; phone: string; notes?: string }

export const EMPTY_GUEST: GuestDraft = { fullName: '', email: '', phone: '', notes: '' }
/** Thứ tự hiển thị lỗi và đặt focus. */
export const GUEST_FIELDS: readonly GuestField[] = ['fullName', 'email', 'phone', 'notes']

const CONTROL = /\p{Cc}/u
const LOCAL_PART = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+(\.[A-Za-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/
const DOMAIN_LABEL = /^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?$/
const DIGITS = /^[0-9]+$/
const PHONE = /^\+?[0-9]{9,14}$/
/** Dấu ngăn khách hay gõ trong số điện thoại: khoảng trắng (gồm khoảng trắng không ngắt), chấm, gạch, ngoặc. */
const PHONE_SEPARATORS = /[\s.()-]/g

/** D1: bỏ dấu ngăn rồi mới kiểm; PMS nhận số không còn dấu ngăn. */
export const normalizePhone = (value: string): string => value.replace(PHONE_SEPARATORS, '')

function nameError(name: string): GuestError | undefined {
  if (!name) return 'required'
  if (name.length > NAME_MAX) return 'tooLong'
  return CONTROL.test(name) ? 'invalid' : undefined
}

/** Quy tắc email của PMS (`GuestContactRules`), dùng cả ở tra cứu quản lý đặt phòng. Nhận chuỗi đã `trim`. */
export function emailError(email: string): GuestError | undefined {
  if (!email) return 'required'
  if (email.length > EMAIL_MAX) return 'tooLong'
  const parts = email.split('@')
  if (parts.length !== 2) return 'invalid'
  const [local = '', domain = ''] = parts
  const labels = domain.split('.')
  const top = labels[labels.length - 1] ?? ''
  const valid =
    LOCAL_PART.test(local) &&
    labels.length >= 2 &&
    labels.every((label) => DOMAIN_LABEL.test(label)) &&
    top.length >= 2 &&
    !DIGITS.test(top)
  return valid ? undefined : 'invalid'
}

function phoneError(phone: string): GuestError | undefined {
  if (!phone) return 'required'
  return PHONE.test(phone) ? undefined : 'invalid'
}

export type GuestCheck = { ok: true; guest: GuestDetails } | { ok: false; errors: GuestErrors }

export function checkGuest(draft: GuestDraft): GuestCheck {
  const fullName = draft.fullName.trim()
  const email = draft.email.trim()
  const phone = normalizePhone(draft.phone)
  const notes = draft.notes.trim()
  const errors: GuestErrors = {}
  const name = nameError(fullName)
  if (name) errors.fullName = name
  const mail = emailError(email)
  if (mail) errors.email = mail
  const number = phoneError(phone)
  if (number) errors.phone = number
  if (notes.length > NOTES_MAX) errors.notes = 'tooLong'
  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, guest: { fullName, email, phone, ...(notes ? { notes } : {}) } }
}
