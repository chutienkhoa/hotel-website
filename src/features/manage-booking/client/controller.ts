// Bộ điều khiển giao diện quản lý đặt phòng (FE-08 M2, M3; ADR 035). Tệp thuần, kiểm được không cần React.
//
// - Mỗi thao tác của khách là một lời gọi; không tự gọi lại thao tác ghi. Đọc lại chi tiết sau lệnh hủy là lời gọi đọc.
// - Dữ liệu đặt phòng, mã và email chỉ ở bộ nhớ trang: rời trang, hết phiên hoặc đóng phiên thì bỏ.
// - Trạng thái hủy chưa rõ gắn với đúng phiên đang xem (`viewId`): phiên khác không thừa hưởng, không gửi lại được.

import { deadlineIn, secondsUntil, type Deadline } from '@/features/booking/client/countdown'
import type { WatchTick } from '@/features/payment/client/deposit-watch'
import { checkLookup, normalizeReference } from '../input'
import type {
  CancelRefusal,
  DetailResponse,
  Locale,
  LookupErrors,
  LookupField,
  LookupRequestBody,
  ManageBookingView,
} from '../model'
import { cancelBooking, closeSession, readBooking, requestLink } from './api'
import { discardLinkToken, hasLinkToken, openLink, subscribeLinkToken } from './link-token'

export type LookupProblem =
  { kind: 'limited'; deadline: Deadline } | { kind: 'unavailable' } | { kind: 'unknown' }

export type LookupState = {
  draft: LookupRequestBody
  errors: LookupErrors
  phase: 'form' | 'sending' | 'sent'
  problem?: LookupProblem
}

export type LinkState =
  | { phase: 'idle' | 'opening' | 'opened' | 'invalid' | 'unknown' | 'unavailable' }
  | { phase: 'limited'; deadline: Deadline }

export type SessionPhase =
  'idle' | 'loading' | 'ready' | 'none' | 'expired' | 'closed' | 'limited' | 'unavailable'

export type SessionState = {
  phase: SessionPhase
  /** Phiên đang xem; lệnh hủy phải gửi đúng mã này. */
  viewId?: string
  /** Mã đặt phòng đã hiển thị: giữ khi đọc lại thất bại để báo đúng đặt phòng. Mất khi hết phiên. */
  reference?: string
  booking?: ManageBookingView
  /** Hạn đếm lại sau khi bị giới hạn. */
  wait?: Deadline
  refreshing: boolean
  /** Lần đọc này thấy trình duyệt đã đổi sang đặt phòng khác. */
  switched: boolean
  closing: boolean
  closeFailed: boolean
}

export type CancelResult =
  | { kind: 'cancelled' }
  | { kind: 'refused'; reason: CancelRefusal }
  | { kind: 'superseded' }
  | { kind: 'limited'; deadline: Deadline }
  | { kind: 'unavailable' }

export type CancelState = {
  sending: boolean
  /** Đã gửi yêu cầu hủy mà chưa biết kết quả cuối: PMS đang xử lý, hoặc không biết. */
  open?: 'pending' | 'unknown'
  result?: CancelResult
}

export type ManageState = {
  lookup: LookupState
  link: LinkState
  session: SessionState
  cancel: CancelState
  /** Trang tra cứu thấy trình duyệt còn phiên đang mở. */
  openSession: boolean
}

const NEW_LOOKUP: LookupState = {
  draft: { reference: '', email: '' },
  errors: {},
  phase: 'form',
}
const NEW_SESSION: SessionState = {
  phase: 'idle',
  refreshing: false,
  switched: false,
  closing: false,
  closeFailed: false,
}
const NEW_CANCEL: CancelState = { sending: false }

export const INITIAL_MANAGE: ManageState = {
  lookup: NEW_LOOKUP,
  link: { phase: 'idle' },
  session: NEW_SESSION,
  cancel: NEW_CANCEL,
  openSession: false,
}

export type ManageApi = {
  requestLink: typeof requestLink
  readBooking: typeof readBooking
  cancelBooking: typeof cancelBooking
  closeSession: typeof closeSession
  openLink: typeof openLink
}

const API: ManageApi = { requestLink, readBooking, cancelBooking, closeSession, openLink }

export type ManagePage = 'lookup' | 'booking'

/** Đặt phòng đã xác nhận và cọc đang thu (chờ cọc hoặc gia hạn; không gồm chờ hủy). */
export function awaitingDeposit(booking: ManageBookingView | undefined): boolean {
  const state = booking?.deposit?.state
  return booking?.status === 'CONFIRMED' && (state === 'awaiting' || state === 'grace')
}

/**
 * Phiên xem của việc tự kiểm tra cọc (PMS-SEPAY D8, M6): theo `viewId`; vắng khi không tự kiểm tra. Không tự kiểm tra
 * khi đang gửi hoặc còn lệnh hủy chưa rõ, hay đang đóng phiên.
 */
export function depositWatchKey({
  session,
  cancel,
}: Pick<ManageState, 'session' | 'cancel'>): string | undefined {
  if (session.phase !== 'ready' || session.viewId === undefined) return undefined
  if (cancel.sending || cancel.open || cancel.result?.kind === 'cancelled' || session.closing) {
    return undefined
  }
  return awaitingDeposit(session.booking) ? `manage:${session.viewId}` : undefined
}

/** Không đọc được trạng thái mới: không giữ mã QR cũ (PMS-WEB-03 M5B mục 6); phần còn lại giữ nguyên. */
function withoutQr(booking: ManageBookingView): ManageBookingView {
  const { deposit } = booking
  if (deposit?.state !== 'awaiting' && deposit?.state !== 'grace') return booking
  if (deposit.transfer?.qrPayload === undefined) return booking
  const transfer = { ...deposit.transfer }
  delete transfer.qrPayload
  return { ...booking, deposit: { ...deposit, transfer } }
}

export function createManageController({
  api = API,
  writable = () => true,
}: { api?: ManageApi; writable?: () => boolean } = {}) {
  let state = INITIAL_MANAGE
  const listeners = new Set<() => void>()
  /** Mỗi lần đọc, hủy, đóng hoặc đổi phiên tăng số này: câu trả lời cũ đến muộn bị bỏ. */
  let reads = 0
  /** Đổi mỗi khi phiên xem kết thúc hoặc được thay: lệnh hủy của phiên cũ không ghi vào phiên mới. */
  let epoch = 0
  let expiry: { deadline: Deadline; timer: ReturnType<typeof setTimeout> } | undefined
  const mounted: Record<ManagePage, number> = { lookup: 0, booking: 0 }
  /** Ngôn ngữ của trang đang mở: lần đọc sau lệnh hủy định dạng theo đúng ngôn ngữ đó. */
  let language: Locale = 'vi'
  /** Khách rời trang chi tiết trong lúc lệnh hủy đang chạy: bỏ dữ liệu ngay khi lệnh có câu trả lời. */
  let leftWhileSending = false

  function set(next: Partial<ManageState>): void {
    if (!writable()) return
    state = { ...state, ...next }
    for (const listener of listeners) listener()
  }
  const setLookup = (next: Partial<LookupState>) => set({ lookup: { ...state.lookup, ...next } })
  const setSession = (next: Partial<SessionState>) =>
    set({ session: { ...state.session, ...next } })

  function stopExpiry(): void {
    if (expiry) clearTimeout(expiry.timer)
    expiry = undefined
  }

  function watchExpiry(seconds: number): void {
    stopExpiry()
    const deadline = deadlineIn(seconds)
    expiry = { deadline, timer: setTimeout(checkExpiry, seconds * 1000) }
  }

  /** Phiên xem kết thúc: bỏ mọi dữ liệu đặt phòng. `keep`: thông báo hủy thành công vừa được PMS xác nhận. */
  function end(phase: 'none' | 'expired' | 'closed', keep?: CancelResult): void {
    stopExpiry()
    reads += 1
    epoch += 1
    set({
      session: { ...NEW_SESSION, phase },
      cancel: keep?.kind === 'cancelled' ? { sending: false, result: keep } : NEW_CANCEL,
      openSession: false,
    })
  }

  /** Hết 20 phút thì bỏ dữ liệu đang hiện, không gọi mạng. Đang gửi lệnh hủy thì chờ câu trả lời. */
  function checkExpiry(): void {
    if (!expiry || state.cancel.sending) return
    const left = secondsUntil(expiry.deadline)
    if (left > 0) {
      clearTimeout(expiry.timer)
      expiry.timer = setTimeout(checkExpiry, left * 1000)
      return
    }
    end('expired')
  }

  function applyDetail(response: DetailResponse, afterCancel: boolean): void {
    const kept = afterCancel ? state.cancel.result : undefined
    if (response.status === 'none' || response.status === 'expired') {
      end(response.status, kept)
      return
    }
    if (response.status !== 'ok') {
      // Không đọc được: không hiện dữ liệu cũ như dữ liệu hiện tại (BR8-08). Giữ mã phiên và mã đặt phòng.
      setSession({
        phase: response.status,
        booking: undefined,
        wait: response.status === 'limited' ? deadlineIn(response.retryAfterSeconds) : undefined,
        refreshing: false,
      })
      return
    }
    const { viewId, booking, expiresInSeconds } = response
    const switched = state.session.viewId !== undefined && state.session.viewId !== viewId
    if (switched) epoch += 1
    const before = switched ? NEW_CANCEL : state.cancel
    let cancel: CancelState = before
    if (booking.status !== 'CONFIRMED') {
      // PMS đã cho biết trạng thái cuối: không còn gì "chưa rõ", không còn gì để gửi lại.
      cancel = {
        sending: before.sending,
        ...(before.result?.kind === 'cancelled' ? { result: before.result } : {}),
      }
    } else if (response.cancelUnresolved && !before.open) {
      cancel = { ...before, open: 'unknown' }
    }
    watchExpiry(expiresInSeconds)
    set({
      session: {
        ...state.session,
        phase: 'ready',
        viewId,
        reference: booking.reference,
        booking,
        wait: undefined,
        refreshing: false,
        switched,
      },
      cancel,
    })
    if (expiresInSeconds <= 0) checkExpiry()
  }

  async function read(locale: Locale, afterCancel: boolean): Promise<WatchTick | void> {
    const ticket = ++reads
    if (state.session.booking) setSession({ refreshing: true, closeFailed: false })
    else setSession({ phase: 'loading', wait: undefined, closeFailed: false })
    const response = await api.readBooking({ locale })
    if (ticket !== reads) return
    applyDetail(response, afterCancel)
    // Lần bấm kiểm tra gặp giới hạn: báo cho bộ tự kiểm tra để thời gian chờ Retry-After dùng chung (PERF-1C).
    if (response.status === 'limited') return { kind: 'limited', retryAfterSeconds: response.retryAfterSeconds }
  }

  /**
   * Một lần TỰ kiểm tra cọc (PMS-SEPAY D8, M6): cùng lời đọc chi tiết (không ghi lại cookie, nên phiên không được gia
   * hạn), nhưng không hiện trạng thái "đang cập nhật". Đọc được: áp dụng như mọi lần đọc (kể cả hết phiên, đổi phiên).
   * Không đọc được hoặc bị giới hạn: giữ đặt phòng đang hiện, bỏ mã QR, dừng tự kiểm tra; không kết luận gì về tiền.
   */
  async function poll(locale: Locale): Promise<WatchTick> {
    const { session, cancel } = state
    if (session.phase !== 'ready' || !awaitingDeposit(session.booking)) return { kind: 'settled' }
    // Khách đang thao tác (đọc lại, hủy, đóng phiên) hoặc vừa đổi ngôn ngữ: lần đó quyết định.
    if (session.refreshing || cancel.sending || cancel.open || session.closing) {
      return { kind: 'skipped' }
    }
    if (language !== locale) return { kind: 'skipped' }
    const ticket = ++reads
    const viewId = session.viewId
    // PERF-1C: chỉ cần trạng thái; máy chủ bỏ danh mục loại phòng nên phần phòng đang hiện được giữ nguyên.
    const reading = await api.readBooking({ locale, watch: true })
    const response: DetailResponse =
      reading.status === 'ok' && session.booking?.reference === reading.booking.reference
        ? { ...reading, booking: { ...reading.booking, rooms: session.booking.rooms } }
        : reading
    // Đã gửi (tính lượt) nhưng một lần đọc hay thao tác mới hơn đã thay: lần đó quyết định.
    if (ticket !== reads) return { kind: 'continue' }
    if (response.status === 'ok' || response.status === 'none' || response.status === 'expired') {
      applyDetail(response, false)
      return state.session.viewId === viewId && awaitingDeposit(state.session.booking)
        ? { kind: 'continue' }
        : { kind: 'settled' }
    }
    const shown = state.session.booking
    if (shown) setSession({ booking: withoutQr(shown) })
    return response.status === 'limited'
      ? { kind: 'limited', retryAfterSeconds: response.retryAfterSeconds }
      : { kind: 'failed' }
  }

  /** Trang chi tiết đã đóng: dữ liệu đặt phòng không ở lại bộ nhớ; giữ phiên đang xem và lần hủy chưa rõ. */
  function leaveBooking(): void {
    leftWhileSending = false
    stopExpiry()
    reads += 1
    const { viewId, reference } = state.session
    const { open } = state.cancel
    set({
      session: { ...NEW_SESSION, viewId, reference },
      cancel: open ? { sending: false, open } : NEW_CANCEL,
    })
  }

  /** Đọc chi tiết mới (mở trang, đổi ngôn ngữ, "Cập nhật", thử lại). */
  async function load(locale: Locale): Promise<WatchTick | void> {
    language = locale
    if (state.cancel.sending || state.session.closing) return
    const { wait } = state.session
    if (wait && secondsUntil(wait) > 0) return
    // Thông báo của lần hủy trước đã được xem; kết quả thành công thì giữ.
    const { result, open } = state.cancel
    if (result && result.kind !== 'cancelled') {
      if (result.kind === 'superseded') setSession({ viewId: undefined })
      set({ cancel: { sending: false, ...(open ? { open } : {}) } })
    }
    return read(locale, state.cancel.result?.kind === 'cancelled')
  }

  /** Một lời gọi hủy cho phiên đang xem, rồi đọc lại chi tiết. */
  async function send(locale: Locale): Promise<void> {
    const { viewId, closing } = state.session
    const { sending, result, open } = state.cancel
    if (sending || closing || !viewId || result?.kind === 'cancelled') return
    if (result?.kind === 'limited' && secondsUntil(result.deadline) > 0) return
    language = locale
    const at = epoch
    reads += 1
    set({ cancel: { sending: true, ...(open ? { open } : {}) } })
    setSession({ refreshing: false, switched: false, closeFailed: false })
    const response = await api.cancelBooking({ viewId, confirm: true })
    // Phiên đã được thay trong lúc chờ (khách mở liên kết khác): câu trả lời thuộc phiên cũ.
    if (at !== epoch) return
    const kept = open ? { open } : {}
    switch (response.status) {
      case 'none':
      case 'expired':
        set({ cancel: NEW_CANCEL })
        end(response.status)
        return
      case 'superseded':
        // Không còn là đặt phòng đang hiện: bỏ dữ liệu, khách bấm tải đặt phòng đang mở.
        set({
          cancel: { sending: false, result: { kind: 'superseded' } },
          session: { ...state.session, booking: undefined, reference: undefined },
        })
        return
      case 'limited':
        set({
          cancel: {
            sending: false,
            ...kept,
            result: { kind: 'limited', deadline: deadlineIn(response.retryAfterSeconds) },
          },
        })
        checkExpiry()
        return
      case 'unavailable':
        set({ cancel: { sending: false, ...kept, result: { kind: 'unavailable' } } })
        checkExpiry()
        return
      case 'cancelled':
        set({ cancel: { sending: false, result: { kind: 'cancelled' } } })
        break
      case 'refused':
        set({
          cancel: { sending: false, result: { kind: 'refused', reason: response.reason } },
        })
        break
      case 'pending':
      case 'unknown':
        set({ cancel: { sending: false, open: response.status } })
        break
    }
    await read(language, true)
  }

  return {
    get: (): ManageState => state,
    /** Chỉ dùng trong test: trang thật không có lối bỏ một lần hủy chưa rõ. */
    reset(): void {
      stopExpiry()
      reads += 1
      epoch += 1
      language = 'vi'
      set(INITIAL_MANAGE)
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    /**
     * Trang báo đang mở. Hàm trả về gọi khi trang đóng: nếu không có trang cùng loại mở lại ngay (đổi ngôn ngữ dựng
     * lại trang trong cùng một lượt) thì bỏ dữ liệu tạm của trang đó khỏi bộ nhớ.
     */
    mount(page: ManagePage): () => void {
      mounted[page] += 1
      if (page === 'booking') {
        leftWhileSending = false
        // Trang chi tiết đã mở: lần mở liên kết đã xong.
        if (state.link.phase === 'opened') set({ link: { phase: 'idle' } })
      }
      return () => {
        mounted[page] -= 1
        queueMicrotask(() => {
          if (mounted[page] > 0) return
          if (page === 'lookup') {
            const { link } = state
            set({
              lookup: NEW_LOOKUP,
              link: link.phase === 'opening' || link.phase === 'opened' ? link : { phase: 'idle' },
              openSession: false,
            })
            return
          }
          // Lệnh hủy đang chạy thì giữ nguyên để trang mở lại biết và không gửi lần nữa.
          if (state.cancel.sending) leftWhileSending = true
          else leaveBooking()
        })
      }
    },

    setDraft(field: LookupField, value: string): void {
      if (state.lookup.phase === 'sending') return
      const errors = { ...state.lookup.errors }
      delete errors[field]
      setLookup({ draft: { ...state.lookup.draft, [field]: value }, errors })
    },
    /** Rời ô mã: hiện đúng dạng sẽ gửi (chữ hoa, không khoảng trắng). */
    tidyReference(): void {
      const { draft } = state.lookup
      const reference = normalizeReference(draft.reference)
      if (reference !== draft.reference) setLookup({ draft: { ...draft, reference } })
    },

    async submitLookup(): Promise<void> {
      const { phase, problem, draft } = state.lookup
      if (phase === 'sending') return
      if (problem?.kind === 'limited' && secondsUntil(problem.deadline) > 0) return
      const checked = checkLookup(draft)
      if (!checked.ok) {
        setLookup({ errors: checked.errors, problem: undefined })
        return
      }
      setLookup({
        draft: checked.value,
        errors: {},
        phase: 'sending',
        problem: undefined,
      })
      const response = await api.requestLink(checked.value)
      // Khách đã rời trang trong lúc chờ.
      if (state.lookup.phase !== 'sending') return
      switch (response.status) {
        case 'sent':
          setLookup({ phase: 'sent', draft: NEW_LOOKUP.draft })
          return
        case 'invalid':
          setLookup(
            Object.keys(response.fields).length > 0
              ? { phase: 'form', errors: response.fields }
              : { phase: 'form', problem: { kind: 'unavailable' } },
          )
          return
        case 'limited':
          setLookup({
            phase: 'form',
            problem: { kind: 'limited', deadline: deadlineIn(response.retryAfterSeconds) },
          })
          return
        default:
          setLookup({ phase: 'form', problem: { kind: response.status } })
      }
    },
    restartLookup(): void {
      set({ lookup: NEW_LOOKUP })
    },

    /** Trang tra cứu hỏi một lần xem còn phiên đang mở không; chỉ giữ câu trả lời có hay không. */
    async probeSession(locale: Locale): Promise<void> {
      const at = epoch
      const response = await api.readBooking({ locale })
      if (at === epoch && mounted.lookup > 0) set({ openSession: response.status === 'ok' })
    },

    /** Khách bấm xác nhận truy cập: lúc duy nhất liên kết được dùng. */
    async confirmLink(): Promise<void> {
      const { link } = state
      if (link.phase === 'opening') return
      if (link.phase === 'limited' && secondsUntil(link.deadline) > 0) return
      set({ link: { phase: 'opening' } })
      const result = await api.openLink()
      if (result.status === 'ok') {
        // Phiên mới: không mang gì của phiên trước, kể cả quyền gửi lại lệnh hủy.
        stopExpiry()
        reads += 1
        epoch += 1
        set({
          link: { phase: 'opened' },
          session: NEW_SESSION,
          cancel: NEW_CANCEL,
          lookup: NEW_LOOKUP,
        })
        return
      }
      if (result.status === 'limited') {
        set({ link: { phase: 'limited', deadline: deadlineIn(result.retryAfterSeconds) } })
        return
      }
      if (result.status === 'no-token') {
        set({ link: { phase: 'idle' } })
        return
      }
      // Trong lúc chờ khách đã mở một liên kết khác: quay lại màn sẵn sàng cho liên kết đó.
      if (result.status !== 'unavailable' && hasLinkToken()) {
        set({ link: { phase: 'idle' } })
        return
      }
      set({ link: { phase: result.status === 'link-invalid' ? 'invalid' : result.status } })
    },
    /** "Xin liên kết mới": bỏ liên kết đang giữ và về biểu mẫu tra cứu. */
    requestNewLink(): void {
      if (state.link.phase === 'opening') return
      discardLinkToken()
      set({ link: { phase: 'idle' }, lookup: NEW_LOOKUP })
    },

    load,
    poll,
    /** Trang hiện lại từ bộ nhớ của trình duyệt: không tin dữ liệu cũ, bỏ rồi đọc lại. */
    async restore(locale: Locale): Promise<void> {
      checkExpiry()
      if (state.cancel.sending || !state.session.booking) {
        await load(locale)
        return
      }
      setSession({ booking: undefined })
      await load(locale)
    },

    /** Khách đã xác nhận trong hộp thoại. Một lời gọi hủy; đang chạy thì lần bấm sau không làm gì. */
    async cancel(locale: Locale): Promise<void> {
      await send(locale)
      if (leftWhileSending && !state.cancel.sending && mounted.booking === 0) leaveBooking()
    },

    /** "Đóng phiên": chỉ báo đã đóng khi website xóa được cookie. */
    async close(): Promise<void> {
      if (state.session.closing || state.cancel.sending) return
      reads += 1
      setSession({ closing: true, closeFailed: false, refreshing: false })
      const response = await api.closeSession()
      if (response.status === 'closed') {
        discardLinkToken()
        end('closed')
        set({ lookup: NEW_LOOKUP, link: { phase: 'idle' } })
        return
      }
      setSession({
        closing: false,
        closeFailed: true,
        ...(state.session.phase === 'loading' ? { phase: 'unavailable' as const } : {}),
      })
    },

    checkExpiry,

    /** Liên kết mới được giữ thì bỏ thông báo của liên kết trước. Chỉ nối một lần cho bản dùng chung. */
    watchLinkToken(): () => void {
      return subscribeLinkToken(() => {
        if (hasLinkToken() && state.link.phase !== 'opening') set({ link: { phase: 'idle' } })
      })
    },
  }
}

export type ManageController = ReturnType<typeof createManageController>
