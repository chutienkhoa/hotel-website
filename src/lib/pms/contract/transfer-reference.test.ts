// @vitest-environment node
import { describe, expect, it } from 'vitest'
import delta from '../../../../docs/specs/PMS-WEB-03-VIETQR/transfer-reference-delta.json'
import { fixture } from '../../../../e2e/support/pms-contract'
import { CONTRACT_SCHEMAS } from './schemas'
import { checkContract } from './validator'

// Mã chuyển khoản = mã đặt phòng (PMS-WEB-03, PO chọn phương án A 2026-12-03), đồng bộ từ
// `pms-web-03-transfer-reference/` của PMS. Đặt phòng mới: 10 ký tự, bằng `reservationReference`; đặt phòng cũ giữ
// mã 12 ký tự đã lưu. Website không sinh, không thay và không suy mã: hiển thị đúng giá trị PMS trả.

type Json = Record<string, unknown>

const isJson = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function child(node: unknown, key: string): unknown {
  if (Array.isArray(node)) return node[Number(key)]
  return isJson(node) ? node[key] : undefined
}

function at(document: unknown, pointer: string): Json {
  const node = pointer.split('/').slice(1).reduce(child, document)
  if (!isJson(node)) throw new Error(`Con trỏ không trỏ tới object: ${pointer}`)
  return node
}

const NEW = '7K3M9Q2XDA'
const OLD = '7K3M9Q2XDA4B'

function submitWith(value: unknown) {
  const data = fixture('booking-submit.confirmed.deposit-awaiting')
  data.deposit.transferReference = value
  return data
}

function reconcileWith(value: unknown) {
  const data = fixture('reconcile.succeeded.deposit')
  data.response.body.deposit.transferReference = value
  return data
}

/** Trường 62/08 (nội dung chuyển khoản) của payload VietQR, đọc theo TLV của EMVCo. */
function field62Reference(payload: string): string | undefined {
  const read = (text: string): Map<string, string> => {
    const fields = new Map<string, string>()
    for (let index = 0; index + 4 <= text.length;) {
      const id = text.slice(index, index + 2)
      const length = Number(text.slice(index + 2, index + 4))
      fields.set(id, text.slice(index + 4, index + 4 + length))
      index += 4 + length
    }
    return fields
  }
  const additional = read(payload).get('62')
  return additional === undefined ? undefined : read(additional).get('08')
}

describe('`depositTransferReference` trong hợp đồng canonical (PMS-WEB-03)', () => {
  it('schema canonical đúng delta PO duyệt; trường vẫn bắt buộc như trước', () => {
    expect(delta.schema).toBe('schemas/common.schema.json')
    const definition = at(CONTRACT_SCHEMAS.common, delta.pointer)
    expect(definition.pattern).toBe(delta.after.pattern)
    expect(definition.description).toBe(delta.after.description)
    expect(definition.type).toBe('string')
  })

  it('fixture của PMS: đặt phòng mới dùng mã đặt phòng, đặt phòng cũ giữ mã 12 ký tự', () => {
    const fresh = fixture('booking-submit.confirmed.deposit-awaiting-public-reference')
    expect(fresh.deposit.transferReference).toBe(fresh.reservationReference)
    expect(fresh.deposit.transferReference).toBe(NEW)
    const older = fixture('booking-submit.confirmed.deposit-awaiting-legacy-reference')
    expect(older.deposit.transferReference).toBe(OLD)
    expect(older.deposit.transferReference).not.toBe(older.reservationReference)
    const reconciled = fixture('reconcile.succeeded.deposit-public-reference').response.body
    expect(reconciled.deposit.transferReference).toBe(reconciled.reservationReference)
    expect(
      fixture('reconcile.succeeded.deposit-legacy-reference').response.body.deposit
        .transferReference,
    ).toBe(OLD)
  })

  it.each([
    'manage-detail.deposit-awaiting-qr-public-reference',
    'booking-status.confirmed.deposit-awaiting-qr-public-reference',
  ])('%s: QR của PMS mang đúng mã 10 ký tự ở trường 62/08', (name) => {
    const { instruction } = fixture(name).booking.deposit
    expect(instruction.transferReference).toBe(NEW)
    expect(field62Reference(instruction.qr.payload)).toBe(NEW)
  })

  it('đối chứng: QR của fixture cũ mang mã 12 ký tự ở trường 62/08', () => {
    const { instruction } = fixture('manage-detail.deposit-awaiting-qr-bank-code').booking.deposit
    expect(field62Reference(instruction.qr.payload)).toBe(OLD)
  })

  it('POST /bookings và reconcile nhận mã 10 và 12 ký tự', () => {
    for (const value of [NEW, OLD, '0123456789', 'ZZZZZZZZZZZZ']) {
      expect(checkContract('booking-submit-response', submitWith(value)).ok, value).toBe(true)
      expect(checkContract('reconcile-response', reconcileWith(value)).ok, value).toBe(true)
    }
  })

  it('độ dài khác 10 và 12, chữ thường, I L O U, ký tự lạ, rỗng, null, số đều bị từ chối', () => {
    for (const value of [
      '7K3M9Q2XD',
      '7K3M9Q2XDA4',
      '7K3M9Q2XDA4BC',
      '7k3m9q2xda',
      '7K3M9Q2XDI',
      '7K3M9Q2XDL',
      '7K3M9Q2XDO',
      '7K3M9Q2XDU',
      '7K3M9Q2XD-',
      ' 7K3M9Q2XDA',
      '',
      null,
      7_309_230_291,
    ]) {
      const label = JSON.stringify(value)
      expect(checkContract('booking-submit-response', submitWith(value)).ok, label).toBe(false)
      expect(checkContract('reconcile-response', reconcileWith(value)).ok, label).toBe(false)
    }
  })

  it('mã đặt phòng (`reservationReference`) vẫn đúng 10 ký tự', () => {
    const data = fixture('booking-submit.confirmed.deposit-awaiting')
    data.reservationReference = OLD
    expect(checkContract('booking-submit-response', data).ok).toBe(false)
  })
})
