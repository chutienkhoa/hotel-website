// Tự kiểm tra trạng thái cọc có giới hạn (PMS-SEPAY D8, M6; PERF-1C), dùng chung cho Kết quả đặt phòng và Quản lý đặt phòng.
//
// - Chỉ ĐỌC qua cửa sẵn có của từng màn (`/api/booking/status`, `/api/manage-booking/detail`); không bao giờ gửi lại
//   đặt phòng, lệnh hủy hay gọi SePay. PMS là nguồn sự thật; ở đây chỉ quyết định KHI NÀO hỏi.
// - NỀN (không đổi): mỗi 15 giây cộng 0–2 giây ngẫu nhiên, đo từ lúc lần đọc trước xong (không chồng lần đọc), tối đa
//   20 lần đọc nền, tính cả lần đọc ban đầu đã đưa màn hình lên.
// - CỬA SỔ NHANH (PERF-1C): sau một tín hiệu của khách (tab hiện lại sau khi ẩn ít nhất 3 giây, hoặc khách bấm kiểm tra) mở
//   một cửa sổ đọc mỗi 5 giây cộng 0–1 giây, tối đa 12 lần đọc (lần đọc ngay khi tab hiện lại là lần đầu của cửa sổ),
//   tối đa 2 cửa sổ. Tab ẩn đóng cửa sổ đang mở (lần đọc chưa dùng không được trả lại).
// - NGÂN SÁCH của một PHIÊN XEM, mọi lần đọc tính chung (ban đầu, nền, nhanh, bấm tay, thử lại sau `Retry-After`): tối đa
//   44 lần, và TUYỆT ĐỐI trong 5 phút kể từ lần đọc ban đầu (WATCH_WINDOW_MS). Hạn 5 phút luôn thắng: cửa sổ nhanh nằm TRONG
//   hạn đó, không bao giờ kéo dài nó (trong 5 phút, 15 giây ở nền chỉ chứa tối đa khoảng 19 lần đọc, hai cửa sổ nhanh tối
//   đa 24 lần, nên 44 là trần số lần chứ không phải mục tiêu). Lần bấm tay trong hạn tính vào ngân sách; sau khi hết ngân
//   sách hoặc hết hạn, nút kiểm tra vẫn dùng được như trước (không mở cửa sổ nhanh, không gia hạn).
// - Ngân sách, thời điểm bắt đầu và thời gian chờ `Retry-After` giữ trong bộ nhớ của trang VÀ trong `localStorage` dưới khóa
//   băm (chỉ có các con số này, không có dữ liệu đặt phòng): đổi ngôn ngữ, dựng lại, ẩn/hiện, tải lại toàn trang và tab
//   khác của cùng đặt phòng đều KHÔNG cấp lại ngân sách và không đổi hạn 5 phút.
// - `429`/`Retry-After`: dừng; nếu giá trị hợp lệ, còn trong hạn và còn ngân sách thì đặt MỘT lần đọc phục hồi sau đúng
//   thời gian máy chủ yêu cầu (cộng 0–1 giây), kiểm tra lại điều kiện ngay trước khi đọc; nút bấm tay không vượt qua thời
//   gian chờ này (kể cả ở tab khác). `429` thứ hai dừng hẳn.
// - Một khóa Web Locks cho cả hai màn trong cùng hồ sơ trình duyệt: chỉ màn đang hiện và giữ khóa được hỏi. Tab ẩn nhả khóa.
//   Trình duyệt không có Web Locks thì không tự hỏi, chỉ còn nút kiểm tra.
// - Dừng khi hết điều kiện (đủ cọc, hủy, đổi đặt phòng, hết phiên), hết ngân sách, lỗi hoặc bị giới hạn lần hai.

export const WATCH_INTERVAL_MS = 15_000
export const WATCH_JITTER_MS = 2_000
/** Số lần đọc NỀN tối đa, gồm cả lần đọc ban đầu (không đổi). */
export const WATCH_MAX_READS = 20
/** Hạn tuyệt đối của tự kiểm tra kể từ lần đọc ban đầu (không đổi, không bao giờ được kéo dài). */
export const WATCH_WINDOW_MS = 5 * 60_000
export const WATCH_FAST_INTERVAL_MS = 5_000
export const WATCH_FAST_JITTER_MS = 1_000
/** Số lần đọc tối đa của một cửa sổ nhanh. */
export const WATCH_FAST_READS = 12
export const WATCH_FAST_WINDOWS = 2
/** Mọi loại lần đọc của một phiên xem, trong hạn 5 phút. */
export const WATCH_TOTAL_READS = 44
/** Tab phải ẩn ít nhất ngần này thì lúc hiện lại mới được tính là khách quay lại. */
export const WATCH_REGAIN_MIN_HIDDEN_MS = 3_000
/** Hai lần đọc của một phiên xem cách nhau ít nhất ngần này. */
export const WATCH_MIN_GAP_MS = 2_000
export const WATCH_LOCK = 'hotel-deposit-status'
export const WATCH_STORAGE_PREFIX = 'hotel-deposit-watch:'
/** Thời gian giữ ngân sách đã dùng: lâu hơn phiên của đặt phòng (30 phút), để tải lại trang không cấp lại ngân sách. */
export const WATCH_STORAGE_TTL_MS = 60 * 60_000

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

/**
 * Ngân sách của một phiên xem. Các trường `persisted` được giữ cả trong `localStorage` (khóa băm, chỉ có con số) để tải
 * lại trang hay tab khác không cấp lại ngân sách; chúng chỉ tăng hoặc chỉ chuyển một chiều, nên hợp nhất theo "lớn nhất".
 */
type Budget = {
  /** Mốc bắt đầu tuyệt đối (giờ máy), không bao giờ dời. */
  startedAt: number
  /** Mọi lần đọc: ban đầu, nền, nhanh, bấm tay, phục hồi. */
  reads: number
  /** Lần đọc nền, gồm lần ban đầu. */
  background: number
  /** Số cửa sổ nhanh đã mở. */
  windows: number
  /** Đã dùng lần đọc phục hồi duy nhất sau `Retry-After`. */
  recovered: boolean
  /** Hạn `Retry-After` chưa hết (giờ máy), dùng chung giữa các tab. */
  cooldownUntil: number
  /** Lần đọc phục hồi đã được thực hiện (chỉ chuyển một chiều); phục hồi đang chờ khi `recovered && !recoveryDone`. */
  recoveryDone: boolean
  /** Lý do dừng hẳn đã dùng chung. */
  halted?: 'ended' | 'failed' | 'limited'
  // Chỉ trong bộ nhớ:
  /** Lần đọc đang trong cửa sổ nhanh: còn bao nhiêu lần. 0 = không có cửa sổ nhanh đang mở. */
  fastLeft: number
  /** Mốc sớm nhất được đọc lần tới. */
  nextAt: number
  lastReadAt: number
  stopped?: Stopped
}

type PersistedBudget = Pick<
  Budget,
  'startedAt' | 'reads' | 'background' | 'windows' | 'recovered' | 'cooldownUntil' | 'recoveryDone' | 'halted'
>

/** Nơi giữ phần ngân sách dùng chung giữa tab và qua tải lại. Khóa đã băm; chỉ có con số. */
export type WatchStorage = {
  read: (key: string) => PersistedBudget | undefined
  write: (key: string, value: PersistedBudget) => void
  /** Xóa mục cũ hơn hạn (giờ máy). */
  prune: (olderThan: number) => void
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
  /** Mặc định `localStorage` nếu có; không có thì chỉ giữ trong bộ nhớ. */
  storage?: WatchStorage | undefined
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
  hiddenAt?: number
}

function browserLocks() {
  if (typeof navigator === 'undefined') return undefined
  const locks = (navigator as Navigator & { locks?: { request: LockRequest } }).locks
  return locks && typeof locks.request === 'function' ? locks : undefined
}

/** Băm không mật mã (FNV-1a): chỉ để khóa lưu trữ không chứa mã đặt phòng. */
function storageName(key: string): string {
  let hash = 0x811c9dc5
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return WATCH_STORAGE_PREFIX + hash.toString(16)
}

const NUMBERS = ['startedAt', 'reads', 'background', 'windows', 'cooldownUntil'] as const

function isPersisted(value: unknown): value is PersistedBudget {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return (
    NUMBERS.every((name) => typeof record[name] === 'number' && Number.isFinite(record[name])) &&
    typeof record.recovered === 'boolean' &&
    typeof record.recoveryDone === 'boolean' &&
    (record.halted === undefined || ['ended', 'failed', 'limited'].includes(record.halted as string))
  )
}

function browserStorage(): WatchStorage | undefined {
  try {
    if (typeof localStorage === 'undefined') return undefined
    const area = localStorage
    return {
      read(key) {
        try {
          const parsed: unknown = JSON.parse(area.getItem(key) ?? 'null')
          return isPersisted(parsed) ? parsed : undefined
        } catch {
          return undefined
        }
      },
      write(key, value) {
        try {
          area.setItem(key, JSON.stringify(value))
        } catch {
          // Kho đầy hoặc bị chặn: ngân sách chỉ còn trong bộ nhớ của trang.
        }
      },
      prune(olderThan) {
        try {
          for (let index = area.length - 1; index >= 0; index -= 1) {
            const name = area.key(index)
            if (name?.startsWith(WATCH_STORAGE_PREFIX) !== true) continue
            const parsed: unknown = JSON.parse(area.getItem(name) ?? 'null')
            if (!isPersisted(parsed) || parsed.startedAt < olderThan) area.removeItem(name)
          }
        } catch {
          // Bỏ qua: chỉ là dọn dẹp.
        }
      },
    }
  } catch {
    return undefined
  }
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
  storage = browserStorage(),
}: WatchDeps = {}) {
  const budgets = new Map<string, Budget>()
  const listeners = new Set<() => void>()
  let active: Session | undefined
  let view: WatchView = WATCH_OFF
  let manual: Promise<void> | undefined

  const jitter = () => Math.floor(random() * (WATCH_JITTER_MS + 1))
  const fastJitter = () => Math.floor(random() * (WATCH_FAST_JITTER_MS + 1))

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

  // ---- ngân sách dùng chung (bộ nhớ + localStorage) ----

  function persist(key: string, budget: Budget): void {
    storage?.write(storageName(key), {
      startedAt: budget.startedAt,
      reads: budget.reads,
      background: budget.background,
      windows: budget.windows,
      recovered: budget.recovered,
      cooldownUntil: budget.cooldownUntil,
      recoveryDone: budget.recoveryDone,
      ...(budget.halted ? { halted: budget.halted } : {}),
    })
  }

  /** Hợp nhất phần dùng chung do tab khác hay lần tải trước ghi: chỉ lấy giá trị "nhiều hơn", không bao giờ cấp lại. */
  function merge(budget: Budget, other: PersistedBudget | undefined): void {
    if (!other) return
    // Cùng một phiên xem chỉ khi cùng mốc bắt đầu; mục của phiên khác không được trộn vào.
    if (other.startedAt !== budget.startedAt) return
    budget.reads = Math.max(budget.reads, other.reads)
    budget.background = Math.max(budget.background, other.background)
    budget.windows = Math.max(budget.windows, other.windows)
    budget.recovered = budget.recovered || other.recovered
    budget.cooldownUntil = Math.max(budget.cooldownUntil, other.cooldownUntil)
    budget.recoveryDone = budget.recoveryDone || other.recoveryDone
    budget.halted = budget.halted ?? other.halted
  }

  function sync(key: string, budget: Budget): void {
    merge(budget, storage?.read(storageName(key)))
    if (budget.halted && !budget.stopped) budget.stopped = { reason: budget.halted }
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
    if (stopped) {
      session.budget.stopped = stopped
      session.budget.halted = stopped.reason === 'unsupported' ? session.budget.halted : stopped.reason
      session.budget.recoveryDone = true
      persist(session.key, session.budget)
    }
    session.abort?.abort()
    if (active === session) show(stopped ? { state: 'stopped', ...stopped } : WATCH_OFF)
  }

  /** Hết ngân sách hoặc hết hạn tuyệt đối 5 phút. */
  function exhausted({ reads, startedAt }: Budget): boolean {
    return reads >= WATCH_TOTAL_READS || now() >= startedAt + WATCH_WINDOW_MS
  }

  /** Còn được tự đọc: chưa dừng, trong hạn, còn ngân sách. (Thời gian chờ `Retry-After` do vòng hỏi tự giữ.) */
  function eligible(budget: Budget): boolean {
    return !budget.stopped && !exhausted(budget)
  }

  /** Mốc sớm nhất cho lần đọc kế tiếp theo chế độ hiện tại. `Infinity`: không còn lần đọc tự động nào ngoài hạn. */
  function nextDelay(budget: Budget): number {
    if (budget.fastLeft > 0) return WATCH_FAST_INTERVAL_MS + fastJitter()
    if (budget.background < WATCH_MAX_READS) return WATCH_INTERVAL_MS + jitter()
    return Number.POSITIVE_INFINITY
  }

  /** Mở một cửa sổ nhanh nếu còn (tối đa 2, mỗi cửa sổ 12 lần, không vượt 44 lần). Trả `true` nếu đã mở. */
  function openFast(budget: Budget): boolean {
    if (budget.fastLeft > 0) return true
    if (!eligible(budget) || budget.windows >= WATCH_FAST_WINDOWS) return false
    budget.windows += 1
    budget.fastLeft = Math.min(WATCH_FAST_READS, WATCH_TOTAL_READS - budget.reads)
    return budget.fastLeft > 0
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
        sync(session.key, budget)
        if (budget.stopped) return
        if (exhausted(budget)) return stop(session, { reason: 'ended' })
        // Sau `429`: chỉ lần đọc phục hồi duy nhất, và chỉ sau đúng thời gian máy chủ yêu cầu.
        const cooling = budget.cooldownUntil > now()
        const wakeAt = Math.min(
          cooling ? Math.max(budget.nextAt, budget.cooldownUntil) : budget.nextAt,
          budget.startedAt + WATCH_WINDOW_MS,
        )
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
        const recovering = budget.recovered && !budget.recoveryDone
        // Điều kiện được kiểm tra lại ngay trước khi gửi (tab còn hiện, còn giữ khóa, trong hạn, còn ngân sách).
        if (!visible()) return
        if (!eligible(budget) || signal.aborted || session.ended) continue
        const tick = await read(session)
        const finished = now()
        if (tick.kind !== 'skipped') {
          budget.reads += 1
          budget.lastReadAt = finished
          if (budget.fastLeft > 0) budget.fastLeft -= 1
          else if (!recovering) budget.background += 1
          if (recovering) budget.recoveryDone = true
        }
        const next = nextDelay(budget)
        budget.nextAt = Math.max(finished + (Number.isFinite(next) ? next : 0), budget.lastReadAt + WATCH_MIN_GAP_MS)
        if (!Number.isFinite(next)) budget.nextAt = budget.startedAt + WATCH_WINDOW_MS
        persist(session.key, budget)
        switch (tick.kind) {
          case 'continue':
          case 'skipped':
            break
          case 'settled':
            return stop(session)
          case 'failed':
            return stop(session, { reason: 'failed' })
          case 'limited': {
            const seconds = Math.max(1, tick.retryAfterSeconds)
            const until = now() + seconds * 1000
            budget.cooldownUntil = Math.max(budget.cooldownUntil, until)
            // Một lần đọc phục hồi: hợp lệ, còn đủ hạn cho cả thời gian chờ lẫn lần đọc, còn ngân sách, chưa dùng, chưa phải
            // chính lần phục hồi (429 thứ hai dừng hẳn).
            const canRecover =
              !recovering &&
              !budget.recovered &&
              Number.isFinite(tick.retryAfterSeconds) &&
              tick.retryAfterSeconds >= 1 &&
              until + WATCH_FAST_JITTER_MS < budget.startedAt + WATCH_WINDOW_MS &&
              budget.reads < WATCH_TOTAL_READS
            if (canRecover) {
              budget.recovered = true
              budget.fastLeft = 0
              budget.nextAt = until + fastJitter()
              persist(session.key, budget)
              show({ state: 'stopped', reason: 'limited', retry: deadlineIn(seconds) })
              break
            }
            return stop(session, { reason: 'limited', retry: deadlineIn(seconds) })
          }
        }
        if (active === session && view.state !== 'checking' && !(budget.recovered && !budget.recoveryDone)) show({ state: 'checking' })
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
          sync(session.key, session.budget)
          session.budget.nextAt = Math.max(
            session.budget.nextAt,
            now() + (session.budget.fastLeft > 0 ? WATCH_FAST_INTERVAL_MS : WATCH_INTERVAL_MS) + jitter(),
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

  /** Tab ẩn: nhả khóa và đóng cửa sổ nhanh đang mở (số lần đọc chưa dùng không được trả lại). */
  function hidden(session: Session): void {
    session.hiddenAt = now()
    session.abort?.abort()
    session.budget.fastLeft = 0
  }

  /** Tab hiện lại: một lần đọc ngay nếu còn đủ điều kiện (không vượt hạn `Retry-After`), kèm một cửa sổ nhanh nếu còn. */
  function shown(session: Session): void {
    const { budget } = session
    sync(session.key, budget)
    const away = session.hiddenAt === undefined ? 0 : now() - session.hiddenAt
    session.hiddenAt = undefined
    if (eligible(budget) && away >= WATCH_REGAIN_MIN_HIDDEN_MS) {
      openFast(budget)
      budget.nextAt = Math.max(now(), budget.lastReadAt + WATCH_MIN_GAP_MS)
      persist(session.key, budget)
    }
    acquire(session)
  }

  return {
    /**
     * Màn đang hiện một đặt phòng chờ cọc vừa đọc từ PMS (`key` là phiên xem). Lần gọi đầu cho một `key` tính lần đọc
     * ban đầu vào ngân sách; tải lại trang tính thêm đúng một lần đọc ban đầu nhưng GIỮ mốc bắt đầu và các số đã dùng.
     * Hàm trả về gọi khi màn đóng hoặc hết điều kiện; ngân sách còn lại được giữ.
     */
    start(key: string, readOnce: () => Promise<WatchTick>): () => void {
      if (active) end(active)
      let budget = budgets.get(key)
      if (!budget) {
        const at = now()
        storage?.prune(at - WATCH_STORAGE_TTL_MS)
        budget = {
          startedAt: at,
          reads: 1,
          background: 1,
          windows: 0,
          recovered: false,
          cooldownUntil: 0,
          recoveryDone: false,
          fastLeft: 0,
          nextAt: at + WATCH_INTERVAL_MS + jitter(),
          lastReadAt: at,
        }
        const before = storage?.read(storageName(key))
        if (before && before.startedAt <= at && at - before.startedAt < WATCH_STORAGE_TTL_MS) {
          // Tải lại trang (bộ nhớ trống nhưng đã có ngân sách) hoặc tab thứ hai: mốc bắt đầu và các số đã dùng được giữ,
          // lần đọc ban đầu của lần tải này tính thêm một lượt. Hạn 5 phút vẫn tính từ mốc bắt đầu đầu tiên.
          budget.startedAt = before.startedAt
          budget.reads = before.reads + 1
          budget.background = before.background + 1
          budget.windows = before.windows
          budget.recovered = before.recovered
          budget.recoveryDone = before.recoveryDone
          budget.cooldownUntil = before.cooldownUntil
          if (before.halted) budget.halted = before.halted
          if (before.cooldownUntil > at) budget.nextAt = Math.max(budget.nextAt, before.cooldownUntil)
        }
        budgets.set(key, budget)
        sync(key, budget)
        persist(key, budget)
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
          if (!visible()) hidden(session)
          else shown(session)
        })
        if (visible()) acquire(session)
      }
      return () => end(session)
    },

    /**
     * Khách bấm kiểm tra. Đang có lần tự đọc thì dùng chung kết quả của nó, không gửi thêm. Trong thời gian chờ
     * `Retry-After` (kể cả do tab khác) thì không gửi gì. Lần bấm trong hạn tính vào ngân sách, mở một cửa sổ nhanh nếu
     * còn và dời lần tự đọc kế tiếp. Không mở lại việc tự kiểm tra đã dừng. `run` có thể trả kết quả `limited` để dùng
     * chung thời gian chờ.
     */
    async check(key: string, run: () => Promise<void | WatchTick>): Promise<void> {
      const session = active?.key === key ? active : undefined
      if (session?.inflight) {
        await session.inflight
        return
      }
      if (manual) return manual
      const current = budgets.get(key)
      if (current) {
        sync(key, current)
        if (current.cooldownUntil > now()) return
      }
      const outcome: { tick?: WatchTick } = {}
      const task = run()
        .then((value) => {
          outcome.tick = (value as WatchTick | undefined) ?? undefined
        })
        .finally(() => {
          if (manual === task) manual = undefined
        })
      manual = task
      try {
        await task
      } finally {
        const budget = budgets.get(key)
        if (budget) {
          const inLifetime = now() < budget.startedAt + WATCH_WINDOW_MS
          if (inLifetime) {
            budget.reads += 1
            budget.lastReadAt = now()
            if (!budget.stopped && eligible(budget)) openFast(budget)
          }
          const limited = outcome.tick?.kind === 'limited' ? outcome.tick : undefined
          if (limited) {
            budget.cooldownUntil = Math.max(budget.cooldownUntil, now() + Math.max(1, limited.retryAfterSeconds) * 1000)
          }
          const interval = budget.fastLeft > 0 ? WATCH_FAST_INTERVAL_MS : WATCH_INTERVAL_MS
          budget.nextAt = Math.max(budget.nextAt, now() + interval + jitter(), budget.cooldownUntil)
          if (budget.stopped?.reason === 'failed' || budget.stopped?.reason === 'limited') {
            budget.stopped = { reason: 'ended' }
            budget.halted = 'ended'
            if (active?.key === key) show({ state: 'stopped', reason: 'ended' })
          }
          persist(key, budget)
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
