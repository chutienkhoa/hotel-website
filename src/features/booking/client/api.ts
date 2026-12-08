// Trình duyệt gọi hai cửa đặt phòng của website. Mỗi thao tác của khách là một lời gọi; không tự gọi lại.

import type {
  BookingProblem,
  QuoteRequestBody,
  QuoteResponse,
  SearchRequestBody,
  SearchResponse,
} from '../view-model'

/** Dài hơn hạn của các lời gọi PMS phía server (5 s và 10 s). */
export const CLIENT_TIMEOUT_MS = 20_000
const DEFAULT_WAIT_SECONDS = 60

const UNAVAILABLE: BookingProblem = { status: 'unavailable' }
const PROBLEMS = new Set<BookingProblem['status']>([
  'limited',
  'invalid',
  'closed',
  'unavailable',
  'sold-out',
  'capacity',
  'stay-rule',
  'not-published',
])

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null

/** Chỉ nhận đúng hình dạng website tự trả; còn lại (proxy lỗi, HTML) là gián đoạn. */
function read(value: unknown, payload: 'result' | 'quote', retryAfter: string | null) {
  if (!isObject(value) || typeof value.status !== 'string') return UNAVAILABLE
  if (value.status === 'ok') return isObject(value[payload]) ? value : UNAVAILABLE
  if (!PROBLEMS.has(value.status as BookingProblem['status'])) return UNAVAILABLE
  if (value.status === 'limited') {
    const seconds = Number(value.retryAfterSeconds ?? retryAfter)
    return {
      status: 'limited',
      retryAfterSeconds: seconds > 0 ? Math.ceil(seconds) : DEFAULT_WAIT_SECONDS,
    }
  }
  if (value.status === 'invalid' && !isObject(value.fields)) return UNAVAILABLE
  return value
}

async function post(
  path: string,
  body: object,
  payload: 'result' | 'quote',
  signal: AbortSignal,
): Promise<unknown> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  signal.addEventListener('abort', abort)
  const timer = setTimeout(abort, CLIENT_TIMEOUT_MS)
  try {
    const response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal: controller.signal,
    })
    return read(await response.json(), payload, response.headers.get('retry-after'))
  } catch {
    return UNAVAILABLE
  } finally {
    clearTimeout(timer)
    signal.removeEventListener('abort', abort)
  }
}

export async function requestSearch(
  body: SearchRequestBody,
  signal: AbortSignal,
): Promise<SearchResponse> {
  return (await post('/api/booking/availability', body, 'result', signal)) as SearchResponse
}

export async function requestQuote(
  body: QuoteRequestBody,
  signal: AbortSignal,
): Promise<QuoteResponse> {
  return (await post('/api/booking/quote', body, 'quote', signal)) as QuoteResponse
}
