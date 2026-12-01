// Thông tin khách khớp quy tắc của PMS (FE-07/04: TP7-01; AC-F7-04; D1, D2).
import { describe, expect, it } from 'vitest'
import { checkGuest, normalizePhone, type GuestDraft } from './guest'

const valid: GuestDraft = {
  fullName: 'Nguyễn Văn An',
  email: 'an@example.com',
  phone: '0905123456',
  notes: '',
}
const errorsOf = (over: Partial<GuestDraft>) => {
  const result = checkGuest({ ...valid, ...over })
  return result.ok ? {} : result.errors
}

describe('checkGuest', () => {
  it('cắt khoảng trắng, bỏ yêu cầu rỗng', () => {
    expect(
      checkGuest({
        fullName: '  An ',
        email: ' an@Example.com ',
        phone: '+84 (905) 123-456',
        notes: '  \n ',
      }),
    ).toEqual({
      ok: true,
      guest: { fullName: 'An', email: 'an@Example.com', phone: '+84905123456' },
    })
    expect(checkGuest({ ...valid, notes: ' Tầng cao\nyên tĩnh ' })).toMatchObject({
      guest: { notes: 'Tầng cao\nyên tĩnh' },
    })
  })

  it('thiếu cả ba ô bắt buộc', () => {
    expect(errorsOf({ fullName: ' ', email: '', phone: ' - ' })).toEqual({
      fullName: 'required',
      email: 'required',
      phone: 'required',
    })
  })

  it.each(['0905.123.456', '0905 123 456', '(090) 512-3456', '0905 123 456', '+84905123456'])(
    'nhận số điện thoại %j sau khi chuẩn hóa',
    (phone) => {
      expect(errorsOf({ phone })).toEqual({})
      expect(normalizePhone(phone)).toMatch(/^\+?[0-9]{9,14}$/)
    },
  )

  it.each(['12345678', '123456789012345', '84+905123456', '09051234ab', '+84/905123456'])(
    'từ chối số điện thoại %j',
    (phone) => {
      expect(errorsOf({ phone })).toEqual({ phone: 'invalid' })
    },
  )

  it.each(['a.b+c@sub.example.vn', "o'neil@example.co", 'x@a-b.example'])(
    'nhận email %s',
    (email) => {
      expect(errorsOf({ email })).toEqual({})
    },
  )

  it.each([
    'a',
    'a@b',
    '@example.com',
    'a@@example.com',
    '.a@example.com',
    'a..b@example.com',
    'a b@example.com',
    'a@-example.com',
    'a@example-.com',
    'a@example.c',
    'a@example.12',
    'a@exa_mple.com',
    'đ@example.com',
    `a@${'b'.repeat(64)}.com`,
  ])('từ chối email %s', (email) => {
    expect(errorsOf({ email })).toEqual({ email: 'invalid' })
  })

  it('giới hạn độ dài: tên 200, email 254, yêu cầu 1000', () => {
    expect(errorsOf({ fullName: 'n'.repeat(200), notes: 'g'.repeat(1000) })).toEqual({})
    const label = 'b'.repeat(60)
    expect(
      errorsOf({
        fullName: 'n'.repeat(201),
        email: `${'a'.repeat(70)}@${label}.${label}.${label}.com`,
        notes: 'g'.repeat(1001),
      }),
    ).toEqual({ fullName: 'tooLong', email: 'tooLong', notes: 'tooLong' })
  })

  it('tên chứa ký tự điều khiển bị từ chối', () => {
    expect(errorsOf({ fullName: 'An\u0007Bình' })).toEqual({ fullName: 'invalid' })
    expect(errorsOf({ fullName: 'An\nBình' })).toEqual({ fullName: 'invalid' })
  })
})
