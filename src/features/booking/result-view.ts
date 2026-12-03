import 'server-only'
import type { BookingOutcome, CurrentBooking, DepositStatus, FieldProblem } from '@/lib/pms'
import type { BookingResultView, DepositView, Locale, RefusalView } from './checkout-model'
import type { GuestErrors, GuestField } from './guest'
import { formatMoney } from './money'
import type { QuotePayload } from './quote-token'

// Kết quả của PMS → view model. Số tiền, hạn và trạng thái lấy nguyên từ PMS; website chỉ định dạng tiền.

type Of<K extends BookingOutcome['outcome']> = Extract<BookingOutcome, { outcome: K }>

function depositView(
  deposit: DepositStatus,
  currency: Of<'confirmed'>['currency'],
  locale: Locale,
): DepositView {
  if (deposit.status === 'unknown') return { state: 'unknown' }
  if (deposit.status === 'not-required') return { state: 'none' }
  const { bankName, accountNumber, accountHolder, branch } = deposit.recipient
  return {
    state: 'required',
    status: deposit.state,
    amount: formatMoney(deposit.requiredAmount, currency, locale),
    deadlineAt: deposit.depositDeadlineAt,
    graceEndsAt: deposit.graceEndsAt,
    timeZone: deposit.timeZone,
    transferReference: deposit.transferReference,
    recipient: {
      bankName,
      accountNumber,
      accountHolder,
      ...(branch === undefined ? {} : { branch }),
    },
  }
}

export function resultView(
  outcome: Of<'confirmed'> | Of<'request-received'>,
  locale: Locale,
): BookingResultView {
  if (outcome.outcome === 'request-received') {
    return {
      kind: 'request-received',
      reference: outcome.reservationReference,
      expiresAt: outcome.expiresAt,
    }
  }
  return {
    kind: 'confirmed',
    reference: outcome.reservationReference,
    total: formatMoney(outcome.totalAmount, outcome.currency, locale),
    deposit: depositView(outcome.deposit, outcome.currency, locale),
  }
}

/** Cọc hiện tại: phân nhánh theo `state` của PMS, không so số tiền. */
function currentDeposit(
  { deposit, currency, status }: CurrentBooking,
  locale: Locale,
): DepositView {
  const money = (amount: string) => formatMoney(amount, currency, locale)
  switch (deposit.state) {
    case 'NO_TERMS':
    case 'CLOSED':
      return { state: 'hidden' }
    case 'ZERO_DEPOSIT':
      return { state: 'none' }
    case 'DEPOSIT_PAID':
      return { state: 'paid', amount: money(deposit.required), received: money(deposit.received) }
    case 'CANCELLED_DEPOSIT_TIMEOUT': {
      const { refund } = deposit.cancellation
      return {
        state: 'timed-out',
        amount: money(deposit.required),
        received: money(deposit.received),
        ...(refund ? { refund: { amount: money(refund.amount), status: refund.status } } : {}),
      }
    }
    case 'AWAITING_DEPOSIT':
    case 'GRACE':
    case 'CANCEL_PENDING': {
      // Chỉ đưa hướng dẫn chuyển khoản cho đặt phòng đã xác nhận và còn thời gian nhận cọc.
      const instruction =
        status === 'CONFIRMED' && deposit.state !== 'CANCEL_PENDING' ? deposit.instruction : null
      const account = instruction?.recipient
      return {
        state: 'required',
        status: deposit.state,
        amount: money(deposit.required),
        received: money(deposit.received),
        outstanding: money(deposit.outstanding),
        deadlineAt: deposit.depositDeadlineAt,
        graceEndsAt: deposit.graceEndsAt,
        timeZone: deposit.timeZone,
        ...(instruction && account
          ? {
              transferReference: instruction.transferReference,
              ...(instruction.qr ? { qrPayload: instruction.qr.payload } : {}),
              recipient: {
                bankName: account.bankName,
                // Mã danh mục ngân hàng (PMS-WEB-03, logo): chỉ khi PMS gửi; không suy từ tên hay mã QR.
                ...(account.bankCode === undefined ? {} : { bankCode: account.bankCode }),
                accountNumber: account.accountNumber,
                accountHolder: account.accountHolder,
                ...(account.branch === undefined ? {} : { branch: account.branch }),
              },
            }
          : {}),
      }
    }
  }
}

/** Trạng thái hiện tại của PMS (PMS-WEB-04) → view model. Không suy trạng thái từ thời hạn hay số tiền. */
export function currentView(booking: CurrentBooking, locale: Locale): BookingResultView {
  const { status, reservationReference: reference } = booking
  const total = formatMoney(booking.totalAmount, booking.currency, locale)
  if (status === 'PENDING_APPROVAL') return { kind: 'request-received', reference, total }
  const deposit = currentDeposit(booking, locale)
  return status === 'CONFIRMED'
    ? { kind: 'confirmed', reference, total, deposit }
    : { kind: 'lifecycle', status, reference, total, deposit }
}

const PLAIN = {
  QUOTE_EXPIRED: 'quote-expired',
  QUOTE_INVALID: 'quote-invalid',
  POLICY_CHANGED: 'policy-changed',
  DEPOSIT_POLICY_CHANGED: 'deposit-changed',
  CAPACITY_EXCEEDED: 'capacity',
} as const

const isPlain = (code: string): code is keyof typeof PLAIN => Object.hasOwn(PLAIN, code)

export function refusalView(
  { code, details }: Of<'refused'>,
  rooms: QuotePayload['rooms'],
  locale: Locale,
): RefusalView {
  if (isPlain(code)) return { reason: PLAIN[code] }
  const slug = rooms.find((room) => room.code === details.roomTypeCode)?.slug
  switch (code) {
    case 'PRICE_CHANGED':
      return {
        reason: 'price-changed',
        ...(details.newTotal !== undefined && details.currency
          ? { newTotal: formatMoney(details.newTotal, details.currency, locale) }
          : {}),
      }
    case 'MODE_CHANGED':
      return {
        reason: 'mode-changed',
        ...(details.currentMode ? { mode: details.currentMode } : {}),
      }
    case 'SOLD_OUT':
      return { reason: 'sold-out', ...(slug ? { slug } : {}) }
    case 'ROOM_TYPE_NOT_PUBLISHED':
      return { reason: 'not-published', ...(slug ? { slug } : {}) }
    case 'STAY_RULE_VIOLATION':
      return details.rule && details.limit !== undefined
        ? { reason: 'stay-rule', rule: details.rule, limit: details.limit }
        : { reason: 'other' }
    default:
      return { reason: 'other' }
  }
}

const GUEST_FIELD = new Map<string, GuestField>([
  ['guest.fullName', 'fullName'],
  ['guest.email', 'email'],
  ['guest.phone', 'phone'],
  ['guest.notes', 'notes'],
])

/** `400 INVALID_INPUT` của PMS: lỗi trên ô thông tin khách, hoặc ngày nhận đã qua theo ngày của khách sạn. */
export function invalidInput(fields: readonly FieldProblem[]): {
  fields: GuestErrors
  stay?: 'past'
} {
  const errors: GuestErrors = {}
  for (const { field, code } of fields) {
    const name = GUEST_FIELD.get(field)
    if (!name) continue
    errors[name] = code === 'REQUIRED' ? 'required' : name === 'notes' ? 'tooLong' : 'invalid'
  }
  const past = fields.some(({ field, code }) => field === 'checkInDate' && code === 'PAST_DATE')
  return { fields: errors, ...(past ? { stay: 'past' as const } : {}) }
}
