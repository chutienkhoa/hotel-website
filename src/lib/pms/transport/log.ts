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
  })
  console[level](line)
}
