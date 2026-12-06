// Bộ điều khiển trình duyệt khi mạng hỏng (FE-07/04: TP7-11; AC-F7-13, 16).
import { describe, expect, it, vi } from 'vitest'
import { flowReducer, INITIAL_FLOW } from '../flow/reducer'
import { createFlowStore } from '../flow/store'
import type { BookingHandoff } from '../handoff'
import {
  AUTO_CHECKS,
  awaitingDeposit,
  createCheckout,
  depositWatchKey,
  SUBMIT_TIMEOUT_MS,
} from './checkout'

type Step = unknown | Error | 'hang'

function setup(script: Step[], lock?: (task: () => Promise<void>) => Promise<void>) {
  const store = createFlowStore()
  store.dispatch({
    type: 'quote/received',
    locale: 'vi',
    quote: { quoteId: 'q1', quote: { token: 'sealed' } } as unknown as BookingHandoff,
  })
  for (const [field, value] of [
    ['fullName', 'An'],
    ['email', 'an@example.com'],
    ['phone', '0905123456'],
  ] as const) {
    store.dispatch({ type: 'guest/changed', field, value })
  }
  store.dispatch({ type: 'guest/continued' })
  store.dispatch({ type: 'consent/changed', accepted: true })
  const calls: { path: string; body: Record<string, unknown>; init: RequestInit }[] = []
  const fetcher = vi.fn(async (path: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ path: String(path), body: JSON.parse(init!.body as string), init: init! })
    const step = script.shift() ?? new Error('offline')
    if (step === 'hang') {
      return new Promise<Response>((_resolve, reject) =>
        init!.signal!.addEventListener('abort', () => reject(new Error('aborted'))),
      )
    }
    if (step instanceof Error) throw step
    return typeof step === 'string' ? new Response(step, { status: 502 }) : Response.json(step)
  })
  const sleep = vi.fn(async () => {})
  const checkout = createCheckout({
    store,
    fetcher,
    sleep,
    exclusive: lock ?? ((task) => task()),
  })
  const paths = () => calls.map((call) => call.path.replace('/api/booking/', ''))
  return { store, checkout, calls, paths, sleep }
}

const ready = { status: 'ready', attemptId: 'at1' }
const booked = {
  status: 'booked',
  result: { kind: 'request-received', reference: 'R', expiresAt: '2027-01-01T00:00:00Z' },
}

describe('gửi đặt phòng', () => {
  it('mở lần đặt rồi gửi, trong một khóa; không đưa gì lên URL', async () => {
    const lock = vi.fn((task: () => Promise<void>) => task())
    const { store, checkout, calls, paths } = setup([ready, booked], lock)
    await checkout.submit('vi')
    expect(paths()).toEqual(['attempt', 'submit'])
    expect(lock).toHaveBeenCalledTimes(1)
    expect(calls[0]!.body).toEqual({ token: 'sealed' })
    expect(calls[1]!.body).toEqual({
      attemptId: 'at1',
      locale: 'vi',
      guest: { fullName: 'An', email: 'an@example.com', phone: '0905123456' },
      consent: true,
    })
    expect(calls.every((call) => call.init.cache === 'no-store')).toBe(true)
    expect(store.get().phase).toBe('done')
  })

  it('không mở được lần đặt thì không gửi', async () => {
    const { store, checkout, paths } = setup([new Error('offline')])
    await checkout.submit('vi')
    expect(paths()).toEqual(['attempt'])
    expect(store.get()).toMatchObject({ phase: 'review', notice: { kind: 'unavailable' } })
  })

  it.each([
    ['mất mạng', new Error('offline')],
    ['trang lỗi của proxy', '<html>bad gateway</html>'],
    ['thân lạ', { status: 'ok' }],
    ['thiếu kết quả', { status: 'booked' }],
  ])('gửi mà nhận %s: chưa rõ, tự hỏi %s lần rồi dừng, không tự gửi lại', async (_label, step) => {
    const checks = Array.from({ length: 9 }, () => ({ status: 'pending', attemptId: 'at1' }))
    const { store, checkout, paths, sleep } = setup([ready, step, ...checks])
    await checkout.submit('vi')
    expect(paths()).toEqual(['attempt', 'submit', ...Array(AUTO_CHECKS).fill('status')])
    expect(sleep).toHaveBeenCalledTimes(AUTO_CHECKS)
    expect(store.get()).toMatchObject({ phase: 'unresolved', unresolved: 'pending' })
    // Khách bấm kiểm tra: đúng một lần hỏi.
    await checkout.check('vi')
    expect(paths()).toHaveLength(2 + AUTO_CHECKS + 1)
  })

  it('quá hạn chờ của trình duyệt cũng là chưa rõ', async () => {
    vi.useFakeTimers()
    try {
      const { store, checkout } = setup([ready, 'hang', { status: 'retryable', attemptId: 'at1' }])
      const running = checkout.submit('vi')
      await vi.advanceTimersByTimeAsync(SUBMIT_TIMEOUT_MS)
      await running
      expect(store.get()).toMatchObject({ phase: 'unresolved', unresolved: 'retryable' })
    } finally {
      vi.useRealTimers()
    }
  })

  it('bị giới hạn khi đang hỏi thì ngừng tự hỏi', async () => {
    const { checkout, paths } = setup([
      ready,
      { status: 'unknown' },
      { status: 'limited', retryAfterSeconds: 30 },
    ])
    await checkout.submit('vi')
    expect(paths()).toEqual(['attempt', 'submit', 'status'])
  })

  it('khóa giữa các tab lỗi: trang không kẹt ở "đang gửi"', async () => {
    const { store, checkout, paths } = setup([], () => Promise.reject(new Error('no lock')))
    await checkout.submit('vi')
    expect(paths()).toEqual([])
    expect(store.get().phase).toBe('review')
  })
})

describe('mở lại trang', () => {
  it('hỏi theo cookie (không gửi mã) và đọc kết quả', async () => {
    const { calls } = setup([])
    expect(calls).toHaveLength(0)
    const store = createFlowStore()
    const bodies: unknown[] = []
    const checkout = createCheckout({
      store,
      sleep: async () => {},
      fetcher: async (_path, init) => {
        bodies.push(JSON.parse(init!.body as string))
        return Response.json(booked)
      },
    })
    await checkout.resume('en')
    expect(bodies).toEqual([{ locale: 'en' }])
    expect(store.get().phase).toBe('done')
    expect(flowReducer(INITIAL_FLOW, { type: 'status/started' }).phase).toBe('checking')
  })
})

describe('xem đặt phòng và định dạng lại', () => {
  it('sau "vừa đặt phòng": hỏi đúng một lượt rồi hiện kết quả, không gửi', async () => {
    const { store, checkout, paths } = setup([{ status: 'previous-booked' }, booked])
    await checkout.submit('vi')
    expect(store.get().notice).toEqual({ kind: 'previous-booked' })
    await checkout.showBooked('vi')
    expect(paths()).toEqual(['attempt', 'status'])
    expect(store.get().phase).toBe('done')
  })

  it('đổi ngôn ngữ sau khi xong: đọc lại trạng thái; không đọc được thì chưa xác minh, giữ mã', async () => {
    const approved = {
      status: 'booked',
      result: { kind: 'confirmed', reference: 'R', total: '1', deposit: { state: 'hidden' } },
    }
    const { store, checkout, calls } = setup([ready, booked, new Error('offline'), approved])
    await checkout.refresh('en')
    expect(calls).toHaveLength(0)
    await checkout.submit('vi')
    await checkout.refresh('en')
    expect(store.get()).toMatchObject({ phase: 'done', resultLocale: 'en' })
    expect(store.get().result).toEqual({ kind: 'unverified', reference: 'R' })
    await checkout.refresh('en')
    expect(calls.at(-1)!.body).toEqual({ locale: 'en' })
    expect(store.get().result).toEqual(approved.result)
  })

  it.each([
    ['chưa rõ', { status: 'unknown', attemptId: 'at1' }],
    ['quá giới hạn', { status: 'limited', retryAfterSeconds: 5 }],
    ['không còn lượt đặt', { status: 'none' }],
    [
      'cookie đã thuộc đặt phòng khác',
      { status: 'booked', result: { kind: 'request-received', reference: 'KHÁC' } },
    ],
  ])('đọc lại mà %s: chưa xác minh, không giữ bản cũ, không gửi', async (_, answer) => {
    const { store, checkout, paths } = setup([ready, booked, answer])
    await checkout.submit('vi')
    await checkout.refresh('vi')
    expect(store.get().result).toEqual({ kind: 'unverified', reference: 'R' })
    expect(paths()).toEqual(['attempt', 'submit', 'status'])
  })

  it('đọc lại gặp giới hạn: trả kết quả để thời gian chờ Retry-After dùng chung với bộ tự kiểm tra (PERF-1C)', async () => {
    const { checkout } = setup([ready, booked, { status: 'limited', retryAfterSeconds: 9 }, booked])
    await checkout.submit('vi')
    expect(await checkout.refresh('vi')).toEqual({ kind: 'limited', retryAfterSeconds: 9 })
    expect(await checkout.refresh('vi')).toBeUndefined()
  })

  it('đọc lại nhiều lần cùng lúc chỉ một lượt hỏi', async () => {
    const { checkout, paths } = setup([ready, booked, booked])
    await checkout.submit('vi')
    await Promise.all([checkout.refresh('en'), checkout.refresh('en')])
    expect(paths()).toEqual(['attempt', 'submit', 'status'])
  })

  it('bấm lặp chỉ mở một lượt', async () => {
    const { checkout, paths } = setup([ready, booked])
    await Promise.all([checkout.submit('vi'), checkout.submit('vi')])
    expect(paths()).toEqual(['attempt', 'submit'])
  })
})

// PMS-WEB-03: phản hồi gửi đặt phòng không có mã QR; đặt phòng đang chờ cọc hỏi trạng thái hiện tại đúng một lần.
describe('mã QR sau khi đặt phòng (PMS-WEB-03)', () => {
  const required = (extra: Record<string, unknown> = {}) => ({
    state: 'required' as const,
    status: 'AWAITING_DEPOSIT' as const,
    amount: '990.000 ₫',
    deadlineAt: '2026-09-02T09:30:00Z',
    graceEndsAt: '2026-09-02T10:00:00Z',
    timeZone: 'Asia/Ho_Chi_Minh',
    transferReference: 'REF',
    recipient: { bankName: 'B', accountNumber: '1', accountHolder: 'H' },
    ...extra,
  })
  const confirmed = (deposit: unknown, reference = 'R') => ({
    status: 'booked',
    result: { kind: 'confirmed', reference, total: '3.300.000 ₫', deposit },
  })
  const withQr = confirmed(
    required({ received: '0 ₫', outstanding: '990.000 ₫', qrPayload: 'SYNTHETIC-PAYLOAD' }),
  )

  it('đặt phòng chờ cọc: một lượt hỏi trạng thái, kết quả mới có mã; kỳ vọng ở lại, không gửi lần hai', async () => {
    const { store, checkout, paths, calls } = setup([ready, confirmed(required()), withQr])
    await checkout.submit('vi')
    expect(paths()).toEqual(['attempt', 'submit', 'status'])
    expect(calls[2]!.body).toEqual({ locale: 'vi' })
    expect(store.get().phase).toBe('done')
    expect(store.get().result).toEqual(withQr.result)
    expect(paths().filter((path) => path === 'submit')).toHaveLength(1)
  })

  it('kết quả vừa gửi không bao giờ có mã (mã chỉ đến từ lượt hỏi trạng thái)', async () => {
    const { store, checkout } = setup([ready, confirmed(required()), new Error('offline')])
    await checkout.submit('vi')
    const { result } = store.get()
    expect(JSON.stringify(result)).not.toContain('qrPayload')
  })

  it.each([
    ['không đọc được (mạng)', new Error('offline')],
    ['quá giới hạn', { status: 'limited', retryAfterSeconds: 5 }],
    ['chưa rõ', { status: 'unknown', attemptId: 'at1' }],
    ['chưa xác minh', { status: 'booked', result: { kind: 'unverified', reference: 'R' } }],
    ['đặt phòng khác', confirmed(required({ qrPayload: 'LẠ' }), 'KHÁC')],
    [
      'không còn ở trạng thái đã xác nhận',
      { status: 'booked', result: { kind: 'lifecycle', reference: 'R' } },
    ],
  ])(
    'hỏi trạng thái %s: giữ nguyên kết quả đặt phòng đã có, không mã, không hỏi lại',
    async (_, answer) => {
      const sent = confirmed(required())
      const { store, checkout, paths } = setup([ready, sent, answer])
      await checkout.submit('vi')
      expect(store.get().phase).toBe('done')
      expect(store.get().result).toEqual(sent.result)
      expect(paths()).toEqual(['attempt', 'submit', 'status'])
    },
  )

  it('đặt phòng đã xác nhận nhưng không chờ cọc: không hỏi thêm', async () => {
    for (const deposit of [
      { state: 'none' },
      { state: 'unknown' },
      { state: 'hidden' },
      required({ status: 'CANCEL_PENDING' }),
      { state: 'paid', amount: '1', received: '1' },
    ]) {
      const { checkout, paths } = setup([ready, confirmed(deposit)])
      await checkout.submit('vi')
      expect(paths()).toEqual(['attempt', 'submit'])
    }
  })

  it('yêu cầu đặt phòng (Request): không hỏi thêm', async () => {
    const { checkout, paths } = setup([ready, booked])
    await checkout.submit('vi')
    expect(paths()).toEqual(['attempt', 'submit'])
  })

  it('khách đổi ngôn ngữ trong lúc chờ: bản đọc cũ bị bỏ, không ghi đè', async () => {
    const sent = confirmed(required())
    const { store, checkout } = setup([ready, sent, withQr])
    const submitting = checkout.submit('vi')
    // Kết quả đổi (đọc lại theo ngôn ngữ khác) trước khi bản đọc QR về.
    const unsubscribe = store.subscribe(() => {
      if (store.get().phase === 'done' && store.get().result?.kind === 'confirmed') {
        store.dispatch({
          type: 'result/refreshed',
          result: { kind: 'unverified', reference: 'R' },
          locale: 'en',
        })
        unsubscribe()
      }
    })
    await submitting
    expect(store.get().result).toEqual({ kind: 'unverified', reference: 'R' })
  })

  it('mở lại trang: trạng thái đọc về đã có mã; không gọi thêm', async () => {
    const store = createFlowStore()
    const bodies: unknown[] = []
    const checkout = createCheckout({
      store,
      sleep: async () => {},
      fetcher: async (_path, init) => {
        bodies.push(JSON.parse(init!.body as string))
        return Response.json(withQr)
      },
    })
    await checkout.resume('vi')
    expect(bodies).toEqual([{ locale: 'vi' }])
    expect(store.get().result).toEqual(withQr.result)
  })

  it('đổi ngôn ngữ rồi đọc lại không đọc được: mã biến mất (không giữ bản cũ)', async () => {
    const { store, checkout } = setup([ready, confirmed(required()), withQr, new Error('offline')])
    await checkout.submit('vi')
    await checkout.refresh('en')
    expect(store.get().result).toEqual({ kind: 'unverified', reference: 'R' })
    expect(JSON.stringify(store.get().result)).not.toContain('qrPayload')
  })
})

// PMS-SEPAY D8, M6: lần TỰ kiểm tra cọc của trang kết quả. Chỉ đọc, không đối soát, không gia hạn cookie.
describe('tự kiểm tra cọc (PMS-SEPAY M6)', () => {
  const required = (extra: Record<string, unknown> = {}) => ({
    state: 'required' as const,
    status: 'AWAITING_DEPOSIT' as const,
    amount: '20.000 ₫',
    received: '0 ₫',
    outstanding: '20.000 ₫',
    deadlineAt: '2026-12-05T09:30:00Z',
    graceEndsAt: '2026-12-05T10:00:00Z',
    timeZone: 'Asia/Ho_Chi_Minh',
    transferReference: 'JX0V7BTTFY',
    qrPayload: 'SYNTHETIC-PAYLOAD-20000',
    recipient: { bankName: 'MB', accountNumber: '1', accountHolder: 'H' },
    ...extra,
  })
  const confirmed = (deposit: unknown, reference = 'JX0V7BTTFY') => ({
    status: 'booked',
    result: { kind: 'confirmed', reference, total: '500.000 ₫', deposit },
  })
  const awaiting = confirmed(required())

  /** Trang kết quả mở lại, đã có trạng thái hiện tại đang chờ cọc. */
  async function shown(script: Step[]) {
    const env = setup([awaiting, ...script])
    env.store.reset()
    await env.checkout.resume('vi')
    env.calls.length = 0
    return env
  }

  it('chỉ đặt phòng đã xác nhận, cọc đang chờ và vừa đọc trạng thái hiện tại mới được tự kiểm tra', () => {
    expect(awaitingDeposit(awaiting.result as never)).toBe(true)
    expect(awaitingDeposit(confirmed(required({ status: 'GRACE' })).result as never)).toBe(true)
    for (const deposit of [
      required({ status: 'CANCEL_PENDING' }),
      // Phản hồi lúc gửi: chưa có số còn thiếu.
      required({ outstanding: undefined, received: undefined }),
      { state: 'paid', amount: '1', received: '1' },
      { state: 'none' },
      { state: 'unknown' },
    ]) {
      expect(awaitingDeposit(confirmed(deposit).result as never)).toBe(false)
    }
    expect(awaitingDeposit({ kind: 'unverified', reference: 'R' })).toBe(false)
  })

  it('khóa phiên xem theo mã đặt phòng; không có khi chưa xong hoặc không chờ cọc', async () => {
    const { store } = await shown([])
    expect(depositWatchKey(store.get())).toBe('result:JX0V7BTTFY')
    expect(depositWatchKey(INITIAL_FLOW)).toBeUndefined()
  })

  it('một lời đọc "watch", không attemptId; vẫn chờ cọc thì tiếp tục', async () => {
    const { store, checkout, calls } = await shown([awaiting])
    expect(await checkout.poll('vi')).toEqual({ kind: 'continue' })
    expect(calls.map((call) => [call.path, call.body])).toEqual([
      ['/api/booking/status', { locale: 'vi', watch: true }],
    ])
    expect(store.get().result).toEqual(awaiting.result)
  })

  it('cọc một phần: số tiền và mã QR mới thay tại chỗ, mã chuyển khoản giữ nguyên', async () => {
    const partial = confirmed(
      required({ received: '5.000 ₫', outstanding: '15.000 ₫', qrPayload: 'SYNTHETIC-15000' }),
    )
    const { store, checkout } = await shown([partial])
    expect(await checkout.poll('vi')).toEqual({ kind: 'continue' })
    const { result } = store.get()
    expect(result).toEqual(partial.result)
    expect(result?.kind === 'confirmed' && result.deposit.state === 'required').toBe(true)
  })

  it('đủ cọc: hiện "đã đặt cọc" và dừng', async () => {
    const paid = confirmed({ state: 'paid', amount: '20.000 ₫', received: '20.000 ₫' })
    const { store, checkout } = await shown([paid])
    expect(await checkout.poll('vi')).toEqual({ kind: 'settled' })
    expect(store.get().result).toEqual(paid.result)
    expect(JSON.stringify(store.get().result)).not.toContain('qrPayload')
  })

  it('đã hủy vì quá hạn cọc: hiện trạng thái PMS và dừng', async () => {
    const cancelled = {
      status: 'booked',
      result: {
        kind: 'lifecycle',
        status: 'CANCELLED',
        reference: 'JX0V7BTTFY',
        total: '500.000 ₫',
        deposit: { state: 'timed-out', amount: '20.000 ₫', received: '0 ₫' },
      },
    }
    const { store, checkout } = await shown([cancelled])
    expect(await checkout.poll('vi')).toEqual({ kind: 'settled' })
    expect(store.get().result).toEqual(cancelled.result)
  })

  it.each([
    ['mất mạng', new Error('offline'), { kind: 'failed' }],
    ['lỗi máy chủ', 'Bad gateway', { kind: 'failed' }],
    [
      'không đọc được PMS',
      { status: 'booked', result: { kind: 'unverified', reference: 'JX0V7BTTFY' } },
      { kind: 'failed' },
    ],
    ['hết phiên xem kết quả', { status: 'none' }, { kind: 'failed' }],
    ['cookie nay của đặt phòng khác', confirmed(required(), 'KHAC123456'), { kind: 'failed' }],
    [
      'bị giới hạn',
      { status: 'limited', retryAfterSeconds: 30 },
      { kind: 'limited', retryAfterSeconds: 30 },
    ],
  ])(
    '%s: giữ đặt phòng và thông tin cọc, bỏ mã QR, dừng; không nói đã trả hay chưa',
    async (_, answer, tick) => {
      const { store, checkout } = await shown([answer])
      expect(await checkout.poll('vi')).toEqual(tick)
      const { phase, result } = store.get()
      expect(phase).toBe('done')
      expect(result?.kind).toBe('confirmed')
      if (result?.kind !== 'confirmed' || result.deposit.state !== 'required') throw new Error()
      expect(result.reference).toBe('JX0V7BTTFY')
      expect(result.deposit.outstanding).toBe('20.000 ₫')
      expect(result.deposit.transferReference).toBe('JX0V7BTTFY')
      expect(result.deposit.qrPayload).toBeUndefined()
    },
  )

  it('không còn chờ cọc hoặc đang đọc lại theo ngôn ngữ khác: không gửi gì', async () => {
    const { checkout, calls } = await shown([])
    expect(await checkout.poll('en')).toEqual({ kind: 'skipped' })
    expect(calls).toHaveLength(0)
    const idle = setup([])
    expect(await idle.checkout.poll('vi')).toEqual({ kind: 'settled' })
    expect(idle.calls).toHaveLength(0)
  })

  it('khách đang bấm kiểm tra: lần tự đọc nhường, không chồng request', async () => {
    const { checkout, calls } = await shown(['hang'])
    const manual = checkout.refresh('vi')
    expect(await checkout.poll('vi')).toEqual({ kind: 'skipped' })
    expect(calls.filter((call) => call.body.watch)).toHaveLength(0)
    void manual
  })

  it('kết quả bị thay trong lúc chờ (đổi ngôn ngữ): bản đọc tự động bị bỏ', async () => {
    const { store, checkout } = await shown([
      confirmed(required({ received: '5.000 ₫', outstanding: '15.000 ₫' })),
    ])
    const polling = checkout.poll('vi')
    store.dispatch({
      type: 'result/refreshed',
      result: { kind: 'unverified', reference: 'JX0V7BTTFY' },
      locale: 'en',
    })
    expect(await polling).toEqual({ kind: 'continue' })
    expect(store.get().result).toEqual({ kind: 'unverified', reference: 'JX0V7BTTFY' })
  })

  it('không bao giờ gửi lại đặt phòng hay đối soát', async () => {
    const { checkout, paths } = await shown([awaiting, new Error('offline')])
    await checkout.poll('vi')
    await checkout.poll('vi')
    // Chỉ đọc trạng thái; việc dừng sau lỗi thuộc bộ tự kiểm tra (deposit-watch).
    expect(paths()).toEqual(['status', 'status'])
  })
})
