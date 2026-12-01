// Thông tin khách (FE-07/04: TP7-01; AC-F7-04; D1, D2; STG-WEB-BUG-01).
import { describe, expect, it } from 'vitest'
import { checkGuest, emailError, guestFieldError, normalizePhone, type GuestDraft } from './guest'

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
/** Email đúng định dạng dài đúng `length` ký tự. */
const emailOfLength = (length: number) => `${'a'.repeat(64)}@${'b'.repeat(length - 69)}.com`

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

  it('thiếu hoặc chỉ có khoảng trắng ở ba ô bắt buộc', () => {
    for (const blank of ['', '   ', '\u00a0\u3000']) {
      expect(errorsOf({ fullName: blank, email: blank, phone: blank })).toEqual({
        fullName: 'required',
        email: 'required',
        phone: 'required',
      })
    }
  })

  it.each(['Nguyễn Thị Ánh Tuyết', 'José Müller-O’Neil', '山田 太郎', 'Анна', 'محمد علي', 'An'])(
    'nhận họ tên %s',
    (fullName) => {
      expect(errorsOf({ fullName })).toEqual({})
    },
  )

  it.each([
    '0912345678',
    '+84912345678',
    '+819012345678',
    '+81 90-1234-5678',
    '  0912 345 678  ',
    '0905\u00a0123\u00a0456',
    '(090) 512-3456',
    '+84 (905) 123-456',
    '0905 - 123 - 456',
    '028 3800 0000',
    '+1 (555) 123-4567',
    '123456789',
    '12345678901234',
  ])('nhận số điện thoại %j sau khi chuẩn hóa', (phone) => {
    const result = checkGuest({ ...valid, phone })
    expect(result).toMatchObject({ ok: true })
    const sent = result.ok ? result.guest.phone : ''
    expect(sent).toMatch(/^\+?[0-9]{9,14}$/)
    // Server kiểm lại số đã chuẩn hóa: phải vẫn hợp lệ và không đổi.
    expect(normalizePhone(sent)).toBe(sent)
    expect(guestFieldError('phone', sent)).toBeUndefined()
  })

  it.each([
    '123123123123aaa',
    '09051234ab',
    '0912345678 ext 1',
    '123',
    '12345678',
    // PMS nhận tối đa 14 chữ số; 15 và hơn đều bị từ chối.
    '123456789012345',
    '+1234567890123456',
    '++84912345678',
    '0912+345678',
    '84+905123456',
    '0912345678+',
    '+',
    '-',
    '()',
    '+-84912345678',
    '-0912345678',
    '0912345678-',
    '0912--345678',
    '0912 - - 345678',
    '((0912)345678',
    '0912345678)',
    ')0912(345678',
    '0912()345678',
    '(+84) 912345678',
    '0905.123.456',
    '+84/905123456',
    '０９１２３４５６７８',
    `${'1'.repeat(150)}a`,
  ])('từ chối số điện thoại %j', (phone) => {
    expect(errorsOf({ phone })).toEqual({ phone: 'invalid' })
  })

  it.each([
    'a.b+c@sub.example.vn',
    'guest+booking@gmail.com',
    "o'neil@example.co",
    'x@a-b.example',
    '  an@example.com  ',
  ])('nhận email %s', (email) => {
    expect(errorsOf({ email })).toEqual({})
  })

  it.each([
    'a',
    'a@b',
    '@example.com',
    'a@@example.com',
    '.a@example.com',
    'a..b@example.com',
    'a b@example.com',
    'a@exa mple.com',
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

  it.each([
    [99, {}],
    [100, {}],
    [101, { fullName: 'tooLong' }],
  ])('họ tên %i ký tự, không tính khoảng trắng đầu cuối', (length, expected) => {
    expect(errorsOf({ fullName: ` ${'ễ'.repeat(length)} ` })).toEqual(expected)
  })

  it.each([
    [99, {}],
    [100, {}],
    [101, { email: 'tooLong' }],
  ])('email %i ký tự, không tính khoảng trắng đầu cuối', (length, expected) => {
    expect(emailOfLength(length)).toHaveLength(length)
    expect(errorsOf({ email: ` ${emailOfLength(length)} ` })).toEqual(expected)
  })

  it('tra cứu đặt phòng vẫn theo giới hạn email của PMS', () => {
    expect(emailError(emailOfLength(101))).toBeUndefined()
  })

  it('không cắt bớt: quá giới hạn thì không có dữ liệu để gửi', () => {
    expect(checkGuest({ ...valid, fullName: 'n'.repeat(101) })).toEqual({
      ok: false,
      errors: { fullName: 'tooLong' },
    })
  })

  it('yêu cầu đặc biệt tối đa 1000 ký tự', () => {
    expect(errorsOf({ notes: 'g'.repeat(1000) })).toEqual({})
    expect(errorsOf({ notes: 'g'.repeat(1001) })).toEqual({ notes: 'tooLong' })
  })

  it('tên chứa ký tự điều khiển bị từ chối', () => {
    expect(errorsOf({ fullName: 'An\u0007Bình' })).toEqual({ fullName: 'invalid' })
    expect(errorsOf({ fullName: 'An\nBình' })).toEqual({ fullName: 'invalid' })
  })
})
