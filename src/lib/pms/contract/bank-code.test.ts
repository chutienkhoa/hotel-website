// @vitest-environment node
import { describe, expect, it } from 'vitest'
import delta from '../../../../docs/specs/PMS-WEB-03-VIETQR/bank-code-delta.json'
import { fixture } from '../../../../e2e/support/pms-contract'
import { BANK_LOGO_CODES } from '@/features/payment/bank-logos'
import { CONTRACT_SCHEMAS } from './schemas'
import { checkContract } from './validator'

// Logo ngân hàng (PMS-WEB-03): `recipient.bankCode` đã đồng bộ từ `pms-web-03-bank-code/` của PMS. Tùy chọn, không
// nullable, chỉ ở `bookings/status` và `manage-booking/detail`; PMS cũ (không có trường) vẫn hợp lệ.

type Json = Record<string, unknown>
type Target = 'manage-detail-response' | 'booking-status-response'

const isJson = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function nameOf(schemaPath: string): Target {
  const name = schemaPath.replace(/^schemas\//, '').replace(/\.schema\.json$/, '')
  if (name !== 'manage-detail-response' && name !== 'booking-status-response') {
    throw new Error(`Schema ngoài phạm vi: ${schemaPath}`)
  }
  return name
}

function child(node: unknown, key: string): unknown {
  if (Array.isArray(node)) return node[Number(key)]
  return isJson(node) ? node[key] : undefined
}

/** Đối tượng tại con trỏ JSON; ném lỗi nếu không phải object. */
function at(document: unknown, pointer: string): Json {
  const node = pointer.split('/').slice(1).reduce(child, document)
  if (!isJson(node)) throw new Error(`Con trỏ không trỏ tới object: ${pointer}`)
  return node
}

/** Fixture có tài khoản nhận, đặt `bankCode` (hoặc giá trị thử). */
function withCode(name: Target, value: unknown) {
  const data =
    name === 'manage-detail-response'
      ? fixture('manage-detail.deposit-awaiting-bank-code')
      : fixture('booking-status.confirmed.deposit-awaiting-bank-code')
  data.booking.deposit.instruction.recipient.bankCode = value
  return data
}

const TARGETS: Target[] = ['manage-detail-response', 'booking-status-response']

describe('`recipient.bankCode` trong hợp đồng canonical (PMS-WEB-03)', () => {
  it('schema canonical có đúng thuộc tính của delta PO duyệt, ở đúng hai chỗ', () => {
    for (const target of delta.targets) {
      const recipient = at(CONTRACT_SCHEMAS[nameOf(target.schema)], target.pointer)
      const properties = at(recipient, '/properties')
      expect(Object.keys(properties).sort()).toEqual([
        'accountHolder',
        'accountNumber',
        'bankCode',
        'bankName',
        'branch',
      ])
      expect(properties.bankCode).toEqual(delta.schema)
      expect(recipient.additionalProperties).toBe(false)
      expect(recipient.required).not.toContain('bankCode')
    }
  })

  it('fixture của PMS: có mã thì là VCB (tài khoản Vietcombank), ngân hàng khác thì không có mã', () => {
    for (const name of [
      'manage-detail.deposit-awaiting-bank-code',
      'manage-detail.deposit-awaiting-qr-bank-code',
      'booking-status.confirmed.deposit-awaiting-bank-code',
      'booking-status.confirmed.deposit-awaiting-qr-bank-code',
      'booking-status.confirmed.deposit-grace-qr-bank-code',
    ]) {
      expect(fixture(name).booking.deposit.instruction.recipient.bankCode, name).toBe('VCB')
    }
    for (const name of [
      'manage-detail.deposit-awaiting-other-bank',
      'booking-status.confirmed.deposit-awaiting-other-bank',
    ]) {
      expect(fixture(name).booking.deposit.instruction.recipient, name).not.toHaveProperty(
        'bankCode',
      )
    }
  })

  it.each([
    ['manage-detail-response', 'manage-detail.deposit-awaiting'],
    ['manage-detail-response', 'manage-detail.deposit-awaiting-qr'],
    ['booking-status-response', 'booking-status.confirmed.deposit-awaiting'],
    ['booking-status-response', 'booking-status.confirmed.deposit-awaiting-qr'],
  ] as const)('%s: phản hồi của PMS cũ (không có mã) vẫn hợp lệ (%s)', (name, file) => {
    expect(checkContract(name, fixture(file)).ok).toBe(true)
  })

  it.each(TARGETS)('%s: mã danh mục hợp lệ', (name) => {
    for (const code of ['MB', 'ACB', 'VCB', 'TCB', 'BNP_HCM', 'VIETBANK']) {
      expect(checkContract(name, withCode(name, code)).ok, code).toBe(true)
    }
  })

  it.each(TARGETS)(
    '%s: `null`, rỗng, chữ thường, ký tự lạ, quá dài, không phải chuỗi đều sai',
    (name) => {
      for (const value of [null, '', 'vcb', 'V', 'VCB-1', 'VCB ', 'A'.repeat(21), 970436, {}]) {
        expect(checkContract(name, withCode(name, value)).ok, JSON.stringify(value)).toBe(false)
      }
    },
  )

  it('POST /bookings và reconcile không có `bankCode`', () => {
    const submit = fixture('booking-submit.confirmed.deposit-awaiting')
    submit.deposit.recipient.bankCode = 'VCB'
    expect(checkContract('booking-submit-response', submit).ok).toBe(false)
    const reconcile = fixture('reconcile.succeeded.deposit')
    reconcile.response.body.deposit.recipient.bankCode = 'VCB'
    expect(checkContract('reconcile-response', reconcile).ok).toBe(false)
  })

  it('mọi mã có logo của website khớp mẫu của hợp đồng', () => {
    const pattern = new RegExp(delta.schema.pattern)
    for (const code of BANK_LOGO_CODES) expect(code, code).toMatch(pattern)
  })
})
