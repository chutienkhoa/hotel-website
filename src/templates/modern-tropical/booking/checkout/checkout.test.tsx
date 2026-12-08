// Trang thông tin khách, xem lại và lối vào đặt phòng (FE-07 M2, M3; TP7-19, 20, 21, 25; AC-F7-01, 02, 04–08).
import { fireEvent, screen, within } from '@testing-library/react'
import { act } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { deadlineIn } from '@/features/booking/client/countdown'
import type { BookingResults } from '@/features/booking/client/use-booking-results'
import { flowStore } from '@/features/booking/flow/store'
import { toHandoff } from '@/features/booking/handoff'
import type { QuoteResponse, QuoteView } from '@/features/booking/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { stubTurnstileWidget } from '@/test/turnstile'
import { BookingBar } from '../BookingBar'
import { QuoteSummary } from '../QuoteSummary'
import { GuestView, type GuestViewProps } from './GuestView'
import { ReviewView } from './ReviewView'

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
vi.mock('next/navigation', async () => ({
  ...(await import('@/test/navigation-mock')).navigationModule,
  useRouter: () => router,
}))
/** Đường dẫn đã chuyển tới (next-intl thêm tiền tố ngôn ngữ trước khi gọi router của Next). */
const went = (call: 'push' | 'replace') => router[call].mock.calls.map(([href]) => href as string)
const QUERY =
  'checkIn=2027-03-05&checkOut=2027-03-06&adults=2&children=1&room=double-room:2&room=family-room:1'

const { checkout, quote: quoteText } = MESSAGES.vi.booking
const stay = { checkIn: '2027-03-05', checkOut: '2027-03-06', adults: 2, children: 1 }
const rooms = [
  { slug: 'double-room', quantity: 2 },
  { slug: 'family-room', quantity: 1 },
]
const night = [{ date: '2027-03-05', rate: '1200000', price: '1.200.000 ₫' }]

function quoteView(over: Partial<QuoteView> = {}): QuoteView {
  return {
    quoteId: 'q1',
    token: 'sealed',
    secondsLeft: 900,
    bookingMode: 'INSTANT',
    lines: [
      { slug: 'double-room', name: 'Phòng đôi', quantity: 2, nights: night },
      { slug: 'family-room', name: 'Phòng gia đình', quantity: 1, nights: night },
    ],
    total: '4.800.000 ₫',
    cancellation: { revision: 3, text: 'Hủy trước 24 giờ: miễn phí.' },
    originals: [],
    deposit: {
      policyRevision: 1,
      required: true,
      none: false,
      amount: '2.400.000 ₫',
      deadlineHours: 24,
      text: 'Chuyển khoản một nửa tổng tiền.',
    },
    ...over,
  }
}

function seed(view = quoteView(), seconds = 900) {
  flowStore.dispatch({
    type: 'quote/received',
    locale: 'vi',
    quote: toHandoff(stay, view, deadlineIn(seconds)),
    facts: {
      'double-room': {
        capacity: 2,
        area: 24,
        image: { src: '/media/room-types/double-room/1?v=1', alt: 'Phòng đôi' },
      },
    },
  })
}

const props: GuestViewProps = {
  turnstileSiteKey: 'unit-turnstile-site-key-01',
  bookingEnabled: true,
  contact: { phone: '+84 297 000 000', email: 'stay@example.com' },
  criteria: { stay, rooms },
}
const render = (over: Partial<GuestViewProps> = {}) =>
  renderIntl(<GuestView {...props} {...over} />)

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`))
const type = (label: string, value: string) => fireEvent.change(field(label), { target: { value } })
const next = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: checkout.actions.continue })
const renew = () => screen.getByRole('button', { name: checkout.actions.newQuote })

const answers: QuoteResponse[] = []
const fetched = vi.fn(async () => {
  const body = answers.shift() ?? { status: 'unavailable' }
  return Response.json(body)
})

beforeEach(() => {
  stubTurnstileWidget()
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: false, addEventListener() {}, removeEventListener() {} })),
  )
  vi.stubGlobal('fetch', fetched)
  vi.stubGlobal('scrollTo', vi.fn())
  fetched.mockClear()
  router.push.mockClear()
  router.replace.mockClear()
  answers.length = 0
  flowStore.reset()
  flowStore.dispatch({ type: 'locale/entered', locale: 'vi' })
})

afterEach(() => vi.unstubAllGlobals())

describe('trạng thái khi không dùng được (S11)', () => {
  it('vào thẳng, không có báo giá: mời chọn phòng, giữ tiêu chí trên liên kết, không gọi gì', () => {
    render()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      checkout.states.noSelection.title,
    )
    expect(
      screen.getByRole('link', { name: checkout.actions.selectRooms }).getAttribute('href'),
    ).toBe(
      '/rooms?checkIn=2027-03-05&checkOut=2027-03-06&adults=2&children=1&room=double-room:2&room=family-room:1',
    )
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('đóng đặt phòng: liên hệ, về trang chủ; chỉ hiện thông tin hỗ trợ khách sạn có', () => {
    render({
      bookingEnabled: false,
      contact: { phone: '+84 297 000 000' },
      receptionHours: { text: '07:00 – 22:00' },
    })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(checkout.states.closed.title)
    expect(screen.getByRole('link', { name: checkout.actions.contact }).getAttribute('href')).toBe(
      'tel:+84297000000',
    )
    expect(screen.getByRole('link', { name: checkout.actions.home }).getAttribute('href')).toBe('/')
    expect(screen.getByText('07:00 – 22:00')).toBeTruthy()
    expect(screen.queryByText(/@/)).toBeNull()
  })

  it('không có liên hệ nào: không dựng khối hỗ trợ', () => {
    render({ bookingEnabled: false, contact: {} })
    expect(screen.queryByText(checkout.states.support.title)).toBeNull()
  })

  it('URL tiêu chí khác báo giá đang giữ: coi như chưa có báo giá', () => {
    seed()
    render({ criteria: { stay: { ...stay, adults: 1 }, rooms } })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      checkout.states.noSelection.title,
    )
  })
})

describe('thông tin khách và tóm tắt (S2)', () => {
  it('nhiều loại phòng; ảnh, sức chứa, diện tích chỉ khi có; chính sách và cọc của PMS', () => {
    seed()
    const { container } = render()
    expect(screen.getByRole('heading', { name: 'Phòng đôi × 2' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Phòng gia đình × 1' })).toBeTruthy()
    expect(container.querySelectorAll('img')).toHaveLength(1)
    expect(screen.getAllByText(/Tối đa/)).toHaveLength(1)
    expect(screen.getByText('24 m²')).toBeTruthy()
    expect(screen.getByText('Hủy trước 24 giờ: miễn phí.')).toBeTruthy()
    expect(screen.getByText('Chuyển khoản một nửa tổng tiền.')).toBeTruthy()
    expect(screen.getByText('Số tiền đặt cọc: 2.400.000 ₫')).toBeTruthy()
    expect(screen.getByText('Th 6, 05/03/2027')).toBeTruthy()
    // V7-05: chỉ chính sách hủy có liên kết; đặt cọc không có.
    const links = screen.getAllByRole('link', { name: new RegExp(checkout.summary.viewDetails) })
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/cancellation-policy'])
    expect(screen.getByText(/Phòng chưa được giữ/)).toBeTruthy()
    expect(next().disabled).toBe(false)
    expect(fetched).not.toHaveBeenCalled()
  })

  it('chế độ yêu cầu: không trình bày khoản cọc', () => {
    seed(quoteView({ bookingMode: 'REQUEST' }))
    render()
    expect(screen.getByText(quoteText.request)).toBeTruthy()
    expect(screen.queryByText(/Số tiền đặt cọc/)).toBeNull()
    expect(screen.getByText(MESSAGES.vi.booking.results.modeRequest)).toBeTruthy()
  })

  it('thu gọn tóm tắt: hiệu lực vẫn thấy', () => {
    seed()
    render()
    const toggle = screen.getByRole('button', { name: checkout.summary.expand })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    const details = document.getElementById(toggle.getAttribute('aria-controls')!)!
    expect(details.className).toContain('max-xl:hidden')
    expect(details.textContent).not.toContain('Báo giá còn hiệu lực')
    expect(screen.getByText(/Phòng chưa được giữ/)).toBeTruthy()
    fireEvent.click(toggle)
    expect(details.className).not.toContain('max-xl:hidden')
  })

  it('thuộc tính nhập: giới hạn độ dài, kiểu bàn phím và tự điền', () => {
    seed()
    render()
    const attributes = (label: string) =>
      ['type', 'inputmode', 'autocomplete', 'maxlength'].map((name) =>
        field(label).getAttribute(name),
      )
    expect(attributes('Họ và tên')).toEqual([null, null, 'name', '100'])
    expect(attributes('Email')).toEqual(['email', 'email', 'email', '100'])
    expect(attributes('Số điện thoại')).toEqual(['tel', 'tel', 'tel', '40'])
    // Không có bộ đếm cho họ tên và email; chỉ yêu cầu đặc biệt có.
    expect(screen.queryByText(/\/ 100/)).toBeNull()
  })

  it('rời ô thì báo lỗi ngay; sửa đúng thì lỗi tự mất', () => {
    seed()
    render()
    type('Số điện thoại', '123123123123aaa')
    expect(screen.queryByText(checkout.guest.errors.phone.invalid)).toBeNull()
    fireEvent.blur(field('Số điện thoại'))
    expect(screen.getByText(checkout.guest.errors.phone.invalid)).toBeTruthy()
    expect(field('Số điện thoại').getAttribute('aria-invalid')).toBe('true')
    expect(field('Số điện thoại').getAttribute('aria-describedby')).toBe('booking-phone-error')
    type('Số điện thoại', '0912 345 67')
    expect(screen.queryByText(checkout.guest.errors.phone.invalid)).toBeNull()
    expect(field('Số điện thoại').getAttribute('aria-invalid')).toBeNull()
    expect(router.push).not.toHaveBeenCalled()
  })

  it('bấm vào vùng nút không làm ô đang nhập mất focus', () => {
    seed()
    render()
    // `false`: mặc định của mousedown (chuyển focus) đã bị chặn.
    expect(fireEvent.mouseDown(next())).toBe(false)
    for (const link of screen.getAllByRole('link', { name: checkout.actions.backToRooms })) {
      expect(fireEvent.mouseDown(link)).toBe(false)
    }
  })

  it('thông báo lỗi theo ngôn ngữ trang (en)', () => {
    flowStore.dispatch({ type: 'locale/entered', locale: 'en' })
    flowStore.dispatch({
      type: 'quote/received',
      locale: 'en',
      quote: toHandoff(stay, quoteView(), deadlineIn(900)),
    })
    renderIntl(<GuestView {...props} />, 'en')
    const english = MESSAGES.en.booking.checkout.guest
    const enter = (label: string, value: string) => {
      type(label, value)
      fireEvent.blur(field(label))
    }
    enter(english.fullName, '   ')
    enter(english.email, 'a@b')
    enter(english.phone, '++84912345678')
    expect(screen.getByText(english.errors.fullName.required)).toBeTruthy()
    expect(screen.getByText(english.errors.email.invalid)).toBeTruthy()
    expect(screen.getByText(english.errors.phone.invalid)).toBeTruthy()
  })

  it('lỗi dưới từng ô, focus ô sai đầu tiên; hợp lệ thì sang bước xem lại', () => {
    seed()
    render()
    fireEvent.click(next())
    expect(document.activeElement).toBe(field('Họ và tên'))
    expect(field('Họ và tên').getAttribute('aria-invalid')).toBe('true')
    for (const key of ['fullName', 'email', 'phone'] as const) {
      expect(screen.getByText(checkout.guest.errors[key].required)).toBeTruthy()
    }
    type('Họ và tên', 'Nguyễn Văn An')
    type('Email', 'an@')
    type('Số điện thoại', '090 123 4567')
    fireEvent.click(next())
    expect(document.activeElement).toBe(field('Email'))
    expect(screen.getByText(checkout.guest.errors.email.invalid)).toBeTruthy()
    expect(screen.queryByText(checkout.guest.errors.fullName.required)).toBeNull()

    expect(router.push).not.toHaveBeenCalled()

    type('Email', 'an@example.com')
    fireEvent.click(next())
    expect(flowStore.get().phase).toBe('review')
    // Chỉ tiêu chí và phòng lên URL.
    expect(went('push')).toEqual([`/booking/review?${QUERY}`])
    type('Yêu cầu đặc biệt', 'Tầng cao')
    expect(flowStore.get().phase).toBe('editing')
    expect(screen.getByText('8 / 1.000')).toBeTruthy()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('mô tả phòng theo ngôn ngữ trang bù cho bộ nhớ không còn mô tả (sau đổi ngôn ngữ)', () => {
    seed()
    render({ descriptions: { 'double-room': { description: 'Phòng nhìn ra vườn.' } } })
    expect(screen.getByText('Phòng nhìn ra vườn.')).toBeTruthy()
  })

  it('biểu mẫu không có `action`, dùng `post`: thông tin khách không lên URL', () => {
    seed()
    const { container } = render()
    const form = container.querySelector('form')!
    expect(form.getAttribute('action')).toBeNull()
    expect(form.getAttribute('method')).toBe('post')
    expect(fireEvent.submit(form)).toBe(false)
  })

  it('đổi ngôn ngữ: giữ thông tin khách, mời lấy báo giá mới, không tự gọi (D5)', () => {
    seed()
    flowStore.dispatch({ type: 'guest/changed', field: 'fullName', value: 'An' })
    flowStore.dispatch({ type: 'locale/entered', locale: 'en' })
    renderIntl(<GuestView {...props} />, 'en')
    const en = MESSAGES.en.booking.checkout
    expect(screen.getByDisplayValue('An')).toBeTruthy()
    expect(screen.getByText(en.expired.needTitle)).toBeTruthy()
    expect(
      screen.getByRole<HTMLButtonElement>('button', { name: en.actions.continue }).disabled,
    ).toBe(true)
    expect(screen.getByRole('button', { name: en.actions.newQuote })).toBeTruthy()
    expect(fetched).not.toHaveBeenCalled()
  })
})

describe('báo giá hết hạn (S7)', () => {
  function expired() {
    seed(quoteView(), 0)
    flowStore.dispatch({ type: 'guest/changed', field: 'fullName', value: 'An' })
    return render()
  }
  const press = async () => {
    await act(async () => {
      fireEvent.click(renew())
    })
  }

  it('khóa tiếp tục, ghi rõ giá cũ, không tự làm mới', () => {
    expired()
    expect(screen.getByText(checkout.expired.description)).toBeTruthy()
    expect(screen.getAllByText(checkout.summary.previousTotal).length).toBeGreaterThan(0)
    expect(screen.queryByText(checkout.summary.total)).toBeNull()
    expect(next().disabled).toBe(true)
    expect(fetched).not.toHaveBeenCalled()
  })

  it('lấy báo giá mới theo thao tác: một lời gọi, phân biệt giá cũ và mới, giữ thông tin khách', async () => {
    expired()
    answers.push({
      status: 'ok',
      quote: quoteView({ quoteId: 'q2', total: '5.200.000 ₫' }),
    })
    await press()
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(screen.getByText(checkout.expired.newTitle)).toBeTruthy()
    expect(screen.getByText('Giá theo báo giá trước đó: 4.800.000 ₫')).toBeTruthy()
    expect(screen.getByText('Tổng mới: 5.200.000 ₫')).toBeTruthy()
    expect(screen.getByText(checkout.expired.changed)).toBeTruthy()
    expect(screen.getByDisplayValue('An')).toBeTruthy()
    expect(next().disabled).toBe(false)
    expect(flowStore.get().quote?.quoteId).toBe('q2')
    // Ảnh phòng đã biết vẫn còn.
    expect(document.querySelectorAll('img')).toHaveLength(1)
  })

  it('báo giá mới không đổi điều gì: không nói là đã đổi', async () => {
    expired()
    answers.push({ status: 'ok', quote: quoteView({ quoteId: 'q2' }) })
    await press()
    expect(screen.queryByText(checkout.expired.changed)).toBeNull()
  })

  it('quá giới hạn: đếm giây, không tự gửi lại', async () => {
    expired()
    answers.push({ status: 'limited', retryAfterSeconds: 30 })
    await press()
    expect(screen.getByText(checkout.states.limited.title)).toBeTruthy()
    const wait = screen.getByRole<HTMLButtonElement>('button', { name: 'Thử lại sau 30 giây' })
    expect(wait.disabled).toBe(true)
    fireEvent.click(wait)
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('button', { name: checkout.actions.newQuote })).toBeNull()
  })

  it('gián đoạn: thử lại theo thao tác, thông tin khách còn', async () => {
    expired()
    await press()
    expect(screen.getByText(checkout.states.outage.title)).toBeTruthy()
    expect(screen.getByText(checkout.states.outage.dataKept)).toBeTruthy()
    answers.push({ status: 'ok', quote: quoteView({ quoteId: 'q3' }) })
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: checkout.actions.retry }))
    })
    expect(fetched).toHaveBeenCalledTimes(2)
    expect(screen.queryByText(checkout.states.outage.title)).toBeNull()
    expect(screen.getByDisplayValue('An')).toBeTruthy()
  })

  it('PMS đóng đặt phòng khi lấy báo giá: trạng thái đóng', async () => {
    expired()
    answers.push({ status: 'closed' })
    await press()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(checkout.states.closed.title)
    expect(flowStore.get().guest.fullName).toBe('An')
  })

  it('hết phòng: nêu đúng một lý do và lối về chọn phòng', async () => {
    expired()
    answers.push({ status: 'sold-out', slug: 'double-room' })
    await press()
    const alert = screen
      .getByText('Phòng đôi không còn đủ phòng.')
      .closest<HTMLElement>('[role="status"]')!
    expect(alert.textContent).not.toContain(checkout.refused.notPublished)
    expect(
      within(alert).getByRole('link', { name: checkout.actions.backToRooms }).getAttribute('href'),
    ).toContain('/rooms?checkIn=2027-03-05')
    expect(screen.queryByRole('button', { name: checkout.actions.newQuote })).toBeNull()
  })
})

describe('lối vào từ báo giá (S1)', () => {
  const contact = { href: 'tel:+84297000000', external: true }
  const summary = (continueHref: string | undefined, seconds = 900) =>
    renderIntl(
      <QuoteSummary
        quote={quoteView()}
        expires={deadlineIn(seconds)}
        priceUpdated={false}
        contact={contact}
        continueHref={continueHref}
        onRenew={() => {}}
        onChangeSelection={() => {}}
      />,
    )

  it('còn hạn: tiếp tục là nút chính, liên hệ vẫn còn', () => {
    summary('/booking?x=1')
    const go = screen.getByRole('link', { name: checkout.actions.start })
    expect(go.getAttribute('href')).toBe('/booking?x=1')
    expect(go.className).toContain('bg-primary')
    const call = screen.getByRole('link', { name: quoteText.contact })
    expect(call.className).toContain('border-primary')
    expect(screen.getByRole('button', { name: quoteText.change })).toBeTruthy()
  })

  it('hết hạn: không có lối tiếp tục', () => {
    summary('/booking?x=1', 0)
    expect(screen.queryByRole('link', { name: checkout.actions.start })).toBeNull()
    expect(screen.getByRole('button', { name: quoteText.renew })).toBeTruthy()
  })

  it('chưa đặt được trên website: như FE-06', () => {
    summary(undefined)
    expect(screen.queryByRole('link', { name: checkout.actions.start })).toBeNull()
    expect(screen.getByRole('link', { name: quoteText.contact }).className).toContain('bg-primary')
  })

  it('thanh dính đáy: bấm vùng tổng tiền mở báo giá, nút bên phải tiếp tục', () => {
    const view = vi.fn()
    const booking = {
      selection: rooms,
      stale: false,
      searching: false,
      quote: { phase: 'ready', quote: quoteView(), expires: deadlineIn(900) },
    } as unknown as BookingResults
    const { container } = renderIntl(
      <BookingBar booking={booking} continueHref="/booking?x=1" onQuote={() => {}} onView={view} />,
    )
    const bar = within(container.querySelector<HTMLElement>('[data-booking-bar]')!)
    const total = bar.getByRole('button', { name: `${quoteText.view}: 4.800.000 ₫` })
    expect(total.querySelector('svg')).toBeTruthy()
    fireEvent.click(total)
    expect(view).toHaveBeenCalledTimes(1)
    expect(bar.getByRole('link', { name: checkout.actions.start }).getAttribute('href')).toBe(
      '/booking?x=1',
    )
  })
})

describe('xem lại (S3)', () => {
  /** Đã qua bước thông tin khách. */
  function reviewing(view = quoteView(), notes = '') {
    seed(view)
    const typed = {
      fullName: 'Nguyễn Văn An',
      email: 'an@example.com',
      phone: '090 123 4567',
      notes,
    }
    for (const [field, value] of Object.entries(typed)) {
      flowStore.dispatch({ type: 'guest/changed', field: field as keyof typeof typed, value })
    }
    flowStore.dispatch({ type: 'guest/continued' })
  }
  const review = (over: Partial<GuestViewProps> = {}) =>
    renderIntl(<ReviewView {...props} {...over} />)
  const consent = () => screen.getByRole<HTMLInputElement>('checkbox')
  const submit = (name: string = checkout.actions.submitInstant) =>
    screen.getByRole<HTMLButtonElement>('button', { name })
  const noDeposit = {
    policyRevision: 1,
    required: false,
    none: true,
    deadlineHours: 24,
    text: '',
  }

  it('vào thẳng, không có báo giá: mời chọn phòng, không chuyển trang, không gọi gì', () => {
    review()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      checkout.states.noSelection.title,
    )
    expect(router.replace).not.toHaveBeenCalled()
    expect(fetched).not.toHaveBeenCalled()
  })

  it('đóng đặt phòng: trạng thái đóng', () => {
    reviewing()
    review({ bookingEnabled: false })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(checkout.states.closed.title)
    expect(router.replace).not.toHaveBeenCalled()
  })

  it('có báo giá nhưng chưa qua bước thông tin khách: đưa về bước đó, không hiện nút đặt', () => {
    seed()
    review()
    expect(went('replace')).toEqual([`/booking?${QUERY}`])
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(screen.queryByRole('button', { name: checkout.actions.submitInstant })).toBeNull()
  })

  it('sửa thông tin sau khi xem lại: phải qua lại bước thông tin khách và đồng ý lại', () => {
    reviewing()
    flowStore.dispatch({ type: 'consent/changed', accepted: true })
    flowStore.dispatch({ type: 'guest/changed', field: 'fullName', value: 'Bình' })
    review()
    expect(went('replace')).toEqual([`/booking?${QUERY}`])
    act(() => flowStore.dispatch({ type: 'guest/continued' }))
    expect(consent().checked).toBe(false)
  })

  it('hiện thông tin khách, yêu cầu đặc biệt khi có, hai lối chỉnh sửa và quay lại', () => {
    reviewing(quoteView(), 'Tầng cao')
    review()
    for (const value of ['Nguyễn Văn An', 'an@example.com', '090 123 4567', 'Tầng cao']) {
      expect(screen.getByText(value)).toBeTruthy()
    }
    const edits = screen.getAllByRole('link', { name: new RegExp(`^${checkout.actions.edit}: `) })
    expect(edits).toHaveLength(2)
    for (const link of [
      ...edits,
      ...screen.getAllByRole('link', { name: checkout.actions.backToEdit }),
    ]) {
      expect(link.getAttribute('href')).toBe(`/booking?${QUERY}`)
    }
    const steps = screen.getByRole('list', { name: checkout.stepsLabel })
    expect(steps.querySelector('[aria-current="step"]')?.textContent).toContain(
      checkout.steps.review,
    )
  })

  it('còn văn bản chỉ có bản gốc: cảnh báo cạnh ô đồng ý, gắn với ô, ngoài vùng thu gọn (D10)', () => {
    reviewing(quoteView({ originals: ['terms', 'privacy'] }))
    review()
    const warning = document.getElementById(consent().getAttribute('aria-describedby')!)!
    expect(warning.textContent).toContain(checkout.review.originals.title)
    expect([...warning.querySelectorAll('li')].map((item) => item.textContent)).toEqual([
      checkout.review.originals.terms,
      checkout.review.originals.privacy,
    ])
    expect(warning.closest('.max-xl\\:hidden')).toBeNull()
  })

  it('mọi văn bản đã có bản dịch: không cảnh báo cạnh ô đồng ý', () => {
    reviewing()
    review()
    expect(consent().hasAttribute('aria-describedby')).toBe(false)
    expect(screen.queryByText(checkout.review.originals.title)).toBeNull()
  })

  it('không có yêu cầu đặc biệt thì không dựng mục đó', () => {
    reviewing()
    review()
    expect(screen.queryByRole('heading', { name: checkout.guest.notes })).toBeNull()
  })

  it('tóm tắt: mở sẵn, đủ từng đêm của từng loại phòng, tổng, chính sách, hiệu lực; không mô tả', () => {
    reviewing()
    flowStore.dispatch({
      type: 'quote/received',
      locale: 'vi',
      quote: flowStore.get().quote!,
      facts: { 'double-room': { capacity: 2, description: 'Không hiện ở bước này.' } },
    })
    review()
    const summary = screen.getByRole('region', { name: checkout.summary.title })
    expect(
      within(summary)
        .getByRole('button', { name: checkout.summary.collapse })
        .getAttribute('aria-expanded'),
    ).toBe('true')
    expect(within(summary).getAllByRole('table')).toHaveLength(2)
    expect(summary.textContent).toContain('4.800.000 ₫')
    expect(summary.textContent).toContain('Hủy trước 24 giờ: miễn phí.')
    expect(summary.textContent).toContain(checkout.summary.validityTitle)
    expect(summary.textContent).toContain('15 phút')
    expect(summary.textContent).not.toContain('Không hiện ở bước này.')
  })

  it('Instant có cọc: số tiền, hạn, điều kiện; không ngân hàng; lời đồng ý gồm điều kiện cọc', () => {
    reviewing()
    const { container } = review()
    expect(screen.getByText('Số tiền đặt cọc: 2.400.000 ₫')).toBeTruthy()
    expect(screen.getByText('Cần đặt cọc trong 24 giờ sau khi đặt')).toBeTruthy()
    expect(screen.getByText(quoteText.transfer)).toBeTruthy()
    expect(container.textContent).not.toContain(checkout.result.deposit.accountNumber)
    expect(container.textContent).toContain('đồng ý với điều kiện đặt cọc ở trên')
    expect(container.textContent).toContain(checkout.review.instantNotice)
    expect(submit().disabled).toBe(true)
  })

  it('Instant không cọc: nói không yêu cầu đặt cọc; lời đồng ý thường', () => {
    reviewing(quoteView({ deposit: noDeposit }))
    const { container } = review()
    expect(screen.getByText(quoteText.noDeposit)).toBeTruthy()
    expect(container.textContent).not.toContain('điều kiện đặt cọc ở trên')
    expect(screen.queryByText(/Số tiền đặt cọc/)).toBeNull()
    expect(submit()).toBeTruthy()
  })

  it('không phải cọc mà khách sạn có văn bản riêng: vẫn nói rõ không yêu cầu', () => {
    reviewing(quoteView({ deposit: { ...noDeposit, text: 'Thanh toán khi nhận phòng.' } }))
    review()
    expect(screen.getByText(quoteText.noDeposit)).toBeTruthy()
    expect(screen.getByText('Thanh toán khi nhận phòng.')).toBeTruthy()
  })

  it('Request: cần khách sạn xác nhận, chưa giữ phòng, không chuyển khoản, nút gửi yêu cầu', () => {
    reviewing(quoteView({ bookingMode: 'REQUEST', deposit: { ...noDeposit, none: false } }))
    const { container } = review()
    expect(screen.getByText(checkout.review.requestNotice)).toBeTruthy()
    expect(screen.getByText(quoteText.request)).toBeTruthy()
    expect(container.textContent).not.toContain(quoteText.transfer)
    expect(container.textContent).not.toContain(checkout.review.instantNotice)
    expect(submit(checkout.actions.submitRequest).disabled).toBe(true)
  })

  it('đồng ý: chưa chọn sẵn, ba liên kết chính sách; chọn mới bấm được, bấm mới mở lượt gửi', async () => {
    reviewing()
    review()
    expect(consent().checked).toBe(false)
    expect(submit().getAttribute('aria-describedby')).toBe(
      screen.getByText(checkout.review.consentRequired).id,
    )
    for (const [name, href] of [
      ['Chính sách hủy', '/cancellation-policy'],
      ['Điều khoản đặt phòng', '/terms'],
      ['Quyền riêng tư', '/privacy'],
    ] as const) {
      expect(screen.getByRole('link', { name }).getAttribute('href')).toBe(href)
    }
    fireEvent.click(submit())
    expect(fetched).not.toHaveBeenCalled()

    fireEvent.click(consent())
    expect(submit().disabled).toBe(false)
    await act(async () => {
      fireEvent.click(submit())
    })
    // Website chưa trả lời được cửa mở lần đặt (mặc định của test): chưa gửi gì, thông tin và đồng ý còn.
    expect(fetched.mock.calls.map((call) => String((call as unknown[])[0]))).toEqual([
      '/api/booking/attempt',
    ])
    expect(flowStore.get()).toMatchObject({ phase: 'review', consent: true, sent: undefined })
    expect(screen.getByText(checkout.states.outage.title)).toBeTruthy()
    expect(router.push).not.toHaveBeenCalled()
  })

  it('hết hạn: khóa gửi, ẩn ô đồng ý, ghi rõ giá cũ, giữ thông tin khách, không tự lấy lại', () => {
    reviewing()
    flowStore.dispatch({ type: 'consent/changed', accepted: true })
    act(() => {
      flowStore.dispatch({
        type: 'quote/received',
        locale: 'vi',
        quote: toHandoff(stay, quoteView(), deadlineIn(0)),
      })
    })
    review()
    expect(screen.getByText(checkout.expired.description)).toBeTruthy()
    expect(screen.getByText(checkout.summary.previousTotal)).toBeTruthy()
    expect(screen.queryByRole('checkbox')).toBeNull()
    expect(submit().disabled).toBe(true)
    expect(screen.getByText('Nguyễn Văn An')).toBeTruthy()
    expect(renew()).toBeTruthy()
    expect(fetched).not.toHaveBeenCalled()
  })

  async function renewAfterExpiry(next: QuoteView) {
    reviewing()
    const old = toHandoff(stay, quoteView(), deadlineIn(0))
    flowStore.dispatch({ type: 'quote/received', locale: 'vi', quote: old })
    flowStore.dispatch({ type: 'consent/changed', accepted: true })
    answers.push({ status: 'ok', quote: next })
    const view = review()
    await act(async () => {
      fireEvent.click(renew())
    })
    return view
  }

  const comparison = () => screen.getByRole('region', { name: checkout.changes.compareTitle })

  it('báo giá mới khác giá: vẫn ở bước xem lại, so cũ và mới, đồng ý bị bỏ, lời đồng ý mới', async () => {
    const view = await renewAfterExpiry(quoteView({ quoteId: 'q2', total: '5.200.000 ₫' }))
    expect(fetched).toHaveBeenCalledTimes(1)
    expect(flowStore.get().phase).toBe('review')
    expect(router.replace).not.toHaveBeenCalled()
    expect(consent().checked).toBe(false)
    expect(submit().disabled).toBe(true)
    expect(screen.getByText(checkout.changes.titlePrice)).toBeTruthy()
    expect(comparison().textContent).toContain('4.800.000 ₫')
    expect(comparison().textContent).toContain('5.200.000 ₫')
    expect(screen.getByText(checkout.changes.unchanged)).toBeTruthy()
    expect(view.container.textContent).toContain(checkout.summary.validityTitle)
    expect(view.container.textContent).toContain('đồng ý với giá, điều kiện đặt cọc')
    // Rời trang (đọc chính sách) rồi quay lại: bảng so sánh còn.
    view.unmount()
    review()
    expect(comparison()).toBeTruthy()
  })

  it('báo giá mới đổi sang chế độ yêu cầu: nút và lưu ý đổi theo, đòi đồng ý lại', async () => {
    await renewAfterExpiry(
      quoteView({ quoteId: 'q2', bookingMode: 'REQUEST', deposit: { ...noDeposit, none: false } }),
    )
    expect(submit(checkout.actions.submitRequest).disabled).toBe(true)
    expect(screen.getByText(checkout.changes.titleMany)).toBeTruthy()
    expect(comparison().textContent).toContain(MESSAGES.vi.booking.results.modeInstant)
    expect(comparison().textContent).toContain(MESSAGES.vi.booking.results.modeRequest)
    expect(consent().checked).toBe(false)
  })

  it('lấy báo giá mới không thành: giữ khóa, nêu đúng lý do, thông tin còn', async () => {
    reviewing()
    flowStore.dispatch({
      type: 'quote/received',
      locale: 'vi',
      quote: toHandoff(stay, quoteView(), deadlineIn(0)),
    })
    answers.push({ status: 'sold-out', slug: 'double-room' })
    review()
    await act(async () => {
      fireEvent.click(renew())
    })
    expect(screen.getByText('Phòng đôi không còn đủ phòng.')).toBeTruthy()
    expect(submit().disabled).toBe(true)
    expect(screen.getByText('Nguyễn Văn An')).toBeTruthy()
  })

  it('đổi ngôn ngữ: về bước thông tin khách, giữ dữ liệu, đồng ý bị bỏ (D5)', () => {
    reviewing()
    flowStore.dispatch({ type: 'consent/changed', accepted: true })
    flowStore.dispatch({ type: 'locale/entered', locale: 'en' })
    renderIntl(<ReviewView {...props} />, 'en')
    expect(went('replace')).toEqual([`/en/booking?${QUERY}`])
    expect(flowStore.get()).toMatchObject({ consent: false, phase: 'editing' })
    expect(flowStore.get().guest.fullName).toBe('Nguyễn Văn An')
  })
})

describe('khối báo giá ghim (từ 1280)', () => {
  const contact = { href: 'tel:+84297000000', external: true }
  const pinned = (seconds = 900) =>
    renderIntl(
      <QuoteSummary
        pinned
        quote={quoteView()}
        expires={deadlineIn(seconds)}
        priceUpdated={false}
        contact={contact}
        continueHref="/booking?x=1"
        onRenew={() => {}}
        onChangeSelection={() => {}}
      />,
    )
  const parts = (container: HTMLElement) => ({
    details: container.querySelector<HTMLElement>('[data-quote-details]')!,
    footer: container.querySelector<HTMLElement>('[data-quote-pinned]')!,
  })

  it('tổng tiền và nút tiếp tục nằm ngoài vùng cuộn; chi tiết và nút phụ nằm trong', () => {
    const { details, footer } = parts(pinned().container)
    expect(details.className).toContain('overflow-y-auto')
    expect(footer.textContent).toContain('4.800.000 ₫')
    expect(within(footer).getByRole('link', { name: checkout.actions.start })).toBeTruthy()
    expect(within(details).queryByRole('link', { name: checkout.actions.start })).toBeNull()
    expect(within(details).getByRole('link', { name: quoteText.contact })).toBeTruthy()
    expect(within(details).getByRole('button', { name: quoteText.change })).toBeTruthy()
    expect(details.textContent).toContain('Hủy trước 24 giờ: miễn phí.')
  })

  it('hết hạn: nút lấy báo giá mới được ghim', () => {
    const { footer } = parts(pinned(0).container)
    expect(within(footer).getByRole('button', { name: quoteText.renew })).toBeTruthy()
    expect(screen.queryByRole('link', { name: checkout.actions.start })).toBeNull()
  })
})
