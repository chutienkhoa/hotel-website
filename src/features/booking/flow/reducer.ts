// Máy trạng thái của luồng đặt phòng (FE-07/02 mục 8). Hàm thuần: không gọi mạng, không đọc đồng hồ. Mọi quyết
// định về đặt phòng đến từ câu trả lời của server; ở đây chỉ giữ việc khách đang ở bước nào và được làm gì.

import type { ChallengeRefusal } from '@/features/anti-bot/actions'
import type {
  AttemptResponse,
  BookingResultView,
  Locale,
  RefusalView,
  StatusResponse,
  SubmitResponse,
} from '../checkout-model'
import {
  checkGuest,
  EMPTY_GUEST,
  guestFieldError,
  type GuestDetails,
  type GuestDraft,
  type GuestErrors,
  type GuestField,
} from '../guest'
import { sameSelection } from '../client/results'
import { sameStay, type SelectionLine, type StayCriteria } from '../criteria'
import type { BookingHandoff } from '../handoff'
import type { RoomFacts } from '../view-model'

export type Phase =
  /** Nhập thông tin khách. */
  | 'editing'
  /** Xem lại trước khi gửi. */
  | 'review'
  | 'submitting'
  | 'checking'
  /** Chưa biết PMS đã tạo đặt phòng hay chưa. */
  | 'unresolved'
  /** Đã xác nhận hoặc đã tiếp nhận yêu cầu. */
  | 'done'

export type Notice =
  | { kind: 'refused'; refusal: RefusalView }
  | { kind: 'new-quote'; reason: 'expired' | 'used' | 'not-booked' }
  | { kind: 'previous-booked' }
  | { kind: 'stay-past' }
  | { kind: 'limited'; retryAfterSeconds: number }
  | { kind: 'unavailable' }
  | { kind: 'closed' }
  /** Chống bot từ chối (FE-09 M4): lần này không gửi đi. */
  | { kind: 'challenge'; reason: ChallengeRefusal }
  | { kind: 'superseded' }
  /** Đã hỏi server và trình duyệt này không có lượt đặt nào (trang kết quả trống). */
  | { kind: 'no-booking' }

/**
 * `retryable`: được gửi lại đúng nội dung cũ · `exhausted`: hết lượt gửi lại · `lost`: trang này không còn cách
 * hỏi lần đặt đó (cookie đã mất hoặc bị thay), khách liên hệ khách sạn.
 */
export type Unresolved = 'pending' | 'unknown' | 'retryable' | 'exhausted' | 'lost'

/**
 * Lần gửi đang chờ kết quả cuối. Gửi lại dùng đúng `guest` này; sau khi tải lại trang chỉ còn `attemptId`. `locale`:
 * ngôn ngữ của chữ trong `quote`.
 */
export type Sent = {
  attemptId?: string
  guest?: GuestDetails
  quote?: BookingHandoff
  locale?: Locale
}

/** Kỳ nghỉ của lượt vừa thành công, để trang kết quả hiện lại. Không có dữ liệu của khách. */
export type BookedStay = { quote: BookingHandoff; locale: Locale }

export type FlowState = {
  phase: Phase
  /** Ngôn ngữ của báo giá đang giữ (chữ trong báo giá theo ngôn ngữ). */
  locale?: Locale
  quote?: BookingHandoff
  /**
   * Báo giá vừa bị thay hoặc bị PMS từ chối, để khách so cũ và mới (S8) và thấy phòng đã chọn (S9). Cùng ngôn ngữ
   * với trang.
   */
  replaced?: BookingHandoff
  /** Tiêu chí và phòng của báo giá gần nhất; còn lại sau khi đổi ngôn ngữ để trang đặt phòng mời lấy báo giá mới. */
  last?: { stay: StayCriteria; rooms: SelectionLine[] }
  /** Theo slug: ảnh, sức chứa, diện tích, mô tả đã thấy ở kết quả tìm. */
  facts: Record<string, RoomFacts>
  guest: GuestDraft
  errors: GuestErrors
  consent: boolean
  /** Khách đã đọc thông báo "vừa đặt phòng" và muốn đặt thêm. */
  acknowledged: boolean
  sent?: Sent
  unresolved?: Unresolved
  notice?: Notice
  result?: BookingResultView
  /** Ngôn ngữ server đã dùng để định dạng số tiền trong `result`. */
  resultLocale?: Locale
  /** Vắng khi trang đã tải lại: trang kết quả hiện bản rút gọn. */
  booked?: BookedStay
}

export const INITIAL_FLOW: FlowState = {
  phase: 'editing',
  facts: {},
  guest: EMPTY_GUEST,
  errors: {},
  consent: false,
  acknowledged: false,
}

export type FlowEvent =
  | { type: 'locale/entered'; locale: Locale }
  | {
      type: 'quote/received'
      quote: BookingHandoff
      locale: Locale
      facts?: Record<string, RoomFacts>
    }
  | { type: 'quote/dropped' }
  | { type: 'guest/changed'; field: GuestField; value: string }
  /** Khách rời một ô. */
  | { type: 'guest/blurred'; field: GuestField }
  | { type: 'guest/continued' }
  | { type: 'review/left' }
  | { type: 'consent/changed'; accepted: boolean }
  | { type: 'previous/acknowledged' }
  | { type: 'submit/started' }
  | { type: 'attempt/answered'; response: AttemptResponse }
  /** `locale`: ngôn ngữ đã gửi kèm lời hỏi, tức ngôn ngữ của số tiền trong kết quả. */
  | { type: 'submit/answered'; response: SubmitResponse; locale?: Locale }
  | { type: 'status/started' }
  | { type: 'status/answered'; response: StatusResponse; locale?: Locale }
  /** Khách muốn xem đặt phòng vừa tạo (sau thông báo "vừa đặt phòng"). */
  | { type: 'result/requested' }
  /** Trạng thái vừa đọc lại (hoặc "chưa xác minh"), theo ngôn ngữ trang. */
  | { type: 'result/refreshed'; result: BookingResultView; locale: Locale }
  /** Kết quả vừa gửi được thay bằng trạng thái hiện tại của chính đặt phòng đó (để có mã QR); giữ kỳ nghỉ đã nhớ. */
  | { type: 'result/enriched'; result: BookingResultView; locale: Locale }
  | { type: 'flow/reset' }

/** Biểu mẫu khóa khi đang gửi, đã xong, hoặc nội dung đã gửi còn chờ kết quả. */
export function formLocked({ phase, sent, unresolved }: FlowState): boolean {
  if (phase === 'submitting' || phase === 'checking' || phase === 'done') return true
  return unresolved !== undefined && sent?.guest !== undefined
}

export function canSubmit(state: FlowState): boolean {
  const { phase, sent, unresolved } = state
  if (phase === 'review') {
    return (
      sent === undefined &&
      state.quote !== undefined &&
      state.consent &&
      // Vừa đặt phòng: chờ khách chủ động chọn đặt thêm.
      state.notice?.kind !== 'previous-booked' &&
      checkGuest(state.guest).ok
    )
  }
  return (
    phase === 'unresolved' &&
    unresolved === 'retryable' &&
    sent?.attemptId !== undefined &&
    sent.guest !== undefined
  )
}

/** Hỏi trạng thái: lúc mới mở trang (`editing`) hoặc khi kết quả chưa rõ. */
export function canCheck({ phase, unresolved }: FlowState): boolean {
  return phase === 'editing' || (phase === 'unresolved' && unresolved !== 'lost')
}

/** Màn thay cho nội dung của bước đang đứng: đang gửi, đang kiểm tra, chưa rõ, đã xong. */
export type OutcomeScreen = 'sending' | 'checking' | 'recovery' | 'booked'

export function outcomeScreen({ phase, unresolved }: FlowState): OutcomeScreen | undefined {
  if (phase === 'done') return 'booked'
  if (phase === 'submitting') return 'sending'
  if (unresolved !== undefined) return 'recovery'
  return phase === 'checking' ? 'checking' : undefined
}

/** Đang gửi, đang kiểm tra hoặc chưa biết kết quả: header không mời đặt phòng mới (G5-Q12). */
export function bookingPending({ phase, unresolved }: FlowState): boolean {
  return phase === 'submitting' || phase === 'checking' || unresolved !== undefined
}

const limitedNotice = (response: { retryAfterSeconds: number }): Notice => ({
  kind: 'limited',
  retryAfterSeconds: response.retryAfterSeconds,
})

/** Lần gửi đã có kết luận "không có đặt phòng": giữ thông tin khách, bỏ báo giá đã dùng, đòi đồng ý lại. */
function ended(state: FlowState, notice: Notice, errors: GuestErrors = {}): FlowState {
  const used = state.sent?.quote?.quoteId
  const comparable = state.sent?.locale === state.locale ? state.sent?.quote : undefined
  return {
    ...state,
    phase: 'editing',
    quote: used !== undefined && state.quote?.quoteId === used ? undefined : state.quote,
    replaced: comparable,
    errors,
    consent: false,
    acknowledged: false,
    sent: undefined,
    unresolved: undefined,
    notice,
  }
}

/** Thành công: xóa mọi dữ liệu của khách; giữ kỳ nghỉ đã gửi (nếu trang còn nhớ) cho trang kết quả. */
function done(state: FlowState, result: BookingResultView, locale?: Locale): FlowState {
  const { quote, locale: quoted } = state.sent ?? {}
  return {
    ...INITIAL_FLOW,
    locale: state.locale,
    facts: state.facts,
    phase: 'done',
    result,
    resultLocale: locale ?? state.locale,
    booked: quote && quoted ? { quote, locale: quoted } : undefined,
  }
}

const unresolved = (state: FlowState, reason: Unresolved, notice?: Notice): FlowState => ({
  ...state,
  phase: 'unresolved',
  unresolved: reason,
  notice,
})

/** Trở lại bước xem lại: lần này không để lại gì. */
const backToReview = (state: FlowState, notice: Notice): FlowState => ({
  ...state,
  phase: state.quote ? 'review' : 'editing',
  sent: undefined,
  unresolved: undefined,
  notice,
})

/** Lỗi sau khi kiểm lại một ô theo giá trị đang có: thêm, đổi hoặc bỏ lỗi của ô đó. */
function recheck(errors: GuestErrors, field: GuestField, value: string): GuestErrors {
  const next = { ...errors }
  const error = guestFieldError(field, value)
  if (error) next[field] = error
  else delete next[field]
  return next
}

/** Chữ theo ngôn ngữ (mô tả) bỏ khi đổi ngôn ngữ; ảnh, sức chứa, diện tích dùng được cho cả hai. */
function languageNeutral(facts: Record<string, RoomFacts>): Record<string, RoomFacts> {
  return Object.fromEntries(
    Object.entries(facts).map(([slug, { capacity, area, image }]) => [
      slug,
      { capacity, area, image },
    ]),
  )
}

function attemptAnswered(state: FlowState, response: AttemptResponse): FlowState {
  if (state.phase !== 'submitting' || state.sent?.attemptId !== undefined) return state
  switch (response.status) {
    case 'ready':
      return { ...state, sent: { ...state.sent, attemptId: response.attemptId } }
    case 'new-quote':
      return ended(state, { kind: 'new-quote', reason: response.reason })
    case 'invalid':
      // Báo giá niêm phong không mở được (ví dụ bí mật vừa đổi): lấy báo giá mới.
      return ended(state, { kind: 'new-quote', reason: 'expired' })
    case 'previous-booked':
      return { ...backToReview(state, { kind: 'previous-booked' }), acknowledged: false }
    case 'pending':
      // Lần đặt TRƯỚC còn dở: trang này không có nội dung của nó.
      return unresolved({ ...state, consent: false, sent: {} }, 'pending')
    case 'limited':
      return backToReview(state, limitedNotice(response))
    case 'unavailable':
      return backToReview(state, { kind: 'unavailable' })
  }
}

function submitAnswered(state: FlowState, response: SubmitResponse, locale?: Locale): FlowState {
  if (state.phase !== 'submitting' || state.sent?.attemptId === undefined) return state
  const earlier = state.unresolved
  switch (response.status) {
    case 'booked':
      return done(state, response.result, locale)
    case 'refused':
      return ended(state, { kind: 'refused', refusal: response.refusal })
    case 'invalid':
      if (response.stay === 'past') return ended(state, { kind: 'stay-past' }, response.fields)
      // Không nêu được ô nào: lỗi của chính website, không phải của khách.
      if (Object.keys(response.fields).length === 0) {
        return backToReview(state, { kind: 'unavailable' })
      }
      return {
        ...state,
        phase: 'editing',
        errors: response.fields,
        consent: false,
        sent: undefined,
        unresolved: undefined,
        notice: undefined,
      }
    case 'pending':
    case 'unknown':
    case 'exhausted':
      return unresolved(state, response.status)
    // Lần đặt này đã thành công: lượt kiểm trạng thái sẽ đọc kết quả.
    case 'previous-booked':
      return unresolved(state, 'unknown')
    case 'new-quote':
      return ended(state, { kind: 'new-quote', reason: response.reason })
    case 'challenge': {
      // Lần này không tới PMS: giữ nguyên điều đang biết về lần đặt, khách xác minh lại rồi tự gửi.
      const notice: Notice = { kind: 'challenge', reason: response.reason }
      if (earlier) return unresolved(state, earlier, notice)
      return response.mayHaveBooked
        ? unresolved(state, 'unknown', notice)
        : backToReview(state, notice)
    }
    case 'superseded':
    case 'none':
      return earlier ? unresolved(state, 'lost') : backToReview(state, { kind: 'superseded' })
    case 'limited':
    case 'closed':
    case 'unavailable': {
      const notice: Notice =
        response.status === 'limited' ? limitedNotice(response) : { kind: response.status }
      return earlier ? unresolved(state, earlier, notice) : backToReview(state, notice)
    }
  }
}

function statusAnswered(state: FlowState, response: StatusResponse, locale?: Locale): FlowState {
  if (state.phase !== 'checking') return state
  const earlier = state.unresolved
  switch (response.status) {
    case 'booked':
      return done(state, response.result, locale)
    case 'refused':
      return ended(state, { kind: 'refused', refusal: response.refusal })
    case 'not-booked':
      return ended(state, { kind: 'new-quote', reason: 'not-booked' })
    case 'pending':
    case 'unknown':
    case 'retryable':
    case 'exhausted': {
      // Lần đặt khác (tab khác đã thay): nội dung đang giữ không thuộc lần này.
      const sent =
        state.sent?.attemptId === response.attemptId
          ? state.sent
          : { attemptId: response.attemptId }
      return unresolved({ ...state, sent }, response.status)
    }
    case 'superseded':
    case 'none':
      return earlier
        ? unresolved(state, 'lost')
        : { ...state, phase: 'editing', sent: undefined, notice: { kind: 'no-booking' } }
    case 'limited':
    case 'invalid':
    case 'unavailable': {
      const notice: Notice =
        response.status === 'limited' ? limitedNotice(response) : { kind: 'unavailable' }
      return earlier ? unresolved(state, earlier, notice) : { ...state, phase: 'editing', notice }
    }
  }
}

function resumesReview(
  { phase, sent, notice, guest }: FlowState,
  previous: BookingHandoff | undefined,
  next: BookingHandoff,
): boolean {
  if (phase !== 'editing' || sent !== undefined || !previous) return false
  if (notice?.kind !== 'refused' && notice?.kind !== 'new-quote') return false
  return (
    sameStay(previous.stay, next.stay) &&
    sameSelection(previous.rooms, next.rooms) &&
    checkGuest(guest).ok
  )
}

export function flowReducer(state: FlowState, event: FlowEvent): FlowState {
  switch (event.type) {
    case 'locale/entered': {
      if (state.locale === event.locale) return state
      if (state.locale === undefined) return { ...state, locale: event.locale }
      // D5: đổi ngôn ngữ giữ thông tin khách, báo giá phải lấy lại.
      return {
        ...state,
        locale: event.locale,
        quote: undefined,
        replaced: undefined,
        facts: languageNeutral(state.facts),
        // Kết quả đang có phải đọc lại, kể cả khi khách đổi qua đổi lại trước khi có trả lời.
        resultLocale: undefined,
        consent: false,
        phase: state.phase === 'review' ? 'editing' : state.phase,
        notice: undefined,
      }
    }
    case 'quote/received': {
      const base = state.phase === 'done' ? { ...INITIAL_FLOW } : state
      const replaced = base.quote ?? base.replaced
      return {
        ...base,
        locale: event.locale,
        quote: event.quote,
        replaced,
        last: { stay: event.quote.stay, rooms: event.quote.rooms },
        facts: { ...base.facts, ...event.facts },
        consent: false,
        notice: undefined,
        // Báo giá mới cho đúng kỳ nghỉ vừa bị từ chối: về bước xem lại để so và đồng ý lại (S8), không tự gửi.
        phase: resumesReview(base, replaced, event.quote) ? 'review' : base.phase,
      }
    }
    case 'quote/dropped':
      if (!state.quote && !state.last) return state
      return {
        ...state,
        quote: undefined,
        replaced: undefined,
        last: undefined,
        consent: false,
        phase: state.phase === 'review' ? 'editing' : state.phase,
      }
    case 'guest/changed': {
      if (formLocked(state)) return state
      const { field, value } = event
      return {
        ...state,
        guest: { ...state.guest, [field]: value },
        // Chỉ kiểm lại ô đang báo lỗi: lỗi mất khi giá trị hợp lệ, ô chưa kiểm không bị báo giữa lúc gõ.
        errors: state.errors[field] ? recheck(state.errors, field, value) : state.errors,
        phase: state.phase === 'review' ? 'editing' : state.phase,
      }
    }
    case 'guest/blurred': {
      const { field } = event
      const value = state.guest[field]
      // Rời ô chỉ thêm lỗi; lỗi PMS trả về còn đó tới khi khách sửa ô.
      if (formLocked(state) || !guestFieldError(field, value)) return state
      const errors = recheck(state.errors, field, value)
      return errors[field] === state.errors[field] ? state : { ...state, errors }
    }
    case 'guest/continued': {
      if (state.phase !== 'editing') return state
      const checked = checkGuest(state.guest)
      if (!checked.ok) return { ...state, errors: checked.errors }
      return state.quote
        ? { ...state, phase: 'review', errors: {}, consent: false, notice: undefined }
        : { ...state, errors: {} }
    }
    case 'review/left':
      return state.phase === 'review' ? { ...state, phase: 'editing' } : state
    case 'consent/changed':
      return formLocked(state) ? state : { ...state, consent: event.accepted }
    case 'previous/acknowledged':
      return state.notice?.kind === 'previous-booked'
        ? { ...state, acknowledged: true, notice: undefined }
        : state
    case 'submit/started': {
      if (!canSubmit(state)) return state
      if (state.phase !== 'review') return { ...state, phase: 'submitting', notice: undefined }
      const checked = checkGuest(state.guest)
      if (!checked.ok) return state
      return {
        ...state,
        phase: 'submitting',
        sent: { guest: checked.guest, quote: state.quote, locale: state.locale },
        notice: undefined,
      }
    }
    case 'attempt/answered':
      return attemptAnswered(state, event.response)
    case 'submit/answered':
      return submitAnswered(state, event.response, event.locale)
    case 'status/started':
      return canCheck(state) ? { ...state, phase: 'checking', notice: undefined } : state
    case 'status/answered':
      return statusAnswered(state, event.response, event.locale)
    case 'result/requested':
      // Sang thẳng "đang kiểm tra" để trang không kịp coi mình là bước nhập còn thiếu.
      return state.notice?.kind === 'previous-booked'
        ? { ...state, phase: 'checking', consent: false, sent: undefined, notice: undefined }
        : state
    case 'result/refreshed':
      // Kỳ nghỉ nhớ từ lúc gửi không đi cùng dữ liệu mới đọc.
      return state.phase === 'done'
        ? { ...state, result: event.result, resultLocale: event.locale, booked: undefined }
        : state
    case 'result/enriched':
      return state.phase === 'done'
        ? { ...state, result: event.result, resultLocale: event.locale }
        : state
    case 'flow/reset':
      return state.phase === 'submitting' ||
        state.phase === 'checking' ||
        state.phase === 'unresolved'
        ? state
        : { ...INITIAL_FLOW, locale: state.locale }
  }
}
