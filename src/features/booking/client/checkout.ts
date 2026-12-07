// Trình duyệt chạy luồng đặt phòng qua ba cửa của website (FE-07/02 mục 9). Không tự gửi lại lần đặt: chỉ tự HỎI
// trạng thái vài lần khi kết quả chưa rõ. Không giữ gì ngoài bộ nhớ của trang.

import type { WatchTick } from '@/features/payment/client/deposit-watch'
import type {
  AttemptResponse,
  BookingResultView,
  Locale,
  StatusResponse,
  SubmitResponse,
} from '../checkout-model'
import { canCheck, canSubmit, type FlowState } from '../flow/reducer'
import type { FlowStore } from '../flow/store'

/** Dài hơn hạn 20 giây của lời gọi gửi đặt phòng tới PMS. */
export const SUBMIT_TIMEOUT_MS = 30_000
export const CHECK_TIMEOUT_MS = 20_000
export const AUTO_CHECKS = 5
export const AUTO_CHECK_DELAY_MS = 2_000
const LOCK_NAME = 'hotel-booking-attempt'

export type CheckoutDeps = {
  store: FlowStore
  fetcher?: typeof fetch
  sleep?: (milliseconds: number) => Promise<void>
  /** Chạy lần lượt giữa các tab: mở lần đặt và gửi không đan vào nhau. */
  exclusive?: (task: () => Promise<void>) => Promise<void>
}

async function browserLock(task: () => Promise<void>): Promise<void> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks
  if (!locks) return task()
  await locks.request(LOCK_NAME, task)
}

type Shapes<S extends string> = Record<S, (value: Record<string, unknown>) => boolean>

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null
const bare = () => true
const withAttempt = (value: Record<string, unknown>) => typeof value.attemptId === 'string'
const withResult = (value: Record<string, unknown>) => isObject(value.result)
const withRefusal = (value: Record<string, unknown>) => isObject(value.refusal)
const withWait = (value: Record<string, unknown>) => typeof value.retryAfterSeconds === 'number'
const withReason = (value: Record<string, unknown>) => typeof value.reason === 'string'

const ATTEMPT: Shapes<AttemptResponse['status']> = {
  ready: withAttempt,
  'new-quote': withReason,
  'previous-booked': bare,
  pending: bare,
  invalid: bare,
  limited: withWait,
  unavailable: bare,
}
const SUBMIT: Shapes<SubmitResponse['status']> = {
  booked: withResult,
  refused: withRefusal,
  invalid: (value) => isObject(value.fields),
  pending: bare,
  unknown: bare,
  exhausted: bare,
  superseded: bare,
  none: bare,
  'previous-booked': bare,
  'new-quote': withReason,
  closed: bare,
  challenge: withReason,
  limited: withWait,
  unavailable: bare,
}
const STATUS: Shapes<StatusResponse['status']> = {
  booked: withResult,
  refused: withRefusal,
  pending: withAttempt,
  unknown: withAttempt,
  retryable: withAttempt,
  exhausted: withAttempt,
  'not-booked': bare,
  superseded: bare,
  none: bare,
  invalid: bare,
  limited: withWait,
  unavailable: bare,
}

/**
 * Kết quả đang hiện là đặt phòng đã xác nhận, cọc đang chờ (chờ cọc hoặc gia hạn) và vừa đọc từ trạng thái HIỆN TẠI
 * (có số còn thiếu; phản hồi lúc gửi thì không). Chỉ khi đó trang kết quả tự kiểm tra cọc (PMS-SEPAY D8).
 */
export function awaitingDeposit(result: BookingResultView | undefined): boolean {
  if (result?.kind !== 'confirmed') return false
  const { deposit } = result
  return (
    deposit.state === 'required' &&
    (deposit.status === 'AWAITING_DEPOSIT' || deposit.status === 'GRACE') &&
    deposit.outstanding !== undefined
  )
}

/** Phiên xem của việc tự kiểm tra cọc trên trang kết quả: theo mã đặt phòng; vắng khi không tự kiểm tra. */
export function depositWatchKey({ phase, result }: FlowState): string | undefined {
  return phase === 'done' && awaitingDeposit(result) ? `result:${result?.reference}` : undefined
}

/** Kết quả không còn mã QR: không đọc được trạng thái mới thì không giữ mã cũ (PMS-WEB-03 M5B mục 6). */
function withoutQr(result: BookingResultView): BookingResultView {
  if (result.kind !== 'confirmed' || result.deposit.state !== 'required') return result
  if (result.deposit.qrPayload === undefined) return result
  const deposit = { ...result.deposit }
  delete deposit.qrPayload
  return { ...result, deposit }
}

export function createCheckout({
  store,
  fetcher = (input, init) => fetch(input, init),
  sleep = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)),
  exclusive = browserLock,
}: CheckoutDeps) {
  /** `undefined`: không nhận được câu trả lời đúng dạng của website (mất mạng, quá hạn, proxy lỗi). */
  async function post<R extends { status: string }>(
    path: string,
    body: object,
    shapes: Shapes<R['status']>,
    timeout: number,
  ): Promise<R | undefined> {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeout)
    try {
      const response = await fetcher(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        cache: 'no-store',
        credentials: 'same-origin',
        signal: controller.signal,
      })
      const value: unknown = await response.json()
      if (!isObject(value) || typeof value.status !== 'string') return undefined
      const status = value.status as R['status']
      return Object.hasOwn(shapes, status) && shapes[status](value) ? (value as R) : undefined
    } catch {
      return undefined
    } finally {
      clearTimeout(timer)
    }
  }

  async function check(locale: Locale): Promise<void> {
    if (!canCheck(store.get())) return
    store.dispatch({ type: 'status/started' })
    await ask(locale)
  }

  async function ask(locale: Locale): Promise<void> {
    const attemptId = store.get().sent?.attemptId
    const response = await post<StatusResponse>(
      '/api/booking/status',
      { locale, ...(attemptId ? { attemptId } : {}) },
      STATUS,
      CHECK_TIMEOUT_MS,
    )
    store.dispatch({
      type: 'status/answered',
      response: response ?? { status: 'unavailable' },
      locale,
    })
  }

  const refreshing = new Map<Locale, Promise<WatchTick | void>>()

  /**
   * Đã có kết quả, khách đổi ngôn ngữ hoặc bấm kiểm tra: đọc lại trạng thái hiện tại, một lượt cho mỗi ngôn ngữ đang
   * chờ. Không đọc được, hoặc cookie nay thuộc đặt phòng khác, thì "chưa xác minh"; không giữ bản cũ.
   */
  function refresh(locale: Locale): Promise<WatchTick | void> {
    let task = refreshing.get(locale)
    if (!task) {
      task = readAgain(locale).finally(() => refreshing.delete(locale))
      refreshing.set(locale, task)
    }
    return task
  }

  async function readAgain(locale: Locale): Promise<WatchTick | void> {
    const { phase, result: shown } = store.get()
    if (phase !== 'done' || !shown) return
    const response = await post<StatusResponse>(
      '/api/booking/status',
      { locale },
      STATUS,
      CHECK_TIMEOUT_MS,
    )
    const { reference } = shown
    const read = response?.status === 'booked' ? response.result : undefined
    const same = !reference || !read?.reference || read.reference === reference
    const result =
      read && same && read.kind !== 'unverified'
        ? read
        : { kind: 'unverified' as const, reference: reference ?? read?.reference }
    store.dispatch({ type: 'result/refreshed', result, locale })
    // Lần bấm kiểm tra gặp giới hạn: báo cho bộ tự kiểm tra để thời gian chờ Retry-After dùng chung (PERF-1C).
    if (response?.status === 'limited') return { kind: 'limited', retryAfterSeconds: response.retryAfterSeconds }
  }

  /**
   * PMS-WEB-03: phản hồi gửi đặt phòng không bao giờ có mã QR (nó có thể bị phát lại từ kho chống trùng). Đặt phòng đã
   * xác nhận và đang chờ cọc thì hỏi trạng thái hiện tại MỘT lần để lấy mã. Không lặp, không tự hỏi lại. Không đọc
   * được, hoặc không phải đúng đặt phòng đang hiện: giữ nguyên kết quả đã có (hướng dẫn chuyển khoản bằng chữ, không mã).
   */
  async function addQr(locale: Locale): Promise<void> {
    const { phase, result: shown } = store.get()
    if (phase !== 'done' || shown?.kind !== 'confirmed') return
    if (shown.deposit.state !== 'required' || shown.deposit.status === 'CANCEL_PENDING') return
    const response = await post<StatusResponse>(
      '/api/booking/status',
      { locale },
      STATUS,
      CHECK_TIMEOUT_MS,
    )
    const read = response?.status === 'booked' ? response.result : undefined
    const now = store.get()
    // Trong lúc chờ khách đã đổi ngôn ngữ hoặc kết quả đã thay: bản đọc này không còn thuộc màn đang hiện.
    if (now.phase !== 'done' || now.result !== shown) return
    if (read?.kind !== 'confirmed' || read.reference !== shown.reference) return
    store.dispatch({ type: 'result/enriched', result: read, locale })
  }

  /**
   * Một lần TỰ kiểm tra cọc (PMS-SEPAY D8, M6). Chỉ đọc, không gia hạn cookie, không đối soát lần đặt chưa rõ. Cùng
   * đặt phòng và vẫn đọc được: thay kết quả tại chỗ (giữ kỳ nghỉ đã nhớ). Không đọc được, bị giới hạn hoặc cookie nay
   * thuộc đặt phòng khác: giữ đặt phòng và thông tin cọc đang hiện nhưng bỏ mã QR, rồi dừng; không kết luận gì về tiền.
   */
  async function poll(locale: Locale): Promise<WatchTick> {
    const { phase, result: shown, resultLocale } = store.get()
    if (phase !== 'done' || !shown || !awaitingDeposit(shown)) return { kind: 'settled' }
    // Đang đọc lại vì khách bấm hoặc đổi ngôn ngữ: lần đó quyết định.
    if (resultLocale !== locale || refreshing.size > 0) return { kind: 'skipped' }
    const response = await post<StatusResponse>(
      '/api/booking/status',
      { locale, watch: true },
      STATUS,
      CHECK_TIMEOUT_MS,
    )
    const now = store.get()
    // Đã gửi (tính lượt) nhưng kết quả đang hiện đã được một lần đọc khác thay: lần đó quyết định.
    if (now.phase !== 'done' || now.result !== shown || now.resultLocale !== locale) {
      return { kind: 'continue' }
    }
    const read = response?.status === 'booked' ? response.result : undefined
    if (read && read.kind !== 'unverified' && read.reference === shown.reference) {
      store.dispatch({ type: 'result/enriched', result: read, locale })
      return awaitingDeposit(read) ? { kind: 'continue' } : { kind: 'settled' }
    }
    store.dispatch({ type: 'result/enriched', result: withoutQr(shown), locale })
    return response?.status === 'limited'
      ? { kind: 'limited', retryAfterSeconds: response.retryAfterSeconds }
      : { kind: 'failed' }
  }

  /** Kết quả chưa rõ: hỏi lại tối đa 5 lần, cách 2 giây; sau đó khách tự bấm kiểm tra. */
  async function followUp(locale: Locale): Promise<void> {
    for (let count = 0; count < AUTO_CHECKS; count += 1) {
      const { phase, unresolved, notice } = store.get()
      if (phase !== 'unresolved' || notice?.kind === 'limited') return
      if (unresolved !== 'pending' && unresolved !== 'unknown') return
      await sleep(AUTO_CHECK_DELAY_MS)
      await check(locale)
    }
  }

  async function send(locale: Locale, turnstileToken?: string): Promise<void> {
    const { sent, acknowledged } = store.get()
    if (!sent?.attemptId) {
      const token = sent?.quote?.quote.token
      const response = token
        ? await post<AttemptResponse>(
            '/api/booking/attempt',
            { token, ...(acknowledged ? { acknowledge: true } : {}) },
            ATTEMPT,
            CHECK_TIMEOUT_MS,
          )
        : undefined
      store.dispatch({ type: 'attempt/answered', response: response ?? { status: 'unavailable' } })
    }
    const { phase, sent: ready } = store.get()
    if (phase !== 'submitting' || !ready?.attemptId || !ready.guest) return
    const response = await post<SubmitResponse>(
      '/api/booking/submit',
      {
        attemptId: ready.attemptId,
        locale,
        guest: ready.guest,
        consent: true,
        ...(turnstileToken === undefined ? {} : { turnstileToken }),
      },
      SUBMIT,
      SUBMIT_TIMEOUT_MS,
    )
    // Không nhận được câu trả lời: không biết website đã gửi tới PMS hay chưa.
    store.dispatch({ type: 'submit/answered', response: response ?? { status: 'unknown' }, locale })
  }

  /** Lượt gửi dừng giữa chừng vì lỗi ngoài dự kiến: không để trang kẹt ở "đang gửi". */
  function release(): void {
    const { phase, sent } = store.get()
    if (phase !== 'submitting') return
    if (sent?.attemptId) {
      store.dispatch({ type: 'submit/answered', response: { status: 'unknown' } })
    } else {
      store.dispatch({ type: 'attempt/answered', response: { status: 'unavailable' } })
    }
  }

  /**
   * Một thao tác bấm của khách. Bấm lặp trong lúc đang gửi không làm gì. `turnstileToken`: token vừa xác minh của
   * chính lần bấm này (dùng một lần, không giữ lại).
   */
  async function submit(locale: Locale, turnstileToken?: string): Promise<void> {
    if (!canSubmit(store.get())) return
    store.dispatch({ type: 'submit/started' })
    try {
      await exclusive(() => send(locale, turnstileToken))
    } catch {
      // `release` quyết định trạng thái.
    } finally {
      release()
    }
    await followUp(locale)
    await addQr(locale)
  }

  /**
   * Mở lại trang (tải lại, vào trang kết quả): hỏi lần đặt đang giữ trong cookie, rồi hỏi tiếp nếu chưa rõ. Lượt
   * hỏi đầu chờ khóa, để không chen vào giữa lúc tab khác đang mở lần đặt và gửi.
   */
  async function resume(locale: Locale): Promise<void> {
    try {
      await exclusive(() => check(locale))
    } catch {
      await check(locale)
    }
    await followUp(locale)
  }

  /** Sau thông báo "vừa đặt phòng": khách muốn xem đặt phòng đó. */
  async function showBooked(locale: Locale): Promise<void> {
    if (store.get().notice?.kind !== 'previous-booked') return
    store.dispatch({ type: 'result/requested' })
    await ask(locale)
    await followUp(locale)
  }

  /** `check`: một lần hỏi theo thao tác của khách. */
  return { submit, check, resume, refresh, showBooked, poll }
}

export type Checkout = ReturnType<typeof createCheckout>
