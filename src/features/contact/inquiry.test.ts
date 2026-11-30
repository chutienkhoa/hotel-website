import { describe, expect, it } from 'vitest'
import { CONTACT_LIMITS, newSubmissionId, normalizeInquiry, validateInquiry } from './inquiry'

const valid = {
  fullName: 'Trần Thị Lan',
  email: 'lan.tran@example.com',
  subject: 'ROOMS',
  message: 'Phòng gia đình có nôi em bé không?',
}

describe('quy tắc lời nhắn (ADR 030)', () => {
  it('chuẩn hóa như PMS: cắt khoảng trắng, một kiểu xuống dòng', () => {
    expect(
      normalizeInquiry({ ...valid, fullName: '  Lan  ', message: '  Dòng một\r\nDòng hai\r ' }),
    ).toMatchObject({ fullName: 'Lan', message: 'Dòng một\nDòng hai' })
  })

  it('lời nhắn hợp lệ không có lỗi, kể cả nhiều dòng', () => {
    expect(validateInquiry(valid)).toEqual({})
    expect(validateInquiry({ ...valid, message: 'Dòng thứ nhất\n\tDòng thứ hai' })).toEqual({})
  })

  it('thiếu mọi trường: bốn lỗi bắt buộc', () => {
    expect(validateInquiry({ fullName: ' ', email: '', subject: '', message: '' })).toEqual({
      fullName: 'required',
      email: 'required',
      subject: 'required',
      message: 'required',
    })
  })

  it.each([
    'khong-phai-email',
    'a@b',
    'a@@example.com',
    'a b@example.com',
    '.a@example.com',
    'a..b@example.com',
    'a@-example.com',
    'a@example.123',
    'a@example.c',
    'tên@example.com',
    'a@example.com\r\nBcc: x@example.com',
    `${'a'.repeat(250)}@example.com`,
  ])('email sai: %j', (email) => {
    expect(validateInquiry({ ...valid, email }).email).toBe('format')
  })

  it.each(['a@example.com', 'a.b+c@mail.example.co', "o'neil@example.vn"])(
    'email đúng: %j',
    (email) => {
      expect(validateInquiry({ ...valid, email })).toEqual({})
    },
  )

  it('giới hạn độ dài và ký tự điều khiển', () => {
    expect(validateInquiry({ ...valid, fullName: 'a'.repeat(CONTACT_LIMITS.name + 1) })).toEqual({
      fullName: 'length',
    })
    expect(validateInquiry({ ...valid, fullName: 'Lan\nTran' })).toEqual({ fullName: 'format' })
    expect(validateInquiry({ ...valid, message: 'ngắn quá' })).toEqual({ message: 'length' })
    expect(validateInquiry({ ...valid, message: 'a'.repeat(10) })).toEqual({})
    expect(validateInquiry({ ...valid, message: 'a'.repeat(2000) })).toEqual({})
    expect(validateInquiry({ ...valid, message: 'a'.repeat(2001) })).toEqual({ message: 'length' })
    expect(validateInquiry({ ...valid, message: 'có ký tự lạ \u0000 ở đây' })).toEqual({
      message: 'format',
    })
    expect(validateInquiry({ ...valid, subject: 'SPAM' })).toEqual({ subject: 'required' })
  })

  it('mã lần gửi là UUID v4, mỗi lần một mã', () => {
    const first = newSubmissionId()
    expect(first).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(newSubmissionId()).not.toBe(first)
  })
})
