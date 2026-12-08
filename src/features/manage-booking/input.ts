// Đầu vào của tra cứu (FE-08): cùng quy tắc với PMS để lỗi hiện đúng ô trước khi gửi; PMS vẫn kiểm lại. Việc kiểm
// này chỉ xét HÌNH DẠNG, không bao giờ phụ thuộc đặt phòng có tồn tại hay không. Tệp thuần, dùng ở client và server.

import { emailError } from '@/features/booking/guest'
import type { LookupErrors, LookupRequestBody } from './model'

// Mã đặt phòng trực tuyến của PMS: 10 ký tự Crockford base32 viết hoa (không I, L, O, U).
const REFERENCE = /^[0-9A-HJKMNP-TV-Z]{10}$/

/** Khách hay gõ chữ thường hoặc chèn khoảng trắng khi chép mã. Không đoán ký tự khác. */
export const normalizeReference = (value: string): string => value.replace(/\s+/g, '').toUpperCase()

export type LookupCheck =
  { ok: true; value: LookupRequestBody } | { ok: false; errors: LookupErrors }

export function checkLookup(draft: LookupRequestBody): LookupCheck {
  const reference = normalizeReference(draft.reference)
  const email = draft.email.trim()
  const errors: LookupErrors = {}
  if (!reference) errors.reference = 'required'
  else if (!REFERENCE.test(reference)) errors.reference = 'invalid'
  const mail = emailError(email)
  if (mail) errors.email = mail
  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, value: { reference, email } }
}
