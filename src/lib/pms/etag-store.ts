import 'server-only'
import type { CallOutcome } from './operations/execute'
import type { PmsResult } from './result'

// Hỏi lại có điều kiện cho NỘI DUNG CÔNG BỐ (PO-4). Không TTL: mỗi lần đọc đều hỏi PMS; bản lưu chỉ được
// trả khi PMS xác nhận bằng `304`. PMS lỗi thì trả lỗi, không bao giờ trả bản cũ. Chỉ cho dữ liệu công
// khai không chứa PII; preview, giao dịch và ảnh không đi qua đây.

type Entry = { etag: string; data: unknown }

const entries = new Map<string, Entry>()

/** Chỉ dùng trong test. */
export function resetEtagStoreForTests(): void {
  entries.clear()
}

export async function readRevalidated<T>(
  key: string,
  fetchIfChanged: (ifNoneMatch: string | undefined) => Promise<CallOutcome<T>>,
  isStored: (data: unknown) => data is T,
): Promise<PmsResult<T>> {
  // Chụp bản lưu TRƯỚC khi gửi: `304` luôn ứng với đúng ETag đã gửi, kể cả khi lời gọi khác đổi bản lưu.
  const entry = entries.get(key)
  const stored = entry && isStored(entry.data) ? { etag: entry.etag, data: entry.data } : undefined
  const outcome = await fetchIfChanged(stored?.etag)

  if (outcome.kind === 'not-modified') {
    if (!stored) {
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
    return {
      ok: true,
      data: structuredClone(stored.data),
      meta: { ...outcome.meta, etag: stored.etag },
    }
  }
  if (outcome.kind === 'success') {
    const { etag } = outcome.meta
    if (etag === undefined) entries.delete(key)
    else entries.set(key, { etag, data: structuredClone(outcome.data) })
    return { ok: true, data: outcome.data, meta: outcome.meta }
  }
  // Nội dung không còn được công bố: bỏ bản lưu. Lỗi khác: giữ bản lưu nhưng KHÔNG trả nó.
  if (outcome.failure.kind === 'pms-error' && outcome.failure.code === 'NOT_FOUND') {
    entries.delete(key)
  }
  return { ok: false, failure: outcome.failure }
}
