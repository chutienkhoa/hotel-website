// Tự kiểm tra cọc có giới hạn (PMS-SEPAY D8, M6): lịch, ngân sách, không chồng lần đọc, phối hợp tab, ẩn/hiện,
// dừng khi hết điều kiện, lỗi hay bị giới hạn, và nút kiểm tra của khách.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createDepositWatch,
  WATCH_FAST_INTERVAL_MS,
  WATCH_FAST_JITTER_MS,
  WATCH_FAST_READS,
  WATCH_FAST_WINDOWS,
  WATCH_INTERVAL_MS,
  WATCH_JITTER_MS,
  WATCH_REGAIN_MIN_HIDDEN_MS,
  WATCH_TOTAL_READS,
  WATCH_MAX_READS,
  WATCH_WINDOW_MS,
  type DepositWatch,
  type WatchDeps,
  type WatchStorage,
  type WatchTick,
} from './deposit-watch'

/** Web Locks tối thiểu dùng chung giữa các "tab": một người giữ, hàng đợi, `ifAvailable`, hủy bằng `signal`. */
function fakeLocks() {
  let held = false
  const queue: (() => void)[] = []
  const release = () => {
    held = false
    queue.shift()?.()
  }
  return {
    get held() {
      return held
    },
    async request(
      _name: string,
      options: { ifAvailable?: boolean; signal?: AbortSignal },
      callback: (lock: unknown) => unknown,
    ): Promise<unknown> {
      if (held && options.ifAvailable) return callback(null)
      if (held) {
        await new Promise<void>((resolve, reject) => {
          const entry = () => resolve()
          queue.push(entry)
          options.signal?.addEventListener('abort', () => {
            const at = queue.indexOf(entry)
            if (at >= 0) queue.splice(at, 1)
            reject(new DOMException('aborted', 'AbortError'))
          })
        })
      }
      held = true
      try {
        return await callback({})
      } finally {
        release()
      }
    },
  }
}

function fakeVisibility() {
  let shown = true
  const listeners = new Set<() => void>()
  return {
    visible: () => shown,
    onVisibility: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    set(value: boolean) {
      shown = value
      for (const listener of listeners) listener()
    },
  }
}

const flush = () => vi.advanceTimersByTimeAsync(0)

/** Kho dùng chung của "các tab và các lần tải lại" của một ca: bản trong bộ nhớ của `localStorage`. */
function memoryStorage(): WatchStorage & { entries: Map<string, unknown> } {
  const entries = new Map<string, unknown>()
  return {
    entries,
    read: (key) => entries.get(key) as ReturnType<WatchStorage['read']>,
    write: (key, value) => void entries.set(key, { ...value }),
    prune: () => {},
  }
}

let locks: ReturnType<typeof fakeLocks>
let page: ReturnType<typeof fakeVisibility>
let store: ReturnType<typeof memoryStorage>

function watchWith(more: Partial<WatchDeps> = {}): DepositWatch {
  return createDepositWatch({
    locks: () => locks,
    random: () => 0,
    visible: page.visible,
    onVisibility: page.onVisibility,
    storage: store,
    ...more,
  })
}

/** Lần đọc đếm được, trả `tick` (mặc định: vẫn chờ cọc). */
function reader(tick: WatchTick | (() => WatchTick | Promise<WatchTick>) = { kind: 'continue' }) {
  return vi.fn(async () => (typeof tick === 'function' ? tick() : tick))
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date', 'performance'] })
  locks = fakeLocks()
  page = fakeVisibility()
  store = memoryStorage()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('lịch và ngân sách', () => {
  it('lần tự đọc đầu cách lần đọc ban đầu 15 giây cộng độ trễ ngẫu nhiên 0–2 giây', async () => {
    const watch = watchWith({ random: () => 0.999 })
    const read = reader()
    watch.start('result:ABC', read)
    await flush()
    expect(watch.view('result:ABC')).toEqual({ state: 'checking' })
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(read).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(WATCH_JITTER_MS)
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('tối đa 20 lần đọc tính cả lần ban đầu, rồi dừng và báo đã dừng', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS + 60_000)
    expect(read).toHaveBeenCalledTimes(WATCH_MAX_READS - 1)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
    expect(locks.held).toBe(false)
  })

  it('không quá 5 phút kể từ lần đọc ban đầu, kể cả khi còn lượt', async () => {
    const watch = watchWith({ random: () => 0.999 })
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS - 1)
    const within = read.mock.calls.length
    // 17 giây một lần: 17 lần trong 289 giây; lần thứ 18 rơi sau mốc 5 phút.
    expect(within).toBe(17)
    expect(within).toBeLessThan(WATCH_MAX_READS - 1)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(read).toHaveBeenCalledTimes(within)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
  })

  it('không chồng lần đọc: lần sau tính từ lúc lần trước xong', async () => {
    const watch = watchWith()
    let calls = 0
    let open = 0
    let overlap = false
    const read = vi.fn(async (): Promise<WatchTick> => {
      calls += 1
      open += 1
      if (open > 1) overlap = true
      await new Promise((resolve) => setTimeout(resolve, 10_000))
      open -= 1
      return { kind: 'continue' }
    })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(calls).toBe(1)
    // Lần 1 xong ở 25 s; lần 2 không trước 40 s.
    await vi.advanceTimersByTimeAsync(10_000 + WATCH_INTERVAL_MS - 1)
    expect(calls).toBe(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(calls).toBe(2)
    expect(overlap).toBe(false)
  })

  it('lần đọc không gửi gì ("skipped") không tốn lượt', async () => {
    const watch = watchWith()
    let n = 0
    const read = reader(() => ({ kind: (n += 1) % 2 ? 'skipped' : 'continue' }))
    watch.start('result:ABC', read)
    // Toàn "continue" thì hết 20 lượt ở giây 285; ở đây mới đọc thật khoảng nửa số lần nên vẫn đang kiểm tra.
    await vi.advanceTimersByTimeAsync(290_000)
    expect(watch.view('result:ABC')).toEqual({ state: 'checking' })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
  })
})

describe('dừng', () => {
  it('hết điều kiện (đủ cọc, hủy, đổi đặt phòng): dừng, không báo, nhả khóa', async () => {
    const watch = watchWith()
    const read = reader({ kind: 'settled' })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(1)
    expect(watch.view('result:ABC')).toEqual({ state: 'off' })
    expect(locks.held).toBe(false)
  })

  it('lỗi: dừng hẳn cho phiên xem; dựng lại màn không tự đọc lại', async () => {
    const watch = watchWith()
    const read = reader({ kind: 'failed' })
    const stop = watch.start('manage:view-a', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(watch.view('manage:view-a')).toEqual({ state: 'stopped', reason: 'failed' })
    stop()
    watch.start('manage:view-a', read)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(1)
    expect(watch.view('manage:view-a')).toEqual({ state: 'stopped', reason: 'failed' })
  })

  it('lần đọc ném lỗi được coi như lỗi đọc', async () => {
    const watch = watchWith()
    watch.start(
      'result:ABC',
      vi.fn(() => Promise.reject(new Error('network'))),
    )
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'failed' })
  })

  it('bị giới hạn (429): dừng, giữ hạn thử lại theo Retry-After; đúng một lần đọc phục hồi sau hạn; 429 thứ hai dừng hẳn', async () => {
    const watch = watchWith()
    const read = reader({ kind: 'limited', retryAfterSeconds: 42 })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    const shown = watch.view('result:ABC')
    expect(shown).toMatchObject({ state: 'stopped', reason: 'limited' })
    const wall = shown.state === 'stopped' ? shown.retry?.wall : undefined
    expect(wall).toBe(Date.now() + 42_000)
    await vi.advanceTimersByTimeAsync(41_999)
    expect(read).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(read).toHaveBeenCalledTimes(2)
    expect(watch.view('result:ABC')).toMatchObject({ state: 'stopped', reason: 'limited' })
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('rời màn: ngừng đọc và nhả khóa ngay', async () => {
    const watch = watchWith()
    const read = reader()
    const stop = watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    stop()
    await flush()
    expect(locks.held).toBe(false)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(1)
    expect(watch.view('result:ABC')).toEqual({ state: 'off' })
  })

  it('không có Web Locks: không tự đọc, chỉ còn nút kiểm tra', async () => {
    const watch = watchWith({ locks: () => undefined })
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).not.toHaveBeenCalled()
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'unsupported' })
  })
})

describe('dựng lại, ẩn/hiện, đổi phiên xem', () => {
  it('dựng lại màn (chuyển trang, đổi ngôn ngữ) không cấp lại ngân sách hay đọc ngay', async () => {
    const watch = watchWith()
    const read = reader()
    let stop = watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(5 * WATCH_INTERVAL_MS)
    expect(read).toHaveBeenCalledTimes(5)
    stop()
    stop = watch.start('result:ABC', read)
    await flush()
    expect(read).toHaveBeenCalledTimes(5)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(WATCH_MAX_READS - 1)
    stop()
  })

  it('phiên xem khác (đặt phòng hoặc viewId khác) có ngân sách riêng', async () => {
    const watch = watchWith()
    const first = reader()
    watch.start('manage:view-a', first)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS + 1)
    const second = reader()
    watch.start('manage:view-b', second)
    expect(watch.view('manage:view-a')).toEqual({ state: 'off' })
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(second).toHaveBeenCalledTimes(1)
  })

  it('tab ẩn: không đọc, nhả khóa; hiện lại đọc ngay một lần rồi vào cửa sổ nhanh', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(read).toHaveBeenCalledTimes(1)
    page.set(false)
    await flush()
    expect(locks.held).toBe(false)
    await vi.advanceTimersByTimeAsync(90_000)
    expect(read).toHaveBeenCalledTimes(1)
    page.set(true)
    await flush()
    // PERF-1C: một lần đọc ngay khi quay lại, rồi cửa sổ nhanh (5 giây một lần), không phải 15 giây.
    expect(read).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(WATCH_FAST_INTERVAL_MS - 1)
    expect(read).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(1)
    expect(read).toHaveBeenCalledTimes(3)
  })

  it('mở khi tab đang ẩn: chờ tới khi hiện', async () => {
    page.set(false)
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(read).not.toHaveBeenCalled()
    page.set(true)
    await flush()
    expect(read).toHaveBeenCalledTimes(1)
  })
})

describe('nhiều tab', () => {
  it('chỉ một tab đọc; tab kia báo đang kiểm tra ở nơi khác rồi tiếp quản khi tab đầu đóng', async () => {
    const tabA = watchWith()
    const tabB = watchWith()
    const readA = reader()
    const readB = reader()
    const stopA = tabA.start('result:ABC', readA)
    await flush()
    tabB.start('result:ABC', readB)
    await flush()
    expect(tabB.view('result:ABC')).toEqual({ state: 'elsewhere' })
    await vi.advanceTimersByTimeAsync(60_000)
    expect(readA).toHaveBeenCalledTimes(4)
    expect(readB).not.toHaveBeenCalled()
    stopA()
    await flush()
    expect(tabB.view('result:ABC')).toEqual({ state: 'checking' })
    // Tab A có thể vừa đọc: tab B chờ đủ một chu kỳ rồi mới đọc.
    expect(readB).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(readB).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(60_000)
    expect(readB).toHaveBeenCalledTimes(5)
  })

  it('tổng số lần đọc của hai tab mở cùng lúc không vượt nhịp của một tab trong 5 phút', async () => {
    const tabA = watchWith()
    const tabB = watchWith()
    const readA = reader()
    const readB = reader()
    tabA.start('result:ABC', readA)
    tabB.start('manage:view-a', readB)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS + 60_000)
    const total = readA.mock.calls.length + readB.mock.calls.length
    expect(total).toBeLessThanOrEqual(WATCH_MAX_READS - 1)
    // Tab B chờ khóa tới khi A dừng; lúc đó cửa sổ 5 phút của B cũng đã hết.
    expect(readB).not.toHaveBeenCalled()
    expect(tabB.view('manage:view-a')).toEqual({ state: 'stopped', reason: 'ended' })
  })

  it('tab đang đọc bị ẩn thì nhả khóa cho tab đang hiện', async () => {
    const tabA = watchWith()
    const other = fakeVisibility()
    const tabB = watchWith({ visible: other.visible, onVisibility: other.onVisibility })
    const readA = reader()
    const readB = reader()
    tabA.start('result:ABC', readA)
    await flush()
    tabB.start('result:ABC', readB)
    await flush()
    page.set(false)
    await flush()
    expect(tabB.view('result:ABC')).toEqual({ state: 'checking' })
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(readB).toHaveBeenCalled()
  })
})

describe('nút kiểm tra của khách', () => {
  it('đang có lần tự đọc thì dùng chung, không gửi thêm', async () => {
    const watch = watchWith()
    let finish: (tick: WatchTick) => void = () => {}
    const read = vi.fn(() => new Promise<WatchTick>((resolve) => (finish = resolve)))
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(read).toHaveBeenCalledTimes(1)
    const manual = vi.fn(async () => {})
    const checked = watch.check('result:ABC', manual)
    finish({ kind: 'continue' })
    await checked
    expect(manual).not.toHaveBeenCalled()
  })

  it('dời lần tự đọc kế tiếp ít nhất một chu kỳ của chế độ hiện tại (lần bấm mở cửa sổ nhanh: 5 giây)', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(10_000)
    await watch.check('result:ABC', async () => {})
    await vi.advanceTimersByTimeAsync(WATCH_FAST_INTERVAL_MS - 1)
    expect(read).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1)
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('sau lỗi: kiểm tra được, đổi thông báo lỗi thành "đã dừng", không mở lại tự kiểm tra', async () => {
    const watch = watchWith()
    const read = reader({ kind: 'failed' })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    const manual = vi.fn(async () => {})
    await watch.check('result:ABC', manual)
    expect(manual).toHaveBeenCalledTimes(1)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('lần tự đọc tới hạn trong lúc khách đang kiểm tra thì chờ, không chồng', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS - 1000)
    let done: () => void = () => {}
    const checked = watch.check(
      'result:ABC',
      () => new Promise<void>((resolve) => (done = resolve)),
    )
    await vi.advanceTimersByTimeAsync(5000)
    expect(read).not.toHaveBeenCalled()
    done()
    await checked
    await vi.advanceTimersByTimeAsync(WATCH_FAST_INTERVAL_MS)
    expect(read).toHaveBeenCalledTimes(1)
  })
})

/** Ngân sách đã ghi dùng chung (khóa băm, chỉ có con số). */
function saved() {
  const [entry] = [...store.entries.values()]
  return entry as { reads: number; background: number; windows: number; startedAt: number; recovered: boolean; recoveryDone: boolean; cooldownUntil: number }
}

async function away(milliseconds: number) {
  page.set(false)
  await flush()
  await vi.advanceTimersByTimeAsync(milliseconds)
  page.set(true)
  await flush()
}

describe('PERF-1C: tín hiệu quay lại và cửa sổ nhanh', () => {
  it('quay lại sau khi ẩn ít nhất 3 giây: đọc ngay; ẩn ngắn hơn thì không tính là quay lại', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(1_000)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS - 1)
    expect(read).not.toHaveBeenCalled()
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('một cửa sổ nhanh có đúng 12 lần đọc (gồm lần đọc ngay), mỗi 5 giây cộng 0–1 giây, rồi trở về 15 giây', async () => {
    const watch = watchWith({ random: () => 0.999 })
    const read = reader()
    watch.start('result:ABC', read)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    expect(read).toHaveBeenCalledTimes(1)
    // 11 lần còn lại của cửa sổ, mỗi lần 5 giây + 0–1 giây (random 0,999 → 5 giây + 999 ms)
    await vi.advanceTimersByTimeAsync(11 * (WATCH_FAST_INTERVAL_MS + WATCH_FAST_JITTER_MS))
    expect(read).toHaveBeenCalledTimes(WATCH_FAST_READS)
    // Hết cửa sổ: lần kế tiếp là chu kỳ nền 15 giây + 0–2 giây.
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS - 1)
    expect(read).toHaveBeenCalledTimes(WATCH_FAST_READS)
    await vi.advanceTimersByTimeAsync(WATCH_JITTER_MS + 1)
    expect(read).toHaveBeenCalledTimes(WATCH_FAST_READS + 1)
    expect(saved().windows).toBe(1)
  })

  it('tối đa hai cửa sổ nhanh: lần quay lại thứ ba vẫn đọc ngay một lần nhưng không mở cửa sổ', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    expect(saved().windows).toBe(WATCH_FAST_WINDOWS)
    const before = read.mock.calls.length
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    expect(read.mock.calls.length).toBe(before + 1)
    expect(saved().windows).toBe(WATCH_FAST_WINDOWS)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS - 1)
    expect(read.mock.calls.length).toBe(before + 1)
  })

  it('tab ẩn đóng cửa sổ đang mở và không đọc; hiện lại mở cửa sổ mới nếu còn', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    await vi.advanceTimersByTimeAsync(WATCH_FAST_INTERVAL_MS)
    page.set(false)
    await flush()
    const hiddenReads = read.mock.calls.length
    await vi.advanceTimersByTimeAsync(60_000)
    expect(read.mock.calls.length).toBe(hiddenReads)
    expect(locks.held).toBe(false)
  })

  it('không bao giờ quá 44 lần đọc và không bao giờ quá 5 phút, dù khách ẩn/hiện liên tục và bấm kiểm tra', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    let manual = 0
    for (let step = 0; step < 100; step += 1) {
      await away(WATCH_REGAIN_MIN_HIDDEN_MS)
      await vi.advanceTimersByTimeAsync(1_000)
      await watch.check('result:ABC', async () => void (manual += 1))
    }
    expect(manual).toBeGreaterThan(0)
    expect(read.mock.calls.length + 1).toBeLessThanOrEqual(WATCH_TOTAL_READS)
    const after = read.mock.calls.length
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read.mock.calls.length).toBe(after)
    expect(Date.now()).toBeGreaterThan(saved().startedAt + WATCH_WINDOW_MS)
  })

  it('trong hạn 5 phút của nền, hai cửa sổ nhanh nằm gọn trong hạn và không kéo dài nó', async () => {
    const watch = watchWith({ random: () => 0.999 })
    const read = reader()
    const startedAt = Date.now()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(20_000)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    await vi.advanceTimersByTimeAsync(90_000)
    await away(WATCH_REGAIN_MIN_HIDDEN_MS)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(Date.now() - startedAt).toBeGreaterThan(WATCH_WINDOW_MS)
    const total = read.mock.calls.length
    expect(total + 1).toBeLessThanOrEqual(WATCH_TOTAL_READS)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read.mock.calls.length).toBe(total)
  })
})

describe('PERF-1C: ngân sách không bị cấp lại', () => {
  it('dựng lại (đổi ngôn ngữ, đổi màn) và ẩn/hiện không cấp lại ngân sách hay mốc 5 phút', async () => {
    const watch = watchWith()
    const read = reader()
    const stop = watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    const startedAt = saved().startedAt
    stop()
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(saved().startedAt).toBe(startedAt)
    expect(saved().reads).toBe(3)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(watch.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
  })

  it('tải lại trang (bộ nhớ trống, cùng kho) giữ mốc bắt đầu và các số đã dùng, chỉ tính thêm lần đọc ban đầu', async () => {
    const first = watchWith()
    const read = reader()
    first.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(2 * WATCH_INTERVAL_MS)
    const before = { ...saved() }
    // "tải lại": một bộ theo dõi mới (bộ nhớ trống) nhưng cùng kho
    const second = watchWith()
    const stop = second.start('result:ABC', read)
    expect(saved().startedAt).toBe(before.startedAt)
    expect(saved().reads).toBe(before.reads + 1)
    expect(saved().background).toBe(before.background + 1)
    stop()
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(Date.now()).toBeGreaterThan(before.startedAt + WATCH_WINDOW_MS)
  })

  it('tải lại sau khi đã hết hạn 5 phút vẫn là "đã dừng", không mở lại', async () => {
    const first = watchWith()
    const read = reader()
    first.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS + 5_000)
    expect(first.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
    const calls = read.mock.calls.length
    const second = watchWith()
    second.start('result:ABC', read)
    expect(second.view('result:ABC')).toEqual({ state: 'stopped', reason: 'ended' })
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read.mock.calls.length).toBe(calls)
  })

  it('tab thứ hai của cùng đặt phòng dùng chung ngân sách trong kho (không cấp thêm)', async () => {
    const tabA = watchWith()
    const tabB = watchWith()
    const readA = reader()
    const readB = reader()
    tabA.start('result:ABC', readA)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    tabB.start('result:ABC', readB)
    await flush()
    expect(saved().reads).toBeGreaterThanOrEqual(3)
    expect(saved().startedAt).toBeLessThanOrEqual(Date.now())
  })

  it('lần bấm tay trong hạn tính vào ngân sách; lần bấm sau hạn không mở cửa sổ nhanh và không gia hạn', async () => {
    const watch = watchWith()
    const read = reader()
    watch.start('result:ABC', read)
    await watch.check('result:ABC', async () => {})
    expect(saved().reads).toBe(2)
    expect(saved().windows).toBe(1)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS + 1_000)
    const afterWindow = saved().windows
    const manual = vi.fn(async () => {})
    await watch.check('result:ABC', manual)
    expect(manual).toHaveBeenCalledTimes(1)
    expect(saved().windows).toBe(afterWindow)
    const calls = read.mock.calls.length
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read.mock.calls.length).toBe(calls)
  })
})

describe('PERF-1C: 429 và Retry-After', () => {
  it('Retry-After hợp lệ: một lần đọc phục hồi đúng sau thời gian chờ, rồi tiếp tục nếu thành công', async () => {
    const watch = watchWith()
    let calls = 0
    const read = vi.fn(async (): Promise<WatchTick> => {
      calls += 1
      return calls === 1 ? { kind: 'limited', retryAfterSeconds: 20 } : { kind: 'continue' }
    })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(read).toHaveBeenCalledTimes(1)
    expect(watch.view('result:ABC')).toMatchObject({ state: 'stopped', reason: 'limited' })
    await vi.advanceTimersByTimeAsync(19_999)
    expect(read).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(1)
    expect(read).toHaveBeenCalledTimes(2)
    expect(watch.view('result:ABC')).toEqual({ state: 'checking' })
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    expect(read).toHaveBeenCalledTimes(3)
  })

  it('429 ở lần phục hồi dừng hẳn; không vòng thử lại mù', async () => {
    const watch = watchWith()
    const read = reader({ kind: 'limited', retryAfterSeconds: 5 })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS + 5_000)
    expect(read).toHaveBeenCalledTimes(2)
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(2)
    expect(watch.view('result:ABC')).toMatchObject({ state: 'stopped', reason: 'limited' })
  })

  it('không phục hồi khi Retry-After không hợp lệ hoặc vượt hạn 5 phút', async () => {
    for (const retryAfterSeconds of [0, Number.NaN, 400]) {
      store = memoryStorage()
      const watch = watchWith()
      const read = reader({ kind: 'limited', retryAfterSeconds })
      watch.start('result:ABC', read)
      await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
      await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
      expect(read, String(retryAfterSeconds)).toHaveBeenCalledTimes(1)
      watch.reset()
    }
  })

  it('nút bấm tay không vượt qua thời gian chờ, kể cả ở tab khác; sau thời gian chờ thì bấm được', async () => {
    const tabA = watchWith()
    const tabB = watchWith()
    let calls = 0
    const read = vi.fn(async (): Promise<WatchTick> => {
      calls += 1
      return calls === 1 ? { kind: 'limited', retryAfterSeconds: 30 } : { kind: 'continue' }
    })
    tabA.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    const manual = vi.fn(async () => {})
    tabB.start('result:ABC', reader())
    await tabB.check('result:ABC', manual)
    await tabA.check('result:ABC', manual)
    expect(manual).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(30_001)
    await tabA.check('result:ABC', manual)
    expect(manual).toHaveBeenCalledTimes(1)
  })

  it('lần bấm tay gặp 429 đặt thời gian chờ dùng chung', async () => {
    const watch = watchWith()
    watch.start('result:ABC', reader())
    await watch.check('result:ABC', async () => ({ kind: 'limited', retryAfterSeconds: 25 }) as WatchTick)
    const again = vi.fn(async () => {})
    await watch.check('result:ABC', again)
    expect(again).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(25_000)
    await watch.check('result:ABC', again)
    expect(again).toHaveBeenCalledTimes(1)
  })

  it('điều kiện được kiểm tra lại trước lần phục hồi: màn đã hết cần thì không gửi', async () => {
    const watch = watchWith()
    let calls = 0
    const read = vi.fn(async (): Promise<WatchTick> => {
      calls += 1
      return calls === 1 ? { kind: 'limited', retryAfterSeconds: 10 } : { kind: 'settled' }
    })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS + 10_000)
    expect(read).toHaveBeenCalledTimes(2)
    expect(watch.view('result:ABC')).toEqual({ state: 'off' })
    await vi.advanceTimersByTimeAsync(WATCH_WINDOW_MS)
    expect(read).toHaveBeenCalledTimes(2)
  })

  it('tab ẩn trong lúc chờ: không phục hồi khi ẩn; hiện lại sau thời gian chờ thì đọc, không trước', async () => {
    const watch = watchWith()
    let calls = 0
    const read = vi.fn(async (): Promise<WatchTick> => {
      calls += 1
      return calls === 1 ? { kind: 'limited', retryAfterSeconds: 30 } : { kind: 'continue' }
    })
    watch.start('result:ABC', read)
    await vi.advanceTimersByTimeAsync(WATCH_INTERVAL_MS)
    page.set(false)
    await flush()
    await vi.advanceTimersByTimeAsync(10_000)
    page.set(true)
    await flush()
    expect(read).toHaveBeenCalledTimes(1)
    await vi.advanceTimersByTimeAsync(20_000)
    expect(read).toHaveBeenCalledTimes(2)
  })
})

