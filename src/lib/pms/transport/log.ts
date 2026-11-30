import 'server-only'

/**
 * Bản ghi an toàn, một cho mỗi lời gọi adapter (R-F2-14). Chỉ các trường dưới đây: không URL, header,
 * query, thân, lỗi thô, PII, token, khóa idempotency hay khóa dịch vụ.
 */
export type PmsCallRecord = {
  operation: string
  requestId: string
  /** Chuỗi lấy từ tập đóng: `success`, `not-modified`, `invalid-request`, `pms-error:<CODE>`, … */
  outcome: string
  status?: number
  durationMs: number
  /**
   * Chỉ khi payload sai schema (phản hồi của PMS hoặc body gửi đi): JSON path của trường vi phạm. Không bao
   * giờ là giá trị. Validator dừng ở vi phạm đầu tiên nên thường chỉ có một đường dẫn.
   */
  invalidPaths?: readonly string[]
}

const MAX_PATHS = 20
// Tên do hợp đồng định nghĩa và chỉ số mảng. Đoạn khác dạng (không mong đợi) bị che, không ghi ra.
const SEGMENT = /^(?:[A-Za-z][A-Za-z0-9]{0,63}|\d{1,6})?$/

function safePath(path: string): string {
  return path
    .split('/')
    .map((segment) => (SEGMENT.test(segment) ? segment : '?'))
    .join('/')
}

export type PmsLogLevel = 'info' | 'warn' | 'error'

export function logPmsCall(level: PmsLogLevel, record: PmsCallRecord): void {
  const line = JSON.stringify({
    event: 'pms_call',
    operation: record.operation,
    requestId: record.requestId,
    outcome: record.outcome,
    status: record.status,
    durationMs: record.durationMs,
    invalidPaths: record.invalidPaths?.slice(0, MAX_PATHS).map(safePath),
  })
  console[level](line)
}
