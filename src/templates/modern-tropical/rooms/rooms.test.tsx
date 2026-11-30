import { fireEvent, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { CatalogRoom, RoomDetail } from '@/features/rooms/view-model'
import { MESSAGES, renderIntl } from '@/test/render'
import { CatalogLoading } from './CatalogLoading'
import { MoreRooms } from './MoreRooms'
import { RoomDetailView } from './RoomDetailView'
import { RoomsCatalog } from './RoomsCatalog'

vi.mock('next/navigation', async () => (await import('@/test/navigation-mock')).navigationModule)

const { rooms: text, home, shell } = MESSAGES.vi
const phone = { href: 'tel:+84900000000', external: true }

const card: CatalogRoom = {
  slug: 'phong-doi',
  name: 'Phòng đôi',
  capacity: 2,
  description: 'Mô tả',
  amenities: ['wifi', 'airConditioning'],
}
const photo = (n: number) => ({
  id: `${n}`,
  src: `/media/room-types/phong-doi/${n}?v=1&variant=detail`,
  thumb: `/media/room-types/phong-doi/${n}?v=1`,
  alt: `Ảnh ${n}`,
})
const detail: RoomDetail = {
  slug: 'phong-doi',
  name: 'Phòng đôi',
  capacity: 2,
  description: 'Mô tả <b>không phải HTML</b>',
  amenities: ['wifi'],
  photos: [photo(1), photo(2), photo(3)],
  coverIndex: 1,
}
const renderDetail = (room: Partial<RoomDetail> = {}, cancellationText?: string) =>
  renderIntl(
    <RoomDetailView
      room={{ ...detail, ...room }}
      contact={phone}
      cancellation={{ cancellationText }}
      more={null}
    />,
  )

describe('danh mục phòng', () => {
  it('một H1, số loại phòng, mỗi thẻ một liên kết tới chi tiết; không giá', () => {
    const { container } = renderIntl(
      <RoomsCatalog rooms={[card]} hotelName="Khách sạn A" contact={phone} />,
    )
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(text.catalog.title)
    expect(screen.getByText('Chọn loại phòng phù hợp cho kỳ nghỉ tại Khách sạn A.')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 2, name: '1 loại phòng' })).toBeTruthy()
    const links = screen.getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/rooms/phong-doi'])
    expect(screen.getByRole('list', { name: MESSAGES.vi.amenities.label }).textContent).toContain(
      MESSAGES.vi.amenities.airConditioning,
    )
    expect(container.textContent).not.toMatch(/VND|₫/)
  })

  it('thanh tìm phòng vô hiệu, không form', () => {
    const { container } = renderIntl(<RoomsCatalog rooms={[card]} hotelName="A" contact={phone} />)
    const controls = container.querySelectorAll('input, select, button')
    expect(controls).toHaveLength(4)
    for (const control of controls) expect(control.matches(':disabled')).toBe(true)
    expect(container.querySelector('form')).toBeNull()
    expect(screen.getByText(home.search.unavailable)).toBeTruthy()
  })

  it('rỗng: thông báo và liên hệ khách sạn', () => {
    renderIntl(<RoomsCatalog rooms={[]} hotelName="A" contact={phone} />)
    expect(screen.getByRole('heading', { level: 2, name: text.catalog.empty.title })).toBeTruthy()
    expect(screen.getByRole('link', { name: text.contactHotel }).getAttribute('href')).toBe(
      phone.href,
    )
  })

  it.each([
    ['có ảnh', { src: '/instance/hero/rooms.webp', headerWash: false, strongShade: false }],
    ['không ảnh', undefined],
  ])('khung chờ khai cùng kiểu header với trang (%s)', (_, image) => {
    const headers = (container: HTMLElement) =>
      [...container.querySelectorAll('[data-header]')].map((node) =>
        node.getAttribute('data-header'),
      )
    const page = renderIntl(<RoomsCatalog rooms={[]} hotelName="A" contact={phone} image={image} />)
    const expected = headers(page.container)
    page.unmount()
    expect(
      headers(renderIntl(<CatalogLoading hasImage={image !== undefined} />).container),
    ).toEqual(expected)
  })
})

describe('chi tiết loại phòng', () => {
  const gallery = () => within(screen.getByRole('group', { name: text.gallery.label }))
  const current = () =>
    gallery()
      .getAllByRole('button')
      .findIndex((button) => button.getAttribute('aria-current') === 'true') - 2

  it('gallery mở ở ảnh bìa; mũi tên quay vòng; ảnh nhỏ chọn ảnh; phím mũi tên', () => {
    renderDetail()
    expect(gallery().getByText('2 / 3')).toBeTruthy()
    expect(gallery().getByRole('img', { name: 'Ảnh 2' })).toBeTruthy()
    const next = gallery().getByRole('button', { name: text.gallery.next })
    fireEvent.click(next)
    fireEvent.click(next)
    expect(gallery().getByText('1 / 3')).toBeTruthy()
    fireEvent.click(gallery().getByRole('button', { name: text.gallery.previous }))
    expect(current()).toBe(2)
    fireEvent.click(gallery().getByRole('button', { name: 'Xem ảnh 1 trên 3' }))
    expect(current()).toBe(0)
    fireEvent.keyDown(gallery().getByRole('button', { name: 'Xem ảnh 1 trên 3' }), {
      key: 'ArrowRight',
    })
    expect(current()).toBe(1)
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Xem ảnh 2 trên 3')
  })

  it('một ảnh: không mũi tên, nhãn đếm, ảnh nhỏ; không ảnh: khung thay thế', () => {
    const one = renderDetail({ photos: [photo(1)], coverIndex: 0 })
    expect(gallery().queryAllByRole('button')).toEqual([])
    expect(gallery().queryByText('1 / 1')).toBeNull()
    one.unmount()
    renderDetail({ photos: [], coverIndex: 0 })
    expect(gallery().getByText(MESSAGES.vi.ui.imageUnavailable)).toBeTruthy()
  })

  it('tab theo bàn phím; nội dung PMS là văn bản; tab Tiện nghi ẩn khi rỗng', () => {
    const view = renderDetail()
    const tabs = () => screen.getAllByRole('tab')
    expect(tabs().map((tab) => tab.textContent)).toEqual([
      text.detail.tabs.information,
      text.detail.tabs.amenities,
      text.detail.tabs.policies,
    ])
    expect(screen.getByRole('tabpanel').textContent).toContain('Sức chứa: 2 khách')
    expect(view.container.querySelector('p b')).toBeNull()
    expect(screen.getByText(detail.description!)).toBeTruthy()
    fireEvent.keyDown(tabs()[0]!, { key: 'End' })
    expect(tabs()[2]?.getAttribute('aria-selected')).toBe('true')
    expect(document.activeElement).toBe(tabs()[2])
    expect(screen.getByRole('tabpanel').textContent).toContain(text.detail.noPolicy)
    fireEvent.keyDown(tabs()[2]!, { key: 'ArrowRight' })
    expect(tabs()[0]?.getAttribute('aria-selected')).toBe('true')
    view.unmount()
    renderDetail({ amenities: [] })
    expect(tabs()).toHaveLength(2)
  })

  it('tab thông tin: mô tả chi tiết rồi giường, diện tích, hướng nhìn, sức chứa; không lặp mô tả ngắn', () => {
    renderDetail({
      description: 'Mô tả ngắn',
      detailDescription: 'Mô tả chi tiết',
      area: 24,
      bedType: '1 giường Queen',
      view: 'Hướng vườn',
    })
    const panel = screen.getByRole('tabpanel')
    expect(panel.querySelector('p')?.textContent).toBe('Mô tả chi tiết')
    expect(panel.textContent).not.toContain('Mô tả ngắn')
    expect(
      within(panel)
        .getAllByRole('listitem')
        .map((item) => item.textContent),
    ).toEqual([
      'Loại giường: 1 giường Queen',
      'Diện tích phòng: 24 m²',
      'Hướng nhìn: Hướng vườn',
      'Sức chứa: 2 khách',
    ])
    // Cạnh gallery: mô tả ngắn, diện tích (lặp ở tab), tiện nghi và hướng nhìn.
    expect(screen.getAllByText('24 m²')).toHaveLength(2)
    const grid = within(screen.getAllByRole('list', { name: MESSAGES.vi.amenities.label })[0]!)
    expect(grid.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      MESSAGES.vi.amenities.wifi,
      'Hướng vườn',
    ])
  })

  it('chưa cấu hình chi tiết: tab chỉ còn sức chứa, không diện tích, không giá trị trống', () => {
    const { container } = renderDetail({ description: 'Mô tả ngắn', amenities: [] })
    const panel = screen.getByRole('tabpanel')
    expect(panel.querySelector('p')).toBeNull()
    expect(within(panel).getAllByRole('listitem')).toHaveLength(1)
    expect(container.textContent).not.toMatch(/m²|null|undefined/)
    expect(screen.getAllByText('Mô tả ngắn')).toHaveLength(1)
  })

  it('chính sách hủy nguyên văn, liên kết chính sách', () => {
    renderDetail({}, 'Hủy trước 24 giờ: miễn phí\nSau đó: 50%')
    fireEvent.click(screen.getByRole('tab', { name: text.detail.tabs.policies }))
    const panel = within(screen.getByRole('tabpanel'))
    expect(panel.getByText(/Hủy trước 24 giờ/).textContent).toBe(
      'Hủy trước 24 giờ: miễn phí\nSau đó: 50%',
    )
    expect(panel.queryByText(text.detail.noPolicy)).toBeNull()
    expect(panel.getByRole('link', { name: shell.footer.terms }).getAttribute('href')).toBe(
      '/terms',
    )
  })

  it('khối kỳ lưu trú chỉ trình bày; không giá, không "còn phòng"; liên hệ hoạt động', () => {
    const { container } = renderDetail()
    const stay = screen.getByRole('region', { name: text.stay.title })
    for (const control of stay.querySelectorAll('input, select, button')) {
      expect(control.matches(':disabled')).toBe(true)
    }
    expect(within(stay).getByText(home.search.unavailable)).toBeTruthy()
    expect(within(stay).getByRole('link').getAttribute('href')).toBe(phone.href)
    expect(container.querySelector('form')).toBeNull()
    expect(container.textContent).not.toMatch(/VND|₫|Còn phòng|Available/)
  })

  it('phòng khác: tối đa theo dữ liệu, không có phòng thì ẩn cả mục', () => {
    const empty = renderIntl(<MoreRooms rooms={[]} />)
    expect(empty.container.textContent).toBe('')
    empty.unmount()
    renderIntl(<MoreRooms rooms={[{ slug: 'phong-don', name: 'Phòng đơn', capacity: 1 }]} />)
    expect(screen.getByRole('link', { name: 'Phòng đơn' }).getAttribute('href')).toBe(
      '/rooms/phong-don',
    )
    expect(screen.getByRole('link', { name: text.more.viewAll }).getAttribute('href')).toBe(
      '/rooms',
    )
  })
})
