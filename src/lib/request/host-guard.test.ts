import { describe, expect, it } from 'vitest'
import { hostRejected } from './host-guard'

const allowed = ['hotel.test.invalid', 'localhost:3000']
const check = (host: string | null, forwardedHost: string | null = null) =>
  hostRejected({ host, forwardedHost }, allowed)

describe('hostRejected (FE-09 M2)', () => {
  it('nhận host thuộc danh sách, không phân biệt hoa thường và khoảng trắng', () => {
    expect(check('hotel.test.invalid')).toBe(false)
    expect(check('Hotel.Test.Invalid')).toBe(false)
    expect(check('localhost:3000', ' hotel.test.invalid ')).toBe(false)
  })

  it('từ chối Host ngoài danh sách, kể cả cùng tên khác cổng', () => {
    expect(check('evil.test.invalid')).toBe(true)
    expect(check('localhost:3001')).toBe(true)
    expect(check('hotel.test.invalid:8443')).toBe(true)
    expect(check('')).toBe(true)
  })

  it('từ chối X-Forwarded-Host ngoài danh sách dù Host hợp lệ', () => {
    expect(check('hotel.test.invalid', 'evil.test.invalid')).toBe(true)
  })

  it('X-Forwarded-Host dạng danh sách: một mục lạ là đủ để từ chối', () => {
    expect(check('hotel.test.invalid', 'hotel.test.invalid, evil.test.invalid')).toBe(true)
    expect(check('hotel.test.invalid', 'hotel.test.invalid,hotel.test.invalid')).toBe(false)
  })

  it('X-Forwarded-Host khớp đúng nguyên giá trị như Host, không nới theo tên miền bỏ cổng', () => {
    expect(check(null, 'localhost:3000')).toBe(false)
    expect(check('hotel.test.invalid', 'localhost')).toBe(true)
    expect(check(null, 'localhost')).toBe(true)
    expect(check('localhost', null)).toBe(true)
    expect(check(null, 'localhost:3001')).toBe(true)
    expect(check(null, 'evil.test.invalid')).toBe(true)
  })

  it('địa chỉ lắng nghe của server (bộ tối ưu ảnh tự điền) không phải host hợp lệ ở đây', () => {
    // Ngoại lệ cho lời gọi lại nội bộ nằm ở proxy.ts, theo đường dẫn và việc vắng Host (STG-WEB-BUG-05).
    expect(check(null, '0.0.0.0')).toBe(true)
    expect(check('hotel.test.invalid', '0.0.0.0')).toBe(true)
  })

  it('header vắng thì bỏ qua (kiểm tra sức khỏe HTTP/1.0 không có Host)', () => {
    expect(check(null)).toBe(false)
  })
})
