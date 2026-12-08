// @vitest-environment node
import { Ajv2020 } from 'ajv/dist/2020'
import { describe, expect, it } from 'vitest'
import {
  manifest,
  negativeControls,
  roomTypeCodeCorpus,
  schemaDocument,
  schemaFileNames,
  fixture,
} from '../../../../e2e/support/pms-contract'
import {
  BOOKING_MODE_VALUES,
  CURRENCY_VALUES,
  STAY_RULE_VALUES,
  UNAVAILABLE_REASON_VALUES,
} from '../errors'
import { CONTRACT_SCHEMAS } from './schemas'
import {
  checkContract,
  isIdempotencyKey,
  isImageId,
  isRoomTypeSlug,
  type ContractName,
} from './validator'

// TP-F2-10…15, 19: schema canonical là phán quyết runtime duy nhất.

const PAYLOAD_CONTRACTS: ContractName[] = [
  'availability-search-request',
  'availability-search-response',
  'booking-status-response',
  'booking-submit-request',
  'booking-submit-response',
  'contact-inquiry-request',
  'contact-inquiry-response',
  'error-envelope',
  'localization-readiness-response',
  'manage-cancel-response',
  'manage-detail-response',
  'manage-exchange-request',
  'manage-exchange-response',
  'manage-lookup-request',
  'manage-lookup-response',
  'quote-request',
  'quote-response',
  'reconcile-response',
  'room-type-detail',
  'room-type-detail-localized',
  'room-type-list',
  'room-type-list-localized',
  'site-config',
  'site-config-localized',
  'website-content-localized-preview-response',
  'website-content-localized-response',
  'website-content-preview-response',
  'website-content-response',
]

function contractOf(schemaPath: string): ContractName {
  const name = PAYLOAD_CONTRACTS.find((item) => schemaPath === `schemas/${item}.schema.json`)
  if (!name) throw new Error(`Schema chưa có trong bộ kiểm: ${schemaPath}`)
  return name
}

function quoteRequestWithCode(code: string) {
  return {
    checkInDate: '2026-12-01',
    checkOutDate: '2026-12-02',
    adults: 1,
    children: 0,
    rooms: [{ roomTypeCode: code, quantity: 1 }],
  }
}

describe('bộ schema', () => {
  it('TP-F2-10: import đúng và đủ 28 tệp canonical', () => {
    const files = schemaFileNames()
    expect(files).toHaveLength(29)
    expect(Object.keys(CONTRACT_SCHEMAS).sort()).toEqual(files)
    for (const [name, schema] of Object.entries(CONTRACT_SCHEMAS)) {
      expect(schema, name).toEqual(schemaDocument(name))
    }
    expect([...PAYLOAD_CONTRACTS, 'common'].sort()).toEqual(files)
  })

  it('TP-F2-10: cả 28 schema compile bằng validator của adapter', () => {
    for (const name of PAYLOAD_CONTRACTS) {
      expect(() => checkContract(name, null), name).not.toThrow()
    }
    // `common` chỉ có `$defs`: compile qua các mảnh đang dùng.
    expect(isIdempotencyKey('a'.repeat(16))).toBe(true)
    expect(isImageId('00000000-0000-0000-0000-000000000000')).toBe(true)
    expect(isRoomTypeSlug('deluxe-room')).toBe(true)
  })

  it('PO-1: với strict mặc định đúng 3 schema không compile, nên chỉ tắt hai cờ cách viết', () => {
    const failing = (options: ConstructorParameters<typeof Ajv2020>[0]) => {
      const ajv = new Ajv2020(options)
      for (const schema of Object.values(CONTRACT_SCHEMAS)) ajv.addSchema(schema)
      return Object.values(CONTRACT_SCHEMAS).filter((schema) => {
        try {
          ajv.getSchema(schema.$id)
          return false
        } catch {
          return true
        }
      })
    }
    expect(failing({ strict: true })).toHaveLength(3)
    expect(failing({ strict: true, strictTypes: false, strictRequired: false })).toHaveLength(0)
  })

  it('các tập enum phản chiếu trong errors.ts khớp schema', () => {
    const envelope = JSON.stringify(schemaDocument('error-envelope'))
    expect(envelope).toContain(JSON.stringify(STAY_RULE_VALUES))
    expect(envelope).toContain(JSON.stringify(UNAVAILABLE_REASON_VALUES))
    const common = schemaDocument('common')
    expect(common.$defs.currency.enum).toEqual(CURRENCY_VALUES)
    expect(common.$defs.bookingMode.enum).toEqual(BOOKING_MODE_VALUES)
  })
})

describe('fixture, negative control, corpus', () => {
  const rows = manifest()
  const controls = negativeControls()

  it('manifest có 141 dòng, negative control có 125 mục, corpus có 26 mục', () => {
    expect(rows).toHaveLength(141)
    expect(controls).toHaveLength(125)
    expect(roomTypeCodeCorpus()).toHaveLength(26)
  })

  it.each(rows.map((row) => [`${row.fixture}${row.scenario ? ` (${row.scenario})` : ''}`, row]))(
    'TP-F2-11: %s hợp lệ và không bị sửa',
    (_, row) => {
      const name = row.fixture.replace(/^fixtures\//, '').replace(/\.json$/, '')
      const value = fixture(name)
      const result = checkContract(contractOf(row.schema), value)
      expect(result.ok ? [] : result.fields).toEqual([])
      if (result.ok) expect(result.value).toBe(value)
      expect(value).toEqual(fixture(name))
    },
  )

  it.each(controls.map((control) => [`${control.id}: ${control.reason}`, control]))(
    'TP-F2-12: %s bị từ chối',
    (_, control) => {
      expect(checkContract(contractOf(control.schema), control.payload).ok).toBe(false)
    },
  )

  it.each(roomTypeCodeCorpus().map((entry) => [entry.id, entry]))(
    'TP-F2-13: corpus %s đúng phán quyết publicSchema',
    (_, entry) => {
      const result = checkContract('quote-request', quoteRequestWithCode(entry.code))
      expect(result.ok).toBe(entry.publicSchema.valid)
    },
  )

  it.each([
    ['rỗng', ''],
    ['65 ký tự', 'A'.repeat(65)],
    ['có khoảng trắng', 'DBL SEA'],
    ['có tab', 'DBL\tSEA'],
  ])('TP-F2-13: mã %s bị từ chối', (_, code) => {
    expect(checkContract('quote-request', quoteRequestWithCode(code)).ok).toBe(false)
  })
})

describe('không biến đổi dữ liệu', () => {
  it('TP-F2-15: số thay chuỗi tiền, enum lạ, thuộc tính thừa bị từ chối, không ép kiểu', () => {
    const asNumber = fixture('quote.ok')
    asNumber.quote.total = 3300000
    expect(checkContract('quote-response', asNumber).ok).toBe(false)
    expect(asNumber.quote.total).toBe(3300000)

    const unknownEnum = fixture('quote.ok')
    unknownEnum.quote.bookingMode = 'MAYBE'
    expect(checkContract('quote-response', unknownEnum).ok).toBe(false)

    const extra = fixture('quote.ok')
    extra.quote.surprise = true
    expect(checkContract('quote-response', extra).ok).toBe(false)
    expect(extra.quote.surprise).toBe(true)
  })

  it('không chèn giá trị mặc định', () => {
    const value = fixture('booking-submit.confirmed')
    expect(checkContract('booking-submit-response', value).ok).toBe(true)
    expect(value).not.toHaveProperty('deposit')
  })

  it('thuộc tính lấy từ prototype không thỏa required (ownProperties)', () => {
    const inherited: object = Object.create({ outcome: 'CANCELLED' })
    expect(checkContract('manage-cancel-response', inherited).ok).toBe(false)
  })

  it('khóa __proto__ trong JSON là thuộc tính thừa', () => {
    const value: unknown = JSON.parse('{"outcome":"CANCELLED","__proto__":{"x":1}}')
    expect(checkContract('manage-cancel-response', value).ok).toBe(false)
  })

  it('TP-F2-19: đường dẫn lỗi không chứa giá trị hay tên thuộc tính lạ', () => {
    const request = fixture('booking-submit.request')
    request.guest.email = 'SENTINEL-PII-without-at'
    const invalid = checkContract('booking-submit-request', request)
    expect(invalid).toEqual({ ok: false, fields: ['/guest/email'] })

    const extra = fixture('booking-submit.request')
    extra.guest['SENTINEL-PII-key'] = 'x'
    expect(checkContract('booking-submit-request', extra)).toEqual({
      ok: false,
      fields: ['/guest'],
    })

    const missing = fixture('booking-submit.request')
    delete missing.acceptedDepositPolicyRevision
    expect(checkContract('booking-submit-request', missing)).toEqual({
      ok: false,
      fields: ['/acceptedDepositPolicyRevision'],
    })
  })
})

describe('mảnh schema dùng cho tham số', () => {
  it.each(['..', '.', 'a/b', 'A-room', 'a--b', '-a', '', 'a b', 'phòng'])(
    'slug %j bị từ chối',
    (slug) => expect(isRoomTypeSlug(slug)).toBe(false),
  )

  it.each(['a'.repeat(15), 'a'.repeat(65), `${'a'.repeat(16)}\n`, 'có dấu cách xx xx xx', 42])(
    'khóa idempotency %j bị từ chối',
    (key) => expect(isIdempotencyKey(key)).toBe(false),
  )
})

// PMS-WEB-03: `deposit.instruction.qr` chỉ có ở `bookings/status` và `manage-booking/detail`, và luôn tùy chọn.
describe('mã QR của hướng dẫn chuyển khoản (PMS-WEB-03)', () => {
  const QR = { format: 'VIETQR', payload: '000201010212SYNTHETIC6304ABCD' }
  const status = (qr?: unknown) => {
    const data = fixture('booking-status.confirmed.deposit-awaiting')
    if (qr !== undefined) data.booking.deposit.instruction.qr = qr
    return checkContract('booking-status-response', data)
  }

  it('bookings/status: có `qr` hay không đều hợp lệ (PMS cũ và mới)', () => {
    expect(status().ok).toBe(true)
    expect(status(QR).ok).toBe(true)
    expect(
      checkContract(
        'booking-status-response',
        fixture('booking-status.confirmed.deposit-awaiting-qr'),
      ).ok,
    ).toBe(true)
    expect(
      checkContract('booking-status-response', fixture('booking-status.confirmed.deposit-grace-qr'))
        .ok,
    ).toBe(true)
  })

  it.each([
    null,
    { format: 'VIETQR' },
    { ...QR, extra: 1 },
    { format: 'OTHER', payload: QR.payload },
  ])('bookings/status: `qr` = %j không hợp lệ', (qr) => {
    expect(status(qr).ok).toBe(false)
  })

  it('POST /bookings và reconcile (kể cả bản lưu để phát lại) không có `qr`', () => {
    const submit = fixture('booking-submit.confirmed.deposit-awaiting')
    submit.deposit.qr = QR
    expect(checkContract('booking-submit-response', submit).ok).toBe(false)
    const submitInstruction = fixture('booking-submit.confirmed.deposit-awaiting')
    submitInstruction.deposit.instruction = { qr: QR }
    expect(checkContract('booking-submit-response', submitInstruction).ok).toBe(false)
    const reconcile = fixture('reconcile.succeeded.deposit')
    reconcile.response.body.deposit.qr = QR
    expect(checkContract('reconcile-response', reconcile).ok).toBe(false)
  })
})
