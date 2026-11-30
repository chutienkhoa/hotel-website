import 'server-only'
import type { InvalidResponseFailure, TransportFailure } from '../result'
import { classifyTransportError, type CallSignals } from './failure'

// Nơi DUY NHẤT gọi `fetch` tới PMS (ESLint và test quét mã thực thi quy tắc này).

export type SendRequest = {
  url: URL
  method: 'GET' | 'POST'
  headers: Record<string, string>
  body?: string
  timeoutMs: number
  signal?: AbortSignal
}

export type Exchange = {
  status: number
  headers: Headers
  body: Response['body']
  signals: CallSignals
}

type SendFailure = TransportFailure | InvalidResponseFailure

export type SendResult = { ok: true; exchange: Exchange } | { ok: false; failure: SendFailure }

export async function send(request: SendRequest): Promise<SendResult> {
  if (request.signal?.aborted) {
    return { ok: false, failure: { kind: 'transport', reason: 'aborted', sent: 'no' } }
  }
  const timeout = AbortSignal.timeout(request.timeoutMs)
  const combined = request.signal ? AbortSignal.any([request.signal, timeout]) : timeout
  const signals: CallSignals = { timeout, caller: request.signal, combined }
  try {
    const response = await fetch(request.url, {
      method: request.method,
      headers: request.headers,
      body: request.body,
      // Bắt buộc: mặc định `fetch` đi theo 302 sang origin khác VÀ gửi kèm khóa dịch vụ (FE-02/06 SP-3).
      redirect: 'error',
      cache: 'no-store',
      signal: combined,
    })
    return {
      ok: true,
      exchange: {
        status: response.status,
        headers: response.headers,
        body: response.body,
        signals,
      },
    }
  } catch (error) {
    return { ok: false, failure: classifyTransportError(error, signals) }
  }
}

/** Bỏ thân không dùng để giải phóng kết nối. */
export function discardBody(exchange: Exchange): void {
  exchange.body?.cancel().catch(() => undefined)
}

export type TextResult = { ok: true; text: string } | { ok: false; failure: SendFailure }

/** Đọc thân thành văn bản UTF-8 với trần kích thước. Byte không hợp lệ không được âm thầm thay thế. */
export async function readTextBody(exchange: Exchange, maxBytes: number): Promise<TextResult> {
  const tooLarge: TextResult = {
    ok: false,
    failure: { kind: 'invalid-response', reason: 'too-large' },
  }
  if (Number(exchange.headers.get('content-length')) > maxBytes) {
    discardBody(exchange)
    return tooLarge
  }
  if (!exchange.body) return { ok: true, text: '' }

  const reader = exchange.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let received = 0
  let text = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      received += value.byteLength
      if (received > maxBytes) {
        reader.cancel().catch(() => undefined)
        return tooLarge
      }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } catch (error) {
    reader.cancel().catch(() => undefined)
    if (error instanceof TypeError && 'code' in error) {
      // `TextDecoder` fatal ném TypeError có `code`; lỗi đứt kết nối của `fetch` không có.
      if (error.code === 'ERR_ENCODING_INVALID_ENCODED_DATA') {
        return { ok: false, failure: { kind: 'invalid-response', reason: 'json' } }
      }
    }
    return { ok: false, failure: classifyTransportError(error, exchange.signals) }
  }
  return { ok: true, text }
}

/** Lỗi của luồng ảnh sau khi đã trả kết quả. Thông điệp cố định, không chứa URL hay header. */
export class PmsStreamError extends Error {
  readonly reason: 'timeout' | 'aborted' | 'connection'

  constructor(reason: 'timeout' | 'aborted' | 'connection') {
    super(`Luồng dữ liệu từ PMS bị gián đoạn (${reason})`)
    this.name = 'PmsStreamError'
    this.reason = reason
  }
}

/** Chuyển tiếp thân nhị phân; timeout và hủy vẫn phủ lúc đọc, lỗi thô được thay bằng `PmsStreamError`. */
export function guardedStream(exchange: Exchange): ReadableStream<Uint8Array> {
  const reader = exchange.body?.getReader()
  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (!reader) {
        controller.close()
        return
      }
      try {
        const { done, value } = await reader.read()
        if (done) controller.close()
        else controller.enqueue(value)
      } catch (error) {
        const failure = classifyTransportError(error, exchange.signals)
        controller.error(
          new PmsStreamError(failure.kind === 'transport' ? failure.reason : 'connection'),
        )
      }
    },
    async cancel() {
      await reader?.cancel().catch(() => undefined)
    },
  })
}
