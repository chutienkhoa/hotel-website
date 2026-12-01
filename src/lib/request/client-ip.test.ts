// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readClientIp } from './client-ip'

const HEADER = 'x-client-ip'
const read = (value: string) => readClientIp(new Headers({ [HEADER]: value }), HEADER)

describe('readClientIp', () => {
  it('chưa cấu hình header thì không đọc gì, kể cả khi trình duyệt gửi đủ loại header', () => {
    const headers = new Headers({
      'x-client-ip': '203.0.113.9',
      'x-forwarded-for': '203.0.113.9',
      'x-real-ip': '203.0.113.9',
    })
    expect(readClientIp(headers, undefined)).toEqual({ state: 'off' })
  })

  it('chỉ đọc đúng header đã cấu hình: header khác không bao giờ thay thế (AC-F6-20)', () => {
    const headers = new Headers({
      'x-forwarded-for': '198.51.100.7',
      'x-real-ip': '198.51.100.8',
      forwarded: 'for=198.51.100.9',
    })
    expect(readClientIp(headers, HEADER)).toEqual({ state: 'missing' })
    headers.set(HEADER, '203.0.113.9')
    expect(readClientIp(headers, HEADER)).toMatchObject({ state: 'known', ip: '203.0.113.9' })
  })

  it('IPv4: giữ nguyên, khóa theo từng địa chỉ', () => {
    expect(read('203.0.113.9')).toEqual({
      state: 'known',
      ip: '203.0.113.9',
      limitKey: '4:203.0.113.9',
    })
    expect(read('203.0.113.10')).toMatchObject({ limitKey: '4:203.0.113.10' })
  })

  it('IPv6: gửi PMS dạng rút gọn, website gộp theo /64', () => {
    expect(read('2001:0DB8:0000:0001:0000:0000:0000:00AB')).toEqual({
      state: 'known',
      ip: '2001:db8:0:1::ab',
      limitKey: '6:2001:db8:0:1/64',
    })
    expect(read('2001:db8:0:1:ffff:ffff:ffff:ffff')).toMatchObject({
      limitKey: '6:2001:db8:0:1/64',
    })
    expect(read('2001:db8:0:2::ab')).toMatchObject({ limitKey: '6:2001:db8:0:2/64' })
    expect(read('::1')).toMatchObject({ ip: '::1', limitKey: '6:0:0:0:0/64' })
    expect(read('fd00::')).toMatchObject({ limitKey: '6:fd00:0:0:0/64' })
  })

  it('IPv4 viết trong IPv6 là cùng một khách với IPv4', () => {
    const plain = read('203.0.113.9')
    expect(read('::ffff:203.0.113.9')).toEqual(plain)
    expect(read('0:0:0:0:0:FFFF:CB00:7109')).toEqual(plain)
    // Đuôi IPv4 ngoài khối mapped vẫn là IPv6.
    expect(read('64:ff9b::203.0.113.9')).toMatchObject({ limitKey: '6:64:ff9b:0:0/64' })
  })

  it.each([
    '',
    'unknown',
    'hotel.example',
    '203.0.113.9, 198.51.100.1',
    '203.0.113.9 198.51.100.1',
    '203.0.113.9:443',
    '[2001:db8::1]',
    '[2001:db8::1]:443',
    'fe80::1%eth0',
    '203.0.113.256',
    '010.0.0.1',
    '2001:db8:::1',
  ])('không nhận %j', (value) => {
    expect(read(value)).toEqual({ state: 'invalid' })
  })

  it('header lặp lại bị gộp thành nhiều giá trị nên không hợp lệ', () => {
    const headers = new Headers()
    headers.append(HEADER, '203.0.113.9')
    headers.append(HEADER, '198.51.100.1')
    expect(readClientIp(headers, HEADER)).toEqual({ state: 'invalid' })
  })
})
