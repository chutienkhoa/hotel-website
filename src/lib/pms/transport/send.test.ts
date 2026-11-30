// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'
import { closedOrigin, startLoopback, type Loopback } from '../../../../e2e/support/pms-harness'
import { guardedStream, PmsStreamError, readTextBody, send, type SendRequest } from './send'

// TP-F2-01…05, 07, 08: biên truyền tải, với server loopback thật (không mock `fetch`).

const SECRET = 'SENTINEL-SERVICE-KEY-3f9a'
const servers: Loopback[] = []

async function server(handler: Parameters<typeof startLoopback>[0]): Promise<Loopback> {
  const started = await startLoopback(handler)
  servers.push(started)
  return started
}

function request(origin: string, overrides: Partial<SendRequest> = {}): SendRequest {
  return {
    url: new URL('/api/public/v1/site-config?marker=SENTINEL-QUERY', origin),
    method: 'GET',
    headers: { 'X-PMS-Service-Key': SECRET },
    timeoutMs: 5_000,
    ...overrides,
  }
}

function expectNoRawDetail(value: unknown, origin: string) {
  const text = JSON.stringify(value)
  expect(text).not.toContain(SECRET)
  expect(text).not.toContain('SENTINEL-QUERY')
  expect(text).not.toContain(new URL(origin).host)
}

afterEach(async () => {
  vi.restoreAllMocks()
  await Promise.all(servers.splice(0).map((item) => item.close()))
})

describe('timeout và hủy', () => {
  it('TP-F2-01: quá timeout trước khi có header ⇒ timeout, sent unknown', async () => {
    const pms = await server(() => undefined)
    const result = await send(request(pms.origin, { timeoutMs: 50 }))
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
    expectNoRawDetail(result, pms.origin)
  })

  it('TP-F2-02: quá timeout khi đang đọc body ⇒ timeout, sent unknown', async () => {
    const pms = await server((_, response) => {
      response.writeHead(200, { 'Content-Type': 'application/json' })
      response.write('{')
    })
    const sent = await send(request(pms.origin, { timeoutMs: 150 }))
    if (!sent.ok) throw new Error('phải nhận được header')
    expect(await readTextBody(sent.exchange, 1024)).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
  })

  it('TP-F2-03: người gọi hủy khi đang chờ ⇒ aborted, sent unknown', async () => {
    const controller = new AbortController()
    const pms = await server(() => controller.abort(new Error('SENTINEL-ABORT-REASON')))
    const result = await send(request(pms.origin, { signal: controller.signal }))
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'aborted', sent: 'unknown' },
    })
  })

  it('TP-F2-03: đã hủy từ trước ⇒ không gửi gì, sent no', async () => {
    const pms = await server((_, response) => response.end())
    const result = await send(request(pms.origin, { signal: AbortSignal.abort() }))
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'aborted', sent: 'no' },
    })
    expect(pms.received).toHaveLength(0)
  })

  it('có tín hiệu của người gọi thì timeout của operation vẫn áp dụng', async () => {
    const pms = await server(() => undefined)
    const caller = new AbortController()
    const result = await send(request(pms.origin, { timeoutMs: 50, signal: caller.signal }))
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'timeout', sent: 'unknown' },
    })
    expect(caller.signal.aborted).toBe(false)
  }, 2_000)

  it('TP-F2-03: tín hiệu timeout CỦA NGƯỜI GỌI được tính là aborted', async () => {
    const pms = await server(() => undefined)
    const result = await send(request(pms.origin, { signal: AbortSignal.timeout(50) }))
    expect(result).toMatchObject({ failure: { reason: 'aborted' } })
  })
})

describe('kết nối', () => {
  it('TP-F2-04: từ chối kết nối ⇒ connection, sent no', async () => {
    const origin = await closedOrigin()
    const result = await send(request(origin))
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'connection', sent: 'no' },
    })
    expectNoRawDetail(result, origin)
  })

  it('TP-F2-04: từ chối kết nối qua tên localhost (nhiều địa chỉ) ⇒ sent no', async () => {
    const origin = (await closedOrigin()).replace('127.0.0.1', 'localhost')
    expect(await send(request(origin))).toMatchObject({
      failure: { reason: 'connection', sent: 'no' },
    })
  })

  it('TP-F2-04: tên miền không phân giải ⇒ connection; chỉ ENOTFOUND mới là sent no', async () => {
    const cause = Object.assign(new Error('getaddrinfo ENOTFOUND'), { code: 'ENOTFOUND' })
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(new TypeError('fetch failed', { cause }))
    expect(await send(request('http://127.0.0.1:1'))).toMatchObject({
      failure: { reason: 'connection', sent: 'no' },
    })
    const temporary = Object.assign(new Error('getaddrinfo EAI_AGAIN'), { code: 'EAI_AGAIN' })
    vi.spyOn(globalThis, 'fetch').mockRejectedValueOnce(
      new TypeError('fetch failed', { cause: temporary }),
    )
    expect(await send(request('http://127.0.0.1:1'))).toMatchObject({
      failure: { reason: 'connection', sent: 'unknown' },
    })
  })

  it('đứt kết nối sau khi PMS đã nhận request ⇒ sent unknown', async () => {
    const pms = await server((incoming) => incoming.socket.destroy())
    const result = await send(request(pms.origin, { method: 'POST', body: '{}' }))
    expect(result).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'connection', sent: 'unknown' },
    })
    expect(pms.received).toHaveLength(1)
  })

  it('thân bị cắt giữa chừng ⇒ connection, sent unknown', async () => {
    const pms = await server((_, response) => {
      response.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': '100' })
      response.write('{')
      setImmediate(() => response.socket?.destroy())
    })
    const sent = await send(request(pms.origin))
    if (!sent.ok) throw new Error('phải nhận được header')
    expect(await readTextBody(sent.exchange, 1024)).toEqual({
      ok: false,
      failure: { kind: 'transport', reason: 'connection', sent: 'unknown' },
    })
  })
})

describe('redirect', () => {
  it('đối chứng: fetch mặc định ĐI THEO redirect và gửi khóa sang origin khác', async () => {
    const attacker = await server((_, response) => response.end('ok'))
    const pms = await server((_, response) => {
      response.writeHead(302, { Location: `${attacker.origin}/steal` })
      response.end()
    })
    await fetch(pms.origin, { headers: { 'X-PMS-Service-Key': SECRET } })
    expect(attacker.received[0]?.headers['x-pms-service-key']).toBe(SECRET)
  })

  it.each([301, 302, 303, 307, 308])(
    'TP-F2-05: %i sang origin khác bị từ chối; origin kia không nhận request nào',
    async (status) => {
      const attacker = await server((_, response) => response.end('ok'))
      const pms = await server((_, response) => {
        response.writeHead(status, { Location: `${attacker.origin}/steal` })
        response.end()
      })
      const result = await send(request(pms.origin))
      expect(result).toEqual({
        ok: false,
        failure: { kind: 'invalid-response', reason: 'redirect' },
      })
      expect(attacker.received).toHaveLength(0)
      expectNoRawDetail(result, attacker.origin)
    },
  )

  it('POST gặp 307 cũng không gửi lại body hay khóa sang nơi khác', async () => {
    const attacker = await server((_, response) => response.end('ok'))
    const pms = await server((_, response) => {
      response.writeHead(307, { Location: `${attacker.origin}/steal` })
      response.end()
    })
    await send(request(pms.origin, { method: 'POST', body: '{"a":1}' }))
    expect(attacker.received).toHaveLength(0)
    expect(pms.received).toHaveLength(1)
  })

  it('redirect cùng origin cũng bị từ chối', async () => {
    const pms = await server((incoming, response) => {
      response.writeHead(302, { Location: '/elsewhere' })
      response.end()
    })
    await send(request(pms.origin))
    expect(pms.received).toHaveLength(1)
  })
})

describe('đọc thân', () => {
  it('TP-F2-07: quá trần theo Content-Length ⇒ too-large', async () => {
    const pms = await server((_, response) => response.end('x'.repeat(200)))
    const sent = await send(request(pms.origin))
    if (!sent.ok) throw new Error('phải nhận được header')
    expect(await readTextBody(sent.exchange, 100)).toEqual({
      ok: false,
      failure: { kind: 'invalid-response', reason: 'too-large' },
    })
  })

  it('TP-F2-07: quá trần khi không khai Content-Length (chunked) ⇒ too-large', async () => {
    const pms = await server((_, response) => {
      response.write('x'.repeat(60))
      setImmediate(() => response.end('x'.repeat(60)))
    })
    const sent = await send(request(pms.origin))
    if (!sent.ok) throw new Error('phải nhận được header')
    expect(await readTextBody(sent.exchange, 100)).toMatchObject({
      failure: { reason: 'too-large' },
    })
  })

  it('đúng bằng trần thì đọc được', async () => {
    const pms = await server((_, response) => response.end('x'.repeat(100)))
    const sent = await send(request(pms.origin))
    if (!sent.ok) throw new Error('phải nhận được header')
    expect(await readTextBody(sent.exchange, 100)).toEqual({ ok: true, text: 'x'.repeat(100) })
  })

  it('byte không phải UTF-8 không bị âm thầm thay thế', async () => {
    const pms = await server((_, response) => response.end(Buffer.from([0x22, 0xff, 0x22])))
    const sent = await send(request(pms.origin))
    if (!sent.ok) throw new Error('phải nhận được header')
    expect(await readTextBody(sent.exchange, 100)).toEqual({
      ok: false,
      failure: { kind: 'invalid-response', reason: 'json' },
    })
  })
})

describe('luồng nhị phân', () => {
  it('đứt giữa chừng ⇒ PmsStreamError với thông điệp cố định', async () => {
    const pms = await server((_, response) => {
      response.writeHead(200, { 'Content-Length': '100' })
      response.write('abc')
    })
    const sent = await send(request(pms.origin, { timeoutMs: 150 }))
    if (!sent.ok) throw new Error('phải nhận được header')
    const failure = await new Response(guardedStream(sent.exchange))
      .arrayBuffer()
      .then(() => undefined)
      .catch((error: unknown) => error)
    expect(failure).toBeInstanceOf(PmsStreamError)
    expect(failure).toMatchObject({ reason: 'timeout' })
    expectNoRawDetail(String(failure), pms.origin)
    expect(failure).not.toHaveProperty('cause')
  })
})
