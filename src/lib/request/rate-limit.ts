import 'server-only'

// Lõi giới hạn tần suất của website (FE-06.1, ADR 032), dùng chung cho đặt phòng và quản lý đặt phòng: mỗi tính năng
// khai mức riêng và giữ một bộ đếm riêng. Cửa sổ cố định, trong bộ nhớ của MỘT instance.

export type Rule = { limit: number; windowMs: number }

export type Slot = { allowed: true } | { allowed: false; retryAfterSeconds: number }

/** Trần số khóa theo khách của một bộ đếm: chốt chặn để bộ nhớ không tăng vô hạn. */
export const MAX_CLIENT_KEYS = 10_000
const SWEEP_MS = 60_000

/** Khách không xác định được (chưa cấu hình proxy hoặc proxy không gửi) dùng chung một bộ đếm. */
export const UNKNOWN_CLIENT = 'unknown'
const OVERFLOW_CLIENT = 'overflow'

/** Một cửa sổ cố định. */
type Window = { start: number; count: number }
type Entry = { windows: Window[]; expiresAt: number }

function current(rules: readonly Rule[], stored: Window[] | undefined, now: number): Window[] {
  return rules.map((rule, index) => {
    const window = stored?.[index]
    return window && now < window.start + rule.windowMs ? window : { start: now, count: 0 }
  })
}

/** Số giây phải chờ vì các cửa sổ đã đầy; 0 nếu còn chỗ. */
function wait(rules: readonly Rule[], windows: Window[], now: number): number {
  return Math.max(
    0,
    ...rules.map((rule, index) => {
      const window = windows[index]
      if (!window || window.count < rule.limit) return 0
      return Math.max(1, Math.ceil((window.start + rule.windowMs - now) / 1000))
    }),
  )
}

const counted = (windows: Window[]) =>
  windows.map(({ start, count }) => ({ start, count: count + 1 }))

type Limits<Operation extends string> = {
  /** Mức của mỗi khách. */
  clientRules: Record<Operation, readonly Rule[]>
  /** Trần của cả website. */
  systemRules: Record<Operation, readonly Rule[]>
  maxClients?: number
}

/** Một bộ đếm độc lập. */
export function createRateLimiter<Operation extends string>({
  clientRules,
  systemRules,
  maxClients = MAX_CLIENT_KEYS,
}: Limits<Operation>) {
  const clients = new Map<string, Entry>()
  const system = new Map<Operation, Window[]>()
  let nextSweep = 0

  /** Bỏ các khách mà mọi cửa sổ đã hết hạn. */
  function sweep(now: number): void {
    for (const [key, entry] of clients) if (now >= entry.expiresAt) clients.delete(key)
    nextSweep = now + SWEEP_MS
  }

  function entryKey(operation: Operation, client: string, now: number): string {
    const key = `${operation}|${client}`
    if (clients.has(key) || clients.size < maxClients) return key
    sweep(now)
    // Bộ nhớ đầy khách còn hạn: khách mới dùng chung một khóa tràn thay vì làm bộ nhớ tăng vô hạn.
    return clients.size < maxClients ? key : `${operation}|${OVERFLOW_CLIENT}`
  }

  /**
   * Lấy một lượt cho một khách. Bị từ chối thì không bộ đếm nào tăng (kể cả trần chung): khách vượt mức không làm
   * mất lượt của khách khác.
   */
  function take(operation: Operation, client: string, now = Date.now()): Slot {
    if (now >= nextSweep) sweep(now)
    const key = entryKey(operation, client, now)
    const own = clientRules[operation]
    const shared = systemRules[operation]
    const mine = current(own, clients.get(key)?.windows, now)
    const total = current(shared, system.get(operation), now)
    const retryAfterSeconds = Math.max(wait(own, mine, now), wait(shared, total, now))
    if (retryAfterSeconds > 0) return { allowed: false, retryAfterSeconds }

    const windows = counted(mine)
    const expiresAt = Math.max(
      ...windows.map((window, index) => window.start + (own[index]?.windowMs ?? 0)),
    )
    clients.set(key, { windows, expiresAt })
    system.set(operation, counted(total))
    return { allowed: true }
  }

  /** `size`: số khóa đang giữ trong bộ nhớ. */
  return { take, size: () => clients.size }
}
