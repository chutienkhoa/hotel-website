// Máy trạng thái và bộ nhớ trang của luồng đặt phòng (FE-07/04: TP7-02; AC-F7-05, 07, 10, 13, 15, 16).
import { describe, expect, it, vi } from 'vitest'
import type { StatusResponse, SubmitResponse } from '../checkout-model'
import type { BookingHandoff } from '../handoff'
import {
  bookingPending,
  canCheck,
  canSubmit,
  flowReducer,
  formLocked,
  INITIAL_FLOW,
  outcomeScreen,
  type FlowEvent,
  type FlowState,
} from './reducer'
import { createFlowStore } from './store'

const handoff = (quoteId: string) => ({ quoteId }) as unknown as BookingHandoff
const run = (events: FlowEvent[], from: FlowState = INITIAL_FLOW) =>
  events.reduce(flowReducer, from)

const typed: FlowEvent[] = [
  { type: 'guest/changed', field: 'fullName', value: ' An ' },
  { type: 'guest/changed', field: 'email', value: 'an@example.com' },
  { type: 'guest/changed', field: 'phone', value: '0905 123 456' },
]
const reviewing = run([
  { type: 'locale/entered', locale: 'vi' },
  { type: 'quote/received', quote: handoff('q1'), locale: 'vi' },
  ...typed,
  { type: 'guest/continued' },
])
const sending = run(
  [{ type: 'consent/changed', accepted: true }, { type: 'submit/started' }],
  reviewing,
)
const opened = flowReducer(sending, {
  type: 'attempt/answered',
  response: { status: 'ready', attemptId: 'at1' },
})
const answered = (response: SubmitResponse, from = opened) =>
  flowReducer(from, { type: 'submit/answered', response })
const asked = (response: StatusResponse, from: FlowState) =>
  run([{ type: 'status/started' }, { type: 'status/answered', response }], from)
const uncertain = answered({ status: 'unknown' })
const result = {
  kind: 'confirmed',
  reference: 'R',
  total: '1',
  deposit: { state: 'none' },
} as const

describe('nhập và xem lại', () => {
  it('thiếu thông tin thì ở lại, lỗi theo ô; lỗi chỉ mất khi ô đã hợp lệ', () => {
    const state = run([
      { type: 'quote/received', quote: handoff('q1'), locale: 'vi' },
      { type: 'guest/continued' },
    ])
    expect(state.phase).toBe('editing')
    expect(Object.keys(state.errors)).toEqual(['fullName', 'email', 'phone'])
    const partial = flowReducer(state, { type: 'guest/changed', field: 'email', value: 'a' })
    expect(partial.errors).toMatchObject({ email: 'invalid', fullName: 'required' })
    const fixed = flowReducer(partial, {
      type: 'guest/changed',
      field: 'email',
      value: 'a@example.com',
    })
    expect(Object.keys(fixed.errors)).toEqual(['fullName', 'phone'])
  })

  it('ô chưa báo lỗi thì không kiểm lúc đang gõ; rời ô mới kiểm', () => {
    const half = run([{ type: 'guest/changed', field: 'phone', value: '123123123123aaa' }])
    expect(half.errors).toEqual({})
    const left = flowReducer(half, { type: 'guest/blurred', field: 'phone' })
    expect(left.errors).toEqual({ phone: 'invalid' })
    expect(flowReducer(left, { type: 'guest/blurred', field: 'phone' })).toBe(left)
    expect(run([{ type: 'guest/blurred', field: 'email' }], left).errors).toEqual({
      phone: 'invalid',
      email: 'required',
    })
    expect(run([{ type: 'guest/blurred', field: 'notes' }]).errors).toEqual({})
  })

  it('rời ô không xóa lỗi PMS trả về; biểu mẫu đã khóa thì không thêm lỗi', () => {
    const refused = answered({ status: 'invalid', fields: { phone: 'invalid' } })
    expect(flowReducer(refused, { type: 'guest/blurred', field: 'phone' })).toBe(refused)
    expect(flowReducer(sending, { type: 'guest/blurred', field: 'phone' })).toBe(sending)
  })

  it('thông tin sai ở bất kỳ ô bắt buộc nào thì không sang bước xem lại', () => {
    for (const [field, value] of [
      ['fullName', 'n'.repeat(101)],
      ['email', 'a b@example.com'],
      ['phone', '123123123123aaa'],
    ] as const) {
      const state = run([{ type: 'guest/changed', field, value }, { type: 'guest/continued' }], {
        ...reviewing,
        phase: 'editing',
      })
      expect(state.phase).toBe('editing')
      expect(Object.keys(state.errors)).toEqual([field])
    }
  })

  it('không có báo giá thì không sang bước xem lại', () => {
    expect(run([...typed, { type: 'guest/continued' }]).phase).toBe('editing')
  })

  it('chỉ gửi được khi đã đồng ý', () => {
    expect(reviewing.phase).toBe('review')
    expect(canSubmit(reviewing)).toBe(false)
    expect(flowReducer(reviewing, { type: 'submit/started' })).toBe(reviewing)
    expect(sending).toMatchObject({
      phase: 'submitting',
      sent: { guest: { fullName: 'An', phone: '0905123456' }, quote: { quoteId: 'q1' } },
    })
    expect(formLocked(sending)).toBe(true)
    expect(canSubmit(sending)).toBe(false)
  })

  it('giữ báo giá vừa bị thay; bỏ báo giá hoặc đổi ngôn ngữ rồi nhận mới thì không còn', () => {
    const next: FlowEvent = { type: 'quote/received', quote: handoff('q2'), locale: 'vi' }
    expect(run([next], reviewing).replaced?.quoteId).toBe('q1')
    expect(run([{ type: 'quote/dropped' }, next], reviewing).replaced).toBeUndefined()
    const english = run(
      [
        { type: 'locale/entered', locale: 'en' },
        { ...next, locale: 'en' },
      ],
      reviewing,
    )
    expect(english.replaced).toBeUndefined()
  })

  it('báo giá mới đòi đồng ý lại', () => {
    const state = run(
      [
        { type: 'consent/changed', accepted: true },
        { type: 'quote/received', quote: handoff('q2'), locale: 'vi' },
      ],
      reviewing,
    )
    expect(state).toMatchObject({ phase: 'review', consent: false })
  })

  it('đổi ngôn ngữ giữ thông tin khách, bỏ báo giá và đồng ý (D5)', () => {
    const state = run(
      [
        { type: 'consent/changed', accepted: true },
        { type: 'locale/entered', locale: 'en' },
      ],
      reviewing,
    )
    expect(state).toMatchObject({
      phase: 'editing',
      quote: undefined,
      consent: false,
      guest: { email: 'an@example.com' },
    })
  })
})

describe('dữ liệu cho trang đặt phòng (M2)', () => {
  const quoted = {
    quoteId: 'q1',
    stay: { checkIn: '2027-01-01', checkOut: '2027-01-02', adults: 2, children: 0 },
    rooms: [{ slug: 'double-room', quantity: 1 }],
  } as unknown as BookingHandoff
  const image = { src: '/media/room-types/double-room/1?v=1', alt: 'Phòng đôi' }
  const received = flowReducer(INITIAL_FLOW, {
    type: 'quote/received',
    locale: 'vi',
    quote: quoted,
    facts: { 'double-room': { capacity: 2, area: 24, image, description: 'Mô tả' } },
  })

  it('nhớ tiêu chí và phòng của báo giá; báo giá mới không có dữ liệu phòng thì giữ cái đã biết', () => {
    expect(received.last).toEqual({ stay: quoted.stay, rooms: quoted.rooms })
    const again = flowReducer(received, { type: 'quote/received', locale: 'vi', quote: quoted })
    expect(again.facts).toEqual(received.facts)
  })

  it('đổi ngôn ngữ: giữ phần không theo ngôn ngữ, bỏ mô tả; vẫn nhớ lượt đang làm', () => {
    const state = flowReducer(flowReducer(received, { type: 'locale/entered', locale: 'vi' }), {
      type: 'locale/entered',
      locale: 'en',
    })
    expect(state.quote).toBeUndefined()
    expect(state.last).toEqual(received.last)
    expect(state.facts).toEqual({ 'double-room': { capacity: 2, area: 24, image } })
  })

  it('bỏ báo giá (đổi tiêu chí) thì không còn nhớ lượt đó, kể cả sau khi đổi ngôn ngữ', () => {
    const switched = flowReducer(received, { type: 'locale/entered', locale: 'en' })
    expect(flowReducer(switched, { type: 'quote/dropped' }).last).toBeUndefined()
    expect(flowReducer(INITIAL_FLOW, { type: 'quote/dropped' })).toBe(INITIAL_FLOW)
  })
})

describe('trả lời của server', () => {
  it('thành công: xong, xóa dữ liệu khách khỏi bộ nhớ, không gửi lại được', () => {
    const done = answered({ status: 'booked', result })
    expect(done).toMatchObject({ phase: 'done', result, guest: { email: '', fullName: '' } })
    expect(done.quote).toBeUndefined()
    expect(done.sent).toBeUndefined()
    expect(canSubmit(done)).toBe(false)
    expect(flowReducer(done, { type: 'submit/started' })).toBe(done)
    expect(canCheck(done)).toBe(false)
  })

  it('từ chối: giữ thông tin khách, bỏ báo giá đã dùng, đòi đồng ý lại', () => {
    const refused = answered({ status: 'refused', refusal: { reason: 'sold-out' } })
    expect(refused).toMatchObject({
      phase: 'editing',
      quote: undefined,
      consent: false,
      guest: { email: 'an@example.com' },
      notice: { kind: 'refused', refusal: { reason: 'sold-out' } },
    })
  })

  it('lỗi ô từ PMS về bước nhập; ngày đã qua đòi báo giá mới', () => {
    expect(answered({ status: 'invalid', fields: { phone: 'invalid' } })).toMatchObject({
      phase: 'editing',
      errors: { phone: 'invalid' },
      quote: { quoteId: 'q1' },
    })
    expect(answered({ status: 'invalid', fields: {}, stay: 'past' })).toMatchObject({
      quote: undefined,
      notice: { kind: 'stay-past' },
    })
    expect(answered({ status: 'invalid', fields: {} })).toMatchObject({
      phase: 'review',
      notice: { kind: 'unavailable' },
    })
  })

  it.each<SubmitResponse>([
    { status: 'closed' },
    { status: 'unavailable' },
    { status: 'limited', retryAfterSeconds: 5 },
  ])('lần đầu chưa được xử lý (%o): về bước xem lại, giữ nội dung', (response) => {
    const state = answered(response)
    expect(state).toMatchObject({ phase: 'review', consent: true, sent: undefined })
    expect(state.notice).toBeDefined()
    expect(canSubmit(state)).toBe(true)
  })

  it('chưa rõ: khóa biểu mẫu, không gửi lại cho tới khi server cho phép', () => {
    expect(uncertain).toMatchObject({ phase: 'unresolved', unresolved: 'unknown' })
    expect(formLocked(uncertain)).toBe(true)
    expect(canSubmit(uncertain)).toBe(false)
    expect(
      flowReducer(uncertain, { type: 'guest/changed', field: 'email', value: 'b@example.com' }),
    ).toBe(uncertain)
    expect(flowReducer(uncertain, { type: 'flow/reset' })).toBe(uncertain)
    // Báo giá khác tới trong lúc chờ không thay nội dung đã gửi.
    const other = flowReducer(uncertain, {
      type: 'quote/received',
      quote: handoff('q2'),
      locale: 'vi',
    })
    expect(other.sent?.quote?.quoteId).toBe('q1')
    expect(canSubmit(other)).toBe(false)
  })

  it('được gửi lại: đúng nội dung cũ; gửi lại thất bại vẫn là chưa rõ', () => {
    const retryable = asked({ status: 'retryable', attemptId: 'at1' }, uncertain)
    expect(canSubmit(retryable)).toBe(true)
    const again = flowReducer(retryable, { type: 'submit/started' })
    expect(again.sent).toBe(retryable.sent)
    expect(answered({ status: 'closed' }, again)).toMatchObject({
      phase: 'unresolved',
      unresolved: 'retryable',
      notice: { kind: 'closed' },
    })
  })

  it('lần đặt bị thay hoặc mất cookie khi chưa rõ: không còn cách hỏi, không gửi lại', () => {
    for (const status of ['superseded', 'none'] as const) {
      const lost = asked({ status }, uncertain)
      expect(lost).toMatchObject({ phase: 'unresolved', unresolved: 'lost' })
      expect(canCheck(lost)).toBe(false)
      expect(canSubmit(lost)).toBe(false)
    }
    expect(answered({ status: 'superseded' })).toMatchObject({
      phase: 'review',
      notice: { kind: 'superseded' },
    })
  })

  it('kết luận không đặt được: về bước nhập với thông tin còn nguyên', () => {
    expect(asked({ status: 'not-booked' }, uncertain)).toMatchObject({
      phase: 'editing',
      sent: undefined,
      quote: undefined,
      guest: { email: 'an@example.com' },
      notice: { kind: 'new-quote', reason: 'not-booked' },
    })
  })

  it('kiểm trạng thái thất bại giữ nguyên "chưa rõ"', () => {
    expect(asked({ status: 'unavailable' }, uncertain)).toMatchObject({
      phase: 'unresolved',
      unresolved: 'unknown',
    })
  })

  it('vừa đặt phòng: muốn đặt thêm phải xác nhận', () => {
    const blocked = flowReducer(sending, {
      type: 'attempt/answered',
      response: { status: 'previous-booked' },
    })
    expect(blocked).toMatchObject({ phase: 'review', acknowledged: false })
    expect(flowReducer(blocked, { type: 'previous/acknowledged' }).acknowledged).toBe(true)
  })

  it('lần trước còn dở: chờ lần đó, không gửi nội dung mới vào nó', () => {
    const waiting = flowReducer(sending, {
      type: 'attempt/answered',
      response: { status: 'pending' },
    })
    expect(waiting).toMatchObject({ phase: 'unresolved', unresolved: 'pending', sent: {} })
    const old = asked({ status: 'retryable', attemptId: 'old' }, waiting)
    expect(old.sent).toEqual({ attemptId: 'old' })
    expect(canSubmit(old)).toBe(false)
  })

  it('mở lại trang: không có gì thì giữ nguyên; có lần chưa rõ thì chỉ được hỏi', () => {
    expect(asked({ status: 'none' }, INITIAL_FLOW)).toMatchObject({ phase: 'editing' })
    expect(asked({ status: 'booked', result }, INITIAL_FLOW).phase).toBe('done')
    const pending = asked({ status: 'pending', attemptId: 'at9' }, INITIAL_FLOW)
    expect(pending).toMatchObject({ phase: 'unresolved', sent: { attemptId: 'at9' } })
    expect(canSubmit(pending)).toBe(false)
    expect(formLocked(pending)).toBe(false)
  })

  it('trả lời tới muộn (không đúng bước) bị bỏ qua', () => {
    expect(
      flowReducer(reviewing, { type: 'submit/answered', response: { status: 'unknown' } }),
    ).toBe(reviewing)
    expect(flowReducer(reviewing, { type: 'status/answered', response: { status: 'none' } })).toBe(
      reviewing,
    )
  })
})

describe('bộ nhớ trang', () => {
  it('báo thay đổi; server không ghi được (không lẫn dữ liệu giữa các khách)', () => {
    const store = createFlowStore()
    const listener = vi.fn()
    store.subscribe(listener)
    store.dispatch({ type: 'guest/changed', field: 'fullName', value: 'An' })
    store.dispatch({ type: 'review/left' })
    expect(listener).toHaveBeenCalledTimes(1)
    expect(store.get().guest.fullName).toBe('An')
    const server = createFlowStore(() => false)
    server.dispatch({ type: 'guest/changed', field: 'fullName', value: 'An' })
    expect(server.get()).toBe(INITIAL_FLOW)
  })
})

describe('sau lượt gửi (M4, M5)', () => {
  const stay = { checkIn: '2027-01-01', checkOut: '2027-01-02', adults: 2, children: 0 }
  const full = (quoteId: string, quantity = 1) =>
    ({ quoteId, stay, rooms: [{ slug: 'double-room', quantity }] }) as unknown as BookingHandoff
  const facts = { 'double-room': { capacity: 2 } }
  const ready: FlowEvent[] = [
    { type: 'locale/entered', locale: 'vi' },
    { type: 'quote/received', quote: full('q1'), locale: 'vi', facts },
    ...typed,
    { type: 'guest/continued' },
    { type: 'consent/changed', accepted: true },
    { type: 'submit/started' },
    { type: 'attempt/answered', response: { status: 'ready', attemptId: 'at1' } },
  ]
  const sent = run(ready)
  const reply = (response: SubmitResponse, from = sent) =>
    flowReducer(from, { type: 'submit/answered', response, locale: 'vi' })
  const refused = reply({ status: 'refused', refusal: { reason: 'price-changed' } })
  const renewed = (quote: BookingHandoff, from = refused) =>
    flowReducer(from, { type: 'quote/received', quote, locale: 'vi' })

  it('từ chối: giữ báo giá đã gửi để so sánh; báo giá mới cho đúng kỳ nghỉ đó về bước xem lại, chưa đồng ý', () => {
    expect(refused.replaced?.quoteId).toBe('q1')
    const next = renewed(full('q2'))
    expect(next).toMatchObject({ phase: 'review', consent: false, notice: undefined })
    expect(next.replaced?.quoteId).toBe('q1')
    expect(next.sent).toBeUndefined()
    expect(canSubmit(next)).toBe(false)
  })

  it('chọn khác đi thì không tự về bước xem lại; đổi ngôn ngữ bỏ báo giá dùng để so', () => {
    expect(renewed(full('q2', 2)).phase).toBe('editing')
    expect(flowReducer(refused, { type: 'locale/entered', locale: 'en' }).replaced).toBeUndefined()
    const switched = flowReducer(sent, { type: 'locale/entered', locale: 'en' })
    expect(
      reply({ status: 'refused', refusal: { reason: 'sold-out' } }, switched).replaced,
    ).toBeUndefined()
  })

  it('thành công: giữ kỳ nghỉ đã gửi và dữ liệu phòng, xóa thông tin khách và lần gửi', () => {
    const done = reply({ status: 'booked', result })
    expect(done).toMatchObject({
      phase: 'done',
      resultLocale: 'vi',
      booked: { quote: { quoteId: 'q1' }, locale: 'vi' },
      facts,
      guest: { fullName: '', email: '', phone: '', notes: '' },
    })
    expect(JSON.stringify(done)).not.toContain('an@example.com')
    expect(done.sent).toBeUndefined()
    expect(done.replaced).toBeUndefined()
    // Lượt đặt mới bắt đầu bằng báo giá mới, bộ nhớ sạch.
    const next = renewed(full('q9'), done)
    expect(next.phase).toBe('editing')
    expect(next.booked).toBeUndefined()
  })

  it('sau khi tải lại: kết quả không kèm kỳ nghỉ', () => {
    const state = asked({ status: 'booked', result }, INITIAL_FLOW)
    expect(state.booked).toBeUndefined()
  })

  it('đổi ngôn ngữ đánh dấu kết quả phải đọc lại; bản đọc lại không kèm kỳ nghỉ cũ', () => {
    const done = flowReducer(reply({ status: 'booked', result }), {
      type: 'locale/entered',
      locale: 'en',
    })
    expect(done.resultLocale).toBeUndefined()
    const read = flowReducer(done, {
      type: 'result/refreshed',
      result: { kind: 'unverified' },
      locale: 'en',
    })
    expect(read).toMatchObject({ phase: 'done', resultLocale: 'en', booked: undefined })
  })

  it('định dạng lại kết quả chỉ khi đã xong', () => {
    const event: FlowEvent = { type: 'result/refreshed', result, locale: 'en' }
    expect(flowReducer(reply({ status: 'booked', result }), event).resultLocale).toBe('en')
    expect(flowReducer(sent, event)).toBe(sent)
  })

  it('hỏi mà trình duyệt không có lượt đặt nào: trang kết quả trống', () => {
    expect(asked({ status: 'none' }, INITIAL_FLOW).notice).toEqual({ kind: 'no-booking' })
  })

  it('vừa đặt phòng: không gửi được cho tới khi khách đặt thêm, hoặc xem lại đặt phòng đó', () => {
    const blocked = flowReducer(sending, {
      type: 'attempt/answered',
      response: { status: 'previous-booked' },
    })
    expect(canSubmit(blocked)).toBe(false)
    expect(canSubmit(flowReducer(blocked, { type: 'previous/acknowledged' }))).toBe(true)
    const looking = flowReducer(blocked, { type: 'result/requested' })
    expect(looking).toMatchObject({ phase: 'checking', consent: false, sent: undefined })
    expect(flowReducer(reviewing, { type: 'result/requested' })).toBe(reviewing)
  })

  it('màn đang hiện và khóa nút đặt phòng ở header (G5-Q12)', () => {
    const unclear = reply({ status: 'unknown' })
    const checking = flowReducer(unclear, { type: 'status/started' })
    const fresh = flowReducer(INITIAL_FLOW, { type: 'status/started' })
    const done = reply({ status: 'booked', result })
    expect(
      [INITIAL_FLOW, reviewing, sent, fresh, unclear, checking, done, refused].map((state) => [
        outcomeScreen(state),
        bookingPending(state),
      ]),
    ).toEqual([
      [undefined, false],
      [undefined, false],
      ['sending', true],
      ['checking', true],
      ['recovery', true],
      ['recovery', true],
      ['booked', false],
      [undefined, false],
    ])
  })
})
