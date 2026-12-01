// Thông tin khách của lần đặt phòng (FE-07; quyết định D1, D2; STG-WEB-BUG-01). Không nới hơn PMS
// (`GuestContactRules`, `PublicBookingService`) để lỗi hiện đúng ô trước khi gửi; PMS vẫn kiểm lại và là bên
// quyết định. Tệp thuần, dùng ở client và server.

/** Họ tên và email của người đặt: website giới hạn 100 ký tự, chặt hơn PMS (200 và 254). */
export const NAME_MAX = 100
export const EMAIL_MAX = 100
export const NOTES_MAX = 1000
/** Giới hạn email của PMS, cho tra cứu đặt phòng: địa chỉ lưu trong PMS có thể dài hơn giới hạn lúc đặt. */
const PMS_EMAIL_MAX = 254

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
/** Số gửi tới PMS. PMS nhận 9–14 chữ số; nới ở đây thì khách bị từ chối sau bước xem lại. */
const PHONE = /^\+?[0-9]{9,14}$/
/**
 * Dạng khách được gõ, xét sau khi bỏ khoảng trắng: tối đa một `+` ở đầu; chữ số hoặc nhóm số trong ngoặc; giữa hai
 * phần tối đa một dấu gạch. Mỗi vòng lặp ăn đúng một chữ số hoặc một nhóm ngoặc nên không quay lui bùng nổ.
 */
const PHONE_FORMAT = /^\+?(?:[0-9]|\([0-9]+\))(?:-?(?:[0-9]|\([0-9]+\)))*$/
const SPACES = /\s/g
/** Dấu ngăn được phép: khoảng trắng (gồm khoảng trắng không ngắt), gạch, ngoặc. */
const PHONE_SEPARATORS = /[\s()-]/g

/** D1: PMS nhận số không còn dấu ngăn. Dạng đã gõ được kiểm trước khi bỏ dấu. */
export const normalizePhone = (value: string): string => value.replace(PHONE_SEPARATORS, '')

function nameError(name: string): GuestError | undefined {
  if (!name) return 'required'
  if (name.length > NAME_MAX) return 'tooLong'
  return CONTROL.test(name) ? 'invalid' : undefined
}

/** Quy tắc email của PMS (`GuestContactRules`), dùng cả ở tra cứu quản lý đặt phòng. Nhận chuỗi đã `trim`. */
export function emailError(email: string, max = PMS_EMAIL_MAX): GuestError | undefined {
  if (!email) return 'required'
  if (email.length > max) return 'tooLong'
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
  const typed = phone.replace(SPACES, '')
  return PHONE_FORMAT.test(typed) && PHONE.test(normalizePhone(typed)) ? undefined : 'invalid'
}

/** Lỗi của một ô theo giá trị đang gõ; khoảng trắng đầu cuối không tính. */
export function guestFieldError(field: GuestField, value: string): GuestError | undefined {
  const trimmed = value.trim()
  switch (field) {
    case 'fullName':
      return nameError(trimmed)
    case 'email':
      return emailError(trimmed, EMAIL_MAX)
    case 'phone':
      return phoneError(trimmed)
    case 'notes':
      return trimmed.length > NOTES_MAX ? 'tooLong' : undefined
  }
}

export type GuestCheck = { ok: true; guest: GuestDetails } | { ok: false; errors: GuestErrors }

export function checkGuest(draft: GuestDraft): GuestCheck {
  const errors: GuestErrors = {}
  for (const field of GUEST_FIELDS) {
    const error = guestFieldError(field, draft[field])
    if (error) errors[field] = error
  }
  if (Object.keys(errors).length > 0) return { ok: false, errors }
  const notes = draft.notes.trim()
  return {
    ok: true,
    guest: {
      fullName: draft.fullName.trim(),
      email: draft.email.trim(),
      phone: normalizePhone(draft.phone),
      ...(notes ? { notes } : {}),
    },
  }
}
