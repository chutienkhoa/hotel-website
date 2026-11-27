import 'server-only'
import {
  formatConfigIssues,
  parseServerConfig,
  type ConfigIssue,
  type ServerConfig,
} from './schema'

/** Lỗi cấu hình: thông điệp chỉ gồm tên biến và quy tắc, không chứa giá trị (kể cả bí mật). */
export class ConfigError extends Error {
  readonly issues: readonly ConfigIssue[]

  constructor(issues: readonly ConfigIssue[]) {
    super(formatConfigIssues(issues))
    this.name = 'ConfigError'
    this.issues = issues
  }
}

let cached: ServerConfig | undefined

/**
 * Cấu hình của instance, chỉ chạy phía server. Đây là nơi DUY NHẤT đọc `process.env` của ứng dụng
 * (ESLint cấm nơi khác). Kết quả hợp lệ được giữ trong bộ nhớ; kết quả lỗi không được giữ.
 */
export function getServerConfig(): ServerConfig {
  if (cached) return cached
  const result = parseServerConfig(process.env)
  if (!result.ok) throw new ConfigError(result.issues)
  cached = result.config
  return cached
}

/** Chỉ dùng trong test để xóa bộ nhớ đệm. */
export function resetServerConfigForTests(): void {
  cached = undefined
}
