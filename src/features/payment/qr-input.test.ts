import { describe, expect, it } from 'vitest'
import { QR_PAYLOAD_MAX_LENGTH, renderableQr, type QrInput } from './qr-input'

const qrRenderable = (input: QrInput) => renderableQr(input) !== undefined

describe('renderableQr', () => {
  it('nhận chuỗi ASCII in được kèm số tiền hiển thị', () => {
    expect(qrRenderable({ payload: 'SYNTHETIC-PAYLOAD 0001', amount: '1.200.000 ₫' })).toBe(true)
    expect(qrRenderable({ payload: 'x'.repeat(QR_PAYLOAD_MAX_LENGTH), amount: '1 ₫' })).toBe(true)
  })

  it.each([
    ['payload thiếu', undefined],
    ['payload null', null],
    ['payload số', 42],
    ['payload đối tượng', { payload: 'x' }],
    ['payload rỗng', ''],
    ['payload quá dài', 'x'.repeat(QR_PAYLOAD_MAX_LENGTH + 1)],
    ['payload xuống dòng', 'abc\ndef'],
    ['payload ký tự điều khiển', 'abc\u0000'],
    ['payload không phải ASCII', 'Thanh toán'],
    ['payload emoji', 'abc😀'],
  ])('từ chối: %s', (_name, payload) => {
    expect(qrRenderable({ payload, amount: '1 ₫' })).toBe(false)
  })

  it.each([
    ['số tiền thiếu', undefined],
    ['số tiền rỗng', ''],
    ['số tiền khoảng trắng', '  \t'],
    ['số tiền kiểu số', 1200000],
  ])('từ chối: %s (khách phải thấy số tiền cạnh mã)', (_name, amount) => {
    expect(qrRenderable({ payload: 'SYNTHETIC', amount })).toBe(false)
  })

  it('không đọc cấu trúc payload: chuỗi bất kỳ hợp lệ về ký tự đều vẽ được', () => {
    expect(qrRenderable({ payload: 'not-a-vietqr-payload', amount: '1 ₫' })).toBe(true)
  })
})

describe('renderableQr: giá trị trả về', () => {
  it('trả nguyên văn payload và số tiền, không biến đổi', () => {
    expect(renderableQr({ payload: 'A B', amount: ' 1 ₫ ' })).toEqual({
      payload: 'A B',
      amount: ' 1 ₫ ',
    })
  })
})
