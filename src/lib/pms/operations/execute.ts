import 'server-only'
import { randomUUID } from 'node:crypto'
import { MAX_JSON_RESPONSE_BYTES, PUBLIC_API_BASE_PATH, getPmsConnection } from '../config'
import {
  checkContract,
  isIdempotencyKey,
  type ContractName,
  type ContractTypes,
} from '../contract/validator'
import { ERROR_CATALOG, readErrorDetails, type ErrorCategory } from '../errors'
import type { PmsFailure, PmsMeta, PmsRequestContext, PmsResult } from '../result'
import {
  buildRequestHeaders,
  isForwardableClientIp,
  isHeaderToken,
  isHeaderValue,
  isSafeRequestId,
  type OperationHeaders,
} from '../transport/headers'
import { logPmsCall, type PmsLogLevel } from '../transport/log'
import { discardBody, guardedStream, readTextBody, send, type Exchange } from '../transport/send'
import { OPERATIONS, type OperationName } from './catalog'

type RequestContract =
  | 'availability-search-request'
  | 'quote-request'
  | 'booking-submit-request'
  | 'manage-lookup-request'
  | 'manage-exchange-request'
  | 'contact-inquiry-request'

export type CallInput = {
  operation: OperationName
  /** Đoạn đường dẫn động, đã được operation kiểm (tên sai được nêu ở `invalidFields`). */
  pathParams?: Record<string, string>
  query?: Record<string, string>
  /** Header riêng; khóa CÓ MẶT thì giá trị bị kiểm (kể cả `undefined` do người gọi quên truyền). */
  headers?: OperationHeaders
  body?: { contract: RequestContract; value: unknown }
  /** Operation đã gửi `If-None-Match` và chấp nhận `304`. */
  acceptNotModified?: boolean
  invalidFields?: string[]
}

export type CallOutcome<T> =
  | { kind: 'success'; data: T; meta: PmsMeta }
  | { kind: 'not-modified'; meta: PmsMeta }
  | { kind: 'failure'; failure: PmsFailure }

/** Phản hồi bị từ chối. `invalidPaths` chỉ phục vụ log, không thuộc kết quả trả cho người gọi. */
type Rejection = { failure: PmsFailure; invalidPaths?: string[] }

type SuccessReader<T> = (
  exchange: Exchange,
) => Promise<{ ok: true; data: T } | ({ ok: false } & Rejection)>

function schemaRejection(invalidPaths: string[]): Rejection {
  return { failure: { kind: 'invalid-response', reason: 'schema' }, invalidPaths }
}

function isJsonContentType(value: string | null): boolean {
  return value !== null && /^application\/json\s*(;|$)/i.test(value)
}

async function readJson(
  exchange: Exchange,
): Promise<{ ok: true; value: unknown } | { ok: false; failure: PmsFailure }> {
  if (!isJsonContentType(exchange.headers.get('content-type'))) {
    discardBody(exchange)
    return { ok: false, failure: { kind: 'invalid-response', reason: 'content-type' } }
  }
  const body = await readTextBody(exchange, MAX_JSON_RESPONSE_BYTES)
  if (!body.ok) return body
  try {
    const value: unknown = JSON.parse(body.text)
    return { ok: true, value }
  } catch {
    return { ok: false, failure: { kind: 'invalid-response', reason: 'json' } }
  }
}

function retryAfterSeconds(headers: Headers): number | undefined {
  const value = headers.get('retry-after')
  return value !== null && /^\d{1,9}$/.test(value) ? Number(value) : undefined
}

/** Phản hồi non-2xx: phong bì hợp lệ, mã trong enum và status khớp bảng; nếu không là phản hồi sai. */
async function readPmsError(exchange: Exchange, replayed: boolean): Promise<Rejection> {
  const json = await readJson(exchange)
  if (!json.ok) return { failure: json.failure }
  const envelope = checkContract('error-envelope', json.value)
  if (!envelope.ok) return schemaRejection(envelope.fields)
  const { error, requestId } = envelope.value
  const spec = ERROR_CATALOG[error.code]
  if (spec.status !== exchange.status) {
    return { failure: { kind: 'invalid-response', reason: 'status' } }
  }
  const wait = retryAfterSeconds(exchange.headers)
  const failure: PmsFailure = {
    kind: 'pms-error',
    code: error.code,
    status: spec.status,
    category: spec.category,
    next: spec.next,
    retryable: error.retryable,
    fields: error.fields.map(({ field, code }) => ({ field, code })),
    details: readErrorDetails(error.details),
    ...(wait === undefined ? {} : { retryAfterSeconds: wait }),
    requestId,
    replayed,
  }
  return { failure }
}

type Prepared =
  | { ok: true; body?: string }
  /** `schemaPaths`: chỉ JSON path của body sai schema; tên tham số và header không vào log. */
  | { ok: false; fields: string[]; schemaPaths?: string[] }

/** Kiểm mọi đầu vào TRƯỚC khi gửi. Body gửi đi đúng là chuỗi đã được kiểm. */
function prepare(input: CallInput, context: PmsRequestContext): Prepared {
  const fields = [...(input.invalidFields ?? [])]
  const headers = input.headers ?? {}
  if (context.clientIp !== undefined && !isForwardableClientIp(context.clientIp)) {
    fields.push('clientIp')
  }
  if ('idempotencyKey' in headers && !isIdempotencyKey(headers.idempotencyKey)) {
    fields.push('idempotencyKey')
  }
  if ('manageSession' in headers && !isHeaderToken(headers.manageSession)) {
    fields.push('manageSession')
  }
  if ('previewToken' in headers && !isHeaderToken(headers.previewToken)) {
    fields.push('previewToken')
  }
  if (headers.ifNoneMatch !== undefined && !isHeaderValue(headers.ifNoneMatch)) {
    fields.push('ifNoneMatch')
  }

  let body: string | undefined
  let schemaPaths: string[] | undefined
  if (input.body) {
    let parsed: unknown
    try {
      body = JSON.stringify(input.body.value)
      parsed = JSON.parse(body)
    } catch {
      return { ok: false, fields: [...fields, '/'] }
    }
    const checked = checkContract(input.body.contract, parsed)
    if (!checked.ok) {
      schemaPaths = checked.fields
      fields.push(...checked.fields)
    }
  }
  return fields.length > 0 ? { ok: false, fields, schemaPaths } : { ok: true, body }
}

function buildUrl(origin: string, input: CallInput): URL {
  const path = OPERATIONS[input.operation].path.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = input.pathParams?.[name]
    if (value === undefined) throw new Error(`Thiếu đoạn đường dẫn ${name}`)
    return encodeURIComponent(value)
  })
  const url = new URL(`${PUBLIC_API_BASE_PATH}${path}`, origin)
  for (const [name, value] of Object.entries(input.query ?? {})) url.searchParams.set(name, value)
  return url
}

const QUIET_CATEGORIES: ErrorCategory[] = [
  'invalid-input',
  'not-found',
  'refused',
  'cancel-refused',
  'session-invalid',
  'in-progress',
]
const LOUD_CATEGORIES: ErrorCategory[] = [
  'configuration',
  'programming',
  'key-conflict',
  'unexpected',
]

function logSummary(outcome: CallOutcome<unknown>): { level: PmsLogLevel; outcome: string } {
  if (outcome.kind !== 'failure') return { level: 'info', outcome: outcome.kind }
  const { failure } = outcome
  switch (failure.kind) {
    case 'invalid-request':
      return { level: 'error', outcome: failure.kind }
    case 'invalid-response':
      return { level: 'error', outcome: `${failure.kind}:${failure.reason}` }
    case 'transport':
      return { level: 'warn', outcome: `${failure.kind}:${failure.reason}` }
    case 'pms-error': {
      const level = LOUD_CATEGORIES.includes(failure.category)
        ? 'error'
        : QUIET_CATEGORIES.includes(failure.category)
          ? 'info'
          : 'warn'
      return { level, outcome: `${failure.kind}:${failure.code}` }
    }
  }
}

async function perform<T>(
  input: CallInput,
  context: PmsRequestContext,
  requestId: string,
  accept: 'application/json' | 'image/webp',
  readSuccess: SuccessReader<T>,
): Promise<{
  outcome: CallOutcome<T>
  requestId: string
  status?: number
  invalidPaths?: string[]
}> {
  const prepared = prepare(input, context)
  if (!prepared.ok) {
    const failure: PmsFailure = { kind: 'invalid-request', fields: prepared.fields }
    return {
      outcome: { kind: 'failure', failure },
      requestId,
      invalidPaths: prepared.schemaPaths,
    }
  }
  const definition = OPERATIONS[input.operation]
  const connection = getPmsConnection()
  const sent = await send({
    url: buildUrl(connection.origin, input),
    method: definition.method,
    headers: buildRequestHeaders({
      ...input.headers,
      serviceKey: connection.serviceKey,
      requestId,
      accept,
      hasJsonBody: prepared.body !== undefined,
      clientIp: context.clientIp,
    }),
    body: prepared.body,
    timeoutMs: definition.timeoutMs,
    signal: context.signal,
  })
  if (!sent.ok) return { outcome: { kind: 'failure', failure: sent.failure }, requestId }

  const { exchange } = sent
  const { status, headers } = exchange
  const echoed = headers.get('x-request-id')
  // Giá trị từ upstream chỉ được dùng (và ghi log) khi đúng mẫu an toàn.
  const responseId = echoed !== null && isSafeRequestId(echoed) ? echoed : requestId
  const etag = headers.get('etag')
  const meta: PmsMeta = {
    requestId: responseId,
    status,
    replayed: headers.get('idempotency-replayed') === 'true',
    ...(etag === null ? {} : { etag }),
  }
  const done = (outcome: CallOutcome<T>) => ({ outcome, requestId: responseId, status })
  const failed = ({ failure, invalidPaths }: Rejection) => ({
    ...done({
      kind: 'failure',
      failure:
        failure.kind === 'invalid-response'
          ? { ...failure, status, requestId: responseId }
          : failure,
    }),
    invalidPaths,
  })

  if (status === 304 && input.acceptNotModified) {
    discardBody(exchange)
    return done({ kind: 'not-modified', meta })
  }
  if (status === definition.successStatus) {
    const success = await readSuccess(exchange)
    return success.ok ? done({ kind: 'success', data: success.data, meta }) : failed(success)
  }
  if (status < 400) {
    discardBody(exchange)
    return failed({ failure: { kind: 'invalid-response', reason: 'status' } })
  }
  return failed(await readPmsError(exchange, meta.replayed))
}

/** Một lời gọi: kiểm đầu vào → gửi → phân loại → đúng một bản ghi log. Không bao giờ tự retry. */
async function call<T>(
  input: CallInput,
  context: PmsRequestContext,
  accept: 'application/json' | 'image/webp',
  readSuccess: SuccessReader<T>,
): Promise<CallOutcome<T>> {
  const started = performance.now()
  const result = await perform(input, context, randomUUID(), accept, readSuccess)
  const summary = logSummary(result.outcome)
  logPmsCall(summary.level, {
    operation: input.operation,
    requestId: result.requestId,
    outcome: summary.outcome,
    status: result.status,
    durationMs: Math.round(performance.now() - started),
    invalidPaths: result.invalidPaths,
  })
  return result.outcome
}

/** Operation JSON: phản hồi thành công chỉ được trả ra sau khi qua schema canonical. */
export function callJson<N extends ContractName>(
  input: CallInput,
  context: PmsRequestContext,
  response: N,
): Promise<CallOutcome<ContractTypes[N]>> {
  return call(input, context, 'application/json', async (exchange) => {
    const json = await readJson(exchange)
    if (!json.ok) return json
    const checked = checkContract(response, json.value)
    return checked.ok
      ? { ok: true, data: checked.value }
      : { ok: false, ...schemaRejection(checked.fields) }
  })
}

/** Ảnh: PMS chỉ phục vụ WebP; thân được chuyển tiếp theo luồng, không đọc vào bộ nhớ. */
export function callImage(
  input: CallInput,
  context: PmsRequestContext,
): Promise<CallOutcome<ReadableStream<Uint8Array>>> {
  return call(input, context, 'image/webp', async (exchange) => {
    const contentType = exchange.headers.get('content-type')
    if (contentType === null || !/^image\/webp\s*(;|$)/i.test(contentType)) {
      discardBody(exchange)
      return { ok: false, failure: { kind: 'invalid-response', reason: 'content-type' } }
    }
    return { ok: true, data: guardedStream(exchange) }
  })
}

/** Cho operation không chấp nhận `304` (không gửi `If-None-Match`). */
export function toResult<T>(outcome: CallOutcome<T>): PmsResult<T> {
  if (outcome.kind === 'success') return { ok: true, data: outcome.data, meta: outcome.meta }
  if (outcome.kind === 'failure') return { ok: false, failure: outcome.failure }
  return {
    ok: false,
    failure: {
      kind: 'invalid-response',
      reason: 'status',
      status: outcome.meta.status,
      requestId: outcome.meta.requestId,
    },
  }
}
