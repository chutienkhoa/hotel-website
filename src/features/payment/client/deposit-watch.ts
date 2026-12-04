// Tự kiểm tra trạng thái cọc có giới hạn (PMS-SEPAY D8, M6), dùng chung cho Kết quả đặt phòng và Quản lý đặt phòng.
//
// - Chỉ ĐỌC qua cửa sẵn có của từng màn (`/api/booking/status`, `/api/manage-booking/detail`); không bao giờ gửi lại
//   đặt phòng, lệnh hủy hay gọi SePay. PMS là nguồn sự thật; ở đây chỉ quyết định KHI NÀO hỏi.
// - Mỗi 15 giây cộng 0–2 giây ngẫu nhiên, đo từ lúc lần đọc trước xong (không chồng lần đọc). Tối đa 20 lần đọc,
//   tính cả lần đọc ban đầu đã đưa màn hình lên, trong tối đa 5 phút kể từ lần đọc đó.
// - Ngân sách theo PHIÊN XEM (mã đặt phòng của trang kết quả, `viewId` của Quản lý đặt phòng), giữ trong bộ nhớ của
//   trang: chuyển trang, đổi ngôn ngữ, ẩn/hiện, dựng lại không cấp lại. Tải lại toàn trang là phiên xem mới (vẫn chịu
//   giới hạn của server). Không có dữ liệu đặt phòng nào vào bộ nhớ lưu bền của trình duyệt.
// - Một khóa Web Locks cho cả hai màn trong cùng hồ sơ trình duyệt: chỉ màn đang hiện và giữ khóa được hỏi. Tab ẩn
//   nhả khóa và không hỏi bù khi hiện lại. Trình duyệt không có Web Locks thì không tự hỏi, chỉ còn nút kiểm tra.
// - Dừng khi hết điều kiện (đủ cọc, hủy, đổi đặt phòng, hết phiên), hết ngân sách, lỗi hoặc bị giới hạn; lỗi và giới
//   hạn dừng hẳn cho phiên xem đó.

export const WATCH_INTERVAL_MS = 15_000
export const WATCH_JITTER_MS = 2_000
/** Gồm cả lần đọc ban đầu. */
export const WATCH_MAX_READS = 20
export const WATCH_WINDOW_MS = 5 * 60_000
export const WATCH_LOCK = 'hotel-deposit-status'

/** Hạn thử lại sau `429`, cùng dạng với đồng hồ đếm ngược sẵn có (`features/booking/client/countdown`). */
export type RetryDeadline = { monotonic: number; wall: number }

/** Kết quả một lần tự đọc, do màn sở hữu dữ liệu quyết định. */
export type WatchTick =
  /** Vẫn đang chờ cọc: hỏi tiếp. */
  | { kind: 'continue' }
  /** Không còn đủ điều kiện (đủ cọc, hủy, đặt phòng khác, hết phiên): dừng, không cần báo. */
  | { kind: 'settled' }
  /** Không đọc được trạng thái hiện tại: dừng hẳn cho phiên xem này. */
  | { kind: 'failed' }
  | { kind: 'limited'; retryAfterSeconds: number }
  /** Không gửi gì (đang có lần đọc khác, hoặc màn vừa đổi): không tính lượt. */
  | { kind: 'skipped' }

export type StopReason =
  /** Hết 20 lượt hoặc 5 phút, hoặc khách đã tự kiểm tra sau khi dừng. */
  | 'ended'
  | 'failed'
  | 'limited'
  /** Trình duyệt không phối hợp được giữa các tab: không tự hỏi. */
  | 'unsupported'

export type WatchView =
  | { state: 'off' }
  /** Đang tự kiểm tra ở màn này. */
  | { state: 'checking' }
  /** Một tab hoặc cửa sổ khác đang tự kiểm tra; màn này chờ. */
  | { state: 'elsewhere' }
  | { state: 'stopped'; reason: StopReason; retry?: RetryDeadline }

export const WATCH_OFF: WatchView = { state: 'off' }

type Stopped = { reason: StopReason; retry?: RetryDeadline }

type Budget = {
  startedAt: number
  reads: number
  /** Mốc sớm nhất được đọc lần tới. */
  nextAt: number
  stopped?: Stopped
}

type LockRequest = (
  name: string,
  options: { ifAvailable?: boolean; signal?: AbortSignal },
  callback: (lock: unknown) => Promise<unknown> | unknown,
) => Promise<unknown>

export type WatchDeps = {
  /** `undefined`: không có Web Locks. Hàm, vì `navigator` chưa có lúc module được nạp phía server. */
  locks?: () => { request: LockRequest } | undefined
  now?: () => number
  /** Hạn thử lại sau số giây cho trước. */
  deadlineIn?: (seconds: number) => RetryDeadline
  random?: () => number
  setTimer?: (callback: () => void, milliseconds: number) => unknown
  clearTimer?: (handle: unknown) => void
  visible?: () => boolean
  onVisibility?: (listener: () => void) => () => void
}

type Session = {
  key: string
  read: () => Promise<WatchTick>
  budget: Budget
  /** Hủy lượt chờ khóa hoặc giấc ngủ hiện tại (ẩn tab, rời màn). */
  abort?: AbortController
  holding: boolean
  inflight?: Promise<WatchTick>
  ended: boolean
  unsubscribe: () => void
}

function browserLocks() {
  if (typeof navigator === 'undefined') return undefined
  const locks = (navigator as Navigator & { locks?: { request: LockRequest } }).locks
  return locks && typeof locks.request === 'function' ? locks : undefined
}

export function createDepositWatch({
  locks = browserLocks,
  now = () => Date.now(),
  deadlineIn = (seconds) => ({
    monotonic: performance.now() + seconds * 1000,
    wall: Date.now() + seconds * 1000,
  }),
  random = Math.random,
  setTimer = (callback, milliseconds) => setTimeout(callback, milliseconds),
  clearTimer = (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  visible = () => typeof document === 'undefined' || document.visibilityState === 'visible',
  onVisibility = (listener) => {
    if (typeof document === 'undefined') return () => {}
    document.addEventListener('visibilitychange', listener)
    return () => document.removeEventListener('visibilitychange', listener)
  },
}: WatchDeps = {}) {
  const budgets = new Map<string, Budget>()
  const listeners = new Set<() => void>()
  let active: Session | undefined
  let view: WatchView = WATCH_OFF
  let manual: Promise<void> | undefined

  const jitter = () => Math.floor(random() * (WATCH_JITTER_MS + 1))

  function show(next: WatchView): void {
    if (
      next.state === view.state &&
      (next.state !== 'stopped' ||
        (view.state === 'stopped' && next.reason === view.reason && next.retry === view.retry))
    ) {
      return
    }
    view = next
    for (const listener of listeners) listener()
  }

  function sleep(milliseconds: number, signal: AbortSignal): Promise<void> {
    return new Promise((resolve) => {
      if (signal.aborted) return resolve()
      const done = () => {
        clearTimer(handle)
        signal.removeEventListener('abort', done)
        resolve()
      }
      const handle = setTimer(done, milliseconds)
      signal.addEventListener('abort', done)
    })
  }

  function stop(session: Session, stopped?: Stopped): void {
    if (stopped) session.budget.stopped = stopped
    session.abort?.abort()
    if (active === session) show(stopped ? { state: 'stopped', ...stopped } : WATCH_OFF)
  }

  function exhausted({ reads, startedAt }: Budget): boolean {
    return reads >= WATCH_MAX_READS || now() >= startedAt + WATCH_WINDOW_MS
  }

  async function read(session: Session): Promise<WatchTick> {
    const task = session.read().catch((): WatchTick => ({ kind: 'failed' }))
    session.inflight = task
    try {
      return await task
    } finally {
      session.inflight = undefined
    }
  }

  /** Vòng hỏi khi đang giữ khóa. Trả về thì khóa được nhả cho tab khác. */
  async function hold(session: Session, signal: AbortSignal): Promise<void> {
    session.holding = true
    try {
      if (!signal.aborted && active === session) show({ state: 'checking' })
      while (!signal.aborted && !session.ended) {
        const { budget } = session
        if (budget.stopped) return
        if (exhausted(budget)) return stop(session, { reason: 'ended' })
        const wakeAt = Math.min(budget.nextAt, budget.startedAt + WATCH_WINDOW_MS)
        const delay = wakeAt - now()
        if (delay > 0) {
          await sleep(delay, signal)
          continue
        }
        // Khách vừa bấm kiểm tra: đợi lần đó xong, nó đã dời mốc đọc kế tiếp.
        if (manual) {
          await manual
          continue
        }
        const tick = await read(session)
        if (tick.kind !== 'skipped') budget.reads += 1
        budget.nextAt = now() + WATCH_INTERVAL_MS + jitter()
        switch (tick.kind) {
          case 'continue':
          case 'skipped':
            break
          case 'settled':
            return stop(session)
          case 'failed':
            return stop(session, { reason: 'failed' })
          case 'limited':
            return stop(session, {
              reason: 'limited',
              retry: deadlineIn(Math.max(1, tick.retryAfterSeconds)),
            })
        }
      }
    } finally {
      session.holding = false
    }
  }

  /** Xin khóa: có ngay thì hỏi; không thì báo "tab khác đang kiểm tra" và xếp hàng tới khi được hoặc bị hủy. */
  function acquire(session: Session): void {
    const manager = locks()
    if (!manager || session.ended || session.holding || session.budget.stopped) return
    session.abort?.abort()
    const controller = new AbortController()
    session.abort = controller
    const { signal } = controller
    manager
      .request(WATCH_LOCK, { ifAvailable: true }, async (lock) => {
        if (!lock) return false
        await hold(session, signal)
        return true
      })
      .then((granted) => {
        if (granted || signal.aborted || session.ended) return
        if (active === session) show({ state: 'elsewhere' })
        return manager.request(WATCH_LOCK, { signal }, () => {
          // Tab trước vừa nhả khóa, có thể ngay sau một lần đọc: giữ khoảng cách một chu kỳ giữa hai tab.
          session.budget.nextAt = Math.max(
            session.budget.nextAt,
            now() + WATCH_INTERVAL_MS + jitter(),
          )
          return hold(session, signal)
        })
      })
      .catch(() => {
        // Bị hủy khi đang chờ (ẩn tab, rời màn): không có gì để làm.
      })
  }

  function end(session: Session): void {
    if (session.ended) return
    session.ended = true
    session.abort?.abort()
    session.unsubscribe()
    if (active === session) {
      active = undefined
      show(WATCH_OFF)
    }
  }

  return {
    /**
     * Màn đang hiện một đặt phòng chờ cọc vừa đọc từ PMS (`key` là phiên xem). Lần gọi đầu cho một `key` tính lần đọc
     * ban đầu vào ngân sách. Hàm trả về gọi khi màn đóng hoặc hết điều kiện; ngân sách còn lại được giữ.
     */
    start(key: string, readOnce: () => Promise<WatchTick>): () => void {
      if (active) end(active)
      let budget = budgets.get(key)
      if (!budget) {
        const at = now()
        budget = { startedAt: at, reads: 1, nextAt: at + WATCH_INTERVAL_MS + jitter() }
        budgets.set(key, budget)
      }
      const session: Session = {
        key,
        read: readOnce,
        budget,
        holding: false,
        ended: false,
        unsubscribe: () => {},
      }
      active = session
      if (budget.stopped) {
        show({ state: 'stopped', ...budget.stopped })
      } else if (!locks()) {
        stop(session, { reason: 'unsupported' })
      } else if (exhausted(budget)) {
        stop(session, { reason: 'ended' })
      } else {
        show({ state: 'checking' })
        session.unsubscribe = onVisibility(() => {
          if (session.ended || budget.stopped) return
          // Ẩn: nhả khóa để màn đang hiện ở tab khác hỏi; không hỏi bù khi hiện lại.
          if (!visible()) session.abort?.abort()
          else acquire(session)
        })
        if (visible()) acquire(session)
      }
      return () => end(session)
    },

    /**
     * Khách bấm kiểm tra. Đang có lần tự đọc thì dùng chung kết quả của nó, không gửi thêm. Sau đó lần tự đọc kế tiếp
     * cách ít nhất một chu kỳ. Không mở lại việc tự kiểm tra đã dừng.
     */
    async check(key: string, run: () => Promise<void>): Promise<void> {
      const session = active?.key === key ? active : undefined
      if (session?.inflight) {
        await session.inflight
        return
      }
      if (manual) return manual
      const task = run().finally(() => {
        if (manual === task) manual = undefined
      })
      manual = task
      try {
        await task
      } finally {
        const budget = budgets.get(key)
        if (budget) {
          budget.nextAt = Math.max(budget.nextAt, now() + WATCH_INTERVAL_MS + jitter())
          if (budget.stopped?.reason === 'failed' || budget.stopped?.reason === 'limited') {
            budget.stopped = { reason: 'ended' }
            if (active?.key === key) show({ state: 'stopped', reason: 'ended' })
          }
        }
      }
    },

    view(key: string | undefined): WatchView {
      return key !== undefined && active?.key === key ? view : WATCH_OFF
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },

    /** Chỉ dùng trong test. */
    reset(): void {
      if (active) end(active)
      budgets.clear()
      manual = undefined
      show(WATCH_OFF)
    },
  }
}

export type DepositWatch = ReturnType<typeof createDepositWatch>
