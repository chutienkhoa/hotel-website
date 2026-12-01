// Kiểu cho `server.mjs` để test TypeScript dùng được mock.
import type { IncomingHttpHeaders } from 'node:http'

export type MockScenario =
  | { kind: 'fixture'; fixture: string; headers?: Record<string, string> }
  | { kind: 'negative'; id: string; status?: number; headers?: Record<string, string> }
  | {
      kind: 'raw'
      status?: number
      headers?: Record<string, string>
      body?: string
      /** Thân nhị phân (ví dụ byte ảnh thật), thay cho `body`. */
      bodyBase64?: string
    }
  | { kind: 'disconnect' }
  /** Chỉ cho `getBookingStatus`: fixture trạng thái, mang mã đặt phòng của lần gửi cùng khóa. */
  | { kind: 'current'; fixture: string }
  /** Chỉ cho submit và cancel: lưu kết quả như PMS đã xử lý, rồi ngắt kết nối. */
  | { kind: 'lost-response'; fixture?: string }
  | { kind: 'truncate'; status?: number; contentType?: string }
  | { kind: 'delay'; ms: number }
  | { kind: 'stall-body'; ms: number; status?: number; contentType?: string }
  | { kind: 'redirect'; location: string; status?: number }

export type MockRequest = {
  operation: string | undefined
  method: string
  path: string
  query: Record<string, string>
  url: string
  headers: IncomingHttpHeaders
  body: string
}

export type MockPms = {
  origin: string
  requests: MockRequest[]
  enqueue(operation: string, scenario: MockScenario, times?: number): void
  reset(): void
  close(): Promise<unknown>
}

export const MOCK_PREVIEW_TOKEN: string
export const MOCK_IMAGE_BYTES: Buffer
export function startMockPms(options: {
  serviceKey: string
  port?: number
  /** Operation đọc trả dữ liệu trình diễn theo M01 thay vì fixture. */
  demo?: boolean
}): Promise<MockPms>
