import 'server-only'
import { getServerConfig } from '@/lib/config/server'
import type { CallOutcome } from './operations/execute'
import type { PmsFailure, PmsMeta, PmsResult } from './result'

// Bộ nhớ NỘI DUNG CÔNG BỐ của một instance website (PO-4, đổi bởi STG-WEB-BUG-03). Chỉ cho dữ liệu công khai không
// chứa PII (cấu hình, nội dung, danh sách và chi tiết loại phòng, theo ngôn ngữ); preview, giao dịch, tồn phòng,
// báo giá, đặt phòng, quản lý đặt phòng và ảnh KHÔNG đi qua đây. Không Redis, không hạ tầng mới: bộ nhớ tiến trình.
//
//  1. Còn tươi (dưới `freshMs` từ lần PMS xác nhận gần nhất): trả bản lưu, KHÔNG gọi PMS. `304` vẫn tính vào giới hạn
//     60 lời gọi/phút của PMS cho mỗi khách, nên không hỏi lại mỗi lần render.
//  2. Hết hạn: hỏi lại có điều kiện (`If-None-Match`); `304` gia hạn bản lưu, `200` thay bản lưu.
//  3. Nhiều request cùng cần một tài nguyên cùng lúc dùng chung một lời gọi tới PMS.
//  4. PMS trả `429`: ghi nhớ thời gian chờ (`Retry-After`, mặc định `defaultBackoffMs`) cho địa chỉ khách đó và KHÔNG
//     hỏi lại tới hết hạn; trong lúc chờ và trong `staleOnRateLimitMs` sau khi hết hạn thì trả bản lưu cũ có giới hạn.
//     Lỗi khác (500, mất kết nối, phản hồi sai) vẫn trả lỗi, không trả bản cũ.
//  5. `NOT_FOUND` bỏ bản lưu: nội dung không còn được công bố.
// `bypass` (đọc phục vụ báo giá) bỏ qua bước 1 và bước 4 phục vụ bản cũ: luôn do PMS xác nhận.

type Entry<D = unknown> = { etag: string; data: D; meta: PmsMeta; checkedAt: number }
type Backoff = { until: number; failure: PmsFailure }

/** Hằng số của chính sách; thời gian còn tươi do `PMS_CONTENT_CACHE_TTL_SECONDS` (mặc định 60 giây). */
const STALE_ON_RATE_LIMIT_MS = 300_000
const DEFAULT_BACKOFF_MS = 60_000
const MAX_BACKOFF_MS = 300_000

/** Chỉ test đặt: ghi đè thời gian còn tươi thay vì đọc cấu hình. */
export const contentCachePolicy: { freshMs?: number } = {}

/**
 * Chính sách đang áp dụng. Thời gian còn tươi bằng 0 (cấu hình `PMS_CONTENT_CACHE_TTL_SECONDS=0`) tắt cả bản cũ lẫn
 * thời gian chờ sau `429`: bộ nhớ nội dung tắt hoàn toàn, mỗi lần đọc hỏi PMS như trước khi có bộ nhớ.
 */
export function effectiveContentCachePolicy() {
  const freshMs = contentCachePolicy.freshMs ?? getServerConfig().contentCacheTtlSeconds * 1000
  const on = freshMs > 0
  return {
    /** Thời gian tin bản lưu mà không hỏi PMS. */
    freshMs,
    /** Sau khi hết hạn, bản lưu còn được trả khi PMS giới hạn tần suất. Hết khoảng này thì trả lỗi. */
    staleOnRateLimitMs: on ? STALE_ON_RATE_LIMIT_MS : 0,
    /** Chờ sau `429` không kèm `Retry-After` (khung đếm của PMS là một phút). */
    defaultBackoffMs: on ? DEFAULT_BACKOFF_MS : 0,
    /** Trần của `Retry-After`: PMS đòi chờ lâu hơn thì vẫn chỉ chờ chừng này rồi mới thử một lần. */
    maxBackoffMs: on ? MAX_BACKOFF_MS : 0,
  }
}

const MAX_BACKOFFS = 1000
const STALE_LOG_INTERVAL_MS = 30_000

const entries = new Map<string, Entry>()
const inflight = new Map<string, Promise<PmsResult<unknown>>>()
const backoffs = new Map<string, Backoff>()
const staleLogged = new Map<string, number>()

/** Chỉ dùng trong test. */
export function resetEtagStoreForTests(): void {
  entries.clear()
  inflight.clear()
  backoffs.clear()
  staleLogged.clear()
  delete contentCachePolicy.freshMs
}

/**
 * Chỉ dùng trong test: coi bản lưu luôn đã hết hạn, không có bản cũ và không chờ sau `429`, để mỗi lần đọc hỏi lại PMS
 * như trước khi có bộ nhớ. Gọi sau `resetEtagStoreForTests`.
 */
export function disableContentCacheForTests(): void {
  contentCachePolicy.freshMs = 0
}

export type ReadOptions = {
  /** Địa chỉ khách của request đầu tiên: thời gian chờ sau `429` tính theo khách, như bộ đếm của PMS. */
  clientIp?: string
  /** Bỏ qua bản còn tươi và bản cũ: dùng cho đọc phục vụ giao dịch. */
  bypass?: boolean
  /** `false` khi lời gọi có tín hiệu hủy riêng: không dùng chung lời gọi với request khác. */
  shared?: boolean
}

function isRateLimited(failure: PmsFailure): failure is Extract<PmsFailure, { kind: 'pms-error' }> {
  return failure.kind === 'pms-error' && failure.code === 'RATE_LIMITED'
}

function backoffOf(clientKey: string, now: number): Backoff | undefined {
  const backoff = backoffs.get(clientKey)
  if (!backoff) return undefined
  if (backoff.until > now) return backoff
  backoffs.delete(clientKey)
  return undefined
}

function rememberBackoff(clientKey: string, failure: PmsFailure, now: number): void {
  const { defaultBackoffMs, maxBackoffMs } = effectiveContentCachePolicy()
  const wait = isRateLimited(failure) ? failure.retryAfterSeconds : undefined
  const ms = Math.min(wait === undefined ? defaultBackoffMs : wait * 1000, maxBackoffMs)
  if (backoffs.size >= MAX_BACKOFFS) {
    for (const [name, value] of backoffs) if (value.until <= now) backoffs.delete(name)
    if (backoffs.size >= MAX_BACKOFFS) backoffs.clear()
  }
  backoffs.set(clientKey, { until: now + ms, failure })
}

/** Bản lưu có dữ liệu còn đúng schema hiện hành (schema đổi giữa các bản deploy thì bản cũ bị bỏ qua). */
function validEntry<T>(
  entry: Entry | undefined,
  isStored: (data: unknown) => data is T,
): entry is Entry<T> {
  return entry !== undefined && isStored(entry.data)
}

function fromEntry<T>(entry: Entry<T>): PmsResult<T> {
  return { ok: true, data: structuredClone(entry.data), meta: { ...entry.meta } }
}

function usableStale(entry: Entry, now: number): boolean {
  const { freshMs, staleOnRateLimitMs } = effectiveContentCachePolicy()
  return now - entry.checkedAt < freshMs + staleOnRateLimitMs
}

function logStale(key: string, now: number): void {
  if ((staleLogged.get(key) ?? 0) + STALE_LOG_INTERVAL_MS > now) return
  staleLogged.set(key, now)
  // `key` là tên operation, ngôn ngữ và slug công khai: không có PII hay bí mật.
  console.warn(JSON.stringify({ event: 'pms_content_stale_served', resource: key }))
}

export async function readRevalidated<T>(
  key: string,
  fetchIfChanged: (ifNoneMatch: string | undefined) => Promise<CallOutcome<T>>,
  isStored: (data: unknown) => data is T,
  options: ReadOptions = {},
): Promise<PmsResult<T>> {
  const { bypass = false, shared = true } = options
  const clientKey = options.clientIp ?? ''
  const now = Date.now()
  const known = entries.get(key)
  const entry = validEntry(known, isStored) ? known : undefined

  if (entry && !bypass && now - entry.checkedAt < effectiveContentCachePolicy().freshMs) {
    return fromEntry<T>(entry)
  }

  const waiting = backoffOf(clientKey, now)
  if (waiting) {
    if (entry && !bypass && usableStale(entry, now)) {
      logStale(key, now)
      return fromEntry<T>(entry)
    }
    return { ok: false, failure: waiting.failure }
  }

  const existing = shared ? inflight.get(key) : undefined
  if (existing && !bypass) {
    const joined = await existing
    if (!joined.ok) return joined
    if (isStored(joined.data)) {
      return { ok: true, data: structuredClone(joined.data), meta: joined.meta }
    }
  }

  const run = refresh(key, entry, fetchIfChanged, clientKey, bypass)
  if (shared && !bypass) {
    inflight.set(key, run)
    void run.then(
      () => inflight.delete(key),
      () => inflight.delete(key),
    )
  }
  const result = await run
  return result.ok ? { ...result, data: structuredClone(result.data) } : result
}

async function refresh<T>(
  key: string,
  entry: Entry<T> | undefined,
  fetchIfChanged: (ifNoneMatch: string | undefined) => Promise<CallOutcome<T>>,
  clientKey: string,
  bypass: boolean,
): Promise<PmsResult<T>> {
  // `304` luôn ứng với đúng ETag đã gửi, kể cả khi lời gọi khác đổi bản lưu: `entry` được chụp trước khi gửi.
  const outcome = await fetchIfChanged(entry?.etag)
  const now = Date.now()

  if (outcome.kind === 'not-modified') {
    if (!entry) {
      return {
        ok: false,
        failure: {
          kind: 'invalid-response',
          reason: 'status',
          status: 304,
          requestId: outcome.meta.requestId,
        },
      }
    }
    const meta = { ...outcome.meta, etag: entry.etag }
    const current = entries.get(key)
    // Chỉ gia hạn khi bản lưu chưa bị lời gọi khác thay bằng bản mới hơn.
    if (current === entry) entries.set(key, { ...entry, meta, checkedAt: now })
    return { ok: true, data: structuredClone(entry.data), meta }
  }
  if (outcome.kind === 'success') {
    const { etag } = outcome.meta
    if (etag === undefined) entries.delete(key)
    else {
      entries.set(key, {
        etag,
        data: structuredClone(outcome.data),
        meta: outcome.meta,
        checkedAt: now,
      })
    }
    return { ok: true, data: outcome.data, meta: outcome.meta }
  }

  const { failure } = outcome
  // Nội dung không còn được công bố: bỏ bản lưu. Lỗi khác: giữ bản lưu.
  if (failure.kind === 'pms-error' && failure.code === 'NOT_FOUND') entries.delete(key)
  if (isRateLimited(failure)) {
    rememberBackoff(clientKey, failure, now)
    if (entry && !bypass && usableStale(entry, now)) {
      logStale(key, now)
      return fromEntry<T>(entry)
    }
  }
  return { ok: false, failure }
}
