// Đang gửi, kết quả, chưa rõ, từ chối và trạng thái trống (FE-07 M4, M5; TP7-22…25; AC-F7-09…15).
import { fireEvent, screen, within } from '@testing-library/react'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  BookingResultView,
  DepositView,
  StatusResponse,
  SubmitResponse,
} from '@/features/booking/checkout-model'
import { deadlineIn } from '@/features/booking/client/countdown'
import { flowStore } from '@/features/booking/flow/store'
import { toHandoff } from '@/features/booking/handoff'
import type { QuoteView } from '@/features/booking/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { stubTurnstileWidget } from '@/test/turnstile'
import { setLocation } from '@/test/navigation-mock'
import { ResultView } from './ResultView'
import { ReviewView, type ReviewViewProps } from './ReviewView'

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
vi.mock('next/navigation', async () => ({
  ...(await import('@/test/navigation-mock')).navigationModule,
  useRouter: () => router,
}))

const { checkout } = MESSAGES.vi.booking
const stay = { checkIn: '2027-03-05', checkOut: '2027-03-06', adults: 2, children: 0 }
const rooms = [{ slug: 'double-room', quantity: 1 }]
const quote: QuoteView = {
  quoteId: 'q1',
  token: 'sealed',
  secondsLeft: 900,
  bookingMode: 'INSTANT',
  lines: [
    {
      slug: 'double-room',
      name: 'Phòng đôi',
      quantity: 1,
      nights: [{ date: '2027-03-05', rate: '1200000', price: '1.200.000 ₫' }],
    },
  ],
  total: '1.200.000 ₫',
  cancellation: { revision: 3, text: 'Hủy trước 24 giờ: miễn phí.' },
  originals: [],
  deposit: {
    policyRevision: 1,
    required: false,
    none: true,
    deadlineHours: 24,
    text: 'Không yêu cầu đặt cọc.',
  },
}
const props: ReviewViewProps = {
  turnstileSiteKey: 'unit-turnstile-site-key-01',
  bookingEnabled: true,
  hotelName: 'Khách sạn Thử',
  contact: { phone: '+84 297 000 000' },
  criteria: { stay, rooms },
}
const required: Extract<DepositView, { state: 'required' }> = {
  state: 'required',
  status: 'AWAITING_DEPOSIT',
  amount: '600.000 ₫',
  deadlineAt: '2027-03-01T07:00:00Z',
  graceEndsAt: '2027-03-01T07:30:00Z',
  timeZone: 'Asia/Ho_Chi_Minh',
  transferReference: '7K3M9Q2XDA4B',
  recipient: { bankName: 'Ngân hàng Ví dụ', accountNumber: '0123456789', accountHolder: 'KS Thử' },
}
const confirmed = (deposit: DepositView): BookingResultView => ({
  kind: 'confirmed',
  reference: '7K3M9Q2XDA',
  total: '1.200.000 ₫',
  deposit,
})

const answers: unknown[] = []
const fetched = vi.fn(async (path: string) => {
  void path
  return Response.json(answers.shift() ?? { status: 'unavailable' })
})
const paths = () => fetched.mock.calls.map(([path]) => path)

/** Trang đã sang bước xem lại và đã đồng ý. */
function reviewing() {
  flowStore.dispatch({
    type: 'quote/received',
    locale: 'vi',
    quote: toHandoff(stay, quote, deadlineIn(900)),
  })
  for (const [field, value] of [
    ['fullName', 'Nguyễn Văn An'],
    ['email', 'an@example.com'],
    ['phone', '0905123456'],
  ] as const) {
    flowStore.dispatch({ type: 'guest/changed', field, value })
  }
  flowStore.dispatch({ type: 'guest/continued' })
  flowStore.dispatch({ type: 'consent/changed', accepted: true })
}
function sending() {
  reviewing()
  flowStore.dispatch({ type: 'submit/started' })
  flowStore.dispatch({ type: 'attempt/answered', response: { status: 'ready', attemptId: 'at1' } })
}
function answered(response: SubmitResponse) {
  sending()
  flowStore.dispatch({ type: 'submit/answered', response, locale: 'vi' })
}
function checked(response: StatusResponse) {
  flowStore.dispatch({ type: 'status/started' })
  flowStore.dispatch({ type: 'status/answered', response, locale: 'vi' })
}

const review = () => renderIntl(<ReviewView {...props} />)
const result = () => renderIntl(<ResultView {...props} />)
const title = (name: string) => screen.getByRole('heading', { name })
const queryButton = (name: string) => screen.queryByRole('button', { name })
const text = (container: HTMLElement) => container.textContent ?? ''
const manageLink = (name: string = checkout.actions.manageBooking) =>
  screen.queryByRole('link', { name })
const celebrating = (container: HTMLElement) =>
  container.querySelector('.mt-result-sparkles') !== null
const tone = (container: HTMLElement) =>
  container.querySelector('.mt-result-card')?.getAttribute('data-tone')

beforeEach(() => {
  stubTurnstileWidget()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })),
  )
  vi.stubGlobal('fetch', fetched)
  vi.stubGlobal('scrollTo', vi.fn())
  fetched.mockClear()
  router.replace.mockClear()
  answers.length = 0
  setLocation('/booking/review')
  flowStore.reset()
  flowStore.dispatch({ type: 'locale/entered', locale: 'vi' })
})
afterEach(() => vi.unstubAllGlobals())

describe('đang xử lý (S4)', () => {
  it('đang gửi: không biểu mẫu, không nút gửi; địa chỉ đổi sang trang kết quả', () => {
    sending()
    const replaceState = vi.spyOn(window.history, 'replaceState')
    const { container } = review()
    expect(title(checkout.processing.sendingTitle)).toBeTruthy()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(queryButton(checkout.actions.submitInstant)).toBeNull()
    expect(text(container)).not.toContain('%')
    expect(replaceState).toHaveBeenCalledWith(null, '', '/booking/result')
    replaceState.mockRestore()
  })

  it('bấm lặp chỉ mở một lượt gửi', async () => {
    reviewing()
    answers.push(
      { status: 'ready', attemptId: 'at1' },
      { status: 'booked', result: confirmed({ state: 'none' }) },
    )
    review()
    const submit = screen.getByRole('button', { name: checkout.actions.submitInstant })
    await act(async () => {
      fireEvent.click(submit)
      fireEvent.click(submit)
    })
    expect(paths()).toEqual(['/api/booking/attempt', '/api/booking/submit'])
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
  })
})

describe('kết quả (S5, S6)', () => {
  it('đã xác nhận, không cọc: một summary card, không card kỳ nghỉ hay tổng tiền riêng, không thông tin khách', () => {
    answered({ status: 'booked', result: confirmed({ state: 'none' }) })
    const { container } = review()
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
    const summary = container.querySelector('dl')!
    for (const value of [
      '7K3M9Q2XDA',
      checkout.result.statusConfirmed,
      checkout.summary.total,
      '1.200.000 ₫',
      checkout.result.deposit.none,
      checkout.result.hotel,
      'Khách sạn Thử',
    ]) {
      expect(summary.textContent).toContain(value)
    }
    expect(container.querySelectorAll('dl')).toHaveLength(1)
    expect(text(container).split('1.200.000')).toHaveLength(2)
    expect(screen.queryByRole('heading', { name: 'Phòng đôi × 1' })).toBeNull()
    expect(screen.getByRole('button', { name: 'Sao chép Mã đặt phòng' })).toBeTruthy()
    expect(celebrating(container)).toBe(true)
    // Liên kết thường sang FE-08: không mã, không email; khách vẫn xác minh ở đó.
    expect(manageLink()?.getAttribute('href')).toBe('/manage-booking')
    expect(text(container)).not.toContain('an@example.com')
    expect(text(container)).not.toMatch(/email|đã chuyển khoản/i)
    expect(text(container)).not.toContain(checkout.result.deposit.accountNumber)
  })

  it('chờ cọc: đủ thông tin chuyển khoản của PMS, giờ khách sạn, cảnh báo tự hủy', () => {
    answered({ status: 'booked', result: confirmed(required) })
    const { container } = review()
    for (const value of [
      checkout.result.statusAwaitingDeposit,
      '600.000 ₫',
      'Ngân hàng Ví dụ',
      '0123456789',
      '7K3M9Q2XDA4B',
      '14:00',
      '14:30',
      'Asia/Ho_Chi_Minh (GMT+7)',
      checkout.result.deposit.autoCancel,
    ]) {
      expect(text(container)).toContain(value)
    }
    expect(screen.getByRole('button', { name: 'Sao chép Số tài khoản' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Sao chép Nội dung chuyển khoản' })).toBeTruthy()
    expect(text(container)).not.toContain(checkout.result.deposit.branch)
  })

  it.each(['result/enriched', 'result/refreshed'] as const)(
    'cọc chuyển sang đủ ngay trên trang (PMS-SEPAY M6, %s): trình đọc màn hình nghe một lần, focus không đổi',
    (type) => {
      answered({ status: 'booked', result: confirmed(required) })
      review()
      const live = screen.getByTestId('deposit-paid-live')
      expect(live.getAttribute('aria-live')).toBe('polite')
      expect(live.textContent).toBe('')
      // Một phần tử còn lại sau khi thẻ đổi (nút sao chép đi cùng khối chuyển khoản).
      const kept = manageLink()
      expect(kept).toBeTruthy()
      kept?.focus()
      act(() =>
        flowStore.dispatch({
          type,
          locale: 'vi',
          result: confirmed({ state: 'paid', amount: '600.000 ₫', received: '600.000 ₫' }),
        }),
      )
      const paid = MESSAGES.vi.manageBooking.deposit.paid
      expect(screen.getByTestId('deposit-paid-live').textContent).toBe(
        `${paid.title}. ${paid.text}`,
      )
      expect(document.activeElement).toBe(kept)
    },
  )

  it('mở trang khi cọc đã đủ: không thông báo', () => {
    answered({
      status: 'booked',
      result: confirmed({ state: 'paid', amount: '600.000 ₫', received: '600.000 ₫' }),
    })
    review()
    expect(screen.getByTestId('deposit-paid-live').textContent).toBe('')
  })

  it('quá hạn còn gia hạn: sắc cảnh báo, không chúc mừng', () => {
    answered({ status: 'booked', result: confirmed({ ...required, status: 'GRACE' }) })
    const { container } = review()
    expect(title(MESSAGES.vi.manageBooking.status['deposit-grace'].title)).toBeTruthy()
    expect(tone(container)).toBe('warning')
    expect(celebrating(container)).toBe(false)
    expect(text(container)).toContain(checkout.result.statusDepositOverdue)
    expect(text(container)).toContain('Đã quá hạn chuyển khoản.')
    expect(text(container)).toContain('0123456789')
  })

  it('chờ hủy: không còn mời chuyển khoản, không tiêu đề "thành công"', () => {
    answered({ status: 'booked', result: confirmed({ ...required, status: 'CANCEL_PENDING' }) })
    const { container } = review()
    expect(title(checkout.result.cancelPendingTitle)).toBeTruthy()
    expect(celebrating(container)).toBe(false)
    expect(text(container)).toContain(checkout.result.statusCancelPending)
    expect(text(container)).not.toContain('0123456789')
    expect(text(container)).not.toContain(checkout.result.confirmedTitle)
  })

  it('PMS không gửi khối cọc: nói chưa rõ, không bao giờ là "không cần cọc"', () => {
    answered({ status: 'booked', result: confirmed({ state: 'unknown' }) })
    const { container } = review()
    expect(text(container)).toContain(checkout.result.deposit.unknown)
    expect(text(container)).not.toContain(checkout.result.deposit.none)
  })

  it('yêu cầu: đã tiếp nhận, chưa xác nhận, không hạn phản hồi, không chuyển khoản', () => {
    answered({
      status: 'booked',
      result: {
        kind: 'request-received',
        reference: 'R3QUEST123',
        expiresAt: '2027-03-02T00:00:00Z',
      },
    })
    const { container } = review()
    expect(title(checkout.result.requestTitle)).toBeTruthy()
    expect(text(container)).toContain(checkout.result.requestNotice)
    expect(text(container)).toContain('R3QUEST123')
    // Phản hồi lúc gửi không kèm tổng: lấy tổng của báo giá PMS vừa gửi.
    expect(text(container)).toContain('1.200.000 ₫')
    expect(tone(container)).toBe('warning')
    expect(celebrating(container)).toBe(false)
    expect(manageLink()).toBeTruthy()
    expect(text(container)).not.toContain(checkout.result.statusConfirmed)
    expect(text(container)).not.toContain(checkout.result.deposit.title)
    expect(text(container)).not.toContain('02/03')
  })

  it('yêu cầu đọc lại sau khi tải trang: tổng của PMS; không có thì không tự dựng tổng', () => {
    checked({
      status: 'booked',
      result: { kind: 'request-received', reference: 'R3QUEST123', total: '3.300.000 ₫' },
    })
    const view = result()
    expect(text(view.container)).toContain('3.300.000 ₫')
    view.unmount()
    flowStore.reset()
    flowStore.dispatch({ type: 'locale/entered', locale: 'vi' })
    checked({ status: 'booked', result: { kind: 'request-received', reference: 'R3QUEST123' } })
    expect(text(result().container)).not.toContain(checkout.summary.total)
  })

  it('sau khi tải lại: hỏi server một lượt, bản rút gọn chỉ từ câu trả lời', async () => {
    setLocation('/booking/result')
    answers.push({ status: 'booked', result: confirmed({ state: 'none' }) })
    let view!: ReturnType<typeof result>
    await act(async () => {
      view = result()
    })
    expect(paths()).toEqual(['/api/booking/status'])
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
    expect(text(view.container)).not.toContain('Phòng đôi')
  })

  it('đổi ngôn ngữ: hỏi lại một lượt để định dạng, tóm tắt theo ngôn ngữ cũ không hiện', async () => {
    answered({ status: 'booked', result: confirmed({ state: 'none' }) })
    flowStore.dispatch({ type: 'locale/entered', locale: 'en' })
    answers.push({
      status: 'booked',
      result: { ...confirmed({ state: 'none' }), total: '₫1,200,000' },
    })
    let view!: ReturnType<typeof renderIntl>
    await act(async () => {
      view = renderIntl(<ResultView {...props} />, 'en')
    })
    expect(paths()).toEqual(['/api/booking/status'])
    expect(text(view.container)).toContain('₫1,200,000')
    expect(text(view.container)).not.toContain('Phòng đôi')
  })
})

describe('chưa rõ kết quả (S10)', () => {
  /** Hành động mời chọn hay đặt phòng của chính màn này (đường dẫn và menu của website không tính). */
  const newBooking = () =>
    [
      checkout.actions.selectRooms,
      checkout.actions.backToRooms,
      checkout.actions.newQuote,
      checkout.actions.viewRooms,
      checkout.actions.bookAnother,
      checkout.actions.submitInstant,
    ].filter(
      (name) => screen.queryByRole('link', { name }) ?? screen.queryByRole('button', { name }),
    )

  it('không nói thành công hay thất bại, không mã, chỉ kiểm tra và liên hệ; giá ghi là của báo giá trước', () => {
    answered({ status: 'unknown' })
    const { container } = review()
    expect(title(checkout.recovery.title)).toBeTruthy()
    expect(text(container)).toContain(checkout.recovery.doNotRebookTitle)
    expect(text(container)).toContain(checkout.summary.previousTotal)
    expect(queryButton(checkout.actions.check)).toBeTruthy()
    expect(queryButton(checkout.actions.resend)).toBeNull()
    expect(screen.getByRole('link', { name: checkout.actions.contact }).getAttribute('href')).toBe(
      'tel:+84297000000',
    )
    expect(newBooking()).toEqual([])
    expect(text(container)).not.toContain(checkout.result.confirmedTitle)
  })

  it.each(['pending', 'unknown', 'exhausted'] as const)(
    '%s: kiểm tra lại, không gửi lại',
    (status) => {
      answered({ status })
      const { container } = review()
      expect(text(container)).toContain(checkout.recovery.reasons[status])
      expect(queryButton(checkout.actions.check)).toBeTruthy()
      expect(queryButton(checkout.actions.resend)).toBeNull()
    },
  )

  it('được gửi lại: chỉ khi trang còn nội dung đã gửi; bấm gửi đúng lần đặt đó', async () => {
    answered({ status: 'unknown' })
    checked({ status: 'retryable', attemptId: 'at1' })
    answers.push({ status: 'booked', result: confirmed({ state: 'none' }) })
    review()
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: checkout.actions.resend }))
    })
    expect(paths()).toEqual(['/api/booking/submit'])
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
  })

  it('sau khi tải lại: không gửi lại, không dữ liệu khách hay kỳ nghỉ', () => {
    checked({ status: 'retryable', attemptId: 'at9' })
    const { container } = review()
    expect(text(container)).toContain(checkout.recovery.reasons.retryableAfterReload)
    expect(queryButton(checkout.actions.resend)).toBeNull()
    expect(text(container)).not.toContain(checkout.summary.previousTotal)
    expect(text(container)).not.toContain('Nguyễn Văn An')
  })

  it('mất khả năng kiểm tra: chỉ còn liên hệ', () => {
    answered({ status: 'unknown' })
    checked({ status: 'none' })
    const { container } = review()
    expect(text(container)).toContain(checkout.recovery.reasons.lost)
    expect(queryButton(checkout.actions.check)).toBeNull()
    expect(screen.getByRole('link', { name: checkout.actions.contact })).toBeTruthy()
  })

  it('đang hỏi: nhãn "Đang kiểm tra", nút bận, màn không đổi sang đang xử lý', () => {
    answered({ status: 'unknown' })
    flowStore.dispatch({ type: 'status/started' })
    review()
    expect(title(checkout.recovery.title)).toBeTruthy()
    expect(screen.getByText(checkout.recovery.badgeChecking)).toBeTruthy()
  })
})

describe('từ chối (S8, S9) và khép lại', () => {
  it('giá đổi: nêu tổng mới của PMS, không tự lấy báo giá; bấm mới lấy, rồi so cũ và mới, đòi đồng ý lại', async () => {
    answered({ status: 'refused', refusal: { reason: 'price-changed', newTotal: '1.300.000 ₫' } })
    const { container } = review()
    expect(title(checkout.changes.titlePrice)).toBeTruthy()
    expect(text(container)).toContain('1.300.000 ₫')
    expect(text(container)).toContain(checkout.refused.nothingBooked)
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(fetched).not.toHaveBeenCalled()

    answers.push({
      status: 'ok',
      quote: {
        ...quote,
        quoteId: 'q2',
        total: '1.300.000 ₫',
        lines: [
          {
            ...quote.lines[0]!,
            nights: [{ date: '2027-03-05', rate: '1300000', price: '1.300.000 ₫' }],
          },
        ],
      },
    })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: checkout.actions.newTerms }))
    })
    expect(paths()).toEqual(['/api/booking/quote'])
    const comparison = screen.getByRole('region', { name: checkout.changes.compareTitle })
    expect(within(comparison).getAllByText('1.200.000 ₫').length).toBeGreaterThan(0)
    expect(within(comparison).getAllByText('1.300.000 ₫').length).toBeGreaterThan(0)
    expect(text(container)).not.toContain('100.000 ₫ /')
    expect(screen.getByRole<HTMLInputElement>('checkbox').checked).toBe(false)
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.submitInstant })
        .disabled,
    ).toBe(true)
    expect(text(container)).toContain('đồng ý với giá và điều kiện mới')
    expect(queryButton('Hủy đặt phòng')).toBeNull()
    expect(flowStore.get().phase).toBe('review')
  })

  it('hết phòng: nêu đúng phòng, một nguyên nhân, về chọn phòng, không chỉnh sửa (G5-Q11)', () => {
    answered({ status: 'refused', refusal: { reason: 'sold-out', slug: 'double-room' } })
    const { container } = review()
    expect(title(checkout.unavailable.titleSoldOut)).toBeTruthy()
    expect(text(container)).toContain('Phòng đôi không còn đủ phòng.')
    expect(text(container)).not.toContain(checkout.refused.capacity)
    expect(text(container)).toContain('Nguyễn Văn An')
    expect(screen.queryByRole('link', { name: new RegExp(checkout.actions.edit) })).toBeNull()
    expect(screen.queryByRole('link', { name: checkout.actions.backToEdit })).toBeNull()
    expect(
      screen.getByRole('link', { name: checkout.actions.backToRooms }).getAttribute('href'),
    ).toContain('/rooms?checkIn=2027-03-05')
  })

  it('sau khi tải lại: chỉ còn lý do của PMS và lối chọn phòng', () => {
    checked({ status: 'refused', refusal: { reason: 'capacity' } })
    setLocation('/booking/result')
    result()
    expect(title(checkout.unavailable.titleCapacity)).toBeTruthy()
    expect(screen.getByRole('link', { name: checkout.actions.selectRooms })).toBeTruthy()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('kết luận không đặt được: lấy báo giá mới theo bấm', () => {
    answered({ status: 'unknown' })
    checked({ status: 'not-booked' })
    review()
    expect(title(checkout.concluded.notBookedTitle)).toBeTruthy()
    expect(queryButton(checkout.actions.newQuote)).toBeTruthy()
    expect(fetched).not.toHaveBeenCalled()
  })
})

describe('trạng thái của lượt gửi và trang kết quả (S11)', () => {
  it('vừa đặt phòng: nút gửi khóa tới khi khách chủ động đặt thêm', () => {
    reviewing()
    flowStore.dispatch({ type: 'submit/started' })
    flowStore.dispatch({ type: 'attempt/answered', response: { status: 'previous-booked' } })
    review()
    const submit = () =>
      screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.submitInstant })
    expect(submit().disabled).toBe(true)
    expect(queryButton(checkout.actions.viewResult)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: checkout.actions.bookAnother }))
    expect(submit().disabled).toBe(false)
    expect(fetched).not.toHaveBeenCalled()
  })

  it('quá giới hạn: đếm giây, cả hai nút khóa, không tự gửi', () => {
    reviewing()
    flowStore.dispatch({ type: 'submit/started' })
    flowStore.dispatch({
      type: 'attempt/answered',
      response: { status: 'limited', retryAfterSeconds: 30 },
    })
    review()
    expect(title(checkout.states.limited.title)).toBeTruthy()
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.submitInstant })
        .disabled,
    ).toBe(true)
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: 'Thử lại sau 30 giây' }).disabled,
    ).toBe(true)
    expect(fetched).not.toHaveBeenCalled()
  })

  it('khách sạn đóng đặt phòng khi gửi: trạng thái đóng, không xác nhận giả', () => {
    answered({ status: 'closed' })
    review()
    expect(title(checkout.states.closed.title)).toBeTruthy()
  })

  it('trang kết quả không có lượt đặt: trống, về trang chủ', async () => {
    setLocation('/booking/result')
    answers.push({ status: 'none' })
    await act(async () => {
      result()
    })
    expect(title(checkout.states.noResult.title)).toBeTruthy()
    expect(paths()).toEqual(['/api/booking/status'])
  })

  it('không hỏi được: gián đoạn kèm lời dặn không đặt lại, thử lại theo bấm', async () => {
    setLocation('/booking/result')
    await act(async () => {
      result()
    })
    expect(title(checkout.states.outage.title)).toBeTruthy()
    expect(screen.getByText(checkout.states.outage.resultNote)).toBeTruthy()
    answers.push({ status: 'booked', result: confirmed({ state: 'none' }) })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: checkout.actions.retry }))
    })
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
    expect(paths()).toHaveLength(2)
  })
})

describe('trạng thái hiện tại (PMS-WEB-04)', () => {
  const { manageBooking, booking } = MESSAGES.vi
  const { unverified } = checkout.result
  type Lifecycle = Extract<BookingResultView, { kind: 'lifecycle' }>

  function shown(view: BookingResultView) {
    answered({ status: 'booked', result: view })
    return result()
  }
  const lifecycle = (
    status: Lifecycle['status'],
    deposit: DepositView = { state: 'hidden' },
  ): BookingResultView => ({
    kind: 'lifecycle',
    status,
    reference: '7K3M9Q2XDA',
    total: '1.200.000 ₫',
    deposit,
  })

  it.each([
    ['REJECTED', 'rejected', false],
    ['EXPIRED', 'expired', false],
    ['CANCELLED', 'cancelled', false],
    ['CHECKED_IN', 'checked-in', true],
    ['CHECKED_OUT', 'checked-out', true],
    ['NO_SHOW', 'no-show', false],
  ] as const)('%s: chữ của FE-08, mã, nhãn trạng thái', (status, view, stayed) => {
    const { container } = shown(lifecycle(status))
    expect(title(manageBooking.status[view].title)).toBeTruthy()
    for (const value of [manageBooking.status[view].text, booking.status[status], '7K3M9Q2XDA']) {
      expect(text(container)).toContain(value)
    }
    expect(text(container).includes('1.200.000')).toBe(stayed)
    expect(celebrating(container)).toBe(false)
    expect(manageLink()).toBeTruthy()
    expect(text(container)).not.toContain(checkout.result.deposit.title)
    expect(text(container)).not.toContain(checkout.result.deposit.none)
    expect(screen.queryByRole('heading', { name: checkout.result.confirmedTitle })).toBeNull()
  })

  it('đã xác nhận, không điều khoản cọc: không khối cọc, không nói "không yêu cầu đặt cọc"', () => {
    const { container } = shown(confirmed({ state: 'hidden' }))
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
    expect(text(container)).toContain(checkout.result.statusConfirmed)
    expect(text(container)).not.toContain(checkout.result.deposit.title)
    expect(text(container)).not.toContain(checkout.result.deposit.none)
  })

  it('đã đủ cọc: lời của PMS, không mời chuyển khoản', () => {
    const { container } = shown(
      confirmed({ state: 'paid', amount: '600.000 ₫', received: '100.000 ₫' }),
    )
    expect(text(container)).toContain(manageBooking.deposit.paid.title)
    expect(text(container)).toContain('100.000 ₫')
    expect(text(container)).toContain(checkout.result.statusConfirmed)
    expect(text(container)).not.toContain(checkout.result.deposit.transferTitle)
    expect(text(container)).not.toContain(checkout.result.deposit.autoCancel)
  })

  it('còn chờ cọc nhưng không có hướng dẫn: mời liên hệ, không tài khoản', () => {
    const { container } = shown(
      confirmed({
        ...required,
        received: '0 ₫',
        outstanding: '600.000 ₫',
        recipient: undefined,
        transferReference: undefined,
      }),
    )
    expect(text(container)).toContain(manageBooking.deposit.noTransfer)
    expect(text(container)).toContain(manageBooking.deposit.outstanding)
    expect(text(container)).not.toContain(checkout.result.deposit.accountNumber)
    expect(text(container)).not.toContain(checkout.result.confirmedDepositText)
  })

  // Logo ngân hàng (PMS-WEB-03): theo `recipient.bankCode` của bản đọc hiện tại; thiếu mã thì biểu tượng chung.
  describe('logo ngân hàng', () => {
    const logo = () => document.querySelector('[data-bank-logo]')?.getAttribute('data-bank-logo')
    const withCode = (bankCode?: string, qrPayload?: string) =>
      confirmed({
        ...required,
        received: '0 ₫',
        outstanding: '600.000 ₫',
        ...(qrPayload ? { qrPayload } : {}),
        recipient: { ...required.recipient!, ...(bankCode ? { bankCode } : {}) },
      })

    it('có mã: logo trước tên ngân hàng; mã QR, sao chép và lưu ảnh nguyên vẹn', () => {
      const { container } = shown(withCode('VCB', 'SYNTHETIC-NON-PAYABLE-QR-0001'))
      expect(logo()).toBe('VCB')
      expect(document.querySelectorAll('[data-bank-logo]')).toHaveLength(1)
      expect(text(container)).toContain('Ngân hàng Ví dụ')
      expect(document.querySelector('svg[width="232"]')).not.toBeNull()
      expect(screen.getAllByRole('button', { name: /Sao chép/ }).length).toBeGreaterThanOrEqual(2)
    })

    it('chuyển khoản bằng chữ, không mã QR: vẫn có logo khi có mã ngân hàng', () => {
      shown(withCode('ICB'))
      expect(logo()).toBe('ICB')
      expect(document.querySelector('svg[width="232"]')).toBeNull()
    })

    it.each([
      ['không có mã', undefined],
      ['mã không có logo', 'UNKNOWN'],
    ])('%s: biểu tượng chung, tên của PMS giữ nguyên', (_name, code) => {
      const { container } = shown(withCode(code))
      expect(logo()).toBe('generic')
      expect(text(container)).toContain('Ngân hàng Ví dụ')
    })
  })

  describe('mã QR của PMS (PMS-WEB-03)', () => {
    const qrText = { vi: MESSAGES.vi.payment.vietQr, en: MESSAGES.en.payment.vietQr }
    const current = {
      ...required,
      received: '0 ₫',
      outstanding: '600.000 ₫',
      qrPayload: 'SYNTHETIC-NON-PAYABLE-QR-0001',
    }
    const qr = () => document.querySelector('svg[width="232"]')
    /** Lưới ba cột của thẻ cọc (không lẫn với các lưới khác của trang kết quả). */
    const depositGrid = () =>
      screen
        .getByRole('heading', { name: checkout.result.deposit.title })
        .closest('section')!
        .querySelector('.grid')!

    it('có mã: hiện cùng số còn thiếu của PMS, chuyển khoản bằng chữ và nút sao chép vẫn nguyên', () => {
      const { container } = shown(confirmed(current))
      expect(qr()).not.toBeNull()
      expect(
        screen.getByRole('img', { name: qrText.vi.imageLabel.replace('{amount}', '600.000 ₫') }),
      ).toBeTruthy()
      for (const value of ['Ngân hàng Ví dụ', '0123456789', '7K3M9Q2XDA4B']) {
        expect(text(container)).toContain(value)
      }
      expect(screen.getAllByRole('button', { name: /Sao chép/ }).length).toBeGreaterThanOrEqual(2)
      expect(text(container)).toContain(checkout.result.deposit.autoCancel)
      expect(screen.getByRole('button', { name: qrText.vi.save })).toBeTruthy()
    })

    it('bố cục ba cột: lưu ý về mã và về hạn nằm ở chân thẻ, sau cả ba cột, mỗi lưu ý một lần', () => {
      const { container } = shown(confirmed(current))
      const note = qrText.vi.verifyHolder
      expect(screen.getAllByText(note)).toHaveLength(1)
      const grid = depositGrid()
      expect(grid.children).toHaveLength(3)
      expect(grid.textContent).not.toContain(note)
      expect(grid.textContent).not.toContain(checkout.result.deposit.autoCancel)
      expect(container.textContent).toContain(checkout.result.deposit.autoCancel)
      expect(grid.textContent).toContain(manageBooking.deposit.detailsTitle)
    })

    it('không mã: hai cột, không lưu ý về mã, vẫn có lưu ý hạn và tự hủy ở chân thẻ', () => {
      const { container } = shown(confirmed({ ...current, qrPayload: undefined }))
      expect(depositGrid().children).toHaveLength(2)
      expect(screen.queryByText(qrText.vi.verifyHolder)).toBeNull()
      expect(container.textContent).toContain(checkout.result.deposit.autoCancel)
    })

    it('không mã (kết quả vừa gửi, PMS cũ, cờ tắt, thiếu BIN): không QR, chuyển khoản như cũ', () => {
      const { container } = shown(confirmed({ ...current, qrPayload: undefined }))
      expect(qr()).toBeNull()
      expect(screen.queryByRole('button', { name: qrText.vi.save })).toBeNull()
      expect(text(container)).toContain('0123456789')
    })

    it('thiếu số còn thiếu: không vẽ mã (khách phải thấy số tiền cạnh mã)', () => {
      shown(confirmed({ ...current, outstanding: undefined }))
      expect(qr()).toBeNull()
    })

    it('không hướng dẫn chuyển khoản bằng chữ: không mã, mời liên hệ', () => {
      const { container } = shown(
        confirmed({ ...current, recipient: undefined, transferReference: undefined }),
      )
      expect(qr()).toBeNull()
      expect(text(container)).toContain(manageBooking.deposit.noTransfer)
    })

    it('chờ hủy, đã đủ cọc, đã hủy: không mã', () => {
      for (const deposit of [
        { ...current, status: 'CANCEL_PENDING' as const },
        { state: 'paid' as const, amount: '600.000 ₫', received: '600.000 ₫' },
      ]) {
        const { unmount } = shown(confirmed(deposit))
        expect(qr()).toBeNull()
        unmount()
      }
    })

    it('đặt phòng đã gửi chưa có mã rồi đọc ra mã: kết quả đổi tại chỗ, thông tin chuyển khoản giữ nguyên', () => {
      const { container, unmount } = shown(
        confirmed({ ...required, received: '0 ₫', outstanding: '600.000 ₫' }),
      )
      expect(qr()).toBeNull()
      unmount()
      shown(confirmed(current))
      expect(qr()).not.toBeNull()
      expect(document.body.textContent).toContain('0123456789')
      expect(container).toBeTruthy()
    })
  })

  it('hủy vì quá hạn cọc: số hoàn của PMS, không mời chuyển khoản', () => {
    const { container } = shown(
      lifecycle('CANCELLED', {
        state: 'timed-out',
        amount: '600.000 ₫',
        received: '300.000 ₫',
        refund: { amount: '300.000 ₫', status: 'PENDING' },
      }),
    )
    expect(title(manageBooking.status['cancelled-deposit-timeout'].title)).toBeTruthy()
    expect(text(container)).toContain(
      manageBooking.deposit.refundPending.replace('{amount}', '300.000 ₫'),
    )
    expect(text(container)).not.toContain(checkout.result.deposit.transferTitle)
  })

  it('chưa xác minh: không nói đã xác nhận hay đang chờ, không mời đặt mới; bấm kiểm tra đọc lại', async () => {
    const { container } = shown({ kind: 'unverified', reference: '7K3M9Q2XDA' })
    expect(title(unverified.title)).toBeTruthy()
    expect(text(container)).toContain(unverified.doNotRebook)
    expect(text(container)).toContain('7K3M9Q2XDA')
    expect(celebrating(container)).toBe(false)
    expect(manageLink()).toBeNull()
    for (const value of [
      checkout.result.statusConfirmed,
      checkout.result.statusPendingApproval,
      checkout.result.requestNotice,
      checkout.actions.viewRooms,
    ]) {
      expect(text(container)).not.toContain(value)
    }
    answers.push({ status: 'booked', result: confirmed({ state: 'hidden' }) })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: checkout.actions.check }))
    })
    expect(title(checkout.result.confirmedTitle)).toBeTruthy()
    expect(paths()).toEqual(['/api/booking/status'])
  })

  it('đổi ngôn ngữ mà không đọc được: chưa xác minh, không giữ bản cũ', async () => {
    answered({ status: 'booked', result: confirmed({ state: 'none' }) })
    flowStore.dispatch({ type: 'locale/entered', locale: 'en' })
    let view!: ReturnType<typeof renderIntl>
    await act(async () => {
      view = renderIntl(<ResultView {...props} />, 'en')
    })
    const en = MESSAGES.en.booking.checkout.result
    expect(title(en.unverified.title)).toBeTruthy()
    expect(text(view.container)).toContain('7K3M9Q2XDA')
    expect(text(view.container)).not.toContain(en.confirmedTitle)
    expect(paths()).toEqual(['/api/booking/status'])
  })
})

describe('xác minh chống bot khi gửi đặt phòng (FE-09 M4)', () => {
  const { antiBot } = MESSAGES.vi
  const send = () =>
    screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.submitInstant })
  const resend = () =>
    screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.resend })

  it('xem lại: đã đồng ý nhưng chưa xác minh thì chưa gửi được; xác minh xong gửi kèm token', async () => {
    const widget = stubTurnstileWidget({ auto: false })
    reviewing()
    review()
    expect(send().disabled).toBe(true)
    expect(screen.getByText(antiBot.waiting).id).toBe(send().getAttribute('aria-describedby'))
    expect(widget.latest()).toMatchObject({ action: 'booking_submit', language: 'vi' })
    act(() => widget.latest().callback('widget-token-a'))
    expect(send().disabled).toBe(false)
    answers.push({ status: 'ready', attemptId: 'at1' }, { status: 'challenge', reason: 'failed' })
    await act(async () => {
      fireEvent.click(send())
    })
    const [, init] = fetched.mock.calls[1] as unknown as [string, { body: string }]
    expect(JSON.parse(init.body).turnstileToken).toBe('widget-token-a')
    // Bị từ chối: ở lại bước xem lại, widget mới, nút khóa tới khi xác minh lại.
    expect(screen.getByText(checkout.notices.challenge.failed.title)).toBeTruthy()
    expect(send().disabled).toBe(true)
  })

  it('dịch vụ xác minh không dùng được: chỉ số điện thoại của khách sạn', () => {
    const widget = stubTurnstileWidget({ auto: false })
    reviewing()
    const { container } = review()
    act(() => widget.latest()['error-callback']('200500') as unknown as void)
    expect(screen.getByText(antiBot.error.title)).toBeTruthy()
    expect(container.querySelector('a[href="tel:+84297000000"]')).toBeTruthy()
    expect(send().disabled).toBe(true)
  })

  it('gửi lại sau kết quả chưa rõ cần token mới; kiểm tra trạng thái thì không', () => {
    stubTurnstileWidget({ auto: false })
    answered({ status: 'unknown' })
    checked({ status: 'retryable', attemptId: 'at1' })
    review()
    expect(resend().disabled).toBe(true)
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.check }).disabled,
    ).toBe(false)
  })
})
