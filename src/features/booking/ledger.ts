import 'server-only'
import type { QuotePayload } from './quote-token'

// Sổ các lần gửi đặt phòng của tiến trình đang chạy (ADR 034, FE-07/02 mục 6), theo báo giá. Chặn hai lần gửi
// chồng nhau, giới hạn số lần gửi lại và cho biết khi nào chắc chắn chưa lần nào có thể đã tạo đặt phòng.
// Chỉ giữ trong bộ nhớ của MỘT instance (V2A: một instance cho mỗi khách sạn, không chạy chồng hai instance).
// Khởi động lại thì mất; báo giá phát hành trước lúc đó bị coi là "sổ không đủ" nên phải hỏi PMS.

/** Lần gửi đầu và tối đa 3 lần gửi lại (PMS cho 5 lượt chạy mỗi khóa). */
export const MAX_SENDS = 4
export const MAX_LEDGER_ENTRIES = 10_000
/** Giữ bản ghi quá thời gian cookie của lần đặt còn có thể tồn tại. */
export const KEEP_AFTER_EXPIRY_MS = 48 * 3_600_000

export type SendEffect = {
  /** PMS có thể đã dùng một lượt chạy của khóa. */
  consumed: boolean
  /** Có thể đã (hoặc sẽ) có đặt phòng từ lần gửi này. */
  possiblyBooked: boolean
}

export type LedgerView = {
  /** Sổ thấy được MỌI lần gửi của báo giá này. */
  complete: boolean
  /** Số lần gửi đã bắt đầu. */
  begins: number
  sends: number
  inflight: boolean
  possiblyBooked: boolean
}

export type BeginResult = 'ok' | 'inflight' | 'abandoned' | 'exhausted'

type Quote = Pick<QuotePayload, 'quoteId' | 'issuedAt' | 'expiresAt'>
type Entry = {
  issuedAt: number
  expiresAt: number
  begins: number
  sends: number
  inflight: boolean
  possiblyBooked: boolean
  abandoned: Set<string>
}

type Options = { startedAt: number; maxEntries?: number }

export function createLedger({ startedAt, maxEntries = MAX_LEDGER_ENTRIES }: Options) {
  const entries = new Map<string, Entry>()
  /** Báo giá phát hành từ mốc này trở về trước có thể có lần gửi mà sổ không biết. */
  let forgottenThrough = startedAt - 1

  function forget(id: string, entry: Entry): void {
    forgottenThrough = Math.max(forgottenThrough, entry.issuedAt)
    entries.delete(id)
  }

  /** Bỏ bản ghi quá hạn; vẫn đầy thì bỏ bản ghi cũ nhất không còn đang gửi. */
  function makeRoom(now: number): void {
    for (const [id, entry] of entries) {
      if (!entry.inflight && now > entry.expiresAt + KEEP_AFTER_EXPIRY_MS) forget(id, entry)
    }
    if (entries.size < maxEntries) return
    let oldest: [string, Entry] | undefined
    for (const item of entries) {
      if (!item[1].inflight && (!oldest || item[1].issuedAt < oldest[1].issuedAt)) oldest = item
    }
    if (oldest) forget(...oldest)
  }

  function entryFor(quote: Quote, now: number): Entry {
    let entry = entries.get(quote.quoteId)
    if (entry) return entry
    if (entries.size >= maxEntries) makeRoom(now)
    entry = {
      issuedAt: quote.issuedAt,
      expiresAt: quote.expiresAt,
      begins: 0,
      sends: 0,
      inflight: false,
      possiblyBooked: false,
      abandoned: new Set(),
    }
    entries.set(quote.quoteId, entry)
    return entry
  }

  function view(quote: Quote): LedgerView {
    const entry = entries.get(quote.quoteId)
    return {
      complete: quote.issuedAt > forgottenThrough,
      begins: entry?.begins ?? 0,
      sends: entry?.sends ?? 0,
      inflight: entry?.inflight ?? false,
      possiblyBooked: entry?.possiblyBooked ?? false,
    }
  }

  /** Giữ chỗ cho một lần gửi. Chỉ `ok` mới được gọi PMS, và phải gọi `end` sau đó. */
  function begin(quote: Quote, attemptId: string, now = Date.now()): BeginResult {
    const entry = entryFor(quote, now)
    if (entry.abandoned.has(attemptId)) return 'abandoned'
    if (entry.inflight) return 'inflight'
    if (entry.sends >= MAX_SENDS) return 'exhausted'
    entry.inflight = true
    entry.begins += 1
    return 'ok'
  }

  function end(quote: Quote, effect: SendEffect): void {
    const entry = entries.get(quote.quoteId)
    if (!entry) return
    entry.inflight = false
    if (effect.consumed) entry.sends += 1
    entry.possiblyBooked ||= effect.possiblyBooked
  }

  /** Lần đặt đã bị thay: request cũ còn đang trên đường tới sau không được gửi nữa. */
  function abandon(quote: Quote, attemptId: string, now = Date.now()): void {
    entryFor(quote, now).abandoned.add(attemptId)
  }

  return { view, begin, end, abandon, size: () => entries.size }
}

export type BookingLedger = ReturnType<typeof createLedger>

// Một sổ cho cả tiến trình, kể cả khi mỗi Route Handler được đóng gói riêng.
const shared = globalThis as typeof globalThis & { hotelBookingLedger?: BookingLedger }

export function bookingLedger(): BookingLedger {
  return (shared.hotelBookingLedger ??= createLedger({
    startedAt: Date.now() - Math.ceil(process.uptime() * 1000),
  }))
}

/** Chỉ dùng trong test. `startedAt` giả lập lần khởi động lại. */
export function resetBookingLedgerForTests(startedAt?: number): void {
  shared.hotelBookingLedger = startedAt === undefined ? undefined : createLedger({ startedAt })
}
