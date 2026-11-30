import 'server-only'
import type { InvalidResponseFailure, TransportFailure } from '../result'

/** Hai nguồn hủy của một lời gọi và tín hiệu gộp thật sự được truyền cho `fetch`. */
export type CallSignals = {
  timeout: AbortSignal
  caller: AbortSignal | undefined
  combined: AbortSignal
}

/** Mã lỗi cho biết kết nối chưa bao giờ được mở, nên request chắc chắn chưa tới PMS. */
const NOT_SENT_CODES: readonly unknown[] = ['ECONNREFUSED', 'ENOTFOUND']

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function neverConnected(error: unknown): boolean {
  if (!isRecord(error) || !isRecord(error.cause)) return false
  const { code, errors } = error.cause
  if (NOT_SENT_CODES.includes(code)) return true
  // Tên miền phân giải ra nhiều địa chỉ: Node gộp lỗi của từng lần thử; phải KHÔNG lần nào kết nối được.
  return (
    Array.isArray(errors) &&
    errors.length > 0 &&
    errors.every((item) => isRecord(item) && NOT_SENT_CODES.includes(item.code))
  )
}

function isRefusedRedirect(error: unknown): boolean {
  // Thông điệp của `fetch` Node khi `redirect: 'error'` gặp 3xx (đo ở Node 24.22.3, có test). Nếu bản Node
  // sau đổi thông điệp, lời gọi vẫn không đi theo redirect và được phân loại `connection` + `unknown`.
  return isRecord(error) && isRecord(error.cause) && error.cause.message === 'unexpected redirect'
}

/**
 * Đổi lỗi thô của `fetch` hoặc của luồng đọc thành lỗi có kiểu. Lỗi thô (có thể chứa URL, header)
 * không rời hàm này.
 */
export function classifyTransportError(
  error: unknown,
  signals: CallSignals,
): TransportFailure | InvalidResponseFailure {
  if (signals.combined.aborted) {
    const reason = signals.combined.reason === signals.timeout.reason ? 'timeout' : 'aborted'
    return { kind: 'transport', reason, sent: 'unknown' }
  }
  if (isRefusedRedirect(error)) return { kind: 'invalid-response', reason: 'redirect' }
  return { kind: 'transport', reason: 'connection', sent: neverConnected(error) ? 'no' : 'unknown' }
}
