import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ContactContent } from '@/features/contact/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { stubTurnstileWidget } from '@/test/turnstile'
import { ContactView } from './ContactView'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { contact: text, location } = MESSAGES.vi
const MAP = 'https://maps.example/hotel'
const full: ContactContent = {
  intro: { title: { text: 'Giữ liên lạc' }, body: { text: 'Đoạn một.' } },
  image: { src: '/media/gallery/p1?v=1&variant=detail', alt: 'Hồ bơi' },
  receptionHours: { text: '07:00 – 22:00' },
  mapUrl: MAP,
  features: [
    { icon: 'HEADSET', title: { text: 'Hỗ trợ' }, description: { text: 'Mô tả một' } },
    { icon: 'KHOA_LA', title: { text: 'Phản hồi' } },
    { title: { text: 'Đặt phòng' } },
    { icon: 'BED', title: { text: 'Lưu trú' } },
  ],
  inquiryAvailable: true,
  privacyPublished: true,
}
const contact = {
  address: '1 Đường Biển, Phường A',
  phone: '+84 90 000 0000',
  email: 'stay@example.com',
}
const render = (content: ContactContent | undefined, contacts = contact) =>
  renderIntl(
    <ContactView
      content={content}
      hotelName="Khách sạn A"
      image={{ src: '/instance/hero/contact.webp' }}
      contact={contacts}
      turnstileSiteKey="unit-turnstile-site-key-01"
    />,
  )
const headings = (level: number) =>
  screen.queryAllByRole('heading', { level }).map((heading) => heading.textContent)

const fetchMock = vi.fn()
const answer = (status: string, code = 202, extra: object = {}) =>
  Promise.resolve(Response.json({ status, ...extra }, { status: code }))
let clock = 0
let widget: ReturnType<typeof stubTurnstileWidget>

beforeEach(() => {
  widget = stubTurnstileWidget()
  clock = 0
  fetchMock.mockReset().mockImplementation(() => answer('accepted'))
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

const field = (label: string) => screen.getByLabelText(new RegExp(`^${label}`))
const submitButton = () => screen.getByRole('button', { name: text.form.submit })

function fill() {
  fireEvent.change(field(text.form.fullName), { target: { value: ' Trần Thị Lan ' } })
  fireEvent.change(field(text.form.email), { target: { value: 'lan@example.com' } })
  fireEvent.change(field(text.form.subject), { target: { value: 'ROOMS' } })
  fireEvent.change(field(text.form.message), {
    target: { value: 'Phòng gia đình có nôi không?' },
  })
}

const press = async () => {
  await act(async () => {
    fireEvent.click(submitButton())
  })
}
const body = (call: number) => JSON.parse(String(fetchMock.mock.calls[call][1].body))

describe('trang Liên hệ Modern Tropical (M13)', () => {
  it('đủ dữ liệu: banner chuẩn, breadcrumb, các mục theo mockup', () => {
    const { container } = render(full)
    expect(headings(1)).toEqual([text.title])
    const hero = container.querySelector('.mt-hero')
    expect(hero?.classList.contains('mt-hero-page')).toBe(true)
    expect(hero?.getAttribute('data-header')).toBe('transparent')
    expect(hero?.getAttribute('data-header-wash')).toBeNull()
    expect(headings(2)).toEqual(['Giữ liên lạc', text.form.title, text.support.title])
    expect(headings(3)).toEqual([
      text.details.address,
      text.details.phone,
      text.details.email,
      text.details.hours,
      'Hỗ trợ',
      'Phản hồi',
      'Đặt phòng',
      'Lưu trú',
    ])
    expect(screen.getByRole('img', { name: 'Hồ bơi' })).toBeTruthy()
    // Không bản đồ, không nút chỉ đường (C11).
    expect(container.querySelector('iframe')).toBeNull()
  })

  it('địa chỉ mở mapUrl ở thẻ mới; điện thoại và email là liên kết', () => {
    render(full)
    const address = screen.getByRole('link', { name: new RegExp(`^${contact.address}`) })
    expect(address.getAttribute('href')).toBe(MAP)
    expect(address.getAttribute('target')).toBe('_blank')
    expect(address.getAttribute('rel')).toBe('noopener noreferrer')
    expect(address.textContent).toContain(location.newTab)
    expect(screen.getByRole('link', { name: contact.phone }).getAttribute('href')).toBe(
      'tel:+84900000000',
    )
    expect(screen.getByRole('link', { name: contact.email }).getAttribute('href')).toBe(
      'mailto:stay@example.com',
    )
  })

  it('không mapUrl: địa chỉ là chữ; không giờ lễ tân: không dòng và không mặc định 24/7', () => {
    const { container } = render({ ...full, mapUrl: undefined, receptionHours: undefined })
    expect(screen.queryByRole('link', { name: new RegExp(`^${contact.address}`) })).toBeNull()
    expect(screen.queryByText(text.details.hours)).toBeNull()
    expect(container.textContent).not.toContain('24/7')
  })

  it('chưa nhập nội dung: ẩn tiêu đề riêng, ảnh và dải; liên hệ vẫn còn', () => {
    render({ intro: {}, features: [], inquiryAvailable: false, privacyPublished: false })
    expect(headings(2)).toEqual([text.intro.eyebrow, text.direct.title])
    expect(screen.queryByRole('img', { name: 'Hồ bơi' })).toBeNull()
    expect(screen.queryByText(text.support.title)).toBeNull()
  })

  it('biểu mẫu chưa nhận được: thẻ liên hệ trực tiếp, không có biểu mẫu', () => {
    const { container } = render({ ...full, inquiryAvailable: false })
    expect(container.querySelector('form')).toBeNull()
    expect(screen.getByRole('link', { name: text.direct.call }).getAttribute('href')).toBe(
      'tel:+84900000000',
    )
    expect(screen.getByRole('link', { name: text.direct.email }).getAttribute('href')).toBe(
      'mailto:stay@example.com',
    )
  })

  it('không biểu mẫu và không cách liên hệ trực tiếp: không dựng thẻ phải', () => {
    render({ ...full, inquiryAvailable: false }, { address: 'Địa chỉ', phone: '', email: '' })
    expect(screen.queryByText(text.direct.title)).toBeNull()
  })

  it('nội dung công bố không đọc được: liên hệ, thẻ trực tiếp, thông báo, không biểu mẫu', () => {
    const { container } = render(undefined)
    expect(container.querySelector('form')).toBeNull()
    expect(screen.getByText(text.unavailable.title)).toBeTruthy()
    expect(screen.getByText(text.direct.title)).toBeTruthy()
    expect(screen.getByText(MESSAGES.vi.states.retry).getAttribute('href')).toBe('')
  })
})

describe('biểu mẫu liên hệ', () => {
  it('đã công bố quyền riêng tư: liên kết mở tab mới, giữ chữ đang gõ', () => {
    render(full)
    const link = screen.getByRole('link', { name: text.form.privacyLink })
    expect(link.getAttribute('href')).toBe('/privacy')
    expect(link.getAttribute('target')).toBe('_blank')
    expect(link.getAttribute('rel')).toBe('noopener')
  })

  it('chưa công bố: chỉ có dòng ghi chú, không liên kết', () => {
    render({ ...full, privacyPublished: false })
    expect(screen.getByText(text.form.privacy)).toBeTruthy()
    expect(screen.queryByRole('link', { name: text.form.privacyLink })).toBeNull()
  })

  it('đủ bốn trường theo mockup, bắt buộc, có nhãn; chủ đề năm lựa chọn', () => {
    const { container } = render(full)
    for (const label of [
      text.form.fullName,
      text.form.email,
      text.form.subject,
      text.form.message,
    ]) {
      expect((field(label) as HTMLInputElement).required).toBe(true)
    }
    const options = within(field(text.form.subject)).getAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual([
      text.form.subjectPlaceholder,
      ...Object.values(text.subjects),
    ])
    expect(screen.getByText(text.form.privacy)).toBeTruthy()
    // Trình duyệt không bao giờ tự gửi bằng GET.
    expect(container.querySelector('form')?.getAttribute('method')).toBe('post')
    const trap = container.querySelector('input[name="website"]')
    expect(trap?.getAttribute('tabindex')).toBe('-1')
    expect(trap?.closest('[aria-hidden]')).toBeTruthy()
  })

  it('để trống: báo lỗi từng trường, focus tóm tắt, không gọi gì', async () => {
    render(full)
    await press()
    const summary = screen.getByRole('alert')
    expect(document.activeElement).toBe(summary)
    expect(
      within(summary)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual([
      text.errors.fullName.required,
      text.errors.email.required,
      text.errors.subject.required,
      text.errors.message.required,
    ])
    expect(field(text.form.email).getAttribute('aria-invalid')).toBe('true')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('gửi hợp lệ: dữ liệu đã chuẩn hóa, báo đã tiếp nhận, không nói email đã gửi', async () => {
    const { container } = render(full)
    fill()
    clock = 9_000
    await press()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/contact')
    expect(body(0)).toMatchObject({
      locale: 'vi',
      fullName: 'Trần Thị Lan',
      email: 'lan@example.com',
      subject: 'ROOMS',
      website: '',
      elapsedMs: 9_000,
    })
    expect(Object.keys(body(0))).not.toContain('to')
    expect(screen.getByText(text.result.accepted.title)).toBeTruthy()
    expect(container.querySelector('form')).toBeNull()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: text.result.accepted.again }))
    })
    expect((field(text.form.fullName) as HTMLInputElement).value).toBe('')
  })

  it('bấm đúp khi đang gửi chỉ tạo một lời gọi; nút bận', async () => {
    let finish: (response: Response) => void = () => {}
    fetchMock.mockImplementation(() => new Promise<Response>((resolve) => (finish = resolve)))
    const { container } = render(full)
    fill()
    const form = container.querySelector('form') as HTMLFormElement
    await act(async () => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const button = form.querySelector('button[type="submit"]') as HTMLButtonElement
    expect(button.disabled).toBe(true)
    expect(button.getAttribute('aria-busy')).toBe('true')
    await act(async () => finish(Response.json({ status: 'accepted' }, { status: 202 })))
    await waitFor(() => expect(screen.getByText(text.result.accepted.title)).toBeTruthy())
  })

  it('chưa rõ kết quả: giữ dữ liệu; gửi lại cùng mã, đổi nội dung thì mã mới', async () => {
    fetchMock.mockImplementation(() => Promise.reject(new TypeError('mạng')))
    render(full)
    fill()
    await press()
    expect(screen.getByText(text.result.unknown.title)).toBeTruthy()
    expect(screen.queryByText(text.result.accepted.title)).toBeNull()
    expect((field(text.form.email) as HTMLInputElement).value).toBe('lan@example.com')
    await press()
    expect(body(1).submissionId).toBe(body(0).submissionId)
    fireEvent.change(field(text.form.message), { target: { value: 'Một câu hỏi khác hẳn.' } })
    await press()
    expect(body(2).submissionId).not.toBe(body(0).submissionId)
  })

  it('xung đột mã: lần gửi sau dùng mã mới', async () => {
    fetchMock.mockImplementationOnce(() => answer('conflict', 409))
    render(full)
    fill()
    await press()
    await press()
    expect(body(1).submissionId).not.toBe(body(0).submissionId)
  })

  it.each(['blocked', 'limited', 'unavailable'] as const)(
    '%s: báo chưa gửi được kèm điện thoại, email; không báo thành công',
    async (status) => {
      fetchMock.mockImplementation(() => answer(status, 503))
      render(full)
      fill()
      await press()
      const alert = screen.getByRole('alert')
      expect(alert.textContent).toContain(text.result[status].description)
      expect(within(alert).getByRole('link', { name: contact.phone })).toBeTruthy()
      expect(within(alert).getByRole('link', { name: contact.email })).toBeTruthy()
      expect(screen.queryByText(text.result.accepted.title)).toBeNull()
    },
  )

  it('server báo trường sai: lỗi cạnh trường đó', async () => {
    fetchMock.mockImplementation(() => answer('invalid', 400, { fields: ['email'] }))
    render(full)
    fill()
    await press()
    expect(field(text.form.email).getAttribute('aria-invalid')).toBe('true')
    expect(screen.getByRole('alert').textContent).toContain(text.errors.email.format)
  })

  it('phản hồi không phải JSON: chưa rõ', async () => {
    fetchMock.mockImplementation(() => Promise.resolve(new Response('<html>', { status: 500 })))
    render(full)
    fill()
    await press()
    expect(screen.getByText(text.result.unknown.title)).toBeTruthy()
  })

  it('không lưu dữ liệu khách vào bộ nhớ trình duyệt hay URL', async () => {
    const stored = vi.spyOn(Storage.prototype, 'setItem')
    render(full)
    fill()
    await press()
    expect(stored).not.toHaveBeenCalled()
    expect(window.location.href).not.toContain('lan')
  })
})

describe('xác minh chống bot trên biểu mẫu (FE-09 M4)', () => {
  const { antiBot } = MESSAGES.vi
  const disabled = () => (submitButton() as HTMLButtonElement).disabled

  it('chưa xác minh: nút khóa và nói bước còn thiếu; token hết hạn thì khóa lại', async () => {
    widget = stubTurnstileWidget({ auto: false })
    render(full)
    fill()
    expect(disabled()).toBe(true)
    expect(screen.getByText(antiBot.waiting).id).toBe(
      submitButton().getAttribute('aria-describedby'),
    )
    expect(widget.latest()).toMatchObject({
      action: 'contact_inquiry',
      language: 'vi',
      appearance: 'interaction-only',
    })
    act(() => widget.latest().callback('widget-token-a'))
    expect(disabled()).toBe(false)
    act(() => widget.latest()['expired-callback']())
    expect(disabled()).toBe(true)
    expect(screen.getByText(antiBot.expired)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('câu hướng dẫn chỉ hiện ra khi widget hiện cho khách', () => {
    let resized = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resized = callback
        }
        observe() {}
        disconnect() {}
      },
    )
    widget = stubTurnstileWidget({ auto: false })
    render(full)
    const status = () => screen.getByText(antiBot.waiting)
    expect(status().className).toBe('sr-only')
    const box = screen.getByTestId('turnstile')
    Object.defineProperty(box, 'clientHeight', { configurable: true, value: 69 })
    act(() => resized())
    expect(status().className).not.toContain('sr-only')
  })

  it('xác minh lỗi: thông báo, điện thoại và email của khách sạn, thử lại được', () => {
    widget = stubTurnstileWidget({ auto: false })
    render(full)
    act(() => void widget.latest()['error-callback']('600010'))
    const notice = screen.getByText(antiBot.error.title).closest('div')!.parentElement!
    expect(within(notice).getByRole('link', { name: contact.phone })).toBeTruthy()
    expect(within(notice).getByRole('link', { name: contact.email })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: antiBot.retry }))
    expect(widget.reset).toHaveBeenCalledOnce()
  })

  it('console chỉ ghi mã lỗi số của widget, không ghi giá trị khác', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    widget = stubTurnstileWidget({ auto: false })
    render(full)
    act(() => void widget.latest()['error-callback']('110200'))
    act(() => void widget.latest()['error-callback']('secret-or-token lan@example.com'))
    expect(warn.mock.calls).toEqual([
      ['[turnstile] widget error 110200'],
      ['[turnstile] widget error unknown'],
    ])
  })

  it('mỗi lần gửi một token mới', async () => {
    fetchMock.mockImplementation(() => answer('challenge-failed', 403))
    render(full)
    fill()
    clock = 10_000
    await press()
    expect(screen.getByText(text.result['challenge-failed'].title)).toBeTruthy()
    await press()
    expect(body(0).turnstileToken).toBeTruthy()
    expect(body(1).turnstileToken).not.toBe(body(0).turnstileToken)
  })

  it('website chưa cấu hình: không gửi được, chỉ cách liên hệ', () => {
    renderIntl(<ContactView content={full} hotelName="Khách sạn A" contact={contact} />)
    expect(disabled()).toBe(true)
    expect(screen.getByText(antiBot.unavailable.title)).toBeTruthy()
    expect(widget.render).not.toHaveBeenCalled()
  })
})
