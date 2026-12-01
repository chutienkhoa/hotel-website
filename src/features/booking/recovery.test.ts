// Sổ lần gửi và quy tắc khôi phục (FE-07/04: TP7-09, TP7-10).
import { describe, expect, it } from 'vitest'
import type { BookingOutcome } from '@/lib/pms'
import { createLedger, KEEP_AFTER_EXPIRY_MS, MAX_SENDS, type SendEffect } from './ledger'
import {
  DEFINITIVE_WINDOW_MS,
  earlierSendMayHaveBooked,
  EXPIRY_MARGIN_MS,
  ledgerRulesOutBooking,
  sendEffect,
  surelyNotBooked,
} from './recovery'

const T0 = 1_800_000_000_000
const quote = (id: string, issuedAt = T0) => ({
  quoteId: id,
  issuedAt,
  expiresAt: issuedAt + 900_000,
})
const nothing: SendEffect = { consumed: false, possiblyBooked: false }
const spent: SendEffect = { consumed: true, possiblyBooked: false }
const unclear: SendEffect = { consumed: true, possiblyBooked: true }

describe('sổ lần gửi', () => {
  it('mỗi báo giá một lần gửi một lúc; hết lượt sau 4 lần đã dùng', () => {
    const ledger = createLedger({ startedAt: T0 })
    expect(ledger.begin(quote('a'), 'x', T0)).toBe('ok')
    expect(ledger.begin(quote('a'), 'x', T0)).toBe('inflight')
    expect(ledger.begin(quote('b'), 'y', T0)).toBe('ok')
    ledger.end(quote('a'), spent)
    for (let index = 1; index < MAX_SENDS; index += 1) {
      expect(ledger.begin(quote('a'), 'x', T0)).toBe('ok')
      ledger.end(quote('a'), spent)
    }
    expect(ledger.begin(quote('a'), 'x', T0)).toBe('exhausted')
  })

  it('lần không tới được nghiệp vụ không tốn lượt', () => {
    const ledger = createLedger({ startedAt: T0 })
    for (let index = 0; index < 20; index += 1) {
      expect(ledger.begin(quote('a'), 'x', T0)).toBe('ok')
      ledger.end(quote('a'), nothing)
    }
    expect(ledger.view(quote('a'))).toMatchObject({ sends: 0, begins: 20, possiblyBooked: false })
  })

  it('đã có thể đặt được thì giữ nguyên dù lần sau không để lại gì', () => {
    const ledger = createLedger({ startedAt: T0 })
    ledger.begin(quote('a'), 'x', T0)
    ledger.end(quote('a'), unclear)
    ledger.begin(quote('a'), 'x', T0)
    ledger.end(quote('a'), nothing)
    const view = ledger.view(quote('a'))
    expect(ledgerRulesOutBooking(view)).toBe(false)
    expect(earlierSendMayHaveBooked(view)).toBe(true)
  })

  it('lần đặt đã bỏ không gửi được nữa; lần khác của cùng báo giá vẫn gửi được', () => {
    const ledger = createLedger({ startedAt: T0 })
    ledger.abandon(quote('a'), 'old', T0)
    expect(ledger.begin(quote('a'), 'old', T0)).toBe('abandoned')
    expect(ledger.begin(quote('a'), 'new', T0)).toBe('ok')
  })

  it('báo giá phát hành trước khi tiến trình chạy: sổ không đủ để loại trừ', () => {
    const ledger = createLedger({ startedAt: T0 })
    expect(ledger.view(quote('old', T0 - 1)).complete).toBe(false)
    expect(ledgerRulesOutBooking(ledger.view(quote('old', T0 - 1)))).toBe(false)
    expect(ledgerRulesOutBooking(ledger.view(quote('new', T0)))).toBe(true)
  })

  it('bỏ bản ghi vì đầy hay quá hạn thì báo giá từ mốc đó trở về trước thành "không đủ"', () => {
    const ledger = createLedger({ startedAt: T0, maxEntries: 2 })
    ledger.begin(quote('a', T0 + 1), 'x', T0 + 1)
    ledger.end(quote('a', T0 + 1), unclear)
    ledger.begin(quote('b', T0 + 2), 'x', T0 + 2)
    ledger.begin(quote('c', T0 + 3), 'x', T0 + 3)
    expect(ledger.size()).toBe(2)
    // `a` bị bỏ: không được coi như chưa từng gửi.
    expect(ledger.view(quote('a', T0 + 1)).complete).toBe(false)
    expect(ledger.view(quote('d', T0 + 4)).complete).toBe(true)

    // Bản ghi đang gửi không bao giờ bị bỏ.
    expect(ledger.begin(quote('b', T0 + 2), 'x', T0 + 3)).toBe('inflight')
    ledger.end(quote('b', T0 + 2), spent)
    ledger.end(quote('c', T0 + 3), spent)
    const later = T0 + KEEP_AFTER_EXPIRY_MS + 10_000_000
    ledger.begin(quote('e', later), 'x', later)
    expect(ledger.size()).toBe(1)
    expect(ledger.view(quote('c', T0 + 3)).complete).toBe(false)
  })
})

describe('kết luận "không có đặt phòng"', () => {
  const attempt = {
    createdAt: T0,
    quote: {
      ...quote('a'),
      stay: { checkIn: '2027-01-01', checkOut: '2027-01-02', adults: 1, children: 0 },
      rooms: [{ slug: 'a', code: 'A', quantity: 1 }],
      mode: 'INSTANT' as const,
      cancellationRevision: 1,
      depositRevision: 1,
    },
  }
  const { expiresAt } = attempt.quote

  it.each([
    ['ngay sau khi gửi', T0, false],
    ['2 phút sau khi gửi', T0 + 120_000, false],
    ['đúng hạn báo giá', expiresAt, false],
    ['đúng hết biên', expiresAt + EXPIRY_MARGIN_MS, false],
    ['qua biên', expiresAt + EXPIRY_MARGIN_MS + 1, true],
    ['sát hạn PMS giữ khóa', T0 + DEFINITIVE_WINDOW_MS - 1, true],
    ['quá hạn PMS giữ khóa', T0 + DEFINITIVE_WINDOW_MS, false],
  ])('%s → %s', (_label, now, expected) => {
    expect(surelyNotBooked(attempt, now)).toBe(expected)
  })

  const failure = { kind: 'transport', reason: 'timeout', sent: 'unknown' } as const
  it.each<[BookingOutcome, boolean, boolean]>([
    [{ outcome: 'unknown', failure }, true, true],
    [{ outcome: 'in-progress' }, false, true],
    [{ outcome: 'key-conflict' }, false, true],
    [{ outcome: 'unavailable' }, true, false],
    [{ outcome: 'not-processed', reason: 'rate-limited' }, false, false],
    [{ outcome: 'not-processed', reason: 'not-sent' }, false, false],
    [{ outcome: 'invalid-input', fields: [] }, false, false],
    [{ outcome: 'invalid-request', fields: [] }, false, false],
  ])('lần gửi %o: tốn lượt %s, có thể đã đặt %s', (outcome, consumed, possiblyBooked) => {
    expect(sendEffect(outcome)).toEqual({ consumed, possiblyBooked })
  })
})
