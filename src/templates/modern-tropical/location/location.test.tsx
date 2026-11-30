import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LocationContent } from '@/features/content/location-view'
import { MESSAGES, renderIntl } from '@/test/render'
import { LocationLoading } from './LocationLoading'
import { LocationView } from './LocationView'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { location: text } = MESSAGES.vi
const EMBED = 'https://www.google.com/maps/embed?pb=!1m18'
const MAP = 'https://maps.example/hotel'
const photo = (n: number) => ({ src: `/media/gallery/p${n}?v=1&variant=detail`, alt: `Ảnh ${n}` })
const place = (n: number) => ({ name: { text: `Địa điểm ${n}` }, distanceKm: n + 0.5 })
const full: LocationContent = {
  intro: { title: { text: 'Ngay trung tâm' }, body: { text: 'Đoạn một.' } },
  mapEmbedUrl: EMBED,
  directionsUrl: MAP,
  routes: [
    {
      type: 'AIRPORT',
      title: { text: 'Từ sân bay' },
      description: { text: 'Mô tả đường đi' },
      origin: { text: 'Sân bay' },
      distanceKm: 35.4,
      duration: { from: 45, to: 60 },
      image: photo(1),
    },
    { type: 'KHOA_LA', title: { text: 'Từ bến xe' }, duration: { from: 8 } },
  ],
  attractions: [place(1), place(2), place(3), place(4), place(5), place(6)],
  closing: { title: { text: 'Lên kế hoạch' }, body: { text: 'Đến chơi.' }, image: photo(2) },
}
const contact = {
  address: '1 Đường Biển, Phường A',
  phone: '+84 90 000 0000',
  email: 'stay@example.com',
}
const render = (content: LocationContent | undefined, contacts = contact) =>
  renderIntl(
    <LocationView
      content={content}
      hotelName="Khách sạn A"
      image={{ src: '/instance/hero/location.webp' }}
      contact={contacts}
    />,
  )
const headings = (level: number) =>
  screen.queryAllByRole('heading', { level }).map((heading) => heading.textContent)
const directions = () => screen.queryAllByRole('link', { name: new RegExp(`^${text.directions}`) })

const fetchMock = vi.fn()
beforeEach(() => {
  fetchMock.mockReset().mockResolvedValue({})
  vi.stubGlobal('fetch', fetchMock)
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('trang Vị trí Modern Tropical (M12)', () => {
  it('đủ dữ liệu: banner chuẩn, breadcrumb, các mục theo thứ tự mockup', () => {
    const { container } = render(full)
    expect(headings(1)).toEqual([text.title])
    const hero = container.querySelector('.mt-hero')
    expect(hero?.classList.contains('mt-hero-page')).toBe(true)
    expect(hero?.getAttribute('data-header')).toBe('transparent')
    expect(screen.getByRole('navigation', { name: MESSAGES.vi.ui.breadcrumb })).toBeTruthy()
    expect(headings(2)).toEqual([
      'Ngay trung tâm',
      'Đường đến Khách sạn A',
      'Khám phá quanh Khách sạn A',
      'Lên kế hoạch',
    ])
    expect(headings(3)).toEqual([
      text.contact.address,
      text.contact.phone,
      text.contact.email,
      'Từ sân bay',
      'Từ bến xe',
      'Địa điểm 1',
      'Địa điểm 2',
      'Địa điểm 3',
      'Địa điểm 4',
    ])
  })

  it('thẻ liên hệ gọi, gửi email và mở mapUrl ở thẻ mới', () => {
    render(full)
    expect(screen.getByRole('link', { name: contact.phone }).getAttribute('href')).toBe(
      'tel:+84900000000',
    )
    expect(screen.getByRole('link', { name: contact.email }).getAttribute('href')).toBe(
      'mailto:stay@example.com',
    )
    expect(directions()).toHaveLength(2)
    for (const link of directions()) {
      expect(link.getAttribute('href')).toBe(MAP)
      expect(link.getAttribute('target')).toBe('_blank')
      expect(link.getAttribute('rel')).toBe('noopener noreferrer')
      expect(link.textContent).toContain(text.newTab)
    }
  })

  it('sơ đồ cần điểm đi và khoảng cách hoặc thời gian; số định dạng theo ngôn ngữ', () => {
    render(full)
    const [airport, other] = within(
      screen.getByRole('region', { name: 'Đường đến Khách sạn A' }),
    ).getAllByRole('listitem')
    expect(airport?.textContent).toContain('Sân bay')
    expect(airport?.textContent).toContain('≈ 45–60 phút')
    expect(airport?.textContent).toContain('(35,4 km)')
    expect(airport?.textContent).toContain('Khách sạn A')
    // Không có điểm đi: không sơ đồ.
    expect(other?.textContent).toBe('Từ bến xe')
  })

  it('hiện bốn địa điểm, "Xem tất cả" mở phần còn lại tại chỗ rồi thu gọn', () => {
    render(full)
    const button = screen.getByRole('button', { name: text.attractions.all })
    expect(button.getAttribute('aria-expanded')).toBe('false')
    // Địa điểm ẩn vẫn nằm trong HTML.
    expect(screen.getByText('Địa điểm 6').closest('li')?.hidden).toBe(true)

    fireEvent.click(button)

    expect(button.getAttribute('aria-expanded')).toBe('true')
    expect(button.textContent).toBe(text.attractions.less)
    expect(screen.getByText('Địa điểm 6').closest('li')?.hidden).toBe(false)
    fireEvent.click(button)
    expect(screen.getByText('Địa điểm 6').closest('li')?.hidden).toBe(true)
  })

  it('từ bốn địa điểm trở xuống không có nút', () => {
    render({ ...full, attractions: [place(1), place(2), place(3), place(4)] })
    expect(screen.queryByRole('button', { name: text.attractions.all })).toBeNull()
  })

  it('bản đồ: iframe tải lười, có tên, bị giới hạn quyền, đúng địa chỉ đã công bố', async () => {
    render(full)
    const frame = await screen.findByTitle('Bản đồ vị trí Khách sạn A')
    expect(frame.getAttribute('src')).toBe(EMBED)
    expect(frame.getAttribute('loading')).toBe('lazy')
    expect(frame.getAttribute('sandbox')).not.toContain('allow-top-navigation')
  })

  it('bản đồ ngoài màn hình: chưa dựng iframe, chưa gọi Google cho tới khi tới gần', () => {
    let reach: () => void = () => {}
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
          reach = () => callback([{ isIntersecting: true }])
        }
        observe() {}
        disconnect() {}
      },
    )
    const { container } = render(full)
    expect(container.querySelector('iframe')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()

    act(() => reach())

    expect(container.querySelector('iframe')).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('bản đồ: kiểm tra không cookie; không tới được Google thì thay bằng khối mở bản đồ', async () => {
    fetchMock.mockRejectedValue(new TypeError('blocked'))
    render(full)
    await waitFor(() => expect(screen.getByRole('status').textContent).toBe(text.map.failed))
    expect(fetchMock).toHaveBeenCalledWith(
      EMBED,
      expect.objectContaining({ mode: 'no-cors', credentials: 'omit' }),
    )
    expect(screen.queryByTitle('Bản đồ vị trí Khách sạn A')).toBeNull()
    expect(screen.getByRole('link', { name: new RegExp(`^${text.map.open}`) })).toBeTruthy()
  })

  it('bản đồ: quá hạn cũng coi là không tải được', async () => {
    vi.useFakeTimers()
    fetchMock.mockImplementation(
      (_: string, { signal }: { signal: AbortSignal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener('abort', () => reject(new DOMException('abort', 'AbortError')))
        }),
    )
    render(full)
    await act(() => vi.advanceTimersByTimeAsync(15_001))
    expect(screen.getByRole('status').textContent).toBe(text.map.failed)
  })

  it('chưa có địa chỉ nhúng: ô bản đồ là khối mở bản đồ, không gọi Google', () => {
    const { container } = render({ ...full, mapEmbedUrl: undefined })
    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.getByText(text.map.external)).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('không địa chỉ nhúng và không mapUrl: không ô bản đồ, không nút chỉ đường', () => {
    const { container } = render({ ...full, mapEmbedUrl: undefined, directionsUrl: undefined })
    expect(container.querySelector('iframe')).toBeNull()
    expect(screen.queryByText(text.map.external)).toBeNull()
    expect(directions()).toEqual([])
    expect(screen.getByRole('group', { name: text.contact.label })).toBeTruthy()
  })

  it('chưa nhập gì: eyebrow làm tiêu đề, còn thẻ liên hệ; không mục nào được bịa ra', () => {
    const { container } = render({
      intro: {},
      routes: [],
      attractions: [],
    })
    expect(headings(2)).toEqual([text.intro.eyebrow])
    expect(container.querySelector('.mt-cta')).toBeNull()
    expect(screen.queryByText(text.routes.eyebrow)).toBeNull()
    expect(screen.queryByText(text.attractions.eyebrow)).toBeNull()
  })

  it('rỗng cả địa chỉ, điện thoại, email: không có thẻ liên hệ', () => {
    render(full, {} as typeof contact)
    expect(screen.queryByRole('group', { name: text.contact.label })).toBeNull()
  })

  it('nội dung không đọc được: banner, thẻ liên hệ, thông báo và "Thử lại" là liên kết thường', () => {
    const { container } = render(undefined)
    expect(headings(1)).toEqual([text.title])
    expect(screen.getByText(contact.address)).toBeTruthy()
    expect(screen.getByText(text.unavailable.title)).toBeTruthy()
    // `href` rỗng không có vai trò liên kết trong jsdom: tìm theo chữ.
    expect(screen.getByText(MESSAGES.vi.states.retry).getAttribute('href')).toBe('')
    expect(container.querySelector('iframe')).toBeNull()
  })

  it('chưa có ảnh: khung cùng chỗ, không báo lỗi ảnh; dải cuối không ảnh vẫn có chữ và nút', () => {
    const { container } = render({
      ...full,
      closing: { title: { text: 'Lên kế hoạch' } },
    })
    expect(container.querySelector('.mt-cta')?.getAttribute('data-has-image')).toBe('false')
    expect(container.querySelector('.mt-cta-art')).toBeNull()
    // Một cách di chuyển và sáu địa điểm không ảnh.
    expect(container.querySelectorAll('[data-photo="none"]')).toHaveLength(7)
    expect(screen.queryByText(MESSAGES.vi.ui.imageUnavailable)).toBeNull()
  })

  it('khung chờ khai cùng kiểu header với trang', () => {
    const { container } = renderIntl(<LocationLoading hasImage />)
    expect(container.querySelector('[data-header="transparent"]')).toBeTruthy()
  })
})
