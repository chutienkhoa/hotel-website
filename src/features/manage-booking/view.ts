import 'server-only'
import { formatDate, formatHotelTime, nightsBetween } from '@/features/booking/dates'
import { formatMoney } from '@/features/booking/money'
import { originalLang } from '@/features/localization/content'
import { roomImageUrl } from '@/features/rooms/image-url'
import type { ManageDetailResponse, RoomTypeListLocalized } from '@/lib/pms'
import type {
  HotelTime,
  Locale,
  ManageDeadlines,
  ManageBookingView,
  ManageDeposit,
  ManagePresentation,
  ManageRoom,
} from './model'

// Chi tiết của PMS → view model (FE-08/01 mục 5). Trạng thái, số tiền, cọc và khả năng hủy lấy nguyên; website chỉ
// định dạng. Chỉ trường liệt kê ở đây đi ra trình duyệt.
//
// Thời gian (Q8-2, P1 đã giải quyết bằng PMS-WEB-08): chỉ viết mốc nào PMS nêu kèm múi giờ. Khối cọc dùng
// `deposit.timeZone`; hạn hủy (`cancellation.freeUntil`) và hạn Request (`request.expiresAt`, `request.decidedAt`) dùng
// `booking.timeZone`. PMS cũ chưa có `booking.timeZone`, hoặc múi giờ không dùng được: các hạn đó không đi ra, như trước.

type Booking = ManageDetailResponse['booking']
type Deposit = NonNullable<Booking['deposit']>

function confirmedPresentation(deposit: Booking['deposit']): ManagePresentation {
  switch (deposit?.state) {
    case 'AWAITING_DEPOSIT':
      return 'deposit-awaiting'
    case 'GRACE':
      return 'deposit-grace'
    case 'CANCEL_PENDING':
      return 'deposit-cancel-pending'
    case 'DEPOSIT_PAID':
      return 'deposit-paid'
    default:
      return 'confirmed'
  }
}

function presentation(booking: Booking, now: number): ManagePresentation {
  switch (booking.status) {
    case 'PENDING_APPROVAL':
      // Đúng thời điểm hạn là đã hết hạn (BE-18). Chỉ so hai mốc UTC, không cần múi giờ.
      return booking.request && now >= Date.parse(booking.request.expiresAt)
        ? 'request-overdue'
        : 'request-waiting'
    case 'CONFIRMED':
      return confirmedPresentation(booking.deposit)
    case 'CANCELLED':
      return booking.deposit?.state === 'CANCELLED_DEPOSIT_TIMEOUT'
        ? 'cancelled-deposit-timeout'
        : 'cancelled'
    case 'REJECTED':
      return 'rejected'
    case 'EXPIRED':
      return 'expired'
    case 'CHECKED_IN':
      return 'checked-in'
    case 'CHECKED_OUT':
      return 'checked-out'
    case 'NO_SHOW':
      return 'no-show'
  }
}

/** Múi giờ mà máy chủ không nhận ra thì không viết giờ, thay vì viết một giờ có thể sai. */
function hotelTime(instant: string, timeZone: string, locale: Locale): HotelTime | undefined {
  try {
    new Intl.DateTimeFormat('en-GB', { timeZone })
  } catch {
    return undefined
  }
  return formatHotelTime(instant, timeZone, locale)
}

/**
 * Các hạn viết theo giờ khách sạn (PMS-WEB-08). Múi giờ chỉ lấy từ `booking.timeZone`: không có múi giờ của trình
 * duyệt, không có mặc định. Mỗi hạn chỉ hiện ở trạng thái mà nó còn nghĩa; khả năng hủy vẫn do `cancellation.available`.
 */
function deadlinesView(booking: Booking, locale: Locale): ManageDeadlines | undefined {
  const zone = booking.timeZone
  if (zone === undefined) return undefined
  const { status, cancellation, request } = booking
  const at = (instant: string | null | undefined) =>
    instant ? hotelTime(instant, zone, locale) : undefined
  const freeCancellation =
    status === 'CONFIRMED' && cancellation.available ? at(cancellation.freeUntil) : undefined
  const requestExpires = status === 'PENDING_APPROVAL' ? at(request?.expiresAt) : undefined
  const requestDecided =
    status === 'REJECTED' || status === 'EXPIRED' || status === 'CONFIRMED'
      ? at(request?.decidedAt)
      : undefined
  if (!freeCancellation && !requestExpires && !requestDecided) return undefined
  return {
    ...(freeCancellation ? { freeCancellation } : {}),
    ...(requestExpires ? { requestExpires } : {}),
    ...(requestDecided ? { requestDecided } : {}),
  }
}

function depositView(booking: Booking, deposit: Deposit, locale: Locale): ManageDeposit {
  const money = (amount: string) => formatMoney(amount, booking.currency, locale)
  const amounts = {
    total: money(deposit.total),
    required: money(deposit.required),
    received: money(deposit.received),
  }
  if (deposit.state === 'DEPOSIT_PAID') return { state: 'paid', ...amounts }
  if (deposit.state === 'CANCELLED_DEPOSIT_TIMEOUT') {
    const refund = deposit.cancellation?.refund
    return {
      state: 'cancelled-timeout',
      ...amounts,
      ...(refund
        ? {
            refund: {
              amount: money(refund.amount),
              status: refund.status === 'COMPLETED' ? 'completed' : 'pending',
            },
          }
        : {}),
    }
  }
  const deadline = hotelTime(deposit.depositDeadlineAt, deposit.timeZone, locale)
  const graceEnds = hotelTime(deposit.graceEndsAt, deposit.timeZone, locale)
  const open = {
    ...amounts,
    outstanding: money(deposit.outstanding),
    ...(deadline ? { deadline } : {}),
    ...(graceEnds ? { graceEnds } : {}),
  }
  if (deposit.state === 'CANCEL_PENDING') return { state: 'cancel-pending', ...open }
  const { instruction } = deposit
  return {
    state: deposit.state === 'GRACE' ? 'grace' : 'awaiting',
    ...open,
    // Không bao giờ mời chuyển khoản cho đặt phòng không còn ở trạng thái đã xác nhận.
    ...(instruction && booking.status === 'CONFIRMED'
      ? {
          transfer: {
            reference: instruction.transferReference,
            bankName: instruction.recipient.bankName,
            // Mã danh mục ngân hàng (PMS-WEB-03, logo): chỉ khi PMS gửi; không suy từ tên hay mã QR.
            ...(instruction.recipient.bankCode === undefined
              ? {}
              : { bankCode: instruction.recipient.bankCode }),
            accountNumber: instruction.recipient.accountNumber,
            accountHolder: instruction.recipient.accountHolder,
            ...(instruction.recipient.branch === undefined
              ? {}
              : { branch: instruction.recipient.branch }),
            ...(instruction.qr ? { qrPayload: instruction.qr.payload } : {}),
          },
        }
      : {}),
  }
}

export type PublishedRoomTypes = RoomTypeListLocalized['roomTypes']

/**
 * Loại phòng của đặt phòng, kèm phần đang công bố của nó (PMS-WEB-05). Ghép đúng `roomTypeCode`, KHÔNG BAO GIỜ theo
 * tên; mã chỉ dùng ở đây, không ra trình duyệt. Không có mã hoặc không khớp: chỉ tên và số lượng của đặt phòng.
 */
function roomView(
  { roomTypeCode, roomTypeName, quantity }: Booking['rooms'][number],
  published: PublishedRoomTypes,
): ManageRoom {
  const type =
    roomTypeCode === undefined
      ? undefined
      : published.find((item) => item.roomTypeCode === roomTypeCode)
  if (!type) return { name: roomTypeName, quantity }
  const { slug, coverImage: cover } = type
  return {
    name: type.name.trim() || roomTypeName,
    quantity,
    slug,
    capacity: type.capacity,
    ...(type.areaSqm ? { area: type.areaSqm } : {}),
    ...(cover ? { image: { src: roomImageUrl(slug, cover), alt: cover.altText } } : {}),
  }
}

/** `published`: loại phòng đang công bố theo ngôn ngữ của trang; rỗng khi không đọc hoặc đọc không được. */
export function manageBookingView(
  { booking }: ManageDetailResponse,
  locale: Locale,
  now: number,
  published: PublishedRoomTypes = [],
): ManageBookingView {
  const guestName = booking.guestName?.trim()
  const policy = booking.cancellation.policyText?.trim()
  const policyLang = originalLang(booking.cancellation.policyTextLocale, locale)
  const deadlines = deadlinesView(booking, locale)
  return {
    reference: booking.reference,
    status: booking.status,
    presentation: presentation(booking, now),
    ...(guestName ? { guestName } : {}),
    stay: {
      checkIn: booking.checkInDate,
      checkOut: booking.checkOutDate,
      checkInText: formatDate(booking.checkInDate, locale, 'full'),
      checkOutText: formatDate(booking.checkOutDate, locale, 'full'),
      nights: nightsBetween(booking.checkInDate, booking.checkOutDate),
      adults: booking.adults,
      children: booking.children,
    },
    rooms: booking.rooms.map((room) => roomView(room, published)),
    total: formatMoney(booking.totalAmount, booking.currency, locale),
    cancellation: {
      available: booking.cancellation.available,
      ...(policy ? { policy: { text: policy, ...(policyLang ? { lang: policyLang } : {}) } } : {}),
    },
    fromRequest: booking.request !== null,
    ...(deadlines ? { deadlines } : {}),
    ...(booking.deposit ? { deposit: depositView(booking, booking.deposit, locale) } : {}),
  }
}
